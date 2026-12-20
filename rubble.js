import * as T from 'three'

// Partition the brass relief into the same regions as the masonry. Keep
// each triangle exactly once, including its material and original normals.
export function splitRelief(geometry, sites) {
  const { position: p } = geometry.attributes,
    idx = geometry.index.array
  const groups = sites.map(() => [])
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k],
      b = idx[k + 1],
      c = idx[k + 2]
    const u = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3
    const v = (p.getY(a) + p.getY(b) + p.getY(c)) / 3
    let best = Infinity,
      at = 0
    for (let i = 0; i < sites.length; i++) {
      const d = (u - sites[i][0]) ** 2 + (v - sites[i][1]) ** 2
      if (d < best) {
        at = i
        best = d
      }
    }
    groups[at].push(a, b, c)
  }
  return groups.map((ids) => {
    if (!ids.length) return null
    const part = new T.BufferGeometry(),
      lookup = new Map()
    for (const i of ids) if (!lookup.has(i)) lookup.set(i, lookup.size)
    part.setIndex(ids.map((i) => lookup.get(i)))
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const n = attr.itemSize,
        data = new Float32Array(lookup.size * n)
      for (const [i, dest] of lookup) for (let k = 0; k < n; k++) data[dest * n + k] = attr.array[i * n + k]
      part.setAttribute(name, new T.BufferAttribute(data, n))
    }
    return part
  })
}
const rate = 120
export const lifetime = 1.65
// The floor, lintel and side walls are in local passage coordinates.
// Integrate on a fixed clock even during a slow frame or a photo capture.
export function releaseBlock(a, impact, side, ram) {
  const du = a.u - impact.z,
    dy = a.y - impact.y
  const strength = 1 / (1 + 0.075 * Math.hypot(du, dy))
  const dir = Math.sign(du) || 1
  const spread = dir * (3 + strength * (10 + 7 * a.seed))
  const speed = (ram ? 13 : 8) * strength * (0.76 + 0.65 * a.seed)
  const omega = (2.7 + 4.1 * a.seed) * strength
  const axis = new T.Vector3(a.twist, 0.5 + Math.abs(a.twist), dir * side).normalize()
  return {
    pos: new T.Vector3(0, a.y, a.u),
    rot: new T.Quaternion(),
    scale: 1,
    velocity: new T.Vector3(
      side * speed,
      (ram ? 2 : 4) * strength + Math.max(-6, Math.min(5, dy * 1.6)) * strength,
      spread,
    ),
    axis,
    omega,
    tick: 0,
    contacts: 0,
    delay: Math.hypot(du, dy) / 148,
    half: a.half,
  }
}
const rotation = new T.Quaternion(),
  basis = new T.Matrix4()
export function advanceBlock(a, age) {
  const end = Math.floor(Math.min(age, lifetime) * rate + 1e-6)
  const { pos: p, velocity: v, half: h } = a
  while (a.tick < end) {
    const t = ++a.tick / rate
    if (t < a.delay) continue
    a.scale = 1 - T.MathUtils.smoothstep(t, 0.52, lifetime)
    a.rot.premultiply(rotation.setFromAxisAngle(a.axis, a.omega / rate))
    const r = basis.makeRotationFromQuaternion(a.rot).elements
    const y = a.scale * (Math.abs(r[1]) * h.x + Math.abs(r[5]) * h.y + Math.abs(r[9]) * h.z)
    const z = a.scale * (Math.abs(r[2]) * h.x + Math.abs(r[6]) * h.y + Math.abs(r[10]) * h.z)
    v.y -= 28 / rate
    p.addScaledVector(v, 1 / rate)
    if (p.y < y) {
      p.y = y
      if (v.y < -1.2) {
        if (!a.contacts) a.landing = { time: t, x: p.x, z: p.z, force: Math.min(1, -v.y / 21) }
        a.contacts++
        v.y *= -0.23
        a.omega *= -0.31
        v.x *= 0.57
        v.z *= 0.53
      } else {
        v.y = 0
        v.x *= 0.93
        v.z *= 0.93
        a.omega *= 0.87
      }
    }
    if (p.y > 14 - y) {
      p.y = 14 - y
      v.y = -Math.abs(v.y) * 0.24
    }
    if (Math.abs(p.z) > 9 - z) {
      const sign = Math.sign(p.z)
      p.z = sign * (9 - z)
      if (sign * v.z > 0) {
        v.z *= -0.18
        a.omega *= 0.69
      }
    }
  }
  return a
}
