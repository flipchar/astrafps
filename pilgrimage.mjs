import { blueprint, tokens, whispers, loc, cell, U, index, interruptedEdges } from './atlas.js'
import { game, rayBox } from './sim.js'
import { terrainHit, elevation } from './layouts.js'
import { Vector3 } from 'three'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const dt = 1 / 120
function path(map, g, [tx, tz]) {
  const q = [index(g.p.x, g.p.z)],
    target = loc(tx, tz)
  const via = new Map([[q[0], null]])
  const cuts = interruptedEdges(map)
  const avoid = map.blocks.filter((b) => !b.wall && !b.open)
  for (let i = 0; i < q.length; i++) {
    const a = q[i]
    if (a === target) break
    for (let d of [1, -1, 256, -256]) {
      const b = a + d,
        t = map.tiles.get(b)
      if (
        !t ||
        via.has(b) ||
        cuts.has(a + b) ||
        avoid.some(
          (w) =>
            Math.abs(t.x * U - w.x) < w.w + 0.6 &&
            Math.abs(t.z * U - w.z) < w.d + 0.6 &&
            (!w.bottom || w.bottom < elevation(map.terrain, t.x * U, t.z * U) + 2),
        )
      )
        continue
      via.set(b, a)
      q.push(b)
    }
  }
  if (!via.has(target)) return null
  const way = []
  for (let a = target; a !== q[0]; a = via.get(a)) way.push(map.tiles.get(a))
  return way.reverse()
}
export function run(reverse = false, secrets = true, sweep = false, salvageDash = false) {
  const map = blueprint()
  const solids = map.blocks.concat(map.spans)
  const fired = [0, 0, 0, 0],
    empty = [0, 0, 0],
    collected = {}
  let dry = 0,
    dryFight = 0,
    longest = 0,
    streak = 0,
    pulled = 0
  const passed = new Set()
  const shortages = new Map()
  let restockAt = 0,
    stops = 0,
    found = 0,
    returnTo = null
  const detours = process.argv.includes('--detours')
  let key = 242,
    g = game(
      9,
      map,
      (kind, pos, w, item) => {
        if (kind === 'fire') fired[w]++
        if (kind === 'recoverAmmo') pulled++
        if (kind === 'loot') {
          const key = item?.drop ? 'drop' + (item.slot || w) : w
          collected[key] = (collected[key] || 0) + 1
        }
      },
      () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296,
    )
  let target,
    steps = 0,
    dist = 0
  const order = reverse ? [2, 3, 0, 1, 5, 4] : [0, 1, 2, 3, 4, 5]
  const go = (dest, boss = false, wait = 0) => {
    const route = path(map, g, dest)
    assert(route, 'route to ' + dest)
    route.push({ x: dest[0], z: dest[1] })
    let timer = 0,
      prev
    while (route.length || (boss && !g.clear) || wait-- > 0) {
      if (!g.hp || ++timer > 120 * 100)
        throw Error(
          'Failed to reach ' +
            dest +
            ' from ' +
            g.p.toArray() +
            ' heading ' +
            JSON.stringify(route[0]) +
            ' at ' +
            g.time +
            ' hp ' +
            g.hp +
            ' kills ' +
            g.kills,
        )
      if (++steps % 13 === 1) {
        target = g.enemies
          .filter((e) => {
            const d = e.m.clone().sub(g.p)
            return (
              e.hp > 0 &&
              d.length() < 55 &&
              terrainHit(map.terrain, g.p, d) > 1 &&
              solids.every((b) => b.open || rayBox(g.p, d, b) > 1)
            )
          })
          .sort((a, b) => a.m.distanceToSquared(g.p) - b.m.distanceToSquared(g.p))[0]
        if (target)
          g.weapon =
            g.ammo[3] && (target.type === 5 || target.type === 3)
              ? 3
              : g.ammo[2]
                ? 2
                : g.ammo[1] && target.m.distanceTo(g.p) < 13
                  ? 1
                  : 0
      }
      const next =
          route[0] ||
          (boss
            ? { x: 3.6 * Math.sin(timer * dt * 0.94), z: -52 + 3.6 * Math.cos(timer * dt * 0.94) }
            : { x: g.p.x / U, z: g.p.z / U }),
        wish = new Vector3(next.x * U - g.p.x, 0, next.z * U - g.p.z)
      if (route.length && wish.length() < 1.77) {
        route.shift()
        continue
      }
      // Test a conservative detour policy. Take a visible straight route
      // on foot, then rejoin the original path at the exact departure point.
      if (
        detours &&
        !boss &&
        g.ground &&
        !returnTo &&
        g.time >= restockAt &&
        g.ammo.slice(1).every((n) => !n)
      ) {
        restockAt = g.time + 0.48
        const path = g.journey
          .supplies()
          .slice(1)
          .filter(
            (r) =>
              r &&
              r.distance < 22 &&
              r.path.length === 1 &&
              !r.tip &&
              Math.abs(r.item.pos.y + 0.78 - g.p.y) < 0.2 &&
              g.sight(g.p, r.item.pos, 0.5),
          )
          .sort((a, b) => a.distance - b.distance)[0]
        if (path && g.journey.findAmmo(path.slot)) {
          returnTo = g.p.clone()
          restockAt = g.time + 5
          stops++
        }
      }
      if (returnTo) {
        const b = g.journey.bearing(0)
        if (b && g.time < restockAt - 2.5) wish.set(Math.sin(b.angle), 0, -Math.cos(b.angle))
        else {
          if (g.journey.detour) g.journey.detour = null
          wish.subVectors(returnTo, g.p).setY(0)
          if (wish.length() < 1 || g.time > restockAt) {
            if (g.ammo.slice(1).some(Boolean)) found++
            returnTo = null
          }
        }
      }
      const aim = target ? target.m.clone().sub(g.p) : wish.clone(),
        yaw = Math.atan2(-aim.x, -aim.z),
        pitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
      wish.applyAxisAngle(new Vector3(0, 1, 0), -yaw)
      prev = g.p.clone()
      const dashTap =
        salvageDash &&
        g.ground &&
        !g.ammo[2] &&
        g.dash <= 0 &&
        steps % 6 === 0 &&
        wish.length() > 5 &&
        g.loot.some(
          (l) =>
            l.drop &&
            l.slot &&
            l.wait <= 0 &&
            l.pos.distanceToSquared(g.p) < 6 ** 2 &&
            Math.abs(l.pos.y - g.p.y) < 2.5,
        )
      g.step(dt, {
        x: wish.x,
        z: wish.z,
        yaw,
        pitch,
        shoot: !!target,
        jump: !returnTo && !!target && steps % 120 < 2,
        dashTap,
      })
      dist += g.p.distanceTo(prev)
      for (let i = 0; i < 3; i++) if (!g.ammo[i + 1]) empty[i]++
      if (!(g.ammo[1] || g.ammo[2] || g.ammo[3])) {
        dry++
        if (process.argv.includes('--audit') && target && dry % 12 === 1) {
          const district = g.journey.area
          const row = shortages.get(district) || { district, empty: 0, seen: 0, close: 0 }
          row.empty++
          const supplies = g.loot.filter(
            (l) => l.type === 'ammo' && l.wait <= 0 && g.journey.seen.has(index(l.pos.x, l.pos.z)),
          )
          if (supplies.length) row.seen++
          if (supplies.some((l) => l.pos.distanceToSquared(g.p) < 30 ** 2)) row.close++
          shortages.set(district, row)
        }
        if (target) dryFight++
        longest = Math.max(longest, ++streak)
      } else streak = 0
      if (steps % 6 === 0)
        for (const l of g.loot) {
          if (
            l.drop &&
            l.slot &&
            l.wait <= 0 &&
            l.pos.distanceToSquared(g.p) < 7 ** 2 &&
            Math.abs(l.pos.y - g.p.y) < 2.5
          )
            passed.add(l)
        }
      if (g.done) break
    }
  }
  assert(!path(map, g, tokens[1]))
  assert(!path(map, g, tokens[3]))
  assert(!path(map, g, [0, -60]))
  assert(!path(map, g, [-58, -26]))
  function secret(i) {
    if (!secrets) return
    go(whispers[i])
    go(tokens[6 + i])
    assert(g.journey.secrets & (64 << i))
  }
  const highWest = [-21, -15],
    highEast = [24, -17]
  assert(!path(map, g, highWest) && !path(map, g, highEast))
  secret(0)
  for (const i of order) {
    if (i === 1) secret(1)
    if (i === 3) secret(2)
    if ((i === 4 && !reverse) || (i === 5 && reverse)) secret(3)
    // The south Archive pad can put us on the Lunarium. The wheel is
    // below its northern lip, so finish the drop after reaching its X/Z.
    go(tokens[i], false, i === 0 ? 60 : 0)
    assert(
      g.journey.mask & (1 << i),
      'token ' + i + ' position ' + g.p.toArray() + ' velocity ' + g.vel.toArray() + ' time ' + g.time,
    )
    if (i === 0 || i === 2) {
      assert(path(map, g, tokens[i + 1]))
      assert(!path(map, g, i === 0 ? highWest : highEast))
    }
    if (i === 1 || i === 3) {
      if (i === 1 && sweep) {
        go([-53, -19])
        go([-58, -26], false, 125)
        assert.equal(g.journey.pearl, 1)
        go([-53, -39])
        go([-48, -26], false, 125)
        assert.equal(g.journey.pearl, 3)
        assert(!path(map, g, [-39, -23]))
        go([-37, -16])
      }
      const high = i === 1 ? highWest : highEast
      assert(path(map, g, high))
      if (sweep) {
        go(high)
        go([i === 1 ? -7 : 7, -8])
      }
    }
    if (i === order[1]) {
      assert(!path(map, g, tokens[4]) && !path(map, g, tokens[5]))
    }
    if (i === order[3]) {
      const flank = reverse ? [-30, -17] : [21, -21]
      go(flank)
      go(reverse ? [-42, -26] : [21, -25])
    }
    if ((g.journey.mask & 48) !== 48) assert(!path(map, g, [0, -60]))
  }
  go([0, -51], true)
  if (sweep) {
    const warp = (from, to) => {
      go(from)
      g.step(dt, { x: 0, z: 0, pitch: 0, yaw: 0, useTap: true })
      assert.equal(g.p.z, to)
    }
    warp([0, -57], -24)

    let stalled = null
    for (let trial = 0; trial < Math.ceil(g.journey.total / 5) && g.kills < g.journey.total; trial++) {
      const dist = (a) => Math.hypot(g.p.x - a.x, g.p.z - a.z)
      const a = g.journey.remaining().sort((a, b) => dist(a) - dist(b))[0]
      const dest = [cell(a.x), cell(a.z)]
      let safe, fallback
      for (const [x, z] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const q = [dest[0] + x, dest[1] + z]
        if (path(map, g, q)) {
          // A reachable neighbour can be on the opposite side of a
          // column. After a dry pass, flank to a clear firing angle.
          if (a === stalled && a.isVector3) {
            fallback ??= q
            const eye = new Vector3(q[0] * U, 0, q[1] * U)
            eye.y = g.groundHeight(eye) + 1.65
            if (!g.sight(eye, a)) continue
          }
          safe = q
          break
        }
      }
      safe ??= fallback
      assert(safe, JSON.stringify(dest))
      const prev = g.kills
      go(safe, false, 240)
      stalled = g.kills === prev ? a : null
      if (g.kills === prev && trial % 10 === 0)
        console.log('unresolved', dest, g.p.toArray(), a, g.enemies.find((e) => e.m === a)?.patrol)
    }
    assert.equal(g.kills, g.journey.total)
    warp([0, -4], -342)
  }
  go([0, -60])
  assert(g.done)
  if (shortages.size) console.table([...shortages.values()])
  if (detours) {
    console.log({ stops, found })
    assert(found > 0 && found === stops)
  }
  if (secrets) assert.equal(g.journey.secrets, 960)
  console.log({
    reverse,
    secrets,
    kills: g.kills,
    seconds: g.time,
    distance: Math.round(dist),
    hp: g.hp,
    ammo: g.ammo,
    fired,
    collected,
    pulled,
    drySeconds: empty.map((n) => Math.round(n * dt)),
    fallbackSeconds: [dry, dryFight, longest].map((n) => Math.round(n * dt)),
    missedNearby: [1, 2, 3].map((i) => [...passed].filter((l) => l.slot === i && l.wait <= 0).length),
    byWeapon: g.byWeapon,
  })
  return g.journey.snapshot()
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--audit') || process.argv.includes('--detours'))
    run(true, false, false, process.argv.includes('--salvage'))
  else if (process.argv.includes('--salvage')) run(true, false, false, true)
  else {
    run(false, true, true)
    run(true, false)
  }
}
