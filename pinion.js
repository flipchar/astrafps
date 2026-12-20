import { BufferGeometry, Float32BufferAttribute } from 'three'
const { cos, sin, PI } = Math
// Hollow-ground vanes. Sweep the leading and trailing bevels around
// the spindle, tapering the raised spine out at the hooked tip.
export function bladePoint(a, u, v, h = 0) {
  const r = 1.09 + 1.94 * u
  const tangent = (0.21 + 0.32 * sin(u * PI)) * (1 - u ** 4)
  const angle = a + 0.06 + 0.12 * u + 0.58 * u * u + (v * tangent) / r
  const crown = 0.18 + 0.24 * sin(u * PI) - 0.68 * u * u
  return [r * cos(angle), r * sin(angle), crown + h + 0.18 * v * (1 - u)]
}
export function pinion(f, a) {
  const ridges = [
    [-1, 0],
    [-0.83, 0.08],
    [-0.44, 0.115],
    [-0.28, 0.19],
    [0.24, 0.104],
    [0.79, 0.075],
    [1, 0],
    [0.6, -0.095],
    [-0.55, -0.098],
    [-1, 0],
  ]
  const n = 16,
    cols = ridges.length,
    pts = [],
    colors = [],
    faces = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    for (const [j, [v, h]] of ridges.entries()) {
      const depth = h * (1 - u * u)
      pts.push(...bladePoint(a, u, v, depth))
      const edge = j === 0 || j === 6 || j === 9
      const c = edge ? 0xffdda1 : j === 1 || j === 3 || j === 5 ? 0xba722c : j > 6 ? 0x15203a : 0x123551
      colors.push((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
      if (!i || !j) continue
      const k = i * cols + j
      faces.push(k - cols - 1, k - 1, k, k - cols - 1, k, k - cols)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
  geo.setAttribute('pigment', new Float32BufferAttribute(colors, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  f.add(geo, 0, [0, 0, 0])
  geo.dispose()
  const path = (v, h) =>
    [0.06, 0.22, 0.52, 0.76, 0.95].map((t) => bladePoint(a, t, v, h * (1 - t * t) + 0.014))
  f.arc('#63f4ff', path(-0.61, 0.12), [0.019, 0.063, 0.059, 0.04, 0.004], 14, 5)
  f.arc(0xffcc79, path(0.95, 0.037), [0.022, 0.044, 0.043, 0.031, 0.004], 14, 5)
  f.closeup(() => {
    for (let j = 0; j < 7; j++) {
      const t = 0.14 + j * 0.088
      const p = (u, v, h) => bladePoint(a, u, v, h * (1 - u * u) + 0.014)
      f.arc(
        j % 2 ? 0xa35e2b : 0xebac5a,
        [p(t, -0.21, 0.19), p(t + 0.042, 0.21, 0.128), p(t + 0.105, 0.8, 0.083)],
        [0.018, 0.024, 0.004],
        5,
        4,
      )
    }
  })
}
