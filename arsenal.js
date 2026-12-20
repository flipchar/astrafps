export const capacity = [Infinity, 36, 240, 18]
export const ammoKeys = [null, 'shells', 'cells', 'rockets']
export const gainTime = 1.38
// Only report the amount that actually fit. A second pickup refreshes
// its own counter without extending the other four.
export function replenish(g, key, n) {
  const ammo = typeof key === 'number'
  const bank = ammo ? g.ammo : g
  const limit = ammo ? capacity[key] : key === 'hp' ? 100 : 75
  const delta = Math.min(limit - bank[key], n)
  if (!(delta > 0)) return
  bank[key] += delta
  const label = ammo ? ammoKeys[key] : key === 'hp' ? 'health' : key
  const prev = g.gains[label]
  g.gains[label] = { value: delta + (prev?.until > g.time ? prev.value : 0), until: g.time + gainTime }
}
export const salvageAmounts = [0, 4, 30, 1]
export const salvageColors = [null, '#ff912e', '#39eaff', '#f061ff']
export function salvageSlot(type) {
  if (type === 0) return 1
  if (type === 3 || type === 5) return 3
  return 2
}

// Hellspark always has a charge source. Cycling is bounded even when
// all three ammunition pools run out at once.
export function nextLoaded(g, dir) {
  for (let step = 1; step <= 4; step++) {
    const i = (g.weapon + step * dir + 4) % 4
    if (g.ammo[i] > 0) return i
  }
  return 0
}
export function quickSlot(g) {
  if (g.previousWeapon !== g.weapon && g.ammo[g.previousWeapon] > 0) return g.previousWeapon
  return g.weapon === 0 ? nextLoaded(g, 1) : 0
}
export function equip(g, slot) {
  if (g.weapon === slot || !(g.ammo[slot] > 0)) return false
  if (g.ammo[g.weapon] > 0) g.previousWeapon = g.weapon
  g.weapon = slot
  g.cool = Math.max(0.14, g.cool)
  return true
}
