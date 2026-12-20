import * as T from 'three'
import { deckFuse, mineReach } from './mines.js'
import { forge } from './forge.js'
import { skin, stone } from './finish.js'
import { glow, PI, sin, cos } from './art.js'

const brass = 0xe69d47,
  deep = 0x1b1038,
  blue = 0x2454af,
  ivory = 0xffdb9c,
  hot = '#ff7014',
  light = '#fff878',
  ice = '#53fff5'
const radial = (a, r, y) => [sin(a) * r, y, cos(a) * r]
export function stormbell() {
  const f = forge(skin)
  f.finish(0.42)
  f.oval(deep, [0, 0, 0], 1.15, 0.88, 1.08)
  f.oval(hot, [0, -0.42, 0], 0.72, 0.82, 0.72)
  f.oval(light, [0, -0.78, 0], 0.55, 0.55, 0.55)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const p = (r, y, d = 0) => radial(a + d, r, y)
    f.arc(
      i % 2 ? blue : 0x432080,
      [p(0.02, 1.28), p(0.63, 1.13), p(1.11, 0.63), p(1.32, 0.19), p(1.58, 0.04)],
      [0.085, 0.27, 0.39, 0.34, 0.026],
      16,
      8,
    )
    f.arc(
      i % 2 ? brass : ice,
      [p(0.07, 1.36), p(0.66, 1.41), p(1.38, 0.9), p(1.6, 0.33), p(1.59, 0.04)],
      [0.012, 0.041, 0.046, 0.026, 0.008],
      15,
      5,
    )
    f.pose(49)
    f.arc(brass, [p(0.43, -1.28), p(0.83, -0.75), p(0.9, -0.47), p(1.11, -0.16)], [0.008, 0.07, 0.155, 0.13])
    f.oval(hot, p(1.15, -0.09), 0.13, 0.14, 0.13)
    f.pose(0)
  }
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z]
    crown(f, p, s)
    f.arc(
      brass,
      [p(0.07, 0.1, 1.25), p(0.29, 0.12, 1.54), p(0.66, 0.34, 1.49), p(1.1, 0.4, 1.19)],
      [0.045, 0.12, 0.134, 0.003],
    )
    f.oval(deep, p(0.4, 0.011, 1.33), 0.47, 0.219, 0.23, 0, 0.24 * s, 0.34 * s)
    f.oval(light, p(0.38, 0.015, 1.477), 0.329, 0.109, 0.115, 0, 0.24 * s, 0.34 * s)
    f.oval(deep, p(0.36, 0.01, 1.58), 0.032, 0.121, 0.046)
    f.arc(
      0x282054,
      [p(0.04, -0.095, 1.49), p(0.41, -0.162, 1.51), p(0.93, 0.04, 1.37), p(1.46, 0.39, 1.17)],
      [0.031, 0.126, 0.184, 0.008],
      16,
      8,
    )
    f.arc(
      ice,
      [p(0.12, -0.163, 1.52), p(0.45, -0.241, 1.56), p(0.96, -0.036, 1.44), p(1.36, 0.281, 1.23)],
      [0.004, 0.022, 0.021, 0.002],
      12,
      5,
    )
    f.pose(50 * s)
    f.arc(
      0x512d75,
      [p(0.84, -0.07, 1.21), p(0.61, -0.39, 1.33), p(0.36, -0.63, 1.32), p(0.15, -0.94, 1.23)],
      [0.16, 0.19, 0.142, 0.006],
      16,
      8,
    )
    f.arc(
      ivory,
      [p(0.62, -0.37, 1.43), p(0.45, -0.53, 1.46), p(0.31, -0.71, 1.4), p(0.25, -1.08, 1.26)],
      [0.095, 0.103, 0.071, 0.003],
      14,
      7,
    )
    f.closeup(() => {
      for (let i = 0; i < 4; i++) {
        const u = 0.74 - 0.107 * i,
          h = -0.23 - 0.13 * i
        f.rod(ivory, p(u, h, 1.39), p(u - 0.16, h - 0.18, 1.41), 0.055, 0, 6)
      }
    })
    f.pose(0)
  }
  f.arc(
    brass,
    [
      [0, -0.32, 1.43],
      [0, 0.24, 1.58],
      [0, 0.91, 1.29],
      [0, 1.48, 0.86],
      [0, 2.1, 0.94],
    ],
    [0.018, 0.107, 0.173, 0.089, 0.001],
    18,
    8,
  )
  f.oval(ice, [0, 0.64, 1.55], 0.066, 0.258, 0.081)
  f.hoop(brass, [0, 1.36, 0], 0.56, 0.043, PI / 2)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4
    const strand = f
    strand.pose(51 + i)
    strand.finish(0.32)
    const len = 1.48 + 0.92 * (i % 2) + 0.32 * sin(a * 3)
    const p = (u, v, d = 0) => [
      d * cos(a) + (0.94 + u) * sin(a),
      -0.21 - v * len,
      (0.94 + u) * cos(a) - d * sin(a),
    ]
    strand.arc(
      i % 2 ? blue : deep,
      [p(0, 0), p(0.24, 0.23), p(0.13, 0.5, 0.13), p(0.36, 0.8, 0.36), p(0.68, 1, 0.28)],
      [0.17, 0.142, 0.115, 0.07, 0.008],
      18,
      7,
      0.13,
    )
    strand.arc(
      i % 2 ? hot : ice,
      [p(0.14, 0.02), p(0.38, 0.23), p(0.24, 0.5, 0.14), p(0.42, 0.8, 0.38), p(0.68, 1, 0.28)],
      [0.031, 0.034, 0.027, 0.014, 0.003],
      17,
      5,
    )
    strand.oval(brass, p(0.35, 0.8, 0.36), 0.12, 0.18, 0.12)
    strand.oval(i % 2 ? light : ice, p(0.69, 1, 0.28), 0.061, 0.12, 0.061)
    strand.closeup(() => {
      const band = (t) => p(0.13 + 0.23 * t * t, 0.5 + 0.3 * t, 0.13 + 0.23 * t)
      for (let j = 1; j <= 3; j++) {
        const t = j / 4
        strand.rod(brass, band(t - 0.031), band(t + 0.031), 0.14 - 0.045 * t, 0.14 - 0.045 * t, 9)
      }
    })
  }
  const body = f.mesh()
  body.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 4.7)
  glow(body, 0xff560d, 0, -0.9, 0.45, 4, 0.63)
  return body
}
function crown(f, p, s) {
  const stem = [
    p(0.79, 0.58, 0.48),
    p(1.34, 0.83, 0.3),
    p(1.82, 1.18, 0.04),
    p(2.07, 1.91, -0.26),
    p(1.86, 2.43, -0.44),
  ]
  f.arc(0x311a50, stem, [0.284, 0.31, 0.234, 0.12, 0.005], 26, 10, 0.072)
  f.arc(
    ivory,
    [p(1.18, 0.83, 0.55), p(1.78, 1.21, 0.23), p(2.01, 1.92, -0.13), p(1.86, 2.43, -0.44)],
    [0.11, 0.121, 0.066, 0.002],
    18,
    7,
  )
  f.pose(59 * s)
  for (let i = 0; i < 3; i++) {
    const u = 1.35 + 0.24 * i,
      y = 0.94 + 0.225 * i,
      z = 0.22 - 0.18 * i
    const a = p(u, y, z),
      b = p(u + 0.35, y + 0.04, z - 0.12),
      c = p(u + 0.81 - 0.11 * i, y + 0.18 + 0.15 * i, z - 0.24),
      d = p(u + 1 - 0.18 * i, y + 0.48 + 0.26 * i, z - 0.31)
    f.arc(i % 2 ? brass : 0x492782, [a, b, c, d], [0.154, 0.121, 0.065, 0.003], 14, 7)
    f.arc(
      ice,
      [
        p(u, y - 0.102, z + 0.09),
        p(u + 0.36, y - 0.043, z - 0.04),
        p(u + 0.81 - 0.11 * i, y + 0.134 + 0.15 * i, z - 0.18),
        d,
      ],
      [0.009, 0.044, 0.023, 0.002],
      14,
      5,
    )
  }
  f.arc(
    ice,
    [
      p(0.81, 0.8, 0.71),
      p(1.32, 1.12, 0.54),
      p(1.66, 1.36, 0.23),
      p(1.94, 1.94, -0.13),
      p(1.86, 2.43, -0.44),
    ],
    [0.015, 0.042, 0.026, 0.022, 0.001],
    19,
    6,
  )
  f.pose(0)
}
export function bellCharge(e) {
  return Math.max(e.tell, T.MathUtils.smoothstep(e.strike, 0.05, 1))
}
export function rippleBell(m, e) {
  const pulse = sin(e.age * 3.2) * 0.033 + bellCharge(e) * 0.032 - sin(PI * e.strike) * 0.063
  m.scale.set(m.scale.x * (1 + pulse), m.scale.y * (1 - pulse), m.scale.z * (1 + pulse))
}
export function mineEffects() {
  // The reticle marks the locked crossing. A dotted filament shortens
  // behind it as the pod covers the remaining distance.
  const lane = new T.Mesh(
    new T.CylinderGeometry(0.062, 0.062, 1, 6, 1, true).rotateX(PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float u;void main(){
        u=position.z*length(modelMatrix[2].xyz);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying float u;void main(){
        float dotMask=smoothstep(.03,.16,fract(u*1.6))*(1.-smoothstep(.42,.54,fract(u*1.6)));
        gl_FragColor=vec4(1.,.19,.018,.27+.73*dotMask);
      }`,
    }),
  )
  const target = forge(stone)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 4
    const at = (u, r) => [cos(a) * r - sin(a) * u, sin(a) * r + cos(a) * u, 0]
    target.arc('#ff2710', [at(-0.24, 1.14), at(0, 0.8), at(0.24, 1.14)], [0.028, 0.084, 0.028], 8, 5)
    target.rod(light, at(0, 0.57), at(0, 0.74), 0.036, 0.016, 5)
    target.rod('#ff4518', at(0, 0.18), at(0, 0.4), 0.065, 0.024, 5)
  }
  target.hoop(deep, [0, 0, 0], 0.217, 0.076, 0, 0, 0, 24)
  target.hoop('#fff3bc', [0, 0, 0.065], 0.2, 0.032, 0, 0, 0, 24)
  target.oval('#ff1105', [0, 0, 0], 0.132, 0.132, 0.057)
  const crossing = target.mesh()
  const midpoint = new T.Vector3()
  const f = forge(stone)
  f.oval(hot, [0, 0, 0], 0.49)
  f.finish(0.75)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    f.arc(
      deep,
      [radial(a, 0.02, 0.56), radial(a, 0.54, 0.2), radial(a, 0.52, -0.21), radial(a, 0.02, -0.59)],
      [0.04, 0.083, 0.073, 0.04],
      10,
    )
    f.rod(brass, radial(a, 0.53, 0), radial(a, 0.97, 0), 0.16, 0.005)
    f.oval(light, radial(a, 0.72, 0), 0.085)
  }
  const pod = f.mesh()
  const lens = forge(stone)
  lens.hoop(deep, [0, 0, 0.47], 0.345, 0.088)
  lens.hoop(light, [0, 0, 0.53], 0.286, 0.033)
  lens.oval(0x44112b, [0, 0, 0.54], 0.27, 0.27, 0.11)
  lens.oval(light, [0, 0, 0.61], 0.15, 0.15, 0.084)
  const eye = lens.mesh()
  glow(pod, 0xff5b0d, 0, 0, 0, 3.8, 0.66)
  const cage = forge(stone)
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2,
      p = (b, r = 1) => [r * cos(a + b), r * sin(a + b), 0]
    cage.arc('#ff4014', [p(-0.52), p(0), p(0.52)], [0.014, 0.06, 0.014], 12, 5)
    cage.rod(light, p(0, 1.16), p(0, 0.82), 0.068, 0.001)
  }
  const fuse = cage.mesh()
  const anchor = forge(stone)
  for (let i = 0; i < 6; i++) {
    const angle = (i * PI) / 3
    const at = (r, y) => [cos(angle) * r, y, sin(angle) * r]
    anchor.arc(
      deep,
      [at(0.28, -0.12), at(0.58, -0.06), at(0.84, -0.27), at(0.93, -0.78)],
      [0.09, 0.135, 0.11, 0.015],
      10,
      6,
    )
    anchor.oval(brass, at(0.58, -0.06), 0.16, 0.16, 0.16)
    anchor.rod(light, at(0.87, -0.25), at(0.94, -0.66), 0.044, 0.01)
  }
  const feet = anchor.mesh()
  // Only one mine can attach to the car. Draw its radius in local deck
  // coordinates so the warning follows the bend and stops at the rails.
  const hazard = new T.Mesh(
    new T.PlaneGeometry(8, 10).rotateX(-PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { left: { value: 1 }, reach: { value: mineReach } },
      vertexShader: `varying vec2 deck;
      void main(){deck=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float left,reach;
      varying vec2 deck;
      void main(){
        vec2 p=deck+vec2(0.,3.85);
        float r=length(p);
        if(r>reach)discard;
        float angle=atan(p.x,p.y);
        float edge=smoothstep(reach-.16,reach-.085,r);
        float teeth=step(.24,fract((angle+3.14159)*5.093))*step(reach-.4,r);
        float wave=1.-smoothstep(.02,.16,abs(r-reach*left));
        float stripe=step(.48,fract(1.35*(p.y-abs(p.x)*.58)));
        float flash=.5+.5*cos(left*31.416);
        float hot=max(edge,max(.72*teeth,wave));
        vec3 color=mix(vec3(.92,.025,.014),vec3(1.,.75,.24),hot*(.65+.35*flash));
        gl_FragColor=vec4(color,.32+.14*stripe+.12*flash+.53*hot);
      }`,
    }),
  )
  return (get, g) => {
    for (const a of g.mines) {
      const m = get(a, pod)
      m.position.copy(a.m)
      const attached = a.phase === 'attached'
      const lock = a.phase === 'lock' || attached
      if (a.crossing) {
        const path = get(a.lane, lane)
        const mark = get(a.crossing, crossing)
        const remaining = midpoint.subVectors(a.crossing, a.m).dot(a.aim)
        const close = T.MathUtils.smoothstep(g.p.distanceTo(a.crossing), 1.6, 4)
        mark.position.copy(a.crossing)
        mark.lookAt(g.p)
        mark.rotateZ(a.age * 1.64)
        mark.scale.setScalar(
          close * (lock ? 1 + 0.44 * a.timer : Math.min(1, Math.max(0.35, remaining * 0.056))),
        )
        path.visible = remaining > 0.8 && close > 0.01
        if (path.visible) {
          path.position.lerpVectors(a.m, a.crossing, 0.5)
          path.lookAt(a.crossing)
          const pulse = 1 + 0.38 * cos(a.timer * 31.416)
          path.scale.set(pulse, pulse, remaining)
        }
      }
      if (attached) {
        const claws = get(a.origin, feet)
        claws.position.copy(a.m)
        const spread = T.MathUtils.smoothstep(deckFuse - a.timer, 0, 0.135)
        claws.scale.set(0.32 + 0.68 * spread, 0.4 + 0.6 * spread, 0.32 + 0.68 * spread)
        const area = get(a.end, hazard)
        area.position.set(g.tram.x, g.tram.h + 0.21, g.tram.z)
        area.material.uniforms.left.value = a.timer / deckFuse
      }
      m.rotation.set(a.age * 2, a.age * 4, a.age)
      const face = get(a.velocity, eye)
      face.position.copy(a.m)
      face.lookAt(g.p)
      m.scale.setScalar(lock ? 1 + 0.16 * sin(g.time * 29) : 0.94)
      if (attached) m.scale.multiplyScalar(0.71)
      if (a.crossing) m.scale.multiplyScalar(T.MathUtils.smoothstep(a.m.distanceTo(g.p), 0.41, 2.38))
      face.scale.copy(m.scale)
      if (lock) {
        const ring = get(a.aim, fuse)
        ring.position.copy(a.m)
        ring.lookAt(g.p)
        ring.rotateZ(g.time * 3.7)
        ring.scale.setScalar((0.91 + 0.42 * a.timer) * (attached ? 0.76 : 1))
      }
    }
  }
}
