import * as T from 'three'
import { forge } from './forge.js'
import { stone, flames } from './finish.js'
import { glow, seed, PI, sin, cos } from './art.js'
import { elevation } from './layouts.js'

export function glacier(group, k, terrain, blocks, pads) {
  const { arc, rod, hoop, mesh, oval, box, finish, add } = forge(stone)
  const rand = seed(290 + k),
    fires = [],
    iron = 0x323346,
    rock = 0x4c5264,
    brass = 0xc0894e,
    ice = 0x219fef
  const side = [-1, 1]
  function tower(x, z, y, r) {
    rod(iron, [x, -13, z], [x, y, z], r * 1.26, r, 10)
    for (let t of [y - 4, y - 0.6, y]) rod(rock, [x, t - 0.41, z], [x, t, z], r * 1.16, r * 1.22, 10)
    rod(iron, [x, y, z], [x, y + r * 3.4, z], r, 0, 10)
    for (let j = 0; j < 8; j++) {
      const u = x + r * cos((j * PI) / 4),
        v = z + r * sin((j * PI) / 4)
      rod(rock, [u, y - 9, v], [u, y + 0.4, v], r * 0.18, r * 0.11, 5)
      rod(iron, [u, y, v], [u, y + r * 0.97, v], r * 0.19, 0, 6)
      if (rand() < 0.68) {
        const a = (j * PI) / 4 + PI / 8
        for (const t of [-0.068, 0.068]) {
          const px = x + r * 1.092 * cos(a + t),
            pz = z + r * 1.092 * sin(a + t)
          for (let row = 0; row < 2; row++)
            rod('#ff9836', [px, y - 3.52 - row * 4, pz], [px, y - 1.42 - row * 4, pz], r * 0.047, 0.036, 5)
        }
      }
    }
  }
  function vault(x, z, y, r) {
    for (const s of side) {
      const path = [
        [x + s * r, -3, z],
        [x + s * r, y, z],
        [x + s * r * 0.82, y + 0.71 * r, z],
        [x, y + 1.49 * r, z],
      ]
      arc(iron, path, [0.73, 0.71, 0.62, 0.34])
      arc(
        brass,
        path.map(([u, h, v]) => [u, h, v + 0.54]),
        [0.086, 0.1, 0.11, 0.027],
      )
    }
  }
  const shard = new T.OctahedronGeometry()
  function outcrop(x, y, z, r) {
    for (let j = 0; j < 7; j++) {
      const a = rand() * 6.28,
        h = r * (0.37 + rand() * 0.78)
      add(
        shard,
        j % 3 ? ice : 0x425678,
        [x + r * 0.21 * cos(a), y + h * 0.16, z + r * 0.23 * sin(a)],
        [h * 0.197, h, h * 0.154],
        [cos(a) * 0.5, a, sin(a) * 0.63],
      )
    }
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * PI) / 24,
      r = 62 + rand() * 43
    const h = 12 + rand() * 24 + Math.max(0, sin(a)) * 16
    const x = sin(a) * r,
      z = -cos(a) * r
    rod(rock, [x, -12, z], [x + rand() * 9, h, z], 13, 0.18, 6)
    if (j % 2 === 0) outcrop(x, -3, z, h * 0.78)
  }
  for (let j = 0; j < 16; j++) {
    const x = 6 + j * 3.7,
      y = 10 + rand() * 11 + j * 1.18
    tower(x, -56 - rand() * 12, y, 2 + rand() * 3.4)
  }
  for (const s of side) {
    for (let j = 0; j < 8; j++) {
      const x = s * (23 + j * 5.7)
      vault(x, -42, 6 + sin(j) * 2, 3.2)
      if (j % 3 === 0) tower(x, -44, 11 + rand() * 10, 2.1)
    }
    for (let j = 0; j < 9; j++) {
      const z = 35 - j * 9
      outcrop(s * (32 + rand() * 11), -5, z, 10 + rand() * 16)
      if (j % 3 === 0) tower(s * 45, z, 14 + rand() * 9, 3)
    }
    for (let j = 0; j < 3; j++) {
      const path = []
      for (let i = 0; i <= 16; i++) {
        const t = i / 16
        path.push([s * (5 + 40 * t), 7 + 10 * t * t - 4 * sin(PI * t), -26 + j * 27])
      }
      arc(iron, path, [0.126, 0.18, 0.126], 24, 5, 0.3)
    }
    // Open balustrades, with cutouts along the threshold.
    for (let i = -12; i <= 12; i++) {
      const z = i * 2,
        x = s * 22.2
      rod(rock, [x, -0.4, z], [x, 1.22, z], 0.41, 0.2, 6)
      if (Math.abs(i) < 11 && Math.abs(i) > 1) rod(iron, [z, -0.4, s * 24], [z, 1.22, s * 24], 0.36, 0.2)
    }
    box(rock, [22.2 * s, 1.27, 0], 0.68, 0.29, 49)
    for (const u of side) box(rock, [12.8 * s, 1.27, 24 * u], 18.8, 0.29, 0.67)
    tower(s * 5, -26, 9, 1.73)
  }
  vault(0, -24.7, 3.6, 3.86)
  for (let i = -5; i <= 5; i++)
    rod(iron, [i * 0.68, 0, -24.65], [i * 0.68, 9 - Math.abs(i) * 0.67, -24.65], 0.073)
  function torch(x, y, z) {
    rod(iron, [x, y, z], [x, y + 1.51, z], 0.46, 0.25, 8)
    for (let a = 0; a < 6; a++) {
      const u = sin((a * PI) / 3),
        v = cos((a * PI) / 3)
      arc(
        brass,
        [
          [x + u * 0.44, y, z + v * 0.44],
          [x + u * 0.32, y + 0.84, z + v * 0.32],
          [x + u * 0.61, y + 1.61, z + v * 0.61],
          [x + u * 0.63, y + 1.97, z + v * 0.63],
        ],
        [0.053, 0.066, 0.094, 0.01],
        7,
        5,
      )
    }
    for (let h of [0.22, 0.42, 1.26]) hoop(brass, [x, y + h, z], 0.47 - 0.14 * h, 0.046, PI / 2)
    rod(brass, [x, y + 1.36, z], [x, y + 1.64, z], 0.25, 0.62, 8)
    hoop(brass, [x, y + 1.65, z], 0.6, 0.049, PI / 2)
    fires.push(x, y + 2.55, z)
    glow(group, 0x1397ff, x, y + 1.99, z, 5, 0.91)
  }
  for (const b of blocks) {
    const { x, z, w, h } = b
    rod(iron, [x, -0.4, z], [x, h, z], w * 1.2, w, 8)
    for (let y of [b.base + 0.29, h - 0.67, h - 0.21])
      rod(rock, [x, y - 0.21, z], [x, y, z], w * 1.07, w * 1.19)
    for (let j = 0; j < 8; j++) {
      const u = x + w * cos((j * PI) / 4),
        v = z + w * sin((j * PI) / 4)
      rod(brass, [u, b.base, v], [u, h, v], 0.16, 0.11, 6)
    }
    outcrop(x, h - 0.16, z, w * 1.72)
  }
  for (const t of terrain) {
    for (const s of side) torch(t.x + s * t.a, t.h, t.z + t.b)
    for (let r of [1.32, 1.53, 1.79]) hoop(brass, [t.x, t.h + 0.039, t.z], r, 0.047, PI / 2)
  }
  for (const s of side) {
    torch(s * 4.8, 0, 16)
    torch(s * 3.3, 0, -21.7)
    for (let i = -2; i <= 2; i++) torch(s * 21.6, elevation(terrain, s * 21.6, i * 9), i * 9)
  }
  for (let { x, y, z } of pads) {
    for (let r of [0.88, 1.22, 1.49]) hoop('#46ffef', [x, y + 0.052, z], r, 0.043, PI / 2)
    glow(group, 0x33ffee, x, y + 0.21, z, 3)
  }
  for (let r of [1.52, 1.78, 2.19]) hoop(brass, [0, 0.019, 17], r, 0.031, PI / 2)
  for (let j = 0; j < 8; j++) {
    const a = (j * PI) / 4
    for (const s of side)
      rod(
        brass,
        [0.53 * cos(a + s * 0.58), 0.02, 17 + 0.53 * sin(a + s * 0.58)],
        [(j % 2 ? 1.31 : 2.6) * cos(a), 0.02, 17 + (j % 2 ? 1.31 : 2.6) * sin(a)],
        0.074,
        0.016,
      )
  }
  if (k === 6) {
    for (let j = 0; j < 7; j++) {
      const z = 12 - j * 3.71,
        x = j === 0 ? -10 : -21.8,
        h = 10 + rand() * 4
      const path = [
        [x, -2, z],
        [x + 1, h * 0.4, z + 0.61],
        [x + 5, h * 0.79, z + 0.52],
        [x + 10, h, z],
        [x + 15 - j * 0.36, h - 0.49, z - 0.36],
      ]
      arc(0x887567, path, [1.34, 0.97, 0.72, 0.42, 0.041], 27, 10, 0.1)
      arc(
        0xb7d2ef,
        path.map(([u, v, w], i) => [u, v + 0.83 - i * 0.17, w]),
        [0.71, 0.56, 0.45, 0.28, 0.036],
        23,
      )
      for (let i = 1; i < 4; i++) {
        let [u, v, w] = path[i]
        oval(0x746052, [u, v, w], 0.91 - i * 0.113, 0.79 - i * 0.102, 0.84 - i * 0.134)
        for (let l = 0; l < 4; l++) {
          const a = u + rand() * 0.94
          rod(ice, [a, v, w], [a, v - 1 - rand() * 1.8, w], 0.114, 0, 5)
        }
      }
    }
  } else if (k === 7) {
    for (let z of [-19, -10, -1, 8, 17]) {
      vault(0, z, 9, 21.8)
      for (let s of side) tower(23 * s, z, 19, 1.48)
    }
    for (let j = 0; j < 5; j++)
      rod(
        brass,
        [0, 12 + j * 0.74, -4],
        [0, 12.74 + j * 0.74, -4],
        3.72 - Math.sqrt(j) * 1.03,
        3.72 - Math.sqrt(j + 1) * 1.03,
        24,
      )
    oval(iron, [0, 11.93, -4], 0.7)
    rod(iron, [0, 14, -4], [0, 42, -4], 0.15)
  } else {
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      const x = sin(a) * 34,
        z = cos(a) * 34
      tower(x, z, 17 + cos(4 * a) * 4, 3.4)
      rod(brass, [x, 16, z], [x * 0.5, 27, z * 0.5], 0.26, 0.12)
      rod(brass, [x * 0.5, 27, z * 0.5], [x * 0.56, 32 + (j % 2) * 4, z * 0.56], 1.2, 0)
    }
    hoop(brass, [0, 27, 0], 17, 0.7, PI / 2)
    hoop('#8cfafa', [0, 26, 0], 17, 0.107, PI / 2)
  }
  group.add(mesh(), flames(fires))
  const keys = terrain.map((t) => {
    const f = forge(stone)
    f.finish(0.8)
    for (let a = 0; a < PI; a += PI / 3) {
      for (let s of side)
        for (let q of side) {
          f.rod('#ffac33', [0, 1.55 * s, 0], [0.74 * q * cos(a), 0, 0.74 * q * sin(a)], 0.048, 0.081)
        }
    }
    f.add(shard, '#fff37b', [0, 0, 0], [0.4, 1.16, 0.4])
    const m = f.mesh()
    glow(m, 0xff8822, 0, 0, 0, 6, 0.86)
    m.position.set(t.x, t.h + 2, t.z)
    group.add(m)
    return m
  })
  return {
    keys,
    animate(time) {
      keys.forEach((m, j) => {
        m.rotation.y = time * 1.3
        m.position.y = terrain[j].h + 2 + 0.19 * sin(time * 3)
      })
    },
  }
}
