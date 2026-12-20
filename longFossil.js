import { PI, cos, sin, glow } from './art.js'
import { wakeArt } from './wakeArt.js'
import { wake } from './boneWake.js'

const ivory = 0xd6c4ac,
  gold = 0xd69c46,
  shadow = 0x58332a,
  bronze = 0x905330,
  deep = 0x12212b,
  light = '#2cf4da'
const sides = [-1, 1]

// A fossil embedded in the bank. Relief grows out of the same plane
// as the stone, entirely above the lowest reach of the side stair.
export function longFossil(group, batch, moving, map) {
  const pt = (x, y, d = 0) => [x, y, -243 - d]
  const line = (x) => 10.12 + 1.91 * cos((x + 187) * 0.209) + 0.44 * sin((x + 187) * 0.44)
  const center = (x, d = 0.44) => pt(x, line(x), d)
  const f = batch(-187, -244)
  f.finish(0.45)
  // Recessed enamel backing maintains the outline in the raking sun.
  for (let i = 0; i < 14; i++) {
    const x = -252 + i * 5.87
    const slab = batch(x, -243)
    slab.finish(0.74)
    slab.box(0x102838, pt(x, 9.96, 0.14), 5.83, 8.06, 0.22)
    slab.finish(0)
    slab.rod(bronze, pt(x + 2.92, 5.93, 0.266), pt(x + 2.92, 13.97, 0.266), 0.038, 0.038, 5)
    for (const s of sides)
      for (const y of [6.36, 13.55]) {
        const up = y < 10 ? 1 : -1
        slab.arc(
          bronze,
          [
            pt(x + s * 2.9, y + 1.6 * up, 0.28),
            pt(x + s * 2.61, y + 0.53 * up, 0.28),
            pt(x + s * 1.93, y + 0.07 * up, 0.28),
            pt(x, y - 0.22 * up, 0.28),
          ],
          [0.026, 0.061, 0.043, 0.019],
          12,
          5,
        )
      }
    for (const s of sides)
      for (const y of [6.36, 13.55]) slab.oval(gold, pt(x + s * 2.52, y, 0.25), 0.11, 0.11, 0.08)
  }
  for (const [y, r, c] of [
    [5.47, 0.31, deep],
    [5.81, 0.069, gold],
    [6.06, 0.105, bronze],
    [14.04, 0.22, deep],
    [14.29, 0.061, gold],
  ]) {
    f.rod(c, pt(-254, y, 0.08), pt(-172, y, 0.08), r, r, 8)
  }
  // Segments taper along a curved spine. Each pair of ribs points back
  // along its own local tangent. Gold rivets outline the crest at distance.
  for (let i = 0; i < 42; i++) {
    const x = -187.5 - i * 1.57,
      y = line(x),
      size = 1 - i / 49
    const a = batch(x, -244)
    const t = Math.atan2(line(x + 0.4) - line(x - 0.4), 0.8)
    const p = (u, v, d) =>
      pt(x + size * (u * cos(t) - v * sin(t)), y + size * (v * cos(t) + u * sin(t)), d * size + 0.23)
    a.finish(0.42)
    a.rod(shadow, center(x + 0.85), center(x - 0.86), 0.47 * size, 0.44 * size, 9)
    a.oval(i % 3 ? ivory : gold, p(0, 0, 0.24), 0.83, 0.71 * size, 0.62 * size, 0, 0, t)
    a.oval(bronze, p(0, 0, 0.82), 0.43 * size, 0.51 * size, 0.23 * size)
    a.oval(i % 3 ? gold : light, p(0, 0, 1.02), 0.166 * size, 0.28 * size, 0.107 * size)
    for (const s of sides) {
      const reach = Math.min(s > 0 ? 13.85 - y : y - 6.12, size * (s > 0 ? 2.54 : 3.88)) / size
      const tip = s * reach
      const path = [
        p(0.03, 0.34 * s, 0.31),
        p(-0.05, tip * 0.53, 0.67),
        p(-0.64, tip * 0.89, 0.41),
        p(-1.54, tip, 0.06),
      ]
      a.arc(i % 5 ? ivory : gold, path, [0.37 * size, 0.238 * size, 0.131 * size, 0.008], 11, 7)
      a.closeup(() => {
        a.arc(
          bronze,
          path.map(([u, v, z]) => [u + 0.21 * size, v, z + 0.065]),
          [0.093 * size, 0.063 * size, 0.039 * size, 0.006],
          9,
          5,
        )
      })
    }
    a.finish(0)
  }
  // Swept horns, articulated cheek plate and an open, double row of teeth.
  const h = (x, y, d) => pt(-186 + x, 11.9 + y, d)
  const stroke = (c, points, widths) =>
    f.arc(
      c,
      points.map((q) => h(...q)),
      widths,
      24,
      10,
      0.045,
    )
  f.oval(deep, h(2, -0.44, 0.22), 4.47, 2.24, 0.39)
  f.oval(shadow, h(0.96, 0.1, 0.76), 3.12, 2.29, 0.92)
  f.oval(ivory, h(1, 0.21, 0.97), 2.68, 1.98, 0.86)
  stroke(
    ivory,
    [
      [1.5, 0.15, 0.83],
      [3.6, 0.02, 1],
      [5.71, -0.93, 0.77],
      [8.3, -1.23, 0.56],
      [9.55, -0.84, 0.32],
    ],
    [1.35, 1.17, 0.77, 0.71, 0.041],
  )
  stroke(
    shadow,
    [
      [0.25, -0.26, 0.57],
      [2.5, -2.14, 0.42],
      [4.32, -3.96, 0.29],
      [7, -4.21, 0.39],
    ],
    [1.01, 0.88, 0.51, 0.19],
  )
  stroke(
    ivory,
    [
      [0, -0.8, 1.03],
      [2.53, -2.87, 0.95],
      [4.38, -4.23, 0.82],
      [7.1, -4.42, 0.65],
      [9.36, -3.9, 0.26],
    ],
    [0.78, 0.63, 0.39, 0.27, 0.005],
  )
  for (let i = 0; i < 9; i++) {
    const x = 3.35 + 0.6 * i
    const y = -0.74 - Math.min(1, (x - 3.28) / 2) * 1.04
    const len = i === 7 ? 1.77 : i % 2 ? 0.64 : 1.04
    f.arc(
      ivory,
      [h(x, y, 1.1), h(x - 0.08, y - 0.46 * len, 1.2), h(x - 0.43, y - len, 0.86)],
      [0.236, 0.13, 0.01],
      9,
    )
    if (i > 1 && i < 8) f.rod(gold, h(x, -4.18, 0.74), h(x - 0.23, -3.39 + 0.31 * sin(i), 0.87), 0.18, 0.009)
  }
  for (let i = 0; i < 4; i++) {
    stroke(
      i % 2 ? gold : ivory,
      [
        [0.33, 1 - i * 0.61, 1.22],
        [-1.4, 1.82 - i * 0.71, 1.17],
        [-3.4, 2.03 - i * 0.68, 0.95],
        [-5.66, 3.8 - i * 0.81, 0.18],
      ],
      [0.61, 0.39, 0.23, 0.012],
    )
  }
  stroke(
    gold,
    [
      [0.57, -1, 1.15],
      [0.29, 0.6, 1.48],
      [1.89, 1.28, 1.79],
      [4.74, 0.34, 1.38],
    ],
    [0.15, 0.42, 0.33, 0.041],
  )
  f.oval(deep, h(2, 0.18, 1.76), 1.2, 0.73, 0.32, 0, 0, -0.27)
  f.hoop(gold, h(1.98, 0.1, 2.18), 0.86, 0.091, 0, 0, 0, 36)
  const aura = glow(group, 0x33ffe9, ...h(1.98, 0.1, 2.41), 4.8, 0.46)
  const { x, y, z } = wake.landing
  const seal = batch(x, z)
  seal.finish(0.61)
  const disk = (r, h, c) => seal.rod(c, [x, y - 0.04, z], [x, y + h, z], r, r, 64)
  disk(3.15, 0.016, gold)
  disk(3.03, 0.024, deep)
  disk(1.69, 0.035, bronze)
  disk(1.52, 0.043, shadow)
  for (let i = 0; i < 24; i++) {
    const at = (a, r) => [x + r * cos(a), y + 0.047, z + r * sin(a)]
    const a = (PI * i) / 12
    seal.arc(
      i % 3 ? bronze : ivory,
      [at(a, 1.56), at(a + 0.13, 2.1), at(a + 0.14, 2.58), at(a + 0.075, 2.94)],
      [0.046, 0.078, 0.057, 0.014],
      8,
      5,
    )
    if (i % 3 === 0) seal.rod(light, at(a, 2.35), at(a, 2.78), 0.034)
  }
  for (const s of sides) {
    const at = (u, v) => [x + u, y + 0.066, z + s * v]
    seal.arc(
      gold,
      [at(-1.41, 0), at(-0.63, 0.66), at(0, 0.84), at(0.63, 0.66), at(1.41, 0)],
      [0.024, 0.062, 0.081, 0.062, 0.024],
      16,
      6,
    )
    seal.rod(light, at(0, 0), at(0, 0.56), 0.124, 0.016)
    for (let i = 0; i < 15; i++) {
      const u = -197.4 - i * 2.03
      if (Math.abs(u - x) < 4) continue
      const pin = (a, b) => [u + a, y + 0.022, z + s * b]
      seal.arc(
        bronze,
        [pin(-0.6, 0.33), pin(-0.14, 1.51), pin(0.64, 2.09), pin(1, 2.98)],
        [0.017, 0.077, 0.055, 0.02],
        9,
        5,
      )
      seal.rod(gold, pin(-0.82, 3.04), pin(0.72, 3.04), 0.037)
    }
  }
  seal.finish(0)
  wakeArt(group, moving, map, aura, center)
  for (let i = 0; i < 3; i++)
    stroke(
      i === 2 ? gold : ivory,
      [
        [-0.32 - i * 0.4, -0.23, 1.66],
        [0.12 - i * 0.68, -1.93, 1.46],
        [1.9 - i * 0.97, -3.91, 0.73],
      ],
      [0.46, 0.33, 0.012],
    )
  f.finish(0)
}
