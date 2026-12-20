import * as T from 'three'
import { rainrunner } from './atlas.js'
import { crossings, duration, lift } from './rainRide.js'

const gold = 0xffce81,
  bronze = 0x9d5736,
  blue = 0x134062,
  dark = 0x13182f,
  ice = '#56faff'
const sides = [-1, 1]
// Curved dolphin finials flank the launch lane. The long beak and
// trailing fins point in the direction of the powered crossing.
function dolphin(f, p, s) {
  const q = (u, y, v = 0) => p(u, s * (4.42 + v), y)
  f.finish(0.72)
  const band = 0xc18340
  for (const [y, r, c] of [
    [-0.6, 0.54, blue],
    [-0.37, 0.47, gold],
    [-0.25, 0.42, dark],
    [-0.06, 0.51, bronze],
    [0.12, 0.39, ice],
  ]) {
    f.rod(c, q(-0.6, y - 0.19), q(-0.6, y), r, r * 0.94, 10)
  }
  f.arc(band, [q(-0.6, -0.21), q(-0.8, 1.28), q(0.5, 2.24), q(1.42, 2.26)], [0.24, 0.15, 0.13, 0.06], 12, 6)
  const pts = [q(-2.39, 0.62), q(-1.41, 1.69), q(-0.33, 2.55), q(0.78, 2.88), q(1.56, 2.64), q(1.95, 2.26)]
  f.arc(0x086178, pts, [0.077, 0.23, 0.49, 0.59, 0.48, 0.18], 19, 10)
  f.arc(
    gold,
    pts.map(([x, y, z]) => [x, y - 0.16, z]),
    [0.056, 0.16, 0.41, 0.5, 0.4, 0.06],
    16,
    8,
  )
  f.arc(
    0x106389,
    [q(1.21, 2.93), q(1.78, 2.65), q(2.16, 2.29), q(2.78, 1.97)],
    [0.29, 0.37, 0.14, 0.037],
    13,
    8,
  )
  f.rod(gold, q(1.83, 2.26), q(2.78, 1.95), 0.12, 0.023, 7)
  for (const d of sides) {
    f.oval(dark, q(1.54, 2.69, 0.44 * d), 0.146, 0.14, 0.08)
    f.oval(ice, q(1.55, 2.71, 0.51 * d), 0.081, 0.081, 0.034)
    f.arc(
      gold,
      [q(1.48, 2.91, 0.37 * d), q(0.73, 3.21, 0.48 * d), q(-0.38, 2.79, 0.42 * d), q(-1.55, 1.76, 0.2 * d)],
      [0.02, 0.054, 0.041, 0.006],
      13,
      5,
    )
    f.arc(
      blue,
      [q(0.89, 2.58, 0.44 * d), q(0.31, 2.21, 0.77 * d), q(-0.31, 1.57, 0.96 * d)],
      [0.203, 0.163, 0.012],
      10,
      6,
    )
    f.arc(
      gold,
      [q(-2.26, 0.78), q(-2.65, 0.61, 0.41 * d), q(-3.27, 0.84, 0.83 * d)],
      [0.14, 0.21, 0.012],
      9,
      6,
    )
  }
  for (let i = 0; i < 5; i++) {
    const r = i / 4
    f.arc(
      i === 0 ? gold : band,
      [
        q(0.37 - r, 3.28 - r * 0.55),
        q(-0.09 - r * 0.87, 3.71 - r * 0.59),
        q(-0.96 - r * 0.45, 3.89 - r * 0.88),
      ],
      [0.11, 0.095, 0.006],
      7,
      5,
    )
  }
  f.finish(0)
}
export function rainBridge(group, batch, moving) {
  const { x, z, w, h, d } = rainrunner
  const f = batch(x, z)
  f.finish(0.7)
  f.box(dark, [x, h - 0.55, z], 2 * w, 0.88, d * 2)
  for (const s of sides) {
    for (const [v, y, width, height, c] of [
      [3.19, -0.06, 1.58, 0.12, blue],
      [2.45, 0.006, 0.12, 0.038, gold],
      [2.61, 0.008, 0.046, 0.034, ice],
      [3.95, 0.002, 0.095, 0.07, bronze],
      [4, -0.54, 0.18, 0.17, gold],
      [4, -0.78, 0.16, 0.054, ice],
    ])
      f.box(c, [x, h + y, z + v * s], w * 2, height, width)
    for (let i = 0; i < 7; i++) {
      const p = (u, y, v = 4) => [x + 7 * (i - 3) + u, h + y, z + s * v]
      for (const q of sides) {
        f.arc(
          bronze,
          [p(0, -0.56), p(q * 0.7, -2.14), p(q * 2.7, -2.46), p(q * 3.5, -3.93)],
          [0.31, 0.26, 0.11, 0.016],
          12,
          6,
        )
        f.arc(
          gold,
          [p(0, -0.56), p(q * 0.86, -1.69), p(q * 2.4, -1.43), p(q * 3.5, -0.51)],
          [0.17, 0.094, 0.069, 0.023],
          11,
          6,
        )
        f.arc(
          gold,
          [p(q * 3.5, 0.015, 3.8), p(q * 1.35, 0.015, 2.9), p(0, 0.015, 3.8)],
          [0.041, 0.056, 0.018],
          11,
          5,
        )
      }
      f.rod(blue, p(0, -0.19), p(0, -3.29), 0.39, 0.015, 8)
      f.oval(ice, p(0, -1.27, 4.23), 0.146, 0.52, 0.142)
      f.oval(ice, p(0, 0.02, 3.26), 0.44, 0.032, 0.17)
    }
  }
  const clock = { value: 0 }
  const water = new T.Mesh(
    new T.PlaneGeometry(2 * w, 4.88),
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: `varying vec2 tile;void main(){tile=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 tile;
      uniform float clock;
      float line(float d,float w){return 1.-smoothstep(w,w+max(.012,fwidth(d)),abs(d));}
      void main(){
        float u=tile.x,v=abs(tile.y);
        float drift=u+clock*4.;
        float seam=sin(u*2.7+.86*sin(v*4.+drift)+v*3.-clock*.73);
        float foam=pow(max(0.,cos(drift*1.95+v*5.+seam)),8.);
        float cell=mod(u+sqrt(max(.0,1.21-pow(mod(v,.98),2.))),1.75);
        float trace=line(cell-.2,.028)*smoothstep(.2,2.,v);
        float ripple=sin(u*21.+v*10.+sin(clock+u*5.));
        float path=line(mod(drift-v*.67,6.)-1.,.092)*(1.-smoothstep(.32,1.71,v));
        vec3 c=mix(vec3(.021,.055,.17),vec3(.037,.37,.45),.41+seam*.16+ripple*.046+foam*.36);
        c+=vec3(.25,.55,.49)*trace+vec3(.41,.89,.92)*path;
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  )
  water.rotation.x = -Math.PI / 2
  water.position.set(x, h + 0.014, z)
  group.add(water)
  for (const a of crossings) {
    const b = batch(a.x, a.z)
    const p = (u, v, y) => [a.x + a.dx * u, a.y + y, z + v]
    for (const s of sides) {
      dolphin(b, p, s)
      for (let i = 0; i < 3; i++) {
        const u = (i - 1) * 1.28
        b.rod('#ffdc78', p(u + 0.5, 0, 0.099), p(u - 0.55, s * 1.61, 0.099), 0.112, 0.045, 7)
      }
      for (let i = 0; i < 6; i++) {
        const v = 2.3 + 0.21 * i
        b.arc(
          i % 2 ? gold : ice,
          [
            p(2.42 - i * 0.34, s * 1.42, 0.09),
            p(1 - i * 0.52, s * v, 0.11),
            p(-1 - i * 0.47, s * (v + 0.34), 0.092),
          ],
          [0.032, 0.117, 0.013],
          13,
          6,
        )
      }
    }
  }
  f.finish(0)
  // The split spray follows the same low arc as the dash through the central jet.
  const count = 38
  const stream = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0x83fbff }),
    count * 2,
  )
  stream.frustumCulled = false
  const pose = new T.Object3D()
  group.add(stream)
  stream.userData.release = () => {
    stream.dispose()
    stream.geometry.dispose()
    stream.material.dispose()
    water.geometry.dispose()
    water.material.dispose()
  }
  moving.push((time, g) => {
    clock.value = time
    water.visible = g.p.distanceToSquared(water.position) < 135 ** 2
    stream.visible = g.p.y > 8 && Math.abs(g.p.z - z) < 34 && Math.abs(g.p.x + 95) < 76
    if (!stream.visible) return
    let brightness = 1
    for (const e of g.enemies) {
      const arc = e.vault
      if (!arc?.gap || !(arc.deck.storm || arc.deck.rainrunner)) continue
      brightness = Math.min(brightness, Math.max(0, 1 - 5 * arc.progress, 10 * arc.progress - 9))
    }
    stream.visible = brightness > 0
    if (!stream.visible) return
    const dir = g.journey.slingRide?.rainrunner ? g.journey.slingRide.target === crossings[1] : g.p.x > -96
    const a = crossings[dir ? 0 : 1],
      b = crossings[dir ? 1 : 0]
    let k = 0
    for (let i = 0; i < count; i++) {
      const u = ((i + time * 19) % count) / count
      const scale = (0.042 + Math.sin(Math.PI * u) * 0.063) * brightness
      for (const s of sides) {
        pose.position.set(
          a.x + (b.x - a.x) * u,
          0.17 + a.y + (b.y - a.y) * u + lift * duration ** 2 * u * (1 - u),
          z + s * (2.08 + 0.31 * Math.sin(Math.PI * u)),
        )
        pose.rotation.z = Math.atan((b.y - a.y + lift * duration ** 2 * (1 - 2 * u)) / (b.x - a.x))
        pose.scale.set(2.36 * scale, scale, scale)
        pose.updateMatrix()
        stream.setMatrixAt(k++, pose.matrix)
      }
    }
    stream.instanceMatrix.needsUpdate = true
  })
}
