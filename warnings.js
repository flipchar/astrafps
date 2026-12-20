import { inSweep } from './reaver.js'
import { lanceSpeed } from './mantis.js'
import { touchesSilk, weaveTime, liveTime } from './weaver.js'
import { mineReach, mineSpeed } from './mines.js'
import { blastRadius } from './barrage.js'
import { sweepThreat } from './eclipse.js'
import { rushContact } from './stampede.js'
import { clawReach, vaultDuration } from './vault.js'
import { swipeLead } from './swipe.js'
import { Vector3 } from 'three'
import { aperture, rim } from './helix.js'
import { surgeArrival, jumpCue } from './surge.js'
const horizon = 0.68
const TAU = Math.PI * 2
const separation = (a, b) => Math.abs(((a - b + Math.PI * 3) % TAU) - Math.PI)
const vector = new Vector3(),
  chest = new Vector3(),
  destination = new Vector3()
// Screen coordinates are +right and +down. Behind the camera, use a
// horizontal bearing so a projectile at six o'clock always points down.
export function outside(dx, dy, dz, view) {
  const right = dx * view.cosYaw - dz * view.sinYaw
  const flat = -dz * view.cosYaw - dx * view.sinYaw
  const depth = flat * view.cosPitch + dy * view.sinPitch
  const up = dy * view.cosPitch - flat * view.sinPitch
  if (depth > 0 && Math.abs(right) < depth * view.halfX && Math.abs(up) < depth * view.halfY) return null
  // Fade elevation near the rear pole. Tiny height changes must not flip
  // six o'clock warnings to the front when the player looks down.
  const horizontal = Math.hypot(right, flat)
  const mix = horizontal ? Math.min(1, Math.max(0, -flat / horizontal) * 2) : 0
  return Math.atan2(right, up * (1 - mix) + flat * mix)
}
export function cameraView(yaw, pitch, fov, aspect) {
  const halfY = Math.tan((fov * Math.PI) / 360)
  return {
    cosYaw: Math.cos(yaw),
    sinYaw: Math.sin(yaw),
    cosPitch: Math.cos(pitch),
    sinPitch: Math.sin(pitch),
    halfY,
    halfX: halfY * aspect,
  }
}
// A warning describes a near-term collision if the player holds course.
// Compare relative velocity, including the delay on a mine's locked fuse.
export function threats(g, view) {
  const found = []
  const { p, vel } = g
  chest.copy(p)
  chest.y -= 0.5
  function predict(m, dir, speed, delay, radius, kind, life, eye = false, slope = 0) {
    const angle = outside(m.x - p.x, m.y - p.y, m.z - p.z, view)
    if (angle === null) return
    const target = eye ? p : chest
    const dx = target.x - m.x + vel.x * delay,
      dy = target.y - m.y + slope * delay,
      dz = target.z - m.z + vel.z * delay
    const vx = dir.x * speed - vel.x,
      vy = dir.y * speed - slope,
      vz = dir.z * speed - vel.z
    const norm = kind === 'blade' ? vx * dir.x + vy * dir.y + vz * dir.z : vx * vx + vy * vy + vz * vz
    if (norm <= 0.001) return
    const t = (kind === 'blade' ? dx * dir.x + dy * dir.y + dz * dir.z : dx * vx + dy * vy + dz * vz) / norm
    if (t < 0) return
    const miss = (dx - vx * t) ** 2 + (dy - vy * t) ** 2 + (dz - vz * t) ** 2
    if (miss > radius ** 2 || (kind === 'blade' && miss < aperture ** 2)) return
    const entry = kind === 'blade' ? t : Math.max(0, t - Math.sqrt((radius ** 2 - miss) / norm))
    if (entry > life || entry + delay > horizon || entry + delay < g.dashTime) return
    // Echo and Skyglass turn ordinary bolts before body contact. Keep
    // warning for mines, blades and shots arriving after the field drops.
    if (kind === 'bolt' && g.journey?.reflectUntil > g.time + entry + delay) return
    destination.copy(m).addScaledVector(dir, entry * speed)
    if (!g.sight(m, destination) || !g.sight(m, target)) return
    found.push({ angle, kind, eta: entry + delay })
  }
  for (const b of g.shots)
    if (b.type >= 0 && !b.returned && !b.still) predict(b.m, b.dir, 1, 0, 0.89, 'bolt', b.life)
  for (const shell of g.shells) {
    const eta = shell.duration - shell.age
    if (eta <= Math.max(0, g.dashTime) || eta > horizon) continue
    const m = shell.end
    const angle = outside(m.x - p.x, m.y - p.y, m.z - p.z, view)
    if (angle === null) continue
    destination.copy(p).addScaledVector(vel, eta)
    if (g.ground) destination.y = p.y
    else destination.y = Math.max(1.65, destination.y - 14 * eta * eta)
    if (
      Math.hypot(destination.x - m.x, destination.z - m.z) < blastRadius &&
      Math.abs(destination.y - m.y) < 3.05 &&
      g.sight(m, destination)
    )
      found.push({ angle, eta, kind: 'mortar' })
  }
  for (const a of g.mines) {
    if (a.crossing) {
      const delay = a.phase === 'lock' ? a.timer : 0
      if (delay > horizon) continue
      const life = a.phase === 'lock' ? a.flight : a.timer
      const duration = Math.min(horizon, delay + life)
      let slope = 0
      if (g.ground && duration > 0) {
        destination.copy(p).addScaledVector(vel, duration)
        slope = (g.groundHeight(destination) - g.groundHeight(p)) / duration
      }
      predict(a.m, a.aim, mineSpeed, delay, 1.05, 'mine', life, false, slope)
      continue
    }
    if (a.phase === 'attached' && a.timer < horizon && g.tram?.ride && a.timer > g.dashTime) {
      const angle = outside(a.m.x - p.x, a.m.y - p.y, a.m.z - p.z, view)
      if (angle !== null && a.m.distanceTo(chest) < mineReach)
        found.push({ angle, kind: 'mine', eta: a.timer })
    }
    if (a.phase === 'lock' && a.timer < horizon)
      predict(a.m, a.aim, mineSpeed, a.timer, 1.05, 'mine', a.flight ?? 0.54)
    if (a.phase === 'rush') predict(a.m, a.velocity, 1, 0, 1.05, 'mine', a.timer)
  }
  for (const a of g.blades) if (!a.passed) predict(a.m, a.dir, 22, 0, rim, 'blade', a.life - a.age, true)
  for (const e of g.enemies) {
    if (e.hp <= 0 || e.dazed > 0 || e.frozen > 0) continue
    if (e.swipeETA <= swipeLead && e.swipeETA >= g.dashTime && !e.vault) {
      const angle = outside(e.m.x - p.x, e.m.y - p.y, e.m.z - p.z, view)
      if (angle !== null) found.push({ angle, eta: e.swipeETA, kind: 'claw', swipe: true })
    }
    if (e.surge) {
      const eta = surgeArrival(e, g)
      if (eta < horizon) {
        const angle = outside(e.m.x - p.x, 0.1 - p.y, e.m.z - p.z, view)
        if (angle !== null) found.push({ angle, eta, kind: 'surge' })
      }
    }
    if (e.silk && Math.abs(vel.z) > 0.1) {
      const eta = (e.nest.z - p.z) / vel.z
      if (
        eta > Math.max(0, g.dashTime) &&
        eta < horizon &&
        e.silk.age + eta >= weaveTime &&
        e.silk.age + eta < weaveTime + liveTime
      ) {
        const x = p.x + vel.x * eta
        const y = g.ground ? p.y : Math.max(1.65, p.y + vel.y * eta - 14 * eta * eta)
        const angle = outside(x - p.x, 0.86 - p.y, e.nest.z - p.z, view)
        if (angle !== null && touchesSilk(e, x, y, e.nest.z)) found.push({ angle, eta, kind: 'silk' })
      }
    }
    if (e.sweep) {
      const angle = outside(e.m.x - p.x, e.m.y - p.y, e.m.z - p.z, view)
      if (angle !== null) {
        const eta = sweepThreat(e, g, horizon)
        if (eta !== undefined) found.push({ angle, eta, kind: 'eye' })
      }
      continue
    }
    if (e.type === 3 && e.rush && (e.wind > 0 || e.charge > 0) && !(e.stun > 0)) {
      const angle = outside(e.m.x - p.x, e.m.y - p.y, e.m.z - p.z, view)
      if (angle !== null) {
        const eta = rushContact(e, g, horizon)
        if (eta !== undefined) found.push({ angle, eta, kind: 'ram' })
      }
    }
    if (e.vault) {
      const { to, elapsed } = e.vault
      const eta = vaultDuration - elapsed
      if (eta > horizon || eta <= g.dashTime) continue
      destination.copy(p)
      destination.x += vel.x * eta
      destination.z += vel.z * eta
      if (destination.distanceToSquared(to) >= clawReach ** 2 || !g.sight(to, destination)) continue
      const angle = outside(e.m.x - p.x, e.m.y - p.y, e.m.z - p.z, view)
      if (angle !== null) found.push({ angle, eta, kind: 'claw' })
      continue
    }
    if (e.cut && e.cut.left > g.dashTime) {
      const angle = outside(e.m.x - p.x, e.m.y - p.y, e.m.z - p.z, view)
      if (
        angle !== null &&
        inSweep(e, destination.copy(p).addScaledVector(vel, e.cut.left)) &&
        g.sight(e.m, p)
      )
        found.push({ angle, eta: e.cut.left, kind: 'sickle' })
    }
    if (e.perch && e.lock && e.timer < horizon)
      for (const aim of e.volley || [e.lock])
        predict(e.m, vector.subVectors(aim, e.m).normalize(), lanceSpeed, e.timer, 0.89, 'bolt', 5)
    if (e.swoop)
      predict(
        e.m,
        e.swoop.dir,
        34,
        e.swoop.launched ? 0 : (1 - e.tell) * 0.84,
        2.28,
        'dive',
        e.swoop.remaining / 34,
        true,
      )
  }
  found.sort((a, b) => a.eta - b.eta)
  const kept = []
  for (const a of found) {
    if (!kept.some((b) => separation(a.angle, b.angle) < 0.41)) kept.push(a)
    if (kept.length === 3) break
  }
  return kept
}

const glyphs = {
  mortar:
    'M14 2H18V6Q25 7 26 14H30V18H26Q25 25 18 26V30H14V26Q7 25 6 18H2V14H6Q7 7 14 6ZM16 9A7 7 0 1 0 16 23A7 7 0 1 0 16 9ZM16 13A3 3 0 1 0 16 19A3 3 0 1 0 16 13Z',
  silk: 'M1 22H31V26H1ZM3 14L16 3 29 14 26 17 16 9 6 17Z',
  surge: 'M2 19Q16 10 30 19V23Q16 15 2 23ZM3 25Q16 18 29 25V29Q16 22 3 29ZM6 10L16 1L26 10L23 13L16 7L9 13Z',
  eye: 'M1 16Q16 -5 31 16Q16 37 1 16ZM8 16Q16 3 24 16Q16 29 8 16ZM16 9Q22 16 16 23Q10 16 16 9Z',
  ram: 'M6 2Q-4 18 10 18L13 28H19L22 18Q36 18 26 2Q27 12 22 11L16 8L10 11Q5 12 6 2ZM10 14L15 16V19L11 17ZM22 14L17 16V19L21 17Z',
  claw: 'M2 25Q4 10 15 5L7 24Z M9 27Q11 12 23 4L15 25Z M17 27Q19 14 30 7L22 25Z',
  sickle: 'M6 3 Q-2 17 12 23 L12 30 H16 V18 Q5 14 6 3 M26 3 Q34 17 20 23 L20 30 H16 V18 Q27 14 26 3',
  bolt: 'M16 3 8 17H14L12 27 24 11H18L21 3Z',
  mine: 'M14 3H18V8L22 10 26 7 28 11 24 14V18L28 21 26 25 21 22 18 24V28H14V24L10 22 6 25 4 21 8 18V14L4 11 6 7 10 10 14 8ZM16 12A4 4 0 1 0 16 20A4 4 0 1 0 16 12',
  blade: 'M16 3A13 13 0 1 0 16 29A13 13 0 1 0 16 3ZM16 9A7 7 0 1 0 16 23A7 7 0 1 0 16 9',
  dive: 'M2 5 13 11 16 6 19 11 30 5 24 18 20 16 16 27 12 16 8 18Z',
}
export function incomingDisplay(parent) {
  const nodes = Array.from({ length: 3 }, () => {
    const div = document.createElement('div')
    div.className = 'incoming'
    div.hidden = true
    div.innerHTML =
      '<svg viewBox="-20 -36 40 56" aria-hidden="true"><path class="tip" d="M0 -35 14 -14 0 -20 -14 -14Z"/><circle r="16" fill="#180d20" stroke="#291723" stroke-width="4"/><circle class="timer" r="15" pathLength="100" stroke="currentColor" stroke-width="3" fill="none"/><path class="glyph" fill-rule="evenodd" fill="#fff3d4"/></svg>'
    parent.append(div)
    return { div, timer: div.querySelector('.timer'), glyph: div.querySelector('.glyph') }
  })
  let next = -1,
    last
  return (g, camera, enabled) => {
    if (g === last && enabled && g.time < next && g.time > next - 0.04) return
    last = g
    next = enabled ? g.time + 1 / 36 : -1
    const alerts = enabled
      ? threats(g, cameraView(camera.rotation.y, camera.rotation.x, camera.fov, camera.aspect))
      : []
    for (const [i, node] of nodes.entries()) {
      const a = alerts[i],
        { div, timer, glyph } = node
      div.hidden = !a
      if (!a) continue
      if (div.dataset.kind !== a.kind) {
        div.dataset.kind = a.kind
        glyph.setAttribute('d', glyphs[a.kind])
      }
      div.classList.toggle('swipe', !!a.swipe)
      div.style.transform = 'rotate(' + a.angle + 'rad) translateY(' + (a.swipe ? -16 : -22) + 'vh)'
      const degrees = (-a.angle * 180) / Math.PI
      glyph.setAttribute('transform', 'rotate(' + degrees + ') translate(-13,-13) scale(.8125)')
      timer.setAttribute('transform', 'rotate(' + (degrees - 90) + ')')
      div.classList.toggle('urgent', a.eta < (a.kind === 'surge' ? jumpCue : a.swipe ? 0.135 : 0.28))
      timer.setAttribute(
        'stroke-dasharray',
        Math.round(100 - (85 * a.eta) / (a.swipe ? swipeLead : horizon)) + ' 100',
      )
    }
  }
}
