import * as T from 'three'
import { firebird } from './atlas.js'
import { lensCooldown } from './belfry.js'
import { glow } from './art.js'
const { cos, sin, PI } = Math
const sides = [-1, 1],
  brass = 0xb06738,
  gold = 0xffc166,
  dark = 0x291e34,
  green = 0x125052,
  sun = '#ff9336',
  ice = '#46ffdf'
const h = firebird.target.y

// Two rows of flight feathers sweep up from a narrow keel. Each quill has
// a darker underside and a separate incandescent shaft.
function plumage(f, point, n) {
  for (const s of sides)
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1)
      const tip = 8.6 - 4.1 * k
      const at = (u, v, d) => point(s * u, v, d)
      const path = [
        at(0.35, 0.07, -0.12),
        at(1.7, -0.01 - k * 0.92, -0.27),
        at(tip * 0.74, 0.51 - 2.54 * k, -0.05),
        at(tip, 3.8 - 5.3 * k, 0.18),
      ]
      f.arc(i % 2 ? brass : green, path, [0.18, 0.32, 0.38, 0.012], 16, 7, 0.13)
      for (const face of sides) {
        const shift = (p, d) => [p[0], p[1] + 0.06, p[2] + d * face]
        f.arc(
          gold,
          path.map((p, j) => shift(p, [0.2, 0.33, 0.36, 0][j])),
          [0.086, 0.126, 0.078, 0.008],
          11,
          5,
        )
        f.arc(
          i % 3 ? sun : ice,
          path.map((p, j) => shift(p, [0.27, 0.41, 0.42, 0][j])),
          [0.048, 0.062, 0.047, 0.003],
          11,
          5,
        )
      }
    }
}
function phoenix(group, f) {
  const pt = (x, y, z = 0) => [114 + x, h + 8.8 + y, 123 + z]
  plumage(f, pt, 8)
  f.oval(green, pt(0, 0), 0.99, 1.56, 1.03)
  for (const s of sides) {
    const p = (u, v, w) => pt(u, v, w * s)
    f.arc(
      gold,
      [p(0, -0.8, 0), p(0, 0.66, 0.72), p(0, 0.71, 1.5), p(0, 0.28, 2.38), p(0, -0.12, 2.46)],
      [0.36, 0.63, 0.54, 0.24, 0.02],
      15,
      8,
    )
    for (const d of sides) {
      f.oval(dark, p(d * 0.43, 0.78, 1.51), 0.21, 0.19, 0.3)
      f.oval(ice, p(d * 0.54, 0.76, 1.66), 0.09, 0.095, 0.17)
      f.arc(
        brass,
        [p(d * 0.38, 0.86, 1.87), p(d * 0.55, 1.11, 1.31), p(d * 0.96, 1.94, 0.37)],
        [0.06, 0.22, 0.006],
        12,
        6,
      )
      f.arc(
        gold,
        [p(d * 0.73, -0.28, 0.68), p(d * 0.56, -1.02, 0.52), p(0, -2.16, 0.22)],
        [0.19, 0.25, 0.01],
        10,
        6,
      )
    }
    f.oval(sun, p(0, -0.56, 0.91), 0.37, 0.65, 0.26)
  }
  f.hoop(gold, pt(0, 0), 1.87, 0.11)
  f.hoop(sun, pt(0, 0), 2.02, 0.04)
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.24
    f.rod(gold, pt(1.89 * sin(a), 1.89 * cos(a)), pt(3.12 * sin(a), 3.12 * cos(a)), 0.135, 0.002)
  }
  glow(group, 0xff8821, ...pt(0, -0.65, 0), 9, 0.39)
}
function glass(group, b, moving) {
  const mat = new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, lock: { value: new T.Vector2() } },
    vertexShader: `varying vec3 P;
 void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader: `varying vec3 P;uniform float t;uniform vec2 lock;
 void main(){
   vec3 v=normalize(cameraPosition-P);
   float x=abs(P.x-114.);
   float d=abs(P.z-123.);
   float q=d+.53*x+.11*x*x;
   float edge=abs(fract(q*.49)-.5);
   float vein=abs(fract(q*4.9)-.5);
   float glint=pow(.5+.5*cos(.7*q-2.4*t),9.);
   vec3 c=mix(vec3(.021,.017,.047),vec3(.014,.18,.173),.5+.5*cos(q*3.078+2.*v.z));
   c+=vec3(.14,.038,.007)*(1.-smoothstep(.0,.13,vein));
   c+=vec3(.76,.38,.085)*(1.-smoothstep(.0,.026+fwidth(edge),edge))*(.45+glint);
   c+=vec3(.53,.19,.09)*pow(1.-abs(v.y),3.);
   c+=vec3(.71,.24,.056)*glint*exp(-abs(x-3.66)*4.);
   if(P.z>152. && P.z<160.){
     vec2 local=P.xz-vec2(111.,156.);
     float r=length(local);
     float dial=abs(r-1.6);
     c=mix(c,vec3(.007,.023,.047),1.-smoothstep(1.59,1.66,r));
     c+=vec3(.97,.54,.11)*(1.-smoothstep(.032,.077,dial));
     vec3 light=mix(vec3(.18,.046,.017),vec3(.13,1.,1.),step(1.,lock.x));
     float ring=1.-smoothstep(.043,.078,abs(r-1.31));
     c+=ring*light+vec3(.98,.48,.036)*ring*step(fract(atan(local.x,local.y)*.15915+1.),lock.x);
     for(int i=0;i<3;i++){
       float k=float(i);
       float a=length(local-vec2(0.,(k-1.)*.65));
       vec3 tint=i==0?vec3(.15,1.,1.):i==1?vec3(1.,.23,.54):vec3(1.,.62,.08);
       c+=tint*(1.-smoothstep(.19,.25,a))*(.11+step(k+1.,lock.y));
     }
     float chevron=abs(local.x+1.02-abs(local.y)*.58);
     c+=light*(1.-smoothstep(.054,.095,chevron))*step(abs(local.y),.79);
   }
   gl_FragColor=vec4(c,1.);
 }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(9.8, b.d * 2), mat)
  plane.rotation.x = -PI / 2
  plane.position.set(b.x, h + 0.019, b.z)
  group.add(plane)
  plane.userData.release = () => {
    plane.geometry.dispose()
    mat.dispose()
  }
  moving.push((t, g) => {
    mat.uniforms.t.value = t
    const lens = g.lenses[2]
    mat.uniforms.lock.value.set(Math.min(1, (g.time - lens.last) / lensCooldown), lens.targets || 0)
  })
}
export function firebirdWalk(group, map, batch, moving) {
  const f = batch(114, 123)
  f.finish(0.7)
  for (const b of map.spans.filter((b) => b.firebird)) {
    glass(group, b, moving)
    f.box(dark, [114, h - 0.5, b.z], 10, 1, 2 * b.d)
    for (const z of [b.z - b.d, b.z + b.d]) {
      for (const y of [-0.86, -0.24]) f.rod(gold, [109, h + y, z], [119, h + y, z], 0.081, 0.081, 6)
      for (let i = -5; i <= 5; i++) {
        const x = 114 + i * 0.83
        f.rod(i % 2 ? brass : sun, [x, h - 0.82, z], [x, h - 0.23, z], 0.043, 0.14, 6)
      }
    }
    for (let z = b.z - b.d + 3; z < b.z + b.d - 1; z += 6) {
      const p = (u, v) => [114 + u, h - 1.16, z + v]
      f.hoop(gold, p(0, 0), 1.21, 0.074, PI / 2, 0, 0, 16)
      for (const s of sides)
        for (const d of sides) {
          f.arc(
            brass,
            [p(0, 2.95 * d), p(1.63 * s, 0.72 * d), p(4.79 * s, 2.63 * d)],
            [0.15, 0.095, 0.105],
            9,
            5,
          )
          f.rod(sun, p(0.81 * s, 0), p(0, 1.25 * d), 0.043, 0.016, 5)
        }
    }
    for (const s of sides) {
      const x = 114 + s * 5
      for (const y of [-0.17, -0.82]) f.box(brass, [x, h + y, b.z], 0.38, 0.26, b.d * 2)
      for (const dx of [3.32, 4.14, 4.83]) {
        const ranges =
          s === -1 && b.z > 123 && dx < 4.8
            ? [
                [126, 154.25],
                [157.75, 165],
              ]
            : [[b.z - b.d, b.z + b.d]]
        for (const [a, end] of ranges)
          f.box(gold, [114 + dx * s, h + 0.044, (a + end) / 2], 0.073, 0.062, end - a)
      }
      for (let z = b.z - b.d + 1.5; z < b.z + b.d; z += 3) {
        const p = (u, y, v) => [x + s * u, h + y, z + v]
        f.arc(
          gold,
          [
            p(0.14, -0.33, -1.4),
            p(0.18, -0.81, -0.33),
            p(0.19, -1.23, 0),
            p(0.18, -0.81, 0.33),
            p(0.14, -0.33, 1.4),
          ],
          [0.09, 0.085, 0.16, 0.085, 0.09],
          10,
          5,
        )
        f.rod(sun, p(0.18, -0.18, 0), p(0.18, -1, 0), 0.088, 0.022)
        f.rod(brass, p(0, -1.1, 0), p(-5, -1.1, 0), 0.09)
      }
    }
  }
  for (const s of sides) {
    const p = (u, y, z) => [114 + s * u, h + y, z]
    for (const z of [101, 145, 159]) {
      if (s > 0 && z === 145) continue
      f.arc(
        green,
        [p(5, -0.87, z), p(5.47, 2, z), p(4.4, 6.6, z), p(1, 9, z)],
        [0.39, 0.33, 0.19, 0.038],
        18,
        7,
      )
      f.arc(
        gold,
        [p(5, -0.87, z), p(5.26, 2, z), p(4.17, 6.47, z), p(1, 9, z)],
        [0.12, 0.096, 0.07, 0.012],
        18,
        6,
      )
      f.rod(sun, p(5.01, 1, z), p(5.02, 3, z), 0.086, 0.028)
    }
    for (const q of sides) {
      const a = (u, y, v) => p(u, y, 123 + q * v)
      f.arc(
        brass,
        [a(5, -0.63, 6), a(5.81, 1.27, 5.7), a(5.7, 5.1, 4.2), a(3.9, 8.29, 0.04)],
        [0.52, 0.38, 0.24, 0.11],
        18,
        8,
      )
      f.arc(
        sun,
        [a(4.87, 0, 6), a(5.44, 1.26, 5.7), a(5.46, 5.1, 4.2), a(3.9, 8.29, 0.04)],
        [0.07, 0.08, 0.063, 0.01],
        18,
        5,
      )
    }
  }
  phoenix(group, f)
  // Forge vent and a pair of fluted castings that frame the landing.
  const { x, z, h: y } = firebird
  const plate = batch(x, z)
  for (const r of [0.49, 1.65, 1.94, 2.13])
    plate.hoop(r === 1.65 || r === 0.49 ? ice : gold, [x, y + 0.07, z], r, 0.067, PI / 2)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    plate.rod(
      i % 4 ? brass : ice,
      [x + 1.72 * cos(a), y + 0.08, z + 1.72 * sin(a)],
      [x + 2.06 * cos(a), y + 0.08, z + 2.06 * sin(a)],
      0.064,
      0.024,
    )
  }
  for (const q of sides) {
    for (let i = 0; i < 3; i++)
      plate.rod(
        ice,
        [x + 1 - i * 0.87, y + 0.12, z + q * 0.85],
        [x + 0.42 - i * 0.87, y + 0.12, z],
        0.086,
        0.045,
      )
    const p = (u, v, w) => [119 + u, h + v, z + q * w]
    plate.arc(
      green,
      [p(0, -0.6, 4), p(1.2, 1.8, 5.3), p(1, 5, 4.6), p(-0.8, 8, 2.46)],
      [0.56, 0.3, 0.2, 0.04],
      17,
      7,
    )
    for (let i = 0; i < 3; i++)
      plate.arc(
        i === 0 ? ice : gold,
        [p(0.5, -0.77, 3.7), p(1.45, 1.32, 4.7), p(1.4, 3.7, 4.61 + i), p(1, 5.3 + i * 0.72, 5.86 + i)],
        [0.1, 0.17, 0.13, 0.01],
        14,
        6,
      )
  }
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({
      color: 0x42ffde,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    72,
  )
  group.add(sparks)
  sparks.frustumCulled = false
  sparks.userData.release = () => {
    sparks.geometry.dispose()
    sparks.material.dispose()
    sparks.dispose()
  }
  const pose = new T.Object3D()
  moving.push((t, g) => {
    const distance = g.p.distanceToSquared({ x, y, z })
    sparks.visible = distance < 35 ** 2
    if (!sparks.visible) return
    sparks.material.opacity = Math.min(1, (35 - Math.sqrt(distance)) / 9)
    let k = 0
    for (let i = 0; i < 36; i++) {
      const u = i / 35
      const pulse = (0.5 + 0.5 * cos(PI * 2 * (u - t))) ** 6
      const r = 0.062 + 0.071 * pulse
      pose.scale.set(r, 0.153 + pulse * 0.15, r)
      pose.rotation.z = Math.atan2(30, 9.2 + 14 * firebird.duration ** 2 * (1 - 2 * u))
      for (const q of sides) {
        pose.position.set(
          x - 30 * u,
          y + 0.21 + 9.2 * u + 14 * firebird.duration ** 2 * u * (1 - u),
          z + q * 1.48,
        )
        pose.updateMatrix()
        sparks.setMatrixAt(k++, pose.matrix)
      }
    }
    sparks.instanceMatrix.needsUpdate = true
  })
  f.finish(0)
}
