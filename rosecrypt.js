import { forge } from './forge.js'
import { stone } from './finish.js'

const brass = 0xeaa050,
  night = 0x211c36,
  teal = 0x216273,
  rose = '#ff4387',
  aqua = '#49fcfe'
const { cos, sin, PI } = Math

function rosette(f, x, y, z, r, light) {
  f.hoop(brass, [x, y, z], r, 0.11)
  f.hoop(light, [x, y, z], r * 0.93, 0.055)
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5
    const pt = (d, t) => [x + r * d * cos(a + t), y + r * d * sin(a + t), z]
    f.arc(
      brass,
      [pt(0.18, 0), pt(0.58, -0.26), pt(0.91, 0), pt(0.58, 0.26), pt(0.18, 0)],
      [0.045, 0.09, 0.04, 0.09, 0.045],
      12,
      5,
    )
    f.rod(light, pt(0.19, 0), pt(0.74, 0), 0.13, 0, 6)
  }
  f.hoop(brass, [x, y, z], r * 0.21, 0.09)
  f.rod(light, [x, y, z - 0.32], [x, y, z + 0.32], r * 0.16, r * 0.16, 8)
}

export function rosecrypt(group, batch, moving, map) {
  const f = batch(279, -291)
  for (const b of map.blocks) {
    if (!b.monument || !b.bottom || b.z > -282 || b.z < -300 || b.x < 270 || b.x > 288) continue
    f.box(night, [b.x, (b.h + b.bottom) / 2, b.z], 2 * b.w, b.h - b.bottom, 2 * b.d)
    if (b.d === 6) continue
    for (const s of [-1, 1]) {
      const z = b.z + s * 3.1
      for (const h of [12.1, 14.7]) f.box(brass, [b.x, h, z], 18, 0.2, 0.3)
      for (const t of [-1, 1]) {
        const x = b.x + 9.36 * t
        f.rod(teal, [x, 0, z], [x, 13, z], 0.66, 0.47, 10)
        for (const y of [0.6, 8.2, 11.8]) f.rod(brass, [x, y - 0.23, z], [x, y + 0.24, z], 0.86, 0.75, 10)
        for (let i = 0; i < 3; i++) {
          const a = i * 0.45
          f.arc(
            i === 1 ? aqua : brass,
            [
              [x, 7 + a, z],
              [x - t * 1.6, 10.5 + a, z],
              [x - t * 5, 12 + a, z],
              [b.x, 13.55 + a, z],
            ],
            [0.05, i === 1 ? 0.06 : 0.17, 0.09, 0.03],
          )
        }
      }
      rosette(f, b.x, 13.45, z + 0.16 * s, 1.22, aqua)
    }
  }
  // The barrel vault changes direction between the two openings.
  for (let x = 258; x <= 300; x += 6) {
    for (const s of [-1, 1]) {
      const z = -291 + s * 6
      f.arc(
        teal,
        [
          [x, 10, z],
          [x, 12, z - s],
          [x, 13, z - 3 * s],
          [x, 13.7, -291],
        ],
        [0.07, 0.42, 0.23, 0.09],
      )
    }
    f.rod(brass, [x, 13.8, -291], [x, 10, -291], 0.07)
    for (const t of [-1, 1])
      f.rod(t === 1 ? brass : aqua, [x, 10, -291], [x, 10 + t * 1.68, -291], 0.56, 0.02, 6)
    f.hoop(brass, [x, 10, -291], 0.82, 0.065, PI / 2)
    for (const h of [0.05, 13.83]) f.hoop(brass, [x, h, -291], 2.96, 0.045, PI / 2)
  }
  for (const s of [-1, 1]) {
    const x = 279 + s * 23.65
    for (let i = -2; i <= 2; i++) {
      const z = -291 + i * 2.15
      f.rod(teal, [x, 0, z], [x, 14, z], 0.84, 0.85, 8)
      f.rod(aqua, [x - s * 0.87, 1, z], [x - s * 0.87, 10 - i * i, z], 0.16, 0.045, 6)
    }
  }
  for (const s of [-1, 1]) {
    const points = [
      [270 + s * 1.8, 0.047, -278],
      [270 + s * 1.8, 0.047, -285],
      [273 + s, 0.047, -289 + s],
      [279, 0.047, -291 + s * 1.8],
      [285 + s, 0.047, -293 + s],
      [288 + s * 1.8, 0.047, -297],
      [288 + s * 1.8, 0.047, -304],
    ]
    f.arc(brass, points, [0.05, 0.17, 0.19, 0.17, 0.19, 0.17, 0.05], 36, 6)
    f.arc(
      aqua,
      points.map(([x, y, z]) => [x, y + 0.16, z]),
      [0.01, 0.047, 0.049, 0.043, 0.049, 0.047, 0.01],
      36,
      5,
    )
  }
  for (let i = 0; i < 2; i++) {
    const x = 265.5 + 9 * i
    const body = forge(stone)
    body.box(night, [0, 6, 0], 9, 12, 1)
    for (const s of [-1, 1]) {
      for (let k = -4; k <= 4; k++) {
        body.rod(teal, [k, 0, s * 0.5], [k, 12, s * 0.5], 0.26, 0.14, 6)
        body.rod(brass, [k, 0, s * 0.69], [k, 11.8, s * 0.69], 0.043, 0.044, 5)
      }
      for (const y of [1, 11]) body.box(brass, [0, y, s * 0.6], 9, 0.26, 0.42)
      body.rod(night, [0, 6, 0.64 * s], [0, 6, 0.88 * s], 3.64, 3.54, 40)
      body.rod(night, [0, 6, 1.12 * s], [0, 6, 1.31 * s], 1.22, 1.12, 24)
      for (const t of [-1, 1])
        body.arc(
          aqua,
          [
            [0, 6.83, s * 1.35],
            [t * 0.78, 6.56, s * 1.35],
            [t * 0.56, 5.79, s * 1.35],
            [0, 5.12, s * 1.35],
          ],
          [0.076, 0.084, 0.085, 0.064],
        )
    }
    const door = body.mesh()
    door.position.set(x, 0, -282)
    group.add(door)
    const lights = [rose, aqua].map((c) => {
      const face = forge(stone)
      for (const s of [-1, 1]) rosette(face, 0, 0, s, 3.4, c)
      const m = face.mesh()
      door.add(m)
      m.position.y = 6
      return m
    })
    moving.push((t, g) => {
      const j = g.journey
      const u = map.roseGate.open ? Math.min(1, (g.time - j.roseTime) / 0.62) : 0
      door.visible = u < 1
      door.position.x = x + (i ? 9 : -9) * u * u * (3 - 2 * u)
      lights[0].visible = !(j.prisms & (1 << i))
      lights[1].visible = !lights[0].visible
      for (const m of lights) m.rotation.z = (i ? 1 : -1) * (0.08 * t + 1.6 * u)
    })
  }
}
