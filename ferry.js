// The Cistern ray has a solid saddle from above. Its wings and wake are
// permeable so the lower route stays open, even when the ray descends.
export const mooring = { x: -264, z: -31.7, h: 9.84, w: 3.34, d: 5.25 }
export function ferry() {
  return { ...mooring, prev: mooring.h, flight: null, ride: false }
}
export function driftRay(g) {
  const r = g.ferry
  r.prev = r.h
  if (r.flight === null) return
  const age = g.time - r.flight
  if (r.ride && !g.ground) r.ride = false
  if (r.ride) r.returnAt = Math.max(g.time + 0.86, r.flight + 1.25)
  const t = Math.max(0, Math.min(1, age / 0.91, 1 - (g.time - r.returnAt) / 1.34))
  const u = t * t * (3 - 2 * t)
  const z = r.z
  r.h = mooring.h + 5.9 * u
  r.z = mooring.z - 16.8 * u
  if (r.ride) {
    g.p.z += r.z - z
    g.p.y += r.h - r.prev
  }
  if (age > 1 && t === 0) r.flight = null
}
export function catchRay(g, foot, dt, fx) {
  const r = g.ferry
  const prev = r.ride
  r.ride = false
  if (((g.p.x - r.x) / (r.w + 0.31)) ** 2 + ((g.p.z - r.z) / (r.d + 0.18)) ** 2 > 1) return 0
  if (!prev && !(foot >= r.prev - 0.003 && foot + g.vel.y * dt <= r.h + 0.003)) return 0
  r.ride = true
  if (r.flight === null) {
    r.flight = g.time
    r.returnAt = g.time + 1.25
    fx('manta', g.p)
  } else if (!prev && g.time > r.returnAt) {
    // Reboarding on descent reverses the curve at the same height.
    const u = 1 - (g.time - r.returnAt) / 1.34
    r.flight = g.time - 0.91 * u
    r.returnAt = g.time + 1.25
    fx('manta', g.p)
  }
  return r.h
}
