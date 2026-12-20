// Reproduce a turn onto each leg at full speed. Camera motion is independent
// of steering so the marked patch stays visible while rounding the corner.
export function gullRun(g, i, afterCue = Infinity) {
  const { p } = g
  const turn = (a, b) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (i - a) / (b - a))))
  const yaw = 0.7 * turn(23, 91) + 0.87 * turn(145, 239) - 1.57 * turn(375, 447) + 1.57 * turn(704, 774)
  const pitch = -0.07 + 0.37 * turn(10, 98) - 0.57 * turn(123, 218) + 0.27 * turn(249, 326)
  const jumpTap = (afterCue >= 0.16 && afterCue < 0.2) || (g.ground && p.z < 98 && p.z > 94 && p.x > -114)
  const dir = p.x > -116 ? 0 : p.x > -145 && p.z > 60 ? Math.PI * 0.5 : p.z > 48 ? 0 : Math.PI * 0.5
  return { x: -Math.sin(dir - yaw), z: -Math.cos(dir - yaw), yaw, pitch, jumpTap }
}
