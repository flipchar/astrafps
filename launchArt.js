import * as T from 'three'
import { forge } from './forge.js'
import { elevation } from './layouts.js'
import { launches } from './launch.js'

const teal = '#59ffef',
  gold = 0xf9bc62,
  bronze = 0xa46938,
  dark = 0x142232
const sides = [-1, 1]
function crest(material) {
  const f = forge(material)
  f.finish(0.74)
  for (const s of sides) {
    const at = (u, v, z = 0) => [s * u, v, z]
    for (let i = 0; i < 3; i++) {
      const y = 0.18 - i * 0.42
      const points = [at(0.0, y, 0.0), at(0.23, y - 0.13), at(0.52, y - 0.29), at(0.85 - i * 0.13, y - 0.31)]
      f.arc(dark, points, [0.128, 0.134, 0.109, 0], 9, 6, 0.22)
      f.arc(
        gold,
        points.map(([x, y, z]) => [x, y - 0.068, z]),
        [0.056, 0.087, 0.086, 0.004],
        9,
        6,
      )
      f.arc(
        teal,
        points.map(([x, y, z]) => [x, y + 0.023, z + 0.093]),
        [0.074, 0.089, 0.057, 0.003],
        9,
        6,
      )
    }
    for (let i = 0; i < 3; i++) {
      const h = i * 0.143
      f.arc(
        i === 0 ? bronze : gold,
        [at(0.165, 0.23 + h), at(0.36, 0.22 + h), at(0.65, 0.31 + h), at(1.02 - i * 0.14, 0.83 + h)],
        [0.095, 0.092, 0.057, 0.001],
        11,
        6,
      )
    }
  }
  f.rod(gold, [0, 0.28, 0], [0, 0.91, 0], 0.25, 0, 6)
  f.rod(gold, [0, 0.28, 0], [0, 0.015, 0], 0.25, 0, 6)
  f.rod(teal, [0, 0.28, 0.105], [0, 0.83, 0.105], 0.178, 0, 6)
  f.rod(teal, [0, 0.28, 0.105], [0, 0.079, 0.105], 0.178, 0, 6)
  return f.mesh().geometry
}

// Conform a polar mesh to the play surface. Some pads sit on a crease
// between a sloping approach and a flat terrace.
export function plateGeometry(world, pad) {
  const pts = [],
    uv = [],
    index = [],
    n = 48,
    rows = 12
  for (let r = 0; r <= rows; r++) {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n
      const x = (Math.cos(a) * r * 1.72) / rows,
        z = (Math.sin(a) * r * 1.72) / rows
      pts.push(x, elevation(world.terrain, pad.x + x, pad.z + z) - pad.y + 0.061, z)
      uv.push(x, z)
      if (!r) continue
      const l = (r - 1) * n + i,
        b = (r - 1) * n + ((i + 1) % n)
      if (r > 1) index.push(l, b, l + n)
      index.push(b, b + n, l + n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  return geo
}
function plate() {
  return new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, exits: { value: new T.Vector4() }, pin: { value: new T.Vector2() } },
    vertexShader: `
    varying vec2 p;
    void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
    fragmentShader: `
    uniform vec4 exits;
    uniform vec2 pin;
    uniform float clock;
    varying vec2 p;
    float band(float d,float w){float f=max(.001,fwidth(d));return 1.-smoothstep(w-f,w+f,abs(d));}
    float arrow(vec2 dir){
      vec2 q=vec2(dot(p,dir),dot(p,vec2(dir.y,-dir.x)));
      float v=q.x+abs(q.y)*.77;
      return (band(v-1.23,.106)+band(v-.89,.056))*(1.-smoothstep(.31,.41,abs(q.y)))*step(.35,q.x);
    }
    void main(){
      float r=length(p),a=atan(p.y,p.x);
      float tick=cos(a*32.);
      vec3 aqua=vec3(.07,.96,.93),gold=vec3(1.,.61,.14);
      vec3 c=vec3(.014,.045,.081)+.016*cos(r*39.)+.021*cos(a*8.);
      c+=gold*(band(r-1.59,.046)+band(r-.44,.035)+band(r-1.39,.012));
      c+=aqua*(band(r-1.48,.044)*smoothstep(-.86,-.65,tick)+band(r-.32,.042));
      c+=aqua*.55*band(r-.48-fract(clock*.83)*.86,.02);
      c+=gold*.5*band(r-1.32,.031)*step(.79,tick);
      c+=aqua*exp(-5.*r)*(1.12+.32*cos(clock*7.));
      for(int i=0;i<2;i++){
        vec2 d=i==0?exits.xy:exits.zw;
        c+=arrow(d)*mix(aqua,gold,step(.7,dot(pin,d)));
      }
      gl_FragColor=vec4(c,1.);
    }`,
  })
}
export function launchArt(group, world, stone, moving) {
  const paths = launches(world)
  const sets = world.pads
    .filter((a) => a.launch || a.mirror)
    .map((pad) => ({ pad, lines: paths.filter((a) => a.pad === pad) }))
  const badges = new T.InstancedMesh(crest(stone), stone, sets.length)
  badges.frustumCulled = false
  badges.userData.release = () => badges.dispose()
  group.add(badges)
  const sampleCount = 40
  const motes = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    4 * sampleCount,
  )
  motes.frustumCulled = false
  motes.userData.release = () => {
    motes.geometry.dispose()
    motes.material.dispose()
    motes.dispose()
  }
  group.add(motes)
  const pose = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  for (const a of sets) {
    const { pad, lines } = a
    if (pad.mirror) continue
    const mat = plate(),
      disc = new T.Mesh(plateGeometry(world, pad), mat)
    disc.position.set(pad.x, pad.y, pad.z)
    disc.userData.release = () => mat.dispose()
    a.disc = disc
    const [first, second] = lines
    mat.uniforms.exits.value.set(first.dx, first.dz, second?.dx || 0, second?.dz || 0)
    group.add(disc)
  }
  moving.push((time, g) => {
    const { p, journey: j } = g
    const pin = j.pin?.flight
    let near,
      range = 27
    badges.count = 0
    pose.rotation.set(0, 0, 0)
    for (const a of sets) {
      const { pad, disc, lines } = a
      const x = p.x - pad.x,
        z = p.z - pad.z
      const l = Math.hypot(x, z, p.y - pad.y - 1.65)
      if (disc) disc.visible = l < 70
      if (l >= 132) continue
      if (disc?.visible) {
        const u = disc.material.uniforms
        u.clock.value = g.time
        const chosen = pin && lines.find((b) => b.id === pin)
        u.pin.value.set(chosen?.dx || 0, chosen?.dz || 0)
      }
      if (j.boarding === pad) {
        near = a
        range = -1
      } else if (l < range && p.y < pad.y + 6.6) {
        near = a
        range = l
      }
      if (!disc || l < 2.1 || p.y > pad.y + 7) continue
      pose.position.set(pad.x, pad.y + 1.57 + 0.19 * Math.sin(g.time * 4.4), pad.z)
      pose.scale.setScalar(Math.min(1, (l - 2.1) * 0.52))
      pose.rotation.y = Math.atan2(x, z)
      pose.updateMatrix()
      badges.setMatrixAt(badges.count++, pose.matrix)
    }
    badges.visible = badges.count > 0
    badges.instanceMatrix.needsUpdate = true
    motes.count = 0
    if (near && !near.pad.harp)
      for (const path of near.lines) {
        const { dx, dz, points, pad } = path
        const marked = path.id === pin
        const strength = marked ? 1.4 : near.lines.some((a) => a.id === pin) ? 0.21 : 0.88
        for (let i = 0; i < sampleCount; i++) {
          const u = i / (sampleCount - 1)
          const sample = u * (points.length - 1),
            k = Math.min(points.length - 2, Math.floor(sample))
          const before = points[k],
            after = points[k + 1]
          const rise = after[1] - before[1],
            step = after[0] - before[0]
          const d = before[0] + step * (sample - k),
            y = before[1] + rise * (sample - k)
          pose.quaternion.setFromUnitVectors(up, dir.set(step * dx, rise, step * dz).normalize())
          const flash = Math.pow(0.5 + 0.5 * Math.cos((u * 2 - g.time * 1.46) * Math.PI * 2), 9)
          const width = (marked ? 0.088 : 0.063) + 0.072 * flash
          pose.scale.set(width, (marked ? 0.22 : 0.165) + 0.15 * flash, width)
          const x = pad.x + dx * d,
            z = pad.z + dz * d
          color
            .set(marked ? 0xffbb39 : 0x42ffef)
            .multiplyScalar((0.54 + flash * 1.67) * strength * Math.min(1, (27 - range) * 0.2))
          for (const s of sides) {
            const off = s * (0.88 + 0.48 * u)
            pose.position.set(x + off * dz, y + 0.19, z - off * dx)
            if (pose.position.distanceToSquared(p) < 1.9) continue
            pose.updateMatrix()
            motes.setMatrixAt(motes.count, pose.matrix)
            motes.setColorAt(motes.count++, color)
          }
        }
      }
    motes.visible = motes.count > 0
    if (motes.visible) motes.instanceColor.needsUpdate = motes.instanceMatrix.needsUpdate = true
  })
}
