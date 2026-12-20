// Seconds on the simulation clock. Damage can interrupt the visual
// reveal but must never advance a monster's attack timer.
export const attackDelay = 0.52
export const sealDuration = 0.34
export function interrupted(e) {
  return e.age < attackDelay && e.type !== 5
}

// Evaluate the spiral from elapsed simulation time, independent of the
// number of frames drawn. Offset the two arms by half a revolution.
export function splinter(out, center, right, phase, reach, u) {
  const t = Math.max(0, Math.min(1, u))
  const radius = reach * (1 - t * t) * (1 + 0.12 * Math.sin(phase * 3 + t * 7))
  const angle = phase + t * (1.9 + t * 2.7)
  const x = radius * Math.cos(angle),
    y = radius * Math.sin(angle)
  const z = radius * 0.29 * Math.sin(phase * 4 + t * 6)
  out.set(center.x + x * right.x - z * right.z, center.y + y, center.z + x * right.z + z * right.x)
  return out
}
