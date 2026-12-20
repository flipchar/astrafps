import { tokens } from './atlas.js'

// Each bit is permanent for the successful branch of the run. The first
// ten match the key and secret indices used by the automap.
export const milestones = [
  ...tokens.map((t) => [t[2], t[3]]),
  ['Warden defeated', '#cb95ff'],
  ['Gale Wings', '#90fdff'],
  ['Solar ring', '#ffcb63'],
  ['Sunwalk', '#ffcb63'],
  ['Seven voices', '#ffd895'],
  ['Galley broadside', '#ff9156'],
  ['Pearl Dash', '#ff92d2'],
  ['Siren Run', '#ff92d2'],
  ['Twin chapels', '#ffc369'],
  ['Prism pair', '#c8aeff'],
  ['Crown wheel', '#ffc767'],
  ['Horn Pass', '#ff855b'],
]
export function honors(g, j) {
  return (
    (j.mask & 63) |
    j.secrets |
    (g.clear << 10) |
    (j.wings << 11) |
    (j.flight << 12) |
    (j.claimedSun << 13) |
    (j.encore << 14) |
    (j.fired << 15) |
    ((j.pearl === 3) << 16) |
    (j.refrain << 17) |
    ((j.votives === 3) << 18) |
    ((j.prisms === 3) << 19) |
    (j.crowned << 20) |
    (j.breached << 21)
  )
}
const limit = 8192
export const gap = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]) > Math.min(120, (b[0] - a[0]) * 0.72 + 4)

// Coordinates and pick radius are in the recorder's half-metre units.
export function seekRoute(frames, x, z, radius, now) {
  let best = radius * radius,
    time = null
  for (let i = 0; i < frames.length; i++) {
    const b = frames[i],
      a = i && !gap(frames[i - 1], b) ? frames[i - 1] : b
    const dx = b[1] - a[1],
      dz = b[2] - a[2],
      length = dx * dx + dz * dz
    const f = length ? Math.min(1, Math.max(0, ((x - a[1]) * dx + (z - a[2]) * dz) / length)) : 1
    const d = (x - a[1] - dx * f) ** 2 + (z - a[2] - dz * f) ** 2
    const at = Math.round(a[0] + (b[0] - a[0]) * f)
    if (d < best || (d === best && (time === null || Math.abs(at - now) < Math.abs(time - now)))) {
      best = d
      time = at
    }
  }
  return time
}
// Integer centiseconds, half metres, height, kills and cumulative milestones.
// Thin old samples on unusually long runs, keeping objective changes exact.
export function recorder(g, j) {
  let frames = []
  function sample(force = false, time = g.time) {
    const t = Math.round(time * 100),
      last = frames.at(-1),
      flags = honors(g, j)
    if (t < 0 || (last && last[0] > t)) return
    if (!force && last && t - last[0] < 25 && flags === last[5] && g.kills === last[4]) return
    const { x, y, z } = g.p
    const point = [t, Math.round(x * 2), Math.round(z * 2), Math.round((y - 1.65) * 2), g.kills, flags]
    if (last && last[0] === t) {
      frames[frames.length - 1] = point
      return
    }
    if (frames.length >= limit)
      frames = frames.filter((a, i) => i % 2 === 0 || a[5] !== frames[i - 1][5] || a[4] !== frames[i - 1][4])
    if (frames.length < limit) frames.push(point)
  }
  function restore(saved) {
    frames = []
    if (
      Array.isArray(saved) &&
      saved.length <= limit &&
      saved.every(
        (a, i) =>
          Array.isArray(a) &&
          a.length === 6 &&
          a.every(Number.isSafeInteger) &&
          a[0] >= 0 &&
          a[0] <= Math.round(g.time * 100) &&
          (!i || a[0] > saved[i - 1][0]) &&
          Math.abs(a[1]) <= 900 &&
          Math.abs(a[2]) <= 900 &&
          Math.abs(a[3]) <= 200 &&
          a[4] >= 0 &&
          a[4] <= j.total &&
          a[5] >= 0 &&
          a[5] < 1 << milestones.length &&
          (!i || ((a[5] & saved[i - 1][5]) === saved[i - 1][5] && a[4] >= saved[i - 1][4])),
      )
    )
      frames = saved.slice()
    sample(true)
  }
  sample()
  return {
    sample,
    restore,
    save() {
      sample(true)
      return frames.slice()
    },
  }
}
