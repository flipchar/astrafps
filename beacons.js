import * as T from 'three'
import { blossom } from './bloom.js'
import { shoal } from './shoal.js'
import { floodgate } from './floodgate.js'
import { shipwreck } from './wreck.js'
import { hangingGardens, bough, parterre, petalFall } from './orchard.js'
import { prisms, breath, rosewalk } from './atlas.js'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { PI, cos, sin, seed, glow } from './art.js'
const bone = 0xf5ddb7,
  ochre = 0xb48c63,
  bronze = 0xb5723c,
  gold = 0xf7bd53,
  dark = 0x25192b,
  ice = '#33ffea',
  rose = '#ff438e'
const sides = [-1, 1]
export function shrines(group, batch, water, moving, terrain) {
  shoal(group, moving, terrain, batch)
  floodgate(group, batch, moving)
  shipwreck(group, batch, moving)
  hangingGardens(batch)
  petalFall(group, moving)
  petals(batch(rosewalk.x, rosewalk.z))
  rites(group, moving)
  passages(group, batch, moving)
  const rand = seed(571)
  // The ribs have open gaps so the center lane can be attacked from either side.
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const x = -192 - i * 12,
        f = batch(x, -282)
      const p = (u, y, v = 0) => [x + v, y, -282 + s * u]
      const top = 25 + 3 * sin(i * 0.82)
      f.finish(0.57)
      f.arc(
        bone,
        [p(16, -1), p(14, 3), p(16, 12), p(14, top * 0.75), p(9, top), p(4, top + 3, -1)],
        [2.65, 1.52, 1.27, 1.06, 0.7, 0.021],
        28,
        10,
        0.05,
      )
      for (const h of [1, 2.1, 7, 8]) {
        const u = h < 3 ? 14.38 : 14.94 + (h - 7) * 0.25
        f.hoop(bronze, p(u, h), h === 1 ? 2.16 : 1.55, 0.18, PI / 2, s * 0.17, 0, 20)
      }
      f.rod(dark, p(14, 0), p(14, 1), 2.68, 2.34, 10)
      f.rod(gold, p(14, 2), p(14, 2.4), 1.85, 1.71, 10)
      if (i === 7) {
        f.finish(0)
        continue
      }
      f.arc(
        dark,
        [p(13.7, 17), p(11, 14, -3), p(11, 13, -6), p(11, 14, -9), p(13.7, 17, -12)],
        [0.12, 0.12, 0.12, 0.12, 0.12],
        18,
        5,
      )
      for (let j = 0; j < 13; j++) {
        const a = (j - 6) / 6
        f.hoop(bronze, p(11 + 2.7 * a * a * a * a, 13 + 4 * a * a, -j), 0.49, 0.112, 0, 0, 0, 8)
      }
      f.rod(bronze, p(11, 10, -6), p(11, 13, -6), 0.09)
      f.oval(ice, p(11, 9, -6), 0.61, 1.4, 0.61)
      for (const h of [7.89, 10.11]) {
        f.rod(gold, p(11, h, -6), p(11, h + (h < 9 ? -1 : 1), -6), 0.91, 0.014, 7)
      }
      for (const q of sides) f.rod(bronze, p(11, 8, -6 + q * 0.69), p(11, 10, -6 + q * 0.69), 0.082)
      glow(group, 0x24ffef, ...p(11, 9, -6), 6, 0.55)
      f.finish(0)
    }
  }
  const skull = batch(-246, -282)
  skull.finish(0.57)
  const head = (u, h, d = 0) => [-246 + d, h, -282 + u]
  skull.oval(ochre, head(0, 22, -3), 10, 8, 14)
  skull.oval(bone, head(0, 21, 5), 7.4, 5.64, 10)
  skull.oval(bone, head(0, 19, 10), 6, 4.46, 7.88)
  for (const s of sides) {
    const pt = (u, h, d) => head(u * s, h, d)
    const ridge = (c, points, widths) =>
      skull.arc(
        c,
        points.map((a) => pt(...a)),
        widths,
        20,
        10,
        0.065,
      )
    ridge(
      bone,
      [
        [10, 18, -2],
        [14, 15, -3],
        [14, 6, -5],
        [14, 2, -6],
        [14, 0.1, 6],
      ],
      [3.3, 2.85, 1.64, 2.2, 1.54],
    )
    ridge(
      bone,
      [
        [14, 0.2, 6],
        [12, 3, 7],
        [10, 7, 9],
        [7, 10, 9],
      ],
      [1.56, 1.13, 0.77, 0.021],
    )
    ridge(
      ochre,
      [
        [2, 15, 14],
        [7, 15, 11],
        [11, 15, 5],
        [13, 17, -1],
      ],
      [1.7, 1.75, 2, 2.4],
    )
    ridge(
      bone,
      [
        [9, 25, -1],
        [15, 26, -2],
        [20, 30, -4],
        [20, 35, -1],
        [16, 38, 3],
      ],
      [3.35, 2.7, 1.7, 0.91, 0.016],
    )
    for (let j = 0; j < 5; j++) {
      const h = 14 + j * 3
      ridge(
        bone,
        [
          [10, h, 0],
          [14, h + 0.2, -2],
          [17, h + 1.6, -6],
        ],
        [2.24, 1.36, 0.017],
      )
    }
    skull.finish(0)
    skull.oval(0x040209, pt(7.82, 22, 9.24), 1.86, 3.54, 4.2, 0, -s * 0.34, s * 0.14)
    skull.finish(0.57)
    glow(group, 0x29fcd7, ...pt(7.74, 21.8, 11.65), 7, 0.76)
    ridge(
      bone,
      [
        [1.6, 20.8, 16],
        [6.4, 23.7, 12.58],
        [11, 26, 9.1],
        [17.5, 26, 1],
      ],
      [1.04, 1.59, 1.52, 0.04],
    )
    ridge(
      ochre,
      [
        [1.2, 20.7, 15],
        [5.4, 25.1, 10],
        [7.3, 28, 5],
        [9, 33, 1],
      ],
      [1.1, 1.2, 0.92, 0.01],
    )
    ridge(
      bone,
      [
        [2.1, 18, 15],
        [3.1, 24.7, 11],
        [4.4, 29.3, 7],
        [6.2, 32, 5],
      ],
      [0.71, 0.89, 0.53, 0.01],
    )
    ridge(
      bone,
      [
        [3.81, 20.4, 14],
        [7, 18.6, 12],
        [11, 19.5, 9],
        [13.2, 21, 5.4],
      ],
      [0.74, 1.18, 0.88, 0.21],
    )
    skull.oval(0x100816, pt(1.07, 20, 15.67), 0.82, 1.82, 0.9, s * -0.41, 0, 0)
    for (let j = 0; j < 13; j++) {
      const a = j * 0.12 + 0.051,
        u = 11.4 * sin(a),
        d = 14.37 * cos(a) + 1.2
      const h = 16.42 + 1.9 * cos(a * 3.1) + rand() * 0.45
      const len = j === 6 ? 8.21 : j === 3 ? 5.7 : 1.75 + rand() * 2.5
      const w = j === 6 ? 1.13 : 0.46 + rand() * 0.32
      ridge(
        bone,
        [
          [u, h + 1, d - 1],
          [u, h - 0.66, d + 0.08],
          [u * 1.04, h - len * 0.55, d - 0.38],
          [u * 0.91, h - len, d - 2],
        ],
        [w * 1.24, w, w * 0.6, 0.009],
      )
      ridge(
        ochre,
        [
          [u, h - 0.16, d - 0.29],
          [u, h + 1, d + 0.21],
          [u * 1.16, h + 2.6, d - 1],
        ],
        [w, w * 0.61, 0.02],
      )
    }
    for (let j = 0; j < 5; j++)
      ridge(
        bone,
        [
          [13, 1, 1 - j * 2],
          [12.6, 2.9 + j * 0.21, 1 - j * 2],
          [11.4, 4 + j * 0.44, 2 - j * 2],
        ],
        [0.91, 0.68, 0.01],
      )
  }
  for (let i = 0; i < 7; i++)
    skull.rod(bone, head(0, 21 + i * 1.12, 12 - 3 * i), head(0, 26 + i * 1.3, 9 - 3 * i), 1.21, 0.01)
  skull.finish(0)
  glow(group, 0x16ffcb, -233, 12, -282, 19, 0.86)
  for (let i = 0; i < 5; i++) {
    const h = 13.45 - i * 0.13
    skull.arc(
      ice,
      [
        head(-12, 4, 0 - i),
        head(-9, 10 + i * 0.49, 3 - i),
        head(0, h + i * 0.57, 6 - i),
        head(9, 10 + i * 0.61, 3 - i),
        head(12, 4, -i),
      ],
      [0.01, 0.17, 0.07, 0.13, 0.01],
      30,
      5,
    )
  }
  // The tiered fountain is the solid center of a split approach.
  const tree = batch(276, -234)
  const spray = new T.ShaderMaterial({
    uniforms: water.uniforms,
    vertexShader: water.vertexShader,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    fragmentShader: `varying vec2 tc; uniform float clock; uniform sampler2D grain;
   void main(){
     float fall=1.-tc.y;
     float flow=clock*.61-sqrt(fall+.02)*.4;
     float n=texture2D(grain,vec2(tc.x*11.,flow)).r;
     float jet=cos(tc.x*75.398+fall*(n-.5)*.54);
     float threads=texture2D(grain,vec2(tc.x*47.,flow*.65)).g;
     float foam=pow(fall,6.)+pow(tc.y,16.);
     float sheet=smoothstep(.26,.64,jet+.29*threads)*smoothstep(.13,.74,n*.54+threads*.68);
     float bubbles=smoothstep(.39,.64,texture2D(grain,vec2(tc.x*31.,tc.y*1.6+clock*.98)).r)*foam;
     vec3 cold=mix(vec3(.028,.22,.62),vec3(.82,1.,1.),min(1.,.45*sheet+.49*threads+.72*bubbles));
     gl_FragColor=vec4(cold+vec3(.27,.44,.63)*bubbles,min(1.,.055+sheet*.96+bubbles*.63+foam*.21));
   }`,
  })
  const release = group.userData.release
  group.userData.release = () => {
    release()
    spray.dispose()
  }
  const radial = (a, r, y) => [276 + cos(a) * r, y, -234 + sin(a) * r]
  for (let j = 0; j < 3; j++) {
    const r = 10.4 - 2 * j,
      y = j * 2.15
    tree.rod(dark, radial(0, 0, y), radial(0, 0, y + 2.1), r, r - 0.48, 32)
    for (const h of [0.31, 1.98]) tree.hoop(gold, radial(0, 0, y + h), r, 0.14, PI / 2)
    tree.hoop(bronze, radial(0, 0, y + 1.79), r, 0.069, PI / 2)
    tree.hoop('#72cfff', radial(0, 0, y + 2.09), r + 0.02, 0.034, PI / 2)
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12
      const mid = a + PI / 24
      tree.hoop(gold, radial(mid, r, y + 1.24), 0.296, 0.057, 0, PI / 2 - mid, 0, 12)
      tree.rod('#ffdc94', radial(mid, r, y + 1.45), radial(mid, r, y + 0.63), 0.115, 0.005, 5)
      for (const s of sides)
        tree.arc(
          bronze,
          [
            radial(mid + s * 0.112, r, y + 0.37),
            radial(mid + s * 0.068, r, y + 0.81),
            radial(mid + s * 0.015, r, y + 0.91),
          ],
          [0.047, 0.082, 0.041],
          6,
          5,
        )
      tree.rod(bronze, radial(a, r, y), radial(a, r, y + 2.25), 0.19, 0.12)
      tree.arc(
        gold,
        [radial(a, r, y + 0.4), radial(a + 0.13, r, y + 1.88), radial(a + 0.262, r, y + 0.4)],
        [0.068, 0.14, 0.068],
        8,
        5,
      )
    }
    const curtain = new T.Mesh(new T.CylinderGeometry(r + 0.43, r + 1.42, 2.4, 48, 1, true), spray)
    curtain.position.set(276, y + 1, -234)
    curtain.userData.release = () => curtain.geometry.dispose()
    group.add(curtain)
    moving.push((t, g) => (curtain.visible = curtain.position.distanceToSquared(g.p) < 14400))
  }
  tree.finish(0.74)
  const jewel = new T.OctahedronGeometry(1, 0)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      h = 20 + rand() * 6,
      r = 13 + rand() * 9
    const path = [
      radial(a, 4.9, 5),
      radial(a + 0.44, 4.1, 8),
      radial(a + 1.24, 2.71, 13),
      radial(a + 0.78, 6, h - 4),
      radial(a + 0.34, r * 0.76, h),
      radial(a, r, h + 2),
    ]
    bough(tree, path, a)
    for (let k = 0; k < 4; k++) {
      const b = a + (k - 2) * 0.22
      const end = radial(b, r + 3 + rand() * 6, h + 2 + rand() * 5)
      tree.arc(bronze, [path[3], path[4], radial(b, r + 2, h + 0.93), end], [0.57, 0.54, 0.32, 0.053], 12, 6)
      for (let j = 0; j < 24; j++) {
        const origin = end.map((n, q) => n + (rand() - 0.5) * (q === 1 ? 4 : 10))
        const [x, y, z] = origin
        const c = [0xbd1642, 0xfc659c, 0x820439, 0xed2d7b, 0xff946b, rose, '#ffb3af'][Math.floor(rand() * 7)]
        const w = 0.43 + rand() * 0.98
        tree.finish(0.919)
        tree.add(jewel, c, [x, y - 1.4, z], [w, 1.1 + rand() * 2.6, w], [rand() - 0.5, a, rand() - 0.5])
        tree.finish(0.74)
      }
    }
    const hook = radial(a, r, h + 2)
    const gem = radial(a, r, h - 3 - rand() * 3)
    tree.rod(gold, hook, gem, 0.072)
    tree.rod(rose, gem, [gem[0], gem[1] - 2.13, gem[2]], 0.67, 0.01, 5)
    tree.rod('#ffe389', gem, [gem[0], gem[1] + 1.39, gem[2]], 0.67, 0.04, 5)
    glow(group, 0xff1679, ...gem, 7, 0.54)
  }
  tree.finish(0)
  parterre(tree, terrain)
  for (const s of sides) {
    const x = s < 0 ? -156 : 144,
      z = s < 0 ? -342 : -336
    const lit = s < 0 ? ice : rose,
      top = s < 0 ? 9 : 10
    blossom(group, batch, moving, terrain, x, z, top, lit)
    glow(group, s < 0 ? 0x55ffdc : 0xff338c, x, 24, z, 24, 0.65)
    const ray = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.91, 72, 8),
      new T.MeshBasicMaterial({
        color: lit,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
      }),
    )
    ray.position.set(x, top + 36, z)
    ray.userData.release = () => {
      ray.material.dispose()
      ray.geometry.dispose()
    }
    group.add(ray)
    moving.push((t, g) => {
      ray.visible = !(g.journey.mask & (s < 0 ? 16 : 32))
      ray.scale.x = ray.scale.z = 0.91 + 0.18 * sin(5 * t)
    })
  }
}

function petals(f) {
  const { x, z, h, w, d } = rosewalk
  const p = (u, y, v) => [x + u, h + y, z + v]
  f.finish(0.73)
  f.bevel(dark, p(0, -0.34, 0), 2 * w, 0.68, d * 2, 0.15)
  for (const s of sides) {
    for (const [offset, c] of [
      [0.08, gold],
      [0.29, rose],
      [0.46, bronze],
    ])
      f.box(c, p(s * (w - offset), 0.005, 0), 0.074, 0.042, d * 2)
    for (const a of [-1, 0, 1]) {
      const knot = a * 8
      const pt = (u, y, v) => p(s * (w + u), y, knot + v)
      for (const t of sides) {
        f.arc(
          bronze,
          [pt(-0.1, -0.12, t * 3.99), pt(0.05, -0.65, t * 2), pt(0.08, -1.25, t * 0.6), pt(0.04, -1.67, 0)],
          [0.05, 0.12, 0.19, 0.04],
          12,
          6,
        )
        f.arc(
          gold,
          [pt(0, -0.24, t * 3.99), pt(0.08, -0.39, t * 2), pt(0.18, -0.78, t * 1.1), pt(0.07, -1.43, 0)],
          [0.05, 0.066, 0.044, 0.08],
          12,
          6,
        )
        for (let i = 0; i < 3; i++) {
          const v = t * (0.55 + i * 0.42)
          f.rod(i === 1 ? rose : gold, pt(0.06, -0.8, v), pt(0.06, -1.64 + i * 0.29, v), 0.112, 0.003, 5)
        }
      }
      f.hoop(gold, pt(0.1, -0.59, 0), 0.55, 0.088, 0, PI / 2)
      f.rod(rose, pt(0.1, -0.23, 0), pt(0.1, -1.27, 0), 0.31, 0.024, 6)
    }
    for (const t of sides) {
      const tip = p(s * (w - 0.08), -0.12, t * d)
      f.arc(
        gold,
        [tip, p(s * (w + 0.31), 0.48, t * (d - 0.72)), p(s * (w + 0.38), 1.01, t * (d - 2.6))],
        [0.21, 0.17, 0.018],
        11,
        6,
      )
      f.rod(rose, tip, p(s * (w + 0.2), 0.75, t * (d - 0.66)), 0.136, 0.01, 6)
    }
    f.box(gold, p(0, -0.35, s * (d - 0.02)), 2 * w, 0.083, 0.086)
    f.box(rose, p(0, -0.19, s * (d - 0.02)), 2 * w - 0.28, 0.082, 0.083)
  }
  for (const y of [0.023, -0.695]) {
    for (const r of [1, 2.85, 3.04]) f.hoop(r === 1 ? rose : gold, p(0, y, 0), r, 0.036, PI / 2)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      const leaf = (r, b) => p(cos(a + b) * r, y, sin(a + b) * r)
      for (const s of sides)
        f.arc(
          i % 2 ? gold : rose,
          [leaf(0.6, 0), leaf(1.63, s * 0.23), leaf(2.35, s * 0.14), leaf(2.84, 0)],
          [0.017, 0.043, 0.036, 0.014],
          10,
          5,
        )
    }
  }
  f.finish(0)
}
function rites(group, moving) {
  for (const [i, z] of prisms.entries()) {
    const f = forge(stone)
    f.hoop(gold, [0, 0, 0], 5.93, 0.19, 0, PI / 2)
    f.hoop(rose, [0, 0, 0], 5.52, 0.11, 0, PI / 2)
    for (let j = 0; j < 20; j++) {
      const a = (j * PI) / 10
      const pt = (r, x = 0) => [x, r * sin(a), r * cos(a)]
      f.rod(j % 2 ? rose : gold, pt(5.83), pt(j % 2 ? 6.63 : 7.46), 0.36, 0.01, 5)
      f.oval('#ffeb9e', pt(5.93, -0.21), 0.12)
    }
    // Same silhouette as the HUD armor glyph, readable from either side.
    for (const s of sides) {
      f.arc(
        '#73fff2',
        [
          [0, 2.1, 0],
          [0, 1.63, 1.36 * s],
          [0, 0.16, 0.99 * s],
          [0, -0.72, 0],
        ],
        [0.118, 0.15, 0.15, 0.113],
        12,
        6,
      )
      f.rod('#ffdc83', [0, 0.87, 0], [0, 0.8 + s * 0.84, 0], 0.48, 0.01, 5)
    }
    const arrows = forge(stone)
    for (let k = 0; k < 3; k++)
      for (const s of sides)
        for (const q of sides) {
          const a = s * (5 + k * 1.52)
          arrows.rod(k === 0 ? '#87fff4' : rose, [a, -2.62, 1.23 * q], [a - s * 0.89, -2.62, 0], 0.096, 0.096)
        }
    const trail = arrows.mesh()
    group.add(trail)
    const m = f.mesh()
    m.position.set(276, 10.4, z)
    group.add(m)
    glow(m, 0xff2074, 0, 0, 0, 13, 0.4)
    moving.push((t, g) => {
      m.visible = !(g.journey.prisms & (1 << i)) && g.p.distanceToSquared(m.position) < 14000
      m.rotation.x = sin(t * 2) * 0.08
      trail.visible = m.visible
      trail.position.copy(m.position)
      trail.scale.x = 1.12 - 0.33 * ((t * 1.6) % 1)
    })
  }
  const f = forge(stone)
  for (const s of sides)
    f.rod(ice, [0, 0.09, s * breath.half], [breath.end - breath.x, 0.09, s * breath.half], 0.056)
  for (let j = 0; j < 9; j++)
    for (const s of sides) f.rod(ice, [j * 6, 0.08, 4.4 * s], [j * 6 + 1.6, 0.08, 0], 0.062)
  const mark = f.mesh()
  mark.position.set(breath.x, 0, breath.z)
  group.add(mark)
  const mesh = new T.PlaneGeometry(breath.half * 2, 1.2, 64, 3)
  const foam = new T.Mesh(
    mesh,
    new T.ShaderMaterial({
      uniforms: stone.uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    varying vec2 tc; uniform float clock;
    void main(){
      tc=uv; vec3 p=position;
      p.y+=uv.y*(.24*sin(4.*p.x+clock*17.)+.17*sin(p.x*7.+clock*22.));
      p.z+=uv.y*uv.y*.6;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying vec2 tc; uniform float clock;uniform sampler2D grain;
    void main(){
      vec3 n=texture2D(grain,vec2(tc.x*2.7,tc.y*.18+clock*.79)).rgb;
      float crest=smoothstep(.71,.91,tc.y+.21*n.x);
      gl_FragColor=vec4(vec3(.016,.86,1.)+crest+.24*n,.16+.49*n.g+.6*crest);
    }`,
    }),
  )
  foam.rotation.y = PI / 2
  group.add(foam)
  foam.userData.release = () => {
    foam.geometry.dispose()
    foam.material.dispose()
  }
  moving.push((t, g) => {
    const a = g.journey.breath
    mark.visible = !!a && (g.time >= a.start || sin(t * 16) > -0.44)
    foam.visible = !!a && g.time >= a.start
    if (a) foam.position.set(a.x, 0.59, breath.z)
  })
}

function passages(group, batch, moving) {
  const crystal = new T.OctahedronGeometry(1)
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const z = -261 - 9 * j,
        f = batch(336, z)
      f.finish(0.74)
      const pt = (d, h, u = 0) => [336 + s * d, h, z + u]
      const rib = (v) => [pt(14.8, 0, v), pt(14.8, 19, v), pt(12.4, 25, v), pt(7.5, 26.8, v), pt(0, 32, v)]
      f.arc(dark, rib(0), [1.2, 1.3, 1, 0.61, 0.41], 18)
      for (const q of sides) {
        f.arc(gold, rib(0.85 * q), [0.26, 0.4, 0.54, 0.24, 0.21], 19)
        f.arc(
          rose,
          [pt(13.45, 12, q * 0.8), pt(13.45, 20, q * 0.8), pt(10, 24.5, q * 0.8), pt(0, 31, q * 0.8)],
          [0.06, 0.1, 0.07, 0.02],
        )
      }
      for (const y of [10, 14, 20]) f.hoop(bronze, pt(14.8, y), 1.54, 0.22, PI / 2, 0, 0, 16)
      for (let i = 0; i < 5; i++) {
        const u = i * 1.94 + 1,
          h = 28 - u * 0.54,
          len = 1.5 + 1.25 * sin(i + j)
        f.rod(bronze, pt(u, h + 3), pt(u, h - len), 0.055)
        f.add(crystal, i % 2 ? rose : gold, pt(u, h - len), [0.56, len + 0.6, 0.56], [0.18, j, 0.17 * s])
        f.rod('#ff99a7', pt(u, h - len * 2 - 0.5), pt(u, h - len, 0.49), 0.054)
      }
      f.finish(0)
    }
  }
  // The central island splits the ambulatory. A rotating cluster hangs over it.
  const f = batch(285, -339)
  for (const s of sides)
    for (const q of sides) {
      const x = 285 + s * 11.4,
        z = -339 + q * 11.4
      f.rod(bronze, [x, 0, z], [x, 30, z], 1.51, 0.85)
      f.rod(gold, [x, 30, z], [x, 42, z], 1.22, 0)
      f.arc(
        gold,
        [
          [x, 23, z],
          [x, 30, z],
          [285 + s * 8, 34, -339 + q * 8],
          [285, 42, -339],
        ],
        [0.78, 1.03, 0.54, 0.26],
        16,
      )
    }
  const spinner = forge(stone)
  for (let i = 0; i < 10; i++) {
    const a = (PI * i) / 5
    spinner.add(crystal, i % 2 ? rose : gold, [6 * cos(a), 0, 6 * sin(a)], [1.23, 5.6, 1.23], [0.21, a, 0.14])
  }
  spinner.add(crystal, '#ffc386', [0, 0, 0], [3, 8, 3])
  const m = spinner.mesh()
  group.add(m)
  glow(m, 0xff1666, 0, 0, 0, 27, 0.56)
  moving.push((t, g) => {
    m.position.set(285, 32 + 0.74 * sin(t * 2), -339)
    m.rotation.y = t * 0.66
    m.visible = m.position.distanceToSquared(g.p) < 18000
  })
  // Bleached fan vaults continue around the western tidal channel.
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      const z = -296 - 8 * i,
        u = -336 + s * 14.77
      const frame = batch(u, z)
      frame.finish(0.57)
      frame.arc(
        bone,
        [
          [u, 0, z],
          [u, 16, z],
          [u - s * 3, 23, z],
          [-336, 28, z - 4],
        ],
        [0.82, 1, 0.63, 0.03],
        19,
      )
      for (let j = 0; j < 3; j++)
        frame.arc(
          ochre,
          [
            [u, 14, z],
            [u, 21, z + j],
            [u - 3 * s, 25, z + 2 * j],
            [u - 7 * s, 32, z + 3 * j],
          ],
          [0.54, 0.71, 0.56, 0.01],
          13,
        )
      frame.hoop(bronze, [u, 12, z], 1.11, 0.16, PI / 2)
      frame.rod(gold, [u - s * 2, 22, z], [u - s * 2, 17, z], 0.086)
      frame.oval(ice, [u - s * 2, 16, z], 0.51, 1.54, 0.51)
      frame.finish(0)
    }
}
