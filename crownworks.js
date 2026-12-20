import { forge } from './forge.js'
import { stone } from './finish.js'
import { PI, cos, sin, glow } from './art.js'
import { crown } from './atlas.js'
const brass = 0xcb8139,
  gold = 0xf8ce83,
  iron = 0x291e30,
  blue = 0x356266,
  amber = '#ff8817',
  hot = '#ffe692',
  cyan = '#4bffe4'
export function crownworks(group, map, batch, moving) {
  const { x, z, h, rate } = crown
  const base = batch(x, z)
  for (const b of map.spans.filter((b) => b.crown)) {
    const { w, d } = b,
      f = batch(b.x, b.z)
    f.finish(0.73)
    f.box(iron, [b.x, h - 0.45, b.z], w * 2, 0.82, d * 2)
    if (b.rotor) {
      for (let i = 0; i < 32; i++) {
        const a = (i * PI) / 16,
          pt = (r, y) => [x + cos(a) * r, h + y, z + sin(a) * r]
        f.rod(i % 4 ? brass : amber, pt(3, -0.88), pt(13.7, -0.88), 0.12, 0.28)
        f.rod(gold, pt(12, -0.91), pt(12, -1.23), 0.19, 0.12)
      }
      for (const r of [2.4, 3.2, 6, 9, 13, 14])
        f.hoop(r === 6 ? cyan : brass, [x, h - 0.95, z], r, 0.19, PI / 2, 0, 0, 80)
      for (const s of [-1, 1])
        for (const q of [-1, 1]) {
          if (q > 0) f.rod(brass, [x + s * 15, h - 0.41, z - 15], [x + s * 15, h - 0.41, z + 15], 0.3)
          if (s > 0) f.rod(brass, [x - 15, h - 0.41, z + q * 15], [x + 15, h - 0.41, z + q * 15], 0.3)
          f.arc(
            gold,
            [
              [x + s * 14, h, z + q * 8],
              [x + s * 12, h, z + q * 12],
              [x + s * 8, h, z + q * 14],
            ],
            [0.05, 0.17, 0.05],
          )
        }
      continue
    }
    const p = (a, y, v) => (b.balcony ? [b.x + v, h + y, b.z + a] : [b.x + a, h + y, b.z + v])
    const length = b.balcony ? d : w
    for (const s of [-1, 1]) {
      f.rod(brass, p(s * length, -0.48, -4), p(s * length, -0.48, 4), 0.24)
      f.rod(cyan, p(s * length, -0.12, -4), p(s * length, -0.12, 4), 0.082)
      if (b.balcony) {
        for (const q of [-1, 1]) {
          const X = x + s * 3.94,
            Z = b.z + q * 10.48
          f.rod(brass, [X, 30, 126], [X, 30, Z], 0.42)
          for (let i = 0; i < 28; i++)
            f.hoop(iron, [X, h + i * 0.72, Z], 0.48, 0.13, 0, ((i % 2) * PI) / 2, 0, 9)
          f.rod(gold, [X, h - 0.51, Z], [X, h + 0.65, Z], 0.48, 0.27)
        }
      }
    }
    for (let a = -length + 0.5; a < length; a++) {
      f.box(blue, p(a, -0.045, 0), b.balcony ? 7.4 : 0.93, 0.094, b.balcony ? 0.93 : 7.4)
      for (const s of [-1, 1]) f.rod(brass, p(a, 0, s * 2.85), p(a, 0.052, s * 2.85), 0.092, 0.075, 6)
    }
    for (const s of [-1, 1]) {
      for (const y of [-0.76, 0.02]) f.rod(brass, p(-length, y, s * 3.94), p(length, y, s * 3.94), 0.14)
      f.rod(cyan, p(-length, -0.36, s * 4), p(length, -0.36, s * 4), 0.072)
      for (let i = 0; i < 5; i++) {
        const a = length * (i * 0.4 - 1),
          delta = length * 0.4
        f.arc(
          brass,
          [p(a, -0.78, s * 3.94), p(a + 0.5 * delta, -1.64, s * 3.94), p(a + delta, -0.78, s * 3.94)],
          [0.17, 0.13, 0.17],
          7,
          5,
        )
      }
    }
  }
  const wheel = forge(stone, true)
  wheel.finish(0.23)
  wheel.rod(0x193a40, [0, -0.14, 0], [0, 0.016, 0], 13.36, 13.36, 96)
  wheel.rod(iron, [0, 0.02, 0], [0, 0.044, 0], 3.75, 3.55, 48)
  for (const r of [1.32, 1.7, 3.6, 4, 10.42, 11.67, 12, 13, 13.4])
    wheel.hoop(r === 1.7 || r === 12 ? amber : brass, [0, 0.058, 0], r, 0.079, PI / 2, 0, 0, 96)
  for (let j = 0; j < 48; j++) {
    const a = (PI * j) / 24,
      pt = (r, y, b = 0) => [cos(a + b) * r, y, sin(a + b) * r]
    wheel.box(brass, pt(13.9, -0.03), 1.25, 0.25, 1.03, 0, -a, 0)
    wheel.box(j % 3 ? iron : amber, pt(13.95, 0.104), 0.7, 0.04, 0.47, 0, -a, 0)
    wheel.rod(j % 4 ? gold : hot, pt(10.55, 0.07), pt(11.53, 0.07), 0.13, 0.052)
    if (j % 3 === 0) {
      wheel.arc(
        brass,
        [pt(3.92, 0.025), pt(7, 0.025, 0.21), pt(10.57, 0.025, 0.54)],
        [0.14, 0.11, 0.046],
        12,
        6,
      )
      wheel.arc(
        amber,
        [pt(4, 0.07, 0.07), pt(7, 0.07, 0.26), pt(10.1, 0.07, 0.54)],
        [0.074, 0.042, 0.016],
        9,
        5,
      )
      wheel.rod(gold, pt(1.86, 0.075), pt(3.42, 0.075), 0.17, 0.032)
    }
  }
  const disk = wheel.mesh()
  disk.position.set(x, h, z)
  group.add(disk)
  // A second gear train turns above the deck. The drive axle leaves
  // enough vertical clearance for a double jump across the rim.
  const drive = forge(stone, true)
  drive.finish(0.78)
  for (const r of [2.4, 3.4, 11.4, 12.2, 13])
    drive.hoop(r === 12.2 ? amber : brass, [0, 0, 0], r, r === 12.2 ? 0.18 : 0.44, PI / 2, 0, 0, 80)
  for (let j = 0; j < 36; j++) {
    const a = (j * PI) / 18,
      p = (r, y, b = 0) => [r * cos(a + b), y, r * sin(a + b)]
    drive.box(iron, p(13.6, 0), 1.68, 1.52, 1.36, 0, -a, 0)
    drive.rod(gold, p(13.54, -0.74), p(13.54, -0.92), 0.28, 0.19)
    if (!(j % 3)) {
      drive.arc(brass, [p(2.4, 0), p(7, 0.66, 0.28), p(11.4, 0, 0.26)], [0.65, 0.32, 0.6])
      drive.arc(amber, [p(2.4, -0.54), p(7, 0.29, 0.28), p(11.4, -0.5, 0.26)], [0.11, 0.064, 0.125])
      drive.rod(iron, p(11.45, 0), p(11.45, -2), 0.49, 0.23)
      drive.rod(hot, p(11.45, -2), p(11.45, -2.62), 0.19, 0.06)
    }
  }
  const canopy = drive.mesh()
  canopy.position.set(x, 26, z)
  group.add(canopy)
  base.rod(iron, [x, 23, z], [x, 41, z], 2.08, 1.34, 24)
  for (const y of [23, 23.5, 24.2, 27, 34, 40])
    base.hoop(y === 23.5 ? amber : brass, [x, y, z], 2.04, 0.17, PI / 2)
  base.oval(amber, [x, 23, z], 1.53, 0.61, 1.53)
  glow(group, 0xff8421, x, 22, z, 11, 0.73)
  for (const s of [-1, 1]) {
    const X = x + s * 18
    base.rod(iron, [X, 8, 174], [X, 33, 174], 1.61, 1.15, 12)
    base.rod(gold, [X, 33, 174], [X, 42, 174], 1.26, 0)
    base.arc(
      brass,
      [
        [X, 22, 174],
        [X, 31, 174],
        [x + s * 8, 34, 168],
        [x, 34, 162],
      ],
      [0.78, 1.31, 0.84, 0.88],
    )
    base.rod(iron, [X, 30, 174], [X, 30, 149], 0.72)
    for (const Z of [150, 174]) base.rod(brass, [X, h, Z], [x + s * 14, h - 0.53, Z], 0.29)
    for (const Z of [150, 174])
      for (let i = 0; i < 27; i++)
        base.hoop(brass, [X, h + i * 0.74, Z], 0.52, 0.112, 0, ((i % 2) * PI) / 2, 0, 10)
    for (const y of [26, 30, 33]) base.hoop(amber, [X, y, 174], 1.43, 0.114, PI / 2)
    for (const X of [184, 272]) base.rod(iron, [X, h, 162 + s * 3.7], [X, 30, 162 + s * 3.7], 0.19)
  }
  for (const X of [184, 272]) {
    base.rod(iron, [X, 30, 158], [X, 30, 166], 0.46)
    base.rod(brass, [X, 30, 162], [x, 34, 162], 0.48)
  }
  const sun = forge(stone)
  for (let j = 0; j < 16; j++) {
    const a = (PI * j) / 8
    sun.rod(gold, [1.25 * cos(a), 1.25 * sin(a), 0], [2.12 * cos(a), 2.12 * sin(a), 0], 0.16, 0.01)
  }
  sun.hoop(amber, [0, 0, 0], 1.34, 0.16)
  sun.oval(hot, [0, 0, 0], 0.85, 0.85, 0.85)
  const prize = sun.mesh()
  glow(prize, 0xff8214, 0, 0, 0.35, 9, 0.81)
  prize.position.set(x, h + 2.6, 130)
  group.add(prize)
  moving.push((time, g) => {
    const near = Math.hypot(g.p.x - x, g.p.z - z) < 152
    disk.visible = canopy.visible = near
    prize.visible = near && !g.journey.crowned
    disk.rotation.y = -rate * g.time
    canopy.rotation.y = rate * g.time * 0.51
    prize.rotation.z = time
    prize.position.y = h + 2.6 + 0.24 * sin(time * 3)
  })
}
