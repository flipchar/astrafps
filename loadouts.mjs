import { simulate } from './simulate.mjs'
import { writeFileSync } from 'node:fs'
const names = ['Hellspark', 'Bonebreaker', 'Volt Ripper', 'Starfall']
const results = []
const runs = Number(process.argv[2] || 8)
const drift = (Number(process.argv[4] || 0) * Math.PI) / 180
for (const [slot, name] of names.entries()) {
  for (const low of [false, true])
    for (let n = 0; n < runs; n++) {
      const seed = 664 + n * 139
      let shots = 0,
        dry = false,
        initial
      const g = simulate(seed, 0, low, {
        begin(g) {
          initial = g.ammo[slot]
          g.weapon = slot
        },
        trigger: drift
          ? (yaw, pitch, t) => ({
              yaw: yaw + drift * Math.sin(10.3 * t + seed),
              pitch: pitch + drift * Math.cos(8.7 * t + seed),
            })
          : undefined,
        select(g) {
          return g.ammo[slot] ? slot : 0
        },
        observe(id, p, w) {
          if (id === 'fire' && w === slot) shots++
          if (id === 'fire' && w !== slot) dry = true
        },
      })
      results.push({
        name,
        low,
        seed,
        done: g.done,
        seconds: g.time,
        damage: g.damageTaken,
        kills: g.kills,
        primary: g.byWeapon[slot],
        shots,
        dry,
        added: slot ? g.ammo[slot] + shots - initial : 0,
        left: g.ammo[slot],
        order: g.mill.order,
      })
    }
}
const mean = (a, key) => +(a.reduce((s, r) => s + Number(r[key]), 0) / a.length).toFixed(1)
console.table(
  names.map((name) => {
    const all = results.filter((r) => r.name === name),
      wins = all.filter((r) => r.done)
    return {
      name,
      wins: wins.length,
      total: all.length,
      seconds: mean(wins, 'seconds'),
      damage: mean(all, 'damage'),
      kills: mean(all, 'primary'),
      shots: mean(all, 'shots'),
      fallback: all.filter((r) => r.dry).length,
      added: mean(all, 'added'),
      left: mean(all, 'left'),
    }
  }),
)
if (process.argv[3]) writeFileSync('review/' + process.argv[3] + '.json', JSON.stringify(results, null, 2))
