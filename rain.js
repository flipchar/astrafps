import * as T from 'three'
import { rain } from './atlas.js'
import { rainWake } from './rainWake.js'
import { sideReliefs, vaultStone, stormGlass } from './rainvault.js'
import { stone } from './finish.js'
import { seed } from './art.js'
const { sin, cos, PI, sqrt } = Math
const gold = 0xc38d45,
  ink = 0x242036,
  slate = 0x423958,
  azure = '#47ddff',
  violet = '#a265ff'
export function rainCourt(group, batch, moving, bannerGeo, fabric) {
  const { x, z, pitch } = rain
  const f = batch(x, z)
  const pos = (u, h, v) => [x + u, h, z + v]
  const sides = [-1, 1]
  vaultStone(f, pos)
  sideReliefs(f, pos)
  const blue = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: fabric.uniforms,
    vertexShader: fabric.vertexShader,
    fragmentShader: `uniform sampler2D cloth;varying vec2 tc;varying float fold;
   void main(){
    float u=abs(tc.x-.5);
    float v=tc.y-.17*u;
    if(v<.015)discard;
    float mark=texture2D(cloth,tc).g;
    vec3 silk=vec3(.017,.036,.34)*(.86+.38*fold);
    float trim=max(step(.45,u),1.-step(.046,v));
    gl_FragColor=vec4(mix(silk,vec3(1.,.51,.12),max(trim,smoothstep(.04,.44,mark))),1.);
   }`,
  })
  const flags = []
  // Bundled shafts carry the transverse ribs. The two outer flights are
  // the actual collision terraces, with gold bands at their feet.
  for (const u of [-20, 0, 20])
    for (const s of sides) {
      const b = s * 13.9
      const pt = (h, r = 0, a = 0) => pos(u + cos(a) * r, h, b + sin(a) * r)
      f.rod(ink, pt(0), pt(19), 1.27, 1.05, 12)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        f.rod(slate, pt(0, 1.19, a), pt(18, 1, a), 0.24, 0.15, 7)
        f.rod(violet, pt(6, 1.45, a), pt(9.8, 1.35, a), 0.099, 0.02, 6)
        f.rod(gold, pt(16, 1.09, a), pt(19, 1.95, a), 0.18, 0.091, 6)
      }
      for (const h of [5.8, 10.2, 15.7, 17.1, 18]) {
        f.rod(gold, pt(h), pt(h + 0.26), h > 17 ? 1.77 : 1.55, h > 17 ? 1.89 : 1.43, 12)
        f.hoop(gold, pt(h - 0.18), 1.41, 0.063, PI / 2, 0, 0, 20)
      }
      for (const d of sides) {
        if (Math.abs(u + d * 10) > 20) continue
        const rib = [
          pt(16),
          pos(u + d * 1.6, 22, b * 0.91),
          pos(u + d * 5.7, 26, b * 0.54),
          pos(u + d * 10, 28, 0),
        ]
        f.arc(slate, rib, [1.34, 0.9, 0.72, 0.54], 16, 8)
        f.arc(
          gold,
          rib.map(([a, h, c]) => [a, h - 0.82, c]),
          [0.22, 0.16, 0.11, 0.08],
          16,
          6,
        )
        const side = [pt(16), pos(u + d * 1.7, 21, b), pos(u + d * 6, 24, b), pos(u + d * 10, 25, b)]
        f.arc(ink, side, [1.13, 0.97, 0.84, 0.59], 15, 9)
        f.arc(
          gold,
          side.map(([a, h, c]) => [a, h - 0.78, c]),
          [0.21, 0.17, 0.13, 0.09],
          15,
          6,
        )
      }
      if (u) {
        const banner = new T.Mesh(bannerGeo, blue)
        banner.position.set(...pos(u, 14, s * 10.8))
        banner.rotation.y = PI / 2
        banner.scale.set(1.02, 1.12, 1)
        flags.push(banner)
        group.add(banner)
        f.rod(gold, pos(u, 19.04, s * 14), pos(u, 19.04, s * 8.6), 0.105)
        const transverse = [pt(16), pos(u, 21, s * 12), pos(u, 25, s * 7.7), pos(u, 27.7, 0)]
        f.arc(ink, transverse, [1.48, 0.93, 0.87, 0.61], 18, 8)
        f.arc(
          gold,
          transverse.map(([a, h, c]) => [a, h - 0.77, c]),
          [0.19, 0.15, 0.13, 0.095],
          18,
          6,
        )
      }
    }
  for (const u of [-10, 10]) {
    for (const r of [2.4, 6, 6.38, 7]) f.hoop(r === 6.38 ? violet : gold, pos(u, 27, 0), r, 0.12, PI / 2)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      f.rod(gold, pos(u + 2.4 * cos(a), 27, 2.4 * sin(a)), pos(u + 7 * cos(a), 27, 7 * sin(a)), 0.068, 0.14)
    }
  }
  const height = (v) => 8 + 10.5 * sqrt(Math.max(0, 1 - (v / 13.9) ** 2))
  const arch = Array.from({ length: 29 }, (_, i) => {
    const a = (PI * i) / 28
    return pos(0, 8 + 10.5 * sin(a), 13.9 * cos(a))
  })
  const width = arch.map((_, i) => 0.27 + 1.25 * sin((i * PI) / 28) ** 0.5 * (1.12 - i / 34))
  f.arc(gold, arch, width, 56, 12)
  for (const s of sides) {
    const line = (r, dy) => arch.map(([a, h, c], i) => [a + s * r * width[i], h + dy * width[i], c])
    f.arc(
      ink,
      line(0.94, 0),
      width.map((w) => w * 0.29),
      56,
      8,
    )
    f.arc('#ffca62', line(1, -0.28), [0.048, 0.048], 48, 5)
    for (let i = 1; i < 22; i += 2) {
      const c = line(1.19, 0)[i],
        r = width[i] * 0.32
      f.hoop(gold, c, r, 0.061, 0, PI / 2, 0, 16)
      f.oval('#ffc45b', c, 0.088, 0.088, 0.088)
    }
    for (const r of [1.73, 2.06, 2.24]) f.hoop(gold, pos(s * 1.53, 16, 8.5), r, 0.061, 0, PI / 2)
    f.oval(gold, pos(s * 1.53, 16, 8.5), 0.64, 0.64, 0.64)
    for (let i = 0; i < 12; i++) {
      const a = (PI * i) / 6
      f.rod(gold, pos(s * 1.53, 16, 8.5), pos(s * 1.53, 16 + 2 * cos(a), 8.5 + 2 * sin(a)), 0.088, 0.017)
    }
  }
  const sprayWake = rainWake(group)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      clock: stone.uniforms.clock,
      grain: stone.uniforms.grain,
      power: { value: 1 },
      charge: { value: 1 },
      wakes: sprayWake.wakes,
    },
    vertexShader: `varying vec2 q;
    uniform vec4 wakes[3];
    varying float foam;
    void main(){
      q=uv;vec3 p=position;
      float r=1.07+1.5*exp(-q.y*48.);
      p.xz*=r;
      vec4 world=instanceMatrix*vec4(p,1.);
      foam=0.;
      for(int i=0;i<3;i++){
        vec4 w=wakes[i];
        float t=w.x;
        if(t>=.9 || abs(instanceMatrix[3].z-${rain.z.toFixed(1)}-w.z)>1.)continue;
        float offset=world.y-w.y+t*(6.+14.*t);
        float split=(1.-smoothstep(.6,2.2,abs(offset)))*(1.-smoothstep(.35,.9,t));
        world.x+=split*(.23+6.*t)*w.w;
        world.z+=p.z*split*(1.+3.*sin(4.*t));
        foam=max(foam,split);
      }
      gl_Position=projectionMatrix*modelViewMatrix*world;
    }`,
    fragmentShader: `uniform float clock,power;uniform sampler2D grain; varying vec2 q;varying float foam;
   void main(){
    vec2 uv=vec2(q.x*1.6,q.y*.53+clock*.72);
    uv.x+=.035*sin(q.y*13.+clock*5.+q.x*6.28);
    float a=texture2D(grain,uv).g;
    float b=texture2D(grain,uv*vec2(2.6,.6)+clock*.035).r;
    float spray=exp(-q.y*22.);
    float streak=smoothstep(.38,.73,.61*a+.39*b);
    float flicker=texture2D(grain,vec2(q.x*4.,q.y*5.1+clock*4.)).r;
    vec3 col=mix(vec3(.06,.32,1.),vec3(.53,.85,1.),streak);
    col=mix(col,vec3(.02,.56,.96),spray);
    vec3 surface=col*(.19+power*.97)+foam*vec3(.035,.34,.54);
    float alpha=.14+streak*(.36+.56*flicker)+spray*.20;
    gl_FragColor=vec4(surface,alpha*(1.-foam*(.78-.41*flicker)));
   }`,
  })
  const geometry = new T.CylinderGeometry(0.42, 0.54, 1, 16, 36, true)
  const drops = new T.InstancedMesh(geometry, material, 7)
  for (let i = -3; i <= 3; i++) {
    const v = i * pitch,
      h = height(v)
    f.rod(gold, pos(0, h - 1, v), pos(0, h, v), 0.65, 0.43, 10)
    f.hoop(azure, pos(0, h - 1, v), 0.49, 0.095, PI / 2)
    for (const r of [1.56, 1.69]) f.hoop(gold, pos(0, 0.1, v), r, 0.062, PI / 2, 0, 0, 32)
    drops.setMatrixAt(i + 3, new T.Matrix4().makeScale(1, h, 1).setPosition(...pos(0, h / 2, v)))
  }
  group.add(drops)
  const glass = stormGlass(group, material.uniforms)
  const rng = seed(402),
    spray = new T.BufferGeometry(),
    seeds = []
  for (let i = 0; i < 7 * 120; i++) seeds.push(rng() * PI * 2, rng(), ((i % 7) - 3) * pitch)
  spray.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const foam = new T.ShaderMaterial({
    uniforms: material.uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `uniform float clock; varying float opacity;
     void main(){
      float a=position.x;
      float t=fract(position.y+clock*(.82+.53*cos(a*7.)));
      float r=.42+1.28*t;
      vec3 p=vec3(r*cos(a),.12+t*(1.-t)*(2.+4.*position.y),position.z+r*sin(a));
      vec4 q=modelViewMatrix*vec4(p,1.);
      opacity=(1.-t*t);
      gl_PointSize=clamp(72./max(.1,-q.z),1.,7.);
      gl_Position=projectionMatrix*q;
     }`,
    fragmentShader: `varying float opacity;uniform float power;
      void main(){
       float r=length(gl_PointCoord-.5);
       gl_FragColor=vec4(.49,.84,1.,opacity*(1.-smoothstep(.15,.5,r))*power);
      }`,
  })
  const sprayMesh = new T.Points(spray, foam)
  sprayMesh.position.set(x, 0, z)
  group.add(sprayMesh)
  for (const s of sides) {
    for (let j = 0; j <= 32; j++) {
      const u = j - 16
      const h = Math.min(6.1, ((28.8 - Math.abs(u)) * 6.1) / 16.2)
      if (j % 4 === 0) {
        f.rod(gold, pos(u, h, s * 16.8), pos(u, h + 0.24, s * 16.8), 0.14, 0.12)
        f.oval('#ffcd84', pos(u, h + 0.28, s * 16.8), 0.094, 0.12, 0.094)
      }
    }
    for (const u of [-12.6, 12.6]) {
      const d = Math.sign(u)
      for (const edge of [16.7, 21.3]) {
        f.rod(gold, pos(u, 6.17, s * edge), pos(d * 28.8, 0.075, s * edge), 0.109)
        if (edge === 16.7)
          for (let j = 0; j < 12; j++) {
            const x = u + d * j * 1.35
            f.rod(
              slate,
              pos(x, 6.15 - j * 0.508, s * 16.7),
              pos(x, 6.15 - j * 0.508, s * 21.3),
              0.065,
              0.065,
              5,
            )
          }
      }
    }
  }
  for (const u of [-22, -13, 13, 22]) {
    for (const r of [0.44, 1.31, 1.63]) f.hoop(gold, pos(u, 0.058, 0), r, 0.039, PI / 2)
    for (const s of sides) f.rod(gold, pos(u, 0.067, s * 1.6), pos(u, 0.067, s * 9.5), 0.048)
  }
  for (const s of sides)
    for (const r of [8.6, 8.79, 9.3]) f.rod(gold, pos(-28, 0.061, s * r), pos(28, 0.061, s * r), 0.043)
  moving.push((time, g) => {
    sprayMesh.visible = drops.visible = Math.hypot(g.p.x - x, g.p.z - z) < 145
    sprayWake.update(g, drops.visible)
    for (const flag of flags) flag.visible = drops.visible
    const left = (g.journey.rainUntil || 0) - g.time
    glass.mesh.visible = drops.visible
    material.uniforms.charge.value = 1 - Math.max(0, left) / rain.cooldown
    material.uniforms.power.value = left <= 0 ? 1 : 0.12 + Math.max(0, 0.37 + left - rain.cooldown) * 7
    stone.uniforms.harpLight.value = material.uniforms.power.value
  })
  return () => {
    glass.dispose()
    sprayWake.dispose()
    blue.dispose()
    foam.dispose()
    spray.dispose()
    drops.dispose()
    geometry.dispose()
    material.dispose()
  }
}
