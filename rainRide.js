import { rain, rainrunner, stormwalk } from './atlas.js'

// Intersect the actual path with the plane of the seven falling jets.
// Retain the wake after the leap ends, including shotgun interruptions.
export function shearRain(g, m, x, y, z, dt, fx) {
  const dx = m.x - x
  if (!dx || (x - rain.x) * dx >= 0 || (m.x - rain.x) * dx < 0) return
  const u = (rain.x - x) / dx
  const lateral = z + (m.z - z) * u - rain.z
  const jet = Math.round(lateral / rain.pitch) || 0
  const height = y + (m.y - y) * u
  if (Math.abs(jet) > 1 || height < 12 || height > 18.5) return
  const wakes = (g.rainWakes ??= [])
  if (wakes.length === 3) wakes.shift()
  wakes.push({ start: g.time - dt * (1 - u), height, jet, direction: Math.sign(dx) })
  fx('jetBreak', m.clone().set(rain.x, height, rain.z + jet * rain.pitch), 1.65, 'charge')
}

export const crossings = [
  { x: -80, z: rainrunner.z, y: rainrunner.h, dx: -1 },
  { x: stormwalk.x, z: rainrunner.z, y: stormwalk.h, dx: 1 },
]
export const duration = 0.9,
  lift = 6
export function catchRain(g, fx) {
  const { p, vel, journey: j } = g
  if (!g.ground || j.slingRide || g.dashTime <= 0 || Math.abs(p.z - rainrunner.z) > 2.7) return
  const side = vel.x < 0 ? 0 : 1,
    a = crossings[side]
  if (vel.x * a.dx < 25 || Math.abs(p.y - a.y - 1.65) > 0.08 || Math.abs(p.x - a.x) > 4) return
  j.slingRide = { target: crossings[1 - side], left: duration, rainrunner: true }
  j.dialHold = g.time + duration + 0.6
  g.dashTime = 0
  g.ground = false
  fx('surf', p)
}
