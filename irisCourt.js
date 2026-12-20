import { elevation } from './layouts.js'
import { glow } from './art.js'
import { forge } from './forge.js'
import { stone } from './finish.js'
const { cos, sin, PI } = Math
const teal = 0x235263,
  brass = 0xe2974d,
  plum = 0x732f53,
  ink = 0x211c33
const nectar = '#ffb434',
  dew = '#3affff',
  pink = '#ff479d'
const sides = [-1, 1]

// Alternating concave leaves, with the underside and vein visible from the street.
function lantern(group, f, x, y, z, r, light) {
  const pt = (a, d, h) => [x + r * d * cos(a), y + r * h, z + r * d * sin(a)]
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5
    const h = i % 2 ? 0.94 : 1.41
    const point = (d, v, t = 0) => pt(a + t, d, v)
    f.arc(
      i % 2 ? teal : plum,
      [point(0.05, 0.01), point(0.35, 0.09), point(0.77, 0.48), point(1, h)],
      [r * 0.081, r * 0.192, r * 0.16, 0.01],
      10,
      6,
      0.16,
    )
    for (const s of sides)
      f.arc(
        brass,
        [point(0.04, -0.06), point(0.39, -0.06, s * 0.34), point(0.86, 0.43, s * 0.22), point(1, h)],
        [0.034, 0.082, 0.067, 0.01],
        9,
        5,
      )
    f.arc(
      light,
      [point(0.04, -0.06), point(0.42, -0.11), point(0.91, 0.42), point(1, h)],
      [0.04, 0.083, 0.045, 0.009],
      10,
      5,
    )
  }
  f.hoop(brass, [x, y, z], r * 0.29, 0.14, PI / 2)
  f.rod(light, [x, y, z], [x, y - r * 0.56, z], r * 0.196, 0.01, 8)
  glow(group, light, x, y - 0.3, z, r * 2.35, 0.43)
}

function heartSign(group, f, moving) {
  const lamp = forge(stone)
  const x = 231,
    y = 9.35,
    z = -322
  f.rod(brass, [x, y + 1.84, z], [x, 13, z], 0.085)
  f.rod(ink, [x, y, z - 0.19], [x, y, z + 0.19], 1.85, 1.85, 40)
  f.hoop(brass, [x, y, z], 1.89, 0.19)
  for (const s of sides) {
    const points = [
      [0, 0.38, 0.26],
      [0.53 * s, 0.91, 0.26],
      [1.04 * s, 0.61, 0.26],
      [0.98 * s, -0.12, 0.26],
      [0, -1.03, 0.26],
    ]
    lamp.arc('#ff422b', points, [0.14, 0.19, 0.19, 0.16, 0.11], 18, 7)
    for (let i = 0; i < 2; i++) {
      const a = 2.32 + i * 0.68
      lamp.rod('#ffe39e', [-a, 0.76 * s, 0.24], [-a - 0.66, 0, 0.24], 0.104, 0.137, 6)
    }
  }
  const sign = lamp.mesh()
  sign.position.set(x, y, z)
  group.add(sign)
  glow(sign, 0xff3519, 0, 0, 0.4, 4, 0.48)
  let owner, flask
  moving.push((t, g) => {
    if (owner !== g) {
      owner = g
      flask = g.loot.find((l) => l.type === 'hp' && !l.drop && l.pos.x === 216 && l.pos.z === -354)
    }
    sign.visible = flask?.wait <= 0 && g.p.z > z && g.p.distanceToSquared(sign.position) < 96 ** 2
    sign.scale.setScalar(1 + 0.045 * Math.pow(Math.max(0, cos(t * 6)), 4))
  })
}
export function irisCourt(group, batch, terrain, moving) {
  // The two parallel streets each carry a series of pointed vaults.
  for (const high of [false, true]) {
    const z = high ? -354 : -315,
      lit = high ? nectar : dew
    for (let i = 0; i < 5; i++) {
      const x = 206 + 16 * i
      const f = batch(x, z)
      const y = high ? 25 : 17.2
      const width = high ? 9 : 10.4
      for (const s of sides) {
        const p = (u, v, w = 0) => [x + w, y + v, z + s * u]
        for (const t of sides) {
          const path = [p(width, -4, 8 * t), p(width * 0.79, -3, 3 * t), p(width * 0.44, -1, t), p(0, 1)]
          f.arc(teal, path, [0.13, 0.53, 0.42, 0.23], 12, 7)
          f.arc(
            brass,
            path.map(([u, v, w]) => [u, v - 0.41, w]),
            [0.06, 0.12, 0.17, 0.061],
            12,
            5,
          )
          f.arc(
            lit,
            path.map(([u, v, w]) => [u, v - 0.55, w]),
            [0.01, 0.057, 0.062, 0.032],
            10,
            4,
          )
        }
        const corner = p(width, -4, 8)
        f.rod(ink, p(width, -4, -8), corner, 0.38, 0.38, 8)
        f.rod(brass, p(width, -4.36, -8), p(width, -4.36, 8), 0.085)
        f.rod(brass, p(0, 1, -8), p(0, 1, 8), 0.31)
        for (const t of sides) {
          const wing = [p(0, 1), p(4, 0.5, 3 * t), p(8, -0.4, 6 * t), p(width, -4, 8 * t)]
          f.arc(brass, wing, [0.22, 0.19, 0.23, 0.18])
          f.arc(
            lit,
            wing.map(([u, v, w]) => [u, v + 0.18, w]),
            [0.06, 0.056, 0.05, 0.01],
          )
        }
        if (i === 4) f.arc(brass, [corner, p(width * 0.73, -1, 8), p(0, 1, 8)], [0.33, 0.44, 0.28])
      }
      f.rod(brass, [x, y + 1, z], [x, y - 3, z], 0.085)
      lantern(group, f, x, y - 3.1, z, 2.1, lit)
      // Tapered brass inlays all point to the beacon.
      for (const s of sides) {
        const at = (d, u) => [x + d, elevation(terrain, x + d, z + s * u) + 0.094, z + s * u]
        for (let j = 0; j < 3; j++) {
          const a = j * 1.04
          f.arc(brass, [at(a, 5.1), at(a - 0.77, 4.2), at(a, 3)], [0.03, 0.115, 0.01], 6, 5)
          f.rod(lit, at(a, 5.1), at(a - 0.8, 4.2), 0.045, 0.074, 5)
        }
      }
    }
  }
  const f = batch(231, -330)
  heartSign(group, f, moving)
  // Tie the trusses into masonry on both sides of the break.
  for (const x of [198, 214, 230, 246, 262, 278]) {
    f.arc(
      teal,
      [
        [x, 9, -300],
        [x, 13.2, -304.6],
        [x, 18.2, -315],
        [x, 13.2, -325.4],
      ],
      [0.16, 0.5, 0.38, 0.43],
    )
    f.arc(
      teal,
      [
        [x, 11, -366],
        [x, 21, -363],
        [x, 26, -354],
        [x, 21, -345],
      ],
      [0.2, 0.53, 0.42, 0.49],
    )
  }
  for (const x of [214, 246, 278])
    f.arc(
      teal,
      [
        [x, 13.2, -325.4],
        [x, 15, -331],
        [x, 20, -339],
        [x, 21, -345],
      ],
      [0.48, 0.53, 0.32, 0.49],
    )
  for (const x of [222, 240]) {
    f.arc(
      brass,
      [
        [x, 10, -323],
        [x, 17, -331],
        [x, 20, -339],
        [x, 21, -345],
      ],
      [0.14, 0.36, 0.25, 0.35],
    )
  }
  for (const [z, y] of [
    [-322, 14],
    [-333, 18],
    [-344, 23],
  ]) {
    for (const s of sides) {
      const p = (x, h, d = 0) => [231 + s * x, y + h, z + d]
      for (const t of sides) {
        const arc = [p(9, -7, z === -322 ? -4 : 1.8 * t), p(5.31, -3, t), p(2.2, -0.63, 0.43 * t), p(0, 1.11)]
        f.arc(ink, arc, [0.28, 0.65, 0.31, 0.06])
        f.arc(
          brass,
          arc.map(([x, y, z]) => [x - s * 0.5, y - 0.1, z]),
          [0.04, 0.12, 0.09, 0.014],
        )
        f.arc(
          pink,
          arc.map(([x, y, z]) => [x - s * 0.61, y - 0.21, z]),
          [0.012, 0.063, 0.071, 0.016],
        )
      }
    }
    lantern(group, f, 231, y - 0.46, z, 3.8, pink)
  }
  for (const s of sides)
    for (let i = 0; i <= 10; i++) {
      const z = -326 - i * 2.18
      const pt = (u, d) => [231 + s * u, elevation(terrain, 231, z + d) + 0.072, z + d]
      f.arc(i % 2 ? brass : pink, [pt(5.6, 0), pt(4.79, -0.56), pt(4.4, -1.47)], [0.03, 0.104, 0.005], 7, 5)
    }
}
