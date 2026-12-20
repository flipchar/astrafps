import * as T from 'three'
import { reef, siren } from './atlas.js'
import { seed } from './art.js'

// Leadwork, silver scales and the two long fins share a single painted pane.
function tideGlass(center = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1024
  const c = canvas.getContext('2d'),
    rand = seed(391)
  const draw = (shape, color, line = '#091e31', w = 4) => {
    const p = new Path2D(shape)
    c.fillStyle = color
    c.fill(p)
    c.lineWidth = w
    c.strokeStyle = line
    c.stroke(p)
  }
  c.fillStyle = '#09213d'
  c.fillRect(0, 0, 512, 1024)
  c.save()
  c.clip(new Path2D('M26 1010V335 Q26 145 256 14 Q486 145 486 335V1010Z'))
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    c.save()
    c.translate(256, 308)
    c.rotate(a)
    for (let j = 0; j < 9; j++) {
      const r = 80 + j * 91
      c.beginPath()
      c.arc(0, 0, r, 0, 0.131)
      c.arc(0, 0, r + 91, 0.131, 0, true)
      c.closePath()
      c.fillStyle = ['#248092', '#17486b', '#1ca6ae', '#1a6382', '#10385a'][Math.floor(rand() * 5)]
      c.fill()
      c.strokeStyle = '#072036'
      c.lineWidth = 3
      c.stroke()
    }
    c.restore()
  }
  for (const [r, col] of [
    [150, '#d49146'],
    [137, '#083446'],
    [117, '#ffb955'],
    [105, '#ffedb9'],
  ]) {
    c.beginPath()
    c.arc(256, 308, r, 0, 7)
    c.fillStyle = col
    c.fill()
    c.stroke()
  }
  for (let j = 0; j < 7; j++) {
    c.save()
    c.translate(0, 700 + 56 * j)
    if (j % 2) {
      c.translate(512, 0)
      c.scale(-1, 1)
    }
    draw(
      'M-10 280V36Q115 84 212 -12 Q340 -127 400 -50 Q304 -65 291 14 Q454 -28 540 48V280Z',
      j % 2 ? '#24b8c5' : '#1c6899',
    )
    draw('M5 38 Q115 84 212 -12 Q340 -127 400 -50 Q318 -94 222 6 Q108 101 5 38', '#9bffef')
    c.restore()
  }
  if (center) {
    for (let i = -5; i <= 5; i++) {
      c.save()
      c.translate(256, 584)
      c.rotate(i * 0.211)
      c.scale(1, 1 - i * i * 0.013)
      draw('M0 0 L-29 -239 Q-31 -306 0 -307 Q31 -306 29 -239Z', i % 2 ? '#ff8b79' : '#ffb18e')
      draw('M0 0 L-10 -239 Q0 -314 10 -239Z', '#ffdf92', '#b66944', 2)
      c.restore()
    }
    draw('M61 555 Q256 636 451 555 Q256 785 61 555', '#ff8c76')
    for (let i = 0; i < 9; i++) {
      c.beginPath()
      c.arc(256 - i * 3, 500 - i * 4, 95 - 10 * i, 0, 7)
      c.fillStyle = [
        '#492949',
        '#ffe8d1',
        '#f998ad',
        '#d697df',
        '#b996db',
        '#a2e3fa',
        '#bdfcff',
        '#f8f2f1',
        '#ffffff',
      ][i]
      c.fill()
    }
  } else {
    draw(
      'M196 644 C-4 765 236 844 62 957 C286 926 102 764 261 694 Q248 876 426 878 Q277 815 305 677Z',
      '#ff8462',
    )
    draw('M230 358 Q-24 502 98 734 Q84 571 291 541 M303 395 Q518 428 413 700 Q419 547 303 505', '#ffbe5e')
    const body =
      'M185 271 Q280 242 338 375 C438 581 156 591 253 743 C-26 626 286 505 189 351 Q172 311 185 271Z'
    draw(body, '#ffb155')
    c.save()
    c.clip(new Path2D(body))
    for (let i = 0; i < 14; i++)
      for (let j = 0; j < 7; j++) {
        c.beginPath()
        c.arc(95 + j * 44 + 22 * (i % 2), 724 - i * 28, 28, 0, 7)
        c.fillStyle = ['#ff734e', '#ff9662', '#ffe29a', '#ffc566'][Math.floor(rand() * 4)]
        c.fill()
        c.lineWidth = 3
        c.strokeStyle = '#712e36'
        c.stroke()
      }
    c.restore()
    draw('M185 271 Q296 246 341 388 Q253 446 201 365 Q170 318 185 271', '#fff2c4')
    draw('M213 376 Q192 562 104 583 Q155 505 158 428Z', '#ffba81')
    draw('M242 282 Q280 240 342 338 L306 329 Q294 354 262 328Z', '#ec5b39')
    draw('M172 285Q226 250 237 267L221 282Q152 270 124 359 Q113 300 172 285', '#ff954c')
    draw('M235 364 Q268 375 287 320 Q288 403 235 364', '#ef9052')
    draw('M209 274 Q282 170 340 251 Q281 190 210 284', '#ff9952')
    for (const [r, col] of [
      [21, '#eb9052'],
      [11, '#08182b'],
      [4, '#fffada'],
    ]) {
      c.beginPath()
      c.arc(215, 322, r, 0, 7)
      c.fillStyle = col
      c.fill()
    }
  }
  for (let i = 0; i < 4800; i++) {
    c.fillStyle = rand() < 0.5 ? '#b0efff20' : '#06152c1a'
    c.fillRect(rand() * 512, rand() * 1024, rand() * 11, rand() * 14)
  }
  c.restore()
  return new T.CanvasTexture(canvas)
}

export function sirenGallery(local, f, moving) {
  const pane = tideGlass()
  const shell = tideGlass(true)
  const glass = new T.InstancedMesh(
    new T.PlaneGeometry(8.7, 17.4),
    new T.ShaderMaterial({
      uniforms: { pane: { value: pane }, shell: { value: shell }, clock: { value: 0 }, lit: { value: 0 } },
      vertexShader: `varying vec2 v;varying float side;
   void main(){v=uv;side=instanceMatrix[3].x+318.;if(side<0.)v.x=1.-v.x;
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D pane,shell;uniform float clock,lit;varying vec2 v;varying float side;
   void main(){
    vec3 col=abs(side)<1.?texture2D(shell,v).rgb:texture2D(pane,v).rgb;
    float glint=sin(21.*v.y+3.*sin(v.x*6.+clock)+clock*2.+side);
    vec3 c=pow(col,vec3(1.65))*(.36+.19*v.y+.32*lit+.25*pow(.5+.5*glint,6.));
    gl_FragColor=vec4(c,1.);
   }`,
    }),
    3,
  )
  local.add(glass)
  for (let i = -1; i <= 1; i++) {
    const pt = (a, y, d = 0) => [reef.x + i * 9.65 + a, y, -200.52 + d]
    glass.setMatrixAt(i + 1, new T.Matrix4().makeTranslation(...pt(0, 12.15)))
    for (const s of [-1, 1]) {
      f.rod(0x153844, pt(s * 4.8, 0), pt(s * 4.8, 23), 0.58, 0.43, 10)
      for (const y of [3.3, 14.1, 21.2])
        f.rod(0xe4a351, pt(s * 4.8, y), pt(s * 4.8, y + 0.41), 0.68, 0.56, 10)
      for (const [r, c, w] of [
        [4.06, 0xe6a24e, 0.14],
        [4.34, 0x346370, 0.31],
        [3.85, '#ffc471', 0.034],
      ]) {
        f.rod(c, pt(s * r, 3, 0.18), pt(s * r, 15.2, 0.18), w, w, 7)
        f.arc(
          c,
          [
            pt(s * r, 15.2, 0.18),
            pt(0.89 * s * r, 17.2, 0.18),
            pt(0.55 * s * r, 19, 0.18),
            pt(0, 20.72, 0.18),
          ],
          [w, w, w],
          16,
          6,
        )
      }
    }
    f.box(0x285264, pt(0, 3.2), 9.6, 0.64, 1.25)
    f.box(0xc89347, pt(0, 3.55), 9.6, 0.13, 1.36)
  }
  // Two parallel streams sweep around the bends, from the last gate to
  // the jump marks. Reverse them on the bank leading into the first gate.
  const rail = new T.InstancedMesh(
    new T.PlaneGeometry(10, 6).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, dir: { value: 0 }, pearl: { value: 0 } },
      vertexShader: `varying vec2 v;varying float side;
    void main(){side=sign(instanceMatrix[3].x+318.);v=vec2(5.+side*position.x,position.z);
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;varying float side;uniform float dir,clock,pearl;
    void main(){
      bool done=pearl==3.||pearl==(side<0.?1.:2.);
      float flow=dir==0.?(done?-1.:1.):dir*side;
      vec2 p=v-vec2(6.,3.);
      float d=(p.x<0.?-p.y:length(p))-3.;
      float t=p.x<0.?v.x:6.+3.*atan(p.x,-p.y);
      float edge=abs(abs(d)-1.77);
      float crest=fract((flow*t-clock*5.-d*d*.33)*.41);
      float a=exp(-edge*11.)+.26*exp(-abs(d)*1.5);
      a+=smoothstep(.82,.99,crest)*(1.-smoothstep(.14,1.16,abs(d)));
      a*=smoothstep(0.,1.,v.x)*(1.-smoothstep(7.4,10.2,t));
      vec3 color=done?vec3(1.,.51,.11):vec3(.04,.96,.93);
      gl_FragColor=vec4(color,a);
    }`,
    }),
    2,
  )
  for (const s of [-1, 1])
    rail.setMatrixAt(s < 0 ? 0 : 1, new T.Matrix4().makeTranslation(reef.x + s * 26, reef.h + 0.055, siren.z))
  local.add(rail)
  moving.push((t, g) => {
    const j = g.journey,
      u = rail.material.uniforms
    u.dir.value = Math.sign(j.chord)
    u.pearl.value = j.pearl
    u.clock.value = glass.material.uniforms.clock.value = t
    glass.material.uniforms.lit.value = Math.abs(j.chord) / 3
  })
  glass.userData.release = () => {
    pane.dispose()
    shell.dispose()
    for (const m of [glass, rail]) {
      m.dispose()
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}
