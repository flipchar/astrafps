import * as T from 'three'
import { echoTime, resonance, resonators } from './belfry.js'
const brass = 0xc68746,
  iron = 0x251d31,
  teal = 0x224046,
  copper = 0x8b4637,
  hot = '#ff9031'
const { cos, sin, PI } = Math

// Flush inlays share the original slab's collision and leave the pounce
// marker plane clear. The matching flared mouths hang below the bridge.
export function echoBridge(group, f, { x, z, w, h, bottom }, moving) {
  f.finish(0.36)
  for (let i = 0; i < 44; i++) {
    const X = x - w + 0.75 + i * 1.5
    f.box(i % 2 ? 0x432b32 : 0x4c3335, [X, h + 0.008, z], 1.47, 0.032, 4.35)
    for (const s of [-1, 1]) {
      f.box(teal, [X, h + 0.008, z + s * 2.78], 1.47, 0.032, 1.12)
      f.rod(brass, [X - 0.69, h + 0.026, z + 2.32 * s], [X + 0.69, h + 0.026, z + 3.26 * s], 0.074, 0.017, 5)
      f.rod(brass, [X + 0.69, h + 0.026, z + 2.32 * s], [X - 0.69, h + 0.026, z + 3.26 * s], 0.074, 0.017, 5)
    }
  }
  f.finish(0.68)
  for (const s of [-1, 1]) {
    for (const d of [1.94, 2.2, 3.37])
      f.rod(brass, [x - w, h + 0.028, z + s * d], [x + w, h + 0.028, z + s * d], 0.05)
    for (const y of [h - 0.22, bottom + 0.17])
      f.rod(copper, [x - w, y, z + 3.5 * s], [x + w, y, z + 3.5 * s], 0.091)
    f.rod(hot, [x - w, h - 0.35, z + 3.51 * s], [x + w, h - 0.35, z + 3.51 * s], 0.036)
    for (let i = 0; i < 11; i++) {
      const X = x - 30 + i * 6
      f.arc(
        brass,
        [
          [X - 3, bottom, z + 3.4 * s],
          [X, bottom - 1.19, z + 1.6 * s],
          [X + 3, bottom, z + 3.4 * s],
        ],
        [0.17, 0.085, 0.17],
        9,
        6,
      )
      f.rod(hot, [X - 2.95, bottom - 0.03, z + 1.22 * s], [X + 2.95, bottom - 0.03, z + 1.22 * s], 0.043)
    }
  }
  const disc = new T.CircleGeometry(2.87, 64).rotateX(-PI / 2)
  const materials = []
  for (const a of resonators) {
    const at = (d, t, y) => [a.x + d * cos(t), y, z + d * sin(t)]
    for (const [low, high, r, R, c] of [
      [-0.36, 0, 1.09, 2.1, teal],
      [-1.26, -0.36, 1.44, 1.11, copper],
      [-1.59, -1.26, 2.12, 1.44, brass],
      [-1.7, -1.59, 1.97, 1.97, iron],
    ]) {
      f.rod(c, [a.x, bottom + low, z], [a.x, bottom + high, z], r, R, 32)
    }
    for (const [y, r, c] of [
      [-0.35, 1.34, brass],
      [-1.09, 1.43, hot],
      [-1.7, 1.94, brass],
      [-1.73, 1.58, hot],
    ])
      f.hoop(c, [a.x, bottom + y, z], r, 0.075, PI / 2, 0, 0, 32)
    for (let i = 0; i < 16; i++) {
      const t = (PI * i) / 8
      f.rod(brass, at(1.14, t, bottom - 0.36), at(1.44, t + 0.12, bottom - 1.26), 0.086, 0.034, 5)
    }
    f.rod(brass, [a.x, bottom - 2.16, z], [a.x, bottom - 1.71, z], 0.13, 0.22)
    f.rod(iron, [a.x, h + 0.024, z], [a.x, h + 0.084, z], 3.23, 3.13, 64)
    for (const r of [2.91, 3.15]) f.hoop(brass, [a.x, h + 0.085, z], r, 0.059, PI / 2)
    for (let i = 0; i < 32; i++) {
      const t = (PI * i) / 16
      f.rod(i % 4 ? brass : hot, at(2.94, t, h + 0.09), at(3.12, t, h + 0.09), 0.056, 0.018, 5)
    }
    const mat = new T.ShaderMaterial({
      uniforms: { remaining: { value: 0 }, clock: { value: 0 } },
      vertexShader: `varying vec2 q;
       void main(){ q=position.xz/2.87;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 q;
       uniform float remaining,clock;
       float stroke(float d,float w){return 1.-smoothstep(w,w+max(.005,fwidth(d)),abs(d));}
       void main(){
         float angle=atan(q.x,q.y+.00001);
         float r=length(q);
         float on=step(.0001,remaining);
         vec3 gold=vec3(.96,.55,.21)*(.82+.21*cos(angle*3.+r*21.));
         vec3 gem=mix(vec3(.32,.23,.18),vec3(.16,1.,.98),on);
         float fan=cos(24.*angle-3.*r);
         vec3 c=vec3(.105,.079,.114)+vec3(.08,.063,.043)*fan*fan;
         float tick=step(.13,fract(angle*7.63944));
         float track=stroke(r-.89,.056)*tick;
         float fill=step(abs(angle),remaining*3.141593);
         c=mix(c,gold,max(stroke(r-.972,.008),stroke(r-.80,.009)));
         c=mix(c,mix(vec3(.32,.18,.12),gem,fill),track);
         float hex=cos(mod(angle+.523599,1.047198)-.523599)*r;
         float bevel=smoothstep(.04,.52,hex);
         vec3 enamel=mix(vec3(.12,.22,.25),vec3(.055,.078,.115),bevel);
         enamel+=.024*cos(90.*r+2.*fan);
         c=mix(c,enamel,1.-smoothstep(.59,.62,hex));
         c+=gold*.48*stroke(hex-.655,.005);
         c+=gold*.65*stroke(hex-.49,.006);
         c+=gold*.6*stroke(r-.758,.009)*smoothstep(.23,.71,fan);
         c=mix(c,gold,stroke(hex-.618,.016));
         c=mix(c,gem,stroke(hex-.54,.012));
         // Twin swept chevrons around a cut sapphire.
         vec2 p=vec2(abs(q.x),abs(q.y));
         float facets=stroke(p.x+.68*p.y-.123,.036);
         float wing=stroke(p.x-.395+.72*p.y,.048)*(1.-smoothstep(.24,.34,p.y));
         float hot=.5+.5*cos(r*12.-clock*7.);
         c+=gem*on*hot*.34*(1.-smoothstep(.25,.79,r));
         c=mix(c,gem*(1.+on*.55)+gold*.2,max(facets,wing));
         gl_FragColor=vec4(c,1.);
       }`,
    })
    const seal = new T.Mesh(disc, mat)
    seal.position.set(a.x, h + 0.096, z)
    const mouth = seal.clone()
    mouth.position.y = bottom - 1.74
    mouth.rotation.x = PI
    mouth.scale.setScalar(0.54)
    group.add(seal, mouth)
    materials.push(mat)
    moving.push((time, g) => {
      const near = Math.abs(g.p.x - a.x) < 84 && Math.abs(g.p.z - z) < 84
      seal.visible = near && g.p.y > seal.position.y
      mouth.visible = near && g.p.y < mouth.position.y
      if (!seal.visible && !mouth.visible) return
      mat.uniforms.clock.value = time
      mat.uniforms.remaining.value = resonance(g, a.first) / echoTime
    })
  }
  const previous = group.userData.release
  group.userData.release = () => {
    previous?.()
    disc.dispose()
    for (const m of materials) m.dispose()
  }
  f.finish(0.5)
}
