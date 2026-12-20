import * as T from 'three'
import { bankPosition } from './mantis.js'

// Only the Emberline sentry dives. Two tapered ribbons share one buffer
// and sample the same flight as the hitbox, even on a long render frame.
export function wingWake() {
  const n = 28,
    geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(4 * (n + 1) * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(4 * (n + 1) * 2), 2)
  const indices = []
  for (let i = 0; i <= n; i++)
    for (let j = 0; j < 4; j++) {
      const q = i * 4 + j
      uv.setXY(q, j % 2, i / n)
      if (i < n && !(j % 2)) indices.push(q, q + 1, q + 4, q + 1, q + 4, q + 5)
    }
  geometry.setAttribute('position', positions)
  geometry.setAttribute('uv', uv)
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 v;
      void main(){
        float x=abs(v.x*2.-1.);
        float core=1.-smoothstep(.06,.21+fwidth(x),x);
        float fringe=.52*(1.-smoothstep(0.,1.,x));
        float a=(1.-v.y)*smoothstep(0.,.09,v.y);
        gl_FragColor=vec4(vec3(.06,1.1,.81)*fringe+vec3(.69,1.,.98)*core,a);
      }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  const p = new T.Vector3(),
    prev = new T.Vector3(),
    side = new T.Vector3(),
    eye = new T.Vector3(),
    v = new T.Vector3()
  return (get, a, camera) => {
    if (a.t < 0.06 || a.t >= 1) return
    get(a.trail, mesh)
    const fade = Math.min(1, (1 - a.t) * 7, a.t * 6)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        t = a.t - u * Math.min(a.t - 0.001, 0.27)
      bankPosition(a, t, p)
      bankPosition(a, t - 0.001, prev)
      const width = 0.235 * (1 - 0.65 * u)
      const spread = 0.48 + 0.83 * u + 0.17 * Math.sin(16 * t)
      eye.subVectors(camera, p)
      side.crossVectors(prev.sub(p), eye).normalize()
      for (let j = 0; j < 4; j++) {
        const s = j < 2 ? -1 : 1
        v.copy(p).addScaledVector(side, s * fade * (spread + (j % 2 ? width : -width)))
        positions.setXYZ(i * 4 + j, v.x, v.y, v.z)
      }
    }
    positions.needsUpdate = true
  }
}
