import * as T from 'three'
import { forge } from './forge.js'
export const enemyColors = [0xff2437, 0x24f5ff, 0xa4ff17, 0xff8214, 0xc357ff, 0xff144a]
const shades = enemyColors.concat([0xff471d, 0xff65d4, 0xe449ff]).map((c) => new T.Color(c))
const shade = (b) => shades[b.returned ? 7 : b.type < 0 ? 8 : b.lance ? 6 : b.type]

// Keep the cost of the scene shader fixed. Give a shot already lighting
// the room a small bias so crossing projectiles don't flicker between hues.
export function lightSelection() {
  const winners = [null, null, null],
    scores = new Float32Array(3),
    previous = [null, null, null]
  return (shots, eye, lights, tints) => {
    winners.fill(null)
    scores.fill(Infinity)
    for (const b of shots) {
      const score = b.m.distanceToSquared(eye) * (b.type < 0 ? 0.36 : 1) * (previous.includes(b) ? 0.83 : 1)
      if (score >= scores[2]) continue
      let i = 2
      while (i > 0 && score < scores[i - 1]) {
        scores[i] = scores[i - 1]
        winners[i] = winners[i - 1]
        i--
      }
      scores[i] = score
      winners[i] = b
    }
    for (let i = 0; i < 3; i++) {
      const b = (previous[i] = winners[i]),
        l = lights[i + 1]
      if (!b) {
        l.w = 0
        continue
      }
      const c = shade(b)
      tints[i + 1].set(c.r + 0.034, c.g + 0.034, c.b + 0.034)
      l.set(b.m.x, b.m.y, b.m.z, b.type < 0 ? 3 : 0.82)
    }
  }
}

// Local +Z points along the velocity. Each profile is built once. The
// rotating cage stays dark against the luminous inner parts and the sky.
const heart = '#fffacd',
  light = '#ffffff',
  shell = 0x291946,
  edge = 0xd19751
const center = [0, 0, 0],
  radial = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z]
function profile(kind, material) {
  const f = forge(material)
  const jewel = (r, length, front) => {
    f.rod(heart, [0, 0, front - length], [0, 0, front], r, 0, 6)
    f.rod(light, [0, 0, front - length], [0, 0, front - length * 2], r, 0, 6)
  }
  if (kind === 7) {
    // A six-finned dart echoes the hexagonal face of the shield.
    jewel(0.105, 0.48, 0.56)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const tip = radial(a, 0.32, -0.32)
      f.rod(light, radial(a, 0.042, 0.3), tip, 0.061, 0.008, 5)
      f.rod(edge, radial(a, 0.15, -0.15), tip, 0.045, 0, 5)
      f.rod(heart, radial(a, 0.2, -0.18), radial(a, 0.156, -0.52), 0.027, 0, 4)
    }
  } else if (kind === 1) {
    // Three swept fins around a blue glass needle.
    jewel(0.136, 0.38, 0.42)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3
      const points = [
        radial(a, 0.06, 0.24),
        radial(a, 0.17, 0.04),
        radial(a + 0.24, 0.298, -0.14),
        radial(a + 0.57, 0.366, -0.44),
      ]
      f.arc(light, points, [0.017, 0.069, 0.043, 0.001], 6, 5)
      f.rod(shell, points[1], points[3], 0.057, 0.001, 5)
    }
  } else if (kind === 2) {
    // The droplet and three falling beads trail a membrane of dark ribs.
    f.add(new T.IcosahedronGeometry(0.217, 1), light, center, [1, 1, 1.14])
    f.rod(light, center, [0, 0, -0.52], 0.205, 0.013, 10)
    f.add(new T.IcosahedronGeometry(1, 0), heart, [0.034, 0.044, 0.154], [0.062, 0.062, 0.105])
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3
      f.arc(
        0x40530d,
        [
          radial(a, 0.08, 0.23),
          radial(a + 0.25, 0.217, 0.078),
          radial(a + 0.47, 0.219, -0.1),
          radial(a + 1, 0.095, -0.37),
        ],
        [0.002, 0.029, 0.041, 0.002],
        7,
        5,
      )
      f.add(new T.IcosahedronGeometry(1, 0), light, radial(a, 0.26, -0.32 - 0.152 * i), [0.058, 0.058, 0.103])
    }
  } else if (kind === 4) {
    // Open, four-point reliquary with a separate inner gem.
    jewel(0.111, 0.212, 0.212)
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * 0.5 * i
      const p = radial(a, 0.27, 0)
      f.arc(
        light,
        [
          p,
          radial(a + 0.37, 0.185, 0.054),
          radial(a + 0.84, 0.16, 0.095),
          radial(a + 1.23, 0.185, 0.05),
          radial(a + Math.PI * 0.5, 0.27, 0),
        ],
        [0.034, 0.019, 0.012, 0.02, 0.034],
        9,
        5,
      )
      f.rod(edge, p, radial(a, 0.128, -0.24), 0.066, 0.012, 6)
      f.rod(light, p, radial(a + 0.092, 0.439, -0.166), 0.055, 0, 6)
      f.rod(heart, p, radial(a, 0.309, 0.14), 0.037, 0.001, 5)
    }
  } else if (kind === 6) {
    jewel(0.095, 0.93, 1.05)
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5
      f.rod(light, radial(a, 0.05, 0.41), radial(a, 0.221, -0.69), 0.056, 0, 5)
      f.rod(edge, radial(a, 0.103, -0.56), radial(a, 0.028, -0.966), 0.051, 0, 5)
    }
  } else {
    // A miniature eclipse, black centre with a corona of hooked flames.
    f.add(new T.IcosahedronGeometry(0.196, 1), 0x1e071c, center)
    f.hoop(light, center, 0.217, 0.042, 0, 0, 0, 18)
    f.add(new T.IcosahedronGeometry(1, 0), heart, [0, 0, 0.18], [0.047, 0.127, 0.053])
    for (let i = 0; i < 7; i++) {
      const a = (i * 2 * Math.PI) / 7
      f.arc(
        light,
        [radial(a, 0.186, 0.018), radial(a + 0.28, 0.305, -0.074), radial(a + 0.68, 0.412, -0.264)],
        [0.027, 0.049, 0],
        4,
        4,
      )
    }
  }
  return f.mesh().geometry
}

const core = () =>
  new T.ShaderMaterial({
    vertexShader: `
 attribute vec3 pigment;
 attribute float finish;
 varying vec3 ink,n;
 varying float energy;
 void main(){
   n=mat3(modelViewMatrix)*mat3(instanceMatrix)*normal;
   energy=step(1.5,finish);
   float tip=1.-step(.96,pigment.b);
   ink=mix(pigment*pigment,mix(instanceColor,vec3(1.,.98,.77),tip*.87),energy);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`,
    fragmentShader: `
 varying vec3 ink,n;
 varying float energy;
 void main(){
   vec3 N=normalize(n);
   float diffuse=.5+.5*dot(N,vec3(-.44,.78,.44));
   float gloss=pow(max(0.,dot(N,vec3(-.36,.41,.837))),22.);
   float rim=pow(max(0.,1.-abs(N.z)),3.);
   vec3 c=ink*(.19+diffuse*.84+energy*.14);
   c+=gloss*vec3(.99,.88,.71)+rim*mix(vec3(.18,.12,.19),ink*.5+vec3(.26),energy);
   gl_FragColor=vec4(c,1.);
 }`,
  })
// One view-aligned strip per shot. Project the velocity into the current
// view, including the water reflection. End-on the strip becomes a halo.
const streak = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
 varying vec2 uv0;
 varying vec3 hue;
 varying float span;
 void main(){
   vec4 o=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
   vec3 dir=mat3(modelViewMatrix)*instanceMatrix[2].xyz;
   vec2 axis=dir.xy+dir.z*o.xy/max(.1,-o.z);
   float d=length(axis);
   vec2 f=d<.0001?vec2(1.,0.):axis/d;
   // Perspective shortens a wake coming towards the eye and stretches a
   // receding one. Fade the wake on close passes to avoid a full-screen flash.
   float tail=instanceMatrix[0].x;
   float depth=max(.001,-o.z);
   float perspective=depth/max(depth*.58,depth+dir.z*tail);
   span=tail*min(1.,d)*perspective*smoothstep(.35,2.1,depth);
   float r=instanceMatrix[1].y;
   uv0=vec2(mix(-span-r,r,uv.x),position.y*r);
   o.xy+=f*uv0.x+vec2(-f.y,f.x)*uv0.y;
   gl_Position=projectionMatrix*o;
   hue=instanceColor;
 }`,
    fragmentShader: `
 varying vec2 uv0;
 varying vec3 hue;
 varying float span;
 void main(){
   float back=clamp(-uv0.x/max(.001,span),0.,1.);
   float hot=exp(-4.9*length(uv0));
   float width=.021+.082*(1.-back);
   float strand=(1.-smoothstep(.0,width,abs(uv0.y)))*step(uv0.x,0.)*(1.-back);
   float haze=exp(-11.*abs(uv0.y)-2.6*back)*step(uv0.x,0.)*(1.-back);
   float braid=abs(uv0.y-.127*sin(back*12.)*(1.-back));
   float tracer=(1.-smoothstep(.0,.042,braid))*(1.-back)*step(uv0.x,0.);
   gl_FragColor=vec4(hue*(hot*1.17+strand*.66+haze*.41+tracer*.59),1.);
 }`,
  })

export function ordnance(scene) {
  const material = core(),
    trail = streak()
  const groups = [1, 2, 4, 5, 6, 7].map((k) => ({ kind: k, geo: profile(k, material), mat: material }))
  const glow = { geo: new T.PlaneGeometry(2, 2), mat: trail }
  const pools = [...groups, glow]
  const family = new Map(groups.map((b) => [b.kind, b]))
  function append(pool, matrix, color) {
    let mesh = pool.mesh
    if (!mesh || mesh.count === mesh.instanceMatrix.count) {
      const newMesh = new T.InstancedMesh(pool.geo, pool.mat, mesh ? mesh.count * 2 : 32)
      newMesh.frustumCulled = false
      newMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      newMesh.count = 0
      newMesh.setColorAt(0, color)
      newMesh.instanceColor.setUsage(T.DynamicDrawUsage)
      if (mesh) {
        newMesh.count = mesh.count
        newMesh.instanceMatrix.array.set(mesh.instanceMatrix.array)
        newMesh.instanceColor.array.set(mesh.instanceColor.array)
        scene.remove(mesh)
        mesh.dispose()
      }
      mesh = pool.mesh = newMesh
      scene.add(mesh)
    }
    mesh.setMatrixAt(mesh.count, matrix)
    mesh.setColorAt(mesh.count++, color)
  }
  const forward = new T.Vector3(0, 0, 1),
    d = new T.Vector3(),
    q = new T.Quaternion(),
    spin = new T.Quaternion(),
    mat = new T.Matrix4(),
    scale = new T.Vector3()
  const ready = new T.Color(0xffbb39)
  return (shots, time, eye, casters) => {
    for (const pool of pools) if (pool.mesh) pool.mesh.count = 0
    function draw(b) {
      if (b.type < 0 || b.still) return
      const k = b.returned ? 7 : b.lance ? 6 : b.type,
        pool = family.get(k) || family.get(5)
      const color = b.locked && !b.returned ? ready : shade(b)
      const speed = b.dir.length()
      d.copy(b.dir).normalize()
      const r = Math.max(0.16, Math.min(1, b.m.distanceTo(eye) * 0.42)) * (b.seed ? b.growth * 1.23 : 1)
      q.setFromUnitVectors(forward, d).multiply(
        spin.setFromAxisAngle(forward, time * (k === 4 ? 1.54 : k === 2 ? 3.5 : 6.7)),
      )
      mat.compose(b.m, q, scale.setScalar(r))
      append(pool, mat, color)
      const age = (b.returned ? 2 : (b.fork?.time ?? 5)) - b.life
      const length = Math.min(Math.max(0, age) * speed, Math.min(4.5, speed * 0.119))
      mat.makeScale(length, r * 1.1, 1).setPosition(b.m)
      mat.elements[8] = d.x
      mat.elements[9] = d.y
      mat.elements[10] = d.z
      append(glow, mat, color)
    }
    for (const b of shots) draw(b)
    if (casters)
      for (const e of casters)
        if (e.fan && e.hp > 0) for (const a of e.fan) if (!a.broken && !a.hidden) draw(a)
    for (const { mesh } of pools)
      if (mesh) {
        mesh.visible = mesh.count > 0
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      }
  }
}
