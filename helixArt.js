import { bladeLight } from './bladeLight.js'
import { Vector3, SphereGeometry } from 'three'
import { pinion } from './pinion.js'
import { forge } from './forge.js'
import { skin, stone } from './finish.js'
import { PI, glow, sin, cos } from './art.js'
import { aperture, rim, rotorPose } from './helix.js'
const teal = 0x106561,
  night = 0x13182c,
  ivory = 0xffe6af,
  bronze = 0xd58922,
  fire = '#ff3618',
  ice = '#56fff3'
function radial(a) {
  return (r, b = 0, z = 0) => [r * cos(a + b), r * sin(a + b), z]
}
export function helixArt() {
  const f = forge(skin)
  f.finish(0.56)
  f.oval(night, [0, 0, -0.17], 0.95, 0.96, 1.3)
  f.oval(teal, [0, 0, 0.33], 0.8, 0.77, 0.71)
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [s * x, y, z]
    for (let j = 0; j < 4; j++) {
      const y = 0.32 - 0.23 * j
      f.arc(
        j % 2 ? teal : bronze,
        [p(0.46, y, -0.83), p(0.87, y, -0.33), p(0.79, y, 0.54), p(0.43, y - 0.27, 0.83)],
        [0.18, 0.24, 0.14, 0.026],
      )
    }
    f.arc(
      ivory,
      [p(0.43, -0.4, 0.28), p(0.57, -0.77, 0.67), p(0.37, -1.03, 1), p(0.14, -0.58, 1.31)],
      [0.22, 0.19, 0.1, 0.002],
    )
    f.arc(
      bronze,
      [p(0.15, 0.43, 0.72), p(0.61, 0.5, 0.5), p(0.74, 0.97, -0.12), p(0.43, 1.46, -0.86)],
      [0.07, 0.27, 0.15, 0.003],
    )
    f.arc(ice, [p(0.34, 0.58, 0.67), p(0.64, 0.69, 0.32), p(0.68, 1.13, -0.34)], [0.059, 0.063, 0.01])
  }
  f.hoop(night, [0, 0, 0.89], 0.651, 0.144)
  f.hoop(bronze, [0, 0, 1.04], 0.601, 0.077)
  f.hoop(ice, [0, 0, 1.055], 0.544, 0.021)
  f.finish(4)
  const lens = new SphereGeometry(1, 36, 26)
  f.add(lens, 0x211432, [0, 0, 0.996], [0.542, 0.542, 0.361])
  lens.dispose()
  f.finish(0.78)
  for (let i = 0; i < 12; i++) {
    const p = radial((i * PI) / 6)
    f.arc(
      i % 2 ? teal : bronze,
      [p(0.84, 0.24, 0.63), p(0.728, 0.12, 0.89), p(0.66, 0, 1.086), p(0.539, -0.06, 1.128)],
      [0.104, 0.126, 0.069, 0.004],
      9,
      6,
    )
    f.closeup(() => f.oval(0xffcf88, p(0.73, 0.09, 0.989), 0.041))
  }
  for (let i = 0; i < 5; i++) {
    const z = -0.82 - i * 0.34,
      r = 0.63 - i * 0.103
    f.oval(i % 2 ? bronze : teal, [0, 0, z], r, r, 0.46)
    f.hoop(ice, [0, 0, z - 0.12], r, 0.038)
  }
  const body = f.mesh()
  glow(body, 0xff3611, 0, 0, 1.38, 1.58, 0.23)
  const fan = forge(skin)
  fan.finish(0.69)
  fan.hoop(bronze, [0, 0, 0], 1.07, 0.105)
  for (let i = 0; i < 6; i++) {
    const p = radial((PI * i) / 3)
    fan.rod(teal, p(0.61), p(1.34), 0.28, 0.19)
    fan.pose(34 + i)
    fan.oval(ice, p(1.16, 0, 0.18), 0.119)
    pinion(fan, (PI * i) / 3)
    for (let j = 1; j < 3; j++) {
      const r = 2.84 - j * 0.44
      fan.arc(
        [ivory, teal, bronze][j],
        [
          p(1.24),
          p(1.53, 0.1 + j * 0.12, 0.15),
          p(r * 0.84, 0.32 + j * 0.18, 0.04),
          p(r, 0.71 + j * 0.14, -0.46),
        ],
        [0.16, 0.22, 0.151, 0.002],
        16,
        6,
      )
    }
    fan.pose(0)
  }
  const rotor = fan.mesh()
  rotor.userData.blade = true
  body.add(rotor)
  const wheel = forge(stone)
  wheel.hoop(ice, [0, 0, 0], aperture, 0.053)
  wheel.hoop(fire, [0, 0, 0], 1.68, 0.112)
  for (let i = 0; i < 12; i++) {
    const p = radial((PI * i) / 6)
    wheel.arc(bronze, [p(1.4), p(1.78, 0.09), p(2.36, 0.19), p(rim, 0.52)], [0.1, 0.29, 0.2, 0.004], 12, 6)
    wheel.arc(
      fire,
      [p(1.46, -0.11), p(1.96, -0.02), p(2.47, 0.142), p(rim, 0.52)],
      [0.076, 0.105, 0.057, 0.003],
      12,
      6,
    )
    wheel.rod(ice, p(1.32), p(1.54), 0.05, 0.01)
  }
  const disc = wheel.mesh()
  disc.add(bladeLight(0))
  for (let i = 0; i < 6; i++) glow(disc, 0xff4400, ...radial((PI * i) / 3)(2.1, 0, 0.24), 2, 0.68)
  const tide = forge(stone)
  for (const r of [1.12, 1.48]) tide.hoop(ice, [0, 0, 0], r, 0.069)
  for (let i = 0; i < 12; i++) {
    const p = radial((i * PI) / 6)
    tide.arc(
      ice,
      [p(1.13), p(1.61, -0.12), p(2, -0.26, 0.19), p(2.42, -0.57, 0.44)],
      [0.034, 0.176, 0.088, 0.001],
    )
    tide.rod(ivory, p(1.53), p(1.94, 0.04, 0.16), 0.071, 0.003)
  }
  const preview = bladeLight(1)
  return { body, disc, returned: tide.mesh(), guide: preview, pulse: bladeLight(2) }
}
export function chargeBlade() {
  this.material.uniforms.charge.value = this.userData.charge
  this.material.uniformsNeedUpdate = true
}
export function drawThread(get, model, e) {
  const thread = e.thread
  if (!thread) return
  const age = e.age - thread.start
  for (let i = 0; i < 3; i++) {
    const t = (age - 0.069 * i) / 0.39
    if (t < 0 || t >= 1) continue
    const m = get(thread.rings[i], model)
    m.position.lerpVectors(thread.origin, e.m, t)
    m.lookAt(thread.origin)
    m.rotateZ(3 * t + i * 0.25)
    m.scale.setScalar((1 - 0.09 * i) * (0.85 + 0.55 * t) * (1 - Math.max(0, (t - 0.84) / 0.16)))
  }
}
const target = new Vector3()
export function poseHelix(m, e, pose, p) {
  if (e.spool) m.lookAt(target.copy(e.m).add(e.spool.dir))
  else if (e.releaseAim && e.strike > 0) {
    target
      .subVectors(p, e.m)
      .normalize()
      .lerp(e.releaseAim, e.strike ** 2)
      .add(e.m)
    m.lookAt(target)
  } else m.lookAt(p)
  if (e.dazed > 0) m.rotateX(0.9)
  const rotor = m.children.find((c) => c.userData.blade)
  rotor.userData.enemy = e
  rotor.onBeforeRender = pose
  const { angle, depth, scale } = rotorPose(e)
  rotor.rotation.z = angle
  rotor.position.z = depth
  rotor.scale.setScalar(scale)
}
export function spinBlade(m, a) {
  m.position.copy(a.m)
  m.lookAt(target.copy(a.m).add(a.dir))
  m.rotateZ(a.age * 6)
}
