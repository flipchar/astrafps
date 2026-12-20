import * as T from 'three'
import { PI, sin, cos, seed } from './art.js'
// One hand-drawn canvas per livery. Rendered once, then deformed in the
// existing wind shader with each yard's local phase.
export function sailcloth(fabric, main) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const rand = seed(581)
  const cloth = ctx.createLinearGradient(0, 0, 0, 512)
  cloth.addColorStop(0, main ? '#380f26' : '#0a1a31')
  cloth.addColorStop(0.48, main ? '#b63422' : '#19717a')
  cloth.addColorStop(1, main ? '#681322' : '#0a243b')
  ctx.fillStyle = cloth
  ctx.fillRect(0, 0, 768, 512)
  const silk = '#f4bf66'
  ctx.strokeStyle = silk
  for (const [d, w] of [
    [10, 6],
    [24, 2],
    [49, 3],
    [56, 1],
  ]) {
    ctx.lineWidth = w
    ctx.strokeRect(d, d, 768 - 2 * d, 512 - 2 * d)
  }
  ctx.fillStyle = silk
  for (const s of [-1, 1]) {
    for (let j = 0; j < 21; j++) {
      ctx.save()
      ctx.translate(64 + 32 * j, 256 + s * 220)
      ctx.rotate(PI / 4)
      ctx.fillRect(-6, -6, 12, 12)
      ctx.restore()
    }
    for (let j = 0; j < 13; j++) {
      ctx.save()
      ctx.translate(384 + s * 348, 64 + 32 * j)
      ctx.rotate(PI / 4)
      ctx.fillRect(-6, -6, 12, 12)
      ctx.restore()
    }
  }
  ctx.save()
  ctx.translate(384, 252)
  const circle = (r, w) => {
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, PI * 2)
    ctx.stroke()
  }
  if (main) {
    for (const [r, w] of [
      [77, 5],
      [92, 10],
      [143, 2],
      [152, 4],
    ])
      circle(r, w)
    for (let i = 0; i < 32; i++) {
      ctx.rotate(PI / 16)
      ctx.beginPath()
      ctx.moveTo(-8, 100)
      ctx.lineTo(0, i % 4 ? 133 : 185)
      ctx.lineTo(8, 100)
      ctx.fill()
    }
    ctx.fillStyle = '#160c1d'
    ctx.beginPath()
    ctx.arc(0, 0, 65, 0, PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ffda91'
    for (let i = 0; i < 4; i++) {
      ctx.rotate(PI / 2)
      ctx.beginPath()
      ctx.moveTo(-9, 0)
      ctx.lineTo(0, 49)
      ctx.lineTo(9, 0)
      ctx.fill()
    }
  } else {
    circle(107, 4)
    circle(150, 7)
    for (const s of [-1, 1]) {
      ctx.save()
      ctx.scale(s, 1)
      ctx.beginPath()
      ctx.moveTo(0, 134)
      ctx.bezierCurveTo(8, 57, 122, 16, 63, -128)
      ctx.bezierCurveTo(170, 0, 55, 96, 0, 134)
      ctx.fill()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.moveTo(0, -178)
    ctx.lineTo(29, -21)
    ctx.lineTo(0, 62)
    ctx.lineTo(-29, -21)
    ctx.fill()
  }
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.scale(s, 1)
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.moveTo(152, 54 - i * 17)
      ctx.quadraticCurveTo(214, 49 - i * 18, 252 + i * 12, -20 - i * 31)
      ctx.quadraticCurveTo(234, 75 - i * 20, 152, 66 - i * 17)
      ctx.fill()
    }
    ctx.restore()
  }
  ctx.restore()
  for (let x = 0; x < 768; x++) {
    const stripe = 0.09 + 0.046 * cos(x * 0.068) + 0.047 * cos(x * 0.13) + rand() * 0.1
    ctx.fillStyle = 'rgba(8,3,14,' + stripe + ')'
    ctx.fillRect(x, 0, 1, 512)
    if (x % 48 === 0) {
      ctx.fillStyle = '#230d207a'
      ctx.fillRect(x, 0, 3, 512)
      ctx.fillStyle = '#ffd38d57'
      ctx.fillRect(x + 3, 0, 1, 512)
    }
    const edge = 499 + 6 * sin(x * 0.05) + 4 * sin(0.33 * x) - rand() * 6
    ctx.clearRect(x, edge, 1, 36)
    if (rand() < 0.022) ctx.clearRect(x, 489 - rand() * 64, 2, 99)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: fabric.uniforms.time, cloth: { value: texture } },
    vertexShader: fabric.vertexShader,
    fragmentShader: `
 uniform sampler2D cloth;
 varying vec2 tc;
 varying float fold;
 void main(){
   vec4 c=texture2D(cloth,tc);
   if(c.a<.5)discard;
   float sheet=sin(3.14159*tc.x)*sin(3.14159*tc.y);
   float light=.48+.72*sheet+.23*fold+.21*sin(tc.x*23.+tc.y*2.);
   gl_FragColor=vec4(pow(c.rgb,vec3(.69))*light+vec3(.096,.024,.016)*(1.-tc.y),1.);
 }`,
  })
  return mat
}
