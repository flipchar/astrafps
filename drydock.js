import * as T from 'three'
import { PI, sin, cos, glow } from './art.js'
import { forge } from './forge.js'
import { stone, common } from './finish.js'
import { spring, skywalk } from './atlas.js'

const bronze = 0xba7334,
  gilt = 0xffc15e,
  cedar = 0x663431,
  iron = 0x242035,
  green = 0x135353
const teal = '#28ffde',
  fire = '#ff9c34'
export function drydock(group, map, batch, moving) {
  returningWind(group, moving)
  const ship = map.spans.find((b) => b.ship)
  const { x, z, w, h, d } = ship
  const f = batch(x, z)
  const pt = (u, y, v) => [x + u, y, z + v]
  const sides = [-1, 1]
  // Clinker strakes, tapering to the keel. The cargo lane below stays clear.
  for (let i = 0; i < 6; i++) {
    const width = w * (0.41 + 0.59 * Math.sqrt(i / 5))
    f.box(i % 2 ? green : 0x173b40, pt(0, 5.11 + i * 0.409, 0), width * 2, 0.52, d * 2)
    for (const s of sides) {
      const u = s * width
      f.rod(
        i % 3 ? bronze : teal,
        pt(u, 5.2 + i * 0.409, -d),
        pt(u, 5.2 + i * 0.409, d),
        i % 3 ? 0.06 : 0.095,
      )
      for (const end of sides) {
        f.arc(
          i % 2 ? green : bronze,
          [
            pt(u, 5.11 + i * 0.409, d * end),
            pt(u * 0.67, 5.33 + i * 0.49, (d + 2) * end),
            pt(0, 6.6 + i * 0.71, (d + 4 + i * 0.52) * end),
          ],
          [0.32, 0.42, 0.18],
          9,
        )
      }
    }
  }
  for (let i = -9; i <= 9; i++)
    f.box(i % 2 ? cedar : 0x855045, pt(i * 0.71, h - 0.064, 0), 0.694, 0.13, 2 * d)
  for (const s of sides) {
    for (const u of [2.4, 6.54]) f.box(gilt, pt(s * u, h + 0.011, 0), 0.075, 0.026, 2 * d)
    for (let j = -20; j <= 20; j += 4) {
      f.arc(
        bronze,
        [pt(0, 4.87, j), pt(s * 4.6, 5.15, j), pt(s * 6.66, 6.44, j), pt(s * 6.82, 7.68, j)],
        [0.13, 0.14, 0.21, 0.17],
        9,
      )
      const p = pt(s * 6.57, 6.69, j)
      f.hoop(gilt, p, 0.59, 0.096, 0, PI / 2, 0, 16)
      f.oval(iron, p, 0.27, 0.54, 0.54)
      for (const k of sides) {
        f.arc(
          bronze,
          [
            pt(s * 6.67, 6.16, j + k * 0.36),
            pt(s * 6.94, 6.78, j + k * 0.75),
            pt(s * 6.86, 7.44, j + k * 1.6),
          ],
          [0.085, 0.17, 0.025],
          7,
          5,
        )
        f.rod(gilt, pt(s * 6.89, 6.97, j + k * 0.53), pt(s * 6.89, 7.44, j + k * 0.91), 0.09, 0.03)
      }
      f.box(iron, pt(s * 5.12, h + 0.014, j), 2.86, 0.035, 0.42)
      f.hoop(bronze, pt(s * 6.24, h + 0.04, j), 0.42, 0.055, PI / 2, 0, 0, 16)
    }
    for (const end of sides) {
      const u = s * 6.68,
        v = 20 * end
      f.rod(iron, pt(u, 7.6, v), pt(s * 16, 31, v), 0.15)
      for (let i = 0; i < 28; i++)
        f.hoop(bronze, pt(u + s * i * 0.33, 7.61 + i * 0.835, v), 0.52, 0.092, 0, ((i % 2) * PI) / 2, 0, 9)
      f.rod(green, pt(17 * s, 0, v), pt(17 * s, 34, v), 1.25, 0.78, 12)
      for (let i = 0; i < 5; i++) f.rod(bronze, pt(17 * s, 7 * i, v), pt(17 * s, 7 * i + 0.55, v), 1.51, 1.35)
      f.hoop(gilt, pt(16 * s, 31, v), 2.1, 0.42)
      f.rod(iron, pt(-16, 31, v), pt(16, 31, v), 0.37)
    }
    // Paired scimitar prows in the shape of sea birds.
    const q = (u, y, v) => pt(u, y, s * v)
    f.arc(
      gilt,
      [q(0, 5, 21), q(0, 7.2, 28), q(0, 13, 31), q(0, 14.7, 30), q(0, 13.7, 34)],
      [0.31, 0.86, 0.54, 1.18, 0.03],
      23,
    )
    f.oval(green, q(0, 14.6, 30), 1.41, 1.42, 1.43)
    f.oval(gilt, q(0, 14, 31.5), 1.24, 0.61, 1.85)
    f.oval(iron, q(0, 13.7, 31.55), 1.19, 0.21, 1.91)
    for (const a of sides) {
      f.oval(iron, q(a * 0.94, 14.79, 31), 0.69, 0.67, 0.61)
      f.oval(teal, q(a * 1.04, 14.8, 31.31), 0.46, 0.39, 0.39)
      f.arc(gilt, [q(a * 0.24, 15, 31.47), q(a * 1.36, 15.46, 31.2), q(a * 2.7, 17, 28)], [0.13, 0.37, 0.01])
      for (let i = 0; i < 5; i++) {
        f.arc(
          i % 2 ? bronze : green,
          [
            q(a * 0.54, 10 + i * 0.74, 30),
            q(a * 1.94, 11 + i * 0.84, 29),
            q(a * (5 - i * 0.45), 12 + i * 1.24, 25),
          ],
          [0.21, 0.69, 0.01],
        )
      }
      for (let k = 0; k < 6; k++) {
        f.arc(
          k % 2 ? green : bronze,
          [
            q(0, 9, 29),
            q(a * 2, 9 + k * 0.6, 26),
            q(a * 4, 9 + k * 0.85, 24),
            q(a * (7 - k * 0.7), 10 + k * 1.35, 21),
          ],
          [0.23, 0.69, 0.51, 0.02],
          13,
        )
      }
    }
  }
  // Billowing silk cut into scalloped panels, connected to the yards at the corners.
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...stone.uniforms, clock: { value: 0 } },
    vertexShader: `
    varying vec2 tc; varying vec3 worldPos; uniform float clock;
    void main(){
      tc=uv;
      vec3 p=position;
      float fold=sin(uv.x*44.+uv.y*3.+clock);
      p.z+=sin(uv.y*3.14159)*(2.65+.37*fold+.39*sin(clock*1.4+uv.x*5.));
      p.y+=(1.-uv.y)*(1.3*sin(uv.x*3.14159)+.38*abs(sin(uv.x*25.13)));
      worldPos=(modelMatrix*vec4(p,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:
      common +
      `
    varying vec2 tc; varying vec3 worldPos;
    void main(){
      vec2 p=tc-.5;
      float r=length(p*vec2(1.5,1.));
      float a=atan(p.y,p.x*1.5);
      float rays=step(r,.245+.096*pow(abs(cos(a*8.)),6.))*step(.15,r);
      float edge=min(.5-abs(p.x),.5-abs(p.y));
      float trim=step(edge,.022)+step(abs(edge-.043),.004);
      float shade=.74+.22*sin(tc.x*44.+tc.y*3.)+.04*sin(tc.x*176.)+.04*cos(tc.y*250.);
      vec3 c=mix(vec3(.59,.015,.057),vec3(1.,.51,.075),clamp(trim+rays+step(r,.076),0.,1.));
      gl_FragColor=vec4(mist(c*shade,worldPos),1.);
    }`,
  })
  const fabric = new T.PlaneGeometry(21, 13, 44, 20)
  const sails = []
  for (const s of sides) {
    const v = s * 9
    f.rod(cedar, pt(0, h, v), pt(0, 36, v), 0.47, 0.21, 12)
    for (const y of [10, 13, 28, 30, 34]) f.rod(gilt, pt(0, y, v), pt(0, y + 0.34, v), 0.57, 0.56)
    f.rod(bronze, pt(-11, 28, v), pt(11, 28, v), 0.23)
    for (const t of sides) {
      f.rod(iron, pt(t * 11, 28, v), pt(0, 35, v), 0.078)
      f.rod(iron, pt(t * 10.48, 15, v), pt(t * 6.78, 7.5, v), 0.076)
    }
    const sail = new T.Mesh(fabric, material)
    sail.position.set(...pt(0, 21.5, v))
    group.add(sail)
    sails.push(sail)
  }
  // The brass bed and the radial conduits stay in the planking after the charge burns out.
  const seal = forge(stone),
    emblem = forge(stone)
  f.rod(iron, pt(0, h, 0), pt(0, h + 0.033, 0), 2.97, 2.97, 64)
  for (const r of [1, 2.4, 2.98]) f.hoop(bronze, pt(0, h + 0.045, 0), r, 0.044, PI / 2)
  for (const s of sides) {
    f.box(bronze, pt(s * 3.64, h + 0.025, 0), 0.24, 0.043, 40.5)
    seal.box(teal, [s * 3.64, 0, 0], 0.059, 0.024, 40.14)
    seal.box(teal, [s * 3.27, 0, 0], 0.78, 0.024, 0.1)
    for (const k of sides)
      for (let j = 0; j < 3; j++) {
        const start = 3.1 + j * 0.68
        seal.rod(
          j === 0 ? teal : fire,
          [s * 0.76, 0.035, k * (start + 0.4)],
          [0, 0.035, k * start],
          0.032,
          0.094,
        )
      }
  }
  emblem.finish(0.84)
  for (const s of sides) {
    emblem.hoop(gilt, [0, 0, 0], 0.69, 0.048, 0, s * 0.53)
    emblem.hoop(teal, [0, 0, 0], 0.49, 0.044, 0, (s * PI) / 2)
    emblem.oval('#ffed96', [s * 0.48, 0, 0], 0.09, 0.12, 0.12)
  }
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    emblem.rod(
      i % 2 ? bronze : fire,
      [0, 0.64 * cos(a), 0.64 * sin(a)],
      [0, (i % 2 ? 0.87 : 1.04) * cos(a), (i % 2 ? 0.87 : 1.04) * sin(a)],
      0.108,
      0.008,
      5,
    )
  }
  const sun = emblem.mesh()
  sun.scale.setScalar(0.68)
  group.add(sun)
  for (const r of [2.4, 2.7, 2.96]) seal.hoop(r === 2.7 ? teal : gilt, [0, 0, 0], r, 0.065, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    seal.rod(
      fire,
      [1.15 * cos(a), 0, 1.15 * sin(a)],
      [2.25 * cos(a + 0.18), 0, 2.25 * sin(a + 0.18)],
      0.21,
      0.01,
    )
  }
  seal.oval(teal, [0, 0, 0], 0.9, 0.13, 0.9)
  const trigger = seal.mesh()
  trigger.position.set(...pt(0, h + 0.075, 0))
  group.add(trigger)
  const gun = forge(stone),
    lit = forge(stone),
    flash = forge(stone)
  gun.finish(0.79)
  for (const s of sides) {
    const at = (u, y = 0, v = 0) => [s * u, y, v]
    if (s === 1) {
      gun.rod(iron, at(6.39), at(7.84), 0.55, 0.37, 16)
      gun.rod(bronze, at(7.78), at(8.13), 0.39, 0.53, 16)
      gun.rod(0x09061a, at(8.12), at(8.15), 0.41, 0.4, 16)
      for (const [u, r] of [
        [6.92, 0.516],
        [7.15, 0.473],
        [7.67, 0.41],
        [8.14, 0.51],
      ])
        gun.hoop(u === 7.15 ? bronze : gilt, at(u), r, 0.064, 0, PI / 2, 0, 16)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        gun.rod(
          bronze,
          at(7.14, 0.46 * cos(a), 0.46 * sin(a)),
          at(7.68, 0.4 * cos(a), 0.4 * sin(a)),
          0.067,
          0.036,
          5,
        )
      }
      lit.hoop(teal, at(8.16), 0.34, 0.057, 0, PI / 2, 0, 16)
      lit.oval('#fff095', at(8.15), 0.06, 0.17, 0.17)
      lit.box(teal, [s * 4.86, 0.986, 0], 2.42, 0.033, 0.074)
      for (const k of sides) lit.rod(fire, [s * 5.81, 0.992, k * 0.26], [s * 6.47, 0.992, 0], 0.04, 0.086)
    }
    flash.oval('#fffac3', [s * 8.23, -0.8, 0], 1.54, 1.3, 1.2)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      flash.rod(
        j % 2 ? teal : '#fff6bf',
        at(8, -0.81),
        at(11 + cos(7 * j), -0.81 + 1.62 * cos(a), 1.62 * sin(a)),
        0.32,
        0.008,
        5,
      )
    }
  }
  const barrel = new T.InstancedMesh(gun.mesh().geometry, stone, 22)
  const lamp = new T.InstancedMesh(lit.mesh().geometry, stone, 22)
  const transform = new T.Matrix4()
  // Store lamps stern-first so extinguishing the next pair only changes the instance count.
  for (let i = 0; i < 22; i++) {
    transform.makeRotationY((i % 2) * PI).setPosition(x, 6.69, z + 4 * (5 - (i >> 1)))
    lamp.setMatrixAt(i, transform)
    barrel.setMatrixAt(i, transform)
  }
  barrel.computeBoundingSphere()
  barrel.boundingSphere.radius += 1
  barrel.name = 'Galley guns'
  lamp.name = 'Gun lights'
  group.add(barrel, lamp)
  const release = group.userData.release
  group.userData.release = () => {
    release()
    barrel.dispose()
    lamp.dispose()
  }
  const salvo = Array.from({ length: 3 }, () => {
    const m = flash.mesh()
    m.name = 'Muzzle pair'
    for (const s of sides) glow(m, 0x24ffe6, s * 8.52, 0.1, 0, 9, 0.97)
    group.add(m)
    return m
  })
  moving.push((t, g) => {
    trigger.visible = !g.journey.fired && trigger.position.distanceToSquared(g.p) < 10000
    sun.visible = trigger.visible
    sun.position.set(x, h + 0.87 + 0.08 * sin(t * 3), z)
    sun.rotation.y = t * 1.45
    sun.rotation.x = t * 0.5
    const times = g.journey.gunTimes
    const near = trigger.position.distanceToSquared(g.p) < 10000
    barrel.visible = near
    lamp.count = g.journey.fired ? 22 - 2 * (times?.length ?? 11) : 22
    lamp.visible = near && lamp.count > 0
    if (times && g.time - times[0] < 2) {
      for (let i = 0; i < times.length; i++) {
        const age = g.time - times[i]
        const recoil = age < 0.52 ? 0.84 * Math.min(1, age / 0.033) * (1 - age / 0.52) ** 2 : 0
        for (let k = 0; k < 2; k++) {
          transform.makeRotationY(k * PI).setPosition(x + (k ? recoil : -recoil), 6.69, z + 4 * (i - 5))
          barrel.setMatrixAt(20 - 2 * i + k, transform)
        }
      }
      barrel.instanceMatrix.needsUpdate = true
    }
    for (let i = 0; i < salvo.length; i++) {
      const m = salvo[i],
        shot = (times?.length || 0) - 1 - i
      const age = g.time - times?.[shot]
      m.visible = shot >= 0 && age < 0.284
      if (m.visible) {
        const fade = 1 - age / 0.284
        m.position.set(...pt(0, 6.69 + 0.8 * fade, 4 * (shot - 5)))
        m.scale.set(1, fade, fade)
      }
    }
    material.uniforms.clock.value = t
    for (const sail of sails) sail.visible = sail.position.distanceToSquared(g.p) < 154 ** 2
  })
}

// Two banks of moving silk describe the ballistic arc and leave the sightline clear.
function returningWind(group, moving) {
  const { x, z, h, up, speed, r } = spring
  const plate = forge(stone)
  plate.rod(iron, [0, 0, 0], [0, 0.048, 0], r, r, 48)
  for (const [a, c] of [
    [r, gilt],
    [r - 0.18, teal],
    [r - 0.36, bronze],
  ])
    plate.hoop(c, [0, 0.065, 0], a, 0.049, PI / 2)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const start = i * 0.66 - 1.23
      plate.rod(
        i === 0 ? teal : '#ffda58',
        [start, 0.11, 0],
        [start + 0.77, 0.11, side * (1.34 - 0.18 * i)],
        0.135,
        0.038,
      )
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.4
      plate.rod(
        gilt,
        [r * cos(a), 0.08, side * r * sin(a)],
        [r * cos(a), 0.17, side * r * sin(a)],
        0.074,
        0.039,
      )
    }
  }
  const pad = plate.mesh()
  pad.position.set(x, h + 0.134, z)
  group.add(pad)
  const rising = forge(stone)
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const v = side * 1.65
      for (const k of [-1, 1])
        rising.rod(
          i === 2 ? '#ffed91' : teal,
          [-0.72, 0.53 + i * 0.36, v + k * 0.39],
          [-0.72, 0.76 + i * 0.36, v],
          0.035,
          0.069,
        )
    }
  const lift = rising.mesh()
  group.add(lift)
  const geo = new T.PlaneGeometry(1, 1, 44, 1)
  const pos = geo.attributes.position,
    uv = geo.attributes.uv
  const seconds = (up + Math.sqrt(up * up - 56 * (skywalk.h - h))) / 28
  for (let i = 0; i < pos.count; i++) {
    const time = uv.getX(i) * seconds
    pos.setXYZ(
      i,
      -speed * time,
      0.18 + time * (up - 14 * time) + (uv.getY(i) - 0.5) * 0.8,
      1.93 + sin(time * 2.7) * 0.53,
    )
  }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 } },
    vertexShader: `
      varying vec2 tc;
      uniform float clock;
      void main(){
        tc=uv;
        vec3 p=position;
        p.z+=.12*sin(uv.x*19.-clock*4.)+.24*(uv.y-.5);
        p.x+=.52*(uv.y-.5);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec2 tc;
      uniform float clock;
      void main(){
        float strand=abs(tc.y-.5);
        float phase=fract(5.*tc.x-clock*1.65);
        float head=pow(phase,6.);
        float core=exp(-strand*22.);
        float feather=1.-smoothstep(.0,.48,strand);
        float a=(.32*core+.1*feather+head*feather)*smoothstep(0.,.04,tc.x)*(1.-smoothstep(.95,1.,tc.x));
        gl_FragColor=vec4(mix(vec3(.05,.81,1.),vec3(1.,.86,.42),head),a);
      }`,
  })
  const ribbons = [-1, 1].map((side) => {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, h, z)
    m.scale.z = side
    group.add(m)
    return m
  })
  moving.push((t, g) => {
    pad.visible = !!g.journey.fired && pad.position.distanceToSquared(g.p) < 70 ** 2
    lift.visible = pad.visible && g.p.y > 6.8
    lift.position.set(x, h + 0.14 * sin(5 * t), z)
    for (const m of ribbons) m.visible = pad.visible && g.p.y > 6.8 && g.p.x > 149
    mat.uniforms.clock.value = t
  })
  const previous = group.userData.release
  group.userData.release = () => {
    previous()
    geo.dispose()
    mat.dispose()
  }
}
