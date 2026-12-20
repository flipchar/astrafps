import { mouseLook } from './look.js'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export function replayLook(trace) {
  if (!Array.isArray(trace)) throw Error('This report predates mouse sample capture.')
  let samples = 0,
    changed = 0,
    dx = 0,
    dy = 0
  const turns = new Map()
  for (const { start, sensitivity, values } of trace) {
    const filter = mouseLook(start)
    if (values.length % 6 || !(sensitivity > 0)) throw Error('Invalid mouse trace')
    for (let i = 0; i < values.length; i += 6) {
      const [timeStamp, movementX, movementY, oldX, oldY, batch] = values.slice(i, i + 6)
      const now = filter.read({ timeStamp, movementX, movementY }, sensitivity)
      samples++
      if (now.dx !== oldX || now.dy !== oldY) changed++
      dx += now.dx
      dy += now.dy
      let event = turns.get(batch)
      if (!event) {
        event = { batch, timeStamp, samples: 0, peak: 0, raw: [0, 0], recorded: [0, 0], replayed: [0, 0] }
        turns.set(batch, event)
      }
      event.samples++
      const degrees = (-sensitivity * 180) / Math.PI
      event.peak = Math.max(event.peak, Math.hypot(movementX, movementY) * -degrees)
      event.raw[0] += movementX * degrees
      event.raw[1] += movementY * degrees
      event.recorded[0] += oldX * degrees
      event.recorded[1] += oldY * degrees
      event.replayed[0] += now.dx * degrees
      event.replayed[1] += now.dy * degrees
    }
  }
  const score = (e) => Math.max(e.peak, Math.hypot(...e.recorded), Math.hypot(...e.replayed))
  const largest = [...turns.values()].sort((a, b) => score(b) - score(a)).slice(0, 12)
  return { samples, changed, dx, dy, largest }
}

// A busy frame may contain hundreds of small packets. Show delivered motion
// separately from the largest browser events. RAF times are not device times.
export function turnFrames({ frames = [], captureTimeMs, sensitivity }) {
  const scale = (f) => ((f.sensitivity || sensitivity) * 180) / Math.PI
  const size = (f) => Math.hypot(f.dx, f.dy) * scale(f)
  const rounded = (n) => +n.toFixed(2)
  return frames
    .filter((f) => size(f) > 0)
    .sort((a, b) => size(b) - size(a))
    .slice(0, 12)
    .map((f) => ({
      msAgo: Math.round(captureTimeMs - f.timeMs),
      frameMs: rounded(f.dtMs),
      samples: f.samples,
      events: f.batches,
      spanMs: f.spanMs == null ? null : rounded(f.spanMs),
      yaw: rounded(-f.dx * scale(f)),
      pitch: rounded(-f.dy * scale(f)),
      peakRaw: f.peakRaw == null ? null : rounded(f.peakRaw * scale(f)),
      peakSample: rounded(f.peakAccepted * scale(f)),
    }))
}

// Compare consecutive presented frames, excluding pause and lock changes.
// Aim and camera angles are both unwrapped, so a large turn stays visible.
export function cameraSteps({ frames = [], captureTimeMs }) {
  const steps = []
  const degrees = (value) => +((value * 180) / Math.PI).toFixed(3)
  for (let i = 1; i < frames.length; i++) {
    const f = frames[i],
      a = frames[i - 1].view,
      b = f.view
    if (!a || !b || !f.dtMs) continue
    const yaw = b.aimYaw - a.aimYaw,
      pitch = b.aimPitch - a.aimPitch
    steps.push({
      msAgo: Math.round(captureTimeMs - f.timeMs),
      frameMs: +f.dtMs.toFixed(2),
      aimYaw: degrees(yaw),
      aimPitch: degrees(pitch),
      extraYaw: degrees(b.yaw - a.yaw - yaw),
      extraPitch: degrees(b.pitch - a.pitch - pitch),
      roll: degrees(b.roll - a.roll),
      zoom: +(b.fov - a.fov).toFixed(2),
    })
  }
  const size = (s) => Math.hypot(s.extraYaw, s.extraPitch, s.roll)
  return steps.sort((a, b) => size(b) - size(a)).slice(0, 12)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const report = JSON.parse(await readFile(process.argv[2], 'utf8'))
  const { largest, ...result } = replayLook(report.mouse.trace)
  console.log(result)
  const camera = cameraSteps(report.mouse)
  if (camera.length) {
    console.log('Largest camera offsets between frames in degrees, alongside aim changes')
    console.table(camera)
  }
  const frames = turnFrames(report.mouse)
  if (frames.length) {
    console.log(
      'Largest rendered turns in degrees before pitch limits (older reports use capture sensitivity)',
    )
    console.table(frames)
  }
  console.log('Largest browser events in degrees (yaw / pitch before pitch limits)')
  const fmt = (v) => v.map((n) => n.toFixed(2)).join(' / ')
  console.table(
    largest.map(({ batch, timeStamp, samples, peak, raw, recorded, replayed }) => ({
      batch,
      msAgo: Math.round(report.mouse.captureTimeMs - timeStamp),
      samples,
      peak: peak.toFixed(2),
      raw: fmt(raw),
      recorded: fmt(recorded),
      replayed: fmt(replayed),
    })),
  )
}
