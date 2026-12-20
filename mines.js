import { Vector3 } from 'three'
import { attackDelay } from './arrival.js'
import { track, trackLength } from './tram.js'

export const mineReach = 4.65,
  deckFuse = 1.04
export function attachMine(m, car) {
  return m.set(car.x, car.h + 0.78, car.z - 3.85)
}
const airtime = 0.56
// One chance per departure. Commit the nearest unoccupied Wisp to the
// throw. Killing it or interrupting the windup leaves the track clear.
export function sabotage(g, dt, clear, fx) {
  const c = g.tram
  if (c.checked || !c.ride) return
  if (c.thrower == null) {
    if (c.start === null && g.p.z > 119) return
    let range = 26 ** 2
    for (const e of g.enemies) {
      if (
        e.type !== 1 ||
        e.hp <= 0 ||
        e.age < attackDelay ||
        e.dazed > 0 ||
        e.frozen > 0 ||
        e.storm ||
        e.helix ||
        e.shrike
      )
        continue
      const d = e.m.distanceToSquared(g.p)
      if (d < range && clear(e.m, g.p)) {
        range = d
        c.thrower = e.patrol
      }
    }
    if (c.thrower == null || (c.start !== null && g.time - c.start > 0.24)) {
      c.checked = true
      return
    }
    c.priming = g.time
  }
  const wisp = g.enemies.find((e) => e.patrol === c.thrower)
  if (!wisp || wisp.hp <= 0 || wisp.dazed > 0 || wisp.frozen > 0 || !clear(wisp.m, g.p)) {
    c.checked = true
    return
  }
  if (c.start === null) return
  const elapsed = g.time - c.priming
  if (g.time - c.start < 0.24 || elapsed < 0.36) {
    wisp.tell = Math.min(1, elapsed / 0.43)
    wisp.timer = Math.max(0.2, wisp.timer)
    return
  }
  c.checked = true
  const u = Math.min(1, (g.time - c.start + airtime - dt) / 3.6)
  const { x, z } = track(trackLength * u * u * (3 - 2 * u))
  const m = wisp.m.clone()
  const end = attachMine(new Vector3(), { x, z, h: c.h })
  if (!clear(m, end)) return
  g.mines.push({
    m,
    origin: m.clone(),
    end,
    velocity: new Vector3(),
    age: 0,
    phase: 'lob',
    timer: airtime,
    side: 1,
  })
  wisp.strike = 1
  wisp.timer = 2.3
  fx('hatch', m.clone())
}

// Drift, lock with a visible fuse, then commit to the last observed position.
// The pair has staggered fuses so a single sideways sidestep needs timing.
export function layMines(g, e, fx) {
  const dir = g.p.clone().sub(e.m).normalize()
  const side = new Vector3(-dir.z, 0, dir.x).normalize()
  for (const s of [-1, 1]) {
    const m = e.m.clone()
    const velocity = dir
      .clone()
      .multiplyScalar(5)
      .addScaledVector(side, 6 * s)
    velocity.y -= 1.4
    g.mines.push({ m, velocity, age: 0, phase: 'drift', timer: s < 0 ? 0.45 : 0.92, side: s })
  }
  e.timer = 4.75
  e.strike = 1
  fx('hatch', e.m)
}
// The short fuse leads a runner. The long fuse punishes retreat.
// Commit once, before the warning starts. Don't turn after launch.
export const mineSpeed = 25
export function intercept(g, a, chest, level, clear) {
  const pace = Math.hypot(g.vel.x, g.vel.z)
  if (a.side >= 0 || !g.ground || pace < 6 || pace > 13.5) return
  const target = chest.clone()
  const height = chest.y - level(chest)
  // Only extrapolate the grade of the ground, never a floating deck.
  if (Math.abs(height - 1.12) > 0.1) return
  for (let i = 0; i < 8; i++) {
    const time = a.timer + target.distanceTo(a.m) / mineSpeed
    target.x = chest.x + g.vel.x * time
    target.z = chest.z + g.vel.z * time
    target.y = level(target) + height
  }
  const length = target.distanceTo(a.m)
  if (length > 27 || length < 2 || !clear(a.m, target) || !clear(chest, target)) return
  a.crossing = target
  a.aim = target.clone().sub(a.m).normalize()
  a.flight = length / mineSpeed + 0.055
  a.lane = {}
}
export function tickMines(g, dt, wall, clear, hurt, fx, level) {
  const chest = g.p.clone()
  chest.y -= 0.53
  for (let i = g.mines.length - 1; i >= 0; i--) {
    const a = g.mines[i]
    a.age += dt
    a.timer -= dt
    if (a.phase === 'lob') {
      const t = Math.min(1, a.age / airtime)
      const next = a.origin.clone().lerp(a.end, t)
      next.y += 14 * t * (1 - t)
      if (!clear(a.m, next)) {
        fx('popMine', a.m)
        g.mines.splice(i, 1)
        continue
      }
      a.m.copy(next)
      if (t < 1) continue
      a.phase = 'attached'
      a.timer = deckFuse
      a.aim = new Vector3()
      fx('prime', a.m.clone(), a.timer)
    }
    if (a.phase === 'attached') {
      const c = g.tram
      attachMine(a.m, c)
      if (a.timer <= 0) {
        if (a.m.distanceTo(chest) < mineReach && clear(a.m, chest)) hurt(20, a.m)
        fx('popMine', a.m)
        g.mines.splice(i, 1)
      }
      continue
    }
    let travel = dt
    const to = chest.clone().sub(a.m)
    const d = to.length()
    if (a.phase === 'drift') {
      if (a.timer <= 0 && d <= 8.4 && clear(a.m, chest)) {
        a.phase = 'lock'
        a.aim = to.normalize()
        a.timer = a.side < 0 ? 0.83 : 1.24
        intercept(g, a, chest, level, clear)
        a.velocity.setScalar(0)
        fx('prime', a.m, a.timer)
      } else if (a.age > 0.34) {
        const speed = Math.min(9, Math.max(0, d - 3) * 2.1)
        a.velocity.lerp(to.normalize().multiplyScalar(speed), 1 - Math.exp(-4.3 * dt))
      }
    } else if (a.phase === 'lock' && a.timer <= 0) {
      a.phase = 'rush'
      if (a.crossing) travel = -a.timer
      a.timer = a.flight ?? 0.54
      if (a.crossing) a.timer -= travel
      a.velocity.copy(a.aim).multiplyScalar(mineSpeed)
      fx('sting', a.m)
    }
    // Clip the last rush step at the fuse expiry. Otherwise a 30 Hz
    // update can carry the blast almost a metre past the marked endpoint.
    if (a.crossing && a.phase === 'rush' && a.timer < 0) travel = Math.max(0, travel + a.timer)
    const delta = a.velocity.clone().multiplyScalar(travel)
    const t = delta.lengthSq() > 0 ? wall(a.m, delta) : Infinity
    a.m.addScaledVector(delta, Math.min(1, Math.max(0, t - 0.02)))
    const gap = a.m.distanceTo(chest)
    const fired = a.phase === 'rush'
    if (t <= 1 || a.m.y < 0.21 || a.age > 7.5 || (fired && (gap < 1.05 || a.timer <= 0))) {
      if (fired && gap < 2.64 && clear(a.m, chest)) hurt(16, a.m)
      fx('popMine', a.m)
      g.mines.splice(i, 1)
    }
  }
}
// A mine intercepts a ray at its near surface, including when a monster
// behind it also intersects the shot. Tests use unit directions.
export function firstMine(mines, o, dir, limit, radius = 0.78) {
  let hit = null
  for (const a of mines) {
    const offset = a.m.clone().sub(o)
    const t = offset.dot(dir)
    const r = a.phase === 'attached' ? radius * 0.75 : radius
    const chord = r * r - offset.lengthSq() + t * t
    if (chord < 0 || t + Math.sqrt(chord) < 0) continue
    const near = Math.max(0, t - Math.sqrt(chord))
    if (near >= limit) continue
    limit = near
    hit = { a, near }
  }
  return hit
}
export function rupture(g, mine, weapon, clear, damage, fx) {
  const stack = [mine]
  while (stack.length) {
    const a = stack.pop()
    const idx = g.mines.indexOf(a)
    if (idx < 0) continue
    g.mines.splice(idx, 1)
    fx('rupture', a.m)
    for (const e of g.enemies) {
      const d = e.m.distanceTo(a.m)
      if (e.hp > 0 && d < 7 && clear(a.m, e.m)) damage(e, 94 - 9 * d, weapon, a.m)
    }
    for (const other of g.mines) if (other.m.distanceTo(a.m) < 6 && clear(a.m, other.m)) stack.push(other)
  }
}
