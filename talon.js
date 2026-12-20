import * as T from 'three'
import { smoothSheath } from './fang.js'

const { smoothstep } = T.MathUtils
// The same hand winds up, strikes and recovers before the other takes
// over. Vault attacks extend both arms to catch the landing.
export function swipePose(e, out) {
  if (e.dazed > 0 || e.frozen > 0) return out.set(0, 0, 0, 0)
  if (e.vault) return out.set(0, 0, smoothstep(e.vault.progress, 0, 0.4), 0)
  const strike = Math.max(0, e.strike || 0)
  const side = e.swipeSide || 1
  // Reach the camera on the contact tick. A stationary second swing uses
  // the remaining cooldown, while a running swing uses closing distance.
  const phase = strike ? 0.27 + (1 - strike) * 0.73 : 0.27 * (e.approach || 0)
  const release = smoothstep(phase, 0, 0.38)
  const weight = strike ? smoothstep(strike, 0, 0.81) : 1
  const lift = strike ? 1 : smoothstep(e.fangHeat || 0, 0.07, 0.98)
  return out.set(
    strike ? side : -side,
    lift * (1 - release),
    release * weight,
    smoothstep(phase, 0.08, 0.54) * weight,
  )
}

// Continuous nacre over a dark keratin root, with a sharpened inner edge.
// Keep TubeGeometry topology so the existing distant index can be reused.
export function talon(side, i) {
  const thumb = i === -2,
    k = i - 1
  const x = 1.006 + k * 0.128,
    y = -0.71 + Math.abs(k) * 0.047
  const pts = thumb
    ? [
        [0.809, -0.532, 0.628],
        [0.744, -0.588, 0.718],
        [0.744, -0.69, 0.794],
        [0.802, -0.756, 0.824],
      ]
    : [
        [x, y, 0.645],
        [x + 0.014 * k, y - 0.083, 0.743],
        [x + 0.012 * k, y - 0.209, 0.773],
        [x - 0.025 * k, y - 0.291, 0.719],
      ]
  const path = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x * side, y, z)))
  const mesh = new T.TubeGeometry(path, 10, 1, 6, false)
  const pos = mesh.attributes.position,
    paint = []
  const v = new T.Vector3()
  for (let row = 0; row <= 10; row++) {
    const u = row / 10,
      c = path.getPointAt(u)
    for (let j = 0; j <= 6; j++) {
      const index = row * 7 + j,
        keel = Math.cos((j * Math.PI) / 3)
      const r = 0.001 + 0.063 * (1 - u ** 1.6) * (1 + 0.12 * Math.cos(3 * u * Math.PI))
      v.fromBufferAttribute(pos, index).sub(c).multiplyScalar(r)
      v.x *= 0.68
      v.z *= 1 + 0.23 * keel
      v.add(c)
      pos.setXYZ(index, v.x, v.y, v.z)
      const shade = (0.75 + 0.24 * keel) * smoothstep(u, 0.13, 0.8)
      paint.push(0.15 + 0.84 * shade, 0.078 + 0.65 * shade, 0.136 + 0.38 * shade)
    }
  }
  mesh.setAttribute('pigment', new T.Float32BufferAttribute(paint, 3))
  smoothSheath(mesh)
  return mesh
}
export function rake(f, s, flesh) {
  const { arc, oval, rod, finish, pose, add, closeup } = f
  const pt = (x, y, z) => [x * s, y, z]
  finish(0.12)
  oval(flesh, pt(1.005, -0.46, 0.498), 0.185, 0.177, 0.14, -0.47)
  oval(flesh, pt(1.014, -0.34, 0.38), 0.127, 0.18, 0.127, -0.48)
  for (let i = 0; i < 3; i++) {
    const k = i - 1,
      x = 1.006 + k * 0.128,
      y = -0.71 + Math.abs(k) * 0.047
    arc(
      flesh,
      [pt(1 + k * 0.086, -0.469, 0.51), pt(x, -0.57, 0.607), pt(x, y, 0.645)],
      [0.085, 0.067, 0.051],
      6,
      6,
    )
    closeup(() => {
      oval(0x5c1525, pt(x, y + 0.005, 0.648), 0.066, 0.064, 0.073)
      arc(
        0x451728,
        [pt(1.028 + k * 0.059, -0.279, 0.455), pt(1.01 + k * 0.087, -0.45, 0.62), pt(x, -0.563, 0.67)],
        [0.008, 0.026, 0.008],
        7,
        5,
      )
    })
  }
  arc(
    flesh,
    [pt(0.942, -0.401, 0.49), pt(0.88, -0.43, 0.59), pt(0.809, -0.532, 0.628)],
    [0.083, 0.076, 0.059],
    7,
    6,
  )
  finish(0.44)
  pose(41 * s)
  for (const i of [-2, 0, 1, 2]) add(talon(s, i), 0xffffff, [0, 0, 0])
  pose(40 * s)
  // Overlapping armoured scales and the copper seam follow the extensor.
  closeup(() => {
    for (let i = 0; i < 3; i++) {
      const a = pt(1.027 + i * 0.05, -0.348, 0.458 - i * 0.031)
      const b = pt(1.13 + i * 0.057, -0.123, 0.352 - i * 0.05)
      const c = pt(1.1 + i * 0.11, 0.117 - i * 0.036, 0.23 - i * 0.076)
      arc(0x302339, [a, b, c], [0.046, 0.072, 0.002], 9, 7)
      arc(0xd89252, [a, [b[0] + s * 0.012, b[1], b[2] + 0.066], c], [0.009, 0.014, 0.002], 9, 5)
    }
    const cuff = (t) => pt(1.007 + 0.045 * t, -0.394 + 0.115 * t, 0.445 - 0.135 * t)
    rod(0x302339, cuff(0), cuff(1), 0.156, 0.183, 12)
    for (const t of [0, 0.71]) rod(0xd69554, cuff(t), cuff(t + 0.19), 0.17 + t * 0.032, 0.166 + t * 0.032, 12)
  })
}
