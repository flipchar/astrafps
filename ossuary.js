import { requiemArt } from './requiemArt.js'
import { cranium } from './cranium.js'
import * as T from 'three'
import { ivory } from './finish.js'
import { PI, sin, cos, seed, glow } from './art.js'

const brass = 0xb57a42,
  gold = 0xf9cb72,
  amber = '#ffac39',
  dark = 0x251d2a,
  sides = [-1, 1]
export function catacombs(group, f, moving) {
  const rng = seed(7381)
  const near = cranium(42, ivory),
    far = cranium(19, ivory)
  const release = group.userData.release
  group.userData.release = () => {
    release?.()
    near.dispose()
    far.dispose()
  }
  for (const side of sides)
    for (const facing of sides) {
      const x = -120 + side * 10.5,
        z = -171 + facing * 12
      const at = (u, h, d) => [x + u, h, z + d * facing]
      const heads = new T.InstancedMesh(far, ivory, 30)
      const pose = new T.Object3D()
      let id = 0
      f.box(dark, at(0, 5.6, 0.035), 7.3, 11.2, 0.12)
      for (let i = 0; i < 6; i++) {
        const h = 1 + 1.74 * i
        f.box(0x473b43, at(0, h, 0.43), 7.1, 0.33, 1.08)
        f.box(brass, at(0, h - 0.078, 0.975), 7.13, 0.061, 0.092)
        for (let j = -2; j <= 2; j++) {
          const size = 0.87 + 0.2 * rng()
          pose.position.set(
            ...at(j * 1.287 + (rng() - 0.5) * 0.11, h + 0.16 + size * 0.625, 0.72 + rng() * 0.11),
          )
          pose.rotation.set(
            (rng() - 0.5) * 0.26,
            (facing > 0 ? 0 : PI) + (rng() - 0.5) * 0.77,
            (rng() - 0.5) * 0.29,
            'YXZ',
          )
          pose.scale.setScalar(size)
          pose.updateMatrix()
          heads.setMatrixAt(id++, pose.matrix)
        }
      }
      heads.computeBoundingSphere()
      heads.userData.release = () => heads.dispose()
      group.add(heads)
      moving.push((_, g) => {
        const dz = (g.p.z - z) * facing
        heads.visible = dz > -0.7 && dz < 74 && Math.abs(g.p.x - x) < 74
        heads.geometry = dz < 10 && Math.abs(g.p.x - x) < 9 ? near : far
      })
      for (const a of sides) {
        const path = [at(a * 3.59, 0.18, 0.4), at(a * 3.57, 9, 0.4), at(a * 2.9, 12.76, 0.4), at(0, 15, 0.4)]
        f.arc(0x403640, path, [0.48, 0.35, 0.32, 0.17], 22, 7)
        f.arc(
          gold,
          path.map(([u, h, v]) => [u, h, v + facing * 0.31]),
          [0.086, 0.072, 0.062, 0.025],
          22,
          6,
        )
        f.arc(
          brass,
          [at(a * 3.32, 10.18, 0.56), at(a * 1.09, 11.65, 0.56), at(0, 13.93, 0.56)],
          [0.083, 0.112, 0.048],
        )
      }
      f.hoop(gold, at(0, 12.61, 0.64), 0.59, 0.081)
      f.oval(amber, at(0, 12.61, 0.62), 0.19, 0.44, 0.17)
    }
  reverseSun(group, f)
  requiemArt(group, moving, near)
  mortuaryCourt(f)
}

function mortuaryCourt(f) {
  const at = (u, v, h = 0.049) => [-120 + u, h, -198 + v]
  f.finish(0.87)
  for (const d of [4.5, 6.53, 7.04, 9.17, 9.49]) {
    f.hoop(d === 7.04 ? gold : brass, at(0, 0), d, d === 9.17 ? 0.119 : 0.064, PI / 2, 0, 0, 96)
  }
  for (let i = 0; i < 32; i++) {
    const polar = (r, a = 0) => at(r * sin((PI * i) / 16 + a), r * cos((PI * i) / 16 + a))
    f.rod(i % 4 ? brass : gold, polar(i % 4 ? 7.46 : 4.61), polar(9.14), 0.036, i % 4 ? 0.119 : 0.239, 5)
    if (i % 4 === 0) {
      for (const q of sides) {
        f.arc(gold, [polar(0.49), polar(2.94, 0.188 * q), polar(4.44)], [0.032, 0.137, 0.058], 12, 5)
        f.arc(
          brass,
          [polar(6.43, 0.05 * q), polar(5.41, 0.26 * q), polar(5.01, 0.37 * q)],
          [0.063, 0.118, 0.023],
        )
      }
    }
  }
  for (const s of sides) {
    for (const q of sides) {
      const end = q === 1 ? 32.1 : 14.45
      f.arc(
        gold,
        [at(0, 0), at(3 * s, 5 * q), at(3.43 * s, 9 * q), at(3.43 * s, end * q)],
        [0.042, 0.157, 0.128, 0.081],
        22,
        5,
      )
      f.rod(brass, at(s * 3.86, q * 8.74), at(s * 3.86, q * end), 0.053)
    }
    for (const i of [0, 1, 2]) {
      const post = (u, h, d) => [-120 + s * (5.17 + i * 0.48 + u), h, -183.32 - d]
      const curve = [
        post(0, 0, 0.2),
        post(0, 6, 0.2),
        post(-1.3, 9 + i * 0.42, 0.16),
        post(-5.17 - i * 0.48, 11 + i * 0.5, 0.1),
      ]
      f.arc(i === 1 ? brass : dark, curve, [0.289, 0.224, 0.266, 0.16], 21, 8)
      f.arc(
        gold,
        curve.map(([x, y, z]) => [x, y, z - 0.19]),
        [0.056, 0.058, 0.081, 0.033],
        21,
        6,
      )
      for (const h of [0.3, 5.75, 6.24]) f.rod(brass, post(0, h, 0.2), post(0, h + 0.25, 0.2), 0.34, 0.29)
    }
    for (const dz of [0, 4, 8, 12, 16, 20, 24]) {
      const anchor = (u, y, v) => [-120 + s * u, y, -183 + dz + v]
      for (const q of sides) {
        if ((dz === 0 && q < 0) || (dz === 24 && q > 0)) continue
        f.arc(
          gold,
          [anchor(4.97, 5, q * 1.98), anchor(3.94, 6.78, q * 1.7), anchor(0.02, 8.48, 0)],
          [0.16, 0.11, 0.041],
          12,
          6,
        )
      }
      if (s < 0) continue
      f.rod(brass, anchor(0, 8.7, 0), anchor(0, 8.19, 0), 0.48, 0.29)
      f.rod(amber, anchor(0, 8.21, 0), anchor(0, 7.92, 0), 0.28, 0.036)
    }
  }
  f.finish(0.24)
}

function reverseSun(group, f) {
  const pt = (x, y, d = 0) => [-120 + x, 20 + y, -184 - d]
  f.rod(dark, pt(0, 0, -0.6), pt(0, 0, 0.1), 8.43, 8.43, 64)
  for (const r of [3.7, 4.2, 6.1, 7.75, 8.26]) f.hoop(r === 4.2 ? amber : brass, pt(0, 0, 0.22), r, 0.139)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    const ray = (r, b = 0, h = 0.38) => pt(sin(a + b) * r, cos(a + b) * r, h)
    f.rod(i % 2 ? brass : gold, ray(4.5), ray(i % 4 ? 7.54 : 10.15), 0.204, 0, 6)
    f.rod(amber, ray(4.41, 0.09), ray(5.96, 0.09), 0.068, 0.011, 5)
  }
  for (const s of sides) {
    const points = []
    for (let i = 0; i < 14; i++) {
      const r = 4.2 - i * 0.281,
        a = PI * (-0.1 + i * 0.142)
      points.push(pt(s * (7.56 - r * cos(a)), 1.6 + r * sin(a), 1.2 - 0.86 * cos(a)))
    }
    f.arc(
      0xa56636,
      points,
      points.map((_, i) => 1.46 - i * 0.109),
      78,
      12,
      0.14,
    )
    f.arc(
      gold,
      [pt(0, -6, 2), pt(s * 1.2, -2.62, 2.4), pt(s * 3.15, 0.84, 2), pt(s * 4.83, 2.97, 1.85)],
      [0.012, 1.19, 1.24, 0.15],
      23,
      8,
      0.076,
    )
    f.arc(
      0xf7dba4,
      [pt(0, -5, 2.64), pt(s * 0.7, 0.21, 3.051), pt(s * 2.99, 2.64, 1.67)],
      [0.06, 1.3, 0.51],
      24,
      9,
    )
    f.oval(dark, pt(s * 2.24, -0.56, 3.03), 0.79, 1.18, 0.6, 0, 0, -s * 0.55)
    f.oval(amber, pt(s * 2.21, -0.59, 3.59), 0.34, 0.097, 0.14)
    for (let i = 0; i < 5; i++) {
      const d = 1.94 + i * 1.1
      f.arc(
        i % 2 ? brass : gold,
        [pt(s * 0.33, -4, 1.14), pt(s * d, -5.5, 0.9), pt(s * (d + 0.98), -6.1 + i * 0.89, 0.79)],
        [0.1, 0.32, 0.025],
      )
    }
  }
  glow(group, 0xffa52f, ...pt(0, 2, 4), 13, 0.46)
}
