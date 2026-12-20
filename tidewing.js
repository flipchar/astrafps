import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
const { sin, cos, PI } = Math
const midnight = 0x102138,
  sea = 0x126170,
  pearl = 0x93d9cb,
  brass = 0xb87532,
  gold = 0xffce73,
  ice = '#63fff4'
const sides = [-1, 1]
function fins() {
  const geometry = new T.PlaneGeometry(1, 1, 44, 28)
  const material = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, wind: { value: 0 }, grain: stone.uniforms.grain },
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 st;
    varying float light;
    uniform float t,wind;
    void main(){
      st=uv;
      float u=uv.x,v=uv.y;
      float phase=t*3.46-3.74*u-1.22*v;
      float tip=2.1*sin(phase)+wind*1.35;
      float root=sin(3.14159*u);
      float y=-.68+tip*u*u+.47*root+.28*sin(v*3.14159)+.14*sin(14.*u+phase)*root;
      float z=8.65*u*u-4.92+.84*u+v*(9.6*(1.-u)+.14);
      z+=v*v*.27*root*sin(39.*u+phase);
      vec3 p=vec3(2.42+u*7.26,y,z);
      light=.62+.24*root+.16*sin(phase);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec2 st;
    varying float light;
    uniform float t,wind;
    uniform sampler2D grain;
    void main(){
      float u=st.x,v=st.y;
      vec3 n=texture2D(grain,st*vec2(1.7,.74)).rgb;
      float q=v+.24*sin(u*3.14159)+n.r*.024;
      vec3 c=mix(vec3(.015,.047,.165),vec3(.024,.55,.57),n.g*n.r+.3*q);
      float r=fract(11.*u+.31*sin(4.*v+3.*u));
      float rib=1.-smoothstep(.0,.11,abs(r-.5));
      float fringe=smoothstep(.86,.95,v);
      c*=light*(.78+.22*rib);
      float wave=pow(.5+.5*cos(24.*q-4.*t),7.);
      float stripe=sin(q*14.+sin(u*6.28));
      float vein=smoothstep(.67,1.,stripe)*(.1+wave);
      float eye=length((st-vec2(.51,.43))*vec2(1.,.51));
      float ring=1.-smoothstep(.002,.008,abs(eye-.117));
      c+=vec3(.03,.61,.88)*(vein+.34*fringe+ring*.8+rib*wave*.65);
      vec2 cell=st*vec2(34.,31.);
      float noise=fract(sin(dot(floor(cell),vec2(4.883,18.922)))*8933.);
      float spot=length(fract(cell)-.5);
      c+=vec3(.42,.93,1.)*(1.-smoothstep(.036,.16,spot))*smoothstep(.54,.94,noise)*(.71+.31*sin(t+21.*noise));
      float filigree=abs(eye-.085+.009*sin(atan(st.y-.43,st.x-.51)*8.));
      c=mix(c,vec3(.92,.56,.14),1.-smoothstep(.001,.006,filigree));
      c+=vec3(.2,.82,1.)*(1.-smoothstep(.0,.038,eye));
      c+=vec3(.06,.32,.5)*(1.-smoothstep(.0,.08,abs(sin(29.*q+sin(7.*u)))))*.78;
      c=mix(c,vec3(.85,.45,.13),1.-smoothstep(.022,.042,v));
      c+=vec3(.11,.87,1.)*(1.-smoothstep(.0,.02,abs(v-.057)))*(.38+wind);
      c+=vec3(.45,.84,.96)*smoothstep(.952,.99,v);
      gl_FragColor=vec4(c,1.);
    }`,
  })
  return { material, geometry }
}
export function tidewing(group, moving) {
  const f = forge(stone)
  f.finish(0.43)
  f.oval(midnight, [0, -1.29, -0.33], 3.72, 1.17, 5.95)
  f.oval(pearl, [0, -1.36, -0.65], 3.38, 1.15, 5.65)
  f.oval(sea, [0, -1.08, -3.93], 3.73, 0.97, 2.38)
  f.oval(midnight, [0, -1.16, -6.14], 1.68, 0.46, 0.22)
  f.arc(
    pearl,
    [
      [-1.54, -1.07, -6.19],
      [0, -1.42, -6.39],
      [1.54, -1.07, -6.19],
    ],
    [0.17, 0.081, 0.17],
    22,
    9,
  )
  for (const s of sides) {
    const p = (a, b, c) => [s * a, b, c]
    const path = [
      p(2.91, -0.76, -4.29),
      p(2.96, -1.01, -5.7),
      p(2.11, -1.32, -7.2),
      p(1.95, -0.46, -8.19),
      p(2.36, 0.06, -8.41),
    ]
    f.arc(sea, path, [0.79, 0.73, 0.49, 0.27, 0.005], 29, 12)
    f.arc(
      ice,
      path.map(([a, b, c]) => [a, b - 0.28, c]),
      [0.053, 0.085, 0.064, 0.03, 0.004],
      29,
      6,
    )
    f.oval(midnight, p(2.79, -0.56, -5.42), 0.63, 0.45, 0.5)
    f.oval(gold, p(2.88, -0.54, -5.67), 0.52, 0.38, 0.35)
    f.oval(ice, p(2.9, -0.54, -5.85), 0.428, 0.33, 0.239)
    f.oval(midnight, p(2.98, -0.53, -6.03), 0.113, 0.26, 0.061)
    for (let i = 0; i < 6; i++) {
      const z = -3.65 + i * 0.65
      const pt = (a, y, v) => p(a, y + 0.032 * (z + 0.61) ** 2, v + z)
      f.arc(
        midnight,
        [pt(0.4, -2.46, 0), pt(0.89, -2.47, 0.05), pt(1.84, -2.19, 0.18), pt(2.81, -1.98, -0.03)],
        [0.01, 0.087, 0.113, 0.008],
        14,
        6,
      )
      f.arc(
        ice,
        [pt(0.52, -2.48, -0.1), pt(1.39, -2.36, -0.01), pt(2.4, -2.12, 0.06)],
        [0.002, 0.027, 0.005],
        12,
        5,
      )
    }
    for (let i = 0; i < 7; i++) {
      const z = 3.36 - i * 1.12
      const w = 3.51 * Math.sqrt(1 - (z / 5.25) ** 2)
      f.oval(ice, p(w, -0.2, z), 0.086, 0.092, 0.116)
      f.arc(
        brass,
        [p(w - 0.08, 0.018, z), p(w + 0.18, -0.34, z + 0.09), p(w + 0.25, -0.72, z + 0.38)],
        [0.061, 0.124, 0.016],
        9,
        7,
      )
    }
  }
  f.finish(0.81)
  const disk = new T.CylinderGeometry(1, 0.93, 1, 64)
  const rim = new T.TorusGeometry(1, 0.018, 7, 72)
  f.add(disk, brass, [0, -0.22, 0], [3.49, 0.38, 5.27])
  f.add(disk, midnight, [0, -0.109, 0], [3.38, 0.22, 5.19])
  for (const r of [0.78, 0.86, 0.97])
    f.add(rim, r === 0.86 ? gold : brass, [0, 0.037, 0], [3.49 * r, 5.27 * r, 3.8], [PI / 2, 0, 0])
  for (let i = 0; i < 48; i++) {
    const a = (i * PI) / 24
    const pt = (r) => [3.49 * cos(a) * r, 0.042, 5.27 * sin(a) * r]
    f.rod(i % 3 ? brass : ice, pt(0.87), pt(0.95), 0.038, 0.052, 6)
  }
  for (const s of sides) {
    for (const z of [-3.48, -2.79, 2.79, 3.47]) {
      f.arc(
        z > 0 ? ice : gold,
        [
          [0, 0.054, z - 0.4],
          [s * 0.59, 0.054, z + 0.07],
          [s * 1.06, 0.054, z + 0.086],
          [s * 1.67, 0.054, z - 0.43],
        ],
        [0.073, 0.092, 0.057, 0.017],
      )
    }
  }
  for (const r of [1.71, 1.88, 2.07]) f.hoop(r === 1.88 ? ice : brass, [0, 0.052, 0], r, 0.059, PI / 2)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    const pt = (r, b = 0) => [cos(a + b) * r, 0.075, sin(a + b) * r]
    f.arc(
      gold,
      [pt(0.28), pt(1.12, -0.16), pt(1.63), pt(1.12, 0.16), pt(0.28)],
      [0.012, 0.045, 0.089, 0.045, 0.012],
      16,
      5,
    )
  }
  const ray = f.mesh()
  const { geometry, material } = fins()
  for (const s of sides) {
    const m = new T.Mesh(geometry, material)
    m.scale.x = s
    m.frustumCulled = false
    ray.add(m)
    if (s === 1)
      m.userData.release = () => {
        geometry.dispose()
        material.dispose()
      }
  }
  const tail = []
  for (let i = 0; i < 10; i++) {
    const width = 0.38 * (1 - i * 0.085)
    const b = forge(stone)
    b.oval(sea, [0, 0, 0.4], width, width, 0.72)
    b.hoop(i % 3 ? brass : ice, [0, 0, 0.28], width * 0.97, 0.033)
    if (i === 9) {
      b.oval(ice, [0, 0, 1.02], 0.22, 0.19, 0.61)
      for (const s of sides)
        b.arc(
          brass,
          [
            [0, 0, 0.39],
            [s * 0.33, 0, 0.99],
            [s * 0.12, 0, 1.59],
            [0, 0, 1.98],
          ],
          [0.064, 0.098, 0.045, 0.004],
        )
    }
    const m = b.mesh()
    tail.push(m)
    ray.add(m)
  }
  group.add(ray)
  moving.push((_, g) => {
    const a = g.ferry
    ray.visible = !!a && Math.abs(g.p.x - a.x) < 110 && Math.abs(g.p.z - a.z) < 130
    if (!ray.visible) return
    ray.position.set(a.x, a.h, a.z)
    const t = g.time
    material.uniforms.t.value = t
    material.uniforms.wind.value =
      a.flight === null ? 0 : Math.min(1, Math.max(0, (t - a.flight) * 4), Math.max(0, 1.3 - (t - a.flight)))
    const point = new T.Vector3(0, -0.81, 4.71)
    for (let i = 0; i < tail.length; i++) {
      const m = tail[i]
      m.position.copy(point)
      m.rotation.set(0.16 + 0.27 * sin(t * 3 - i * 0.36), 0.41 * sin(t * 2.25 - i * 0.34), 0)
      point.add(new T.Vector3(0, 0, 0.73).applyQuaternion(m.quaternion))
    }
  })
}
