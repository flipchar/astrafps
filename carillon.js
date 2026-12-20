import { forge } from './forge.js'
import { loftVent } from './loftVent.js'
import { tollCooldown } from './belfry.js'
import { stone } from './finish.js'
import { peals } from './atlas.js'
import { PI, cos, sin } from './art.js'
const brass = 0xe49a42,
  metal = 0x342535,
  copper = 0x944531,
  hot = '#ff7e23',
  gold = '#ffd953'
export function carillon(group, map, batch, moving) {
  loftVent(group, batch, moving)
  for (const b of map.spans.filter((b) => b.belfry)) {
    const f = batch(b.x, b.z)
    const side = b.w < b.d,
      w = side ? b.w : b.d,
      l = side ? b.d : b.w
    const p = (u, y, v) => [b.x + (side ? u : v), b.h + y, b.z + (side ? v : u)]
    f.finish(0.73)
    f.box(metal, p(0, -0.39, 0), b.w * 2, 0.7, b.d * 2)
    const n = Math.ceil(l / 1.5),
      pitch = (l * 2) / n
    for (let i = 0; i < n; i++) {
      const v = -l + pitch * (i + 0.5)
      f.box(
        i % 3 ? 0x583039 : 0x713c32,
        p(0, -0.025, v),
        side ? w * 2 : pitch - 0.045,
        0.05,
        side ? pitch - 0.045 : w * 2,
      )
      for (const s of [-1, 1]) {
        f.rod(brass, p(s * w, 0.015, v), p(s * 2, 0.015, v), 0.048, 0.025)
        if (!b.loft) f.rod(hot, p(s * 1.35, 0.025, v + 0.58), p(s * 0.24, 0.025, v - 0.04), 0.048, 0.107, 6)
        f.oval(brass, p(s * (w - 0.58), 0.05, v), 0.126, 0.07, 0.126)
      }
    }
    for (const s of [-1, 1]) {
      for (const u of [1.73, w - 0.34, w])
        f.rod(brass, p(s * u, 0, -l), p(s * u, 0, l), u === w ? 0.13 : 0.052)
      f.rod(hot, p(s * w, -0.37, -l), p(s * w, -0.37, l), 0.09)
      f.rod(brass, p(s * w, -0.73, -l), p(s * w, -0.73, l), 0.135)
      for (let j = 0; j < 5; j++) {
        const v = -l + (j + 0.5) * l * 0.4
        for (const dir of [-1, 1]) {
          f.arc(
            copper,
            [p(s * w, -0.59, v), p(s * w, -1.69, v + dir * 1.5), p(s * w, -0.64, v + dir * l * 0.2)],
            [0.24, 0.146, 0.1],
            9,
            6,
          )
        }
        f.rod(brass, p(s * w, -0.62, v), p(s * w, -1.94, v), 0.23, 0.1)
        f.oval(hot, p(s * w, -1.8, v), 0.16, 0.35, 0.16)
      }
    }
  }
  for (const { x, z, first } of peals) {
    const f = batch(x, z),
      g = forge(stone)
    f.finish(0.81)
    const point = (r, a, y = 0.16) => [x + r * cos(a), 10.4 + y, z + r * sin(a)]
    f.rod(brass, [x, 10.36, z], [x, 10.5, z], 3.24, 3.01, 48)
    f.rod(metal, [x, 10.5, z], [x, 10.53, z], 2.91, 2.88, 48)
    for (const r of [2.28, 2.89, 3.13]) f.hoop(brass, [x, 10.54, z], r, 0.065, PI / 2, 0, 0, 48)
    for (let i = 0; i < 24; i++) {
      const a = (PI * i) / 12
      f.rod(brass, point(2.35, a), point(2.79, a), 0.078, 0.017, 5)
    }
    // Three spokes are independent lamps for the three resonators.
    for (let i = 0; i < 3; i++) {
      const a = PI * ((i * 2) / 3 - 0.5)
      const lamp = forge(stone)
      lamp.finish(0.64)
      for (const h of [f, lamp]) {
        const y = h === f ? 0.16 : 0.23
        h.arc(
          h === f ? brass : '#fc580d',
          [
            point(0.49, a, y),
            point(1.48, a - 0.39, y),
            point(2.03, a, y),
            point(1.48, a + 0.39, y),
            point(0.49, a, y),
          ],
          [0.04, 0.054, 0.072, 0.054, 0.04],
          18,
          6,
        )
        h.oval(h === f ? copper : '#4feaff', point(1.39, a, y), 0.22, 0.09, 0.22)
      }
      const gem = lamp.mesh()
      group.add(gem)
      moving.push((t, state) => {
        gem.visible = state.time - state.bells[first + i].last >= tollCooldown
      })
    }
    g.hoop(gold, [0, 0, 0], 2.88, 0.085, PI / 2, 0, 0, 48)
    const wave = g.mesh()
    group.add(wave)
    moving.push((t, state) => {
      const bells = state.bells
      const age = state.time - Math.max(bells[first].last, bells[first + 1].last, bells[first + 2].last)
      wave.visible = age < 0.52
      if (wave.visible) {
        wave.position.set(x, 10.65 + age * 7, z)
        wave.scale.setScalar(1 + age * 2)
      }
    })
  }
}
