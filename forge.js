import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const V = (...args) => new T.Vector3(...args)
const up = V(0, 1, 0)
const unit = new T.SphereGeometry(1, 14, 10)
const shapes = {}
// Reuse the full-resolution vertices, normals and UV seams. A second index
// range joins alternate rows of distant curved surfaces without new meshes.
function coarseSurface(out, g, start) {
  const p = g.parameters
  let rows,
    cols,
    reverse = false
  if (g.type === 'LatheGeometry' && Number.isInteger(p.segments)) {
    // Keep every change of slope along the profile, including the lip
    // and inner wall. Only reduce the number of angular divisions.
    const stride = p.points.length,
      n = Math.max(8, Math.ceil(p.segments / 2))
    if (n >= p.segments) return false
    for (let i = 0; i < n; i++) {
      const lo = start + stride * Math.round((i * p.segments) / n)
      const hi = start + stride * Math.round(((i + 1) * p.segments) / n)
      for (let j = 0; j < stride - 1; j++) {
        const a = lo + j,
          b = hi + j
        out.push(a, b, a + 1, b + 1, a + 1, b)
      }
    }
    return true
  }
  if (g.isBufferGeometry && g.type === 'TubeGeometry') {
    rows = p.tubularSegments
    cols = p.radialSegments
  } else if (g.type === 'TorusGeometry') {
    rows = p.radialSegments
    cols = p.tubularSegments
    reverse = true
  } else if (g.type === 'SphereGeometry') {
    rows = p.heightSegments
    cols = p.widthSegments
  } else if (g.type === 'CylinderGeometry' && p.heightSegments === 1) {
    const n = p.radialSegments
    const segments = Math.max(4, Math.ceil(n / 2))
    if (n <= segments) return false
    const top = 2 * (n + 1)
    const bottom = top + (p.radiusTop > 0 ? 2 * n + 1 : 0)
    for (let i = 0; i < segments; i++) {
      const a = start + Math.round((i * n) / segments),
        b = start + Math.round(((i + 1) * n) / segments)
      if (p.radiusTop > 0) out.push(a, a + n + 1, b, a + top + n, b + top + n, start + top)
      if (p.radiusBottom > 0)
        out.push(a + n + 1, b + n + 1, b, b + bottom + n, a + bottom + n, start + bottom)
    }
    return true
  } else return false
  const nr = Math.max(3, Math.ceil(rows / 2)),
    nc = Math.max(4, Math.ceil(cols / 2))
  for (let i = 0; i < nr; i++) {
    const r = start + Math.round((i * rows) / nr) * (cols + 1),
      s = start + Math.round(((i + 1) * rows) / nr) * (cols + 1)
    for (let j = 0; j < nc; j++) {
      const a = Math.round((j * cols) / nc),
        b = Math.round(((j + 1) * cols) / nc)
      if (reverse) out.push(r + a, r + b, s + a, r + b, s + b, s + a)
      else out.push(r + a, s + a, r + b, s + a, s + b, r + b)
    }
  }
  return true
}
export function selectDetail(renderer, geometry, distance, actor = false) {
  const count = geometry.userData.nearCount
  if (!count) return
  const reflection = renderer.getRenderTarget()?.width <= 560
  const far = distance > (actor ? (reflection ? 6 : 20) : reflection ? 12 : 44)
  geometry.setDrawRange(far ? count : 0, far ? geometry.index.count - count : count)
}
export function forge(mat, withLod = !!mat.defines?.BEAST) {
  const coarse = withLod ? [] : null
  let detailOnly = false
  let pos = [],
    norm = [],
    ids = [],
    pigment = [],
    tags = [],
    limbs = [],
    joint = 0,
    metal = 0
  const rotation = new T.Quaternion(),
    m = new T.Matrix4(),
    normal = new T.Matrix3(),
    temp = V()
  function add(g, c, p, scale = [1, 1, 1], rot = null) {
    let start = pos.length / 3,
      lit = typeof c === 'string'
    if (lit) c = parseInt(c.slice(1), 16)
    let r = (c >> 16) / 255,
      b = (c & 255) / 255,
      green = ((c >> 8) & 255) / 255
    if (Array.isArray(rot)) rotation.setFromEuler(new T.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0, 'YXZ'))
    else if (rot) rotation.copy(rot)
    else rotation.identity()
    m.compose(V(...p), rotation, V(...scale))
    normal.getNormalMatrix(m)
    const a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      temp.fromBufferAttribute(a.position, i).applyMatrix4(m)
      if (!isFinite(temp.x + temp.y + temp.z))
        throw Error('invalid ' + JSON.stringify([p, scale, rot, g.type]))
      pos.push(temp.x, temp.y, temp.z)
      temp.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
      norm.push(temp.x, temp.y, temp.z)
      if (a.pigment) pigment.push(a.pigment.getX(i), a.pigment.getY(i), a.pigment.getZ(i))
      else pigment.push(r, green, b)
      tags.push(lit ? 2 : metal)
      limbs.push(joint)
    }
    const offset = ids.length
    if (g.index) {
      for (let i of g.index.array) ids.push(start + i)
    } else for (let i = 0; i < a.position.count; i++) ids.push(start + i)
    if (coarse && !detailOnly && !coarseSurface(coarse, g, start)) {
      for (let i = offset; i < ids.length; i++) coarse.push(ids[i])
    }
  }
  function rod(c, a, b, r, t = r, n = 8) {
    if (!r && t) return rod(c, b, a, t, 0, n)
    let v = V(...b).sub(V(...a)),
      l = v.length(),
      key = n + '_' + (t / r).toFixed(3)
    if (!l) return
    add(
      (shapes[key] ??= new T.CylinderGeometry(t / r, 1, 1, n)),
      c,
      V(...a)
        .lerp(V(...b), 0.5)
        .toArray(),
      [r, l, r],
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  function oval(c, p, w, h = w, d = w, ...rot) {
    add(unit, c, p, [w, h, d], rot)
  }
  function box(c, p, w, h, d, ...rot) {
    add((shapes.box ??= new T.BoxGeometry()), c, p, [w, h, d], rot)
  }
  function bevel(c, p, w, h, d, r, ...rot) {
    add(new RoundedBoxGeometry(w, h, d, 1, r), c, p, [1, 1, 1], rot)
  }
  function hoop(c, p, r, t, rx = 0, ry = 0, rz = 0, n = 48) {
    let key = 'r' + n + '_' + (t / r).toFixed(4)
    add((shapes[key] ??= new T.TorusGeometry(1, t / r, 6, n)), c, p, [r, r, r], [rx, ry, rz])
  }
  function arc(c, points, widths, steps = 12, sides = 8, ridge = 0) {
    let curve = new T.CatmullRomCurve3(points.map((p) => V(...p)))
    let g = new T.TubeGeometry(curve, steps, 1, sides, false),
      a = g.attributes.position
    for (let j = 0; j <= steps; j++) {
      let t = j / steps,
        center = curve.getPointAt(t),
        k = t * (widths.length - 1),
        i = Math.min(widths.length - 2, Math.floor(k))
      let rad = T.MathUtils.lerp(widths[i], widths[i + 1], k - i) * (1 + ridge * (j % 2))
      for (let l = j * (sides + 1); l < (j + 1) * (sides + 1); l++) {
        temp.fromBufferAttribute(a, l).sub(center).multiplyScalar(rad).add(center)
        a.setXYZ(l, temp.x, temp.y, temp.z)
      }
    }
    g.computeVertexNormals()
    add(g, c, [0, 0, 0])
  }
  function mesh() {
    let g = new T.BufferGeometry()
    for (let [name, a, size] of [
      ['position', pos, 3],
      ['normal', norm, 3],
      ['pigment', pigment, 3],
      ['joint', limbs, 1],
      ['finish', tags, 1],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, size))
    g.setIndex(coarse ? ids.concat(coarse) : ids)
    const mesh = new T.Mesh(g, mat)
    if (coarse) {
      g.userData.nearCount = ids.length
      g.setDrawRange(0, ids.length)
      if (!mat.defines?.BEAST) {
        g.computeBoundingBox()
        mesh.onBeforeRender = function (renderer, scene, camera, geometry) {
          selectDetail(renderer, geometry, geometry.boundingBox.distanceToPoint(camera.position))
        }
      }
    }
    return mesh
  }
  function closeup(draw) {
    const previous = detailOnly
    detailOnly = true
    try {
      draw()
    } finally {
      detailOnly = previous
    }
  }
  return {
    rod,
    oval,
    box,
    bevel,
    hoop,
    arc,
    add,
    mesh,
    closeup,
    pose: (n) => (joint = n),
    finish: (n) => (metal = n),
  }
}
