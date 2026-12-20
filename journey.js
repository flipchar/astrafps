import { choirSize } from './requiem.js'
import {
  manual,
  crown,
  reef,
  siren,
  interruptedEdges,
  skywalk,
  rosewalk,
  codex,
  wings,
  solarRing,
  exits,
  index,
  cell,
  loc,
  furnaces,
  links,
  tokens,
  gates,
  gateHeight,
  stormwalk,
  halo,
  whispers,
  U,
  names,
} from './atlas.js'
import { Vector3 } from 'three'
import { capacity, replenish, salvageColors, ammoKeys } from './arsenal.js'
import { waypoint, onDeck, reefRoute } from './waypoint.js'
import { gatePaths } from './gatepath.js'
import { recorder } from './trail.js'
import { elevation } from './layouts.js'

export const unlockText = [
  'SLUICE OPEN',
  'TIDE KEY  /  WEST SHORTCUT OPEN',
  'HOIST OPEN',
  'EMBER KEY  /  EAST SHORTCUT OPEN',
  'WEST BEACON   /   OSSUARY RETURN OPEN',
  'EAST BEACON   /   MIRROR RETURN OPEN',
]
const offsets = [1, -1, 256, -256]
export function journey(world, g, fx) {
  const { blocks, tiles, terrain, doors } = world
  const lowering = new Set()
  const banks = world.breakwater || []
  const bankCells = new Set()
  function resetBanks(open) {
    for (const b of banks) {
      b.h = open ? 0 : b.height
      b.open = open
    }
  }
  for (const b of banks) for (let x = b.x - b.w + 3; x < b.x + b.w; x += U) bankCells.add(index(x, b.z))
  resetBanks(false)
  for (const b of doors) {
    b.lowering = false
    b.h = gateHeight
  }
  const nearby = new Map()
  const piers = blocks.filter((b) => (b.pier || b.column) && !b.bottom)
  const obstructed = (x, z, r) =>
    piers.some((b) => Math.abs(x - b.x) < b.w + r && Math.abs(z - b.z) < b.d + r)
  for (const b of blocks.concat(world.spans)) {
    b.open = false
    for (let x = Math.floor((b.x - b.w - 3) / 24); x <= Math.floor((b.x + b.w + 3) / 24); x++)
      for (let z = Math.floor((b.z - b.d - 3) / 24); z <= Math.floor((b.z + b.d + 3) / 24); z++) {
        const id = loc(x, z)
        if (!nearby.has(id)) nearby.set(id, [])
        nearby.get(id).push(b)
      }
  }
  const empty = []
  const local = (p) => nearby.get(loc(Math.floor(p.x / 24), Math.floor(p.z / 24))) || empty
  // Trace only bins touched by the segment's bounding rectangle. Bins include a 3m margin.
  function trace(o, d, r, limit, ray) {
    let hit = Infinity
    const x0 = Math.floor(o.x / 24),
      z0 = Math.floor(o.z / 24)
    const x1 = Math.floor((o.x + d.x * limit) / 24),
      z1 = Math.floor((o.z + d.z * limit) / 24)
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) {
        for (const b of nearby.get(loc(x, z)) || empty)
          if (!b.open || b.lowering) hit = Math.min(hit, ray(o, d, b, r))
      }
    return hit
  }
  const blocked = new Set()
  const cuts = interruptedEdges(world)
  for (const [key, t] of tiles) if (obstructed(t.x * U, t.z * U, 1)) blocked.add(key)
  const floor = (x, z) => elevation(terrain, x, z)
  const p = g.p
  p.set(exits[0][0] * U, 1.65, exits[0][1] * U)
  g.weapon = 0
  g.armor = 55
  const targets = tokens.map(([x, z]) => new Vector3(x * U, floor(x * U, z * U) + 1.4, z * U))
  const occupied = new Set()
  const sleeping = world.monsters.map(
    ([x, z, type, area, perch, deck, keeper, storm, shrike, battery, helix, reaver, nest, ray], id) => {
      if (ray) return { id,type,area,x:x*U,z:z*U,y:1.28,ray }
      if (nest) return { id, type, area, x: nest.x, z: nest.z, y: 1.28, nest }
      if (helix && deck) return { id, type, area, x: x * U, z: z * U, y: deck.h + 2.7, helix }
      if (shrike) return { id, type, area, x: x * U, z: z * U, y: 10.7, shrike }
      if (deck)
        return { id, type, area, x: x * U, z: z * U, y: deck.h + (type === 1 ? 3.7 : 1.09), deck, reaver }
      if (perch) {
        occupied.add(index(perch.x, perch.z))
        return { id, type, area, x: perch.x, z: perch.z, y: perch.h + 3.45, perch }
      }
      let place,
        score = Infinity
      for (let i = -6; i <= 6; i++)
        for (let j = -6; j <= 6; j++) {
          const u = Math.round(x) + i,
            v = Math.round(z) + j,
            key = loc(u, v)
          if (
            tiles.get(key)?.area !== area ||
            occupied.has(key) ||
            bankCells.has(key) ||
            tiles.get(key)?.landmark === 'Horn Pass' ||
            obstructed(u * U, v * U, 2) ||
            doors.some((b) => Math.abs(u * U - b.x) < b.w + 3 && Math.abs(v * U - b.z) < b.d + 3)
          )
            continue
          const d = (u - x) ** 2 + (v - z) ** 2
          if (d < score) {
            score = d
            place = [u, v]
          }
        }
      if (!place) throw Error('Missing patrol position ' + id)
      occupied.add(loc(...place))
      return { x: place[0] * U, z: place[1] * U, type, id, area, keeper, storm, battery, helix, reaver }
    },
  )
  const j = (g.journey = {
    mirrors: 0,
    prisms: 0,
    glassPairs: 0,
    targets,
    mask: 0,
    secrets: 0,
    pearl: 0,
    chord: 0,
    refrain: false,
    moons: 0,
    wards: 0,
    total: sleeping.length,
    area: 0,
    seen: new Set(),
    dead: new Set(),
    trace,
    local,
    remaining: () => {
      const live = new Map()
      for (const e of g.enemies) live.set(e.patrol, e.m)
      const result = []
      for (const a of sleeping) if (!j.dead.has(a.id)) result.push(live.get(a.id) || a)
      return result
    },
  })
  j.trail = recorder(g, j)
  j.dials = [-10, -10, -10]
  for (const [x, z, type] of world.supplies)
    if (!obstructed(x * U, z * U, 1))
      g.loot.push({ pos: new Vector3(x * U, floor(x * U, z * U) + 0.87, z * U), type, wait: 0 })
  for (const b of world.spans.filter(
    (b) =>
      !b.skiff &&
      !b.petal &&
      !b.skyglass &&
      !b.flywheel &&
      !b.storm &&
      !b.walk &&
      !b.corona &&
      !b.tailrace &&
      !b.crown &&
      !b.belfry,
  ))
    for (const s of [-1, 1])
      g.loot.push({ pos: new Vector3(b.x + s * 4, b.h + 0.87, b.z), type: s > 0 ? 'armor' : 'ammo', wait: 0 })
  for (const s of [-1, 1])
    g.loot.push({
      pos: new Vector3(s * skywalk.x, skywalk.h + 0.87, 62),
      type: s > 0 ? 'armor' : 'ammo',
      wait: 0,
    })
  g.loot.push({ pos: new Vector3(rosewalk.x, rosewalk.h + 0.87, rosewalk.z), type: 'ammo', wait: 0 })
  g.loot.push({ pos: new Vector3(-145.5, 15.37, 78), type: 'ammo', wait: 0 })
  g.loot.push({ pos: new Vector3(279, 0.87, -291), type: 'ammo', wait: 0 })
  for (const s of [-1, 1]) g.loot.push({ pos: new Vector3(66 * s, 15.37, -340), type: 'ammo', wait: 0 })
  const sun = new Vector3(0, skywalk.h + 1.6, skywalk.z)
  g.loot.push({pos:new Vector3(-294,9.87,-300),type:'ammo',slot:3,wait:0})
  const plumage = new Vector3(wings.x, wings.y, wings.z)
  function reveal(key) {
    for (let i = -9; i <= 9; i++)
      for (let l = -9; l <= 9; l++)
        if (i * i + l * l < 90 && tiles.has(key + i + l * 256)) j.seen.add(key + i + l * 256)
  }
  // Tab can pause the game before its first physics tick.
  reveal(index(p.x, p.z))
  let heatCycle = -1
  // The flow field is rebuilt every six metres. Compile static neighbors
  // once and reuse the queue and parent storage throughout a run.
  const keys = Array.from(tiles.keys())
  const base = Math.min(...keys)
  const count = Math.max(...keys) - base + 1
  const neighbors = new Int32Array(count * 4).fill(-1)
  const parent = new Int32Array(count).fill(-1)
  const queue = new Int32Array(count)
  const closed = new Uint8Array(count)
  // The player can accidentally trigger a lift or spring where patrols
  // would just walk. Keep these out of the middle of a suggested route.
  const launch = new Uint8Array(count)
  const foot = new Int32Array(count)
  const depth = new Uint16Array(count),
    steps = new Uint16Array(count)
  let footReady = false
  for (const a of world.pads) launch[index(a.x, a.z) - base] = 1
  for (const b of world.lifts)
    for (let i = cell(b.z - b.d); i <= cell(b.z + b.d); i++) launch[loc(cell(b.x), i) - base] = 1
  for (const key of keys) {
    let dest = (key - base) * 4
    for (const d of offsets) {
      const next = key + d
      if (tiles.has(next) && !blocked.has(next) && !cuts.has(key + next)) neighbors[dest++] = next - base
    }
  }
  const field = {
    has: (key) => parent[key - base] >= 0,
    get: (key) => (parent[key - base] >= 0 ? parent[key - base] + base : undefined),
  }
  let root,
    visited = null,
    last = -999999,
    nextScan = 0,
    lastHint = 0
  function rebuild(key) {
    footReady = false
    closed.fill(0)
    root = key
    // The Flywheel hub sits over a solid pier. Route ground patrols to
    // a clear takeoff lane beside it, keeping the upstairs marker reachable.
    if (key === loc(25, -16)) root = loc(25, -15)
    // The Tideway pier has no floor exits. Keep the flood on the open
    // channel while the player stands on the deck directly above it.
    if (key === loc(-30, 8)) root = loc(-29, 8)
    // Both bridge supports occupy floor cells. The high lane remains open.
    if (key === loc(8, 15) || key === loc(12, 15)) root = key + (p.z < 90 ? -256 : 256)
    // The bridge crosses a strip of masonry with no ground tile. Seed
    // ground navigation on the nearer bank while crossing that strip.
    if (!tiles.has(key) && Math.abs(p.x - stormwalk.x) < 6 && Math.abs(p.z - 102) <= 3)
      root = index(p.x, p.z < 102 ? 96 : 108)
    if (!tiles.has(key) && Math.abs(p.x + 162) <= 9 && Math.abs(p.z + 252) <= 3.45)
      root = index(p.x < -162 ? -174 : -150, -252)
    if (key === loc(-7, 20) && p.y > 15) root = loc(p.x < -42 ? -8 : -6, 20)
    if (banks.length && !banks[0].open) for (const k of bankCells) closed[k - base] = 1
    if (world.roseGate && !world.roseGate.open) {
      for (let x = 44; x <= 46; x++) {
        const k = loc(x, -47)
        closed[k - base] = 1
        if (key === k) root = k + (p.z < world.roseGate.z ? -256 : 256)
      }
    }
    if (world.fracture && !world.fracture.open) {
      for (let z = -32; z <= -30; z++) {
        const k = loc(-11, z)
        closed[k - base] = 1
        if (key === k) root = k + (p.x < world.fracture.x ? -1 : 1)
      }
    }
    for (const [x, z, axis, width, mask] of gates)
      if ((j.mask & mask) !== mask)
        for (let i = -Math.floor(width / 2); i <= width / 2; i++) {
          const gate = loc(x + (axis ? 0 : i), z + (axis ? i : 0))
          closed[gate - base] = 1
          // A thin door bisects a full tile. Start the flood on the player's
          // side even while their rounded position lies in the door itself.
          if (key === gate) root = key + (axis ? (p.x < x * U ? -1 : 1) : p.z < z * U ? -256 : 256)
        }
    parent.fill(-1)
    queue[0] = root - base
    parent[root - base] = root - base
    depth[root - base] = 0
    let end = 1
    for (let i = 0; i < end; i++) {
      const q = queue[i]
      for (let edge = q * 4; edge < q * 4 + 4; edge++) {
        const k = neighbors[edge]
        if (k < 0) break
        if (parent[k] >= 0 || closed[k]) continue
        parent[k] = q
        depth[k] = depth[q] + 1
        queue[end++] = k
      }
    }
    last = key
  }
  waypoint(
    world,
    j,
    p,
    () => {
      if (last !== index(p.x, p.z)) rebuild(index(p.x, p.z))
      return field
    },
    g,
  )
  function footpaths() {
    foot.fill(-1)
    const start = root - base
    queue[0] = start
    foot[start] = start
    steps[start] = 0
    let end = 1
    for (let i = 0; i < end; i++) {
      const q = queue[i]
      if (q !== start && launch[q]) continue
      for (let edge = q * 4 + 3; edge >= q * 4; edge--) {
        const k = neighbors[edge]
        if (k < 0 || foot[k] >= 0 || closed[k]) continue
        foot[k] = q
        steps[k] = steps[q] + 1
        queue[end++] = k
      }
    }
    footReady = true
  }
  gatePaths(world, j, p)
  function prepareRoutes() {
    if (last !== index(p.x, p.z)) rebuild(index(p.x, p.z))
    if (!footReady) footpaths()
  }
  function route([x, z, name, color]) {
    if (name === 'West pearl' || name === 'East pearl') {
      const upper = reefRoute(p, x * U, name, color)
      if (upper) return upper
    }
    let k = loc(x, z)
    if (!field.has(k)) return null
    const tree = foot[k - base] >= 0 ? foot : parent
    const path = []
    while (k !== root) {
      path.push(tiles.get(k))
      k = tree[k - base] + base
    }
    if (root !== last && tiles.has(root)) path.push(tiles.get(root))
    return { path: path.reverse(), name, color, destination: tiles.get(loc(x, z)) }
  }
  // Skip grid corners only on short, unobstructed runs at one height.
  // A pad or lift between the two points would break that straight run.
  function directSupply(end, upper, distance) {
    if (distance >= 32 || onDeck(world, p) !== upper || Math.abs(p.y - end.y - 0.78) >= 0.3) return false
    if (!g.sight(p, end, 0.5) || !g.sight(p, end)) return false
    if (upper || !distance) return true
    const near = (a, r) => {
      const dx = end.x - p.x,
        dz = end.z - p.z
      const u = Math.max(0, Math.min(1, ((a.x - p.x) * dx + (a.z - p.z) * dz) / (distance * distance)))
      return Math.hypot(a.x - p.x - u * dx, a.z - p.z - u * dz) < r
    }
    return (
      !world.pads.some((a) => near(a, 1.8)) && !world.lifts.some((a) => near(a, Math.hypot(a.w, a.d) + 0.45))
    )
  }
  function supplyPath(item, slot) {
    const { x, y, z } = item.pos
    const upper = world.spans.find(
      (b) => Math.abs(b.h + 0.87 - y) < 0.1 && Math.abs(b.x - x) <= b.w && Math.abs(b.z - z) <= b.d,
    )
    if (upper?.storm && g.ammo[1] < 2 && !onDeck(world, p)?.storm) return null
    if (!j.canPin(cell(x), cell(z), !!upper)) return null
    const distance = Math.hypot(p.x - x, p.z - z)
    const straight = directSupply(item.pos, upper, distance)
    const r = straight
      ? { path: [{ x: x / U, z: z / U }], tail: [0], distance }
      : j.markerRoute(route, { x: x / U, z: z / U, upper: !!upper, supply: true })
    if (!r) return null
    return { ...r, item, slot, upper: !!upper, name: ammoKeys[slot], color: salvageColors[slot] }
  }
  // Only rank supplies when asked. Once selected, hold the exact target
  // while a detour is active so a new drop cannot turn the player around.
  j.supplies = (only = 0) => {
    prepareRoutes()
    const best = [null, null, null, null]
    for (const l of g.loot) {
      if (l.wait > 0 || l.type !== 'ammo' || !j.seen.has(index(l.pos.x, l.pos.z))) continue
      const slots = []
      for (let s = 1; s <= 3; s++)
        if (
          (!only || only === s) &&
          (!l.slot || l.slot === s) &&
          g.ammo[s] < capacity[s] &&
          (!best[s] || Math.hypot(p.x - l.pos.x, p.z - l.pos.z) < best[s].distance)
        )
          slots.push(s)
      if (!slots.length) continue
      const path = supplyPath(l, slots[0])
      if (!path) continue
      for (const s of slots)
        if (!best[s] || path.distance < best[s].distance)
          best[s] = { ...path, slot: s, name: ammoKeys[s], color: salvageColors[s] }
    }
    return best
  }
  j.findAmmo = (slot) => {
    if (j.detour?.slot === slot) {
      j.detour = null
      return true
    }
    const target = j.supplies(slot)[slot]
    if (!target) return false
    j.detour = { item: target.item, slot }
    return true
  }
  j.supplyGuide = () => {
    if (!j.detour) return null
    const { item, slot } = j.detour
    if (item.wait > 0 || g.ammo[slot] >= capacity[slot]) {
      j.detour = null
      return null
    }
    prepareRoutes()
    return supplyPath(item, slot)
  }
  j.routes = () => {
    prepareRoutes()
    const marker = j.markerRoute(route)
    const back = j.gateReturn(route)
    const options = tokens.filter((t, i) =>
      i < 6 ? !(j.mask & (1 << i)) : !!(j.mask & (1 << i)) && !(j.secrets & (1 << i)),
    )
    if (j.mask & 2 && j.seen.has(loc(-53, -20))) {
      if (!(j.pearl & 1)) options.push([-58, -26, 'West pearl', '#ff92d2'])
      if (!(j.pearl & 2)) options.push([-48, -26, 'East pearl', '#ff92d2'])
    }
    if (g.clear) {
      options.push([0, -60, 'Exit', '#43fbae'])
      // Reconstruct just the shortest reachable patrol path. Strict <
      // preserves patrol order for equal distances on either tree.
      let nearest = null,
        best = Infinity
      for (const a of j.remaining()) {
        const key = index(a.x, a.z)
        if (!field.has(key)) continue
        const i = key - base,
          n = foot[i] >= 0 ? steps[i] : depth[i]
        if (n < best) {
          nearest = a
          best = n
        }
      }
      const patrol = nearest && route([cell(nearest.x), cell(nearest.z), 'Patrol', '#ff5946'])
      if (patrol) {
        patrol.target = nearest
        const end = { x: nearest.x / U, z: nearest.z / U }
        if (patrol.path.length) patrol.path[patrol.path.length - 1] = end
        else patrol.path.push(end)
      }
      return [...options.map(route), patrol, marker, back].filter(Boolean)
    }
    if ((j.mask & 48) === 48) options.push([0, -52, 'Black Sun', '#dd8fff'])
    return [...options.map(route), marker, back].filter(Boolean)
  }
  // Cache the chosen path until the player changes tile or the route changes.
  let guide,
    guidePin,
    guideDeck,
    guideBoarding,
    guideRiding,
    guideTile,
    guideMask,
    guideKills,
    guideFired,
    refreshAt = 0
  j.openRoses = () => {
    if (j.prisms !== 3 || !world.roseGate || world.roseGate.open) return
    world.roseGate.open = true
    j.roseTime = g.time
    guide = null
    rebuild(index(p.x, p.z))
    fx('ascend', new Vector3(270, 6, -282))
  }
  j.breach = (side, kind, height = 5, z = world.fracture?.z) => {
    const b = world.fracture
    if (!b || b.open) return
    b.open = true
    j.breakTime = g.time
    j.breached = true
    j.breachKind = kind
    j.trail.sample(true)
    j.breakSide = side || Math.sign(b.x - p.x) || 1
    j.impact = new Vector3(
      b.x - j.breakSide * b.w,
      Math.max(0, Math.min(b.h, height)),
      Math.max(b.z - b.d, Math.min(b.z + b.d, z)),
    )
    guide = null
    last = -999999
    rebuild(index(p.x, p.z))
    fx('breach', j.impact.clone())
  }
  j.bearing = (yaw) => {
    if (j.detour && (j.detour.item.wait > 0 || g.ammo[j.detour.slot] >= capacity[j.detour.slot]))
      j.detour = null
    const selected = j.detour ? ammoKeys[j.detour.slot] : j.guidance
    if (!selected) return null
    const here = index(p.x, p.z)
    const pearl = selected.endsWith(' pearl')
    const deck = j.detour || selected === 'Marker' || pearl ? onDeck(world, p) : null
    if (
      guide?.name !== selected ||
      guide?.item !== j.detour?.item ||
      guidePin !== j.pin ||
      guideDeck !== deck ||
      guideFired !== j.fired ||
      guideBoarding !== j.boarding ||
      guideRiding !== j.riding ||
      guideTile !== here ||
      guideMask !== j.mask + j.secrets * 1024 + j.pearl * 1048576 ||
      guideKills !== g.kills ||
      ((selected === 'Patrol' || pearl) && g.time >= refreshAt)
    ) {
      guide = j.detour ? j.supplyGuide() : j.routes().find((r) => r.name === selected)
      guidePin = j.pin
      guideDeck = deck
      guideFired = j.fired
      guideBoarding = j.boarding
      guideRiding = j.riding
      guideTile = here
      guideMask = j.mask + j.secrets * 1024 + j.pearl * 1048576
      guideKills = g.kills
      refreshAt = g.time + (pearl ? 0.08 : 0.4)
      if (!guide) {
        if (j.detour) {
          j.detour = null
          return j.bearing(yaw)
        }
        j.guidance = null
        return null
      }
    }
    const route = guide.path
    if (guide.target) {
      const m = guide.target
      const last = route.at(-1)
      last.x = m.x / U
      last.z = m.z / U
      const dx = m.x - p.x,
        dz = m.z - p.z
      if (dx * dx + dz * dz < 35 * 35 && m.isVector3 && g.sight(p, m)) {
        return {
          name: guide.name,
          color: guide.color,
          angle: Math.atan2(dx, -dz) + yaw,
          distance: p.distanceTo(m),
          guide,
          first: route.length - 1,
          focus: m,
        }
      }
    }
    if (guide.tail) {
      const points = route.length ? route : [j.pin]
      // Retain reached corners until the route is rebuilt. Otherwise a
      // corner inside a 6m cell pulls the player back before the next cell.
      let i = guide.cursor || 0
      while (
        i + 1 < points.length &&
        Math.hypot(points[i].x * U - p.x, points[i].z * U - p.z) <
          (points[i].z === 20 && (guide.tip === 'Dash east' || guide.tip === 'Dash west') ? 2.5 : 1.9) &&
        points[i] !== guide.access
      )
        i++
      guide.cursor = i
      const t = points[i]
      const gap = Math.hypot(t.x * U - p.x, t.z * U - p.z)
      const distance = gap + (guide.tail[i] || 0)
      return {
        guide,
        first: i,
        name: guide.tip || guide.name,
        color: guide.color,
        angle:
          ((guide.name === 'Marker' || guide.item) &&
          guide.tip === 'Jump west' &&
          t === guide.access &&
          gap < 2.1
            ? -Math.PI / 2
            : Math.atan2(t.x * U - p.x, p.z - t.z * U)) + yaw,
        distance,
      }
    }
    if (!route.length) {
      const { x, z } = guide.destination
      const dx = x * U - p.x,
        dz = z * U - p.z
      const distance = Math.hypot(dx, dz)
      if (distance < 0.5) return null
      return {
        name: guide.name,
        color: guide.color,
        angle: Math.atan2(dx, -dz) + yaw,
        distance,
        guide,
        first: 0,
      }
    }
    // Aim down straight corridors, stopping at the first corner.
    let to = route[0]
    const dx = to.x - cell(p.x),
      dz = to.z - cell(p.z)
    for (let i = 1; i < Math.min(5, route.length); i++) {
      if (route[i].x - to.x !== dx || route[i].z - to.z !== dz) break
      to = route[i]
    }
    const angle = Math.atan2(to.x * U - p.x, p.z - to.z * U) + yaw
    const distance = (route.length - 1) * U + Math.hypot(route[0].x * U - p.x, route[0].z * U - p.z)
    return { name: guide.name, color: guide.color, angle, distance, guide, first: 0 }
  }
  j.steer = (m) => {
    const a = index(m.x, m.z),
      b = tiles.get(field.get(a))
    if (!b || a === root) return new Vector3(p.x - m.x, 0, p.z - m.z).normalize()
    return new Vector3(b.x * U - m.x, 0, b.z * U - m.z).normalize()
  }
  j.sinkBreakwater = () => {
    if (!banks.length || j.sunk) return
    j.sunk = true
    j.sinkAt = g.time
    fx('breach', new Vector3(-219, 2, -342))
  }
  j.lowerGates = () => {
    if (j.sunk && banks.length && !banks[0].open) {
      // The first face sits 9 m from the landing. Clear it before a
      // runner who never releases forward reaches the collision margin.
      const u = Math.min(1, (g.time - j.sinkAt) / 0.68)
      for (const b of banks) b.h = b.height * (1 - u * u * (3 - 2 * u))
      if (u === 1) {
        resetBanks(true)
        guide = null
        last = -999999
        rebuild(index(p.x, p.z))
        for (const b of banks) fx('wash', new Vector3(b.x, 0, b.z), 2.4)
      }
    }
    if (!lowering.size) return
    for (const b of lowering) {
      const u = Math.min(1, (g.time - b.openedAt) / 0.76)
      b.h = Math.max(0, (gateHeight + 0.6) * (1 - u) ** 6 - 0.6)
      if (b.h <= 0) {
        b.lowering = false
        lowering.delete(b)
      }
    }
  }
  function unlock(restored = false) {
    for (const b of doors) {
      const open = (j.mask & b.mask) === b.mask
      if (restored || !open) {
        b.openedAt = -1
        b.lowering = false
        b.h = open ? 0 : gateHeight
        lowering.delete(b)
      } else if (!b.open) {
        b.openedAt = g.time
        b.lowering = true
        lowering.add(b)
      }
      b.open = open
    }
    last = -999999
    if (!restored) j.nextGateStep()
  }
  let held = -1,
    run = 0,
    started = 0
  j.note = -1
  j.noteTime = -10
  let string = -1
  j.strikeTimes = Array(13).fill(-10)
  function playPipes() {
    const key = Math.round((p.x - manual.x) / manual.pitch) + 3
    if (!g.ground || p.y > 4 || Math.abs(p.z - manual.z) > manual.depth / 2 || key < 0 || key > 6) {
      held = -1
      run = 0
    } else if (key !== held) {
      if (run && key === held + Math.sign(run) && g.time - started <= 3) run += Math.sign(run)
      else {
        run = key === 0 ? 1 : key === 6 ? -1 : 0
        started = g.time
      }
      held = j.note = key
      j.noteTime = g.time
      fx('reed', new Vector3(manual.x + (key - 3) * manual.pitch, 5, 69.57), key)
      if (!j.encore && Math.abs(run) === 7) {
        j.encore = true
        replenish(g, 'armor', 75)
        fx('door', p, 'SEVEN VOICES')
      }
    }
  }
  let priorX
  function sing() {
    const from = priorX
    priorX = p.x
    if (j.refrain) return
    const here = Math.abs(p.z - siren.z) <= 3 && p.y >= reef.h + 1.58 && p.y <= reef.h + 5.25
    if (j.chord && (!here || g.time > j.until)) {
      j.chord = 0
      fx('discord', p)
    }
    if (!here || from === undefined || Math.abs(p.x - from) > 1 || from === p.x) return
    const dir = Math.sign(p.x - from)
    const passed = (x) => dir * (from - x) < 0 && dir * (p.x - x) >= 0
    if (passed(reef.x - dir * siren.spacing)) {
      j.until = g.time + siren.limit
      j.chord = dir
    } else if (j.chord === dir && passed(reef.x)) {
      j.chord = dir * 2
    } else if (j.chord === dir * 2 && passed(reef.x + dir * siren.spacing)) {
      j.refrain = true
      j.chord = dir * 3
      g.overdrive = 22
      g.dash = 0
    } else return
    fx('siren', p, Math.abs(j.chord))
  }
  j.step = (spawn, clear, use) => {
    sing()
    if (j.pearl !== 3 && p.x < -269 && p.z < -100 && p.z > -219) {
      if (!j.reefHint) {
        j.reefHint = true
        fx('reefHint', p)
      }
      const side = Math.sign(p.x - reef.x),
        bit = side < 0 ? 1 : 2
      if (
        !(j.pearl & bit) &&
        g.ground &&
        Math.abs(p.y - reef.h - 1.65) < 0.12 &&
        Math.hypot(p.x - reef.x - side * reef.reach, p.z - reef.z) < 4.5
      ) {
        j.pearl |= bit
        fx('pearl', p, j.pearl)
        j.save?.()
      }
    }
    j.riding = g.ground && g.lifts.some((b) => b.ride)
    const ringSide = p.x < 0 ? 1 : 2
    if (
      !(j.halos & ringSide) &&
      Math.abs(p.z - halo.z) < 0.7 &&
      Math.hypot(Math.abs(p.x) - 30, p.y - halo.y) < halo.radius
    ) {
      j.halos |= ringSide
      replenish(g, 'armor', 25)
      g.dash = 0
      fx('halo', p)
    }
    j.checkPin()
    j.arriveGate()
    if (
      Math.abs(Math.abs(p.x) - 30) < 4 &&
      p.z >= -21 &&
      p.z < -12 &&
      Math.abs(p.y - skywalk.h - 1.65) < 0.12
    ) {
      const bit = p.x < 0 ? 1 : 2
      if (!(j.votives & bit)) {
        j.votives |= bit
        replenish(g, 'armor', 25)
        replenish(g, 3, 5)
        fx('votive', p, bit)
      }
    }
    if (!j.codex && Math.hypot(p.x - codex.x, p.y - codex.y, p.z - codex.z) < 2.7) {
      j.codex = true
      for (const [x, z] of whispers) j.seen.add(loc(x, z))
      fx('codex', p)
      j.save?.()
    }
    if (!j.wings && p.distanceToSquared(plumage) < 6.25) {
      j.wings = true
      g.airJump = true
      fx('wings', p)
    }
    if (
      j.wings &&
      !j.flight &&
      Math.abs(p.z - solarRing.z) < 0.55 &&
      Math.hypot(p.x - solarRing.x, p.y - solarRing.y) < solarRing.radius
    ) {
      j.flight = true
      g.overdrive = 22
      fx('overdrive', p)
    }
    if (!j.claimedSun && p.distanceToSquared(sun) < 7) {
      j.claimedSun = true
      g.overdrive = 22
      fx('overdrive', p)
    }
    playPipes()
    j.link = null
    if (g.clear) {
      const i = links.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 5)
      if (i >= 0) {
        j.link = links[i][2]
        if (use) {
          const [x, z] = links[1 - i]
          p.set(x, floor(x, z) + 1.65, z)
          g.vel.set(0, 0, 0)
          fx('door', p, j.link.toUpperCase())
          j.link = null
        }
      }
    }
    // Two alternating banks leave gaps wide enough to strafe through.
    if (!g.clear && !(j.mask & 8) && Math.abs(p.z - 126) < 27 && Math.abs(p.x - 264) < 55) {
      const beat = Math.floor(g.time / 2.5)
      if (beat !== heatCycle) {
        heatCycle = beat
        for (const [i, [x, z]] of furnaces.entries())
          if (i % 2 === beat % 2) {
            g.rings.push({
              m: new Vector3(x, floor(x, z) + 0.16, z),
              kind: 'vent',
              age: -1.17,
              radius: 3.34,
              spent: false,
            })
          }
        fx('pulse', p, 'vent')
      }
    }
    const key = index(p.x, p.z)
    if (key !== last) rebuild(key)
    if (key !== visited) {
      visited = key
      const t = tiles.get(key)
      if (t) {
        j.area = t.area
        j.landmark = t.landmark
        reveal(key)
      }
    }
    const deck = onDeck(world, p)
    if (deck?.marrow) j.landmark = 'Marrow Bridge'
    else if (j.landmark === 'Marrow Bridge') j.landmark = tiles.get(key)?.landmark
    if (deck?.skiff) j.landmark = 'Finwalk'
    else if (j.landmark === 'Finwalk') j.landmark = tiles.get(key)?.landmark
    if (deck?.skyglass || (p.y > 17.5 && Math.abs(p.x - 138) < 4.65 && Math.abs(p.z + 192) < 3.5))
      j.landmark = 'Skyglass'
    else if (j.landmark === 'Skyglass') j.landmark = tiles.get(key)?.landmark
    if (g.ferry?.ride) j.landmark = 'Tidewing'
    else if (j.landmark === 'Tidewing') j.landmark = tiles.get(key)?.landmark
    if (deck?.petal) j.landmark = 'Rosewalk'
    else if (j.landmark === 'Rosewalk') j.landmark = tiles.get(key)?.landmark
    if (deck?.storm) j.landmark = 'Stormwalk'
    else if (j.landmark === 'Stormwalk') j.landmark = tiles.get(key)?.landmark
    if (deck?.flywheel) {
      j.landmark = deck.emberline ? 'Emberline' : 'Flywheel'
      const bit = deck.side < 0 ? 1 : 2
      if (deck.side && g.ground && !(j.flywheels & bit) && Math.hypot(p.x - deck.x, p.z - deck.z) < 2.6) {
        j.flywheels |= bit
        g.dash = 0
        replenish(g, 3, 2)
        fx('halo', p)
      }
    } else if (j.landmark === 'Flywheel' || j.landmark === 'Emberline') j.landmark = tiles.get(key)?.landmark
    if (Math.hypot(p.x - crown.x, p.z - crown.z) < 37) {
      const tooth = Math.floor((g.time * crown.rate * 24) / Math.PI)
      if (tooth !== j.tooth) {
        j.tooth = tooth
        fx('ratchet', crown, tooth % 4)
      }
    }
    if (deck?.crown) {
      j.landmark = 'Crown wheel'
      if (deck.balcony && p.z < 132 && g.ground && !j.crowned) {
        j.crowned = true
        g.overdrive = 22
        fx('overdrive', p)
      }
    } else if (j.landmark === 'Crown wheel') j.landmark = tiles.get(key)?.landmark
    if (deck?.foundry) j.landmark = deck.loft ? 'Bell Loft' : 'Carillon'
    else if (j.landmark === 'Carillon' || j.landmark === 'Bell Loft') j.landmark = tiles.get(key)?.landmark
    if (deck?.tideway) j.landmark = deck.gull ? 'Gullwing' : 'Tideway'
    else if (j.landmark === 'Tideway' || j.landmark === 'Gullwing') j.landmark = tiles.get(key)?.landmark
    if (deck?.archive) j.landmark = deck.lunarium ? 'Lunarium' : 'Scriptorium'
    else if (j.landmark === 'Scriptorium' || j.landmark === 'Lunarium') j.landmark = tiles.get(key)?.landmark
    if (deck?.ship) j.landmark = 'Sun Galley'
    else if (j.landmark === 'Sun Galley') j.landmark = tiles.get(key)?.landmark
    if (deck?.lunar) {
      j.landmark = 'Moonwalk'
      if (g.ground && !(j.moons & deck.lunar) && Math.hypot(p.x - deck.x, p.z - deck.z) < 2.9) {
        j.moons |= deck.lunar
        fx('moon', p, ++j.wards)
      }
    } else if (j.landmark === 'Moonwalk') j.landmark = tiles.get(key)?.landmark
    if (deck?.corona) j.landmark = deck.pass ? 'Sun Balcony' : 'Corona'
    else if (j.landmark === 'Corona' || j.landmark === 'Sun Balcony') j.landmark = tiles.get(key)?.landmark
    if (!j.corona && p.y > 16.6 && Math.hypot(p.x, p.z + 346, p.y - 18) < 2.6) {
      j.corona = true
      g.overdrive = Math.max(14, g.overdrive)
      fx('overdrive', p)
    }
    if (deck?.skyrail) {
      j.landmark = 'Starbridge'
    } else if (j.landmark === 'Starbridge') j.landmark = tiles.get(key)?.landmark
    const upperWing = deck?.wing
    if (upperWing) {
      j.landmark = p.x < 0 ? 'Spillway' : 'Rigging'
    } else if (j.landmark === 'Spillway' || j.landmark === 'Rigging') j.landmark = tiles.get(key)?.landmark
    if (j.area <= 1 && !upperWing)
      j.landmark = world.spans.some(
        (b) =>
          b.walk &&
          p.y >= b.h + 1.6 &&
          Math.abs(p.x - b.x) <= b.w + 0.45 &&
          Math.abs(p.z - b.z) <= b.d + 0.45,
      )
        ? p.z < 38
          ? p.x < 0
            ? 'Tide Chapel'
            : 'Ember Chapel'
          : 'Sunwalk'
        : undefined
    if (deck?.rainrunner || j.slingRide?.rainrunner) j.landmark = 'Rainrunner'
    else if (j.landmark === 'Rainrunner') j.landmark = tiles.get(key)?.landmark
    if (deck?.firebird || (p.y >= 16.78 && Math.abs(p.x - 114) < 5.4 && Math.abs(p.z - 123) < 3))
      j.landmark = 'Firebird'
    else if (deck?.harp) j.landmark = 'Harp Bridge'
    else if (j.landmark === 'Harp Bridge' || j.landmark === 'Firebird') j.landmark = tiles.get(key)?.landmark
    const note = deck?.harp && g.ground ? Math.min(12, Math.max(0, Math.floor(((p.x - 35) * 13) / 82))) : -1
    if (note !== string && note >= 0 && g.time - j.strikeTimes[note] > 0.46) {
      j.strikeTimes[note] = g.time
      fx('lyre', p, note)
    }
    string = note
    if (g.time >= nextScan) {
      nextScan = g.time + 0.18
      for (const a of sleeping) {
        if (a.awake || j.dead.has(a.id)) continue
        // The high entrance lands beyond the ordinary patrol radius.
        // Use the occupied deck so the road beneath keeps its own reveal.
        if (!(a.type === 5 && deck?.pass) && (a.x - p.x) ** 2 + (a.z - p.z) ** 2 > 66 * 66) continue
        if (!field.has(index(a.x, a.z)) || (a.area === 12 && (j.mask & 48) !== 48)) continue
        const m = new Vector3(a.x, a.y ?? floor(a.x, a.z) + (a.type === 1 || a.type === 4 ? 4 : 1.55), a.z)
        if (a.type !== 5 && !(a.nest && j.coast) && !clear(m, p) && Math.hypot(a.x - p.x, a.z - p.z) > 21)
          continue
        a.awake = true
        spawn(a.type, a)
      }
    }
    for (let i = 0; i < targets.length; i++) {
      const mask = 1 << i
      if (i >= 6) {
        const [x, z] = whispers[i - 6]
        if (!(j.mask & mask) && Math.hypot(p.x - x * U, p.z - z * U) < 2.7) {
          j.mask |= mask
          unlock()
          fx('door', p, 'HIDDEN PASSAGE')
        }
        if (!(j.secrets & mask) && targets[i].distanceTo(p) < 3.1) {
          j.secrets |= mask
          replenish(g, 'armor', 75)
          replenish(g, 'hp', 100)
          for (const [i, n] of [0, 8, 48, 3].entries()) if (i) replenish(g, i, n)
          fx('relic', p, i - 6)
          j.save?.()
        }
      } else if (!(j.mask & mask) && targets[i].distanceTo(p) < 3.35) {
        j.mask |= mask
        unlock()
        replenish(g, 'armor', 25)
        if (i === 4 || i === 5) {
          j.pulse = { center: targets[i].clone(), time: g.time, hit: new Set() }
          j.bloom = { mask, time: g.time }
          fx('bloom', targets[i], i)
        } else fx('door', p, unlockText[i])
        j.save?.()
      }
    }
    if (g.time > lastHint)
      for (const d of doors) {
        if (!d.open && d.mask < 64 && Math.abs(p.x - d.x) < d.w + 5 && Math.abs(p.z - d.z) < d.d + 5) {
          fx(
            'locked',
            p,
            {
              1: 'OPEN THE SLUICE',
              2: 'TIDE KEY REQUIRED',
              4: 'RAISE THE HOIST',
              8: 'EMBER KEY REQUIRED',
              10: j.mask & 2 ? 'EMBER KEY REQUIRED' : j.mask & 8 ? 'TIDE KEY REQUIRED' : 'BOTH KEYS REQUIRED',
              16: 'WEST BEACON REQUIRED',
              32: 'EAST BEACON REQUIRED',
              48:
                j.mask & 16
                  ? 'EAST BEACON REQUIRED'
                  : j.mask & 32
                    ? 'WEST BEACON REQUIRED'
                    : 'LIGHT BOTH BEACONS',
            }[d.mask],
          )
          lastHint = g.time + 4
          break
        }
      }
    if (g.clear && Math.hypot(p.x, p.z + 360) < 4) g.done = true
    j.trail.sample()
  }
  // Match authored pickups by location so edits to the level cannot shift timers.
  const supplyKey = (l) => [l.type, ...l.pos.toArray()].join('/')
  function restoreKit(kit) {
    if (!kit) return
    for (let i = 1; i <= 3; i++) {
      const n = kit.rounds?.[i - 1]
      if (Number.isInteger(n) && n >= 0 && n <= capacity[i]) g.ammo[i] = n
    }
    const loaded = (i) => Number.isInteger(i) && i >= 0 && i < 4 && g.ammo[i] > 0
    g.weapon = loaded(kit.weapon) ? kit.weapon : 0
    g.previousWeapon = loaded(kit.previous) ? kit.previous : 0
    // Keep the existing safety floor on respawn without discarding spare armor.
    g.hp = 100
    g.armor = Number.isFinite(kit.armor) ? Math.max(55, Math.min(75, kit.armor)) : 55
    for (let i = g.loot.length - 1; i >= 0; i--) {
      const item = g.loot[i]
      if (item.drop) {
        g.loot.splice(i, 1)
        continue
      }
      const wait = kit.timers?.[supplyKey(item)]
      item.wait = Number.isFinite(wait) ? Math.max(0, Math.min(65, wait)) : 0
    }
    if (Array.isArray(kit.drops))
      for (const row of kit.drops.slice(0, j.dead.size)) {
        if (!Array.isArray(row)) continue
        const [type, x, y, z, slot = 0] = row
        if (
          ![0, 1, 2, 3].includes(slot) ||
          (slot && type !== 'ammo') ||
          (type !== 'ammo' && type !== 'hp') ||
          ![x, y, z].every(Number.isFinite) ||
          Math.abs(x) > 512 ||
          Math.abs(z) > 512 ||
          Math.abs(y) > 64 ||
          !tiles.has(index(x, z))
        )
          continue
        g.loot.push({ type, slot, pos: new Vector3(x, y, z), drop: true, wait: 0 })
      }
  }
  j.restore = (data) => {
    j.pulse = j.bloom = null
    j.coast = null
    j.detour = null
    j.updraft = 0
    j.boarding = null
    j.blastTime = -Infinity
    visited = null
    guide = null
    j.encore = !!data.encore
    j.claimedSun = !!data.claimedSun
    j.halos = data.halos & 3
    j.corona = !!data.corona
    j.flywheels = data.flywheels & 3
    j.crowned = !!data.crowned
    j.fired = !!data.fired
    j.choir = Number.isInteger(data.choir) ? Math.min(choirSize, Math.max(0, data.choir)) : choirSize
    j.spirits = []
    j.votives = data.votives & 3
    j.pearl = data.pearl & 3
    g.sparkCharge = Math.max(0, Math.min(5, data.sparkCharge | 0))
    g.sparkQueued = false
    priorX = undefined
    j.chord = 0
    j.refrain = !!data.refrain
    j.moons = data.moons & 7
    j.wards = Math.min([1, 2, 4].filter((bit) => bit & j.moons).length, Math.max(0, data.wards | 0))
    j.shellKills = Math.max(0, Math.min(j.total, data.shellKills | 0))
    j.broadsideKills = Math.max(0, Math.min(22, data.broadsideKills | 0))
    j.volley = null
    j.gunTimes = null
    j.codex = !!data.codex
    j.wings = !!data.wings
    j.flapped = !!data.flapped
    j.prisms = data.prisms & 3
    if (world.roseGate) world.roseGate.open = j.prisms === 3
    j.sunk = !!data.sunk
    j.sinkAt = undefined
    resetBanks(j.sunk)
    j.roseTime = -10
    j.glassPairs = data.glassPairs & 7
    j.lensReady = j.reflectUntil = 0
    j.glassRun = null
    j.glassFlash = null
    j.flight = !!data.flight
    g.airJump = j.wings
    g.overdrive = Math.min(22, Math.max(0, Number(data.overdrive) || 0))
    j.mask = data.mask
    if (world.fracture) world.fracture.open = !!data.breached
    j.breached = !!data.breached
    j.breachKind = j.breached && ['Ram', 'Starfall'].includes(data.breachKind) ? data.breachKind : null
    j.breakTime = undefined
    j.impact = undefined
    j.secrets = data.secrets
    j.dead = new Set(data.dead)
    restoreKit(data.kit)
    j.seen = new Set(data.seen)
    g.clear = !!data.clear
    j.dawnAt = undefined
    j.mirrors = g.clear ? 3 : 0
    j.mirrorKill = !!data.mirrorKill
    g.byWeapon = data.byWeapon.slice()
    g.peak = data.peak
    g.kills = j.dead.size
    g.time = data.time
    p.fromArray(data.pos)
    j.trail.restore(data.trail)
    reveal(index(p.x, p.z))
    unlock(true)
    j.stopGate()
    j.erase()
    if (
      data.pin &&
      (data.pin.flight ? j.placeLaunch(data.pin.flight) : j.place(data.pin.x, data.pin.z, data.pin.upper)) &&
      !data.tracking
    )
      j.guidance = null
    if (Number.isInteger(data.gate)) j.trackGate(doors[data.gate])
  }
  j.snapshot = () => ({
    kit: {
      weapon: g.weapon,
      previous: g.previousWeapon,
      rounds: g.ammo.slice(1),
      armor: g.armor,
      timers: Object.fromEntries(
        g.loot.filter((l) => !l.drop && l.wait > 0).map((l) => [supplyKey(l), l.wait]),
      ),
      drops: g.loot
        .filter((l) => l.drop && l.wait <= 0)
        .map((l) => [l.type, ...l.pos.toArray(), l.slot || 0]),
    },
    trail: j.trail.save(),
    pin: j.pin && { ...j.pin },
    tracking: j.guidance === 'Marker',
    gate: doors.indexOf(j.gate),
    clear: g.clear,
    mirrorKill: !!j.mirrorKill,
    mask: j.mask,
    breached: !!world.fracture?.open,
    sunk: !!j.sunk,
    breachKind: j.breachKind,
    encore: !!j.encore,
    claimedSun: !!j.claimedSun,
    halos: j.halos || 0,
    corona: !!j.corona,
    flywheels: j.flywheels | 0,
    crowned: !!j.crowned,
    fired: !!j.fired,
    choir: j.choir ?? choirSize,
    votives: j.votives || 0,
    pearl: j.pearl,
    sparkCharge: g.sparkCharge,
    refrain: j.refrain,
    moons: j.moons,
    wards: j.wards,
    shellKills: j.shellKills || 0,
    broadsideKills: j.broadsideKills || 0,
    codex: !!j.codex,
    wings: !!j.wings,
    flapped: !!j.flapped,
    prisms: j.prisms,
    glassPairs: j.glassPairs,
    flight: !!j.flight,
    overdrive: g.overdrive,
    secrets: j.secrets,
    seen: [...j.seen],
    dead: [...j.dead],
    time: g.time,
    byWeapon: g.byWeapon.slice(),
    peak: g.peak,
    pos: [p.x, (onDeck(world, p)?.h ?? floor(p.x, p.z)) + 1.65, p.z],
  })
  return j
}
export function objective(j) {
  if (j.gate) return 'GATE   /   ' + j.gate.name.toUpperCase()
  if ((j.mask & 10) !== 10)
    return !(j.mask & 2) && !(j.mask & 8)
      ? (j.mask & 1 ? 'WEST  /  TIDE' : 'WEST  /  SLUICE') +
          '     ' +
          (j.mask & 4 ? 'EAST  /  EMBER' : 'EAST  /  HOIST')
      : !(j.mask & 2)
        ? j.mask & 1
          ? 'FIND THE TIDE KEY'
          : 'OPEN THE WEST SLUICE'
        : j.mask & 4
          ? 'FIND THE EMBER KEY'
          : 'RAISE THE EAST HOIST'
  if ((j.area < 9 || j.area === 15 || j.area === 17 || j.area >= 19) && !(j.mask & 48))
    return 'NORTH NAVE   /   MOONWELL   /   GLASS STAIR'
  if ((j.mask & 48) !== 48)
    return j.mask & 16 ? 'LIGHT EAST BEACON' : j.mask & 32 ? 'LIGHT WEST BEACON' : 'LIGHT BOTH BEACONS'
  return j.area === 12 ? 'SLAY THE WARDEN' : 'ENTER THE BLACK SUN'
}
