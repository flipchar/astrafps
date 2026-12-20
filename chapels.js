import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { PI, sin, cos, glow } from './art.js'
import { skywalk } from './atlas.js'
const brass = 0xb77939,
  gold = 0xefd296,
  verdigris = 0x296060,
  dark = 0x242232,
  slate = 0x50464c
const sides = [-1, 1]
const blue = '#33dfff',
  red = '#ff381c'

// Leaded glass. A rose of twelve petals above three lancets, with a second
// finer lattice inside each pane. The pointed opening is shared with the stonework.
function glazing(side) {
  const mat = new T.ShaderMaterial({
    uniforms: { west: { value: side < 0 ? 1 : 0 }, kindled: { value: 0 }, clock: { value: 0 } },
    vertexShader: `varying vec2 v;varying float dist;
 void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);dist=length(p.xyz);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 v;varying float dist;
 uniform float west,kindled,clock;
 float lead(float d){return 1.-smoothstep(.0,.018+fwidth(d),abs(d));}
 void main(){
  vec2 p=vec2((v.x-.5)*2.,v.y*2.7);
  float inset=1.-abs(p.x)-pow(max(0.,p.y-1.6)/1.1,2.);
  if(inset<0.)discard;
  vec2 q=p-vec2(0.,1.77);
  float r=length(q),a=atan(q.y,q.x);
  float rose=lead(r-.64)+lead(r-.55)+lead(r-.135)+lead(r-.075);
  float petal=length(vec2(mod(a+.2618,.5236)-.2618,(r-.35)*1.12));
  rose+=lead(petal-.214)+lead(petal-.15)*.64;
  float x=abs(fract(p.x*1.5+.5)-.5);
  float arch=x+.35*pow(max(p.y-.68,0.)*2.,2.);
  float frame=lead(arch-.446)+lead(arch-.38)+lead(abs(p.x)-.947);
  float grid=abs(fract((p.x+p.y)*5.)-.5)+abs(fract((p.x-p.y)*5.)-.5);
  float fine=lead(grid-.46);
  float pattern=r<.67?rose:frame;
  float n=.5+.5*sin(floor((p.y-p.x)*17.)*13.7+floor((p.x+p.y)*17.)*23.6);
  vec3 c=mix(vec3(1.,.055,.019),vec3(.026,.38,1.),west);
  c=mix(c,c.bgr,.09*n);
  c*=.54+.34*n+.12*sin(4.*p.y+clock);
  c+=mix(vec3(1.,.26,.025),vec3(.04,.75,1.),west)*.53*pow(max(0.,1.-r),2.);
  c*=1.-.44*fine;
  c=mix(c,vec3(.024,.012,.024),min(1.,pattern+lead(inset-.07)));
  c+=vec3(1.,.52,.11)*kindled*(.33+.67*step(r,.57));
  c+=mix(vec3(1.,.37,.05),vec3(.1,.77,1.),west)*.4*exp(-r*1.6);
  c=mix(c,vec3(.45,.24,.18),smoothstep(10.,155.,dist)*.67);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  })
  return new T.Mesh(new T.PlaneGeometry(14, 18.9), mat)
}

export function chapels(group, map, batch, moving) {
  const h = skywalk.h
  for (const s of sides) {
    const x = s * 30,
      z = -26
    const f = batch(x, z)
    const light = s < 0 ? blue : red
    const pt = (u, y, v = 0) => [x + u, y, z + v]
    f.finish(0.39)
    // The upper chapel sits on the existing court pier, leaving the arcade open.
    f.rod(dark, pt(s * 6, 0, 2), pt(s * 6, 17, 2), 3.12, 2.77, 12)
    for (let i = 0; i < 5; i++)
      f.rod(brass, pt(s * 6, 3 + i * 2.94, 2), pt(s * 6, 3.56 + i * 2.94, 2), 3.4, 3.12, 12)
    for (const a of sides) {
      f.arc(
        verdigris,
        [pt(s * 6, 6, 2), pt(s * 6, 10, 2), pt(a * 5, 13, 1), pt(a * 10, 16)],
        [1.2, 1.4, 1.15, 0.85],
        16,
      )
      f.arc(
        gold,
        [pt(s * 6, 6, 4), pt(s * 6, 10, 3.5), pt(a * 5, 13, 2.5), pt(a * 10, 16, 1.2)],
        [0.21, 0.22, 0.19, 0.15],
        16,
      )
    }
    for (let i = 0; i < 3; i++) f.box(i === 1 ? brass : dark, pt(0, 15 + i * 0.51), 24 + i, 0.53, 8.3)
    f.box(slate, pt(0, 26, -1), 19, 20, 5.6)
    f.box(dark, pt(0, 26, 1.86), 14.7, 19.5, 0.23)
    f.rod(verdigris, pt(0, 35.19, -1), pt(0, 39, -1), 10.4, 8.54, 24)
    // A ribbed soffit over the rose. Keep the bronze lip below the drum so
    // the two flat caps never contend for the same depth at grazing angles.
    for (const r of [5, 7.6, 9.9]) f.hoop(gold, pt(0, 34.93, -1), r, 0.11, PI / 2)
    for (let i = 1; i < 12; i++) {
      const a = (i * PI) / 12
      const rib = (r, y) => pt(r * cos(a), y, r * sin(a) - 1)
      f.rod(brass, rib(3, 34.88), rib(10.3, 34.88), 0.17, 0.085, 6)
      if (i % 2 === 0) {
        f.rod(brass, rib(9.8, 35), rib(9.8, 33.85), 0.32, 0.08)
        f.oval(light, rib(9.8, 34.2), 0.16, 0.35, 0.16)
      }
    }
    for (const y of [35, 36, 38.8])
      f.rod(brass, pt(0, y, -1), pt(0, y + 0.34, -1), 10.63 - (y - 35) * 0.41, 10.48 - (y - 35) * 0.41, 16)
    f.add(new T.SphereGeometry(1, 28, 12, 0, 2 * PI, 0, PI / 2), verdigris, pt(0, 39, -1), [8.54, 9.78, 8.54])
    for (let k = 0; k < 12; k++) {
      const a = (k * PI) / 6
      const dome = (t) => pt(8.58 * cos(a) * cos(t), 39 + 9.85 * sin(t), -1 + 8.58 * sin(a) * cos(t))
      f.arc(brass, [dome(0), dome(0.46), dome(1.11), dome(PI / 2)], [0.22, 0.19, 0.12, 0.17], 11, 5)
    }
    f.rod(brass, pt(0, 47, -1), pt(0, 57, -1), 1.25, 0)
    f.hoop(gold, pt(0, 52, -1), 1.6, 0.15)
    const pane = glazing(s)
    pane.position.set(...pt(0, 25.9, 2.06))
    group.add(pane)
    glow(pane, light, 0, 1.2, 0.35, 22, 0.55)
    for (const a of sides) {
      for (let i = 0; i < 3; i++) {
        const r = 7.13 + i * 0.5
        const at = (u, y) => pt(a * u, y, 2.26 + i * 0.29)
        f.arc(
          [gold, dark, brass][i],
          [at(r, 16), at(r, 26.8), at(r * 0.89, 30.1), at(r * 0.56, 33.02), at(0, 35.6 + i * 0.47)],
          [0.21, 0.24, 0.21, 0.23, 0.22],
          21,
          6,
        )
      }
      for (const u of [9.56, 12.12]) {
        const top = u < 10 ? 40 : 32
        const pos = (y) => pt(a * u, y, 1.66)
        f.rod(dark, pos(15.7), pos(top), 1.74, 1.22, 10)
        f.rod(verdigris, pos(top), pos(top + 8.2), 1.7, 0.02, 8)
        for (const y of [17, 19, 30, top - 1, top]) f.rod(brass, pos(y), pos(y + 0.42), 1.88, 1.59, 10)
        for (const q of sides) {
          f.rod(brass, pt(a * u + q, 16, 2.98), pt(a * u + q, top + 2.42, 2.69), 0.23, 0.04)
          f.rod(light, pt(a * u + q * 0.5, 22, 3.26), pt(a * u + q * 0.5, 29, 3.18), 0.112, 0.066)
        }
      }
    }
    for (let i = -1; i <= 1; i++) f.rod(brass, pt(4.66 * i, 16, 2.22), pt(4.66 * i, 21, 2.22), 0.09, 0.07)
    f.finish(0)
    const token = forge(stone)
    token.finish(0.78)
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const u = (r, y) => [cos(a) * r, y, sin(a) * r]
      token.arc(
        i % 2 ? gold : brass,
        [u(0, -1.47), u(0.85, -0.37), u(0.91, 0.34), u(0.51, 1.37)],
        [0.009, 0.12, 0.083, 0.01],
      )
    }
    token.oval(light, [0, 0, 0], 0.56, 1.11, 0.56)
    token.hoop(gold, [0, 0, 0], 1.53, 0.075)
    const jewel = token.mesh()
    jewel.position.set(x, h + 1.6, -16)
    glow(jewel, light, 0, 0, 0, 7, 0.96)
    group.add(jewel)
    for (const r of [2.4, 2.8, 3]) f.hoop(r === 2.8 ? light : gold, [x, h + 0.11, -16], r, 0.065, PI / 2)
    for (const a of sides) {
      const u = x + a * 5.2
      for (const v of [-12, 0, 14, 30]) {
        f.arc(
          brass,
          [
            [u, h - 0.66, v - 4],
            [u, h - 2.7, v],
            [u, h - 0.66, v + 4],
          ],
          [0.17, 0.23, 0.17],
          9,
          5,
        )
        f.rod(light, [u, h - 1, v], [u, h - 3, v], 0.14, 0.02)
      }
    }
    moving.push((t, g) => {
      pane.visible = pane.position.distanceToSquared(g.p) < 187 ** 2
      pane.material.uniforms.clock.value = t
      pane.material.uniforms.kindled.value = g.journey.mask & (s < 0 ? 2 : 8) ? 1 : 0
      jewel.visible =
        !(g.journey.votives & (s < 0 ? 1 : 2)) && jewel.position.distanceToSquared(g.p) < 122 ** 2
      jewel.rotation.y = t * 1.7
      jewel.position.y = h + 1.67 + 0.22 * sin(t * 3)
    })
  }
}
