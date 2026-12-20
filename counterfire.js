import { Vector3 } from 'three'

export const storageTime = 8
export function capacitors(blocks) {
  return blocks
    .filter((b) => b.screen)
    .map((b) => ({ b, until: -Infinity, flash: -Infinity, spent: -Infinity }))
}

// Match only the first solid face found by the normal weapon trace.
// Charges live on the run so restarting the level cannot leave a hot shield.
export function screenAt(g, origin, dir, t, rayBox) {
  if (!Number.isFinite(t)) return
  const x = origin.x + dir.x * t
  for (const a of g.screens) {
    if (Math.abs(x - a.b.x) > a.b.w + 0.001) continue
    if (rayBox(origin, dir, a.b) === t) return a
  }
}
export function absorb(g, a, shot, fx) {
  const b = a.b
  // A glancing hit on the narrow rim can cross the centre plane.
  const sign = -Math.sign(shot.dir.x) || Math.sign(shot.m.x - b.x) || 1
  const ready = g.time >= a.until
  a.side = sign
  a.until = g.time + storageTime
  if (g.time - a.flash > 0.085) {
    a.flash = g.time
    fx('shieldPing', shot.m.clone(), ready ? 1 : 0)
  }
}
export function discharge(g, a, w, clear, damage, fx) {
  if (!a || a.until <= g.time) return
  const { b, side } = a
  const eye = new Vector3(b.x + side * (b.w + 0.09), b.bottom + 1.62, b.z)
  const targets = []
  for (const e of g.enemies) {
    if (e.hp <= 0 || (e.m.x - eye.x) * side <= 0) continue
    const d = e.m.distanceToSquared(eye)
    if (d <= 44 ** 2 && clear(eye, e.m)) targets.push({ e, d })
  }
  if (!targets.length) return
  targets.sort((a, b) => a.d - b.d)
  a.until = -Infinity
  a.spent = g.time
  fx('shieldReply', eye, side)
  for (const { e } of targets.slice(0, 3)) {
    fx('spectrum', eye, e.m.clone(), b.x < 0 ? 0 : 2)
    damage(e, 72, w, eye)
  }
}
