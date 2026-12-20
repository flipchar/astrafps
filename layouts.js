export const layouts = [
  [
    [9, 6, 3, 3, 6],
    [9, -8, 3, 3, 6],
    [18.5, -1, 3, 2, 1.2],
  ],
  [
    [5, 10, 3, 4, 3],
    [14, 2, 4, 6, 7],
    [5, -10, 3, 4, 3],
    [10, -17, 6, 2, 1.4],
  ],
  [
    [7, 12, 3, 3, 8],
    [7, 0, 3, 3, 9],
    [7, -12, 3, 3, 8],
    [17, 5.5, 2, 5, 1.1],
    [17, -5.5, 2, 5, 1.1],
  ],
  [
    [10, 11, 4, 3, 1.3],
    [15, -7, 4, 4, 4],
    [5, -13, 3, 3, 6],
    [0, 1, 6, 6, 7],
  ],
  [
    [5, 6, 2, 9, 5],
    [13, 13, 4, 3, 2],
    [13, -6, 4, 3, 2],
    [7, -13, 4, 2, 1.45],
  ],
  [
    [13, 11, 3, 3, 8],
    [13, -11, 3, 3, 8],
    [17, 0, 4, 5, 1.3],
  ],
  [
    [10, 10, 2.7, 3, 3.8],
    [8, -6, 3, 4, 4.7],
  ],
  [
    [6, 6, 3, 3, 6],
    [12, -9, 3, 3, 7],
    [0, -3, 4, 3, 2],
  ],
  [
    [10, 13, 3, 3, 6],
    [10, -12, 3, 3, 5],
    [6, 0, 2, 4, 2],
  ],
]

export const COURT_SCALE = 1.55
// Preserve jump heights and raise the vaulted structure above the highest landing.
export const archHeight = (y, scale = COURT_SCALE) => y + Math.max(0, y - 6.7) * (scale - 1)
// Architectural coordinates stay local. The collision planes use world metres.
export function geometry(k, scale = COURT_SCALE) {
  let blocks = [],
    pads = []
  for (let [X, z, w, d, h] of layouts[k])
    for (let s of X === 0 ? [1] : [-1, 1]) blocks.push({ x: X * s, z, w: w * 0.5, d: d * 0.5, h })
  for (let s of [-1, 1]) for (let z of [-18, 18]) pads.push({ x: s * 18, z })
  const terrain = terraces(k)
  if(k===2){
    for(const s of [-1,1])for(const end of [-1,1])
      blocks.push({x:s*33,z:end*17,w:11,d:7,h:27,transept:true})
    blocks.push({x:30,z:0,w:1.9,d:3.2,h:9})
  }
  if (k === 1) {
    // The flywheel bearing divides the upper and lower mouths of the mill.
    for (const z of [-17,17]) blocks.push({x:29,z,w:7,d:7,h:19,mill:true})
    blocks.push({x:25,z:0,w:3,d:2.4,h:14,mill:true})
  }
  if (k === 0) {
    // Nave beyond the old north wall. Solid shoulders keep the elevated
    // return and the ground passage inside the same playable footprint.
    for (const side of [-1, 1])
      blocks.push({ x: side * 14.15, z: -29, w: 7.85, d: 5, h: 16, organWall: true })
    pads.push({ x: 0, z: -25.6 })
  }
  for (const block of blocks) {
    block.base = elevation(terrain, block.x, block.z)
    block.h = archHeight(block.h + block.base, scale)
  }
  for (const pad of pads) pad.y = elevation(terrain, pad.x, pad.z)
  const spans =
    k === 2 ? [-1, 1].map((s) => ({ x: s * 7.78, z: -6, w: 5.46, d: 1.72, bottom: 5.37, h: 5.86 })) : []
  if(k===2)spans.push({x:-26.7,z:-6,w:5.7,d:1.72,bottom:5.37,h:5.86,choir:true})
  if (k === 0) {
    const deck = (x, z, w, d, part) => spans.push({ x, z, w, d, h: 5.6, bottom: 5.06, organ: part })
    for (const side of [-1, 1]) {
      deck(side * 7.8, -18, 6, 2.1, 'wing')
      deck(side * 4, -24.55, 2.2, 4.45, 'aisle')
    }
    deck(0, -31.4, 6.2, 2.4, 'loft')
  }
  for (const a of [...blocks, ...pads, ...spans]) {
    a.x *= scale
    a.z *= scale
    if (a.w) {
      a.w *= scale
      a.d *= scale
    }
  }
  const expanded = terrain.map((t) =>
    makeTerrace([t.x * scale, t.z * scale, t.w * scale, t.d * scale, t.a * scale, t.b * scale, t.h]),
  )
  return { blocks, pads, terrain: expanded, spans, scale, west:(k===2?44:22)*scale, east:(k===2?44:k===1?36:22)*scale, north: (k === 0 ? 34 : 24) * scale }
}

// Each terrace is a truncated rectangular pyramid. The upper and lower
// rectangles drive both the render mesh and the five plane collision tests.
const routes = [
  [
    [-19, 0, 9, 16, 2.4, 8, 3.8],
    [19, 0, 9, 16, 2.4, 8, 3.8],
  ],
  [
    [-15, -7, 11, 11, 4, 4, 4.6],
    [15, 8, 11, 10, 4, 3, 4.6],
  ],
  [
    [-17, 0, 8, 17, 2, 9, 4.3],
    [17, 0, 8, 17, 2, 9, 4.3],
    [0, 0, 6, 9, 2, 3, 2.6],
    [-39,0,10,9,3,3,5.86],
    [39,0,9,9,3,3,3.2],
  ],
  [
    [-15, 4, 10, 12, 4, 5, 4.8],
    [15, -4, 10, 12, 4, 5, 4.8],
  ],
  [
    [0, -10, 11, 9, 4, 3, 3.9],
    [-18, 9, 8, 10, 2, 3, 4],
    [18, 9, 8, 10, 2, 3, 4],
  ],
  [
    [-20, 0, 10, 15, 3.5, 6, 4.3],
    [20, 0, 10, 15, 3.5, 6, 4.3],
  ],
  [
    [0, 2, 8, 11, 3.4, 3, 4.4],
    [-16, -9, 8, 12, 2.5, 4, 5.6],
    [16, -9, 8, 12, 2.5, 4, 5.6],
  ],
  [
    [-15, 8, 9, 13, 3, 4, 5.5],
    [15, 8, 9, 13, 3, 4, 5.5],
    [0, -14, 12, 10, 4, 2, 6],
  ],
  [
    [-17, 0, 9, 18, 3, 7, 6.3],
    [17, 0, 9, 18, 3, 7, 6.3],
    [0, -6, 7, 10, 2, 2, 3.6],
  ],
]
export function terraces(k) {
  return routes[k].map(makeTerrace)
}
export function makeTerrace([x, z, w, d, a, b, h]) {
  const sx = h / (w - a),
    sz = h / (d - b)
  return {
    x,
    z,
    w,
    d,
    a,
    b,
    h,
    sx,
    sz,
    planes: [
      [0, 0, h],
      [sx, 0, (w - x) * sx],
      [-sx, 0, (w + x) * sx],
      [0, sz, (d - z) * sz],
      [0, -sz, (d + z) * sz],
    ],
  }
}
export function elevation(terrain, x, z) {
  let floor = 0
  for (const t of terrain) {
    const dx = t.w - Math.abs(x - t.x),
      dz = t.d - Math.abs(z - t.z)
    if (dx > 0 && dz > 0) floor = Math.max(floor, Math.min(t.h, dx * t.sx, dz * t.sz))
  }
  return floor
}
export function terrainHit(terrain, o, d, limit = Infinity) {
  let result = d.y < 0 ? -o.y / d.y : Infinity
  // Finite segments only need the terraces under their swept footprint.
  // Keep the unbounded ray path for tools and independent reference checks.
  const bounded = Number.isFinite(limit) && o.y >= 0
  const endX = o.x + d.x * limit,
    endZ = o.z + d.z * limit
  const left = Math.min(o.x, endX) - 1e-7,
    right = Math.max(o.x, endX) + 1e-7
  const front = Math.min(o.z, endZ) - 1e-7,
    back = Math.max(o.z, endZ) + 1e-7
  const low = Math.min(o.y, o.y + d.y * limit) - 1e-7
  for (const t of terrain) {
    if (
      bounded &&
      (t.x + t.w < left || t.x - t.w > right || t.z + t.d < front || t.z - t.d > back || t.h < low)
    )
      continue
    const { planes } = t
    let near = 0,
      far = result
    for (const [a, b, c] of planes) {
      const offset = a * o.x + b * o.z + c - o.y,
        rate = d.y - a * d.x - b * d.z
      if (rate > 1e-8) far = Math.min(far, offset / rate)
      else if (rate < -1e-8) near = Math.max(near, offset / rate)
      else if (offset < 0) {
        far = -1
        break
      }
      if (near > far) break
    }
    if (near <= far) result = near
  }
  return result
}
