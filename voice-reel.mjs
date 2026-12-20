import { writeFileSync } from 'node:fs'
import { voices } from './voices.js'

// Use the same oscillators and envelopes as the Web Audio bank.
const sampleRate = 48000
const { deaths } = voices({
  sampleRate,
  createBuffer(channels, length) {
    const data = Array.from({ length: channels }, () => new Float32Array(length))
    return { getChannelData: (i) => data[i] }
  },
})
const gap = Math.floor(0.18 * sampleRate)
const samples = deaths.reduce((count, b) => count + b.getChannelData(0).length + gap, 0)
const wav = Buffer.alloc(44 + 2 * samples)
wav.write('RIFF', 0)
wav.writeUInt32LE(wav.length - 8, 4)
wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16)
wav.writeUInt16LE(1, 20)
wav.writeUInt16LE(1, 22)
wav.writeUInt32LE(sampleRate, 24)
wav.writeUInt32LE(2 * sampleRate, 28)
wav.writeUInt16LE(2, 32)
wav.writeUInt16LE(16, 34)
wav.write('data', 36)
wav.writeUInt32LE(2 * samples, 40)
let at = 44
for (const sound of deaths) {
  for (const x of sound.getChannelData(0)) {
    wav.writeInt16LE(Math.round(24000 * x), at)
    at += 2
  }
  at += 2 * gap
}
writeFileSync(new URL('./review/deaths.wav', import.meta.url), wav)
