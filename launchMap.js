import { launches } from './launch.js'
import { index, reefGaps } from './atlas.js'
import { deckName } from './waypoint.js'
import { lens } from './skyglass.js'
import { skywalk, crown, rosewalk, roseGaps } from './atlas.js'

const ice = '#83ffed',
  gold = '#ffd084',
  white = '#eff7ff',
  gray = '#a8bdcd',
  dark = '#091221'
const arrow = { North: '↑', South: '↓', East: '→', West: '←' }
// The marks describe the empty space between the two lips. Do not draw
// a filled bridge over a jump, even when both spans are the same height.
export const breaks = [
  { x:-323.4, z:-300, gap:6, h:9, title:'Finwalk', east:true },
  ...reefGaps,
  { x: -189, z: -252, gap: 6, h: 6.86, westHeight: 6, title: 'Marrow Bridge', east: true },
  ...roseGaps.map((z) => ({ x: rosewalk.x, z, gap: 6, h: rosewalk.h, title: 'Rosewalk' })),
  { x: 279, z: -12, gap: 6, h: 10.4, title: 'Bell Loft' },
  { x: 114, z: 123, gap: 6, h: skywalk.h, title: 'Firebird' },
  { x: lens.x, z: lens.z, gap: lens.halfGap * 2, h: lens.h, title: 'Skyglass', ring: true },
  { x: 0, z: -346, gap: 7, h: 14.5, title: 'Corona', east: true },
  { x: crown.x, z: 144, gap: 6, h: crown.h, title: 'Crown wheel', rotor: true },
  { x: -289, z: 105, gap: 6, h: 14.5, title: 'Lunarium', east: true },
  ...[-1, 1].flatMap((s) => [
    { x: s * 52, z: -340, gap: 6, h: 14.5, title: 'Sun Balcony', east: true },
    { x: s * skywalk.x, z: 40.5, gap: 7, h: skywalk.h, title: s < 0 ? 'Tide Chapel' : 'Ember Chapel' },
    { x: 150 + s * 9.1, z: -96, gap: 7, h: 19.5, title: 'Flywheel', east: true },
    { x: -298, z: 105 + s * 7.5, gap: 5, h: 14.5, title: 'Moonwalk' },
  ]),
]
export function flightFocus(world, j, x, z, upper) {
  const visible = launches(world).filter(
    (a) => j.seen.has(index(a.pad.x, a.pad.z)) && j.seen.has(index(a.x, a.z)),
  )
  const close = (a, b) => Math.abs(a - x * 6) <= 3.01 && Math.abs(b - z * 6) <= 3.01
  const selected = visible.filter((a) => close(a.pad.x, a.pad.z))
  if (!selected.length && upper) {
    for (const a of visible) if (close(a.x, a.z)) selected.push(a)
  }
  const gaps = upper
    ? breaks.filter((b) =>
        [-1, 1].every((s) => {
          const offset = s * (b.gap * 0.5 + 2)
          return j.seen.has(index(b.x + (b.east ? offset : 0), b.z + (b.east ? 0 : offset)))
        }),
      )
    : []
  const jump = gaps.find((a) => close(a.x, a.z))
  return { visible, selected: jump ? [] : selected, gaps, jump }
}
export function traceFlights(ctx, scale, focus, annotations) {
  const { visible, selected, gaps, jump } = focus
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const b of gaps) {
    const active = b === jump
    const x = b.x / 6,
      z = b.z / 6
    ctx.save()
    ctx.translate(x, z)
    if (!b.east) ctx.rotate(-Math.PI / 2)
    const size = Math.max(0.22, 9 / scale)
    const r = b.gap / 12
    for (const s of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(s * (r - size), -size * 0.85)
      ctx.lineTo(s * r, 0)
      ctx.lineTo(s * (r - size), size * 0.85)
      ctx.strokeStyle = dark
      ctx.lineWidth = 7 / scale
      ctx.stroke()
      ctx.strokeStyle = active ? gold : '#ffcb91'
      ctx.lineWidth = 3.4 / scale
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2)
    ctx.fillStyle = active ? white : gold
    ctx.fill()
    ctx.restore()
    annotations.push({ x, y: z + 0.17, span: 0.77 })
  }
  for (const a of visible) {
    const active = selected.includes(a)
    const { pad, dx, dz, run } = a
    const x = pad.x / 6,
      z = pad.z / 6
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(Math.atan2(dz, dx))
    const length = run / 6
    const color = active ? gold : ice
    ctx.globalAlpha = active ? 1 : selected.length ? 0.55 : 0.87
    function stroke(draw, w, c) {
      ctx.beginPath()
      draw()
      ctx.strokeStyle = dark
      ctx.lineWidth = (w + 3.4) / scale
      ctx.stroke()
      ctx.lineWidth = w / scale
      ctx.strokeStyle = c
      ctx.stroke()
    }
    annotations.push({ x, y: z + 0.17, span: 0.66 })
    if (active) {
      stroke(() => ctx.arc(0, 0, 0.53, 0, Math.PI * 2), 3.6, gold)
    }
    const end = length - (active ? 0.31 : 0.14)
    if (dz) for (let t = 0.6; t < length; t += 0.45) annotations.push({ x, y: z + t * dz + 0.14, span: 0.24 })
    stroke(
      () => {
        ctx.moveTo(0.61, 0)
        ctx.lineTo(end, 0)
      },
      active ? 3.4 : 2,
      color,
    )
    stroke(
      () => {
        const size = active ? 0.29 : 0.21
        ctx.moveTo(end - size, -size * 0.73)
        ctx.lineTo(end, 0)
        ctx.lineTo(end - size, size * 0.73)
      },
      active ? 3.5 : 2.5,
      color,
    )
    if (active) {
      stroke(() => ctx.arc(length, 0, 0.255, 0, Math.PI * 2), 2.6, white)
      ctx.fillStyle = ice
      ctx.beginPath()
      ctx.arc(length, 0, 0.092, 0, Math.PI * 2)
      ctx.fill()
      annotations.push({ x: x + dx * length, y: z + dz * length + 0.15, span: 0.47 })
    }
    ctx.restore()
  }
  ctx.restore()
}
export function jumpPanel(ctx, b, g, text, line) {
  const east = g.p.x < b.x
  const rise = (b.h - (b.westHeight ?? b.h)) * (east ? 1 : -1)
  const t = (10.4 + Math.sqrt(10.4 ** 2 - 56 * rise)) / 28,
    distance = 12.8 * t - 0.1 * (1 - Math.exp(-8 * t))
  const start = 1659,
    scale = 204 / distance,
    at = (d) => start + scale * d
  const lip = rise > 0 ? 1.22 : 1.45
  const landing = 832 - scale * rise
  line(1622, 662, 280, '#101e2d', 316)
  line(1622, 662, 280, gold, 4)
  text('RUNNING JUMP', 1641, 699, gold, 18)
  text(b.title, 1641, 732, white, 22, 242)
  text(b.east ? '↔' : '↕', 1879, 732, ice, 23, 42, 'right')
  const a = at(lip),
    end = at(lip + b.gap)
  line(1640, 832, a - 1640, '#2d5264', 23)
  line(end, landing, 1881 - end, '#2d5264', 23)
  line(1640, 832, a - 1640, ice, 3)
  line(end, landing, 1881 - end, ice, 3)
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i <= 40; i++) {
    const s = (t * i) / 40
    ctx.lineTo(at(12.8 * s - 0.1 * (1 - Math.exp(-8 * s))), 832 - scale * s * (10.4 - 14 * s))
  }
  ctx.strokeStyle = gold
  ctx.lineWidth = 3
  ctx.stroke()
  for (const x of [start, at(distance)]) {
    ctx.beginPath()
    ctx.arc(x, x === start ? 832 : landing, 4.2, 0, Math.PI * 2)
    ctx.fillStyle = white
    ctx.fill()
  }
  ctx.restore()
  text('↔  ' + b.gap + ' m', (a + end) * 0.5, 855, gold, 17, end - a - 4, 'center')
  line(1641, 881, 240)
  text('W  +  SPACE', 1641, 918, white, 20)
  const wait = g.journey.lensReady - g.time
  text(
    b.ring
      ? wait > 0
        ? 'Recharging   /   ' + Math.ceil(wait) + ' s'
        : 'Reflect shots   /   6 s'
      : b.rotor
        ? 'Northbound drift   →'
        : rise
          ? (east ? 'East  +' : 'West  ') + rise.toFixed(2) + ' m'
          : 'Both directions',
    1641,
    953,
    ice,
    18,
    240,
  )
}

// Right-hand elevation view, with the same scale on both axes. Both
// flights from a forked launcher start at the same height and speed.
export function flightPanel(ctx, selected, text, line, flight) {
  const primary = selected.find((a) => a.id === flight) || selected[0],
    { pad, deck, peak, run, points } = primary
  const twoPads = selected.some((a) => a.pad !== pad)
  const left = 1642,
    right = 1881,
    base = 862
  const low = Math.min(pad.y, deck.h)
  const k = Math.min(198 / run, (selected.length > 1 ? 89 : 109) / (peak - low))
  const X = (d) => left + 13 + d * k,
    Y = (h) => base - (h - low) * k
  ctx.save()
  line(1622, 662, 280, '#101e2d', 316)
  line(1622, 662, 280, gold, 4)
  text(
    'LAUNCH   /   ' + (twoPads ? 'TWO PADS' : selected.length > 1 ? 'TWO EXITS' : 'PROFILE'),
    left,
    698,
    gold,
    17,
    238,
  )
  for (let i = 0; i < selected.length; i++) {
    const a = selected[i]
    const active = a.id === flight
    text(
      active ? '◇' : arrow[a.direction],
      left + 8,
      727 + i * 23,
      active ? '#a5ff69' : ice,
      23,
      26,
      'center',
    )
    text(a.direction.toUpperCase(), left + 28, 727 + i * 23, white, 16, 65)
    text(deckName(a.deck), right, 727 + i * 23, active ? '#a5ff69' : ice, 18, 145, 'right')
  }
  const top = selected.length > 1 ? 765 : 745
  ctx.beginPath()
  ctx.rect(left, top, right - left, base - top + 12)
  ctx.clip()
  for (let i = 0; i < 8; i++) {
    line(left, base - i * 5 * k, right - left, '#28394a', 1)
    line(X(i * 5), top, 1, '#243444', base - top + 9)
  }
  const extent = primary.dx ? deck.w : deck.d
  const edge = Math.abs(primary.dx ? deck.x - pad.x : deck.z - pad.z) - extent
  const edgeX = X(edge),
    edgeY = Y(deck.h)
  line(left, base, 24, ice, 4)
  line(left, base + 4, 24, '#1c4952', 9)
  line(edgeX, edgeY, right - edgeX, '#30505e', 11)
  line(edgeX, edgeY, right - edgeX, ice, 3)
  ctx.strokeStyle = gold
  ctx.lineWidth = 2.7
  ctx.lineJoin = 'round'
  ctx.beginPath()
  for (const [d, h] of points) ctx.lineTo(X(d), Y(h))
  ctx.stroke()
  for (const [d, h] of [points[0], points.at(-1)]) {
    ctx.fillStyle = white
    ctx.beginPath()
    ctx.arc(X(d), Y(h), 4.3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
  text(pad.y.toFixed(1) + ' m', left, 899, gray, 17, 102)
  text(deck.h.toFixed(1) + ' m', right, 899, ice, 17, 102, 'right')
  line(left, 914, 238)
  text('RISE', left, 941, gray, 16)
  text('+' + (deck.h - pad.y).toFixed(1) + ' m', right, 941, white, 19, 130, 'right')
  text('AIR TIME', left, 966, gray, 16)
  text('~' + primary.time.toFixed(1) + ' s', right, 966, white, 19, 130, 'right')
}
