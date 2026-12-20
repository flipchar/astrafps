import { skywalk, crown, rosewalk, roseGaps, reefGaps } from './atlas.js'
import { galleryPoint } from './paddles.js'
import * as T from 'three'

// Origins are running takeoff marks, set slightly back from the lip.
// Returning from the lower ship requires the spring powered by its broadside.
export const jumps = [
  ...[-1,1].map(dx=>({ x:-323.4-4.45*dx,z:-300,h:9,dx,dz:0,tint:'#63fff1',width:2.32 })),
  ...reefGaps.flatMap(({ x, z, h }) =>
    [-1, 1].map((dz) => ({
      x,
      z: z - 4.45 * dz,
      h,
      dx: 0,
      dz,
      tint: '#63fff1',
      width: 2.86,
    })),
  ),
  ...[-1, 1].flatMap((s) =>
    [-1, 1].map((dx) => ({
      x: s * 52 - 4.45 * dx,
      z: -340,
      h: 14.5,
      dx,
      dz: 0,
      tint: '#ffae50',
      width: 3.74,
    })),
  ),
  { x: -193.22, z: -252, h: 6, dx: 1, dz: 0, drop: -0.86, tint: '#63fff1', width: 2.85 },
  { x: -184.55, z: -252, h: 6.86, dx: -1, dz: 0, drop: 0.86, tint: '#63fff1', width: 2.85 },
  ...roseGaps.flatMap((z) =>
    [-1, 1].map((dz) => ({
      x: rosewalk.x,
      z: z - 4.45 * dz,
      h: rosewalk.h,
      dx: 0,
      dz,
      tint: '#ff91bf',
      width: 3.26,
    })),
  ),
  ...[-1, 1].map((dz) => ({ x: 279, z: -12 - dz * 4.45, h: 10.4, dx: 0, dz, tint: '#63fff1', width: 3.32 })),
  ...[-1, 1].map((dz) => ({
    x: 114,
    z: 123 - 4.45 * dz,
    h: skywalk.h,
    dx: 0,
    dz,
    tint: '#ffae50',
    width: 3.74,
  })),
  { x: -264, z: -19.64, h: 9.84, dx: 0, dz: -1, tint: '#63fff1', width: 3.14, ferry: true },
  ...[-1, 1].map((s) => ({ x: s * 4.95, z: -346, h: 14.5, dx: -s, dz: 0, tint: '#ffae50', width: 4 })),
  ...[-1, 1].flatMap((side) =>
    [-1, 1].map((dz) => ({
      x: side * skywalk.x,
      z: dz < 0 ? 45.45 : 35.55,
      h: skywalk.h,
      dx: 0,
      dz,
      tint: side < 0 ? '#62f9ff' : '#ff793d',
      width: 3.64,
    })),
  ),
  { x: 149.7, z: -6, h: skywalk.h, dx: 1, dz: 0, drop: 7.6, tint: '#ffae50', width: 3.64 },
  { x: crown.x, z: 148.55, h: crown.h, dx: 0, dz: -1, tint: '#91fffa', width: 2.85 },
  { x: -284.6, z: 105, h: 14.5, dx: -1, dz: 0, tint: '#97cbff', width: 3.47 },
  { x: -293.4, z: 105, h: 14.5, dx: 1, dz: 0, tint: '#97cbff', width: 3.47 },
]
const choirLaunch = { x: 131.5, z: 90, h: 0, dx: -1, dz: 0, tint: '#63fff1', width: 1.55 }
export function choirPoint(u) {
  // Launch on contact with the rim, then fall onto the east lip.
  const t = (u * (30 + Math.sqrt(30 ** 2 - 56 * skywalk.h))) / 28
  return {
    x: choirLaunch.x - 12.8 * t + 0.1 * (1 - Math.exp(-8 * t)),
    y: t * (30 - 14 * t),
    z: choirLaunch.z,
  }
}
export function flight(j, u) {
  const t = (u * (10.4 + Math.sqrt(10.4 ** 2 + 56 * (j.drop || 0)))) / 28
  // Air acceleration eases from running speed (12) to 12.8.
  const r = 12.8 * t - 0.1 * (1 - Math.exp(-8 * t))
  return { x: j.x + j.dx * r, z: j.z + j.dz * r, y: j.h + t * (10.4 - 14 * t) }
}
export function approach(p, j) {
  const x = p.x - j.x,
    z = p.z - j.z,
    dist = -(x * j.dx + z * j.dz)
  if (Math.abs(x * j.dz - z * j.dx) > 5.6 || p.y < j.h + 1.4 || p.y > j.h + 4 || dist < -0.3 || dist > 23)
    return 0
  return Math.min(1, (23 - dist) * 0.18, (dist + 0.3) * 0.65)
}

export function takeoff(group, batch, moving) {
  for (const j of jumps) {
    const f = batch(j.x, j.z)
    const at = (u, v, h = 0.089) => [j.x - u * j.dz + j.dx * v, j.h + h, j.z + u * j.dx + j.dz * v]
    const gold = 0xc68443,
      night = 0x1b1a2a
    const inlay = (c, s, i, w, y) => {
      const v = -i * 0.69,
        end = j.width - 0.36 * i
      const feather = new T.Shape()
      feather.moveTo(0.4, v + w)
      feather.quadraticCurveTo(1.37, v - 0.38 + w, end, v + 0.48)
      feather.quadraticCurveTo(1.41, v - 0.38 - w, 0.4, v - w)
      feather.closePath()
      const geo = new T.ShapeGeometry(feather, 8)
      const pos = geo.attributes.position
      for (let k = 0; k < pos.count; k++) pos.setXYZ(k, ...at(pos.getX(k) * s, pos.getY(k), y))
      if (s < 0) geo.index.array.reverse()
      geo.computeVertexNormals()
      f.add(geo, c, [0, 0, 0])
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        inlay(night, s, i, 0.327, 0.122)
        inlay(gold, s, i, 0.259, 0.132)
        inlay(i === 0 ? j.tint : '#ffdf86', s, i, 0.155, 0.143)
      }
      f.rod(gold, at(j.width * s, 0.48, -0.04), at(j.width * s, 0.48, 0.12), 0.31, 0.27, 12)
      f.rod(j.tint, at(j.width * s, 0.48, 0.12), at(j.width * s, 0.48, 0.19), 0.2, 0.15, 12)
    }
    for (const s of [-1, 1])
      for (const a of [-1, 1]) {
        f.rod(gold, at(0.39 * s, -1), at(0, -1 + 1.58 * a), 0.112, 0.032)
        f.rod(j.tint, at(0.28 * s, -1, 0.19), at(0, -1 + 1.33 * a, 0.19), 0.081, 0.009)
      }
  }
  const count = 25
  const arcs = new Map(
    jumps.map((j) => [j, Array.from({ length: count }, (_, i) => flight(j, i / (count - 1)))]),
  )
  arcs.set(
    choirLaunch,
    Array.from({ length: count }, (_, i) => choirPoint(i / (count - 1))),
  )
  const mat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  const sparks = new T.InstancedMesh(new T.OctahedronGeometry(1), mat, 2 * count)
  sparks.frustumCulled = false
  sparks.visible = false
  sparks.userData.release = () => {
    sparks.dispose()
    sparks.geometry.dispose()
    mat.dispose()
  }
  group.add(sparks)
  const pose = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  moving.push((time, g) => {
    const arc = g.galleryArc
    const padDistance = Math.hypot(g.p.x - 130, g.p.z - 90)
    const choir = g.journey?.boarding?.harp || (g.p.y < 5 && g.p.x > 117 && padDistance < 30)
    const j = arc
      ? { dx: arc.dx, dz: arc.dz, width: 1.55, tint: '#63fff1' }
      : choir
        ? choirLaunch
        : jumps.find((j) => (!j.ferry || g.ferry?.flight === null) && approach(g.p, j) > 0)
    sparks.visible = !!j
    if (!j) return
    mat.opacity = arc ? 1 : choir ? Math.min(1, (30 - padDistance) * 0.14) : approach(g.p, j)
    if (
      !arc &&
      !choir &&
      g.enemies?.some((e) => {
        const a = e.vault
        return a?.gap && a.deck.h === j.h && (a.to.x - j.x) ** 2 + (a.to.z - j.z) ** 2 < 36
      })
    )
      mat.opacity *= 0.16
    const points = arc
      ? Array.from({ length: count }, (_, i) => galleryPoint(arc, i / (count - 1)))
      : arcs.get(j)
    const tint = j === choirLaunch && g.journey?.pin?.flight === '130/90/West' ? 0xffbb39 : j.tint
    const phase = (g.time * 1.21) % 1
    let k = 0
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1),
        p = points[i],
        next = points[Math.min(i + 1, count - 1)],
        prev = points[Math.max(0, i - 1)]
      const glow = Math.exp(-((u - phase) ** 2) * 140)
      const r = (j === choirLaunch ? 0.085 : 0.052) + 0.079 * glow
      color.set(tint).multiplyScalar(0.69 + glow * 1.7)
      pose.quaternion.setFromUnitVectors(
        up,
        dir.set(next.x - prev.x, next.y - prev.y, next.z - prev.z).normalize(),
      )
      pose.scale.set(r, 0.127 + 0.116 * glow, r)
      for (const s of [-1, 1]) {
        pose.position.set(p.x - s * j.width * j.dz, p.y + 0.21, p.z + s * j.width * j.dx)
        pose.updateMatrix()
        sparks.setMatrixAt(k, pose.matrix)
        sparks.setColorAt(k++, color)
      }
    }
    sparks.instanceMatrix.needsUpdate = true
    sparks.instanceColor.needsUpdate = true
  })
}
