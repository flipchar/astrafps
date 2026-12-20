import { forge } from './forge.js'
import { alloy } from './finish.js'
import { MathUtils, Vector3, Quaternion } from 'three'
import { delay } from './sim.js'

function cartridge(spent) {
  const f = forge(alloy)
  const band = (color, z, r, h) => {
    f.rod(color, [0, 0, z], [0, 0, z + h], r, r, 20)
  }
  f.finish(0.36)
  band(spent ? 0x9d1c12 : 0xde311c, -0.217, 0.071, 0.175)
  for (let i = 0; i < 6; i++) band(0x651724, -0.121 + i * 0.012, 0.072, 0.003)
  f.finish(0.87)
  band(0xd38c37, -0.055, 0.075, 0.05)
  band(0xffc460, -0.009, 0.081, 0.009)
  band(0x4d3021, 0.001, 0.036, 0.003)
  band(0xd8b16b, 0.004, 0.029, 0.003)
  if (spent) band(0x23151a, 0.008, 0.012, 0.003)
  else band(0xefa435, -0.223, 0.071, 0.01)
  f.hoop(0x855228, [0, 0, 0.001], 0.061, 0.003, 0, 0, 0, 20)
  // Stamped head and primer cup stay legible during extraction.
  f.hoop(0xffcb74, [0, 0, 0.003], 0.032, 0.002, 0, 0, 0, 20)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    f.box(
      0x713612,
      [0.049 * Math.cos(a), 0.049 * Math.sin(a), 0.001],
      i % 4 ? 0.009 : 0.016,
      0.004,
      0.002,
      0,
      0,
      a,
    )
  }
  return f.mesh()
}
export function breakAction(gun) {
  const hinge = gun.userData.hinge
  const carrier = forge(alloy)
  carrier.finish(0.79)
  carrier.bevel(0x362a33, [0.14, 0, 0.048], 0.62, 0.123, 0.065, 0.016)
  carrier.bevel(0xbb7333, [0.14, 0.064, 0.048], 0.56, 0.014, 0.028, 0.005)
  for (const x of [-0.127, 0.127]) {
    carrier.rod(0x6a5654, [x, 0, 0.011], [x, 0, 0.084], 0.079, 0.066, 14)
    carrier.hoop(0xdeb05f, [x, 0, 0.08], 0.064, 0.009)
    carrier.rod('#ff9722', [x, 0, 0.082], [x, 0, 0.087], 0.032, 0.032, 12)
  }
  const loader = carrier.mesh()
  hinge.add(loader)
  const ports = forge(alloy)
  for (const s of [-1, 1]) {
    const x = s * 0.127
    ports.hoop('#ff5a14', [x, 0.172, 0.07], 0.09, 0.004, 0, 0, 0, 36)
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      ports.box(
        '#ffce52',
        [x + 0.099 * Math.cos(a), 0.172 + 0.099 * Math.sin(a), 0.072],
        0.009,
        0.014,
        0.004,
        0,
        0,
        a,
      )
    }
  }
  const hot = ports.mesh()
  hinge.add(hot)
  const link = forge(alloy)
  link.finish(0.86)
  link.rod(0x302739, [0, 0, 0], [0, 0, 0.61], 0.057, 0.05, 12)
  link.rod(0xbc6435, [0, 0, 0.52], [0, 0, 0.62], 0.055, 0.055, 12)
  link.rod(0xc9a879, [0, 0, 0.62], [0, 0, 1], 0.035, 0.035, 12)
  for (let i = 0; i < 5; i++) link.hoop(0x772716, [0, 0, 0.1 + i * 0.086], 0.053, 0.009, 0, 0, 0, 16)
  const piston = link.mesh()
  gun.add(piston)
  piston.position.set(0.235, 0.024, -0.098)
  const end = new Vector3()
  const mount = forge(alloy)
  mount.oval(0x68201a, piston.position.toArray(), 0.085)
  mount.rod(0xca844b, [0.23, 0.024, -0.098], [0.331, 0.024, -0.098], 0.056, 0.054, 12)
  gun.add(mount.mesh())
  const brass = cartridge(true),
    red = cartridge(false)
  const pairs = [-1, 1].map((s) => {
    const used = brass.clone(),
      fresh = red.clone()
    hinge.add(fresh)
    gun.add(used)
    return { s, used, fresh, origin: new Vector3(), rotation: new Quaternion() }
  })
  const inv = new Quaternion()
  let previous = 1
  return (g, motion) => {
    const duration = g.cycleDuration || delay[1]
    const u = g.cycling ? Math.max(0, 1 - g.cool / duration) : 1
    const smooth = (a, b) => MathUtils.smoothstep(u, a, b)
    const open = smooth(0.14, 0.37) - smooth(0.69, 0.86)
    hot.visible = duration < delay[1] && open > 0.28
    const tilt = smooth(0.09, 0.35) - smooth(0.68, 0.92)
    const snap = Math.sin(Math.PI * smooth(0.855, 0.99))
    hinge.rotation.x = -open * 0.94
    hinge.position.z = -0.29 - 0.14 * open
    hinge.position.y = -0.139 + 0.165 * open
    gun.rotation.x += 0.32 * tilt + 0.031 * snap
    gun.rotation.z += 0.28 * tilt * motion
    gun.rotation.y += 0.13 * tilt * motion
    gun.position.x += 0.043 * tilt * motion
    gun.position.y -= 0.107 * tilt + 0.018 * snap
    gun.position.z -= 0.115 * tilt
    inv.copy(gun.quaternion).invert()
    piston.visible = loader.visible = u > 0.46 && u < 0.82
    const feed = 1 - smooth(0.56, 0.662)
    const reach = 1 - smooth(0.46, 0.584) + smooth(0.69, 0.82)
    loader.position.set(reach * 1.25, 0.172 - reach * 0.45, 0.068 + 0.317 * feed + 0.29 * smooth(0.67, 0.74))
    loader.rotation.set(0, reach * 0.21, 0)
    if (piston.visible) {
      end
        .set(0.435, 0, 0.048)
        .applyQuaternion(loader.quaternion)
        .add(loader.position)
        .applyQuaternion(hinge.quaternion)
        .add(hinge.position)
      piston.scale.z = end.distanceTo(piston.position)
      piston.quaternion.setFromUnitVectors(axis, end.sub(piston.position).normalize())
    }
    for (const { s, used, fresh, origin, rotation } of pairs) {
      used.visible = u >= 0.16 && u < 0.96
      if (used.visible) {
        // The faster extractor still throws the brass clear of the closing action.
        const t = Math.max(0, u - 0.34) * Math.max(delay[1], duration)
        if (!t || previous < 0.34 || previous > u) {
          origin
            .set(s * 0.127, 0.172, 0.068 + 0.081 * smooth(0.23, 0.34))
            .applyQuaternion(hinge.quaternion)
            .add(hinge.position)
            .applyQuaternion(gun.quaternion)
            .add(gun.position)
          rotation.copy(gun.quaternion).multiply(hinge.quaternion)
        }
        used.position.copy(origin)
        used.position.x += t * (3.69 + s * 1.21)
        used.position.y += t * (2.77 - s * 0.27 - 6.35 * t)
        used.position.z += t * 1.1
        used.position.sub(gun.position).applyQuaternion(inv)
        used.quaternion.copy(inv).multiply(rotation)
        used.rotateX(t * 13 * s)
        used.rotateY(t * (s * 8 - 5))
        used.rotateZ(t * 6)
      }
      fresh.visible = u >= 0.46 && u < 0.86
      if (fresh.visible) {
        fresh.position.set(s * 0.127, 0, 0)
        if (u < 0.67) {
          fresh.position.applyQuaternion(loader.quaternion).add(loader.position)
          fresh.quaternion.copy(loader.quaternion)
        } else {
          fresh.position.set(s * 0.127, 0.172, 0.068)
          fresh.rotation.set(0, 0, 0)
        }
      }
    }
    previous = u
  }
}
const axis = new Vector3(0, 0, 1)
