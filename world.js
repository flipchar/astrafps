import { blueprint } from './atlas.js'
import { meridian } from './meridian.js'
import { sunGate } from './sunGate.js'
import { sentinels } from './sentinels.js'
import { organLoft } from './organLoft.js'
import { glacier } from './glacier.js'
import { chapel, foundry, gardens, crucible } from './districts.js'
import * as T from 'three'
import { seed, PI, sin, cos, glow } from './art.js'
import { forge } from './forge.js'
import { stone, paving, flames } from './finish.js'
import { geometry, elevation, COURT_SCALE, archHeight } from './layouts.js'
export const stages = [
  'Cinder Gate',
  'The Foundry',
  'Split Chapel',
  'Slag Gardens',
  'The Crucible',
  'Throne of Ash',
  'Rib Crossing',
  'The Belfry',
  'Winter Crown',
  'Sunken Meridian',
]
const ash = 0x535160,
  stoneGrey = 0x69636a,
  iron = 0x302d36,
  bronze = 0xad7851,
  light = '#ffb456'
function standard() {
  let c = document.createElement('canvas')
  c.width = 256
  c.height = 768
  let d = c.getContext('2d'),
    rng = seed(3)
  d.fillStyle = '#9e1319'
  d.fillRect(0, 0, 256, 768)
  d.strokeStyle = '#ffbd68'
  d.lineWidth = 4
  for (let x of [10, 23, 233, 246]) d.strokeRect(x, 0, 1, 768)
  d.translate(128, 287)
  for (let r of [56, 70, 78]) {
    d.beginPath()
    d.arc(0, 0, r, 0, PI * 2)
    d.stroke()
  }
  for (let i = 0; i < 8; i++) {
    d.beginPath()
    d.moveTo(-14, 0)
    d.lineTo(0, i % 4 === 0 ? -194 : -92)
    d.lineTo(14, 0)
    d.stroke()
    d.rotate(PI / 4)
  }
  d.resetTransform()
  for (let x = 0; x < 256; x++) {
    d.fillStyle = 'rgba(20,4,0,' + (0.34 + 0.22 * cos(x * 0.12) + 0.13 * sin(x * 0.195) + 0.08 * rng()) + ')'
    d.fillRect(x, 0, 1, 768)
    d.clearRect(
      x,
      610 + sin(x * 0.07) * 43 + cos(x * 0.27) * 16 + Math.abs(x - 128) * 0.72 - rng() * 40,
      1,
      240,
    )
    if (rng() < 0.04) d.clearRect(x, 440 + rng() * 110, 2, 350)
  }
  let map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { cloth: { value: map }, time: stone.uniforms.clock },
    vertexShader: `
    uniform float time;
    varying vec2 tc;
    varying float fold;
    void main(){
      tc=uv;
      float w=1.-uv.y;
      float angle=uv.x*13.+uv.y*4.+time*2.7+modelMatrix[3].x;
      vec3 p=position;
      p.z+=w*(.36*sin(angle)+.68*cos(w*5.-time*2.1));
      p.x+=w*.46*sin(w*5.+time*1.72);
      p.y+=w*.18*sin(angle);
      fold=sin(angle)*w;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    uniform sampler2D cloth;
    varying vec2 tc;
    varying float fold;
    void main(){
      vec4 c=texture2D(cloth,tc);
      if(c.a<.49)discard;
      vec3 fabric=pow(c.rgb,vec3(.62))*(1.18+.34*fold);
      fabric+=vec3(.18,.046,.006)*(1.-tc.y);
      gl_FragColor=vec4(fabric,1.);
    }`,
  })
}
const fabric = standard()
const bannerGeo = new T.PlaneGeometry(3, 9, 24, 16)
let bp = bannerGeo.attributes.position
for (let i = 0; i < bp.count; i++) {
  let x = bp.getX(i),
    y = bp.getY(i)
  bp.setXYZ(
    i,
    x - (4.5 - y) * 0.12,
    y,
    Math.min(1, (4.5 - y) * 0.77) * (0.181 * sin(x * 5 + y * 0.3) + 0.46 * cos(y * 0.58)),
  )
}
export function arena(k) {
  const layout = k === 9 ? blueprint() : geometry(k, 1)
  const { blocks, pads, terrain, spans } = layout,
    group = new T.Group(),
    rand = seed(42 + k)
  const floor = paving(blocks.filter(b=>!b.organWall && !b.mill && !b.transept), k === 9, k === 9 ? 1 : COURT_SCALE,k===1,k===2)
  function court(gate, extra) {
    group.scale.set(COURT_SCALE, 1, COURT_SCALE)
    gate.scale.x = 1 / COURT_SCALE
    for (const o of group.children) {
      if (o === gate || o === floor || extra.keys?.includes(o)) continue
      if (o.isSprite) {
        o.position.y = archHeight(o.position.y)
        continue
      }
      if (o.geometry === bannerGeo) {
        o.position.y = archHeight(o.position.y + 3.74) - 3.74 * COURT_SCALE
        o.scale.y *= COURT_SCALE
        continue
      }
      // Animated wheels and stained-glass panels rotate about local origins.
      if (o.position.y !== 0) {
        if (o.geometry?.type === 'PlaneGeometry') {
          const h = archHeight(o.position.y * 2)
          o.scale.y *= h / (o.position.y * 2)
          o.position.y = h / 2
        } else {
          o.position.y = archHeight(o.position.y)
          o.scale.y *= COURT_SCALE
        }
        continue
      }
      const a = o.geometry?.attributes
      if (!a) continue
      const pos = a.origin || a.position
      for (let j = 0; j < pos.count; j++) pos.setY(j, archHeight(pos.getY(j)))
      if (!a.origin && a.normal) {
        for (let i = 0; i < pos.count; i++)
          if (pos.getY(i) <= 6.7) a.normal.setY(i, a.normal.getY(i) * COURT_SCALE)
      }
    }
    return { ...geometry(k), group, gate, floor, ...extra }
  }
  group.add(floor)
  const trim = [
      0xff6818, 0x3eebff, 0xd66aff, 0xafff49, 0xffa02a, 0xff3021, 0x71dcff, 0x958eff, 0x35ffee, 0xffac41,
    ][k],
    lit = '#' + trim.toString(16)
  const scenery = forge(stone)
  const { rod, arc, box, hoop, mesh, finish, add, oval, bevel } = scenery
  const stairs = []
  // Bevel courses follow the same five planes used for ballistics and locomotion.
  for (const { x, z, w, d, a, b, h } of terrain) {
    // Meridian is hundreds of metres across. Let each stair leave the
    // camera and reflected frusta independently. Keep the smaller arenas
    // on their existing single draw.
    const stair = k === 9 ? forge(stone, true) : scenery
    const { rod, box, add } = stair
    const deck = []
    function quad(l, r, u, v) {
      deck.push(...l, ...r, ...u, ...r, ...v, ...u)
    }
    const corner = (s, t, f, offset = 0) => [
      x + s * (w + (a - w) * f),
      h * f + offset,
      z + t * (d + (b - d) * f),
    ]
    quad(corner(-1, 1, 1), corner(1, 1, 1), corner(-1, -1, 1), corner(1, -1, 1))
    for (const s of [-1, 1]) {
      quad(corner(-s, s, 0), corner(s, s, 0), corner(-s, s, 1), corner(s, s, 1))
      quad(corner(s, s, 0), corner(s, -s, 0), corner(s, s, 1), corner(s, -s, 1))
      for (let t of [-1, 1]) {
        rod(bronze, corner(s, t, 0), corner(s, t, 1), 0.067)
        rod(lit, corner(s, t, 0, 0.063), corner(s, t, 1, 0.063), 0.022)
      }
      for (let j = 1; j <= 14; j++) {
        const f = j / 14
        for (let axis = 0; axis < 2; axis++) {
          const start = axis ? corner(-1, s, f) : corner(s, -1, f)
          const end = axis ? corner(1, s, f) : corner(s, 1, f)
          if (k >= 6) {
            const center = start.map((v, i) => (v + end[i]) / 2)
            center[1] -= 0.081
            const width = axis ? end[0] - start[0] : end[2] - start[2]
            box(iron, center, axis ? width : 0.23, 0.217, axis ? 0.23 : width)
            if (j % 2 === 0)
              rod(
                '#ffa944',
                [center[0] - 0.2, center[1] + 0.132, center[2]],
                [center[0] + 0.2, center[1] + 0.132, center[2]],
                0.025,
              )
          }
          rod(j === 14 ? bronze : iron, start, end, j === 14 ? 0.073 : 0.031, 0.031, 6)
          if (j % 3 === 0) {
            const m = axis ? 0 : 2
            start[m] += (end[m] - start[m]) * 0.43
            end[m] = start[m] + 0.72
            start[1] += 0.044
            end[1] += 0.044
            rod(lit, start, end, 0.019)
          }
        }
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(deck, 3))
    g.computeVertexNormals()
    add(g, 0x51474a, [0, 0, 0])
    if (k === 9) {
      const m = stair.mesh()
      m.name = 'Meridian stair'
      stairs.push(m)
      group.add(m)
    }
    if (k === 0 || k === 5) {
      const noise = seed(361 + x)
      for (let j = 0; j < 175; j++) {
        const s = j % 2 ? 1 : -1,
          f = noise()
        const X = x - Math.sign(x) * (w + (a - w) * f) + noise() * 0.78 - 0.39
        const Z = z + s * (d + (b - d) * f) + noise() * 0.68 - 0.34
        const Y = elevation(terrain, X, Z)
        const r = 0.052 + noise() ** 3 * 0.25
        rod(j % 3 ? iron : ash, [X, Y - r, Z], [X + noise() * 0.1, Y + r * 0.51, Z], r * 1.59, r * 0.75, 5)
      }
    }
  }
  if (k === 9) {
    const { gate, update } = sunGate(group)
    const city = meridian(group, layout, bannerGeo, fabric)
    const animate = (t, g, camera) => {
      for (const m of stairs) m.visible = m.geometry.boundingBox.distanceToPoint(camera.position) < 190
      city(t, g, camera)
      update(g)
    }
    return { ...layout, group, gate, animate, floor }
  }
  if (k >= 6) {
    group.add(mesh())
    const { animate, keys } = glacier(group, k, terrain, blocks, pads)
    return court(exitPortal(group), { animate, keys })
  }
  function pillar(x, z, h, w, rich = true) {
    rod(ash, [x, 0, z], [x, h, z], w, w * 0.81, 10)
    for (let y of rich ? [0.24, 0.63, h * 0.65, h - 0.42, h] : [0.25, h]) {
      rod(iron, [x, y - 0.19, z], [x, y + 0.19, z], w * 1.22, w * 1.08, 10)
      rod(bronze, [x, y + 0.19, z], [x, y + 0.26, z], w * 1.1, w * 1.13, 10)
    }
    if (!rich) return
    for (let j = 0; j < 4; j++) {
      let a = (j * PI) / 2,
        dx = cos(a),
        dz = sin(a)
      function at(u, y, v) {
        return [x + dx * u - dz * v, y, z + dz * u + dx * v]
      }
      let peak = Math.min(h * 0.83, w * 6)
      for (let s of [-1, 1]) {
        rod(iron, at(w, 1, w * 0.29 * s), at(w, peak * 0.71, w * 0.29 * s), w * 0.069)
        arc(
          bronze,
          [at(w, peak * 0.71, w * 0.29 * s), at(w, peak * 0.87, w * 0.23 * s), at(w, peak, 0)],
          [w * 0.062, w * 0.046],
          6,
          5,
        )
        rod(bronze, at(w * 1.04, 0.56, w * 0.21 * s), at(w * 1.04, peak * 0.78, w * 0.21 * s), w * 0.018)
      }
      if (h > 4) {
        rod(iron, at(w, 1, 0), at(w, peak * 0.81, 0), w * 0.21, w * 0.17)
        rod(lit, at(w * 1.191, peak * 0.43, 0), at(w * 1.16, peak * 0.81, 0), 0.032, 0.015)
        hoop(bronze, at(w * 1.109, peak * 0.375, 0), w * 0.212, 0.042, 0, PI / 2 - a, 0, 20)
      }
    }
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4,
        px = x + w * cos(a) * 0.89,
        pz = z + w * sin(a) * 0.89
      rod(j % 2 ? stoneGrey : iron, [px, 0.52, pz], [px, h, pz], w * 0.22, w * 0.14)
      rod(ash, [px, h, pz], [px, h + w * (1 + (j % 2)), pz], w * 0.21, 0)
    }
  }
  function spire(x, z, h, w, rich = false) {
    if (rich) pillar(x, z, h, w)
    else rod(iron, [x, -9, z], [x, h, z], w, w * 0.72, 6)
    rod(iron, [x, h, z], [x, h + w * 4.6, z], w * 0.92, 0, 8)
    for (let s of [-1, 1]) {
      let a = x + s * w * 0.56
      rod(ash, [a, h * 0.63, z], [a, h + w * 2.7, z], w * 0.24, 0, 5)
      rod(
        light,
        [x + w * 0.21 * s, h * 0.72, z + w * 0.9],
        [x + w * 0.21 * s, h * 0.92, z + w * 0.86],
        0.047,
        0.015,
        4,
      )
    }
  }
  function arch(x, z, r, y, rise, angle = 0, detail = true) {
    for (let side of [-1, 1]) {
      for (let l of detail ? [0, 1, 2] : [0]) {
        let q = r + l * r * 0.068
        let pts = []
        for (let j = 0; j < 6; j++) {
          let t = j / 5,
            u = q * (1 - t * t) * side
          pts.push([
            x + u * cos(angle),
            y + (rise + l * r * 0.071) * (t * 1.36 - 0.36 * t * t),
            z + u * sin(angle) + l * 0.085,
          ])
        }
        arc(l === 1 ? bronze : ash, pts, [q * 0.083, q * 0.057], 14, 6)
      }
    }
  }
  function flag(x, z, y, angle) {
    if (k === 1 || k === 3 || k === 4) return
    const m = new T.Mesh(bannerGeo, fabric)
    m.scale.set(0.84, 0.83, 1)
    m.position.set(x, y - 3.74, z)
    m.rotation.y = angle
    group.add(m)
    const dir = Math.sign(x) || 1
    const post = [x + dir * 1.74 * cos(angle), y, z - dir * 1.74 * sin(angle)]
    const anchor =
      Math.abs(x) < 13 ? [x - dir * 1.02, y - 0.95, z - 1.55] : [x + dir * 1.54, y - 1.11, z - 2.1]
    const top = [post[0], y + 0.55, post[2]]
    const support = [anchor[0], y + 0.46, anchor[2]]
    rod(iron, [anchor[0], 0, anchor[2]], support, 0.138)
    rod(bronze, support, top, 0.094)
    rod(bronze, support, [anchor[0], y + 1.13, anchor[2]], 0.19, 0)
    rod(bronze, post, [post[0], y + 0.77, post[2]], 0.145, 0)
    for (const s of [-1, 1]) {
      const q = [x + s * 1.69 * cos(angle), y, z - s * 1.69 * sin(angle)]
      oval(bronze, q, 0.128)
      rod(iron, top, q, 0.035)
    }
    rod(
      bronze,
      [x - 2 * cos(angle), y, z + 2 * sin(angle)],
      [x + 2 * cos(angle), y, z - 2 * sin(angle)],
      0.082,
    )
  }
  const fires = []
  function torch(x, z, y) {
    if (k === 3) return
    if (k === 2) {
      for (let j = 0; j < 14; j++) {
        let a = j * 2.399,
          r = 0.5 * rand(),
          X = x + cos(a) * r,
          Z = z + sin(a) * r,
          H = y + rand() * 0.65
        rod(0xe6984c, [X, y, Z], [X, H, Z], 0.051)
        rod('#ffb747', [X, H, Z], [X + 0.04, H + 0.15, Z], 0.042, 0)
      }
      glow(group, 0xff8244, x, y + 0.55, z, 3.8, 0.83)
    }
    fires.push(x, y + 1.23, z)
    rod(iron, [x, 0, z], [x, y, z], 0.41, 0.18)
    rod(bronze, [x, y - 0.49, z], [x, y, z], 0.22, 0.64)
    rod(iron, [x, y, z], [x, y + 0.15, z], 0.67)
    for (let i = 0; i < 10; i++) {
      let a = (i * PI) / 5,
        x1 = x + cos(a) * 0.36,
        z1 = z + sin(a) * 0.36
      rod(
        iron,
        [x1, y + 0.14, z1],
        [x + 0.71 * cos(a), y + 0.45 + rand() * 0.15, z + 0.71 * sin(a)],
        0.064,
        0,
        5,
      )
    }
    glow(group, trim, x, y + 0.63, z, 5.63, 0.98)
    glow(group, 0xffb03e, x, y + 0.49, z, 2, 1)
  }
  if (k !== 2) {
    // Distant city, long arcades, open horizon.
    for (let j = 0; j < 117; j++) {
      let a = j * 2.4,
        r = 64 + rand() * 65,
        h = 2 + rand() ** 3 * 37
      spire(sin(a) * r, cos(a) * r, h, 0.63 + rand() ** 2 * 2.39)
    }
    for (let s of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        let x = i * 15,
          z = s * 55
        spire(x, z, 11 + rand() * 18, 1.96)
        if (i < 4) arch(x + 7.5, z, 7.5, 6, 9, 0, false)
      }
      for (let z = -36; z <= 36; z += 12) {
        spire(39 * s, z, 7 + rand() * 14, 1.44)
        if (z < 36) arch(39 * s, z + 6, 6, 4, 7, PI / 2, false)
      }
      for (let z of [-24, 0, 24]) {
        spire(s * 24, z, 13 + rand() * 4, 1.45, true)
        arch(s * 24, z + 6, 6, 4, 7, PI / 2)
        pillar(s * 24, z + 12, 7, 0.83)
      }
      for (let v of [s]) {
        if (k !== 0 || v > 0) box(ash, [0, 0, 26 * v], 44, 1, 0.65)
        if(k!==1 || v<0) box(ash, [22.3 * v, 0, 0], 0.72, 1, 52)
      }
      spire(12 * s, -27, 34, 2.52, true)
      spire(16 * s, -28, 23, 1.55, true)
      spire(9.1 * s, -25, 17, 1.07, true)
      arch(25 * s, -29, 10.6, 8, 12.5)
      arch(25 * s, -29, 10.6, 2, 11)
      for (let j = 0; j < 7; j++) {
        let x = s * (15 + j * 3)
        pillar(x, -29, 22 - j * 1.21, 0.36, false)
        arch(x + 1.5 * s, -29, 1.5, 18 - j * 1.21, 2.1, 0, false)
      }
      for (let z of [-22, -9, 4, 17]) if(k!==1||s<0||Math.abs(z)>10) torch(21.3 * s, z, 2.2 + elevation(terrain, 21.3 * s, z))
      for (let z of [-21, 21]) flag(20 * s, z, 11, -s * 0.55)
      flag(s * 13.4, -23, 15, -s * 0.12)
      for (let z of [-24, -21]) torch((k === 0 ? 6.98 : 5.1) * s, z, 2.17)
      for (let j = 0; j < 165; j++) {
        let x = s * (18 + rand() * 4),
          z = rand() * 50 - 25,
          h = rand() ** 2 * 0.56
        if(k!==1 || s<0 || Math.abs(z)>11) rod(ash, [x, -0.06, z], [x + 0.13, h, z], 0.08 + h, 0.03 + h * 0.53, 5)
      }
    }
    arch(0, -26, 11.7, 14, 15)
    for (let s of [-1, 1]) {
      for (let j = 0; j < 20; j++) {
        let t = j / 20,
          x = 11.71 * (1 - t * t) * s,
          y = 14 + 15 * t * (1.36 - 0.36 * t)
        rod(bronze, [x, y, -25.34], [x + 1.66 * s * t, y + 1.7, -25.34], 0.156, 0.062)
        if (j % 3 === 0) rod(iron, [x, y + 0.77, -26], [x, y + 5.23 - j * 0.07, -26], 0.412, 0)
      }
      for (let z of [-17, 10]) {
        let x = 22 * s
        if (k===1 && s>0) continue
        for (let j = 0; j < 18; j++) {
          let p = z + j * 0.56,
            h = 1 + rand() * 2.68
          rod(iron, [x, 0, p], [x + rand() * 1.34, h, p], 0.96, 0.331, 6)
        }
      }
      for (let i = 0; i < 5; i++) {
        let x = ((k === 0 ? 7.7 : 5.57) + i * 1.23) * s,
          z = -30 - i * 4
        pillar(x, z, 2.1 + i * 0.7, 0.71, false)
        torch(x, z, 3.2 + i * 0.68)
      }
      for (let i = 0; i < 9; i++) {
        let x = (4.8 + i * 2.73) * s,
          z = -47 + rand() * 4
        spire(x, z, 4 + rand() * 12, 0.31 + rand() * 0.63)
      }
      for (let j = 0; j < 13; j++) {
        let z = -35 + j * 6
        if(k===1 && s>0 && z>=-18 && z<=13) continue
        for (let q = 0; q < 7; q++) {
          let X = (27 + rand() * 4) * s,
            Z = z + rand() * 5.6
          rod(iron, [X, -4, Z], [X + rand() * s * 2, 1.3 + rand() * 5.2, Z + 1], 2.2, 0.626 + rand(), 5)
        }
        spire(32 * s, z, 5 + rand() * 6, 0.59)
      }
    }

    if (k === 0) organLoft(scenery, spans)
    for (let j = 0; j < 19; j++) box(ash, [0, j * 0.24 - 0.19, (k === 0 ? -35 : -26) - j * 0.9], 13, 0.43, 1.03)
    for (let j = -4; j <= 4; j++) spire(j * 2.62, -66, 32 - 3 * Math.abs(j), 1.46)
  }
  const district = { group, rod, arc, box, hoop, rand, pillar, finish, torch, arch, flag, add, oval }
  let animate
  if (k === 1) animate = foundry(district)
  if (k === 2) animate=chapel(district)
  if (k === 3) gardens(district)
  if (k === 4) crucible(district)
  if (k === 0 || k === 5) {
    if (k === 0) sentinels(district)
    // Suspended astrolabe
    const y = k === 0 ? 16.2 : 13,
      z = -23.8
    finish(0.63)
    for (let r of [1.01, 2.84, 3.54, 4.52, 4.77]) hoop(bronze, [0, y, z], r, 0.098, 0, 0, 0, 72)
    for (let r of [1.13, 3, 4.39]) hoop(lit, [0, y, z], r, 0.041, 0, 0, 0, 72)
    for (let j = 0; j < 32; j++) {
      let a = (j * PI) / 16,
        dx = cos(a),
        dy = sin(a),
        tip = j % 4 === 0 ? 6.24 : 4.89
      rod(bronze, [dx * 4.52, y + dy * 4.52, z], [dx * tip, y + dy * tip, z], 0.21, 0)
      if (j % 4 === 0) {
        rod(bronze, [0, y, z], [dx * 5.2, y + dy * 5.2, z], 0.25, 0.056)
        rod(light, [0, y, z + 0.2], [dx * 4.56, y + dy * 4.56, z + 0.14], 0.053)
        hoop(bronze, [dx * 4.6, y + dy * 4.6, z + 0.21], 0.36, 0.097)
      }
    }
    for (let x of [-4, 0, 4])
      for (let j = 0; j < 28; j++)
        hoop(iron, [x, y + (x ? 2.45 : 4.75) + j * 0.34, z], 0.236, 0.05, 0, ((j % 2) * PI) / 2, 0, 10)
    glow(group, trim, 0, y, z + 0.51, 23, 0.85)
    glow(group, 0xff9132, 0, y, z + 0.67, 9, 1)
    glow(group, 0xffea8c, 0, y, z + 0.77, 3, 1)
  }
  finish(0.14)
  for (let { x, z, w, d, h, base, organWall,mill,transept } of blocks) {
    if (organWall||mill||transept) continue
    if (k === 3 && x === 0) continue
    for (let j = 0; j < 33; j++) {
      let a = j * 2.4,
        X = x + (w + 0.5 + rand()) * cos(a),
        Z = z + (d + 0.5 + rand()) * sin(a)
      let v = rand() ** 3 * 0.25 + 0.049
      rod(j % 3 ? iron : ash, [X, -0.083, Z], [X + 0.098, v, Z], v * 1.56, v * 0.74, 5)
    }
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        let X = x + s * (w - 0.29),
          Z = z + t * (d - 0.29)
        rod(iron, [X, 0, Z], [X, 0.56, Z], 0.65, 0.429, 8)
        rod(bronze, [X, 0.56, Z], [X, 0.6, Z], 0.431, 0.448, 8)
        if (h >= 4) {
          for (let j = 1; j < 5; j++)
            rod(
              j === 4 ? bronze : iron,
              [X, h * j * 0.193, Z],
              [X, h * j * 0.193 + 0.096, Z],
              0.428 - j * 0.029,
              0.413 - j * 0.029,
            )
        }
      }
    if (h - base >= 4) {
      pillar(x, z, h, Math.min(w, d) * 0.78)
      for (let s of [-1, 1])
        for (let b of [-1, 1]) {
          let X = x + s * (w - 0.29),
            Z = z + b * (d - 0.29)
          rod(ash, [X, 0, Z], [X, h + 0.15, Z], 0.42, 0.235)
          rod(bronze, [X, h - 0.29, Z], [X, h + 1.47, Z], 0.31, 0)
        }
      if (h >= 6 && z > 0 && (x < 0 || k === 0)) {
        flag(
          x + Math.sign(x) * (x < 0 ? 1.02 : 3.37),
          z + d + 0.05,
          h + (x < 0 ? 3.68 : 2.76),
          -0.61 * Math.sign(x),
        )
      }
      torch(x, z, h + 0.31)
      if (z > 0 && x !== 0) {
        torch(x + Math.sign(x) * (w - 0.41), z + d - 0.26, 2.79)
      }
    } else {
      const width = w * 2,
        depth = d * 2
      bevel(iron, [x, h * 0.5, z], width - 0.093, h, depth - 0.093, 0.159)
      for (let y of [base + 0.18, h - 0.221]) {
        bevel(stoneGrey, [x, y, z], width + 0.11, 0.293, depth + 0.11, 0.061)
        bevel(bronze, [x, y + 0.164, z], width + 0.1, 0.033, depth + 0.1, 0.014)
      }
      for (let s of [-1, 1]) {
        for (let l = 0; l < 5; l++) {
          const X = x + (l - 2) * w * 0.36
          rod(ash, [X, base + 0.213, z + s * d], [X, h - 0.29, z + s * d], 0.094)
          rod(lit, [X, base + 0.282, z + s * (d + 0.086)], [X, h - 0.36, z + s * (d + 0.086)], 0.023)
        }
        for (let t of [-1, 1]) {
          let X = x + s * (w - 0.083),
            Z = z + t * (d - 0.083)
          rod(ash, [X, 0.02, Z], [X, h, Z], 0.279, 0.196, 9)
          rod(bronze, [X, h - 0.206, Z], [X, h - 0.136, Z], 0.236)
        }
        if (k === 1) {
          const y = h - 0.87
          hoop(iron, [x, y, z + s * (d + 0.148)], 0.58, 0.133)
          hoop(bronze, [x, y, z + s * (d + 0.222)], 0.53, 0.042)
          rod(iron, [x, y, z + s * d], [x, y, z + s * (d + 0.316)], 0.231, 0.159, 7)
          for (let j = 0; j < 8; j++) {
            let a = j * PI * 0.25
            rod(
              bronze,
              [x, y, z + s * (d + 0.227)],
              [x + 0.67 * cos(a), y + 0.67 * sin(a), z + s * (d + 0.227)],
              0.036,
            )
          }
        }
      }
    }
  }
  if (k === 1)
    for (let s of [-1, 1])
      for (let j = 0; j < 3; j++) {
        let x = s * (13 + j)
        const height=s<0?11:8
        rod(iron, [x, height, -26], [x, height, 26], 0.47)
        for (let z = -24; z < 26; z += 4) hoop(lit, [x, height, z], 0.49, 0.045)
      }
  if (k === 2) {
    for (let s of [-1, 1]) {
      for (let z = -24; z < 25; z += 6) {
        if(z>=-6 && z<=6) continue
        pillar(s * 22.96, z, 14, 1.07)
        arch(s * 22.93, z + 3, 3, 7, 5, PI / 2)
        for (let j = 1; j <= 4; j++) if(Math.abs(z+j*1.21)>10.65)
          rod(
            j % 2 ? '#b37afd' : '#e83a96',
            [23.6 * s, 0.4, z + j * 1.21],
            [23.6 * s, 11.72 - Math.abs(2.5 - j) * 1.46, z + j * 1.21],
            0.52,
            0.23,
            5,
          )
      }
      for (let j = 0; j < 4; j++)
        rod(iron, [7 * s, 9 + j * 0.54, -22], [7 * s, 9 + j * 0.54, 22], 0.42 - j * 0.077)
    }
  }
  if (k === 2)
    for (let z of [0, 12]) {
      arch(0, z, 7, 8, 11)
      hoop(bronze, [0, 16, z], 1.13, 0.056)
    }
  if (k >= 4) {
    for (let j = 0; j < 5; j++)
      hoop(j % 2 ? lit : iron, [0, 11 + j * 0.48, 0], 8 + j * 0.8, j % 2 ? 0.09 : 0.4, PI / 2)
    for (let j = 0; j < 32; j++) {
      let a = (j * PI) / 16
      rod(bronze, [cos(a) * 11, 13, sin(a) * 11], [cos(a) * 14, 17 + (j % 2) * 4, sin(a) * 14], 0.73, 0)
    }
  }
  finish(0.85)
  for (let r of [3.7, 4.1, 5.5, 5.62]) hoop(bronze, [0, 0.004, 0], r, 0.024, PI / 2, 0, 0, 96)
  for (let j = 0; j < 16; j++) {
    let a = (j * PI) / 8
    for (let s of [-1, 1])
      rod(
        bronze,
        [cos(a + s * 0.26) * 3.69, 0.019, sin(a + s * 0.26) * 3.69],
        [cos(a) * 5.97, 0.019, sin(a) * 5.97],
        0.038,
        0.017,
      )
  }
  for (let { x, y, z } of pads) {
    for (let r of [0.88, 1.22, 1.49]) hoop('#46ffef', [x, y + 0.052, z], r, 0.043, PI / 2)
    glow(group, 0x33ffee, x, y + 0.21, z, 3)
  }
  for (const { x, z, w, d, h, bottom, organ,choir } of spans) {
    if (organ) continue
    const toward = Math.sign(x)
    bevel(iron, [x, (h + bottom) / 2, z], 2 * w, h - bottom, 2 * d, 0.083)
    for (let i = 0; i < 15; i++) {
      const X = x + ((i - 7) * w * 2) / 15
      bevel(i % 2 ? stoneGrey : ash, [X, h - 0.041, z], (w * 2) / 15 - 0.021, 0.118, d * 2 - 0.25, 0.031)
    }
    for (const s of [-1, 1]) {
      const Z = z + s * d
      for (const y of [bottom + 0.083, h - 0.03]) rod(bronze, [x - w, y, Z], [x + w, y, Z], 0.091)
      rod(choir?'#5decff':'#db84ff', [x - w, h - 0.21, Z], [x + w, h - 0.21, Z], 0.042)
      for (let j = 0; j < 2; j++) {
        const X = x + (j ? 1 : -1) * (w - 0.25)
        rod(bronze, [X, bottom - 0.37, Z], [X, h + 0.27, Z], 0.147, 0.101)
        for (let l = 0; l < 25; l++)
          hoop(iron, [X, h + 0.17 + l * 0.41, Z], 0.26, 0.051, 0, ((l % 2) * PI) / 2, 0, 9)
        glow(group, choir?0x48ceff:0xca4cff, X, h, Z, 2.1, 0.68)
      }
      for (let j = -4; j <= 4; j++) {
        const X = x + j
        arc(
          bronze,
          [
            [X - 0.5, bottom, Z],
            [X, bottom - 0.51, Z],
            [X + 0.5, bottom, Z],
          ],
          [0.071, 0.041, 0.071],
          6,
          5,
        )
        rod('#ffb771', [X, bottom - 0.42, Z], [X, bottom - 0.638, Z], 0.065, 0)
      }
      for (let j = 0; j < 3; j++) {
        const X = x - toward * (w - 1.6 - j * 0.72)
        rod('#e9b3ff', [X, h + 0.04, z + s * 0.82], [X - 0.48 * toward, h + 0.04, z], 0.033)
      }
    }
  }
  group.add(mesh(), flames(fires))
  const gate = exitPortal(group)
  return court(gate, { trim, animate })
}
function exitPortal(group) {
  let gate = new T.Group()
  for (let j = 0; j < 3; j++)
    gate.add(
      new T.Mesh(
        new T.TorusGeometry(2.4 + j * 0.27, 0.056, 6, 64),
        new T.MeshBasicMaterial({ color: 0x53ffbd }),
      ),
    )
  gate.position.set(0, 2.55, -23.6)
  glow(gate, 0x26ffbc, 0, 0, 0, 12, 1)
  gate.visible = false
  group.add(gate)
  gate.userData.release = () =>
    gate.children
      .filter((m) => m.isMesh)
      .forEach((m) => {
        m.geometry.dispose()
        m.material.dispose()
      })
  return gate
}
