import { impactRange } from './dive.js'
import { flooded } from './landing.js'
import { nextLoaded, quickSlot, equip } from './arsenal.js'
import { reach, closure, hookPose } from './reaver.js'
import {surgeArt} from './surgeArt.js'
import { spray, disturb } from './spray.js'
import { mouseLook } from './look.js'
import { playClock } from './playClock.js'
import { cameraMotion } from './cameraMotion.js'
import { eyePose } from './iris.js'
import { ordnance } from './ordnance.js'
import { reflections } from './reflections.js'
import { venomRadius } from './venom.js'
import { breaches, sigil, lightBreaches } from './rupture.js'
import { interrupted, sealDuration, splinter } from './arrival.js'
import { fluxArt } from './fluxArt.js'
import { sampleRun, saveReport, recordFire } from './report.js'
import { armature } from './receivers.js'
import { supplies, poseSupply, drawSalvage, salvagePoint } from './supplies.js'
import { wingWake } from './wingWake.js'
import { clawTrail } from './clawtrail.js'
import { swipeTrail } from './swipeTrail.js'
import { crossbow } from './crossbow.js'
import { ramWake } from './ramWake.js'
import { wind as ramWind, reach as ramReach, hornHeat, ramBalance } from './stampede.js'
import { clawReach } from './vault.js'
import { drawMap, resetMap, mapKey } from './cartography.js'
import { solarEffects } from './heliostat.js'
import { stormbell, mineEffects, rippleBell, bellCharge } from './stormbell.js'
import { helixArt, poseHelix, spinBlade, drawThread, chargeBlade } from './helixArt.js'
import { shrike, poseShrike } from './shrike.js'
import { nautilus, windMortar, grenade } from './nautilus.js'
import { blastRadius } from './barrage.js'
import { lantern, wards } from './keeper.js'
let mapOpen = false,
  latest = null
const slotName = 'riftburn.meridian.run.1'
function readSave() {
  try {
    const save = JSON.parse(localStorage.getItem(slotName)),
      d = save.data
    const valid = (n) => Number.isSafeInteger(n) && n >= 0
    if (
      ![save.retries, d.mask, d.secrets, d.peak].every(valid) ||
      d.mask > 1023 ||
      (d.secrets & d.mask & 960) !== d.secrets
    )
      return null
    if (![save.failedTime, d.time].every((n) => Number.isFinite(n) && n >= 0)) return null
    if (
      !Array.isArray(d.pos) ||
      d.pos.length !== 3 ||
      !d.pos.every(Number.isFinite) ||
      !world?.tiles?.has(index(d.pos[0], d.pos[2]))
    )
      return null
    if (
      !Array.isArray(d.seen) ||
      !d.seen.every(Number.isSafeInteger) ||
      !Array.isArray(d.dead) ||
      !d.dead.every((n) => valid(n) && n < world.monsters.length) ||
      !Array.isArray(d.byWeapon) ||
      d.byWeapon.length !== 4 ||
      !d.byWeapon.every(valid)
    )
      return null
    return save
  } catch {
    return null
  }
}
import { index, names, relics } from './atlas.js'
import { readCheckpoint, saveCheckpoint } from './checkpoint.js'
import { discharge, explosion } from './feedback.js'
import { breakAction } from './breech.js'
import { induction } from './induction.js'
import { capacitor } from './hellspark.js'
import { comet, starIris } from './starfall.js'
import { starFragments } from './nova.js'
import { hazards, footprint } from './hazards.js'
import { bowMask } from './mantis.js'
import { swipePose } from './talon.js'
import { armTime } from './swipe.js'
import { archer, choir, warden } from './bestiary.js'
import { elevation } from './layouts.js'
import { display, victory } from './hud.js'
import { hingeRig } from './fall.js'
import { makeGuide } from './guide.js'
import * as T from 'three'
import { V, glow, glowMaterial, PI, sin, cos, r, hot, seed } from './art.js'
import { demon, colors, weapon, guns, tint } from './models.js'
import { compose, vapour } from './optics.js'
import { forge, selectDetail } from './forge.js'
import { weaver, silkArt } from './weaverArt.js'
import { stone, sky, updateLight, reflect, cinder, wardenAsh } from './finish.js'
import { fall, settle } from './fall.js'
import { arena, stages } from './world.js'
import { game, total } from './sim.js'
import { audio, quiet, sound, score, mix } from './audio.js'

const $ = (id) => document.getElementById(id)
const preferences = ['fov', 'motion', 'speed', 'sfx', 'music', 'reflection', 'warnings', 'sights']
for (const id of preferences) {
  const control = $(id)
  try {
    const saved = localStorage.getItem('riftburn.' + id)
    if (saved != null) control.value = saved
  } catch {}
  const out = document.createElement('output')
  if (control.type === 'range') control.after(out)
  const update = () => {
    out.textContent = control.value + (id === 'fov' ? '°' : id === 'speed' ? '' : '%')
  }
  update()
  control.addEventListener('input', () => {
    update()
    try {
      localStorage.setItem('riftburn.' + id, control.value)
    } catch {}
  })
}
const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
document.body.prepend(renderer.domElement)
renderer.autoClear = false
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(76, 1, 0.045, 218)
const drawBreaches = breaches(scene)
const drawFlux = fluxArt(scene)
const gunScene = new T.Scene(),
  view = new T.PerspectiveCamera(63, 1, 0.02, 6)
scene.fog = new T.FogExp2(0xf3371a, 0.013)
const showGuide = makeGuide(scene)
const skybox = sky()
scene.add(skybox)
const drift = vapour(scene, skybox.material.uniforms.grain.value)
let scale = 1
function resize() {
  renderer.setPixelRatio(Math.min(1.35, devicePixelRatio) * scale)
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = view.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  // Shrink the weapon in narrower windows around a point below the reticle.
  // The world camera and the player's chosen field of view stay independent.
  view.zoom = Math.min(1, Math.sqrt((view.aspect * 9) / 16))
  view.setViewOffset(
    innerWidth,
    innerHeight,
    0,
    -0.49 * innerHeight * (1 - view.zoom),
    innerWidth,
    innerHeight,
  )
}
resize()
window.onresize = resize
let rand = seed(535)
$('dust').setAttribute(
  'd',
  Array.from(
    { length: 1850 },
    () => `M${rand() * 690} ${rand() * 150}l${rand() ** 5 * 8 + 1} -.5v${rand() * 1.8}Z`,
  ).join(''),
)
const bowman = archer()
const drawSolar = solarEffects()
const helix = helixArt()
const surge=surgeArt()
const raptor = shrike()
const spider = weaver(),
  drawSilk = silkArt()
const siege = nautilus(),
  shellArt = grenade()
const bellBeast = stormbell(),
  drawMines = mineEffects()
const keeper = lantern(),
  drawWard = wards()
const dazeArt = forge(stone)
for (let i = 0; i < 5; i++) {
  const a = i * PI * 0.4,
    x = 0.63 * Math.cos(a),
    z = 0.63 * Math.sin(a)
  for (const s of [-1, 1]) dazeArt.rod('#ffdc51', [x, 0, z], [x, s * 0.19, z], 0.086, 0, 5)
}
const sparks = dazeArt.mesh()
const laserEnd = new T.Vector3()
const sightLine = new T.Mesh(
  new T.CylinderGeometry(0.42, 1, 1, 8).rotateX(PI / 2),
  new T.MeshBasicMaterial({
    color: 0xff343b,
    transparent: true,
    opacity: 0.79,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
)
const drawBolts = ordnance(scene)
const mirrorHits = reflections(scene)
const seraph = choir(),
  sunEye = warden()
const reaver = demon(0, true)
const models = colors.map((_, i) => demon(i)),
  weapons = guns.map((_, i) => weapon(i))
const muzzle = discharge(gunScene, skybox.material.uniforms)
const receivers = weapons.map(armature)
const cycleShotgun = breakAction(weapons[1])
const drawTrail = clawTrail()
const drawSwipe = swipeTrail()
const bowSight = crossbow()
const drawWake = wingWake()
const drawRam = ramWake()
const driveSpark = capacitor(weapons[0])
const driveRipper = induction(weapons[2])
const openIris = starIris(weapons[3]),
  rocketArt = comet()
const blast = explosion(scene, skybox.material.uniforms)
let menuCast = new T.Group()
for (let [id, x, y, z, s] of [[0, 2.82, 1.69, 16.3, 1.08]]) {
  let m = models[id].clone()
  m.position.set(x, y, z)
  m.scale.setScalar(s)
  m.rotation.y = -0.84
  m.rotation.z = -0.046
  m.userData.base = y
  menuCast.add(m)
}
const frostHero = seraph.clone()
frostHero.position.set(3, 2.4, 15.9)
frostHero.rotation.y = -0.61
frostHero.scale.setScalar(0.81)
menuCast.add(frostHero)
scene.add(menuCast)
const motes = new T.BufferGeometry(),
  pts = []
for (let j = 0; j < 1100; j++) pts.push(r() * 48 - 24, r() * 20, r() * 58 - 29)
motes.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
let embers = new T.Points(
  motes,
  new T.PointsMaterial({
    color: 0xff9a32,
    size: 0.063,
    map: seraph.children[0].material.map,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  }),
)
scene.add(embers)
const lootArt = supplies()
const {
  setTerrain,
  chargeArt,
  pulseArt,
  kickArt,
  breakerArt,
  waveArt,
  venomArt,
  spitArt,
  ventArt,
  mortarArt,
  fuseArt,
  clawArt,
  hookArt,
  sickleArt,
} = hazards(skybox.material.uniforms)
const shadowPixels = Uint8Array.from({ length: 64 * 64 * 4 }, (_, i) => {
  const j = i >> 2
  return i % 4 === 3 ? Math.max(0, Math.min(255, 450 - 14 * Math.hypot((j % 64) - 32, (j >> 6) - 32))) : 255
})
const shadowMap = new T.DataTexture(shadowPixels, 64, 64)
shadowMap.magFilter = T.LinearFilter
shadowMap.needsUpdate = true
const shadow = new T.Mesh(
  new T.CircleGeometry(1, 32),
  new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    color: 0x100613,
    opacity: 0.88,
    map: shadowMap,
  }),
)
shadow.rotation.x = -PI / 2
const heroShadow = shadow.clone()
heroShadow.position.set(2.82, 0.095, 16.3)
heroShadow.scale.set(1.68, 1.25, 1)
menuCast.add(heroShadow)
function poseActor(renderer, scene, camera, geometry, mat) {
  const e = this.userData.enemy
  if (!e) return
  const range = e.m.distanceTo(camera.position)
  selectDetail(renderer, geometry, range / e.size, true)
  mat.uniforms.carapace.value = e.battery ? T.MathUtils.smoothstep(range, 1.86, 3.58) : 1
  actorPose(e, mat.uniforms.action.value)
  if (e.type === 0 && !e.reaver) swipePose(e, mat.uniforms.swipe.value)
  // The Nautilus uses the Ram's leg joint indices on the shared skin.
  if (e.battery) mat.uniforms.swipe.value.setScalar(0)
  const dye = sigil(e)
  mat.uniforms.manifest.value.set(dye.r, dye.g, dye.b, e.revealed ? 1 : e.age)
  if (mat.defines.WARDEN) eyePose(e, mat.uniforms.gaze.value)
  mat.uniforms.hookHeat.value = e.cut ? e.tell : 0
  if (e.battery) mat.uniforms.hookHeat.value = 1 - T.MathUtils.smoothstep(range, 2.79, 5.12)
  if (e.storm) mat.uniforms.hookHeat.value = bellCharge(e)
  if(e.ray) mat.uniforms.hookHeat.value=e.tell
  if (e.type === 3) {
    mat.uniforms.hookHeat.value = hornHeat(e)
    ramBalance(e, mat.uniforms.swipe.value)
  }
  if (e.type === 0 && !e.reaver && !(e.dazed > 0 || e.frozen > 0))
    mat.uniforms.hookHeat.value = e.fangHeat || 0
  if (e.spit) mat.uniforms.hookHeat.value = e.tell || 0
  else if (e.type === 2 && e.single) mat.uniforms.hookHeat.value = e.strike || 0
  const sacs = mat.uniforms.sacMask.value
  if (e.spit || (e.glands && e.single && e.strike > 0)) {
    for (let i = 0; i < 2; i++) {
      const a = e.glands[i]
      sacs.setComponent(i, a.broken ? Math.min(1, 0.01 + (e.age - a.punctured) / 0.18) : 0)
    }
  } else sacs.set(-1, -1)
  if (e.perch) {
    mat.uniforms.hookHeat.value = e.lock ? e.tell : 0
    mat.uniforms.bowMask.value = bowMask(e)
  }
  mat.uniformsNeedUpdate = true
}
function actorPose(e, action) {
  const u = e.vault?.progress
  const strike = e.vault
    ? Math.min(1, u * 2.6)
    : e.reaver
      ? hookPose(e)
      : (e.strike || 0) - (e.tell || 0) * 0.89
  action.set(e.stride ?? 1, e.gait ?? 0.5, strike, Math.max(0, e.flash / 0.085) ** 2)
  if (e.type === 3) action.z = 0
  if(e.ray) action.x=e.age
  if (e.storm) {
    action.x = e.age
    action.z = -0.14 * bellCharge(e) + 0.26 * sin(PI * e.strike)
  }
  if (e.helix) {
    action.x = e.dazed > 0 ? -1 : e.spool ? e.tell : 0
    action.y = e.spool ? 0 : e.strike || 0
    action.z = 0
  }
  if (e.perch) {
    action.x = e.age * 4.2
    if (e.bank) action.y = -sin(PI * e.bank.t)
    action.z = e.strike - 0.34 * e.tell
  }
  if (e.type === 1 && !e.storm && !e.shrike && !e.helix)
    action.x = e.age * 8.4 + (e.patrol == null ? e.phase : e.patrol * 2.4)
  if (e.vault) {
    action.x = 4.2 + u * 1.95
    action.y = 1.13 * sin(u * PI)
  }
}
frostHero.onBeforeRender = menuCast.children[0].onBeforeRender = (renderer, scene, cam, geo, mat) => {
  selectDetail(renderer, geo, 0, true)
  mat.uniforms.action.value.set(0, 0, 0, 0)
  mat.uniforms.swipe.value.setScalar(0)
  mat.uniforms.manifest.value.w = 1
  mat.uniforms.carapace.value = 1
  mat.uniformsNeedUpdate = true
}
const particles = [],
  pool = new T.InstancedMesh(new T.IcosahedronGeometry(), new T.MeshBasicMaterial(), 650)
pool.frustumCulled = false
pool.count = 0
scene.add(pool)
const plumes = spray()
scene.add(plumes)
const helper = new T.Object3D(),
  col = new T.Color()
function shatter(p, c) {
  for (let i = 0; i < 14; i++) {
    const v = V(r() - 0.5, r() * 0.86, r() - 0.5).multiplyScalar(8)
    particles.push({
      p: p.clone(),
      v,
      c,
      life: 0.57 + r() * 0.71,
      size: 0.034 + r() * 0.067,
      chunk: true,
    })
  }
}
function splash(p, speed) {
  const count = Math.min(46, Math.round(speed * 1.65))
  for (let i = 0; i < count; i++) {
    const a = 2.4 * i + r() * 0.24,
      dx = cos(a),
      dz = sin(a)
    const out = 1.6 + r() * 3.8
    particles.push({
      p: V(p.x + 0.32 * dx, Math.max(0.075, p.y - 1.575), p.z + 0.32 * dz),
      v: V(dx * out, 2.1 + r() * Math.min(4.5, speed * 0.2), dz * out),
      c: i % 3 === 0 ? 0xc1fffd : 0x5caed8,
      size: 0.011 + r() * 0.021,
      life: 0.21 + r() * 0.29,
    })
  }
}
function bits(p, c, n, s) {
  for (let j = 0; j < n; j++) {
    let v = V(r() - 0.5, r() - 0.26, r() - 0.5).multiplyScalar(s)
    particles.push({
      p: p.clone(),
      v,
      c: j % 3 ? c : hot,
      life: 0.16 + r() * 0.43,
      size: 0.014 + r() * 0.034,
    })
  }
}
function collapse(e) {
  const center = e.m.clone()
  const right = V(g.p.z - center.z, 0, center.x - g.p.x).normalize()
  const tint = sigil(e).getHex()
  for (let i = 0; i < 38; i++) {
    const reach = (1.68 + 0.98 * r()) * e.size
    const phase = PI * (i % 2) + 0.174 * i + 0.16 * r()
    particles.push({
      p: V(),
      end: V(),
      center,
      right,
      reach,
      phase,
      born: g.time,
      life: sealDuration,
      c: i % 4 ? tint : 0xffe6a3,
      width: 0.013 + 0.018 * r(),
    })
  }
}
function stepParticles(dt) {
  if (particles.length > 650) particles.splice(0, particles.length - 650)
  pool.count = 0
  for (let j = particles.length - 1; j >= 0; j--) {
    let a = particles[j]
    if (a.origin) {
      const u = (g.time - a.born) / 0.128 - a.lag
      if (u < 0) continue
      a.life = 0.19 * (1 - u)
      salvagePoint(a.p, a, g.p, u, input.yaw)
      salvagePoint(a.end, a, g.p, u + 0.04, input.yaw)
      if (a.life > 0 && a.end.distanceToSquared(g.p) < 0.9) continue
    } else if (a.center) {
      const u = (g.time - a.born) / sealDuration
      a.life = sealDuration * (1 - u)
      splinter(a.p, a.center, a.right, a.phase, a.reach, u)
      splinter(a.end, a.center, a.right, a.phase, a.reach, u + 0.036)
      if (a.p.distanceToSquared(g.p) < 0.8 && a.life > 0) continue
    } else a.life -= dt
    if (a.life <= 0) {
      particles.splice(j, 1)
      continue
    }
    helper.position.copy(a.p)
    if (a.end) {
      helper.lookAt(a.end)
      const width = (a.width || 0.009) * Math.min(1, a.life * (a.width ? 9 : 27))
      helper.scale.set(width, width, a.end.distanceTo(a.p) * 0.56)
      helper.position.lerp(a.end, 0.5)
    } else {
      a.v.y -= dt * 16
      a.p.addScaledVector(a.v, dt)
      const level = elevation(world.terrain, a.p.x, a.p.z) + a.size * 0.61
      if (a.p.y < level && a.v.y < 0) {
        a.v.y *= -0.33
        a.v.x *= 0.63
        a.v.z *= 0.63
        a.p.y = level
      }
      // Keep impact sparks from eclipsing the reticle at point-blank range.
      helper.position.copy(a.p)
      const size = a.size * Math.min(1, a.life * 6, a.p.distanceToSquared(g.p) * 0.24)
      if (a.chunk) {
        helper.rotation.set(a.p.y * 2, a.p.x, a.p.z)
        helper.scale.set(size, size * 0.43, size * 1.69)
      } else {
        helper.lookAt(a.p.clone().add(a.v))
        helper.scale.set(size * 0.64, size * 0.64, size * (1.09 + a.v.length() * 0.72))
      }
    }
    helper.updateMatrix()
    pool.setMatrixAt(pool.count, helper.matrix)
    col.set(a.c)
    if (a.chunk) col.multiplyScalar(0.09 + 0.89 * T.MathUtils.smoothstep(a.life, 0.19, 1.08))
    else if (a.width) col.multiplyScalar(4)
    pool.setColorAt(pool.count++, col)
  }
  pool.instanceMatrix.needsUpdate = true
  if (pool.instanceColor) pool.instanceColor.needsUpdate = true
}
let world,
  g,
  k = 0,
  mode = 'intro',
  actors = new Map(),
  weaponId = -1,
  gun,
  recoil = 0,
  landing = 0,
  weaponSwayX = 0,
  weaponSwayY = 0,
  hurt = 0,
  hit = 0,
  swap = 0,
  notice = '',
  expiry = 0,
  clock = 0,
  prior = 0,
  failedTime = 0,
  splits = [],
  retries = 0
const input = { yaw: 0, pitch: 0, x: 0, z: 0 }
const controls = playClock(weaponCommand)
const viewKick = cameraMotion()
function announce(msg, duration = 1.6) {
  notice = msg
  expiry = g.time + duration
}
const falling = new Map()
let fallBlocks
const arenaBlocks = () => fallBlocks
function burnPose(renderer, scene, camera, geometry, mat) {
  mat.uniforms.sacMask.value.set(-1, -1)
  const a = this.userData.ash
  const range = a.pos.distanceTo(camera.position)
  const e = this.userData.enemy
  mat.uniforms.carapace.value = e?.battery ? T.MathUtils.smoothstep(range, 1.86, 3.58) : 1
  mat.uniforms.hookHeat.value = e?.battery ? 1 - T.MathUtils.smoothstep(range, 2.79, 5.12) : 0
  selectDetail(renderer, geometry, range * 1.6, true)
  const u = a.progress
  const relax = T.MathUtils.smoothstep(u, 0, 0.35)
  if (a.swipe) mat.uniforms.swipe.value.copy(a.swipe).multiplyScalar(1 - relax)
  else mat.uniforms.swipe.value.setScalar(0)
  if (mat.defines.WARDEN) mat.uniforms.gaze.value.copy(a.gaze).lerp(closedEye, relax)
  mat.uniforms.action.value.set(
    a.pose.x,
    a.pose.y * (1 - relax),
    a.pose.z * (1 - relax) - 0.26 * relax,
    Math.max(0, 1 - u * 8) ** 2 * 0.34,
  )
  if (a.limbs) mat.uniforms.hinges.value.fromArray(a.limbs)
  else mat.uniforms.hinges.value.setScalar(0)
  mat.uniforms.breakup.value.set(a.tint.r, a.tint.g, a.tint.b, a.limbs ? Math.max(0,(u-.32)/.68) : u)
  mat.uniforms.burnAxis.value.copy(a.impact)
  mat.uniforms.burnOrigin.value.set(a.pos.x, a.pos.y, a.pos.z, a.sealed ? 0 : 1 / a.size)
  mat.uniforms.suction.value = a.sealed ? u : 0
  mat.uniformsNeedUpdate = true
}
const closedEye = new T.Vector4(0.81, 1, 0, 0)
function ignite({ e, weapon, source }) {
  drawBreaches.seal(e, g.time)
  if (interrupted(e) && e.age < 0.072) return
  const m = actors.get(e)
  if (!m || e.m.distanceToSquared(g.p) > 55 * 55) return
  const a = fall(e, source, weapon, g.time)
  a.pose = new T.Vector4()
  actorPose(e, a.pose)
  if (e.type === 0 && !e.reaver) a.swipe = swipePose(e, new T.Vector4())
  if (e.type === 3) a.swipe = ramBalance(e, new T.Vector4())
  if (e.warden) a.gaze = eyePose(e, new T.Vector4())
  a.tint = new T.Color(ashColor(e))
  if (a.sealed) a.tint.copy(sigil(e))
  a.rotation = m.quaternion.clone()
  hingeRig(a,e)
  m.traverse((o) => {
    if (o.isSprite) {
      o.visible = false
      return
    }
    if (!o.isMesh) return
    if (!o.geometry.attributes.joint) {
      o.visible = false
      return
    }
    o.material = o.material.defines?.WARDEN ? wardenAsh : cinder
    o.userData.ash = a
    o.onBeforeRender = burnPose
  })
  if (falling.size >= 6) falling.delete(falling.keys().next().value)
  falling.set(e, a)
}
function ashColor(e) {
  if (e.frozen > 0) return 0x53eaff
  if (e.battery) return 0xff8939
  if (e.keeper) return 0xff2988
  if (e.shrike) return 0xff278d
  if (e.nest) return 0xff490a
  return sigil(e).getHex()
}
function event(id, p, n, radius, intercept, rocket) {
  if (id === 'tideMist') {
    bits(p, 0x6afff8, 8, 5)
    return
  }
  if (id === 'tideStop' || id === 'tideReturn') {
    bits(p, 0x68ffff, 23, 11)
    bits(p, 0xffcb61, 11, 8)
  }
  if (id === 'silkBreak') {
    drawSilk.snap(radius, g.time)
    if (radius.reason !== 'expire') {
      bits(p, radius.reason === 'hit' ? 0xff4622 : 0x42faff, 19, 10)
      bits(p, 0xffe4a4, 9, 6)
    }
  }
  if (id === 'jetBreak') {
    sound('wash', n, p, g.p, input.yaw, radius)
    return
  }
  if (id === 'wash') {
    disturb(world.floor.material.uniforms.contacts.value, n, p, g.p, g.time)
    sound(id, n, p, g.p, input.yaw, radius)
    return
  }
  if (id === 'reboundHit') {
    mirrorHits.impact(radius, g.time)
    bits(p, 0xff64ce, 12, 8)
    bits(p, 0xffed87, 9, 13)
    return
  }
  if (id === 'reflect' || id === 'wardReturn') {
    mirrorHits.hit(radius, g.p, g.time, id === 'reflect' && !(g.journey.reflectUntil > g.time))
    if (intercept) sound('reflect', n, p, g.p, input.yaw)
    return
  }
  if (id === 'echoCatch') {
    bits(V(p.x, p.y - 0.95, p.z), 0x6dffff, 31, 9)
    bits(V(p.x, p.y - 1.42, p.z), 0xffbd36, 21, 6)
  }
  if (id === 'shieldPing' || id === 'shieldReply') bits(p, 0xffdb69, id === 'shieldPing' ? 14 : 34, 9)
  if (id === 'halo') bits(V(p.x, p.y - 0.45, p.z - 1.6), 0x44fff8, 36, 13)
  if (id === 'refraction') bits(p, 0x68ffff, 33, 13)
  if (id === 'awaken' || id === 'boneStrike') {
    bits(p, 0x4fffea, 17, 9)
    bits(p, 0xffdca6, 9, 13)
  }
  if (id === 'spectrum') {
    const c = [0x4fefff, 0xff50b4, 0xffc545][radius]
    particles.push({ p, end: n, c, width: 0.083, life: 0.36 })
    for (const s of [-1, 1]) {
      const mid = p.clone().lerp(n, 0.5)
      mid.x += s * 0.31
      mid.z -= s * 0.19
      particles.push(
        { p, end: mid, c: 0xfffcd7, width: 0.027, life: 0.17 },
        { p: mid, end: n, c, width: 0.035, life: 0.2 },
      )
    }
    bits(n, c, 17, 9)
    return
  }
  if (id === 'moon' || id === 'moonbreak') {
    const take = id === 'moon'
    sound(take ? 'siren' : 'deflect', take ? n : 0, p, g.p)
    bits(p, take ? 0xffde81 : 0xb3caff, take ? 23 : 34, 7)
    if (!take) $('wards').animate([{ filter: 'brightness(3)' }, { filter: 'none' }], 260)
    return
  }
  if (id === 'crest') {
    splash(p, 21)
    sound('jet', 3, p, g.p)
  }
  if (id === 'crestHit') bits(p, 0x63ffe4, 18, 8)
  if (id === 'surfHint') announce('HARBOR   /   DASH + JUMP IN WATER TO LAUNCH', 2.45)
  if (id === 'surf') {
    splash(p, 21)
    bits(p, 0x68ddff, 22, 9)
    sound('jet', 3, p, g.p)
  }
  if (id === 'requiem') bits(V(p.x, 0.22, p.z), 0x6dffee, 33, 13)
  if (id === 'offering') bits(p, 0xffd26d, 11, 6)
  if (id === 'wither' || id === 'soulHit') bits(p, 0x68ffdc, id === 'wither' ? 9 : 28, 9)
  if (id === 'glassPair' || id === 'glassStep') {
    const c = id === 'glassPair' ? 0xffd969 : 0x79faff
    for (const s of [-1, 1]) bits(V(p.x + s * 1.6, p.y - 0.35, p.z + n * 2.7), c, 16, 6)
  }
  if (id === 'slam') {
    bits(V(p.x, p.y - 1.15, p.z), flooded(p.x, p.z) ? 0x54f6ff : 0xffbd56, 55, 18)
    bits(V(p.x, p.y - 0.7, p.z), 0xfffcd3, 22, 10)
  }
  if (id === 'jet') bits(p, 0x68ddff, 29, 9)
  if (id === 'rainReady') bits(p, 0xbbecff, 19, 6)
  if (id === 'thunder') {
    bits(p, 0x83ddff, 42, 12)
  }
  if (id === 'detonate') {
    blast.burst(p)
    bits(p, 0xff8627, 38, 10)
  }
  if (id === 'siren') {
    bits(p, n === 3 ? 0xffbe55 : 0x52eeff, 18, 6)
  }
  if (id === 'reefHint') announce('PEARL REEF   /   LIGHT BOTH TERRACES', 2.45)
  if (id === 'pearl') {
    announce(n === 3 ? 'PEARL DASH   /   REFLECT INCOMING FIRE' : 'ONE LIT   /   JUMP TO THE NORTH BRIDGE', 3)
    bits(p, 0xff87d3, 49, 10)
  }
  if (id === 'recoverAmmo') return drawSalvage(particles, p, n, g)
  if (id === 'lunarPulse') bits(p, 0x9cffff, 17, 10)
  if (id === 'threaded') {
    bits(p, 0x55ffef, 13, 6)
  }
  if (id === 'votive') {
    bits(p, n === 1 ? 0x24eeff : 0xff6237, 36, 8)
    sound('loot', 0, p, g.p)
    return
  }
  if (id === 'rupture' || id === 'popMine') {
    bits(p, id === 'rupture' ? 0x63ffe4 : 0xff7a19, id === 'rupture' ? 43 : 14, 12)
    if (id === 'rupture') {
      blast.burst(p)
      hit = 0.108
    }
  }
  if (id === 'cannon') {
    particles.push({ p, end: n, c: 0x5dffff, life: 0.115 })
    bits(p, 0x33ffea, 9, 10)
    bits(n, 0xffaf39, 11, 13)
    viewKick.kick(g.time, 0.004)
    return
  }
  if (id === 'sunstrike') {
    bits(p, 0xffd26b, 52, 15)
    viewKick.kick(g.time, -0.009)
  }
  if (id === 'prism') {
    bits(p, 0xff6699, 56, 13)
  }
  if (id === 'canticle') {
    bits(p, 0xffbc68, 32, 8)
  }
  if (id === 'deflect' || id === 'shatterWard') bits(p, 0xff3289, id === 'deflect' ? 6 : 43, 10)
  if (id === 'codex') {
    announce('GILDED CODEX   /   SECRET SWITCHES MARKED ON MAP', 3.6)
    sound('wings', 0, p, g.p)
    bits(p, 0xffd26a, 38, 10)
  }
  if (id === 'wings') bits(p, 0x68fff4, 28, 8)
  if (id === 'flap') bits(p, 0x4efffc, 16, 6)
  if (id === 'overdrive') bits(p, 0xffdb65, 20, 7)
  const contact = id === 'step' || id === 'land'
  if ((contact && radius === 'water') || id === 'surf') {
    const wakes = world.floor.material.uniforms.wakes.value
    const wave = wakes.shift()
    wave.set(p.x, p.z, g.time, id === 'surf' ? 2 : id === 'land' ? Math.min(1.75, n * 0.098) : 0.62)
    wakes.push(wave)
    if (id === 'land') splash(p, n)
  }
  const sealed = id === 'kill' && radius?.e && interrupted(radius.e)
  sound(
    sealed ? 'collapse' : id === 'open' && k === 9 ? 'sunrise' : id,
    id === 'loot' && radius?.slot ? radius.slot : n,
    id === 'pierce' ? g.p : p,
    g.p,
    input.yaw,
    contact ? radius : id === 'burst' && rocket ? (rocket.caught == null ? 'impact' : 'remote') : id === 'kill' && radius?.e?.battery ? 'nautilus' : undefined,
  )
  if (id === 'kickback' && n) {
    bits(V(p.x, p.y - 1.48, p.z), 0xff7528, 42, 12)
    bits(V(p.x, p.y - 1.43, p.z), 0xffe68d, 25, 8)
  }
  if (id === 'bound') bits(V(p.x, p.y - 0.8, p.z), 0xff8a35, 16, 6)
  if (id === 'rake') bits(V(p.x, p.y - 0.78, p.z), 0xff3420, 23, 11)
  if (id === 'breakVault') {
    bits(p, 0xff9837, 32, 12)
    bits(p, 0xfffdd8, 13, 17)
  }
  if (id === 'dropClaws') bits(V(p.x, p.y - 1, p.z), 0xffbd71, 16, 6)
  if (id === 'toll') bits(p, 0xffcf48, 48, 13)
  if (id === 'daze') bits(p, 0xffe26e, 13, 6)
  if (id === 'unseal') bits(p, 0xffd85a, 23, 6)
  if (id === 'slag') {
    bits(p, 0xff6a13, 72, 16)
    bits(p, 0xffdf8f, 26, 10)
  }
  if (id === 'arc') {
    let last = p.clone()
    for (let i = 1; i <= 7; i++) {
      const end = p.clone().lerp(n, i / 7)
      if (i < 7) end.add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.73))
      particles.push({ p: last, end, c: 0x79ffff, life: 0.11 })
      last = end
    }
  }
  if (id === 'splinter') bits(p, 0xffb3ff, 17, 8)
  if (id === 'puncture') {
    bits(p, 0xbaff08, 24, 8)
    bits(p, 0xfffbc3, 8, 13)
  }
  if (id === 'freeze') bits(p, 0x68ffff, 23, 6)
  if (id === 'leech') bits(p, 0x1afddb, 31, 9)
  if (id === 'breach') {
    bits(p, 0xff8826, 66, 21)
    bits(p, 0xffdc9a, 38, 12)
    if (p.distanceTo(g.p) < 32) viewKick.kick(g.time, 0.013, 0.005)
  }
  if (id === 'clash') {
    bits(p, 0x52edff, 28, 12)
    bits(p, 0xffffbf, 16, 8)
  }
  if (id === 'crash') {
    bits(p, 0xff8826, 38, 12)
    if (p.distanceTo(g.p) < 9) viewKick.kick(g.time, -0.008)
  }
  if (id === 'land') {
    landing = Math.min(0.18, n * 0.008)
    viewKick.kick(g.time, 0, 0, landing * 0.7)
  }
  if (id === 'spawn') bits(p, colors[n], 21, 4)
  if (id === 'hit') {
    if (radius?.hp > 0 && rocket?.isVector3) {
      const e = radius
      const kick = e.flinch ??= { tick:-1, force:0, side:0 }
      if (kick.tick !== g.time) {
        kick.force = 0
        kick.side = kick.side > 0 ? -1 : 1
      }
      kick.tick = g.time
      kick.force = Math.min(1, kick.force + intercept / 56) / (e.type === 5 ? 2 : 1)
      kick.yaw = Math.atan2(rocket.x - p.x, rocket.z - p.z)
    }
    if (hit < 0.07) {
      $('hit').classList.remove('finish')
      hit = 0.116
    }
    bits(p, radius?.m ? ashColor(radius) : colors[n], 4, 6)
  }
  if (id === 'kill') {
    if (radius) ignite(radius)
    if (sealed) collapse(radius.e)
    else {
      const tint = radius?.e ? ashColor(radius.e) : colors[n]
      bits(p, tint, 33, 12)
      shatter(p, tint)
    }
    hit = 0.19
    $('hit').classList.add('finish')
  }
  if (id === 'hurt') {
    hurt = Math.max(hurt, Math.min(0.67, 0.19 + 0.029 * radius.health))
    const force = Math.min(0.011, 0.004 + 0.00055 * radius.health)
    const side = radius.vertical ? 0 : sin(radius.bearing + input.yaw)
    viewKick.kick(g.time, -force, -force * side)
    if (radius.broken) sound('armorBreak', 0, g.p, g.p)
  }
  if (id === 'burst') {
    if (n !== -1) bits(p, colors[n], 9, 5)
    if (n === -1) {
      starFragments(particles,p,rocket,g.p,r)
      viewKick.kick(g.time, 0.008 * Math.min(1, 10 / Math.max(1, p.distanceTo(g.p))))
      blast.burst(p, radius, intercept, rocket)
    }
  }
  if (id === 'erupt') bits(p, k === 8 ? 0x89eeff : 0xff8427, 35, 12)
  if (id === 'rage') {
    announce(k === 9 ? 'ECLIPSE TOTAL' : k === 8 ? 'THE CHOIR ASCENDS' : 'THE KING AWAKENS', 1.31)
    sound('boss')
    bits(p, 0xff3754, 69, 20)
  }
  if (id === 'seal') {
    announce(n === 3 ? 'LAST SEAL  /  PURGE THE GUARD' : 'SEAL ' + n + ' OF 3    +15 ARMOR')
    bits(p, 0xffbd36, 53, 9)
  }
  if (id === 'relic') announce('SECRET    ◆    ' + relics[n], 3)
  if (id === 'door') announce(n, 2.4)
  if (id === 'locked' && !g.journey.gate) announce(n + '   /   G  SHOW ROUTE', 2.7)
  if (id === 'fire') {
    recordFire(g, n)
    recoil = [0.58, 1, 0.32, 0.94][n]
    muzzle.fire(n, g.overdrive > 0)
    viewKick.kick(g.time, recoil * 0.016)
  }
  if (id === 'fluxCast') {
    recoil = 0.88
    viewKick.kick(g.time, 0.014)
    bits(p, 0x63ecff, 24, 7)
  }
  if (id === 'fluxBreak') bits(p, 0x79ffff, 38 + 5 * n, 14)
  if (id === 'pierced') bits(p, 0xff9832, 19, 14)
  if (id === 'trace' || id === 'pierce') {
    const right = V(cos(input.yaw), 0, -sin(input.yaw))
    const up = right.clone().cross(g.aim)
    let start = g.p
      .clone()
      .addScaledVector(g.aim, 0.91)
      .addScaledVector(right, 0.081)
      .addScaledVector(up, -0.106)
    if (id === 'pierce') {
      recoil = 1.08
      viewKick.kick(g.time, 0.017)
      bits(p, 0xffbe28, 21, 12)
      if (p.distanceTo(g.p) < 1.24) return
      const length = start.distanceTo(p)
      const segments = Math.min(80, Math.ceil(length * 5))
      const nodes = Array.from({ length: segments + 1 }, (_, i) => {
        const u = i / segments
        return start.clone().lerp(p, u * (0.35 + 0.65 * u))
      })
      for (let i = 1; i <= segments; i++)
        particles.push({ p: nodes[i - 1], end: nodes[i], c: 0xffeba2, width: 0.017, life: 0.155 })
      for (const s of [-1, 1]) {
        let last = start
        for (let i = 1; i <= segments; i++) {
          const t = i / segments,
            a = i * 0.82,
            r = s * Math.min(0.148, 0.008 * i, 0.025 * (segments - i))
          const next = nodes[i]
            .clone()
            .addScaledVector(right, cos(a) * r)
            .addScaledVector(up, sin(a) * r)
          particles.push({
            p: last,
            end: next,
            c: i % 5 ? 0xff4b09 : 0xffad25,
            width: 0.009,
            life: 0.14 + t * 0.08,
          })
          last = next
        }
      }
      return
    }
    const tracer = g.overdrive ? 0xffdf59 : tint[n]
    if (p.distanceTo(g.p) > 1.24) particles.push({ p: start, end: p, c: tracer, life: 0.046 })
    bits(p, tracer, 3, 4)
  }
}
function load(stage) {
  drawSilk.reset()
  if (world && stage !== k) {
    scene.remove(world.group)
    world.group.traverse((o) => {
      o.userData.release?.()
      if (o.isMesh && o.geometry.type === 'BufferGeometry') o.geometry.dispose()
    })
    world = null
  }
  k = stage
  if (!world) {
    world = arena(k)
    scene.add(world.group)
  }
  scene.fog.color.set(
    [0xed3819, 0x9567a6, 0xcd359a, 0xc88635, 0xfe401c, 0xc51b35, 0x70a4df, 0x8977f1, 0x4ccdd6, 0xffb443][k],
  )
  setTerrain(world.terrain)
  fallBlocks = world.blocks.concat(world.spans || [])
  embers.material.color.set(k >= 6 ? 0xcdeaff : 0xff9a32)

  for (let m of actors.values()) scene.remove(m)
  actors.clear()
  drawBreaches([])
  drawFlux()
  drawBolts([])
  mirrorHits.update()
  falling.clear()
  particles.length = 0
  g = game(k, world, event)
  for (const w of world.floor.material.uniforms.wakes.value) w.z = -10
  for (const w of world.floor.material.uniforms.contacts.value) w.z = -10
  if (k === 9)
    g.journey.save = () => {
      latest = { data: g.journey.snapshot(), retries, failedTime }
      latest.data.view = [input.yaw, input.pitch]
      try {
        localStorage.setItem(slotName, JSON.stringify(latest))
      } catch {}
    }
  world.gate.visible = false
  input.pitch = input.yaw = input.x = input.z = 0
  if(k===1) input.yaw=.35
  pool.count = 0
  muzzle.reset()
  blast.reset()
  viewKick.reset()
  landing = weaponSwayX = weaponSwayY = recoil = hurt = hit = 0
  announce(k === 0 ? 'PURGE THE COURTYARD' : k === 9 ? '' : k >= 6 ? 'CLAIM THE THREE GOLD SEALS' : '', 1.45)
}
function title(start) {
  splits = []
  clock = prior = retries = failedTime = 0
  $('results').hidden = true
  $('results').replaceChildren()
  $('menu').hidden = $('shade').hidden = false
  $('summary').textContent = ''
  $('eyebrow').innerHTML =
    '<i>◆</i> ' + (start ? 'EPISODE 02 &nbsp; / &nbsp; RIMEFALL' : 'EPISODE 01 &nbsp; / &nbsp; CINDER GATE')
  if (start === 9) load(9)
  const save = start === 9 ? readSave() : readCheckpoint(start)
  $('continue').hidden = !save
  if (save)
    $('continue').textContent =
      start === 9
        ? 'CONTINUE  /  ' +
          names[world.tiles.get(index(save.data.pos[0], save.data.pos[2])).area].toUpperCase()
        : 'CONTINUE  /  ' + stages[start + save.splits.length].toUpperCase()
  $('play').querySelector('b').textContent = 'START RUN'
  document.body.classList.toggle('frost', !!start)
  document.title = start ? 'RIFTBURN — Rimefall' : 'RIFTBURN — Cinder Gate'
  menuCast.children[0].visible = heroShadow.visible = !start
  frostHero.visible = !!start
  $('overview').textContent = start
    ? '3 arenas   /   107 enemies   /   Hunt the seals'
    : '6 arenas   /   257 enemies   /   Survive the descent'
  $('third').hidden = false
  $('third').textContent = start === 9 ? 'II    /    RIMEFALL' : 'III    /    SUNKEN MERIDIAN'
  $('change').textContent = start ? 'I     /    CINDER GATE' : 'II     /    RIMEFALL'
  document.body.classList.toggle('meridian', start === 9)
  if (start === 9) {
    $('overview').textContent =
      names.length + ' districts   /   ' + world.monsters.length + ' enemies   /   4 secrets'
    $('eyebrow').innerHTML = '<i>◆</i> EPISODE 03 &nbsp; / &nbsp; SUNKEN MERIDIAN'
    document.title = 'RIFTBURN — Sunken Meridian'
    document.body.classList.remove('frost')
  }
  menuCast.visible = start !== 9
  mode = 'intro'
  if (start !== 9) load(start)
}
title(location.hash === '#meridian' ? 9 : 0)
$('third').onclick = () => title(k === 9 ? 6 : 9)
$('change').onclick = () => title(mode === 'intro' ? (k ? 0 : 6) : k === 9 ? 9 : k >= 6 ? 6 : 0)
function menu(state) {
  mapOpen = false
  $('chart').hidden = true
  $('third').hidden = true
  mode = state
  if (state === 'win') sound('win')
  else quiet()
  controls.reset(performance.now(), input)
  input.shoot = false
  if (document.pointerLockElement) document.exitPointerLock()
  $('menu').hidden = $('shade').hidden = false
  $('hud').hidden = true
  if (state === 'win') {
    $('menu').hidden = true
    victory(
      splits,
      retries,
      () => $('play').click(),
      k === 9 ? 9 : k >= 6 ? 6 : 0,
      () => title(k === 9 ? 9 : k >= 6 ? 6 : 0),
      k === 9 ? world : null,
    )
    return
  }
  $('overview').textContent = ''
  $('continue').hidden = true
  $('change').textContent = 'MAIN MENU'
  $('play').querySelector('b').textContent = state === 'dead' ? 'RETRY' : 'RESUME'
  $('summary').textContent = (state === 'dead' ? 'YOU FELL' : 'PAUSED') + '   /   ' + stages[k].toUpperCase()
}
function completeArena() {
  splits.push({
    shellKills: g.journey?.shellKills,
    trail: g.journey?.trail.save(),
    breachKind: g.journey?.breachKind,
    mirrorKill: !!g.journey?.mirrorKill,
    broadsideKills: Number(g.journey?.broadsideKills) || 0,
    secrets: g.journey?.secrets,
    total: g.journey?.total,
    time: g.time + failedTime,
    peak: g.peak,
    byWeapon: g.byWeapon.slice(),
    kills: g.kills,
  })
  failedTime = 0
  clock += g.time
  prior += g.kills
  if (k === 9) {
    latest = null
    try {
      localStorage.removeItem(slotName)
    } catch {}
  } else saveCheckpoint(k >= 6 ? 6 : 0, splits, retries, failedTime)
  if (k === 5 || k === 8 || k === stages.length - 1) menu('win')
  else {
    load(k + 1)
    controls.queue(performance.now(), 'look', input.yaw, input.pitch)
  }
}
function resumeMeridian() {
  g.journey.restore(latest.data)
  const view = latest.data.view
  if (Array.isArray(view) && view.length === 2 && view.every(Number.isFinite) && Math.abs(view[1]) <= 1.48) {
    input.yaw = view[0]
    input.pitch = view[1]
  }
  mode = 'continue'
}
$('continue').onclick = () => {
  if (k === 9) {
    latest = readSave()
    if (!latest) return title(9)
    retries = latest.retries
    clock = failedTime = latest.failedTime
    resumeMeridian()
    $('play').click()
    return
  }
  const save = readCheckpoint(k)
  if (!save) return title(k)
  splits = save.splits
  retries = save.retries
  failedTime = save.failedTime
  clock = failedTime + splits.reduce((n, t) => n + t.time, 0)
  prior = splits.reduce((n, t) => n + t.kills, 0)
  load(k + splits.length)
  $('play').click()
}
$('play').onclick = () => {
  if (k === 9 && (mode === 'intro' || mode === 'win')) latest = null
  if (k === 9 && mode === 'dead' && latest) {
    retries++
    failedTime += g.time - latest.data.time
    latest.retries = retries
    latest.failedTime = failedTime
    try {
      localStorage.setItem(slotName, JSON.stringify(latest))
    } catch {}
    clock = failedTime
    load(9)
    resumeMeridian()
  }
  if (mode === 'dead') {
    retries++
    failedTime += g.time
    clock += g.time
    if (splits.length) saveCheckpoint(k === 9 ? 9 : k >= 6 ? 6 : 0, splits, retries, failedTime)
    load(k)
  }
  if (mode === 'win') {
    $('results').hidden = true
    $('results').replaceChildren()
    splits = []
    clock = prior = retries = failedTime = 0
    load(k === 9 ? 9 : k >= 6 ? 6 : 0)
  }
  mode = 'play'
  controls.reset(performance.now(), input)
  audio()
  $('menu').hidden = $('shade').hidden = true
  $('hud').hidden = false
  menuCast.visible = false
  captureMouse()
}
$('options').onclick = () => {
  $('front').hidden = true
  $('panel').hidden = false
}
$('back').onclick = () => {
  $('front').hidden = false
  $('panel').hidden = true
}
$('music').oninput = $('sfx').oninput = mix
const look = mouseLook()
let captureMode = 'unlocked'
async function captureMouse() {
  const el = renderer.domElement
  try {
    await el.requestPointerLock({ unadjustedMovement: true })
    captureMode = 'raw requested'
  } catch (err) {
    if (mode !== 'play') return
    try {
      await el.requestPointerLock()
      captureMode = 'standard fallback'
    } catch {
      announce('CLICK TO CAPTURE MOUSE')
    }
  }
}
document.onpointerlockchange = () => {
  look.reset()
  if (!document.pointerLockElement && mode === 'play') menu('pause')
}
window.onblur = () => {
  look.reset()
  if (mode === 'play') menu('pause')
}
function weaponCommand(code) {
  if (code === 'KeyQ') select(quickSlot(g))
  else if (typeof code === 'number') select(nextLoaded(g, code))
  else {
    const slot = +code.at(-1) - 1
    if (g.journey && !g.ammo[slot]) g.journey.findAmmo(slot)
    else select(slot)
  }
}
function select(n) {
  if (mode !== 'play' || !equip(g, n)) return
  sound('switch')
}
window.onkeydown = (e) => {
  if (e.code === 'F8' && mode === 'play' && !mapOpen) {
    e.preventDefault()
    if (!e.repeat) {
      render(0, performance.now() / 1000)
      saveReport(g, k, world, input, camera, renderer, mode, {
        ...look.diagnostics(),
        simulation: controls.diagnostics(),
        captureTimeMs: performance.now(),
        captureMode,
        sensitivity: +$('speed').value * 0.000205,
      })
      announce('REPORT   /   DOWNLOAD REQUESTED', 1.25)
    }
    return
  }
  if (e.code === 'Escape' && !$('panel').hidden) {
    $('back').click()
    return
  }
  if (mode === 'intro' && $('panel').hidden && !e.repeat && /^Digit[123]$/.test(e.code)) {
    const stage = [0, 6, 9][+e.code.at(-1) - 1]
    if (stage !== k) title(stage)
    return
  }
  if (e.code === 'Escape' && mode === 'play') menu('pause')
  if (mode !== 'play') return
  if (k === 9 && e.code === 'Tab') {
    e.preventDefault()
    if (e.repeat) return
    mapOpen = !mapOpen
    look.reset()
    controls.reset(performance.now(), input)
    input.shoot = false
    $('chart').hidden = !mapOpen
    if (mapOpen) {
      resetMap(g)
      drawMap(world, g, input.yaw)
      quiet()
    } else audio()
    return
  }
  if (mapOpen) {
    if (
      (!e.repeat || /^(Key[WASD]|Arrow|Equal|Minus)/.test(e.code)) &&
      mapKey(world, g, input.yaw, e.code, e.shiftKey)
    )
      e.preventDefault()
    if (e.code === 'KeyR' && !e.repeat) {
      const j = g.journey
      j.detour = null
      j.stopGate()
      const choices = [null, ...j.routes().map((a) => a.name)]
      j.guidance = choices[(choices.indexOf(j.guidance || null) + 1) % choices.length]
      drawMap(world, g, input.yaw)
    }
    return
  }
  if (e.repeat) return
  if (k === 9 && e.code === 'KeyG' && g.journey.toggleGate(g.journey.gate ? null : undefined)) {
    expiry = 0
    e.preventDefault()
    return
  }
  if (e.code === 'KeyQ' || /^Digit[1-4]$/.test(e.code)) controls.queue(e.timeStamp, 'weapon', e.code)
  else if (movementKey.test(e.code)) controls.queue(e.timeStamp, e.code, true)
}
const movementKey = /^(Key[WASDE]|Space|ShiftLeft|ShiftRight)$/
window.onkeyup = (e) => {
  if (mode === 'play' && !mapOpen && movementKey.test(e.code)) controls.queue(e.timeStamp, e.code, false)
}
window.onwheel = (e) => {
  if (mode !== 'play' || !e.deltaY) return
  if (mapOpen) mapKey(world, g, input.yaw, e.deltaY > 0 ? 'Minus' : 'Equal')
  else controls.queue(e.timeStamp, 'weapon', Math.sign(e.deltaY))
}
window.onmousedown = (e) => {
  if (mode === 'play' && !mapOpen && e.button === 2) controls.queue(e.timeStamp, 'secondary', true)
  if (mode === 'play' && !mapOpen && !e.button) {
    if (!document.pointerLockElement) captureMouse()
    controls.queue(e.timeStamp, 'primary', true)
  }
}
window.oncontextmenu = (e) => {
  if (mode === 'play') e.preventDefault()
}
window.onmouseup = (e) => {
  if (mode === 'play' && !mapOpen && e.button === 0) controls.queue(e.timeStamp, 'primary', false)
}
window.onpointermove = (e) => {
  if (
    mode !== 'play' ||
    mapOpen ||
    document.pointerLockElement !== renderer.domElement ||
    e.pointerType !== 'mouse'
  )
    return
  const s = +$('speed').value * 0.000205
  const { dx, dy } = look.read(e, s, applyLook)
  weaponSwayX = Math.max(-0.105, Math.min(0.105, weaponSwayX + dx * s * 0.17))
  weaponSwayY = Math.max(-0.063, Math.min(0.063, weaponSwayY - dy * s * 0.17))
}
function applyLook(t, dx, dy, s) {
  input.yaw -= dx * s
  input.pitch = Math.max(-1.48, Math.min(1.48, input.pitch - dy * s))
  controls.queue(t, 'look', input.yaw, input.pitch)
}
function sync() {
  drawFlux(g)
  drawBreaches(g.enemies, g.time)
  const live = new Set()
  function get(o, model) {
    live.add(o)
    let m = actors.get(o)
    if (!m) {
      m = model.clone()
      actors.set(o, m)
      scene.add(m)
    }
    return m
  }
  if (g.journey) drawSolar(get, g)
  drawSilk.tails(get, g.time)
  for (const a of g.blades) spinBlade(a.returned ? get(a.marker, helix.returned) : get(a, helix.disc), a)
  if (g.mines.length) drawMines(get, g)
  for (const a of g.shells) {
    const shell = get(a, shellArt)
    shell.position.copy(a.m)
    // A predicted impact can put the descending shell directly through
    // the camera. Cap the apparent size of both the core and its halo.
    const gap = a.m.distanceTo(g.p)
    shell.scale.setScalar(Math.min(1, gap / 3.4) * T.MathUtils.smoothstep(gap, 0.4, 1.15))
    shell.visible = gap > 0.4
    shell.rotation.set(a.age * 8, a.age * 5, 0)
    const mark = get(a.marker, mortarArt)
    mark.position.copy(a.end)
    mark.position.y = a.deck ? a.end.y - 0.17 : 0
    mark.scale.setScalar(blastRadius)
    const clockRing = get(a.timer, fuseArt)
    clockRing.position.copy(mark.position)
    clockRing.scale.setScalar(blastRadius * (1 - a.age / a.duration))
    footprint(mark, world.spans, blastRadius, a.age / a.duration)
    footprint(clockRing, world.spans, blastRadius)
  }
  for (let e of g.enemies) {
    if (k === 9 && e.m.distanceToSquared(g.p) > 10000) continue
    if (e.ward) drawWard(get, e)
    let m = get(
        e,
        e.ray ? surge.body : e.nest
          ? spider
          : e.helix
            ? helix.body
            : e.battery
              ? siege
              : e.shrike
                ? raptor
                : e.storm
                  ? bellBeast
                  : e.keeper
                    ? keeper
                    : e.perch
                      ? bowman
                      : e.warden
                        ? sunEye
                        : e.choir
                          ? seraph
                          : e.reaver
                            ? reaver
                            : models[e.type],
      ),
      s = e.size,
      fly = e.warden || e.choir || e.type === 1 || e.type === 4
    if (e.warden) m.children[0].rotation.z = e.age * 0.88 + e.strike * 0.34
    m.position.copy(e.m)
    m.position.y += fly || e.spit ? 0 : 0.062 * sin(e.age * 13)
    if (e.type === 0 && !e.reaver)
      e.fangHeat = e.vault
        ? e.vault.progress
        : 1 - T.MathUtils.smoothstep(e.swipeETA ?? Infinity, 0.04, armTime)
    m.userData.enemy = e
    m.onBeforeRender = poseActor
    m.rotation.y =
      e.charge > 0 || e.wind > 0 ? Math.atan2(e.rush.x, e.rush.z) : Math.atan2(g.p.x - e.m.x, g.p.z - e.m.z)
    m.rotation.x = fly
      ? Math.atan2(e.m.y - g.p.y, Math.max(2, Math.hypot(g.p.x - e.m.x, g.p.z - e.m.z))) * 0.47
      : 0
    m.rotation.z = sin(e.age * (fly ? 3 : 8)) * 0.075
    if(e.ray) {
      m.rotation.z=0
      m.position.y=e.m.y+.093*sin(e.age*4.8)
      surge.draw(get,e)
    }
    if (e.nest) {
      m.rotation.z = 0
      m.position.y = e.m.y
      if (e.silk) drawSilk(get, e)
    }
    if (e.spit) m.rotation.z *= 1 - T.MathUtils.smoothstep(e.tell, 0, 0.2)
    if (e.focus) {
      m.rotation.order = 'YXZ'
      m.rotation.y = Math.atan2(e.focus.x - e.m.x, e.focus.z - e.m.z)
      m.rotation.x =
        Math.atan2(e.m.y - e.focus.y, Math.max(2, Math.hypot(e.focus.x - e.m.x, e.focus.z - e.m.z))) * 0.47
    }
    if (e.vault) {
      const a = e.vault,
        u = a.progress
      m.rotation.order = 'YXZ'
      m.rotation.y = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z)
      m.rotation.x = sin(u * Math.PI) * (1.62 * u - 0.49)
      m.rotation.z = 0.16 * sin(u * 6.28)
      if (a.gap) drawTrail(get, a, m.rotation.y, e.m)
      const mark = get(a.marker, e.reaver ? hookArt : clawArt)
      mark.position.set(a.to.x, a.deck.h + 0.01, a.to.z)
      mark.rotation.set(-Math.PI / 2, 0, m.rotation.y)
      mark.scale.setScalar(clawReach)
      footprint(mark, world.spans, clawReach, u, a.deck)
    } else if (e.tumble) {
      const { velocity, elapsed, spin } = e.tumble
      const tilt = 1 - Math.exp(-9 * elapsed)
      m.rotation.set(
        -1.12 * tilt,
        Math.atan2(-velocity.x, -velocity.z) + spin * tilt * 0.52,
        spin * tilt * 0.83,
        'YXZ',
      )
    } else m.rotation.order = 'XYZ'
    if (e.sweep) m.lookAt(e.sweep.end)
    if (e.warden) {
      const crown = m.children[0]
      crown.rotation.z *= e.enraged ? -1.6 : 1
      crown.scale.setScalar(e.dazed > 0 ? 0.81 : e.sweep ? 1.19 : e.enraged ? 1.11 : 1)
      for (const wing of m.children) {
        if (!wing.isMesh) continue
        wing.userData.enemy = e
        wing.onBeforeRender = poseActor
        if (!wing.userData.fan) continue
        const { s, rank } = wing.userData.fan
        const beat = sin(e.age * (e.enraged ? 5 : 3) - rank * 0.93)
        const spread = e.dazed > 0 ? 0.16 : e.sweep ? 0.73 : 0.51
        wing.rotation.set(
          0,
          s * (e.dazed > 0 ? 1.28 : 0.34 + 0.26 * beat),
          s * (spread * rank + 0.1 * beat - (e.dazed > 0 ? 0.92 : 0)),
          'ZYX',
        )
      }
    }
    if (e.perch) {
      const target = e.lock || g.p
      m.lookAt(target)
      if ((e.perch.pass || e.perch.lanes) && e.ports) bowSight.draw(get, e)
      if (e.bank) {
        const { t, side, up } = e.bank
        drawWake(get, e.bank, g.p)
        m.rotateZ(side * (up ? -1 : 1) * 0.92 * sin(PI * t))
        m.rotateX(0.25 * sin(2 * PI * t))
      }
      if (e.lock)
        for (const aim of e.volley || [e.lock]) {
          const line = get(aim, sightLine)
          const end = g.sightEnd(e.m, aim, laserEnd)
          const d = e.m.distanceTo(end),
            r = (0.012 + 0.027 * e.tell) * (aim === e.lock ? 1 : 0.73)
          line.position.lerpVectors(e.m, end, 0.5 + Math.min(0.5, 0.4 / Math.max(0.01, d)))
          line.lookAt(end)
          line.scale.set(r, r, Math.max(0.01, d - 0.8))
        }
    }
    m.scale.setScalar(s)
    if (e.type === 0 && !e.reaver) drawSwipe(get, e, m)
    if (e.reaver && (e.cut || e.recover > 0)) {
      const a = e.cut || e.lastCut
      m.rotation.y = Math.atan2(a.dir.x, a.dir.z)
      const snap = e.cut ? closure(e.cut.left) : 1
      const recoil = e.cut?.left > 0 ? 0.36 * snap : e.recover
      m.rotation.x = -0.21 * e.tell * (1 - snap) + 0.32 * recoil
      m.rotation.z = -0.26 * e.tell * (1 - snap) + 0.57 * recoil
      if (e.cut) {
        const marker = get(e.cut, sickleArt)
        marker.position.set(e.m.x, e.deck?.h ?? 0, e.m.z)
        marker.rotation.set(-PI / 2, m.rotation.y, 0, 'YXZ')
        marker.scale.setScalar(reach)
        footprint(marker, world.spans, reach, e.tell)
      }
    }
    if (e.battery) windMortar(m, e, poseActor)
    if (e.storm) rippleBell(m, e)
    if (e.helix) {
      poseHelix(m, e, poseActor, g.p)
      drawThread(get, helix.pulse, e)
      if (e.spool) {
        const guide = get(e.spool, helix.guide)
        guide.position.copy(e.spool.preview)
        guide.userData.charge = e.tell
        guide.onBeforeRender = chargeBlade
        guide.quaternion.copy(m.quaternion)
        guide.rotateZ(e.tell * 1.57)
      }
    }
    if (e.shrike) poseShrike(m, e, poseActor, g.p)
    if (e.type === 4 && !e.perch && !e.keeper) {
      for (const lamp of m.children) {
        const s = lamp.userData.palm
        if (!s) continue
        const u = e.tell || 0,
          a = 0.87 * u - 0.58 * e.strike
        lamp.position.set(
          s * (0.408 + 0.74 * cos(a) - 0.048 * sin(a)),
          0.33 + 0.74 * sin(a) + 0.048 * cos(a),
          0.397 + 0.105 * cos(g.time * 3.4 + s) * s + 0.39 * e.strike,
        )
        lamp.scale.setScalar(1.02 + u * 0.53)
      }
    }
    if (!m.userData.tell) {
      m.userData.tell = glow(
        m,
        e.ray ? 0xff502c : e.nest ? 0xff490a : e.battery ? 0xffbe28 : e.shrike ? 0xff278d : e.perch ? 0xff3229 : colors[e.type],
        0,
        e.perch ? 0 : 0.23,
        e.perch ? 1.18 : 0.74,
        1.3,
        1,
      )
    }
    const tell = m.userData.tell
    if (e.frozen > 0 && !m.userData.frost) m.userData.frost = glow(m, 0x32ebff, 0, 0, 0.68, 3.54, 0.84)
    if (m.userData.frost) m.userData.frost.visible = e.frozen > 0
    tell.visible = e.type !== 3 && !e.fan && !e.reaver && !e.spit && e.tell > 0.035
    if (e.spit || m.userData.venomTips) {
      const tips = (m.userData.venomTips ??= [-1, 1].map((s) =>
        glow(m, 0xbcff17, s * 0.3, 1.24, 0.49, 1.1, 0.85),
      ))
      for (const [i, tip] of tips.entries()) {
        const gland = e.spit && e.glands[1 - i]
        tip.visible = !!gland && !gland.broken
        if (!tip.visible) continue
        tip.position.copy(gland.local)
        tip.scale.setScalar(0.28 + 0.99 * e.tell)
      }
      if (e.spit) m.rotation.y = e.spitYaw
    }
    if (e.reaver) {
      const lamps = (m.userData.hooks ??= [-1, 1].map((s) => {
        const lamp = glow(m, 0x4afaff, s, 0, 1, 0.6, 0.7)
        return { lamp, cool: lamp.material, hot: glowMaterial(0xff5322, 0.7) }
      }))
      const lift = e.cut ? e.tell : 0
      for (const [i, { lamp, cool, hot }] of lamps.entries()) {
        lamp.visible = lift > 0.02
        if (!lamp.visible) continue
        lamp.material = lift > 0.72 ? hot : cool
        // Follow joint 16 at the luminous edge, including the shoulder swing.
        const side = i ? 1 : -1,
          strike = hookPose(e),
          u = Math.min(1, Math.max(0, -strike) * 1.15),
          cut = Math.max(0, strike)
        const a = -0.39 * side * sin(e.stride) * e.gait - 0.88 * u - 0.58 * cut,
          b = -0.53 * u + 0.94 * cut
        const y = 0.49 - 0.74 * cos(a) - 1.2 * sin(a),
          z = -0.74 * sin(a) + 1.2 * cos(a)
        lamp.position.set(
          side * (0.64 + 0.81 * cos(b) - z * sin(b)),
          y + side * cut * 0.22 - 0.18 * u,
          -0.03 + 0.81 * sin(b) + z * cos(b) + 0.325 * strike,
        )
        lamp.scale.setScalar(0.42 + lift * 0.99)
      }
    }
    if (tell.visible) {
      if (e.type === 1 && !e.storm && !e.shrike && !e.helix) {
        tell.position.set(0, -0.13, 0.77 - 0.29 * e.tell)
        tell.scale.setScalar(0.24 + e.tell * 1.08)
      } else if(e.ray){
        tell.position.set(0,-.13,1.29)
        tell.scale.setScalar(.23+e.tell*.64)
      } else if (e.perch || e.nest) tell.scale.setScalar(0.23 + e.tell * 1.03)
      else tell.scale.setScalar(0.6 + e.tell * 2.7)
    }
    if (e.type === 3) drawRam(get, e, m, g.groundHeight)
    if (e.wind > 0 || (g.journey && e.charge > 0 && e.distance > 1)) {
      const road = get(e.rush, chargeArt)
      const length = e.distance ?? 18.85
      road.rotation.set(-PI / 2, Math.atan2(e.rush.x, e.rush.z), 0, 'YXZ')
      road.position.copy(e.m).addScaledVector(e.rush, length * 0.5)
      road.scale.set(2 * ramReach, length, 1)
      road.position.y = 0
      footprint(road, world.spans, 0, e.wind > 0 ? 1 - e.wind / ramWind : 1)
    }
    if (e.dazed > 0 && !m.userData.stars) m.userData.stars = glow(m, 0xffcb22, 0, 1.14, 0, 2.4, 0.93)
    if (m.userData.stars) m.userData.stars.visible = e.dazed > 0
    if (e.dazed > 0) {
      if (e.type !== 3) m.rotation.z += 0.28 * sin(e.age * 7)
      const stars = get((e.stars ??= {}), sparks)
      stars.position.copy(e.m)
      stars.position.y += e.size * 1.65 + 0.08 * sin(g.time * 7)
      stars.rotation.set(0.22, g.time * 5, 0.18)
      stars.scale.setScalar(e.size)
    }
    if (e.stun > 0) {
      m.rotation.z += 0.193 * Math.sin(16 * e.stun)
      m.position.y -= 0.19
    }
    if (e.flinch && g.time-e.flinch.tick < .27 && !e.dazed && !e.wind && !e.charge) {
      const {tick, force, yaw, side}=e.flinch
      const u=(g.time-tick)/.27
      const push=force*Math.sin(Math.PI*u**.56)*(1-u)**2
      const local=yaw-m.rotation.y
      m.rotateX(-.42*push*Math.cos(local))
      m.rotateZ(push*(.26*side+.32*Math.sin(local)))
      m.position.x-=.31*push*sin(yaw)
      m.position.z-=.31*push*cos(yaw)
    }
    let sh = get(e.m, shadow)
    const h =
      (e.perch && e.m.y > e.perch.h && Math.abs(e.m.z - e.perch.z) <= e.perch.d ? e.perch.h : e.deck?.h) ??
      elevation(world.terrain, e.m.x, e.m.z)
    sh.position.set(e.m.x, h + 0.057, e.m.z)
    const dx = elevation(world.terrain, e.m.x + 0.1, e.m.z) - elevation(world.terrain, e.m.x - 0.1, e.m.z)
    const dz = elevation(world.terrain, e.m.x, e.m.z + 0.1) - elevation(world.terrain, e.m.x, e.m.z - 0.1)
    sh.quaternion.setFromUnitVectors(V(0, 0, 1), e.deck ? V(0, 1, 0) : V(-dx, 0.2, -dz).normalize())
    sh.scale.setScalar(s * 1.17 * T.MathUtils.smoothstep(e.age, 0.07, 0.22))
  }
  const dive = g.journey?.slingRide
  if (dive?.dive) {
    const m = get(dive, kickArt)
    m.position.set(dive.target.x, 0, dive.target.z)
    m.scale.setScalar(impactRange)
    footprint(m, world.spans || [], impactRange, -1 - dive.left)
  }
  if (g.kickMark) {
    const a = g.kickMark,
      t = (g.time - a.time) / 0.46
    if (t >= 1) g.kickMark = null
    else {
      const m = get(a, a.radius && flooded(a.m.x, a.m.z) ? breakerArt : kickArt)
      m.position.set(a.m.x, a.height, a.m.z)
      m.scale.setScalar(a.radius ?? 3.55)
      footprint(m, world.spans || [], a.radius ?? 3.55, t)
    }
  }
  for (let a of g.rings) {
    if (a.kind === 'venom') {
      const m = get(a, venomArt)
      m.position.copy(a.m)
      m.position.y = a.height || 0
      footprint(m, world.spans || [], a.radius)
      m.scale.setScalar(a.radius * Math.min(1, (3.15 - a.age) * 4))
      continue
    }
    if (a.kind === 'vent') {
      const m = get(a, ventArt)
      m.position.set(a.m.x, a.height || 0, a.m.z)
      m.scale.setScalar(a.radius)
      footprint(m, world.spans || [], a.radius, a.age)
      continue
    }
    let m = get(a, pulseArt)
    m.position.copy(a.m)
    m.scale.setScalar(a.radius)
    m.visible = a.age >= 0 || sin(a.age * 26) > -0.45
    if (a.age >= 0) {
      let effect = get(a.m, waveArt)
      effect.position.copy(a.m)
      effect.scale.set(a.radius, 1, a.radius)
    }
  }
  drawBolts(g.shots, g.time, camera.position, g.enemies)
  mirrorHits.update(g.time)
  for (let b of g.shots) {
    if (b.still) continue
    if (b.intercept && !b.returned) bowSight.flight(get, b)
    if (b.fork && !b.returned) {
      const marker = get(b.fork, spitArt)
      marker.position.copy(b.fork.end)
      marker.position.y = b.fork.height
      marker.scale.setScalar(venomRadius)
      footprint(marker, world.spans, venomRadius, 1 - b.life / b.fork.time)
    }
    if (b.type === -1) {
      const m = get(b, rocketArt)
      m.position.copy(b.m)
      m.lookAt(b.m.clone().add(b.dir))
      m.rotateZ(g.time * 11)
      const d = b.m.distanceTo(g.p)
      m.scale.setScalar(Math.min(1, d * 0.066))
    }
  }
  for (let l of g.loot)
    if (l.wait <= 0 && (k !== 9 || l.pos.distanceToSquared(g.p) < 3600)) {
      let m = get(l, lootArt[l.slot || l.type])
      poseSupply(m, l, g)
    }
  const nearby = g.journey?.local || arenaBlocks
  for (const [e, a] of falling) {
    if (!settle(a, g.time, world.terrain, nearby) || a.pos.distanceToSquared(g.p) < 0.8) {
      falling.delete(e)
      continue
    }
    live.add(e)
    const body = actors.get(e)
    body.position.copy(a.pos)
    body.quaternion.setFromAxisAngle(a.axis, a.angle).multiply(a.rotation)
    if (!a.sealed && a.progress > 0.28 && a.progress > (a.next ?? 0)) {
      bits(a.pos, a.tint.getHex(), 4, 5)
      a.next = a.progress + 0.07
    }
  }
  for (let [o, m] of actors)
    if (!live.has(o)) {
      scene.remove(m)
      actors.delete(o)
    }
  world.gate.visible = g.clear
  world.keys?.forEach((m, j) => (m.visible = !g.seals[j].taken))
}
function render(dt, t) {
  const intro = mode === 'intro'
  let bearing
  if (intro) {
    camera.position.set(0, k === 9 ? 3.5 : 1.75, k === 9 ? 53 : 21)
    camera.rotation.set(
      k === 9 ? 0.29 : 0.087,
      k === 9 ? Math.atan(camera.aspect * 0.35) + 0.022 * sin(t * 0.17) : 0,
      0,
    )
    camera.fov = 64
    frostHero.position.x = 1.84 * camera.aspect
    frostHero.position.y = 2.41 + 0.14 * sin(t * 1.82)
    menuCast.children.slice(0, 1).forEach((m, j) => {
      m.position.y = m.userData.base + sin(t * 1.5 + j) * 0.044
      m.position.x = ([2.82][j] * camera.aspect) / 1.78
      heroShadow.position.x = m.position.x
    })
  } else {
    let moving = Math.min(1, Math.hypot(g.vel.x, g.vel.z) * 0.084) * (g.ground ? 1 : 0.18)
    const motion = +$('motion').value / 100
    const pose = viewKick.sample(g.time + controls.phase(), motion)
    camera.position.copy(g.p)
    camera.position.y += motion * moving * 0.042 * sin(g.time * 19) - pose.drop
    camera.rotation.set(input.pitch + pose.pitch, input.yaw, pose.roll, 'YXZ')
    camera.fov +=
      (+$('fov').value + (g.dashTime > 0 ? motion * 16 : 0) - camera.fov) * (1 - Math.exp(-dt * 12))
    if (weaponId !== g.weapon) {
      if (gun) gunScene.remove(gun)
      weaponId = g.weapon
      gun = weapons[weaponId]
      gunScene.add(gun)
      swap = 1
    }
    swap = Math.max(0, swap - dt * 5.7)
    const lift = motion * (moving * 0.025 * cos(g.time * 19) - weaponSwayY - landing * 0.31)
    // Let the muzzle kick, but soften upward sway when recoil already
    // has the barrel near the crosshair.
    const rise = lift - Math.max(0, lift) * Math.min(1, recoil)
    gun.position.set(
      0.232 + motion * (sin(g.time * 9.5) * 0.031 * moving - weaponSwayX * 0.68),
      -0.571 - (weaponId === 3 ? 0.018 : 0) + rise + sin(t * 2) * 0.005 - swap * 0.48 + recoil * 0.052,
      -1.21 + recoil * 0.105,
    )
    gun.rotation.set(0.025 + recoil * 0.074, 0.144, -0.052 - input.x * 0.034 || 0)
    receivers[weaponId](g, motion)
    if (weaponId === 1) cycleShotgun(g, motion)
    if (weaponId === 0) driveSpark(g, motion)
    if (weaponId === 2) driveRipper(g, motion)
    if (weaponId === 3) openIris(g, motion)
    muzzle.update(dt, gun, weaponId)
    blast.update(dt)
    sync()
    bearing = display(
      g,
      k,
      prior,
      clock,
      input.yaw,
      recoil,
      hit,
      hurt,
      g.time < expiry ? notice : '',
      camera,
      input.pitch,
    )
  }
  camera.updateProjectionMatrix()
  skybox.position.copy(camera.position)
  for (let j = 1; j < pts.length; j += 3)
    motes.attributes.position.array[j] = (pts[j] + (k >= 6 ? 20 - ((t * 1.72) % 20) : t * 0.94)) % 20
  motes.attributes.position.needsUpdate = true
  stepParticles(dt)
  embers.position.set(k === 9 ? camera.position.x : 0, 0, k === 9 ? camera.position.z : 0)
  updateLight(t, k === 9 ? 0 : k, recoil, intro, camera.position, g.shots, g.flux, g.time)
  if (!intro)
    lightBreaches(g.enemies, camera.position, stone.uniforms.impacts.value, stone.uniforms.impactTint.value)
  stone.uniforms.surge.value = Math.min(1, g.overdrive * 1.5)
  if (k === 9) {
    const x = camera.position.x,
      z = camera.position.z
    const a = skybox.material.uniforms.atmosphere.value
    const blend = (v, r, b, c) => {
      a.x += (r - a.x) * v
      a.y += (b - a.y) * v
      a.z += (c - a.z) * v
    }
    blend(T.MathUtils.smoothstep(z, 69, 118), 0.075, 0.195, 0.41)
    blend(T.MathUtils.smoothstep(-x, 62, 126), 0.067, 0.43, 0.49)
    blend(T.MathUtils.smoothstep(x, 62, 126), 0.89, 0.204, 0.124)
    blend(T.MathUtils.smoothstep(-z, 92, 139), 0.48, 0.26, 0.65)
    blend(T.MathUtils.smoothstep(-x, 258, 292) * T.MathUtils.smoothstep(-z, 83, 121), 0.035, 0.52, 0.57)
  }
  drift(t, k === 9 ? 0 : k)
  world.animate?.(t, g, camera)
  world.floor.material.uniforms.walkTime.value = g.time
  plumes.update(world.floor.material.uniforms.contacts.value, g.time)
  world.floor.material.uniforms.activeContacts.value = plumes.visible
  showGuide(world, g, null)
  reflect(renderer, scene, camera, world.floor, $('reflection').value === 'low')
  showGuide(world, g, bearing, +$('motion').value / 100)
  compose(renderer, () => {
    renderer.clear()
    renderer.render(scene, camera)
    if (!intro) {
      renderer.clearDepth()
      renderer.render(gunScene, view)
    }
  })
}
function simulateTick(dt, state) {
  g.step(dt, state)
  const pace = Math.min(1, Math.hypot(g.vel.x, g.vel.z) * 0.084)
  viewKick.strafe(state.x * pace * (g.ground ? 1 : 0.18), dt)
  sampleRun(g, state)
  input.x = state.x
  input.z = state.z
  input.jump = state.jump
  input.dash = state.dash
  input.shoot = state.shoot
}
let last = performance.now(),
  frameCount = 0,
  avg = 0
function frame(now) {
  requestAnimationFrame(frame)
  let dt = Math.min(0.1, (now - last) / 1000)
  last = now
  if (mapOpen || (mode !== 'play' && mode !== 'intro')) return
  if (mode === 'play') {
    controls.advance(performance.now(), simulateTick)
    recoil *= Math.exp(-dt * 12)
    weaponSwayX *= Math.exp(-dt * 9)
    weaponSwayY *= Math.exp(-dt * 9)
    landing *= Math.exp(-dt * 16)
    hurt = Math.max(0, hurt - dt * 1.68)
    hit -= dt
    score(k, g, input.yaw)
    if (g.hp <= 0) {
      menu('dead')
      return
    }
    if (g.done) {
      completeArena()
      if (mode === 'win') return
    }
  }
  render(dt, now / 1000)
  if (mode === 'play') look.frame(now, input, camera)
  avg += dt
  if (++frameCount === 90) {
    let old = scale
    if (avg > 1.91) scale = Math.max(0.62, scale - 0.14)
    if (avg < 1.38) scale = Math.min(1, scale + 0.08)
    if (scale !== old) resize()
    frameCount = avg = 0
  }
}
requestAnimationFrame(frame)
