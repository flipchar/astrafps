import { forge } from './forge.js'
import * as T from 'three'
import { stone } from './finish.js'
import { sunBalconies } from './sunBalconies.js'
const { sin, cos, PI } = Math
const ink = 0x171427,
  plum = 0x462745,
  brass = 0xbb743c,
  gold = 0xffce81,
  fire = '#ff9639',
  light = '#e365ff'
export function corona(group, map, batch, moving) {
  sunBalconies(group, map, batch, moving)
  for (const b of map.spans.filter((b) => b.corona)) {
    if (b.pass) continue
    const f = batch(b.x, b.z),
      length = b.back ? b.w : b.d
    const p = (u, v, h = 0) => [b.x + (b.back ? u : v), b.h + h, b.z + (b.back ? v : u)]
    const slab = (c, u, v, h, w, d, y) => f.box(c, p(u, v, h), b.back ? w : d, y, b.back ? d : w)
    f.finish(0.64)
    const n = b.back ? 8 : 6,
      pitch = (2 * length) / n
    if (b.back) slab(ink, 0, 0, -0.48, 2 * length, 10, 0.84)
    else {
      const glass = new T.Mesh(
        new T.BoxGeometry(9.8, 0.1, 2 * length),
        new T.MeshBasicMaterial({ color: 0x9d73fe, transparent: true, opacity: 0.22, depthWrite: false }),
      )
      glass.position.set(b.x, b.h - 0.06, b.z)
      group.add(glass)
      slab(brass, 0, 0, -0.08, 2 * length, 0.18, 0.16)
      for (let i = 0; i <= n; i++) slab(brass, i * pitch - length, 0, -0.13, 0.14, 9.98, 0.24)
    }
    for (const s of [-1, 1]) {
      for (const [v, h, d, y, c] of [
        [4.83, -0.17, 0.34, 0.36, brass],
        [4.99, -0.48, 0.06, 0.085, light],
        [4.91, -0.82, 0.21, 0.17, brass],
        [3.62, 0.007, 0.065, 0.016, gold],
        [3.74, 0.007, 0.032, 0.016, brass],
      ]) {
        if (!b.back && h < -0.2) continue
        slab(c, 0, v * s, h, 2 * length, d, y)
      }
      for (let i = 0; i < n; i++) {
        const u = -length + pitch * (i + 0.5)
        if (b.back) slab(i % 2 ? plum : 0x38223d, u, s * 2.35, -0.032, pitch - 0.025, 4.66, 0.064)
        else {
          slab(ink, u, s * 4.18, -0.055, pitch - 0.025, 1.08, 0.105)
          for (const a of [-1, 1])
            f.rod(brass, p(u + a * pitch * 0.5, 0, -0.055), p(u, s * 3.65, -0.055), 0.065, 0.033, 6)
        }
        const q = (x, y) => p(u + x, s * 4.86, b.back ? y : y * 0.32)
        // Suspended fans taper towards the open ground lane.
        for (const a of [-1, 1]) {
          f.arc(
            brass,
            [q(a * pitch * 0.5, -0.83), q(a * 1.35, -1.05), q(a * 0.45, -1.89), q(0, -3.37)],
            [0.19, 0.14, 0.12, 0.021],
            7,
            5,
          )
          f.rod(gold, p(u + a * pitch * 0.46, 4.37 * s, 0.015), p(u, 3.8 * s, 0.015), 0.042, 0.016, 5)
          f.rod(brass, p(u + a * 0.61, 4.42 * s, 0.015), p(u, 4.01 * s, 0.015), 0.053, 0.028, 5)
        }
        f.rod(brass, q(0, -0.89), q(0, -2.62), b.back ? 0.44 : 0.2, 0.02, 6)
        f.oval(light, q(0, -2.46), 0.107, 0.3, 0.107)
        f.rod(fire, p(u, 4.04 * s, 0.025), p(u, 4.55 * s, 0.025), 0.12, 0.02, 5)
      }
    }
    if (!b.back) {
      for (const z of [-312, -334]) {
        for (const [r, c] of [
          [2.88, gold],
          [2.65, brass],
          [2.57, light],
          [1.45, brass],
        ])
          f.hoop(c, [b.x, 14.515, z], r, 0.036, PI / 2)
        for (let i = 0; i < 24; i++) {
          const a = (i * PI) / 12
          const ray = (r) => [b.x + cos(a) * r, 14.525, z + sin(a) * r]
          f.rod(i % 3 ? brass : gold, ray(2.5), ray(i % 3 ? 2.16 : 1.55), 0.095, 0.012, 5)
        }
      }
    }
  }
  const f = forge(stone, true)
  f.finish(0.84)
  f.oval(0x140b26, [0, 0, 0], 0.65, 0.65, 0.65)
  for (const [r, c] of [
    [0.64, fire],
    [0.74, gold],
    [1.04, brass],
  ])
    f.hoop(c, [0, 0, 0], r, 0.047)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16,
      pt = (r) => [cos(a) * r, sin(a) * r, 0]
    f.rod(i % 4 ? gold : fire, pt(0.8), pt(i % 4 ? 1.17 : 1.58), 0.075, 0.008, 6)
  }
  const star = f.mesh()
  group.add(star)
  moving.push((t, g) => {
    const d = Math.hypot(g.p.x, g.p.y - 18, g.p.z + 346)
    star.visible = !g.journey.corona && d < 125
    if (!star.visible) return
    star.position.set(0, 18 + 0.17 * sin(t * 3), -346)
    star.lookAt(g.p)
    star.rotateZ(t * 0.62)
  })
}
