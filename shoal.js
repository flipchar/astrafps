import * as T from 'three'
import { elevation } from './layouts.js'

// Keep the shoal inside the gap between the last two ribs, then
// swing out around the final pier to the medicine on the west bank.
export const shoalPath = new T.CatmullRomCurve3(
  [
    [-222, -252],
    [-237, -252],
    [-248, -253],
    [-256, -256],
    [-265, -262],
    [-270, -268],
    [-274, -275],
    [-281, -280],
    [-288, -282],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
)

function ammonite(f) {
  const { sin, cos, PI } = Math
  const point = (u, y, d) => [-261 + d, 8.65 + y, -252 - u]
  const shell = (a, theta = 0, lift = 0) => {
    const r = 1.86 * Math.exp(-0.145 * a)
    const t = a - PI * 0.48
    const width = r * 0.464 + lift
    return point(
      (r + width * sin(theta)) * cos(t),
      (r + width * sin(theta)) * sin(t),
      0.51 + width * cos(theta),
    )
  }
  const spine = [],
    widths = []
  f.finish(0.45)
  f.rod(0x102032, point(0, 0, 0.03), point(0, 0, 0.31), 2.95, 2.95, 48)
  for (const [r, c, w] of [
    [2.88, 0xb88037, 0.12],
    [2.68, '#45e8ff', 0.032],
    [2.55, 0xd18d37, 0.047],
  ])
    f.hoop(c, point(0, 0, 0.33), r, w, 0, PI / 2, 0, 48)
  for (let i = 0; i <= 100; i++) {
    const a = i * 0.14
    spine.push(shell(a, 0, -0.464 * 1.86 * Math.exp(-0.145 * a)))
    widths.push(0.464 * 1.86 * Math.exp(-0.145 * a))
  }
  f.arc(0xe4c49e, spine, widths, 172, 12, 0.006)
  for (let i = 0; i < 53; i++) {
    const a = i * 0.24
    const ridge = [],
      radii = []
    for (let j = -4; j <= 4; j++) {
      const theta = j * 0.38
      ridge.push(shell(a + 0.078 * cos(theta * 2), theta, 0.007))
      radii.push((0.043 + 0.013 * cos(theta)) * Math.exp(-a * 0.135))
    }
    f.arc(i % 4 === 0 ? 0xebac46 : 0x9b5135, ridge, radii, 10, 5)
    if (i % 4 === 0) f.oval('#3bfbee', shell(a + 0.078, 0, 0.036), 0.059, 0.063, 0.062)
  }
  f.oval('#75fffb', point(0, 0, 0.52), 0.16, 0.19, 0.19)
  for (const sign of [-1, 1]) {
    const p = (u, v) => point(u * sign, v, 0.34)
    f.arc(
      0xd29957,
      [p(2.94, 4.24), p(2.53, 3.83), p(1, 3.29), p(0.18, 3), p(0, 2.9)],
      [0.034, 0.095, 0.07, 0.17, 0.12],
    )
    f.arc(0xc68a41, [p(2.95, -1.62), p(2.46, -3.1), p(1.09, -4.2), p(0, -5.7)], [0.11, 0.082, 0.17, 0.012])
    for (let i = 0; i < 4; i++) {
      const u = 0.33 + i * 0.55
      f.rod(0x9d5425, p(u, -2.16), p(u, -4.84 + i * 0.43), 0.061, 0.026)
      f.oval('#32fbf3', p(u, -4.84 + i * 0.43), 0.082, 0.27, 0.078)
    }
  }
  f.finish(0)
}

export function shoal(group, moving, terrain, batch) {
  ammonite(batch(-261, -252))
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1, 24, 16))
  const n = 12
  const pose = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4)
  const drift = new T.InstancedBufferAttribute(new Float32Array(4 * n), 4)
  geometry.setAttribute('pose', pose)
  geometry.setAttribute('drift', drift)
  geometry.instanceCount = n
  const time = { value: 0 }
  const fish = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { time },
      vertexShader: `
      attribute vec4 pose,drift;
      uniform float time;
      varying vec2 tile;varying float alpha;
      void main(){
        float u=uv.x*2.-1.,w=abs(u),v=uv.y;
        tile=vec2(w,v);
        float beat=time*4.8+drift.z-2.7*w-.86*v;
        float wing=(.56*sin(beat)-.32)*w*w+.2*(1.-w)+.34*sin(beat*.5)*u+.29*v*(1.-w);
        float tail=pow(v,5.)*exp(-w*27.);
        float along=.54-.63*w*w-v*(1.07-1.06*w)-tail*1.41;
        vec2 forward=drift.xy;
        vec2 offset=forward*along+vec2(-forward.y,forward.x)*(u+.13*tail*sin(beat));
        vec3 p=pose.xyz+vec3(offset.x,wing-tail*.19,offset.y)*pose.w;
        alpha=drift.w*smoothstep(1.4,4.,distance(cameraPosition,p));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      varying vec2 tile;varying float alpha;
      void main(){
        float w=tile.x,v=tile.y;
        float line=exp(-19.*min(v,1.-v));
        float stripe=pow(.5+.5*cos(w*29.+v*3.),8.);
        float spot=length((tile-vec2(.38,.41))*vec2(1.,.72));
        float ring=exp(-102.*abs(spot-.11));
        vec3 c=vec3(.06,.81,.94)*(.44+.75*line+.23*stripe+exp(-w*9.));
        c+=vec3(1.,.64,.15)*(ring+smoothstep(.88,1.,w));
        gl_FragColor=vec4(c,.71*alpha);
      }`,
    }),
  )
  fish.frustumCulled = false
  fish.name = 'West bank shoal'
  group.add(fish)
  const p = new T.Vector3(),
    v = new T.Vector3()
  const length = shoalPath.getLength()
  let game, medicine
  moving.push((t, g) => {
    if (game !== g) {
      game = g
      medicine = g.loot.find((l) => l.type === 'hp' && l.pos.x === -288 && l.pos.z === -282 && !l.drop)
    }
    fish.visible =
      !!medicine && medicine.wait <= 0 && Math.abs(g.p.x + 255) < 97 && Math.abs(g.p.z + 264) < 73
    if (!fish.visible) return
    time.value = t
    for (let i = 0; i < n; i++) {
      const j = i % 4,
        phase = 2.4 * i
      const u = ((t * 11.8 + (Math.floor(i / 4) * length) / 3 + j * 2.7) % length) / length
      shoalPath.getPointAt(u, p)
      shoalPath.getTangentAt(u, v)
      const offset = 1.38 * Math.sin(phase + t * 1.84)
      p.x -= v.z * offset
      p.z += v.x * offset
      pose.setXYZW(
        i,
        p.x,
        elevation(terrain, p.x, p.z) + 1.85 + 0.61 * Math.cos(phase + t * 2.36),
        p.z,
        j === 3 ? 1.33 : 0.88,
      )
      drift.setXYZW(i, v.x, v.z, phase, Math.min(1, u * 19, (1 - u) * 19))
    }
    pose.needsUpdate = drift.needsUpdate = true
  })
  fish.userData.release = () => {
    geometry.dispose()
    fish.material.dispose()
  }
}
