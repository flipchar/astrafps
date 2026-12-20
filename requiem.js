import { Vector3 } from 'three'
import { attackDelay } from './arrival.js'

export const compass = new Vector3(-120, 0, -198)
export const choirSize = 6
export const altar = (i) =>
  new Vector3(-120 + (i % 2 ? 1 : -1) * 10.5, 8.75 - 1.74 * Math.floor(i / 2), -184.39)
export const spiritWeapon = -6
const radiusSq = 32 ** 2

export function offer(j, m, weapon, fx) {
  if (
    weapon === spiritWeapon ||
    (j.choir ?? choirSize) >= choirSize ||
    m.distanceToSquared(compass) > radiusSq
  )
    return
  j.choir++
  fx('offering', m, j.choir)
}

function release(g, clear, fx) {
  const pool = g.enemies.filter(
    (e) =>
      e.hp > 0 &&
      e.type !== 5 &&
      e.age >= attackDelay &&
      e.m.z < -184.39 &&
      e.m.distanceToSquared(compass) <= radiusSq,
  )
  pool.sort((a, b) => a.m.distanceToSquared(compass) - b.m.distanceToSquared(compass))
  const spirits = []
  for (let i = 0; i < choirSize && pool.length; i++) {
    const origin = altar(i)
    const ix = pool.findIndex((e) => clear(origin, e.m))
    if (ix < 0) continue
    const [target] = pool.splice(ix, 1)
    const start = g.time + spirits.length * 0.072
    const duration = 0.46 + origin.distanceTo(target.m) / 58
    spirits.push({ origin, m: origin.clone(), target, start, duration, id: i })
  }
  if (!spirits.length) return
  g.journey.spirits = spirits
  g.journey.choir = 0
  fx('requiem', g.p.clone(), spirits.length)
}

export function requiem(g, clear, damage, fx) {
  const j = g.journey
  if (
    g.dashTime > 0 &&
    g.ground &&
    g.p.y < 2 &&
    (j.choir ?? choirSize) === choirSize &&
    !j.spirits?.length &&
    (g.p.x - compass.x) ** 2 + (g.p.z - compass.z) ** 2 <= 4.5 ** 2
  )
    release(g, clear, fx)
  const spirits = j.spirits
  if (!spirits?.length) return
  for (let i = spirits.length - 1; i >= 0; i--) {
    const a = spirits[i]
    if (g.time < a.start) continue
    const u = Math.min(1, (g.time - a.start) / a.duration)
    const next = a.origin.clone().lerp(a.target.m, u)
    next.y += Math.sin(Math.PI * u) * 2.1
    // Trace the swept segment as the victim moves, so newly encountered
    // cover catches the spirit even after a successful launch.
    if (a.target.hp <= 0 || !clear(a.m, next)) {
      spirits.splice(i, 1)
      fx('wither', a.m)
      continue
    }
    a.m.copy(next)
    if (u >= 1) {
      spirits.splice(i, 1)
      fx('soulHit', a.m)
      damage(a.target, 86, spiritWeapon, a.origin)
    }
  }
}
