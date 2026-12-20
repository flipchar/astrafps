import { Vector3, Quaternion } from 'three'
import { elevation } from './layouts.js'
import { interrupted, sealDuration } from './arrival.js'

// Cosmetic motion uses simulation time. Dead actors are never put back
// into the target list and their poses never influence a subsequent shot.
export function fall(e, source, weapon, now) {
  const velocity = e.m.clone().sub(source)
  if (velocity.lengthSq() < 0.001) velocity.set(0, 1, 0)
  velocity.normalize()
  // Keep the original line of fire independent of gravity and bounces.
  const impact = velocity.clone()
  const blast = weapon === 3 || weapon < 0
  const kick = blast ? 14 : weapon === 1 ? 10 : weapon === 2 ? 5 : 6.5
  velocity.multiplyScalar(kick / Math.max(0.92, e.size))
  velocity.y = Math.min(8, Math.max(1.7, velocity.y + (blast ? 5 : 3)))
  const axis = new Vector3(velocity.z, 0, -velocity.x)
  if (axis.lengthSq() < 0.01) axis.set(1, 0, 0)
  axis.normalize()
  axis.y = Math.sin(e.phase) * 0.45
  axis.normalize()
  return {
    sealed: interrupted(e),
    pos: e.m.clone(),
    size: e.size,
    impact,
    velocity,
    axis,
    spin: (blast ? 6 : weapon === 1 ? 4.7 : 3) / Math.max(1, e.size),
    angle: 0,
    radius: Math.min(1.1, e.size * 0.79),
    born: now,
    tick: 0,
    life: interrupted(e) ? sealDuration : e.type === 5 ? 1.12 : blast ? 0.54 : 0.68,
  }
}
// Four damped hinges in the Fang's local frame. The root follows the
// existing swept collision body. A sudden change in its momentum imparts
// an opposite impulse to each free end about its shoulder or hip.
export function hingeRig(a, e) {
  if (a.sealed || e.type !== 0 || e.reaver) return
  a.limbs = new Float64Array(4)
  a.speeds = new Float64Array(4)
  const launch = a.velocity.clone().applyQuaternion(a.rotation.clone().invert())
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1
    a.speeds[i] = launch.z * (i < 2 ? 0.83 : 0.55) + side * (1.9 + Math.sin(e.phase || 0)) + 0.33 * launch.y
  }
}
const turn = new Quaternion(),
  impulse = new Vector3(),
  up = new Vector3()
function joints(a, vx, vy, vz) {
  turn.setFromAxisAngle(a.axis, a.angle).multiply(a.rotation).invert()
  up.set(0, 1, 0).applyQuaternion(turn)
  impulse.set(vx - a.velocity.x, vy - 28 * h - a.velocity.y, vz - a.velocity.z).applyQuaternion(turn)
  for (let i = 0; i < 4; i++) {
    const arm = i < 2,
      side = i % 2 ? 1 : -1
    let theta = a.limbs[i],
      speed = a.speeds[i]
    const length = arm ? 1.13 : 0.88
    const y = -Math.cos(theta) * length,
      z = -Math.sin(theta) * length
    speed += (y * impulse.z - z * impulse.y) / (length * length)
    speed -= h * (theta * (arm ? 13 : 22) + speed * 3.1)
    theta += speed * h
    const limit = arm ? 1.55 : 1.04
    if (Math.abs(theta) > limit) {
      theta = Math.sign(theta) * limit
      speed *= -0.23
    }
    // Keep falling hands and feet from swinging deeper into the floor.
    const root =
      up.x * side * (arm ? 0.64 : 0.29) + up.y * (arm ? 0.49 : -0.32) + up.z * (arm ? -0.03 : -0.13)
    const depth = a.floor + 0.09 - a.pos.y - root - up.y * y - up.z * z
    const slope = up.z * y - up.y * z
    if (depth > 0 && Math.abs(slope) > 0.08) {
      theta += Math.sign(slope) * Math.min(0.075, depth / Math.abs(slope))
      if (speed * slope < 0) speed *= -0.18
    }
    a.limbs[i] = Math.max(-limit, Math.min(limit, theta))
    a.speeds[i] = speed
  }
}

const h = 1 / 120
export function settle(a, now, terrain, nearby) {
  const age = now - a.born
  if (age >= a.life) return false
  if (a.sealed) {
    a.progress = age / a.life
    return true
  }
  const { pos: p, velocity: v, radius: r } = a
  while ((a.tick + 1) * h <= age + 1e-8) {
    a.tick++
    const vx = v.x,
      vy = v.y,
      vz = v.z
    const blocks = nearby(p)
    for (const axis of ['x', 'z']) {
      const before = p[axis]
      p[axis] += v[axis] * h
      for (const b of blocks) {
        if (b.open || p.y - r > b.h || p.y + r < (b.bottom || 0)) continue
        if (Math.abs(p.x - b.x) >= b.w + r || Math.abs(p.z - b.z) >= b.d + r) continue
        const width = (axis === 'x' ? b.w : b.d) + r
        if (Math.abs(before - b[axis]) < width) continue
        p[axis] = b[axis] + Math.sign(before - b[axis]) * width
        v[axis] *= -0.23
        break
      }
    }
    let floor = elevation(terrain, p.x, p.z) + r
    let ceiling = Infinity
    for (const b of blocks) {
      if (b.open || Math.abs(p.x - b.x) > b.w + r * 0.5 || Math.abs(p.z - b.z) > b.d + r * 0.5) continue
      if (p.y >= b.h) floor = Math.max(floor, b.h + r)
      else if (b.bottom && p.y < b.bottom) ceiling = Math.min(ceiling, b.bottom - r)
    }
    v.y -= 28 * h
    p.y += v.y * h
    if (p.y > ceiling) {
      p.y = ceiling
      v.y = -Math.abs(v.y) * 0.25
    }
    if (p.y <= floor) {
      p.y = floor
      v.y = v.y < -3 ? -v.y * 0.26 : 0
      v.x *= 0.93
      v.z *= 0.93
      a.spin *= 0.91
    }
    a.angle += a.spin * h
    if (a.limbs) {
      a.floor = floor - r
      joints(a, vx, vy, vz)
    }
  }
  a.progress = age / a.life
  return true
}
