// Simulation follows the browser's monotonic clock. A display frame can
// present zero or many ticks. Only the renderer uses the newest view early.
export const tickRate = 120
const step = 1 / tickRate
const epsilon = 1e-6
export function playClock(command = () => {}) {
  const keys = new Set()
  const pending = []
  const state = {}
  let fraction = 0
  let origin, tick, yaw, pitch, skipped, late, lastBatch, peakBatch
  function reset(now, view) {
    origin = now
    fraction = 0
    tick = skipped = late = lastBatch = peakBatch = 0
    yaw = view.yaw
    pitch = view.pitch
    pending.length = 0
    keys.clear()
    Object.assign(state, { yaw, pitch, x: 0, z: 0, shoot: false, jump: false, dash: false })
    clearTaps()
  }
  function clearTaps() {
    state.tap = state.airburst = state.dashTap = state.jumpTap = state.useTap = false
  }
  const elapsed = (time) => ((time - origin) * tickRate) / 1000
  function queue(time, code, a, b) {
    // Events delivered after a tick has already run go to the next tick.
    // Preserve dispatch order if timestamps repeat or move backwards.
    const prev = pending.at(-1)
    const raw = Math.ceil(elapsed(time) - epsilon)
    if (raw <= tick) late++
    const at = Math.max(tick + 1, prev?.at || 0, raw)
    // Keep at most one absolute look sample between buttons per tick,
    // even during an 8 kHz flick. The spike filter has already run.
    if (code === 'look' && prev?.at === at && prev.code === code) {
      prev.a = a
      prev.b = b
      return
    }
    pending.push({ at, code, a, b })
  }
  function advance(now, simulate) {
    const ticks = elapsed(now)
    const end = Math.floor(ticks + epsilon)
    fraction = Math.max(0, ticks - end) * step
    // Keep the 100 ms catch-up bound after tab stalls or shader compilation.
    if (end - tick > 12) {
      skipped += end - tick - 12
      tick = end - 12
    }
    lastBatch = 0
    let used = 0
    while (tick < end) {
      tick++
      lastBatch++
      clearTaps()
      let trigger, afterShot
      while (used < pending.length && pending[used].at <= tick) {
        const event = pending[used++],
          { code, a, b } = event
        if (code === 'look') {
          yaw = a
          pitch = b
        } else if (code === 'primary' || code === 'secondary') {
          if (code === 'primary') state.shoot = a
          if (a) {
            // A flick after a mouse-down in this same tick must not
            // rotate the first shot. Continuous fire resumes tracking.
            trigger ??= { yaw, pitch }
            if (code === 'primary') state.tap = true
            else state.airburst = true
          }
        } else if (code === 'weapon') {
          if (trigger) (afterShot ??= []).push(a)
          else command(a)
        } else {
          if (a) keys.add(code)
          else keys.delete(code)
          if (a && code === 'Space') state.jumpTap = true
          if (a && code.startsWith('Shift')) state.dashTap = true
          if (a && code === 'KeyE') state.useTap = true
        }
      }
      state.x = +keys.has('KeyD') - keys.has('KeyA')
      state.z = +keys.has('KeyS') - keys.has('KeyW')
      state.jump = keys.has('Space')
      state.dash = keys.has('ShiftLeft') || keys.has('ShiftRight')
      state.yaw = yaw
      state.pitch = pitch
      state.trigger = trigger
      simulate(step, state)
      if (afterShot) for (const slot of afterShot) command(slot)
    }
    if (used) pending.splice(0, used)
    peakBatch = Math.max(peakBatch, lastBatch)
    return state
  }
  function diagnostics() {
    return {
      tickRate,
      tick,
      skipped,
      late,
      lastBatch,
      peakBatch,
      pending: pending.length,
      simulatedYaw: state.yaw,
      simulatedPitch: state.pitch,
    }
  }
  return { reset, queue, advance, diagnostics, phase: () => fraction }
}
