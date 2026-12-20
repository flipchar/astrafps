import * as T from 'three'
import { forge, selectDetail } from './forge.js'
import { stone } from './finish.js'
import { PI, glow } from './art.js'
import { salvageColors } from './arsenal.js'

// Three filaments corkscrew from the drop into the lower edge of the view.
// The pickup is immediate. The visual follows the moving player during a dash.
export function drawSalvage(particles, pos, slot, g) {
  const right = new T.Vector3(pos.z - g.p.z, 0, g.p.x - pos.x).normalize()
  for (let strand = 0; strand < 3; strand++)
    for (let i = 0; i < 10; i++) {
      particles.push({
        origin: pos,
        right,
        p: new T.Vector3(),
        end: new T.Vector3(),
        born: g.time,
        phase: (strand * 2 * PI) / 3,
        lag: i * 0.027,
        c: strand === 2 ? '#ffebc1' : salvageColors[slot],
        width: (strand === 2 ? 0.013 : 0.032) * (1 - i * 0.085),
      })
    }
}
export function salvagePoint(out, a, p, u, yaw) {
  u = Math.max(0, Math.min(1, u))
  const theta = a.phase + u * 7
  const r = 0.22 * Math.sin(PI * u)
  out.lerpVectors(a.origin, p, u).addScaledVector(a.right, r * Math.cos(theta))
  out.x -= Math.sin(yaw) * 1.95 * u
  out.z -= Math.cos(yaw) * 1.95 * u
  out.y += r * (0.8 + Math.sin(theta)) - 1.22 * u
}
const brass = 0xd68d43,
  edge = 0xffd596,
  iron = 0x26243a,
  steel = 0x889cbb
const colors = { hp: '#ff2449', armor: '#3dffff', ammo: '#ffb324' }
const sides = [-1, 1]
function vial(f, c) {
  f.oval(0x700729, [0, -0.076, 0], 0.47, 0.454, 0.398)
  f.oval(c, [0, -0.05, 0], 0.445, 0.407, 0.434)
  for (const [h, r] of [
    [-0.48, 0.21],
    [-0.42, 0.3],
    [0.26, 0.32],
    [0.36, 0.213],
    [0.55, 0.235],
  ]) {
    f.hoop(brass, [0, h, 0], r, 0.038, PI / 2, 0, 0, 24)
  }
  f.rod(iron, [0, 0.25, 0], [0, 0.54, 0], 0.23, 0.2, 16)
  f.rod(0x944021, [0, 0.54, 0], [0, 0.662, 0], 0.166, 0.177, 12)
  f.rod(edge, [0, 0.59, 0], [0, 0.61, 0], 0.183, 0.187, 12)
  f.hoop(c, [0, 0.458, 0], 0.201, 0.036, PI / 2, 0, 0, 24)
  for (const s of sides) {
    const path = [
      [s * 0.124, -0.5, 0],
      [s * 0.463, -0.23, 0],
      [s * 0.483, 0.091, 0],
      [s * 0.202, 0.33, 0],
    ]
    f.arc(brass, path, [0.065, 0.038, 0.045, 0.072])
    f.arc(
      edge,
      [
        [s * 0.34, 0.23, 0],
        [s * 0.54, 0.47, 0],
        [s * 0.58, 0.35, 0],
        [s * 0.42, 0.072, 0],
      ],
      [0.05, 0.027, 0.039, 0.049],
    )
  }
  f.rod(iron, [0, -0.063, 0.31], [0, -0.063, 0.445], 0.34, 0.297, 24)
  f.hoop(edge, [0, -0.063, 0.446], 0.291, 0.021, 0, 0, 0, 24)
  for (const a of [0, PI / 2]) f.bevel('#ff6370', [0, -0.063, 0.461], 0.15, 0.452, 0.042, 0.016, 0, 0, a)
}
function aegis(f, c) {
  const shield = new T.Shape()
  shield.moveTo(0, 0.64)
  shield.quadraticCurveTo(0.26, 0.47, 0.56, 0.47)
  shield.bezierCurveTo(0.565, -0.21, 0.416, -0.39, 0, -0.68)
  shield.bezierCurveTo(-0.416, -0.39, -0.565, -0.21, -0.56, 0.47)
  shield.quadraticCurveTo(-0.26, 0.47, 0, 0.64)
  const body = new T.ExtrudeGeometry(shield, {
    depth: 0.087,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.03,
    curveSegments: 6,
  })
  for (const [r, z, color] of [
    [1, -0.12, steel],
    [0.91, 0, c],
    [0.8, 0.12, 0x114061],
  ])
    f.add(body, color, [0, 0, z], [r, r, 1])
  body.dispose()
  for (const s of sides) {
    f.arc(
      brass,
      [
        [0, 0.54, 0.24],
        [s * 0.21, 0.19, 0.24],
        [s * 0.14, -0.17, 0.24],
        [0, -0.49, 0.24],
      ],
      [0.028, 0.051, 0.035, 0.01],
    )
    f.rod(c, [0, 0.07, 0.29], [0, 0.07 + s * (s > 0 ? 0.36 : 0.47), 0.26], 0.147, 0, 5)
    for (let i = 0; i < 3; i++) {
      const x = 0.46 - i * 0.026,
        y = 0.38 - i * 0.21
      f.arc(
        i % 2 ? steel : brass,
        [
          [s * x, y - 0.17, 0],
          [s * (x + 0.175), y - 0.07, 0],
          [s * (0.864 - i * 0.093), y + 0.24, 0],
        ],
        [0.084, 0.097, 0.005],
        8,
        6,
      )
      f.rod(c, [s * x, y - 0.147, 0.068], [s * (0.798 - i * 0.093), y + 0.153, 0.062], 0.029, 0.01, 6)
    }
  }
}
function rack(f, c) {
  for (let i = -1; i <= 1; i++) {
    const k = Math.abs(i)
    const p = (y) => [i * (0.355 + y * 0.16), y - 0.104 * k, 0]
    f.rod(0xab5120, p(-0.406), p(0.273), 0.159, 0.151, 12)
    f.rod(c, p(-0.156), p(0.242), 0.165, 0.157, 12)
    f.rod(brass, p(0.26), p(0.41), 0.154, 0.114, 12)
    f.rod(edge, p(0.41), p(0.573), 0.114, 0.061, 12)
    f.rod(c, p(0.569), p(0.646), 0.066, 0, 12)
    for (const h of [-0.426, -0.363, 0.247]) f.rod(brass, p(h), p(h + 0.037), 0.177, 0.175, 12)
    f.rod('#fff6a2', p(-0.34), p(-0.282), 0.166, 0.166, 12)
  }
  f.bevel(iron, [0, -0.094, 0], 1.158, 0.205, 0.415, 0.059)
  for (const s of sides)
    f.rod(brass, [-0.54, -0.094 + s * 0.077, 0.196], [0.54, -0.094 + s * 0.077, 0.196], 0.018)
  for (let i = -1; i <= 1; i++)
    f.rod(c, [i * 0.203 - 0.04, -0.15, 0.218], [i * 0.203 + 0.04, -0.034, 0.218], 0.036)
}
function shells(f, c) {
  for (const s of sides) {
    const p = (y) => [s * (0.232 + y * 0.16), y, 0]
    for (const [y, h, r, color] of [
      [-0.51, 0.049, 0.246, edge],
      [-0.461, 0.21, 0.219, brass],
      [-0.251, 0.55, 0.204, 0xae2e12],
      [0.299, 0.078, 0.217, c],
      [0.377, 0.08, 0.2, brass],
    ])
      f.rod(color, p(y), p(y + h), r, r, 16)
    for (let i = -2; i <= 2; i++) {
      const q = (y) => [p(y)[0] + i * 0.073, y, Math.sqrt(0.204 ** 2 - (i * 0.073) ** 2)]
      f.rod(i % 2 ? 0x661913 : c, q(-0.197), q(0.248), 0.018)
    }
    f.rod(c, p(-0.418), p(-0.36), 0.223, 0.223, 16)
  }
  f.bevel(iron, [0, -0.071, 0.19], 0.965, 0.185, 0.133, 0.035)
  for (const s of sides) f.bevel(edge, [s * 0.234, -0.07, 0.27], 0.266, 0.048, 0.027, 0.01)
}
function capacitor(f, c) {
  f.rod(0x144257, [0, -0.4, 0], [0, 0.4, 0], 0.273, 0.273, 16)
  for (let i = -3; i <= 3; i++) f.hoop(c, [0, i * 0.104, 0], 0.275, 0.033, PI / 2, 0, 0, 18)
  for (const s of sides) {
    for (const [h, r, color] of [
      [0.389, 0.36, brass],
      [0.457, 0.308, iron],
      [0.517, 0.221, steel],
      [0.564, 0.15, c],
    ])
      f.rod(color, [0, s * h, 0], [0, s * (h + 0.068), 0], r, r * 0.94, 16)
    f.arc(
      brass,
      [
        [0.28 * s, -0.42, 0],
        [s * 0.46, -0.27, 0],
        [s * 0.46, 0.27, 0],
        [0.28 * s, 0.42, 0],
      ],
      [0.053, 0.042, 0.042, 0.053],
    )
  }
  f.bevel(iron, [0, 0, 0.285], 0.382, 0.711, 0.069, 0.032)
  for (const s of sides) f.rod(c, [s * 0.122, s * 0.305, 0.337], [-s * 0.119, 0, 0.337], 0.006, 0.082, 6)
  f.rod(c, [-0.12, 0, 0.337], [0.12, 0, 0.337], 0.05)
}
function warhead(f, c) {
  const y = (h) => [0, h, 0]
  for (const [a, b, r, t, color] of [
    [-0.61, -0.44, 0.2, 0.125, iron],
    [-0.44, -0.32, 0.161, 0.21, c],
    [-0.32, 0.143, 0.213, 0.256, iron],
    [0.143, 0.195, 0.264, 0.264, brass],
    [0.195, 0.296, 0.26, 0.243, c],
    [0.296, 0.36, 0.25, 0.226, iron],
    [0.36, 0.58, 0.227, 0.112, 0xa46794],
    [0.58, 0.652, 0.114, 0.066, edge],
    [0.652, 0.777, 0.069, 0, c],
  ])
    f.rod(color, y(a), y(b), r, t, 12)
  for (let i = 0; i < 8; i++) {
    const p = (r, h) => [Math.sin((i * PI) / 4) * r, h, Math.cos((i * PI) / 4) * r]
    f.rod(brass, p(0.235, 0.351), p(0.102, 0.62), 0.031, 0.012, 6)
    f.rod(i % 2 ? edge : c, p(0.198, -0.58), p(0.136, -0.45), 0.013, 0.018, 6)
  }
  for (const s of sides) {
    const fin = [
      [s * 0.18, 0.08, 0],
      [s * 0.322, -0.225, 0],
      [s * 0.487, -0.597, 0],
    ]
    f.arc(brass, fin, [0.06, 0.146, 0.017], 8, 5)
    f.arc(
      c,
      fin.map(([x, h]) => [x, h, 0.095]),
      [0.022, 0.058, 0.007],
      8,
      5,
    )
    f.arc(
      edge,
      [
        [s * 0.239, -0.086, 0],
        [s * 0.43, -0.118, 0],
        [s * 0.537, 0.13, 0],
      ],
      [0.05, 0.039, 0.003],
      8,
      6,
    )
    f.rod(c, [s * 0.13, 0.108, 0.223], [0, -0.174, 0.223], 0.041, 0.014)
  }
}
export function supplies() {
  const bank = {}
  for (const [id, build] of Object.entries({
    hp: vial,
    armor: aegis,
    ammo: rack,
    1: shells,
    2: capacitor,
    3: warhead,
  })) {
    const f = forge(stone, true)
    f.finish(0.73)
    const color = colors[id] || salvageColors[id]
    build(f, color)
    const model = f.mesh()
    glow(model, color, 0, 0, 0, 2.43, 0.5)
    bank[id] = model
  }
  return bank
}
function detail(renderer, scene, camera, geometry) {
  selectDetail(renderer, geometry, this.position.distanceTo(camera.position), true)
}
export function poseSupply(m, l, g) {
  m.onBeforeRender = detail
  const phase = g.time * 3 + l.pos.x
  m.position.copy(l.pos)
  m.position.y += 0.076 * Math.sin(phase)
  const dx = g.p.x - l.pos.x,
    dz = g.p.z - l.pos.z
  m.rotation.set(
    -Math.atan2(g.p.y - m.position.y, Math.hypot(dx, dz)) * 0.72,
    Math.atan2(dx, dz) + 0.18 * Math.sin(phase * 0.54),
    0.048 * Math.sin(phase * 0.67),
    'YXZ',
  )
  const pulse = l.type === 'hp' ? 0.06 * Math.max(0, Math.sin(g.time * 7)) ** 6 : 0
  const distance = Math.hypot(dx, dz)
  // Unneeded items remain on the floor. Tuck them below the sightline as
  // the player runs over them so they cannot fill the whole viewport.
  const near = T.MathUtils.smoothstep(distance, 0.52, 3.8)
  m.position.y -= 0.53 * (1 - near)
  m.scale.setScalar((0.32 + 0.68 * near) * (1 + pulse + Math.min(0.32, Math.max(0, (distance - 10) * 0.016))))
}
