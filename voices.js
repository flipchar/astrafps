// Render a small reusable library into memory once per audio context.
// A jittered harmonic source feeds moving resonances, breath and a subharmonic.
const { sin, PI, exp } = Math
const TAU = PI * 2
export function voices(ctx) {
  const rate = ctx.sampleRate
  let seed = 8462
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  function clip(dur, channels, sample) {
    const b = ctx.createBuffer(channels, Math.ceil(dur * rate), rate)
    for (let ch = 0; ch < channels; ch++) {
      const a = b.getChannelData(ch)
      let slow = 0,
        mid = 0,
        phase = 0
      for (let i = 0; i < a.length; i++) {
        const t = i / rate,
          x = t / dur,
          n = noise()
        slow += 0.046 * (n - slow)
        mid += 0.37 * (n - mid)
        const osc = (f) => (phase += (TAU * f) / rate)
        a[i] = Math.tanh(sample(t, x, osc, slow, mid, n, ch)) * Math.min(1, t * 185, (dur - t) * 48)
      }
    }
    return b
  }
  const calls = [84, 601, 169, 57, 246, 43].map((pitch, i) =>
    clip([0.64, 0.56, 0.78, 1.12, 1.21, 1.62][i], 1, (t, x, osc, low, mid, n) => {
      const breath = sin(x * PI) ** 0.56,
        warble = sin(t * [83, 59, 164, 42, 21, 32][i])
      const p = osc(pitch * (1.21 - 0.56 * x + warble * 0.066 + low * 0.17 + 0.21 * sin(PI * x)))
      if (i === 1) return (sin(p + 1.57 * sin(2 * p)) + mid * 0.34) * breath * (0.6 + 0.4 * sin(37 * t))
      if (i === 2)
        return (mid * 1.25 + 0.42 * sin(p + 3 * sin(p * 0.73))) * breath * (0.56 + 0.42 * sin(t * 85))
      if (i === 4)
        return (
          (sin(p) + 0.68 * sin(1.502 * p) + 0.49 * sin(2.018 * p) + 0.25 * sin(3.018 * p)) * breath * 0.56
        )
      const f = p + sin(0.48 * p) * 1.7 + low * 0.74
      return (
        (sin(f) * 0.61 +
          sin(2.02 * f) * 0.31 +
          sin(4.01 * f + warble) * 0.26 +
          sin(0.51 * p) * 0.52 +
          low * 1.8 +
          mid * 0.28) *
        breath *
        (0.86 + 0.14 * warble)
      )
    }),
  )
  const air = [0, 0]
  const rush = clip(0.34, 2, (t, x, osc, lo, mid, n, ch) => {
    const s = x + ch * 0.045
    air[ch] += (lo - air[ch]) * (0.12 - 0.08 * x)
    return (air[ch] * 1.45 + sin(osc(198 * exp(-s * 5) + 47)) * 0.32) * sin(Math.pow(x, 0.58) * PI) ** 2
  })
  const lift = clip(
    0.252,
    1,
    (t, x, osc, lo, mid, n) =>
      0.39 * sin(osc(72 + 184 * x)) * exp(-x * 3) +
      mid * 0.42 * exp(-x * 6) +
      (lo * 1.46 + mid * 0.23) * sin(PI * x) ** 1.5 +
      n * 0.09 * exp(-Math.abs(t - 0.084) * 125),
  )
  const step = clip(
    0.152,
    1,
    (t, x, osc, lo, mid, n) =>
      (lo * 3.1 + sin(osc(157 - 101 * x)) * 0.69 + mid * 0.64) * exp(-x * 7) +
      n * 0.16 * exp(-Math.abs(t - 0.046) * 162),
  )
  // The initial crack gives way to a falling vocal or resonator.
  // Keep the noisier attack short so it clears the next weapon report.
  const deaths = [168, 1360, 315, 94, 530, 73].map((pitch, i) =>
    clip([0.48, 0.47, 0.59, 0.65, 0.79, 1.31][i], 1, (t, x, osc, lo, mid, n) => {
      const fall = exp(-x * 3.1)
      const p = osc(pitch * (0.28 + fall + 0.045 * sin(t * 53) + 0.14 * lo))
      const attack = (mid * 0.84 + lo * 1.1) * exp(-t * 19)
      const env = (1 - x) ** 1.55 * Math.min(1, t * 33)
      const rasp = p + 0.73 * sin(p * 0.51) + lo * 0.72
      let voice
      if (i === 1) voice = sin(p + 1.6 * sin(2 * p)) * (0.48 + 0.38 * sin(t * 83)) + mid * 0.39
      else if (i === 2) voice = (mid * 1.53 + sin(rasp) * 0.41) * (0.67 + 0.33 * sin(t * 115)) + n * 0.13
      else if (i === 4) voice = (sin(p) + 0.52 * sin(p * 1.49) + 0.44 * sin(p * 2.013)) * 0.62
      else if (i === 3) voice = sin(rasp) * 0.81 + sin(p * 3.07) * 0.28 + lo * 2.06 + mid * 0.54
      else if (i === 5) voice = sin(p * 0.51) + 0.43 * sin(p * 1.51) + 0.36 * sin(4 * rasp) + lo * 1.28
      else voice = sin(rasp) * 0.68 + sin(2.07 * rasp) * 0.32 + mid * 0.47 + lo * 1.42
      return attack + voice * env
    }),
  )
  // Contact layers share a boot transient. Inharmonic modes decay at
  // different rates on steel. Ice fractures in small, irregular bursts.
  const metal = clip(0.36, 1, (t, x, osc, lo, mid, n) => {
    const p = t * TAU
    const plate = 0.64 * sin(192 * p) + 0.33 * sin(413 * p) + 0.17 * sin(1094 * p)
    return (
      plate * exp(-19 * t) +
      0.18 * sin(746 * p) * exp(-9 * t) +
      (n * 0.58 + mid) * exp(-64 * t) +
      0.41 * n * exp(-Math.abs(t - 0.052) * 119)
    )
  })
  const ice = clip(0.29, 1, (t, x, osc, lo, mid, n) => {
    const fracture =
      exp(-Math.abs(t - 0.016) * 121) +
      0.8 * exp(-Math.abs(t - 0.064) * 203) +
      0.53 * exp(-Math.abs(t - 0.11) * 136)
    return (
      (n - mid) * 1.56 * fracture +
      0.26 * sin(osc(1760 - 435 * x + lo * 96)) * exp(-22 * t) +
      lo * 2.7 * exp(-19 * t)
    )
  })
  const water = clip(0.41, 2, (t, x, osc, lo, mid, n, ch) => {
    const a = t + ch * 0.008
    const spray = (mid * 1.13 + lo * 1.53 + n * 0.15) * (1 - exp(-92 * t)) * exp(-10 * t)
    const bubbles = sin(osc(270 + 630 * x + lo * 84)) * exp(-Math.abs(a - 0.056) * 32) * 0.37
    const drops =
      sin(TAU * a * (734 + 302 * a)) * 0.245 * exp(-Math.abs(a - 0.139) * 79) +
      sin(TAU * a * (1231 + 536 * a)) * 0.16 * exp(-Math.abs(a - 0.217) * 94)
    return spray + bubbles + drops + 0.44 * (n - mid) * exp(-Math.abs(a - 0.093) * 29)
  })
  // Match the arc's normalized timeline. A low voiced rasp opens into
  // a narrow air whistle as the claws extend, then falls away at impact.
  const flight = clip(1.18, 1, (t, x, osc, lo, mid, n) => {
    const lift = Math.min(1, x * 4)
    const dive = x * x * x
    const phase = osc(77 + 86 * lift + 119 * dive + lo * 103 + sin(54 * t) * 7)
    const throat = sin(phase + 1.53 * sin(0.51 * phase) + lo * 0.89)
    const wind = mid * 0.53 + lo * 1.3 + (n - mid) * 0.091
    return (
      (0.43 * throat + 0.17 * sin(phase * 2.03) + 0.23 * sin(0.496 * phase) + wind) *
      lift *
      (0.41 + 0.59 * x) *
      (0.82 + 0.18 * sin(39 * t + sin(phase) * 0.2)) *
      Math.min(1, (1 - x) * 12)
    )
  })
  const behind = clip(1.18, 1, (t, x, osc, lo, mid) => {
    const pulse = exp(-Math.abs(x - 0.47) * 21) + exp(-Math.abs(x - 0.71) * 21)
    const phase = osc(66 + 24 * pulse + 37 * lo)
    return pulse * (0.78 * sin(phase + 0.85 * sin(phase * 2)) + 0.4 * sin(2.48 * phase) + 0.44 * mid + lo)
  })
  // A short, hollow strike followed by the spray breaking up. Keep the
  // low register free for the weapon report until the droplets return.
  const splash = clip(0.68, 1, (t, x, osc, lo, mid, n) => {
    const sheet = (mid - lo) * 0.65 + lo * 1.35
    const cavity = sin(osc(194 + 475 * t + lo * 54))
    const tail = Math.max(0, t - 0.11)
    return (
      (sheet + 0.47 * cavity) * exp(-t * 19) +
      sheet * (1 - exp(-tail * 42)) * exp(-tail * 6.7) * (0.68 + 0.21 * sin(123 * t)) +
      0.31 * sin(TAU * t * (562 + 277 * t)) * exp(-Math.abs(t - 0.176) * 53) +
      0.26 * sin(TAU * t * (767 + 581 * t)) * exp(-Math.abs(t - 0.261) * 64) +
      0.17 * sin(TAU * t * (452 + 381 * t)) * exp(-Math.abs(t - 0.382) * 44)
    )
  })
  const wade = clip(0.26, 1, (t, x, osc, lo, mid) => {
    const beat = exp(-19 * t)
    const lift = exp(-Math.abs(t - 0.088) * 29)
    return (
      beat * (sin(osc(79 + 93 * beat)) * 0.62 + lo * 1.25) +
      (lo * 1.3 + mid * 0.49) * (beat + 0.84 * lift) +
      sin(TAU * t * (390 + 890 * t)) * 0.21 * lift
    )
  })
  const bowWave = clip(0.37, 1, (t, x, osc, lo, mid) => {
    const thud = exp(-22 * t) + 0.64 * exp(-Math.abs(t - 0.064) * 49)
    const hoof = osc(60 + 54 * thud + lo * 20)
    const spray = (1 - exp(-40 * t)) * exp(-7.3 * t)
    return (
      thud * (0.83 * sin(hoof) + 0.36 * sin(2.31 * hoof) + lo) +
      spray * (2.2 * lo + 0.84 * mid) * (0.93 + 0.15 * sin(t * 106)) +
      0.24 * sin(TAU * t * (282 + 348 * t)) * exp(-Math.abs(t - 0.12) * 26)
    )
  })
  // Two moving vocal resonances excited by air and irregular glottal pulses.
  function cavity(width) {
    let a = 0,
      b = 0
    const r = exp((-PI * width) / rate)
    return (input, hz) => {
      const y = input + 2 * r * Math.cos((TAU * hz) / rate) * a - r * r * b
      const v = (y - b) * Math.sqrt(1 - r)
      b = a
      a = y
      return v
    }
  }
  const chest = cavity(134),
    maw = cavity(275)
  const inhale = clip(0.215, 1, (t, x, osc, lo, mid, n) => {
    const p = osc(63 + 13 * sin(37 * t) + 38 * lo)
    const pulse = Math.max(0, sin(p + 1.3 * sin(p * 0.39))) ** 8
    const air = n * (0.6 + 0.8 * pulse) + pulse * 0.19
    const growl = chest(air, 630 - 320 * x) + 0.68 * maw(air, 1180 + 780 * x)
    const rasp = 0.78 + 0.22 * sin(p * 0.51)
    return sin(PI * x) ** 0.63 * rasp * (growl * 1.14 + mid * 0.32 + 0.28 * sin(p))
  })
  const talons = clip(0.19, 1, (t, x, osc, lo, mid) => {
    const p = osc(53 + 81 * exp(-67 * t))
    const cut = sin(TAU * (1834 * t - 3300 * t * t) + 3.5 * lo)
    const teeth = 0.55 + 0.75 * sin(t * 224) ** 6
    return (
      (0.72 * sin(p) + 0.23 * sin(2.07 * p)) * exp(-24 * t) +
      (0.28 * cut + 1.44 * mid + 2.9 * lo) * teeth * exp(-17 * t)
    )
  })
  // A pressurised shell vents, then the two pincers snap off in sequence.
  // Pre-render the transients so a close kill still needs just one source.
  const shellBreak = clip(0.72, 1, (t, x, osc, lo, mid, n) => {
    const body = osc(46 + 124 * exp(-12 * t) + 4 * sin(62 * t))
    const cavity = sin(body + 0.7 * sin(0.51 * body)) + 0.38 * sin(2.32 * body)
    const vent = (2.1 * lo + 0.39 * mid) * (1 - exp(-39 * t)) * exp(-5.3 * t)
    const split = (u, pitch) => {
      if (u < 0) return 0
      const phase = TAU * pitch * u
      const plate = 0.41 * sin(phase) + 0.25 * sin(phase * 2.71) + 0.15 * sin(phase * 4.13)
      return (mid * 1.03 + n * 0.31) * exp(-91 * u) + plate * exp(-20 * u)
    }
    return 0.72 * cavity * exp(-6 * t) + vent + split(t - 0.102, 372) + split(t - 0.156, 258)
  })
  function play(buffer, destination, gain, pitch = 1, pan = 0, delay = 0) {
    const s = ctx.createBufferSource(),
      g = ctx.createGain()
    s.buffer = buffer
    s.playbackRate.value = pitch
    g.gain.value = gain
    s.connect(g)
    if (pan) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      g.connect(stereo).connect(destination)
    } else g.connect(destination)
    s.start(ctx.currentTime + delay)
  }
  return {
    calls,
    deaths,
    shellBreak,
    rush,
    lift,
    step,
    metal,
    ice,
    water,
    flight,
    behind,
    splash,
    wade,
    bowWave,
    inhale,
    talons,
    play,
  }
}
