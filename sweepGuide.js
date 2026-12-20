import * as T from 'three'
import { divisions, sweepDirection, sweepWindup } from './eclipse.js'

// One strip shared by the Warden's casts. UV.x always runs in firing order.
export function sweepGuide() {
  const strip = new T.PlaneGeometry(1, 1, divisions, 1)
  const pos = strip.attributes.position
  const visible = new T.BufferAttribute(new Float32Array(pos.count), 1)
  strip.setAttribute('exposed', visible)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { clock: { value: 0 }, cursor: { value: 0 }, charge: { value: 0 } },
    vertexShader: `
    attribute float exposed;
    varying float mask;
    varying vec2 coord;
    void main(){
      mask=exposed;coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying float mask;
    varying vec2 coord;
    uniform float clock,cursor,charge;
    void main(){
      float t=coord.x;
      float v=abs(coord.y-.5)*2.;
      float fade=smoothstep(.02,.98,mask)*smoothstep(0.,.04,t)*smoothstep(0.,.04,1.-t);
      fade*=1.-smoothstep(t,t+.035,cursor);
      float a=fract(t*8.-clock*3.7);
      float ridge=a+.47*v+.085*sin(v*3.14159);
      float width=.11*(1.-v*v)+.012;
      float blade=1.-smoothstep(width*.66,width+.015,abs(ridge-.82));
      float plumes=1.-smoothstep(.012,.047,abs(ridge-.55));
      float pulse=pow(max(0.,1.-abs(t-fract(clock*1.6))*3.),2.);
      float sparks=step(.73,cos(t*298.-clock*21.))*(1.-smoothstep(.016,.09,abs(v-.59-.34*sin(t*102.+clock*8.))));
      float wake=pow(1.-v,5.)*(1.-smoothstep(.12,.83,a));
      float feather=blade+.77*plumes*(1.-v)+sparks*.85+wake*.65;
      vec3 hot=mix(vec3(1.,.27,.065),vec3(1.,1.,.71),charge*.36+pulse*.38+(1.-v)*.26);
      vec3 c=mix(vec3(.64,.013,.21),hot,clamp(blade+sparks+wake,0.,1.));
      float aura=pow(1.-v,2.)*.48+.48*(1.-smoothstep(width,width+.17,abs(ridge-.82)));
      gl_FragColor=vec4(c,fade*min(1.,feather+aura));
    }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(strip, material)
  mesh.frustumCulled = false
  const dir = new T.Vector3()
  let last
  return (get, e) => {
    const b = e.sweep
    const m = get(b.open, mesh)
    if (b !== last) {
      last = b
      const size = b.radius * 0.047
      for (let i = 0; i <= divisions; i++) {
        sweepDirection(b, i / divisions, dir).multiplyScalar(b.radius)
        for (let row = 0; row < 2; row++) {
          const k = i + row * (divisions + 1)
          visible.setX(k, b.open[i])
          pos.setXYZ(k, dir.x, dir.y - size * (1.9 + row * 2), dir.z)
        }
      }
      pos.needsUpdate = visible.needsUpdate = true
    }
    m.position.copy(e.m)
    const u = material.uniforms
    u.clock.value = b.elapsed + sweepWindup
    u.cursor.value = Math.max(0, b.elapsed / b.duration)
    u.charge.value = Math.min(1, 1 + b.elapsed / sweepWindup)
  }
}
