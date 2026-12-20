// Cinder Gate's return gallery. Local horizontal coordinates are expanded
// by the court scale after batching, as are the matching collision slabs.
export function organLoft(f, spans) {
  const { rod, box, bevel, arc, hoop, finish } = f
  const iron = 0x251d31,
    basalt = 0x594453,
    brass = 0xb56d34,
    gilt = 0xf6b957
  const ember = '#ff5714',
    ivory = '#ffda82'
  finish(0.35)
  box(iron, [0, -0.31, -30], 12.6, 0.56, 8.2)
  for (let i = 0; i < 8; i++)
    for (let j = -3; j <= 3; j++)
      bevel((i + j) % 2 ? basalt : 0x493849, [j * 1.8, -0.095, -26.5 - i], 1.79, 0.19, 1, 0.032)
  for (const s of [-1, 1]) {
    box(iron, [s * 7.2, 7.8, -29], 1.8, 16, 10)
    for (let i = 0; i < 5; i++) {
      const z = -25 - i * 2
      for (let y = 0; y < 8; y++)
        bevel(y % 2 ? basalt : 0x42343e, [s * 6.66, y * 2 + 1, z], 0.7, 1.98, 1.976, 0.057)
      for (const y of [0.2, 4.7, 5.9, 11]) box(brass, [s * 6.35, y, z], 0.22, 0.19, 2)
      const p = (u, y) => [s * (6.32 - u), y, z]
      rod(brass, p(0, 5.85), p(0, 14 + i * 0.55), 0.26, 0.19, 10)
      rod(ember, p(0.25, 6.41), p(0.18, 13.8 + i * 0.55), 0.047, 0.015, 6)
    }
    // Paired ribs rise clear of the pad trajectory.
    for (const z of [-25, -29, -33]) {
      for (const [color, d, r] of [
        [brass, 0, 0.24],
        [gilt, 0.21, 0.048],
        [ember, -0.21, 0.04],
      ]) {
        const p = (u, y) => [s * u, y, z + d]
        arc(color, [p(6.25, 8.6), p(6.1, 13.7), p(3.9, 15.4), p(0, 17.4)], [r, r * 1.5, r * 0.72, r], 20, 7)
      }
    }
    for (const x of [1.73, 5.68]) {
      rod(brass, [s * x, 0.012, -26], [s * x, 0.012, -34], 0.052, 0.052, 6)
    }
  }
  // A fan of flared organ pipes projects above the rear parapet.
  finish(0.76)
  for (let i = -12; i <= 12; i++) {
    const h = 10 + 8 * Math.pow(Math.cos(i * 0.38), 2) + 3 * (1 - Math.abs(i) / 12)
    const p = (y, d = 0) => [i * 0.51, y, -34.47 + d]
    rod(brass, p(0), p(h), 0.234, 0.207, 12)
    rod(iron, p(h - 0.13), p(h + 0.2), 0.23, 0.31, 12)
    for (const y of [1.1, 4.7, 6.04, h - 0.69, h + 0.2]) rod(gilt, p(y), p(y + 0.12), 0.29, 0.29, 12)
    rod(ember, p(6.35, 0.228), p(h - 0.74, 0.2), 0.045, 0.017, 5)
    rod(i % 2 ? ember : ivory, p(1.34, 0.23), p(4.44, 0.22), 0.044, 0.013, 6)
  }
  for (const b of spans) {
    const { x, z, w, d, h, bottom } = b
    finish(0.38)
    box(iron, [x, (bottom + h) / 2 - 0.026, z], 2 * w, h - bottom - 0.052, 2 * d)
    const along = b.organ === 'aisle',
      length = along ? d : w,
      width = along ? w : d
    const p = (u, y, v) => (along ? [x + v, y, z + u] : [x + u, y, z + v])
    const n = Math.ceil(length * 2)
    for (let i = 0; i < n; i++) {
      const u = length * ((2 * i + 1) / n - 1)
      bevel(
        i % 2 ? basalt : 0x473745,
        p(u, h - 0.065, 0),
        along ? 2 * width - 0.14 : (2 * length) / n - 0.01,
        0.13,
        along ? (2 * length) / n - 0.01 : 2 * width - 0.14,
        0.035,
      )
    }
    finish(0.72)
    for (const s of [-1, 1]) {
      const rim = (u, y) => p(u, y, s * width)
      for (const [color, y, r] of [
        [brass, bottom, 0.094],
        [ember, h - 0.26, 0.063],
        [gilt, h - 0.05, 0.069],
      ])
        rod(color, rim(-length, y), rim(length, y), r, r, 7)
      for (let i = 0; i < n; i++) {
        const a = length * ((i * 2) / n - 1),
          c = a + (2 * length) / n
        arc(
          brass,
          [rim(a, bottom), rim((a + c) / 2, bottom - 0.38), rim(c, bottom)],
          [0.065, 0.044, 0.065],
          6,
          5,
        )
      }
      rod(brass, p(-length, h, s * (width - 0.32)), p(length, h, s * (width - 0.32)), 0.036, 0.036, 5)
    }
    if (b.organ === 'wing') {
      const s = Math.sign(x)
      for (const end of [-1, 1]) {
        for (const y of [bottom + 0.07, h - 0.07])
          rod(gilt, p(length * end, y, -width), p(length * end, y, width), 0.08, 0.08, 7)
        for (const side of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const a = end * (length - 0.3 - i * 0.48)
            rod(
              end === s ? '#48fffb' : ivory,
              p(a, h + 0.02, 0),
              p(a - 0.43 * end, h + 0.02, side * 1.15),
              0.049,
              0.021,
              6,
            )
          }
      }
      for (const side of [-1, 1]) {
        const X = s * 11.54,
          Z = z + side * width
        for (let i = 0; i < 26; i++)
          hoop(i % 4 ? brass : gilt, [X, h + i * 0.38, Z], 0.218, 0.047, 0, ((i % 2) * Math.PI) / 2, 0, 9)
      }
    }
  }
}
