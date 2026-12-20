import { chromium } from 'playwright-core'
import { writeStereo } from './stereo-wav.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { swipeStudy } from './swipe-study.js'
const frames = [swipeStudy(120).slice(0, 2), swipeStudy(120, true)]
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
    async ({ rate, frames }) => {
      let seed = 991
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
      const output = new OfflineAudioContext(2, rate * 6, rate)
      const resume = output.resume.bind(output)
      window.AudioContext = function () {
        return output
      }
      output.resume = () => {}
      audio()
      const jobs = []

      const names = ['left', 'right', 'front', 'rear', 'turn', 'dodge']
      for (const [i, name] of names.entries()) {
        const seq = frames[Number(name === 'dodge')]
        for (const a of seq) {
          const yaw = [
            -Math.PI / 2,
            Math.PI / 2,
            0,
            Math.PI,
            a.id === 'inhale' ? -Math.PI / 2 : Math.PI / 2,
            0,
          ][i]
          jobs.push(
            output.suspend(0.1 + i + a.t - seq[0].t).then(() => {
              sound(a.id, a.hand, a.source, a.listener, yaw)
              return resume()
            }),
          )
        }
      }
      const out = await output.startRendering()
      await Promise.all(jobs)
      const stats = names.map((name, i) => {
        const power = (ch, start, end) => {
          let sum = 0
          for (const x of out.getChannelData(ch).subarray((i + start) * rate, (i + end) * rate)) sum += x * x
          return Math.sqrt(sum / ((end - start) * rate))
        }
        return {
          name,
          left: power(0, 0.1, 0.33),
          right: power(1, 0.1, 0.33),
          strikeL: power(0, 0.37, 0.46),
          strikeR: power(1, 0.37, 0.46),
        }
      })
      const tracks = [0, 1].map((i) => out.getChannelData(i))
      const pcm = new Int16Array(out.length * 2)
      for (let i = 0; i < out.length; i++)
        for (let j = 0; j < 2; j++) pcm[2 * i + j] = Math.round(32767 * tracks[j][i])
      const bytes = new Uint8Array(pcm.buffer)
      let raw = ''
      for (let i = 0; i < bytes.length; i += 16000)
        raw += String.fromCharCode(...bytes.subarray(i, i + 16000))
      return { stats, data: btoa(raw) }
    },
    { rate, frames },
  )
  console.table(stats)

  const [l, r, f, b, t, d] = stats
  assert(l.left > l.right * 3 && r.right > r.left * 3)
  assert(t.left > t.right * 3 && t.strikeR > t.strikeL * 3)
  assert(b.left + b.right > f.left + f.right)
  assert(d.strikeL + d.strikeR < (f.strikeL + f.strikeR) * 0.08)
  writeStereo('review/fang.wav', rate, data)
} finally {
  await browser.close()
}

