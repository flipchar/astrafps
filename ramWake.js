import { forge } from './forge.js'
import { alloy } from './finish.js'
import { Vector4 } from 'three'
import { wind, ramBalance, ramFacing } from './stampede.js'

// Keep the centre open for aiming. Six tapered filaments stream off
// the pauldrons and sparks peel away near the ground.
export function ramWake() {
  const f = forge(alloy)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const strip = Array.from({ length: 7 }, (_, k) => {
        const t = k / 6
        return [
          s * (1.09 + i * 0.07 + 0.6 * t),
          0.33 - 0.21 * i + Math.sin(5 * t + i) * 0.16 + 0.42 * t * t,
          0.95 - t * (4.55 - 0.73 * i),
        ]
      })
      f.arc(i === 0 ? '#ffe68f' : '#ff421c', strip, [0.016, 0.063, 0.046, 0.023, 0.002], 11, 5)
    }
    for (let i = 0; i < 12; i++) {
      const t = i / 12
      const u = s * (0.68 + 0.62 * t + 0.2 * Math.sin(i * 17)),
        y = -1.24 + t * 0.74 * Math.abs(Math.sin(i * 3.6))
      f.rod(
        i % 3 ? '#ff7b12' : '#fff79a',
        [u, y, 0.14 - 3 * t],
        [u + s * 0.13, y + 0.1, -0.38 - 3 * t],
        0.044,
        0.001,
        4,
      )
    }
  }
  const wake = f.mesh()
  const point = { x: 0, z: 0 }
  const pose = new Vector4()
  return (get, e, m, groundHeight) => {
    m.rotation.order = 'YXZ'
    m.rotation.y = ramFacing(e, m.rotation.y)
    if (e.wind > 0 || e.charge > 0) m.rotation.z *= 0.24
    // Sample the fore and hind hoof lines and the two shoulders. Use
    // the same orientation for the wake as the armor it trails from.
    const x = Math.sin(m.rotation.y),
      z = Math.cos(m.rotation.y)
    function floor(u, v) {
      point.x = e.m.x + u * z + v * x
      point.z = e.m.z - u * x + v * z
      return groundHeight(point)
    }
    if (!e.deck && Math.abs(e.m.y - 1.39 * e.size - floor(0, 0)) < 0.04) {
      const rise = (floor(0, 1.12) - floor(0, -1.12)) / 2.24
      const bank = (floor(0.84, 0) - floor(-0.84, 0)) / 1.68
      m.rotation.x = -Math.atan(rise)
      m.rotation.z += Math.atan(bank * Math.cos(m.rotation.x))
      m.position.y += 1.39 * e.size * (Math.sqrt(1 + rise * rise + bank * bank) - 1)
    }
    if (e.dazed > 0) {
      const {x: rear, y: kneel, z: impact} = ramBalance(e, pose)
      m.rotation.x += -0.15 * rear + 0.17 * kneel + 0.045 * impact
      m.position.y += 0.14 * rear - 0.34 * kneel - 0.06 * impact
    } else if (e.wind > 0) {
      const t = 1 - e.wind / wind
      m.rotation.x += 0.074 * t
      m.position.y -= 0.092 * t
    } else if (e.charge > 0) {
      const trail = get((e.slip ??= {}), wake)
      trail.position.copy(m.position)
      m.rotation.x += 0.075
      trail.rotation.copy(m.rotation)
      trail.scale.set(1 + 0.036 * Math.sin(e.age * 38), 1, 0.85 + 0.14 * Math.sin(e.age * 49))
    }
  }
}
