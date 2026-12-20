import { Vector3 } from 'three'
export const castTime = 0.68,
  lockTime = 0.24
const side = new Vector3()
export function conjure(e, p, visible, clear, projectile, fx) {
  if (!e.fan) {
    if (e.timer > castTime || !visible) return false
    e.timer = castTime
    e.fan = Array.from({ length: 5 }, (_, i) => ({
      lane: i - 2,
      m: e.m.clone(),
      dir: new Vector3(),
      type: 4,
      life: 5,
      seed: true,
    }))
    fx('chord', e.m)
  }
  if (!e.focus && !visible) {
    e.fan = null
    e.tell = 0
    e.timer = castTime
    return false
  }
  if (e.timer <= lockTime && !e.focus) {
    e.focus = p.clone()
    fx('resolve', e.m)
  }
  const aim = e.focus || p
  const dx = aim.x - e.m.x,
    dz = aim.z - e.m.z
  side.set(-dz, 0, dx).normalize()
  if (!side.lengthSq()) side.x = 1
  const range = Math.hypot(dx, dz)
  e.tell = Math.min(1, 1 - e.timer / castTime)
  const u = Math.min(1, (castTime - e.timer) / (castTime - lockTime))
  const reach = u * u * (3 - 2 * u)
  for (const a of e.fan) {
    if (a.broken) continue
    const i = a.lane
    const x = i * (0.47 + 0.67 * reach)
    a.m.copy(e.m).addScaledVector(side, x)
    a.m.y += e.size * (0.86 + (1.92 - 0.415 * i * i) * reach)
    a.hidden = !clear(e.m, a.m)
    a.locked = !!e.focus
    a.growth = 0.24 + 0.76 * reach
    a.dir
      .copy(aim)
      .addScaledVector(side, i * Math.max(0.95, range * 0.146))
      .sub(a.m)
      .normalize()
    if (e.timer <= 0 && !a.hidden) projectile(a.m, a.dir, 14, 4, 9)
  }
  if (e.timer <= 0) {
    e.strike = 1
    e.tell = 0
    e.fan = e.focus = null
    e.timer = 2.45
    e.flank = Math.sin(e.phase) > 0 ? 1 : -1
    e.phase += Math.PI
    e.evade = 1.04
    fx('cast', e.m, 4)
  }
  return true
}
export function crystalHit(fan, p, d, limit) {
  let hit
  for (const a of fan) {
    if (a.broken || a.hidden) continue
    const x = a.m.x - p.x,
      y = a.m.y - p.y,
      z = a.m.z - p.z,
      t = x * d.x + y * d.y + z * d.z
    if (t <= 0 || t >= limit || x * x + y * y + z * z - t * t > (0.45 * a.growth) ** 2) continue
    hit = a
    limit = t
  }
  return hit && { a: hit, t: limit }
}
