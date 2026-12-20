// Work on individual pointer samples before summing a frame's motion.
// A flick can span thousands of counts, so never clamp the frame total.
export function mouseLook(seed) {
  let last = -Infinity,
    continuity = 42,
    lastSample = -Infinity,
    fastIntervals = 0,
    previousX = 0,
    previousY = 0,
    held = null
  const rejected = []
  // Capture relative movement only while playing. Start each block with
  // enough context to replay a flick even after the ring wraps mid-turn.
  const blocks = new Array(32)
  let head = -1,
    block = null
  if (seed) {
    last = seed.last ?? -Infinity
    lastSample = seed.lastSample ?? -Infinity
    ;({ continuity, fastIntervals, previousX, previousY, held } = seed)
    if (held) rejected.push(held)
    if (held?.pair) rejected.push(held)
  }
  function trace() {
    return Array.from({ length: Math.min(head + 1, blocks.length) }, (_, i) => {
      const { start, sensitivity, length, values } =
        blocks[(Math.max(0, head + 1 - blocks.length) + i) % blocks.length]
      return { start, sensitivity, values: Array.from(values.subarray(0, length)) }
    })
  }
  // Keep the frame boundary alongside device timestamps. A long render
  // frame may collect a large turn from entirely ordinary small packets.
  const capacity = 512,
    stride = 17
  const frames = new Float64Array(capacity * stride)
  let written = 0,
    frameX = 0,
    frameY = 0,
    frameSamples = 0,
    frameBatches = 0,
    framePeak = 0,
    rawPeak = 0,
    firstPacket = null,
    frameSensitivity = 0
  let previousFrame = null
  function clearFrame() {
    frameX = frameY = frameSamples = frameBatches = framePeak = rawPeak = frameSensitivity = 0
    firstPacket = null
  }
  function frame(now, input, camera) {
    const offset = (written++ % capacity) * stride
    frames[offset] = now
    frames[offset + 1] = previousFrame === null ? 0 : now - previousFrame
    frames[offset + 2] = frameSamples
    frames[offset + 3] = frameBatches
    frames[offset + 4] = frameX
    frames[offset + 5] = frameY
    frames[offset + 6] = framePeak
    frames[offset + 7] = total
    frames[offset + 8] = frameSensitivity
    frames[offset + 9] = rawPeak
    frames[offset + 10] = firstPacket === null ? 0 : lastSample - firstPacket
    frames[offset + 11] = input?.yaw ?? NaN
    frames[offset + 12] = input?.pitch ?? NaN
    frames[offset + 13] = camera?.rotation.y ?? NaN
    frames[offset + 14] = camera?.rotation.x ?? NaN
    frames[offset + 15] = camera?.rotation.z ?? NaN
    frames[offset + 16] = camera?.fov ?? NaN
    previousFrame = now
    clearFrame()
  }
  function timeline() {
    const result = []
    for (let i = Math.max(0, written - capacity); i < written; i++) {
      const offset = (i % capacity) * stride
      const [
        timeMs,
        dtMs,
        samples,
        batches,
        dx,
        dy,
        peakAccepted,
        rejectedTotal,
        sensitivity,
        peakRaw,
        spanMs,
        aimYaw,
        aimPitch,
        yaw,
        pitch,
        roll,
        fov,
      ] = frames.subarray(offset, offset + stride)
      result.push({
        timeMs,
        dtMs,
        samples,
        batches,
        dx,
        dy,
        peakAccepted,
        rejectedTotal,
        sensitivity,
        peakRaw,
        spanMs,
        ...(Number.isFinite(yaw) && Number.isFinite(aimYaw)
          ? { view: { aimYaw, aimPitch, yaw, pitch, roll, fov } }
          : {}),
      })
    }
    return result
  }
  // Browser timestamps may be rounded or batched. Report observed spacing,
  // never infer the device's configured polling rate from these intervals.
  const intervals = new Float32Array(512)
  let intervalCount = 0
  function spacing() {
    const bins = { backwards: 0, sameTime: 0, belowHalfMs: 0, below2Ms: 0, below10Ms: 0, longer: 0 }
    for (let i = 0; i < Math.min(intervalCount, intervals.length); i++) {
      const gap = intervals[i]
      if (gap < 0) bins.backwards++
      else if (!gap) bins.sameTime++
      else if (gap < 0.5) bins.belowHalfMs++
      else if (gap < 2) bins.below2Ms++
      else if (gap < 10) bins.below10Ms++
      else bins.longer++
    }
    return bins
  }
  // Keep the larger applied turns too. A report containing only rejected
  // packets cannot explain a camera jerk that made it through the filter.
  const turns = []
  let total = rejected.length,
    samples = 0,
    batches = 0,
    largestBatch = 0,
    peak = 0
  function reset() {
    block = null
    previousFrame = null
    clearFrame()
    last = lastSample = -Infinity
    continuity = 42
    fastIntervals = 0
    previousX = previousY = 0
    held = null
  }
  function read(event, sensitivity, apply) {
    const packets = event.getCoalescedEvents?.()
    const count = packets?.length || 1
    batches++
    samples += count
    largestBatch = Math.max(largestBatch, count)
    let dx = 0,
      dy = 0,
      recovered = false,
      biggest = 0
    for (const p of packets?.length ? packets : [event]) {
      const x = p.movementX,
        y = p.movementY,
        t = p.timeStamp
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(t)) continue
      if (!x && !y) continue
      // Flat rows of time, raw X/Y, applied X/Y and browser event number.
      // A confirmed flick credits the held motion on the confirming row.
      if (!seed && (!block || block.length === block.values.length || block.sensitivity !== sensitivity)) {
        const index = ++head % blocks.length
        block = blocks[index] = {
          values: blocks[index]?.values ?? new Float64Array(1024 * 6),
          length: 0,
          sensitivity,
          start: {
            last: Number.isFinite(last) ? last : null,
            lastSample: Number.isFinite(lastSample) ? lastSample : null,
            continuity,
            fastIntervals,
            previousX,
            previousY,
            held,
          },
        }
      }
      const row = block?.length
      if (block) {
        const a = block.values
        a[row] = t
        a[row + 1] = x
        a[row + 2] = y
        a[row + 3] = a[row + 4] = 0
        a[row + 5] = batches
        block.length += 6
      }
      const magnitude = Math.hypot(x, y)
      firstPacket ??= t
      rawPeak = Math.max(rawPeak, magnitude)
      frameSensitivity = sensitivity
      const startX = dx,
        startY = dy
      // Even at high DPI, a pair of near-instant screen-sized jumps
      // shouldn't confirm each other as a deliberate flick.
      // At high polling rates even a pair of 300-count samples can
      // turn the camera by 70 degrees in a quarter of a millisecond.
      // Allow more travel between samples spaced a millisecond apart.
      const gap = t - lastSample
      // Cadence and speed are independent. Keep a known high polling
      // cadence across a brief stall even if the player was turning fast.
      // An accepted slower sample below starts measuring cadence anew.
      const fastStream = fastIntervals === 4 && gap >= 0 && gap <= 100
      const fineTracking = (previousX ** 2 + previousY ** 2) * sensitivity ** 2 < 0.025 ** 2
      // Rejected motion after a stall can be followed by a compensating
      // warp. Keep the recent cadence until a real sample resumes motion.
      if (!fastStream && (gap < 0 || gap >= 2)) fastIntervals = 0
      if (Number.isFinite(gap)) intervals[intervalCount++ % intervals.length] = gap
      lastSample = t
      const burst = Math.min(900, (gap < 1 ? 0.41 : 0.72) / sensitivity)
      const ceiling = Math.min(2400, 3.8 / sensitivity)
      const dt = t - last
      // Stale velocity from before a delivery gap can make a single
      // aligned warp look like the tail of a flick. Expire the allowance
      // at the recent cadence, while still allowing slow frame batches.
      if (dt < 0 || dt > continuity) previousX = previousY = 0
      // Some browsers deliver only one aggregate per frame. Recover
      // a large leading packet if another substantial aligned one follows.
      if (held) {
        if (
          t >= held.time &&
          t - held.time <= Math.min(38, Math.max(continuity, 2.5 * held.gapMs)) &&
          (t - held.time >= 2 || Math.max(held.length, magnitude) <= burst) &&
          magnitude <= ceiling &&
          magnitude >=
            held.length *
              (held.pair || held.length * sensitivity > 1.25
                ? 0.72
                : held.length * sensitivity > 0.95
                  ? 0.65
                  : 0.32) &&
          // A modest first step can start a fast flick after fine aim.
          // Restore that step only. The larger packet still passes through
          // the usual acceleration check below and may itself need proof.
          magnitude <=
            held.length *
              (held.gapMs >= 2 && held.length <= Math.min(152, 0.32 / sensitivity)
                ? 3.2
                : accelerationLimit(magnitude * sensitivity)) &&
          x * held.x + y * held.y > 0.86 * magnitude * held.length
        ) {
          // A repeated warp can carry a few counts of actual motion.
          // Wait one more sample and keep both vectors intact for flicks.
          if (
            !held.pair &&
            // A stall can put copies in separate display frames. While
            // rapid sampling is still established, a repeated outlier
            // needs a third sample throughout the confirmation window.
            (gap < 2 || fastStream) &&
            magnitude * sensitivity > 0.18 &&
            Math.hypot(x - held.x, y - held.y) <= Math.max(2, held.length * 0.03)
          ) {
            held = {
              ...held,
              x,
              y,
              length: magnitude,
              time: t,
              gapMs: gap,
              batchSize: count,
              pair: true,
              firstX: held.x,
              firstY: held.y,
            }
            rejected.push(held)
            if (rejected.length > 12) rejected.shift()
            total++
            continue
          }
          const copies = held.pair ? 2 : 1
          // Older F8 snapshots only stored exact repeats.
          const firstX = held.pair ? (held.firstX ?? held.x) : 0
          const firstY = held.pair ? (held.firstY ?? held.y) : 0
          dx += held.x + firstX
          dy += held.y + firstY
          if (block) {
            block.values[row + 3] = held.x + firstX
            block.values[row + 4] = held.y + firstY
          }
          biggest = Math.max(biggest, held.length, held.pair ? Math.hypot(firstX, firstY) : 0)
          recovered = true
          previousX = held.x
          previousY = held.y
          rejected.length -= copies
          total -= copies
        }
        held = null
      }
      // Once we have a stream of closely spaced samples, even a smaller
      // isolated packet can stand out sharply during fine tracking. Use the
      // same next-sample confirmation as for a large turn. Keep the larger
      // floor for browsers that only supply one aggregate per display frame.
      // After fast movement and a pause, allow an ordinary frame-sized
      // reversal immediately. Bigger repeats still need confirmation.
      const limit =
        fastStream && (gap < 2 || fineTracking)
          ? Math.min(72, 0.105 / sensitivity)
          : Math.min(152, 0.32 / sensitivity)
      // A quick horizontal flick shouldn't give a vertical warp or a
      // sudden reversal a larger allowance. Only credit aligned motion.
      const projection = (x * previousX + y * previousY) / magnitude
      const aligned = projection > 0.86 * Math.hypot(previousX, previousY) ? projection : 0
      const acceleration = accelerationLimit(magnitude * sensitivity)
      // Credit acceleration only up to the same short-interval limit used
      // for confirmation. A warp can be parallel to an ongoing flick.
      const allowance = gap >= 0 && gap < 2 ? burst : ceiling
      if (magnitude > Math.max(limit, aligned * acceleration) || magnitude > allowance) {
        const record = {
          x,
          y,
          length: magnitude,
          time: t,
          gapMs: Number.isFinite(gap) ? gap : null,
          batchSize: count,
          threshold: Math.min(allowance, Math.max(limit, aligned * acceleration)),
          previousX,
          previousY,
        }
        if (magnitude <= allowance) held = record
        // Only accepted samples renew the previous flick's allowance.
        rejected.push(record)
        if (rejected.length > 12) rejected.shift()
        total++
        if (apply && (dx !== startX || dy !== startY)) apply(t, dx - startX, dy - startY, sensitivity)
        continue
      }
      fastIntervals = gap >= 0 && gap < 2 ? Math.min(4, fastIntervals + 1) : 0
      previousX = x
      if (gap >= 0 && Number.isFinite(gap)) continuity = Math.min(42, Math.max(5, gap * 2.5))
      biggest = Math.max(biggest, magnitude)
      last = t
      previousY = y
      dx += x
      dy += y
      if (apply) apply(t, dx - startX, dy - startY, sensitivity)
      if (block) {
        block.values[row + 3] += x
        block.values[row + 4] += y
      }
    }
    peak = Math.max(peak, biggest)
    frameSamples += count
    frameBatches++
    frameX += dx
    frameY += dy
    framePeak = Math.max(framePeak, biggest)
    if ((dx * dx + dy * dy) * sensitivity * sensitivity >= 0.15 * 0.15) {
      if (turns.length === 24) turns.shift()
      turns.push({ time: last, dx, dy, count, biggest, recovered })
    }
    return { dx, dy }
  }
  return {
    read,
    reset,
    frame,
    diagnostics: () => ({
      trace: trace(),
      frames: timeline(),
      pendingFrame: {
        dx: frameX,
        dy: frameY,
        samples: frameSamples,
        batches: frameBatches,
        peakAccepted: framePeak,
        sensitivity: frameSensitivity,
        peakRaw: rawPeak,
        spanMs: firstPacket === null ? 0 : lastSample - firstPacket,
      },
      total,
      rejected: [...rejected],
      turns: [...turns],
      samples,
      batches,
      largestBatch,
      recentIntervals: spacing(),
      peak,
    }),
  }
}

// For turns over 72 degrees in one packet, require a closer match to
// the speed of the flick. A single aligned jump can otherwise double it.
function accelerationLimit(radians) {
  return radians > 1.25 ? 1.4 : radians > 0.65 ? 1.95 : 3.2
}
