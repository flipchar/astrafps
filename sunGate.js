import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { glow } from './art.js'
const { cos, sin, PI } = Math
const brass = 0xb26831,
  gold = 0xffce77,
  ink = 0x20182b,
  sea = 0x18414c
const smooth = T.MathUtils.smoothstep

// The destination is drawn in the aperture. Sliding the layers at different
// speeds keeps the distant towers fixed as the near ones pass the rim.
const sky = `
 varying vec2 uv0;
 uniform float time;
 float hash(float x){return fract(sin(x*71.37)*532.97);}
 vec3 skyline(vec2 q,float id,vec3 sky,vec3 tint){
   float col=floor(q.x);
   float dx=fract(q.x)-.5;
   float h=hash(col+id)*.88+.06;
   float span=.105+.17*hash(col+33.+id);
   float cone=smoothstep(h,h+.08,q.y)*.035+max(0.,q.y-h-.08)*.47;
   float edge=span-abs(dx)-cone;
   if(edge<=0.)return sky;
   vec3 c=tint+vec3(.46,.19,.04)*(1.-smoothstep(.0,.032,edge));
   if(q.y<h && fract(q.y*13.)>.46 && cos(dx*72.)>.86)c+=vec3(.82,.36,.065);
   return c;
 }
 void main(){
   vec2 p=uv0;
   float a=atan(p.y,p.x),r=length(p);
   float d=length(p-vec2(0.,.04));
   vec2 look=clamp(cameraPosition.xy-vec2(0.,3.7),vec2(-14.),vec2(14.));
   float clouds=.5+.5*sin(p.y*18.+sin(6.*p.x+time*.17)+sin(p.y*25.+time*.23+p.x)*.58);
   vec3 c=mix(vec3(.86,.274,.062),vec3(.019,.085,.29),smoothstep(.01,.78,p.y));
   c+=vec3(.31,.094,.056)*pow(clouds,4.);
   c+=vec3(1.,.64,.27)*(.26+.21*pow(max(0.,cos(a*27.+time*.16)),5.))*exp(-d*2.);
   c+=vec3(1.,.92,.68)*(1.-smoothstep(.246,.26,d));
   float water=-.31-p.y;
   vec2 q=vec2(p.x,p.y+max(0.,water)*2.);
   if(water>0.) q.x+=sin(p.y*146.+sin(p.x*46.)+time*2.)*.012;
   for(int i=1;i<=3;i++){
     float layer=float(i);
     vec2 st=(q-look*.009*layer)*vec2(9.-1.85*layer,3.8-layer*.44)+vec2(.5,.75+.17*layer);
     if(abs(q.x)>.12+layer*.095)c=skyline(st,layer*4.,c,mix(vec3(.57,.21,.23),vec3(.023,.016,.09),layer/3.));
   }
   if(water>0.){
     float line=.53+.47*sin(p.y*162.+time*3.+4.*sin(18.*p.x+time));
     c*=vec3(.58,.58,.87);
     c+=vec3(.99,.68,.34)*line*exp(-abs(p.x)*6.);
   }
   float curl=sin(a*15.+time*3.+sin(a*8.-time)*2.+r*29.);
   c+=vec3(.99,.53,.075)*smoothstep(.75,1.,r+curl*.045);
   gl_FragColor=vec4(c,1.);
 }`
export function sunGate(group) {
  const root = new T.Group(),
    gate = new T.Group()
  root.position.set(0, 3.7, -360)
  root.add(gate)
  group.add(root)
  gate.visible = false
  const frame = forge(stone, true)
  frame.finish(0.8)
  for (const [r, w, c] of [
    [4.32, 0.37, ink],
    [4.54, 0.114, brass],
    [4.12, 0.132, gold],
    [3.93, 0.074, sea],
  ])
    frame.hoop(c, [0, 0, 0], r, w, 0, 0, 0, 96)
  const polar = (a, r, z) => [cos(a) * r, sin(a) * r, z]
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24
    const c = i % 4 ? brass : gold
    frame.rod(c, polar(a, 4.14, 0.32), polar(a, 4.53, 0.32), 0.072, 0.028, 5)
    for (const s of [-1, 1]) frame.rod(c, polar(a, 4.58, 0), polar(a + s * 0.062, 4.93, 0), 0.062, 0.025, 5)
  }
  for (const s of [-1, 1]) {
    const pt = (x, y, z) => [s * x, y, z]
    for (let j = 0; j < 7; j++) {
      const wing = (z, h) => [
        pt(3.2, 1.97 - j * 0.52, z),
        pt(5.33, 2.52 - j * 0.58 + h, z + 0.5),
        pt(8.67 - j * 0.26, 3.09 - j * 0.74 + h, z + 0.14),
        pt(11.28 - j * 0.54, 7.23 - j * 1.23, z - 0.27),
      ]
      frame.arc(j % 2 ? ink : sea, wing(-0.6, 0), [0.22, 0.49, 0.39, 0.01], 19, 8)
      frame.arc(brass, wing(-0.32, 0.24), [0.08, 0.17, 0.13, 0.01], 17, 6)
      frame.arc(gold, wing(-0.14, 0.24), [0.028, 0.051, 0.035, 0.01], 14, 5)
    }
  }
  root.add(frame.mesh())
  const rays = forge(stone)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16,
      len = i % 4 ? 4.85 : 5.54
    rays.rod('#ffc75a', polar(a, 3.85, 0.49), polar(a + 0.05, len, 0.48), 0.094, 0.005, 5)
    rays.oval('#fff7ab', polar(a, 3.98, 0.49), 0.083)
  }
  rays.hoop('#ffea8b', [0, 0, 0.4], 3.89, 0.093)
  const corona = rays.mesh()
  gate.add(corona)
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
 varying vec2 uv0;
 void main(){uv0=position.xy/3.96;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: sky,
    side: T.DoubleSide,
  })
  const disc = new T.Mesh(new T.CircleGeometry(3.96, 96), mat)
  disc.position.z = 0.19
  disc.userData.release = () => {
    disc.geometry.dispose()
    mat.dispose()
  }
  gate.add(disc)
  glow(gate, 0xff9d3c, 0, 0, 0.34, 19, 0.49)
  const walk = forge(stone)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const z = 4 + j * 1.32
      walk.rod('#ffbb48', [s * 3.1, -3.64, z + 0.96], [s * 2.35, -3.64, z], 0.085, 0.019, 6)
      walk.rod(gold, [s * 3.4, -3.646, z + 0.95], [s * 3.4, -3.646, z - 0.3], 0.036)
    }
  }
  const lane = walk.mesh()
  root.add(lane)
  const river = solarStream(root)
  const birds = pilgrims(root)
  const update = (g) => {
    root.visible = g.p.distanceToSquared(root.position) < 164 ** 2
    const age = g.time - (g.journey.dawnAt ?? -5)
    const open = g.clear ? smooth(age, 0, 1.17) : 0
    lane.visible = g.clear
    gate.visible = g.clear
    river(g, age)
    birds(g, age)
    gate.scale.setScalar(Math.max(0.001, open))
    corona.rotation.z = g.time * 0.19 + (open * PI) / 4
    mat.uniforms.time.value = g.time
  }
  return { gate, update }
}

// Two mirrored flocks follow the clear walking lanes on Corona. The
// last bend slips between the paired decks and dives to the sun.
function pilgrims(root) {
  const geo = new T.BufferGeometry(),
    verts = [],
    side = [],
    phase = [],
    row = []
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      for (let j = -2; j <= 2; j++) {
        const push = (x, y, z) => {
          verts.push(x, y, z)
          side.push(s)
          phase.push(i * 0.2 - Math.abs(j) * 0.013)
          row.push(j)
        }
        for (const wing of [-1, 1]) {
          push(0, 0.01, 0.31)
          push(0.091 * wing, 0, -0.025)
          push(0, 0, -0.29)
          push(0.03 * wing, 0, 0.115)
          push(0.37 * wing, 0.13, 0.09)
          push(0.18 * wing, 0, -0.17)
          push(0.03 * wing, 0, 0.115)
          push(0.18 * wing, 0, -0.17)
          push(0, 0, -0.12)
          for (let k = 0; k < 5; k++) {
            push((0.37 - 0.041 * k) * wing, 0.13 - 0.023 * k, 0.09 - 0.049 * k)
            push((0.62 - 0.056 * k) * wing, 0.19 - 0.022 * k, -0.2 - 0.037 * k)
            push((0.28 - 0.034 * k) * wing, 0.07 - 0.01 * k, -0.133 - 0.026 * k)
          }
          push(0, 0, -0.11)
          push(0.14 * wing, 0.017, -0.39)
          push(0, 0, -0.29)
        }
      }
  for (const [key, data, n] of [
    ['position', verts, 3],
    ['side', side, 1],
    ['phase', phase, 1],
    ['row', row, 1],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(data, n))
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, release: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
   attribute float side,phase,row;
   uniform float clock,release;
   varying float wing;
   vec3 path(float u){
     float x=min(44.,max(0.,74.-u));
     float z=49.-min(35.,u)-max(0.,u-74.);
     float t=smoothstep(29.,41.,u);
     x=mix(44.,74.-u,t);
     z=mix(49.-u,14.,t);
     float dive=smoothstep(69.,88.,u);
     return vec3(side*mix(x,0.,dive),12.28+.5*sin(u*.32)-12.*dive,z);
   }
   void main(){
     float u=fract(clock*.135+phase)*88.;
     vec3 ahead=normalize(path(u+.1)-path(u-.1));
     vec3 across=normalize(cross(vec3(0.,1.,0.),ahead));
     vec3 up=cross(ahead,across);
     float f=sin(clock*12.+row*1.73+phase*38.);
     wing=abs(position.x);
     float size=smoothstep(0.,4.,u)*(1.-smoothstep(84.,88.,u))*release;
     vec3 p=path(u)+across*row*1.08+up*(abs(row)*.19+.13*f);
     size*=.76*smoothstep(1.9,6.7,distance(cameraPosition,(modelMatrix*vec4(p,1.)).xyz));
     p+=size*(position.z*ahead+across*position.x+up*(position.y+f*wing*.78));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   varying float wing;
   void main(){gl_FragColor=vec4(mix(vec3(1.,.98,.49),vec3(1.,.26,.018),smoothstep(.15,.55,wing)),1.);}
   `,
  })
  const flock = new T.Mesh(geo, mat)
  flock.frustumCulled = false
  flock.userData.release = () => mat.dispose()
  root.add(flock)
  return (g, age) => {
    flock.visible = g.clear && g.p.z < -263
    mat.uniforms.clock.value = g.time
    mat.uniforms.release.value = smooth(age, 0.2, 1.3)
  }
}

// Trace the sun to the rose window, high enough to be seen over the
// gallery. The signal travels in world space without steering the camera.
function solarStream(root) {
  const current = new T.Group()
  root.add(current)
  const uniforms = { time: { value: 0 }, head: { value: 0 } }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
     varying vec2 tc;
     void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
    fragmentShader: `
     uniform float time,head;
     varying vec2 tc;
     void main(){
       float x=tc.x;
       float wave=pow(.5+.5*cos((x*4.-time*.93)*6.283),6.);
       float streak=pow(.5+.5*cos(tc.y*25.+x*43.-time*9.),4.);
       float strength=(1.-smoothstep(head-.07,head,x))*(.17+.54*wave+.34*streak);
       gl_FragColor=vec4(vec3(1.,.47+.4*wave,.075+.38*streak),strength);
     }`,
  })
  current.userData.release = () => material.dispose()
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const path = new T.CatmullRomCurve3(
        [
          [s * 7, 26, 31],
          [s * (14 + i * 1.6), 27 + i * 3, 21],
          [s * (12 + i), 28 + i * 2, 9],
          [s * 5, 21 + i, -1],
          [0, 16.3, -2],
          [s * 3, 13, -1],
          [s * (2.5 + i * 0.86), 9, -0.9],
          [s * 1.1, 3.8, 0],
        ].map((p) => new T.Vector3(...p)),
      )
      const ribbon = new T.Mesh(new T.TubeGeometry(path, 80, i === 0 ? 0.178 : 0.066, 5), material)
      ribbon.userData.release = () => ribbon.geometry.dispose()
      current.add(ribbon)
    }
  const core = forge(stone)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12,
      p = (r) => [r * cos(a), r * sin(a), 0]
    core.rod('#ffc445', p(1.59), p(i % 3 ? 2.36 : 3.52), 0.14, 0.005, 6)
  }
  core.oval('#ffedac', [0, 0, 0], 1.53)
  const sun = core.mesh()
  sun.position.set(0, 16.3, -1.6)
  glow(sun, 0xff9632, 0, 0, 1.5, 23, 0.94)
  current.add(sun)
  return (g, age) => {
    current.visible = g.clear
    if (!g.clear) return
    uniforms.time.value = g.time
    uniforms.head.value = 1.1 * smooth(age, 0, 1.16)
    sun.scale.setScalar(Math.max(0.001, smooth(age, 0.49, 0.79)))
    sun.rotation.z = g.time * 0.31
  }
}
