// The clock covers the gallery and both sloping mouths, ending before
// the beacon terrace. It never stops the player, monsters or rockets.
export const tideFace = { x: -153.94, y: 18, z: -393, r: 1.55 }
export const holdTime = 4.8,
  rewindTime = 13
export function insideTide(p) {
  if (p.y > 29 || p.z < -405 || p.x < -213 || p.x > -153) return false
  if (p.z <= -381) return true
  return p.z <= -357 && (p.x >= -171 || (p.x <= -195 && p.z <= -375))
}
export function dialHit(o, d, limit) {
  if (d.x <= 0) return Infinity
  const t = (tideFace.x - o.x) / d.x
  if (t < 0 || t > limit) return Infinity
  return (o.y + d.y * t - tideFace.y) ** 2 + (o.z + d.z * t - tideFace.z) ** 2 <= tideFace.r ** 2
    ? t
    : Infinity
}
export function stopClock(g, fx) {
  const c = g.tideClock
  if (g.time - c.last < rewindTime) return
  c.last = g.time
  c.active = true
  c.beat = 0
  fx('tideStop', c.center)
}
export function tickClock(g, fx) {
  const c = g.tideClock
  const age = g.time - c.last
  const elapsed = age >= holdTime
  const dash = !elapsed && g.dashTime > 0 && insideTide(g.p)
  let count = 0
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const b = g.shots[i]
    if (b.type < 0 || b.returned) continue
    if (elapsed) {
      if (b.still) {
        g.shots.splice(i, 1)
        fx('tideMist', b.m)
      }
      continue
    }
    if (!insideTide(b.m)) continue
    b.still = !dash
    b.release = dash
    count++
  }
  if (elapsed || (dash && count)) {
    c.active = false
    fx(elapsed ? 'tideFade' : 'tideReturn', g.p, count)
  } else if (age >= c.beat * 0.6) {
    if (c.beat) fx('tideBeat', c.center, c.beat)
    c.beat++
  }
}
