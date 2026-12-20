import * as T from 'three'

// One batch for both the shield facets and their outgoing paths. Capture the
// impact in world space, then follow the live projectile only as far as it
// actually travels. Removed shots leave their last position behind.
export function reflections(scene) {
  // Reserve independent slots so a close-range burst of impacts never
  // displaces the still-visible shield facets at the start of the paths.
  const capacity = 20,
    limit = 2 * capacity
  const geo = new T.InstancedBufferGeometry()
  const positions = []
  for (let part = 0; part < 2; part++)
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ])
      positions.push(x, y, part)
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  function attribute(name) {
    const a = new T.InstancedBufferAttribute(new Float32Array(limit * 4), 4)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const from = attribute('origin'),
    to = attribute('tip'),
    axis = attribute('normalAtHit')
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
    attribute vec4 origin,tip,normalAtHit;
    varying vec2 coord;
    varying float age,trail,fade,pearl;
    void main(){
      coord=position.xy;trail=position.z;age=origin.w;pearl=normalAtHit.w;
      vec3 start=(modelViewMatrix*vec4(origin.xyz,1.)).xyz;
      vec3 end=(modelViewMatrix*vec4(tip.xyz,1.)).xyz;
      vec3 normal=normalize(mat3(modelViewMatrix)*normalAtHit.xyz);
      vec3 right=normalize(cross(abs(normal.y)>.96?vec3(1.,0.,0.):vec3(0.,1.,0.),normal));
      vec3 up=cross(normal,right);
      float sz=(.155+.247*smoothstep(.0,.16,age)+.041*age)*tip.w;
      vec3 p=start+sz*(right*coord.x+up*coord.y);
      if(trail>.5){
        vec3 side=cross(start,end);
        float len=length(side);
        p=mix(start,end,coord.x*.5+.5)+side/max(.001,len)*coord.y*.118*tip.w;
      }
      fade=smoothstep(.48,2.4,-start.z)*(1.-smoothstep(.19,1.,age));
      if(pearl<0.){
        // The break at the far end is a short fan of glass shards.
        // It faces the viewer even for a glancing strike.
        float radius=min(1.,-start.z*.096)*(.34+1.23*(1.-(1.-age)*(1.-age)));
        p=start+vec3(coord*radius*(1.-trail),0.);
      }
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec2 coord;
    varying float age,trail,fade,pearl;
    float band(float d,float w){float f=max(.001,fwidth(d));return 1.-smoothstep(w-f,w+f,abs(d));}
    void main(){
      vec3 ice=mix(vec3(.12,.95,1.),vec3(1.,.51,.92),pearl);
      vec3 gold=vec3(1.,.76,.29);
      vec3 pink=vec3(1.,.21,.68);
      float strength;
      vec3 tint;
      if(pearl<0.){
        float d=length(coord);
        float phase=mod(atan(coord.y,coord.x)+.523599+age*.16,1.047198)-.523599;
        float split=phase-.15*(d-.57);
        float cut=abs(d-.66)+abs(split)*2.12;
        float shard=1.-smoothstep(.225,.26,cut);
        float blaze=band(d*cos(phase)-.46,.024)*(1.-smoothstep(.04,.51,age));
        float gleam=band(cut-.25,.019);
        strength=shard+.76*gleam+blaze;
        vec3 facet=mix(vec3(.71,.019,.37),pink,smoothstep(-.012,.012,split));
        facet=mix(facet,ice,.87*step(0.,split)*smoothstep(.62,.86,d));
        tint=mix(facet,vec3(1.,.92,.64),clamp(gleam+blaze+1.-smoothstep(.0,.3,age),0.,1.));
      }else if(trail>.5){
        float t=coord.x*.5+.5;
        float path=coord.y-.23*sin(17.*t-14.*age)*sin(3.14159*t);
        float hot=band(path,.105+.11*t);
        strength=(hot*.82+.41*exp(-3.2*abs(path)))*smoothstep(.01,.12,age)*(1.-smoothstep(.67,1.,age));
        tint=mix(mix(ice,pink,t),vec3(1.,.84,.98),.59*hot);
      }else{
        float d=length(coord);
        float a=atan(coord.y,coord.x)+age*.82;
        float phase=mod(a+.523599,1.047198)-.523599;
        float hex=d*cos(phase);
        float rim=band(hex-.73,.022);
        float inner=band(hex-.63,.014);
        float edge=band(phase,.022)*smoothstep(.65,.8,d)*(1.-smoothstep(.81,.95,d));
        float rune=band(abs(phase)*.47+abs(d-.71)-.097,.026);
        float wave=band(d-.21-age*.96,.061)*(1.-smoothstep(.23,.71,age));
        strength=(rim+inner*.48+edge+rune+wave*.58+.09*step(hex,.73))*(1.-smoothstep(.18,.72,age));
        tint=mix(ice,gold,clamp(edge+rune,0.,1.));
        tint=mix(tint,pink,wave*.69);
      }
      gl_FragColor=vec4(tint,clamp(strength*fade,0.,1.));
    }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.visible = mesh.frustumCulled = false
  scene.add(mesh)
  const pool = Array.from({ length: limit }, () => ({ m: new T.Vector3(), n: new T.Vector3(), shot: null }))
  let cursor = 0,
    impacts = 0
  function hit(shot, eye, time, pearl) {
    const a = pool[cursor++ % capacity]
    a.shot = shot
    a.at = time
    a.m.copy(shot.m)
    a.n.subVectors(a.m, eye)
    const distance = a.n.length()
    if (distance < 0.001) a.n.set(0, 0, -1)
    else a.n.divideScalar(distance)
    a.size = Math.max(0.24, Math.min(1, distance / 3.6))
    a.pearl = Number(pearl)
  }
  function impact(shot, time) {
    const a = pool[capacity + (impacts++ % capacity)]
    a.shot = shot
    a.at = time
    a.m.copy(shot.m)
    a.n.set(0, 0, 1)
    a.size = 1
    a.pearl = -1
  }
  function update(time) {
    let i = 0
    for (const a of pool) {
      if (!a.shot) continue
      const age = (time - a.at) / (a.pearl < 0 ? 0.21 : 0.35)
      if (!Number.isFinite(age) || age < 0 || age >= 1) {
        a.shot = null
        continue
      }
      const b = a.shot.m
      from.setXYZW(i, a.m.x, a.m.y, a.m.z, age)
      axis.setXYZW(i, a.n.x, a.n.y, a.n.z, a.pearl)
      to.setXYZW(i++, b.x, b.y, b.z, a.size)
    }
    geo.instanceCount = i
    mesh.visible = i > 0
    if (i) from.needsUpdate = to.needsUpdate = axis.needsUpdate = true
  }
  return { hit, impact, update }
}
