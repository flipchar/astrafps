import { blastDamage, blastWindow } from './airburst.js'
import { pelletRadius, voltCone, nextBurst, dashCooldown } from './accuracy.js'
import { passGlass } from './lookingGlass.js'
import { catchLens, returnContact, returnVolley, returnPower } from './skyglass.js'
import { launchSpeed } from './launch.js'
import { surgeStep } from './surge.js'
import { fossilEye, releaseWake, advanceWake, catchWake } from './boneWake.js'
import { tideFace, stopClock, tickClock } from './tideClock.js'
import { offer, requiem } from './requiem.js'
import { canDive, diveTarget, slam, boardingJump, forecastle, bowDive } from './dive.js'
import { armBow, windBow, breakPort, bankFlight, leadRunner, bowDraw, lanceSpeed, cueWing } from './mantis.js'
import { capacitors, screenAt, absorb, discharge } from './counterfire.js'
import { inCurrent, inOutflow, surge, channel, center, bend, spout } from './current.js'
import { catchRain, lift as rainLift, shearRain } from './rainRide.js'
import { liveRing, dashWindow, mirrorPower, mirrorStun } from './sunline.js'
import { cleave, windup } from './reaver.js'
import { inBasin, flooded } from './landing.js'
import { beaconPulse } from './beaconPulse.js'
import { weave, breakSilk } from './weaver.js'
import { enterRoad, followRoad, highPass, highWindow } from './homeward.js'
import {
  bells,
  strikeTime,
  guarded,
  shellGates,
  shellTime,
  shellCooldown,
  crucibles,
  spillRadius,
  pourCooldown,
  tollCooldown,
  catchEcho,
  lenses,
  lensCooldown,
} from './belfry.js'
import { pursuit, roseTerrace, fossilTerrace, reefBank, stairBank } from './pursuit.js'
import { pace, reach as ramReach, verticalReach, run, wind, lane } from './stampede.js'
import { hunt, turnEdge } from './hunt.js'
import { approachVault, vaultStep, breakVault, tumbleStep } from './vault.js'
import { attackDelay } from './arrival.js'
import { runSpeed, swipeTime, swipeLead, swipeReach } from './swipe.js'
import { layMines, tickMines, firstMine, rupture, sabotage, attachMine } from './mines.js'
import { beginSweep, centerDelay, sweepStep } from './eclipse.js'
import { conjure, crystalHit } from './oracle.js'
import { cradles, turnWheel, catchRide, wheelJump, galleryJump } from './paddles.js'
import { ferry, driftRay, catchRay } from './ferry.js'
import {
  tram,
  drive,
  board,
  tramLanding,
  tramRing,
  loft,
  loftReady,
  bellows,
  riseThroughLoft,
} from './tram.js'
import { orbit, cut } from './helix.js'
import {
  canal,
  skywalk,
  skyrail,
  harp,
  hymn,
  prisms,
  breath,
  slings,
  crown,
  rain,
  peals,
  spring,
  stormwalk,
  gullwing,
  conductorOffset,
  pistonSteps,
  firebird,
  marrow,
  tideway,
  emberline,
} from './atlas.js'
import { moonDials, index } from './atlas.js'
import { splitSpit, trackGlands, venomFloor, venomRadius, poisonAt } from './venom.js'
import { lob, barrage } from './barrage.js'
import { journey } from './journey.js'
import { fluxCost, fluxDelay, plantFlux, stepFlux } from './flux.js'
import { elevation, terrainHit } from './layouts.js'
import { Vector3 as Vec } from 'three'
const { sin, cos, hypot, min, max, PI } = Math
const v = (x, y, z) => new Vec(x, y, z),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const sizes = [0.78, 0.74, 0.92, 1.04, 0.96, 2.25],
  health = [48, 38, 64, 151, 95, 1600]
import { capacity, salvageAmounts, salvageSlot, replenish } from './arsenal.js'
export { capacity }
export const delay = [0.157, 0.74, 0.071, 0.87]
import {millState, pressure, progressMill} from './mill.js'
import {chapelState,enterChapel,lightRose} from './transept.js'
const waves = [
  ['0000', '00001', '01001', '00201', '00211', '30011'],
  ['0101', '1121212', '0022000', '1111313', '2020002', '3111131311'],
  ['00111', '20202', '41411', '00030', '11414', '32323'],
  ['02021', '20102', '22130', '04102', '10113', '24301'],
  ['31010', '21130', '41120', '03103', '40212', '34121'],
  ['01210', '13021', '42001', '31041', '53010', '21120'],
]
// Reinforcements overlap the first pack as the descent intensifies.
for (let [stage, series] of waves.entries())
  for (let j = 0; j < series.length; j++) {
    series[j] += ['0', '', ['00','00','11','00','11','22'][j], '10', '020', '010'][stage]
  }
export const total = waves.flat(2).join('').length
waves.push(
  ['11020', '021301101', '4402013010', '2013301112'],
  ['30011', '4102011020', '2341100130', '41022013411'],
  ['42101', '3112301102', '4241302011', '510012431000'],
)
export const frostTotal = waves.slice(6).flat().join('').length
export function rayBox(o, d, b, r = 0) {
  let near = 0,
    far = 1e5
  for (let a of ['x', 'z', 'y']) {
    let center = a === 'y' ? (b.h + (b.bottom || 0)) / 2 : b[a],
      w = a === 'y' ? (b.h - (b.bottom || 0)) / 2 : b[a === 'x' ? 'w' : 'd'] + r
    let t1 = (center - w - o[a]) / (d[a] || 1e-10),
      t2 = (center + w - o[a]) / (d[a] || 1e-10)
    near = max(near, min(t1, t2))
    far = min(far, max(t1, t2))
    if (near > far) return Infinity
  }
  return near
}
export function game(k, world, fx = () => {}, random = Math.random) {
  const reflect = returnVolley()
  let { blocks, pads, terrain = [], spans = [] } = world
  const above = (b, m, r = 0) => Math.abs(m.x - b.x) < b.w + r && Math.abs(m.z - b.z) < b.d + r
  const solids = blocks.concat(spans)
  const acrossDeck = k === 9 ? pursuit(spans) : null
  const level = (m) => elevation(terrain, m.x, m.z)
  const scale = world.scale || 1
  const north = world.north ?? 24 * scale
  const east = world.east ?? 22 * scale
  const west = world.west ?? 22 * scale
  const p = k===1 && world.east ? v(32*scale,1.65,8*scale) : v(0, 1.65, 21 * scale),
    vel = v(),
    aim = v(0, 0, -1),
    enemies = [],
    shots = [],
    loot = []
  const g = {
    chapel:k===2 && world.west?chapelState(scale):undefined,
    mill:k===1 && world.east?millState():undefined,
    screens: k === 9 ? capacitors(blocks) : [],
    p,
    scale,
    vel,
    aim,
    enemies,
    shots,
    mines: [],
    blades: [],
    shells: [],
    loot,
    gains: {},
    seals: k < 6 || k === 9 ? [] : terrain.map((t) => v(t.x, t.h + 1.65, t.z)),
    claimed: 0,
    rings: [],
    bells: k === 9 ? bells() : [],
    vats: k === 9 ? crucibles(terrain) : [],
    lenses: k === 9 ? lenses() : [],
    gates: k === 9 ? shellGates() : [],
    wounds: [],
    sight: clear,
    groundHeight: level,
    sightEnd(origin, goal, out) {
      out.subVectors(goal, origin)
      return out.multiplyScalar(min(1, wall(origin, out))).add(origin)
    },
    hp: 100,
    armor: 35,
    time: 0,
    dash: 0,
    dashTime: 0,
    weapon: min(k, 3),
    ammo: k === 9 ? [Infinity, 14, 90, 5] : [Infinity, 26, k === 1 ? 120 : 160, 12],
    cool: 0,
    cycling: false,
    voltShot: -10,
    starShot: -10,
    sparkCharge: 0,
    relicPulse: [-10, -10, -10, -10],
    sparkQueued: false,
    lanceShot: -10,
    burstIndex: 0,
    kills: 0,
    byWeapon: [0, 0, 0, 0],
    chain: 0,
    chainEnd: 0,
    peak: 0,
    damageTaken: 0,
    wave: 0,
    clear: false,
    done: false,
    ground: true,
    paddles: k === 9 ? cradles() : [],
    ferry: k === 9 ? ferry() : null,
    tram: k === 9 ? tram() : null,
    riding: null,
    airJump: false,
    overdrive: 0,
    lifts: (world.lifts || []).map((b) => ({ ...b, h: 0, ride: false })),
  }
  let jumpRequest = 0,
    dashRequest = 0,
    ledgeTime = 0,
    previousJump = false
  let footstep = 0,
    surfing = false
  function surface(floor) {
    if (g.ferry?.ride || g.tram?.ride) return 'metal'
    if (g.riding || g.lifts.some((b) => b.ride) || spans.some((b) => b.h === floor && above(b, p, 0.435)))
      return 'metal'
    if (k >= 6 && k <= 8) return 'ice'
    if (route && (inCurrent(p) || inOutflow(p))) return 'water'
    if (route && floor < 0.04 && flooded(p.x, p.z)) return 'water'
    return 'stone'
  }
  let nextPulse = 7,
    until = 0,
    padDelay = 0,
    queued = 0,
    inv = 0
  const route = k === 9 ? journey(world, g, fx) : null
  const refill = k === 9 ? [0, 4, 26, 1] : [0, 8, k === 1 ? 30 : 50, 4]
  if (!route) {
    for (let s of [-1, 1]) {
      for (let z of [-13, 13])
        loot.push({ pos: v(s * 19, 0.85, z), type: z * s > 0 ? 'hp' : 'armor', wait: 0 })
      for (let z of [-20, 20]) {
        const loft = z < 0 && spans.find(b => b.organ === 'wing' && b.x * s > 0)
        loot.push({ pos: v(s * 9, 0.85 + (loft?.h ?? 0), loft ? -18 : z), type: 'ammo', wait: 0 })
      }
    }
    if(k===1 && world.east) loot.push({pos:v(32,.85,-8),type:'armor',wait:0})
    for (let l of loot) {
      l.pos.x *= scale
      l.pos.z *= scale
      l.pos.y += level(l.pos)
    }
    for (const bridge of spans)
      if (!bridge.organ || bridge.organ === 'loft')
        loot.push({ pos: v(bridge.x, bridge.h + 1, bridge.z), type: bridge.x < 0 ? 'hp' : 'armor', wait: 0 })
    for (const terrace of terrain) {
      if (k >= 6) continue
      const pos = v(
        g.chapel ? terrace.x : g.mill && terrace.x<0 ? -12*scale : Math.max(-20 * scale, Math.min(20 * scale, terrace.x)),
        terrace.h + 0.9,
        terrace.z + terrace.b * 0.7,
      )
      if (!blocks.some((b) => Math.abs(pos.x - b.x) < b.w + 1 && Math.abs(pos.z - b.z) < b.d + 1))
        loot.push({ pos, type: 'ammo', wait: 0 })
    }
  }
  function wall(o, d, r = 0, limit = 1) {
    // Movement planning uses horizontal footprints. Visibility and shots use the ramp faces.
    let l = r > 0 ? Infinity : terrainHit(terrain, o, d, limit)
    if (route) return min(l, route.trace(o, d, r, limit, rayBox))
    for (let b of solids) if (!b.open) l = min(l, rayBox(o, d, b, r))
    return l
  }
  function clear(a, b, r = 0) {
    let d = b.clone().sub(a)
    return wall(a, d, r) > 1
  }
  function clamp(m, r) {
    if (route) return
    m.x = min(east - r, max(r - west, m.x))
    m.z = min(24 * scale - r, max(r - north, m.z))
  }
  function move(m, delta, r, foot) {
    for (let a of ['x', 'z']) {
      m[a] += delta[a]
      for (let b of route ? route.local(m) : solids)
        if (
          (!b.open || b.lowering) &&
          (!b.bottom || foot + (m === p ? 1.92 : 1.2) > b.bottom + 0.001) &&
          ((b.wall && !(foot >= b.underpass)) || (b.doubleDeck && !b.open) || foot < b.h - 0.01) &&
          Math.abs(m.x - b.x) < b.w + r - 1e-8 &&
          Math.abs(m.z - b.z) < b.d + r - 1e-8
        ) {
          m[a] = b[a] + Math.sign(m[a] - b[a] || 1) * ((a === 'x' ? b.w : b.d) + r)
        }
    }
    clamp(m, r)
  }
  function spawn(type, placement) {
    let size = placement?.ray ? 1.14 : placement?.battery ? 1.22 : placement?.reaver ? 0.94 : sizes[type],
      m,
      score = -Infinity
    if (placement) {
      m = v(placement.x, 0, placement.z)
      m.y = placement.y ?? level(m) + (type === 1 || type === 4 ? 3.7 : size * 1.39)
      if (type === 5) fx('boss', m)
    } else {
      for (let j = 0; j < 20; j++) {
        let q = v((random() - 0.5) * 39, type === 1 || type === 4 ? 3.7 : 1.39 * size, (random() - 0.5) * 42)
        if (j < 5) q.z = -19 + random() * 4
        if(g.chapel && j<12 && Math.abs(p.x)>12*scale){
          q.x=Math.sign(p.x)*(20+random()*22)
          q.z=random()*16-8
        }
        if(k===1 && world.east && j<7 && p.x>10*scale) {
          q.x=23+random()*11
          q.z=(j%2?1:-1)*(3.6+random()*5)
        }
        if (k === 0 && g.time < 1)
          q.set((queued === 1 ? -1 : 1) * (1.5 + random() * 3), q.y, 5 + random() * 6)
        q.x *= scale
        q.z *= scale
        if (blocks.some((b) => Math.abs(q.x - b.x) < b.w + size && Math.abs(q.z - b.z) < b.d + size)) continue
        if (spans.some((b) => above(b, q, size))) continue
        q.y += level(q)
        let l = dist(p, q),
          s =
            min(l, 16) -
            Math.abs(l - 18) * 0.22 +
            (clear(p, q) ? 5 : 0) +
            (q.clone().sub(p).normalize().dot(aim) > 0 ? 4 : 0) +
            random() * 6
        if (enemies.some((e) => dist(q, e.m) < 3)) s -= 9
        if (s > score) {
          score = s
          m = q
        }
      }
      if (type === 5) {
        // The King enters at the opposite end of the central lane.
        m = v(0, 1.39 * size, p.z >= 0 ? -13 * scale : 13 * scale)
        m.y += level(m)
        fx('boss', m)
      }
      m ??= v(18, 1.39 * size, -20)
    }
    enemies.push({
      patrol: placement?.id,
      ray: placement?.ray,
      nest: placement?.nest,
      reaver: placement?.reaver,
      keeper: placement?.keeper,
      storm: placement?.storm,
      shrike: placement?.shrike,
      battery: placement?.battery,
      helix: placement?.helix,
      perch: placement?.perch,
      deck: placement?.deck,
      type,
      m,
      size: placement?.helix ? 1.12 : placement?.shrike ? 0.98 : placement?.storm ? 1.32 : size,
      warden: k === 9 && type === 5,
      choir: k === 8 && type === 5,
      hp: placement?.ray ? 132 : placement?.reaver
        ? 82
        : placement?.helix
          ? 108
          : placement?.battery
            ? 152
            : placement?.shrike
              ? 78
              : placement?.storm
                ? 112
                : health[type],
      age: 0,
      stride: 0,
      gait: 0,
      strike: 0,
      tell: 0,
      timer: placement?.ray ? .74 : placement?.nest ? 0 : placement?.helix && placement.y ? 0.43 : 1.25 + random(),
      phase: random() * 6,
      flash: 0,
      charge: 0,
      wind: 0,
    })
    // At 24 m/s a runner passes this sentry during the usual idle delay.
    // Keep the full portal and horn windup, and preserve the random stream.
    if (type === 3 && placement?.area === 4 && inCurrent(m)) enemies.at(-1).timer = attackDelay
    fx(placement ? 'alert' : 'spawn', m, type)
  }
  function hurt(n, origin, incoming) {
    if (inv > 0 || g.dashTime > 0 || g.hp <= 0) return
    let a = min(g.armor, Math.ceil(n * 0.55))
    g.armor -= a
    g.hp = max(0, g.hp - n + a)
    g.damageTaken += n
    const dx = incoming ? -incoming.x : origin.x - p.x,
      dz = incoming ? -incoming.z : origin.z - p.z,
      dy = incoming ? -incoming.y : origin.y - (p.y - 0.5)
    const flat = hypot(dx, dz)
    const vertical = flat < 0.01
    const elevation = Math.abs(dy) > flat * 0.48 && (incoming || Math.abs(dy) > 0.94) ? Math.sign(dy) : 0
    const wound = {
      bearing: vertical ? 0 : Math.atan2(dx, -dz),
      vertical,
      elevation,
      life: 0.66,
      armor: a,
      health: n - a,
      broken: a > 0 && !g.armor,
    }
    if (!vertical || elevation) g.wounds.push(wound)
    inv = 0.27
    fx('hurt', origin, n, wound)
  }
  function damage(e, n, weapon = g.weapon, source = p) {
    if (e.hp <= 0) return
    if (e.guard) {
      n *= 0.32
      if (!(e.spark > g.time)) {
        e.spark = g.time + 0.13
        fx('deflect', e.m)
      }
    }
    e.hp -= e.stun > 0 ? n * 1.5 : n
    if(e.surge && !e.surge.radius && (e.surge.damage+=n)>=36 && e.hp>0) daze(e,1.8)
    if (e.nest) breakSilk(e, fx)
    if (e.brace && e.hp > 0 && (e.brace.damage += n) >= 40) daze(e, 1.6)
    e.flash = 0.085
    if (e.age < attackDelay) e.revealed = true
    fx('hit', e.m, e.type, e, n, source)
    if (e.type === 5 && e.hp > 0 && e.hp <= health[5] * 0.5 && !e.enraged) {
      e.enraged = true
      fx('rage', e.m)
      nextPulse = g.time + 0.48
    }
    if (e.hp <= 0) {
      if (e.guard) release(e.guard)
      if (e.ward) release(e, true)
      g.kills++
      if (route) {
        route.dead.add(e.patrol)
        offer(route, e.m, weapon, fx)
        if (e.type === 5) {
          g.clear = true
          route.dawnAt = g.time
          fx('open', p)
        }
      }
      if (weapon === -1) route.mirrorKill = true
      else if (weapon === -4) route.shellKills = (route.shellKills || 0) + 1
      else if (weapon === -2) route.broadsideKills = (route.broadsideKills || 0) + 1
      else if (weapon >= 0) g.byWeapon[weapon]++
      if (weapon === 2 && route?.secrets & 256) {
        g.relicPulse[2] = g.time
        replenish(g, 'armor', 6)
        fx('leech', e.m)
      }
      g.chain = g.time < g.chainEnd ? g.chain + 1 : 1
      g.chainEnd = g.time + 3
      g.peak = max(g.peak, g.chain)
      fx('kill', e.m, e.type, { e, weapon, source })
      const ramRocket = route && e.type === 3
      if (ramRocket || g.kills % 4 === 0) {
        let floor = level(e.m)
        for (const b of spans) if (b.h <= e.m.y && above(b, e.m)) floor = max(floor, b.h)
        loot.push({
          type: !ramRocket && g.hp < 60 ? 'hp' : 'ammo',
          slot: route && (ramRocket || g.hp >= 60) ? salvageSlot(e.type) : 0,
          pos: v(e.m.x, floor + 0.87, e.m.z),
          wait: 0,
          drop: true,
        })
      }
      if (e.warden) route.save?.()
    }
  }
  function waterImpact(m, power) {
    if (route && Math.abs(m.y) < 0.045 && flooded(m.x, m.z) && m.distanceToSquared(p) < 32 ** 2)
      fx('wash', m, power)
  }
  function projectile(o, d, speed, type, power, radius = 0) {
    shots.push({
      m: o.clone(),
      dir: d.clone().normalize().multiplyScalar(speed),
      type,
      power,
      radius,
      life: 5,
    })
  }
  function interceptable(rocket, a) {
    return (
      a.type >= 0 &&
      !a.returned &&
      a.m.distanceToSquared(rocket.m) <= rocket.radius ** 2 &&
      clear(rocket.m, a.m)
    )
  }
  function detonateRocket(b) {
    if (route?.secrets & 512) g.relicPulse[3] = g.time
    if (g.mines.length)
      for (const a of [...g.mines]) {
        if (a.m.distanceTo(b.m) < b.radius && clear(b.m, a.m)) rupture(g, a, 3, clear, damage, fx)
      }
    for (const e of enemies) {
      const power = blastDamage(b, b.m, e, clear)
      if (power) damage(e, power, 3, b.m)
    }
    fx('burst', b.m, -1, b.radius, !!b.caught, b)
    waterImpact(b.m, 2.4)
  }
  function daze(e, time) {
    if (e.type === 3 && !(e.dazed > 0)) {
      fx('buck', e.m, 3)
      e.buck = {
        age: e.age,
        yaw: e.charge > 0 || e.wind > 0
          ? Math.atan2(e.rush.x, e.rush.z)
          : Math.atan2(p.x - e.m.x, p.z - e.m.z),
      }
    }
    if(e.surge) e.surge=null
    if (e.nest) breakSilk(e, fx)
    if (e.ward) release(e)
    e.dazed = time
    e.cut = null
    e.timer = 1.1
    e.wind = e.charge = e.tell = 0
    e.lock = null
    e.volley = e.ports = null
    e.swoop = null
    e.spool = null
    e.brace = null
    e.spit = null
    if (e.fan) e.fan = e.focus = null
    fx('daze', e.m)
  }
  function release(e, burst = false) {
    const ally = e.ward
    e.ward = ally.guard = null
    e.seek = g.time + 1.6
    e.timer = 0.86
    if (burst) {
      daze(ally, 2.4)
      fx('shatterWard', ally.m)
    }
  }
  function tend(e) {
    if (route.silence > g.time && dist(e.m, harp) < 65) {
      if (e.ward) release(e)
      return
    }
    const a = e.ward
    if (a) {
      if (e.m.distanceToSquared(a.m) > 26 * 26 || !clear(e.m, a.m)) release(e)
    } else if (!(e.seek > g.time)) {
      e.seek = g.time + 0.32
      let choice,
        best = -Infinity
      for (const b of enemies) {
        if (b.hp <= 0 || b.type > 3 || b.guard || b.tumble || b.dazed > 0 || b.frozen > 0) continue
        const d = e.m.distanceToSquared(b.m)
        const score = (b.type === 3 ? 650 : b.type === 2 ? 260 : 0) - d
        if (d > 22 * 22 || score <= best || !clear(e.m, b.m)) continue
        best = score
        choice = b
      }
      if (choice) {
        e.ward = choice
        choice.guard = e
        fx('bind', e.m)
      }
    }
  }
  const galley = spans.find((b) => b.ship)
  function broadside() {
    if (!galley) return
    if (!route.fired && g.ground && Math.abs(p.y - galley.h - 1.65) < 0.1 && dist(galley, p) < 3) {
      route.fired = true
      route.volley = { start: g.time, index: 0 }
      route.gunTimes = []
      fx('broadside', p)
    }
    const salvo = route.volley
    if (!salvo || g.time - salvo.start < salvo.index * 0.098) return
    // Paired swivel guns train on exposed targets on their own side.
    route.gunTimes.push(g.time)
    const row = (salvo.index++ - 5) * 4
    for (const s of [-1, 1]) {
      const muzzle = v(galley.x + s * 7.1, 6.69, galley.z + row)
      let victim,
        score = Infinity
      for (const e of enemies) {
        const dx = (e.m.x - muzzle.x) * s,
          dz = Math.abs(e.m.z - muzzle.z)
        if (e.hp <= 0 || dx < 0 || dx > 40 || dz > dx * 0.84 + 4 || e.m.y > 14) continue
        const rank = dz + 0.21 * dx
        if (rank < score && clear(muzzle, e.m)) {
          score = rank
          victim = e
        }
      }
      const d = victim ? victim.m.clone().sub(muzzle).normalize() : v(s, -0.31, 0).normalize()
      const end = victim
        ? victim.m.clone()
        : muzzle.clone().addScaledVector(d, min(40, wall(muzzle, d, 0, 40)))
      fx('cannon', muzzle, end)
      if (victim) damage(victim, 86, -2, muzzle)
    }
    if (salvo.index === 11) route.volley = null
  }
  function shrines() {
    if (route.breath) {
      const a = route.breath,
        age = g.time - a.start
      a.x = breath.x + max(0, age) * breath.speed
      if (
        age >= 0 &&
        !a.spent &&
        Math.abs(p.x - a.x) < 0.81 &&
        Math.abs(p.z - breath.z) < breath.half &&
        p.y < 2.64
      ) {
        hurt(17, v(a.x, 1, breath.z))
        a.spent = true
      }
      if (a.x > breath.end) route.breath = null
    } else if (
      !(route.mask & 16) &&
      !(route.exhale > g.time) &&
      p.x > breath.x - 2 &&
      p.x < breath.end + 7 &&
      Math.abs(p.z - breath.z) < 15
    ) {
      route.breath = { x: breath.x, start: g.time + 1.35 }
      route.exhale = g.time + 5.25
      fx('breath', v(breath.x, 5, breath.z))
    }
    if (Math.abs(p.x - 276) > 23 || route.prisms === 3) return
    for (let i = 0; i < prisms.length; i++) {
      if (route.prisms & (1 << i)) continue
      if (Math.abs(p.z - prisms[i]) > 5.6) continue
      if (g.dashTime <= 0 || Math.abs(p.x - 276) > 1.42 || p.y < 8 || p.y > 16) continue
      route.prisms |= 1 << i
      route.openRoses()
      g.dash = 0
      // Crossing the ring normally happens while Shift is still down.
      // Bank that refill until release or a fresh press, as on Lunarium.
      route.dialHold = g.time + 1.12
      replenish(g, 'armor', 35)
      for (let j = shots.length - 1; j >= 0; j--) {
        const b = shots[j]
        if (b.type >= 0 && p.distanceToSquared(b.m) < 32 * 32) {
          fx('deflect', b.m)
          shots.splice(j, 1)
        }
      }
      fx('prism', p)
    }
  }
  const overhead = g.bells.concat(g.vats, g.lenses, g.gates)
  if(g.chapel)overhead.push(...g.chapel.roses)
  if (route) {
    const { x, y, z } = fossilEye
    g.fossil = { x, y, z, eye: true, center: v(x, y, z), last: -100, bridge: spans.find((b) => b.marrow) }
    if (g.fossil.bridge) overhead.push(g.fossil)
    g.tideClock = { ...tideFace, center: v(tideFace.x, tideFace.y, tideFace.z), last: -100, tide: true }
    if (world.tiles?.get(index(-165, -399))?.landmark === 'Sounding Hall') overhead.push(g.tideClock)
  }
  const terraceHeight = (x, z) => elevation(terrain, x, z)
  function pour() {
    for (const b of g.vats) {
      if (!b.draining || g.time - b.last < b.delay) continue
      b.draining = false
      const impact = v(b.x, b.floor + 0.38, b.z)
      const source = v(b.x, b.y - 1, b.z)
      fx('slag', impact)
      const exposed = (m) => dist(m, b) < spillRadius && m.y < source.y && clear(source, m)
      if (exposed(p)) hurt(22, impact)
      for (const e of enemies) if (e.hp > 0 && exposed(e.m)) damage(e, 185, -5, impact)
    }
  }
  function lensTargets(source) {
    const range = (e) => source.distanceToSquared(e.m)
    return enemies
      .filter((e) => e.hp > 0 && e.age >= attackDelay && range(e) < 26 ** 2 && clear(source, e.m))
      .sort((a, b) => range(a) - range(b))
      .slice(0, 3)
  }
  let nextLensScan = 0
  function strikeFixture(b, weapon = g.weapon) {
    if(b.rose){
      if(!lightRose(g,b))return
      const source=v(b.x,b.y,b.z)
      const targets=lensTargets(source)
      fx('refraction',source,targets.length)
      for(const [i,e] of targets.entries()){
        fx('spectrum',source,e.m.clone(),i)
        damage(e,105,weapon,source)
      }
      return
    }
    if (b.tide) return stopClock(g, fx)
    if (b.eye) return releaseWake(g, fx)
    if (b.shell) {
      if (g.time - b.last < shellCooldown) return
      b.last = g.time
      g.shellUntil = g.time + shellTime
      fx('shellGuard', v(b.x, b.y, b.z))
      return
    }
    if (b.lens) {
      if (g.time - b.last < lensCooldown) return
      b.last = g.time
      const source = v(b.x, b.y, b.z)
      const targets = lensTargets(source)
      b.targets = 0
      nextLensScan = 0
      fx('refraction', source, targets.length)
      for (const [i, e] of targets.entries()) {
        fx('spectrum', source, e.m.clone(), i)
        damage(e, [65, 90, 60, 130][weapon], weapon, source)
      }
      return
    }
    if (b.vat) {
      if (g.time - b.last < pourCooldown) return
      b.last = g.time
      b.draining = true
      fx('unseal', v(b.x, b.y, b.z))
      return
    }
    if (g.time - b.last < tollCooldown) return
    b.last = g.time
    fx('toll', v(b.x, b.y, b.z), b.note)
    for (const e of enemies) {
      if (e.type === 5 || e.hp <= 0 || dist(e.m, b) > 22) continue
      daze(e, 2.4)
    }
  }
  function fire(overshoot, lance = false, kick = false, flux = false) {
    let w = g.weapon
    if (!g.ammo[w]) {
      g.weapon = 0
      return
    }
    g.ammo[w] -= flux ? fluxCost : kick ? 2 : 1
    g.cool = flux ? fluxDelay : kick ? 1.02 : lance ? 0.48 : delay[w]
    if (w === 1) g.cycleDuration = g.cool
    if (lance) {
      g.sparkCharge = 0
      g.sparkQueued = false
      g.lanceShot = g.time
    }
    if (w === 2) {
      // Preserve fractions of a tick across shots in the same burst.
      g.burstIndex = flux ? 0 : nextBurst(g)
      if (g.burstIndex) g.cool -= overshoot
      g.voltShot = g.time
      if (g.ammo[2] === 0) fx('dryCell', p)
      else if (g.ammo[2] <= 20 && g.ammo[2] % 5 === 0) fx('lowCell', p)
    }
    g.cycling = w === 1
    fx('fire', p, w)
    if (w === 3) {
      g.starShot = g.time
      projectile(p, aim, 41, -1, 205, route?.secrets & 512 ? 10.3 : 6.7)
      return
    }
    const killsBefore = g.kills
    let targets = []
    // Rotate the pattern in the plane normal to the shot. One central
    // pellet stays on the crosshair, even for steep aerial shots.
    const spin = w === 1 ? random() * PI * 2 : 0
    const right = w === 1 || w === 2 ? v(aim.z, 0, -aim.x).normalize() : null
    if (right && !right.lengthSq()) right.x = 1
    const up = right && v().crossVectors(aim, right)
    const pellets = kick ? 30 : w === 1 ? 15 : 1
    for (let j = 0; j < pellets; j++) {
      let d = aim.clone()
      if (j) {
        const angle = spin + j * 2.39996323
        const r = pelletRadius(j / (pellets - 1), kick)
        d.addScaledVector(right, cos(angle) * r)
          .addScaledVector(up, sin(angle) * r)
          .normalize()
      } else if (w === 2 && g.burstIndex) {
        const a = random() * 2 * PI,
          r = voltCone(g.burstIndex) * Math.sqrt(random())
        d.addScaledVector(right, cos(a) * r)
          .addScaledVector(up, sin(a) * r)
          .normalize()
      }
      const range = flux ? 32.64 : 58
      let l = min(range, wall(p, d, 0, range), d.y < 0 ? -p.y / d.y : 100),
        target = null
      const line = lance ? [] : null
      let shard,
        owner,
        crystalRange = l
      for (let e of enemies) {
        if (e.hp <= 0) continue
        const sockets = e.fan || e.ports || (e.spit && e.glands)
        if (sockets && !flux) {
          const hit = crystalHit(sockets, p, d, min(l, crystalRange))
          if (hit) {
            crystalRange = hit.t
            shard = hit.a
            owner = e
          }
        }
        let offset = e.m.clone().sub(p),
          t = offset.dot(d)
        if (t < 0 || t > l) continue
        let rad = e.size * (e.type === 3 ? 1.26 : 1.04)
        let miss = offset.lengthSq() - t * t
        if (e.battery && miss >= rad * rad) {
          // The raised cannon extends above the carapace.
          offset.y += 2.06
          t = offset.dot(d)
          if (t < 0 || t > l) continue
          miss = offset.lengthSq() - t * t
          rad = 0.92
        }
        if (miss < rad * rad) {
          if (lance) {
            line.push({ e, t })
            continue
          }
          l = t
          target = e
        }
      }
      if (lance) {
        line.sort((a, b) => a.t - b.t)
        if (line.length >= 4) l = line[3].t
      }
      if (flux) {
        plantFlux(g, l, fx)
        fx('trace', g.flux.m, 2)
        return
      }
      let bell
      for (const b of overhead) {
        const t = strikeTime(b, p, d, l)
        if (t < l) {
          l = t
          bell = b
          target = null
        }
      }
      if (shard && crystalRange < l) {
        l = crystalRange
        bell = target = null
      } else shard = null
      const mine = g.mines.length && firstMine(g.mines, p, d, l)
      if (mine) {
        rupture(g, mine.a, w, clear, damage, fx)
        l = mine.near
        target = null
      } else if (shard && owner.spit) {
        shard.broken = true
        shard.punctured = owner.age
        fx('puncture', shard.m.clone(), 2)
        damage(owner, 32, w, shard.m)
        if (owner.hp > 0 && owner.glands.every((a) => a.broken)) {
          owner.timer = 1.5
          owner.single = true
          daze(owner, 1.1)
        }
      } else if (shard && owner.ports) {
        breakPort(owner, shard, fx)
        damage(owner, 25, w, shard.m)
      } else if (shard) {
        shard.broken = true
        fx('splinter', shard.m)
        fx('arc', shard.m, owner.m.clone())
        damage(owner, 30, w, shard.m)
      } else if (bell) strikeFixture(bell)
      else if (route && !mine && !target) discharge(g, screenAt(g, p, d, l, rayBox), w, clear, damage, fx)
      let end = p.clone().addScaledVector(d, l)
      if (!target && !bell && !mine && !shard && (j === 0 || j % 6 === 0))
        waterImpact(end, lance ? 1.55 : w === 1 ? (j === 0 ? 1.24 : 0.68) : 0.85)
      if (target) targets.push(target)
      if (lance) {
        for (const { e, t } of line) {
          if (t > l || targets.length === 4) break
          targets.push(e)
          fx('pierced', e.m)
        }
        fx('pierce', end, w)
      } else if (j % 3 === 0) fx('trace', end, w)
    }
    if (w === 0 && !lance && targets.length && g.sparkCharge < 5) {
      if (++g.sparkCharge === 5) fx('sparkReady', p)
    }
    for (let e of targets) damage(e, lance ? 95 : [25, 12, 17][w])
    // A lethal primary shell kicks the action open early. All four cues,
    // the moving breech and the crosshair share this cycle duration.
    if (w === 1 && !kick && g.kills > killsBefore) g.cool = g.cycleDuration = 0.5
    if (w === 1 && targets.length > 1) {
      for (let i = 0; i < targets.length; i++) {
        const e = targets[i]
        if (e.vault && targets.indexOf(e) < i) breakVault(e, p, fx)
      }
    }
    if (!targets.length || !(route?.secrets & (64 << w))) return
    if (w === 0) {
      const first = targets[0]
      let next,
        closest = 12
      for (const other of enemies) {
        if (targets.includes(other) || other.hp <= 0) continue
        const range = other.m.distanceTo(first.m)
        if (range < closest && clear(first.m, other.m)) {
          next = other
          closest = range
        }
      }
      if (next) {
        fx('arc', first.m, next.m)
        g.relicPulse[0] = g.time
        damage(next, 18)
      }
    }
    if (w === 1)
      for (const e of new Set(targets)) {
        if (e.hp > 0 && e.type !== 5) {
          e.frozen = 0.57
          if (e.fan) e.fan = e.focus = null
          e.spit = null
          e.cut = null
          e.spool = null
          if (e.shrike) {
            e.swoop = null
            e.tell = 0
            e.timer = 1.1
          }
          if (e.ward) release(e)
          e.lock = null
          e.volley = e.ports = null
          e.wind = e.charge = e.tell = 0
          e.timer = max(0.31, e.timer)
          fx('freeze', e.m)
          g.relicPulse[1] = g.time
        }
      }
  }
  // Route around blocked sight lines via visible corners.
  function chase(e) {
    let { m, size } = e,
      rad = size * 0.73 - 0.001
    let a = v(m.x, 0.46, m.z),
      b = v(p.x, 0.46, p.z)
    if (route) return route.steer(m)
    // Collision leaves a monster exactly tangent to a wall. Use a millimetre
    // of clearance in the trace, and move only the virtual destination
    // outside the footprint when the narrower player hugs the other face.
    for (const box of blocks) {
      if (box.open || !above(box, b, rad + .01)) continue
      const dx = b.x - box.x, dz = b.z - box.z
      if (box.w - Math.abs(dx) < box.d - Math.abs(dz))
        b.x = box.x + Math.sign(dx || 1) * (box.w + rad + .01)
      else b.z = box.z + Math.sign(dz || 1) * (box.d + rad + .01)
    }
    if (clear(a, b, rad)) return b.sub(a).normalize()
    if (!e.way || dist(m, e.way) < 0.25 || e.next < g.time) {
      let goals = [b],
        cost = [0],
        seen = new Set()
      for (let box of blocks)
        for (let s of [-1, 1])
          for (let t of [-1, 1])
            goals.push(v(box.x + s * (box.w + rad + 0.16), 0.46, box.z + t * (box.d + rad + 0.16)))
      e.way = b
      e.next = g.time + 0.48
      while (true) {
        let i = -1
        for (let j = 0; j < cost.length; j++) if (!seen.has(j) && cost[j] < (cost[i] ?? Infinity)) i = j
        if (i < 0) break
        seen.add(i)
        if (clear(a, goals[i], rad)) {
          e.way = goals[i]
          break
        }
        for (let j = 1; j < goals.length; j++) {
          let l = dist(goals[i], goals[j]) + cost[i]
          if (l < (cost[j] ?? Infinity) && clear(goals[i], goals[j], rad)) cost[j] = l
        }
      }
    }
    return e.way.clone().sub(a).normalize()
  }
  // A gallery archer drifts to the lip for a clear shot. It never tracks after drawing.
  function archer(e, dt) {
    const { perch: b, m } = e
    if (e.lock) {
      e.tell = 1 - Math.max(0, e.timer) / bowDraw
        if (e.ports) {
          windBow(e)
          for (const port of e.ports)
            if (port.lead && !port.broken) cueWing(port.lead, e.timer + port.lead.flight, g, fx)
        }
      if (e.timer <= 0) {
        for (const target of e.volley || [e.lock]) {
          projectile(m, target.clone().sub(m), lanceSpeed, 4, target === e.lock ? 24 : 14)
          shots[shots.length - 1].lance = true
          const port = e.ports?.find((a) => a.target === target)
          if (port?.lead) shots[shots.length - 1].intercept = port.lead
        }
        fx('loose', m, e.volley?.length || 1)
        e.strike = 1
        e.lock = null
        e.volley = e.ports = null
        e.tell = 0
        e.timer = 1.77
        e.phase += PI
      }
      return
    }
    if (b.emberline && bankFlight(e, p, dt, fx)) return
    if (!e.below) {
      const flank = sin(e.phase) > 0 ? 1 : -1
      const x = b.x + flank * Math.min(6, b.w * 0.32)
      const z = b.z + (p.z >= b.z ? 1 : -1) * (b.d + 2)
      m.x += Math.max(-5 * dt, Math.min(5 * dt, x - m.x))
      m.z += Math.max(-6 * dt, Math.min(6 * dt, z - m.z))
      m.y += dt * 3 * (b.h + 3.45 + 0.53 * sin(e.age * 2) - m.y)
    }
    if (e.timer <= 0 && m.distanceToSquared(p) < 60 * 60 && clear(m, p)) {
      e.lock = p.clone()
      e.lock.y -= 0.42
      if (b.wing || e.below) armBow(e, m.distanceTo(p))
      const lead = (b.pass || b.lanes) && leadRunner(e, g, clear)
      e.timer = bowDraw
      fx('draw', m, lead ? 1 : 0)
    }
  }
  function enemy(e, dt) {
    let { m, type: t, size } = e
    e.flash -= dt
    e.strike = max(0, e.strike - 4 * dt)
    if (t === 0 && !e.reaver) {
      e.swipeETA = Infinity
      e.approach = 0
    }
    e.age += dt
    if (e.tumble) {
      e.frozen = max(0, (e.frozen || 0) - dt)
      return tumbleStep(e, dt, spans, level, move, daze, fx)
    }
    if (e.dazed > 0) {
      if (e.recoil) {
        const a = e.recoil,
          next = m.clone().addScaledVector(a.dir, (dt * 30 * a.left) / 0.25)
        if (clear(m, next, 0.63) && next.y > level(next) + 0.75) m.copy(next)
        a.left -= dt
        if (a.left <= 0) e.recoil = null
      }
      e.dazed -= dt
      e.gait = 0
      return
    }
    if (e.frozen > 0) {
      e.frozen -= dt
      return
    }
    e.timer -= dt
    if (e.age > (e.nextCall ?? 3) && dist(m, p) < 19) {
      fx('snarl', m, t)
      e.nextCall = e.age + 4.3 + Math.abs(sin(e.phase || 0)) * 3
    }
    if (e.age < attackDelay) return
    if(e.ray) return surgeStep(e,g,dt,previousFeet,wall,clear,hurt,fx)
    if (e.nest) return weave(e, g, dt, previousFeet, clear, hurt, fx)
    if (e.cut) return cleave(e, p, dt, clear, hurt, fx)
    if (e.recover > 0) {
      e.recover -= dt
      return
    }
    if (e.sweep) {
      sweepStep(e, p, dt, wall, hurt, fx)
      return
    }
    if (e.perch) return archer(e, dt)
    if (e.helix) return orbit(e, g, dt, level, clear, move, fx)
    if (e.vault) {
      const { x, y, z } = m
      const a = e.vault
      vaultStep(e, p, dt, clear, fx, hurt)
      if (a.gap && (a.deck.storm || a.deck.rainrunner)) shearRain(g, m, x, y, z, dt, fx)
      return
    }
    if (
      route &&
      t === 0 &&
      (!e.deck || e.deck.terrace) &&
      m.x >= 258 &&
      m.x <= 294 &&
      Math.abs(m.z + 234) <= 30
    )
      e.deck = roseTerrace(m, p)
    if (route && t === 0 && (!e.deck || e.deck.fossil) && m.x < -191) e.deck = fossilTerrace(m, p)
    if (route && t === 0 && (!e.deck || e.deck.stair) && m.x < -326) e.deck=stairBank(m,p)
    if (route && t === 0 && (!e.deck || e.deck.bank) && m.x < -270) e.deck=reefBank(m,p)
    const nearMarrow =
      route &&
      t === 0 &&
      Math.abs(p.z + 252) < 3.45 &&
      Math.abs(p.x + 167.5) < 18.95 &&
      Math.abs(m.z + 252) < 18 &&
      Math.abs(m.x + 167.5) < 32
    if (route && t === 0 && !e.deck && p.y > 8.4 && (nearMarrow || dist(m, p) < 20) && m.y < 15) {
      const ledge = spans.find(
        (b) =>
          (b.foundry || b.petal || b.marrow || b.storm || b.choir || b.skiff
            ? m.y < b.bottom
            : p.y > 15.9 &&
              (b.flywheel || (m.y < 13.4 && (b.walk || b.tailrace || b.corona || b.skyglass)))) &&
          above(b, p, 0.43) &&
          p.y >= b.h + 1.58,
      )
      if (
        ledge &&
        (!ledge.flywheel || !(route.nextClimb > g.time)) &&
        (!ledge.foundry || !(route.loftClimb > g.time)) &&
        (!ledge.petal || !(route.roseClimb > g.time)) &&
        (!ledge.marrow || !(route.marrowClimb > g.time)) &&
        (!ledge.storm || !(route.rainClimb > g.time)) &&
        (!ledge.skiff || !(route.finClimb > g.time)) &&
        (!ledge.choir || !(route.reefClimb > g.time)) &&
        approachVault(e, p, ledge, dt, level, clear, move, fx, enemies)
      ) {
        if (ledge.flywheel && e.vault) route.nextClimb = g.time + 0.74
        if (ledge.foundry && e.vault) route.loftClimb = g.time + 0.47
        if (ledge.petal && e.vault) route.roseClimb = g.time + 0.55
        if (ledge.marrow && e.vault) route.marrowClimb = g.time + 0.51
        if (ledge.storm && e.vault) route.rainClimb = g.time + 0.68
        if (ledge.skiff && e.vault) route.finClimb = g.time + 0.54
        if (ledge.choir && e.vault) route.reefClimb = g.time + 0.52
        return
      }
    } else e.runup = null
    if (e.shrike) return hunt(e, p, dt, route, level, clear, move, hurt, daze, fx, g.dashTime > 0)
    if (e.leap) {
      const a = e.leap,
        u = min(1, (g.time - a.start) / 0.86)
      // First gain height beyond the edge, then vault onto the deck.
      m.lerpVectors(a.from, a.to, max(0, (u - 0.48) / 0.52))
      m.y = a.from.y + (a.to.y - a.from.y) * u + 4.4 * 4 * u * (1 - u)
      if (u >= 1) {
        e.leap = null
        e.deck = a.deck
      }
      return
    }
    const deck = spans.find(
      (b) =>
        !b.petal &&
        !b.skiff &&
        !b.marrow &&
        !(t === 0 && (b.foundry || b.storm || b.choir)) &&
        !b.flywheel &&
        !b.skyglass &&
        !b.walk &&
        !b.tailrace &&
        !b.corona &&
        above(b, p, 0.434) &&
        p.y >= b.h + 1.64,
    )
    let l = dist(m, p),
      dir = p.clone().sub(m).normalize(),
      fly = e.warden || e.choir || t === 1 || t === 4,
      visible = clear(m, p)
    e.tell = t === 3 ? max(0, e.wind / wind) : visible && t !== 0 ? max(0, 1 - e.timer / 0.43) : 0
    if (t === 4 && !e.keeper && conjure(e, p, visible, clear, projectile, fx)) return
    let forward = v(dir.x, 0, dir.z).normalize(),
      side = v(-forward.z, 0, forward.x)
    let motion = forward.clone(),
      speed = [runSpeed, 4.7, 3.8, 3.2, 4.35, 3.6][t]
    if (fly) {
      if (route && !visible && !e.warden && !e.ward && turnEdge(e, p, dt, route, level, clear, move)) return
      m.y +=
        dt *
        (max((e.warden ? 5.8 : e.storm ? 6.7 : e.choir ? 4.71 : 3.35) + level(m), p.y + 1) +
          0.67 * sin(e.age * 2 + e.phase) -
          m.y) *
        2
      if (e.evade > 0) {
        e.evade -= dt
        motion.copy(side).multiplyScalar(e.flank)
        speed = t === 1 ? 10 : 7
      } else if (visible)
        motion.multiplyScalar(l > 15 ? 1 : l < 8 ? -0.8 : 0).addScaledVector(side, sin(e.phase + e.age * 1.6))
    } else if (!visible || !clear(v(m.x, 0.44, m.z), v(p.x, 0.44, p.z), size * 0.73)) motion = chase(e)
    if (!visible && fly) motion = route ? route.steer(m) : chase(e)
    if (
      e.deck?.walk ||
      e.deck?.tailrace ||
      e.deck?.corona ||
      e.deck?.flywheel ||
      e.deck?.skyglass ||
      e.deck?.foundry ||
      e.deck?.petal ||
      e.deck?.skiff ||
      e.deck?.storm ||
      e.deck?.choir ||
      e.deck?.marrow
    ) {
      if (!above(e.deck, m, 1e-7))
        e.deck = spans.find(
          (b) =>
            (b.walk || b.tailrace || b.corona || b.flywheel || b.skyglass || b.foundry) && above(b, m, 1e-7),
        )
      if (e.deck && !visible && p.y < e.deck.bottom) {
        // Leave via the outside edge, away from the crosswalk joint.
        if (e.deck.marrow) {
          // Both long edges through the parapet are walled in.
          // Leave from the bank on the player's side.
          motion.set(p.x < -162 ? -1 : 1, 0, Math.max(-1, Math.min(1, -252 - m.z))).normalize()
        } else if (e.deck.d > e.deck.w) {
          const joint = e.deck.walk && e.deck.x === 30 && Math.abs(m.z - 90) < 6
          motion.set(joint ? -1 : Math.sign(e.deck.x), 0, 0)
        }
        // Pick a lip relative to the slab. Tracking the player's exact Z
        // would reverse direction every frame directly over their head.
        else motion.set(0, 0, p.z > e.deck.z ? 1 : -1)
      }
    }
    if (e.battery) {
      speed = 3.45
      e.tell = 0
      if (e.brace) {
        speed = 0
        e.brace.left -= dt
        e.tell = min(1, 1 - e.brace.left / 0.92)
        if (e.brace.left <= 0) {
          const shell = lob(e, g, spans, level, clear)
          if (shell) {
            g.shells.push(shell)
            fx('salute', shell.start)
            e.strike = 1
          }
          e.timer = shell ? 3.6 : 1.18
          e.brace = null
          e.tell = 0
        }
      } else if (visible && l < 49) {
        motion
          .copy(forward)
          .multiplyScalar(l < 12 ? -0.82 : l > 28 ? 1 : 0)
          .addScaledVector(side, 0.4 * sin(e.age))
        if (e.timer <= 0) {
          e.brace = { left: 0.92, damage: 0 }
          fx('brace', m)
        }
      }
    } else if (e.storm) {
      speed = 3.65
      if (visible) {
        const range = m.distanceTo(p)
        motion
          .copy(forward)
          .multiplyScalar(l < 14 ? -0.82 : l > 23 ? 1 : 0)
          .addScaledVector(side, 0.68 * sin(e.age * 1.27))
        e.tell = range < 36 ? min(1, max(0, 1 - e.timer / 0.94)) : 0
        if (e.timer <= 0 && range < 36) {
          layMines(g, e, fx)
          e.tell = 0
        }
      }
    } else if (e.keeper) {
      tend(e)
      if (e.ward) {
        e.tell = 0
        e.timer = 1
        const ally = e.ward.m
        motion.set(ally.x - m.x, 0, ally.z - m.z).normalize()
        motion
          .multiplyScalar(Math.min(1, (dist(ally, m) - 9) / 4))
          .addScaledVector(side, 0.62 * sin(e.age * 1.7))
        if (l < 8) motion.addScaledVector(forward, -0.82)
        speed = 6.1
      } else if (visible && e.timer <= 0) {
        projectile(m, dir, 18, 4, 11)
        e.timer = 1.65
        e.strike = 1
        fx('cast', m, t)
      }
    } else if (e.reaver && visible && Math.abs(p.y - m.y) < 1.86) {
      if (l < 3.12 && e.timer <= 0) {
        e.cut = { dir: forward, left: windup }
        fx('unsheathe', m)
        return
      }
      const flank = e.patrol % 2 ? 1 : -1
      // Pursuit handles the run-up on narrow decks. Hold at blade
      // range during cooldown instead of walking through the player.
      if (e.deck) {
        if (l < 2.64) speed = 0
      } else if (l < 15 && l > 4.5) {
        motion.addScaledVector(side, flank * 0.69).normalize()
        speed = 7.6
      } else if (l < 3.1) {
        motion.copy(side).multiplyScalar(flank * 0.65)
        if (l < 2.1) motion.addScaledVector(forward, -0.7)
      }
    } else if (t === 0) {
      if (!e.reaver) {
        const eta = visible ? swipeTime(e, g, l) : Infinity
        e.swipeETA = eta
        e.approach = max(0, 1 - eta / 0.087)
        // A short intake before the shoulder rises. Never queue impact
        // here, since a sidestep or stun may still break the attack.
        if (eta <= swipeLead && eta > 0.045 && !(e.breathUntil > g.time)) {
          fx('inhale', m, -(e.swipeSide || 1))
          e.breathUntil = g.time + 0.57
        }
      }
      if (l < swipeReach && visible && Math.abs(p.y - m.y) < 1.9) {
        speed = 0
        if (e.timer <= 0) {
          e.strike = 1
          e.swipeSide = -(e.swipeSide || 1)
          e.lastSwipe = e.age
          e.swipeETA = Infinity
          if (!e.reaver) fx('talons', m, e.swipeSide)
          hurt(10, m)
          e.timer = 0.91
        }
      }
    } else if (t === 3) {
      if (e.stun > 0) {
        e.stun -= dt
        speed = 0
        if (e.skid > 0) {
          const before = e.skid
          e.skid = max(0, before - dt)
          // Integrate a braking slide through ordinary solid collision.
          motion.copy(e.rush).negate()
          speed = (6 * (before ** 2 - e.skid ** 2)) / (0.32 ** 2 * dt)
        }
      } else if (e.wind > 0) {
        e.wind -= dt
        speed = 0
        if (e.wind <= 0) {
          e.charge = e.runTime
          if (route) fx('stampede', m)
          e.strike = 0.72
        }
      } else if (e.charge > 0) {
        e.charge -= dt
        motion = e.rush.clone()
        speed = pace
        if (l < ramReach && Math.abs(p.y - m.y) < verticalReach && visible) {
          // A head-on clash must happen near the start of a dash. A
          // glancing dodge leaves the Ram committed to its original lane.
          const frontal =
            vel.x * e.rush.x + vel.z * e.rush.z < -27 && (p.x - m.x) * e.rush.x + (p.z - m.z) * e.rush.z > 0
          if (route && g.dashTime >= 0.075 && frontal) {
            e.stun = 1.36
            e.skid = 0.32
            e.charge = 0
            speed = 0
            // Transfer forward momentum without cutting dash protection.
            vel.x *= 0.18
            vel.z *= 0.18
            fx('clash', m)
          } else if (!route || g.dashTime <= 0) {
            hurt(23, m)
            e.charge = 0
          }
        }
      } else if (
        visible &&
        l < (route ? run - 1 : 18) &&
        e.timer <= 0 &&
        (!route || (!e.deck && Math.abs(p.y - level(p) - 1.65) < 3))
      ) {
        lane(e, forward, vel, l, wall, !!route)
        speed = 0
        if (!route)
          for (const [a, bound] of [
            ['x', forward.x>0?east:west],
            ['z', forward.z < 0 ? north : 24 * scale],
          ]) {
            if (Math.abs(forward[a]) > 0.001)
              e.distance = min(
                e.distance,
                ((bound - size * 0.73) * Math.sign(forward[a]) - m[a]) / forward[a],
              )
          }
        e.timer = 3.35
        fx('warn', m)
      }
    } else if (e.warden) {
      // Alternating shutter volleys close toward the aim point, then fan apart again.
      if (visible && e.timer <= 0) {
        if (e.salvo && e.salvo >= (e.nextSweep ?? 1)) {
          e.nextSweep = e.salvo + (e.enraged ? 1 : 2)
          beginSweep(e, p, fx)
          sweepStep(e, p, 0, wall, hurt, fx)
          return
        }
        e.strike = 1
        e.salvo = (e.salvo || 0) + 1
        e.flank = e.salvo % 2 ? 1 : -1
        e.evade = 0.86
        const advance = vel.clone().multiplyScalar(min(0.44, l / 36))
        advance.y = 0
        const center = p.clone().add(advance)
        for (let j = 0; j < 12; j++) {
          const a = (j * PI) / 6 + e.salvo * 0.41
          const rim = side.clone().multiplyScalar(cos(a))
          rim.y = sin(a)
          const start = m.clone().addScaledVector(rim, 3.2)
          const end = center.clone().addScaledVector(rim, -(e.enraged ? 2.45 : 3.64))
          projectile(start, end.sub(start), e.enraged ? 21 : 17, 4, 10)
        }
        const range = center.distanceTo(m)
        const boltSpeed = 25
        projectile(m, center.sub(m), boltSpeed, 5, 14)
        e.timer = e.enraged ? 1.12 : 1.75
        // On the long balcony the faster central bolt can arrive on the
        // same tick as the following sweep. Leave a second jump window.
        if (e.salvo >= (e.nextSweep ?? 1))
          e.timer = max(e.timer, range / boltSpeed + 0.9 - centerDelay(e))
        fx('cast', m, t)
      }
    } else if (e.choir) {
      if (visible && e.timer <= 0) {
        e.strike = 1
        e.salvo = (e.salvo || 0) + 1
        const flank = e.salvo % 2 ? 1 : -1
        e.flank = flank
        e.evade = 0.66
        for (let j = -2; j <= 2; j++) {
          const start = m.clone().addScaledVector(side, j * 1.52)
          const target = p.clone().addScaledVector(side, -j * 1.6 + flank * 0.87)
          projectile(start, target.sub(start), e.enraged ? 20 : 16, 1, 11)
        }
        e.timer = e.enraged ? 0.87 : 1.55
        fx('cast', m, t)
      }
    } else {
      if (route && t === 2 && !e.single && e.timer <= 0.43 && visible && e.spit == null) {
        let live = 0
        for (const other of enemies)
          if (other.spit && other.hp > 0) for (const gland of other.glands) if (!gland.broken) live++
        for (const b of shots) if (b.fork && !b.returned) live++
        e.spit = live < 6 && splitSpit(g, e, side, spans, level, clear)
        if (e.spit) fx('primeVenom', m, t)
      }
      if (e.spit) {
        speed = 0
        e.tell = min(1, max(0, 1 - e.timer / 0.43))
        trackGlands(e)
      } else if (t === 2 && visible && l < 12) speed = 0
      if (t === 5 && l < 4 && visible && Math.abs(p.y - m.y) < 3.3) hurt(16, m)
      if (e.timer <= 0 && (visible || e.spit)) {
        e.strike = 1
        let n = t === 5 ? 9 : 1
        if (route && t === 2) {
          if (e.spit) {
            for (let i = 0; i < 2; i++) if (!e.glands[i].broken) shots.push(e.spit[i])
            n = 0
          }
          e.spit = null
          e.single = n === 0
        }
        for (let j = 0; j < n; j++) {
          let d = dir.clone().applyAxisAngle(v(0, 1, 0), (j - (n - 1) / 2) * 0.154)
          projectile(m, d, t === 1 ? 15 : t === 2 ? 11 : 12, t, t === 2 ? 16 : 9, t === 2 ? 3 : 0)
        }
        if (t === 1) {
          e.flank = sin(e.phase) > 0 ? 1 : -1
          e.phase += PI
          e.evade = t === 1 ? 0.71 : 1.04
          m.y += 0.45
        }
        e.timer = t === 5 ? (e.hp < 800 ? 0.79 : 1.35) : 1.83 + random() * 0.72
        fx(n === 0 ? 'fork' : 'cast', m, t)
      }
    }
    // Keep both stingers on their committed firing line through the windup.
    if (e.spit) {
      e.gait = 0
      return
    }
    // Board the long galley from the beam. A pursuer under the keel first
    // clears the gunwale, then leaps back toward the player.
    const ship = deck?.ship ? deck : e.deck?.ship ? e.deck : null
    if (ship && Math.abs(m.z - ship.z) < ship.d - 0.9) {
      const dx = m.x - ship.x,
        side = Math.sign(dx) || e.flank || 1
      if (
        deck === ship &&
        !e.deck &&
        Math.abs(dx) < ship.w + 3.5 &&
        m.y < ship.h &&
        !(e.charge > 0 || e.wind > 0)
      ) {
        if (Math.abs(dx) < ship.w + size * 0.81 || fly) {
          motion.set(side, 0, 0)
          speed = 6.5
        } else {
          e.leap = {
            deck: ship,
            from: m.clone(),
            to: v(ship.x + side * 3.8, ship.h + 1.39 * size, m.z),
            start: g.time,
          }
          e.charge = e.wind = 0
          return
        }
      } else if (e.deck === ship && p.y < ship.bottom && !visible) {
        motion.set(side, 0, 0)
      }
    }
    if (e.deck?.ship && !above(e.deck, m)) e.deck = null
    if (
      deck &&
      !(e.charge > 0 || e.wind > 0) &&
      !deck.ship &&
      !fly &&
      !e.deck &&
      Math.abs(m.x - deck.x) < deck.w &&
      Math.abs(m.z - deck.z) < (deck.crown ? deck.d + 1.4 : 4.4)
    ) {
      const sign = m.z > deck.z ? 1 : -1
      if (Math.abs(m.z - deck.z) < deck.d + size * 0.81) {
        motion.set(0, 0, sign)
        speed = 5
      } else {
        e.leap = { deck, from: m.clone(), to: v(m.x, deck.h + 1.39 * size, deck.z), start: g.time }
        e.charge = e.wind = 0
        return
      }
    }
    const upper =
      t === 0 &&
      e.deck &&
      acrossDeck?.(
        e,
        p,
        motion,
        clear,
        fx,
        route.fired,
        (e.deck.flywheel && route.nextClimb > g.time) ||
          ((e.deck.skiff || e.deck.stair) && route.finClimb > g.time) ||
          ((e.deck.choir || e.deck.bank) && route.reefClimb > g.time) ||
          ((e.deck.storm || e.deck.rainrunner) && route.rainClimb > g.time) ||
          ((e.deck.petal || (e.deck.terrace && !e.deck.fossil)) && route.roseClimb > g.time) ||
          ((e.deck.marrow || e.deck.fossil) && route.marrowClimb > g.time),
        neighbors,
      )
    if (e.vault) {
      if (e.deck.flywheel) route.nextClimb = g.time + 0.74
      if (e.deck.skiff || e.deck.stair) route.finClimb = g.time + 0.54
      if (e.deck.choir || e.deck.bank) route.reefClimb = g.time + 0.52
      if (e.deck.storm || e.deck.rainrunner) route.rainClimb = g.time + 0.68
      if (e.deck.marrow || e.deck.fossil) route.marrowClimb = g.time + 0.51
      else if (e.deck.petal || e.deck.terrace) route.roseClimb = g.time + 0.55
      return
    }
    let dv = motion.multiplyScalar(speed * dt)
    const direct = upper && dv.clone()
    for (let other of e.type === 5 ? enemies : neighbors)
      if (other !== e && Math.abs(m.y - other.m.y) < 2) {
        const x = m.x - other.m.x,
          z = m.z - other.m.z
        const gap = (size + other.size) * (route && t === 0 ? 1.19 : 0.9)
        const d2 = x * x + z * z
        if (d2 >= gap * gap || d2 < 0.000001) continue
        if (route && t === 3 && (e.wind > 0 || speed === pace)) {
          if (
            speed === pace &&
            other.type === 0 &&
            !other.deck &&
            !other.vault &&
            !other.leap &&
            !(other.dazed > 0) &&
            clear(m, other.m)
          ) {
            const sign = Math.sign(e.rush.x * z - e.rush.z * x) || 1
            daze(other, 0.55)
            other.recoil = { dir: v(e.rush.z * sign, 0, -e.rush.x * sign), left: 0.18 }
          }
          continue
        }
        const d = Math.sqrt(d2)
        const push = ((gap - d) * dt * (route && t === 0 ? 10 : 7)) / d
        dv.x += x * push
        dv.z += z * push
      }
    if (upper) {
      const next = m.clone().add(dv)
      let safe = false
      for (const b of upper.keys())
        if (above(b, next)) {
          safe = true
          break
        }
      if (!safe) dv.copy(direct)
    }
    let ox = m.x,
      oz = m.z
    if (e.deck?.rotor && !fly) carry(m, dt)
    move(m, dv, size * 0.73, fly ? m.y - 0.6 : e.deck?.h || 0)
    const distance = hypot(m.x - ox, m.z - oz)
    if (t === 3 && speed === pace) e.distance = max(0, e.distance - distance)
    if (
      t === 3 &&
      e.charge > 0 &&
      speed === pace &&
      (m.x - ox) * e.rush.x + (m.z - oz) * e.rush.z < dt * 28
    ) {
      e.charge = 0
      e.stun = 1.36
      const b = world.fracture
      if (
        b &&
        !b.open &&
        Math.abs(m.x - b.x) <= b.w + size * 0.73 + 0.002 &&
        Math.abs(m.z - b.z) < b.d &&
        e.rush.x * (m.x - b.x) < 0
      )
        route.breach(Math.sign(e.rush.x), 'Ram', m.y, m.z)
      fx('crash', m)
    }
    const previousStride = e.stride
    e.stride += min((distance * 1.92) / size, dt * 22)
    e.gait += (min(1, distance / (dt * 3)) - e.gait) * min(1, dt * 15)
    if (fly) {
      m.y = max(m.y, level(m) + 1.4)
      for (const b of spans)
        if (above(b, m)) {
          if (m.y > b.h) m.y = max(m.y, b.h + 0.61)
          else m.y = min(m.y, b.bottom - 0.61)
        }
    } else {
      if (e.deck && !above(e.deck, m)) e.deck = spans.find((b) => b.h === e.deck.h && above(b, m, 1e-7))
      const floor = (e.deck?.h ?? level(m)) + 1.39 * size
      // A Ram can descend a ramp at over 22 m/s vertically. Keep its
      // feet planted during a rush, retaining the fall limit off ledges.
      const running =
        t === 3 && (speed === pace || e.skid > 0) && !e.deck && m.y - floor <= distance + 1e-6
      m.y = spans.length && !running ? max(floor, m.y - dt * 14) : floor
      if (
        route &&
        !e.deck &&
        m.y <= 1.39 * size + 0.01 &&
        m.distanceToSquared(p) < 23 ** 2 &&
        Math.floor(previousStride / PI) !== Math.floor(e.stride / PI) &&
        flooded(m.x, m.z)
      ) {
        const side = Math.floor(e.stride / PI) % 2 ? 1 : -1
        const rushing = t === 3 && e.charge > 0
        const offset = (side * (rushing ? 1.26 : t === 3 ? 0.79 : 0.47) * size) / max(0.001, distance)
        for (let i = 0; i < (rushing ? 2 : 1); i++) {
          const d = i ? -offset : offset
          const x = m.x + (m.z - oz) * d,
            z = m.z - (m.x - ox) * d
          if (flooded(x, z) && level({ x, z }) < 0.04)
            fx('wash', v(x, 0, z), rushing ? 1.38 : t === 3 ? 0.82 : 0.55, rushing ? 'charge' : 'foot')
        }
      }
    }
  }
  function carry(m, dt) {
    const x = m.x - crown.x,
      z = m.z - crown.z
    if (x * x + z * z > crown.r * crown.r) return
    const a = dt * crown.rate
    m.x = crown.x + x * cos(a) - z * sin(a)
    m.z = crown.z + x * sin(a) + z * cos(a)
  }
  const activeNeighborhood = []
  const previousFeet = v()
  let neighbors = enemies
  g.step = (dt, input) => {
    if (g.hp <= 0 || g.done) return
    g.time += dt
    previousFeet.copy(p)
    route?.lowerGates()
    for (let i = g.wounds.length - 1; i >= 0; i--) if ((g.wounds[i].life -= dt) <= 0) g.wounds.splice(i, 1)
    inv -= dt
    g.overdrive = max(0, g.overdrive - dt)
    g.dash -= dt * (g.overdrive ? 2 : 1)
    g.dashTime -= dt
    const before = g.cool
    g.cool -= dt * (g.overdrive ? 1.6 : 1)
    if (g.cycling) {
      if (g.weapon !== 1) g.cycling = false
      else {
        const cue = (portion, name) => {
          const threshold = (g.cycleDuration || delay[1]) * (1 - portion)
          if (before > threshold && g.cool <= threshold) fx(name, p)
        }
        cue(0.19, 'unlatch')
        cue(0.34, 'eject')
        cue(0.65, 'chamber')
        cue(0.86, 'latch')
        if (g.cool <= 0) g.cycling = false
      }
    }
    padDelay -= dt
    let { yaw, pitch, x, z, jump, dash, shoot } = input
    const shot = input.trigger || input
    aim.set(-sin(shot.yaw) * cos(shot.pitch), sin(shot.pitch), -cos(shot.yaw) * cos(shot.pitch))
    let wish = v(cos(yaw) * x + sin(yaw) * z, 0, -sin(yaw) * x + cos(yaw) * z).normalize()
    const tap = (jump && !previousJump) || input.jumpTap
    jumpRequest = tap ? 0.112 : max(0, jumpRequest - dt)
    const elevator = g.ground && g.lifts.find((b) => b.ride)
    const spool = elevator && g.time - dt - elevator.start < 0.25 - 1e-6
    // Bank a press on the first part of the rise. The accelerating
    // platform would otherwise immediately catch an early jump.
    if (spool && tap) elevator.queued = true
    if (elevator && !spool && elevator.queued) {
      jumpRequest = 0.112
      elevator.queued = false
    }
    previousJump = !!jump
    dashRequest = input.dashTap ? 0.096 : max(0, dashRequest - dt)
    ledgeTime = g.ground ? 0.084 : max(0, ledgeTime - dt)
    const riding = route && g.ground && Math.abs(p.y - crown.h - 1.65) < 0.01 && dist(p, crown) <= crown.r
    if (riding) carry(p, dt)
    const nearHarp = route && Math.abs(p.x - rain.x) < 25 && Math.abs(p.z - rain.z) < 14
    const string = nearHarp ? Math.round((p.z - rain.z) / rain.pitch) : 0
    const water = nearHarp && Math.abs(string) <= 3 ? v(rain.x, p.y, rain.z + string * rain.pitch) : null
    const inStream = water && dist(p, water) < 1.52 && p.y < 10
    const surgeJump =
      route &&
      tap &&
      g.ground &&
      p.y < 1.7 &&
      inBasin(p.x, p.z) &&
      (g.dashTime > 0 || ((dash || dashRequest > 0) && g.dash <= 0))
    if (route && g.ground && p.y < 1.7 && inBasin(p.x, p.z) && !route.surfHint) {
      route.surfHint = true
      fx('surfHint', p)
    }
    const piston =
      route &&
      tap &&
      g.ground &&
      Math.abs(p.y - 14.25) < 0.08 &&
      pistonSteps.find(
        (a) => dist(a, p) < 1.76 && (wish.lengthSq() ? wish.x * a.side < -0.8 : sin(yaw) * a.side > 0.8),
      )
    const wing = route && jumpRequest > 0 && g.ground && gullwing.find((a, i) => {
      if (Math.abs(p.y - a.y - 1.65) > 0.12 || dist(p,a) > 3.15) return false
      const dx = wish.lengthSq() ? wish.x : -sin(yaw)
      const dz = wish.lengthSq() ? wish.z : -cos(yaw)
      return (i ? 1 : -1) * (16 * dx + 19 * dz) > 16.5
    })
    if (wing) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.slingRide = { target: gullwing[wing === gullwing[0] ? 1 : 0], left: 1.24, gull: true }
      fx('ascend', p)
    } else if (tap && highWindow(g) && x === route.coast.x && z === route.coast.z) {
      const side = route.coast.road.side
      route.coast = null
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.slingRide = {
        target: { x: highPass.x * side, z: highPass.z, y: highPass.h },
        left: highPass.duration,
        pass: true,
      }
      route.dialHold = g.time + highPass.duration + 0.4
      fx('ascend', p)
    } else if (
      g.tram?.ride &&
      g.tram.x >= 258 &&
      tap &&
      g.ground &&
      (wish.lengthSq() ? wish.z < -0.72 : cos(yaw) > 0.72)
    ) {
      const target = { ...tramLanding, y: level(tramLanding) }
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.slingRide = { target, left: 1.75, ring: tramRing(p) }
      fx('ascend', p)
    } else if (route && jumpRequest > 0 && g.ground && boardingJump(p, wish, yaw)) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.slingRide = { target: forecastle, left: 1.18 }
      fx('ascend', p)
    } else if (route?.wind && tap && g.ground && wish.x * route.wind > 0.8 && canDive(p, route.wind)) {
      const target = diveTarget(route.wind)
      target.y = level(target)
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.slingRide = { target, left: 1.16, dive: true }
      fx('ascend', p)
    } else if (
      route?.silence > g.time &&
      jumpRequest > 0 &&
      g.ground &&
      Math.abs(p.y - harp.y - 1.65) < 0.12 &&
      dist(p, harp) < harp.r &&
      (wish.lengthSq() ? wish.z < -0.72 : cos(yaw) > 0.72)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = harp
      route.slingRide = { target: hymn.target, left: hymn.duration }
      fx('lyre', p, 4)
    } else if (
      route?.mask & 2 &&
      jumpRequest > 0 &&
      ledgeTime > 0 &&
      p.y < 2 &&
      dist(p, spout) < spout.r &&
      (wish.lengthSq() ? wish.z > 0.7 : cos(yaw) < -0.7)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = spout
      route.slingRide = { target: spout.target, left: spout.duration }
      fx('surf', p)
    } else if (
      route &&
      jumpRequest > 0 &&
      g.ground &&
      p.y < 1.78 &&
      dist(p, marrow) < marrow.r &&
      (wish.lengthSq() ? wish.x < -0.75 : sin(yaw) > 0.75)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = marrow
      route.slingRide = { target: marrow.target, left: marrow.duration }
      fx('surf', p)
    } else if (
      route &&
      jumpRequest > 0 &&
      g.ground &&
      Math.abs(p.y - firebird.h - 1.65) < 0.12 &&
      dist(p, firebird) < firebird.r &&
      (wish.lengthSq() ? wish.x < -0.75 : sin(yaw) > 0.75)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = firebird
      route.slingRide = { target: firebird.target, left: firebird.duration }
      fx('ascend', p)
    } else if (
      route &&
      jumpRequest > 0 &&
      g.ground &&
      p.y < 1.78 &&
      dist(p, tideway) < tideway.r &&
      (wish.lengthSq() ? wish.z < -0.75 : cos(yaw) > 0.75)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = tideway
      route.slingRide = { target: tideway.target, left: tideway.duration }
      fx('surf', p)
      fx('wash', v(p.x, 0, p.z), 1.85)
    } else if (
      route &&
      jumpRequest > 0 &&
      g.ground &&
      p.y < 1.78 &&
      dist(p, emberline) < emberline.r &&
      (wish.lengthSq() ? wish.x < -0.75 : sin(yaw) > 0.75)
    ) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      route.boarding = emberline
      route.slingRide = { target: emberline.target, left: emberline.duration }
      fx('jet', p)
    } else if (piston) {
      jumpRequest = ledgeTime = g.dashTime = 0
      g.ground = false
      vel.set(-piston.side * 6, 22, 0)
      route.boarding = piston
      route.pistonAt = g.time
      route.pistonSide = piston.side
      fx('jet', p)
    } else if (
      route?.fired &&
      jumpRequest > 0 &&
      ledgeTime > 0 &&
      Math.abs(p.y - spring.h - 1.65) < 0.12 &&
      dist(p, spring) <= spring.r &&
      (wish.lengthSq() ? wish.x < -0.68 : sin(yaw) > 0.75)
    ) {
      jumpRequest = ledgeTime = 0
      g.ground = false
      vel.set(-spring.speed, spring.up, 0)
      route.boarding = spring
      fx('jet', p)
    } else if (route && jumpRequest > 0 && g.ground && p.y < 1.8 && dist(p, bellows) < bellows.r) {
      ledgeTime = jumpRequest = g.dashTime = 0
      g.ground = false
      route.boarding = bellows
      route.updraft = Math.abs(wish.z) > 0.6 ? Math.sign(wish.z) : cos(yaw) >= 0 ? -1 : 1
      route.blastTime = g.time
      vel.y = 27.5
      fx('ascend', p)
    } else if (surgeJump) {
      ledgeTime = jumpRequest = 0
      g.ground = false
      vel.y = 30
      surfing = true
      fx('surf', p)
    } else if (tap && inStream && p.y < 4.2 && !(route.jetUntil > g.time)) {
      route.jetUntil = g.time + 1.25
      ledgeTime = jumpRequest = 0
      vel.y = 25.8
      g.ground = false
      fx('jet', water, string + 3)
    } else if (!spool && (jump || jumpRequest > 0) && ledgeTime > 0) {
      if (riding) {
        vel.x -= (p.z - crown.z) * crown.rate
        vel.z += (p.x - crown.x) * crown.rate
      }
      jumpRequest = ledgeTime = 0
      // Jump relative to the rising saddle. Without its upward velocity
      // the ray can catch the player again before they clear the rim.
      const lift = elevator
      if (lift) {
        // Differentiate the smoothstep at takeoff. Limit the impulse so a
        // late jump stays clear of the arch hanging over the landing.
        const u = Math.min(1, Math.max(0, (g.time - dt - lift.start) / 0.8))
        const up = (6 * skywalk.h * u * (1 - u)) / 0.8
        vel.y = min(10.4 + up, Math.sqrt(56 * max(0, 27.3 - p.y)))
        if (vel.y > 23) fx('vaultLift', p)
      } else if (g.riding) vel.y = wheelJump(g.riding)
      else vel.y = 10.4 + (g.ferry?.ride ? Math.max(0, (g.ferry.h - g.ferry.prev) / dt) : 0)
      g.ground = false
      fx('jump', p)
    } else if (jumpRequest > 0 && g.airJump && !route?.slingRide && !route?.updraft) {
      jumpRequest = 0
      g.airJump = false
      if (route?.wings) route.flapped = true
      vel.y = 11.4
      fx('flap', p)
    }
    turnWheel(g, dt)
    if (g.ferry) driftRay(g)
    if (g.tram) drive(g, fx)
    // Hitscan resolves before the mine tick. Use this frame's car position
    // for the collider too, especially at full speed through the bend.
    if (g.tram) for (const mine of g.mines) if (mine.phase === 'attached') attachMine(mine.m, g.tram)
    // Let a continuous run from the balcony settle onto the dial. Releasing
    // forward, strafing or dashing gives full movement back immediately.
    if (g.tram?.boarding) {
      if (wish.z > -0.98 || dash || dashRequest > 0 || g.dashTime > 0) g.tram.boarding = false
      else if (p.z - g.tram.z < 0.5) wish.z = 0
    }
    if (route && g.dashTime > 0 && g.ground && Math.abs(p.y - 12.05) < 0.02)
      for (const plate of peals)
        if (dist(p, plate) < 3) for (let i = plate.first; i < plate.first + 3; i++) strikeFixture(g.bells[i])
    const onRail =
      route &&
      g.ground &&
      Math.abs(p.y - skyrail.h - 1.65) < 0.05 &&
      Math.abs(p.z - skyrail.z) < 2.05 &&
      Math.abs(p.x) < skyrail.w
    if (route && (!onRail || wish.x * route.wind < 0.8)) route.wind = 0
    if (route && !dash) route.dialHold = 0
    if (route?.coast) {
      if (dash) route.dialHold = g.time + 0.4
      if (dashRequest > 0 && g.dash <= 0) route.coast = null
    }
    if (loftReady(g) && (dash || dashRequest > 0)) route.slingRide.boost = true
    if (loftReady(g) && route.slingRide.left <= 0.95 && route.slingRide.boost) {
      dashRequest = 0
      g.dash = dashCooldown
      g.dashTime = 0.155
      g.parried = false
      route.slingRide = { target: loft, left: 1.14 }
      fx('dash', p)
    }
    if (
      ((dash && !(route?.dialHold > g.time)) || dashRequest > 0) &&
      g.dash <= 0 &&
      !route?.slingRide &&
      !route?.updraft
    ) {
      dashRequest = 0
      if (!wish.lengthSq()) wish.set(-sin(yaw), 0, -cos(yaw))
      vel.x = wish.x * 32
      vel.z = wish.z * 32
      g.dash = dashCooldown
      g.dashTime = 0.155
      const ride = catchWake(g, wish) || bowDive(g, wish, level)
      if (ride) {
        route.slingRide = ride
        route.dialHold = g.time + ride.left + 0.3
        g.ground = false
        jumpRequest = ledgeTime = 0
        fx('ascend', p)
      }
      if (route && !route.coast) {
        enterRoad(g, wish, x, z)
        if (route.coast) fx('coast', p, route.coast.road.side)
      }
      if (route && g.ground && inCurrent(p) && wish.x > 0.9 && !route.crest) {
        route.crest = v(p.x, level(p) + 1.08, center(p.x))
        fx('crest', p)
      }
      if (onRail && Math.abs(wish.x) > 0.92) {
        route.wind = Math.sign(wish.x)
        fx('ascend', p)
      }
      g.parried = false
      fx('dash', p)
    }
    if (
      route &&
      g.dashTime > 0 &&
      Math.abs(vel.x) > 23 &&
      Math.abs(p.z - 105) < 4 &&
      p.y > 16 &&
      p.y < 19.5
    ) {
      for (const [i, x] of moonDials.entries()) {
        if (Math.abs(p.x - x) > 1.2 || g.time < route.dials[i] + 6) continue
        route.dials[i] = g.time
        // A held Shift should not immediately spend the charge it just earned.
        route.dialHold = g.time + 1.12
        g.dash = 0
        fx('lunarPulse', p, i)
        for (let n = shots.length - 1; n >= 0; n--) {
          const b = shots[n]
          if (b.type < 0 || b.m.distanceToSquared(p) > 12 ** 2 || !clear(p, b.m)) continue
          shots.splice(n, 1)
          fx('deflect', b.m)
        }
      }
    }
    // Each bank discharges independently. Fire from the outer rods, so
    // the bridge itself blocks lightning to enemies sheltering underneath.
    if (
      route &&
      g.dashTime > 0 &&
      Math.abs(vel.z) > 23 &&
      g.time - (route.stormAt ?? -30) >= 14 &&
      Math.abs(p.x - stormwalk.x) < stormwalk.w &&
      Math.abs(p.z - stormwalk.z) < 1.2 &&
      p.y >= stormwalk.h + 1.58 &&
      p.y < stormwalk.h + 4.8
    ) {
      route.stormAt = g.time
      route.stormPending = true
      fx('rainReady', p)
    }
    if (route?.stormPending && g.time - route.stormAt >= 0.24) {
      route.stormPending = false
      fx('thunder', p)
      const struck = new Set()
      for (const s of [-1, 1])
        for (const q of [-1, 1]) {
          const rod = v(stormwalk.x + q * stormwalk.w, stormwalk.h + 2.75, stormwalk.z + conductorOffset(q,s))
          fx('arc', v(rod.x, rod.y, stormwalk.z), rod)
          const targets = enemies.filter(
            (e) =>
              e.hp > 0 &&
              e.type !== 5 &&
              e.age >= 0 &&
              !struck.has(e) &&
              e.m.distanceToSquared(rod) < 24 ** 2 &&
              clear(rod, e.m),
          )
          targets.sort((a, b) => a.m.distanceToSquared(rod) - b.m.distanceToSquared(rod))
          for (const e of targets.slice(0, 2)) {
            struck.add(e)
            fx('arc', rod, e.m.clone())
            damage(e, 88, -3, rod)
          }
        }
    }
    if (nearHarp) {
      catchRain(g, fx)
      if (!route.rainHint) {
        route.rainHint = true
        fx('rainHint', p)
      }
      if (inStream || (route.slingRide?.rainrunner && water && dist(p,water)<1.52)) {
        if (route.string !== string) fx('pluck', water, string + 3)
        route.string = string
        if (route.slingRide?.rainrunner && !route.slingRide.splashed) {
          route.slingRide.splashed = true
          g.dash = 0
          fx('rainReady', p)
        }
        if ((g.dashTime > 0 || route.slingRide?.rainrunner) && !(route.rainUntil > g.time)) {
          route.rainUntil = g.time + rain.cooldown
          fx('thunder', water)
          const exposed = (m) => m.distanceToSquared(water) < rain.reach ** 2 && clear(water, m)
          for (const e of enemies)
            if (e.hp > 0 && e.type !== 5 && exposed(e.m)) {
              fx('arc', water, e.m.clone())
              daze(e, 2.7)
            }
          for (let i = shots.length - 1; i >= 0; i--)
            if (shots[i].type >= 0 && exposed(shots[i].m)) {
              fx('deflect', shots[i].m)
              shots.splice(i, 1)
            }
        }
      } else route.string = null
    } else if (route) route.string = null
    if (route?.rainUntil && g.time >= route.rainUntil) {
      route.rainUntil = 0
      if (dist(p, rain) < 37) fx('rainReady', v(rain.x, 3, rain.z))
    }
    // Only an inward dash through a live sun ring commits to the mirror.
    // Leave the two walking lanes and the player's aim entirely free.
    if (route) {
      const side = liveRing(g)
      const coast = route.coast
      const relay = coast?.road.final && coast.x === x && coast.z === z && g.ground
      if (side && Math.abs(p.x) - slings.x < 1.6 && (relay || (g.dashTime > 0 && vel.x * side < -15))) {
        if (relay) {
          route.coast = null
          route.dialHold = g.time + slings.duration + 0.6
        }
        const target = pads.find((a) => a.mirror && a.x * side > 0)
        route.slingRide = { target, left: slings.duration }
        g.dashTime = ledgeTime = 0
        g.ground = false
        fx('ascend', p)
      }
    }
    if (route?.slingRide) {
      const { target, left } = route.slingRide
      if (target === hymn.target) {
        for (const gate of hymn.gates)
          if (p.z > gate.z && p.z + ((target.z - p.z) * dt) / max(dt, left) <= gate.z) {
            fx('lyre', p, gate.note)
            if (gate === hymn.gates.at(-1)) g.dash = 0
          }
      }
      const t = max(dt, left)
      vel.x = (target.x - p.x) / t
      vel.z = (target.z - p.z) / t
      // Rise clear of the forecastle before sweeping over its rail.
      if (target === forecastle && left > 0.67) vel.z = 0
      // Re-solve the parabola from the actual position for variable timesteps.
      // A low powered glide fits under the hoist crest. Compensate for
      // the ordinary gravity step applied after the horizontal move.
      const lift = route.slingRide.rainrunner ? rainLift : route.slingRide.wake ? 5 : target === loft ? 4 : 14
      vel.y = (target.y + 1.65 - p.y) / t + lift * (t - dt) + 28 * dt
      route.slingRide.left -= dt
    } else if (g.dashTime <= 0) {
      let speed = g.ground ? 12 : 12.8
      if (route && g.ground && inCurrent(p) && wish.x > 0.85) speed += min(12, (channel.end - p.x) * 1.5)
      // Let go or strafe off the inlay to brake. Taper before either lip.
      if (onRail && route.wind) speed += Math.max(0, Math.min(23, (skyrail.w - Math.abs(p.x) - 2) * 2.8))
      if (route && above(canal, p) && wish.x < 0 && g.ground) speed += -wish.x * 10
      // Assist only deliberate downstream movement. Ease out before the elbow
      // so a runner can brake or turn without sliding off the outside edge.
      if (route && g.ground && Math.abs(p.y - skywalk.h - 1.65) < 0.1) {
        if (p.x < -35 && p.x > -100 && Math.abs(p.z + 6) < 2) speed += max(0, -wish.x) * min(9, p.x + 100)
        if (p.z > -2 && p.z < 41 && Math.abs(p.x + 102) < 2) speed += max(0, wish.z) * 9
      }
      // Keep some of the dash velocity through a well-timed airborne turn.
      if (!g.ground && wish.lengthSq()) {
        const along = vel.x * wish.x + vel.z * wish.z
        speed = max(speed, min(18.6, along - dt * 3.2))
      }
      let f = 1 - Math.exp(-dt * (g.ground ? 22 : wish.lengthSq() ? 8 : 1.1))
      if (route?.boarding === spring && !wish.lengthSq()) f = 0
      for (let a of ['x', 'z']) vel[a] += (wish[a] * speed - vel[a]) * f
      // Rise clear of the lip before applying the full inward impulse.
      // Keep side steering and allow outward movement to abort the jump.
      const side = route?.boarding?.side
      if (side && (!wish.lengthSq() || wish.x * side < 0)) {
        if (vel.y > 0 && p.y < 21.15) vel.x = -side * 6
        else if (!wish.lengthSq()) vel.x = -side * 11
      }
    }
    // Keep an ascending lift below a jumper until they actually leave
    // its footprint. Keep the deck edge from cutting off early jumps.
    for (const b of g.lifts) {
      if (!b.ride && g.ground && p.y < 1.7 && above(b, p, -1.2)) {
        b.ride = true
        b.start = g.time
        fx('ascend', p)
      }
      if (!b.ride) continue
      if (!above(b, p, 0.435)) {
        b.queued = false
        b.ride = false
        b.h = 0
        continue
      }
      const u = min(1, (g.time - b.start) / 0.8)
      b.h = skywalk.h * u * u * (3 - 2 * u)
      if (g.ground) p.y = b.h + 1.65
      if (b.h < skywalk.h && p.y < skywalk.h + 1.65 && p.z + vel.z * dt < skywalk.to + 0.44) vel.z = 0
    }
    const skipped = route && passGlass(g, dt, level, fx)
    const strideX = p.x,
      strideY = p.y,
      strideZ = p.z
    if (route?.updraft) riseThroughLoft(g, wish)
    const stride = vel.clone().multiplyScalar(dt)
    if (skipped) stride.z -= skipped
    if (route && g.ground) bend(p, stride, wish)
    if (route?.coast) followRoad(g, dt, x, z, stride)
    move(p, stride, 0.435, p.y - 1.65)
    let floor = level(p)
    for (const b of g.lifts) if (b.ride && above(b, p, 0.435)) floor = max(floor, b.h)
    // A face contact can round a few ulps inside the pillar. Only an
    // actual landing from above can turn that solid into a floor.
    for (let b of route ? route.local(p) : blocks)
      if (!b.bottom && (!b.open || b.lowering) && p.y - 1.65 >= b.h - 0.01 && above(b, p, 0.435))
        floor = max(floor, b.h)
    let ceiling = Infinity
    for (const b of spans)
      if (above(b, p, 0.435)) {
        if (p.y - 1.65 >= b.h - 0.01) floor = max(floor, b.h)
        else ceiling = min(ceiling, b.bottom - 0.27)
      }
    vel.y -= 28 * dt
    if (route) floor = max(floor, catchRide(g, p.y - 1.65, dt, fx))
    if (g.ferry) floor = max(floor, catchRay(g, p.y - 1.65, dt, fx))
    if (g.tram) floor = max(floor, board(g, p.y - 1.65, dt, fx))
    p.y += vel.y * dt
    if (p.y > ceiling) {
      p.y = ceiling
      vel.y = min(0, vel.y)
    }
    // At 30 Hz a dash travels over a metre per tick. Follow continuous
    // terrain up to 45 degrees, but never pull a jumper or a player
    // stepping off a suspended deck down to the road underneath.
    let follow = 0.24
    if (route && g.ground && vel.y <= 0) {
      const drop = strideY - 1.65 - floor
      if (
        drop > follow &&
        drop <= min(1.1, hypot(p.x - strideX, p.z - strideZ)) + 1e-6 &&
        Math.abs(strideY - elevation(terrain, strideX, strideZ) - 1.65) < 0.001
      )
        follow = drop + 1e-6
    }
    // The final ballistic step can be a few ulps above its landing.
    // Settle before processing the next movement input.
    g.ground =
      p.y <= floor + 1.65 + (g.ground && vel.y <= 0 ? follow : route?.slingRide?.left <= 1e-8 ? 1e-7 : 0)
    if (g.ground) {
      if (route?.wings) g.airJump = true
      p.y = floor + 1.65
      if (vel.y < (surfing ? -4 : -8)) {
        footstep = 0
        fx('land', p, -vel.y, surface(floor))
      }
      surfing = false
      vel.y = 0
    }
    if (route) {
      const arc = galleryJump(g)
      if (arc && !g.galleryArc && !route.wings) fx('gallery', p)
      g.galleryArc = arc
    }
    if (g.ground && g.dashTime <= 0 && wish.lengthSq()) {
      footstep += hypot(p.x - strideX, p.z - strideZ)
      if (footstep >= 3.33) {
        footstep %= 3.33
        fx('step', p, 0, surface(floor))
      }
    }
    if (route) catchLens(g, strideX, strideZ, strideY, fx)
    if (route?.slingRide?.rainrunner) shearRain(g, p, strideX, strideY, strideZ, dt, fx)
    if (route) catchEcho(g, fx)
    const pad = padDelay <= 0 && p.y < level(p) + 2 && pads.find((a) => dist(a, p) < 1.58)
    if (route && g.ground) route.boarding = null
    if (route?.slingRide && (pad || route.slingRide.left <= 1e-8)) {
      if (route.slingRide.target === forecastle) {
        g.dash = 0
        fx('lyre', p, 5)
      }
      if (route.slingRide.dive && !pad && dist(p, route.slingRide.target) < 0.5) {
        slam(g, clear, damage, daze, fx)
        if (route.slingRide.shipwreck) route.sinkBreakwater()
      }
      vel.x = route.slingRide.pass && wish.x * p.x < 0 ? wish.x * 12 : 0
      vel.z = route.slingRide.target === loft && wish.z < -0.75 ? -12 : 0
      route.slingRide = null
    }
    if (pad) {
      if (route && (pad.launch || pad.mirror)) route.boarding = pad
      ledgeTime = 0
      vel.y = launchSpeed(pad)
      padDelay = 0.6
      g.ground = false
      fx('dash', p)
      if (pad.mirror && !(route.mirrors & pad.mirror) && !g.clear) route.launch = pad
    }
    // Resolve the oldest rocket before the shot loop so intercepted bolts
    // cannot also hit the player this tick. A simultaneous new shot stays live.
    if (input.airburst) {
      const i = shots.findIndex((b) => b.type === -1)
      if (i >= 0) {
        const [rocket] = shots.splice(i, 1)
        let count = 0
        for (let l = shots.length - 1; l >= 0; l--) {
          const a = shots[l]
          if (!interceptable(rocket, a)) continue
          shots.splice(l, 1)
          fx('deflect', a.m)
          count++
        }
        rocket.caught = count
        if (count) {
          g.dash = 0
          g.interceptAt = g.time
          g.interceptPoint = rocket.m.clone()
        }
        fx('airburst', rocket.m, count)
        detonateRocket(rocket)
      } else if (g.weapon === 0 && g.sparkCharge === 5) g.sparkQueued = true
      else if (g.weapon === 2 && !g.flux && g.ammo[2] >= fluxCost && g.cool <= delay[2]) g.fluxQueued = true
      else if (g.weapon === 1 && g.ammo[1] >= 2 && g.cool <= 0) {
        fire(0, false, true)
        const planted = g.ground || (vel.y > 0 && p.y - 1.65 - floor < 0.5 && vel.y < 14)
        if (!route?.slingRide && g.dashTime <= 0) {
          vel.x -= aim.x * 15
          vel.z -= aim.z * 15
          const scale = min(1, 26 / max(1, hypot(vel.x, vel.z)))
          vel.x *= scale
          vel.z *= scale
          if (planted) {
            const lift = min(1, max(0, (-aim.y - 0.4) / 0.52))
            vel.y = max(vel.y, 4.8 + 17.2 * lift)
            g.ground = false
            ledgeTime = jumpRequest = 0
          }
        }
        const launched = planted && aim.y < -0.65 && !route?.slingRide && g.dashTime <= 0
        if (launched && !g.ferry?.ride)
          g.kickMark = { m: p.clone(), height: floor > level(p) + 0.01 ? floor : 0, time: g.time }
        if (g.ferry && !g.ground) g.ferry.ride = false
        fx('kickback', p, launched ? 1 : 0)
      }
    }
    if (g.weapon !== 0) g.sparkQueued = false
    // Let a tap during automatic fire claim the next round.
    if (g.weapon !== 2 || g.ammo[2] < fluxCost) g.fluxQueued = false
    if (g.fluxQueued && g.cool <= 0) {
      g.fluxQueued = false
      fire(0, false, false, true)
    }
    if ((shoot || input.tap || g.sparkQueued) && g.cool <= 0) fire(before > 0 ? -g.cool : 0, g.sparkQueued)
    if (route) {
      route.step(spawn, clear, input.useTap)
      if (route.pulse) beaconPulse(g, clear, daze, fx)
      const ringSide = liveRing(g)
      const walking = wish.lengthSq() > 0
      route.ringReady =
        !route.coast &&
        ringSide &&
        dashWindow(g, ringSide, walking ? wish.x : -sin(yaw), walking ? wish.z : -cos(yaw))
          ? ringSide
          : 0
      if (route.launch) {
        const pad = route.launch
        const boss = enemies.find((e) => e.warden && e.hp > 0)
        if (g.ground || g.clear) route.launch = null
        else if (boss && p.y >= pad.y + 6.6) {
          route.launch = null
          route.mirrors |= pad.mirror
          boss.sweep = null
          daze(boss, mirrorStun)
          g.dash = 0
          route.bolt = {
            origin: v(pad.x, pad.y + 11, pad.z),
            end: boss.m.clone(),
            start: g.time,
            mirror: pad.mirror,
            prior: boss.hp,
          }
          fx('sunstrike', boss.m, pad.mirror)
          damage(boss, mirrorPower, -1)
        }
      }
      broadside()
      requiem(g, clear, damage, fx)
      pour()
      if (g.fossil.active) advanceWake(g, terraceHeight, damage, fx)
      if (g.time >= nextLensScan) {
        nextLensScan = g.time + 0.08
        for (const b of g.lenses)
          if (dist(p, b) < 47)
            b.targets = g.time - b.last < lensCooldown ? 0 : lensTargets(v(b.x, b.y, b.z)).length
      }
      shrines()
      const onHarp = g.ground && p.y > harp.y && dist(p, harp) < harp.r
      if (onHarp && !(route.silence + 7 > g.time)) {
        route.silence = g.time + 7
        fx('canticle', p)
        for (const e of enemies) if (e.keeper && e.ward && dist(e.m, harp) < 65) release(e, true)
      }
    } else if((g.mill||g.chapel) && g.wave<6) {
      const m=g.mill||g.chapel
      if(g.chapel)enterChapel(g)
      else progressMill(g,()=>{
        g.claimed++
        replenish(g,'armor',10)
        fx('unseal',p.clone())
      })
      const group=m.order[g.wave]
      if(group!==undefined && g.time>=m.next && enemies.length<12) {
        const pack=waves[k][group]
        const bearing=g.mill && !group && m.index<2
          ? {x:(m.index?33.6:30)*scale,z:(m.index?-7:-4)*scale}:undefined
        spawn(+pack[m.index++],bearing)
        m.next=g.time+(m.index%3===0?1.2:.32)
        if(m.index===pack.length) {
          m.index=0
          g.wave++
          m.next=g.time+1.5
        }
      }
    } else if (k >= 6) {
      for (const seal of g.seals) {
        if (!seal.taken && dist(p, seal) < 1.9 && Math.abs(p.y - seal.y) < 2.9) {
          seal.taken = true
          g.claimed++
          replenish(g, 'armor', 15)
          fx('seal', seal, g.claimed)
        }
      }
      if (g.wave <= g.claimed && g.time >= until && enemies.length < 14) {
        const pack = waves[k][g.wave]
        spawn(+pack[queued++])
        until = g.time + (queued % 3 === 0 ? 1.66 : 0.46)
        if (queued === pack.length) {
          g.wave++
          queued = 0
        }
      }
    } else if (g.wave < 6 && g.time >= until) {
      let wave = waves[k][g.wave]
      spawn(+wave[queued++])
      if (queued === wave.length) {
        queued = 0
        g.wave++
        until = g.wave * 10.4
      } else until = g.wave * 10.4 + [0, 0.21, 1.55, 3.8, 4.2, 6, 6.6, 7.45,8.2,9][queued]
    }
    if (route && enemies.length > 48) {
      // Include a halo wider than any separation radius around active
      // actors. Preserve spawn order and leave boss movement unrestricted.
      activeNeighborhood.length = 0
      for (const e of enemies)
        if ((e.m.x - p.x) ** 2 + (e.m.z - p.z) ** 2 < 94 * 94) activeNeighborhood.push(e)
      neighbors = activeNeighborhood
    } else neighbors = enemies
    for (let e of enemies) {
      if (e.hp > 0 && (!route || (e.m.x - p.x) ** 2 + (e.m.z - p.z) ** 2 < 87 * 87 || e.type === 5))
        enemy(e, dt)
      else if (e.ward) release(e)
    }
    if (g.flux) stepFlux(g, clear, damage, fx)
    if (g.blades.length) cut(g, dt, v(strideX, strideY, strideZ), clear, hurt, daze, fx, damage)
    if (g.shells.length) barrage(g, dt, clear, hurt, damage, fx)
    // Signals remain on the floor before a vent erupts or a shockwave expands.
    if (!g.clear && g.time >= nextPulse) {
      let boss = enemies.find((e) => e.type === 5)
      let origin = (o, kind) => {
        const height = kind === 'vent' ? venomFloor(o, spans, level).deck?.h || 0 : 0
        const m = v(o.x, (height || level(o)) + 0.16, o.z)
        g.rings.push({ m, kind, height, age: -1.3, radius: kind === 'vent' ? 3.45 : 1.25, spent: false })
        fx('pulse', m, kind)
      }
      if ((k === 1 && (!g.mill||pressure(g))) || k === 3) origin(p, 'vent')
      if (k === 4) origin(v(0, 0, 0), 'wave')
      if (boss?.warden) {
        origin(p, 'vent')
        if (boss.enraged) origin(boss.m, 'wave')
      } else if (boss?.choir) {
        origin(p, 'vent')
        const d = vel.clone()
        d.y = 0
        d.normalize()
        if (d.lengthSq() > 0.1) {
          origin(p.clone().addScaledVector(d, 6), 'vent')
          if (boss.enraged) origin(p.clone().addScaledVector(d, 12), 'vent')
        }
      } else if (boss) origin(boss.m, 'wave')
      nextPulse = g.time + (k === 1 ? 10 : k === 3 ? 6 : k === 4 ? 8 : boss ? 4 : 1)
    }
    for (let i = g.rings.length - 1; i >= 0; i--) {
      let a = g.rings[i],
        vent = a.kind === 'vent'
      a.age += dt
      if (a.age < 0) continue
      if (a.kind === 'venom') {
        if (a.age >= 3.15 || (g.clear && !route)) {
          g.rings.splice(i, 1)
          continue
        }
        if (g.time >= a.next && poisonAt(a, p, spans, level) && clear(a.m, p)) {
          hurt(5, a.m)
          a.next = g.time + 0.68
        }
        continue
      }
      if (a.age < dt) fx('erupt', a.m)
      if (!vent) a.radius = 1.25 + a.age * 10.4
      let l = dist(a.m, p)
      const floor = a.height || level(p)
      if (
        !a.spent &&
        p.y >= floor &&
        p.y < floor + 2.34 &&
        (vent
          ? l < a.radius && (venomFloor(p, spans, level).deck?.h || 0) === (a.height || 0)
          : Math.abs(l - a.radius) < 0.49)
      ) {
        hurt(12, a.m)
        a.spent = true
      }
      if (a.age > (vent ? 1.25 : 5) || g.clear) g.rings.splice(i, 1)
    }
    if (route?.crest) surge(g, dt, level, clear, daze, fx)
    if (g.tram?.ride) sabotage(g, dt, clear, fx)
    if (g.mines.length) tickMines(g, dt, wall, clear, hurt, fx, level)
    if (g.tideClock?.active) tickClock(g, fx)
    for (let i = shots.length - 1; i >= 0; i--) {
      const b = shots[i]
      if (b.still) continue
      const ward = b.type >= 0 && !b.returned && guarded(g, b.m)
      if (
        b.release ||
        ward ||
        (((route?.pearl === 3 && g.dashTime > 0) || route?.reflectUntil > g.time) &&
          b.type >= 0 &&
          !b.returned &&
          b.m.distanceToSquared(p) < 16 &&
          clear(p, b.m))
      ) {
        reflect(b, shots, enemies, clear)
        b.returned = true
        b.life = 2
        if (b.release) b.release = false
        else {
          const sky = ward || route.reflectUntil > g.time
          const audible = sky ? !(g.nextChime > g.time) : !g.parried
          if (audible) g.nextChime = g.time + 0.16
          fx(ward ? 'wardReturn' : 'reflect', b.m, b.type, b, audible)
          if (!ward) g.parried = true
        }
      }
      let delta = b.dir.clone().multiplyScalar(b.fork && !b.returned ? min(b.life, dt) : dt),
        contact = wall(b.m, delta),
        hit = contact <= 1
      if (b.type < 0) {
        let bell
        for (const candidate of overhead) {
          const t = strikeTime(candidate, b.m, delta, min(1, contact))
          if (t < contact) {
            contact = t
            bell = candidate
          }
        }
        const length = delta.length()
        const mine =
          g.mines.length &&
          length &&
          firstMine(g.mines, b.m, delta.clone().normalize(), length * min(1, contact), 1.04)
        if (mine) {
          contact = mine.near / length
          hit = true
          rupture(g, mine.a, 3, clear, damage, fx)
        } else if (bell) {
          hit = true
          strikeFixture(bell, 3)
        }
      }
      if (
        hit &&
        b.type === -1 &&
        world.fracture &&
        !world.fracture.open &&
        rayBox(b.m, delta, world.fracture) === contact
      )
        route.breach(Math.sign(delta.x), 'Starfall', b.m.y + delta.y * contact, b.m.z + delta.z * contact)
      if (b.returned) {
        const victim = returnContact(enemies, b.m, delta, contact, clear)
        if (victim) {
          b.m.copy(victim.point)
          damage(victim.e, returnPower, -3, b.m)
          fx('reboundHit', b.m, b.type, b)
          shots.splice(i, 1)
          continue
        }
      }
      const screen = route && hit && !b.returned && screenAt(g, b.m, delta, contact, rayBox)
      if (b.intercept && !b.returned && !hit) cueWing(b.intercept, b.intercept.flight - (5 - b.life), g, fx)
      b.m.addScaledVector(delta, hit ? max(0, contact - 0.016) : 1)
      if (screen) {
        if (b.type >= 0) {
          absorb(g, screen, b, fx)
          shots.splice(i, 1)
          continue
        }
        discharge(g, screen, 3, clear, damage, fx)
      }
      b.life -= dt
      hit ||=
        b.m.y < 0 || (!route && (b.m.x > east || b.m.x < -west || b.m.z > 25 * scale || b.m.z < -north - scale)) || b.life <= 0
      if (b.type < 0) {
        hit ||= enemies.some(
          (e) =>
            e.m.distanceTo(b.m) < e.size * 1.18 + 0.26 ||
            (e.battery && hypot(e.m.x - b.m.x, e.m.y + 2.06 - b.m.y, e.m.z - b.m.z) < 1.17),
        )
        if (hit) detonateRocket(b)
      } else if (!b.returned) {
        let d = b.m.distanceTo(v(p.x, p.y - 0.5, p.z))
        if (!hit && d < 0.89 && route?.wards && inv <= 0 && g.dashTime <= 0 && g.hp > 0) {
          route.wards--
          inv = 0.25
          fx('moonbreak', b.m)
          shots.splice(i, 1)
          continue
        }
        hit ||= d < 0.89
        if (hit && d < (b.radius || 0.95)) hurt(b.power, b.m, b.dir)
      }
      if (hit) {
        if (!b.returned && b.type === 2) {
          const { deck, y } = venomFloor(b.m, spans, level)
          if (b.m.y < y + 2.36 && b.m.y >= y - 0.38) {
            g.rings.push({
              m: v(b.m.x, y + 0.1, b.m.z),
              height: deck ? y : 0,
              kind: 'venom',
              radius: venomRadius,
              age: 0,
              next: g.time + (b.fork?.end?.distanceToSquared(b.m) < 0.16 ? 0.08 : 0.58),
            })
          }
        }
        if (b.type >= 0) {
          fx('burst', b.m, b.type)
          waterImpact(b.m, 0.95)
        }
        shots.splice(i, 1)
      }
    }
    const active = shots.find((a) => a.type === -1)
    if (active) {
      blastWindow(active,g,overhead)
      active.intercepts = 0
      for (const bolt of shots) if (interceptable(active, bolt)) active.intercepts++
      if (active.intercepts && !active.warned) {
        active.warned = true
        fx('inRange', active.m)
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (enemies[i].hp <= 0) enemies.splice(i, 1)
    for (let l of loot) {
      if (l.wait === Infinity) continue
      l.wait -= dt
      if (l.wait > 0) continue
      const distance2 = l.pos.distanceToSquared(p)
      const pull = distance2 > 2.24 ** 2
      if (
        pull &&
        !(
          route &&
          g.dashTime > 0 &&
          l.drop &&
          l.slot &&
          l.type === 'ammo' &&
          distance2 <= 6.5 ** 2 &&
          Math.abs(p.y - l.pos.y) < 2.5
        )
      )
        continue
      if (!clear(p, l.pos)) continue
      if (l.type === 'hp') {
        if (g.hp >= 100) continue
        replenish(g, 'hp', 28)
      }
      if (l.type === 'armor') {
        if (g.armor >= 75) continue
        replenish(g, 'armor', 28)
      }
      if (l.type === 'ammo') {
        if (l.slot ? g.ammo[l.slot] >= capacity[l.slot] : g.ammo.every((a, i) => a >= capacity[i])) continue
        for (let i = 1; i <= 3; i++) {
          if (l.slot && i !== l.slot) continue
          replenish(g, i, l.slot ? salvageAmounts[i] : refill[i])
        }
      }
      l.wait = l.drop ? Infinity : route && l.type === 'ammo' ? 65 : 22
      if (pull) fx('recoverAmmo', l.pos, l.slot)
      fx('loot', p, l.type, l)
    }
    if (route) return
    if (g.wave === waves[k].length && !enemies.length && !g.clear) {
      g.clear = true
      fx('open', p)
    }
    if (g.clear && p.z < -21 * scale && Math.abs(p.x) < 3.65 &&
        (north === 24 * scale || (p.z > -25 * scale && p.y < 5.1))) g.done = true
  }
  return g
}
