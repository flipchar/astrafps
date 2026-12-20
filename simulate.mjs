import { game, rayBox } from './sim.js'
import { geometry, terrainHit } from './layouts.js'
import { Vector3 } from 'three'
import { millTarget } from './mill.js'
import { equip } from './arsenal.js'
function seed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function simulate(key = 664, start = 0, low = false, trial = null) {
  const random = seed(key)
  const splits = []
  const dt = 1 / 120
  let time = 0,
    kills = 0
  for (let k = trial ? 1 : start; k < (trial ? 2 : start ? 9 : 6); k++) {
    let map = geometry(k),
      g = game(k, map, trial?.observe, random)
    if (trial) trial.begin(g)
    const side=low?1:-1
    const circuit=[[0,6],[side*12,6],[side*13,0],[side*24,0],[side*26,6],[side*35,6],[side*38,0,side],
      [side*35,6],[side*26,6],[side*24,0],[side*13,0],[side*12,6],[-side*12,6],[-side*13,0],[-side*24,0],[-side*26,6],[-side*35,6],[-side*38,0,-side],
      [-side*35,6],[-side*26,6],[-side*24,0],[-side*13,0],[-side*12,6],[0,6],[0,-17]]
    let target,
      theta = 0
    for (let j = 0; j < 120 * 130 && !g.done && g.hp; j++) {
      if (j % 15 === 0) {
        let enemies = g.enemies.filter((e) => {
          let d = e.m.clone().sub(g.p)
          return (
            terrainHit(map.terrain, g.p, d) > 1 &&
            map.blocks.concat(map.spans).every((b) => rayBox(g.p, d, b) > 1)
          )
        })
        target = enemies.sort((a, b) => a.m.distanceTo(g.p) - b.m.distanceTo(g.p))[0]
        if (trial) equip(g, trial.select(g, target))
        else if (target)
          g.weapon =
            g.ammo[3] && (target.type === 5 || enemies.length >= 3) ? 3 : g.ammo[2] ? 2 : g.ammo[1] ? 1 : 0
      }
      const step=g.chapel && circuit[0]
      const rose=step && g.chapel.roses.find(r=>r.side===step[2] && r.lit===null)
      const fireRose=rose && g.p.x*rose.side>34*g.scale
      let aim = (fireRose?new Vector3(rose.x,rose.y,rose.z):target?.m || new Vector3(0, 1.65, -23 * g.scale)).clone().sub(g.p)
      let yaw = Math.atan2(-aim.x, -aim.z),
        pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
      // Apply aim error to the shot only, leaving the movement policy unchanged.
      const trigger = trial?.trigger?.(yaw, pitch, g.time)
      theta += dt * 0.78
      let dest = g.clear
        ? new Vector3(0, 0, -23 * g.scale)
        : new Vector3(Math.sin(theta) * 11 * g.scale, 0, Math.cos(theta) * 14 * g.scale)
      if(step){
        dest.set(step[0]*g.scale,0,step[1]*g.scale)
        if(!rose && Math.hypot(g.p.x-dest.x,g.p.z-dest.z)<1.9)circuit.shift()
      }else if (start || g.mill || g.chapel) {
        const valve = millTarget(g)
        if (valve && g.enemies.length < 6) dest.set(valve.x, 0, valve.z)
        if (low && g.mill?.upper === null)
          dest.set((g.p.z > -5 * g.scale ? 32 : 19) * g.scale, 0, -6 * g.scale)
        const seal = g.seals.find((s) => !s.taken)
        if (seal && g.wave > g.claimed && g.enemies.length < 4) dest = seal.clone()
        else if (!valve && !target && g.enemies.length) dest = g.enemies[0].m.clone()
        const feet = g.p.clone().setY(0.16)
        if (map.blocks.some((b) => rayBox(feet, dest.clone().sub(g.p).setY(0), b, 0.53) < 1)) {
          // Approach the north seal through the near side of the centre
          // pillar. Keep either shoulder clear of the two northern piers.
          if (k === 7 && g.p.z > -5 * g.scale && dest.z < -7 * g.scale)
            dest.set(Math.sign(g.p.x || 1) * 3 * g.scale, 1.65, -6 * g.scale)
          let best = Infinity,
            via
          for (const b of map.blocks)
            for (const s of [-1, 1])
              for (const u of [-1, 1]) {
                const q = new Vector3(b.x + s * (b.w + 1.6), g.p.y, b.z + u * (b.d + 1.6))
                const cost = q.distanceTo(g.p) + q.distanceTo(dest)
                if (
                  cost < best &&
                  map.blocks.every(
                    (c) =>
                      rayBox(feet, q.clone().sub(g.p).setY(0), c, 0.53) > 1 &&
                      rayBox(q.clone().setY(0.16), dest.clone().sub(q).setY(0), c, 0.53) > 1,
                  )
                ) {
                  best = cost
                  via = q
                }
              }
          if (via) dest = via
        }
      }
      let wish = dest.sub(g.p).applyAxisAngle(new Vector3(0, 1, 0), -yaw)
      g.step(dt, { x: wish.x, z: wish.z, yaw, pitch, trigger, jump: j % 150 < 3, shoot: !!target||!!fireRose })
    }
    if (trial) return g
    if (!g.done)
      console.log({
        stage: k,
        step:circuit[0],chapel:g.chapel,
        wave: g.wave,
        claimed: g.claimed,
        clear: g.clear,
        seals: g.seals.filter((s) => !s.taken).map((s) => s.toArray()),
        enemies: g.enemies.map((e) => e.m.toArray()),
      })
    if (!g.done)
      throw Error(
        'Arena ' +
          (k + 1) +
          ' failed at ' +
          g.time +
          ' with ' +
          g.hp +
          ' hp and ' +
          g.kills +
          ' kills at ' +
          g.p.toArray(),
      )
    splits.push({ time: g.time, kills: g.kills, byWeapon: g.byWeapon, peak: g.peak, order: g.mill?.order||g.chapel?.order })
    kills += g.kills
    time += g.time
  }
  return { kills, time, splits }
}
