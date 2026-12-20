import { forge } from './forge.js'
import { stone } from './finish.js'
import { wheelhouse as hub, wings, solarRing } from './atlas.js'
import { sin, cos, PI, glow } from './art.js'

const bronze = 0xb2763c,
  bright = 0xffd686,
  blue = 0x18546a,
  iron = 0x252135,
  sea = '#65ffec',
  ice = '#abf8ff'
const sides = [-1, 1]
export function tailrace(group, map, batch, moving) {
  const { x, z, y } = hub
  const arch = batch(x, z)
  // Each independently pivoted paddle stays level as the spoke turns.
  const f = forge(stone)
  f.finish(0.73)
  f.rod(bronze, [0, -0.17, -8.4], [0, -0.17, -3.15], 0.32, 0.34, 12)
  for (const q of [-3.34, -3.61, -4.26]) f.hoop(bright, [0, -0.17, q], 0.45, 0.09)
  for (let i = -5; i <= 5; i++) {
    f.box(i % 2 ? blue : iron, [i * 0.61, -0.17, 0], 0.57, 0.34, 7.04)
    f.box(bronze, [i * 0.61, -0.015, 0], 0.064, 0.05, 6.99)
  }
  for (const s of sides) {
    for (const c of [-0.4, -0.146]) {
      f.box(c === -0.4 ? bronze : sea, [s * 3.35, c, 0], 0.12, 0.15, 7.12)
      f.box(c === -0.4 ? bronze : sea, [0, c, s * 3.53], 6.78, 0.15, 0.13)
    }
    for (const a of [-0.8, 0.56]) {
      f.rod(sea, [a + 1, 0.04, s * 1.17], [a - 0.32, 0.04, 0], 0.095, 0.13)
    }
    f.rod(bronze, [0, -0.39, -3.43], [s * 3.12, -0.33, 2.77], 0.16, 0.11)
  }
  const base = f.mesh()
  // Mark the boarding circle from either approach, clear it for riders.
  const boarding = forge(stone)
  for (const s of sides) {
    for (let n = 0; n < 3; n++) {
      const y = n * 0.52
      boarding.rod(sea, [s * 0.92, y, 0], [0, y + 0.42, 0], 0.083, 0.113)
    }
  }
  const arrows = boarding.mesh()
  group.add(arrows)
  moving.push((time, g) => {
    const r = Math.hypot(g.p.x - x, g.p.z - z)
    arrows.visible = !g.riding && !g.journey.wings && r < 33 && r > 2.8 && g.p.y < 8
    if (!arrows.visible) return
    arrows.position.set(x, 1.04 + 0.31 * sin(time * 5), z)
    arrows.rotation.y = Math.atan2(g.p.x - x, g.p.z - z)
    arrows.scale.setScalar(Math.min(1.3, (r - 2.8) * 0.44))
  })
  for (let i = 0; i < hub.count; i++) {
    const carriage = base.clone()
    group.add(carriage)
    moving.push((t, g) => {
      const b = g.paddles[i]
      carriage.position.set(b.x, b.h, b.z)
      carriage.visible = carriage.position.distanceToSquared(g.p) < 140 * 140
    })
  }
  for (const r of [2.4, 2.87, 3.91]) arch.hoop(r === 2.87 ? bronze : sea, [x, 0.077, z], r, 0.079, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    arch.rod(
      bright,
      [x + 3 * cos(a), 0.066, z + 3 * sin(a)],
      [x + 3.89 * cos(a), 0.066, z + 3.89 * sin(a)],
      0.074,
    )
  }
  // Verdigris arches and a crown of gilded feathers over the axle.
  for (const s of sides) {
    const u = x + s * 13.8
    const pt = (a, h, d = 0) => [x + s * a, h, z - 6 + d]
    arch.rod(blue, [u, -1, z - 6], [u, 28, z - 6], 1.21, 0.66, 9)
    for (const h of [1, 8, 11, 21, 24, 28])
      arch.rod(bronze, pt(13.8, h - 0.31), pt(13.8, h + 0.11), 1.26, 1.19, 9)
    arch.rod(sea, pt(13.8, 2, 1.1), pt(13.8, 20, 0.96), 0.11, 0.043)
    arch.arc(blue, [pt(13.8, 14), pt(12.6, 22), pt(7.5, 26), pt(0, 29)], [0.97, 1.1, 0.74, 0.57], 24)
    arch.arc(
      sea,
      [pt(13.8, 14, 0.91), pt(12.6, 22, 1.1), pt(7.5, 26, 0.76), pt(0, 29, 0.55)],
      [0.088, 0.131, 0.079, 0.023],
      24,
    )
    for (let j = 0; j < 10; j++) {
      const a = 2 + j * 1.23
      arch.arc(
        j % 2 ? blue : bronze,
        [pt(0.4, 27), pt(a * 0.56, 28), pt(a, 31 - j * 0.19), pt(a * 1.16, 37 - j * 0.81)],
        [0.31, 0.53, 0.78, 0.01],
        16,
        8,
      )
      arch.rod(ice, pt(a, 31 - j * 0.19, 0.68), pt(a * 1.16, 37 - j * 0.81, 0.05), 0.072, 0.01)
    }
  }
  arch.hoop(bronze, [x, 29, z - 4.9], 3.54, 0.33)
  arch.hoop(sea, [x, 29, z - 4.6], 3.23, 0.081)
  arch.oval(blue, [x, 29, z - 4.91], 3.26, 3.26, 0.51)
  for (const s of sides) arch.rod(sea, [x + 1, 29 + s * 1.91, z - 4.26], [x - 1.42, 29, z - 4.26], 0.29)
  glow(group, 0x24ffee, x, 29, z - 4, 9, 0.53)
  // The gallery turns into the Archive. Slots in the decking let light through.
  const lip = batch(-192, 144)
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const a = -192.35 - i * 0.54
      lip.rod(
        i % 2 ? bronze : sea,
        [a, 14.57, 144 + s * 4.4],
        [a - 0.85, 14.57, 144 + s * 2.35],
        0.105,
        0.023,
      )
    }
    for (let i = 0; i < 3; i++) {
      const a = -193.8 - i * 1.14
      lip.rod(ice, [a, 14.59, 144 + s * 1.19], [a - 0.72, 14.59, 144], 0.064, 0.115)
    }
  }
  for (const b of map.spans.filter((b) => b.tailrace)) {
    const f = batch(b.x, b.z),
      across = b.w > b.d,
      length = Math.max(b.w, b.d),
      half = Math.min(b.w, b.d)
    const pos = (u, h, v) => [b.x + (across ? u : v), b.h + h, b.z + (across ? v : u)]
    for (let j = -length + 0.5; j < length; j++) {
      f.box(blue, pos(j, -0.32, 0), across ? 0.964 : 2 * half, 0.64, across ? 2 * half : 0.964)
      for (const s of sides)
        f.box(bronze, pos(j, 0.022, s * (half - 0.36)), across ? 0.94 : 0.48, 0.071, across ? 0.48 : 0.94)
    }
    for (const s of sides) {
      f.rod(bronze, pos(-length, -0.63, s * half), pos(length, -0.63, s * half), 0.26, 0.26)
      f.rod(sea, pos(-length, -0.17, s * half), pos(length, -0.17, s * half), 0.082, 0.082)
    }
  }
  for (const u of [-196, -210, -226, -238]) {
    for (const s of sides) {
      const Z = 144 + s * 5.45
      if (u === -226 && s === -1) continue
      arch.rod(blue, [u, 0, Z], [u, 15, Z], 0.92, 0.58)
      for (const h of [1.25, 10, 13.61]) arch.hoop(bronze, [u, h, Z], 0.92, 0.14, PI / 2)
      arch.arc(
        bronze,
        [
          [u, 8, Z],
          [u, 12, Z - s],
          [u, 13, Z - s * 3],
          [u, 14, 144],
        ],
        [0.44, 0.34, 0.29, 0.2],
      )
    }
  }
  // A dry penstock with a pair of counter-rotating pressure rings. Keep
  // the full 18 m channel clear even where the ramp meets the water.
  const run = batch(-222, 180)
  const polar = (u, a, r) => [u, 6.6 + r * cos(a), 180 + r * sin(a)]
  run.finish(0.71)
  for (let i = -16; i <= 16; i++) {
    const a = (i * PI) / 24
    run.box(i % 3 ? blue : iron, polar(-224, a, 12.95), 34, 0.63, 1.76, a)
    run.rod(bronze, polar(-242, a, 12.62), polar(-206, a, 12.62), 0.135)
    if (i % 4 === 0)
      run.rod(i % 8 === 0 ? sea : '#ffb059', polar(-242, a, 12.43), polar(-206, a, 12.43), 0.071)
  }
  for (let i = 0; i < 7; i++) {
    const u = -206 - 6 * i
    const rim = i === 0 || i === 6
    run.hoop(rim ? bronze : iron, [u, 6.6, 180], 12.31, 0.72, 0, PI / 2)
    run.hoop(rim ? sea : bright, [u, 6.6, 180], 11.62, 0.105, 0, PI / 2)
    for (const s of sides) run.hoop(bronze, [u + s * 0.71, 6.6, 180], 12.34, 0.18, 0, PI / 2)
    if (!rim) continue
    for (let j = -10; j <= 10; j++) {
      const a = (j * PI) / 20
      run.box(blue, polar(u, a, 13.3), 2.17, 2.4, 1.24, a)
      run.oval(bright, polar(u, a, 13.51), 1.22, 0.5, 0.5)
      run.rod(sea, polar(u, a, 13.5), polar(u, a, 15.2), 0.15, 0.011)
    }
  }
  const rotor = forge(stone)
  rotor.finish(0.8)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    const point = (b, r, d) => [d, r * cos(a + b), r * sin(a + b)]
    rotor.arc(
      bronze,
      [point(0, 12.6, -1.7), point(0.09, 11.86, -0.88), point(0.19, 11.69, 0.67), point(0.28, 12.55, 1.64)],
      [0.24, 0.5, 0.41, 0.13],
      9,
      5,
    )
    rotor.rod(i % 2 ? sea : '#ffb059', point(0.09, 11.36, -0.88), point(0.19, 11.28, 0.67), 0.081, 0.029)
  }
  const drum = rotor.mesh()
  for (const s of sides) {
    const obj = drum.clone()
    obj.position.set(-224 + s * 9, 6.6, 180)
    group.add(obj)
    moving.push((t, g) => {
      obj.visible = obj.position.distanceToSquared(g.p) < 10000
      obj.rotation.x = s * t * 0.63
    })
  }
  // A sequence of pointed arches marks the upper route to the Archive.
  for (const u of [-196, -203, -210, -217, -224, -238]) {
    const vault = batch(u, 144)
    for (const s of sides) {
      const pt = (h, w, d = 0) => [u + d, h, 144 + s * w]
      const path = (d) => [pt(14, 5.45, d), pt(19, 5.45, d), pt(22, 4.52, d), pt(26, 0, d)]
      vault.arc(blue, path(0), [0.55, 0.44, 0.77, 0.48], 16)
      for (const q of sides) vault.arc(bronze, path(0.42 * q), [0.13, 0.14, 0.41, 0.16], 16)
      for (const h of [15, 18, 19]) vault.hoop(bright, pt(h, 5.45), 0.58, 0.11, PI / 2)
      vault.arc(
        sea,
        [pt(15, 4.96), pt(19, 4.93), pt(21.54, 3.8), pt(25.4, 0)],
        [0.066, 0.062, 0.091, 0.032],
        16,
      )
      vault.rod(bronze, pt(22, 4), pt(18.4, 4), 0.065)
      vault.oval('#ffca68', pt(18.15, 4), 0.24, 0.57, 0.24)
      vault.rod(bronze, pt(17.68, 4), pt(17.21, 4), 0.31, 0)
    }
    vault.rod(bronze, [u, 25, 144], [u, 28.6, 144], 0.69, 0)
  }
  const turn = batch(-230, 144)
  for (const Z of [144, 140, 130, 122, 114]) {
    for (const s of sides) {
      turn.rod(bronze, [-230 + s * 1.6, 14.53, Z + 1], [-230, 14.53, Z - 0.4], 0.17)
      turn.rod(sea, [-230 + s * 1.6, 14.68, Z + 1], [-230, 14.68, Z - 0.4], 0.058)
    }
  }
  // The golden eye is just above the apex of a normal jump.
  const eye = forge(stone)
  eye.finish(0.84)
  const amber = '#ffbc43'
  eye.hoop(amber, [0, 0, 0], solarRing.radius, 0.088)
  eye.hoop(bronze, [0, 0, 0], 3.44, 0.26)
  eye.hoop(bright, [0, 0, 0], 3.78, 0.089)
  for (let i = 0; i < 36; i++) {
    const a = (PI * i) / 18
    const point = (r, b = 0, d = 0) => [r * cos(a + b), r * sin(a + b), d]
    eye.arc(
      i % 3 ? bright : bronze,
      [point(3.35), point(4, 0.05, 0.22), point(i % 3 ? 4.7 : 5.54, 0.18)],
      [0.12, 0.23, 0.004],
      8,
      5,
    )
    eye.oval(amber, point(3.42, 0, 0.26), 0.113)
  }
  eye.oval(amber, [0, 0, 0], 0.73)
  eye.hoop(bright, [0, 0, 0], 1.02, 0.079, 0.26)
  eye.hoop(amber, [0, 0, 0], 1.29, 0.04, -0.61)
  const target = eye.mesh()
  target.position.set(solarRing.x, solarRing.y, solarRing.z)
  glow(target, 0xff9832, 0, 0, 0.12, 6, 0.79)
  group.add(target)
  moving.push((t, g) => {
    target.visible = !g.journey.flight && !!g.journey.wings && target.position.distanceToSquared(g.p) < 14400
    target.rotation.z = 0.38 * t
  })
  const wing = forge(stone)
  wing.finish(0.77)
  wing.hoop(bright, [0, 0, 0], 0.72, 0.094)
  wing.oval(ice, [0, 0, 0], 0.37, 0.57, 0.37)
  for (const s of sides) {
    const pt = (u, h, v = 0) => [s * u, h, v]
    for (let j = 0; j < 6; j++) {
      const a = 3.28 - j * 0.36,
        h = 2.19 - j * 0.63
      wing.arc(
        j % 2 ? bronze : blue,
        [pt(0.27, -0.23), pt(a * 0.59, h * 0.6, -0.26), pt(a * 0.88, h * 0.85), pt(a, h, 0.39)],
        [0.12, 0.24, 0.14, 0.012],
      )
      wing.arc(
        sea,
        [pt(0.45, -0.12, 0.12), pt(a * 0.59, h * 0.6, 0.01), pt(a * 0.88, h * 0.85, 0.15), pt(a, h, 0.4)],
        [0.042, 0.057, 0.032, 0.01],
      )
    }
  }
  const token = wing.mesh()
  glow(token, 0x39ffdf, 0, 0, 0.12, 4, 0.86)
  group.add(token)
  moving.push((t, g) => {
    token.visible = !g.journey.wings
    token.position.set(wings.x, wings.y + 0.23 * sin(t * 3), wings.z)
    token.rotation.y = Math.atan2(g.p.x - wings.x, g.p.z - wings.z)
  })
}
