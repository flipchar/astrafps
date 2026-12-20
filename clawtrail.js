import { forge } from './forge.js'
import { alloy } from './finish.js'

// The trail points opposite the tangent of the pounce. Fan the ends
// outwards so the pair of three-claw marks also reads from head on.
export function clawTrail() {
  const f = forge(alloy)
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++) {
      const point = (t) => [
        s * (0.87 + 0.081 * i + 0.64 * t + 0.15 * Math.sin(t * 5)),
        0.07 + i * (0.109 + 0.16 * t) + 0.18 * Math.sin(t * 5) - 0.38 * t * t,
        -t * (3.25 - 0.46 * i),
      ]
      const pts = Array.from({ length: 8 }, (_, k) => point(k / 7))
      f.arc('#ff3014', pts, [0.018, 0.061, 0.045, 0.02, 0.001], 18, 5)
      f.arc('#ffcd50', pts.slice(0, 4), [0.044, 0.067, 0.046, 0.006], 9, 5)
    }
  const model = f.mesh()
  return (get, a, yaw, m) => {
    const t = (a.progress - 0.32) / 0.68
    if (t <= 0) return
    const mesh = get(a.wake, model)
    mesh.position.copy(m)
    const run = Math.hypot(a.to.z - a.from.z, a.to.x - a.from.x)
    mesh.rotation.set(-Math.atan2(a.to.y - a.from.y + a.lift * (1 - 2 * t), run), yaw, 0, 'YXZ')
    const fade = Math.min(1, t * 8, (1 - t) * 6)
    mesh.scale.set(0.93, 0.93, fade)
  }
}
