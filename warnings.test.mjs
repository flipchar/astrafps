import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { game } from './sim.js'
import { blueprint } from './atlas.js'
import { cameraView, outside, threats } from './warnings.js'
import { beginSweep, sweepStep, sweepDirection, divisions } from './eclipse.js'
const noop = () => {}
for (const hz of [30, 60, 120])
  for (const start of [-327, -324])
    for (const evade of [false, true])
      test('Rear surge on a full speed crossing ' + [hz, start, evade], () => {
        let warn, cue, contact, shock, fire
        const g = game(
          9,
          blueprint(),
          (id, p, n) => {
            if (id === 'surgeLift') cue = g.time
            if (id === 'surge') fire = g.time
            if (id === 'hurt' && n === 18) shock = g.time
          },
          () => 0.5,
        )
        const yaw = Math.PI / 2,
          view = cameraView(yaw, 0, 85, 16 / 9)
        g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [start, 1.65, -288] })
        let jumped = false
        for (let i = 0; i < 2.1 * hz; i++) {
          const jumpTap = evade && !jumped && g.time - cue > 0.16
          jumped ||= jumpTap
          g.step(1 / hz, { x: 0, z: 1, yaw, pitch: 0, jumpTap })
          const a = g.enemies.find((e) => e.ray)?.surge
          if (a?.spent) contact ??= g.time
          const icon = threats(g, view).find((t) => t.kind === 'surge')
          if (icon) warn ??= g.time
          if (jumped && g.p.y > 2.3) assert(!icon)
        }
        assert(g.enemies.length >= 25)
        assert(warn < cue && cue < fire)
        assert(Math.abs(contact - warn - 0.68) < 0.045)
        assert(Math.abs(contact - cue - 0.46) < 0.045)
        if (evade) assert(jumped && !shock)
        // At the closest crossing a Fang can spend the hit cooldown first.
        else if (start === -327) assert.equal(shock, contact)
      })
for (const hz of [30, 60, 120])
  for (const x of [33, 38, 40, 44, 72])
    for (const evade of [false, true])
      test('Mirror ramp Ram warning ' + [hz, x, evade], () => {
        const map = blueprint()
        map.monsters = [map.monsters[141]]
        const g = game(9, map, noop, () => 0.5)
        const yaw = x < 54 ? Math.PI / 2 : -Math.PI / 2,
          view = cameraView(yaw, 0, 85, 16 / 9)
        g.journey.restore({ ...g.journey.snapshot(), mask: 63 })
        g.p.set(x, g.groundHeight({ x, z: -312 }) + 1.65, -312)
        let alert,
          vacated = false
        for (let i = 0; i < 4 * hz; i++) {
          const move = evade && alert && g.time - alert.at > 0.15
          g.step(1 / hz, { yaw, pitch: 0, x: move ? 1 : 0, z: 0 })
          const e = g.enemies[0]
          if (!e) continue
          if (e.charge > 0) assert(Math.abs(e.m.y - g.groundHeight(e.m) - 1.39 * e.size) < 1e-6)
          const marker = threats(g, view).find((a) => a.kind === 'ram')
          if (marker && !alert) {
            alert = { at: g.time, eta: marker.eta }
            assert(Math.abs(marker.angle) > 2.6)
            assert(marker.eta > 0.62 && marker.eta <= 0.68)
          }
          if (move && !marker && e.charge > 0) vacated = true
          if (g.damageTaken) break
        }
        assert(alert)
        assert.equal(g.damageTaken, evade ? 0 : 23)
        if (evade) assert(vacated)
        else assert(Math.abs(g.time - alert.at - alert.eta) < 3 / hz)
      })
test('A rush below Corona is harmless to the upper walk', () => {
  const { g } = field()
  g.p.set(44, 16.15, -329)
  g.ground = true
  const m = new Vector3(44, 0, -316)
  m.y = g.groundHeight(m) + 1.39
  g.enemies.push({
    type: 3,
    hp: 150,
    rush: new Vector3(0, 0, -1),
    m,
    size: 1,
    wind: 0,
    charge: 1,
    distance: 23,
  })
  assert.equal(threats(g, view).length, 0)
})
for (const hz of [30, 60, 120]) {
  for (const path of ['charge', 'dodge', 'strafe', 'forward']) {
    test('Fang swipe prediction during ' + path + ' at ' + hz, () => {
      const sounds = []
      const g = game(
        9,
        { ...blueprint(), monsters: [[0, 24, 0, 0]] },
        (id) => {
          if (id === 'inhale' || id === 'talons') sounds.push({ id, t: g.time })
        },
        () => 0.5,
      )
      const yaw = path === 'forward' ? 0 : Math.PI
      const view = cameraView(yaw, 0, 70, 16 / 9)
      let cue,
        evaded = false
      for (let i = 0; i < 1.38 * hz; i++) {
        const dashTap = path === 'dodge' && !evaded && cue && g.time - cue > 0.1
        if (dashTap) evaded = true
        g.step(1 / hz, { yaw, pitch: 0, x: path === 'strafe' ? -0.5 : 0, z: yaw ? 1 : -1, dashTap })
        if (!i) Object.assign(g.enemies[0], { age: 1, timer: 0 })
        const alert = threats(g, view).find((a) => a.kind === 'claw')
        if (alert && !cue) {
          cue = g.time
          assert(Math.abs(alert.angle) > 3)
          assert(alert.eta > 0.21 && alert.eta <= 0.265)
        }
        if (evaded && g.dashTime > 0) assert(!alert)
      }
      if (path === 'strafe') {
        assert(!cue)
        assert.equal(sounds.length, 0)
        return
      }
      if (path === 'forward') assert(!cue)
      else assert.equal(cue, sounds[0].t)
      if (path === 'dodge') assert.equal(g.damageTaken, 0)
      else {
        assert.equal(g.damageTaken, 10)
        assert.equal(sounds[1].id, 'talons')
        const lead = sounds[1].t - sounds[0].t
        assert(lead > 0.22 && lead <= 0.28)
      }
    })
  }
}
test('a rear mortar warning clears on a safe course, jump, cover or last-second dash', () => {
  const { g } = field()
  g.ground = true
  g.vel.z = 12
  const shell = { end: g.p.clone().add(new Vector3(0, -1.48, 6)), age: 0.75, duration: 1.25 }
  g.shells.push(shell)
  const [warning] = threats(g, view)
  assert.equal(warning.kind, 'mortar')
  assert.equal(warning.eta, 0.5)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 1.6)).length, 0)
  g.vel.z = 0
  assert.equal(threats(g, view).length, 0)
  g.vel.z = 12
  g.ground = false
  g.vel.y = 11
  assert.equal(threats(g, view).length, 0)
  g.ground = true
  g.sight = () => false
  assert.equal(threats(g, view).length, 0)
  g.sight = () => true
  g.dashTime = 0.14
  shell.age = 1.15
  assert.equal(threats(g, view).length, 0)
})
import { nests } from './weaver.js'
test('Weaver warning only predicts a live offscreen crossing', () => {
  const { g } = field()
  g.p.set(-144, 1.65, -263)
  g.vel.z = 32
  const e = { m: new Vector3(-150, 1.28, -251), nest: nests[0], hp: 64, type: 2, silk: { age: 1 } }
  g.enemies.push(e)
  const [warning] = threats(g, view)
  assert.equal(warning.kind, 'silk')
  assert.equal(warning.eta, 0.375)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 16 / 9)).length, 0)
  for (const age of [0.01, 2.85]) {
    e.silk.age = age
    assert.equal(threats(g, view).length, 0)
  }
  e.silk.age = 1
  g.dashTime = 0.4
  assert.equal(threats(g, view).length, 0)
  g.dashTime = 0
  g.ground = false
  g.vel.y = 10
  assert.equal(threats(g, view).length, 0)
})
test('a live deck mine only warns an exposed rider looking away', () => {
  const { g } = field()
  g.tram = { ride: true }
  const m = g.p.clone().add(new Vector3(0, -0.87, -3.85))
  g.mines.push({ m, timer: 0.37, phase: 'attached' })
  const back = cameraView(Math.PI, 0, 70, 16 / 9)
  assert.equal(threats(g, view).length, 0)
  assert.equal(threats(g, back)[0].kind, 'mine')
  g.tram.ride = false
  assert.equal(threats(g, back).length, 0)
  g.tram.ride = true
  g.p.x += 3.5
  assert.equal(threats(g, back).length, 0)
})
test('offscreen eye follows a locked sweep, respecting cover, dodge, movement and spent attacks', () => {
  const { g } = field()
  const boss = { hp: 1600, m: g.p.clone().add(new Vector3(0, 0, 14)) }
  g.enemies.push(boss)
  beginSweep(boss, g.p, noop)
  const b = boss.sweep
  assert.equal(threats(g, view).length, 0)
  b.elapsed = 0.37
  const [eye] = threats(g, view)
  assert.equal(eye.kind, 'eye')
  assert(eye.eta > 0.33 && eye.eta < 0.41)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 16 / 9)).length, 0)
  g.vel.x = -12
  assert.equal(threats(g, view).length, 0)
  g.vel.x = 0
  g.dashTime = 0.45
  assert.equal(threats(g, view).length, 0)
  g.dashTime = 0
  b.spent = true
  assert.equal(threats(g, view).length, 0)
  b.spent = false
  g.sight = () => false
  assert.equal(threats(g, view).length, 0)
})
test('preview follows both directions and clips at cover even when volleys reset flank', () => {
  const e = { m: new Vector3(0, 8, 0), flank: 1 },
    p = new Vector3(0, 7, 30)
  const wall = (_, d) => (d.x > 0 ? 5 : Infinity)
  for (const sign of [1, -1, 1]) {
    e.flank = 1
    beginSweep(e, p, noop)
    sweepStep(e, p, 0, wall, noop, noop)
    const b = e.sweep
    assert.equal(b.sense, sign)
    assert.equal(b.open[0], sign > 0 ? 1 : 0)
    assert.equal(b.open[divisions], sign > 0 ? 0 : 1)
    assert(b.end.clone().sub(e.m).normalize().distanceTo(sweepDirection(b, 0)) < 1e-6)
    for (let i = 0; i < 320 && e.sweep; i++) sweepStep(e, p, 1 / 100, wall, noop, noop)
    assert.equal(e.sweep, null)
  }
})
for (const hz of [30, 60, 120])
  test('enraged beam crosses a distant player between frames at ' + hz + ' Hz', () => {
    const p = new Vector3(0, 8, 85)
    for (const cover of [false, true]) {
      const e = { m: new Vector3(0, 8, 0), enraged: true }
      beginSweep(e, p, noop)
      e.sweep.elapsed = e.sweep.duration * 0.5 - 0.5 / hz
      let damage = 0
      for (let i = 0; i < 5; i++)
        sweepStep(
          e,
          p,
          1 / hz,
          () => (cover ? 45 : Infinity),
          (n) => (damage += n),
          noop,
        )
      assert.equal(damage, cover ? 0 : 22)
    }
  })
const view = cameraView(0, 0, 70, 16 / 9)
function field() {
  const g = game(9, { ...blueprint(), monsters: [] })
  const shot = (dx, dz, time = 0.4) => {
    const m = g.p.clone().add(new Vector3(dx * time, -0.5, dz * time))
    const b = { m, dir: new Vector3(-dx, 0, -dz), type: 1, power: 12, life: 5 }
    g.shots.push(b)
    return b
  }
  return { g, shot }
}
test('Ram warning respects the locked line, charge limit and cover', () => {
  const { g } = field()
  const ram = {
    type: 3,
    hp: 150,
    rush: new Vector3(0, 0, -1),
    m: new Vector3(0, 1.45, 175),
    charge: 0.8,
    wind: 0,
    distance: 23.2,
  }
  g.enemies.push(ram)
  const [alarm] = threats(g, view)
  assert.equal(alarm.kind, 'ram')
  assert(Math.abs(alarm.eta - 0.369) < 0.01)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 16 / 9)).length, 0)
  g.vel.x = 12
  assert.equal(threats(g, view).length, 0)
  g.vel.x = 0
  ram.distance = 7
  assert.equal(threats(g, view).length, 0)
  ram.distance = 20
  g.sight = () => false
  assert.equal(threats(g, view).length, 0)
})
test('pouncing Fang warns only for an offscreen landing on the current course', () => {
  const { g } = field()
  const to = g.p.clone()
  to.y -= 0.56
  const e = { hp: 48, m: g.p.clone().add(new Vector3(0, 2, 6)), vault: { elapsed: 0.8, to } }
  g.enemies.push(e)
  const [alarm] = threats(g, view)
  assert.equal(alarm.kind, 'claw')
  assert(Math.abs(alarm.eta - 0.38) < 0.001)
  assert(Math.abs(alarm.angle) > 3)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 16 / 9)).length, 0)
  g.vel.x = 10
  assert.equal(threats(g, view).length, 0)
  g.vel.x = 0
  e.vault.elapsed = 1.09
  g.dashTime = 0.12
  assert.equal(threats(g, view).length, 0)
  g.dashTime = 0
  g.sight = () => false
  assert.equal(threats(g, view).length, 0)
})
function sickleRange() {
  const { g } = field()
  g.p.set(0, 1.65, 46)
  const e = {
    reaver: true,
    patrol: 303,
    type: 0,
    size: 0.94,
    m: new Vector3(0, 1.3066, 39),
    age: 1,
    phase: 2,
    stride: 0,
    gait: 0,
    strike: 0,
    timer: 0.22,
    flash: 0,
    hp: 82,
    charge: 0,
    wind: 0,
  }
  g.enemies.push(e)
  const tick = (x = 0) => g.step(1 / 120, { yaw: 0, pitch: 0, x, z: 0 })
  for (let i = 0; i < 103; i++) tick()
  assert(e.cut && e.m.x < -0.8)
  return { g, e, tick }
}
test('Reaver commits to its flank, warns from behind and swings once', () => {
  const { g, e, tick } = sickleRange()
  assert.equal(threats(g, view).length, 0)
  assert.equal(threats(g, cameraView(Math.PI, 0, 70, 1))[0].kind, 'sickle')
  for (let i = 0; i < 36; i++) tick()
  assert.equal(g.damageTaken, 16)
  assert(e.recover > 0)
})
test('A sidestep escapes a locked sweep and leaves the Reaver exposed', () => {
  const { g, e, tick } = sickleRange()
  const before = e.m.clone()
  for (let i = 0; i < 50; i++) tick(1)
  assert.equal(g.damageTaken, 0)
  assert(e.recover > 0.4)
  assert(e.m.equals(before))
})
test('visible bolts are quiet, rear warnings follow yaw and match the actual camera FOV', () => {
  const { g, shot } = field()
  shot(0, -20)
  assert.equal(threats(g, view).length, 0)
  const rear = threats(g, cameraView(Math.PI, 0, 70, 16 / 9))
  assert.equal(rear.length, 1)
  assert(Math.abs(rear[0].angle) > 3.13)
  assert.equal(outside(11, 0, -10, view), null)
  assert(outside(11, 0, -10, cameraView(0, 0, 70, 1)) > 1.5)
  assert.equal(outside(0, 10, -10, cameraView(0, 0.78, 70, 1)), null)
  assert.equal(outside(0, 10, -10, view), 0)
})
test('back-to-back volleys near the yaw seam have one warning for the earliest hit', () => {
  const { g, shot } = field()
  shot(-0.4, 18, 0.51)
  shot(0.4, 18, 0.32)
  const list = threats(g, view)
  assert.equal(list.length, 1)
  assert(Math.abs(list[0].eta - (0.32 - 0.89 / Math.hypot(0.4, 18))) < 0.0001)
})
test('misses, returns, distant projectiles, dash protection, and friendly rockets are silent', () => {
  const { g, shot } = field()
  shot(6, 0).type = -1
  shot(0, 17).returned = true
  shot(-6, 0).dir.negate()
  shot(0, 15, 0.95)
  shot(15, 0).life = 0.18
  shot(-16, 0, 0.1)
  g.dashTime = 0.11
  assert.deepEqual(threats(g, view), [])
})
test('A reflection field hides covered bolts while preserving mine and later bolt cues', () => {
  const { g, shot } = field()
  g.time = 7
  g.journey.reflectUntil = 7.3
  const near = shot(0, 20, 0.17)
  assert.deepEqual(threats(g, view), [])
  const later = shot(18, 0, 0.62)
  const [bolt] = threats(g, view)
  assert.equal(bolt.kind, 'bolt')
  assert(bolt.eta > 0.5)
  g.mines.push({ phase: 'rush', m: near.m.clone(), velocity: near.dir.clone(), timer: 0.5 })
  const warnings = threats(g, view)
  assert.deepEqual(warnings.map((w) => w.kind).sort(), ['bolt', 'mine'])
  g.journey.reflectUntil = 7
  g.mines.length = 0
  later.returned = true
  assert.equal(threats(g, view).length, 1)
})
test('strafe out of or into the predicted path', () => {
  const { g, shot } = field()
  const b = shot(0, 15)
  assert.equal(threats(g, view).length, 1)
  g.vel.x = 12
  assert.equal(threats(g, view).length, 0)
  b.m.x += 4.8
  assert.equal(threats(g, view).length, 1)
})
test('the Starbridge itself blocks a warning from the lower corridor', () => {
  const { g, shot } = field()
  g.p.set(0, 16.15, -220.5)
  const b = shot(0, 10)
  b.m.y -= 10
  b.dir.y += 25
  assert.deepEqual(threats(g, view), [])
})
test('the safe center of a Helix ring stays quiet while the blades warn', () => {
  const { g } = field()
  const a = { m: g.p.clone().add(new Vector3(0, 0, 11)), dir: new Vector3(0, 0, -1), age: 0, life: 2 }
  g.blades.push(a)
  assert.deepEqual(threats(g, view), [])
  a.m.x = 2
  assert.equal(threats(g, view)[0].kind, 'blade')
  a.passed = true
  assert.deepEqual(threats(g, view), [])
})
test('locked mines, dive attacks and archer shots have distinct warnings', () => {
  const { g } = field()
  const chest = g.p.clone()
  chest.y -= 0.5
  const mine = {
    phase: 'lock',
    timer: 0.17,
    m: chest.clone().add(new Vector3(0, 0, 4)),
    aim: new Vector3(0, 0, -1),
  }
  g.mines.push(mine)
  g.enemies.push({
    hp: 1,
    perch: true,
    lock: chest,
    timer: 0.22,
    m: chest.clone().add(new Vector3(-8, 0, 0)),
  })
  g.enemies.push({
    hp: 1,
    m: g.p.clone().add(new Vector3(9, 0, 0)),
    swoop: { launched: true, remaining: 20, dir: new Vector3(-1, 0, 0) },
  })
  assert.deepEqual(
    threats(g, view).map((a) => a.kind),
    ['dive', 'mine', 'bolt'],
  )
  mine.phase = 'drift'
  assert.equal(threats(g, view).length, 2)
})
test('vertical hits show elevation and armor breaks only once', () => {
  const { g, shot } = field()
  g.armor = 5
  for (const sign of [1, -1]) {
    const b = shot(0, 0)
    b.dir.y = -15 * sign
    b.m.y += 1.05 * sign
    for (let i = 0; i < 36; i++) g.step(1 / 120, { yaw: 1, pitch: 0, x: 0, z: 0 })
    const w = g.wounds.at(-1)
    assert(w.vertical)
    assert.equal(w.elevation, sign)
    assert.equal(w.broken, sign === 1)
    assert.equal(w.armor, sign === 1 ? 5 : 0)
    assert.equal(w.health, 12 - w.armor)
  }
  assert.equal(g.hp, 81)
})
test('damage bearing remains fixed after crossing the impact point and expires', () => {
  const { g, shot } = field()
  shot(-14, 0, 0.076)
  for (let i = 0; i < 100; i++) {
    g.step(1 / 120, { yaw: 0, pitch: 0, x: -1, z: 0 })
    if (i === 3 || i === 44) assert.equal(g.wounds[0].bearing, -Math.PI / 2)
  }
  assert.equal(g.wounds.length, 0)
})
