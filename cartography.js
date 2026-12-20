import { contour } from './contour.js'
import { spout, outflow } from './current.js'
import { roads, activeRoad } from './homeward.js'
import { track, trackLength } from './tram.js'
import { firebird, tideway, marrow, gullwing } from './atlas.js'
import { bellows } from './tram.js'
import { flightFocus, traceFlights, flightPanel, jumpPanel } from './launchMap.js'
import { salvageColors, ammoKeys, capacity } from './arsenal.js'
import { nearestGate, requirements, gateColor, returnName } from './gatepath.js'
import { codex, whispers, spring } from './atlas.js'
import { links, names, tokens, index, skywalk, wheelhouse, wings } from './atlas.js'
import { objective } from './journey.js'
import { deckAt, deckName, onDeck } from './waypoint.js'
import { elevation } from './layouts.js'
import { basinOutline } from './landing.js'
const pools = [-1, 1].map((s) => [s, new Path2D(basinOutline(s))])
const view = { zoom: 0 }
export function resetMap(g) {
  view.zoom = 0
  view.x = Math.round(g.p.x / 6)
  view.z = Math.round(g.p.z / 6)
  view.upper = true
}
function focusedGate(world, g) {
  return view.zoom ? nearestGate(world, view.x * 6, view.z * 6, 6) : nearestGate(world, g.p.x, g.p.z, 24)
}
export function mapKey(world, g, yaw, code, fast = false) {
  const step = fast ? 5 : 1
  switch (code) {
    case 'Digit2':
    case 'Digit3':
    case 'Digit4':
      g.journey.findAmmo(+code.at(-1) - 1)
      break
    case 'KeyE': {
      if (!view.zoom || g.journey.gate || focusedGate(world, g)) return false
      const j = g.journey
      const { selected } = flightFocus(world, j, view.x, view.z, view.upper)
      if (!selected.length) return false
      const next = (selected.findIndex((a) => a.id === j.pin?.flight) + 1) % selected.length
      if (!j.placeLaunch(selected[next].id)) return false
      j.detour = null
      view.upper = true
      break
    }
    case 'KeyG': {
      const b = focusedGate(world, g)
      if (!g.journey.toggleGate(b ?? null)) return false
      break
    }
    case 'KeyF':
      view.zoom = view.zoom ? 0 : 1
      break
    case 'Equal':
      view.zoom = Math.min(2, view.zoom + 1)
      break
    case 'Minus':
      view.zoom = Math.max(0, view.zoom - 1)
      break
    case 'KeyC':
      resetMap(g)
      view.zoom = 1
      break
    case 'KeyQ':
      view.upper = !view.upper
      break
    case 'KeyW':
    case 'ArrowUp':
      view.z -= step
      view.zoom ||= 1
      break
    case 'KeyS':
    case 'ArrowDown':
      view.z += step
      view.zoom ||= 1
      break
    case 'KeyA':
    case 'ArrowLeft':
      view.x -= step
      view.zoom ||= 1
      break
    case 'KeyD':
    case 'ArrowRight':
      view.x += step
      view.zoom ||= 1
      break
    case 'Space':
      if (!view.zoom) view.zoom = 1
      else if (g.journey.place(view.x, view.z, view.upper)) g.journey.detour = null
      break
    case 'Backspace':
      if (g.journey.detour) g.journey.detour = null
      else g.journey.erase()
      break
    default:
      return false
  }
  view.x = Math.max(-58, Math.min(58, view.x))
  view.z = Math.max(-67, Math.min(33, view.z))
  drawMap(world, g, yaw)
  return true
}
const chart = document.getElementById('chart')
const ctx = chart.getContext('2d')
export function drawMap(world, g, yaw) {
  const j = g.journey
  const hover = focusedGate(world, g),
    lock = hover || j.gate
  if (view.x === undefined) resetMap(g)
  const { zoom, x: cx, z: cz, upper } = view
  const scale = [9, 25, 48][zoom]
  const focus = world.tiles.get(index(cx * 6, cz * 6))
  const seen =
    j.seen.has(index(cx * 6, cz * 6)) || (upper && deckAt(world, cx, cz)?.marrow && j.canPin(cx, cz, true))
  const bridge = seen && deckAt(world, cx, cz)
  const wx = zoom ? cx : 0,
    wz = zoom ? cz : -17
  const screen = (x, z) => [960 + scale * (x - wx), 540 + scale * (z - wz)]
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#080d17'
  ctx.fillRect(0, 0, 1920, 1080)
  ctx.save()
  ctx.beginPath()
  ctx.rect(312, 78, 1296, 924)
  ctx.clip()
  const backdrop = ctx.createRadialGradient(960, 510, 10, 960, 510, 780)
  backdrop.addColorStop(0, '#1a2434')
  backdrop.addColorStop(1, '#0b101d')
  ctx.fillStyle = backdrop
  ctx.fillRect(312, 78, 1296, 924)
  ctx.translate(...screen(0, 0))
  ctx.scale(scale, scale)
  ctx.strokeStyle = '#39486160'
  ctx.lineWidth = 1 / scale
  ctx.beginPath()
  const interval = zoom ? 1 : 5
  for (let i = -100; i <= 100; i += interval) {
    ctx.moveTo(i, -100)
    ctx.lineTo(i, 100)
    ctx.moveTo(-100, i)
    ctx.lineTo(100, i)
  }
  ctx.stroke()
  const colors = [
    '#8b6242',
    '#b8844c',
    '#318f9f',
    '#26788f',
    '#26849b',
    '#ae6642',
    '#993929',
    '#b95333',
    '#b63a39',
    '#8157a9',
    '#875393',
    '#725997',
    '#b67439',
    '#347275',
    '#a14c7a',
    '#317583',
    '#277d80',
    '#a25730',
    '#495faf',
    '#a74166',
    '#af7437',
  ]
  for (const [id, t] of world.tiles) {
    if (Math.abs(t.x - wx) * scale > 690 || Math.abs(t.z - wz) * scale > 510) continue
    const hidden =
      (t.area === 0 && t.x < -11 && t.z >= 24) ||
      (t.area === 4 && t.x < -51) ||
      (t.area === 7 && t.x > 51 && t.z < 13) ||
      (t.x >= 3 && t.x <= 6 && t.z < -28 && t.z >= -31)
    if (hidden) {
      const lock = t.z >= 24 ? 64 : t.x < -51 ? 128 : t.x > 51 ? 256 : 512
      if (!(j.mask & lock)) continue
    }
    ctx.fillStyle = j.seen.has(id) ? colors[t.area] : '#303746'
    ctx.fillRect(t.x - 0.5, t.z - 0.5, 1.05, 1.05)
  }
  for (const [s, path] of pools) {
    if (!j.seen.has(index(18 * s, 137))) continue
    ctx.fillStyle = '#175b74'
    ctx.strokeStyle = '#7adaee'
    ctx.lineWidth = 0.084
    ctx.fill(path)
    ctx.stroke(path)
    ctx.beginPath()
    ctx.moveTo(3 * s - 0.39, 23.1)
    ctx.lineTo(3 * s, 22.53)
    ctx.lineTo(3 * s + 0.39, 23.1)
    ctx.lineWidth = 0.21
    ctx.strokeStyle = '#a1fffa'
    ctx.stroke()
  }
  // Three measured contours per terrace make the steep approaches visible.
  for (const t of world.terrain) {
    if (!j.seen.has(index(t.x, t.z))) continue
    for (const f of [0.25, 0.5, 0.75]) {
      const bounds = contour(t, f, 1 / 6)
      ctx.fillStyle = '#ffecd612'
      ctx.strokeStyle = '#ffdeb84a'
      ctx.lineWidth = 0.085
      ctx.fillRect(...bounds)
      ctx.strokeRect(...bounds)
    }
  }
  if (j.mask & 2 && j.seen.has(index(spout.x, spout.z))) {
    ctx.beginPath()
    for (let i = 0; i <= 28; i++) {
      const [x, z] = outflow(i)
      ctx.lineTo(x / 6, z / 6)
    }
    ctx.lineWidth = 0.34
    ctx.strokeStyle = '#55c6d9'
    ctx.stroke()
  }
  for (const a of j.mask & 2
    ? [...world.pads, spout, firebird, tideway, bellows, marrow]
    : [...world.pads, firebird, tideway, bellows, marrow]) {
    if (!j.seen.has(index(a.x, a.z))) continue
    ctx.beginPath()
    ctx.arc(a.x / 6, a.z / 6, 0.56, 0, Math.PI * 2)
    ctx.lineWidth = 0.23
    ctx.strokeStyle = '#91fff6'
    ctx.stroke()
    if (a === bellows) {
      for (const d of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(a.x / 6 - 0.4, -2 + d * 0.47)
        ctx.lineTo(a.x / 6, -2 + d * 1.12)
        ctx.lineTo(a.x / 6 + 0.4, -2 + d * 0.47)
        ctx.stroke()
      }
    }
    if (a === tideway) {
      ctx.beginPath()
      ctx.moveTo(-26.38, 11.55)
      ctx.lineTo(-26, 10.84)
      ctx.lineTo(-25.62, 11.55)
      ctx.stroke()
    }
    if (a === firebird) {
      ctx.beginPath()
      ctx.moveTo(23.55, 23.62)
      ctx.lineTo(22.84, 24)
      ctx.lineTo(23.55, 24.38)
      ctx.stroke()
    }
  }
  // Outline terrace tops.
  for (const t of world.terrain) {
    if (!j.seen.has(index(t.x, t.z))) continue
    ctx.lineWidth = 0.09
    ctx.fillStyle = '#ffdeb82b'
    ctx.strokeStyle = '#ffefc990'
    const top = contour(t, 1, 1 / 6)
    ctx.fillRect(...top)
    ctx.strokeRect(...top)
  }
  for (const road of roads) {
    if (!activeRoad(road, j.mask)) continue
    ctx.strokeStyle = road.final ? '#ffc458' : road.side < 0 ? '#ff579b' : '#28ecef'
    ctx.lineWidth = 0.21
    ctx.beginPath()
    let active = false
    for (let i = 0; i < road.stations.length; i += 3) {
      const { x, z } = road.stations[i]
      if (!j.seen.has(index(x, z))) {
        active = false
        continue
      }
      if (!active) ctx.moveTo(x / 6, z / 6)
      else ctx.lineTo(x / 6, z / 6)
      active = true
      if (i % 42 === 21) {
        const prev = road.stations[i - 3]
        const dx = (x - prev.x) * 0.46,
          dz = (z - prev.z) * 0.46
        for (const s of [-1, 1]) {
          ctx.lineTo(x / 6 - dx + s * dz, z / 6 - dz - s * dx)
          ctx.moveTo(x / 6, z / 6)
        }
      }
    }
    ctx.stroke()
  }
  for (const a of world.lifts) {
    if (!j.seen.has(index(a.x, a.z))) continue
    ctx.fillStyle = '#56ffe88a'
    ctx.fillRect((a.x - a.w) / 6, (a.z - a.d) / 6, a.w / 3, a.d / 3)
    ctx.lineWidth = 0.21
    ctx.strokeStyle = '#cffffd'
    ctx.beginPath()
    ctx.moveTo(a.x / 6 - 0.66, a.z / 6 + 0.31)
    ctx.lineTo(a.x / 6, a.z / 6 - 0.58)
    ctx.lineTo(a.x / 6 + 0.66, a.z / 6 + 0.31)
    ctx.stroke()
  }
  ctx.save()
  if (zoom && !upper) ctx.globalAlpha = 0.25
  if (g.tram && j.seen.has(index(228, 120))) {
    ctx.strokeStyle = '#ffae52'
    ctx.lineWidth = 0.21
    ctx.beginPath()
    for (let i = 0; i <= 40; i++) {
      const { x, z } = track((trackLength * i) / 40)
      ctx.lineTo(x / 6, z / 6)
    }
    ctx.stroke()
    ctx.fillStyle = '#ffdb75'
    ctx.fillRect((g.tram.x - 4) / 6, (g.tram.z - 5) / 6, 8 / 6, 10 / 6)
    if (g.tram.ride) {
      ctx.strokeStyle = '#80fff9'
      ctx.beginPath()
      ctx.moveTo(45, 10)
      ctx.lineTo(45, 5)
      ctx.lineTo(44.4, 6)
      ctx.moveTo(45, 5)
      ctx.lineTo(45.6, 6)
      ctx.stroke()
      if (j.mask & 4) {
        ctx.strokeStyle = '#ffce62'
        ctx.beginPath()
        ctx.moveTo(45, 7.5)
        ctx.lineTo(46.5, 1)
        ctx.lineTo(45.7, 1.8)
        ctx.moveTo(46.5, 1)
        ctx.lineTo(46.88, 2.1)
        ctx.stroke()
      }
    }
  }
  for (const b of world.spans) {
    if (b.tailrace) {
      if (!j.seen.has(index(wheelhouse.x, wheelhouse.z)) && !j.seen.has(index(b.x, b.z))) continue
      ctx.fillStyle = '#8fe8ff4d'
      ctx.strokeStyle = '#8fe8ff'
      ctx.lineWidth = 0.11
      ctx.fillRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, b.d / 3)
      ctx.strokeRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, b.d / 3)
      if (b.rainrunner && upper && j.seen.has(index(-96, 120))) {
        ctx.strokeStyle = '#ffce72'
        ctx.beginPath()
        for (const s of [-1, 1])
          for (const i of [0, 1]) {
            const x = -16 + s * (0.54 + i * 0.61)
            ctx.moveTo(x - s * 0.32, 19.65)
            ctx.lineTo(x, 20)
            ctx.lineTo(x - s * 0.32, 20.35)
          }
        ctx.stroke()
      }
      if (b.lunar && !(j.moons & b.lunar)) {
        ctx.fillStyle = '#ffda78'
        ctx.beginPath()
        ctx.arc(b.x / 6, b.z / 6, 0.56, 0.45, 4.27)
        ctx.arc(b.x / 6 + 0.19, b.z / 6 - 0.18, 0.48, 4.27, 0.45, true)
        ctx.fill()
      }
      continue
    }
    if (
      b.skyrail &&
      !world.pads.some((a) => a.skyrail && j.seen.has(index(a.x, a.z))) &&
      !j.seen.has(index(b.x, b.z))
    )
      continue
    if (b.marrow && ![-174, -150].some((x) => j.seen.has(index(x, b.z)))) continue
    if (b.corona && !j.seen.has(index(b.x, b.z))) continue
    if ((b.storm || b.flywheel || b.skyglass) && !j.seen.has(index(b.x, b.z))) continue
    if (
      b.flywheel ||
      b.marrow ||
      b.skyglass ||
      b.storm ||
      b.gull ||
      b.corona ||
      b.walk ||
      b.ship ||
      b.choir ||
      b.crown ||
      b.skyrail ||
      b.foundry
    ) {
      if (b.foundry && !j.seen.has(index(b.x, b.z))) continue
      if (b.crown && !j.seen.has(index(b.x, b.z))) continue
      if (b.choir && !j.seen.has(index(b.x, b.z))) continue
      if ((b.ship || b.chancel || b.wing) && !j.seen.has(index(b.x, b.z))) continue
      if (!b.marrow && !world.lifts.some((a) => j.seen.has(index(a.x, a.z))) && !j.seen.has(index(b.x, b.z)))
        continue
      ctx.fillStyle = '#a1f4ff49'
      ctx.strokeStyle = '#a1f4ff'
      ctx.lineWidth = 0.099
      ctx.fillRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, b.d / 3)
      ctx.strokeRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, b.d / 3)
      continue
    }
    if (!j.seen.has(index(b.x, b.z))) continue
    ctx.fillStyle = '#8fe8ff'
    ctx.fillRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, 0.16)
    ctx.fillRect((b.x - b.w) / 6, (b.z + b.d) / 6, b.w / 3, 0.16)
  }
  ctx.restore()
  if (zoom) {
    if (upper && gullwing.some(a=>j.seen.has(index(a.x,a.z)))) {
      ctx.save()
      ctx.strokeStyle='#ffdb89'
      ctx.lineWidth=.11
      ctx.setLineDash([.33,.24])
      ctx.beginPath()
      ctx.moveTo(gullwing[0].x/6,gullwing[0].z/6)
      ctx.lineTo(gullwing[1].x/6,gullwing[1].z/6)
      ctx.stroke()
      ctx.setLineDash([])
      for (const a of gullwing) {
        ctx.beginPath()
        ctx.arc(a.x/6,a.z/6,.5,0,Math.PI*2)
        ctx.stroke()
      }
      ctx.restore()
    }
    if (upper && g.ferry && j.seen.has(index(-264, -18))) {
      const { x, z } = g.ferry
      ctx.save()
      ctx.translate(x / 6, z / 6)
      ctx.fillStyle = '#ffe585'
      ctx.beginPath()
      ctx.moveTo(0, -0.96)
      for (const [u, v] of [
        [1.49, 0.47],
        [0.42, 0.25],
        [0, 0.94],
        [-0.42, 0.25],
        [-1.49, 0.47],
      ])
        ctx.lineTo(u, v)
      ctx.fill()
      ctx.restore()
    }
    if (upper && j.fired) {
      const x = spring.x / 6,
        z = spring.z / 6
      ctx.strokeStyle = '#5dfff5'
      ctx.lineWidth = 0.11
      ctx.beginPath()
      ctx.arc(x, z, 0.35, 0, Math.PI * 2)
      ctx.moveTo(x - 0.36, z)
      ctx.lineTo(x - 2.52, z)
      ctx.moveTo(x - 2.06, z - 0.27)
      ctx.lineTo(x - 2.52, z)
      ctx.lineTo(x - 2.06, z + 0.27)
      ctx.stroke()
    }
  }
  for (const a of g.loot) {
    if (a.wait > 0 || !j.seen.has(index(a.pos.x, a.pos.z))) continue
    if (
      zoom &&
      !upper &&
      world.spans.some(
        (b) =>
          Math.abs(a.pos.y - b.h - 0.87) < 0.1 &&
          Math.abs(a.pos.x - b.x) <= b.w &&
          Math.abs(a.pos.z - b.z) <= b.d,
      )
    )
      continue
    ctx.fillStyle = salvageColors[a.slot] || { hp: '#ff7670', armor: '#61efef', ammo: '#ffc46c' }[a.type]
    const x = a.pos.x / 6,
      z = a.pos.z / 6
    if (zoom && a.slot) {
      ctx.save()
      ctx.translate(x, z)
      const factor = Math.min(1, 17 / scale)
      ctx.scale(factor, factor)
      ctx.strokeStyle = '#09101a'
      ctx.lineWidth = 0.16
      ctx.beginPath()
      if (a.slot === 1) {
        ctx.rect(-0.48, -0.47, 0.38, 0.94)
        ctx.rect(0.1, -0.47, 0.38, 0.94)
      } else if (a.slot === 2) {
        ctx.moveTo(0.28, -0.75)
        for (const [x, z] of [
          [-0.58, 0.12],
          [-0.09, 0.12],
          [-0.28, 0.75],
          [0.58, -0.12],
          [0.08, -0.12],
        ])
          ctx.lineTo(x, z)
        ctx.closePath()
      } else {
        ctx.moveTo(0, -0.69)
        ctx.lineTo(-0.56, 0.54)
        ctx.lineTo(0, 0.27)
        ctx.lineTo(0.56, 0.54)
        ctx.closePath()
      }
      ctx.stroke()
      ctx.fill()
      ctx.restore()
    } else ctx.fillRect(x - 0.26, z - 0.26, 0.52, 0.52)
  }
  for (const b of world.blocks)
    if (
      b.pier ||
      (b.breakwater && !b.open && j.seen.has(index(b.x, b.z))) ||
      (b.column && !b.bottom && b.w >= 1.5 && j.seen.has(index(b.x, b.z))) ||
      (b.mask && !b.open && b.mask < 64)
    ) {
      if (b.pier && !j.seen.has(index(b.x, b.z))) continue
      // When looking down on a deck, hide supports that end at its soffit.
      if (
        zoom &&
        upper &&
        b.pier &&
        world.spans.some(
          (d) =>
            d.bottom >= b.h - 0.01 && Math.abs(b.x - d.x) + b.w <= d.w && Math.abs(b.z - d.z) + b.d <= d.d,
        )
      )
        continue
      ctx.fillStyle = b.mask ? '#ffc04f' : b.breakwater ? '#ad6941' : '#0c101c'
      ctx.fillRect((b.x - b.w) / 6, (b.z - b.d) / 6, b.w / 3, b.d / 3)
    }
  ctx.textAlign = 'center'
  const annotations = []
  const flights = zoom ? flightFocus(world, j, cx, cz, upper) : null
  if (flights) traceFlights(ctx, scale, flights, annotations)
  if (world.roseGate && j.seen.has(index(270, -282))) {
    if (!world.roseGate.open) {
      ctx.fillStyle = '#fe528d'
      ctx.fillRect(43.5, -47.09, 3, 0.18)
    }
    for (let i = 0; i < 2; i++) {
      ctx.beginPath()
      ctx.arc(44.25 + i * 1.5, -47, 0.36, 0, Math.PI * 2)
      ctx.strokeStyle = j.prisms & (1 << i) ? '#76fff5' : '#ff699f'
      ctx.lineWidth = 0.16
      ctx.stroke()
    }
  }
  if (world.fracture && !world.fracture.open && j.seen.has(index(-66, -186))) {
    ctx.strokeStyle = '#ff7644'
    ctx.lineWidth = 0.21
    ctx.beginPath()
    ctx.moveTo(-11, -32.5)
    ctx.lineTo(-11.21, -31.25)
    ctx.lineTo(-10.8, -31.53)
    ctx.lineTo(-11, -29.5)
    ctx.stroke()
  }
  for (const [x, z, r] of [
    [g.p.x / 6, g.p.z / 6, 17],
    ...(zoom ? [[cx, cz, 23]] : []),
    ...(j.pin ? [[j.pin.x, j.pin.z, 15]] : []),
  ]) {
    for (const dy of [-r + 6, 6, r + 6]) annotations.push({ x, y: z + dy / scale, span: r / scale })
  }
  function label(msg, x, z, c = '#ffefd6', size = 1.48) {
    ctx.font = 'bold ' + (size * (zoom ? 13 : 10.4)) / scale + 'px Arial'
    if (zoom) {
      const [u, v] = screen(x, z)
      if (u < 312 || u > 1608 || v < 78 || v > 1002) return
      const margin = ctx.measureText(msg).width / 2 + 9 / scale
      x = Math.max(wx - 648 / scale + margin, Math.min(wx + 648 / scale - margin, x))
      z = Math.max(wz - 436 / scale, Math.min(wz + 448 / scale, z))
    }
    const span = ctx.measureText(msg).width / 2 + 5 / scale
    const height = (zoom ? 23 : 17) / scale
    const row = [0, 1, -1, 2, -2, 3, -3]
      .map((n) => z + n * height)
      .find(
        (y) =>
          Math.abs(y - wz) < 458 / scale &&
          annotations.every((a) => Math.abs(a.x - x) >= a.span + span || Math.abs(a.y - y) >= height * 0.96),
      )
    if (row === undefined) return
    z = row
    annotations.push({ x, y: z, span })
    ctx.strokeStyle = '#090d18'
    ctx.lineWidth = 4 / scale
    ctx.strokeText(msg, x, z)
    ctx.fillStyle = c
    ctx.fillText(msg, x, z)
  }
  const routes = j.routes(),
    supplies = j.supplies(),
    supply = j.supplyGuide(),
    picked = supply || routes.find((a) => a.name === j.guidance)
  if (picked) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(g.p.x / 6, g.p.z / 6)
    for (const [i, t] of picked.path.entries()) {
      if (supply && i === picked.path.length - 1) {
        const from = picked.path[i - 1] || { x: g.p.x / 6, z: g.p.z / 6 }
        const d = Math.hypot(t.x - from.x, t.z - from.z) * scale
        if (d > 18) ctx.lineTo(t.x + ((from.x - t.x) * 18) / d, t.z + ((from.z - t.z) * 18) / d)
      } else ctx.lineTo(t.x, t.z)
    }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.lineWidth = (zoom ? 9 : 7) / scale
    ctx.strokeStyle = '#080916'
    ctx.stroke()
    ctx.lineWidth = (zoom ? 5 : 3.8) / scale
    ctx.strokeStyle = picked.color
    ctx.setLineDash([11 / scale, 5 / scale])
    ctx.stroke()
    ctx.restore()
  }
  if (zoom) {
    for (const b of world.doors) {
      if ((b.mask >= 64 && !b.open) || !j.seen.has(index(b.x, b.z))) continue
      const text = {
        1: 'SLUICE',
        2: 'TIDE KEY',
        4: 'HOIST',
        8: 'EMBER KEY',
        10: 'BOTH KEYS',
        16: 'WEST BEACON',
        32: 'EAST BEACON',
        48: 'BOTH BEACONS',
      }
      label(
        b.open ? '✓ OPEN' : text[b.mask & ~j.mask],
        b.x / 6,
        b.z / 6 - 0.34,
        b.open ? '#85ebbb' : '#ffce7a',
        1.14,
      )
    }
    if (upper)
      for (const b of world.spans) {
        if (
          (b.marrow ? ![-174, -150].some((x) => j.seen.has(index(x, b.z))) : !j.seen.has(index(b.x, b.z))) ||
          (b.skyglass && b.z < -192 && j.seen.has(index(138, -173.75))) ||
          (b.corona && b.back) ||
          (b.crown && !b.rotor) ||
          (b.lunar && b.lunar !== 1) ||
          (b.walk &&
            b.x &&
            !b.chancel &&
            !b.harp &&
            !b.rainrunner &&
            !(b.firebird && b.z > 123) &&
            (!b.wing || b.turn)) ||
          (b.tailrace && (b.d > b.w || (b.archive && b.z !== 94) || (b.tideway && b.z !== 48)))
        )
          continue
        label(
          deckName(b).toUpperCase() + '   +' + b.h + ' M',
          b.x / 6,
          b.z / 6 - b.d / 6 - 0.36,
          '#b3f6ff',
          1.28,
        )
      }
  }
  if (j.seen.has(index(168, -3)))
    label(j.fired || !upper ? 'DRY DOCK' : '✦  BROADSIDE', 28, 2.4, '#9bfff2', 1.32)
  for (const [x, z, id] of [
    [-21, 14, 2],
    [-39, 18, 3],
    [-43, -4, 4],
    [19, 12, 5],
    [28, 20, 6],
    [43, 15, 7],
    [43, -6, 8],
    [-20, -28, 10],
    [-53, -26, 16],
    [42, 30, 17],
    [-16, 20, 18],
    [14, 30, 19],
    [10, 13, 20],
    [20, -32, 11],
  ]) {
    if (j.seen.has(index(x * 6, z * 6)) && !(zoom && upper && (id === 8 || id === 4 || id === 20)))
      label(names[id].toUpperCase(), x, z, '#dde3ef', 1.25)
  }
  for (const side of [-1, 1]) {
    const x = -53 + side * 5
    if (!j.seen.has(index(x * 6, -156))) continue
    const lit = j.pearl & (side < 0 ? 1 : 2)
    ctx.strokeStyle = lit ? '#99ffee' : '#ff9ece'
    ctx.lineWidth = 0.22
    ctx.beginPath()
    ctx.arc(x, -26, 0.72, 0, Math.PI * 2)
    ctx.stroke()
    if (zoom) label(lit ? '✓ LIT' : 'PEARL', x, -24, ctx.strokeStyle, 1.14)
  }
  if (upper && !j.codex && j.seen.has(index(codex.x, codex.z)))
    label('✦  GILDED CODEX', codex.x / 6, codex.z / 6, '#ffe578', 1.25)
  if (j.codex)
    whispers.forEach(([x, z], i) => {
      if (j.mask & (64 << i)) return
      ctx.strokeStyle = '#ffe578'
      ctx.lineWidth = 0.25
      ctx.beginPath()
      ctx.arc(x, z, 0.83, 0, Math.PI * 2)
      ctx.stroke()
      label(j.canPin(x, z, false) ? 'SWITCH' : 'SWITCH • LOCKED', x, z - 1.6, '#ffe578', 1.2)
    })
  for (let [i, [x, z, n, c]] of tokens.entries()) {
    if (i >= 6 && !(j.mask & (1 << i))) continue
    const got = (i >= 6 ? j.secrets : j.mask) & (1 << i)
    ctx.fillStyle = got ? '#779483' : c
    ctx.beginPath()
    ctx.arc(x, z, 1.04, 0, 7)
    ctx.fill()
    label((got ? '✓ ' : '') + n.toUpperCase(), x, z - 1.82, got ? '#98b7ac' : c)
  }
  if ((j.mask & 10) === 10) {
    label('MOONWELL', -39, -26, '#9bfbff')
    label('GLASS STAIR', 21, -21, '#e1a4ff')
  }
  if (j.mask & 2) label('AQUEDUCT', -22, -15, '#57dfff')
  if (j.mask & 8) label('VIADUCT', 25, -17, '#ffb581')
  if (upper && j.seen.has(index(0, skywalk.z)) && !j.claimedSun)
    label('✦  OVERDRIVE', 0, skywalk.z / 6 + 0.42, '#ffec75', 1.31)
  if (j.seen.has(index(wheelhouse.x, wheelhouse.z))) {
    label('⚙', wheelhouse.x / 6, wheelhouse.z / 6 + 0.9, '#73ffe3', 2.94)
    if (upper && !j.wings) label('GALE WINGS', wings.x / 6, wings.z / 6 + 1.86, '#abffe1', 1.34)
  }
  label('ORRERY', 0, 3)
  label('NORTH NAVE', 0, -22)
  label('BLACK SUN', 0, -53)
  label('EXIT', 0, -61, '#64ffcc')
  if ((j.mask & 10) === 10) {
    label('LEVIATHAN GRAVE', -39, -47, '#84ffe4')
    label('PRISM GARDENS', 46, -39, '#ffb3da')
  }
  if (g.clear) {
    for (const [x, z] of links) label('✦  WARP', x / 6, z / 6, '#66dfff', 1.55)
    for (const a of j.remaining()) {
      ctx.beginPath()
      ctx.arc(a.x / 6, a.z / 6, 0.53, 0, Math.PI * 2)
      ctx.lineWidth = 0.21
      ctx.strokeStyle = '#250919'
      ctx.stroke()
      ctx.fillStyle = '#ff544e'
      ctx.fill()
    }
    if (picked?.target) {
      const { x, z } = picked.target
      ctx.beginPath()
      ctx.arc(x / 6, z / 6, 1.37, 0, Math.PI * 2)
      ctx.lineWidth = 0.64
      ctx.strokeStyle = '#270c20'
      ctx.stroke()
      ctx.lineWidth = 0.28
      ctx.strokeStyle = '#ffec84'
      ctx.stroke()
    }
  }
  ctx.save()
  ctx.translate(g.p.x / 6, g.p.z / 6)
  ctx.rotate(-yaw)
  ctx.scale(10 / scale, 10 / scale)
  ctx.strokeStyle = '#050910'
  ctx.fillStyle = '#fff'
  ctx.lineWidth = 0.29
  ctx.beginPath()
  ctx.moveTo(0, -1.84)
  ctx.lineTo(1.15, 1.5)
  ctx.lineTo(0, 0.98)
  ctx.lineTo(-1.15, 1.5)
  ctx.closePath()
  ctx.stroke()
  ctx.fill()
  ctx.restore()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  if (j.pin) {
    ctx.save()
    ctx.translate(...screen(j.pin.x, j.pin.z))
    ctx.rotate(Math.PI / 4)
    ctx.lineWidth = 7
    ctx.strokeStyle = '#0a1622'
    ctx.strokeRect(-9, -9, 18, 18)
    ctx.lineWidth = 3
    ctx.strokeStyle = '#a5ff69'
    ctx.strokeRect(-9, -9, 18, 18)
    ctx.restore()
  }
  const valid = zoom && j.canPin(cx, cz, upper)
  if (supply) {
    const { x, z } = supply.item.pos
    ctx.save()
    ctx.translate(...screen(x / 6, z / 6))
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(s * 7, t * 18)
        ctx.lineTo(s * 18, t * 18)
        ctx.lineTo(s * 18, t * 7)
        ctx.lineWidth = 7
        ctx.strokeStyle = '#060c15'
        ctx.stroke()
        ctx.lineWidth = 3
        ctx.strokeStyle = supply.color
        ctx.stroke()
      }
    ctx.restore()
  }
  for (const b of new Set([hover, j.gate])) {
    if (!b) continue
    const [x, y] = screen(b.x / 6, b.z / 6)
    const w = (b.w * scale) / 6 + 9,
      h = (b.d * scale) / 6 + 9
    ctx.lineWidth = 3
    ctx.strokeStyle = b === j.gate ? '#99f5ea' : gateColor
    ctx.strokeRect(x - w, y - h, w * 2, h * 2)
  }
  if (zoom) {
    ctx.strokeStyle = valid ? '#b9ff89' : '#ff8466'
    ctx.lineWidth = 3
    ctx.beginPath()
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        ctx.moveTo(960 + a * 10, 540 + b * 23)
        ctx.lineTo(960 + a * 23, 540 + b * 23)
        ctx.lineTo(960 + a * 23, 540 + b * 10)
      }
    ctx.stroke()
  }
  ctx.restore()
  const gold = '#ffbd68',
    ice = '#99f5ea',
    ink = '#edf1fa',
    gray = '#9bacc3'
  function text(msg, x, y, color = ink, size = 20, width = 266, align = 'left') {
    ctx.font = 'bold ' + size + 'px Arial'
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.fillText(msg, x, y, width)
  }
  function line(x, y, w, c = '#283246', h = 2) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function key(k, description, y) {
    line(1635, y - 23, 91, '#202b3d', 32)
    text(k, 1681, y, ink, 16, 85, 'center')
    text(description, 1740, y, gray, 18, 160)
  }
  line(0, 76, 1920)
  line(0, 1002, 1920)
  line(0, 76, 310, gold, 3)
  text('III    /    SUNKEN MERIDIAN', 30, 49, gold, 26, 430)
  text((j.landmark || names[j.area]).toUpperCase(), 960, 49, ink, 29, 770, 'center')
  text(
    zoom ? 'LOCAL    /    ' + (zoom === 1 ? '2.7' : '5.1') + '×' : 'FULL MAP    /    1×',
    1890,
    48,
    ice,
    21,
    355,
    'right',
  )
  text('ROUTE GUIDE', 29, 136, gold, 24)
  text('R    /    Cycle destination', 29, 171, gray, 19)
  const stride = Math.min(81, Math.floor(323 / Math.max(1, routes.length)))
  for (const [i, r] of routes.entries()) {
    const top = 207 + i * stride
    line(22, top, 267, picked === r ? '#243344' : '#101927', stride - 5)
    line(22, top, 5, r.color, stride - 5)
    if (stride < 49) {
      text((picked === r ? '▶ ' : '') + r.name.toUpperCase(), 38, top + stride * 0.61, r.color, 16, 157)
      text(
        '~' + Math.round(r.distance ?? r.path.length * 6) + ' m',
        278,
        top + stride * 0.61,
        gray,
        15,
        76,
        'right',
      )
      continue
    }
    text(
      (picked === r ? '▶  ' : '') + r.name.toUpperCase(),
      42,
      top + stride * 0.36,
      r.color,
      stride < 60 ? 17 : 20,
      236,
    )
    text(
      (r.tip ? r.tip + '   /   ' : '') + '~' + Math.round(r.distance ?? r.path.length * 6) + ' m',
      42,
      top + stride * 0.73,
      gray,
      stride < 60 ? 15 : 18,
      236,
    )
  }
  text('FIND AMMO', 29, 559, gold, 19)
  for (let i = 1; i <= 3; i++) {
    const selected = supply?.slot === i,
      r = selected ? supply : supplies[i]
    const y = 561 + i * 43
    const c = r ? salvageColors[i] : '#8290a1'
    line(22, y - 25, 267, selected ? '#243344' : '#101927', 37)
    line(22, y - 25, 5, c, 37)
    text(String(i + 1), 47, y, c, 19, 24, 'center')
    text(ammoKeys[i].toUpperCase(), 73, y, c, 17, 100)
    text(
      r ? (selected ? '▶ ' : '') + Math.round(r.distance) + ' m' : g.ammo[i] === capacity[i] ? 'FULL' : '—',
      277,
      y,
      selected ? ink : gray,
      18,
      98,
      'right',
    )
  }
  line(29, 713, 253)
  text('EXPLORED', 29, 758, gray, 18)
  text(Math.floor((j.seen.size / world.tiles.size) * 100) + '%', 280, 758, ice, 22, 100, 'right')
  line(29, 779, 251)
  line(29, 779, (251 * j.seen.size) / world.tiles.size, ice, 4)
  text('KILLS', 29, 843, gray, 18)
  text(g.kills + ' / ' + j.total, 280, 843, ink, 24, 148, 'right')
  text('SECRETS', 29, 905, gray, 18)
  text(j.secrets.toString(2).split('1').length - 1 + ' / 4', 280, 905, ink, 24, 148, 'right')
  const current = onDeck(world, g.p)
  text(current ? deckName(current).toUpperCase() : 'ELEVATION', 29, 968, gray, 17, 163)
  text(Math.round(g.p.y - 1.65) + ' m', 280, 968, ink, 22, 90, 'right')
  text('SURVEY', 1635, 136, gold, 24)
  key('F', 'Local / full map', 185)
  key('WHEEL', 'Zoom', 229)
  key('WASD', 'Pan', 273)
  key('SHIFT', 'Pan faster', 317)
  key('C', 'Center on you', 361)
  key('Q', upper ? 'Show floor' : 'Show decks', 405)
  key('SPACE', 'Set marker', 449)
  key('BKSP', supply ? 'End ammo route' : 'Clear marker', 493)
  if (!hover && flights?.selected.length && !j.gate)
    key(
      'E',
      flights.selected.length > 1 && flights.selected.some((a) => a.id === j.pin?.flight)
        ? 'Other landing'
        : 'Mark landing',
      537,
    )
  else key('G', j.gate && (!hover || hover === j.gate) ? 'Stop gate route' : 'Track gate', 537)
  line(1635, 559, 252)
  if (zoom) {
    const y = bridge && upper ? bridge.h : elevation(world.terrain, cx * 6, cz * 6)
    text(
      !seen
        ? 'UNSURVEYED'
        : bridge && upper
          ? deckName(bridge).toUpperCase()
          : (focus.landmark || names[focus.area]).toUpperCase(),
      1635,
      591,
      ink,
      20,
    )
    text(
      valid
        ? (bridge && upper ? 'DECK' : 'FLOOR') + '   /   ' + y.toFixed(1) + ' m'
        : !focus
          ? 'Outside route'
          : seen
            ? 'Blocked'
            : 'Explore to mark',
      1635,
      623,
      valid ? ice : '#ff9472',
      19,
    )
  } else {
    text('NORTH   ↑', 1635, 591, ink, 20)
    text('1 grid square   /   30 m', 1635, 623, gray, 18)
  }
  line(1635, 642, 252)
  const legend = [
    ['■', 'Health', '#ff7670'],
    ['■', 'Armor', '#61efef'],
    ['■', 'Ammo', '#ffc46c'],
    ['━', 'Locked gate', '#ffcf74'],
    ['○', 'Launch pad', '#91fff6'],
    ['▤', 'Upper deck', '#a1f4ff'],
    ['◇', 'Marker', '#a5ff69'],
  ]
  if (g.clear) legend.push(['●', 'Patrol', '#ff7461'])
  if (lock) {
    const active = lock === j.gate
    line(1622, 662, 280, '#111d2a', 316)
    line(1622, 662, 280, active ? ice : gold, 4)
    text(active ? 'GATE ROUTE' : 'LOCKED GATE', 1640, 695, active ? ice : gold, 16)
    text(lock.name.toUpperCase(), 1640, 722, ink, 23, 242)
    const all = requirements(lock.mask)
    const items = tokens.slice(0, 6).filter((t, i) => all & (1 << i))
    let y = 753
    for (const t of items) {
      const done = j.mask & (1 << tokens.indexOf(t))
      const current = active && j.guidance === t[2]
      text(done ? '✓' : current ? '▶' : '○', 1649, y, done ? '#80ffb0' : t[3], 19, 24, 'center')
      text(t[2], 1675, y, done ? gray : current ? t[3] : ink, 19, 208)
      y += 29
    }
    line(1640, 922, 240)
    text(
      !active
        ? 'G    /    Guide me'
        : j.guidance === returnName
          ? '▶  Return to gate'
          : 'Then return to gate',
      1640,
      956,
      active ? ice : gold,
      19,
      240,
    )
  } else if (flights?.jump) jumpPanel(ctx, flights.jump, g, text, line)
  else if (flights?.selected.length) flightPanel(ctx, flights.selected, text, line, j.pin?.flight)
  else
    legend.forEach(([icon, name, c], i) => {
      text(icon, 1649, 688 + 40 * i, c, 23, 39, 'center')
      text(name, 1682, 688 + 40 * i, ink, 19)
    })
  text('TAB    /    RESUME', 30, 1050, gold, 22)
  text(objective(j), 960, 1050, ink, 21, 1000, 'center')
  text(zoom ? (upper ? 'UPPER DECKS' : 'GROUND LEVEL') : 'TACTICAL MAP', 1890, 1050, gray, 19, 277, 'right')
}
