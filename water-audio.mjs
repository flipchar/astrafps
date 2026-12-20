import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { game } from './sim.js'
import { blueprint } from './atlas.js'
import { writeStereo } from './stereo-wav.mjs'
import assert from 'node:assert/strict'

// Recreate the same shots and left sidestep as survey.mjs torrent.
const sequence = []
const point = ({ x, y, z }) => ({ x, y, z })
for (const [w, base] of [
  [1, 2.1],
  [3, 3.8],
  [-1, 5.5],
]) {
  const world = blueprint()
  world.monsters =
    w < 0
      ? [
          [-229 / 6, 95 / 6, 3, 3],
          [-224 / 6, 97 / 6, 0, 3],
          [-234 / 6, 96 / 6, 0, 3],
        ]
      : []
  let frame
  const g = game(
    9,
    world,
    (id, p, n, kind) => {
      if (['wash', 'fire', 'burst', 'stampede', 'dash'].includes(id))
        frame.events.push([id, n, point(p), id === 'wash' ? kind : null])
    },
    () => 0.5,
  )
  g.p.set(-228, 1.65, 116)
  g.weapon = Math.max(w, 0)
  g.loot.length = 0
  for (let i = 0; i < (w < 0 ? 444 : 144); i++) {
    if (i % 2 === 0) frame = { time: base + i / 120, events: [] }
    const dodge = w < 0 && g.time >= 2.36
    g.step(1 / 120, { yaw: 0, pitch: -0.25, x: dodge ? -1 : 0, z: 0, dash: dodge, shoot: w >= 0 && i === 0 })
    if (i % 2 && frame.events.length) sequence.push({ ...frame, listener: point(g.p) })
  }
}
assert(sequence.some((f) => f.events.some((a) => a[3] === 'charge')))
const browser = await chromium.launch({ channel: 'chrome' })
const rate = 24000
try {
  const code = ['voices.js', 'audio.js']
    .map((file) =>
      readFileSync(file, 'utf8')
        .replace(/^import .*$/gm, '')
        .replaceAll('export function', 'function'),
    )
    .join('\n')
  async function render(enabled) {
    const page = await browser.newPage()
    await page.setContent('<input id="sfx" value="100"><input id="music" value="0">')
    await page.addScriptTag({ content: code })
    const result = await page.evaluate(
      async ({ rate, sequence, enabled }) => {
        let seed = 444
        Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const output = new OfflineAudioContext(2, rate * 10, rate)
        const resume = output.resume.bind(output)
        window.AudioContext = function () {
          return output
        }
        output.resume = () => {}
        audio()
        const g = { p: { x: 0, y: 1.65, z: 0 }, journey: { area: 3 }, enemies: [] }
        const events = [-1, 1]
          .map((s, i) => ({
            time: i + 0.05,
            listener: { ...g.p },
            events: [['wash', 1.25, { x: s * 5, y: 0, z: -2 }, null]],
          }))
          .concat(sequence)
        const jobs = events.map((frame) =>
          output.suspend(frame.time).then(() => {
            Object.assign(g.p, frame.listener)
            for (const [id, power, pos, kind] of frame.events)
              if (enabled || id !== 'wash') sound(id, power, pos, g.p, 0, kind)
            score(9, g, 0)
            return resume()
          }),
        )
        const result = await output.startRendering()
        await Promise.all(jobs)
        const pcm = new Int16Array(2 * result.length)
        for (let c = 0; c < 2; c++) {
          const a = result.getChannelData(c)
          for (let i = 0; i < a.length; i++) pcm[i * 2 + c] = Math.round(32767 * a[i])
        }
        const bytes = new Uint8Array(pcm.buffer)
        let raw = ''
        for (let i = 0; i < bytes.length; i += 16000)
          raw += String.fromCharCode(...bytes.subarray(i, i + 16000))
        return btoa(raw)
      },
      { rate, sequence, enabled },
    )
    await page.close()
    return result
  }
  const wet = await render(true),
    dry = await render(false)
  const pcm = (encoded) => new Int16Array(Uint8Array.from(Buffer.from(encoded, 'base64')).buffer)
  const a = pcm(wet),
    b = pcm(dry)
  let peak = 0
  for (const x of a) peak = Math.max(peak, Math.abs(x) / 32767)
  console.log({ peak })
  assert(peak < 0.96)
  for (const [name, start, end] of [
    ['left', 0, 1],
    ['right', 1, 2],
    ['shotgun', 2.2, 2.7],
    ['rocket', 4.05, 4.72],
    ['charge', 7.99, 8.48],
  ]) {
    const energy = [0, 0]
    let total = 0
    for (let i = Math.round(start * rate) * 2; i < Math.round(end * rate) * 2; i++) {
      energy[i % 2] += (a[i] - b[i]) ** 2
      total += a[i] ** 2
    }
    const balance = Math.sqrt(energy[0] / energy[1]),
      delta = 10 * Math.log10((energy[0] + energy[1]) / total)
    console.log(name, { balance, delta })
    if (name === 'left') assert(balance > 2)
    if (name === 'right' || name === 'charge') assert(balance < 0.65)
    assert(delta > -18)
  }
  writeStereo('review/water.wav', rate, wet)
} finally {
  await browser.close()
}
