import { forge } from './forge.js'
import { stone } from './finish.js'
import { codex } from './atlas.js'
import { sin, cos, PI, glow } from './art.js'

const brass = 0xce8540,
  leaf = 0xffcb71,
  enamel = 0x155162,
  ebony = 0x19162a,
  ivory = 0xecc696,
  light = '#ffce61',
  jade = '#6ffce5'
export function scriptorium(group, batch, moving) {
  for (const [x, z, axis] of [
    [-237, 94, 1],
    [-248, 94, 1],
    [-259, 94, 1],
    [-270, 94, 1],
    [-282, 87, 0],
    [-282, 70, 0],
    [-275, 60, 1],
    [-264, 60, 1],
  ]) {
    const f = batch(x, z)
    const p = (u, y, v = 0) => [x + (axis ? v : u), 14.5 + y, z + (axis ? u : v)]
    if (x <= -248 && axis && z === 94) {
      const side = z === 94 ? -1 : 1
      for (const v of [-0.32, 0.32]) {
        const end = Math.min(-251, x)
        f.arc(
          brass,
          [p(side * 4.4, 4, v), p(side * 5.7, 4.4, v), p(side * 7.7, 6.1, v), [end + v, 22.9, 84]],
          [0.12, 0.13, 0.15, 0.23],
        )
      }
    }
    for (const s of [-1, 1]) {
      const pt = (a, y, v) => p(s * a, y, v)
      for (const v of [-0.32, 0.32]) {
        f.rod(enamel, pt(4.4, -0.54, v), pt(4.4, 4.6, v), 0.23, 0.14, 10)
        for (const h of [0, 0.45, 3.8, 4.25]) f.rod(brass, pt(4.4, h, v), pt(4.4, h + 0.21, v), 0.29, 0.21)
        f.arc(
          brass,
          [pt(4.4, 4, v), pt(4.1, 5.6, v), pt(2.7, 7.3, v), pt(0, 8.35, v)],
          [0.24, 0.19, 0.12, 0.08],
          16,
          8,
        )
        f.arc(
          leaf,
          [pt(4.4, 3.7, v), pt(3.75, 4.9, v), pt(3.7, 6, v), pt(2.45, 6.6, v), pt(0, 8.35, v)],
          [0.067, 0.056, 0.084, 0.043, 0.1],
          18,
          6,
        )
      }
      f.rod(ebony, pt(4.4, 4, 0), pt(4.4, 7, 0), 0.32, 0.025)
      f.rod(light, pt(4.4, 0.74, 0), pt(4.4, 3.62, 0), 0.091)
      f.arc(enamel, [pt(4.4, 0.1), pt(3.97, -1.3), pt(2.8, -2.16), pt(0, -1.12)], [0.31, 0.27, 0.25, 0.13])
      f.arc(brass, [pt(4.4, -0.44), pt(4.14, -1.89), pt(2.2, -2.47), pt(0, -1.32)], [0.06, 0.12, 0.065, 0.13])
      for (const t of [-1, 1]) {
        f.rod(brass, pt(3.84, 0.01, 0), pt(3.84, 0.01, t * 4), 0.072)
        f.rod(light, pt(2.7, 0.06, 0), pt(3.5, 0.06, t * 0.8), 0.043)
      }
    }
    f.rod(brass, p(0, 8.3), p(0, 6.85), 0.045)
    for (const r of [0.69, 0.84]) f.hoop(brass, p(0, 6.29), r, 0.055, 0, axis ? PI / 2 : 0)
    f.rod(light, p(0, 5.65), p(0, 6.27), 0, 0.31, 8)
    f.rod(light, p(0, 6.27), p(0, 6.87), 0.31, 0, 8)
    f.hoop(brass, p(0, 6.27), 0.36, 0.055, PI / 2)
    for (const r of [1.01, 1.49, 1.72]) f.hoop(r < 1.6 ? brass : jade, p(0, 0.068), r, 0.036, PI / 2)
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6
      f.rod(
        i % 3 ? brass : leaf,
        p(0.45 * sin(a), 0.068, 0.45 * cos(a)),
        p(1.38 * sin(a), 0.068, 1.38 * cos(a)),
        0.12,
        0.012,
        5,
      )
    }
  }
  // Curved longitudinal ribs over the south aisle, falling clear of both turns.
  for (let x = -270; x < -237; x += 11) {
    const vault = batch(x, 94)
    for (const s of [-1, 1]) {
      const q = (u, h, d) => [x + u, 14.5 + h, 94 + s * d]
      vault.arc(
        enamel,
        [q(0, 4.5, 4.4), q(2.5, 6.5, 4.4), q(8.5, 6.5, 4.4), q(11, 4.5, 4.4)],
        [0.27, 0.23, 0.23, 0.27],
      )
      for (const h of [0, 0.28])
        vault.arc(
          brass,
          [q(0, 4.35 + h, 4.36), q(3, 6.24 + h, 4.36), q(8, 6.24 + h, 4.36), q(11, 4.35 + h, 4.36)],
          [0.08, 0.1, 0.1, 0.08],
        )
      for (const t of [-1, 1]) {
        const a = (u, h, d) => q(5.5 + t * u, h, d)
        vault.arc(
          brass,
          [a(5.5, 4.4, 4.4), a(4.7, 6.9, 3.54), a(2.7, 7.95, 1.77), a(0, 8.35, 0)],
          [0.13, 0.14, 0.08, 0.07],
        )
        for (const y of [0, 0.23])
          vault.arc(
            leaf,
            [a(5.5, 3.64 - y, 4.4), a(4, 4.88 - y, 4.4), a(2, 5.64 - y, 4.4), a(0, 6.26 - y, 4.4)],
            [0.04, 0.07, 0.07, 0.04],
          )
        vault.rod(brass, a(5.5, -0.51, 4), a(0, -0.96, 4), 0.15, 0.22)
        vault.rod(enamel, a(5.5, -0.84, 4), a(0, -1.48, 4), 0.14, 0.28)
      }
      for (let i = 0; i < 5; i++) {
        const u = i * 2.2 + 1.1
        vault.rod(brass, q(u, -0.19, 4), q(u, -1.76 + 0.15 * Math.abs(i - 2), 4), 0.063)
        vault.rod(jade, q(u, -1.4, 4), q(u, -2.05 + 0.19 * Math.abs(i - 2), 4), 0.099, 0)
      }
    }
    vault.rod(brass, [x, 22.85, 94], [x + 11, 22.85, 94], 0.14)
  }
  const f = forge(stone)
  for (const s of [-1, 1]) {
    const page = (x, y, z) => [x * s, y + x * 0.34, z]
    f.box(0x752126, page(0.608, -0.22, 0), 1.34, 0.13, 1.76, 0, 0, 0.33 * s)
    for (let i = 0; i < 5; i++)
      f.box(i % 2 ? leaf : ivory, page(0.59, -0.14 + 0.034 * i, 0), 1.24, 0.035, 1.63, 0, 0, 0.33 * s)
    for (const z of [-0.75, 0.75]) f.rod(brass, page(0.08, 0.02, z), page(1.12, 0.02, z), 0.02)
    for (const x of [0.09, 1.1]) f.rod(light, page(x, 0.026, -0.74), page(x, 0.026, 0.74), 0.012)
    for (const z of [-0.69, 0.69]) f.rod(light, page(0.1, 0.026, z), page(1.09, 0.026, z), 0.01)
    for (let i = 0; i < 12; i++) {
      const z = (i - 5.5) * 0.11
      f.rod(i % 4 ? ebony : light, page(0.17, 0.024, z), page(0.76 + 0.28 * cos(i * 7), 0.024, z), 0.016)
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 0.32
      f.rod(light, [s * 1.52 * cos(a), 1.52 * sin(a), 0], [s * 1.78 * cos(a), 1.78 * sin(a), 0], 0.07, 0)
    }
  }
  f.rod(brass, [0, -0.17, -0.88], [0, -0.17, 0.88], 0.113)
  f.hoop(brass, [0, 0, 0], 1.53, 0.042)
  const book = f.mesh()
  group.add(book)
  glow(book, 0xffad33, 0, 0.3, 0, 4, 0.65)
  const sheet = forge(stone)
  sheet.box(0xffebbe, [0.58, 0, 0], 1.16, 0.014, 1.58)
  for (let i = -5; i <= 5; i++)
    sheet.rod(0x803121, [0.16, 0.01, i * 0.12], [0.85 + 0.2 * sin(i), 0.01, i * 0.12], 0.013)
  const flip = sheet.mesh()
  book.add(flip)
  moving.push((t, g) => {
    book.visible = !g.journey.codex && Math.hypot(g.p.x - codex.x, g.p.z - codex.z) < 128
    if (!book.visible) return
    book.position.set(codex.x, codex.y + 0.19 * sin(2 * t), codex.z)
    book.rotation.set(0.63, Math.atan2(g.p.x - codex.x, g.p.z - codex.z), 0, 'YXZ')
    flip.rotation.z = 0.36 + (PI - 0.72) * (0.5 - 0.5 * cos(PI * Math.min(1, (t % 2.1) * 0.86)))
  })
}
