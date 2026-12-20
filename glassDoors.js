import * as T from 'three'
import { mirrors, pairingTime } from './lookingGlass.js'
import { elevation } from './layouts.js'

// One batch for the twelve thresholds. The ground strip and the facing
// use the same local coordinates so the moving light turns up the glass.
export function glassDoors(group, terrain, moving, glass) {
  const vertices = [],
    tex = [],
    ids = [],
    indices = []
  function strip(a, side, floor) {
    const nx = 16,
      ny = 18
    for (let i = 0; i <= ny; i++)
      for (let j = 0; j <= nx; j++) {
        const u = (j / nx - 0.5) * 6.12,
          v = i / ny
        const x = a.x + u,
          z = a.z + side * (7.04 + (floor ? v * 6.4 : 0))
        const h = elevation(terrain, x, z)
        const n = vertices.length / 3
        vertices.push(x, h + (floor ? 0.124 : 0.04 + v * 7.8), z)
        tex.push(u, floor ? -v * 6.4 : v * 7.8)
        ids.push(a.x, a.z, side)
        if (i < ny && j < nx) indices.push(n, n + 1, n + nx + 1, n + 1, n + nx + 2, n + nx + 1)
      }
  }
  for (const a of mirrors)
    for (const s of [-1, 1]) {
      strip(a, s, false)
      strip(a, s, true)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  geo.setAttribute('gate', new T.Float32BufferAttribute(ids, 3))
  geo.setIndex(indices)
  const uniforms = {
    city: glass.uniforms.city,
    time: { value: 0 },
    target: { value: new T.Vector3() },
    spent: { value: new T.Vector3() },
    flash: { value: new T.Vector3() },
  }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    vertexShader: `attribute vec3 gate; varying vec2 p,drift; varying float lit,range,used,pulse;uniform vec3 target,spent,flash;
      void main(){
        p=uv;
        float dz=(cameraPosition.z-gate.y)*gate.z;
        drift=clamp((cameraPosition.xy-position.xy)/max(4.,dz-7.),vec2(-1.),vec2(1.));
        range=smoothstep(0.,2.,dz-6.)*(1.-smoothstep(24.,39.,dz));
        lit=(1.-step(1.,distance(target.xy,gate.xy)))*target.z;
        used=gate.x<110.?spent.x:gate.x<140.?spent.y:spent.z;
        pulse=(1.-step(1.,distance(flash.xy,gate.xy)))*flash.z;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 p,drift;varying float lit,range,used,pulse;uniform float time;uniform sampler2D city;
      void main(){
        if(range<=.001)discard;
        float x=abs(p.x),y=p.y;
        vec3 hue=mix(vec3(.12,.94,1.),vec3(.39,.54,.87),used);
        if(lit>0.)hue=vec3(1.,.61,.14);
        float heat,shade=0.;
        vec3 base=vec3(.009,.025,.113);
        if(y<0.){
          float t=fract((y+x*.55)*.62-time*.85);
          float dash=1.-smoothstep(.043,.115,abs(t-.5));
          float edge=1.-smoothstep(.02,.068,abs(x-2.85));
          heat=(dash*(1.-smoothstep(1.63,2.52,x))+.49*edge)*smoothstep(-6.34,-3.95,y);
        }else{
          float d=length(vec2(x+1.24,max(0.,y-2.54)))-4.07;
          float rim=1.-smoothstep(.01,.109,abs(d));
          float fillet=1.-smoothstep(.02,.055,abs(d+.29));
          float a=atan(y-2.72,p.x);
          float r=length(vec2(x,(y-2.72)*.89));
          float wave=sin(a*5.+r*5.-time*3.+.41*sin(a*13.-time));
          float fog=pow(.5+.5*wave,3.)*.33+.14;
          float swirl=(1.-smoothstep(-1.38,-.29,d))*fog*smoothstep(.15,1.35,r);
          vec2 uv=vec2(.5,.205)+p*vec2(.092,.087)-drift*.066;
          uv.x+=.014*wave;
          vec3 town=texture2D(city,uv).rgb;
          base+=town*town*hue*.49;
          float rays=pow(.5+.5*sin(a*39.+r*2.+time),14.);
          float seam=smoothstep(.05,.4,-d)*(1.-smoothstep(.65,1.1,-d));
          float cut=abs(fract((y+x*1.53)*2.1)-.5);
          float glyph=1.-smoothstep(.05,.13,abs(abs(y-2.5+x*.66)-.45));
          glyph*=1.-smoothstep(1.,1.62,x);
          heat=rim*.77+fillet*(lit>0.?.08:.58)+glyph+swirl*.39+exp(-abs(d)*3.)*.24;
          heat+=seam*(rays*.52+.39*(1.-smoothstep(.03,.095,cut)));
          shade=(1.-smoothstep(-.4,.02,d))*.92;
          if(lit>0.){
            heat+=step(y,lit*6.4)*fillet*1.46+(.35+.26*sin(time*8.))*swirl;
          }
          heat+=pulse*(1.-smoothstep(.08,.27,abs(r-4.3*(1.-pulse))));
        }
        float opacity=clamp(heat+shade,0.,1.)*range;
        vec3 c=mix(base,hue,smoothstep(.04,.77,heat));
        gl_FragColor=vec4(c+max(0.,heat-.82)*.87,opacity);
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  group.add(mesh)
  mesh.userData.release = () => mat.dispose()
  moving.push((t, g) => {
    const j = g.journey
    mesh.visible = g.p.x > 62 && g.p.x < 185 && g.p.z > -251 && g.p.z < -132
    if (!mesh.visible) return
    uniforms.time.value = t
    const a = j.glassRun,
      b = j.glassFlash
    if (a?.until > g.time) uniforms.target.value.set(a.x, -384 - a.z, (a.until - g.time) / pairingTime)
    else uniforms.target.value.set(0, 0, 0)
    if (b) uniforms.flash.value.set(b.x, b.z, Math.max(0, 1 - (g.time - b.time) * 1.8))
    else uniforms.flash.value.set(0, 0, 0)
    uniforms.spent.value.set(j.glassPairs & 1, (j.glassPairs >> 1) & 1, (j.glassPairs >> 2) & 1)
  })
}
