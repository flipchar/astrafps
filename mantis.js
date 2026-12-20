import { MathUtils, Vector3, CatmullRomCurve3 } from 'three'
export const bowDraw = 0.96,
  lanceSpeed = 56

// A 10.4 m/s jump clears the dart's radius for about half a second.
// The final signal belongs to the mark even when the bolt is in flight.
export const vaultCue = 0.49
export function cueWing(lead, left, g, fx) {
  if (!lead || lead.signaled || left > vaultCue || left <= 0) return
  lead.signaled = true
  if (g.ground && Math.abs(g.p.y - lead.floor - 1.65) < 0.12 && g.p.distanceToSquared(lead.goal) < 9 ** 2)
    fx('bowLift', lead.goal)
}

// Commit a single wing to the runner's line. The torso and other wing
// keep the current position covered. Never track once the bow opens.
export function leadRunner(e, g, clear) {
  const { p, vel } = g
  const b = e.perch
  if (!g.ground || Math.abs(p.y - b.h - 1.65) > 0.1) return
  const inside = (a, lane, margin = 0) =>
    Math.abs(a.x - lane.x) <= lane.w - margin && Math.abs(a.z - lane.z) <= lane.d - margin
  const lane = b.pass
    ? { x: Math.sign(p.x) * 75.5, z: -340, w: 20.5, d: 5 }
    : b.lanes?.find((a) => inside(p, a))
  if (!lane || !inside(p, lane) || (b.pass && p.x * b.x <= 0)) return
  const northSouth = lane.d > lane.w
  const speed = Math.abs(northSouth ? vel.z : vel.x)
  if (speed < 6 || speed > 13) return
  const side = Math.sign((e.lock.z - e.m.z) * vel.x - (e.lock.x - e.m.x) * vel.z)
  const wing = e.ports.find((a) => a.side === side)
  if (!wing) return
  const goal = e.lock.clone()
  // Solve time of flight from the stationary perch after the draw.
  for (let i = 0; i < 6; i++) {
    const dt = bowDraw + goal.distanceTo(e.m) / lanceSpeed
    goal.x = p.x + vel.x * dt
    goal.z = p.z + vel.z * dt
  }
  // A corner is cover. Commit only to a straight run on the same slab.
  if (!inside(goal, lane, 0.15) || (!b.lanes && Math.abs(goal.z + 340) > 4.65) || !clear(e.m, goal)) return
  wing.target.copy(goal)
  wing.lead = { floor: b.h, goal, flight: goal.distanceTo(e.m) / lanceSpeed, lane, northSouth }
  return wing
}

// Follow a change of floor around one of the two open lips of the
// Emberline. Never interrupt a committed draw to chase the player's aim.
export function bankPosition(a, t, out) {
  return a.curve.getPointAt(t * t * (3 - 2 * t), out)
}
export function bankFlight(e, p, dt, fx) {
  const { m, perch: b } = e
  if (!e.bank) {
    const change = e.below ? p.y > b.h + 1 : p.y < b.bottom - 3
    e.switchTime =
      change && Math.abs(p.x - b.x) < 43 && Math.abs(p.z - b.z) < 16 ? (e.switchTime || 0) + dt : 0
    if (e.switchTime < 0.34) {
      if (!e.below) return false
      m.y += dt * 3 * (6.4 + 0.49 * Math.sin(e.age * 2) - m.y)
      return false
    }
    e.switchTime = 0
    const side = Math.sign(m.z - b.z) || 1
    const up = !!e.below
    const x = up ? m.x : b.x + (p.x > b.x + 6 ? 0 : 12)
    const point = (u, y, v) => new Vector3(u, y, b.z + v * side)
    const path = [
      point(b.x, 22.94, 5.84),
      point(b.x, 20.55, 6.99),
      point(b.x, 15.2, 6.94),
      point(b.x, 10.7, 5.7),
    ]
    if (x > b.x + 6) path.push(point(x - 5, 8, 2.1))
    if (up) path.reverse()
    path.unshift(m.clone())
    path.push(up ? point(b.x, 23, 2.4) : point(x, 6.4, 1.5))
    const curve = new CatmullRomCurve3(path)
    curve.arcLengthDivisions = 48
    e.bank = { up, side, t: 0, curve, trail: {} }
    fx('bank', m, up ? 1 : 0)
  }
  const a = e.bank
  a.t = Math.min(1, a.t + dt / 1.26)
  bankPosition(a, a.t, m)
  if (a.t === 1) {
    e.below = !a.up
    e.bank = null
    e.timer = Math.max(0.16, e.timer)
  }
  return true
}

// The stiff bow rotates about the two gold hinges. Match joints 22–23 in
// the actor shader so a shot during the draw follows the moving socket.
export function windBow(e) {
  const forward = e.lock.clone().sub(e.m).normalize()
  const right = new Vector3(forward.z, 0, -forward.x).normalize()
  const up = new Vector3().crossVectors(forward, right)
  const pull = MathUtils.smoothstep(e.tell, 0.04, 0.8)
  const angle = -1.08 + 1.16 * pull + 0.037 * Math.sin(e.age * 8.4)
  const x = 0.24 + 1.08 * Math.cos(angle)
  let y = 1.08 * Math.sin(angle)
  const strike = -0.34 * e.tell
  y += MathUtils.smoothstep(y, -0.4, 0.69) * (0.038 * Math.sin(e.age * 6.72) + strike * 0.29)
  const z =
    1.04 +
    MathUtils.smoothstep(1.32, 0.24, 2.2) * 0.21 * pull +
    MathUtils.smoothstep(y, -0.72, 0.56) * (0.325 * strike - 0.127 * Math.max(0, e.flash / 0.085) ** 2)
  for (const port of e.ports) {
    port.m
      .copy(e.m)
      .addScaledVector(right, port.side * x * e.size)
      .addScaledVector(up, y * e.size)
      .addScaledVector(forward, z * e.size)
    port.growth = 0.71
    port.hidden = e.tell < 0.32
  }
}
export function armBow(e, distance) {
  const spread = Math.min(4.5, distance * 0.16)
  e.volley = [e.lock]
  e.ports = [-1, 1].map((offset) => {
    const target = e.lock.clone()
    if (e.below) {
      // The ground lane can be entered from either side. Spread in the
      // horizontal plane perpendicular to the shot, even across the lane.
      const dx = e.lock.x - e.m.x,
        dz = e.lock.z - e.m.z
      const length = Math.hypot(dx, dz)
      const gap = offset * spread * (Math.sign(dx) || 1)
      target.x -= length ? (gap * dz) / length : 0
      target.z += length ? (gap * dx) / length : gap
    } else target.z += offset * spread
    e.volley.push(target)
    return { target, side: -offset * (Math.sign(e.lock.x - e.m.x) || 1), m: new Vector3() }
  })
  windBow(e)
}
export function breakPort(e, port, fx) {
  port.broken = true
  e.volley = e.volley.filter((t) => t !== port.target)
  fx('splinter', port.m.clone())
}
export function bowMask(e) {
  let mask = 0
  if (e.lock && e.ports) for (const port of e.ports) if (!port.broken) mask += port.side < 0 ? 1 : 2
  return mask
}
