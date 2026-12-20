import { forge } from './forge.js'
import { stone } from './finish.js'
import { glow, PI, cos, sin, seed } from './art.js'
import { pourCooldown, spillRadius } from './belfry.js'
import { elevation } from './layouts.js'

const brass = 0xb77836,
  iron = 0x291e27,
  fire = '#ff6114',
  hot = '#ffdd74'
export function gantries(batch, fires) {
  // The west end cantilevers over the route from the smeltery. Carry
  // its weight back to the masonry rather than cutting across the lane.
  const west = batch(209, 105)
  for (const y of [30, 34]) west.rod(iron, [209, y, 83], [209, y, 127], 0.89)
  west.rod(iron, [209, 12, 105], [209, 38, 105], 2, 1.35)
  for (const side of [-1, 1]) {
    for (const x of [208, 210]) {
      const p = (u, y) => [x, y, 105 + side * u]
      west.arc(brass, [p(0, 17), p(4, 24), p(10, 28), p(21, 30)], [0.69, 0.55, 0.42, 0.29])
      west.rod(iron, p(0, 38), p(21, 34), 0.41)
      for (let i = 0; i < 5; i++) west.rod(brass, p(i * 4, 30), p(i * 4 + 4, 34), 0.28)
    }
  }
  for (const z of [84, 105, 126]) {
    const f = batch(306, z),
      h = z === 105 ? 56 : 42
    const p = (r, y, a) => [306 + r * cos(a), y, z + r * sin(a)]
    f.rod(iron, p(0, 11, 0), p(0, h, 0), 3.12, 2.38, 20)
    for (const y of [16, 17, 28, 30, 34, h - 7, h - 1, h]) {
      f.rod(y === h - 1 ? fire : brass, p(0, y - 0.39, 0), p(0, y, 0), 3.3, 3.54, 20)
    }
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      f.rod(brass, p(3.21, 16, a), p(2.84, h, a), 0.19, 0.13)
      f.rod(fire, p(2.95, h - 6, a + 0.25), p(2.8, h - 1, a + 0.25), 0.18, 0.1)
      f.arc(iron, [p(3, h, a), p(3.93, h + 2, a), p(2.8, h + 5, a)], [0.37, 0.26, 0.02])
    }
    fires.push(306, h + 1, z)
    for (const side of [-1, 1]) {
      const v = (u, y) => [306 - u, y, z + side * 1.35]
      f.arc(brass, [v(2, 15), v(5, 23), v(11, 28), v(25, 30)], [0.68, 0.54, 0.41, 0.26])
      f.rod(iron, v(2, h - 6), v(26, 34), 0.26)
    }
    if (z === 126) continue
    for (let j = 0; j < 3; j++) {
      const y = 19 + j * 2
      f.arc(
        j === 2 ? brass : iron,
        [
          [306, y, z],
          [304, y + 0.71, z + 6],
          [304, y + 0.71, z + 15],
          [306, y, z + 21],
        ],
        [0.78, 0.65, 0.65, 0.78],
      )
    }
    for (let i = 1; i < 6; i++) f.rod(brass, [304, 18, z + 3.5 * i], [304, 25, z + 3.5 * i], 0.18)
  }
}
export function casting(group, moving, terrain, { x, y, z, delay, floor }, index) {
  const valve = forge(stone),
    jet = forge(stone),
    mark = forge(stone),
    splash = forge(stone),
    nozzle = forge(stone)
  const rng = seed(index + 19)
  valve.finish(0.74)
  for (const r of [2.16, 1.81, 1.64, 0.95])
    valve.hoop(r === 1.64 ? fire : brass, [0, -0.12, 0], r, 0.089, PI / 2)
  nozzle.rod(iron, [0, -0.69, 0], [0, 0, 0], 0.92, 1.25, 24)
  nozzle.rod(0x743c26, [0, -1.37, 0], [0, -0.69, 0], 0.68, 0.78, 24)
  for (const d of [0.5, 0.65, 1.23, 1.38]) nozzle.hoop(brass, [0, -d, 0], d > 1 ? 0.72 : 0.98, 0.094, PI / 2)
  nozzle.hoop(fire, [0, -1.42, 0], 0.63, 0.046, PI / 2)
  valve.oval(hot, [0, -0.74, 0], 0.86, 0.94, 0.86)
  valve.hoop(fire, [0, -0.94, 0], 1.09, 0.088, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      pt = (r, h, b = 0) => [r * cos(a + b), h, r * sin(a + b)]
    valve.arc(
      i % 2 ? brass : fire,
      [pt(2.07, -0.09), pt(1.38, -0.54, 0.12), pt(0.99, -0.48, 0.21)],
      [0.12, 0.084, 0.03],
      6,
      5,
    )
    if (i % 2 === 0)
      valve.arc(brass, [pt(1.1, -0.28), pt(1.13, -1), pt(0.57, -1.77)], [0.17, 0.094, 0.012], 7, 5)
    nozzle.arc(i % 2 ? brass : iron, [pt(2.2, 0), pt(3, 1.57), pt(3.57, 2.95)], [0.15, 0.25, 0.07], 6, 5)
    if (i % 2) valve.oval(hot, pt(3.02, 1.5), 0.17, 0.22, 0.17)
  }
  jet.rod(hot, [0, 0, 0], [0, -1, 0], 0.57, 0.32, 12)
  jet.oval(hot, [0, -0.96, 0], 0.48, 0.078, 0.48)
  for (let i = 0; i < 48; i++) {
    const a = i * 2.39,
      h = rng(),
      r = 0.68 + h * rng() * 1.14
    jet.oval(i % 3 ? fire : hot, [r * cos(a), -h, r * sin(a)], 0.052, 0.014 + rng() * 0.024, 0.052)
  }
  for (let j = 0; j < 14; j++) {
    const a = (PI * j) / 7,
      pt = (r, h, b) => [r * cos(a + b), h, r * sin(a + b)]
    jet.arc(
      j % 3 ? fire : hot,
      [pt(0.64, 0, 0), pt(0.48, -0.55, 0.45), pt(0.49 + rng() * 0.49, -1, 0.87)],
      [0.16, 0.11, 0.025],
      9,
      5,
    )
  }
  for (let j = 0; j < 96; j++) {
    const a = (PI * j) / 48
    const p = (u, r) => {
      const dx = r * cos(u),
        dz = r * sin(u)
      return [dx, elevation(terrain, x + dx, z + dz) + 0.16, dz]
    }
    mark.rod('#ff1033', p(a, spillRadius), p(a + PI / 48, spillRadius), 0.145, 0.145, 5)
    if (j % 4 === 0) {
      const toe = p(a, spillRadius)
      mark.rod('#ff1936', toe, [toe[0], toe[1] + 1.65, toe[2]], 0.19, 0.015, 6)
      for (const s of [-1, 1])
        mark.rod(
          hot,
          [toe[0], toe[1] + 0.76, toe[2]],
          [toe[0] + s * 0.4 * cos(a + PI / 2), toe[1] + 1.15, toe[2] + s * 0.4 * sin(a + PI / 2)],
          0.06,
          0.08,
          5,
        )
    }
    if (j % 4 === 0) mark.rod(hot, p(a, spillRadius - 0.9), p(a, spillRadius), 0.05, 0.17, 5)
    const r = 2 + rng() * 8,
      h = 0.66 + rng() * 4
    const pt = (d, v) => [d * cos(a), v, d * sin(a)]
    splash.arc(j % 3 ? fire : hot, [pt(0.3, 0), pt(r * 0.48, h), pt(r, h * 0.51)], [0.17, 0.068, 0.015], 7, 4)
    splash.oval(hot, pt(r + 0.22, h * 0.45), 0.066, 0.13, 0.066)
  }
  const base = nozzle.mesh(),
    ready = valve.mesh(),
    flow = jet.mesh(),
    target = mark.mesh(),
    spray = splash.mesh()
  base.position.set(x, y, z)
  group.add(base)
  const flare = glow(group, 0xff6617, x, y, z, 9, 0.82)
  ready.position.set(x, y, z)
  target.position.set(x, 0, z)
  spray.position.set(x, floor + 0.15, z)
  glow(ready, 0xff7512, 0, -1.28, 0, 8, 0.93)
  glow(spray, 0xff5911, 0, 1.25, 0, 19, 0.9)
  group.add(ready, flow, target, spray)
  moving.push((t, g) => {
    const age = g.time - g.vats[index].last
    const near = Math.abs(g.p.x - x) < 128 && Math.abs(g.p.z - z) < 128
    const after = age - delay
    base.visible = near
    ready.visible = near && age >= pourCooldown
    flow.visible = near && after < 0.52
    target.visible = near && after < 0.09
    spray.visible = near && after >= 0 && after < 0.61
    flare.visible = flow.visible
    if (flow.visible) {
      const top = 14 * Math.max(0, age - 0.52) ** 2
      flow.position.set(x, y - 1.42 - top, z)
      flow.scale.y = Math.max(0.001, 14 * Math.min(age, delay) ** 2 - top)
      flow.rotation.y = age * 6
      flare.position.y = flow.position.y - flow.scale.y * 0.78
    }
    if (spray.visible) {
      const u = after / 0.61
      spray.scale.set(0.18 + u, 0.03 + sin(PI * u), 0.18 + u)
    }
  })
}
