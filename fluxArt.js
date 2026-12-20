import * as T from 'three'
import { fluxEnd } from './flux.js'
import { forge } from './forge.js'
import { stone } from './finish.js'

export function fluxArt(scene) {
  const uniforms = {
    age: { value: 0 },
    flash: { value: 0 },
    charge: { value: 0 },
    burst: { value: 0 },
    fade: { value: 0 },
    grain: stone.uniforms.grain,
  }
  const fragment = `
   uniform float age,flash,charge,burst,fade;
   uniform sampler2D grain;
   varying vec2 q;
   void main(){
     float r=length(q);
     float a=atan(q.y,q.x+.00001);
     vec2 v=vec2(cos(a),sin(a));
     vec3 n=texture2D(grain,v*.28+vec2(age*.4,r*.61)).rgb;
     float f=r+.037*(n.r+n.g-1.)+.022*sin(7.*a-9.*age);
     float rim=1.-smoothstep(.0,.04,abs(f-.29));
     float spin=pow(max(0.,cos(3.*a+10.*r-7.*age)),6.);
     float coil=(1.-smoothstep(.32,.68,r))*(.33+spin*.77);
     float surge=1.-smoothstep(.0,.014,abs(f-.31-flash*2.35));
     float star=pow(max(0.,cos(a*8.+age*2.)),22.)*(1.-smoothstep(.14,.86,r));
     float core=1.-smoothstep(.04,.25,r);
     float halo=1.-smoothstep(.08,.98,r);
     vec3 plasma=mix(vec3(.045,.41,1.),vec3(.39,.075,1.),n.g);
     vec3 c=plasma*(coil+halo*.32+star*.65);
     c+=vec3(.23,.94,1.)*(rim*1.6+core+surge*.78);
     c+=vec3(1.,.72,.23)*charge*.25*(core+star);
     c+=vec3(.62,.95,1.)*core*2.;
     float ring=1.-smoothstep(.0,.038,abs(f-.53-burst*.26));
     c+=vec3(1.,.51,.06)*smoothstep(.0,.13,burst)*(ring*1.52+star*1.72);
     gl_FragColor=vec4(c,fade*(1.-smoothstep(.84,1.,r)));
   }`
  const core = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec2 q;uniform float burst,age,flash;void main(){
    q=position.xy;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    float radius=(1.03+.23*exp(-flash*11.)+burst*1.78)*smoothstep(.0,.095,age);
    p.xy+=q*radius;
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: fragment,
    }),
  )
  const f = forge(stone, true)
  f.finish(0.88)
  const pi = Math.PI
  for (let j = 0; j < 3; j++) {
    const a = (j * 2 * pi) / 3
    const pt = (d, r, z) => [r * Math.cos(a + d), r * Math.sin(a + d), z]
    for (const s of [-1, 1]) {
      const arc = [
        pt(-0.85, 0.57, s * 0.04),
        pt(-0.38, 0.69, s * 0.12),
        pt(0.22, 0.62, s * 0.09),
        pt(0.82, 0.43, s * 0.02),
      ]
      f.arc(0x986135, arc, [0.015, 0.071, 0.061, 0.008], 19, 7)
      f.arc(
        '#83ffff',
        arc.map(([x, y, z]) => [x, y, z + s * 0.053]),
        [0.005, 0.014, 0.026, 0.004],
        18,
        5,
      )
    }
    f.rod(0x294654, pt(0, 0.35, 0), pt(0, 0.72, 0), 0.068, 0.122)
    f.rod(0xfca447, pt(0, 0.72, 0), pt(0.09, 0.92, 0), 0.133, 0, 5)
  }
  const cage = f.mesh()
  core.add(cage)
  const shardGeo = new T.OctahedronGeometry(0.106)
  const shardMat = new T.MeshBasicMaterial({ color: 0xffcb43 })
  const shards = Array.from({ length: 4 }, () => new T.Mesh(shardGeo, shardMat))
  core.add(...shards)
  core.frustumCulled = false
  // All eight arcs are ribbons facing the eye. Perturb their shared
  // centreline in view space, leaving both world-space anchors fixed.
  const geo = new T.PlaneGeometry(1, 1, 44, 1)
  const links = new T.InstancedBufferAttribute(new Float32Array(24), 3)
  geo.setAttribute('tip', links)
  const arcs = new T.InstancedMesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms,
      vertexShader: `attribute vec3 tip;uniform float age,flash;varying vec2 q;
   void main(){
     vec4 a=modelViewMatrix*vec4(0.,0.,0.,1.);
     vec4 b=viewMatrix*vec4(tip,1.);
     float t=uv.x;
     vec4 c=mix(a,b,t);
     vec2 axis=b.xy-a.xy;
     vec2 side=vec2(-axis.y,axis.x)/max(.001,length(axis));
     float n=fract(sin(dot(tip.xz+floor(age*28.),vec2(12.9898,78.233))+t*138.)*43758.54);
     float kink=.28*(n-.5)+.095*sin(21.*t+floor(age*24.));
     float arc=(mod(float(gl_InstanceID),2.)-.5)*min(1.8,length(axis)*.48);
     c.xy+=side*((arc+kink)*sin(t*3.14159)+position.y*.45);
     q=uv;gl_Position=projectionMatrix*c;
   }`,
      fragmentShader: `varying vec2 q; uniform float flash,burst;
    void main(){
      float r=abs(q.y-.5);
      float core=1.-smoothstep(.015,.072+burst*.06,r);
      vec3 c=vec3(.062,.36,1.)*(1.-smoothstep(.0,.45,r))+vec3(.76,1.,1.)*core;
      c=mix(c,c.bgr,smoothstep(.0,.14,burst));
      gl_FragColor=vec4(c,(1.-smoothstep(.06,.24,flash))*smoothstep(.0,.034,flash-.027*q.x));
    }`,
    }),
    8,
  )
  arcs.material.forceSinglePass = true
  arcs.frustumCulled = false
  scene.add(core, arcs)
  core.visible = arcs.visible = false
  return (g) => {
    const a = g?.flux
    core.visible = arcs.visible = false
    if (!a) return
    const age = g.time - a.start,
      flash = g.time - a.flash,
      burst = Math.max(0, (age - fluxEnd) / 0.3)
    const distance = a.m.distanceTo(g.p)
    uniforms.age.value = age
    uniforms.flash.value = flash
    uniforms.burst.value = burst
    uniforms.charge.value = a.charge
    uniforms.fade.value = Math.min(1, distance / 2) * Math.max(0, 1 - burst)
    core.visible = distance > 0.28
    core.position.copy(a.m)
    cage.visible = distance > 1.3 && !burst
    cage.rotation.set(age * 2, age * 3, age * 4)
    cage.scale.setScalar(Math.min(1, age * 9))
    for (let i = 0; i < 4; i++) {
      const shard = shards[i]
      shard.visible = distance > 1.3 && i < a.charge && !burst
      const phase = (i * pi) / 2 + age * 4.25
      shard.position.set(0.9 * Math.cos(phase), 0.47 * Math.sin(phase * 2), 0.9 * Math.sin(phase))
      shard.scale.y = 1.86
      shard.rotation.z = phase
    }
    if (a.links.length && flash < 0.24) {
      arcs.visible = true
      arcs.position.copy(a.m)
      arcs.count = a.links.length
      for (const [i, t] of a.links.entries()) links.setXYZ(i, t.x, t.y, t.z)
      links.needsUpdate = true
    }
  }
}
