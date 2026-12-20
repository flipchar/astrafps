import { basinOutline } from './landing.js'
import { contour } from './contour.js'
import { blueprint, loc, tokens, gates, names, exits } from './atlas.js'
import { writeFileSync } from 'node:fs'
const { tiles, blocks, monsters, terrain, spans, lifts } = blueprint()
const colors = [
  '72554a',
  'a0713d',
  '357c83',
  '31868d',
  '146886',
  'b56945',
  '883b2a',
  '96402b',
  'ab323b',
  '645182',
  '784998',
  '653c83',
  '996530',
  '347275',
  'a14c7a',
  '317583',
  '277d80',
  'a25730',
  '495faf',
  'a74166',
  'af7437',
]
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="1160" viewBox="-64 -71 128 106" style="background:#0d101a;font:1.15px Arial">'
for (const { x, z, area } of tiles.values())
  svg +=
    '<rect x="' +
    (x - 0.5) +
    '" y="' +
    (z - 0.5) +
    '" width="1.02" height="1.02" fill="#' +
    colors[area] +
    '"/>'
for (const s of [-1, 1])
  svg += '<path d="' + basinOutline(s) + '" fill="#227c89" stroke="#7ee9ff" stroke-width=".08"/>'
for (const b of blocks.filter((b) => !b.wall && !b.bottom))
  svg +=
    '<rect x="' +
    (b.x - b.w) / 6 +
    '" y="' +
    (b.z - b.d) / 6 +
    '" width="' +
    b.w / 3 +
    '" height="' +
    b.d / 3 +
    '" fill="' +
    (b.fracture ? '#ff6436' : b.mask ? '#ffde87' : b.breakwater ? '#ad6941' : '#121523') +
    '"/>'
for (const b of terrain) {
  const [x,z,w,d]=contour(b,0,1/6)
  svg +=
    '<rect x="' +
    x +
    '" y="' +
    z +
    '" width="' +
    w +
    '" height="' +
    d +
    '" stroke="white" fill="#ffffff1f" stroke-width=".08"/>'
}
for (const b of [...spans, ...lifts]) {
  svg +=
    '<rect x="' +
    (b.x - b.w) / 6 +
    '" y="' +
    (b.z - b.d) / 6 +
    '" width="' +
    b.w / 3 +
    '" height="' +
    b.d / 3 +
    '" stroke="#8bf5fe" fill="#61f7ff42" stroke-width=".119"/>'
}
svg +=
  '<path d="M-44 -3.4V-9.1m-.5 .6 .5-.6 .5 .6" fill="none" stroke="#88ffef" stroke-width=".16" stroke-dasharray=".35 .18"/>'
svg += '<path d="M38 19V13A3 3 0 0 1 41 10H45" stroke="#ffae52" stroke-width=".21" fill="none"/><path d="M45 10V5M45 7.5L46.5 1m-.85 .8 .85-.8 .42 1" stroke="#88ffef" stroke-width=".17" fill="none" stroke-dasharray=".35 .15"/>'
svg += '<path d="M-17.5 20h3.5m-.65-.48 .65 .48-.65 .48m-2.2 0-.65-.48 .65-.48" stroke="#ffd679" stroke-width=".15" fill="none"/>'
for (const [x, z, name] of [
  [-12.5,-56.4,'Sun Balcony'],
  [12.5,-56.4,'Sun Balcony'],
  [46.5,.4,'Bell Loft'],
  [38.5,-55.5,'Iris Stair'],
  [46.5,-48.5,'Rosecrypt'],
  [19, 22.3, 'Firebird'],
  [-40.4, -7.2, 'Tidewing'],
  [0, -36.6, 'Starbridge'],
  [0, 18.3, 'Sunwalk'],
  [-36, 30.4, 'Tailrace'],
  [-29, 24, 'Wheelhouse'],
  [-6, -31, 'Loft'],
  [-11.6, -31, 'Horn Pass'],
  [-39, -26, 'Moonwell'],
  [21, -21, 'Glass Stair'],
  [-22, -15, 'Aqueduct'],
  [-30.5, -65, 'Sounding Hall'],
  [25, -17, 'Viaduct'],
  [36, -20.4, 'Emberline'],
  [-5, -3, 'Tide Chapel'],
  [5, -3, 'Ember Chapel'],
  [-17, 3, 'Spillway'],
  [-18.3, 16.9, 'Stormwalk'],
  [-10, 20, 'Rainrunner'],
  [20, -1, 'Rigging'],
  [11, 14, 'Aeolian Hall'],
])
  svg +=
    '<text x="' +
    x +
    '" y="' +
    z +
    '" fill="#fff3c6" font-weight="bold" text-anchor="middle">' +
    name +
    '</text>'
for (const [x, z, n, c] of tokens)
  svg +=
    '<circle cx="' +
    x +
    '" cy="' +
    z +
    '" r=".88" fill="' +
    c +
    '"/><text x="' +
    x +
    '" y="' +
    (z - 1.6) +
    '" fill="white" text-anchor="middle">' +
    n +
    '</text>'
for (const [j, [x, z]] of [
  exits[0],
  [0, 2],
  [-21, 9],
  [-41, 18],
  [-40.4, -5],
  [19, 12],
  [26, 21],
  [43, 15],
  [43, -8],
  [0, -23],
  [-20, -28],
  [20, -32],
  [0, -51],
  [-39, -47],
  [46, -39],
  [28, 1],
  [-53, -22],
  [42, 30],
  [-16, 20],
  [14, 30],
].entries())
  svg +=
    '<text x="' +
    x +
    '" y="' +
    z +
    '" fill="white" font-weight="bold" text-anchor="middle">' +
    names[j] +
    '</text>'
svg +=
  '<text x="0" y="-63" fill="white" text-anchor="middle">EXIT</text><text x="-61" y="-66" fill="#ffc375" font-size="2.15">III / SUNKEN MERIDIAN</text><text x="59" y="-66" text-anchor="end" fill="white">1 grid unit = 6 m     •     Gold lines indicate gates</text></svg>'
writeFileSync('review/atlas.svg', svg)
console.log(tiles.size, blocks.length, monsters.length)
for (const mask of [0, 1, 2, 4, 8, 10, 26, 42, 63, 1023]) {
  const locked = new Set()
  for (const [x, z, a, w, m] of gates)
    if ((mask & m) !== m)
      for (let i = -Math.floor(w / 2); i <= w / 2; i++) locked.add(loc(x + (a ? 0 : i), z + (a ? i : 0)))
  const open = new Set([loc(...exits[0])])
  for (const id of open)
    for (const d of [1, -1, 256, -256]) if (tiles.has(id + d) && !locked.has(id + d)) open.add(id + d)
  console.log(
    mask,
    open.size,
    tokens.map(([x, z], i) => (open.has(loc(x, z)) ? i : '-')).join(''),
    open.has(loc(0, -60)),
  )
}
