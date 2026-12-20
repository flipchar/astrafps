// Sample the surface at the same height as the luminous crest. Both
// the hit test and the wave mesh use the shorter ray at each sector.
export const sectors = 256,
  jumpCue = 0.46,
  surgeRange = 32,
  surgeSpeed = 22,
  surgeCharge = 1.02
const tau = Math.PI * 2
export function shoreline(m, wall) {
  const o = m.clone().setY(0.065),
    d = m.clone()
  const clips = new Float32Array(sectors)
  let last
  for (let i = 0; i <= sectors; i++) {
    const a = (tau * i) / sectors
    d.set(Math.sin(a), 0, Math.cos(a))
    const limit = Math.min(surgeRange, wall(o, d, 0, surgeRange))
    if (i) clips[i - 1] = Math.min(last, limit)
    last = limit
  }
  return clips
}
export function onWater(e, x, z) {
  const dx = x - e.m.x,
    dz = z - e.m.z
  const i = Math.floor((Math.atan2(dx, dz) / tau + 1) * sectors) % sectors
  return Math.hypot(dx, dz) <= e.coast[i]
}
// Solve |player + velocity*t - source| = radius + speed*t. Only the
// incoming root can damage us. A player already inside is safe.
export function surgeArrival(e, g) {
  const a = e.surge
  if (!a || a.spent || e.dazed > 0 || e.frozen > 0) return Infinity
  // During windup, project the runner to the launch instant first.
  // Solving from the current position delays the cue on fast crossings.
  const delay = Math.max(0, surgeCharge - a.age)
  const { p, vel } = g,
    x = p.x + delay * vel.x - e.m.x,
    z = p.z + delay * vel.z - e.m.z
  const b = x * vel.x + z * vel.z - a.radius * surgeSpeed
  const c = x * x + z * z - a.radius * a.radius
  const det = b * b - c * (vel.x ** 2 + vel.z ** 2 - surgeSpeed ** 2)
  if (c < 0 || det < 0) return Infinity
  const travel = c === 0 ? 0 : c / (Math.sqrt(det) - b)
  const t = delay + travel
  if (travel < 0 || !(t > Math.max(0, g.dashTime)) || a.radius + travel * surgeSpeed > surgeRange)
    return Infinity
  if (!g.ground && p.y + t * (vel.y - 14 * t) >= 2.22) return Infinity
  return onWater(e, p.x + vel.x * t, p.z + vel.z * t) ? t : Infinity
}
export function surgeStep(e, g, dt, previous, wall, clear, hurt, fx) {
  const { p } = g,
    m = e.m
  const distance = Math.hypot(p.x - m.x, p.z - m.z)
  if (!e.surge) {
    if (e.timer > 0 || distance > surgeRange || p.y > 6 || !clear(m, p)) return
    e.coast ??= shoreline(m, wall)
    if (!onWater(e, p.x, p.z)) return
    e.surge = { age: 0, radius: 0, damage: 0 }
    fx('ionize', m)
  }
  const a = e.surge
  a.age += dt
  const before = a.radius
  a.radius = Math.max(0, (a.age - surgeCharge) * surgeSpeed)
  if (!a.released && a.age >= surgeCharge) {
    a.released = true
    fx('surge', m)
    fx('wash', m, 1.35, 'rush')
    e.strike = 1
    e.tell = 0
  }
  const gap = distance - a.radius
  if (!a.cued && surgeArrival(e, g) < jumpCue) {
    a.cued = true
    fx('surgeLift', m)
  }
  if (!a.released) {
    e.tell = a.age / surgeCharge
    return
  }
  if (!a.spent && gap <= 0) {
    const prev = Math.hypot(previous.x - m.x, previous.z - m.z) - before
    const u = prev > 0 ? prev / (prev - gap) : 0
    const x = previous.x + (p.x - previous.x) * u,
      z = previous.z + (p.z - previous.z) * u
    a.spent = true
    if (previous.y + (p.y - previous.y) * u < 2.22 && onWater(e, x, z) && g.dashTime <= 0) hurt(18, m)
  }
  if (a.radius > surgeRange + 1) {
    e.surge = null
    e.timer = 1.65
  }
}
