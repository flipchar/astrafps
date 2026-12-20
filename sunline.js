import { slings } from './atlas.js'
export const mirrorStun = 2.1
export const mirrorPower = 320
export function liveRing(g) {
  const p = g.p,
    j = g.journey
  if (!j || g.clear || (j.mask & 48) !== 48 || p.y >= 6 || Math.abs(p.z - slings.z) >= 3.35) return 0
  const side = Math.sign(p.x)
  const x = Math.abs(p.x) - slings.x
  return x > -1 && x < 18 && !(j.mirrors & (side < 0 ? 1 : 2)) ? side : 0
}
// Aim the cue at the same opening used by the physics tick. Allow a
// full step of margin on the last dash frame at 30 Hz.
export function dashWindow(g, side, dx, dz) {
  if (!side || g.dash > 0 || g.dashTime > 0 || g.journey.slingRide || !g.ground || dx * side > -0.92)
    return false
  const distance = Math.abs(g.p.x) - slings.x
  const travel = Math.max(0, distance - 1.5) / Math.abs(dx)
  return distance > -0.3 && travel < 4.1 && Math.abs(g.p.z - slings.z + travel * dz) < 2.95
}
