import * as T from 'three'

export const { PI, sin, cos, random: r } = Math
export const V = (...a) => new T.Vector3(...a)
export { seed } from './seed.js'
function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export const black = 0x1d1b27,
  hot = 0xffdc76
const halo = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [p, a] of [
    [0, 1],
    [0.12, 0.6],
    [0.4, 0.19],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const mats = {}
export function glowMaterial(c, opacity = 0.6) {
  let id = c + '-' + opacity
  return (mats[id] ??= new T.SpriteMaterial({
    map: halo,
    color: c,
    depthWrite: false,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
  }))
}
export function glow(parent, c, x, y, z, size, opacity = 0.6) {
  let m = new T.Sprite(glowMaterial(c, opacity))
  m.position.set(x, y, z)
  m.scale.setScalar(size)
  parent.add(m)
  return m
}
