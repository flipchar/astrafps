import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'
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
  const { stats, data } = await page.evaluate(async (rate) => {
    let seed = 991
    Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const output = new OfflineAudioContext(2, rate * 10, rate)
    const resume = output.resume.bind(output)
    window.AudioContext = function () {
      return output
    }
    output.resume = () => {}
    audio()
    const jobs = []
    const materials = ['stone', 'metal', 'ice', 'water']
    for (const [i, s] of materials.entries()) {
      for (const [t, event, speed] of [
        [0.06, 'step', 0],
        [0.34, 'step', 0],
        [0.62, 'step', 0],
        [0.9, 'step', 0],
        [1.21, 'jump', 0],
        [1.94, 'land', 12],
      ]) {
        jobs.push(
          output.suspend(2.5 * i + t).then(() => {
            sound(event, speed, null, null, 0, s)
            return resume()
          }),
        )
      }
    }
    const out = await output.startRendering()
    await Promise.all(jobs)
    const tracks = [0, 1].map((i) => out.getChannelData(i))
    const stats = materials.map((surface, i) => {
      const rms = (ch, t, d) => {
        let n = 0
        for (const a of tracks[ch].subarray((2.5 * i + t) * rate, (2.5 * i + t + d) * rate)) n += a * a
        return Math.sqrt(n / (d * rate))
      }
      return {
        surface,
        left: rms(0, 0.06, 0.22) / rms(1, 0.06, 0.22),
        right: rms(1, 0.34, 0.22) / rms(0, 0.34, 0.22),
        step: rms(0, 0, 1.18),
        land: rms(0, 1.94, 0.37),
      }
    })
    const pcm = new Int16Array(out.length * 2)
    for (let i = 0; i < out.length; i++)
      for (let j = 0; j < 2; j++) pcm[2 * i + j] = Math.round(32767 * tracks[j][i])
    const bytes = new Uint8Array(pcm.buffer)
    let raw = ''
    for (let i = 0; i < bytes.length; i += 16000) raw += String.fromCharCode(...bytes.subarray(i, i + 16000))
    return { stats, data: btoa(raw) }
  }, rate)
  console.table(stats)
  for (const s of stats) assert(s.land > s.step && s.left > 1 && s.right > 1 && s.step > 0.002)
  const pcm = Buffer.from(data, 'base64')
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(pcm.length + 36, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(2, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 4, 28)
  header.writeUInt16LE(4, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.length, 40)
  writeFileSync('review/footwork.wav', Buffer.concat([header, pcm]))
} finally {
  await browser.close()
}
