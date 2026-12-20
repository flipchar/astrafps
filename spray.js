import * as T from 'three'

// The floor and the spray share a bounded list. Never let a distant
// footstep evict a fresh explosion beside the player.
export const poolSize = 8
export function disturb(pool, power, pos, eye, time) {
  let index = -1,
    least = power / (1 + 0.012 * eye.distanceToSquared(pos))
  for (let i = 0; i < pool.length; i++) {
    const a = pool[i],
      age = time - a.z
    if (age >= 1.05 || age < 0) {
      index = i
      break
    }
    const d = (a.x - eye.x) ** 2 + (a.y - eye.z) ** 2 + eye.y ** 2
    const weight = (a.w * (1 - age / 1.05)) / (1 + 0.012 * d)
    if (weight < least) {
      least = weight
      index = i
    }
  }
  if (index >= 0) pool[index].set(pos.x, pos.z, time, power)
}
export function spray() {
  const geometry = new T.InstancedBufferGeometry()
  // Each angular slice consists of a torn sheet of water and a detached
  // droplet. Bend the sheet along the same ballistic arc as the bead.
  const data = []
  for (let i = 0; i < 48; i++) {
    for (let j = 0; j < 4; j++)
      for (const [x, y] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [0, 1],
        [1, 0],
        [1, 1],
      ])
        data.push(i, x - 0.5, (j + y) / 4)
    for (const [x, y] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [0, -1],
      [0, 1],
      [-1, 0],
    ])
      data.push(i, x, 2 + y * 0.1)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  geometry.instanceCount = poolSize
  const uniforms = { contacts: { value: null }, seconds: { value: 0 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
    uniform vec4 contacts[${poolSize}];uniform float seconds;
    varying vec4 foam;
    float noise1(float x){return fract(sin(x)*4375.13);}
    void main(){
      vec4 hit=contacts[gl_InstanceID];
      float age=seconds-hit.z;
      if(age<0.||age>1.||hit.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      float seed=position.x+float(gl_InstanceID)*71.;
      float a=position.x*.1309+hit.z*4.;
      float speed=noise1(seed+6.78);
      float jitter=noise1(seed*2.7+7.);
      float force=sqrt(hit.w);
      float vy=force*(2.5+3.6*speed);
      float vx=force*(1.15+1.5*jitter);
      float height=age*(vy-10.*age);
      bool bead=position.z>1.;
      float t=bead?1.:position.z;
      float radius=.06*force+age*vx*(.6+.4*t);
      float phase=a+position.y*(bead?0.:.134*(1.-t*.62));
      vec3 p=vec3(hit.x,.016,hit.y);
      p.xz+=vec2(cos(phase),sin(phase))*radius;
      p.y+=t*height*(bead?1.:.77);
      vec4 view=viewMatrix*vec4(p,1.);
      if(bead)view.xy+=vec2(position.y,(position.z-2.)*16.)*force*(.013+.029*jitter);
      float alpha=smoothstep(.0,.13,height)*(bead?.76:(1.-smoothstep(.07,.31,age/force))*(.36+.52*t));
      foam=vec4(mix(vec3(.014,.22,.38),vec3(.55,1.32,1.58),t*t*.8+.2*jitter),alpha);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `varying vec4 foam;void main(){gl_FragColor=foam;}`,
  })
  mat.forceSinglePass = true
  const mesh = new T.Mesh(geometry, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.update = (contacts, now) => {
    uniforms.contacts.value = contacts
    uniforms.seconds.value = now
    mesh.visible = contacts.some((a) => now - a.z >= 0 && now - a.z < 1.05)
  }
  return mesh
}
