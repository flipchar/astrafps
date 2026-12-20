// Sample each impulse at presentation time. Two renders of the same
// simulation instant must give the same view, including an F8 capture.
// Yaw belongs entirely to look input.
export function cameraMotion() {
  const impulses = Array.from({ length: 12 }, () => ({ start: -Infinity, pitch: 0, roll: 0, drop: 0 }))
  let next = 0,
    lean = 0
  const pose = { pitch: 0, roll: 0, drop: 0 }
  function reset() {
    lean = next = 0
    for (const a of impulses) a.start = -Infinity
  }
  function kick(time, pitch, roll = 0, drop = 0) {
    const a = impulses[next]
    next = (next + 1) % impulses.length
    a.start = time
    a.pitch = pitch
    a.roll = roll
    a.drop = drop
  }
  function strafe(x, dt) {
    lean += (x - lean) * (1 - Math.exp(-dt * 24))
  }
  function sample(time, motion) {
    let pitch = 0,
      roll = 0,
      drop = 0
    for (const a of impulses) {
      const age = time - a.start
      if (age <= 0 || age >= 0.36) continue
      // A soft attack peaks at 42 ms and settles without oscillating.
      const u = age / 0.042
      const weight = u * u * Math.exp(2 - 2 * u)
      pitch += a.pitch * weight
      roll += a.roll * weight
      drop += a.drop * weight
    }
    pose.pitch = motion * Math.max(-0.021, Math.min(0.021, pitch))
    pose.roll = motion * (Math.max(-0.011, Math.min(0.011, roll)) - 0.018 * lean)
    pose.drop = motion * Math.min(0.15, drop)
    return pose
  }
  return { reset, kick, strafe, sample }
}
