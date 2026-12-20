import { Quaternion, Vector3 } from 'three'
import { fluxCost } from './flux.js'

const mouse =
  '<svg class="mouse" viewBox="0 0 18 26"><rect x="1" y="1" width="16" height="24" rx="8" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M9 1Q17 1 17 10H9Z"/><path stroke="currentColor" stroke-width="1.6" d="M9 1V10H1M9 10H17"/></svg>'
const marks = {
  lance: 'M0 11H22V6L36 12L22 18V13H0ZM5 4H11V9H5ZM5 15H11V20H5ZM15 4H20V9H15ZM15 15H20V20H15Z',
  shells: 'M8 3H16V17H8ZM7 18H17V21H7ZM20 3H28V17H20ZM19 18H29V21H19Z',
  flux: 'M5 10Q6 2 15 2L13 5Q8 6 8 10ZM31 14Q30 22 21 22L23 19Q28 18 28 14ZM21 0L10 14H17L15 24L26 10H19Z',
  blast:
    'M18 0L21 8L29 3L25 10L36 12L25 14L29 21L21 16L18 24L15 16L7 21L11 14L0 12L11 10L7 3L15 8ZM18 7L13 12L18 17L23 12Z',
  counter: 'M3 2L15 12L3 22L7 12ZM15 2L27 12L15 22L19 12ZM33 2L27 7V17L33 22Z',
}
const badges = Object.fromEntries(
  Object.entries(marks).map(([id, path]) => [
    id,
    '<svg viewBox="0 0 36 24"><path fill="currentColor" fill-rule="evenodd" d="' + path + '"/></svg>',
  ]),
)
const names = {
  lance: 'Skewer',
  shells: 'Kickback, two shells',
  flux: 'Flux Trap',
  blast: 'Airburst',
  counter: 'Intercept',
}
const relative = new Vector3(),
  inverse = new Quaternion()
export function specialDisplay(panel, lock, meter) {
  let last = '',
    value
  panel.setAttribute('role', 'img')
  return (g, camera, rocket, kick) => {
    const w = g.weapon,
      count = rocket?.intercepts || 0
    const kind = rocket
      ? count
        ? 'counter'
        : 'blast'
      : w === 3 && g.ammo[3]
        ? 'blast'
        : kick
          ? 'shells'
          : w === 0 && g.sparkCharge === 5
            ? 'lance'
            : w === 2 && (g.flux || g.ammo[2] >= fluxCost)
              ? 'flux'
              : ''
    const active = kind === 'flux' && !!g.flux
    const state = kind + (rocket ? ' armed' : active ? ' live' : '')
    const changed = last !== state
    if (changed) {
      panel.hidden = !kind
      panel.className = state
      panel.innerHTML = kind ? (active ? '' : mouse) + badges[kind] + '<span></span>' : ''
      value = panel.lastChild
      last = state
    }
    if (kind) {
      const label = rocket
        ? (count ? '×' + count + '  ' : '') + Math.round(g.p.distanceTo(rocket.m)) + ' m'
        : active
          ? '◆'.repeat(g.flux.charge) + '◇'.repeat(4 - g.flux.charge)
          : kind === 'flux'
            ? String(fluxCost)
            : ''
      if (changed || value.textContent !== label) {
        value.textContent = label
        panel.setAttribute('aria-label', (active ? '' : 'Right click • ') + names[kind] + ' ' + label)
      }
    }
    const elapsed = g.time - g.interceptAt
    const caught = elapsed >= 0 && elapsed < 0.55
    meter.classList.toggle('restored', caught)
    // Follow the oldest rocket across weapon swaps, without exposing it through walls.
    const tracking =
      rocket && (count || rocket.targets || rocket.ahead || g.p.distanceToSquared(rocket.m) > 25)
    const point = tracking ? rocket.m : caught ? g.interceptPoint : null
    if (!point) {
      if (!lock.hidden) lock.hidden = true
      return
    }
    relative.subVectors(point, camera.position).applyQuaternion(inverse.copy(camera.quaternion).invert())
    if (relative.z >= -0.5 || !g.sight(g.p, point)) return (lock.hidden = true)
    const f = -50 / (relative.z * Math.tan((camera.fov * Math.PI) / 360))
    const x = f * relative.x,
      y = -f * relative.y
    if (Math.abs(x) > camera.aspect * 50 || Math.abs(y) > 50) return (lock.hidden = true)
    if (lock.hidden) lock.hidden = false
    const mode = count ? 'tracking' : tracking ? 'flight' : 'caught'
    if (lock.className !== mode) lock.className = mode
    const hits = String(rocket?.targets || 0),
      total = String(Math.max(rocket?.targets || 0, rocket?.ahead || 0))
    if (lock.dataset.hits !== hits) lock.dataset.hits = hits
    if (lock.dataset.total !== total) lock.dataset.total = total
    const t = tracking ? 0 : elapsed / 0.55
    lock.style.transform =
      'translate(-50%, -50%) translate(' +
      x.toFixed(2) +
      'vh,' +
      (tracking ? y : y - 5 - t * 4).toFixed(2) +
      'vh) scale(' +
      (tracking ? 1.48 : 1 + 0.4 * t).toFixed(2) +
      ')'
    lock.style.opacity = String(Math.min(1, 3 * (1 - t)))
  }
}
