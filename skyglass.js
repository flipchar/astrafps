export const lens = { x: 138, z: -192, y: 19.4, h: 16, halfGap: 3.5, edge: 33 }
export const shieldTime = 6
export const returnPower = 48
// Only count bolts that are still live and closing on the intended
// body. A sidestep or a collision releases the target for the next shot.
export function returnVolley() {
  const aimed = new WeakMap()
  const inbound = new Map()
  return (shot, shots, enemies, clear) => {
    inbound.clear()
    for (const b of shots) {
      if (!b.returned) continue
      const e = aimed.get(b)
      if (!e || e.hp <= 0) continue
      const dx = e.m.x - b.m.x,
        dy = e.m.y - b.m.y,
        dz = e.m.z - b.m.z
      const along = (dx * b.dir.x + dy * b.dir.y + dz * b.dir.z) / 44
      if (along < 0 || along > 44 * b.life + e.size + 0.36) continue
      if (dx * dx + dy * dy + dz * dz - along * along > (e.size + 0.36) ** 2) continue
      const power = returnPower * (e.guard ? 0.32 : 1) * (e.stun > 0 ? 1.5 : 1)
      inbound.set(e, (inbound.get(e) || 0) + power)
    }
    let target,
      score = Infinity
    for (const e of enemies) {
      if (e.hp <= 0) continue
      const d = e.m.distanceToSquared(shot.m)
      if (d >= 45 ** 2) continue
      const priority = d + ((inbound.get(e) || 0) >= e.hp ? 45 ** 2 : 0)
      if (priority < score && clear(shot.m, e.m)) {
        target = e
        score = priority
      }
    }
    if (target) {
      aimed.set(shot, target)
      shot.dir.subVectors(target.m, shot.m).normalize().multiplyScalar(44)
    } else shot.dir.normalize().multiplyScalar(-44)
  }
}
// Earliest sphere entry along the finite return path. Check line of sight
// from contact too, so a body overlapping thin cover cannot take a hit.
export function returnContact(enemies, from, delta, limit, clear) {
  const length2 = delta.lengthSq()
  if (!length2) return
  let first
  for (const e of enemies) {
    if (e.hp <= 0) continue
    const x = e.m.x - from.x,
      y = e.m.y - from.y,
      z = e.m.z - from.z
    const c = x * x + y * y + z * z - (e.size + 0.36) ** 2
    const dot = x * delta.x + y * delta.y + z * delta.z
    if (c > 0 && dot <= 0) continue
    const discr = dot * dot - length2 * c
    if (discr < 0) continue
    const t = Math.max(0, (dot - Math.sqrt(discr)) / length2)
    if (t > 1 || t >= limit) continue
    const point = from.clone().addScaledVector(delta, t)
    if (!clear(point, e.m)) continue
    first = { e, point }
    limit = t
  }
  return first
}
export function skyglass(pads, spans, floor) {
  for (const s of [-1, 1]) {
    const { x, z, h, edge, halfGap } = lens
    spans.push({
      x,
      z: z + (s * (edge + halfGap)) / 2,
      h,
      bottom: h - 0.82,
      w: 4.2,
      d: (edge - halfGap) / 2,
      skyglass: true,
    })
    const padZ = z + s * 45
    pads.push({ x, z: padZ, y: floor(x, padZ), skyglass: true, launch: true })
  }
}
// Intersect the actual airborne crossing, including fast diagonal dashes.
export function catchLens(g, fromX, fromZ, fromY, fx) {
  const j = g.journey,
    p = g.p
  if (j.lensReady > g.time || g.ground || Math.abs(p.z - lens.z) > 2 || fromZ === p.z) return
  const u = (lens.z - fromZ) / (p.z - fromZ)
  if (u <= 0 || u > 1) return
  if (Math.hypot(fromX + (p.x - fromX) * u - lens.x, fromY + (p.y - fromY) * u - lens.y) > 2.7) return
  j.lensReady = g.time + 18
  j.reflectUntil = g.time + shieldTime
  g.parried = false
  g.dash = 0
  fx('glassPair', p.clone(), Math.sign(p.z - fromZ))
}
