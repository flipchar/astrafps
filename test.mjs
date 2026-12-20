import { simulate } from './simulate.mjs'
import { total, frostTotal } from './sim.js'
import assert from 'node:assert/strict'
const { kills, time, splits } = simulate()
for (let stage of splits)
  assert.equal(
    stage.kills,
    stage.byWeapon.reduce((a, b) => a + b, 0),
  )
assert.equal(kills, total)
assert(time >= 300)
assert.equal(splits[1].order[1],1)
const lower=simulate(664,0,true)
assert.equal(lower.splits[1].order[1],2)
assert.deepEqual(splits[2].order,[0,1,2,4,3,5])
assert.deepEqual(lower.splits[2].order,[0,1,3,5,2,4])
assert.equal(lower.kills,total)
assert(lower.time>=300)
console.log('Lower route',lower.splits[1],lower.time)
console.table(splits)
console.log({ kills, time })
const rime = simulate(664, 6)
assert.equal(rime.kills, frostTotal)
console.table(rime.splits)
console.log({ kills: rime.kills, time: rime.time })
