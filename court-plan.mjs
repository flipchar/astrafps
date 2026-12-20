import { geometry } from './layouts.js'
import { game } from './sim.js'
import { mains } from './mill.js'
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const mill = process.argv.includes('mill')
const map = geometry(+mill)
const g = game(+mill, map)
const s = map.scale
const wall = map.blocks.find((b) => b.organWall)
const width = mill ? 0 : (Math.abs(wall.x) - wall.w) / s
const north = map.north / s
const outline = mill
  ? 'M-22 24V-24H22V-10H36V10H22V24Z'
  : 'M-22 24V-24H-' + width + 'V-' + north + 'H' + width + 'V-24H22V24Z'
const colors = { hp: '#ff7556', ammo: '#ffce69', armor: '#9ec2ff' }
const rect = (b, fill, stroke) =>
  '<rect x="' +
  (b.x - b.w) / s +
  '" y="' +
  (b.z - b.d) / s +
  '" width="' +
  (2 * b.w) / s +
  '" height="' +
  (2 * b.d) / s +
  '" fill="' +
  fill +
  '" stroke="' +
  stroke +
  '" stroke-width=".15"/>'
const text = (x, y, label, color = '#fff0cc', size = 17) =>
  '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + color + '">' + label + '</text>'
function sheet(x, upper) {
  const ground = upper ? '#161c29' : '#303342'
  let out = '<g transform="translate(' + x + ' 0)">'
  out += text(
    0,
    116,
    mill ? '' : upper ? '02   /   ORGAN LOFT     +5.6 M' : '01   /   COURTYARD     ±0 M',
    upper ? '#ffcd76' : '#70eee3',
  )
  out += mill ? '<g transform="translate(-92 424) scale(12)">' : '<g transform="translate(0 476) scale(9.7)">'
  out += '<path d="' + outline + '" stroke="#8f99a9" stroke-width=".24" fill="' + ground + '"/>'
  if (!upper) {
    out += '<clipPath id="boundary"><path d="' + outline + '"/></clipPath><g clip-path="url(#boundary)">'
    for (const t of map.terrain) {
      out += rect(t, '#474553', '#857062')
      out += rect({ ...t, w: t.a, d: t.b }, '#655041', '#bc855a')
    }
    out += '</g>'
    for (const b of map.blocks) if (!b.organWall && !(b.mill && b.z)) out += rect(b, '#0e111b', '#bb9b83')
    if (mill)
      out +=
        '<path d="M-2.4 -23.6H2.4" stroke="#9dff97" stroke-width=".6"/><path d="M32 8V-6H2L0 -22" stroke="#ff9d45" fill="none" stroke-width=".3"/><path d="M32 8H11L0 1V-22" stroke="#6eeaff" fill="none" stroke-dasharray=".6 .3" stroke-width=".3"/><path d="M32 6L33 9L32 8.6L31 9Z" fill="white"/>'
    else
      out +=
        '<path d="M-2.4 -23.6H2.4" stroke="#9dff97" stroke-width=".6"/><path d="M0 19L1 22L0 21.6L-1 22Z" fill="white"/>'
  }
  for (const a of map.pads)
    out +=
      '<circle cx="' +
      a.x / s +
      '" cy="' +
      a.z / s +
      '" r="1.03" fill="#184350" stroke="#69ffff" stroke-width=".25"/>'
  for (const b of map.spans) out += rect(b, upper ? '#79442b' : 'none', upper ? '#ffb35e' : '#727987')
  if (upper) {
    out += '<path d="M-18 -18H-4V-31.4H4V-18H18" stroke="#ffb971" fill="none" stroke-width=".29"/>'
    out +=
      '<path d="M-4 -18H4 M0 -25.6V-31.4" stroke="#74ffff" stroke-width=".35" stroke-dasharray=".65 .45"/>'
  }
  for (const a of g.loot)
    if (a.pos.y > 5.6 === upper)
      out +=
        '<circle cx="' +
        a.pos.x / s +
        '" cy="' +
        a.pos.z / s +
        '" r=".66" fill="' +
        colors[a.type] +
        '" stroke="#171725" stroke-width=".2"/>'
  if(mill)for(const {x,z} of mains)out+='<circle cx="'+x+'" cy="'+z+'" r="1.55" stroke="#ffd14c" stroke-width=".34" fill="#613218"/>'
  out += '</g>'
  if (mill)
    return (
      out +
      text(-258,275,'WEST VALVE','#ffd14c',13)+text(-92,694,'SOUTH VALVE','#ffd14c',13)+
      text(291, 287, 'LOW   /   0 M', '#ff9d45') +
      text(291, 584, 'HIGH   /   +4.6 M', '#6eeaff') +
      text(347, 525, 'START', '#fff', 13) +
      '</g>'
    )
  if (upper) {
    out += text(0, 399, '5.6 M   /   RUNNING JUMP', '#77f5f1')
    out += text(0, 437, 'Cross the front gap or take the longer', '#c4c6cc', 15)
    out += text(0, 462, 'route behind the gate for armor.', '#c4c6cc', 15)
    out += text(0, 526, 'Hold inward on either corner pad.', '#c4c6cc', 15)
    out += text(0, 551, 'Run north over the center pad.', '#c4c6cc', 15)
    out += text(0, 576, 'Drop to the floor to exit.', '#c4c6cc', 15)
  } else {
    out += text(0, 476, 'MAIN FLOOR', '#a4a8ba', 14)
    out += text(0, 644, 'START', '#c4c6cc', 13)
  }
  return out + '</g>'
}
let svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1040" height="814" text-anchor="middle" font-family="Arial" font-weight="700"><rect width="100%" height="100%" fill="#10131f"/>'
svg += text(
  520,
  56,
  mill ? 'THE FOUNDRY    /    TURBINE HALL' : 'CINDER GATE    /    THE ORGAN LOFT',
  '#fff2d1',
  28,
)
svg += mill ? sheet(520, false) : sheet(268, false) + sheet(772, true)
for (const [i, [name, color]] of Object.entries([
  ['LAUNCH PAD', '#69ffff'],
  ['EXIT', '#9dff97'],
  ['HEALTH', colors.hp],
  ['AMMO', colors.ammo],
  ['ARMOR', colors.armor],
]))
  svg += text(164 + 178 * i, 770, '●   ' + name, color, 15)
svg += '</svg>'
const base = mill ? 'review/turbine' : 'review/organ-loft'
writeFileSync(base + '.svg', svg)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 814 } })
  await page.setContent('<style>body{margin:0}</style>' + svg)
  await page.screenshot({ path: base + '.png' })
} finally {
  await browser.close()
}
