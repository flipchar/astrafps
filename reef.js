import * as T from 'three'
import { reef, siren } from './atlas.js'
import { sirenGallery } from './sirenGallery.js'
import { PI, sin, cos, glow, seed } from './art.js'
const { x: X, z: Z, h } = reef
const gold = 0xe6b365,
  brass = 0xb57840,
  cyan = '#5dfff9',
  pink = '#ff6bb8',
  jade = 0x23505b
const tau = 2 * PI,
  sides = [-1, 1]
const pt = (x, y, z) => [X + x, y, Z + z]

// Scallop ribs share their exact boundary with the nacre, including the
// lobed edge. Fan and cup share one continuous angular parametrization.
function shell(f) {
  for (const cup of [false, true]) {
    const n = cup ? 24 : 14,
      cols = n * 8,
      rows = 22
    const sample = (u, t) => {
      const a = cup ? u * tau : (u - 0.5) * 2.34
      const wave = 0.5 - 0.5 * cos(u * n * tau)
      if (cup) {
        const r = (0.14 + t * 0.86) * (8.3 + 0.71 * wave)
        return pt(r * sin(a), 4.12 + 3.45 * t * t + 0.36 * wave * t, 1 + cos(a) * r * 0.77)
      }
      const r = t * (17.3 - 2.4 * a * a + 1.24 * wave) + 0.6
      return pt(
        r * sin(a),
        4.32 + r * cos(a),
        -5.7 + 4.4 * (t - 0.6) ** 2 + 2.7 * a * a * t + 0.76 * t * wave,
      )
    }
    const v = [],
      idx = []
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        v.push(...sample(i / cols, j / rows))
        const k = j * (cols + 1) + i
        if (i && j) idx.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    f.finish(0.885)
    f.add(g, 0xffe6c6, [0, 0, 0])
    const back = g.clone().setIndex([...idx].reverse())
    back.computeVertexNormals()
    f.add(back, 0xb77886, [0, 0, 0])
    f.finish(0.68)
    for (let i = 0; i <= n; i++) {
      const a = i / n
      const points = Array.from({ length: 7 }, (_, k) => sample(a, k / 6))
      f.arc(gold, points, [0.175, 0.095, 0.13], 14, 6)
      if (i === n) continue
      f.arc(
        brass,
        Array.from({ length: 9 }, (_, k) => sample(a + k / (8 * n), 1)),
        [0.136, 0.16, 0.13],
        10,
        6,
      )
      if (!cup) {
        for (const s of sides) {
          const path = [0.16, 0.52, 0.78, 0.9, 0.99].map((t, j) =>
            sample(a + (0.5 + s * [0, 0.29, 0.34, 0.23, 0][j]) / n, t),
          )
          f.arc(0xe89565, path, [0.029, 0.073, 0.043], 14, 5)
        }
        f.oval(pink, sample(a + 0.5 / n, 0.83), 0.097, 0.21, 0.21)
      }
    }
  }
  f.finish(0)
}

function fans(f, rng, x, y, z, angle) {
  const start = [x, y, z]
  if (y < 3) {
    f.rod(0x802444, [x, 0, z], start, 0.46, 0.31, 7)
    for (const a of [-1, 0, 1]) f.rod(jade, [x + a * 0.6, 0, z + 0.31], [x, 1.36, z], 0.46, 0.12)
  }
  function branch(p, a, r, n) {
    const b = a + rng() * 0.39 - 0.19
    const q = [
      p[0] + sin(b) * r * cos(angle),
      p[1] + cos(b) * r,
      p[2] + sin(b) * r * sin(angle) + (rng() - 0.5) * 0.51,
    ]
    f.rod(n === 0 ? pink : n === 1 ? 0xff468a : 0xbf315d, p, q, 0.042 + 0.051 * n, 0.023 + n * 0.039, 5)
    if (n === 0) return
    for (const s of sides) branch(q, b + s * (0.18 + rng() * 0.6), r * (0.58 + rng() * 0.27), n - 1)
  }
  for (const s of [-1, 0, 1]) branch(start, s * 0.72, 1.9, 5)
}

function nacre() {
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, lit: { value: 0 } },
    vertexShader: `varying vec3 N,P;
   void main(){N=normal;P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 N,P;uniform float clock,lit;
   void main(){
     vec3 n=normalize(N),d=normalize(cameraPosition-vec3(-318.,11.,-154.));
     float fres=1.-abs(dot(n,d));
     float oil=sin(5.*n.z+3.*n.x+cos(n.y*6.+clock)+clock*.52)+cos(n.y*4.+n.z*4.-clock*.6);
     oil+=.1*sin(17.*n.y+31.*n.x+sin(23.*n.z));
     oil+=.35*sin(14.*n.y+9.*n.x+sin(11.*n.z+clock*.4));
     vec3 c=.52+.19*cos(vec3(.1,2.4,4.2)+oil*1.89+fres*4.);
     c=mix(c,vec3(.99,.52,.65),.37);
     c+=.28*pow(max(0.,sin(43.*n.x+5.*oil)*cos(51.*n.y-3.*oil)),6.);
     c+=.31*pow(max(0.,cos(atan(n.x,n.z)*17.)),16.)*smoothstep(.41,.6,n.y);
     c=mix(c,vec3(.11,.94,1.),lit*.48);
     c+=vec3(.09,.46,.59)*pow(max(0.,dot(n,normalize(vec3(.24,1.,.5)))),4.);
     c+=vec3(1.,.63,.37)*pow(max(0.,-n.y),4.);
     c+=1.3*pow(max(0.,dot(reflect(-d,n),normalize(vec3(-.6,.7,.52)))),20.);
     c+=vec3(.99,.88,.72)*pow(fres,2.6);
     gl_FragColor=vec4(c,1.);
   }`,
  })
  const orb = new T.Mesh(new T.SphereGeometry(3.05, 52, 36), mat)
  orb.position.set(...pt(0, 11.3, 1.8))
  glow(orb, 0xff609c, 0, 0, 0, 17, 0.67)
  return orb
}
function skylight(group, f, moving) {
  const top = new T.Group()
  const fade = { value: 0 }
  top.position.set(X, 0, Z)
  group.add(top)
  const slice = new T.LatheGeometry(
    [
      [54, 5],
      [54, 29],
      [52, 36],
      [44, 43],
      [31, 48],
      [17, 52],
      [14, 52],
      [14, 57],
      [0.01, 57],
    ].map((a) => new T.Vector2(...a)),
    128,
  )
  const dome = new T.Mesh(
    slice,
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { fade },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 p;
   void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p; uniform float fade;
   void main(){
     float r=length(p.xz),a=atan(p.x,p.z);
     float x=abs(fract(a*5.09296)-.5);
     float w=abs(fract(a*1.27324)-.5);
     float y=p.y;
     float edge=abs(sin(a*16.));
     vec3 tile=vec3(.014,.093,.122)*(.69+.26*cos(a*32.)+.09*cos(y*3.));
     float lim=36.-5.*x-26.*x*x;
     float v=abs(fract(x*4.)-.5);
     float glass=(1.-smoothstep(.34,.38,x))*smoothstep(16.,22.,y)*(1.-smoothstep(lim-.21,lim,y));
     float lead=smoothstep(.065,.13,abs(sin(x*23.+y*4.)*sin(x*23.-y*4.)));
     float ribs=(1.-smoothstep(.33,.46,v))*(1.-smoothstep(lim-.5-v*4.,lim-v*4.,y));
     float lux=.6+.33*cos(12.*a+y*.76)+.09*sin(67.*a+y*2.);
     tile+=vec3(.09,.69,.74)*glass*(.09+.79*ribs*lead)*lux;
     tile+=vec3(.37,.23,.09)*(1.-smoothstep(.045,.15,abs(y-lim)))*(1.-step(.4,x));
     tile+=vec3(.026,.13,.14)*(1.-smoothstep(12.,32.,y));
     tile+=vec3(.14,.28,.22)*(1.-smoothstep(.015,.07,edge));
     tile+=vec3(.17,.133,.05)*(1.-smoothstep(.023,.046,abs(fract(y*.19)-.5)))*(1.-smoothstep(28.,38.,y));
     tile+=vec3(.024,.23,.26)*pow(1.-w*2.,4.)*smoothstep(33.,51.,y);
     tile+=vec3(.1,.45,.52)*smoothstep(44.,54.,y);
     gl_FragColor=vec4(y>56.9?vec3(.63,1.35,1.64):tile,fade*smoothstep(5.,16.,y));
   }`,
    }),
  )
  dome.scale.z = 1.16
  dome.renderOrder = -5
  top.add(dome)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      q = (r, y) => pt(r * sin(a), y, r * cos(a) * 1.16)
    f.arc(jade, [q(53, 16), q(51, 35), q(44, 42), q(32, 47), q(14, 51.7)], [1.3, 1.3, 0.99, 0.67, 0.29], 18)
    f.arc(
      brass,
      [q(51.7, 16), q(49.7, 35), q(43, 42), q(31, 46.6), q(14, 51.5)],
      [0.18, 0.19, 0.16, 0.11],
      18,
      5,
    )
  }
  const rays = new T.Mesh(
    new T.CylinderGeometry(11, 26, 49, 80, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { clock: { value: 0 }, fade },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float clock,fade;
   void main(){
     float a=v.x*6.2831853;
     float streak=pow(.5+.5*sin(a*29.+.45*sin(clock*.44)+sin(11.*a)),8.);
     float rays=.18+.42*streak+.125*sin(a*11.)+.05*cos(94.*a);
     gl_FragColor=vec4(.27,.88,1.,rays*smoothstep(.0,1.,v.y)*.52*fade);
   }`,
    }),
  )
  rays.position.y = 26
  rays.material.forceSinglePass = true
  top.add(rays)
  const halo = glow(top, 0x53efff, 0, 45, 0, 73, 0.56)
  halo.material = halo.material.clone()
  top.userData.release = () => {
    halo.material.dispose()
    for (const a of [dome, rays]) {
      a.material.dispose()
      a.geometry.dispose()
    }
  }
  moving.push((t, g) => {
    rays.material.uniforms.clock.value = t
    fade.value = 1 - T.MathUtils.smoothstep(Math.hypot((g.p.x - X) / 54, (g.p.z - Z) / 63), 1, 1.36)
    halo.material.opacity = 0.56 * fade.value
    top.visible = fade.value > 0
  })
}
function lantern(f, x, y, z) {
  const p = (h, r = 0, a = 0) => pt(x + r * sin(a), y + h, z + r * cos(a))
  f.rod(jade, p(-0.65), p(1), 0.42, 0.24)
  f.rod(brass, p(0.82), p(1.13), 0.26, 0.49)
  f.rod(gold, p(1.1), p(1.19), 0.5, 0.5)
  f.rod('#ff9230', p(1.19), p(2.18), 0.32, 0.29)
  f.oval('#ffea9c', p(1.65), 0.351, 0.53, 0.351)
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6
    f.rod(brass, p(1.18, 0.421, a), p(2.21, 0.421, a), 0.055, 0.046, 5)
    f.rod(gold, p(1.94, 0.421, a), p(2.19, 0.367, a + PI / 6), 0.04, 0.04, 5)
    f.rod(gold, p(1.94, 0.421, a), p(2.19, 0.367, a - PI / 6), 0.04, 0.04, 5)
  }
  f.rod(gold, p(2.18), p(2.26), 0.54, 0.53)
  f.rod(jade, p(2.26), p(2.59), 0.47, 0.15)
  f.rod(gold, p(2.59), p(2.93), 0.16, 0)
}
function chimes(local, f, moving) {
  const plane = new T.PlaneGeometry(7.4, 7.4)
  const gates = []
  for (const i of [-1, 0, 1]) {
    const x = i * siren.spacing
    const z = siren.z - Z
    for (const sign of sides) {
      const base = pt(x, h, z + sign * 2.83)
      f.rod(brass, base, pt(x, h + 0.62, z + sign * 2.83), 0.41, 0.2)
      f.rod(gold, pt(x, h + 0.62, z + sign * 2.83), pt(x, h + 1.48, z + sign * 2.83), 0.2, 0)
    }
    f.rod(brass, pt(x, h + 0.04, z - 2.85), pt(x, h + 0.04, z + 2.85), 0.071)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: {
        phase: { value: 0 },
        power: { value: 0 },
        tint: { value: new T.Color() },
        remaining: { value: 1 },
      },
      vertexShader: `varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float phase,power,remaining;uniform vec3 tint;
      void main(){
        float r=length(v);
        if(r>.99||r<.45)discard;
        float a=atan(v.x,v.y);
        float ar=abs(r-.76);
        float spin=a+phase;
        float rim=1.-smoothstep(.004,.016,ar);
        float rope=1.-smoothstep(.005,.017,abs(ar-.05-.03*cos(spin*9.)));
        float ticks=(1.-smoothstep(.013,.027,abs(r-.88)))*smoothstep(.78,.89,cos(a*48.));
        float glint=max(0.,1.-9.*(abs(r-.677)+abs(sin(spin*3.))*.3));
        float spark=pow(.5+.5*cos(spin*3.),12.);
        float glow=exp(-ar*13.)*(.2+.65*spark);
        float dial=step(abs(a),remaining*3.142);
        vec3 col=tint*(glow+rim*(.37+1.1*dial)+.56*rope)+vec3(1.,.63,.19)*ticks*dial+glint*2.;
        gl_FragColor=vec4(col,power);
      }`,
    })
    mat.forceSinglePass = true
    const mesh = new T.Mesh(plane, mat)
    mesh.rotation.y = PI / 2
    mesh.position.set(...pt(x, h + 2.32, z))
    local.add(mesh)
    gates.push(mesh)
  }
  gates[0].userData.release = () => {
    plane.dispose()
    for (const m of gates) m.material.dispose()
  }
  moving.push((t, g) => {
    const j = g.journey
    for (const [i, m] of gates.entries()) {
      m.visible = !j.refrain && Math.abs(g.p.z - siren.z) < 56 && Math.abs(g.p.x - X) < 68
      if (!m.visible) continue
      const u = m.material.uniforms
      const k = j.chord < 0 ? 2 - i : i
      const hit = k < Math.abs(j.chord)
      const next = j.chord ? k === Math.abs(j.chord) : i !== 1
      u.phase.value = t * (next ? 1.55 : 0.5) + i
      u.tint.value.set(hit ? 0xffbe55 : next ? 0x4efffc : 0xff69c3)
      u.power.value = hit ? 0.26 : next ? 0.87 : 0.5
      u.remaining.value = j.chord ? Math.max(0, (j.until - g.time) / siren.limit) : 1
    }
  })
}
export function pearlReef(group, batch, moving, vault, torch, cascade, bannerGeo, fabric) {
  const rng = seed(3678),
    f = batch(X, Z)
  const orb = nacre()
  const local = new T.Group()
  chimes(local, f, moving)
  sirenGallery(local,f,moving)
  skylight(local, f, moving)
  local.add(orb)
  group.add(local)
  const curtains = new T.PlaneGeometry(3.4, 4.2)
  const lamps = []
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24
    const p = (r, y) => pt(r * sin(a), y, r * cos(a))
    f.rod(brass, p(10.3, 0), p(10.3, 4), 0.27, 0.14)
    if (i % 4) {
      const q = (da, y) => pt(10.23 * sin(a + da), y, 10.23 * cos(a + da))
      f.arc(
        gold,
        [q(-0.11, 0.22), q(-0.106, 2.1), q(0, 3.01), q(0.106, 2.1), q(0.11, 0.22)],
        [0.081, 0.11, 0.06],
        12,
        5,
      )
      f.rod('#ffc55e', q(0, 0.71), q(0, 2.26), 0.086, 0.041)
    }
    if (i % 4 === 0) {
      const water = new T.Mesh(curtains, cascade)
      water.position.set(...p(10.74, 2))
      water.rotation.y = a
      local.add(water)
    }
    if (i % 3 === 2 && cos(a) < 0.33) fans(f, rng, ...p(8, 3.98), a)
  }
  f.rod(jade, pt(0, -0.7, 0), pt(0, 4, 0), 10.18, 10, 32)
  for (const y of [0.37, 3.41, 3.94]) f.hoop(gold, pt(0, y, 0), 10, 0.16, PI / 2)
  shell(f)
  // The cantilever is thin enough to run beneath even at the ramp ends.
  f.box(jade, pt(0, 9.755, -30), 68, 0.41, 6)
  for (let i = -34; i < 34; i++)
    f.box(i % 2 ? 0x48707a : 0x355b6b, pt(i + 0.5, 9.976, -30), 0.96, 0.048, 5.88)
  for (const s of sides) {
    for (const z of [-33, -27]) {
      f.rod(gold, pt(0, 9.82, z), pt(34 * s, 9.82, z), 0.14)
      f.rod(cyan, pt(0, 9.67, z), pt(34 * s, 9.67, z), 0.059)
      f.rod(
        gold,
        pt(0, 10, z - Math.sign(z + 30) * 0.45),
        pt(34 * s, 10, z - Math.sign(z + 30) * 0.45),
        0.066,
      )
    }
    for (const a of [5, 13, 22]) {
      lantern(f, a * s, 10, -32.84)
      for (const v of sides) {
        f.rod(brass, pt(a * s, 10, -32.8), pt(a * s + v * 1.86, 20, -32.8), 0.085)
        f.rod(gold, pt(a * s + v * 1.86, 20, -32.8), pt(18 * s, 30, -36.5), 0.113)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = s * (i * 6 + 3)
      f.arc(brass, [pt(x - 3, 9.6, -30), pt(x, 8.48, -30), pt(x + 3, 9.6, -30)], [0.18, 0.09, 0.18], 10)
      f.oval(pink, pt(x, 8.35, -30), 0.19, 0.47, 0.19)
    }
  }
  for (const side of sides) {
    // Keep the side arcade against solid wall, clear of the north connection.
    for (let i = 0; i < 5; i++) {
      const z = -6 + i * 9
      const q = (v, y, r = 44.15) => pt(r * side, y, z + v)
      f.rod(jade, q(-4.5, 0), q(-4.5, 23), 0.79, 0.52, 10)
      for (const y of [8, 17]) {
        f.rod(gold, q(-4.5, y), q(-4.5, y + 0.51), 0.91, 0.73)
        const path = [q(-4.5, y), q(-3.9, y + 3.1), q(0, y + 5.1), q(3.9, y + 3.1), q(4.5, y)]
        f.arc(brass, path, [0.32, 0.42, 0.32], 18, 7)
        f.rod(jade, q(-4.5, y + 5.55), q(4.5, y + 5.55), 0.66)
        f.rod(gold, q(-4.5, y + 5.9, 43.58), q(4.5, y + 5.9, 43.58), 0.12)
        f.oval('#ffb133', q(-4.5, y + 6.6), 0.21, 0.49, 0.21)
      }
      if (i % 2 === 0) {
        const falls = new T.Mesh(curtains, cascade)
        falls.position.set(...q(0, 11.44, 43.32))
        falls.scale.set(1.48, 5.48, 1)
        falls.rotation.y = (-side * PI) / 2
        local.add(falls)
        glow(local, 0x24eeff, ...q(0, 0.84, 42.96), 11, 0.58)
      }
    }
    for (const z of [-36.5, -10, 10, 30]) {
      const x = 18 * side
      const flag = new T.Mesh(bannerGeo, fabric)
      flag.position.set(...pt(x, z < -30 ? 18 : 15, z + 2.55))
      flag.scale.set(1.38, z < -30 ? 2.625 / 4.5 : 1.25, 1)
      local.add(flag)
      f.rod(gold, pt(x - 2.69, 20.625, z + 2.55), pt(x + 2.69, 20.625, z + 2.55), 0.134)
      for (const s of sides)
        f.rod(brass, pt(x + s * 1.2, 21.6, z + 0.85), pt(x + s * 1.94, 20.625, z + 2.55), 0.13)
      f.rod(jade, pt(x, 0, z), pt(x, 31, z), 1.85, 1.45, 12)
      for (const y of [0.4, 2, 13, 22, 25, 30]) f.rod(brass, pt(x, y, z), pt(x, y + 0.69, z), 2.08, 1.91, 12)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        f.rod(
          i % 2 ? gold : jade,
          pt(x + 1.81 * sin(a), 0, z + 1.81 * cos(a)),
          pt(x + 1.49 * sin(a), 31, z + 1.49 * cos(a)),
          0.154,
          0.1,
        )
      }
      fans(f, rng, ...pt(x, 1, z + 1.72), 0.36 * side)
      if (z < 30) {
        const r = z < -30 ? 13.25 : 10
        vault(X + x, Z + z + r, 23, r, true)
      }
      torch(X + x, Z + z + 2, 0)
      for (const y of [5, 17, 26]) {
        f.hoop(gold, pt(x, y, z), 1.81, 0.092, PI / 2)
        for (const q of sides) {
          const p = (u, v) => pt(x + q * u, y + v, z + 1.6)
          f.arc(brass, [p(0, -2), p(0.83, -0.5), p(1, 1.4)], [0.18, 0.15, 0.02], 9, 5)
        }
      }
      if (z === 30 || z === -10) fans(f, rng, ...pt(x - side * 1.52, 2, z + 0.8), -0.4 * side)
    }
    const u = side * 30
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const x = u + s * (12 - i * 1.05),
          z = 29.4 - i * 5.25
        lantern(f, x, i * 2.5, z)
        if (i === 4) continue
        const rail = (t, y) => pt(x - s * 1.05 * t, (i + t) * 2.5 + y, z - t * 5.25)
        f.rod(gold, rail(0, 0.84), rail(1, 0.84), 0.094)
        for (let j = 1; j < 8; j++) f.rod(brass, rail(j / 8, -0.08), rail(j / 8, 0.84), 0.086, 0.053, 6)
      }
    const lamp = new T.Group()
    lamp.position.set(...pt(u, h, 0))
    const ring = new T.Mesh(new T.TorusGeometry(4.42, 0.13, 7, 60), new T.MeshBasicMaterial({ color: pink }))
    ring.rotation.x = PI / 2
    ring.position.y = 0.12
    lamp.add(ring)
    f.hoop(gold, pt(u, h + 0.11, 0), 4.82, 0.13, PI / 2)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      f.rod(
        gold,
        pt(u + 3.7 * cos(a), h + 0.12, 3.7 * sin(a)),
        pt(u + 4.51 * cos(a), h + 0.12, 4.51 * sin(a)),
        0.041,
        0.124,
      )
    }
    const gem = new T.Mesh(new T.OctahedronGeometry(1.33), ring.material)
    gem.scale.set(0.6, 1.48, 0.6)
    glow(gem, 0xff48b4, 0, 0, 0, 8, 0.95)
    lamp.add(gem)
    lamps.push({ ring, gem, side })
    local.add(lamp)
  }
  for (const z of [-36.5, -10, 10, 30]) vault(X, Z + z, 24, 18)
  for (const r of [14.9, 15.6, 17.4, 18]) f.hoop(gold, pt(0, 31, 0), r, 0.21, PI / 2, 0, 0, 72)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    const p = (r, y) => pt(r * sin(a), y, r * cos(a))
    f.rod(brass, p(15, 31), p(18, 31), 0.19)
    f.rod(gold, p(16, 31), p(16, 28), 0.091)
    f.oval('#ffcb6b', p(16, 27.87), 0.25, 0.58, 0.25)
    if (i % 3 === 0) f.rod(brass, p(16, 31), p(19, 46), 0.12)
  }
  for (const r of [5, 5.6, 9, 10]) f.hoop(brass, pt(0, 0.085, 27), r, 0.068, PI / 2)
  local.userData.release = () => {
    orb.geometry.dispose()
    orb.material.dispose()
    curtains.dispose()
    for (const { ring, gem } of lamps) {
      ring.geometry.dispose()
      ring.material.dispose()
      gem.geometry.dispose()
    }
  }
  moving.push((t, g) => {
    local.visible = Math.hypot(X - g.p.x, Z - g.p.z) < 166
    if (!local.visible) return
    orb.position.y = 13 + 0.35 * sin(t * 1.45)
    orb.material.uniforms.clock.value = t
    orb.material.uniforms.lit.value = g.journey.pearl === 3 ? 1 : 0
    for (const { ring, gem, side } of lamps) {
      gem.visible = !(g.journey.pearl & (side < 0 ? 1 : 2))
      ring.material.color.set(gem.visible ? pink : cyan)
      gem.position.y = 2.69 + 0.38 * sin(t * 3)
      gem.rotation.y = t * 1.77
    }
  })
}
