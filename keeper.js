import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { PI, sin, cos, glow } from './art.js'

// A porcelain siphonophore with an exposed lantern, plated hood and trailing feelers.
export function lantern() {
  const f = forge(stone)
  const ink = 0x291332,
    shell = 0xffd5a5,
    plum = 0x99134d,
    gold = 0xc68839,
    light = '#ff238e',
    fire = '#fff2a1'
  f.oval(plum, [0, 0.24, -0.12], 0.86, 0.94, 0.86)
  f.oval(ink, [0, 0.11, 0.44], 0.72, 0.69, 0.52)
  f.hoop(gold, [0, 0.16, 0.85], 0.54, 0.088)
  f.hoop(light, [0, 0.16, 0.91], 0.44, 0.061)
  f.oval(light, [0, 0.16, 0.91], 0.4, 0.4, 0.32)
  f.oval(ink, [0, 0.16, 1.14], 0.21, 0.34, 0.15)
  f.oval(fire, [0, 0.16, 1.29], 0.054, 0.21, 0.03)
  // Inlaid radial filaments follow the convex front of the iris.
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24
    const point = (r) => [cos(a) * r, 0.16 + sin(a) * r, 0.915 + 0.32 * Math.sqrt(1 - (r / 0.4) ** 2)]
    f.rod(i % 3 ? '#ff8b47' : plum, point(0.22 + 0.045 * sin(i * 11)), point(0.37), 0.012, 0.003, 5)
  }
  f.oval('#fffcdf', [-0.118, 0.33, 1.27], 0.056)
  f.oval('#fffadf', [-0.056, 0.38, 1.26], 0.02)
  f.finish(0.65)
  for (const s of [-1, 1]) {
    const pt = (x, y, z) => [x * s, y, z]
    for (let i = 0; i < 5; i++) {
      const h = i * 0.18
      f.arc(
        i % 2 ? shell : gold,
        [
          pt(0.07, 0.55 + h, 0.84 - h),
          pt(0.48, 0.73 + h, 0.61 - h),
          pt(0.8, 0.49 + h, 0.14 - h),
          pt(1.09 - i * 0.12, 0.02 + h, -0.5 - h),
        ],
        [0.08, 0.24, 0.21, 0.008],
      )
    }
    f.arc(
      shell,
      [pt(0.08, 0.57, 0.97), pt(0.57, 0.74, 0.83), pt(1.14, 0.91, 0.61), pt(1.34, 1.65, 0.01)],
      [0.08, 0.19, 0.15, 0.003],
    )
    f.arc(
      light,
      [pt(0.37, 0.54, 0.91), pt(0.73, 0.56, 0.81), pt(1.19, 0.8, 0.69), pt(1.34, 1.65, 0.01)],
      [0.013, 0.051, 0.035, 0.003],
    )
    f.arc(
      gold,
      [pt(0.53, -0.42, 0.51), pt(0.87, -0.08, 0.43), pt(0.9, 0.46, 0.39), pt(1.42, 0.64, 0.04)],
      [0.056, 0.18, 0.11, 0.008],
    )
    for (let j = 0; j < 3; j++) f.oval(light, pt(0.64 + j * 0.093, 0.07 + j * 0.136, 0.72 - j * 0.083), 0.075)
    f.pose(4 * s)
    for (let j = 0; j < 4; j++) {
      const u = 0.16 + j * 0.176
      const end = pt(0.32 + j * 0.29, -2.14 + j * 0.28, -0.43 - j * 0.07)
      const path = [
        pt(u, -0.19, 0.25),
        pt(u * 1.41, -0.54, 0.4),
        pt(u * 1.89, -1.03 + j * 0.12, 0.14),
        pt(u * 1.2, -1.53 + j * 0.16, -0.16),
        end,
      ]
      f.arc(j % 2 ? plum : ink, path, [0.19, 0.15, 0.095, 0.07, 0.009], 18)
      f.oval(light, end, 0.07, 0.144, 0.069)
      for (let i = 1; i < 4; i++)
        f.oval(i === 2 ? light : gold, path[i], 0.18 - i * 0.028, 0.052, 0.18 - i * 0.028)
    }
    f.pose(0)
  }
  f.hoop(gold, [0, 0.32, -0.46], 1.39, 0.051)
  for (let i = -6; i <= 6; i++) {
    const a = (i * PI) / 10
    const p = (r) => [sin(a) * r, 0.32 + cos(a) * r, -0.46]
    f.rod(shell, p(1.37), p(i % 2 ? 1.64 : 1.9), 0.113, 0)
    f.oval(light, p(1.39), 0.104)
  }
  const m = f.mesh()
  glow(m, 0xff1a89, 0, 0.16, 1.3, 1.77, 0.5)
  return m
}
export function wards() {
  const shell = new T.Mesh(
    new T.SphereGeometry(1, 32, 20),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
    varying vec3 local,N,V;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      V=-view.xyz;
      local=position;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `
    varying vec3 local,N,V;
    void main(){
      float rim=1.-abs(dot(normalize(N),normalize(V)));
      float v=local.y*9.+.18*cos(atan(local.z,local.x)*12.);
      float stripe=1.-smoothstep(.0,.08,abs(fract(v)-.5));
      gl_FragColor=vec4(1.,.04,.33,.06+.94*pow(rim,2.)+.26*stripe);
    }`,
    }),
  )
  const f = forge(stone)
  for (let i = 0; i < 2; i++) {
    const p = []
    for (let j = 0; j <= 32; j++) {
      const a = PI * (j / 4 + i)
      p.push([cos(a) * 0.12, sin(a) * 0.12, j / 32 - 0.5])
    }
    f.arc(
      '#ff319d',
      p,
      p.map(() => 0.027),
      64,
      4,
    )
  }
  f.rod('#fff0ad', [0, 0, -0.5], [0, 0, 0.5], 0.024)
  const thread = f.mesh()
  return (get, e) => {
    const ally = e.ward
    const bubble = get((e.bubble ??= {}), shell)
    bubble.position.copy(ally.m)
    bubble.scale.setScalar((ally.type === 3 ? 2.16 : 1.65) * ally.size)
    bubble.rotation.y = e.age * 1.61
    const link = get((e.link ??= {}), thread)
    link.position.lerpVectors(e.m, ally.m, 0.5)
    link.lookAt(ally.m)
    link.rotateZ(e.age * 6)
    link.scale.z = Math.max(0.01, e.m.distanceTo(ally.m))
  }
}
