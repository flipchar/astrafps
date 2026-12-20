import { voices } from './voices.js'
let ambience, leaps, arrival, waterSounds, swipes
let nextRift = 0
let bank,
  lastDeath = -1,
  lastHit = -1,
  callTime = 0
let ctx,
  master,
  music,
  fuzz,
  next,
  beat = 0,
  directional,
  impulse,
  delaySend
export function mix() {
  if (!ctx) return
  master.gain.value = document.querySelector('#sfx').value * 0.006
  music.gain.value = document.querySelector('#music').value * 0.003
}
export function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    bank = voices(ctx)
    master = ctx.createGain()
    music = ctx.createGain()
    let comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -12
    comp.ratio.value = 7
    // A very short diffuse tail keeps the initial transient dry.
    impulse = ctx.createConvolver()
    const room = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 0.73), ctx.sampleRate)
    for (let i = 0; i < 2; i++) {
      const channel = room.getChannelData(i)
      for (let j = 0; j < channel.length; j++)
        channel[j] = j < ctx.sampleRate * 0.036 ? 0 : (Math.random() * 2 - 1) * (1 - j / channel.length) ** 3
    }
    impulse.buffer = room
    delaySend = ctx.createGain()
    delaySend.gain.value = 0.164
    master.connect(delaySend)
    delaySend.connect(impulse)
    impulse.connect(comp)
    master.connect(comp)
    music.connect(comp)
    // Keep quiet cues linear. Roll transient peaks smoothly below full scale.
    const limiter = ctx.createWaveShaper()
    const trim = ctx.createGain()
    trim.gain.value = 0.25
    limiter.curve = Float32Array.from({ length: 8193 }, (_, i) => {
      const x = (i - 4096) / 1024
      return Math.abs(x) <= 0.62 ? x : Math.sign(x) * (0.62 + 0.335 * Math.tanh((Math.abs(x) - 0.62) / 0.335))
    })
    comp.connect(trim).connect(limiter).connect(ctx.destination)
    fuzz = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    let a = fuzz.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    ambience = locations()
    leaps = leapMixer(ctx, bank, master)
    waterSounds = washMixer(ctx, bank, master)
    swipes = swipeMixer(ctx, bank, master)
    mix()
  }
  ctx.resume()
  next = ctx.currentTime
}
export function quiet() {
  ctx?.suspend()
}
function tone(type, f, end, dur, volume, t = ctx.currentTime, bus = directional || master) {
  let node,
    source,
    g = ctx.createGain()
  if (type === 'noise') {
    source = ctx.createBufferSource()
    source.buffer = fuzz
    node = ctx.createBiquadFilter()
    node.type = 'lowpass'
    source.connect(node)
  } else {
    source = node = ctx.createOscillator()
    source.type = type
  }
  node.frequency.setValueAtTime(f, t)
  node.frequency.exponentialRampToValueAtTime(end, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.linearRampToValueAtTime(volume, t + 0.003)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  node.connect(g)
  g.connect(bus)
  source.start(t)
  source.stop(t + dur)
}
export function swipeMixer(ctx, bank, master) {
  // Keep the opposite flank audible when several Fangs arrive together.
  const next = new Float64Array(8)
  return (event, hand, origin, listener, yaw) => {
    const x = origin.x - listener.x,
      z = origin.z - listener.z
    const d = Math.max(0.01, Math.hypot(x, z))
    const side = (Math.cos(yaw) * x - Math.sin(yaw) * z) / d
    const rear = Math.sin(yaw) * x + Math.cos(yaw) * z > 0.35 * d
    const hit = event === 'talons'
    const lane = (hit ? 4 : 0) + (side < -0.5 ? 0 : side > 0.5 ? 1 : rear ? 2 : 3)
    if (ctx.currentTime < next[lane]) return
    next[lane] = ctx.currentTime + (hit ? 0.095 : 0.19)
    const pan = 0.87 * side + hand * (1 - Math.abs(side)) * (rear ? -0.11 : 0.11)
    const pitch = (rear ? 0.85 : 1.04) + hand * 0.037
    bank.play(bank[event], master, hit ? 0.84 : rear ? 0.86 : 0.71, pitch, pan)
    if (!hit && rear) bank.play(bank.inhale, master, 0.46, 1.51, pan, 0.058)
  }
}
export function sound(event, w, origin, listener, yaw = 0, surface) {
  if (!ctx) return
  // Pellet hits and chain reactions can all arrive on one tick. Suppress
  // duplicate sounds before allocating oscillators or spatial buses.
  if (event === 'hit') {
    if (ctx.currentTime - lastHit < 0.022) return
    lastHit = ctx.currentTime
  }
  if ((event === 'kill' || event === 'collapse') && w !== 5 && ctx.currentTime - lastDeath <= 0.055) return
  if (event === 'inhale' || event === 'talons') return swipes(event, w, origin, listener, yaw)
  if (event === 'wash') return waterSounds.add(origin, listener, w, surface)
  // A whole district can wake on one tick. Choose the closest arrival
  // before making any panners, giving a boss precedence over its guards.
  if (event === 'alert' && origin && listener) {
    if (ctx.currentTime < nextRift && w !== 5) return
    const rank = w === 5 ? -1 : (origin.x - listener.x) ** 2 + (origin.z - listener.z) ** 2
    if (!arrival || rank < arrival.rank) arrival = { rank, w, origin, listener }
    return
  }
  if (
    origin &&
    listener &&
    [
      'toll',
      'weave',
      'awaken',
      'tideStop',
      'tideBeat',
      'boneChime',
      'taut',
      'silkBreak',
      'ratchet',
      'slag',
      'unseal',
      'bind',
      'deflect',
      'shieldPing',
      'shieldReply',
      'primeVenom',
      'reflect',
      'shellGuard',
      'puncture',
      'fork',
      'soulHit',
      'offering',
      'shatterWard',
      'draw',
      'bowLift',
      'bank',
      'loose',
      'brace',
      'salute',
      'detonate',
      'spool',
      'ionize','surge','surgeLift',
      'whirl',
      'shriek',
      'bound',
      'claws',
      'rake',
      'breakVault',
      'dropClaws',
      'plunge',
      'reed',
      'pluck',
      'thunder',
      'fluxPulse',
      'fluxCatch',
      'fluxBreak',
      'jet',
      'rainReady',
      'rift',
      'snarl',
      'unsheathe',
      'sickle',
      'hatch',
      'prime',
      'sting',
      'rupture',
      'popMine',
      'crash',
      'cast',
      'chord',
      'resolve',
      'splinter',
      'refraction',
      'warn',
      'stampede',
      'buck',
      'clash',
      'breach',
      'burst',
      'spawn',
      'kill',
      'collapse',
      'erupt',
    ].includes(event)
  ) {
    const x = origin.x - listener.x,
      z = origin.z - listener.z,
      l = Math.hypot(x, z)
    const pan = ctx.createStereoPanner()
    const amount = ctx.createGain()
    amount.gain.value = Math.min(1, 10 / (6 + l))
    pan.pan.value = (0.87 * (Math.cos(yaw) * x - Math.sin(yaw) * z)) / Math.max(1, l)
    amount.connect(pan)
    pan.connect(master)
    directional = amount
    setTimeout(
      () => {
        amount.disconnect()
        pan.disconnect()
      },
      event === 'toll' ? 5000 : 1750,
    )
  }
  try {
    voice(event, w, surface)
  } finally {
    directional = null
  }
}
let footSide = 1
function voice(event, w, surface) {
  if (!ctx) return
  let now = ctx.currentTime
  switch (event) {
    case 'brace':
      for (const [i, t] of [0, 0.24, 0.44, 0.6, 0.72, 0.81].entries()) {
        tone('noise', 4600, 550, 0.14, 0.48, now + t)
        tone('triangle', 165 + i * 43, 90 + i * 37, 0.22, 0.35, now + t)
        tone('sine', 940 + i * 112, 940 + i * 112, 0.19, 0.085, now + t)
      }
      break
    case 'salute':
      tone('sine', 230, 37, 0.47, 0.86)
      tone('noise', 3600, 110, 0.48, 0.96)
      tone('triangle', 1250, 396, 0.92, 0.19, now + 0.03)
      break
    case 'incoming':
      tone('sine', 1830, 420, 0.58, 0.22)
      tone('sine', 1700, 398, 0.55, 0.12)
      tone('noise', 7400, 2200, 0.38, 0.16)
      break
    case 'detonate':
      tone('noise', 7600, 190, 0.9, 1.26)
      tone('sine', 139, 31, 0.81, 1)
      tone('triangle', 84, 34, 0.72, 0.46, now + 0.07)
      for (let i = 0; i < 6; i++) tone('noise', 4800, 270, 0.14, 0.24, now + 0.11 + i * 0.057)
      break
    case 'siren': {
      const pitch = [0, 392, 493.88, 587.33][w]
      for (const [ratio, amp, time] of [
        [1, 0.28, 1.58],
        [2.003, 0.11, 0.86],
        [3.02, 0.08, 0.54],
        [5.16, 0.045, 0.18],
      ]) {
        tone('sine', pitch * ratio * 1.012, pitch * ratio, time, amp)
      }
      tone('noise', 4400, 850, 0.14, 0.19)
      if (w === 3)
        for (const [i, f] of [784, 987.77, 1174.66, 1568].entries())
          tone('sine', f, f * 0.998, 1.12, 0.16, now + 0.065 * (i + 1))
      break
    }
    case 'discord':
      tone('sine', 392, 196, 0.36, 0.19)
      tone('sine', 587, 294, 0.36, 0.1)
      break
    case 'pearl':
      for (let i = 0; i < (w === 3 ? 6 : 3); i++) {
        const f = [523, 659, 784, 1047, 1318, 1568][i]
        tone('sine', f, f * 0.998, 1.51, 0.19, now + 0.088 * i)
        tone('triangle', f * 2.013, f * 2, 0.41, 0.068, now + 0.088 * i)
      }
      break
    case 'shellGuard':
      for (const [i, pitch] of [392, 587, 784].entries())
        tone('sine', pitch * 0.83, pitch, 0.62, 0.35, now + i * 0.055)
      tone('noise', 350, 2600, 0.36, 0.33)
      break
    case 'reflect':
      tone('noise', 2200, 780, 0.085, 0.33)
      tone('sine', 410, 1174, 0.16, 0.37)
      tone('sine', 880, 1760, 0.19, 0.124, now + 0.024)
      break
    case 'bound':
      tone('sine', 173, 53, 0.17, 0.48)
      tone('noise', 5400, 900, 0.29, 0.46)
      tone('noise', 640, 2700, 0.42, 0.29, now + 0.03)
      tone('triangle', 147, 380, 0.24, 0.21)
      break
    case 'claws':
      for (let i = 0; i < 3; i++) {
        const t = now + i * 0.09
        tone('noise', 1400 + i * 850, 6400, 0.18, 0.52, t)
        tone('triangle', 420 + i * 120, 1130 + i * 170, 0.17, 0.23, t)
      }
      tone('triangle', 68, 182, 0.26, 0.21, now + 0.03)
      break
    case 'unsheathe':
      tone('sine', 418, 1210, 0.37, 0.19)
      tone('triangle', 211, 397, 0.21, 0.17)
      break
    case 'sickle':
      tone('noise', 2050, 218, 0.17, 0.46)
      tone('sine', 386, 59, 0.14, 0.53)
      break
    case 'breakVault':
      tone('triangle', 1230, 172, 0.2, 0.39, now + 0.03)
      tone('sine', 1756, 476, 0.18, 0.18, now + 0.048)
      tone('noise', 4200, 580, 0.25, 0.48, now + 0.034)
      break
    case 'dropClaws':
      tone('sine', 109, 39, 0.32, 0.72)
      tone('noise', 1250, 180, 0.21, 0.56)
      break
    case 'rake':
      tone('sine', 155, 39, 0.32, 0.82)
      tone('noise', 4800, 180, 0.21, 0.78)
      tone('triangle', 352, 62, 0.16, 0.29, now + 0.037)
      break
    case 'spool':
      for (let i = 0; i < 7; i++) {
        const start = now + 0.824 * (1 - (1 - i / 7) ** 1.5)
        tone('triangle', 168 + i * 76, 366 + i * 80, 0.132, 0.31, start)
        tone('noise', 780 + i * 140, 1420, 0.067, 0.25, start)
      }
      break
    case 'whirl':
      tone('sawtooth', 780, 71, 0.28, 0.19)
      tone('noise', 3200, 250, 0.66, 0.49)
      break
    case 'lunarPulse': {
      const pitch = [392, 494, 587][w]
      for (const ratio of [1, 2.01, 3.98])
        tone('sine', pitch * ratio * 1.03, pitch * ratio, 0.85, 0.39 / ratio)
      tone('noise', 890, 4400, 0.17, 0.19)
      break
    }
    case 'threaded':
      for (const [i, f] of [587, 880, 1175].entries()) tone('sine', f * 0.88, f, 0.4, 0.37, now + i * 0.049)
      break
    case 'shriek':
      for (let i = 0; i < 3; i++) {
        const start = now + 0.16 * i
        tone('sine', 640 + i * 220, 1720 + i * 310, 0.27, 0.25, start)
        tone('triangle', 1230 + i * 300, 760 + i * 120, 0.22, 0.21, start + 0.052)
      }
      tone('noise', 600, 5800, 0.85, 0.39, now)
      break
    case 'plunge':
      tone('noise', 6000, 370, 0.49, 0.82)
      tone('triangle', 1780, 97, 0.47, 0.33)
      tone('sawtooth', 490, 45, 0.4, 0.22)
      break
    case 'fluxCast':
      tone('sine', 91, 720, 0.26, 0.66)
      tone('triangle', 147, 1180, 0.19, 0.3)
      tone('noise', 780, 6200, 0.17, 0.23)
      break
    case 'fluxPulse':
      tone('sine', 390 + w * 61, 113, 0.25, 0.49)
      tone('triangle', 860 + w * 100, 1540, 0.12, 0.17)
      tone('noise', 3400, 400, 0.14, 0.29)
      break
    case 'fluxCatch':
      tone('sine', 590 * 2 ** (w / 4), 1170 * 2 ** (w / 4), 0.18, 0.23)
      break
    case 'fluxBreak':
      tone('sine', 190 + w * 18, 34, 0.59, 0.9)
      tone('noise', 8300, 240, 0.42, 0.71)
      for (const f of [293, 440, 587]) tone('triangle', f * 2, f, 0.42, 0.17, now + 0.03)
      break
    case 'requiem':
      for (let i = 0; i < w; i++) {
        const f = [146.83, 220, 293.66, 349.23, 440, 587.33][i]
        tone('sine', f * 0.66, f, 1.48, 0.29, now + i * 0.072)
        tone('triangle', f * 2.08, f * 2, 1.02, 0.108, now + i * 0.072 + 0.028)
      }
      tone('noise', 260, 920, 0.49, 0.16)
      break
    case 'soulHit':
      tone('triangle', 446, 93, 0.21, 0.33)
      tone('sine', 147, 52, 0.28, 0.48)
      break
    case 'offering':
      tone('sine', 440, 440 * 2 ** (w / 6), 0.32, 0.19)
      break
    case 'glassStep':
    case 'glassPair': {
      const chord = event === 'glassPair' ? [392, 587.33, 783.99, 987.77, 1174.66] : [293.66, 440, 587.33]
      for (const [i, n] of chord.entries()) {
        tone('sine', n * 1.018, n, 1.21, 0.21, now + i * 0.032)
        tone('triangle', n * 2.72, n * 2.68, 0.46, 0.042, now + i * 0.032)
      }
      tone('sine', 177, 62, 0.36, 0.38)
      break
    }
    case 'slam':
      tone('sine', 155, 27, 0.71, 1.37)
      tone('noise', 1800, 102, 0.46, 0.74)
      for (const f of [293.66, 440, 587.33]) tone('triangle', f * 1.03, f, 1.23, 0.15, now + 0.06)
      break
    case 'kickback':
      tone('sine', 96, 29, 0.68, 0.91, now + 0.049)
      tone('triangle', 315, 66, 0.23, 0.42, now + 0.038)
      tone('noise', 1430, 140, 0.44, 0.51, now + 0.055)
      break
    case 'fire':
      let d = [0.28, 0.65, 0.16, 0.71][w]
      tone('noise', [3900, 7500, 7900, 1800][w], 120, d, 1.22)
      tone('sine', [215, 163, 340, 125][w], 30, d, 1.3)
      tone('sawtooth', [330, 200, 1250, 605][w], 46, d * 0.66, 0.45)
      if (w === 2) {
        tone('triangle', 1630, 242, 0.057, 0.27)
        tone('noise', 1400, 5400, 0.041, 0.31, now + 0.017)
        tone('sine', 112, 61, 0.12, 0.43, now + 0.01)
      }
      if (w === 1) {
        tone('noise', 6200, 320, 0.42, 0.76, now + 0.017)
        tone('sine', 126, 48, 0.58, 0.65, now + 0.021)
      }
      break
    case 'lowCell':
      tone('sine', 1479, 1174, 0.11, 0.34, now + 0.017)
      tone('triangle', 2217, 1975, 0.086, 0.16, now + 0.044)
      break
    case 'inRange':
      tone('sine', 850, 1560, 0.093, 0.22)
      tone('triangle', 1670, 2040, 0.09, 0.13, now + 0.03)
      break
    case 'sparkReady':
      for (const i of [0, 1, 2]) {
        const f = [880, 1320, 1760][i]
        tone('sine', f * 0.9, f, 0.23, 0.21, now + 0.041 * i)
      }
      break
    case 'pierce':
      tone('noise', 7800, 700, 0.23, 0.55)
      tone('triangle', 2120, 66, 0.31, 0.52)
      tone('sine', 213, 39, 0.46, 0.59)
      tone('triangle', 1420, 420, 0.33, 0.2, now + 0.044)
      break
    case 'airburst':
      tone('triangle', 2120, 150, 0.177, 0.34)
      tone('noise', 780, 5200, 0.107, 0.33)
      if (w)
        for (let i = 0; i < 3; i++)
          tone('sine', 530 + i * 260, 550 + i * 260, 0.36, 0.25, now + 0.07 + i * 0.046)
      break
    case 'dryCell':
      for (const dt of [0, 0.088, 0.176]) {
        tone('triangle', 933, 311, 0.157, 0.44, now + dt)
        tone('noise', 3700, 1340, 0.055, 0.23, now + dt)
      }
      break
    case 'unlatch':
      tone('noise', 3100, 6100, 0.17, 0.48)
      tone('triangle', 439, 126, 0.08, 0.28)
      break
    case 'eject':
      for (const dt of [0, 0.023]) {
        tone('noise', 5900, 980, 0.1, 0.45, now + dt)
        tone('sine', 1970 + dt * 5500, 1960 + dt * 5500, 0.16, 0.13, now + dt)
        tone('triangle', 890, 1810, 0.049, 0.18, now + dt)
      }
      break
    case 'chamber':
      tone('noise', 1500, 6500, 0.128, 0.33)
      tone('square', 210, 120, 0.061, 0.16, now + 0.017)
      break
    case 'latch':
      tone('noise', 5600, 470, 0.156, 0.79)
      tone('triangle', 550, 135, 0.071, 0.36)
      tone('sine', 173, 70, 0.18, 0.43)
      tone('sine', 2800, 2791, 0.12, 0.064, now + 0.016)
      break
    case 'rift':
      // Short intake, descending throat resonance and a muted seal snap.
      // The call lands when the silhouette becomes legible.
      nextRift = now + 0.19
      tone('noise', 370, 1780, 0.29, 0.26)
      tone('sine', 235, 49, 0.33, 0.32)
      tone('triangle', 110 + 18 * w, 56, 0.19, 0.16, now + 0.125)
      tone('noise', 1350, 290, 0.14, 0.23, now + 0.14)
      tone('sine', 124, 43, 0.23, 0.22, now + 0.39)
      bank.play(bank.calls[w], directional || master, 0.96, 0.96 + Math.random() * 0.08, 0, 0.135)
      callTime = now + 0.32
      break
    case 'alert':
    case 'snarl':
    case 'spawn':
      if (now >= callTime || w === 5) {
        bank.play(
          bank.calls[w],
          directional || master,
          event === 'snarl' ? 0.54 : 1.04,
          0.92 + Math.random() * 0.16,
        )
        callTime = now + 0.19
      }
      if (event !== 'spawn') break
      tone('noise', 510, 1530, 0.34, 0.31)
      tone('triangle', 163 + w * 61, 77, 0.36, 0.25)
      break
    case 'echoCatch': {
      const base = 261.626 * 2 ** (w / 12)
      for (const [i, k] of [1, 1.5, 2].entries()) {
        tone('sine', base * k * 0.88, base * k, 0.75, 0.22, now + i * 0.049)
        tone('triangle', base * k * 2.013, base * k * 2, 0.24, 0.055, now + i * 0.049)
      }
      tone('sine', 185, 65, 0.27, 0.39)
      break
    }
    case 'toll': {
      const base = 130.813 * 2 ** (w / 12)
      tone('noise', 3900, 120, 0.27, 0.87)
      for (const [ratio, amp] of [
        [0.5, 0.57],
        [1, 0.74],
        [1.196, 0.29],
        [2.015, 0.42],
        [2.66, 0.19],
        [3.91, 0.16],
        [5.3, 0.09],
      ]) {
        const f = ratio * base
        tone('sine', f, f * 0.998, 4.71 / Math.max(1, Math.sqrt(ratio)), amp)
        tone('sine', f + 2.1, f, 2.91 / Math.sqrt(ratio), amp * 0.61, now + 0.017)
      }
      break
    }
    case 'focus':
      for (const f of [132, 168, 216]) tone('sine', f, 846, 1.25, 0.36)
      for (let j = 0; j < 4; j++) tone('triangle', 393 + j * 126, 218 + j * 68, 0.2, 0.48, now + j * 0.23)
      break
    case 'sweep':
      tone('noise', 3200, 330, 1.42, 0.82)
      for (const f of [78, 82, 159]) tone('sawtooth', f * 2.7, f, 1.47, 0.24)
      break
    case 'ratchet':
      tone('noise', 1760, 200, 0.078, 0.2)
      tone('triangle', 181, 65, 0.135, 0.21)
      if (!w) {
        tone('sine', 91, 49, 0.31, 0.32)
        tone('sine', 476, 463, 0.34, 0.077, now + 0.017)
      }
      break
    case 'unseal':
      for (const f of [316, 675, 1104, 2183]) tone('sine', f, f * 0.89, 0.64, 0.19)
      for (let i = 0; i < 5; i++) tone('noise', 5100, 760, 0.12, 0.43, now + i * 0.049)
      tone('sawtooth', 103, 44, 0.53, 0.2)
      break
    case 'slag':
      tone('sine', 134, 36, 0.52, 0.79)
      tone('noise', 850, 81, 0.83, 0.88)
      for (let j = 0; j < 12; j++) tone('noise', 2100 + ((j * 739) % 3450), 440, 0.17, 0.22, now + j * 0.057)
      break
    case 'broadside':
      for (let j = 0; j < 11; j++) {
        const at = now + j * 0.098
        tone('noise', 3700, 133, 0.25, 0.56, at)
        tone('sine', 135 + j * 5, 41, 0.37, 0.57, at)
        tone('triangle', 420, 97, 0.16, 0.17, at + 0.013)
      }
      break
    case 'sunstrike':
      tone('noise', 6900, 92, 0.88, 0.84)
      tone('sine', 188, 36, 0.88, 0.83)
      for (const f of [196, 294, 392, 588, 783]) {
        tone('sine', f * 1.07, f, 1.64, 0.42, now + 0.03)
        tone('triangle', f * 3.1, f * 2, 1.06, 0.14, now + 0.06)
      }
      break
    case 'breath':
      tone('noise', 140, 1800, 1.3, 0.57)
      for (const f of [47, 96, 145, 189]) {
        tone('triangle', f * 1.1, f * 0.75, 1.51, 0.34)
        tone('sine', f, f * 0.37, 2.1, 0.42, now + 1.3)
      }
      tone('noise', 2700, 80, 2.55, 0.91, now + 1.29)
      break
    case 'prism':
      tone('noise', 3100, 380, 0.31, 0.65)
      for (const [i, f] of [392, 622, 784, 932, 1175, 1568].entries()) {
        tone('sine', f, f * 1.002, 1.36, 0.41, now + i * 0.032)
        tone('triangle', f * 2.7, f * 1.99, 0.27, 0.12, now + i * 0.03)
      }
      break
    case 'canticle':
      for (const [i, f] of [130.81, 196, 261.63, 311.13, 392, 523.25].entries()) {
        tone('sine', f * 0.997, f, 3.8, 0.46, now + i * 0.09)
        tone('sine', f * 2.001, f * 2, 2.1, 0.24, now + i * 0.09 + 0.06)
        tone('triangle', f * 3.01, f * 3, 1.3, 0.082, now + i * 0.09 + 0.02)
      }
      break
    case 'bind':
      for (const f of [293, 440, 587]) tone('sine', f * 0.44, f, 0.95, 0.53, now + f * 0.00039)
      tone('noise', 140, 1700, 0.45, 0.36)
      break
    case 'shieldPing':
      tone('noise', 2250, 340, 0.086, 0.25)
      for (const f of [350, 533, 894]) tone('sine', f * 1.08, f, w ? 0.56 : 0.19, w ? 0.21 : 0.12)
      break
    case 'shieldReply':
      tone('triangle', 468, 71, 0.34, 0.64)
      tone('noise', 2600, 186, 0.29, 0.45)
      for (const f of [700, 1050, 1390]) tone('sine', f * 0.55, f, 0.26, 0.18)
      break
    case 'deflect':
      tone('triangle', 1175, 352, 0.18, 0.4)
      tone('sine', 2090, 1734, 0.23, 0.23)
      break
    case 'shatterWard':
      tone('noise', 5200, 290, 0.49, 0.8)
      for (let i = 0; i < 8; i++) tone('sine', 1660 + i * 207, 200 + i * 97, 0.47, 0.23, now + 0.017 * i)
      break
    case 'manta':
      tone('noise', 280, 1740, 0.92, 0.35)
      for (const [i, f] of [146.83, 220, 293.66, 440].entries()) {
        tone('sine', f * 0.65, f, 1.3, 0.39, now + i * 0.065)
        tone('sine', f * 2.02, f * 2.38, 0.83, 0.15, now + 0.22 + i * 0.064)
      }
      tone('sine', 790, 197, 0.75, 0.19, now + 0.61)
      break
    case 'gallery':
      tone('sine', 587, 660, 0.19, 0.28)
      tone('sine', 880, 988, 0.31, 0.29, now + 0.071)
      tone('triangle', 1479, 1480, 0.21, 0.076, now + 0.071)
      break
    case 'board':
      tone('noise', 890, 130, 0.26, 0.68)
      tone('sine', 135, 49, 0.33, 0.79)
      for (const f of [293.66, 879, 1113]) tone('sine', f, f * 0.992, 0.64, 0.26, now + 0.071)
      break
    case 'flap':
      for (const dt of [0, 0.098]) {
        tone('noise', 5500, 320, 0.29, 0.72, now + dt)
        tone('triangle', 211, 680, 0.19, 0.19, now + dt)
      }
      break
    case 'wings':
      for (const [i, f] of [392, 587, 783, 1175, 1568].entries()) {
        tone('sine', f * 0.88, f, 1.9, 0.55, now + 0.074 * i)
        tone('sine', f * 2, f * 2.003, 1.3, 0.27, now + 0.074 * i)
      }
      break
    case 'vaultLift':
      tone('sine', 135, 660, 0.35, 0.47)
      tone('triangle', 272, 1320, 0.28, 0.14)
      break
    case 'halo':
      for (const [i, hz] of [440, 660, 880, 1320].entries()) {
        tone('sine', hz * 0.98, hz, 0.72, 0.37, now + i * 0.049)
        tone('sine', hz * 2.01, hz * 2, 0.36, 0.15, now + i * 0.049)
      }
      break
    case 'tram':
      tone('noise', 420, 75, 0.39, 0.45)
      tone('sine', 129, 43, 0.35, 0.68)
      tone('triangle', 48, 137, 1.3, 0.24)
      for (let i = 0; i < 6; i++) tone('noise', 780, 165, 0.13, 0.17, now + 0.03 + i * 0.24 - i * i * 0.014)
      break
    case 'tramReady':
      for (let i = 0; i < 2; i++) {
        tone('sine', 440 * 1.5 ** i, 440 * 1.5 ** i, 0.56, 0.45, now + i * 0.09)
        tone('triangle', 885 * 1.5 ** i, 880 * 1.5 ** i, 0.22, 0.11, now + i * 0.09)
      }
      break
    case 'ascend':
      tone('noise', 390, 3300, 0.89, 0.34)
      tone('sine', 62, 238, 0.84, 0.83)
      tone('triangle', 109, 483, 0.73, 0.28)
      tone('noise', 580, 78, 0.4, 0.57, now + 0.75)
      tone('sine', 131, 48, 0.26, 0.81, now + 0.79)
      break
    case 'overdrive':
      for (const [i, f] of [146.83, 220, 293.66, 440, 587.33, 880].entries()) {
        tone('triangle', f * 0.96, f, 1.56, 0.39, now + i * 0.061)
        tone('sine', f * 2.03, f * 2, 1.13, 0.19, now + i * 0.061)
      }
      break
    case 'bank':
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.175
        const f = 148 * 2 ** ((w ? i : 5 - i) / 5)
        tone('sine', f * 1.35, f, 0.23, 0.35, t)
        tone('triangle', f * 2.03, f * 1.82, 0.139, 0.11, t + 0.035)
        tone('noise', f * 4, f * 0.9, 0.21, 0.23, t)
      }
      break
    case 'draw':
      if (w === 1) {
        // Two descending metal plucks under the rising draw. They stop
        // before the wing crystal opens to gunfire.
        for (const [i, f] of [784, 523].entries()) {
          tone('triangle', f * 1.35, f, 0.21, 0.33, now + 0.103 * i)
          tone('sine', f / 2, 104, 0.27, 0.39, now + 0.103 * i)
        }
      }
      for (let i = 0; i < 3; i++) {
        tone('sine', 350 + i * 110, 1090 + i * 15, 0.54, 0.32, now + i * 0.17)
        tone('noise', 5100, 1200, 0.08, 0.28, now + i * 0.17)
      }
      break
    case 'bowLift':
      tone('triangle', 493, 740, .112, .31)
      tone('sine', 740, 987, .18, .4, now+.045)
      tone('sine', 1480, 1974, .115, .12, now+.045)
      break
    case 'loose':
      for (let i = 1; i < Math.min(3, w); i++)
        tone('sine', 1250 + i * 320, 195 + i * 84, 0.18, 0.27, now + i * 0.027)
      tone('triangle', 1750, 63, 0.29, 0.85)
      tone('noise', 6800, 450, 0.4, 0.79)
      tone('sine', 255, 44, 0.34, 1.04)
      break
    case 'pluck': {
      const f = 293.66 * 2 ** ([0, 2, 3, 7, 9, 10, 14][w] / 12)
      for (const ratio of [1, 2.002, 3.012, 5.04])
        tone('sine', f * ratio * 1.012, f * ratio, 1.3 / Math.sqrt(ratio), 0.48 / ratio)
      tone('noise', 4600, 1300, 0.09, 0.19)
      break
    }
    case 'jet':
      tone('noise', 370, 4900, 0.47, 0.68)
      tone('triangle', 81, 310, 0.36, 0.25)
      for (let j = 0; j < 3; j++) tone('sine', 530 + 90 * j, 820 + 115 * j, 0.24, 0.135, now + j * 0.046)
      break
    case 'rainReady':
      for (const [i, n] of [587.33, 880, 1174.66].entries())
        tone('sine', n * 1.003, n, 0.72, 0.26, now + 0.071 * i)
      break
    case 'thunder':
      tone('noise', 7000, 140, 0.47, 0.86)
      for (const t of [0, 0.068, 0.19]) {
        tone('sine', 122, 35, 0.76, 0.53, now + t)
        tone('noise', 430, 60, 1.34, 0.64, now + t)
      }
      break
    case 'lyre': {
      const f = 146.83 * 2 ** ([0, 7, 10, 12, 15, 19, 17, 15, 12, 19, 22, 24, 31][w] / 12)
      for (const [ratio, decay, gain] of [
        [1, 1.42, 0.25],
        [2.001, 0.66, 0.112],
        [3.012, 0.32, 0.067],
        [5.01, 0.14, 0.031],
      ]) {
        tone('sine', f * ratio * 1.001, f * ratio, decay, gain)
      }
      break
    }
    case 'reed': {
      const root = 146.83 * 2 ** ([0, 3, 5, 7, 10, 12, 15][w] / 12)
      tone('noise', 1300, 440, 0.145, 0.12)
      for (const [ratio, level] of [
        [1, 0.49],
        [2.003, 0.24],
        [3, 0.12],
        [4.01, 0.07],
        [0.5, 0.18],
      ]) {
        const f = root * ratio
        tone('sine', f * 1.004, f, 1.56 / Math.sqrt(Math.max(1, ratio)), level, now + 0.017 * ratio)
      }
      break
    }
    case 'land': {
      const weight = Math.min(1.48, 0.46 + (w || 10) / 25)
      tone('noise', 470, 90, 0.18, 0.42 * weight)
      tone('sine', 96, 39, 0.2, 0.39 * weight)
      bank.play(
        bank[surface] || bank.step,
        master,
        (surface === 'water' ? 0.33 : 0.54) * weight,
        0.86 - 0.12 * weight,
      )
      break
    }
    case 'collapse':
    case 'kill':
      if (event === 'collapse') {
        tone('triangle', 97 + w * 6, 640, 0.32, 0.29)
        tone('sine', 318, 1920, 0.25, 0.15)
        tone('noise', 890, 3700, 0.16, 0.29, now + 0.19)
        tone('sine', 117, 38, 0.22, 0.46, now + 0.255)
      }
      if (event === 'kill' && surface === 'nautilus')
        bank.play(bank.shellBreak, directional || master, 1.03, 0.97 + Math.random() * 0.06)
      else
        bank.play(bank.deaths[w], directional || master, w === 5 ? 1.12 : 0.84, 0.94 + Math.random() * 0.12)
      tone('sine', 155 + w * 8, 39, 0.142, 0.46)
      lastDeath = now
      break
    case 'hit':
      tone('triangle', 1630, 430, 0.068, 0.25)
      break
    case 'armorBreak':
      // Short, falling metal fragments over the existing impact.
      for (const [i, hz] of [1440, 975, 615].entries()) {
        const at = now + i * 0.049
        tone('sine', hz, hz * 0.83, 0.18, 0.31, at)
        tone('noise', 3700, 530, 0.097, 0.32, at)
      }
      break
    case 'hurt':
      tone('sawtooth', 115, 38, 0.31, 0.73)
      tone('noise', 2100, 80, 0.34, 0.62)
      break
    case 'pulse':
      tone('sawtooth', 120, 515, 1.22, 0.23)
      break
    case 'boss':
      tone('sawtooth', 99, 24, 1.76, 0.94)
      break
    case 'erupt':
      tone('noise', 560, 120, 0.72, 1.1)
      tone('sine', 124, 40, 0.77, 0.94)
      break
    case 'hatch':
      for (const f of [171, 259, 346, 512]) {
        tone('sine', f * 2.6, f, 0.71, 0.29)
        tone('triangle', f, f * 1.04, 0.67, 0.13, now + 0.11)
      }
      break
    case 'prime':
      for (let i = 0; i < (w > 1 ? 6 : 4); i++) {
        const f = 520 + i * 139
        tone('sine', f, f * 1.28, 0.114, 0.34, now + i * 0.196)
      }
      break
    case 'sting':
      tone('sawtooth', 1370, 71, 0.24, 0.21)
      tone('noise', 3700, 230, 0.38, 0.32)
      break
    case 'rupture':
      tone('sine', 245, 40, 0.43, 0.76)
      tone('triangle', 840, 105, 0.49, 0.32)
      tone('noise', 4680, 85, 0.57, 0.67)
      break
    case 'popMine':
      tone('noise', 2300, 160, 0.25, 0.34)
      tone('sine', 173, 50, 0.29, 0.45)
      break
    case 'puncture':
      tone('noise', 3100, 290, 0.135, 0.55)
      tone('sine', 440, 72, 0.19, 0.59)
      tone('triangle', 690, 180, 0.11, 0.25, now + 0.03)
      break
    case 'primeVenom':
      for (const [i, f] of [245, 371].entries()) {
        const t = now + i * 0.104
        tone('noise', 2200, 590, 0.092, 0.32, t)
        tone('sine', f * 0.46, f, 0.113, 0.43, t)
        tone('triangle', f, f * 1.72, 0.23, 0.14, t + 0.043)
      }
      break
    case 'fork':
      for (const [i, f] of [410, 627].entries()) {
        tone('sine', f, f * 0.32, 0.24, 0.31, now + i * 0.049)
        tone('noise', 1400, 430, 0.18, 0.37, now + i * 0.049)
      }
      break
    case 'chord':
      for (const [i, n] of [392, 466, 587, 698, 784].entries()) {
        tone('sine', n * 0.84, n, 0.41, 0.24, now + i * 0.049)
        tone('triangle', n * 1.96, n * 2, 0.24, 0.082, now + i * 0.049)
      }
      break
    case 'resolve':
      tone('sine', 1174, 932, 0.18, 0.31)
      tone('sine', 1568, 1567, 0.17, 0.19)
      break
    case 'tideStop':
      tone('sine', 530, 62, 0.89, 0.73)
      tone('noise', 3700, 230, 0.38, 0.38)
      for (const f of [440, 659, 1102]) tone('sine', f * 1.03, f, 1.3, 0.28)
      break
    case 'tideBeat':
      tone('noise', w % 2 ? 1750 : 2400, 500, 0.048, 0.3)
      tone('triangle', w % 2 ? 660 : 880, 440, 0.088, 0.26)
      tone('sine', w > 5 ? 165 : 110, 69, 0.19, 0.38)
      break
    case 'tideReturn':
      tone('noise', 215, 1980, 0.22, 0.38)
      tone('sine', 108, 39, 0.63, 0.77)
      for (const [i, f] of [330, 494, 660, 988].entries())
        tone('triangle', f * 0.85, f, 0.57, 0.23, now + 0.03 * i)
      break
    case 'tideFade':
      tone('sine', 330, 84, 0.58, 0.24)
      break
    case 'awaken':
      tone('noise', 780, 95, 0.64, 0.48)
      tone('sine', 161, 41, 0.93, 1.05)
      for (const f of [220, 330, 553]) tone('triangle', f * 1.9, f, 0.67, 0.2)
      break
    case 'boneChime': {
      const f = 440 * 2 ** (-[0, 2, 5, 7, 9, 12, 14, 17, 19][w] / 12)
      tone('noise', 2010, 270, 0.116, 0.34)
      tone('triangle', f * 1.32, f, 0.28, 0.35)
      tone('sine', f * 2.08, f * 2.06, 0.54, 0.22)
      tone('sine', f * 0.5, 51, 0.33, 0.51)
      break
    }
    case 'refraction':
      tone('noise', 4200, 580, 0.13, 0.37)
      tone('sine', 235, 79, 0.24, 0.63)
      for (const [i, f] of [587, 880, 1174, 1480].entries()) {
        if (i > w) break
        const t = now + i * 0.032
        tone('sine', f * 1.14, f, 0.48, 0.35, t)
        tone('sine', f * 2.013, f * 2.01, 0.92, 0.13, t)
      }
      break
    case 'splinter':
      tone('noise', 7800, 950, 0.19, 0.52)
      for (const f of [988, 1480, 2217]) tone('sine', f, f * 0.79, 0.42, 0.23)
      break
    case 'cast':
      tone('triangle', 740, 150, 0.3, 0.22)
      break
    case 'crash':
      tone('noise', 3700, 180, 0.52, 0.76)
      tone('sine', 112, 25, 0.49, 1.56)
      tone('triangle', 211, 47, 0.23, 0.47, now + 0.071)
      break
    case 'breach':
      tone('noise', 2100, 84, 1.12, 0.93)
      tone('sine', 107, 29, 0.88, 1.28)
      for (let i = 0; i < 8; i++) {
        const time = now + 0.043 * i + 0.008 * i * i
        tone('noise', 1180 + 230 * i, 142, 0.15, 0.41, time)
        tone('triangle', 184 - i * 12, 56, 0.15, 0.32, time)
      }
      break
    case 'clash':
      tone('sine', 147, 34, 0.34, 0.91)
      tone('noise', 1840, 158, 0.19, 0.56)
      for (const ratio of [1, 1.51, 2.053, 3.124]) {
        tone('sine', 335 * ratio, 322 * ratio, 0.73 / Math.sqrt(ratio), 0.36 / ratio, now + 0.017)
      }
      break
    case 'buck':
      // Brass torque on the way up, then a staggered pair of hoof impacts.
      tone('triangle', 176, 63, 0.21, 0.42)
      for (const ratio of [1, 1.53, 2.26]) {
        tone('sine', 433 * ratio, 271 * ratio, 0.31, 0.24 / ratio, now + 0.013)
      }
      for (const offset of [0.252, 0.303]) {
        tone('sine', 114, 39, 0.18, 0.54, now + offset)
        tone('noise', 940, 126, 0.11, 0.37, now + offset)
      }
      break
    case 'stampede':
      tone('noise', 870, 103, 0.42, 0.49)
      tone('triangle', 147, 43, 0.41, 0.62)
      tone('sine', 83, 31, 0.32, 0.82)
      break
    case 'warn':
      for (const pitch of [82, 123, 164]) {
        tone('triangle', pitch, pitch * 1.52, 0.59, 0.37)
        tone('sine', pitch * 0.72, pitch * 1.3, 0.52, 0.33, now + 0.071)
      }
      tone('noise', 540, 110, 0.21, 0.4)
      break
    case 'step': {
      const pitch = 0.88 + Math.random() * 0.22
      footSide *= -1
      bank.play(bank.step, master, bank[surface] ? 0.21 : 0.32, pitch, 0.135 * footSide)
      if (bank[surface])
        bank.play(
          bank[surface],
          master,
          surface === 'water' ? 0.15 : surface === 'metal' ? 0.24 : 0.29,
          pitch,
          0.16 * footSide,
        )
      break
    }
    case 'arc':
      tone('noise', 8900, 650, 0.16, 0.25)
      tone('sawtooth', 1410, 84, 0.104, 0.11)
      break
    case 'freeze':
      for (let f of [1700, 2431, 3200]) tone('sine', f, f * 0.93, 0.37, 0.11)
      break
    case 'leech':
      tone('triangle', 270, 860, 0.29, 0.26)
      break
    case 'jump':
      bank.play(bank.lift, master, 0.48)
      tone('noise', 650, 2800, 0.12, 0.105)
      break
    case 'dash':
      bank.play(bank.rush, master, 0.87)
      tone('sine', 145, 39, 0.19, 0.48)
      break
    case 'locked':
      tone('square', 85, 67, 0.23, 0.33)
      break
    case 'relic': {
      // A shared tonic, with the articulation of the weapon just empowered.
      tone('sine', 147, 146.83, 1.56, 0.53)
      for (let i = 0; i < 5; i++) {
        const f = [293.66, 440, 587.33, 880, 1174.66][i]
        if (w === 0) tone('sawtooth', f * 2.6, f, 0.086, 0.16, now + i * 0.057)
        if (w === 1) tone('sine', f * 2.02, f * 2, 1.4, 0.28, now + (4 - i) * 0.084)
        if (w === 2) tone('triangle', f * 0.44, f, 0.46, 0.29, now + i * 0.073)
        if (w === 3) tone('sine', f, f * 0.5, 0.92, 0.29, now + i * 0.028)
      }
      if (w === 3) tone('noise', 1400, 55, 0.73, 0.53)
      tone('sine', 880, 880, 1.1, 0.29, now + 0.42)
      break
    }
    case 'ionize':
      for (const f of [73,147,224])tone('triangle',f,f*4.13,.97,.18)
      for(let i=0;i<5;i++)tone('noise',460,2100,.095,.16,now+Math.sqrt(i/5)*.95)
      break
    case 'surge':
      tone('sine',155,35,.49,.79)
      tone('noise',4300,143,.55,.72)
      tone('triangle',940,106,.22,.21)
      break
    case 'surgeLift':
      tone('sine',465,1250,.23,.42)
      tone('sine',736,1540,.19,.25,now+.071)
      break
    case 'weave':
      for (const f of [296, 444, 592]) {
        tone('sine', f * 0.44, f, 0.78, 0.26)
        tone('triangle', f * 1.12, f * 2.03, 0.44, 0.085, now + 0.21)
      }
      break
    case 'taut':
      tone('triangle', 1320, 880, 0.18, 0.28)
      tone('sine', 660, 663, 0.63, 0.24)
      break
    case 'silkBreak':
      tone('noise', 2400, 170, 0.2, 0.34)
      tone('sine', 823, 84, 0.27, 0.39)
      break
    case 'coast': {
      const base = w < 0 ? 220 : 146.83
      for (const [i, r] of [1, 1.5, 2, 3].entries()) {
        tone('sine', base * r * 0.94, base * r, 0.72, 0.24, now + i * 0.062)
        tone('sine', base * r * 2, base * r * 2.013, 0.44, 0.081, now + i * 0.062)
      }
      break
    }
    case 'bloom': {
      const base = w === 4 ? 146.83 : 220
      tone('sine', 112, 37, 0.62, 0.65)
      tone('noise', 140, 960, 0.59, 0.22)
      for (const [i, r] of [1, 2, 3, 4, 5, 6, 8].entries()) {
        const start = now + 0.074 * i
        tone('sine', base * r * 1.011, base * r, 2.1 - 0.12 * i, 0.29, start)
        tone('sine', base * r * 2.01, base * r * 2.004, 0.84, 0.092, start)
      }
      break
    }
    case 'door':
      tone('noise', 280, 80, 1.4, 0.74)
      for (let f of [146.83, 294.83, 441.6, 733, 918]) tone('sine', f, f * 0.999, 1.93, 0.36)
      tone('triangle', 879, 880, 1.2, 0.43, now + 0.34)
      break
    case 'switch':
      tone('noise', 2300, 510, 0.13, 0.61)
      tone('noise', 1700, 75, 0.18, 0.7, now + 0.09)
      break
    case 'burst':
      if (w === -1) {
        tone('noise', 2400, 89, 0.85, 1.3)
        tone('sine', 104, 24, 0.87, 1.6)
        if (surface === 'remote') {
          // Five ringing fins open in a fast descending chord.
          for (let i=0;i<5;i++) {
            const pitch=165*(8-i)
            tone('sine',pitch*1.14,pitch*.68,.46,.24,now+.017+i*.019)
          }
          tone('triangle',211,47,.39,.45,now+.071)
        } else if (surface === 'impact') {
          tone('triangle',512,49,.127,.66)
          tone('noise',4800,270,.21,.56,now+.027)
          for(const [t,hz] of [[.08,438],[.143,286],[.245,342]])
            tone('triangle',hz,hz*.57,.129,.19,now+t)
        }
      }
      break
    case 'win':
      for (let [i, f] of [87.31, 130.81, 174.61, 220, 261.63, 349.23].entries()) {
        tone('triangle', f, f, 2.4, 0.75, now + i * 0.14, music)
        tone('sawtooth', f * 2.008, f * 2, 1.67, 0.16, now + i * 0.14, music)
      }
      break
    case 'seal':
      for (let [i, f] of [392, 587, 784, 1175].entries())
        tone('sine', f, f * 1.005, 1.66, 0.86, now + i * 0.09)
      break
    case 'sunrise':
      tone('sine', 118, 43, 1.45, 0.52)
      tone('noise', 140, 1700, 0.91, 0.16)
      for (const [i, f] of [146.83, 220, 293.66, 369.99, 440, 587.33, 880].entries()) {
        const t = now + 0.06 + i * 0.145
        tone('sine', f * 1.013, f, 2.54 - i * 0.13, 0.26, t)
        tone('triangle', f * 2.002, f * 2, 1.22, 0.063, t + 0.02)
        tone('sine', f * 4.12, f * 4.08, 0.32, 0.052, t)
      }
      break
    case 'open':
    case 'loot':
      if (event === 'loot' && w === 1) {
        for (const t of [now, now + 0.071]) {
          tone('noise', 3600, 530, 0.081, 0.28, t)
          tone('triangle', 560, 194, 0.092, 0.38, t)
        }
        break
      }
      if (event === 'loot' && w === 2) {
        tone('sine', 390, 1180, 0.13, 0.23)
        tone('sine', 880, 1320, 0.18, 0.18, now + 0.05)
        break
      }
      if (event === 'loot' && w === 3) {
        tone('triangle', 166, 61, 0.19, 0.52)
        tone('noise', 810, 3100, 0.18, 0.21)
        tone('sine', 290, 580, 0.156, 0.25, now + 0.07)
        break
      }
      if (w === 'ammo') {
        for (let i = 0; i < 3; i++) {
          tone('noise', 4200, 610, 0.09, 0.38, now + 0.046 * i)
          tone('triangle', 420 + i * 143, 193, 0.103, 0.31, now + 0.046 * i)
        }
        break
      }
      if (w === 'armor') {
        for (const f of [587, 880, 1174]) tone('sine', f * 0.85, f, 0.45, 0.28)
        tone('noise', 2300, 6000, 0.14, 0.23)
        break
      }
      for (let i = 0; i < (event === 'loot' ? 2 : 5); i++)
        tone('triangle', 420 * 1.25 ** i, 440 * 1.25 ** i, 0.34, 0.55, now + 0.085 * i)
      break
  }
}
// Continuous sources use the same effects bus as weapon and movement sounds.
// Their levels and stereo image follow the listener, including on warp jumps.
function locations() {
  const sources = [
    [-177, 126, 56, 1100, 0.23],
    [-132, -101, 57, 3900, 0.21],
    [150, -96, 65, 191, 0.52],
    [-264, -74, 86, 5400, 0.19],
    [258, 105, 73, 230, 0.65],
    [258, -57, 94, 510, 0.31],
    [-246, -282, 76, 275, 0.54],
    [276, -234, 64, 4800, 0.21],
    [-102, 41, 46, 2900, 0.26],
    [-69, -6, 39, 1600, 0.13],
    [-318, -156, 73, 1750, 0.16],
  ].map(([x, z, r, f, volume], i) => {
    const s = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    s.buffer = fuzz
    s.loop = true
    s.playbackRate.value = 0.71 + 0.139 * i
    filter.type = 'lowpass'
    filter.frequency.value = f
    filter.Q.value = 0.82
    gain.gain.value = 0
    s.connect(filter).connect(gain).connect(pan).connect(master)
    s.start()
    return { x, z, r, volume, gain, pan }
  })
  let tick = 0
  return (k, g, yaw) => {
    const now = ctx.currentTime
    if (now < tick) return
    tick = now + 0.04
    for (const a of sources) {
      const x = a.x - g.p.x,
        z = a.z - g.p.z,
        d = Math.hypot(x, z)
      const level = k === 9 ? Math.max(0, 1 - d / a.r) : 0
      a.gain.gain.setTargetAtTime(level * a.volume, now, 0.095)
      a.pan.pan.setTargetAtTime((0.72 * (Math.cos(yaw) * x - Math.sin(yaw) * z)) / Math.max(7, d), now, 0.055)
    }
    delaySend.gain.setTargetAtTime(
      k === 9 && [3, 4, 8, 10, 11, 13, 16].includes(g.journey.area) ? 0.32 : 0.164,
      now,
      0.26,
    )
  }
}
// A launch is a short point sound. Track the airborne part separately so
// a dodge or a turn changes its bearing while the enemy is in flight.
export function leapMixer(ctx, bank, bus) {
  const tracks = new Map(),
    near = []
  function start(arc, now) {
    const filter = ctx.createBiquadFilter(),
      rear = ctx.createGain(),
      level = ctx.createGain(),
      pan = ctx.createStereoPanner()
    filter.type = 'lowpass'
    filter.Q.value = -2
    rear.gain.value = level.gain.value = 0
    filter.connect(level).connect(pan).connect(bus)
    rear.connect(level)
    const sources = [bank.flight, bank.behind].map((buffer, i) => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(i ? rear : filter)
      source.start(now, buffer.duration * arc.progress)
      return source
    })
    tracks.set(arc, { sources, pan, level, rear, filter })
  }
  return (g, yaw) => {
    near.length = 0
    for (const e of g.enemies) {
      if (!e.vault || e.hp <= 0 || e.frozen > 0 || e.dazed > 0 || e.m.distanceToSquared(g.p) > 42 ** 2)
        continue
      near.push(e)
    }
    if (!near.length && !tracks.size) return
    if (near.length > 4) {
      near.sort((a, b) => a.m.distanceToSquared(g.p) - b.m.distanceToSquared(g.p))
      near.length = 4
    }
    const now = ctx.currentTime,
      s = Math.sin(yaw),
      c = Math.cos(yaw)
    for (const [a, track] of tracks) {
      if (near.some((e) => e.vault === a)) continue
      track.level.gain.setTargetAtTime(0, now, 0.008)
      for (const src of track.sources) src.stop(now + 0.045)
      tracks.delete(a)
    }
    for (const e of near) {
      const a = e.vault
      if (!tracks.has(a)) start(a, now)
      const { pan, filter, rear, level } = tracks.get(a)
      const x = e.m.x - g.p.x,
        z = e.m.z - g.p.z,
        y = e.m.y - g.p.y
      const horizontal = Math.max(1, Math.hypot(x, z))
      const back = Math.max(0, (s * x + c * z) / horizontal)
      const d = Math.hypot(x, y, z)
      pan.pan.setTargetAtTime((0.9 * (c * x - s * z)) / horizontal, now, 0.018)
      filter.frequency.setTargetAtTime(7200 - 5500 * back, now, 0.026)
      rear.gain.setTargetAtTime(back * 1.04, now, 0.02)
      level.gain.setTargetAtTime(0.58 * Math.min(1, 11 / (6 + d)) * Math.min(1, (42 - d) / 10), now, 0.016)
    }
    return tracks.size
  }
}
// Separate budgets keep rapid fire from suppressing a charging Ram.
// Select before creating Web Audio nodes, even on a long render frame.
export function washMixer(ctx, bank, bus) {
  const lanes = [
    { cue: bank.splash, gap: 0.084, gain: 0.43, range: 28 },
    { cue: bank.wade, gap: 0.11, gain: 0.3, range: 14 },
    { cue: bank.bowWave, gap: 0.085, gain: 0.49, range: 24 },
  ]
  let owner
  function add(pos, listener, power, kind) {
    if (listener !== owner) {
      for (const lane of lanes) {
        lane.pending = false
        lane.next = 0
      }
      owner = listener
    }
    const lane = lanes[kind === 'charge' ? 2 : kind === 'foot' ? 1 : 0]
    if (ctx.currentTime < lane.next) return
    const x = pos.x - listener.x,
      z = pos.z - listener.z,
      y = (pos.y || 0) - (listener.y || 0)
    const d2 = x * x + y * y + z * z
    if (d2 >= lane.range ** 2) return
    const rank = power / (1 + 0.022 * d2)
    if (lane.pending && rank <= lane.rank) return
    lane.rank = rank
    lane.pending = true
    lane.x = pos.x
    lane.z = pos.z
    lane.y = pos.y || 0
    lane.power = power
  }
  function flush(listener, yaw) {
    for (const lane of lanes) {
      if (!lane.pending) continue
      lane.pending = false
      if (listener !== owner) continue
      const x = lane.x - listener.x,
        z = lane.z - listener.z,
        y = lane.y - (listener.y || 0)
      const dist = Math.hypot(x, z, y)
      if (dist >= lane.range) continue
      const pan = (0.86 * (Math.cos(yaw) * x - Math.sin(yaw) * z)) / Math.max(1, Math.hypot(x, z))
      const level = lane.gain * Math.min(1.45, Math.sqrt(lane.power)) * (1 - dist / lane.range)
      const variation = 0.045 * Math.sin(lane.x * 5 + lane.z * 9 + ctx.currentTime * 17)
      const pitch = 1.19 - 0.24 * lane.power + variation
      const impact = lane === lanes[0]
      bank.play(lane.cue, bus, level, pitch, pan, impact ? 0.045 + dist / 343 : 0)
      lane.next = ctx.currentTime + lane.gap
    }
  }
  return { add, flush }
}
export function flushWater(listener, yaw) {
  waterSounds.flush(listener, yaw)
}
export function score(k, g, yaw = 0) {
  if (!ctx) return
  flushWater(g.p, yaw)
  if (arrival) {
    if (arrival.listener === g.p) sound('rift', arrival.w, arrival.origin, g.p, yaw)
    arrival = undefined
  }
  leaps(g, yaw)
  ambience(k, g, yaw)
  if (next < ctx.currentTime - 0.3) next = ctx.currentTime
  while (next < ctx.currentTime + 0.14) {
    let i = beat % 16,
      bar = Math.floor(beat / 16) % 8
    let n = [0, 0, 3, 1, 0, 7, 6, 1][bar],
      root = 43.65 * 2 ** (n / 12)
    const play = (...a) => tone(...a, next, music)
    if (k === 9) {
      const area = g.journey.area
      // Bell strikes follow the score grid in the two industrial halls.
      if ((area === 7 || area === 8) && i === 0 && bar % 2 === 0) {
        const bell = area === 8 ? 97.999 : 69.296
        const destination = master
        tone('noise', 2300, 210, 0.17, 0.22, next, destination)
        for (const [ratio, gain] of [
          [0.5, 0.16],
          [1, 0.18],
          [1.206, 0.061],
          [2.007, 0.064],
          [2.71, 0.043],
          [4.19, 0.031],
        ]) {
          const f = bell * ratio
          tone('sine', f, f * 0.998, 3.8 / Math.sqrt(ratio), gain, next, destination)
        }
      }
      const fight = g.enemies.some((e) => e.m.distanceToSquared(g.p) < 28 * 28)
      const base =
        36.71 * 2 ** (([0, 3, -2, 0, 7, 5, 3, -2][bar] + (area >= 9 ? -2 : area >= 5 ? 2 : 0)) / 12)
      if (area === 13 && (i === 0 || i === 10)) {
        const pitch = base * (i ? 2.99 : 2)
        for (const ratio of [1, 1.01, 2.01, 3.98])
          play('triangle', pitch * 0.93 * ratio, pitch * ratio, 1.69, 0.32 / ratio)
      }
      if (area === 14 && i % 2 === 0) {
        const pitch = base * [8, 12, 16, 19, 24, 16, 12, 9][i / 2]
        play('sine', pitch, pitch * 0.999, 1.35, 0.27)
        play('sine', pitch * 2.731, pitch * 2.709, 0.31, 0.099)
      }
      if (!i) {
        play('triangle', base * 2, base * 1.996, 3.8, 0.56)
        play('sine', base * 3, base * 3.01, 2.88, 0.42)
        play('noise', 260, 64, 1.38, 0.42)
      }
      if (i === 0 || i === 6 || i === 11) {
        const f = base * (area >= 5 ? 4 : 8) * [1, 1.5, 2, 1.5][(bar + Math.floor(i / 5)) % 4]
        for (let r of [1, 2.007, 2.76]) play('sine', f * r, f * r * 0.994, 1.8 / r, 0.36 / r)
      }
      if (fight) {
        if ([0, 3, 6, 9, 10, 14].includes(i)) {
          play('sine', 153, 37, 0.32, 1.54)
          play('sawtooth', base * 1.5, base, 0.22, 0.49)
        }
        if (i % 8 === 4) play('noise', 4600, 550, 0.32, 0.8)
        if (i % 2 === 0) play('noise', 11300, 7300, 0.09, 0.21)
      }
      beat++
      next += 15 / 146
      continue
    }
    if (k >= 6) {
      const base = 36.71 * 2 ** ([0, 5, 8, 7, 0, 3, -2, -5][bar] / 12)
      if (i % 4 === 0) {
        play('sine', 148, 33, 0.29, 1.46)
        play('sawtooth', base * 2, base, 0.38, 0.45)
      }
      if (i % 2 === 0) {
        const f = base * [8, 12, 16, 19, 24, 19, 16, 12][i / 2]
        play('triangle', f, f * 0.998, 0.91, 0.35)
        play('sine', f * 2.01, f * 2, 1.14, 0.18)
      }
      if (i === 0 || i === 7) play('square', base * 1.5, base * 1.499, 0.84, 0.143)
      if (i % 8 === 4) play('noise', 4600, 522, 0.31, 0.59)
      if (i % 4 === 2 || bar >= 4) play('noise', 10400, 6900, 0.073, 0.19)
      beat++
      next += 15 / (144 + (k - 6) * 9)
      continue
    }
    if ([0, 3, 6, 8, 10, 14].includes(i)) {
      play('sine', 166, 36, 0.33, 1.65)
      play('sawtooth', root * 2, root, 0.21, 0.65)
      play('square', root * 1.5, root * 1.498, 0.155, 0.245)
    }
    if (i % 8 === 4) {
      play('noise', 5300, 480, 0.26, 0.81)
      play('triangle', 205, 93, 0.19, 0.57)
    }
    play('noise', 11500, 6800, i % 4 === 2 ? 0.14 : 0.042, 0.23)
    if (beat % 32 === 0) play('triangle', root * 4, root * 3.99, 2.9, 0.45)
    if (bar >= 4 || k > 2) {
      let f = root * [4, 6, 8, 12, 6, 4, 8, 6][i % 8]
      if (i % 2 || k > 3) play('sawtooth', f, f * 0.99, 0.129, 0.114)
    }
    beat++
    next += 15 / (137 + k * 3)
  }
}
