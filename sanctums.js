import { Group } from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { sin, cos, PI, glow } from './art.js'

const bronze = 0xb06b36,
  gold = 0xffbc62,
  basalt = 0x211c30,
  sides = [-1, 1]
export const hues = ['#78bcff', '#77faff', '#39ff9e', '#ff53cb']

// Local +Z looks out the secret door. The structures leave the floor open.
export function sanctum(group, moving, x, z, index) {
  const root = new Group()
  root.position.set(x, 0, z)
  root.rotation.y = [1.57, 1.57, -1.57, 0][index]
  group.add(root)
  const f = forge(stone),
    power = forge(stone),
    hue = hues[index]
  const animate = []
  const center = (r, a, d) => [r * cos(a), r * sin(a), d]
  const layer = (builder, p, update) => {
    const m = builder.mesh()
    m.position.set(...p)
    root.add(m)
    if (update) animate.push((t, live) => update(m, t, live))
    return m
  }
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16,
      r = i % 4 ? 3.7 : 4.22
    f.rod(gold, [3.36 * cos(a), 0.05, 3.36 * sin(a)], [r * cos(a), 0.05, r * sin(a)], 0.064, 0.014, 5)
  }
  if (index === 0) {
    // Tesla coils, suspended insulators, forked discharges
    for (const s of sides) {
      const at = (y, u = 0) => [s * (7 + u), y, -4]
      f.rod(basalt, at(0), at(7), 1.46, 0.63, 14)
      for (let i = 0; i < 12; i++) {
        const y = 0.42 + i * 0.53
        f.rod(i < 3 ? bronze : 0x344c6c, at(y), at(y + 0.34), 1.79 - i * 0.049, 0.84, 18)
        f.hoop(i % 3 ? gold : hue, at(y), 1.74 - i * 0.049, 0.085, PI / 2)
      }
      f.oval(bronze, at(7), 1.25, 1, 1.25)
      for (let i = 0; i < 3; i++) f.hoop(i === 1 ? hue : gold, at(6.6 + i * 0.4), 1.34, 0.14, PI / 2)
      f.rod(gold, at(7.7), at(13, 0.8), 0.64, 0)
      for (const dir of sides)
        f.arc(
          bronze,
          [at(2.2), [s * 10, 3, -4 + dir * 2], [s * 9, 8, -4 + dir * 2], at(9.2)],
          [0.24, 0.32, 0.23, 0.09],
        )
      for (let phase = 0; phase < 3; phase++) {
        const a = forge(stone)
        let prev = at(7)
        for (let k = 1; k <= 16; k++) {
          const u = k / 16,
            w = sin(PI * u)
          const p = [
            s * (1 - u) * 7,
            7 + 2 * u + w * (sin(k * 4 + phase * 2) * 0.62 + phase - 0.8),
            -4 + u * 3,
          ]
          a.rod(k % 2 ? hue : '#dcffff', prev, p, 0.074, 0.04, 5)
          if (k % 4 === 2) a.rod(hue, p, [p[0] + s * 0.43, p[1] - 0.92, p[2]], 0.036, 0)
          prev = p
        }
        layer(a, [0, 0, 0], (m, t, live) => (m.visible = live && Math.floor(t * 12) % 3 === phase))
      }
      glow(root, hue, ...at(7, -1), 9, 0.81)
    }
    for (let i = 0; i < 6; i++)
      f.hoop(i === 4 ? hue : bronze, [0, 9 + i * 0.42, -1], 0.45 + i * 0.38, 0.13, PI / 2)
    power.oval(hue, [0, 9, -1], 0.55)
  } else if (index === 1) {
    for (const s of sides)
      for (let k = 0; k < 14; k++) {
        const h = 3 + 8 * (0.5 + 0.5 * cos(k * 8)),
          x = s * (4 + k * 0.63),
          d = -6 + sin(k * 13) * 2
        const foot = [x, 0, d],
          joint = [x + s * h * 0.2, h * 0.67, d],
          tip = [x + s * h * 0.32, h, d]
        f.rod(0x115493, foot, joint, 0.96, 0.72, 5)
        f.rod(k % 2 ? 0x78edff : 0x229dd1, joint, tip, 0.72, 0, 5)
        f.rod(hue, [x + 0.1, 0.1, d + 0.93], [joint[0], joint[1], d + 0.7], 0.047, 0.09, 5)
        f.rod(hue, [joint[0], joint[1], d + 0.7], tip, 0.09, 0, 5)
      }
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3,
        at = (r, b = 0, d = 0) => center(r, a + b, d)
      power.rod(0x42aeed, at(0), at(3.47), 0.23, 0.42, 5)
      power.rod(0xbdeeff, at(3.47), at(5), 0.42, 0, 5)
      power.rod(hue, at(0.2, 0, 0.32), at(4.96), 0.079, 0.024)
      for (const s of sides)
        for (let k = 0; k < 2; k++) {
          const p = at(1.34 + k),
            q = at(2.64 + k, 0.31 * s)
          power.rod(0x99deff, p, q, 0.3, 0, 5)
          power.rod(hue, [p[0], p[1], 0.21], q, 0.06, 0.02)
        }
    }
    f.hoop(bronze, [0, 10.6, -6.8], 5.22, 0.19)
    f.hoop(hue, [0, 10.6, -6.76], 5.42, 0.045)
  } else if (index === 2) {
    // Overlapping rows of enamel feathers sweep into the shield
    for (const s of sides)
      for (let k = 0; k < 10; k++) {
        const pt = (x, y, d) => [s * x, y, d]
        const path = [
          pt(0.4, 5.4, -5),
          pt(3, 5.3 + k * 0.49, -5),
          pt(6 + k * 0.32, 2.4 + k * 0.86, -4),
          pt(7.6 + k * 0.38, 1.45 + k * 1.35, -3),
        ]
        f.arc(k % 2 ? 0x10554e : 0x176f66, path, [0.2, 0.69, 0.65, 0], 16, 8)
        f.arc(
          gold,
          path.map(([x, y, d]) => [x, y - 0.3, d + 0.38]),
          [0.06, 0.22, 0.11, 0],
        )
        f.arc(
          hue,
          path.map(([x, y, d]) => [x, y, d + 0.65]),
          [0.06, 0.09, 0.07, 0],
        )
      }
    for (const s of sides) {
      const path = [
        [0, 10, -4],
        [s * 3.1, 8.6, -4],
        [s * 2.7, 5.3, -4],
        [0, 5.1, -4],
      ]
      f.arc(gold, path, [0.24, 0.27, 0.25, 0.12], 20)
      f.arc(
        hue,
        path.map(([x, y, d]) => [x * 0.9, y, d + 0.24]),
        [0.056, 0.11, 0.08, 0.04],
      )
      for (let i = 0; i < 2; i++) {
        const mote = forge(stone)
        mote.oval(hue, [0, 0, 0], 0.25)
        mote.rod(hue, [0, 0, 0], [s * 2, 0.68, 0], 0.14, 0)
        layer(mote, [0, 0, 0], (m, t, live) => {
          const u = (t * 0.82 + i * 0.5) % 1
          m.visible = live
          m.position.set(s * 8 * (1 - u), 7.5 + 3 * (1 - u) ** 2, -2.8)
        })
      }
    }
    power.oval(hue, [0, 7.6, -3.6], 0.58, 1.12, 0.51)
  } else {
    f.oval(basalt, [2.1, 7.6, -6.9], 2.65)
    for (let k = 0; k < 48; k++) {
      const a = (k * PI) / 24,
        r = k % 3 ? 4.1 : 6.25
      power.rod(
        k % 3 ? hue : gold,
        center(2.62, a, 0),
        center(r, a + 0.13, -0.41),
        k % 3 ? 0.114 : 0.27,
        0,
        5,
      )
    }
    for (let i = 0; i < 3; i++) {
      const orbit = forge(stone)
      orbit.hoop(i === 1 ? hue : gold, [0, 0, 0], 4.22, 0.084)
      orbit.oval('#ffbb55', [4.22, 0, 0], 0.33)
      layer(orbit, [2.1, 7.6, -6.9], (m, t) => m.rotation.set(1.19, (i * PI) / 3, t * 0.62 + i * 2))
    }
    power.hoop('#ffb049', [0, 0, 0], 2.68, 0.17)
  }
  layer(f, [0, 0, 0])
  const rotor = layer(power, index === 1 ? [0, 10.6, -6.4] : index === 3 ? [2.1, 7.6, -6.9] : [0, 0, 0])
  glow(
    rotor,
    hue,
    ...[
      [0, 9, 0],
      [0, 0, 1],
      [0, 7.6, -3],
      [0, 0, 2.8],
    ][index],
    13,
    0.68,
  )
  moving.push((t, g) => {
    root.visible = Math.abs(g.p.x - x) < 82 && Math.abs(g.p.z - z) < 82
    if (!root.visible) return
    const live = !(g.journey.secrets & (64 << index))
    rotor.visible = live
    if (index === 1 || index === 3) rotor.rotation.z = t * (index === 1 ? 0.18 : -0.31)
    for (const update of animate) update(t, live)
  })
}
