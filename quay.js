import { forge } from './forge.js'
import { stone } from './finish.js'
import { skywalk, halo } from './atlas.js'
import { crossings } from './crossings.js'
import { aeolian } from './aeolian.js'
import { firebirdWalk } from './firebird.js'
import { PI, sin, cos, glow } from './art.js'

const bronze = 0xac6233,
  gold = 0xd6a457,
  teal = 0x346464,
  dark = 0x292335,
  ivory = 0xbeb394
const sun = '#ffce4d',
  aqua = '#4effed',
  sides = [-1, 1]
function launchHalo(group, moving, x, i) {
  const f = forge(stone)
  f.finish(0.7)
  for (const [r, t, c] of [
    [3.71, 0.075, aqua],
    [3.93, 0.19, bronze],
    [4.13, 0.052, sun],
  ])
    f.hoop(c, [0, 0, 0], r, t)
  for (let j = 0; j < 36; j++) {
    const a = (j * PI) / 18
    const pt = (r, z = 0) => [cos(a) * r, sin(a) * r, z]
    f.rod(j % 3 ? gold : sun, pt(3.83, 0.16), pt(j % 3 ? 4.28 : 4.63, 0.19), j % 3 ? 0.082 : 0.15, 0.013, 5)
  }
  for (const s of sides)
    for (let j = 0; j < 6; j++) {
      const pt = (r, h, z) => [s * r, h, z]
      const tip = pt(6 + j * 0.92, -1.32 + j * 1.03, -0.5)
      f.arc(
        j % 2 ? teal : bronze,
        [pt(3.62, -1.7 + j * 0.55, 0), pt(4.86, -2 + j * 0.81, 0.38), tip],
        [0.28, 0.45, 0.008],
        11,
        6,
      )
      f.arc(
        j % 2 ? gold : aqua,
        [pt(3.84, -1.68 + j * 0.55, 0.26), pt(4.86, -2 + j * 0.81, 0.82), tip],
        [0.08, 0.09, 0.006],
        10,
        5,
      )
    }
  const ring = f.mesh()
  ring.position.set(x, halo.y, halo.z)
  group.add(ring)
  const crest = forge(stone)
  for (const s of sides) {
    const pts = [
      [0, 1.08, 0],
      [s * 1.21, 0.69, 0],
      [s * 0.96, -0.54, 0],
      [0, -1.36, 0],
    ]
    crest.arc(aqua, pts, [0.12, 0.18, 0.17, 0.055], 11, 7)
    crest.rod(gold, [s * 0.76, 0.43, 0], [0, -0.8, 0], 0.17, 0.04, 5)
  }
  const shield = crest.mesh()
  shield.position.copy(ring.position)
  glow(shield, 0x1af7df, 0, 0, 0.24, 7, 0.6)
  group.add(shield)
  const mark = forge(stone)
  for (const s of sides)
    for (const y of [0, 0.57]) {
      mark.rod(aqua, [s * 0.97, y - 0.42, 0], [0, y + 0.15, 0], 0.124, 0.061)
    }
  const arrow = mark.mesh()
  group.add(arrow)
  moving.push((t, g) => {
    const lift = g.lifts[i]
    const d = Math.hypot(g.p.x - x, g.p.z - halo.z, g.p.y - halo.y)
    ring.visible = !(g.journey.halos & (1 << i)) && d < 105
    shield.visible = ring.visible && d > 8
    if (shield.visible) {
      shield.position.y = halo.y + 0.19 * sin(3 * t)
      shield.scale.setScalar(Math.min(1, (d - 8) / 5))
      shield.rotation.y = 0.39 * sin(t * 2)
    }
    arrow.visible = lift.ride && g.ground && g.time - lift.start < 0.69 && ring.visible
    if (arrow.visible) {
      arrow.position.set(x, 13.2 + 0.65 * sin(17 * (g.time - lift.start)), 126.35)
      arrow.scale.setScalar(Math.min(1, Math.max(0, (13 - g.p.y) * 0.4)))
    }
  })
}
export function quay(group, map, batch, moving) {
  crossings(group, map, batch, moving)
  const { h, z: cross } = skywalk
  aeolian(group, batch, moving)
  firebirdWalk(group, map, batch, moving)
  for (const b of map.spans.filter((b) => b.walk && !b.harp && !b.firebird && !b.rainrunner)) {
    const f = batch(b.x, b.z)
    const across = b.w > b.d,
      length = Math.max(b.w, b.d)
    const pos = (u, y, v) => [b.x + (across ? u : v), y, b.z + (across ? v : u)]
    function box(c, u, y, v, w, dy, d) {
      f.box(c, pos(u, y, v), across ? w : d, dy, across ? d : w)
    }
    box(dark, 0, h - 0.51, 0, 2 * length, 0.98, 10)
    f.finish(0.52)
    const n = Math.floor(length)
    for (let j = 0; j < n; j++) {
      const u = -length + 1 + j * 2
      box(b.wing ? (b.x < 0 ? 0x164348 : 0x492b2b) : j % 4 ? teal : bronze, u, h, 0, 1.971, 0.058, 9.94)
      for (const s of sides) {
        box(dark, u, h + 0.04, s * 3.86, 1.92, 0.043, 1.34)
        if (j % 3 === 0) box(sun, u, h + 0.076, s * 3.86, 0.19, 0.037, 0.61)
      }
    }
    for (const s of sides) {
      for (const v of [3.05, 4.61, 4.96]) {
        box(gold, 0, h + 0.047, v * s, 2 * length, 0.081, 0.099)
      }
      box(bronze, 0, h - 0.85, 5 * s, 2 * length, 0.26, 0.27)
      box(sun, 0, h - 0.56, 5.03 * s, 2 * length, 0.075, 0.08)
      for (let i = -length + 2; i < length; i += 4) {
        const pt = (a, y) => pos(i + a, y, 5 * s)
        f.arc(
          gold,
          [pt(-2, h - 0.81), pt(-1.6, h - 1.42), pt(0, h - 2), pt(1.6, h - 1.42), pt(2, h - 0.81)],
          [0.12, 0.123, 0.16, 0.12, 0.1],
          9,
          5,
        )
        f.rod(teal, pt(0, h - 0.79), pt(0, h - 2.37), 0.31, 0.068)
        f.rod(sun, pt(0, h - 1.93), pt(0, h - 2.7), 0.12, 0.003)
      }
    }
    f.finish(0)
  }
  for (const [i, lift] of map.lifts.entries()) {
    const { x, z } = lift
    launchHalo(group, moving, x, i)
    const f = batch(x, z)
    const deck = forge(stone)
    // Light rises through the open frame. The amber tracks show the stop height.
    for (const s of sides) {
      const u = x + s * 5.92
      f.rod(dark, [u, 0, z], [u, 28, z], 0.97, 0.59, 10)
      for (const y of [0.6, 2.1, h - 1.3, h, 24, 27.6]) {
        f.rod(bronze, [u, y - 0.34, z], [u, y + 0.26, z], 1.13, 0.97, 10)
      }
      f.rod(teal, [u, 27.7, z], [u, 34, z], 0.91, 0)
      f.rod(aqua, [u, 1, z + 0.96], [u, 24, z + 0.72], 0.111, 0.055)
      f.rod(gold, [u - s * 0.98, 0, z], [u - s * 0.98, 23, z], 0.13)
      f.arc(
        gold,
        [
          [u, 21, z],
          [u, 25, z],
          [x + s * 4, 28, z],
          [x, 30.4, z],
        ],
        [0.44, 0.37, 0.31, 0.16],
        16,
      )
      for (let j = 0; j < 7; j++) {
        const tip = x + s * (6.43 + 1.14 * j)
        f.arc(
          j % 2 ? teal : bronze,
          [
            [u, 17 + j * 0.91, z],
            [u + s * 2, 16 + j * 1.1, z],
            [tip, 19 + j * 1.94, z],
            [tip + s * 0.67, 22 + j * 1.87, z],
          ],
          [0.32, 0.55, 0.39, 0.01],
          10,
          7,
        )
      }
    }
    // The sign hangs just outside the platform, folding away on approach.
    const sign = forge(stone)
    sign.finish(0.75)
    sign.hoop(gold, [0, 0, 0], 3.54, 0.18)
    sign.hoop(aqua, [0, 0, 0], 3.35, 0.065)
    sign.hoop(bronze, [0, 0, 0], 2.96, 0.14)
    sign.rod(teal, [0, 0, -0.31], [0, 0, -0.18], 3.37, 3.37, 32)
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16,
        pt = (r) => [r * cos(a), r * sin(a), 0.04]
      sign.rod(i % 4 ? gold : sun, pt(3), pt(i % 4 ? 3.5 : 4.15), 0.13, 0.021, 5)
    }
    for (const s of sides) {
      sign.rod(aqua, [s * 2.44, -0.42, 0], [0, 1.96, 0], 0.31, 0.23)
      sign.rod(aqua, [s * 2.16, -1.89, 0], [0, 0.25, 0], 0.21, 0.17)
    }
    const badge = sign.mesh()
    glow(badge, 0x33ffee, 0, 0, 0.61, 10, 0.53)
    badge.rotation.y = -Math.sign(x) * 0.63
    group.add(badge)
    moving.push((t, g) => {
      badge.position.set(x, 7.15 + 0.37 * sin(t * 2.6), z - 2)
      const r = Math.hypot(g.p.x - x, g.p.z - z)
      badge.visible = r > 7 && g.p.z > z && g.p.y < 11
      badge.scale.setScalar(0.61 * Math.min(1, Math.max(0, (r - 7) / 7)))
    })
    deck.box(teal, [0, -0.17, 0], 9.98, 0.37, 15.96)
    for (const s of sides) {
      deck.box(aqua, [0, 0.041, s * 7.84], 9.9, 0.083, 0.18)
      deck.box(aqua, [4.87 * s, 0.041, 0], 0.18, 0.083, 15.9)
      for (let j = 0; j < 8; j++) deck.box(bronze, [s * 4.29, 0.032, j * 2 - 7], 0.72, 0.071, 1.77)
    }
    for (const r of [2.67, 3.54, 3.8]) deck.hoop(r === 3.54 ? gold : aqua, [0, 0.044, 0], r, 0.089, PI / 2)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      deck.rod(gold, [cos(a) * 2.65, 0.072, sin(a) * 2.65], [cos(a) * 3.54, 0.072, sin(a) * 3.54], 0.071)
    }
    const platform = deck.mesh()
    group.add(platform)
    moving.push((t, g) => platform.position.set(x, g.lifts[i].h, z))
  }
  // The distant corona marks the upper route. Collapse it before the
  // player reaches the pickup so that the reticle stays clear.
  const star = forge(stone)
  star.oval('#fff19c', [0, 0, 0], 0.48)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    const point = (r, b = 0) => [cos(a + b) * r, sin(a + b) * r, 0]
    for (const s of sides) star.rod(sun, point(0.68, 0.36 * s), point(j % 2 ? 1.26 : 1.75), 0.101, 0.01)
  }
  for (let r of [0.6, 0.83]) star.hoop(gold, [0, 0, 0], r, 0.075)
  const token = star.mesh()
  glow(token, 0xffae14, 0, 0, 0.06, 5.14, 0.83)
  group.add(token)
  const rays = forge(stone)
  rays.finish(0.8)
  for (const r of [2.4, 2.77, 3.54]) rays.hoop(r === 2.77 ? sun : gold, [0, 0, 0], r, 0.079)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    const pos = (r, b = 0) => [cos(a + b) * r, sin(a + b) * r, 0]
    rays.arc(
      i % 2 ? gold : sun,
      [pos(2.42), pos(3.2, 0.12), pos(i % 3 ? 4.05 : 5.52, 0.15)],
      [0.081, 0.17, 0.002],
      9,
      5,
    )
  }
  const corona = rays.mesh()
  glow(corona, 0xff950d, 0, 0, 0, 16, 0.47)
  group.add(corona)
  moving.push((t, g) => {
    token.visible = !g.journey.claimedSun
    const distance = Math.hypot(g.p.x, g.p.z - cross)
    const far = Math.min(1, Math.max(0, (distance - 9) / 28))
    token.position.set(0, h + 2.16 + 3.4 * far + 0.25 * sin(t * 3), cross)
    token.rotation.set(0, Math.atan2(g.p.x, g.p.z - cross), t * 0.72)
    token.scale.setScalar(1 + far * 0.35)
    corona.visible = token.visible && far > 0.17
    corona.position.copy(token.position)
    corona.scale.setScalar(far)
    corona.rotation.set(0, token.rotation.y, -t * 0.36, 'YXZ')
  })
  const f = batch(0, cross)
  for (const r of [2.21, 2.7, 3.06]) f.hoop(r === 2.7 ? sun : gold, [0, h + 0.09, cross], r, 0.05, PI / 2)
  for (const s of sides) {
    for (const z of [56, 78, 101, 121]) {
      for (const q of sides) {
        const x = 30 * s + q * 5.62
        f.rod(dark, [x, 0, z], [x, h - 1, z], 0.89, 0.57, 9)
        if (z !== 121) {
          const lane = 30 * s
          f.rod(teal, [x, h - 1, z], [x, h + 12, z], 0.74, 0.4, 10)
          f.rod(bronze, [x, h + 12, z], [x, h + 16, z], 0.54, 0)
          for (const y of [h, h + 0.7, h + 6.6, h + 9, h + 11.8])
            f.rod(gold, [x, y, z], [x, y + 0.19, z], 0.79, 0.73)
          for (const k of sides)
            f.rod(bronze, [x + 0.41 * k, h + 0.5, z + 0.49], [x + 0.28 * k, h + 9, z + 0.43], 0.097, 0.064)
          const arch = [
            [x, h + 6.6, z],
            [x - q * 0.46, h + 9.3, z],
            [lane + q * 3.1, h + 12.3, z],
            [lane, h + 13.54, z],
          ]
          f.arc(teal, arch, [0.57, 0.61, 0.41, 0.31])
          f.arc(
            gold,
            arch.map(([u, y, v]) => [u, y, v + 0.46]),
            [0.133, 0.16, 0.12, 0.064],
          )
          f.arc(
            sun,
            arch.map(([u, y, v]) => [u - q * 0.38, y - 0.39, v + 0.21]),
            [0.058, 0.061, 0.041, 0.016],
          )
          for (const k of sides) {
            f.arc(
              bronze,
              [
                [x, h + 7, z],
                [x + q * 0.5, h + 9, z + 1.6 * k],
                [x, h + 9.4, z + 3.1 * k],
              ],
              [0.16, 0.11, 0.015],
            )
          }
          if (q === s) {
            f.rod(dark, [lane, h + 13.6, z], [lane, h + 10.06, z], 0.061)
            f.hoop(gold, [lane, h + 9.1, z], 1.21, 0.12)
            f.oval(sun, [lane, h + 9.1, z], 0.32, 0.81, 0.32)
            glow(group, 0xff8826, lane, h + 9.1, z, 6, 0.46)
          }
        }
        for (const y of [0.6, h - 2.2, h - 0.92])
          f.rod(bronze, [x, y - 0.21, z], [x, y + 0.21, z], 1.18, 0.89)
        f.arc(
          ivory,
          [
            [x, h - 6, z],
            [x, h - 3, z],
            [x - q * 2, h - 1.67, z],
            [x - q * 5, h - 1, z],
          ],
          [0.51, 0.64, 0.52, 0.34],
        )
      }
    }
  }
}
