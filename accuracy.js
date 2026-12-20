import { Quaternion, Vector3 } from 'three'

// Tangents of the half angles. A pellet at range z lands inside radius z * tangent.
export const shellCone = 0.142,
  kickCone = 0.186,
  settleTime = 0.23,
  dashCooldown = 1.28
export const voltCone = (index) => 0.034 * Math.min(1, index / 6)
// Concentrate the center of the regular shell. Keep the two-barrel
// escape shot wide and the projected outer edge unchanged.
export const pelletRadius = (fraction, kick) =>
  kick ? kickCone * Math.sqrt(fraction) : shellCone * fraction ** 0.78
export const nextBurst = (g) => (g.time - g.voltShot < settleTime ? g.burstIndex + 1 : 0)

const local = new Vector3(),
  inverse = new Quaternion()
// HUD design space is 1000 units high. Project the live input direction
// independently of the view model and the camera's cosmetic kick and roll.
export function sightGeometry(out, g, camera, yaw, pitch) {
  const c = Math.cos(pitch)
  local.set(-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c)
  local.applyQuaternion(inverse.copy(camera.quaternion).invert())
  const focal = 500 / Math.tan((camera.fov * Math.PI) / 360)
  out.x = (-focal * local.x) / local.z
  out.y = (focal * local.y) / local.z
  out.radius = focal * (g.weapon === 1 ? shellCone : g.weapon === 2 ? voltCone(nextBurst(g)) : 0)
  return out
}
