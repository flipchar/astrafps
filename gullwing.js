import * as T from 'three'
import { gullwing } from './atlas.js'

const teal = 0x116375,
  dark = 0x162539,
  brass = 0xb0753f,
  gold = 0xffd791
const ivory = '#ffe39c',
  cyan = '#51ffff'
const sides = [-1, 1]

export function gullGallery(group, batch, moving) {
  const [a, b] = gullwing
  const length = Math.hypot(b.x - a.x, b.z - a.z)
  const dx = (b.x - a.x) / length,
    dz = (b.z - a.z) / length
  for (const [i, c] of gullwing.entries()) {
    const f = batch(c.x, c.z)
    const sign = i ? -1 : 1
    const p = (u, v, h) => [c.x + sign * (dx * u - dz * v), c.y + h, c.z + sign * (dz * u + dx * v)]
    f.finish(0.74)
    for (const [radius, colour, width] of [
      [2.98, brass, 0.112],
      [2.81, ivory, 0.043],
      [2.73, teal, 0.067],
      [1.27, brass, 0.086],
      [1.14, cyan, 0.035],
    ]) {
      f.hoop(colour, p(0, 0, 0.032), radius, width, Math.PI / 2, 0, 0, 48)
    }
    for (const s of sides) {
      for (let k = 0; k < 6; k++) {
        const u = 0.74 - k * 0.28
        f.arc(
          k % 2 ? gold : ivory,
          [
            p(u, 0, 0.091),
            p(u - 0.13, s * 0.61, 0.104),
            p(u + 0.54, s * 1.63, 0.092),
            p(u + 0.25, s * (2.62 - 0.13 * k), 0.08),
          ],
          [0.035, 0.13, 0.127, 0.008],
          11,
          6,
        )
      }
      for (let k = 0; k < 3; k++) {
        const u = 2.49 - 0.55 * k
        f.rod(cyan, p(u, 0, 0.107), p(u - 0.46, s * 0.49, 0.107), 0.115, 0.045)
      }
    }
    f.finish(0)
  }
  // Cantilevered ribs carry the high gallery over the flooded lower route.
  const f = batch(-144, 72)
  f.finish(0.72)
  // Two ribbed sail canopies frame the archer while leaving both
  // sides of the balcony open for firing and dropping down.
  for (const z of [56, 69]) {
    for (const s of sides) {
      const at = (u, h, d = 0) => [-145.5 + u * s, 14.5 + h, z + d]
      const line = [at(4.7, -2), at(4.97, 1), at(4.48, 4.2), at(2.5, 6.52), at(0, 7.88)]
      f.arc(teal, line, [0.44, 0.38, 0.35, 0.21, 0.091], 27, 9)
      for (const q of sides) {
        f.arc(
          brass,
          line.map(([x, y, a]) => [x, y, a + 0.26 * q]),
          [0.18, 0.16, 0.13, 0.09, 0.04],
          22,
          7,
        )
        for (let i = 0; i < 6; i++) {
          const t = i / 5,
            d = q * (1.9 + 1.86 * t)
          const rib = [
            at(4.72, 0.15),
            at(4.67, 1.52 + t * 1.12, d * 0.3),
            at(4.49 - t * 1.6, 2.14 + t * 2.7, d * 0.71),
            at(4.25 - t * 2.88, 2.38 + 4.4 * t, d),
          ]
          f.arc(i % 2 ? gold : brass, rib, [0.11, 0.22, 0.21, 0.016], 16, 6)
          f.arc(
            i % 3 ? teal : cyan,
            rib.map(([x, y, a]) => [x - 0.13 * s, y + 0.04, a]),
            [0.047, 0.082, 0.084, 0.013],
            12,
            5,
          )
        }
      }
      f.arc(
        cyan,
        line.map(([x, y, a]) => [x - 0.31 * s, y - 0.17, a]),
        [0.065, 0.08, 0.048],
        26,
        5,
      )
      for (const h of [0.22, 0.52, 1.45]) f.hoop(gold, at(4.88, h), 0.55, 0.071, Math.PI / 2)
      for (let j = 0; j < 4; j++) {
        const x = 1.61 - j * 0.21
        f.arc(
          j === 1 ? ivory : brass,
          [
            at(x, 0.04, 2.66 - j * 0.63),
            at(x * 0.66, 0.04, 1.79 - j * 0.63),
            at(0.91, 0.04, 0.57 - j * 0.63),
            at(0, 0.04, -1.37 - j * 0.63),
          ],
          [0.017, 0.122, 0.072, 0.012],
        )
      }
    }
    f.oval(gold, [-145.5, 22.26, z], 0.41, 0.84, 0.41)
    f.oval(cyan, [-145.5, 21.38, z], 0.206, 0.44, 0.206)
  }
  for (const [x, z, n, across] of [
    [-145.5, 59, 15, false],
    [-135, 78, 15, true],
  ]) {
    const p = (u, v, h) => [x + (across ? u : v), 14.5 + h, z + (across ? v : u)]
    for (const s of sides) {
      const side = s * (across ? 4 : 4.5)
      for (let k = -15; k < 15; k += 6) {
        f.arc(
          teal,
          [
            p(k, side, -0.58),
            p(k + 0.96, side, -2.14),
            p(k + 3, side, -3.04),
            p(k + 5, side, -2.1),
            p(k + 6, side, -0.58),
          ],
          [0.22, 0.31, 0.23, 0.33, 0.23],
          18,
          7,
        )
        f.arc(
          gold,
          [
            p(k, side, -0.64),
            p(k + 1, side, -1.84),
            p(k + 3, side, -2.67),
            p(k + 5, side, -1.84),
            p(k + 6, side, -0.64),
          ],
          [0.035, 0.11, 0.08, 0.11, 0.035],
        )
        f.rod(brass, p(k + 3, side, -0.62), p(k + 3, side, -3.72), 0.24, 0.037)
        f.oval(cyan, p(k + 3, side, -1.6), 0.21, 0.68, 0.21)
      }
      f.rod(gold, p(-n, side * 0.73, 0.03), p(n, side * 0.73, 0.03), 0.045)
    }
  }
  // Gilded gull at the turn. Layer the feathers over a dark backing
  // to keep the silhouette readable against the sky from the ramp.
  for (const s of sides) {
    const p = (u, h, v = 0) => [-145.5 + s * u, 14.5 + h, 82.48 + v]
    f.arc(
      dark,
      [p(0, -1), p(2, -0.8), p(3, 1), p(4, 4.6), p(7, 6.2)],
      [0.72, 0.92, 0.72, 0.48, 0.034],
      26,
      10,
    )
    for (let i = 0; i < 9; i++) {
      const k = i / 8
      const line = [
        p(0.15, -0.95),
        p(2.3, 0.22 - k * 0.9),
        p(3.28 + 1.6 * k, 3.54 - 2.7 * k),
        p(5.3 + 2.55 * k, 6.62 - 4.9 * k),
        p(7.5 + 1.5 * k, 7.17 - 5.7 * k),
      ]
      f.arc(i % 2 ? teal : brass, line, [0.105, 0.18, 0.38, 0.245, 0.016], 20, 8)
      f.arc(
        i % 3 ? gold : ivory,
        line.map(([x, y, z]) => [x, y + 0.075, z - 0.19]),
        [0.024, 0.061, 0.092, 0.058, 0.012],
        20,
        6,
      )
    }
    f.arc(
      cyan,
      [p(0, -0.8, -0.4), p(2, 0.18, -0.4), p(3.5, 3.94, -0.4), p(6.6, 6.95, -0.4)],
      [0.062, 0.104, 0.081, 0.017],
    )
  }
  // Enamel bust with a swept crown and overlapping breast plates.
  const bird = (x, h, d) => [-145.5 + x, 14.5 + h, 82.86 - d]
  f.oval(dark, bird(0, 0.29, 0), 1.04, 1.92, 0.93)
  f.oval(teal, bird(0, 1.87, 0.33), 0.79, 0.78, 0.85)
  for (const s of sides) {
    const at = (x, h, d) => bird(s * x, h, d)
    for (let i = 0; i < 6; i++) {
      const t = i * 0.26
      f.arc(
        i % 2 ? teal : brass,
        [
          at(0.01, 0.85 - t, 0.96),
          at(0.56, 1.07 - t, 0.83),
          at(0.94, 1.25 - t, 0.48),
          at(1.42 + 0.2 * t, 1.54 - t, -0.21),
        ],
        [0.14, 0.186, 0.17, 0.013],
        16,
        7,
      )
      f.arc(
        i === 1 ? cyan : gold,
        [
          at(0.01, 0.91 - t, 1.09),
          at(0.56, 1.13 - t, 0.96),
          at(0.98, 1.32 - t, 0.59),
          at(1.36 + 0.2 * t, 1.53 - t, -0.13),
        ],
        [0.043, 0.056, 0.055, 0.01],
      )
    }
    for (let i = 0; i < 5; i++) {
      const t = i / 4
      const vane = [
        at(0.11 + t * 0.46, 2.4 - 0.17 * t, 0.7),
        at(0.22 + t * 0.65, 2.68 - 0.45 * t, 0.03),
        at(0.39 + t * 0.89, 3.24 - 0.97 * t, -0.71),
        at(0.6 + t * 1.16, 4.1 - 1.66 * t, -1.47 - 0.43 * t),
      ]
      f.arc(i % 2 ? teal : brass, vane, [0.118, 0.205, 0.157, 0.012], 16, 7)
      f.arc(
        i === 0 ? ivory : gold,
        vane.map(([x, y, z]) => [x, y + 0.12, z - 0.044]),
        [0.024, 0.071, 0.047, 0.006],
      )
    }
    f.oval(dark, at(0.59, 1.96, 0.81), 0.268, 0.252, 0.39)
    f.oval(cyan, at(0.66, 1.98, 0.87), 0.223, 0.116, 0.27)
    f.oval(dark, at(0.85, 1.98, 0.87), 0.042, 0.103, 0.071)
    f.arc(
      gold,
      [at(0.04, 1.88, 1.34), at(0.44, 2.14, 1.13), at(0.85, 2.26, 0.78), at(1.24, 2.62, -0.13)],
      [0.075, 0.132, 0.095, 0.006],
    )
    f.arc(
      brass,
      [at(0.32, 1.67, 1.13), at(0.72, 1.74, 1), at(0.81, 1.82, 0.5), at(0.98, 1.48, -0.58)],
      [0.064, 0.091, 0.088, 0.006],
    )
    for (let i = 0; i < 3; i++) {
      const y = 1.6 - 0.17 * i
      f.arc(
        i === 1 ? cyan : gold,
        [at(0.36, y, 0.98), at(0.69, y - 0.1, 0.68), at(0.77, y - 0.29, 0.38), at(0.9, y - 0.34, -0.47)],
        [0.03, 0.059, 0.052, 0.006],
      )
    }
  }
  f.arc(
    brass,
    [bird(0, 1.79, 0.96), bird(0, 1.77, 1.38), bird(0, 1.67, 1.84), bird(0, 1.47, 1.94)],
    [0.36, 0.222, 0.102, 0.017],
    18,
    9,
  )
  f.arc(
    gold,
    [bird(0, 2.43, 0.93), bird(0, 2.18, 1.2), bird(0, 1.89, 1.55), bird(0, 1.71, 1.88), bird(0, 1.49, 1.96)],
    [0.09, 0.16, 0.11, 0.057, 0.008],
    18,
    8,
  )
  f.oval(cyan, bird(0, 2.38, 1.01), 0.076, 0.181, 0.113)
  f.oval(brass, bird(0, 0.67, 1.07), 0.257, 0.61, 0.143)
  f.oval(cyan, bird(0, 0.7, 1.18), 0.13, 0.395, 0.083)
  f.finish(0)
  const flight = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0xffe7a5 }),
    56,
  )
  group.add(flight)
  flight.frustumCulled = false
  const pose = new T.Object3D()
  moving.push((time, g) => {
    flight.visible = g.p.y > 7 && Math.hypot(g.p.x + 118, g.p.z - 88) < 58
    if (!flight.visible) return
    const reverse = g.journey.slingRide?.gull ? g.journey.slingRide.target === a : g.p.z < 88
    let k = 0
    for (let i = 0; i < 28; i++) {
      const t = ((i + time * 15) % 28) / 28,
        u = reverse ? 1 - t : t
      const h = 14 * 1.24 ** 2 * u * (1 - u)
      const scale = 0.035 + 0.048 * Math.sin(Math.PI * u)
      for (const s of sides) {
        const v = s * (1.9 + 0.38 * Math.sin(Math.PI * u))
        pose.position.set(
          a.x + dx * u * length - dz * v,
          a.y + (b.y - a.y) * u + h + 0.13,
          a.z + dz * u * length + dx * v,
        )
        pose.rotation.set(
          -Math.atan2(b.y - a.y + 14 * 1.24 ** 2 * (1 - 2 * u), length),
          Math.atan2(dx, dz),
          0,
          'YXZ',
        )
        pose.scale.set(scale, scale, scale * 3.1)
        pose.updateMatrix()
        flight.setMatrixAt(k++, pose.matrix)
      }
    }
    flight.instanceMatrix.needsUpdate = true
  })
  flight.userData.release = () => {
    flight.dispose()
    flight.material.dispose()
    flight.geometry.dispose()
  }
}
