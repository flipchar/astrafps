import { Vector3 } from 'three'

const vertical = new Vector3(0, 1, 0)
export const sweepArc = 1.68
export const sweepWindup = 1.12
const sweepDuration = (e) => (e.enraged ? 1.06 : 1.55)
export const centerDelay = (e) => sweepWindup + sweepDuration(e) / 2
const arc = sweepArc
export const divisions = 48
export function sweepDirection(beam, t, out = new Vector3()) {
  return out.copy(beam.axis).applyAxisAngle(vertical, beam.sense * (t - 0.5) * arc)
}

// Sample the locked cone once. The tell sits just below the beam and
// stops where the live ray would hit a column, terrace or gallery.
function preview(e, wall) {
  const b = e.sweep
  const dir = new Vector3()
  for (let i = 0; i <= divisions; i++) {
    sweepDirection(b, i / divisions, dir)
    b.open[i] = wall(e.m, dir, 0, b.radius) >= b.radius ? 1 : 0
  }
}

// Commit to the player's position at the start of the windup. Hold the
// caster still so the warning, the damaging beam and its shadow agree.
export function beginSweep(e, p, fx) {
  const axis = p.clone().sub(e.m)
  axis.y -= 0.68
  if (axis.lengthSq() < 0.01) axis.set(0, 0, 1)
  e.sweep = {
    radius: Math.min(15, Math.max(4, axis.length() * 0.45)),
    open: new Uint8Array(divisions + 1),
    axis: axis.normalize(),
    target: p.clone(),
    end: e.m.clone(),
    elapsed: -sweepWindup,
    sense: e.nextSense || e.flank || 1,
    duration: sweepDuration(e),
    spent: false,
  }
  e.nextSense = -e.sweep.sense
  e.evade = 0
  e.timer = 0
  fx('focus', e.m)
}

const offset = new Vector3(),
  forecast = new Vector3(),
  aimed = new Vector3()
function touches(origin, p, dir, length) {
  offset.subVectors(p, origin)
  for (const height of [0, 0.62, 1.22]) {
    offset.y = p.y - origin.y - height
    const projection = dir.dot(offset)
    const d = Math.max(0, Math.min(length, projection))
    if (offset.lengthSq() + d * (d - 2 * projection) < 0.75 ** 2) return true
  }
  return false
}

// Only run this forecast for an off-camera sweep. Check occlusion once
// the moving player is inside the predicted ray, not on every sample.
export function sweepThreat(e, g, horizon) {
  const b = e.sweep
  if (b.spent) return
  const start = Math.max(0, -b.elapsed)
  const end = Math.min(horizon, b.duration - b.elapsed)
  if (start > end) return
  const n = Math.max(
    1,
    Math.ceil(((end - start) * ((arc * g.p.distanceTo(e.m)) / b.duration + g.vel.length())) / 0.58),
  )
  for (let i = 0; i <= n; i++) {
    const eta = start + ((end - start) * i) / n
    forecast.copy(g.p).addScaledVector(g.vel, eta)
    forecast.y = g.p.y
    sweepDirection(b, (b.elapsed + eta) / b.duration, aimed)
    if (!touches(e.m, forecast, aimed, 107)) continue
    if (eta <= g.dashTime) return
    forecast.y -= 0.62
    if (g.sight(e.m, forecast)) return eta
  }
}

export function sweepStep(e, p, dt, wall, hurt, fx) {
  const beam = e.sweep
  const old = beam.elapsed
  if (!beam.ready) {
    preview(e, wall)
    beam.ready = true
  }
  beam.elapsed += dt
  const live = beam.elapsed >= 0
  if (live && old < 0) fx('sweep', e.m)
  const t = Math.max(0, Math.min(1, beam.elapsed / beam.duration))
  const dir = sweepDirection(beam, t)
  const length = Math.min(107, wall(e.m, dir, 0, 107))
  beam.end.copy(e.m).addScaledVector(dir, length)
  e.tell = live ? 0 : 0.19 + 0.8 * (1 + beam.elapsed / sweepWindup)
  if (live && !beam.spent) {
    // The beam can graze feet, torso or head. Clip to the actual terrain or
    // cover hit before testing the player's vertical capsule.
    // At long range an enraged sweep can travel farther than the
    // player's width in one simulation tick. Test intermediate angles.
    const from = Math.max(0, old / beam.duration)
    const steps = Math.max(1, Math.ceil(((t - from) * arc * p.distanceTo(e.m)) / 0.58))
    for (let i = 1; i <= steps; i++) {
      const ray = i === steps ? dir : sweepDirection(beam, from + ((t - from) * i) / steps, aimed)
      const reach = i === steps ? length : Math.min(107, wall(e.m, ray, 0, 107))
      if (touches(e.m, p, ray, reach)) {
        hurt(22, e.m)
        beam.spent = true
        break
      }
    }
  }
  if (t === 1) {
    e.sweep = null
    e.timer = e.enraged ? 0.57 : 0.94
    e.flank = -beam.sense
    e.evade = 0.51
  }
}
