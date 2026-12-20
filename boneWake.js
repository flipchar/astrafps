// The inlaid eye faces north. Its collision disc and the animated iris
// share the exact same plane, even at shallow angles down the terrace.
export const fossilEye = { x: -184.02, y: 12, z: -245.29, radius: 0.86 }
export const wake = {
  start: -174,
  end: -246,
  z: -252,
  width: 5.25,
  speed: 32,
  delay: 0.24,
  cooldown: 12,
  spacing: 4.5,
  launchWindow: 0.95,
  landing: { x: -214, y: 6, z: -252 },
}
export function catchWake(g, wish) {
  const { p, fossil } = g
  if (!fossil?.active || !g.ground || wish.x > -0.85) return null
  const age = g.time - fossil.last
  if (
    age > wake.launchWindow ||
    p.x > wake.start + 4 ||
    p.x < fossil.bridge.x - fossil.bridge.w ||
    Math.abs(p.z - wake.z) > fossil.bridge.d ||
    Math.abs(p.y - fossil.bridge.h - 1.65) > 0.12
  )
    return null
  // Give the crest a head start even when dashing straight after the shot.
  const target = wake.landing
  const arrival = wake.delay + (wake.start - target.x) / wake.speed + 0.18
  return { target, left: Math.max(arrival - age, (p.x - target.x) / wake.speed), wake: true }
}
export function eyeHit(o, d, limit) {
  if (d.z <= 0) return Infinity
  const t = (fossilEye.z - o.z) / d.z
  if (t < 0 || t > limit) return Infinity
  const x = o.x + t * d.x - fossilEye.x,
    y = o.y + t * d.y - fossilEye.y
  return x * x + y * y <= fossilEye.radius ** 2 ? t : Infinity
}
export const crestX = (age) => wake.start - wake.speed * (age - wake.delay)
export function wakeFloor(terrain, bridge, x, z) {
  if (x >= bridge.x - bridge.w && x <= bridge.x + bridge.w && Math.abs(z - bridge.z) <= bridge.d)
    return bridge.h
  return terrain(x, z)
}
export function releaseWake(g, fx) {
  const b = g.fossil
  if (g.time - b.last < wake.cooldown) return
  b.last = g.time
  b.active = true
  b.next = 0
  fx('awaken', b.center)
}
export function advanceWake(g, terrain, damage, fx) {
  const b = g.fossil
  if (!b.active) return
  const x = crestX(g.time - b.last)
  if (x > wake.start) return
  if (x < wake.end - 2.5) {
    b.active = false
    return
  }
  if (x <= wake.start - b.next * wake.spacing) {
    const note = b.next++
    if (note % 2 === 0) {
      const u = wake.start - note * wake.spacing
      fx('boneChime', b.center.clone().set(u, wakeFloor(terrain, b.bridge, u, wake.z) + 1, wake.z), note / 2)
    }
  }
  // The crest has thickness, so a moving monster can overlap it for
  // several ticks. Use the activation time to count a single impact.
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.lastWake === b.last) continue
    const m = e.m
    if (
      m.x > wake.start + 2 ||
      m.x < wake.end - 2 ||
      Math.abs(m.x - x) > 2 ||
      Math.abs(m.z - wake.z) > wake.width
    )
      continue
    const floor = wakeFloor(terrain, b.bridge, m.x, m.z)
    if (m.y < floor || m.y > floor + 5.25) continue
    e.lastWake = b.last
    const source = b.center.clone().set(m.x + 1.6, floor + 0.15, m.z)
    fx('boneStrike', m.clone())
    damage(e, 82, -6, source)
  }
}
