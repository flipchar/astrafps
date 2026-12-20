import * as T from 'three'
import { seed, PI, sin, cos, glow } from './art.js'
import { forge } from './forge.js'
import { manual } from './atlas.js'
import { stone } from './finish.js'
const sides = [-1, 1],
  brass = 0xcb9052,
  verdigris = 0x316363,
  stonework = 0x3e3341,
  iron = 0x211d2b
const water = '#74ffe9',
  gold = '#ffbd47',
  fire = '#ff471c'

export function monuments(group, batch, moving) {
  const archive = batch(-261, 78),
    organ = batch(117, 60),
    kiln = batch(162, 117)
  const random = seed(1717)
  // Gilded book spines and shelf shadows share a single procedural atlas.
  const library = document.createElement('canvas')
  library.width = 1024
  library.height = 1024
  const pen = library.getContext('2d')
  pen.fillStyle = '#0a0811'
  pen.fillRect(0, 0, 1024, 1024)
  const colors = ['#804023', '#623028', '#17776e', '#703e2b', '#43465f', '#a67137', '#30465a', '#349388']
  for (let j = 0; j < 10; j++) {
    const y = 102 * j + 100
    for (let x = 0; x < 1024; ) {
      const w = 10 + Math.floor(random() * 22),
        h = 46 + Math.floor(random() * 42)
      pen.fillStyle = colors[Math.floor(random() * colors.length)]
      pen.fillRect(x, y - h, w, h)
      pen.fillStyle = '#ffffff33'
      pen.fillRect(x + 2, y - h, 3, h)
      pen.fillStyle = '#160b15aa'
      pen.fillRect(x + w - 4, y - h, 4, h)
      pen.fillStyle = random() < 0.14 ? '#62f7ec' : '#d6a64f'
      for (const a of [7, 11, h - 9, h - 16]) pen.fillRect(x + 2, y - a, w - 5, 2)
      if (w > 16) pen.fillRect(x + 6, y - h * 0.61, w - 12, h * 0.21)
      x += w + 2
    }
    const lit = pen.createLinearGradient(0, y - 100, 0, y)
    lit.addColorStop(0, '#00000b')
    lit.addColorStop(0.4, '#08070a44')
    lit.addColorStop(0.8, '#240c0400')
    lit.addColorStop(1, '#0b0706ad')
    pen.fillStyle = lit
    pen.fillRect(0, y - 100, 1024, 100)
    pen.fillStyle = '#c48d54'
    pen.fillRect(0, y, 1024, 2)
  }
  const texture = new T.CanvasTexture(library)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const shelves = new T.MeshBasicMaterial({ map: texture, color: 0xfff1de })
  const stack = new T.PlaneGeometry(10.73, 15.2)
  function shelf(x, z, yaw) {
    const m = new T.Mesh(stack, shelves)
    m.position.set(x, 10.6, z)
    m.rotation.y = yaw
    group.add(m)
    const at = (u, h, t) => [x + cos(yaw) * u + sin(yaw) * t, h, z - sin(yaw) * u + cos(yaw) * t]
    for (let j = 0; j <= 10; j++) {
      const y = 3 + j * 1.52
      archive.rod(j % 3 ? stonework : brass, at(-5.4, y, 0.04), at(5.4, y, 0.04), j % 3 ? 0.079 : 0.136)
    }
    for (let s of sides) {
      for (let q of [2.78, 5.51]) {
        archive.rod(verdigris, at(q * s, 0, 0.1), at(q * s, 20, 0.1), 0.29, 0.21)
        for (let y of [2.7, 12.2, 18.3])
          archive.rod(brass, at(q * s, y, 0.13), at(q * s, y + 0.26, 0.13), 0.38)
      }
      archive.arc(
        brass,
        [at(5.55 * s, 12, 0.32), at(5.36 * s, 18, 0.32), at(3.21 * s, 21, 0.32), at(0, 22.64, 0.32)],
        [0.18, 0.21, 0.23, 0.09],
      )
      archive.arc(
        water,
        [at(4.96 * s, 17, 0.24), at(3.79 * s, 19.65, 0.24), at(0, 22, 0.24)],
        [0.044, 0.071, 0.061],
      )
    }
  }
  for (const [x, z, w, d] of [
    [-261, 84, 24, 6],
    [-252, 75, 6, 12],
  ]) {
    archive.box(iron, [x, 11.5, z], w, 23, d)
    for (const y of [1, 2.6, 18.4, 22.7]) archive.box(verdigris, [x, y, z], w + 0.62, 0.54, d + 0.62)
  }
  shelf(-267, 87.08, 0)
  shelf(-255, 87.08, 0)
  shelf(-249 + 0.08, 78, PI / 2)
  shelf(-264, 80.92, PI)
  shelf(-252, 68.92, PI)
  shelf(-246, 51.12, 0)
  // An illuminated folio sits beneath a moving celestial globe.
  for (const s of sides) {
    for (let j = 0; j < 8; j++) {
      const y = 23 + j * 0.096
      archive.arc(
        j === 0 ? 0x753525 : 0xefd291,
        [
          [-261, y, 84],
          [-261 + s * 3.1, y + 1.23, 84],
          [-261 + s * 8.6, y + 0.94 + j * 0.18, 84],
        ],
        [0.17, 0.125, 0.061],
        14,
        6,
      )
    }
    for (let i = 0; i < 5; i++) {
      const x = -261 + s * (7 + i * 0.89)
      archive.rod(brass, [x, 22, 84], [x, 25 + i * 1.31, 84], 0.39, 0.26)
      archive.rod(water, [x, 25 + i * 1.31, 84], [x, 26 + i * 1.31, 84], 0.23, 0)
    }
  }
  const sphere = forge(stone)
  for (let i = 0; i < 6; i++) sphere.hoop(brass, [0, 0, 0], 5.42, 0.09, 0, (i * PI) / 6)
  for (let i = -3; i <= 3; i++)
    sphere.hoop(i ? verdigris : water, [0, i * 1.4, 0], Math.sqrt(5.42 ** 2 - (i * 1.4) ** 2), 0.097, PI / 2)
  for (let i = 0; i < 64; i++) {
    const a = random() * PI * 2,
      b = random() * PI
    sphere.oval(
      water,
      [5.45 * cos(a) * sin(b), 5.45 * cos(b), 5.45 * sin(a) * sin(b)],
      0.061 + 0.12 * random(),
    )
  }
  const globe = sphere.mesh()
  globe.position.set(-261, 31, 84)
  group.add(globe)
  moving.push((t) => globe.rotation.set(0.14, t * 0.27, 0.49))
  archive.hoop(brass, [-261, 31, 84], 6.1, 0.27)
  glow(group, 0x33fef7, -261, 31, 84, 17, 0.86)
  // Mechanical choir. Long burnished pipes flare around a fan of shorter reeds.
  organ.box(iron, [117, 6.5, 60], 24, 13, 18)
  for (let y of [1, 3.8, 11, 12.8]) organ.box(brass, [117, y, 60], 24.54, 0.35, 18.43)
  organ.finish(0.74)
  const stops = []
  for (const s of sides) {
    const z = 60 + s * 9
    for (let i = -10; i <= 10; i++) {
      const x = 117 + i * 1.075,
        h = 20 + 6 * cos(i * 0.64) + 0.55 * Math.abs(i)
      organ.rod(i % 3 ? brass : verdigris, [x, 4, z], [x, h, z], 0.46, 0.51, 12)
      for (const y of [5, 10.6, h - 1.11, h]) organ.rod(iron, [x, y - 0.23, z], [x, y, z], 0.536, 0.548, 10)
      organ.box(iron, [x, h - 2, z + s * 0.46], 0.59, 1.31, 0.1)
      organ.rod(gold, [x - 0.31, h - 2.61, z + s * 0.51], [x + 0.31, h - 2.61, z + s * 0.51], 0.054)
      organ.rod(brass, [x, 4, z], [x, 2.5, z], 0.44, 0.05)
    }
    for (let q of sides) {
      const x = 117 + q * 11.4
      organ.rod(iron, [x, 0, z], [x, 31, z], 0.77, 0.41)
      organ.arc(
        brass,
        [
          [x, 14, z],
          [x, 27, z],
          [x - q * 4, 32, z],
          [117, 36, z],
        ],
        [0.39, 0.42, 0.27, 0.12],
      )
      organ.arc(
        gold,
        [
          [x, 10, z + s * 0.66],
          [x - q * 4, 7, z + s * 0.66],
          [117, 5, z + s * 0.66],
        ],
        [0.061, 0.12, 0.064],
      )
    }
    glow(group, 0xff8421, 117, 6, z + s, 22, 0.62)
  }
  for (const s of sides) {
    for (let j = 0; j < 11; j++) {
      const z = 53 + j * 1.39,
        x = 117 + s * 11.93
      organ.rod(brass, [x, 3, z], [x, 14 + 5 * cos(j * 0.63), z], 0.55, 0.61, 10)
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = manual.x + i * manual.pitch
    organ.box(0xdac6a0, [x, 0.025, manual.z], manual.pitch - 0.09, 0.06, manual.depth)
    organ.box(gold, [x, 0.067, manual.z + 2.7], 2.08, 0.015, 0.11)
    if (![-1, 3].includes(i))
      organ.box(iron, [x + manual.pitch / 2, 0.095, manual.z - 1.25], 0.81, 0.13, 3.54)
    const reed = forge(stone)
    reed.rod('#ffe189', [0, 0, 0], [0, 1, 0], 0.118)
    const key = reed.mesh()
    group.add(key)
    key.position.set(x, 5, 69.57)
    stops.push(key)
  }
  organ.finish(0.14)
  moving.push((t, g) => {
    for (const [i, key] of stops.entries()) {
      key.visible = g.p.distanceToSquared(key.position) < 85 * 85
      key.scale.y =
        1 +
        0.51 * sin(t * 4 + i) +
        (g.journey.note === i ? 6 * Math.exp(-4 * (g.time - g.journey.noteTime)) : 0) +
        (g.journey.encore ? 1 : 0)
    }
  })
  // Blast furnace. A molten cascade beneath a cast iron tapping arch.
  kiln.box(iron, [162, 12, 117], 18, 24, 24)
  for (const y of [1, 8.5, 17, 23.4]) kiln.box(0x743c26, [162, y, 117], 18.81, 0.71, 24.63)
  for (const s of sides) {
    const side = 162 + s * 9.24
    for (const q of sides) {
      const duct = 117 + q * 5.45
      for (let j = 0; j < 3; j++) {
        const z = duct + q * (2.84 + j * 0.81)
        kiln.arc(
          0xaf602a,
          [
            [side, 1, z],
            [side, 13 + j * 2, z],
            [side, 15 + j * 2, duct],
            [side, 25, duct + q * j],
          ],
          [0.38, 0.34, 0.31, 0.29],
          22,
        )
      }
      for (let k = 0; k < 8; k++) {
        const h = 3 + k * 1.35
        kiln.box(fire, [side + s * 0.26, h, duct], 0.13, 0.53, 4.14)
        kiln.box(iron, [side + s * 0.36, h + 0.31, duct], 0.38, 0.26, 4.41)
      }
      glow(group, 0xff4617, side + s, 8, duct, 16, 0.74)
      kiln.hoop(brass, [side, 19, duct], 2.67, 0.36, 0, PI / 2)
      kiln.hoop(fire, [side + s * 0.25, 19, duct], 2.25, 0.12, 0, PI / 2)
    }
    const x = 162 + s * 7.61
    for (const z of [106, 117, 128]) {
      const y = 29 + random() * 11
      kiln.rod(stonework, [x, 0, z], [x, y, z], 1.45, 1.03, 12)
      for (let j = 0; j < 9; j++)
        kiln.hoop(brass, [x, 4 + j * 3, z], 1.48 - (0.42 * (4 + j * 3)) / y, 0.123, PI / 2)
      kiln.rod(fire, [x, y, z], [x, y + 1.63, z], 1, 0.77)
      glow(group, 0xff5818, x, y + 1, z, 10, 0.72)
    }
    const z = 117 + s * 12.32
    for (const q of sides) {
      const path = [
        [162 + q * 5.2, 1, z],
        [162 + q * 5.2, 11, z],
        [162 + q * 3.8, 16, z],
        [162, 18, z],
      ]
      kiln.arc(0x9b5736, path, [0.62, 0.84, 0.61, 0.41], 18)
      kiln.arc(
        fire,
        path.map(([u, h, v]) => [u, h, v + s * 0.69]),
        [0.086, 0.16, 0.13, 0.06],
        20,
      )
    }
    kiln.hoop(brass, [162, 20, z], 2.17, 0.36)
    kiln.hoop(fire, [162, 20, z + s * 0.21], 1.71, 0.14)
    glow(group, 0xff4709, 162, 9, z + s, 25, 0.89)
  }
  for (let j = -4; j <= 4; j++) {
    const x = 162 + j * 1.02
    kiln.rod(brass, [x, 23, 117], [x, 29 - 1.16 * Math.abs(j), 117], 0.44, 0.31)
  }
  const pour = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 tc;void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock; uniform sampler2D grain;varying vec2 tc;
 void main(){
 vec2 uv=tc*vec2(.65,.39)+vec2(.0,clock*.31);
 float a=texture2D(grain,uv).r;
 float b=texture2D(grain,uv*vec2(4.,1.2)+vec2(a*.11,clock*.24)).g;
 float rim=abs(tc.x-.5)*2.;
 float heat=smoothstep(.35,.91,a+.49*b+.29*(1.-tc.y)-rim*.33);
 gl_FragColor=vec4(1.,.049+.84*heat*heat,.004+.27*pow(heat,5.),1.);
 }`,
  })
  const lip = new T.PlaneGeometry(7.5, 12)
  for (let s of sides) {
    const m = new T.Mesh(lip, pour)
    m.position.set(162, 7.2, 117 + s * 12.14)
    group.add(m)
  }
  // Moonwell. The mirrored horns cradle a moving moon above an octagonal reservoir.
  const basin = batch(-234, -159)
  const pearl = '#98faff',
    silver = 0x8aacbd
  const at = (x, y, z) => [x - 234, y, z - 159]
  basin.box(iron, at(0, 3.8, 0), 18, 8, 24)
  for (const h of [0.46, 1.3, 6.6, 7.88]) {
    basin.box(h < 1 ? brass : verdigris, at(0, h, 0), 18.44, 0.34, 24.51)
  }
  for (const s of sides) {
    for (let i = -2; i <= 2; i++) {
      const x = 3.31 * i
      basin.rod(brass, at(x, 0.23, s * 12), at(x, 8.35, s * 12), 0.56, 0.31)
      basin.rod(pearl, at(x, 2, s * 12.44), at(x, 6, s * 12.44), 0.089)
      const side = s * 9
      basin.rod(verdigris, at(side, 0, x * 1.35), at(side, 8.7, x * 1.35), 0.53, 0.39)
      basin.rod(pearl, at(side + s * 0.52, 1, x * 1.35), at(side + s * 0.52, 8, x * 1.35), 0.084)
    }
  }
  basin.finish(0.75)
  for (let i = 0; i < 5; i++) {
    const h = 8 + i * 1.13
    basin.rod(i % 2 ? silver : verdigris, at(0, h, 0), at(0, h + 1.12, 0), 8 - i * 0.81, 7.22 - i * 0.81, 24)
    basin.hoop(i % 2 ? brass : pearl, at(0, h, 0), 8 - i * 0.81, 0.18, PI / 2)
  }
  const cn = PI * 0.31
  function lunar(u, h, v) {
    return at(u * cos(cn) + v * sin(cn), h, -u * sin(cn) + v * cos(cn))
  }
  for (const s of sides) {
    const horn = (z) =>
      [
        [0, 14],
        [s * 7, 16],
        [s * 10.4, 22],
        [s * 10.34, 29],
        [s * 5.7, 36],
        [s * 1.71, 38.2],
      ].map(([x, y]) => lunar(x, y, z))
    basin.arc(silver, horn(0), [3.67, 3.09, 2.4, 1.45, 0.53, 0.012], 48, 14)
    for (const q of sides) {
      const path = horn(0).map(([x, y, z], i) => {
        const depth = q * [3.7, 3.1, 2.42, 1.47, 0.54, 0.04][i]
        return [x + sin(cn) * depth, y, z + cos(cn) * depth]
      })
      basin.arc(pearl, path, [0.19, 0.25, 0.16, 0.135, 0.076, 0.01], 36, 6)
    }
    for (let j = 0; j < 13; j++) {
      const a = j * 0.161 - 1.42
      const ray = (r) => lunar(s * r * cos(a), 25 + r * sin(a), 0)
      basin.rod(j % 2 ? brass : silver, ray(10), ray(15 + (j % 3) * 1.51), 0.61, 0.01)
    }
  }
  basin.finish(0)
  const moon = forge(stone)
  moon.oval('#91d7ff', [0, 0, 0], 4.74)
  for (let i = -3; i <= 3; i++)
    moon.hoop(brass, [0, i * 1.38, 0], Math.sqrt(4.8 ** 2 - (i * 1.38) ** 2), 0.075, PI / 2)
  for (let j = 0; j < 4; j++)
    moon.hoop(j % 2 ? water : brass, [0, 0, 0], 5.49 + j * 0.67, 0.11, 0.44 + j * 0.51, j * 0.73)
  const orb = moon.mesh()
  group.add(orb)
  moving.push((t) => {
    orb.position.set(-234, 25 + 0.68 * sin(t * 1.5), -159)
    orb.rotation.set(0.28, t * 0.39, 0.56)
  })
  glow(group, 0x68ceff, -234, 25, -159, 27, 0.91)
  // Crystal ribs turn the diagonal approach into a violet tunnel.
  for (let i = 0; i < 5; i++) {
    const z = -113 - i * 7.2
    for (const s of sides) {
      const p = [
        [126 + s * 9, 0, z],
        [126 + s * 9, 10, z],
        [126 + s * 6, 16, z],
        [126, 21, z - 2],
      ]
      const ribs = batch(126, z)
      ribs.arc(verdigris, p, [0.86, 0.68, 0.54, 0.44], 15)
      ribs.arc(
        '#c572ff',
        p.map(([x, y, v]) => [x, y, v + 0.57]),
        [0.086, 0.12, 0.12, 0.048],
        15,
      )
      ribs.rod(silver, [126 + s * 5.7, 16, z], [126 + s * 5.7, 11 - (i % 3), z], 0.41, 0, 5)
    }
  }
  const previous = group.userData.release
  group.userData.release = () => {
    previous?.()
    lip.dispose()
    pour.dispose()
    shelves.dispose()
    stack.dispose()
    texture.dispose()
  }
}
