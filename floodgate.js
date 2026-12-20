import * as T from 'three'
import { PI, sin, cos } from './art.js'

const gilt = 0xe6a447,
  bronze = 0x87512a,
  dark = 0x132437,
  ivory = 0xf2d6ae
const sides = [-1, 1]

// Suspend a pair of enamel signs over the two routes. The relief remains
// readable while the lit face follows the actual supply's respawn timer.
function emblem(group, batch, moving, high) {
  const [x, y, z] = high ? [-321.23, 9.4, -286] : [-294, 12.52, -312]
  const f = batch(x, z)
  const p = (u, v, d = 0) => (high ? [x + d, y + v, z - u] : [x + u, y + v, z + d])
  f.finish(0.63)
  if (high) {
    for (const s of sides) {
      f.arc(
        bronze,
        [p(10, -2, s * 0.32), p(9, 2, s * 0.32), p(5, 5, s * 0.32), p(1, 4, s * 0.32), p(0, 2.4, s * 0.32)],
        [0.48, 0.21, 0.18, 0.12, 0.19],
        21,
        8,
      )
      f.arc(
        gilt,
        [p(10, 6, s * 0.32), p(8, 5, s * 0.32), p(5, 5, s * 0.32), p(3, 3, s * 0.32)],
        [0.22, 0.095, 0.15, 0.036],
        14,
        6,
      )
    }
  } else {
    for (const s of sides) f.rod(bronze, p(s * 0.77, 2.23), p(s * 0.77, 3.64), 0.076)
  }
  f.rod(dark, p(0, 0, -0.52), p(0, 0, 0.49), 2.29, 2.29, 48)
  for (const s of sides) {
    for (const [r, w, c] of [
      [2.28, 0.14, gilt],
      [2.04, 0.046, bronze],
      [2.57, 0.052, gilt],
    ])
      f.hoop(c, p(0, 0, 0.49 * s), r, w, 0, high ? PI / 2 : 0)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      f.rod(
        gilt,
        p(2.3 * cos(a), 2.3 * sin(a), 0.51 * s),
        p(2.59 * cos(a), 2.59 * sin(a), 0.51 * s),
        0.079,
        0.024,
        5,
      )
    }
    for (let i = 0; i < 5; i++) {
      const u = 2.12 - 0.13 * i,
        v = 1.38 - 0.63 * i
      f.arc(
        i % 2 ? bronze : ivory,
        [
          p(s * u, v),
          p(s * 3.22, v + 0.51),
          p(s * 4.68, v + 1.24),
          p(s * (6.55 - i * 0.46), v + 2.9 - i * 0.21),
        ],
        [0.19, 0.41, 0.29, 0.012],
        13,
        7,
      )
    }
    f.arc(gilt, [p(0, -2.36), p(s * 0.5, -2.77), p(s * 0.19, -3.26), p(0, -3.76)], [0.14, 0.095, 0.07, 0.02])
  }
  f.finish(0)
  const face = new T.Mesh(
    new T.PlaneGeometry(3.82, 3.82),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { lit: { value: 1 }, shield: { value: high } },
      vertexShader: `varying vec2 tile;void main(){
      tile=uv*2.-1.;vec3 p=position;p.z=sign(dot(cameraPosition-modelMatrix[3].xyz,modelMatrix[2].xyz))*.54;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
      fragmentShader: `varying vec2 tile;uniform float lit;uniform bool shield;
    void main(){
      float x=abs(tile.x),y=tile.y;
      float d;
      if(shield){
        float u=x+.81*pow(max(0.,-y-.08),2.);
        d=max(max(abs(u-.46)-.112,abs(y)-.77),y-.75+x*.41);
        d=min(d,max(x-.55,abs(y-.69+.41*x)-.1));
        d=min(d,max(x-.12,abs(y-.04)-.29));
      }else{
        float u=abs(x-step(.23,x)*.46);
        float k=y+.24*step(.23,x);
        d=max(u-.156,max(-k-.39,k-.65+max(0.,u-.046)*2.1));
        d=min(d,max(u-.179,abs(k+.53)-.061));
      }
      float line=1.-smoothstep(-.012,.012,d);
      float halo=exp(-6.*max(d,0.));
      vec3 c=shield?vec3(.11,.91,1.):vec3(1.,.51,.062);
      gl_FragColor=vec4(c*(.23*halo+line),lit);
    }`,
    }),
  )
  face.position.set(x, y, z)
  face.rotation.y = high ? PI / 2 : 0
  face.name = high ? 'Gallery armor' : 'Floodgate ammo'
  group.add(face)
  let items, item
  moving.push((t, g) => {
    face.visible = g.p.distanceToSquared(face.position) < 135 ** 2
    if (!face.visible) return
    if (items !== g.loot) {
      items = g.loot
      item = items.find((l) => l.pos.x === (high ? -336 : x) && l.pos.z === (high ? -324 : -312) && !l.drop)
    }
    face.material.uniforms.lit.value = item && item.wait <= 0 ? 0.94 + 0.06 * sin(t * 4) : 0.15
  })
  face.userData.release = () => {
    face.geometry.dispose()
    face.material.dispose()
  }
}

export function floodgate(group, batch, moving) {
  for (const high of [false, true]) emblem(group, batch, moving, high)
  for (const z of [-304, -312, -320]) {
    const f = batch(-294, z)
    f.finish(0.51)
    for (const s of sides) {
      const p = (u, h, d = 0) => [-294 + s * u, h, z + d]
      for (const d of [-0.54, 0, 0.54]) {
        const path = [p(9.49, -0.5, d), p(9.47, 6, d), p(8.43, 11, d), p(5.41, 14, d), p(0, 16.3, d)]
        f.arc(
          d ? gilt : ivory,
          path,
          d ? [0.064, 0.09, 0.16, 0.13, 0.06] : [0.45, 0.46, 0.54, 0.39, 0.19],
          22,
          8,
        )
      }
      f.arc(bronze, [p(9.55, 6), p(8.37, 12), p(6.7, 16.85), p(5.27, 19.1)], [0.39, 0.47, 0.29, 0.012], 14, 8)
      for (let j = 0; j < 7; j++) {
        const u = 0.78 + j * 1.12,
          h = 16.09 - u * 0.4 - u * u * 0.019
        f.rod(bronze, p(u, h), p(u, h - 1.42), 0.235, 0.16, 8)
        f.rod('#ff9727', p(u, h - 1.42), p(u, h - 2.27 + 0.54 * sin(j)), 0.136, 0.01, 8)
      }
      if (z !== -304)
        f.arc(
          gilt,
          [p(8.96, 9), p(7.21, 12, 2), p(5.12, 15, 4), p(0, 16.25, 8)],
          [0.17, 0.23, 0.12, 0.038],
          18,
          7,
        )
    }
    f.finish(0)
  }
}
