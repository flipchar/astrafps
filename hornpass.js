import * as T from 'three'
import { forge } from './forge.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { advanceBlock, lifetime, releaseBlock, splitRelief } from './rubble.js'
import { stone } from './finish.js'
import { seed, PI, sin, cos, glow as bloom } from './art.js'
const brass = 0xcc8947,
  bone = 0xffd686,
  dark = 0x251e30,
  glow = '#ff641c'
const sides = [-1, 1]

// Clip a pane against the perpendicular bisectors of all other impact sites.
// Adjacent panes share their actual break edges on both faces.
function cell(sites, site) {
  let poly = [
    [-9, -7],
    [9, -7],
    [9, 7],
    [-9, 7],
  ]
  for (const q of sites) {
    if (site === q) continue
    const dx = q[0] - site[0],
      dy = q[1] - site[1]
    const at = ([u, v]) => dx * (u - (site[0] + q[0]) / 2) + dy * (v - (site[1] + q[1]) / 2)
    const out = []
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length],
        da = at(a),
        db = at(b)
      if (da <= 0) out.push(a)
      if (da <= 0 !== db <= 0)
        out.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)])
    }
    poly = out
  }
  return poly
}
function effigy(f, s) {
  const p = (u, y, v) => [u * s, y, v]
  f.finish(0.73)
  f.hoop(brass, p(0.64, 0, 0), 5.18, 0.18, 0, PI / 2)
  f.hoop(glow, p(0.64, 0, 0), 5.46, 0.05, 0, PI / 2)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    f.rod(
      i % 2 ? brass : bone,
      p(0.65, 5.25 * cos(a), 5.25 * sin(a)),
      p(0.63, 6.17 * cos(a), 6.17 * sin(a)),
      0.16,
      0.016,
      5,
    )
  }
  f.oval(dark, p(0.69, 0.24, 0), 0.41, 1.96, 1.82)
  f.rod(bone, p(0.84, 0.72, 0), p(0.83, -2.69, 0), 1.16, 0.52, 6)
  f.oval(dark, p(1.37, -2.09, 0), 0.42, 0.51, 0.71)
  f.hoop(brass, p(1.62, -2.75, 0), 0.62, 0.105, 0, PI / 2)
  for (const k of sides) {
    const pt = (y, v, x = 1.11) => p(x, y, k * v)
    f.arc(
      brass,
      [pt(-0.37, 0.35), pt(-0.64, 1.23), pt(0.33, 1.71), pt(1.56, 1.02), pt(2.42, 0.4)],
      [0.12, 0.38, 0.42, 0.12],
      16,
    )
    f.arc(
      bone,
      [pt(1.08, 1.12), pt(1.62, 2.52), pt(0.5, 3.8), pt(-1.04, 3.04), pt(-0.72, 2.46), pt(0.19, 2.74)],
      [0.82, 0.77, 0.53, 0.31, 0.16, 0.002],
      27,
      9,
      0.066,
    )
    f.arc(dark, [pt(0.18, 0.21, 1.97), pt(0.62, 0.85, 1.86), pt(1.34, 1.69, 1.63)], [0.19, 0.49, 0.06], 11)
    f.rod('#fff4ab', pt(0.16, 0.42, 2.06), pt(0.46, 1.18, 2.04), 0.073, 0.175)
    f.arc(brass, [pt(1.2, 0.83, 1.8), pt(2.65, 1.43), pt(4.36, 0.74)], [0.4, 0.33, 0.007], 9)
    f.rod(glow, pt(0.86, 0.01, 2.06), pt(2.42, 0.01, 1.16), 0.14, 0.055)
  }
}
// One soft billboard per first impact. The moving edge rolls up from the
// floor, fading before it reaches eye height in the centre of the lane.
function rockDust(group, count) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { grain: stone.uniforms.grain },
    vertexShader: `
      varying vec2 uv0;
      varying vec2 phase;
      void main(){
        phase=vec2(instanceMatrix[1].y,instanceMatrix[2].z);
        vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        p.xy+=position.xy*vec2(1.,.51)*instanceMatrix[0].x;
        uv0=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 uv0;
      varying vec2 phase;
      uniform sampler2D grain;
      void main(){
        vec2 uv=uv0+vec2(phase.y,-phase.x*.3);
        float n=texture2D(grain,uv*.84).r*.63+texture2D(grain,uv*.29).g*.37;
        float edge=length(uv0*2.-1.)+.48*(.5-n);
        float shape=(1.-smoothstep(.15,.98,edge))*smoothstep(.0,.13,uv0.y);
        vec3 c=mix(vec3(.24,.112,.12),vec3(.87,.49,.24),n);
        gl_FragColor=vec4(c,shape*.48*(1.-phase.x)*smoothstep(0.,.12,phase.x));
      }`,
  })
  const cloud = new T.InstancedMesh(new T.PlaneGeometry(), mat, count)
  cloud.visible = false
  cloud.frustumCulled = false
  cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cloud.userData.release = () => {
    mat.dispose()
    cloud.geometry.dispose()
    cloud.dispose()
  }
  group.add(cloud)
  const matrix = new T.Matrix4()
  return (age, origin, pieces) => {
    cloud.count = 0
    for (const a of pieces) {
      const hit = a.state?.landing
      if (!hit) continue
      const u = (age - hit.time) / 0.68
      if (u < 0 || u >= 1) continue
      const size = (1.34 + u * 4.2) * hit.force
      matrix.makeScale(size, u, a.seed)
      matrix.setPosition(origin.x + hit.x, 0.18 * size, origin.z + hit.z)
      cloud.setMatrixAt(cloud.count++, matrix)
    }
    cloud.visible = cloud.count > 0
    if (cloud.visible) cloud.instanceMatrix.needsUpdate = true
  }
}
export function hornPass(group, batch, moving, b) {
  const { x, z } = b,
    f = batch(x, z),
    rand = seed(439)
  f.box(dark, [x, 19, z], 18, 10, 18)
  const lamps = []
  for (const s of sides) {
    for (const u of [-8, -4, 0, 4, 8]) {
      const p = (y, v) => [x + u, y, z + s * v]
      const path = [p(0, 8.94), p(8, 8.94), p(10, 8.68), p(12.54, 7.23), p(13.71, 4.35), p(13.72, 0)]
      f.arc(0x433147, path, [0.44, 0.37, 0.52, 0.62, 0.44, 0.41], 28, 10)
      f.finish(0.73)
      for (const q of sides) {
        f.arc(
          brass,
          path.map(([a, b, c]) => [a + q * 0.36, b, c]),
          [0.093, 0.072, 0.126, 0.19, 0.132, 0.093],
          24,
          6,
        )
        const ledge = (d, y, v) => [x + u + q * d, y, z + s * v]
        if (Math.abs(u + q * 2) < 8) {
          f.arc(
            bone,
            [ledge(0, 7.65, 8.57), ledge(0.41, 9.43, 8.44), ledge(1.34, 10.72, 8.07), ledge(2, 11.1, 8.05)],
            [0.134, 0.105, 0.057, 0.032],
            14,
            6,
          )
          f.arc(
            brass,
            [ledge(0, 8.4, 8.81), ledge(0.46, 10.89, 8.16), ledge(1.42, 13.07, 5.75), ledge(2, 13.61, 0)],
            [0.23, 0.12, 0.19, 0.08],
            19,
            6,
          )
        }
      }
      f.arc(
        bone,
        [p(7.7, 8.37), p(10, 8.17), p(12.21, 6.99), p(13.31, 4.28), p(13.32, 0)],
        [0.17, 0.094, 0.12, 0.064, 0.055],
        20,
        6,
      )
      f.rod(dark, p(0, 8.92), p(8, 8.92), 0.44, 0.32)
      for (const y of [0.12, 0.42, 1, 6.44, 6.9, 8])
        f.rod(brass, p(y, 8.92), p(y + 0.21, 8.92), 0.64, 0.56, 10)
      for (let j = 0; j < 7; j++) {
        const a = (j * PI) / 6
        const pt = (h, r) => [x + u + cos(a) * r, h, z + s * (8.92 - r * sin(a))]
        f.rod(j % 2 ? brass : 0x705238, pt(1, 0.4), pt(6.51, 0.32), 0.072, 0.048, 6)
        f.arc(
          brass,
          [pt(6.89, 0.44), pt(7.51, 0.96), pt(8.13, 0.53), pt(8.88, 0.45)],
          [0.064, 0.042, 0.071, 0.003],
          9,
          5,
        )
      }
      f.rod(glow, p(6.83, 8.48), p(7.53, 8.48), 0.03, 0.37, 7)
      f.rod('#ffdc73', p(7.53, 8.48), p(8.18, 8.48), 0.37, 0.025, 7)
      f.finish(0)
      const lantern = bloom(group, 0xff963a, ...p(7.51, 7.9), 4, 0.72)
      lamps.push({ u, lantern })
      const lamp = forge(stone)
      for (const q of sides) {
        lamp.rod('#50ffde', [q * 0.31, 0.08, 0], [q * 1.84, 0.08, 0], 0.052, 0.021, 5)
        lamp.rod('#50ffde', [q * 0.7, 0.08, 0], [0, 0.08, -0.92], 0.054, 0.016, 5)
      }
      const inlay = lamp.mesh()
      inlay.position.set(x + u, 0, z + s * 7.42)
      inlay.rotation.y = s < 0 ? PI : 0
      inlay.visible = false
      group.add(inlay)
      lamps.at(-1).inlay = inlay
    }
    f.rod(brass, [x - 9, 0.05, z + 6 * s], [x + 9, 0.05, z + 6 * s], 0.074)
    for (let j = 0; j < 3; j++)
      f.rod(brass, [x + s * 9, 14 + j * 3, z - 9], [x + s * 9, 14 + j * 3, z + 9], 0.25)
  }
  const fragments = [],
    whole = forge(stone)
  const sites = Array.from({ length: 54 }, (_, i) => [
    (rand() - 0.5) * (i < 10 ? 5 : 18),
    (rand() - 0.5) * (i < 10 ? 6 : 14),
  ])
  const relief = forge(stone)
  for (const s of sides) effigy(relief, s)
  const ornament = relief.mesh().geometry
  const sections = splitRelief(ornament, sites)
  for (const [k, site] of sites.entries()) {
    const poly = cell(sites, site)
    const [u, v] = site
    const shape = new T.Shape(poly.map(([a, c]) => new T.Vector2((a - u) * 0.965, (c - v) * 0.965)))
    const geo = new T.ExtrudeGeometry(shape, {
      depth: 0.91,
      bevelSegments: 1,
      bevelSize: 0.014,
      bevelThickness: 0.045,
    })
    geo.translate(0, 0, -0.455).rotateY(-PI / 2)
    const part = forge(stone),
      c = [0x3e3344, 0x4e3a40, 0x302a3d, 0x564653][fragments.length % 4]
    part.add(geo, c, [0, 0, 0])
    whole.add(geo, c, [0, v, u])
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        d = poly[(i + 1) % poly.length]
      if (Math.hypot(a[0] - d[0], a[1] - d[1]) < 0.06) continue
      for (const s of sides) {
        const pt = ([a, b]) => [0.5 * s, b, a]
        whole.rod(glow, pt(a), pt(d), 0.047, 0.017, 5)
        const edge = ([a, b]) => [0.5 * s, (b - v) * 0.965, (a - u) * 0.965]
        part.rod(i % 3 ? brass : '#ff6b25', edge(a), edge(d), 0.031, 0.009, 5)
      }
    }
    const m = part.mesh()
    m.geometry.translate(0, v, u)
    if (sections[k]) m.geometry = mergeGeometries([m.geometry, sections[k]])
    m.geometry.computeBoundingBox()
    const box = m.geometry.boundingBox
    const center = box.getCenter(new T.Vector3())
    const half = box.getSize(new T.Vector3()).multiplyScalar(0.5)
    m.geometry.translate(0, -center.y, -center.z)
    group.add(m)
    fragments.push({ m, u: center.z, y: center.y + 7, half, seed: rand(), twist: rand() * 2 - 1 })
  }
  const wall = whole.mesh()
  const dust = rockDust(group, fragments.length)
  wall.geometry = mergeGeometries([wall.geometry, ornament])
  wall.position.set(x, 7, z)
  group.add(wall)
  let flying = false
  for (const a of fragments) a.m.visible = false
  moving.push((t, g) => {
    const age = g.time - (g.journey.breakTime ?? -100)
    wall.visible = !b.open && wall.position.distanceToSquared(g.p) < 130 ** 2
    const near = wall.position.distanceToSquared(g.p) < 86 ** 2
    for (const { u, lantern, inlay } of lamps) {
      lantern.visible = near
      inlay.visible = near && b.open && age > 0.12 + Math.abs(u) * 0.044
    }
    const active = b.open && age >= 0 && age < lifetime
    if (!active && !flying) return
    if (active && (!flying || fragments[0].impact !== g.journey.impact)) {
      const point = g.journey.impact.clone()
      point.z -= z
      for (const a of fragments) {
        a.impact = g.journey.impact
        a.state = releaseBlock(a, point, g.journey.breakSide, g.journey.breachKind === 'Ram')
      }
    }
    flying = active
    for (const { m, state } of fragments) {
      m.visible = active
      if (!active) continue
      const { pos, rot, scale } = advanceBlock(state, age)
      m.position.set(x + pos.x, pos.y, z + pos.z)
      m.quaternion.copy(rot)
      m.scale.setScalar(scale)
    }
    dust(active ? age : 100, b, fragments)
  })
}
