import * as T from 'three'
import { wake, fossilEye, crestX, wakeFloor } from './boneWake.js'
import { elevation } from './layouts.js'

export function wakeArt(group, moving, map, aura, center) {
  const age = { value: 100 },
    front = { value: -300 }
  const eye = new T.Mesh(
    new T.PlaneGeometry(1.72, 1.72),
    new T.ShaderMaterial({
      uniforms: { age },
      vertexShader: `varying vec2 tile;void main(){tile=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
   uniform float age;varying vec2 tile;
   void main(){
     float r=length(tile);if(r>1.) discard;
     float a=atan(tile.x,tile.y+.00001);
     float tick=fract(1.+a*.15915494);
     float q=min(1.,age/${wake.cooldown.toFixed(1)});
     float flash=exp(-age*8.);
     float opened=smoothstep(.95,1.,q)+flash;
     float slit=length(tile*vec2(4.,1.24));
     float aa=clamp(fwidth(r),.014,.1);
     float crosshair=1.-smoothstep(.028,.028+aa,min(abs(tile.x),abs(tile.y)));
     float rim=1.-smoothstep(.045,.045+aa,abs(r-.84));
     vec3 cold=vec3(.11,1.1,1.25),warm=vec3(1.,.51,.1);
     vec3 c=vec3(.028,.019,.016);
     c+=mix(warm,cold,opened)*rim*smoothstep(.026,.086,abs(fract(12.*tick+.5)-.5))*(.2+.8*step(tick,q));
     float iris=1.-smoothstep(.49,.54,r);
     c+=cold*(.31+.15*sin(a*37.+sin(13.*r))+.14*cos(a*13.-r*17.))*iris*opened;
     c+=cold*opened*max(crosshair*smoothstep(.27,.39,r)*(1.-smoothstep(.65,.73,r)),1.-smoothstep(.032,.032+aa,abs(r-.52)));
     c+=vec3(1.,1.,.84)*(1.-smoothstep(.41,.5,slit))*opened;
     gl_FragColor=vec4(c+flash*vec3(1.,.78,.42),1.);
   }`,
    }),
  )
  eye.position.copy(fossilEye)
  eye.rotation.y = Math.PI
  group.add(eye)
  // One instanced draw for the paired spectral ribs. Both tips travel
  // toward the centre as they rise, leaving the firing lane open.
  const count = 1 + Math.round((wake.start - wake.end) / wake.spacing)
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 1, 1, 24))
  const roots = new T.InstancedBufferAttribute(new Float32Array(count * 2 * 4), 4)
  geo.setAttribute('anchor', roots)
  const terrain = (x, z) => elevation(map.terrain, x, z)
  const bridge = map.spans.find((b) => b.marrow)
  // Sweep from the first eligible dash position to the takeoff lip.
  const lip = bridge.x - bridge.w
  const length = wake.start + 4 - lip
  const trail = new T.Mesh(
    new T.PlaneGeometry(length, 4.4),
    new T.ShaderMaterial({
      uniforms: { age, clock: { value: 0 } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      varying vec2 tile;
      void main(){
        tile=vec2(uv.x*${length.toFixed(2)},position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 tile;uniform float clock,age;
      void main(){
        float y=abs(tile.y);
        float u=tile.x-.47*y-.21*y*y;
        float t=mod(u+1.,2.)-1.;
        float edge=max(.015,fwidth(t)*.5);
        float barb=1.-smoothstep(.15,.15+edge,abs(t));
        float trim=1.-smoothstep(.015,.015+edge,abs(abs(t)-.24));
        float feather=barb+.57*trim;
        float band=smoothstep(.39,.54,y)*(1.-smoothstep(1.72,2.,y));
        float shine=pow(.5+.5*cos(.785398*u+clock*7.),4.);
        float ready=smoothstep(11.6,12.,age);
        float activeDash=1.-smoothstep(${(wake.launchWindow - 0.09).toFixed(2)},${wake.launchWindow},age);
        vec3 c=mix(vec3(.015,.79,1.),vec3(1.,.51,.06),activeDash);
        float light=ready*(.09+.47*shine)+activeDash*(.49+.87*shine);
        gl_FragColor=vec4(c,band*light*(feather+.2*exp(-6.*abs(t))));
      }`,
    }),
  )
  trail.position.set(lip + length / 2, bridge.h + 0.14, wake.z)
  trail.rotation.x = -Math.PI / 2
  group.add(trail)
  const seal = new T.Mesh(
    new T.PlaneGeometry(31, 6.6),
    new T.ShaderMaterial({
      uniforms: { front, age },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec2 floorPos;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        floorPos=w.xz;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `
      varying vec2 floorPos;uniform float front,age;
      void main(){
        vec2 p=floorPos-vec2(${wake.landing.x.toFixed(1)},${wake.z.toFixed(1)});
        float lag=floorPos.x-front;
        float wave=exp(-abs(lag)*.26);
        float r=length(p);
        float v=abs(p.y);
        float edge=exp(-14.*abs(v-3.04));
        float streak=exp(-abs(lag+.58*v*v)*2.)*smoothstep(.85,1.96,v);
        float pulse=smoothstep(-7.,0.,lag)*(1.-smoothstep(1.98,2.6,age));
        float ring=exp(-13.*abs(r-1.6))+exp(-21.*abs(r-2.95));
        float iris=exp(-1.7*length(p*vec2(2.,1.)));
        gl_FragColor=vec4(vec3(.12,.94,1.)*(wave*(edge+.12)+streak+iris*pulse)+vec3(1.,.51,.06)*ring*pulse,1.);
      }`,
    }),
  )
  seal.rotation.x = -Math.PI / 2
  seal.position.set(-212.5, wake.landing.y + 0.11, wake.z)
  group.add(seal)
  for (let i = 0; i < count; i++) {
    const x = wake.start - i * wake.spacing
    for (let j = 0; j < 2; j++)
      roots.setXYZW(2 * i + j, x, wakeFloor(terrain, bridge, x, wake.z), j ? 1 : -1, wake.z)
  }
  geo.instanceCount = count * 2
  const ribs = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { front },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   uniform float front;attribute vec4 anchor;
   varying vec2 tile;varying float strength;
   void main(){
     float lag=(anchor.x-front)/${wake.speed.toFixed(1)};
     float grow=smoothstep(-.19,.04,lag);
     strength=grow*(1.-smoothstep(.08,.47,lag));
     float u=uv.y,s=anchor.z;
     float a=u*1.76;
     vec3 p=vec3(anchor.x+1.53*u*u,anchor.y+5.73*sin(a)*grow-.37,anchor.w+s*(5.17-3.54*(1.-cos(a))));
     float width=.74*(1.-u*u)+.045;
     vec3 normal=vec3(0.,sin(a),s*cos(a));
     p+=normal*position.x*width;
     tile=vec2(position.x,u);
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
      fragmentShader: `
   varying vec2 tile;varying float strength;
   void main(){
     float d=abs(tile.x);
     float ring=1.-smoothstep(.18,.26,d);
     float band=1.-smoothstep(.025,.083,abs(d-.54));
     float teeth=pow(max(0.,cos(tile.y*69.)),8.);
     vec3 c=vec3(.04,.66,.85)*(.27+band*.69)+vec3(.16,.71,.64)*ring+vec3(1.,.65,.17)*teeth*band;
     float smoke=smoothstep(.0,.13,tile.y)*(1.-smoothstep(.96,1.,tile.y));
     gl_FragColor=vec4(c,.71*strength*(1.-smoothstep(.6,1.,d))*smoke);
   }`,
    }),
  )
  ribs.frustumCulled = false
  group.add(ribs)
  // Flash the rivets in sequence from jaw to tail.
  const chain = new T.BufferGeometry(),
    pts = []
  for (let i = 0; i < 42; i++) {
    const [x, y, z] = center(-187.5 - i * 1.57, 1.53 - i * 0.021)
    pts.push(x, y, z)
  }
  chain.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const lamps = new T.Points(
    chain,
    new T.ShaderMaterial({
      uniforms: { front },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
   uniform float front;varying float hot;
   void main(){
     hot=exp(-.24*abs(front-position.x));
     vec4 mv=modelViewMatrix*vec4(position,1.);
     gl_PointSize=clamp(1970./-mv.z,1.,170.);
     gl_Position=projectionMatrix*mv;
   }`,
      fragmentShader: `
   varying float hot;
   void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.27,1.,1.,hot*exp(-19.*r*r));}`,
    }),
  )
  group.add(lamps)
  moving.push((t, g) => {
    age.value = g.time - g.fossil.last
    front.value = crestX(age.value)
    aura.visible = age.value >= wake.cooldown || age.value < 0.17
    eye.visible = g.p.distanceToSquared(g.fossil.center) < 170 ** 2
    trail.visible = eye.visible && (age.value < wake.launchWindow || age.value > wake.cooldown - 0.4)
    trail.material.uniforms.clock.value = t
    ribs.visible = lamps.visible = eye.visible && age.value < 3.12
    seal.visible = ribs.visible
  })
  eye.userData.release = () => {
    for (const mesh of [eye, ribs, lamps, trail, seal]) {
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
  }
}
