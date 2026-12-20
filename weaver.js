export const weaveTime = 0.82,
  liveTime = 2.15,
  silkHeight = 0.86
// A fixed ambush, measured from the outside wall to the far jamb.
// Flight paths and the two floor elevations stay clear of both strands.
export const nests = [
  { x: -150, z: -251, end: -135.18, area: 13 },
  { x: 144, z: -264, end: 129.18, area: 14 },
]
export function touchesSilk(e, x, y, z) {
  const n = e.nest
  return (
    Math.abs(n.z - z) <= 0.58 &&
    x >= Math.min(n.x, n.end) - 0.34 &&
    x <= Math.max(n.x, n.end) + 0.34 &&
    y - 1.65 < silkHeight + 0.14 &&
    y > silkHeight - 0.14
  )
}
// Clip against the live portion of the tick before testing player volume.
// Stepping off a curb or rising past the filament can move the closest
// point in Z outside the interval during which the player was vulnerable.
export function silkContact(n, a, b, lo, hi) {
  if (lo > hi) return
  function clip(start, delta, min, max) {
    if (delta === 0) return start >= min && start <= max
    const u = (min - start) / delta,
      v = (max - start) / delta
    lo = Math.max(lo, Math.min(u, v))
    hi = Math.min(hi, Math.max(u, v))
    return lo <= hi
  }
  if (
    clip(a.z, b.z - a.z, n.z - 0.58, n.z + 0.58) &&
    clip(a.x, b.x - a.x, Math.min(n.x, n.end) - 0.34, Math.max(n.x, n.end) + 0.34) &&
    clip(a.y, b.y - a.y, silkHeight - 0.14 + 1e-8, silkHeight + 0.14 + 1.65 - 1e-8)
  )
    return a.x + (b.x - a.x) * lo
}
export function breakSilk(e, fx, reason = 'cut', x = e.nest.x) {
  if (!e.silk) return
  const { age } = e.silk,
    n = e.nest
  const cut = Math.min(1, Math.max(0, (x - n.x) / (n.end - n.x)))
  const point = e.m.clone().set(n.x + (n.end - n.x) * cut, silkHeight, n.z)
  e.silk = null
  e.timer = 2.35
  e.tell = 0
  e.strike = 1
  fx('silkBreak', point, 0, { nest: n, age, cut, reason })
}
export function weave(e, g, dt, previous, clear, hurt, fx) {
  const { p } = g,
    n = e.nest
  if (!e.silk) {
    if (e.timer > 0 || Math.abs(p.z - n.z) > 48 || !clear(e.m, p)) return
    e.silk = { age: 0 }
    fx('weave', e.m)
  }
  const a = e.silk
  const old = a.age
  a.age += dt
  e.tell = Math.min(1, a.age / weaveTime)
  if (a.age < weaveTime) return
  if (old < weaveTime) fx('taut', e.m)
  const expiry = weaveTime + liveTime
  const x = silkContact(
    n,
    previous,
    p,
    Math.max(0, (weaveTime - old) / dt),
    Math.min(1, (expiry - old - 1e-9) / dt),
  )
  if (x === undefined) {
    if (a.age >= expiry) breakSilk(e, fx, 'expire', n.end)
    return
  }
  if (g.dashTime <= 0) hurt(18, e.m)
  breakSilk(e, fx, g.dashTime > 0 ? 'dash' : 'hit', x)
}
