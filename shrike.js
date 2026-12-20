import * as T from 'three'
import { forge } from './forge.js'
import { skin, stone } from './finish.js'
import { glow, PI, sin, cos } from './art.js'
const plum = 0x451444,
  blue = 0x27255e,
  coral = 0xce266c,
  brass = 0xff9941,
  pearl = 0xffefc6
const fire = '#ff1271',
  lime = '#edff60',
  hot = '#ffb230'
const sides = [-1, 1]

// A rose-coloured hunting bird. Each fan hinges at the shoulder and
// sweeps aft independently of the body when the beak commits.
export function shrike() {
  const f = forge(skin)
  f.finish(0.45)
  f.oval(plum, [0, 0, -0.16], 0.66, 0.62, 1.14)
  f.oval(blue, [0, 0.24, 0.55], 0.53, 0.55, 0.69)
  f.oval(fire, [0, -0.21, 0.56], 0.36, 0.41, 0.42)
  f.arc(
    brass,
    [
      [0, 0.32, 1],
      [0, 0.24, 1.5],
      [0, 0.02, 2.1],
      [0, -0.29, 2.34],
    ],
    [0.32, 0.19, 0.09, 0.005],
    16,
    8,
  )
  f.rod(hot, [0, 0.04, 1.1], [0, -0.13, 2.15], 0.16, 0.007)
  for (let i = -2; i <= 2; i++) {
    const k = i * 0.21
    f.arc(
      i % 2 ? coral : brass,
      [
        [k, 0.51, 0.49],
        [k * 1.1, 0.91, 0.23],
        [k * 1.68, 1.08, -0.24],
        [k * 2.35, 1.24 - Math.abs(k), -0.93],
      ],
      [0.13, 0.14, 0.12, 0.005],
      12,
      6,
    )
  }
  for (const s of sides) {
    const a = (x, y, z) => [x * s, y, z]
    f.arc(
      blue,
      [a(0.08, 0.14, 0.98), a(0.46, 0.19, 0.96), a(0.59, 0.24, 0.57), a(0.74, 0.52, 0.06)],
      [0.18, 0.27, 0.25, 0.04],
    )
    f.oval(lime, a(0.37, 0.23, 1.124), 0.22, 0.13, 0.09, 0, s * 0.3, s * 0.31)
    f.oval(plum, a(0.365, 0.23, 1.212), 0.036, 0.11, 0.031)
    f.arc(
      pearl,
      [a(0.05, 0.25, 1.18), a(0.39, 0.42, 1.13), a(0.65, 0.63, 0.77), a(0.97, 1, 0.28)],
      [0.05, 0.14, 0.087, 0.003],
    )
    for (let i = 0; i < 4; i++) {
      const y = 0.22 - i * 0.17
      f.arc(
        i % 2 ? coral : brass,
        [a(0.6, y, 0.38), a(0.57, y - 0.1, 0.72), a(0.4, y - 0.22, 0.92), a(0.09, y - 0.38, 0.84)],
        [0.16, 0.14, 0.089, 0.009],
        10,
        6,
      )
    }
    for (let k = 0; k < 3; k++) {
      const x = 0.25 + k * 0.11
      f.arc(
        k === 1 ? fire : coral,
        [
          a(x, 0.09, -0.65),
          a(x * 1.16, 0.02, -1.23),
          a(x * 1.97, -0.33, -2),
          a(x * 2.67, k * 0.27 - 0.72, -3.3 + k * 0.64),
        ],
        [0.11, 0.16, 0.09, 0.002],
      )
      f.arc(
        brass,
        [a(0.36, -0.4, -0.14), a(x, -0.81, 0.06), a(x * 1.2, -0.91, 0.54), a(x * 1.1, -0.66, 0.81)],
        [0.11, 0.082, 0.052, 0.003],
        11,
        6,
      )
    }
  }
  const bird = f.mesh()
  for (const s of sides)
    for (const rear of [false, true]) {
      const w = forge(skin)
      w.finish(0.68)
      const tip = rear ? 2.16 : 3.58
      const pt = (x, y, z) => [s * x, y, z]
      const root = pt(0, 0, 0)
      w.arc(
        brass,
        [root, pt(0.59, 0.4, 0.36), pt(1.38, 0.66, 0.42), pt(tip, 1.22, 0.18)],
        [0.25, 0.25, 0.128, 0.004],
        14,
      )
      for (let i = 0; i < 9; i++) {
        const t = i / 8
        const x = tip * (1 - 0.54 * t),
          y = 1.42 - 2.15 * t,
          z = 0.12 - 2.27 * t
        const base = pt(0.54 - 0.36 * t, 0.32 - 0.38 * t, 0.18 - 0.5 * t)
        const blade = (dy) => [
          base,
          pt(0.45 * x, y * 0.29 + 0.27 + dy, z * 0.29),
          pt(x * 0.82, y * 0.72 + dy, z * 0.75),
          pt(x, y, z),
        ]
        w.arc([coral, plum, blue][i % 3], blade(0), [0.11, 0.23, 0.176, 0.004], 10, 7)
        w.arc(i % 3 === 0 ? pearl : fire, blade(0.114), [0.04, 0.061, 0.071, 0.003], 10, 5)
        w.arc(
          i % 2 ? fire : '#5dffdd',
          [
            pt(x * 0.62, y * 0.58 + 0.13, z * 0.6 + 0.19),
            pt(x * 0.86, y * 0.81 + 0.02, z * 0.8 + 0.17),
            pt(x * 1.04, y * 1.09, z),
          ],
          [0.018, 0.077, 0.003],
          7,
          5,
        )
        if (i % 2 === 0) w.oval(hot, pt(x * 0.82, y * 0.72 + 0.157, z * 0.75 + 0.071), 0.094, 0.06, 0.092)
      }
      const wing = w.mesh()
      wing.userData.fan = { s, rear }
      wing.position.set(s * 0.48, rear ? -0.09 : 0.19, rear ? -0.67 : 0)
      bird.add(wing)
    }
  const warning = forge(stone)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4,
      p = (r, d) => [r * cos(a + d), r * sin(a + d), 0]
    warning.arc(fire, [p(1, -0.25), p(1, 0), p(1, 0.25)], [0.009, 0.044, 0.009], 8, 5)
    warning.rod(lime, p(1.08, 0), p(0.85, 0), 0.059, 0)
  }
  const sight = warning.mesh()
  sight.userData.sight = true
  bird.add(sight)
  glow(bird, 0xff2077, 0, -0.2, 0.96, 2.15, 0.85)
  return bird
}

const focus = new T.Vector3()
export function poseShrike(m, e, pose, p) {
  const diving = e.swoop?.launched
  const folding = diving ? 0.84 : e.dazed > 0 ? 0.5 : 0
  const beat = e.age * 13
  m.lookAt(e.swoop ? focus.copy(e.m).add(e.swoop.dir) : p)
  m.rotateZ(0.09 * sin(e.age * 4))
  if (e.dazed > 0) m.rotateX(0.84)
  for (const child of m.children) {
    if (child.userData.sight) {
      child.visible = !!e.swoop && !diving
      child.rotation.z = e.age * 2
      child.position.z = 2.31
      child.scale.setScalar(2.4 - 1.56 * e.tell)
    }
    if (!child.userData.fan) continue
    child.userData.enemy = e
    child.onBeforeRender = pose
    const { s, rear } = child.userData.fan
    const phase = beat + (rear ? 1.14 : 0)
    const spread = (rear ? -0.81 : 0.18) + sin(phase) * 0.39 * (1 - e.tell) + e.tell * (rear ? -0.16 : 0.43)
    child.rotation.set(
      -0.21 * cos(phase) * (1 - folding),
      s * (folding * 1.31 + (rear ? 0.19 : 0.03)),
      s * (spread * (1 - folding) - 0.23 * folding),
      'YXZ',
    )
  }
}
