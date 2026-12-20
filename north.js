import { mirrors } from './lookingGlass.js'
import { glassDoors } from './glassDoors.js'
import { mirrorHall, pier } from './mirrorHall.js'
import * as T from 'three'
import { PI, cos, sin, glow, seed } from './art.js'
import { stone } from './finish.js'
import { elevation } from './layouts.js'
import { loftPiers, harp, hymn } from './atlas.js'
import { forge } from './forge.js'
import { catacombs } from './ossuary.js'
const sides = [-1, 1]
const bone = 0xefd199,
  dusk = 0x201c2b,
  slate = 0x48435a,
  brass = 0xc58b49,
  ivory = 0xffe6bc
export function north(group, batch, rose, torch, terrain, moving) {
  cantors(group, batch, moving)
  const f = batch(-120, -169)
  const { box, rod, arc, oval, hoop } = f
  const amber = '#ffac36'
  const rand = seed(711)
  catacombs(group, f, moving)
  box(dusk, [-120, 20.5, -171], 32, 23, 24)
  for (const s of sides) {
    const x = -120 + s * 10.5
    box(dusk, [x, 4.5, -171], 11, 9, 24)
    for (const z of [-159, -183]) {
      for (const w of [5.4, 15.4]) {
        const u = -120 + s * w
        rod(slate, [u, 0, z], [u, 31, z], 0.92, 0.59)
        for (const y of [1, 9, 17, 29]) rod(brass, [u, y, z], [u, y + 0.39, z], 1.08, 0.91)
        rod(brass, [u, 31, z], [u, 36, z], 1.21, 0)
      }
    }
    for (let j = 0; j < 7; j++) {
      const z = -159 - j * 4
      const u = -120 + s * 4.85
      arc(
        slate,
        [
          [u, 0, z],
          [u, 6, z],
          [-120 + 3 * s, 8, z],
          [-120, 9, z],
        ],
        [0.56, 0.43, 0.36, 0.33],
      )
      rod(amber, [u, 1, z], [u, 5, z], 0.19)
      if (j % 2 === 1) torch(u - s * 0.81, z)
      for (let q of sides) {
        const X = -120 + s * 30
        const sill = s === 1 && q === 1 && z <= -179 ? 13.9 : 0
        const path = [
          [X + q * 14, sill, z],
          [X + q * 13, 18, z],
          [X + q * 8, 24, z],
          [X, 28, z],
        ]
        arc(bone, path, [1.34, 0.83, 0.62, 0.35], 19, 9, 0.067)
        arc(
          brass,
          path.map(([a, b, c]) => [a, b - 0.6, c]),
          [0.22, 0.14, 0.12, 0.1],
        )
        oval(bone, [X, 28, z], 1.2, 1.49, 1.26)
        rod(bone, [X, 28, z], [X, 28, z - 4], 0.68)
      }
    }
    for (const z of [-157.6, -184.4]) {
      const u = -120 + s * 15.3
      torch(u, z, elevation(terrain, u, z))
    }
    for (const q of sides) {
      const z = -171 + q * 13
      arc(
        brass,
        [
          [-120 + s * 15, 11, z],
          [-120 + s * 12, 25, z],
          [-120 + s * 7, 31, z],
          [-120, 35, z],
        ],
        [0.71, 0.56, 0.47, 0.42],
        20,
      )
      for (let i = 1; i < 8; i++) {
        const u = -120 + s * i
        if (q > 0) rod(amber, [u, 10, z + 0.15], [u, 31 - i * 0.82, z + 0.15], 0.083)
      }
    }
  }
  for (let r of [6.9, 7.32, 8.5]) hoop(r === 7.32 ? amber : brass, [-120, 21, -157.4], r, 0.19)
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18
    rod(
      brass,
      [-120 + 7 * cos(a), 21 + 7 * sin(a), -157],
      [-120 + 10 * cos(a), 21 + 10 * sin(a), -157],
      0.29,
      0.01,
    )
  }
  for (let s of sides) {
    for (let j = 0; j < 4; j++) {
      const u = -120 + s * (6.4 + j * 2.7)
      rod(slate, [u, 29, -160], [u, 35 - j * 0.8, -160], 0.51, 0.39)
      rod(brass, [u, 35 - j * 0.8, -160], [u, 38 - j * 0.8, -160], 0.54, 0)
    }
    for (let z of [-143, -148, -153]) {
      const x = -120 + s * 9.5
      torch(x, z, elevation(terrain, x, z))
    }
    for (let j = 0; j < 4; j++) {
      const u = -120 + s * (5.1 + j * 0.41)
      arc(
        j % 2 ? brass : slate,
        [
          [u, 0, -158.3],
          [u, 6, -158.3],
          [-120 + 3 * s, 9 + j * 0.44, -158.3],
          [-120, 11 + j * 0.48, -158.3],
        ],
        [0.32, 0.29, 0.26, 0.23],
      )
    }
  }
  // Elongated split muzzle, orbital sockets and a ridged pair of ram horns.
  oval(bone, [-120, 20, -154], 3.52, 4.14, 2.52)
  for (const s of sides) {
    const p = (u, y, v) => [-120 + s * u, 20 + y, -154 + v]
    arc(
      bone,
      [p(2.4, 0.74, 0.83), p(1.63, -1, 1.34), p(0.77, -4, 1.68), p(0.29, -7, 2.11)],
      [1.44, 1.29, 0.87, 0.08],
    )
    oval(dusk, p(2.03, -0.43, 2.15), 1.01, 1.31, 0.57, 0, s * 0.41, -s * 0.43)
    oval(amber, p(2.03, -0.63, 2.67), 0.36, 0.136, 0.096)
    arc(ivory, [p(0.1, -2.61, 2.72), p(1.37, 0.64, 2.85), p(3.43, 1.57, 1.11)], [0.09, 0.61, 0.18])
    arc(bone, [p(0.42, -3.12, 2.61), p(0.59, -5.34, 2.67), p(0.32, -7.47, 2.27)], [0.28, 0.21, 0.044])
    const horn = [
      p(2, 1, 0.6),
      p(5, 3.8, 1.2),
      p(8, 3.75, 0.31),
      p(10, 1.5, -0.4),
      p(9.43, -1.47, 0.5),
      p(7, -2.27, 1.61),
      p(5.83, -0.91, 2.66),
      p(6.54, 0.57, 3.19),
    ]
    arc(0xa87242, horn, [1.65, 1.51, 1.27, 1.03, 0.86, 0.54, 0.33, 0.014], 72, 12, 0.13)
  }
  glow(group, 0xff8821, -120, 25, -155, 32, 0.78)
  const g = batch(126, -195)
  const glass = mirrorHall(group, g, moving)
  glassDoors(group, terrain, moving, glass)
  const plane = new T.PlaneGeometry(7.5, 16)
  const old = group.userData.release
  group.userData.release = () => {
    old()
    plane.dispose()
    glass.dispose()
  }
  const blue = '#44faff'
  for (const { x, z } of mirrors) {
    const h = elevation(terrain, x, z)
    pier(g, x, z, h)
    g.box(dusk, [x, 14, z], 8.4, 28, 12.6)
    for (let y of [h + 0.5, h + 2, h + 18.6, 28]) g.box(slate, [x, y, z], 9.1, 0.7, 13.2)
    for (let s of sides) {
      const Z = z + s * 6.71
      const panel = new T.Mesh(plane, glass)
      panel.position.set(x, h + 10, Z)
      panel.rotation.y = s > 0 ? 0 : PI
      group.add(panel)
      for (let q of sides) {
        const a = x + q * 3.81
        g.rod(brass, [a, 0, Z], [a, 27, Z], 0.31, 0.17)
        for (let b of [1, -1]) {
          const at = (u, y) => [x + q * u, h + 10 + y * b, Z + 0.12 * s]
          g.arc(brass, [at(3.78, 0), at(3.78, 5), at(2.4, 6.8), at(0, 8.25)], [0.17, 0.23, 0.18, 0.12])
          g.arc(blue, [at(3.53, 0), at(3.53, 5), at(2.28, 6.57), at(0, 7.95)], [0.036, 0.053, 0.041, 0.056])
        }
      }
      g.hoop(brass, [x, h + 17.54, Z + 0.28 * s], 1.1, 0.16)
      glow(group, 0x33aaff, x, h + 9, Z + s, 14, 0.62)
    }
  }
  for (let x of [78, 168]) g.box(0x1e1c38, [x, 30, -199], 2, 19, 119)
  for (let r of [7.6, 8.1, 9.3]) g.hoop(brass, [114, 0.048, -182], r, 0.078, PI / 2)
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8
    g.rod(
      '#9f79ff',
      [114 + cos(a) * 4, 0.05, -182 + sin(a) * 4],
      [114 + cos(a) * (j % 2 ? 8 : 11), 0.05, -182 + sin(a) * (j % 2 ? 8 : 11)],
      0.109,
      0.018,
    )
  }
  for (const { x, z } of mirrors) {
    for (let s of sides) {
      const u = x + s * 4.29
      for (let i = -1; i <= 1; i++) {
        const v = z + i * 4
        g.rod(slate, [u, 0, v], [u, 26, v], 0.62, 0.35)
        g.rod(brass, [u + s * 0.49, 1, v], [u + s * 0.49, 26, v], 0.109)
      }
      for (let q of sides) {
        const Z = z + q * 6
        const y = elevation(terrain, x, z) + 18
        g.arc(
          brass,
          [
            [u, 0, Z],
            [u, y, Z],
            [x + 2 * s, y + 4, Z],
            [x, y + 6, Z],
          ],
          [0.16, 0.22, 0.21, 0.08],
        )
      }
    }
  }
  g.box(0x291e45, [120, 39, -199], 96, 2, 119)
  for (let i = 0; i < 11; i++) {
    const z = -144 - i * 10.5
    for (let x of [90, 114, 138, 162])
      for (let s of sides) {
        const path = [
          [x + s * 12, 26.3, z],
          [x + s * 11, 30, z],
          [x + s * 7, 34, z],
          [x, 38, z],
        ]
        g.arc(slate, path, [1.26, 0.91, 0.72, 0.44], 20)
        g.arc(
          brass,
          path.map(([u, h, v]) => [u, h - 0.66, v]),
          [0.2, 0.15, 0.13, 0.083],
          20,
        )
      }
  }
  for (let j = 0; j < 94; j++) {
    const x = 86 + rand() * 74,
      y = 7 + rand() * 24,
      z = -151 - rand() * 91
    g.rod(blue, [x, y - 0.62, z], [x, y, z], 0, 0.064)
    g.rod(blue, [x, y, z], [x, y + 0.62, z], 0.064, 0)
    g.rod(blue, [x - 0.31, y, z], [x + 0.31, y, z], 0.044)
  }
  for (let z of [-160, -193, -224]) glow(group, 0x7d52ff, 114, 32, z, 45, 0.68)
}

function cantors(group, batch, moving) {
  const f = batch(-36, -187),
    violet = '#ca69ff'
  f.finish(0.62)
  const { x, y, z, r } = harp
  const disk = (a, d, h = 0.11) => [x + d * sin(a), y + h, z + d * cos(a)]
  f.rod(dusk, [x, y - 0.1, z], [x, y + 0.065, z], r, r, 64)
  for (const d of [r, r - 0.33, 3, 1.16]) f.hoop(brass, [x, y + 0.1, z], d, 0.11, PI / 2)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    f.arc(
      i % 2 ? brass : ivory,
      [disk(a, 1.25), disk(a + 0.32, 2.7), disk(a + 0.52, 4.35)],
      [0.05, 0.17, 0.02],
      9,
      5,
    )
  }
  for (const s of sides) {
    for (const u of [4, 4.53, 5]) {
      const px = x + s * u
      for (const q of sides) {
        f.rod(brass, [px, y + 0.03, z + q * 12], [px, 0.03, z + q * 33], 0.09)
        f.rod(u === 4.53 ? violet : brass, [px, y + 0.05, z + q * 12], [px, y + 0.05, z + q * 4.4], 0.08)
      }
    }
  }
  const seal = new T.Mesh(
    new T.RingGeometry(r - 0.69, r - 0.46, 64),
    new T.MeshBasicMaterial({ color: 0xffe98b }),
  )
  seal.rotation.x = -PI / 2
  seal.position.set(x, y + 0.135, z)
  group.add(seal)
  moving.push((t, g) => {
    const remaining = g.journey.silence - g.time
    seal.material.color.setHex(remaining > 0 ? 0x63ffe9 : remaining > -7 ? 0x422938 : 0xffe98b)
    seal.scale.setScalar(remaining > 0 ? 1 + 0.06 * sin(9 * t) : 1)
  })
  for (const [x, z] of loftPiers) {
    const side = x === -51 ? 1 : -1
    const pt = (d, y, dz = 0) => [x + side * d, y, z + dz]
    f.rod(dusk, pt(0, 0), pt(0, 33), 2.52, 2.32, 12)
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5
      const pair = (w, h) => pt(w * sin(a), h, w * cos(a))
      f.rod(slate, pair(2.24, 2), pair(2.24, 30), 0.34, 0.31)
      f.rod(brass, pair(2.53, 7), pair(2.53, 26), 0.072)
      f.rod(i % 2 ? brass : ivory, pair(2.17, 30), pair(3.43, 37), 0.68, 0)
    }
    for (const h of [6, 8, 13, 22, 28, 30, 31, 33]) {
      f.hoop(brass, pt(0, h), 2.57, 0.23, PI / 2)
      f.hoop(violet, pt(0, h + 0.25), 2.61, 0.062, PI / 2)
    }
    for (const q of sides) {
      f.arc(slate, [pt(0, 17), pt(3, 25, q), pt(8, 30, q), pt(15.5, 33)], [1.92, 1.25, 1.43, 0.93], 21)
      f.arc(brass, [pt(1, 17), pt(4, 24, q), pt(9, 29, q), pt(15.5, 32)], [0.31, 0.29, 0.26, 0.25], 21)
      f.arc(
        violet,
        [pt(1, 17), pt(4, 24, q * 1.3), pt(9, 29, q * 1.3), pt(15.5, 32)],
        [0.065, 0.105, 0.07, 0.058],
        21,
      )
    }
  }
  // A choir of pipes steps up the west wall, the long mouths facing the ramp.
  for (let i = -16; i <= 16; i++) {
    const z = -189 + i * 1.15,
      h = 26 + 6 * cos(i * 0.39) + i * 0.22
    const lip = Math.abs(z + 186) < 9.65 ? 14.36 + 1.5 * cos((z + 186) * 0.18) : 0
    f.rod(i % 2 ? brass : bone, [-56, lip, z], [-56, h, z], 0.56, 0.54, 12)
    if (lip) {
      f.rod(dusk, [-56, lip - 0.06, z], [-56, lip, z], 0.41, 0.4)
      f.rod(brass, [-56, lip, z], [-56, lip + 0.28, z], 0.62, 0.57)
    }
    f.rod(dusk, [-56, h, z], [-56, h + 0.11, z], 0.58, 0.59)
    f.rod(brass, [-56, h + 0.11, z], [-56, h + 0.43, z], 0.61)
    if (h - 1 > lip + 0.35) f.rod(violet, [-55.47, Math.max(lip + 0.35, 11), z], [-55.47, h - 1, z], 0.078)
    f.oval(dusk, [-55.5, h - 2, z], 0.19, 0.99, 0.31)
  }
  {
    const z = -176
    const at = (y) => [-35.5, y, z]
    f.rod(brass, at(27), at(33), 0.086)
    f.hoop(brass, at(24), 3.3, 0.24)
    f.hoop(violet, at(24), 2.93, 0.085)
    for (let i = -3; i <= 3; i++) {
      let h = Math.sqrt(8 - i * i * 0.49)
      f.rod(i % 2 ? bone : brass, [-35.5 + i * 0.7, 24 - h, z], [-35.5 + i * 0.7, 24 + h, z], 0.18)
      f.rod('#ffde81', [-35.5 + i * 0.7, 24 - h, z + 0.19], [-35.5 + i * 0.7, 24 + h, z + 0.19], 0.04)
    }
    const light = glow(group, 0xd18aff, -35.5, 24, z, 8, 0.47)
    moving.push((t, g) => light.scale.setScalar(g.journey.silence > g.time ? 20 + 5 * sin(7 * t + z) : 8))
  }
  canticle(group, f, moving)
}

function canticle(group, f, moving) {
  const violet = '#ca69ff'
  const { x, y, z } = harp
  for (const s of sides) {
    // The stone treads follow the analytic slope on both sides.
    const step = (d, w, h = 0.095) => [x + s * d, y - (Math.max(0, d - 8.4) * 12) / 12.54 + h, z + w]
    for (const q of sides) {
      for (const w of [4, 4.6, 5.1, 8.5]) {
        for (const [a, b] of [
          [4.7, 8.4],
          [8.4, 20.94],
        ]) {
          f.rod(w === 4.6 ? '#ffba52' : brass, step(a, q * w), step(b, q * w), w === 4.6 ? 0.064 : 0.14)
        }
      }
      for (let i = 0; i < 6; i++) {
        const d = 9.6 + i * 1.94
        f.arc(ivory, [step(d, 0), step(d + 0.8, q * 1.3), step(d + 1.05, q * 3.5)], [0.15, 0.22, 0.025], 9)
        f.arc(
          violet,
          [step(d + 0.34, 0), step(d + 1.1, q * 1.3), step(d + 1.34, q * 3.2)],
          [0.08, 0.08, 0.008],
          9,
        )
        f.arc(
          brass,
          [step(d, q * 5.2), step(d + 0.4, q * 6.7), step(d + 1.5, q * 8.4)],
          [0.06, 0.38, 0.015],
          9,
        )
      }
    }
  }
  const mint = 0x5dfff5
  for (const gate of hymn.gates) {
    const at = (a, b, c = 0) => [x + a, gate.y + b, gate.z + c]
    f.rod(brass, at(0, 4.5), at(0, 10), 0.12)
    f.hoop(dusk, at(0, 0), 4.77, 0.44)
    f.hoop(brass, at(0, 0, 0.32), 4.94, 0.18)
    f.hoop(ivory, at(0, 0, 0.36), 4.51, 0.12)
    for (const s of sides) {
      for (let i = 0; i < 7; i++) {
        const h = 3.1 - i * 0.88,
          w = 11.6 - i * 0.69
        const feather = (c) => [
          at(Math.sqrt(4.79 ** 2 - (h * 0.96) ** 2) * s, h * 0.96, c - 0.34),
          at(5.8 * s, h - 0.48, c),
          at((w - 0.9) * s, h + 0.31, c),
          at(w * s, h + 1.78, c),
        ]
        f.arc(i % 2 ? bone : brass, feather(0), [0.25, 0.55, 0.31, 0.012], 16, 7)
        f.arc('#ffbb55', feather(0.44), [0.04, 0.068, 0.018, 0], 14, 5)
      }
      f.oval(brass, at(0, s * 5.15, 0.22), 0.86, 1.05, 0.57)
      f.oval(violet, at(0, s * 5.16, 0.68), 0.42, 0.77, 0.19)
    }
    const frame = new T.Mesh(new T.TorusGeometry(4.29, 0.116, 6, 80), new T.MeshBasicMaterial())
    frame.position.set(...at(0, 0, 0.25))
    group.add(frame)
    const strings = forge(stone)
    for (let i = -5; i <= 5; i++) {
      const d = i * 0.71,
        h = Math.sqrt(4.35 ** 2 - d * d)
      strings.rod(brass, [d, -h, 0], [d, h, 0], 0.105)
      strings.rod('#ffe385', [d, -h, 0.1], [d, h, 0.1], 0.045)
    }
    const bars = strings.mesh()
    bars.position.set(...at(0, 0))
    group.add(bars)
    const light = glow(group, mint, ...at(0, -4, 0.4), 7, 0.54)
    moving.push((t, g) => {
      const remaining = g.journey.silence - g.time
      const open = remaining > 0 || g.journey.boarding === harp
      const travel = open ? Math.min(1, (7 - remaining) * 4) : Math.max(0, 1 + remaining * 3) || 0
      bars.visible = travel < 1
      bars.scale.y = Math.max(0.001, 1 - travel)
      bars.position.y = gate.y + 4.4 * travel
      frame.material.color.setHex(open ? mint : remaining > -7 ? 0x483a56 : 0xe37eff)
      light.visible = open
    })
  }
  const motes = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: mint }), 48)
  motes.frustumCulled = false
  group.add(motes)
  const mat = new T.Matrix4()
  moving.push((t, g) => {
    motes.visible = g.journey.silence > g.time && (g.p.x - x) ** 2 + (g.p.z - z) ** 2 < 75 ** 2
    if (!motes.visible) return
    for (let i = 0; i < 48; i++) {
      const u = (((i % 24) + t * 9) % 24) / 24,
        h = 0.11 + 0.06 * sin(17 * u - t * 5)
      mat
        .makeScale(h, h * 1.6, h)
        .setPosition(
          x + (i < 24 ? 1 : -1) * 1.95,
          y + 0.18 + (hymn.target.y - y) * u + 14 * hymn.duration ** 2 * u * (1 - u),
          z + (hymn.target.z - z) * u,
        )
      motes.setMatrixAt(i, mat)
    }
    motes.instanceMatrix.needsUpdate = true
  })
}
