import { forge } from './forge.js'
import * as T from 'three'
import { stone } from './finish.js'
import { PI, sin, cos } from './art.js'

const bronze = 0xac6731,
  gilt = 0xffc15b,
  slate = 0x143e49,
  night = 0x15192a,
  sea = 0x287a79,
  jade = '#25efda',
  fire = '#ff8d29',
  ivory = 0xffe6bc
const sides = [-1, 1]

// A pair of sea dragons in relief around a descending sun. The same
// three chevrons appear inverted on the takeoff face of the ship.
function seal(f, x, z, side) {
  const p = (u, y, v = 0.12) => [x + side * v, y, z + u]
  for (const [r, w, c] of [
    [2.74, 0.19, bronze],
    [2.46, 0.06, gilt],
    [1.84, 0.086, jade],
    [1.53, 0.1, bronze],
  ])
    f.hoop(c, p(0, 5.25, 0.25), r, w, 0, PI / 2)
  for (let i = 0; i < 28; i++) {
    const a = (PI * i) / 14
    f.rod(
      i % 2 ? bronze : gilt,
      p(1.95 * cos(a), 5.25 + 1.95 * sin(a), 0.28),
      p(2.41 * cos(a), 5.25 + 2.41 * sin(a), 0.28),
      0.129,
      0.032,
      5,
    )
  }
  for (const s of sides) {
    const a = (u, y, h) => p(s * u, y, h)
    for (let i = 0; i < 3; i++)
      f.rod(fire, a(1, 5.03 + i * 0.58, 0.32), a(0, 4.36 + i * 0.58, 0.32), 0.036, 0.138)
    f.arc(
      sea,
      [a(0.1, 17, 0.15), a(1.7, 14, 0.34), a(2.18, 11, 0.42), a(1.4, 9.3, 0.57), a(0.85, 8.35, 0.67)],
      [0.01, 0.23, 0.46, 0.54, 0.32],
      24,
      9,
      0.12,
    )
    for (let i = 0; i < 11; i++) {
      const u = i / 10,
        y = 9.36 + 4.81 * u,
        r = 1.47 + 0.73 * sin(u * PI * 0.91)
      f.arc(
        i % 2 ? bronze : gilt,
        [a(r - 0.17, y, 0.69), a(r + 0.27, y + 0.22, 0.78), a(r + 0.67, y + 0.97, 0.4)],
        [0.12, 0.16, 0.009],
        8,
        5,
      )
    }
    f.oval(slate, a(1.2, 8.91, 0.73), 0.59, 0.66, 0.65)
    f.oval(sea, a(0.78, 8.41, 0.84), 0.55, 0.37, 0.45)
    f.oval(fire, a(1.09, 8.95, 1.31), 0.103, 0.115, 0.203)
    f.arc(gilt, [a(0.71, 8.87, 1.23), a(1.22, 9.17, 1.32), a(1.92, 9.84, 0.89)], [0.05, 0.14, 0.006])
    f.rod(ivory, a(0.66, 8.24, 1.09), a(0.55, 7.77, 1.08), 0.141, 0.007)
    f.arc(gilt, [a(0.08, 0.27), a(2.3, 1.63), a(2.64, 2.4), a(1.83, 3.54)], [0.013, 0.11, 0.14, 0.025])
  }
}

export function breakwater(group, moving, map) {
  displacedWater(group, moving)
  for (const b of map.breakwater) {
    const f = forge(stone, true)
    const { x, z, w, d, height: h } = b
    f.finish(0.36)
    f.box(night, [x, h / 2, z], w * 2, h, d * 2)
    for (let i = 0; i < 6; i++) {
      const y = (i * h) / 6
      f.box(i % 2 ? slate : 0x234453, [x, y + h / 12, z], w * 2 + 0.06, h / 6 - 0.09, d * 2 + 0.06)
    }
    for (const s of sides) {
      for (let u = -w + 3; u < w; u += 6) {
        const X = x + u,
          Z = z + s * (d + 0.1)
        const p = (a, y, v = 0) => [X + a, y, Z + v * s]
        for (const t of sides) {
          const a = (r, y, v) => p(r * t, y, v)
          f.arc(
            bronze,
            [a(2.4, 0.15), a(2.3, h * 0.52), a(1.86, h * 0.71), a(0, h - 2)],
            [0.19, 0.27, 0.25, 0.108],
            16,
            7,
          )
          f.arc(
            jade,
            [a(2.14, 1.52), a(2.01, h * 0.5), a(1.6, h * 0.68), a(0, h - 2.67)],
            [0.014, 0.077, 0.068, 0.018],
            16,
            5,
          )
          for (let i = 0; i < 6; i++) {
            const y = 2 + i * 1.72
            f.arc(
              i % 2 ? gilt : sea,
              [a(0.04, y, 0.09), a(1.21, y + 1, 0.21), a(1.85, y + 2.5, 0.09)],
              [0.04, 0.21, 0.012],
              9,
              5,
            )
          }
        }
        f.rod(gilt, p(0, 2, 0.07), p(0, h - 2, 0.07), 0.13, 0.061)
        f.oval(fire, p(0, h * 0.66, 0.17), 0.25, 0.94, 0.18)
      }
      for (const y of [0.36, 1, h - 1.42, h - 0.53]) {
        f.box(bronze, [x, y, z + s * d], 2 * w, 0.22, 0.38)
        f.box(gilt, [x + s * w, y, z], 0.36, 0.15, 2 * d)
      }
      for (const q of sides) {
        const pt = (y) => [x + s * w, y, z + q * d]
        f.rod(sea, pt(0), pt(h), 0.39, 0.27, 10)
        f.rod(gilt, pt(h), pt(h + 2), 0.36, 0.01)
      }
    }
    if (x === -207) seal(f, x - w, z, -1)
    if (z === -342 || x === -195) seal(f, x + w, z, 1)
    const part = f.mesh()
    group.add(part)
    moving.push((t, g) => {
      part.visible = !b.open && Math.hypot(g.p.x - x, g.p.z - z) < 162
      part.position.y = b.h - h
    })
  }
}

// Two staggered bows of spray and the foamy seam between them. Drop
// the central jets early so the player can track the approaching guards.
function displacedWater(group, moving) {
  const geo = new T.InstancedBufferGeometry()
  const strips = []
  for (let i = 0; i < 6; i++)
    for (const [x, y] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [0, 1],
      [1, 0],
      [1, 1],
    ])
      strips.push(x - 0.5, (i + y) / 6, 0)
  geo.setAttribute('position', new T.Float32BufferAttribute(strips, 3))
  geo.instanceCount = 864
  const age = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: { age },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      uniform float age;varying vec4 foam;varying vec2 uvSpray;
      float hash(float n){return fract(sin(n*37.19)*8892.87);}
      void main(){
        float id=float(gl_InstanceID),u=fract(id*.618034);
        float speed=hash(id+7.),jitter=hash(id+4.);
        float side=mod(id,2.)<1.?1.:-1.;
        bool front=id<432.;
        float t=age-.36*hash(id+1.)-.18*u;
        if(t<0.||t>1.12){gl_Position=vec4(3.,3.,3.,1.);return;}
        float height=max(0.,t*(4.7+speed*8.6-12.5*t));
        float v=position.y;
        bool bead=mod(id,3.)<1.;
        uvSpray=vec2(2.*position.x,bead?2.*v-1.:v*v);
        float width=position.x*(bead?.032+.042*jitter:(.3+.38*jitter)*(1.-.94*v));
        float k=bead ? 1.05+.054*v : v;
        float surge=t*(2.+jitter*4.)*(.41+.38*k+.21*k*k);
        vec3 p;
        if(front){
          float z=-345.+side*6.*u;
          p=vec3((side>0.?-219.:-213.)-surge,.0,z+width);
          height*=.29+.72*u;
        }else{
          float x=(side>0.?-219.:-213.)+24.*u;
          p=vec3(x+width,.0,-345.+side*(6.+surge));
        }
        p.y=.02+height*k;
        float fade=smoothstep(.02,.23,height)*(1.-smoothstep(.15,.83,t));
        foam=vec4(mix(vec3(.026,.32,.49),vec3(.69,1.35,1.54),k*k),
                  fade*(bead?.94:.48)*(.38+.62*k));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `varying vec4 foam;varying vec2 uvSpray;
      void main(){
        float fade=1.-smoothstep(.04,1.,dot(uvSpray,uvSpray));
        gl_FragColor=vec4(foam.rgb,foam.a*fade);
      }`,
  })
  const surface = new T.Mesh(geo, mat)
  surface.frustumCulled = false
  surface.visible = false
  surface.userData.release = () => {
    geo.dispose()
    mat.dispose()
  }
  group.add(surface)
  moving.push((t, g) => {
    const start = g.journey.sinkAt
    surface.visible = start != null && g.time - start < 1.6
    if (surface.visible) age.value = g.time - start
  })
}
