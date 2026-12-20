import { forge } from './forge.js'
import { skin, stone } from './finish.js'
import { sin, cos, PI, glow } from './art.js'
const rust = 0xc44426,
  enamel = 0x5b215e,
  shell = 0xff9958,
  tip = 0xffefb7,
  bronze = 0xad5443,
  black = 0x211336
const gold = '#ffad16',
  core = '#fff377',
  pulse = '#ff3599'
export function nautilus() {
  const f = forge(skin)
  f.finish(0.38)
  f.oval(black, [0, -0.27, 0.09], 1, 0.62, 1.08)
  f.oval(rust, [0, -0.04, 0.34], 0.96, 0.6, 1)
  f.oval(enamel, [0, 0.36, -0.43], 1.11, 1.02, 1.07)
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z]
    // Paired whorls expand toward the forward lip.
    const spiral = (t) => {
      const a = t * 3.86 * PI - 1.6,
        r = 0.076 + 0.891 * t
      return p(1.16 - 0.58 * t ** 3, 0.36 + r * sin(a), -0.43 + r * cos(a))
    }
    f.arc(
      shell,
      Array.from({ length: 51 }, (_, i) => spiral(i / 50)),
      [0.051, 0.15, 0.265, 0.37],
      64,
      10,
      0.065,
    )
    for (let i = 0; i < 20; i++) {
      const t = 0.28 + 0.035 * i
      const a = spiral(t),
        b = spiral(t + 0.012)
      f.rod(i % 3 ? rust : tip, a, b, 0.059 + 0.36 * t, 0.056 + 0.36 * t, 9)
      if (i > 10) {
        const q = spiral(t)
        f.rod(tip, q, p(1.56, q[1] * 1.3, q[2] * 1.17), 0.16, 0.006)
      }
    }
    f.oval(pulse, p(1.23, 0.36, -0.43), 0.12, 0.15, 0.15)
    for (let i = -1; i <= 1; i++) {
      f.pose((i === 0 ? 13 : 14) * s)
      const z = i * 0.69
      const knee = p(1.37 - 0.14 * i * i, -0.41, z * 1.6)
      f.rod(black, p(0.42, -0.49, z), knee, 0.154, 0.14)
      f.oval(bronze, knee, 0.193)
      f.arc(
        enamel,
        [knee, p(1.63, -0.69, z * 1.82), p(1.73, -1.13, z * 1.98), p(1.58, -1.4, z * 2)],
        [0.134, 0.161, 0.102, 0.008],
        11,
        7,
      )
      f.rod(rust, knee, p(1.67, -0.92, z * 1.91), 0.22, 0.098)
      f.rod(gold, knee, p(1.78, -0.84, z * 1.92), 0.073, 0.022)
    }
    f.pose(0)
    f.arc(rust, [p(0.2, -0.18, 0.88), p(0.54, 0.18, 1.01), p(0.58, 0.42, 1.12)], [0.19, 0.13, 0.083], 8)
    f.oval(black, p(0.57, 0.4, 1.15), 0.215, 0.24, 0.21)
    f.oval(core, p(0.57, 0.4, 1.27), 0.178, 0.102, 0.154, 0, 0, s * 0.34)
    f.oval(black, p(0.57, 0.4, 1.413), 0.031, 0.083, 0.02)
    f.arc(
      enamel,
      [p(0.03, 0.25, 1.34), p(0.35, 0.39, 1.39), p(0.72, 0.58, 1.31), p(1.11, 0.8, 1.02)],
      [0.081, 0.105, 0.128, 0.004],
      14,
      8,
    )
    f.arc(
      shell,
      [p(0.12, 0.34, 1.39), p(0.52, 0.57, 1.36), p(0.84, 0.72, 1.28), p(1.09, 0.98, 1.17)],
      [0.054, 0.097, 0.083, 0.004],
      13,
      7,
    )
    f.arc(
      bronze,
      [p(0.09, -0.2, 1.39), p(0.35, 0.03, 1.32), p(0.64, 0.13, 1.19), p(0.85, 0.39, 1.03)],
      [0.18, 0.167, 0.11, 0.006],
      14,
      8,
    )
    f.arc(gold, [p(0.036, 0.16, 1.36), p(0.27, 0.21, 1.38), p(0.42, 0.27, 1.35)], [0.01, 0.021, 0.005], 8, 5)
    for (let i = 0; i < 3; i++) {
      const x = 0.29 + i * 0.119
      f.arc(
        i === 0 ? tip : rust,
        [p(x, -0.11, 1.29), p(x + 0.08, -0.28, 1.43), p(x - 0.075, -0.53 + i * 0.06, 1.56)],
        [0.085, 0.067, 0.002],
        9,
        6,
      )
    }
    f.arc(tip, [p(0.07, -0.18, 1.27), p(0.28, -0.35, 1.36), p(0.14, -0.61, 1.42)], [0.112, 0.1, 0.008], 9)
    f.pose(48 * s)
    f.rod(black, p(0.73, -0.37, 0.68), p(1.25, -0.2, 1.32), 0.153, 0.22)
    f.oval(rust, p(1.23, -0.13, 1.42), 0.43, 0.44, 0.49)
    for (const a of [-1, 1]) {
      f.arc(
        a > 0 ? shell : bronze,
        [
          p(1.28, -0.1, 1.47),
          p(1.22, -0.1 + 0.33 * a, 1.78),
          p(1, -0.07 + 0.26 * a, 2.13),
          p(0.76, -0.07 + 0.09 * a, 2.33),
        ],
        [0.302, 0.237, 0.141, 0.007],
        13,
        8,
      )
      for (let j = 0; j < 3; j++)
        f.rod(
          tip,
          p(1.22 - 0.071 * j, -0.1 + 0.267 * a, 1.72 + 0.14 * j),
          p(1.18 - 0.08 * j, -0.1 + 0.05 * a, 1.74 + 0.14 * j),
          0.075,
          0,
          6,
        )
    }
    f.pose(0)
  }
  const body = f.mesh()
  const gun = forge(skin)
  gun.finish(0.84)
  gun.rod(black, [0, 0, 0], [0, 0, 1.44], 0.48, 0.354, 16)
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      x = sin(a),
      y = cos(a)
    gun.rod(bronze, [x * 0.48, y * 0.48, 0.12], [x * 0.414, y * 0.414, 1.37], 0.081, 0.065, 6)
    gun.rod(gold, [x * 0.42, y * 0.42, 1.23], [x * 0.58, y * 0.58, 1.69], 0.083, 0)
  }
  for (const z of [0.16, 0.35, 1.06, 1.31, 1.45]) gun.hoop(z === 1.31 ? pulse : tip, [0, 0, z], 0.46, 0.073)
  gun.oval(black, [0, 0, 1.46], 0.398, 0.398, 0.076)
  gun.hoop(gold, [0, 0, 1.52], 0.304, 0.034)
  gun.oval(core, [0, 0, 1.54], 0.163, 0.163, 0.043)
  const barrel = gun.mesh()
  barrel.position.set(0, 0.82, -0.36)
  barrel.userData.mortar = true
  glow(barrel, 0xff8622, 0, 0, 1.5, 2, 0.81)
  body.add(barrel)
  return body
}
export function windMortar(m, e, pose) {
  const barrel = m.children[0]
  barrel.userData.enemy = e
  barrel.onBeforeRender = pose
  barrel.rotation.x = -0.49 - 0.55 * e.tell - 0.57 * e.strike
  barrel.scale.z = 1 - 0.32 * e.strike
  barrel.children[0].scale.setScalar(1 + e.tell * 2.7)
  m.position.y -= 0.29 * e.tell
}
export function grenade() {
  const f = forge(stone)
  f.oval(core, [0, 0, 0], 0.375)
  for (const a of [0, PI / 3, (2 * PI) / 3]) f.hoop(rust, [0, 0, 0], 0.4, 0.077, 0, a, 0, 16)
  const m = f.mesh()
  glow(m, 0xff7733, 0, 0, 0, 3.8, 0.85)
  return m
}
