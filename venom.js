// The fork is committed at windup. Shots can be intercepted or reflected
// independently, and neither landing point tracks the player after launch.
export const venomRadius = 2.24
// Local muzzle at full extension. Shared by the vertex shader and shot solver.
export const nozzle = { x: 1.24, y: 1.52, z: 0.88 }
// The first round in the pair leaves the positive local X socket. Track
// the moving targets separately so no hit can bend a committed trajectory.
export function trackGlands(e) {
  const [a, b] = e.spit
  const yaw = Math.atan2(a.fork.end.x + b.fork.end.x - 2 * e.m.x, a.fork.end.z + b.fork.end.z - 2 * e.m.z)
  const x = Math.sin(yaw),
    z = Math.cos(yaw)
  const u = Math.min(1, e.tell / 0.8),
    ready = u * u * (3 - 2 * u),
    lift = Math.sin(Math.PI * e.tell)
  e.spitYaw = yaw
  for (let i = 0; i < 2; i++) {
    const gland = e.glands[i]
    gland.hidden = e.tell < 0.2
    const { local } = gland
    local.set(
      (1 - 2 * i) * (0.31 + (nozzle.x - 0.31) * ready),
      1.24 + (nozzle.y - 1.24 + 0.21 * lift) * ready,
      0.79 + (nozzle.z - 0.79 - 0.36 * lift) * ready,
    )
    gland.m
      .set(local.x * z + local.z * x, local.y, local.z * z - local.x * x)
      .multiplyScalar(e.size)
      .add(e.m)
  }
}
export function venomFloor(m, spans, level) {
  let y = level(m),
    deck = null
  for (const b of spans)
    if (b.h > y && b.h <= m.y + 0.015 && Math.abs(m.x - b.x) <= b.w && Math.abs(m.z - b.z) <= b.d) {
      y = b.h
      deck = b
    }
  return { y, deck }
}
export function splitSpit(g, e, side, spans, level, clear) {
  const length = e.m.distanceTo(g.p)
  if (length < 5 || length > 35) return false
  const time = Math.max(0.56, Math.min(1.46, length / 19))
  const lead = g.vel.clone()
  lead.y = 0
  lead.multiplyScalar(0.52 * time + Math.min(0.43, Math.max(0, e.timer))).clampLength(0, 7)
  const center = g.p.clone().add(lead)
  const forward = center.clone().sub(e.m)
  forward.y = 0
  if (forward.lengthSq() < 1) return false
  forward.normalize()
  const across = forward.clone().set(-forward.z, 0, forward.x)
  const floor = venomFloor(g.p, spans, level)
  const pair = []
  for (const s of [-1, 1]) {
    const end = center.clone().addScaledVector(side, s * 3.62)
    const { y, deck } = venomFloor(end, spans, level)
    if (!!floor.deck !== !!deck || Math.abs(y - floor.y) > 2.6) return false
    end.y = y + 0.12
    const m = e.m
      .clone()
      .addScaledVector(across, nozzle.x * s * e.size)
      .addScaledVector(forward, nozzle.z * e.size)
    m.y += nozzle.y * e.size
    if (!clear(e.m, m) || !clear(m, end)) return false
    pair.push({
      m,
      dir: end.clone().sub(m).divideScalar(time),
      life: time,
      type: 2,
      radius: 0,
      power: 12,
      fork: { end, time, height: deck ? y : 0 },
    })
  }
  e.glands = pair.map(() => ({
    m: e.m.clone(),
    local: e.m.clone(),
    growth: 0.85 * e.size,
    broken: false,
    hidden: true,
  }))
  return pair
}
export function poisonAt(a, p, spans, level) {
  const radius = a.radius * Math.min(1, (3.15 - a.age) * 4)
  if ((p.x - a.m.x) ** 2 + (p.z - a.m.z) ** 2 >= radius ** 2) return false
  const support = venomFloor(p, spans, level)
  return (support.deck?.h || 0) === (a.height || 0) && p.y >= support.y && p.y < support.y + 2.13
}
