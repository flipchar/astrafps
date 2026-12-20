import * as T from 'three'
import { seed } from './art.js'
// Edge-aware resolve and quarter-resolution highlight diffusion.
const color = new T.WebGLRenderTarget(1, 1)
const bright = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const uniforms = {
  frame: { value: color.texture },
  glare: { value: bright.texture },
  px: { value: new T.Vector2() },
}
function pass(main) {
  return new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: 'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 coord;uniform sampler2D frame,glare;uniform vec2 px;
 float luma(vec3 x){return dot(x,vec3(.299,.587,.114));}
 void main(){${main}}`,
    }),
  )
}
const highlights = pass(`
 vec3 sum=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
 vec3 s=texture2D(frame,coord+vec2(float(x),float(y))*px*1.54).rgb;
 sum+=s*smoothstep(.57,.98,max(max(s.r,s.g),s.b))*(.4+luma(s));
 }
 gl_FragColor=vec4(sum/9.,1.);`)
const grade = pass(`
 vec3 a=texture2D(frame,coord).rgb;
 vec3 n=texture2D(frame,coord+vec2(0.,px.y)).rgb;
 vec3 s=texture2D(frame,coord-vec2(0.,px.y)).rgb;
 vec3 e=texture2D(frame,coord+vec2(px.x,0.)).rgb;
 vec3 w=texture2D(frame,coord-vec2(px.x,0.)).rgb;
 vec2 slope=vec2(luma(n-s),luma(w-e));
 vec2 axis=slope/(length(slope)+.001)*px;
 a=mix(a,(texture2D(frame,coord+axis*.65).rgb+texture2D(frame,coord-axis*.65).rgb)*.5,smoothstep(.07,.28,length(slope))*.67);
 vec3 b=vec3(0.);
 for(int i=0;i<12;i++){
 float j=float(i);
 vec2 p=vec2(cos(j*2.4),sin(j*2.4))*px*(j*2.+2.);
 b+=texture2D(glare,coord+p).rgb;
 }
 a+=b*.023;
 a=(a-.26)*1.102+.242;
 a+=vec3(.012,.012,.022);
 a*=1.-.48*dot(coord-.5,coord-.5);
 a+=.021*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 gl_FragColor=vec4(a,1.);`)
export function compose(renderer, draw) {
  const w = renderer.domElement.width,
    h = renderer.domElement.height
  color.setSize(w, h)
  bright.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
  uniforms.px.value.set(1 / w, 1 / h)
  renderer.setRenderTarget(color)
  draw()
  renderer.setRenderTarget(bright)
  renderer.render(highlights, cam)
  renderer.setRenderTarget(null)
  renderer.render(grade, cam)
}
export function vapour(scene, map) {
  const rng = seed(814)
  const cloud = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  let pts = []
  for (let j = 0; j < 90; j++) {
    let a = j * 2.399,
      r = 29 + rng() * 27
    pts.push(Math.sin(a) * r, rng() * 5, Math.cos(a) * r, 5 + rng() * 12)
  }
  cloud.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(pts), 4))
  cloud.instanceCount = 90
  const uniforms = { ice: { value: 0 }, field: { value: map }, time: { value: 0 } }
  let mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
 uniform float time;
 attribute vec4 origin;
 varying vec2 uv0;varying float id;
 void main(){
 uv0=uv;id=origin.z;
 vec4 v=modelViewMatrix*vec4(origin.xyz,1.);
 v.xy+=position.xy*origin.w*vec2(1.63,.69)+vec2(sin(origin.x+time*.19)*1.75,cos(time*.38+id));
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `
 uniform float time,ice;uniform sampler2D field;varying vec2 uv0;varying float id;
 void main(){
 vec3 g=texture2D(field,uv0*.77+vec2(id,-time*.022)).rgb;
 float alpha=smoothstep(.0,.44,.49-distance(uv0,vec2(.5)));
 gl_FragColor=vec4(mix(mix(vec3(.48,.324,.26),vec3(1.,.75,.55),g.g),vec3(.39,.66,.97),ice),alpha*(g.r*.48+g.g*.27));
 }`,
  })
  let m = new T.Mesh(cloud, mat)
  m.frustumCulled = false
  scene.add(m)
  return (t, k) => {
    uniforms.time.value = t
    uniforms.ice.value = k >= 6 ? 1 : 0
  }
}
