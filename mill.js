// The two steam mains feed opposite halves of the foundry.
export const mains = [
  { x: 0, z: 19, y: 0, name: 'South' },
  { x: -15, z: -9.5, y: 4.6, name: 'West' },
]

export function millState() {
  return { order: [0], next: 0, index: 0, turned: [null, null], upper: null }
}

export function pressure(g) {
  return g.mill.turned[g.p.z > 0 ? 0 : 1] === null
}

// Latch exploration events even when the player dashes through a trigger
// while the previous group is still arriving. Only the portal cadence is timed.
export function progressMill(g, activate) {
  const { p, scale: s, mill: m } = g
  const x = p.x / s,
    z = p.z / s
  if (m.upper === null && x < 22) {
    m.upper = z > 0
    m.order.push(m.upper ? 1 : 2)
  }
  if (m.order.length === 2 && x < 10) m.order.push(m.upper ? 2 : 1)
  for (const [i, t] of mains.entries()) {
    if (m.turned[i] !== null || Math.hypot(x - t.x, z - t.z) * s > 2.65 || Math.abs(p.y - t.y - 1.65) > 2.35)
      continue
    m.turned[i] = g.time
    m.order.push(3 + i)
    activate(i)
  }
  if (m.order.length === 5 && z < -12 && Math.abs(x) < 10) m.order.push(5)
}

export function millTarget(g) {
  const m = g.mill
  if (!m || g.clear || m.order.length === 6) return
  const point = (x, z, name) => ({ x: x * g.scale, z: z * g.scale, name })
  if (m.upper === null) return point(20, g.p.z > 0 ? 7 : -6, '')
  if (m.order.length === 2) return point(7, g.p.z > 0 ? 6 : -5, '')
  let best,
    range = Infinity
  for (const [i, t] of mains.entries()) {
    if (m.turned[i] !== null) continue
    const d = Math.hypot(t.x * g.scale - g.p.x, t.z * g.scale - g.p.z)
    if (d < range) {
      range = d
      best = point(t.x, t.z, t.name + ' valve')
    }
  }
  return best || point(0, -18, 'North gate')
}
