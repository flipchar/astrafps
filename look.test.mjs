import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mouseLook } from './look.js'
import { replayLook, turnFrames } from './replay-look.mjs'
const p = (movementX, movementY, timeStamp) => ({ movementX, movementY, timeStamp })
const s = 0.00205
test('a fast lead-in before a stall cannot validate duplicate jumps on either axis', () => {
  for (const interval of [0.125, 1]) {
    for (const [x, y] of [
      [20, 0],
      [0, -20],
      [16, 12],
    ]) {
      for (const sustained of [false, true]) {
        const m = mouseLook()
        for (let i = 0; i < 32; i++) {
          assert.deepEqual(m.read(p(x, y, i * interval), s), { dx: x, dy: y })
        }
        const t = 31 * interval + 25
        assert.deepEqual(m.read(p(x * 23, y * 23, t), s), { dx: 0, dy: 0 })
        m.frame(t)
        assert.deepEqual(m.read(p(x * 23 - 1, y * 23 + 1, t + 23), s), { dx: 0, dy: 0 })
        const k = sustained ? 21 : 1
        const end = m.read(p(x * k, y * k, t + 23 + (sustained ? 23 : interval)), s)
        assert.deepEqual(end, sustained ? { dx: 67 * x - 1, dy: 67 * y + 1 } : { dx: x, dy: y })
        assert.equal(replayLook(m.diagnostics().trace).changed, 0)
      }
    }
  }
})
test('duplicate jumps separated by two stalled frames cannot cause a 108 degree turn', () => {
  for (const interval of [0.125, 1]) {
    for (const gap of [6, 16, 23, 38]) {
      for (const flick of [false, true]) {
        const m = mouseLook()
        for (let i = 0; i < 32; i++) m.read(p(1, 0, i * interval), s)
        const t = 31 * interval + 25
        assert.equal(m.read(p(460, 0, t), s).dx, 0)
        m.frame(t)
        assert.equal(m.read(p(459, 1, t + gap), s).dx, 0)
        m.frame(t + gap)
        const result = m.read(p(flick ? 430 : 1, 0, t + gap + (flick ? gap : interval)), s)
        assert.deepEqual(result, flick ? { dx: 1349, dy: 1 } : { dx: 1, dy: 0 })
        assert.equal(m.diagnostics().total, flick ? 0 : 2)
        assert.equal(replayLook(m.diagnostics().trace).changed, 0)
      }
    }
  }
})
test('a short delivery stall between duplicate spikes does not confirm a 43 degree snap', () => {
  for (const gap of [2, 2.1, 4, 5]) {
    for (const flick of [false, true]) {
      const m = mouseLook()
      for (let i = 0; i < 32; i++) m.read(p(2, 0, i / 8), s)
      const applied = []
      const move = (e) => m.read(e, s, (_, x, y) => applied.push([x, y]))
      move(p(185, 0, 4))
      m.frame(4.05)
      move(p(184, -1, 4 + gap))
      m.frame(4.1 + gap)
      assert.deepEqual(applied, [])
      move(p(flick ? 181 : 2, 1, 4.125 + gap))
      assert.deepEqual(applied, flick ? [[550, 0]] : [[2, 1]])
      assert.equal(replayLook(m.diagnostics().trace).changed, 0)
    }
  }
})
test('slightly different repeat spikes need confirmation and retain both vectors on real turns', () => {
  for (const [gap, x] of [
    [0, 185],
    [0.125, 185],
    [1, 325],
  ]) {
    for (const flick of [false, true]) {
      const m = mouseLook()
      for (let i = 0; i < 32; i++) m.read(p(2, 0, i * gap), s)
      assert.deepEqual(m.read(p(x, 0, 32 * gap), s), { dx: 0, dy: 0 })
      assert.deepEqual(m.read(p(x - 1, 1, 33 * gap), s), { dx: 0, dy: 0 })
      const result = m.read(p(flick ? x : 2, 2, 34 * gap), s)
      assert.deepEqual(result, flick ? { dx: 3 * x - 1, dy: 3 } : { dx: 2, dy: 2 })
      assert.equal(m.diagnostics().total, flick ? 0 : 2)
      assert.equal(replayLook(m.diagnostics().trace).changed, 0)
    }
  }
})
test('duplicate spikes cannot validate each other, sustained flicks keep all counts', () => {
  for (const [gap, x] of [
    [0, 185],
    [0.125, 185],
    [1, 325],
  ]) {
    for (const sustained of [false, true]) {
      const m = mouseLook()
      // Start a fresh trace block mid-confirmation after wrapping the ring.
      const n = 32768 - (sustained ? 2 : 1)
      for (let i = 0; i < n; i++) m.read(p(2, 0, i * gap), s)
      assert.equal(m.read(p(x, 0, n * gap), s).dx, 0)
      const applied = []
      const motion = m.read(
        { getCoalescedEvents: () => [p(x, 0, (n + 1) * gap), p(sustained ? x : 2, 0, (n + 2) * gap)] },
        s,
        (_, dx) => applied.push(dx),
      )
      assert.equal(motion.dx, sustained ? 3 * x : 2)
      assert.deepEqual(applied, [motion.dx])
      assert.equal(m.diagnostics().total, sustained ? 0 : 2)
      assert.equal(replayLook(m.diagnostics().trace).changed, 0)
    }
  }
})
test('a rejected jump after a stall cannot lower protection against a return jump', () => {
  for (const interval of [0, 0.125, 1]) {
    for (const returnX of [0, 145]) {
      const m = mouseLook()
      for (let i = 0; i < 32; i++) m.read(p(3, 0, i * interval), s)
      const t = 31 * interval + 46
      m.read(p(0, 145, t), s)
      const pair = [p(returnX, returnX ? 0 : -145, t + interval), p(2, 1, t + 2 * interval)]
      assert.deepEqual(m.read({ getCoalescedEvents: () => pair }, s), { dx: 2, dy: 1 })
      assert.equal(m.diagnostics().total, 2)
      assert.equal(replayLook(m.diagnostics().trace).changed, 0)
    }
  }
})
test('brief stalls retain spike protection on the first packet of a high-rate stream', () => {
  for (const hz of [1000, 8000]) {
    for (const flick of [false, true]) {
      const m = mouseLook()
      const t = 31000 / hz + 37
      for (let i = 0; i < 32; i++) m.read(p(3, 0, (i * 1000) / hz), s)
      assert.deepEqual(m.read(p(0, 145, t), s), { dx: 0, dy: 0 })
      const follow = m.read(p(0, flick ? 130 : 2, t + 1000 / hz), s)
      assert.deepEqual(follow, { dx: 0, dy: flick ? 275 : 2 })
      assert.equal(m.diagnostics().total, flick ? 0 : 1)
      assert.equal(replayLook(m.diagnostics().trace).changed, 0)
    }
  }
  const slow = mouseLook()
  for (let i = 0; i < 32; i++) slow.read(p(3, 0, i * 8), s)
  assert.equal(slow.read(p(0, 145, 285), s).dy, 145)
})
test('a 100 ms stall preserves a diagonal flick but drops an embedded warp across browser batches', () => {
  for (const hz of [125, 1000, 8000]) {
    const m = mouseLook()
    m.frame(0)
    const count = Math.floor(hz / 10)
    const packets = Array.from({ length: count }, (_, i) => p(800 / count, -400 / count, (i * 1000) / hz))
    packets.splice(count / 2, 0, p(1200, -600, ((count / 2 - 0.5) * 1000) / hz))
    for (let i = 0; i < packets.length; i += 7)
      m.read({ getCoalescedEvents: () => packets.slice(i, i + 7) }, s)
    m.frame(100)
    m.read(p(1, 1, 104), s)
    m.frame(108)
    const d = m.diagnostics()
    const [frame] = turnFrames({ ...d, sensitivity: s / 2, captureTimeMs: 140 })
    assert(frame.peakRaw > 150)
    assert.equal(d.total, 1)
    assert.equal(frame.frameMs, 100)
    assert.equal(frame.msAgo, 40)
    assert.equal(frame.samples, count + 1)
    assert.equal(frame.yaw, -93.97)
    assert.equal(frame.pitch, 46.98)
    assert(frame.peakSample < 9)
    assert.equal(replayLook(d.trace).changed, 0)
  }
})
test('F8 replays an 8 kHz flick across a wrapped buffer with its first sample pending', () => {
  const m = mouseLook()
  for (let i = 0; i < 1023; i++) m.read(p(1, 0, i / 8), s)
  m.read(p(100, 0, 1023 / 8), s)
  m.read(p(105, 0, 128), s)
  for (let i = 1025; i < 32769; i++) m.read(p(1, 0, i / 8), s)
  const trace = JSON.parse(JSON.stringify(m.diagnostics().trace))
  const result = replayLook(trace)
  assert.equal(trace.length, 32)
  assert.equal(result.samples, 31745)
  assert.equal(result.dx, 31744 + 205)
  assert.equal(result.changed, 0)
})
test('mouse replay preserves browser batches, sensitivity and capture resets', () => {
  const m = mouseLook()
  m.read({ getCoalescedEvents: () => [p(3, 1, 0), p(900, 0, 1), p(2, 2, 2)] }, s)
  m.read(p(400, 0, 10), s)
  m.reset()
  m.read(p(400, 0, 18), s / 2)
  const trace = JSON.parse(JSON.stringify(m.diagnostics().trace))
  const result = replayLook(trace)
  assert.equal(result.changed, 0)
  assert.equal(result.largest[0].samples, 3)
  assert.deepEqual([result.dx, result.dy], [5, 3])
  trace[0].values[3] += 1
  assert.equal(replayLook(trace).changed, 1)
})
for (const hz of [1000, 8000]) {
  test('fine tracking rejects an isolated 15 degree turn at ' + hz + 'Hz but preserves a flick', () => {
    const m = mouseLook()
    let time = 0
    const tick = (x, y) => p(x, y, (time += 1000 / hz))
    for (let i = 0; i < 8; i++) m.read(tick(2, 1), s)
    assert.deepEqual(m.read({ getCoalescedEvents: () => [tick(1, 2), tick(-95, 90), tick(3, -1)] }, s), {
      dx: 4,
      dy: 1,
    })
    assert.equal(m.diagnostics().total, 1)
    assert.equal(m.read(tick(100, 0), s).dx, 0)
    assert.equal(m.read(tick(110, 0), s).dx, 210)
    assert.equal(m.diagnostics().total, 1)
    time += 8
    assert.equal(m.read(tick(-136, 0), s).dx, -136)
  })
}
test('F8 separates accumulated motion in a slow frame from a single large packet', () => {
  const m = mouseLook()
  for (let i = 0; i < 600; i++) m.frame(i * 5)
  for (let j = 0; j < 10; j++)
    m.read(
      { getCoalescedEvents: () => Array.from({ length: 80 }, (_, i) => p(2, 0, 2995 + 10 * j + i / 8)) },
      s,
    )
  m.frame(3095)
  m.read(p(3, -1, 3096), s)
  const d = m.diagnostics()
  assert.equal(d.frames.length, 512)
  assert.deepEqual(d.frames.at(-1), {
    timeMs: 3095,
    dtMs: 100,
    samples: 800,
    batches: 10,
    dx: 1600,
    dy: 0,
    peakAccepted: 2,
    peakRaw: 2,
    spanMs: 99.875,
    sensitivity: s,
    rejectedTotal: 0,
  })
  assert.equal(d.pendingFrame.dx, 3)
  m.reset()
  m.frame(7000)
  assert.equal(m.diagnostics().frames.at(-1).dtMs, 0)
  assert.equal(m.diagnostics().frames.at(-1).samples, 0)
})
test('reports preserve burst context across batches without counting time spent unlocked', () => {
  const m = mouseLook()
  m.read(p(2, -1, 0), s)
  m.read({ getCoalescedEvents: () => [p(900, 400, 0.125), p(4, 1, 0.125), p(2, 1, 1.125)] }, s)
  m.reset()
  m.read(p(1, 1, 2000), s)
  const d = m.diagnostics()
  assert.deepEqual(d.recentIntervals, {
    backwards: 0,
    sameTime: 1,
    belowHalfMs: 1,
    below2Ms: 1,
    below10Ms: 0,
    longer: 0,
  })
  const [warp] = d.rejected
  assert.deepEqual([warp.previousX, warp.previousY, warp.gapMs, warp.batchSize], [2, -1, 0.125, 3])
  for (let i = 1; i <= 600; i++) m.read(p(1, 0, 2000 + 8 * i), s)
  assert.equal(m.diagnostics().recentIntervals.below10Ms, 512)
  assert.equal(m.diagnostics().recentIntervals.sameTime, 0)
})
test('a fast lead-in cannot authorize a same-direction burst at high polling rates', () => {
  for (const [gap, jump] of [
    [0.125, 300],
    [1, 420],
  ]) {
    const m = mouseLook()
    const lead = gap < 1 ? [145] : [145, 235]
    const packets = [...lead, jump, jump, 138].map((x, i) => p(x, 0, i * gap))
    assert.equal(m.read({ getCoalescedEvents: () => packets }, s).dx, lead.reduce((x, y) => x + y) + 138)
    assert.equal(m.diagnostics().total, 2)
  }
})
test('a single aligned 109 degree jump cannot double a sustained fast turn', () => {
  for (const end of [460, 910]) {
    const m = mouseLook()
    const packets = [145, 420, 495, 930, end].map((x, i) => p(x, 0, i * 8))
    const { dx } = m.read({ getCoalescedEvents: () => packets }, s)
    assert.equal(dx, 1060 + end + (end === 910 ? 930 : 0))
    assert.equal(m.diagnostics().total, end === 910 ? 0 : 1)
  }
})
test('a pause expires flick velocity but a continued turn still recovers', () => {
  for (const [lead, interval, pause, warp] of [
    [[145, 420, 495], 8, 37, 680],
    [[64, 125, 155], 0.125, 7, 310],
    [[85, 145, 270], 1, 10, 470],
  ]) {
    for (const resume of [false, true]) {
      const m = mouseLook()
      const batch = lead.map((x, i) => p(x, 0, i * interval))
      assert.equal(
        m.read({ getCoalescedEvents: () => batch }, s).dx,
        lead.reduce((a, b) => a + b),
      )
      const t = batch.at(-1).timeStamp + pause
      assert.equal(m.read(p(warp, 0, t), s).dx, 0)
      assert.equal(m.read(p(resume ? warp : 3, 0, t + 8), s).dx, resume ? warp * 2 : 3)
      assert.equal(m.diagnostics().total, resume ? 0 : 1)
    }
  }
})
test('a delayed browser event can still deliver a sustained turn', () => {
  const m = mouseLook()
  let dx = 0
  for (const [x, t] of [
    [145, 0],
    [420, 8],
    [495, 16],
  ])
    dx += m.read(p(x, 0, t), s).dx
  assert.equal(dx, 1060)
})
test('paired smaller jumps are rejected across frame boundaries at high polling rates', () => {
  for (const [interval, jump] of [
    [0.125, 300],
    [1, 485],
  ]) {
    const m = mouseLook()
    m.read(p(3, -1, 0), s)
    assert.equal(m.read(p(jump, 20, interval), s).dx, 0)
    const batch = [p(jump, 20, interval * 2), p(5, 1, interval * 3)]
    assert.deepEqual(m.read({ getCoalescedEvents: () => batch }, s), { dx: 5, dy: 1 })
    assert.equal(m.diagnostics().total, 2)
  }
})
test('a large bad sample cannot ride along with a much smaller deliberate turn', () => {
  const m = mouseLook()
  m.read(p(1240, 0, 0), s)
  assert.equal(m.read(p(420, 0, 8), s).dx, 0)
  assert.equal(m.read(p(370, 0, 16), s).dx, 790)
  const d = m.diagnostics()
  assert.equal(d.peak, 420)
  assert.equal(d.total, 1)
  assert.deepEqual(d.turns, [{ time: 16, dx: 790, dy: 0, count: 1, biggest: 420, recovered: true }])
  for (let i = 0; i < 80; i++) m.read(p(120, 0, 17 + i), s)
  assert.equal(m.diagnostics().turns.length, 24)
})
test('duplicate sub-millisecond warps cannot validate one another', () => {
  const m = mouseLook()
  const packets = [p(3, 1, 0), p(1140, 300, 1), p(1140, 300, 1.125), p(4, 2, 1.25)]
  assert.deepEqual(m.read({ getCoalescedEvents: () => packets }, s), { dx: 7, dy: 3 })
  assert.equal(m.diagnostics().total, 2)
  assert.equal(m.diagnostics().largestBatch, 4)
})
test('an aligned warp during a flick is discarded, long frame turns survive', () => {
  const m = mouseLook()
  const packets = [p(120, 0, 1), p(240, 0, 2), p(690, 0, 3), p(205, 0, 4)]
  assert.equal(m.read({ getCoalescedEvents: () => packets }, s).dx, 565)
  m.reset()
  m.read(p(640, 0, 100), s)
  assert.equal(m.read(p(610, 0, 116), s).dx, 1250)
})
test('a fast turn does not mask a vertical warp or reversal', () => {
  for (const [x, y] of [
    [0, 570],
    [300, 330],
    [-550, 0],
  ]) {
    const m = mouseLook()
    const packets = [p(120, 0, 1), p(240, 0, 2), p(x, y, 3), p(214, 1, 4)]
    assert.deepEqual(m.read({ getCoalescedEvents: () => packets }, s), { dx: 574, dy: 1 })
    assert.equal(m.diagnostics().total, 1)
  }
})
test('a stream of corrupt samples cannot extend an old flick', () => {
  const m = mouseLook()
  m.read(p(140, 0, 0), s)
  m.read(p(280, 0, 8), s)
  for (let i = 9; i < 80; i++) m.read(p(32767, 0, i), s)
  assert.equal(m.read(p(760, 0, 80), s).dx, 0)
  assert.equal(m.read(p(1, 0, 81), s).dx, 1)
})
test('an intentional fast reversal is recovered across frames', () => {
  const m = mouseLook()
  m.read(p(140, 0, 0), s)
  m.read(p(280, 0, 8), s)
  assert.equal(m.read(p(-300, 0, 16), s).dx, 0)
  assert.equal(m.read(p(-264, 0, 24), s).dx, -564)
  assert.equal(m.diagnostics().total, 0)
})
test('a pointer warp between normal samples changes neither axis', () => {
  const m = mouseLook()
  const before = p(2, -3, 1),
    warp = p(1380, -700, 2),
    after = p(4, 1, 3)
  assert.deepEqual(m.read({ getCoalescedEvents: () => [before, warp, after] }, s), { dx: 6, dy: -2 })
  assert.equal(m.diagnostics().total, 1)
})
for (const hz of [125, 1000, 8000])
  test('full flick distance at ' + hz + 'Hz', () => {
    const m = mouseLook()
    const samples = Array.from({ length: hz * 0.2 }, (_, i) => p(30000 / hz, 0, (i * 1000) / hz))
    let dx = 0
    for (let i = 0; i < samples.length; i += 48)
      dx += m.read({ getCoalescedEvents: () => samples.slice(i, i + 48) }, s).dx
    assert.equal(dx, 6000)
    assert.equal(m.diagnostics().total, 0)
  })
test('unconfirmed movement never leaks across focus or long gaps', () => {
  const m = mouseLook()
  assert.equal(m.read(p(400, 0, 10), s).dx, 0)
  m.reset()
  assert.equal(m.read(p(400, 0, 11), s).dx, 0)
  assert.equal(m.read(p(400, 0, 115), s).dx, 0)
  assert.equal(m.read(p(-4, 0, 119), s).dx, -4)
})
test('single events retain precision and repeated device errors stay bounded', () => {
  const m = mouseLook()
  assert.equal(m.read(p(-0.52, 0, 1), s).dx, -0.52)
  for (let i = 0; i < 100; i++) assert.equal(m.read(p(32767, 0, i + 2), s).dx, 0)
  assert.equal(m.diagnostics().rejected.length, 12)
})
