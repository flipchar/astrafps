import * as T from 'three'
import { interrupted, sealDuration } from './arrival.js'
const colors = [0xff3820, 0x26eeff, 0xa7fb23, 0xffac29, 0xd66bff, 0xffeb9b, 0xff3ea8, 0x77ffd8, 0x488eff].map(
  (c) => new T.Color(c),
)
export const arrivalTime = 0.66
export function sigil(e) {
  if (e.reaver) return colors[6]
  if (e.keeper || e.helix) return colors[7]
  if (e.storm || e.choir || e.ray) return colors[8]
  if (e.battery || e.perch || e.nest) return colors[3]
  return colors[e.type]
}
// Only spend light slots that would otherwise be idle. Keep a stable
// order as actors materialise together so the lights never trade places.
export function lightBreaches(enemies, eye, lights, tints) {
  let slot = 1
  for (const e of enemies) {
    while (slot < lights.length && lights[slot].w) slot++
    if (slot === lights.length) break
    if (e.age >= arrivalTime || e.m.distanceToSquared(eye) > 32 * 32) continue
    const c = sigil(e),
      m = e.m
    const pulse =
      T.MathUtils.smoothstep(e.age, 0, 0.14) * (1 - T.MathUtils.smoothstep(e.age, 0.26, arrivalTime))
    tints[slot].set(0.48 + 0.52 * c.r, 0.03 + 0.51 * c.g, 0.022 + 0.48 * c.b)
    lights[slot++].set(m.x, m.y - 0.72 * e.size, m.z, 1.05 * pulse * e.size)
  }
}
// A single instanced pass, independent of the number of openings.
// The aperture is behind the actor, so its body eclipses the fire.
export function breaches(scene) {
  const capacity = 96
  const geometry = new T.PlaneGeometry(2, 2)
  const phase = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
  geometry.setAttribute('life', phase)
  const tint = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3)
  geometry.setAttribute('aura', tint)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
    attribute vec4 life;
    varying float impact;
    varying float visibility;
    varying float petalsCount;
    attribute vec3 aura;
    varying vec3 dye;
    varying vec2 uv0,clock;
    void main(){
      uv0=position.xy; clock=life.xy;
      petalsCount=life.z;
      impact=life.w;
      dye=aura;
      vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      float r=instanceMatrix[0].x;
      visibility=smoothstep(.72,2.4,-c.z);
      c.xy+=position.xy*vec2(.88,1.)*r;
      c.z-=r*.31;
      gl_Position=projectionMatrix*c;
    }`,
    fragmentShader: `
    varying float impact;
    varying float visibility;
    varying float petalsCount;
    varying vec3 dye;
    varying vec2 uv0,clock;
    void main(){
      vec2 p=uv0;
      float t=clock.x,a=atan(p.y,p.x)+clock.y,r=length(p);
      float u=max(0.,impact),hit=max(0.,-impact);
      a+=u*u*4.2+u*r*2.;
      float spin=a-1.6*t+1.4*r;
      float fire=sin(9.*spin+2.*sin(4.*a+7.*t))*.022+sin(25.*a-15.*t)*.014+sin(43.*a+27.*t)*.009;
      float open=smoothstep(.0,.215,t)*(1.-smoothstep(.58,1.,t));
      open=mix(open,1.,smoothstep(0.,.16,u))*(1.-smoothstep(.22,.91,u));
      float edge=(.66+fire+.031*cos(5.*a+2.*t))*open;
      float d=r-edge;
      float core=1.-smoothstep(-.06,.02,d);
      float glow=exp(-abs(d)*13.);
      float hot=exp(-abs(d)*85.);
      float petals=abs(fract(a*(petalsCount/6.2831853)+t*.6)-.5);
      float blade=abs(r-(.936-.46*petals)*open);
      float sigil=(1.-smoothstep(.006,.026,blade))*open;
      sigil+=exp(-abs(r-.774*open)*90.)*step(.16,petals);
      float spark=pow(max(0.,sin(32.*a-8.*r+5.*t)),18.)*pow(max(0.,sin(17.*r-20.*t+floor(a*9.))),6.)*smoothstep(.49,.8,r);
      float swirl=sin(7.*spin-22.*r+fire*9.)*.5+.5;
      float veins=sin(17.*a-36.*r-11.*t+swirl*5.)*.5+.5;
      float spiral=swirl*swirl*(.25+.75*veins)*core;
      vec3 color=vec3(.018,.003,.026)+vec3(.38,.008,.035)*spiral;
      color+=dye*(.37*spiral+glow*1.24+sigil*1.15)+vec3(1.,.055,.019)*glow*.34;
      color+=vec3(1.7,1.39,.74)*(hot+spark);
      float alpha=min(1.,.97*core+1.6*glow+sigil+spark)*smoothstep(0.,.16,open)*(1.-smoothstep(.89,1.,r));
      if(impact!=0.){
        float seal=smoothstep(.0,.14,u)*(1.-smoothstep(.71,1.,u));
        float ray=abs(fract(a*3.819719+.36*r)-.5);
        float strand=exp(-ray*20.)*smoothstep(.04,.3,r)*(1.-smoothstep(.82,.98,r));
        float shock=exp(-abs(r-(.98-.95*u))*49.);
        float gold=seal*(strand+shock*.85)+glow*hit;
        color+=vec3(1.45,.87,.34)*gold;
        color+=dye*(seal*(.9*spiral+.42*glow));
        alpha=max(alpha,min(1.,gold));
      }
      gl_FragColor=vec4(color,alpha*visibility);
    }`,
  })
  const mesh = new T.InstancedMesh(geometry, material, capacity),
    matrix = new T.Matrix4()
  mesh.count = 0
  mesh.frustumCulled = false
  scene.add(mesh)
  const seals = []
  function write(e, impact) {
    const radius = e.size * 2.9
    matrix.makeScale(radius, radius, radius).setPosition(e.m)
    phase.setXYZW(mesh.count, e.age / arrivalTime, e.phase || 0, 6 + e.type * 2, impact)
    const c = sigil(e)
    tint.setXYZ(mesh.count, c.r, c.g, c.b)
    mesh.setMatrixAt(mesh.count++, matrix)
  }
  function draw(enemies, now) {
    if (now === undefined) seals.length = 0
    mesh.count = 0
    for (const e of enemies) {
      if (e.age >= arrivalTime || mesh.count >= capacity) continue
      write(e, -Math.max(0, e.flash || 0) / 0.085)
    }
    for (let i = seals.length - 1; i >= 0; i--) {
      const { e, born } = seals[i]
      const u = (now - born) / sealDuration
      if (u >= 1 || u < 0) seals.splice(i, 1)
      else if (mesh.count < capacity) write(e, u)
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = tint.needsUpdate = phase.needsUpdate = true
  }
  draw.seal = (e, born) => {
    if (!interrupted(e)) return
    if (seals.length === 16) seals.shift()
    seals.push({ e, born })
  }
  return draw
}
