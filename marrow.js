import * as T from 'three'
import { marrow } from './atlas.js'
import { glow, glowMaterial, PI, cos, sin } from './art.js'

const bone = 0xffe6bc,
  shade = 0xad7554,
  night = 0x17283a,
  gold = 0xf1ad48,
  brass = 0x9d5429,
  ice = '#49ffeb'
const sides = [-1, 1]
export function marrowBridge(group, map, batch, moving) {
  const { x, z, w, d, h, bottom } = map.spans.find((b) => b.marrow)
  const f = batch(x, z)
  f.finish(0.55)
  f.box(night, [x, (bottom + h) / 2, z], w * 2, h - bottom, d * 2)
  for (let i = 0; i < 24; i++) {
    const X = x - w + ((i + 0.5) * w) / 12
    f.box(i % 2 ? 0x5c5361 : 0x465269, [X, h - 0.054, z], w / 12 - 0.024, 0.13, 5.75)
    for (const s of sides) {
      const p = (u, v) => [X + v, h + 0.025, z + s * u]
      f.arc(
        i % 3 ? shade : gold,
        [p(0.12, 0.2), p(1, 0), p(2.03, -0.31), p(2.81, 0.18)],
        [0.032, 0.094, 0.069, 0.023],
        9,
        5,
      )
      if (i % 3 === 0) f.rod(ice, p(2.36, 0.1), p(2.36, 0.56), 0.052)
    }
  }
  for (const s of sides)
    for (const [u, y, r, c] of [
      [3, -0.48, 0.112, brass],
      [2.95, -0.22, 0.057, ice],
      [2.88, -0.04, 0.101, gold],
      [2.62, 0.02, 0.031, gold],
      [0.12, 0.03, 0.042, gold],
    ])
      f.rod(c, [x - w, h + y, z + s * u], [x + w, h + y, z + s * u], r)
  f.finish(0)
  for (const X of [-169, -162, -155]) {
    for (const s of sides) {
      const p = (u, v, t = 0) => [X + t, h + v, z + s * u]
      const arch = (t) => [p(3.35, -0.3, t), p(3.06, 2.1, t), p(3, 5.22, t), p(2.25, 7.11, t), p(0, 8.35, t)]
      f.arc(bone, arch(0), [0.47, 0.31, 0.43, 0.27, 0.12], 18, 9, 0.032)
      for (const a of sides) {
        f.arc(gold, arch(0.38 * a), [0.085, 0.06, 0.105, 0.065, 0.044], 16, 6)
        f.arc(
          ice,
          [p(2.85, 4, 0.34 * a), p(2.68, 5.95, 0.36 * a), p(1.7, 7.15, 0.34 * a), p(0, 7.85, 0.35 * a)],
          [0.026, 0.061, 0.02, 0.012],
          14,
          5,
        )
      }
      for (const y of [1, 4.35, 4.72]) f.hoop(brass, p(y < 2 ? 3.14 : 3.02, y), 0.51, 0.086, PI / 2, 0, 0, 12)
    }
    f.oval(gold, [X, h + 8.29, z], 0.41, 0.63, 0.61)
    f.oval(ice, [X, h + 8.27, z], 0.46, 0.43, 0.42)
  }
  const end = batch(-149, z)
  for (const s of sides) {
    const p = (u, v, q) => [-149 - u, v, z + q * s]
    for (let i = 0; i < 3; i++) {
      const q = 1.2 + i * 0.75
      end.arc(
        i === 1 ? gold : bone,
        [p(0.06, 6.27, q), p(1, 6.1, q), p(2.64, 5.55, q * 0.86), p(4.4, 3.8, q * 0.81)],
        [0.12, 0.21, 0.23, 0.49],
        16,
      )
    }
    end.arc(
      gold,
      [p(0, 6.55, 0), p(0, 6.47, 1.08), p(0, 6.75, 2.1), p(0, 6.77, 3)],
      [0.21, 0.114, 0.072, 0.041],
    )
    end.rod(brass, p(0, 6.31, 2.93), p(37, 6.31, 2.93), 0.095)
  }
  for (const [r, c] of [
    [0.62, gold],
    [0.42, ice],
  ])
    end.hoop(c, [-149, 6.12, z], r, 0.073, 0, PI / 2, 0, 24)
  end.oval(ice, [-149, 6.12, z], 0.11, 0.33, 0.14)
  // Root the arches above head height to leave the full lane clear.
  for (let i = 0; i < 4; i++) {
    const Z = -270 + i * 6.67,
      top = 16.7 + 1.4 * cos(i * 0.92)
    const rib = batch(-144, Z)
    for (const s of sides) {
      // Sweep the last rib onto the jamb beside the opening.
      const p = (u, y, v = 0) => [-144 + s * u, y, Z + v + (s < 0 && i === 3 ? (2.45 * u) / 9 : 0)]
      const start = s < 0 && i === 3 ? 11.1 : 5.25
      rib.oval(shade, p(9.14, start + 0.7), 1.04, 1.25, 1.08)
      for (const q of sides) {
        rib.arc(
          gold,
          [
            p(9.14, start - 1.6),
            p(8.42, start - 0.29, q * 0.82),
            p(8.21, start + 0.7, q * 1.08),
            p(8.6, start + 2, q * 0.94),
          ],
          [0.024, 0.09, 0.089, 0.03],
          13,
          6,
        )
      }
      rib.arc(
        bone,
        [p(9.9, start), p(8.43, start + 1.45), p(7.6, top - 3.68), p(5.15, top - 1.11), p(0, top)],
        [1, 0.77, 0.49, 0.37, 0.11],
        23,
        10,
        0.041,
      )
      rib.arc(
        shade,
        [
          p(9.92, start, -0.71),
          p(8.13, start + 2, -0.69),
          p(7.1, top - 3, -0.41),
          p(4, top - 0.69, -0.32),
          p(0, top, -0.14),
        ],
        [0.34, 0.235, 0.22, 0.11, 0.015],
        20,
        7,
      )
      if (start > 10) continue
      for (const y of [6.8, 7.22]) rib.hoop(gold, p(8.36, y), 0.93, 0.117, PI / 2, 0, 0.26 * s, 16)
      rib.arc(brass, [p(8.3, 7.22), p(6.7, 6.45), p(5.98, 5.66), p(5.95, 4.73)], [0.144, 0.1, 0.075, 0.04])
      const lamp = p(5.95, 4.22)
      rib.oval(ice, lamp, 0.26, 0.74, 0.26)
      for (const y of [3.7, 4.74]) rib.hoop(gold, p(5.95, y), 0.39, 0.051, PI / 2, 0, 0, 12)
      for (let j = 0; j < 6; j++) {
        const c = cos((j * PI) / 3),
          v = sin((j * PI) / 3)
        rib.arc(
          brass,
          [
            p(5.95 + c * 0.28, 3.57, v * 0.28),
            p(5.95 + c * 0.45, 4.17, v * 0.45),
            p(5.95 + c * 0.28, 4.88, v * 0.28),
          ],
          [0.038, 0.047, 0.03],
          7,
          5,
        )
      }
      for (const q of sides) {
        rib.rod(gold, p(5.95, 4.22 + q * 0.58), p(5.95, 4.22 + q * 1.14), 0.48, 0.014, 9)
      }
      glow(group, 0x1af7df, ...lamp, 4.4, 0.51)
    }
  }
  const { x: X, z: Z } = marrow
  const a = batch(X, Z)
  for (const [r, c] of [
    [2.19, gold],
    [2.07, ice],
    [1.68, brass],
  ])
    a.hoop(c, [X, 0.081, Z], r, 0.052, PI / 2, 0, 0, 40)
  for (const s of sides)
    for (let i = 0; i < 3; i++) {
      const u = X - 1.26 + i * 0.59
      a.arc(
        i === 0 ? ice : gold,
        [
          [u, 0.09, Z],
          [u + 0.59, 0.09, Z + s * 0.68],
          [u + 0.71, 0.09, Z + s * 1.18],
        ],
        [0.109, 0.078, 0.012],
        10,
        5,
      )
    }
  const count = 82
  const geo = new T.BufferGeometry(),
    pts = new Float32Array(count * 3)
  geo.setAttribute('position', new T.BufferAttribute(pts, 3))
  const mat = new T.PointsMaterial({
    map: glowMaterial(0xffffff).map,
    color: 0x5cfff5,
    size: 0.34,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const trail = new T.Points(geo, mat)
  trail.userData.release = () => mat.dispose()
  trail.position.set(X, 0, Z)
  trail.frustumCulled = false
  group.add(trail)
  moving.push((time, g) => {
    trail.visible = Math.hypot(g.p.x - X, g.p.z - Z) < 42
    if (!trail.visible) return
    for (let i = 0; i < count; i++) {
      const t = (time / marrow.duration + i * 0.618034) % 1,
        u = t * marrow.duration
      pts[3 * i] = (marrow.target.x - X) * t + 0.19 * sin(i + time * 5)
      pts[3 * i + 1] = t * h + 14 * u * (marrow.duration - u) + 0.28 + 0.18 * cos(i * 27)
      pts[3 * i + 2] = (i % 2 ? 1 : -1) * (1.56 + 0.21 * sin(time * 4 + i))
    }
    geo.attributes.position.needsUpdate = true
  })
}
