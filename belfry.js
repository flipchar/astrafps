import { elevation } from './layouts.js'
import { eyeHit } from './boneWake.js'
import { dialHit } from './tideClock.js'
import { shieldTime } from './skyglass.js'
export const echoTime = 4.5
export const resonators = [237, 258, 279].map((x, i) => ({ x, z: -32, first: i * 3, r: 2.86 }))
export function resonance(g, first) {
  const b = g.bells
  const last = Math.max(b[first].last, b[first + 1].last, b[first + 2].last)
  return last > (b[first].spent ?? -Infinity) ? Math.max(0, last + echoTime - g.time) : 0
}
// All three notes share one receiver. A simultaneous triad cannot be
// cashed in three times. Keep the bell's own eight-second reset separate.
export function catchEcho(g, fx) {
  const { p, journey: j } = g
  if (!g.ground || g.dashTime <= 0 || Math.abs(p.y - 12.05) > 0.02 || Math.abs(p.z + 32) > 3) return
  for (const a of resonators) {
    if ((p.x - a.x) ** 2 + (p.z - a.z) ** 2 > a.r * a.r || !resonance(g, a.first)) continue
    g.bells[a.first].spent = g.time
    j.reflectUntil = g.time + shieldTime
    g.parried = false
    fx('echoCatch', p.clone(), g.bells[a.first].note)
    return
  }
}
import { CatmullRomCurve3, Vector3 } from 'three'
export const shellTime = 3,
  shellCooldown = 9,
  shellRadius = 1.05
export const arcades = [
  [-180, 48, true],
  [-204, 71, false],
  [-216, 94, true],
]
export function shellGates() {
  return arcades.map(([x, z, across]) => ({ x, z, across, y: 20.44, shell: true, last: -100 }))
}
export function guarded(g, m) {
  if (!(g.shellUntil > g.time) || m.y < 14.5 || m.y > 20.44) return false
  for (const b of g.gates) {
    if (g.time - b.last >= shellTime) continue
    const x = m.x - b.x,
      z = m.z - b.z
    const side = b.across ? z : x
    if (Math.abs(b.across ? x : z) <= 8 && side * side + Math.max(0, m.y - 15.7) ** 2 <= 4.74 ** 2)
      return true
  }
  return false
}
export const lensCooldown = 6
export function kilnRib(s, q, h = 0) {
  return [
    [84 + s * 4, 17 + h, 168 + q * 3],
    [84 + s * 14, 23 + h, 168 + q * 10],
    [84 + s * 21, 20 + h, 168 + q * 18],
    [84 + s * (q < 0 ? 24 : 30), 10 + h, q < 0 ? 144 : 192],
  ]
}
export function lenses() {
  const result = []
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      const arc = new CatmullRomCurve3(kilnRib(s, q).map((p) => new Vector3(...p)))
      const { x, z, y: anchor } = arc.getPoint(0.409)
      result.push({ x, z, anchor, y: 10.4, lens: true, last: -100 })
    }
  return result
}
export const lensProfile = [
  [0, -2.16],
  [1.33, 0],
  [0.67, 1.27],
  [0, 1.78],
]
export const spillRadius = 10.4,
  pourCooldown = 12,
  tollCooldown = 8
export function swing(age) {
  return age < 3 ? 0.15 * Math.sin(age * 9) * Math.exp(-age * 1.24) : 0
}
export function crucibles(terrain) {
  const result = []
  for (const z of [84, 105, 126])
    for (const side of [-1, 1]) {
      const x = 258 + side * (z === 105 ? 9 : 15)
      const y = (z === 105 ? 16 : 13.6) + side * 0.6
      const floor = elevation(terrain, x, z)
      result.push({ x, y, z, floor, vat: true, last: -100, delay: Math.sqrt((y - 1.42 - floor) / 14) })
    }
  return result
}
const crucibleProfile = [
  [0, 0],
  [2.22, 0],
  [3.54, 3],
  [0, 3],
]
// Radius and height of each course, from the flared lip to the shoulder.
export const profile = [
  [4.42, 0],
  [4.5, 0.18],
  [4.49, 0.42],
  [4.02, 0.77],
  [3.62, 1.42],
  [3.21, 2.4],
  [2.96, 3.8],
  [2.85, 5.5],
  [2.64, 6.12],
  [2.14, 6.69],
  [1.37, 7.05],
  [0.91, 7.11],
  [0.87, 7.62],
  [0, 7.62],
]
export function bells() {
  const row = []
  for (const x of [229, 258, 287])
    for (const z of [-83, -54, -25]) {
      const i = row.length
      row.push({
        x,
        z,
        y: [16, 21, 17, 19, 17, 20, 19, 16, 20][i],
        note: [0, 7, 3, 12, 10, 5, 15, 17, 19][i],
        last: -100,
      })
    }
  return row
}
// Intersect the actual revolved shell, including near-vertical shots from beneath it.
// Direction is a unit vector for bullets, a frame displacement for rockets.
export function strikeTime(b, o, d, limit) {
  if(b.rose){
    if(b.lit!==null || !d.x)return Infinity
    const t=(b.x-o.x)/d.x
    return t>=0 && t<=limit && Math.hypot(o.y+t*d.y-b.y,o.z+t*d.z-b.z)<=b.radius?t:Infinity
  }
  if (b.tide) return dialHit(o, d, limit)
  if (b.eye) return eyeHit(o, d, limit)
  const x = o.x - b.x,
    y = o.y - b.y,
    z = o.z - b.z
  if (Math.abs(x) > 4.6 + Math.abs(d.x) * limit || Math.abs(z) > 4.6 + Math.abs(d.z) * limit) return Infinity
  let first = Infinity
  function roots(a, h, c, lo, hi) {
    const disc = h * h - a * c
    if (disc < 0 || Math.abs(a) < 1e-12) return
    const root = Math.sqrt(disc)
    for (const t of [(-h - root) / a, (-h + root) / a]) {
      if (t < 0 || t >= first || t > limit) continue
      const u = y + t * d.y
      if (u >= lo && u <= hi) first = t
    }
  }
  const radial = x * x + z * z,
    speed = d.x * d.x + d.z * d.z,
    dot = x * d.x + z * d.z
  if (b.shell) {
    roots(speed + d.y * d.y, dot + y * d.y, radial + y * y - shellRadius ** 2, -shellRadius, shellRadius)
    return first
  }
  if (!b.lens) roots(speed + d.y * d.y, dot + (y + 0.46) * d.y, radial + (y + 0.46) ** 2 - 1.29 ** 2, -2, 1)
  const shell = b.lens ? lensProfile : b.vat ? crucibleProfile : profile
  for (let i = 1; i < shell.length; i++) {
    const [r, lo] = shell[i - 1],
      [s, hi] = shell[i]
    if (hi === lo) {
      const t = (hi - y) / d.y
      if (t >= 0 && t < first && t <= limit && (x + t * d.x) ** 2 + (z + t * d.z) ** 2 <= r * r) first = t
      continue
    }
    const k = (s - r) / (hi - lo),
      start = r + k * (y - lo),
      rate = k * d.y
    roots(speed - rate * rate, dot - start * rate, radial - start * start, lo, hi)
  }
  return first
}
