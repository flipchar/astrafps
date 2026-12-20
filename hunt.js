import { Vector3 } from 'three'
const { abs, min, max } = Math
const overlaps = (b, m, r) => abs(m.x - b.x) < b.w + r && abs(m.z - b.z) < b.d + r

// Steer around the narrow edge of an overhead slab. Climbing through
// the floor is never an option, even when the player drops mid-turn.
function flank(m, p, route, clear, level, e) {
  for (const b of route.local(m)) {
    if (!(b.walk || b.corona || b.ship || b.tailrace || (b.bottom && b.w >= 12)) || !overlaps(b, m, 1.9))
      continue
    const rising = m.y < b.bottom && p.y > b.h
    const falling = m.y > b.h && p.y < b.bottom
    if (!rising && !falling) continue
    const across = b.w > b.d,
      key = across ? 'z' : 'x',
      long = across ? 'x' : 'z'
    const reach = (across ? b.d : b.w) + 1.55
    const first = Math.sign(m[key] - b[key]) || e.side || (e.patrol % 2 ? 1 : -1)
    for (const side of [first, -first]) {
      const edge = m.clone()
      edge[key] = b[key] + side * reach
      const top = edge.clone()
      top.y = rising ? b.h + 4.4 : max(level(edge) + 1.3, b.bottom - 2)
      if (!clear(m, edge, 0.73) || !clear(edge, top, 0.73)) continue
      if (abs(edge[key] - m[key]) > 0.32) return edge
      return top
    }
    // A screen or pier occupies the nearest lip. Move parallel to it.
    const dir = new Vector3()
    dir[long] = Math.sign(p[long] - m[long]) || 1
    return dir.multiplyScalar(4).add(m)
  }
  return null
}
export function flyTo(m, aim, step, route, level, move) {
  const delta = aim.clone().sub(m).clampLength(0, step)
  move(m, delta, 0.69, m.y - 0.6)
  let y = max(level(m) + 1.2, m.y + delta.y)
  for (const b of route.local(m)) {
    if (!b.bottom || !overlaps(b, m, 0.68)) continue
    y = m.y >= b.h ? max(y, b.h + 0.75) : min(y, b.bottom - 0.75)
  }
  m.y = y
}
export function turnEdge(e, p, dt, route, level, clear, move) {
  const m = e.m
  // Recheck side clearance on a short cadence, keeping normal pursuit
  // responsive even when several patrols arrive under the bridge together.
  if (!(e.nextEdge > e.age) || (e.edge && e.edge.distanceToSquared(m) < 0.09)) {
    e.edge = flank(m, p, route, clear, level, e)
    e.nextEdge = e.age + 0.1
  }
  if (!e.edge) return false
  e.tell = 0
  e.deck = null
  flyTo(m, e.edge, dt * (e.shrike ? 11 : 6.5), route, level, move)
  return true
}
export function hunt(e, p, dt, route, level, clear, move, hurt, daze, fx, phasing) {
  const m = e.m
  e.side ??= e.patrol % 2 ? 1 : -1
  if (e.swoop) {
    const attack = e.swoop
    if (!attack.launched) {
      e.tell = min(1, e.tell + dt / 0.84)
      if (e.tell < 1) return
      attack.launched = true
      e.strike = 1
      e.tell = 0
      fx('plunge', m)
    }
    const next = m.clone().addScaledVector(attack.dir, dt * 34)
    if (!clear(m, next, 0.63) || next.y < level(next) + 0.76) {
      fx('crash', m)
      daze(e, 1.55)
      return
    }
    m.copy(next)
    if (m.distanceToSquared(p) < 2.28 ** 2 && clear(m, p) && !phasing) {
      hurt(19, attack.from)
      // Rebound along the clear approach so the wings do not engulf the
      // camera while the player is trying to line up a countershot.
      e.recoil = { dir: attack.dir.clone().negate(), left: 0.25 }
      daze(e, 1.05)
      return
    }
    attack.remaining -= dt * 34
    if (attack.remaining <= 0) {
      e.swoop = null
      e.side *= -1
      e.timer = 1.65
    }
    return
  }
  const visible = clear(m, p)
  const distance = m.distanceTo(p)
  if (visible && distance < 29 && distance > 3.5 && e.timer <= 0 && (m.y > p.y + 2.55 || e.timer < -1.1)) {
    const target = p.clone()
    e.swoop = { target, dir: target.clone().sub(m).normalize(), from: m.clone(), remaining: distance + 7 }
    e.tell = 0
    fx('shriek', m)
    return
  }
  let aim
  if (!visible) {
    if (turnEdge(e, p, dt, route, level, clear, move)) return
    aim = route.steer(m).multiplyScalar(5).add(m)
    aim.y = max(p.y + 3.6, level(m) + 3.6)
  } else {
    const d = p.clone().sub(m)
    d.y = 0
    d.normalize()
    aim = p.clone().addScaledVector(d, -11)
    aim.x += d.z * e.side * 6
    aim.z -= d.x * e.side * 6
    aim.y = max(level(m) + 4, p.y + 5.6 + Math.sin(e.age * 3))
  }
  flyTo(m, aim, dt * (visible ? 8.7 : 11), route, level, move)
}
