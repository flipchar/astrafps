import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
import { blueprint, rosewalk, roseGaps, prisms } from './atlas.js'
import { game } from './sim.js'
import { playClock, tickRate } from './playClock.js'
const variable = process.argv.includes('--variable')

// Keep aim and fire neutral. Compare the exposure of two lines from
// the same start against the real patrols, for six seconds each.
function run(hz, hold) {
  const g = game(
    9,
    blueprint(),
    () => {},
    () => 0.5,
  )
  const { x, h, z } = rosewalk
  g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [x, h + 1.65, prisms[1]] })
  g.ammo[2] = 0
  let jump = 0,
    firstHit,
    active = 0
  const stop = hold ? z : prisms[0] + 1
  const timings = []
  function simulate(dt, state) {
    const start = performance.now()
    g.step(dt, state)
    timings.push(performance.now() - start)
    if (g.damageTaken && firstHit == null) firstHit = g.time
    active = Math.max(active, g.enemies.length)
  }
  if (variable)
    for (let i = 0; i < hz * 6; i++) {
      const jumpTap = jump < 2 && g.p.z <= roseGaps[1 - jump] + 4.45
      if (jumpTap) jump++
      simulate(1 / hz, { x: 0, z: g.p.z > stop ? -1 : 0, pitch: 0, yaw: 0, jumpTap })
    }
  else {
    // Recorded 120 Hz inputs, dispatched in batches by presentation time.
    const clock = playClock()
    clock.reset(0, { yaw: 0, pitch: 0 })
    const events = [
      [1, 'KeyW', true],
      [430, 'Space', true],
      [470, 'Space', false],
    ]
    if (!hold) events.push([2887, 'Space', true], [2920, 'Space', false])
    events.push([hold ? 2004 : 3879, 'KeyW', false])
    for (let i = 1; i <= 6 * hz; i++) {
      const now = (i * 1000) / hz
      while (events.length && events[0][0] <= now) clock.queue(...events.shift())
      clock.advance(now, (dt, state) => {
        if (state.jumpTap) jump++
        simulate(dt, state)
      })
    }
    assert.equal(timings.length, 6 * tickRate)
    assert.equal(clock.diagnostics().late, 0)
  }
  assert(g.ground && Math.abs(g.p.z - stop) < 1 && g.p.y >= h + 1.64)
  assert.equal(g.ammo[2], 26)
  assert.equal(jump, hold ? 1 : 2)
  timings.sort((a, b) => a - b)
  return {
    hz,
    route: hold ? 'Rack' : 'North terrace',
    active,
    firstHit: firstHit?.toFixed(3),
    hp: g.hp,
    armor: g.armor,
    damage: g.damageTaken,
    simulationP95ms: timings[Math.floor(0.95 * timings.length)].toFixed(3),
  }
}
const rows = []
for (const hz of variable ? [30, 60, 120] : [30, 60, 120, 144, 240]) {
  const hold = run(hz, true),
    move = run(hz, false)
  assert(move.damage < hold.damage)
  assert(Number(move.firstHit) > Number(hold.firstHit))
  if (!variable && rows.length)
    for (const key of ['firstHit', 'hp', 'armor', 'damage', 'active']) {
      assert.equal(hold[key], rows[0][key])
      assert.equal(move[key], rows[1][key])
    }
  rows.push(hold, move)
}
console.log(variable ? 'Variable simulation step' : 'Display rate with fixed 120 Hz simulation')
console.table(rows)
