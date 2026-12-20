export function bankInput(g, shoot, side = 1, hz = 120) {
  const e = g.enemies[0]
  const t = g.time
  let yaw = Math.PI / 2,
    pitch = 0.38
  if (e) {
    const port = e.ports?.find((a) => a.side === side)
    const aim = e.m.clone()
    if (port)
      aim.lerp(
        port.m,
        Math.min(1, Math.max(0, (t - 2.32) / 0.35)) * Math.max(0, Math.min(1, (3.14 - t) / 0.21)),
      )
    const dir = aim.sub(g.p).normalize()
    yaw = Math.atan2(-dir.x, -dir.z)
    pitch = Math.asin(dir.y)
  }
  return {
    yaw,
    pitch,
    x: t >= 3.03 && t < 3.28 ? side : 0,
    z: 0,
    tap: shoot && t >= 2.84 && t < 2.84 + 1 / hz,
  }
}
