import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { forge, selectDetail } from './forge.js'
import { novaStrips, starFragments } from './nova.js'
import { fall, hingeRig, settle } from './fall.js'
test('Fang shoulder and hip impulses settle consistently on impact at different frame rates',()=>{
  function run(hz) {
    const e={m:new T.Vector3(0,1.08,-1),age:1,type:0,size:.78,phase:2}
    const a=fall(e,new T.Vector3(0,1.65,7),0,0)
    a.rotation=new T.Quaternion()
    hingeRig(a,e)
    for(let i=1;i<=hz/2;i++) {
      assert(settle(a,i/hz,[],()=>[]))
      assert(a.limbs.every((x,j)=>Math.abs(x)<=(j<2?1.55:1.04)))
    }
    assert(new Set(a.limbs).size>2)
    return a.limbs
  }
  assert.deepEqual(run(30),run(120))
  assert.deepEqual(run(60),run(240))
  const a={sealed:true}
  hingeRig(a,{type:0})
  assert(!a.limbs)
})
import { breaker } from './breaker.js'
import { ramBalance, ramFacing, hornHeat } from './stampede.js'

test('Ram raises the muzzle, folds the forelegs and releases its facing on recovery', () => {
  const pose = new T.Vector4()
  const target = Math.PI - 0.21
  for (const hz of [30, 60, 120, 240]) {
    const ram = { age: 0, dazed: 1.42, buck: { age: 0, yaw: -Math.PI + 0.23 } }
    let last = ramFacing(ram, target)
    let peak = 0
    for (let i = 0; i <= 2 * hz; i++) {
      ram.age = i / hz
      ram.dazed = 1.42 - ram.age
      ramBalance(ram, pose)
      const yaw = ramFacing(ram, target)
      assert(Math.abs(yaw - last) < 1.8 / hz)
      last = yaw
      peak = Math.max(peak, pose.x)
      if (ram.age > 0.32 && ram.age < 1) {
        assert.equal(pose.y, 1)
        assert.equal(pose.x, 0)
        assert.equal(hornHeat(ram), -1)
        assert(Math.abs(Math.cos(yaw) - Math.cos(ram.buck.yaw)) < 1e-8)
      }
    }
    assert(peak > 0.96)
    assert.equal(last, target)
    assert.equal(pose.lengthSq(), 0)
    assert.equal(hornHeat(ram), 0)
  }
})

test('Aqueduct foam and spray share a single pass and release with the level', () => {
  const mesh = breaker({})
  const { geometry, material } = mesh
  assert(material.forceSinglePass && material.transparent && !material.depthWrite)
  assert.equal(geometry.groups.length, 0)
  const uv = geometry.attributes.uv
  let drops = 0
  for (let i = 0; i < geometry.index.count; i += 3) {
    const [a,b,c] = geometry.index.array.subarray(i,i+3)
    if (uv.getY(a) < 1.5) {
      assert(uv.getY(b) <= 1 && uv.getY(c) <= 1)
      continue
    }
    assert.deepEqual([a,b,c].map(k => uv.getY(k)), [2,3,4])
    assert.equal(uv.getX(a), uv.getX(b))
    assert.equal(uv.getX(a), uv.getX(c))
    drops++
  }
  assert.equal(drops, 280)
  let disposed = 0
  for (const resource of [geometry,material]) resource.addEventListener('dispose', () => disposed++)
  mesh.userData.release()
  assert.equal(disposed, 2)
})

test('Starfall five fins and their trails share one bounded index buffer',()=>{
  const shape=novaStrips(), pos=shape.attributes.position
  assert.equal(shape.index.count,3*2*(5*22+25*8))
  assert.equal(Math.max(...shape.index.array),pos.count-1)
  for(let i=0;i<shape.index.count;i+=3){
    const [a,b,c]=shape.index.array.subarray(i,i+3)
    assert.equal(pos.getZ(a),pos.getZ(b))
    assert.equal(pos.getZ(a),pos.getZ(c))
  }
})
for(const dir of [new T.Vector3(0,41,0),new T.Vector3(-3,-8,40),new T.Vector3(41,0,0)])
  test('Starfall sparks leave the sightline for direction '+dir.toArray(),()=>{
    const axis=dir.clone().normalize(), origin=new T.Vector3(12,1,4)
    const spray=(caught,range)=>{
      const pool=[]
      starFragments(pool,origin,{dir,caught},origin.clone().addScaledVector(axis,-range),()=>.37)
      assert.equal(pool.length,36)
      for(const a of pool){
        const d=a.p.clone().sub(origin).projectOnPlane(axis)
        assert(d.length()>.3&&d.length()<.8)
        assert(a.v.dot(d)>0)
        if(caught==null)assert(a.v.dot(axis)<0)
      }
      return pool[1]
    }
    const remote=spray(0,20),impact=spray(undefined,20),caught=spray(2,20)
    assert.equal(new Set([remote.c,impact.c,caught.c]).size,3)
    assert(spray(0,2).size<remote.size*.5)
  })
import { solarPier, solarPost, mirrorArrow, solarGlass } from './solarPier.js'

test('Black Sun towers keep their trim inside the four cover footprints', () => {
  const posts = blueprint().blocks.filter(solarPost)
  assert.equal(posts.length, 4)
  for (const b of posts) {
    const f = forge(new T.MeshBasicMaterial(), true)
    solarPier(f, b)
    const { geometry } = f.mesh()
    const vertices = geometry.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) > b.h) continue
      assert(Math.abs(vertices.getX(i) - b.x) <= b.w)
      assert(Math.abs(vertices.getZ(i) - b.z) <= b.d)
    }
    assert(geometry.index.count - geometry.userData.nearCount < 15000)
  }
})

test('Mirror arrows recede smoothly before entering the launch circle', () => {
  assert.equal(mirrorArrow(4), 0)
  assert.equal(mirrorArrow(13), 1)
  for (let d = 1; d < 18; d += 0.1) assert(mirrorArrow(d) >= mirrorArrow(d - 0.1))
})

test('All sixteen sun windows in one draw agree on bearings, charge and discharge', () => {
  const map = blueprint(),
    group = new T.Group(),
    moving = []
  solarGlass(group, map, moving)
  const [mesh] = group.children
  assert.equal(mesh.count, 16)
  const signals = mesh.material.uniforms.signals.value
  const g = { p: new T.Vector3(0, 1.65, -269), time: 2, journey: { mask: 31, mirrors: 0 } }
  moving[0](2, g)
  assert(signals.every((a) => a.y === 0))
  g.journey.mask = 63
  moving[0](2, g)
  const posts = map.blocks.filter(solarPost)
  for (const [i, b] of posts.entries()) {
    assert.equal(Math.sign(signals[i].x), Math.sign(b.x))
    assert.equal(signals[i].y, 1)
    for (let j = 0; j < 4; j++) {
      const m = new T.Matrix4()
      mesh.getMatrixAt(i * 4 + j, m)
      const o = new T.Vector3().setFromMatrixPosition(m)
      const n = new T.Vector3(0, 0, 1).transformDirection(m)
      assert(n.dot(o.sub(new T.Vector3(b.x, 6.83, b.z))) > 3.86)
    }
  }
  g.p.set(0, 6.65, -312)
  g.journey.mirrors = 2
  g.journey.bolt = { mirror: 2, start: 1.75 }
  moving[0](2, g)
  for (const [i, b] of posts.entries()) {
    // Sight down the aisle at the pad. Both towers should point inward.
    const camera = new T.PerspectiveCamera(83, 16 / 9, 0.1, 150)
    camera.position.copy(g.p)
    camera.lookAt(Math.sign(b.x) * 60, 6.65, -312)
    camera.updateMatrixWorld()
    const screen = new T.Vector3(b.x, 6.65, b.z).project(camera)
    assert.equal(Math.sign(signals[i].x), -Math.sign(screen.x))
    assert.equal(signals[i].y, b.x < 0 ? 1 : 0)
    assert.equal(signals[i].z, b.x > 0 ? 0.25 : 2)
  }
  g.clear = true
  g.p.z = 100
  moving[0](3, g)
  assert(!mesh.visible && signals.every((a) => a.y === 0))
  let releases = 0
  for (const o of [mesh, mesh.geometry, mesh.material]) o.addEventListener('dispose', () => releases++)
  mesh.userData.release()
  assert.equal(releases, 3)
})
import { bough, hangingGardens, parterre, petalFall } from './orchard.js'
test('Garden petals share one draw, follow a dash once, cull at range and reset on retry', () => {
  const group = new T.Group(),
    moving = []
  petalFall(group, moving)
  assert.equal(group.children.length, 1)
  const mesh = group.children[0],
    uniforms = mesh.material.uniforms
  assert(mesh.geometry.isInstancedBufferGeometry)
  assert.equal(mesh.geometry.instanceCount, mesh.geometry.attributes.seed.count)
  const g = { time: 2, p: new T.Vector3(291, 9.35, -234), dashTime: 0.15 }
  moving[0](0, g)
  assert.deepEqual(uniforms.wave.value.toArray(), [15, 9.35, 0, 2])
  g.time += 0.06
  g.p.x += 2
  moving[0](0, g)
  assert.equal(uniforms.wave.value.w, 2)
  assert.equal(uniforms.wave.value.x, 15)
  moving[0](0, { time: 0, p: new T.Vector3() })
  assert(!mesh.visible && uniforms.wave.value.w < 0)
  let releases = 0
  for (const part of [mesh.material, mesh.geometry]) part.addEventListener('dispose', () => releases++)
  mesh.userData.release()
  assert.equal(releases, 2)
})
test('Garden rail feet track both slopes without hovering above the stone', () => {
  const { terrain } = blueprint()
  const feet = []
  parterre(
    {
      finish() {},
      add() {},
      rod(c, a, b, r) {
        if (r === 0.064) feet.push([a, b])
      },
    },
    terrain,
  )
  assert.equal(feet.length, 96)
  for (const [a, b] of feet) {
    const level = elevation(terrain, a[0], a[2])
    assert(a[1] < level && b[1] > level)
    assert(Math.abs(b[1] - level - 0.26) < 1e-6)
  }
})
test('Gold boughs share normals on their seam, with reduced distant geometry', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  bough(
    f,
    [
      [4, 5, 0],
      [4, 8, 2],
      [1, 13, 3],
      [2, 18, 5],
      [11, 22, 4],
      [15, 24, 0],
    ],
    0.43,
  )
  const body = f.mesh().geometry
  for (const attr of Object.values(body.attributes)) assert(attr.array.every(Number.isFinite))
  for (const a of [body.attributes.position, body.attributes.normal, body.attributes.pigment]) {
    for (let i = 0; i < 39; i++) {
      const read = (k) => new T.Vector3().fromBufferAttribute(a, 25 * i + k)
      assert(read(0).distanceTo(read(24)) < 1e-5)
    }
  }
  assert(body.index.count > body.userData.nearCount && body.index.count < 1.5 * body.userData.nearCount)
  body.dispose()
})
test('Both planted arcades rest on the garden boundary', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  hangingGardens(() => f)
  const geo = f.mesh().geometry
  for (const attr of Object.values(geo.attributes)) assert(attr.array.every(Number.isFinite))
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    assert(x > 348 || z < -276)
  }
  geo.dispose()
})
import { iris, eyePose } from './iris.js'
import { fangHorn, armFang } from './fang.js'
import { rake, swipePose, talon } from './talon.js'
test('Fang fingers retain a closed claw seam and mirrored tips in both meshes', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  for (const side of [-1, 1]) rake(f, side, 0xbc2324)
  const body = f.mesh().geometry
  for (const attr of Object.values(body.attributes)) assert(attr.array.every(Number.isFinite))
  const near = body.userData.nearCount
  for (const ids of [body.index.array.subarray(0, near), body.index.array.subarray(near)]) {
    for (const side of [-1, 1]) {
      const hooks = ids.filter((i) => body.attributes.joint.getX(i) === 41 * side)
      assert(hooks.length >= 360)
      assert(hooks.every((i) => body.attributes.position.getX(i) * side > 0.6))
    }
  }
  for (const digit of [-2, 0, 1, 2]) {
    const left = talon(-1, digit),
      right = talon(1, digit)
    for (const g of [left, right]) {
      for (const a of [g.attributes.position, g.attributes.normal])
        for (let i = 0; i < a.count; i += 7)
          assert(
            new T.Vector3()
              .fromBufferAttribute(a, i)
              .distanceTo(new T.Vector3().fromBufferAttribute(a, i + 6)) < 1e-5,
          )
      g.dispose()
    }
  }
  body.dispose()
})
test('Fang draw continues through impact and alternates without a stored pose leaking into a stun', () => {
  const pose = (e) => swipePose(e, new T.Vector4())
  for (const side of [-1, 1]) {
    const before = pose({ fangHeat: 1, swipeSide: -side, approach: 1 })
    const impact = pose({ strike: 1, swipeSide: side })
    assert.deepEqual(before, impact)
    assert.equal(impact.x, side)
    assert(impact.z > 0.78)
    assert(pose({ strike: 0.8, swipeSide: side }).w > impact.w)
    assert.equal(pose({ swipeSide: side, fangHeat: 1 }).x, -side)
    assert.equal(pose({ strike: 0.8, swipeSide: side, dazed: 1 }).length(), 0)
    assert.equal(pose({ strike: 0.8, swipeSide: side, frozen: 1 }).length(), 0)
  }
})
import { ramHorn } from './ramHorn.js'
import { cranium } from './cranium.js'
import { blueprint } from './atlas.js'
import { elevation } from './layouts.js'
import { launches } from './launch.js'
import { launchArt } from './launchArt.js'
import { pinion } from './pinion.js'
import { rotorPose } from './helix.js'
import { bladeLight } from './bladeLight.js'
import { castingHall, furnaceWall } from './castingHall.js'
import { hoistCrest, hoistPose } from './hoistCrest.js'
test('Hoist wings unfold in sync with the east gate and restore without replaying', () => {
  const map = blueprint(),
    group = new T.Group(),
    moving = [],
    f = forge(new T.MeshBasicMaterial(), true)
  const door = map.doors.find((d) => d.name === 'Bell Foundry')
  hoistCrest(group, map, () => f, moving)
  const [left, right] = group.children
  const update = (time, x = 270) => moving.forEach((fn) => fn(time, { time, p: { x, z: 27 } }))
  update(9)
  assert.equal(hoistPose(door, 9), 0)
  door.open = true
  door.openedAt = 10
  let prev = left.rotation.z
  for (let i = 0; i <= 40; i++) {
    update(10 + i / 30)
    assert(left.rotation.z <= prev && left.rotation.z === -right.rotation.z)
    prev = left.rotation.z
    for (const m of group.children) {
      m.updateMatrix()
      const pos = m.geometry.attributes.position
      const v = new T.Vector3()
      for (let j = 0; j < pos.count; j++) assert(v.fromBufferAttribute(pos, j).applyMatrix4(m.matrix).y > 10)
    }
  }
  door.openedAt = -1
  update(0)
  assert.equal(hoistPose(door, 0), 1)
  assert.equal(left.rotation.z, prev)
  update(0, 0)
  assert(!left.visible && !right.visible)
})
test('Distant bells keep the inner and outer profiles and their winding', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  const points = [
    [4, 0],
    [4.5, 0.1],
    [2, 5],
    [0, 6],
    [1.8, 5],
    [4, 0],
  ].map((a) => new T.Vector2(...a))
  f.add(new T.LatheGeometry(points, 40), 0xffffff, [0, 0, 0])
  const g = f.mesh().geometry,
    far = g.index.array.slice(g.userData.nearCount)
  assert.equal(far.length, g.userData.nearCount / 2)
  for (let i = 0; i < far.length; i += 6) {
    const a = far[i],
      b = a + 2 * points.length
    assert.deepEqual(Array.from(far.slice(i, i + 6)), [a, b, a + 1, b + 1, a + 1, b])
    assert(b + 1 < g.attributes.position.count)
  }
})
test('Foundry masonry recesses leave the back faces on the original boundary', () => {
  const solid = blueprint().blocks.filter((b) => b.inside && furnaceWall(b.x, b.z, b.w, b.d))
  assert.equal(solid.length, 6)
  for (const b of solid) {
    const [x, z, width, depth] = furnaceWall(b.x, b.z, b.w, b.d)
    const sign = Math.sign(b.x - 270)
    assert(Math.abs(x + (sign * width) / 2 - b.x - sign * b.w) < 1e-6)
    assert(Math.abs(z - depth / 2 - b.z + b.d) < 1e-6)
    assert(Math.abs(x - (sign * width) / 2 - 270) > 15.8)
  }
})
test('six furnaces share their animated surface, cull sparks and release GPU resources', () => {
  const g = new T.Group(),
    moving = [],
    f = forge(new T.MeshBasicMaterial(), true)
  castingHall(g, () => f, moving)
  const [panels, embers] = g.children
  assert.equal(panels.count, 6)
  const step = (x) => moving.forEach((fn) => fn(1.25, { p: { x, z: 36 } }))
  step(270)
  assert(panels.visible && embers.visible)
  assert.equal(panels.material.uniforms.clock.value, 1.25)
  step(180)
  assert(panels.visible && !embers.visible)
  step(0)
  assert(!panels.visible && !embers.visible)
  const released = new Set()
  for (const resource of [panels, panels.geometry, panels.material, embers.geometry, embers.material])
    resource.addEventListener('dispose', () => released.add(resource))
  panels.userData.release()
  assert.equal(released.size, 5)
  const geo = f.mesh().geometry
  for (const a of Object.values(geo.attributes)) assert(a.array.every(Number.isFinite))
  const near = geo.userData.nearCount
  assert(geo.index.count - near < near * 0.5)
  geo.dispose()
})
test('Helix warning and damage band cover both collision edges with the center left open', () => {
  for (const mode of [0, 1]) {
    const mesh = bladeLight(mode)
    const { innerRadius, outerRadius, thetaSegments } = mesh.geometry.parameters
    assert(innerRadius > 1 && innerRadius < 1.26)
    assert(outerRadius * Math.cos(Math.PI / thetaSegments) > 2.83)
    assert.equal(mesh.material.depthWrite, false)
    assert.equal(mesh.material.depthTest, true)
    assert(mesh.material.forceSinglePass)
  }
})
test('Helix rotor has six articulated vanes and sheds engraved ribs at range', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  for (let i = 0; i < 6; i++) {
    f.pose(34 + i)
    pinion(f, (i * Math.PI) / 3)
  }
  const g = f.mesh().geometry
  for (const a of Object.values(g.attributes)) assert(a.array.every(Number.isFinite))
  const far = g.index.count - g.userData.nearCount
  assert(far < g.userData.nearCount * 0.63)
  assert(far / 3 <= 3000)
  assert.equal(new Set(g.attributes.joint.array).size, 6)
  g.dispose()
})
for (const hz of [30, 60, 120])
  test('Helix blade release coasts without snapping at ' + hz + ' Hz', () => {
    const frames = []
    for (let i = -Math.floor(hz * 0.82); i <= hz * 0.36; i++) {
      const time = i / hz
      frames.push(
        rotorPose({ age: 2 + time, tell: 1 + time / 0.82, spool: i < 0, strike: Math.max(0, 1 - time * 4) }),
      )
    }
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1],
        b = frames[i]
      let delta = b.angle - a.angle
      if (delta < 0) delta += (Math.PI * 7) / 3
      assert(delta > 0 && delta < 18 / hz)
      assert(Math.abs(a.depth - b.depth) < 7 / hz)
      assert(Math.abs(a.scale - b.scale) < 0.69 / hz)
    }
  })
test('Launch dials hug sloping ground and both flights follow the selected map exit', () => {
  const group = new T.Group(),
    m = blueprint(),
    moving = []
  launchArt(group, m, new T.MeshBasicMaterial(), moving)
  const [badges, motes, ...plates] = group.children
  assert.equal(plates.length, 18)
  for (const plate of plates) {
    const { x, y, z } = plate.position,
      points = plate.geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const ground = elevation(m.terrain, x + points.getX(i), z + points.getZ(i))
      assert(Math.abs(points.getY(i) + y - ground - 0.061) < 0.00001)
    }
  }
  const p = new T.Vector3(),
    journey = {},
    tick = () => moving[0](0.25, { time: 0.25, p, journey })
  const paths = launches(m)
  for (const a of paths) {
    const { pad, id } = a
    p.set(pad.x + 6, pad.y + 1.65, pad.z + 5)
    journey.pin = { flight: id }
    journey.boarding = null
    tick()
    if (pad.launch) {
      const disc = plates.find((d) => d.position.x === pad.x && d.position.z === pad.z)
      assert(badges.visible && disc.visible)
      assert.deepEqual(disc.material.uniforms.pin.value.toArray(), [a.dx, a.dz])
    }
    if (pad.harp) continue
    const colors = motes.instanceColor
    let gold = 0
    for (let i = 0; i < motes.count; i++) if (colors.getX(i) > colors.getY(i)) gold++
    assert.equal(gold, 80, id)
    assert.equal(motes.count, 80 * paths.filter((b) => b.pad === pad).length, id)
    journey.boarding = pad
    p.y += 10
    tick()
    assert(motes.visible)
  }
  journey.boarding = null
  p.set(600, 0, 600)
  tick()
  assert(!motes.visible && !badges.visible && plates.every((d) => !d.visible))
})
test('both Ossuary meshes retain inset eye sockets and fit on the ledge', () => {
  const material = new T.MeshBasicMaterial()
  for (const n of [42, 19]) {
    const geometry = cranium(n, material)
    geometry.computeBoundingBox()
    const box = geometry.boundingBox
    assert(box.min.y > -0.66 && box.max.y < 0.71 && box.min.x > -0.5 && box.max.x < 0.5)
    const mesh = new T.Mesh(geometry, material)
    const depth = (x, y) =>
      new T.Raycaster(new T.Vector3(x, y, 2), new T.Vector3(0, 0, -1)).intersectObject(mesh)[0].point.z
    for (const x of [-0.22, 0.22]) assert(depth(x, 0.15) - depth(x, -0.023) > 0.15)
    assert(geometry.index.count / 3 < (n === 19 ? 1600 : 7300))
    for (const a of Object.values(geometry.attributes)) assert(a.array.every(Number.isFinite))
    geometry.dispose()
  }
  material.dispose()
})
import { releaseBlock, advanceBlock, lifetime, splitRelief } from './rubble.js'
test('Relief fragments retain every triangle and its material exactly once', () => {
  const f = forge(new T.MeshBasicMaterial(), false)
  f.hoop(0x892113, [0, 0, 0], 4, 0.31, 0, Math.PI / 2)
  f.rod('#ffdc73', [0, -2, -1], [0, 2, 1], 0.3, 0.16)
  const g = f.mesh().geometry
  const parts = splitRelief(g, [
    [-3, 1],
    [2, 2],
    [0, -3],
    [3, -1],
  ])
  const print = (geo) => {
    const keys = []
    for (let i = 0; i < geo.index.count; i += 3) {
      let triangle = []
      for (let j = i; j < i + 3; j++) {
        const k = geo.index.getX(j)
        for (const a of Object.values(geo.attributes))
          for (let l = 0; l < a.itemSize; l++) triangle.push(a.array[k * a.itemSize + l])
      }
      keys.push(triangle.join(','))
    }
    return keys
  }
  assert(parts.every(Boolean))
  assert.deepEqual(parts.flatMap(print).sort(), print(g).sort())
})
test('Horn Pass rubble stays within the vault and settles identically at different render rates', () => {
  for (const side of [-1, 1])
    for (const ram of [true, false]) {
      for (const u of [-7, -2, 2, 7]) {
        const spawn = () =>
          releaseBlock(
            { u, y: 8, half: new T.Vector3(0.5, 1.9, 1.2), seed: 0.46, twist: -0.52 },
            { z: 0, y: ram ? 1.45 : 7 },
            side,
            ram,
          )
        const ref = spawn()
        assert(ref.velocity.x * side > 0 && ref.velocity.z * u > 0)
        for (let i = 1; i <= 180; i++) {
          const previous = ref.scale
          advanceBlock(ref, i / 120)
          assert(ref.scale <= previous)
          for (const x of [-0.5, 0.5])
            for (const y of [-1.9, 1.9])
              for (const z of [-1.2, 1.2]) {
                const p = new T.Vector3(x, y, z)
                  .multiplyScalar(ref.scale)
                  .applyQuaternion(ref.rot)
                  .add(ref.pos)
                assert(p.y >= -1e-6 && p.y <= 14.00001 && Math.abs(p.z) < 9.00001)
              }
        }
        assert(ref.contacts > 0)
        for (const hz of [30, 60, 144]) {
          const a = spawn()
          for (let i = 1; i <= hz * 1.5; i++) advanceBlock(a, i / hz)
          assert.deepEqual(a, ref)
          assert.equal(advanceBlock(a, lifetime).scale, 0)
        }
      }
    }
})
test('Both Ram horns keep all five luminous collars at both detail settings', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  for (const side of [-1, 1]) ramHorn(f, side)
  const g = f.mesh().geometry
  const { joint, normal, position, finish } = g.attributes
  for (const start of [0, g.userData.nearCount]) {
    const ids = g.index.array.subarray(start, start ? g.index.count : g.userData.nearCount)
    for (const side of [-1, 1]) {
      for (let k = 26; k <= 30; k++)
        assert(ids.some((i) => joint.getX(i) === side * k && finish.getX(i) > 1.5))
      const body = ids.filter((i) => joint.getX(i) === side * 25)
      assert(body.length > 500)
      for (const i of body) {
        assert(position.getX(i) * side > 0)
        assert(Math.abs(new T.Vector3().fromBufferAttribute(normal, i).length() - 1) < 1e-4)
      }
    }
  }
})
test('Close-up detail omits only its own triangles from the far mesh', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  f.oval(0x999999, [0, 0, 0], 1)
  f.closeup(() => f.oval(0x999999, [4, 0, 0], 1))
  f.oval(0x999999, [8, 0, 0], 1)
  const g = f.mesh().geometry,
    x = (i) => g.attributes.position.getX(i)
  const ids = g.index.array.subarray(g.userData.nearCount)
  assert(ids.some((i) => x(i) < 2) && ids.some((i) => x(i) > 6))
  assert(!ids.some((i) => x(i) > 2 && x(i) < 6))
  assert(g.index.array.some((i) => x(i) > 2 && x(i) < 6))
})
test('Fang horn normals meet at the seam and the silhouette tapers continuously', () => {
  for (const side of [-1, 1]) {
    const g = fangHorn(side),
      { position, normal } = g.attributes
    const { tubularSegments: rows, radialSegments: cols, path } = g.parameters
    let previous
    for (let i = 0; i <= rows; i++) {
      const a = i * (cols + 1),
        b = a + cols
      for (const attr of [position, normal]) {
        const first = new T.Vector3().fromBufferAttribute(attr, a),
          last = new T.Vector3().fromBufferAttribute(attr, b)
        assert(first.distanceTo(last) < 1e-5)
      }
      const radius = new T.Vector3().fromBufferAttribute(position, a).distanceTo(path.getPointAt(i / rows))
      if (i) assert(Math.abs(radius - previous) < 0.026)
      previous = radius
    }
    assert(previous < 0.002)
  }
})
test('Both levels of horn detail preserve handedness, pigment and valid normals', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  for (const s of [-1, 1]) armFang(f, s)
  const g = f.mesh().geometry
  for (const start of [0, g.userData.nearCount]) {
    const ids = g.index.array.subarray(start, start ? g.index.count : g.userData.nearCount)
    const { joint, normal, position, pigment } = g.attributes
    for (const side of [-1, 1]) {
      const horn = ids.filter((i) => joint.getX(i) === 21 * side)
      assert(horn.length > 500)
      assert(
        horn.every(
          (i) =>
            position.getX(i) * side > 0 && new T.Vector3().fromBufferAttribute(normal, i).length() > 0.99,
        ),
      )
      assert(horn.some((i) => pigment.getX(i) > 0.4))
      assert(horn.some((i) => pigment.getX(i) < 0.1))
    }
  }
})
test('Warden iris and both articulated lids survive distance detail changes', () => {
  const f = forge(new T.MeshBasicMaterial(), true)
  iris(f)
  const { geometry: g } = f.mesh()
  for (const [start, count] of [
    [0, g.userData.nearCount],
    [g.userData.nearCount, g.index.count - g.userData.nearCount],
  ]) {
    const ids = g.index.array.subarray(start, start + count)
    for (const joint of [18, -18]) assert(ids.some((id) => g.attributes.joint.getX(id) === joint))
    assert(ids.some((id) => g.attributes.finish.getX(id) === 3))
    assert(ids.every((id) => id < g.attributes.position.count))
  }
})
test('Warden blinks only at rest and retracts the lids for a sweep', () => {
  const e = { age: 3.54 }
  const read = () => eyePose(e, new T.Vector4())
  assert(read().x > 0.6)
  e.strike = 1
  assert(read().x < 0)
  e.strike = 0
  e.sweep = { elapsed: -1.12 }
  assert.equal(read().x, 0)
  e.sweep.elapsed = 0
  assert(read().x < 0 && read().w === 1)
  e.sweep = null
  e.enraged = true
  e.dazed = 1.1
  assert.deepEqual(read().toArray(), [0.6, 1, 1, 0])
  e.dazed = 0.1
  assert(read().x > 0 && read().x < 0.6)
})
import { takeoff, jumps } from './takeoff.js'
import { breaches, sigil, lightBreaches, arrivalTime } from './rupture.js'
test('Simultaneous portals retain their own age and hue in one draw', () => {
  const group = new T.Group(),
    draw = breaches(group)
  const enemies = Array.from({ length: 27 }, (_, i) => ({
    type: i % 6,
    size: 1,
    age: 0.14 + i * 0.01,
    m: new T.Vector3(i, 2, 6),
  }))
  draw(enemies)
  assert.equal(group.children.length, 1)
  const mesh = group.children[0]
  assert.equal(mesh.count, 27)
  const { life, aura } = mesh.geometry.attributes
  assert.equal(new Set(enemies.map((e) => sigil(e).getHex())).size, 6)
  for (const [i, e] of enemies.entries()) {
    assert(Math.abs(life.getX(i) - e.age / arrivalTime) < 1e-6)
    assert(Math.abs(aura.getY(i) - sigil(e).g) < 1e-6)
    assert.equal(life.getZ(i), 6 + 2 * e.type)
  }
  enemies[0].age = arrivalTime
  draw(enemies)
  assert.equal(mesh.count, 26)
  assert.equal(life.getZ(0), 8)
  draw([])
  assert(!mesh.visible)
})
test('Rifts only illuminate spare impact channels in range and before closing', () => {
  const lights = Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0))
  const tints = lights.map(() => new T.Vector3())
  lights[2].set(1, 2, 3, 4)
  const e = { m: new T.Vector3(2, 3, 4), age: 0.2, size: 1, type: 1 }
  lightBreaches(
    [{ ...e, m: new T.Vector3(63, 0, 0) }, { ...e, age: arrivalTime }, e, { ...e, type: 0 }],
    new T.Vector3(),
    lights,
    tints,
  )
  assert.equal(lights[0].w, 0)
  assert.deepEqual(lights[2].toArray(), [1, 2, 3, 4])
  assert.equal(lights[1].x, 2)
  assert(lights[1].w > 0 && lights[3].w > 0)
  assert(tints[1].z > tints[1].x && tints[3].x > tints[3].z)
})
import { sealDuration, attackDelay, splinter } from './arrival.js'
test('A killed portal persists only through its collapse and cannot survive a restart', () => {
  const group = new T.Group(),
    draw = breaches(group),
    mesh = group.children[0]
  const e = { type: 0, age: 0.14, size: 0.8, m: new T.Vector3(4, 2, 6), flash: 0.0425 }
  draw([e], 1)
  const phase = mesh.geometry.attributes.life
  assert.equal(phase.getW(0), -0.5)
  draw.seal(e, 1)
  draw.seal({ ...e, type: 5 }, 1)
  draw.seal({ ...e, age: attackDelay }, 1)
  draw([], 1 + sealDuration / 2)
  assert.equal(mesh.count, 1)
  assert.equal(phase.getW(0), 0.5)
  draw([], 1 + sealDuration + 0.001)
  assert(!mesh.visible)
  for (let i = 0; i < 30; i++) draw.seal(e, 2)
  draw([], 2.1)
  assert.equal(mesh.count, 16)
  draw([])
  draw([], 2.2)
  assert(!mesh.visible)
  const endpoint = new T.Vector3()
  for (let i = 0; i < 38; i++) {
    splinter(endpoint, e.m, new T.Vector3(1, 0, 0), i * 0.174, 2, 1)
    assert(endpoint.equals(e.m))
  }
})
import { ordnance, lightSelection } from './ordnance.js'
import { reflections } from './reflections.js'
test('Mirror facets keep fixed origins and live endpoints with bounded storage and clean resets', () => {
  const group = new T.Group(),
    r = reflections(group),
    eye = new T.Vector3(),
    bolt = { m: new T.Vector3(1, 2, -3) }
  r.hit(bolt, eye, 0, true)
  bolt.m.set(9, 8, 7)
  r.update(0.1)
  const [m] = group.children
  assert(m.visible)
  const geo = m.geometry
  assert.equal(geo.instanceCount, 1)
  assert.deepEqual([...geo.attributes.origin.array.slice(0, 3)], [1, 2, -3])
  assert.deepEqual([...geo.attributes.tip.array.slice(0, 3)], [9, 8, 7])
  assert.equal(geo.attributes.normalAtHit.getW(0), 1)
  for (let i = 0; i < 200; i++) r.hit({ m: eye }, eye, 1, false)
  r.update(1)
  assert.equal(group.children.length, 1)
  assert.equal(geo.instanceCount, 20)
  for (let i = 0; i < 200; i++) r.impact(bolt, 1)
  r.update(1.1)
  assert.equal(geo.instanceCount, 40)
  for (let i = 0; i < 40; i++) assert.equal(geo.attributes.normalAtHit.getW(i), i < 20 ? 0 : -1)
  r.update(1.23)
  assert.equal(geo.instanceCount, 20)
  assert(geo.attributes.normalAtHit.array.every(Number.isFinite))
  r.update(1.36)
  assert(!m.visible)
  r.hit(bolt, eye, 4, false)
  r.update()
  r.update(4.1)
  assert(!m.visible)
})
test('enemy projectiles stay aligned with velocity across batch growth, reflection and cleanup', () => {
  const group = new T.Group(),
    draw = ordnance(group),
    eye = new T.Vector3()
  const shots = Array.from({ length: 360 }, (_, i) => ({
    m: new T.Vector3(i - 160, 2, -14),
    dir: new T.Vector3(0.5, 0, -12),
    type: [1, 2, 4, 5, 4][i % 5],
    life: 4,
    lance: i % 5 === 4,
  }))
  draw([...shots, { type: -1 }], 0.1, eye)
  assert.equal(group.children.length, 6)
  const trail = group.children.find((m) => m.material.transparent)
  const cores = group.children.filter((m) => m !== trail)
  assert.equal(trail.count, shots.length)
  const positions = new Set()
  for (const m of cores) {
    assert.equal(m.count, 72)
    const matrix = new T.Matrix4()
    for (let j = 0; j < m.count; j++) {
      m.getMatrixAt(j, matrix)
      const z = new T.Vector3().setFromMatrixColumn(matrix, 2).normalize()
      assert(z.distanceTo(shots[0].dir.clone().normalize()) < 0.00001)
      positions.add(matrix.elements[12])
    }
  }
  assert.equal(positions.size, shots.length)
  const b = shots[0]
  b.dir.negate()
  b.returned = true
  b.life = 2
  draw([b], 0.2, eye)
  const m = group.children.find((a) => a.visible && a !== trail)
  assert(!cores.includes(m))
  assert.equal(m.count, 1)
  const axis = new T.Matrix4()
  m.getMatrixAt(0, axis)
  assert(
    new T.Vector3().setFromMatrixColumn(axis, 2).normalize().distanceTo(b.dir.clone().normalize()) < 1e-5,
  )
  const color = new T.Color()
  m.getColorAt(0, color)
  assert.equal(color.getHex(), 0xff65d4)
  assert.equal(trail.instanceMatrix.array[0], 0)
  assert.equal(group.children.filter((o) => o.visible).length, 2)
  draw([])
  assert(!group.children.some((o) => o.visible))
})
test('local projectile lighting favors nearby shots and stays stable through a near tie', () => {
  const select = lightSelection(),
    eye = new T.Vector3()
  const lights = Array.from({ length: 4 }, () => new T.Vector4()),
    tints = lights.map(() => new T.Vector3())
  const shots = [1, 2, 3, 4].map((x) => ({ type: 1, m: new T.Vector3(x, 0, 0) }))
  select(shots, eye, lights, tints)
  assert.deepEqual(
    lights.slice(1).map((l) => l.x),
    [1, 2, 3],
  )
  assert(tints[1].z > tints[1].x)
  shots[3].m.x = 2.99
  select(shots, eye, lights, tints)
  assert.equal(lights[3].x, 3)
  shots[3].m.x = 1.5
  shots[3].returned = true
  select(shots, eye, lights, tints)
  assert.equal(lights[2].x, 1.5)
  assert(tints[2].x > tints[2].y)
  select([], eye, lights, tints)
  assert(lights.slice(1).every((l) => l.w === 0))
})
import { ferry } from './ferry.js'
test('wing inlays face up, arcs hide below the walkways and while Tidewing is away', () => {
  const group = new T.Group(),
    moving = []
  let panels = 0
  const f = {
    rod() {},
    add(geo) {
      panels++
      const n = geo.attributes.normal
      for (let i = 0; i < n.count; i++) assert(n.getY(i) > 0.99)
    },
  }
  takeoff(group, () => f, moving)
  assert.equal(panels, jumps.length * 24)
  const approach = { time: 1, p: { x: 143, z: 90, y: 1.65 } }
  moving[0](0, approach)
  assert(group.children[0].visible)
  const endpoint = new T.Matrix4()
  group.children[0].getMatrixAt(group.children[0].count - 1, endpoint)
  assert(Math.abs(endpoint.elements[12] - 115) < 0.5)
  assert(Math.abs(endpoint.elements[13] - 15.41) < 0.01)
  approach.p.y = 16.85
  moving[0](0, approach)
  assert(!group.children[0].visible)
  approach.journey = { boarding: { harp: true } }
  moving[0](0, approach)
  assert(group.children[0].visible)
  for (const j of jumps) {
    const p = { x: j.x - j.dx * 7, y: j.h + 1.65, z: j.z - j.dz * 7 }
    const state = { time: 1, p, ferry: ferry() }
    moving[0](0, state)
    assert(group.children[0].visible)
    if (j.ferry) {
      state.ferry.flight = 0
      moving[0](0, state)
      assert(!group.children[0].visible)
      state.ferry.flight = null
    }
    p.y = 1.65
    moving[0](0, state)
    assert(!group.children[0].visible)
  }
})
import { sickle } from './sickle.js'
import { hookPose, closure, windup } from './reaver.js'
test('paired hooks have continuous bevels, mirrored normals and shared edge vertices', () => {
  const pair = [-1, 1].map((side) => {
    const strips = []
    sickle((g) => strips.push(g), side)
    return strips
  })
  assert.equal(pair[0].length, 8)
  for (const [i, g] of pair[0].entries()) {
    const { position: p, normal: n } = g.attributes
    const right = pair[1][i].attributes
    for (let j = 0; j < p.count; j++) {
      assert.equal(p.getX(j), -right.position.getX(j))
      assert.equal(p.getY(j), right.position.getY(j))
      assert.equal(p.getZ(j), right.position.getZ(j))
      assert(Math.abs(n.getX(j) + right.normal.getX(j)) < 1e-5)
      assert(Math.abs(n.getY(j) - right.normal.getY(j)) < 1e-5)
      assert(Math.abs(n.getZ(j) - right.normal.getZ(j)) < 1e-5)
      assert(Math.abs(new T.Vector3().fromBufferAttribute(n, j).length() - 1) < 1e-5)
      if (i && j % 2 === 0) {
        const prev = pair[0][i - 1].attributes.position
        assert(
          new T.Vector3().fromBufferAttribute(p, j).equals(new T.Vector3().fromBufferAttribute(prev, j + 1)),
        )
      }
    }
  }
})
test('Reaver anticipates and closes its hooks continuously before impact', () => {
  assert.equal(closure(windup * 0.25), 0)
  assert.equal(closure(0), 1)
  const pose = (t) => hookPose({ cut: { left: windup * (1 - t) }, tell: t })
  assert.equal(pose(0), 0)
  assert.equal(pose(0.75), -0.89)
  assert.equal(pose(1), hookPose({ strike: 1 }))
  for (let i = 76; i <= 100; i++) {
    const change = pose(i / 100) - pose((i - 1) / 100)
    assert(change >= 0 && change < 0.12)
  }
})
test('near and far index sets preserve surface orientation and respect shared actor geometry', () => {
  const f = forge(new T.ShaderMaterial({ defines: { BEAST: 1 } }))
  for (const shape of [
    new T.SphereGeometry(1, 14, 10),
    new T.CylinderGeometry(0, 1, 1, 9),
    new T.CylinderGeometry(0.6, 1, 1, 10),
    new T.TorusGeometry(1, 0.2, 9, 24),
    new T.TubeGeometry(new T.LineCurve3(new T.Vector3(), new T.Vector3(1, 0, 0)), 11, 0.2, 9),
  ]) {
    f.add(shape, 0xffaa11, [0, 0, 0])
  }
  const g = f.mesh().geometry,
    near = g.drawRange.count
  const renderer = { getRenderTarget: () => null }
  selectDetail(renderer, g, 25, true)
  assert.equal(g.drawRange.start, near)
  assert(g.drawRange.count < near * 0.5)
  const v = (i) => new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i))
  for (let i = near; i < g.index.count; i += 3) {
    const n = new T.Vector3().fromBufferAttribute(g.attributes.normal, g.index.getX(i))
    const normal = v(i + 1)
      .sub(v(i))
      .cross(v(i + 2).sub(v(i)))
    assert(normal.dot(n) > -1e-6, 'invalid triangle at index ' + i)
  }
  selectDetail(renderer, g, 10, true)
  assert.deepEqual(g.drawRange, { start: 0, count: near })
  selectDetail({ getRenderTarget: () => ({ width: 560 }) }, g, 10, true)
  assert.equal(g.drawRange.start, near)
})
