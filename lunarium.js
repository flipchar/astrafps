import { forge } from './forge.js'
import { stone } from './finish.js'
import { glow } from './art.js'
import { moonDials } from './atlas.js'
const { cos, sin, PI } = Math
const teal = 0x12536b,
  brass = 0xb87535,
  rim = 0xffce88,
  ink = 0x181a32,
  light = '#78ddff',
  amber = '#ffb74d'

// The dial faces are normal to the running line. Their lowest teeth pass
// beneath the planks but above the jump envelope on the flooded ramp.
export function lunarium(group, batch, moving) {
  const f = batch(-260, 105),
    sides = [-1, 1]
  f.finish(0.72)
  const dial = forge(stone, true)
  dial.finish(0.8)
  const polar = (a, r, x = 0) => [x, r * cos(a), r * sin(a)]
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24
    const major = i % 6 === 0
    dial.rod(
      major ? rim : brass,
      polar(a, 5.51),
      polar(a, major ? 6.48 : 5.88),
      major ? 0.137 : 0.071,
      major ? 0.052 : 0.036,
      6,
    )
    if (major) {
      dial.oval(amber, polar(a, 6.37), 0.117, 0.102, 0.102)
      for (const s of sides) dial.rod(brass, polar(a, 6.38), polar(a + s * 0.087, 5.62), 0.041)
    }
  }
  dial.hoop(rim, [0, 0, 0], 5.59, 0.091, 0, PI / 2)
  const wheel = dial.mesh()
  for (const i of [-1, 0, 1]) {
    const x = moonDials[1 - i],
      y = 17.25
    const p = (u, v, w = 0) => [x + w, y + v, 105 + u]
    const rot = i ? wheel.clone() : wheel
    rot.position.set(x, y, 105)
    group.add(rot)
    moving.push((t, g) => {
      rot.visible = rot.position.distanceToSquared(g.p) < 118 ** 2
      if (rot.visible) rot.rotation.x = (i ? 1 : -1) * t * 0.19 + (i * PI) / 6
    })
    f.hoop(teal, p(0, 0), 5.24, 0.297, 0, PI / 2, 0, 64)
    for (const s of sides) {
      f.hoop(brass, p(0, 0, s * 0.26), 5.19, 0.111, 0, PI / 2)
      f.hoop(light, p(0, 0, s * 0.28), 5.038, 0.042, 0, PI / 2)
      const hub = p(5.24 * s, 0)
      f.rod(ink, p(4.62 * s, 0), p(6.23 * s, 0), 0.81, 0.59, 12)
      f.hoop(rim, hub, 0.77, 0.1)
      f.rod(brass, p(6.22 * s, 0), p(7.23 * s, 0), 0.59, 0.026)
      f.arc(
        teal,
        [p(s * 3.48, -3.41), p(s * 5.7, -2.36), p(s * 6.4, 0), p(s * 6.2, 3.8)],
        [0.48, 0.29, 0.22, 0.02],
      )
      f.rod(brass, p(s * 6.37, 0.07), p(s * 6.37, 4.76), 0.2, 0.009)
      f.rod(amber, p(6.34 * s, 0.84), p(6.34 * s, 3.16), 0.067)
      for (const q of sides) {
        const pt = (a, h) => p(s * 4.12, h, q * a)
        f.arc(teal, [pt(0, -2.76), pt(2, -0.12), pt(4, 1.51), pt(7.97, 2.1)], [0.34, 0.234, 0.14, 0.088])
        f.arc(brass, [pt(0, -2.76), pt(2.4, -1.69), pt(4, 1.28), pt(7.97, 2.1)], [0.18, 0.13, 0.084, 0.064])
        f.arc(brass, [pt(0, -3.16), pt(3, -4.56), pt(6, -4.32), pt(7.97, -3.52)], [0.21, 0.13, 0.069, 0.11])
      }
    }
    for (const q of sides) {
      for (const s of sides) {
        const P = (u, v) => p(u * s, v, q * 0.38)
        f.arc(
          rim,
          [P(1.34, 4.86), P(0.96, 4.12), P(1.08, 3.45), P(0.7, 2.96), P(0, 2.72)],
          [0.014, 0.1, 0.211, 0.165, 0.087],
        )
        f.rod(brass, P(0, 2.77), P(0, 2.17), 0.132, 0.003)
      }
    }
    const orb = forge(stone)
    orb.oval(light, [0, 0, 0], 0.46, 0.57, 0.57)
    const pearl = orb.mesh()
    pearl.position.set(...p(0, 3.79))
    group.add(pearl)
    glow(pearl, light, 0, 0, 0, 4, 0.46)
    const wave = forge(stone)
    wave.hoop(light, [0, 0, 0], 5.02, 0.087, 0, PI / 2)
    const ring = wave.mesh()
    ring.position.set(x, y, 105)
    group.add(ring)
    moving.push((t, g) => {
      const age = g.time - g.journey.dials[1 - i]
      pearl.visible = rot.visible && age >= 6
      ring.visible = rot.visible && age >= 0 && age < 0.37
      if (ring.visible) ring.scale.setScalar(1 + age * 2.7)
    })
    for (const s of sides) f.hoop(s > 0 ? rim : light, [x, 14.57, 105], s > 0 ? 2.45 : 2.17, 0.064, PI / 2)
    for (let k = 0; k < 8; k++) {
      const a = (PI * k) / 4
      f.rod(
        brass,
        [x + 0.71 * cos(a), 14.58, 105 + 0.71 * sin(a)],
        [x + 2.32 * cos(a), 14.58, 105 + 2.32 * sin(a)],
        0.074,
        0.015,
      )
    }
    f.hoop(amber, [x, 14.58, 105], 0.68, 0.06, PI / 2)
  }
  for (const s of sides) {
    for (const q of sides) {
      const x = -260 + q * 24,
        z = 105 + s * 4.12
      const pt = (a, h) => [x + q * a, h, z]
      f.arc(teal, [pt(0, 19.36), pt(1, 19.05), pt(1.43, 17), pt(0.43, 14.2)], [0.18, 0.27, 0.11, 0.31])
      f.arc(
        brass,
        [pt(0, 19.62), pt(1.42, 19.24), pt(1.65, 17.1), pt(0.73, 14.16)],
        [0.126, 0.11, 0.088, 0.147],
      )
      f.rod(brass, pt(0.92, 18.9), pt(0.92, 21.32), 0.253, 0.01)
      f.rod(amber, pt(1, 15.46), pt(1, 18.43), 0.075)
    }
    for (const h of [0, 0.28])
      f.rod(h ? brass : rim, [-284, 19.35 + h, 105 + 4.12 * s], [-236, 19.35 + h, 105 + 4.12 * s], 0.078)
    for (let i = -1; i <= 1; i++) {
      const x = -260 + 16 * i,
        z = 105 + 4.21 * s
      f.arc(
        teal,
        [
          [x - 8, 13.7, z],
          [x - 3, 12.42, z],
          [x, 11.67, z],
          [x + 3, 12.42, z],
          [x + 8, 13.7, z],
        ],
        [0.17, 0.27, 0.39, 0.27, 0.17],
        16,
        8,
      )
      f.rod(brass, [x, 12.37, z], [x, 10.38, z], 0.41, 0.016)
      f.oval(light, [x, 11.55, z + s * 0.24], 0.19, 0.33, 0.16)
    }
  }
  f.finish(0)
}
