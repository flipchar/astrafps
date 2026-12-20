import * as T from 'three'
import { altar, choirSize, compass } from './requiem.js'
import { glow } from './art.js'

export function requiemArt(group, moving, bone) {
  const root = new T.Group()
  group.add(root)
  const dialMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { amount: { value: 0 }, clock: { value: 0 } },
    vertexShader: `varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p;uniform float amount,clock;
    void main(){
      float r=length(p);
      float a=atan(p.x,p.y)+3.141593;
      float sector=a*.95492966;
      float activeSector=1.-step(amount,floor(sector));
      float side=abs(fract(sector)-.5);
      float rim=1.-smoothstep(.42,.48,side);
      float band=1.-smoothstep(.055,.185,abs(r-6.79));
      float rune=1.-smoothstep(.02,.068,abs(abs(r-6.79)*.55+side*2.-.31));
      float ready=step(5.5,amount);
      float sweep=fract(clock*.73);
      float pulse=(1.-smoothstep(.0,.13,abs(r-4.45*sweep)))*(1.-sweep);
      float spikes=pow(.5+.5*cos(a*8.),6.);
      float spark=1.-smoothstep(.04,.12,abs(r-4.44));
      float brightness=rim*(max(rune,band)*(.15+activeSector*.83))+
        ready*(spark+(.32+spikes)*pulse+.85*spikes*(1.-smoothstep(.0,1.6,r)));
      gl_FragColor=vec4(mix(vec3(1.,.51,.1),vec3(.09,1.,.72),ready),brightness);
    }`,
  })
  const dial = new T.Mesh(new T.PlaneGeometry(15, 15), dialMat)
  dial.rotation.x = -Math.PI / 2
  dial.position.copy(compass)
  dial.position.y = 0.185
  root.add(dial)
  const lamps = []
  for (let i = 0; i < choirSize; i++) {
    const p = altar(i)
    lamps.push(glow(root, 0x52ffcf, p.x, p.y, p.z, 2.1, 0.94))
  }
  const shade = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: dialMat.uniforms.clock },
    vertexShader: `attribute vec3 pigment;varying float bone,rim,fade; varying vec3 local;
      void main(){
        local=position;
        vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        vec3 n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);
        rim=pow(max(0.,1.-abs(dot(n,normalize(v.xyz)))),2.);
        fade=smoothstep(.85,3.8,-v.z);
        bone=pigment.r*(.82+.18*n.y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `varying float bone,rim,fade; varying vec3 local;uniform float clock;
      void main(){
        float eye=length(vec2(abs(local.x)-.22,local.y+.028));
        float flame=sin(local.x*28.+sin(local.z*13.-clock*7.)+local.y*9.);
        float veins=sin(local.x*15.+local.z*8.-clock*6.+1.2*flame);
        float edge=smoothstep(-.55,-.12,local.z+.06*flame);
        vec3 c=mix(vec3(.003,.032,.091),vec3(.18,.92,.72),smoothstep(.12,.79,bone));
        c+=vec3(.49,1.,.83)*rim+vec3(.04,.18,.09)*veins;
        c+=vec3(1.,.84,.32)*1.6*(1.-smoothstep(.024,.068,eye))*step(.19,local.z);
        gl_FragColor=vec4(c,(.65+.31*edge)*fade);
      }`,
  })
  const souls = new T.InstancedMesh(bone, shade, choirSize)
  souls.frustumCulled = false
  root.add(souls)
  // Two twisting ribbons per soul. A single draw covers the entire volley.
  const wakeMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=uv; fade=smoothstep(1.3,4.,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `varying vec2 v;varying float fade;
      void main(){
        float t=1.-abs(v.x);
        vec3 c=mix(vec3(.01,.26,.56),vec3(.37,1.,.62),t*t);
        gl_FragColor=vec4(c,t*(1.-v.y)*fade);
      }`,
  })
  const geo = new T.BufferGeometry(),
    index = [],
    uv = []
  const segments = 28
  for (let k = 0; k < choirSize * 2; k++)
    for (let i = 0; i <= segments; i++) {
      const n = uv.length / 2
      uv.push(-1, i / segments, 1, i / segments)
      if (i < segments) index.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
    }
  const coords = new T.BufferAttribute(new Float32Array((uv.length / 2) * 3), 3).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', coords)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  const wake = new T.Mesh(geo, wakeMat)
  wake.frustumCulled = false
  root.add(wake)
  root.userData.release = () => {
    souls.dispose()
    wake.geometry.dispose()
    dial.geometry.dispose()
    for (const m of [dialMat, shade, wakeMat]) m.dispose()
  }
  const pose = new T.Object3D()
  moving.push((time, g) => {
    const amount = g.journey.choir ?? choirSize
    const spirits = g.journey.spirits
    root.visible = !!spirits?.length || compass.distanceToSquared(g.p) < 70 ** 2
    if (!root.visible) return
    dialMat.uniforms.clock.value = time
    dialMat.uniforms.amount.value = amount
    for (let i = 0; i < choirSize; i++) {
      lamps[i].visible = i < amount || !!spirits?.some((a) => a.id === i && a.start > g.time)
      lamps[i].scale.setScalar(2.42 + 0.41 * Math.sin(time * 5 + i))
    }
    souls.count = 0
    let vertex = 0
    souls.visible = wake.visible = !!spirits?.length
    if (!spirits?.length) return
    for (const a of spirits) {
      const u = (g.time - a.start) / a.duration
      if (u <= 0) continue
      pose.position.copy(a.m)
      pose.lookAt(a.target.m)
      pose.scale.setScalar(1 + Math.sin(u * Math.PI) * 0.74)
      pose.updateMatrix()
      souls.setMatrixAt(souls.count++, pose.matrix)
      for (const sign of [-1, 1])
        for (let i = 0; i <= segments; i++) {
          const q = i / segments
          const t = u - q * Math.min(u, 0.43)
          pose.position.lerpVectors(a.origin, a.target.m, t)
          pose.position.y += Math.sin(t * Math.PI) * 2.1
          const angle = q * 8 + time * 8 + a.id
          const r = sign * (0.09 + 0.39 * q)
          const { x, y, z } = pose.position
          for (const edge of [-1, 1]) {
            const w = edge * (1 - q) * 0.68
            coords.setXYZ(
              vertex++,
              x + Math.cos(angle) * r + w * Math.cos(q * 2),
              y + Math.sin(angle) * r + w * Math.sin(q * 2 + sign),
              z + Math.sin(angle + 0.53) * r + w * 0.45,
            )
          }
        }
    }
    geo.setDrawRange(0, souls.count * segments * 12)
    souls.instanceMatrix.needsUpdate = coords.needsUpdate = true
  })
}
