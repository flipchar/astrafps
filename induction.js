import * as T from 'three'
import { forge } from './forge.js'
import { alloy } from './finish.js'
import { PI, cos, sin, glow } from './art.js'
import { delay } from './sim.js'
const brass = 0xc58046,
  steel = 0x6e8aa1,
  iron = 0x202233,
  dark = 0x0b121e,
  strip = '#29ecff'
function meter(gun) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const ctx = c.getContext('2d')
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.generateMipmaps = false
  tex.minFilter = T.LinearFilter
  const bezel = forge(alloy)
  bezel.finish(0.83)
  bezel.bevel(iron, [0, 0, -0.035], 0.221, 0.133, 0.066, 0.018)
  bezel.bevel(steel, [0, 0, -0.006], 0.209, 0.117, 0.027, 0.009)
  bezel.bevel(dark, [0, 0, 0.006], 0.192, 0.101, 0.017, 0.007)
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      bezel.rod(brass, [s * 0.099, q * 0.044, 0.006], [s * 0.099, q * 0.044, 0.015], 0.0045, 0.0045, 6)
  const pod = bezel.mesh()
  const face = new T.Mesh(new T.PlaneGeometry(0.179, 0.0895), new T.MeshBasicMaterial({ map: tex }))
  face.position.z = 0.015
  pod.add(face)
  pod.position.set(-0.24, 0.249, 0.16)
  pod.rotation.set(-0.39, -0.74, 0.07, 'YXZ')
  gun.add(pod)
  let last = -1
  return (n, boost) => {
    const key = n + 1000 * boost
    if (last === key) return
    last = key
    ctx.fillStyle = '#061320'
    ctx.fillRect(0, 0, 256, 128)
    ctx.fillStyle = n <= 20 ? '#ff6337' : boost ? '#ffcb42' : '#6ffaff'
    ctx.font = 'bold 99px Consolas, monospace'
    ctx.fillText(String(n).padStart(3, '0'), 66, 91)
    ctx.beginPath()
    ctx.moveTo(33, 17)
    ctx.lineTo(9, 62)
    ctx.lineTo(30, 62)
    ctx.lineTo(23, 93)
    ctx.lineTo(60, 42)
    ctx.lineTo(38, 42)
    ctx.lineTo(52, 17)
    ctx.fill()
    for (let j = 0; j < 20; j++) {
      ctx.globalAlpha = j * 12 < n ? 1 : 0.18
      ctx.fillRect(9 + 12 * j, 105, 9, 13)
    }
    ctx.globalAlpha = 1
    tex.needsUpdate = true
  }
}
export function induction(gun) {
  const read = meter(gun),
    base = forge(alloy)
  const banks = []
  base.finish(0.87)
  base.bevel(iron, [-0.193, 0.165, 0.108], 0.14, 0.161, 0.13, 0.025, 0, -0.74, 0.19)
  base.rod(steel, [-0.25, 0.182, 0.123], [-0.274, 0.182, 0.12], 0.04, 0.04, 16)
  base.rod(brass, [-0.274, 0.182, 0.12], [-0.28, 0.182, 0.12], 0.026, 0.026, 8)
  for (let i = 0; i < 2; i++) {
    const y = 0.023 * i
    base.arc(
      i ? brass : dark,
      [
        [-0.227, 0.137, 0.073],
        [-0.304, 0.086 + y, 0.02],
        [-0.313, 0.049 + y, -0.135],
        [-0.237, 0.082 + y, -0.249],
      ],
      [0.018, 0.016, 0.016, 0.023],
      16,
      8,
    )
  }
  for (const s of [-1, 1]) {
    const rail = forge(alloy)
    rail.finish(0.8)
    const x = s * 0.214
    base.rod(iron, [x, 0.063, -1.54], [x, 0.063, -0.179], 0.079, 0.09, 16)
    base.rod(strip, [x, 0.145, -1.48], [x, 0.145, -0.223], 0.024, 0.024, 12)
    for (const z of [-1.47, -1.41, -0.313, -0.264]) {
      base.hoop(steel, [x, 0.062, z], 0.086, 0.014)
      base.hoop(brass, [x, 0.062, z + 0.02], 0.086, 0.007)
    }
    for (let j = 0; j < 9; j++) {
      const z = -0.43 - j * 0.108
      const pt = (a, d, r = 0.097) => [x + r * s * cos(a), 0.068 + r * sin(a), z + d]
      rail.hoop(j % 3 ? steel : iron, [x, 0.068, z], 0.094, 0.023, 0.24, 0, 0, 24)
      for (const d of [-0.023, 0.024]) rail.hoop(brass, [x, 0.068, z + d], 0.095, 0.007, 0.24, 0, 0, 24)
      rail.arc(
        steel,
        [pt(-0.1, 0), pt(0.48, -0.012, 0.133), pt(1.3, -0.049, 0.135), pt(2, -0.067)],
        [0.034, 0.03, 0.021, 0.01],
        9,
        7,
      )
      rail.arc(
        strip,
        [pt(0.03, 0, 0.126), pt(0.51, -0.015, 0.161), pt(1.3, -0.049, 0.155)],
        [0.004, 0.012, 0.007],
        7,
        5,
      )
      rail.rod(brass, pt(0, 0.01), pt(0, 0.01, 0.146), 0.022, 0.018, 8)
      rail.rod(dark, pt(0, 0.01, 0.146), pt(0, 0.01, 0.15), 0.009, 0.009, 6)
    }
    const bank = rail.mesh()
    gun.add(bank)
    banks.push(bank)
  }
  gun.add(base.mesh())
  const winding = forge(alloy)
  winding.finish(0.75)
  for (let i = 0; i < 4; i++) {
    const pt = (j) => [
      0.177 * cos((i * PI) / 2 + j * 0.25),
      0.177 * sin((i * PI) / 2 + j * 0.25),
      -0.32 - j * 0.038,
    ]
    const path = Array.from({ length: 13 }, (_, j) => pt(j))
    winding.arc(i % 2 ? strip : brass, path, [0.008, 0.015, 0.008], 24, 6)
  }
  const helix = winding.mesh()
  gun.add(helix)
  const pulse = glow(gun, 0x24dbff, 0, 0.22, -0.63, 0.65, 0.82)
  return (g, motion) => {
    const age = g.time - g.voltShot
    const cycle = Math.min(1, (age * (g.overdrive ? 1.6 : 1)) / delay[2])
    const drive = Math.exp(-age * 6)
    const kick = sin(cycle * PI) * 0.063 * motion
    const side = g.burstIndex % 2
    banks[side].position.z = kick
    banks[1 - side].position.z = -kick * 0.35
    const split = g.flux
      ? Math.min(1, (g.time - g.flux.start) * 10) * Math.max(0, 1 - (g.time - g.flux.start) * 1.95) * motion
      : 0
    banks[0].position.x = -split * 0.053
    banks[1].position.x = split * 0.053
    helix.rotation.z = (g.burstIndex + cycle) * PI * 0.29 * motion
    pulse.visible = age < 0.13
    pulse.position.set(side ? 0.214 : -0.214, 0.196, -1.42 + cycle * 1.04)
    pulse.scale.setScalar(0.54 * drive)
    read(g.ammo[2], Number(g.overdrive > 0))
  }
}
