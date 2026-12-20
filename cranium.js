import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { forge } from './forge.js'
const join = (a, b, k) => Math.min(a, b) - Math.max(0, k - Math.abs(a - b)) ** 2 / (4 * k)
function oval(x, y, z, a, b, c) {
  return (Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2) - 1) * Math.min(a, b, c)
}
// One mirrored volume, including the arch under the cheek and the openings
// in the face. The cavity walls get darker as they recede into the bone.
function bone(u, y, z) {
  const x = Math.abs(u)
  let d = oval(x, y - 0.236, z + 0.075, 0.48, 0.452, 0.508)
  d = join(d, oval(x, y - 0.042, z - 0.208, 0.399, 0.321, 0.315), 0.098)
  d = join(d, oval(x - 0.217, y - 0.127 + 0.25 * (x - 0.2), z - 0.388, 0.217, 0.132, 0.136), 0.067)
  d = join(d, oval(x - 0.31, y + 0.128, z - 0.283, 0.14, 0.108, 0.188), 0.055)
  d = join(d, oval(x, y + 0.24, z - 0.337, 0.257, 0.152, 0.168), 0.055)
  d = join(d, oval(x, y + 0.048, z - 0.515, 0.063, 0.149, 0.07), 0.044)
  const socket = oval(x - 0.219, y + 0.023 - 0.24 * (x - 0.2), z - 0.466, 0.152, 0.147, 0.219)
  const nose = oval(x - 0.036 + 0.147 * (y + 0.17), y + 0.192, z - 0.484, 0.047, 0.108, 0.111)
  return -join(-d, Math.min(socket, nose), 0.026)
}
export function cranium(n, stone) {
  const mc = new MarchingCubes(n, stone, false, false, 24000)
  mc.isolation = 0
  for (let k = 0, i = 0; k < n; k++)
    for (let j = 0; j < n; j++)
      for (let l = 0; l < n; l++) {
        mc.field[i++] = -bone((l / n - 0.5) * 1.76, (j / n - 0.5) * 1.76 + 0.08, (k / n - 0.5) * 1.76)
      }
  mc.update()
  const geo = new T.BufferGeometry()
  const count = mc.count
  const p = new T.BufferAttribute(mc.positionArray.slice(0, count * 3), 3)
  const color = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geo.setAttribute('position', p)
  geo.setAttribute('normal', new T.BufferAttribute(mc.normalArray.slice(0, count * 3), 3))
  geo.setAttribute('pigment', color)
  for (let i = 0; i < count; i++) {
    const x = p.getX(i) * 0.88,
      y = p.getY(i) * 0.88 + 0.08,
      z = p.getZ(i) * 0.88
    p.setXYZ(i, x, y, z)
    const eye = Math.hypot((Math.abs(x) - 0.219) * 0.87, y + 0.022)
    const shade = Math.min(1, Math.max(0.038, (z - 0.305) * 5.45 + Math.max(0, eye - 0.132) * 8))
    const cavity = z > 0.21 && y < 0.18 && y > -0.32 ? shade : 1
    const v = cavity * (0.53 + 0.31 * Math.min(1, Math.max(0, y + 0.49)))
    color.setXYZ(i, v, 0.84 * v, 0.64 * v)
  }
  mc.geometry.dispose()
  const f = forge(stone)
  f.add(mergeVertices(geo), 0, [0, 0, 0])
  for (const s of [-1, 1]) {
    f.rod(0xc39560, [0.172 * s, -0.534, 0.336], [0.385 * s, -0.117, 0.066], 0.063, 0.08, 6)
    f.rod(0xd8af78, [0, -0.55, 0.411], [0.226 * s, -0.528, 0.329], 0.092, 0.075, 7)
    if (n > 24)
      for (let i = 0; i < 5; i++) {
        const a = s * (0.13 + i * 0.267),
          x = 0.232 * Math.sin(a),
          z = 0.312 + 0.166 * Math.cos(a)
        f.rod(0xead6ae, [x, -0.332, z], [x, -0.418 - (i === 2 ? 0.023 : 0), z + 0.009], 0.039, 0.028, 5)
        f.rod(0xdcbf90, [x, -0.528, z - 0.023], [x, -0.435, z - 0.01], 0.036, 0.025, 5)
      }
  }
  return f.mesh().geometry
}
