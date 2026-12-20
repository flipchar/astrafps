import * as T from 'three'
import { forge } from './forge.js'
import { skin } from './finish.js'
import { silkHeight, weaveTime } from './weaver.js'
const night = 0x251128,
  violet = 0x78218a,
  shell = 0xfe8927,
  gold = 0xffd26d
const ember = '#ff330d',
  amber = '#ffb42c',
  eye = '#fff6ab'

export function weaver() {
  const f = forge(skin)
  f.finish(0.36)
  f.oval(night, [0, -0.06, -0.1], 0.86, 0.81, 0.98)
  f.oval(violet, [0, 0.36, -0.58], 0.94, 1.08, 0.97)
  f.oval(shell, [0, 0.14, 0.53], 0.81, 0.67, 0.67)
  f.oval(night, [0, 0.01, 0.87], 0.69, 0.55, 0.44)
  f.pose(42)
  for (const [z, r, t, c] of [
    [1.21, 0.41, 0.068, gold],
    [1.27, 0.32, 0.045, ember],
    [1.3, 0.24, 0.046, amber],
  ])
    f.hoop(c, [0, 0.05, z], r, t)
  f.oval(eye, [0, 0.05, 1.32], 0.15, 0.245, 0.09)
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z]
    f.pose(43 * s)
    f.arc(
      shell,
      [p(0.29, -0.19, 1), p(0.53, -0.42, 1.1), p(0.48, -0.74, 1.36), p(0.12, -0.88, 1.55)],
      [0.2, 0.19, 0.09, 0.005],
      16,
    )
    f.arc(
      ember,
      [p(0.27, -0.23, 1.15), p(0.38, -0.46, 1.21), p(0.36, -0.68, 1.39), p(0.12, -0.88, 1.55)],
      [0.051, 0.045, 0.02, 0.004],
    )
    f.pose(0)
    for (let i = 0; i < 3; i++) {
      const q = p(0.39 + i * 0.108, 0.455 - i * 0.16, 1.125)
      f.oval(night, q, 0.165)
      f.oval(amber, [q[0], q[1], 1.22], 0.091)
      const z = -0.12 - i * 0.37
      f.arc(
        i % 2 ? gold : shell,
        [p(0.05, 1.31, z), p(0.67, 1.1, z), p(1, 0.54, z - 0.25), p(0.79, 0.18, z - 0.57)],
        [0.125, 0.19, 0.11, 0.015],
      )
      f.rod(ember, p(0.6, 1.16, z + 0.14), p(0.88, 0.77, z + 0.05), 0.06, 0.02)
    }
    for (let i = 0; i < 4; i++) {
      f.pose((44 + i) * s)
      const d = 1.5 - i
      const root = p(0.56, -0.15, d * 0.39)
      const joint = p(1.7 - 0.16 * d * d, 0.99 - 0.23 * i, 1.09 * d)
      const toe = p(2.42 - 0.27 * d * d, -1.39, 1.26 * d)
      f.arc(night, [root, p(1.11, 0.12, d * 0.83), joint], [0.266, 0.176, 0.26])
      f.oval(shell, joint, 0.244, 0.22, 0.26)
      const horn = p(1.94 - 0.16 * d * d, 1.56 - 0.23 * i, 1.06 * d)
      f.arc(gold, [joint, p(1.7 - 0.16 * d * d, 1.31 - 0.23 * i, 1.1 * d), horn], [0.175, 0.107, 0.002])
      f.rod(night, root, joint, 0.072, 0.126)
      f.oval(amber, [joint[0], joint[1] + 0.08, joint[2] + 0.19], 0.105)
      const shin = [
        joint,
        p(2.06 - 0.22 * d * d, 0.26 - 0.25 * i, 1.22 * d),
        p(2.35 - 0.26 * d * d, -0.71 - 0.15 * i, 1.29 * d),
        toe,
      ]
      f.arc(violet, shin, [0.22, 0.21, 0.103, 0.015], 16, 7, 0.17)
      f.arc(
        gold,
        shin.map(([x, y, z]) => [x + s * 0.13, y, z]),
        [0.053, 0.091, 0.058, 0.001],
      )
      f.arc(shell, [root, p(1.14, 0.42, d * 0.89), joint], [0.142, 0.1, 0.041])
      f.arc(
        ember,
        shin.map(([x, y, z]) => [x - s * 0.06, y, z + 0.145]),
        [0.024, 0.039, 0.015, 0.001],
      )
    }
  }
  return f.mesh()
}

// World-space vertical strip. Amber dashes close into a continuous red
// filament at the exact moment the simulation enables the contact test.
export function silkArt() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { age: { value: 0 }, snap: { value: new T.Vector3() } },
    vertexShader: `varying vec2 tile;void main(){tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec2 tile;
    uniform float age;
    uniform vec3 snap;
    void main(){
      float t=clamp(age/${weaveTime.toFixed(3)},0.,1.);
      float armed=step(1.,t);
      float x=tile.x,y=(tile.y-.5)*1.7;
      float u=snap.x;
      float gap=abs(x-snap.y);
      float tip=gap-u*(1.72-.72*u);
      float recoil=exp(-max(0.,tip)*7.)*sin(u*3.14159);
      float curl=sin(59.*tip+19.*u)*recoil;
      y+=.38*curl+.15*recoil;
      float wave=sin(x*60.-age*22.)*.06+sin(38.*x+age*18.)*.047;
      float d=min(abs(y),abs(abs(y)-.13-wave));
      float aa=max(.008,fwidth(y));
      float core=1.-smoothstep(.021,.049+aa,d);
      float dash=smoothstep(.33,.51,fract(18.*x-age*4.));
      float flare=exp(-abs(y)*5.);
      float flash=exp(-abs(age-${weaveTime.toFixed(3)})*9.);
      float spark=pow(max(0.,cos(x*29.-age*17.)),18.);
      float bar=1.-smoothstep(.03,.07,abs(y-.38+.26*abs(fract(x*9.)-.5)));
      float spun=1.-smoothstep(t,t+.07,x);
      float pulse=exp(-abs(t-x)*54.)*(1.-armed);
      float alpha=max(core*mix(.22+.78*dash,1.,armed),flare*.71)+spark*flare*.5;
      alpha=alpha*spun+(.95*bar+.6*dash*core+pulse*exp(-abs(y)*2.))*(1.-armed);
      vec3 hot=mix(vec3(1.,.51,.02),vec3(1.,.032,.003),armed);
      vec3 c=hot*(1.+flare+flash)+vec3(1.,.93,.62)*core*(.26+armed*.74);
      if(u>0.){
        float arc=exp(-abs(tip)*51.-abs(y)*5.);
        float keep=smoothstep(-.012,.003,tip)*(1.-smoothstep(.41,.96,u));
        vec3 dye=snap.z>0.?vec3(.01,.81,1.):hot;
        c=mix(dye,vec3(1.,.99,.86),core*.83)+arc*2.;
        alpha=(alpha*keep+arc*1.6*spun)*(1.-smoothstep(.68,1.,u));
        pulse=0.;
      }
      gl_FragColor=vec4(c+vec3(1.,.72,.23)*pulse,clamp(alpha,0.,1.)*smoothstep(.0,.08,age));
    }`,
  })
  const line = new T.Mesh(new T.PlaneGeometry(1, 1.7), mat)
  const tails = []
  function draw(get, e, u = 0) {
    const mesh = get(e.silk, line),
      n = e.nest
    mesh.renderOrder = 8
    mesh.position.set((n.x + n.end) / 2, silkHeight, n.z)
    mesh.scale.x = n.end - n.x
    mesh.userData.age = e.silk.age
    mesh.userData.snap = u
    mesh.userData.cut = e.cut ?? 0
    mesh.userData.safe = e.reason === 'dash' || e.reason === 'cut'
    mesh.onBeforeRender = function () {
      mat.uniforms.age.value = this.userData.age
      mat.uniforms.snap.value.set(this.userData.snap, this.userData.cut, this.userData.safe ? 1 : 0)
      mat.uniformsNeedUpdate = true
    }
  }
  draw.reset = () => {
    tails.length = 0
  }
  draw.snap = (data, time) => tails.push({ ...data, time, silk: { age: data.age } })
  draw.tails = (get, time) => {
    for (let i = tails.length - 1; i >= 0; i--) {
      const e = tails[i],
        u = (time - e.time) / 0.31
      if (u < 0 || u >= 1) tails.splice(i, 1)
      else draw(get, e, Math.max(0.001, u))
    }
  }
  return draw
}
