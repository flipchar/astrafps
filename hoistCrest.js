import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
const brass = 0xe7a857,
  dark = 0x291e2a,
  teal = 0x156469,
  copper = 0xac5130
const { PI, sin, cos } = Math
const sides = [-1, 1]
export function hoistPose(door, time) {
  if (!door.open) return 0
  if (door.openedAt < 0) return 1
  const t = Math.max(0, Math.min(1, (time - door.openedAt) / 1.21))
  return t * t * (3 - 2 * t) + 0.06 * sin(PI * t) ** 2
}
// Hollow, keeled bronze vanes. The two faces meet at a raised leading edge.
function vane(f, s, i) {
  const n = 10,
    L = 10.4 - 0.98 * i
  const pt = (t, w, d) => [
    s * (L * t + 0.26),
    0.8 + (2.32 - i * 1.03) * t + 1.42 * t ** 4 - 0.28 * i + w,
    d + 0.11 * i + 0.35 * sin(t * PI),
  ]
  const verts = [],
    ids = [],
    shaft = []
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      r = 0.012 + (0.86 - 0.042 * i) * (1 - t ** 3)
    const p = pt(t, 0, 0.4 * r)
    shaft.push(p)
    for (const a of [pt(t, r, 0), p, pt(t, -r, 0), pt(t, 0, -0.36 * r)]) verts.push(...a)
    if (j)
      for (let k = 0; k < 4; k++) {
        const a = 4 * (j - 1) + k,
          b = 4 * (j - 1) + ((k + 1) % 4)
        if (s > 0) ids.push(a, b, a + 4, b, b + 4, a + 4)
        else ids.push(a, a + 4, b, b, a + 4, b + 4)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(ids)
  geo.computeVertexNormals()
  f.add(geo, i % 2 ? copper : teal, [0, 0, 0])
  f.arc(brass, shaft, [0.138, 0.102, 0.056, 0.016], 10, 5)
  f.arc(
    '#ff8c28',
    shaft.slice(4, 9).map(([x, y, z]) => [x, y, z + 0.065]),
    [0.024, 0.075, 0.025],
    6,
    5,
  )
}
export function hoistCrest(group, map, batch, moving) {
  const door = map.doors.find((b) => b.x === 270 && b.mask === 4)
  const f = batch(270, 27),
    p = (x, y, d = 0) => [270 + x, 20.44 + y, 27.34 + d]
  f.finish(0.79)
  for (const s of sides) {
    f.arc(
      dark,
      [p(s * 15, -4, -1.7), p(s * 11, -2, -1.4), p(s * 6, 0, -0.94), p(0, 0, -0.86)],
      [0.72, 0.47, 0.36, 0.68],
    )
    f.arc(
      brass,
      [p(s * 14.8, -3.6, -1.7), p(s * 11, -1.5, -1.4), p(s * 6, 0.42, -0.94), p(0, 0.52, -0.86)],
      [0.16, 0.11, 0.08, 0.14],
    )
    f.rod(copper, p(s * 2, 0, -0.9), p(s * 1, 8.5, -1.8), 0.19, 0.13)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.6 + i * 0.44)
      f.arc(
        i % 2 ? brass : teal,
        [p(s * 0.57, 1, 1), p(x, 2.52, 0.62), p(x * 1.58, 6.6 - i * 0.69, -0.27)],
        [0.31, 0.45, 0.012],
        9,
        6,
      )
    }
    const wing = forge(stone)
    wing.finish(0.77)
    for (let i = 0; i < 6; i++) vane(wing, s, i)
    wing.arc(
      brass,
      [
        [0, 0.96, 0],
        [s * 3, 2.38, 0.2],
        [s * 7, 3.8, 0.26],
        [s * 11.16, 6.04, 0],
      ],
      [0.42, 0.3, 0.2, 0.018],
      15,
      7,
    )
    const mesh = wing.mesh()
    mesh.position.set(...p(s * 2, 0))
    group.add(mesh)
    moving.push((_, g) => {
      mesh.visible = (g.p.x - 270) ** 2 + (g.p.z - 27) ** 2 < 158 ** 2
      mesh.rotation.z = s * (-1.01 + hoistPose(door, g.time) * 0.94)
    })
  }
  f.rod(dark, p(0, 0, -1.35), p(0, 0, 1.08), 2.82, 2.66, 32)
  // The return route looks directly up into the back of the mechanism.
  const at = (a, r, d) => p(r * sin(a), r * cos(a), -d)
  f.rod(teal, p(0, 0, -1.33), p(0, 0, -1.52), 2.78, 2.56, 32)
  for (const [r, w, c] of [
    [2.69, 0.13, brass],
    [2.22, 0.09, copper],
    [2.03, 0.04, '#ff912a'],
    [0.93, 0.11, brass],
  ]) {
    f.hoop(c, p(0, 0, -1.56), r, w, 0, 0, 0, 32)
  }
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    f.rod(brass, at(a, 2.34, 1.54), at(a, 2.34, 1.7), 0.135, 0.098, 6)
    f.arc(
      brass,
      [at(a, 0.69, 1.75), at(a + 0.18, 1.31, 1.69), at(a + 0.56, 1.99, 1.57)],
      [0.21, 0.17, 0.025],
      7,
      5,
    )
  }
  f.rod(dark, p(0, 0, -1.5), p(0, 0, -1.95), 0.89, 0.71, 12)
  f.rod(brass, p(0, 0, -1.94), p(0, 0, -2.16), 0.58, 0.44, 8)
  f.hoop('#ffb338', p(0, 0, -1.99), 0.65, 0.056, 0, 0, 0, 20)
  for (const [r, t, c] of [
    [2.74, 0.22, brass],
    [2.46, 0.096, '#ff912a'],
    [2.26, 0.084, copper],
  ])
    f.hoop(c, p(0, 0, 1.12), r, t)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    f.rod(brass, p(sin(a) * 2.7, cos(a) * 2.7, 1), p(sin(a) * 3.25, cos(a) * 3.25, 1), 0.21, 0.13, 5)
  }
  for (const s of sides) {
    f.oval(teal, p(s * 0.78, 0.02, 1.17), 0.95, 1.36, 0.63)
    f.arc(
      brass,
      [p(s * 0.05, -0.21, 2.08), p(s * 0.94, 0.86, 1.9), p(s * 1.62, 1.2, 1.69), p(s * 2.28, 1.77, 1.32)],
      [0.26, 0.35, 0.23, 0.012],
      9,
      6,
    )
    f.rod('#ffdc82', p(s * 0.56, 0.03, 1.86), p(s * 1.44, 0.52, 1.71), 0.18, 0.094)
    f.arc(
      copper,
      [p(s * 1.44, 0.19, 1.5), p(s * 1.31, -0.85, 1.55), p(s * 0.31, -2.16, 1.24)],
      [0.27, 0.39, 0.042],
    )
  }
  f.arc(
    brass,
    [p(0, 0.37, 1.88), p(0, -0.56, 2.41), p(0, -1.52, 2.13), p(0, -2.25, 1.76)],
    [0.26, 0.66, 0.35, 0.012],
    10,
    6,
  )
  f.finish(0)
}
