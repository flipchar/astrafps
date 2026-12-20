import * as T from 'three'
import { PI, sin, cos } from './art.js'
import { clockwork } from './tideDial.js'

// One continuous seascape behind the ribs. Trace a ray through the glass
// to give the distant silhouettes parallax across all five bays.
function deepWindow(group, moving) {
  const clock = { value: 0 }
  const pane = new T.Mesh(
    new T.PlaneGeometry(60, 36),
    new T.ShaderMaterial({
      uniforms: { clock },
      vertexShader: `
    varying vec3 world;
    void main(){world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
    `,
      fragmentShader: `
    uniform float clock;
    varying vec3 world;
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float fin(vec2 p,vec2 v,float width){
      float t=clamp(dot(p,v)/dot(v,v),.0,1.);
      return length(p-v*t)-width*(1.-t)*(.5+2.*t);}
    float whale(vec2 p,float t){
      float u=clamp(-p.x*.1,0.,1.);
      p.y+=u*u*sin(t+u*3.)*1.68;
      float d=length(vec2(max(0.,abs(p.x+.75)-2.5),p.y))-1.91;
      float k=clamp((-p.x-3.)/7.,0.,1.);
      d=min(d,length(p+vec2(3.+7.*k,0.))-mix(1.9,.26,k));
      d=min(d,fin(p-vec2(-4.,1.35),vec2(-1.6,1.24),.83));
      d=min(d,fin(p-vec2(.1,-1.1),vec2(-3.2,-2.24+.52*sin(t)),.81));
      for(int i=-1;i<=1;i+=2)d=min(d,fin(p+vec2(9.8,0.),vec2(-2.2,float(i)*1.3),.82));
      return 1.-smoothstep(-.05,.08,d);}
    void main(){
      vec2 p=world.xy+vec2(183.,0.);
      vec3 ray=normalize(world-cameraPosition);
      float t=clock*.53;
      vec2 q=p+ray.xy*7.;
      float a=q.x+.37*q.y+.64*sin(.47*q.x+t);
      float shaft=pow(.5+.5*sin(a*.86+sin(a*.74+t)),3.)+.35*pow(.5+.5*cos(a*3.-t),3.);
      float light=smoothstep(-7.,37.,q.y);
      vec3 c=mix(vec3(.002,.016,.06),vec3(.02,.66,.69),light*light);
      c+=vec3(.09,.39,.33)*shaft*light;
      float school=0.;
      for(int i=0;i<3;i++){
        float f=float(i);
        vec2 s=q+ray.xy*4.-vec2(t*(1.9+f*.23),10.+f*6.4);
        s.y+=1.46*sin(.27*s.x+f+t);
        float r=hash(vec2(f,floor(s.x/2.5)));
        s.x=mod(s.x,2.5)-1.25;s.y+=4.*(r-.5);
        school+=whale(s/(.04+.04*r),t*4.+r*5.);
      }
      c*=1.-.52*min(1.,school);
      vec2 w=(q-vec2(17.*sin(clock*.108),16.+1.3*cos(t)))/1.94;
      w.x*=sign(cos(clock*.108));
      float body=whale(w,t);
      float u=clamp(-w.x*.1,0.,1.);
      float y=w.y+u*u*sin(t+u*3.)*1.68;
      float d=length(vec2(max(0.,abs(w.x+.75)-2.5),y));
      float glint=smoothstep(.1,2.1,d)*smoothstep(-.15,1.42,y);
      float groove=sin(y*22.+w.x*.7+2.6*sin(.7*w.x));
      vec3 skin=vec3(.005,.054,.107)+vec3(.032,.19,.17)*glint*(.42+shaft);
      skin+=vec3(.017,.068,.071)*(.76+.26*groove)*smoothstep(.76,1.86,-y);
      skin+=vec3(.068,.32,.27)*pow(.5+.5*cos(w.x*5.),9.)*(1.-smoothstep(.05,.13,abs(y-.3*sin(w.x*.52))));
      skin+=vec3(1.,.51,.19)*exp(-17.*length(w-vec2(2.42,-.14)));
      c=mix(c,skin,body*smoothstep(.04,.44,abs(cos(clock*.108))));
      c+=vec3(.004,.061,.084)*pow(1.-light,3.);
      vec2 dust=p*2.7-vec2(.13*t,.87*t);
      float spark=hash(floor(dust));
      c+=vec3(.21,.56,.52)*step(.94,spark)*(1.-smoothstep(.01,.115,length(fract(dust)-.5)));
      c*=.85+.15*sin(p.x*.5235988-1.57);
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  )
  pane.position.set(-183, 18, -404.96)
  group.add(pane)
  moving.push((time, g) => {
    clock.value = time
    pane.visible = g.p.z < -264 && g.p.x < -30
  })
}

export function soundHall(group, batch, moving) {
  deepWindow(group, moving)
  clockwork(group, moving)
  const brass = 0xb57036,
    gold = 0xffbc63,
    verdigris = 0x25626a,
    bone = 0xd6ac7d,
    ink = 0x11233b,
    blue = '#26ffed'
  const f = batch(-183, -394)
  // A tide clock above the eastern landing, aligned with the ramp.
  const dial = (u, v, x = 0) => [-153.2 - x, 18 + v, -393 + u]
  f.rod(ink, dial(0, 0, -0.3), dial(0, 0, 0.1), 7.2, 7.2, 48)
  for (const [r, w, c] of [
    [7.2, 0.35, brass],
    [6.68, 0.085, gold],
    [5.3, 0.16, verdigris],
    [5, 0.072, blue],
    [2.5, 0.28, brass],
    [1.56, 0.105, gold],
  ])
    f.hoop(c, dial(0, 0, 0.24), r, w, 0, PI / 2)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    const radial = (r, h) => dial(r * sin(a), r * cos(a), h)
    f.rod(i % 4 ? brass : gold, radial(6.34, 0.3), radial(i % 4 ? 5.8 : 5.48, 0.3), 0.14, 0.043)
    if (!(i % 2))
      f.rod(i % 4 ? verdigris : brass, radial(2, 0.36), radial(i % 4 ? 3.6 : 4.85, 0.36), 0.42, 0.02, 6)
  }
  f.box(ink, [-183, 17, -408.1], 72, 38, 6)
  for (let i = 0; i <= 5; i++) {
    const x = -213 + i * 12
    f.rod(verdigris, [x, -1, -405], [x, 36, -405], 1.27, 0.64, 10)
    for (const y of [1, 9, 12, 22, 32]) f.rod(brass, [x, y, -405], [x, y + 0.44, -405], 1.43, 1.18, 10)
    for (const dx of [-0.78, 0.78]) f.rod(gold, [x + dx, 0, -404.36], [x + dx, 33, -404.36], 0.105, 0.12)
    if (i === 5) continue
    for (const s of [-1, 1]) {
      for (const h of [0, 1.34])
        f.arc(
          h ? brass : bone,
          [
            [x + 6 + s * 5.6, 19 + h, -404.3],
            [x + 6 + s * 4.32, 25 + h, -404.3],
            [x + 6, 30 + h, -404.3],
          ],
          [0.44, 0.32, 0.13],
        )
    }
    for (const [r, w, c] of [
      [2.28, 0.27, brass],
      [1.87, 0.055, blue],
      [1.62, 0.08, gold],
    ])
      f.hoop(c, [x + 6, 25, -404.1], r, w)
    for (let n = 0; n < 6; n++) {
      const a = (n * PI) / 3
      f.hoop(gold, [x + 6 + 0.99 * sin(a), 25 + 0.99 * cos(a), -404.1], 0.57, 0.07, 0, 0, 0, 16)
    }
    f.rod(brass, [x + 6, 23, -404.2], [x + 6, 10, -404.2], 0.145, 0.052)
    f.oval(blue, [x + 6, 10, -404.2], 0.21, 0.61, 0.21)
  }
  for (const x of [-213, -195, -171, -153]) {
    const dir = x < -183 ? 1 : -1
    for (const z of [-381, -375]) {
      const side = x === -213 || x === -171 ? 1 : -1
      for (let j = 0; j < 3; j++) {
        const p = (u, y) => [x + side * u, y, z + (z === -381 ? -1 : 1) * j * 0.46]
        f.arc(
          j === 1 ? verdigris : bone,
          [
            [x - side * 0.48, 3 + j, z + (z === -381 ? 1 : -1) * 0.52],
            p(0.21, 12 + j),
            p(2.4, 17 + j),
            p(9, 22 + j),
          ],
          [0.4, 0.74, 0.52, 0.11],
          18,
          8,
          0.055,
        )
      }
      f.rod(brass, [x, 11, z], [x, 24, z], 0.82, 0.07)
      f.oval(blue, [x, 12, z], 0.58, 1.4, 0.58)
      f.hoop(gold, [x, 12, z], 1.64, 0.13)
    }
    for (let j = 0; j < 6; j++) {
      const u = x + dir * j * 0.23,
        anchor = x === -195 ? -201 : x === -171 ? -165 : x
      f.arc(
        j === 0 ? gold : brass,
        [
          [anchor, 15, -405],
          [anchor, 23, -403.9],
          [u, 28, -400],
          [u, 29, -391],
          [u, 20, -378],
        ],
        [0.2, 0.65, 0.38, 0.26, 0.61],
        22,
      )
    }
  }
}
