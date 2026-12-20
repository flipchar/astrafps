import { Vector3 } from 'three'
import { strikeTime } from './belfry.js'
import { firstMine } from './mines.js'

// Use the very same radius, exposure and falloff when the trigger is pulled.
export function blastDamage(rocket, center, e, clear) {
  const d2 = e.m.distanceToSquared(center)
  if (e.hp <= 0 || d2 >= rocket.radius ** 2 || !clear(e.m, center)) return 0
  return rocket.power * (1 - (0.79 * Math.sqrt(d2)) / rocket.radius)
}

const ahead = new Vector3(),
  step = new Vector3(),
  offset = new Vector3()
const lead = 0.16

// Only project a window on the current flight path. A moving target may
// leave it. Filled marks always use the current simulation positions.
export function blastWindow(b, g, fixtures) {
  b.targets = b.ahead = 0
  for (const e of g.enemies) {
    if (blastDamage(b, b.m, e, g.sight) && ++b.targets === 3) return
  }
  if (b.life <= lead || b.still) return
  step.copy(b.dir).multiplyScalar(lead)
  const length = step.length()
  if (!length) return
  ahead.copy(b.m).add(step)
  if (ahead.y < 0 || !g.sight(b.m, ahead)) return
  for (const a of fixtures) if (strikeTime(a, b.m, step, 1) <= 1) return
  step.normalize()
  if (g.mines.length && firstMine(g.mines, b.m, step, length, 1.04)) return
  let count = 0
  for (const e of g.enemies) {
    if (e.hp <= 0) continue
    // A direct impact spends the rocket before it reaches the preview.
    offset.subVectors(e.m, b.m)
    const t = Math.max(0, Math.min(length, offset.dot(step)))
    offset.addScaledVector(step, -t)
    if (offset.lengthSq() < (e.size * 1.18 + 0.26) ** 2) return
    if (e.battery) {
      offset.subVectors(e.m, b.m)
      offset.y -= 2.06
      offset.addScaledVector(step, -Math.max(0, Math.min(length, offset.dot(step))))
      if (offset.lengthSq() < 1.17 ** 2) return
    }
    if (count < 3 && blastDamage(b, ahead, e, g.sight)) count++
  }
  b.ahead = count
}
