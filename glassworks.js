import { forge } from './forge.js'
import { kilnRib, lenses, lensCooldown, lensProfile } from './belfry.js'
import { CatmullRomCurve3, Vector3 } from 'three'
import { stone } from './finish.js'
import { PI, sin, cos, glow } from './art.js'
const brass = 0xb06a36,
  gold = 0xfac06a,
  dark = 0x251c2f,
  teal = 0x145467,
  hot = '#ff652d',
  lemon = '#ffdd72'
export function glassworks(group, batch, moving) {
  const f = batch(84, 168)
  const axis = (y) => [84, y, 168]
  // A refractory brick hearth with eight mouths and a belled chimney.
  f.box(dark, axis(2.7), 12, 5.5, 12)
  for (const y of [0.3, 1, 5, 5.6]) f.box(y === 1 ? teal : brass, axis(y), 12.28, 0.27, 12.28)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    const pt = (x, y, r = 6.15) => [84 + cos(a) * x + sin(a) * r, y, 168 + cos(a) * r - sin(a) * x]
    for (const s of [-1, 1]) {
      const X = s * 2.7
      f.box(hot, pt(X, 2.62), 3.7, 2.36, 0.1, 0, a, 0)
      for (let k = -2; k <= 2; k++) {
        f.rod(dark, pt(X + k * 0.71, 1.42, 6.31), pt(X + k * 0.71, 3.8, 6.31), 0.13, 0.09)
        f.rod(
          lemon,
          pt(X + k * 0.71 + 0.31, 1.53, 6.26),
          pt(X + k * 0.71 + 0.31, 2.7 + cos(k), 6.26),
          0.23,
          0.002,
          5,
        )
      }
      f.arc(
        gold,
        [pt(X - 1.95, 1.4), pt(X - 1.9, 3.7), pt(X, 4.49), pt(X + 1.9, 3.7), pt(X + 1.95, 1.4)],
        [0.25, 0.17, 0.26, 0.17, 0.25],
        16,
        6,
      )
    }
    for (const x of [-5.62, 0, 5.62]) {
      f.rod(teal, pt(x, 0.1), pt(x, 6), 0.5, 0.36)
      for (const y of [1.3, 4.4, 5.2]) f.rod(gold, pt(x, y), pt(x, y + 0.28), 0.53)
    }
    glow(group, 0xff481b, ...pt(0, 2.77, 6.8), 11, 0.53)
  }
  const profile = [
    [5.3, 7.9],
    [6.3, 7.4],
    [8.6, 4.2],
    [11, 3.4],
    [15, 3.9],
    [17, 5.3],
    [18, 5.4],
    [19, 3],
    [26, 2],
    [28, 3.3],
    [31, 2.8],
  ]
  for (let j = 1; j < profile.length; j++) {
    const [y, r] = profile[j],
      [prev, s] = profile[j - 1]
    f.rod(j === 4 ? hot : j % 2 ? dark : teal, axis(prev), axis(y), s, r, 32)
    f.hoop(brass, axis(y), r, 0.19, PI / 2)
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    const p = (r, y, d = 0) => [84 + cos(a + d) * r, y, 168 + sin(a + d) * r]
    f.arc(
      i % 3 ? brass : gold,
      [p(7.54, 6.2), p(4.41, 8.7), p(3.71, 11), p(4.08, 14.7), p(5.42, 17)],
      [0.35, 0.2, 0.11, 0.14, 0.29],
      12,
      6,
    )
    f.rod(i % 2 ? brass : hot, p(3.16, 19), p(2.15, 26), 0.13, 0.085, 6)
    if (i % 2) f.rod(gold, p(3, 28), p(3.52, 33), 0.44, 0)
    if (i % 3 === 0) {
      f.rod(dark, p(4.75, 16), p(9.2, 21), 0.9, 0)
      f.rod(lemon, p(5.63, 16.45), p(9.2, 21), 0.16, 0)
    }
  }
  // Blue glass petals orbit the hot core.
  const m = forge(stone)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const p = (r, y, t = 0) => [cos(a + t) * r, y, sin(a + t) * r]
    m.rod(gold, p(4.3, -1.7), p(5.6, 0.6), 0.085, 0.18)
    m.rod(teal, p(5.6, 0.6), p(6.6, 2.2), 0.6, 0.02, 5)
    m.rod('#45e3eb', p(6.14, 0.42), p(6.69, 2.25), 0.25, 0.01, 4)
  }
  m.hoop(gold, [0, 0, 0], 5.36, 0.09, PI / 2)
  const collar = m.mesh()
  collar.position.set(...axis(12.3))
  group.add(collar)
  moving.push((time, g) => {
    collar.visible = Math.hypot(g.p.x - 84, g.p.z - 168) < 128
    collar.rotation.y = time * 0.47
  })
  // Glass ribs spring from the kiln and carry the canopy over both lanes.
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const x = 84 + s * (q < 0 ? 24 : 30),
        z = q < 0 ? 144 : 192
      const path = (h) => kilnRib(s, q, h)
      f.rod(teal, [x, 0.1, z], [x, 12, z], 2.62, 1.66, 12)
      for (const y of [4, 8, 9.3, 11.8]) f.rod(brass, [x, y, z], [x, y + 0.32, z], 2.15, 2.1, 12)
      f.rod(dark, [x, 12, z], [x, 20, z], 1.46, 0)
      f.arc(dark, path(0), [1.16, 0.65, 0.73, 1.12], 18, 8)
      f.arc(gold, path(-0.65), [0.36, 0.17, 0.18, 0.39], 18, 6)
      f.arc('#ff8993', path(-0.99), [0.038, 0.064, 0.055, 0.038], 18, 5)
      const arc = new CatmullRomCurve3(path(0).map((p) => new Vector3(...p)))
      for (let j = 0; j < 7; j++) {
        if (j === 3) continue
        const { x: X, y: H, z: Z } = arc.getPoint(0.22 + j * 0.063)
        const point = (h) => [X, h, Z]
        const y = 16.7 - 2 * sin(j * 0.95) ** 2
        f.rod(brass, point(H), point(y), 0.061)
        f.rod(gold, point(y), point(y - 0.62), 0.085, 0.45)
        f.rod(j % 2 ? '#ff814d' : '#37ddfd', point(y - 0.62), point(y - 2.67), 0.39, 0.015, 5)
      }
    }
  const facets = forge(stone)
  for (let i = 1; i < lensProfile.length; i++) {
    const [r, y] = lensProfile[i - 1],
      [R, Y] = lensProfile[i]
    facets.rod(i === 1 ? '#48f3ff' : '#55b6fd', [0, y, 0], [0, Y, 0], r, R, 8)
  }
  const jewel = facets.mesh()
  for (const [i, lens] of lenses().entries()) {
    const { x, y, z, anchor } = lens,
      pt = (h, r = 0, a = 0) => [x + r * cos(a), y + h, z + r * sin(a)]
    f.rod(brass, pt(1.7), [x, anchor, z], 0.086)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      f.arc(gold, [pt(2.5), pt(1.3, 0.73, a), pt(0, 1.37, a), pt(-2.2)], [0.15, 0.095, 0.073, 0.042], 10, 5)
      f.rod(teal, pt(1.3, 0.73, a), pt(2.09, 1.12, a), 0.19, 0.01, 5)
    }
    for (const [r, h] of [
      [0.76, 1.29],
      [1.38, 0],
      [0.24, -1.92],
    ])
      f.hoop(brass, pt(h), r, 0.092, PI / 2)
    const m = i ? jewel.clone() : jewel
    m.position.set(x, y, z)
    group.add(m)
    const flare = glow(group, 0x33caff, x, y, z, 8, 0.52)
    moving.push((time, g) => {
      const age = g.time - g.lenses[i].last
      const ready = age >= lensCooldown
      m.visible = flare.visible = collar.visible
      if (!m.visible) return
      m.rotation.y = time * 0.48 + Math.min(age, 1) * 4
      m.scale.setScalar(ready ? 1 : 0.1 + 0.9 * (age / lensCooldown) ** 2)
      flare.scale.setScalar(ready ? 8 + 0.53 * sin(time * 4) : 14 * Math.max(0, 1 - age / 0.32))
    })
  }
  const wall = batch(84, 197)
  for (let j = -3; j <= 3; j++) {
    const x = 84 + j * 6,
      z = 200.46
    const top = 27 - Math.abs(j) * 2.1
    wall.box(dark, [x, 15, 201.65], 6, top * 2 - 30, 1)
    for (const s of [-1, 1]) {
      const pt = (u, y, v = 0) => [x + s * u, y, z + v]
      wall.arc(
        brass,
        [pt(2.66, 7), pt(2.66, top - 5), pt(1.9, top - 2), pt(0, top)],
        [0.28, 0.19, 0.23, 0.17],
        11,
        6,
      )
      for (let n = 0; n < 3; n++) {
        const u = 0.42 + n * 0.79
        wall.box(
          ['#eb3763', '#da424e', '#ff9952'][n],
          pt(u, (8 + top - u * 1.25) / 2),
          0.73,
          top - u * 1.25 - 8,
          0.13,
        )
        wall.rod(dark, pt(u, 8, -0.13), pt(u, top - 2, -0.13), 0.066)
      }
      for (let y = 8; y < top - 4; y += 3) {
        wall.rod(dark, pt(0, y, -0.21), pt(2.5, y + 1.5, -0.21), 0.093)
        wall.rod(dark, pt(0, y + 3, -0.21), pt(2.5, y + 1.5, -0.21), 0.093)
      }
    }
    wall.hoop(gold, [x, top - 3, 200.16], 1.27, 0.14)
    wall.rod(teal, [x, top - 3, 200.23], [x, top - 3, 200.01], 1.19, 1.19, 16)
    wall.hoop(lemon, [x, top - 3, 199.98], 0.72, 0.067)
  }
}
