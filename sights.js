import { dashCooldown, sightGeometry } from './accuracy.js'
const gold = '#ffdc78',
  white = '#fffef0',
  cold = '#7fffff'
const copies = (n, shape) =>
  Array.from({ length: n }, (_, i) => `<g transform="rotate(${(i * 360) / n})">${shape}</g>`).join('')
const pips = Array.from(
  { length: 5 },
  (_, i) => `<path transform="rotate(${(i - 2) * 18})" d="M0 19L3 23L0 27L-3 23Z"/>`,
).join('')
const set = (el, name, v) => {
  const str = String(v)
  if (el.getAttribute(name) !== str) el.setAttribute(name, str)
}

export function weaponSights(node, hit, mode) {
  node.innerHTML =
    '<i></i>'.repeat(4) +
    `<svg viewBox="-150 -150 300 300" aria-hidden="true" fill="none" stroke="${white}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.45">
   <g class="spark">
    <g class="arms">${copies(4, '<path d="M0 8V14"/>')}</g>
    <g class="pips" stroke="none">${pips}</g>
   </g>
   <g class="shell">
    ${copies(4, '<path vector-effect="non-scaling-stroke" d="M-.166 .986A1 1 0 0 0 .166 .986"/><path class="tip" vector-effect="non-scaling-stroke" d="M0 1.03V1.087"/>')}
   </g>
   <g class="volt">
     ${copies(2, '<g class="rail"><path d="M1 -6L0 0L1 6"/><path class="tip" d="M5 -4L4 0L5 4"/></g>')}
   </g>
   <g class="star">
     ${copies(4, '<g class="claw"><path d="M-5 16L0 11L5 16"/><path class="tip" d="M-1.6 20H1.6"/></g>')}
   </g>
   <g class="reserve" fill="#ff6137" stroke="#270e1b" stroke-width="1.7" transform="translate(0 -35)">
     <g class="shells">
       <path d="M-9 -6H-1V7H-9ZM-10 5H0V8H-10Z"/>
       <path class="second" d="M1 -6H9V7H1ZM0 5H10V8H0Z"/>
     </g>
     <g class="cell">
       <path d="M-10 -6H9V-3H12V3H9V6H-10Z" fill="#311721" stroke="#ff9966"/>
       <rect x="-8" y="-4" height="8" width="15" stroke="none"/>
       <path d="M3 -10L-6 2H-1L-3 10L6 -2H1Z" fill="#fff5ce" stroke-width="1"/>
     </g>
     <path class="rocket" d="M0 -10Q5 -6 5 0L9 5V9L3 6H-3L-9 9V5L-5 0Q-5 -6 0 -10Z"/>
     <path class="empty" d="M-8 9L8 -9" fill="none" stroke="#fff1cd" stroke-width="3"/>
   </g>
   <g class="recharge" stroke-width="3">
     <path stroke="#231b26" stroke-width="5" d="M-18 37Q0 45 18 37"/>
     <path stroke="#bca399" opacity=".58" d="M-18 37Q0 45 18 37"/>
     <path class="energy" pathLength="100" stroke-dasharray="100" d="M-18 37Q0 45 18 37"/>
   </g>
  </svg>`
  const find = (s) => node.querySelector(s),
    all = (s) => [...node.querySelectorAll(s)]
  const geometry = {},
    shell = find('.shell'),
    arms = find('.arms'),
    charge = find('.pips'),
    lights = all('.pips path'),
    rails = all('.rail'),
    claws = all('.claw'),
    energy = find('.energy'),
    recharge = find('.recharge')
  const sights = [find('.spark'), shell, find('.volt'), find('.star')]
  const dial = find('svg')
  const reserve = find('.reserve'),
    icons = [null, find('.shells'), find('.cell'), find('.rocket')],
    second = find('.second'),
    level = find('.cell rect'),
    empty = find('.empty')
  let previous,
    readyAt = -1,
    wasSpent = false
  return function draw(g, camera, yaw, pitch, recoil, kick, cycle) {
    const w = g.weapon,
      style = mode.value || 'weapon',
      dynamic = style === 'weapon'
    const launch =
      kick && g.cool <= 0 && g.ground && g.aim.y <= -0.92 && g.dashTime <= 0 && !g.journey?.slingRide
    const classes = style + ' sight-' + w + (launch && style !== 'dot' ? ' kick' : '')
    if (node.className !== classes) node.className = classes
    if (style === 'classic')
      node.style.setProperty('--spread', [0.65, 1.15, 0.82, 1][w] + recoil * 1.12 + 'vh')
    const { x, y, radius } = sightGeometry(geometry, g, camera, yaw, pitch)
    const offset =
      Math.abs(x) + Math.abs(y) > 0.05
        ? (0.1 * x).toFixed(3) + 'vh ' + (0.1 * y).toFixed(3) + 'vh'
        : ''
    if (node.style.translate !== offset) node.style.translate = hit.style.translate = offset
    if (!dynamic) {
      if (node.hasAttribute('data-radius')) node.removeAttribute('data-radius')
      return
    }
    if (g !== previous) {
      previous = g
      wasSpent = false
      readyAt = -1
    }
    set(node, 'data-radius', radius.toFixed(3))
    // Reserve a wide overlay only for the shotgun. Every other weapon
    // fits in a third of that width, including the recovery arc.
    set(dial, 'viewBox', w === 1 ? '-150 -150 300 300' : '-50 -50 100 100')
    for (let i = 0; i < 4; i++) set(sights[i], 'display', i === w ? 'inline' : 'none')
    const scarce = w === 1 ? g.ammo[1] <= 2 : w === 2 ? g.ammo[2] <= 20 : w === 3 && g.ammo[3] <= 1
    set(reserve, 'display', scarce && !launch ? 'inline' : 'none')
    if (scarce && !launch) {
      for (let i = 1; i <= 3; i++) set(icons[i], 'display', i === w ? 'inline' : 'none')
      set(empty, 'display', g.ammo[w] ? 'none' : 'inline')
      if (w === 1) {
        set(second, 'fill', g.ammo[1] > 1 ? '#ff6137' : '#4c2832')
        set(icons[1], 'fill', g.ammo[1] > 0 ? '#ff6137' : '#4c2832')
      }
      if (w === 2) set(level, 'width', g.ammo[2] * 0.75)
    }
    const accent = scarce ? '#ff6439' : [gold, gold, cold, '#ef93ff'][w]
    set(sights[w], 'color', accent)
    if (w === 0) {
      set(arms, 'transform', 'scale(' + (1 + 0.37 * recoil).toFixed(2) + ')')
      set(arms, 'stroke', g.sparkCharge === 5 ? gold : white)
      set(charge, 'display', g.sparkCharge ? 'inline' : 'none')
      if (g.sparkCharge)
        for (let i = 0; i < 5; i++) set(lights[i], 'fill', i < g.sparkCharge ? gold : '#76656e')
    }
    if (w === 1) set(shell, 'transform', 'scale(' + radius.toFixed(3) + ')')
    if (w === 2)
      for (const rail of rails) set(rail, 'transform', 'translate(' + Math.max(7, radius).toFixed(2) + ' 0)')
    if (w === 3)
      for (const claw of claws)
        set(claw, 'transform', 'translate(0 ' + ((Math.max(0, g.cool) / cycle) * 9).toFixed(2) + ')')
    if (wasSpent && g.dash <= 0) readyAt = g.time
    wasSpent = g.dash > 0
    const elapsed = g.time - readyAt
    const show = (wasSpent || elapsed < 0.24) && !(g.journey?.reflectUntil > g.time)
    set(recharge, 'display', show ? 'inline' : 'none')
    if (show) {
      set(energy, 'stroke', wasSpent ? (g.journey?.pearl === 3 ? '#ff9ef6' : gold) : cold)
      set(energy, 'stroke-dashoffset', Math.round((Math.max(0, g.dash) * 100) / dashCooldown))
      set(recharge, 'opacity', wasSpent ? 1 : Math.min(1, (0.24 - elapsed) * 8).toFixed(2))
    }
  }
}
