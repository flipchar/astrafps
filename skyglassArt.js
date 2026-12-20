import { forge } from './forge.js'
import * as T from 'three'
import { stone } from './finish.js'
import { lens } from './skyglass.js'
import { PI, sin, cos, glow } from './art.js'

const bronze = 0xac6436,
  gold = 0xffce73,
  ink = 0x171831,
  indigo = 0x343568,
  blue = '#54faff',
  hot = '#ffbb46',
  pearl = 0x9fe0fa
export function skyglassArt(group, map, batch, moving) {
  const { x, z, h, y } = lens
  const f = batch(x, z)
  const panes = []
  f.finish(0.73)
  for (const b of map.spans.filter((b) => b.skyglass)) {
    const s = Math.sign(b.z - z)
    const at = (u, v, t) => [x + u, h + v, z + s * (lens.halfGap + t)]
    const len = b.d * 2
    panes.push(b)
    for (const v of [-0.84, -1.04]) {
      for (const q of [-1, 1])
        f.rod(v < -0.9 ? blue : bronze, at(q * 3.76, v, 0), at(q * 3.76, v, len), v < -0.9 ? 0.038 : 0.17)
    }
    for (let i = 0; i < 4; i++) {
      const t = ((i + 0.5) * len) / 4
      for (const q of [-1, 1])
        for (const d of [-1, 1]) {
          const p = (u, v, k) => at(q * u, v, t + d * k)
          f.arc(
            bronze,
            [p(0, -1.14, 0), p(1.94, -1.02, 1.97), p(3.43, -1.29, 3.54), p(4.09, -2.36, len / 8)],
            [0.18, 0.088, 0.173, 0.06],
            12,
            7,
          )
          f.arc(
            gold,
            [p(0, -1.06, 2.52), p(1.59, -1.01, 1.89), p(2.81, -1.02, 0)],
            [0.062, 0.048, 0.077],
            10,
            5,
          )
        }
      for (const r of [0.64, 0.86, 1.3]) f.hoop(r === 0.86 ? blue : gold, at(0, -1.21, t), r, 0.069, PI / 2)
      f.rod(blue, at(0, -1.02, t), at(0, -2.03, t), 0.41, 0, 8)
    }
    for (const t of [0, len])
      for (const q of [-1, 1]) {
        const p = (u, v) => at(q * u, v, t)
        f.arc(
          gold,
          [p(0, -1.48), p(2.3, -1.05), p(3.36, -0.79), p(4.21, -0.06)],
          [0.21, 0.107, 0.18, 0.13],
          12,
          6,
        )
        for (let i = 0; i < 8; i++) {
          const u = i * 0.46 + 0.23
          f.rod(i % 2 ? bronze : blue, p(u, -0.19), p(u, -1.38 + u * 0.19), 0.084, 0, 5)
        }
      }
    f.box(ink, [x, h - 0.45, b.z], 2 * b.w, 0.74, len)
    for (let i = 0; i < 8; i++) {
      const l = len / 8,
        t = (i + 0.5) * l
      f.box(i % 2 ? indigo : 0x263156, at(0, -0.04, t), 8.36, 0.08, l - 0.018)
      for (const q of [-1, 1]) {
        const p = (u, v) => at(u * q, 0.017, t + v * l)
        f.arc(
          bronze,
          [p(0, -0.5), p(1.37, -0.31), p(2.46, 0.17), p(3.55, 0.5)],
          [0.046, 0.072, 0.054, 0.03],
          9,
          5,
        )
        f.arc(
          gold,
          [p(0, 0.5), p(1.04, 0.26), p(1.67, -0.23), p(3.55, -0.5)],
          [0.027, 0.049, 0.044, 0.036],
          9,
          5,
        )
        f.rod(i < 2 ? hot : blue, p(2.13, 0.02), p(2.94, -0.21), 0.09, 0, 6)
        const rim = (a, v) => at(q * 4.19, v, t + l * a)
        f.arc(
          bronze,
          [rim(-0.5, -0.4), rim(-0.13, -1), rim(0, -1.34), rim(0.13, -1), rim(0.5, -0.4)],
          [0.046, 0.1, 0.13, 0.1, 0.046],
          10,
          6,
        )
        f.rod(blue, rim(0, -0.58), rim(0, -1.22), 0.082, 0)
      }
    }
    for (const q of [-1, 1]) {
      for (const r of [3.53, 3.8, 4.14]) {
        f.rod(r === 3.8 ? blue : gold, at(r * q, 0, 0), at(r * q, 0, len), r === 4.14 ? 0.098 : 0.043)
      }
      for (const t of [3, 14.5, 26]) {
        const a = (r, v, k = 0) => at(q * r, v, t + k)
        f.rod(bronze, a(4.4, -0.66), a(5.88, 12), 0.065, 0.044)
        f.rod(gold, a(4.44, -0.66), a(5.88, 12), 0.037, 0.036)
        for (const d of [-1, 1])
          f.arc(
            0x51426b,
            [a(4.32, 0), a(4.48, 1.22, d * 0.41), a(4.61, 2.4, d * 0.25), a(4.76, 3.5)],
            [0.19, 0.12, 0.08, 0.019],
            12,
            6,
          )
        f.rod(blue, a(4.38, 0.49), a(4.64, 2.51), 0.135, 0.018)
      }
      for (let i = 0; i < 3; i++)
        f.rod(hot, at(1.33 * q, 0.041, 1.7 + i * 0.82), at(0, 0.041, 0.86 + i * 0.82), 0.061, 0.117)
    }
    for (const t of [0, len]) f.rod(gold, at(-4.2, 0, t), at(4.2, 0, t), 0.095)
  }
  // A winged, faceted mirror hangs in the break between the two spans.
  const ring = forge(stone)
  ring.finish(0.82)
  for (const r of [2.78, 2.97, 3.25])
    ring.hoop(r === 2.97 ? ink : gold, [0, 0, 0], r, r === 2.97 ? 0.185 : 0.068)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const u = i / 6,
        root = 2.86 + 0.37 * sin(u * PI)
      const p = (a, b, c) => [s * (root + a), 1.27 - u * 2.33 + b, c]
      const end = 3.78 - u * 2.16
      const line = [
        p(0, 0, 0),
        p(0.83, 0.2, 0.16),
        p(1.85 - u * 0.74, 0.33, 0.15),
        p(end, 2.62 - u * 3.18, 0),
      ]
      ring.arc(i % 2 ? bronze : gold, line, [0.15, 0.28, 0.18, 0], 14, 8, 0.27)
      for (const q of [-1, 1])
        ring.arc(
          pearl,
          line.map(([x, y, z], i) => [x, y + 0.05, z + q * [0.15, 0.27, 0.15, 0][i]]),
          [0.04, 0.075, 0.05, 0],
          10,
          5,
        )
    }
  }
  const core = forge(stone)
  core.hoop(blue, [0, 0, 0], 2.65, 0.063)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      p = (r, d = 0) => [cos(a + d) * r, sin(a + d) * r, 0]
    core.rod(i % 4 ? gold : hot, p(3.1), p(i % 4 ? 2.91 : 2.24), i % 4 ? 0.061 : 0.14, 0.008, 6)
    if (!(i % 4)) core.rod(blue, p(3.08), p(3.71), 0.148, 0, 5)
  }
  const fixed = ring.mesh(),
    dial = core.mesh()
  for (const m of [fixed, dial]) {
    m.position.set(x, y, z)
    group.add(m)
  }
  const star = glow(group, 0x33baff, x, y, z, 8, 0.44)
  const glass = inlay(panes)
  group.add(glass)
  moving.push((t, g) => {
    const near = Math.abs(g.p.x - x) < 112 && Math.abs(g.p.z - z) < 120
    fixed.visible = near
    glass.visible = near
    glass.material.uniforms.time.value = t
    dial.visible = near && !(g.journey.lensReady > g.time)
    star.visible = dial.visible && Math.abs(g.p.z - z) > 4
    if (near) dial.rotation.z = t * 0.39
  })
}
// Shared top and underside. The deep stars move behind the etched lines
// as the player changes sightline, including when looking up from below.
function inlay(panes) {
  const geo = new T.BufferGeometry(),
    pts = []
  for (const b of panes)
    for (const y of [b.h + 0.008, b.bottom - 0.016]) {
      for (const [a, d] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ])
        pts.push(b.x + a * 3.47, y, b.z + d * b.d)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 world;
    void main(){world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 world;uniform float time;
   float line(float d,float w){float f=max(.001,fwidth(d));return 1.-smoothstep(w-f,w+f,abs(d));}
   void main(){
    vec3 ray=normalize(world-cameraPosition);
    vec2 p=vec2(world.x-138.,abs(world.z+192.)-3.5);
    vec2 q=p+ray.xz*.82/(.36+abs(ray.y));
    float fog=sin(q.x*1.35+sin(q.y*1.52+time*.34))+sin(q.y*.94-.31*time)+cos(q.x*3.46-q.y*1.81);
    vec3 col=mix(vec3(.016,.03,.095),vec3(.118,.065,.285),.5+.155*fog);
    col+=vec3(.024,.13,.28)*pow(.5+.5*sin(q.x*1.76+sin(q.y*1.16+time*.5)),5.);
    vec2 tile=q*2.35;
    float star=fract(sin(dot(floor(tile),vec2(23.41,12.79)))*4527.32);
    col+=vec3(.4,.8,1.)*step(.72,star)*(1.-smoothstep(0.,.11,length(fract(tile)-.5)));
    vec2 r=vec2(p.x,mod(p.y,7.375)-3.6875);
    float t=atan(r.y,r.x),d=length(r);
    float petals=line(d-1.68-.71*cos(8.*t),.027)+line(d-1.57-.65*cos(8.*t),.014);
    col+=vec3(.12,.42,.52)*(petals+.72*line(d-2.95,.027)+.6*line(d-3.08,.014));
    col+=vec3(.28,.28,.5)*(line(abs(p.x)-3.36,.035)+line(p.y-14.75,.028));
    gl_FragColor=vec4(col,1.);
   }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.userData.release = () => mat.dispose()
  return mesh
}
