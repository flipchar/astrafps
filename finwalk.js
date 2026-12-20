// Three pairs of swept fins curl up around the luminous underside.
// The stair-side piers remain outside the marked jump.
export function finwalk(f, { x, z, w, d, h, bottom }) {
  const brass = 0xd99039,
    enamel = 0x104555,
    ink = 0x152334,
    ivory = 0xefd5a2,
    blue = '#3fe6ed'
  f.finish(0.12)
  f.box(ink, [x, (bottom + h) / 2, z], 2 * w, h - bottom, 2 * d)
  for (let i = 0; i < 27; i++) {
    const X = x + (i - 13) * 1.2
    f.box(i % 2 ? 0x215564 : 0x23505b, [X, h - 0.03, z], 1.175, 0.086, 2 * d - 0.18)
    for (const s of [-1, 1]) {
      const Z = z + s * 1.9
      f.rod(brass, [X - 0.47, h + 0.017, Z + s * 0.37], [X + 0.47, h + 0.017, Z - s * 0.37], 0.032)
      f.rod(brass, [X - 0.47, h + 0.017, Z - s * 0.37], [X + 0.47, h + 0.017, Z + s * 0.37], 0.032)
      f.rod(i % 3 ? ink : blue, [X, h + 0.009, Z], [X, h + 0.034, Z], 0.093, 0.072, 8)
    }
  }
  for (const s of [-1, 1]) {
    const Z = z + s * d
    f.finish(0.4)
    for (const [y, c, r] of [
      [h - 0.068, brass, 0.097],
      [bottom + 0.11, brass, 0.12],
      [h - 0.43, blue, 0.041],
    ])
      f.rod(c, [x - w, y, Z], [x + w, y, Z], r, r, 8)
    for (const dz of [1.49, 2.38]) f.box(brass, [x, h + 0.012, z + s * dz], 2 * w, 0.023, 0.082)
    for (const i of [-1, 0, 1]) {
      const a = x + i * 10.8
      const p = (u, v, k = 0) => [a + u, bottom + v, Z + s * k]
      for (const q of [-1, 1]) {
        const path = [
          p(q * 0.35, -1.24),
          p(q * 2, -1.66, 0.08),
          p(q * 4.6, -0.6, 0.18),
          p(q * 5.4, 0.4, 0.06),
        ]
        f.arc(ivory, path, [0.36, 0.27, 0.15, 0.035], 15, 7)
        for (let j = 0; j < 5; j++) {
          const b = j * 0.23
          f.arc(
            j % 2 ? brass : enamel,
            [
              p(q * 0.56, -0.63, 0.02),
              p(q * 1.78, -0.59 - b, 0.23),
              p(q * (3.25 + j * 0.45), -0.01 - b, 0.32),
              p(q * (3.96 + j * 0.32), 0.54 - b * 0.79, 0.09),
            ],
            [0.18, 0.21, 0.17, 0.008],
            11,
            6,
          )
        }
        f.arc(
          brass,
          [p(q * 0.2, -2.62), p(q * 0.7, -1.61, 0.14), p(q * 0.78, -0.7, 0.1), p(q * 0.22, 0.43)],
          [0.025, 0.16, 0.12, 0.19],
          14,
          7,
        )
        f.arc(
          ivory,
          [p(q * 5.4, -0.01, -d), p(q * 5.4, -0.64, -d * 0.6), p(q * 5.4, -0.3, -0.48), p(q * 5.4, 0.02)],
          [0.16, 0.13, 0.11, 0.08],
          9,
          6,
        )
      }
      f.hoop(brass, p(0, -0.7, 0.24), 0.81, 0.1)
      f.rod(enamel, p(0, -0.7, -0.19), p(0, -0.7, 0.26), 0.8, 0.74, 20)
      f.hoop(blue, p(0, -0.7, 0.27), 0.51, 0.044)
      f.rod(blue, p(0, -1.11, 0.37), p(0, -0.54, 0.37), 0.02, 0.27, 6)
      f.rod(blue, p(0, -0.54, 0.37), p(0, -0.26, 0.37), 0.27, 0.02, 6)
      f.rod(blue, p(0, -1.44), p(0, -2.49), 0.22, 0.004, 7)
    }
  }
  f.finish(0)
}
