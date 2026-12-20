export const blastRadius = 5.8
export function arcPoint(shell, t, out) {
  out.lerpVectors(shell.start, shell.end, t)
  out.y += shell.lift * 4 * t * (1 - t)
  return out
}
// Solve for time of flight before firing. Limit the estimate to a running
// stride so a short dash doesn't send the round across the level.
export function lob(e, g, spans, level, clear) {
  const start = e.m.clone()
  start.y += 1.25
  if (!clear(e.m, start)) return
  const speed = g.vel ? Math.hypot(g.vel.x, g.vel.z) : 0
  if (speed > 1) {
    const velocity = g.vel
      .clone()
      .setY(0)
      .multiplyScalar(Math.min(1, 12.8 / speed))
    const aim = g.p.clone()
    for (let i = 0; i < 3; i++) {
      const time = Math.min(1.55, flight(start.distanceTo(aim)))
      aim.copy(g.p).addScaledVector(velocity, time)
      aim.y = level(aim) + 1.65
    }
    // Don't predict around a blind corner or under the runner's deck.
    aim.y = Math.max(aim.y, g.p.y)
    if (clear(g.p, aim)) {
      const round = plan(start, aim, spans, level, clear)
      if (round) return round
    }
  }
  return plan(start, g.p.clone(), spans, level, clear)
}

const flight = (range) => 1.04 + range * 0.012

// Commit to a landing site at launch. Try a flatter arc under a low vault.
// The path is sampled once against the same walls, decks and slopes as shots.
function plan(start, end, spans, level, clear) {
  let floor = level(end),
    deck = false
  for (const b of spans)
    if (Math.abs(end.x - b.x) < b.w && Math.abs(end.z - b.z) < b.d && end.y >= b.h + 1.58 && b.h > floor) {
      floor = b.h
      deck = true
    }
  end.y = floor + 0.17
  const range = start.distanceTo(end)
  const shell = {
    start,
    end,
    m: start.clone(),
    age: 0,
    duration: flight(range),
    deck,
    marker: {},
    timer: {},
  }
  const prev = start.clone(),
    next = start.clone()
  for (const height of [Math.min(14, 5 + range * 0.19), 3.7, 1.25]) {
    shell.lift = height
    prev.copy(start)
    for (let i = 1; i <= 24; i++) {
      arcPoint(shell, i / 24, next)
      if (!clear(prev, next)) break
      if (i === 24) return shell
      prev.copy(next)
    }
  }
}
export function barrage(g, dt, clear, hurt, damage, fx) {
  for (let i = g.shells.length - 1; i >= 0; i--) {
    const s = g.shells[i]
    s.age += dt
    if (!s.warned && s.duration - s.age < 0.49) {
      s.warned = true
      if (g.p.distanceTo(s.end) < 9) fx('incoming', s.end)
    }
    arcPoint(s, Math.min(1, s.age / s.duration), s.m)
    if (s.age < s.duration) continue
    g.shells.splice(i, 1)
    fx('detonate', s.end)
    const inside = (m) =>
      Math.abs(m.y - s.end.y) < 3.05 &&
      Math.hypot(m.x - s.end.x, m.z - s.end.z) < blastRadius &&
      clear(s.end, m)
    if (inside(g.p)) hurt(22, s.end)
    for (const a of g.enemies) if (a.hp > 0 && a.type !== 5 && inside(a.m)) damage(a, 70, -4, s.end)
  }
}
