import { bankInput } from './bank-study.mjs'
import { shoalPath } from './shoal.js'
import { forecastle, flank } from './dive.js'
import { dialHit, holdTime, rewindTime } from './tideClock.js'
test('Tide clock only accepts visible, front-facing hits inside the glowing dial', () => {
  const o = new Vector3(-164, 18, -393),
    d = new Vector3(1, 0, 0)
  assert(Math.abs(dialHit(o, d, 11) - 10.06) < 0.001)
  assert.equal(dialHit(o, d, 10), Infinity)
  assert.equal(dialHit(o, d.clone().negate(), 16), Infinity)
  assert.equal(dialHit(o.setY(19.6), d, 12), Infinity)
})
function clockTrial(w, hz) {
  const { g, dummy, events } = lensLab(w)
  g.p.set(-174, 10.65, -396)
  const v = g.p.clone().sub(g.tideClock.center).normalize()
  const fire = { ...idle, yaw: Math.atan2(v.x, v.z), pitch: -Math.asin(v.y), tap: true }
  const step = (input = idle) => g.step(1 / hz, input)
  step(fire)
  for (let i = 0; i < hz && !g.tideClock.active; i++) step()
  assert(g.tideClock.active)
  const shot = (x, z) => ({
    type: 2,
    life: 2,
    m: new Vector3(x, 10.6, z),
    dir: new Vector3(-13, 0, 0),
    power: 18,
  })
  const a = shot(-165, -396),
    b = shot(-166, -394),
    outside = shot(-156, -345)
  g.shots.push(a, b, outside)
  step()
  assert(a.still && b.still && !outside.still)
  assert(outside.m.x < -156)
  return { g, dummy, events, step, fire, a, b }
}
for (const hz of [30, 60, 120]) {
  for (const w of [0, 1, 2, 3])
    test('Tide clock captures and returns a volley once with weapon ' + w + ' at ' + hz, () => {
      const { g, dummy, events, step, a, b } = clockTrial(w, hz)
      const e = dummy(-160, -396)
      e.m.y = 10.6
      for (let i = 0; i < hz; i++) step()
      assert.equal(a.m.x, -165)
      assert.equal(a.life, 2)
      step({ ...idle, z: -1, dashTap: true })
      assert(a.returned && b.returned)
      for (let i = 0; i < hz; i++) step()
      assert.equal(e.hp, 104)
      assert.equal(events.filter(([id]) => id === 'tideReturn').length, 1)
    })
  test('Tide clock expires harmlessly and cannot be refreshed early at ' + hz, () => {
    const { g, events, step, fire, a } = clockTrial(0, hz)
    for (let i = 0; i < hz * (holdTime + 0.1); i++) step(i === hz ? fire : idle)
    assert(!g.tideClock.active && !g.shots.includes(a))
    assert.equal(g.rings.length, 0)
    assert.equal(events.filter(([id]) => id === 'tideBeat').length, 7)
    step(fire)
    assert.equal(events.filter(([id]) => id === 'tideStop').length, 1)
    while (g.time < rewindTime + 0.2) step()
    step(fire)
    assert(g.tideClock.active)
  })
  test('Sounding Hall defenders can descend through either mouth at ' + hz, () => {
    for (const east of [false, true]) {
      const map = blueprint()
      map.monsters = map.monsters.filter(([x, z, type]) => z === -65 && x === (east ? -26 : -35) && !type)
      assert.equal(map.monsters.length, 1)
      const g = game(
        9,
        map,
        () => {},
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [east ? -159 : -204, 1.65, -369] })
      for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, idle)
      assert(g.enemies[0].m.z > -375)
    }
  })
  test('Sounding Hall links the Shipwreck ridge and west beacon in both directions at ' + hz, () => {
    for (const reverse of [false, true]) {
      const { g } = lensLab()
      g.journey.restore({
        ...g.journey.snapshot(),
        mask: 15,
        pos: reverse ? [-157, 10.65, -342] : [-204, 8.65, -360],
      })
      for (const [seconds, yaw] of [
        [reverse ? 4.5 : 3, 0],
        [47 / 12, reverse ? Math.PI / 2 : -Math.PI / 2],
        [reverse ? 3 : 4.5, Math.PI],
      ]) {
        for (let i = 0; i < Math.round(seconds * hz); i++) g.step(1 / hz, { ...idle, z: -1, yaw })
        if (yaw === 0) assert(Math.abs(g.p.z + 396) < 1)
        if (Math.abs(yaw) === Math.PI / 2) assert(Math.abs(g.p.y - (reverse ? 1.65 : 10.65)) < 0.1)
      }
      assert(Math.abs(g.p.x + (reverse ? 204 : 157)) < 1)
      assert(Math.abs(g.p.z + (reverse ? 360 : 342)) < 1.3)
      assert(g.journey.mask & 16)
    }
  })
  test('Shipwreck dive catches the live mortar crew at ' + hz, () => {
    const g = game(
      9,
      blueprint(),
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-270, 1.65, -345] })
    let jumped = false,
      landed = 0
    for (let i = 0; i < 5 * hz && !g.kickMark; i++) {
      const launch = !jumped && g.ground && g.p.y > 3 && g.p.x >= -247
      if (launch) jumped = true
      if (jumped && !landed && g.ground && g.p.y > 9) landed = i
      const dive = landed > 0 && i === landed + Math.round(0.22 * hz)
      g.step(1 / hz, {
        ...idle,
        x: !jumped || dive ? 1 : 0,
        z: launch ? -1 : 0,
        jumpTap: launch || i === Math.round((178 / 120) * hz),
        dashTap: dive,
      })
    }
    assert(g.kickMark)
    assert.equal(g.kills, 2)
    assert.equal(g.damageTaken, 0)
    assert(g.enemies.find((e) => e.patrol === 615).dazed > 1)
    assert(g.journey.sunk)
    for (let i = 0; i < 6.2 * hz; i++) {
      const last = g.p.x
      g.step(1 / hz, { ...idle, x: 1 })
      if (i < hz) assert(g.p.x > last, 'stopped at the sinking wall')
    }
    assert(g.journey.mask & 16)
    assert(g.hp > 0)
  })
  test('Shipwreck compass clears the prow and the east dash dives to the bank at ' + hz, () => {
    for (const [x, z] of [
      [0, 0],
      [0, -2.4],
      [2.4, 0],
      [0, 2.4],
      [-2.4, 0],
    ]) {
      const { g, events } = lensLab()
      g.p.set(-246 + x, 3.06, -345 + z)
      g.ground = true
      g.dash = 1.28
      for (let i = 0; i < Math.ceil(hz * 1.18); i++)
        g.step(1 / hz, { ...idle, jumpTap: i === 0, yaw: i ? 1.8 : 0 })
      assert(g.ground)
      assert(g.p.distanceTo(new Vector3(forecastle.x, forecastle.y + 1.65, forecastle.z)) < 0.01)
      assert.equal(g.dash, 0)
      for (let i = 0; i < Math.ceil(hz * 1.04); i++)
        g.step(1 / hz, { ...idle, x: i === 0 ? 1 : 0, dashTap: i === 0, yaw: i ? 2.3 : 0 })
      assert(g.ground)
      assert(Math.hypot(g.p.x - flank.x, g.p.z - flank.z) < 0.01)
      assert.equal(events.filter(([id]) => id === 'slam').length, 1)
    }
  })
  test('Eastward jump from the compass remains a normal jump at ' + hz, () => {
    const { g } = lensLab()
    g.p.set(-246, 3.06, -345)
    g.ground = true
    g.step(1 / hz, { ...idle, x: 1, jumpTap: true })
    assert(!g.journey.slingRide && !g.ground)
  })
}
test('Breakwater gates sight, patrol and map paths until the walls submerge and restores on retry', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  const closed = { ...j.snapshot(), mask: 15, pos: [-228, 1.65, -342] }
  delete closed.sunk
  const across = new Vector3(-186, 1.65, -342)
  function verify(open) {
    const path = j.routes().find((r) => r.name === 'West beacon').path
    assert.equal(
      path.some((t) => t.landmark === 'Breakwater'),
      open,
    )
    assert.equal(g.sight(g.p, across), open)
    assert.equal(
      map.breakwater.every((b) => b.open && b.h === 0),
      open,
    )
    assert.equal(j.steer(new Vector3(-192, 1.65, -342)).x < -0.99, open)
  }
  j.restore(closed)
  verify(false)
  j.sinkBreakwater()
  for (let i = 0; i < 40; i++) g.step(1 / 120, idle)
  verify(false)
  assert(map.breakwater.every((b) => b.h > 0 && b.h < b.height))
  for (let i = 0; i < 50; i++) g.step(1 / 120, idle)
  verify(true)
  const opened = j.snapshot()
  j.restore(closed)
  verify(false)
  assert(map.breakwater.every((b) => b.h === b.height))
  j.restore(opened)
  verify(true)
})
for (const hz of [30, 60, 120]) {
  for (const dir of [-1, 1]) {
    test('Shipwreck clears in both directions at ' + hz + ' sign ' + dir, () => {
      for (const jump of [false, true]) {
        const { g } = lensLab()
        g.p.set(-246 - dir * 13, 1.65, -345)
        let landed = false
        for (let i = 0; i < 2 * hz; i++) {
          g.step(1 / hz, { ...idle, x: dir, jumpTap: jump && i === Math.round(hz * 0.56) })
          if (g.ground && Math.abs(g.p.y - 3.06) < 0.01) landed = true
        }
        assert.equal(landed, jump)
        assert(jump ? dir * (g.p.x + 246) > 10 : Math.abs(g.p.x + 246 + dir * 3.435) < 0.01)
      }
    })
  }
  test('Shipwreck outside flank runs clear onto the high road at ' + hz, () => {
    for (const z of [-365, -361, -359]) {
      const { g } = lensLab()
      g.p.set(-270, 1.65, z)
      for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, { ...idle, x: 1 })
      assert(g.p.x > -224 && g.p.y > 8)
    }
  })
}
for (const hz of [30, 60, 120]) {
  test('Floodgate allows both flanks and keeps the upper gallery distinct at ' + hz, () => {
    for (const x of [-336, -302, -294, -286]) {
      const { g } = lensLab()
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [x, 1.65, -282] })
      g.armor = 12
      for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, { ...idle, z: -1 })
      assert(g.p.z < -329 && g.p.z > -331)
      assert(Math.abs(g.p.x - x) < 0.01)
      assert.equal(g.armor, x === -336 ? 40 : 12)
      assert.deepEqual(g.ammo.slice(1), x === -294 ? [18, 116, 6] : [14, 90, 5])
      assert.equal(g.p.y, x === -336 ? 10.65 : 1.65)
      for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, { ...idle, z: 1 })
      assert(g.p.z > -285)
      assert.equal(g.armor, x === -336 ? 40 : 12)
      assert.equal(g.ammo[1], x === -294 ? 18 : 14)
    }
  })
}
for (const hz of [30, 60, 120])
  test('the shoal leads from Bone Wake to available medicine at ' + hz, () => {
    const map = blueprint()
    map.monsters = []
    const g = game(
      9,
      map,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-214, 7.65, -252] })
    g.hp = 44
    const medicine = g.loot.find((l) => l.pos.x === -288 && l.pos.z === -282 && l.type === 'hp')
    assert.equal(medicine.wait, 0)
    const length = shoalPath.getLength()
    for (let i = 0; i < 7 * hz; i++) {
      const a = shoalPath.getPointAt(Math.min(1, Math.max(0, (g.time * 12 - 3) / length)))
      g.step(1 / hz, { ...idle, z: -1, yaw: Math.atan2(g.p.x - a.x, g.p.z - a.z) })
      // The guide spline lives on the map plane, the terrace starts 6 m above it.
      assert(Math.hypot(g.p.x - a.x, g.p.z - a.z) < 8.1)
    }
    assert(medicine.wait > 0)
    assert.equal(g.hp, 72)
  })
import { fossilEye, eyeHit, wake } from './boneWake.js'
for (const hz of [30, 60, 120]) {
  for (const delay of [0.1, 0.5, 0.9])
    test('dash follows the fossil crest at ' + hz + ' Hz after ' + delay + 's', () => {
      const { g, events } = lensLab()
      g.p.set(delay === 0.1 ? -185 : -171, 8.51, -251)
      const v = g.p.clone().sub(fossilEye).normalize()
      g.step(1 / hz, { ...idle, yaw: Math.atan2(v.x, v.z), pitch: -Math.asin(v.y), tap: true })
      for (let i = 1; i < Math.round(hz * delay); i++) g.step(1 / hz, idle)
      g.step(1 / hz, { ...idle, x: -1, dashTap: true })
      assert(g.journey.slingRide?.wake)
      let height = 0
      for (let i = 0; i < 2 * hz && g.journey.slingRide; i++) {
        g.step(1 / hz, { ...idle, yaw: i / hz, dash: true, tap: i === Math.floor(hz / 2) })
        height = Math.max(height, g.p.y)
      }
      assert(height > 8.7 && height < 12)
      assert(g.ground && !g.journey.slingRide)
      assert(g.p.distanceTo(new Vector3(-214, 7.65, -252)) < 0.001)
      assert(g.time - g.fossil.last >= 1.66)
      assert.equal(events.filter(([k]) => k === 'fire').length, 2)
      assert.equal(events.filter(([k]) => k === 'dash').length, 1)
    })
}
test('missed, reversed and lower-road dashes retain normal movement', () => {
  for (const [x, y, dir, delay] of [
    [-176, 8.51, 1, 0.4],
    [-176, 8.51, -1, 1.1],
    [-176, 1.65, -1, 0.4],
    [-164, 8.51, -1, 0.4],
  ]) {
    const { g, tick } = lensLab()
    g.p.set(x, y, -252)
    g.fossil.active = true
    g.fossil.last = -delay
    tick({ ...idle, x: dir, dashTap: true })
    assert(!g.journey.slingRide && g.dashTime > 0)
  }
})
test('Fossil eye only accepts the exposed disc inside weapon travel', () => {
  const origin = new Vector3(fossilEye.x, 12, -252),
    d = new Vector3(0, 0, 1)
  assert.equal(eyeHit(origin, d, 6), Infinity)
  assert.equal(eyeHit(origin, d, 7), fossilEye.z - origin.z)
  assert.equal(eyeHit(origin, d.clone().negate(), 10), Infinity)
  origin.x += 0.9
  assert.equal(eyeHit(origin, d, 10), Infinity)
})
for (const hz of [30, 60, 120])
  for (const w of [0, 1, 2, 3]) {
    test('Leviathan wakes once and sweeps west with ' + w + ' at ' + hz, () => {
      const { g, tick, dummy, events } = lensLab(w)
      g.p.set(-176, 8.51, -252)
      const v = g.p.clone().sub(fossilEye).normalize()
      const aim = { ...idle, yaw: Math.atan2(v.x, v.z), pitch: -Math.asin(v.y) }
      const ledge = dummy(-182, -252),
        under = dummy(-182, -252),
        far = dummy(-228, -252)
      const outside = dummy(-213, -258),
        air = dummy(-213, -252)
      ledge.m.y = far.m.y = outside.m.y = 8.3
      under.m.y = 4.2
      air.m.y = 14
      let first
      for (let i = 0; i < 4 * hz; i++) {
        g.step(1 / hz, { ...aim, tap: i === 0 || i === hz * 2 })
        if (!first && ledge.hp < 200) {
          assert.equal(far.hp, 200)
          first = g.time
        }
      }
      assert(first < 1.1)
      assert.deepEqual(
        [ledge, under, far, outside, air].map((e) => e.hp),
        [118, 200, 118, 200, 200],
      )
      assert.equal(events.filter((a) => a[0] === 'awaken').length, 1)
      assert.deepEqual(
        events.filter((a) => a[0] === 'boneChime').map((a) => a[1]),
        [0, 1, 2, 3, 4, 5, 6, 7, 8],
      )
      assert.equal(g.fossil.active, false)
      assert.equal(g.damageTaken, 0)
      g.time = g.fossil.last + wake.cooldown
      g.weapon = 0
      tick({ ...aim, tap: true })
      assert.equal(events.filter((a) => a[0] === 'awaken').length, 2)
    })
  }
// A glancing shot puts the central ray just outside the target sphere.
// Check both knockback on an outer pellet hit and lethal center grouping.
function grazingYaw(d, e) {
  const c=Math.cos(Math.asin(d.y/d.length()))
  return Math.atan2(-d.x,-d.z)+2*Math.asin(1.09*e.size/(2*d.length()*c))
}
for (const hz of [30, 60, 120])
  for(const graze of [true,false])
  test('Bonebreaker Marrow Bridge ' + (graze?'knockdown':'center shot')+' at ' + hz, () => {
    const w = blueprint()
    w.monsters = [[-33, -42, 0, 13]]
    const events = []
    const g = game(
      9,
      w,
      (id) => events.push(id),
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-176, 8.51, -252] })
    g.weapon = 1
    for (let i = 0; i < 3 * hz && !events.includes('dropClaws'); i++) {
      const e = g.enemies[0]
      if (e?.vault?.progress >= 0.7) {
        const d = e.m.clone().sub(g.p)
        g.step(1 / hz, {
          ...idle,
          tap: true,
          yaw: graze ? grazingYaw(d,e) : Math.atan2(-d.x, -d.z),
          pitch: Math.asin(d.y / d.length()),
        })
      } else g.step(1 / hz, idle)
    }
    const e = g.enemies[0]
    if(!graze){
      assert.equal(g.kills,1)
      assert(!events.includes('rake'))
      return
    }
    assert.deepEqual(
      events.filter((k) => ['bound', 'breakVault', 'dropClaws', 'rake'].includes(k)),
      ['bound', 'breakVault', 'dropClaws'],
    )
    assert(e.dazed > 0 && !e.deck && e.m.x > -192 && e.m.x < -186)
    assert(Math.abs(e.m.y - e.size * 1.39 - elevation(w.terrain, e.m.x, e.m.z)) < 1e-6)
    assert.equal(g.damageTaken, 0)
  })
for (const hz of [30, 60, 120]) {
  for (const [x, goal] of [
    [-198, -174],
    [-174, -198],
    [-150, -168],
  ]) {
    for (const reaver of [false, true])
      test('Marrow pursuit ' + [x, goal, hz, reaver], () => {
        const w = blueprint(),
          deck = w.spans.find((b) => b.marrow)
        w.monsters = [
          [x / 6, -42, 0, 13, null, x === -174 ? deck : null, false, false, false, false, false, reaver],
        ]
        const fx = []
        const g = game(
          9,
          w,
          (id) => fx.push(id),
          () => 0.5,
        )
        g.journey.restore({
          ...g.journey.snapshot(),
          mask: 15,
          pos: [goal, goal === -198 ? 7.65 : 8.51, -252],
        })
        for (let i = 0; i < 7 * hz && !g.damageTaken; i++) {
          g.step(1 / hz, idle)
          const e = g.enemies[0]
          assert(!e.leap)
          if (e.vault) {
            assert.equal(!!e.vault.gap, x !== -150)
            if (x === -150) assert(e.vault.to.x >= -153.5)
          }
          if (x !== -150) assert(e.m.y > 6.7)
        }
        assert.deepEqual(
          fx.filter((s) => ['claws', 'bound', 'rake'].includes(s)),
          x === -150 ? ['claws', 'rake'] : ['claws', 'bound', 'rake'],
        )
        assert(g.damageTaken > 0)
      })
  }
  test('Marrow real patrol follows a running jump uphill at ' + hz, () => {
    const w = blueprint(),
      g = game(
        9,
        w,
        () => {},
        () => 0.5,
      )
    g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-204, 7.65, -252] })
    g.journey.dead = new Set(w.monsters.map((_, i) => i).filter((i) => i !== 572))
    let flight = false
    for (let i = 0; i < 13 * hz && !g.damageTaken; i++) {
      g.step(1 / hz, {
        ...idle,
        z: g.p.x < -176 ? 1 : 0,
        yaw: Math.PI / 2,
        jumpTap: g.ground && g.p.x >= -193.22 && g.p.x < -192,
      })
      const a = g.enemies[0]?.vault
      if (a?.gap && a.deck.marrow) flight = true
    }
    assert(flight && g.enemies[0].deck?.marrow)
    assert(g.damageTaken > 0)
  })
}
test('Marrow Bridge pins on the wall lead through the closer access point', () => {
  const w = blueprint()
  w.monsters = []
  for (const x of [-198, -138]) {
    const g = game(9, w)
    g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [x, x === -198 ? 7.65 : 1.65, -252] })
    g.step(1 / 120, { x: 0, z: 0, pitch: 0, yaw: 0 })
    const j = g.journey
    assert(!j.place(-27, -42, false))
    assert(j.place(-27, -42, true))
    assert.equal(j.bearing(0).name, x === -198 ? 'Jump east' : 'Jump west')
  }
})
for (const hz of [30, 60, 120])
  for (const x of [-205, -172, -138]) {
    test('Marrow Bridge crossing ' + [x, hz], () => {
      const w = blueprint()
      w.monsters = []
      const g = game(9, w)
      g.journey.restore({
        ...g.journey.snapshot(),
        mask: 15,
        pos: [x, (x === -205 ? 6 : x === -172 ? 6.86 : 0) + 1.65, -252],
      })
      const dir = x === -205 ? 1 : -1
      let jumped = false,
        crossed = false
      for (let i = 0; i < 5 * hz; i++) {
        const jumpTap = !jumped && (x === -138 || dir * g.p.x >= dir * (dir === 1 ? -193.22 : -184.55))
        jumped ||= jumpTap
        g.step(1 / hz, { x: 0, z: -1, yaw: (-dir * Math.PI) / 2, pitch: 0, jumpTap })
        if (g.journey.landmark === 'Marrow Bridge' && g.ground) crossed = true
        if ((x === -138 && g.p.x <= -181) || (x === -205 && g.p.x >= -151) || (x === -172 && g.p.x <= -200))
          break
      }
      assert(crossed && g.ground && jumped)
      assert(Math.abs(g.p.y - (x === -172 ? 7.65 : 8.51)) < 0.001)
      assert(Math.abs(g.p.x - (x === -138 ? -181 : x === -205 ? -151 : -200)) < 0.5)
    })
  }
import { weave, nests, breakSilk } from './weaver.js'
for (const nest of nests) {
  test('Weaver clips the live interval and severs at actual contact ' + nest.area, () => {
    const x = (nest.x + nest.end) / 2,
      z = nest.z
    const events = []
    let hits = 0
    const fx = (...args) => events.push(args)
    const e = { nest, m: new Vector3(nest.x, 1.28, z), silk: { age: 0.8 } }
    const g = { p: new Vector3(x, 1.65, z + 2), dashTime: 0 }
    const cross = (y = 1.65) =>
      weave(
        e,
        g,
        0.03,
        new Vector3(x, y, z - 0.7),
        () => true,
        () => hits++,
        fx,
      )
    cross()
    assert(e.silk)
    e.silk.age = 2.96
    g.p.set(x, 2.77, z + 0.4)
    cross(2.56)
    assert.equal(hits, 1)
    assert.equal(events.at(-1)[3].reason, 'hit')
    assert.equal(events.at(-1)[3].cut, 0.5)
    assert.equal(events.at(-1)[1].x, x)
    assert.equal(e.silk, null)
    e.silk = { age: 1 }
    g.p.y = 2.65
    cross(2.65)
    assert(e.silk)
    breakSilk(e, fx)
    assert.equal(events.at(-1)[3].cut, 0)
    assert.equal(events.at(-1)[3].reason, 'cut')
  })
}
for (const side of [-1, 1])
  for (const hz of [30, 60, 120])
    for (const action of ['ride', 'jump', 'dash', 'shoot']) {
      test('Weaver crossing ' + [side, hz, action], () => {
        const g = game(
          9,
          blueprint(),
          () => {},
          () => 0.5,
        )
        const west = side < 0
        g.journey.restore({
          ...g.journey.snapshot(),
          mask: west ? 31 : 47,
          pos: west ? [-156, 10.65, -342] : [144, 11.65, -336],
        })
        g.weapon = 0
        let reacted = false,
          passed = false
        for (let i = 0; i < hz * 4; i++) {
          const e = g.enemies.find((a) => a.nest)
          const d = e?.m.z - g.p.z
          if (d < -3) {
            passed = true
            break
          }
          let yaw = west ? -2.48 : 3,
            pitch = 0
          const act = !reacted && d < (action === 'jump' ? 6 : action === 'dash' ? 3 : 14)
          if (act) reacted = true
          const tap = act && action === 'shoot'
          if (tap) {
            const v = e.m.clone().sub(g.p)
            yaw = Math.atan2(-v.x, -v.z)
            pitch = Math.asin(v.y / v.length())
          }
          g.step(1 / hz, {
            x: 0,
            z: -1,
            yaw,
            pitch,
            dashTap: i === 0 || (act && action === 'dash'),
            jumpTap: act && action === 'jump',
            tap,
          })
        }
        assert(passed)
        assert.equal(g.damageTaken, action === 'ride' ? 18 : 0)
      })
    }
import { roads, activeRoad } from './homeward.js'
import { highWindow } from './homeward.js'
import { leadRunner } from './mantis.js'
test('A Mantis never leads through a wall, beyond the lip or over an airborne player', () => {
  const m = new Vector3(60, 18, -332)
  const g = { p: new Vector3(74, 16.15, -340), vel: new Vector3(-12, 0, 0), ground: true }
  const aim = () => ({
    m,
    perch: { pass: true, h: 14.5 },
    ports: [{ side: 1, target: new Vector3() }],
    lock: g.p.clone().setY(15.73),
  })
  assert(!leadRunner(aim(), g, () => false))
  assert(leadRunner(aim(), g, () => true))
  g.ground = false
  assert(!leadRunner(aim(), g, () => true))
  g.ground = true
  g.p.x = 65
  assert(!leadRunner(aim(), g, () => true))
})
for (const side of [-1, 1])
  for (const hz of [30, 60, 120])
    for (const action of ['run', 'cut', 'brake', 'hop']) {
      test('Sun Balcony lead wing ' + [side, hz, action], () => {
        const m = blueprint()
        m.monsters = m.monsters.filter((a) => a[4]?.pass && a[4].x * side > 0)
        const g = game(
            9,
            m,
            () => {},
            () => 0.5,
          ),
          j = g.journey
        const { x, z } = roads[side < 0 ? 2 : 3].stations[0]
        j.restore({ ...j.snapshot(), mask: 63, pos: [x, elevation(m.terrain, x, z) + 1.65, z] })
        let mark,
          stop = false,
          locked,
          bolts
        for (let i = 0; i < 5 * hz; i++) {
          const e = g.enemies[0],
            wing = e?.ports?.find((a) => a.lead)
          let trigger,
            tap = false,
            jumpTap = highWindow(g) && Math.abs(g.p.x) < 124
          if (wing) {
            locked ??= wing.target.clone()
            assert(locked.equals(wing.target))
          }
          if (wing && !mark && e.tell > 0.56) {
            mark = wing
            if (action === 'cut') {
              const aim = wing.m.clone().sub(g.p).normalize()
              trigger = { yaw: Math.atan2(-aim.x, -aim.z), pitch: Math.asin(aim.y) }
              tap = true
            }
            if (action === 'brake') stop = true
            if (action === 'hop') jumpTap = true
          }
          g.step(1 / hz, {
            yaw: (side * Math.PI) / 2,
            pitch: 0,
            x: 0,
            z: stop ? 0 : -1,
            dashTap: i === 0,
            jumpTap,
            trigger,
            tap,
          })
          if (!bolts && g.shots.length) bolts = g.shots.slice()
        }
        assert(mark)
        assert.equal(!!mark.broken, action === 'cut')
        assert.equal(bolts.length, action === 'cut' ? 2 : 3)
        assert.equal(bolts.filter((b) => b.intercept).length, action === 'cut' ? 0 : 1)
        assert.equal(g.damageTaken, action === 'run' ? 14 : 0)
      })
    }
for (const side of [-1, 1]) {
  for (const strafe of [false, true])
    test('Gold lane accepts free aim and releases on strafe ' + [side, strafe], () => {
      const map = blueprint()
      const g = game(
          9,
          map,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      const { x, z } = roads[side < 0 ? 2 : 3].stations[0]
      j.restore({ ...j.snapshot(), mask: 63, pos: [x, elevation(map.terrain, x, z) + 1.65, z] })
      for (let i = 0; i < 480; i++) {
        const release = strafe && i >= 96
        g.step(1 / 120, {
          yaw: i < 95 ? (side * Math.PI) / 2 : (-side * Math.PI) / 2,
          pitch: 0,
          x: release ? 1 : 0,
          z: -1,
          dashTap: i === 0,
        })
        if (i === 95) assert(j.coast?.road.final)
        if (i === 96) assert.equal(!!j.coast, !release)
      }
      assert.equal(j.mirrors, strafe ? 0 : side < 0 ? 1 : 2)
    })
  test('Sun Balcony map guides from the gate onto the rear span ' + side, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m),
      j = g.journey
    const { x, z } = roads[side < 0 ? 2 : 3].stations[0]
    j.restore({ ...j.snapshot(), mask: 63, pos: [x, elevation(m.terrain, x, z) + 1.65, z] })
    j.seen = new Set(m.tiles.keys())
    for (let i = 0; i < 5; i++) g.step(1 / 120, { ...idle, x: -side, dashTap: i === 0 })
    assert(j.place(side * 11, -57, true))
    const pinned = () => j.routes().find((r) => r.name === 'Marker')
    assert.equal(pinned().tip, 'Jump at gate')
    for (let i = 0; i < 335; i++)
      g.step(1 / 120, { ...idle, x: -side, jumpTap: highWindow(g) && Math.abs(g.p.x) < 124 })
    assert.equal(j.landmark, 'Sun Balcony')
    assert(j.place(side * 3, -58, true))
    const path = pinned()
    assert.equal(path.tip, side < 0 ? 'Jump east' : 'Jump west')
    assert.deepEqual(
      path.path.slice(0, 2).map((p) => Math.round(p.x * 6)),
      [side * 55, side * 44],
    )
  })
  test('Sun Balcony archers cover the rack from the open edge ' + side, () => {
    const map = blueprint()
    map.monsters = map.monsters.filter((a) => a[4]?.pass && Math.sign(a[4].x) === side)
    const g = game(
      9,
      map,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 63, pos: [side * 66, 16.15, -340] })
    let warning = false
    for (let i = 0; i < 500; i++) {
      g.step(1 / 120, idle)
      const e = g.enemies[0]
      if (e?.volley?.length === 3) {
        assert(e.m.z > -335)
        warning = true
      }
    }
    assert(warning && g.damageTaken >= 24)
  })
}
for (const side of [-1, 1]) {
  for (const hz of [30, 60, 120]) {
    for (const edge of [0, 131, 123, 116]) {
      test('Sun Balcony approaches ' + [side, hz, edge], () => {
        const map = blueprint()
        const g = game(
            9,
            map,
            () => {},
            () => 0.5,
          ),
          j = g.journey
        const { x, z } = roads[side < 0 ? 2 : 3].stations[0]
        j.restore({ ...j.snapshot(), mask: 63, pos: [x, elevation(map.terrain, x, z) + 1.65, z] })
        const ammo = g.ammo[2]
        let jumped = false,
          landed = false,
          crossed = false,
          crest = 0
        for (let i = 0; i < 6.2 * hz; i++) {
          const d = Math.abs(g.p.x)
          const takeoff = highWindow(g) && d <= edge
          jumped ||= takeoff
          const leap = landed && !crossed && g.ground && d < 56.45
          crossed ||= leap
          g.step(1 / hz, { ...idle, x: -side, dashTap: i === 0, dash: true, jumpTap: takeoff || leap })
          if (!i) assert(j.coast?.road.final)
          if (jumped) crest = Math.max(crest, g.p.y)
          if (j.landmark === 'Sun Balcony' && g.ground) landed = true
          if (crossed && g.ground) break
          if (!edge && j.mirrors) break
        }
        if (edge) {
          assert(landed && crossed && crest > 18, g.p.toArray().join(','))
          assert(Math.abs(g.p.x) < 49 && g.p.y === 16.15)
          assert.equal(j.mirrors, 0)
          assert(g.ammo[2] > ammo)
        } else {
          assert.equal(j.mirrors, side < 0 ? 1 : 2)
          assert.equal(j.bolt.prior, 1600)
        }
      })
    }
  }
}
test('Sounding Hall allows a waypoint at the northernmost lanterns', () => {
  const { g } = lensLab(),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 15, pos: [-204, 1.65, -396] })
  g.step(1 / 120, idle)
  assert(j.canPin(-34, -67, false))
  assert(!j.canPin(-34, -68, false))
})
for (const road of roads.slice(0, 2)) {
  const west = road.side < 0
  const rideInput = { x: 0, z: -1, pitch: 0, yaw: west ? -2.48 : 3, dash: true }
  function fromBeacon(mask = 15 | road.bit, offset = 0) {
    const m = blueprint()
    m.monsters = []
    const events = []
    const g = game(9, m, (k) => events.push(k))
    const { x, z } = road.stations[0]
    g.journey.restore({
      ...g.journey.snapshot(),
      mask,
      pos: [x + offset, elevation(m.terrain, x + offset, z) + 1.65, z],
    })
    return { g, events }
  }
  for (const hz of [30, 60, 120])
    for (const offset of [-1.6, 0, 1.6])
      test('Beacon return holds the bend while aiming back ' + [road.side, hz, offset], () => {
        const { g, events } = fromBeacon(undefined, offset)
        let n = 0
        do {
          g.step(1 / hz, { ...rideInput, yaw: n > hz / 2 ? 0 : rideInput.yaw, dashTap: !n })
          assert(g.ground)
          assert(Math.hypot(g.vel.x, g.vel.z) <= 32.001)
          n++
        } while (g.journey.coast && n < 5 * hz)
        assert(n > 2 * hz && n < 4.2 * hz)
        assert.equal(events.filter((a) => a === 'dash').length, 1)
        assert.equal(events.filter((a) => a === 'coast').length, 1)
        const end = road.stations.at(-1)
        assert(Math.hypot(g.p.x - end.x, g.p.z - end.z) < 0.55)
        assert(g.dash <= 0)
      })
  for (const action of [{ x: 1 }, { jumpTap: true }, { z: 0 }])
    test('Beacon return releases on ' + JSON.stringify(action) + ' side ' + road.side, () => {
      const { g } = fromBeacon()
      for (let i = 0; i < 80; i++) g.step(1 / 120, rideInput)
      assert(g.journey.coast)
      g.step(1 / 120, { ...rideInput, ...action })
      assert(!g.journey.coast)
      if (action.jumpTap) assert(g.vel.y > 0)
    })
  test('Beacon return respects locks and yields to final gate ' + road.side, () => {
    for (const mask of [15, 63]) {
      const { g } = fromBeacon(mask)
      g.step(1 / 120, rideInput)
      assert(!g.journey.coast)
      assert(!activeRoad(road, mask))
      assert.equal(roads.filter((r) => activeRoad(r, mask)).length, mask === 15 ? 0 : 2)
    }
    const { g } = fromBeacon()
    g.step(1 / 120, { ...rideInput, z: 1 })
    assert(!g.journey.coast)
  })
}
import { beaconPulse } from './beaconPulse.js'
test('Beacon front expands once, respects cover and excludes allied fire', () => {
  const center = new Vector3(144, 11.4, -336)
  const pos = (x) => center.clone().add(new Vector3(x, 0, 0))
  const mob = (x) => ({ m: pos(x), hp: 50, type: 2 })
  const enemies = [
    mob(1),
    mob(10),
    mob(18),
    mob(-5),
    mob(18.01),
    { ...mob(3), type: 5 },
    { ...mob(4), dazed: 2 },
  ]
  const shots = [
    { m: pos(3), type: 1 },
    { m: pos(5), type: -1 },
    { m: pos(6), type: 2, returned: true },
    { m: pos(-7), type: 4 },
    { m: pos(13), type: 3 },
  ]
  const g = {
    enemies,
    shots,
    vel: new Vector3(-12, 0, 0),
    journey: { pulse: { time: 0, center, hit: new Set() } },
  }
  const hits = []
  function tick(t) {
    g.time = t
    beaconPulse(
      g,
      (_, b) => b.x >= 144,
      (e, d) => {
        e.dazed = d
        hits.push(enemies.indexOf(e))
      },
      () => {},
    )
  }
  tick(0)
  assert.deepEqual(hits, [0])
  assert.equal(Math.abs(enemies[0].recoil.dir.x), 0)
  assert.equal(Math.abs(enemies[0].recoil.dir.z), 1)
  assert.equal(shots.length, 4)
  tick(0.32)
  assert.deepEqual(hits, [0, 1])
  assert.equal(shots.length, 4)
  tick(0.65)
  assert.deepEqual(hits, [0, 1, 2])
  assert.deepEqual(
    shots.map((b) => b.type),
    [-1, 2, 4],
  )
  assert.equal(g.journey.pulse, null)
})
for (const hz of [30, 60, 120])
  for (const side of [-1, 1])
    test('Beacon clears the crossing once and stays open on restore ' + side + ' at ' + hz, () => {
      const map = blueprint()
      const x = side === 1 ? 144 : -156,
        z = side === 1 ? -336 : -342,
        y = side === 1 ? 10 : 9
      map.monsters = [[x / 6, z / 6, 2, side === 1 ? 14 : 13]]
      const events = []
      const g = game(
        9,
        map,
        (k) => events.push(k),
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [x + side * 10, y + 1.65, z] })
      for (let i = 0; i < hz * 1.25; i++) g.step(1 / hz, { ...idle, x: -side })
      assert.equal(g.journey.mask, side === 1 ? 47 : 31)
      assert.equal(events.filter((k) => k === 'bloom').length, 1)
      assert.equal(events.filter((k) => k === 'daze').length, 1)
      assert(Math.abs(g.enemies[0].m.z - z) > 3)
      const other = game(9, map, (k) => events.push(k))
      other.journey.restore(g.journey.snapshot())
      other.step(1 / hz, idle)
      assert.equal(other.journey.mask, g.journey.mask)
      assert.equal(other.journey.pulse, null)
      assert.equal(events.filter((k) => k === 'bloom').length, 1)
    })
for (const hz of [30, 60, 120]) {
  for (const dir of [-1, 1])
    test('Rosewalk pursuit crosses from terrain to span and back ' + dir + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = [[291 / 6, (-234 - 24 * dir) / 6, 0, 14]]
      const events = []
      const g = game(
        9,
        m,
        (k) => events.push(k),
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [291, 9.35, -234] })
      for (let i = 0; i < 8 * hz; i++) {
        if (i === 4 * hz) {
          assert(g.enemies[0].deck?.petal)
          g.p.z += 24 * dir
        }
        g.step(1 / hz, idle)
        const e = g.enemies[0]
        if (e && !e.vault) assert(e.m.y > 8.5)
      }
      assert.deepEqual(
        events.filter((k) => ['claws', 'bound', 'rake'].includes(k)),
        ['claws', 'bound', 'rake', 'claws', 'bound', 'rake'],
      )
      const e = g.enemies[0]
      assert(!e.deck && Math.abs(e.m.z - g.p.z) < 2)
      assert(!m.spans.some((b) => b.terrace))
    })
  test('Bonebreaker knocks a rising Rosewalk Fang back to the floor at ' + hz, () => {
    const m = blueprint()
    m.monsters = [m.monsters[656]]
    const events = []
    const g = game(
      9,
      m,
      (k) => events.push(k),
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [291, 9.35, -234] })
    g.weapon = 1
    let shot
    for (let i = 0; i < hz * 4; i++) {
      const e = g.enemies[0]
      if (!shot && e?.vault?.progress >= 0.5) {
        const d = e.m.clone().sub(g.p)
        // Catch with the edge of the pattern. Centre aim kills outright.
        g.step(1 / hz, {
          ...idle,
          tap: true,
          yaw: grazingYaw(d,e)+0.049,
          pitch: Math.asin(d.y / d.length()),
        })
        shot = i
      } else g.step(1 / hz, idle)
      if (i === shot + hz) break
    }
    const guard = g.enemies[0]
    assert(guard.dazed > 0 && guard.m.y < 2 && !guard.deck)
    assert.deepEqual(
      events.filter((k) => ['claws', 'breakVault', 'dropClaws', 'rake'].includes(k)),
      ['claws', 'breakVault', 'dropClaws'],
    )
    assert.equal(g.hp, 100)
  })
  test('Rosewalk patrols climb in turn and catch a stationary player at ' + hz, () => {
    const m = blueprint()
    m.monsters = [640, 656, 662, 664].map((i) => m.monsters[i])
    let t = 0
    const times = []
    const g = game(
      9,
      m,
      (k) => {
        if (k === 'claws') times.push(t)
      },
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [291, 9.35, -234] })
    const landed = new Set()
    for (let i = 0; i < 10 * hz; i++) {
      t = i / hz
      g.step(1 / hz, idle)
      for (const e of g.enemies) {
        if (e.deck?.petal) landed.add(e.patrol)
        if (e.vault) assert(e.vault.deck.petal)
      }
    }
    assert(g.hp < 90)
    assert.equal(landed.size, 4)
    for (let i = 1; i < times.length; i++) assert(times[i] - times[i - 1] >= 0.549)
  })
}
for (const hz of [30, 60, 120])
  for (const dir of [-1, 1]) {
    test('Rosewalk ammo crossing and clear lower lane ' + dir + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 10, pos: [291, 9.35, -234 - dir * 24] })
      g.step(1 / hz, idle)
      const rack = g.loot.find((l) => l.pos.x === 291 && l.pos.z === -234)
      assert(rack)
      g.ammo[2] = 0
      assert(j.findAmmo(2))
      const route = j.supplyGuide()
      assert.equal(route.item, rack)
      assert.equal(route.tip, dir === 1 ? 'Jump south' : 'Jump north')
      let jump = 0
      for (let i = 0; i < hz * 5 && (g.p.z + 234) * dir < 23; i++) {
        const jumpTap = jump < 2 && (g.p.z + 234) * dir >= -19.45 + jump * 30
        if (jumpTap) jump++
        g.step(1 / hz, { ...idle, z: dir, jumpTap })
        const bearing = j.bearing(dir > 0 ? Math.PI : 0)
        if (rack.wait <= 0) assert(Math.cos(bearing.angle) > 0.99, 'Guide reversed during jump')
        assert(g.p.y > 9.33, g.p.toArray().join(','))
      }
      assert.equal(jump, 2)
      assert(g.ground && g.ammo[2] === 26 && rack.wait > 60 && !j.detour)
      assert((g.p.z + 234) * dir >= 23)
      j.restore({ ...j.snapshot(), mask: 10, pos: [291, 1.65, -234 - dir * 8] })
      for (let i = 0; i < hz * 1.6; i++) g.step(1 / hz, { ...idle, z: dir })
      assert((g.p.z + 234) * dir > 9, g.p.toArray().join(','))
    })
  }
for (const hz of [30, 60, 120]) {
  for (const [slot, x, z] of [
    [1, -5.8, 151.8],
    [2, 6.9, 144.6],
    [3, 13.2, 159.2],
  ]) {
    test('Ammo detour collects the requested drop and restores the route ' + slot + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m),
        j = g.journey
      g.step(1 / hz, idle)
      if (slot === 2) j.trackGate(m.doors.find((d) => d.mask === 4))
      else assert(j.place(0, 22, false))
      const before = j.guidance,
        pin = j.pin,
        gate = j.gate
      assert(before)
      g.ammo[slot] = 0
      const drop = { type: 'ammo', slot, drop: true, pos: new Vector3(x, 0.87, z), wait: 0 }
      g.loot.push(drop)
      assert(j.findAmmo(slot))
      assert.equal(j.detour.item, drop)
      for (let i = 0; i < 5 * hz && drop.wait <= 0; i++) {
        const b = j.bearing(0)
        assert.equal(b.guide.item, drop)
        g.step(1 / hz, { ...idle, x: Math.sin(b.angle), z: -Math.cos(b.angle) })
      }
      assert(g.ammo[slot] > 0)
      assert.equal(j.bearing(0)?.guide.name, before)
      assert.equal(j.pin, pin)
      assert.equal(j.gate, gate)
      assert(!j.detour)
    })
  }
}
test('Supply finder respects fog, locked gates, spent crates, full reserves and upper access', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m),
    j = g.journey
  g.step(1 / 120, idle)
  g.loot.length = 0
  const add = (x, y, z, slot, wait = 0) =>
    g.loot.push({ type: 'ammo', slot, pos: new Vector3(x, y + 0.87, z), wait })
  add(0, 0, 156, 1, 1)
  add(0, 0, 150, 2)
  add(-30, 15.2, 62, 1)
  assert(!j.findAmmo(1))
  j.seen = new Set(m.tiles.keys())
  assert(j.findAmmo(1))
  const route = j.supplyGuide()
  assert(route.upper && route.access)
  assert.equal(route.tip, 'Ride lift')
  g.ammo[2] = 240
  assert(!j.findAmmo(2))
  assert.equal(j.detour.slot, 1)
  assert(j.findAmmo(1) && !j.detour)
  add(routeTokens[3][0] * 6, 0, routeTokens[3][1] * 6, 3)
  assert(!j.findAmmo(3))
  j.restore({ ...j.snapshot(), mask: 4 })
  assert(j.findAmmo(3))
})
import { resonance, resonators, echoTime } from './belfry.js'
for (const hz of [30, 60, 120]) {
  for (const a of resonators) {
    test('Dash takes a single Carillon echo and returns a bolt at ' + hz + ' Hz, lane ' + a.x, () => {
      const m = blueprint()
      m.monsters = []
      const events = []
      const g = game(9, m, (id) => events.push(id)),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 4, pos: [a.x - 4, 12.05, -32] })
      g.step(1 / hz, idle)
      for (let i = 0; i < 3; i++) g.bells[a.first + i].last = g.time
      for (let i = 0; i < hz / 3; i++) g.step(1 / hz, { ...idle, x: 1, dashTap: i === 0 })
      assert.equal(events.filter((id) => id === 'echoCatch').length, 1)
      assert.equal(resonance(g, a.first), 0)
      assert(j.reflectUntil > g.time + 5.6)
      g.shots.push({
        m: g.p.clone().add(new Vector3(0, 0, -1)),
        dir: new Vector3(0, 0, 14),
        life: 2,
        power: 8,
        type: 1,
      })
      g.step(1 / hz, idle)
      assert(events.includes('reflect'))
      assert(g.shots[0].returned)
      g.bells[a.first + 2].last = g.time
      assert(resonance(g, a.first) > 4)
    })
  }
  test('The echo ignores expired notes, other lanes, the lower hall and walking at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    for (const [x, y, age, dashTap] of [
      [237, 12.05, echoTime + 0.01, true],
      [258, 12.05, 0, true],
      [237, 1.65, 0, true],
      [237, 12.05, 0, false],
    ]) {
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 4, pos: [x, y, -32] })
      g.step(1 / hz, idle)
      g.bells[2].last = g.time - age
      for (let i = 0; i < hz / 4; i++) g.step(1 / hz, { ...idle, x: 1, dashTap: dashTap && i === 0 })
      assert(!(j.reflectUntil > g.time))
    }
  })
}
import { loftReady, loft, bellows } from './tram.js'
for (const hz of [30, 60, 120]) {
  for (const dir of [-1, 1]) {
    test('Bellows return through the loft gap at ' + hz + ' Hz direction ' + dir, () => {
      const m = blueprint()
      m.monsters = []
      for (const [offset, dx] of [
        [-2, 0],
        [0, 0],
        [2, 0],
        [0, -2],
        [0, 2],
      ]) {
        const g = game(9, m),
          j = g.journey
        j.restore({ ...j.snapshot(), mask: 4, pos: [bellows.x + dx, 1.65, -12 + offset] })
        g.step(1 / hz, idle)
        j.seen = new Set(m.tiles.keys())
        assert(j.place(46, dir < 0 ? -4 : 1, true))
        assert.equal(j.bearing(0).name, dir < 0 ? 'Jump north' : 'Jump south')
        let apex = 0
        for (let i = 0; i < 2 * hz; i++) {
          g.step(1 / hz, { ...idle, jumpTap: i === 0, z: offset ? -1 : 0, yaw: dir > 0 ? Math.PI : 0 })
          if (!i) assert.equal(j.boarding, bellows)
          apex = Math.max(apex, g.p.y)
          if (g.ground) break
        }
        assert(apex > 14 && apex < 16)
        assert(!j.updraft && !j.boarding && g.ground)
        assert(Math.abs(g.p.y - 12.05) < 0.001 && (g.p.z + 12) * dir > 4)
      }
    })
  }
  test('Walk under Bell Loft without triggering the bellows at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    g.journey.restore({ ...g.journey.snapshot(), mask: 4, pos: [bellows.x, 1.65, -6] })
    for (let i = 0; i < hz; i++) g.step(1 / hz, { ...idle, z: -1 })
    assert(g.p.z < -17 && g.ground && g.p.y < 2)
  })
}
for (const hz of [30, 60, 120])
  for (const progress of [0.2, 0.45, 0.56, 0.62, 0.85]) {
    for (const graze of [0.56,0.62].includes(progress) ? [true,false] : [false])
    test('Bonebreaker vs Reaver crossing ' + progress + ' at ' + hz + ' Hz '+(graze?'edge':'center'), () => {
      const m = blueprint()
      m.monsters = [m.monsters[436]]
      const events = []
      const g = game(
        9,
        m,
        (id) => events.push(id),
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 4, pos: [279, 12.05, 6] })
      g.weapon = 1
      let shot, guard
      for (let i = 0; i < 8 * hz; i++) {
        if (i === 3 * hz) g.p.z = -22
        const e = g.enemies[0]
        const tap = !shot && e?.vault?.gap && e.vault.progress >= progress
        let yaw = 0,
          pitch = 0
        if (tap) {
          events.length = 0
          shot = i
          guard = e
          const d = e.m.clone().sub(g.p)
          yaw = graze ? grazingYaw(d,e) : Math.atan2(-d.x, -d.z)
          pitch = Math.asin(d.y / d.length())
        }
        const before = e?.m.clone()
        g.step(1 / hz, { ...idle, yaw, pitch, tap })
        if (!shot) continue
        if (e) assert(Math.hypot(e.m.x - before.x, e.m.z - before.z) < 0.86)
        if (i === shot && (progress === 0.45 || graze)) assert(!e.vault && e.tumble)
        if (i >= shot + hz) break
      }
      assert(shot)
      if (progress >= 0.56 && !graze) {
        assert.equal(g.kills, 1)
        assert(!events.includes('breakVault'))
      } else if (progress === 0.2) {
        assert(guard.hp < 82 && guard.hp > 0)
        assert(!events.includes('breakVault'))
        assert(guard.m.z < -15)
      } else {
        assert.equal(events.filter((x) => x === 'breakVault').length, 1)
        assert.equal(events.filter((x) => x === 'dropClaws').length, 1)
        assert(!events.includes('rake'))
        assert(guard.dazed > 0 && !guard.tumble && !guard.vault)
        assert.equal(!!guard.deck, progress !== 0.62)
        assert(Math.abs(guard.m.y - (guard.deck?.h || 0) - guard.size * 1.39) < 0.001)
      }
    })
  }
for (const hz of [30, 60, 120]) {
  test('A pack follows the tram rider from the lower hall across Bell Loft at ' + hz, () => {
    const g = game(
      9,
      blueprint(),
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 4, pos: [228, 12.05, 130] })
    const climb = new Map(),
      gap = new Map()
    let hop = false
    for (let i = 0; i < 1700; i += 120 / hz) {
      const jump = !hop && g.p.z <= -7.5
      hop ||= jump
      g.step(1 / hz, {
        ...idle,
        pitch: -0.19,
        z: i < 835 || (i >= 1030 && g.p.z > -22) ? -1 : 0,
        tap: i === 316,
        jumpTap: i === 592 || jump,
        dashTap: i === 656,
      })
      for (const e of g.enemies) {
        if (!e.vault?.deck.loft) continue
        const log = e.vault.gap ? gap : climb
        if (!log.has(e.patrol)) log.set(e.patrol, g.time)
      }
    }
    assert(g.hp > 0 && g.p.z < -22)
    for (const id of [81, 434, 436]) {
      assert(climb.get(id) < gap.get(id))
      const e = g.enemies.find((a) => a.patrol === id)
      assert(e.deck?.loft && e.m.z < -15 && !e.vault)
    }
    for (const [log, min] of [
      [climb, 0.47],
      [gap, 0.32],
    ]) {
      const times = [...log.values()]
      for (let i = 1; i < times.length; i++) assert(times[i] - times[i - 1] >= min - 1 / hz - 1e-6)
    }
  })
  test('A Fang can follow the reverse leap and leave the loft at ' + hz, () => {
    const m = blueprint()
    m.monsters = [m.monsters[442]]
    const g = game(
      9,
      m,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 4, pos: [279, 12.05, -22] })
    let crossed = false
    for (let i = 0; i < 7 * hz; i++) {
      if (i === 3 * hz) g.p.z = 6
      g.step(1 / hz, idle)
      crossed ||= !!g.enemies[0]?.vault?.gap
    }
    const e = g.enemies[0]
    assert(crossed && e.deck?.loft && e.m.z > 0)
    g.p.set(270, 1.65, 6)
    for (let i = 0; i < 3 * hz; i++) g.step(1 / hz, idle)
    assert(!e.deck && e.m.y < 2)
  })
}
for (const hz of [30, 60, 120]) {
  for (const [mask, offset, when] of [
    [4, -3.8, 1.2],
    [4, 0, 0.8],
    [4, 3.8, 0.56],
    [0, 0, 0.75],
    [4, 0, 0],
  ]) {
    test('Tram ring transfer ' + [hz, mask, offset, when], () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask, pos: [228 + offset, 12.05, 130] })
      let take = false,
        boost = false,
        ready = false,
        land = false,
        hop = false,
        passed = false,
        pressed = false
      for (let i = 0; i < 12 * hz; i++) {
        const jump = !take && g.tram.x >= (offset ? 258 : 269.9)
        take ||= jump
        const cross = land && !hop && g.p.z <= -7.5
        hop ||= cross
        const dash = !pressed && !!j.slingRide?.ring && j.slingRide.left <= when
        pressed ||= dash
        ready ||= loftReady(g)
        g.step(1 / hz, { ...idle, z: take && !land ? 0 : -1, jumpTap: jump || cross, dashTap: dash })
        boost ||= j.slingRide?.target === loft
        if (boost && g.p.z > 25 && g.p.z < 29.6) assert(g.p.y < 17.15)
        if (take && g.ground && !land) {
          land = true
          if (!boost) break
          assert(Math.abs(g.p.z - 6) < 0.01 && Math.abs(g.p.x - 279) < 0.01)
          assert.equal(j.landmark, 'Bell Loft')
        }
        if (hop && g.p.z < -32) {
          passed = true
          assert(g.ground && Math.abs(g.p.y - 12.05) < 0.01)
          break
        }
      }
      assert.equal(ready, !!mask)
      assert(land)
      assert.equal(boost, !!(mask && when))
      assert.equal(passed, boost)
      if (!boost) assert(Math.abs(g.p.z - 30) < 0.2)
    })
  }
}
for (const hz of [30, 60, 120])
  for (const response of ['stay', 'sidestep', 'shoot', 'prevent']) {
    test('Chain Hoist Wisp mine at ' + hz + ' Hz, ' + response, () => {
      const events = []
      const g = game(
        9,
        blueprint(),
        (type) => events.push(type),
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 4, pos: [228, 12.05, 130] })
      if (response === 'prevent') g.weapon = 1
      let attached = false
      for (let i = 0; i < 3.12 * hz; i++) {
        const step = response === 'sidestep' && i >= 2.45 * hz
        const input = {
          ...idle,
          x: step && i < 2.72 * hz ? -1 : 0,
          z: step ? 0 : -1,
          pitch: -0.19,
          tap: response === 'shoot' && i === Math.round(2.625 * hz),
        }
        if (response === 'prevent' && i === Math.round(1.25 * hz)) {
          const thrower = g.enemies.find((a) => a.patrol === g.tram.thrower)
          const d = thrower.m.clone().sub(g.p).normalize()
          const yaw = Math.atan2(-d.x, -d.z)
          Object.assign(input, { tap: true, yaw, pitch: Math.asin(d.y), x: Math.sin(yaw), z: -Math.cos(yaw) })
        }
        g.step(1 / hz, input)
        for (const a of g.mines)
          if (a.phase === 'attached') {
            attached = true
            assert.equal(a.m.x, g.tram.x)
            assert(Math.abs(a.m.z - g.tram.z + 3.85) < 1e-5)
          }
      }
      assert.equal(attached, response !== 'prevent')
      assert.equal(events.filter((a) => a === 'prime').length, response === 'prevent' ? 0 : 1)
      assert.equal(events.includes('rupture'), response === 'shoot')
      assert.equal(g.damageTaken, response === 'stay' ? 20 : 0)
      assert(g.tram.ride && !g.mines.length)
    })
  }
for (const hz of [30, 60, 120])
  for (const offset of [-3.8, 0, 3.8]) {
    test('Crownworks tram, north transfer and return at ' + hz + ' Hz, lateral ' + offset, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m)
      g.p.set(228 + offset, 12.05, 130)
      let jump = false,
        shot = false,
        mid = Infinity
      for (let i = 0; i < hz * 9; i++) {
        const jumpTap = !jump && g.tram.x >= (offset ? 258 : 269.9)
        if (jumpTap) {
          assert(g.tram.ride)
          jump = true
        }
        const fire = !shot && g.tram.d > 25
        g.step(1 / hz, { ...idle, z: jump && !jumpTap ? 0 : -1, jumpTap, tap: fire })
        if (fire) {
          assert(g.tram.ride && g.cool > 0)
          shot = true
        }
        const ring = g.journey.slingRide?.ring
        if (ring) mid = Math.min(mid, Math.hypot(g.p.x - ring.x, g.p.y - 1.65 - ring.y, g.p.z - ring.z))
      }
      assert(shot && jump && mid < 0.55)
      assert(g.ground && Math.hypot(g.p.x - 270, g.p.z - 30) < 0.2)
      for (let i = 0; i < 2 * hz; i++) g.step(1 / hz, { ...idle, z: -1 })
      assert(g.p.z > 18 && g.p.z < 24)
      assert.equal(g.tram.start, null)
      assert.equal(g.tram.z, 114)
    })
  }
for (const hz of [30, 60, 120])
  test('Bell Loft upper pins cross the gap from both directions at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    for (const [pos, x, z] of [
      [[279, 12.05, 6], 40, -5],
      [[237, 12.05, -32], 46, 1],
      [[287, 12.05, -32], 47, 0],
    ]) {
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 4, pos })
      g.step(1 / hz, idle)
      j.seen = new Set(m.tiles.keys())
      assert(j.place(x, z, true))
      let hop = false
      for (let i = 0; j.pin && i < 10 * hz; i++) {
        const b = j.bearing(0)
        assert(b)
        const jumpTap = !hop && Math.abs(g.p.z + 12) < 4.5
        hop ||= jumpTap
        g.step(1 / hz, { ...idle, x: Math.sin(b.angle), z: -Math.cos(b.angle), jumpTap })
        assert(g.p.y > 12)
      }
      assert(hop && !j.pin)
    }
  })
test('a strafe off the moving car drops cleanly to the lower lane', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(228, 12.05, 130)
  for (let i = 0; i < 240; i++) g.step(1 / 120, { ...idle, z: -1 })
  assert(g.tram.ride)
  for (let i = 0; i < 170; i++) g.step(1 / 120, { ...idle, x: i < 65 ? -1 : 0 })
  assert(!g.tram.ride && g.ground && g.p.y < 9)
})
for (const hz of [30, 60, 120])
  for (const side of [-1, 1]) {
    test('Emberline flank shot clears only the matching lane at ' + hz + ' Hz on side ' + side, () => {
      const m = blueprint()
      m.monsters = m.monsters.filter((a) => a[4]?.emberline)
      let endpoint
      for (const fire of [false, true]) {
        const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        )
        g.journey.restore({ ...g.journey.snapshot(), mask: 12, pos: [228, 1.65, -126] })
        for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, bankInput(g, fire, side, hz))
        assert.equal(g.damageTaken, fire ? 0 : 14)
        assert.equal(g.enemies[0].hp, fire ? 70 : 95)
        endpoint ??= g.p.clone()
        assert(endpoint.equals(g.p))
      }
    })
  }
import { offer, requiem, spiritWeapon, compass } from './requiem.js'
import { outflow, spout } from './current.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blueprint, index, tokens as routeTokens } from './atlas.js'
import { launches } from './launch.js'
import { flightFocus, breaks } from './launchMap.js'
import { replenish, gainTime } from './arsenal.js'
import { poolSize, disturb } from './spray.js'
import { Vector4 } from 'three'
test('Combat ripples protect close blast and recycle expired entries', () => {
  const pool = Array.from({ length: poolSize }, () => new Vector4(0, 0, -10, 0))
  const eye = {
    x: 0,
    y: 1.65,
    z: 0,
    distanceToSquared(p) {
      return p.x ** 2 + p.z ** 2 + this.y ** 2
    },
  }
  disturb(pool, 2.4, { x: 1, z: 0 }, eye, 1)
  for (let i = 0; i < 30; i++) disturb(pool, 0.55, { x: 12, z: 2 }, eye, 1 + i * 0.01)
  assert.equal(pool[0].w, 2.4)
  disturb(pool, 0.55, { x: 2, z: 5 }, eye, 2.2)
  assert.deepEqual(pool[0].toArray(), [2, 5, 2.2, 0.55])
})
for (const hz of [30, 60, 120]) {
  test('Paired Ram bow waves follow the charge at ' + hz, () => {
    const m = blueprint()
    m.monsters = [[-229 / 6, 95 / 6, 3, 3]]
    const impacts = []
    const g = game(
      9,
      m,
      (id, p, n) => {
        if (id === 'wash' && n > 1) impacts.push(p.clone())
      },
      () => 0.5,
    )
    g.p.set(-228, 1.65, 116)
    for (let i = 0; i < hz * 3; i++) g.step(1 / hz, { yaw: 0, pitch: 0, x: 0, z: 0 })
    assert.ok(impacts.length >= 4)
    for (let i = 0; i < impacts.length; i += 2) {
      assert.ok(impacts[i].distanceTo(impacts[i + 1]) > 2)
      assert.ok(impacts[i].y === 0)
    }
  })
  for (const w of [0, 1, 2, 3])
    test('Water contacts for weapon ' + w + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const fire = (x) => {
        const impacts = []
        const g = game(
          9,
          m,
          (id, p) => {
            if (id === 'wash') impacts.push(p.clone())
          },
          () => 0.5,
        )
        g.p.set(x, 1.65, x ? 116 : 162)
        g.weapon = w
        for (let i = 0; i < hz; i++) g.step(1 / hz, { yaw: 0, pitch: -0.25, x: 0, z: 0, shoot: i === 0 })
        return impacts
      }
      assert.equal(fire(0).length, 0)
      const hits = fire(-228)
      assert.equal(hits.length, w === 1 ? 3 : 1)
      assert.ok(hits.every((p) => Math.abs(p.y) < 0.045))
    })
}
for (const hz of [30, 60, 120]) {
  for (const side of [-1, 1])
    for (const x of [208, 228])
      test('Emberline Mantis banks around the lip and climbs back ' + [hz, side, x], () => {
        const m = blueprint()
        m.monsters = m.monsters.filter((a) => a[4]?.emberline)
        const log = []
        const g = game(
          9,
          m,
          (id) => {
            if (['bank', 'draw', 'loose'].includes(id)) log.push([id, g.time])
          },
          () => 0.5,
        )
        const pos = [x, 1.65, -126 + side]
        g.journey.restore({ ...g.journey.snapshot(), mask: 12, pos })
        let last,
          down = false,
          up = false
        for (let i = 0; i < 6.4 * hz; i++) {
          if (i === 4 * hz) g.p.y = 21.15
          g.step(1 / hz, idle)
          const e = g.enemies[0]
          assert(e)
          if (last) assert(g.sight(last, e.m, 1.2), 'blocked ' + e.m.toArray())
          last = e.m.clone()
          if (e.bank) {
            assert(!e.lock)
            assert.equal(e.bank.side, side)
            if (e.bank.up) up = true
            else down = true
          }
          if (e.lock && e.below) {
            assert.equal(e.volley.length, 3)
            assert(e.m.y < 7.1)
            assert(Math.abs(e.m.x - g.p.x) > 12)
          }
        }
        assert(up && down)
        assert.equal(g.enemies[0].below, false)
        assert.deepEqual(
          log.slice(0, 5).map((a) => a[0]),
          ['bank', 'draw', 'loose', 'bank', 'draw'],
        )
        assert(log[2][1] - log[1][1] >= 0.959)
        assert(g.damageTaken >= 24)
      })
  test('Mantis ignores a brief dip below the edge at ' + hz, () => {
    const m = blueprint()
    m.monsters = m.monsters.filter((a) => a[4]?.emberline)
    const g = game(9, m)
    g.journey.restore({ ...g.journey.snapshot(), mask: 12, pos: [228, 21.15, -126] })
    for (let i = 0; i < hz * 2; i++) {
      if (i === hz) g.p.set(239, 1.65, -126)
      if (i === Math.round(hz * 1.25)) g.p.set(228, 21.15, -126)
      g.step(1 / hz, idle)
      assert(!g.enemies[0].bank)
    }
  })
}
for (const hz of [30, 60, 120]) {
  test('Emberline guided launch and both high turns at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    for (const [pos, x, z] of [
      [[258, 1.65, -126], 28, -16],
      [[168, 21.15, -96], 38, -21],
      [[252, 1.65, -126], 31, -18],
    ]) {
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 12, pos })
      g.step(1 / hz, idle)
      j.seen = new Set(m.tiles.keys())
      assert(j.place(x, z, true))
      let high = false
      for (let i = 0; j.pin && i < 12 * hz; i++) {
        const a = j.bearing(0)
        assert(a)
        const jumpTap = a.name === 'Jump west' && Math.hypot(g.p.x - 252, g.p.z + 126) < 2
        g.step(1 / hz, { ...idle, x: Math.sin(a.angle), z: -Math.cos(a.angle), jumpTap })
        high ||= j.landmark === 'Emberline'
        if (high) assert(g.p.y > 21, 'fell at ' + g.p.toArray())
      }
      assert(high && !j.pin, 'from ' + pos + ' at ' + g.p.toArray())
    }
  })
  test('Ember gate seals both levels of Viaduct at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    for (const y of [1.65, 21.15])
      for (const mask of [4, 12]) {
        const g = game(9, m),
          j = g.journey
        j.restore({ ...j.snapshot(), mask, pos: [216, y, -126] })
        for (let i = 0; i < 1.6 * hz; i++) g.step(1 / hz, { ...idle, x: -1 })
        assert.equal(g.p.x < 204, mask === 12)
        assert.equal(g.p.y > 21, y > 20)
      }
  })
}
for (const hz of [30, 60, 120]) {
  test('Tideway across both elbows and back at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    for (const [pos, x, z] of [
      [[-156, 1.65, 78], -44, 16],
      [[-264, 16.15, 94], -26, 8],
      [[-156, 1.65, 72], -44, 10],
      [[-230, 16.15, 135], -26, 8],
      [[-156, 16.15, 48], -44, 18],
    ]) {
      const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      j.restore({ ...j.snapshot(), pos })
      g.step(1 / hz, idle)
      j.seen = new Set(m.tiles.keys())
      assert(j.place(x, z, true))
      let high = false
      for (let i = 0; j.pin && i < 24 * hz; i++) {
        const a = j.bearing(0)
        assert(a)
        const jumpTap = a.name === 'Jump north' && Math.hypot(g.p.x + 156, g.p.z - 72) < 2
        g.step(1 / hz, { ...idle, x: Math.sin(a.angle), z: -Math.cos(a.angle), jumpTap })
        high ||= j.landmark === 'Tideway'
        if (high) assert(g.p.y >= 16.08)
      }
      assert(high && !j.pin, 'from ' + pos + ' at ' + g.p.toArray())
    }
  })
  test('Tideway south jump stays free and ground lane remains open at ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    g.p.set(-156, 1.65, 72)
    g.step(1 / hz, idle)
    g.step(1 / hz, { ...idle, z: 1, jumpTap: true })
    assert(!g.journey.slingRide && g.vel.y > 0)
    g.p.set(-204, 1.65, 48)
    for (let i = 0; i < 4 * hz; i++) g.step(1 / hz, { ...idle, z: 1 })
    assert(g.p.z > 92 && g.p.y < 2)
  })
}
import { guarded, shellCooldown, shellTime } from './belfry.js'
for (const hz of [30, 60, 120]) {
  for (const fire of [true, false])
    test('Tideway Helix counter at ' + hz + ' Hz, activated ' + fire, () => {
      const m = blueprint()
      m.monsters = m.monsters.filter((a) => a[10] && a[5]?.tideway)
      const events = []
      const g = game(
        9,
        m,
        (id) => events.push(id),
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), pos: [-163, 16.15, 48] })
      for (let i = 0; i < hz * 3; i++)
        g.step(1 / hz, {
          ...idle,
          yaw: Math.PI / 2,
          pitch: Math.atan2(4.29, 17),
          shoot: fire && i === Math.round(hz * 1.95),
        })
      assert.equal(events.filter((x) => x === 'wardReturn').length, Number(fire))
      assert.equal(g.enemies[0].hp, fire ? 16 : 108)
      assert.equal(g.enemies[0].dazed > 0, fire)
      assert.equal(g.hp + g.armor, fire ? 155 : 139)
    })
}
for (const w of [0, 1, 2, 3])
  test('Shell arch responds to weapon ' + w + ' once per shot and independently recharges', () => {
    const m = blueprint()
    m.monsters = []
    const events = []
    const g = game(
      9,
      m,
      (id) => events.push(id),
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), pos: [-163, 16.15, 48] })
    g.weapon = w
    const shot = { ...idle, yaw: Math.PI / 2, pitch: Math.atan2(4.29, 17), shoot: true }
    for (let i = 0; i < 180; i++) g.step(1 / 120, i === 0 || i === 120 ? shot : idle)
    const [a, b] = g.gates
    assert.equal(events.filter((x) => x === 'shellGuard').length, 1)
    const point = new Vector3(a.x, 16, a.z)
    assert(guarded(g, point))
    assert(!guarded(g, new Vector3(a.x, 1, a.z)))
    assert(!guarded(g, new Vector3(a.x, 20, a.z + 4)))
    assert(!guarded(g, new Vector3(b.x, 16, b.z)))
    const shotAt = (y, type) => ({
      m: new Vector3(a.x, y, a.z),
      dir: new Vector3(12, 0, 0),
      type,
      life: 2,
      power: 5,
    })
    const hostile = shotAt(16, 1),
      below = shotAt(12, 1),
      rocket = shotAt(16, -1)
    g.shots.push(hostile, below, rocket)
    g.step(1 / 120, idle)
    assert(hostile.returned && hostile.dir.x < 0)
    assert(!below.returned && !rocket.returned)
    g.shots.length = 0
    while (g.time < a.last + shellTime) g.step(1 / 120, idle)
    assert(!guarded(g, point))
    while (g.time < a.last + shellCooldown) g.step(1 / 120, idle)
    for (let i = 0; i < 96; i++) g.step(1 / 120, i === 0 ? shot : idle)
    assert.equal(events.filter((x) => x === 'shellGuard').length, 2)
  })
test('Tideway pier permits an upper pin and keeps real patrols engaged', () => {
  const m = blueprint(),
    g = game(
      9,
      m,
      () => {},
      () => 0.5,
    ),
    j = g.journey
  j.restore({ ...j.snapshot(), pos: [-180, 16.15, 48] })
  g.step(1 / 120, idle)
  assert(j.canPin(-30, 8, true))
  assert(!j.canPin(-30, 8, false))
  for (let i = 0; i < 720 && !g.damageTaken; i++) g.step(1 / 120, idle)
  assert(g.enemies.length && g.damageTaken)
})
test('Gain counters combine actual pickups and expire independently', () => {
  const g = { time: 1, hp: 99, armor: 70, ammo: [Infinity, 32, 175, 18], gains: {} }
  replenish(g, 2, 30)
  replenish(g, 'hp', 28)
  replenish(g, 3, 1)
  assert.equal(g.gains.health.value, 1)
  assert.equal(g.gains.rockets, undefined)
  g.time += 1
  replenish(g, 2, 48)
  replenish(g, 'armor', 25)
  assert.equal(g.gains.cells.value, 65)
  assert.equal(g.gains.armor.value, 5)
  assert.equal(g.gains.health.until, 1 + gainTime)
  assert.equal(g.gains.cells.until, 2 + gainTime)
  g.time += gainTime
  g.ammo[2] -= 8
  replenish(g, 2, 30)
  assert.equal(g.gains.cells.value, 8)
})
for (const hz of [30, 60, 120])
  for (const direction of [1, -1])
    test('Firebird pack staggers landings ' + direction + ' at ' + hz + ' Hz', () => {
      const m = blueprint(),
        d = m.spans.find((b) => b.firebird && (123 - b.z) * direction > 0)
      m.monsters = [113, 115.2, 117.4].map((x, i) => [
        x / 6,
        (123 - 13 * direction) / 6,
        0,
        6,
        null,
        d,
        null,
        null,
        null,
        null,
        null,
        i === 1,
      ])
      const g = game(
        9,
        m,
        () => {},
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), pos: [114, 16.85, 123 - 11 * direction] })
      const jumps = new Map()
      for (let i = 0; i < hz * 5; i++) {
        if (i === 2) g.p.z = 123 + 13 * direction
        g.step(1 / hz, { yaw: 0, pitch: 0, x: 0, z: 0 })
        for (const e of g.enemies) {
          if (!e.vault || jumps.has(e)) continue
          for (const { to, time } of jumps.values()) {
            assert.ok(g.time - time >= 0.32 - 1 / hz)
            if (g.time - time < 1.17) assert.ok(to.distanceTo(e.vault.to) >= 3.05)
          }
          jumps.set(e, { time: g.time, to: e.vault.to.clone() })
        }
      }
      assert.equal(jumps.size, 3)
      assert.equal([...jumps.keys()].filter((e) => e.reaver).length, 1)
      for (const e of jumps.keys()) assert.ok(e.deck?.firebird && e.deck !== d && !e.vault)
    })
for (const hz of [30, 60, 120])
  test('Running jump map symbols cross actual gaps both ways at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = []
    for (const a of breaks)
      for (const s of [-1, 1]) {
        const g = game(
            9,
            m,
            () => {},
            () => 0.5,
          ),
          j = g.journey,
          dx = a.east ? s : 0,
          dz = a.east ? 0 : s
        const dist = a.gap / 2 + 6
        const from = dx > 0 ? (a.westHeight ?? a.h) : a.h,
          to = dx < 0 ? (a.westHeight ?? a.h) : a.h
        const pos = [a.x - dx * dist - (a.rotor && s === -1 ? 3.5 : 0), from + 1.65, a.z - dz * dist]
        j.restore({ ...j.snapshot(), mask: 63, pos })
        const remaining = () => dx * (a.x - g.p.x) + dz * (a.z - g.p.z)
        let jumped = false
        for (let i = 0; i < 2 * hz; i++) {
          const jump = !jumped && remaining() < a.gap / 2 + (to > from ? 1.22 : 1.45)
          if (jump) jumped = true
          g.step(1 / hz, { x: dx, z: dz, yaw: 0, pitch: 0, jump })
          if (jumped && g.ground) break
        }
        assert(
          jumped && g.ground && g.p.y === to + 1.65 && remaining() < -a.gap / 2,
          a.title + ' ' + s + ' ' + g.p.toArray(),
        )
      }
  })
for (const hz of [30, 60, 120])
  test('Launch profiles predict every actual landing and dismiss the selected pin at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = []
    const paths = launches(m)
    assert.equal(new Set(paths.map((a) => a.pad)).size, m.pads.length)
    assert.equal(paths.length, 24)
    for (const a of paths) {
      const { pad, id } = a
      const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 63, pos: [pad.x, pad.y + 1.65, pad.z] })
      j.seen = new Set(m.tiles.keys())
      const focus = flightFocus(m, j, Math.round(pad.x / 6), Math.round(pad.z / 6), true)
      assert(focus.selected.includes(a), id)
      assert(j.placeLaunch(id), id)
      assert.equal(j.bearing(0).name, 'Launch ' + a.direction.toLowerCase(), id)
      const checkpoint = j.snapshot()
      j.erase()
      j.restore(checkpoint)
      assert.equal(j.pin.flight, id)
      let t = 0,
        peak = 0
      for (; t < 3 * hz; t++) {
        g.step(1 / hz, { x: a.dx, z: a.dz, yaw: 0, pitch: 0 })
        peak = Math.max(peak, g.p.y - 1.65)
        if (!t) assert.equal(j.bearing(0).name, 'Land ' + a.direction.toLowerCase(), id)
        if (g.ground) break
        assert(j.pin, id)
      }
      assert.equal(g.p.y, a.deck.h + 1.65, id)
      assert(Math.abs(peak - a.peak) < 0.56, id)
      assert(Math.abs(t / hz - a.time) < 0.1, id)
      assert(Math.hypot(g.p.x - a.x, g.p.z - a.z) < (hz === 120 ? 0.05 : 2), id)
      assert(!j.pin, id)
    }
  })
for (const hz of [30, 60, 120])
  test('Running onto each launch pad reaches the marked deck at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = []
    for (const { pad, id, deck, dx, dz } of launches(m)) {
      const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      const x = pad.x - dx * 4,
        z = pad.z - dz * 4
      j.restore({ ...j.snapshot(), mask: 63, pos: [x, elevation(m.terrain, x, z) + 1.65, z] })
      j.seen = new Set(m.tiles.keys())
      assert(j.placeLaunch(id))
      let launched = false
      for (let i = 0; i < hz * 4; i++) {
        g.step(1 / hz, { x: dx, z: dz, yaw: 0, pitch: 0 })
        if (j.boarding === pad) launched = true
        if (launched && g.ground) break
      }
      assert(launched && g.ground && !j.pin, id)
      assert.equal(g.p.y, deck.h + 1.65, id)
      assert(Math.abs(g.p.x - deck.x) <= deck.w + 0.435 && Math.abs(g.p.z - deck.z) <= deck.d + 0.435, id)
    }
  })
test('Launch profiles require both endpoints to be explored and never route to a forged landing', () => {
  const m = blueprint(),
    g = game(9, m),
    j = g.journey
  const a = launches(m)[0]
  j.seen = new Set([index(a.pad.x, a.pad.z)])
  assert(!j.placeLaunch(a.id))
  assert(!flightFocus(m, j, -10, -52, true).visible.length)
  assert(!j.placeLaunch('bad-pad'))
  j.seen = new Set(m.tiles.keys())
  for (const b of breaks) {
    const focus = (upper) => flightFocus(m, j, Math.round(b.x / 6), Math.round(b.z / 6), upper)
    assert.equal(focus(true).jump, b)
    assert(!focus(true).selected.length)
    assert(!focus(false).jump)
  }
})
import { game, rayBox } from './sim.js'
import { Vector3 } from 'three'
import { elevation, terrainHit } from './layouts.js'
import { seekRoute, gap } from './trail.js'
test('route picking interpolates motion, resolves retracing by time and skips warps', () => {
  const frames = [
    [0, 0, 0],
    [25, 20, 0],
    [50, 0, 0],
    [75, 0, 190],
  ]
  assert.equal(seekRoute(frames, 8, 2, 3, 0), 10)
  assert.equal(seekRoute(frames, 8, 2, 3, 50), 40)
  assert.equal(seekRoute(frames, 0, 100, 10, 75), null)
  assert.equal(seekRoute(frames, 0, 190, 10, 75), 75)
})
const idle = { yaw: 0, pitch: 0, x: 0, z: 0 }
for (const hz of [30, 60, 120])
  for (const s of [-1, 1]) {
    test('all three Mirror Hall pairs transfer the whole dash ' + s + ' at ' + hz + ' Hz', () => {
      const map = blueprint()
      map.monsters = []
      for (const [lane, x] of [102, 126, 150].entries()) {
        const z = -192 - s * 28
        const events = []
        const g = game(9, map, (id) => events.push(id))
        const j = g.journey
        j.restore({ ...j.snapshot(), mask: 10, pos: [x, elevation(map.terrain, x, z) + 1.65, z] })
        let second = false
        for (let i = 0; i < 2.4 * hz; i++) {
          const tap = !second && (g.p.z + 192) * s > 8
          if (tap) second = true
          g.step(1 / hz, { ...idle, z: s, dashTap: i === 2 || tap })
          if (j.glassRun && !second) assert(g.dash <= 0)
          assert(Math.abs(g.p.x - x) < 0.001)
        }
        assert.equal(j.glassPairs, 1 << lane)
        assert.equal(events.filter((a) => a === 'glassStep').length, 1)
        assert.equal(events.filter((a) => a === 'glassPair').length, 1)
        assert(g.overdrive > 7 && (g.p.z + 192) * s > 34)
        const frames = j.trail.save()
        assert.equal(frames.filter((b, i) => i && gap(frames[i - 1], b)).length, 2)
        const copy = game(9, map)
        copy.journey.restore(j.snapshot())
        assert.equal(copy.journey.glassPairs, j.glassPairs)
        assert.equal(copy.journey.trail.save().length, frames.length)
      }
    })
  }
test('Mirror Hall does not phase ordinary runs, grazing dashes, or shots', () => {
  const map = blueprint()
  map.monsters = []
  for (const [x, dash] of [
    [126, false],
    [129.5, true],
  ]) {
    const g = game(9, map)
    g.p.set(x, 1.65, -164)
    for (let i = 0; i < 120; i++) g.step(1 / 120, { ...idle, z: -1, dashTap: dash && i === 1 })
    assert(Math.abs(g.p.z + 167.265) < 0.001)
    assert.equal(g.journey.glassPairs, 0)
    const impact = g.sightEnd(new Vector3(126, 1.65, -163), new Vector3(126, 1.65, -190), new Vector3())
    assert(Math.abs(impact.z + 167.7) < 0.001)
  }
})
test('missed timers and already claimed pairs still pass but grant no Overdrive', () => {
  for (const spent of [false, true]) {
    const g = game(9, { ...blueprint(), monsters: [] })
    g.journey.restore({
      ...g.journey.snapshot(),
      mask: 10,
      pos: [126, 1.65, -164],
      glassPairs: spent ? 2 : 0,
    })
    for (let i = 0; i < 120 * 4; i++) g.step(1 / 120, { ...idle, dashTap: i === 1, z: i < 18 ? -1 : 0 })
    assert(g.p.z < -180)
    let tap = true
    for (let i = 0; i < 260; i++) {
      const dashTap = tap && g.p.z < -200
      if (dashTap) tap = false
      g.step(1 / 120, { ...idle, z: -1, dashTap })
    }
    assert(g.p.z < -217)
    assert.equal(g.overdrive, 0)
    assert.equal(g.journey.glassPairs, spent ? 2 : 0)
  }
})
test('Mirror Hall upper piers stop shots and the north arch leads into Prism Gardens', () => {
  const g = game(9, { ...blueprint(), monsters: [] })
  g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [138, 8.65, -239] })
  for (const x of [102, 126, 150])
    for (const z of [-174, -210]) {
      const stop = g.sightEnd(new Vector3(x - 9, 24, z), new Vector3(x + 9, 24, z), new Vector3())
      assert(Math.abs(stop.x - (x - 4.2)) < 0.001)
    }
  for (let i = 0; i < 330; i++) g.step(1 / 120, { ...idle, z: -1 })
  assert(g.p.z < -271 && g.journey.area === 14)
})
for (const hz of [30, 60, 120])
  test('Ossuary dash sends six spirits to distinct patrols at ' + hz + ' Hz', () => {
    const events = []
    const g = game(
      9,
      blueprint(),
      (id) => events.push(id),
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [-120, 1.65, -210] })
    const targets = new Set()
    for (let i = 0; i < 360; i += 120 / hz) {
      g.step(1 / hz, {
        ...idle,
        yaw: Math.PI,
        pitch: 0.1,
        z: i >= 98 && i < 167 ? -1 : 0,
        dashTap: i === 144,
      })
      for (const a of g.journey.spirits) targets.add(a.target)
    }
    assert.equal(targets.size, 6)
    assert.equal(events.filter((id) => id === 'requiem').length, 1)
    assert.equal(events.filter((id) => id === 'soulHit').length, 6)
    assert.equal(g.journey.spirits.length, 0)
    assert.equal(g.kills, 4)
    assert.equal(g.journey.choir, 0)
  })
test('the Ossuary only spends its charge on exposed enemies and cover can interrupt a spirit', () => {
  const e = { m: new Vector3(-120, 2, -200), hp: 92, type: 2, age: 0.1 }
  const g = {
    journey: { choir: 6 },
    p: new Vector3(-120, 1.65, -198),
    dashTime: 0.1,
    ground: true,
    time: 1,
    enemies: [e],
  }
  const events = []
  const step = (clear) =>
    requiem(
      g,
      clear,
      () => assert.fail('hit through cover'),
      (id) => events.push(id),
    )
  step(() => true)
  e.age = 1
  step(() => false)
  assert.equal(g.journey.choir, 6)
  assert.equal(events.length, 0)
  step(() => true)
  assert.equal(g.journey.spirits.length, 1)
  g.time += 0.45
  step((from, to) => !(from.z > -190 && to.z <= -190))
  assert.deepEqual(events, ['requiem', 'wither'])
  assert.equal(g.journey.spirits.length, 0)
})
test('six local kills recharge the compass, partial charge survives retry and old saves start full', () => {
  const g = game(9, blueprint())
  const j = g.journey
  const fx = () => {}
  j.choir = 0
  offer(j, new Vector3(-170, 1, -198), 1, fx)
  offer(j, compass, spiritWeapon, fx)
  assert.equal(j.choir, 0)
  for (let i = 0; i < 3; i++) offer(j, compass, 1, fx)
  const save = j.snapshot()
  j.choir = 0
  j.restore(save)
  assert.equal(j.choir, 3)
  for (let i = 0; i < 5; i++) offer(j, compass, 1, fx)
  assert.equal(j.choir, 6)
  delete save.choir
  j.choir = 0
  j.restore(save)
  assert.equal(j.choir, 6)
})
for (const hz of [30, 60, 120]) {
  test('Canticle carries the whole plate through both lyres to Starbridge at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (let i = 0; i < 9; i++) {
      const notes = []
      const g = game(9, map, (id, p, n) => {
        if (id === 'lyre') notes.push(n)
      })
      const d = i === 8 ? 0 : 4.66
      g.p.set(-36 + d * Math.cos((i * Math.PI) / 4), 13.65, -189 + d * Math.sin((i * Math.PI) / 4))
      g.step(1 / hz, idle)
      g.dash = 5
      for (let j = 0; j < 2 * hz; j++) {
        g.step(1 / hz, { ...idle, jumpTap: j === 0 })
        for (const [z, y] of [
          [-201, 23.65],
          [-213, 22.2],
        ])
          if (Math.abs(g.p.z - z) < 0.35) {
            assert(Math.hypot(g.p.x + 36, g.p.y - y) < 4.1)
          }
      }
      assert.deepEqual(notes, [4, 9, 12])
      assert(g.ground && Math.abs(g.p.z + 220.5) < 0.2 && Math.abs(g.p.y - 16.15) < 0.02)
      assert(g.dash <= 0)
    }
  })
}
test('ordinary jumps still work facing south or while the seal recharges', () => {
  for (const wait of [0, 8]) {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(-36, 13.65, -189)
    for (let i = 0; i <= wait * 60; i++) g.step(1 / 60, idle)
    g.step(1 / 60, { ...idle, yaw: wait ? 0 : Math.PI, jumpTap: true })
    assert(!g.journey.slingRide && g.p.y > 13.65)
  }
})
for (const hz of [30, 60, 120]) {
  test('Firebird bearings and jump in both directions at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = []
    for (const [pos, x, z] of [
      [[151, 7.65, 144], 19, 17],
      [[144, 7.65, 144], 16, 15],
      [[144, 7.65, 144], 19, 17],
      [[114, 16.85, 155], 5, 16],
      [[30, 16.85, 120], 19, 27],
      [[132, 1.65, 90], 19, 27],
    ]) {
      const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      j.restore({ ...j.snapshot(), pos })
      g.step(1 / hz, idle)
      j.seen = new Set(m.tiles.keys())
      assert(j.place(x, z, true))
      let jumped = false,
        vent = false,
        high = false
      for (let i = 0; j.pin && i < 20 * hz; i++) {
        const a = j.bearing(0)
        assert(a)
        const take = a.name === 'Jump west' && Math.hypot(g.p.x - 144, g.p.z - 144) < 2
        const leap =
          !jumped && (a.name === 'Jump north' || a.name === 'Jump south') && Math.abs(g.p.z - 123) < 4.4
        jumped ||= leap
        g.step(1 / hz, { ...idle, x: Math.sin(a.angle), z: -Math.cos(a.angle), jumpTap: take || leap })
        vent ||= !!j.slingRide
        high ||= j.landmark === 'Firebird'
      }
      assert(!j.pin && jumped && high, 'from ' + pos + ' to ' + [x, z] + ' at ' + g.p.toArray())
      assert.equal(vent, pos[1] === 7.65, 'launch from ' + pos)
    }
  })
  test('Firebird lens sightline, lower lane and terrace jump at ' + hz + ' Hz', () => {
    const m = blueprint(),
      g = game(
        9,
        m,
        () => {},
        () => 0.5,
      )
    g.journey.restore({ ...g.journey.snapshot(), pos: [111, 16.85, 156] })
    const lens = g.lenses[2],
      d = g.p.clone().sub(lens)
    const aim = { ...idle, pitch: -Math.asin(d.y / d.length()), yaw: Math.atan2(d.x, d.z) }
    for (let i = 0; i < 0.75 * hz; i++) g.step(1 / hz, aim)
    assert.equal(lens.targets, 3)
    g.step(1 / hz, { ...aim, shoot: true })
    assert.equal(g.kills, 3)
    assert.equal(lens.last, g.time)
    m.monsters = []
    const run = game(9, m)
    run.journey.restore({ ...run.journey.snapshot(), pos: [114, 1.65, 102] })
    for (let i = 0; i < hz * 5; i++) run.step(1 / hz, { ...idle, z: 1 })
    assert(run.p.z > 159 && run.p.y < 2)
    run.journey.restore({ ...run.journey.snapshot(), pos: [144, 7.65, 144] })
    run.step(1 / hz, idle)
    run.step(1 / hz, { ...idle, x: 1, jumpTap: true })
    assert(!run.journey.slingRide && run.vel.y > 0)
  })
  test('follow map bearings over Aeolian Hall at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (const [x, z, height, tx, tz, upper] of [
      [0, 162, 1.65, 8, 15, true],
      [-30, 162, 1.65, 12, 15, true],
      [117, 77, 1.65, 5, 15, true],
      [130, 108, 1.65, 10, 15, true],
      [84, 90, 16.85, 10, 15, false],
      [84, 90, 16.85, 5, 21, true],
      [30, 162, 1.65, 0, 18, true],
      [-30, 162, 1.65, 0, 18, true],
      [132, 90, 1.65, 10, 15, false],
      [30, 90, 16.85, 16, 15, true],
      [84, 90, 16.85, 0, 18, true],
    ]) {
      const g = game(9, map),
        j = g.journey
      g.p.set(x, height, z)
      j.seen = new Set(map.tiles.keys())
      assert(!j.place(8, 15, false))
      assert(!j.place(12, 15, false))
      assert(j.place(tx, tz, upper))
      for (let i = 0; j.pin && i < 20 * hz; i++) {
        const a = j.bearing(0)
        assert(a)
        g.step(1 / hz, { ...idle, x: Math.sin(a.angle), z: -Math.cos(a.angle) })
      }
      assert(!j.pin, 'from ' + [x, z] + ' to ' + [tx, tz] + ' stuck at ' + g.p.toArray())
      assert.equal(g.p.y > 15, upper)
    }
  })
  test('Harp Bridge and Choir Walk return at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (const x of [1, -1]) {
      const notes = []
      const g = game(9, map, (id, p, key) => {
        if (id === 'lyre') notes.push(key)
      })
      g.p.set(x > 0 ? 30 : 137, x > 0 ? 16.85 : 1.65, 90)
      for (let i = 0; i < hz * (x > 0 ? 7 : 9); i++) g.step(1 / hz, { ...idle, x })
      assert(g.ground && Math.abs(g.p.y - 16.85) < 0.01)
      assert(x > 0 ? g.p.x > 113 : g.p.x < 30)
      assert.deepEqual(
        notes,
        Array.from({ length: 13 }, (_, i) => (x > 0 ? i : 12 - i)),
      )
    }
  })
  test('Aeolian Hall lower passage and pursuit at ' + hz + ' Hz', () => {
    const map = blueprint()
    const fang = map.monsters.find((a) => a[5]?.harp && a[2] === 0)
    map.monsters = []
    const g = game(9, map, (kind) => assert.notEqual(kind, 'lyre'))
    g.p.set(60, 1.65, 108)
    for (let i = 0; i < hz * 5; i++) g.step(1 / hz, { ...idle, z: -1 })
    assert(g.p.z < 50)
    map.monsters = [fang]
    const fight = game(9, map)
    fight.p.set(84, 1.65, 90)
    for (let i = 0; i < hz * 5; i++) fight.step(1 / hz, idle)
    assert(fight.enemies[0].m.y < 2)
    assert(fight.armor < 55)
  })
}
for (const hz of [30, 60, 120, 240])
  for (const side of [-1, 1]) {
    test('lift momentum through the armor halo at ' + hz + ' Hz side ' + side, () => {
      const map = blueprint()
      map.monsters = []
      for (const delay of [0.04, 0.25, 0.4, 0.6, 0.7]) {
        const sounds = []
        const g = game(9, map, (id) => sounds.push(id))
        const b = g.lifts[side < 0 ? 0 : 1]
        g.p.set(30 * side, 1.65, 150)
        let high = 0,
          pressed = false
        for (let i = 0; i < 4 * hz; i++) {
          const jumpTap = !pressed && b.ride && Math.round((g.time - b.start) * hz) >= Math.round(hz * delay)
          pressed ||= jumpTap
          const earned = g.journey.halos
          if (!earned) g.dash = 1
          g.step(1 / hz, { ...idle, z: -1, jumpTap })
          if (!earned && g.journey.halos) assert.equal(g.dash, 0)
          high = Math.max(high, g.p.y)
        }
        assert(high > 24 && high <= 27.31)
        assert.equal(g.journey.halos, side < 0 ? 1 : 2)
        assert.equal(g.armor, 75)
        assert.equal(g.gains.armor.value, 20)
        assert.equal(sounds.filter((x) => x === 'halo').length, 1)
        assert.equal(sounds.filter((x) => x === 'jump').length, 1)
        assert(g.ground && !b.ride)
        assert(Math.abs(g.p.y - 16.85) < 0.01)
        const copy = game(9, map)
        copy.journey.restore(g.journey.snapshot())
        assert.equal(copy.journey.halos, g.journey.halos)
        copy.p.set(30 * side, 24, 119)
        copy.armor = 12
        copy.step(1 / hz, idle)
        assert.equal(copy.armor, 12)
      }
    })
  }
test('Sunwalk platform catches a vertical jump and releases a sideways exit', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(30, 1.65, 134)
  for (let i = 0; i < 390; i++) g.step(1 / 120, { ...idle, jumpTap: i === 45 })
  assert(g.ground && g.lifts[1].ride)
  assert(Math.abs(g.p.y - 16.85) < 0.01)
  assert(!g.journey.halos)
  for (let i = 0; i < 250; i++) g.step(1 / 120, { ...idle, z: 1 })
  assert(!g.lifts[1].ride)
  assert(g.ground && Math.abs(g.p.y - 1.65) < 0.01)
})
test('leaving a moving lift clears its queued jump', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(-30, 1.65, 140.6)
  g.step(1 / 120, idle)
  const lift = g.lifts[0]
  assert(lift.ride)
  for (let i = 0; i < 40; i++) g.step(1 / 120, { ...idle, z: 1, jumpTap: i === 0, dashTap: i === 0 })
  assert(!lift.ride && !lift.queued)
  assert.equal(lift.h, 0)
})
function lensLab(weapon = 0) {
  const map = blueprint()
  map.monsters = []
  const events = []
  const g = game(
    9,
    map,
    (id, p, n) => events.push([id, n]),
    () => 0.5,
  )
  g.p.set(48, 1.65, 157)
  g.weapon = weapon
  const lens = g.lenses[0]
  const d = g.p.clone().sub(lens).normalize()
  const tap = { ...idle, yaw: Math.atan2(d.x, d.z), pitch: -Math.asin(d.y), tap: true }
  const tick = (input = idle) => g.step(1 / 120, input)
  const dummy = (x, z, age = 1) => {
    const e = {
      m: new Vector3(x, 1.4, z),
      patrol: events.length,
      type: 0,
      size: 1,
      hp: 200,
      age,
      phase: 0,
      stride: 0,
      gait: 0,
      strike: 0,
      timer: 12,
      flash: 0,
      charge: 0,
      wind: 0,
      frozen: 12,
    }
    g.enemies.push(e)
    return e
  }
  return { g, events, tick, tap, dummy, lens }
}
for (const w of [0, 1, 2, 3])
  test('Glassworks lens splits once into three nearest targets with weapon ' + w, () => {
    const { g, events, tick, tap, dummy } = lensLab(w)
    const distant = dummy(91, 156)
    const close = [dummy(73, 154), dummy(65, 151), dummy(67, 160)]
    tick(tap)
    if (w === 3) g.weapon = 0
    for (let n = 0; n < 75; n++) tick()
    assert.deepEqual(
      events.filter(([id]) => id === 'refraction'),
      [['refraction', 3]],
    )
    assert.equal(events.filter(([id]) => id === 'spectrum').length, 3)
    for (const e of close) assert.equal(e.hp, 200 - [65, 90, 60, 130][w])
    assert.equal(distant.hp, 200)
  })
test('kiln occludes the beam and distant or emerging enemies are excluded', () => {
  const { events, tick, tap, dummy } = lensLab()
  const blocked = dummy(88, 171),
    far = dummy(99, 156),
    emerging = dummy(63, 154, 0.06)
  const exposed = dummy(67, 163)
  tick(tap)
  assert.deepEqual(
    events.filter(([id]) => id === 'refraction'),
    [['refraction', 1]],
  )
  assert.equal(exposed.hp, 135)
  for (const e of [blocked, far, emerging]) assert.equal(e.hp, 200)
})
test('lens lamps update as enemies leave range and take cover', () => {
  const { tick, dummy, lens } = lensLab()
  const a = dummy(73, 154),
    b = dummy(68, 163)
  const refresh = () => {
    for (let i = 0; i < 12; i++) tick()
  }
  refresh()
  assert.equal(lens.targets, 2)
  b.m.set(88, 1.4, 171)
  refresh()
  assert.equal(lens.targets, 1)
  a.m.set(99, 1.4, 156)
  refresh()
  assert.equal(lens.targets, 0)
})
test('a discharged lens recharges independently after six seconds', () => {
  const { g, events, tick, tap, lens } = lensLab()
  tick(tap)
  const first = lens.last
  for (let i = 0; i < 580; i++) tick()
  tick(tap)
  assert.equal(first, lens.last)
  assert(g.lenses.slice(1).every((b) => b.last < 0))
  for (let i = 0; i < 150; i++) tick()
  tick(tap)
  assert(lens.last - first >= 6)
  assert.equal(events.filter(([id]) => id === 'refraction').length, 2)
})
for (const hz of [60, 120])
  for (const direction of [1, -1]) {
    test(
      'Glassworks street and terrace connect both districts at ' + hz + ' Hz direction ' + direction,
      () => {
        const map = blueprint()
        map.monsters = []
        const g = game(9, map)
        const pt = (x, z) => [direction === 1 ? x : 168 - x, z]
        for (const high of [false, true]) {
          const start = pt(34, 156)
          g.p.set(start[0], 1.65, start[1])
          g.vel.set(0, 0, 0)
          let peak = 0
          for (const [x, z] of [
            pt(60, 156),
            ...(high ? [pt(60, 190), pt(84, 192), pt(108, 186)] : []),
            pt(108, 156),
            pt(134, 156),
          ]) {
            let reached = false
            for (let i = 0; i < 7 * hz; i++) {
              const dx = x - g.p.x,
                dz = z - g.p.z
              if (Math.hypot(dx, dz) < 0.85) {
                reached = true
                break
              }
              g.step(1 / hz, { ...idle, z: -1, yaw: Math.atan2(-dx, -dz) })
              peak = Math.max(peak, g.p.y)
            }
            assert(reached, JSON.stringify({ x, z, p: g.p }))
          }
          assert.equal(g.journey.area, direction === 1 ? 6 : 0)
          if (high) assert(peak >= 8.64)
          assert.equal(g.journey.mask, 0)
        }
      },
    )
  }
for (const side of [-1, 1])
  for (const hz of [60, 120])
    test('Kickback boards the Sun Galley from pier ' + side + ' at ' + hz, () => {
      const world = blueprint()
      world.monsters = []
      const g = game(9, world)
      g.p.set(168 + 16 * side, 1.65, -3)
      g.weapon = 1
      for (let i = 0; i < 1.3 * hz; i++)
        g.step(1 / hz, {
          yaw: (-side * Math.PI) / 2,
          pitch: -1.42,
          x: 0,
          z: i < 1.12 * hz ? 1 : 0,
          airburst: i === 0,
        })
      assert(g.ground)
      assert(Math.abs(g.p.y - 9.25) < 0.01)
      assert(Math.abs(g.p.x - 168) < 4)
    })
for (const side of [-1, 1])
  for (const hz of [60, 120])
    test('Corona circuit from mirror ' + side + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 63 })
      const tick = (x = 0, z = 0, jumpTap = false) => g.step(1 / hz, { ...idle, x, z, jumpTap })
      g.p.set(0, 1.65, -346)
      tick()
      assert(!j.corona)
      g.p.set(side * 60, 10.65, -312)
      for (let i = 0; i < 2 * hz; i++) tick(g.p.x * side > 44 ? -side : 0)
      function deck() {
        assert(g.ground && Math.abs(g.p.y - 16.15) < 0.02, JSON.stringify(g.p))
        assert.equal(j.landmark, 'Corona')
      }
      deck()
      for (let i = 0; i < 4 * hz; i++) tick(0, g.p.z > -346 ? -1 : 0)
      deck()
      for (const key of m.tiles.keys()) j.seen.add(key)
      j.place(-side * 7, -52, true)
      tick()
      assert.equal(j.bearing(0).name, side < 0 ? 'Jump east' : 'Jump west')
      let jumped = false
      for (let i = 0; i < 9 * hz; i++) {
        const jump = !jumped && g.p.x * side <= 4.95
        tick(g.p.x * side > -42 ? -side : 0, 0, jump)
        jumped ||= jump
      }
      deck()
      assert(j.corona && g.overdrive > 7)
      assert(j.snapshot().corona)
      for (let i = 0; i < 4 * hz; i++) tick(0, g.p.z < -312 ? 1 : 0)
      deck()
      assert(!j.pin)
    })
import { nozzle } from './venom.js'
function blightDuel(hz, blocked = false, emit = () => {}) {
  const m = blueprint()
  m.monsters = [[0, 24, 2, 0]]
  if (blocked)
    m.blocks.push(
      blocked === 'sight'
        ? { x: 0.58, z: 154, w: 0.28, d: 0.35, h: 5 }
        : { x: 2, z: 154, w: 0.7, d: 0.5, h: 5 },
    )
  const g = game(9, m, emit, () => 0.5)
  const step = (input = idle) => g.step(1 / hz, input)
  step()
  const e = g.enemies[0]
  e.age = 1
  e.timer = 0.4
  step()
  return { g, e, step }
}
for (const hz of [60, 120]) {
  test('Blight volley stays committed with a safe lane, then switches to direct fire ' + hz, () => {
    const { g, e, step } = blightDuel(hz)
    assert.equal(e.spit.length, 2)
    const targets = e.spit.map((b) => b.fork.end.clone())
    for (let i = 0; i < hz * 1.6; i++) step()
    assert.equal(g.rings.length, 2)
    assert.equal(g.damageTaken, 0)
    for (const a of g.rings) assert(targets.some((p) => p.distanceTo(a.m) < 0.03))
    assert.equal(e.single, true)
    e.timer = 0.005
    step()
    assert.equal(g.shots.length, 1)
    assert(!g.shots[0].fork)
    assert(!e.single)
    g.p.x = 3.62
    step()
    assert(g.damageTaken > 0)
  })
  test('One obstructed stinger cancels the paired cast before its windup ' + hz, () => {
    const { g, e, step } = blightDuel(hz, true)
    assert(!e.spit)
    for (let i = 0; i < hz * 0.48; i++) step()
    assert.equal(g.shots.length, 1)
    assert(!g.shots[0].fork)
  })
}
function shootSac(g, e, step, i) {
  const d = e.glands[i].m.clone().sub(g.p).normalize()
  step({ ...idle, shoot: true, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) })
}
for (const hz of [30, 60, 120])
  for (const i of [0, 1]) {
    test('Breaking venom sac ' + i + ' preserves only the opposite locked shot at ' + hz + 'Hz', () => {
      const calls = []
      const { g, e, step } = blightDuel(hz, false, (id) => calls.push(id))
      g.weapon = 0
      for (let n = 0; n < hz * 0.19; n++) step()
      const survivor = e.spit[1 - i].fork.end.clone()
      shootSac(g, e, step, i)
      assert(e.glands[i].broken)
      assert.equal(e.hp, 32)
      for (let n = 0; n < hz * 0.48; n++) step()
      assert.equal(g.shots.length, 1)
      assert.deepEqual(g.shots[0].fork.end, survivor)
      assert.equal(calls.filter((x) => x === 'puncture').length, 1)
      for (let n = 0; n < hz; n++) step()
      assert.equal(g.rings.length, 1)
      assert(g.rings[0].m.distanceTo(survivor) < 0.03)
      e.timer = 0.001
      step()
      assert.equal(g.shots.length, 1)
      assert(!g.shots[0].fork)
    })
  }
test('A Bonebreaker spread can puncture a sac only once even with overlapping pellets', () => {
  const calls = []
  const { g, e, step } = blightDuel(120, false, (id) => calls.push(id))
  g.weapon = 1
  g.p.z = e.m.z + 6
  for (let n = 0; n < 36; n++) step()
  shootSac(g, e, step, 0)
  assert(e.glands[0].broken)
  assert.equal(calls.filter((id) => id === 'puncture').length, 1)
})
test('Both sacs disabled on a shielded Blight interrupt the attack even when it survives', () => {
  const { g, e, step } = blightDuel(120)
  e.guard = { ward: e }
  g.weapon = 2
  for (let n = 0; n < 21; n++) step()
  shootSac(g, e, step, 0)
  for (let n = 0; n < 12; n++) step()
  shootSac(g, e, step, 1)
  for (let n = 0; n < 60; n++) step()
  assert(e.hp > 0 && e.dazed > 0)
  assert(!e.spit)
  assert.equal(g.shots.length, 0)
})
test('Narrow cover can block a shot at a gland without blocking the outgoing venom', () => {
  const { g, e, step } = blightDuel(120, 'sight')
  g.weapon = 0
  for (let n = 0; n < 40; n++) step()
  assert(e.spit)
  shootSac(g, e, step, 0)
  assert(!e.glands[0].broken)
  assert.equal(e.hp, 64)
  for (let n = 0; n < 30; n++) step()
  assert.equal(g.shots.length, 2)
})
test('Volt Ripper can pop both sacs in one windup and deny the volley', () => {
  const { g, e, step } = blightDuel(120)
  g.weapon = 2
  for (let n = 0; n < 21; n++) step()
  shootSac(g, e, step, 0)
  for (let n = 0; n < 12; n++) step()
  shootSac(g, e, step, 1)
  for (let n = 0; n < 60; n++) step()
  assert.equal(g.kills, 1)
  assert.equal(g.shots.length, 0)
})
test('Both venom sockets align with the locked lead, with a single directional warning per windup', () => {
  const events = []
  const { g, e, step } = blightDuel(120, false, (id) => events.push(id))
  assert.equal(events.filter((x) => x === 'primeVenom').length, 1)
  e.spit = null
  g.vel.x = 12
  step({ ...idle, x: 1 })
  const [a, b] = e.spit
  const center = a.fork.end.clone().lerp(b.fork.end, 0.5).sub(e.m)
  const yaw = Math.atan2(center.x, center.z)
  for (const [i, shot] of e.spit.entries()) {
    const tip = new Vector3((1 - 2 * i) * nozzle.x, nozzle.y, nozzle.z)
      .applyAxisAngle(new Vector3(0, 1, 0), yaw)
      .multiplyScalar(e.size)
      .add(e.m)
    assert(tip.distanceTo(shot.m) < 1e-6)
  }
  for (let i = 0; i < 60; i++) step()
  assert.equal(events.filter((x) => x === 'primeVenom').length, 2)
  assert.equal(events.filter((x) => x === 'fork').length, 1)
})
test('Paired fire leads a strafe once, reversing does not bend the shot', () => {
  const { g, e, step } = blightDuel(120)
  e.spit = null
  g.vel.x = 12
  step({ ...idle, x: 1 })
  const targets = e.spit.map((a) => a.fork.end.clone())
  assert(targets.every((t) => t.x > 2))
  for (let i = 0; i < 80; i++) step({ ...idle, x: -1 })
  assert.deepEqual(
    g.shots.map((b) => b.fork.end),
    targets,
  )
})
test('Deck venom does not spill into midair, hit below the bridge or outlive the fading rim', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  const a = { m: new Vector3(-260, 14.6, 108.8), height: 14.5, kind: 'venom', age: 0, next: 0, radius: 2.24 }
  g.rings.push(a)
  g.p.set(-260, 1.65, 108.8)
  g.step(1 / 120, idle)
  assert.equal(g.damageTaken, 0)
  g.p.set(-260, 16.15, 110)
  g.step(1 / 120, idle)
  assert.equal(g.damageTaken, 0)
  g.p.set(-260, 16.15, 107)
  a.age = 3.1
  g.step(1 / 120, idle)
  assert.equal(g.damageTaken, 0)
  g.p.z = 108.8
  g.step(1 / 120, idle)
  assert(g.damageTaken > 0)
})
test('Crypt patrol breaches Horn Pass after the player sidesteps the charge', () => {
  const m = blueprint(),
    events = []
  const g = game(
    9,
    m,
    (id) => events.push(id),
    () => 0.5,
  )
  g.journey.restore({ ...g.journey.snapshot(), mask: 10 })
  g.p.set(-71, 1.65, -186)
  for (let i = 0; i < 420; i++) {
    const ram = g.enemies.find((e) => e.patrol === 111)
    g.step(1 / 120, { ...idle, z: ram?.wind > 0 && g.p.z < -180 ? 1 : 0 })
  }
  assert(m.fracture.open)
  assert(g.enemies.find((e) => e.patrol === 111).stun > 0)
  assert.equal(events.filter((a) => a === 'breach').length, 1)
  assert.equal(g.journey.breachKind, 'Ram')
  assert(g.journey.impact.y < 2 && g.journey.impact.y > 1)
  assert.equal(g.journey.impact.x, -66.54)
  assert.equal(g.journey.trail.save().find((a) => a[5] & (1 << 21))[0], Math.round(g.journey.breakTime * 100))
  assert.equal(g.journey.mask, 10)
  assert.equal(g.ammo[3], 5)
})
for (const side of [-1, 1])
  test('Horn Pass opens from side ' + side + ' and persists across checkpoint', () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m),
      j = g.journey
    j.restore({ ...j.snapshot(), mask: 10 })
    g.p.set(-66 + side * 22, side < 0 ? 1.65 : 13.65, -186)
    const input = { ...idle, yaw: (side * Math.PI) / 2, pitch: side > 0 ? -0.3 : 0 }
    g.step(1 / 120, { ...input, tap: true })
    assert(!m.fracture.open)
    assert(!j.place(-11, -31, false))
    for (let i = 0; i < 60; i++) g.step(1 / 120, input)
    g.weapon = 3
    g.step(1 / 120, { ...input, tap: true })
    for (let i = 0; i < 90; i++) g.step(1 / 120, input)
    assert(m.fracture.open)
    assert.equal(j.impact.x, -66 + side * 0.54)
    assert.equal(j.impact.z, -186)
    assert(j.impact.y > 0 && j.impact.y < 14)
    assert(j.place(-11, -31, false))
    assert.equal(g.ammo[3], 4)
    const save = j.snapshot()
    const next = game(9, m)
    assert(!m.fracture.open)
    next.journey.restore(save)
    assert(m.fracture.open)
    assert.equal(next.journey.breachKind, 'Starfall')
    assert.equal(next.journey.impact, undefined)
    assert.deepEqual(next.journey.trail.save(), save.trail)
    for (let i = 0; i < 480; i++) next.step(1 / 120, { ...input, z: -1 })
    assert((next.p.x + 66) * side < -20, JSON.stringify(next.p))
    assert.equal(next.journey.mask, 10)
  })
test('Horn Pass stays solid against walking, dashing and an early airburst', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(-81, 1.65, -186)
  g.weapon = 3
  for (let i = 0; i < 220; i++)
    g.step(1 / 120, {
      ...idle,
      yaw: -Math.PI / 2,
      tap: i === 1,
      airburst: i === 18,
      z: -1,
      dashTap: i === 100,
    })
  assert.equal(g.ammo[3], 4)
  assert(!m.fracture.open)
  assert(g.p.x < -66.9)
})
test('a Ram leaves a rocket even on the first kill, saved until there is room', () => {
  const { g, ram } = ramRun()
  ram.hp = 1
  g.ammo[3] = 18
  g.step(1 / 120, { ...idle, tap: true })
  const drop = g.loot.find((l) => l.drop)
  assert.equal(drop.slot, 3)
  const data = JSON.parse(JSON.stringify(g.journey.snapshot()))
  g.journey.restore(data)
  const item = g.loot.find((l) => l.drop)
  assert.equal(item.slot, 3)
  g.p.copy(item.pos)
  g.p.y = 1.65
  g.step(1 / 120, idle)
  assert(item.wait <= 0)
  g.ammo[3] = 17
  g.step(1 / 120, idle)
  assert.equal(item.wait, Infinity)
  assert.deepEqual(g.ammo, [Infinity, 14, 90, 18])
  assert.equal(g.gains.rockets.value, 1)
})
for (const [slot, count] of [
  [1, 4],
  [2, 30],
  [3, 1],
])
  test('salvage only replenishes ammo slot ' + slot, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    g.ammo = [Infinity, 1, 1, 1]
    g.loot.push({ type: 'ammo', slot, pos: g.p.clone(), drop: true, wait: 0 })
    g.step(1 / 120, idle)
    const expected = [Infinity, 1, 1, 1]
    expected[slot] += count
    assert.deepEqual(g.ammo, expected)
  })
for (const hz of [30, 60, 120])
  test('Dash salvage checks walls, elevation, item type and capacity ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    m.blocks.push({ x: -2.5, z: 161, w: 0.3, d: 2, h: 5 })
    const events = []
    const g = game(9, m, (id) => events.push(id))
    g.hp = 50
    g.ammo = [Infinity, 35, 0, 18]
    function drop(x, slot, y = 0.87, type = 'ammo') {
      return { type, drop: true, slot, wait: 0, pos: g.p.clone().set(x, y, 161) }
    }
    g.loot.splice(
      0,
      g.loot.length,
      drop(5, 1),
      drop(6, 2),
      drop(-5, 2),
      drop(5, 2, 5),
      drop(7, 2),
      drop(5, 3),
      drop(5, 0, 0.87, 'hp'),
      { ...drop(5, 0), drop: false },
    )
    g.step(1 / hz, idle)
    assert.deepEqual(g.ammo, [Infinity, 35, 0, 18])
    for (let i = 0; i < hz / 3; i++) g.step(1 / hz, { ...idle, dashTap: i === 0 })
    assert.deepEqual(g.ammo, [Infinity, 36, 30, 18])
    assert.equal(g.hp, 50)
    assert.deepEqual(
      g.loot.map((l) => l.wait === Infinity),
      [true, true, false, false, false, false, false, false],
    )
    assert.equal(events.filter((x) => x === 'recoverAmmo').length, 2)
  })
function ramRun(pack = false) {
  const m = blueprint()
  m.monsters = [[0, 22, 3, 0]]
  if (pack) m.monsters.push([0, 24, 0, 0])
  const events = []
  const g = game(
    9,
    m,
    (id) => events.push(id),
    () => 0.5,
  )
  for (let i = 0; i < 300 && !g.enemies[0]?.wind; i++) g.step(1 / 120, idle)
  const [ram, fang] = g.enemies
  assert(ram.wind > 0 && ram.m.distanceTo(g.p) > 24)
  return { g, ram, fang, events }
}
for (const hz of [60, 120])
  for (const dodge of [false, true])
    test('Meridian long charge ' + hz + 'Hz dodge ' + dodge, () => {
      const { g, ram, events } = ramRun()
      const line = ram.rush.clone()
      for (let i = 0; i < 2 * hz; i++) {
        g.step(1 / hz, { ...idle, x: dodge && i < 0.52 * hz ? 1 : 0 })
        assert(line.equals(ram.rush))
      }
      assert.equal(g.damageTaken, dodge ? 0 : 23)
      assert.equal(events.filter((a) => a === 'stampede').length, 1)
    })
import { hornHeat } from './stampede.js'
for (const hz of [30, 60, 120, 240]) {
  for (const style of ['clash', 'early', 'side']) {
    test('Ram dash ' + style + ' at ' + hz + ' Hz', () => {
      const { g, ram, events } = ramRun()
      let heat = 0,
        pressed = false
      for (let i = 0; i < hz * 2; i++) {
        if (ram.wind > 0 || ram.charge > 0) {
          assert(hornHeat(ram) >= heat)
          heat = hornHeat(ram)
        }
        const dashTap = !pressed && ram.charge > 0 && ram.m.distanceTo(g.p) < (style === 'early' ? 10 : 5)
        pressed ||= dashTap
        g.step(1 / hz, { ...idle, dashTap, x: style === 'side' && dashTap ? 1 : 0 })
        if (pressed && i > hz * 1.83) break
      }
      assert(pressed)
      assert.equal(heat, 1)
      assert.equal(events.filter((a) => a === 'clash').length, style === 'clash' ? 1 : 0)
      if (style !== 'clash') return
      assert.equal(g.damageTaken, 0)
      assert.equal(hornHeat(ram), -1)
      assert(ram.stun > 0 && ram.m.z < g.p.z - 4)
      const old = ram.hp
      g.step(1 / hz, { ...idle, tap: true })
      assert.equal(old - ram.hp, 37.5)
      for (let i = 0; i < hz * 1.4; i++) g.step(1 / hz, idle)
      assert.equal(hornHeat(ram), 0)
    })
  }
}
test('Fang is swept aside without steering a charging Ram', () => {
  const { g, ram, fang } = ramRun(true)
  fang.m.set(0.32, 1.08, 143)
  for (let i = 0; i < 200 && !fang.dazed; i++) g.step(1 / 120, idle)
  assert(fang.dazed > 0)
  for (let i = 0; i < 25; i++) g.step(1 / 120, idle)
  assert(Math.abs(ram.m.x) < 0.001)
  assert(fang.m.x > 2)
})
test('Ram leads a strafe only when the projected lane is open', async () => {
  const { lane } = await import('./stampede.js')
  const e = { m: new Vector3(), size: 1 }
  const vel = new Vector3(12, 0, 0)
  lane(e, new Vector3(0, 0, 1), vel, 24, () => Infinity, true)
  assert(Math.abs(e.rush.x / e.rush.z - 0.25) < 0.001)
  lane(e, new Vector3(0, 0, 1), vel, 24, (_, d) => (d.x > 0 ? 4 : Infinity), true)
  assert.equal(e.rush.x, 0)
})
for (const hz of [60, 120])
  for (const side of [-1, 1])
    test('Tidewing from Cistern pad ' + side + ' to the key at ' + hz, () => {
      const world = blueprint()
      world.monsters = []
      const sounds = []
      const g = game(9, world, (id) => sounds.push(id))
      g.journey.restore({ ...g.journey.snapshot(), mask: 1 })
      g.p.set(-264 + 19.6 * side, 10.15, -18)
      let jumped = false,
        ride = false
      for (let i = 0; i < 5 * hz; i++) {
        const steer = Math.abs(g.p.x + 264) > 1.1
        const jumpTap = !jumped && !steer && g.ground && g.p.z <= -19
        if (jumpTap) jumped = true
        g.step(1 / hz, { ...idle, x: steer ? Math.sign(-264 - g.p.x) : 0, z: steer ? 0 : -1, jumpTap })
        if (g.ferry.ride) {
          ride = true
          assert.equal(g.journey.landmark, 'Tidewing')
          assert(Math.abs(g.p.y - g.ferry.h - 1.65) < 0.001)
        }
      }
      assert(ride && jumped)
      assert.equal(g.journey.mask, 3)
      assert.equal(sounds.filter((x) => x === 'manta').length, 1)
    })
test('Tidewing releases a jumping player, returns empty and can be boarded again', () => {
  const world = blueprint()
  world.monsters = []
  const g = game(9, world)
  const step = (input = {}) => g.step(1 / 120, { ...idle, ...input })
  g.p.set(-264, 11.49, -31.7)
  for (let i = 0; i < 55; i++) step()
  assert(g.ferry.ride && g.p.z < -38)
  const z = g.p.z
  step({ jumpTap: true, x: 1 })
  assert(!g.ferry.ride)
  for (let i = 0; i < 80; i++) step({ x: 1 })
  assert(Math.abs(g.p.z - z) < 0.001)
  for (let i = 0; i < 350; i++) step()
  assert.equal(g.ferry.flight, null)
  assert.equal(g.ferry.z, -31.7)
  g.p.set(-264, 11.49, -31.7)
  step()
  assert(g.ferry.ride)
})
test('Tidewing leaves the low route and missed jumps clear', () => {
  const world = blueprint()
  world.monsters = []
  const g = game(9, world)
  for (const x of [-264, -259]) {
    g.p.set(x, x === -264 ? 1.65 : 13, -31.7)
    g.vel.set(0, 0, 0)
    g.ground = false
    for (let i = 0; i < 170; i++) {
      g.step(1 / 120, { ...idle, jumpTap: i === 12 })
      assert(!g.ferry.ride)
    }
    assert(g.ground && g.p.y < 4)
  }
})
import { jumps, flight, approach, choirPoint } from './takeoff.js'
for (const hz of [30, 60, 120])
  test('Choir Walk ascent follows the light trail at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(145, 1.65, 90)
    let start
    for (let i = 0; i < 4 * hz; i++) {
      g.step(1 / hz, { ...idle, x: -1 })
      if (g.journey.boarding?.harp) {
        start ??= i
        const sample = choirPoint((i - start) / hz / 1.316)
        assert(Math.hypot(g.p.x - sample.x, g.p.y - 1.65 - sample.y) < 0.65)
      } else if (start) break
    }
    assert(start && g.ground)
    assert(Math.abs(g.p.x - choirPoint(1).x) < 1)
    assert(Math.abs(g.p.y - 1.65 - choirPoint(1).y) < 0.01)
  })
for (const j of jumps)
  test('Wing inlay running jump ' + [j.x, j.z], () => {
    const m = blueprint()
    m.monsters = []
    for (const hz of [60, 120]) {
      const g = game(9, m)
      g.p.set(j.x, j.h + 1.65, j.z)
      g.vel.set(j.dx * 12, 0, j.dz * 12)
      const before = g.p.clone().add(new Vector3(-j.dx * 8, 0, -j.dz * 8))
      assert.equal(approach(before, j), 1)
      before.y = 1.65
      assert.equal(approach(before, j), 0)
      const end = flight(j, 1)
      for (let i = 0; i < 2 * hz; i++) {
        g.step(1 / hz, { ...idle, x: j.dx, z: j.dz, jumpTap: i === 0 })
        if (i === 0) assert(!g.ground)
        if (g.ground) break
      }
      assert(g.ground)
      assert(Math.abs(g.p.y - end.y - 1.65) < 0.01, g.p.toArray().join(','))
      assert(Math.hypot(g.p.x - end.x, g.p.z - end.z) < 1.6, g.p.toArray().join(','))
    }
  })
for (const hz of [60, 120])
  for (const dir of [-1, 1])
    test('Moonwalk launch and both gaps ' + dir + ' ' + hz, () => {
      const map = blueprint()
      map.monsters = []
      const g = game(9, map),
        j = g.journey,
        north = dir === 1
      const pad = map.pads.find((a) => (north ? a.archive : a.lunar))
      g.p.set(pad.x, pad.y + 1.65, pad.z)
      const tick = (controls) => g.step(1 / hz, { ...idle, ...controls })
      tick({})
      assert(!g.ground)
      for (let i = 0; i < 2 * hz && !g.ground; i++) {
        tick(north ? { z: g.p.z < 86 ? 1 : 0 } : { x: g.p.x > -297 ? -1 : 0 })
      }
      assert.equal(j.wards, 1, g.p.toArray().join(','))
      for (let n = 0; n < 2; n++) {
        const z = (north ? 90 : 120) + dir * n * 15
        for (let i = 0; i < hz * 2 && j.wards < n + 2; i++) {
          tick({ z: dir, jump: dir * (g.p.z - z) > 3.4 })
        }
        assert.equal(j.wards, n + 2, g.p.toArray().join(','))
      }
      assert.equal(j.moons, 7)
      assert.equal(j.landmark, 'Moonwalk')
      const copy = game(9, map)
      copy.journey.restore(JSON.parse(JSON.stringify(j.snapshot())))
      assert.equal(copy.journey.wards, 3)
      assert.equal(copy.journey.moons, 7)
    })
for (const dir of [-1, 1])
  test('Moonwalk connects to Scriptorium ' + dir, () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(dir > 0 ? -298 : -282, 16.15, 90)
    for (let i = 0; i < 165; i++)
      g.step(1 / 120, { ...idle, x: dir, jump: i < 90 && (dir > 0 ? g.p.x > -294 : g.p.x < -284) })
    assert(g.ground && Math.abs(g.p.y - 16.15) < 0.01, g.p.toArray().join(','))
    assert.equal(g.journey.landmark, dir > 0 ? 'Scriptorium' : 'Moonwalk')
  })
test('Moonwalk shields absorb direct fire once, including poison, and respect dash immunity', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  const tick = () => g.step(1 / 120, idle)
  const shot = () =>
    g.shots.push({
      m: g.p.clone().add(new Vector3(0, -0.55, -0.9)),
      dir: new Vector3(0, 0, 22),
      power: 22,
      life: 5,
      type: 2,
    })
  g.p.set(-298, 16.15, 105)
  tick()
  assert.equal(j.wards, 1)
  g.dashTime = 0.05
  shot()
  tick()
  assert.equal(j.wards, 1)
  g.rings.length = 0
  for (let i = 0; i < 15; i++) tick()
  shot()
  tick()
  assert.equal(j.wards, 0)
  assert.equal(g.rings.length, 0)
  assert.equal(g.armor, 55)
  for (let i = 0; i < 40; i++) tick()
  assert.equal(j.wards, 0)
  shot()
  tick()
  assert(g.armor < 55)
})
for (const side of [-1, 1]) {
  for (const hz of [30, 60, 120])
    test('Skyglass launch, running jump and reflection ' + side + ' at ' + hz + ' Hz', () => {
      const m = blueprint()
      m.monsters = []
      const g = game(
          9,
          m,
          () => {},
          () => 0.5,
        ),
        j = g.journey
      const pad = m.pads.find((a) => a.skyglass && Math.sign(a.z + 192) === side)
      j.restore({ ...j.snapshot(), mask: 10, pos: [pad.x, pad.y + 1.65, pad.z + 4 * side] })
      let jumped = false
      for (let n = 0; n < 5.4 * hz; n++) {
        const jump = !jumped && side * (g.p.z + 192) < 4.9
        if (jump) {
          assert(g.ground)
          assert.equal(j.landmark, 'Skyglass')
          jumped = true
        }
        g.step(1 / hz, { ...idle, z: -side, jump })
      }
      assert(jumped && g.ground && g.p.y === 17.65)
      assert((g.p.z + 192) * side < -15)
      assert(j.reflectUntil > g.time + 4)
      assert(Math.abs(j.lensReady - j.reflectUntil - 12) < 1e-8)
      const bolt = () => {
        const b = {
          m: g.p.clone().add(new Vector3(0, 0, -3)),
          dir: new Vector3(0, 0, 9),
          life: 2,
          type: 1,
          power: 4,
        }
        g.shots.push(b)
        g.step(1 / hz, idle)
        return b
      }
      assert(bolt().returned)
      for (let n = 0; n < hz * 5; n++) g.step(1 / hz, idle)
      assert(!bolt().returned)
    })
  test('Skyglass pin stays on the upper route over the gap ' + side, () => {
    const m = blueprint(),
      g = game(9, m),
      j = g.journey
    j.restore({ ...j.snapshot(), mask: 10, pos: [138, 1.65, -192 + side * 40] })
    j.seen = new Set(m.tiles.keys())
    assert(j.place(23, -32 - side * 3, true))
    assert.equal(j.bearing(0).name, 'Launch pad')
    g.p.set(138, 17.65, -192 + side * 14)
    assert.equal(j.bearing(0).name, 'Jump gap')
    g.p.set(138, 19.65, -192 + side * 1)
    assert.equal(j.bearing(0).name, 'Jump gap')
  })
  test('Fang pursues across Skyglass in direction ' + side, () => {
    const m = blueprint()
    const deck = m.spans.find((b) => b.skyglass && Math.sign(b.z + 192) === -side)
    m.monsters = [[23, -32 - side * 2, 0, 11, null, deck]]
    const g = game(
      9,
      m,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [138, 17.65, -192 + side * 11] })
    let leap = false
    for (let i = 0; i < 600; i++) {
      g.step(1 / 120, idle)
      if (g.enemies[0]?.vault?.gap) leap = true
    }
    assert(leap)
    assert((g.enemies[0].m.z + 192) * side > 3.5)
    assert(g.damageTaken > 0)
  })
}
test('Moonwalk upper pin starts with the south launch and keeps the lower route separate', () => {
  const map = blueprint()
  const g = game(9, map)
  g.p.set(-277, 1.65, 120)
  const j = g.journey
  j.seen = new Set(map.tiles.keys())
  assert(j.place(-50, 15, true))
  assert.equal(j.bearing(0).name, 'Launch pad')
  g.p.set(-298, 16.15, 120)
  assert.equal(j.bearing(0).name, 'Jump gap')
})
test('checkpoint restores finite ammunition, pickup timers and unclaimed drops exactly once', () => {
  const map = blueprint()
  const g = game(9, map)
  Object.assign(g, { weapon: 2, previousWeapon: 3, ammo: [Infinity, 0, 17, 1], armor: 69, hp: 3 })
  const crate = g.loot.find((l) => l.type === 'ammo')
  crate.wait = 42.5
  g.journey.dead.add(5)
  g.loot.push(
    { drop: true, type: 'ammo', pos: new Vector3(0, 0.87, 150), wait: 0 },
    { drop: true, type: 'hp', pos: new Vector3(0, 0.87, 150), wait: Infinity },
  )
  const data = JSON.parse(JSON.stringify(g.journey.snapshot()))
  const copy = game(9, map)
  copy.loot.reverse()
  for (let n = 0; n < 2; n++) copy.journey.restore(data)
  assert.deepEqual(copy.ammo, [Infinity, 0, 17, 1])
  assert.deepEqual([copy.weapon, copy.previousWeapon, copy.armor, copy.hp], [2, 3, 69, 100])
  const drops = copy.loot.filter((l) => l.drop)
  assert.equal(drops.length, 1)
  assert.equal(drops[0].type, 'ammo')
  assert.equal(drops[0].pos.z, 150)
  const restored = copy.loot.find((l) => l.type === 'ammo' && l.pos.equals(crate.pos))
  assert.equal(restored.wait, 42.5)
  copy.step(1 / 120, idle)
  assert.equal(restored.wait, 42.5 - 1 / 120)
})
test('legacy saves and empty guns always leave a working loadout', () => {
  const map = blueprint()
  const g = game(9, map)
  const data = g.journey.snapshot()
  delete data.kit
  g.journey.restore(data)
  assert.deepEqual(g.ammo, [Infinity, 14, 90, 5])
  g.journey.restore({ ...data, kit: { weapon: 2, rounds: [-1, 0, 900], previous: 75, armor: 2 } })
  assert.deepEqual(g.ammo, [Infinity, 14, 0, 5])
  assert.deepEqual([g.weapon, g.previousWeapon, g.armor], [0, 0, 55])
})
for (const hz of [30, 60, 120])
  test('Aqueduct carries straight runs and dashes past the two east columns at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (const offset of [-1.7, 0, 1.7]) {
      const g = game(9, map)
      g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
      g.p.set(-181, elevation(map.terrain, -181, -73.6 + offset) + 1.65, -73.6 + offset)
      let dash = false
      for (let i = 0; i < hz * 6 && g.p.x < -57; i++) {
        const dashTap = !dash && g.p.x >= -114
        g.step(1 / hz, { ...idle, x: 1, dashTap })
        dash ||= dashTap
        if (g.p.x > -91 && g.p.x < -66) assert(g.vel.x > 23, g.p.toArray().join(','))
      }
      assert(g.p.x >= -57, g.p.toArray().join(','))
      assert(Math.abs(g.p.z + 69.6 - offset) < 0.001)
    }
  })
test('both banks of the West Court elbow have room for a player', () => {
  const map = blueprint()
  for (const offset of [-1.86, 0, 1.86])
    for (let i = 0; i < 286; i++) {
      const [x, z] = outflow(i / 10, offset)
      for (const b of map.blocks) {
        if (b.mask === 2) continue
        assert(Math.abs(x - b.x) > b.w + 0.435 || Math.abs(z - b.z) > b.d + 0.435)
      }
    }
})
for (const hz of [30, 60, 120])
  test('West Court fountain connects to Spillway at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (const offset of [-2, 0, 2]) {
      const g = game(9, map),
        j = g.journey
      j.restore({ ...j.snapshot(), mask: 3 })
      j.seen = new Set(map.tiles.keys())
      g.p.set(spout.x + offset, 1.65, spout.z)
      g.step(1 / hz, idle)
      assert(j.place(-12, -1, true))
      assert.equal(j.bearing(0).name, 'Jump south')
      g.step(1 / hz, { ...idle, yaw: Math.PI, jumpTap: true })
      assert.equal(j.bearing(0).name, 'Land on Spillway')
      for (let i = 0; i < 2 * hz && !g.ground; i++) g.step(1 / hz, { ...idle, yaw: i * 0.06 })
      assert(g.ground && !j.slingRide)
      assert(Math.abs(g.p.x + 45) < 0.01 && Math.abs(g.p.z + 6) < 0.01 && Math.abs(g.p.y - 16.85) < 0.01)
    }
  })
for (const hz of [30, 60, 120])
  test('West Court descent keeps both banks grounded at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    for (const x of [-46.7, -45, -43.3]) {
      const g = game(9, map)
      g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
      g.p.set(x, elevation(map.terrain, x, -62) + 1.65, -62)
      for (let i = 0; i < 2 * hz && g.p.z < -50; i++) {
        g.step(1 / hz, { ...idle, z: 1, dashTap: i === Math.floor(hz * 0.31) })
        assert(g.ground, g.p.toArray().join(','))
      }
      assert(g.p.z >= -50)
    }
  })
for (const hz of [30, 60, 120])
  test('Spillway pursuers stagger dives and commit to separate landing lanes at ' + hz + ' Hz', () => {
    const map = blueprint()
    const g = game(
      9,
      map,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
    g.p.set(-45, 1.65, -49)
    const launches = new Map()
    let simultaneous = 0,
      nearest = Infinity
    for (let i = 0; i < 5.4 * hz; i++) {
      g.step(1 / hz, { ...idle, yaw: Math.PI, jumpTap: i === 2 })
      const active = g.enemies.filter((e) => e.vault?.deck.wing)
      simultaneous = Math.max(simultaneous, active.length)
      for (const e of active) {
        const a = e.vault
        if (!launches.has(a)) launches.set(a, a.to.clone())
        assert(a.to.equals(launches.get(a)))
        for (const other of active) {
          if (e === other) continue
          const b = other.vault
          assert(a.to.distanceTo(b.to) >= 2.65)
          nearest = Math.min(nearest, e.m.distanceTo(other.m))
        }
      }
    }
    assert(nearest > 1.8, String(nearest))
    assert(launches.size >= 5 && simultaneous >= 2)
    assert(g.enemies.filter((e) => !e.type && e.deck?.wing).length >= 5)
    assert(g.hp > 0 && g.hp < 100)
  })
function shieldTrial(weapon = 0, side = -1) {
  const { g, tick, dummy, events } = lensLab(weapon)
  const a = g.screens.find((s) => s.b.x === side * 53)
  const z = a.b.z
  const target = (x, lane = z) => {
    const e = dummy(x * side, lane)
    e.m.y = 16.65
    return e
  }
  g.p.set(side * 47, 16.85, z)
  const fire = () => tick({ ...idle, yaw: (-side * Math.PI) / 2, tap: true })
  const charge = (type = 1, returned = false) => {
    g.shots.push({
      m: new Vector3(side * 55, 16.85, z),
      dir: new Vector3(-side * 24, 0, 0),
      power: 18,
      type,
      returned,
      life: 5,
    })
    for (let i = 0; i < 10; i++) tick()
  }
  return { g, tick, events, a, target, fire, charge }
}
for (const w of [0, 1, 2, 3])
  test('weapon ' + w + ' discharges the bridge shield once toward the incoming side', () => {
    const { g, tick, events, a, target, fire, charge } = shieldTrial(w, w % 2 ? 1 : -1)
    const targets = [target(64), target(68), target(71)]
    const near = target(43, -6)
    const fourth = target(74)
    charge(2)
    assert.equal(g.rings.length, 0)
    assert(a.until > g.time)
    fire()
    for (let i = 0; i < 50; i++) tick()
    assert.equal(events.filter(([id]) => id === 'shieldReply').length, 1)
    assert.deepEqual(
      targets.map((e) => e.hp),
      [128, 128, 128],
    )
    assert.equal(fourth.hp, 200)
    assert.equal(near.hp, 200)
    assert(a.until <= g.time)
  })
for (const hz of [30, 60, 120])
  for (const side of [-1, 1])
    test('Mantis loses only the targeted flank ' + side + ' at ' + hz + ' Hz', () => {
      const map = blueprint()
      map.monsters = [map.monsters[240]]
      const g = game(
        9,
        map,
        () => {},
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
      g.p.set(-82, 16.85, -6)
      for (let i = 0; i < 4 * hz && !(g.enemies[0]?.tell > 0.71); i++) g.step(1 / hz, idle)
      const e = g.enemies[0]
      assert.equal(e.volley.length, 3)
      const port = e.ports.find((a) => a.side === side)
      const aim = port.m.clone().sub(g.p).normalize()
      g.step(1 / hz, { ...idle, tap: true, yaw: Math.atan2(-aim.x, -aim.z), pitch: Math.asin(aim.y) })
      assert(port.broken)
      assert.equal(e.hp, 70)
      assert.equal(e.volley.length, 2)
      assert(!e.volley.includes(port.target) && e.volley.includes(e.lock))
      for (let i = 0; i < hz && e.lock; i++) g.step(1 / hz, idle)
      assert.deepEqual(
        g.shots.map((b) => b.power),
        [24, 14],
      )
      assert(!e.ports)
    })
test('Spillway Mantis flank bolt charges cover and a pistol shot returns fire', () => {
  const g = game(
    9,
    blueprint(),
    () => {},
    () => 0.5,
  )
  g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
  g.p.set(-45, 16.85, -5)
  const shooter = () => g.enemies.find((e) => e.patrol === 240)
  const shield = g.screens.find((a) => a.b.x === -77)
  for (let i = 0; i < 380; i++) {
    g.step(1 / 120, { ...idle, yaw: Math.atan2(32, -2.35), tap: i === 369 })
    if (i === 302) {
      const { m, volley } = shooter()
      assert.equal(volley.length, 3)
      const ends = volley.map((goal) => g.sightEnd(m, goal, new Vector3()))
      assert(Math.abs(ends[1].x - shield.b.x) < shield.b.w)
      assert(Math.abs(ends[1].z - shield.b.z - shield.b.d) < 0.001)
      assert(ends[0].distanceTo(volley[0]) < 0.001)
    }
    if (i === 365) {
      assert.equal(shooter().hp, 95)
      assert.equal(shield.side, -1)
      assert(shield.until > g.time)
    }
  }
  assert.equal(shooter().hp, 23)
  assert(shield.until < g.time)
})
test('bridge shields expire, respect cover and ignore returned shots', () => {
  const { tick, g, a, target, fire, charge } = shieldTrial()
  charge(1, true)
  assert(a.until < g.time)
  charge()
  const hidden = target(82, -2.25)
  fire()
  assert(a.until > g.time)
  const exposed = target(63)
  for (let i = 0; i < 966; i++) tick()
  fire()
  assert.equal(exposed.hp, 200)
  assert.equal(hidden.hp, 200)
})
test('bridge shields block fire on the flanks but leave both main lanes open', () => {
  const map = blueprint()
  const g = game(9, map)
  const shields = map.blocks.filter((b) => b.screen)
  assert.equal(shields.length, 6)
  for (const b of shields) {
    for (const z of [b.z, -6]) {
      const from = g.p.clone().set(b.x - 4, b.bottom + 1.65, z)
      const to = from.clone()
      to.x += 8
      assert.equal(!!g.sight(from, to), z === -6)
    }
  }
})
test('locked fountain and backwards jump leave ordinary movement available', () => {
  for (const [mask, z] of [
    [0, 1],
    [3, -1],
  ]) {
    const g = game(9, blueprint())
    g.journey.restore({ ...g.journey.snapshot(), mask })
    g.p.set(spout.x, 1.65, spout.z)
    g.step(1 / 120, idle)
    g.step(1 / 120, { ...idle, jumpTap: true, z })
    assert(!g.journey.slingRide && g.vel.y > 9 && g.vel.y < 11)
  }
})
test('Aqueduct releases a strafing runner on either bank at the bend', () => {
  const map = blueprint()
  map.monsters = []
  for (const z of [-1, 1]) {
    const g = game(9, map)
    g.p.set(-110, elevation(map.terrain, -110, -73.2) + 1.65, -73.2)
    for (let i = 0; i < 48; i++) g.step(1 / 120, { ...idle, x: 1, z })
    assert((g.p.z + 73.2) * z > 2.7)
  }
})
test('Aqueduct south parapet leaves a continuous running lane in both directions', () => {
  const map = blueprint()
  map.monsters = []
  for (const sign of [-1, 1])
    for (const z of [-72, -67]) {
      const g = game(9, map)
      const x = sign > 0 ? -171 : -91
      g.p.set(x, elevation(map.terrain, x, z) + 1.65, z)
      for (let i = 0; i < 1000 && sign * (g.p.x - x) < 79; i++) g.step(1 / 120, { ...idle, x: sign })
      assert(sign * (g.p.x - x) >= 79, g.p.toArray().join(','))
    }
})
for (const side of [-1, 1])
  test('Carillon flank ' + side + ' connects the launcher to Ember and rings a triad', () => {
    const map = blueprint()
    map.monsters = []
    const notes = []
    const g = game(9, map, (id, p, n) => {
      if (id === 'toll') notes.push(n)
    })
    g.journey.restore({ ...g.journey.snapshot(), mask: 4 })
    const pad = map.pads.find((a) => a.z === -32 && Math.sign(a.x - 258) === side)
    g.p.set(pad.x, pad.y + 1.65, pad.z)
    const tick = (controls) => g.step(1 / 120, { ...idle, ...controls })
    const until = (check, controls) => {
      for (let i = 0; i < 320 && !check(); i++) tick(controls)
      assert(check(), g.p.toArray().join(','))
    }
    until(() => side * (g.p.x - 258) < 21, { x: -side })
    for (let n = 0; n < 65; n++) tick({})
    assert.equal(g.journey.landmark, 'Carillon')
    until(() => g.p.z < -50, { z: -1 })
    tick({ z: -1, dashTap: true })
    until(() => g.p.z < -73, { z: -1 })
    assert.equal(notes.length, 3)
    assert.equal(g.p.y, 12.05)
    until(() => side * (g.p.x - 258) < 1, { x: -side })
    assert.equal(g.p.y, 12.05)
    tick({ jumpTap: true, z: -1 })
    until(() => !!(g.journey.mask & 8), { z: -1 })
  })
for (const hz of [30, 60, 120]) {
  test('Aqueduct Ram threatens the current and a wave stops the rush at ' + hz + ' Hz', () => {
    const map = blueprint()
    for (const counter of [false, true]) {
      const events = []
      const g = game(9, map, (id) => events.push(id), () => 0.5)
      g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
      g.p.set(-185, 1.65 + g.groundHeight({ x: -185, z: -73.6 }), -73.6)
      let used = false, warned = 0, interrupted = false
      for (let i = 0; i < 4 * hz && g.p.x < -104; i++) {
        const dashTap = counter && !used && g.p.x > -139
        if (dashTap) used = true
        g.step(1 / hz, { yaw: -Math.PI / 2, pitch: 0, x: 0, z: -1, dashTap })
        const ram = g.enemies.find(e => e.patrol === 45)
        if (ram?.wind > 0) warned++
        if (ram?.dazed > 0 && ram.lastWave) interrupted = true
      }
      assert(g.p.x >= -104)
      assert(warned / hz >= 0.6)
      assert(events.includes('stampede'))
      assert.equal(interrupted, counter)
      assert.equal(events.filter(id => id === 'buck').length, counter ? 1 : 0)
      assert.equal(g.damageTaken, counter ? 0 : 23)
    }
  })
}
test('Aqueduct dash launches a single crest and clears only exposed targets in the lane', () => {
  const map = blueprint()
  map.monsters = []
  const hits = []
  const g = game(9, map, (id) => hits.push(id))
  g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
  g.p.set(-149, 12.45, -73.6)
  const m = new Vector3(-138, 12, -73.6)
  const e = { m, type: 0, size: 0.78, hp: 48, age: 1, dazed: 3, strike: 0, flash: 0 }
  g.enemies.push(e)
  const bolt = (type, z) => ({ type, m: new Vector3(-135, 12, z), dir: new Vector3(), life: 4, power: 5 })
  const enemy = bolt(1, -73.6),
    side = bolt(1, -69),
    own = bolt(-1, -73.6)
  g.shots.push(enemy, side, own)
  for (let i = 0; i < 60; i++) g.step(1 / 120, { ...idle, x: 1, dashTap: i === 0 })
  assert(g.p.x > -136 && g.vel.x > 23)
  assert(g.journey.crest.x > g.p.x + 4)
  assert.equal(hits.filter((a) => a === 'crestHit').length, 1)
  assert(!g.shots.includes(enemy) && g.shots.includes(side) && g.shots.includes(own))
  for (let i = 0; i < 290; i++) g.step(1 / 120, idle)
  assert.equal(g.journey.crest, null)
})
test('Aqueduct water never pushes an idle player or boosts an upstream dash', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(-145, 12.45, -73.6)
  for (let i = 0; i < 60; i++) g.step(1 / 120, idle)
  assert.equal(g.p.x, -145)
  for (let i = 0; i < 90; i++) g.step(1 / 120, { ...idle, x: -1, dashTap: i === 0 })
  assert(!g.journey.crest)
  assert(Math.abs(g.vel.x + 12) < 0.02)
})
test('bounded ramp traces agree with unbounded contact at every terrace and range', () => {
  const terrain = blueprint().terrain
  for (const b of terrain)
    for (let i = 0; i < 80; i++) {
      const m = new Vector3(
        b.x + b.w * Math.sin(i) * 1.25,
        (b.h * (i % 13)) / 7,
        b.z + b.d * Math.cos(i * 0.77) * 1.4,
      )
      const d = new Vector3(Math.sin(i * 0.42), Math.cos(i * 0.47), Math.sin(i * 0.61))
      const hit = terrainHit(terrain, m, d)
      for (const limit of [0.01, 1, 7, 58, 107]) {
        const bounded = terrainHit(terrain, m, d, limit)
        assert.equal(Math.min(limit, bounded), Math.min(limit, hit))
      }
    }
})
test('patrol guidance follows a moving enemy in the same tile and loses sight behind cover', () => {
  const map = blueprint()
  map.monsters = [[0, 26, 0, 0]]
  const g = game(9, map),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 63, clear: true })
  g.step(1 / 120, idle)
  const m = g.enemies[0].m
  j.guidance = 'Patrol'
  m.set(1.3, 1.3, 161)
  assert.equal(j.bearing(0).focus, m)
  m.x = -1.3
  assert(j.bearing(0).angle < 0)
  const post = map.blocks.find((b) => b.column && b.z === 117)
  assert(post)
  g.p.set(post.x, 1.65, 125)
  m.set(post.x, 1.3, 108)
  assert(!g.sight(g.p, m))
  const bearing = j.bearing(0)
  assert(bearing && !bearing.focus)
  j.dead.add(0)
  g.kills = 1
  assert.equal(j.bearing(0), null)
})
test('patrol depth search preserves the shortest walkable route and stable tie order', () => {
  const map = blueprint(),
    g = game(9, map),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 63, clear: true })
  const survivors = j.remaining()
  let reference
  j.markerRoute = (route) => {
    reference = null
    for (const a of j.remaining()) {
      const r = route([Math.round(a.x / 6), Math.round(a.z / 6), 'Patrol', '#ff5946'])
      if (r && (!reference || r.path.length < reference.r.path.length)) reference = { r, a }
    }
    return null
  }
  for (const [x, z] of [
    [0, 162],
    [0, -342],
    [-264, 78],
    [240, 102],
    [-72, -72],
    [12, -222],
  ]) {
    g.p.set(x, 1.65, z)
    for (const cutoff of [0, 400, 780]) {
      j.dead = new Set(survivors.slice(0, cutoff).map((a) => a.id))
      const next = j.routes().find((r) => r.name === 'Patrol')
      assert.equal(next?.target, reference?.a)
    }
  }
})
test('opening the map immediately shows both lifts', () => {
  const world = blueprint()
  const g = game(9, world)
  assert.equal(world.lifts.length, 2)
  for (const a of world.lifts) assert(g.journey.seen.has(index(a.x, a.z)))
})
for (let i = 0; i < 4; i++)
  test('launch reaches gallery from pad ' + i, () => {
    const world = blueprint(),
      pad = world.pads.filter((a) => a.launch)[i]
    const b = world.spans[Math.floor(i / 2)]
    const g = game(9, world)
    g.p.set(pad.x, pad.y + 1.65, pad.z)
    g.journey.mask = 63
    let landed = false
    for (let j = 0; j < 240; j++) {
      g.step(1 / 120, { ...idle, x: Math.sign(b.x - pad.x) })
      if (g.ground && Math.abs(g.p.y - b.h - 1.65) < 0.01) {
        landed = true
        break
      }
    }
    assert(landed, 'missed bridge at ' + g.p.toArray())
  })
test('foundry slag jets telegraph, erupt, and shut off after taking Ember', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(264, 1.65, 126)
  g.step(1 / 120, idle)
  assert(g.rings.some((a) => a.age < 0))
  assert.equal(g.hp, 100)
  for (let i = 0; i < 150; i++) g.step(1 / 120, idle)
  assert(g.hp < 100)
  g.journey.mask = 8
  for (let i = 0; i < 360; i++) g.step(1 / 120, idle)
  assert(!g.rings.length)
})
test('segment queries match exhaustive intersections including distant walls, doors and bridge decks', () => {
  const m = blueprint(),
    g = game(9, m)
  for (let i = 0; i < 1300; i++) {
    const o = new Vector3(306 * Math.sin(i * 0.27), 1 + (i % 19), 240 * Math.cos(i * 0.52) - 90)
    const d = new Vector3(Math.sin(i), Math.cos(i * 0.37) * 0.41, Math.cos(i)).normalize()
    const limit = 58,
      r = (i % 3) * 0.65
    const hit = g.journey.trace(o, d, r, limit, rayBox)
    const ref = Math.min(...m.blocks.concat(m.spans).map((b) => rayBox(o, d, b, r)))
    assert.equal(Math.min(limit, hit), Math.min(limit, ref))
  }
})
test('the mill current boosts only the westward lane', () => {
  const map = blueprint()
  map.monsters = []
  for (const dir of [-1, 1]) {
    const g = game(9, map)
    g.p.set(-177, 1.65, 126)
    for (let i = 0; i < 120; i++) g.step(1 / 120, { ...idle, x: dir })
    assert(Math.abs(g.vel.x - (dir === 1 ? 12 : -22)) < 0.01)
  }
})
test('post-boss save restores open routes, dead guardian and return warp', () => {
  const map = blueprint()
  const g = game(9, map)
  g.journey.mask = 63
  g.clear = true
  g.journey.dead.add(map.monsters.findIndex((a) => a[2] === 5))
  g.p.set(0, 1.65, -342)
  const copy = game(9, blueprint())
  copy.journey.restore(JSON.parse(JSON.stringify(g.journey.snapshot())))
  copy.step(1 / 120, { ...idle, useTap: true })
  assert(copy.clear)
  assert.equal(copy.p.z, -24)
  assert.equal(copy.journey.remaining().length, copy.journey.total - 1)
})
test('route guide offers only reachable objectives and unlocked secrets', () => {
  const map = blueprint(),
    g = game(9, map)
  const j = g.journey
  const check = (mask, ...expected) => {
    j.restore({ ...j.snapshot(), mask })
    assert.deepEqual(
      j.routes().map((a) => a.name),
      expected,
    )
    for (const route of j.routes()) {
      for (const t of route.path)
        assert(
          !map.doors.some((b) => !b.open && Math.abs(t.x * 6 - b.x) < b.w && Math.abs(t.z * 6 - b.z) < b.d),
        )
    }
  }
  check(0, 'Sluice wheel', 'Hoist wheel')
  check(64, 'Sluice wheel', 'Hoist wheel', 'Reliquary')
  check(1, 'Tide key', 'Hoist wheel')
  check(3, 'Hoist wheel')
  check(4, 'Sluice wheel', 'Ember key')
  check(12, 'Sluice wheel')
  check(15, 'West beacon', 'East beacon')
  check(31, 'East beacon')
  check(47, 'West beacon')
  check(63, 'Black Sun')
})
test('the four relics modify separate weapons and survive checkpoint recovery', () => {
  function trial(w) {
    const map = blueprint()
    map.monsters = []
    const g = game(
      9,
      map,
      () => {},
      () => 0.5,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 64 << w, secrets: 64 << w })
    const target = {
      hp: w === 2 ? 10 : 230,
      m: new Vector3(0, 1.65, 144),
      type: 0,
      age: 0,
      size: 0.8,
      patrol: 0,
    }
    const other = { ...target, m: new Vector3(4, 1.65, 144), patrol: 1 }
    g.enemies.push(target, other)
    g.weapon = w
    g.step(1 / 120, { ...idle, shoot: true })
    return { target, other, g }
  }
  assert.equal(trial(0).other.hp, 212)
  assert(trial(1).target.frozen > 0.5)
  assert.equal(trial(2).g.armor, 61)
  assert.equal(trial(3).g.shots[0].radius, 10.3)
})
for (const dir of [-1, 1])
  test('play seven pipes while strafing ' + dir, () => {
    const map = blueprint()
    map.monsters = []
    const notes = []
    const g = game(9, map, (id, p, n) => {
      if (id === 'reed') notes.push(n)
    })
    g.p.set(117 - dir * 10, 1.65, 77)
    g.armor = 0
    for (let i = 0; i < 240; i++) g.step(1 / 120, { ...idle, x: dir })
    assert.deepEqual(
      notes,
      Array.from({ length: 7 }, (_, i) => (dir === 1 ? i : 6 - i)),
    )
    assert.equal(g.armor, 75)
    const saved = g.journey.snapshot()
    const again = game(9, map)
    again.journey.restore(saved)
    assert.equal(again.journey.encore, true)
    g.armor = 0
    for (let i = 0; i < 240; i++) g.step(1 / 120, { ...idle, x: -dir })
    assert.equal(notes.length, 14)
    assert.equal(g.armor, 0)
  })
test('compass follows a selected path and retires when its wheel is taken', () => {
  const g = game(9, blueprint()),
    j = g.journey
  assert.equal(j.bearing(0), null)
  j.guidance = 'Sluice wheel'
  const a = j.bearing(0)
  assert.equal(a.distance, 348)
  assert(a.guide.path.some((t) => t.area === 18 && t.x === -16 && t.z === 20))
  assert.equal(j.bearing(Math.PI / 2).angle - a.angle, Math.PI / 2)
  g.p.copy(j.targets[0])
  j.bearing(0)
  j.step(
    () => {},
    () => false,
  )
  assert.equal(j.area, 3)
  assert(j.mask & 1)
  assert.equal(j.bearing(0), null)
  assert.equal(j.guidance, null)
})
function gallery(wing = 1) {
  const world = blueprint()
  const b = world.spans[wing]
  world.monsters = world.monsters.filter((a) => a[4] === b)
  const events = []
  const g = game(
    9,
    world,
    (name) => events.push(name),
    () => 0.25,
  )
  g.p.set(b.x, 1.65, b.z + 25)
  g.journey.restore({ ...g.journey.snapshot(), mask: 15 })
  for (let i = 0; i < 360 && !events.includes('draw'); i++) g.step(1 / 120, idle)
  const e = g.enemies[0]
  assert(e?.lock)
  assert(e.m.y > b.h + 2)
  return { g, e, events }
}
for (const wing of [0, 1])
  test('gallery ' + wing + ' locks a fixed position, then fires', () => {
    for (const strafe of [0, 1]) {
      const { g, e, events } = gallery(wing),
        point = e.lock.clone()
      for (let i = 0; i < 70; i++) g.step(1 / 120, { ...idle, x: strafe })
      assert.deepEqual(e.lock, point)
      for (let i = 0; i < 145; i++) g.step(1 / 120, idle)
      assert(events.includes('loose'))
      assert.equal(g.damageTaken > 0, !strafe)
    }
  })
for (const weapon of [0, 1, 2, 3])
  test('bell interrupts a drawn shot with weapon ' + weapon, () => {
    const { g, e, events } = gallery()
    const bell = g.bells[5]
    g.weapon = weapon
    const pitch = Math.atan2(bell.y - 0.46 - g.p.y, g.p.z - bell.z)
    for (let i = 0; i < 210; i++) g.step(1 / 120, { ...idle, pitch, shoot: true })
    assert.equal(events.filter((a) => a === 'toll').length, 1)
    assert(!events.includes('loose'))
    assert(!e.lock)
    assert(e.dazed > 0)
    assert.equal(g.hp, 100)
  })
test('a dark bell recovers after eight seconds and rings again', () => {
  const world = blueprint()
  world.monsters = []
  const g = game(9, world)
  const bell = g.bells[5]
  g.p.set(bell.x, 1.65, bell.z + 18)
  const fire = { ...idle, shoot: true, pitch: Math.atan2(bell.y - 0.46 - 1.65, 18) }
  g.step(1 / 120, fire)
  const first = bell.last
  assert(first > 0)
  for (let tick = 0; tick < 910; tick++) g.step(1 / 120, idle)
  g.step(1 / 120, fire)
  assert.equal(bell.last, first)
  for (let tick = 0; tick < 60; tick++) g.step(1 / 120, idle)
  g.step(1 / 120, fire)
  assert(bell.last >= first + 8)
})
for (const side of [-1, 1])
  test('ride ' + side + ' lift, cross Sunwalk and drop into court', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    const top = map.spans[2].h + 1.65
    g.p.set(side * 30, 1.65, 150)
    const run = (x, z, n) => {
      for (let i = 0; i < n; i++) g.step(1 / 120, { ...idle, x, z })
    }
    run(0, -1, 420)
    assert(Math.abs(g.p.y - top) < 0.01)
    assert(g.ground)
    assert.equal(g.journey.landmark, 'Sunwalk')
    assert(!g.lifts.some((b) => b.ride))
    run(-side, 0, 600)
    assert(Math.abs(g.p.x + 30 * side) < 1)
    assert(Math.abs(g.p.y - top) < 0.01)
    assert(g.overdrive > 18 && g.overdrive < 21)
    assert(g.journey.claimedSun)
    run(0, -1, 600)
    assert(Math.abs(g.p.y - top) < 0.01)
    run(0, -1, 210)
    assert(g.p.z < 29)
    assert(g.ground)
    assert(Math.abs(g.p.y - 1.65 - elevation(map.terrain, g.p.x, g.p.z)) < 0.01)
    assert.equal(g.journey.area, 1)
    assert.equal(g.journey.landmark, undefined)
  })
test('Sunwalk has a clear lower lane and an overhead projectile barrier', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  for (let i = 0; i < 580; i++) g.step(1 / 120, { ...idle, z: -1 })
  assert(g.p.z < 108)
  assert(g.p.y < 9)
  assert(!g.journey.claimedSun)
  const up = new Vector3(0, 1, 0)
  const ceiling = g.journey.trace(g.p, up, 0, 20, rayBox)
  assert(Math.abs(ceiling + g.p.y - map.spans.find((b) => b.walk && b.x === 0).bottom) < 0.01)
})
test('overdrive increases sustained fire and dash recovery, expires and cannot be reclaimed', () => {
  const map = blueprint()
  map.monsters = []
  let shots = 0
  const g = game(9, map, (id) => {
    if (id === 'fire') shots++
  })
  g.p.set(0, map.spans.find((b) => b.walk && b.x === 0).h + 1.65, 108)
  g.step(1 / 120, idle)
  const saved = g.journey.snapshot()
  assert.equal(g.overdrive, 22)
  g.dash = 1.28
  for (let i = 0; i < 120; i++) g.step(1 / 120, { ...idle, shoot: true })
  assert(g.dash <= 0)
  assert(shots >= 10)
  for (let i = 0; i < 2550; i++) g.step(1 / 120, idle)
  assert.equal(g.overdrive, 0)
  shots = 0
  for (let i = 0; i < 120; i++) g.step(1 / 120, { ...idle, shoot: true })
  assert.equal(shots, 7)
  const copy = game(9, map)
  copy.journey.restore(saved)
  assert(copy.journey.claimedSun)
  assert.equal(copy.overdrive, 22)
})
import { galleryPoint } from './paddles.js'
for (const hz of [30, 60, 120, 240])
  for (const offset of [-3.35, 0, 3.35]) {
    test('Wheelhouse takeoff arc lands on gallery at ' + hz + ' Hz with offset ' + offset, () => {
      const map = blueprint()
      map.monsters = []
      const events = []
      const g = game(9, map, (id) => events.push(id))
      g.p.set(-177, 1.65, 142 + offset)
      let first = 0,
        last = 0
      for (let i = 0; i < 6 * hz; i++) {
        g.step(1 / hz, idle)
        if (g.galleryArc) {
          first ||= i
          last = i
        }
      }
      assert((last - first) / hz > 0.75)
      assert.equal(events.filter((x) => x === 'gallery').length, 1)
      for (const frame of [first, Math.floor((first + last) / 2), last]) {
        const run = game(9, map)
        run.p.set(-177, 1.65, 142 + offset)
        for (let i = 0; i <= frame; i++) run.step(1 / hz, idle)
        const arc = run.galleryArc
        const end = galleryPoint(arc, 1)
        for (let n = 0; n < 2 * hz; n++) {
          run.step(1 / hz, { ...idle, z: -1, yaw: arc.yaw, jumpTap: n === 0 })
          assert(!run.galleryArc)
          if (run.ground) break
        }
        assert(run.ground && !run.riding)
        assert(Math.abs(run.p.y - 16.15) < 0.01)
        assert(Math.hypot(run.p.x - end.x, run.p.z - end.z) < 0.55, JSON.stringify({ end, p: run.p }))
      }
    })
  }
test('wheel catches a stationary player throughout its cycle and launches to Gale Wings', () => {
  const map = blueprint()
  map.monsters = []
  for (let n = 0; n < 12; n++) {
    const g = game(9, map)
    g.time = n * 0.12
    g.p.set(-177, 1.65, 142)
    const tick = (input = {}) => g.step(1 / 120, { ...idle, ...input })
    for (let i = 0; i < 190 && !g.riding; i++) tick()
    assert(g.riding, 'failed to board at ' + n)
    for (let i = 0; i < 408; i++) tick()
    assert(g.p.y > 15 && g.p.x < -180)
    for (let i = 0; i < 460 && !g.journey.wings; i++) tick({ x: -1, jumpTap: i === 0 })
    assert(g.journey.wings, 'missed reward at ' + n)
    assert(g.ground)
    const copy = game(9, map)
    copy.journey.restore(g.journey.snapshot())
    assert(copy.journey.wings && copy.airJump)
    tick({ jumpTap: true })
    tick({ jumpTap: true })
    assert(g.journey.flapped && !g.airJump)
    copy.journey.restore(g.journey.snapshot())
    assert(copy.journey.flapped)
  }
})
test('holding jump preserves a single midair boost until the next press', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.journey.wings = true
  const tick = (jump = false) => g.step(1 / 120, { ...idle, jump })
  tick()
  for (let i = 0; i < 40; i++) tick(true)
  assert(g.airJump && !g.ground && g.vel.y < 2)
  tick()
  tick(true)
  assert(!g.airJump && g.vel.y > 11)
  tick()
  const v = g.vel.y
  tick(true)
  assert(g.vel.y < v)
  for (let i = 0; i < 150; i++) tick()
  assert(g.ground && g.airJump)
})
test('the golden eye rewards a second jump off the Archive gallery', () => {
  const map = blueprint()
  map.monsters = []
  for (const delay of [0, 32, 45, 56]) {
    const g = game(9, map)
    g.journey.wings = true
    g.p.set(-230, 16.15, 121)
    for (let i = 0; i < 260; i++) g.step(1 / 120, { ...idle, z: -1, jumpTap: i === 116 || i === 116 + delay })
    assert.equal(!!g.overdrive, !!delay, 'jump timing ' + delay)
    const copy = game(9, map)
    copy.journey.restore(g.journey.snapshot())
    assert.equal(copy.journey.flight, !!delay)
  }
})
function keeperPair() {
  const map = blueprint()
  map.monsters = [
    [-1, 25, 3, 0],
    [1, 25, 4, 0, null, null, true],
  ]
  const events = []
  const g = game(9, map, (id) => events.push(id))
  const tick = (target) => {
    if (!target) return g.step(1 / 120, idle)
    const d = target.m.clone().sub(g.p)
    g.step(1 / 120, {
      ...idle,
      shoot: true,
      yaw: Math.atan2(-d.x, -d.z),
      pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)),
    })
  }
  for (let i = 0; i < 100; i++) tick()
  const [ram, keeper] = g.enemies
  assert.equal(ram.guard, keeper)
  assert.equal(keeper.ward, ram)
  return { g, ram, keeper, tick, events }
}
test('shooting through a ward does reduced damage and killing the Keeper interrupts the Ram', () => {
  const { g, ram, keeper, tick, events } = keeperPair()
  const hp = ram.hp
  tick(ram)
  assert.equal(hp - ram.hp, 8)
  assert(events.includes('deflect'))
  for (let i = 0; i < 150 && keeper.hp > 0; i++) tick(keeper)
  assert.equal(g.kills, 1)
  assert.equal(ram.guard, null)
  assert(ram.dazed > 2 && ram.charge === 0 && ram.wind === 0)
  assert(events.includes('shatterWard'))
  for (let i = 0; i < 25; i++) tick()
  tick(ram)
  assert.equal(hp - ram.hp, 33)
})
test('a solid column cuts the beam and prevents immediate rebinding', () => {
  const { ram, keeper, tick } = keeperPair()
  // The west Sunwalk support is at x -24.08, z 134.
  keeper.m.set(-21, 4, 134)
  ram.m.set(-28, 1.45, 134)
  tick()
  assert.equal(keeper.ward, null)
  assert.equal(ram.guard, null)
  assert(!ram.dazed)
  ram.m.z = keeper.m.z = 145
  for (let i = 0; i < 110; i++) tick()
  assert(!ram.guard)
  for (let i = 0; i < 100; i++) tick()
  assert.equal(ram.guard, keeper)
})
test('Cantors’ Loft permits a full northward run and a cut across into the nave', () => {
  for (const cross of [false, true]) {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(-36, 1.65, -151)
    const run = (x, z, n) => {
      for (let i = 0; i < n; i++) g.step(1 / 120, { ...idle, x, z })
    }
    run(0, -1, 370)
    assert(g.p.y > 13.6 && g.journey.landmark === 'Cantors’ Loft')
    if (cross) {
      run(1, 0, 370)
      assert(g.p.x > -2 && g.p.y < 10)
    } else {
      run(0, -1, 380)
      assert(g.p.z < -220 && g.p.y < 4)
    }
  }
})
// The longer Ram run keeps patrol 108 in sight at phase .5. The earlier
// charge at .05 still breaks the link before the player reaches the loft.
for (const phase of [0.05, 0.5, 0.8])
  test('a strafe into the loft suppresses shields at caster phase ' + phase, () => {
    const map = blueprint()
    const events = []
    let protectedAlly
    const g = game(
      9,
      map,
      (id) => {
        events.push(id)
        if (id === 'canticle') protectedAlly = g.enemies.find((e) => e.keeper && e.ward)?.ward
      },
      () => phase,
    )
    g.journey.restore({ ...g.journey.snapshot(), mask: 63 })
    g.p.set(0, 8.25, -187)
    for (let n = 0; n < 460; n++) g.step(1 / 120, { ...idle, x: n > 90 ? -1 : 0 })
    assert(events.includes('bind'))
    assert(events.includes('canticle'))
    // Cover both an interrupted link and an ally still tethered at activation.
    assert.equal(!!protectedAlly, phase !== 0.05)
    assert.equal(events.includes('shatterWard'), !!protectedAlly)
    if (protectedAlly) assert(protectedAlly.dazed > 0 && !protectedAlly.guard)
    else assert(!g.enemies.some((e) => e.dazed > 0))
    const when = g.journey.silence
    assert(when > g.time + 6)
    for (let n = 0; n < 750; n++) {
      g.step(1 / 120, idle)
      assert(!g.enemies.some((e) => e.ward))
    }
    assert.equal(events.filter((a) => a === 'canticle').length, 1)
  })
test('beacon circuits have independent locks and a shorter trip back', () => {
  for (const [sign, mask, x, z, name] of [
    [-1, 16, -24, -39, 'West beacon'],
    [1, 32, 23, -40, 'East beacon'],
  ]) {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    const j = g.journey
    j.restore({ ...j.snapshot(), mask: 15 })
    g.p.set(x * 6, 1.65, z * 6)
    const path = j.routes().find((r) => r.name === name).path
    assert(path.length > 60)
    if (sign < 0) {
      // The former one-tile lane at -49 now spans -50 through -48.
      // Require a continuous crossing of all four rows of the new channel.
      const start = path.findIndex((t) => t.z === -50 && t.landmark === 'Floodgate')
      assert(start >= 0)
      for (let i = 0; i < 4; i++) {
        const t = path[start + i]
        assert(t.x >= -50 && t.x <= -48 && t.z === -50 - i && t.landmark === 'Floodgate')
      }
    } else assert(path.some((t) => t.x >= 54))
    const b = path.at(-1)
    g.p.set(b.x * 6, elevation(m.terrain, b.x * 6, b.z * 6) + 1.65, b.z * 6)
    g.step(1 / 120, idle)
    assert.equal(j.mask, 15 | mask)
    assert(m.doors.find((d) => d.mask === mask).open)
    assert(!m.doors.find((d) => d.mask === (48 ^ mask)).open)
    assert(!m.doors.find((d) => d.mask === 48).open)
    const back = j.routes().find((r) => r.name.endsWith(' beacon')).path
    assert(
      back
        .slice(0, 20)
        .some((t) => Math.abs(t.x - (sign < 0 ? -22 : 23)) <= 1 && t.z === (sign < 0 ? -51 : -47)),
    )
  }
})
test('Leviathan tide hits once, can be jumped, dashed through, or avoided behind ribs', () => {
  const map = blueprint()
  map.monsters = []
  for (const mode of ['stand', 'jump', 'dash', 'side', 'lit']) {
    const g = game(9, map)
    if (mode === 'lit') g.journey.mask = 31
    g.p.set(-201, 1.65, mode === 'side' ? -270 : -282)
    for (let i = 0; i < 550; i++)
      g.step(1 / 120, {
        ...idle,
        jumpTap: mode === 'jump' && i === 340,
        dashTap: mode === 'dash' && i === 375,
      })
    assert.equal(g.damageTaken, mode === 'stand' ? 17 : 0, mode)
    assert(!g.journey.breath)
  }
})
for (const hz of [30, 60, 120])
  for (const dir of [-1, 1])
    test('Prism refill survives held Shift and fires on a new press ' + dir + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const events = []
      const g = game(9, m, (k) => events.push(k))
      g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [276 - dir * 4, 9.35, -234 + 24 * dir] })
      for (let i = 0; i < 0.4 * hz; i++) g.step(1 / hz, { ...idle, x: dir, dash: true, dashTap: i === 0 })
      assert.equal(g.journey.prisms, dir > 0 ? 2 : 1)
      assert.equal(events.filter((a) => a === 'dash').length, 1)
      assert(g.dash <= 0)
      g.step(1 / hz, { ...idle, x: dir })
      g.step(1 / hz, { ...idle, x: dir, dash: true, dashTap: true })
      assert.equal(events.filter((a) => a === 'dash').length, 2)
      assert(g.dash > 1)
    })
for (const hz of [30, 60, 120])
  for (const direction of [1, -1])
    test('Rosecrypt gate, two-way run and east beacon route ' + direction + ' at ' + hz, () => {
      const map = blueprint()
      map.monsters = []
      const g = game(9, map)
      const enter = (prisms, pos) => g.journey.restore({ ...g.journey.snapshot(), mask: 15, prisms, pos })
      const east = () => g.journey.routes().find((r) => r.name === 'East beacon').path
      enter(direction === 1 ? 1 : 2, [270, 9.35, -258])
      const before = east()
      assert(!before.some((t) => t.landmark === 'Rosecrypt'))
      for (let i = 0; i < hz * 3; i++) g.step(1 / hz, { ...idle, z: -1 })
      assert(g.p.z > -282 && g.p.z < -280)
      enter(3, [270, 9.35, -258])
      const after = east()
      assert(after.some((t) => t.landmark === 'Rosecrypt'))
      assert(before.length - after.length >= 14)
      g.p.set(...(direction === 1 ? [270, 1.65, -277] : [288, 1.65, -306]))
      g.vel.set(0, 0, 0)
      g.ammo[2] = 0
      for (const [x, z] of direction === 1
        ? [
            [270, -291],
            [288, -291],
            [288, -306],
          ]
        : [
            [288, -291],
            [270, -291],
            [270, -277],
          ]) {
        for (let i = 0; i < 3 * hz && Math.hypot(x - g.p.x, z - g.p.z) > 1; i++)
          g.step(1 / hz, { ...idle, x: x - g.p.x, z: z - g.p.z })
        assert(Math.hypot(x - g.p.x, z - g.p.z) < 1.1, g.p.toArray().join(','))
      }
      assert(g.ammo[2] > 0)
    })
for (const hz of [30, 60, 120])
  for (const x of [226, 231, 236])
    test('Iris Stair supports grounded dashes and two-way routing at ' + x + ' / ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m)
      for (const dir of [-1, 1]) {
        g.journey.restore({
          ...g.journey.snapshot(),
          mask: 15,
          prisms: 3,
          pos: [x, dir < 0 ? 1.65 : 10.65, dir < 0 ? -312 : -354],
        })
        g.vel.set(0, 0, 0)
        g.dash = 0
        assert(g.journey.place(dir < 0 ? 36 : 39, dir < 0 ? -59 : -52, false))
        const path = g.journey.routes().find((r) => r.name === 'Marker').path
        assert(path.some((t) => t.landmark === 'Iris Stair'))
        let n = 0
        for (; n < hz * 4 && (g.p.z + 333) * dir < 20; n++) {
          g.step(1 / hz, { ...idle, z: dir, dashTap: n === Math.round(hz * 0.4) })
          assert(g.ground, g.p.toArray().join(','))
        }
        assert(n < hz * 4)
        assert(Math.abs(g.p.y - (dir < 0 ? 10.65 : 1.65)) < 0.01)
      }
    })
test('Iris Stair approach keeps the full blue lantern line open through both inlays', () => {
  const m = blueprint()
  m.monsters = []
  for (const z of [-319.2, -315, -310.8])
    for (const dir of [-1, 1]) {
      const g = game(9, m)
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, prisms: 3, pos: [dir < 0 ? 271 : 231, 1.65, z] })
      for (let i = 0; i < 382; i++) g.step(1 / 120, { ...idle, x: dir, dashTap: i === 0 })
      assert(dir < 0 ? g.p.x < 231 : g.p.x > 271, g.p.toArray().join(','))
      assert.equal(g.p.z, z)
    }
})
test('Prism gates require a dash, clear hostile fire, recharge, and persist separately', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.armor = 0
  for (const [i, z] of [-258, -210].entries()) {
    g.p.set(276, 9.35, z)
    g.vel.set(0, 0, 0)
    g.step(1 / 120, idle)
    assert.equal(g.journey.prisms, i)
    for (const [type, offset] of [
      [1, 6],
      [-1, 8],
      [4, 43],
    ]) {
      g.shots.push({
        m: new Vector3(276 + offset, 13, z),
        dir: new Vector3(0, 1, 0),
        power: 1,
        type,
        radius: 1,
        life: 5,
      })
    }
    g.step(1 / 120, { ...idle, dashTap: true, x: 1 })
    assert.equal(g.journey.prisms, i ? 3 : 1)
    assert.equal(map.roseGate.open, !!i)
    assert.equal(g.armor, 35 * (i + 1))
    assert(g.dash <= 0)
    assert.deepEqual(
      g.shots.map((s) => s.type),
      [-1, 4],
    )
    g.shots.length = 0
    const other = game(9, map)
    other.journey.restore(g.journey.snapshot())
    assert.equal(other.journey.prisms, g.journey.prisms)
    assert.equal(map.roseGate.open, !!i)
    other.step(1 / 120, { ...idle, dashTap: true, x: -1 })
    assert(other.dash > 0)
    for (let n = 0; n < 30; n++) g.step(1 / 120, idle)
  }
})
import { beginSweep } from './eclipse.js'
for (const side of [-1, 1])
  for (const hz of [30, 60, 120])
    for (const dodge of [false, true]) {
      test('Sun Balcony long sweep ' + [side,hz,dodge], () => {
        const m = blueprint()
        m.monsters = m.monsters.filter(a=>a[2]===5)
        const g = game(9,m,()=>{},()=>.5)
        g.journey.restore({...g.journey.snapshot(),mask:63})
        g.p.set(side*86,16.15,-340)
        const hits=[]
        let jumps=0, sweep
        for(let i=0;i<hz*7;i++){
          const before=g.damageTaken
          const b=g.enemies[0]?.sweep,bolt=g.shots.find(a=>a.type===5)
          if (b) sweep=b
          const jumpTap=dodge && g.ground && !!((bolt && bolt.m.distanceTo(g.p)<9) ||
            (b && Math.abs(b.duration*.5-b.elapsed-.31)<.02))
          if(jumpTap) jumps++
          g.step(1/hz,{...idle,jumpTap})
          if(g.damageTaken>before)hits.push([g.time,g.damageTaken-before])
        }
        assert(sweep)
        assert.equal(sweep.target.y,16.15)
        assert.equal(jumps,dodge?2:0)
        assert.deepEqual(hits.map(a=>a[1]),dodge?[]:[14,22])
        if(!dodge)assert(hits[1][0]-hits[0][0]>.82)
      })
    }
test('Sun Balcony trigger excludes the lower road and respects beacon locks',()=>{
  for(const mask of [31,47,63]){
    const m=blueprint()
    m.monsters=m.monsters.filter(a=>a[2]===5)
    const g=game(9,m)
    g.journey.restore({...g.journey.snapshot(),mask})
    g.p.set(-86,mask===63?1.65+elevation(m.terrain,-86,-340):16.15,-340)
    for(let i=0;i<60;i++)g.step(1/120,idle)
    assert.equal(g.enemies.length,0)
  }
})
function duel(side = 0) {
  const map = blueprint()
  map.monsters = map.monsters.filter((a) => a[2] === 5)
  const g = game(9, map)
  g.journey.restore({ ...g.journey.snapshot(), mask: 63 })
  g.p.set(60 * side, side ? 10.65 : 6.65, side ? -320 : -312)
  for (let i = 0; i < 70; i++) g.step(1 / 120, idle)
  const boss = g.enemies.find((a) => a.warden)
  assert(boss)
  return { g, boss }
}
for (const tactic of ['stay', 'drop', 'below', 'dodge', 'underpass', 'jump']) {
  test('Solar vent / ' + tactic, () => {
    const { g, boss } = duel()
    boss.timer = 50
    const floor = elevation(blueprint().terrain, -40, -326)
    g.p.set(-40, tactic === 'underpass' ? floor + 1.65 : 16.15, -326)
    g.vel.set(0, 0, 0)
    for (let i = 0; i < 960 && !g.rings.length; i++) g.step(1 / 120, idle)
    const a = g.rings[0]
    assert.equal(a.kind, 'vent')
    assert.equal(a.height, tactic === 'underpass' ? 0 : 14.5)
    assert(Math.abs(a.m.y - (a.height || floor) - 0.16) < 0.001)
    assert(a.age < -1.27)
    assert.equal(g.damageTaken, 0)
    if (tactic === 'below') g.p.y = floor + 1.65
    if (tactic === 'underpass') g.p.y = 16.15
    for (let i = 0; i < 315; i++) {
      const step = { ...idle }
      if (tactic === 'drop' && i < 15) step.x = 1
      if (tactic === 'dodge' && i < 50) step.z = 1
      if (tactic === 'jump' && i === 125) step.jumpTap = true
      g.step(1 / 120, step)
      if (i === 159) {
        if (tactic === 'jump') assert(g.p.y > 17)
        if (tactic === 'drop')
          assert(g.p.y < 13.6 && g.p.distanceTo(new Vector3(-40, g.p.y, -326)) < a.radius)
        assert.equal(g.damageTaken, tactic === 'stay' ? 12 : 0)
      }
    }
    assert(!g.rings.includes(a))
    assert.equal(g.damageTaken, ['stay', 'jump'].includes(tactic) ? 12 : 0)
  })
}
for (const tactic of ['hit', 'cover', 'dash'])
  test('Warden beam / ' + tactic, () => {
    const { g, boss } = duel()
    if (tactic === 'cover') {
      boss.m.set(30, 8, -310)
      g.p.set(30, 1.65, -278)
    }
    beginSweep(boss, g.p, () => {})
    const axis = boss.sweep.axis.clone()
    for (let n = 0; n < 322; n++) {
      g.step(1 / 120, tactic === 'dash' && n === 218 ? { ...idle, z: -1, dashTap: true } : idle)
      if (n === 226) {
        assert(boss.sweep.axis.equals(axis))
        if (tactic === 'cover') assert(boss.sweep.end.z < -298, boss.sweep.end.z)
        else assert(boss.sweep.spent)
      }
    }
    assert.equal(g.damageTaken, tactic === 'hit' ? 22 : 0)
    assert.equal(boss.sweep, null)
  })
for (const side of [-1, 1])
  test('one-use solar mirror on flank ' + side, () => {
    const { g, boss } = duel(side)
    beginSweep(boss, g.p, () => {})
    g.dash = 2
    for (let i = 0; i < 140; i++) g.step(1 / 120, i < 90 ? { ...idle, z: 1 } : idle)
    assert.equal(g.journey.mirrors, side < 0 ? 1 : 2)
    assert.equal(boss.hp, 1280)
    assert(boss.dazed > 0 && g.dash <= 0)
    assert.equal(boss.sweep, null)
    g.p.set(side * 60, 10.65, -312)
    for (let i = 0; i < 230; i++) g.step(1 / 120, idle)
    assert.equal(boss.hp, 1280)
  })
test('solar kill opens the exit and survives a save', () => {
  const { g, boss } = duel(1)
  boss.hp = 230
  g.p.set(60, 10.65, -312)
  for (let i = 0; i < 90; i++) g.step(1 / 120, idle)
  assert(g.clear && g.journey.mirrorKill)
  assert(g.journey.snapshot().mirrorKill)
  assert(g.journey.dawnAt > 0 && g.time - g.journey.dawnAt < 0.6)
  g.journey.restore(g.journey.snapshot())
  assert.equal(g.journey.dawnAt, undefined)
  assert(g.clear)
})
for (const hz of [60, 120])
  test('Return warp requires use and leaves the exit lane open at ' + hz, () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.journey.restore({ ...g.journey.snapshot(), mask: 63, clear: true })
    g.p.set(0, 1.65, -331)
    let prompt = false
    for (let i = 0; i < 3 * hz && !g.done; i++) {
      g.step(1 / hz, { ...idle, z: -1 })
      if (g.journey.link === 'Meridian Court') prompt = true
      assert(g.p.z <= -331)
    }
    assert(prompt && g.done)
    assert(Math.abs(g.p.z + 360) < 4)
  })

for (const side of [-1, 1])
  test('board the galley from launch pad ' + side, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m)
    const deck = m.spans.find((b) => b.ship)
    const pad = m.pads.find((a) => a.launch && a.x === deck.x + 12 * side)
    g.p.set(pad.x, 1.65, pad.z)
    for (let n = 0; n < 199; n++) g.step(1 / 120, n < 86 ? { ...idle, x: -side } : idle)
    assert(g.ground)
    assert(Math.abs(g.p.y - deck.h - 1.65) < 0.01, JSON.stringify(g.p))
    assert.equal(g.journey.area, 15)
    assert(!g.journey.fired)
    for (let i = 0; i < 60; i++) g.step(1 / 120, { ...idle, x: Math.sign(deck.x - g.p.x), z: -side })
    assert(g.journey.fired, JSON.stringify(g.p))
  })
test('galley keel permits a sprint below the deck, blocks shots and supports boarding enemies', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  const ship = m.spans.find((b) => b.ship)
  g.p.set(155, 1.65, 0)
  for (let n = 0; n < 260; n++) {
    g.step(1 / 120, { ...idle, x: 1 })
    assert.equal(g.p.y, 1.65)
  }
  assert(g.p.x > 177)
  const up = new Vector3(0, 1, 0)
  assert.equal(g.journey.trace(new Vector3(168, 1, 0), up, 0, 20, rayBox), ship.bottom - 1)
  assert.equal(g.journey.trace(new Vector3(168, 8, 0), new Vector3(0, 0, 1), 0, 20, rayBox), 6 - 0.44)
  m.monsters = [[28, 0, 0, 15]]
  const fight = game(9, m)
  fight.p.set(164, ship.h + 1.65, 0)
  let vaulted = false
  for (let n = 0; n < 500; n++) {
    fight.step(1 / 120, idle)
    if (fight.enemies.some((e) => e.deck === ship && e.m.y > ship.h)) vaulted = true
  }
  assert(vaulted)
})
test('both foundry entrances respond to the hoist wheel', () => {
  const m = blueprint(),
    g = game(9, m)
  const doors = m.doors.filter((b) => b.mask === 4)
  assert.equal(doors.length, 2)
  assert(doors.every((b) => !b.open))
  g.p.set(150, 7.65, 144)
  g.step(1 / 120, idle)
  assert(doors.every((b) => b.open))
})
test('galley broadside fires once, preserves gun counts and saves the spent trigger', () => {
  const map = blueprint()
  map.monsters = [
    [26, -1, 0, 15],
    [30, 0, 0, 15],
  ]
  const events = []
  const g = game(
    9,
    map,
    (id) => events.push(id),
    () => 0.49,
  )
  g.p.set(168, 1.65, -3)
  for (let i = 0; i < 5; i++) g.step(1 / 120, idle)
  assert(!g.journey.fired)
  g.p.set(168, 9.25, -3)
  for (let i = 0; i < 300; i++) g.step(1 / 120, idle)
  assert.equal(events.filter((a) => a === 'cannon').length, 22)
  assert.equal(g.journey.volley, null)
  assert.equal(g.journey.gunTimes.length, 11)
  for (const [i, t] of g.journey.gunTimes.entries())
    assert(Math.abs(t - g.journey.gunTimes[0] - i * 0.098) < 1 / 120)
  assert.equal(g.journey.broadsideKills, 2)
  assert.equal(g.kills, 2)
  assert.deepEqual(g.byWeapon, [0, 0, 0, 0])
  const copy = game(9, map)
  copy.journey.restore(g.journey.snapshot())
  assert(copy.journey.fired)
  assert.equal(copy.journey.broadsideKills, 2)
  assert.equal(copy.journey.gunTimes, null)
})
test('map marker respects discovery, closed gates and collision', () => {
  const map = blueprint(),
    g = game(9, map),
    j = g.journey
  assert(!j.place(-47, 16, false))
  j.seen = new Set(map.tiles.keys())
  assert(!j.place(0, 0, false))
  assert(!j.place(43, -17, false))
  assert(!j.place(0, -52, false))
  assert(!j.place(256, -1, false))
  assert(j.place(-47, 16, false))
  const a = j.bearing(0)
  assert.equal(a.name, 'Marker')
  assert.equal(a.distance, 348)
  assert(a.guide.path.some((t) => t.area === 18 && t.x === -16 && t.z === 20))
  const restored = game(9, blueprint()).journey
  restored.restore(j.snapshot())
  assert.deepEqual(restored.pin, j.pin)
  assert.equal(restored.bearing(0).distance, a.distance)
  j.erase()
  assert(!j.bearing(0))
})
test('galley guidance changes from pad to airborne approach to deck and clears on arrival', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  j.seen = new Set(map.tiles.keys())
  g.p.set(132, 1.65, 0)
  assert(j.place(28, 0, true))
  assert.equal(j.bearing(0).name, 'Launch pad')
  g.p.set(168, 1.65, 0)
  g.step(1 / 120, idle)
  assert(j.pin)
  g.p.set(156, 1.65, -9)
  g.step(1 / 120, idle)
  const a = j.bearing(0)
  assert.equal(a.name, 'Land on deck')
  assert(Math.sin(a.angle) > 0.9)
  for (let i = 0; i < 179; i++) g.step(1 / 120, i < 108 ? { ...idle, x: 1 } : idle)
  assert(g.ground)
  assert.equal(j.bearing(0).name, 'Marker')
  for (let i = 0; i < 83; i++) g.step(1 / 120, { ...idle, z: 1 })
  assert(!j.pin && !j.bearing(0))
})
test('lower marker under the galley only clears below the keel', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  j.seen = new Set(map.tiles.keys())
  g.p.set(168, 9.25, 0)
  assert(j.place(28, 0, false))
  g.step(1 / 120, idle)
  assert.equal(j.bearing(0).name, 'Drop to floor')
  g.p.set(168, 1.65, 0)
  g.step(1 / 120, idle)
  assert(!j.pin)
})
test('upper marker routes use the lift, wheel and bridge pads', () => {
  const g = game(9, blueprint()),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 63 })
  j.seen = new Set(blueprint().tiles.keys())
  for (const [x, z, name] of [
    [0, 18, 'Ride lift'],
    [-37, 24, 'Ride wheel'],
    [-44, -3, 'Launch pad'],
    [43, -5, 'Launch pad'],
  ]) {
    assert(j.place(x, z, true))
    assert.equal(j.bearing(0).name, name)
  }
})
test('pressing against a thin gate cannot leak a route into the locked zone', () => {
  const map = blueprint()
  const g = game(9, map),
    j = g.journey
  j.seen = new Set(map.tiles.keys())
  for (const [x, z, id, forbidden] of [
    [228, 25.1, 0, 'Ember key'],
    [270, 19.1, 0, 'Ember key'],
    [-270, 31.1, 0, 'Tide key'],
    [-190.9, -30, 0, 'Tide key'],
    [166.9, -66, 0, 'Ember key'],
    [0, -82.9, 0, 'West beacon'],
    [0, -244.9, 15, 'Black Sun'],
  ]) {
    g.p.set(x, 1.65, z)
    j.restore({ ...j.snapshot(), mask: id })
    const options = j.routes()
    assert(!options.some((a) => a.name === forbidden), forbidden)
    assert(options.length > 0)
    assert(!j.place(Math.round(x / 6), Math.round(z / 6), false))
    for (const a of options)
      for (const t of a.path)
        assert(
          !map.doors.some((b) => !b.open && Math.abs(t.x * 6 - b.x) < b.w && Math.abs(t.z * 6 - b.z) < b.d),
        )
  }
})
test('a held forward run leaves the lift with the guide facing the Sunwalk', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  assert(j.place(0, 18, true))
  g.p.set(-30, 1.65, 150)
  let ride = false
  for (let i = 0; i < 420; i++) {
    g.step(1 / 120, { ...idle, z: -1 })
    if (j.riding && g.p.z < 132) {
      const a = j.bearing(0)
      assert(Math.cos(a.angle) > 0.75)
      ride = true
    }
  }
  assert(ride)
  assert.equal(j.bearing(0).name, 'Marker')
  for (let i = 0; i < 300; i++) g.step(1 / 120, { ...idle, x: 1 })
  assert(!j.pin)
})
import { intercept } from './mines.js'
import { threats as incomingThreats, cameraView as runnerView } from './warnings.js'
test('only the short mine leads a grounded runner over open terrain', () => {
  const chest = new Vector3(0, 1.12, 0)
  const aim = (side, speed, ground, open, floor = () => 0) => {
    const a = { m: new Vector3(-2, 4, 1), side, timer: 0.83 }
    const g = { vel: new Vector3(speed, 0, 0), ground }
    intercept(g, a, chest, floor, () => open)
    return a
  }
  for (const args of [
    [1, 12, true, true],
    [-1, 12, false, true],
    [-1, 12, true, false],
    [-1, 32, true, true],
    [-1, 2, true, true],
    [-1, 12, true, true, () => -4],
  ]) {
    assert(!aim(...args).crossing)
  }
  const m = aim(-1, 12, true, true)
  assert(m.crossing.x > 18 && m.crossing.x < 26)
  assert(Math.abs(m.crossing.x / 12 - (m.timer + m.crossing.distanceTo(m.m) / 25)) < 0.01)
  assert.deepEqual(chest.toArray(), [0, 1.12, 0])
})
for (const hz of [30, 60, 120])
  for (const response of ['run', 'cut', 'dash']) {
    test('Stormbell northern intercept ' + response + ' at ' + hz, () => {
      const g = game(
        9,
        blueprint(),
        () => {},
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-270, 1.65, -365] })
      const view = runnerView(-Math.PI / 2, 0, 85, 1.77)
      let dest,
        direction,
        warned = 0
      for (let i = 0; i < 4 * hz; i++) {
        const m = g.mines.find((a) => a.crossing)
        if (m) {
          dest ??= m.crossing.clone()
          direction ??= m.aim.clone()
          assert(m.crossing.equals(dest) && m.aim.equals(direction))
        }
        const eta = m ? m.timer + (m.phase === 'lock' ? m.flight : 0) : 20
        const turn = eta < 0.6 && response === 'cut'
        g.step(1 / hz, {
          ...idle,
          x: turn ? 0 : 1,
          z: turn ? 1 : 0,
          dashTap: eta < 0.26 && response === 'dash',
        })
        if (incomingThreats(g, view).some((t) => t.kind === 'mine')) warned++
      }
      assert(dest.y > 6 && Math.abs(dest.x + 225) < 1)
      if (response === 'run') assert(warned / hz > 0.55)
      assert.equal(g.damageTaken, response === 'run' ? 16 : 0)
    })
  }
function stormTrial() {
  const world = blueprint()
  world.monsters = world.monsters.filter((a) => a[7])
  const events = []
  const g = game(
    9,
    world,
    (id) => events.push(id),
    () => 0.5,
  )
  g.p.set(-86, 1.65, 48)
  for (let i = 0; i < 216; i++) g.step(1 / 120, idle)
  assert.equal(g.mines.length, 2)
  assert.equal(g.enemies.length, 1)
  return { g, events }
}
for (const weapon of [0, 1, 2, 3])
  test('shoot down a mine pair with weapon ' + weapon, () => {
    const { g, events } = stormTrial()
    const d = g.mines[0].m.clone().sub(g.p)
    g.weapon = weapon
    g.step(1 / 120, {
      ...idle,
      tap: true,
      yaw: Math.atan2(-d.x, -d.z),
      pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)),
    })
    for (let i = 0; i < 70; i++) g.step(1 / 120, idle)
    assert.equal(g.mines.length, 0)
    assert.equal(events.filter((a) => a === 'rupture').length, 2)
    assert.equal(g.kills, 1)
    assert.equal(g.byWeapon[weapon], 1)
    assert.equal(g.damageTaken, 0)
  })
for (const dodge of [true, false])
  test('Stormbell commits to aim before rushing / dodge ' + dodge, () => {
    const { g, events } = stormTrial()
    for (let n = 0; n < 211; n++) g.step(1 / 120, idle)
    assert(g.mines.every((a) => a.phase === 'lock'))
    const axis = g.mines.map((a) => a.aim.clone())
    for (let n = 0; n < 23; n++) g.step(1 / 120, dodge ? { ...idle, z: -1 } : idle)
    assert(g.mines.every((a, i) => a.aim.equals(axis[i])))
    for (let n = 0; n < 180; n++) g.step(1 / 120, dodge ? { ...idle, z: -1 } : idle)
    assert.equal(events.filter((a) => a === 'sting').length, 2)
    assert.equal(g.damageTaken, dodge ? 0 : 32)
  })
test('field routes go around a thin Black Sun pillar between tile centers', () => {
  const map = blueprint(),
    g = game(9, map)
  const j = g.journey
  j.restore({ ...j.snapshot(), mask: 63 })
  g.p.set(12, 1.65, -336)
  j.seen = new Set(map.tiles.keys())
  assert(j.place(1, -56, false))
  const r = j.routes().find((a) => a.name === 'Marker')
  assert(r.path.length >= 3)
})
for (const s of [-1, 1]) {
  const name = s < 0 ? 'Tide Chapel' : 'Ember Chapel'
  test(name + ' running jump, guidance, collision and one-time votive', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map),
      j = g.journey
    j.seen = new Set(map.tiles.keys())
    g.p.set(s * 30, 16.85, 59)
    assert(j.place(s * 5, -3, true))
    assert.equal(j.bearing(0).name, 'Jump gap')
    g.armor = 10
    g.ammo[3] = 3
    for (let n = 0; n < 850; n++) {
      g.step(1 / 120, { ...idle, z: -1, jump: g.p.z < 46 && g.p.z > 44 })
      if (Math.abs(g.p.z - 40) < 0.1) assert.equal(j.bearing(0).name, 'Jump gap')
    }
    assert(g.p.z > -22 && g.p.z < -21)
    assert(g.ground)
    assert.equal(j.landmark, name)
    assert.equal(j.votives, s < 0 ? 1 : 2)
    assert.equal(g.armor, 35)
    assert.equal(g.ammo[3], 8)
    const copy = game(9, map)
    copy.journey.restore(j.snapshot())
    copy.p.set(s * 30, 16.85, -16)
    copy.armor = 0
    copy.step(1 / 120, idle)
    assert.equal(copy.armor, 0)
  })
  test(name + ' reached from court after missing the jump', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(s * 30, 16.85, 59)
    for (let n = 0; n < 350; n++) g.step(1 / 120, { ...idle, z: -1 })
    assert(g.p.y < 10)
    assert(!g.journey.votives)
    g.p.set(s * 42, 8.65, 6)
    g.journey.seen = new Set(map.tiles.keys())
    assert(g.journey.place(s * 5, -3, true))
    assert.equal(g.journey.bearing(0).name, 'Launch pad')
    for (let n = 0; n < 400; n++) g.step(1 / 120, { ...idle, x: n < 136 ? -s : 0, z: n > 150 ? -1 : 0 })
    assert.equal(g.journey.landmark, name)
    assert.equal(g.journey.votives, s < 0 ? 1 : 2)
  })
}
function chapelRun(s) {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(s * 30, 16.85, -6)
  g.journey.seen = new Set(m.tiles.keys())
  return g
}
test('Spillway boosts the upper channel, points around its elbow and drops into Tideworks', () => {
  const g = chapelRun(-1),
    j = g.journey
  assert(j.place(-17, 5, true))
  assert(Math.sin(j.bearing(0).angle) < -0.95)
  let turn = false,
    boost = false
  for (let n = 0; n < 960; n++) {
    if (g.p.x < -100.9) turn = true
    g.step(1 / 120, { ...idle, x: turn ? 0 : -1, z: turn ? 1 : 0 })
    if (n === 300) {
      assert.equal(j.landmark, 'Spillway')
      boost = g.p.x < -75
    }
    if (turn && g.p.z > 5 && g.p.z < 12) assert(Math.cos(j.bearing(0).angle) < -0.95)
  }
  assert(boost)
  assert(!j.pin)
  assert(g.p.z > 48 && g.p.y < 14)
  assert.equal(j.area, 2)
})
test('Rigging marker follows the launch edge and a running jump lands on the galley crest', () => {
  const g = chapelRun(1),
    j = g.journey
  assert(j.place(28, 0, true))
  assert.equal(j.bearing(0).name, 'Jump to ship')
  for (let n = 0; n < 1450; n++) {
    const x = g.p.x < 167 ? 1 : 0,
      z = g.p.x > 162 && g.p.z < -3.4 ? 1 : 0
    g.step(1 / 120, { ...idle, x, z, jump: g.p.x > 149 && g.p.x < 151 })
    if (n === 900) assert.equal(j.landmark, 'Rigging')
  }
  assert(g.ground)
  assert.equal(g.p.y, 9.25)
  assert(j.fired)
  assert.equal(j.mask, 0)
})
for (const hz of [60, 120])
  test('broadside opens a steerable return to Rigging at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map),
      j = g.journey
    const tick = (x = 0, jump = false) => g.step(1 / hz, { ...idle, x, jump })
    g.p.set(163.5, 9.25, -6)
    tick()
    assert(j.place(24, -1, true))
    assert.equal(j.bearing(0).name, 'Fire broadside')
    tick(-1, true)
    assert.notEqual(j.boarding?.up, 23.8)
    g.p.set(168, 9.25, -3)
    for (let i = 0; i < hz; i++) tick()
    assert(j.fired)
    assert.equal(j.bearing(0).name, 'Jump west')
    for (const x of [161.6, 163.5, 165.5]) {
      g.p.set(x, 9.25, -6)
      tick()
      assert(j.place(24, -1, true))
      tick(-1, true)
      assert.equal(j.bearing(0).name, 'Land on Rigging')
      for (let i = 0; i < 2 * hz && !g.ground; i++) tick(-1)
      assert(g.ground && Math.abs(g.p.y - 16.85) < 0.01, JSON.stringify(g.p))
      assert(g.p.x < 151)
    }
  })
test('a saved broadside powers a stationary jump west, leaving a jump east unchanged', () => {
  const m = blueprint()
  m.monsters = []
  for (const side of [-1, 1]) {
    const g = game(9, m)
    g.journey.restore({ ...g.journey.snapshot(), fired: true })
    g.p.set(163.5, 9.25, -6)
    g.step(1 / 120, idle)
    assert.equal(g.journey.landmark, 'Sun Galley')
    g.step(1 / 120, { ...idle, yaw: (-side * Math.PI) / 2, jump: true })
    for (let i = 0; i < 220 && !g.ground; i++) g.step(1 / 120, idle)
    assert(g.ground)
    assert.equal(g.journey.landmark, side < 0 ? 'Rigging' : 'Sun Galley')
  }
})
test('bridge shields stop incoming fire while leaving both lower arcades open', () => {
  const m = blueprint()
  for (const b of m.blocks.filter((b) => b.screen)) {
    const d = new Vector3(6, 0, 0)
    assert(rayBox(new Vector3(b.x - 3, 16.8, b.z), d, b) < 1)
    assert(rayBox(new Vector3(b.x - 3, 8.65, b.z), d, b) > 1)
  }
  for (const s of [-1, 1]) {
    const g = chapelRun(s)
    g.p.set(42 * s, 8.65, -6)
    for (let n = 0; n < 605; n++) g.step(1 / 120, { ...idle, x: s })
    assert(Math.abs(g.p.x) > 100)
    assert(g.p.y < 3)
  }
})
for (const y of [1.65, 16.85])
  test('Sunwalk pillar keeps a sideways dodge on the same floor at ' + y, () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(30, y, 78)
    for (let i = 0; i < 130; i++) {
      g.step(1 / 120, { ...idle, x: 1 })
      assert(Math.abs(g.p.y - y) < 0.001)
      assert.equal(g.p.z, 78)
    }
    assert(Math.abs(g.p.x - 34.445) < 0.001)
  })
for (let i = 0; i < 4; i++)
  for (const upper of [false, true])
    test('Shrike ' + i + ' hunts on the ' + (upper ? 'upper' : 'lower') + ' approach', () => {
      const map = blueprint(),
        nest = map.monsters.filter((a) => a[8])[i]
      map.monsters = [nest]
      const events = []
      const g = game(
        9,
        map,
        (id) => events.push(id),
        () => 0.5,
      )
      const x = nest[0] * 6 + [12, -12, 12, 0][i],
        z = nest[1] * 6 + (i === 3 ? 12 : 0)
      g.p.set(x, 1.65 + (upper ? (i === 2 ? 14.5 : 15.2) : elevation(map.terrain, x, z)), z)
      for (let n = 0; n < 720 && !events.includes('hurt'); n++) {
        g.step(1 / 120, idle)
        const m = g.enemies[0].m
        for (const b of map.spans)
          assert(
            Math.abs(m.x - b.x) >= b.w || Math.abs(m.z - b.z) >= b.d || m.y < b.bottom || m.y > b.h,
            'passed through a deck',
          )
      }
      assert.deepEqual(
        events.filter((a) => ['shriek', 'plunge', 'hurt'].includes(a)),
        ['shriek', 'plunge', 'hurt'],
      )
      assert.equal(g.damageTaken, 19)
      for (let n = 0; n < 36; n++) g.step(1 / 120, idle)
      const bird = g.enemies[0]
      assert(bird.dazed > 0)
      assert(bird.m.distanceTo(g.p) > 4)
    })
test('Shrike commits before the dodge, misses and is stunned by the floor', () => {
  const map = blueprint(),
    events = []
  map.monsters = [map.monsters[247]]
  assert(map.monsters[0][8])
  const g = game(
    9,
    map,
    (id) => events.push(id),
    () => 0.5,
  )
  g.p.set(30, 1.65, 12)
  let point
  for (let n = 0; n < 600 && !events.includes('crash'); n++) {
    const bird = g.enemies[0]
    if (bird?.swoop) {
      point ??= bird.swoop.target.clone()
      assert(bird.swoop.target.equals(point))
    }
    g.step(1 / 120, { ...idle, x: bird?.tell > 0.41 ? 1 : 0 })
  }
  assert(events.includes('crash'))
  assert(g.enemies[0].dazed > 1.5)
  assert.equal(g.damageTaken, 0)
})
for (const [i, name] of ['Wisp', 'Oracle', 'Stormbell', 'Keeper'].entries())
  test(name + ' rounds the edge of the Sunwalk and follows a drop back down', () => {
    const map = blueprint()
    map.monsters = [[5, 11, i % 2 ? 4 : 1, 0, null, null, i === 3, i === 2]]
    const g = game(
      9,
      map,
      () => {},
      () => 0.5,
    )
    g.p.set(30, 16.85, 78)
    let outside = false
    for (let n = 0; n < 1200; n++) {
      if (n === 600) {
        assert(g.enemies[0].m.y > 15.2)
        assert(outside)
        g.p.y = 1.65
      }
      g.step(1 / 120, idle)
      const m = g.enemies[0].m
      if (Math.abs(m.x - 30) > 5) outside = true
      if (Math.abs(m.x - 30) < 5 && m.z >= 44 && m.z <= 126) assert(m.y < 14.2 || m.y > 15.2)
    }
    assert(g.enemies[0].m.y < 10)
  })
for (const hz of [30, 60, 120])
  for (const dir of [-1, 1])
    test('Whalebone Lock respects both keys and supports the full stair ' + dir + ' at ' + hz, () => {
      const w = blueprint()
      w.monsters = []
      for (const mask of [3, 12, 15]) for (const x of [-326, -318, -310]) {
        const g = game(9, w)
        const z = dir < 0 ? -234 : -276
        g.journey.restore({ ...g.journey.snapshot(), mask, pos: [x, elevation(w.terrain,x,z)+1.65,z] })
        let lock = false
        for (let i=0; i<hz*3.65; i++) {
          g.step(1/hz,{...idle,z:dir})
          assert(g.ground)
          assert(Math.abs(g.p.x-x)<.01)
          if (g.journey.landmark === 'Whalebone Lock') lock=true
        }
        assert(lock)
        if (mask === 15) assert((g.p.z-z)*dir>42)
        else assert(Math.abs(g.p.z+258+1.1*dir)<.01)
      }
    })
test('the reef is optional after Tide and the far side still needs Ember', () => {
  for (const mask of [0, 1, 3, 12, 15]) {
    const map = blueprint(),
      g = game(9, map),
      j = g.journey
    j.restore({ ...j.snapshot(), mask })
    j.seen = new Set(map.tiles.keys())
    for (const x of [-58, -48]) assert.equal(j.canPin(x, -26, false), !!(mask & 2))
    assert.equal(j.canPin(-39, -23, false), mask === 15)
  }
})
test('running both reef terraces grants a permanent dash upgrade across saves in either order', () => {
  for (const order of [
    [-348, -288],
    [-288, -348],
  ]) {
    let mask = 0,
      snapshot
    for (const x of order) {
      const map = blueprint()
      map.monsters = []
      const g = game(9, map),
        j = g.journey
      j.restore(snapshot || { ...j.snapshot(), mask: 3 })
      assert.equal(j.pearl, mask)
      let saves = 0
      j.save = () => {
        snapshot = j.snapshot()
        saves++
      }
      g.p.set(x, 1.65, -114)
      for (let i = 0; i < 425; i++) g.step(1 / 120, { ...idle, z: -1 })
      mask |= x === -348 ? 1 : 2
      assert.equal(saves, 1)
      assert.equal(j.pearl, mask)
      assert.equal(snapshot.pearl, mask)
      assert.equal(snapshot.pos[1], 11.65)
    }
    const copy = game(9, blueprint())
    copy.journey.restore(snapshot)
    assert.equal(copy.journey.pearl, 3)
  }
})
import { returnContact, returnVolley } from './skyglass.js'
test('Mirror volleys spend only enough bolts to defeat each exposed defender', () => {
  for (const [hp, guard, stun, count] of [
    [48, false, 0, 1],
    [72, false, 0, 2],
    [72, false, 1, 1],
    [48, true, 0, 4],
  ]) {
    const target = { hp, guard, stun, m: new Vector3(0, 0, -12), size: 0.8 }
    const blocked = { hp: 1, m: new Vector3(-2, 0, -15), size: 1 }
    const flank = { hp: 48, m: new Vector3(7, 0, -19), size: 1 }
    const aim = returnVolley(),
      shots = []
    function bolt() {
      const b = { m: new Vector3(), dir: new Vector3(0, 0, 12), life: 2 }
      aim(b, shots, [target, blocked, flank], (_, to) => to !== blocked.m)
      b.returned = true
      shots.push(b)
      return b.dir
    }
    for (let i = 0; i < count; i++) assert.equal(bolt().x, 0)
    assert(bolt().x > 0)
    // Both covered by lethal shots. Still take the closest clear line.
    assert.equal(bolt().x, 0)
    shots.length = 0
    assert.equal(bolt().x, 0)
  }
})
test('A missed, passing or expired return frees the original target', () => {
  for (const [x, z, life] of [
    [2, -1, 1],
    [0, -14, 1],
    [0, -2, 0.1],
  ]) {
    const aim = returnVolley()
    const enemies = [0, 7].map((x) => ({ hp: 48, size: 0.75, m: new Vector3(x, 0, -12) }))
    const a = { m: new Vector3(), dir: new Vector3(), life },
      b = { m: new Vector3(), dir: new Vector3() }
    aim(a, [], enemies, () => true)
    a.returned = true
    a.m.set(x, 0, z)
    aim(b, [a], enemies, () => true)
    assert.deepEqual(b.dir.toArray(), [0, 0, -44])
  }
})
test('Reflected projectile checks the nearest entry and cannot cross solid cover', () => {
  const make = (x, z = 0) => ({ hp: 1, size: 0.64, m: new Vector3(x, 0, z) })
  const a = make(3),
    b = make(6)
  const hit = (list, limit = 1, clear = () => true) =>
    returnContact(list, new Vector3(), new Vector3(8, 0, 0), limit, clear)
  assert.equal(hit([b, a]).e, a)
  assert.equal(hit([a, b]).point.x, 2)
  assert(!hit([b, a], 0.24))
  assert(!hit([a], 0.32, (_, p) => p.x < 2.56))
  assert(!hit([make(-2), make(9.2)]))
  assert.equal(hit([make(-0.3)]).point.x, 0)
  assert(!hit([{ ...a, hp: 0 }]))
})
for (const hz of [30, 60, 120])
  test('Reflected bolt clips the edge of a target between endpoints at ' + hz + 'Hz', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    const e = {
      m: new Vector3((0.5 * 44) / hz, 1.65, 162 + 0.99),
      size: 0.64,
      hp: 48,
      type: 0,
      age: 1,
      patrol: 0,
      flash: 0,
      strike: 0,
      timer: 1,
      dazed: 1,
    }
    g.enemies.push(e)
    const b = { m: g.p.clone(), dir: new Vector3(44, 0, 0), returned: true, life: 2, type: 2, power: 16 }
    g.shots.push(b)
    g.step(1 / hz, idle)
    assert.equal(g.kills, 1)
    assert.equal(g.shots.length, 0)
    assert.equal(g.rings.length, 0)
    assert(Math.abs(b.m.distanceTo(e.m) - 1) < 1e-6)
  })
test('Skyglass shows every return while spacing out directional chimes', () => {
  const m = blueprint(),
    events = []
  m.monsters = []
  const g = game(9, m, (id, p, n, b, audible) => {
    if (id === 'reflect') events.push({ b, audible })
  })
  g.journey.reflectUntil = 6
  function volley() {
    for (let i = -1; i <= 1; i++)
      g.shots.push({ m: new Vector3(i, 1, 159), dir: new Vector3(0, 0, 13), life: 2, power: 8, type: 1 })
    g.step(1 / 120, idle)
  }
  volley()
  volley()
  assert.equal(events.length, 6)
  assert.equal(events.filter((a) => a.audible).length, 1)
  for (let i = 0; i < 20; i++) g.step(1 / 120, idle)
  volley()
  assert.equal(events.length, 9)
  assert.equal(events.filter((a) => a.audible).length, 2)
  assert(events.every((a) => a.b.returned))
})
function pearlTrial(pearl, dash = true) {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.journey.pearl = pearl
  g.enemies.push({
    m: new Vector3(0, 1.65, 149),
    size: 0.8,
    hp: 48,
    type: 0,
    age: 0,
    patrol: 0,
    flash: 0,
    strike: 0,
    timer: 1,
  })
  g.shots.push({
    m: new Vector3(0, 1.65, 159),
    dir: new Vector3(0, 0, 12),
    life: 2,
    type: 2,
    radius: 3,
    power: 16,
  })
  g.step(1 / 120, { ...idle, dash })
  return g
}
test('Pearl Dash turns venom into a friendly shot and credits the kill exactly once', () => {
  for (const level of [0, 1, 2]) assert(!pearlTrial(level).shots[0].returned)
  assert(!pearlTrial(3, false).shots[0].returned)
  const g = pearlTrial(3)
  assert(g.shots[0].returned)
  assert(g.shots[0].dir.z < 0)
  for (let i = 0; i < 45; i++) g.step(1 / 120, idle)
  assert.equal(g.kills, 1)
  assert.equal(g.damageTaken, 0)
  assert.equal(g.rings.length, 0)
  assert.equal(g.shots.length, 0)
  assert.deepEqual(g.byWeapon, [0, 0, 0, 0])
})
test('a shot behind a solid pier stays hostile during a nearby dash', () => {
  const map = blueprint()
  map.monsters = []
  map.blocks.push({ x: 1.55, z: 162, w: 0.35, d: 3, h: 10, pier: true })
  const g = game(9, map)
  g.journey.pearl = 3
  g.shots.push({ m: new Vector3(2.4, 1.65, 162), dir: new Vector3(0, 0, 13), life: 3, type: 1, power: 6 })
  g.step(1 / 120, { ...idle, dash: true })
  assert(!g.shots[0].returned)
})
for (const direction of [1, -1])
  test('Pearl crossing keeps both terraces connected above and below ' + direction, () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map),
      j = g.journey
    j.restore({ ...j.snapshot(), mask: 3 })
    const x = -318 - 30 * direction
    g.p.set(x, 11.65, -156)
    j.seen = new Set(map.tiles.keys())
    assert(j.place(-53, -31, true))
    assert.equal(j.bearing(0).name, 'Climb terrace')
    const move = (dx, dz, done) => {
      let jump = false
      for (let i = 0; i < 800 && !done(); i++) {
        const jumpTap = !jump && (dz === -1 ? g.p.z <= -175 : dz === 1 && g.p.z >= -184)
        jump ||= jumpTap
        g.step(1 / 120, { ...idle, x: dx, z: dz, jumpTap })
        assert(g.p.y >= 11.64, 'dropped at ' + g.p.toArray())
      }
      assert(done(), 'blocked at ' + g.p.toArray())
      for (let i = 0; i < 45; i++) g.step(1 / 120, idle)
    }
    move(0, -1, () => g.p.z <= -185.45)
    move(direction, 0, () => (g.p.x + 318) * direction >= 29.4)
    assert(!j.pin)
    move(0, 1, () => g.p.z >= -157)
    assert.equal(j.pearl, 3)
    g.p.set(x, elevation(map.terrain, x, -193) + 1.65, -193)
    for (let i = 0; i < 185; i++) g.step(1 / 120, { ...idle, z: 1 })
    assert(g.p.z > -178, 'lower route blocked')
  })
for (const dir of [-1,1]) for (const hz of [30,60,120])
  test('Siren Run connects both pearls under fire '+dir+' at '+hz+' Hz',()=>{
    const g=game(9,blueprint(),()=>{},()=>0.5),j=g.journey
    j.restore({...j.snapshot(),mask:3})
    g.p.set(-318-dir*30,11.65,-156)
    let phase=0
    const notes=new Set()
    for(let i=0;i<hz*11 && j.pearl!==3 && g.hp>0;i++){
      const {x,z}=g.p
      let jumpTap=false
      if(phase===0 && z<=-175.25){ phase=1; jumpTap=true }
      if(phase===1 && z<=-185.55) phase=2
      if(phase===2 && (x+318)*dir>=29.51) phase=3
      if(phase===3 && z>=-184.15){ phase=4; jumpTap=true }
      g.step(1/hz,{...idle,x:phase===2?dir:0,z:phase<2?-1:phase===2?0:1,jumpTap})
      notes.add(j.chord)
      assert(g.p.y>=11.64)
    }
    assert.deepEqual([...notes],[0,dir,2*dir,3*dir])
    assert(j.refrain && g.overdrive>18 && g.hp>0 && g.enemies.length>=20)
    assert.equal(j.pearl,3)
  })
import {holdBridge} from './reef-study.mjs'
for(const hz of [30,60,120]){
  for(const counter of [false,true]) test('East pearl ambush at '+hz+' Hz counter '+counter,()=>{
    const w=blueprint(),events=[]
    const g=game(9,w,id=>events.push(id),()=>.5)
    g.journey.restore({...g.journey.snapshot(),mask:3,pos:[-288,11.65,-156]})
    g.journey.dead=new Set(w.monsters.map((_,i)=>i).filter(i=>![763,765].includes(i)))
    g.weapon=1
    for(let i=0;i<6.5*hz;i++)g.step(1/hz,holdBridge(g,counter))
    const e=g.enemies.find(e=>e.patrol===763)
    assert.equal(events.filter(id=>id==='bound').length,2)
    if(counter){
      assert.equal(g.damageTaken,0)
      assert(events.includes('breakVault')&&events.includes('dropClaws'))
      assert(e.hp>0 && !e.deck && e.m.z>-183 && e.m.z<-176.4)
      assert(Math.abs(e.m.y-e.size*1.39-elevation(w.terrain,e.m.x,e.m.z))<.01)
    }else{
      assert(g.damageTaken>=14)
      assert(e.deck?.choir)
    }
  })
  for(const id of [763,765,767,769]) test('Reef patrol '+id+' follows all the way to the west pearl at '+hz,()=>{
    const w=blueprint(), g=game(9,w,()=>{},()=>.5),j=g.journey
    j.restore({...j.snapshot(),mask:3,pos:[-288,11.65,-156]})
    j.dead=new Set(w.monsters.map((_,i)=>i).filter(i=>i!==id))
    let phase=0
    const attacks=[]
    for(let i=0;i<hz*23&&!g.damageTaken;i++){
      const {x,z}=g.p
      let jumpTap=false
      if(phase===0&&z<=-175.25){phase++;jumpTap=true}
      if(phase===1&&z<=-185.55)phase++
      if(phase===2&&x<=-347.51)phase++
      if(phase===3&&z>=-184.15){phase++;jumpTap=true}
      g.step(1/hz,{...idle,x:phase===2?-1:0,z:phase<2?-1:phase===2||z>=-156?0:1,jumpTap})
      const e=g.enemies[0],a=e?.vault
      if(a?.elapsed===0)attacks.push(a.deck.choir?(a.gap?'jump':'climb'):a.deck.bank?'bank':'unexpected')
      if(e)assert(!e.leap)
    }
    assert.deepEqual(attacks,[id<767?'jump':'climb','bank'])
    assert(g.damageTaken>0&&j.pearl===3)
  })
}
import {onWater, surgeArrival} from './surge.js'
function floodedStair(events){
  const w=blueprint(),g=game(9,w,id=>events.push(id),()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-318,1.65,-285]})
  g.journey.dead=new Set(w.monsters.map((_,i)=>i).filter(i=>i!==595))
  return g
}
for(const hz of [30,60,120])for(const tactic of ['wait','jump','dash','stair','shoot']){
  test('Surge Ray at '+hz+' Hz / '+tactic,()=>{
    const events=[],g=floodedStair(events)
    for(let i=0;i<hz*3.32;i++){
      g.step(1/hz,{
        ...idle,x:tactic==='stair'&&g.time>1.8?-1:0,
        yaw:tactic==='stair'?0:-Math.atan2(15,3),pitch:-.023,
        jumpTap:tactic==='jump'&&i===Math.round(hz*2.175),
        dashTap:tactic==='dash'&&i===Math.round(hz*2.36),
        shoot:tactic==='shoot'&&g.time>1&&g.time<1.46,
      })
    }
    assert.equal(g.damageTaken,tactic==='wait'?18:0)
    assert.equal(events.filter(id=>id==='ionize').length,1)
    assert.equal(events.filter(id=>id==='surge').length,tactic==='shoot'?0:1)
    if(tactic==='wait')assert.equal(events.filter(id=>id==='surgeLift').length,1)
    if(tactic==='shoot')assert(events.includes('daze')&&g.enemies[0].hp>0)
  })
}
for(const back of [false,true])for(const hz of [30,60,120])
  test('Finwalk Fang clears the columns at '+hz+' Hz / '+(back?'west':'east'),()=>{
    const w=blueprint(),b=w.spans.find(b=>b.skiff)
    w.monsters=[[back?-51:-56,-50,0,13,null,back?b:null]]
    const g=game(9,w,()=>{},()=>.5),j=g.journey
    j.restore({...j.snapshot(),mask:15,pos:[back?-336:-306,10.65,-300]})
    let flight=false
    for(let i=0;i<6*hz;i++){
      g.step(1/hz,{...idle,yaw:back?-Math.PI/2:Math.PI/2})
      const e=g.enemies[0]
      if(!e)continue
      // The windup crouches .23 m before leaving the lip.
      assert(e.m.y>=9+1.39*e.size-.231)
      if(e.vault?.gap && e.m.y>12 && e.m.x>-326.4 && e.m.x<-320.4)flight=true
    }
    assert(flight&&g.hp<100)
  })
for(const hz of [30,60,120])test('Finwalk combat crossing into Floodgate at '+hz,()=>{
  const w=blueprint(),g=game(9,w,()=>{},()=>.5),j=g.journey
  j.restore({...j.snapshot(),mask:15,pos:[-340,10.65,-300]})
  j.seen=new Set(w.tiles.keys())
  assert(j.place(-49,-50,true))
  assert.equal(j.routes().find(r=>r.name==='Marker').tip,'Jump east')
  let jumped=false
  const climbers=new Set()
  for(let i=0;i<6*hz;i++){
    const jumpTap=!jumped&&g.p.x>=-327.85,north=g.p.x>=-294
    jumped ||=jumpTap
    g.step(1/hz,{x:north?-1:0,z:north?0:-1,yaw:-Math.PI/2,pitch:0,jumpTap})
    for(const e of g.enemies)if(e.vault?.deck?.skiff)climbers.add(e.patrol)
    if(i===4*hz-1){
      assert.equal(j.landmark,'Finwalk')
      assert.equal(g.ammo[3],6)
      assert.equal(g.ammo[1],14)
      assert.equal(g.p.y,10.65)
    }
  }
  assert(climbers.size>=2)
  assert(g.p.z<-325&&g.ground&&g.p.y===1.65)
  assert.equal(g.ammo[3],7)
  assert(g.enemies.length>=30)
})
test('Windup forecast follows a turn toward the protected stair',()=>{
  const g=floodedStair([])
  for(let i=0;i<200;i++)g.step(1/120,idle)
  const e=g.enemies[0]
  assert(e.surge&&!e.surge.released)
  g.vel.set(12,0,0)
  const approach=surgeArrival(e,g)
  assert(approach>0&&approach<.68)
  g.vel.set(-12,0,0)
  assert.equal(surgeArrival(e,g),Infinity)
  g.vel.set(12,0,0)
  assert.equal(surgeArrival(e,g),approach)
})
test('Surge Ray shadows walls and the stair, with a timed rear warning',()=>{
  const g=floodedStair([])
  for(let i=0;i<251;i++)g.step(1/120,idle)
  const e=g.enemies[0]
  assert(e.ray&&e.surge.radius>0)
  assert(onWater(e,-318,-285))
  assert(!onWater(e,-327,-285))
  assert(!onWater(e,-304,-310))
  const eta=surgeArrival(e,g)
  assert(eta>.3&&eta<.42)
  const alerts=yaw=>incomingThreats(g,runnerView(yaw,0,85,1.7)).filter(a=>a.kind==='surge')
  assert.equal(alerts(-Math.PI/2).length,0)
  assert.equal(alerts(Math.PI/2)[0].eta,eta)
  g.vel.set(-12,0,0)
  assert.equal(surgeArrival(e,g),Infinity)
  g.vel.set(0,0,0)
  for(let i=0;i<Math.ceil(eta*120);i++)g.step(1/120,idle)
  assert.equal(g.damageTaken,18)
  assert.equal(alerts(Math.PI/2).length,0)
})
function sirenTrial(x = -348, y = 11.65) {
  const map = blueprint()
  map.monsters = []
  const notes = []
  const g = game(9, map, (event, p, n) => {
    if (event === 'siren') notes.push(n)
    if (event === 'discord') notes.push(-1)
  })
  const j = g.journey
  j.restore({ ...j.snapshot(), mask: 3 })
  j.seen = new Set(map.tiles.keys())
  g.p.set(x, y, -186)
  const move = (dx, count) => {
    for (let i = 0; i < count; i++) g.step(1 / 120, { ...idle, x: dx })
  }
  return { g, j, notes, move }
}
for (const dir of [-1, 1]) {
  for(const z of [-188.35,-183.65]) test('Siren bridge edge stays open '+dir+' at '+z,()=>{
    const {g,j,move,notes}=sirenTrial(-318-30*dir)
    g.p.z=z
    move(dir,600)
    assert.deepEqual(notes,[1,2,3])
    assert(j.refrain && (g.p.x+318)*dir>28 && g.p.y>11.64)
  })
  test('Siren gates play the chord once, then persist across save ' + dir, () => {
    const { g, j, notes, move } = sirenTrial(-318 - 30 * dir)
    move(dir, 600)
    assert.deepEqual(notes, [1, 2, 3])
    assert(j.refrain && g.overdrive > 21)
    const data = j.snapshot()
    const copy = sirenTrial()
    copy.j.restore(data)
    assert(copy.j.refrain)
    copy.g.p.set(-318 + 30 * dir, 11.65, -186)
    copy.move(-dir, 600)
    assert.deepEqual(copy.notes, [])
    assert(copy.g.overdrive < 17)
  })
  test('Terrace guidance follows the high crossing, then recovers on a fall ' + dir, () => {
    const { g, j } = sirenTrial(-318 - 30 * dir)
    g.p.z = -156
    j.guidance = dir === 1 ? 'East pearl' : 'West pearl'
    let bearing = j.bearing(0)
    assert.equal(bearing.name, 'North bridge')
    assert.equal(bearing.distance, 120)
    assert.equal(bearing.angle, 0)
    g.p.z = -174
    assert.equal(j.bearing(0).name, 'Jump north')
    g.p.z = -186
    bearing = j.bearing(0)
    assert.equal(bearing.name, 'Cross bridge')
    assert.equal(bearing.angle, (dir * Math.PI) / 2)
    g.p.x += dir * 60
    assert.equal(j.bearing(0).name, 'Jump south')
    g.p.y = 7.1
    assert.equal(j.bearing(0).name, j.guidance)
  })
}
test('the run expires, then permits an immediate retry from the far end', () => {
  const { j, notes, move } = sirenTrial()
  move(1, 140)
  move(0, 540)
  move(1, 460)
  assert.deepEqual(notes, [1, -1])
  assert(!j.refrain)
  move(-1, 600)
  assert.deepEqual(notes, [1, -1, 1, 2, 3])
})
test('the floor below, falling and entering midway cannot grant the chord', () => {
  const lower = sirenTrial(-348, 7.08)
  lower.move(1, 600)
  assert.deepEqual(lower.notes, [])
  const mid = sirenTrial(-332)
  mid.move(1, 410)
  assert.deepEqual(mid.notes, [])
  const { g, notes, move, j } = sirenTrial()
  move(1, 160)
  g.p.set(-331, 1.65, -186)
  move(1, 340)
  assert.deepEqual(notes, [1, -1])
  assert(!j.refrain)
})
test('route history rewinds on death and records the next successful branch', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map),
    j = g.journey
  const advance = (n) => {
    for (let i = 0; i < n; i++) g.step(1 / 120, idle)
  }
  advance(50)
  const data = j.snapshot()
  assert.deepEqual(data.trail[0], [0, 0, 324, 0, 0, 0])
  j.refrain = true
  advance(120)
  assert(j.trail.save().at(-1)[5] & (1 << 17))
  j.restore(JSON.parse(JSON.stringify(data)))
  assert.deepEqual(j.trail.save(), data.trail)
  j.wings = true
  advance(60)
  const end = j.trail.save().at(-1)
  assert.equal(end[5], 1 << 11)
  assert.equal(end[0], 92)
  assert.equal(data.trail.at(-1)[5], 0)
})
test('old and malformed trail data allow a fresh recording from checkpoint', () => {
  const map = blueprint()
  const g = game(9, map),
    j = g.journey
  g.time = 7.25
  const data = j.snapshot()
  for (const trail of [
    undefined,
    [[0]],
    [[1, 0, 0, 0, 0, 0], null],
    [[726, 0, 0, 0, 0, 0]],
    [[1, 1000, 0, 0, 0, 0]],
  ]) {
    j.restore({ ...data, trail })
    assert.deepEqual(j.trail.save(), [[725, 0, 324, 0, 0, 0]])
  }
})
test('long play sessions retain exact milestones in a bounded checkpoint', () => {
  const g = game(9, blueprint()),
    j = g.journey
  for (let i = 1; i <= 20000; i++) {
    g.time = i * 0.25
    if (i === 41) j.refrain = true
    j.trail.sample()
  }
  const frames = j.trail.save()
  assert(frames.length <= 8192)
  assert.equal(frames.find((a) => a[5])[0], 1025)
  assert.equal(frames.at(-1)[0], 500000)
})
import { lob, arcPoint } from './barrage.js'
for (const hz of [30, 60, 120])
  for (const response of ['run', 'brake', 'turn', 'jump', 'dash'])
    test('Shipwreck mortar intercept at ' + hz + ' Hz, ' + response, () => {
      let end,
        exploded = false
      const g = game(
        9,
        blueprint(),
        (event, m) => {
          if (event === 'detonate') {
            exploded = true
            assert(m.equals(end))
          }
        },
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 15, pos: [-270, 1.65, -345] })
      for (let i = 0; i < 5 * hz && !exploded; i++) {
        const shell = g.shells[0]
        if (shell && !end) {
          end = shell.end.clone()
          assert(end.x - g.p.x > 12)
          assert.equal(end.z, -345)
        }
        const eta = shell ? shell.duration - shell.age : Infinity
        const cut = response === 'turn' && eta < 0.6
        g.step(1 / hz, {
          ...idle,
          x: cut || (response === 'brake' && eta < 0.68) ? 0 : 1,
          z: cut ? 1 : 0,
          jumpTap: i === Math.round(hz * 1.48) || (response === 'jump' && eta < 0.36),
          dashTap: response === 'dash' && eta < 0.11,
        })
      }
      assert(exploded)
      assert.equal(g.damageTaken, response === 'run' ? 22 : 0)
    })
test('Nautilus caps dash lead, respects blind corners and does not mutate input', () => {
  const e = { m: new Vector3(0, 1.7, 0) }
  const g = { p: new Vector3(0, 1.65, 20), vel: new Vector3(32, 18, 0) }
  const open = lob(
    e,
    g,
    [],
    () => 0,
    () => true,
  )
  assert(open.end.x > 12 && open.end.x <= 12.8 * 1.55)
  const covered = lob(
    e,
    g,
    [],
    () => 0,
    (a, b) => b.x < 5,
  )
  assert.deepEqual(covered.end.toArray(), [0, 0.17, 20])
  assert.deepEqual(g.p.toArray(), [0, 1.65, 20])
  assert.deepEqual(g.vel.toArray(), [32, 18, 0])
})
function mortarTrial() {
  const m = blueprint()
  m.monsters = m.monsters.filter((a) => a[9])
  assert.equal(m.monsters.length, 9)
  const events = []
  const g = game(
    9,
    m,
    (id) => events.push(id),
    () => 0.5,
  )
  g.journey.restore({ ...g.journey.snapshot(), mask: 3 })
  g.p.set(-228, 1.65, 120)
  const tick = (input = {}) => g.step(1 / 120, { ...idle, ...input })
  const until = (event, max = 550) => {
    for (let i = 0; i < max && !events.includes(event); i++) tick()
    assert(events.includes(event), event)
  }
  until('brace')
  return { g, events, tick, until, e: g.enemies[0] }
}
test('firing twice into the raised cannon interrupts the siege and stuns its owner', () => {
  const { g, e, events, tick } = mortarTrial()
  assert(e.battery)
  g.weapon = 0
  const yaw = Math.atan2(g.p.x - e.m.x, g.p.z - e.m.z)
  for (let i = 0; i < 35; i++) tick({ shoot: true, pitch: 0.115, yaw })
  assert.equal(e.hp, 102)
  assert(e.dazed > 1)
  assert(!e.brace)
  for (let i = 0; i < 130; i++) tick()
  assert(!events.includes('salute'))
  assert.equal(g.shells.length, 0)
})
for (const response of ['stay', 'jump', 'dash', 'strafe']) {
  test('Nautilus locks the impact point and permits ' + response, () => {
    const { g, events, tick, until } = mortarTrial()
    until('salute')
    const s = g.shells[0]
    assert.equal(s.end.x, -228)
    assert.equal(s.end.z, 120)
    for (let i = 0; i < 210 && g.shells.length; i++) {
      const remain = s.duration - s.age
      tick({
        x: response === 'strafe' ? 1 : 0,
        dash: response === 'dash' && remain < 0.08,
        jump: response === 'jump' && remain < 0.4,
      })
    }
    assert.equal(s.end.z, 120)
    assert.equal(s.end.x, -228)
    assert.equal(g.damageTaken, response === 'stay' ? 22 : 0)
    assert.equal(events.filter((a) => a === 'detonate').length, 1)
    assert.equal(events.filter((a) => a === 'incoming').length, 1)
  })
}
test('a live mortar kills another patrol after its owner dies, crediting the shell once', () => {
  const { g, tick, until, e } = mortarTrial()
  until('salute')
  const victim = { ...e, type: 0, battery: false, patrol: 0, hp: 48, dazed: 3, m: g.p.clone() }
  g.enemies.push(victim)
  e.hp = 0
  for (let i = 0; i < 190; i++) tick({ x: 1 })
  assert.equal(g.kills, 1)
  assert.equal(g.damageTaken, 0)
  assert.equal(g.journey.shellKills, 1)
  assert.equal(g.journey.snapshot().shellKills, 1)
  assert.deepEqual(g.byWeapon, [0, 0, 0, 0])
})
test('ballistic planning respects decks, low ceilings and solid cover', () => {
  const e = { m: new Vector3(0, 1.7, 0) }
  const g = { p: new Vector3(0, 11.65, 20) }
  const spans = [{ x: 0, z: 20, h: 10, bottom: 9, w: 5, d: 4 }]
  const clear = (a, b) => spans.every((s) => rayBox(a, b.clone().sub(a), s) > 1)
  const s = lob(e, g, spans, () => 0, clear)
  assert(s.deck)
  assert.equal(s.end.y, 10.17)
  assert(arcPoint(s, 0.5, new Vector3()).y > 11)
  g.p.y = 1.65
  const low = lob(
    e,
    g,
    spans,
    () => 0,
    (a, b) => clear(a, b) && b.y < 7,
  )
  assert(!low.deck)
  assert(low.lift < 5)
  assert(
    !lob(
      e,
      g,
      spans,
      () => 0,
      (a, b) => b.z < 8,
    ),
  )
})
for (const side of [-1, 1]) {
  test('Beacon flank blocks a single seal ' + side, () => {
    const g = game(9, blueprint())
    g.journey.restore({ ...g.journey.snapshot(), mask: side < 0 ? 31 : 47 })
    g.p.set(side * 120, 1.65, -336)
    for (let i = 0; i < 180; i++) g.step(1 / 120, { ...idle, x: -side })
    assert(Math.abs(g.p.x) > 114)
  })
  for (const hz of [30, 60, 120])
    test('Beacon ring sends a dash to a live mirror ' + side + ' at ' + hz, () => {
      const g = game(9, blueprint())
      g.journey.restore({ ...g.journey.snapshot(), mask: 63 })
      g.p.set(side * 120, 1.65, -336)
      g.journey.flight = side > 0
      let flew = false
      for (let i = 0; i < hz * 3.5; i++) {
        g.step(1 / hz, { ...idle, x: -side, dashTap: g.journey.ringReady === side })
        if (g.journey.slingRide) flew = true
      }
      assert(flew, JSON.stringify(g.p))
      assert.equal(g.journey.bolt.prior, 1600)
      assert.equal(g.journey.ringReady, 0)
      assert.equal(g.journey.snapshot().flight, side > 0)
      assert.equal(g.journey.mirrors, side < 0 ? 1 : 2, JSON.stringify(g.p))
      assert.equal(g.enemies.find((a) => a.warden).hp, 1280)
    })
}
function hoistTest(weapon) {
  const world = blueprint()
  world.monsters = [[40.5, 21, 3, 7]]
  const events = []
  const g = game(
    9,
    world,
    (name) => events.push(name),
    () => 0.5,
  )
  g.p.set(259, 1.65, 128)
  g.weapon = weapon
  const b = g.vats[4]
  const fire = {
    ...idle,
    yaw: Math.atan2(16, 2),
    pitch: Math.atan2(b.y - g.p.y, Math.hypot(16, 2)),
    tap: true,
  }
  g.step(1 / 120, fire)
  return { g, b, events, fire }
}
for (const weapon of [0, 1, 2, 3])
  test('crucible drops hot metal after a delay for weapon ' + weapon, () => {
    const { g, b, events } = hoistTest(weapon)
    for (let i = 0; i < 64; i++) g.step(1 / 120, idle)
    assert(b.draining)
    assert.equal(g.kills, 0)
    for (let i = 0; i < 110; i++) g.step(1 / 120, idle)
    assert.equal(events.filter((x) => x === 'unseal').length, 1)
    assert.equal(events.filter((x) => x === 'slag').length, 1)
    assert.equal(g.kills, 1)
    assert(g.journey.dead.has(0))
    assert.equal(
      g.byWeapon.reduce((a, b) => a + b, 0),
      0,
    )
  })
for (const dodge of [false, true])
  test('crucible warning allows a timed dash ' + dodge, () => {
    const { g, b, fire, events } = hoistTest(0)
    g.p.set(243, 7.65, 126)
    for (let i = 0; i < 95; i++) g.step(1 / 120, { ...idle, dashTap: dodge && i === 69 })
    assert.equal(g.damageTaken, dodge ? 0 : 22)
    g.p.set(259, 1.65, 128)
    g.step(1 / 120, fire)
    assert.equal(events.filter((a) => a === 'unseal').length, 1)
    for (let i = 0; i < 1450; i++) g.step(1 / 120, idle)
    g.step(1 / 120, fire)
    assert(b.draining)
  })
for (const hz of [30, 60, 120])
  test('Crownworks west launch, wheel carry, north jump and reward at ' + hz + ' Hz', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map),
      j = g.journey
    g.p.set(174, 1.65, 162)
    j.seen = new Set(map.tiles.keys())
    assert(j.place(38, 22, true))
    const guide = () => j.routes().find((a) => a.name === 'Marker')
    assert.equal(guide().access.x, 29)
    let phase = 0,
      ride = false
    for (let i = 0; i < hz * 8 && !j.crowned; i++) {
      const p = g.p
      if (phase === 0 && p.x > 215) phase++
      if (phase === 1 && p.z < 155) {
        assert.equal(guide().tip, 'Jump north')
        ride = true
      }
      if (phase === 1 && p.x > 224) phase++
      const jumpTap = phase === 2 && p.z < 148.5
      if (jumpTap) phase++
      g.step(1 / hz, { ...idle, x: phase === 0 ? 1 : 0, z: phase >= 2 ? -1 : 0, jumpTap })
    }
    assert(ride && j.crowned)
    assert.equal(g.overdrive, 22)
    assert.equal(j.pin, null)
    const copy = game(9, map)
    copy.journey.restore(j.snapshot())
    assert(copy.journey.crowned)
    assert(copy.journey.trail.save().at(-1)[5] & (1 << 20))
  })
test('Crownworks east launch clears the walk and the lower route stays open', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(282, 6.25, 162)
  for (let i = 0; i < 241; i++) g.step(1 / 120, { ...idle, x: -1 })
  assert(g.ground && Math.abs(g.p.y - 12.05) < 0.001)
  g.p.set(228, 1.65, 181)
  g.vel.set(0, 0, 0)
  for (let i = 0; i < 365; i++) g.step(1 / 120, { ...idle, z: -1 })
  assert(Math.abs(g.p.x - 228) < 0.001 && g.p.z < 146 && g.p.y < 2)
})
test('east freight return passes between stacks while the ash vault remains sealed', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  g.p.set(324, 1.65, 96)
  g.journey.seen = new Set(map.tiles.keys())
  for (let i = 0; i < 360; i++) g.step(1 / 120, { ...idle, x: -1 })
  assert(g.p.x < 290)
  assert(!g.journey.place(54, 10, false))
})
import { traceGuide } from './guide.js'
for (const order of [
  [0, 1, 2, 3, 4, 5],
  [2, 3, 0, 1, 5, 4],
])
  test('following all six bearings on foot starting with ' + routeTokens[order[0]][2], () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map),
      j = g.journey
    for (const n of order) {
      j.guidance = routeTokens[n][2]
      const bit = 1 << n
      for (let i = 0; i < 12000 && !(j.mask & bit); i++) {
        const b = j.bearing(0)
        assert(b, 'lost at ' + g.p.toArray())
        g.step(1 / 120, { ...idle, x: Math.sin(b.angle), z: -Math.cos(b.angle) })
        assert(!g.lifts.some((a) => a.ride), 'lift at ' + g.p.toArray())
      }
      assert(j.mask & bit, 'stalled at ' + g.p.toArray())
    }
  })
test('route paint breaks at the Sunwalk jump and disappears when cleared', () => {
  const map = blueprint(),
    g = game(9, map),
    j = g.journey
  j.seen = new Set(map.tiles.keys())
  g.p.set(-30, 16.85, 55)
  j.place(-5, -1, true)
  const points = []
  const draw = (x, y, z, rx, rz, d, start) => points.push({ y, z, start })
  traceGuide(map, g, j.bearing(0), draw)
  assert(points.length > 32)
  assert(points.every((p) => p.y > 15 && (p.z <= 37 || p.z >= 44)))
  assert(points.find((p) => p.z <= 37).start)
  j.erase()
  traceGuide(map, g, j.bearing(0), () => assert.fail('marker still visible'))
})
for (const [x, z] of [
  [-30, 78],
  [30, 78],
  [0, 108],
  [-30, 12],
  [-66, -6],
  [78, -6],
  [-216, 144],
  [-228, 120],
  [-102, 24],
]) {
  test('Fang clears the lip and strikes at ' + x + ', ' + z, () => {
    const m = blueprint()
    m.monsters = [[x / 6, z / 6, 0, m.tiles.get(index(x, z)).area]]
    const events = [],
      g = game(9, m, (id) => events.push(id))
    g.p.set(x, x < -150 ? 16.15 : 16.85, z)
    let launch
    for (let i = 0; i < 720 && !g.damageTaken; i++) {
      g.step(1 / 120, idle)
      const e = g.enemies[0]
      if (!e) continue
      if (e.vault) launch ??= g.time
      for (const b of m.spans) {
        if (Math.abs(e.m.x - b.x) < b.w + 0.56 && Math.abs(e.m.z - b.z) < b.d + 0.56)
          assert(e.m.y < b.bottom - 0.56 || e.m.y > b.h + 0.56, 'passed through deck')
      }
    }
    assert(Math.abs(g.time - launch - 1.18) < 0.01)
    assert.equal(g.damageTaken, 14)
    assert.equal(events.filter((a) => a === 'claws').length, 1)
    assert.equal(events.filter((a) => a === 'rake').length, 1)
  })
}
for (const hz of [30, 60, 120])
  test('Fang commits to the mark when dodged at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = [[-5, 13, 0, 0]]
    const g = game(9, m)
    g.p.set(-30, 16.85, 78)
    let to
    for (let i = 0; i < 6 * hz; i++) {
      const a = g.enemies[0]?.vault
      if (a) to ??= a.to.clone()
      g.step(1 / hz, { ...idle, z: to && g.p.z < 84 ? 1 : 0 })
      if (to && !g.enemies[0].vault) break
    }
    assert(to)
    assert(g.enemies[0].m.distanceTo(to) < 0.001)
    assert.equal(g.damageTaken, 0)
  })
test('Bonebreaker intercepts a vault before the marked strike', () => {
  const map = blueprint()
  map.monsters = [[-5, 13, 0, 0]]
  const events = [],
    g = game(9, map, (id) => events.push(id))
  g.p.set(-30, 16.85, 78)
  g.weapon = 1
  for (let i = 0; i < 600; i++) {
    const e = g.enemies[0]
    if (e?.vault?.progress > 0.68) {
      const d = e.m.clone().sub(g.p).normalize()
      g.step(1 / 120, { ...idle, shoot: true, yaw: Math.atan2(-d.x, -d.z), pitch: Math.asin(d.y) })
    } else g.step(1 / 120, idle)
  }
  assert.equal(g.kills, 1)
  assert(events.includes('claws'))
  assert(!events.includes('rake'))
  assert.equal(g.damageTaken, 0)
})
test('actual Archive patrol rounds the joint beneath Wings gallery and vaults', () => {
  const g = game(
    9,
    blueprint(),
    () => {},
    () => 0.5,
  )
  g.p.set(-216, 16.15, 144)
  for (let i = 0; i < 1800; i++) {
    g.step(1 / 120, idle)
    if (g.enemies.some((e) => e.type === 0 && e.deck?.tailrace)) return
  }
  assert.fail('patrol failed to board the gallery')
})
import { fall, settle } from './fall.js'
import { attackDelay, sealDuration } from './arrival.js'
for (const hz of [30, 60, 120]) {
  test('Each weapon can seal a portal once before the enemy acts at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = [[0, 25, 0, 0]]
    for (let weapon = 0; weapon < 4; weapon++) {
      const deaths = []
      const g = game(
        9,
        m,
        (id, p, n, a) => {
          if (id === 'kill') deaths.push(a)
        },
        () => 0.5,
      )
      g.p.z = 158
      g.weapon = weapon
      for (let i = 0; i < 0.51 * hz; i++) g.step(1 / hz, { ...idle, pitch: -0.068, shoot: i > 0 })
      assert.equal(deaths.length, 1)
      const { e, source } = deaths[0]
      assert(e.revealed && e.age < attackDelay)
      assert.equal(g.kills, 1)
      assert.equal(g.byWeapon[weapon], 1)
      assert(g.journey.dead.has(0))
      assert.equal(g.enemies.length, 0)
      const body = fall(e, source, weapon, 0)
      assert(body.sealed && settle(body, sealDuration / 2, [], () => []))
      assert(body.pos.equals(e.m))
      assert(!settle(body, sealDuration, [], () => []))
    }
  })
  test('Revealing the Fang keeps the attack delay and leaves the dash lane open at ' + hz + ' Hz', () => {
    const m = blueprint()
    m.monsters = [[0, 25, 0, 0]]
    const g = game(
      9,
      m,
      () => {},
      () => 0.5,
    )
    g.p.z = 153
    g.weapon = 0
    g.step(1 / hz, idle)
    const e = g.enemies[0],
      start = e.m.clone()
    for (let i = 1; i < Math.floor(attackDelay * hz); i++) {
      g.step(1 / hz, { ...idle, pitch: -0.18, shoot: i === 1, dashTap: i === 2, z: -1 })
      assert(e.revealed && e.m.equals(start))
    }
    assert(g.p.z < start.z - 4)
    assert.equal(g.hp, 100)
    assert.equal(g.armor, 55)
    assert.equal(e.hp, 23)
    for (let i = 0; i < 8; i++) g.step(1 / hz, idle)
    assert(!e.m.equals(start))
  })
}
const fallingFang = (weapon = 1, pos = new Vector3(0, 1.1, 0)) =>
  fall({ m: pos, size: 0.78, phase: 1, type: 0 }, pos.clone().add(new Vector3(0, 0, 10)), weapon, 0)
test('death impulse follows impact direction and preserves target coordinates', () => {
  const pos = new Vector3(2, 5, 4)
  const body = fallingFang(1, pos)
  assert(body.velocity.z < 0)
  assert(fallingFang(3).velocity.length() > body.velocity.length())
  assert(fallingFang(2).velocity.length() < body.velocity.length())
  settle(body, 0.3, [], () => [])
  assert.deepEqual(pos.toArray(), [2, 5, 4])
  assert(body.pos.z < 4)
  assert(!settle(body, 0.7, [], () => []))
})
test('render cadence does not affect corpse trajectory or spin', () => {
  const run = (hz) => {
    const a = fallingFang()
    for (let i = 1; i <= hz / 2; i++) settle(a, i / hz, [], () => [])
    return a
  }
  assert.deepEqual(run(30), run(120))
  assert.deepEqual(run(60), run(120))
})
test('impact bounce respects closed walls and ignores open doors', () => {
  const b = { x: 0, z: -2, w: 3, d: 0.2, h: 5 }
  const body = fallingFang()
  settle(body, 0.36, [], () => [b])
  assert(body.pos.z > -1.8 && body.velocity.z > 0)
  assert.deepEqual(body.impact.toArray(), [0, 0, -1])
  const through = fallingFang()
  b.open = true
  settle(through, 0.36, [], () => [b])
  assert(through.pos.z < -3)
})
test('falling actors collide with both sides of the actual Sunwalk slab', () => {
  const m = blueprint(),
    g = game(9, m)
  const b = m.spans.find((b) => b.walk && !b.chancel)
  for (const above of [true, false]) {
    const body = fallingFang(1, new Vector3(b.x, above ? b.h + 2 : b.bottom - 1, b.z))
    body.velocity.y = above ? -14 : 14
    settle(body, 0.1, m.terrain, g.journey.local)
    assert(above ? body.pos.y >= b.h + body.radius : body.pos.y <= b.bottom - body.radius)
    assert(above ? body.velocity.y > 0 : body.velocity.y < 0)
  }
})
test('Rain Court dash through live patrols from the Landing', () => {
  const map = blueprint(),
    events = []
  const g = game(
    9,
    map,
    (id) => events.push(id),
    () => 0.5,
  )
  g.p.set(-59, 1.65, 120)
  for (let i = 0; i < 360; i++) g.step(1 / 120, { ...idle, yaw: Math.PI / 2, z: -1, dashTap: g.p.x < -92 })
  assert.equal(g.journey.area, 18)
  assert(g.p.x < -96)
  assert(g.enemies.filter((e) => e.dazed > 2).length >= 2)
  assert.equal(events.filter((id) => id === 'thunder').length, 1)
  assert.equal(events.filter((id) => id === 'pluck').length, 1)
  assert(g.hp > 0)
})
for (const hz of [30, 60, 120])
  test('all seven strings can be played in a single run at ' + hz + ' Hz', () => {
    const map = blueprint(),
      notes = []
    map.monsters = []
    const g = game(9, map, (id, p, n) => {
      if (id === 'pluck') notes.push(n)
    })
    g.p.set(-96, 1.65, 131)
    for (let i = 0; i < 2 * hz; i++) g.step(1 / hz, { ...idle, z: -1 })
    assert.deepEqual(notes, [6, 5, 4, 3, 2, 1, 0])
    assert(!g.journey.rainUntil)
  })
test('storm harp clears only exposed hostile fire and needs nine seconds to recharge', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(-96, 1.65, 120)
  for (const [type, x, z] of [
    [1, -100, 120],
    [-1, -104, 120],
    [2, -117, 120],
    [4, -96, 103.5],
  ]) {
    g.shots.push({ m: new Vector3(x, 9, z), dir: new Vector3(0, 1, 0), power: 1, type, radius: 1, life: 5 })
  }
  const dash = () => g.step(1 / 120, { ...idle, dashTap: true, x: 1 })
  dash()
  assert.deepEqual(
    g.shots.map((b) => b.type),
    [-1, 2, 4],
  )
  const end = g.journey.rainUntil
  for (let i = 0; i < 240; i++) g.step(1 / 120, idle)
  g.p.set(-96, 1.65, 120)
  dash()
  assert.equal(end, g.journey.rainUntil)
  for (let i = 0; i < 870; i++) g.step(1 / 120, idle)
  g.p.set(-96, 1.65, 120)
  dash()
  assert(g.journey.rainUntil > end + 9)
})
for (const [lane, path] of [
  [
    'north',
    [
      [-90, 120],
      [-90, 84],
    ],
  ],
  [
    'south',
    [
      [-102, 120],
      [-102, 138],
      [-120, 138],
      [-120, 156],
      [-150, 156],
    ],
  ],
  ['floor', [[-180, 120]]],
])
  test('Rain Court ' + lane + ' lane reaches the western district on foot', () => {
    const map = blueprint()
    map.monsters = []
    const g = game(9, map)
    g.p.set(-59, 1.65, 120)
    let peak = 0
    for (const [x, z] of path) {
      for (let i = 0; i < 1800; i++) {
        const d = Math.hypot(x - g.p.x, z - g.p.z)
        if (d < 0.6) break
        g.step(1 / 120, { ...idle, x: (x - g.p.x) / d, z: (z - g.p.z) / d })
        peak = Math.max(peak, g.p.y)
      }
      assert(Math.hypot(x - g.p.x, z - g.p.z) < 0.6, 'blocked at ' + g.p.toArray())
    }
    assert.equal(g.journey.area, 2)
    assert.equal(peak, lane === 'floor' ? 1.65 : 7.75)
  })
import { rain } from './atlas.js'
for (const hz of [30, 60, 120])
  for (const side of [-1, 1])
    test('Storm Harp jets reach the ' + (side < 0 ? 'north' : 'south') + ' terrace at ' + hz + ' Hz', () => {
      const map = blueprint()
      map.monsters = []
      for (let i = 0; i < 4; i++) {
        const events = []
        const g = game(9, map, (id) => events.push(id))
        const z = rain.z + side * i * rain.pitch
        assert.equal(elevation(map.terrain, rain.x, z + side * 1.69), 0)
        g.p.set(rain.x, 1.65, z)
        let peak = 0
        for (let n = 0; n < hz * 2; n++) {
          g.step(1 / hz, { ...idle, x: -90 - g.p.x, z: rain.z + side * 18 - g.p.z, jumpTap: n === 0 })
          peak = Math.max(peak, g.p.y)
          if (g.ground) break
        }
        assert(g.ground)
        assert(peak > 12.9 && peak < 13.6)
        assert.equal(g.p.y, 7.75, 'string ' + i + ' landed at ' + g.p.toArray())
        assert.equal(events.filter((a) => a === 'jet').length, 1)
        assert.equal(events.filter((a) => a === 'thunder').length, 0)
      }
    })
test('holding jump does not retrigger a jet and the charge cue plays once', () => {
  const map = blueprint(),
    events = []
  map.monsters = []
  const g = game(9, map, (id) => events.push(id))
  g.p.set(rain.x, 1.65, rain.z)
  for (let n = 0; n < 460; n++) g.step(1 / 120, { ...idle, jump: true })
  assert.equal(events.filter((id) => id === 'jet').length, 1)
  g.step(1 / 120, { ...idle, dashTap: true })
  for (let n = 0; n < 1120; n++) g.step(1 / 120, idle)
  assert.equal(events.filter((id) => id === 'rainReady').length, 1)
})
function sparkRange(wall = false) {
  const world = blueprint()
  world.monsters = []
  if (wall) world.blocks.push({ x: -228, z: 107, w: 4, d: 1, h: 5 })
  const g = game(9, world)
  g.p.set(-228, 1.65, 120)
  g.weapon = 0
  const row = [8, 11, 14, 17, 20].map((d) => ({
    type: 0,
    age: 0,
    strike: 0,
    flash: 0,
    dazed: 20,
    size: 0.78,
    hp: 500,
    m: new Vector3(-228, 1.65, 120 - d),
  }))
  g.enemies.push(...row.slice().reverse())
  return { g, row, tick: (controls = {}) => g.step(1 / 120, { ...idle, ...controls }) }
}
test('Relic feedback follows each weapon effect and remains dark without its relic', () => {
  for (const equipped of [false, true])
    for (let i = 0; i < 4; i++) {
      const { g, row, tick } = sparkRange()
      g.weapon = i
      if (equipped) g.journey.secrets = 960
      if (i === 2) row[0].hp = 1
      tick({ tap: true, shoot: true })
      if (i === 3) tick({ airburst: true })
      assert.deepEqual(
        g.relicPulse.map((t) => t >= 0),
        [0, 1, 2, 3].map((j) => equipped && j === i),
        'slot ' + i,
      )
    }
})
test('Skewer queues during cooldown, spends once and strikes nearest four in depth order', () => {
  const { g, row, tick } = sparkRange()
  tick({ tap: true, yaw: 1 })
  assert.equal(g.sparkCharge, 0)
  for (let i = 0; i < 95; i++) tick({ shoot: true })
  assert.equal(g.sparkCharge, 5)
  tick({ airburst: true })
  for (let i = 0; i < 24; i++) tick({ shoot: true })
  assert.equal(g.sparkCharge, 0)
  assert.deepEqual(
    row.map((e) => e.hp),
    [280, 405, 405, 405, 500],
  )
})
test('Skewer respects solid walls', () => {
  const { g, row, tick } = sparkRange(true)
  g.sparkCharge = 5
  tick({ airburst: true })
  assert.deepEqual(
    row.map((e) => e.hp),
    [405, 405, 500, 500, 500],
  )
})
test('Skewer cancels queued input on switch and keeps the earned shot through a checkpoint', () => {
  const { g, tick } = sparkRange()
  g.cool = 0.08
  g.sparkCharge = 5
  tick({ airburst: true })
  assert(g.sparkQueued)
  g.weapon = 2
  tick()
  assert(!g.sparkQueued)
  const save = g.journey.snapshot()
  g.sparkCharge = 0
  g.journey.restore(save)
  assert.equal(g.sparkCharge, 5)
})
test('Skewer gives priority to airborne rockets', () => {
  const { g, tick } = sparkRange()
  g.weapon = 3
  tick({ tap: true, yaw: 1 })
  g.weapon = 0
  g.sparkCharge = 5
  assert(g.shots.some((s) => s.type === -1))
  tick({ airburst: true })
  assert(!g.shots.some((s) => s.type === -1))
  assert(!g.sparkQueued)
  assert.equal(g.sparkCharge, 5)
})
test('Chain relic earns only one lamp and arcs outside the Skewer line', () => {
  const { g, row, tick } = sparkRange()
  g.journey.secrets = 64
  row[4].m.set(-224, 1.65, 112)
  tick({ tap: true })
  assert.equal(g.sparkCharge, 1)
  assert.equal(row[1].hp, 482)
  g.sparkCharge = 5
  g.cool = 0
  tick({ airburst: true })
  assert.deepEqual(
    row.map((e) => e.hp),
    [380, 387, 405, 405, 482],
  )
})
import { codex, whispers } from './atlas.js'
for (const hz of [60, 120, 144])
  for (const pad of [true, false]) {
    test('Gilded Codex from ' + (pad ? 'launch pad' : 'wheel gallery') + ' at ' + hz + ' Hz', () => {
      const map = blueprint()
      map.monsters = []
      const g = game(9, map),
        j = g.journey
      let save
      j.save = () => (save = j.snapshot())
      if (pad) {
        const b = map.pads.find((a) => a.archive)
        g.p.set(b.x, 1.65 + b.y, b.z)
        for (let i = 0; i < hz * 2; i++) {
          g.step(1 / hz, { ...idle, x: 1 })
          if (g.ground) break
        }
        assert(g.ground && Math.abs(g.p.x + 282) < 2)
      } else g.p.set(-222, 16.15, 144)
      const turns = pad
        ? []
        : [
            [-230, 144],
            [-230, 94],
            [-282, 94],
          ]
      for (const [x, z] of [...turns, [-282, 60], [codex.x, codex.z]]) {
        for (let i = 0; i < hz * 6; i++) {
          const dx = x - g.p.x,
            dz = z - g.p.z,
            r = Math.hypot(dx, dz)
          if (r < 0.5) break
          g.step(1 / hz, { ...idle, x: dx / r, z: dz / r })
          assert(Math.abs(g.p.y - codex.y) < 0.01)
        }
        assert(Math.hypot(x - g.p.x, z - g.p.z) < 0.5)
      }
      assert(j.codex)
      assert.equal(j.mask, 0)
      assert.equal(j.secrets, 0)
      assert.equal(j.landmark, 'Scriptorium')
      const other = game(9, map)
      other.journey.restore(save)
      assert(other.journey.codex)
      assert.equal(other.p.y, 16.15)
      for (const [x, z] of whispers) {
        assert(other.journey.seen.has(index(x * 6, z * 6)))
        assert.equal(other.journey.place(x, z, false), z > 0)
      }
      other.journey.restore({ ...save, mask: 15 })
      for (const [x, z] of whispers) assert(other.journey.place(x, z, false))
    })
  }
test('Scriptorium marker sends a player below the Archive to the west pad', () => {
  const map = blueprint()
  const g = game(9, map)
  g.p.set(-295, 4, 78)
  g.journey.seen = new Set(map.tiles.keys())
  assert(g.journey.place(-44, 10, true))
  assert.equal(g.journey.bearing(0).name, 'Launch pad')
})
test('Archive patrol vaults from the floor and follows two running jumps with the full encounter active', () => {
  const g = game(
    9,
    blueprint(),
    () => {},
    () => 0.5,
  )
  g.p.set(-298, 16.15, 90)
  let move = false
  const path = []
  for (let i = 0; i < 1300; i++) {
    const z = g.p.z
    g.step(1 / 120, {
      yaw: 0,
      pitch: 0,
      x: 0,
      z: move && z < 118.8 ? 1 : 0,
      jump: move && ((z > 93 && z < 98) || (z > 108 && z < 113)),
    })
    const e = g.enemies.find((a) => a.patrol === 31)
    if (e?.deck?.lunar) {
      move = true
      if (path.at(-1) !== e.deck.lunar) path.push(e.deck.lunar)
    }
    if (e?.deck?.lunar === 4) break
  }
  assert.deepEqual(path, [1, 2, 4])
  assert.equal(g.journey.moons, 7)
  assert(g.hp > 0 && g.ground)
})
function upperFang(x, z, X, Z, mask = 0) {
  const w = blueprint()
  const d = w.spans.find((b) => Math.abs(x - b.x) <= b.w && Math.abs(z - b.z) <= b.d)
  w.monsters = [[x / 6, z / 6, 0, 3, null, d]]
  const events = []
  const g = game(
    9,
    w,
    (id) => events.push(id),
    () => 0.5,
  )
  if (mask) g.journey.restore({ ...g.journey.snapshot(), mask })
  g.p.set(x, d.h + 1.65, z)
  g.step(1 / 120, idle)
  g.p.set(X, d.h + 1.65, Z)
  return { g, d, events }
}
for (const [x, z] of [
  [-298, 105],
  [-282, 93],
  [30, 80],
])
  for (const dodge of [false, true]) {
    test('Upper Reaver sweep at ' + [x, z] + ' sidestep ' + dodge, () => {
      const { g, events } = upperFang(x, z, x, z + 2.86)
      const e = g.enemies[0]
      e.reaver = true
      e.timer = 0
      for (let i = 0; i < 140 && !e.cut; i++) g.step(1 / 120, idle)
      assert(e.cut, 'missing windup')
      assert.equal(events.filter((a) => a === 'unsheathe').length, 1)
      assert.equal(g.damageTaken, 0)
      const origin = e.m.clone()
      for (let i = 0; i < 55; i++) {
        g.step(1 / 120, { ...idle, x: dodge ? 1 : 0 })
        assert(origin.equals(e.m))
        assert.equal(g.damageTaken, 0)
      }
      g.step(1 / 120, idle)
      assert.equal(g.damageTaken, dodge ? 0 : 16)
      assert.equal(events.filter((a) => a === 'sickle').length, 1)
    })
  }
for (const [x, z, X, Z, jumps, mask] of [
  [222, -126, 169, -96, 0, 12],
  [169, -96, 222, -126, 0, 12],
  [88, 90, 114, 154, 1],
  [114, 157, 86, 90, 1],
  [-246, 94, -282, 64, 0],
  [-298, 120, -298, 90, 2],
  [-298, 90, -298, 120, 2],
  [-298, 120, -264, 60, 3],
  [-249, 94, -298, 120, 3],
  [-282, 72, -298, 90, 1],
  [-264, 60, -282, 94, 0],
  [-230, 118, -264, 94, 0],
  [-30, 78, 18, 108, 0],
  [-30, 63, -30, 29, 1],
  [30, 12, 30, 56, 1],
  [-48, -6, -30, 60, 1],
]) {
  test('Fang stays upstairs from ' + [x, z] + ' to ' + [X, Z], () => {
    for (const hz of [60, 120]) {
      const { g, d, events } = upperFang(x, z, X, Z, mask)
      let apex = 0
      for (let i = 0; i < 16 * hz && !g.damageTaken; i++) {
        g.step(1 / hz, idle)
        const e = g.enemies[0]
        assert(e.m.y > d.h)
        apex = Math.max(apex, e.m.y - d.h)
      }
      assert(g.damageTaken)
      assert.equal(events.filter((a) => a === 'claws').length, jumps)
      assert.equal(events.filter((a) => a === 'rake').length, jumps)
      if (jumps) assert(apex > 3.5)
    }
  })
}
for (const hz of [60, 120])
  for (const up of [false, true])
    test('Fang crosses the galley gap ' + (up ? 'up' : 'down') + ' at ' + hz, () => {
      const { g, events } = upperFang(up ? 168 : 136, up ? 15 : -6, up ? 144 : 168, up ? -6 : 15)
      g.p.y = up ? 16.85 : 9.25
      g.journey.fired = true
      const e = g.enemies[0]
      let highest = 0
      for (let i = 0; i < 10 * hz && !g.damageTaken; i++) {
        g.step(1 / hz, idle)
        highest = Math.max(highest, e.m.y)
        assert(e.m.y > 7.6)
        if (e.m.x < 151) assert(e.m.y > 15.2)
      }
      assert(g.damageTaken, JSON.stringify(e.m))
      assert(highest > 17.9)
      assert.equal(events.filter((a) => a === 'claws').length, 1)
      assert.equal(events.filter((a) => a === 'rake').length, 1)
    })
for (const dodge of [false, true])
  test('Reaver commits to a fixed landing on Rigging, dodge ' + dodge, () => {
    const { g } = upperFang(164, -6, 148, -6)
    g.p.y = 16.85
    g.journey.fired = true
    const e = g.enemies[0]
    e.reaver = true
    for (let i = 0; i < 200 && !e.vault; i++) g.step(1 / 120, idle)
    assert(e.vault?.gap)
    const landing = e.vault.to.clone()
    for (let i = 0; i < 160 && e.vault; i++) {
      assert(e.vault.to.equals(landing))
      g.step(1 / 120, { ...idle, x: dodge ? -1 : 0 })
    }
    assert(e.m.distanceTo(landing) < 0.01)
    assert.equal(g.damageTaken, dodge ? 0 : 14)
  })
test('Dry Dock patrol can board, clear both masts and follow a player onto Rigging', () => {
  const g = game(
    9,
    blueprint(),
    () => {},
    () => 0.5,
  )
  g.p.set(168, 9.25, -3)
  let board = false,
    jump = false
  for (let n = 0; n < 1150; n++) {
    g.step(1 / 120, {
      ...idle,
      x: n >= 215 && g.p.x > 147 ? -1 : 0,
      z: n >= 180 && g.p.z > -5.9 ? -1 : 0,
      jump: g.p.x < 164 && g.p.x > 162,
    })
    const e = g.enemies.find((e) => e.patrol === 732)
    if (e?.deck?.ship) board = true
    if (e?.vault?.deck.wing) jump = true
    if (e?.deck?.wing) {
      assert(board && jump)
      assert(g.ground && g.hp > 0)
      assert.equal(g.journey.landmark, 'Rigging')
      return
    }
  }
  assert.fail('patrol lost the trail')
})
for (const dir of [-1, 1]) {
  test('Lunarium pursuit jumps the central break ' + dir, () => {
    const { g, events } = dir === 1 ? upperFang(-298, 105, -260, 105) : upperFang(-266, 105, -298, 105)
    for (let i = 0; i < 940; i++) {
      g.step(1 / 120, idle)
      assert(g.enemies[0].m.y > 14.45)
      if (g.enemies[0].m.distanceTo(g.p) < 3.6) break
    }
    assert(events.includes('rake'))
    assert(g.enemies[0].m.distanceTo(g.p) < 3.6)
  })
  test('Lunarium marker works from both sides ' + dir, () => {
    const m = blueprint(),
      g = game(9, m),
      j = g.journey
    g.p.set(dir === 1 ? -298 : -260, 16.15, 105)
    g.step(1 / 120, idle)
    j.seen = new Set(m.tiles.keys())
    assert(j.place(dir === 1 ? -43 : -50, 18, true))
    assert.equal(j.bearing(0).name, dir === 1 ? 'Jump east' : 'Jump west')
  })
}
for (const hz of [60, 120])
  test('Launch north to Lunarium, drop between decks to sluice wheel ' + hz, () => {
    const m = blueprint()
    m.monsters = []
    const g = game(9, m),
      j = g.journey
    g.p.set(-281, 1.65, 120)
    j.seen = new Set(m.tiles.keys())
    g.step(1 / hz, { ...idle, z: -1 })
    assert(j.place(-43, 18, true))
    assert.equal(j.bearing(0).name, 'Land north')
    for (let i = 0; i < 2 * hz; i++) g.step(1 / hz, { ...idle, z: g.p.z > 106 ? -1 : 0 })
    assert.equal(j.landmark, 'Lunarium')
    assert(g.ground)
    assert.equal(j.mask, 0)
    for (let i = 0; i < 2 * hz; i++) g.step(1 / hz, { ...idle, z: g.p.z > 97 ? -1 : 0 })
    assert.equal(j.mask, 1)
    assert.equal(g.p.y, 8.65)
  })
import { stormwalk, stormSteps } from './atlas.js'
for (const hz of [30, 60, 120])
  for (const side of [-1, 1])
    test('Flywheel launch and running gap at ' + hz + ' Hz from ' + side, () => {
      const m = blueprint()
      m.monsters = []
      for (const off of [-1.6, 0, 1.6]) {
        const g = game(9, m),
          j = g.journey
        j.restore({ ...j.snapshot(), mask: 12 })
        g.p.set(150 + side * (11 + off), 14.25, -96)
        const step = (x = 0, jumpTap = false) =>
          g.step(1 / hz, { ...idle, z: x * side, jumpTap, yaw: (side * Math.PI) / 2 })
        step()
        step(off === 0 ? 0 : -side, true)
        for (let i = 0; i < 2 * hz && !g.ground; i++) step(off === 0 ? 0 : -side)
        assert(g.ground && Math.abs(g.p.y - 21.15) < 0.01, 'launch ' + off + ' ' + g.p.toArray())
        assert.equal(j.landmark, 'Flywheel')
        let jumped = false
        for (let i = 0; i < 2.5 * hz && (150 - g.p.x) * side < 18; i++) {
          const go = !jumped && (150 - g.p.x) * side >= 4.5
          jumped ||= go
          step(-side, go)
        }
        assert(g.ground && Math.abs(g.p.y - 21.15) < 0.01, 'gap ' + off + ' ' + g.p.toArray())
        assert.equal(j.flywheels, side > 0 ? 1 : 2)
        assert.equal(g.ammo[3], 7)
        const data = j.snapshot()
        j.restore(data)
        for (let i = 0; i < hz; i++) step()
        assert.equal(g.ammo[3], 7)
        assert.equal(j.flywheels, side > 0 ? 1 : 2)
      }
    })
test('Flywheel hub keeps the ground flood connected around the solid pier', () => {
  const m = blueprint()
  const g = game(
      9,
      m,
      () => {},
      () => 0.5,
    ),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 12 })
  g.p.set(150, 21.15, -96)
  for (let i = 0; i < 60; i++) g.step(1 / 120, idle)
  assert(j.routes().length)
  assert(g.enemies.some((e) => e.type === 0))
  assert(j.canPin(25, -16, true))
  assert(!j.canPin(25, -16, false))
})
for (const hz of [30, 60, 120])
  for (const side of [-1, 1])
    test('Viaduct patrol pursues over the piston and gap at ' + hz + ' Hz from ' + side, () => {
      const m = blueprint()
      const g = game(
        9,
        m,
        () => {},
        () => 0.5,
      )
      g.journey.restore({ ...g.journey.snapshot(), mask: 12 })
      g.p.set(150 + side * 11, 14.25, -96)
      const hub = new Set(),
        jumps = new Set()
      let last = -1,
        followed = false
      for (let i = 0; i < 9 * hz && g.hp > 0; i++) {
        const dx = side * (g.p.x - 150)
        g.step(1 / hz, {
          ...idle,
          yaw: (side * Math.PI) / 2,
          z: hub.size && dx > -18 ? -1 : 0,
          jumpTap: i === Math.floor(0.79 * hz) || (hub.size > 0 && dx < -4.3 && dx > -5.2),
        })
        for (const e of g.enemies) {
          if (e.vault?.deck.flywheel && !jumps.has(e.vault)) {
            jumps.add(e.vault)
            assert(g.time - last >= 0.739)
            last = g.time
          }
          if (e.type !== 0 || !e.deck?.flywheel) continue
          if (!e.deck.side) hub.add(e.patrol)
          else if (e.deck.side === -side && hub.has(e.patrol)) followed = true
        }
        if (followed) break
      }
      assert(followed)
      assert(g.hp > 0 && g.ground)
      assert.equal(g.journey.flywheels, side > 0 ? 1 : 2)
    })
test('Flywheel upper marker leads to the nearer jump plate', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m),
    j = g.journey
  j.restore({ ...j.snapshot(), mask: 12 })
  g.p.set(163, 14.25, -96)
  g.step(1 / 120, idle)
  assert(j.place(22, -16, true))
  const r = j.routes().find((b) => b.name === 'Marker')
  assert.equal(r.tip, 'Jump')
  assert.equal(r.access.x, 161 / 6)
})
for (const hz of [60, 120])
  for (const [i, t] of stormSteps.entries())
    test('Stormwalk from ' + (i ? 'Rain Court' : 'Tideworks') + ' at ' + hz, () => {
      const m = blueprint()
      m.monsters = []
      const g = game(9, m)
      g.p.set(t.x, 1.65 + elevation(m.terrain, t.x, t.z), t.z)
      g.weapon = 1
      let crossed = false,
        landed = false
      for (let n = 0; n < 4.9 * hz; n++) {
        g.step(1 / hz, { ...idle, airburst: n === 0, z: -1, yaw: i ? 0 : Math.PI, pitch: -1.42 })
        if (crossed && g.ground && (i ? g.p.z < 86 : g.p.z > 139)) landed = true
        if (Math.abs(g.p.z - 102) < 0.4) {
          assert.equal(g.journey.landmark, 'Stormwalk')
          assert(g.ground && Math.abs(g.p.y - stormwalk.h - 1.65) < 0.01)
          assert(g.journey.routes().length > 0)
          crossed = true
        }
      }
      assert(crossed)
      assert(landed)
      assert.equal(g.journey.mask, 0)
      assert.equal(g.journey.stormAt, undefined)
    })
test('Stormwalk guides to the two-shell takeoff on the near bank and clears its upper pin', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(-108, 7.75, 139)
  g.step(1 / 120, idle)
  const j = g.journey
  assert(j.place(-18, 20, true))
  const path = j.routes().find((b) => b.name === 'Marker')
  assert.equal(path.tip, 'Kickback')
  assert.equal(path.access.z, 139 / 6)
  g.p.set(-108, 1.65, 120)
  g.step(1 / 120, idle)
  assert(j.pin)
  g.p.set(-108, 13.65, 120)
  g.step(1 / 120, idle)
  assert(!j.pin)
})
test('Stormwalk fires once at both banks after the surge and respects cover and cooldown', () => {
  const m = blueprint()
  m.monsters = []
  const sounds = []
  const g = game(9, m, (id) => sounds.push(id))
  const targets = [
    [-110, 80],
    [-108, 139],
    [-110, 119],
  ].map(([x, z], i) => ({
    patrol: 200 + i,
    type: 0,
    size: 0.8,
    age: 1,
    hp: 500,
    strike: 0,
    timer: 1,
    flash: 0,
    dazed: 12,
    m: new Vector3(x, elevation(m.terrain, x, z) + 1.2, z),
  }))
  g.enemies.push(...targets)
  const run = (y) => {
    const before = sounds.filter((x) => x === 'thunder').length
    g.p.set(-110, y, 114)
    g.vel.set(0, 0, 0)
    g.dash = 0
    for (let i = 0; i < 24; i++) g.step(1 / 120, { ...idle, z: -1, dash: i === 0, dashTap: i === 0 })
    assert.equal(sounds.filter((x) => x === 'thunder').length, before)
    for (let i = 0; i < 43; i++) g.step(1 / 120, idle)
  }
  run(1.65)
  assert.equal(g.journey.stormAt, undefined)
  run(13.65)
  assert.deepEqual(
    targets.map((e) => e.hp),
    [412, 412, 500],
  )
  run(13.65)
  assert.deepEqual(
    targets.map((e) => e.hp),
    [412, 412, 500],
  )
  assert.equal(sounds.filter((x) => x === 'thunder').length, 1)
  g.time += 14
  run(13.65)
  assert.deepEqual(
    targets.map((e) => e.hp),
    [324, 324, 500],
  )
  assert.equal(sounds.filter((x) => x === 'thunder').length, 2)
})
test('Lunarium dials only catch hostile bolts in sight on their own floor', () => {
  const m = blueprint()
  m.monsters = []
  const g = game(9, m)
  g.p.set(-246, 16.15, 105)
  const shot = (type, y) => ({
    type,
    m: new Vector3(-245, y, 105),
    dir: new Vector3(0.1, 0, 0),
    power: 1,
    radius: 0,
    life: 5,
  })
  const ally = shot(-1, 18),
    hostile = shot(1, 18),
    below = shot(1, 9)
  g.shots.push(ally, hostile, below)
  for (let i = 0; i < 6; i++) g.step(1 / 120, { ...idle, x: 1, dash: true, dashTap: i === 0 })
  assert(g.dash <= 0)
  assert(!g.shots.includes(hostile))
  assert(g.shots.includes(ally) && g.shots.includes(below))
  g.step(1 / 120, { ...idle, x: -1, dashTap: true })
  assert(g.dash > 1)
})
test('Moonwalk pursuit holds the edge while the player is airborne in a gap', () => {
  const { g } = upperFang(-298, 94, -298, 90)
  for (let i = 0; i < 100; i++) g.step(1 / 120, idle)
  const e = g.enemies[0]
  e.m.set(-298, 15.584, 94.9)
  g.p.set(-298, 17.92, 97)
  g.vel.set(0, 0, 12)
  g.ground = false
  for (let i = 0; i < 220; i++) {
    g.step(1 / 120, idle)
    assert(e.m.y > 14.5)
  }
  assert.equal(e.deck?.lunar, 2)
})
test('Chapel pounce commits to its marker and can be evaded', () => {
  const { g } = upperFang(-30, 60, -30, 35)
  const e = g.enemies[0]
  for (let i = 0; i < 600 && !e.vault; i++) g.step(1 / 120, idle)
  assert(e.vault?.gap)
  const landing = e.vault.to.clone()
  for (let i = 0; i < 180 && e.vault; i++) {
    assert(landing.equals(e.vault.to))
    g.step(1 / 120, { ...idle, z: -1 })
  }
  assert(!e.vault)
  assert(e.m.distanceTo(landing) < 0.01)
  assert.equal(g.damageTaken, 0)
})
test('Descending from the gallery still lets a pursuer drop to the floor', () => {
  const { g } = upperFang(-246, 94, -258, 103)
  g.p.y = 1.65
  for (let i = 0; i < 1200 && !g.damageTaken; i++) g.step(1 / 120, idle)
  assert(g.damageTaken)
  assert(!g.enemies[0].deck)
})
for (const [mask, z, msg] of [
  [0, -80, 'BOTH KEYS REQUIRED'],
  [2, -80, 'EMBER KEY REQUIRED'],
  [8, -80, 'TIDE KEY REQUIRED'],
  [10, -242, 'LIGHT BOTH BEACONS'],
  [26, -242, 'EAST BEACON REQUIRED'],
  [42, -242, 'WEST BEACON REQUIRED'],
]) {
  test('paired locks report ' + msg, () => {
    const map = blueprint()
    map.monsters = []
    let hint
    const g = game(9, map, (id, p, n) => {
      if (id === 'locked') hint = n
    })
    g.journey.restore({ ...g.journey.snapshot(), mask })
    g.p.set(0, 1.65, z)
    g.step(1 / 120, idle)
    assert.equal(hint, msg)
  })
}
test('opening a second passage does not restart the first gate, including when restoring', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  const gate = map.doors.find((d) => d.mask === 64)
  g.p.set(-54, 1.65, 156)
  g.step(1 / 120, idle)
  assert(gate.open)
  assert.equal(gate.openedAt, g.time)
  const t = g.time
  g.p.set(-90, 1.65, 162)
  g.step(1 / 120, idle)
  assert(g.journey.secrets & 64)
  assert.equal(gate.openedAt, t)
  g.journey.restore(g.journey.snapshot())
  assert(gate.open)
  assert(g.time - gate.openedAt >= 0.76)
})
test('all closed gates intercept a full Kickback jump from the highest skywalk', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  for (const b of map.doors) {
    const pos = new Vector3(b.x, 15.2 + 1.65 + 22 ** 2 / 56, b.z)
    const dir = new Vector3(b.axis ? 1 : 0, 0, b.axis ? 0 : 1)
    pos.addScaledVector(dir, -2)
    assert(g.journey.trace(pos, dir, 0, 4, rayBox) < 2, b.name)
  }
})
test('a lowering gate blocks shots below the moving edge and lets them pass above it', () => {
  const map = blueprint()
  map.monsters = []
  const g = game(9, map)
  const gate = map.doors.find((d) => d.mask === 64)
  g.p.set(-54, 1.65, 156)
  const ray = (y) => g.journey.trace(new Vector3(-54, y, 156), new Vector3(-1, 0, 0), 0, 15, rayBox)
  for (let i = 0; i < 15; i++) g.step(1 / 120, idle)
  assert(gate.lowering)
  assert(gate.h > 2 && gate.h < 12)
  assert(ray(2) < 15)
  assert(ray(12) > 15)
  for (let i = 0; i < 80; i++) g.step(1 / 120, idle)
  assert(!gate.lowering)
  assert(ray(2) > 15)
  assert.equal(gate.h, 0)
})
import { nearestGate, requirements, returnName } from './gatepath.js'
test('gate guide follows every public lock from spawn to the final approach', () => {
  const map = blueprint()
  map.monsters = []
  for (const gate of map.doors.filter((b) => b.mask < 64)) {
    assert(gate.name)
    const g = game(9, map),
      j = g.journey
    j.trackGate(gate)
    assert.equal(j.gate, gate)
    let returning = false
    for (let i = 0; j.gate && i < 24000; i++) {
      const b = j.bearing(0)
      assert(b, 'No bearing at ' + g.p.toArray())
      if (b.name === returnName) returning = true
      g.step(1 / 60, { ...idle, x: Math.sin(b.angle), z: -Math.cos(b.angle) })
    }
    assert(returning)
    assert.equal(j.gate, null)
    assert.equal(j.guidance, null)
    assert.equal(j.mask & requirements(gate.mask), requirements(gate.mask))
    assert(Math.abs(g.p.x - gate.x) < gate.w + 2 && Math.abs(g.p.z - gate.z) < gate.d + 2)
  }
})
test('gate guide retains the original gate on a checkpoint and respects manual overrides', () => {
  const map = blueprint()
  const g = game(9, map),
    j = g.journey
  const door = nearestGate(map, 0, -80, 24)
  assert.equal(door.mask, 10)
  assert(!nearestGate(map, -66, 156, 6))
  j.restore({ ...j.snapshot(), mask: 3 })
  assert(j.place(0, 27, false))
  j.trackGate(door)
  assert.equal(j.guidance, 'Hoist wheel')
  const save = j.snapshot()
  j.restore(save)
  assert.equal(j.guidance, 'Hoist wheel')
  assert.equal(j.gate, door)
  assert(j.pin)
  j.restore({ ...save, mask: 7 })
  assert.equal(j.guidance, 'Ember key')
  j.restore({ ...save, mask: 15 })
  assert.equal(j.guidance, returnName)
  assert(j.place(0, 27, false))
  assert(!j.gate)
  assert.equal(j.guidance, 'Marker')
})
for (const [x, z, floor, surface] of [
  [-228, 115, 0, 'water'],
  [-256, 94, 14.5, 'metal'],
  [-282, 96, 7, 'stone'],
  [-96, 120, 0, 'water'],
  [0, 162, 0, 'stone'],
]) {
  test('impact at ' + [x, z] + ' uses ' + surface + ' and reports actual speed', () => {
    const map = blueprint()
    map.monsters = []
    const events = []
    const g = game(9, map, (id, p, n, s) => {
      if (id === 'land' || id === 'step') events.push([id, s, n, p.y])
    })
    g.p.set(x, floor + 5.65, z)
    g.ground = false
    for (let i = 0; i < 120; i++) g.step(1 / 120, idle)
    assert.equal(events.length, 1)
    const [id, s, n, y] = events[0]
    assert.equal(id, 'land')
    assert.equal(s, surface)
    assert(Math.abs(n - 15) < 0.3)
    assert(Math.abs(y - floor - 1.65) < 0.001)
  })
}
for (let n = 0; n < 4; n++)
  test('secret passage ' + n + ' grants a single weapon cue across saves', () => {
    const cues = []
    const g = game(9, { ...blueprint(), monsters: [] }, (id, p, num) => {
      if (id === 'relic') cues.push(num)
    })
    const [x, z] = whispers[n],
      [tx, tz] = routeTokens[6 + n]
    g.p.set(x * 6, 1.65, z * 6)
    g.step(1 / 120, idle)
    assert.ok(g.journey.mask & (64 << n))
    assert.deepEqual(cues, [])
    g.p.set(tx * 6, 1.65, tz * 6)
    g.step(1 / 120, idle)
    assert.deepEqual(cues, [n])
    g.journey.restore(g.journey.snapshot())
    g.step(1 / 120, idle)
    assert.deepEqual(cues, [n])
  })
import { skyrail } from './atlas.js'
import { slam } from './dive.js'
for (const hz of [30, 60, 120])
  for (const side of [-1, 1]) {
    test('boosted Starbridge dives from both edges of the takeoff zone ' + side + ' at ' + hz + ' Hz', () => {
      const map = blueprint()
      map.monsters = []
      for (const edge of [54, 68]) {
        let hits = 0
        const g = game(9, map, (id) => {
          if (id === 'slam') hits++
        })
        g.journey.restore({ ...g.journey.snapshot(), mask: 10, pos: [side * 29, 16.15, -220.5] })
        for (let i = 0; i < 3 * hz; i++) {
          g.step(1 / hz, {
            ...idle,
            x: hits ? 0 : side,
            dashTap: i === 2,
            jumpTap: !!g.journey.wind && g.p.x * side >= edge,
          })
        }
        assert.equal(hits, 1)
        assert(g.ground && !g.journey.slingRide)
        assert(Math.abs(g.p.x - side * 102) < 0.01)
        assert(Math.abs(g.p.z - (side === 1 ? -220.5 : -209)) < 0.01)
      }
    })
  }
test('ordinary jump stays free without the gold line boost', () => {
  const g = game(9, { ...blueprint(), monsters: [] })
  g.p.set(61, 16.15, -220.5)
  g.step(1 / 60, idle)
  g.step(1 / 60, { ...idle, x: 1, jumpTap: true })
  assert(g.p.y > 16.15 && !g.journey.slingRide)
})
test('dive respects walls, range, friendly shots and forming portals', () => {
  const enemies = [1, -1, 12.2, 2, 3].map((x) => ({ m: new Vector3(x, 0, 0), hp: 100, age: 1 }))
  enemies[3].age = 0.2
  enemies[4].type = 5
  const shots = [1, -1, 13, 3, 4].map((x) => ({ m: new Vector3(x, 0, 0), type: 0 }))
  shots[3].type = -1
  shots[4].returned = true
  const g = { shots, enemies, p: new Vector3(), time: 1 }
  slam(
    g,
    (_, b) => b.x > 0,
    (e, n) => (e.hp -= n),
    (e) => (e.dazed = true),
    () => {},
  )
  assert.deepEqual(
    enemies.map((e) => e.hp),
    [28, 100, 100, 100, 100],
  )
  assert(enemies[0].dazed)
  assert.deepEqual(
    shots.map((b) => b.m.x),
    [-1, 13, 3, 4],
  )
})
for (const a of blueprint().pads.filter((a) => a.skyrail))
  test('Starbridge running approach and marker from ' + a.x, () => {
    const w = { ...blueprint(), monsters: [] }
    const g = game(9, w)
    const x = a.x === 6 ? 0 : -Math.sign(a.x),
      z = x ? 0 : -1
    const j = g.journey
    j.restore({ ...j.snapshot(), mask: 10, pos: [a.x - x * 7, a.y + 1.65, a.z - z * 7] })
    g.step(1 / 120, idle)
    j.seen = new Set(w.tiles.keys())
    assert(j.place(0, -37, true))
    const plan = j.routes().find((r) => r.name === 'Marker')
    assert.equal(plan.tip, 'Launch pad')
    assert.equal(plan.access.x, a.x / 6)
    let launched = false
    for (let i = 0; i < 320; i++) {
      g.step(1 / 120, { ...idle, x, z })
      if (j.boarding?.skyrail) launched = true
      if (launched && g.ground) break
    }
    assert(launched)
    assert(g.ground)
    assert.equal(g.p.y, skyrail.h + 1.65)
    assert.equal(j.landmark, 'Starbridge')
  })
for (const s of [-1, 1])
  test('Starbridge dash carries both directions, has brakes and no extended invulnerability ' + s, () => {
    const g = game(9, { ...blueprint(), monsters: [] })
    g.p.set(-60 * s, 16.15, skyrail.z)
    for (let i = 0; i < 340; i++) g.step(1 / 120, { ...idle, x: s, dashTap: i === 2 })
    assert(g.p.x * s > 32)
    assert(g.dashTime <= 0)
    const x = g.p.x
    for (let i = 0; i < 60; i++) g.step(1 / 120, idle)
    assert(Math.abs(g.p.x - x) < 2)
    assert.equal(g.journey.wind, 0)
  })
test('ground route below Starbridge retains ordinary speed and can pass through nave gate with both beacons', () => {
  const g = game(9, { ...blueprint(), monsters: [] })
  g.journey.restore({ ...g.journey.snapshot(), mask: 63, pos: [0, 1.65, -220.5] })
  for (let i = 0; i < 120; i++) g.step(1 / 120, { ...idle, x: 1, dashTap: i === 0 })
  assert(g.p.x < 17)
  g.p.set(0, 1.65, -220.5)
  for (let i = 0; i < 340; i++) g.step(1 / 120, { ...idle, z: -1 })
  assert(g.p.z < -250)
})
import { cut } from './helix.js'
function helixTrial(x, z) {
  const w = blueprint()
  assert.equal(w.monsters.filter((a) => a[10]).length, 7)
  w.monsters = w.monsters.filter((a) => a[10] && a[3] === 9)
  const events = []
  const g = game(
    9,
    w,
    (id) => events.push(id),
    () => 0.3,
  )
  g.journey.restore({
    ...g.journey.snapshot(),
    mask: 10,
    pos: [x, 1.65 + (Math.abs(x) < 69 ? skyrail.h : 0), z],
  })
  return { g, events }
}
for (const s of [-1, 1])
  test('Helix intercepts a full-speed Starbridge dash from ' + s, () => {
    const { g, events } = helixTrial(85 * s, skyrail.z)
    for (let i = 0; i < 461; i++) {
      g.step(1 / 120, { ...idle, x: -s, dashTap: i === 252 })
      if (events.includes('threaded')) break
    }
    assert.deepEqual(
      events.filter((id) => ['spool', 'whirl', 'threaded', 'hurt'].includes(id)),
      ['spool', 'whirl', 'threaded'],
    )
    assert(g.p.x * s > 0)
    assert(g.enemies[0].dazed > 1.8)
    assert.equal(g.journey.wind, -s)
    assert.equal(g.dash, 0)
  })
for (const moving of [false, true])
  test('Helix freezes the shot vector during the dodge window, strafe ' + moving, () => {
    const { g, events } = helixTrial(-22, skyrail.z)
    let frozen
    for (let i = 0; i < 301; i++) {
      g.step(1 / 120, { ...idle, yaw: -Math.PI / 2, x: moving && i >= 95 && i < 115 ? 1 : 0 })
      const a = g.enemies[0].spool
      if (a) {
        frozen ??= a.dir.clone()
        assert.deepEqual(a.dir, frozen)
      }
      if (g.blades.length) assert.deepEqual(g.blades[0].dir, frozen)
    }
    assert(frozen)
    assert.equal(events.includes('threaded'), moving)
    const pulse = g.enemies[0].thread
    assert.equal(!!pulse, moving)
    if (moving) {
      assert.equal(new Set(pulse.rings).size, 3)
      assert(pulse.origin.distanceTo(g.p) < 0.02)
      assert(g.enemies[0].age - pulse.start < 0.2)
    }
    assert.equal(g.damageTaken, moving ? 0 : 16)
  })
for (const [r, expected] of [
  [0.5, 'thread'],
  [1.259, 'thread'],
  [1.26, 'hit'],
  [1.9, 'hit'],
  [2.83, 'hit'],
  [2.831, 'miss'],
  [3.1, 'miss'],
])
  test('Helix resolves a moving player against the ring plane at radius ' + r, () => {
    const from = new Vector3(1, r, 0),
      p = new Vector3(-1, r, 0)
    const a = { m: new Vector3(-0.2, 0, 0), age: 0, life: 2.9, dir: new Vector3(1, 0, 0), owner: { hp: 30 } }
    const g = { blades: [a], p, dash: 1, dashTime: 0 }
    let outcome = 'miss'
    cut(
      g,
      0.03,
      from,
      () => true,
      () => (outcome = 'hit'),
      () => (outcome = 'thread'),
      () => {},
    )
    assert.equal(outcome, expected)
    assert.equal(g.dash, expected === 'thread' ? 0 : 1)
  })
test('Helix blades cannot hit through a wall or outlast their owner', () => {
  for (const hp of [0, 20]) {
    const a = { m: new Vector3(-0.2, 0, 0), age: 0, life: 2.9, dir: new Vector3(1, 0, 0), owner: { hp } }
    const g = { blades: [a], p: new Vector3(0, 2, 0), dashTime: 0 }
    cut(g, 0.03, g.p, () => hp === 0, assert.fail, assert.fail, assert.fail)
    assert.equal(g.blades.length, 0)
  }
})
import { inBasin, lamps } from './landing.js'
for (const side of [-1, 1]) {
  test('Harbor lanterns shield a standing player and leave both flanks open ' + side, () => {
    const g = game(9, { ...blueprint(), monsters: [] })
    for (const z of lamps)
      for (const y of [1.65, 2.45, 4.1])
        for (const x of [6, 9.4, 12]) {
          const a = new Vector3(x * side, y, z + 3)
          const b = new Vector3(x * side, y, z - 3)
          assert.equal(g.sight(a, b), x !== 9.4 || y > 3.54)
        }
  })
  for (const delay of [0, 8, 17])
    test('Harbor dash jump to Sunwalk ' + side + ' delay ' + delay, () => {
      const events = []
      const g = game(9, { ...blueprint(), monsters: [] }, (id, p, n, type) => events.push([id, type]))
      for (let i = 0; i < 334; i++) {
        g.step(1 / 120, { ...idle, x: Math.abs(g.p.x) < 17.5 ? side : 0, z: g.p.z > 137 ? -1 : 0 })
      }
      assert(inBasin(g.p.x, g.p.z))
      assert(events.some(([id, type]) => id === 'step' && type === 'water'))
      for (let i = 0; i < 180; i++) {
        g.step(1 / 120, { ...idle, z: -1, dashTap: i === 0, jumpTap: i === delay })
        if (i > 20 && g.ground) break
      }
      assert.equal(events.filter(([id]) => id === 'surf').length, 1)
      assert(g.ground)
      assert.equal(g.journey.landmark, 'Sunwalk')
      assert(Math.abs(g.p.y - 16.85) < 0.01)
      assert(events.some(([id, type]) => id === 'land' && type === 'metal'))
    })
}
test('Harbor diagonal walkways stay dry and normal jump is unchanged outside water', () => {
  for (const [x, z, dash] of [
    [18, 146, true],
    [-22, 142, true],
    [0, 162, true],
    [18, 137, false],
  ]) {
    const g = game(9, { ...blueprint(), monsters: [] })
    g.p.set(x, 1.65, z)
    g.step(1 / 120, { ...idle, jumpTap: true, dashTap: dash })
    assert(g.vel.y > 9 && g.vel.y < 11)
  }
})
