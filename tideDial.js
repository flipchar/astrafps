import * as T from 'three'
import { tideFace, holdTime, rewindTime } from './tideClock.js'

// The dial and each trapped bolt have the same eight divisions. The
// last division disappears exactly when the suspended shots evaporate.
export function clockwork(group, moving) {
  const uniforms = { phase: { value: 0 }, elapsed: { value: 0 }, spin: { value: 0 } }
  const fragmentShader = `
    varying vec2 p;
    #ifndef CLOCK
    varying float guide;
    #endif
    uniform float phase,elapsed,spin;
    float line(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
    void main(){
      float r=length(p);
      float aa=clamp(fwidth(r),.002,.13);
      if(r>1.) discard;
      float a=atan(p.x,p.y+.00001);
      float u=fract(a*.15915494);
      float tick=abs(fract(u*8.)-.5);
      float span=phase>0.?1.-elapsed:elapsed;
      vec3 aqua=vec3(.11,1.08,1.29),amber=vec3(1.34,.66,.095);
      vec3 color=phase>0.?amber:aqua;
      float mark=step(u,span);
      #ifdef CLOCK
        float inner=r*3.1;
        float dotSight=1.-smoothstep(.19,.21,inner);
        float reticle=line(inner-.68,.065,aa)*smoothstep(.2,.37,abs(sin(a*2.)));
        float crosshair=line(min(abs(p.x),abs(p.y)),.008,aa)*step(.108,r)*step(r,.316);
        float bezel=line(inner-.96,.018,aa);
        float sweep=phase>0.?span*6.283185:spin;
        float hand=line(r*sin(a-sweep),.012,aa)*step(.33,r)*step(r,.95)*step(0.,cos(a-sweep));
        float ticks=line(r-.923,.028,aa)*smoothstep(.05,.13,tick);
        float ready=phase>=0.?1.:.09;
        vec3 c=color*(hand*ready+ticks*(.06+.94*mark)+bezel*.52+(dotSight+reticle+crosshair)*ready);
        c+=color*exp(-r*8.)*.68*ready;
        gl_FragColor=vec4(c,1.);
      #else
        float shell=1.-smoothstep(.66,.69+aa,r);
        float ticks=line(r-.84,.044,aa)*smoothstep(.06,.15,tick);
        vec3 n=vec3(p/.68,sqrt(max(0.,1.-r*r/.4624)));
        float glass=pow(min(1.,r/.68),5.)*.86+.085;
        float shine=pow(max(0.,dot(n,normalize(vec3(-.44,.63,.64)))),24.);
        float caustic=pow(abs(sin(n.y*4.+n.x*1.7+n.z*3.+spin)),6.);
        float core=exp(-6.*r)*(1.-guide);
        float sparks=line(r-.75-.12*sin(2.*a+spin),.023,aa)*pow(.5+.5*cos(a*7.+spin),4.);
        float arrow=abs(abs(p.x+abs(p.y)*.71-.085)-.167);
        float dash=line(arrow,.051,aa)*step(abs(p.y),.315)*guide;
        float rim=mix(sparks,ticks*(.15+.85*mark),guide);
        vec3 c=aqua*(glass+caustic*.23+shine)*shell+amber*(rim+core*3.)+vec3(1.,.88,.5)*dash;
        gl_FragColor=vec4(c,clamp((.59+.25*glass+shine)*shell+rim+core+dash,0.,1.));
      #endif
    }`
  const dial = new T.Mesh(
    new T.PlaneGeometry(9.61, 9.61),
    new T.ShaderMaterial({
      defines: { CLOCK: 1 },
      uniforms,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    }),
  )
  dial.rotation.y = -Math.PI / 2
  dial.position.copy(tideFace)
  group.add(dial)
  const globes = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p;varying float guide;void main(){
      p=uv*2.-1.;
      guide=instanceMatrix[0].x;
      vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      c.xy+=position.xy*clamp(-c.z*mix(.073,.112,guide),.045,mix(.51,.68,guide));
      gl_Position=projectionMatrix*c;}`,
    }),
    128,
  )
  const mat = new T.Matrix4()
  globes.frustumCulled = false
  group.add(globes)
  moving.push((time, g) => {
    const c = g.tideClock
    const age = g.time - c.last
    uniforms.phase.value = c.active ? 1 : age >= rewindTime ? 0 : -1
    uniforms.elapsed.value = Math.min(1, age / (c.active ? holdTime : rewindTime))
    uniforms.spin.value = time * 0.72
    globes.count = 0
    if (c.active) {
      let closest = null,
        dist = Infinity
      for (const b of g.shots)
        if (b.still) {
          const d = b.m.distanceToSquared(g.p)
          if (d < dist) {
            dist = d
            closest = b
          }
        }
      for (const b of g.shots)
        if (b.still && globes.count < 128) {
          mat.makeTranslation(b.m)
          mat.elements[0] = b === closest ? 1 : 0
          globes.setMatrixAt(globes.count++, mat)
        }
    }
    globes.visible = globes.count > 0
    if (globes.visible) globes.instanceMatrix.needsUpdate = true
  })
}
