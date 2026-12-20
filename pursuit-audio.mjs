import { chromium } from 'playwright-core'
import { writeStereo } from './stereo-wav.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { game } from './sim.js'
import { blueprint } from './atlas.js'
// Record the first real patrol to follow a running jump on Flywheel.
const g = game(
  9,
  blueprint(),
  () => {},
  () => 0.5,
)
g.journey.restore({ ...g.journey.snapshot(), mask: 12 })
g.p.set(161, 14.25, -96)
const frames = []
let run = false,
  attacker
for (let i = 0; i < 1200; i++) {
  const dx = g.p.x - 150
  g.step(1 / 120, {
    yaw: Math.PI / 2,
    pitch: 0,
    x: 0,
    z: run && dx > -18 ? -1 : 0,
    jumpTap: i === 95 || (run && dx < -4.3 && dx > -5.2),
  })
  if (g.enemies.some((e) => e.deck?.flywheel && e.type === 0)) run = true
  attacker ??= g.enemies.find((e) => e.vault?.gap)
  if (!attacker) continue
  frames.push([attacker.vault?.progress ?? 1, ...attacker.m.toArray(), ...g.p.toArray()])
  if (!attacker.vault) break
}
assert(frames.length > 138 && frames.at(-1)[0] === 1)
console.log('Patrol', attacker.patrol, frames.length, 'ticks')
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
      const output = new OfflineAudioContext(2, rate * 10, rate)
      const resume = output.resume.bind(output)
      window.AudioContext = function () {
        return output
      }
      output.resume = () => {}
      audio()
      const jobs = []
      const names = ['right', 'left', 'front', 'rear', 'turn', 'interrupted']
      const distanceToSquared = function (p) {
        return (this.x - p.x) ** 2 + (this.y - p.y) ** 2 + (this.z - p.z) ** 2
      }
      for (const [i, name] of names.entries()) {
        const vault = { progress: 0 },
          e = { vault, hp: 48, m: { distanceToSquared } }
        let bound = false
        for (let j = 0; j < frames.length; j += 2) {
          jobs.push(
            output.suspend(0.05 + i * 1.65 + j / 120).then(() => {
              const [u, x, y, z, X, Y, Z] = frames[j]
              const p = { x: X, y: Y, z: Z }
              vault.progress = u
              Object.assign(e.m, { x, y, z })
              const yaw =
                name === 'right'
                  ? 0
                  : name === 'left'
                    ? Math.PI
                    : name === 'rear'
                      ? Math.PI / 2
                      : name === 'turn'
                        ? u > 0.48
                          ? Math.PI
                          : 0
                        : -Math.PI / 2
              if (name === 'interrupted' && u > 0.46) e.hp = 0
              if (u >= 1) e.vault = null
              const playing = leaps({ p, enemies: [e] }, yaw)
              if (e.hp === 0 && playing) throw Error('dead attacker audible')
              if (j === 0) sound('claws', 0, e.m, p, yaw)
              if (!bound && u >= 0.32) {
                sound('bound', 0, e.m, p, yaw)
                bound = true
              }
              if (j + 2 >= frames.length) {
                leaps({ p, enemies: [] }, yaw)
                if (e.hp) sound('rake', 0, e.m, p, yaw)
              }
              return resume()
            }),
          )
        }
      }
      const out = await output.startRendering()
      await Promise.all(jobs)
      const tracks = [0, 1].map((i) => out.getChannelData(i))
      const stats = names.map((name, i) => {
        const rms = (ch, t, d) => {
          let n = 0
          for (const v of tracks[ch].subarray((1.65 * i + t + 0.05) * rate, (1.65 * i + t + 0.05 + d) * rate))
            n += v * v
          return Math.sqrt(n / (d * rate))
        }
        return {
          name,
          early: rms(0, 0.27, 0.25) / rms(1, 0.27, 0.25),
          late: rms(0, 0.78, 0.28) / rms(1, 0.78, 0.28),
          growl: rms(0, 0.78, 0.13) + rms(1, 0.78, 0.13),
          tail: rms(0, 1, 0.14) + rms(1, 1, 0.14),
        }
      })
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
  const [right, left, front, rear, turn, interrupted] = stats
  assert(right.late < 0.5 && left.late > 2)
  assert(turn.early < 0.5 && turn.late > 2)
  assert(rear.growl > front.growl * 1.2)
  assert(interrupted.tail < front.tail * 0.07)
  writeStereo('review/pursuit.wav', rate, data)
} finally {
  await browser.close()
}
