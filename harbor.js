import { sailcloth } from './sailcloth.js'
import * as T from 'three'
import { PI, sin, cos, glow } from './art.js'
import { lamps, channel } from './landing.js'
const gilt = 0xe6a45a,
  bronze = 0xad6834,
  oak = 0x63302c,
  lead = 0x242032,
  verdigris = 0x205054,
  slate = 0x3e3341
const honey = '#ffba48',
  aqua = '#62fff7',
  sides = [-1, 1]

function lantern(group, f, x, z) {
  const p = (y, r = 0, a = 0) => [x + r * cos(a), y, z + r * sin(a)]
  f.finish(0.47)
  f.rod(slate, p(-0.1), p(1.48), 1.04, 0.74, 8)
  for (const h of [0.12, 0.4, 1.31, 1.61]) {
    f.rod(h === 0.4 ? gilt : bronze, p(h - 0.07), p(h + 0.07), 1.05, 1, 8)
  }
  f.rod(verdigris, p(1.4), p(1.63), 0.87, 1.21, 8)
  f.rod(lead, p(1.63), p(1.78), 1.21, 1.13, 8)
  f.rod(honey, p(1.78), p(2.98), 0.65, 0.76, 8)
  f.rod('#fff7b2', p(1.91), p(2.74), 0.68, 0.74, 8)
  f.rod(lead, p(2.94), p(3.21), 1.03, 1.25, 8)
  f.rod(verdigris, p(3.21), p(4.05), 1.25, 0.17, 8)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    f.rod(lead, p(1.72, 0.8, a), p(3.08, 0.94, a), 0.086, 0.12)
    f.arc(
      gilt,
      [p(1.68, 0.95, a), p(2.41, 0.84, a), p(3.02, 1.04, a), p(3.49, 1.34, a)],
      [0.12, 0.045, 0.086, 0.004],
      10,
      5,
    )
    f.rod(bronze, p(3.2, 1.24, a), p(4.11, 0.16, a), 0.083, 0.035, 5)
    f.arc(gilt, [p(0.46, 0.93, a), p(0.91, 1, a + 0.18), p(1.36, 0.91, a)], [0.08, 0.11, 0.056], 7, 5)
  }
  for (const h of [1.73, 2.01, 2.8, 3.15])
    f.hoop(bronze, p(h), h === 1.73 || h === 3.15 ? 1.18 : 0.81, 0.056, PI / 2, 0, 0, 16)
  f.oval(gilt, p(4.06), 0.21)
  f.rod(lead, p(4.18), p(4.91), 0.13, 0)
  glow(group, 0xffac36, x, 2.51, z + 0.88, 6.45, 0.66)
  f.finish(0)
}

export function harbor(group, batch, moving, bannerGeo, fabric) {
  const f = batch(0, 149)
  const { inner, outer, front, back, line, half } = channel
  for (const s of sides) {
    for (const z of lamps) lantern(group, f, s * 9.4, z)
    const top = (x, z, y = 0.037) => [s * x, y, z]
    for (const [x, a, b] of [
      [inner, front, back],
      [outer, front, back],
      [8.46, 132, 174],
    ]) {
      const u = line - x
      for (const q of sides) {
        const end = q < 0 ? a : b,
          start = u + q * half * Math.SQRT2
        if ((end - start) * q <= 0) continue
        f.rod(bronze, top(x, start), top(x, end), 0.13, 0.13, 6)
        f.rod(gilt, top(x - 0.32, start), top(x - 0.32, end), 0.034, 0.034, 5)
      }
    }
    for (const z of [front, back]) f.rod(gilt, top(inner, z), top(outer, z), 0.096)
    // Paired inlaid walkways meet the moving platforms flush with the water.
    const cross = (x, v, y = 0.051) => top(x, line - x + v * Math.SQRT2, y)
    for (const q of sides) {
      for (const v of [half, half - 0.33])
        f.rod(v === half ? bronze : gilt, cross(7, v * q), cross(25, v * q), v === half ? 0.124 : 0.047)
    }
    for (let j = 0; j < 7; j++) {
      const x = 10 + j * 2.28
      const along = (u, v) => cross(x + (u + v) * 0.707, v)
      for (const q of sides) {
        f.rod(aqua, along(-0.43, 1.88 * q), along(0.33, 1.41 * q), 0.066, 0.022, 5)
        f.rod(gilt, along(-0.43, 1.88 * q), along(-1.32, 1.41 * q), 0.063, 0.017, 5)
      }
    }
    // The two inlaid wave crests line up with the free edges of the Sunwalk.
    const crest = (u, v) => top(18 + u, 137 + v, 0.065)
    for (const r of [2.77, 3.06]) f.hoop(r > 3 ? bronze : aqua, crest(0, 0), r, 0.05, PI / 2)
    for (const q of sides) {
      for (const v of [-1.76, -0.38])
        f.arc(
          aqua,
          [crest(1.86 * q, v + 1.23), crest(0.97 * q, v + 0.98), crest(0, v)],
          [0.035, 0.152, 0.094],
          10,
          5,
        )
      for (let j = 0; j < 4; j++)
        f.rod(gilt, crest(2.84 * q, 2.1 + j * 0.68), crest(2.84 * q, 2.53 + j * 0.68), 0.077, 0.018, 5)
    }
    for (const z of [137, 141, 161, 165]) {
      const p = (r, a) => top(9.49 + r * cos(a), z + r * sin(a))
      f.hoop(gilt, top(9.49, z), 0.71, 0.043, PI / 2, 0, 0, 16)
      for (let i = 0; i < 8; i++)
        f.rod(bronze, p(0.11, (i * PI) / 4), p(i % 2 ? 0.54 : 0.95, (i * PI) / 4), 0.117, 0, 5)
    }
  }
  // The central brass wind rose points up the stair.
  for (const r of [3.65, 4.23, 4.49])
    f.hoop(r === 4.23 ? gilt : bronze, [0, 0.029, 151], r, 0.065, PI / 2, 0, 0, 72)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      pt = (r, b = 0) => [r * sin(a + b), 0.046, 151 - r * cos(a + b)]
    f.rod(i % 4 ? bronze : honey, pt(3.74), pt(4.14), 0.036)
    if (i % 2) continue
    const len = i % 4 ? 2.36 : i === 0 ? 8 : 5.7
    for (const s of sides) f.rod(s > 0 ? gilt : bronze, pt(1, 0.21 * s), pt(len), 0.19, 0.008, 5)
  }
  ship(group, batch, moving, bannerGeo, fabric)
}

function ship(group, batch, moving, bannerGeo, fabric) {
  const f = batch(0, 196)
  // Side view of a three-masted carrack tied off beyond the south seawall.
  const at = (x, y, d = 0) => [x, y, 196 + d]
  const bow = (u) => 7 * u ** 4 + 1.6 * u * u
  for (let j = 0; j < 17; j++) {
    const p = []
    for (let i = -12; i <= 12; i++) {
      const u = i / 12
      p.push(at((35 + j * 0.85) * u, 1 + j * 0.68 + bow(u), -Math.sqrt(1 - u ** 4) * (7 + j * 0.32)))
    }
    f.arc(
      j === 16 || j === 13 || j === 6 ? gilt : j % 3 === 0 ? verdigris : oak,
      p,
      [0.67, 0.62, 0.68],
      48,
      6,
    )
  }
  for (let i = -9; i <= 9; i++) {
    const u = i / 12
    const x = u * 47,
      y = 8.14 + bow(u),
      z = -Math.sqrt(1 - u ** 4) * 10.4
    f.rod(lead, at(x, y, z), at(x, y, z - 1.6), 1.08, 0.78, 10)
    f.rod(honey, at(x, y, z - 1.61), at(x, y, z - 1.69), 0.51, 0.51, 10)
    f.rod(bronze, at(x, 12 + bow(u), z - 1.5), at(x, 14.7 + bow(u), z - 1.5), 0.22, 0.13)
  }
  for (const y of [13, 14.5]) {
    const path = Array.from({ length: 25 }, (_, i) => {
      const u = (i - 12) / 12
      return at(48 * u, y + bow(u), -Math.sqrt(1 - u ** 4) * 12)
    })
    f.arc(gilt, path, [0.2, 0.2, 0.2], 36)
  }
  const sails = new T.Group()
  const red = sailcloth(fabric, true),
    blue = sailcloth(fabric, false)
  sails.userData.release = () => {
    for (const mat of [red, blue]) {
      mat.uniforms.cloth.value.dispose()
      mat.dispose()
    }
    for (const c of sails.children) if (c.geometry !== bannerGeo) c.geometry.dispose()
  }
  f.oval(lead, at(0, 9), 42, 5.25, 8)
  for (let i = -7; i <= 7; i++) {
    const x = i * 4
    f.rod(verdigris, at(x, 12.4, -9), at(x, 14, -9), 1.6, 1.66)
    f.rod(oak, at(x, 13.21, -9), at(x, 13.38, -9), 1.69, 1.69)
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      f.arc(
        lead,
        [at(s * 29, 44 - i * 5), at(s * 18, 35 - i * 4), at(0, 48 - i * 5)],
        [0.087, 0.093, 0.092],
        16,
        5,
      )
      f.arc(
        gilt,
        [at(s * 18, 12 - i * 0.48, -11), at(s * 31, 11 - i * 0.45, -10), at(s * 45, 17 - i * 0.65, -6)],
        [0.08, 0.12, 0.08],
        16,
        5,
      )
    }
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 29,
      h = 63 - Math.abs(j) * 14
    f.rod(oak, at(x, 7), at(x, h), 0.89, 0.36)
    f.rod(gilt, at(x, h), at(x, h + 6), 0.42, 0)
    for (const q of sides)
      for (let k = 0; k < 4; k++) {
        f.rod(lead, at(x, h - 9 - k * 1.6), at(x + q * (10 + k), 13, -5), 0.084)
        f.rod(lead, at(x + q * (12 - k * 1.1), h - 10 - k * 12), at(x, h - 2), 0.07)
      }
    for (let k = 0; k < 2; k++) {
      const w = (j === 0 ? 28 : 23) - k * 5,
        height = j === 0 ? 19 : 14,
        top = h - 6 - (1 - k) * (height + 1)
      const sail = new T.PlaneGeometry(w, height, 26, 16),
        pos = sail.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const u = (pos.getX(i) * 2) / w,
          v = 0.5 - pos.getY(i) / height
        pos.setXYZ(
          i,
          pos.getX(i) * (1 - 0.14 * v),
          pos.getY(i) - (1 - u * u) * 1.8 * v,
          -4.7 * (1 - u * u) * sin(v * PI) - 1.9 * v,
        )
      }
      const cloth = new T.Mesh(sail, j === 0 ? red : blue)
      cloth.position.set(x, top - height / 2, 194)
      cloth.rotation.y = 0.18
      sails.add(cloth)
      for (const q of sides) {
        const end = at(x + q * 0.44 * w, top - height, -3.9 - q * 0.08 * w)
        f.rod(lead, at(x + q * 0.52 * w, top, -2 - q * 0.093 * w), end, 0.094)
        f.rod(lead, end, at(x + q * 0.64 * w, 12, -10), 0.094)
      }
      f.rod(bronze, at(x - w * 0.55, top, -2 + w * 0.1), at(x + w * 0.55, top, -2 - w * 0.1), 0.29, 0.29, 10)
    }
    for (let i = 0; i < 12; i++) {
      const half = 0.14 * i + 0.47
      const y = h - 5 - i * 0.89
      f.rod(gilt, at(x - half, y, -1.2), at(x + half, y, -1.2), 0.075)
    }
    f.rod(lead, at(x, h - 4), at(x, h - 3), 1.51, 1.87)
    f.rod(gilt, at(x, h - 3), at(x, h - 2.75), 1.9, 1.9)
    const flag = new T.Mesh(bannerGeo, fabric)
    flag.rotation.z = -PI / 2
    flag.position.set(x - 4.5, h + 2, 196)
    sails.add(flag)
  }
  for (const q of sides) {
    const p = (r, y, z = 0) => at(q * r, y, z)
    f.arc(gilt, [p(36, 9, -7), p(49, 20), p(52, 26), p(49, 31), p(44, 30)], [1, 0.74, 1.2, 0.66, 0.08], 26)
    f.hoop(bronze, p(47, 25), 3.7, 0.32)
    f.oval(honey, p(47, 25), 1.1, 2.53, 1.1)
    f.arc(lead, [p(44, 17), p(34, 8, -9), p(26, 4, -18)], [0.14, 0.28, 0.21])
    for (let i = 0; i < 7; i++) {
      f.arc(
        i % 2 ? bronze : verdigris,
        [p(48, 20 + i * 0.68), p(55, 21 + i * 1.27), p(58 + i, 25 + i * 1.93)],
        [0.51, 0.89, 0],
      )
    }
  }
  group.add(sails)
  moving.push((t, g) => (sails.visible = g.p.z > 26 && Math.abs(g.p.x) < 170))
}
