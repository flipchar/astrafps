import { game } from './sim.js'
import { blueprint } from './atlas.js'

// Same stationary approach as the frame study. Sidestep at the intake.
export function swipeStudy(hz, evade = false) {
  const events = []
  const g = game(
    9,
    { ...blueprint(), monsters: [[0, 24, 0, 0]] },
    (id, m, hand) => {
      if (['inhale', 'talons', 'hurt'].includes(id))
        events.push({ id, hand, t: g.time, source: m.clone(), listener: g.p.clone() })
    },
    () => 0.5,
  )
  for (let i = 0; i < hz * 3.8; i++) {
    const dodge = evade && events.length > 0
    g.step(1 / hz, { yaw: 0, pitch: 0, x: dodge ? 1 : 0, z: 0, dashTap: dodge && events[0].t === g.time })
    if (!i) Object.assign(g.enemies[0], { age: 1, timer: 0 })
  }
  return events
}
