export const pulseReach = 18,
  pulseDuration = 0.64,
  pulseStart = 3.35
export function beaconPulse(g, clear, daze, fx) {
  const j = g.journey,
    pulse = j.pulse
  const age = g.time - pulse.time
  const radius = pulseStart + (pulseReach - pulseStart) * Math.min(1, age / pulseDuration)
  const { center, hit } = pulse
  const exposed = (m) =>
    (m.x - center.x) ** 2 + (m.z - center.z) ** 2 <= radius ** 2 &&
    Math.abs(m.y - center.y) < 9 &&
    clear(center, m)
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.type === 5 || hit.has(e) || !exposed(e.m)) continue
    hit.add(e)
    if (!(e.dazed >= 0.92)) daze(e, 0.92)
    // Part the crowd on the inner disc along the normal to the approach.
    // Use ordinary collision-tested recoil, never teleport a target.
    if (!e.perch && !e.vault && !e.tumble && Math.hypot(e.m.x - center.x, e.m.z - center.z) <= pulseStart) {
      const dir = center.clone().set(-g.vel.z, 0, g.vel.x)
      if (dir.lengthSq() < 0.01) dir.set(0, 0, 1)
      dir.normalize()
      if (dir.x * (e.m.x - center.x) + dir.z * (e.m.z - center.z) < 0) dir.negate()
      e.recoil = { dir, left: 0.25 }
    }
  }
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const b = g.shots[i]
    if (b.type < 0 || b.returned || !exposed(b.m)) continue
    fx('deflect', b.m)
    g.shots.splice(i, 1)
  }
  if (age >= pulseDuration) j.pulse = null
}
