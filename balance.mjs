import { Vector3 } from 'three'
import { game, sizes } from './sim.js'
import { blueprint, names } from './atlas.js'

// Equal aim, no relics, main trigger held. Allow the last rocket to arrive.
// Ignore overkill by giving all stationary targets the same high health.
function sample(weapon, distance, count) {
  let seed = 113,
    rounds = 0,
    damage = 0,
    seconds = 0
  for (let trial = 0; trial < 8; trial++) {
    const g = game(
      0,
      { pads: [], blocks: [], scale: 2 },
      (id) => {
        if (id === 'fire') rounds++
      },
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    )
    g.wave = 6
    g.weapon = weapon
    g.ammo[weapon] = 999
    g.p.set(0, 1.65, 20)
    for (const x of [0, -2.5, 2.5].slice(0, count)) {
      g.enemies.push({
        m: new Vector3(x, 1.65, 20 - distance),
        size: sizes[0],
        type: 0,
        age: 1,
        hp: 100000,
        dazed: 60,
        flash: 0,
        strike: 0,
      })
    }
    for (let n = 0; n < 120 * 10; n++) g.step(1 / 120, { x: 0, z: 0, pitch: 0, yaw: 0, shoot: n < 120 * 8 })
    seconds += 8
    for (const e of g.enemies) damage += 100000 - e.hp
  }
  return { dps: Math.round(damage / seconds), perShot: +(damage / rounds).toFixed(1), rounds: rounds / 8 }
}
for (const [id, weapon] of ['Hellspark', 'Bonebreaker', 'Volt Ripper', 'Starfall'].entries()) {
  console.log(weapon, ...[4, 12, 24, 40].map((d) => sample(id, d, 1)), 'three at 12m', sample(id, 12, 3))
}
const world = blueprint()
function role(m) {
  return ['keeper', 'storm', 'shrike', 'battery', 'helix', 'reaver', 'nest', 'ray'].find((_, j) => m[j + 6]) ||
    (m[4] ? 'archer' : ['fang', 'wisp', 'blight', 'ram', 'oracle', 'boss'][m[2]])
}
const run = game(9, world, () => {}, () => .5)
const contacts = new Map()
for (let i=0; i<120*10 && run.hp>0; i++) {
  run.step(1/120,{ x:0,z:-1,yaw:0,pitch:0 })
  for (const e of run.enemies) {
    const key=role(world.monsters[e.patrol])
    if (!contacts.has(key)) contacts.set(key,Math.round(162-run.p.z))
  }
}
console.log('First activation, metres north of spawn', Object.fromEntries(contacts))
for (let i = 0; i < 6; i++) {
  const cast = {}
  for (const m of world.monsters.filter((a) => a[3] === i)) {
    const key = role(m)
    cast[key] = (cast[key] || 0) + 1
  }
  console.log(names[i], cast)
}
