import * as T from 'three'
import { elevation } from './layouts.js'

// Vitreous enamel suspended on brass chains. Each plaque faces the incoming route.
export function wayfinding(group, map, batch) {
  const water = '#6cfff5',
    fire = '#ff754a',
    violet = '#ecaaff',
    gold = '#ffd686'
  const plate = new T.PlaneGeometry(10, 2.5)
  const materials = []
  const half = Math.PI / 2
  function marker(x, z, yaw, name, c, heading, height = 7) {
    const y = height + elevation(map.terrain, x, z)
    const canvas = document.createElement('canvas')
    canvas.width = 768
    canvas.height = 192
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#100f19'
    ctx.fillRect(0, 0, 768, 192)
    ctx.strokeStyle = c
    for (const m of [5, 14]) {
      ctx.lineWidth = m === 5 ? 5 : 1
      ctx.strokeRect(m, m, 768 - 2 * m, 192 - 2 * m)
    }
    ctx.textAlign = 'center'
    ctx.fillStyle = c
    ctx.font = 'bold 33px Georgia'
    ctx.fillText('◆    ' + heading + '    ◆', 384, 61)
    ctx.shadowBlur = 15
    ctx.shadowColor = c
    ctx.font = '900 77px Georgia'
    ctx.fillText(name, 384, 146, 669)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false })
    materials.push(mat)
    const sign = new T.Mesh(plate, mat)
    sign.rotation.y = yaw
    sign.position.set(x, y, z)
    group.add(sign)
    const f = batch(x, z)
    function local(a, h, b = 0) {
      return [x + Math.cos(yaw) * a + Math.sin(yaw) * b, y + h, z - Math.sin(yaw) * a + Math.cos(yaw) * b]
    }
    f.box(
      0x30222b,
      local(0, 0, -0.17),
      Math.abs(yaw) === half ? 0.26 : 10.15,
      2.55,
      Math.abs(yaw) === half ? 10.15 : 0.26,
    )
    for (let s of [-1, 1]) {
      f.rod(0xc39659, local(-5.4, s * 1.3), local(5.4, s * 1.3), 0.092)
      f.rod(0xc39659, local(s * 4.63, 1.3), local(s * 6.4, 5), 0.059)
      f.rod(c, local(s * 5, 1.3), local(s * 5, -1.3), 0.055)
      f.rod(0x55403a, local(s * 6.4, 5), local(s * 14, 5), 0.28)
      f.rod(0x55403a, local(s * 14, -y), local(s * 14, 5.5), 0.59, 0.41)
      f.rod(0xc39659, local(s * 14, 5.5), local(s * 14, 8), 0.6, 0)
      f.arc(0xc39659, [local(s * 14, 0), local(s * 12, 3.54), local(s * 8, 5)], [0.28, 0.19, 0.15])
    }
    f.rod(0xc39659, local(-6.4, 5), local(6.4, 5), 0.144)
  }
  // Face the diagonal approach from the Landing. The large spires at
  // the fork hide the distant plaques until the player turns the corner.
  for (const s of [-1, 1]) {
    const f = batch(22 * s, 58),
      yaw = -s * 1.04,
      c = s < 0 ? water : fire
    const enamel = s < 0 ? 0x063943 : 0x551520,
      brass = 0xcd954a
    const point = (u, h, d = 0) => [
      22 * s + Math.cos(yaw) * u + Math.sin(yaw) * (3.02 + d),
      9.85 + h,
      58 - Math.sin(yaw) * u + Math.cos(yaw) * (3.02 + d),
    ]
    f.rod(brass, point(0, 0, -1), point(0, 0, -0.08), 1.82, 2.38, 24)
    f.rod(enamel, point(0, 0, -0.09), point(0, 0, 0.01), 2.29, 2.29, 32)
    for (const [r, w, col] of [
      [2.34, 0.12, brass],
      [2.12, 0.044, c],
      [1.68, 0.083, brass],
    ])
      f.hoop(col, point(0, 0, 0.04), r, w, 0, yaw, 0, 36)
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12
      const at = (r) => point(Math.sin(a) * r, Math.cos(a) * r, 0.061)
      f.rod(i % 3 ? brass : c, at(1.81), at(2.04), i % 3 ? 0.04 : 0.088, 0.032, 5)
      if (i % 3 === 0) f.rod(brass, at(2.21), at(i % 6 ? 2.69 : 3.02), 0.23, 0, 6)
    }
    for (const k of [-1, 1]) {
      f.rod(brass, point(0, 2.3 * k, -0.23), point(0, 4.35 * k, -0.68), 0.43, 0, 7)
      f.rod(c, point(s * 0.91, 0, 0.12), point(s * 0.04, 0.83 * k, 0.12), 0.194, 0.14, 8)
      f.rod(c, point(-s * 0.22, 0, 0.12), point(-s * 1.02, 0.76 * k, 0.12), 0.163, 0.057, 8)
      f.arc(
        brass,
        [point(k * 1.76, 1.56, -0.1), point(k * 1.31, 2.67, -0.29), point(0, 3.54, -0.54)],
        [0.12, 0.076, 0.045],
        10,
        5,
      )
    }
  }
  marker(-79, 51, half, 'SLUICE', water, 'WEST')
  marker(-239, 144, half, 'ARCHIVE  →', water, 'SLUICE', 19)
  marker(79, 51, -half, 'HOIST', fire, 'EAST')
  marker(0, -69, 0, 'NAVE', gold, 'TWO KEYS', 9)
  marker(-270, 36, 0, 'CISTERN', water, 'SLUICE WHEEL', 11)
  marker(228, 31, 0, 'FOUNDRY', fire, 'HOIST WHEEL', 11)
  marker(127, 0, -half, 'DRY DOCK', water, 'SUN GALLEY')
  marker(-199, -30, -half, 'COURT', water, 'TIDE KEY', 11)
  marker(174, -66, half, 'COURT', fire, 'EMBER KEY', 11)
  marker(-204, -72, -half, 'AQUEDUCT', water, 'HIGH RETURN', 11)
  marker(206, -126, half, 'VIADUCT', fire, 'HIGH RETURN', 13.4)
  marker(-67, -138, half, 'OSSUARY', violet, 'WEST BEACON')
  marker(67, -138, -half, 'MIRRORS', violet, 'EAST BEACON')
  marker(-150, -289, 0, '←  GRAVE', water, 'WEST BEACON')
  marker(210, -234, -half, 'GARDENS', '#ff84ca', 'EAST BEACON')
  marker(-132, -314, Math.PI, 'OSSUARY', water, 'RETURN', 11)
  marker(138, -291, Math.PI, 'MIRRORS', '#ff84ca', 'RETURN', 11)
  marker(0, -239, 0, 'BLACK SUN', violet, 'TWO BEACONS', 11)
  for (const side of [-1, 1]) marker(side * 118, -336, side * half, 'BLACK SUN', violet, 'TWO BEACONS', 12)
  return () => {
    plate.dispose()
    for (const m of materials) {
      m.map.dispose()
      m.dispose()
    }
  }
}
