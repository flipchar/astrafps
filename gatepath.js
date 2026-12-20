import { tokens, U } from './atlas.js'
export const returnName = 'Return to gate'
export const gateColor = '#ffce76'

// Gate masks reference the same switches, keys and beacons as the map.
// A gate in the east can need a key from the far west and vice versa.
export function requirements(mask) {
  if (mask & 48) mask |= 10
  if (mask & 2) mask |= 1
  if (mask & 8) mask |= 4
  return mask
}
export function nearestGate(world, x, z, range) {
  let gate
  for (const b of world.doors) {
    if (b.open || b.mask >= 64) continue
    const gap = Math.hypot(Math.max(0, Math.abs(b.x - x) - b.w), Math.max(0, Math.abs(b.z - z) - b.d))
    if (gap < range) {
      gate = b
      range = gap
    }
  }
  return gate
}
export function gatePaths(world, j, p) {
  j.toggleGate = (b = nearestGate(world, p.x, p.z, 24)) => {
    if (j.gate && (!b || b === j.gate)) j.stopGate()
    else if (b) j.trackGate(b)
    else return false
    j.detour = null
    return true
  }
  j.gate = null
  j.stopGate = () => {
    if (!j.gate) return
    j.gate = null
    j.guidance = null
  }
  j.gateReturn = (route) => {
    if (!j.gate?.open) return null
    return route([j.gate.x / U, j.gate.z / U, returnName, gateColor])
  }
  j.nextGateStep = () => {
    if (!j.gate) return
    if (j.gate.open) {
      j.guidance = returnName
      return
    }
    const missing = requirements(j.gate.mask) & ~j.mask
    const choices = j.routes().filter((r) => tokens.some((t, i) => t[2] === r.name && missing & (1 << i)))
    choices.sort((a, b) => a.path.length - b.path.length)
    // Finish the branch just opened before crossing the court again.
    const key = choices.find((r) => r.name === tokens[1][2] || r.name === tokens[3][2])
    j.guidance = (key || choices[0])?.name
    if (!j.guidance) j.stopGate()
  }
  j.trackGate = (b) => {
    if (!b || b.mask >= 64 || !world.doors.includes(b)) return
    j.gate = b
    j.nextGateStep()
  }
  j.arriveGate = () => {
    const b = j.gate
    if (b?.open && Math.abs(p.x - b.x) < b.w + 2 && Math.abs(p.z - b.z) < b.d + 2) j.stopGate()
  }
}
