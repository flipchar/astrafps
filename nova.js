import * as T from 'three'

// Start outside the reticle and spread away from the flight axis. Use
// the normal particle pool for gravity, bounce and near-camera fading.
export function starFragments(pool, center, shot, eye, random) {
  const dir = shot.dir.clone().normalize()
  const u = new T.Vector3(0, 1, 0)
  if (Math.abs(dir.y) > 0.96) u.set(1, 0, 0)
  u.cross(dir).normalize()
  const v = dir.clone().cross(u)
  const remote = shot.caught != null
  const near = T.MathUtils.smoothstep(center.distanceTo(eye), 1, 12)
  const tint = shot.caught ? 0x63ffe4 : remote ? 0xdd65ff : 0xff8539
  for (let i = 0; i < 36; i++) {
    const a = 2.399963 * i + random() * 0.14
    const radial = u.clone().multiplyScalar(Math.sin(a)).addScaledVector(v, Math.cos(a))
    const speed = 6 + random() * 11
    const launch = remote ? random() * 9 - 4.5 : -random() * 9 - 2
    pool.push({
      p: center
        .clone()
        .addScaledVector(radial, 0.32 + random() * 0.46)
        .addScaledVector(dir, remote ? 0 : -0.12),
      v: radial.multiplyScalar(speed).addScaledVector(dir, launch),
      c: i % 4 ? tint : 0xfff0cc,
      size: (0.007 + 0.017 * random()) * (0.44 + 0.56 * near),
      life: 0.14 + random() * 0.34,
    })
  }
}

// One strip per fin, followed by five narrower strips of ejected material.
// The launch basis is the missile's final velocity, independent of the eye.
export function novaStrips() {
  const positions = [],
    indices = []
  for (let i = 0; i < 30; i++) {
    const segments = i < 5 ? 22 : 8
    for (let j = 0; j <= segments; j++) {
      const a = positions.length / 3
      positions.push(j / segments, -1, i, j / segments, 1, i)
      if (j < segments) indices.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.6)
  return geometry
}

export function nova(geometry, uniforms) {
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
    vertexShader: `
      uniform float age,remote;
      varying vec4 ribbon;
      varying float nearFade;
      void main(){
        float u=position.x, s=position.y, i=position.z;
        float fin=1.-step(4.5,i);
        float seed=fract(i*.618034+.22);
        float spread=fract(i*.41421+.61);
        float tail=mix(.22+.22*seed,.68,fin);
        float k=max(.001,1.-tail*(1.-u));
        float speed=mix(.65+.44*spread,.98,fin);
        float r=k*speed*mix(.83,1.,remote);
        float a=mod(i,5.)*1.256637+.26;
        a+=(seed-.5)*(1.-fin)*1.14;
        a+=remote*(k*1.15+age*1.61)+(1.-remote)*.18*k;
        vec2 axis=vec2(cos(a),sin(a));
        float width=mix(.012+.016*spread,.116,fin)*sin(u*3.14159)*(.45+.85*u);
        float z=mix(-k*(.26+.54*seed),(.5-seed)*.78*k,remote);
        z+=fin*.19*sin(4.7*k);
        vec3 p=vec3(axis*r+vec2(-axis.y,axis.x)*s*width,z);
        vec4 w=modelMatrix*vec4(p,1.);
        w.y-=age*age*(.18+spread*.65);
        gl_Position=projectionMatrix*viewMatrix*w;
        nearFade=smoothstep(.6,3.,length(cameraPosition-w.xyz))*
          mix(.25,1.,smoothstep(2.,9.,length(cameraPosition-modelMatrix[3].xyz)));
        ribbon=vec4(u,s,fin,seed);
      }`,
    fragmentShader: `
      uniform float age,remote,intercept;
      varying vec4 ribbon;
      varying float nearFade;
      void main(){
        float u=ribbon.x,s=abs(ribbon.y),fin=ribbon.z;
        float hot=1.-smoothstep(.0,.48,s);
        float ridge=1.-smoothstep(.03,.13,abs(s-.76));
        float light=mix(1.13,.25+.85*hot+.55*ridge,fin);
        vec3 plasma=mix(vec3(1.,.28,.042),vec3(.69,.06,1.),remote);
        plasma=mix(plasma,vec3(.035,.95,.79),intercept);
        vec3 c=mix(plasma,vec3(1.,.89,.63),hot*(.42+.32*u));
        float life=1.-smoothstep(.16,.76+.24*ribbon.w,age);
        gl_FragColor=vec4(c,nearFade*life*light*smoothstep(0.,.61,u)*(1.-.49*s));
      }`,
  })
  return new T.Mesh(geometry, mat)
}
