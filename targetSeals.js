import * as T from 'three'
import {
  pourCooldown,
  tollCooldown,
  swing,
  lensCooldown,
  shellCooldown,
  shellTime,
  arcades,
} from './belfry.js'

// One depth-tested batch. Seat each dial against the near face of the clapper or valve.
export function targetSeals(group, moving) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2))
  const seats = new T.InstancedBufferAttribute(new Float32Array((19 + arcades.length) * 4), 4)
  geo.setAttribute('seat', seats)
  const counts = new T.InstancedBufferAttribute(new Float32Array(19 + arcades.length), 1)
  geo.setAttribute('countLit', counts)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clockTime: { value: 0 } },
    vertexShader: `
      attribute vec4 seat;
      attribute float countLit;
      varying float lamps;
      varying vec2 coord;
      varying float charge,opacity;
      void main(){
        vec4 center=modelViewMatrix*vec4(seat.xyz,1.);
        center.xyz-=normalize(center.xyz)*1.48;
        opacity=1.-smoothstep(31.,44.,length(center.xyz));
        lamps=countLit;
        coord=position.xy;
        if(lamps>=0.) coord=coord*1.58+vec2(0.,.44);
        center.xy+=coord*(lamps>=0.?.81:1.19);
        charge=seat.w;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying float charge,opacity;
      uniform float clockTime;
      varying float lamps;
      void main(){
        float r=length(coord);
        float w=clamp(fwidth(r)*.62,.01,.085);
        if(lamps>=0. && coord.y>1.){
          float i=clamp(floor(coord.x/.77+.5),-1.,1.);
          vec2 offset=coord-vec2(i*.77,1.58-.27*abs(i));
          float d=length(offset);
          if(d>.41)discard;
          vec3 beam=i<-.5?vec3(.23,1.,1.):i>.5?vec3(1.,.82,.16):vec3(1.,.29,.67);
          float lit=step(i+2.,lamps)*step(1.,charge);
          vec3 bezel=vec3(.87,.49,.15)*(1.-smoothstep(.035,.035+w,abs(d-.31)));
          vec3 light=mix(vec3(.09,.04,.05),beam+vec3(.4)*exp(-d*d*55.),lit);
          gl_FragColor=vec4(bezel+light*(1.-smoothstep(.21-w,.21+w,d)),opacity*(1.-smoothstep(.36,.41,d)));
          return;
        }
        if(r>1.) discard;
        float phase=fract(atan(coord.x,coord.y+.00001)*.15915494+1.);
        if(lamps < -1.5){
          float remaining=-lamps-2.;
          float arc=step(phase,remaining)*smoothstep(.013,.032,abs(fract(phase*3.+.5)-.5));
          float ring=1.-smoothstep(.068-w,.068+w,abs(r-.78));
          vec2 p=vec2(abs(coord.x),coord.y);
          float shield=max(max(p.x-.42-.11*p.y,p.y-.41+.36*p.x),-p.y-.56+.91*p.x);
          float outline=1.-smoothstep(.042-w,.042+w,abs(shield));
          vec3 cyan=vec3(.17,1.18,1.6);
          vec3 c=vec3(.02,.07,.13)+ring*mix(vec3(.23,.18,.12),vec3(1.,.79,.24),arc);
          c+=cyan*(outline+.36*(1.-smoothstep(-.05,.05,shield)));
          gl_FragColor=vec4(c,opacity*(1.-smoothstep(.89,.99,r)));
          return;
        }
        float tick=smoothstep(.04,.04+w,abs(fract(phase*12.+.5)-.5));
        float rim=1.-smoothstep(.064-w,.064+w,abs(r-.72));
        float brass=1.-smoothstep(.034-w,.034+w,abs(r-.86));
        float ready=step(1.,charge);
        float pulse=.5+.5*cos(clockTime*5.);
        float core=1.-smoothstep(.17-w,.17+w,r);
        float circle=1.-smoothstep(.062-w,.062+w,abs(r-.39));
        vec2 a=abs(coord);
        float spoke=1.-smoothstep(.05-w,.05+w,min(a.x,a.y));
        float crosshair=spoke*smoothstep(.31,.41,r)*(1.-smoothstep(.57,.63,r));
        float facing=dot(coord,vec2(-.65,.76));
        float glint=pow(abs(facing),6.);
        float bevel=clamp((r-.855)*23.,-1.,1.);
        vec3 bronze=vec3(.85,.45,.17)*(.48+bevel*facing*.64+.84*glint)+vec3(.5,.4,.25)*glint;
        vec3 base=vec3(.046,.015,.029)+bronze*(brass+.23*max(facing,0.));
        vec3 light=mix(vec3(1.,.51,.1),vec3(.32,1.,1.),ready);
        vec3 col=base+rim*tick*mix(vec3(.21,.105,.063),light,step(phase,charge));
        col+=light*(ready*(.09+.09*pulse)*exp(-r*r*2.)+max(crosshair,circle)*(.14+.86*ready));
        col+=vec3(1.,.97,.7)*core*ready;
        col+=light*ready*.24*exp(-abs(r-.72)*13.);
        gl_FragColor=vec4(col,opacity*(1.-smoothstep(.89,.99,r)));
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  group.add(mesh)
  moving.push((t, g) => {
    let n = 0
    for (const list of [g.bells, g.vats, g.lenses, g.gates])
      for (const b of list) {
        if ((b.x - g.p.x) ** 2 + (b.z - g.p.z) ** 2 > 46 ** 2) continue
        const age = g.time - b.last
        if (b.vat && age < b.delay + 0.52) continue
        const angle = b.vat || b.lens || b.shell ? 0 : swing(age)
        counts.setX(n, b.shell && age < shellTime ? -2 - (1 - age / shellTime) : b.lens ? b.targets || 0 : -1)
        seats.setXYZW(
          n++,
          b.x + 8.08 * Math.sin(angle),
          b.y - (b.lens || b.shell ? 0 : b.vat ? 0.88 : 0.46),
          b.z,
          Math.min(
            1,
            age / (b.shell ? shellCooldown : b.lens ? lensCooldown : b.vat ? pourCooldown : tollCooldown),
          ),
        )
      }
    mesh.visible = n > 0
    geo.instanceCount = n
    if (n) seats.needsUpdate = counts.needsUpdate = true
    mat.uniforms.clockTime.value = g.time
  })
  return () => {
    geo.dispose()
    mat.dispose()
  }
}
