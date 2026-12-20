import { halfArc } from './reaver.js'
import { channel } from './current.js'
import * as T from 'three'

// Each mesh stores the local supporting slabs. Clones share a material,
// so upload this attack's footprint and timer just before its own draw.
const maxSlabs = 8
function bindFootprint(renderer, scene, camera, geometry, mat) {
  const { slabs, progress } = this.userData
  const u = mat.uniforms
  u.slabs.value = slabs
  u.slabCount.value = this.userData.count
  u.progress.value = progress
  u.trim.value = this.userData.trim
  mat.uniformsNeedUpdate = true
}
export function footprint(mesh, spans, radius, progress = 0, landing) {
  const data = mesh.userData
  data.progress = progress
  if (mesh.onBeforeRender === bindFootprint) return
  data.slabs = Array.from({ length: maxSlabs }, () => new T.Vector4())
  data.count = 0
  // A terrace is terrain, so it has no collision slab in this list.
  // Its takeoff feathers still need clearance beneath the claw marks.
  data.trim = landing?.terrace || landing?.bank ? 0.17 : 0
  const { x, y, z } = mesh.position
  if (y > 0)
    for (const b of spans) {
      if (Math.abs(b.h - y) > 0.03 || Math.abs(x - b.x) > radius + b.w || Math.abs(z - b.z) > radius + b.d)
        continue
      if (data.count === maxSlabs) break
      // Draw above raised takeoff feathers and the ship's spring plate.
      if (b.ship) data.trim = 0.25
      else if (b.loft || b.petal || b.marrow || b.choir) data.trim = Math.max(data.trim, 0.17)
      else if (b.foundry) data.trim = Math.max(data.trim, 0.14)
      else if (b.flywheel) data.trim = 0.15
      else if (b.walk) data.trim = 0.09
      data.slabs[data.count++].set(b.x, b.z, b.w, b.d)
    }
  mesh.onBeforeRender = bindFootprint
}

// Evaluate the same five planes as layouts.elevation at each effect vertex.
// The radial subdivisions let each decal bend around the edges of a terrace.
export function hazards(shared) {
  const bounds = Array.from({ length: 80 }, () => new T.Vector4())
  const terrainCount = { value: 0 }
  const slopes = bounds.map(() => new T.Vector3())
  function setTerrain(terrain) {
    if (terrain.length > bounds.length) throw Error('Increase hazard plane capacity')
    terrainCount.value = terrain.length
    slopes.forEach((v, i) => {
      const t = terrain[i]
      if (!t) {
        v.set(0, 0, 0)
        return
      }
      v.set(t.sx, t.sz, t.h)
      bounds[i].set(t.x, t.z, t.w, t.d)
    })
  }
  const vertexShader = `
 uniform vec4 bounds[${bounds.length}];
 uniform int terrainCount;
 uniform float trim;
 uniform float progress;
 #if defined(BURN) || defined(MORTAR)
 varying float lift;
 #endif
 uniform vec3 slopes[${bounds.length}];
 varying vec2 uv0;
 varying vec3 pos;
 void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   #if defined(BURN) || defined(MORTAR)
   p.y=modelMatrix[3].y;
   #endif
   float h=0.;
   #if defined(CLEAVE) || defined(MORTAR) || defined(FUSE) || defined(CLAW) || defined(VENOM) || defined(SPIT) || defined(BURN) || defined(KICK)
   if(p.y>.01)h=p.y;
   else
   #endif
   for(int i=0;i<terrainCount;i++){
     vec2 offset=bounds[i].zw-abs(p.xz-bounds[i].xy);
     vec2 y=offset*slopes[i].xy;
     h=max(h,min(slopes[i].z,min(y.x,y.y)));
   }
   p.y=h+.103+trim;
   #ifdef MORTAR
    lift=position.z;
    p.y+=lift*(.36+.72*progress);
   #endif
   #ifdef CLAW
    // The projected crown already includes its model-space height.
    p.y-=position.z*(1.55-1.15*progress);
   #endif
   #ifdef BURN
    lift=position.z;
    p.y+=lift*(progress<0. ? .94 : 1.35);
   #endif
   #ifdef SHOCK
    p.y+=position.y+.22;
    uv0=uv;
   #else
    uv0=position.xy;
    #ifdef CHARGE
      // The current sits just above ordinary ground decals. Lift the
      // incoming horns over its inlaid arrows only along the waterway.
      float lane=-73.6+clamp((p.x+112.)*.2,0.,4.);
      float reach=smoothstep(${channel.start-2}.,${channel.start}.,p.x)
                *(1.-smoothstep(${channel.end}.,${channel.end+2}.,p.x));
      p.y+=.21*reach*(1.-smoothstep(2.,3.4,abs(p.z-lane)));
      uv0.y=(uv0.y+.5)*length(modelMatrix[1].xyz);
    #endif
   #endif
   pos=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
 }`
  const fragmentShader = `
 uniform float clock,region,trim;
 #if defined(BURN) || defined(MORTAR)
 varying float lift;
 #endif
 uniform vec4 slabs[${maxSlabs}];
 uniform int slabCount;
 uniform float progress;
 uniform sampler2D grain;
 varying vec2 uv0;
 varying vec3 pos;
 void main(){
   #if defined(CLEAVE) || defined(MORTAR) || defined(FUSE) || defined(CLAW) || defined(VENOM) || defined(SPIT) || defined(BURN) || defined(KICK)
   if(slabCount>0){
     bool supported=false;
     for(int i=0;i<slabCount;i++){
       if(all(lessThanEqual(abs(pos.xz-slabs[i].xy),slabs[i].zw)))supported=true;
     }
     if(!supported)discard;
   }
   #endif
   vec3 tint=region==8.?vec3(.14,.81,1.):vec3(1.,.26,.012);
   float r=length(uv0);
   #ifdef CLEAVE
    float angle=abs(atan(uv0.x,-uv0.y));
    float rim=smoothstep(.945,.99,r);
    float edge=smoothstep(.86,.92,angle);
    float tooth=step(.51,cos(angle*34.))*smoothstep(.77,.94,r);
    float line=max(edge,max(rim,tooth));
    float closing=1.-smoothstep(.026,.08,abs(angle-.93*(1.-progress)));
    closing*=smoothstep(.18,.48,r);
    float urgent=smoothstep(.57,.96,progress);
    vec3 base=mix(vec3(.64,.008,.18),vec3(1.,.028,.009),urgent);
    vec3 ink=mix(base,vec3(1.,.49,.16),line);
    gl_FragColor=vec4(mix(ink,vec3(.64,1.,1.),closing),max(.25+.11*urgent+.61*line,closing));
   #endif
   #ifdef CLAW
    vec2 q=uv0;
    float width=.062*(1.-smoothstep(.15,.83,abs(q.y)));
    #ifdef REAVER
    // Paired inward-facing hooks echo the Reaver's blades.
    float cuts=abs(abs(q.x)-.36+.46*q.y*q.y);
    width*=1.6;
    #else
    float hook=q.x+.21*q.y+.18*q.y*q.y;
    float cuts=abs(hook-.29*clamp(floor(hook/.29+.5),-1.,1.));
    #endif
    float slash=(1.-smoothstep(width*.33,width+.008,cuts))*(1.-smoothstep(.53,.81,abs(q.y)));
    float ring=smoothstep(.88,.96,r);
    float rim=(1.-smoothstep(width+.008,width+.029,cuts))*(1.-smoothstep(.59,.86,abs(q.y)));
    float hot=smoothstep(.72,.97,progress);
    float rake=smoothstep(-.05,.05,q.y+1.6*progress-.8);
    vec3 cut=mix(vec3(.88,.012,.09),vec3(1.,.31+.46*hot,.045+.25*hot),rake);
    vec3 ink=mix(vec3(.06,.001,.012),cut,slash);
    ink=mix(ink,vec3(1.,.015+.21*hot,.029),ring);
    #ifdef REAVER
    ink=mix(ink,mix(vec3(.64,.025,1.),vec3(1.,.11,.42),hot),max(ring,slash));
    #endif
    ink=mix(ink,vec3(1.,.79,.44),smoothstep(.97,1.,r));
    // Keep the centre readable even over a bright jump crest. Twelve
    // teeth light in pairs from the far end to the attacking edge.
    float angle=abs(atan(q.x,q.y));
    float stepId=angle*1.9098593;
    float gap=abs(fract(stepId)-.5);
    float sector=1.-smoothstep(.42,.485,gap);
    float track=smoothstep(.725,.765,r)*(1.-smoothstep(.849,.878,r))*sector;
    float fill=smoothstep(-.075,.075,6.*progress-stepId);
    vec3 coal=vec3(.055,.007,.035);
    vec3 flare=vec3(1.,.51+.43*hot,.23+.61*hot);
    vec3 teeth=mix(ink*.24+vec3(.18,.026,.13),flare,fill);
    float edge=1.-smoothstep(.004,.033,abs(r-.699));
    ink=mix(ink,coal,edge);
    ink=mix(ink,teeth,track);
    float shade=trim>.0?.78:.27;
    gl_FragColor=vec4(ink,max(shade+(.76+.22*hot)*(1.-shade)*rim,max(max(.96*ring,track),edge)));
   #endif
   #ifdef MORTAR
    float a=atan(uv0.y,uv0.x)*.15915494+.5;
    float sector=abs(fract(a*16.)-.5)*2.;
    float lit=step(progress,(floor(a*16.)+.5)/16.);
    float hot=smoothstep(.51,.89,progress);
    float glow=pow(.5+.5*cos(24.*progress),3.);
    vec3 coal=mix(vec3(.69,.06,.008),vec3(.98,.01,.004),hot);
    vec3 sun=vec3(1.,.74,.22);
    if(lift>.001){
      float tooth=1.-smoothstep(.78,.93,lift+.92*sector);
      float edge=1.-smoothstep(.04,.12,abs(lift+.92*sector-.76));
      gl_FragColor=vec4(mix(coal,sun,edge),tooth*(.48+.38*hot)+edge*.78);
    }else{
      float outer=smoothstep(.95,.97,r);
      float tick=smoothstep(.78,.82,r)*(1.-smoothstep(.9,.93,r))*(1.-smoothstep(.72,.8,sector));
      float arc=1.-smoothstep(.014,.028,abs(r-.27));
      float crosshair=(1.-smoothstep(.017,.029,min(abs(uv0.x),abs(uv0.y))))*(1.-smoothstep(.37,.45,r));
      float mark=max(arc,crosshair);
      float line=max(outer,max(mark,tick*lit));
      gl_FragColor=vec4(mix(coal,sun,line),max(.17+.14*hot+.13*glow,max(.58*tick,.93*line)));
    }
   #endif
   vec3 f=texture2D(grain,pos.xz*.147+clock*vec2(.045,-.06)).rgb;
   #ifdef KICK
    float a=atan(uv0.y,uv0.x);
    float front=.08+.84*progress*(2.-progress);
    float d=r-front+.087*(f.r-.5);
    float shock=1.-smoothstep(.0,.034,abs(d));
    float trailing=1.-smoothstep(.0,.013,abs(d+.082));
    float sparks=pow(max(0.,cos(37.*a+2.*sin(13.*a))),8.);
    float streak=(.22+sparks)*smoothstep(-.46,0.,d)*(1.-smoothstep(.0,.12,d));
    float ash=1.-smoothstep(.09,.38,r+.13*(f.g-.5));
    float heat=shock+.62*trailing+streak+ash*f.r*(1.-progress);
    vec3 flame=mix(vec3(.12,.018,.004),vec3(1.,.23,.015),smoothstep(.02,.38,heat));
    flame=mix(flame,vec3(1.,.93,.55),smoothstep(.62,1.3,heat));
    gl_FragColor=vec4(flame,min(1.,heat+.83*ash)*(1.-smoothstep(.23,1.,progress)));
    #ifdef BREAKER
      float crest=d+.021*sin(a*13.+progress*9.)+.012*sin(a*41.);
      float spray=1.-smoothstep(.002,.047,abs(crest));
      float foam=spray*(.48+.52*smoothstep(.22,.6,f.g))+.44*trailing;
      float wake=.29*smoothstep(-.24,0.,crest)*(1.-smoothstep(.0,.08,crest));
      vec3 surf=mix(vec3(.02,.49,.79),vec3(.76,1.,.98),foam);
      gl_FragColor=vec4(surf,min(.84,foam+wake)*(1.-smoothstep(.37,1.,progress)));
    #endif
    if(progress<0.){
      float remaining=-progress-1.;
      float rim=1.-smoothstep(.0,.015,abs(r-.97));
      float sectors=smoothstep(.72,.93,cos(12.*a));
      float aim=1.-smoothstep(.0,.016,abs(r-.12-.69*remaining));
      float crosshair=(1.-smoothstep(.0,.016,min(abs(uv0.x),abs(uv0.y))))*(1.-smoothstep(.12,.23,r));
      gl_FragColor=vec4(1.,.75,.21,min(1.,rim+crosshair+aim*(.26+.74*sectors)+sectors*smoothstep(.89,.97,r)*.6));
    }
   #endif
   #ifdef CHARGE
    float x=abs(uv0.x)*2.;
    float edge=smoothstep(.939,.978,x);
    // Paired horns on either side of the centre point. The moving
    // pattern follows the floor even when the shoulders crest a hill.
    float cell=uv0.y*.24+clock*2.35;
    float aa=clamp(fwidth(cell),.01,.12);
    float tip=1.-smoothstep(.25,.79,x);
    float r0=abs(fract(cell-.43*x)-.32);
    float chevron=(1.-smoothstep(.064*tip,.064*tip+aa,r0))*tip;
    float arc=abs(fract(cell-.17-.48*x*x)-.36);
    float tine=smoothstep(.16,.33,x)*(1.-smoothstep(.75,.91,x));
    float horn=(1.-smoothstep(.056*(1.-x),.056*(1.-x)+aa,arc))*tine;
    float fade=smoothstep(.0,.48,uv0.y);
    float tick=smoothstep(.4,.68,cos(uv0.y*6.28-x*3.))*smoothstep(.78,.89,x);
    float hot=max(max(tick,horn),max(edge,chevron));
    vec3 base=mix(vec3(.29,.006,.04),vec3(.69,.005,.009),progress);
    float gold=max(edge,max(horn*.75,chevron*progress*.56));
    vec3 ink=mix(vec3(1.,.12,.012),vec3(1.,.91,.54),gold);
    gl_FragColor=vec4(mix(base,ink,hot),(.27+.67*hot)*fade);
   #endif
   #ifdef SHOCK
    float lightning=pow(1.-abs(uv0.y-.54+(f.g-.5)*.81),8.);
    gl_FragColor=vec4(tint+lightning,.21+f.g*.56+lightning);
   #endif
   #ifdef WARN
    float stripes=sin(atan(uv0.y,uv0.x)*18.-clock*4.);
    float edge=smoothstep(.957,.985,r);
    gl_FragColor=vec4(tint+.74*edge+.23,.44+.5*edge+.33*stripes);
   #endif
   #ifdef FUSE
    gl_FragColor=vec4(1.,.88,.5,.88);
   #endif
   #ifdef BURN
    float a=atan(uv0.y,uv0.x);
    float spoke=pow(max(0.,cos(12.*a)),5.);
    float rays=1.-smoothstep(.02,.05,abs(r-.51-.23*spoke));
    float edge=smoothstep(.946,.97,r);
    float rim=1.-smoothstep(.012,.036,abs(r-.39));
    float teeth=step(.51,cos(48.*a)) * smoothstep(.83,.88,r);
    float timer=1.-smoothstep(.014,.04,abs(r+progress*.73));
    float glyph=max(max(edge,teeth),max(rays,rim));
    vec3 hot=region==8.?vec3(.17,.79,1.):vec3(1.,.09,.025);
    vec3 warm=region==8.?vec3(.8,1.,1.):vec3(1.,.69,.13);
    if(progress<0.){
      vec3 ink=mix(vec3(.09,.004,.03),hot,glyph);
      ink=mix(ink,warm,max(timer,edge*.76+rim*.46));
      gl_FragColor=vec4(ink,.55+.44*max(glyph,timer));
    }else{
      float ripple=sin(21.*r-clock*10.+f.r*7.+sin(a*8.)*.61);
      float lava=smoothstep(.23,.94,ripple)*f.g;
      vec3 ink=mix(hot*.37,hot,clamp(f.g+.24*ripple,0.,1.));
      ink=mix(ink,warm,max(lava,glyph*.71));
      gl_FragColor=vec4(ink+max(0.,1.-progress*4.)*.52,.91);
    }
    if(lift>.001){
      float phase=clamp(1.+progress/1.3,0.,1.);
      float tooth=abs(fract(a*3.8197186+.5)-.5);
      if(progress<0.){
        float rise=phase*.67+.23;
        float chevron=abs(lift-rise+tooth*1.72);
        float stroke=1.-smoothstep(.028,.074,chevron);
        float spike=1.-smoothstep(.021,.055,tooth+lift*.035);
        float alpha=max(spike*.72,stroke)*(1.-smoothstep(rise,rise+.035,lift));
        gl_FragColor=vec4(mix(hot,warm,stroke*phase),alpha);
      }else{
        vec2 st=vec2(a*1.27,lift*.38-clock*1.67);
        vec3 noise=texture2D(grain,st+f.r*.07).rgb;
        float flare=.13+.33*spoke+.28*sin(a*37.+noise.g*6.+clock*3.)+.35*noise.r;
        float flame=1.-smoothstep(flare-.31,flare,lift);
        float alpha=flame*(1.-smoothstep(.04,.87,lift))*(1.-smoothstep(.89,1.25,progress));
        gl_FragColor=vec4(mix(hot,warm,flame*noise.g+.17),alpha);
      }
    }
   #endif
   #ifdef SPIT
    float a=atan(uv0.y,uv0.x);
    float dots=step(.24,cos(18.*a+clock*2.));
    float fangs=smoothstep(.57,.98,cos(3.*a+1.57));
    float lip=smoothstep(.905,.96,r);
    float tick=1.-smoothstep(.021,.055,abs(r-1.+progress));
    float rune=smoothstep(.28,.65,r)*fangs*(1.-smoothstep(.64,.74,r));
    float mask=max(max(lip,dots*smoothstep(.79,.88,r)),max(tick,rune));
    gl_FragColor=vec4(mix(vec3(.028,.07,.009),vec3(.54+tick*.42,1.,.04),mask),.21+.76*mask);
   #endif
   #ifdef VENOM
    float bubbles=(1.-smoothstep(.0,.02,abs(f.g+f.r*.3-.83)));
    float edge=smoothstep(.83,.94,r+.11*(f.r-.5));
    vec3 poison=mix(vec3(.12,.49,.032),vec3(.61,1.,.017),clamp(edge+bubbles+f.g*.49,0.,1.));
    gl_FragColor=vec4(poison,(.59+.33*f.g)*(1.-smoothstep(.89,.98,r+.124*(f.r-.5))));
   #endif
 }`
  function effect(kind, geometry, extra) {
    const m = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms: {
          ...shared,
          terrainCount,
          bounds: { value: bounds },
          slopes: { value: slopes },
          slabs: { value: [] },
          slabCount: { value: 0 },
          progress: { value: 0 },
          trim: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        defines: { [kind]: 1, ...extra },
        vertexShader,
        fragmentShader,
      }),
    )
    m.material.forceSinglePass = true
    if (kind !== 'SHOCK') m.rotation.x = -Math.PI * 0.5
    m.frustumCulled = false
    return m
  }
  // The final radial strip rises vertically at the damage boundary.
  const vent = new T.RingGeometry(0.001, 1, 144, 17)
  const rim = vent.attributes.position
  for (let i = rim.count - 145; i < rim.count; i++) {
    rim.setXYZ(i - 145, rim.getX(i), rim.getY(i), 0)
    rim.setZ(i, 1)
  }
  const claws = new T.RingGeometry(0.002, 1, 96, 10)
  const points = claws.attributes.position
  // Extend only the last strip into a shallow crown. The outer
  // silhouette is the actual damage radius even at grazing angles.
  for (let i = 0; i <= 96; i++) {
    const k = points.count - 97 + i
    points.setZ(k, i % 8 === 0 ? 0.245 : i % 4 === 0 ? 0.12 : 0.009)
  }
  return {
    setTerrain,
    sickleArt: effect('CLEAVE', new T.RingGeometry(0.001, 1, 44, 8, -Math.PI / 2 - halfArc, halfArc * 2)),
    clawArt: effect('CLAW', claws),
    hookArt: effect('CLAW', claws, { REAVER: 1 }),
    mortarArt: effect('MORTAR', vent),
    fuseArt: effect('FUSE', new T.RingGeometry(0.91, 1, 72, 2)),
    chargeArt: effect('CHARGE', new T.PlaneGeometry(1, 1, 6, 56)),
    pulseArt: effect('WARN', new T.RingGeometry(0.88, 1, 192, 3)),
    waveArt: effect('SHOCK', new T.CylinderGeometry(1, 1, 0.65, 224, 1, true)),
    ventArt: effect('BURN', vent),
    kickArt: effect('KICK', new T.RingGeometry(0.001, 1, 80, 10)),
    breakerArt: effect('KICK', new T.RingGeometry(0.001, 1, 80, 10), { BREAKER: 1 }),
    venomArt: effect('VENOM', new T.RingGeometry(0.001, 1, 48, 9)),
    spitArt: effect('SPIT', new T.RingGeometry(0.001, 1, 60, 8)),
  }
}
