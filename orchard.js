import * as T from 'three'
import { seed } from './seed.js'
import { elevation } from './layouts.js'
const { cos, sin, PI } = Math
const black = 0x201e37,
  facing = 0x574154,
  gold = 0xefaf56,
  bronze = 0x9b5938,
  cream = '#ffeabc'
const sides = [-1, 1]

// One instanced draw. A short pressure wave bends the fall as the
// player dashes through a cloud, without spawning any simulation actors.
export function petalFall(group, moving) {
  const geometry = new T.InstancedBufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, -1, -0.45, 0.14, -0.12, 0, -0.17, 0.23, 0.45, 0.14, -0.12, -0.39, 0.24, 0.62, 0, 0.11, 1, 0.39,
        0.24, 0.62,
      ],
      3,
    ),
  )
  geometry.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 4, 2, 5, 5, 2, 6, 6, 2, 3])
  const count = 248,
    rand = seed(4123),
    seeds = []
  for (let i = 0; i < count; i++) seeds.push(rand() * 2 * PI, 10 + rand() * 16, rand(), rand())
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  geometry.instanceCount = count
  const wave = new T.Vector4(0, 0, 0, -10)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, wave: { value: wave } },
    vertexShader: `
      attribute vec4 seed;
      uniform float time;
      uniform vec4 wave;
      varying vec4 tint;
      mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
      void main(){
        float u=fract(seed.z+time*(.063+.062*seed.w));
        float a=seed.x+u*.88;
        float beat=time*(1.9+seed.w*1.6)+seed.x*11.;
        vec3 p=vec3(cos(a)*seed.y,21.*(1.-u),sin(a)*seed.y);
        p.xz+=vec2(.88*cos(beat),.77*sin(.81*beat));
        vec3 delta=p-wave.xyz;
        float lift=clamp(time-wave.w-length(delta)*.039,0.,1.);
        float force=sin(lift*3.14159)*(1.-smoothstep(2.,11.,length(delta)));
        p+=force*(delta*.42+vec3(0.,2.46,0.));
        float d=distance(p+vec3(276.,0.,-234.),cameraPosition);
        float fade=smoothstep(.02,.14,u)*(1.-smoothstep(.88,1.,u))
          *smoothstep(1.7,5.7,d)*(1.-smoothstep(48.,78.,d));
        vec3 q=position*(.055+.112*seed.w);
        q.yz=spin(beat+force*5.)*q.yz;
        q.xz=spin(beat*.41)*q.xz;
        tint=vec4(mix(vec3(.58,.011,.078),vec3(1.,.51,.55),.45+.4*cos(beat)+.14*position.z),fade*.84);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q,1.);
      }`,
    fragmentShader: `varying vec4 tint;void main(){gl_FragColor=tint;}`,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(276, 0, -234)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 11, 0), 35)
  mesh.userData.release = () => {
    geometry.dispose()
    material.dispose()
  }
  group.add(mesh)
  let dash = false,
    last
  moving.push((_, g) => {
    if (last !== g) {
      wave.w = -10
      dash = false
      last = g
    }
    mesh.visible = g.p.distanceToSquared(mesh.position) < 105 ** 2
    material.uniforms.time.value = g.time
    if (mesh.visible && !dash && g.dashTime > 0) wave.set(g.p.x - 276, g.p.y, g.p.z + 234, g.time)
    dash = g.dashTime > 0
  })
}

// Fold each petal along its midrib. Three concentric whorls share a
// single small mesh, then join the static scenery in their own district.
function blossom() {
  const p = [],
    indices = []
  for (let row = 0; row < 3; row++) {
    const n = 8 - row * 2
    for (let i = 0; i < n; i++) {
      const a = (i * PI * 2) / n + row * 0.43
      const k = p.length / 3
      const point = (r, w, y) => p.push(cos(a) * r - sin(a) * w, y, sin(a) * r + cos(a) * w)
      const reach = 1 - 0.29 * row,
        h = 0.36 + 0.23 * row
      point(0.05, 0, 0)
      point(0.67 * reach, -0.32 + 0.054 * row, h * 0.76)
      point(0.78 * reach, 0, h * 0.48)
      point(0.67 * reach, 0.32 - 0.054 * row, h * 0.76)
      point(reach, 0, h)
      indices.push(k, k + 2, k + 1, k, k + 3, k + 2, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const bloom = blossom(),
  bud = new T.OctahedronGeometry()
const colors = [0xc71054, 0x990c54, 0xee165d, 0xda3383, 0x820035, 0xff6694, '#ff4384']

export function parterre(f, terrain) {
  const random = seed(391)
  for (const s of sides) {
    const point = (t, y, v = 0) => {
      const x = 234 + t * 24,
        z = -234 + s * (15 + 2.9 * t * t + v)
      return [x, elevation(terrain, x, z) + y, z]
    }
    f.finish(0.74)
    for (let i = 0; i < 24; i++) {
      const t = i / 24,
        u = (i + 1) / 24
      for (const q of sides) {
        f.rod(gold, point(t, 0.2, q * 0.56), point(u, 0.2, q * 0.56), 0.052, 0.052, 5)
        f.rod(bronze, point(t, -0.12, q * 0.56), point(t, 0.26, q * 0.56), 0.064, 0.05, 5)
      }
      f.rod(black, point(t, 0.12), point(u, 0.12), 0.51, 0.51, 7)
      if (i % 6 === 0) {
        f.rod(bronze, point(t, 0.12), point(t, 0.96), 0.17, 0.085, 6)
        f.rod(gold, point(t, 0.94), point(t, 1.1), 0.096, 0.227, 6)
        f.add(bud, cream, point(t, 1.28), [0.113, 0.26, 0.113])
      }
      f.finish(0.63)
      for (let j = 0; j < 5; j++) {
        const a = t + random() / 24,
          v = random() * 1.14 - 0.57
        const r = 0.32 + random() * 0.29,
          y = 0.38 + random() * 0.21 + 0.12 * sin(23 * a)
        f.add(bud, j % 2 ? 0x990c49 : 0x630935, point(a, y - 0.13, v), [r * 0.71, r * 0.46, r * 0.71])
        const c = j === 0 && i % 3 === 0 ? '#ff4774' : colors[Math.floor(random() * 6)]
        f.add(
          bloom,
          c,
          point(a, y, v),
          [r, r, r],
          [random() * 0.37, 0.49 + random() * 2.2, -0.25 + random() * 0.37],
        )
        if (j === 0) f.add(bud, 0xffb662, point(a, y + 0.23, v), [0.066, 0.16, 0.066])
      }
      f.finish(0.74)
    }
    f.finish(0)
  }
}

export function hangingGardens(batch) {
  const random = seed(4392)
  // Place the loggias on the existing wall thickness. No new supports
  // cross playable space at either terrace or in the lower lane.
  for (const east of [false, true]) {
    const count = east ? 5 : 6
    const base = east ? 25 : 15.36
    for (let j = 0; j < count; j++) {
      const offset = (j - (count - 1) * 0.5) * 9
      const at = (u, h, v = 0) =>
        east ? [353.3 - v, h, -233 + offset + u] : [276 + offset + u, h, -281.4 + v]
      const [x, , z] = at(0, 0)
      const f = batch(x, z)
      const ledge = base + (east ? 1.8 : 0)
      const crown = ledge + 12.4
      const box = (c, p, w, h, d) => f.box(c, p, east ? d : w, h, east ? w : d)
      f.finish(0.32)
      box(black, at(0, ledge - 0.7), 9.03, 1.71, 5.7)
      box(facing, at(0, ledge - 0.19), 9.05, 0.48, 6.16)
      box(gold, at(0, ledge + 0.12), 9.05, 0.13, 6.24)
      box(black, at(0, crown + 0.65), 9.04, 1.5, 3.8)
      box(gold, at(0, crown), 9.05, 0.19, 4.2)
      box(facing, at(0, crown + 1.6), 9.05, 0.65, 4.34)
      const rib = (s, k) => [
        at(4.5 * s, ledge, k),
        at(4.5 * s, ledge + 5.9, k),
        at(3.76 * s, crown - 3.35, k),
        at(0, crown - 0.2, k),
      ]
      if (east)
        for (const s of sides) {
          const path = [
            at(4.5 * s, 11, 1.51),
            at(4.5 * s, 19.5, 1.51),
            at(3.9 * s, 22.69, 1.51),
            at(0, ledge - 1.6, 1.51),
          ]
          f.arc(black, path, [1.34, 1.56, 1.41, 1.15], 12, 7)
          f.arc(
            gold,
            path.map(([x, y, z]) => [x - 1.37, y, z]),
            [0.13, 0.14, 0.12, 0.19],
            12,
            5,
          )
          f.arc(
            bronze,
            [at(4.5 * s, 11, 2.38), at(4.5 * s, 21, 2.38), at(2.42 * s, 24.45, 2.41), at(0, ledge - 1, 2.39)],
            [0.49, 0.53, 0.42, 0.27],
            12,
            6,
          )
        }
      for (const s of sides) {
        f.arc(facing, rib(s, 0), [1.1, 0.97, 0.78, 0.62], 14, 7)
        f.arc(black, rib(s, 0.84), [0.58, 0.53, 0.42, 0.49], 13, 6)
        f.finish(0.74)
        f.arc(gold, rib(s, 1.33), [0.13, 0.14, 0.21, 0.13], 14, 5)
        f.arc(
          bronze,
          [
            at(4.35 * s, ledge + 1, 1.37),
            at(3.46 * s, ledge + 5.9, 1.35),
            at(3.2 * s, crown - 4, 1.3),
            at(0, crown - 1, 1.28),
          ],
          [0.09, 0.12, 0.08, 0.19],
          11,
          5,
        )
        f.arc(
          gold,
          [
            at(3.3 * s, crown - 2.67, 1.58),
            at(2.38 * s, crown - 2.54, 1.59),
            at(1.38 * s, crown - 1.42, 1.58),
            at(1.02 * s, crown + 0.42, 1.6),
          ],
          [0.07, 0.15, 0.13, 0.087],
          8,
          5,
        )
        f.rod(gold, at(2.2 * s, crown + 1.91), at(2.2 * s, crown + 4.25), 0.21, 0, 6)
      }
      f.hoop(gold, at(0, crown - 1.52, 1.33), 0.78, 0.11, 0, east ? PI / 2 : 0, 0, 16)
      f.add(bud, cream, at(0, crown - 1.52, 1.34), [0.21, 0.56, 0.21])
      f.rod(bronze, at(0, crown - 2.26, 1.34), at(0, crown - 4.9, 1.34), 0.054, 0.04, 5)
      f.add(bud, '#ff86b4', at(0, crown - 5.22, 1.34), [0.29, 1, 0.29])
      for (const s of j === 0 ? sides : [1]) {
        const u = s * 4.5
        const height = crown + ((j + (s < 0 ? 1 : 0)) % 2 ? 9 : 15)
        if (s < 0 || j === count - 1) {
          f.rod(facing, at(u, ledge - 3), at(u, height - 5), 1.39, 1.04, 9)
          for (const y of [ledge + 3, crown - 1, height - 5])
            f.rod(gold, at(u, y - 0.38), at(u, y), 1.63, 1.43, 9)
        }
        f.rod(black, at(u, crown + 1), at(u, height - 3.8), 1.38, 0.85, 8)
        f.rod(bronze, at(u, height - 3.8), at(u, height + 1.8), 1.04, 0.02, 8)
        for (const t of sides) {
          f.rod(gold, at(u + t * 0.91, crown + 1, 1), at(u + t * 0.91, height - 1, 1), 0.18, 0, 5)
          f.rod(
            '#ff7994',
            at(u + t * 0.44, crown + 1.4, 0.89),
            at(u + t * 0.44, height - 4.2, 0.89),
            0.061,
            0.05,
            4,
          )
        }
        const overDoor = !east && Math.abs(x + u - 270) < 9
        f.rod(black, at(u, ledge - (overDoor ? 0.8 : 4.2), 2.38), at(u, ledge + 2.18, 2.38), 0.51, 0.87, 8)
        f.rod(gold, at(u, ledge + 2.18, 2.38), at(u, ledge + 3.46, 2.38), 0.92, 0.17, 8)
        f.add(bud, '#ff64a0', at(u, ledge + 3.8, 2.38), [0.44, 0.86, 0.44])
      }
      f.finish(0.2)
      box(black, at(0, ledge + 0.48, 2.11), 9.01, 0.92, 1.64)
      box(bronze, at(0, ledge + 1, 2.11), 9.02, 0.16, 1.9)
      for (let k = 0; k < 32; k++) {
        const u = (random() - 0.5) * 8.55,
          r = 0.32 + random() * 0.72
        const y = ledge + 0.94 + random() * 0.72 + 0.49 * cos(u * 1.6)
        const v = 1.89 + random() * 1.08
        f.add(bud, 0x59032d, at(u, y - 0.03, v), [r, r * 0.87, r])
        const flower = colors[Math.floor(random() * colors.length)],
          rot = [0.91, (east ? -PI / 2 : 0) + (random() - 0.5) * 1.8, 0]
        const draw = () => f.add(bloom, flower, at(u, y + 0.12, v + 0.28), [r, r, r], rot)
        if (k % 2 && r < 0.86) f.closeup(draw)
        else draw()
      }
      f.finish(0)
    }
  }
}

// Follow the transported frame around the trunk so each flute flows
// continuously from the basin through the bend and into a bough.
export function bough(f, points, phase) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const rows = 38,
    cols = 24
  const tube = new T.TubeGeometry(path, rows, 1, cols)
  const pos = tube.attributes.position
  const widths = [1.29, 2.31, 1.86, 1, 0.61, 0.09]
  const vertex = new T.Vector3()
  const pigments = []
  const ribbons = [[], [], []]
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      center = path.getPointAt(t)
    const u = t * 5,
      j = Math.min(4, Math.floor(u))
    const r = T.MathUtils.lerp(widths[j], widths[j + 1], u - j)
    const twist = phase + 1.5 * t + 0.12 * sin(10 * t + phase)
    for (let k = 0; k <= cols; k++) {
      const a = (2 * PI * k) / cols,
        idx = i * (cols + 1) + k
      const wave = cos(6 * (a - twist))
      const ridge = 0.5 + 0.5 * wave
      const radius = r * (0.99 + 0.091 * wave + 0.046 * sin(3 * a + phase + t * 6))
      vertex.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(radius).add(center)
      pos.setXYZ(idx, vertex.x, vertex.y, vertex.z)
      pigments.push(0.24 + 0.68 * ridge, 0.079 + 0.43 * ridge, 0.056 + 0.103 * ridge)
    }
    for (let l = 0; l < 3; l++) {
      const a = twist + (l * PI * 2) / 3
      ribbons[l].push(
        center
          .clone()
          .addScaledVector(tube.normals[i], -cos(a) * r * 1.087)
          .addScaledVector(tube.binormals[i], sin(a) * r * 1.087)
          .toArray(),
      )
    }
  }
  tube.setAttribute('pigment', new T.Float32BufferAttribute(pigments, 3))
  tube.computeVertexNormals()
  const n = tube.attributes.normal
  for (let j = 0; j <= rows; j++) {
    const k = j * (cols + 1)
    vertex
      .fromBufferAttribute(n, k)
      .add(new T.Vector3().fromBufferAttribute(n, k + cols))
      .normalize()
    for (const i of [k, k + cols]) n.setXYZ(i, vertex.x, vertex.y, vertex.z)
  }
  f.add(tube, bronze, [0, 0, 0])
  f.closeup(() => {
    for (const path of ribbons) f.arc(0xffcc79, path, [0.046, 0.078, 0.079, 0.047, 0.03, 0.008], 32, 5)
  })
}
