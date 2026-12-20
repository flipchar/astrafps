import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playClock } from './playClock.js'
import { mouseLook } from './look.js'
import { cameraMotion } from './cameraMotion.js'
import { cameraSteps } from './replay-look.mjs'

test('Camera response follows simulation time at every presentation rate', () => {
  const atRate = []
  for (const hz of [30, 60, 120, 240]) {
    const body = cameraMotion(),
      clock = playClock()
    clock.reset(0, { yaw: 0, pitch: 0 })
    let tick = 0
    const values = []
    for (let i = 1; i <= hz; i++) {
      clock.advance((i * 1000) / hz, (dt) => {
        tick++
        if (tick === 1) body.kick(tick / 120, 0.016)
        if (tick === 10) body.kick(tick / 120, -0.011, 0.011)
        if (tick === 28) body.kick(tick / 120, 0, 0, 0.12)
        body.strafe(tick < 20 ? 1 : tick < 40 ? -1 : 0, dt)
      })
      const time = tick / 120 + clock.phase()
      assert(Math.abs(time - i / hz) < 1e-8)
      const frame = { ...body.sample(time, 1) }
      assert.deepEqual(frame, body.sample(time, 1))
      if (i % (hz / 30) === 0) values.push(frame)
    }
    atRate.push(values)
    assert(values[0].pitch > 0.01)
    assert(values.some((a) => a.drop > 0.11))
    assert.equal(values.at(-1).pitch, 0)
    assert.equal(values.at(-1).drop, 0)
  }
  for (const values of atRate) assert.deepEqual(values, atRate[0])
})
test('Heavy bursts stay bounded and reset clears landing, recoil and lean', () => {
  const body = cameraMotion()
  body.strafe(-1, 0.03)
  for (let i = 0; i < 60; i++) body.kick(0.1, 0.016, 0.01, 0.14)
  const pose = body.sample(0.142, 1)
  assert.equal(pose.pitch, 0.021)
  assert.equal(pose.drop, 0.15)
  assert(pose.roll > 0 && pose.roll < 0.03)
  assert.deepEqual(body.sample(0.142, 0), { pitch: 0, roll: 0, drop: 0 })
  body.reset()
  assert.deepEqual(body.sample(0.142, 1), { pitch: 0, roll: 0, drop: 0 })
})
test('F8 separates the applied turn from cosmetic rotation and ignores relocks', () => {
  const m = mouseLook()
  const input = { yaw: 0, pitch: 0 },
    camera = { rotation: { x: 0, y: 0, z: 0 }, fov: 69 }
  m.frame(10, input, camera)
  camera.rotation.y = input.yaw = 1.5
  camera.rotation.x = 0.01
  m.frame(20, input, camera)
  m.reset()
  camera.rotation.y = input.yaw = 0
  m.frame(220, input, camera)
  const steps = cameraSteps({ ...m.diagnostics(), captureTimeMs: 230 })
  assert.equal(steps.length, 1)
  assert.equal(steps[0].aimYaw, 85.944)
  assert.equal(steps[0].extraYaw, 0)
  assert.equal(steps[0].extraPitch, 0.573)
  assert.deepEqual(cameraSteps({ frames: [{}, {}] }), [])
})
const view = { yaw: 0, pitch: 0 }

function replay(frames) {
  const events = [
    [2, 'KeyW', true],
    [8, 'look', 0.25, 0],
    [12, 'Space', true],
    [15, 'Space', false],
    [23, 'look', 0.35, -0.3],
    [27, 'primary', true],
    [29, 'look', 0.7, 0.1],
    [30, 'weapon', 2],
    [44, 'ShiftLeft', true],
    [45, 'ShiftLeft', false],
    [52, 'primary', false],
    [53, 'KeyW', false],
    [59, 'KeyD', true],
    [69, 'secondary', true],
    [71, 'look', 1, 0.6],
    [93, 'KeyD', false],
  ]
  const ticks = []
  let weapon = 0
  const clock = playClock((w) => (weapon = w))
  const base = 172313.25
  clock.reset(base, view)
  for (const now of frames) {
    while (events.length && events[0][0] <= now) {
      const [t, ...args] = events.shift()
      clock.queue(base + t, ...args)
    }
    clock.advance(base + now, (dt, s) => ticks.push({ dt, ...s, weapon }))
  }
  return ticks
}
test('A 100 ms stall respects tap time, trigger aim and switch order', () => {
  const ticks = replay([100])
  assert.equal(ticks.length, 12)
  assert.equal(ticks[0].z, -1)
  assert.equal(ticks[1].jumpTap, true)
  assert.equal(ticks[1].jump, false)
  assert.equal(ticks[2].shoot, false)
  assert.deepEqual(ticks[3].trigger, { yaw: 0.35, pitch: -0.3 })
  assert.equal(ticks[3].yaw, 0.7)
  assert.equal(ticks[3].weapon, 0)
  assert.equal(ticks[4].weapon, 2)
  assert.equal(ticks[4].shoot, true)
  assert(!ticks[4].trigger)
  assert(ticks[5].dashTap)
  assert(!ticks[6].shoot)
  assert.equal(ticks[7].x, 1)
  assert.deepEqual(ticks[8].trigger, { yaw: 0.7, pitch: 0.1 })
  assert(ticks[8].airburst)
  for (const name of ['jumpTap', 'dashTap', 'tap', 'airburst'])
    assert.equal(ticks.filter((s) => s[name]).length, 1)
  for (const n of [3, 6, 12, 24, 36])
    assert.deepEqual(replay(Array.from({ length: n }, (_, i) => (100 * (i + 1)) / n)), ticks)
  assert.deepEqual(replay([2, 7, 9, 16, 19, 98, 100]), ticks)
})
test('Pausing clears pending input and starts a fresh clock at the restored view', () => {
  const c = playClock()
  c.reset(0, view)
  c.queue(4, 'KeyW', true)
  c.queue(6, 'primary', true)
  c.queue(8, 'look', 1, 0.3)
  c.reset(16000, { yaw: 0.6, pitch: 0.3 })
  let ticks = 0
  c.advance(16004, () => ticks++)
  c.advance(16009, (_, s) => {
    ticks++
    assert(!s.shoot && !s.tap && !s.z && !s.trigger)
    assert.equal(s.yaw, 0.6)
  })
  assert.equal(ticks, 1)
  assert.equal(c.diagnostics().skipped, 0)
})
test('Catch-up remains bounded and late input cannot rewrite completed steps', () => {
  const c = playClock()
  c.reset(0, view)
  c.queue(950, 'KeyW', true)
  const steps = []
  c.advance(1000, (_, s) => steps.push(s.z))
  assert.equal(steps.length, 12)
  assert.equal(steps.filter(Boolean).length, 7)
  assert.equal(c.diagnostics().skipped, 108)
  c.queue(899, 'KeyW', false)
  c.advance(1010, (_, s) => assert.equal(s.z, 0))
  assert.equal(c.diagnostics().late, 1)
})
test('An 8 kHz coalesced turn keeps intermediate headings and rejects a warp', () => {
  const c = playClock(),
    look = mouseLook()
  c.reset(0, view)
  let yaw = 0
  const packets = Array.from({ length: 800 }, (_, i) => ({
    timeStamp: (i + 1) / 8,
    movementX: 1,
    movementY: 0,
  }))
  packets.splice(360, 0, { timeStamp: 45, movementX: 1500, movementY: -700 })
  look.read({ getCoalescedEvents: () => packets }, 0.00205, (time, dx, dy, s) => {
    yaw -= dx * s
    c.queue(time, 'look', yaw, -dy * s)
  })
  assert.equal(c.diagnostics().pending, 12)
  let i = 0
  c.advance(100, (_, state) => {
    assert(Math.abs(state.yaw + 0.00205 * Math.floor((++i * 800) / 12)) < 1e-8)
    assert(!state.pitch)
  })
  assert.equal(i, 12)
  assert.equal(look.diagnostics().total, 1)
})
test('A confirmed large sample only enters the simulation once', () => {
  const c = playClock(),
    look = mouseLook()
  c.reset(0, view)
  let x = 0
  const apply = (t, dx) => c.queue(t, 'look', (x += dx), 0)
  for (const [timeStamp, movementX] of [
    [5, 210],
    [10, 230],
    [20, 1],
  ])
    look.read({ timeStamp, movementX, movementY: 0 }, 0.00205, apply)
  const actual = []
  c.advance(25, (_, s) => actual.push(s.yaw))
  assert.deepEqual(actual, [0, 440, 441])
})
