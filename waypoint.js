import { spout } from './current.js'
import { launches } from './launch.js'
import { bellows } from './tram.js'
import {
  U,
  cell,
  loc,
  wheelhouse,
  skywalk,
  prisms,
  firebird,
  tideway,
  marrow,
  emberline,
  reef,
  siren,
  crown,
  spring,
  stormSteps,
  pistonSteps,
} from './atlas.js'
const inside = (b, x, z, r = 0) => Math.abs(x - b.x) <= b.w + r && Math.abs(z - b.z) <= b.d + r
export const deckAt = (world, x, z) => world.spans.find((b) => inside(b, x * U, z * U))
export const onDeck = (world, p) => world.spans.find((b) => p.y >= b.h + 1.58 && inside(b, p.x, p.z, 0.44))
const pinColor = '#a5ff69'
// A floor flood cannot distinguish a bridge from the gallery beneath it.
// Only commit to the high shortcut from a terrace or in mid-crossing.
export function reefRoute(p, targetX, name, color) {
  const across = Math.abs(p.z - siren.z) <= 3.44
  const startX = reef.x + Math.sign(p.x - reef.x) * reef.reach
  if (p.y < reef.h + 1.58 || p.y > reef.h + 6 || Math.abs(p.x - reef.x) > 37) return
  if (!across && (p.z < siren.z || p.z > reef.z + 7 || Math.abs(p.x - startX) > 7.8)) return
  const path = []
  const add = (x, z) => path.push({ x: x / U, z: z / U })
  let tip
  if (across) {
    if (Math.abs(p.x - targetX) > 2) {
      add(targetX, siren.z)
      tip = 'Cross bridge'
    } else tip = 'Jump south'
  } else if (startX !== targetX) {
    if (p.z > -172) add(startX, -174)
    add(startX, siren.z)
    add(targetX, siren.z)
    tip = p.z > -169 ? 'North bridge' : 'Jump north'
  }
  add(targetX, reef.z)
  return measure(p, path, name, color, tip)
}
function measure(p, path, name, color, tip, access) {
  let distance = 0
  const tail = []
  for (let i = path.length - 1; i >= 0; i--) {
    tail[i] = distance
    const prev = i ? path[i - 1] : { x: p.x / U, z: p.z / U }
    distance += Math.hypot(path[i].x - prev.x, path[i].z - prev.z) * U
  }
  return { path, name, color, access, tip, distance, tail }
}
export const deckName = (b) =>
  b.rainrunner
    ? 'Rainrunner'
    : b.gull ? 'Gullwing'
    : b.skiff ? 'Finwalk'
    : b.pass
      ? 'Sun Balcony'
      : b.marrow
        ? 'Marrow Bridge'
        : b.petal
          ? 'Rosewalk'
          : b.emberline
            ? 'Emberline'
            : b.tideway
              ? 'Tideway'
              : b.firebird
                ? 'Firebird'
                : b.skyglass
                  ? 'Skyglass'
                  : b.harp
                    ? 'Harp Bridge'
                    : b.flywheel
                      ? 'Flywheel'
                      : b.storm
                        ? 'Stormwalk'
                        : b.corona
                          ? 'Corona'
                          : b.lunarium
                            ? 'Lunarium'
                            : b.lunar
                              ? 'Moonwalk'
                              : b.loft
                                ? 'Bell Loft'
                                : b.foundry
                                  ? 'Carillon'
                                  : b.skyrail
                                    ? 'Starbridge'
                                    : b.crown
                                      ? 'Crown wheel'
                                      : b.choir
                                        ? 'Pearl crossing'
                                        : b.wing
                                          ? b.x < 0
                                            ? 'Spillway'
                                            : 'Rigging'
                                          : b.chancel
                                            ? b.x < 0
                                              ? 'Tide Chapel'
                                              : 'Ember Chapel'
                                            : b.ship
                                              ? 'Sun Galley'
                                              : b.walk
                                                ? 'Sunwalk'
                                                : b.tailrace
                                                  ? b.archive
                                                    ? 'Scriptorium'
                                                    : 'Wings gallery'
                                                  : b.x < 0
                                                    ? 'Cistern bridge'
                                                    : 'Foundry bridge'
const same = (a, b) =>
  a === b ||
  (a &&
    b &&
    ((a.skyglass && b.skyglass) ||
      (a.foundry && b.foundry) ||
      (a.crown && b.crown) ||
      (a.walk && b.walk) ||
      (a.tailrace && b.tailrace)))
// The continuous upper route bends around the two chapels and crosses
// the Sunwalk. Project endpoints onto its centreline, retaining only the
// corners between them. The galley return opens after the broadside.
const rail = [
  [-102, 41],
  [-102, -6],
  [-30, -6],
  [-30, 108],
  [30, 108],
  [30, -6],
  [151, -6],
]
const causeway = [
  [-230, 94],
  [-204, 94],
  [-204, 48],
  [-156, 48],
  [-145.5, 48],
  [-145.5, 78],
  [-126, 78],
]
function corners(line, from, to, add) {
  const sign = Math.sign(to - from)
  for (let i = sign > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1; sign * (to - i) > 0; i += sign)
    add(...line[i])
}
const gallery = [
  [-192, 144],
  [-230, 144],
  [-230, 94],
  [-282, 94],
  [-282, 60],
  [-264, 60],
]
function along(x, z, line = rail) {
  // The lift lanes continue south past the crossbar. Project to their
  // junction even when an off-centre rider is closer to the crossbar.
  if (line === rail && z > 113 && Math.abs(Math.abs(x) - 30) < 5.5) return x < 0 ? 3 : 4
  let best = Infinity,
    at = 0
  for (let i = 0; i < line.length - 1; i++) {
    const [u, v] = line[i],
      dx = line[i + 1][0] - u,
      dz = line[i + 1][1] - v
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)))
    const d = Math.hypot(x - u - t * dx, z - v - t * dz)
    if (d < best) {
      best = d
      at = i + t
    }
  }
  return at
}
export function waypoint(world, j, p, field, g) {
  const valid = (x, z, upper) =>
    Number.isInteger(x) &&
    Number.isInteger(z) &&
    Math.abs(x) <= 62 &&
    z >= -67 &&
    z <= 33 &&
    (j.seen.has(loc(x, z)) ||
      (upper && deckAt(world, x, z)?.marrow && [-29, -25].some((i) => j.seen.has(loc(i, z))))) &&
    (field().has(loc(x, z)) ||
      (upper && deckAt(world, x, z)?.marrow && [-29, -25].some((i) => field().has(loc(i, z)))) ||
      (upper && x === 25 && z === -16 && field().has(loc(25, -15))) ||
      (upper && x === -30 && z === 8 && field().has(loc(-29, 8))) ||
      (upper && deckAt(world, x, z)?.harp && field().has(loc(x, z + 1))) ||
      (upper && deckAt(world, x, z)?.rainrunner && field().has(loc(-6, 20)))) &&
    !(upper && world.blocks.some((b) => b.bottom && inside(b, x * U, z * U, 0.44)))
  j.canPin = valid
  j.placeLaunch = (id) => {
    const a = launches(world).find((f) => f.id === id)
    if (!a || !valid(cell(a.pad.x), cell(a.pad.z), false) || !j.seen.has(loc(cell(a.x), cell(a.z))))
      return false
    j.stopGate()
    j.pin = { x: a.x / U, z: a.z / U, upper: true, flight: id }
    j.guidance = 'Marker'
    return true
  }
  j.place = (x, z, upper) => {
    if (!valid(x, z, upper)) return false
    const deck = upper && deckAt(world, x, z)
    j.stopGate()
    j.pin = { x, z, upper: !!deck }
    j.guidance = 'Marker'
    return true
  }
  j.erase = () => {
    j.pin = null
    if (j.guidance === 'Marker') j.guidance = null
  }
  j.markerRoute = (route, pin = j.pin) => {
    if (!pin) return null
    const { x, z, upper } = pin
    if (pin.flight) {
      const a = launches(world).find((f) => f.id === pin.flight)
      if (!a) return null
      const target = { x, z }
      const bearing = a.direction.toLowerCase()
      if (j.boarding === a.pad) return measure(p, [target], 'Marker', pinColor, 'Land ' + bearing)
      if (onDeck(world, p) === a.deck) return measure(p, [target], 'Marker', pinColor)
      const entry = route([cell(a.pad.x), cell(a.pad.z)])
      if (!entry) return null
      const access = { x: a.pad.x / U, z: a.pad.z / U }
      return measure(
        p,
        [...entry.path.slice(0, -1), access, target],
        'Marker',
        pinColor,
        'Launch ' + bearing,
        access,
      )
    }
    const deck = upper && deckAt(world, x, z)
    const target = { x, z }
    // Keep guiding a running jump across the break in the Sunwalk.
    const crossing =
      p.y >= skywalk.h + 1.58 && p.z > 37 && p.z < 44 && Math.abs(Math.abs(p.x) - skywalk.x) < 5
    const gap = p.z > 141 && p.z < 147 && Math.abs(p.x - crown.x) < 4.5 && p.y > crown.h + 1.58
    const moonGap = p.y >= 16.08 && p.x >= -292 && p.x <= -286 && Math.abs(p.z - 105) <= 4.45
    let current =
      onDeck(world, p) ||
      (p.y >= 11.98 &&
        Math.abs(p.x - 279) < 4.2 &&
        Math.abs(p.z + 12) < 3 && { foundry: true, loft: true }) ||
      (p.y >= skywalk.h + 1.58 &&
        Math.abs(p.x - 114) < 5.4 &&
        Math.abs(p.z - 123) < 3 && { walk: true, firebird: true }) ||
      (p.y >= 17.58 && Math.abs(p.x - 138) < 4.64 && Math.abs(p.z + 192) < 3.5 && { skyglass: true }) ||
      (moonGap && { tailrace: true, lunarium: true }) ||
      (crossing && { walk: true }) ||
      (gap && { crown: true, balcony: !!deck?.balcony })
    let path = [],
      access,
      tip
    if (deck?.skiff) {
      if (current?.skiff || (p.x > -326.4 && p.x < -320.4 && Math.abs(p.z+300)<2.9 && p.y>10.55))
        return measure(p,[target],'Marker',pinColor)
      const stair=route([-55,-50])
      if (!stair) return null
      access={x:-327.85/U,z:-50}
      return measure(p,[...stair.path,access,target],'Marker',pinColor,'Jump east',access)
    }
    if (deck?.marrow) {
      if (
        current?.marrow ||
        (j.boarding === marrow && p.y > 2) ||
        (p.x < -186 && p.x > -193 && Math.abs(p.z + 252) < 3 && p.y > 7.7)
      )
        return measure(p, [target], 'Marker', pinColor)
      const west = route([-33, -42]),
        east = route([-23, -42])
      if (!west && !east) return null
      const leap = west && (!east || west.path.length <= east.path.length)
      access = { x: leap ? -193.22 / U : -23, z: -42 }
      path = [...(leap ? west : east).path.slice(0, -1), access, target]
      return measure(p, path, 'Marker', pinColor, leap ? 'Jump east' : 'Jump west', access)
    }
    if (deck?.petal) {
      if (current?.petal) return measure(p, [target], 'Marker', pinColor)
      const options = prisms.map((z) => ({ z, r: route([cell(deck.x), cell(z)]) })).filter((a) => a.r)
      const best = options.sort(
        (a, b) => a.r.path.length - b.r.path.length || Math.abs(a.z - p.z) - Math.abs(b.z - p.z),
      )[0]
      if (!best) return null
      const s = Math.sign(best.z - deck.z)
      const aligned = p.y >= deck.h + 1.57 && Math.abs(p.x - deck.x) < deck.w && Math.abs(p.z - best.z) < 13
      access = { x: deck.x / U, z: (best.z - 4.55 * s) / U }
      if (!aligned) path.push(...best.r.path.slice(0, -1), { x: deck.x / U, z: best.z / U })
      if (!aligned || (p.z - access.z * U) * s > 0) path.push(access)
      path.push(target)
      // A runner can pass the launch mark before leaving this map cell.
      // Once lined up, let the bearing advance to the landing in midair.
      return measure(
        p,
        path,
        'Marker',
        pinColor,
        s < 0 ? 'Jump south' : 'Jump north',
        aligned ? undefined : access,
      )
    }
    if (deck?.flywheel) {
      const mid = { x: 25, z: -16 }
      const over = p.y >= 21 && Math.abs(p.x - 150) < 26 && Math.abs(p.z + 96) < 5
      const line = [
        [150, -96],
        [186, -96],
        [186, -126],
        [228, -126],
      ]
      const to = along(x * U, z * U, line)
      let from = along(p.x, p.z, line)
      if (!current?.flywheel && !over) {
        const options = pistonSteps.map((a) => ({ a, r: route([cell(a.x), cell(a.z)]) })).filter((o) => o.r)
        const vent = route([42, -21])
        if (vent) options.push({ a: emberline, r: vent })
        const cost = ({ a, r }) =>
          a === j.boarding ? -1 : r.path.length * U + (a === emberline ? 3 - to : to) * 36
        const best = options.sort((a, b) => cost(a) - cost(b))[0]
        if (!best) return null
        access = { x: best.a.x / U, z: best.a.z / U }
        path = best.r.path.slice(0, -1)
        const west = best.a === emberline
        from = west ? 3 : 0
        if (west && j.boarding === emberline) {
          access = null
          path = []
          tip = 'Land west'
        } else {
          path.push(access)
          tip = west ? 'Jump west' : 'Jump'
        }
        path.push(west ? { x: 38, z: -21 } : mid)
      } else if ((p.x - 150) * (deck.side || 1) < 0 && Math.abs(p.x - 150) > 6) path.push(mid)
      for (const i of from < to ? [1, 2] : [2, 1]) {
        if ((i - from) * (i - to) < 0) path.push({ x: line[i][0] / U, z: line[i][1] / U })
      }
      path.push(target)
      return measure(
        p,
        path,
        'Marker',
        pinColor,
        tip || (deck.emberline || current?.emberline ? 'Emberline' : 'Jump'),
        access,
      )
    }
    // Both flights share Stormwalk. Route through the other end of the
    // same bridge instead of sending a high runner down to a lift.
    if (deck?.tailrace && (current?.rainrunner || j.slingRide?.rainrunner)) {
      const via = j.markerRoute(route, {x:-110/U,z:97/U,upper:true})
      path = via.path
      tip = via.tip
      current = {storm:true}
    } else if (deck?.walk && (current?.tideway || j.slingRide?.gull)) {
      const via = j.markerRoute(route, {x:-110/U,z:20,upper:true})
      path = via.path
      tip = via.tip
      current = {storm:true}
    }
    if (deck?.storm && (current?.tideway || j.slingRide?.gull)) {
      if (!j.slingRide) {
        corners(causeway, along(p.x,p.z,causeway), 6, (x,z)=>path.push({x:x/U,z:z/U}))
        path.push({x:-21,z:13})
      }
      path.push({x:-110/U,z:97/U},target)
      return measure(p,path,'Marker',pinColor,j.slingRide?'Stormwalk':'Jump southeast')
    }
    if (deck?.tailrace && (current?.storm || j.slingRide?.gull)) {
      if (!path.length && !j.slingRide) path.push({x:-110/U,z:97/U})
      path.push({x:-21,z:13})
      current = {tailrace:true,tideway:true}
      tip ??= j.slingRide ? 'Gullwing' : 'Jump northwest'
    }
    if (deck?.storm && (current?.walk || j.slingRide?.rainrunner || (!current && g.ammo[1] < 2))) {
      const entry = { x: -80 / U, z: 20 }
      const via =
        current?.rainrunner || j.slingRide?.rainrunner
          ? null
          : j.markerRoute(route, { x: -13, z: 20, upper: true })
      if (via) path = via.path.slice(0, -1)
      if (!j.slingRide) path.push(entry)
      path.push({ x: -110 / U, z: 20 }, target)
      return measure(
        p,
        path,
        'Marker',
        pinColor,
        j.slingRide ? 'Stormwalk' : via?.tip || 'Dash west',
        via?.access,
      )
    }
    if (deck?.storm) {
      if (!current?.storm) {
        const approaches = stormSteps.map((a) => ({ a, r: route([cell(a.x), cell(a.z)]) })).filter((v) => v.r)
        const best = approaches.sort((a, b) => a.r.path.length - b.r.path.length)[0]
        if (!best) return null
        access = { x: best.a.x / U, z: best.a.z / U }
        path = best.r.path.slice(0, -1)
        path.push(access, { x: best.a.x / U, z: (deck.z + Math.sign(best.a.z - deck.z) * (deck.d - 2)) / U })
        tip = 'Kickback'
      }
      path.push(target)
      return measure(p, path, 'Marker', pinColor, tip, access)
    }
    if (deck?.corona) {
      const want = Math.sign(x)
      let side = Math.sign(p.x) || want
      const add = (x, z) => path.push({ x: x / U, z: z / U })
      const across = p.y > 16 && Math.abs(p.x) < 3.6 && Math.abs(p.z + 346) <= 5
      const gap = p.y > 16 && Math.abs(Math.abs(p.x) - 52) <= 3 && Math.abs(p.z + 340) <= 5
      if (gap) current = { corona: true, back: true, pass: !deck.pass }
      if (j.slingRide?.pass || j.coast?.road.final) {
        current = { corona: true, back: true, pass: true }
        if (!j.slingRide) {
          tip = 'Jump at gate'
          add(side * 121, -336)
        }
        add(side * 78, -340)
      }
      if (deck.pass && current?.pass && side === want)
        return measure(p, [...path, target], 'Marker', pinColor, tip)
      if (current?.pass) {
        if (!tip) tip = side < 0 ? 'Jump east' : 'Jump west'
        if (!gap) add(side * 55, -340)
        add(side * 44, -340)
        current = { corona: true }
      }
      if (!current?.corona && !across) {
        const options = world.pads
          .filter((a) => a.mirror)
          .map((a) => ({ a, r: route([cell(a.x), cell(a.z)]) }))
          .filter((o) => o.r)
        const score = (o) => o.r.distance + (Math.sign(o.a.x) === want ? 0 : 88)
        options.sort((a, b) => score(a) - score(b))
        const entry = options.find((o) => o.a === j.boarding) || options[0]
        if (!entry) return null
        const { a, r } = entry
        side = Math.sign(a.x)
        if (a !== j.boarding) {
          tip = 'Mirror pad'
          access = { x: a.x / U, z: a.z / U }
          path = [...r.path.slice(0, -1), access]
        } else tip = side < 0 ? 'Land east' : 'Land west'
        add(side * 44, -312)
      }
      if (!current?.back && !across && (side !== want || (deck.back && !deck.pass))) add(side * 44, -346)
      if (side !== want) {
        if (!across) add(side * 3.5, -346)
        add(want * 3.5, -346)
        if (!tip && current?.back) tip = want > 0 ? 'Jump east' : 'Jump west'
      }
      if (!deck.back && (current?.back || across || side !== want)) add(want * 44, -346)
      if (deck.pass) {
        if (!tip) tip = want < 0 ? 'Jump west' : 'Jump east'
        if (!gap) add(want * 44, -340)
        add(want * 55, -340)
      }
      path.push(target)
    } else if (deck?.lunar) {
      const high = p.y >= deck.h + 1.58 && p.x >= -305 && p.x <= -291 && p.z >= 84 && p.z <= 126
      const east = p.y >= deck.h + 1.58 && p.x > -292 && p.x <= -275 && p.z >= 82 && p.z <= 98
      const pad = world.pads.find((a) => a.lunar)
      const north = world.pads.find((a) => a.archive)
      let from = p.z
      if (current?.lunarium || (current?.tailrace && !current.lunar && !east && p.z > 98)) {
        tip = 'Jump west'
        if (!current.lunarium) {
          if (p.z > 140) path.push({ x: -230 / U, z: 144 / U })
          path.push({ x: -230 / U, z: 105 / U })
        }
        path.push({ x: -286 / U, z: 105 / U }, { x: deck.x / U, z: 105 / U })
        from = 105
      } else if (east) {
        tip = 'Jump west'
        path.push({ x: -282 / U, z: 15 }, { x: deck.x / U, z: 15 })
        from = 90
      } else if (!high) {
        const options = [pad, north].map((a) => ({ a, r: route([cell(a.x), cell(a.z)]) })).filter((o) => o.r)
        options.sort((a, b) => a.r.distance - b.r.distance)
        const choice = options.find((o) => o.a === j.boarding) || options[0]
        if (!choice) return null
        const { a, r } = choice
        from = a.lunar ? 120 : 90
        if (a !== j.boarding) {
          tip = 'Launch pad'
          access = { x: a.x / U, z: a.z / U }
          path = [...r.path.slice(0, -1), access]
        } else tip = a.lunar ? 'Land west' : 'Land south'
        path.push({ x: deck.x / U, z: from / U })
      }
      if ((from - 105) * (deck.z - 105) < 0) path.push({ x: deck.x / U, z: 105 / U })
      if (!tip && Math.abs(from - deck.z) > 5) tip = 'Jump gap'
      path.push(target)
    } else if (!deck) {
      const base = route([Math.round(x), Math.round(z), 'Marker', pinColor])
      if (!base) return null
      path = base.path
      if (pin.supply) {
        if (path.length) path.pop()
        path.push(target)
      }
      if (current && inside(current, x * U, z * U)) {
        tip = 'Drop to floor'
        const s = Math.sign(p.x - current.x) || 1
        const side = current.w <= current.d
        const edge = side
          ? { x: (current.x + s * (current.w + 1.6)) / U, z }
          : { x, z: (current.z + (Math.sign(p.z - current.z) || 1) * (current.d + 3.2)) / U }
        path = [edge, target]
      }
    } else {
      let start = { x: p.x / U, z: p.z / U }
      if (deck.walk && (current?.storm || j.slingRide?.rainrunner)) {
        if (!path.length && !j.slingRide) path.push({ x: -110 / U, z: 20 })
        path.push({ x: -80 / U, z: 20 })
        current = { walk: true, rainrunner: true }
        tip ??= j.slingRide ? 'Rainrunner' : 'Dash east'
      }
      if (current?.rainrunner && deck.walk) {
        if (deck.rainrunner) return measure(p, [...path, target], 'Marker', pinColor, tip)
        start = { x: -5, z: 20 }
        path.push(start)
      }
      const elbow = { x: 19, z: 15 }
      const gapPath = (from, to) => {
        const side = Math.sign(to - from)
        if ((from - firebird.gap) * (to - firebird.gap) >= 0) return
        if (!tip && current?.firebird && Math.abs(from - firebird.gap) < 21)
          tip = side > 0 ? 'Jump south' : 'Jump north'
        if (Math.abs(from - firebird.gap) > 5) path.push({ x: 19, z: (firebird.gap - side * 5) / U })
        path.push({ x: 19, z: (firebird.gap + side * 5) / U })
      }
      if (current?.firebird && deck.walk) {
        gapPath(p.z, deck.firebird ? z * U : 90)
        if (deck.firebird) return measure(p, [...path, target], 'Marker', pinColor, tip)
        path.push(elbow)
        start = elbow
        current = { walk: true, harp: true }
      }
      const board = deck.ship && current?.walk && p.x > 0 && p.z < 38
      const returnWest = deck.walk && (current?.ship || j.boarding === spring)
      let fountain = false
      if (returnWest) {
        if (j.boarding !== spring) {
          const lane = p.x < 168 ? 165 : 171
          if (p.z < -13 || p.z > 7) path.push({ x: lane / U, z: (p.z < 0 ? -10 : 4) / U })
          if (!j.fired) {
            tip = 'Fire broadside'
            path.push({ x: 28, z: -0.5 })
          } else tip = 'Jump west'
          path.push({ x: spring.x / U, z: spring.z / U })
        } else tip = 'Land on Rigging'
        start = { x: 148 / U, z: -1 }
        path.push(start)
      } else if (!same(current, deck) && !board) {
        const pads = deck.skyglass
          ? world.pads.filter((a) => a.skyglass)
          : deck.foundry
            ? world.pads.filter((a) => a.launch && a.z === -32)
            : deck.skyrail
              ? world.pads.filter((a) => a.skyrail)
              : deck.crown
                ? world.pads.filter((a) => a.crown)
                : deck.choir
                  ? [-348, -288].map((x) => ({ x, z: -174 }))
                  : deck.chancel || deck.wing
                    ? world.pads.filter((a) => a.chancel && Math.sign(a.x) === Math.sign(deck.x))
                    : deck.walk
                      ? [
                          ...world.lifts.flatMap((l) => [126, 138].map((z) => ({ x: l.x, z, lift: true }))),
                          ...world.pads.filter((a) => a.harp),
                          ...(deck.firebird || deck.harp ? [firebird] : []),
                        ]
                      : deck.tailrace
                        ? [
                            wheelhouse,
                            ...(deck.tideway || deck.archive ? [tideway] : []),
                            ...world.pads.filter((a) => a.archive || (deck.lunarium && a.lunar)),
                          ]
                        : world.pads.filter(
                            (a) =>
                              a.launch &&
                              Math.abs(a.z - deck.z) <= deck.d &&
                              Math.abs(a.x - deck.x) < deck.w + 7,
                          )
        if (deck.wing && deck.x < 0 && j.mask & 2) pads.push(spout)
        if (deck.foundry && (deck.loft || deck.x >= 258)) pads.push(bellows)
        const paths = pads.map((a) => ({ a, r: route([cell(a.x), cell(a.z)]) })).filter((t) => t.r)
        const cost = ({ a, r }) => {
          if (deck.foundry) return r.path.length + (Math.abs(a.x - x * U) + Math.abs(a.z - z * U)) / U
          if (a === firebird)
            return (
              r.path.length +
              (firebird.duration * 12 + (deck.firebird ? Math.abs(144 - z * U) : 54 + 114 - x * U)) / U
            )
          if (!a.lift && !a.harp) return r.path.length
          const entryX = a.harp ? 30 : a.x
          const entryZ = a.harp ? 90 : a.z
          const dx = deck.harp || deck.firebird ? 30 : x * U,
            dz = deck.harp || deck.firebird ? 90 : z * U
          const travel =
            entryX === dx
              ? Math.abs(entryZ - dz)
              : Math.abs(entryZ - 108) + Math.abs(entryX - dx) + Math.abs(dz - 108)
          const bridge = a.harp ? (deck.harp ? 130 - x * U : 100) : deck.harp ? x * U - 30 : 0
          const extra = deck.firebird ? (a.harp ? 16 : 84) + z * U - 90 : bridge
          return r.path.length + (travel + extra) / U
        }
        paths.sort((a, b) => cost(a) - cost(b))
        if (!paths.length) return null
        const { a, r } =
          paths.find((o) => o.a === j.boarding || (j.riding && o.a.lift && Math.abs(o.a.x - p.x) < 6)) ||
          paths[0]
        path = r.path.slice(0, -1)
        access = start = { x: a.x / U, z: a.z / U }
        tip =
          deck.walk && !deck.chancel && !deck.wing
            ? 'Ride lift'
            : a === wheelhouse
              ? 'Ride wheel'
              : 'Launch pad'
        path.push(access)
        if (a.lift) {
          access = start = { x: a.x / U, z: 134 / U }
          path.push(access)
        }
        if (a.archive) start = { x: -47, z: 13 }
        if (deck.choir) {
          tip = p.y > 11.4 && Math.abs(p.x - a.x) < 6 && p.z < -168 ? 'Jump gap' : 'Climb terrace'
          path.push({ x: a.x / U, z: deck.z / U })
        }
        if (a === j.boarding || (deck.walk && j.riding)) {
          tip = deck.walk && !deck.chancel && !deck.wing ? 'Cross to deck' : 'Land on deck'
          path = []
          access = null
        }
        if (a.skyrail) path.push({ x: Math.abs(a.x) > 60 ? Math.sign(a.x) * 10 : a.x / U, z: deck.z / U })
        if (a === bellows) {
          const north = z * U < bellows.z
          tip = (a === j.boarding ? 'Land ' : 'Jump ') + (north ? 'north' : 'south')
          start = { x: 46.5, z: north ? -22 / U : -2 / U }
          path.push(start)
          if (deck.loft) return measure(p, [...path, target], 'Marker', pinColor, tip, access)
        }
        if (a === tideway) {
          tip = j.boarding === a ? 'Land on Tideway' : 'Jump north'
          start = { x: a.target.x / U, z: a.target.z / U }
          path.push(start)
        }
        if (a.archive) path.push(start)
        if (a === firebird) {
          tip = j.boarding === a ? 'Land west' : 'Jump west'
          path.push({ x: 19, z: 24 })
          gapPath(144, deck.firebird ? z * U : 90)
          if (deck.harp) path.push(elbow)
          return measure(p, [...path, target], 'Marker', pinColor, tip, access)
        }
        if (a.harp) {
          tip = a === j.boarding ? 'Land west' : 'Launch west'
          path.push({ x: 114 / U, z: 15 })
          if (deck.firebird) gapPath(90, z * U)
          if (deck.harp || deck.firebird)
            return measure(p, [...path, target], 'Marker', pinColor, tip, access)
          start = { x: 5, z: 15 }
          path.push(start)
        }
        if (a === spout) {
          fountain = true
          tip = j.boarding === spout ? 'Land on Spillway' : 'Jump south'
          start = { x: spout.target.x / U, z: spout.target.z / U }
          path.push(start)
        }
        if (a.lunar && deck.lunarium) {
          if (j.boarding === a) tip = 'Land north'
          path.push({ x: -281 / U, z: 105 / U }, target)
          return measure(p, path, 'Marker', pinColor, tip, access)
        }
      }
      const add = (a, b) => path.push({ x: a / U, z: b / U })
      if (deck.skyglass) {
        const side = Math.sign(start.z * U + 192)
        if (!current?.skyglass) add(138, -192 + side * 29)
        if (side * (deck.z + 192) < 0) {
          if (current?.skyglass) tip = 'Jump gap'
          add(138, -192 + side * 5)
          add(138, -192 - side * 6)
        }
      } else if (deck.foundry) {
        // The four sides are equal, so the shorter arc around the court
        // also minimizes the walking distance between two projected pins.
        const loop = [
          [237, -32],
          [237, -74],
          [279, -74],
          [279, -32],
          [237, -32],
        ]
        const from = current?.loft ? 3 : along(start.x * U, start.z * U, loop)
        let to = deck.loft ? 3 : along(x * U, z * U, loop)
        const gap = (a, b) => {
          if ((a + 12) * (b + 12) >= 0) return
          const sign = Math.sign(b - a)
          if (!tip && current?.loft) tip = sign < 0 ? 'Jump north' : 'Jump south'
          if (Math.abs(a + 12) > 5) add(279, -12 - 5 * sign)
          add(279, -12 + 5 * sign)
        }
        if (current?.loft && !deck.loft) {
          gap(p.z, -32)
          add(279, -32)
        }
        if (to - from > 2) to -= 4
        if (from - to > 2) to += 4
        const dir = Math.sign(to - from)
        if (!current?.foundry) add(start.x * U < 258 ? 237 : 279, -32)
        for (let i = dir > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1; dir * (to - i) > 0; i += dir)
          add(...loop[(i + 4) % 4])
        if (deck.loft) {
          if (!current?.loft) add(279, -32)
          gap(current?.loft ? p.z : -32, z * U)
        }
      } else if (deck.crown) {
        if (current?.balcony && !deck.balcony) {
          tip = 'Jump south'
          add(crown.x, 141)
          add(crown.x, crown.z)
        } else if (deck.balcony && !current?.balcony) {
          if (!current?.rotor || Math.abs(p.x - crown.x) > 5) add(crown.x, crown.z)
          add(crown.x, 147)
          if (current?.rotor) tip = 'Jump north'
        } else if (!current && !deck.balcony)
          add(start.x * U + Math.sign(crown.x - start.x * U) * 10, crown.z)
      } else if (deck.walk || board) {
        if (current?.harp && deck.firebird) {
          if (Math.abs(p.x - 114) > 2.6) path.push(elbow)
          gapPath(90, z * U)
          return measure(p, [...path, target], 'Marker', pinColor, tip, access)
        }
        if (current?.harp && !deck.harp) {
          add(30, 90)
          start = path.at(-1)
        }
        if (current?.harp && deck.harp) return measure(p, [...path, target], 'Marker', pinColor, tip, access)
        if (!same(current, deck) && !board && !returnWest && !fountain && (deck.chancel || deck.wing)) {
          add(Math.sign(deck.x) * 30, 6)
          start = path.at(-1)
        }
        const from = along(start.x * U, start.z * U),
          to = deck.rainrunner
            ? along(-30, 120)
            : deck.harp || deck.firebird
              ? along(30, 90)
              : along(x * U, z * U)
        const sign = Math.sign(to - from)
        if (
          Number.isInteger(from) &&
          !(deck.rainrunner && from === 3 && Math.abs(start.x * U + 30) < 5.5) &&
          !(
            from === to &&
            Math.abs(start.x * U - rail[from][0]) < 5 &&
            Math.abs(x * U - rail[from][0]) < 5
          ) &&
          Math.hypot(start.x * U - rail[from][0], start.z * U - rail[from][1]) > 2
        )
          add(...rail[from])
        for (let i = sign > 0 ? Math.floor(from) + 1 : Math.ceil(from) - 1; sign * (to - i) > 0; i += sign)
          add(...rail[i])
        if (
          current &&
          !returnWest &&
          (!!(current.chancel || current.wing) !== !!(deck.chancel || deck.wing) ||
            ((current.chancel || current.wing) && Math.sign(current.x) !== Math.sign(deck.x)))
        )
          tip = 'Jump gap'
        if ((deck.harp || deck.firebird) && !(current?.walk && p.x >= 25 && Math.abs(p.z - 90) < 4.5))
          add(30, 90)
        if (deck.rainrunner && !(current?.walk && Math.abs(p.z - 120) < 3 && p.x < -25)) add(-30, 120)
        if (deck.firebird) {
          path.push(elbow)
          gapPath(90, z * U)
        }
        if (board) {
          tip = 'Jump to ship'
          add(151, -6)
          add(165, -6)
        }
      } else if (deck.tailrace) {
        const fromTide = current?.tideway || j.boarding === tideway || (start.x === -26 && start.z === 8)
        if (fromTide) {
          const to = deck.tideway ? along(x * U, z * U, causeway) : 0
          const entry = current?.tideway && path.length ? path.at(-1) : start
          corners(causeway, along(entry.x * U, entry.z * U, causeway), to, add)
          if (deck.tideway) return measure(p, [...path, target], 'Marker', pinColor, tip, access)
          add(-230, 94)
          start = { x: -230 / U, z: 94 / U }
        }
        if (current?.lunar && (deck.lunarium || deck.z > 98)) {
          if (Math.abs(p.z - 105) > 5) {
            tip = 'Jump gap'
            add(-298, 105)
          } else tip = 'Jump east'
          add(-292, 105)
          add(-282, 105)
          if (!deck.lunarium) add(-230, 105)
          start = { x: -230 / U, z: 105 / U }
        }
        if (current?.lunarium && !deck.lunarium) {
          add(-230, 105)
          start = { x: -230 / U, z: 105 / U }
        }
        const from = current?.lunarium ? along(-230, 105, gallery) : along(start.x * U, start.z * U, gallery),
          to = deck.tideway ? 2 : deck.lunarium ? along(-230, 105, gallery) : along(x * U, z * U, gallery)
        corners(gallery, from, to, add)
        if (deck.tideway) {
          add(-230, 94)
          corners(causeway, 0, along(x * U, z * U, causeway), add)
        }
        if (deck.lunarium && !current?.lunarium && !current?.lunar) add(-230, 105)
      } else if (deck.ship && !same(current, deck))
        add(deck.x + Math.sign(start.x * U - deck.x) * 3, start.z * U)
      path.push(target)
    }
    return measure(p, path, 'Marker', pinColor, tip, access)
  }
  j.checkPin = () => {
    if (!j.pin) return
    if (j.pin.flight && j.boarding) return
    const { x, z, upper } = j.pin
    const deck = deckAt(world, x, z)
    if (
      Math.hypot(x * U - p.x, z * U - p.z) < 2.5 &&
      (!deck || (upper ? p.y >= deck.h + 1.58 : p.y < deck.bottom))
    )
      j.erase()
  }
}
