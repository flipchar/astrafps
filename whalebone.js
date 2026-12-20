import * as T from 'three'
import { sin, cos, PI } from './art.js'

const bone = 0xefd6a8,
  brass = 0xcb8640,
  jade = 0x174151,
  dark = 0x091b25
const sides = [-1, 1]
// A scallop reliquary over the shield. The outer ribs cast a broken
// silhouette while the inset ring follows the actual pickup timer.
function armorRose(group, f, moving) {
  const pt = (u, v, d = 0) => [-312 - u, 14 + v, -225.27 - d]
  f.box(jade, pt(0, 0.22), 16.7, 20.5, 0.42)
  for (const s of sides) {
    f.rod(brass, pt(s * 8, -10, 0.22), pt(s * 8, 10, 0.22), 0.18)
    for (const a of sides) {
      const q = (x, y) => pt(s * x, a * y, 0.33)
      f.arc(brass, [q(1, 9.94), q(4.44, 9.03), q(7.5, 6.11), q(8, 3.8)], [0.05, 0.26, 0.23, 0.06], 16, 6)
      f.arc(
        bone,
        [q(2, 7.17), q(3.76, 8.13), q(6.7, 8.93), q(5.62, 6.74), q(5.96, 5.1)],
        [0.045, 0.25, 0.13, 0.23, 0.06],
        16,
        6,
      )
      f.oval('#ffbb5a', q(7.31, 9.07), 0.19, 0.47, 0.21)
    }
  }
  f.rod(dark, pt(0, 0, 0.2), pt(0, 0, 0.53), 7.42, 7.31, 64)
  for (const r of [3.8, 4.27, 6.94, 7.35]) f.hoop(brass, pt(0, 0, 0.61), r, 0.151, 0, 0, 0, 72)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    const q = (r, angle, d) => pt(r * sin(a + angle), r * cos(a + angle), d)
    f.arc(
      i % 2 ? bone : brass,
      [q(3.96, 0, 0.57), q(5.31, -0.094, 1.3), q(6.97, 0, 0.68), q(5.31, 0.094, 0.92), q(3.96, 0, 0.57)],
      [0.08, 0.25, 0.19, 0.3, 0.06],
      16,
      7,
    )
    f.oval(i % 2 ? '#37dee4' : '#ffb553', q(5.78, 0, 0.95), 0.11, 0.11, 0.14)
  }
  const sign = new T.Mesh(
    new T.PlaneGeometry(7.6, 7.6),
    new T.ShaderMaterial({
      uniforms: { charge: { value: 0 } },
      vertexShader: `varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float charge;
   void main(){
     float r=length(v);
     if(r>1.) discard;
     float a=atan(v.x,v.y);
     float bright=step(abs(a),charge*3.1416);
     float track=(1.-smoothstep(.032,.039,abs(r-.84)))*step(.12,fract(a*5.093+.06));
     vec2 p=vec2(abs(v.x),v.y);
     float rim=max(max(p.x-.5,pow(p.x,1.8)*1.99-.63-p.y),p.y-.62+.3*p.x);
     float line=exp(-abs(rim)*48.);
     float crest=(1.-smoothstep(-.02,.0,rim))*(.45+.36*step(0.,v.x)+.24*p.y);
     vec3 cold=vec3(.04,.94,.87);
     gl_FragColor=vec4(vec3(.006,.021,.036)+cold*((line+crest)*(.08+.92*step(.999,charge))+track*(.13+bright)),1.);
   }`,
    }),
  )
  sign.position.set(...pt(0, 0, 0.72))
  sign.rotation.y = PI
  group.add(sign)
  let armor
  moving.push((t, g) => {
    sign.visible = Math.hypot(g.p.x + 312, g.p.z + 225) < 142
    if (!sign.visible) return
    if (!armor || !g.loot.includes(armor))
      armor = g.loot.find((a) => !a.drop && a.type === 'armor' && a.pos.x === -318 && a.pos.z === -234)
    sign.material.uniforms.charge.value = armor ? 1 - Math.max(0, armor.wait) / 22 : 0
  })
  sign.userData.release = () => {
    sign.geometry.dispose()
    sign.material.dispose()
  }
}
// The back of the pearl gallery gives way to a rib vault. Leave the
// full width of the gate clear beneath the spring of each arch.
export function whalebone(group, batch, moving) {
  const f = batch(-318, -250)
  const at = (x, y, z) => [x - 318, y, z]
  f.finish(0.46)
  armorRose(group, f, moving)
  for (let i = 0; i < 9; i++) {
    const z = -243 - i * 2.88
    const y = 20.7 + 1.6 * cos(i * 0.68)
    f.rod(bone, at(0, y, z + 1.29), at(0, y, z - 1.29), 0.85, 0.78, 9)
    for (const s of sides) {
      f.rod(brass, at(0, y, z + 1.21 * s), at(0, y, z + 1.41 * s), 0.94, 1.08, 9)
      const q = (x, v, d = 0) => at(s * x, v, z + d)
      const rib = (dy, d) => [
        q(0.28, y + dy, d),
        q(3, y - 0.47 + dy, d + 0.37),
        q(6.52, y - 2.2 + dy, d + 0.7),
        q(8.87, 13 + dy, d + 0.24),
        q(9.37, 7.2 + dy, d - 1),
      ]
      f.arc(bone, rib(0, 0), [0.71, 0.56, 0.47, 0.29, 0.12], 22, 9, 0.03)
      f.arc(brass, rib(0.22, 0.31), [0.18, 0.15, 0.13, 0.09, 0.04], 18, 6)
      f.oval(brass, q(8.95, 13, 0.24), 0.51, 0.59, 0.56)
      f.rod(jade, q(9.41, -0.5), q(9.41, 13), 0.54, 0.47, 8)
      for (const h of [6.8, 11.93]) f.rod(brass, q(9.41, h), q(9.41, h + 0.3), 0.67, 0.61, 8)
      f.arc(brass, [q(1.3, y - 0.3), q(1.23, y - 1.39), q(0, y - 2.42)], [0.18, 0.096, 0.17], 10, 5)
      if (i % 2 === 0) {
        f.rod(brass, q(6.52, y - 2.2, 0.7), q(6.52, 12.95, 0.7), 0.051)
        f.oval('#ffab41', q(6.52, 12.53, 0.7), 0.24, 0.62, 0.24)
        f.hoop(brass, q(6.52, 12.5, 0.7), 0.67, 0.06)
        f.rod(brass, q(6.52, 11.9, 0.7), q(6.52, 11.32, 0.7), 0.22, 0.012)
      }
    }
    f.oval('#53e9ec', at(0, y - 1.94, z), 0.36, 0.63, 0.36)
  }
  // Two curved jawbones flank the entrance above the stair. Each
  // enamel eye shares the color of the key on its side of the door.
  for (const s of sides) {
    const p = (u, v, d = 0) => at(u * s, v, -243 + d)
    f.box(jade, p(12.1, 10.48), 6.1, 19.36, 0.81)
    for (const x of [9.56, 14.61]) {
      f.rod(dark, p(x, 0, 0.52), p(x, 21, 0.52), 0.61, 0.46, 10)
      for (const h of [6, 9, 15, 19]) f.rod(brass, p(x, h, 0.52), p(x, h + 0.44, 0.52), 0.71, 0.61, 10)
    }
    f.arc(
      bone,
      [p(13.71, 7, 0.54), p(12, 9.43, 1.46), p(10, 14, 1.68), p(6.5, 17, 1.37), p(0, 19.8, 0.72)],
      [0.22, 0.85, 1.04, 0.74, 0.38],
      26,
      10,
      0.05,
    )
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        x = 1.5 + 7 * t,
        h = 19.17 - 2.75 * t - 1.16 * t * t
      f.arc(
        bone,
        [p(x, h, 1.29), p(x - 0.16, h - 1.24, 1.4), p(x - 0.68, h - 2.17 - 0.7 * t, 1.6)],
        [0.35, 0.27, 0.005],
        10,
        7,
      )
    }
    f.oval(dark, p(11.82, 13.4, 1.93), 1.81, 1.81, 0.61)
    for (const r of [1.71, 1.85, 2.1]) f.hoop(brass, p(11.82, 13.4, 2.04), r, 0.09)
    f.oval(s < 0 ? '#29edff' : '#ff6234', p(11.82, 13.4, 2.29), 1.24, 1.24, 0.7)
    f.oval(dark, p(11.82, 13.4, 2.72), 0.34, 1.18, 0.39)
    for (let i = 0; i < 16; i++) {
      const a = (PI * i) / 8
      f.rod(
        brass,
        p(11.82 + 1.81 * sin(a), 13.4 + 1.81 * cos(a), 2.1),
        p(11.82 + 2.35 * sin(a), 13.4 + 2.35 * cos(a), 2.1),
        0.115,
        0.04,
        5,
      )
    }
  }
  f.finish(0)
  // Inlaid current on both edges follows the grade. Open water flows
  // north only once both seals are down.
  const rail = new T.InstancedMesh(
    new T.PlaneGeometry(1.25, 24, 1, 80).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: { clock: { value: 0 }, open: { value: 0 } },
      vertexShader: `varying vec2 tile;
    void main(){
      vec4 p=instanceMatrix*vec4(position,1.);
      p.y=.134+5.94*clamp((p.z+255.)/12.5,0.,1.);
      tile=vec2(position.x,p.z);
      gl_Position=projectionMatrix*modelViewMatrix*p;
    }`,
      fragmentShader: `varying vec2 tile;uniform float clock,open;
    void main(){
      float x=abs(tile.x);
      float a=fract((tile.y-x*1.3+clock*5.*open)*.36);
      float light=smoothstep(.64,.95,a)*(1.-smoothstep(.3,.54,x));
      float tooth=smoothstep(.4,.96,cos(tile.y*11.-x*5.));
      float bevel=smoothstep(.46,.51,x)*(1.-smoothstep(.57,.62,x));
      float caustic=.5+.5*sin(6.*tile.y+3.*sin(4.*tile.y+clock)+21.*x);
      vec3 c=mix(vec3(.48,.16,.03),vec3(.02,.85,.82),open);
      vec3 border=vec3(.76,.38,.095)*(bevel*(.72+.28*tooth)+tooth*smoothstep(.31,.5,x)*.49);
      gl_FragColor=vec4(vec3(.023,.037,.042)+c*(.13+.13*caustic+light)+border,1.);
    }`,
    }),
    2,
  )
  for (let i = 0; i < 2; i++)
    rail.setMatrixAt(i, new T.Matrix4().makeTranslation(...at(sides[i] * 5.41, 0, -254)))
  rail.frustumCulled = false
  group.add(rail)
  moving.push((t, g) => {
    rail.visible = Math.abs(g.p.z + 254) < 120 && Math.abs(g.p.x + 318) < 110
    rail.material.uniforms.clock.value = t
    rail.material.uniforms.open.value = (g.journey.mask & 10) === 10 ? 1 : 0
  })
  rail.userData.release = () => {
    rail.dispose()
    rail.material.dispose()
    rail.geometry.dispose()
  }
}
