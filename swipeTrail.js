import * as T from 'three'
import { swipeRig } from './swipeRig.js'

// Evaluate the last 68 ms analytically. With a fixed set of samples,
// low frame rates and rapid mouse turns leave the same curved marks.
export function swipeTrail() {
  const positions = [],
    indices = []
  const steps = 22
  for (let k = -1; k <= 1; k++) {
    for (let i = 0; i <= steps; i++) {
      const a = positions.length / 3
      for (const side of [-1, 1]) positions.push(k, i / steps, side)
      if (i < steps) indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { swing: { value: new T.Vector4() } },
    vertexShader: `
      ${swipeRig}
      uniform vec4 swing;
      varying vec3 v;
      void main(){
        float s=swing.x,k=position.x,f=position.y;
        float age=max(-.087,swing.y-.068*f);
        float hit=age>=0.?1.-4.*age:0.;
        float u=age>=0.?.27+age*2.92:.27*(1.+age/.087);
        float release=smoothstep(0.,.38,u);
        float weight=age>=0.?smoothstep(0.,.81,hit):1.;
        vec4 pose=vec4(s,1.-release,release*weight,smoothstep(.08,.54,u)*weight);
        vec3 p=vec3(s*(1.006+k*.103),-1.001+abs(k)*.047,.719),n=vec3(0.);
        bendFangArm(p,n,s,pose,swing.z,0.,hit);
        p.y+=smoothstep(-.4,.69,p.y)*.038*sin(swing.z*1.6);
        p.z+=smoothstep(-.72,.56,p.y)*(.325*hit-swing.w*.127);
        vec4 c=modelViewMatrix*vec4(p,1.);
        float heat=smoothstep(-.08,-.035,age)*(1.-smoothstep(.043,.124,swing.y));
        float thickness=min(.042,max(0.,-c.z)*.043);
        c.x+=position.z*thickness*(1.-f*.83);
        v=vec3(position.z,f,heat*smoothstep(.32,.75,-c.z));
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader: `
      varying vec3 v;
      void main(){
        float edge=1.-abs(v.x);
        vec3 c=mix(vec3(1.,.026,.006),vec3(1.38,.71,.22),pow(max(edge,0.),3.));
        gl_FragColor=vec4(c,edge*v.z*(1.-v.y));
      }`,
  })
  material.forceSinglePass = true
  const model = new T.Mesh(geometry, material)
  model.frustumCulled = false
  function bind(renderer, scene, camera, geometry, mat) {
    const e = this.userData.actor
    const hit = e.strike > 0
    mat.uniforms.swing.value.set(
      hit ? e.swipeSide : -(e.swipeSide || 1),
      hit ? (1 - e.strike) * 0.25 : -e.swipeETA,
      e.stride,
      Math.max(0, e.flash / 0.085) ** 2,
    )
    mat.uniformsNeedUpdate = true
  }
  return (get, e, body) => {
    if (e.dazed > 0 || e.frozen > 0 || e.vault || !(e.swipeETA < 0.08 || e.age - e.lastSwipe < 0.124)) return
    const ribbon = get((e.ribbon ??= {}), model)
    ribbon.position.copy(body.position)
    ribbon.quaternion.copy(body.quaternion)
    ribbon.scale.copy(body.scale)
    ribbon.userData.actor = e
    ribbon.onBeforeRender = bind
  }
}
