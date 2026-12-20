import * as T from 'three'
import { breaker } from './breaker.js'
import { channel, center, outflow, spout } from './current.js'
import { elevation } from './layouts.js'
import { stone } from './finish.js'
import { PI, cos, sin, glow } from './art.js'

const brass = 0xcb8b47,
  gold = 0xf6be64,
  jade = 0x1c6965,
  deep = 0x142938,
  lit = '#4dfcec'
export function aqueduct(group, batch, moving, terrain) {
  const { start, end, half } = channel
  const floor = (x, w) => elevation(terrain, x, center(x) + w)
  // Bronze collars and hanging reeds on the open arcade, kept within the
  // shadow of the existing masonry along the south running lane.
  for (let x = -165; x <= -99; x += 11) {
    const f = batch(x, -64)
    f.finish(0.74)
    const axis = (y) => [x, y, -64]
    for (const y of [5, 10, 15.7]) {
      f.rod(deep, axis(y - 0.53), axis(y + 0.35), 1.48, 1.43, 12)
      f.rod(brass, axis(y - 0.57), axis(y - 0.42), 1.55, 1.55, 12)
      f.rod(gold, axis(y + 0.24), axis(y + 0.39), 1.49, 1.56, 12)
      f.rod(jade, axis(y + 0.39), axis(y + 0.93), 1.56, 1.23, 12)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const p = (r, y) => [x + r * cos(a), y, -64 + r * sin(a)]
      f.rod(brass, p(1.34, 5.3), p(1.25, 15.4), 0.072, 0.109, 6)
      f.rod(jade, p(1.25, 15.2), p(1.44, 12.2), 0.34, 0, 6)
      f.rod(lit, p(1.5, 15.2), p(1.43, 13.1), 0.061, 0.012, 5)
    }
    for (const s of [-1, 1]) {
      if ((x === -165 && s < 0) || (x === -99 && s > 0)) continue
      const p = (u, y) => [x + s * u, y, -65.1]
      f.arc(
        jade,
        [p(0, 15.35), p(0.93, 18.86), p(2.55, 21.13), p(5.5, 22.72)],
        [0.39, 0.51, 0.34, 0.15],
        18,
        8,
      )
      const rim = (u, y) => [x + s * u, y, -65.49]
      f.arc(
        gold,
        [rim(0, 15.5), rim(1.14, 18.86), rim(2.75, 21.04), rim(5.5, 22.59)],
        [0.08, 0.16, 0.13, 0.073],
        18,
        6,
      )
    }
  }
  // Recessed turquoise jewels pick out the two piers on the bend.
  for (const x of [-81.5, -70.5]) {
    const f = batch(x, -74)
    f.finish(0.8)
    for (const y of [8.14, 15.96]) {
      f.rod(deep, [x, y - 0.27, -74], [x, y + 0.24, -74], 2.42, 2.4, 16)
      for (const d of [-0.3, 0.24]) f.rod(brass, [x, y + d, -74], [x, y + d + 0.1, -74], 2.46, 2.46, 16)
    }
    for (let i = -1; i <= 5; i++) {
      const a = (i * PI) / 4
      const p = (t, y, r) => [x - r * cos(a + t), y, -74 + r * sin(a + t)]
      f.rod(jade, p(0, 8.35, 2.15), p(0, 15.7, 2.15), 0.17, 0.25, 7)
      for (const s of [-1, 1]) {
        f.arc(
          brass,
          [p(0, 9, 2.28), p(0.17 * s, 11.3, 2.3), p(0.18 * s, 13.2, 2.3), p(0, 15.8, 2.32)],
          [0.04, 0.082, 0.077, 0.13],
          12,
          6,
        )
      }
      f.rod(gold, p(0, 10.22, 2.31), p(0, 12.1, 2.35), 0.003, 0.26, 6)
      f.rod(gold, p(0, 12.1, 2.35), p(0, 14.4, 2.31), 0.26, 0.003, 6)
      f.oval(lit, p(0, 12.1, 2.45), 0.138, 0.39, 0.138)
    }
  }
  // Closely sampled ribbons hug the intersection of both terrace slopes.
  const length = end - start + 28.6
  const strip = new T.PlaneGeometry(length, half * 2, 640, 16)
  const pos = strip.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + start + length / 2,
      w = pos.getY(i)
    const [u, v] = x > end ? outflow(x - end, w) : [x, center(x) + w]
    pos.setXYZ(i, u, elevation(terrain, u, v) + 0.106, v)
  }
  const water = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec3 at;
   void main(){at=vec3(uv.x*${length}+${start}.0,position.y,(uv.y-.5)*3.72);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 at;uniform sampler2D grain;uniform float clock;
   void main(){
     float w=at.z;
     vec2 st=vec2(at.x-clock*8.,w);
     vec3 a=texture2D(grain,st*vec2(.044,.27)).rgb;
     vec3 b=texture2D(grain,vec2(st.x*.086,w*.43)+a.xy*.075+vec2(clock*.14,0.)).rgb;
     float f=abs(w+.045*(b.x-.5));
     float ripple=pow(max(0.,1.-abs(a.y+b.z-1.)*5.),3.);
     float seam=smoothstep(1.46,1.9,f+.14*a.g);
     vec3 c=mix(vec3(.006,.055,.134),vec3(.034,.65,.66),a.x*b.g*1.7);
     float wave=pow(.5+.5*cos(st.x*.9+f*1.12+b.g*.59),16.);
     c+=vec3(.47,1.,.92)*(ripple*.19+wave*.26+seam*(.34+b.r*.55));
     // Counter-moving ripples break the narrow sunlit glints on both banks.
     float eddy=.11*sin(at.x*1.1-w*4.+clock*3.)+.04*sin(at.x*3.+clock*2.);
     float wake=1.-smoothstep(.012,.056,abs(f-1.42+eddy+.08*(b.r-.5)));
     float caustic=pow(max(0.,1.-abs(a.g+b.x-1.)*7.),2.);
     float run=pow(.5+.5*cos((at.x-clock*22.)*.64-f*1.8+a.g*.84),6.);
     c+=vec3(.69,.96,1.)*(wake*(.33+.54*run)+caustic*.14+run*.11);
     c*=.77+.23*smoothstep(.85,1.56,f);
     gl_FragColor=vec4(c,1.);
   }`,
  })
  const river = new T.Mesh(strip, water)
  river.userData.release = () => {
    strip.dispose()
    water.dispose()
  }
  group.add(river)
  fountain(group, batch, moving, terrain)
  for (let x = start; x < end; x += 2) {
    const z = center(x)
    const f = batch(x, z)
    f.finish(0.73)
    for (const s of [-1, 1]) {
      const w = half * s
      const edge = (u) => [u, floor(u, w) + 0.11, center(u) + w]
      for (let i = 0; i < 4; i++) f.rod(brass, edge(x + i * 0.5), edge(x + i * 0.5 + 0.5), 0.084, 0.084, 6)
      if ((x - start) % 8 === 0) {
        for (const off of [0, 0.74]) {
          const u = x + off
          for (const [color, y, r] of [
            [deep, 0.151, 0.118],
            [lit, 0.218, 0.079],
          ]) {
            f.rod(
              color,
              [u, floor(u, s * 1.37) + y, center(u) + s * 1.37],
              [u + 0.83, floor(u + 0.83, s * 0.22) + y, center(u + 0.83) + s * 0.22],
              r * 0.65,
              r,
              6,
            )
          }
        }
      }
    }
  }
  // The ribbed canopy ends in suspended finials well above jumping height.
  for (const x of [-176, -154, -132, -110, -88, -66]) {
    const z = center(x)
    const f = batch(x, z)
    const crown = floor(x, 0) + 11.6
    for (const s of [-1, 1]) {
      const start = [x, crown - 4.9, z + s * 6.7]
      const top = [x, 30.5, z + s * 8.6]
      f.rod(brass, start, top, 0.099, 0.063)
      f.rod(jade, top, [x, 30.5, z], 0.41, 0.16)
      f.rod(gold, top, [x, 33, z + s * 8.6], 0.36, 0)
      f.rod(brass, [x, crown + 0.65, z], [x, 30.5, z], 0.12)
    }
    f.finish(0.76)
    for (const s of [-1, 1]) {
      const p = (w, y, u = 0) => [x + u, crown + y, z + s * w]
      const path = [p(6.7, -5.3), p(6.25, -3.1), p(4.85, -1.62), p(2.16, -0.71), p(0, 0.68)]
      f.arc(jade, path, [0.43, 0.47, 0.42, 0.29, 0.12], 22, 8, 0.03)
      for (const q of [-1, 1]) {
        f.arc(
          brass,
          path.map(([u, y, v]) => [u + q * 0.38, y, v]),
          [0.123, 0.163, 0.136, 0.092, 0.03],
          19,
        )
        for (let j = 0; j < 4; j++) {
          const a = j * 0.7
          f.arc(
            j % 2 ? jade : gold,
            [
              p(5.9, -3, q * 0.34),
              p(5.1 - a * 0.37, -2.1, q * 0.41),
              p(4.9 - a, -0.31 + a * 0.33, q * 0.44),
              p(4.53 - a * 1.32, 1.8 + a * 0.23, q * 0.31),
            ],
            [0.081, 0.32, 0.23, 0.002],
            11,
            6,
          )
        }
      }
      f.arc(
        lit,
        [p(6.68, -5.36), p(5.8, -3.32), p(4.62, -2), p(2, -1), p(0, 0.3)],
        [0.028, 0.084, 0.067, 0.041, 0.002],
        20,
        6,
      )
      for (let j = 0; j < 3; j++) {
        const w = 3.1 + j * 1.36
        f.rod(brass, p(w, -1.35 - j * 0.39), p(w, -2.8 - j * 0.8), 0.049)
        f.oval(lit, p(w, -2.86 - j * 0.8), 0.097, 0.41, 0.097)
      }
      f.rod(brass, p(6.7, -5.31), p(6.7, -3.91), 0.28, 0.56, 12)
      f.rod(gold, p(6.7, -5.24), p(6.7, -6.27), 0.28, 0)
    }
    for (const r of [0.88, 1.13, 1.31])
      f.hoop(r === 1.13 ? lit : brass, [x, crown - 1.6, z], r, 0.069, 0, PI / 2, 0, 32)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      const ray = (r) => [x, crown - 1.6 + r * sin(a), z + r * cos(a)]
      f.rod(gold, ray(1.27), ray(j % 3 ? 1.54 : 1.88), 0.12, 0.001, 5)
    }
    f.oval(lit, [x, crown - 1.61, z], 0.41, 0.84, 0.41)
    glow(group, 0x55ffe9, x, crown - 1.6, z, 5, 0.65)
  }
  const crest = breaker(stone.uniforms)
  group.add(crest)
  moving.push((time, g) => {
    const w = g.journey?.crest
    crest.visible = !!w
    if (w) crest.position.copy(w)
  })
}

function fountain(group, batch, moving, terrain) {
  const { x, z, target, duration } = spout
  const f = batch(x, z)
  f.finish(0.78)
  const point = (d, w, h) => {
    const [u, v] = outflow(d, w)
    return [u, elevation(terrain, u, v) + h, v]
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 55; i++)
      f.rod(
        brass,
        point(i * 0.5, side * 1.86, 0.13),
        point((i + 1) * 0.5, side * 1.86, 0.13),
        0.082,
        0.082,
        6,
      )
    for (const d of [1, 5, 9, 13, 17, 22, 25]) {
      for (const off of [0, 0.71]) {
        const a = d + off
        for (const [color, h, r] of [
          [deep, 0.16, 0.13],
          [lit, 0.24, 0.078],
        ]) {
          f.rod(color, point(a, side * 1.28, h), point(a + 0.51, side * 0.77, h), r * 0.71, r, 6)
          f.rod(color, point(a + 0.51, side * 0.77, h), point(a + 0.96, side * 0.14, h), r, r, 6)
        }
      }
    }
  }
  // The winged basin is flush with the court. Its outer feathers sweep
  // toward the same high walk as the two strings of airborne droplets.
  const p = (u, y, v) => [x + u, y, z + v]
  f.rod(deep, p(0, 0.01, 0), p(0, 0.13, 0), 3.12, 3, 48)
  for (const r of [1.73, 2.24, 2.5, 2.92]) f.hoop(r === 2.5 ? lit : gold, p(0, 0.15, 0), r, 0.065, PI / 2)
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    f.rod(jade, p(2.6 * cos(a), 0.145, 2.6 * sin(a)), p(2.86 * cos(a), 0.145, 2.86 * sin(a)), 0.105, 0.035, 5)
  }
  for (const s of [-1, 1]) {
    for (const a of [-0.7, 0.1, 0.9]) f.rod(lit, p(s * 1.1, 0.19, a - 0.59), p(0, 0.19, a), 0.08, 0.14, 6)
    for (let i = 0; i < 6; i++) {
      const q = (u, y, v) => p(s * u, y, v)
      const path = [
        q(2.6, 0.02, -0.7 + i * 0.26),
        q(3.2, 0.56, -0.61 + i * 0.38),
        q(3.73 + i * 0.21, 1.8 + i * 0.27, 0.2 + i * 0.49),
        q(3.18 + i * 0.56, 3.8 + i * 0.53, 1.1 + i * 0.54),
      ]
      f.arc(i % 2 ? jade : deep, path, [0.19, 0.47, 0.42, 0.001], 16, 8)
      f.arc(
        gold,
        path.map(([u, y, v]) => [u, y, v - 0.31]),
        [0.074, 0.12, 0.1, 0.002],
        16,
        6,
      )
      f.arc(
        lit,
        path.map(([u, y, v]) => [u - 0.34 * s, y, v]),
        [0.024, 0.08, 0.092, 0.002],
        16,
        6,
      )
    }
  }
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec3 norm;void main(){norm=normalMatrix*mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 norm;void main(){float edge=pow(1.-abs(normalize(norm).z),2.);gl_FragColor=vec4(mix(vec3(.045,.65,.82),vec3(.69,1.,1.),edge),.45+.53*edge);}`,
    }),
    192,
  )
  const dummy = new T.Object3D()
  drops.frustumCulled = false
  drops.userData.release = () => {
    drops.geometry.dispose()
    drops.material.dispose()
    drops.dispose()
  }
  group.add(drops)
  moving.push((time, g) => {
    drops.visible = !!(g.journey?.mask & 2) && Math.abs(g.p.x - x) < 100 && Math.abs(g.p.z - z) < 104
    if (!drops.visible) return
    for (let i = 0; i < 192; i++) {
      const s = i % 2 ? 1 : -1
      const t = (time / duration + i * 0.03427) % 1
      const a = i * 42.73
      const spread = sin(PI * t)
      const r = (0.033 + 0.022 * sin(a)) * (1 + spread)
      dummy.position.set(
        x + s * (1.79 + 0.41 * cos(a) + 0.9 * spread),
        0.25 + t * target.y + 14 * t * (1 - t) * duration ** 2 + spread * 0.65 * sin(a),
        z + (target.z - z) * t,
      )
      dummy.rotation.x = Math.atan2(target.z - z, target.y + 14 * (1 - 2 * t) * duration ** 2)
      dummy.scale.set(r, r * 4, r)
      dummy.updateMatrix()
      drops.setMatrixAt(i, dummy.matrix)
    }
    drops.instanceMatrix.needsUpdate = true
  })
}
