const key = (start) => 'riftburn.checkpoint.' + start + '.1'
const counter = (n) => Number.isSafeInteger(n) && n >= 0
export function readCheckpoint(start) {
  try {
    const data = JSON.parse(localStorage.getItem(key(start)))
    if (!data || !Array.isArray(data.splits) || !data.splits.length || data.splits.length >= (start ? 3 : 6))
      return null
    if (!counter(data.retries) || !Number.isFinite(data.failedTime) || data.failedTime < 0) return null
    for (const t of data.splits) {
      if (!t || !Number.isFinite(t.time) || t.time <= 0 || !counter(t.peak) || !counter(t.kills)) return null
      if (
        !Array.isArray(t.byWeapon) ||
        t.byWeapon.length !== 4 ||
        !t.byWeapon.every(counter) ||
        t.byWeapon.reduce((a, b) => a + b, 0) !== t.kills
      )
        return null
    }
    return data
  } catch {
    return null
  }
}
export function saveCheckpoint(start, splits, retries, failedTime) {
  try {
    if (!splits.length || splits.length === (start ? 3 : 6)) localStorage.removeItem(key(start))
    else localStorage.setItem(key(start), JSON.stringify({ splits, retries, failedTime }))
  } catch {}
}
