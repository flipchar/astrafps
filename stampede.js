import { Vector3 } from 'three'

// The windup fixes a world-space lane. A running target can still
// reverse or sidestep without being tracked through the dodge.
export const pace = 29,
  reach = 2.32,
  verticalReach = 2.05,
  run = 32,
  wind = 0.64
const bull = new Vector3(),
  runner = new Vector3()
// Intersect the horizontal charge first. Only the brief interval inside
// the horns needs floor samples. A line through the hill would miss a
// downhill rush or predict a hit on someone standing on a bridge.
export function rushContact(e, g, horizon) {
  const { p, vel } = g
  const delay = Math.max(0, e.wind)
  const life = Math.min(e.distance / pace, e.wind > 0 ? e.runTime : e.charge, horizon - delay)
  if (life <= 0) return
  const dx = p.x - e.m.x + vel.x * delay,
    dz = p.z - e.m.z + vel.z * delay
  const vx = e.rush.x * pace - vel.x,
    vz = e.rush.z * pace - vel.z
  const norm = vx * vx + vz * vz
  const along = dx * vx + dz * vz
  const gap = dx * dx + dz * dz - reach * reach
  const disc = along * along - norm * gap
  if (disc < 0 || (norm < 1e-6 && gap > 0)) return
  const half = Math.sqrt(disc)
  const start = norm < 1e-6 ? 0 : Math.max(0, (along - half) / norm)
  const end = norm < 1e-6 ? life : Math.min(life, (along + half) / norm)
  if (start > end || start + delay < g.dashTime) return
  const height = e.size ? 1.39 * e.size : e.m.y - g.groundHeight(e.m)
  const terrain = Math.abs(p.y - g.groundHeight(p) - 1.65) < 0.04
  const steps = Math.max(1, Math.ceil((end - start) * 60))
  for (let i = 0; i <= steps; i++) {
    const t = start + ((end - start) * i) / steps,
      eta = t + delay
    bull.copy(e.m).addScaledVector(e.rush, t * pace)
    bull.y = g.groundHeight(bull) + height
    runner.copy(p).addScaledVector(vel, eta)
    if (g.ground) runner.y = terrain ? g.groundHeight(runner) + 1.65 : p.y
    else runner.y = Math.max(g.groundHeight(runner) + 1.65, runner.y - 14 * eta * eta)
    if (Math.abs(runner.y - bull.y) < verticalReach && g.sight(bull, runner)) return eta
  }
}
function ease(t) {
  const u = Math.max(0, Math.min(1, t))
  return u * u * (3 - 2 * u)
}

// Keep the torso, articulated legs and head on the same simulation clock.
// The initial rear settles into a kneel before the last third-second rise.
export function ramBalance(e, pose) {
  if (!e.buck || !(e.dazed > 0)) return pose.set(0, 0, 0, 0)
  const t = e.age - e.buck.age
  const hold = ease(e.dazed / 0.34)
  const rear = ease(t / 0.09) * (1 - ease((t - 0.09) / 0.16)) * hold
  const kneel = ease((t - 0.11) / 0.19) * hold
  const impact = Math.sin(22 * (t - 0.3)) * Math.exp(-7 * Math.max(0, t - 0.3)) * kneel
  return pose.set(rear, kneel, impact, hold)
}

export function ramFacing(e, target) {
  if (!e.buck || !(e.dazed > 0)) return target
  const delta = e.buck.yaw - target
  return target + Math.atan2(Math.sin(delta), Math.cos(delta)) * ease(e.dazed / 0.38)
}

export function hornHeat(e) {
  if (e.dazed > 0 && e.buck) return -ease(e.dazed / 0.34)
  if (e.stun > 0) return -Math.min(1, e.stun / 0.27)
  if (e.charge > 0) return 1
  return e.wind > 0 ? Math.max(0, 1 - e.wind / wind) : 0
}
export function lane(e, forward, vel, distance, wall, meridian) {
  const origin = e.m.clone()
  origin.y = 0.1
  const limit = meridian ? run : 18.85
  const available = (d) => Math.min(limit, wall(origin, d, e.size * 0.73, limit))
  const straight = available(forward)
  let length = straight
  if (meridian && distance > 13) {
    const lateral = vel.x * forward.z - vel.z * forward.x
    const lead = Math.max(-6, Math.min(6, lateral * 0.61))
    const aim = forward.clone()
    aim.x += (forward.z * lead) / distance
    aim.z -= (forward.x * lead) / distance
    aim.normalize()
    const projected = available(aim)
    if (projected >= distance - reach) {
      length = projected
      forward.copy(aim)
    }
  }
  e.rush = forward
  e.wind = wind
  e.distance = length
  e.runTime = limit / pace
}
