import * as T from 'three'
import { smoothSheath } from './fang.js'
const tau = Math.PI * 2
export function ramHorn({ pose, add, rod, finish }, s) {
  const path = new T.CatmullRomCurve3(
    [
      [0.34, 0.476, 1.019],
      [0.68, 0.413, 1.117],
      [1.017, 0.151, 1.316],
      [1.207, 0.128, 1.618],
      [1.141, 0.406, 1.862],
      [0.872, 0.81, 1.958],
    ].map(([x, y, z]) => new T.Vector3(x * s, y, z)),
  )
  const rows = 56,
    cols = 14
  const geo = new T.TubeGeometry(path, rows, 1, cols, false)
  const p = geo.attributes.position,
    v = new T.Vector3(),
    paint = []
  const radius = (u) => 0.002 + 0.252 * (1 - u) ** 0.86 * (1 + 0.43 * Math.sin(Math.PI * u))
  for (let i = 0; i <= rows; i++) {
    const u = i / rows,
      center = path.getPointAt(u)
    for (let k = 0; k <= cols; k++) {
      const a = (k * tau) / cols
      const ridge = Math.sin(tau * (u * 16 + 1.6 * u * u) + 0.68 * Math.cos(a * 2))
      const groove = Math.cos(a * 5 + u * 5)
      const r = radius(u) * (1 + 0.046 * ridge + 0.044 * groove)
      const idx = i * (cols + 1) + k
      v.fromBufferAttribute(p, idx).sub(center).multiplyScalar(r).add(center)
      p.setXYZ(idx, v.x, v.y, v.z)
      const light = 0.78 + 0.21 * ridge + 0.12 * groove
      const tip = T.MathUtils.smoothstep(u, 0.35, 0.98)
      paint.push(light * (0.47 + 0.52 * tip), light * (0.26 + 0.54 * tip), light * (0.19 + 0.38 * tip))
    }
  }
  geo.setAttribute('pigment', new T.Float32BufferAttribute(paint, 3))
  smoothSheath(geo)
  finish(0.28)
  pose(s * 25)
  add(geo, 0xffffff, [0, 0, 0])
  // Each collar has its own joint number so the charge can race along
  // the curve without a separate material or a draw call per ring.
  for (let i = 0; i < 5; i++) {
    const u = 0.18 + i * 0.149
    const pt = (t) => path.getPointAt(t).toArray()
    pose(s * (26 + i))
    finish(0.81)
    rod(0x301c28, pt(u - 0.035), pt(u + 0.035), radius(u - 0.035) * 1.12, radius(u + 0.035) * 1.12, 14)
    for (const offset of [-0.027, 0.027]) {
      const a = u + offset
      rod(0xe4aa56, pt(a - 0.006), pt(a + 0.006), radius(a) * 1.18, radius(a) * 1.17, 14)
    }
    rod('#ff6611', pt(u - 0.014), pt(u + 0.014), radius(u - 0.014) * 1.15, radius(u + 0.014) * 1.15, 14)
  }
  pose(15)
  finish(0)
}
