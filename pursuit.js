import { crossGap } from './vault.js'
import { spring, prisms, rosewalk, reef, siren, reefBanks } from './atlas.js'
// Give the pursuer the flat top when its quarry leaves for the high
// crossing. Release it back to ramp movement on reaching the same bank.
export function reefBank(m, p) {
  if (m.y < reef.h || p.y < reef.h + 1.54) return
  const side = m.x < reef.x ? 0 : 1,
    b = reefBanks[side],
    other = reefBanks[1 - side]
  if (Math.abs(b.x - m.x) > b.w || Math.abs(m.z - b.z) > b.d) return
  if (Math.abs(p.z - siren.z) <= 7 && Math.abs(p.x - reef.x) < 35) return b
  if (Math.abs(p.x - other.x) <= other.w + 0.44 && Math.abs(p.z - other.z) <= other.d + 0.44) return b
}
// Only the flat part of each slope is a launch surface. These nodes
// belong to the pursuit graph, never to the world's collision slabs.
const terraces = prisms.map((z) => ({ x: 276, z, w: 18, d: 6, h: rosewalk.h, terrace: true }))
const armorStair = { x: -336, z: -318, w: 9.6, d: 20.4, h: 9, stair: true }
export function stairBank(m, p) {
  if (m.y < 10 || p.y < 10.54 || Math.abs(m.x + 336) > 9.6 || Math.abs(m.z + 318) > 20.4) return
  if (p.x >= -326.4 && p.x <= -287.56 && Math.abs(p.z + 300) < 3.08) return armorStair
}
// The fossil terrace ends six metres short of the bridge and sits
// 86 cm lower. Use the actual plateau, excluding its sloping apron.
const fossil = { x: -210, z: -252, w: 18, d: 3.6, h: 6, terrace: true, fossil: true }
export function fossilTerrace(m, p) {
  if (Math.abs(m.x - fossil.x) > fossil.w || Math.abs(m.z - fossil.z) > fossil.d || m.y < 7) return
  if (p.y >= 7.54 && Math.abs(p.z - fossil.z) < 4 && p.x >= -192 && p.x <= -148.56) return fossil
}
export function roseTerrace(m, p) {
  if (m.y < rosewalk.h || p.y < rosewalk.h + 1.54) return
  const b = terraces.find((a) => Math.abs(a.z - m.z) <= a.d)
  if (!b) return
  const across = Math.sign(b.z - rosewalk.z) * (rosewalk.z - p.z)
  if (Math.abs(p.x - rosewalk.x) <= rosewalk.w + 0.44 && Math.abs(across) < 18) return b
  if (across >= 18 && across <= 30.44 && Math.abs(p.x - b.x) <= b.w + 0.44) return b
}
// A floor route can cross open air on an upper storey. Build a separate
// graph of shared edges once per game. Its nodes are the collision slabs.
function seam(a, b) {
  if ((a.rainrunner && b.storm) || (a.storm && b.rainrunner)) {
    // Follow the player's low trajectory under the waterfall arch.
    const bridge = a.rainrunner ? a : b
    const lip = bridge.x - bridge.w
    return {
      axis: 'x',
      side: 'z',
      z: bridge.z,
      x: a.storm ? a.x : lip + 2,
      end: b.storm ? b.x : lip + 3,
      lo: bridge.z - 2,
      hi: bridge.z + 2,
      landing: b,
      lift: 6,
    }
  }
  const up = a.ship && b.wing && b.x > 0
  if (up || (b.ship && a.wing && a.x > 0)) {
    const lip = up ? b.x + b.w : a.x + a.w
    return {
      axis: 'x',
      side: 'z',
      x: up ? spring.x : lip - 1.6,
      z: spring.z,
      lo: spring.z - 1.75,
      hi: spring.z + 1.75,
      end: up ? lip - 2.6 : spring.x,
      landing: b,
      powered: !!up,
    }
  }
  const marrow = (a.marrow && b.fossil) || (a.fossil && b.marrow)
  if (a.h !== b.h && !marrow) return
  // Only link designated jumps. The overlapping edges define the safe
  // lateral interval for both takeoff and landing, including at a corner.
  const chapel = a.walk && b.walk && a.x === b.x && !!a.chancel !== !!b.chancel
  const garden = (a.terrace && b.petal) || (a.petal && b.terrace)
  const crossing = (a.bank && b.choir) || (a.choir && b.bank)
  if (
    (a.stair && b.skiff) ||
    (a.skiff && b.stair) ||
    crossing ||
    garden ||
    marrow ||
    chapel ||
    (a.firebird && b.firebird) ||
    (a.loft && b.loft) ||
    (a.skyglass && b.skyglass) ||
    (a.flywheel && b.flywheel) ||
    (a.corona && b.corona && a.back && b.back) ||
    (a.lunar && b.lunar) ||
    (a.lunar && b.archive) ||
    (a.archive && b.lunar)
  ) {
    const axis = crossing || garden || a.x === b.x ? 'z' : 'x',
      side = axis === 'x' ? 'z' : 'x'
    const span = axis === 'x' ? 'w' : 'd',
      width = axis === 'x' ? 'd' : 'w'
    const dir = Math.sign(b[axis] - a[axis])
    const gap = Math.abs(a[axis] - b[axis]) - a[span] - b[span]
    // At the Reef aim down the marked wings, clear of the ring posts.
    const bank = a.bank ? a : b
    const lo = crossing ? bank.x - 2.4 : Math.max(a[side] - a[width], b[side] - b[width]) + 1.4
    const hi = crossing ? bank.x + 2.4 : Math.min(a[side] + a[width], b[side] + b[width]) - 1.4
    if (gap > 1e-6 && gap <= 7 && lo <= hi)
      return {
        axis,
        side,
        lo,
        hi,
        [side]: (lo + hi) / 2,
        [axis]: a[axis] + dir * (a[span] - 1.6),
        end: b[axis] - dir * (b[span] - 2.4),
        landing: b,
      }
  }
  const x0 = Math.max(a.x - a.w, b.x - b.w),
    x1 = Math.min(a.x + a.w, b.x + b.w)
  const z0 = Math.max(a.z - a.d, b.z - b.d),
    z1 = Math.min(a.z + a.d, b.z + b.d)
  if (x0 > x1 + 1e-6 || z0 > z1 + 1e-6 || Math.max(x1 - x0, z1 - z0) < 2) return
  const axis = Math.abs(x0 - x1) < 1e-6 ? 'x' : 'z'
  const side = axis === 'x' ? 'z' : 'x'
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, axis, side, half: Math.max(x1 - x0, z1 - z0) / 2 - 0.85 }
}
// A segment is supported if it crosses all intervening seams in order.
// Each slab is convex, so no sampling of points along the line is needed.
function supported(m, p, edges, n) {
  let last = 0
  for (let i = 0; i < n; i++) {
    const a = edges[i],
      u = a.axis,
      v = a.side
    const den = p[u] - m[u]
    if (!den) return false
    const t = (a[u] - m[u]) / den
    if (t < last || t > 1 || Math.abs(m[v] + t * (p[v] - m[v]) - a[v]) > a.half) return false
    last = t
  }
  return true
}
export function pursuit(spans) {
  const decks = spans.filter(
    (b) =>
      b.skiff ||
      b.choir ||
      b.marrow ||
      b.storm ||
      b.petal ||
      b.walk ||
      b.tailrace ||
      b.corona ||
      b.ship ||
      b.flywheel ||
      b.skyglass ||
      b.foundry,
  )
  if (decks.some((b) => b.skiff)) decks.push(armorStair)
  if (decks.some((b) => b.petal)) decks.push(...terraces)
  if (decks.some((b) => b.choir)) decks.push(...reefBanks)
  if (decks.some((b) => b.marrow)) decks.push(fossil)
  const links = new Map()
  for (const a of decks) {
    const edges = []
    for (const b of decks) {
      if (a === b) continue
      const edge = seam(a, b)
      if (edge) edges.push({ b, edge })
    }
    links.set(a, edges)
  }
  const paths = new Map()
  for (const start of decks) {
    const routes = new Map([[start, []]])
    for (const [a, path] of routes) {
      for (const { b, edge } of links.get(a)) if (!routes.has(b)) routes.set(b, [...path, edge])
    }
    paths.set(start, routes)
  }
  return (e, p, motion, clear, fx, fired, waitForLanding = false, neighbors) => {
    const m = e.m,
      deck = e.deck
    if (!deck || p.y < (deck.marrow ? fossil.h : Math.min(deck.h, spring.h)) + 1.54) return
    const routes = paths.get(deck)
    if (!routes) return
    for (const [target, edges] of routes) {
      if (p.y < target.h + 1.54) continue
      if (Math.abs(p.x - target.x) > target.w + 0.44 || Math.abs(p.z - target.z) > target.d + 0.44) continue
      // Look ahead through as many corners as the straight line permits.
      const gap = edges.findIndex((edge) => edge.landing)
      let goal = gap < 0 ? p : edges[gap]
      if (goal.powered && !fired) return
      if (
        gap === 0 &&
        !waitForLanding &&
        (goal.powered
          ? Math.hypot(m.x - spring.x, m.z - spring.z) <= spring.r
          : Math.abs(m[goal.axis] - goal[goal.axis]) < 1.55) &&
        m[goal.side] >= goal.lo &&
        m[goal.side] <= goal.hi &&
        crossGap(e, goal, clear, fx, neighbors)
      )
        return routes
      for (let i = gap < 0 ? edges.length : gap; i > 0 && !supported(m, goal, edges, i); i--)
        goal = edges[i - 1]
      // The centreline of the ship is interrupted by the two masts.
      if (deck.ship) {
        const dir = Math.sign(goal.z - m.z)
        for (const offset of [-9 * dir, 9 * dir]) {
          const z = deck.z + offset
          if (!dir || (z - m.z) * dir < 0 || (goal.z - z) * dir < 0) continue
          const x = m.x + ((goal.x - m.x) * (z - m.z)) / (goal.z - m.z)
          if (Math.abs(x - deck.x) > 1.65) continue
          const side = Math.sign(m.x - deck.x) || Math.sign(goal.x - deck.x) || -1
          goal = { x: deck.x + side * 2.7, z: z + dir * 0.42 }
          break
        }
      }
      motion.set(goal.x - m.x, 0, goal.z - m.z).normalize()
      return routes
    }
    // The target may be between decks for several ticks. Don't run off
    // the lip before it becomes clear which side they'll land on.
    for (const target of routes.keys()) {
      if (p.y < target.h + 1.54) continue
      const buffer = target.ship ? 6 : 4
      if ((target.rainrunner || target.storm) && p.x >= -106 && p.x <= -84 && Math.abs(p.z - 120) <= 4) {
        motion.set(0, 0, 0)
        return routes
      }
      if (Math.abs(p.x - target.x) > target.w + buffer || Math.abs(p.z - target.z) > target.d + buffer)
        continue
      motion.set(0, 0, 0)
      return routes
    }
  }
}
