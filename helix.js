import { guarded } from './belfry.js'
import { Vector3 } from 'three'
import { flyTo, turnEdge } from './hunt.js'

export const aperture = 1.26,
  rim = 2.83
// The six teeth are rotationally symmetric. Coast through one extra tooth
// after launch, with the same angular speed as the end of the windup.
export function rotorPose(e) {
  const loading = e.spool ? e.tell : 0
  const release = e.spool ? 0 : e.strike || 0
  const open = loading + release * release * (3 - 2 * release)
  const phase = loading * loading * 2 * Math.PI - (release ** 3.66 * Math.PI) / 3
  return {
    angle: e.age * 1.7 + phase,
    depth: open * 0.78 - 0.41 - 0.19 * Math.sin(Math.PI * release),
    scale: e.dazed > 0 ? 0.68 : 1 + 0.11 * open,
  }
}
const up = new Vector3(0, 1, 0)
// Helix moves to the player's storey. Its aim freezes while the blades open.
// The opening is intentionally offset so standing still is dangerous.
export function orbit(e, g, dt, level, clear, move, fx) {
  const { m } = e,
    { p, journey } = g
  if (e.spool) {
    const a = e.spool
    e.tell = Math.min(1, e.tell + dt / 0.82)
    if (e.tell >= 1) {
      g.blades.push({ m: m.clone(), dir: a.dir, owner: e, life: 2.9, age: 0 })
      e.releaseAim = a.dir.clone()
      e.spool = null
      e.strike = 1
      e.tell = 0
      e.timer = 2.22
      fx('whirl', m)
    }
    return
  }
  const visible = clear(m, p),
    range = m.distanceTo(p)
  if (!visible && turnEdge(e, p, dt, journey, level, clear, move)) return
  e.hand ??= e.patrol % 2 ? 1 : -1
  const look = p.clone().sub(m).normalize()
  const side = look.clone().cross(up).normalize()
  if (visible && range < 54 && range > 6 && e.timer <= 0) {
    const target = p.clone().addScaledVector(side, e.hand * 2.03)
    if (!clear(m, target) || !clear(m, target, 0.18)) target.addScaledVector(side, -e.hand * 4.06)
    if (clear(m, target) && clear(m, target, 0.18)) {
      e.spool = { preview: m.clone().lerp(target, 0.62), dir: target.sub(m).normalize() }
      e.hand *= -1
      e.tell = 0.01
      fx('spool', m)
      return
    }
  }
  const aim = visible
    ? p
        .clone()
        .addScaledVector(look, -17)
        .addScaledVector(side, e.hand * 3.1)
    : journey.steer(m).multiplyScalar(5).add(m)
  aim.y = Math.max(level(m) + 2.5, p.y + 1.12 + 0.55 * Math.sin(e.age * 2.42))
  flyTo(m, aim, dt * (visible ? 6.7 : 8.8), journey, level, move)
}

// Sweep the relative player motion against the plane of the moving ring.
// Even if both cross a full metre in one frame we resolve the same radius.
export function cut(g, dt, previous, clear, hurt, daze, fx, damage) {
  for (let i = g.blades.length - 1; i >= 0; i--) {
    const a = g.blades[i],
      before = previous.clone().sub(a.m)
    if (a.owner.hp <= 0) {
      g.blades.splice(i, 1)
      continue
    }
    if (!a.returned && !a.passed && guarded(g, a.m)) {
      a.returned = true
      a.passed = true
      a.age = 0
      a.life = 1.75
      a.marker = {}
      fx('wardReturn', a.m, 1, a, true)
    }
    if (a.returned) {
      const distance = a.m.distanceTo(a.owner.m)
      const step = Math.min(distance, dt * 34)
      a.dir.subVectors(a.owner.m, a.m).normalize()
      const point = a.m.clone().addScaledVector(a.dir, step)
      if ((a.age += dt) > a.life || !clear(a.m, point) || !clear(a.m, point, 0.14)) {
        g.blades.splice(i, 1)
      } else if (distance - step < 1.1 && clear(point, a.owner.m)) {
        damage(a.owner, 92, -3, point)
        if (a.owner.hp > 0) daze(a.owner, 1.9)
        fx('reboundHit', point, 1)
        g.blades.splice(i, 1)
      } else a.m.copy(point)
      continue
    }
    const next = a.m.clone().addScaledVector(a.dir, dt * 22)
    const after = g.p.clone().sub(next)
    const d0 = before.dot(a.dir),
      d1 = after.dot(a.dir)
    a.age += dt
    const crossing = !a.passed && d0 >= 0 && d1 <= 0 && d0 > d1
    const t = crossing ? d0 / (d0 - d1) : 1
    const center = a.m.clone().lerp(next, t)
    const blocked = !clear(a.m, center) || !clear(a.m, center, 0.14)
    if (!blocked && crossing) {
      a.passed = true
      const contact = previous.clone().lerp(g.p, t)
      const r = contact.distanceTo(center)
      if (r <= rim && clear(center, contact)) {
        if (r < aperture) {
          g.dash = 0
          if (a.owner.hp > 0) {
            daze(a.owner, 1.9)
            a.owner.thread = { start: a.owner.age, origin: contact.clone(), rings: [{}, {}, {}] }
          }
          fx('threaded', contact)
        } else if (g.dashTime <= 0) hurt(16, a.m)
      }
    }
    if (blocked || a.age > a.life || (crossing && (!clear(center, next) || !clear(center, next, 0.14))))
      g.blades.splice(i, 1)
    else a.m.copy(next)
  }
}
