import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { pulseDuration, pulseReach, pulseStart } from './beaconPulse.js'
import { glow } from './art.js'
const { cos, sin, PI } = Math
const gold = 0xf5bd6b,
  dark = 0x291e34

// Local Z points outwards. The root is fixed at the lantern collar.
function leaf(east, light) {
  const f = forge(stone)
  const n = 20
  function point(t, s, dy = 0) {
    const w = 2.84 * Math.pow(Math.max(0, sin(t * PI)), 0.68) * (0.62 + 0.52 * t)
    return [s * w, 18 * t, 2.4 * sin(PI * t) - 3.55 * t + dy + Math.abs(s) * w * 0.41]
  }
  const pos = [],
    indices = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= 6; j++) {
      pos.push(...point(i / n, j / 3 - 1))
      const v = i * 7 + j
      if (i && j) indices.push(v - 8, v - 1, v, v, v - 7, v - 8)
    }
  const surface = new T.BufferGeometry()
  surface.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  f.finish(0.62)
  f.add(surface, east ? 0x972d53 : 0x1d6e72, [0, 0, 0])
  surface.setIndex(indices.reverse())
  surface.computeVertexNormals()
  f.add(surface, east ? 0x551d42 : 0x174555, [0, 0, 0])
  surface.dispose()
  const line = (s, d = 0) => Array.from({ length: 11 }, (_, i) => point(i * 0.1, s, d))
  f.arc(gold, line(0), [0.47, 0.36, 0.25, 0.16, 0.03], 22)
  for (const s of [-1, 1]) {
    f.arc(gold, line(s), [0.12, 0.19, 0.15, 0.035], 22, 6)
    f.arc(light, line(0, s * 0.31), [0.14, 0.11, 0.08, 0.008], 22, 6)
    for (let i = 1; i <= 5; i++) {
      const t = i * 0.126
      f.arc(
        i % 2 ? light : gold,
        [point(t, 0), point(t + 0.09, 0.52 * s), point(t + 0.21, 0.96 * s)],
        [0.12, 0.08, 0.025],
        8,
        5,
      )
    }
  }
  return f.mesh()
}

function wave(terrace, color) {
  const { w, d, sx, sz, h } = terrace
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    uniforms: {
      age: { value: 0 },
      ink: { value: new T.Color(color) },
      slope: { value: new T.Vector4(w, d, sx, sz) },
    },
    vertexShader: `
      uniform vec4 slope;
      varying vec2 pt;
      void main(){
        pt=position.xy;
        vec2 relief=(slope.xy-abs(pt))*slope.zw;
        float y=max(0.,min(${h.toFixed(3)},min(relief.x,relief.y)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt.x,y+.125,pt.y,1.);
      }`,
    fragmentShader: `
      uniform float age;
      uniform vec3 ink;
      varying vec2 pt;
      void main(){
        float r=length(pt);
        float offset=mix(${pulseStart.toFixed(2)},${pulseReach.toFixed(2)},age)-r;
        float a=atan(pt.y,pt.x);
        float front=1.-smoothstep(.06,.32,abs(offset));
        float lace=1.-smoothstep(.04,.18,abs(offset-1.6-.81*cos(12.*a)));
        float tail=exp(-abs(offset)*1.17);
        float arc=pow(max(0.,cos(a*30.+age*4.)),6.);
        float fade=(1.-smoothstep(.79,1.,age))*smoothstep(0.,.07,age);
        gl_FragColor=vec4((ink*(tail+lace*.54)+vec3(1.,.72,.38)*(front+tail*arc))*fade,1.);
      }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(38, 38, 86, 86), mat)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.userData.release = () => {
    mat.dispose()
    mesh.geometry.dispose()
  }
  return mesh
}

export function blossom(group, batch, moving, terrain, x, z, h, color) {
  const east = x > 0,
    mask = east ? 32 : 16
  const f = batch(x, z)
  const collar = h + 8.6
  const leaves = []
  const original = leaf(east, color)
  for (let i = 0; i < 8; i++) {
    const a = (PI * (i + 0.5)) / 4
    const l = i ? original.clone() : original
    l.rotation.order = 'YXZ'
    l.rotation.y = a
    l.position.set(x + 4.4 * sin(a), collar, z + 4.4 * cos(a))
    leaves.push(l)
    group.add(l)
    const p = (r, y) => [x + r * sin(a), h + y, z + r * cos(a)]
    f.arc(gold, [p(7, 0.1), p(7.43, 4), p(6.6, 7), p(4.4, 8.6)], [0.38, 0.22, 0.32, 0.54], 16)
    f.arc(color, [p(6.95, 0.07), p(7.19, 4), p(6.23, 7), p(4.4, 8.27)], [0.064, 0.061, 0.099, 0.18], 16)
    f.oval(dark, p(4.4, 8.6), 0.66)
    f.oval(gold, p(4.4, 8.6), 0.77, 0.31, 0.77)
  }
  for (const r of [3.87, 4.52, 5.04]) f.hoop(gold, [x, collar, z], r, 0.161, PI / 2)
  f.hoop(color, [x, collar - 0.24, z], 4.46, 0.092, PI / 2)
  const core = forge(stone)
  for (const s of [-1, 1]) {
    core.rod('#ffe48e', [0, 0, 0], [0, s * 4, 0], 1.66, 0, 8)
    core.hoop(gold, [0, 0, 0], 2.96, 0.14, PI / 2 + s * 0.35)
  }
  const sun = core.mesh()
  glow(sun, 0xff9633, 0, 0, 0, 14, 0.82)
  const ring = wave(
    terrain.find((a) => a.x === x && a.z === z),
    color,
  )
  ring.position.set(x, 0, z)
  group.add(ring, sun)
  moving.push((t, g) => {
    const j = g.journey
    const lit = !!(j.mask & mask)
    const age = j.bloom?.mask === mask ? g.time - j.bloom.time : 10
    const u = lit ? Math.max(0, Math.min(1, age / 1.04)) : 0
    const spread = u * u * (3 - 2 * u)
    for (let i = 0; i < 8; i++) leaves[i].rotation.x = spread * (1.15 + 0.19 * (i % 2))
    sun.visible = lit
    sun.position.set(x, collar + spread * 8 + 0.4 * sin(t * 2), z)
    sun.rotation.y = t * 0.66
    sun.scale.setScalar(spread)
    ring.visible = lit && age >= 0 && age < pulseDuration
    if (ring.visible) ring.material.uniforms.age.value = age / pulseDuration
  })
}
