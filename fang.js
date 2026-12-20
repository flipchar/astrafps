import * as T from 'three'

// A continuous keratin sheath, fluted along the length. Use transported
// frames so the growth ridges follow the hook around its tightest turn.
export function fangHorn(side) {
  const curve = new T.CatmullRomCurve3(
    [
      [0.215, 0.731, 0.38],
      [0.408, 0.898, 0.436],
      [0.682, 1.012, 0.446],
      [0.892, 1.005, 0.467],
      [1.025, 0.883, 0.605],
      [1.037, 0.667, 0.749],
      [0.994, 0.575, 0.799],
    ].map(([x, y, z]) => new T.Vector3(x * side, y, z)),
  )
  const rows = 40,
    cols = 12
  const geo = new T.TubeGeometry(curve, rows, 1, cols, false)
  const pos = geo.attributes.position
  const paint = []
  const offset = new T.Vector3()
  for (let i = 0; i <= rows; i++) {
    const u = i / rows,
      center = curve.getPointAt(u)
    const ridge = Math.sin(2 * Math.PI * (u * 11 + u * u * 1.5))
    const taper = 0.193 * Math.pow(1 - u, 0.82) * (1 + 0.25 * Math.sin(u * Math.PI))
    for (let j = 0; j <= cols; j++) {
      const k = i * (cols + 1) + j,
        a = (2 * Math.PI * j) / cols
      const flute = Math.cos(4 * a + u * 2.7)
      const radius = 0.001 + taper * (1 + 0.033 * ridge + 0.048 * flute)
      offset.fromBufferAttribute(pos, k).sub(center).multiplyScalar(radius).add(center)
      pos.setXYZ(k, offset.x, offset.y, offset.z)
      const tone = 0.95 + 0.26 * ridge + 0.18 * flute
      const tip = T.MathUtils.smoothstep(u, 0.59, 1)
      paint.push(0.128 * tone + 0.38 * tip, 0.097 * tone + 0.19 * tip, 0.175 * tone + 0.052 * tip)
    }
  }
  geo.setAttribute('pigment', new T.Float32BufferAttribute(paint, 3))
  smoothSheath(geo)
  return geo
}
export function smoothSheath(geo) {
  const { tubularSegments: rows, radialSegments: cols } = geo.parameters
  const offset = new T.Vector3()
  geo.computeVertexNormals()
  // TubeGeometry duplicates the longitude seam. Average the two normals
  // after reshaping or the horn looks split under strong side lighting.
  const n = geo.attributes.normal,
    other = new T.Vector3()
  for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1),
      b = a + cols
    offset.fromBufferAttribute(n, a).add(other.fromBufferAttribute(n, b)).normalize()
    for (const k of [a, b]) n.setXYZ(k, offset.x, offset.y, offset.z)
  }
}
export function armFang({ add, rod, pose, finish }, side) {
  const horn = fangHorn(side)
  pose(side * 21)
  finish(0.29)
  add(horn, 0xffffff, [0, 0, 0])
  pose(0)
  const curve = horn.parameters.path
  finish(0.78)
  for (const [a, b, r] of [
    [0.126, 0.165, 0.203],
    [0.183, 0.201, 0.198],
  ]) {
    rod(0xe4a45f, curve.getPointAt(a).toArray(), curve.getPointAt(b).toArray(), r, r - 0.005, 14)
  }
  finish(0.32)
}
