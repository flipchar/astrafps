import { mirrors } from './lookingGlass.js'
import { skyglass } from './skyglass.js'
import { lamps } from './landing.js'
import { makeTerrace, elevation } from './layouts.js'
import { nests } from './weaver.js'
export const codex = { x: -264, z: 60, y: 16.15 }
export const manual = { x: 117, z: 77, pitch: 2.35, depth: 6 }
export const U = 6,
  loc = (x, z) => x + z * 256
export const skywalk = { h: 15.2, z: 108, x: 30, half: 5, from: 44, to: 126 }
export const rainrunner = {
  x: -59.5,
  z: 120,
  w: 24.5,
  d: 4,
  h: skywalk.h,
  bottom: skywalk.h - 1,
  walk: true,
  rainrunner: true,
}
export const emberline = { x: 252, z: -126, r: 2.35, duration: 1.75, target: { x: 228, z: -126, y: 19.5 } }
export const tideway = { x: -156, z: 72, r: 2.45, duration: 1.55, target: { x: -156, y: 14.5, z: 48 } }
export const marrow = { x: -138, z: -252, r: 2.16, duration: 1.24, target: { x: -156, y: 6.86, z: -252 } }
export const firebird = {
  x: 144,
  z: 144,
  h: 6,
  r: 2.1,
  duration: 1.55,
  target: { x: 114, y: skywalk.h, z: 144 },
  gap: 123,
}
export const halo = { y: 24, z: 119, radius: 3.64 }
export const spring = { x: 163.5, z: -6, h: 7.6, r: 2.22, up: 23.8, speed: 12.8 }
export const cell = (n) => Math.floor(n / U + 0.5)
export const index = (x, z) => loc(cell(x), cell(z))
// Midpoints identify edges uniquely on a grid with doubled coordinates.
// Thin piers sometimes occupy only the space BETWEEN two walkable centers.
export function interruptedEdges(world, clearance = 0.65) {
  const cuts = new Set()
  for (const b of world.blocks) {
    if (b.bottom || !(b.column || b.pier)) continue
    for (let i = cell(b.x - b.w - clearance) - 1; i <= cell(b.x + b.w + clearance); i++)
      for (let j = cell(b.z - b.d - clearance) - 1; j <= cell(b.z + b.d + clearance); j++) {
        const k = loc(i, j)
        if (
          Math.abs(j * U - b.z) < b.d + clearance &&
          Math.abs((i + 0.5) * U - b.x) < b.w + clearance + U / 2
        )
          cuts.add(k * 2 + 1)
        if (
          Math.abs(i * U - b.x) < b.w + clearance &&
          Math.abs((j + 0.5) * U - b.z) < b.d + clearance + U / 2
        )
          cuts.add(k * 2 + 256)
      }
  }
  return cuts
}
export const exits = [
  [0, 27],
  [0, -60],
]
export const names = [
  'Landing',
  'Meridian Court',
  'Tideworks',
  'Flooded Archive',
  'Cistern',
  'Choir Walk',
  'Smeltery',
  'Chain Hoist',
  'Bell Foundry',
  'North Nave',
  'Ossuary',
  'Mirror Hall',
  'Black Sun',
  'Leviathan Grave',
  'Prism Gardens',
  'Dry Dock',
  'Pearl Reef',
  'Crownworks',
  'Rain Court',
  'Glassworks',
  'Aeolian Hall',
]
export const stormwalk = { x: -110, z: 112, w: 4.5, d: 18, h: 12, bottom: 11.2, storm: true }
// Set the northwest conductor back from the diagonal flight path.
export const conductorOffset = (side, end) => side < 0 && end < 0 ? -12 : stormwalk.d * end
export const gullwing = [
  { x: stormwalk.x, z: 97, y: stormwalk.h },
  { x: -126, z: 78, y: tideway.target.y },
]
export const pistonSteps = [-1, 1].map((side) => ({ x: 150 + 11 * side, z: -96, y: 12.6, side }))
export const stormSteps = [
  { x: -113, z: 85 },
  { x: -108, z: 139 },
]
export const rain = { x: -96, z: 120, pitch: 3.4, reach: 19, cooldown: 9, foot: 12, lip: 16.5, rise: 6.1 }
export const crown = { x: 228, z: 162, h: 10.4, r: 14.5, rate: 0.73 }
export const reef = { x: -318, z: -156, h: 10, reach: 30 }
export const siren = { z: -186, spacing: 21, limit: 4.2 }
export const reefBanks = [-1, 1].map((side) => ({
  x: reef.x + side * reef.reach, z: reef.z - U, w: 7.8, d: 14.4, h: reef.h, bank: true,
}))
export const reefGaps = reefBanks.map(({ x, z, d, h }) => {
  const lip = siren.z + 3
  return { x, z: (lip + z - d) / 2, gap: z - d - lip, h, title: 'Siren Run' }
})
export const skyrail = { x: 0, z: -220.5, w: 69, d: 4.35, h: 14.5, bottom: 13.6, skyrail: true }
export const slings = { x: 102, z: -336, duration: 1.26 }
export const mirrorPads = [
  { x: -60, z: -312, mirror: 1 },
  { x: 60, z: -312, mirror: 2 },
]
export const relics = [
  'HELLSPARK  /  CHAIN LIGHTNING',
  'BONEBREAKER  /  FREEZE',
  'VOLT RIPPER  /  ARMOR SIPHON',
  'STARFALL  /  WIDE BLAST',
]
export const tokens = [
  [-47, 16, 'Sluice wheel', '#60efd9'],
  [-44, -10, 'Tide key', '#49ccff'],
  [25, 24, 'Hoist wheel', '#ff9570'],
  [43, -17, 'Ember key', '#ff4346'],
  [-26, -57, 'West beacon', '#72fbea'],
  [24, -56, 'East beacon', '#ff84ca'],
  [-15, 27, 'Reliquary', '#ffe578'],
  [-55, -4, 'Salt vault', '#ffe578'],
  [54, 10, 'Ash vault', '#ffe578'],
  [4, -30, 'Vestry', '#ffe578'],
]
export const gateHeight = 28
export const gates = [
  [-45, 5, 0, 5, 1, 'Cistern'],
  [-32, -5, 1, 3, 2, 'Cistern return'],
  [45, 3, 0, 5, 4, 'Bell Foundry'],
  [28, -11, 1, 3, 8, 'Foundry return'],
  [0, -14, 0, 5, 10, 'North Nave'],
  [0, -41, 0, 5, 48, 'Black Sun'],
  [-22, -51, 0, 3, 16, 'Grave return'],
  [23, -47, 0, 3, 32, 'Garden return'],
  [-11, 26, 1, 3, 64],
  [-52, -4, 1, 3, 128],
  [51, 10, 1, 3, 256],
  [4, -28, 0, 3, 512],
  [-30, -17, 0, 3, 10, 'Moonwell'],
  [21, -21, 0, 3, 10, 'Glass Stair'],
  [-33, -12, 1, 3, 2, 'Aqueduct'],
  [-7, -11, 0, 3, 2, 'West Court'],
  [34, -21, 1, 3, 8, 'Viaduct'],
  [7, -11, 0, 3, 8, 'East Court'],
  [38, 4, 0, 3, 4, 'Dry Dock'],
  [-51, -12, 1, 3, 2, 'Reef mouth'],
  [-37, -16, 0, 3, 2, 'Reef east'],
  [-45, -29, 1, 3, 10, 'Reef north'],
  [-19, -56, 1, 3, 48, 'Black Sun west'],
  [19, -56, 1, 3, 48, 'Black Sun east'],
  [-53, -43, 0, 3, 10, 'Whalebone Lock'],
].filter((a) => a[4])
// The southern bypass in the Tideworks carries runners toward the archive.
export const canal = { x: -177, z: 126, w: 34, d: 4.7 }
export const wheelhouse = { x: canal.x, z: 142, y: 9.6, radius: 9.5, rate: 0.73, count: 6 }
export const wings = { x: -222, y: 16.1, z: 144 }
export const solarRing = { x: -230, y: 21.3, z: 100, radius: 3.1 }
export const moonDials = [-244, -260, -276]
export const harp = { x: -36, z: -189, y: 12, r: 4.7 }
export const hymn = {
  duration: 1.7,
  target: { x: harp.x, z: skyrail.z, y: skyrail.h },
  gates: [
    { z: -201, y: 23.65, note: 9 },
    { z: -213, y: 22.2, note: 12 },
  ],
}
export const peals = [237, 258, 279].map((x, i) => ({ x, z: i === 1 ? -74 : -54, first: i * 3 }))
export const prisms = [-258, -210]
export const rosewalk = { x: 291, z: -234, h: 7.7, w: 3.65, d: 12, bottom: 7.02, petal: true }
export const roseGaps = prisms.map((z) => (z + rosewalk.z) / 2 + Math.sign(z - rosewalk.z) * 3)
export const breath = { x: -236, end: -179, z: -282, half: 11.5, speed: 19 }
export const wreck = {
  deck: { x: -246, z: -345, w: 3, d: 6, h: 1.41 },
  bow: { x: -246, z: -354, w: 3, d: 3, h: 7.6 },
}
export const loftPiers = [
  [-20, -176],
  [-20, -199],
  [-20, -213],
  [-51, -176],
  [-51, -199],
  [-51, -213],
]
export const furnaces = [
  [240, 126],
  [246, 126],
  [252, 126],
  [258, 126],
  [264, 126],
  [270, 126],
  [276, 126],
  [282, 126],
  [288, 126],
]
export const links = [
  [0, -342, 'Meridian Court'],
  [0, -24, 'Black Sun'],
]
export const whispers = [
  [-9, 26],
  [-50, -4],
  [49, 10],
  [4, -24],
]
export function blueprint() {
  const tiles = new Map(),
    blocks = [],
    pads = [],
    terrain = [],
    monsters = [],
    supplies = []
  let area = 0
  function tile(x, z) {
    tiles.set(loc(x, z), { x, z, area })
  }
  function rect(l, t, r, b, erase = false) {
    for (let z = t; z <= b; z++)
      for (let x = l; x <= r; x++)
        if (erase) tiles.delete(loc(x, z))
        else tile(x, z)
  }
  function hall(r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i],
        n = Math.max(Math.abs(x - u), Math.abs(z - v))
      for (let j = 0; j <= n; j++) {
        let X = Math.round(x + ((u - x) * j) / n),
          Z = Math.round(z + ((v - z) * j) / n)
        rect(X - r, Z - r, X + r, Z + r)
      }
    }
  }
  function court(x, z, w, d, clip = 3) {
    for (let i = -d; i <= d; i++) {
      let a = Math.max(0, clip + i * (i < 0 ? -1 : 1) - d)
      rect(x - w + a, z + i, x + w - a, z + i)
    }
  }
  function pier(x, z, w = 1, d = 1, h = 11) {
    blocks.push({ x: x * U, z: z * U, w: w * 3, d: d * 3, h, base: 0, pier: true })
  }
  function troops(x, z, pack, r = 4) {
    for (let i = 0; i < pack.length; i++) {
      const a = i * 2.4 + x + z
      monsters.push([x + r * Math.cos(a), z + r * Math.sin(a), +pack[i], area])
    }
  }
  // The beach forks around the ruined customs house and frames the orrery.
  court(0, 24, 7, 5, 2)
  hall(2, [0, 20], [0, 8])
  pier(-2, 16, 0.83, 0.83, 19)
  pier(2, 16, 0.83, 0.83, 19)
  hall(1, [-4, 25], [-8, 25], [-9, 21], [-9, 16], [-5, 12], [0, 12])
  hall(1, [-8, 26], [-15, 26])
  court(-15, 27, 2, 2, 1)
  hall(1, [6, 21], [10, 21], [15, 16])
  // Open the two freight aisles and a cross-cut behind the processional stair.
  for (const s of [-1, 1]) hall(1, [5 * s, 22], [5 * s, 8])
  hall(1, [-5, 18], [5, 18])
  troops(0, 19, '0001', 3)
  troops(-8, 18, '012', 2)
  area = 1
  court(0, 0, 11, 10, 4)
  pier(0, 0, 2, 2, 8)
  for (const s of [-1, 1]) {
    pier(7 * s, 5, 1, 1, 10)
    pier(6 * s, -4, 1, 1, 13)
    hall(2, [s * 8, 5], [s * 14, 9])
    hall(1, [s * 7, -5], [s * 14, -5])
  }
  hall(2, [0, -7], [0, -15])
  troops(0, 2, '0012100', 6)
  troops(2, -7, '0201', 4)
  // West branch. Two ways through the lower channel lead to the sluice.
  area = 2
  court(-21, 10, 7, 7, 3)
  hall(1, [-23, 13], [-23, 21], [-36, 21], [-39, 18])
  // The tailrace fans south. A dry maintenance loop reconnects to the archive.
  hall(1, [-23, 21], [-24, 26], [-27, 28])
  court(-30, 25, 5, 4, 2)
  hall(1, [-31, 28], [-34, 30], [-39, 30], [-42, 27], [-42, 21])
  hall(1, [-32, 24], [-39, 24], [-39, 21])
  rect(-35, 26, -32, 26, true)
  hall(2, [-25, 8], [-34, 8], [-38, 13])
  rect(-23, 7, -20, 11, true)
  hall(1, [-17, 5], [-17, -5], [-12, -5])
  pier(-30, 8, 0.7, 1.3, 9)
  troops(-20, 11, '0012021')
  troops(-29, 21, '0113', 3)
  area = 3
  court(-43, 16, 8, 7, 3)
  rect(-45, 12, -42, 14, true)
  hall(2, [-45, 11], [-45, 4])
  hall(1, [-38, 16], [-34, 16], [-34, 11])
  for (const z of [16, 20]) pier(-40, z, 1.4, 1, 7)
  troops(-43, 17, '300210410', 5)
  area = 4
  court(-43, -6, 8, 9, 3)
  hall(2, [-45, 4], [-45, -2])
  hall(1, [-39, -5], [-17, -5])
  hall(1, [-50, -4], [-56, -4])
  court(-55, -4, 2, 3, 1)
  for (const x of [-47, -40]) for (const z of [-8, -2]) pier(x, z, 1.6, 1.6, 17)
  // The key unlocks a higher, longer flanking path above the cistern drain.
  hall(1, [-39, -12], [-28, -12], [-24, -15], [-18, -15], [-14, -12], [-7, -12], [-7, -8])
  court(-22, -14, 4, 3, 2)
  pier(-22, -14, 1.3, 1.6, 18)
  supplies.push([-24, -14, 'armor'], [-15, -13, 'ammo'])
  troops(-43, -6, '1042011', 6)
  troops(-22, -14, '310', 2.5)
  troops(-28, -5, '10023', 3)
  area = 5
  court(19, 10, 6, 7, 2)
  hall(1, [17, 5], [17, -5], [11, -5])
  hall(1, [21, -5], [17, -5], [17, -11], [29, -11])
  court(21, -6, 3, 3, 1)
  hall(2, [20, 14], [25, 19])
  hall(1, [23, 8], [30, 8], [30, 16])
  rect(18, 9, 21, 11, true)
  troops(18, 10, '3100102', 5)
  troops(20, -7, '0411', 2)
  area = 6
  court(26, 22, 7, 6, 2)
  hall(2, [31, 21], [38, 21])
  rect(26, 18, 28, 21, true)
  hall(1, [29, 26], [40, 26], [40, 19])
  troops(25, 23, '11002342', 5)
  area = 7
  court(43, 16, 7, 8, 3)
  hall(2, [45, 12], [45, 3])
  hall(1, [46, 10], [54, 10])
  court(54, 10, 2, 2, 1)
  for (const x of [40, 46]) pier(x, 17, 1.3, 2, 12)
  troops(43, 16, '301231001', 6)
  area = 8
  court(43, -8, 10, 10, 4)
  hall(2, [45, 3], [45, -4])
  hall(1, [36, -11], [29, -11])
  hall(1, [48, -14], [48, -21], [38, -21], [38, -15])
  for (let x of [38, 48]) for (let z of [-14, -8, -2]) pier(x, z, 1.35, 1.35, 21)
  pier(41, -8, 1, 1, 14)
  pier(45, -8, 1, 1, 14)
  troops(43, -4, '02403110', 6)
  // The high eastern route branches off the rear of the bell house.
  hall(1, [38, -21], [31, -21], [31, -16], [18, -16], [13, -13], [7, -13], [7, -8])
  court(25, -16, 4, 2, 2)
  rect(15, -13, 16, -12, true)
  pier(25, -16, 1.3, 1.4, 16)
  supplies.push([23, -17, 'hp'], [16, -15, 'ammo'])
  troops(43, -15, '1413', 5)
  troops(25, -16, '001', 2.5)
  // Pilgrims unlock the nave, then light both beacons in either order.
  area = 9
  court(0, -23, 10, 5, 2)
  hall(2, [0, -19], [0, -15])
  hall(2, [0, -26], [0, -43])
  // The cantors' loft has two long ramps, with gaps between the supports
  // to cut back toward the nave at any point in a charge.
  rect(-9, -35, -3, -28)
  supplies.push([-6, -32, 'ammo'], [-8, -34, 'armor'])
  rect(3, -28, 6, -27, true)
  hall(1, [4, -25], [4, -30])
  rect(3, -31, 6, -29)
  rect(3, -32, 3, -28, true)
  rect(6, -29, 6, -28, true)
  rect(2, -28, 3, -28, true)
  rect(4, -28, 5, -28)
  rect(6, -28, 11, -28, true)
  rect(3, -27, 3, -27, true)
  for (let s of [-1, 1]) {
    hall(1, [8 * s, -23], [15 * s, -23])
    hall(1, [s * 2, -36], [s * 15, -36])
    pier(s * 5, -21, 1, 1, 9)
  }
  troops(0, -22, '0041320110', 6)
  troops(0, -35, '21310', 3)
  area = 10
  court(-20, -28, 7, 7, 2)
  hall(1, [-15, -34], [-15, -36])
  hall(1, [-24, -30], [-24, -39], [-17, -39], [-17, -34])
  // A passage between two burial galleries sits beneath the carved facade.
  for (const s of [-1, 1]) {
    blocks.push({ x: -120 + s * 10.5, z: -171, w: 5.5, d: 12, h: 32, pier: true, crypt: true })
  }
  blocks.push({ x: -120, z: -171, w: 5, d: 12, bottom: 9, h: 32, crypt: true })
  supplies.push([-20, -29, 'ammo'], [-20, -28, 'armor'])
  hall(1, [-25, -24], [-31, -24], [-31, -34], [-25, -34])
  troops(-20, -29, '320204113', 5)
  troops(-29, -30, '1112', 3)
  area = 11
  court(20, -33, 7, 9, 3)
  hall(1, [15, -24], [15, -23])
  hall(1, [17, -36], [14, -36])
  for (const { x, z } of mirrors) pier(x / U, z / U, 1.4, 2.1, 28)
  hall(1, [25, -26], [31, -26], [31, -39], [25, -39])
  troops(21, -34, '31012413001', 6)
  area = 12
  court(0, -52, 13, 9, 5)
  for (let s of [-1, 1]) {
    hall(1, [s * 9, -45], [s * 16, -45], [s * 16, -53], [s * 11, -57])
    pier(s * 5, -49, 1.5, 1.5, 16)
    pier(s * 5, -56, 1.5, 1.5, 16)
    pads.push({ ...mirrorPads[s < 0 ? 0 : 1], y: 0 })
  }
  troops(0, -52, '101421300114', 9)
  monsters.push([0, -55, 5, 12])
  // Both key routes meet their nearest beacon wing behind the same double lock as the nave.
  // Append guards to keep patrol IDs from older checkpoints stable.
  area = 10
  hall(1, [-30, -12], [-30, -19], [-35, -22], [-37, -26])
  hall(1, [-34, -22], [-31, -24])
  court(-39, -26, 5, 6, 3)
  hall(1, [-40, -30], [-37, -34], [-31, -34])
  rect(-40, -28, -38, -25, true)
  supplies.push([-42, -26, 'armor'], [-37, -33, 'hp'])
  troops(-39, -26, '32001411', 4)
  area = 11
  hall(1, [21, -16], [21, -25])
  supplies.push([21, -22, 'ammo'])
  troops(21, -23, '0214', 2)
  area = 2
  troops(-27, 27, '1102', 2)
  troops(-37, 30, '3012', 2)
  supplies.push([-37, 31, 'hp'], [-41, 28, 'ammo'])
  // The head of the fossil faces the turn out of the Ossuary.
  area = 13
  hall(1, [-24, -41], [-24, -47], [-32, -47])
  court(-38, -47, 10, 4, 3)
  hall(1, [-28, -47], [-30, -42], [-41, -42], [-45, -47])
  hall(2, [-46, -47], [-52, -47], [-56, -51], [-56, -56], [-51, -60], [-42, -60])
  hall(1, [-50, -47], [-50, -55], [-44, -55], [-41, -60])
  rect(-52, -53, -50, -51, true)
  hall(1, [-42, -60], [-37, -55], [-33, -55], [-29, -57])
  hall(1, [-39, -58], [-34, -61], [-27, -61], [-26, -57])
  court(-26, -57, 5, 4, 3)
  hall(1, [-22, -55], [-22, -47])
  supplies.push(
    [-33, -42, 'ammo'],
    [-48, -47, 'hp'],
    [-56, -54, 'armor'],
    [-37, -55, 'ammo'],
    [-25, -57, 'hp'],
  )
  blocks.push({ x: -241, z: -282, w: 13, d: 11.7, bottom: 13.6, h: 27, column: true })
  // The eastern procession splits around a crystal tree, then curls back
  // along a second elevated causeway overlooking the gardens.
  area = 14
  hall(1, [33, -39], [39, -39])
  court(46, -39, 8, 7, 4)
  hall(1, [42, -34], [46, -30], [54, -30], [57, -34], [57, -42], [51, -42])
  hall(2, [52, -38], [56, -42], [56, -51], [51, -56], [45, -56])
  court(48, -56, 6, 5, 3)
  rect(46, -58, 49, -55, true)
  hall(1, [44, -56], [40, -52], [33, -52], [29, -56], [25, -56])
  hall(1, [45, -59], [36, -59], [33, -54])
  court(25, -56, 5, 5, 3)
  hall(1, [23, -53], [23, -43])
  supplies.push(
    [40, -39, 'ammo'],
    [47, -30, 'armor'],
    [56, -49, 'hp'],
    [50, -59, 'ammo'],
    [36, -59, 'hp'],
    [26, -56, 'armor'],
  )
  // The galley hangs between the choir and the hoist. Keep one cell of
  // solid masonry between its north berth and the locked foundry.
  area = 15
  court(28, -1, 3, 7, 2)
  hall(1, [24, -6], [27, -6])
  hall(1, [18, 0], [26, 0])
  hall(1, [30, 3], [34, 6], [34, 12], [37, 13])
  hall(1, [34, 6], [38, 6], [38, 2])
  hall(1, [28, 5], [28, 7])
  supplies.push([34, 10, 'hp'], [26, -6, 'ammo'])
  // Open the arcades below the chapel bridges. Keep the dividing wall
  // at z=-3 so the old northern return corridors still have their own route.
  for (const s of [-1, 1]) {
    area = s < 0 ? 2 : 5
    for (let i = 12; i <= 15; i++) rect(i * s, -2, i * s, 0)
  }
  area = 15
  rect(19, -2, 24, -2)
  // Two Tide gates lead around the reservoir. The reef's north-east
  // opening into Moonwell uses the nave's double lock.
  area = 16
  court(-53, -26, 7, 9, 3)
  hall(1, [-50, -12], [-53, -12], [-53, -18])
  hall(1, [-49, -20], [-45, -18], [-37, -18], [-37, -13])
  rect(-42, -19, -36, -19, true)
  hall(1, [-48, -29], [-42, -29])
  hall(1, [-58, -31], [-58, -36], [-54, -39], [-50, -39], [-47, -35], [-47, -32])
  rect(-55, -35, -51, -34, true)
  supplies.push([-53, -39, 'armor'], [-55, -32, 'ammo'], [-43, -18, 'hp'])
  blocks.push({ x: reef.x, z: reef.z, w: 10, d: 9, h: 4, monument: true, pier: true })
  blocks.push({ x: reef.x, z: reef.z - 5, w: 13, d: 3.6, h: 23, bottom: 3.9, monument: true })
  area = 12
  for (const s of [-1, 1]) hall(1, [s * 20, -56], [s * 15, -56], [s * 13, -54])
  // A low freight route wraps around the gear pit. A wall between the
  // return and the ash vault keeps the secret accessible only by its seal.
  area = 17
  court(38, 27, 6, 4, 2)
  hall(1, [42, 27], [49, 27], [54, 23], [54, 18], [52, 17], [52, 21], [48, 21])
  hall(1, [51, 25], [47, 22], [46, 24])
  rect(37, 23, 39, 25)
  rect(50, 16, 51, 21, true)
  rect(50, 15, 54, 16)
  rect(46, 25, 48, 25, true)
  pier(35, 29, 0.65, 0.65, 9)
  pier(41, 29, 0.65, 0.65, 9)
  supplies.push([54, 19, 'hp'], [49, 27, 'ammo'], [34, 30, 'armor'])
  // A low west transept links the Landing to the mill. The upper north
  // choir goes to Tideworks and the south stair curves into the tailrace.
  area = 18
  court(-16, 20, 5, 3, 1)
  rect(-19, 17, -17, 17, true)
  rect(-16, 16, -14, 17)
  rect(-21, 17, -20, 17, true)
  rect(-12, 19, -11, 21)
  rect(-22, 19, -21, 21)
  hall(1, [-20, 23], [-20, 26], [-23, 26])
  rect(-18, 24, -13, 24, true)
  supplies.push([-16, 17, 'ammo'], [-16, 23, 'armor'], [-21, 26, 'hp'])
  const rises = [
    ...[-1, 1].map((s) => [-16, 20 + s * 3.2, 4.8, 3.2 - rain.foot / U, 2.1, 3.2 - rain.lip / U, rain.rise]),
    [47, 27, 3, 1.48, 1, 0.76, 4.6],
    [54, 21, 1.42, 3.8, 0.75, 1, 6],
    ...reefBanks.map(({ x, z, w, d, h }) => [x / U, z / U, 2, 5.9, w / U, d / U, h]),
    [-53, -39, 3, 1.48, 2, 1.14, 6],
    [34, 9, 1.5, 4, 1.25, 2.1, 6.2],
    [-35, -42, 6, 1.45, 3, 0.6, 6],
    [-56, -53, 2.4, 6, 1.6, 3.4, 9],
    [-35, -60, 5, 2, 2, 0.8, 7],
    [-26, -57, 4, 3.8, 1.4, 1.6, 9],
    [46, -43, 7, 2.45, 3, 1, 7.7],
    [46, -35, 7, 2.45, 3, 1, 7.7],
    [56, -47, 2.3, 6, 1.8, 2, 10],
    [39, -59, 6, 1.43, 2.5, 0.9, 9],
    [24, -56, 4.5, 4.2, 2, 1.4, 10],
    [-39, 30, 4.7, 1.52, 1.74, 1.1, 4.8],
    [-24, 26, 2, 3.8, 1.35, 1.24, 4.25],
    [-42, -26, 2.4, 6, 1.31, 2, 8.5],
    [-36, -32, 5, 3.8, 1.6, 1.1, 5.2],
    [21, -23, 1.5, 2.81, 1.14, 1.12, 3.8],
    [0, 16, 2.4, 6, 1.7, 1.4, 5.7],
    [-7, 1, 4, 7, 2, 3, 7],
    [7, 1, 4, 7, 2, 3, 7],
    [-28, -5, 4, 1.5, 1, 1.25, 5.1],
    [15, -11, 3.8, 1.5, 1.6, 1.23, 5.2],
    [-48, -4, 2.8, 6, 1.35, 3.1, 8.5],
    [-40, -4, 2.8, 6, 1.35, 3.1, 8.5],
    [39, 19, 3, 5, 1.5, 2, 6],
    [47, 17, 3, 6, 1.3, 3, 7],
    [36, -7, 3.5, 8, 1.4, 4, 9],
    [50, -7, 3.5, 8, 1.4, 4, 9],
    [0, -30, 2.48, 6, 2.26, 2, 6.6],
    [-6, -31.5, 3.49, 5.5, 1.4, 2, 12],
    [-20, -26, 2.4, 1.65, 1.03, 0.55, 1.86],
    [25, -31, 2.8, 7, 1.53, 3.2, 7.6],
    [15, -32, 2.65, 6, 1.45, 2.4, 5.2],
    [-10, -51, 3.5, 7, 1.6, 3, 9],
    [10, -51, 3.5, 7, 1.6, 3, 9],
    [-21, 15, 4, 2, 2, 0.75, 5],
    [-47, 16, 3, 4, 1, 1.5, 7],
    [-44, -10, 5, 5, 2, 2, 10],
    [25, 24, 5, 3, 2, 1, 6],
    [43, -16, 6, 4, 3, 1.5, 10],
    [-25, -34, 3, 4, 1, 1.5, 6],
    [23, -40, 4, 3, 1.5, 1, 7],
    [0, -52, 4, 4, 2, 2, 5],
    [-23, -14, 9, 3.8, 4, 2.1, 10.8],
    [-12, -12, 6, 3, 2.5, 1.7, 7.8],
    [31, -19, 2.6, 4.4, 1.6, 1.4, 6],
    [24, -16, 8, 2.3, 3.3, 1.52, 12.6],
    [13, -13, 6, 3.4, 2.7, 1.8, 9.3],
  ]
  for (const [x, z, w, d, a, b, h] of rises)
    terrain.push(makeTerrace([x * U, z * U, w * U, d * U, a * U, b * U, h]))
  // Shafts standing in navigable space are cover. The same coordinates drive the masonry.
  function column(x, z, w, h = 24) {
    if (!tiles.has(index(x, z))) return
    const b = { x, z, w, d: w, h, column: true }
    blocks.push(b)
  }
  for (const x of [-32, -34, -36, -38, -40, -42, -44, -46])
    for (const s of [-1, 1]) column(x * 6, -282 + s * 14, 1.52, 10)
  column(276, -234, 9.5, 26)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      column(336 + s * 14.8, -261 - i * 9, 1.21, 21)
      column(-336 + s * 14.77, -296 - i * 8, 0.89, 18)
    }
    column(-150 + 14 * s, -289, 0.56, 12)
    column(210, -234 + 14 * s, 0.56, 12)
    column(-132 + 14 * s, -314, 0.56, 12)
    column(138 + 14 * s, -291, 0.56, 12)
  }
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      column(30 * s + q * 5.92, 134, 0.86, 28)
      for (const z of [56, 78, 101, 121]) column(30 * s + q * 5.62, z, 0.74, z === 121 ? 14 : 27)
    }
    for (let i = 0; i < 6; i++) column(s * (26.5 + i * 11), -74, 2.1, 32)
    for (let x of [23, 33, 53]) column(x * s, -63, 3.98, 32)
    for (const z of lamps) column(s * 9.4, z, 0.94, 3.54)
    for (const z of [-114, -158]) column(s * 30, z, 2.25, 13)
    for (const x of [-79, 79, -199, 174, -67, 67])
      column(x, (Math.abs(x) === 79 ? 51 : x === -199 ? -30 : x === 174 ? -66 : -138) + s * 14, 0.56, 12)
    for (const z of [-69, 36, 24, -239, -359])
      column((z === 36 ? -270 : z === 24 ? 270 : 0) + s * 14, z, 0.56, 12)
    for (const z of [58, 82, 117, 163]) column(s * (z === 163 ? 36 : z === 58 ? 22 : 14), z, 2.25)
    for (const z of [-78, -100, -232, -253, -355]) column(s * 14, z, 2.7)
    for (const z of [-73, -48, -23, 2]) {
      column(-260 + s * 35, z, 3.8, 31)
      column(-260 + s * 12, z, 1.05)
    }
    for (const z of [-86, -48, -10]) column(258 + s * 31, z, 1.08)
    for (const z of [-13, -44, -75]) column(258 + s * 44, z, 3.8, 35)
    for (const w of [9, 27]) column(s * w, -337, 1.1, 14)
  }
  for (const [x, z] of loftPiers) column(x, z, 2.4, 33)
  for (const s of [-1, 1]) for (const dx of [-20, 0, 20]) column(rain.x + dx, rain.z + s * 13.9, 1.16, 22)
  for (const s of [-1, 1]) for (const z of [-192.5, -166, -146, -126]) column(reef.x + s * 18, z, 1.72, 31)
  for (const z of [-104, -64]) for (let i = 0; i < 7; i++) column(-165 + i * 11, z, 1.08, 17)
  for (const z of [-80.65, -111.35]) for (let i = 0; i < 5; i++) column(120 + i * 15, z, 1.24, 27)
  for (const t of tiles.values()) {
    if (t.area === 9 && t.x <= -3 && t.x >= -9 && t.z <= -28 && t.z >= -35) t.landmark = 'Cantors’ Loft'
    if (t.area === 2 && t.z >= 22 && t.x <= -23) t.landmark = t.x < -33 ? 'Tailrace' : 'Wheelhouse'
    if (t.area === 10 && t.x <= -30 && t.z >= -34) t.landmark = 'Moonwell'
    if (t.area === 11 && t.x === 21 && t.z >= -23) t.landmark = 'Glass Stair'
    if (t.area === 4 && t.z <= -10 && t.x >= -33) t.landmark = 'Aqueduct'
    if (t.area === 8 && t.z <= -12 && t.x <= 34) t.landmark = 'Viaduct'
  }
  // Coalesce boundary cells into continuous solid masonry.
  const border = new Set()
  for (const { x, z } of tiles.values())
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (!tiles.has(loc(x + i, z + j))) border.add(loc(x + i, z + j))
      }
  let masonrySeed = 655
  const roll = () => (masonrySeed = (Math.imul(masonrySeed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const i of border) {
    const z = Math.round(i / 256),
      x = i - z * 256
    let a = 1,
      b = 1
    while (border.has(i + a)) a++
    while (border.has(i + 256 * b)) b++
    const dx = a >= b ? 1 : 0,
      dz = 1 - dx,
      n = Math.max(a, b)
    for (let j = 0; j < n; j++) border.delete(i + j * (dx + dz * 256))
    const X = (x + (dx * (n - 1)) / 2) * U,
      Z = (z + (dz * (n - 1)) / 2) * U
    const inside = X < -195 || X > 186 || Z < -104
    let h = (inside ? 14 : 3.1) + roll() * (inside ? 12 : 5)
    for (let j = 0; j < n; j++) {
      const u = (x + j * dx) * U,
        v = (z + j * dz) * U
      for (const s of [-1, 1]) h = Math.max(h, 3.8 + elevation(terrain, u + s * dz * 3, v + s * dx * 3))
    }
    const crown = roll() < 0.34 ? { rise: 5 + roll() * 22, detail: roll() > 0.42 } : null
    if (crown) {
      const offset = 3 * n * (1 / Math.ceil((3 * n) / 5) - 1)
      crown.x = X + offset * dx
      crown.z = Z + offset * dz
      blocks.push({
        x: crown.x,
        z: crown.z,
        h: h + crown.rise,
        w: 2.37,
        d: 2.37,
        crownPost: true,
        wall: true,
      })
    }
    blocks.push({
      x: X,
      z: Z,
      w: 3 * (dx ? n : 1),
      d: 3 * (dz ? n : 1),
      h: h + 0.34,
      crown,
      inside,
      wall: true,
    })
  }
  // Straighten the south parapet after masonry generation to keep the
  // other districts' seeded towers stable. Remove the two jutting teeth
  // from collision, rendering and the routing grid together.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b.wall && b.z >= -69 && b.z <= -66 && b.x >= -153 && b.x <= -99) blocks.splice(i, 1)
  }
  for (let x = -27; x <= -16; x++)
    for (let z = -12; z <= -11; z++) {
      const key = loc(x, z)
      if (!tiles.has(key)) tiles.set(key, { x, z, area: 4, landmark: 'Aqueduct' })
    }
  blocks.push({ x: -105, z: -60, w: 6, d: 3, h: 10.8, wall: true, inside: false })
  // Use one solid plinth so the well's blocking volume matches its base.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b.wall && Math.abs(b.x + 234) + b.w <= 9 && Math.abs(b.z + 159) + b.d <= 12) blocks.splice(i, 1)
  }
  blocks.push({ x: -234, z: -159, w: 9, d: 12, h: 8, monument: true })
  // Replace the three masonry islands with authored silhouettes. Keep the L-shaped
  // archive open on its north side so its sheltered alcove remains accessible.
  for (const b of blocks) {
    if (!b.wall) continue
    for (const [x, z, w, d, height] of [
      [-261, 78, 12, 9, 23],
      [117, 60, 12, 9, 13],
      [162, 117, 9, 12, 24],
    ]) {
      if (Math.abs(b.x - x) + b.w <= w && Math.abs(b.z - z) + b.d <= d) {
        b.monument = true
        b.h = height
      }
    }
  }
  // Cut after masonry generation to preserve the seeded skyline.
  const fracture = { x: -66, z: -186, w: 0.54, d: 9, h: 14, monument: true, fracture: true }
  for (const x of [-60, -72]) {
    const b = blocks.find((b) => b.wall && b.x === x && Math.abs(b.z - fracture.z) < b.d)
    const top = b.z - b.d,
      end = b.z + b.d
    blocks.push({ ...b, crown: null, z: (end - 177) / 2, d: (end + 177) / 2 })
    b.z = (top - 195) / 2
    b.d = (-195 - top) / 2
  }
  for (const z of [-198, -174]) blocks.push({ x: -66, z, w: 3, d: 3, h: 23, wall: true, inside: true })
  for (let x = -12; x <= -10; x++)
    for (let z = -32; z <= -30; z++) tiles.set(loc(x, z), { x, z, area: 10, landmark: 'Horn Pass' })
  blocks.push(fracture, { x: -66, z: -186, w: 9, d: 9, bottom: 14, h: 24, monument: true })
  const doors = gates.map(([x, z, axis, width, mask, name]) => ({
    name,
    x: x * U,
    z: z * U,
    doubleDeck: name === 'Viaduct',
    w: name === 'Viaduct' ? 1.55 : axis ? 0.66 : width * 3,
    d: axis ? width * 3 : 0.66,
    h: gateHeight,
    axis,
    mask,
  }))
  blocks.push(...doors)
  for (const { x, z } of tiles.values()) {
    if ((x * 23 + z * 47) % 51 === 0)
      supplies.push([x, z, ['armor', 'ammo', 'hp', 'ammo'][Math.abs(x + z) % 4]])
  }
  const spans = [
    { x: -264, z: -18, w: 13.8, d: 3, bottom: 9.11, h: 9.84 },
    { x: 258, z: -32, w: 33, d: 3.5, bottom: 9.66, h: 10.4, foundry: true },
  ]
  for (const b of spans)
    for (const s of [-1, 1]) {
      const x = b.x + s * (b.w + 5.8),
        z = b.z
      pads.push({ x, z, launch: true })
    }
  for (let p of pads) p.y = elevation(terrain, p.x, p.z)
  const { h, z, x, half, from, to } = skywalk
  const lifts = []
  for (const s of [-1, 1]) {
    spans.push({ x: s * x, z: (from + to) / 2, w: half, d: (to - from) / 2, h, bottom: h - 1, walk: true })
    lifts.push({ x: s * x, z: to + 8, w: half, d: 8 })
    for (const [row, type] of [
      [15, 0],
      [12, 1],
    ])
      monsters.push([s * 5, row, type, 0, null, spans.at(-1)])
  }
  spans.push({ x: -216, z: 144, w: 24, d: 5, h: 14.5, bottom: 13.6, tailrace: true })
  spans.push({ x: -230, z: 124, w: 4, d: 15, h: 14.5, bottom: 13.6, tailrace: true })
  spans.push({ x: 0, z, w: x - half, d: half, h, bottom: h - 1, walk: true })
  // Upgrade one Oracle per gallery in place, keeping saved patrol numbers stable.
  for (const [i, area] of [4, 8].entries()) {
    const guard = monsters.find((a) => a[3] === area && a[2] === 4 && !a[6])
    if (guard) guard[4] = spans[i]
  }
  // Lantern Keepers enter behind the front rank. Append to preserve saved patrol IDs.
  for (const [x, z, zone] of [
    [-48, -9, 4],
    [42, -13, 8],
    [-22, -32, 10],
    [26, -38, 11],
    [-1, -34, 9],
  ])
    monsters.push([x, z, 4, zone, null, null, true])
  area = 13
  troops(-32, -47, '31021', 3)
  troops(-44, -47, '014101', 3)
  troops(-55, -52, '3210', 3)
  troops(-43, -58, '0211', 3)
  troops(-26, -56, '310241', 3)
  area = 14
  troops(43, -39, '21104', 4)
  troops(51, -37, '31011', 3)
  troops(56, -48, '102', 2)
  troops(47, -58, '01201', 4)
  troops(36, -53, '113', 2)
  troops(25, -56, '41023', 3)
  area = 15
  const ship = { x: 168, z: -3, w: 6.8, d: 23, h: 7.6, bottom: 4.85, ship: true }
  spans.push(ship)
  for (const s of [-1, 1]) {
    blocks.push({ x: ship.x, z: ship.z + s * 9, w: 0.44, d: 0.44, h: 36, bottom: ship.h, monument: true })
    for (const a of [-1, 1])
      blocks.push({
        x: ship.x + 17 * a,
        z: ship.z + 20 * s,
        w: 1.24,
        d: 1.24,
        h: 34,
        column: true,
        monument: true,
      })
  }
  for (const s of [-1, 1]) pads.push({ x: 168 + s * 12, z: -3 + s * 6, y: 0, launch: true })
  troops(28, -5, '0211', 2)
  troops(29, 3, '302', 2)
  troops(34, 8, '1201', 2)
  monsters.push([28, -3, 4, 15, null, ship])
  // The missing seven metres between the Sunwalk and the two chancels
  // keep the original drop into court open. A running jump crosses it.
  for (const s of [-1, 1]) {
    spans.push({ x: s * 30, z: 8, w: 5, d: 29, h, bottom: h - 1, walk: true, chancel: true })
    blocks.push({ x: s * 30, z: -26, w: 10, d: 4.15, h: 36, bottom: h - 1, monument: true })
    pads.push({ x: s * 42, z: 6, y: elevation(terrain, s * 42, 6), launch: true, chancel: true })
    const end = s < 0 ? 107 : 151
    const bridge = {
      x: (s * (end + 35)) / 2,
      z: -6,
      w: (end - 35) / 2,
      d: 5,
      h,
      bottom: h - 1,
      walk: true,
      wing: true,
    }
    spans.push(bridge)
    for (const [i, u] of (s < 0 ? [53, 77] : [53, 77, 111, 135]).entries()) {
      const flank = i % 2 ? 1 : -1
      blocks.push({
        x: s * u,
        z: -6 + flank * 3.35,
        w: 0.78,
        d: 1.55,
        bottom: h,
        h: h + 3.26,
        monument: true,
        screen: flank,
      })
    }
    if (s < 0)
      spans.push({ x: -102, z: 20, w: 5, d: 21, h, bottom: h - 1, walk: true, wing: true, turn: true })
    // The archers hover off the sides of the deck to expose themselves
    // to both routes. Spawn IDs are appended to preserve older checkpoints.
    monsters.push([s * 15, -1, 4, s < 0 ? 2 : 5, { ...bridge, x: s * 90, w: 13 }])
    monsters.push([s * 11, -1, s < 0 ? 0 : 1, s < 0 ? 2 : 5, null, bridge])
  }
  // Select existing Wisp patrols by their authored position, keeping save IDs intact.
  for (const [zone, x, z] of [
    [2, -17, 8],
    [4, -23, -16],
    [8, 26, -14],
    [9, -4, -27],
    [10, -37, -22],
    [13, -41, -49],
    [14, 40, -37],
    [15, 26, -4],
  ]) {
    const distance = (a) => Math.hypot(a[0] - x, a[1] - z)
    const patrol = monsters
      .filter((a) => a[3] === zone && a[2] === 1 && !a[5])
      .sort((a, b) => distance(a) - distance(b))[0]
    patrol[7] = true
  }
  // Shrikes nest under the crossings. Both a run along the floor and a
  // crossing overhead can wake them without pulling a whole district.
  for (const [x, z, zone] of [
    [-11, -1, 1],
    [19, -1, 15],
    [-38, 24, 2],
    [5, 11, 0],
  ])
    monsters.push([x, z, 1, zone, null, null, false, false, true])
  area = 16
  troops(-53, -20, '00211', 4)
  troops(-58, -26, '304', 3)
  troops(-48, -26, '211', 3)
  troops(-53, -32, '1032', 3)
  troops(-52, -39, '014', 2)
  troops(-43, -18, '210', 2)
  // Upgrade one existing ground patrol in each open district. Preserve
  // encounter identities so older checkpoints still count cleared patrols.
  for (const zone of [2, 3, 7, 13, 14, 15, 16]) {
    const guard = monsters.find((a) => a[3] === zone && a[2] === 2 && !a[5])
    guard[9] = true
  }
  spans.push({ x: reef.x, z: siren.z, w: 34, d: 3, h: reef.h, bottom: 9.55, choir: true })
  for (const s of [-1, 1]) {
    spans.push({
      x: crown.x + s * 31.5,
      z: crown.z,
      w: 16.5,
      d: 4,
      h: crown.h,
      bottom: crown.h - 0.86,
      crown: true,
    })
    const x = crown.x + s * 54
    pads.push({ x, z: crown.z, launch: true, crown: true, y: elevation(terrain, x, crown.z) })
  }
  spans.push({ ...crown, w: 15, d: 15, bottom: crown.h - 0.86, crown: true, rotor: true })
  spans.push({
    x: crown.x,
    z: 130,
    w: 4,
    d: 11,
    h: crown.h,
    bottom: crown.h - 0.86,
    crown: true,
    balcony: true,
  })
  area = 17
  troops(38, 28, '3012', 3)
  troops(48, 26, '110', 2)
  troops(54, 22, '2301', 2)
  monsters.push([39, 30, 1, 17, null, null, false, false, true])
  area = 18
  troops(-13, 20, '001', 2)
  troops(-17, 20, '3201', 3)
  troops(-20, 25, '024', 2)
  monsters.push([-16, 17, 2, 18, null, null, false, false, false, true])
  // The wheel gallery turns around three faces of the stacks.
  for (const [x, z, w, d] of [
    [-230, 103.5, 4, 5.5],
    [-256, 94, 30, 4],
    [-282, 77, 4, 13],
    [-273, 60, 13, 4],
  ]) {
    spans.push({ x, z, w, d, h: 14.5, bottom: 13.6, tailrace: true, archive: true })
  }
  for (const [x, z, w, d] of [
    [-213, 94, 13, 4],
    [-204, 71, 4, 19],
    [-179, 48, 29, 4],
  ])
    spans.push({ x, z, w, d, h: tideway.target.y, bottom: 13.6, tailrace: true, tideway: true })
  pads.push({ x: -299, z: 78, y: elevation(terrain, -299, 78), launch: true, archive: true })
  for (let i = 0; i < 3; i++)
    spans.push({ x: -298, z: 90 + 15 * i, w: 6, d: 5, h: 14.5, bottom: 13.6, tailrace: true, lunar: 1 << i })
  pads.push({ x: -281, z: 120, y: elevation(terrain, -281, 120), launch: true, lunar: true })
  spans.push({
    x: -260,
    z: 105,
    w: 26,
    d: 4,
    h: 14.5,
    bottom: 13.6,
    tailrace: true,
    archive: true,
    lunarium: true,
  })
  // Give existing sentries the ring attack without shifting campaign save IDs.
  for (const [area, x, z] of [
    [9, -3, -36],
    [8, 44, -10],
    [11, 21, -40],
    [13, -46, -46],
    [14, 39, -61],
    [16, -46, -26],
  ]) {
    const distance = (a) => Math.hypot(a[0] - x, a[1] - z)
    const guard = monsters
      .filter((a) => a[3] === area && a[2] === 1 && !a.slice(4).some(Boolean))
      .sort((a, b) => distance(a) - distance(b))[0]
    guard[10] = true
    if (area === 9) {
      guard[0] = 0
      guard[1] = skyrail.z / U
      guard[5] = skyrail
    }
  }
  spans.push({ ...skyrail })
  for (const s of [-1, 1]) {
    const slab = { h: 14.5, bottom: 13.6, corona: true }
    spans.push({ ...slab, x: s * 44, z: -324, w: 5, d: 17 })
    spans.push({ ...slab, x: s * 26.25, z: -346, w: 22.75, d: 5, back: true })
    spans.push({ ...slab, x: s * 75.5, z: -340, w: 20.5, d: 5, back: true, pass: true })
  }
  for (const [x, z] of [
    [-78, skyrail.z],
    [78, skyrail.z],
    [6, -198],
  ]) {
    pads.push({ x, z, launch: true, skyrail: true, y: elevation(terrain, x, z) })
  }
  for (const x of [237, 279])
    spans.push({ x, z: -53, w: 3.75, d: 17.5, h: 10.4, bottom: 9.66, foundry: true, belfry: true })
  spans.push({ x: 258, z: -74, w: 24.75, d: 3.5, h: 10.4, bottom: 9.66, foundry: true, belfry: true })
  for (const [south, north] of [
    [12, -9],
    [-15, -28.5],
  ]) {
    spans.push({
      x: 279,
      z: (south + north) / 2,
      w: 3.75,
      d: (south - north) / 2,
      h: 10.4,
      bottom: 9.66,
      foundry: true,
      belfry: true,
      loft: true,
    })
  }
  // Keep the original patrol IDs so old checkpoints still match. Fill the
  // open approaches with fast flankers while leaving specialty guards unique.
  for (const [i, [x, z, type, area, perch, deck]] of monsters.slice().entries()) {
    if (perch || deck || type === 5 || area === 12) continue
    const count = [1, 4, 8, 9, 13, 14, 15].includes(area) ? 3 : 1
    for (let n = 0; n < count; n++) {
      const a = i * 2.4 + n * 2.094
      monsters.push([x + Math.cos(a) * 2.1, z + Math.sin(a) * 2.1, [0, 1, 0, 2, 0, 1][(i + n) % 6], area])
      if (monsters.at(-1)[2] === 0 && i % 5 === 1) monsters.at(-1)[11] = true
    }
  }
  // Give one crypt Ram a clear run at the seal without moving its pack or changing save IDs.
  const sentry = monsters.find((a) => a[2] === 3 && a[3] === 10)
  sentry[0] = -16
  sentry[1] = -31
  // Keep the ground partition intact. Only the space above the crossing
  // has an open parapet, with solid flanks at either side.
  const sill = blocks.find((b) => b.wall && b.x === -114 && b.z === 102)
  for (const s of [-1, 1]) {
    const edge = stormwalk.x + s * stormwalk.w,
      end = sill.x + s * sill.w
    blocks.push({ ...sill, x: (edge + end) / 2, w: Math.abs(edge - end) / 2, h: 21 })
  }
  Object.assign(sill, { wall: false, x: stormwalk.x, w: stormwalk.w, h: stormwalk.bottom, monument: true })
  spans.push({ ...stormwalk })
  for (const side of [0, -1, 1])
    spans.push({
      flywheel: true,
      side,
      x: 150 + 19 * side,
      z: -96,
      w: side ? 6.4 : 5.6,
      d: 4.5,
      h: 19.5,
      bottom: 18.65,
    })
  // Open the south cut after generating the old masonry. Keep the seeded
  // buttresses and sightlines of every unrelated district unchanged.
  area = 19
  rect(8, 25, 18, 27)
  court(14, 29, 5, 4, 2)
  rect(19, 26, 19, 28)
  // Open the passage underneath the harp bridge with exits to the court,
  // the eastern nave and the lower approach to the Landing.
  area = 20
  for (let z = 10; z <= 18; z++)
    for (let x = 7; x <= 12; x++) {
      if ((z < 12 && (x < 8 || x > 10)) || (z > 16 && (x < 8 || x > 11)) || tiles.has(loc(x, z))) continue
      tile(x, z)
    }
  area = 19
  const cut = (key) => tiles.get(key)?.area >= 19
  const rim = new Set()
  for (const [key, t] of tiles)
    if (cut(key)) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const n = key + i + j * 256
          if (!tiles.has(n)) rim.add(n)
        }
    }
  for (const b of blocks.slice()) {
    if (!b.wall) continue
    if (b.crownPost) {
      if (cut(index(b.x, b.z))) blocks.splice(blocks.indexOf(b), 1)
      continue
    }
    const cells = []
    for (let x = b.x - b.w + 3; x < b.x + b.w; x += 6)
      for (let z = b.z - b.d + 3; z < b.z + b.d; z += 6) {
        rim.delete(index(x, z))
        cells.push({ x, z })
      }
    if (!cells.some((c) => cut(index(c.x, c.z)))) continue
    blocks.splice(blocks.indexOf(b), 1)
    for (const c of cells)
      if (!tiles.has(index(c.x, c.z))) blocks.push({ ...c, w: 3, d: 3, wall: true, h: b.h })
  }
  for (const key of rim) {
    const z = Math.round(key / 256)
    blocks.push({ x: (key - z * 256) * 6, z: z * 6, w: 3, d: 3, wall: true, h: z === 34 ? 21 : 10 })
  }
  blocks.push({ x: 84, z: 168, w: 6, d: 6, h: 31, pier: true, monument: true })
  terrain.push(makeTerrace([84, 192, 29, 10, 10, 5, 7]))
  supplies.push([14, 32, 'armor'], [16, 31, 'ammo'])
  troops(13, 28, '00120', 3)
  troops(16, 30, '41302', 2.4)
  monsters.push([12, 32, 0, 19, null, null, false, false, false, false, false, true])
  area = 20
  const harp = { x: 76, z: 90, w: 41, d: 5, h: skywalk.h, bottom: skywalk.h - 1, walk: true, harp: true }
  spans.push(harp)
  for (const [a, b] of [
    [95, 120],
    [126, 165],
  ])
    spans.push({
      x: firebird.target.x,
      z: (a + b) / 2,
      w: 5,
      d: (b - a) / 2,
      h: skywalk.h,
      bottom: skywalk.h - 1,
      walk: true,
      firebird: true,
    })
  pads.push({ x: 130, z: 90, y: 0, launch: true, harp: true })
  for (const x of [48, 72]) blocks.push({ x, z: 90, w: 3.1, d: 3.1, h: 14.2, pier: true, monument: true })
  supplies.push([10, 14, 'ammo'], [9, 17, 'hp'])
  troops(10, 13, '0201', 2)
  troops(10, 16, '3012', 2)
  monsters.push([14, 15, 0, 20, null, harp], [16, 15, 1, 20, null, harp])
  skyglass(pads, spans, (x, z) => elevation(terrain, x, z))
  spans.push({ ...rosewalk })
  const highChannel = spans.find((b) => b.tideway && b.z === 48)
  const turn = spans.find((b) => b.tideway && b.x === -204)
  monsters.push(
    [-32, 8, 1, 2, null, highChannel, false, false, false, false, true],
    [-34, 11, 0, 2, null, turn, false, false, false, false, false, true],
    [-29, 8, 1, 2, null, highChannel],
  )
  // The high road shares the Viaduct seal and the east Flywheel landing.
  for (const [x, z, w, d] of [
    [182.95, -96, 7.55, 4.5],
    [186, -111, 4.5, 10.5],
    [207.75, -126, 26.25, 4.5],
  ])
    spans.push({ x, z, w, d, h: 19.5, bottom: 18.65, flywheel: true, emberline: true })
  monsters.push(
    [31, -18, 0, 8, null, spans.at(-2), false, false, false, false, false, true],
    [35, -21, 4, 8, { ...spans.at(-1), x: 210, w: 3 }],
  )
  // Cut the arcade after patrol placement to keep existing checkpoint IDs stable.
  const roseGate = { x: 270, z: -282, w: 9, d: 0.6, h: 12, monument: true }
  for (const [x, z] of [
    [270, -282],
    [288, -300],
  ]) {
    const b = blocks.find((b) => b.wall && b.z === z && Math.abs(x - b.x) + 9 <= b.w)
    const left = b.x - b.w,
      right = b.x + b.w
    blocks.push({ ...b, x: (x + 9 + right) / 2, w: (right - x - 9) / 2, crown: null })
    b.x = (left + x - 9) / 2
    b.w = (x - 9 - left) / 2
    blocks.push({ x, z, w: 9, d: 3, bottom: 12, h: b.h, monument: true })
  }
  blocks.push(roseGate, { x: 279, z: -291, w: 24, d: 6, bottom: 14, h: 15.23, monument: true })
  for (const x of [252, 306]) blocks.push({ x, z: -291, w: 3, d: 6, h: 15.23, wall: true, inside: true })
  for (const [z, start, end] of [
    [-47, 44, 46],
    [-48, 43, 50],
    [-49, 43, 50],
    [-50, 47, 49],
  ])
    for (let x = start; x <= end; x++) tiles.set(loc(x, z), { x, z, area: 14, landmark: 'Rosecrypt' })
  // The divided galleries share a stair. Keep the low landing flat where
  // the south-east corner opens into the broader lane.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b.wall && b.x >= 228 && b.x <= 234 && b.z >= -342 && b.z <= -324) blocks.splice(i, 1)
  }
  for (let x = 38; x <= 39; x++)
    for (let z = -57; z <= -54; z++) tiles.set(loc(x, z), { x, z, area: 14, landmark: 'Iris Stair' })
  const spur = blocks.find((b) => b.wall && b.x === 258 && b.z === -309)
  spur.d = 3
  spur.z = -306
  tiles.set(loc(43, -52), { x: 43, z: -52, area: 14 })
  const stair = makeTerrace([231, -350, 6.6, 23, 5.98, 1.42, 8.995])
  stair.southOnly = true
  terrain.push(stair)
  // Marrow Bridge cuts through the three contiguous parapets. Keep their
  // ground footprints for navigation and preserve the wings on either side.
  const bridge = { x: -167.5, z: -252, w: 18.5, d: 3, bottom: 6.24, h: marrow.target.y, marrow: true }
  for (const x of [-168, -162, -156]) {
    const b = blocks.find((b) => b.wall && b.x === x && Math.abs(b.z + 252) < b.d)
    const l = b.z - b.d,
      r = b.z + b.d
    for (const [a, end] of [
      [l, -255],
      [-249, r],
    ])
      if (end > a)
        blocks.push({
          ...b,
          z: (a + end) / 2,
          d: (end - a) / 2,
          crown: b.crown && b.crown.z >= a && b.crown.z <= end ? b.crown : null,
        })
    Object.assign(b, { z: -252, d: 3, h: bridge.bottom, wall: false, crown: null })
  }
  spans.push(bridge)
  // Open the flood channel after patrol placement, so existing saves keep
  // their monster IDs. Cap the two unmodelled voids behind the old walls.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (!b.wall || b.z < -318 || b.z > -300) continue
    if ((b.x === -306 && b.z === -306) || (b.x === -309 && b.z === -318)) {
      b.x -= 3
      b.w -= 3
    } else if (b.x === -270 && b.z === -318) {
      b.x += 3
      b.w -= 3
      b.crown.x = -282
    } else if (b.crownPost && b.x === -286.8) {
      b.x = -282
    } else if (b.x === -288 || b.x === -300) blocks.splice(i, 1)
  }
  for (const x of [-282, -306]) blocks.push({ x, z: -312, w: 3, d: 3, h: 18, wall: true, inside: true })
  for (let x = -50; x <= -48; x++)
    for (let z = -53; z <= -50; z++) tiles.set(loc(x, z), { x, z, area: 13, landmark: 'Floodgate' })
  supplies.push([-49, -52, 'ammo'])
  for (const piece of Object.values(wreck)) blocks.push({ ...piece, column: true, monument: true })
  // The outside run meets the high road at full speed. Recess the tower
  // into its north wall so the first few metres of the incline stay clear.
  const tower = blocks.find((b) => b.wall && b.x === -231 && b.z === -366)
  const back = blocks.find((b) => b.wall && b.x === -225 && b.z === -372)
  const post = blocks.find((b) => b.crownPost && b.x === -234 && b.z === -366)
  tower.z = tower.crown.z = post.z = -372
  back.x = -219
  back.w = 6
  for (const x of [-39, -38]) tiles.set(loc(x, -61), { x, z: -61, area: 13, landmark: 'Shipwreck' })
  // Mine the northern flank and bombard the direct jump from the far bank.
  // Promote two existing patrols so their checkpoint identities survive.
  const gunner = monsters.find(
    ([x, z, t, a]) => a === 13 && t === 2 && Math.abs(x + 42) < 1 && Math.abs(z + 56) < 1,
  )
  gunner[0] = -38
  gunner[1] = -57
  gunner[9] = true
  const miner = monsters.find(([x, z, t, a]) => a === 13 && t === 1 && Math.abs(x + 41) < 1 && z < -60)
  miner[7] = true
  for (let x = -44; x <= -40; x++)
    for (let z = -62; z <= -57; z++) {
      const tile = tiles.get(loc(x, z))
      if (tile) tile.landmark = 'Shipwreck'
    }
  // Stepped banks preserve both original runs and their cover. The dive
  // sinks the breakwater into the channel, opening a line to the beacon.
  const breakwater = []
  for (const [x, z] of [
    [-207, -342],
    [-207, -348],
    [-195, -348],
  ]) {
    const b = blocks.find((b) => b.wall && b.x === x && b.z === z)
    Object.assign(b, { wall: false, monument: true, breakwater: true, height: b.h })
    breakwater.push(b)
    for (let u = x - b.w + 3; u < x + b.w; u += U)
      tiles.set(index(u, z), { x: u / U, z: z / U, area: 13, landmark: 'Breakwater' })
  }
  // Append sentries to preserve the patrol IDs in existing checkpoints.
  for (const n of nests)
    monsters.push([n.x / U, n.z / U, 2, n.area, null, null, false, false, false, false, false, false, n])
  // Keep the buttress and its crown. Two 18 m mouths flank a solid
  // divider so the northern approach breaks sight from the flooded lane.
  const hallPost = blocks.find((b) => b.wall && b.x === -183 && b.z === -378)
  Object.assign(hallPost, { x: -216, w: 3 })
  for (const [x, z, w, d, h, monument] of [
    [-183, -378, 12, 3, 22],
    [-150, -378, 3, 3, 26],
    [-216, -393, 3, 12, 34],
    [-150, -393, 3, 12, 34],
    [-183, -408, 36, 3, 36, true],
  ])
    blocks.push({ x, z, w, d, h, wall: true, inside: true, monument })
  for (let x = -35; x <= -26; x++)
    for (let z = -67; z <= -63; z++) {
      if (z === -63 && x >= -32 && x <= -29) continue
      tiles.set(loc(x, z), { x, z, area: 13, landmark: 'Sounding Hall' })
    }
  terrain.push({ ...makeTerrace([-165, -399, 31, 29, 12, 10, 9]), northWall: -405, eastWall: -153 })
  // Cut the rear Reef passage after tower generation. Its southern
  // landing overlaps the armor terrace and descends to the two-key gate.
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (!b.wall) continue
    if (b.z === -264 && Math.abs(b.x + 318) <= 6) blocks.splice(i, 1)
    if (b.z === -246 && b.x === -312) Object.assign(b, { x: -297, w: 12 })
  }
  for (const [x, z, w, d] of [[-333, -246, 6, 3], [-330, -255, 3, 6], [-306, -255, 3, 6]])
    blocks.push({ x, z, w, d, h: 24, wall: true, inside: true })
  for (let x = -54; x <= -52; x++)
    for (let z = -44; z <= -41; z++)
      tiles.set(loc(x, z), { x, z, area: 16, landmark: 'Whalebone Lock' })
  terrain.push(makeTerrace([-318, -240, 10.1, 15, 9.2, 2.5, 5.94]))
  supplies.push([-34, -66, 'ammo'], [-27, -66, 'hp'])
  for (const [x, z, t] of [
    [-35, -65, 0],
    [-33, -67, 1],
    [-31, -66, 3],
    [-30, -64, 0],
    [-27, -67, 2],
    [-26, -65, 0],
  ])
    monsters.push([x, z, t, 13])
  // Perch off the open edge so the archers can also be fought from below.
  for (const s of [-1, 1])
    monsters.push([s * 10, -55, 4, 12, { x: s * 60, z: -330, w: 6, d: 0.3, h: 14.5, wing: true, pass: true }])
  // The west lift has a high exit over the customs wall. Keep the low
  // masonry and its blocked map cell intact below the deck.
  const customs = blocks.find((b) => b.wall && b.x === -42 && b.z === 117)
  customs.underpass = rainrunner.bottom
  spans.push({ ...rainrunner })
  monsters.push(
    [-11, 20, 0, 18, null, spans.at(-1), false, false, false, false, false, true],
    [-13, 20, 1, 18, null, spans.at(-1)],
  )
  // Wrap the outside wall. Leave the Tideway spring at (-156,72)
  // and the approach to the northern Kickback launch unobstructed.
  for (const [x, z, w, d] of [[-145.5, 59, 4.5, 15], [-135, 78, 15, 4]])
    spans.push({ x, z, w, d, h: tideway.target.y, bottom: 13.6, tailrace: true, tideway: true, gull: true })
  monsters.push(
    [-23, 13, 0, 2, null, spans.at(-1)],
    [-26, 10, 4, 2, { x: -153, z: 60, w: 0.3, d: 5, h: tideway.target.y, wing: true, lanes: spans.slice(-2) }],
  )
  // Keep the existing patrol id for saved kills.
  // Give the Aqueduct Ram a clear run before the east slope.
  monsters[45] = [-19, -12, 3, 4]
  // Teach ground swipes and airborne fire as a pair on the Landing.
  // Reserve the dive and hook ambushes for the Court's far crossings.
  for (const m of monsters) if (m[3] === 0) {
    if (m[2] === 2) m[2] = 0
    m.length = 4
  }
  monsters[16][11] = true
  monsters[247] = [5, 0, 1, 1, null, null, false, false, true]
  monsters[11] = [5, 11, 1, 0]
  monsters[595]=[-303/U,-288/U,2,13]
  monsters[595][13]=true
  // From the armor stair to the floodgate. Keep the two columns at
  // z=-304 and -296 clear of both the lip and the player capsule.
  spans.push({ x:-304.2, z:-300, w:16.2, d:2.64, h:9, bottom:8.28, skiff:true })
  return {
    tiles,
    blocks,
    pads,
    terrain,
    doors,
    monsters,
    supplies,
    spans,
    lifts,
    fracture,
    roseGate,
    breakwater,
  }
}
