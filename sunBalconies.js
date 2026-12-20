import * as T from 'three'
import { sweepArc } from './eclipse.js'
import { highPass, highWindow } from './homeward.js'
const { PI, sin, cos } = Math
const gold = 0xffbc64,
  brass = 0xb06a36,
  dusk = 0x291e39,
  ink = 0x171427,
  fire = '#ff9f31',
  ice = '#69efff'

// Two sides of a suspended solar observatory. A continuous inlay marks
// the sidestep around the pier after landing on the inner walk.
export function sunBalconies(group, map, batch, moving) {
  const clock = { value: 0 }
  const panes = []
  // Project the eye's angular sweep onto the glass. The midpoint is
  // locked at draw time, so moving away never drags the pattern along.
  const sweep = new T.Mesh(
    new T.PlaneGeometry(41, 10),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        origin: { value: new T.Vector3() },
        target: { value: new T.Vector3() },
        phase: { value: new T.Vector3() },
      },
      vertexShader: `
      varying vec3 at;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        at=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
      fragmentShader: `
      varying vec3 at;
      uniform vec3 origin,target,phase;
      void main(){
        vec2 axis=target.xz-origin.xz, d=at.xz-origin.xz;
        float side=dot(vec2(axis.y,-axis.x),d)*phase.z;
        float t=.5+atan(side,dot(axis,d))/${sweepArc};
        float eta=t*phase.y-phase.x;
        float local=length(d)/max(.01,length(axis));
        float h=origin.y+(target.y-.68-origin.y)*local-at.y;
        float fade=smoothstep(-.28,.05,h)*(1.-smoothstep(2.,2.34,h));
        fade*=smoothstep(-.11,.02,eta)*(1.-smoothstep(.88,1.22,eta));
        fade*=1.-smoothstep(10.,17.,abs(at.x-target.x));
        float tooth=abs(fract(at.x*.32)-.5);
        float u=side/max(length(axis),.01)*.48+tooth*.98+eta*2.7;
        float cell=fract(u);
        float aa=min(.12,.014+fwidth(u)*.6);
        float tip=1.-smoothstep(.26,.39,tooth);
        float barb=1.-smoothstep(.07*tip,.07*tip+aa,abs(cell-.68));
        barb+=.72*(1.-smoothstep(.019,.019+aa,abs(cell-.52)))*tip;
        barb*=1.-smoothstep(.31,.41,tooth);
        float edge=abs(at.z+340.);
        float rim=1.-smoothstep(.02,.085,abs(edge-4.47));
        float line=1.-smoothstep(.02,.08,abs(edge-2.28));
        float flash=1.-smoothstep(.23,.41,abs(eta));
        float fire=max(max(line,rim),barb);
        vec3 c=mix(vec3(.32,.003,.024),vec3(1.,.088,.024),fire);
        c+=vec3(.31,.86,.46)*flash*fire;
        gl_FragColor=vec4(c,fade*(.29+.7*fire));
      }`,
    }),
  )
  sweep.rotation.x = -PI / 2
  sweep.visible = false
  group.add(sweep)
  for (const b of map.spans.filter((b) => b.pass)) {
    const side = Math.sign(b.x)
    const f = batch(b.x, b.z)
    const p = (u, v, h = 0) => [side * u, b.h + h, b.z + v]
    f.finish(0.72)
    f.box(ink, p(75.5, 0, -0.456), 41, 0.89, 9.98)
    for (let i = 0; i < 8; i++) {
      const u = 55 + (i + 0.5) * 5.125
      for (const s of [-1, 1]) {
        f.box(dusk, p(u, s * 3.58, -0.068), 5.08, 0.136, 2.7)
        const q = (x, y) => p(u + x, s * 4.92, y)
        for (const a of [-1, 1]) {
          f.arc(
            brass,
            [q(a * 2.56, -0.44), q(a * 1.1, -0.87), q(a * 0.26, -2.16), q(0, -2.92)],
            [0.24, 0.23, 0.087, 0.01],
            10,
            6,
          )
          f.rod(gold, p(u + 2.42 * a, s * 4.32, 0.014), p(u, s * 3.01, 0.014), 0.049, 0.016)
          f.rod(brass, p(u + 2.37 * a, s * 4.1, -0.92), p(u, s * 0.24, -1.23), 0.23, 0.14)
        }
        f.rod(gold, q(0, -0.48), q(0, -2.84), 0.27, 0.005)
        f.oval(fire, q(0, -1.56), 0.113, 0.42, 0.113)
        f.rod(ice, p(u, s * 4.68, -0.93), p(u, s * 0.15, -1.24), 0.036, 0.022)
      }
    }
    for (const s of [-1, 1]) {
      for (const [v, y, w, h, c] of [
        [4.83, -0.076, 0.32, 0.18, brass],
        [4.99, -0.51, 0.049, 0.12, fire],
        [4.83, -0.91, 0.37, 0.11, gold],
        [2.28, 0.006, 0.153, 0.024, gold],
        [2.53, 0.014, 0.046, 0.039, fire],
        [4.48, 0.01, 0.067, 0.034, gold],
      ]) {
        f.box(c, p(75.5, s * v, y), 41, h, w)
      }
    }
    // Both sides of the bridge use the same animated glass.
    const plane = new T.Mesh(
      new T.PlaneGeometry(41, 4.52),
      new T.ShaderMaterial({
        uniforms: { clock },
        side: T.DoubleSide,
        vertexShader: `varying vec2 tile;void main(){tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `
        varying vec2 tile;uniform float clock;
        float ink(float d,float w){return 1.-smoothstep(w,w+max(.012,fwidth(d)),abs(d));}
        void main(){
          float u=tile.x*41.,v=abs(tile.y-.5)*4.52;
          float a=u+sin(v*4.+u*.6-clock*1.47)*.34;
          float wave=pow(.5+.5*cos(a*1.85+1.9*v-clock*4.),4.);
          float tooth=mod(u+v*.78-clock*3.8,5.125);
          float arrows=max(ink(tooth-.87,.082),ink(tooth-1.42,.09))*(1.-smoothstep(.75,1.5,v));
          float line=max(ink(v-1.92,.025),ink(v-1.78,.045));
          vec2 pos=vec2(u-18.,v);
          float r=length(pos);
          float rim=ink(r-1.71,.053)+ink(r-1.48,.024);
          float star=1.-smoothstep(.68,.75,r-.52*pow(abs(cos(atan(v,pos.x)*8.)),6.));
          float pane=mod(u,5.125)-2.5625;
          float rib=abs(pane)+v*.84;
          float web=ink(rib-2.52,.04)+ink(rib-2.33,.012)+ink(v-.81-.42*cos(pane*1.22),.023);
          float bevel=smoothstep(.02,.17,abs(rib-2.52));
          float mottling=sin(21.*v+3.*cos(u*5.)+sin(11.*u+v*3.));
          vec3 facet=mix(vec3(.066,.053,.17),vec3(.026,.21,.23),step(2.52,rib));
          vec3 c=facet*(.83+.18*mottling+.22*wave)*bevel+vec3(.051,.12,.17)*wave;
          c=mix(c,vec3(.55,.28,.09),web*.73);
          c+=vec3(.88,.47,.087)*(rim+star+line);
          c+=vec3(.21,.72,.81)*arrows*smoothstep(1.7,2.1,r)*.77;
          gl_FragColor=vec4(c,1.);
        }`,
      }),
    )
    plane.rotation.x = -PI / 2
    plane.scale.x = -side
    plane.position.set(...p(75.5, 0, 0.011))
    const below = plane.clone()
    below.position.y = b.bottom - 0.02
    group.add(plane, below)
    panes.push(plane, below)
    const bend = new T.CatmullRomCurve3(
      [
        [-48, 0],
        [-45.7, -0.46],
        [-43, -3.3],
        [-40.5, -5.7],
        [-34, -6],
      ].map(([u, v]) => new T.Vector3(...p(-u, v, 0.07))),
    )
    for (const s of [-1, 1]) {
      const line = bend.getSpacedPoints(21).map((pt, i) => {
        const tangent = bend.getTangentAt(i / 21)
        pt.x += s * tangent.z * 1.04
        pt.z -= s * tangent.x * 1.04
        return pt.toArray()
      })
      f.arc(gold, line, [0.054, 0.05, 0.058, 0.022], 30, 6)
    }
    for (let i = 1; i <= 5; i++) {
      const c = bend.getPointAt(i / 6),
        d = bend.getTangentAt(i / 6)
      for (const s of [-1, 1]) {
        const from = c.clone().addScaledVector(d, -0.52)
        from.x += s * d.z * 0.71
        from.z -= s * d.x * 0.71
        f.rod(ice, from.toArray(), c.toArray(), 0.049, 0.081)
      }
    }
    // The Warden's south tower obscures the bend when approaching along
    // the balcony. Above eye height a curved wing points north around it.
    const pivot = (u, v, x = 0) => [side * (34.78 + x), 18.6 + v, -336 + u]
    for (let i = 0; i < 5; i++) {
      const y = 1.48 - i * 0.68
      f.arc(
        i === 0 ? gold : brass,
        [pivot(2.71, y + 0.74), pivot(0.76, y), pivot(-1.77, y + 0.25), pivot(-4.52 + i * 0.76, y + 1.9)],
        [0.035, 0.33, 0.41, 0.018],
        16,
        8,
      )
      f.arc(
        i === 0 ? ice : fire,
        [
          pivot(2.44, y + 0.76, 0.16),
          pivot(0.76, y + 0.15, 0.34),
          pivot(-1.77, y + 0.38, 0.4),
          pivot(-4.39 + i * 0.76, y + 1.9, 0.05),
        ],
        [0.046, 0.064, 0.043, 0.012],
        16,
        5,
      )
    }
    // Raised feathers at the launch gate match the wings on the mirror.
    for (const s of [-1, 1]) {
      const q = (y, v, x = 0) => [side * (114 + x), y, -336 + s * v]
      for (const r of [6.8, 7.23, 7.88]) {
        const pts = Array.from({ length: 13 }, (_, i) =>
          q(16 + r * sin((i * PI) / 24), r * cos((i * PI) / 24)),
        )
        f.arc(r === 7.23 ? fire : brass, pts, [0.25, 0.126, 0.19], 22, 7)
        f.rod(r === 7.23 ? fire : brass, q(4, r), q(16, r), 0.27, 0.21)
      }
      for (let i = 0; i < 7; i++) {
        const y = 5.8 + i * 1.62
        f.arc(
          gold,
          [q(y, 7, 0), q(y + 0.1, 6.42, 0.46), q(y + 0.81, 5.61, 0.64), q(y + 1.9, 5.49, 0.73)],
          [0.23, 0.33, 0.13, 0.01],
          10,
          6,
        )
      }
    }
  }
  const gems = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0x72ffff }),
    40,
  )
  gems.frustumCulled = false
  const pose = new T.Object3D()
  group.add(gems)
  moving.push((time, g) => {
    clock.value = time
    const boss = g.enemies.find((e) => e.sweep && e.hp > 0)
    const b = boss?.sweep,
      lock = b?.target
    sweep.visible =
      !!lock &&
      !b.spent &&
      Math.abs(lock.y - 16.15) < 0.12 &&
      Math.abs(lock.z + 340) <= 5 &&
      Math.abs(Math.abs(lock.x) - 75.5) <= 20.5 &&
      g.p.y > 14.5 &&
      boss.m.distanceToSquared(lock) < 107 ** 2
    if (sweep.visible) {
      sweep.position.set(Math.sign(lock.x) * 75.5, 14.54, -340)
      const u = sweep.material.uniforms
      u.origin.value.copy(boss.m)
      u.target.value.copy(lock)
      u.phase.value.set(b.elapsed, b.duration, b.sense)
    }
    for (const plane of panes) plane.visible = g.p.distanceToSquared(plane.position) < 152 ** 2
    const side = Math.sign(g.p.x)
    gems.visible =
      (g.journey.mask & 48) === 48 &&
      !g.clear &&
      Math.abs(g.p.z + 336) < 26 &&
      Math.abs(g.p.x) > 105 &&
      Math.abs(g.p.x) < 162
    if (!gems.visible) return
    const hot = highWindow(g)
    let k = 0
    for (let i = 0; i < 20; i++) {
      const u = (i / 20 + time * 0.53) % 1
      const scale = (hot ? 0.21 : 0.128) * sin(PI * u)
      for (const s of [-1, 1]) {
        pose.position.set(
          side * (122 + (highPass.x - 122) * u),
          1.75 + highPass.h * u + 14 * highPass.duration ** 2 * u * (1 - u),
          -336 - 4 * u + s * 2.74,
        )
        pose.scale.set(scale * 1.5, scale, scale)
        pose.updateMatrix()
        gems.setMatrixAt(k++, pose.matrix)
      }
    }
    gems.instanceMatrix.needsUpdate = true
  })
}
