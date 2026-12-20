import { forge } from './forge.js'
import { stone } from './finish.js'
import { bellows, loft } from './tram.js'
import { PI, cos, sin } from './art.js'

export function loftVent(group, batch, moving) {
  const { x, z, r } = bellows
  const base = batch(x, z)
  const iron = 0x291e30,
    gold = 0xe5a34d,
    copper = 0x9e4735,
    light = '#48fff2'
  const at = (a, d, y) => [x + d * cos(a), y, z + d * sin(a)]
  base.finish(0.75)
  base.rod(copper, at(0, 0, 0.001), at(0, 0, 0.06), 2.42, 2.27, 56)
  base.rod(iron, at(0, 0, 0.06), at(0, 0, 0.082), 2.28, 2.24, 56)
  for (const d of [r, 1.89, 0.79, 0.43])
    base.hoop(d === r ? light : gold, at(0, 0, 0.09), d, 0.042, PI / 2, 0, 0, 56)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    base.rod(gold, at(a, 1.96, 0.102), at(a, 2.1, 0.102), 0.066, 0.022, 5)
    base.arc(
      i % 2 ? copper : gold,
      [at(a, 0.79, 0.095), at(a + 0.16, 1.18, 0.126), at(a + 0.25, 1.79, 0.1)],
      [0.035, 0.152, 0.04],
      9,
      6,
    )
    base.arc(
      light,
      [at(a - 0.07, 0.82, 0.1), at(a + 0.05, 1.23, 0.112), at(a + 0.18, 1.79, 0.1)],
      [0.012, 0.03, 0.004],
      7,
      5,
    )
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      for (const side of [-1, 1]) {
        const v = s * (0.38 + i * 0.26)
        base.rod(light, [x, 0.17, z + v], [x + side * 0.4, 0.17, z + v - s * 0.25], 0.085, 0.024, 6)
      }
  }
  const rotor = forge(stone)
  for (let i = 0; i < 36; i++) {
    const a = i * PI * 0.823
    const d = 1.84 + 0.13 * sin(53 * i)
    const pos = [d * cos(a), 0.58 * sin(i * 3.3), d * sin(a)]
    const end = [pos[0], pos[1] + 0.27 + 0.19 * sin(a * 7), pos[2]]
    rotor.rod(i % 3 ? light : '#ffbe63', pos, end, 0.027, 0.001, 4)
  }
  for (let s of [-1, 1])
    for (let side of [-1, 1]) {
      rotor.rod(light, [s * 1.82, 0.66, 0], [s * 1.82, 0.24, side * 0.44], 0.052, 0.007)
    }
  const source = rotor.mesh()
  for (let i = 0; i < 3; i++) {
    const plume = source.clone()
    group.add(plume)
    moving.push((time, g) => {
      plume.visible = Math.abs(g.p.x - x) < 55 && Math.abs(g.p.z - z) < 55 && g.p.y < 12.5
      if (!plume.visible) return
      const elapsed = g.time - g.journey.blastTime
      const blast = elapsed < 0.76
      const u = (time * 0.76 + i / 3) % 1
      const h = blast ? elapsed * 14 + u * 3 : 0.18 + u * 5.45
      plume.position.set(x + (loft.x - x) * (1 - Math.exp(-h * 0.25)), h, z)
      plume.scale.set(1, (blast ? 2 : 1) * sin(u * PI), 1)
      plume.rotation.y = sin(time * 2 + i) * 0.15
    })
  }
}
