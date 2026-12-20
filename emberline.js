import { forge } from './forge.js'
import { stone } from './finish.js'
import { emberline } from './atlas.js'
import { glow } from './art.js'
const { cos, sin, PI } = Math
const black = 0x251e30,
  iron = 0x463343,
  gold = 0xf5bd70,
  bronze = 0xad5630,
  fire = '#ff4721',
  white = '#ffcb68',
  blue = '#51fff9'
const sides = [-1, 1]
export function emberRoad(group, map, batch, moving) {
  for (const b of map.spans.filter((b) => b.emberline)) {
    const { x, z, w, d, h } = b,
      f = batch(x, z)
    f.finish(0.7)
    const lateral = w < d
    const p = (u, v, t) => [x + (lateral ? t : u), h + v, z + (lateral ? u : t)]
    const l = Math.max(w, d),
      n = Math.ceil(l / 1.26),
      step = (2 * l) / n
    f.box(black, p(0, -0.48, 0), 2 * w, 0.74, 2 * d)
    for (let i = 0; i < n; i++) {
      const u = -l + (i + 0.5) * step
      f.box(
        i % 2 ? iron : 0x5e3a32,
        p(u, -0.069, 0),
        lateral ? 9 : step - 0.035,
        0.13,
        lateral ? step - 0.035 : 9,
      )
      for (const s of sides) {
        f.rod(gold, p(u, 0.005, s * 3.3), p(u, 0.005, s * 4.38), 0.052, 0.114, 5)
        const dir = lateral ? 1 : -1
        f.rod(
          i % 3 ? bronze : white,
          p(u - dir * 0.42, 0.01, s * 1.25),
          p(u + dir * 0.25, 0.01, 0),
          0.049,
          0.091,
          5,
        )
        f.rod(bronze, p(u, -0.89, s * 4.3), p(u, -1.47, s * 3.17), 0.132, 0.057)
      }
    }
    for (const s of sides) {
      for (const [t, v, c, r] of [
        [4.39, -0.74, gold, 0.12],
        [4.47, -0.39, fire, 0.058],
        [4.42, -0.082, gold, 0.1],
        [3.32, 0, bronze, 0.058],
        [2.98, 0, fire, 0.044],
        [1.68, 0, gold, 0.059],
      ])
        f.rod(c, p(-l, v, t * s), p(l, v, t * s), r)
      for (let i = -1; i <= 1; i++)
        f.rod(
          i ? bronze : fire,
          p(-l, -0.87, s * (2.15 + i * 0.18)),
          p(l, -0.87, s * (2.15 + i * 0.18)),
          0.077,
        )
    }
  }
  // Gilded fan at each elbow points along the return to court.
  for (const [x, z, turn] of [
    [181.35, -126, true],
    [186, -91.35, false],
  ]) {
    const f = batch(x, z)
    const p = (u, y, v) => [x + (turn ? v : -u), y, z + (turn ? u : -v)]
    for (const s of sides) {
      f.rod(black, p(s * 3, 18.7, 0), p(s * 3, 22.64, 0), 0.28, 0.2)
      f.rod(gold, p(s * 3, 22.48, 0), p(s * 3, 24.3, 0), 0.34, 0.009)
    }
    for (const y of [20.08, 22.7]) f.rod(bronze, p(-3, y, 0), p(3, y, 0), 0.139)
    for (const s of sides) {
      const arc = (r) => [p(s * 3, 22.69, r), p(s * 2.15, 22.89, r), p(s * 1, 23.79, r), p(0, 24, r)]
      f.arc(bronze, arc(0), [0.14, 0.28, 0.21, 0.23])
      f.arc(white, arc(0.22), [0.034, 0.046, 0.048, 0.053])
      for (let i = 0; i < 5; i++) {
        const u = s * (0.25 + i * 0.42)
        f.rod(i % 2 ? bronze : gold, p(u, 22.61, 0), p(u * 0.84, 23.86 - 0.21 * i, 0), 0.096, 0.032)
      }
    }
    for (let i = -1; i <= 1; i++)
      for (const s of sides) {
        const tip = i * 1.52 + 0.48
        f.rod(black, p(tip - 1, 21.4 + s * 1.15, 0), p(tip, 21.4, 0), 0.23, 0.29)
        f.rod(i === 1 ? white : fire, p(tip - 0.97, 21.4 + s * 0.94, 0.2), p(tip, 21.4, 0.21), 0.123, 0.207)
      }
  }
  // The outer edges carry the weight. Keep the two elbows and sightline down the center open.
  for (const x of [193, 215, 231]) {
    const f = batch(x, -126)
    f.finish(0.68)
    for (const s of sides) {
      const p = (u, y, v) => [x + u, y, -126 + v * s]
      for (const k of sides) {
        f.arc(
          black,
          [p(k * 2.7, 18.7, 4.35), p(k * 1.25, 17.33, 4.81), p(k * 0.7, 15.2, 6.1), p(0, 14.2, 8.85)],
          [0.33, 0.5, 0.5, 0.83],
          13,
        )
        f.arc(
          gold,
          [p(k * 3.35, 18.7, 4.49), p(k * 1.6, 17.36, 5), p(k * 1.05, 15.4, 6.4), p(k * 0.46, 14.6, 8.8)],
          [0.05, 0.14, 0.12, 0.17],
          13,
        )
      }
      for (let i = 0; i < 6; i++) {
        const u = i * 0.68,
          t = 4.62 + i * 0.14
        f.arc(
          i % 2 ? bronze : iron,
          [
            p(0, 19, t),
            p(u * 0.37, 21, t + 0.31),
            p(u, 24 - i * 0.51, t + 0.42),
            p(u + 1, 28.5 - i * 0.84, t + 0.98),
          ],
          [0.31, 0.49, 0.35, 0.01],
          13,
        )
        f.arc(
          i % 2 ? white : fire,
          [
            p(0, 19.5, t - 0.32),
            p(u * 0.37, 21, t - 0.18),
            p(u, 24 - i * 0.51, t + 0.06),
            p(u + 1, 28.5 - i * 0.84, t + 0.98),
          ],
          [0.052, 0.111, 0.063, 0.01],
          13,
          6,
        )
      }
      f.hoop(gold, p(0, 20.65, 4.71), 0.91, 0.132)
      f.oval(black, p(0, 20.65, 4.71), 0.84, 0.85, 0.41)
      f.oval(fire, p(0, 20.65, 4.38), 0.42, 0.62, 0.16)
      f.arc(
        bronze,
        [p(0, 21, 5), p(-1, 25.9, 5.3), p(-1, 28.16, 2.4), p(0, 29, 0)],
        [0.54, 0.48, 0.41, 0.19],
        17,
      )
      f.arc(
        white,
        [p(0, 21, 4.79), p(-1, 25.9, 4.77), p(-1, 27.75, 2.34), p(0, 28.82, 0)],
        [0.032, 0.095, 0.082, 0.022],
        17,
        6,
      )
    }
    f.rod(black, [x, 29, -126], [x, 26.8, -126], 0.22, 0.13)
    f.hoop(gold, [x, 26.1, -126], 0.93, 0.105, 0, PI / 2)
    f.oval(white, [x, 26.1, -126], 0.26, 0.75, 0.26)
    glow(group, 0xff6822, x, 26.1, -126, 4, 0.32)
  }
  const { x, z } = emberline,
    f = batch(x, z)
  const pos = (u, y, t) => [x - u, y, z + t]
  f.finish(0.68)
  f.rod(black, pos(0, 0, 0), pos(0, 0.1, 0), 2.65, 2.5, 32)
  for (const r of [2.26, 2.42, 2.61]) f.hoop(r === 2.26 ? blue : gold, pos(0, 0.12, 0), r, 0.08, PI / 2)
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const u = -1.52 + i * 0.98
      f.rod(blue, pos(u, 0.135, s * 1.12), pos(u + 0.91, 0.135, 0), 0.088, 0.156)
    }
  for (const s of sides) {
    f.arc(
      black,
      [pos(0, 0, s * 2.7), pos(1, 1.22, s * 2.85), pos(2.84, 4.47, s * 3.22), pos(3.43, 7.73, s * 3.76)],
      [0.38, 0.49, 0.21, 0.019],
    )
    f.arc(
      blue,
      [pos(0, 0.1, s * 2.34), pos(1, 1.22, s * 2.34), pos(2.84, 4.47, s * 2.94), pos(3.43, 7.73, s * 3.76)],
      [0.087, 0.134, 0.069, 0.004],
    )
  }
  const plume = forge(stone)
  for (let i = 0; i < 21; i++) {
    const a = (i * PI * 2) / 21
    plume.rod(
      i % 3 ? gold : blue,
      [0, 3 * cos(a), 3 * sin(a)],
      [0, 3.54 * cos(a + 0.18), 3.54 * sin(a + 0.18)],
      0.11,
      0.009,
      6,
    )
  }
  plume.hoop(blue, [0, 0, 0], 2.96, 0.052, 0, PI / 2)
  const m = plume.mesh()
  group.add(m)
  moving.push((time, g) => {
    m.visible = Math.abs(g.p.x - x) < 82 && Math.abs(g.p.z - z) < 80
    const t = 0.09 + ((time * 0.69) % 1) * 0.84
    m.position.set(x - 24 * t, 1.65 + 19.5 * t + 14 * emberline.duration ** 2 * t * (1 - t), z)
    m.rotation.set(0, 0, -Math.atan((19.5 + 14 * emberline.duration ** 2 * (1 - 2 * t)) / 24))
    m.rotateX(time * 1.6)
    m.scale.setScalar(0.76 + 0.23 * sin(PI * t))
  })
}
