import { forge } from './forge.js'
import { stone } from './finish.js'
import { track, trackLength, tramRing, loftReady, loft } from './tram.js'
const brass = 0xb06a36,
  gold = 0xf5c378,
  teal = 0x18505a,
  iron = 0x211926,
  fire = '#ff7327',
  ice = '#53fff1'
export function foundryTram(group, batch, moving) {
  const h = 10.4,
    sides = [-1, 1]
  const at = (d, r, y) => {
    const { x, z, angle: a } = track(d)
    return [x + r * Math.cos(a), y, z + r * Math.sin(a)]
  }
  const n = 44
  for (let i = 0; i < n; i++) {
    const a = (trackLength * i) / n,
      b = (trackLength * (i + 1)) / n
    const c = track(a),
      f = batch(c.x, c.z)
    f.finish(0.72)
    f.rod(iron, at(a, -3.15, h - 1.42), at(a, 3.15, h - 1.42), 0.2)
    for (const s of sides) {
      const r = s * 2.7
      f.rod(brass, at(a, r, h - 1.1), at(b, r, h - 1.1), 0.31)
      f.rod(fire, at(a, r, h - 0.795), at(b - 0.12, r, h - 0.795), 0.064)
      f.rod(gold, at(a, r, h - 1.62), at(b, r, h - 1.62), 0.1)
      if (i % 8 === 2) {
        const pt = (r, y) => at(a, r * s, y)
        f.rod(iron, pt(7, h - 1.7), pt(7, 30), 0.12)
        f.rod(brass, pt(7, h - 1.7), pt(0, h - 1.7), 0.18)
        f.rod(iron, pt(7.4, 30), pt(0, 30), 0.4)
        f.rod(brass, pt(7, h - 0.6), pt(7, h + 1.6), 0.42, 0.19)
        f.oval(fire, pt(7, h + 1.65), 0.24, 0.56, 0.24)
        for (const y of [h - 0.7, h + 0.94, 29]) f.hoop(gold, pt(7, y), 0.35, 0.087, Math.PI / 2)
        f.arc(gold, [pt(7, 23), pt(6.5, 26), pt(0, 30)], [0.16, 0.31, 0.16])
        if (s < 0) continue
        const prev = track(i === 2 ? -12 : (trackLength * (i - 8)) / n)
        f.rod(brass, [prev.x, 30, prev.z], [c.x, 30, c.z], 0.54)
        f.rod(fire, [prev.x, 29.45, prev.z], [c.x, 29.45, c.z], 0.075)
        if (i === 42) f.rod(iron, [c.x, 30, c.z], [c.x, 30, 84], 0.65)
      }
    }
  }
  const car = forge(stone)
  car.finish(0.78)
  car.box(iron, [0, -0.52, 0], 8, 0.82, 10)
  for (let i = -6; i <= 6; i++) {
    const z = i * 0.75
    car.box(teal, [0, -0.108, z], 7.96, 0.21, 0.71)
    for (const s of sides) {
      car.rod(brass, [s * 3.4, 0.01, z], [s * 3.4, 0.062, z], 0.085)
      car.rod(brass, [s * 4, -0.78, z], [s * 4, -0.18, z - 0.36], 0.105, 0.18)
    }
  }
  for (const s of sides) {
    for (const x of [3.02, 3.75, 4])
      car.rod(x === 3.02 ? fire : gold, [x * s, -0.035, -5], [x * s, -0.035, 5], 0.09)
    car.rod(brass, [-4, -0.15, 5 * s], [4, -0.15, 5 * s], 0.19)
    for (const q of sides) {
      const x = 3.78 * s,
        z = 4.37 * q
      car.rod(iron, [x, 0, z], [x, 1.14, z], 0.21, 0.36)
      car.rod(gold, [x, 1.14, z], [x, 1.84, z], 0.34, 0)
      car.hoop(fire, [x, 1.12, z], 0.35, 0.072, Math.PI / 2)
      car.arc(
        brass,
        [
          [x, 0, z],
          [x, 0.16, z - q],
          [x, 0.68, z - 1.7 * q],
          [x, 0.92, z - 2.6 * q],
        ],
        [0.21, 0.16, 0.12, 0.02],
      )
    }
    for (let i = 0; i < 4; i++) {
      const z = 4.9 - 0.76 * i
      car.rod(ice, [s * 1.16, 0.016, z], [0, 0.016, z - 0.54], 0.07)
    }
  }
  for (const r of [1.73, 2, 2.52, 2.62])
    car.hoop(r === 2 ? fire : gold, [0, 0, 0], r, 0.045, Math.PI / 2, 0, 0, 48)
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    car.rod(
      brass,
      [Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1],
      [Math.cos(a) * 2.44, 0, Math.sin(a) * 2.44],
      0.12,
    )
  }
  const dial = forge(stone)
  for (const s of sides)
    for (const z of [-1, 0, 1]) dial.rod(ice, [s * 1.32, 0.08, z + 0.63], [0, 0.08, z - 0.34], 0.12)
  const body = car.mesh(),
    needle = dial.mesh()
  body.add(needle)
  group.add(body)
  const arch = forge(stone)
  for (const r of [3.85, 4.16, 4.42])
    arch.hoop(r === 3.85 ? ice : brass, [0, 0, 0], r, r === 4.16 ? 0.2 : 0.078, 0, 0, 0, 64)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      pt = (r) => [Math.cos(a) * r, Math.sin(a) * r, 0]
    arch.rod(gold, pt(4.12), pt(i % 4 ? 4.94 : 5.72), 0.26, 0)
  }
  const ring = arch.mesh()
  const feathers = forge(stone)
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const pt = (x, y) => [s * x, y, 0]
      const y = 1.1 - i * 1.1
      feathers.arc(
        teal,
        [pt(4.05, y), pt(5.2, y + 0.14), pt(7.8 - i * 0.8, y + 0.95)],
        [0.19, 0.39, 0.018],
        10,
        6,
      )
      feathers.arc(
        gold,
        [pt(4.1, y - 0.28), pt(5.18, y - 0.26), pt(7.8 - i * 0.8, y + 0.95)],
        [0.1, 0.12, 0.02],
        10,
        6,
      )
      feathers.arc(
        ice,
        [
          [s * 4.05, y, 0.22],
          [s * 5.2, y + 0.14, 0.41],
          [s * (7.8 - i * 0.8), y + 0.95, 0.04],
        ],
        [0.05, 0.14, 0.012],
        10,
        6,
      )
    }
  const wings = feathers.mesh()
  group.add(wings)
  const f = batch(loft.x, loft.z)
  f.finish(0.73)
  // Suspended from the high foundry truss. Keep the hangers beyond
  // the collision edge and leave a clear lane for the clapper targets.
  f.rod(iron, [260, 34, 0], [304, 34, 0], 0.57)
  for (const x of [272, 286]) f.rod(brass, [x, 34, 0], [x, 39, -10], 0.29)
  for (const s of sides) {
    const side = loft.x + s * 4.45
    f.rod(gold, [side, 33.3, 0], [side, 34.65, 0], 0.88, 0.65, 10)
    for (const z of [-6.6, 9.8]) {
      const hanger = (t) => [side, 10 + 24 * t, z * (1 - t)]
      f.rod(iron, [loft.x, 10, z], hanger(0), 0.33, 0.36)
      f.rod(teal, hanger(0), hanger(1), 0.165, 0.115, 7)
      f.rod(gold, hanger(0), hanger(0.12), 0.34, 0.2, 9)
      f.hoop(gold, hanger(0.18), 0.63, 0.118, Math.PI * 0.09 * Math.sign(-z), Math.PI / 2, 0, 20)
      for (const t of [0.045, 0.13, 0.23, 0.46, 0.69, 0.87])
        f.rod(brass, hanger(t), hanger(t + 0.016), 0.28, 0.25, 8)
    }
    for (const center of [-22, 0]) {
      const point = (k) => [
        loft.x + s * 1.36 * Math.sin((k * Math.PI) / 12),
        10.44,
        center + 4.12 * Math.cos((k * Math.PI) / 12),
      ]
      for (let k = 0; k < 12; k++) {
        f.rod(brass, point(k), point(k + 1), 0.066, 0.066, 5)
        if (k % 2 === 0) f.rod(teal, point(k), point(k + 2), 0.114, 0.035, 6)
      }
      for (let i = 0; i < 4; i++) {
        const x = loft.x + s * (0.35 + 0.19 * i)
        f.rod(
          i === 0 ? gold : brass,
          [x, 10.43, center - 1.6 + i * 0.32],
          [x, 10.43, center + 2.42 - i * 0.57],
          0.082,
          0.041,
          6,
        )
      }
    }
    for (let i = 0; i < 3; i++) {
      const z = loft.z + 2.6 - i * 1.2
      f.arc(
        ice,
        [
          [loft.x, 10.56, z - 0.78],
          [loft.x + s * 1.3, 10.56, z + 0.04],
          [loft.x + s * 3, 10.56, z + 0.32],
        ],
        [0.11, 0.16, 0.04],
        8,
        5,
      )
    }
  }
  ring.position.set(269, 15.9, 45)
  group.add(ring)
  f.finish(0)
  moving.push((time, g) => {
    const c = g.tram
    body.visible = Math.hypot(g.p.x - c.x, g.p.z - c.z) < 145
    body.position.set(c.x, h, c.z)
    needle.visible = !g.mines.some((a) => a.phase === 'attached')
    needle.rotation.y = c.x >= 258 ? 0 : -c.angle
    const center = g.journey.slingRide?.ring || (c.ride && c.x >= 258 && tramRing(g.p))
    ring.visible = !!center
    wings.visible = loftReady(g) || !!(c.ride && center && g.journey.mask & 4)
    if (wings.visible) wings.position.set(center.x, center.y, center.z)
    if (center) ring.position.set(center.x, center.y, center.z)
    ring.rotation.z = time * 0.55
  })
}
