import { BufferGeometry, Float32BufferAttribute, CatmullRomCurve3, Vector3 } from 'three'

// Sweep a bevelled cross section along the hook. Shared boundaries keep
// the luminous groove flush even where the blade curls back on itself.
export function sickle(add, side) {
  const rail = new CatmullRomCurve3(
    [
      [1.035, -0.412, 0.427],
      [1.298, -0.536, 0.796],
      [1.54, -0.22, 1.076],
      [1.46, 0.298, 1.248],
      [1.16, 0.71, 1.385],
    ].map((p) => new Vector3(...p)),
  )
  const section = [
    [-1, 0],
    [-0.79, 0.16],
    [-0.49, 0.31],
    [-0.21, 0.53],
    [-0.04, 0.55],
    [0.16, 0.51],
    [0.62, 0.36],
    [0.74, 0.34],
    [1, 0],
  ]
  const paints = [0xffedbb, '#4efbf3', 0x286174, 0x102838, '#44e3de', 0x25445c, 0xf9cb72, 0xb96929]
  const steps = 32
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps,
      t = rail.getTangentAt(u),
      m = rail.getPointAt(u)
    const across = new Vector3(t.y, -t.x, 0).normalize()
    const depth = new Vector3().crossVectors(across, t)
    const width = 0.001 + (0.176 + 0.104 * Math.sin(Math.PI * u)) * (1 - u ** 2.25)
    return (k, face) => {
      const [a, b] = section[k]
      const v = m
        .clone()
        .addScaledVector(across, width * a)
        .addScaledVector(depth, face * width * b)
      return [v.x * side, v.y, v.z]
    }
  })
  for (let k = 0; k < paints.length; k++) {
    const pos = [],
      idx = []
    for (const face of [-1, 1]) {
      for (let i = 0; i <= steps; i++) {
        const start = pos.length / 3
        pos.push(...frames[i](k, face), ...frames[i](k + 1, face))
        if (i === steps) continue
        const order = side * face > 0 ? [0, 1, 2, 2, 1, 3] : [0, 2, 1, 2, 3, 1]
        for (const n of order) idx.push(start + n)
      }
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(g, paints[k], [0, 0, 0])
  }
}
