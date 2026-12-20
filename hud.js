import { weaponSights } from './sights.js'
import { loftReady } from './tram.js'
import { dashCooldown } from './accuracy.js'
import { incomingDisplay } from './warnings.js'
import { mirrorPads } from './atlas.js'
import { shieldTime } from './skyglass.js'
import { mirrorStun } from './sunline.js'
import { highWindow } from './homeward.js'
const mirrorBadge = (
  side,
) => `<svg class="mirror" id="mirror${side}" viewBox="-36 -28 72 56" role="img" aria-label="${side === 1 ? 'West' : 'East'} solar mirror">
<path fill="currentColor" d="M-14 -7L-36 -16Q-31 -6 -20 -3L-32 -6Q-27 3 -18 3L-27 2L-15 11L-12 8ZM14 -7L36 -16Q31 -6 20 -3L32 -6Q27 3 18 3L27 2L15 11L12 8Z"/>
<circle r="16" stroke="currentColor" stroke-width="2" fill="#180f22"/>
<circle r="12" stroke="currentColor" stroke-dasharray="2.1 2.61" stroke-width="4" fill="none"/>
<path class="core" fill="currentColor" d="M0 -12L3 -3L10 0L3 3L0 12L-3 3L-10 0L-3 -3Z"/>
<path class="broken" fill="currentColor" d="M0 -11A11 11 0 0 0 -5 10L-1 2H-7ZM5 -10L1 -2H7L0 11A11 11 0 0 0 5 -10"/>
<path class="bearing" d="M0 -27L7 -18L0 -20L-7 -18Z" fill="#fff9cd" stroke="#29162a"/>
</svg>`
const wardenBar =
  mirrorBadge(1) +
  'ECLIPSE WARDEN' +
  mirrorBadge(2) +
  '<div class="vital"><i></i><span></span></div><div class="stun"></div><svg class="stars" viewBox="-35 -12 70 24" fill="#ffef87" aria-label="Stunned">' +
  [-21, 0, 21]
    .map(
      (x) =>
        `<path transform="translate(${x} 0) scale(${x ? 0.72 : 1})" d="M0 -11L3 -3L11 -3L5 2L7 10L0 5L-7 10L-5 2L-11 -3L-3 -3Z"/>`,
    )
    .join('') +
  '</svg>'
import { names, relics, siren } from './atlas.js'
import { quickSlot, ammoKeys, gainTime } from './arsenal.js'
import { attachReplay } from './recap.js'
import { crest, honorsRow } from './laurels.js'
import { afterglow } from './afterglow.js'
import { objective } from './journey.js'
import { millTarget } from './mill.js'
import { chapelTarget } from './transept.js'
import { guns, tint } from './models.js'
import { fluxDelay } from './flux.js'
import { specialDisplay } from './special.js'
import { capacity, delay, health, total, frostTotal } from './sim.js'
import { stages } from './world.js'
const $ = (id) => document.getElementById(id)
const shapes = [
  [
    'M10 9H24L27 5H47L53 10H73L78 7H89V23H76L73 20H54L48 25H32L28 36H11L17 23H9L5 18Z M20 12V16H40V12Z M57 13V17H71V13Z',
    'M57 12H61V18H57ZM64 12H68V18H64ZM15 20H28L26 23H13Z',
  ],
  [
    'M2 25L16 13H33L40 7H59V10H94V14H61V16H94V20H61L56 25H38L33 33H24L25 25H18L4 34ZM39 13V17H54V13Z',
    'M39 12H43V18H39ZM45 12H49V18H45ZM51 12H55V18H51ZM65 21H90V24H65Z',
  ],
  [
    'M3 11H25L28 7H41L45 10H57L61 5H89L94 10H69L64 14H52V17H65L70 20H94L88 25H60L56 21H48L51 34H41L36 24H30L25 34H15L20 21H11L3 25ZM18 13V17H39V13Z',
    'M47 13H89L94 15L88 17H47ZM28 12H39V18H28Z',
  ],
  [
    'M7 11L17 6H49L55 10H60L64 4H84L91 11V23L84 29H65L60 23H46L44 26H34L29 35H16L21 23H10ZM18 11V18H40V11ZM68 9V24H82V9Z',
    'M20 12H24V17H20ZM27 12H31V17H27ZM34 12H38V17H34ZM75 8L81 16L75 25L69 16Z',
  ],
]
export const ink = (i) => '#' + tint[i].toString(16)
export const icon = (i) =>
  `<svg viewBox="0 0 96 40" role="img" aria-label="${guns[i]}"><path fill="currentColor" fill-rule="evenodd" d="${shapes[i][0]}"/><path fill="${ink(i)}" d="${shapes[i][1]}"/></svg>`
const glyph = {
  skull:
    'M12 3L17 5 23 0 22 8 20 11 20 17 17 18 16 22 8 22 7 18 4 17 4 11 2 8 1 0 7 5ZM6 10L7 15 11 14 10 12ZM18 10L14 12 13 14 17 15ZM11 18H13L12 15Z',
  timer:
    'M9 0H15V2H9ZM12 3A10 10 0 1 0 12 23A10 10 0 0 0 12 3ZM12 6A7 7 0 1 1 12 20A7 7 0 0 1 12 6ZM11 7H13V12L17 14 16 16 11 14Z',
  shield: 'M12 1L22 5 20 16 12 23 4 16 2 5ZM12 5V18L17 14 18 8Z',
  heart: 'M9 1H15V9H23V15H15V23H9V15H1V9H9Z',
  dash: 'M1 3L12 12 1 21 5 12ZM11 3L23 12 11 21 15 12Z',
  crest: 'M12 0L15 10 23 3 19 14 15 16 12 24 9 16 5 14 1 3 9 10Z',
}
const badge = (id) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${glyph[id]}"/></svg>`
export const elapsed = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
function put(id, t) {
  const node = $(id)
  if (node.lastHTML !== t) {
    node.innerHTML = t
    node.lastHTML = t
  }
}
const incoming = incomingDisplay($('hud'))
const indicators = Array.from({ length: 3 }, () => {
  const node = document.createElement('div')
  node.className = 'direction'
  node.innerHTML = `<svg viewBox="-90 -34 180 62" aria-hidden="true">
    <path class="arc" d="M-86 23Q-50 0 -12 -3L0 -16L12 -3Q50 0 86 23Q42 7 11 8L0 3L-11 8Q-42 7 -86 23Z" stroke="#270d19" stroke-width="3" stroke-linejoin="round" fill="#ff3724"/>
    <path d="M-53 9Q-29 -1 -11 0L0 -11L11 0Q29 -1 53 9Q30 4 9 4L0 -2L-9 4Q-30 4 -53 9" fill="#ffbc7a"/>
    <g class="plates" fill="#54ffe1" stroke="#13212a" stroke-width="1.7">
      <path d="M-15 -11L-22 -5L-49 1L-43 -6Z M15 -11L22 -5L49 1L43 -6Z"/>
      <path class="shards" d="M-30 -22L-38 -10L-46 -15ZM-54 -12L-48 -8L-60 0ZM30 -22L38 -10L46 -15ZM54 -12L48 -8L60 0Z"/>
    </g>
    <g transform="translate(0 18)"><path class="height" d="M-10 6V-1L0 -10L10 -1V6L0 0Z" fill="#fffada" stroke="#220c1b" stroke-width="2.7"/></g>
  </svg>`
  $('hud').append(node)
  return { node, height: node.querySelector('.height') }
})
const slots = guns.map((name, i) => {
  const slot = document.createElement('span')
  slot.className = 'slot'
  slot.style.setProperty('--ink', ink(i))
  slot.innerHTML = icon(i) + '<b></b><u></u><i></i><kbd>Q</kbd><em aria-hidden="true"></em>'
  slot.title = name
  $('arsenal').append(slot)
  return slot
})
$('hp').innerHTML =
  `<div>${badge('heart')}<strong id="life"></strong>${badge('shield')}<b id="shell"></b></div><div class="tracks"><u id="lifeBar"></u><u id="armorBar"></u></div>`
$('shell').insertAdjacentHTML(
  'afterend',
  '<span id="wards">' +
    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M17 1A11.4 11.4 0 1 0 23 16 A10 10 0 0 1 17 1Z"/></svg>'.repeat(
      3,
    ) +
    '</span>',
)
const gains = ['health', 'armor', ...ammoKeys.slice(1)].map((key, i) => {
  const node = document.createElement('span')
  node.className = 'gain ' + key
  node.hidden = true
  if (i >= 2) {
    node.style.setProperty('--ink', ink(i - 1))
    node.style.setProperty('--center', i - 0.5)
  }
  if (i < 2) $('hp').append(node)
  else slots[i - 1].after(node)
  return { key, node }
})
$('meter').insertAdjacentHTML('beforeend', badge('dash'))
const drawSight = weaponSights($('cross'), $('hit'), $('sights'))
// The same gold / cyan / pink sequence as the three gates in Pearl Reef.
const chimes = [1, 2].map(
  (chord) =>
    [0, 1, 2]
      .map(
        (i) =>
          '<svg viewBox="-16 -16 32 32" class="' +
          (i < chord ? 'lit' : i === chord ? 'next' : 'waiting') +
          '">' +
          '<circle r="13" fill="#100c1f" stroke="currentColor" stroke-width="2.4"/>' +
          '<circle r="9" stroke="currentColor" stroke-dasharray="2 2" stroke-width="1.5" fill="none"/>' +
          (i < chord ? '<path fill="currentColor" d="M0 -9L3 -3L8 0L3 3L0 9L-3 3L-8 0L-3 -3Z"/>' : '') +
          '</svg>',
      )
      .join('') + '<b></b><i></i>',
)
const surge = $('surge')
surge.setAttribute('role', 'img')
const special = specialDisplay($('airburst'), $('catchLock'), $('meter'))
export function display(g, k, prior, clock, yaw, recoil, hit, hurt, notice, camera, pitch) {
  let ammoGain = false
  for (const { key, node } of gains) {
    const a = g.gains[key]
    if (!a || g.time >= a.until) {
      if (a) delete g.gains[key]
      if (!node.hidden) node.hidden = true
      continue
    }
    if (node.hidden || node.lastGain !== a) {
      node.hidden = false
      node.lastGain = a
      node.textContent = '+' + a.value
      node.setAttribute('aria-label', node.textContent + ' ' + (a.value === 1 ? key.replace(/s$/, '') : key))
    }
    if (node.parentNode === $('arsenal')) ammoGain = true
    const remaining = a.until - g.time
    const pulse = Math.max(0, 1 - (gainTime - remaining) / 0.18)
    node.style.transform = 'translateX(-50%) scale(' + (1 + 0.18 * pulse * pulse) + ')'
    node.style.opacity = Math.min(1, remaining / 0.24)
  }
  $('hud').classList.toggle('ammoGain', ammoGain)
  const ice = k >= 6 && k < 9
  const chord = g.journey?.refrain ? 0 : Math.abs(g.journey?.chord || 0)
  const left = chord ? Math.max(0, g.journey.until - g.time) : 0
  if (surge.chord !== chord) {
    surge.chord = chord
    surge.classList.toggle('singing', !!chord)
    surge.innerHTML = chimes[chord - 1] || ''
    if (chord) surge.setAttribute('aria-label', 'Siren Run • ' + chord + ' of 3 gates')
    else surge.removeAttribute('aria-label')
    surge.tenths = -1
  }
  if (chord) {
    const tenths = Math.ceil(left * 10)
    if (tenths !== surge.tenths) {
      surge.tenths = tenths
      surge.querySelector('b').textContent = (tenths / 10).toFixed(1) + ' s'
    }
    surge.style.setProperty('--charge', left / siren.limit)
  }
  const sun = $('sunClock')
  sun.hidden = !(g.overdrive > 0)
  if (!sun.hidden) {
    const seconds = Math.ceil(g.overdrive)
    if (sun.dataset.seconds !== String(seconds)) {
      sun.dataset.seconds = String(seconds)
      $('sunSeconds').textContent = String(seconds)
      sun.classList.toggle('ending', seconds <= 3)
    }
    sun.style.setProperty('--inset', 40 * (1 - g.overdrive / 22) + '%')
  }
  const bearing = g.journey?.bearing(yaw)
  const dial = $('bearing')
  const turn = $('gateTurn')
  const guided = bearing && g.journey?.gate && !g.journey.detour
  const gateAngle = guided ? Math.atan2(Math.sin(bearing.angle), Math.cos(bearing.angle)) : 0
  const halfView = Math.atan(camera.aspect * Math.tan(camera.fov * Math.PI / 360))
  turn.hidden = Math.abs(gateAngle) < halfView * .9
  if (!turn.hidden) {
    turn.style.color = bearing.color
    if (Math.abs(gateAngle) < Math.PI - .06 || !turn.dataset.active)
      turn.classList.toggle('right', gateAngle > 0)
    turn.dataset.active = '1'
  } else delete turn.dataset.active
  if (dial.hidden === !!bearing) dial.hidden = !bearing
  if (bearing) {
    dial.style.color = bearing.color
    $('needle').style.transform = 'rotate(' + bearing.angle + 'rad)'
    put('destination', bearing.name.toUpperCase() + '  ·  ' + Math.round(bearing.distance) + ' M')
  }
  const valve=millTarget(g)||chapelTarget(g)
  const seal = g.seals
    .filter((s) => !s.taken)
    .sort((a, b) => a.distanceToSquared(g.p) - b.distanceToSquared(g.p))[0]
  put(
    'objective',
    g.journey
      ? (guided ? 'G  /  END ROUTE     ' : 'TAB  /  MAP     ') + (g.clear ? 'EXIT NORTH   /   PATROLS MARKED' : objective(g.journey))
      : valve?.name ? valve.name.toUpperCase()+'   '+Math.round(Math.hypot(g.p.x-valve.x,g.p.z-valve.z))+' M'
      : ice && !g.clear
        ? '<b>' +
          '◆ '.repeat(g.claimed) +
          '</b>' +
          '◇ '.repeat(3 - g.claimed) +
          (seal ? '   ' + Math.round(seal.distanceTo(g.p)) + ' M' : '   PURGE THE GUARD')
        : '',
  )
  put(
    'stage',
    g.journey
      ? badge('crest') +
          '<span><small>III / MERIDIAN</small>' +
          (g.journey.landmark || names[g.journey.area]).toUpperCase() +
          '</span>'
      : badge('crest') +
          '<span><small>0' +
          (ice ? k - 5 : k + 1) +
          (ice ? ' / 03' : ' / 06') +
          '</small>' +
          stages[k].toUpperCase() +
          '</span>',
  )
  put(
    'stats',
    badge('skull') +
      (prior + g.kills) +
      '<small>/ ' +
      (g.journey ? g.journey.total : ice ? frostTotal : total) +
      '</small>' +
      badge('timer') +
      elapsed(clock + g.time),
  )
  put('life', g.hp)
  put('shell', g.armor)
  const count = String(g.journey?.wards || 0)
  if ($('wards').dataset.count !== count) $('wards').dataset.count = count
  $('lifeBar').style.setProperty('--amount', g.hp + '%')
  $('armorBar').style.setProperty('--amount', (g.armor / 75) * 100 + '%')
  $('hp').classList.toggle('danger', g.hp <= 25)
  let w = g.weapon
  const rocket = g.shots.find((b) => b.type === -1)
  const kick = !rocket && w === 1 && g.ammo[1] >= 2
  special(g, camera, rocket, kick)
  const quick = quickSlot(g)
  for (let i = 0; i < 4; i++) {
    let slot = slots[i]
    const count = i ? String(g.ammo[i]) : '∞'
    if (slot.lastCount !== count) {
      slot.querySelector('b').textContent = count
      slot.lastCount = count
    }
    slot.classList.toggle('quick', i === quick && i !== w)
    slot.classList.toggle('tracking', g.journey?.detour?.slot === i)
    if (i === w) {
      // Fill both halves towards the centre as the current shot recovers.
      const cycle =
        w === 2 && g.fluxShot === g.voltShot
          ? fluxDelay
          : w === 1 && g.cycling
            ? g.cycleDuration || delay[1]
            : w === 0 && g.time - g.lanceShot < 0.48
              ? 0.48
              : delay[w]
      const amount = Math.max(0, Math.min(1, 1 - g.cool / cycle))
      const progress = Math.round(amount * 100)
      if (slot.progress !== progress) {
        slot.progress = progress
        slot.style.setProperty('--ready', progress * 0.5 + '%')
      }
    }
    slot.classList.toggle('scarce', i !== 0 && g.ammo[i] > 0 && g.ammo[i] < capacity[i] * 0.18)
    slot.classList.toggle('charged', i === 0 && g.sparkCharge === 5)
    slot.classList.toggle('chosen', i === w)
    slot.classList.toggle('relic', !!(g.journey?.secrets & (64 << i)))
    slot.classList.toggle('dry', !g.ammo[i])
    const fill = i ? g.ammo[i] / capacity[i] : g.sparkCharge / 5
    if (fill !== slot.fill) {
      slot.fill = fill
      slot.style.setProperty('--amount', fill * 100 + '%')
    }
  }
  $('ammo').style.setProperty('--ink', ink(w))
  $('ammo').classList.toggle('danger', w !== 0 && g.ammo[w] < capacity[w] * 0.18)
  put(
    'ammo',
    '<small>' + (g.journey?.secrets & (64 << w) ? relics[w] : guns[w]) + '</small>' + (w ? g.ammo[w] : '∞'),
  )
  put(
    'chain',
    g.chain >= 3 && g.chainEnd > g.time ? '<strong>×' + g.chain + '</strong> CHAIN<div></div>' : '',
  )
  if ($('chain').firstElementChild)
    $('chain').style.setProperty('--remaining', Math.max(0, (g.chainEnd - g.time) / 3))
  put(
    'notice',
    g.journey?.link
      ? 'E   /   WARP TO ' + g.journey.link.toUpperCase()
      : g.journey
        ? notice
        : g.clear
          ? 'ENTER THE GREEN GATE'
          : notice,
  )
  const cues = $('warnings').value
  incoming(g, camera, cues === 'all')
  for (let i = 0; i < indicators.length; i++) {
    const { node, height } = indicators[i],
      w = g.wounds[i]
    node.hidden = !w || cues === 'off'
    if (node.hidden) continue
    const angle = w.vertical ? (w.elevation > 0 ? 0 : Math.PI) : w.bearing + yaw
    const age = 0.66 - w.life
    node.style.opacity = Math.min(1, w.life * 2.35)
    node.style.transform = 'rotate(' + angle + 'rad) translateY(-' + (15.7 + age * 7) + 'vh)'
    node.dataset.armor = w.broken ? 'broken' : w.armor ? 'hit' : 'none'
    node.dataset.height = w.elevation > 0 ? 'above' : w.elevation < 0 ? 'below' : 'level'
    if (w.elevation)
      height.setAttribute(
        'transform',
        'rotate(' + ((w.elevation < 0 ? 180 : 0) - (angle * 180) / Math.PI) + ')',
      )
  }
  let mark = g.clear
    ? { x: 0, z: g.journey ? -360 : -23 * g.scale }
    : seal || valve ||
      g.enemies.reduce(
        (a, e) => (!a || e.m.distanceToSquared(g.p) < a.distanceToSquared(g.p) ? e.m : a),
        null,
      )
  let threatAngle = mark ? Math.atan2(g.p.x - mark.x, g.p.z - mark.z) - yaw : 0
  let angle = Math.atan2(Math.sin(threatAngle), Math.cos(threatAngle))
  $('compass').hidden =
    (g.clear && !!bearing) ||
    (g.journey && !g.clear && mark?.distanceTo(g.p) > 40) ||
    !mark ||
    Math.abs(angle) < 0.8
  $('compass').style.transform = 'rotate(' + -angle + 'rad)'
  $('compass').style.color = g.clear ? '#37ffd9' : seal || valve ? '#ffc547' : '#ff6234'
  $('plume').hidden = !g.journey?.wings
  $('dash').classList.toggle('pearl', g.journey?.pearl === 3)
  const reflection = $('reflectClock'),
    shieldLeft = (g.journey?.reflectUntil || 0) - g.time
  reflection.style.display = shieldLeft > 0 ? 'block' : 'none'
  if (shieldLeft > 0) reflection.lastElementChild.style.strokeDashoffset = 100 * (1 - shieldLeft / shieldTime)
  if (g.journey?.wings) {
    $('plume').classList.toggle('spent', !g.airJump)
    $('plume').lastElementChild.hidden = g.ground || !g.airJump || !!g.journey.flapped
  }
  const paddle = $('paddleCue')
  $('loftCue').hidden = !loftReady(g) || !!g.journey.slingRide.boost
  paddle.hidden = !g.riding || !!g.journey?.wings
  if (!paddle.hidden) {
    const turn = yaw - (g.galleryArc?.yaw ?? Math.atan2(g.p.x + 198, g.p.z - 144))
    $('paddleNeedle').setAttribute('transform', 'rotate(' + (turn * 180) / Math.PI + ')')
    paddle.classList.toggle('ready', !!g.galleryArc)
    paddle.lastElementChild.hidden = !g.galleryArc || Math.cos(turn) < 0.98
  }
  $('dash').style.transform = 'scaleX(' + Math.min(1, 1 - g.dash / dashCooldown) + ')'
  $('hit').style.opacity = Math.min(1, Math.max(0, hit * 16))
  $('hurt').style.opacity = hurt
  drawSight(g, camera, yaw, pitch, recoil, kick, delay[3])
  const boss = g.enemies.find((e) => e.type === 5)
  const balcony = highWindow(g)
  const cue = $('sunDash')
  cue.hidden = !g.journey?.ringReady && !balcony
  if (!cue.hidden) {
    const key = balcony ? 'SPACE' : 'SHIFT'
    if (cue.firstElementChild.textContent !== key) cue.firstElementChild.textContent = key
  }
  const bar = $('boss')
  bar.classList.toggle('warden', !!boss?.warden)
  if (boss?.warden) {
    put('boss', wardenBar)
    const bolt = g.journey.bolt
    const age = bolt ? g.time - bolt.start : Infinity
    const trail =
      age < 0.87 ? boss.hp + Math.max(0, bolt.prior - boss.hp) * Math.min(1, (0.87 - age) / 0.43) : boss.hp
    bar.style.setProperty('--vital', boss.hp / health[5])
    bar.style.setProperty('--trail', trail / health[5])
    bar.style.setProperty('--stun', Math.max(0, boss.dazed || 0) / mirrorStun)
    bar.classList.toggle('enraged', !!boss.enraged)
    bar.classList.toggle('staggered', boss.dazed > 0)
    for (const pad of mirrorPads) {
      const el = $('mirror' + pad.mirror)
      const spent = !!(g.journey.mirrors & pad.mirror)
      el.classList.toggle('spent', spent)
      el.classList.toggle(
        'firing',
        (age < 0.78 && bolt.mirror === pad.mirror) ||
          g.journey.launch?.mirror === pad.mirror ||
          g.journey.slingRide?.target.mirror === pad.mirror,
      )
      if (!spent) {
        const turn = yaw - Math.atan2(g.p.x - pad.x, g.p.z - pad.z)
        el.lastElementChild.setAttribute('transform', 'rotate(' + (turn * 180) / Math.PI + ')')
      }
    }
  } else
    put(
      'boss',
      boss
        ? (boss.choir ? 'THE PALE CHOIR' : 'THE FURNACE KING') +
            '<div><span style="width:' +
            (boss.hp / health[5]) * 100 +
            '%"></span></div>'
        : '',
    )
  return bearing
}

export function victory(times, retries, again, start = 0, home, world) {
  const all = times.reduce((n, t) => n + t.time, 0)
  const peak = Math.max(...times.map((t) => t.peak))
  const kills = times.reduce((n, t) => n + t.kills, 0)
  const counts = guns.map((_, i) => times.reduce((n, t) => n + t.byWeapon[i], 0))
  const peakKills = Math.max(...counts, 1)
  const grade = retries === 0 && peak >= 10 ? 'S' : retries === 0 ? 'A' : retries < 3 ? 'B' : 'C'
  let best = null,
    record = false
  try {
    const key =
      start === 9 ? 'riftburn.meridian.time.1' : start ? 'riftburn.rime.time.1' : 'riftburn.cinder.time.1'
    best = Number(localStorage.getItem(key))
    if (!best || all < best) {
      localStorage.setItem(key, String(all))
      record = true
      best = all
    }
  } catch {}
  const rows =
    start === 9
      ? ['Reliquary', 'Salt vault', 'Ash vault', 'Vestry']
          .map(
            (name, i) =>
              '<li><button data-chamber="' +
              i +
              '" style="--ink:' +
              ink(i) +
              '">' +
              icon(i) +
              name +
              '<b>' +
              (times[0].secrets & (64 << i) ? 'FOUND' : 'LOCATE') +
              ' ›</b></button></li>',
          )
          .join('')
      : times
          .map(
            (t, i) =>
              '<li><i>0' + (i + 1) + '</i>' + stages[i + start] + '<b>' + elapsed(t.time) + '</b></li>',
          )
          .join('')
  const tally = guns
    .map(
      (name, i) =>
        '<li style="--ink:' +
        ink(i) +
        '">' +
        icon(i) +
        '<div>' +
        name +
        '<u style="width:' +
        (100 * counts[i]) / peakKills +
        '%"></u></div><b>' +
        counts[i] +
        '</b></li>',
    )
    .join('')
  $('results').innerHTML =
    '<div class="report"><header><div><small>' +
    (start === 9
      ? 'EPISODE 03 / SUNKEN MERIDIAN'
      : start
        ? 'EPISODE 02 / RIMEFALL'
        : 'EPISODE 01 / CINDER GATE') +
    '</small><h1>LEVEL <em>CLEAR</em></h1></div>' +
    (world ? crest(grade) : '<strong class="rank">' + grade + '</strong>') +
    '</header>' +
    '<div class="totals">' +
    [
      ['TIME', elapsed(all)],
      ['KILLS', start === 9 ? kills + ' / ' + times[0].total : kills],
      ['BEST CHAIN', '×' + peak],
      ['DEATHS', retries],
    ]
      .map(([key, value]) => '<div><small>' + key + '</small><b>' + value + '</b></div>')
      .join('') +
    '</div>' +
    '<div class="columns"><div><h2>' +
    (start === 9 ? 'SECRET CHAMBERS' : 'ARENA TIMES') +
    '</h2><ol>' +
    rows +
    '</ol></div><div><h2>WEAPON KILLS' +
    (times[0].mirrorKill ? '  /  +1 MIRROR' : '') +
    (times[0].shellKills ? '  /  +' + times[0].shellKills + ' MORTAR' : '') +
    (times[0].broadsideKills ? '  /  +' + times[0].broadsideKills + ' GALLEY' : '') +
    '</h2><ol class="tally">' +
    tally +
    '</ol></div></div>' +
    (world ? honorsRow(times[0].trail.at(-1)[5]) : '') +
    '<footer><span>' +
    (record ? 'NEW PERSONAL BEST' : best ? 'BEST TIME &nbsp; ' + elapsed(best) : 'RUN COMPLETE') +
    '</span>' +
    (world ? '<button id="showRoute">◈ &nbsp; ROUTE REPLAY</button>' : '') +
    '<button id="home">MAIN MENU</button><button id="restart">NEW RUN <span class="arrow"></span></button></footer></div>'
  if (world) {
    const report = $('results').firstElementChild
    report.classList.add('sunReport')
    $('results').prepend(afterglow())
    attachReplay(report, world, times[0].trail, times[0].breachKind)
  }
  $('results').hidden = false
  $('home').onclick = home
  $('restart').onclick = again
  $('restart').focus()
}
