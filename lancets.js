import * as T from 'three'
import { forge } from './forge.js'
import { stone } from './finish.js'
import { seed } from './art.js'
const { cos, sin, PI } = Math
export function moonwalk(group, batch, moving, map) {
  for (const b of map.spans.filter((b) => b.lunar)) {
    const { x, z, h } = b,
      f = batch(x, z)
    for (const s of [-1, 1]) {
      const anchor = 96 + (Math.round(((z + 4 * s - 96) * 7) / 66 - 0.5) * 66) / 7 + 33 / 7
      const wall = [-308.8, 18, anchor]
      f.rod(gold, wall, [x - 4, h - 0.55, z + 4 * s], 0.14, 0.085)
      f.arc(
        dark,
        [
          [-308.8, h - 4, anchor],
          [-307, h - 2, anchor],
          [x - 5, h - 0.72, z + 4 * s],
          [x, h - 0.67, z + 4 * s],
        ],
        [0.44, 0.36, 0.25, 0.18],
        9,
        6,
      )
      f.rod(gold, [-308.8, h - 4, anchor], [-308.8, h - 3.5, anchor], 0.66, 0.61)
      f.rod(gold, [x - 5, h - 0.64, z + 4 * s], [x + 5, h - 0.64, z + 4 * s], 0.18)
      f.rod(enamel, [x + 5, h - 0.57, z + 4 * s], [x + 5, h - 0.57, z], 0.41)
      f.rod(gold, [x + 5, h - 0.94, z + 4 * s], [x + 5, h - 0.94, z], 0.07)
      if ((b.lunar === 1 && s === -1) || (b.lunar === 4 && s === 1)) continue
      for (const r of [0, 0.5]) {
        f.rod('#ffe397', [x - 1.1, h + 0.09, z + s * (3 + r)], [x, h + 0.09, z + s * (3.52 + r)], 0.051)
        f.rod('#ffe397', [x + 1.1, h + 0.09, z + s * (3 + r)], [x, h + 0.09, z + s * (3.52 + r)], 0.051)
      }
    }
    if (b.lunar === 1)
      for (const r of [3.8, 4.4])
        for (const s of [-1, 1])
          f.rod('#ffe397', [x + r, h + 0.09, z + s * 1.1], [x + r + 0.52, h + 0.09, z], 0.051)
    for (const r of [2.4, 2.7]) f.hoop(r < 2.5 ? gold : '#77acff', [x, h - 0.676, z], r, 0.065, PI / 2)
    for (const r of [2.41, 2.7]) f.hoop(r < 2.5 ? gold : '#71eaff', [x, h + 0.07, z], r, 0.061, PI / 2)
    const m = forge(stone)
    const path = (r) =>
      Array.from({ length: 9 }, (_, j) => {
        const a = PI * (0.31 + (j * 1.38) / 8)
        return [cos(a) * r, sin(a) * r, 0]
      })
    m.arc('#ffce61', path(0.88), [0.012, 0.12, 0.19, 0.24, 0.25, 0.24, 0.19, 0.12, 0.012], 24, 9)
    m.arc(gold, path(1.17), [0.01, 0.04, 0.05, 0.06, 0.06, 0.06, 0.05, 0.04, 0.01], 24, 6)
    for (const s of [-1, 1]) {
      m.rod('#fff7b2', [0.28, 0, 0], [0.28, s * 0.48, 0], 0.14, 0, 5)
      m.rod('#ffdc73', [0.28, 0, 0], [0.28 + s * 0.33, 0, 0], 0.1, 0, 5)
    }
    const token = m.mesh()
    group.add(token)
    moving.push((t, g) => {
      token.visible = !(g.journey.moons & b.lunar) && Math.hypot(g.p.x - x, g.p.z - z) < 105
      if (!token.visible) return
      token.position.set(x, h + 1.82 + 0.19 * sin(2 * t + b.lunar), z)
      const size = Math.min(1, Math.max(0, (token.position.distanceTo(g.p) - 1.2) / 1.7))
      token.visible = size > 0
      token.scale.setScalar(size)
      token.rotation.set(0, Math.atan2(g.p.x - x, g.p.z - z), -0.32 + 0.12 * sin(t))
    })
  }
}
const gold = 0xc68745,
  dark = 0x211c29,
  enamel = 0x234752

export function censer(f, x, z, y) {
  const at = (h) => [x, y + h, z]
  const rim = (c, h, l, r, t = r) => f.rod(c, at(h), at(l), r, t, 12)
  rim(dark, -0.06, 0.22, 0.59, 0.56)
  rim(gold, 0.19, 0.3, 0.56, 0.42)
  rim(enamel, 0.27, 0.68, 0.44, 0.28)
  rim(dark, 0.6, 1.76, 0.29, 0.2)
  rim(gold, 0.61, 0.72, 0.345, 0.33)
  rim(gold, 1.55, 1.72, 0.25, 0.36)
  rim('#ff7824', 1.72, 1.82, 0.31)
  rim(gold, 1.82, 1.92, 0.36, 0.33)
  rim(dark, 1.9, 2.4, 0.32, 0.88)
  rim(gold, 2.28, 2.34, 0.81, 0.86)
  rim('#ff640f', 2.39, 2.46, 0.86)
  rim(gold, 2.46, 2.53, 0.92, 0.89)
  rim('#ffb224', 2.53, 2.55, 0.8)
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3
    const pt = (r, h) => [x + r * cos(a), y + h, z + r * sin(a)]
    f.rod(gold, pt(0.31, 0.67), pt(0.22, 1.61), 0.043, 0.023, 4)
    f.rod(gold, pt(0.32, 1.89), pt(0.99, 2.43), 0.075, 0.114, 5)
    f.rod(gold, pt(0.99, 2.43), pt(0.8, 2.99), 0.115, 0, 5)
    f.rod('#ffdc83', pt(1.09, 2.4), pt(1.08, 2.52), 0.039, 0, 4)
  }
}

// One atlas and draw for all phases. Each bay is 384 pixels wide.
export function lunarGlass(group, batch, moving, b) {
  const cloth = document.createElement('canvas')
  cloth.width = 384 * 7
  cloth.height = 768
  const c = cloth.getContext('2d'),
    rng = seed(438)
  const bay = (b.d * 2) / 7,
    x = b.x + b.w + 0.2
  const disk = (u, v, r, fill, line, width = 2) => {
    c.beginPath()
    c.arc(u, v, r, 0, 2 * PI)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (line) {
      c.lineWidth = width
      c.strokeStyle = line
      c.stroke()
    }
  }
  for (let i = -3; i <= 3; i++) {
    const z = b.z - i * bay
    const f = batch(x, z)
    const p = (u, h, depth = 0) => [x + depth, h, z - (u * bay) / 384]
    c.save()
    c.translate((i + 3.5) * 384, 0)
    c.beginPath()
    c.moveTo(-159, 768)
    c.lineTo(-159, 320)
    c.bezierCurveTo(-159, 185, -93, 86, 0, 20)
    c.bezierCurveTo(93, 86, 159, 185, 159, 320)
    c.lineTo(159, 768)
    c.closePath()
    c.clip()
    const sky = c.createLinearGradient(0, 0, 0, 768)
    for (const [a, t] of [
      [0, '#1ccaca'],
      [0.28, '#115080'],
      [0.59, '#241849'],
      [0.83, '#d0523d'],
      [1, '#0e4547'],
    ])
      sky.addColorStop(a, t)
    c.fillStyle = sky
    c.fillRect(-180, 0, 360, 768)
    const v = 271 + Math.abs(i) * 41
    for (let j = 0; j < 48; j++) {
      const a = (j * PI) / 24
      c.beginPath()
      c.moveTo(0, v)
      c.lineTo(cos(a) * 820, v + sin(a) * 820)
      c.lineTo(cos(a + 0.131) * 820, v + sin(a + 0.131) * 820)
      c.fillStyle = j % 2 ? '#0ddbff35' : '#00102833'
      c.fill()
      c.strokeStyle = '#191431'
      c.lineWidth = 2
      c.stroke()
    }
    for (let r = 112; r < 600; r += 56) disk(0, v, r, null, '#151931', 3)
    for (let j = 0; j < 72; j++) {
      const u = rng() * 320 - 160,
        h = rng() * 530 + 18,
        s = rng() * 3 + 1
      c.fillStyle = '#ffdd8e'
      c.fillRect(u - 1, h - s * 2, 2, s * 4)
      c.fillRect(u - s, h - 1, s * 2, 2)
    }
    c.save()
    c.translate(0, v)
    c.scale(0.87, 1)
    c.translate(0, -v)
    disk(0, v, 112, '#07162b', '#ffb438', 6)
    disk(0, v, 99, '#2baead', '#7effed', 3)
    disk(0, v, 87, '#ffe9b8', '#35212a', 6)
    c.save()
    c.beginPath()
    c.arc(0, v, 84, 0, 2 * PI)
    c.clip()
    for (let j = 0; j < 68; j++)
      disk(156 * rng() - 78, v + 156 * rng() - 78, 2 + 22 * rng() ** 3, '#9b503d40', '#ffebc577', 1)
    c.restore()
    if (i) {
      c.save()
      c.beginPath()
      c.arc(0, v, 84, 0, 2 * PI)
      c.clip()
      const s = Math.sign(i)
      c.beginPath()
      c.arc(0, v, 85, s > 0 ? PI / 2 : -PI / 2, s > 0 ? 1.5 * PI : PI / 2)
      c.bezierCurveTo(
        s * (Math.abs(i) - 2) * 78,
        v - s * 52,
        s * (Math.abs(i) - 2) * 78,
        v + s * 52,
        0,
        v + s * 85,
      )
      c.fillStyle = '#132046'
      c.fill()
      c.strokeStyle = '#ffbe65'
      c.lineWidth = 2
      c.stroke()
      c.restore()
    }
    for (let j = 0; j < 40; j++) {
      const a = (j * PI) / 20
      disk(cos(a) * 105, v + sin(a) * 105, j % 5 === 0 ? 5 : 2, '#ffb438')
    }
    c.restore()
    for (let j = 0; j < 6; j++) {
      c.beginPath()
      for (let u = -170; u <= 170; u += 4) c.lineTo(u, 548 + j * 38 + 21 * sin(u * 0.034 + j * 2 + i))
      c.lineTo(170, 780)
      c.lineTo(-170, 780)
      c.closePath()
      c.fillStyle = ['#036582', '#1388a4', '#193963'][j % 3]
      c.fill()
      c.strokeStyle = '#0f152e'
      c.lineWidth = 9
      c.stroke()
      c.strokeStyle = '#65fff0'
      c.lineWidth = 3
      c.stroke()
    }
    for (let band = 0; band < 15; band++) {
      const h = band * 54
      for (let k = -4; k < 4; k++) {
        const u = (k + 0.5 * (band % 2)) * 48
        c.beginPath()
        c.moveTo(u, h)
        c.lineTo(u + 24, h + 27)
        c.lineTo(u, h + 54)
        c.lineTo(u - 24, h + 27)
        c.closePath()
        c.fillStyle = rng() > 0.4 ? '#05092420' : '#ffd58414'
        c.fill()
        c.strokeStyle = '#1f153374'
        c.lineWidth = 1.6
        c.stroke()
      }
    }
    const shadow = c.createRadialGradient(0, v, 56, 0, v, 390)
    shadow.addColorStop(0, '#00000000')
    shadow.addColorStop(1, '#08061656')
    c.fillStyle = shadow
    c.fillRect(-180, 0, 360, 768)
    c.restore()
    for (const s of [-1, 1]) {
      const arch = (d) =>
        [
          [159, 0],
          [159, 448],
          [142, 548],
          [94, 655],
          [0, 748],
        ].map(([u, h]) => p(u * s, h / 42.67, d))
      f.arc(dark, arch(0.04), [0.48, 0.46, 0.43, 0.42, 0.33], 14, 6)
      f.arc(gold, arch(0.46), [0.09, 0.084, 0.085, 0.064, 0.05], 14, 5)
      const flank = (u, h) => p(s * u, h, 0.12)
      f.arc(
        dark,
        [flank(68, 0), flank(68, 5.4), flank(48, 6.6), flank(0, (768 - v - 110) / 42.67)],
        [0.16, 0.13, 0.11, 0.08],
        10,
        5,
      )
      f.rod(gold, flank(68, 0), flank(68, 5.4), 0.065)
      if (s > 0 || i === -3) {
        const pillar = (h) => p(192 * s, h)
        f.rod(enamel, pillar(0), pillar(18.9), 0.61, 0.39, 8)
        for (const h of [1, 9.8, 10.4, 17.8]) f.rod(gold, pillar(h), pillar(h + 0.24), 0.64, 0.59)
        f.rod(gold, pillar(18.8), pillar(21.3), 0.54, 0)
      }
    }
    f.rod(gold, p(0, 17.1, 0.4), p(0, 15.2, 0.4), 0.23, 0)
  }
  const grain = document.createElement('canvas')
  grain.width = grain.height = 256
  const ctx = grain.getContext('2d')
  const pixels = ctx.createImageData(256, 256)
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = rng() * 255
    pixels.data[i + 3] = 255
  }
  ctx.putImageData(pixels, 0, 0)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = c.createPattern(grain, 'repeat')
  for (const r of [1, 4, 13]) {
    c.setTransform(r, 0, 0, r, 0, 0)
    c.globalAlpha = r === 1 ? 0.13 : 0.065
    c.fillRect(0, 0, cloth.width / r, cloth.height / r)
  }
  const tex = new T.CanvasTexture(cloth)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  const mat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.45, color: new T.Color(1.12, 1.36, 1.94) })
  const plane = new T.Mesh(new T.PlaneGeometry(2 * b.d, 18), mat)
  plane.rotation.y = PI / 2
  plane.position.set(x, 9, b.z)
  plane.userData.release = () => {
    tex.dispose()
    mat.dispose()
    plane.geometry.dispose()
  }
  group.add(plane)
  moving.push((t, g) => (plane.visible = plane.position.distanceToSquared(g.p) < 160 ** 2))
}
