import * as T from 'three'
import { rain } from './atlas.js'
import { seed } from './seed.js'

// Each wake is a fan of water ribbons, short spray streaks and beads.
// Evaluate the trajectory at several past times to curve the ribbon.
export function rainWake(group) {
  const wakes = { value: Array.from({ length: 3 }, () => new T.Vector4(2, 0, 0, 0)) }
  const rng = seed(9381)
  const perJet = 204
  const geo = new T.InstancedBufferGeometry()
  const strip = new T.PlaneGeometry(1, 1, 1, 8)
  geo.index = strip.index
  geo.setAttribute('position', strip.attributes.position)
  const data = []
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < perJet; i++) {
      const a = i * 2.4 + rng() * 0.23
      data.push(a, rng(), rng(), i < 21 ? 1 : i < 65 ? 0.32 : 0.055)
    }
  }
  geo.setAttribute('spray', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  const mat = new T.ShaderMaterial({
    uniforms: { wakes },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec4 wakes[3];
      attribute vec4 spray;
      varying vec3 tint;
      varying vec2 edge;
      void main(){
        vec4 w=wakes[gl_InstanceID / ${perJet}];
        float u=position.y+.5;
        float t=max(0.,w.x-.082*spray.z-.18*spray.w*u);
        float life=.38+.46*spray.y;
        float a=spray.x;
        vec2 radial=vec2(sin(a),cos(a));
        float speed=4.+8.*spray.y+2.*sin(13.*a);
        vec3 v=vec3(w.w*(3.+13.*spray.z),speed*radial);
        vec3 origin=vec3(0.,w.y,w.z)+vec3(0.,.56*radial);
        vec3 p=origin+v*t-vec3(0.,14.*t*t,0.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vec3 dir=mat3(modelViewMatrix)*(v-vec3(0.,28.*t,0.));
        vec2 side=normalize(vec2(-dir.y,dir.x)+vec2(.0001));
        float alpha=smoothstep(.0,.038,t)*(1.-smoothstep(life*.32,life,w.x));
        float width=(.048+.128*spray.w)*(.5+spray.z)*(.25+.75*sin(3.14159*u));
        eye.xy+=side*position.x*width;
        tint=mix(vec3(.018,.21,.53),vec3(.45,.81,1.),spray.y)*alpha*smoothstep(.4,2.4,-eye.z);
        edge=position.xy*2.;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 tint;
      varying vec2 edge;
      void main(){
        float r=dot(edge,edge);
        gl_FragColor=vec4(tint,1.-smoothstep(.06,1.,r));
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(rain.x, 0, rain.z)
  mesh.frustumCulled = mesh.visible = false
  group.add(mesh)
  function update(g, near) {
    let active = 0
    if (near && g.rainWakes) {
      for (const w of g.rainWakes) {
        const age = g.time - w.start
        if (age >= 0.9) continue
        wakes.value[active++].set(age, w.height, w.jet * rain.pitch, w.direction)
      }
    }
    geo.instanceCount = active * perJet
    mesh.visible = active > 0
    for (let i = active; i < 3; i++) wakes.value[i].x = 2
  }
  return {
    wakes,
    update,
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}
