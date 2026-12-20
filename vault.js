// Fangs spring vertically outside a walkway and then pounce onto a fixed
// patch of deck. Check the same path we animate before committing.
const { abs, min, max, sign } = Math
const clip = (x, r) => min(r, max(-r, x))
const rise = 0.64
export const vaultDuration = 1.18
export const clawReach = 2.3
// Resolve the entire shell first. A lethal shot uses the ordinary death
// animation. A glancing pellet or a hit before liftoff leaves the arc intact.
export function breakVault(e, origin, fx) {
  const a = e.vault
  if (!a || e.hp <= 0 || e.guard || (a.gap ? a.progress <= 0.32 : e.m.y - a.from.y < 0.35)) return
  const velocity = e.m.clone().sub(origin)
  velocity.y = 0
  velocity.normalize().multiplyScalar(5.2)
  e.tumble = { velocity, elapsed: 0, spin: (e.patrol || 0) % 2 ? 1 : -1 }
  e.deck = e.vault = null
  e.gait = e.tell = e.strike = 0
  fx('breakVault', e.m)
}
export function tumbleStep(e, dt, spans, level, move, daze, fx) {
  const a = e.tumble,
    m = e.m
  const height = e.size * 1.39
  // Integrate with bounded steps so a thin catwalk can catch the fall.
  const n = Math.ceil(dt * 120),
    h = dt / n,
    delta = m.clone()
  for (let i = 0; i < n; i++) {
    const foot = m.y - height
    a.elapsed += h
    delta.copy(a.velocity).multiplyScalar(h)
    move(m, delta, e.size * 0.73, foot)
    a.velocity.multiplyScalar(Math.exp(-4.2 * h))
    m.y -= h * (6 + 28 * (a.elapsed - h * 0.5))
    let floor = level(m),
      deck = null
    for (const b of spans) {
      // Use the body's movement radius at floor contact as well. If a
      // foot clips a lip, catch it before the wall solver sees an overlap.
      const r = e.size * 0.73
      if (b.h > foot + 0.01 || b.h <= floor || abs(m.x - b.x) > b.w + r || abs(m.z - b.z) > b.d + r) continue
      floor = b.h
      deck = b
    }
    if (m.y > floor + height) continue
    m.y = floor + height
    if (deck) {
      m.x = deck.x + clip(m.x - deck.x, deck.w - 0.01)
      m.z = deck.z + clip(m.z - deck.z, deck.d - 0.01)
    }
    e.deck = deck
    e.tumble = null
    e.nextVault = e.age + 2.25
    daze(e, max(e.dazed || 0, 0.86))
    fx('dropClaws', m)
    return
  }
}
function sample(out, a, u) {
  if (a.gap) {
    const t = max(0, (u - 0.32) / 0.68)
    out.lerpVectors(a.from, a.to, t)
    out.y += a.lift * t * (1 - t) - 0.23 * Math.sin(Math.PI * min(1, u / 0.32))
    return out
  }
  if (u < rise) {
    const t = u / rise
    out.copy(a.from)
    out.y += (a.apex - a.from.y) * t * (2 - t)
  } else {
    const t = (u - rise) / (1 - rise)
    out.lerpVectors(a.from, a.to, t)
    out.y = a.apex - (a.apex - a.to.y) * t * t
  }
  return out
}
function approach(e, p, b, level, clear) {
  const m = e.m,
    // At the eastern end of Marrow Bridge the long edges run into
    // walls. Climb from open water beyond the short edge instead.
    across = b.w > b.d && !(b.marrow && m.x > -153)
  const axis = across ? 'z' : 'x',
    long = across ? 'x' : 'z'
  const half = across ? b.d : b.w,
    length = across ? b.w : b.d
  const side = sign(m[axis] - b[axis]) || (e.patrol % 2 ? 1 : -1)
  const edge = m.clone(),
    peak = m.clone(),
    end = m.clone()
  const closest = clip(m[long] - b[long], length - 1.6)
  for (const shift of [0, 4, -4, 8, -8, 12, -12]) {
    for (const s of [side, -side]) {
      edge[axis] = b[axis] + s * (half + 1.35)
      edge[long] = b[long] + clip(closest + shift, length - 1.6)
      edge.y = level(edge) + 1.39 * e.size
      if (!clear(m, edge, 0.57)) continue
      peak.copy(edge)
      peak.y = b.h + 4.8
      if (!clear(edge, peak, 0.68)) continue
      // Leave the actual landing short of the far rail.
      end.copy(p)
      end[axis] = b[axis] + clip(p[axis] - b[axis] + 1.4 * s, half - 1.35)
      if (b.marrow && !across) end.x = b.x + b.w - Math.min(4.5, b.x + b.w - end.x)
      end[long] = b[long] + clip(edge[long] + clip(p[long] - edge[long], 6) - b[long], length - 1.35)
      end.y = b.h + 1.39 * e.size
      const arc = {
        edge,
        from: edge,
        to: end,
        deck: b,
        elapsed: 0,
        apex: peak.y,
        marker: {},
        progress: 0,
      }
      const next = peak.clone()
      let safe = true
      for (let i = 1; i <= 5; i++) {
        sample(next, arc, rise + ((1 - rise) * i) / 5)
        if (!clear(peak, next, 0.76)) {
          safe = false
          break
        }
        peak.copy(next)
      }
      if (safe) return arc
    }
  }
}
// Reserve a patch only at takeoff. While running up, a Fang can still be
// interrupted or killed and must not hold up the others. Live arcs are
// the reservations, so killing an airborne attacker frees its lane.
function chooseLanding(e, a, enemies, clear) {
  const b = a.deck
  const axis = b.w > b.d ? 'x' : 'z'
  const half = (axis === 'x' ? b.w : b.d) - 1.35
  const original = a.to[axis]
  const side = Math.sign(a.from[axis] - original) || (e.patrol % 2 ? 1 : -1)
  const close = []
  for (const other of enemies) {
    if (other === e || other.hp <= 0) continue
    const jump = other.vault
    if (jump && jump.to.distanceToSquared(a.to) < 12 ** 2) {
      if (jump.elapsed < (jump.from.distanceToSquared(a.from) < 2.6 ** 2 ? 0.49 : 0.27)) return false
      close.push(jump.to)
    } else if (!jump && other.deck === b && other.m.distanceToSquared(a.to) < 9 ** 2) close.push(other.m)
  }
  if (!close.length) return true
  const next = a.from.clone(),
    last = a.from.clone()
  for (const lane of [0, 1, -1, 2, -2]) {
    a.to[axis] = original + lane * side * 2.85
    if (abs(a.to[axis] - b[axis]) > half || abs(a.to[axis] - a.from[axis]) > 7.5) continue
    if (close.some((m) => m.distanceToSquared(a.to) < 2.65 ** 2)) continue
    if (!lane) return true
    // The approach checked the central dive. Validate each alternate
    // arc against the same slabs, columns and gate geometry.
    sample(last, a, rise)
    let safe = true
    for (let i = 1; i <= 5; i++) {
      sample(next, a, rise + ((1 - rise) * i) / 5)
      if (!clear(last, next, 0.76)) {
        safe = false
        break
      }
      last.copy(next)
    }
    if (safe) return true
  }
  a.to[axis] = original
  return false
}
export function approachVault(e, p, b, dt, level, clear, move, fx, enemies) {
  if (e.nextVault > e.age && e.runup?.deck !== b) return false
  if (!e.runup || e.runup.deck !== b || e.nextVault <= e.age) {
    e.runup = approach(e, p, b, level, clear)
    e.nextVault = e.age + 0.27
  }
  const a = e.runup
  if (!a) return false
  const m = e.m,
    step = a.edge.clone().sub(m)
  step.y = 0
  if (step.lengthSq() > 0.0025) {
    step.clampLength(0, 6.6 * dt)
    move(m, step, e.size * 0.73, 0)
    m.y = level(m) + 1.39 * e.size
    e.stride += dt * 16
    e.gait = 1
    return true
  }
  // Snap only after the actual run to the takeoff point.
  if (a.retry > e.age) return true
  if (!chooseLanding(e, a, enemies, clear)) {
    a.retry = e.age + 0.06
    e.gait = 0
    return true
  }
  m.copy(a.edge)
  a.from = m.clone()
  e.vault = a
  e.runup = null
  e.gait = 0
  fx('claws', m)
  return true
}
export function crossGap(e, edge, clear, fx, neighbors = []) {
  if (e.retryGap > e.age) return false
  const deck = edge.landing
  const from = e.m.clone()
  const to = from.clone()
  to[edge.axis] = edge.end
  to[edge.side] = max(edge.lo, min(edge.hi, from[edge.side]))
  to.y += deck.h - e.deck.h
  // Extra height over the higher lip keeps claws clear of the bridge trim.
  const lift = edge.lift ?? 10.4 + 1.4 * abs(to.y - from.y)
  const arc = { from, to, deck, lift, gap: true, elapsed: 0, progress: 0, marker: {}, wake: {} }
  const last = from.clone(),
    next = last.clone()
  // Keep the side order of the pack. Try the outside rail before
  // crossing a packmate's trajectory, and stagger the launch sounds.
  const reserved = [],
    occupied = []
  for (const other of neighbors) {
    if (other === e || other.hp <= 0) continue
    const jump = other.vault
    if (jump && jump.to.distanceToSquared(to) < 12 ** 2) {
      if (jump.elapsed < 0.32) {
        e.retryGap = e.age + 0.32 - jump.elapsed
        return false
      }
      reserved.push(jump.to)
    } else if (!jump && other.deck === deck && other.m.distanceToSquared(to) < 9 ** 2) occupied.push(other.m)
  }
  const side = edge.side,
    center = to[side]
  const outer = center < edge[side] ? edge.lo : edge.hi
  const inner = outer === edge.lo ? edge.hi : edge.lo
  const lanes = [center, outer, inner, edge[side]]
  // A guard standing on a narrow lip should never block pursuit forever.
  for (const avoid of occupied.length ? [true, false] : [false]) {
    lane: for (const x of lanes) {
      if (abs(x - center) > 4.5) continue
      to[side] = x
      if (reserved.some((m) => m.distanceToSquared(to) < 3.05 ** 2)) continue
      if (avoid && occupied.some((m) => m.distanceToSquared(to) < 2.4 ** 2)) continue
      last.copy(from)
      for (let i = 1; i <= 8; i++) {
        sample(next, arc, 0.32 + (0.68 * i) / 8)
        if (!clear(last, next, 0.66)) continue lane
        last.copy(next)
      }
      e.vault = arc
      e.gait = 0
      fx('claws', e.m)
      return true
    }
  }
  e.retryGap = e.age + 0.06
  return false
}
export function vaultStep(e, p, dt, clear, fx, hurt) {
  const a = e.vault,
    u = min(1, (a.elapsed += dt) / vaultDuration)
  if (a.gap && a.progress < 0.32 && u >= 0.32) fx('bound', a.from)
  a.progress = u
  sample(e.m, a, u)
  e.tell = u
  if (u < 1) return
  e.vault = null
  e.deck = a.deck
  e.tell = 0
  e.strike = 1
  e.timer = 0.86
  e.nextVault = e.age + 2
  fx('rake', e.m)
  if (p.distanceToSquared(e.m) < clawReach ** 2 && clear(e.m, p)) hurt(14, a.from)
}
