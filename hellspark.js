import { forge } from './forge.js'
import { alloy } from './finish.js'
import { PI, cos, sin, glow } from './art.js'

export function capacitor(gun) {
  const base = forge(alloy),
    brass = 0xda8d44,
    iron = 0x202233,
    steel = 0x92a1ad,
    dark = 0x0d111c
  base.finish(0.82)
  const disk = (c, r, z, h) => base.rod(c, [0, 0, z], [0, 0, z + h], r, r, 40)
  disk(iron, 0.128, -0.09, 0.08)
  disk(brass, 0.124, -0.01, 0.012)
  disk(dark, 0.113, 0.002, 0.006)
  base.hoop(steel, [0, 0, 0.005], 0.111, 0.005)
  for (let i = 0; i < 30; i++) {
    const a = (i * PI) / 15
    base.rod(
      i % 6 ? steel : brass,
      [0.098 * cos(a), 0.098 * sin(a), 0.009],
      [0.106 * cos(a), 0.106 * sin(a), 0.009],
      0.002,
    )
  }
  for (let s of [-1, 1]) {
    base.arc(
      brass,
      [
        [s * 0.064, -0.075, -0.04],
        [s * 0.085, -0.161, -0.12],
        [s * 0.065, -0.21, -0.26],
        [0.092, -0.197, -0.32],
      ],
      [0.018, 0.014, 0.017, 0.024],
      16,
      8,
    )
  }
  const pod = base.mesh()
  pod.scale.setScalar(0.76)
  gun.add(pod)
  pod.position.set(-0.262, 0.211, 0.16)
  pod.rotation.set(-0.39, -0.74, 0.07, 'YXZ')
  const bulbs = []
  for (let i = 0; i < 5; i++) {
    const a = PI * 0.5 - (i * 2 * PI) / 5
    const frame = forge(alloy)
    frame.finish(0.8)
    frame.rod(iron, [0, 0, 0.009], [0, 0, 0.02], 0.041, 0.033, 10)
    frame.hoop(brass, [0, 0, 0.021], 0.033, 0.004)
    frame.rod(0x401510, [0, 0, 0.018], [0, 0, 0.026], 0.029, 0.026, 16)
    const socket = frame.mesh()
    pod.add(socket)
    socket.position.set(0.058 * cos(a), 0.058 * sin(a), 0)
    const lens = forge(alloy)
    lens.rod('#ff700d', [0, 0, 0.026], [0, 0, 0.034], 0.026, 0.018, 16)
    lens.rod('#fff290', [0, 0, 0.034], [0, 0, 0.036], 0.018, 0.015, 16)
    const lamp = lens.mesh()
    socket.add(lamp)
    bulbs.push(lamp)
  }
  const axle = forge(alloy)
  for (let i = 0; i < 5; i++) {
    const a = PI * 0.7 + (i * 2 * PI) / 5
    const pt = (r, h) => [r * cos(a), r * sin(a), h]
    axle.rod(brass, pt(0.024, 0.023), pt(0.084, 0.017), 0.006, 0.002)
    axle.rod(steel, pt(0.088, 0.011), pt(0.088, 0.018), 0.007, 0.006, 6)
  }
  axle.rod(steel, [0, 0, 0.008], [0, 0, 0.037], 0.027, 0.023, 10)
  axle.rod(brass, [0, 0, 0.037], [0, 0, 0.043], 0.022, 0.017, 5)
  axle.rod(dark, [0, 0, 0.043], [0, 0, 0.046], 0.013, 0.013, 5)
  axle.rod('#ff9722', [0, 0, 0.046], [0, 0, 0.047], 0.006, 0.006, 5)
  const rotor = axle.mesh()
  pod.add(rotor)
  const heat = glow(pod, 0xff8826, 0, 0, 0.05, 0.33, 0.42)
  return (g, motion) => {
    const t = g.time - g.lanceShot
    for (let i = 0; i < 5; i++) bulbs[i].visible = i < g.sparkCharge
    rotor.rotation.z = g.sparkCharge * PI * 0.4 + motion * 6.28 * Math.exp(-t * 9)
    pod.position.z = 0.16 - motion * 0.082 * sin(PI * Math.min(1, t / 0.42))
    heat.visible = g.sparkCharge === 5 || t < 0.3
    heat.scale.setScalar(0.32 + motion * 0.047 * sin(g.time * 11) + 0.21 * Math.exp(-t * 9))
  }
}
