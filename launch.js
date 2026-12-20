// The same initial velocity is used for play and for the map section.
// Heights are metres above the world datum, measured at the feet.
export function launchSpeed(pad) {
  if (pad.skyglass) return Math.sqrt(56 * (21 - pad.y))
  if (pad.archive || pad.skyrail || pad.lunar || pad.harp) return 30
  if (pad.crown && pad.y < 2) return 25.8
  return pad.launch || pad.mirror ? 22 : 19
}
const cache = new WeakMap()
const cardinal = [
  [1, 0, 'East'],
  [-1, 0, 'West'],
  [0, 1, 'South'],
  [0, -1, 'North'],
]
// From a standing start at pad centre, hold one direction through landing.
// Trace at the simulation reference rate. As in move(), a rising player
// slides against a vertical lip until their feet clear its top.
function trace(world, pad, dx, dz, direction) {
  const dt = 1 / 120
  let speed = 12 * (1 - Math.exp(-22 * dt)),
    run = speed * dt,
    y = pad.y,
    vy = launchSpeed(pad)
  const points = [[0, y]]
  const obstacles = world.blocks.filter(
    (b) => !b.mask && Math.abs(b.x - pad.x) < b.w + 34 && Math.abs(b.z - pad.z) < b.d + 34,
  )
  const decks = world.spans.filter(
    (b) => Math.abs(b.x - pad.x) < b.w + 34 && Math.abs(b.z - pad.z) < b.d + 34,
  )
  let peak = y
  for (let i = 1; i <= 360; i++) {
    speed += (12.8 - speed) * (1 - Math.exp(-8 * dt))
    run += speed * dt
    let x = pad.x + run * dx,
      z = pad.z + run * dz
    vy -= 28 * dt
    const next = y + vy * dt
    const inside = (b) => Math.abs(x - b.x) < b.w + 0.435 && Math.abs(z - b.z) < b.d + 0.435
    if (obstacles.some((b) => inside(b) && b.h > y + 0.01 && (!b.bottom || b.bottom < y + 1.92))) return
    for (const deck of decks) {
      if (!inside(deck)) continue
      if (y < deck.h - 0.01) {
        if (y + 1.92 > deck.bottom + 0.001) {
          run = dx ? (deck.x - pad.x) * dx - deck.w - 0.435 : (deck.z - pad.z) * dz - deck.d - 0.435
          if (run <= 0) return
          x = pad.x + run * dx
          z = pad.z + run * dz
          continue
        }
        if (next + 1.92 >= deck.bottom) return
        continue
      }
      if (next > deck.h) continue
      points.push([run, deck.h])
      return {
        pad,
        deck,
        x,
        z,
        dx,
        dz,
        direction,
        run,
        peak,
        time: i * dt,
        points,
        id: pad.x + '/' + pad.z + '/' + direction,
      }
    }
    if (next < 0) return
    peak = Math.max(peak, next)
    y = next
    if (i % 4 === 0) points.push([run, y])
  }
}
export function launches(world) {
  if (!cache.has(world)) {
    const routes = []
    for (const pad of world.pads) {
      if (!pad.launch && !pad.mirror) continue
      for (const dir of cardinal) {
        const path = trace(world, pad, ...dir)
        if (path) routes.push(path)
      }
    }
    cache.set(world, routes)
  }
  return cache.get(world)
}
