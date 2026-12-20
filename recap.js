import { contour } from './contour.js'
import { names, index, U, wings, solarRing, skywalk, manual, reef, siren, prisms } from './atlas.js'
import { milestones, gap, seekRoute } from './trail.js'
import { tokens, whispers, relics } from './atlas.js'

const sky = '#72fdfa',
  gold = '#ffc767'
const hints = [
  ['Ride the mill wheel to the high gallery.', [wings.x, wings.z]],
  ['Double jump through the ring above the mill.', [solarRing.x, solarRing.z]],
  ['Ride a lift and take the sun above the Landing.', [0, skywalk.z]],
  ['Run across all seven organ keys in order.', [manual.x, manual.z]],
  ['Board the galley and stand between the masts.', [168, -3]],
  [
    'Light both crystals above the flooded floor.',
    [reef.x - reef.reach, reef.z],
    [reef.x + reef.reach, reef.z],
  ],
  ['Cross all three rings in 4.2 seconds.', [reef.x, siren.z]],
  ['Collect both offerings above Meridian Court.', [-30, -18], [30, -18]],
  ['Dash through both raised garden prisms.', ...prisms.map((z) => [276, z])],
  ['Jump north from the gear onto the hanging walk.', [228, 162], [228, 130]],
  ['Lure a Ram into the cracked wall or fire Starfall.', [-66, -186]],
]
const time = (t) => Math.floor(t / 6000) + ':' + String(Math.floor(t / 100) % 60).padStart(2, '0')
function mapPlate(world) {
  const canvas = document.createElement('canvas')
  canvas.width = 1320
  canvas.height = 1040
  const c = canvas.getContext('2d')
  c.fillStyle = '#061521'
  c.fillRect(0, 0, 1320, 1040)
  c.translate(660, 696)
  for (let i = -13; i <= 13; i++) {
    c.fillStyle = i % 4 ? '#152836' : '#203848'
    c.fillRect(i * 50, -696, 1, 1040)
    c.fillRect(-660, i * 50, 1320, 1)
  }
  for (const { x, z } of world.tiles.values()) {
    c.fillStyle = '#537784'
    c.fillRect(10 * x - 6, 10 * z - 6, 12, 12)
  }
  for (const { x, z, area } of world.tiles.values()) {
    c.fillStyle = area === 12 ? '#503749' : x < -8 ? '#144652' : x > 8 ? '#523238' : '#263548'
    c.fillRect(10 * x - 5, 10 * z - 5, 10, 10)
  }
  c.save()
  c.scale(10 / U, 10 / U)
  for (const terrace of world.terrain) {
    c.fillStyle = '#badbff12'
    c.fillRect(...contour(terrace, 0))
    c.fillRect(...contour(terrace, 1))
  }
  for (const { x, z, w, d, column, pier, bottom } of world.blocks) {
    if (bottom || !(column || pier)) continue
    c.fillStyle = '#091e2a'
    c.fillRect(x - w, z - d, w * 2, d * 2)
  }
  c.restore()
  c.fillStyle = '#709ba758'
  for (const { x, z, w, d } of world.spans)
    c.fillRect(((x - w) * 10) / U, ((z - d) * 10) / U, (w * 20) / U, (d * 20) / U)
  return canvas
}
export function attachReplay(report, world, frames, breachKind) {
  const wall = world.fracture
  const view = document.createElement('div')
  view.className = 'recap'
  view.hidden = true
  const first = frames[0][0],
    last = frames.at(-1)[0],
    final = frames.at(-1)[5]
  const marks = []
  let previous = 0
  for (const [t, x, z, , , bits] of frames) {
    if (bits !== previous)
      milestones.forEach(([label, color], i) => {
        if (bits & ~previous & (1 << i))
          marks.push({
            label,
            color,
            t,
            x: i === 21 ? wall.x * 2 : x,
            z: i === 21 ? wall.z * 2 : z,
            unknown: (t === first && first > 0) || (i === 21 && !breachKind),
          })
      })
    previous = bits
  }
  const feats = milestones.slice(11)
  const count = feats.filter((_, i) => final & (1 << (11 + i))).length
  const atlas = mapPlate(world)
  view.innerHTML = `
 <div class="replay-title"><div><small>EPISODE 03 &nbsp; / &nbsp; SUNKEN MERIDIAN</small><h2>RUN <em>REPLAY</em></h2></div>
 <button id="followRoute" aria-pressed="false">4× FOLLOW</button><button id="backStats">‹ &nbsp; RESULTS</button></div>
 <div class="replay-grid">
 <div><canvas width="1320" height="1040" title="Click the route to seek" aria-label="Recorded route through Sunken Meridian"></canvas>
 <div class="replay-info"><strong></strong><span></span></div></div>
 <div class="log"><div class="log-tabs"><button id="stops">SPLITS</button><button id="feats">FEATS ${count}/${feats.length}</button><button id="vaults">VAULTS</button></div>
 <div id="stamps"></div></div>
 </div>
 <div class="transport"><button id="watch">▶ PLAY</button><output></output><input type="range" min="${first}" max="${last}" step="1" value="${last}" aria-label="Route time"><span>${time(last)}</span><button id="rate">16×</button></div>
 <div class="legend"><span>◆ &nbsp; FLOOR</span><span>◆ &nbsp; HIGH ROUTE</span><span>${first > 0 ? 'FROM CHECKPOINT' : 'SUCCESSFUL ROUTE'} &nbsp; / &nbsp; RETRIES EXCLUDED</span></div>`
  report.appendChild(view)
  const el = (s) => view.querySelector(s)
  const canvas = el('canvas'),
    c = canvas.getContext('2d'),
    slider = el('input')
  const log = el('#stamps')
  let t = last,
    playing = false,
    speed = 16,
    then,
    ticket,
    active,
    preview
  let zoom = 1,
    left = 0,
    top = 0
  const X = (x) => (660 + (x * 5) / U - left) * zoom
  const Z = (z) => (696 + (z * 5) / U - top) * zoom
  el('#followRoute').onclick = () => {
    zoom = zoom === 1 ? 4 : 1
    el('#followRoute').ariaPressed = String(zoom === 4)
    draw()
  }
  canvas.onclick = (e) => {
    const unit = 1320 / canvas.clientWidth / zoom
    const at = seekRoute(
      frames,
      ((left + e.offsetX * unit - 660) * U) / 5,
      ((top + e.offsetY * unit - 696) * U) / 5,
      (10 * unit * U) / 5,
      t,
    )
    if (at === null) return
    toggle(false)
    preview = null
    t = at
    draw()
  }
  function draw() {
    slider.value = t
    el('output').textContent = time(t)
    let end = 0
    while (end + 1 < frames.length && frames[end + 1][0] <= t) end++
    const at = frames[end],
      next = frames[end + 1] || at
    const fraction = gap(at, next) ? 0 : (t - at[0]) / Math.max(1, next[0] - at[0])
    const mix = (i) => at[i] + fraction * (next[i] - at[i])
    function origin(axis, size) {
      const points = preview?.hint.slice(1)
      const center = points ? points.reduce((s, p) => s + 2 * p[axis - 1], 0) / points.length : mix(axis)
      return Math.max(
        0,
        Math.min(size - size / zoom, (size === 1320 ? 660 : 696) + (center * 5) / U - size / (2 * zoom)),
      )
    }
    left = origin(1, 1320)
    top = origin(2, 1040)
    c.drawImage(atlas, left, top, 1320 / zoom, 1040 / zoom, 0, 0, 1320, 1040)
    if (!(at[5] & (1 << 21)) && (breachKind || !(final & (1 << 21)))) {
      c.fillStyle = '#ff9062'
      c.fillRect(X(wall.x * 2) - 4, Z(2 * (wall.z - wall.d)), 8, (wall.d * 20 * zoom) / U)
    }
    const x = X(mix(1)),
      z = Z(mix(2))
    c.lineCap = c.lineJoin = 'round'
    c.beginPath()
    for (let i = end + 1; i < frames.length; i++) {
      const a = frames[i - 1],
        b = frames[i]
      if (gap(a, b)) continue
      c.moveTo(X(a[1]), Z(a[2]))
      c.lineTo(X(b[1]), Z(b[2]))
    }
    c.strokeStyle = '#cbeaff65'
    c.lineWidth = 4
    c.stroke()
    for (const high of [false, true]) {
      c.beginPath()
      for (let i = 1; i <= end; i++) {
        const a = frames[i - 1],
          b = frames[i]
        if (b[3] >= 12 !== high || gap(a, b)) continue
        c.moveTo(X(a[1]), Z(a[2]))
        c.lineTo(X(b[1]), Z(b[2]))
      }
      if (at[3] >= 12 === high) {
        c.moveTo(X(at[1]), Z(at[2]))
        c.lineTo(x, z)
      }
      c.strokeStyle = high ? gold : sky
      c.lineWidth = 5
      c.stroke()
    }
    for (const mark of marks) {
      if (mark.t > t || mark.unknown) continue
      c.save()
      c.translate(X(mark.x), Z(mark.z))
      c.rotate(Math.PI / 4)
      c.fillStyle = '#0a1424'
      c.fillRect(-13, -13, 26, 26)
      c.fillStyle = mark.color
      c.fillRect(-9, -9, 18, 18)
      c.restore()
    }
    c.fillStyle = '#ff5419'
    c.strokeStyle = 'white'
    c.lineWidth = 6
    c.beginPath()
    c.arc(x, z, 15, 0, 2 * Math.PI)
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(x, z, 29, 0, 2 * Math.PI)
    c.lineWidth = 2
    c.stroke()
    if (preview) {
      c.fillStyle = '#061521a3'
      c.fillRect(0, 0, 1320, 1040)
      for (const [i, [px, pz]] of preview.hint.slice(1).entries()) {
        c.save()
        c.translate(X(2 * px), Z(2 * pz))
        c.strokeStyle = preview.color
        c.lineWidth = 5
        if (preview.vault) {
          const radius = zoom === 1 ? 20 : 35
          c.fillStyle = '#160c1e'
          c.beginPath()
          c.arc(0, 0, radius, 0, Math.PI * 2)
          c.fill()
          c.stroke()
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillStyle = preview.color
          c.font = '900 ' + radius * 1.35 + 'px Arial'
          c.fillText(i + 1, 0, 1)
          c.restore()
          continue
        }
        c.beginPath()
        c.arc(0, 0, 39, 0, Math.PI * 2)
        c.stroke()
        c.rotate(Math.PI / 4)
        c.fillStyle = preview.color
        c.fillRect(-13, -13, 26, 26)
        c.restore()
      }
      el('strong').textContent = preview.hint[0]
      el('.replay-info span').textContent = ''
    } else {
      el('strong').textContent = names[world.tiles.get(index(mix(1) / 2, mix(2) / 2))?.area] || 'Crossing'
      el('.replay-info span').textContent = Math.round(mix(3) / 2) + ' M ↑   /   ' + at[4] + ' KILLS'
    }
    const current =
      preview?.button ||
      Array.from(log.children).reduce(
        (a, b) =>
          Number(b.dataset.at) <= t && !b.disabled && (!a || Number(a.dataset.at) <= Number(b.dataset.at))
            ? b
            : a,
        null,
      )
    if (current !== active) {
      active?.classList.remove('current')
      active = current
      active?.classList.add('current')
      if (active && el('#stops').ariaPressed === 'true')
        log.scrollTop = active.offsetTop - log.offsetTop - log.clientHeight * 0.55
    }
  }
  function toggle(on) {
    playing = on
    cancelAnimationFrame(ticket)
    el('#watch').textContent = on ? 'Ⅱ PAUSE' : '▶ PLAY'
    if (on) {
      preview = null
      if (t >= last) t = first
      then = performance.now()
      ticket = requestAnimationFrame(advance)
    }
  }
  function advance(now) {
    if (view.hidden || !view.isConnected || report.parentElement?.hidden) return toggle(false)
    t = Math.min(last, t + (Math.max(0, Math.min(125, now - then)) * speed) / 10)
    then = now
    draw()
    if (t === last) toggle(false)
    else ticket = requestAnimationFrame(advance)
  }
  function list(optional, vault = false) {
    preview = null
    el('#stops').ariaPressed = String(!optional && !vault)
    el('#vaults').ariaPressed = String(vault)
    el('#feats').ariaPressed = String(optional)
    log.replaceChildren()
    const rows = vault
      ? whispers.map(([x, z], i) => {
          const [u, v, label, color] = tokens[i + 6]
          return (
            marks.find((m) => m.label === label) || {
              label,
              color,
              vault: true,
              hint: [
                '1  Step on the gold ring    /    2  Take ' + relics[i].split('  /  ')[1].toLowerCase(),
                [x * U, z * U],
                [u * U, v * U],
              ],
            }
          )
        })
      : optional
        ? feats.map(
            ([label, color], i) => marks.find((m) => m.label === label) || { label, color, hint: hints[i] },
          )
        : [...marks, { label: 'Exit', color: sky, t: last }]
    for (const row of rows) {
      const b = document.createElement('button')
      b.disabled = !!row.unknown
      b.dataset.at = row.t
      b.style.setProperty('--tone', row.color)
      b.classList.toggle('missed', !!row.hint)
      b.innerHTML =
        '<i></i>' +
        row.label +
        (row.label === 'Horn Pass' && ['Ram', 'Starfall'].includes(breachKind) ? ' · ' + breachKind : '') +
        '<b>' +
        (row.unknown ? '✓' : row.hint ? 'LOCATE' : time(row.t)) +
        '</b>'
      b.onclick = () => {
        toggle(false)
        if (row.vault) {
          zoom = 4
          el('#followRoute').ariaPressed = 'true'
        }
        preview = row.hint ? { ...row, button: b } : null
        t = row.t ?? last
        draw()
      }
      log.appendChild(b)
    }
    log.scrollTop = 0
    draw()
  }
  el('#stops').onclick = () => list(false)
  el('#feats').onclick = () => list(true)
  el('#vaults').onclick = () => list(false, true)
  el('#watch').onclick = () => toggle(!playing)
  el('#rate').onclick = () => {
    speed = { 1: 4, 4: 16, 16: 32, 32: 64, 64: 1 }[speed]
    el('#rate').textContent = speed + '×'
  }
  slider.oninput = () => {
    toggle(false)
    preview = null
    t = Number(slider.value)
    draw()
  }
  const open = report.querySelector('#showRoute')
  let origin = open
  function show(button) {
    origin = button
    report.classList.add('reviewing')
    view.hidden = false
    const vault = button.hasAttribute('data-chamber')
    list(button !== open && !vault, vault)
    if (button === open) el('#watch').focus()
    else {
      const row = log.children[Number(vault ? button.dataset.chamber : button.dataset.feat)]
      row.click()
      row.focus()
      row.scrollIntoView({ block: 'nearest' })
    }
  }
  open.onclick = () => show(open)
  for (const button of report.querySelectorAll('[data-feat],[data-chamber]')) {
    const feat = button.hasAttribute('data-chamber')
      ? milestones[6 + Number(button.dataset.chamber)]
      : feats[Number(button.dataset.feat)]
    const mark = marks.find((m) => m.label === feat[0])
    if (mark?.unknown) button.disabled = true
    else button.onclick = () => show(button)
  }
  el('#backStats').onclick = () => {
    toggle(false)
    view.hidden = true
    report.classList.remove('reviewing')
    origin.focus()
  }
  view.onkeydown = (e) => {
    if (e.key === 'Escape') el('#backStats').click()
  }
}
