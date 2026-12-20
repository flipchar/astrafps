import * as T from 'three'
import { forge } from './forge.js'
import { skin } from './finish.js'
import { sectors } from './surge.js'

const blue = 0x284bd9,
  night = 0x131936,
  orange = 0xff7034,
  gold = 0xf5b558
const ice = '#5afaff',
  hot = '#ff6243'
const { sin, cos, PI } = Math
function manta() {
  const f = forge(skin)
  f.finish(0.46)
  f.oval(night, [0, -0.12, -0.1], 0.88, 0.69, 1.14)
  f.oval(blue, [0, 0.15, -0.15], 0.94, 0.61, 1.12)
  f.pose(61)
  f.arc(
    blue,
    [
      [0, 0.03, -0.39],
      [0, -0.17, -1.49],
      [0, 0.06, -2.14],
      [0, 0.75, -2.91],
      [0, 1.43, -3.15],
    ],
    [0.44, 0.27, 0.12, 0.08, 0.016],
    24,
    9,
  )
  f.arc(
    ice,
    [
      [0, 0.23, -1],
      [0, 0.04, -1.49],
      [0, 0.17, -2.14],
      [0, 0.83, -2.91],
      [0, 1.43, -3.15],
    ],
    [0.074, 0.039, 0.014],
    22,
    5,
  )
  for (const s of [-1, 1]) {
    const q = (x, y, z) => [x * s, y, z]
    f.pose(60 * s)
    // A continuous surface joins a thick rolling leading edge to a
    // scalloped trailing edge. Follow its contours with luminous ribs.
    const pt = (u, v) => {
      const r = sin(PI * u)
      return q(
        0.4 + 2.64 * u,
        0.26 + 0.97 * u ** 3 + 0.47 * r - (1.14 * r + 0.56 * (1 - u)) * v + 0.12 * cos(PI * 10 * u) * v,
        0.95 - 0.59 * u - 1.26 * u * u - v * (2.08 * (1 - u) + 0.54 * r + 0.21 * r * cos(PI * 10 * u)),
      )
    }
    const verts = [],
      indices = []
    for (let i = 0; i <= 40; i++)
      for (let j = 0; j <= 6; j++) {
        verts.push(...pt(i / 40, j / 6))
        const k = 7 * i + j
        if (i && j) indices.push(k - 8, k - 1, k, k - 8, k, k - 7)
      }
    for (const back of [false, true]) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      geo.setIndex(back === s > 0 ? indices.slice().reverse() : indices.slice())
      geo.computeVertexNormals()
      f.add(geo, back ? 0x405bc1 : blue, [0, 0, 0])
    }
    const leading = Array.from({ length: 11 }, (_, i) => pt(i / 10, 0))
    f.arc(night, leading, [0.24, 0.17, 0.13, 0.018], 24, 9)
    f.arc(
      ice,
      leading.map(([x, y, z], i) => [x, y, z + 0.23 * (1 - i / 11)]),
      [0.068, 0.046, 0.006],
      24,
      6,
    )
    for (let i = 1; i <= 5; i++) {
      const u = i * 0.187
      const strand = [pt(u - 0.12, 0.06), pt(u - 0.048, 0.54), pt(u, 1)]
      f.arc(gold, strand, [0.079, 0.062, 0.015], 10, 5)
      f.oval(ice, pt(u - 0.059, 0.59), 0.05, 0.094, 0.066)
      const tip = pt(u, 0.95)
      f.arc(
        blue,
        [pt(u - 0.04, 0.64), tip, [tip[0] * 1.09, tip[1] - 0.38, tip[2] - 0.51]],
        [0.16, 0.11, 0.008],
        11,
        6,
      )
      f.arc(hot, [pt(u, 0.95), pt(u, 1.14), pt(u, 1.31)], [0.049, 0.039, 0.006], 8, 5)
    }
    f.pose(0)
    f.arc(
      orange,
      [
        q(0.37, 0.23, 0.7),
        q(0.79, 0.34, 0.81),
        q(1.02, 0.08, 1.12),
        q(0.88, -0.25, 1.36),
        q(0.69, -0.29, 1.52),
      ],
      [0.32, 0.25, 0.16, 0.12, 0.01],
      19,
      8,
    )
    f.arc(
      gold,
      [q(0.18, 0.37, 0.77), q(0.49, 0.54, 0.88), q(0.84, 0.72, 0.72), q(1.31, 1.19, 0.25)],
      [0.12, 0.15, 0.11, 0.015],
      16,
      8,
    )
    f.oval(night, q(0.49, 0.31, 0.89), 0.37, 0.26, 0.23)
    f.oval('#ff9928', q(0.49, 0.31, 1.02), 0.203, 0.107, 0.119)
    f.oval(night, q(0.49, 0.31, 1.109), 0.041, 0.103, 0.038)
    f.arc(
      night,
      [q(0.16, 0.27, 1.114), q(0.44, 0.407, 1.13), q(0.73, 0.55, 1.01), q(0.95, 0.68, 0.91)],
      [0.061, 0.12, 0.17, 0.025],
      14,
      8,
    )
    for (let i = 0; i < 4; i++) {
      const x = 0.29 + i * 0.146
      f.arc(
        i % 2 ? blue : 0x446be4,
        [
          q(x, 0.39, 0.97),
          q(x + 0.15, 0.68, 0.54),
          q(x + 0.24, 0.86, 0.06),
          q(x + 0.59, 1.31 - i * 0.15, -0.54),
        ],
        [0.12, 0.21, 0.15, 0.003],
        13,
        7,
      )
    }
    f.arc(
      night,
      [q(0.83, -0.06, 0.53), q(0.67, -0.56, 0.64), q(0.55, -0.79, 0.93), q(0.24, -0.82, 1.18)],
      [0.23, 0.18, 0.12, 0.012],
      16,
      8,
    )
    f.arc(
      orange,
      [q(0.73, -0.33, 0.79), q(1.05, -0.51, 1.03), q(1.28, -0.43, 1.39), q(1.13, -0.65, 1.86)],
      [0.092, 0.054, 0.03, 0.004],
      16,
      6,
    )
    for (let j = 0; j < 4; j++)
      f.arc(
        ice,
        [q(0.54, -0.17, 0.77 - j * 0.21), q(0.79, -0.29, 0.49 - j * 0.21), q(0.52, -0.58, 0.27 - j * 0.21)],
        [0.026, 0.061, 0.014],
        8,
        5,
      )
  }
  f.pose(62)
  f.oval(night, [0, -0.13, 1.05], 0.43, 0.44, 0.12)
  f.oval(ice, [0, -0.13, 1.16], 0.14, 0.14, 0.08)
  for (let i = 0; i < 18; i++) {
    const a = (i * PI) / 9
    const at = (r, t, z) => [r * sin(a + t), -0.13 + r * cos(a + t), z]
    f.arc(
      0xffdfad,
      [at(0.43, 0, 1.04), at(0.334, 0.04, 1.21), at(i % 2 ? 0.24 : 0.175, 0.17, 1.28)],
      [0.082, 0.054, 0.003],
      8,
      5,
    )
  }
  return f.mesh()
}

export function surgeArt() {
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1, 1, 6))
  const cap = new T.InstancedBufferAttribute(new Float32Array(sectors), 1)
  geometry.setAttribute('cap', cap)
  geometry.instanceCount = sectors
  const u = { radius: { value: 0 }, charge: { value: 0 }, clock: { value: 0 } }
  const wave = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float cap;uniform float radius,clock,charge;varying vec2 tile;varying float fade;
   void main(){
     float a=(float(gl_InstanceID)+uv.x)*6.2831853/${sectors}.;
     float d=uv.y*2.-1.;
     float r=min(cap,max(0.,radius+d*1.17));
     vec2 radial=vec2(sin(a),cos(a));
     tile=vec2(a,d);
     float spark=pow(.5+.5*sin(a*63.+clock*11.),6.);
     float y=.065+(1.-abs(d))*(.12+spark*.27);
     fade=1.-smoothstep(cap-.47,cap,r);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(radial.x*r,y,radial.y*r,1.);
   }`,
      fragmentShader: `varying vec2 tile;varying float fade;uniform float radius,clock,charge;
   void main(){
     float a=tile.x,d=tile.y;
     float bolt=d+.11*sin(a*77.+clock*13.)+.065*sin(a*123.-clock*25.)+.032*cos(a*321.);
     float line=exp(-abs(bolt)*19.);
     float arcs=exp(-abs(bolt+.39+.13*cos(a*21.+clock*9.))*36.);
     float bands=smoothstep(.35,.76,cos(48.*a));
     vec3 color=mix(vec3(.02,.57,1.),vec3(1.,.086,.03),smoothstep(.15,.83,charge));
     vec3 c=color*(.67*exp(-abs(d)*3.)+bands*arcs+line)+vec3(.8,1.,1.)*line;
     gl_FragColor=vec4(c,fade*mix(.43,.88,step(4.7,radius)));
   }`,
    }),
  )
  wave.frustumCulled = false
  wave.material.forceSinglePass = true
  let last
  return {
    body: manta(),
    draw(get, e) {
      if (!e.surge) return
      if (last !== e.coast) {
        cap.array.set(e.coast)
        cap.needsUpdate = true
        last = e.coast
      }
      const mesh = get(e.surge, wave)
      mesh.position.set(e.m.x, 0, e.m.z)
      u.clock.value = e.age
      u.radius.value = e.surge.released ? e.surge.radius : 4.68 - 3.52 * e.tell
      u.charge.value = e.surge.released ? 1 : e.tell
    },
  }
}
