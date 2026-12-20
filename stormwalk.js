import * as T from 'three'
import { stormwalk, stormSteps, conductorOffset } from './atlas.js'
import { elevation } from './layouts.js'
import { forge } from './forge.js'
import { stone } from './finish.js'
const { cos, sin, PI } = Math
const sides = [-1, 1]
const blue = 0x203755,
  dark = 0x18152c,
  copper = 0xc67c39,
  gold = 0xffcf88,
  aqua = '#72fafa',
  violet = '#9f68ff'
export function stormBridge(group, batch, moving, terrain) {
  const { x, z, w, d, h } = stormwalk
  const f = batch(x, z)
  const p = (a, b, c) => [x + a, h + b, z + c]
  f.box(blue, [x, 5.6, 102], 2 * w, 11.2, 6)
  for (const s of sides) {
    for (const y of [4, 7, 9, 10.8]) f.box(copper, [x, y, 102 + s * 3], 2 * w, 0.12, 0.17)
    for (let j = -3; j <= 3; j++)
      f.rod(dark, [x + j * 1.14, 0, 102 + s * 3], [x + j * 1.14, 11.25, 102 + s * 3], 0.3, 0.16, 7)
  }
  f.finish(0.73)
  f.box(dark, p(0, -0.47, 0), 2 * w, 0.66, d * 2)
  for (const s of sides) {
    // A stepped canopy reads as a landing spot even from below the lip.
    const at = (u, v, a = 0.08) => p(u, v, s * (d + a))
    for (const [a, b, c] of [
      [-0.23, 0.095, copper],
      [-0.65, 0.14, gold],
      [-0.91, 0.094, blue],
    ])
      f.rod(c, at(-w, a), at(w, a), b, b, 8)
    for (let j = -5; j <= 5; j++) {
      const u = j * 0.76
      f.rod(copper, at(u, -0.58), at(u, -1.03), 0.17, 0.08, 6)
      f.oval(violet, at(u, -0.41, 0.148), 0.08, 0.12, 0.08)
    }
    for (const side of sides) {
      for (let i = 0; i < 4; i++) {
        const a = 0.27 * i
        const pt = (u, v) => at(side * u, v, 0.24)
        f.arc(
          i % 2 ? gold : copper,
          [
            pt(0.29, -0.48 - a * 0.47),
            pt(1.09, -1.07 - a * 0.48),
            pt(2.42 - a * 0.44, -0.69 - a * 0.78),
            pt(3.88 - a * 1.66, -0.28 - a * 0.69),
          ],
          [0.08, 0.16, 0.13, 0.024],
          17,
          6,
        )
      }
      for (let i = 0; i < 2; i++)
        f.rod('#ffbb50', at(0, -0.36 - i * 0.36, 0.45), at(side * 0.53, -0.75 - i * 0.36, 0.45), 0.072, 0.078)
    }
    for (const off of [2, 6, 10, 14]) {
      const v = s * (d - off)
      for (const r of [1.32, 1.58]) f.hoop(copper, p(0, -0.836, v), r, 0.061, PI / 2, 0, 0, 24)
      for (const wing of sides) {
        f.arc(
          gold,
          [
            p(wing * w, -0.72, v - 2),
            p(wing * 2.7, -0.99, v - 1.6),
            p(wing * 1.42, -0.9, v),
            p(wing * 2.7, -0.99, v + 1.6),
            p(wing * w, -0.72, v + 2),
          ],
          [0.11, 0.087, 0.11],
          16,
          5,
        )
      }
    }
  }
  for (let i = 0; i < 36; i++) {
    const off = i - 17.5
    f.box(i % 2 ? blue : 0x284654, p(0, -0.085, off), w * 2, 0.17, 0.97)
    if (i % 3 === 0)
      for (const s of sides) {
        const u = s * (w - 0.61)
        f.rod(gold, p(u, 0.018, off), p(u, 0.084, off), 0.093, 0.085, 6)
        f.rod(aqua, p(s * 3, 0.025, off), p(s * 2.35, 0.025, off - Math.sign(off) * 0.68), 0.041, 0.083)
      }
  }
  for (const s of sides) {
    for (const a of [w - 0.15, w - 1.11]) f.rod(copper, p(s * a, 0, -d), p(s * a, 0, d), 0.071)
    for (const y of [-0.7, -0.2]) f.rod(gold, p(s * w, y, -d), p(s * w, y, d), 0.1)
    for (const n of [-6, 6]) {
      const at = (u, y) => p(s * w, y, n + u)
      f.arc(
        blue,
        [at(-6, -0.63), at(-3, -1.34), at(0, -2.16), at(3, -1.34), at(6, -0.63)],
        [0.25, 0.32, 0.44, 0.32, 0.25],
        22,
        7,
      )
      f.rod(copper, at(0, -0.4), at(0, -3.02), 0.3, 0)
    }
    for (const i of [-1, 0, 1]) {
      const a = conductorOffset(s,i)
      const at = (u, v) => p(s * u, v, a)
      f.rod(dark, at(w, -0.7), at(w, 2.38), 0.44, 0.24, 10)
      for (let j = 0; j < 7; j++)
        f.rod(j % 2 ? copper : blue, at(w, 0.35 + j * 0.21), at(w, 0.44 + j * 0.21), 0.46, 0.38, 12)
      for (const side of sides) {
        f.arc(
          copper,
          [at(w, 1.66), at(w + side * 0.61, 2.12), at(w + side * 0.77, 2.74), at(w + side * 0.48, 3.8)],
          [0.24, 0.15, 0.13, 0.025],
          14,
          6,
        )
      }
      f.oval(violet, at(w, 2.75), 0.36, 0.63, 0.36)
      f.hoop(gold, at(w, 2.75), 0.58, 0.043, PI / 2)
      if (!i) {
        const arch = [at(w, 1.63), at(w + 0.57, 4.27), at(w - 0.53, 6.17), at(1.71, 7.36), at(0, 8.36)]
        for (const [color, depth, width] of [
          [blue, 0, 0.49],
          [gold, 0.4, 0.1],
          [gold, -0.4, 0.1],
        ]) {
          f.arc(
            color,
            arch.map(([a, b, c]) => [a, b, c + depth]),
            [width, width, width * 0.6],
            27,
            8,
          )
        }
      }
    }
  }
  for (const [i, t] of stormSteps.entries()) {
    const q = (a, b) => {
      const X = t.x + a,
        Z = t.z + b * (i ? -1 : 1)
      return [X, elevation(terrain, X, Z) + 0.145, Z]
    }
    // Matched shell outlines and a pair of launch arrows at each lip.
    for (const s of sides) {
      const a = s * 0.29
      for (const b of [-0.22, 0.22]) f.rod(gold, q(a + b, -0.83), q(a + b, 0.18), 0.046)
      for (const b of [-0.84, -0.63, 0.18])
        f.rod(b < -0.8 ? gold : '#ff8a37', q(a - 0.23, b), q(a + 0.23, b), 0.068)
      for (const b of [0.58, 1.07]) f.rod('#ffdc72', q(s * 0.85, b), q(0, b + 0.54), 0.101, 0.064)
      for (let j = 0; j < 22; j++) {
        const point = (k) => q(1.9 * s * sin((k * PI) / 22), 1.9 * cos((k * PI) / 22))
        f.rod(j % 3 ? copper : '#ffae45', point(j), point(j + 1), 0.072, 0.072, 6)
      }
    }
  }
  f.finish(0)
  const fx = forge(stone, true)
  for (const r of [2.28, 2.66]) fx.hoop(gold, [0, 0, 0], r, 0.059, 0, 0, 0, 60)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    const pt = (d, b = 0) => [cos(a + b) * d, sin(a + b) * d, 0]
    fx.rod(i % 3 ? aqua : violet, pt(2.32), pt(i % 3 ? 2.54 : 2.99), 0.088, 0.025, 6)
    if (i % 3 === 0)
      fx.arc(
        copper,
        [pt(2.61), pt(3.21, 0.19), pt(3.32, 0.37), pt(2.68, 0.78)],
        [0.079, 0.17, 0.067, 0.041],
        16,
        5,
      )
  }
  const dial = fx.mesh()
  const surge = new T.Mesh(
    new T.PlaneGeometry(8.94, 36),
    new T.ShaderMaterial({
      uniforms: { age: { value: 0 }, grain: stone.uniforms.grain },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 q;
   void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float age;uniform sampler2D grain;varying vec2 q;
   void main(){
     float v=abs(q.y);
     float wave=v-75.*age;
     float fade=smoothstep(-47.,-1.,wave)*(1.-smoothstep(.0,3.,wave));
     float x=abs(q.x)-2.94;
     vec3 f=texture2D(grain,vec2(q.y*.17,age*1.3)).rgb;
     float j=x-(f.x+f.z-1.)*.86;
     float pulse=.14+.85*pow(max(0.,1.-abs(wave)*.14),2.);
     float streak=1.-smoothstep(.012,.087,abs(j));
     float split=1.-smoothstep(.006,.044,abs(x+(f.y-.5)*1.6));
     float core=streak+split*.64;
     gl_FragColor=vec4((vec3(.76,1.,1.)*core+vec3(.025,.43,1.)*(pulse+.32)/(1.+j*j*5.))*fade,1.);
   }`,
    }),
  )
  surge.position.set(x, h + 0.123, z)
  surge.rotation.x = -PI / 2
  surge.userData.release = () => {
    surge.geometry.dispose()
    surge.material.dispose()
  }
  group.add(surge)
  dial.position.set(x, h + 2.42, z)
  group.add(dial)
  moving.push((time, g) => {
    dial.visible = Math.abs(g.p.x - x) < 130 && Math.abs(g.p.z - z) < 130
    surge.visible = false
    if (!dial.visible) return
    const age = g.time - (g.journey.stormAt ?? -30)
    surge.visible = age < 0.89
    surge.material.uniforms.age.value = age
    dial.rotation.z = time * 0.55 + Math.min(age, 1) * 4
    dial.scale.setScalar(age < 0.32 ? 1 + age * 2 : age < 14 ? 0.1 + (0.21 * age) / 14 : 1)
    dial.position.y = h + 2.42 + (age < 14 && age >= 0.32 ? 3.9 : 0)
  })
}
