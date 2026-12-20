import * as T from 'three'
import { storageTime } from './counterfire.js'

// Both sides show the timer, the impact side also grows an outward corona.
export function shieldArt(group, moving) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  const slots = new T.InstancedBufferAttribute(new Float32Array(12 * 4), 4)
  const life = new T.InstancedBufferAttribute(new Float32Array(12 * 3), 3)
  geo.setAttribute('slot', slots)
  geo.setAttribute('life', life)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `
    attribute vec4 slot;
    attribute vec3 life;
    varying vec2 uv0;
    varying vec3 state;
    void main(){
      state=life;
      uv0=position.xy*1.54;
      vec3 p=slot.xyz+vec3(0.,uv0.y,-uv0.x*slot.w);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec2 uv0;
    varying vec3 state;
    uniform float time;
    void main(){
      float r=length(uv0);
      if(r>1.5)discard;
      float angle=atan(uv0.x,uv0.y+.00001);
      float t=fract(angle/6.283185+1.);
      float pulse=.5+.5*sin(time*6.);
      float lit=step(.0001,state.x);
      float line=1.-smoothstep(.028,.045,abs(r-.72));
      float tick=smoothstep(.04,.12,abs(fract(t*24.+.5)-.5));
      float dial=line*tick*step(t,state.x);
      float rim=exp(-abs(r-.72)*13.);
      float core=exp(-r*r*5.)*(.44+pulse*.41);
      float spin=pow(.5+.5*cos(8.*angle-time*3.),8.);
      float teeth=state.z*spin*(1.-smoothstep(.02,.23,abs(r-.85)));
      float flash=state.y*exp(-abs(r-(1.-state.y)*1.46)*11.);
      float glint=exp(-abs(uv0.y)*27.)*(1.-smoothstep(.35,1.3,abs(uv0.x)));
      vec3 gold=vec3(1.,.51,.045);
      vec3 c=gold*(lit*(core+rim*.48+teeth*.85)+state.y*.32);
      c+=vec3(1.,.87,.42)*(dial+flash*2.+glint*(state.y+.21*lit));
      gl_FragColor=vec4(c,1.-smoothstep(1.16,1.5,r));
    }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.userData.release = () => {
    mat.dispose()
    geo.dispose()
  }
  group.add(mesh)
  moving.push((_, g) => {
    let i = 0
    for (const a of g.screens) {
      const { b } = a
      const charge = Math.max(0, (a.until - g.time) / storageTime)
      const flash = Math.max(0, 1 - (g.time - Math.max(a.flash, a.spent)) / 0.46)
      if ((!charge && !flash) || Math.abs(b.x - g.p.x) > 80 || Math.abs(b.z - g.p.z) > 80) continue
      for (const side of [-1, 1]) {
        slots.setXYZW(i, b.x + side * 0.85, b.bottom + 1.62, b.z, side)
        life.setXYZ(i++, charge, flash, side === a.side ? 1 : 0)
      }
    }
    mesh.visible = i > 0
    if (!i) return
    geo.instanceCount = i
    slots.needsUpdate = life.needsUpdate = true
    mat.uniforms.time.value = g.time
  })
}
