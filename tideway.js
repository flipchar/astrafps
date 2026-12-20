import { arcades, shellTime } from './belfry.js'
import * as T from 'three'
import { tideway } from './atlas.js'
import { glow } from './art.js'
const { cos, sin, PI } = Math
const teal = 0x116176,
  ink = 0x172039,
  brass = 0xb36a31,
  lit = 0xffd692,
  foam = '#51fff3',
  sun = '#ffa63d'
// Suspended shell vaults. Local u follows the deck, v goes across it.
export function tideArcade(group, batch, moving) {
  const f = batch(-180, 48)
  f.finish(0.72)
  const point = (x, y, z) => [x, y, z]
  f.rod(ink, point(-180, -1, 48), point(-180, 9, 48), 2.1, 1.96, 16)
  for (const y of [0.5, 6.7, 8.75]) f.hoop(brass, [-180, y, 48], 2.08, 0.16, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8,
      p = (r, y) => [-180 + cos(a) * r, y, 48 + sin(a) * r]
    f.rod(i % 2 ? brass : teal, p(2.07, 0.6), p(2.03, 8.8), 0.13, 0.19)
    f.rod(foam, p(2.17, 1.6), p(2.13, 6.35), 0.043)
    f.arc(
      i % 2 ? brass : teal,
      [p(2, 8.7), p(1.47, 11), p(2.1, 12.5), p(3.9, 13.7)],
      [0.38, 0.29, 0.45, 0.75],
    )
  }
  for (const [index, [x, z, across]] of arcades.entries()) {
    shellField(group, moving, index, x, z, across)
    const b = batch(x, z)
    b.finish(0.74)
    const p = (u, y, v) => [x + (across ? u : v), 14.5 + y, z + (across ? v : u)]
    for (const s of [-1, 1]) {
      for (let i = -1; i <= 1; i++) {
        const u = i * 8
        const at = (a, r) => p(u, 1.2 + r * cos(a), r * sin(a))
        for (let j = 0; j < 8; j++) {
          const a = ((j * PI) / 16) * s,
            c = (((j + 1) * PI) / 16) * s
          b.rod(teal, at(a, 5.08), at(c, 5.08), 0.33, 0.33, 10)
          b.rod(lit, at(a, 4.76), at(c, 4.76), 0.071)
          b.rod(foam, at(a, 4.68), at(c, 4.68), 0.028)
          b.rod(brass, at(a, 5.1), at(c, 5.95), 0.12, 0.025)
        }
        b.rod(teal, p(u, -0.53, 4.51 * s), at((PI / 2) * s, 5.08), 0.46, 0.32)
        for (const y of [0.07, 0.24, 0.47]) b.hoop(brass, p(u, y, (4.67 + y * 0.24) * s), 0.46, 0.063, PI / 2)
        b.rod(brass, p(u, -0.68, 3.98 * s), p(u, -2.16, 4.62 * s), 0.49, 0.018)
      }
      for (const side of [-1, 1]) {
        const q = (u, y, v = 4.96) => p(side * u, y, v * s)
        for (const [y, c] of [
          [1.55, brass],
          [1.37, foam],
          [1.18, teal],
        ]) {
          b.arc(
            c,
            [q(0, y + 0.61), q(2, y + 0.92), q(4, y + 0.32), q(6, y + 0.94), q(8, y + 0.61)],
            [0.076, 0.086, 0.102, 0.086, 0.076],
          )
        }
        for (let j = 0; j <= 8; j++) {
          const u = j * 1.0,
            tip = 3.12 + 4.57 * (1 - u / 9) ** 1.5
          const line = [
            q(u, 1.9),
            q(u * 0.98, 3.35, 5.4),
            q(u * 0.93, tip - 0.22, 5.78),
            q(u * 0.88, tip, 6.07),
          ]
          b.arc(j % 2 ? teal : brass, line, [0.32, 0.37, 0.24, 0.014], 10, 6)
          b.rod(j % 2 ? sun : lit, q(u, 2.1, 4.77), q(u * 0.92, tip - 0.2, 5.5), 0.073, 0.018)
        }
        for (let i = 0; i < 12; i++) {
          const a = i * 0.89
          b.rod(brass, q(a, 0.064, 3.21), q(a + 0.75, 0.064, 3.21), 0.053)
          b.rod(foam, q(a, 0.074, 3.05), q(a + 0.74, 0.074, 3.05), 0.036)
        }
      }
    }
    for (let j = 0; j < 27; j++) {
      const a = (j - 13) * 0.116
      b.rod(j % 3 ? brass : lit, p(0, 6.3, 0), p(0, 6.25 + 3.1 * cos(a), 4.3 * sin(a)), 0.145, 0.043)
    }
    b.oval(teal, p(0, 5.94, 0), 1.05, 1.05, 1.05)
    b.hoop(lit, p(0, 5.94, 0), 1.08, 0.14, 0, across ? PI / 2 : 0)
    for (const s of [-1, 1]) b.hoop(sun, p(s * 0.59, 5.94, 0), 0.9, 0.05, 0, across ? PI / 2 : 0)
    glow(group, sun, ...p(0, 5.94, 0), 3.7, 0.45)
  }
  // Paired inlaid curves follow each turn in both directions.
  for (const [x, z, s] of [
    [-198, 54, -1],
    [-210, 88, 1],
  ]) {
    const trim = batch(x, z)
    for (const r of [4.1, 7.9]) {
      const at = (a, y) => [x + s * r * cos(a), y, z + s * r * sin(a)]
      for (let i = 0; i < 20; i++) {
        const a = (i * PI) / 40
        trim.rod(brass, at(a, 14.555), at(a + PI / 40, 14.555), 0.095)
        trim.rod(i % 3 ? foam : sun, at(a, 14.646), at(a + PI / 44, 14.646), 0.049)
      }
    }
  }
  const { x, z } = tideway
  const a = batch(x, z)
  for (const [r, c, w] of [
    [2.55, brass, 0.16],
    [2.39, foam, 0.064],
    [1.97, teal, 0.18],
    [1.76, foam, 0.049],
  ])
    a.hoop(c, [x, 0.096, z], r, w, PI / 2, 0, 0, 56)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++)
      a.rod(foam, [x + s * 1.14, 0.135, z + 1.35 - j * 1.04], [x, 0.135, z + 0.64 - j * 1.04], 0.046, 0.072)
    for (let j = 0; j < 3; j++)
      a.rod(foam, [x + s * 0.79, 0.58 + j * 0.52, z - 2.1], [x, 1.04 + j * 0.52, z - 2.1], 0.049, 0.081)
    for (let j = 0; j < 3; j++) {
      const offset = s * (2.45 + j * 0.39)
      a.arc(
        brass,
        [
          [x + offset, 0.12, z],
          [x + offset, 0.33, z - 1],
          [x + offset * 0.91, 0.38, z - 1.6],
          [x + offset * 0.71, 0.1, z - 2.42],
        ],
        [0.17, 0.23, 0.16, 0.017],
      )
    }
  }
  // Thin, broken streams rise on the two sides of the actual flight.
  const jets = new T.InstancedMesh(
    new T.IcosahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0x64efff, transparent: true, opacity: 0.83 }),
    160,
  )
  jets.frustumCulled = false
  const marker = new T.Object3D()
  group.add(jets)
  moving.push((time, g) => {
    jets.visible = Math.hypot(g.p.x - x, g.p.z - z) < 76
    if (!jets.visible) return
    for (let i = 0; i < 160; i++) {
      const u = (i * 0.618034 + time * (0.47 + 0.034 * (i % 6))) % 1
      const y = u * 14.5 + 14 * tideway.duration ** 2 * u * (1 - u)
      marker.position.set(
        x + (i % 2 ? 1 : -1) * (2.45 + 0.53 * sin(i * 7 + u * 6)),
        0.12 + y + 0.31 * cos(i),
        z - 24 * u,
      )
      marker.rotation.x = Math.atan2(14.5 + 14 * tideway.duration ** 2 * (1 - 2 * u), 24)
      marker.scale.set(0.034, 0.033, 0.07 + (i % 4) * 0.078)
      marker.updateMatrix()
      jets.setMatrixAt(i, marker.matrix)
    }
    jets.instanceMatrix.needsUpdate = true
  })
}
// Transparent curved canopy matches the crest and spring line of each arch.
function shellField(group, moving, index, x, z, across) {
  const pos = [],
    uv = [],
    indices = []
  for (let i = 0; i <= 34; i++) {
    const a = ((Math.max(1, Math.min(33, i)) - 17) * PI) / 32
    const y = i === 0 || i === 34 ? 0 : 1.2 + 4.74 * cos(a)
    for (let j = 0; j < 2; j++) {
      pos.push(4.74 * sin(a), y, j ? 8 : -8)
      uv.push(i / 34, j)
    }
    const k = i * 2
    if (i < 34) indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: { age: { value: 0 } },
    vertexShader: `varying vec2 q;
   void main(){q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;
  uniform float age;
  void main(){
    float u=abs(q.x-.5)*17.;
    float v=abs(q.y-.5)*16.;
    float d=length(vec2(u,v));
    float wave=age*21.-d;
    float crest=exp(-abs(wave)*2.1);
    float beam=exp(-abs(fract((d-age*6.)*.29)-.5)*22.);
    float edge=exp(-min(8.-v,8.5-u)*6.);
    float phase=fract((v+u*.44+.21*sin(u*2.7-age*7.))*.71-age*1.7);
    float thread=pow(max(0.,1.-abs(phase-.5)*2.),12.);
    float mask=max(.66*edge,smoothstep(-.65,.18,wave))*(1.-smoothstep(2.75,3.,age));
    vec3 col=mix(vec3(.03,.81,1.),vec3(1.,.79,.24),max(crest,edge));
    gl_FragColor=vec4(col,mask*(.082+.42*thread+.51*beam+.62*edge+.7*crest));
  }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.rotation.y = across ? PI / 2 : 0
  mesh.position.set(x, 14.5, z)
  mesh.visible = false
  group.add(mesh)
  moving.push((t, g) => {
    const age = g.time - g.gates[index].last
    mesh.visible = age >= 0 && age < shellTime
    mat.uniforms.age.value = age
  })
  mesh.userData.release = () => mat.dispose()
}
