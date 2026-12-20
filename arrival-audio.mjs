import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { writeStereo } from './stereo-wav.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const code = ['voices.js', 'audio.js']
    .map((file) =>
      readFileSync(file, 'utf8')
        .replace(/^import .*$/gm, '')
        .replaceAll('export function', 'function'),
    )
    .join('\n')
  await page.setContent('<input id="sfx" value="100"><input id="music" value="0">')
  await page.addScriptTag({ content: code })
  const rate = 24000
  const { stats, data } = await page.evaluate(
    async ({ rate }) => {
      let seed = 991
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const output = new OfflineAudioContext(2, rate * 9, rate)
      const resume = output.resume.bind(output)
      window.AudioContext = function () {
        return output
      }
      output.resume = () => {}
      audio()
      const jobs = []

      const g = { p: { x: 0, z: 46 }, journey: { area: 1 }, enemies: [] }
      const directions = [-1, 1, -1, 1, 0, 1]
      const createPan = output.createStereoPanner.bind(output)
      let pans = 0
      output.createStereoPanner = () => {
        pans++
        return createPan()
      }
      score(9, g)
      const start = pans
      for (const [i, s] of directions.entries()) {
        jobs.push(
          output.suspend(0.05 + i * 1.5).then(() => {
            // Deliberately submit distant monsters before the nearby one.
            for (let j = 0; j < 26; j++) sound('alert', j % 5, { x: -s * (8 + j), z: 41 }, g.p)
            if (i === 5) sound('alert', 1, { x: -3, z: 46 }, g.p)
            sound('alert', i, { x: 6 * s, z: i === 5 ? 36 : 43 }, g.p)
            score(9, g)
            return resume()
          }),
        )
      }
      const out = await output.startRendering()
      await Promise.all(jobs)
      const tracks = [0, 1].map((i) => out.getChannelData(i))
      const balance = directions.map((s, i) => {
        const rms = tracks.map((track) => {
          let energy = 0
          for (let k = 0; k < rate; k++) energy += track[k + i * rate * 1.5] ** 2
          return Math.sqrt(energy / rate)
        })
        return rms[0] / rms[1]
      })
      const stats = { balance, pans: pans - start }
      const pcm = new Int16Array(out.length * 2)
      for (let i = 0; i < out.length; i++)
        for (let j = 0; j < 2; j++) pcm[2 * i + j] = Math.round(32767 * tracks[j][i])
      const bytes = new Uint8Array(pcm.buffer)
      let raw = ''
      for (let i = 0; i < bytes.length; i += 16000)
        raw += String.fromCharCode(...bytes.subarray(i, i + 16000))
      return { stats, data: btoa(raw) }
    },
    { rate },
  )

  console.log(stats)
  assert.equal(stats.pans, 6)
  const [fang, wisp, blight, ram, oracle, boss] = stats.balance
  assert(fang > 2 && blight > 2 && wisp < 0.5 && ram < 0.5 && oracle > 0.8 && oracle < 1.2 && boss < 0.85)
  writeStereo('review/arrivals.wav', rate, data)
} finally {
  await browser.close()
}
