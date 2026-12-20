import * as T from 'three'
import { PI, cos, sin, seed, glow } from './art.js'

const brass = 0xb5844c,
  slate = 0x342f50,
  stone = 0x6a6277,
  gold = 0xffd697,
  cyan = '#73eafa'
const sides = [-1, 1]
function paint(size, draw) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d'))
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 4
  return t
}

function arch(c, x, y, w, h) {
  c.beginPath()
  c.moveTo(x - w, y)
  c.lineTo(x - w, y - h + w * 1.53)
  c.quadraticCurveTo(x - w, y - h + 0.68 * w, x, y - h)
  c.quadraticCurveTo(x + w, y - h + 0.68 * w, x + w, y - h + w * 1.53)
  c.lineTo(x + w, y)
  c.closePath()
}
function tower(c, x, y, w, h, color, lit, rng) {
  c.fillStyle = color
  c.fillRect(x - w, y - h, 2 * w, h)
  for (const s of [-1, 0, 1]) {
    const u = x + s * w * 0.79,
      v = y - h
    c.fillStyle = color
    c.beginPath()
    c.moveTo(u - w * 0.32, v)
    c.lineTo(u, v - w * (s ? 1.26 : 2.9))
    c.lineTo(u + w * 0.32, v)
    c.fill()
    c.fillStyle = lit
    c.fillRect(u - 1, v - w * (s ? 1.26 : 2.9), 2, 3)
  }
  for (let j = 0; j < h - 1.6 * w; j += 1.75 * w) {
    c.fillStyle = lit
    c.fillRect(x - w, y - h + j, 2 * w, 1.3)
    for (let i = -1; i <= 1; i++) {
      if (rng() < 0.21) continue
      arch(c, x + i * w * 0.58, y - h + j + 1.49 * w, 0.116 * w, 1.26 * w)
      c.fill()
    }
  }
}

function reflection() {
  const rng = seed(1172)
  const city = paint(1024, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 785)
    for (const [t, col] of [
      [0, '#03081f'],
      [0.32, '#093ca2'],
      [0.61, '#35c8ff'],
      [0.89, '#7efffc'],
      [1, '#3379ce'],
    ])
      grad.addColorStop(t, col)
    c.fillStyle = grad
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 800; i++) {
      c.fillStyle = 'rgba(202,254,255,' + rng() + ')'
      c.fillRect(rng() * 1024, rng() * 660, rng() * 2.6, rng() * 2.6)
    }
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 33; i++) {
        const x = rng() * 1024
        tower(
          c,
          x,
          815,
          9 + rng() * 14,
          134 + rng() * 320 + Math.abs(x - 512) * 0.46 - l * 40,
          ['#2979b8', '#134e93', '#092e69'][l],
          '#68dbff',
          rng,
        )
      }
    tower(c, 512, 824, 31, 309, '#071c4c', '#b2ffff', rng)
  })
  const arcade = paint(1024, (c) => {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        const x = 512 + s * (188 + i * 119)
        tower(c, x, 863, 31, 425 + i * 42, '#040f32', '#50c9e6', rng)
      }
    for (const [base, count, h] of [
      [738, 8, 157],
      [958, 6, 209],
    ]) {
      const w = 1024 / count
      c.fillStyle = '#06102c'
      c.fillRect(0, base - h - 32, 1024, h + 32)
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5) * w
        arch(c, x, base + 2, w * 0.41, h)
        c.globalCompositeOperation = 'destination-out'
        c.fill()
        c.globalCompositeOperation = 'source-over'
        c.lineWidth = 3
        c.strokeStyle = '#248bc6'
        c.stroke()
        c.fillStyle = '#9affff'
        c.fillRect(x - w * 0.5 - 2, base - h - 62, 4, 36)
        for (let j = -4; j <= 4; j++) c.fillRect(x + (j * w) / 10, base - h - 26, 1.7, 13)
      }
      for (const d of [0, 5, 26]) {
        c.fillStyle = '#33b7dc'
        c.fillRect(0, base - h - d - 3, 1024, 2)
      }
    }
  })
  const glass = new T.ShaderMaterial({
    uniforms: { city: { value: city }, arcade: { value: arcade }, time: { value: 0 } },
    vertexShader: `varying vec2 p;varying vec2 shift; varying float phase;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        vec3 eye=cameraPosition-w.xyz;
        p=uv*2.-1.;
        shift=vec2(dot(eye,modelMatrix[0].xyz),eye.y)/max(5.,abs(eye.z));
        phase=modelMatrix[3].x*.11+modelMatrix[3].z*.14;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader: `uniform float time;uniform sampler2D city,arcade;varying vec2 p,shift;varying float phase;
      void main(){
        float edge=min(1.-abs(p.x),1.-.32*abs(p.x)-abs(p.y));
        if(edge<0.) discard;
        vec2 u=vec2(p.x*.254,p.y*.46)+vec2(.5,.53);
        float water=max(0.,.24-u.y);
        float ripple=sin(u.y*294.+time*2.)*cos(u.y*177.-time*1.1);
        u.y+=water*2.;
        u.x+=water*ripple*.095;
        vec2 drift=clamp(shift,vec2(-1.),vec2(1.));
        vec2 farUV=u-drift*vec2(.136,.071)+vec2(sin(phase)*.07,0.);
        vec3 sky=texture2D(city,farUV).rgb;
        vec2 offset=farUV-vec2(.5,.71+.056*sin(phase));
        float moon=1.-smoothstep(.067,.07,length(offset));
        float crescent=smoothstep(.062,.065,length(offset+vec2(.036+.09*step(0.,cos(phase)),.021)));
        float openSky=smoothstep(.47,.67,sky.b);
        sky+=openSky*(vec3(.11,.41,.42)*exp(-length(offset)*8.)+vec3(.79,.64,.74)*moon*crescent);
        vec4 arch=texture2D(arcade,u-drift*vec2(.059,.026)).rgba;
        vec3 c=mix(sky,arch.rgb,arch.a);
        c*=c*1.04;
        c=mix(c,c.bgr*vec3(.33,1.,2.)+vec3(.0,.01,.14),.32*(.5+.5*sin(phase)));
        c*=1.-smoothstep(.0,.13,water)*(.54+.31*ripple);
        float mist=sin(21.*u.x+3.*sin(u.y*7.+phase)+time*.58);
        c+=vec3(.014,.092,.13)*pow(.5+.5*mist,4.);
        c+=vec3(.13,.74,1.)*exp(-edge*16.);
        gl_FragColor=vec4(c,1.);
      }`,
  })
  return { glass, city, arcade }
}

function tracery(c) {
  const rng = seed(11747)
  c.translate(256, 256)
  const grad = c.createRadialGradient(0, 0, 7, 0, 0, 375)
  grad.addColorStop(0, '#ffd7fd')
  grad.addColorStop(0.42, '#a85def')
  grad.addColorStop(0.72, '#703ab0')
  grad.addColorStop(1, '#352465')
  c.fillStyle = grad
  c.fillRect(-256, -256, 512, 512)
  for (let i = 0; i < 16; i++) {
    c.rotate(PI / 8)
    c.strokeStyle = '#201634'
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(0, 22)
    c.bezierCurveTo(41, 126, 37, 182, 0, 232)
    c.bezierCurveTo(-37, 182, -41, 126, 0, 22)
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = '#edb0ff'
    c.stroke()
    for (const s of sides) {
      c.strokeStyle = '#291646'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(0, 230)
      c.lineTo(59 * s, 315)
      c.stroke()
    }
    c.fillStyle = '#ffc9ff'
    c.fillRect(-2, 72, 4, 100)
  }
  for (const r of [22, 44, 202, 229, 248]) {
    c.beginPath()
    c.arc(0, 0, r, 0, 2 * PI)
    c.strokeStyle = '#281844'
    c.lineWidth = 7
    c.stroke()
    c.strokeStyle = '#d58cfc'
    c.lineWidth = 1.5
    c.stroke()
  }
  for (let i = -256; i < 256; i += 16)
    for (let j = -256; j < 256; j += 24) {
      c.fillStyle = rng() > 0.5 ? '#12062633' : '#d39bff24'
      c.fillRect(i, j, 16, 24)
      c.strokeStyle = '#17092666'
      c.lineWidth = 1
      c.strokeRect(i, j, 16, 24)
    }
}

export function mirrorHall(group, g, moving) {
  const { glass, city, arcade } = reflection()
  const pattern = paint(512, tracery)
  pattern.colorSpace = T.SRGBColorSpace
  // The scene's default outdoor fog is orange. These are self-lit panes
  // in the enclosed hall, like the city panels below them.
  const violet = new T.MeshBasicMaterial({
    map: pattern,
    fog: false,
    side: T.DoubleSide,
    color: new T.Color(0.63, 0.69, 1.02),
  })
  const windowMat = new T.MeshBasicMaterial({
    map: pattern,
    fog: false,
    color: new T.Color(1.21, 1.24, 1.56),
  })
  const pane = new T.CircleGeometry(1, 72)
  const vault = new T.PlaneGeometry(24, 115.5, 32, 11)
  const pos = vault.attributes.position,
    uv = vault.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i)
    const h = 38.22 - 0.57 * Math.abs(u) - 0.0018 * u ** 3 * Math.sign(u) - 0.013 * u * u
    pos.setXYZ(i, u, h, v)
    uv.setXY(i, u / 24 + 0.5, v / 21 + 2.75)
  }
  for (const x of [90, 114, 138, 162]) {
    const roof = new T.Mesh(vault, violet)
    roof.position.set(x, 0, -196.5)
    group.add(roof)
  }
  for (const x of [90, 114, 138, 160]) {
    const r = x === 114 ? 9.12 : 6.48
    const window = new T.Mesh(pane, windowMat)
    window.position.set(x, 27, -247.7)
    window.scale.setScalar(r)
    group.add(window)
    for (const d of [r * 0.86, r, r + 0.48, r + 0.96])
      g.hoop(d === r ? gold : brass, [x, 27, -247.4], d, 0.18)
    glow(group, 0xd66cff, x, 27, -246.6, r * 2.35, 0.43)
    for (const s of sides) {
      const p = (u, y, v = 0.1) => [x + u * s, y, -247 + v]
      const path = [p(11.9, 17), p(11.7, 27), p(8, 34), p(0, 39)]
      g.arc(slate, path, [0.79, 0.93, 0.74, 0.46], 24)
      g.arc(
        brass,
        path.map(([u, h, z]) => [u, h - 0.31, z + 0.64]),
        [0.167, 0.22, 0.21, 0.14],
        24,
      )
      for (let j = 0; j < 4; j++) {
        const d = 9.94 - j * 0.84
        const flank = [p(d, 17), p(d - 0.94, 20), p(d - 3, 21), p(0, 22)]
        if (x !== 114) g.arc(j % 2 ? stone : brass, flank, [0.43, 0.34, 0.23, 0.09])
      }
    }
  }
  g.box(slate, [103, 29, -249.5], 52, 22, 2.1)
  g.box(slate, [159.5, 29, -249.5], 25, 22, 2.1)
  const voussoir = new T.Shape()
  voussoir.moveTo(-9, 40)
  voussoir.lineTo(-9, 18)
  voussoir.quadraticCurveTo(-7.3, 19.84, 0, 22.72)
  voussoir.quadraticCurveTo(7.3, 19.84, 9, 18)
  voussoir.lineTo(9, 40)
  voussoir.closePath()
  g.add(
    new T.ExtrudeGeometry(voussoir, { depth: 6.42, bevelEnabled: false, curveSegments: 18 }),
    slate,
    [138, 0, -254.87],
  )
  for (const s of sides) {
    const lip = (u, y) => [138 + s * u, y, -248.28]
    g.arc(gold, [lip(10, 17.92), lip(8, 19.45), lip(0, 22.94)], [0.24, 0.35, 0.15])
    g.arc(stone, [lip(10.3, 18.16), lip(8, 19.87), lip(0, 23.5)], [0.68, 0.78, 0.39])
  }
  // Anchor the organ loft only where the ground plan already has stone.
  // The actual north exit is an eighteen-metre gap over the high terrace.
  g.box(slate, [108, 24, -255.81], 42, 18, 1.66)
  for (let x = 90; x <= 126; x += 6) {
    for (const s of sides) {
      const p = (u, y) => [x + s * u, y, -254.91]
      g.arc(stone, [p(2.84, 0.18), p(2.8, 11), p(2.02, 14), p(0, 16.9)], [0.32, 0.19, 0.24, 0.14], 15)
      g.arc(brass, [p(2.4, 0.15), p(2.38, 11), p(1.45, 13), p(0, 15.8)], [0.091, 0.084, 0.096, 0.064])
      for (const q of sides) {
        const l = (u, y) => p(1.12 + q * u, y)
        g.arc('#bc94ff', [l(0.72, 2), l(0.72, 10), l(0, 12.67)], [0.042, 0.059, 0.03])
      }
    }
  }
  for (const s of sides) {
    const u = s < 0 ? 128.1 : 147.9
    for (const h of [0, 5, 12, 17, 18]) g.rod(brass, [u, h, -255], [u, h + 0.38, -255], 0.94, 1.03)
    g.rod(stone, [u, 0, -255.2], [u, 28, -255.2], 0.79, 0.65)
    for (let i = 0; i < 3; i++) {
      const at = (d, h) => [138 + s * d, h, -254.8 + i * 0.49]
      g.arc(
        i === 1 ? gold : slate,
        [at(9.9, 13), at(9.5, 17), at(6.7, 19), at(0, 22)],
        [0.43, 0.68, 0.59, 0.22],
        24,
      )
    }
    const p = (d, h) => [138 + s * d, h, -253.35]
    g.arc('#7ffaff', [p(9.7, 10), p(9.35, 16.4), p(6.35, 18.48), p(0, 21.5)], [0.074, 0.12, 0.13, 0.06], 20)
    glow(group, 0x68eaff, u, 12, -253.7, 11, 0.7)
  }
  for (const x of [78, 102, 126, 150, 174]) {
    for (const h of [26.2, 26.8, 27.18])
      g.rod(h === 26.8 ? brass : slate, [x, h, -254], [x, h, -138], h === 26.8 ? 0.71 : 1.04)
  }
  for (const x of [78, 102, 126, 150, 174]) {
    for (const z of [-174, -210]) {
      for (const s of sides) {
        // Gather each diagonal rib into a capital over the existing pier.
        for (const y of [26.9, 27.8, 28.6])
          g.rod(y === 27.8 ? gold : slate, [x, y, z], [x, y + 0.42, z], 5.26, 5.58, 8)
        for (const q of sides) {
          const p = (u, y, v) => [x + s * u, y, z + q * v]
          const arc = [p(3.2, 27, 3), p(4.5, 31, 5), p(7, 34, 11), p(12, 37.88, 18)]
          g.arc(slate, arc, [1.22, 0.75, 0.51, 0.22], 22)
          g.arc(
            brass,
            arc.map(([a, b, c]) => [a, b - 0.5, c]),
            [0.18, 0.16, 0.13, 0.06],
            22,
          )
        }
      }
    }
  }
  moving.push((t) => {
    glass.uniforms.time.value = t
  })
  const release = group.userData.release
  group.userData.release = () => {
    release?.()
    for (const resource of [city, arcade, pattern, violet, windowMat, pane, vault]) resource.dispose()
  }
  return glass
}

export function pier(g, x, z, h) {
  for (const s of sides) {
    for (const q of sides) {
      const a = (u, y, d = 0.23) => [x + s * (4.2 + d), h + y, z + u * q]
      g.arc(brass, [a(3.64, 1), a(3.4, 13), a(2.61, 16), a(0, 19)], [0.17, 0.23, 0.17, 0.082], 18)
      for (const i of [0, 1]) {
        const p = (u, y) => a(u + i * 0.62, y, 0.34)
        g.arc(
          i ? gold : cyan,
          [p(0.12, 2.3), p(1.65, 7), p(1.34, 11), p(0, 15)],
          [0.036, 0.1, 0.048, 0.018],
          16,
          5,
        )
      }
    }
    for (const r of [2.28, 1.91]) g.hoop(r > 2 ? brass : gold, [x + s * 4.68, h + 9, z], r, 0.108, 0, PI / 2)
    g.rod(cyan, [x + s * 4.56, h + 7.61, z], [x + s * 4.56, h + 9, z], 0, 0.44, 5)
    g.rod(cyan, [x + s * 4.56, h + 9, z], [x + s * 4.56, h + 10.39, z], 0.44, 0, 5)
    for (const q of sides) {
      const p = (w, y, v) => [x + s * w, y, z + q * v]
      for (const a of [h + 0.47, h + 2.05, h + 18.74, 26.4]) {
        g.rod(brass, p(4.12, a - 0.26, 6.23), p(4.12, a + 0.29, 6.23), 0.68, 0.54, 8)
        g.rod(gold, p(4.12, a + 0.04, 6.23), p(4.12, a + 0.13, 6.23), 0.71)
      }
      g.rod(stone, p(4.12, 0, 6.23), p(4.12, 26, 6.23), 0.45, 0.38)
      g.rod(gold, p(4.4, 0, 6.52), p(4.4, 26, 6.52), 0.084)
      const filigree = [
        p(3.91, h + 13.9, 6.96),
        p(3.42, h + 17.67, 6.96),
        p(1.91, h + 19.26, 6.96),
        p(0, h + 21.4, 6.96),
      ]
      g.arc(brass, filigree, [0.11, 0.22, 0.14, 0.04], 16, 6)
      const a = h + 2.35
      for (let i = 0; i < 2; i++) {
        const u = 0.93 + i * 1.77
        for (const sign of sides) {
          const start = (w, y) => p(u + sign * w, a + y, 6.77)
          g.arc(brass, [start(0.77, -1.69), start(0.63, -0.58), start(0, -0.08)], [0.085, 0.068, 0.036], 7, 5)
        }
        g.rod(cyan, p(u, a - 1.6, 6.79), p(u, a - 0.64, 6.79), 0.13, 0, 6)
      }
      for (const dx of [0, 1.1]) {
        const u = 4.18 - dx
        g.rod(slate, p(u, 21.5, 6.28), p(u, 27.8, 6.28), 0.41, 0.31)
        g.rod(gold, p(u, 26.24, 6.28), p(u, 29.24, 6.28), 0.5, 0)
      }
    }
  }
}
