import { poolSize } from './spray.js'
import { swipeRig } from './swipeRig.js'
import { basinShader } from './landing.js'
import { nozzle } from './venom.js'
import { lightSelection } from './ordnance.js'
const projectLights = lightSelection()
import * as T from 'three'
// Tileable octave fields. Red is broad cloud structure, green is a fine mineral
// grain, blue is high frequency grit. The same fields feed all material scales.
function fields() {
  const n = 512,
    data = new Uint8Array(n * n * 4)
  let key = 8973
  const rand = () => (key = (Math.imul(key, 1664525) + 1013904223) >>> 0) / 4294967296
  const levels = []
  for (let a = 4; a <= n; a *= 2) levels.push(Float32Array.from({ length: a * a }, rand))
  function sample(arr, x, y) {
    const m = Math.sqrt(arr.length)
    x *= m / n
    y *= m / n
    let i = Math.floor(x),
      j = Math.floor(y),
      r = (i + 1) % m,
      b = (j + 1) % m
    x -= i
    y -= j
    x *= x * (3 - 2 * x)
    y *= y * (3 - 2 * y)
    return (
      (arr[j * m + i] * (1 - x) + arr[j * m + r] * x) * (1 - y) +
      (arr[b * m + i] * (1 - x) + arr[b * m + r] * x) * y
    )
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let i = (x + n * y) * 4,
        h = 0,
        f = 0
      for (let l = 0; l < 8; l++) {
        let v = sample(levels[l], x, y) - 0.5
        h += v * 0.57 ** l
        if (l >= 3) f += v * 0.76 ** (l - 3)
      }
      data[i] = Math.max(0, Math.min(255, 128 + h * 190))
      data[i + 1] = Math.max(0, Math.min(255, 128 + f * 145))
      data[i + 2] = rand() * 255
      data[i + 3] = 255
    }
  // Transport a uniform sheet of light down the gradient of a smooth,
  // periodic height field. Folds concentrate rays along caustics. The
  // unused fourth channel shares the grain map's wrap and mip chain.
  const ripples = new Float32Array(n * n),
    flux = new Float32Array(n * n)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      ripples[x + n * y] =
        sample(levels[0], x, y) * 3100 + sample(levels[1], x, y) * 940 + sample(levels[2], x, y) * 165
    }
  const wrap = (x, y) => (x & (n - 1)) + n * (y & (n - 1))
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x + (ripples[wrap(x + 1, y)] - ripples[wrap(x - 1, y)]) * 0.5
      const v = y + (ripples[wrap(x, y + 1)] - ripples[wrap(x, y - 1)]) * 0.5
      const i = Math.floor(u),
        j = Math.floor(v),
        a = u - i,
        b = v - j
      flux[wrap(i, j)] += (1 - a) * (1 - b)
      flux[wrap(i + 1, j)] += a * (1 - b)
      flux[wrap(i, j + 1)] += (1 - a) * b
      flux[wrap(i + 1, j + 1)] += a * b
    }
  for (let i = 0; i < flux.length; i++) data[4 * i + 3] = Math.min(255, flux[i] * 44)
  const t = new T.DataTexture(data, n, n)
  t.generateMipmaps = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = T.LinearFilter
  t.minFilter = T.LinearMipmapLinearFilter
  t.needsUpdate = true
  return t
}
import { eyelidMotion, irisLight } from './iris.js'
const shared = {
  gaze: { value: new T.Vector4() },
  harpLight: { value: 1 },
  bath: { value: null },
  hasBath: { value: false },
  tracery: { value: null },
  chancel: { value: new T.Vector2(1,1) },
  grain: { value: fields() },
  region: { value: 0 },
  action: { value: new T.Vector4() },
  hookHeat: { value: 0 },
  swipe: { value: new T.Vector4() },
  manifest: { value: new T.Vector4(0, 0, 0, 1) },
  carapace: { value: 1 },
  bowMask: { value: 0 },
  sacMask: { value: new T.Vector2(-1, -1) },
  clock: { value: 0 },
  impacts: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) },
  impactTint: { value: Array.from({ length: 4 }, () => new T.Vector3(1, 0.423, 0.096)) },
  atmosphere: { value: new T.Vector3(1, 0.64, 0.41) },
  flare: { value: 0 },
  surge: { value: 0 },
  hero: { value: 0 },
}
export const common = `
uniform sampler2D grain;
uniform vec3 atmosphere;
uniform float region;
vec3 ambientHue(){
 if(region>=6.)return vec3(.34,.66,1.);
 if(region==1.)return vec3(.24,.75,1.);
 if(region==2.)return vec3(.814,.33,1.);
 if(region==3.)return vec3(.29,1.,.79);
 if(region>=4.)return vec3(1.,.21,.067);
 return vec3(1.,.51,.19);
}
uniform float clock;
uniform vec4 impacts[4];
uniform vec3 impactTint[4];
uniform sampler2D bath;
uniform bool hasBath;
uniform sampler2D tracery;
uniform vec2 chancel;
vec3 glassLight(vec3 c,vec3 p){
 float wing=smoothstep(21.,38.,abs(p.x));
 if(wing<=0.)return c;
 vec3 dye=p.x<0.?vec3(.16,.68,1.22):vec3(1.34,.49,.11);
 float l=dot(c,vec3(.29,.6,.11));
 c=mix(c,dye*l,.56*wing);
 vec2 q=vec2((abs(p.x)-43.-1.65*p.y)/34.,p.z/22.);
 if(dot(q,q)<.25){
   vec3 pane=texture2D(tracery,.5+q).rgb;
   float lit=p.x<0.?chancel.x:chancel.y;
   c+=dye*dot(pane,vec3(.15,.55,.3))*(.36+.44*l)*lit*wing;
 }
 return c;
}
float reefWeight(vec3 p){
 vec2 q=abs(p.xz+vec2(318.,156.));
 return 1.-smoothstep(.77,1.,max(q.x/53.,q.y/66.));
}
float caustics(vec2 uv){
 vec2 q=uv*.054;
 q+=.013*sin(q.yx*9.+clock*.82)+.009*cos(q*19.-clock*.74);
 vec2 t=clock*vec2(.008,-.012);
 float a=texture2D(grain,q+t).a,b=texture2D(grain,vec2(q.y,-q.x)*.78-t).a;
 return max(0.,max(a,b)*.77+1.36*a*b-.18);
}
vec3 pool(vec3 p){
 return texture2D(bath,p.xz/1024.+.5).rgb * (1.-smoothstep(3.,16.,p.y));
}
vec3 bounce(vec3 p,vec3 normal){
 vec3 light=vec3(0.);
 for(int i=0;i<4;i++){
 vec3 delta=p-impacts[i].xyz;
 float d2=dot(delta,delta);
 float energy=impacts[i].w/(.98+d2);
 #ifdef BEAST
 // A passing bolt should graze the lit side of a horn and leave
 // the opposite cheek in shadow, even at point blank range.
 energy*=.13+.87*max(0.,dot(-delta,normal)*inversesqrt(d2+.04));
 #endif
 light+=impactTint[i]*energy;
 }
 return light;
}
const vec3 sun=vec3(.537,.275,-.798);
const vec3 gold=vec3(1.,.51,.19);
// Regrade only architecture. Preserve attack, pickup and enemy colors.
vec3 district(vec3 c,vec3 p){
 float west=smoothstep(64.,132.,-p.x)*(1.-smoothstep(215.,276.,-p.x));
 float entry=smoothstep(76.,127.,p.z)*(1.-smoothstep(49.,88.,abs(p.x)));
 float l=dot(c,vec3(.27,.64,.09));
 vec3 cool=mix(vec3(.24,.57,1.14),vec3(.16,.97,1.04),west);
 float weight=max(west*.81,entry*.83);
 return mix(c,cool*l,weight);
}
vec3 mist(vec3 color,vec3 p){
 float d=distance(cameraPosition,p);
 float fog=1.-exp(-.007*max(d-6.,0.)-max(d-48.,0.)*.014);
 float fire=pow(max(0.,dot(normalize(p-cameraPosition),sun)),5.);
 vec3 haze=mix(vec3(.31,.28,.32),atmosphere,clamp(.57-p.y*.014+fire,0.,1.));
 if(hasBath){
   // Keep the high silhouette of the observatory against the sun, with
   // denser mist below the promenades.
   float high=smoothstep(7.,29.,p.y);
   fog*=1.-.29*high*(1.-smoothstep(102.,170.,d));
   haze=mix(haze,vec3(.31,.18,.18),.27*high);
   float reef=reefWeight(cameraPosition);
   haze=mix(haze,vec3(.051,.28,.326)+vec3(.034,.12,.112)*(1.-high),reef);
   fog=mix(fog,1.-exp(-.013*max(0.,d-7.)),reef);
 }
 if(region==2.)haze*=.48;
 if(region==3.){fog=min(1.,fog*1.25);haze=mix(vec3(.073,.112,.166),atmosphere*.72,clamp(.97-p.y*.035,0.,1.));}
 if(region==4.)haze=mix(vec3(.165,.084,.144),atmosphere,clamp(.92-p.y*.054,0.,1.));
 if(region>=6.){
 float low=1.-smoothstep(-6.,21.,p.y);
 haze=mix(vec3(.067,.12,.246),atmosphere,low);
 return mix(color,haze,min(1.,fog*(1.1+.61*low)));
 }
 return mix(color,haze,fog)+atmosphere*fire*.19*smoothstep(8.,65.,d);
}
`
export function sky() {
  let mat = new T.ShaderMaterial({
    uniforms: shared,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:
      common +
      `
 varying vec3 dir;
 void main(){
 vec3 d=normalize(dir);
 float a=length(d-sun),y=max(.01,d.y+.13);
 vec2 p=d.xz/y*.155+vec2(clock*.002,0.);
 vec3 g=texture2D(grain,p).rgb;
 float clouds=g.x*.68+g.y*.13+texture2D(grain,p*2.7+.1*g.x).r*.29;
 float v=smoothstep(.33,.64,clouds);
 vec3 c=mix(atmosphere*1.27,vec3(.13,.135,.21),smoothstep(.0,.84,y));
 c+=gold*.17/(a+.135);
 vec3 shadow=mix(vec3(.095,.094,.145),vec3(.57,.395,.353),clamp(.9-y+.25/(a+.4)-clouds*.65,0.,1.));
 shadow+=gold*.079/(a+.08)+atmosphere*(1.-v)*.46;
 c=mix(c,shadow,smoothstep(.32,.54,clouds));
 if(region==0.){
 c=mix(c,c*vec3(.84,.59,.65),.74*smoothstep(.22,.69,clouds));
 c+=vec3(.36,.069,.004)*exp(-a*3.1);
 if(hasBath){
   float detail=texture2D(grain,p*6.4+g.x*.37).r;
   float cloud=clouds+.15*(detail-.5);
   float rim=exp(-abs(cloud-.456)*42.);
   c=district(c,cameraPosition);
   c*=1.-smoothstep(.45,.62,cloud)*.36;
   c+=gold*rim*.22/(a+.38)*smoothstep(.12,.45,y);
   float orchard=1.-smoothstep(52.,106.,length(cameraPosition.xz-vec2(276.,-234.)));
   vec3 dusk=mix(vec3(.91,.33,.31),vec3(.225,.086,.36),smoothstep(.14,.55,y));
   c=mix(c,dusk*(.42+.86*v)+vec3(.5,.15,.22)*rim+gold*.09/(a+.12),orchard*.63);
 }
 }
 c+=gold*(1.-smoothstep(.047,.049,a))*(1.-smoothstep(.57,.71,clouds))*2.;
 c=mix(atmosphere*1.16,c,smoothstep(.0,.215,y));
 if(region>0.){
 vec3 tint=ambientHue();
 float disc=1.-smoothstep(.059,.061,a);
 vec3 nebula=tint*(.28+ .14/(.123+a))*(1.-smoothstep(.29,.69,clouds)*.92);
 nebula+=tint*.19*pow(max(0.,1.-y),2.);
 nebula+=vec3(.85,.89,1.)*disc*(1.-smoothstep(.49,.65,clouds));
 nebula+=.061*vec3(.45,.61,1.);
 c=mix(atmosphere*.95,nebula,smoothstep(.04,.31,y));
 if(region==3.)c*=.68;
 if(region>=4.)c=mix(c*.63,atmosphere*1.25,pow(1.-clamp(y,0.,1.),4.));
 }
 if(region>=6.){
 vec3 moon=normalize(vec3(-.164,.52,-1.));
 float m=length(d-moon);
 vec3 midnight=vec3(.025,.037,.106)+vec3(.074,.141,.233)/(.36+3.1*m);
 vec2 skyUV=d.xz/(abs(d.y)+.16);
 float stars=texture2D(grain,skyUV*.13).b;
 midnight+=smoothstep(.88,.996,stars);
 float u=d.x+d.z*.37;
 float fold=texture2D(grain,vec2(.26*u,clock*.007)).r;
 float hem=d.y-.22-.37*fold-.065*sin(9.*u+clock*.33);
 float ray=texture2D(grain,vec2(1.59*u+.27*fold,.17*d.y+.014*clock)).g;
 vec3 light=mix(vec3(.32,.08,.72),vec3(.046,.95,.81),smoothstep(.3,.72,fold));
 midnight+=light*(.28+ray)*smoothstep(-.037,.02,hem)*exp(-8.*max(hem,0.));
 midnight+=vec3(.245,.43,.75)*exp(-7.*m);
 vec2 uvMoon=(d.xy-moon.xy)*1.24;
 float lunar=texture2D(grain,uvMoon).r+.36*texture2D(grain,uvMoon*3.).g;
 midnight+=vec3(.69,.78,.96)*(1.-smoothstep(.094,.096,m))*(.21+lunar*.59);
 midnight=mix(midnight,vec3(.135,.225,.412)+.44*exp(-m*5.),smoothstep(.53,.81,clouds)*.81);
 c=mix(atmosphere,midnight,smoothstep(-.05,.29,d.y));
 }
 gl_FragColor=vec4(c,1.);
 }`,
  })
  let sky = new T.Mesh(new T.SphereGeometry(195, 40, 28), mat)
  sky.renderOrder = -10
  return sky
}
export function updateLight(t, k, flash, menu, cam, shots, flux, now) {
  const lights = shared.impacts.value
  lights[0].set(cam.x, cam.y + 0.18, cam.z, flash * 3)
  projectLights(shots, cam, lights, shared.impactTint.value)
  // Borrow the lowest-priority projectile slot during a discharge. A trap
  // beyond all three nearby shots shouldn't turn their lights off.
  if (flux && !menu) {
    const b = lights[3],
      m = flux.m
    const distance = m.distanceToSquared(cam)
    if (!b.w || distance < 4 * ((b.x - cam.x) ** 2 + (b.y - cam.y) ** 2 + (b.z - cam.z) ** 2)) {
      const final = flux.pulse === 5
      const pulse = Math.exp(-(now - flux.flash) * (final ? 10 : 17))
      b.set(m.x, m.y, m.z, final ? pulse * 6 : 0.6 + flux.charge * 0.17 + 2.7 * pulse)
      if (final) shared.impactTint.value[3].set(1, 0.34, 0.058)
      else shared.impactTint.value[3].set(0.036, 0.58, 1)
    }
  }

  shared.region.value = k
  shared.clock.value = t
  shared.hero.value = menu ? 1 : 0
  shared.flare.value = flash
  shared.atmosphere.value.fromArray(
    [
      [1, 0.635, 0.395],
      [0.39, 0.667, 0.954],
      [0.65, 0.298, 0.88],
      [0.187, 0.845, 0.701],
      [1, 0.319, 0.127],
      [1, 0.31, 0.168],
      [0.421, 0.645, 0.947],
      [0.514, 0.452, 0.811],
      [0.236, 0.713, 0.819],
    ][k],
  )
}
const vert = `
 #ifdef BEAST
 ${swipeRig}
 #endif
 attribute vec3 pigment;attribute float joint;attribute float finish;
 uniform float hookHeat;
 uniform vec4 swipe;
 uniform float bowMask;
 #ifdef CINDER
 uniform float suction;
 uniform vec4 breakup;
 uniform vec4 hinges;
 #endif
 uniform vec2 sacMask;
 #ifdef WARDEN
 uniform vec4 gaze;
 #endif
 uniform vec4 action;uniform float clock,hero;varying vec3 P,N,C,L;varying float M;
 void main(){
 vec3 p=position,n=normal;
 #ifdef BEAST
 float j=abs(joint),s=sign(joint);
 #ifdef WARDEN
 ${eyelidMotion}
 #endif
 float t=mix(action.x,clock*1.9,hero);
 float stride=mix(action.y,.11,hero);
 float strike=action.z*(1.-hero);
 if(j>0.&&j<3.){
 vec3 center=j==1.?vec3(.29*s,-.32,-.13):vec3(.64*s,.49,-.03);
 float a=s*sin(t)*stride*(j==1.?.59:-.51);
 if(j==2.)a-=max(0.,strike)*(s>0.?1.48:.76);

 mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
 p.yz=center.yz+rot*(p.yz-center.yz);n.yz=rot*n.yz;
 if(j==1.)p.y+=.21*max(0.,s*cos(t))*stride;
 }
 if(j==60.){
   float u=max(0.,abs(p.x)-.4);
   float a=s*(.15*sin(t*4.8-u*1.38+p.z*.32)+hookHeat*.36-.26*max(0.,strike));
   mat2 roll=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.4*s,.21);
   p.xy=pivot+roll*(p.xy-pivot);n.xy=roll*n.xy;
 }
 if(j==61.)p.x+=.39*sin(t*3.1+p.z*2.)*smoothstep(.75,3.,-p.z);
 if(j==62.)p.xy=vec2(0.,-.13)+(p.xy-vec2(0.,-.13))*(1.+.23*hookHeat);
 if(j>=51.&&j<=58.){
   // Each tendril bends in its own radial plane. Delay the tip relative
   // to the root, keeping the attachment still when the bell opens.
   float phase=(j-50.5)*.78539816;
   vec2 axis=vec2(sin(phase),cos(phase));
   vec2 side=vec2(axis.y,-axis.x);
   float d=max(0.,-p.y-.21);
   float a=.26+.21*sin(t*3.2+phase*2.-d*.83)+(.84-.29*max(0.,axis.y))*hookHeat;
   float tw=.24*sin(t*2.7+phase-d*.91);
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 bend=rot*vec2(dot(p.xz,axis)-.94,-d);
   vec2 norm=rot*vec2(dot(n.xz,axis),n.y);
   p.xz=axis*(.94+bend.x)+side*(dot(p.xz,side)+tw*d);
   p.y=bend.y-.21;
   n.xz=axis*norm.x+side*dot(n.xz,side);n.y=norm.y;
 }
 if(j==49.)p.xz*=1.+hookHeat*.59*smoothstep(.15,1.3,-p.y);
 if(j==50.){
   float a=s*(.87*hookHeat+.1*sin(t*3.2));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.81*s,-.08);
   p.xy=pivot+rot*(p.xy-pivot);n.xy=rot*n.xy;
 }
 if(j==48.){
   // Fold the pincers outboard about their sockets during a close pass.
   float a=-s*(hookHeat*1.39+.28*max(0.,-strike));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.73*s,.68);
   p.xz=pivot+rot*(p.xz-pivot);n.xz=rot*n.xz;
   #ifdef CINDER
   // The two pincers tear loose a few ticks apart, spin about their
   // knuckles and drop away. Portal collapses keep the whole rig intact.
   if(suction==0.){
     float dt=max(0.,breakup.a-.19-.04*s);
     float turn=s*dt*(3.25+.49*s);
     mat2 twist=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
     vec2 hub=vec2(s*1.35,-.19);
     p.xy=hub+twist*(p.xy-hub)+dt*vec2(s*1.76,.36-3.72*dt);
     n.xy=twist*n.xy;
   }
   #endif
 }
 if(j>=44.&&j<=47.){
   float brace=max(0.,-strike);
   float bend=smoothstep(-1.39,-.15,p.y)*smoothstep(.58,1.52,abs(p.x));
   p.x+=s*bend*(.22*brace-.18*max(0.,strike)+.048*sin(t+2.6*j));
   p.y+=bend*(.15*max(0.,strike)-.27*brace);
 }
 if(j==43.){
   float a=s*(.47*max(0.,-strike)-.27*max(0.,strike));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 anchor=vec2(.29*s,-.19);
   p.xy=anchor+rot*(p.xy-anchor);n.xy=rot*n.xy;
 }
 if(j==40.||j==41.){
   bendFangArm(p,n,s,swipe,t,stride,strike);
 }
 if(j==22.||j==23.){
   float pull=smoothstep(.04,.8,abs(hookHeat));
   float recoil=max(0.,strike);
   float a=s*(-1.08+1.16*pull+.73*recoil+.037*sin(t*2.));
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.24*s,0.);
   p.xy=pivot+rot*(p.xy-pivot);n.xy=rot*n.xy;
   p.z+=smoothstep(.24,2.2,abs(position.x))*(.21*pull-.52*recoil);
 }
 if(j==17.){
   float a=.095+.062*sin(t*1.9)+.34*abs(strike);
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.412,.595);
   p.yz=pivot+rot*(p.yz-pivot);n.yz=rot*n.yz;
 }
 if(j==16.){
   vec3 pivot=vec3(.64*s,.49,-.03);
   float lift=clamp(-strike*1.15,0.,1.);
   float cut=max(0.,strike);
   float a=-.39*s*sin(t)*stride-.88*lift-.58*cut;
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=pivot.yz+rot*(p.yz-pivot.yz);n.yz=rot*n.yz;
   a=s*(-.53*lift+.94*cut);
   rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xz=pivot.xz+rot*(p.xz-pivot.xz);n.xz=rot*n.xz;
   p.y+=s*cut*.22;
 }
 if(j==13.||j==14.){
 float front=j==13.?1.:0.;
 float ankle=smoothstep(.12,1.08,-p.y);
 float bend=swipe.y+.12*swipe.z;
 p.y+=ankle*(mix(.16,.44,front)*bend+.19*front*swipe.x);
 p.z+=front*(.38*sin(3.14159*ankle)-.32*ankle)*bend;
 p.x+=s*ankle*(.14*bend+.09*swipe.x);
 float phase=(j==13.?s:-s)*cos(t);
 float f=smoothstep(.04,1.24,-p.y)*stride;
 p.z+=phase*f*.49;
 p.y+=max(0.,-phase)*f*.293;
 float plant=smoothstep(.15,.83,hookHeat)*smoothstep(.06,1.2,-position.y);
 p.z+=plant*(j==13.?.24:-.25);
 if(j==13. && s>0.){
   float scrape=sin(3.14159*smoothstep(.12,.77,hookHeat));
   p.z+=.31*plant*scrape;
   p.y+=.21*plant*scrape;
 }
 }
 if(j==15.||(j>=25.&&j<=30.)){
 float a=min(strike,0.)*.323-.255*smoothstep(.06,.91,hookHeat)+.21*min(hookHeat,0.);
 a+=.56*swipe.x+.085*swipe.y-.042*swipe.z;
 mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
 p.zy=vec2(.52,.11)+rot*(p.zy-vec2(.52,.11));
 n.zy=rot*n.zy;
 }
 if(j>=10.&&j<=12.){
 float bank=max(0.,-stride);
 float a=s*(.158*sin(clock*3.1+(j-10.)*.56)+strike*.265+bank*(.23*sin(t*5.2-j*.76)-.27));
 mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
 vec2 center=vec2(.55*s,.03);
 p.xy=center+rot*(p.xy-center);n.xy=rot*n.xy;
 p.z+=.15*sin(p.x*3.+clock*3.)*abs(p.x);
 float fold=s*bank*(.67+.12*sin(t*5.2-j*.76));
 rot=mat2(cos(fold),-sin(fold),sin(fold),cos(fold));
 p.xz=vec2(.23*s,-.21)+rot*(p.xz-vec2(.23*s,-.21));n.xz=rot*n.xz;
 }
 if(j==3.){
 float draw=smoothstep(.04,.86,-strike);
 float reach=smoothstep(.48,2.,abs(position.x));
 float beat=t-reach*.92-.22*max(0.,-position.y);
 float a=s*(sin(beat)*(.42-.32*draw)+.24*draw-.51*max(0.,strike));
 mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
 vec2 center=vec2(.26*s,.18);
 p.xy=center+rot*(p.xy-center);n.xy=rot*n.xy;
 float sweep=s*reach*(.18*cos(beat)+.26*draw-.17*max(0.,strike));
 rot=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep));
 p.xz=vec2(.26*s,.12)+rot*(p.xz-vec2(.26*s,.12));n.xz=rot*n.xz;
 }
 if(j==19.){
 float a=-.34*(1.-smoothstep(.0,.8,-strike))+.045*sin(t);
 mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
 p.yz=vec2(.05,.46)+rot*(p.yz-vec2(.05,.46));n.yz=rot*n.yz;
 }
 if(j==20.){
 vec3 socket=vec3(0.,-.129,.698);
 p=socket+(p-socket)*(.82*smoothstep(.03,.89,-strike));
 }
 if(j==4.){
 p.x+=.144*sin(clock*3.1+p.y*4.+s)*max(0.,-p.y);
 p.z+=.13*cos(clock*2.7+p.y*3.+s)*max(0.,-p.y);
 }
 if(j==5.||j==6.){
 float phase=(j==5.?1.:-1.)*s;
 p.y+=.21*max(0.,phase*cos(t))*stride;p.z+=phase*.29*sin(t)*stride;
 }
 if(j>=34.&&j<=39.){
   float start=(j-34.)*.087;
   float u=max(smoothstep(start,start+.52,action.x),smoothstep(.0,1.,action.y));
   float r=length(p.xy);
   float fan=smoothstep(1.18,3.,r);
   float curl=(1.-u)*fan;
   float a=.45*curl;
   mat2 twist=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xy=twist*p.xy*(1.-.24*curl);
   n.xy=twist*n.xy;
   p.z-=curl*1.04;
 }
 if(j==33.)p.x+=s*smoothstep(.43,.88,-p.y)*(.24*hookHeat+.09*sin(clock*5.+s));
 float collapse=s>0.?sacMask.x:sacMask.y;
 bool dry=collapse>0.;
 float settle=collapse>=0.?smoothstep(.0,.2,hookHeat):0.;
 if(j==7.||j==31.||j==32.){
   float bend=smoothstep(.05,.81,p.y);
   float ready=smoothstep(.0,.8,hookHeat);
   float fall=smoothstep(.03,.89,collapse)*settle;
   if(j!=7.){
     float a=(j==31.?-1.:1.)*(ready*.97*(1.-fall)+.11+.07*sin(clock*4.));
     mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
     vec2 pivot=vec2(1.24,.34);
     p.yz=pivot+rot*(p.yz-pivot); n.yz=rot*n.yz;
   }
   vec3 drift=vec3(.11*sin(clock*3.4+p.y),.16*sin(clock*3.1+s),strike*.47);
   vec3 reach=vec3(s*(${nozzle.x}-.31),${nozzle.y}-1.24,${nozzle.z}-.79);
   reach.y+=.21*sin(3.14159*hookHeat);
   reach.z-=.36*sin(3.14159*hookHeat);
   vec3 stroke=mix(drift*(1.-settle),reach,ready);
   if(dry){
     float recoil=sin(collapse*3.14159)*settle;
     stroke=mix(stroke,vec3(s*.77,-.65,-.18),fall)+recoil*vec3(s*.21,.13,-.41);
   }
   p+=bend*stroke;
 }
 if(j==8.){
   float lift=clamp(-strike/.89,0.,1.);
   float thrust=max(0.,strike);
   float a=s*(.87*lift-.58*thrust);
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 pivot=vec2(.408*s,.33);
   p.xy=pivot+rot*(p.xy-pivot);n.xy=rot*n.xy;
   p.z+=smoothstep(.42,.85,abs(position.x))*(.105*cos(clock*3.4+s)*s+.39*thrust);
 }
 if(j==9.)p.y+=.084*sin(clock*4.3+s)*max(0.,p.z-.45);
 
 if(j==8.)p.y+=abs(p.x)*.34*strike;
 float body=(j==7.||j==31.||j==32.)?1.-settle:1.;
 p.y+=body*smoothstep(-.4,.69,p.y)*(.038*sin(t*1.6)+min(strike,0.)*.29);
 p.z+=body*smoothstep(-.72,.56,p.y)*(.325*strike-action.w*.127);
 
 #endif
 #ifdef CINDER
 if(j==40.||j==41.||j==1.){
   bool arm=j!=1.;
   float angle=arm?(s<0.?hinges.x:hinges.y):(s<0.?hinges.z:hinges.w);
   vec2 pivot=arm?vec2(.49,-.03):vec2(-.32,-.13);
   mat2 rot=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
   p.yz=pivot+rot*(p.yz-pivot);
   n.yz=rot*n.yz;
 }
 if(suction>0.){
   float pull=smoothstep(.04,.91,suction);
   float a=pull*(2.5+.88*p.y+.45*length(p.xy));
   mat2 twist=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xy=twist*p.xy*(1.-pull);
   n.xy=twist*n.xy;
   p.z=mix(p.z,-.81,pull);
 }
 #endif
 #ifdef USE_INSTANCING
 // Rigid transforms for repeated machinery.
 p=(instanceMatrix*vec4(p,1.)).xyz;
 n=mat3(instanceMatrix)*n;
 #endif
 P=(modelMatrix*vec4(p,1.)).xyz;N=mat3(modelMatrix)*n;C=pigment;M=finish;L=position;
 #ifdef BEAST
 if(j==60.&&M>1.5){
   // Charge from the wing tips inward, meeting at the mouth.
   float fuse=smoothstep(.0,.14,hookHeat-.33*(3.04-abs(L.x)));
   C=mix(C,vec3(1.95,.22,.025),fuse)+vec3(.7,.44,.03)*sin(fuse*3.14159);
 }
 if(j==59.&&M>1.5){
   float fuse=smoothstep(.0,.19,hookHeat-.36*(abs(L.x)-.76)-.12*L.y);
   C=mix(vec3(.021,.6,1.),vec3(2.,.18,.022),fuse);
   C+=vec3(.31,.98,.46)*smoothstep(.85,1.,hookHeat);
 }
 if(j>=51.&&j<=58.&&M>1.5){
   float surge=pow(.5+.5*cos(t*8.+L.y*5.),4.);
   C=mix(C,vec3(1.7,.26,.025),hookHeat)*(.51+surge+.69*hookHeat);
 }
 if(j>=34.&&j<=39.&&M>1.5){
   float start=.14*(j-34.);
   float hot=max(smoothstep(start,start+.14,action.x),smoothstep(.46,.93,action.y));
   C=mix(vec3(.02,.52,.83),vec3(2.,.16,.025),hot);
   C+=vec3(.23,1.12,.52)*max(smoothstep(.85,.96,action.x),smoothstep(.83,1.,action.y));
 }
 if(j>=26.&&j<=30.&&M>1.5){
   float stepAt=(j-26.)*.17+.06;
   float lit=smoothstep(stepAt,stepAt+.13,hookHeat);
   C=mix(vec3(.032,.009,.012),vec3(2.4,.42,.025),lit);
   C+=vec3(.38,1.24,.43)*smoothstep(.83,.96,hookHeat);
   C+=vec3(.01,.94,1.54)*max(0.,-hookHeat);
 }
 if(j==25.)C+=vec3(1.38,.29,.02)*smoothstep(.42,.98,hookHeat)*smoothstep(1.25,1.91,L.z);
 if(j==15.&&M>1.5){
   C=mix(C,vec3(2.2,.39,.031),smoothstep(.18,.66,hookHeat));
   C+=vec3(.4,1.05,.34)*smoothstep(.84,.97,hookHeat);
   C=mix(C,vec3(.04,1.2,1.62),max(0.,-hookHeat));
 }
 if((j==22.||j==23.||j==24.)&&M>1.5){
   float load=smoothstep(.1,.88,abs(hookHeat));
   if(j==23.)load*=s<0.?mod(bowMask,2.):step(2.,bowMask);
   C=mix(vec3(.002,.08,.105),vec3(1.45,.12,.018),load);
   if(j>22.)C+=vec3(.6,1.25,.78)*smoothstep(.79,.98,load);
 }
 if(j==16.&&M>1.5){
   float hot=smoothstep(.63,.81,hookHeat);
   C=mix(C*(.6+.85*smoothstep(.06,.77,-strike)),vec3(1.75,.31,.05),hot);
 }
 if((j==7.||j==31.||j==32.)&&M>1.5){
   C=mix(C*.6,vec3(.35,2.8,.015),smoothstep(.27,.79,hookHeat));
   C+=vec3(1.6,.34,.0)*smoothstep(.85,.96,hookHeat);
   if(dry){C=vec3(.11,.025,.013);M=.24;}
 }
 if(j==21.){
   float tip=smoothstep(.71,.99,abs(position.x))*smoothstep(.45,.79,position.z);
   float ember=max(hookHeat,max(0.,strike));
   C+=vec3(1.75,.41,.035)*tip*ember;
 }
 if(j==42.&&M>1.5)C+=vec3(1.86,.34,.02)*max(0.,-strike);
 if(j==41.)C+=vec3(1.46,.262,.015)*step(0.,swipe.x*s)*max(swipe.y,swipe.z);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
function surface(kind) {
  return new T.ShaderMaterial({
    uniforms: shared,
    defines: { [kind]: 1 },
    vertexShader: vert,
    fragmentShader:
      common +
      `
 varying vec3 P,N,C,L;varying float M;
 uniform float flare,surge;uniform vec4 action;
 #ifdef BEAST
 uniform mat4 modelMatrix;
 uniform vec4 manifest;
 uniform float carapace;
 #endif
 #ifdef WARDEN
 uniform vec4 gaze;
 #endif
 #ifdef CINDER
 uniform vec4 breakup;
 uniform vec4 burnOrigin;
 uniform vec3 burnAxis;
 #endif
 void main(){
 vec3 n=normalize(N),v=normalize(cameraPosition-P);
 #ifdef BEAST
 // Screen-door coverage is shared by all surfaces on the same pixel,
 // so teeth, eyes and overlapping armor fade together during a pass.
 float closeUp=min(smoothstep(.22,.91,distance(cameraPosition,P)),
   smoothstep(.69,1.42,distance(cameraPosition,modelMatrix[3].xyz)));
 closeUp=min(closeUp,carapace);
 if(closeUp<1. && closeUp<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
 #endif
 #ifdef MASONRY
 vec2 uv=abs(n.y)>.68?L.xz:(abs(n.x)>.68?L.zy:L.xy);
 uv*=.18;
 #else
 vec2 uv=vec2(L.x+L.z*.77,L.y+L.z*.39);
 #ifdef GUN
 uv=vec2(L.x*.71+L.z,L.y-L.x*.74)*1.61;
 #endif
 #endif
 vec3 g=texture2D(grain,uv).rgb;
 vec3 micro=texture2D(grain,uv*2.27).rgb;
 #ifdef CINDER
 // One axis through the whole rig, including articulated weapons.
 // Cull the spent core before evaluating lights or armour details.
 float age=breakup.a;
 vec3 offset=(P-burnOrigin.xyz)*burnOrigin.w;
 float radius=length(cross(offset,burnAxis));
 vec2 plates=texture2D(grain,uv*.27+.15*L.zy).rg;
 float grainCut=.32*(g.r-.5)+.095*(micro.r-.5)+.54*(plates.r-.5);
 float edge=.19+.53*min(radius,2.1)+grainCut-1.95*age;
 if(burnOrigin.w==0.)edge=.48*g.r+.24*micro.g+.28*smoothstep(-1.6,1.6,L.y)-1.42*age+.19;
 if(age>.001&&edge<0.)discard;
 #endif
 float patina=(g.g-.5)*.49+(g.b-.5)*.42+(g.x-.5)*.29;
 float metal=clamp(M,0.,1.);
 n=normalize(n+(micro-.5)*mix(.26,.093,metal));
 float nd=max(dot(n,v),0.);
 float fres=pow(1.-nd,3.);
 #ifdef MASONRY
 if(N.y>.59&&M<.5)fres*=.08;
 #endif
 vec3 refl=reflect(-v,n);
 float key=max(0.,dot(n,sun));
 float over=max(0.,dot(n,normalize(vec3(-.6,.9,.45))));
 vec3 diffuse=vec3(.32,.32,.39)+vec3(.45,.5,.61)*over+vec3(1.16,.71,.43)*key;
 vec3 color=C*diffuse*max(.15,1.+patina);
 float spec=pow(max(0.,dot(refl,sun)),mix(12.,54.,metal));
 float band=pow(max(0.,1.-abs(refl.y-.52)),16.)+.48*pow(max(0.,1.-abs(refl.y-.14)),44.);
 color+=metal*(band*vec3(.55,.55,.63)+gold*pow(max(0.,refl.x),6.)*.56)*(1.+patina*1.8);
 color+=gold*spec*(.38+metal*1.2)+fres*(vec3(.24,.27,.39)+gold*key*1.72);
 #ifdef MASONRY
 if(M<-.5 && abs(N.y)<.2){
 // Two narrow lancets under a pointed arch. The backs stay dark between lit bays.
 float u=abs(N.x)>.7?P.z:P.x;
 float a=abs(mod(u+3.,6.)-3.);
 float b=P.y-4.;
 float jamb=length(vec2(a+.84,max(b-2.7,0.)))-2.34;
 float edge=max(jamb,-b);
 float inset=max(length(vec2(abs(a-.66)+.28,max(b-2.56,0.)))-.79,.24-b);
 float rim=1.-smoothstep(.07,.17,abs(edge-.24));
 color*=.38+.62*smoothstep(-.18,.06,edge);
 color+=vec3(.37,.19,.075)*rim*(.7+g.r);
 float bars=smoothstep(.04,.13,abs(fract(b*.83)-.5));
 float lit=fract(sin(floor((u+3.)/6.)*7.81+floor((P.x+P.z-u)/6.)*3.47)*2345.);
 vec3 glass=P.z< -104.?vec3(.62,.27,1.):P.x< -84.?vec3(.04,.86,.92):vec3(1.,.34,.066);
 color+=glass*(.17+.77*step(.61,lit))*(.4+g.r)*bars*(1.-smoothstep(-.055,.03,inset));
 }
 if(M>.71&&M<.78&&hasBath){
 float stripe=pow(max(0.,dot(normalize(vec3(.56,.05,.82)),refl)),8.);
 color=mix(color,C*(.47+key*.69+stripe*1.63+band*.56)+gold*fres*.6,.72);
 }
 float brick=abs(fract(L.y*1.37+.016*g.g)-.5);
 if(n.y>.55&&metal<.5){
 vec2 p=L.xz/vec2(1.71,1.22)+g.xy*.014;
 p.x+=mod(floor(p.y),2.)*.5;
 vec2 edge=min(fract(p),1.-fract(p));
 float seam=min(edge.x,edge.y);
 color*=.45+.73*smoothstep(.002,.016,seam);
 color+=gold*.25*(1.-smoothstep(.007,.03,seam))*step(.6,g.r);
 color+=vec3(.081,.078,.099)*g.g;
 if(N.y>.58){
 color=min(vec3(.48,.376,.337),color)*vec3(.81,.8,.86);
 color*=.72+.41*texture2D(grain,L.xz*.08).r+.13*g.b;
 }
 }
 if(metal<.5)color*=.82+.19*smoothstep(.0,.048,brick);
 if(region==0.&&metal<.5&&abs(N.y)<.2){
 vec2 tile=vec2(abs(N.x)>.7?P.z:P.x,P.y)/vec2(2.48,1.46);
 tile.x+=mod(floor(tile.y),2.)*.5;
 tile+=.022*(g.rb-.5);
 vec2 joint=min(fract(tile),1.-fract(tile));
 float seam=min(joint.x,joint.y);
 float fade=1.-smoothstep(.017,.2,fwidth(seam));
 float shade=fract(sin(dot(floor(tile),vec2(34.613,17.114)))*743.126);
 color*=mix(1.,(.84+.27*shade)*(.46+.54*smoothstep(.004,.023,seam)),fade);
 color+=vec3(.11,.072,.036)*(1.-smoothstep(.0,.012,abs(joint.y-.029)))*fade;
 }
 color*=.68+.32*smoothstep(0.,1.6,P.y);
 color+=atmosphere*max(0.,1.-P.y*.46)*(.114+.26*key);
 if(region==0.){
 if(n.y>.55&&metal<.5){
 float moss=smoothstep(.35,.68,texture2D(grain,P.xz*.08).r+.09*g.g);
 color*=.64+moss*.41;
 float fault=1.-smoothstep(.0,.017,abs(g.r+.24*micro.g-.65));
 color+=gold*.67*fault*smoothstep(.36,.84,g.g);
 }
 color*=vec3(.71,.64,.62)+vec3(.37,.26,.13)*over;
 color+=vec3(.48,.169,.041)*smoothstep(.59,.87,key)*g.g;
 }
 if(region>0.){
 color*=.52+.42*ambientHue();
 if(region==3.)color+=vec3(.087,.132,.007)*smoothstep(.44,.62,g.r+.22*n.y)*g.g;
 if(region>=6.){
 color*=vec3(.58,.68,.87);
 float snow=smoothstep(.77,1.02,N.y*.42+g.r*.54+.13*micro.g);
 if(M<.5)color=mix(color,vec3(.56,.71,.99)*(.67+g.g*.5),snow);
 if(C.b>C.r*2.&&C.g>.37){
 float fissure=1.-smoothstep(.002,.021,abs(g.r+.12*micro.g-.55));
 color+=vec3(.027,.39,.69)*(.52*micro.r+fres+fissure*.63);
 }
 }
 if(region==2.)color*=.86;
 if(region==4.)color+=gold*clamp(.24-(P.y*.027),0.,.25)*pow(abs(P.x)*.046,3.);
 }
 #endif
 #ifdef GUN
 color*=vec3(.64,.568,.51);
 float coil=exp(-abs(L.z+.61)*5.);
 color+=gold*.34*coil*(1.-abs(n.y));
 float glyph=abs(sin(L.z*124.+sin(L.x*86.)*2.)*cos(L.x*147.-L.z*71.));
 color+=vec3(.25,.145,.05)*smoothstep(.89,.94,glyph)*smoothstep(.17,.18,L.y)*step(.0,L.z);
 color+=gold*(flare*max(.03,n.y)*.9+coil*.32*max(0.,n.z));
 float scratch=texture2D(grain,vec2(uv.x*3.,uv.y*.19)).b;
 color+=smoothstep(.77,1.,scratch)*.24*metal;
 #endif
 #ifdef BEAST
 if(C.r>.61&&C.g<.33&&C.b<.13){
 float crack=1.-smoothstep(.0,.034,abs(g.r+.24*micro.g-.618));
 float heat=clamp(.19-action.z*.51,0.,1.);
 color+=vec3(1.,.387,.018)*crack*heat;
 }
 if(C.g>.46&&C.b>.49&&C.r<.15){
 float veins=1.-smoothstep(.0,.049,abs(g.r+micro.g*.18-.57));
 color+=vec3(.036,.58,.64)*(.25+veins)*(.8+.19*sin(clock*6.+L.x*4.));
 }
 if(C.g>.72&&C.r>.35&&C.b<.2){
 color*=.67+g.r*.34;
 color+=vec3(.29,.43,.014)*micro.g*(.68+.46*sin(clock*3.));
 }
 color*=.76+.18*over;
 float muscle=texture2D(grain,vec2(L.x*4.+sin(L.y*10.)*.12,L.y*.63+L.z)).g;
 color*=.81+muscle*.35;
 color+=gold*pow(max(0.,dot(n,sun)),2.)*.19;
 color+=gold*pow(1.-nd,2.4)*max(.0,n.x)*.58;
 color+=vec3(.15,.077,.058)*pow(max(0.,dot(refl,normalize(vec3(-.6,.68,.3)))),9.);
 #endif
 if(M>1.5){
 color=C*(1.12+.14*sin(clock*9.+L.x+L.y)+patina*.27);
 #ifdef GUN
 float lightning=pow(1.-abs(sin(g.r*21.+micro.g*2.+clock*2.+L.z*5.)),5.);
 color+=vec3(.73,.65,.38)*(lightning*.91+pow(nd,6.)*.56+fres);
 color*=.93+sin(L.z*114.+g.g)*.146;
 #endif
 }
 #ifdef BEAST
 if(M>3.5){
   vec2 q=L.xy/.542;
   float r=length(q);
   float a=atan(q.y,q.x+.0001);
   float hot=max(smoothstep(.0,.92,action.x),smoothstep(.0,1.,action.y));
   float fiber=sin(a*47.+g.r*7.+sin(r*9.)+5.*r)+.51*sin(97.*a+11.*r+micro.r*3.);
   fiber*=1.-smoothstep(.009,.058,length(fwidth(q)));
   float pupil=length(q*vec2(2.08+2.35*hot,1.));
   float edge=.71-.39*hot;
   float rim=1.-smoothstep(.0,.094,abs(pupil-edge));
   float lid=1.-smoothstep(.78,.97,r);
   color=mix(vec3(.89,.049,.004),vec3(1.76,.49,.024),hot)*(.77+.24*fiber+.42*(1.-r));
   color=mix(vec3(.012,.002,.023),color,smoothstep(edge-.02,edge+.028,pupil));
   color+=vec3(1.,.61,.09)*rim;
   color=mix(vec3(.029,.006,.014),color,lid);
   color+=vec3(.56,.93,1.)*(1.-smoothstep(.014,.073,abs(r-.82)))*(.33+.44*hot);
   color+=vec3(1.7,1.8,1.9)*exp(-124.*dot(q-vec2(.24,.29),q-vec2(.24,.29)));
   if(action.x<-.5)color=mix(color,vec3(.06,.68,.91)*lid,.79);
 }
 if(M< -1.5){
   // Bilateral eyespots and radial capillaries live in the unstretched
   // membrane coordinates, so the marks follow each wing through a stroke.
   float charge=smoothstep(.05,.87,-action.z);
   vec2 q=vec2(abs(L.x)-1.44,(L.y-.32)*.84);
   q.x-=.19*q.y+.38*q.y*q.y;
   float r=length(q)+.051*(g.g-.5)+.028*(micro.r-.5);
   float ray=atan(q.y,q.x+.0001);
   float spokes=.5+.5*cos(ray*34.+6.*r+5.*g.r+2.6*micro.b);
   float streak=mix(spokes*spokes*spokes*spokes,.27,smoothstep(.011,.062,length(fwidth(q))));
   float edge=1.-smoothstep(.009,.036,abs(r-.29));
   float pupil=1.-smoothstep(.09,.13,length(q*vec2(2.4,1.)));
   float band=1.-smoothstep(.012,.068,abs(r-(.25-.125*charge)));
   float wave=1.-smoothstep(.015,.16,abs(r-1.18*(1.-charge)));
   vec3 blue=vec3(.02,.82,1.);
   color*=.84+.25*streak;
   color=mix(color,vec3(.014,.019,.082),1.-smoothstep(.26,.31,r));
   color+=blue*(edge*.58+streak*(.13+.44*charge)*smoothstep(.1,.22,r)+wave*charge*.56);
   vec3 amber=vec3(1.43,.57,.042);
   color+=mix(blue,amber,charge)*(band*(.43+.75*charge)+pupil*.98);
   color+=amber*charge*charge*streak*(1.-smoothstep(.18,.32,r));
 }
 #ifdef WARDEN
 ${irisLight}
 #endif
 color+=vec3(.98,.56,.4)*(action.w*.66+action.w*fres);
 color+=vec3(1.,.23,.035)*max(0.,-action.z)*(.25+.75*fres);
 #endif
 #ifdef GUN
 if(surge>0. && M<1.5 && abs(M-.23)>.001 && abs(M-.76)>.001){
   // A travelling glint catches the stationary gilt cuts. Keep the lamp
   // glass, coils, grip and gloves in their native materials.
   float rail=abs(L.x);
   float axial=L.z*4.65;
   float leaf=abs(fract(axial-.67*sqrt(rail+.002))-.5);
   float cut=min(leaf,abs(leaf-.088));
   float aa=max(.005,fwidth(cut)*.64);
   float line=1.-smoothstep(.006,.014+aa,cut);
   float sheen=pow(.5+.5*cos(L.z*8.6+clock*5.7),5.);
   float rim=pow(1.-nd,4.);
   vec3 amber=vec3(1.,.55,.085);
   float brass=smoothstep(.06,.18,C.g-C.b)*smoothstep(.19,.32,C.r-C.b);
   float muzzle=1.-smoothstep(-.44,.22,L.z);
   float leafMask=muzzle*(.3+.7*sheen)*(.4+.6*smoothstep(.03,.24,rail));
   float edgeLight=(.15+.43*sheen)*rim+.018*sheen;
   vec3 plating=color*vec3(1.06,1.01,.95)+amber*(edgeLight+brass*(.22+.58*sheen));
   plating+=amber*line*leafMask*(.41+g.g);
   color=mix(color,plating,surge);
 }
 #endif
 #ifndef GUN
 if(hasBath && M<1.5) color+=pool(P)*(.28+C*.58)*(.68+.55*g.r);
 #ifdef IVORY
 // Preserve the baked cavity shading even beside a brazier.
 color*=mix(.12,.77,smoothstep(.04,.64,C.r));
 #endif
 #ifdef MASONRY
 if(hasBath && M>.918 && M<.920 && P.y>12. && P.x>230. && P.z< -180.){
   float gleam=pow(max(0.,dot(refl,normalize(vec3(.21+.18*sin(clock*.56),.4,-.92)))),24.);
   float sunward=abs(dot(n,sun));
   vec3 tint=mix(C,vec3(1.,.026,.31),.35);
   color=tint*(.21+.53*sunward+.76*fres+.28*band)+
     vec3(1.,.7,.58)*gleam*1.6+vec3(.29,.15,.46)*fres;
 }
 if(hasBath && M<1.5 && P.x< -265. && P.z< -90.){
   float influence=reefWeight(P);
   float radius=length(P.xz+vec2(318.,156.));
   vec3 tint=mix(vec3(.36,.64,.65),vec3(.94,1.04,1.06),1.-smoothstep(9.,23.,radius));
   color*=mix(vec3(1.),tint,influence);
   float water=influence*(1.-smoothstep(.3,8.,P.y));
   if(water>0.)color+=water*vec3(.07,.61,.58)*caustics(P.xz+P.y*vec2(.57,.74));
   if(M>.875&&M<.895){
     vec3 shell=vec3(.84,.72,.56)*(.63+.38*nd+.21*over);
     shell+=vec3(.28,.29,.26)*band+.21*cos(vec3(2.,4.,5.)+nd*5.+g.g);
     shell+=vec3(.24,.17,.1)*pow(1.-nd,3.)+.09*cos(vec3(.5,2.,4.)+g.g*9.+nd*12.);
     color=mix(color,shell,.86);
   }
 }
 #endif
 #ifdef MASONRY
 if(hasBath && M<1.5)color=district(color,P);
 if(region==2. && M<1.5)color=glassLight(color,P);
 #endif
 vec3 lamp=color;
 color+=bounce(P,n)*(.33+.5*metal);
 #ifdef BEAST
 if(M<1.5){
   // Roll off bright metal reflections as a whole to retain their hue.
   float peak=max(color.r,max(color.g,color.b));
   float excess=max(0.,peak-.68);
   color*=1.-(excess*excess)/((.47+excess)*max(.68,peak));
 }
 #endif
 color=mist(color,P);
 if(region>=6.&&M>1.5)color=mix(color,lamp,.51);
 #endif
 #if defined(BEAST) && !defined(CINDER)
 if(manifest.w<.49){
   // The creature takes shape at full scale. First the ember silhouette,
   // then a hot front runs down its skin and exposes the finished armour.
   float field=.26*(g.r-.5)+.095*(micro.g-.5)+.045*sin(L.x*8.+L.y*3.);
   float radius=length(L.xy*vec2(.78,.93));
   float opening=(manifest.w-.072)*23.-min(2.8,radius)+field;
   if(opening<0.) discard;
   float edge=manifest.w-.263+.088*clamp(L.y,-1.7,1.7)+field*.45;
   float front=1.-smoothstep(.0,.023,abs(edge));
   vec3 shell=vec3(.011,.003,.017)+manifest.rgb*(.12+fres*.91);
   if(M>1.5)shell+=C*.65;
   color=mix(shell,color,smoothstep(-.018,.015,edge));
   color+=(manifest.rgb*1.16+vec3(1.,.42,.09)*front)*front;
   color+=manifest.rgb*.86*(1.-smoothstep(0.,.17,opening));
 }
 #endif
 #ifdef CINDER
 float heat=1.-smoothstep(.0,.079,edge);
 float flow=1.-smoothstep(.0,.034,abs(plates.r+.1*g.r-.55));
 float cracks=flow*smoothstep(.04,.21,age)*(1.-smoothstep(.04,.56,edge));
 float cool=smoothstep(.035,.39,age);
 vec3 coal=vec3(.024,.012,.021)+color*.18+breakup.rgb*(.074+.24*fres);
 color=mix(color,coal,max(cool,1.-smoothstep(.014,.24,edge)));
 color+=breakup.rgb*(1.17*heat+.53*cracks)+vec3(.38,.16,.038)*heat*heat;
 #endif
 gl_FragColor=vec4(color,1.);
 }`,
  })
}
export const cinder = surface('BEAST')
export const wardenSkin = surface('BEAST')
wardenSkin.defines.WARDEN = 1
cinder.defines.CINDER = 1
cinder.uniforms = {
  ...shared,
  breakup: { value: new T.Vector4() },
  hinges: { value: new T.Vector4() },
  burnOrigin: { value: new T.Vector4() },
  burnAxis: { value: new T.Vector3() },
  suction: { value: 0 },
}
export const wardenAsh = surface('BEAST')
wardenAsh.defines = { BEAST: 1, WARDEN: 1, CINDER: 1 }
wardenAsh.uniforms = cinder.uniforms
export const stone = surface('MASONRY'),
  ivory = surface('IVORY'),
  skin = surface('BEAST'),
  alloy = surface('GUN')
const target = new T.WebGLRenderTarget(560, 320)
const mirror = new T.PerspectiveCamera()
const reflected = new T.Matrix4()
let previousFloor,
  canReuse = false
const lastEye = new T.Vector3(),
  lastAim = new T.Quaternion()
export function reflect(renderer, scene, camera, floor, low = false) {
  // Keep the old reflection and its matching projector together. Reproject
  // on the intervening frame only while the camera remains close to that view.
  if (
    canReuse &&
    floor === previousFloor &&
    target.width === (low ? 280 : 560) &&
    camera.position.distanceToSquared(lastEye) < (camera.position.y > 3 ? 0.27 : 0.09) &&
    Math.abs(lastAim.dot(camera.quaternion)) > 0.9998 &&
    mirror.aspect === camera.aspect &&
    Math.abs(mirror.fov - camera.fov) < 0.5
  ) {
    canReuse = false
    return
  }
  previousFloor = floor
  canReuse = true
  lastEye.copy(camera.position)
  lastAim.copy(camera.quaternion)
  target.setSize(low ? 280 : 560, low ? 160 : 320)
  mirror.copy(camera)
  mirror.position.y *= -1
  mirror.rotation.x *= -1
  mirror.rotation.z *= -1
  mirror.updateMatrixWorld()
  reflected.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
  floor.visible = false
  renderer.setRenderTarget(target)
  renderer.clear()
  renderer.render(scene, mirror)
  renderer.setRenderTarget(null)
  floor.visible = true
}
export function paving(blocks, wide = false, scale = 1, mill=false, chapel=false) {
  let map = document.createElement('canvas')
  map.width = map.height = wide ? 2048 : 512
  const ctx = map.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, map.width, map.width)
  if (wide) ctx.setTransform(2, 0, 0, -2, 1024, 1024)
  else ctx.setTransform(8, 0, 0, -8, 256, 256)
  for (let { x, z, w, d, h } of blocks) {
    if (wide) h = Math.min(8, h)
    ctx.fillStyle = '#08091691'
    ctx.beginPath()
    ctx.moveTo(x + w, z + d)
    ctx.lineTo(x - w - h * 0.95, z + d + h * 1.36)
    ctx.lineTo(x - w - h * 0.95, z - d + h * 1.36)
    ctx.lineTo(x - w, z - d)
    ctx.lineTo(x + w, z - d)
    ctx.fill()
    for (let i = 1; i < 17; i++) {
      let b = i * 0.121
      ctx.fillStyle = '#10081819'
      ctx.fillRect(x - w - b, z - d - b, 2 * (w + b), 2 * (d + b))
    }
  }
  const ao = new T.CanvasTexture(map)
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...shared,
      ao: { value: ao },
      reflection: { value: target.texture },
      wakes: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, -10, 0)) },
      contacts: { value: Array.from({ length: poolSize }, () => new T.Vector4(0, 0, -10, 0)) },
      activeContacts: { value: false },
      walkTime: { value: 0 },
      mirror: { value: reflected },
    },
    vertexShader: `
 varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader:
      common +
      `
 varying vec3 P;uniform mat4 mirror;uniform sampler2D ao,reflection;uniform float harpLight;
 uniform vec4 wakes[4]; uniform float walkTime;
 uniform vec4 contacts[${poolSize}];
 uniform bool activeContacts;
 void main(){
 vec2 x=P.xz;
 vec3 grit=texture2D(grain,x*.27).rgb;
 vec3 cloud=texture2D(grain,x*.059).rgb;
 vec2 p=x/vec2(2.42,1.39)+.019*(grit.xy-.5)+.011*(cloud.xy-.5);
 p.x+=.5*mod(floor(p.y),2.);
 vec2 cell=fract(p),edge=min(cell,1.-cell);
 float line=min(edge.x*1.6,edge.y);
 float bevel=smoothstep(.006,.028,line);
 float grout=smoothstep(.002,.011,line);
 float near=texture2D(ao,x/${(wide ? 1024 : 64 * scale).toFixed(2)}+.5).r;
 float rough=grit.y*.51+cloud.y*.3+cloud.r*.19;
 float wet=smoothstep(.25,.68,rough);
 vec4 proj=mirror*vec4(P,1.);
 vec2 uv=proj.xy/proj.w*.5+.5;
 uv+=(grit.gb-.5)*vec2(.014,.052)*(1.15-wet*.57)+(cloud.xy-.5)*.022;
 uv.y+=.03*(1.-bevel)*sign(.5-cell.y);
 ${
   wide
     ? `
 float spray=0.;
 ${basinShader}
 if((basin || P.x< -110. || (abs(P.x+96.)<8.&&abs(P.z-120.)<16.)) && distance(P,cameraPosition)<23.){
   for(int i=0;i<${4 + poolSize};i++){
     if(i>=4&&!activeContacts)break;
     vec4 hit=i<4?wakes[i]:contacts[i-4];
     float age=walkTime-hit.z;
     if(age<0.||age>1.05)continue;
     vec2 offset=x-hit.xy;
     if(dot(offset,offset)>34.)continue;
     float r=length(offset);
     float d=r-.21-age*(2.55+hit.w)+.14*(grit.r-.5)+.19*(cloud.b-.5);
     float fade=hit.w*(1.-smoothstep(.06,1.05,age));
     float crest=(1.-smoothstep(.0,.091,abs(d)))*fade;
     float echo=(1.-smoothstep(.0,.068,abs(d+.29)))*fade;
     uv+=offset/max(.05,r)*(.042*crest-.024*echo);
     spray+=(crest+.47*echo)*(.08+.87*cloud.r)*smoothstep(.16,.67,grit.g);
   }
 }
 `
     : ''
 }
 vec3 image=texture2D(reflection,uv).rgb;
 vec3 eye=normalize(cameraPosition-P);
 vec3 c=vec3(.123,.117,.123)*(.69+grit.r*.46+grit.b*.38+cloud.r*.19)*near;
 float amount=(.13+.61*wet)*pow(1.-eye.y,1.3);
 c=mix(c,image,amount*.78)+image*image*wet*.27;
 c+=gold*pow(max(0.,dot(reflect(-eye,vec3(0,1,0)),sun)),40.)*wet*.49;
 c+=vec3(.29,.215,.165)*(1.-bevel)*step(cell.y,.5);
 c*=mix(.18,1.,grout)*(.79+.21*near);
 float crack=1.-smoothstep(.004,.012,abs(cloud.r-.45+grit.g*.081));
 c+=gold*crack*smoothstep(.56,.85,cloud.g)*1.6;
 float hotSeam=smoothstep(.41,.89,cloud.r+.22*grit.y)*smoothstep(.41,.69,cloud.g)*(1.-bevel);
 c+=ambientHue()*vec3(1.7,1.,.6)*hotSeam;
 if(region>0.)c=mix(c,c*ambientHue(),.29);
 if(region>=6.){
 c*=vec3(.68,.84,1.21);
 float snow=smoothstep(.87,1.01,cloud.r+.22*grit.y+.24*smoothstep(12.,22.,abs(x.x)));
 c=mix(c,vec3(.46,.591,.819)*near*(.73+.39*grit.g),snow);
 }
 ${
   wide
     ? `
 if(P.x< -110.){
 float fall=sin(P.z*1.35+clock*3.+grit.r*5.);
 float flow=texture2D(grain,vec2(P.x*.057,P.z*.051-clock*.053)).g;
 float foam=1.-smoothstep(.0,.051,abs(flow-.41+.12*fall));
 c=mix(c,vec3(.014,.178,.199)+image*.42+vec3(.064,.41,.42)*foam*flow,.74);
 }
 if(basin){
   float tide=caustics(x);
   float lace=1.-smoothstep(.0,.25,basinEdge-.16*sin(clock*1.6+cloud.g*17.));
   vec3 tint=vec3(.014,.19,.22)+vec3(.18,.84,.83)*tide;
   c=mix(c,tint*(.48+.38*grit.b)+image*.43+vec3(.16,.72,.69)*lace*cloud.g,.87);
 }
 c+=vec3(.42,.93,1.)*spray;
 if(P.x>195.&&P.z<18.){
 float molten=smoothstep(.35,.68,grit.r+.11*sin(clock+P.x));
 c+=vec3(.96,.24,.029)*(1.-bevel)*molten;
 }`
     : ''
 }
 if(hasBath)c+=pool(P)*(.38+.45*grit.g);
 if(hasBath&&abs(P.x+96.)<8.&&abs(P.z-120.)<16.){
   vec2 offset=P.xz-vec2(-96.,120.);
   offset.y-=3.4*clamp(floor(offset.y/3.4+.5),-3.,3.);
   float halo=1.-smoothstep(.0,6.,length(offset*vec2(1.,1.4)));
   c+=vec3(.047,.45,.82)*halo*harpLight*(.34+grit.g*.45+.22*sin(clock*4.+cloud.g*9.));
 }
 if(hasBath&&P.x< -265.&&P.z< -90.){
   float weight=reefWeight(P);
   if(weight>0.){
     float r=length(P.xz+vec2(318.,156.));
     vec3 bright=vec3(.13,.96,.93)*caustics(P.xz);
     float shaft=1.-smoothstep(11.,38.,r);
     vec3 lit=c*vec3(.62,.85,.9)+bright*(.36+.84*shaft)+.15*image;
     c=mix(c,lit*(.35+.65*near),weight);
   }
 }
 if(hasBath)c=district(c,P);
 if(region==2.)c=glassLight(c,P);
 c+=bounce(P,vec3(0.,1.,0.))*.84;
 c*=.77+.39*grit.g+.13*grit.b;
 c+=gold*.114*pow(max(0.,dot(reflect(-eye,vec3(0,1,0)),vec3(0.,.26,-.966))),57.)*wet;
 
 gl_FragColor=vec4(mist(c,P),1.);
 }`,
  })
  const m = new T.Mesh(mill?new T.PlaneGeometry(58.6,52).translate(7,0,0):new T.PlaneGeometry(wide ? 1024 : chapel?90:44.6, wide ? 1024 : 52), mat)
  m.rotation.x = -Math.PI * 0.5
  m.userData.release = () => {
    mat.dispose()
    ao.dispose()
    m.geometry.dispose()
  }
  return m
}

export function flames(points) {
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
  g.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(points), 3))
  g.instanceCount = points.length / 3
  let mat = new T.ShaderMaterial({
    uniforms: shared,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
 attribute vec3 origin;varying vec2 st;varying float id;
 void main(){
 st=uv;id=origin.z+origin.x;
 vec4 v=modelViewMatrix*vec4(origin,1.);
 v.xy+=position.xy*vec2(2.34,2.38);
 gl_Position=projectionMatrix*v;
 }`,
    fragmentShader: `
 varying vec2 st;varying float id;
 uniform float clock,region;uniform sampler2D grain;
 void main(){
 vec3 g=texture2D(grain,st*vec2(.31,.168)+vec2(id,-clock*.45)).rgb;
 float width=.215-.182*st.y;
 float x=abs(st.x-.5+(g.r-.5)*.24*st.y);
 float h=.62-st.y+(g.g-.5)*.83+(g.r-.5)*.6;
 float f=h-.48*x/width;
 vec3 c=mix(vec3(1.,.139,.004),vec3(1.,.956,.56),smoothstep(.0,.48,f));
 if(region>=6.)c=c.bgr+vec3(.0,.24,.0);
 gl_FragColor=vec4(c,smoothstep(-.19,.07,f)*smoothstep(.01,.13,st.y));
 }`,
  })
  let m = new T.Mesh(g, mat)
  m.frustumCulled = false
  m.userData.release = () => {
    mat.dispose()
    g.dispose()
  }
  return m
}
