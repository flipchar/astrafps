import { washMixer, swipeMixer } from './audio.js'
import { swipeStudy } from './swipe-study.js'
for (const hz of [30, 60, 120])
  test('Fang warning and dodge at ' + hz + ' Hz', () => {
    const events = swipeStudy(hz)
    assert.deepEqual(
      events.map((a) => a.id),
      ['inhale', 'talons', 'hurt', 'inhale', 'talons', 'hurt'],
    )
    for (const i of [0, 3]) {
      const gap = events[i + 1].t - events[i].t
      assert.ok(gap >= 0.23 && gap <= 0.3)
      assert.equal(events[i + 1].t, events[i + 2].t)
      assert.equal(events[i].hand, i === 0 ? -1 : 1)
    }
    assert.deepEqual(
      swipeStudy(hz, true).map((a) => a.id),
      ['inhale'],
    )
  })
test('A pack cannot mask the opposite side or silence contact', () => {
  const ctx = { currentTime: 0 },
    played = []
  const mix = swipeMixer(ctx, { inhale: 'in', talons: 'out', play: (...a) => played.push(a) }, {})
  const center = { x: 0, z: 0 }
  for (let i = 0; i < 80; i++) mix('inhale', -1, { x: -2, z: 0 }, center, 0)
  mix('inhale', -1, { x: 2, z: 0 }, center, 0)
  mix('talons', -1, { x: -2, z: 0 }, center, 0)
  assert.deepEqual(
    played.map((a) => [a[0], a[4]]),
    [
      ['in', -0.87],
      ['in', 0.87],
      ['out', -0.87],
    ],
  )
  ctx.currentTime = 0.25
  mix('inhale', -1, { x: -2, z: 0 }, center, Math.PI)
  assert.ok(played.at(-1)[4] > 0.85)
})
test('Wet combat selects one contact per class, expires on restart and respects facing', () => {
  const heard = [],
    ctx = { currentTime: 0 },
    bus = {}
  const mixer = washMixer(
    ctx,
    { splash: 'impact', bowWave: 'ram', wade: 'foot', play: (...a) => heard.push(a) },
    bus,
  )
  const listener = { x: 0, z: 0, y: 1.65 }
  const emit = () => {
    for (let i = 0; i < 80; i++) {
      const pos = { x: 10, z: 1 }
      mixer.add(pos, listener, 0.55, 'foot')
      mixer.add(pos, listener, 1.38, 'charge')
      mixer.add(pos, listener, 0.85)
    }
    mixer.add({ x: -2, z: 0 }, listener, 2.4)
    mixer.flush(listener, 0)
  }
  emit()
  assert.deepEqual(
    heard.map((a) => a[0]),
    ['impact', 'foot', 'ram'],
  )
  assert.ok(heard[0][4] < -0.8 && heard[1][4] > 0.8 && heard[2][4] > 0.8)
  ctx.currentTime = 0.04
  emit()
  assert.equal(heard.length, 3)
  ctx.currentTime = 0.09
  emit()
  assert.equal(heard.length, 5)
  ctx.currentTime = 0.24
  mixer.add({ x: -2, z: 0 }, listener, 1)
  mixer.flush(listener, Math.PI)
  assert.ok(heard.at(-1)[4] > 0.8)
  ctx.currentTime = 0.54
  mixer.add({ x: 1, z: 0 }, listener, 1)
  mixer.flush({ ...listener }, 0)
  mixer.add({ x: 0, y: 30, z: 0 }, listener, 1)
  mixer.flush(listener, 0)
  assert.equal(heard.length, 6)
})
import { voices } from './voices.js'
import test from 'node:test'
import assert from 'node:assert/strict'
for (const sampleRate of [44100, 48000]) {
  test('procedural effects have usable levels at ' + sampleRate, () => {
    const bank = voices({
      sampleRate,
      createBuffer: (c, n) => {
        const a = Array.from({ length: c }, () => new Float32Array(n))
        a.getChannelData = (i) => a[i]
        return a
      },
    })
    const signatures = new Set()
    for (const sound of [
      ...bank.calls,
      ...bank.deaths,
      bank.shellBreak,
      bank.rush,
      bank.lift,
      bank.step,
      bank.water,
      bank.metal,
      bank.ice,
      bank.flight,
      bank.behind,
      bank.splash,
      bank.wade,
      bank.bowWave,
      bank.inhale,
      bank.talons,
    ]) {
      for (const a of sound) {
        let peak = 0,
          power = 0
        for (const x of a) {
          power += x * x
          peak = Math.max(peak, Math.abs(x))
        }
        assert(peak < 1 && peak > 0.12, 'peak ' + peak)
        assert(Math.sqrt(power / a.length) > 0.031)
        signatures.add(peak)
      }
    }
    assert.equal(signatures.size, 28)
  })
}
