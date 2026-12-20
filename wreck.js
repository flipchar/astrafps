import * as T from 'three'
import { wreck } from './atlas.js'
import { forecastle, flank } from './dive.js'
import { sin, cos, PI, glow } from './art.js'

const cedar = 0x653631,
  tar = 0x211c29,
  green = 0x155260,
  gilt = 0xefaf50,
  brass = 0xab5f2a,
  bone = 0xf5dfb4,
  ember = '#ff742c',
  ice = '#41ffed'
const sides = [-1, 1]

export function shipwreck(group, batch, moving) {
  const { deck, bow } = wreck
  const f = batch(deck.x, deck.z)
  const p = (u, y, v) => [deck.x + u, y, deck.z + v]
  // The deck is a single low, walkable surface. The carved framing sits
  // below the lip so a jump from either bank clears the entire beam.
  f.finish(0.28)
  f.box(tar, p(0, 0.49, 0), 5.87, 1.61, 12)
  for (let i = 0; i < 15; i++) {
    const u = (i - 7) * 0.4
    const seam = sin(i * 4.77) * 3.91
    for (const s of sides)
      f.box(
        i % 2 ? cedar : 0x86453a,
        p(u, deck.h - 0.061, (seam + s * 6) / 2),
        0.384,
        0.122,
        6 - s * seam - 0.021,
      )
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const y = 0.18 + 0.338 * i
      f.box(i === 3 ? brass : green, p(s * 2.9, y, 0), 0.19, 0.321, 11.98)
      f.rod(i === 3 ? gilt : brass, p(s * 2.966, y + 0.135, -6), p(s * 2.966, y + 0.135, 6), 0.059)
    }
    for (let i = -5; i <= 5; i++) {
      const v = i * 1.04
      f.arc(
        brass,
        [p(2.94 * s, -0.2, v), p(3.043 * s, 0.75, v), p(2.94 * s, 1.37, v), p(2.33 * s, 1.4, v)],
        [0.081, 0.061, 0.071, 0.02],
        7,
        5,
      )
      if (i % 3 === 0) continue
      for (const q of sides) f.rod(ice, p(3.027 * s, 0.99, v), p(3.027 * s, 0.53, v + q * 0.29), 0.061, 0.026)
    }
    for (const v of [-4.6, -2.3, 2.3, 4.6]) f.rod(gilt, p(s * 2.68, 1.424, v), p(0, 1.424, v), 0.028)
  }
  for (const [r, c, w] of [
    [1.82, gilt, 0.055],
    [1.68, brass, 0.036],
    [0.62, ice, 0.041],
  ])
    f.hoop(c, p(0, 1.423, 0), r, w, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8,
      r = i % 2 ? 1.13 : 1.72
    f.rod(
      i % 2 ? bone : gilt,
      p(0.61 * cos(a), 1.42, 0.61 * sin(a)),
      p(r * cos(a), 1.42, r * sin(a)),
      0.068,
      0.011,
      5,
    )
  }
  // The raised forecastle shelters the flank. The cutwater and spar
  // sweep outward only above head height.
  f.finish(0.54)
  for (let i = 0; i < 16; i++) {
    const y = 0.235 + i * 0.47
    const w = 2.91 - 0.17 * sin(i * 0.27)
    // Half-elliptical planking around the cutwater, narrowing near the keel.
    const sweep = Math.max(0, y - 3) * 0.51
    f.box(i % 2 ? green : 0x103947, p(0, y, -8.6), w * 2, 0.465, 5.08)
    f.oval(i % 2 ? green : 0x103947, p(0, y, -11.02), w, 0.41, 1.15 + sweep)
    for (const s of sides) {
      f.rod(i % 4 === 0 ? gilt : tar, p(s * w, y + 0.2, -6.02), p(s * w, y + 0.2, -11.96), 0.046)
      const rib = Array.from({ length: 6 }, (_, k) =>
        p(s * w * cos((k * PI) / 10), y + 0.16, -11.02 - (1.14 + sweep) * sin((k * PI) / 10)),
      )
      f.arc(i % 4 === 0 ? gilt : brass, rib, [0.052, 0.064, 0.074, 0.065, 0.09, 0.082], 12, 6)
    }
  }
  f.box(cedar, p(0, bow.h - 0.07, -9), 6, 0.14, 6)
  // Fanlight over the companionway and a pair of clamshell lamps.
  for (let i = -5; i <= 5; i++) {
    const u = i * 0.221
    const top = 5.21 + 0.89 * Math.sqrt(1 - (u * u) / 1.53)
    f.box(i % 2 ? cedar : 0x9c5e40, p(u, 3.3, -5.98), 0.21, 3.72, 0.12)
    f.box(ember, p(u, (5.22 + top) / 2, -5.98), 0.186, top - 5.22, 0.13)
  }
  for (const s of sides) {
    const pt = (u, h, d = 0.0) => p(s * u, h, -5.98 + d)
    f.arc(gilt, [pt(1.34, 1.4), pt(1.34, 5.1), pt(0.96, 5.9), pt(0, 6.34)], [0.079, 0.13, 0.115, 0.06], 20, 7)
    for (let i = 0; i < 5; i++) {
      const a = i * 0.294
      f.rod(brass, pt(0.28, 5.21, 0.08), pt(1.22 * cos(a), 5.16 + 0.94 * sin(a), 0.08), 0.035)
    }
    for (const h of [1.73, 3.3, 4.87]) f.rod(brass, pt(1.33, h, 0.09), pt(0.12, h, 0.09), 0.069)
    for (const h of [3.65, 4.55]) f.rod(gilt, pt(2.22, h - 0.21, 0.06), pt(2.22, h + 0.21, 0.06), 0.29, 0.19)
    f.oval(ice, pt(2.22, 4.1, 0.08), 0.16, 0.52, 0.161)
    for (let i = 0; i < 5; i++)
      f.arc(
        i % 2 ? brass : gilt,
        [pt(1.4, 4.66), pt(1.77, 5.39 + i * 0.16), pt(2.87, 5.88 + i * 0.39)],
        [0.084, 0.13, 0.015],
        10,
        5,
      )
  }
  f.hoop(gilt, p(0, 3.38, -5.76), 0.22, 0.043)
  for (const s of sides) {
    for (const v of [-6.17, -8, -10, -11.11]) {
      f.arc(
        brass,
        [p(s * 2.93, 0, v), p(s * 2.82, 3, v), p(s * 2.94, 6, v), p(s * 3, 7.53, v)],
        [0.17, 0.145, 0.12, 0.19],
        14,
        7,
      )
      for (const y of [1.32, 4.56, 6.99]) f.oval(gilt, p(3 * s, y, v), 0.13, 0.098, 0.098)
    }
    for (let j = 0; j < 3; j++) {
      const v = -7.06 - j * 1.94
      f.hoop(gilt, p(s * 2.89, 3.54, v), 0.61, 0.083, 0, PI / 2, 0, 24)
      f.oval(tar, p(s * 2.88, 3.54, v), 0.12, 0.61, 0.61)
      f.rod(brass, p(s * 2.93, 3.54, v), p(s * 3.48, 3.54, v), 0.34, 0.26, 12)
      f.hoop(gilt, p(s * 3.48, 3.54, v), 0.24, 0.05, 0, PI / 2, 0, 16)
      f.oval(tar, p(s * 3.49, 3.54, v), 0.026, 0.218, 0.218)
      f.oval(ember, p(s * 3.512, 3.54, v), 0.02, 0.089, 0.089)
      f.box(tar, p(s * 2.93, 5.75, v), 0.13, 1.95, 1.41)
      for (let k = -1; k <= 1; k++) {
        const h = 1.36 - 0.33 * Math.abs(k)
        f.box(ember, p(s * 3.014, 5.61, v + 0.366 * k), 0.04, h, 0.288)
      }
      for (const y of [5.45, 5.85]) f.box(brass, p(s * 3.056, y, v), 0.07, 0.066, 1.32)
    }
    const prow = (u, y, v) => p(s * u, y, v)
    f.arc(
      gilt,
      [prow(0.12, 1, -12), prow(0.23, 4, -12.7), prow(0.38, 7, -14), prow(0.22, 8.5, -15.86)],
      [0.24, 0.32, 0.21, 0.019],
      21,
      8,
    )
    f.arc(
      brass,
      [prow(2.94, 1.25, -11.18), prow(3, 5.2, -11.45), prow(2.9, 7.5, -11.66), prow(2.5, 8.83, -12.2)],
      [0.12, 0.18, 0.28, 0.014],
    )
    for (let j = 0; j < 4; j++) {
      const u = 2.73 - j * 0.42
      f.arc(
        j % 2 ? gilt : bone,
        [
          prow(u, 7.6, -11.55 - j * 0.6),
          prow(u + 0.14, 8.23, -11.26 - j * 0.59),
          prow(u + 0.45, 8.87 + j * 0.23, -11.7 - j * 0.47),
        ],
        [0.14, 0.11, 0.015],
      )
    }
    for (let i = 0; i < 6; i++)
      f.arc(
        i % 2 ? gilt : bone,
        [
          prow(0.21, 6.2 - i * 0.19, -13.6),
          prow(1.46, 7.3 - i * 0.36, -13),
          prow(2.56, 8.2 - i * 0.42, -12),
          prow(3.83 - i * 0.32, 9.89 - i * 0.62, -12.64),
        ],
        [0.17, 0.29, 0.26, 0.016],
        16,
        8,
      )
    glow(group, 0xff6824, ...prow(3.24, 5.62, -9), 6, 0.46)
  }
  f.oval(bone, p(0, 6.95, -14.12), 0.73, 1.06, 1.29)
  for (const s of sides) f.oval(ice, p(s * 0.55, 7.19, -14.8), 0.19, 0.18, 0.27)
  f.rod(gilt, p(0, 7, -15), p(0, 6.24, -16.47), 0.46, 0.01)
  // Heel the mast outboard to leave a clear flight up the centreline.
  const mast = (h, u = 0, v = 0) => p(-2.87 - (h - 7) * 0.24 + u, h, -8.22 + v)
  f.rod(cedar, mast(7), mast(19.47), 0.45, 0.16, 12)
  for (const h of [8, 8.43, 11, 11.3, 16.9, 17.35, 19.37])
    f.rod(gilt, mast(h - 0.08), mast(h + 0.08), 0.53 - h * 0.014)
  for (const s of sides) {
    const tip = mast(17, s * 6, s * 3)
    f.rod(brass, mast(17), tip, 0.177, 0.091)
    f.arc(tar, [tip, mast(17.65, s * 2.94, s * 1.5), mast(19)], [0.034, 0.051, 0.041])
    f.arc(tar, [p(-2.7, 7.62, -9 + 2.6 * s), mast(12, s * 1.65, -1.7), mast(18)], [0.05, 0.044, 0.048])
  }
  f.finish(0)
  raggedSail(group, moving, mast(16.88))
  windRose(group, moving, f, p)
}

function windRose(group, moving, f, p) {
  const { deck, bow } = wreck
  f.finish(0.57)
  f.hoop(gilt, p(0, 1.43, 0), 2.45, 0.037, PI / 2)
  // Repeat the north point of the compass on the door, then turn the
  // pattern east on the upper surface to indicate the change of direction.
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const z = -1.98 - i * 0.69
      f.rod(ice, p(1.09 * s, 1.45, z + 0.68), p(0, 1.45, z), 0.034, 0.093, 6)
      const y = 2.79 + i * 0.72
      f.rod(ice, p(0.84 * s, y, -5.77), p(0, y + 0.61, -5.77), 0.022, 0.088, 6)
    }
    for (let i = 0; i < 5; i++) {
      const base = p(0.17 * s, 1.467, -0.19 + 0.23 * i)
      const tip = p(s * (2.25 - i * 0.21), 1.467, -1.16 + 0.56 * i)
      f.arc(
        i % 2 ? gilt : ice,
        [base, p(s * 0.74, 1.467, -0.12 + 0.32 * i), tip],
        [0.017, 0.078, 0.002],
        11,
        6,
      )
    }
    for (let i = 0; i < 7; i++) {
      const h = 7.65,
        v = -10.15
      f.arc(
        i % 2 ? gilt : bone,
        [
          p(-1.6 + i * 0.39, h, v),
          p(-1.25 + i * 0.39, h, v + s * 0.88),
          p(-2.4 + i * 0.52, h, v + s * (1.59 + 0.14 * i)),
        ],
        [0.035, 0.119, 0.006],
        11,
        6,
      )
    }
    for (let i = 0; i < 3; i++)
      f.rod(
        '#ffb325',
        p(0.17 + i * 0.78, 7.694, -10.15 + s * 0.9),
        p(1 + i * 0.78, 7.694, -10.15),
        0.026,
        0.108,
      )
  }
  f.finish(0)
  // One additive draw for the paired streams. Gold sparks lead away from
  // the prow only once the player is high enough to see the landing.
  const n = 144,
    pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) pos.set([i % 2 ? 1 : -1, (i * 0.618034) % 1, i % 3], i * 3)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  geo.boundingSphere = new T.Sphere(new T.Vector3(10, 6, -6), 22)
  const time = { value: 0 },
    lit = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { time, lit, travel: { value: new T.Vector2(flank.x - forecastle.x, flank.z - forecastle.z) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float time,lit; uniform vec2 travel;
      varying vec3 tint;
      void main(){
        float s=position.x, row=position.z;
        float u=fract(position.y+time*(row<1.?1.:.77));
        float a=u*(1.-u), flutter=.14*sin(26.*u+time*5.);
        vec3 p;
        if(row<1.){
          p=vec3(s*(1.67+flutter),1.52+7.86*u,-1.12-7.9*u*u);
          tint=vec3(.17,1.,.98)*a*5.;
        }else{
          p=vec3(mix(1.,travel.x,u),8.15+15.14*a-7.6*u+flutter,-10.15+travel.y*u+s*(1.51+.27*row));
          tint=vec3(1.,.51,.092)*a*5.*lit;
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(124.*projectionMatrix[1][1]/max(.1,-mv.z),2.,36.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        vec2 st=gl_PointCoord*2.-1.;
        float r=dot(st,st);
        gl_FragColor=vec4(tint,exp(-r*6.)+.78*exp(-r*43.));
      }`,
  })
  const sparks = new T.Points(geo, mat)
  sparks.position.set(deck.x, 0, deck.z)
  group.add(sparks)
  moving.push((t, g) => {
    sparks.visible = g.p.distanceToSquared(sparks.position) < 72 ** 2
    time.value = t
    lit.value = T.MathUtils.smoothstep(g.p.y, bow.h - 2, bow.h + 1)
  })
  sparks.userData.release = () => {
    geo.dispose()
    mat.dispose()
  }
}

function raggedSail(group, moving, origin) {
  const clock = { value: 0 }
  const cloth = new T.Mesh(
    new T.PlaneGeometry(1, 1, 72, 24),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { clock },
      vertexShader: `
    uniform float clock; varying vec2 st;varying float light;
    void main(){
      st=uv;float u=uv.x*2.-1.,v=1.-uv.y;
      float a=clock*2.7+u*5.-3.*v;
      float billow=v*(1.9+.68*sin(a)+.21*cos(a*3.));
      vec3 p=vec3(6.*u-billow*.72,-7.2*v+.53*sin(a)*v,3.*u+billow);
      light=.71+.17*cos(a)+.11*sin(26.*u+v*5.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `
    varying vec2 st;varying float light;
    void main(){
      float u=st.x,v=st.y;
      float tear=fract(sin(floor(u*52.)*174.63)*14142.);
      float hem=.035+.17*tear+.33*pow(.5+.5*cos(24.*u),4.);
      if(v<hem||abs(u-.73)<.036*(1.-v)||abs(u-.16)<.049*(1.-v))discard;
      vec2 p=(st-vec2(.45,.57))*vec2(1.66,1.);
      float r=length(p),a=atan(p.y,p.x);
      float ray=.22+.09*pow(max(cos(a*12.),0.),4.);
      bool gold=(r<ray&&r>.129)||abs(r-.33)<.009||abs(u-.06)<.01||abs(u-.94)<.01||v>.958;
      gl_FragColor=vec4((gold?vec3(1.,.72,.26):vec3(.69,.065,.09))*light,1.);
    }`,
    }),
  )
  cloth.position.set(...origin)
  cloth.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 13)
  group.add(cloth)
  moving.push((t, g) => {
    clock.value = t
    cloth.visible = g.p.distanceToSquared(cloth.position) < 150 ** 2
  })
  cloth.userData.release = () => {
    cloth.geometry.dispose()
    cloth.material.dispose()
  }
}
