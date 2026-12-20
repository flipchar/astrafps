import { forge } from './forge.js'
import { stone } from './finish.js'
import { PI, cos, sin } from './art.js'
import { tokens, gateHeight } from './atlas.js'
const brass = 0xb97838,
  black = 0x141526,
  edge = 0xedbd72,
  metal = 0x465063,
  petrol = 0x20515a
const sides = [-1, 1]
function grille(r) {
  const f = forge(stone)
  f.finish(0.71)
  f.box(black, [0, gateHeight / 2, 0], 2 * r, gateHeight, 1.15)
  for (const s of sides) {
    const pt = (x, y, z) => [x, y, s * z]
    // The upper grille moves with the sealed door. Its twelve narrow
    // lancets ring a dark central sun visible from elevated approaches.
    const size = Math.min(4.5, r * 0.73)
    const sun = (a, d, z = 0.79) => pt(sin(a) * size * d, 22 + cos(a) * size * d, z)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      f.arc(
        brass,
        [sun(a, 0.24), sun(a - 0.19, 0.52), sun(a, 0.98), sun(a + 0.19, 0.52), sun(a, 0.24)],
        [0.08, 0.12, 0.064, 0.12, 0.08],
        12,
        5,
      )
      f.rod(petrol, sun(a, 0.32), sun(a, 0.86), size * 0.077, 0.025, 6)
      f.rod(edge, sun(a, 0.42, 0.89), sun(a, 0.78, 0.89), 0.06, 0.02, 6)
    }
    for (const rad of [0.23, 1, 1.08]) f.hoop(rad === 1 ? edge : brass, pt(0, 22, 0.86), size * rad, 0.102)
    f.hoop('#ff8c43', pt(0, 22, 0.89), size * 0.18, 0.052)
    for (const q of sides) {
      for (let x = size * 1.14; x < r; x += 1.2) {
        f.rod(metal, pt(q * x, 16, 0.55), pt(q * x, gateHeight, 0.55), 0.28, 0.19, 7)
        const h = 21 + 5 * (x / r)
        f.rod(brass, pt(q * x, 16, 0.79), pt(q * x, h, 0.79), 0.12, 0.032, 5)
      }
      f.arc(
        brass,
        [pt(q * r, 16, 0.87), pt(q * 0.77 * r, 17, 0.87), pt(q * size * 0.85, 20, 0.87), pt(0, 27.7, 0.87)],
        [0.22, 0.16, 0.12, 0.07],
        16,
        6,
      )
    }
    for (const h of [16.4, 27.5, 27.93]) f.rod(brass, pt(-r, h, 0.63), pt(r, h, 0.63), 0.14)
    for (let i = -r + 1; i < r; i += 2) {
      f.rod(metal, pt(i, 0, 0.54), pt(i, 16, 0.54), 0.38, 0.26, 8)
      for (const y of [1, 9.95, 14.7]) {
        f.rod(brass, pt(i, y, 0.72), pt(i, y, 0.99), 0.22, 0.19, 8)
        f.rod(black, pt(i, y, 0.99), pt(i, y, 1.04), 0.11, 0.1, 6)
      }
      const h = 12 + 2.2 * cos((i * PI) / r)
      f.rod(brass, pt(i, 10.48, 0.76), pt(i, h, 0.76), 0.14, 0.085)
      f.rod(edge, pt(i, h, 0.76), pt(i, h + 0.56, 0.76), 0.19, 0, 5)
    }
    for (const h of [0.21, 1, 9.95, 14.7, 15.92]) f.rod(petrol, pt(-r, h, 0.58), pt(r, h, 0.58), 0.24)
    for (const y of [1.32, 9.61, 14.36]) f.rod(brass, pt(-r, y, 0.79), pt(r, y, 0.79), 0.053)
    for (const q of sides) {
      const p = (u, y) => pt(q * (r - u), y, 0.89)
      for (let i = 0; i < 3; i++) {
        const n = 0.28 * i
        f.arc(
          i === 1 ? edge : brass,
          [p(0.64 + n, 1), p(0.83 + n, 5), p(2.16 + n, 7.61), p(5.89 + n, 9.77)],
          [0.19, 0.1, 0.13, 0.048],
          13,
          6,
        )
      }
      for (let i = 0; i < 2; i++) {
        const x = r - 1 - i * 2
        f.rod(metal, pt(q * x, 1.4, 0.74), pt(q * x, 6.8 - i * 2.7, 0.74), 0.35, 0.034)
      }
    }
  }
  return f.mesh()
}
function badge(bit, done) {
  const f = forge(stone)
  f.finish(0.82)
  const c = done ? '#80ffb0' : tokens[Math.log2(bit)][3]
  f.rod(black, [0, 0, -1.16], [0, 0, 1.16], 2.96, 2.96, 32)
  for (const s of sides) {
    const p = (x, y, z = 1.28) => [s * x, y, s * z]
    const line = (x, y, u, v, r = 0.15) => f.rod(c, p(x, y), p(u, v), r, r, 10)
    const ring = (r, w, t) => f.hoop(t, p(0, 0, 1.18), r, w, 0, 0, 0, 40)
    ring(2.88, 0.18, brass)
    ring(2.54, 0.07, edge)
    ring(2.16, 0.06, c)
    for (let i = 0; i < 24; i++) {
      const a = (PI * i) / 12
      const pt = (r) => p(r * sin(a), r * cos(a), 1.21)
      f.rod(i % 3 ? brass : c, pt(2.59), pt(i % 3 ? 2.75 : 3.26), 0.108, 0.061, 6)
    }
    if (done) {
      line(-1.22, 0.14, -0.3, -0.88, 0.22)
      line(-0.3, -0.88, 1.29, 1, 0.22)
    } else if (bit === 1 || bit === 4) {
      ring(1.33, 0.142, c)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        line(0, 0, 1.77 * sin(a), 1.77 * cos(a), 0.085)
      }
      f.rod(edge, p(0, 0), p(0, 0, 1.55), 0.39, 0.31)
    } else if (bit === 2 || bit === 8) {
      f.hoop(c, p(0, 0.84), 0.73, 0.168)
      line(0, 0.12, 0, -1.52)
      for (const y of [-0.88, -1.42]) line(0, y, 0.63, y, 0.136)
    } else if (bit <= 32) {
      for (const q of sides) {
        f.rod(c, p(0, 0), p(0, 1.72 * q), 0.79, 0, 6)
        f.rod(edge, p(q * 0.98, -0.25), p(q * 1.38, 0.91), 0.13, 0, 6)
      }
    } else {
      for (const q of sides) {
        line(0, 1.58, q * 1.19, 0)
        line(0, -1.58, q * 1.19, 0)
      }
      f.rod(c, p(0, 0), p(0, 0, 1.45), 0.4, 0.3, 8)
    }
  }
  return f.mesh()
}
export function portcullises(group, doors, moving, vault) {
  const library = new Map()
  function copy(key, create) {
    if (!library.has(key)) library.set(key, create())
    return library.get(key).clone()
  }
  for (const b of doors) {
    const r = Math.max(b.w, b.d)
    const m = copy('gate' + r, () => grille(r))
    m.position.set(b.x, 0, b.z)
    m.rotation.y = b.axis ? PI / 2 : 0
    group.add(m)
    const bits = b.mask === 10 ? [2, 8] : b.mask === 48 ? [16, 32] : [b.mask]
    const locks = bits.map((bit, i) => {
      const seal = copy(bit, () => badge(bit, false))
      seal.position.set(bits.length === 1 ? 0 : (i ? 1 : -1) * 3.58, 5.48, 0)
      m.add(seal)
      const check = bits.length === 2 ? copy('check', () => badge(bit, true)) : null
      if (check) {
        check.position.copy(seal.position)
        m.add(check)
      }
      return { bit, seal, check }
    })
    if (b.doubleDeck) {
      const upper = copy(b.mask, () => badge(b.mask, false))
      upper.position.y = 22.56
      m.add(upper)
    }
    vault(b.x, b.z, b.doubleDeck ? 22 : 10, r, b.axis)
    moving.push((t, g) => {
      m.visible = b.h > 0 && Math.hypot(g.p.x - b.x, g.p.z - b.z) < 155 + r
      if (!m.visible) return
      // Drop the rigid grille into a floor slot. Keep the seal round as it turns.
      const lift = 1 - b.h / gateHeight
      m.position.y = b.h - gateHeight
      for (const { bit, seal, check } of locks) {
        seal.rotation.z = lift * PI * 0.62
        if (check) check.rotation.z = seal.rotation.z
        const got = !!(g.journey.mask & bit)
        seal.visible = !got || !check
        if (check) check.visible = got
      }
    })
  }
}
