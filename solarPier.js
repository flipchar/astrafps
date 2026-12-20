import * as T from 'three'
import { mirrorPads } from './atlas.js'

const iron = 0x211c33,
  dark = 0x14182b,
  bronze = 0x975032,
  gold = 0xffc674,
  amethyst = '#cf79fa'
const sides = [-1, 1]
export function mirrorArrow(distance) {
  return T.MathUtils.smoothstep(distance, 4, 13)
}

// Each pair of lanterns belongs to one mirror. Use the same bearing for
// all four panels so two faces seen around a corner always agree.
export function galleryFaces(b) {
  return [0, 1, 2, 3].map((i) => {
    const yaw = (i * Math.PI) / 2,
      c = Math.round(Math.cos(yaw)),
      s = Math.round(Math.sin(yaw))
    const point = (u, h, d) => [b.x + c * u + s * d, h, b.z - s * u + c * d]
    return { yaw, point }
  })
}

export function solarPier(f, b) {
  const { x, z } = b
  f.finish(0.52)
  f.bevel(iron, [x, 7.8, z], 7.66, 16.3, 7.66, 0.48)
  for (const [h, w, r, color] of [
    [0.33, 8.94, 0.76, dark],
    [0.89, 8.72, 0.35, bronze],
    [1.14, 8.53, 0.1, gold],
    [13.55, 8.49, 0.31, bronze],
    [13.84, 8.88, 0.18, gold],
    [14.27, 8.66, 0.61, dark],
    [14.68, 8.8, 0.12, bronze],
    [15.8, 8.14, 0.36, bronze],
  ]) {
    f.bevel(color, [x, h, z], w, r, w, Math.min(0.13, r * 0.39))
  }
  for (const { point: p } of galleryFaces(b)) {
    const pole = (h, r = 3.82) => p(r, h, r)
    f.rod(dark, pole(1), pole(16), 0.64, 0.52, 8)
    f.rod(bronze, pole(1.2, 4.14), pole(15.73, 4.14), 0.265, 0.19, 7)
    for (const h of [2.4, 11.86, 12.41, 15.87]) f.rod(gold, pole(h - 0.13), pole(h + 0.08), 0.67, 0.57, 8)
    for (const a of sides) {
      const q = (u, h, d = 4.07) => p(a * u, h, d)
      f.rod(bronze, q(2.71, 1), q(2.71, 10), 0.28, 0.19, 8)
      f.rod(gold, q(2.31, 1), q(2.31, 9.3), 0.062, 0.062, 5)
      f.arc(
        bronze,
        [q(2.71, 8.6), q(2.57, 10.36), q(1.42, 11.67), q(0, 13.43)],
        [0.24, 0.32, 0.2, 0.04],
        12,
        6,
      )
      f.arc(
        gold,
        [q(2.31, 9.18), q(2.11, 10.07), q(0.96, 11.47), q(0, 12.58)],
        [0.09, 0.07, 0.07, 0.02],
        9,
        5,
      )
      f.arc(iron, [q(3.42, 2), q(3.34, 8), q(3.01, 11.24), q(0.19, 13.67)], [0.38, 0.37, 0.31, 0.06], 10, 6)
      f.rod(amethyst, q(3.08, 2.1), q(3.08, 9.36), 0.033, 0.056, 5)
      f.rod(gold, q(0, 1.27), q(2.38, 4), 0.031, 0.109, 6)
      f.rod(bronze, q(0, 2.23), q(2.38, 4), 0.15, 0.09, 6)
      f.closeup(() => {
        for (let i = 0; i < 5; i++) {
          const d = 1.35 + 0.225 * i
          f.arc(
            gold,
            [q(0.08, 10.93 - i * 0.45), q(d, 9.6 - i * 0.42), q(2.25, 8.17 - i * 0.36)],
            [0.013, 0.051, 0.01],
            7,
            4,
          )
        }
      })
    }
  }
  // An openwork crown leaves the fight visible across the upper deck.
  for (const r of [2.88, 3.98]) f.hoop(gold, [x, 16, z], r, 0.075, Math.PI / 2, 0, 0, 24)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const pt = (r, y, d = 0) => [x + r * Math.cos(a + d), y, z + r * Math.sin(a + d)]
    f.arc(
      bronze,
      [pt(3.25, 15.8), pt(3.58, 18.12, 0.06), pt(2.82, 20.36, 0.16), pt(0.22, 24.32, 0.36)],
      [0.33, 0.16, 0.12, 0.02],
      10,
      5,
    )
    f.rod(gold, pt(3.84, 16), pt(4.21, i % 3 ? 18.9 : 21.57), 0.22, 0.006, 6)
    f.rod(amethyst, pt(2.06, 16), pt(0.91, 21, 0.36), 0.075, 0.016, 5)
  }
  f.rod(iron, [x, 15.96, z], [x, 25.9, z], 1.22, 0, 12)
  f.rod(gold, [x, 23, z], [x, 28, z], 0.41, 0, 9)
  for (const h of [17.36, 17.74, 19.5])
    f.hoop(h === 17.74 ? amethyst : gold, [x, h, z], h > 19 ? 3.29 : 3.74, 0.087, Math.PI / 2, 0, 0, 24)
  f.finish(0)
}

export const solarPost = (b) => b.pier && Math.abs(b.x) === 30 && (b.z === -294 || b.z === -336)

export function solarGlass(group, map, moving) {
  const posts = map.blocks.filter(solarPost)
  const panes = posts.flatMap(galleryFaces)
  const geom = new T.PlaneGeometry(4.56, 11.1)
  const state = { value: new T.Vector3() }
  const signals = posts.map(() => new T.Vector3())
  const mesh = new T.InstancedMesh(
    geom,
    new T.ShaderMaterial({
      uniforms: { state, signals: { value: signals } },
      vertexShader: `
      varying vec2 pos; varying vec3 cue;
      uniform vec3 signals[4];
      void main(){
        pos=position.xy;
        cue=signals[gl_InstanceID/4];
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      uniform vec3 state; varying vec2 pos; varying vec3 cue;
      float line(float d,float w){return 1.-smoothstep(w,w+max(.015,fwidth(d)),abs(d));}
      void main(){
        float lit=cue.y;
        float x=abs(pos.x),y=pos.y;
        float peak=5.51-x*.84-.23*x*x;
        if(y>peak)discard;
        vec2 v=pos-vec2(0.,.48);
        float r=length(v),a=atan(v.y,v.x);
        float veins=sin(pos.x*18.+cos(y*8.))*sin(y*21.+sin(x*14.));
        float slat=abs(fract(x*.82+y*.43)-.5);
        float lattice=max(line(slat,.013),line(fract(x*.82-y*.43)-.5,.015));
        vec3 lead=vec3(.11,.065,.13);
        vec3 c=mix(vec3(.07,.025,.18),vec3(.52,.086,.37),slat*1.27+.11*veins+.2*cos(y*1.2));
        c=mix(c,lead,lattice);
        float spokes=line(sin(a*12.+r*1.6)*r,.042);
        float wheel=line(r-1.83,.051)+line(r-1.98,.021)+line(r-1.25,.04);
        float petals=line(r-1.51-.23*cos(a*12.),.037);
        c=mix(c,lead,(1.-smoothstep(1.82,1.9,r))*.88);
        c+=vec3(.81,.48,.23)*(wheel+petals+.64*spokes*smoothstep(1.24,1.4,r));
        float ray=pow(max(0.,cos(a*12.+state.x*.96)),6.);
        float orb=1.-smoothstep(.59,.67,r);
        float flame=1.-smoothstep(.76,.85,r-.34*ray);
        vec3 sun=vec3(1.,.51,.05)*flame+vec3(1.,.86,.52)*orb;
        float h=abs(y+2.55);
        float dash=fract((pos.x*sign(cue.x)+h*.74)*.83-state.x*1.25);
        float arrow=line(dash-.56,.1)*(1.-smoothstep(.55,.86,h))*smoothstep(.01,.08,abs(cue.x));
        float bright=pow(max(0.,1.-r*.41),2.);
        c+=lit*(sun+vec3(1.,.69,.2)*arrow+vec3(.95,.28,.05)*bright);
        c+=vec3(.88,.52,.21)*line(peak-y-.12,.039);
        float wave=abs(r-cue.z*6.4);
        vec3 pulse=vec3(1.,.51,.19)*(1.-smoothstep(.06,.68,wave))*(.7+petals+orb+ray);
        gl_FragColor=vec4(c*(.48+.52*lit)+pulse,1.);
      }`,
    }),
    panes.length,
  )
  const pose = new T.Object3D()
  panes.forEach(({ point, yaw }, i) => {
    pose.position.set(...point(0, 6.83, 3.87))
    pose.rotation.y = yaw
    pose.updateMatrix()
    mesh.setMatrixAt(i, pose.matrix)
  })
  group.add(mesh)
  mesh.userData.release = () => {
    mesh.dispose()
    geom.dispose()
    mesh.material.dispose()
  }
  moving.push((time, g) => {
    mesh.visible = Math.abs(g.p.z + 315) < 150 && Math.abs(g.p.x) < 170
    const j = g.journey
    const active = !g.clear && (j.mask & 48) === 48
    state.value.x = time
    for (let i = 0; i < posts.length; i++) {
      const { x, z } = posts[i]
      const pad = mirrorPads[x < 0 ? 0 : 1]
      const dx = x - g.p.x,
        dz = z - g.p.z,
        px = pad.x - g.p.x,
        pz = pad.z - g.p.z
      const bearing = (dx * pz - dz * px) / Math.max(0.001, Math.hypot(dx, dz) * Math.hypot(px, pz))
      signals[i].set(
        bearing,
        active && !(j.mirrors & pad.mirror) ? 1 : 0,
        j.bolt?.mirror === pad.mirror ? g.time - j.bolt.start : 2,
      )
    }
  })
}
