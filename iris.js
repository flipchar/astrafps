import * as T from 'three'

// Gold rims and black enamel plates slide over an ellipsoid. Each point
// on a lid stays on a circle around the horizontal axis in eye space.
const { sin, cos } = Math
export function hornBands(f, points) {
  const rail = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  const ring = new T.TorusGeometry(1, 0.102, 6, 20)
  const pole = new T.Vector3(0, 0, 1)
  for (const [t, r] of [
    [0.27, 0.19],
    [0.32, 0.176],
    [0.48, 0.152],
    [0.64, 0.119],
    [0.77, 0.087],
  ]) {
    const rot = new T.Quaternion().setFromUnitVectors(pole, rail.getTangentAt(t))
    f.add(ring, 0xffc777, rail.getPointAt(t).toArray(), [r, r, r], rot)
  }
  f.rod(0x392239, rail.getPointAt(0.32).toArray(), rail.getPointAt(0.27).toArray(), 0.174, 0.187, 16)
  f.rod('#ff9727', rail.getPointAt(0.302).toArray(), rail.getPointAt(0.287).toArray(), 0.182, 0.187, 16)
}
export function iris(f) {
  f.finish(3)
  f.add(new T.SphereGeometry(1, 48, 32), 0x310549, [0, 0.06, 0.735], [0.72, 0.565, 0.463])
  f.finish(0.82)
  for (const s of [-1, 1]) {
    f.pose(18 * s)
    const point = (a, b, h = 1) => [
      0.744 * sin(a) * h,
      0.06 + s * 0.585 * cos(a) * sin(b) * h,
      0.735 + 0.492 * cos(a) * cos(b) * h,
    ]
    const strip = (lo, hi, h, c) => {
      const geo = new T.PlaneGeometry(1, 1, 40, 8)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i) * 3.11
        const b = lo + (hi - lo) * (0.5 + p.getY(i) * s)
        p.setXYZ(i, ...point(a, b, h))
      }
      geo.computeVertexNormals()
      f.add(geo, c, [0, 0, 0])
    }
    strip(0.815, 1.81, 1, 0x21162c)
    strip(0.822, 0.947, 1.015, 0xba7135)
    strip(0.818, 0.847, 1.021, '#ffb852')
    strip(1.02, 1.074, 1.01, 0xd78d3e)
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.242
      f.arc(
        i % 2 ? 0xa05e34 : 0xffcb76,
        [point(a - 0.095, 1.47, 1.015), point(a, 1.1, 1.045), point(a + 0.095, 1.47, 1.015)],
        [0.01, 0.026, 0.008],
        7,
        5,
      )
      f.rod(i % 2 ? 0x895025 : '#ffe192', point(a, 0.972, 1.03), point(a, 1.19, 1.048), 0.015, 0.002, 6)
    }
    f.pose(0)
    const pt = (x, y, z) => [x * s, y, z]
    for (let j = 0; j < 4; j++) {
      const h = j * 0.099
      f.arc(
        j % 2 ? 0xad6d3c : 0x49294a,
        [
          pt(0.62, 0.27 + h, 0.87 - h),
          pt(0.89, 0.41 + h, 0.54 - h),
          pt(1.12, 0.57 + h, 0.27 - h),
          pt(1.35, 0.86 + h, 0.22 - h),
        ],
        [0.04, 0.098, 0.061, 0.003],
        12,
        7,
        0.13,
      )
    }
    f.oval(0x261423, pt(0.746, 0.06, 0.737), 0.16, 0.172, 0.12)
    f.hoop(0xffbd63, pt(0.746, 0.06, 0.831), 0.102, 0.021)
    f.oval('#fa69ef', pt(0.746, 0.06, 0.854), 0.065, 0.065, 0.044)
  }
  f.finish(0.74)
}
export function eyePose(e, out) {
  const stunned = Math.min(1, Math.max(0, e.dazed || 0) * 4)
  const firing = e.sweep ? Math.min(1, 1 + e.sweep.elapsed / 1.12) : Math.max(0, e.strike || 0)
  const blink = e.sweep || firing > 0 || stunned ? 0 : Math.max(0, 1 - Math.abs((e.age % 4.7) - 3.54) * 9)
  const closure = Math.max(blink * 0.69, stunned * 0.6) - firing * 0.12
  return out.set(closure, stunned, e.enraged ? 1 : 0, firing)
}
export const eyelidMotion = `
 if(j==18.){
   vec2 pivot=vec2(.06,.735),scale=vec2(.585,.492);
   vec2 q=(p.yz-pivot)/scale;
   float a=s*gaze.x*(1.-smoothstep(.85,1.81,atan(abs(q.x),q.y)));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=pivot+scale*(rot*q);
   n.yz=rot*n.yz;
 }
`
export const irisLight = `
 if(M>2.5){
   vec2 q=(L.xy-vec2(0.,.06))/.41;
   float r=length(q),a=atan(q.y,q.x);
   float pupil=.31+.026*sin(clock*3.)+.18*gaze.y-.17*gaze.w;
   float slit=length(vec2(q.x/pupil,q.y/.81));
   float edge=max(.012,fwidth(slit));
   float width=max(.012,fwidth(r));
   float spokes=sin(43.*a+sin(25.*a+r*3.)*1.6+sin(r*9.+clock)*.32);
   float detail=1.-smoothstep(.012,.065,width);
   float filaments=spokes*.18+detail*(.19*sin(a*119.+r*7.+spokes*2.)+.13*cos(a*73.-r*14.));
   float core=1.-smoothstep(.48,1.,r);
   float limbus=1.-smoothstep(width,width+.043,abs(r-.973));
   float goldRing=1.-smoothstep(width,width+.023,abs(r-.84));
   vec3 sclera=mix(vec3(.065,.004,.132),vec3(.69,.018,1.),clamp(.65-(r-1.)*.92+filaments*.39,0.,1.));
   vec3 gold=mix(vec3(.94,.345,.034),vec3(1.,.044,.009),gaze.z);
   float strata=.12*sin(r*51.+spokes*2.+filaments*6.);
   float veins=clamp(.65+filaments*1.35+strata*detail,.16,1.3);
   vec3 iris=gold*veins+vec3(.24,.18,.033)*core*veins;
   iris+=goldRing*vec3(.71,.55,.18)*smoothstep(-.7,.1,cos(a*32.+clock));
   color=mix(iris,sclera,smoothstep(.86,.95,r));
   color+=vec3(.94,.49,.35)*limbus;
   color=mix(color,vec3(.012,.002,.024),1.-smoothstep(1.-edge,1.+edge,slit));
   color+=vec3(1.,.83,.38)*(1.-smoothstep(edge,edge+.064,abs(slit-1.11)));
   color+=gaze.w*vec3(.71,.117,.037)*(.23+.77*limbus)*smoothstep(.96,1.3,slit);
   color*=1.-gaze.y*.64;
   float shine=length((q-vec2(-.37,.41))*vec2(.86,1.42));
   color+=vec3(.91,.97,1.)*(1.-smoothstep(.095,.137,shine));
   color+=vec3(.53,.43,.98)*(1.-smoothstep(.02,.064,length(q-vec2(-.18,.34))));
   color*=1.-.52*smoothstep(.63,1.31,abs(q.y)+.7*gaze.x);
 }
`
