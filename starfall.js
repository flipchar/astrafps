import { forge } from './forge.js'
import { alloy, stone } from './finish.js'
import { PI, cos, sin, glow } from './art.js'
import { delay } from './sim.js'
const bronze = 0xb8723c,
  gold = 0xffd69a,
  dark = 0x291930,
  violet = '#bd30ff',
  core = '#ffbcff'
export function comet() {
  const f = forge(stone)
  f.finish(0.8)
  f.rod(gold, [0, 0, 0.3], [0, 0, 0.76], 0.23, 0, 12)
  f.rod(dark, [0, 0, -0.52], [0, 0, 0.31], 0.19, 0.25, 12)
  for (const z of [-0.5, -0.4, 0.15, 0.28]) f.hoop(z < 0 ? violet : gold, [0, 0, z], 0.234, 0.033)
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4,
      pt = (r, z, b = 0) => [r * cos(a + b), r * sin(a + b), z]
    f.arc(bronze, [pt(0.2, 0.3), pt(0.43, -0.19), pt(0.51, -0.75)], [0.05, 0.094, 0.01], 7, 5)
    f.arc(core, [pt(0.24, 0.25), pt(0.51, -0.15), pt(0.53, -0.75)], [0.025, 0.04, 0.008], 7, 5)
    f.arc(
      violet,
      [pt(0.21, -0.51), pt(0.4, -1.15, 0.42), pt(0.17, -2.36, 1.26), pt(0.24, -4.1, 2.4)],
      [0.08, 0.063, 0.029, 0.001],
      18,
      5,
    )
  }
  f.rod(core, [0, 0, -0.52], [0, 0, -2.9], 0.174, 0, 10)
  const m = f.mesh()
  glow(m, 0xda36ff, 0, 0, -0.68, 3.8, 0.91)
  glow(m, 0x775aff, 0, 0, -1.7, 2.2, 0.73)
  return m
}
export function starIris(gun) {
  const ribs = []
  for (const s of [-1, 1]) {
    const f = forge(alloy)
    f.finish(0.87)
    const p = (u, v, z) => [u * s, v, z]
    const pts = [p(0.03, 0.02, 0.08), p(0.075, 0.078, -0.16), p(0.074, 0.118, -0.58), p(0.035, 0.154, -0.94)]
    f.arc(dark, pts, [0.046, 0.072, 0.054, 0.006], 18, 9)
    f.arc(
      bronze,
      pts.map(([x, y, z]) => [x, y + 0.035, z]),
      [0.024, 0.053, 0.035, 0.005],
      18,
      8,
    )
    f.arc(
      core,
      pts.map(([x, y, z]) => [x - 0.021 * s, y + 0.064, z]),
      [0.01, 0.018, 0.012, 0.002],
      18,
      6,
    )
    for (let i = 0; i < 6; i++) {
      const z = -0.155 - 0.104 * i,
        y = 0.09 + i * 0.01
      f.rod(gold, p(0.08, y, z), p(0.14, y, z), 0.034, 0.022, 10)
      f.rod(violet, p(0.14, y, z), p(0.15, y, z), 0.016, 0.016, 8)
    }
    f.rod(bronze, p(-0.04, 0, 0), p(0.09, 0, 0), 0.077, 0.071, 20)
    f.rod(dark, p(0.09, 0, 0), p(0.102, 0, 0), 0.052, 0.052, 16)
    f.rod(core, p(0.102, 0, 0), p(0.11, 0, 0), 0.024, 0.024, 12)
    const rib = f.mesh()
    rib.position.set(0.194 * s, 0.103, -0.469)
    gun.add(rib)
    ribs.push(rib)
  }
  return (g, motion) => {
    const u = Math.min(1, ((g.time - g.starShot) * (g.overdrive ? 1.6 : 1)) / delay[3])
    const gate = Math.min(1, u * 7) * Math.min(1, (1 - u) * 2.5)
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      ribs[i].rotation.set(0.23 * gate * motion, -s * 0.104 * gate * motion, s * 0.18 * gate * motion)
      ribs[i].position.z = -0.469 + 0.136 * gate * motion
    }
  }
}
