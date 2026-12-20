import { specialDisplay } from './special.js'
import { blastDamage, blastWindow } from './airburst.js'
import { nextLoaded, equip, quickSlot } from './arsenal.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, PerspectiveCamera, Group } from 'three'
import { rainWake } from './rainWake.js'
import { shearRain } from './rainRide.js'
import { gullRun } from './gull-study.mjs'
import { leadRunner, armBow } from './mantis.js'
import { sightGeometry } from './accuracy.js'
import { game, sizes } from './sim.js'
import { millTarget, pressure, mains } from './mill.js'
import { blueprint } from './atlas.js'
import { geometry, terrainHit, elevation, terraces } from './layouts.js'
const V = (...a) => new Vector3(...a),
  dt = 1 / 120
function near(x, y, eps = 0.0001) {
  assert(Math.abs(x - y) < eps, x + ' differs from ' + y)
}
const idle = { x: 0, z: 0, pitch: 0, yaw: 0 }
test('Gullwing archer never leads off an edge, around a turn, or onto the lower court', () => {
  const perch = blueprint().monsters.find((a) => a[4]?.lanes)[4]
  for (const [x, y, z, dx, dz, lead] of [
    [-126, 16.15, 78, -12, 0, true],
    [-142, 16.15, 78, 12, 0, true],
    [-146, 16.15, 70, 0, -12, true],
    [-146, 16.15, 49, 0, 12, true],
    [-146, 16.15, 55, 0, -12, false],
    [-126, 16.15, 78, -12, 8, false],
    [-146, 1.65, 70, 0, -12, false],
    [-146, 16.15, 70, 0, -30, false],
    [-146, 16.15, 70, 0, 0, false],
    [-153, 16.15, 48, -12, 0, false],
  ]) {
    const p = V(x, y, z),
      g = { p, vel: V(dx, 0, dz), ground: true }
    const e = { m: V(-153, 18, 60), lock: p.clone(), age: 2, tell: 0, size: 1, perch }
    armBow(e, e.m.distanceTo(p))
    assert(!leadRunner(e, g, () => false))
    assert.equal(!!leadRunner(e, g, () => true), lead)
  }
})
for (const hz of [30, 60, 120]) {
  for (const action of ['run', 'cut', 'jump'])
    test('Gullwing two turns ' + action + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = m.monsters.filter((a) => a[4]?.lanes)
      const cues = [],
        locks = new Map()
      const g = game(
        9,
        m,
        (id) => {
          if (id === 'bowLift') cues.push(g.time)
        },
        () => 0.5,
      )
      g.p.set(-110, 13.65, 106)
      for (let i = 0; i < 7 * hz; i++) {
        const after = action === 'jump' ? g.time - cues.at(-1) : Infinity
        const c = gullRun(g, (i * 120) / hz, after)
        const e = g.enemies[0],
          wing = e?.ports?.find((a) => a.lead)
        if (wing) {
          if (!locks.has(wing)) locks.set(wing, wing.target.clone())
          assert(wing.target.equals(locks.get(wing)))
          if (action === 'cut' && !wing.lead.northSouth && !wing.broken && e.tell > 0.62) {
            const d = wing.m.clone().sub(g.p).normalize()
            c.trigger = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) }
            c.tap = true
          }
        }
        g.step(1 / hz, c)
      }
      assert.deepEqual(
        [...locks.keys()].map((a) => a.lead.northSouth),
        [false, true],
      )
      assert.equal(cues.length, action === 'cut' ? 1 : 2)
      assert.equal(g.damageTaken, action === 'cut' ? 14 : action === 'jump' ? 0 : 28)
      assert(g.p.x < -154 && g.ground)
    })
}
test('Rain Court keeps overlapping wakes in one bounded mesh and retires all spray', () => {
  const group = new Group()
  const water = rainWake(group)
  const mesh = group.children[0]
  const g = { time: 1 }
  let cues = 0
  for (let i = 0; i < 1000; i++) {
    g.time += dt
    const x = i % 2 ? 1 : -1
    const z = 120 + 3.4 * ((i % 3) - 1)
    shearRain(g, V(-96 + x, 16, z), -96 - x, 15, z, dt, () => cues++)
    water.update(g, true)
    assert.equal(mesh.geometry.instanceCount, Math.min(3, i + 1) * 204)
    const latest = water.wakes.value[Math.min(2, i)]
    near(latest.x, dt / 2)
    near(latest.y, 15.5)
    near(latest.z, z - 120)
    assert.equal(latest.w, x)
    assert(g.rainWakes.length <= 3)
  }
  assert.equal(cues, 1000)
  assert.equal(group.children.length, 1)
  assert(mesh.geometry.isInstancedBufferGeometry)
  assert((mesh.geometry.index.count * mesh.geometry.instanceCount) / 3 < 10000)
  water.update(g, false)
  assert(!mesh.visible)
  g.time++
  water.update(g, true)
  assert(!mesh.visible)
  assert.equal(mesh.geometry.instanceCount, 0)
  water.dispose()
})
for (const hz of [30, 60, 120]) {
  for (const dir of [-1, 1])
    for (const offset of [-2.4, 0, 2.4]) {
      test('Rainrunner crossing ' + [hz, dir, offset], () => {
        const m = blueprint()
        m.monsters = []
        const sounds = []
        const g = game(9, m, (id) => sounds.push(id))
        const j = g.journey
        g.p.set(dir === 1 ? -110 : -30, dir === 1 ? 13.65 : 16.85, 120 + offset)
        let launched = false,
          wet = false,
          arrived = false
        for (let i = 0; i < 6 * hz; i++) {
          const dashTap = !launched && i > 0 && (dir === 1 || g.p.x <= -77)
          const prev = j.slingRide
          g.step(1 / hz, { ...idle, yaw: (-dir * Math.PI) / 2, z: -1, dashTap })
          if (j.slingRide) {
            launched = true
            assert(j.slingRide.rainrunner)
            if (Math.abs(g.p.x + 96) < 1) {
              wet = true
              assert(g.p.y < 17.15 && g.p.y > 15.5)
            }
          }
          if (prev && !j.slingRide) {
            arrived = true
            break
          }
        }
        assert(launched && wet && arrived && g.ground)
        near(g.p.x, dir === 1 ? -80 : -110)
        near(g.p.y, dir === 1 ? 16.85 : 13.65)
        near(g.p.z, 120)
        assert.equal(j.landmark, dir === 1 ? 'Rainrunner' : 'Stormwalk')
        assert.equal(sounds.filter((a) => a === 'thunder').length, 1)
        assert.equal(sounds.filter((a) => a === 'jetBreak').length, 1)
        assert.equal(g.rainWakes[0].direction, dir)
        assert.equal(g.rainWakes[0].jet, 0)
        assert(g.dash <= 0)
        assert.equal(j.mask, 0)
      })
    }
  test('Rainrunner upper and lower lanes ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    for (const y of [1.65, 16.85]) {
      g.p.set(-30, y, 120)
      g.vel.set(0, 0, 0)
      for (let i = 0; i < 2 * hz; i++) g.step(1 / hz, { ...idle, x: -1 })
      near(g.p.y, y)
      if (y < 2) assert(g.p.x > -39)
      else assert(g.p.x < -52)
    }
  })
  for (const origin of ['bridge', 'storm', 'court']) {
    test('Waterfall pursuit from ' + origin + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const sounds = []
      const g = game(
        9,
        m,
        (id) => sounds.push(id),
        () => 0.5,
      )
      const reverse = origin === 'storm'
      const elevated = origin !== 'court'
      const from = elevated ? m.spans.find((b) => (reverse ? b.storm : b.rainrunner)) : null
      const target = m.spans.find((b) => (reverse ? b.rainrunner : b.storm))
      const x = reverse ? -110 : elevated ? -79 : -102
      const e = {
        type: 0,
        patrol: 789,
        m: V(x, (from?.h ?? 0) + sizes[0] * 1.39, 120),
        deck: from,
        hp: 48,
        size: sizes[0],
        age: 2,
        phase: 0,
        flash: 0,
        strike: 0,
        timer: 0.2,
        gait: 0,
        stride: 0,
        charge: 0,
        wind: 0,
      }
      g.enemies.push(e)
      g.p.set(reverse ? -81 : -110, target.h + 1.65, 120)
      let wet = false
      for (let i = 0; i < hz * 4 && e.deck !== target; i++) {
        g.step(1 / hz, idle)
        if (Math.abs(e.m.x + 96) < 1) {
          wet = true
          assert(e.vault?.gap && e.m.y > 14 && e.m.y < 17)
        }
      }
      assert.equal(wet, elevated)
      assert.equal(sounds.filter((s) => s === 'jetBreak').length, elevated ? 1 : 0)
      if (elevated) assert.equal(g.rainWakes[0].direction, reverse ? 1 : -1)
      assert.equal(e.deck, target)
      assert.equal(sounds.filter((s) => s === 'claws').length, 1)
      assert(sounds.includes('rake'))
    })
  }
}
for (const hz of [30, 60, 120]) {
  for (const [pos, x, z, tip] of [
    [[-110, 13.65, 116], -32, 8, 'Jump northwest'],
    [[-156, 16.15, 48], -18, 20, 'Jump southeast'],
    [[-156, 1.65, 78], -21, 13, 'Jump north'],
    [[-67, 16.85, 120], -24, 8, 'Dash west'],
    [[-156, 16.15, 48], -10, 20, 'Jump southeast'],
  ])
    test('Gullwing marker from ' + pos + ' toward ' + [x, z] + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m),
        j = g.journey
      g.p.set(...pos)
      g.step(1 / hz, idle)
      j.seen = new Set(m.tiles.keys())
      assert(j.place(x, z, true))
      let flight = false,
        balcony = false
      for (let i = 0; j.pin && i < 14 * hz; i++) {
        const a = j.bearing(0)
        assert(a)
        if (!i) assert.equal(a.name, tip)
        const jumpTap =
          a.name.includes('Jump') &&
          [
            [-110, 97],
            [-126, 78],
            [-156, 72],
          ].some(([u, v]) => Math.hypot(g.p.x - u, g.p.z - v) < 2)
        const dashTap =
          a.name.includes('Dash') &&
          Math.abs(g.p.z - 120) < 2 &&
          (Math.abs(g.p.x + 80) < 2 || Math.abs(g.p.x + 110) < 2)
        g.step(1 / hz, { ...idle, x: Math.sin(a.angle), z: -Math.cos(a.angle), jumpTap, dashTap })
        flight ||= !!j.slingRide?.gull
        balcony ||= j.landmark === 'Gullwing' && g.ground
        if (pos[1] > 10 || balcony) assert(g.p.y >= 13.64)
      }
      assert.equal(flight, pos[1] > 10)
      assert(balcony && !j.pin)
      assert.equal(j.mask, 0)
    })
  test('Gullwing leaves the drop and unscripted jumps free at ' + hz, () => {
    for (const jump of [false, true]) {
      const g = game(9, { ...blueprint(), monsters: [] })
      g.p.set(-110, 13.65, 97)
      g.step(1 / hz, idle)
      for (let i = 0; i < 1.6 * hz; i++) {
        g.step(1 / hz, { ...idle, x: jump ? 1 : 0, z: jump ? 0 : -1, jumpTap: jump && i === 0 })
        assert(!g.journey.slingRide)
      }
      assert(g.p.y < 10)
    }
  })
}
test('Rainrunner upper pins use the west elbow and the correct dash direction', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m),
    j = g.journey
  for (const [x, y, target, direction] of [
    [-30, 16.85, -18, 'west'],
    [-110, 13.65, -10, 'east'],
  ]) {
    g.p.set(x, y, 120)
    g.step(dt, idle)
    for (const k of m.tiles.keys()) j.seen.add(k)
    assert(j.place(target, 20, true))
    const a = j.routes().find((b) => b.name === 'Marker')
    assert.equal(a.tip, 'Dash ' + direction)
    assert(a.path.every((p) => p.z === 20))
  }
})
for (const hz of [30, 60, 120, 240])
  for (const style of ['run', 'dash', 'jump', 'deck'])
    test('Mirror ramp ' + style + ' at ' + hz + ' Hz', () => {
      const g = game(9, { ...blueprint(), monsters: [] })
      const deck = style === 'deck'
      g.journey.restore({
        ...g.journey.snapshot(),
        mask: 63,
        pos: deck ? [44, 16.15, -329] : [53, 10.65, -312],
      })
      let peak = 0
      for (let i = 0; i < Math.floor(hz * 1.6); i++) {
        const act = i === Math.round(hz * 0.28)
        g.step(1 / hz, {
          ...idle,
          yaw: Math.PI / 2,
          z: -1,
          dashTap: act && style === 'dash',
          jumpTap: act && style === 'jump',
        })
        const lift = g.p.y - 1.65 - g.groundHeight(g.p)
        if (!g.ground) peak = Math.max(peak, lift)
        if (style === 'dash' || style === 'run') {
          assert(g.ground)
          near(lift, 0)
        }
      }
      if (deck) assert(peak > 10)
      else if (style === 'jump') assert(peak > 2)
      else near(g.p.x, style === 'run' ? 34.3 : 30.3, 0.8)
    })
function advance(g, input, n) {
  for (let i = 0; i < n; i++) g.step(dt, { ...idle, ...input })
}
test('Foundry bearing separates two traversable aprons with different heights',()=>{
  const map=geometry(1),s=map.scale
  for(const upper of [false,true]){
    const g=game(1,map)
    g.wave=6
    near(g.p.x,32*s)
    assert(!g.sight(V(25*s,5,-6*s),V(25*s,5,6*s)))
    assert(g.sight(V(32*s,1.65,-6*s),V(32*s,1.65,6*s)))
    if(!upper) advance(g,{z:-1},222)
    advance(g,{x:-1},207)
    assert(g.p.x<19*s && g.p.x>17*s)
    near(g.p.y,1.65+(upper?4.6:0))
    advance(g,{x:1},360)
    assert(g.p.x<36*s&&g.p.x>35*s)
  }
})
test('Foundry entry holds without exploration and either approach can shut down both mains',()=>{
  for(const high of [true,false]) for(const first of [0,1]){
    const map=geometry(1), s=map.scale
    const g=game(1,map)
    const seen=[]
    function tick(n) {
      for(let j=0;j<n;j++){
        g.step(dt,idle)
        seen.push(...g.enemies.splice(0).map(e=>e.type))
      }
    }
    function visit(x,z,y=0){
      g.p.set(x*s,y+1.65,z*s)
      g.vel.setScalar(0)
      tick(1)
    }
    tick(1800)
    assert.equal(g.wave,1)
    assert.equal(seen.length,4)
    visit(18,high?7:-6,high?4.6:0)
    tick(720)
    assert.deepEqual(new Set(seen.slice(4)),new Set(high?[1,2]:[0,2]))
    visit(0,-18)
    assert.equal(g.mill.order.length,3)
    assert(!g.clear)
    for (const i of [first,1-first]){
      const {x,z,y}=mains[i]
      visit(x,z,y+4)
      assert(pressure(g))
      visit(x,z,y)
      assert(!pressure(g))
      visit(x,z,y)
    }
    assert.equal(g.claimed,2)
    assert.equal(millTarget(g).name,'North gate')
    visit(0,-18)
    tick(3600)
    assert.equal(seen.length,42)
    assert.deepEqual(g.mill.order.slice(3),[3+first,4-first,5])
    assert(g.clear)
    visit(0,-22)
    assert(g.done)
  }
})
function lab() {
  const g = game(0, { terrain: terraces(0), pads: [], blocks: [] })
  g.wave = 6
  g.p.set(9, 1.65, 0)
  return g
}
function oracleLab(blocks = []) {
  const sounds = []
  const g = game(
    0,
    { terrain: [], pads: [], blocks },
    (id) => sounds.push(id),
    () => 0,
  )
  g.wave = 6
  g.p.set(0, 1.65, 0)
  const e = {
    patrol: 33,
    type: 4,
    size: 0.96,
    m: V(0, 3.44, -12),
    hp: 95,
    age: 1,
    phase: 0,
    stride: 0,
    gait: 0,
    strike: 0,
    timer: 0.68,
    flash: 0,
    charge: 0,
    wind: 0,
  }
  g.enemies.push(e)
  return { g, e, sounds }
}
test('Oracle locks five independent shots before a sidestep', () => {
  const { g, e, sounds } = oracleLab()
  advance(g, {}, 50)
  assert.equal(e.focus, undefined)
  advance(g, {}, 6)
  const aim = e.focus.clone()
  const dirs = e.fan.map((a) => a.dir.clone())
  advance(g, { x: 1 }, 30)
  assert(g.p.x > aim.x + 1)
  assert.equal(g.shots.length, 5)
  g.shots.forEach((s, i) => near(s.dir.clone().normalize().distanceTo(dirs[i]), 0))
  assert(!e.fan && !e.focus)
  for (const name of ['chord', 'resolve', 'cast']) assert.equal(sounds.filter((x) => x === name).length, 1)
})
for (const w of [0, 1, 2])
  test('weapon ' + w + ' can shoot the center out of a locked Oracle fan', () => {
    const { g, e, sounds } = oracleLab()
    g.weapon = w
    e.m.z = -6
    advance(g, {}, 70)
    const d = e.fan[2].m.clone().sub(g.p).normalize()
    advance(g, { tap: true, pitch: Math.asin(d.y) }, 1)
    assert(e.fan[2].broken)
    advance(g, {}, 17)
    // At this fixed pellet rotation both neighbors are also hit.
    const broken = w === 1 ? 3 : 1
    assert.equal(e.hp, 95 - 30 * broken)
    assert.equal(g.shots.length, 5 - broken)
    assert(g.shots.every((s) => Math.abs(s.dir.x) > 0.1))
    assert.equal(sounds.filter((x) => x === 'splinter').length, broken)
  })
test('a wall beside an Oracle blocks the two crystals on that side', () => {
  const { g, e } = oracleLab([{ x: 1.55, z: -12, w: 0.55, d: 2, h: 10 }])
  advance(g, {}, 70)
  assert.equal(e.fan.filter((a) => a.hidden).length, 2)
  advance(g, {}, 18)
  assert.equal(g.shots.length, 3)
})
test('taking cover before lock cancels the fan', () => {
  const door = { x: 0, z: -6, w: 3, d: 0.5, h: 10, open: true }
  const { g, e } = oracleLab([door])
  advance(g, {}, 32)
  assert(e.fan)
  door.open = false
  advance(g, {}, 60)
  assert(!e.fan)
  assert.equal(g.shots.length, 0)
})
test('quick swap never cancels recovery or selects a dry weapon', () => {
  const g = lab()
  g.weapon = 2
  g.cool = 0.55
  g.ammo = [Infinity, 0, 1, 0]
  assert.equal(nextLoaded(g, 1), 0)
  assert.equal(nextLoaded(g, -1), 0)
  assert(!equip(g, 1))
  assert(equip(g, quickSlot(g)))
  assert.equal(quickSlot(g), 2)
  assert.equal(g.cool, 0.55)
  g.ammo[2] = 0
  assert.equal(quickSlot(g), 0)
  assert.equal(nextLoaded(g, -1), 0)
  g.ammo[1] = 3
  assert.equal(quickSlot(g), 1)
  g.cool = 0
  assert(equip(g, 1))
  assert.equal(g.cool, 0.14)
})
test('all ramp faces match vertical and oblique ray contacts', () => {
  for (let k = 0; k < 9; k++) {
    let { terrain } = geometry(k)
    for (let t of terrain) {
      for (let f of [0.03, 0.44, 0.89, 1]) {
        for (let s of [-1, 1]) {
          const x = t.x + (t.w + f * (t.a - t.w)) * s,
            z = t.z
          let h = elevation(terrain, x, z)
          near(terrainHit(terrain, V(x, 18, z), V(0, -1, 0)), 18 - h)
          const pos = V(x, h, z)
          const dir = V(-s * 0.16, -1, 0.123)
          near(terrainHit(terrain, pos.clone().addScaledVector(dir, -2), dir), 2)
        }
      }
    }
  }
})
test('continuous floor contact during ascent and descent', () => {
  const g = lab()
  for (let dir of [1, -1]) {
    for (let i = 0; i < 105; i++) {
      advance(g, { x: dir }, 1)
      assert(g.ground)
      near(g.p.y, elevation(terraces(0), g.p.x, 0) + 1.65)
    }
    near(g.p.y, dir > 0 ? 5.45 : 1.65)
  }
})
test('dash, jump and landing from the upper lane', () => {
  let g = lab()
  advance(g, { x: 1, dash: true }, 30)
  assert(g.p.x > 15)
  const height = g.p.y
  advance(g, { x: -1, jump: true }, 36)
  assert(!g.ground && g.p.y > height + 1)
  advance(g, { x: -1 }, 120)
  assert(g.ground)
  near(g.p.y, 1.65)
})
test('slope blocks shots and line of sight until the crest', () => {
  const g = lab()
  const p = V(9, 1.65, 0)
  g.shots.push({ m: p, dir: V(21, 0, 0), life: 2, type: -1, power: 120, radius: 1 })
  advance(g, {}, 45)
  assert.equal(g.shots.length, 0)
  near(p.x, 10 + (1.65 * (9 - 2.4)) / 3.8, 0.01)
})
test('Fang follows player uphill and Ram rush travels at speed', () => {
  for (let type of [0, 3]) {
    let g = lab()
    g.p.set(18, 5.45, 0)
    const mob = {
      m: V(5, sizes[type] * 1.39, 0),
      age: 1,
      timer: 0,
      type,
      size: sizes[type],
      hp: 100,
      flash: 0,
      wind: 0,
      charge: 0,
    }
    g.enemies.push(mob)
    advance(g, {}, type ? 136 : 260)
    assert(mob.m.x > 15)
    near(mob.m.y, elevation(terraces(0), mob.m.x, 0) + mob.size * 1.39)
    assert(g.hp < 100)
  }
})
test('hazards strike uphill across the slope and can be jumped downhill', () => {
  const g = lab()
  g.p.set(14, 1.65 + elevation(terraces(0), 14, 0), 0)
  g.rings.push({ m: V(11, 0, 0), kind: 'vent', age: -0.003, radius: 3.45 })
  advance(g, {}, 1)
  assert.equal(g.damageTaken, 12)
  const a = lab()
  a.p.set(12, elevation(terraces(0), 12, 0) + 2.85, 0)
  a.ground = false
  a.rings.push({ m: V(15, 3, 0), kind: 'vent', age: -0.003, radius: 3.45 })
  advance(a, {}, 1)
  assert.equal(a.damageTaken, 0)
})
test('a seal is consumed exactly once, and the gate stays locked', () => {
  const g = game(6, geometry(6))
  g.p.copy(g.seals[0])
  advance(g, {}, 15)
  assert.equal(g.claimed, 1)
  assert.equal(g.armor, 50)
  assert(!g.clear)
})
test('jump can be requested before landing, never twice in air', () => {
  const g = lab()
  g.ground = false
  g.p.y = 1.94
  g.vel.y = -6
  advance(g, { jumpTap: true }, 1)
  advance(g, {}, 8)
  assert(g.vel.y > 9)
  advance(g, { jumpTap: true }, 13)
  assert(g.vel.y < 8)
})
test('grace period after stepping off a ledge expires', () => {
  for (let delay of [4, 14]) {
    const g = lab()
    g.p.y = 3.6
    advance(g, {}, delay)
    advance(g, { jump: true }, 1)
    assert.equal(g.vel.y > 0, delay === 4)
  }
})
test('dash can buffer and carry speed through a jump', () => {
  const g = lab()
  g.dash = 0.065
  advance(g, { dashTap: true, z: -1 }, 1)
  advance(g, { z: -1 }, 10)
  assert(g.dashTime > 0)
  advance(g, { jump: true, z: -1 }, 48)
  assert(g.vel.z < -17)
})
test('a dodged Ram collides with the boundary and takes extra damage', () => {
  const g = lab()
  g.p.set(2, 1.65, 14)
  const e = {
    m: V(0, 1.45, 7),
    age: 1,
    timer: 3,
    type: 3,
    size: sizes[3],
    hp: 151,
    flash: 0,
    wind: 0,
    charge: 0.65,
    rush: V(0, 0, 1),
    stride: 0,
    gait: 0,
    strike: 0,
  }
  g.enemies.push(e)
  g.p.x = 5
  advance(g, {}, 75)
  assert(e.stun > 1)
  assert.equal(e.charge, 0)
  const delta = e.m.clone().sub(g.p)
  advance(g, { shoot: true, yaw: Math.atan2(-delta.x, -delta.z) }, 1)
  near(e.hp, 151 - 25 * 1.5)
})
for (const hz of [30,60,120]) {
  test('Cinder loft pad approaches, cross jump and rear return at '+hz+' Hz',()=>{
    for (const dir of [-1,0,1]) {
      const g = game(0,geometry(0))
      g.wave=6
      g.p.set(-18*g.scale*dir,1.65,(dir?-18:-25.6)*g.scale)
      const step=(x,z,jump=false)=>g.step(1/hz,{...idle,x,z,jump})
      for(let n=0;n<hz;n++)step(dir,dir?0:-1)
      assert(g.ground)
      near(g.p.y,7.25)
      assert(!g.done)
      if(dir){
        for(let n=0;n<hz*2&&dir*g.p.x<-4.2;n++)step(dir,0)
        step(dir,0,true)
        for(let n=0;n<hz*.8;n++)step(dir,0)
        assert(dir*g.p.x>3&&g.ground)
        near(g.p.y,7.25)
        for(let n=0;n<hz*2&&g.p.z>-48;n++)step(0,-1)
        assert(g.p.z<=-48)
        near(g.p.y,7.25)
      }else{
        for(let n=0;n<hz*2&&!g.done;n++)step(0,1)
        assert(g.done&&g.p.y<5.1)
      }
    }
  })
}
test('Landing introduces just two roles and gate tracking can be ended away from the lock',()=>{
  const map=blueprint()
  const entry=map.monsters.filter(a=>a[3]===0)
  assert.equal(entry.length,20)
  assert(entry.every(a=>a.length===4 && (a[2]===0||a[2]===1)))
  const g=game(9,map)
  g.p.set(0,1.65,-80)
  assert(g.journey.toggleGate())
  assert(g.journey.bearing(0))
  g.p.z=162
  assert(g.journey.toggleGate())
  assert.equal(g.journey.bearing(0),null)
})
test('chapel crossing can be reached from the terrace and jumped across', () => {
  const g = game(2, geometry(2))
  g.wave = 6
  g.p.set(-15.65 * g.scale, 5.95, -6 * g.scale)
  advance(g, { jump: true, x: 1 }, 1)
  advance(g, { x: 1 }, 196)
  assert(g.ground)
  near(g.p.y, 7.51)
  assert(g.p.x < -3)
  advance(g, { jump: true, x: 1 }, 1)
  advance(g, { x: 1 }, 94)
  assert(g.ground)
  assert(g.p.x > 3)
  near(g.p.y, 7.51)
})
test('A Ram touching the east side of a Foundry pillar rounds it to reach a player hugging the west face',()=>{
  const g=game(1,geometry(1))
  g.wave=6
  g.p.set(-10.51,1.65,14.834751509778059)
  const e={m:V(-4.6658,1.4456,g.p.z),size:1.04,type:3,age:2,hp:151,phase:0,wind:0,charge:0,stride:0,gait:0,timer:1,tell:0,flash:0,strike:0}
  g.enemies.push(e)
  assert(!g.sight(e.m,g.p))
  advance(g,{},600)
  assert(g.sight(e.m,g.p))
  advance(g,{},120)
  assert(e.m.distanceTo(g.p)<1)
})
test('chapel underpass is open and overhead deck stops shots', () => {
  const g = game(2, geometry(2))
  g.wave = 6
  g.p.set(-9 * g.scale, 1.65, -6 * g.scale)
  const p = g.p.clone()
  g.shots.push({ m: p, dir: V(0, 20, 0), life: 2, type: -1, power: 120, radius: 1 })
  advance(g, { z: 1 }, 36)
  near(p.y, 5.37, 0.01)
  near(g.p.y, 1.65)
  assert(g.p.z > -4 * g.scale)
})
for (const boost of [false, true])
  test('Bonebreaker cycles in sync with ' + (boost ? 'overdrive' : 'ordinary fire'), () => {
    const cues = []
    const g = game(0, { terrain: [], pads: [], blocks: [] }, (id) => {
      if (['fire', 'unlatch', 'eject', 'chamber', 'latch'].includes(id)) cues.push([id, g.time])
    })
    g.wave = 6
    g.weapon = 1
    g.overdrive = boost ? 10 : 0
    advance(g, { shoot: true }, boost ? 58 : 91)
    assert.deepEqual(
      cues.map((a) => a[0]),
      ['fire', 'unlatch', 'eject', 'chamber', 'latch', 'fire'],
    )
    const expected = 0.74 / (boost ? 1.6 : 1)
    for (const [i, t] of [0, 0.19, 0.34, 0.65, 0.86, 1].entries())
      near(cues[i][1] - cues[0][1], expected * t, dt + 0.0001)
    assert.equal(g.ammo[1], 24)
  })
test('A lethal primary shell shortens precisely one breech cycle including all mechanical cues',()=>{
  const cues=[]
  const g=game(0,{terrain:[],pads:[],blocks:[]},id=>{
    if(['fire','unlatch','eject','chamber','latch'].includes(id))cues.push([id,g.time])
  })
  g.wave=6
  g.weapon=1
  g.enemies.push({m:g.p.clone().add(V(0,0,-4)),size:.78,type:0,age:1,hp:48,phase:0})
  advance(g,{shoot:true},1)
  assert.equal(g.kills,1)
  near(g.cycleDuration,.5)
  advance(g,{shoot:true},62)
  assert.deepEqual(cues.map(c=>c[0]),['fire','unlatch','eject','chamber','latch','fire'])
  for(const [i,t] of [0,.19,.34,.65,.86,1].entries())near(cues[i][1]-cues[0][1],.5*t,dt+.0001)
  near(g.cycleDuration,.74)
})
test('putting away the Bonebreaker cancels the mechanical cues without bypassing the cooldown', () => {
  const cues = []
  const g = game(0, { terrain: [], pads: [], blocks: [] }, (id) => cues.push(id))
  g.wave = 6
  g.weapon = 1
  advance(g, { shoot: true }, 20)
  assert(g.cycling)
  g.weapon = 0
  advance(g, { shoot: true }, 45)
  assert(!g.cycling)
  assert(!cues.includes('eject'))
  assert.equal(cues.filter((a) => a === 'fire').length, 1)
})
test('double barrel fires once, kicks backwards, and cycles both shells before the next shot', () => {
  const sounds = []
  const g = game(0, { terrain: [], pads: [], blocks: [] }, (id) => sounds.push(id))
  g.wave = 6
  g.p.set(0, 1.65, 0)
  g.weapon = 1
  g.ammo[1] = 3
  const target = { type: 0, age: 1, hp: 500, size: 0.78, m: V(0, 1.65, -3), dazed: 5, flash: 0, strike: 0 }
  g.enemies.push(target)
  advance(g, { airburst: true, shoot: true }, 1)
  assert.equal(target.hp, 140)
  assert.equal(g.ammo[1], 1)
  assert(g.vel.z > 14 && g.vel.y > 4)
  advance(g, { airburst: true }, 130)
  assert.deepEqual(
    sounds.filter((x) => ['fire', 'kickback', 'unlatch', 'eject', 'chamber', 'latch'].includes(x)),
    ['fire', 'kickback', 'unlatch', 'eject', 'chamber', 'latch'],
  )
  assert.equal(g.ammo[1], 1)
  advance(g, { shoot: true }, 1)
  assert.equal(g.ammo[1], 0)
})
test('Kickback cannot chain upward in air or consume ammo when detonating Starfall', () => {
  const g = lab()
  g.weapon = 3
  advance(g, { shoot: true }, 1)
  g.cool = 0
  g.weapon = 1
  const shells = g.ammo[1]
  advance(g, { airburst: true }, 1)
  assert.equal(g.ammo[1], shells)
  g.p.y = 19
  g.ground = false
  g.vel.y = -1
  advance(g, { airburst: true, pitch: -1.45 }, 1)
  assert(g.vel.y < 0)
  assert.equal(g.ammo[1], shells - 2)
})
for (const fov of [60, 69, 102, 118])
  for (const aspect of [4 / 3, 21 / 9]) {
    test('Weapon sight projects Bonebreaker traces at ' + fov + ' degrees, aspect ' + aspect, () => {
      const traces = []
      const g = game(
        0,
        { terrain: [], pads: [], blocks: [] },
        (id, p) => {
          if (id === 'trace') traces.push(p.clone())
        },
        () => 0.4,
      )
      g.wave = 6
      g.weapon = 1
      const yaw = 1.36,
        pitch = 0.74
      advance(g, { yaw, pitch, shoot: true }, 1)
      const camera = new PerspectiveCamera(fov, aspect, 0.1, 150)
      camera.position.copy(g.p)
      camera.rotation.set(pitch, yaw, 0.02, 'YXZ')
      camera.updateMatrixWorld()
      const scope = sightGeometry({}, g, camera, yaw, pitch)
      assert.equal(traces.length, 5)
      for (const [i, v] of traces.entries()) {
        v.project(camera)
        near(
          Math.hypot(v.x * aspect * 500 - scope.x, -v.y * 500 - scope.y),
          scope.radius * ((i * 3) / 14) ** .78,
        )
      }
      camera.rotation.set(pitch + 0.033, yaw - 0.02, -0.018, 'YXZ')
      camera.updateMatrixWorld()
      const center = g.p.clone().addScaledVector(g.aim, 30).project(camera)
      sightGeometry(scope, g, camera, yaw, pitch)
      near(scope.x, center.x * aspect * 500)
      near(scope.y, -center.y * 500)
    })
  }
test('Volt Ripper sight anticipates the next round and resets on the first precise shot', () => {
  const shots = []
  const g = game(
    0,
    { terrain: [], pads: [], blocks: [] },
    (id, p) => {
      if (id === 'trace') shots.push(p.clone())
    },
    () => 0.9999999,
  )
  g.wave = 6
  g.weapon = 2
  const camera = new PerspectiveCamera(69, 16 / 9, 0.1, 150)
  camera.position.copy(g.p)
  camera.updateMatrixWorld()
  for (let i = 0; i < 8; i++) {
    const before = sightGeometry({}, g, camera, 0, 0)
    advance(g, { tap: true }, 1)
    const v = shots[i].project(camera)
    near(Math.hypot(v.x * camera.aspect * 500, v.y * 500), before.radius)
    advance(g, {}, 10)
  }
  advance(g, {}, 20)
  near(sightGeometry({}, g, camera, 0, 0).radius, 0)
})
test('a centered Bonebreaker pattern gives consistent damage independent of aim and rotation', () => {
  for (const [range, loss] of [
    [4, 180],
    [8, 120],
    [12, 72],
    [16, 48],
    [24, 36],
  ])
    for (const [yaw, pitch] of [
      [0, 0],
      [1, 0.77],
      [-1.9, 1.43],
      [2.5, 0.27],
    ]) {
      const g = game(0, { terrain: [], pads: [], blocks: [] })
      g.wave = 6
      g.p.set(0, 1.65, 0)
      const target = {
        type: 0,
        age: 1,
        hp: 500,
        size: 0.78,
        m: g.p
          .clone()
          .addScaledVector(
            V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)),
            range,
          ),
        dazed: 5,
        flash: 0,
        strike: 0,
      }
      g.enemies.push(target)
      g.weapon = 1
      advance(g, { shoot: true, pitch, yaw }, 1)
      assert.equal(500 - target.hp, loss)
    }
})
for (const boost of [false, true])
  test('Volt Ripper cadence accounts for fractional ticks ' + boost, () => {
    const shots = []
    const g = game(0, { terrain: [], pads: [], blocks: [] }, (name) => {
      if (name === 'fire') shots.push(g.time)
    })
    g.wave = 6
    g.weapon = 2
    g.overdrive = boost ? 10 : 0
    advance(g, { shoot: true }, 600)
    const period = 0.071 / (boost ? 1.6 : 1)
    assert.equal(shots.length, 1 + Math.floor((5 - dt) / period))
    for (let i = 0; i < shots.length; i++) near(shots[i], dt + i * period, dt + 0.00001)
  })
test('Volt Ripper settles after release and signals the last twenty cells', () => {
  const shots = [],
    warnings = []
  const g = game(
    0,
    { terrain: [], pads: [], blocks: [] },
    (name, p) => {
      if (name === 'trace') shots.push(p.clone())
      if (name === 'lowCell' || name === 'dryCell') warnings.push([name, g.ammo[2]])
    },
    () => 0.81,
  )
  g.wave = 6
  g.weapon = 2
  g.ammo[2] = 21
  advance(g, { shoot: true }, 60)
  const spread = shots.map((p) => Math.hypot(p.x - g.p.x, p.y - g.p.y))
  assert.equal(spread[0], 0)
  assert(spread[1] > 0.01 && spread[5] > spread[1] * 4)
  advance(g, {}, 30)
  const next = shots.length
  advance(g, { shoot: true }, 130)
  near(shots[next].x, g.p.x)
  near(shots[next].y, g.p.y)
  assert.deepEqual(warnings, [
    ['lowCell', 20],
    ['lowCell', 15],
    ['lowCell', 10],
    ['lowCell', 5],
    ['dryCell', 0],
  ])
  assert.equal(g.weapon, 0)
})
function fluxLab(blocks = []) {
  const log = []
  const g = game(0, { terrain: [], pads: [], blocks }, (id) => log.push(id))
  g.p.set(0, 1.65, 0)
  g.wave = 6
  g.weapon = 2
  g.ammo[2] = 48
  const guard = (x, z) => {
    const e = {
      m: V(x, 1.65, z),
      hp: 500,
      type: 0,
      size: 0.8,
      age: 1,
      dazed: 5,
      flash: 0,
      strike: 0,
      timer: 1,
    }
    g.enemies.push(e)
    return e
  }
  return { g, log, guard }
}
for (const hz of [60, 120])
  test('Flux trap pulses independently of the equipped gun at ' + hz, () => {
    const { g, guard, log } = fluxLab()
    const targets = [
      guard(0, -12),
      guard(3, -12),
      guard(-4, -12),
      guard(5, -12),
      guard(-7, -12),
      guard(10, -12),
    ]
    g.step(1 / hz, { ...idle, airburst: true, shoot: true })
    assert.equal(g.ammo[2], 24)
    near(g.flux.m.z, -11.36)
    equip(g, 0)
    for (let i = 0; i < 2.2 * hz; i++) g.step(1 / hz, idle)
    assert.deepEqual(
      targets.map((e) => e.hp),
      [396, 396, 396, 396, 468, 500],
    )
    assert.equal(log.filter((v) => v === 'fluxPulse').length, 4)
    assert.equal(log.filter((v) => v === 'fluxBreak').length, 1)
    assert.equal(g.flux, null)
  })
test('Flux catches at most four hostile bolts and respects both faces of cover', () => {
  const { g, guard } = fluxLab([{ x: 0, z: -10, w: 6, d: 0.3, h: 8 }])
  const front = guard(2, -8),
    back = guard(0, -11)
  advance(g, { airburst: true }, 1)
  near(g.flux.m.z, -9.06)
  const shot = (type, z, returned = false) => ({
    m: V(0, 1.65, z),
    dir: V(0, 0, 0.01),
    life: 5,
    type,
    radius: 0,
    power: 1,
    returned,
  })
  const safe = [shot(-1, -8), shot(2, -11), shot(2, -8, true)]
  g.shots.push(...Array.from({ length: 5 }, () => shot(1, -8)), ...safe)
  advance(g, {}, 1)
  assert.equal(g.flux.charge, 4)
  assert.equal(g.shots.length, 4)
  assert(safe.every((s) => g.shots.includes(s)))
  g.shots.length = 0
  advance(g, {}, 224)
  assert.equal(front.hp, 336)
  assert.equal(back.hp, 500)
})
test('Flux reserves a single shot during a burst, requires cells and never replaces an active trap', () => {
  const { g, log } = fluxLab()
  g.ammo[2] = 49
  advance(g, { shoot: true }, 1)
  advance(g, { airburst: true, shoot: true }, 1)
  advance(g, { shoot: true }, 9)
  assert.equal(g.ammo[2], 24)
  advance(g, { airburst: true }, 100)
  assert.equal(g.ammo[2], 24)
  assert.equal(log.filter((id) => id === 'fluxCast').length, 1)
  advance(g, {}, 200)
  g.ammo[2] = 23
  advance(g, { airburst: true }, 1)
  assert(!g.flux)
  assert.equal(g.ammo[2], 23)
})
test('an active Starfall rocket takes priority over Flux', () => {
  const { g } = fluxLab()
  g.weapon = 3
  advance(g, { shoot: true }, 1)
  g.cool = 0
  g.weapon = 2
  advance(g, { airburst: true }, 1)
  assert(!g.flux)
  assert.equal(g.ammo[2], 48)
  assert(!g.shots.length)
})
function starRange(blocked = false) {
  const events = []
  const g = game(
    0,
    { terrain: [], pads: [], blocks: blocked ? [{ x: 2, z: 10, w: 0.5, d: 3, h: 6 }] : [] },
    (...args) => events.push(args),
  )
  g.wave = 6
  g.weapon = 3
  g.p.set(0, 1.65, 21)
  g.dash = 1.28
  advance(g, { tap: true }, 1)
  advance(g, {}, 30)
  const rocket = g.shots[0]
  const bolt = (x, returned = false) => ({
    m: V(x, 1.65, 10),
    dir: V(0, 0, 1),
    type: 2,
    life: 5,
    power: 16,
    returned,
  })
  const enemy = bolt(4),
    friendly = bolt(-2, true),
    distant = bolt(-10)
  g.shots.push(enemy, friendly, distant)
  advance(g, {}, 1)
  return { g, events, rocket, enemy, friendly, distant }
}
for (const blocked of [true, false])
  test('Starfall airburst respects cover and friendly bolts, blocked=' + blocked, () => {
    const { g, events, rocket, enemy, friendly, distant } = starRange(blocked)
    assert.equal(rocket.intercepts, blocked ? 0 : 1)
    assert.equal(events.filter((a) => a[0] === 'inRange').length, blocked ? 0 : 1)
    g.weapon = 1
    advance(g, { airburst: true }, 1)
    assert.equal(g.shots.includes(enemy), blocked)
    if (blocked) assert.equal(g.interceptAt, undefined)
    else {
      assert.equal(g.interceptAt, g.time)
      assert(g.interceptPoint.equals(rocket.m))
    }
    assert(g.shots.includes(friendly) && g.shots.includes(distant))
    assert.equal(g.dash > 0, blocked)
    assert.equal(g.ammo[3], 11)
    assert.equal(g.rings.length, 0)
    assert.equal(events.filter((a) => a[0] === 'burst').length, 1)
    assert.equal(events.find((a) => a[0] === 'burst')[3], 6.7)
    const burst=events.find(a=>a[0]==='burst')
    assert.equal(burst[5],rocket)
    assert.equal(burst[5].caught,blocked?0:1)
    assert.equal(burst[4],!blocked)
  })
for (const hz of [30, 60, 120])
  for (const burst of [true, false]) {
    test('Finwalk Starfall window ' + [hz, burst], () => {
      const g = game(
          9,
          blueprint(),
          () => {},
          () => 0.5,
        ),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 15, pos: [-316, 10.65, -298] })
      g.weapon = 3
      const click = Math.round(1.58 * hz)
      for (let i = 0; i < hz * 2.4; i++) {
        g.step(1 / hz, {
          yaw: -2.06,
          pitch: -0.162,
          x: 0,
          z: 0,
          tap: i === hz * 0.8,
          airburst: burst && i === click,
        })
        const b = g.shots.find((a) => a.type === -1)
        if (i === Math.round(hz * 1.37)) assert.deepEqual([b.targets, b.ahead], [0, 3])
        if (i === click - 1) assert.equal(b.targets, 3)
      }
      assert.equal(g.kills, burst ? 3 : 0)
    })
  }
test('Starfall indicator follows a weapon swap but stays behind cover and inside the camera', () => {
  const { g, rocket } = starRange(true)
  const camera = new PerspectiveCamera(76, 16 / 9)
  camera.position.copy(g.p)
  const lock = { hidden: true, style: {}, dataset: {} }
  const draw = specialDisplay({ setAttribute() {}, lastChild: {} }, lock, { classList: { toggle() {} } })
  const render = () => draw(g, camera, rocket, false)
  g.weapon = 0
  rocket.targets = 2
  rocket.ahead = 3
  render()
  assert.equal(lock.className, 'flight')
  assert.deepEqual(lock.dataset, { hits: '2', total: '3' })
  assert(!lock.hidden)
  rocket.m.x = 3
  render()
  assert(lock.hidden)
  rocket.m.x = -20
  render()
  assert(lock.hidden)
  rocket.m.x = -2
  rocket.intercepts = 1
  render()
  assert.equal(lock.className, 'tracking')
  assert(!lock.hidden)
  camera.rotation.y = Math.PI
  render()
  assert(lock.hidden)
})
test('Starfall markers respect the radius, cover, impact path and spent targets', () => {
  const { g, rocket: b } = starRange(true)
  const enemy = (x, z) => ({ m: b.m.clone().add(V(x, 0, z)), size: 0.78, hp: 48 })
  const open = enemy(-4, 0),
    behind = enemy(4, 0),
    distant = enemy(-8, 0),
    future = enemy(-2, -11)
  g.enemies.push(open, behind, distant, future, { ...open, hp: 0 })
  blastWindow(b, g, [])
  assert.equal(b.targets, 1)
  assert(blastDamage(b, b.m, open, g.sight) > 0)
  assert.equal(blastDamage(b, b.m, behind, g.sight), 0)
  b.radius = 10.3
  blastWindow(b, g, [])
  assert.equal(b.targets, 2)
  assert(b.ahead > 0)
  g.mines.push({ m: b.m.clone().add(V(0, 0, -3)) })
  blastWindow(b, g, [])
  assert.equal(b.ahead, 0)
  g.mines.length = 0
  g.enemies.push(enemy(0, -3))
  blastWindow(b, g, [])
  assert.equal(b.ahead, 0)
  assert.equal(b.targets, 3)
  g.enemies.splice(0, 1)
  blastWindow(b, g, [])
  assert.deepEqual([b.targets, b.ahead], [2, 0])
})
test('right click consumes one existing rocket and leaves the next shot live', () => {
  const { g, rocket } = starRange()
  g.cool = 0
  advance(g, { shoot: true, airburst: true }, 1)
  assert.equal(g.ammo[3], 10)
  assert(!g.shots.includes(rocket))
  assert.equal(g.shots.filter((b) => b.type < 0).length, 1)
})
test('airburst damages a target off axis and credits Starfall', () => {
  const { g } = starRange()
  g.enemies.push({ type: 0, age: 1, hp: 48, size: 0.78, m: V(-4, 1.65, 10), dazed: 5, flash: 0, strike: 0 })
  advance(g, { airburst: true }, 1)
  assert.equal(g.byWeapon[3], 1)
})
test('pushing into a wall makes no steps, sliding along it counts travelled distance', () => {
  const steps = []
  const g = game(0, { terrain: [], pads: [], blocks: [{ x: 0, z: 0, w: 14, d: 1, h: 4 }] }, (id, p, n, s) => {
    if (id === 'step') steps.push(s)
  })
  g.wave = 6
  g.p.set(0, 1.65, 1.435)
  advance(g, { z: -1 }, 240)
  assert.equal(steps.length, 0)
  advance(g, { x: 1, z: -1 }, 120)
  assert.equal(steps.length, Math.floor(g.p.x / 3.33))
  assert(steps.length >= 2 && steps.every((s) => s === 'stone'))
})
test('running in Rimefall sounds like ice', () => {
  const steps = []
  const g = game(6, { terrain: [], pads: [], blocks: [] }, (id, p, n, s) => {
    if (id === 'step') steps.push(s)
  })
  g.p.set(0, 1.65, 10)
  advance(g, { z: -1 }, 120)
  assert.deepEqual(steps, ['ice', 'ice', 'ice'])
})
test('full ammunition stays in place and the feed counts only rounds that fit', () => {
  const g = lab()
  const item = { type: 'ammo', pos: g.p.clone(), wait: 0 }
  g.loot.splice(0, g.loot.length, item)
  g.ammo = [Infinity, 36, 240, 18]
  advance(g, {}, 2)
  assert(item.wait <= 0)
  assert.deepEqual(g.gains, {})
  g.ammo = [Infinity, 35, 168, 18]
  advance(g, {}, 1)
  assert.equal(item.wait, 22)
  assert.deepEqual(g.ammo, [Infinity, 36, 218, 18])
  assert.equal(g.gains.shells.value, 1)
  assert.equal(g.gains.cells.value, 50)
  assert(!g.gains.rockets)
})
test('a thin wall separates a player from a nearby vial', () => {
  const g = game(0, { terrain: [], pads: [], blocks: [{ x: 0, z: 0, w: 4, d: 0.12, h: 6 }] })
  g.wave = 6
  g.hp = 44
  g.p.set(0, 1.65, 1)
  const item = { type: 'hp', pos: V(0, 0.87, -0.75), wait: 0 }
  g.loot.splice(0, g.loot.length, item)
  advance(g, {}, 1)
  assert.equal(g.hp, 44)
  g.p.z = -1
  advance(g, {}, 1)
  assert.equal(g.hp, 72)
  assert.equal(g.gains.health.value, 28)
})
for (const y of [1.65, 10.65]) {
  test('enemy supply drop follows the correct floor at height ' + y, () => {
    const deck = { x: 0, z: 0, w: 10, d: 10, h: 9, bottom: 8 }
    const g = game(0, { terrain: [], pads: [], blocks: [], spans: [deck] })
    g.wave = 6
    g.kills = 3
    g.p.set(0, y, 5)
    g.enemies.push({ type: 0, age: 1, phase: 0, hp: 20, size: 0.78, m: V(0, y, 0) })
    advance(g, { tap: true }, 1)
    const drop = g.loot.find((l) => l.drop)
    assert(drop)
    near(drop.pos.y, y - 1.65 + 0.87)
  })
}
