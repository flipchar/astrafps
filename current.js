export const channel = { start: -186, end: -56, half: 1.86 }
export const spout = { x: -45, z: -49, r: 2.55, target: { x: -45, z: -6, y: 15.2 }, duration: 1.66 }
// Continue past the speed strip with a brake zone before West Court.
// Distance and lateral offset are in metres along the returning channel.
export function outflow(d, w = 0) {
  if (d < 4) return [channel.end + d, -69.6 + w]
  const a = Math.min(Math.PI / 2, (d - 4) / 7)
  return [-52 + (7 - w) * Math.sin(a), -62.6 - (7 - w) * Math.cos(a) + Math.max(0, d - 4 - (7 * Math.PI) / 2)]
}
export const center = (x) => -73.6 + Math.min(4, Math.max(0, (x + 112) / 5))
export function inOutflow(p) {
  if (p.x < channel.end || p.x > spout.x + channel.half || p.z < -69.6 - channel.half || p.z > spout.z)
    return false
  if (p.x < -52) return Math.abs(p.z + 69.6) <= channel.half
  if (p.z > -62.6) return Math.abs(p.x - spout.x) <= channel.half
  return Math.abs(Math.hypot(p.x + 52, p.z + 62.6) - 7) <= channel.half
}
export const inCurrent = (p) =>
  p.x >= channel.start && p.x <= channel.end && Math.abs(p.z - center(p.x)) <= channel.half
// Transport a runner's lateral offset along the bend. An input already
// steering into the turn supplies part or all of the required displacement.
// Never rotate the view or keep a steering impulse after leaving the water.
export function bend(p, step, wish) {
  if (step.x <= 0 || p.x + step.x <= -112 || p.x >= -92 || !inCurrent(p) || wish.x < 0.95) return
  const drift = center(p.x + step.x) - center(p.x)
  const weight = Math.min(1, Math.max(0, 1 + wish.z * 8))
  step.z += Math.max(0, drift - Math.max(0, step.z)) * weight
}
export function surge(g, dt, level, clear, daze, fx) {
  const wave = g.journey.crest
  const start = wave.x, height = wave.y
  wave.x += dt * 37
  const finished = wave.x > channel.end
  if (finished) wave.x = channel.end
  wave.z = center(wave.x)
  wave.y = level(wave) + 1.08
  if (finished) g.journey.crest = null
  // Actors move before this step. Sweep the leading edge over the full
  // interval so a head-on rush cannot skip through between samples.
  function touch(m) {
    if (m.x < start - 0.72 || m.x > wave.x + 0.72) return false
    const x = Math.max(start, Math.min(m.x, wave.x))
    const t = wave.x > start ? (x - start) / (wave.x - start) : 1
    const y = height + (wave.y - height) * t
    return Math.abs(m.z - center(x)) < 2.52 && Math.abs(m.y - y) < 1.55 && clear({x,y,z:center(x)}, m)
  }
  // Only the narrow crest interacts, so the player still needs to
  // dodge attacks that arrive from the side or shoot over the water.
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const b = g.shots[i]
    if (b.type < 0 || b.returned || !touch(b.m)) continue
    g.shots.splice(i, 1)
    fx('deflect', b.m)
  }
  for (const e of g.enemies) {
    if (e.type === 5 || e.hp <= 0 || e.lastWave === wave || !touch(e.m)) continue
    e.lastWave = wave
    daze(e, 1.42)
    fx('crestHit', e.m)
  }
}
