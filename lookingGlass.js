// The glass faces are solid to projectiles and normal movement. Only a
// dash directed into a panel can splice two positions along the same lane.
export const mirrors = [102, 126, 150].flatMap((x, lane) =>
  [-210, -174].map((z) => ({ x, z, bit: 1 << lane })),
)
export const pairingTime = 3
const face = 6.3 + 0.435
export function passGlass(g, dt, level, fx) {
  const { p, vel, journey: j } = g
  if (g.dashTime <= 0 || Math.abs(vel.z) < 21 || p.z < -219 || p.z > -165 || p.x < 99 || p.x > 153) return
  const dir = Math.sign(vel.z)
  for (const a of mirrors) {
    const gap = (a.z - p.z) * dir - face
    if (gap < -0.00001 || gap > Math.abs(vel.z) * dt + 0.00001) continue
    const contactX = p.x + (vel.x * gap) / Math.abs(vel.z)
    if (Math.abs(contactX - a.x) > 2.94) continue
    const rise = Math.max(0, p.y - level(p) - 1.65)
    if (rise > 13) continue
    // At 120 Hz two neighboring simulation ticks may round to the same
    // replay timestamp. Keep the entrance distinct from the exit.
    j.trail.sample(true, g.time - Math.max(dt, 0.01))
    const exit = a.z + dir * (face + 0.04)
    // Keep the remaining part of this step, including sideways velocity.
    p.z = exit
    p.y = level(p) + 1.65 + rise
    const chain = j.glassRun
    const complete =
      chain?.bit === a.bit && chain.z !== a.z && chain.until >= g.time && !(j.glassPairs & a.bit)
    if (complete) {
      j.glassPairs |= a.bit
      j.glassRun = null
      g.overdrive = Math.max(8, g.overdrive)
    } else if ((a.z + 192) * dir < 0 && !(j.glassPairs & a.bit)) {
      j.glassRun = { bit: a.bit, x: a.x, z: a.z, until: g.time + pairingTime }
      g.dash = 0
      j.dialHold = j.glassRun.until
    } else j.glassRun = null
    j.glassFlash = { x: a.x, z: a.z, time: g.time, complete }
    fx(complete ? 'glassPair' : 'glassStep', p.clone(), dir)
    j.trail.sample(true)
    return Math.max(0, gap) * dir
  }
}
