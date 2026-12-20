// The Fang turns toward the player every tick. Forecast that pursuit for
// the length of one windup. A straight-line intercept overstates its
// ability to catch a player strafing across its nose.
export const runSpeed = 6.25
export const swipeReach = 1.78
export const swipeLead = 0.265
export const armTime = 0.37

export function swipeTime(e, g, distance) {
  const { p, vel } = g
  const wait = Math.max(0, e.timer)
  if (wait > armTime || distance > swipeReach + armTime * (runSpeed + Math.abs(vel.x) + Math.abs(vel.z)))
    return Infinity
  const height = p.y - e.m.y
  if (g.ground && Math.abs(height) >= 1.9) return Infinity
  if (!vel.x && !vel.z && g.ground) {
    const time = Math.max(wait, (distance - swipeReach) / runSpeed)
    return time <= armTime && time >= g.dashTime ? time : Infinity
  }
  let dx = p.x - e.m.x,
    dz = p.z - e.m.z
  const dt = 1 / 60
  let previous = distance
  for (let i = 0; i * dt <= armTime; i++) {
    const time = i * dt
    const dy = g.ground ? height : height + vel.y * time - 14 * time * time
    if (distance < swipeReach && Math.abs(dy) < 1.9) {
      // A claw hitting during the dash spends the attack on empty air.
      if (time >= wait) {
        // Interpolate the crossing for smooth motion on displays faster
        // than the prediction samples, respecting the recovery timer.
        const crossing =
          previous > swipeReach ? time - (dt * (swipeReach - distance)) / (previous - distance) : time
        const contact = Math.max(wait, crossing)
        return contact < g.dashTime ? Infinity : contact
      }
    } else if (distance > 0) {
      const step = Math.min((runSpeed * dt) / distance, 1)
      dx -= dx * step
      dz -= dz * step
    }
    previous = distance
    dx += vel.x * dt
    dz += vel.z * dt
    distance = Math.sqrt(dx * dx + dz * dz)
  }
  return Infinity
}
