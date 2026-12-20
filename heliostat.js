import * as T from 'three'
import { sweepGuide } from './sweepGuide.js'
import { mirrorArrow, solarGlass } from './solarPier.js'
import { forge } from './forge.js'
import { slings } from './atlas.js'
import { stone } from './finish.js'
import { PI, glow, cos, sin } from './art.js'
const brass = 0xd58b38,
  gold = 0xffdb94,
  dark = 0x291733,
  sun = '#ffb632',
  hot = '#fff3c1'
const sides = [-1, 1]
export function heliostats(group, map, batch, moving) {
  solarGlass(group, map, moving)
  // Keep the solar limb visible from the side ramps as well as the nave.
  const uniforms = { time: { value: 0 }, dawn: { value: 0 }, flash: { value: 0 } }
  const star = new T.Mesh(
    new T.SphereGeometry(11, 64, 40),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
   varying vec3 v,n;
   void main(){
    n=normal;
    v=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader: `
   varying vec3 v,n;
   uniform float time,dawn,flash;
   void main(){
    vec3 dir=normalize(n);
    float limb=1.-max(0.,dot(dir,normalize(v)));
    vec3 flow=dir*6.;
    for(int i=1;i<5;i++){
      flow+=.66*sin(flow.zxy*float(i)+time*.35)+.52*cos(flow.yzx*float(i)-time*.41);
    }
    float vein=pow(.5+.5*cos(flow.x+flow.y+flow.z),4.);
    float fire=pow(limb,2.4)*(.55+vein*1.6)+.047*vein+pow(limb,9.)*2.;
    vec3 c=mix(vec3(.59,.032,.88),vec3(1.,.33,.034),max(flash,dawn));
    gl_FragColor=vec4(vec3(.009,.002,.023)+c*(fire+flash*vein+dawn*(.65+.74*vein))+vec3(.98,.64,.31)*pow(limb,14.),1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  star.position.set(0, 30, -329)
  group.add(star)
  moving.push((time, g) => {
    star.visible = g.p.distanceToSquared(star.position) < 185 * 185
    uniforms.time.value = time
    uniforms.dawn.value = g.clear ? T.MathUtils.smoothstep(g.time - (g.journey.dawnAt ?? -5), 0, 1.08) : 0
    uniforms.flash.value = g.journey.bolt ? Math.max(0, 1 - (g.time - g.journey.bolt.start)) : 0
  })
  for (const pad of map.pads.filter((a) => a.mirror)) {
    const { x, y, z } = pad
    const side = Math.sign(x)
    const sx = slings.x * side,
      sz = slings.z
    const iris = forge(stone)
    iris.finish(0.8)
    for (const r of [3.3, 3.55, 3.85, 4.4])
      iris.hoop(r === 3.55 ? hot : r === 4.4 ? sun : brass, [0, 0, 0], r, r === 3.85 ? 0.2 : 0.085)
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16,
        pt = (r, b, h) => [r * cos(a + b), r * sin(a + b), h]
      iris.arc(
        i % 4 ? gold : brass,
        [pt(3.75, 0, 0), pt(4.5, 0.04, 0.3), pt(i % 4 ? 4.9 : 6.25, 0.18, 0)],
        [0.19, 0.155, 0.01],
        7,
        5,
      )
      iris.rod(sun, pt(3.32, 0, 0), pt(i % 4 ? 3.13 : 2.78, 0, 0.1), 0.072, 0.01)
    }
    const ring = iris.mesh()
    // Both rails trace the actual sling parabola up to the mirror pad.
    const flow = new T.InstancedMesh(
      new T.OctahedronGeometry(1),
      new T.MeshBasicMaterial({
        color: 0xffdd71,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      64,
    )
    flow.frustumCulled = false
    flow.userData.release = () => {
      flow.dispose()
      flow.geometry.dispose()
      flow.material.dispose()
    }
    group.add(flow)
    const pose = new T.Object3D()
    const next = new T.Vector3()
    const mark = (u, s, out) =>
      out.set(
        sx + (x - sx) * u,
        0.23 + y * u + 14 * slings.duration ** 2 * u * (1 - u),
        sz + (z - sz) * u + s * 2.35,
      )
    const lamps = forge(stone)
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 10
      const at = (d, r) => [r * cos(a + d), r * sin(a + d), 0]
      lamps.arc(hot, [at(-0.11, 3.04), at(0, 3.14), at(0.11, 3.04)], [0.01, 0.108, 0.01], 6, 5)
    }
    const inner = lamps.mesh()
    ring.add(inner)
    ring.position.set(sx, 2.95, sz)
    for (const s of sides) glow(ring, 0xff9229, s * 3.5, 0, 0.2, 6, 0.83)
    group.add(ring)
    const path = batch(sx, sz)
    for (const s of sides) {
      for (let i = 0; i < 5; i++)
        path.rod(
          sun,
          [sx + side * (4 + i * 2), 0.08, sz + s * 2.35],
          [sx + side * (2.5 + i * 2), 0.08, sz],
          0.05,
        )
      path.rod(brass, [sx, 0.05, sz + s * 2.6], [sx + side * 12, 0.05, sz + s * 2.6], 0.11)
      for (const d of [-6, 0, 6]) {
        const p = (u, v, h) => [sx + side * (d + u), h, sz + s * v]
        path.rod(dark, p(0, 8.94, 0), p(0, 8.94, 18), 0.57, 0.38)
        path.rod(brass, p(0, 8.48, 0), p(0, 8.58, 15), 0.19, 0.11)
        for (const h of [1, 1.35, 7, 10, 14, 15])
          path.hoop(h === 7 ? sun : gold, p(0, 8.85, h), 0.59, 0.08, PI / 2)
        for (const dir of sides)
          path.arc(brass, [p(0, 8.75, 5), p(dir * 0.64, 8.77, 9), p(dir * 3, 8.8, 11.3)], [0.24, 0.17, 0.04])
        path.rod(gold, p(0, 8.94, 18), p(0, 8.94, 22), 0.48, 0)
      }
    }
    moving.push((t, g) => {
      ring.visible =
        !g.clear &&
        (g.journey.mask & 48) === 48 &&
        !(g.journey.mirrors & pad.mirror) &&
        Math.hypot(g.p.x - sx, g.p.z - sz) < 115
      ring.rotation.set(0, (side * PI) / 2, -t * 0.58, 'YXZ')
      inner.visible = g.journey.ringReady === side
      inner.rotation.z = t * 1.42
      flow.visible = ring.visible && Math.abs(g.p.z - sz) < 38 && Math.abs(g.p.x - sx) < 54
      if (flow.visible) {
        const ride = g.journey.slingRide?.target.mirror === pad.mirror
        flow.material.opacity = ride || inner.visible ? 0.95 : 0.54
        let k = 0
        for (let i = 0; i < 32; i++) {
          const u = ((i + g.time * 9) % 32) / 32
          const r = 0.052 + 0.065 * (1 + sin(u * 18.85 - t * 7))
          for (const s of sides) {
            mark(u, s, pose.position)
            pose.lookAt(mark(u + 0.01, s, next))
            pose.scale.set(r, r, r * 2.35)
            pose.updateMatrix()
            flow.setMatrixAt(k++, pose.matrix)
          }
        }
        flow.instanceMatrix.needsUpdate = true
      }
    })
    const f = batch(x, z)
    f.finish(0.74)
    // Two feathered crescents hang over the launch ring. No opaque plinth in the running lane.
    for (const s of sides) {
      const point = (u, h, d = 0) => [x + side * d, y + h, z + s * u]
      f.arc(brass, [point(8, 21), point(5, 14), point(4, 9), point(0, 6)], [0.02, 0.52, 0.73, 0.11], 21)
      f.arc(
        gold,
        [point(8, 21, -0.12), point(5, 14, -0.54), point(4, 9, -0.74), point(0, 6, -0.21)],
        [0.02, 0.11, 0.14, 0.01],
        21,
      )
      for (let i = 0; i < 8; i++) {
        const u = 3.12 + i * 0.38
        f.arc(
          i % 2 ? dark : brass,
          [
            point(u, 8 + i),
            point(6 + i * 0.43, 9 + i * 1.41),
            point(12 + i * 0.46, 9 + i * 1.71, 1),
            point(13 + i * 0.49, 12 + i * 1.86, 2),
          ],
          [0.17, 0.82, 0.39, 0.01],
          14,
        )
        f.rod(
          hot,
          point(12 + i * 0.46, 9 + i * 1.71, 0.56),
          point(13 + i * 0.49, 12 + i * 1.86, 2),
          0.068,
          0.011,
        )
      }
    }
    for (const r of [2.41, 3, 4.35, 5]) f.hoop(r === 3 ? sun : brass, [x, y + 0.064, z], r, 0.089, PI / 2)
    for (let i = 0; i < 24; i++) {
      const a = (PI * i) / 12
      const point = (r) => [x + r * cos(a), y + 0.081, z + r * sin(a)]
      f.rod(gold, point(3.1), point(4.26), 0.072, 0.19)
    }
    f.finish(0)
    const face = forge(stone)
    face.finish(0.76)
    face.oval(dark, [0, 0, 0], 3.64, 3.64, 0.52)
    for (const r of [2.22, 2.52, 3.47, 3.79]) face.hoop(r === 2.52 ? sun : gold, [0, 0, 0.37], r, 0.112)
    for (let j = 0; j < 20; j++) {
      const a = (PI * j) / 10
      const pt = (r, h, b = 0) => [r * cos(a + b), r * sin(a + b), h]
      face.arc(
        j % 2 ? sun : brass,
        [pt(1, 0.51), pt(2, 0.62, 0.18), pt(3.48, 0.46, 0.36)],
        [0.21, 0.17, 0.011],
        8,
        5,
      )
      face.rod(brass, pt(3.64, 0.2), pt(j % 2 ? 4.21 : 4.77, 0.2), 0.19, 0.01)
    }
    face.oval(hot, [0, 0, 0.62], 1.22, 1.22, 0.47)
    for (const r of [1.32, 1.6, 2.24, 3.32, 3.6])
      face.hoop(r === 1.6 || r === 3.32 ? sun : gold, [0, 0, -0.55], r, 0.09)
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8,
        pt = (r, b) => [r * cos(a + b), r * sin(a + b), -0.6]
      for (const s of sides)
        face.arc(
          i % 2 ? gold : sun,
          [pt(1.7, 0), pt(2.36, s * 0.16), pt(3.28, 0)],
          [0.07, 0.126, 0.025],
          7,
          5,
        )
    }
    face.oval(hot, [0, 0, -0.58], 1.12, 1.12, 0.52)
    const disk = face.mesh()
    glow(disk, 0xff9635, 0, 0, 1.14, 15, 0.71)
    glow(disk, 0xff9836, 0, 0, -1.2, 12, 0.64)
    group.add(disk)
    const arrows = forge(stone)
    for (const s of sides)
      for (let i = 0; i < 3; i++)
        arrows.rod(hot, [s * 1.62, 1 + i * 0.89, 0], [0, 2 + i * 0.89, 0], 0.15, 0.18)
    const arrow = arrows.mesh()
    group.add(arrow)
    moving.push((t, g) => {
      disk.visible = arrow.visible =
        !g.clear && !(g.journey.mirrors & pad.mirror) && Math.hypot(g.p.x - x, g.p.z - z) < 139
      const angle = Math.atan2(g.p.x - x, g.p.z - z)
      disk.position.set(x, y + 11, z)
      disk.rotation.set(0, (-side * PI) / 2, t * 0.72 * side, 'YXZ')
      arrow.position.set(x, y + 0.28 * sin(5 * t), z)
      arrow.rotation.y = angle
      const amount = mirrorArrow(Math.hypot(g.p.x - x, g.p.z - z))
      arrow.visible = arrow.visible && amount > 0
      arrow.scale.setScalar(amount)
    })
  }
}

function ray(color, core) {
  const ray = new T.Group()
  for (const [width, opacity] of [
    [1, 0.97],
    [1.84, 0.38],
    [3.6, 0.14],
    [6, 0.055],
  ]) {
    const mat = new T.MeshBasicMaterial({
      color: width === 1 ? core : color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    ray.add(new T.Mesh(new T.CylinderGeometry(width, width, 1, 10).rotateX(PI / 2), mat))
  }
  return ray
}
function line(mesh, a, b, r) {
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.lookAt(b)
  mesh.scale.set(r, r, Math.max(0.001, a.distanceTo(b)))
}
export function solarEffects() {
  const guide = sweepGuide()
  const pink = ray(0xff194a, 0xffcb96),
    amber = ray(0xff9524, 0xfff9bf)
  const impact = new T.Group()
  glow(impact, 0xff194a, 0, 0, 0, 4, 0.83)
  const joint = new T.Vector3()
  return (get, g) => {
    const e = g.enemies.find((a) => a.sweep)
    if (e) {
      const beam = e.sweep
      guide(get, e)
      const r = beam.elapsed < 0 ? 0.024 + e.tell * 0.045 : 0.26 + 0.05 * sin(g.time * 49)
      const m = get(beam, pink)
      line(m, e.m, beam.end, r)
      const point = get(beam.end, impact)
      point.position.copy(beam.end)
      point.scale.setScalar(r * 6)
    }
    const b = g.journey.bolt
    if (b && g.time - b.start < 0.78) {
      const t = (g.time - b.start) / 0.78
      const width = 0.53 * (1 - t * t)
      joint.set(0, 30, -329)
      line(get(b.origin, amber), b.origin, joint, width)
      line(get(b.end, amber), joint, b.end, width)
    }
  }
}
