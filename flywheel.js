import { forge } from './forge.js'
import { stone } from './finish.js'
import { pistonSteps } from './atlas.js'
const { cos, sin, PI } = Math
const dark = 0x241e30,
  iron = 0x453747,
  brass = 0xc2763f,
  gold = 0xf6be71,
  hot = '#ff6938',
  light = '#fff69b'
const sides = [-1, 1]
export function flywheel(group, map, batch, moving) {
  const f = batch(150, -96)
  const axis = (y) => [150, y, -96]
  f.finish(0.72)
  f.rod(dark, axis(0), axis(16), 4, 3.98, 16)
  for (const y of [12.75, 15.6]) {
    f.rod(brass, axis(y - 0.16), axis(y + 0.18), 4.21, 4.22, 16)
    f.rod(hot, axis(y + 0.18), axis(y + 0.25), 4.05, 4.05, 16)
  }
  f.rod(iron, axis(16), axis(18.65), 2.6, 3.8, 16)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      p = (r, y) => [150 + r * cos(a), y, -96 + r * sin(a)]
    f.rod(gold, p(4, 13), p(4, 15.4), 0.15, 0.1, 6)
    f.rod(dark, p(3.42, 16), p(3.42, 18.65), 0.37, 0.52)
    f.rod(hot, p(3.81, 16), p(3.88, 18.65), 0.071)
  }
  for (const { x, z, w, d, h, bottom, side } of map.spans.filter((b) => b.flywheel && !b.emberline)) {
    f.box(dark, [x, (bottom + h) / 2, z], w * 2, h - bottom, d * 2)
    for (let i = -5; i <= 5; i++)
      f.box(i % 2 ? dark : iron, [x + (i * w * 2) / 11, h, z], (w * 2) / 11 - 0.023, 0.065, d * 2)
    for (const s of sides) {
      const y = h - 0.35
      const rim = (u, v, t = 0) => [x + s * (w + t), h + v, z + u]
      for (const depth of [-0.73, -0.1]) f.rod(brass, rim(-d, depth), rim(d, depth), 0.117)
      for (let i = -4; i <= 4; i++) {
        f.rod(gold, rim(i, -0.61), rim(i, -0.18), 0.081, 0.115, 6)
        f.rod(i % 2 ? hot : light, rim(i - 0.28, -0.43), rim(i + 0.28, -0.43), 0.055)
      }
      for (const dir of sides) {
        for (let j = 0; j < 3; j++) {
          const edge = (u, v) => rim(dir * u, v, 0.06)
          const k = j * 0.31
          f.arc(
            j === 0 ? gold : brass,
            [edge(0.17, -1.2 - k), edge(1.6, -1.47 + k * 0.49), edge(2.74, -1.1 + k * 0.34), edge(4, -0.48)],
            [0.06, 0.17, 0.13, 0.025],
            14,
            6,
          )
        }
      }
      f.hoop(brass, rim(0, -0.89, 0.12), 0.76, 0.126, 0, PI / 2)
      f.hoop(hot, rim(0, -0.89, 0.13), 0.58, 0.08, 0, PI / 2)
      for (const u of [-0.32, 0.32]) f.rod(light, rim(u, -1, 0.19), rim(0, -0.65, 0.19), 0.08)
      for (const a of [-0.32, 0.19]) f.rod(brass, [x - w, y + a, z + d * s], [x + w, y + a, z + d * s], 0.123)
      f.rod(hot, [x - w, y, z + d * s], [x + w, y, z + d * s], 0.057)
      for (const q of sides) {
        const X = x + q * (w - 0.61),
          Z = z + d * s
        f.rod(brass, [X, h - 0.8, Z], [X, h + 0.33, Z], 0.27, 0.18)
        if (side) {
          const end = 150 + 15 * side
          f.rod(iron, [X, h + 0.22, Z], [end + q * 4.2, 25, z + 15.35 * s], 0.135)
          f.rod(gold, [X, h, Z], [end + q * 4.2, 25, z + 15.35 * s], 0.064)
        }
        f.arc(
          brass,
          [
            [X, h - 0.3, Z],
            [X - q * 1.14, h - 1.42, Z],
            [x + q * 2, h - 1.7, Z],
            [x, h - 0.6, Z],
          ],
          [0.17, 0.23, 0.13, 0.06],
          14,
        )
        for (let j = 0; j < 3; j++) {
          const u = x + q * (w - 1.65 + j * 0.56)
          f.rod(
            j === 2 ? light : brass,
            [u, h + 0.067, z + s * 2.7],
            [u + q * 0.5, h + 0.067, z + s * 1.42],
            0.031,
            0.109,
            6,
          )
        }
      }
    }
    for (const r of [2.4, 2.72, 3.06]) f.hoop(r === 2.72 ? hot : brass, [x, h + 0.07, z], r, 0.061, PI / 2)
    if (!side) {
      const dial = forge(stone)
      dial.finish(0.85)
      for (const r of [0.64, 1.76, 2.1]) dial.hoop(r === 1.76 ? hot : brass, [0, 0, 0], r, 0.065, PI / 2)
      for (let i = 0; i < 24; i++) {
        const a = (i * PI) / 12
        const polar = (r, t = 0) => [r * cos(a + t), 0, r * sin(a + t)]
        dial.rod(gold, polar(1.99), polar(2.28), 0.125, 0.089, 5)
        if (i % 3 === 0)
          dial.arc(
            brass,
            [polar(0.64), polar(1.15, 0.22), polar(1.54, 0.18), polar(1.75)],
            [0.085, 0.18, 0.12, 0.045],
            10,
            6,
          )
      }
      const rotor = dial.mesh()
      group.add(rotor)
      rotor.position.set(x, h + 0.086, z)
      moving.push((t, g) => {
        rotor.visible = Math.abs(g.p.x - x) < 74 && Math.abs(g.p.z - z) < 74
        rotor.rotation.y = t * 0.66
      })
      continue
    }
    const cache = forge(stone)
    cache.finish(0.8)
    for (const s of sides) {
      const at = (y) => [s * 0.29, y, 0]
      cache.rod(dark, at(-0.63), at(0.44), 0.211, 0.195, 12)
      cache.rod(gold, at(0.44), at(0.74), 0.19, 0.128, 12)
      cache.rod(hot, at(0.74), at(0.96), 0.131, 0.008, 12)
      for (const y of [-0.51, -0.22, 0.31]) cache.rod(light, at(y), at(y + 0.08), 0.222, 0.222, 12)
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * PI) / 3
        cache.rod(brass, at(-0.11), [s * 0.29 + 0.34 * cos(a), -0.72, 0.34 * sin(a)], 0.133, 0.008, 5)
      }
    }
    cache.hoop(gold, [0, 0, 0], 1.29, 0.061)
    cache.hoop(light, [0, 0, 0], 1.18, 0.024)
    const m = cache.mesh()
    group.add(m)
    moving.push((t, g) => {
      m.visible =
        !(g.journey.flywheels & (side < 0 ? 1 : 2)) && Math.abs(g.p.x - x) < 90 && Math.abs(g.p.z - z) < 90
      m.position.set(x, h + 1.6 + 0.16 * sin(3 * t), z)
      m.rotation.y = PI / 2 + 0.63 * sin(t * 2)
    })
  }
  for (const { x, z, y, side } of pistonSteps) {
    const at = (u, v, w) => [x - u * side, y + v, z + w]
    f.rod(dark, at(0, 0.01, 0), at(0, 0.13, 0), 1.85, 1.76, 32)
    for (const r of [1.32, 1.56, 1.74]) f.hoop(r === 1.56 ? hot : gold, at(0, 0.14, 0), r, 0.072, PI / 2)
    for (const s of sides) {
      for (let i = 0; i < 3; i++)
        f.rod(light, at(-1 + i * 0.54, 0.167, 0.86 * s), at(-0.36 + i * 0.54, 0.167, 0), 0.044, 0.089)
    }
    // The double row of embers sketches the initial, nearly vertical part of the jump.
    const jets = forge(stone)
    for (let j = 0; j < 9; j++)
      for (const s of sides) {
        const t = j * 0.044
        jets.oval(
          j % 3 ? hot : light,
          [-side * t * 6, 22 * t - 14 * t * t, s * (1.64 + 0.35 * t)],
          0.076,
          0.155,
          0.076,
        )
      }
    const trail = jets.mesh()
    group.add(trail)
    // At eye height the launch plate is directly under the player's feet.
    // Repeat its glyph on the piston and raise the arrows when in range.
    const arrows = forge(stone)
    const face = (u, v) => [150 + side * (4.24 + u), v, z]
    f.rod(dark, face(-0.5, 14.4), face(0.04, 14.4), 1.39, 1.31, 24)
    for (const r of [1.32, 1.13]) f.hoop(r > 1.2 ? gold : brass, face(0.05, 14.4), r, 0.083, 0, PI / 2)
    for (const s of sides) {
      for (const h of [-0.35, 0.2]) {
        arrows.rod(light, [0, h, 0.64 * s], [0, h + 0.41, 0], 0.065, 0.104)
        f.rod(brass, [150 + side * 4.29, 14.4 + h, z + 0.64 * s], face(0.05, 14.81 + h), 0.073, 0.115)
      }
      for (let i = 0; i < 4; i++) {
        const u = 0.47 + i * 0.32
        f.arc(
          i % 2 ? gold : brass,
          [
            [150 + side * 4.12, 14.4 + u, z + s * 0.85],
            [150 + side * 3.93, 14.19 + u, z + s * 1.72],
            [150 + side * 3.16, 14.4 + u, z + s * 2.7],
          ],
          [0.071, 0.19, 0.015],
          10,
          6,
        )
      }
    }
    const cue = arrows.mesh()
    group.add(cue)
    moving.push((t, g) => {
      cue.visible = g.ground && Math.abs(g.p.y - y - 1.65) < 0.08 && Math.hypot(g.p.x - x, g.p.z - z) < 1.76
      cue.position.set(150 + side * 4.41, 14.4 + 0.12 * sin(t * 9), z)
      trail.visible = Math.abs(g.p.x - x) < 70 && Math.abs(g.p.z - z) < 70
      const age = g.journey.pistonSide === side ? g.time - g.journey.pistonAt : 2
      trail.position.set(x, y + 0.28 + ((t * 2) % 1) * 0.52, z)
      trail.scale.setScalar(1 + Math.max(0, 1 - age * 2) * 0.22)
    })
  }
}
