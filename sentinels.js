import * as T from 'three'
import { PI, cos, sin, seed, glow } from './art.js'
// Pair of hooded reliquaries built into the piers of the sun gate.
export function sentinels({ group, rod, arc, oval, hoop, add, finish }) {
  const ash = 0x5e5353,
    dark = 0x282331,
    gold = 0xbc8248,
    bronze = 0x78523b
  const sides = [-1, 1]
  for (const sign of sides) {
    const x = sign * 9.18,
      z = -24.62
    const p = (u, v, w) => [x + u, v, z + w]
    function robe(y, h, radius, shade) {
      let coords = [],
        indices = []
      for (let j = 0; j <= 18; j++)
        for (let i = 0; i <= 56; i++) {
          const a = (i / 56) * 2 * PI,
            v = j / 18
          const r = radius(v) * (0.9 + 0.095 * cos(14 * a + 0.9 * v) + 0.075 * cos(7 * a - v * 4))
          coords.push(
            ...p(sin(a) * r, y + h * v + 0.14 * sin(6 * a) * (1 - v), cos(a) * r * 0.83 + 0.08 * sin(v * 5)),
          )
          if (i && j) {
            const k = i + 57 * j
            indices.push(k - 58, k - 57, k, k - 58, k, k - 1)
          }
        }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      add(geo, shade, [0, 0, 0])
    }
    finish(0.26)
    rod(dark, p(0, 0, 0), p(0, 5.1, 0), 1.29, 1.05, 10)
    for (let j = 0; j < 4; j++)
      rod(
        j === 1 ? bronze : ash,
        p(0, 4.6 + j * 0.27, 0),
        p(0, 4.87 + j * 0.27, 0),
        1.21 + j * 0.2,
        1.41 + j * 0.2,
        10,
      )
    robe(5.58, 5.9, (t) => 1.51 - 0.69 * t + 0.11 * sin(t * 8), ash)
    robe(8.43, 4.29, (t) => 1.66 - 0.91 * t + 0.11 * sin(t * 9), 0x726160)
    oval(ash, p(0, 11.76, 0), 1.48, 0.93, 0.87)
    oval(dark, p(0, 12.76, 0.53), 0.669, 0.91, 0.71)
    oval(ash, p(0, 12.64, 0.86), 0.47, 0.73, 0.46)
    oval(dark, p(0, 12.73, 1.13), 0.44, 0.52, 0.264)
    for (const s of sides) {
      const a = (u, v, w) => p(u * s, v, w)
      arc(
        ash,
        [a(1.34, 11.7, 0.1), a(1.16, 12.33, 0.21), a(0.67, 13.43, 0.57), a(0, 13.96, 0.71)],
        [0.47, 0.57, 0.53, 0.27],
        14,
      )
      arc(
        gold,
        [a(1.12, 11.4, 1), a(0.81, 12.31, 1.17), a(0.51, 13.25, 1.18), a(0, 13.96, 1.04)],
        [0.073, 0.086, 0.061, 0.041],
      )
      arc(
        ash,
        [a(1.07, 11.81, 0.17), a(1.39, 10.38, 0.46), a(1.02, 10.21, 0.93), a(0.27, 11.16, 1.31)],
        [0.54, 0.56, 0.47, 0.29],
        19,
        10,
        0.08,
      )
      oval(ash, a(0.232, 11.32, 1.38), 0.267, 0.45, 0.287, 0, 0, -s * 0.2)
      for (let i = 0; i < 4; i++)
        rod(0x87726a, a(0.32, 11.09 + i * 0.106, 1.59), a(0.047, 11.18 + i * 0.102, 1.67), 0.076, 0.061)
      rod(bronze, a(0.63, 10.82, 1.19), a(0.46, 11.01, 1.27), 0.41, 0.4, 10)
      arc(
        bronze,
        [a(1.71, 5.74, -0.08), a(1.44, 7.36, 0.41), a(0.83, 9.12, 0.91), a(0.23, 10.96, 1.17)],
        [0.16, 0.093, 0.113, 0.044],
      )
      rod(gold, a(0.079, 12.69, 1.398), a(0.29, 12.76, 1.379), 0.036, 0.016)
      for (let j = 0; j < 4; j++) {
        const u = 1.48 + j * 0.31
        rod(dark, a(u, 5.21, -0.51), a(u, 14 - j * 0.58, -0.54), 0.21, 0.12)
        rod(bronze, a(u, 13 - j * 0.58, -0.54), a(u, 16 - j * 0.59, -0.54), 0.25, 0)
      }
    }
    finish(0.65)
    hoop(gold, p(0, 12.98, -0.25), 1.63, 0.118)
    hoop(bronze, p(0, 12.98, -0.25), 1.82, 0.047)
    for (let j = 0; j < 21; j++) {
      const a = (PI * j) / 20
      rod(
        gold,
        p(1.58 * cos(a), 12.98 + 1.58 * sin(a), -0.25),
        p(2.23 * cos(a), 12.98 + 2.23 * sin(a), -0.25),
        0.077,
        0,
      )
    }
    rod(bronze, p(0, 5.57, 1.674), p(0, 11.88, 1.674), 0.123, 0.082)
    rod('#ffae52', p(0, 6.32, 1.754), p(0, 10.85, 1.754), 0.038)
    hoop(gold, p(0, 9.41, 1.71), 0.453, 0.079)
    glow(group, 0xff842f, x, 7.08, z + 1.91, 6, 0.83)
  }
  // Inlaid procession seal at the spawn point.
  const rand = seed(200)
  for (const r of [0.49, 1.03, 1.83, 1.94, 2.29]) hoop(gold, [0, 0.023, 16.3], r, 0.021, PI / 2)
  for (let j = 0; j < 36; j++) {
    let a = (j * PI) / 18
    const q = (r, b = 0) => [cos(a + b) * r, 0.026, 16.3 + sin(a + b) * r]
    rod(bronze, q(1.96), q(j % 3 ? 2.07 : 2.28), 0.018)
    if (j % 3 === 0)
      for (let s of sides) rod(gold, q(0.47, s * 0.32), q(j % 9 === 0 ? 2.85 : 1.75), 0.035, 0.014)
  }
  for (let i = 0; i < 175; i++) {
    let x = (3 + rand() * 12) * (i % 2 ? 1 : -1),
      z = rand() * 45 - 22
    const r = 0.017 + rand() ** 3 * 0.114
    rod(i % 3 ? dark : bronze, [x, -0.01, z], [x + 0.34 * r, r * 0.55, z], r * 1.52, r * 0.67, 5)
  }
}
