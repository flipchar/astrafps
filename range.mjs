import { game, delay } from './sim.js'
import { blueprint } from './atlas.js'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
const map = blueprint()
map.monsters = []
const g = game(
  9,
  map,
  () => {},
  () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
)
let seed = 502
const enemies = g.enemies
const samples = 160
const table = []
for (const distance of [4, 8, 12, 16, 24]) {
  for (const w of [0, 1, 2, 3]) {
    const values = []
    for (let n = 0; n < samples; n++) {
      g.p.set(-228, 1.65, 120)
      g.weapon = w
      g.cool = 0
      g.ammo[w] = Infinity
      const target = {
        type: 0,
        age: 1,
        hp: 500,
        size: 0.78,
        m: new Vector3(-228, 1.65, 120 - distance),
        dazed: 5,
        flash: 0,
        strike: 0,
      }
      enemies.length = 0
      enemies.push(target)
      g.step(1 / 120, { x: 0, z: 0, pitch: 0, yaw: 0, shoot: true })
      for (let i = 0; i < 110 && g.shots.length; i++) g.step(1 / 120, { x: 0, z: 0, pitch: 0, yaw: 0 })
      assert.equal(g.shots.length, 0)
      values.push(500 - target.hp)
    }
    const mean = values.reduce((a, b) => a + b) / samples
    assert(mean > 0)
    table.push({
      distance,
      w,
      min: Math.min(...values),
      max: Math.max(...values),
      mean: +mean.toFixed(1),
      dps: Math.round(mean / delay[w]),
      oneShot: Math.round((values.filter((d) => d >= 48).length / samples) * 100),
    })
  }
}
console.table(table)
// Repeated fourteen-round bursts against an isolated Fang-sized target.
// Count actual hits on the axis, excluding the opening ramp from sustained fire.
const burstTable = []
for (const distance of [12, 24, 36, 48]) {
  const hits = [0, 0, 0],
    shots = [0, 0, 0]
  for (let n = 0; n < 100; n++) {
    const lab = game(
      0,
      { terrain: [], pads: [], blocks: [] },
      () => {},
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    )
    lab.wave = 6
    lab.p.set(0, 1.65, 21)
    lab.weapon = 2
    const target = {
      type: 0,
      age: 1,
      hp: 500,
      size: 0.78,
      m: new Vector3(0, 1.65, 21 - distance),
      dazed: 5,
      flash: 0,
      strike: 0,
    }
    lab.enemies.push(target)
    for (let i = 0; i < 120; i++) {
      const ammo = lab.ammo[2],
        hp = target.hp
      lab.step(1 / 120, { x: 0, z: 0, pitch: 0, yaw: 0, shoot: true })
      if (lab.ammo[2] === ammo) continue
      const slot = lab.burstIndex === 0 ? 0 : lab.burstIndex < 6 ? 1 : 2
      hits[slot] += Number(target.hp < hp)
      shots[slot]++
    }
  }
  assert.equal(hits[0], 100)
  assert.equal(shots[2], 800)
  const [first, early, sustained] = hits.map((h, i) => +((100 * h) / shots[i]).toFixed(1))
  burstTable.push({ distance, first, early, sustained })
}
assert(burstTable[0].sustained === 100 && burstTable[3].sustained < 40)
console.table(burstTable)
