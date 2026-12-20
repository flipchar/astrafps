import * as T from 'three'
import { rain } from './atlas.js'
const { sqrt, abs, cos, sin, PI } = Math
const gold = 0xc99656,
  slate = 0x342c51,
  night = 0x16172e
// Sample a pointed bay from its round eye out towards four straight walls.
// The edge heights match across bays and spring from the column capitals.
export function vaultStone(f, pos) {
  for (const bay of [-10, 10]) {
    const xyz = (angle, t, under = 0) => {
      const a = cos(angle),
        b = sin(angle)
      const r = 6.47 + (1 / Math.max(abs(a) / 10, abs(b) / 13.9) - 6.47) * t
      const u = a * r,
        v = b * r
      const height =
        27.54 +
        1.04 * sin(t * PI) -
        t * t * (1.72 * (u / 10) ** 2 + 2.35 * (v / 13.9) ** 2 + 5.4 * ((v * u) / 139) ** 4)
      return pos(bay + u, height - under, v)
    }
    // Include all four corner rays so there are no cracks near the piers.
    const angles = []
    for (let i = 0; i < 48; i++) angles.push((i * PI) / 24)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) angles.push((Math.atan2(s * 13.9, d * 10) + 2 * PI) % (2 * PI))
    angles.sort((a, b) => a - b)
    const verts = [],
      indices = []
    for (let i = 0; i < angles.length; i++) {
      for (let j = 0; j <= 10; j++) {
        verts.push(...xyz(angles[i], j / 10))
        if (!j) continue
        const a = i * 11 + j,
          b = ((i + 1) % angles.length) * 11 + j
        indices.push(a - 1, a, b, b, b - 1, a - 1)
      }
    }
    const ceiling = new T.BufferGeometry()
    ceiling.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    ceiling.setIndex(indices)
    ceiling.computeVertexNormals()
    f.add(ceiling, slate, [0, 0, 0])
    ceiling.dispose()
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      const curve = Array.from({ length: 9 }, (_, j) => xyz(a, j / 8, 0.09))
      f.arc(i % 2 ? gold : night, curve, i % 2 ? [0.06, 0.044] : [0.22, 0.16, 0.28], 10, 5)
      if (i % 2 === 0)
        f.arc(
          gold,
          curve.map(([x, y, z]) => [x, y - 0.16, z]),
          [0.06, 0.045],
          10,
          5,
        )
    }
    for (const t of [0.29, 0.86]) {
      const curve = [...angles, angles[0]].map((a) => xyz(a, t, 0.135))
      f.arc(gold, curve, [0.052, 0.052], 88, 5)
    }
    f.rod(night, pos(bay, 27.38, 0), pos(bay, 27.95, 0), 6.61, 6.45, 48)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      f.hoop(gold, pos(bay + 4.41 * cos(a), 27, 4.41 * sin(a)), 0.79, 0.047, PI / 2, 0, 0, 16)
      f.oval('#c9acff', pos(bay + 4.41 * cos(a), 26.98, 4.41 * sin(a)), 0.12, 0.09, 0.12)
    }
  }
}
export function sideReliefs(f, pos) {
  // Fit each carving to the collision slope of the balcony.
  for (const side of [-1, 1]) {
    const slope = (rain.lip - rain.foot) / rain.rise
    const at = (u, h, offset = 0.081) => pos(u, h, side * (rain.foot + h * slope - offset))
    for (let i = -5; i <= 5; i++) {
      if (i === 0) continue
      const u = i * 3.86
      const h = Math.min(5.62, ((28.8 - abs(u) - 1.77) * 6.1) / 16.2)
      const width = 1.69
      const ring = (d, w, dy) => [
        at(u + d * w, 0.33),
        at(u + d * w, h * 0.56),
        at(u + d * 0.92 * w, h * 0.72),
        at(u + d * 0.61 * w, h * 0.845),
        at(u, h - dy),
      ]
      for (const d of [-1, 1]) {
        f.arc(night, ring(d, width, 0), [0.21, 0.2, 0.17], 13, 6)
        f.arc(gold, ring(d, width - 0.18, 0.16), [0.061, 0.059], 12, 5)
        f.arc(0x756698, ring(d, width - 0.32, 0.29), [0.071, 0.066], 12, 5)
        f.arc(
          slate,
          [at(u + d * 0.84, 0.44), at(u + d * 0.84, h * 0.45), at(u + d * 0.56, h * 0.59), at(u, h * 0.693)],
          [0.118, 0.092],
          10,
          6,
        )
        f.rod(
          '#855bff',
          at(u + d * 0.41, h * 0.21, 0.122),
          at(u + d * 0.41, h * 0.47, 0.122),
          0.043,
          0.012,
          5,
        )
      }
      const center = at(u, h * 0.748, 0.13)
      const r = 0.11 * h
      for (const [rad, c] of [
        [r, gold],
        [r * 0.72, night],
        [r * 0.44, '#bea3ff'],
      ])
        f.hoop(c, center, rad, 0.041, side * Math.atan(slope), 0, 0, 18)
      f.rod(gold, at(u, 0.38), at(u, h * 0.68), 0.068, 0.038, 6)
      f.rod(gold, at(u - width, 0.34), at(u + width, 0.34), 0.091, 0.091, 6)
    }
    for (const y of [5.82, 6.01]) f.rod(gold, at(-12.6, y), at(12.6, y), 0.072, 0.072)
  }
}

// Both storm windows and the seven sockets share one static mesh.
// The centre of each eye shows a turbulent sky behind its bronze lattice.
export function stormGlass(group, uniforms) {
  const { x, z, pitch } = rain
  const verts = [],
    uv = [],
    kind = [],
    indices = []
  function disc(p, r, mode, vertical = 0) {
    const n = 48,
      start = verts.length / 3
    for (let i = -1; i < n; i++) {
      const a = (i * PI * 2) / n,
        u = i < 0 ? 0 : cos(a),
        v = i < 0 ? 0 : sin(a)
      verts.push(
        p[0] + (vertical ? 0 : u * r),
        p[1] + (vertical ? v * r : 0),
        p[2] + (vertical ? -u * vertical : v) * r,
      )
      uv.push(u, v)
      kind.push(mode)
      if (i >= 0) indices.push(start, start + 1 + i, start + 1 + ((i + 1) % n))
    }
  }
  for (const s of [-1, 1]) {
    disc([x + s * 10, 27.26, z], 6.48, 1)
    disc([x + s * 1.58, 16, z + 8.5], 2.08, 2, s)
  }
  for (let i = -3; i <= 3; i++) disc([x, 0.111, z + i * pitch], 1.53, 0)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('kind', new T.Float32BufferAttribute(kind, 1))
  geo.setIndex(indices)
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `attribute float kind;varying float id; varying vec2 q;
   void main(){id=kind;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock,power,charge;uniform sampler2D grain;
  varying vec2 q; varying float id;
  void main(){
    float r=length(q);
    float phase=fract(.5-atan(q.x,-q.y+.00001)/6.2831853);
    vec2 p=q*.38+clock*vec2(.026,.013);
    vec3 n=texture2D(grain,p).rgb;
    float g=texture2D(grain,p*2.6+n.r*.22).g;
    float filament=abs(n.r+.19*g-.54);
    float flash=1.-smoothstep(.0,.021,filament);
    vec3 nebula=vec3(.039,.021,.124)+vec3(.19,.084,.53)*(n.g+.36*g);
    nebula+=vec3(.57,.48,1.)*flash*(.42+.45*sin(clock*2.+n.g*3.));
    if(id>.5&&id<1.5){
      gl_FragColor=vec4(nebula*(.56+.76*r)*(.72+.42*power),1.);return;
    }
    vec3 base=vec3(.012,.026,.067)+nebula*.23;
    float tick=smoothstep(.03,.12,fract(phase*28.));
    float line=smoothstep(.72,.76,r)*(1.-smoothstep(.93,.96,r));
    float charged=step(phase,charge);
    vec3 tint=mix(vec3(1.,.51,.063),vec3(.053,.96,1.),step(.9999,charge));
    base+=line*(.09+tick*charged*1.53)*tint;
    if(id>1.5){
      base+=nebula*(1.-smoothstep(.63,.77,r))*power;
    }else{
      base+=vec3(.014,.58,.93)*power*(1.-r)*(.67+g);
      float ripple=fract(r*2.-clock*1.7);
      base+=vec3(.17,.72,1.)*power*(1.-smoothstep(.03,.113,abs(ripple-.5)))*(1.-smoothstep(.56,.71,r));
    }
    gl_FragColor=vec4(base,1.);
  }`,
  })
  const mesh = new T.Mesh(geo, mat)
  group.add(mesh)
  return {
    mesh,
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}
