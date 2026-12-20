export const reach = 3.65,
  halfArc = 0.93,
  windup = 0.46
// Close both blades over the last quarter of the telegraph. Damage
// still resolves only when the simulation reaches the end of the cut.
export function closure(left) {
  const u = Math.min(1, Math.max(0, 1 - left / (windup * 0.25)))
  return u * u * (3 - 2 * u)
}
export function hookPose(e) {
  if (!e.cut) return e.strike || 0
  const t = closure(e.cut.left)
  return t - (1 - t) * Math.min(1, e.tell / 0.75) * 0.89
}
export function inSweep(e, p) {
  const dx = p.x - e.m.x,
    dz = p.z - e.m.z
  const d = dx * dx + dz * dz
  return (
    Math.abs(p.y - e.m.y) < 1.86 &&
    d < reach * reach &&
    dx * e.cut.dir.x + dz * e.cut.dir.z >= Math.sqrt(d) * Math.cos(halfArc)
  )
}
// Fix the facing at the start of the swing. Separation cannot slide a
// committed attack sideways onto a player who has dodged the danger zone.
export function cleave(e, p, dt, clear, hurt, fx) {
  const a = e.cut
  a.left -= dt
  e.gait = Math.max(0, e.gait - 9 * dt)
  e.tell = Math.max(0, 1 - a.left / windup)
  if (a.left > 0) return
  const hit = inSweep(e, p) && clear(e.m, p)
  if (hit) hurt(16, e.m)
  fx('sickle', e.m)
  e.strike = 1
  e.tell = 0
  e.recover = hit ? 0.29 : 0.64
  e.timer = 1.42
  e.lastCut = a
  e.cut = null
}
