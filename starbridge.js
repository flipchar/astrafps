import { forge } from './forge.js'
import { canDive, diveTarget, impactX, takeoffX } from './dive.js'
import { stone } from './finish.js'
import { skyrail } from './atlas.js'
import { PI, sin, cos, glow } from './art.js'

const brass = 0xcb8849,
  gold = 0xffcf78,
  lit = '#ffcc59',
  purple = '#cf7aff',
  indigo = 0x291e42,
  enamel = 0x47376b
export function starbridge(group, batch, moving) {
  const { z, h, w, d } = skyrail
  const f = batch(0, z),
    sides = [-1, 1]
  f.box(indigo, [0, h - 0.51, z], 2 * w, 0.84, d * 2)
  f.finish(0.72)
  for (let i = -11; i <= 11; i++) {
    const x = i * 6
    f.box(enamel, [x, h - 0.06, z], 5.94, 0.12, 2 * d)
    for (const s of sides) {
      const p = (u, v) => [x + u, h + 0.022, z + s * v]
      f.rod(brass, p(-3, d), p(-3, 1.9), 0.064)
      f.arc(gold, [p(-2.95, 3.8), p(0, 2.4), p(2.95, 3.8)], [0.035, 0.13, 0.035], 9, 5)
      f.rod(purple, p(0, 2.4), p(0, 3.6), 0.17, 0, 6)
      for (const dir of sides) f.rod(lit, p(dir * 0.8, 0.64), p(dir * 1.78, 0), 0.052, 0.106, 6)
    }
  }
  for (const s of sides) {
    herald(group, f, moving, s)
    for (const r of [0, 1.86, 2.06, 3.94, 4.23]) {
      if (!r && s < 0) continue
      f.rod(r === 1.86 || !r ? lit : brass, [-w, h, z + s * r], [w, h, z + s * r], r === 4.23 ? 0.17 : 0.072)
    }
    for (const v of [0.33, 0.74])
      f.rod(v > 0.5 ? purple : brass, [-w, h - v, z + s * d], [w, h - v, z + s * d], v > 0.5 ? 0.055 : 0.18)
    for (let i = -5; i <= 5; i++) {
      const x = i * 12
      const at = (u, y, v = 0.07) => [x + u, h + y, z + s * (d + v)]
      for (const q of sides) {
        f.arc(brass, [at(0, -2.36), at(q * 2, -1.37), at(q * 6, -0.54)], [0.24, 0.15, 0.07])
        for (let j = 0; j < 4; j++) {
          const end = 4.9 - j * 0.86
          f.arc(
            j % 2 ? gold : enamel,
            [
              at(0, -2.18, 0.18),
              at(q * end * 0.5, -1.45 - j * 0.26, 0.35),
              at(q * end, -0.98 - j * 0.56, 0.23),
            ],
            [0.16, 0.27, 0],
            9,
            6,
          )
        }
      }
      f.oval(gold, at(0, -1.8, 0.29), 0.44, 1, 0.26)
      f.oval(purple, at(0, -1.8, 0.52), 0.26, 0.69, 0.15)
    }
  }
  // Brass inlay under the span is visible to players taking the ground route.
  for (let i = -5; i <= 5; i++) {
    const x = i * 12
    for (const r of [2.77, 3.04]) f.hoop(r > 3 ? gold : purple, [x, h - 0.98, z], r, 0.066, PI / 2)
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      f.rod(j % 3 ? brass : lit, [x, h - 1.11, z], [x + cos(a) * 2.65, h - 1, sin(a) * 2.65 + z], 0.18, 0, 5)
    }
    f.oval(purple, [x, h - 1.15, z], 0.41, 0.2, 0.41)
  }
  for (const s of sides) {
    for (const q of sides) {
      const path = [
        [s * w, h - 0.33, z + q * 4],
        [s * w, h - 1.2, z + q * 3.86],
        [s * w, h - 2.7, z + q * 2.15],
        [s * w, h - 4, z],
      ]
      f.arc(gold, path, [0.28, 0.21, 0.23, 0.09])
      f.arc(
        purple,
        path.map(([u, y, v]) => [u + s * 0.23, y, v]),
        [0.056, 0.088, 0.067, 0.042],
      )
    }
    for (const y of [1.73, 2.38])
      for (const q of sides)
        f.rod(lit, [s * (w + 0.07), h - y, z + q * 1.14], [s * (w + 0.07), h - y + 0.92, z], 0.116)
    f.hoop(gold, [s * w, h - 4, z], 0.71, 0.078, 0, PI / 2)
    f.oval(purple, [s * w, h - 4, z], 0.37, 0.56, 0.37)
    glow(group, 0xffac55, s * (w + 0.3), h - 2, z, 7, 0.6)
  }
  for (const x of [-60, -32, 32, 60]) {
    const at = (u, y, v) => [x + u, h + y, z + v]
    for (const s of sides) {
      const path = [at(0, -0.8, s * 4.2), at(0, 3, s * 4.55), at(0, 7, s * 3.59), at(0, 10, 0)]
      f.arc(indigo, path, [0.46, 0.42, 0.53, 0.27], 22)
      for (const q of sides)
        f.arc(
          brass,
          path.map(([u, y, v]) => [u + q * 0.4, y, v]),
          [0.12, 0.13, 0.12, 0.08],
          20,
        )
      f.arc(
        purple,
        path.map(([u, y, v]) => [u, y, v - s * 0.44]),
        [0.07, 0.04, 0.087, 0.033],
        20,
      )
      for (let i = 0; i < 6; i++) {
        const y = 2 + i * 0.93
        const wing = [
          at(0, y, 4.4 * s),
          at(0, y + 1, 5.25 * s),
          at(0, y + 3 + i * 0.42, (5.63 + i * 0.18) * s),
        ]
        f.arc(i % 2 ? gold : brass, wing, [0.22, 0.39, 0], 10, 6)
        f.arc(
          purple,
          wing.map(([u, y, v]) => [u, y, v + 0.3 * s]),
          [0.041, 0.052, 0],
          10,
          5,
        )
      }
    }
    for (const r of [1.32, 1.12]) f.hoop(r > 1.2 ? gold : purple, at(0, 7.26, 0), r, 0.075, 0, PI / 2)
    for (let i = 0; i < 8; i++) {
      const a = (PI * i) / 4
      f.rod(i % 2 ? brass : lit, at(0, 7.26, 0), at(0, 7.26 + cos(a) * 1.13, sin(a) * 1.13), 0.18, 0, 5)
    }
    glow(group, 0xd990ff, ...at(0, 7.26, 0), 8, 0.52)
  }
  // Repeated lengths scroll in either direction without changing the UVs of the stone underneath.
  const sparks = forge(stone)
  for (let i = -7; i <= 7; i++)
    for (let j = 0; j < 8; j++) {
      const p = [i * 8 + 4 * sin(23 * j), 0.18 + 0.53 * (1 + sin(7 * j)), 1.78 * cos(37 * j)]
      sparks.rod(lit, p, [p[0] - 1.46, p[1], p[2]], 0.036, 0, 5)
    }
  const wake = sparks.mesh()
  group.add(wake)
  moving.push((t, g) => {
    const wind = g.journey.wind
    wake.visible = !!wind
    if (!wind) return
    wake.position.set(wind * (((t * 49) % 8) - 4), h, z)
    wake.rotation.y = wind > 0 ? 0 : PI
  })
}

function herald(group, f, moving, s) {
  const { h, z, w } = skyrail
  const west = s < 0,
    light = west ? '#4bffed' : '#ff73fb'
  const at = (d, u, y) => [d * s, h + y, z + u]
  // Repeat the district crest on either side of the open lane.
  for (const q of [-1, 1]) {
    const p = (u, y, v = 0) => at(w - 0.25 - v, q * (3.46 + u), 3.29 + y)
    for (const d of [takeoffX, 60, 66]) {
      for (let i = 0; i < 4; i++) {
        f.arc(
          i === 0 ? light : gold,
          [
            at(d + i * 0.47, q * 2, 0.055),
            at(d + i * 0.47 - 0.4, q * 2.85, 0.055),
            at(d + i * 0.47 - 1.6, q * 3.94, 0.055),
          ],
          [0.045, 0.158, 0.02],
          9,
        )
      }
    }
    f.arc(brass, [p(0, -3.95), p(0.53, -1.7), p(0, 0)], [0.39, 0.22, 0.46])
    f.arc(light, [p(0, -3.22, 0.36), p(0.52, -1.7, 0.25), p(0, 0, 0.49)], [0.08, 0.06, 0.03])
    f.hoop(gold, p(0, 0), 1.69, 0.13, 0, PI / 2)
    f.hoop(light, p(0, 0), 1.53, 0.045, 0, PI / 2)
    f.rod(indigo, p(0, 0, -0.17), p(0, 0, 0.07), 1.59, 1.58, 32)
    if (west) {
      f.arc(0xffedc4, [p(0, -1.12, 0.4), p(0, -0.09, 0.6), p(0, 0.66, 0.29)], [0.25, 0.54, 0.39])
      for (const a of [-1, 1]) {
        const horn = []
        for (let i = 0; i <= 10; i++) {
          const angle = PI * (0.51 - i * 0.173),
            r = 0.95 - 0.066 * i
          horn.push(p(a * (0.77 + cos(angle) * r), 0.22 + sin(angle) * r, 0.34 + 0.06 * i))
        }
        f.arc(
          brass,
          horn,
          horn.map((_, i) => 0.31 - 0.029 * i),
          26,
        )
        f.arc(
          light,
          horn.map(([x, y, z]) => [x - s * 0.22, y, z]),
          horn.map((_, i) => 0.06 - 0.005 * i),
          26,
          5,
        )
        f.rod(light, p(0.19 * a, -0.14, 1.07), p(0.52 * a, 0.1, 0.97), 0.06, 0.124)
      }
    } else {
      for (const a of [-1, 0, 1]) {
        const crystal = [
          p(0, -1.19, 0.28),
          p(a * 0.74, 0.04, 0.62),
          p(a * 1.16, 1.37 - 0.57 * Math.abs(a), 0.28),
        ]
        f.arc(a ? brass : gold, crystal, [0.02, 0.46, 0.012], 6, 4)
        f.arc(
          light,
          crystal.map(([x, y, z], i) => [x - s * (i === 1 ? 0.45 : 0.06), y, z]),
          [0.015, 0.17, 0.015],
          6,
          4,
        )
      }
    }
    glow(group, west ? 0x50ffe1 : 0xff69fa, ...p(0, 0, 1), 4, 0.46)
  }
  const sparks = forge(stone),
    target = diveTarget(s)
  for (const q of [-1, 1])
    for (let i = 0; i < 24; i++) {
      const u = i / 24
      const pt = (t) =>
        at(
          w + (impactX - w) * t,
          q * (1.55 + t * 2) + (target.z - z) * t,
          1.3 + 1.9 * t - (west ? 16.5 : 14.7) * t * t,
        )
      sparks.rod(i % 3 ? light : '#fffabd', pt(u), pt(u + 0.022), 0.115, 0.02, 6)
    }
  const trail = sparks.mesh()
  group.add(trail)
  moving.push((t, g) => {
    trail.visible =
      (g.journey.wind === s && canDive(g.p, s)) || !!(g.journey.slingRide?.dive && g.p.x * s > 0)
    trail.position.y = 0.12 * sin(t * 9)
  })
}
