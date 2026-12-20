// Isolate the two melee patrols that start on the east pearl terrace.
export function holdBridge(g, counter) {
  const { p, time } = g
  const turn = Math.min(1, Math.max(0, (time - 1.81) / 0.87))
  const track = g.enemies.find((e) => e.patrol === 763)
  const aim = track?.m.clone().sub(p)
  const tap = counter && track?.vault?.progress >= 0.64
  const yaw = time < 2.68 ? -Math.PI * turn : Math.atan2(-aim.x, -aim.z)
  const pitch = time < 2.68 ? -0.2 : Math.asin(aim.y / aim.length())
  const x = counter && time > 3.32 && (p.x > -302 || time > 5.42) ? -1 : 0
  const z = p.z > -185.55 ? -1 : 0
  return {
    x: x * Math.cos(yaw) - z * Math.sin(yaw),
    z: x * Math.sin(yaw) + z * Math.cos(yaw),
    yaw,
    pitch,
    tap,
    jumpTap: g.ground && p.z <= -175.25 && p.z > -176.39,
  }
}
