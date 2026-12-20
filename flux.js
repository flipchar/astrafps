import { attackDelay } from './arrival.js'
export const fluxCost = 24,
  fluxDelay = 0.48,
  fluxRadius = 9,
  fluxPeriod = 0.42,
  fluxEnd = fluxPeriod * 4 + 0.12
// Seat the trap just in front of the surface. Moving it up in world space
// could put it above a thin ceiling or through a sloping floor.
export function plantFlux(g, distance, fx) {
  const m = g.p.clone().addScaledVector(g.aim, Math.max(0, distance - 0.64))
  g.flux = { m, start: g.time, charge: 0, pulse: 0, links: [], flash: -10 }
  g.fluxShot = g.time
  fx('fluxCast', m)
}
export function stepFlux(g, clear, damage, fx) {
  const a = g.flux
  const age = g.time - a.start
  if (age > fluxEnd + 0.3) {
    g.flux = null
    return
  }
  if (a.pulse === 5) return
  for (let i = g.shots.length - 1; i >= 0 && a.charge < 4; i--) {
    const b = g.shots[i]
    if (b.type < 0 || b.returned || b.m.distanceToSquared(a.m) > 16 || !clear(a.m, b.m)) continue
    g.shots.splice(i, 1)
    a.charge++
    fx('arc', b.m, a.m)
    fx('fluxCatch', a.m, a.charge)
  }
  if (age + 1e-8 < 0.12 + a.pulse * fluxPeriod) return
  const last = ++a.pulse === 5
  a.links.length = 0
  a.flash = g.time
  const visible = g.enemies.filter(
    (e) =>
      e.hp > 0 && e.age >= attackDelay && e.m.distanceToSquared(a.m) <= fluxRadius ** 2 && clear(a.m, e.m),
  )
  visible.sort((u, v) => u.m.distanceToSquared(a.m) - v.m.distanceToSquared(a.m))
  for (const e of visible.slice(0, last ? 8 : 4)) {
    a.links.push(e.m.clone())
    damage(e, last ? 32 + 15 * a.charge : 18, 2, a.m)
  }
  fx(last ? 'fluxBreak' : 'fluxPulse', a.m, last ? a.charge : a.pulse)
}
