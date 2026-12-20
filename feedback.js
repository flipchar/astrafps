import * as T from 'three'
import { tint } from './models.js'
import { nova, novaStrips } from './nova.js'

// One camera-facing plane per emission point. The mask is procedural and is
// evaluated only for the short time when the effect is visible.
export function discharge(parent, shared) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...shared,
      kind: { value: 0 },
      life: { value: 0 },
      color: { value: new T.Color() },
      spin: { value: 0 },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
   varying vec2 uv0;
   void main(){
    uv0=uv*2.-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   uniform float life,kind,spin;
   uniform sampler2D grain;
   uniform vec3 color;
   varying vec2 uv0;
   void main(){
    vec2 p=uv0;
    float a=atan(p.y,p.x)+spin;
    float r=length(p);
    vec3 n=texture2D(grain,p*.4+spin).rgb;
    float ray=pow(max(0.,cos(a*(kind==2.?4.:7.))),10.);
    float length0=.32+ray*.49+.21*n.g+.071*sin(a*13.);
    float plasma=max(0.,1.-r/length0);
    float line=abs(r-(1.-life*.72)*.66-.057*n.r);
    float hoop=1.-smoothstep(.0,.04,line);
    if(kind==2.)plasma*=.53+.47*sin(a*11.+r*47.);
    if(kind==3.)plasma+=hoop;
    if(kind==1.)plasma*=.61+.84*n.g;
    vec3 light=mix(color,vec3(1.,.96,.79),smoothstep(.26,.64,plasma));
    gl_FragColor=vec4(light,(plasma*1.72+.38*exp(-r*4.))*life);
   }`,
  })
  const geometry = new T.PlaneGeometry()
  const emitters = [new T.Mesh(geometry, mat), new T.Mesh(geometry, mat)]
  parent.add(...emitters)
  let age = 2,
    slot
  return {
    fire(id, boosted = false) {
      slot = id
      age = 0
      mat.uniforms.kind.value = id
      mat.uniforms.spin.value = Math.random() * 6.28
      mat.uniforms.color.value.set(boosted ? 0xffbe19 : tint[id])
    },
    reset() {
      age = 2
    },
    update(dt, gun, current) {
      const life = Math.max(0, 1 - age / [0.086, 0.12, 0.059, 0.15][current])
      age += dt
      mat.uniforms.life.value = life
      for (let j = 0; j < 2; j++) {
        const m = emitters[j]
        m.visible = slot === current && life > 0 && (!j || slot === 1)
        if (!m.visible) continue
        m.position
          .set(slot === 1 ? (j ? -0.13 : 0.13) : 0, 0, -1.62)
          .applyQuaternion(gun.quaternion)
          .add(gun.position)
        m.scale.setScalar([0.83, 1.18, 0.74, 1.52][slot] * (1.31 - 0.38 * life))
      }
    },
  }
}

export function explosion(scene, shared) {
  const geometry = new T.SphereGeometry(1, 28, 18)
  const strips = novaStrips(),
    forward = new T.Vector3(0, 0, 1),
    axis = new T.Vector3()
  const rings = Array.from({ length: 6 }, () => {
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: {
        ...shared,
        age: { value: 0 },
        intercept: { value: 0 },
        remote: { value: 0 },
        star: { value: 0 },
      },
      vertexShader: `
    varying vec3 w,n;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      n=position;w=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
      fragmentShader: `
    varying vec3 w,n;
    uniform sampler2D grain;
    uniform mat4 modelMatrix;
    uniform float age,intercept,remote,star;
    void main(){
     float edge=pow(1.-abs(dot(normalize(n),normalize(cameraPosition-w))),3.);
     vec3 field=texture2D(grain,(n.xy+n.z*.45)*.49+age*.21).rgb;
     float f=field.r+.46*field.g;
     float arc=1.-smoothstep(.0,.047,abs(.74-f));
     vec3 c=mix(vec3(.82,.09,1.),vec3(.35,.91,1.),arc);
     vec3 axis=normalize(cameraPosition-w);
     float rim=abs(dot(normalize(n),axis));
     float wave=1.-smoothstep(.0,.038,abs(rim-.86*age-.04*(f-.5)));
     float web=1.-smoothstep(0.,.019,abs(f-.51-.12*sin(n.z*5.+age*14.)));
     c=mix(c,vec3(.11,1.,.84),intercept*(.5+.5*wave));
     c+=vec3(.54,.42,.71)*wave;
     float energy=.66*edge+arc*.26+.09*f+wave*.6+web*.24;
     if(star>.5){
       float closeFade=mix(.18,1.,smoothstep(2.,9.,length(cameraPosition-modelMatrix[3].xyz)));
       float breakup=smoothstep(.35,.91,f+.16*sin(n.y*17.+age*15.));
       energy*=closeFade*mix(.24,1.,breakup)*(1.-smoothstep(.19,.85,age));
       c=mix(c,vec3(1.,.32,.08),.5*(1.-remote));
     }
     gl_FragColor=vec4(c,(1.-age)*energy);
    }`,
    })
    const m = new T.Mesh(geometry, mat)
    m.add(nova(strips, mat.uniforms))
    m.visible = false
    scene.add(m)
    return m
  })
  let index = 0
  return {
    burst(p, radius = 6.7, intercept = false, rocket) {
      const m = rings[index++ % rings.length]
      m.userData.radius = radius
      m.material.uniforms.intercept.value = Number(intercept)
      m.material.uniforms.star.value = Number(!!rocket)
      m.material.uniforms.remote.value = Number(rocket?.caught != null)
      const jets = m.children[0]
      jets.visible = !!rocket
      if (rocket) jets.quaternion.setFromUnitVectors(forward, axis.copy(rocket.dir).normalize())
      m.position.copy(p)
      m.visible = true
      m.material.uniforms.age.value = 0
    },
    reset() {
      for (const m of rings) m.visible = false
    },
    update(dt) {
      for (const m of rings)
        if (m.visible) {
          const t = (m.material.uniforms.age.value += dt * 2.85)
          m.visible = t < 1
          m.scale.setScalar(m.userData.radius * (1 - (1 - Math.min(1, t)) ** 3))
        }
    },
  }
}
