import { game } from './sim.js'
import { blueprint } from './atlas.js'
import { Vector3 } from 'three'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
const idle = { x: 0, z: 0, pitch: 0, yaw: 0 }
function metrics(name, values) {
  values.sort((a, b) => a - b)
  const at = (f) => values[Math.floor(values.length * f)].toFixed(3)
  console.log(name, 'ms median', at(0.5), 'p95', at(0.95), 'p99', at(0.99))
}
for (const remote of [0, 320]) {
  const samples = [],
    routes = []
  let end
  for (let run = 0; run < 4; run++) {
    const world = blueprint(),
      g = game(
        9,
        world,
        () => {},
        () => 0.5,
      )
    const j = g.journey
    g.p.set(0, 1.65, 46)
    j.restore({ ...j.snapshot(), mask: 63 })
    for (let i = 0; i < remote; i++) {
      const m = new Vector3(223 + (i % 20), 3, -288 + Math.floor(i / 20))
      g.enemies.push({ m, type: 1, hp: 38, size: 0.74, age: 3, patrol: 1000 + i })
    }
    for (let i = 0; i < remote / 2; i++)
      g.loot.push({ type: 'ammo', drop: true, pos: new Vector3(220, 3, -300), wait: i % 2 ? 0 : Infinity })
    for (let tick = 0; tick < 600; tick++) {
      const now = performance.now()
      g.step(1 / 120, idle)
      if (run) samples.push(performance.now() - now)
      g.hp = 100
    }
    const result = [g.damageTaken, g.enemies.length - remote, g.shots.length, g.journey.area]
    if (end) assert.deepEqual(result, end)
    end = result
    g.clear = true
    for (let i = 0; i < 480; i++) j.dead.add(i)
    for (let i = 0; i < 80; i++) {
      const now = performance.now()
      const r = j.routes().find((r) => r.name === 'Patrol')
      if (run) routes.push(performance.now() - now)
      assert(r)
    }
  }
  console.log('remote', remote, 'damage, active, projectiles, district', end)
  metrics('simulation tick', samples)
  metrics('post-Warden route', routes)
}
