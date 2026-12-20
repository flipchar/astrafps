import * as T from 'three'
import { shieldArt } from './shieldArt.js'
import { stone } from './finish.js'
import { skywalk } from './atlas.js'
import { PI, sin, cos } from './art.js'
const brass = 0xb2763e,
  gold = 0xe6bc79,
  iron = 0x302331,
  jade = 0x246778
const tide = '#39faff',
  ember = '#ff6c24'
const h = skywalk.h

// Shallow runnels trace the path around the turn, visible even at grazing angles.
function runnels(group, moving) {
  const mat = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    vertexShader: `varying vec3 v;
 void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 v;uniform float clock;uniform sampler2D grain;
 void main(){
   vec2 q=v.xz-vec2(-102.,-6.);
   float x=mix(-q.y,q.x,smoothstep(-2.,2.,q.y-q.x)),s=q.y-q.x-clock*6.;
   vec3 n=texture2D(grain,vec2(s*.052,x*.32)).rgb;
   vec3 m=texture2D(grain,vec2(s*.11+clock*.13,x*.46)+n.xy*.08).rgb;
   float foam=pow(max(0.,1.-abs(m.y+n.x-1.)*6.),3.);
   float wave=pow(.5+.5*cos(s*1.16+1.6*abs(x)+n.r*1.3),9.);
   float edge=smoothstep(1.54,2.,abs(x)+m.r*.11);
   float wake=1.-smoothstep(.01,.08,abs(abs(x)-1.5+.14*sin(s*1.1)+.09*(n.g-.5)));
   vec3 col=mix(vec3(.006,.055,.134),vec3(.034,.65,.66),m.g*n.x*1.6);
   col+=vec3(.53,.97,1.)*(.25*wave+.28*foam+.43*edge+.41*wake);
   col+=vec3(.58,.29,.12)*pow(max(0.,m.x+n.g-.49),4.)*.24;
   gl_FragColor=vec4(col,1.);
 }`,
  })
  for (const [x, z, w, d] of [
    [-67.5, -6, 65, 4],
    [-102, 16.5, 4, 49],
  ]) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w, d), mat)
    mesh.rotation.x = -PI / 2
    mesh.position.set(x, h + 0.064, z)
    group.add(mesh)
  }
}

function outfall(group, batch, moving) {
  const f = batch(-102, 25)
  // Cantilever the lip from the stone walls on either side of the channel.
  for (const side of [-1, 1]) {
    const p = (u, y, z) => [-102 + side * u, y, z]
    for (const z of [1, 14]) {
      f.arc(jade, [p(9, 4, z), p(8, 9, z), p(5.5, 12, z), p(0, 14, z)], [0.9, 1, 0.6, 0.51], 12)
      f.arc(
        brass,
        [p(9, 4, z + 0.77), p(8, 9, z + 0.77), p(5.5, 12, z + 0.51), p(0, 14, z + 0.39)],
        [0.2, 0.23, 0.17, 0.13],
        12,
      )
    }
    f.arc(iron, [p(8.7, 7, 14), p(5, 9, 20), p(3.6, 11, 29), p(3.6, 14, 40)], [0.82, 0.85, 0.58, 0.21], 18)
    f.arc(
      gold,
      [p(8.7, 6.35, 14), p(5, 8.35, 20), p(3.6, 10.48, 29), p(3.6, 13.8, 40)],
      [0.16, 0.19, 0.16, 0.13],
      18,
      5,
    )
    for (let z = 20; z < 39; z += 4)
      f.rod(brass, p(z === 20 ? 5 : 3.6, 9 + (z - 20) * 0.23, z), p(4, 14.4, z), 0.14, 0.29)
    f.bevel(brass, p(3.55, 14.54, 41), 3, 0.83, 0.94, 0.13)
    f.rod(jade, p(3.56, 14.7, 41), p(3.56, 11.45, 41), 0.89, 0.04)
    f.oval(tide, p(3.56, 13.36, 41.45), 0.23, 0.41, 0.19)
  }
  const uniforms = { clock: { value: 0 } }
  const spray = new T.Points(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;varying float alpha;
   void main(){
     float id=float(gl_VertexID);
     vec3 r=fract(sin(vec3(id+1.)*vec3(3.95,12.875,81.79))*3897.57);
     float t=fract(r.y+clock*(.96+r.z*.62));
     vec3 p=vec3((r.x-.5)*4.+cos(id)*t*2.,.08+4.*t*(1.-t)*(.38+1.39*r.z),sin(id)*(.5+2.35*t));
     vec4 mv=modelViewMatrix*vec4(p,1.);
     alpha=(1.-t)*.67;
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp((24.+86.*r.x)/max(.2,-mv.z),1.,40.);
   }`,
      fragmentShader: `varying float alpha;void main(){
     gl_FragColor=vec4(.45,.94,1.,alpha*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
   }`,
    }),
  )
  spray.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(420 * 3), 3))
  spray.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 6)
  spray.position.set(-102, 0, 41.2)
  group.add(spray)
  const wake = new T.Mesh(
    new T.PlaneGeometry(16, 16),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float clock;
   void main(){
     float r=length(vec2(max(abs(q.x)-1.4,0.),q.y));
     float t=r*5.2-clock*6.8+sin(q.y*4.+cos(q.x*4.+clock))*.6;
     float a=pow(.5+.5*cos(t),6.)*(1.-smoothstep(1.,6.,r));
     gl_FragColor=vec4(.35,.91,1.,.51*a);
   }`,
    }),
  )
  wake.rotation.x = -PI / 2
  wake.position.set(-102, 0.1, 41.2)
  group.add(wake)
  moving.push((t, g) => {
    uniforms.clock.value = t
    spray.visible = wake.visible = g.p.distanceToSquared(spray.position) < 90 ** 2
  })
}
export function crossings(group, map, batch, moving) {
  shieldArt(group, moving)
  outfall(group, batch, moving)
  runnels(group, moving)
  // Staggered mantlets shelter the flanks without obstructing a straight run.
  for (const b of map.blocks.filter((b) => b.screen)) {
    const f = batch(b.x, b.z),
      p = (y, u = 0) => [b.x, h + y, b.z + u],
      light = b.x < 0 ? tide : ember
    f.finish(0.65)
    const enamel = b.x < 0 ? 0x126a79 : 0x9c3022
    // Crown and cheek plates share a convex section. Keep the high point
    // of the crest at the same height as the projectile collision box.
    const profile = [
      [0, 1.53, 0.76],
      [0.21, 1.54, 0.77],
      [0.36, 1.45, 0.69],
      [0.63, 1.39, 0.6],
      [1.5, 1.49, 0.62],
      [2.25, 1.51, 0.59],
      [2.49, 1.42, 0.56],
      [2.76, 1.12, 0.51],
      [2.97, 0.64, 0.41],
      [3.25, 0.04, 0.12],
    ]
    const verts = [],
      tri = []
    const count = 32
    for (let i = 0; i < profile.length; i++) {
      const [y, w, d] = profile[i]
      for (let j = 0; j < count; j++) {
        const t = (2 * PI * j) / count
        const u = Math.sign(cos(t)) * Math.pow(Math.abs(cos(t)), 0.62)
        const v = Math.sign(sin(t)) * Math.pow(Math.abs(sin(t)), 0.62)
        verts.push(d * u, y, w * v)
        if (i) {
          const a = i * count + j,
            c = i * count + ((j + 1) % count)
          tri.push(a - count, a, c, c, c - count, a - count)
        }
      }
    }
    const shell = new T.BufferGeometry()
    shell.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    shell.setIndex(tri)
    shell.computeVertexNormals()
    f.add(shell, iron, p(0))
    shell.dispose()
    f.oval(brass, p(0.18), 0.78, 0.26, 1.56)
    f.oval(enamel, p(0.32), 0.73, 0.19, 1.5)
    for (const a of [-1, 1]) {
      const q = (y, z = 0, x = 0.625) => [b.x + a * x, h + y, b.z + z]
      f.arc(
        brass,
        profile.map(([y, w]) => p(y, a * (w - 0.045))),
        [0.056, 0.087, 0.078, 0.045],
        22,
        7,
      )
      f.hoop(gold, q(1.62), 0.56, 0.061, 0, PI / 2, 0, 32)
      f.hoop(enamel, q(1.62), 0.465, 0.074, 0, PI / 2, 0, 32)
      f.oval(light, q(1.62, 0, 0.672), 0.072, 0.36, 0.176)
      f.oval(iron, q(1.62, 0, 0.74), 0.021, 0.24, 0.059)
      for (const k of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const y = 0.42 + i * 0.38
          const path = [
            q(y, 0.12 * k),
            q(y + 0.21, k * 0.64),
            q(y + 0.37, k * 1.04, 0.55),
            q(0.86 + i * 0.58, k * 1.44, 0.32),
          ]
          f.arc(enamel, path, [0.022, 0.198, 0.14, 0.006], 10, 7)
          f.arc(
            i === 3 ? gold : brass,
            path.map(([u, v, w]) => [u + a * 0.106, v + 0.034, w]),
            [0.024, 0.059, 0.052, 0.009],
            10,
            6,
          )
        }
        f.arc(
          gold,
          [q(1.13), q(1.7, 0.62 * k), q(2.27, 0.39 * k, 0.57), q(3.26, 0, 0.12)],
          [0.01, 0.066, 0.059, 0.023],
          14,
          6,
        )
        f.arc(
          light,
          [q(2.31, 0.08 * k, 0.61), q(2.52, 0.21 * k, 0.59), q(2.71, 0.13 * k, 0.554), q(3.05, 0, 0.37)],
          [0.009, 0.038, 0.033, 0.004],
          9,
          5,
        )
      }
      f.rod(brass, q(0.44), q(1.08), 0.018, 0.132)
    }
    f.oval(gold, p(3.21), 0.155, 0.076, 0.132)
    f.finish(0)
  }
  // East stays under twin catenaries, with each cable tied back to the deck.
  // The cantilever faces the galley. Continue the prows' feather pattern under its lip.
  const beak = batch(150, -6)
  const lip = (u, y, v) => [151 + u, h - 1 + y, -6 + v]
  beak.finish(0.72)
  beak.box(iron, lip(0, 0.42, 0), 0.24, 0.86, 10)
  beak.oval(jade, lip(0.09, -0.02, 0), 0.51, 0.83, 1.05)
  beak.hoop(gold, lip(0.41, -0.04, 0), 0.72, 0.094, 0, PI / 2)
  beak.oval(iron, lip(0.43, -0.04, 0), 0.24, 0.66, 0.66)
  beak.oval(tide, lip(0.65, -0.04, 0), 0.135, 0.49, 0.21)
  beak.rod(gold, lip(0.26, -0.59, 0), lip(0.07, -1.47, 0), 0.32, 0.006)
  for (const s of [-1, 1]) {
    const point = (u, y, v) => lip(u, y, s * v)
    beak.rod(gold, point(0.15, 0.74, 0.15), point(0.15, 0.74, 5), 0.084)
    beak.arc(
      brass,
      [point(0.13, -0.25, 0.84), point(0.12, 0.25, 2.2), point(0.15, 0.51, 4.91)],
      [0.14, 0.18, 0.097],
    )
    for (let i = 0; i < 8; i++) {
      const z = 1.13 + i * 0.5
      beak.arc(
        i % 2 ? gold : brass,
        [
          point(0.11, 0.04 + i * 0.058, z),
          point(0.19, -0.46 + i * 0.058, z - 0.17),
          point(0, -1.32 + i * 0.116, z - 0.66),
        ],
        [0.19, 0.25, 0.006],
        8,
        6,
      )
      beak.oval(i % 2 ? ember : tide, point(0.39, -0.27 + i * 0.06, z - 0.09), 0.056, 0.12, 0.08)
    }
    for (let j = 0; j < 7; j++) {
      const x = 150 - j * 6
      const f = batch(x, -6)
      const p = (u, v) => [x + u, h - 1.1, -6 + s * v]
      f.rod(brass, p(0, 0), p(0, 4.8), 0.112)
      f.rod(iron, p(0, 4.5), p(-6, 4.5), 0.24)
      f.rod(brass, p(0, 0.13), p(-6, 4.49), 0.109)
      f.rod(brass, p(-6, 0.13), p(0, 4.49), 0.109)
      f.rod(gold, p(0, 0.25), p(-6, 0.25), 0.095)
      f.oval(ember, p(0, 0.66), 0.13, 0.19, 0.15)
    }
  }
  beak.finish(0)
  for (const side of [-1, 1]) {
    const at = (x, y, d = 5.56) => [x, h + y, -6 + side * d]
    for (const x of [49, 93, 137]) {
      const f = batch(x, -6)
      f.rod(iron, at(x, -1.23), at(x, 16), 1.01, 0.44, 10)
      for (const y of [0, 5, 12, 15.2]) f.rod(brass, at(x, y), at(x, y + 0.51), 1.08, 0.94)
      f.rod(gold, at(x, 15.6), at(x, 21), 0.8, 0)
      f.rod(ember, at(x, 5, 4.7), at(x, 12, 4.92), 0.094)
      for (const r of [0, 0.8]) {
        const arch = [at(x, 4 + r), at(x, 8 + r, 5.1), at(x, 11.4 + r, 3), at(x, 13 + r, 0)]
        f.arc(r ? brass : iron, arch, r ? [0.17, 0.23, 0.13, 0.11] : [0.42, 0.48, 0.41, 0.38], 11, 6)
      }
      if (x === 137) continue
      const cable = (t, y = 0) => at(x + t * 44, 6 + 36 * (t - 0.5) ** 2 + y)
      for (const y of [0, 0.52])
        f.arc(
          y ? gold : iron,
          [0, 0.25, 0.5, 0.75, 1].map((t) => cable(t, y)),
          [0.24, 0.19, 0.19, 0.19, 0.24],
          20,
          6,
        )
      for (let i = 1; i < 11; i++) {
        const t = i / 11
        f.rod(brass, at(x + 44 * t, -0.54, 5), cable(t), 0.063, 0.078, 5)
        f.oval(ember, cable(t), 0.17, 0.35, 0.17)
      }
    }
  }
  // The western bridge passes through concentric aqueduct ribs.
  for (const [x, z, turn] of [
    [-49, -6, false],
    [-73, -6, false],
    [-97, -6, false],
    [-102, 9, true],
    [-102, 32, true],
  ]) {
    const f = batch(x, z)
    const p = (u, v) => [x + (turn ? u : 0), h + v, z + (turn ? 0 : u)]
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const r = 6.9 + i * 0.52
        const points = Array.from({ length: 7 }, (_, k) =>
          p(side * r * cos((k * PI) / 12), 2.1 + r * sin((k * PI) / 12)),
        )
        f.arc([brass, jade, gold][i], points, [0.18, 0.23, 0.21, 0.17], 12, 6)
      }
      f.rod(jade, p(side * 5, -1), p(side * 7.54, 2.3), 0.69, 0.75)
      f.rod(brass, p(side * 7.54, 2.2), p(side * 7.54, 2.72), 1, 0.86)
      for (let i = 1; i <= 5; i++) {
        const a = (i * PI) / 12,
          pt = (r) => p(side * r * cos(a), 2.1 + r * sin(a))
        f.rod(brass, pt(6.72), pt(8.7), 0.2, 0.12)
        f.oval(tide, pt(6.65), 0.23, 0.35, 0.23)
      }
    }
    f.rod(brass, p(0, 8.9), p(0, 12.25), 0.52, 0)
    f.oval(tide, p(0, 8.57), 0.48, 0.88, 0.48)
  }
}
