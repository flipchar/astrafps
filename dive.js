import { skyrail, wreck } from './atlas.js'
import { attackDelay } from './arrival.js'

export const takeoffX = 54,
  impactX = 102,
  impactRange = 12
export function diveTarget(side) {
  return { x: impactX * side, z: side < 0 ? -209 : skyrail.z }
}
export const forecastle = { x: wreck.bow.x, y: wreck.bow.h, z: wreck.bow.z - 1.15 }
export const flank = { x: -228, z: -345 }
export function boardingJump(p, wish, yaw) {
  const { deck } = wreck
  return (
    Math.abs(p.y - deck.h - 1.65) < 0.05 &&
    (p.x - deck.x) ** 2 + (p.z - deck.z) ** 2 < 2.45 ** 2 &&
    (wish.lengthSq() ? wish.z < -0.72 : Math.cos(yaw) > 0.72)
  )
}
export function bowDive(g, wish, level) {
  const { bow } = wreck,
    { p } = g
  if (
    !g.journey ||
    !g.ground ||
    wish.x < 0.78 ||
    Math.abs(p.y - bow.h - 1.65) > 0.05 ||
    Math.abs(p.x - bow.x) > bow.w + 0.43 ||
    Math.abs(p.z - bow.z) > bow.d + 0.43
  )
    return null
  return { target: { ...flank, y: level(flank) }, left: 1.04, dive: true, shipwreck: true }
}
export function canDive(p, side) {
  return (
    p.x * side >= takeoffX &&
    p.x * side < skyrail.w &&
    Math.abs(p.z - skyrail.z) < 2.05 &&
    Math.abs(p.y - skyrail.h - 1.65) < 0.05
  )
}

export function slam(g, clear, damage, daze, fx) {
  const { p } = g
  const exposed = (m) => p.distanceToSquared(m) < impactRange ** 2 && clear(p, m)
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const b = g.shots[i]
    if (b.type < 0 || b.returned || !exposed(b.m)) continue
    g.shots.splice(i, 1)
    fx('deflect', b.m)
  }
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.type === 5 || e.age < attackDelay || !exposed(e.m)) continue
    damage(e, 72, -5)
    if (e.hp > 0) daze(e, 1.05)
  }
  g.kickMark = { m: p.clone(), height: 0, time: g.time, radius: impactRange }
  fx('slam', p)
}
