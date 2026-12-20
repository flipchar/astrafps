import { CatmullRomCurve3, Vector3 } from 'three'
import { tokens } from './atlas.js'

// Sample once at equal horizontal distances. Movement, light and map share
// these stations. Height follows actual collision terrain independently.
function makeRoad(side, final) {
  const west = side < 0
  const [x, z] = tokens[west ? 4 : 5]
  const points = final
    ? [
        [x * 6, z * 6],
        [side * 126, -336],
        [side * 114, -336],
        [side * 102, -336],
      ]
    : west
      ? [
          [-156, -342],
          [-146, -329],
          [-134, -317],
          [-132, -306],
          [-132, -287],
          [-143, -274],
          [-144, -255],
          [-144, -237],
        ]
      : [
          [144, -336],
          [140, -315],
          [138, -302],
          [138, -282],
          [138, -254],
        ]
  const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, 0, z)))
  const length = curve.getLength(),
    n = Math.ceil(length * 3)
  const stations = curve.getSpacedPoints(n)
  return { side, final, bit: west ? 16 : 32, stations, length, spacing: length / n }
}
export const roads = [makeRoad(-1, false), makeRoad(1, false), makeRoad(-1, true), makeRoad(1, true)]
export function activeRoad(road, mask) {
  return (mask & road.bit) !== 0 && road.final === ((mask & 48) === 48)
}
export const highPass = { start: 132, end: 115, x: 78, z: -340, h: 14.5, duration: 1.55 }
export function highWindow(g) {
  const c = g.journey?.coast
  const x = Math.abs(g.p.x)
  return !!(c?.road.final && g.ground && x <= highPass.start && x >= highPass.end)
}
export function enterRoad(g, wish, x, z) {
  const { p, journey: j } = g
  if (!g.ground || p.z > -237 || !(x || z)) return
  const final = (j.mask & 48) === 48
  if (final && g.clear) return
  const road = roads[(final ? 2 : 0) + (p.x < 0 ? 0 : 1)]
  if (!activeRoad(road, j.mask)) return
  let best = (final ? 1.54 : 2.35) ** 2,
    k = -1
  const a = road.stations
  for (let i = 0; i < a.length; i++) {
    const d = (a[i].x - p.x) ** 2 + (a[i].z - p.z) ** 2
    if (d < best) {
      best = d
      k = i
    }
  }
  if (k < 0 || k * road.spacing > road.length - 9) return
  const tangent = a[k + 3].clone().sub(a[k]).normalize()
  if (tangent.dot(wish) < 0.87) return
  j.coast = {
    road,
    d: Math.max(0, k * road.spacing + (p.x - a[k].x) * tangent.x + (p.z - a[k].z) * tangent.z),
    x,
    z,
  }
}
// The forward key sustains speed even when the player aims backwards.
// A change of input, takeoff or obstacle always returns control.
export function followRoad(g, dt, x, z, stride) {
  const { journey: j, p } = g
  const ride = j.coast
  if (!ride) return false
  const { road, d } = ride
  if (!g.ground || x !== ride.x || z !== ride.z || !activeRoad(road, j.mask)) {
    j.coast = null
    g.dashTime = 0
    return false
  }
  const speed = Math.min(32, 12 + 2 * (road.length - d))
  const next = Math.min(road.length, d + speed * dt)
  const at = Math.min(road.stations.length - 1, next / road.spacing)
  const i = Math.min(road.stations.length - 2, Math.floor(at))
  const a = road.stations[i],
    b = road.stations[i + 1]
  const dx = a.x + (b.x - a.x) * (at - i) - p.x,
    dz = a.z + (b.z - a.z) * (at - i) - p.z
  const dist = Math.hypot(dx, dz)
  if (dist > 3.7) {
    j.coast = null
    return false
  }
  const rate = (speed * dt) / Math.max(0.00001, dist)
  stride.x = dx * rate
  stride.z = dz * rate
  g.vel.x = stride.x / dt
  g.vel.z = stride.z / dt
  ride.d += Math.max(0, next - d - Math.max(0, dist - speed * dt) * 0.5)
  if (next >= road.length) j.coast = null
  return true
}
