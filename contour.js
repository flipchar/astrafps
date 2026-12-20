// The hidden slopes behind retaining walls are part of the collision
// primitive. Only the exposed section belongs on a floor plan.
export function contour(t, fraction, scale = 1) {
  const w = t.w + (t.a - t.w) * fraction
  const d = t.d + (t.b - t.d) * fraction
  const left = t.x - w,
    right = Math.min(t.x + w, t.eastWall ?? Infinity)
  const top = Math.max(t.z - (t.southOnly ? t.b : d), t.northWall ?? -Infinity)
  return [left * scale, top * scale, (right - left) * scale, (t.z + d - top) * scale]
}
