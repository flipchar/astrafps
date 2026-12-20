import { PI, sin, cos, glow } from './art.js'
import { skywalk } from './atlas.js'
const gold = 0xe6a24f,
  brass = 0xa65627,
  jade = 0x11615c,
  slate = 0x202138,
  ember = '#ff9e22',
  sides = [-1, 1]
function swan(f, x, s) {
  const p = (u, y, v = 0) => [x + u, skywalk.h + y, 90 + s * (5.6 + v)]
  f.finish(0.73)
  const crown = (u) => 8 + 1.6 * cos((PI * u) / 16) - 0.95 * sin((PI * u) / 16)
  for (const i of sides) {
    const a = i === 1 ? 16 : 0
    const base = a - i * 2.35
    f.rod(jade, p(base, 0), p(a, crown(a)), 0.79, 0.25, 9)
    for (const v of sides) {
      f.arc(
        gold,
        [p(base + v * 0.78, 0), p((base + a) / 2 + v * 0.39, crown(a) * 0.5), p(a + v * 0.29, crown(a))],
        [0.15, 0.095, 0.15],
        8,
        6,
      )
      f.rod(gold, p(base, 0, 0.74 * v), p(a, crown(a), 0.25 * v), 0.07, 0.06)
    }
    const med = p(base + i * 0.69, 2.1, -0.62)
    f.hoop(gold, med, 0.49, 0.092, 0, 0, 0, 18)
    f.oval('#17d8ba', med, 0.39, 0.39, 0.18)
  }
  for (const v of [0, 0.28, -0.28]) {
    const pts = Array.from({ length: 13 }, (_, j) => p((j * 16) / 12, crown((j * 16) / 12) + v))
    f.arc(
      v ? gold : brass,
      pts,
      pts.map(() => (v ? 0.078 : 0.32)),
      20,
      7,
    )
  }
  for (let i = 0; i < 31; i++) {
    const u = 0.5 + i * 0.5
    f.rod(i % 3 ? ember : gold, p(u, 0), p(u, crown(u)), 0.021, 0.021, 4)
    f.rod(gold, p(u, crown(u) - 0.62), p(u, crown(u)), 0.034, 0.15, 5)
  }
  const neck = [
    p(16, 6.1),
    p(16.29, 6.97),
    p(15.91, 8.53, -0.42),
    p(16.65, 9.03, -1.23),
    p(17.23, 8.59, -1.86),
  ]
  f.arc(gold, neck, [0.19, 0.47, 0.23, 0.22, 0.21], 21, 9)
  f.oval(gold, p(17.18, 8.6, -1.84), 0.36, 0.41, 0.42, 0, 0, 0.53)
  f.rod(brass, p(17.26, 8.46, -2), p(17.64, 7.6, -2.61), 0.22, 0.012)
  for (const side of sides) f.oval('#fff192', p(17.19 + side * 0.31, 8.65, -2.01), 0.078)
  for (let j = 0; j < 8; j++) {
    const tip = p(1.35 + j * 0.36, 6.21 + j * 0.24, -0.55)
    const root = p(0.08, 8.4 + j * 0.14, -0.27)
    f.arc(
      j % 2 ? gold : brass,
      [root, p(0.93 + j * 0.13, 7.3 + j * 0.24, -0.69), tip],
      [0.085, 0.27, 0.005],
      8,
      6,
    )
  }
  f.finish(0)
}
function pillar(group, f, x) {
  const p = (u, h, v = 0) => [x + u, h, 90 + v]
  f.finish(0.62)
  for (const [y, r, c] of [
    [0, 3.54, slate],
    [0.42, 3.36, gold],
    [0.58, 3.21, brass],
    [1.4, 3.19, gold],
    [1.58, 3, slate],
  ])
    f.rod(c, p(0, y), p(0, y + 0.42), r, r - 0.14, 16)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4
    const pt = (r, y) => p(r * cos(a), y, r * sin(a))
    const path = [pt(2.36, 1.58), pt(2.97, 5), pt(3, 8), pt(4.19, 11.6), pt(5.56, 14.34)]
    f.arc(slate, path, [0.93, 0.48, 0.54, 1.04, 1.23], 15, 7)
    for (const d of sides)
      f.arc(
        gold,
        path.map(([u, h, v], k) => [
          u - d * sin(a) * [0.73, 0.42, 0.49, 0.9, 1.28][k],
          h,
          v + d * cos(a) * [0.73, 0.42, 0.49, 0.9, 1.28][k],
        ]),
        [0.18, 0.092, 0.1, 0.19, 0.29],
        14,
        5,
      )
    f.arc(brass, [pt(0, 2), pt(2.46, 6.8), pt(0, 12.4)], [0.18, 0.094, 0.1], 14, 5)
    f.rod(i % 2 ? ember : '#ffcc44', pt(1.92, 6), pt(0, 11.6), 0.1, 0.04, 5)
  }
  f.rod(gold, p(0, 1.9), p(0, 4.14), 0.07, 1.38)
  f.rod(ember, p(0, 3.65), p(0, 6), 0.68, 1.98, 7)
  f.rod('#ffbc28', p(0, 6), p(0, 11.23), 1.98, 0.017, 7)
  f.rod(gold, p(0, 10.64), p(0, 14.25), 0.11, 0.87)
  f.finish(0)
  for (const s of sides) glow(group, 0xff790e, x, 5.62, 90 + s * 2, 9, 0.76)
}
function lyre(group, f) {
  const mint = '#5cfff1'
  f.finish(0.72)
  // Folded bronze feathers enclose a pendant soundbox below the lip.
  for (const s of sides) {
    const at = (d, h, u = 0) => [117 + u, h, 90 + s * d]
    for (let i = 0; i < 8; i++) {
      const tip = at(5.5 + 0.71 * i, 14.4 + i * 0.52, s > 0 ? 3.2 : -1.7)
      const mid = at(3.9 + 0.38 * i, 12.35 + i * 0.32, 0.46)
      f.arc(i % 2 ? brass : jade, [at(0.2, 12.87), mid, tip], [0.17, 0.43, 0.01], 14, 7)
      f.arc(
        i % 2 ? gold : mint,
        [at(0.1, 12.66, 0.25), at(3.9 + 0.38 * i, 12.35 + i * 0.32, 0.87), tip],
        [0.047, 0.07, 0.005],
        14,
        5,
      )
    }
    f.arc(gold, [at(0, 10.26), at(1.95, 12.68), at(3.13, 14.59, -0.34)], [0.08, 0.23, 0.29], 12, 8)
    for (let j = 1; j <= 6; j++) {
      f.rod(mint, at(j * 0.39, 10.45 + j * 0.5), at(j * 0.39, 14.25), 0.025, 0.025, 4)
    }
    for (let j = 0; j < 3; j++) {
      f.rod(mint, [132.8 + j * 1.12, 0.084, 90 + s * 1.36], [132 + j * 1.12, 0.084, 90], 0.09, 0.042, 6)
    }
  }
  f.rod(mint, [117, 10.1, 90], [117, 14.2, 90], 0.074, 0.12)
  f.hoop(gold, [117.34, 12.7, 90], 0.92, 0.14, 0, PI / 2)
  f.oval(mint, [117.34, 12.7, 90], 0.35, 0.8, 0.44)
  glow(group, 0x21ffed, 117.83, 12.7, 90, 5, 0.64)
  f.finish(0)
}
export function aeolian(group, batch, moving) {
  lyre(group, batch(117, 90))
  for (const x of [48, 72]) pillar(group, batch(x, 90), x)
  const h = skywalk.h,
    f = batch(76, 90)
  f.box(slate, [76, h - 0.5, 90], 82, 1, 10)
  for (const s of sides) {
    f.box(jade, [76, h - 0.49, 90 + s * 5.45], 82, 0.83, 1.52)
    for (const y of [-0.88, -0.08]) f.box(gold, [76, h + y, 90 + s * 5.49], 82, 0.15, 1.62)
    for (const x of [48, 72]) {
      f.box(brass, [x, h - 0.82, 90 + s * 5.62], 13.8, 0.58, 2.45)
      f.box(gold, [x, h - 1.11, 90 + s * 5.62], 14, 0.12, 2.53)
    }
  }
  f.finish(0.2)
  f.box(0x581631, [76, h + 0.018, 90], 82, 0.048, 6.4)
  f.box(0x431936, [76, h - 1, 90], 82, 0.045, 9.72)
  for (let i = 0; i < 13; i++) {
    const x = 35 + ((i + 0.5) * 82) / 13
    for (const s of sides) {
      f.rod(brass, [x - 3.15, h - 1.026, 90], [x, h - 1.026, 90 + s * 4.86], 0.074, 0.074, 5)
      f.rod(brass, [x + 3.15, h - 1.026, 90], [x, h - 1.026, 90 + s * 4.86], 0.074, 0.074, 5)
      f.rod(gold, [x - 3.15, h + 0.044, 90], [x, h + 0.044, 90 + 3.16 * s], 0.026, 0.026, 4)
      f.rod(gold, [x + 3.15, h + 0.044, 90], [x, h + 0.044, 90 + 3.16 * s], 0.026, 0.026, 4)
    }
    f.hoop(gold, [x, h + 0.054, 90], 0.31, 0.04, PI / 2, 0, 0, 8)
    const flares = sides.map((s) => glow(group, 0xffac37, x, h + 0.19, 90 + s * 4.45, 5, 0))
    flares[0].material = flares[1].material = flares[0].material.clone()
    moving.push((t, g) => {
      const age = g.time - g.journey.strikeTimes[i]
      for (const a of flares) {
        a.visible = age < 0.85 && age >= 0
        if (a.visible) a.material.opacity = 0.95 * (1 - age / 0.85) ** 2
      }
    })
  }
  for (const s of sides) {
    for (const z of [3.18, 4.84, 5]) f.box(gold, [76, h + 0.046, 90 + s * z], 82, 0.1, 0.104)
    for (let j = 0; j < 168; j++) {
      const x = 35 + ((j + 0.5) * 82) / 168
      f.box(0xffdfae, [x, h + 0.03, 90 + s * 4], 0.468, 0.066, 1.52)
      if (![2, 6].includes(j % 7)) f.box(0x161120, [x + 0.244, h + 0.084, 90 + s * 4.29], 0.26, 0.084, 0.93)
    }
    const count = s === 1 ? 37 : 41
    for (const y of [-0.84, -0.24, 0.71]) f.box(gold, [35 + count, h + y, 90 + 5 * s], 2 * count, 0.124, 0.15)
    for (let i = 0; i < count; i++) {
      const x = 36 + i * 2
      const p = (u, y) => [x + u, h + y, 90 + 5 * s]
      f.rod(brass, p(-1, 0), p(-1, 0.74), 0.1, 0.07, 5)
      f.arc(
        gold,
        [p(-1, 0.1), p(-0.76, 0.46), p(0, 0.68), p(0.76, 0.46), p(1, 0.1)],
        [0.072, 0.048, 0.045, 0.048, 0.072],
        8,
        4,
      )
    }
    for (let j = 0; j < (s === 1 ? 3 : 4); j++) swan(f, 38 + j * 20, s)
  }
  f.finish(0)
}
