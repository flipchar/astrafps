import { aqueduct } from './aqueduct.js'
import { launchArt } from './launchArt.js'
import { emberRoad } from './emberline.js'
import { flywheel } from './flywheel.js'
import { tidewing } from './tidewing.js'
import { hornPass } from './hornpass.js'
import { rosecrypt } from './rosecrypt.js'
import { breakwater } from './breakwater.js'
import { soundHall } from './soundHall.js'
import { irisCourt } from './irisCourt.js'
import { homeLights } from './homeLight.js'
import { harbor } from './harbor.js'
import { glassworks } from './glassworks.js'
import { carillon } from './carillon.js'
import { echoBridge } from './echoBridge.js'
import { starbridge } from './starbridge.js'
import { skyglassArt } from './skyglassArt.js'
import { sanctum, hues } from './sanctums.js'
import { portcullises } from './portcullis.js'
import { monuments } from './monuments.js'
import { rainCourt } from './rain.js'
import { rainBridge } from './rainBridge.js'
import { gullGallery } from './gullwing.js'
import { stormBridge } from './stormwalk.js'
import { crownworks } from './crownworks.js'
import { castingHall, furnaceWall } from './castingHall.js'
import { foundryTram } from './tramArt.js'
import { hoistCrest } from './hoistCrest.js'
import { pearlReef } from './reef.js'
import { whalebone } from './whalebone.js'
import { drydock } from './drydock.js'
import { heliostats } from './heliostat.js'
import { solarPier, solarPost } from './solarPier.js'
import { shrines } from './beacons.js'
import { marrowBridge } from './marrow.js'
import { finwalk } from './finwalk.js'
import { longFossil } from './longFossil.js'
import { quay } from './quay.js'
import { chapels } from './chapels.js'
import { scriptorium } from './scriptorium.js'
import { lunarium } from './lunarium.js'
import { corona } from './corona.js'
import { tideArcade } from './tideway.js'
import { tailrace } from './tailrace.js'
import { phase } from './paddles.js'
import { wheelhouse } from './atlas.js'
import { profile, bells, crucibles, tollCooldown, swing } from './belfry.js'
import { targetSeals } from './targetSeals.js'
import { casting as renderCrucible, gantries } from './casting.js'
import { north } from './north.js'
import { wayfinding } from './wayfinding.js'
import { takeoff } from './takeoff.js'
import { censer, lunarGlass, moonwalk } from './lancets.js'
import * as T from 'three'
import { forge, selectDetail } from './forge.js'
import { stone, flames } from './finish.js'
import { PI, cos, sin, glow, seed } from './art.js'
import { canal, furnaces, links, tokens, whispers } from './atlas.js'
import { elevation } from './layouts.js'
const brass = 0xb98345,
  patina = 0x34615c,
  iron = 0x292738,
  ash = 0x524749
const sides = [-1, 1]
export function meridian(group, map, bannerGeo, fabric) {
  const { blocks, doors, terrain } = map
  const rng = seed(655)
  const fires = [],
    chunks = new Map(),
    parts = [],
    moving = []
  function batch(x, z) {
    const id = Math.floor(x / 60) + 256 * Math.floor(z / 60)
    if (!chunks.has(id)) chunks.set(id, forge(stone, true))
    return chunks.get(id)
  }
  function tint(x, z) {
    if (z < -249 && x < -119) return '#2effdc'
    if ((z < -258 && x > 116) || (z < -169 && x > 204)) return '#ff418e'
    return z < -100 ? '#db89ff' : x < -84 ? '#22e2ff' : x > 84 ? '#ff3e1a' : '#ffb238'
  }
  function spire(x, z, r, h, detail = true) {
    const { rod, box, arc } = batch(x, z)
    rod(iron, [x, -2, z], [x, h, z], r * 1.28, r, 10)
    for (const y of [1, h * 0.67, h]) rod(ash, [x, y - 0.81, z], [x, y, z], r * 1.31, r * 1.19, 10)
    rod(patina, [x, h, z], [x, h + r * 3.1, z], r * 1.12, 0, 9)
    if (!detail) return
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        u = sin(a) * r,
        v = cos(a) * r
      rod(ash, [x + u * 1.13, 0, z + v * 1.13], [x + u, h + r, z + v], r * 0.164, r * 0.092, 6)
      rod(brass, [x + u, h, z + v], [x + u, h + r * 1.64, z + v], r * 0.16, 0, 6)
      const X = x + 1.106 * r * sin(a + 0.39),
        Z = z + 1.106 * r * cos(a + 0.39)
      rod(tint(x, z), [X, h * 0.72, Z], [X, h - 0.91, Z], 0.114, 0.044, 5)
    }
  }
  function vault(x, z, y, r, turn = false) {
    const { rod, arc } = batch(x, z)
    for (const s of sides) {
      const path = [
        [s * r, 0],
        [s * r, y],
        [s * r * 0.97, y + r * 0.25],
        [s * r * 0.63, y + r * 0.77],
        [0, y + r * 1.16],
      ].map(([u, h]) => [x + (turn ? 0 : u), h, z + (turn ? u : 0)])
      // Cantilever the west springer from the wall above the new runnel.
      if (x === -42 && z === -66 && s < 0) {
        path[0] = [-54, 8.7, -61]
        path[1] = [-53.8, 11, -63]
      }
      arc(ash, path, [1.33, 1.14, 1.09, 0.92, 0.72], 15, 8)
      for (const f of sides)
        arc(
          brass,
          path.map(([u, h, v]) => [u + (turn ? f * 0.81 : 0), h, v + (turn ? 0 : f * 0.81)]),
          [0.16, 0.135, 0.11, 0.08, 0.063],
          14,
          5,
        )
    }
  }
  function torch(x, z, y = 0) {
    censer(batch(x, z), x, z, y)
    fires.push(x, y + 3.46, z)
  }
  for (const b of blocks) {
    if (b.monument) continue
    if (b.crownPost || b.mask || b.column || b.crypt || (b.pier && b.z < -160 && b.x > 80)) continue
    const { x, z, w, d } = b
    if (b.pier) {
      if (solarPost(b)) {
        solarPier(batch(x,z),b)
        continue
      }
      if (x === -180 && z === 48) continue
      if (x === 150 && z === -96) continue
      if ((!x && !z) || (Math.abs(x) === 36 && z === -24)) continue
      if (x === -240 && z === 96) {
        const f = batch(x, z)
        f.rod(iron, [x, -1, z], [x, 13.7, z], 3.24, 2.4, 16)
        for (const y of [1, 6.7, 12.8]) f.rod(brass, [x, y, z], [x, y + 0.56, z], 3.32, 3.2, 16)
        for (let i = 0; i < 16; i++) {
          const a = (i * PI) / 8
          f.rod(
            patina,
            [x + 3.1 * cos(a), 1, z + 3.1 * sin(a)],
            [x + 2.5 * cos(a), 13, z + 2.5 * sin(a)],
            0.23,
          )
        }
        continue
      }
      spire(x, z, Math.min(w, d) * 0.91, b.h + 7, true)
      continue
    }
    const { box, rod } = batch(x, z)
    const { inside, crown } = b
    const h = b.h - 0.34
    if (crown) spire(crown.x, crown.z, 2.4, h + crown.rise, crown.detail)
    const mat = x < -84 ? 0x365056 : x > 84 ? 0x563838 : ash
    const facade = batch(x, z)
    if (inside) facade.finish(-1)
    const [cx, cz, width, depth] = furnaceWall(x, z, w, d) ?? [x, z, w * 2, d * 2]
    box(mat, [cx, h * 0.5 - 0.3, cz], width, h + 1, depth)
    if (inside) facade.finish(0)
    for (let y of [0.37, h * 0.78, h]) box(iron, [cx, y, cz], width + 0.32, 0.53, depth + 0.32)
    box(brass, [cx, h + 0.29, cz], width + 0.17, 0.093, depth + 0.17)
    if (b.z === -252 && b.h === 6.24) continue
    if (x === -312 && z === 96 && d === 33) {
      lunarGlass(group, batch, moving, b)
      continue
    }
    const count = Math.ceil(Math.max(w, d) / 5)
    for (let j = 0; j < count; j++) {
      const f = (2 * (j + 0.5)) / count - 1
      const u = x + (w >= d ? f * w : 0),
        v = z + (w < d ? f * d : 0)

      for (let s of sides) {
        const X = u + (w < d ? s * w : 0),
          Z = v + (w >= d ? s * d : 0)
        if (Math.abs(X + 162) < 10 && Math.abs(Z + 252) < 4) continue
        if (Z === -243 && X >= -254 && X <= -172) continue
        if (X === -153 && Z === -393) continue
        if (Z === -201 && Math.abs(X+318)<15) continue
        if (X >= -345 && X <= -284 && Z >= -267 && Z <= -219) continue
        if ((X === -303 || X === -285) && Z >= -321 && Z <= -297) continue
        if ((X === 255 || X === 285) && Z >= 25 && Z <= 45) continue
        if ((Z === 45 && Math.abs(X - 246) < 5) || (Z === 51 && Math.abs(X - 288) < 5)) continue
        rod(iron, [X, 0, Z], [X, h + 0.91, Z], 0.64, 0.391, 6)
        rod(brass, [X, h, Z], [X, h + 2.93, Z], 0.47, 0, 5)
        if (inside && X >= -366 && X <= -271 && Z >= -217 && Z <= -119) {
          for(const y of [h*.42,h*.68]) {
            rod(brass,[X,y-.27,Z],[X,y+.23,Z],.74,.65,8)
            rod('#ffb961',[X,y+.23,Z],[X,y+.41,Z],.62,.63,8)
          }
          continue
        }
        if (inside && X >= 190 && X <= 335 && Z <= -303) {
          for (const y of [h * 0.33, h * 0.69]) rod(brass, [X, y - 0.27, Z], [X, y + 0.23, Z], 0.74, 0.65, 8)
          continue
        }
        if (inside && X >= 219 && X <= 357 && Z <= -170 && Z >= -285) {
          const low = h * 0.38,
            top = h * 0.72
          for (const y of [low, top]) rod(brass, [X, y - 0.39, Z], [X, y + 0.37, Z], 0.81, 0.68, 8)
          rod(brass, [X, low, Z], [X, top, Z], 0.58, 0.51, 8)
          for (const s of sides) {
            const point = (r, y) => [X + (w < d ? s * r : 0), y, Z + (w >= d ? s * r : 0)]
            rod('#ff6594', point(0.68, low + 0.24), point(0.58, top - 0.24), 0.108, 0.06, 5)
          }
        } else if (inside) rod(tint(x, z), [X, h * 0.37, Z], [X, h * 0.67, Z], 0.684, 0.57, 6)
      }
    }
  }
  // The orrery is visible from the southern approach and both return corridors.
  const core = batch(0, 0)
  for (let i = 0; i < 5; i++)
    core.rod(i % 2 ? brass : iron, [0, i * 1.6, 0], [0, i * 1.6 + 1.59, 0], 8 - i, 7 - i, 16)
  core.rod(iron, [0, 8, 0], [0, 20, 0], 3.2, 1.7, 12)
  for (let j = 0; j < 4; j++) {
    const f = forge(stone),
      r = 11 + j * 1.56
    f.finish(0.8)
    f.hoop(brass, [0, 0, 0], r, 0.46, 0, 0, 0, 96)
    f.hoop('#ff9c24', [0, 0, 0], r - 0.49, 0.065, 0, 0, 0, 96)
    f.hoop(iron, [0, 0, 0], r + 0.68, 0.09, 0, 0, 0, 96)
    for (let i = 0; i < 48; i++) {
      const a = (i * PI) / 24
      if (i % 6 === 0) {
        f.hoop(iron, [(r + 0.48) * sin(a), (r + 0.48) * cos(a), 0], 0.78, 0.16, 0, 0, 0, 12)
        f.rod(
          j % 2 ? '#fff487' : '#ffa83d',
          [(r + 0.52) * sin(a), (r + 0.52) * cos(a), -0.56],
          [(r + 0.52) * sin(a), (r + 0.52) * cos(a), 0.56],
          0.23,
        )
      }
      f.rod(
        brass,
        [r * sin(a), r * cos(a), 0],
        [(r + (i % 6 ? 0.71 : 2.1)) * sin(a), (r + (i % 6 ? 0.71 : 2.1)) * cos(a), 0],
        0.176,
        0,
      )
    }
    const m = f.mesh()
    m.position.y = 29
    group.add(m)
    moving.push((t) => m.rotation.set(0.34 + j * 0.7, t * 0.12 + j * 0.91, t * 0.09))
  }
  const eclipseSun = new T.Mesh(
    new T.SphereGeometry(4, 40, 28),
    new T.ShaderMaterial({
      vertexShader: `varying vec3 v,n;void main(){
      vec4 wp=modelMatrix*vec4(position,1.);
      v=cameraPosition-wp.xyz;n=normal;
      gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
      fragmentShader: `varying vec3 v,n;void main(){
      float rim=pow(1.-clamp(dot(normalize(v),normalize(n)),0.,1.),4.);
      gl_FragColor=vec4(vec3(.045,.013,.024)+vec3(3.,1.46,.21)*rim,1.);
    }`,
    }),
  )
  eclipseSun.position.set(0, 29, 0)
  group.add(eclipseSun)
  moving.push((t, g) => (eclipseSun.visible = eclipseSun.position.distanceToSquared(g.p) < 190 ** 2))
  core.hoop('#ffd147', [0, 29, 0], 4.18, 0.14)
  glow(group, 0xff8427, 0, 29, 0, 43, 0.86)
  for (let s of sides) {
    for (let j = 0; j < 6; j++) {
      const x = s * (21 + j * 11)
      vault(x, -74, 23, 5.5)
      spire(x + 5.5 * s, -74, 1.81, 31 + rng() * 17)
    }
    for (let z of [58, 82, 117, 163]) {
      const w = z === 163 ? 36 : z === 58 ? 22 : 14
      spire(s * w, z, 2.14, 18 + rng() * 9)
      const flag = new T.Mesh(bannerGeo, fabric)
      flag.position.set(s * (w - 4.9), 14, z)
      flag.scale.setScalar(1.63)
      group.add(flag)
      batch(w * s, z).rod(brass, [s * w, 21.36, z], [s * (w - 8), 21.36, z], 0.153)
      torch(s * (w - 2.8), z)
    }
    for (const z of [-78, -100, -232, -253, -355]) {
      if (s === 1) vault(0, z, 9, 14)
      spire(s * 14, z, 2.46, 22 + rng() * 9)
      torch(s * 11, z + 4)
    }
  }
  // Airy double nave over the deep-blue reservoir.
  for (let z of [-73, -48, -23, 2]) {
    for (let s of sides) {
      spire(-260 + s * 35, z, 3.54, 31)
      vault(-260 + s * 24, z, 15, 12)
    }
    vault(-260, z, 26, 12)
  }
  const cascade = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 tc; void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 tc; uniform float clock;uniform sampler2D grain;
 void main(){vec3 f=texture2D(grain,vec2(tc.x*.36,tc.y*.19+clock*.33)).rgb;
 float foam=smoothstep(.72,1.07,1.-tc.y+.34*f.g);
 gl_FragColor=vec4(mix(vec3(.006,.21,.23),vec3(.39,1.,1.),f.g*.56+foam*.66),1.);}`,
  })
  const plane = new T.PlaneGeometry(10, 21)
  pearlReef(group, batch, moving, vault, torch, cascade, bannerGeo, fabric)
  whalebone(group,batch,moving)
  const outflow = new T.Mesh(plane, cascade)
  outflow.position.set(-102, 7.6, 41.08)
  outflow.scale.set(0.4, 15.34 / 21, 1)
  group.add(outflow)
  glow(group, 0x33efff, -102, 0.6, 41.5, 9, 0.65)
  // Cross-fed channels above the western gallery, with falling sheets along its outer wall.
  const canalHouse = batch(-135, -90)
  aqueduct(group, batch, moving, terrain)
  for (const z of [-104, -64]) {
    canalHouse.box(patina, [-132, 24, z], 66, 2.4, 4.6)
    for (let i = 0; i < 6; i++) vault(-159.5 + i * 11, z, 16.9, 5.5)
    for (const s of sides) {
      const Z = z + s * 2.35
      for (const y of [23, 25]) canalHouse.rod(brass, [-165, y, Z], [-99, y, Z], 0.22)
      canalHouse.rod('#3deaff', [-165, 24, Z], [-99, 24, Z], 0.11)
    }
  }
  for (const x of [-154, -143, -132, -121, -110]) {
    const falls = new T.Mesh(plane, cascade)
    falls.position.set(x, 11.38, -101.36)
    falls.scale.set(0.86, 1.1, 1)
    group.add(falls)
    glow(group, 0x33efff, x, 10, -100, 16, 0.47)
  }
  for (let i = -2; i <= 2; i++) {
    const x = -132 + 11 * i
    canalHouse.arc(
      patina,
      [
        [x, 24, -104],
        [x, 28, -96],
        [x, 30, -84],
        [x, 28, -72],
        [x, 24, -64],
      ],
      [0.78, 0.57, 0.53, 0.57, 0.78],
      24,
    )
    canalHouse.hoop(brass, [x, 26, -84], 2.65, 0.21, PI / 2)
    canalHouse.hoop('#58e4ff', [x, 25.9, -84], 2.39, 0.12, PI / 2)
    canalHouse.rod(brass, [x, 30, -84], [x, 26, -84], 0.23)
  }
  const gantry = batch(150, -96)
  flywheel(group, map, batch, moving)
  emberRoad(group, map, batch, moving)
  for (let s of sides) {
    const z = -96 + 15.35 * s
    for (const y of [18, 25]) gantry.rod(brass, [112, y, z], [189, y, z], 0.41)
    for (let i = 0; i < (s < 0 ? 9 : 10); i++) {
      const x = 112 + 7.7 * i
      gantry.rod(iron, [x, i % 2 ? 25 : 18, z], [x + 7.7, i % 2 ? 18 : 25, z], 0.62)
    }
    for (let i = 0; i < 5; i++) {
      const x = 120 + 15 * i
      gantry.rod(iron, [x, 0, z], [x, 27, z], 1.28, 0.97)
      gantry.rod('#ff8732', [x, 16, z - s], [x, 24, z - s], 0.23, 0.11)
      const wheel = forge(stone)
      for (let r of [2.4, 4.11, 4.68]) wheel.hoop(r === 4.11 ? '#ff5112' : brass, [0, 0, 0], r, 0.21)
      for (let j = 0; j < 20; j++) {
        const a = (j * PI) / 10
        wheel.rod(brass, [4.62 * cos(a), 4.62 * sin(a), 0], [5.41 * cos(a), 5.41 * sin(a), 0], 0.45, 0.31, 5)
        if (j % 4 === 0) wheel.rod(iron, [0, 0, 0], [4.5 * cos(a), 4.5 * sin(a), 0], 0.34)
      }
      const m = wheel.mesh()
      m.position.set(x, s < 0 && i === 4 ? 29 : 21, z - s * 1.76)
      group.add(m)
      moving.push((t, g) => {
        m.visible = Math.abs(g.p.x - x) < 112 && Math.abs(g.p.z - z) < 112
        m.rotation.z = t * s * (i % 2 ? 0.28 : -0.24)
      })
    }
  }
  for (const x of [-282, -264, -246]) {
    const m = new T.Mesh(plane, cascade)
    m.position.set(x, 10.5, -92.63)
    group.add(m)
    glow(group, 0x24ffee, x, 2, -91, 21, 0.58)
  }
  const releaseRain = rainCourt(group, batch, moving, bannerGeo, fabric)
  stormBridge(group, batch, moving, terrain)
  rainBridge(group,batch,moving)
  gullGallery(group,batch,moving)
  const releaseSigns = wayfinding(group, map, batch)
  group.userData.release = () => {
    releaseSigns()
    releaseRain()
    cascade.dispose()
    plane.dispose()
  }
  // Cast bells suspended above the foundry galleries.
  const casting = forge(stone, true)
  casting.finish(0.75)
  const inner = profile
    .slice(0, -2)
    .reverse()
    .map(([r, h]) => [r - 0.25, h])
  const lip = [...profile, [0, 7.11], ...inner, profile[0]]
  casting.add(
    new T.LatheGeometry(
      lip.map(([r, y]) => new T.Vector2(r, y)),
      40,
    ),
    0xb97a36,
    [0, 0, 0],
  )
  for (const [h, r] of [
    [0.27, 4.52],
    [0.71, 4.11],
    [2.5, 3.2],
    [2.84, 3.13],
    [5.3, 2.88],
    [5.71, 2.85],
    [6.76, 2.1],
  ]) {
    casting.hoop(h === 0.27 ? brass : iron, [0, h, 0], r, 0.089, PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    const at = (u, h, r) => [sin(a + u) * r, h, cos(a + u) * r]
    for (const s of sides) {
      casting.rod(iron, at(0, 3.08, 3.12), at(0.133 * s, 4.17, 2.99), 0.069)
      casting.rod(brass, at(0, 5.12, 2.93), at(0.133 * s, 4.17, 2.99), 0.083)
    }
    casting.rod('#ff9035', at(0, 3.57, 3.04), at(0, 4.72, 2.95), 0.066, 0.028)
  }
  casting.rod(iron, [0, 6.91, 0], [0, -0.46, 0], 0.25)
  casting.oval(iron, [0, -0.46, 0], 1.29)
  casting.hoop(brass, [0, -0.46, 0], 1.29, 0.138, PI / 2)
  const cast = casting.mesh()
  const ripple = new T.RingGeometry(0.65, 1.08, 96, 1).rotateX(-PI / 2)
  const chime = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 coord;
    void main(){coord=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
    void main(){
      float r=length(coord);
      float edge=abs(r-1.);
      float tail=smoothstep(.66,.97,r)*(1.-smoothstep(.97,1.,r));
      float ribs=.5+.5*cos(r*116.);
      float ray=pow(max(0.,cos(atan(coord.y,coord.x)*32.)),8.);
      float intensity=.71*exp(-edge*132.)+.19*exp(-edge*27.)+tail*(.037+.087*ribs+.17*ray);
      gl_FragColor=vec4(mix(vec3(1.,.28,.046),vec3(1.,.93,.62),exp(-edge*43.)),intensity);
    }`,
  })
  const pulse = new T.Mesh(ripple, chime)
  const clearFoundry = group.userData.release
  group.userData.release = () => {
    clearFoundry()
    ripple.dispose()
    chime.dispose()
  }
  const ready = forge(stone, true)
  ready.hoop('#ffe869', [0, -0.04, 0], 4.33, 0.073, PI / 2)
  ready.oval('#ffab25', [0, -1.51, 0], 0.68, 0.37, 0.68)
  const lamp = ready.mesh()
  function bellDetail(renderer, scene, camera, geometry) {
    const m = this.matrixWorld.elements
    const distance = Math.hypot(
      m[12] - camera.position.x,
      m[13] - camera.position.y,
      m[14] - camera.position.z,
    )
    selectDetail(renderer, geometry, distance)
  }
  for (const [i, { x, z, y }] of bells().entries()) {
    const { rod } = batch(x, z)
    rod(iron, [x, y + 7.61, z], [x, 40, z], 0.271)
    rod(iron, [x - 16, 39, z], [x + 16, 39, z], 0.68)
    const bell = cast.clone(),
      marker = lamp.clone(),
      shock = pulse.clone()
    bell.position.set(x, y, z)
    bell.onBeforeRender = marker.onBeforeRender = bellDetail
    bell.add(marker)
    group.add(bell, shock)
    moving.push((t, g) => {
      const dt = g.time - g.bells[i].last
      bell.visible = (x - g.p.x) ** 2 + (z - g.p.z) ** 2 < 185 ** 2
      marker.visible = dt >= tollCooldown
      const angle = swing(dt)
      bell.rotation.z = angle
      bell.position.x = x + 7.62 * sin(angle)
      shock.visible = dt < 0.65
      if (shock.visible) {
        shock.position.set(x, y - 1 - dt * 28, z)
        shock.scale.setScalar(3 + dt * 30)
      }
    })
  }
  for (let z of [-86, -48, -10]) vault(258, z, 26, 31)
  for (let i = -1; i <= 1; i++) vault(i * 18, -337, 14, 9)
  // Gallery bridges have an open lower crossing and a jumpable break at each end.
  quay(group, map, batch, moving)
  takeoff(group, batch, moving)
  chapels(group, map, batch, moving)
  drydock(group, map, batch, moving)
  harbor(group, batch, moving, bannerGeo, fabric)
  glassworks(group, batch, moving)
  starbridge(group, batch, moving)
  skyglassArt(group, map, batch, moving)
  carillon(group, map, batch, moving)
  marrowBridge(group, map, batch, moving)
  longFossil(group, batch, moving, map)
  for (const b of map.spans.filter(
    (b) =>
      !b.flywheel &&
      !b.marrow &&
      !b.storm &&
      !b.walk &&
      !b.corona &&
      !b.tailrace &&
      !b.ship &&
      !b.choir &&
      !b.crown &&
      !b.skyrail &&
      !b.petal &&
      !b.skyglass &&
      !b.belfry,
  )) {
    if(b.skiff){finwalk(batch(b.x,b.z),b);continue}
    const { x, z, w, d, h, bottom } = b
    const f = batch(x, z)
    f.box(iron, [x, (bottom + h) / 2, z], 2 * w, h - bottom, 2 * d)
    for (const s of sides) {
      for (let q of [bottom, h]) f.rod(brass, [x - w, q, z + s * d], [x + w, q, z + s * d], 0.112)
      for (let i = -w + 2; i < w; i += 4) {
        const X = x + i,
          Z = z + s * d
        f.arc(
          brass,
          [
            [X - 2, bottom, Z],
            [X, bottom - 1.6, Z],
            [X + 2, bottom, Z],
          ],
          [0.17, 0.094, 0.17],
          9,
          6,
        )
        f.rod(tint(x, z), [X, bottom - 1.31, Z], [X, bottom - 2.1, Z], 0.11, 0, 6)
      }
      for (let q of [-1, 1]) {
        const X = x + q * (w - 1.1),
          Z = z + s * d
        for (let j = 0; j < 39; j++)
          f.hoop(iron, [X, h + j * 0.68, Z], 0.437, 0.087, 0, ((j % 2) * PI) / 2, 0, 8)
      }
    }
    if (b.foundry) echoBridge(group, f, b, moving)
    else for (let i = -w + 0.5; i < w; i += 1) f.box(patina, [x + i, h, z], 0.966, 0.044, d * 2 - 0.25)
  }
  // Leaded clerestories and copper roof ribs enclose the west reservoir.
  const west = batch(-260, -44)
  west.box(0x1d3439, [-260, 41, -40], 113, 2, 114)
  // From the Tideworks the roof is seen edge on. Step back the high lanterns
  // and hang pointed tracery below the eaves to break up the long horizon.
  for (const s of sides) {
    const sideX = -260 + s * 56
    for (let i = 0; i < 9; i++) {
      const z = 16 - 14 * i
      const tall = i % 4 === 0
      const top = tall ? 54 : 43 + 4 * (i % 2)
      const f = batch(sideX, z)
      const point = (u, y, v) => [sideX + s * u, y, z + v]
      f.rod(iron, point(0, 23, 0), point(0, top, 0), 2.3, 1.43)
      f.rod(brass, point(0, 16, 0), point(0, 24, 0), 0.02, 2.52)
      f.rod(brass, point(0, top - 0.65, 0), point(0, top, 0), 2.12, 2.1)
      f.rod(patina, point(0, top, 0), point(0, top + (tall ? 13 : 7), 0), 2.21, 0.04)
      f.rod('#66ffee', point(1.86, 35, 0), point(1.66, top - 0.72, 0), 0.17, 0.09)
      if (i < 8) {
        for (const v of [0, -14]) {
          f.arc(
            patina,
            [point(0, 25, v), point(0, 34, v * 0.84 - 1.12), point(0, 38, -7)],
            [1.44, 0.82, 0.39],
            9,
            6,
          )
        }
        f.hoop(brass, point(0, 39, -7), 2.68, 0.22, 0, PI / 2, 0, 16)
      }
    }
  }
  for (const z of [-8, -40, -72]) {
    const f = batch(-260, z)
    const r = z === -40 ? 23 : 15
    // Keep the outside dome out of the playable space below the ceiling.
    f.add(new T.SphereGeometry(1, 32, 12, 0, 2 * PI, 0, PI / 2), patina, [-260, 41, z], [r, r * 0.91, r])
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      const pt = (t) => [-260 + r * cos(a) * cos(t), 41 + r * 0.92 * sin(t), z + r * sin(a) * cos(t)]
      f.arc(brass, [pt(0), pt(0.55), pt(1.11), pt(PI / 2)], [0.49, 0.32, 0.28, 0.21], 12, 5)
    }
    f.rod(brass, [-260, 41 + r * 0.85, z], [-260, 48 + r, z], 2.8, 0)
  }
  for (let j = 0; j < 8; j++) {
    const z = 8 - j * 13.4
    for (const s of sides) {
      const x = -260 + s * 47.6
      west.arc(
        patina,
        [
          [x, 7, z],
          [x, 25, z],
          [x - 11 * s, 34, z],
          [-260, 41, z],
        ],
        [1.21, 0.97, 0.74, 0.34],
        21,
        8,
      )
      west.arc(
        brass,
        [
          [x, 7, z + 0.91],
          [x, 25, z + 0.91],
          [x - 11 * s, 34, z + 0.91],
          [-260, 41, z + 0.91],
        ],
        [0.15, 0.12, 0.08, 0.04],
        21,
        6,
      )
    }
  }
  for (let z of [-17, -44, -68]) {
    west.hoop(brass, [-260, 36, z], 7.41, 0.4, PI / 2)
    west.hoop('#46ece4', [-260, 35.8, z], 7.1, 0.173, PI / 2)
    for (let j = 0; j < 20; j++) {
      const a = (j * PI) / 10
      west.rod(iron, [-260 + 7 * sin(a), 36, z + 7 * cos(a)], [-260 + 9 * sin(a), 40, z + 9 * cos(a)], 0.26)
    }
    glow(group, 0x24eeff, -260, 29, z, 28, 0.54)
  }
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const x = -264 + s * (13 + i * 5)
      const m = new T.Mesh(plane, cascade)
      m.scale.set(0.49, 1.44, 0.49)
      m.position.set(x, 15, -74)
      group.add(m)
      west.rod(patina, [x - 2.5, 4, -73.9], [x - 2.5, 32, -73.9], 0.48)
    }
    for (let z of [-8, -24, -40, -56]) {
      const x = -264 + s * 21
      torch(x, z, elevation(terrain, x, z))
    }
  }
  function rose(x, y, z, r, lit) {
    const f = batch(x, z)
    for (let i = 0; i < 24; i++) {
      let a = (i * PI) / 12
      const at = (l, b = 0) => [x + l * cos(a + b), y + l * sin(a + b), z]
      f.rod(brass, at(0.12 * r), at(r), r * 0.014, r * 0.009)
      for (let s of sides)
        f.arc(lit, [at(0.31 * r), at(0.68 * r, 0.106 * s), at(0.96 * r)], [0.081, 0.132, 0.071], 8, 5)
    }
    for (let k of [0.13, 0.26, 0.92, 1]) f.hoop(brass, [x, y, z], r * k, 0.193)
    glow(group, lit, x, y, z + 1, 2.4 * r, 0.83)
  }
  rose(-264, 24, -78, 9, '#41fefa')
  tidewing(group, moving)
  rose(258, 28, -111, 16, '#ff432d')
  rose(0, 20, -364, 14, '#dc7aff')
  north(group, batch, rose, torch, terrain, moving)
  hornPass(group, batch, moving, map.fracture)
  rosecrypt(group, batch, moving, map)
  breakwater(group, moving, map)
  soundHall(group,batch,moving)
  irisCourt(group, batch, terrain, moving)
  homeLights(group, moving, terrain)
  monuments(group, batch, moving)
  shrines(group, batch, cascade, moving, terrain)
  // Suspended furnace and crucibles.
  const east = batch(258, -50)
  for (let s of sides)
    for (let z of [-13, -44, -75]) {
      const x = 258 + s * 44
      east.rod(iron, [x, 0, z], [x, 35, z], 4.11, 2.91, 12)
      for (let j = 0; j < 6; j++) east.hoop(brass, [x, 2 + j * 5, z], 4.16 - 0.17 * j, 0.33, PI / 2)
      for (let j = -3; j <= 3; j++)
        east.rod(
          '#ff5821',
          [x - s * 4, 2, z + j * 0.86],
          [x - s * 4, 9 - 0.37 * Math.abs(j), z + j * 0.86],
          0.22,
          0.13,
        )
      glow(group, 0xff5811, x - s * 4, 6, z, 24, 0.98)
      east.arc(
        brass,
        [
          [x, 24, z],
          [x, 32, z],
          [x - s * 6, 39, z],
          [258, 39, z],
        ],
        [1.48, 1.45, 1.19, 0.89],
        20,
        10,
      )
    }
  for (let s of sides)
    for (let j = 0; j < 5; j++) {
      const x = 258 + s * (17 + j * 4.2)
      east.box(0x220f1c, [x, 20, -103], 4.2, 38, 1)
      for (let k = -1; k <= 1; k++)
        east.rod('#ff3021', [x + k * 0.89, 9, -102], [x + k * 0.89, 36 - Math.abs(k) * 2, -102], 0.28, 0.19)
    }
  // The north transept opens under a ribbed lantern, framing the two side doors.
  const nave = batch(0, -138)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const x = s * (16 + i * 10)
      if (s < 0) continue // west wall opened into the Cantors' Loft
      // The Vestry occupies the second bay. A decorative pier here cut
      // straight across the open gate and hid the relic behind a false wall.
      if (i === 1) {
        vault(27, -171, 16, 7.5)
        continue
      }
      spire(x, -171, 2.41, 26 + 12 * cos(i * 0.64))
      vault(x, -171, 15, 5)
    }
    for (let z of [-114, -158]) {
      const x = s * 30
      spire(x, z, 2.1, 13)
      nave.arc(
        brass,
        [
          [x, 9, z],
          [x, 24, z],
          [x * 0.75, 33, z],
          [0, 40, -138],
        ],
        [1.3, 1, 0.77, 0.45],
        23,
        8,
      )
      for (let i = 0; i < 3; i++) {
        const X = x * (0.6 + i * 0.144)
        nave.rod(brass, [X, 17 + i * 2, z], [X, 30, z], 0.081)
        nave.rod('#d19aff', [X, 17 + i * 2, z], [X, 12 + i * 2, z], 0.41, 0)
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9
    const at = (r, h) => [r * cos(a), h, -138 + r * sin(a)]
    nave.arc(ash, [at(17, 34), at(15, 41), at(9, 46), at(0, 48)], [1, 0.81, 0.56, 0.27])
    nave.rod(brass, at(17, 35), at(17, 29), 0.23, 0)
    nave.rod('#bd6aff', at(5, 37), at(5, 21 + (i % 3) * 2), 0.23, 0)
  }
  for (const r of [5, 12, 17]) nave.hoop(brass, [0, 34, -138], r, 0.48, PI / 2)
  for (let i = 0; i < 3; i++) nave.hoop('#e794ff', [0, 30 + i, -138], 7 + i, 0.084, PI / 2)
  glow(group, 0xb857ff, 0, 29, -138, 52, 0.96)
  for (const s of sides) for (const z of [-123, -144, -162]) torch(s * 14, z, elevation(terrain, s * 14, z))
  // A dark eclipse hangs above the final nave.
  const eclipse = batch(0, -328)
  heliostats(group, map, batch, moving)
  for (let r of [11.4, 12.6, 15, 20]) eclipse.hoop(r < 13 ? '#ed52ff' : brass, [0, 30, -329], r, 0.21)
  for (let j = 0; j < 40; j++) {
    let a = (PI * j) / 20
    eclipse.rod(brass, [cos(a) * 12, 30 + sin(a) * 12, -329], [cos(a) * 22, 30 + sin(a) * 22, -329], 0.43, 0)
  }
  glow(group, 0xce34ff, 0, 30, -330, 68, 1)
  for (const s of sides) {
    for (let z of [77, 112]) torch(9.4 * s, z, elevation(terrain, 9.4 * s, z))
    for (let i = 0; i < 4; i++) {
      let x = s * (23 + i * 10)
      // Recess the west buttress into its actual block behind the bend.
      if (x === -53) spire(-54, -58, 2.61, 24 + rng() * 21)
      else if (i !== 2) spire(x, -63, 3.8, 24 + rng() * 21)
    }
    for (let z of [-310, -285, -337]) torch(s * 16, z, elevation(terrain, s * 16, z))
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      p = (r, y) => [cos(a) * r, y, sin(a) * r]
    core.arc(brass, [p(7, 0.5), p(4, 8), p(2.6, 14), p(5, 20)], [0.46, 0.53, 0.26, 0.096])
    if (i % 2 === 0) torch(cos(a) * 10, sin(a) * 10)
  }
  for (let i = 0; i < 7; i++)
    core.hoop(i % 2 ? brass : patina, [0, 8 + i * 1.82, 0], 3.71 - i * 0.14, 0.28, PI / 2)
  for (let r of [10.8, 11.3, 15.2, 15.6, 22.2]) core.hoop(brass, [0, 0.04, 0], r, 0.074, PI / 2)
  portcullises(group, doors, moving, vault)
  tokens.forEach(([x, z, name, c], i) => {
    const f = forge(stone),
      y = elevation(terrain, x * 6, z * 6)
    if (i >= 6) {
      const gem = hues[i - 6]
      f.finish(0.73)
      for (const q of sides) {
        f.hoop(brass, [0, 0, 0], 1.61, 0.086, 0.36 * q, 0, 0.66 * q)
        f.rod(c, [0, 1.61 * q, 0], [0, 2.13 * q, 0], 0.18, 0)
      }
      const rune = (points, r = 0.102) => {
        for (let l = 1; l < points.length; l++) f.rod(gem, [...points[l - 1], 0], [...points[l], 0], r)
      }
      if (i === 6)
        rune(
          [
            [0.47, 1.1],
            [-0.61, -0.08],
            [0.48, 0.08],
            [-0.4, -1.15],
          ],
          0.163,
        )
      if (i === 7)
        for (let k = 0; k < 6; k++) {
          const a = (k * PI) / 3,
            pt = (r, b = 0) => [r * cos(a + b), r * sin(a + b)]
          for (const q of sides) rune([pt(0), pt(0.72), pt(1, 0.32 * q)], 0.069)
          rune([pt(0.62), pt(1.37)], 0.064)
        }
      if (i === 8)
        for (const q of sides) {
          rune([
            [0, 1],
            [q * 0.93, 0.68],
            [q * 0.77, -0.46],
            [0, -1.14],
          ])
          rune([
            [q * 0.36, 0],
            [0, 0],
            [0, q * 0.42],
          ])
        }
      if (i === 9) {
        f.oval(gem, [0, 0, 0], 0.51)
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6
          f.rod(gem, [cos(a) * 0.64, sin(a) * 0.64, 0], [cos(a) * 1.32, sin(a) * 1.32, 0], 0.16, 0)
        }
      }
      sanctum(group, moving, x * 6, z * 6, i - 6)
    } else if (i === 1 || i === 3) {
      f.hoop(c, [0, 1.21, 0], 0.92, 0.166)
      f.rod(c, [0, 0.33, 0], [0, -1.49, 0], 0.146)
      for (let t of [-1.4, -0.92]) f.rod(c, [0, t, 0], [0.58, t, 0], 0.136)
    } else if (i === 4 || i === 5) {
      f.hoop(brass, [0, 0, 0], 2.08, 0.14)
      f.hoop(c, [0, 0, 0], 1.81, 0.062)
      for (const s of sides) {
        f.rod(c, [0, 0, 0], [0, s * 1.56, 0], 0.85, 0, 6)
        for (let j = 0; j < 6; j++) {
          const a = (j * PI) / 6
          f.rod(
            brass,
            [s * cos(a) * 2, 2 * s * sin(a), 0],
            [s * cos(a) * 2.65, s * sin(a) * 2.65, 0],
            0.18,
            0,
          )
        }
      }
    } else {
      f.hoop(c, [0, 0, 0], 1.43, 0.123)
      for (let j = 0; j < 8; j++) {
        const a = (PI * j) / 4
        f.rod(brass, [0, 0, 0], [sin(a) * 1.97, cos(a) * 1.97, 0], 0.13)
      }
      f.oval(c, [0, 0, 0], 0.53)
    }
    const m = f.mesh()
    m.position.set(x * 6, y + 2.47, z * 6)
    glow(m, i >= 6 ? hues[i - 6] : c, 0, 0, 0, 9, 0.86)
    group.add(m)
    moving.push((t, g) => {
      m.visible = !((i >= 6 ? g.journey.secrets : g.journey.mask) & (1 << i))
      m.rotation.y = Math.atan2(g.p.x - m.position.x, g.p.z - m.position.z) + 0.23 * sin(t * 1.52)
      if (i === 0 || i === 2) m.rotation.z = t * 0.39
      m.position.y = y + (i === 4 || i === 5 ? 4.65 : 2.46) + 0.33 * sin(t * 3)
    })
    const base = batch(x * 6, z * 6)
    for (let r of [2.41, 2.8, 3.3]) base.hoop(c, [x * 6, y + 0.031, z * 6], r, 0.051, PI / 2)
    if (i < 4) for (const s of sides) torch(x * 6 + s * 4.5, z * 6 + (i === 0 || i === 2 ? 3.9 * s : 0), y)
  })
  for (const [x, z] of whispers) {
    const f = batch(x * 6, z * 6)
    f.hoop('#ffd16b', [x * 6, 0.052, z * 6], 1.18, 0.067, PI / 2)
    for (let s of sides) f.rod(brass, [x * 6, 0.048, z * 6 + s], [x * 6 + s, 0.048, z * 6], 0.094)
  }
  for (const [x, z] of links) {
    const f = forge(stone)
    for (let i = 0; i < 3; i++)
      f.hoop(i === 1 ? '#6cffff' : brass, [0, 0, 0], 2.65 + i * 0.23, 0.094, 0, 0, 0, 72)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8,
        at = (r, h) => [r * cos(a), r * sin(a), h]
      f.arc('#6ce6ff', [at(2.74, 0), at(3.12, 0.28), at(3.59, 0)], [0.034, 0.138, 0.011], 8, 5)
      f.rod(patina, at(0.72, 0.31), at(2.5, 0), 0.023, 0.085)
    }
    f.oval('#39afff', [0, 0, 0], 0.57)
    const m = f.mesh()
    m.position.set(x, 3.2, z)
    const returning = z === links[0][1]
    if (returning) {
      m.position.y = 0.12
      m.rotation.order = 'YXZ'
      m.rotation.x = -PI / 2
      m.scale.z = 0.12
    }
    group.add(m)
    glow(m, 0x33ceff, 0, 0, 0, 9, 0.81)
    moving.push((t, g) => {
      m.visible = g.clear
      m.rotation.z = t * 0.7
      m.rotation.y = returning ? 0 : 0.33 * sin(t)
    })
  }
  // The bypass mill straddles the fast current. Runners can pass under both wheels.
  const chute = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    vertexShader: cascade.vertexShader,
    fragmentShader: `varying vec2 tc; uniform float clock; uniform sampler2D grain;
 void main(){
 vec2 uv=vec2(tc.x*2.+clock*.56,tc.y*1.6);
 float g=texture2D(grain,uv).g;
 float stream=texture2D(grain,uv*vec2(.3,4.)+g*.037).g;
 float bank=smoothstep(.42,.51,abs(tc.y-.5)+.055*g);
 float arrow=1.-smoothstep(.007,.042,abs(fract(tc.x*9.+clock*2.-abs(tc.y-.5))-.46));
 gl_FragColor=vec4(mix(vec3(.004,.069,.094),vec3(.15,.83,.94),.19*g+.58*stream*stream+.46*bank+.36*arrow),1.);
 }`,
  })
  const flow = new T.Mesh(plane, chute)
  flow.rotation.x = -PI / 2
  flow.scale.set(canal.w / 5, canal.d / 10.5, 1)
  flow.position.set(canal.x, 0.084, canal.z)
  group.add(flow)
  const previous = group.userData.release
  group.userData.release = () => {
    previous()
    chute.dispose()
  }
  for (const s of sides) {
    const x = canal.x,
      z = canal.z + s * 7.7
    const f = batch(x, z)
    f.rod(
      brass,
      [x - canal.w, 0.041, canal.z + s * canal.d],
      [x + canal.w, 0.041, canal.z + s * canal.d],
      0.119,
    )
    const mill = forge(stone)
    for (const q of sides) {
      for (const r of [2, 8.5, 9.3]) mill.hoop(r === 8.5 ? patina : brass, [0, 0, q], r, 0.21)
      for (let i = 0; i < 20; i++) {
        const a = (i * PI) / 10,
          P = (r) => [r * cos(a), r * sin(a), q]
        mill.rod(iron, P(0.5), P(9), 0.29, 0.19)
        mill.rod('#45e8ee', P(6), P(8), 0.095)
        if (q === 1)
          mill.box(
            patina,
            P(9.2).map((v, j) => (j === 2 ? 0 : v)),
            2,
            0.46,
            2.4,
            0,
            0,
            a + 0.3,
          )
      }
    }
    const wheel = mill.mesh()
    wheel.position.set(x, wheelhouse.y, z)
    group.add(wheel)
    moving.push((t, g) => (wheel.rotation.z = phase(g.time)))
    for (let q of sides) {
      const X = x + q * 12
      f.arc(
        iron,
        [
          [X, 0, z + s * 2.7],
          [X, 11, z + s * 2.7],
          [X - 5 * q, 24, z + s * 2.7],
          [x, 25, z + s * 2.7],
        ],
        [1.3, 1, 0.75, 0.66],
      )
      f.rod(brass, [X, 6, z + s * 2.7], [x, wheelhouse.y, z + s * 2.7], 0.52)
    }
  }
  batch(canal.x, canal.z).rod(brass, [canal.x, wheelhouse.y, 113], [canal.x, wheelhouse.y, 137], 0.94)
  tailrace(group, map, batch, moving)
  tideArcade(group, batch, moving)
  corona(group, map, batch, moving)
  scriptorium(group, batch, moving)
  lunarium(group, batch, moving)
  moonwalk(group, batch, moving, map)
  gantries(batch, fires)
  crownworks(group, map, batch, moving)
  castingHall(group, batch, moving)
  hoistCrest(group, map, batch, moving)
  foundryTram(group, batch, moving)
  const pots = crucibles(terrain)
  let potIndex = 0
  // Gantries and bell moulds above the chain hoist.
  for (const z of [84, 105, 126]) {
    const f = batch(258, z)
    for (let y of [30, 34]) f.rod(iron, [209, y, z], [307, y, z], 0.85)
    for (let i = 0; i < 16; i++) {
      const y = i % 2 ? 34 : 30
      f.rod(brass, [210 + i * 6, y, z], [216 + i * 6, 64 - y, z], 0.47)
    }
    for (const s of sides) {
      const { x, y: lip } = pots[potIndex]
      renderCrucible(group, moving, terrain, pots[potIndex], potIndex++)
      f.hoop(brass, [x, 30, z], 4, 0.48)
      f.hoop(iron, [x, 30, z], 3.24, 0.49)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        f.rod(iron, [x, 30, z], [x + cos(a) * 4, 30 + sin(a) * 4, z], 0.21)
      }
      const y = lip + 3
      for (let q of sides) {
        for (let j = 0; j < 20; j++)
          f.hoop(iron, [x + q * 3.6, y + ((30 - y) * j) / 19, z], 0.57, 0.14, 0, ((j % 2) * PI) / 2, 0, 10)
        f.rod(brass, [x + q * 3.6, y, z], [x + q * 2, y - 2, z], 0.21)
      }
      f.rod(iron, [x, y - 3, z], [x, y, z], 2.22, 3.54, 16)
      f.rod('#ff5013', [x, y, z], [x, y + 0.2, z], 3.45, 3.41, 16)
      for (let i of [0, 1.3, 2.9]) f.hoop(brass, [x, y - i, z], 3.54 - 0.4 * i, 0.16, PI / 2)
      for (let j = 0; j < 16; j++) {
        const a = (j * PI) / 8
        f.rod(
          '#ff601b',
          [x + 3.6 * cos(a), y, z + 3.6 * sin(a)],
          [x + 2.6 * cos(a), y - 2.37, z + 2.6 * sin(a)],
          0.117,
          0.02,
        )
      }
      glow(group, 0xff5118, x, y + 0.55, z, 15, 0.71)
    }
  }
  for (const [x, z] of furnaces) {
    const f = batch(x, z)
    const ground = (u, v) => [u, elevation(terrain, u, v) + 0.14, v]
    for (let r of [2.4, 2.67, 2.84]) {
      const pt = (j) => ground(x + r * cos((j * PI) / 16), z + r * sin((j * PI) / 16))
      for (let i = 0; i < 32; i++) f.rod(r === 2.67 ? '#ff5d13' : brass, pt(i), pt(i + 1), 0.072, 0.072, 5)
    }
    for (let i = -4; i <= 4; i++) {
      const h = Math.sqrt(5.8 - i * i * 0.25)
      const pt = (j) => ground(x + i * 0.5, z + (h * j) / 4)
      for (let j = -4; j < 4; j++) f.rod(iron, pt(j), pt(j + 1), 0.127, 0.127, 6)
    }
  }
  launchArt(group, map, stone, moving)
  for (const pad of map.pads.filter((a) => !a.launch))
    for (let r of [0.88, 1.21, 1.5])
      batch(pad.x, pad.z).hoop('#46ffef', [pad.x, pad.y + 0.052, pad.z], r, 0.046, PI / 2)
  for (const f of chunks.values()) {
    const m = f.mesh()
    m.geometry.computeBoundingSphere()
    group.add(m)
    parts.push(m)
  }
  group.add(flames(fires))
  // Accumulate colored bounce once in map space. The surface and paving shaders share it.
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const pen = canvas.getContext('2d')
  pen.fillStyle = 'black'
  pen.fillRect(0, 0, 1024, 1024)
  pen.translate(512, 512)
  pen.globalCompositeOperation = 'lighter'
  function pool(x, z, r, c, strength = 0.7, stretch = 1) {
    pen.save()
    pen.translate(x, z)
    pen.scale(r, r * stretch)
    const light = pen.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, c)
    light.addColorStop(0.52, c + '59')
    light.addColorStop(1, c + '00')
    pen.fillStyle = light
    pen.globalAlpha = strength
    pen.fillRect(-1, -1, 2, 2)
    pen.restore()
  }
  for (const b of blocks) {
    if (!b.inside) continue
    for (let i = 0; i < Math.max(b.w, b.d) / 3; i++) {
      const x = b.x + (b.w > 3 ? 3 - b.w + i * 6 : 0),
        z = b.z + (b.d > 3 ? 3 - b.d + i * 6 : 0)
      for (const s of sides) {
        const X = x + (b.d > b.w ? s * 3 : 0),
          Z = z + (b.d > b.w ? 0 : s * 3)
        const n =
          Math.sin(((b.d > b.w ? z : x) / 6) * 7.81 + Math.floor((b.d > b.w ? X : Z) / 6) * 3.47) * 2345
        if (n - Math.floor(n) > 0.61) pool(X, Z, b.d > b.w ? 10 : 3.3, tint(X, Z), 0.47, b.d > b.w ? 0.33 : 3)
      }
    }
  }
  for (let i = 0; i < fires.length; i += 3) pool(fires[i], fires[i + 2], 7, '#ff630d')
  for (const x of [48, 72]) pool(x, 90, 13, '#ff912a', 1)
  for (const x of [258, 270, 279, 288, 300]) pool(x, -291, 10, '#20eeff', 0.91)
  pool(270, -279, 11, '#ff4387', 0.85)
  for (const x of [198, 218, 238, 258, 278]) {
    pool(x, -315, 12, '#27dbff', 0.78)
    pool(x, -354, 13, '#ffb340', 0.96)
  }
  pool(231, -329, 14, '#fc5fc6', 1)
  for (const x of [255, 285]) pool(x, 35, 10, '#ff630d', 0.94, 1.53)
  pool(246, 45, 10, '#ff7411', 1)
  pool(288, 51, 10, '#ff7411', 1)
  for (const [x, z, , c] of tokens) pool(x * 6, z * 6, 12, c)
  pool(-234, -159, 31, '#51e2ff', 1)
  for (const s of [-1, 1]) for (const x of [-76, -96, -116]) pool(x, 120 + 13.9 * s, 12, '#8e37ff', 1)
  pool(-318, -156, 25, '#ff9bce', 1)
  for (const s of [-1, 1]) {
    pool(-318 + s * 30, -156, 20, '#10ffed', 1)
    for (const edge of [-1, 1])
      for (let i = 0; i < 5; i++)
        pool(-318 + s * 30 + edge * (12 - i * 1.05), -126.6 - i * 5.25, 5.4, '#ff9944', 1)
    for (let i = 0; i < 4; i++) pool(-318 + s * 18, -126 - i * 20, 13, '#29fff6', 0.81)
  }
  pool(126, -129, 12, '#b036ee', 0.81, 2)
  for (const s of sides) {
    for (const z of [130, 147]) pool(s * 9.4, z, 6, '#ff9122', 0.95)
    pool(18 * s, 144, 9, '#0c9dab', 0.5, 2.1)
  }
  pool(0, 0, 33, '#ff9b23', 1)
  pool(-30, -18, 25, '#24caff', 1)
  pool(30, -18, 25, '#ff2213', 1)
  pool(-261, 88, 23, '#22cfff', 0.74)
  pool(-177, 143, 18, '#38ffe6', 0.81)
  for (let x = -180; x < -55; x += 17) pool(x, -70, 11, '#22bcfd', 0.59)
  pool(-214, 178, 19, '#2398ff', 0.71)
  pool(117, 72, 16, '#ffb429')
  pool(84, 168, 18, '#ff4418', 1)
  for (let i = -3; i <= 3; i++) pool(84 + i * 6, 194, 5, i % 2 ? '#ff2157' : '#ff9642', 0.98, 2.7)
  pool(162, 117, 25, '#ff3304', 1, 1.22)
  pool(0, -330, 51, '#aa41ff', 0.63)
  pool(-246, -282, 24, '#05dfbe', 1)
  pool(276, -234, 39, '#8742bd', 0.33)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    pool(276 + cos(a) * 11, -234 + sin(a) * 11, 6, '#39adff', 0.7)
  }
  pool(168, -3, 25, '#00ffe6', 0.82)
  const bath = new T.CanvasTexture(canvas)
  bath.flipY = false
  const uniforms = stone.uniforms
  uniforms.bath.value = bath
  uniforms.hasBath.value = true
  const release = group.userData.release
  const releaseSeals = targetSeals(group, moving)
  group.userData.release = () => {
    releaseSeals()
    release()
    if (uniforms.bath.value === bath) {
      uniforms.bath.value = null
      uniforms.hasBath.value = false
    }
    bath.dispose()
  }
  return (time, g, camera) => {
    for (const fn of moving) fn(time, g)
    for (const m of parts) {
      const b = m.geometry.boundingSphere
      m.visible = b.center.distanceTo(camera.position) < 148 + b.radius
    }
  }
}
