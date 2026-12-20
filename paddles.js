import { wheelhouse as wheel } from './atlas.js'

// Suspended cradles stay horizontal. Their permeable floors only catch a player
// crossing the top surface from above, so the low route cannot crush a runner.
export const phase = (time) => -time * wheel.rate
// The spoke turns clockwise. Only the rising half assists a jump.
export const wheelJump = (b) => 10.4 + Math.max(0, (wheel.x - b.x) * wheel.rate)
// Predict a westward run from the rider's current position. Allow a
// margin for discrete integration, the lip of the deck and steering.
export function galleryJump(g) {
  if (!g.riding || !g.ground || g.dashTime > 0) return null
  const { p, vel, riding } = g
  if (p.y < 16.15 || p.x <= -192) return null
  const rise = wheelJump(riding)
  const seconds = (rise + Math.sqrt(rise * rise + 56 * (p.y - 16.15))) / 28
  const start = Math.max(-12.8, Math.min(12.8, vel.x))
  const ramp = (1 - Math.exp(-8 * seconds)) / 8
  const dz = Math.max(-0.52, Math.min(0.52, (144 - p.z - vel.z * ramp) / (12.8 * (seconds - ramp))))
  const dx = -Math.sqrt(1 - dz * dz)
  const jump = {
    x: p.x,
    z: p.z,
    h: p.y - 1.65,
    rise,
    seconds,
    start,
    side: vel.z,
    dx,
    dz,
    yaw: Math.atan2(-dx, -dz),
  }
  const end = galleryPoint(jump, 1)
  return end.x < -192.45 && end.z > 139.25 && end.z < 148.75 ? jump : null
}
export function galleryPoint(jump, u) {
  const t = u * jump.seconds
  const ease = (1 - Math.exp(-8 * t)) / 8
  const run = 12.8 * (t - ease)
  return {
    x: jump.x + jump.dx * run + jump.start * ease,
    y: jump.h + t * (jump.rise - 14 * t),
    z: jump.z + jump.dz * run + jump.side * ease,
  }
}
function place(b, time) {
  const a = phase(time) + b.offset
  b.x = wheel.x + wheel.radius * Math.cos(a)
  b.h = wheel.y + wheel.radius * Math.sin(a)
}
export function cradles() {
  return Array.from({ length: wheel.count }, (_, i) => {
    const b = { offset: (i * Math.PI * 2) / wheel.count, z: wheel.z, w: 3.39, d: 3.56 }
    place(b, 0)
    return b
  })
}
function covers(p, b) {
  return Math.abs(b.x - p.x) < b.w + 0.23 && Math.abs(b.z - p.z) < b.d + 0.23
}
export function turnWheel(g, dt) {
  if (g.paddles.length === 0) return
  const p = g.p
  for (const b of g.paddles) {
    const x = b.x
    b.prev = b.h
    place(b, g.time)
    if (g.riding === b) {
      if (!g.ground || Math.abs(b.h - b.prev) > dt * 8) g.riding = null
      else {
        p.x += b.x - x
        p.y += b.h - b.prev
      }
    }
  }
}
export function catchRide(g, foot, dt, fx) {
  const p = g.p
  const prior = g.riding
  g.riding = null
  for (const b of g.paddles) {
    if (!covers(p, b)) continue
    const embark = g.ground && foot < 0.02 && b.h < 0.2
    const landing = foot >= b.prev - 0.002 && foot + g.vel.y * dt <= b.h + 0.002
    if (prior !== b && !embark && !landing) continue
    g.riding = b
    if (prior !== b) fx('board', p)
    return b.h
  }
  return 0
}
