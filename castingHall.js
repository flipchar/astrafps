import * as T from 'three'
const { PI, sin, cos } = Math

const iron = 0x211c28,
  copper = 0xac5831,
  brass = 0xedab58,
  oxide = 0x21535a,
  hot = '#ff942b'
const sides = [-1, 1]
const recess = 0.95
// Recess only the visible side of the solid masonry. The actual collision
// plane remains at the outer lip of each trough, including on the corners.
export function furnaceWall(x, z, w, d) {
  if (
    ((x === 252 || x === 288) && (z === 30 || z === 36)) ||
    (x === 246 && z === 42) ||
    (x === 288 && z === 45)
  ) {
    const front = z >= 42 ? recess : 0
    return [x + (Math.sign(x - 270) * recess) / 2, z - front / 2, 2 * w - recess, 2 * d - front]
  }
}
// Furnace mouths face into the portal and out towards the rail bend.
// Each panel uses a separate seed but shares one material and draw.
const mouths = [
  [246, 45 - recess, 0],
  [288, 51 - recess, 0],
  ...sides.flatMap((s) => [30, 39].map((z) => [270 + s * (15 + recess), z, (-s * PI) / 2])),
]
function molten(group, moving) {
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `varying vec2 p; varying float phase; varying float range;
   uniform float clock;
   void main(){
    p=uv*2.-1.;
    phase=float(gl_InstanceID)*37.2;
    vec3 surface=position;
    float drop=max(0.,-.12-p.y);
    float outward=(.12+.32*sqrt(drop)+.034*sin(p.x*42.+drop*6.-clock*4.));
    surface.z+=outward*smoothstep(-.05,.08,drop)*(1.-smoothstep(.24,.62,abs(p.x)))*step(.001,drop);
    vec4 pos=modelMatrix*instanceMatrix*vec4(surface,1.);
    range=length(cameraPosition-pos.xyz);
    gl_Position=projectionMatrix*viewMatrix*pos;
   }`,
    fragmentShader: `varying vec2 p;varying float phase,range;uniform float clock;
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    float x=abs(p.x),y=p.y;
    float rim=min(1.-x,1.-y-.18*x-.39*x*x);
    if(rim<0.)discard;
    float t=clock+phase;
    vec2 q=vec2(p.x*3.+phase,y*3.-t*.62);
    float eddy=noise(q+noise(q*1.7));
    float bed=noise(q*3.1+eddy*2.);
    float grit=noise(q*9.+bed*3.);
    float fire=smoothstep(.03,1.,eddy*.73+bed*.45+grit*.28+.19-.46*y)*smoothstep(0.,.24,rim);
    vec3 c=mix(vec3(.048,.011,.014),vec3(.8,.052,.004),fire*fire);
    c+=vec3(.81,.37,.025)*pow(fire,6.);
    // The bright stream spills over a dark pierced weir.
    float fall=step(y,-.12);
    float u=p.x+.019*sin(y*7.+t*2.);
    vec2 flow=vec2(12.*u+phase,3.*y+t*4.7);
    float strip=noise(flow);
    float crust=noise(flow*vec2(2.4,1.3)+strip*1.6);
    float foam=noise(flow*vec2(5.,3.)+2.*crust);
    float edge=abs(u)-.28-.18*crust+.13*(-y)-.18*smoothstep(.75,1.,-y);
    float stream=1.-smoothstep(-.035,.04,edge);
    c=mix(c,vec3(.064,.021,.015)+vec3(.54,.092,.008)*(exp(-abs(y+.12)*15.)+exp(-abs(edge)*7.)*.4),fall);
    float heat=smoothstep(.15,.83,strip*.31+crust*.59+foam*.32-edge*.29);
    vec3 lava=mix(vec3(.26,.021,.011),vec3(1.7,.27,.005),heat);
    lava+=vec3(.51,.81,.26)*pow(heat,4.);
    lava+=vec3(.91,.34,.08)*smoothstep(.88,.97,-y)*grit;
    c+=lava*stream*fall;
    c+=vec3(.99,.31,.043)*exp(-18.*abs(y+.12))*(.5+bed);
    c+=vec3(.53,.084,.013)*exp(-15.*rim);
    c=mix(c,vec3(.38,.057,.032),smoothstep(34.,138.,range));
    gl_FragColor=vec4(c,1.);
  }`,
  })
  const windows = new T.InstancedMesh(new T.PlaneGeometry(6.6, 11.8, 14, 16), mat, mouths.length)
  const tmp = new T.Object3D()
  mouths.forEach(([x, z, a], i) => {
    tmp.rotation.y = a
    tmp.position.set(x + 0.19 * sin(a), 7.2, z + 0.19 * cos(a))
    tmp.updateMatrix()
    windows.setMatrixAt(i, tmp.matrix)
  })
  group.add(windows)
  const sparks = []
  for (const [x, z, a] of mouths)
    for (let i = 0; i < 42; i++) {
      const u = 1.36 * Math.sin(i * 17.24)
      sparks.push(x + cos(a) * u + sin(a) * 0.67, 1.51, z - sin(a) * u + cos(a) * 0.67)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(sparks, 3))
  const embers = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: mat.uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float clock; varying float heat;
   void main(){
    float n=float(gl_VertexID);
    float u=fract(n*.618+clock*(.93+.49*cos(n)));
    vec3 p=position+vec3(sin(n),0.,cos(n))*.64*u;
    p.y+=u*(1.-u)*(3.+2.77*sin(n*34.));
    heat=1.-u;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(54./max(1.,-eye.z),1.,7.);
   }`,
      fragmentShader: `varying float heat;
    void main(){gl_FragColor=vec4(1.,.51,.12,heat*(1.-smoothstep(.11,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  group.add(embers)
  windows.userData.release = () => {
    windows.dispose()
    windows.geometry.dispose()
    mat.dispose()
    geo.dispose()
    embers.material.dispose()
  }
  moving.push((time, g) => {
    windows.visible = Math.hypot(g.p.x - 270, g.p.z - 36) < 141
    embers.visible = Math.hypot(g.p.x - 270, g.p.z - 36) < 72
    mat.uniforms.clock.value = time
  })
}
// Cast bronze mantles crown the two outward-facing furnaces.
function mantle(f, x, z) {
  const pt = (a, r, y) => [x + r * sin(a), y, z - 2.7 + r * cos(a)]
  const center = (y) => pt(0, 0, y)
  const band = (y, r, c, t) => f.hoop(c, center(y), r, t, PI / 2, 0, 0, r > 2 ? 24 : 12)
  const outline = [
    [16.65, 5.3],
    [17.22, 5.17],
    [18.06, 4.4],
    [19.9, 3.98],
    [25, 3.72],
    [26.5, 3.03],
    [27.2, 2.1],
    [27.8, 1.3],
  ]
  for (let i = 1; i < outline.length; i++) {
    const [a, r] = outline[i - 1],
      [b, q] = outline[i]
    f.rod(i === 4 ? oxide : copper, center(a), center(b), r, q, 28)
  }
  for (const [y, r] of outline) band(y, r, brass, 0.112)
  band(16.59, 5.16, hot, 0.096)
  band(23.4, 3.84, iron, 0.21)
  f.rod(iron, center(27), center(36), 1.31, 1.13, 12)
  for (const y of [28, 33, 36]) band(y, 1.39, copper, 0.21)
  for (let j = -4; j <= 4; j++) {
    const a = (j * PI) / 12
    f.arc(
      brass,
      outline.slice(1, 6).map(([y, r]) => pt(a, r, y)),
      [0.14, 0.078, 0.115, 0.084, 0.056],
      11,
      5,
    )
    if (Math.abs(j) < 3) {
      f.rod(hot, pt(a + 0.13, 4, 20), pt(a + 0.13, 3.9, 22.94), 0.107, 0.046, 6)
    }
  }
  for (const s of sides) {
    const side = (u, h) => [x + s * u, h, z + 0.17]
    f.rod(iron, side(5.3, 0), side(5.3, 19.5), 0.44, 0.37, 9)
    f.arc(
      oxide,
      [side(5.3, 19.4), side(5.27, 21), side(4.5, 21.6), [x + s * 3, 21.6, z - 1]],
      [0.4, 0.4, 0.4, 0.4],
      12,
      8,
    )
    for (const y of [1, 4, 9, 13, 16.75, 19.55])
      f.rod(copper, side(5.3, y - 0.13), side(5.3, y + 0.13), 0.54, 0.54, 9)
  }
}
export function castingHall(group, batch, moving) {
  molten(group, moving)
  for (const [x, z, a] of mouths) {
    const f = batch(x, z)
    const pt = (u, y, v = 0.3) => [x + cos(a) * u + sin(a) * v, y, z - sin(a) * u + cos(a) * v]
    f.finish(0.72)
    if (a === 0) mantle(f, x, z)
    const bar = (c, y, r, w = 3.9, v = 0.3) => f.rod(c, pt(-w, y, v), pt(w, y, v), r, r, 10)
    bar(iron, 1.08, 0.44, 3.8, 0.51)
    bar(brass, 1.4, 0.11, 3.8, 0.81)
    bar(hot, 1.46, 0.06, 3.18, 0.69)
    bar(iron, 6.42, 0.29)
    bar(hot, 6.68, 0.068)
    for (let i = -4; i <= 4; i++) {
      const u = i * 0.68,
        top = 13.08 - 0.36 * Math.abs(u) - 0.23 * u * u
      f.rod(iron, pt(u, 6.62, 0.36), pt(u, top, 0.36), 0.102, 0.14, 7)
      f.rod(copper, pt(u, 6.62, 0.36), pt(u, 7.19, 0.36), 0.19, 0.122, 7)
      f.rod(brass, pt(u, 7.01, 0.36), pt(u, 7.1, 0.36), 0.163, 0.165, 7)
    }
    for (const s of sides) {
      const p = (u, y, v) => pt(s * u, y, v)
      for (const [c, delta, r, v] of [
        [iron, 0.27, 0.39, 0.2],
        [copper, 0.14, 0.12, 0.58],
        [brass, -0.1, 0.062, 0.5],
      ]) {
        const arch = [
          p(3.35 + delta, 1, v),
          p(3.35 + delta, 9.28, v),
          p(2.84 + delta, 10.96, v),
          p(1.6 + delta, 12.25, v),
          p(0, 13.21 + delta, v),
        ]
        f.arc(c, arch, [r, r, r, 0.93 * r, 0.61 * r], 14, 6)
      }
      const pipe = (y, v = 0.23) => p(4.12, y, v)
      f.rod(oxide, pipe(0), pipe(14.5), 0.44, 0.44, 12)
      for (const y of [0.5, 2.1, 5.86, 6.64, 9.3, 12.75, 14.4]) {
        f.rod(copper, pipe(y - 0.18), pipe(y + 0.18), 0.54, 0.54, 10)
        f.closeup(() => f.rod(brass, pipe(y + 0.09), pipe(y + 0.14), 0.555, 0.555, 8))
      }
      f.closeup(() => {
        for (let i = 0; i < 6; i++) {
          const angle = (i * PI) / 12
          const u = 3.44 * cos(angle),
            y = 9.31 + 3.68 * sin(angle)
          f.rod(copper, p(u, y, 0.44), p(u * 1.12, y + 0.29, 0.48), 0.116, 0.046, 6)
        }
      })
      f.arc(
        oxide,
        [pipe(14.42), p(4.02, 15.46), p(3.18, 16.01), p(0.03, 16.04)],
        [0.44, 0.44, 0.44, 0.44],
        10,
        10,
      )
      for (let i = 0; i < 4; i++) {
        const u = 1.44 + i * 0.46
        f.rod(iron, p(u, 1.25, 0.44), p(u, 6.41, 0.44), 0.125, 0.135, 6)
      }
    }
    for (const r of [0.69, 0.94, 1.12])
      f.hoop(r === 0.69 ? hot : brass, pt(0, 14.62, 0.55), r, 0.083, 0, a, 0, 24)
    for (let i = 0; i < 8; i++) {
      const b = (i * PI) / 4
      f.rod(
        copper,
        pt(0.24 * cos(b), 14.62 + 0.24 * sin(b), 0.58),
        pt(1.22 * cos(b), 14.62 + 1.22 * sin(b), 0.58),
        0.102,
        0.045,
        5,
      )
    }
    f.finish(0)
  }
  const f = batch(270, 36)
  f.finish(0.74)
  for (const z of [25.5, 43.5]) {
    for (const s of sides) {
      const p = (x, y, d = 0) => [270 + s * x, y, z + d]
      for (const [c, d, r] of [
        [iron, 0, 0.81],
        [brass, 0.68, 0.14],
        [copper, -0.68, 0.21],
      ]) {
        f.arc(
          c,
          [p(15.82, 12, d), p(14.6, 17, d), p(12, 21.5, d), p(6.5, 25.8, d), p(0, 28.5, d)],
          [r, r, r, 0.8 * r, 0.53 * r],
          22,
          8,
        )
      }
      f.arc(oxide, [p(14.9, 17), p(12, 24), p(7, 28), p(0, 30)], [0.38, 0.54, 0.42, 0.29], 19, 8)
      for (let i = 0; i < 6; i++) {
        const u = i * 2
        f.rod(copper, p(u, 28.5 - u * 0.46), p(u, 30 - u * 0.44), 0.13)
      }
    }
  }
  f.finish(0)
}
