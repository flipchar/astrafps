// Distance along two tangents and an 18 m quarter-circle, in metres.
const elbow = 36 + Math.PI * 9
export const trackLength = elbow + 24
export function track(d) {
  if (d < 36) return { x: 228, z: 114 - d, angle: 0 }
  if (d >= elbow) return { x: 246 + d - elbow, z: 60, angle: Math.PI / 2 }
  const a = (d - 36) / 18
  return { x: 246 - 18 * Math.cos(a), z: 78 - 18 * Math.sin(a), angle: a }
}
export const tramLanding = { x: 270, z: 30 }
export const loft = { x: 279, z: 6, y: 10.4 }
export const bellows = { x: 276.5, z: -12, r: 2.15 }
// Draw a jumper through the narrow throat until both deck edges are
// below their feet. Release into an ordinary steerable jump at the rim.
export function riseThroughLoft(g, wish) {
  const { p, vel, journey } = g
  if (Math.abs(wish.z) > 0.6) journey.updraft = Math.sign(wish.z)
  if (p.y < loft.y + 1.65) {
    vel.x = 6 * (loft.x - p.x)
    vel.z = 6 * (bellows.z - p.z)
  } else {
    vel.x = 0
    vel.z = journey.updraft * 12.8
    journey.updraft = 0
  }
}
export function loftReady(g) {
  const ride = g.journey?.slingRide
  return !!ride?.ring && (g.journey.mask & 4) !== 0 && ride.left >= 0.51 && g.dash <= 0
}
export function tramRing(p) {
  // The ballistic midpoint is 14 t (T-t) above the linear descent.
  return { x: (p.x + tramLanding.x) / 2, z: (p.z + tramLanding.z) / 2, y: 5.2 + 14 * 0.875 ** 2 }
}
export function tram() {
  return { ...track(0), h: 10.4, ride: false, start: null, d: 0 }
}
export function drive(g, fx) {
  const car = g.tram
  if (!g.ground) car.ride = false
  if (!car.ride) car.boarding = false
  if (car.start === null) return
  const age = g.time - car.start
  if (car.ride) car.wait = Math.max(car.wait, age + 1)
  const t = Math.max(0, Math.min(1, age / 3.6, 1 - (age - car.wait) / 2.8))
  const d = trackLength * t * t * (3 - 2 * t)
  if (d === car.d) return
  const next = track(d)
  if (car.ride) {
    g.p.x += next.x - car.x
    g.p.z += next.z - car.z
    if (car.x < 258 && next.x >= 258) fx('tramReady', g.p)
  }
  car.d = d
  Object.assign(car, next)
  if (!t) {
    car.start = null
    car.checked = false
    car.thrower = null
  }
}
export function board(g, foot, dt, fx) {
  const car = g.tram
  const riding = car.ride
  car.ride = false
  // A one-way floor leaves the catwalks and ground route free.
  if (foot < car.h - 0.003 || foot + g.vel.y * dt > car.h + 0.003) return 0
  if (Math.abs(g.p.x - car.x) > 4.4 || Math.abs(g.p.z - car.z) > 5.36) return 0
  car.ride = true
  if (car.start === null && g.p.z <= 116) {
    car.boarding = true
    car.start = g.time
    car.wait = 4.6
    fx('tram', g.p)
  } else if (!riding && car.start !== null && g.time - car.start > car.wait) {
    // Boarding a returning car reverses the drive at the same position.
    car.start = g.time - 3.6 * (1 - (g.time - car.start - car.wait) / 2.8)
    car.wait = 4.6
    fx('tram', g.p)
  }
  return car.h
}
