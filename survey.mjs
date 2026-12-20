import { writeStereo } from './stereo-wav.mjs'
import { chromium } from 'playwright-core'
import { spawnSync } from 'node:child_process'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  plugins: [
    {
      name: 'atlas',
      transform(src, id) {
        if (id.endsWith('/forge.js'))
          return src.replace(/const far\s*=\s*distance/, 'const far=!window.forceFull && distance')
        if (id.endsWith('/finish.js'))
          return src
            .replace(/canReuse\s*&&/, '!window.forceMirror && canReuse &&')
            .replace('const shared = {', 'const shared = {causticTest:{value:true},')
            .replace(
              'float caustics(vec2 uv){',
              'uniform bool causticTest; float caustics(vec2 uv){ if(!causticTest)return 0.;',
            )
        if (id.endsWith('/main.js'))
          return (
            src.replace('camera.rotation.set(input.pitch + pose.pitch, input.yaw, pose.roll, \'YXZ\')',match=>match+';window.oldCamera?.()') +
            `
// Legacy capture scripts also drive a scalar for the old random shake.
let shake = 0
window.impactTest=(n,live=false,shell=false)=>{
 if(!n){
  if(shell){
    // Trace an unobstructed 120 mm core through each open barrel.
    // Test only the front assembly, independent of the loader pose.
    const bore=weapons[1].userData.hinge.children[0].clone(false)
    bore.position.set(0,0,0)
    bore.updateMatrixWorld()
    for(const s of [-1,1])for(let i=0;i<9;i++){
      const a=i*Math.PI/4,r=i===8?0:.06
      const ray=new T.Raycaster(V(s*.127+r*cos(a),.033+r*sin(a),0),V(0,0,-1),0,1.61)
      if(ray.intersectObject(bore,false).length)throw Error('obstructed Bonebreaker chamber '+s+' '+i)
    }
  }
  load(0)
  mode='freeze'
  g=game(0,world,event,()=>.5)
  g.wave=6
  g.p.set(0,1.65,7)
  if(shell)g.weapon=1
  input.yaw=0;input.pitch=-.079
  g.enemies.push({m:V(0,1.084,1),type:0,size:.78,hp:48,age:1,phase:2,stride:0,gait:0,timer:1,flash:0,tell:0,strike:0,wind:0,charge:0,frozen:4})
  if(live){
    g.enemies[0].frozen=0
    g.enemies[0].m.z=-3
    g.enemies[0].swipeSide=1
  }
  window.impactFrame=0
 }
 while(window.impactFrame<n){
  g.step(1/120,{yaw:0,pitch:-.079,x:0,z:0,tap:(shell?[0]:live?[32,78]:[0,36]).includes(window.impactFrame++)})
 }
 expiry=0
 render(live?1/120:.017,g.time)
 return {hp:g.enemies[0]?.hp,kills:g.kills,fall:falling.size}
}
window.choirView=(x,y,z,yaw,pitch,stage=0,turned=false)=>{
 if(!window.choirReady){
  load(stage)
  mode='freeze'
  g=game(stage,world,event,()=>.5)
  g.wave=6
  window.choirReady=true
 }
 g.p.set(x*g.scale,y,z*g.scale)
 if(g.mill){
   g.mill.turned=[turned?-1:null,null]
   g.mill.upper=true
   g.mill.order=turned?[0,1,2,3]:[0,1,2]
 }
 input.yaw=yaw
 input.pitch=pitch
 expiry=0
 render(.04,.5)
}
window.weaponStudy=(slot,frames,fire=frames<=4)=>{
 if(slot===0&&!frames){
   load(9)
   mode='freeze'
   g=game(9,{...world,monsters:[]},event,()=>.5)
 }
 g.weapon=slot
 if(window.surgeStudy!==undefined)g.overdrive=window.surgeStudy
 if(window.relicStudy)g.journey.secrets=960
 input.yaw=0
 input.pitch=0
 input.x=input.z=0
 if(!frames){
   recoil=shake=0
   g.cool=0
   g.cycling=false
   muzzle.reset()
   render(.25,0)
 }
 for(let i=0;i<frames;i++){
   g.step(1/120,{x:0,z:0,pitch:0,yaw:0,shoot:i===0&&fire})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   muzzle.update(1/120,gun,slot)
 }
 expiry=0
 if(window.turnTest){
   weaponSwayX=window.turnTest*.105
   weaponSwayY=-.063
   input.x=window.turnTest
   g.ground=true
   g.vel.x=12
   g.time=0
   recoil=[1.08,1,.32,.94][slot]
 }
 render(0,.3)
 const H=270,W=Math.round(H*view.aspect)
 const target=new T.WebGLRenderTarget(W,H)
 const bytes=new Uint8Array(W*H*4)
 const clearAlpha=renderer.getClearAlpha(),prior=renderer.getRenderTarget()
 renderer.setClearAlpha(0)
 renderer.setRenderTarget(target)
 renderer.clear()
 // Measure the opaque model alone. Randomized muzzle-flash sprites and
 // halos are transient light, and can write alpha into the silhouette.
 const lights=[]
 gunScene.traverseVisible(o=>{if(o.material?.transparent)lights.push(o)})
 for(const o of lights)o.visible=false
 renderer.render(gunScene,view)
 for(const o of lights)o.visible=true
 renderer.readRenderTargetPixels(target,0,0,W,H,bytes)
 renderer.setRenderTarget(prior)
 renderer.setClearAlpha(clearAlpha)
 target.dispose()
 let total=0,right=0,inSight=0,far=0,hot=0,steel=0,cool=0
 for(let i=0;i<W*H;i++)if(bytes[i*4+3]>192){
   total++
   const r=bytes[i*4],g=bytes[i*4+1],b=bytes[i*4+2]
   if(r>225&&g>135&&b<g*.73)hot++
   if(Math.max(r,g,b)<105)steel++
   if(b>r*1.35&&b>132)cool++
   const x=i%W,y=Math.floor(i/W)
   if(x>=W/2&&y<H/2)right++
   if(x>=W*.8)far++
   if(Math.hypot(x-W/2,y-H/2)<H*.035)inSight++
 }
 const tip=new T.Vector3(0,0,-1.62).applyQuaternion(gun.quaternion).add(gun.position).project(view)
 return {right:+(400*right/W/H).toFixed(1),coverage:+(100*total/W/H).toFixed(1),tipX:+(50+50*tip.x).toFixed(1),inSight,far,hot:hot/total,steel:steel/total,cool:cool/total}
}
window.bolts=()=>g.shots.map(b=>[b.type,b.m.toArray()])
window.star=(n,volley)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:4,crowned:!!volley})
 g.p.set(228,12.05,131)
 input.yaw=-.48
 input.pitch=-.04
 input.x=0
 g.weapon=3
 render(.25,0)
 if(volley){
   g.dash=1.28
   for(const side of [-1,0,1]){
     const start=g.p.clone().add(V(12+side*3.4,side*1.6,-21+side*1.2))
     g.shots.push({m:start,dir:g.p.clone().sub(start).normalize().multiplyScalar(15),type:1,life:5,power:11})
   }
 }
 for(let i=0;i<n;i++){
   g.step(1/120,{yaw:-.48,pitch:-.04,x:0,z:0,tap:i===1,airburst:i===59})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   hit-=1/120
   muzzle.update(1/120,gun,3)
   blast.update(1/120)
   stepParticles(1/120)
 }
 if(n===51)input.yaw=-.73
 if(n===56){input.yaw=-.73;g.weapon=1}
 if(n===55)input.yaw+=Math.PI
 if(!volley||n<60)expiry=0
 render(0,g.time)
 return [g.shots.filter(b=>b.type<0).length,g.ammo[3],g.kills,g.dash,g.shots.find(b=>b.type<0)?.intercepts]
}
window.supplies=(distance,collect=false,combat=false,salvage=false)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.p.set(-228,1.65,109+distance)
 input.yaw=0
 input.pitch=-.1
 g.time=.93
 g.hp=82
 g.armor=52
 g.ammo=[Infinity,33,197,17]
 if(salvage)g.ammo=[Infinity,1,7,0]
 g.loot.splice(0,g.loot.length,...['hp','armor','ammo'].map((type,i)=>({type,pos:new T.Vector3(-228+(collect?0:(i-1)*3),.87,109),wait:0})))
 if(salvage)g.loot.forEach((l,i)=>Object.assign(l,{type:'ammo',slot:i+1,drop:true}))
 if(combat){
   g=game(9,world,event,()=>.5)
   g.p.set(-228,1.65,109+distance)
   if(distance<2)g.armor=75
   g.loot.splice(0,g.loot.length,...['hp','armor','ammo'].map((type,i)=>({type,pos:new T.Vector3(-228+(i-1)*4,.87,109),wait:0})))
   for(let i=0;i<165;i++){
     g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
     stepParticles(1/120)
   }
   if(g.enemies.length<3)throw Error('no patrol')
   if(distance<2&&g.loot[1].wait>0)throw Error('shield already collected')
 }
 g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 render(.25,g.time)
 return [g.hp,g.armor,...g.ammo.slice(1)]
}
window.gainSwitch=(slot,seconds)=>{
  g.time+=seconds
  g.weapon=slot
  render(.01,g.time)
}
window.rackStudy=(slot,previous,state)=>{
 g.ammo=state==='empty'?[Infinity,1,0,1]:[Infinity,36,223,18]
 g.weapon=slot;g.previousWeapon=previous
 g.journey.secrets=960
 g.journey.wards=3
 g.sparkCharge=5
 g.overdrive=16
 g.cool=.08
 g.journey.chord=2;g.journey.until=g.time+2
 if(state==='empty')g.gains={}
 render(.01,g.time)
}
window.ammoStudy=()=>{
 g.ammo=[Infinity,1,0,1]
 g.weapon=0
 for(const [x,z,slot] of [[-5.8,151.8,1],[6.9,144.6,2],[13.2,159.2,3]])
   g.loot.push({drop:true,type:'ammo',slot,pos:g.p.clone().set(x,.87,z),wait:0})
 g.journey.place(0,22,false)
}
window.ammoStatus=()=>[g.journey.detour?.slot,g.journey.bearing(0)?.name,g.journey.guidance,g.weapon,g.time]
window.magnetic=(tick)=>{
 if(!tick)window.supplies(7,false,false,true)
 while(g.time<.938+tick/120-.001){
   g.step(1/120,{yaw:0,pitch:-.1,x:0,z:-1,dash:true})
   stepParticles(1/120)
 }
 render(.01,g.time)
 return g.ammo.slice(1)
}
window.turbineFilm=(i)=>{
 if(i===0)window.tideParry(0,false)
 while(g.time<(i+54)/120-.001){
   g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
   stepParticles(1/120)
 }
 const e=g.enemies[0],player=g.p.clone()
 const side=.44*Math.cos(i*.018)
 g.p.set(e.m.x+9*Math.cos(side),e.m.y-.65,e.m.z+9*Math.sin(side))
 input.yaw=Math.PI/2-side;input.pitch=.072
 expiry=0;render(.008,g.time)
 g.p.copy(player)
 return {age:e.age,spool:!!e.spool,strike:e.strike}
}
window.turbine=(tick,dist,side)=>{
 window.tideParry(0,false)
 window.tideParry(tick,false)
 const e=g.enemies[0]
 g.p.set(e.m.x+dist*Math.cos(side),e.m.y-.65,e.m.z+dist*Math.sin(side))
 input.yaw=Math.PI/2-side;input.pitch=Math.atan2(.65,dist)
 render(.01,g.time)
 return {heat:e.tell,age:e.age,spool:!!e.spool}
}
window.tideParry=(tick,fire)=>{
 if(!tick){
  load(9);mode='freeze'
  g=game(9,{...world,monsters:world.monsters.filter(a=>a[10]&&a[5]?.tideway)},event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),pos:[-163,16.15,48]})
  input.yaw=Math.PI/2
 }
 while(g.time<tick/120-.001){
   g.step(1/120,{yaw:Math.PI/2,pitch:Math.atan2(4.29,17),x:0,z:0,shoot:fire&&Math.abs(g.time-236/120)<.002})
   stepParticles(1/120);muzzle.update(1/120,gun,0)
   recoil*=Math.exp(-.1)
   shake*=.9
 }
 const tilt=Math.min(1,Math.max(0,(tick-237)/18))
 input.pitch=Math.atan2(4.29,17)*(1-tilt)+.08*tilt
 expiry=0;render(.01,g.time)
 return {hp:g.hp,armor:g.armor,back:!!g.blades[0]?.returned,stun:g.enemies[0]?.dazed}
}
window.tideFight=(frame)=>{
 if(frame===0){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),pos:[-156,1.65,72]})
   g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
   g.journey.seen=new Set(world.tiles.keys())
   g.journey.place(-44,16,true)
 }
 while(g.time<frame/120){
   const a=g.journey.bearing(0)
   g.step(1/120,{yaw:0,pitch:0,x:Math.sin(a.angle),z:-Math.cos(a.angle),jumpTap:g.time<.01})
   stepParticles(1/120)
 }
 input.yaw=Math.min(Math.PI/2,Math.max(0,(frame-92)*.018))
 input.pitch=frame<90?.27:frame<176?-.17:.035
 expiry=0;render(.01,g.time)
 return {p:g.p.toArray(),land:g.journey.landmark,actors:g.enemies.length,hp:g.hp}
}
window.tideStudy=(i)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 const [x,y,z,yaw,pitch]=[[-156,1.65,79,0,.03],[-154,16.15,48,Math.PI/2,.01],[-204,16.15,49,Math.PI,-.02],[-234,16.15,94,-Math.PI/2,0],[-192,1.65,48,-Math.PI/2,.25]][i]
 g.p.set(x,y,z);input.yaw=yaw;input.pitch=pitch;g.time=1.28
 expiry=0;render(.01,g.time)
}
window.torrent=(weapon,ticks)=>{
 if(!ticks){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:weapon<0?[[ -229/6,95/6,3,3],[-224/6,97/6,0,3],[-234/6,96/6,0,3]]:[]},event,()=>.5)
   g.p.set(-228,1.65,116)
   input.yaw=0;input.pitch=weapon<0?-.065:-.25
   g.weapon=Math.max(0,weapon)
   g.loot.length=0
   render(.2,0)
 }
 while(g.time<ticks/120-.001){
   const dodge=weapon<=-2&&g.time>=2.36
   g.step(1/120,{yaw:0,pitch:input.pitch,x:dodge?-1:0,z:0,dash:dodge,shoot:weapon>=0&&g.time<.001})
   muzzle.update(1/120,gun,g.weapon)
   recoil*=Math.exp(-.1)
   shake*=.9
   stepParticles(1/120)
 }
 if(weapon===-2&&ticks){
   const target=g.enemies[0].m
   input.yaw=Math.atan2(g.p.x-target.x,g.p.z-target.z)
   input.pitch=-.11
 }
 expiry=0;render(0,g.time)
 return g.enemies.map(e=>e.m.toArray().map(Math.round))
}
window.waveCost=async()=>{
 const hits=world.floor.material.uniforms.contacts.value
 const samples=[[],[]]
 for(let block=0;block<8;block++){
   const active=[0,1,1,0][block%4]
   let prev
   for(let i=0;i<35;i++){
     const now=await new Promise(requestAnimationFrame)
     if(i>=5)samples[active].push(now-prev)
     prev=now
     hits.forEach((v,j)=>v.set(-232+1.5*j,111-j%2*4,active?g.time-((i+j*7)%36)/60:-10,1.25))
     render(0,now/1000)
   }
 }
 return samples.map((row,i)=>({scale,active:!!i,fps:120000/row.reduce((a,b)=>a+b),p95:row.sort((a,b)=>a-b)[114]}))
}
window.footwork=(frames,moving)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.p.set(-228,moving?1.65:13,113)
 input.yaw=0
 input.pitch=-.73
 render(.25,0)
 for(let i=0;i<frames;i++){
   g.step(1/120,{yaw:0,pitch:-.73,x:0,z:moving&&i<79?1:0})
   stepParticles(1/120)
 }
 expiry=0
 render(0,g.time)
 return world.floor.material.uniforms.wakes.value.map(w=>[g.time-w.z,w.w])
}
window.sightline=(x,z)=>{
 const start=camera.position.clone(),delta=new T.Vector3(x,2.46,z).sub(start)
 const ray=new T.Raycaster(start,delta.clone().normalize(),0,delta.length()-2.3)
 const solids=[]
 world.group.traverseVisible(obj=>{if(obj.isMesh&&!obj.material.transparent)solids.push(obj)})
 return ray.intersectObjects(solids,false).map(hit=>hit.point.toArray())
}
window.skyglassStudy=(n,s,combat=false)=>{
 load(9);mode='freeze'
 g=game(9,combat?world:{...world,monsters:[]},event,()=>.5)
 const pad=world.pads.find(a=>a.skyglass&&Math.sign(a.z+192)===s)
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[pad.x,pad.y+1.65,pad.z]})
 input.yaw=s>0?0:Math.PI
 input.pitch=n<60?.45:n<370?.075:-.12
 let jump=false
 for(let i=0;i<n;i++){
   const tap=!jump&&s*(g.p.z+192)<4.9
   if(tap)jump=true
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:-1,jump:tap})
   stepParticles(1/120)
 }
 expiry=0; render(.015,g.time);render(0,g.time)
 return {pos:g.p.toArray(),land:g.journey.landmark,actors:g.enemies.length,shield:g.journey.reflectUntil-g.time}
}
window.reboundStudy=(n,count,pearl=false,salvo=false)=>{
 window.skyglassStudy(515,1)
 if(pearl){g.journey.pearl=3;g.journey.reflectUntil=0}
 input.pitch=.04
 const deck=world.spans.find(a=>a.skyglass&&a.z< -192)
 for(const s of [-1,1])g.enemies.push({m:g.p.clone().set(138+s*3,17.4,-215),deck,type:0,age:1,size:.94,hp:48,flash:0,strike:0,timer:1,phase:0,patrol:s+2,stride:0,gait:0})
 if(salvo)g.enemies.push({...g.enemies[0],patrol:5,m:g.p.clone().set(138,17.4,-211)})
 const bolts=[]
 for(let i=0;i<count;i++){
   const offset=salvo?(i-1)*1.15:(i%2===0?1:-1)*(.93+Math.floor(i/2)*.79)
   const m=g.p.clone();m.x+=offset;m.y+=.36+i*.13;m.z-=5.4
   bolts.push({m,type:i%2?4:1,dir:g.p.clone().sub(m).normalize().multiplyScalar(15),power:9,life:5})
 }
 g.shots.push(...bolts)
 let i=0
 window.advanceVolley=(frame)=>{
   for(;i<frame;i++){
     g.step(1/120,{yaw:0,pitch:.04,x:0,z:0,dashTap:pearl&&i===0})
     stepParticles(1/120)
   }
   render(0,g.time)
   return {targets:g.enemies.length,turns:bolts.filter(b=>b.returned).length,active:g.shots.length,kills:g.kills}
 }
 return window.advanceVolley(n)
}
window.skyglassRun=async()=>{
 window.skyglassStudy(90,-1,true)
 const elapsed=[]
 let prev,jump=false,active=0,peak=0
 for(let i=0;i<241;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>60)elapsed.push(now-prev)
   prev=now
   for(let j=0;j<2;j++){
     const tap=!jump&&g.p.z>-196.9
     if(tap)jump=true
     g.step(1/120,{yaw:Math.PI,pitch:.05,x:0,z:-1,jump:tap})
   }
   peak=Math.max(peak,g.enemies.length)
   input.pitch=i>144?-.13:.04
   render(1/60,now/1000)
   if($('reflectClock').style.display==='block')active++
 }
 elapsed.sort((a,b)=>a-b)
 return {fps:180000/elapsed.reduce((a,b)=>a+b),p95:elapsed[171],scale,peak,active,hp:g.hp,pos:g.p.toArray(),land:g.journey.landmark}
}
window.passHall=async(n,combat=false)=>{
 load(9)
 mode='freeze'
 g=game(9,combat?world:{...world,monsters:[]},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[126,1.65,-164]})
 input.yaw=0
 input.pitch=.13
 let second=false
 for(let i=0;i<n;i++){
   const tap=!second&&g.p.z< -200
   if(tap)second=true
   g.step(1/120,{yaw:0,pitch:.13,x:0,z:-1,dashTap:i===2||tap})
   if(combat&&i%2===1){
     await new Promise(requestAnimationFrame)
     render(1/60,g.time)
   }
 }
 expiry=0
 render(.1,g.time);render(0,g.time)
 return {pair:g.journey.glassPairs,pos:g.p.toArray(),actors:g.enemies.length,boost:g.overdrive}
}
window.choirDial=charge=>{
 window.gateStudy(-120,-209,12,Math.PI,-.77,10)
 g.journey.restore({...g.journey.snapshot(),choir:charge})
 g.p.set(-120,14,-209)
 render(.1,g.time)
 render(0,g.time)
 return g.journey.choir
}
window.choirWalk=(frames,watch)=>{
 if(!watch){
   load(9)
   mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:10,pos:[-120,1.65,-210]})
   window.beat=0
 }
 for(let j=0;j<frames;j++){
   const i=window.beat++
   g.step(1/120,{yaw:Math.PI,pitch:.1,x:0,z:i>=98&&i<167?-1:0,dashTap:i===143})
 }
 input.yaw=Math.PI
 input.pitch=window.beat<150?-.33:.38
 if(window.beat===220) input.yaw=2.49
 render(.1,g.time)
 expiry=0
 render(0,g.time)
 return {i:window.beat,kills:g.kills,choir:g.journey.choir,spirits:g.journey.spirits.length}
}
window.railExit=async(s,frames)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[-36,13.65,-189]})
 input.yaw=-s*Math.PI/2
 input.pitch=-.11
 const elapsed=[]
 let prev
 for(let i=0;i<frames+121;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=121)elapsed.push(now-prev)
   prev=now
   for(let j=0;j<2;j++){
    if(g.journey.slingRide?.dive){
      input.pitch=-.56
      if(s<0)input.yaw=1.84
    }
    g.step(1/120,i<121?{yaw:0,pitch:0,x:0,z:0,jumpTap:i===2&&!j}:{x:0,z:-1,pitch:input.pitch,yaw:input.yaw,dashTap:i===121&&!j,jumpTap:g.journey.wind===s&&g.p.x*s>=61})
   }
   render(1/60,now/1000)
 }
 elapsed.sort((a,b)=>a-b)
 return {fps:1000*elapsed.length/elapsed.reduce((a,b)=>a+b),p95:elapsed[Math.floor(elapsed.length*.95)],actors:g.enemies.length,scale,pos:g.p.toArray(),hp:g.hp,kills:g.kills,wind:g.journey.wind}
}
window.hymnStep=(frames,pitch)=>{
 for(let i=0;i<frames;i++)g.step(1/120,{yaw:0,pitch,x:0,z:0,jumpTap:i===0&&frames===48})
 input.pitch=pitch
 render(.16,g.time);render(0,g.time)
 return g.p.toArray()
}
window.harpRun=async(frames=195)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.p.set(30,16.85,90)
 input.yaw=-Math.PI/2
 input.pitch=-.045
 const elapsed=[]
 let prev
 for(let i=0;i<frames;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)elapsed.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{x:0,z:-1,pitch:input.pitch,yaw:input.yaw})
   render(1/60,now/1000)
 }
 elapsed.sort((a,b)=>a-b)
 return {fps:1000*elapsed.length/elapsed.reduce((a,b)=>a+b),p95:elapsed[Math.floor(elapsed.length*.95)],actors:g.enemies.length,scale,x:g.p.x,notes:g.journey.strikeTimes.filter(t=>t>=0).length}
}
window.gateKeys=(codes,face=false)=>{
 mode='play'
 for(const code of codes)window.dispatchEvent(new KeyboardEvent('keydown',{code}))
 mode='freeze'
 const b=g.journey.bearing(input.yaw)
 if(face) input.yaw-=b.angle
 render(.04,.5)
 return {gate:g.journey.gate?.name,goal:b?.name,turn:!document.querySelector('#gateTurn').hidden,dist:b?.distance}
}
window.gateStudy=(x,z,y,yaw,pitch,mask,frames)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask})
 if(frames){
   g.p.set(-54,1.65,156)
   for(let i=0;i<frames;i++)g.step(1/120,{yaw,pitch,x:0,z:0})
   if(!(g.journey.mask&64))throw Error('switch still locked')
 }
 g.p.set(x,y,z)
 g.step(1/120,{yaw,pitch,x:0,z:0})
 input.yaw=yaw
 input.pitch=pitch
 render(.25,0)
 expiry=0
 render(0,.72)
}
window.coronaRun=(stage)=>{
 if(stage===0) window.gateStudy(-60,-312,10.65,-Math.PI/2,.14,63)
 for(let i=0;i<1200;i++){
  const x=stage===0?1:stage===1?0:1,z=stage===1?-1:0
  const jumpTap=stage===3&&i===0
  g.step(1/120,{yaw:0,pitch:0,x,z,jumpTap})
  if([g.ground&&g.p.x>=-45,g.p.z<-346,g.p.x>-5,g.p.x>5&&g.ground][stage])break
 }
 input.yaw=stage===0?0:-Math.PI/2
 input.pitch=-.11
 render(.25,g.time)
 return {p:g.p.toArray(),reward:!!g.journey.corona}
}
window.sealStudy=(vat,age,high)=>{
 const [x,z,y]=vat?[259,128,1.65]:high?[237,-54,10]:[258,-40,1.65]
 window.gateStudy(x,z,y,0,0,15)
 const b=vat?g.vats[4]:g.bells[4]
 const yaw=Math.atan2(x-b.x,z-b.z),pitch=Math.atan2(b.y+1-y,Math.hypot(x-b.x,z-b.z))
 if(age>=0){
   g.step(1/120,{yaw,pitch,x:0,z:0,tap:true})
   if(b.last<0)throw Error('shot missed')
   g.time=b.last+age
 }
 input.yaw=yaw-.14
 input.pitch=pitch-.08
 render(.31,g.time)
 render(0,g.time)
}
window.patrolStudy=(range)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[[0,26,0,0]]},event,()=>.5)
 const j=g.journey
 j.restore({...j.snapshot(),mask:63,clear:true})
 g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
 const e=g.enemies[0]
 e.age=1.5
 e.m.set(2.5,1.08,162-range)
 input.yaw=0
 input.pitch=0
 expiry=0
 j.guidance='Patrol'
 render(.26,0)
 return !!j.bearing(0)?.focus
}
window.pistonChase=(side,u)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:12})
 g.p.set(150+side*11,14.25,-96)
 g.weapon=1
 let run=false
 for(let i=0;i<1200;i++){
   const dx=side*(g.p.x-150)
   g.step(1/120,{yaw:side*Math.PI/2,pitch:0,x:0,z:run&&dx>-18?-1:0,jumpTap:i===95||run&&dx<-4.3&&dx>-5.2})
   stepParticles(1/120)
   const e=g.enemies.find(a=>a.deck?.flywheel&&a.type===0)
   if(e)run=true
   const leap=g.enemies.find(a=>a.vault?.gap&&a.vault.progress>=u)
   if(leap){
     input.yaw=-side*Math.PI/2
     input.pitch=-.032
     expiry=0
     render(.25,g.time)
     return {patrol:leap.patrol,player:g.p.toArray(),land:leap.vault.to.toArray(),hp:g.hp}
   }
 }
 throw Error('missed pursuit')
}
window.pistonTrial=(n)=>{
 if(!n)window.gateStudy(161,-96,14.25,Math.PI/2,-.25,12)
 for(let i=0;i<n;i++){
   const jumpTap=!g.journey.pistonAt||(g.ground&&g.p.x<=145.5&&g.p.x>144)
   g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:-1,jumpTap})
 }
 render(.26,.64)
 return {pos:g.p.toArray(),reward:g.journey.flywheels,ammo:g.ammo[3]}
}
window.mantisStudy=(n,distance,single)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-45,16.85,-5)
 for(let i=0;i<n;i++)g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
 const e=g.enemies.find(a=>a.patrol===240)
 if(single==='single')e.ports=e.volley=null
 if(single==='break'){
   const port=e.ports.find(a=>a.side>0)
   g.p.copy(e.m).addScaledVector(e.lock.clone().sub(e.m).normalize(),distance)
   const aim=port.m.clone().sub(g.p).normalize()
   g.step(1/120,{yaw:Math.atan2(-aim.x,-aim.z),pitch:Math.asin(aim.y),x:0,z:0,tap:true})
   for(let i=0;i<22;i++){
     g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
     stepParticles(1/120)
   }
 }
 g.enemies.splice(0,g.enemies.length,e)
 const dir=g.p.clone().sub(e.m).normalize()
 g.p.copy(e.m).addScaledVector(dir,distance)
 input.yaw=Math.atan2(dir.x,dir.z)
 input.pitch=-Math.asin(dir.y)
 expiry=0
 render(.12,g.time)
 const gl=renderer.getContext()
 const white=[-1,0,1].map(side=>{
   const w=Math.ceil(gl.drawingBufferHeight*(distance===5?.084:.014))
   const x=gl.drawingBufferWidth/2+side*gl.drawingBufferHeight*(distance===5?.226:.034)
   const pixels=new Uint8Array(w*w*4)
   gl.readPixels(Math.floor(x-w/2),Math.floor((gl.drawingBufferHeight-w)/2),w,w,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   let count=0
   for(let i=0;i<pixels.length;i+=4) if(pixels[i]>240&&pixels[i+1]>226&&pixels[i+2]>191)count++
   return count
 })
 return {tell:e.tell,strike:e.strike,volley:e.volley?.length,white}
}
window.bridgeDuel=(frames)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-45,16.85,-5)
 input.yaw=Math.atan2(32,-2.35)
 input.pitch=0
 for(let i=0;i<frames;i++){
   g.step(1/120,{yaw:input.yaw,pitch:0,x:0,z:0,tap:i===369})
   stepParticles(1/120)
 }
 expiry=0
 render(.1,g.time)
 const e=g.enemies.find(a=>a.patrol===240)
 return {targets:e.volley?.length,hp:e.hp,stored:g.screens.some(a=>a.until>g.time)}
}
window.shieldStudy=(side,frames,fire,wide)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 const a=g.screens.find(a=>a.b.x===side*53)
 const b=a.b
 g.p.set(47*side,16.85,b.z)
 const yaw=-side*Math.PI/2
 input.yaw=yaw
 input.pitch=0
 for(let i=0;i<3;i++)g.enemies.push({patrol:i,type:[0,1,4][i],size:.98,m:V((62+i*4)*side,16.65+i*1.5,-8+i*2.7),hp:210,age:1,dazed:15,phase:i,stride:0,gait:0,strike:0,timer:1,flash:0,charge:0,wind:0})
 g.shots.push({m:V(55*side,16.85,b.z),dir:V(-24*side,0,0),power:16,type:1,life:5})
 for(let i=0;i<frames;i++){
   g.step(1/120,{yaw,pitch:0,x:0,z:0,tap:i===fire})
   stepParticles(1/120)
 }
 if(wide){g.p.z=-2.2;input.yaw=-side*1.01}
 expiry=0
 render(.1,g.time)
 return {hp:g.hp,remaining:a.until-g.time,damage:g.enemies.map(e=>210-e.hp)}
}
window.spillFight=(frames,yaw)=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-45,1.65,-49)
 g.weapon=1
 for(let i=0;i<frames;i++){
   g.step(1/120,{yaw:Math.PI,pitch:0,x:0,z:0,jumpTap:i===2})
   stepParticles(1/120)
 }
 input.yaw=yaw
 input.pitch=-.14
 expiry=0
 render(.25,g.time)
 return {hp:g.hp,actors:g.enemies.length,boarded:g.enemies.filter(e=>e.deck?.wing&&!e.type).length,jumps:g.enemies.filter(e=>e.vault).map(e=>[e.patrol,...e.vault.to.toArray().map(x=>+x.toFixed(2))])}
}
window.spoutStudy=(frames)=>{
 if(!frames) window.gateStudy(-45,-49,1.65,Math.PI,.28,3)
 for(let i=0;i<frames;i++)g.step(1/120,{yaw:Math.PI,pitch:0,x:0,z:-1,jumpTap:i===0})
 if(frames)input.pitch=frames>80?-.33:.05
 render(.26,g.time)
 return {player:g.p.toArray(),landed:g.ground}
}
window.sluiceRam=(n,dash,flank=false,film=false)=>{
 if(!n){
  load(9)
  mode='freeze'
  window.hoofSounds=[]
  g=game(9,world,(...args)=>{
    event(...args)
    const [kind,p,slot]=args
    const id=kind==='crest'?'jet':kind,n=kind==='crest'?3:slot
    if(film&&p&&['jet','warn','stampede','buck','dash','alert'].includes(id)&&g.time>.54){
      window.hoofSounds.push({id,n:n??0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,t:g.time-64/120})
    }
  },()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:3})
  if(flank)world.monsters.forEach((_,i)=>{if(i!==45)g.journey.dead.add(i)})
  g.p.set(-185,g.groundHeight({x:-185,z:-73.6})+1.65,-73.6)
  input.yaw=-Math.PI/2
  input.pitch=-.04
  window.steps=0
 }
 while(window.steps<n){
  const peel=flank&&window.steps>=269
  g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:peel&&window.steps<339?-1:0,z:peel?0:-1,dashTap:dash&&window.steps===234})
  window.steps++
 }
 const ram=g.enemies.find(e=>e.patrol===45)
 if(flank&&ram){
  input.yaw=Math.atan2(g.p.x-ram.m.x,g.p.z-ram.m.z)
  input.pitch=-.065
 }
 expiry=0
 render(film?1/30:.06,.68)
 return {n,x:g.p.x,hp:g.hp,wind:ram?.wind,charge:ram?.charge,daze:ram?.dazed}
}
window.downstream=(frames)=>{
 if(!frames)window.gateStudy(-149,-73.6,12.45,-Math.PI/2,-.067,3)
 for(let n=0;n<frames;n++)g.step(1/120,{yaw:-Math.PI/2,pitch:0,x:0,z:-1,dashTap:n===0})
 render(.26,.64)
 return {player:g.p.toArray(),wave:g.journey.crest?.toArray()}
}
window.codexMap=()=>{
 mode='play'
 g.p.set(-264,16.15,60)
 g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 return g.journey.codex
}
window.codexStudy=(x,z,y,yaw,pitch)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:0})
 g.p.set(x,y,z)
 g.step(1/120,{yaw,pitch,x:0,z:0})
 input.yaw=yaw
 input.pitch=pitch
 g.weapon=0
 render(.25,0)
 expiry=0
 render(0,.54)
}
window.spark=(n)=>{
 if(n===0){
  load(9)
  mode='freeze'
  g.journey.restore({...g.journey.snapshot(),mask:3})
  g.p.set(-228,1.65,120)
  g.weapon=0
  input.pitch=.04
  input.yaw=.03
  render(.25,0)
  for(let i=0;i<60;i++)g.step(1/120,{x:0,z:0,pitch:.04,yaw:.03})
  g.enemies.slice(0,4).forEach((e,i)=>{
    e.m.copy(g.p).addScaledVector(g.aim,9+i*4)
    e.dazed=8
    e.hp=220
  })
 }
 for(let i=0;i<n;i++){
   g.step(1/120,{x:0,z:0,pitch:.04,yaw:.03,shoot:n>=40,airburst:n===9&&i===0})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   hit-=1/120
   muzzle.update(1/120,gun,0)
   stepParticles(1/120)
 }
 expiry=0
 render(0,g.time)
 return [g.sparkCharge,g.kills,g.enemies.length]
}
window.fluxPressure=async active=>{
 await window.horde(0,false)
 g.weapon=2
 for(let i=0;i<80;i++)g.step(1/120,input)
 const targets=g.enemies.filter(e=>e.m.z<g.p.z && e.m.distanceTo(g.p)<28)
 const neighbors=e=>targets.filter(a=>a.m.distanceTo(e.m)<8).length
 const target=targets.sort((a,b)=>neighbors(b)-neighbors(a))[0]
 const d=target.m.clone().sub(g.p).normalize()
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=Math.asin(d.y)
 const times=[]
 let prev,links=0,caught=0
 const start=g.enemies.length
 for(let i=0;i<153;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)times.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{...input,airburst:active&&i===30&&j===0})
   if(g.flux){
     links=Math.max(links,g.flux.links.length)
     caught=Math.max(caught,g.flux.charge)
   }
   stepParticles(1/60)
   render(1/60,now/1000)
 }
 times.sort((a,b)=>a-b)
 return {active,start,fps:times.length*1000/times.reduce((a,b)=>a+b),p95:times[116],links,caught,kills:g.kills,hp:g.hp}
}
window.shatterStudy=()=>{
 const e=g.enemies[0],d=e.fan[2].m.clone().sub(g.p).normalize()
 const yaw=Math.atan2(-d.x,-d.z),pitch=Math.asin(d.y)
 for(let i=0;i<16;i++){
    g.step(1/120,{x:0,z:0,pitch,yaw,tap:i===0})
    stepParticles(1/120)
 }
 render(.06,g.time)
 return {hp:e.hp,shots:g.shots.length}
}
window.oracleStudy=(stage)=>{
 if(stage===0){
   window.gateStudy(0,156,1.65,0,.32,0)
   g.enemies.push({patrol:33,type:4,size:.96,m:V(0,3.44,150),hp:95,age:1,phase:0,stride:0,gait:0,strike:0,timer:.68,flash:0,charge:0,wind:0})
 }
 for(let i=0;i<[0,36,37,22,18][stage];i++){
   g.step(1/120,{yaw:0,pitch:.23,x:stage===3?1:0,z:0})
   stepParticles(1/120)
 }
 const e=g.enemies[0]
 input.yaw=Math.atan2(g.p.x-e.m.x,g.p.z-e.m.z)
 input.pitch=Math.atan2(e.m.y-g.p.y+.35,Math.hypot(g.p.x-e.m.x,g.p.z-e.m.z))
 render(0,g.time)
 return {shots:g.shots.length,charge:e.fan?.length,hp:g.hp,x:g.p.x}
}
window.fluxDemo=(frame)=>{
 if(frame===0){
   window.gateStudy(0,156,1.65,0,0,0)
   g.weapon=2
   for(const [i,[x,z]] of [[0,142],[-6,142],[5,140],[3.6,146],[-3,137],[-7,138],[1,135],[-4.8,146]].entries()){
     g.enemies.push({patrol:i,type:i%5,size:.98,m:V(x,1.65,z),hp:210,age:1,dazed:4,phase:i,stride:0,gait:0,strike:0,timer:1,flash:0,charge:0,wind:0})
   }
   render(.25,0)
 }
 for(let i=0;i<frame;i++){
   if(g.flux && [37,73,109,145].includes(Math.round(g.time*120))){
     const q=g.flux.charge
     g.shots.push({m:g.flux.m.clone().add(V(q%2?-3:3,1,1)),type:1,dir:V(0,0,5),radius:0,life:2,power:1})
   }
   g.step(1/120,{yaw:0,pitch:0,x:0,z:0,airburst:!g.flux && g.time<.05})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   hit-=1/120
   muzzle.update(1/120,gun,2)
   stepParticles(1/120)
 }
 input.yaw=.12
 input.pitch=-.068
 render(0,g.time)
 return {ammo:g.ammo[2],pulse:g.flux?.pulse,charge:g.flux?.charge,links:g.flux?.links.length,health:g.enemies.map(e=>e.hp)}
}
window.volt=(frames,ammo,boost)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-228,1.65,120)
 g.weapon=2
 g.ammo[2]=ammo
 g.overdrive=boost?10:0
 input.pitch=.04
 input.yaw=.03
 input.x=0
 render(.25,0)
 for(let i=0;i<frames;i++){
  g.step(1/120,{x:0,z:0,pitch:.04,yaw:.03,shoot:i>=20 && g.ammo[2]>0})
  recoil*=Math.exp(-12/120)
  shake*=Math.exp(-15/120)
  hit-=1/120
  muzzle.update(1/120,gun,2)
  stepParticles(1/120)
 }
 expiry=0
 render(0,g.time)
 return [g.ammo[2],g.cool]
}
window.range=(frame,boost)=>{
 if(frame<0){
  load(9)
  mode='freeze'
  g.journey.restore({...g.journey.snapshot(),mask:3})
  g.p.set(-228,1.65,120)
  g.weapon=1
  g.overdrive=boost?10:0
  input.pitch=.04
  input.yaw=.03
  render(.25,0)
  for(let i=0;i<96;i++)g.step(1/120,{x:0,z:0,pitch:.04,yaw:.03})
  expiry=0
  render(.25,g.time)
 }else{
  for(let i=0;i<frame;i++){
   g.step(1/120,{x:0,z:0,pitch:.04,yaw:.03,shoot:i===0&&g.ammo[1]===26})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   hit-=1/120
   muzzle.update(1/120,gun,1)
  }
  render(0,g.time)
 }
 return [g.cool,g.ammo[1],g.enemies.length]
}
window.wet=(force)=>{
 load(9)
 mode='freeze'
 window.forceMirror=true
 g.p.set(-176,1.65,168)
 g.journey.step(()=>{},()=>false)
 expiry=0
 input.pitch=-.13
 input.yaw=.05
 render(.31,5)
 renderer.info.autoReset=false
 renderer.info.reset()
 window.forceMirror=force
 g.p.x+=.23
 input.yaw=.062
 render(1/60,5+1/60)
 renderer.info.autoReset=true
 return renderer.info.render.triangles
}
window.canticle=()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(0,8.25,-187)
 for(let n=0;n<460;n++)g.step(1/120,{x:n>90?-1:0,z:0,pitch:0,yaw:0})
 if(!(g.journey.silence>g.time))throw Error('missed organ')
 input.pitch=-.22
 input.yaw=-1.24
 render(.31,g.time)
 return g.enemies.some(e=>e.keeper)&&!g.enemies.some(e=>e.ward)
}
window.wardBench=async()=>{
 window.lantern(0,-179,false)
 const gl=renderer.getContext()
 const gpu=gl.getExtension('WEBGL_debug_renderer_info')
 renderer.info.autoReset=false
 const elapsed=[]
 let prev,shielded=0,triangles=0,draws=0
 for(let i=0;i<240;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)elapsed.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{x:Math.cos(i*.04),z:0,pitch:0,yaw:0})
   if(g.enemies.some(e=>e.ward))shielded++
   renderer.info.reset()
   render(1/60,now/1000)
   triangles+=renderer.info.render.triangles
   draws+=renderer.info.render.calls
 }
 if(shielded<20)throw Error('shield benchmark missed')
 renderer.info.autoReset=true
 elapsed.sort((a,b)=>a-b)
 return {gpu:gpu&&gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL),draws:Math.round(draws/240),triangles:Math.round(triangles/240),fps:1000*elapsed.length/elapsed.reduce((a,b)=>a+b),p95:elapsed[Math.floor(elapsed.length*.95)],actors:g.enemies.length,shielded,scale}
}
window.lantern=(x,z,close)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(x,elevation(world.terrain,x,z)+1.65,z)
 for(let i=0;i<130;i++)g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
 const e=g.enemies.find(a=>a.keeper)
 if(!e)throw Error('missing Keeper at '+[x,z])
 if(close)g.p.copy(e.m).add(V(0,-.4,5))
 const target=e.m.clone()
 if(e.ward&&!close)target.lerp(e.ward.m,.45)
 const d=target.sub(g.p)
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 render(.31,g.time)
 return [e.patrol,e.ward?.type]
}
window.reefMap=()=>{
 const j=g.journey
 j.restore({...j.snapshot(),mask:1023-48,secrets:0,pearl:0})
 j.seen=new Set(world.tiles.keys())
 j.place(-53,-39,false)
 j.guidance='West pearl'
 drawMap(world,g,input.yaw)
 $('chart').hidden=false
 return j.routes().map(r=>r.name)
}
window.siege=(phase)=>{
 if(phase===0){
  load(9)
  mode='freeze'
  g.journey.restore({...g.journey.snapshot(),mask:3,dead:world.monsters.flatMap((a,i)=>a[9]?[]:[i])})
  g.p.set(-228,1.65,120)
  for(let i=0;i<120;i++)g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
 }
 const e=g.enemies.find(a=>a.battery)
 if(!e)throw Error('missing battery')
 const tick=()=>g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
 if(phase===1)for(let i=0;i<400&&e.tell<.7;i++)tick()
 if(phase===2)for(let i=0;i<200&&(!g.shells.length||g.shells[0].age<.29);i++)tick()
 if(phase===3)for(let i=0;i<55;i++)tick()
 if(phase===4)for(let i=0;i<120 && !g.damageTaken;i++)tick()
 const old=g.p.clone()
 if(phase<2)g.p.copy(e.m).add(V(phase===0?4:-2,phase===0?1.3:.3,5.6))
 const d=e.m.clone().sub(g.p)
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=phase===2?.29:phase>=3?-.34:Math.atan2(d.y+.27,Math.hypot(d.x,d.z))
 expiry=0
 render(.1,g.time)
 g.p.copy(old)
 return [e.tell,g.shells.length,g.damageTaken]
}
// Reassemble the original world-wide staircase draw from the near indices
// in QA only. Alternate runs inside one browser on the same loaded level.
window.stairBaseline=async()=>{
 const {mergeGeometries}=await import('three/addons/utils/BufferGeometryUtils.js')
 const stairs=world.group.children.filter(m=>m.name==='Meridian stair')
 if(stairs.length!==world.terrain.length||!stairs.length)throw Error('Missing stair geometry')
 const merged=mergeGeometries(stairs.map(m=>{
   const g=m.geometry.clone()
   g.setIndex(new T.BufferAttribute(g.index.array.slice(0,g.userData.nearCount),1))
   return g
 }))
 const all=new T.Mesh(merged,stone)
 world.group.add(all)
 const animate=world.animate
 world.animate=(...args)=>{
   animate(...args)
   all.visible=!!window.fullStairs
   if(all.visible)for(const m of stairs)m.visible=false
 }
 return [stairs.length,merged.index.count/3]
}
window.skiffRedraw=full=>{window.fullStairs=full;render(0,g.time)}
window.stairPixels=()=>{
 const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
 const snap=full=>{
   window.fullStairs=full
   render(0,g.time)
   const data=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   return data
 }
 window.forceMirror=true
 snap(true)
 const a=snap(true),b=snap(false),c=snap(true)
 let drift=0,pixels=0,mean=0
 for(let i=0;i<a.length;i+=4){
   const delta=x=>Math.max(Math.abs(x[i]-a[i]),Math.abs(x[i+1]-a[i+1]),Math.abs(x[i+2]-a[i+2]))
   if(delta(c)>12)drift++
   const d=delta(b)
   if(d>12)pixels++
   mean+=d
 }
 window.forceMirror=false
 window.fullStairs=false
 return [pixels,drift,+(mean/(w*h)).toFixed(3)]
}
window.skiffPerf=async(profile=false)=>{
 window.skiffRun(0)
 const times=[]
 const bins={},parts=new Map(), renderBuffer=renderer.renderBufferDirect
 if(profile)renderer.renderBufferDirect=function(cam,scene,geo,mat,obj,group){
   const before=renderer.info.render.triangles
   renderBuffer.call(this,cam,scene,geo,mat,obj,group)
   const n=renderer.info.render.triangles-before
   const tag=(renderer.getRenderTarget()?.width<=560?'R':'M')+(mat.defines?.MASONRY?'wall':mat.defines?.BEAST?'enemy':mat.defines?.GUN?'gun':'other')
   bins[tag]=(bins[tag]||0)+n
   if(n>0) {
     let a=parts.get(geo)
     if(!a){a={tag,name:obj.name,n:0,box:geo.boundingBox?.min.toArray().concat(geo.boundingBox.max.toArray()).map(Math.round)};parts.set(geo,a)}
     a.n+=n
   }
 }
 let prev,peak=0,draws=0,tris=0
 renderer.info.autoReset=false
 for(let i=1;i<=360;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>30)times.push(now-prev)
   prev=now
   renderer.info.reset()
   const state=window.skiffRun(2*i,true)
   peak=Math.max(peak,state.n)
   draws+=renderer.info.render.calls
   tris+=renderer.info.render.triangles
 }
 renderer.info.autoReset=true
 times.sort((a,b)=>a-b)
 renderer.renderBufferDirect=renderBuffer
 return {fps:1000*times.length/times.reduce((a,b)=>a+b),p95:times[Math.floor(times.length*.95)],slow:times.filter(t=>t>16.8).length,peak,draws:Math.round(draws/360),triangles:Math.round(tris/360),scale,...(profile?{bins:Object.fromEntries(Object.entries(bins).map(([k,v])=>[k,Math.round(v/360)])),top:[...parts.values()].sort((a,b)=>b.n-a.n).slice(0,10).map(a=>[a.tag,a.name,Math.round(a.n/360),a.box].join(' '))}:{})}
}
window.burstStudy=(kind,age)=>{
 if(!age){
  load(9);mode='freeze'
  window.impactTick=0
  const record=(id,...args)=>{
    if(id==='burst'&&args[1]===-1)window.impactTick=Math.round(g.time*120)
    event(id,...args)
  }
  g=game(9,{...world,monsters:[]},record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-308,10.65,-300]})
  g.weapon=3
  input.yaw=-Math.PI/2;input.pitch=0
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
  if(kind==='catch')g.shots.push({m:g.p.clone().add(V(21,1.3,1)),type:1,dir:V(-11,0,0),life:5,power:10})
 }
 while(!window.impactTick || Math.round(g.time*120)<window.impactTick+age){
   const i=Math.round(g.time*120)
   if(i>200)throw Error('Missing impact')
   g.step(1/120,{x:0,z:0,yaw:input.yaw,pitch:input.pitch,tap:i===1,airburst:kind!=='wall'&&i===(kind==='close'?10:53)})
   muzzle.update(1/120,gun,3);stepParticles(1/120);blast.update(1/120)
   shake*=.88;recoil*=.93
 }
 render(0,g.time);render(0,g.time)
 return {tick:window.impactTick,caught:!!g.interceptPoint}
}
window.skiffShot=(tick,burst=false)=>{
 if(!tick){
  load(9);mode='freeze'
  window.rocketScore=[]
  const record=(id,p,w,r,...rest)=>{
    if(p&&['fire','burst','claws','rake','airburst','inRange','hurt','hit','wash'].includes(id))
      window.rocketScore.push({t:Math.round(g.time*120)/60,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:id==='burst'&&w===-1?(rest[1]?.caught==null?'impact':'remote'):typeof r==='string'?r:undefined})
    event(id,p,w,r,...rest)
  }
  g=game(9,world,record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-316,10.65,-298]})
  g.weapon=3
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time*120<tick-.001){
   input.yaw=-2.06;input.pitch=-.162
   g.step(1/120,{x:0,z:0,yaw:input.yaw,pitch:input.pitch,tap:Math.round(g.time*120)===96,airburst:burst&&Math.round(g.time*120)===190})
   stepParticles(1/120);muzzle.update(1/120,gun,3);blast.update(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 input.yaw=-2.06+.21*T.MathUtils.smoothstep(g.time,1.08,1.47);input.pitch=-.162
 expiry=0;render(.016,g.time);render(0,g.time)
 const r=g.shots.find(b=>b.type<0)
 return {n:g.enemies.length,kills:g.kills,range:r&&g.p.distanceTo(r.m),targets:r?.targets,ahead:r?.ahead,bolts:r?.intercepts}
}
window.skiffRun=(tick,single=false)=>{
 if(!tick){
  load(9);mode='freeze'
  window.skiffScore=[]
  const record=(id,p,w,r,...rest)=>{
    if(p&&['jump','step','land','loot','claws','rake','hurt','wash','surge','ionize','draw'].includes(id))
      window.skiffScore.push({t:Math.round(g.time*120)/120,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
    event(id,p,w,r,...rest)
  }
  g=game(9,world,record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-340,10.65,-300]})
  window.jumped=false
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time*120<tick-.001){
   const jumpTap=!window.jumped&&g.p.x>=-327.85,north=g.p.x>=-294
   window.jumped ||=jumpTap
   g.step(1/120,{x:north?-1:0,z:north?0:-1,yaw:-Math.PI/2,pitch:0,jumpTap})
   stepParticles(1/120)
   hurt=Math.max(0,hurt-.014)
 }
 const blend=T.MathUtils.smoothstep(g.time,3.38,4.04)
 input.yaw=-Math.PI*.5*(1-blend)
 input.pitch=-.12-.54*T.MathUtils.smoothstep(g.time,3.8,4.29)+.56*T.MathUtils.smoothstep(g.time,4.29,4.91)
 expiry=0;render(1/60,g.time);if(!single)render(0,g.time)
 return {n:g.enemies.length,at:g.p.toArray(),landmark:g.journey.landmark,rockets:g.ammo[3]}
}
window.blindSurge=(tick,jump)=>{
 if(!tick){
  load(9);mode='freeze'
  window.liftTime=Infinity;window.shock=0
  const record=(id,p,w,...rest)=>{
    if(id==='surgeLift')window.liftTime=g.time
    if(id==='hurt'&&w===18)window.shock+=w
    event(id,p,w,...rest)
  }
  g=game(9,world,record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-327,1.65,-288]})
  input.yaw=Math.PI/2;input.pitch=-.085
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time*120<tick-.001){
   g.step(1/120,{x:0,z:1,yaw:input.yaw,pitch:input.pitch,jumpTap:jump&&Math.round((g.time-window.liftTime)*120)===20})
   stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {cue:window.liftTime,hit:window.shock,n:g.enemies.length,at:g.p.toArray()}
}
window.rayStudy=(tick,choice)=>{
 if(!tick){
  load(9);mode='freeze'
  window.rayScore=[]
  const record=(id,p,w,r,...rest)=>{
    if(g.time<3.31&&p&&['ionize','surge','surgeLift','step','jump','land','hurt','daze','fire','hit','wash'].includes(id))
      window.rayScore.push({t:Math.round(g.time*120)/120,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
    event(id,p,w,r,...rest)
  }
  g=game(9,world,record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[choice==='near'?-309:-318,1.65,-285]})
  g.journey.dead=new Set(world.monsters.map((_,i)=>i).filter(i=>i!==595))
  input.yaw=-Math.atan2(15,3);input.pitch=-.11
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time*120<tick-.001){
   input.yaw=-Math.atan2(-303-g.p.x,3)
   input.pitch=choice==='near'?-.09:choice==='cut'?-.023:-.11-.13*T.MathUtils.smoothstep(g.time,1.53,1.85)
   g.step(1/120,{x:0,z:0,yaw:input.yaw,pitch:input.pitch,jumpTap:choice==='jump'&&Math.round(g.time*120)===261,shoot:choice==='cut'&&g.time>1&&g.time<1.46})
   stepParticles(1/120);muzzle.update(1/120,gun,0)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(0,g.time);render(0,g.time)
 const e=g.enemies[0]
 return {damage:g.damageTaken,charge:e?.tell,radius:e?.surge?.radius,stun:e?.dazed,hp:e?.hp}
}
window.runLock=(tick)=>{
 if(!tick){
  load(9);mode='freeze'
  g=game(9,world,event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-318,7.65,-229]})
  g.weapon=2
  input.yaw=0;input.pitch=-.13
  shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time*120<tick-.001){
   input.pitch=-.08-.19*Math.exp(-((g.time-1.42)**2)*2)
   g.step(1/120,{x:0,z:-1,yaw:0,pitch:input.pitch,shoot:g.time>1.3})
   stepParticles(1/120);muzzle.update(1/120,gun,2)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(0,g.time);render(0,g.time)
 return {hp:g.hp,armor:g.armor,where:g.journey.landmark,at:g.p.toArray(),active:g.enemies.length}
}
window.lockView=(x,z,pitch,yaw,mask)=>{
 load(9);mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask,pos:[x,elevation(world.terrain,x,z)+1.65,z]})
 input.pitch=pitch;input.yaw=yaw
 g.step(1/120,{x:0,z:0,pitch,yaw});g.enemies.length=0;expiry=0
 render(.31,g.time)
}
window.sirenView=(x,z,yaw,pitch)=>{
 g.p.set(x,11.65,z)
 input.yaw=yaw
 input.pitch=pitch
 render(.1,g.time)
}
window.sirenRun=(phase)=>{
 if(!phase){
  load(9)
  mode='freeze'
  g.journey.restore({...g.journey.snapshot(),mask:3,pearl:1})
  g.journey.reefHint=true
  g.p.set(-348,11.65,-186)
  g.journey.seen.add(-53-20*256)
  g.journey.guidance='East pearl'
  expiry=0
 }
 input.pitch=.01
 input.yaw=-Math.PI/2
 for(let i=0;i<300 && g.p.x<[-346,-336,-316,-296][phase];i++)g.step(1/120,{x:0,z:-1,yaw:input.yaw,pitch:0})
 render(.1,g.time)
 return [g.journey.chord,g.overdrive,g.enemies.length,g.p.toArray()]
}
window.reefFight=()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-318,1.65,-114)
 input.pitch=.05
 input.yaw=.06
 for(let i=0;i<180;i++)g.step(1/120,{yaw:.06,pitch:.05,x:0,z:0})
 expiry=0
 render(.3,g.time)
 return g.enemies.length
}
window.reefRun=async(force=true)=>{
 stone.uniforms.causticTest.value=force
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:3})
 g.p.set(-318,1.65,-106)
 input.pitch=.1
 input.yaw=.12
 const times=[]
 let prev
 for(let i=0;i<196;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>24)times.push(now-prev)
   prev=now
   for(let j=0;j<4;j++)g.step(1/120,{x:i<76?-1:0,z:i<76?0:-1,yaw:0,pitch:0})
   render(1/30,now/1000)
 }
 if(!(g.journey.pearl&1))throw Error('missed west terrace '+g.p.toArray())
 input.yaw=-1.52
 input.pitch=0
 render(.1,g.time)
 times.sort((a,b)=>a-b)
 return {fps:1000*times.length/times.reduce((a,b)=>a+b),p95:times[Math.floor(times.length*.95)],actors:g.enemies.length,health:g.hp,scale}
}
window.dialRun=(stage)=>{
 if(stage===0)window.gateStudy(-230,105,16.15,Math.PI/2,0,1)
 const x=[-247,-263,-279,-289,-298][stage]
 for(let n=0;n<360 && g.p.x>x;n++){
   const dash=stage<3 && g.p.x<x+7 && g.p.x>x+2
   g.step(1/120,{x:-1,z:0,yaw:0,pitch:0,dash,jump:g.p.x<-284.3 && g.p.x>-286})
   stepParticles(1/120)
 }
 input.yaw=stage===4?-Math.PI/2:Math.PI/2
 input.pitch=stage===4?.04:-.16
 render(.23,g.time)
 return {p:g.p.toArray(),dials:g.journey.dials,wards:g.journey.wards}
}
window.moonRun=(target)=>{
 if(!target){
   window.gateStudy(-281,120,1.65,Math.PI/2,.27,1)
   return
 }
 input.yaw=0
 input.pitch=-.22
 for(let i=0;i<360&&g.journey.wards<target;i++){
   const z=120-15*(target-2)
   g.step(1/120,{x:target===1&&g.p.x>-297?-1:0,z:target>1?-1:0,yaw:0,pitch:0,jump:target>1&&g.p.z<z-3.4&&g.p.z>z-9})
 }
 if(target===3){input.yaw=-1.24;input.pitch=-.29}
 render(.25,g.time)
 return [g.journey.wards,g.p.toArray()]
}
window.archiveStress=async(combat=false)=>{
 if(combat){
   load(9)
   mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:1})
   g.p.set(-230,16.15,105)
   input.pitch=-.065
   for(let n=0;n<118;n++)g.step(1/120,{...input,x:0,z:0})
 }
 renderer.info.autoReset=false
 const times=[]
 let prev, triangles=0, draws=0
 for(let i=0;i<200;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=20)times.push(now-prev)
   prev=now
   renderer.info.reset()
   input.yaw=1.5+.62*Math.sin(i*.05)
   if(combat){
     for(let j=0;j<2;j++)g.step(1/120,{x:-1,z:0,pitch:0,yaw:0,dash:i>48&&i<61})
     stepParticles(1/60)
   }
   render(1/60,now/1000)
   triangles+=renderer.info.render.triangles
   draws+=renderer.info.render.calls
 }
 renderer.info.autoReset=true
 times.sort((a,b)=>a-b)
 return {fps:1000*times.length/times.reduce((a,b)=>a+b),p95:times[171],triangles:triangles/200,draws:draws/200,scale,actors:g.enemies.length,hp:g.hp}
}
window.sunStress=async()=>{
  load(9)
  mode='freeze'
  input.pitch=.03
  input.yaw=0
  let triangles=0
  renderer.info.autoReset=false
  let prev
  const samples=[]
  for(let i=0;i<260;i++){
    const now=await new Promise(requestAnimationFrame)
    if(i>=30)samples.push(now-prev)
    prev=now
    for(let n=0;n<4;n++){
      const step=i*4+n
      g.step(1/120,{x:step<425?1:step<665?0:step<965?-1:0,z:step<665?-1:0,yaw:0,pitch:0,shoot:true})
    }
    renderer.info.reset()
    render(1/30,now/1000)
    triangles+=renderer.info.render.triangles
  }
  if(!g.overdrive||g.hp<=0)throw Error('Failed to reach power-up during benchmark')
  samples.sort((a,b)=>a-b)
  renderer.info.autoReset=true
  return {fps:1000*samples.length/samples.reduce((a,b)=>a+b),p95:samples[Math.floor(samples.length*.95)],actors:g.enemies.length,scale,triangles:Math.round(triangles/260)}
}
window.liftStudy=(stage)=>{
 if(stage===0){
   window.gateStudy(30,150,1.65,0,.26,0)
 }
 let lift=g.lifts[1]
 const tick=jumpTap=>g.step(1/120,{yaw:0,pitch:0,x:0,z:-1,jumpTap})
 if(stage===1)for(let i=0;i<200 && lift.h<7.5;i++)tick(false)
 if(stage===2)tick(true)
 for(let i=0;i<[0,0,85,40,130][stage];i++)tick(false)
 input.yaw=0
 input.pitch=[.26,.53,-.11,-.39,-.12][stage]
 render(.06,g.time)
 return {p:g.p.toArray(),lift:lift.h,armor:g.armor,ground:g.ground}
}
window.ride=(step)=>{
 mode='freeze'
 if(!step)load(9)
 const run=(x,z,ticks)=>{
  for(let i=0;i<ticks;i++)g.step(1/120,{x,z,yaw:0,pitch:0})
 }
 if(step===1){run(1,-1,425);run(0,-1,35)}
 if(step===2)run(0,-1,205)
 if(step===3)run(-1,0,300)
 input.yaw=step===2?Math.PI/2:0
 input.pitch=step===1?-.22:.02
 render(.25,g.time)
 if(step===3 && !g.overdrive)throw Error('missed Sunwalk from spawn at '+g.p.toArray())
 return [g.p.toArray(),g.hp,g.armor,g.overdrive]
}
window.ring=()=>{
 const bell=g.bells[5]
 const pitch=Math.atan2(bell.y-.46-g.p.y,g.p.z-bell.z)
 for(let tick=0;tick<45;tick++)g.step(1/120,{x:0,z:0,pitch,yaw:0,shoot:tick===0})
 if(!g.enemies.some(e=>e.perch&&e.dazed>0))throw Error('bell missed')
 input.yaw=0
 input.pitch=.6
 render(.33,6)
}
window.bow=(i,close)=>{
 load(9)
 $('menu').hidden=$('shade').hidden=true
 $('hud').hidden=false
 menuCast.visible=false
 mode='freeze'
 const b=world.spans[i]
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(b.x,b.h+1.65,b.z)
 if(!close)g.p.set(b.x,1.65,b.z+25)
 for(let tick=0;tick<430;tick++){
   g.step(1/120,{x:0,z:0,yaw:0,pitch:0})
   const guard=g.enemies.find(a=>a.perch)
   if(guard?.tell>.42){
     const dir=guard.m.clone().sub(g.p)
     input.yaw=Math.atan2(-dir.x,-dir.z)
     input.pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
     expiry=0
     render(.3,4)
     return guard.m.toArray()
   }
 }
 throw Error('guard did not draw')
}
window.swapStudy=(action)=>{
 controls.reset(performance.now(),input)
 if(action==='ready'){
   load(9)
   g=game(9,{...world,monsters:[]},event,()=>.5)
   g.ammo=[Infinity,4,0,1]
   g.journey.secrets=960
   g.sparkCharge=5
   g.weapon=1
   g.cool=.68
 }
 mode='play'
 if(typeof action==='number')window.dispatchEvent(new WheelEvent('wheel',{deltaY:action}))
 else if(action!=='ready'){
   window.dispatchEvent(new KeyboardEvent('keydown',{code:action}))
   window.dispatchEvent(new KeyboardEvent('keyup',{code:action}))
 }
 controls.advance(performance.now()+12,()=>{})
 mode='freeze'
 expiry=0
 render(.26,0)
 return {weapon:g.weapon,previous:g.previousWeapon,cool:g.cool,slots:[...document.querySelectorAll('.slot b')].map(b=>b.textContent)}
}
window.deckCut=(pair,delay)=>{
 load(9);mode='freeze'
 const deck=world.spans.find(b=>b.lunar===2)
 g=game(9,{...world,monsters:[]},event,()=>.5)
 const x=pair?-298:-293.1
 g.p.set(x,deck.h+1.65,109.65)
 for(let i=0;i<=(pair?1:0);i++){
   const offset=pair?(i?1.32:-1.32):0
   g.enemies.push({reaver:true,patrol:303+i,type:0,size:.94,m:V(x+offset,deck.h+1.3066,107.2),deck,age:1,phase:2,stride:0,gait:0,strike:0,timer:i*.15,flash:0,hp:82,charge:0,wind:0})
 }
 input.yaw=0;input.pitch=-.39
 for(let i=0;i<delay;i++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 expiry=0;render(.28,g.time)
 const marks=g.enemies.map(e=>actors.get(e.cut))
 if(marks.some(m=>!m))throw Error('Missing deck sweep')
 if(pair)return marks.map(m=>m.userData.progress)
 // Rasterize the actual attack in isolation from directly above. Inspect
 // both sides of the ledge, including empty space inside the attack arc.
 const m=marks[0],N=256,target=new T.WebGLRenderTarget(N,N)
 const cam=new T.OrthographicCamera(-4,4,4,-4,.1,3)
 cam.position.set(x,deck.h+2,107.2)
 cam.rotation.x=-Math.PI/2
 cam.layers.set(12)
 const prior=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),mask=m.layers.mask
 const bytes=new Uint8Array(N*N*4)
 renderer.setClearAlpha(0)
 renderer.setRenderTarget(target);renderer.clear()
 m.layers.set(12)
 renderer.render(scene,cam)
 renderer.readRenderTargetPixels(target,0,0,N,N,bytes)
 renderer.setRenderTarget(prior);renderer.setClearAlpha(alpha)
 m.layers.mask=mask
 target.dispose()
 let inside=0,outside=0
 for(let i=0;i<N*N;i++)if(bytes[i*4+3]>16){
   const u=x+((i%N+.5)/N-.5)*8,v=107.2+(.5-(Math.floor(i/N)+.5)/N)*8
   if(Math.abs(u-deck.x)>deck.w+.02||Math.abs(v-deck.z)>deck.d+.02)outside++
   else inside++
 }
 render(0,g.time)
 return {inside,outside}
}
window.rampCut=()=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 const x=-282,z=111,y=elevation(world.terrain,x,z)
 g.p.set(x,elevation(world.terrain,x,z+2.8)+1.65,z+2.8)
 g.enemies.push({reaver:true,patrol:303,type:0,size:.94,m:V(x,y+1.3066,z),age:1,phase:2,stride:0,gait:0,strike:0,timer:0,flash:0,hp:82,charge:0,wind:0})
 input.yaw=0;input.pitch=-.11
 for(let i=0;i<42;i++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 expiry=0;render(.28,g.time)
 const marker=actors.get(g.enemies[0].cut)
 if(!marker||marker.userData.count!==0)throw Error('missing ramp marker')
 return y+1.65-g.p.y
}
window.boltStudy=async(mode)=>{
 load(9);mode==='stress' && (renderer.info.autoReset=false)
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.p.set(-258,1.65,134)
 g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 input.yaw=0;input.pitch=0
 expiry=0
 const stress=mode==='stress'
 const count=stress?96:4
 for(let i=0;i<count;i++){
   const type=[1,2,4,5][i%4]
   const x=stress?(i%12-5.5)*1.58:(i-1.5)*2.12
   const h=stress?1.52+Math.floor(i/12)*1.19:mode==='low'?.55:2
   const z=stress?15+(i%7):6
   const dir=mode==='head'?V(-x,1.65-h,z):V(1,.06,.33)
   g.shots.push({m:V(-258+x,h,134-z),dir:dir.normalize().multiplyScalar([0,15,11,0,12,25][type]),type,power:10,life:mode==='reflect'?1:4,returned:mode==='reflect'})
 }
 g.time=1.3
 render(.23,1.3)
 if(!stress)return
 const times=[]
 let prev,calls=0,tris=0
 for(let i=0;i<165;i++){
   const t=await new Promise(requestAnimationFrame)
   g.time+=1/60
   for(const [j,b] of g.shots.entries())b.m.x=-258+(j%12-5.5)*1.58+2*Math.sin(i*.08+j*.2)
   renderer.info.reset()
   render(1/60,g.time)
   if(i>=30){times.push(t-prev);calls+=renderer.info.render.calls;tris+=renderer.info.render.triangles}
   prev=t
 }
 renderer.info.autoReset=true
 times.sort((a,b)=>a-b)
 return {fps:135000/times.reduce((a,b)=>a+b),p95:times[128],calls:calls/135,tris:tris/135,scale}
}
window.wispStudy=(frames,distance,angle)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[[0,24,1,0]]},event,()=>.5)
 input.yaw=0;input.pitch=0
 const idle={yaw:0,pitch:0,x:0,z:0}
 g.step(1/120,idle)
 const e=g.enemies[0]
 e.age=1;e.timer=.65
 for(let i=0;i<frames;i++){g.step(1/120,idle);stepParticles(1/120)}
 g.p.set(e.m.x+Math.sin(angle)*distance,distance>8?1.65:e.m.y-.47,e.m.z+Math.cos(angle)*distance)
 input.yaw=angle;input.pitch=Math.atan2(e.m.y-g.p.y,distance)
 expiry=0;render(.28,g.time)
 const gl=renderer.getContext()
 const side=distance>8?136:640
 const data=new Uint8Array(side*side*4)
 gl.readPixels(Math.floor((gl.drawingBufferWidth-side)/2),Math.floor((gl.drawingBufferHeight-side)/2),side,side,gl.RGBA,gl.UNSIGNED_BYTE,data)
 const cyan=[0,0],amber=[0,0]
 for(let i=0;i<side*side;i++){
   const x=i%side,y=Math.floor(i/side)
   if(Math.abs(x-side*.5)<side*.18||Math.abs(y-side*.57)>side*.19)continue
   const r=data[i*4],v=data[i*4+1],b=data[i*4+2],k=Number(x>side*.5)
   if(b>145&&v>85&&b-r>65)cyan[k]++
   if(r>230&&v>175&&b<140)amber[k]++
 }
 return {shots:g.shots.length,tell:e.tell,strike:e.strike,cyan,amber}
}
window.blightStudy=(frames,near=false,cut=-1)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[[0,24,2,0]]},event,()=>.5)
 input.yaw=0;input.pitch=near?-.065:-.33
 g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 const e=g.enemies[0]
 e.age=1;e.timer=.48
 if(near)g.p.z=e.m.z+5.9
 for(let i=0;i<frames;i++){
   const cmd={yaw:0,pitch:0,x:0,z:i>=62&&g.p.z<169?1:0}
   if(i===35&&cut>=0){
     g.weapon=0
     const d=e.glands[cut].m.clone().sub(g.p).normalize()
     Object.assign(cmd,{shoot:true,yaw:Math.atan2(-d.x,-d.z),pitch:Math.asin(d.y)})
   }
   g.step(1/120,cmd)
   stepParticles(1/120)
 }
 expiry=0;render(0,g.time)
 return {shots:g.shots.length,pools:g.rings.length,health:g.hp,feet:g.p.toArray(),broken:e.glands?.map(a=>a.broken)}
}
window.gapPack=(ticks)=>{
 if(ticks===1){
   load(9);mode='freeze'
   const d=world.spans.find(b=>b.firebird&&b.z<123)
   g=game(9,{...world,monsters:[113,115.2,117.4].map((x,i)=>[x/6,110/6,0,6,null,d,null,null,null,null,null,i===1])},event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),pos:[114,16.85,112]})
   input.yaw=0;input.pitch=-.12
 }
 while(g.time<ticks/120-.001){
   if(g.time>.01)g.p.z=136
   g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
   stepParticles(1/120)
 }
 expiry=0;render(.01,g.time)
 return g.enemies.map(e=>e.vault?.to.x)
}
window.rideFirebird=(stage)=>{
 if(stage===0){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),pos:[144,7.65,144]})
   g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
   g.journey.seen=new Set(world.tiles.keys())
   g.journey.place(16,15,true)
   window.crossed=false
 }
 for(let i=0;i<420;i++){
   const plan=g.journey.bearing(0)
   if(!plan)break
   const jumpTap=(stage===0&&i===0)||(!window.crossed&&g.p.z<127.42)
   if(g.p.z<127.42)window.crossed=true
   g.step(1/120,{yaw:0,pitch:0,x:Math.sin(plan.angle),z:-Math.cos(plan.angle),jumpTap})
   stepParticles(1/120)
   if([g.time>.71,g.ground,g.p.z<133,g.p.z<123,g.p.z<102,!g.journey.pin][stage])break
 }
 input.yaw=[Math.PI/2,0,0,0,0,Math.PI/2][stage]
 input.pitch=[-.28,.19,.15,-.15,0,-.08][stage]
 expiry=0;render(.015,g.time)
 return {point:g.p.toArray(),landmark:g.journey.landmark,patrols:g.enemies.length,hp:g.hp,pin:!!g.journey.pin}
}
window.firebirdFight=(stage)=>{
 if(stage===0){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),pos:[111,16.85,156]})
   g.weapon=0
   input.yaw=Math.PI/2;input.pitch=-.37
   for(let i=0;i<90;i++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0})
 }else{
   const d=g.p.clone().sub(g.lenses[2])
   input.yaw=Math.atan2(d.x,d.z);input.pitch=-Math.asin(d.y/d.length())
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0,shoot:true})
 }
 expiry=0;render(.015,g.time)
 return {targets:g.lenses[2].targets,kills:g.kills,actors:g.enemies.length,age:g.time-g.lenses[2].last}
}
window.interruptStudy=(frame)=>{
 if(frame===1){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[[0,25,0,0],[-1,25,2,0],[1,25,3,0]]},event,()=>.5)
   g.p.z=158
   input.yaw=0;input.pitch=-.068
   recoil=shake=hit=0
   muzzle.reset()
   g.weapon=0
 }
 while(g.time<frame/120-.001){
   const tick=Math.round(g.time*120)
   g.step(1/120,{yaw:0,pitch:-.068,x:0,z:0,shoot:tick===5||tick===26})
   recoil*=Math.exp(-12/120)
   shake*=Math.exp(-15/120)
   hit-=1/120
   muzzle.update(1/120,gun,weaponId)
   stepParticles(1/120)
 }
 expiry=0;render(0,g.time)
 return {hp:g.enemies.find(e=>e.type===0)?.hp,kills:g.kills,falling:falling.size}
}
window.apparition=(frame)=>{
 if(frame===1){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[[-1,25,2,0],[0,25,0,0],[1,25,3,0],[-1,24,1,0],[1,24,4,0]]},event,()=>.5)
   input.yaw=0;input.pitch=.025
 }
 while(g.time<frame/120-.001)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 expiry=0;render(.1,g.time)
 return g.enemies.map(e=>e.type)
}
window.rakeFilm=(n)=>{
 if(n===0){
   window.fangStudy(244)
   shake=hurt=hit=recoil=0
 }
 const e=g.enemies[0]
 if(n>0)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 input.yaw=Math.atan2(g.p.x-e.m.x,g.p.z-e.m.z)
 input.pitch=Math.atan2(e.m.y+.36-g.p.y,e.m.distanceTo(g.p))
 shake*=.88;hurt=Math.max(0,hurt-.014);hit-=1/120
 render(1/120,g.time)
 return {hp:g.hp,side:e.swipeSide,arm:swipePose(e,new T.Vector4()).toArray()}
}
window.rushWarning=(n,evade)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[[0,24,0,0]]},event,()=>.5)
   shake=hurt=hit=recoil=expiry=0
 }
 input.yaw=Math.PI;input.pitch=0
 while(g.time*120<n-.01){
   const i=Math.round(g.time*120)
   g.step(1/120,{yaw:Math.PI,pitch:0,x:0,z:1,dashTap:evade&&i===99})
   if(!i)Object.assign(g.enemies[0],{age:1,timer:0})
   shake*=.88;hurt=Math.max(0,hurt-.014)
 }
 render(.016,g.time)
 return {hp:g.hp,eta:g.enemies[0]?.swipeETA,claw:!!document.querySelector('.incoming[data-kind="claw"]:not([hidden])')}
}
window.fangStudy=(frames)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[[0,24,0,0]]},event,()=>.5)
 const idle={yaw:0,pitch:0,x:0,z:0}
 g.step(1/120,idle)
 const e=g.enemies[0]
 e.age=1;e.timer=0
 for(let i=0;i<frames;i++)g.step(1/120,idle)
 input.yaw=Math.atan2(g.p.x-e.m.x,g.p.z-e.m.z)
 input.pitch=Math.atan2(e.m.y+.36-g.p.y,e.m.distanceTo(g.p))
 expiry=0;render(.28,g.time)
 const geo=models[0].geometry
 return {distance:e.m.distanceTo(g.p),heat:e.fangHeat,strike:e.strike,side:e.swipeSide,hp:g.hp,armor:g.armor,near:geo.userData.nearCount/3,far:(geo.index.count-geo.userData.nearCount)/3}
}
window.sickleStudy=(frames,side)=>{
 if(!frames){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[]},event,()=>.5)
   g.p.set(0,1.65,46)
   g.enemies.push({reaver:true,patrol:303,type:0,size:.94,m:V(0,1.3066,39),age:1,phase:2,stride:0,gait:0,strike:0,timer:.22,flash:0,hp:82,charge:0,wind:0})
   input.yaw=0;input.pitch=-.085
 }
 for(let i=0;i<frames;i++)g.step(1/120,{yaw:0,pitch:0,x:side,z:0})
 const e=g.enemies[0]
 if(side)input.yaw=Math.atan2(g.p.x-e.m.x,g.p.z-e.m.z)
 expiry=0;render(.28,0)
 return {m:e.m.toArray(),left:e.cut?.left,hp:g.hp,armor:g.armor,recover:e.recover}
}
window.spectrum=(i)=>{
 if(i===0){
   load(9)
   mode='freeze'
   g=game(9,world,event,()=>.5)
   g.p.set(48,1.65,157)
   g.weapon=0
 }
 const b=g.lenses[0]
 const d=V(b.x,b.y,b.z).sub(g.p).normalize()
 const yaw=Math.atan2(-d.x,-d.z),pitch=Math.asin(d.y)
 input.yaw=yaw
 input.pitch=pitch
 const before=g.enemies.map(e=>[e,e.hp])
 for(let j=0;j<[153,11,45][i];j++){
   g.step(1/120,{yaw,pitch,x:0,z:0,tap:i===1&&j===0})
   stepParticles(1/120)
 }
 expiry=0
 render(.06,g.time)
 return {age:g.time-b.last,actors:g.enemies.length,lamps:b.targets,damage:before.map(([e,hp])=>hp-e.hp).filter(Boolean)}
}
window.riftCost=async()=>{
 const ages=g.enemies.map(e=>e.age)
 const timings=[[],[]]
 for(let block=0;block<8;block++){
  const active=[0,1,1,0][block%4]
  let prev
  for(let i=0;i<35;i++){
    const now=await new Promise(requestAnimationFrame)
    if(i>=5)timings[active].push(now-prev)
    prev=now
    for(const e of g.enemies)e.age=active?.16+i*.009:1
    render(0,now/1000)
  }
 }
 g.enemies.forEach((e,i)=>e.age=ages[i])
 return {actors:ages.length,scale,comparison:timings.map((row,i)=>{
   row.sort((a,b)=>a-b)
   return {active:!!i,fps:120000/row.reduce((a,b)=>a+b),p95:row[114]}
 })}
}
window.horde=async(stage,base,kiln=false)=>{
 if(stage===0){
   load(9)
   mode='freeze'
   g=game(9,{...world,monsters:base?world.monsters.slice(0,292):world.monsters},event,()=>.5)
   g.p.set(0,1.65,46)
   input.yaw=0;input.pitch=.05
   if(kiln){
     g.p.set(57,1.65,157)
     input.yaw=-2.06;input.pitch=.12
   }
   for(let i=0;i<19;i++)g.step(1/120,input)
 }else if(stage===1){
   for(let i=0;i<22;i++)g.step(1/120,input)
 }else{
   const deltas=[]
   let prev
   for(let i=0;i<150;i++){
     const now=await new Promise(requestAnimationFrame)
     if(i>=30)deltas.push(now-prev)
     prev=now
     for(let j=0;j<2;j++)g.step(1/120,input)
     render(1/60,now/1000)
   }
   deltas.sort((a,b)=>a-b)
   return {fps:120000/deltas.reduce((a,b)=>a+b),p95:deltas[114],actors:g.enemies.length,shots:g.shots.length,scale}
 }
 expiry=0
 render(.23,.3)
 return g.enemies.length
}
window.volley=()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(6,6.65,-309)
 const tick=()=>g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 for(let i=0;i<420&&!g.shots.some(b=>b.type===5);i++)tick()
 const main=g.shots.find(b=>b.type===5)
 if(!main)throw Error('Missing centre bolt')
 for(let i=0;i<180&&main.m.distanceTo(g.p)>5;i++)tick()
 const dir=main.m.clone().sub(g.p)
 input.yaw=Math.atan2(-dir.x,-dir.z)
 input.pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))+.045
 expiry=0;render(.28,g.time)
 window.lateVolley=()=>{
   for(let i=0;i<55;i++)tick()
   render(.2,g.time)
 }
 return g.shots.filter(b=>b.type===4).length
}
window.sightFight=async style=>{
 if(!window.sightArena){
   load(9);mode='freeze'
   window.sightArena=world
 }
 g=game(9,window.sightArena,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:3,pos:[-48,1.65,-50]})
 input.yaw=-2.21;input.pitch=.018;input.x=input.z=0
 $('sights').value=style
 g.weapon=2
 g.ammo[2]=62
 g.hp=100
 hit=shake=hurt=landing=recoil=0
 const deltas=[]
 let prev
 for(let i=0;i<210;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)deltas.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{...input,shoot:true,dashTap:i===167&&j===0})
   recoil*=Math.exp(-12/60);shake*=Math.exp(-15/60)
   hurt=Math.max(0,hurt-.028);hit-=1/60
   render(1/60,g.time)
 }
 deltas.sort((a,b)=>a-b)
 return {style,fps:180000/deltas.reduce((a,b)=>a+b),p95:deltas[171],actors:g.enemies.length,shots:g.shots.length,scale}
}
window.stress=async()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(0,6.65,-308);input.pitch=.09
 const deltas=[]
 let prev
 for(let i=0;i<210;i++){
 const at=await new Promise(requestAnimationFrame)
 if(i>=30)deltas.push(at-prev)
 prev=at
 for(let n=0;n<2;n++)g.step(1/120,input)
 g.hp=100
 render(1/60,at/1000)
 }
 deltas.sort((a,b)=>a-b)
 const boss=g.enemies.find(e=>e.warden)
 if(!boss)throw Error('Missing Warden')
 const dir=boss.m.clone().sub(g.p)
 input.yaw=Math.atan2(-dir.x,-dir.z)
 input.pitch=Math.atan2(dir.y,Math.hypot(dir.x,dir.z))
 render(0,4)
 return {pos:boss.m.toArray(),fps:180000/deltas.reduce((a,b)=>a+b),p95:deltas[171],actors:g.enemies.length,shots:g.shots.length,scale}
}
window.paddleStudy=i=>{
 if(!i){
   load(9)
   mode='freeze'
   g=game(9,{...world,monsters:[]},event,()=>.5)
   g.p.set(-177,1.65,142)
 }
 const tick=(west=false,jumpTap=false)=>g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:west?-1:0,jumpTap})
 if(!i)for(let k=0;k<200&&!g.riding;k++)tick()
 if(i===5)for(let k=0;k<480&&!g.journey.wings;k++)tick(true)
 else for(let j=0;j<[0,305,91,24,80,0,26,12][i];j++)tick(i===4,(i===4||i>=6)&&!j)
 input.yaw=Math.PI/2
 input.pitch=[.4,.15,-.12,-.34,-.24,.02,.08,.13][i]
 render(.06,g.time)
 return {p:g.p.toArray().map(x=>+x.toFixed(2)),air:g.airJump,wings:!!g.journey.wings,msg:document.querySelector('#notice').innerText,ready:!!g.galleryArc}
}
window.boardWheel=(jump)=>{
 mode='freeze'
 const tick=(x=0,jumpTap=false)=>g.step(1/120,{x,z:0,pitch:0,yaw:0,jumpTap})
 if(!jump){
  load(9)
  g.p.set(-177,1.65,142)
  for(let i=0;i<200&&!g.riding;i++)tick()
  if(!g.riding)throw Error('missed boarding')
  for(let i=0;i<408;i++)tick()
 }else{
  for(let i=0;i<460&&!g.journey.wings;i++)tick(-1,i===0)
  if(!g.journey.wings)throw Error('missed wings')
 }
 input.yaw=Math.PI/2
 input.pitch=jump?.01:-.15
 render(.3,g.time)
 return [g.p.toArray(),g.hp,g.airJump]
}
window.shrineBench=async(east)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:15})
 if(east)g.p.set(223,1.65,-258)
 else g.p.set(-181,1.65,-282)
 input.yaw=east?-Math.PI/2:Math.PI/2
 input.pitch=.08
 const dt=[]
 let prev,maxActors=0
 for(let i=0;i<270;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)dt.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{yaw:input.yaw,pitch:0,x:0,z:-1,shoot:true,jumpTap:!east&&i===134&&j===0,dashTap:east&&i===250&&j===0})
   render(1/60,now/1000)
   maxActors=Math.max(maxActors,g.enemies.length)
 }
 if(g.hp<=0||g.journey.area!==(east?14:13)||maxActors<2)throw Error('Traversal failed: '+g.p.toArray())
 dt.sort((a,b)=>a-b)
 return {fps:1000*dt.length/dt.reduce((a,b)=>a+b),p95:dt[Math.floor(dt.length*.95)],maxActors,position:g.p.toArray(),scale}
}
window.tidalLeap=(steps)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 input.yaw=0
 input.pitch=-.12
 for(let i=0;i<steps;i++){
   const z=g.p.z>137||i>=334?-1:0
   const x=g.p.x<17.5&&i<334?1:0
   g.step(1/120,{yaw:0,pitch:0,x,z,dashTap:i===334,jumpTap:i===342})
 }
 render(.25,0)
 render(0,g.time)
 return {p:g.p.toArray(),landmark:g.journey.landmark,ground:g.ground}
}
window.hitStudy=(angle,tilt,armor,power,yaw=0)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 input.yaw=yaw
 input.pitch=0
 g.armor=armor
 const shot=(a,t,n)=>{
   const dir=V(-Math.sin(a)*Math.cos(t),-Math.sin(t),Math.cos(a)*Math.cos(t)).multiplyScalar(15)
   const m=g.p.clone().addScaledVector(dir,-.07)
   m.y-=.5
   g.shots.push({m,dir,type:1,power:n,life:5})
 }
 shot(angle,tilt,power)
 const tick=()=>g.step(1/120,{yaw,pitch:0,x:0,z:0})
 if(armor===1){
   for(let i=0;i<36;i++)tick()
   shot(angle+.44,0,18)
 }
 for(let i=0;i<6;i++)tick()
 expiry=0;render(.25,g.time)
 return {w:g.wounds,hp:g.hp,armor:g.armor}
}
window.blindStudy=(modeName)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 input.yaw=0
 input.pitch=0
 const shot=(dx,dz,time)=>{
   const m=g.p.clone()
   m.y-=.5
   m.x+=dx*time
   m.z+=dz*time
   g.shots.push({m,dir:new T.Vector3(-dx,0,-dz),type:1,power:12,life:5})
 }
 if(modeName==='wound'||modeName==='move'){
   shot(-14,0,.076)
   for(let i=0;i<(modeName==='move'?30:4);i++)g.step(1/120,{yaw:0,pitch:0,x:modeName==='move'?-1:0,z:0})
 }else{
   shot(0,15,.43)
   if(modeName!=='rear'){
     shot(-16,-1,modeName==='urgent'?.19:.39)
     const m=g.p.clone().add(new T.Vector3(5,1.2,2))
     g.mines.push({m,phase:'lock',timer:.21,age:1,velocity:new T.Vector3(),aim:g.p.clone().sub(m).normalize()})
   }
   if(modeName==='turn')input.yaw=Math.PI
 }
 render(.25,0)
 render(0,g.time)
 return {wounds:g.wounds,signals:document.querySelectorAll('.incoming:not([hidden])').length}
}
import { bankInput } from './bank-study.mjs'
window.kickFilm=(n,legacy)=>{
 if(n===0&&!legacy){
   window.kickStudy(120,'dot',75,0)
   const caption=document.createElement('span')
   caption.id='shotLabel'
   caption.style.cssText='position:fixed;top:149px;left:384px;padding:8px 14px;background:#100b13de;font:900 18px monospace;letter-spacing:1.5px;z-index:200'
   document.body.appendChild(caption)
   window.kickSeed=501
 }
 const dt=1/120
 if(!legacy){
   controls.advance(n*1000/120,simulateTick)
   recoil*=Math.exp(-dt*12)
 }
 const random=()=>((window.kickSeed=Math.imul(window.kickSeed,1664525)+1013904223>>>0)/4294967296)
 window.oldCamera=legacy?()=>{
   const noise=n?.046*Math.exp(-n*15/120):0
   camera.rotation.set(input.pitch+.75*(recoil*.031+noise*(random()-.5)),input.yaw+.75*noise*(random()-.5),0,'YXZ')
 }:null
 render(legacy?0:dt,g.time)
 const label=$('shotLabel')
 label.textContent=legacy?'ORIGINAL   /   ¼ SPEED':'REVISED   /   ¼ SPEED'
 label.style.color=legacy?'#ff965a':'#6fffea'
 if(legacy)$('cross').style.translate=''
 return camera.rotation.y-input.yaw
}
window.kickStudy=(hz,style='weapon',amount=75,stop=.45)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-316,10.65,-298]})
 input.yaw=-2.06;input.pitch=-.162;input.x=input.z=0
 $('sights').value=style;$('motion').value=amount
 camera.fov=+$('fov').value
 g.weapon=1;g.cool=0
 render(.23,0)
 controls.reset(0,input)
 controls.queue(1,'primary',true);controls.queue(3,'primary',false)
 const body=$('cross')
 let lastX=0,lastY=0,maxYaw=0,peakStep=0,peakPitch=0,err=0
 const deg=180/Math.PI
 for(let i=1;i<=Math.floor(stop*hz+.00001);i++){
   const dt=1/hz
   controls.advance(1000*i/hz,simulateTick)
   recoil*=Math.exp(-dt*12);shake*=Math.exp(-dt*15)
   render(dt,g.time)
   const x=(camera.rotation.y-input.yaw)*deg,y=(camera.rotation.x-input.pitch)*deg
   const aim=V(-Math.sin(input.yaw)*Math.cos(input.pitch),Math.sin(input.pitch),-Math.cos(input.yaw)*Math.cos(input.pitch))
   aim.multiplyScalar(1000).add(camera.position).project(camera)
   const box=body.getBoundingClientRect()
   err=Math.max(err,Math.hypot(box.x+box.width/2-(aim.x+1)*innerWidth/2,box.y+box.height/2-(1-aim.y)*innerHeight/2))
   maxYaw=Math.max(maxYaw,Math.abs(x));peakPitch=Math.max(peakPitch,y)
   peakStep=Math.max(peakStep,Math.hypot(x-lastX,y-lastY));lastX=x;lastY=y
 }
 return [hz,style,...[maxYaw,peakPitch,peakStep,err].map(x=>+x.toFixed(3))]
}
window.sightStudy=(w,fov,burst,style='weapon')=>{
 if(!window.sightWorld){
   load(9);mode='freeze'
   window.sightWorld={...world,monsters:world.monsters.filter(a=>a[4]?.emberline)}
 }
 g=game(9,window.sightWorld,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:12,pos:[228,1.65,-126]})
 input.yaw=Math.PI/2+.084
 input.pitch=.25
 input.x=input.z=0
 for(let i=0;i<345;i++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0})
 g.weapon=w;g.cool=0
 if($('sights'))$('sights').value=style
 $('fov').value=fov
 camera.fov=fov
 hit=shake=hurt=landing=recoil=0
 g.sparkCharge=w===0?burst:0
 if(w===2&&burst){g.voltShot=g.time;g.burstIndex=burst-1;g.ammo[2]=14}
 if(w===3){g.cool=.38;g.ammo[3]=1}
 if(w===1&&burst===1){g.ammo[1]=2;input.pitch=-1.38;g.aim.set(0,-1,0)}
 viewKick.reset()
 controls.reset(0,input)
 if(w===1&&burst===2){recoil=1;viewKick.kick(g.time-.042,.016)}
 if(w===1&&burst===3)g.ammo[1]=1
 if(burst)g.dash=.63
 render(.25,g.time)
 render(0,g.time)
 const cross=$('cross').getBoundingClientRect()
 return {radius:$('cross').dataset.radius,x:cross.x+cross.width/2,y:cross.y+cross.height/2}
}
window.bankFilm=(frame,fire)=>{
 if(frame===0){
  load(9);mode='freeze'
  recoil=shake=hit=0
  muzzle.reset()
  window.bankScore=[]
  const capture=(id,p,n,...args)=>{
   if(['bank','draw','loose','fire','splinter','hurt','hit'].includes(id))
    window.bankScore.push({id,t:g.time+(fire?4:0),p:p?.toArray(),n,listener:g.p.toArray(),yaw:input.yaw})
   event(id,p,n,...args)
  }
  g=game(9,{...world,monsters:world.monsters.filter(a=>a[4]?.emberline)},capture,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:12,pos:[228,1.65,-126]})
 }
 for(let i=0;i<4;i++){
  const move=bankInput(g,fire)
  input.pitch=move.pitch;input.yaw=move.yaw
  g.step(1/120,move)
  recoil*=Math.exp(-12/120);shake*=Math.exp(-15/120)
  stepParticles(1/120)
  muzzle.update(1/120,gun,0)
 }
 render(1/30,g.time)
 return {damage:g.damageTaken,events:frame===119?window.bankScore:[]}
}
window.bankStudy=(tick,up=false,watch=false)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[4]?.emberline)},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:12,pos:[228,1.65,-126]})
 input.yaw=Math.PI/2;input.pitch=.25
 for(let i=0;i<tick;i++){
   if(up&&i===435)g.p.set(228,21.15,-126)
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0})
   stepParticles(1/120)
 }
 const e=g.enemies[0]
 if(watch){
   const v=e.m.clone().sub(g.p).normalize()
   input.pitch=Math.asin(v.y);input.yaw=Math.atan2(-v.x,-v.z)
 }
 render(.25,0);render(.01,g.time)
 return {m:e.m.toArray().map(a=>a.toFixed(2)),hp:g.hp,draw:e.tell}
}
window.lineStudy=(tick,mask,fight)=>{
 load(9);mode='freeze'
 g=game(9,{...world,monsters:fight?world.monsters:[]},event,()=>.5)
 const low=tick<0
 g.journey.restore({...g.journey.snapshot(),mask,pos:low?[226,1.65,-126]:[252,1.65,-126]})
 input.yaw=Math.PI/2
 input.pitch=low?.32:tick<12?.44:tick<106?.18:-.045
 for(let i=0;i<Math.max(tick,1);i++){
   const turn=g.p.x<187&&g.p.z<-97.6
   input.yaw=turn?Math.PI:Math.PI/2
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:i>6?-1:0,jumpTap:i===7})
   stepParticles(1/120)
 }
 render(.25,0);render(.01,g.time)
 return {p:g.p.toArray(),landmark:g.journey.landmark,actors:g.enemies.length,watch:g.enemies.filter(e=>e.patrol>=823).map(e=>[e.patrol,e.m.toArray()])}
}
window.threadFilm=(i)=>{
 if(i===0)window.bladeStudy(0)
 while(g.time<(i*2+44)/120-.001){
   const n=Math.round(g.time*120)
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:n>=95&&n<115?1:0,z:0})
   stepParticles(1/120)
 }
 render(1/60,g.time)
 return {hp:g.hp,armor:g.armor,stun:g.enemies[0]?.dazed}
}
window.bladeStudy=(frames,offset=false)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[10]&&a[3]===9)},event,()=>.3)
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[-22,16.15,-220.5]})
 input.yaw=-Math.PI/2
 input.pitch=.052
 for(let i=0;i<frames;i++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:offset&&i>=95&&i<115?1:0,z:0})
 render(.25,0)
 render(0,g.time)
 return {hp:g.hp,armor:g.armor,stun:g.enemies[0]?.dazed,blades:g.blades.length}
}
window.railRun=async()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[-85,1.65,-220.5]})
 input.yaw=-Math.PI/2
 input.pitch=-.04
 const dt=[]
 let prev,maxActors=0
 for(let i=0;i<277;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=40)dt.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:-1,dashTap:i===126&&j===0})
   render(1/60,now/1000)
   maxActors=Math.max(maxActors,g.enemies.length)
 }
 dt.sort((a,b)=>a-b)
 return {fps:1000*dt.length/dt.reduce((a,b)=>a+b),p95:dt[Math.floor(dt.length*.95)],maxActors,scale,x:g.p.x,wind:g.journey.wind,zone:g.journey.landmark}
}
window.bellPortrait=(tick,near)=>{
 if(!tick){
  load(9);mode='freeze'
  g=game(9,{...world,monsters:world.monsters.filter(a=>a[7])},event,()=>.5)
  g.p.set(-86,1.65,48)
  shake=hit=hurt=recoil=expiry=0
 }
 while(g.time<tick/120-.001)g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
 if(!tick)return
 const e=g.enemies.find(a=>a.storm),p=g.p.clone()
 const d=e.m.clone().sub(p)
 if(near)g.p.copy(e.m).addScaledVector(d.normalize(),-7)
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 g.journey.landmark='Tideworks'
 render(.016,g.time);render(0,g.time)
 g.p.copy(p)
 let draws=0,triangles=0
 bellBeast.traverse(m=>{if(m.isMesh){draws++;triangles+=(m.geometry.userData.nearCount||m.geometry.index.count)/3}})
 return {draws,triangles,charge:e.tell,mines:g.mines.length}
}
window.stormBench=async()=>{
 load(9)
 mode='freeze'
 g.p.set(-86,1.65,48)
 input.yaw=Math.PI/2
 input.pitch=.22
 let prev,maxMines=0,maxActors=0
 const dt=[]
 for(let i=0;i<290;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=50)dt.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0})
   render(1/60,now/1000)
   maxMines=Math.max(maxMines,g.mines.length)
   maxActors=Math.max(maxActors,g.enemies.length)
 }
 if(maxMines!==2||maxActors<3)throw Error('missing encounter')
 dt.sort((a,b)=>a-b)
 return {fps:1000*dt.length/dt.reduce((a,b)=>a+b),p95:dt[Math.floor(dt.length*.95)],maxMines,maxActors,scale}
}
window.storm=(stage)=>{
 if(stage===0){
  load(9)
  mode='freeze'
  g.p.set(-86,1.65,48)
 }
 for(let i=0;i<510;i++){
  g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:0})
  if(i%2===0)stepParticles(1/60)
  const bell=g.enemies.find(a=>a.storm)
  if(stage===0&&bell?.tell>.62||stage===1&&g.mines[0]?.age>.45||stage===2&&g.mines.some(a=>a.phase==='lock'&&a.timer<.54))break
 }
 const bell=g.enemies.find(a=>a.storm)
 const d=bell.m.clone().sub(g.p)
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 expiry=0
 render(.016,g.time)
 return [g.hp,g.mines.length,bell.m.toArray()]
}
window.board=(stage)=>{
 if(stage===0){
  load(9)
  mode='freeze'
  g.p.set(156,1.65,-9)
 }
 for(let i=0;i<(stage?91:171);i++){
  g.step(1/120,{yaw:0,pitch:0,x:!stage&&i<109?1:0,z:stage&&i<49?1:0})
  if(i%2===0)stepParticles(1/60)
 }
 input.yaw=stage?Math.PI/2:Math.PI
 input.pitch=stage?-.46:-.32
 expiry=0
 render(.016,g.time)
 if(stage&&!g.journey.fired)throw Error('missed salvo '+JSON.stringify(g.p))
 return [g.p.toArray(),g.journey.broadsideKills,g.journey.volley?.index,g.hp]
}
window.windMap=()=>{
 g.journey.erase()
 mode='play'
}
window.windJump=(frame)=>{
 if(frame===0){
   window.gateStudy(168, -3, 9.25,Math.PI/2,0,0)
   if(!g.journey.fired)throw Error('broadside did not power jump')
   for(let i=0;i<200;i++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
   g.p.set(171,9.25,-6)
   if(!g.journey.place(22,-1,true))throw Error('no pin')
 }
 for(let i=0;i<frame;i++){
   const jump=g.ground&&g.p.x<164&&g.p.x>162
   g.step(1/120,{yaw:Math.PI/2,pitch:0,x:0,z:-1,jump})
   if(i%2===0)stepParticles(1/60)
 }
 input.yaw=Math.PI/2
 input.pitch=g.p.x>169?-.11:g.p.x>164?.31:g.p.x>151?-.13:-.16
 expiry=0
 render(.31,g.time)
 render(0,g.time)
 return [g.p.toArray(),g.ground,g.journey.bearing(input.yaw)?.name]
}
window.finalPair=(spent)=>{
 for(let i=0;i<120;i++){
   g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
   stepParticles(1/120)
   if(!spent&&g.journey.gunTimes.length===11)break
 }
 g.p.set(146,5,12)
 input.yaw=-1.98
 input.pitch=.1
 expiry=0
 render(.23,g.time)
 const flashes=[]
 world.group.traverseVisible(o=>{if(o.name==='Muzzle pair')flashes.push(o.position.z)})
 return [world.group.getObjectByName('Gun lights').count,...flashes]
}
window.rideCrown=async()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:4})
 g.p.set(174,1.65,162)
 let phase=0,prev,maxActors=0
 const dt=[]
 for(let i=0;i<438;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=50)dt.push(now-prev)
   prev=now
   for(let j=0;j<2;j++){
    const p=g.p
    if(!phase&&p.x>215)phase++
    if(phase===1&&p.x>224)phase++
    const jumpTap=phase===2&&p.z<148.5
    if(jumpTap)phase++
    input.yaw=-Math.PI*.5*Math.max(0,Math.min(1,(224-p.x)/9))
    input.pitch=-.04
    g.step(1/120,{yaw:0,pitch:0,x:phase===0?1:0,z:phase>=2?-1:0,jumpTap})
   }
   stepParticles(1/60)
   render(1/60,g.time)
   maxActors=Math.max(maxActors,g.enemies.length)
 }
 if(!g.journey.crowned)throw Error('missed balcony '+g.p.toArray())
 dt.sort((a,b)=>a-b)
 return {fps:1000*dt.length/dt.reduce((a,b)=>a+b),p95:dt[Math.floor(dt.length*.95)],maxActors,scale,position:g.p.toArray()}
}
window.sabotage=(n,counter)=>{
 if(!window.tramCombat){load(9);mode='freeze';window.tramCombat=world}
 g=game(9,window.tramCombat,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:4,pos:[228,12.05,130]})
 input.yaw=0;input.pitch=-.19;shake=hit=recoil=hurt=0
 for(let i=0;i<n;i++){
   const tap=counter===true && i===315
   const left=counter==='left'&&i>=294
   g.step(1/120,{yaw:0,pitch:-.19,x:left&&i<327?-1:0,z:left?0:-1,tap})
   stepParticles(1/120)
   blast.update(1/120)
   muzzle.update(1/120,gun,0)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 if(counter==='left'){input.yaw=-.73;input.pitch=-.62}
 if(n===224)input.pitch=.22
 expiry=0
 render(.31,g.time)
 render(0,g.time)
 return {hurt:g.damageTaken,ride:g.tram.ride,mines:g.mines.map(a=>[a.phase,a.timer]),actors:g.enemies.length}
}
window.smelter=(pose)=>{
 if(!window.smelterWorld){load(9);mode='freeze';window.smelterWorld={...world,monsters:[]}}
 g=game(9,window.smelterWorld,event,()=>.5)
 const [x,y,z,yaw,pitch,mask=4]={
   hall:[270,1.65,60,0,.26],
   mid:[270,12.05,60,0,.22],
   crest:[270,12.05,45,0,.45],
   rear:[269,1.65,9,Math.PI,.78],
   bronze:[258,12,-14,0,.61],
   pipes:[267,1.65,42,.96,.48],
   open:[270,12.05,60,0,.22],
   shut:[270,12.05,60,0,.22,0],
   face:[235,12.05,66,-.48,.06],
   crown:[226,12.05,79,-.56,.21],
   left:[255.44,1.65,39,0,.06],
   right:[284.56,1.65,39,0,.06],
   under:[270,1.65,26,Math.PI,.36],
 }[pose]
 g.journey.restore({...g.journey.snapshot(),mask,pos:[x,y,z]})
 if(pose==='mid'){
   g.time=1.56
   const door=window.smelterWorld.doors.find(b=>b.x===270 && b.mask===4)
   door.openedAt=1
 }
 input.yaw=yaw;input.pitch=pitch;input.x=input.z=0;expiry=shake=recoil=hit=hurt=0
 render(.31,3)
 renderer.info.autoReset=false
 renderer.info.reset()
 render(0,3)
 renderer.info.autoReset=true
 return {triangles:renderer.info.render.triangles,calls:renderer.info.render.calls}
}
window.smelterCost=async()=>{
 const d=[]
 let prev
 for(let i=0;i<190;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)d.push(now-prev)
   prev=now
   g.p.z=55+9*Math.cos(i*.04)
   input.yaw=.35*Math.sin(i*.05)
   render(1/60,i/60)
 }
 return {fps:160000/d.reduce((s,n)=>s+n),p95:d.sort((a,b)=>a-b)[152],scale}
}
window.castingRun=async()=>{
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:4,pos:[228,12.05,130]})
 input.yaw=0;input.pitch=-.19;shake=hit=recoil=hurt=0
 const times=[]
 let prev,actors=0
 for(let i=0;i<420;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=60)times.push(now-prev)
   prev=now
   for(let j=0;j<2;j++){
     const n=2*i+j
     g.step(1/120,{yaw:0,pitch:-.19,x:0,z:n<=592?-1:0,tap:n===315,jumpTap:n===592})
   }
   shake*=.77;recoil*=.81;hit-=1/60;hurt=Math.max(0,hurt-.028)
   input.pitch=i<175?-.19:i<294?.21:-.16
   actors=Math.max(actors,g.enemies.length)
   render(1/60,g.time)
 }
 return {fps:360000/times.reduce((s,n)=>s+n),p95:times.sort((a,b)=>a-b)[342],scale,actors,pos:g.p.toArray(),hp:g.hp}
}
window.weaverPortrait=()=>{
 window.silkRun(-1,2.78,'ride')
 g.p.set(-150,1.65,-257)
 input.yaw=Math.PI;input.pitch=-.065
 render(.015,g.time);render(0,g.time)
}
window.silkRun=(s,end,action,film=false)=>{
 if(!end){
   window.silkSounds=[]
   window.homeStudy(s,s===1?47:31,film)
   window.countered=false
   g.weapon=0
 }
 while(g.time<end&&g.hp>0){
   const e=g.enemies.find(a=>a.nest)
   const d=e?.m.z-g.p.z
   const act=!window.countered&&d<(action==='jump'?6:action==='dash'?3:14)
   const yaw=s<0?-2.48:3
   let face=d<28?Math.PI:yaw,pitch=-.105
   if(act)window.countered=true
   if(action==='shoot'&&e&&d<26&&d>4){
     const v=e.m.clone().sub(g.p)
     face=Math.atan2(-v.x,-v.z);pitch=Math.asin(v.y/v.length())
   }
   if(film){
     const front=s*Math.PI
     const blend=T.MathUtils.smoothstep(g.time,s<0?1.69:.6,s<0?2.45:1.4)
     face=yaw+(front-yaw)*blend
     pitch=-.12
     if(s<0&&e&&d<26){
       const v=e.m.clone().sub(g.p)
       const lock=T.MathUtils.smoothstep(26-d,0,10)*(1-T.MathUtils.smoothstep(14-d,0,10))
       face-=Math.atan2(-v.x,Math.max(4,d))*lock
       pitch+=(Math.asin(v.y/v.length())-pitch)*lock
     }
     if(s>0)pitch-=.26*Math.exp(-((g.time-2.27)**2)/.085)
   }
   input.yaw=face;input.pitch=pitch
   g.step(1/120,{yaw:film||act&&action==='shoot'?face:yaw,pitch,x:0,z:-1,dashTap:g.time===0||act&&action==='dash',jumpTap:act&&action==='jump',tap:act&&action==='shoot'})
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 expiry=0;render(film?1/30:.015,g.time);if(!film)render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),damage:g.damageTaken,loom:g.enemies.find(e=>e.nest)?.hp}
}
window.homeRun=(s,end)=>{
 if(!end){
   window.homeStudy(s,s===1?47:31)
   window.engaged=false
 }
 while(g.time<end&&g.hp>0){
   const yaw=s<0?-2.48:3
   g.step(1/120,{yaw,pitch:0,x:0,z:-1,dash:true,dashTap:g.time===0})
   if(g.journey.coast)window.engaged=true
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 input.yaw=s<0?-Math.PI+Math.atan2(g.vel.x,g.vel.z):Math.PI+Math.atan2(g.vel.x,g.vel.z)
 input.pitch=-.13
 expiry=0;render(.015,g.time);render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),ride:window.engaged,enemies:g.enemies.length}
}
window.homeStudy=(s,mask,film=false)=>{
 load(9);mode='freeze'
 g=game(9,world,film?(id,p,n,r,extra)=>{
   event(id,p,n,r,extra)
   if(!p||!['weave','taut','silkBreak','fire','step','jump','land','hit','coast','dash','wash'].includes(id))return
   const t=Math.round(g.time*120)/120+(s===1?4:0)
   if(t<7.98)window.silkSounds.push({id,p:[p.x,p.y,p.z],n:typeof n==='number'||typeof n==='string'?n:0,surface:typeof r==='string'?r:undefined,t,listener:g.p.toArray(),yaw:input.yaw})
 }:event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask,pos:s===1?[144,11.65,-336]:[-156,10.65,-342]})
}
window.keelFight=(tick,outer,dodge=false,film=false)=>{
 if(!tick){
  load(9);mode='freeze'
  window.bowAudio=[]
  const record=(id,p,n,r,...rest)=>{
   if(['breach','salute','step','jump','ascend','lyre','dash','slam','fire','land','hit','kill','mine','jet','alert','wash'].includes(id)&&p&&g.time<7.98)
    window.bowAudio.push({id,p:[p.x,p.y,p.z],n:typeof n==='number'?n:0,surface:typeof r==='string'?r:id==='kill'&&r?.e?.battery?'nautilus':undefined,t:Math.round(g.time*120)/120,listener:g.p.toArray(),yaw:input.yaw})
   event(id,p,n,r,...rest)
  }
  g=game(9,world,film?record:event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-270,1.65,outer?-365:-345]})
  g.weapon=1;shake=hit=hurt=recoil=expiry=0
  window.boarded=false;window.keelThreats=new Set()
 }
 while(g.time<tick/120-.001){
  input.yaw=-Math.PI/2+(outer?-.39:0)
  input.pitch=outer?0:-.085
  const cut=outer?dodge&&g.time>=3.29:dodge&&g.shells.length&&g.shells[0].duration-g.shells[0].age<.6
  g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:cut?(outer?Math.cos(.39):1):outer?-Math.sin(.39):0,z:cut?(outer?-Math.sin(.39):0):outer?-Math.cos(.39):-1,jumpTap:!outer&&Math.round(g.time*120)===178})
  if(g.ground&&Math.abs(g.p.x+246)<3.435&&Math.abs(g.p.z+345)<6.435&&Math.abs(g.p.y-3.06)<.01)window.boarded=true
  for(const e of g.enemies)if(e.battery||e.storm)window.keelThreats.add(e.patrol)
  stepParticles(1/120)
  hurt=Math.max(0,hurt-.014);shake*=.88
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),boarded:window.boarded,threats:[...window.keelThreats],active:g.enemies.length,damage:g.damageTaken,impact:g.shells[0]?.end.toArray()}
}
window.bowRun=(tick,film=false,hold=false)=>{
 if(!tick){
  window.keelFight(0,false,false,film)
  if(!film)window.keelFight(218,false)
  window.roseAt=window.bowAt=window.slamAt=0
 }
 if(film&&tick<=218)return window.keelFight(tick,false,false,true)
 if(film&&g.time<218/120-.001)window.keelFight(218,false)
 while(g.time<tick/120-.001){
  const i=Math.round(g.time*120)
  input.yaw=-Math.PI*.5*(1-Math.min(1,(i-218)/33))
  input.pitch=-.085
  const jumpTap=!window.roseAt&&g.ground&&g.p.y>3&&g.p.x>=-247
  if(jumpTap)window.roseAt=i
  if(window.roseAt){
   if(g.ground&&!window.bowAt&&g.p.y>9)window.bowAt=i
   input.yaw=-2.08*Math.min(1,Math.max(0,(i-window.roseAt-74)/68))
   input.pitch=.24-.62*Math.min(1,(i-window.roseAt)/142)
   if(window.bowAt&&i>window.bowAt+26)input.pitch-=.42*Math.min(1,(i-window.bowAt-26)/115)
   if(window.bowAt&&i>window.bowAt+101){
     const turn=Math.min(1,(i-window.bowAt-101)/57)
     input.yaw-=1.29*turn
     input.pitch+=.8*turn
   }
  }
  const dashTap=window.bowAt>0&&i===window.bowAt+26
  const escape=film&&!hold&&i>612?Math.min(1,(i-612)/65):0
  input.yaw+=escape*(3.37-Math.PI/2)
  input.pitch+=escape*.086
  g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:window.roseAt?0:Math.cos(input.yaw),z:window.roseAt?(jumpTap||dashTap||escape>.54?-1:0):Math.sin(input.yaw),jumpTap,dashTap,tap:film&&i===583})
  if(film)recoil*=Math.exp(-12/120)
  if(g.kickMark&&!window.slamAt)window.slamAt=i
  stepParticles(1/120);hurt=Math.max(0,hurt-.014);shake*=.88
 }
 expiry=0;render(film?1/30:.016,g.time);render(0,g.time)
 return {i:tick,pos:g.p.toArray().map(x=>+x.toFixed(2)),jump:window.roseAt,bow:window.bowAt,slam:window.slamAt,damage:g.damageTaken,kills:g.kills,actors:g.enemies.length}
}
window.cinderStudy=(age,range)=>{
 if(age===-1){
  window.bowRun(0)
  window.bowRun(578,false)
  window.anchor=g.p.clone()
  return
 }
 g.p.copy(window.anchor)
 window.bowRun(584+age,true,true)
 const body=[...falling].find(([e])=>e.patrol===615)
 if(!body)throw Error('Missing mortar gunner at '+age)
 const [e,a]=body
 if(range){
   g.p.copy(a.pos).add(new T.Vector3(0,8,-Math.sqrt(range*range-64)))
   input.yaw=-Math.PI
   input.pitch=-Math.asin(8/range)
 }
 shake=0
 const gl=renderer.getContext(),side=range?180:384
 function capture(){
  render(0,g.time)
  const data=new Uint8Array(side*side*4)
  gl.readPixels(Math.floor((gl.drawingBufferWidth-side)/2),Math.floor((gl.drawingBufferHeight-side)/2),side,side,gl.RGBA,gl.UNSIGNED_BYTE,data)
  return data
 }
 const mesh=actors.get(e)
 mesh.visible=false
 const base=capture()
 mesh.visible=true
 const on=capture()
 let hot=0,blocking=0,center=0
 for(let i=0;i<on.length;i+=4){
   const diff=Math.abs(on[i]-base[i])+Math.abs(on[i+1]-base[i+1])+Math.abs(on[i+2]-base[i+2])
   if(diff>65){
     blocking++
     if(Math.abs((i/4)%side-side/2)<32&&Math.abs(Math.floor(i/4/side)-side/2)<32)center++
     if(on[i]>240&&on[i+1]>175)hot++
   }
 }
 const pct=n=>Math.round(n*1000/(side*side))/10
 return [age,range,pct(hot),pct(blocking),+a.pos.distanceTo(g.p).toFixed(2),Math.round(100*center/3969)]
}
window.sightMine=(fire)=>{
 if(fire){
   const yaw=input.yaw
   g.step(1/120,{yaw,pitch:input.pitch,x:Math.cos(yaw),z:Math.sin(yaw),tap:true})
   const state=window.keelFight(459,true)
   return [state.damage,g.ammo[1],state.pos[0]]
 }
 window.keelFight(0,true)
 window.keelFight(318,true)
 const mine=g.mines.find(m=>m.crossing)
 const d=mine.m.clone().sub(g.p).normalize()
 input.yaw=Math.atan2(-d.x,-d.z);input.pitch=Math.asin(d.y)
 render(.016,g.time);render(0,g.time)
 return mine.phase
}
window.soundingRun=(tick,combat,clock,film=false)=>{
 if(!tick){
  load(9);mode='freeze'
  window.dialSounds=[]
  const record=(id,p,n,r,...rest)=>{
    const t=(Math.round(g.time*120)-420)/120
    if(t>=0&&t<7.98&&p&&['tideStop','tideBeat','tideReturn','step','jump','dash','fire','land','hit','kill','mine'].includes(id))
      window.dialSounds.push({t,id,n:typeof n==='number'?n:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
    event(id,p,n,r,...rest)
  }
  g=game(9,combat?world:{...world,monsters:[]},film?record:event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-204,8.65,-360]})
  shake=hit=hurt=recoil=expiry=0
 }
 while(g.time<tick/120-.001){
  const i=Math.round(g.time*120)
  input.yaw=i<360?0:i<830?-Math.PI*.5:-Math.PI
  input.pitch=i<360?.23:i<620?.38:i<830?.07:-.07
  const shoot=clock&&i===575
  const heading=input.yaw
  if(film&&i>=420){
    const ease=(start,length)=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(i-start)/length)))
    const turn=ease(766,100)
    input.yaw=-Math.PI*.5-.126*ease(420,151)+.126*ease(576,80)-Math.PI*.5*turn
    input.pitch=.39-.12*ease(420,150)-.27*ease(605,102)-.09*turn+.24*ease(958,100)-.19*ease(1130,120)
    recoil*=Math.exp(-12/120)
  }
  if(shoot){
    const v=g.p.clone().sub(g.tideClock.center).normalize()
    input.yaw=Math.atan2(v.x,v.z);input.pitch=-Math.asin(v.y)
  }
  const delta=film?input.yaw-heading:0
  g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:Math.sin(delta),z:-Math.cos(delta),tap:shoot,dashTap:clock&&i===935})
  stepParticles(1/120);hurt=Math.max(0,hurt-.014);shake*=.88
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {i:tick,pos:g.p.toArray().map(x=>+x.toFixed(2)),damage:g.damageTaken,actors:g.enemies.length,mask:g.journey.mask,kills:g.kills,held:g.shots.filter(b=>b.still).length}
}
window.keelStudy=(x,y,z,angle,pitch)=>{
 if(!window.wreckLoaded){
  load(9);mode='freeze'
  g=game(9,{...world,monsters:[]},event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-270,1.65,-336]})
  window.wreckLoaded=true
 }
 g.p.set(x,y,z);input.yaw=angle;input.pitch=pitch;g.time=3
 g.journey.landmark='Shipwreck'
 shake=hit=hurt=recoil=expiry=0;render(.016,g.time);render(0,g.time)
}
window.channelRun=(tick)=>{
 if(!tick){
  window.bowRun(0)
  window.bowRun(502)
 }
 while(g.time<tick/120-.001){
  const i=Math.round(g.time*120)
  input.yaw=-Math.PI*.5
  input.pitch=.08-.34*Math.max(0,Math.min(1,(536-i)/32))
  g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:-1})
  stepParticles(1/120);hurt=Math.max(0,hurt-.014);shake*=.88
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {i:tick,pos:g.p.toArray().map(x=>+x.toFixed(2)),damage:g.damageTaken,kills:g.kills,actors:g.enemies.length,open:world.breakwater[0].open,mask:g.journey.mask}
}
window.bankRun=(high,tick,combat)=>{
 if(!tick){
  load(9);mode='freeze'
  g=game(9,combat?world:{...world,monsters:[]},event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-288,1.65,-282]})
  g.hp=66;g.armor=12
  shake=hit=hurt=recoil=expiry=0
 }
 while(g.time<tick/120-.001){
   const run=high?4:.5
   input.yaw=Math.PI/2*(1-T.MathUtils.smoothstep(g.time,run-.31,run+.31))
   input.pitch=high?.07+.29*(1-T.MathUtils.smoothstep(g.time,run+1.4,run+2.55)):.09
   g.step(1/120,{x:0,z:-1,pitch:input.pitch,yaw:input.yaw})
   stepParticles(1/120)
   hurt=Math.max(0,hurt-.014);shake*=.88
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),armor:g.armor,ammo:g.ammo.slice(1),active:g.enemies.length,lights:['Gallery armor','Floodgate ammo'].map(name=>scene.getObjectByName(name).material.uniforms.lit.value)}
}
window.bankFork=(x,y,z,angle,pitch)=>{
 if(!window.bankLoaded){
  load(9);mode='freeze'
  g=game(9,{...world,monsters:[]},event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-288,1.65,-282]})
  window.bankLoaded=true
 }
 g.p.set(x,y,z);input.yaw=angle;input.pitch=pitch;g.time=3
 g.journey.landmark='Leviathan Grave'
 shake=hit=hurt=recoil=expiry=0;render(.016,g.time);render(0,g.time)
}
window.shoalStudy=async(tick,live=false)=>{
 const {shoalPath:path}=await import('/shoal.js')
 if(!tick){
  load(9);mode='freeze'
  g=game(9,live?world:{...world,monsters:[]},event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-214,7.65,-252]})
  g.hp=44;shake=hurt=hit=recoil=0
 }
 while(g.time<tick/120-.001){
   const ahead=path.getPointAt(Math.min(1,Math.max(0,(g.time*12-3)/path.getLength())))
   input.yaw=Math.atan2(g.p.x-ahead.x,g.p.z-ahead.z)
   input.pitch=-.1-.22*Math.max(0,1-Math.abs(g.time-1)/1.2)
   g.step(1/120,{x:0,z:-1,pitch:input.pitch,yaw:input.yaw})
   stepParticles(1/120)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 const actors=g.enemies.length
 const medicine=g.loot.find(l=>l.pos.x===-288&&l.pos.z===-282)
 return {hp:g.hp,pos:g.p.toArray(),shoal:scene.getObjectByName('West bank shoal').visible,actors,wait:medicine.wait}
}
window.boneWake=(tick,film=false,ride=false)=>{
 if(!tick){
  load(9);mode='freeze'
  window.wakeSounds=[]
  g=game(9,world,(id,p,n,r,extra)=>{
    event(id,p,n,r,extra)
    if(!film||!p||!['claws','rake','fire','awaken','boneChime','hurt','kill','inhale','talons'].includes(id))return
    const time=(Math.round(g.time*120)-300)/120
    if(time>=0&&time<7.98)window.wakeSounds.push({id,p:[p.x,p.y,p.z],n:n??0,t:time,listener:g.p.toArray(),yaw:input.yaw})
  },()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-176,8.51,-252]})
  g.journey.dead=new Set(world.monsters.map((_,i)=>i).filter(i=>![179,562,568,572,574].includes(i)))
  g.weapon=0;shake=hurt=hit=recoil=0
 }
 while(g.time<tick/120-.001){
   const i=Math.round(g.time*120)
   const a=T.MathUtils.smoothstep(i,622,706)*(1-T.MathUtils.smoothstep(i,718,748))+(ride?0:T.MathUtils.smoothstep(i,film?1000:870,film?1170:937))
   const back=g.p.clone().sub(g.fossil.center).normalize()
   input.yaw=Math.PI/2+a*(Math.atan2(back.x,back.z)-Math.PI/2)
   const down=ride?-.18-.14*T.MathUtils.smoothstep(i,780,833):.01
   input.pitch=down+a*(-Math.asin(back.y)-down)
   g.step(1/120,{x:0,z:0,pitch:input.pitch,yaw:input.yaw,tap:i===715,dashTap:ride&&i===774})
   stepParticles(1/120)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(film?1/30:.016,g.time);if(!film)render(0,g.time)
 return {kills:g.kills,age:g.time-g.fossil.last,hp:g.hp,pos:g.p.toArray(),ride:!!g.journey.slingRide?.wake}
}
import {holdBridge} from './reef-study.mjs'
window.pearlHunt=(tick,counter)=>{
 if(!tick){
  load(9);mode='freeze'
  window.huntScore=[]
  const record=(id,p,w,r,...rest)=>{
    if(g.time>=2.5&&g.time<6.48&&p&&['siren','step','hurt','claws','bound','rake','breakVault','dropClaws','fire','hit','swing'].includes(id))
      window.huntScore.push({t:Math.round(g.time*120)/120-2.5+(counter?4:0),id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
    event(id,p,w,r,...rest)
  }
  g=game(9,world,record,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:3,pos:[-288,11.65,-156]})
  g.journey.dead=new Set(world.monsters.map((_,i)=>i).filter(i=>![763,765].includes(i)))
  g.weapon=1;shake=hurt=hit=expiry=recoil=0;muzzle.reset()
 }
 while(g.time<tick/120-.001){
  const c=holdBridge(g,counter)
  input.yaw=c.yaw;input.pitch=c.pitch
  g.step(1/120,c)
  stepParticles(1/120)
  muzzle.update(1/120,gun,1)
  shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(0,g.time);render(0,g.time)
 const e=g.enemies.find(e=>e.patrol===763)
 return {damage:g.damageTaken,x:g.p.x,fallen:e?.m.y<11,reaver:e?.hp}
}
window.marrowHunt=(tick,pack)=>{
 if(!tick){
  load(9);mode='freeze'
  g=game(9,world,event,()=>.5)
  g.journey.restore({...g.journey.snapshot(),mask:15,pos:[-204,7.65,-252]})
  const live=pack?[179,562,568,572,574]:[572]
  g.journey.dead=new Set(world.monsters.map((_,i)=>i).filter(i=>!live.includes(i)))
  g.weapon=1
 }
 while(g.time<tick/120-.001){
  g.step(1/120,{x:0,z:g.p.x< -176?1:0,pitch:0,yaw:Math.PI/2,jumpTap:g.ground&&g.p.x>=-193.22&&g.p.x< -192})
  stepParticles(1/120)
  shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 input.yaw=Math.PI/2-(pack?.25:0);input.pitch=-.068;expiry=0
 render(.016,g.time);render(0,g.time)
 return {damage:g.damageTaken,x:g.p.x,climbers:g.enemies.filter(e=>e.deck?.marrow).length,active:g.enemies.filter(e=>e.vault).length}
}
window.marrowMap=(from,marker)=>{
 window.homeStudy(-1,15)
 g.p.set(from,from===-198?7.65:1.65,-252)
 g.journey.step(()=>{},()=>false)
 resetMap(g)
 for(const code of ['KeyF','Equal'])mapKey(world,g,0,code)
 const shift=(marker?-27:-32)-from/6
 for(let i=0;i<Math.abs(shift);i++)mapKey(world,g,0,shift>0?'ArrowRight':'ArrowLeft')
 if(marker)mapKey(world,g,0,'Space')
 drawMap(world,g,0)
 $('chart').hidden=false
 return g.journey.bearing(0)?.name
}
window.homeMap=(side,final)=>{
 window.homeStudy(side,final?63:side<0?31:47)
 if(!final)g.p.set(side<0?-132:138,1.65,-288)
 g.journey.step(()=>{},()=>false)
 g.journey.seen=new Set(world.tiles.keys())
 resetMap(g)
 mapKey(world,g,Math.PI,'KeyF')
 drawMap(world,g,Math.PI)
 $('chart').hidden=false
}
window.flowerRun=(s,end,film=false)=>{
 if(!end){
   load(9);mode='freeze'
   window.bloomSounds=[]
   g=game(9,world,(id,p,n,r,extra)=>{
     event(id,p,n,r,extra)
     if(!film || !p || (s===-1 && id!=='bloom') || !['step','dash','bloom','loot','hurt','snarl','cast','claws','deflect'].includes(id))return
     window.bloomSounds.push({id,p:[p.x,p.y,p.z],n:typeof n==='number'||typeof n==='string'?n:0,surface:typeof r==='string'?r:undefined,t:Math.round(g.time*120)/120+(s===1?4:0),listener:g.p.toArray(),yaw:input.yaw})
   },()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:15,pos:s===1?[183,1.65,-336]:[-194,1.65,-342]})
 }
 input.yaw=s*Math.PI/2
 while(g.time<end && g.hp>0){
   g.step(1/120,{yaw:input.yaw,pitch:0,x:0,z:-1,dashTap:g.time===0})
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 input.pitch=end>2.9?-.22:end>1.8?.08:.31
 expiry=0
 if(film){
   const real=g.p.clone()
   if(s===-1){
     g.p.set(-193.5+end*.54,3.8,-342)
     input.pitch=.36;input.yaw=-Math.PI/2
     shake=landing=hurt=0
   }else{
     const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
     input.pitch=.31-.27*smooth((end-.64)/1.53)-.21*smooth((end-2.23)/.86)
   }
   render(1/30,g.time)
   g.p.copy(real)
 }else{render(.015,g.time);render(0,g.time)}
 return {hp:g.hp,pos:g.p.toArray(),mask:g.journey.mask,enemies:g.enemies.length,stuns:g.enemies.filter(e=>e.dazed>0).length}
}
window.irisRun=end=>{
 if(!end){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:15,prisms:3,pos:[271,1.65,-315]})
   g.hp=55;g.armor=12
   window.stop=0
 }
 const path=[[231,-315],[231,-354],[216,-354]]
 const flask=g.loot.find(l=>l.type==='hp'&&!l.drop&&l.pos.x===216&&l.pos.z===-354)
 while(g.time<end && g.hp>0){
   const [x,z]=path[window.stop]
   const dx=x-g.p.x,dz=z-g.p.z
   if(Math.hypot(dx,dz)<1.9 && window.stop<2)window.stop++
   const yaw=window.stop===1?0:Math.PI/2
   input.yaw=yaw
   input.pitch=window.stop===1?.36:.18
   g.step(1/120,{yaw,pitch:input.pitch,x:Math.cos(yaw)*dx-Math.sin(yaw)*dz,z:Math.sin(yaw)*dx+Math.cos(yaw)*dz,dashTap:g.time===0||window.stop===1&&g.p.z<-327&&g.p.z>-329})
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 expiry=0;render(.015,g.time);render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),wait:flask.wait,enemies:g.enemies.length}
}
window.openCrypt=()=>{g.journey.restore({...g.journey.snapshot(),mask:10,prisms:3})}
window.crossCrypt=(end)=>{
 if(!end){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:15,prisms:2,pos:[281,9.35,-258]})
   g.ammo[2]=0
   window.turn=0
 }
 const path=[[270,-258],[270,-290],[288,-291],[288,-307]]
 while(g.time<end && g.hp>0){
   const [x,z]=path[window.turn]
   const dx=x-g.p.x,dz=z-g.p.z
   if(Math.hypot(dx,dz)<1.9 && window.turn<3)window.turn++
   const yaw=g.time<1.6 ? 0 : -Math.atan2(dx,-dz)
   input.yaw=yaw
   input.pitch=g.time<1.6?-.12:.05
   g.step(1/120,{yaw,pitch:input.pitch,x:Math.cos(yaw)*dx-Math.sin(yaw)*dz,z:Math.sin(yaw)*dx+Math.cos(yaw)*dz,dashTap:g.time===0})
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 expiry=0;render(.015,g.time);render(0,g.time)
 return {hp:g.hp,pos:g.p.toArray(),prisms:g.journey.prisms,ammo:g.ammo[2],enemies:g.enemies.length}
}
window.blossomRun=n=>{
 if(!n){
   load(9);mode='freeze'
   window.gardenSounds=[]
   g=game(9,world,(id,p,value,surface,extra)=>{
     event(id,p,value,surface,extra)
     if(['step','land','jump','dash','prism','pickup','loot','hurt','claws','rake','cast','inhale','talons'].includes(id)&&p&&g.time<9.99)
       window.gardenSounds.push({id,t:g.time,p:[p.x,p.y,p.z],n:typeof value==='number'||typeof value==='string'?value:0,listener:g.p.toArray(),yaw:input.yaw,surface:typeof surface==='string'?surface:undefined})
   },()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:10,pos:[234,1.65,-210]})
   g.ammo[2]=0
   input.yaw=-Math.PI/2
   expiry=0
 }
 for(let i=0;i<4;i++){
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
  const north=g.p.x>=290.4 && g.p.z>-257.4
  const west=g.p.z<=-257.4
  const yaw= -Math.PI/2 + Math.PI/2*(smooth((g.time-3.63)/1.07)+smooth((g.time-7.5)/1.17))
  const pitch=.2-.32*smooth((g.time-.9)/1.22)-.13*smooth((g.time-3.56)/1.61)+.27*smooth((g.time-7.38)/1.42)
  let dx=west?-1:north?0:1,dz=north?-1:0
  const dash=!north && (west?g.p.x<=280&&g.p.x>274:g.p.x>=272&&g.p.x<278)
  const jumpTap=north&&g.ground&&((g.p.z<=-214.55&&g.p.z>=-215)||(g.p.z<=-244.55&&g.p.z>=-245))
  g.step(1/120,{yaw,pitch,x:Math.cos(yaw)*dx-Math.sin(yaw)*dz,z:Math.sin(yaw)*dx+Math.cos(yaw)*dz,dash,jumpTap})
   input.yaw=yaw;input.pitch=pitch
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014);landing*=.88
 }
 render(1/30,g.time)
 return {hp:g.hp,ammo:g.ammo[2],rings:g.journey.prisms,actors:g.enemies.length,p:g.p.toArray()}
}
window.orchardBench=async()=>{
 window.roseStudy(0)
 let prev,tris=0,draws=0
 const times=[]
 renderer.info.autoReset=false
 for(let i=0;i<238;i++){
   const now=await new Promise(requestAnimationFrame)
   renderer.info.reset()
   window.roseStudy((i+1)*2,true)
   if(i>=30){
     times.push(now-prev)
     tris+=renderer.info.render.triangles
     draws+=renderer.info.render.calls
   }
   prev=now
 }
 renderer.info.autoReset=true
 times.sort((a,b)=>a-b)
 return {fps:1000*times.length/times.reduce((a,b)=>a+b),p95:times[Math.floor(times.length*.95)],actors:g.enemies.length,triangles:Math.round(tris/times.length),draws:Math.round(draws/times.length),scale}
}
window.tickStudy=(hz,legacy=false)=>{
 load(9)
 mode='play'
 g=game(9,{...world,monsters:[]},event,()=>.5)
 g.weapon=3
 g.journey.restore({...g.journey.snapshot(),mask:10,pos:[291,9.35,-210]})
 input.yaw=.41; input.pitch=0
 look.reset()
 controls.reset(0,input)
 const canvas=renderer.domElement
 Object.defineProperty(document,'pointerLockElement',{configurable:true,value:canvas})
 const push=(type,t,packets)=>{
   const ev=packets?new PointerEvent(type,{pointerType:'mouse'}):new MouseEvent(type,{button:0})
   Object.defineProperty(ev,'timeStamp',{value:t})
   if(packets)Object.defineProperty(ev,'getCoalescedEvents',{value:()=>packets})
   window.dispatchEvent(ev)
 }
 let sent=0,clicked=false
 for(let i=1;i<=hz/10;i++){
   const end=i*1000/hz
   let packets=[]
   const flush=()=>{if(packets.length)push('pointermove',packets.at(-1).timeStamp,packets);packets=[]}
   while(sent<400 && (sent+1)/8<=end){
     const t=++sent/8
     if(t>25&&!clicked){
       flush(); push('mousedown',25.04);push('mouseup',25.07);clicked=true
     }
     if(sent===150){
       packets.push({movementX:185,movementY:0,timeStamp:t})
       flush()
       packets.push({movementX:185,movementY:0,timeStamp:t})
     }
     if(sent===175)packets.push({movementX:1400,movementY:-800,timeStamp:t})
     packets.push({movementX:1,movementY:0,timeStamp:t})
   }
   flush()
   // Reconstruct the old single-frame catch-up policy with the same
   // filtered events, level and weapon for a controlled comparison.
   if(legacy){
     for(let k=0;k<12;k++)simulateTick(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0,tap:k===0})
     controls.reset(end,input)
   }else controls.advance(end,simulateTick)
 }
 delete document.pointerLockElement
 mode='freeze'
 const rocket=g.shots.find(b=>b.type===-1)
 const data={aim:input.yaw,dir:rocket.dir.toArray(),travel:g.p.distanceTo(rocket.m),clock:controls.diagnostics(),rejected:look.diagnostics().rejected.at(-1)?.x}
 controls.advance(200,simulateTick)
 expiry=0;shake=0;recoil=0
 render(.016,g.time);render(0,g.time)
 return data
}
window.roseHunt=(n,wait)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:10,pos:[291,9.35,-234]})
   g.journey.dead=new Set(world.monsters.map((_,i)=>i).filter(i=>![640,656,662,664].includes(i)))
 }
 while(g.time<n/120-.001){
   const z=!wait && g.time>=1.12 && g.p.z>-257?-1:0
   g.step(1/120,{yaw:wait?-2.44:Math.PI,pitch:-.19,x:0,z:-z,jumpTap:z<0&&g.p.z<=-244.55&&g.ground&&g.p.z>-246})
   stepParticles(1/120)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 input.yaw=wait?-2.44:Math.PI;input.pitch=wait?.08:-.22;expiry=0
 render(.016,g.time);render(0,g.time)
 return {hp:g.hp,z:g.p.z,actors:g.enemies.length,arcs:g.enemies.filter(e=>e.vault).length}
}
window.roseStudy=(n,single=false)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:10,pos:[291,9.35,-210]})
   g.ammo[2]=0
   window.roseJumps=0
 }
 while(g.time<n/120-.001){
   const jumpTap=window.roseJumps<2&&-234-g.p.z>=-19.45+window.roseJumps*30
   if(jumpTap)window.roseJumps++
   g.step(1/120,{yaw:0,pitch:-.23,x:0,z:-1,jumpTap})
   stepParticles(1/120)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 input.yaw=0;input.pitch=-.23;expiry=0
 render(.016,g.time);if(!single)render(0,g.time)
 return {p:g.p.toArray(),hp:g.hp,ammo:g.ammo[2],actors:g.enemies.length}
}
window.bellowsStudy=(n,fight)=>{
 if(!n){
   load(9);mode='freeze'
   window.echoEvents=[]
   g=game(9,world,(id,p,n,surface,intercept)=>{
     if(['step','ascend','fire','toll','land','dash','echoCatch'].includes(id)||id==='reflect'&&intercept)
       window.echoEvents.push({id,t:g.time*2,p:p.toArray(),n,listener:g.p.toArray(),yaw:input.yaw,surface:typeof surface==='string'?surface:undefined})
     event(id,p,n,surface,intercept)
   },()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:4,pos:[276.5,1.65,-2]})
   if(!fight)g.journey.dead=new Set(world.monsters.map((_,i)=>i))
 }
 while(g.time<n/120-.001){
   const i=Math.round(g.time*120)
   const w=Math.min(1,Math.max(0,(i-105)/75),Math.max(0,(258-i)/55))
   const yaw=fight?-.61*w:0,pitch=fight?-.19+.69*w:0
   g.step(1/120,{yaw,pitch,x:Math.sin(yaw),z:-Math.cos(yaw),jumpTap:i===105,tap:fight&&i===180,dashTap:i===321})
   input.yaw=yaw
   input.pitch=pitch
   stepParticles(1/120)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 if(!fight||!n){
   input.yaw=0
   input.pitch=n<=90?-.19:n<=156?.36:n<=220?-.41:-.14
 }
 expiry=0;render(.02,g.time);render(0,g.time)
 return {p:g.p.toArray(),land:g.journey.landmark,actors:g.enemies.length,hp:g.hp,ring:g.bells[8].last,stun:g.enemies.filter(e=>e.dazed>0).length,reflect:g.journey.reflectUntil-g.time}
}
window.loftPack=(n)=>{
 if(!window.loftPackStart){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:4,pos:[228,12.05,130]})
   window.loftPackStart=true
   window.loftHop=false
 }
 while(g.time<n/120-.001){
   const i=Math.round(g.time*120)
   const gap=!window.loftHop&&g.p.z<=-7.5
   window.loftHop||=gap
   g.step(1/120,{yaw:0,pitch:-.19,x:0,z:(i<835||i>=1030&&g.p.z>-22)?-1:0,tap:i===315,jumpTap:i===592||gap,dashTap:i===657})
   stepParticles(1/120)
   shake*=.9;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 input.yaw=n<1100?2.36:Math.PI
 input.pitch=n<1100?.15:n<1400?-.19:-.062
 expiry=0; render(.02,g.time);render(0,g.time)
 return {hp:g.hp,n:g.enemies.length,pack:g.enemies.filter(e=>e.vault?.gap).map(e=>e.patrol), landed:g.enemies.filter(e=>e.deck?.loft).map(e=>e.patrol)}
}
window.loftShot=(n)=>{
 if(!n){
   window.loftPack(1310)
   equip(g,1)
   recoil=shake=hurt=hit=0
 }
 const e=g.enemies.find(a=>a.patrol===436)
 const d=e.m.clone().sub(g.p)
 input.yaw=Math.atan2(-d.x,-d.z)
 input.pitch=Math.max(-.36,Math.asin(d.y/d.length()))
 const tap=!window.interruptAt&&e.vault?.gap&&e.vault.progress>=.62
 if(tap)window.interruptAt=n
 g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0,tap})
 shake*=.9;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 render(1/120,g.time)
 return {shot:window.interruptAt,hp:e.hp,y:e.m.y,fall:!!e.tumble,daze:e.dazed,incoming:g.enemies.filter(a=>a.vault?.gap).map(a=>a.patrol)}
}
window.loftStudy=(n)=>{
 if(!window.tramWorld){load(9);mode='freeze';window.tramWorld={...world,monsters:[]}}
 g=game(9,n===1110?world:window.tramWorld,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:4,pos:[228,12.05,130]})
 let hop=false
 for(let i=0;i<n;i++){
   const gap=!hop&&g.p.z<=-7.5
   hop||=gap
   g.step(1/120,{yaw:0,pitch:-.19,x:0,z:-1,tap:i===315,jumpTap:i===592||gap,dashTap:i===657})
 }
 input.yaw=n===731?-.26:0
 input.pitch=n<600?.22:n<697?-.05:n<810?-.32:n<991?-.29:.04
 expiry=shake=hit=recoil=hurt=0
 render(.31,g.time)
 render(0,g.time)
 return {p:g.p.toArray(),landmark:g.journey.landmark,actors:g.enemies.length,hp:g.hp,cue:!document.querySelector('#loftCue').hidden}
}
window.tramStudy=(n)=>{
 if(!window.tramWorld){load(9);mode='freeze';window.tramWorld={...world,monsters:[]}}
 g=game(9,n===373?world:window.tramWorld,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:4,pos:[228,12.05,130]})
 for(let i=0;i<n;i++){
   g.step(1/120,{yaw:0,pitch:0,x:0,z:i<=592?-1:0,jumpTap:i===592})
   if(n===373)stepParticles(1/120)
 }
 const c=g.tram
 input.yaw=n===325?-1.07:n===33?-.17:0
 input.pitch=n===33?-.26:n===325?-.18:n===560?.26:-.11
 if(n===6){g.p.set(232,19.65,95);input.yaw=2.92;input.pitch=-.38}
 if(n===373){input.yaw=-1.87;input.pitch=-.21}
 expiry=0
 render(.31,g.time)
 render(0,g.time)
 return {p:g.p.toArray(),ride:c.ride,d:c.d,actors:g.enemies.length}
}
window.crown=(stage)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:4})
 const poses={
  walk:[188,12.05,162,-1.57,.14],
  turn:[216,12.05,163,-.75,-.18],
  jump:[228,12.05,150,0,-.08],
  pit:[202,1.65,182,-1.13,.37],
  east:[271,12.05,162,1.57,.05]
 }
 const [x,y,z,yaw,pitch]=poses[stage]
 g.p.set(x,y,z)
 input.yaw=yaw
 input.pitch=pitch
 for(let i=0;i<2;i++)g.step(1/120,{yaw,pitch,x:0,z:0})
 expiry=0
 render(.31,g.time)
 return g.p.toArray()
}
window.slag=(n)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:4})
 g.p.set(259,1.65,128)
 const vat=g.vats[4]
 const yaw=Math.atan2(g.p.x-vat.x,g.p.z-vat.z),pitch=Math.atan2(vat.y-g.p.y,Math.hypot(g.p.x-vat.x,g.p.z-vat.z))
 for(let i=0;i<n;i++){
   g.step(1/120,{yaw,pitch,x:0,z:0,tap:i===1})
   if(i%2===0)stepParticles(1/60)
 }
 input.yaw=yaw-.25
 input.pitch=.4
 if(n===68){g.p.set(223,7.65,119);input.yaw=-1.85;input.pitch=.05}
 if(n===67){g.p.set(224,7.65,130);input.yaw=-1.29;input.pitch=.28}
 expiry=0
 render(.31,g.time)
 if(n>2&&vat.last<0)throw Error('missed pot')
 return [g.p.toArray(),vat.last,g.kills]
}
window.longBeam=(n,dodge=false)=>{
 if(!n){
   load(9);mode='freeze'
   window.beamScore=[]
   const record=(id,p,n,r,...rest)=>{
     const t=(Math.round(g.time*120)-348)/120
     if(t>=0&&t<3.98&&p&&['focus','sweep','jump','hurt','land'].includes(id))
       window.beamScore.push({t:t+(dodge?4:0),id,n:typeof n==='number'?n:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,n,r,...rest)
   }
   g=game(9,{...world,monsters:world.monsters.filter(a=>a[2]===5)},record,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63,pos:[-86,16.15,-340]})
   shake=hurt=hit=expiry=recoil=0
 }
 while(g.time*120<n-.01){
   input.yaw=-1.42;input.pitch=-.085
   const i=Math.round(g.time*120)
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0,jumpTap:dodge&&(i===581||i===694)})
   stepParticles(1/120)
   shake*=.88;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 const e=g.enemies.find(a=>a.warden)
 return {n,t:e?.sweep?.elapsed,hp:g.hp,damage:g.damageTaken,pos:g.p.toArray()}
}
window.crossbowRun=(n,cut,film=false)=>{
 if(!n){
   load(9);mode='freeze'
   window.crossScore=[]
   const record=(id,p,n,r,...rest)=>{
     const t=(Math.round(g.time*120)-184)/120
     if(t>=0&&t<3.98&&p&&['ascend','step','jump','draw','loose','hit','splinter','fire','hurt','land','loot'].includes(id))
       window.crossScore.push({t:t+(cut?4:0),id,n:typeof n==='number'?n:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,n,r,...rest)
   }
   g=game(9,world,film?record:event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63,pos:[-156,10.65,-342]})
   shake=hurt=hit=expiry=recoil=0
   window.broken=false
 }
 while(g.time*120<n-.01){
   const i=Math.round(g.time*120)
   const e=g.enemies.find(a=>a.perch?.pass)
   const wing=e?.ports?.find(a=>a.lead)
   const face=wing?.m||e?.m
   const mix=face?T.MathUtils.smoothstep(i,310,394)*(1-T.MathUtils.smoothstep(i,409,473)):0
   const aim=face?.clone().sub(g.p).normalize()
   input.yaw=-Math.PI*.5*(1-mix)+(aim?Math.atan2(-aim.x,-aim.z):0)*mix
   input.pitch=-.18*(1-mix)+(aim?Math.asin(aim.y):0)*mix
   const delta=i<310?0:input.yaw+Math.PI*.5
   const tap=cut&&i===408
   const x=Math.abs(g.p.x)
   const jumpTap=g.ground&&((g.journey.coast&&x<124)||(x<56.45&&x>55&&g.p.y>16))
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:Math.sin(delta),z:-Math.cos(delta),jumpTap:!!jumpTap,dashTap:i===0,tap})
   if(wing?.broken)window.broken=true
   stepParticles(1/120)
   shake*=.88;recoil*=.9;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,hp:g.hp,damage:g.damageTaken,broken:window.broken,pos:g.p.toArray(),mark:g.shots.some(b=>b.intercept)}
}
window.solarRun=(side,upper,n,film=false)=>{
 if(!n){
   load(9);mode='freeze'
   window.solarScore=[]
   const record=(id,p,n,r,...rest)=>{
     const t=(upper?4:0)+Math.round(g.time*120)/120
     if(t<9.98&&p&&['ascend','sunstrike','coast','step','jump','dash','land','loot','draw','loose','cast'].includes(id))
       window.solarScore.push({t,id,n:typeof n==='number'?n:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,n,r,...rest)
   }
   g=game(9,world,film?record:event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63,pos:side<0?[-156,10.65,-342]:[144,11.65,-336]})
   shake=hurt=hit=expiry=recoil=0
 }
 input.yaw=side*Math.PI/2
 const blend=(i,a,b)=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,(i-a)/(b-a))))
 while(g.time*120<n-.01){
   const x=Math.abs(g.p.x),j=g.journey
   const jumpTap=upper&&g.ground&&((j.coast&&x<124)||(x<56.45&&x>55&&g.p.y>16))
   const i=Math.round(g.time*120)
   const turn=film?(upper?-.44*(blend(i,302,380)-blend(i,390,490))+.82*blend(i,550,680):.52*blend(i,138,238)-.15*blend(i,346,460)):0
   input.yaw=side*Math.PI/2+turn
   const delta=j.coast||upper&&i>617?0:turn
   g.step(1/120,{yaw:input.yaw,pitch:0,x:Math.sin(delta),z:-Math.cos(delta),jumpTap:!!jumpTap,dashTap:g.time===0})
   stepParticles(1/120)
   shake*=.9
 }
 input.pitch=g.journey.slingRide?.pass?-.17:g.p.y>15?-.15:.105
 if(film)input.pitch=upper?-.18+.32*blend(n,44,130)-.37*blend(n,148,220)+.28*blend(n,225,370)-.18*blend(n,400,495)+.26*blend(n,550,667):-.2+.35*blend(n,60,130)-.29*blend(n,145,250)+.43*blend(n,285,355)-.43*blend(n,359,455)
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,pos:g.p.toArray().map(x=>+x.toFixed(2)),hp:g.hp,mirrors:g.journey.mirrors,gate:g.journey.slingRide?.pass,actors:g.enemies.length}
}
window.flank=(side,n)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:n<0?31:63})
 g.p.set(side*(n<0?150:120),n<0?10.65:1.65,-336)
 const yaw=side*Math.PI/2
 for(let i=0;i<n;i++){
   g.step(1/120,{yaw,pitch:0,x:0,z:-1,dashTap:i===146})
   if(i%2===0)stepParticles(1/60)
 }
 input.yaw=n>150?side*1.52:yaw
 input.pitch=n>150?-.11:n<0?-.08:.13
 if(!window.showMirrors)expiry=0
 render(.31,g.time)
 if(n>345 && !g.journey.mirrors)throw Error('missed sling')
 return [g.p.toArray(),g.journey.mirrors]
}
window.dawnReport=()=>{
 mode='freeze'
 $('hud').hidden=true
 const trail=[[0,0,324,0,0,0],[2440,-24,160,29,25,2048],[57900,0,-720,0,517,2048+1024+64+256+63]]
 victory([{trail,secrets:320,byWeapon:[184,92,155,83],mirrorKill:true,shellKills:1,broadsideKills:1,time:579,peak:24,total:world.monsters.length,kills:517}],0,()=>{},9,()=>{},world)
}
window.finishFlight=()=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[2]===5)},event,()=>.5)
 const j=g.journey
 j.restore({...j.snapshot(),mask:63})
 const idle={yaw:0,pitch:0,x:0,z:0}
 g.p.set(0,6.65,-312)
 for(let i=0;i<80;i++)g.step(1/120,idle)
 const e=g.enemies.find(a=>a.warden)
 e.hp=30
 g.p.set(60,10.65,-312)
 for(let i=0;i<120&&!g.clear;i++)g.step(1/120,idle)
 if(!g.clear||!j.mirrorKill)throw Error('Missing dawn')
 const snap=j.snapshot()
 const scales=[]
 for(let i=0;i<180;i++){
   g.step(1/120,idle)
   if(i%30===0){render(1/60,g.time);scales.push(world.gate.scale.x)}
 }
 j.restore(snap)
 render(.01,g.time)
 if(world.gate.scale.x!==1||!world.gate.visible)throw Error('Dawn replayed on restore')
 return scales
}
window.sunrise=(x,z,y,yaw,pitch,age)=>{
 window.gateStudy(x,z,y,yaw,pitch,63)
 g.clear=age>=0
 g.journey.dawnAt=0
 g.time=Math.max(0,age)
 render(.32,g.time)
 return world.gate.visible
}
window.walkCombat=async()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.p.set(-113,elevation(world.terrain,-113,85)+1.65,85)
 g.weapon=1
 input.yaw=Math.PI
 input.pitch=-1.42
 const times=[]
 let prev, peak=0, contacts=0
 for(let i=0;i<221;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)times.push(now-prev)
   prev=now
   input.pitch=Math.min(.09,-1.42+i*.04)-Math.max(0,i-142)*.009
   for(let j=0;j<2;j++){
     const trigger=g.p.z>=109&&!g.journey.stormAt
     const hp=g.enemies.reduce((s,e)=>s+e.hp,0)
     g.step(1/120,{yaw:Math.PI,pitch:input.pitch,x:0,z:-1,airburst:i===0&&j===0,dashTap:trigger})
     if(g.journey.stormAt && g.time-g.journey.stormAt<.4 && g.enemies.reduce((s,e)=>s+e.hp,0)<hp)contacts++
   }
   peak=Math.max(peak,g.enemies.length)
   render(1/60,g.time)
 }
 times.sort((a,b)=>a-b)
 return {fps:times.length*1000/times.reduce((a,b)=>a+b),p95:times[181],hp:g.hp,peak,kills:g.kills,contacts,pos:g.p.toArray()}
}
window.tidewingRun=async()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:1})
 g.p.set(-283.6,10.15,-18)
 g.weapon=2
 input.yaw=-Math.PI/2
 const times=[]
 let prev,peak=0,jumped=false,rode=false
 for(let i=0;i<262;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)times.push(now-prev)
   prev=now
   for(let j=0;j<2;j++){
     const steer=Math.abs(g.p.x+264)>1.1
     const jumpTap=!jumped&&!steer&&g.ground&&g.p.z<=-19
     jumped||=jumpTap
     input.yaw=Math.min(0,-Math.PI/2+Math.max(0,i-59)*.058)
     input.pitch=-.12
     const vx=steer?Math.sign(-264-g.p.x):0,vz=steer?0:-1
     g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:vx*Math.cos(input.yaw)-vz*Math.sin(input.yaw),z:vx*Math.sin(input.yaw)+vz*Math.cos(input.yaw),jumpTap,shoot:i>95})
     rode||=g.ferry.ride
   }
   peak=Math.max(peak,g.enemies.length)
   render(1/60,g.time)
 }
 times.sort((a,b)=>a-b)
 return {fps:times.length*1000/times.reduce((a,b)=>a+b),p95:times[220],peak,rode,hp:g.hp,mask:g.journey.mask,kills:g.kills}
}
window.tidewingDemo=(stage)=>{
 if(stage===0){
   window.gateStudy(-264,-19.64,11.49,0,-.19,1)
   g.vel.z=-12
 }
 for(let i=0;i<[90,72,48,162][stage];i++){
   g.step(1/120,{yaw:0,pitch:0,x:0,z:stage===0||stage===3?-1:0,jumpTap:stage===0&&i===0})
   stepParticles(1/120)
 }
 input.yaw=stage===1?-1.28:0
 input.pitch=stage===1?-.61:stage===2?-.4:0
 render(.06,g.time)
 return {p:g.p.toArray(),landmark:g.journey.landmark,ride:g.ferry.ride,mask:g.journey.mask}
}
window.stormStudy=(stage)=>{
 if(stage===0){
   window.gateStudy(-108,139,7.75,0,-1.4,0)
   g.weapon=1
   render(.3,g.time)
 }
 if(stage===1){
   input.pitch=.41
   render(.15,g.time)
 }
 if(stage===2) input.pitch=.1
 if(stage===3) input.pitch=.02
 if(stage===4) input.pitch=-.35
 if(stage===5) input.pitch=-.45
 for(let i=0;i<[0,0,158,103,36,120][stage];i++){
   g.step(1/120,{yaw:0,pitch:stage===2&&i===0?-1.42:input.pitch,x:0,z:-1,airburst:stage===2&&i===0,dash:stage===4&&i===0})
   stepParticles(1/120)
   if(i%8===0) render(1/15,g.time)
 }
 render(0,g.time)
 return {pos:g.p.toArray(),landmark:g.journey.landmark,storm:g.journey.stormAt,ground:g.ground}
}
window.kickDemo=(stage)=>{
 if(stage===0){
   window.gateStudy(152,-3,1.65,Math.PI/2,-1.42,0)
   g.weapon=1
   render(.3,g.time)
 }
 for(let i=0;i<[0,17,70,69][stage];i++){
   g.step(1/120,{yaw:Math.PI/2,pitch:-1.42,x:0,z:stage<3||i<47?1:0,airburst:stage===1&&i===0})
   stepParticles(1/120)
   if(i%8===0) render(1/15,g.time)
 }
 if(stage>=2){input.yaw=-.48;input.pitch=stage===2?-.74:-.17}
 render(0,g.time)
 return {pos:g.p.toArray(),ground:g.ground,shells:g.ammo[1]}
}
window.eyeStudy=(state)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[2]===5)},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(0,6.65,-312)
 for(let i=0;i<130;i++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 const e=g.enemies.find(a=>a.warden)
 e.m.set(0,7.86,state==='far'?-343:-322)
 e.timer=2
 e.dazed=state==='stun'?1.1:0
 e.enraged=state==='rage'
 if(state==='rage') e.hp=530
 if(state==='cast')e.strike=.89
 g.shots.length=0
 input.yaw=0
 input.pitch=state==='far'?.04:.12
 expiry=0
 render(.31,g.time)
 if(state==='ash'){
   ignite({e,source:g.p,weapon:3})
   g.enemies.length=0
   g.time+=.29
   render(.29,g.time)
 }
 const gl=renderer.getContext()
 const side=Math.round(gl.drawingBufferHeight*.142)
 const pixels=new Uint8Array(side*side*4)
 gl.readPixels(Math.floor((gl.drawingBufferWidth-side)/2),Math.floor((gl.drawingBufferHeight-side)/2),side,side,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
 let white=0,amber=0,black=0
 for(let i=0;i<pixels.length;i+=4){
   const r=pixels[i],green=pixels[i+1],b=pixels[i+2]
   if(r>244&&green>244&&b>210)white++
   if(r>195&&green>105&&green>b*1.5)amber++
   if(r<45&&green<32&&b<58)black++
 }
 return {white,amber,black,count:side*side}
}
window.scanStudy=(high,sense,elapsed,reverse=false)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[2]===5)},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(high?-44:0,high?16.15:6.65,-312)
 const idle={yaw:0,pitch:0,x:0,z:0}
 let boss
 for(let i=0;i<800;i++){
   g.step(1/120,idle)
   boss=g.enemies.find(a=>a.warden)
   if(boss&&!boss.sweep){boss.salvo=1;boss.timer=i>225?0:1;boss.flank=sense}
   if(i%2===0)stepParticles(1/60)
   if(boss?.sweep?.elapsed>=elapsed)break
 }
 if(!boss?.sweep) throw Error('Missing sweep')
 const d=boss.m.clone().sub(g.p)
 input.yaw=Math.atan2(-d.x,-d.z)+(reverse?Math.PI:0)
 input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
 expiry=0
 render(.31,g.time)
 return {m:boss.m.toArray(),elapsed:boss.sweep.elapsed,damage:g.damageTaken}
}
import { gullRun } from './gull-study.mjs'
window.reefFilm=(n)=>{
 if(!n){
   load(9);mode='freeze'
   window.reefScore=[]
   window.runPhase=0
   const record=(id,p,w,r,...rest)=>{
     if(g.time<9.98&&p&&['siren','pearl','step','jump','land','hurt','draw','loose','fire','hit','kill'].includes(id))
       window.reefScore.push({t:Math.round(g.time*120)/120,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,w,r,...rest)
   }
   g=game(9,world,record,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:3})
   g.p.set(-348,11.65,-156)
   shake=hurt=hit=expiry=recoil=0
   muzzle.reset()
 }
 while(g.time*120<n-.01){
   const t=g.time,turn=(a,b)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(t-a)/(b-a))))
   let jumpTap=false
   if(window.runPhase===0&&g.p.z<=-175.25){window.runPhase++;jumpTap=true}
   if(window.runPhase===1&&g.p.z<=-185.55)window.runPhase++
   if(window.runPhase===2&&g.p.x>=-288.49)window.runPhase++
   if(window.runPhase===3&&g.p.z>=-184.15){window.runPhase++;jumpTap=true}
   const dir=window.runPhase<2?0:window.runPhase===2?-Math.PI/2:-Math.PI
   const yaw=input.yaw=-Math.PI*.5*(turn(2.07,2.77)+turn(7.11,7.85))
   const pitch=input.pitch=-.145-.14*turn(1.46,1.98)+.28*turn(2.12,2.74)-.23*turn(6.91,7.75)+.24*turn(8.17,8.85)
   g.step(1/120,{x:-Math.sin(dir-yaw),z:-Math.cos(dir-yaw),yaw,pitch,jumpTap,shoot:t>2.8&&t<7||t>8.88})
   stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,hp:g.hp,at:g.p.toArray(),pearl:g.journey.pearl,song:g.journey.refrain,actors:g.enemies.length}
}
window.wingRun=(n,dodge)=>{
 if(!n){
   load(9);mode='freeze'
   window.wingScore=[]
   window.liftAt=-Infinity
   const record=(id,p,w,r,...rest)=>{
     if(id==='bowLift')window.liftAt=g.time
     if(g.time<7.98&&p&&['ascend','step','jump','land','hurt','draw','loose','bowLift'].includes(id))
       window.wingScore.push({t:Math.round(g.time*120)/120,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,w,r,...rest)
   }
   g=game(9,{...world,monsters:world.monsters.filter(a=>a[4]?.lanes)},record,()=>.5)
   g.p.set(-110,13.65,106)
   shake=hurt=hit=expiry=recoil=0
   muzzle.reset()
 }
 while(g.time*120<n-.01){
   const c=gullRun(g,Math.round(g.time*120),dodge?g.time-window.liftAt:Infinity)
   input.yaw=c.yaw;input.pitch=c.pitch
   g.step(1/120,c)
   stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,hp:g.hp,damage:g.damageTaken,at:g.p.toArray(),cue:window.liftAt}
}
window.gullStudy=(n,view)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,world,event,()=>.5)
   g.p.set(-110,13.65,106)
   shake=hurt=hit=expiry=recoil=0
   muzzle.reset()
 }
 while(g.time*120<n-.01){
   const c=gullRun(g,Math.round(g.time*120))
   input.yaw=c.yaw;input.pitch=c.pitch
   g.step(1/120,c);stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 const start=g.p.clone()
 if(view) {
   g.p.set(...view.slice(0,3))
   input.yaw=view[3];input.pitch=view[4]
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 g.p.copy(start)
 return {n,hp:g.hp,actors:g.enemies.length,at:g.p.toArray(),landmark:g.journey.landmark,ground:g.ground}
}
function runnerInput(g,i){
  const turn=(a,b)=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,(i-a)/(b-a))))
  const {p,journey:j}=g
  const west=p.z<120.5&&p.x>-105||p.x<-31&&p.x>-105
  const north=p.x<=-105
  const yaw=Math.PI*.5*(turn(122,193)-turn(735,800))
  const pitch=-.12+.15*turn(338,512)-.17*turn(524,652)+.28*turn(720,802)-.24*turn(810,907)
  const angle=(west?Math.PI*.5:0)-yaw
  const dashTap=g.dash<=0&&!j.slingRide&&g.ground&&((p.x<-77&&p.x>-81)||(north&&p.z<116&&p.z>113))
  return {yaw,pitch,x:-Math.sin(angle),z:-Math.cos(angle),dashTap,tap:i===359||i===452}
}
function counterInput(g,i){
  const c=runnerInput(g,i)
  if(i<746)return c
  const t=Math.min(1,(i-746)/90)
  const u=.5-.5*Math.cos(t*Math.PI)
  return {x:0,z:0,pitch:-.101+.261*u,yaw:1.482-3.053*u,tap:i===919}
}
window.rainfilm=(n,hold=false)=>{
 if(!n){
   load(9);mode='freeze'
   window.runnerScore=[]
   muzzle.reset()
   const record=(id,p,w,r,...rest)=>{
     const t=(Math.round(g.time*120)-(hold==='counter'?90:0))/120
     const original=id
     if(id==='jetBreak') id='wash'
     if(t>=0&&t<7.98&&p&&['wash','claws','bound','rake','ascend','step','pluck','rainReady','surf','thunder','dash','hurt','fire','hit','kill','land','rack','eject','slam','arc'].includes(id))
       window.runnerScore.push({t,id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(original,p,w,r,...rest)
   }
   g=game(9,world,record,()=>.5)
   g.p.set(-30,1.65,134)
   g.weapon=1
   shake=hurt=hit=expiry=recoil=0
 }
 while(g.time*120<n-.01){
   const i=Math.round(g.time*120)
   const c=hold==='counter'?counterInput(g,i):hold && i>=746 ? {x:0,z:0,yaw:-Math.PI*.5,pitch:.16} : runnerInput(g,i)
   input.yaw=c.yaw
   input.pitch=c.pitch
   g.step(1/120,c)
   stepParticles(1/120)
   muzzle.update(1/120,gun,g.weapon)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 const origin=g.p.clone()
 if(hold==='side'){g.p.set(-100,9.5,131.9);input.yaw=-.32;input.pitch=.41}
 expiry=0;render(.016,g.time);render(0,g.time)
 g.p.copy(origin)
 return {n,hp:g.hp,kills:g.kills,at:g.p.toArray(),actors:g.enemies.length,storm:g.journey.stormAt,rain:g.journey.rainUntil,wakes:g.rainWakes}
}
window.rainrunner=(n,dir,fight)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,fight?world:{...world,monsters:[]},event,()=>.5)
   g.p.set(...(dir===1?[-110,13.65,120]:[-30,16.85,120]))
   shake=hurt=hit=expiry=recoil=0
   window.dipped=false
 }
 input.yaw=-dir*Math.PI/2;input.pitch=-.11
 while(g.time*120<n-.01){
   const dashTap=!window.dipped&&g.time>.016&&(dir===1||g.p.x<=-77)
   if(dashTap)window.dipped=true
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:g.journey.slingRide||window.dipped&&dir===-1?0:-1,dashTap})
   stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,hp:g.hp,actors:g.enemies.length,at:g.p.toArray(),landmark:g.journey.landmark,rain:g.journey.rainUntil,ground:g.ground}
}
window.downhillFilm=(n,counter)=>{
 if(!n){
   load(9);mode='freeze'
   window.ramScore=[]
   const record=(id,p,w,r,...rest)=>{
     const t=(Math.round(g.time*120)-96)/120
     if(t>=0&&t<3.98&&p&&['warn','stampede','clash','dash','hurt','step','fire','hit','kill'].includes(id))
       window.ramScore.push({t:t+(counter?4:0),id,n:typeof w==='number'?w:0,p:[p.x,p.y,p.z],listener:g.p.toArray(),yaw:input.yaw,surface:typeof r==='string'?r:undefined})
     event(id,p,w,r,...rest)
   }
   g=game(9,{...world,monsters:[world.monsters[141]]},record,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63,pos:[40,1.65+g.groundHeight({x:40,z:-312}),-312]})
   g.weapon=1
   shake=hurt=hit=expiry=recoil=0
 }
 while(g.time*120<n-.01){
   const ram=g.enemies[0],i=Math.round(g.time*120)
   const turn=counter?T.MathUtils.smoothstep(i,274,308):0
   const d=ram?.m.clone().sub(g.p)
   const aim=d&&Math.atan2(-d.x,-d.z)
   if(i<=418){
     input.yaw=Math.PI*.5*(1-turn)+(aim||0)*turn
     input.pitch=turn*(d?Math.atan2(d.y,Math.hypot(d.x,d.z)):.5)-.08*(1-turn)
   }
   const dashTap=counter&&ram?.charge>0&&d.length()<5.5&&g.dash<=0
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0,dashTap,tap:counter&&i===418})
   stepParticles(1/120)
   shake*=.88;recoil*=.93;hit-=1/120;hurt=Math.max(0,hurt-.014)
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 return {n,hp:g.hp,damage:g.damageTaken,stun:g.enemies[0]?.stun,kills:g.kills}
}
window.downhill=(n,view)=>{
 if(!n){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[world.monsters[141]]},event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63,pos:[33,1.65,-312]})
   shake=hurt=hit=expiry=recoil=0
 }
 while(g.time*120<n-.01){
   g.step(1/120,{yaw:Math.PI*.5,pitch:0,x:0,z:0})
   stepParticles(1/120)
   shake*=.9
 }
 const e=g.enemies[0],save=g.p.clone()
 input.yaw=view==='rear'?Math.PI*.5:-Math.PI*.5; input.pitch=view==='rear'?0:.24
 if(view==='side'&&e){
    g.p.set(e.m.x-4,g.groundHeight(e.m)+3.6,e.m.z+8)
    input.yaw=-.464;input.pitch=-.22
 }
 expiry=0;render(.016,g.time);render(0,g.time)
 g.p.copy(save)
 return {n,hp:g.hp,damage:g.damageTaken,x:e?.m.x,lift:e?e.m.y-g.groundHeight(e.m)-1.39*e.size:0}
}
window.towerView=([x,y,z,tx,ty,tz,spent])=>{
 if(!window.studyingTowers){
   load(9);mode='freeze'
   g=game(9,{...world,monsters:[]},event,()=>.5)
   g.journey.restore({...g.journey.snapshot(),mask:63})
   window.studyingTowers=true
 }
 g.p.set(x,y,z)
 g.time=1.5
 g.journey.mirrors=spent||0
 input.yaw=Math.atan2(x-tx,z-tz)
 input.pitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z))
 shake=hurt=hit=expiry=recoil=0
 render(.32,g.time);render(0,g.time)
}
window.liveSweeps=async()=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(0,6.65,-312)
 const seen=new Set(),senses=[],frames=[]
 let prev
 for(let i=0;i<1020;i++){
   for(let j=0;j<2;j++)g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
   g.hp=100
   const boss=g.enemies.find(a=>a.warden)
   if(!boss?.sweep){prev=null;continue}
   if(!seen.has(boss.sweep)){
     seen.add(boss.sweep)
     senses.push(boss.sweep.sense)
   }
   const d=boss.m.clone().sub(g.p)
   input.yaw=Math.atan2(-d.x,-d.z)
   input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
   const now=await new Promise(requestAnimationFrame)
   if(prev!==null&&prev!==undefined)frames.push(now-prev)
   prev=now
   render(1/60,g.time)
   stepParticles(1/60)
   if(senses.length===2&&boss.sweep.elapsed>.9)break
 }
 frames.sort((a,b)=>a-b)
 return {senses,actors:g.enemies.length,frames:frames.length,fps:1000*frames.length/frames.reduce((a,b)=>a+b,0),p95:frames[Math.floor(frames.length*.95)]}
}
window.sunBrand=(x,z,age)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:world.monsters.filter(a=>a[2]===5)},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:63})
 g.p.set(x,x?16.15:6.65,z)
 const idle={yaw:0,pitch:0,x:0,z:0}
 let ring
 for(let i=0;i<1300;i++){
   g.step(1/120,idle)
   const boss=g.enemies.find(a=>a.warden)
   if(boss)boss.timer=20
   if(i%2===0)stepParticles(1/60)
   ring=g.rings.find(a=>a.kind==='vent')
   if(ring&&ring.age>=age)break
 }
 if(!ring)throw Error('Missing vent')
 const inside=age===-.14
 if(!inside)g.p.z+=6.7
 input.yaw=0
 input.pitch=inside?0:-.31
 expiry=0
 render(.31,g.time)
 return {y:ring.m.y,damage:g.damageTaken,age:ring.age}
}
window.finale=(stage)=>{
 load(9)
 mode='freeze'
 g.journey.restore({...g.journey.snapshot(),mask:63})
 const ramp=stage==='ramp',bolt=stage==='bolt'
 g.p.set(ramp?-47:bolt?-60:0,bolt?10.65:ramp?9:6.65,-312)
 const frame=()=>g.step(1/120,{yaw:0,pitch:0,x:0,z:0})
 for(let i=0;i<800;i++){
  frame()
  if(i%2===0)stepParticles(1/60)
  const e=g.enemies.find(a=>a.warden)
  if(ramp&&i>=60||bolt&&i>=66||e?.sweep?.elapsed>=(stage==='wind'?-.45:.37))break
 }
 const e=g.enemies.find(a=>a.warden)
 const d=e.m.clone().sub(g.p)
 input.yaw=ramp?Math.PI/2:Math.atan2(-d.x,-d.z)
 input.pitch=ramp?.54:bolt?.077:Math.atan2(d.y,Math.hypot(d.x,d.z))
 if(!window.showMirrors)expiry=0
 render(.31,g.time)
 if((stage==='sweep'||stage==='wind')&&!e.sweep)throw Error('missing sweep')
 if(bolt&&!g.journey.mirrors)throw Error('missing mirror')
 return [g.p.toArray(),e.sweep?.elapsed,g.journey.mirrors,g.hp]
}
window.rites=(east,at)=>{
 if(at===0){
   load(9)
   mode='freeze'
   g.journey.restore({...g.journey.snapshot(),mask:15})
   if(east)g.p.set(266,9.35,-258)
   else g.p.set(-201,1.65,-282)
 }
 input.yaw=east?-Math.PI/2:Math.PI/2
 input.pitch=east?.087:.023
 const run=(n,move=0,dash=false)=>{
   for(let i=0;i<n;i++)g.step(1/120,{yaw:input.yaw,pitch:0,x:0,z:move,dashTap:dash&&i===0})
 }
 if(east){
   if(!at)run(20)
   else {run(67,-1);run(21,-1,true);if(!g.journey.prisms)throw Error('missed gate')}
 }else{
   run(313)
   if(!g.journey.breath)throw Error('missing wave')
 }
 render(.31,g.time)
 return [g.p.toArray(),g.enemies.length,g.hp]
}
window.nearDoor=(mask=3,z=-80)=>{
 g.journey.restore({...g.journey.snapshot(),mask,gate:-1,pos:[0,1.65,z]})
 g.journey.step(()=>{},()=>false)
 resetMap(g)
 drawMap(world,g,input.yaw)
}
window.gateStatus=()=>[g.journey.gate?.mask||0,g.journey.guidance,g.time]
window.takeKey=()=>{
 const j=g.journey
 const i=j.targets.findIndex((a,i)=>i===2 && !(j.mask&4))
 g.p.copy(j.targets[i<0?3:i])
 j.step(()=>{},()=>false)
 drawMap(world,g,input.yaw)
}
window.harpPlay=()=>{g=game(9,world,event,()=>.5);mode='play'}
window.harpMap=()=>{
 g.p.set(132,1.65,90)
 g.journey.step(()=>{},()=>false)
 g.journey.seen=new Set(world.tiles.keys())
}
window.launchView=(id,dx,dz,pitch,track)=>{
 const pad=world.pads[id]
 const x=pad.x+dx,z=pad.z+dz
 const yaw=Math.atan2(dx,dz)
 window.gateStudy(x,z,elevation(world.terrain,x,z)+1.65,yaw,pitch,63)
 g.journey.seen=new Set(world.tiles.keys())
 if(track&&!g.journey.placeLaunch(pad.x+'/'+pad.z+'/'+track))throw Error('Missing launch')
 g.time=.36
 render(.01,g.time)
 render(0,g.time)
}
window.padStudy=(x,z)=>{
 g.journey.restore({...g.journey.snapshot(),mask:63,pos:[x,1.65,z]})
 g.journey.step(()=>{},()=>false)
 g.journey.seen=new Set(world.tiles.keys())
 input.yaw=0
}
window.dockMap=()=>{
 g.journey.restore({...g.journey.snapshot(),mask:5})
 g.p.set(132,1.65,0)
 g.journey.step(()=>{},()=>false)
 g.journey.seen=new Set(world.tiles.keys())
}
window.markStatus=()=>[g.journey.pin,g.journey.bearing(input.yaw),g.time]
window.atlas=()=>{
 g.journey.seen=new Set(world.tiles.keys())
 g.journey.guidance='West beacon'
 drawMap(world,g,input.yaw)
 $('chart').hidden=false
}
window.shrikeRun=(stage)=>{
 load(9)
 mode='freeze'
 const only={...world,monsters:world.monsters.filter(a=>a[8]).slice(-1)}
 g=game(9,stage==='patrol'?world:only,event,()=>.5)
 const high=stage==='upper'||stage==='patrol'
 g.p.set(30,high?16.85:1.65,78)
 for(let i=0;i<720;i++){
   g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
   const e=g.enemies.find(a=>a.shrike)
   if(!e)continue
   if(stage==='fall'?e.dazed>0&&!e.recoil:stage==='attack'?e.swoop?.launched&&e.m.distanceTo(g.p)<7:stage==='hover'?i===128:e.tell>.53){
     const d=e.m.clone().sub(g.p)
     input.yaw=Math.atan2(-d.x,-d.z)
     input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
     expiry=0
     render(.3,g.time)
     return [stage,i,g.hp,e.m.toArray()]
   }
 }
 throw Error(stage)
}
window.crossingFight=(s)=>{
 load(9)
 mode='freeze'
 g.p.set(s*30,16.85,-6)
 for(let i=0;i<650;i++){
   g.step(1/120,{x:0,z:-1,pitch:0,yaw:-s*Math.PI/2})
   const guard=g.enemies.find(a=>a.perch&&a.perch.wing)
   if(guard?.lock&&guard.tell>.38){
     const d=guard.m.clone().sub(g.p)
     input.yaw=Math.atan2(-d.x,-d.z)
     input.pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
     expiry=0
     render(.3,g.time)
     return [guard.patrol,g.p.toArray(),g.enemies.length]
   }
 }
 throw Error('Archer never acquired the runner on '+s)
}
window.rideJet=()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.p.set(-96,1.65,120)
 const tick=i=>g.step(1/120,{yaw:0,pitch:0,x:-90-g.p.x,z:138-g.p.z,jumpTap:i===0})
 for(let i=0;i<110;i++)tick(i)
 input.yaw=.54;input.pitch=-.62
 expiry=0
 render(.02,g.time)
 const top=g.p.toArray()
 window.touchDown=()=>{
   for(let i=110;i<240&&!g.ground;i++)tick(i)
   render(.02,g.time)
   return g.p.toArray()
 }
 return top
}
window.rainSpent=()=>{
 g.journey.rainUntil=g.time+4.5
 render(0,g.time)
}
window.rainRun=async()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.p.set(-59,1.65,120)
 input.yaw=Math.PI/2;input.pitch=.05
 const times=[]
 let prev
 for(let i=0;i<180;i++){
   const now=await new Promise(requestAnimationFrame)
   if(i>=30)times.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{yaw:input.yaw,pitch:.05,x:0,z:-1,dashTap:g.p.x< -92})
   render(1/60,g.time)
 }
 times.sort((a,b)=>a-b)
 return {fps:150000/times.reduce((a,b)=>a+b),p95:times[142],hp:g.hp,guards:g.enemies.length,stuns:g.enemies.filter(e=>e.dazed>0).length}
}
window.ashPerf=async (enabled,preview=false)=>{
 load(9)
 mode='freeze'
 input.pitch=.04;input.yaw=0
 const pack=[]
 for(let row=0;row<3;row++)for(let col=0;col<6;col++){
   const type=(row+col)%5
   const x=(col-2.5)*3.9,z=149-row*6
   pack.push({m:V(x,elevation(world.terrain,x,z)+(type===1||type===4?3.5:1.5),z),
    type,size:.89,age:1,phase:col,gait:.5,stride:row,flash:0,tell:0,strike:0,wind:0,charge:0})
 }
 const samples=[]
 let prev
 for(let i=0;i<165;i++){
   const at=await new Promise(requestAnimationFrame)
   if(i>=30)samples.push(at-prev)
   prev=at
   const frame=i%33
   if(!frame){
     g.enemies.splice(0,g.enemies.length,...pack)
   }else if(frame===1){
     for(const e of g.enemies.splice(0,6)){
       if(enabled)ignite({e,weapon:1,source:g.p})
       bits(e.m,colors[e.type],33,12)
       shatter(e.m,colors[e.type])
     }
   }
   g.time+=1/45
   render(1/45,g.time)
   if(preview&&frame===10)return falling.size
   if(frame===12&&falling.size!==(enabled?6:0))throw Error('missing bodies')
   if(frame===32&&falling.size)throw Error('leaking bodies')
 }
 samples.sort((a,b)=>a-b)
 return {enabled,fps:135000/samples.reduce((a,b)=>a+b),p95:samples[128],actors:g.enemies.length}
}
window.liveMoon=()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 input.yaw=0
 input.pitch=-.11
 g.p.set(-298,16.15,90)
 render(.25,0)
 let move=false
 for(let i=0;i<1300;i++){
   const z=g.p.z
   g.step(1/120,{yaw:0,pitch:0,x:0,z:move&&z<118.8?1:0,jump:move&&((z>93&&z<98)||(z>108&&z<113))})
   stepParticles(1/120)
   const e=g.enemies.find(a=>a.patrol===31)
   if(e?.deck?.lunar)move=true
   if(e?.vault?.gap&&e.vault.deck.lunar===4&&e.vault.progress>.68){
     expiry=0
     render(.25,g.time)
     return [g.journey.moons,g.enemies.length,g.hp]
   }
 }
 throw Error('missing pursuit')
}
window.passRun=async(checkSight)=>{
 window.hornPass('sealed')
 g.weapon=3
 const times=[]
 let prev,draws=0,visible,firstSight
 renderer.info.autoReset=false
 for(let i=0;i<195;i++){
   const now=await new Promise(requestAnimationFrame)
   const age=g.time-g.journey.breakTime
   if(age>0 && age<1.6)times.push(now-prev)
   prev=now
   for(let j=0;j<2;j++)g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:age>.15?-1:0,tap:i===1&&j===0})
   recoil*=Math.exp(-12/60)
   shake*=Math.exp(-15/60)
   renderer.info.reset()
   render(1/60,g.time)
   draws=Math.max(draws,renderer.info.render.calls)
   if(checkSight&&age>0&&i%4===0){
     visible=[-188,-186,-184].every(z=>window.sightline(-56,z).length===0)
     firstSight=visible?firstSight??age:undefined
   }
 }
 renderer.info.autoReset=true
 times.sort((a,b)=>a-b)
 return {frames:times.length,firstSight,draws,x:g.p.x,p95:times[Math.floor(.95*times.length)],worst:times.at(-1),fps:1000*times.length/times.reduce((a,b)=>a+b,0)}
}
window.hornPass=(stage)=>{
 load(9)
 mode='freeze'
 const ram=stage==='crash',east=stage==='east',edge=stage==='edge'
 g=game(9,ram?world:{...world,monsters:[]},event,()=>.5)
 g.journey.restore({...g.journey.snapshot(),mask:10})
 g.p.set(east?-44:ram?-71:-88,east?13.65:1.65,-186)
 g.weapon=3
 input.yaw=east?Math.PI/2:edge?-Math.PI/2+.24:-Math.PI/2
 input.pitch=east?-.32:.23
 render(.25,0)
 for(let i=0;i<580;i++){
   const e=g.enemies.find(a=>a.patrol===111)
   g.step(1/120,{yaw:ram?0:input.yaw,pitch:input.pitch,x:0,z:ram&&e?.wind>0&&g.p.z<-180?1:0,tap:!ram&&i===5})
   if(i%2===0){
     stepParticles(1/60)
     blast.update(1/60)
     muzzle.update(1/60,gun,weaponId)
     recoil*=Math.exp(-12/60)
     shake*=Math.exp(-15/60)
   }
   if((stage==='sealed'||stage==='loft')&&i===3)break
   if(g.time-g.journey.breakTime>({open:1.7,crash:.26,early:.12,fall:.59,settle:.95}[stage]??.32))break
 }
 if(stage==='loft'){g.p.set(-43,13.65,-186);input.yaw=Math.PI/2;input.pitch=-.27}
 if(ram){input.yaw=-1.24;input.pitch=.08;g.p.set(-80,3.8,-181)}
 expiry=0
 render(0,g.time)
 render(0,g.time)
 if(stage==='open'){
   for(const z of [-190,-186,-182]){
     const hits=window.sightline(-56,z)
     if(hits.length)throw Error('obscured tunnel '+JSON.stringify(hits.slice(0,3)))
   }
 }
 return [world.fracture.open,g.damageTaken,g.ammo[3],g.journey.impact?.toArray()]
}
window.ramPortrait=(stage)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[[0,22,3,0]]},event,()=>.5)
 input.yaw=0
 input.pitch=0
 render(.25,0)
 let ram
 for(let i=0;i<720;i++){
   const counter=stage==='clash' && ram?.charge>0 && ram.m.distanceTo(g.p)<5 && g.dash<=0
   g.step(1/120,{yaw:0,pitch:0,x:0,z:0,dashTap:counter})
   ram=g.enemies[0]
   if(!ram)continue
   if(stage==='clash')stepParticles(1/120)
   if(stage==='clash'&&ram.stun>0&&ram.stun<1.17)break
   if(stage==='rest'&&ram.age>.63||stage==='brace'&&ram.wind>.25&&ram.wind<.28||stage==='ready'&&ram.wind>0&&ram.wind<.044||stage==='gallop'&&ram.charge>.1&&ram.m.z>143)break
 }
 const side=stage==='gallop'?1.04:.21
 const d=stage==='gallop'?6.1:5.1
 if(stage!=='clash'){
   g.p.set(ram.m.x+Math.sin(side)*d,ram.m.y+.43,ram.m.z+Math.cos(side)*d)
   input.yaw=side
   input.pitch=-.065
 }
 expiry=0
 render(.25,g.time)
 render(0,g.time)
 return {wind:ram.wind,charge:ram.charge,x:ram.m.x,z:ram.m.z,stun:ram.stun}
}
window.stampede=(frame,back)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[[0,22,3,0]]},event,()=>.5)
 input.yaw=back?Math.PI:0
 input.pitch=back?0:-.095
 g.weapon=1
 render(.25,0)
 for(let i=0;i<frame;i++){
   g.step(1/120,{yaw:input.yaw,pitch:input.pitch,x:0,z:0})
   if(i%2===0)stepParticles(1/60)
 }
 expiry=0
 render(.25,g.time)
 const ram=g.enemies[0]
 return [ram.m.toArray(),ram.wind,ram.charge,document.querySelector('.incoming:not([hidden])')?.dataset.kind]
}
window.liveBoarding=()=>{
 load(9)
 mode='freeze'
 g=game(9,world,event,()=>.5)
 g.p.set(168,9.25,-3)
 input.yaw=-1.42
 input.pitch=.08
 for(let n=0;n<1150;n++){
   g.step(1/120,{yaw:0,pitch:0,x:n>=215&&g.p.x>147?-1:0,z:n>=180&&g.p.z>-5.9?-1:0,jump:g.p.x<164&&g.p.x>162})
   if(n%2===0)stepParticles(1/60)
   const e=g.enemies.find(e=>e.patrol===732)
   if(e?.vault?.deck.wing&&e.vault.progress>.78){
     expiry=0
     render(.25,g.time)
     return [e.m.toArray(),g.p.toArray(),g.hp]
   }
 }
 throw Error('patrol did not cross')
}
window.galleyFang=(u,up,behind)=>{
 load(9)
 mode='freeze'
 const deck=world.spans.find(b=>up?b.ship:b.wing&&b.x>0)
 g=game(9,{...world,monsters:[[(up?165:141)/6,-1,0,15,null,deck]]},event,()=>.5)
 g.journey.fired=true
 g.p.set(up?165:141,deck.h+1.65,-6)
 g.step(1/120,{x:0,z:0,pitch:0,yaw:0})
 g.p.set(up?146.6:165.1,up?16.85:9.25,-6)
 input.yaw=up===behind?Math.PI/2:-Math.PI/2
 input.pitch=behind?0:u<.35?-.58:up?.07:.63
 g.weapon=1
 render(.25,0)
 for(let i=0;i<580;i++){
   g.step(1/120,{x:0,z:0,pitch:input.pitch,yaw:input.yaw})
   stepParticles(1/120)
   const e=g.enemies[0]
   if(e?.vault?.gap && e.vault.progress>=u){
     expiry=0
     render(.25,g.time)
     return [e.vault.to.toArray(),e.m.toArray(),document.querySelector('.incoming:not([hidden])')?.dataset.kind]
   }
 }
 throw Error('missed boarding jump')
}
window.moonFang=(u,behind)=>{
 load(9)
 mode='freeze'
 const deck=world.spans.find(b=>b.lunar===1)
 g=game(9,{...world,monsters:[[-298/6,15,0,3,null,deck]]},event,()=>.5)
 g.p.set(-283.6,16.15,92.4)
 input.yaw=behind?-1.57:1.57
 input.pitch=behind?-.08:.08
 g.weapon=1
 render(.25,0)
 for(let i=0;i<660;i++){
   g.step(1/120,{x:0,z:0,pitch:input.pitch,yaw:input.yaw})
   stepParticles(1/120)
   const e=g.enemies[0]
   if(e?.vault?.gap && e.vault.progress>=u){
     expiry=0
     render(.25,g.time)
     return [e.vault.to.toArray(),g.p.toArray(),document.querySelector('.incoming:not([hidden])')?.dataset.kind]
   }
 }
 throw Error('missed Moonwalk jump')
}
window.pursuitShot=(u,west)=>{
 load(9)
 mode='freeze'
 const z=west?19:63
 const deck=world.spans.find(b=>b.walk&&b.x===-30&&Math.abs(z-b.z)<b.d)
 g=game(9,{...world,monsters:[[-5,z/6,0,0,null,deck]]},event,()=>.5)
 const yaw=west?0:Math.PI
 g.p.set(-28,deck.h+1.65,west?49:32)
 g.weapon=1
 input.yaw=yaw
 input.pitch=0
 render(.25,0)
 for(let i=0;i<720;i++){
   g.step(1/120,{x:0,z:0,pitch:0,yaw})
   stepParticles(1/120)
   const e=g.enemies[0]
   if(e?.vault?.gap && e.vault.progress>=u){
     const d=e.m.clone().sub(g.p).normalize()
     input.yaw=Math.atan2(-d.x,-d.z)
     input.pitch=Math.asin(d.y)*.52
     expiry=0
     render(.25,g.time)
     return [e.vault.progress,e.m.toArray(),e.vault.to.toArray()]
   }
 }
 throw Error('missed chapel jump')
}
window.vaultShot=(progress,back,intercept)=>{
 load(9)
 mode='freeze'
 g=game(9,{...world,monsters:[[-5,13,0,0]]},event,()=>.5)
 g.p.set(-30,16.85,78)
 if(intercept)g.weapon=1
 let landed=false
 for(let i=0;i<600;i++){
  const a=g.enemies[0]?.vault
  g.step(1/120,{x:0,z:a&&g.p.z<78+back?1:0,pitch:0,yaw:0})
  const e=g.enemies[0]
  if(a&&!e.vault)landed=true
  if(e?.vault?.progress>=progress||landed){
   input.yaw=.88;input.pitch=progress<.5?-.44:.15
   if(back){input.yaw=.26;input.pitch=progress<.5?-.19:-.045}
   if(intercept){
    const d=e.m.clone().sub(g.p).normalize()
    input.yaw=Math.atan2(-d.x,-d.z);input.pitch=Math.asin(d.y)
    if(intercept!=='aim'){
      render(.016,g.time)
      g.step(1/120,{x:0,z:0,pitch:input.pitch,yaw:input.yaw,shoot:true})
      if(g.kills!==1)throw Error('Fang not intercepted')
      if(intercept==='fire')render(.001,g.time)
      if(typeof intercept==='number'){
       for(let i=0;i<intercept;i++){
        g.step(1/120,{x:0,z:0,pitch:input.pitch,yaw:input.yaw})
        if(i%5===0)render(5/120,g.time)
       }
       if(falling.size!==Number(intercept<82))throw Error('wrong ash lifetime')
      }
    }
   }
   expiry=0;render(typeof intercept==='number'?.008:intercept==='fire'?.015:.32,g.time)
   return {hp:g.hp,damage:g.damageTaken,player:g.p.toArray(),fang:e.m.toArray(),landed}
  }
 }
 throw Error('Fang missed vault')
}
window.follow=(x,z,pitch,yaw,name,y,architecture)=>{
 load(9)
 mode='freeze'
 const j=g.journey
 j.guidance=name
 if(name==='Marker'){
  j.seen=new Set(world.tiles.keys())
  j.place(-5,-1,true)
 }
 g.p.set(x,(y??elevation(world.terrain,x,z))+1.65,z)
 input.pitch=pitch;input.yaw=yaw
 g.step(1/120,{x:0,z:0,pitch,yaw})
 if(architecture)g.enemies.length=0
 expiry=0
 render(.31,g.time)
 return j.bearing(yaw)?.name
}
window.inspect=(x,z,pitch,yaw,y,ring,at=5)=>{
mode='freeze'
g.p.set(x,(y??elevation(world.terrain,x,z))+1.65,z);input.pitch=pitch;input.yaw=yaw
expiry=0;g.time=at;g.enemies.length=0;g.journey.step(()=>{},()=>false)
if(ring===8)g.bells[ring].last=4.8
render(.33,3)
return [renderer.info.memory.geometries,g.p.toArray()]
}`
          )
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5197, hmr: false },
})
await server.listen()
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
  // Never capture the desktop pointer during headless playback.
  await p.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {},
      configurable: false,
    })
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(String(e))
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      const message = m.text().slice(0, 600)
      if (/Shader Error|VALIDATE_STATUS|GL_INVALID/.test(message)) errors.push(message)
      console.log(message)
    }
  })
  await p.goto(server.resolvedUrls.local[0])
  const img = async (name) => {
    await p.waitForTimeout(340)
    return p.screenshot({ path: 'review/' + process.argv[2] + '-' + name + '.png' })
  }
  if(process.argv.includes('cinderstudy')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const range of [0,14]) {
      await p.evaluate(()=>window.cinderStudy(-1,0))
      const report=[]
      for (const age of [0,6,12,18,24,28,32,36,40,44,48,54,60,68,76]){
        report.push(await p.evaluate(args=>window.cinderStudy(...args),[age,range]))
        if([0,12,24,28,32,40,48,60].includes(age))await p.screenshot({path:'review/'+process.argv[2]+'-'+(range?'far':'near')+age+'.png'})
      }
      console.log(JSON.stringify(report))
      // The shell must remain legible for the first few frames, then
      // expose the line of fire without a second white-hot flash.
      assert(report[2][3]>22)
      assert(report.filter(([age])=>age>=18).every(([, ,hot])=>hot<6))
      if(!range)assert(report.filter(([age])=>age>=40).every(row=>row[5]<15))
    }
    assert.deepEqual(errors,[])
  }else if(process.argv.includes('bellportrait')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const tick of [0,86,145,192,209,221,262]){
      const state=await p.evaluate(t=>window.bellPortrait(t,true),tick)
      if(!tick)continue
      assert.equal(state.draws,1)
      assert(state.triangles<30000)
      assert.equal(state.mines,tick<210?0:2)
      if(tick===209)assert(state.charge>.98)
      console.log(tick,state)
      await img('bell'+tick)
      if(tick===192||tick===262){
        await p.evaluate(t=>window.bellPortrait(t,false),tick)
        await img('lane'+tick)
      }
    }
    console.log(await p.evaluate(()=>window.stormBench()))
    assert.deepEqual(errors,[])
  }else if (process.argv.includes('storm')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['bell', 'pods', 'lock'].entries()) {
      console.log(name, await p.evaluate((n) => window.storm(n), i))
      await img(name)
    }
    console.log(await p.evaluate(() => window.stormBench()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('track')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.keyboard.press('Tab')
    await p.evaluate(() => window.nearDoor())
    await img('offer')
    await p.keyboard.press('g')
    const [mask, first, time] = await p.evaluate(() => window.gateStatus())
    assert.equal(mask, 10)
    assert.equal(first, 'Hoist wheel')
    await img('guide')
    for (const [label, name] of [
      ['key', 'Ember key'],
      ['back', 'Return to gate'],
    ]) {
      await p.evaluate(() => window.takeKey())
      assert.deepEqual(await p.evaluate(() => window.gateStatus()), [10, name, time])
      await img(label)
    }
    await p.keyboard.press('g')
    assert.equal((await p.evaluate(() => window.gateStatus()))[0], 0)
    await p.evaluate(() => window.nearDoor(15, -241))
    await p.keyboard.press('g')
    await p.keyboard.press('f')
    await img('north')
    await p.keyboard.press('Tab')
    await p.waitForFunction(() => document.querySelector('#objective').textContent.includes('BLACK SUN'))
    await img('hud')
    await p.keyboard.press('Tab')
    await p.keyboard.press('r')
    assert.equal((await p.evaluate(() => window.gateStatus()))[0], 0)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('padart')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['mirror', 0, -9, 4, 0.09, 'East'],
      ['choir', 17, 12, 2, 0.19, 'West'],
      ['chapel', 9, 7, 9, 0.04],
      ['approach', 9, 0, 6, -0.13],
      ['both', 9, 13, 16, 0.47],
      ['north', 9, 7, 9, 0.12, 'North'],
      ['west', 9, 7, 9, 0.12, 'West'],
      ['archive', 13, 8, 7, 0.21],
      ['slope', 12, 9, -7, 0.05],
      ['ship', 6, -7, -3, 0.18],
      ['glass', 19, 0, -10, -0.27],
      ['rail', 16, 2, 12, 0.16],
    ]) {
      await p.evaluate((args) => window.launchView(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('padmap')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.keyboard.press('Tab')
    for (const [name, x, z, moves] of [
      ['hall', 138, -180, ['s', 's', 's', 's', 's', 's']],
      ['archive', -270, 120, ['a', 'a']],
      ['dock', 144, -6, ['d', 'd']],
      ['nave', 6, -174, ['w', 'w', 'w', 'w']],
      ['glass', 138, -180, ['w', 'w']],
      ['chapel', 12, 6, ['Shift+d']],
    ]) {
      await p.evaluate(([x, z]) => window.padStudy(x, z), [x, z])
      for (const key of ['c', '=', ...moves]) await p.keyboard.press(key)
      await img(name)
      if (name === 'glass') continue
      await p.keyboard.press('e')
      const [pin, bearing, time] = await p.evaluate(() => window.markStatus())
      console.log(name, pin?.flight, bearing?.name)
      assert(pin?.flight && bearing?.name.startsWith('Launch '))
      if (name === 'archive' || name === 'chapel') {
        await p.keyboard.press('e')
        const [other, guide, t] = await p.evaluate(() => window.markStatus())
        assert(other.flight !== pin.flight && guide.name === 'Launch north' && t === time)
        await img(name + 'Alt')
      }
      await p.keyboard.press('Backspace')
      assert(!(await p.evaluate(() => window.markStatus()))[0])
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('harpmap')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const press = async (...codes) => {
      for (const code of codes) await p.keyboard.press(code)
    }
    for (const [name, ...args] of [
      ['launch', 143, 91, 1.65, Math.PI / 2, 0.18, 0],
      ['land', 122, 90, 19.5, Math.PI / 2, -0.26, 0],
      ['side', 133, 110, 1.65, 0.43, 0.28, 0],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    await p.evaluate(() => {
      window.harpPlay()
    })
    await press('Tab')
    await p.evaluate(() => window.harpMap())
    await press('c', 'Shift+a', 'Shift+a', 'Space')
    const [pin, bearing] = await p.evaluate(() => window.markStatus())
    assert.deepEqual(pin, { x: 12, z: 15, upper: true })
    assert.equal(bearing.name, 'Launch west')
    await img('map')
    await press('q', 'Backspace', 'Space')
    assert(!(await p.evaluate(() => window.markStatus()))[0])
    await press('a', 'a', 'Space')
    const [lower] = await p.evaluate(() => window.markStatus())
    assert.deepEqual(lower, { x: 10, z: 15, upper: false })
    await img('floor')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('supplymap')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.waitForTimeout(380)
    await p.keyboard.press('Tab')
    await p.evaluate(() => window.ammoStudy())
    const status = () => p.evaluate(() => window.ammoStatus())
    const state = await status()
    assert.equal(state[1], 'Marker')
    for (const [key, label] of [
      ['2', 'shells'],
      ['4', 'rockets'],
      ['3', 'cells'],
    ]) {
      await p.keyboard.press(key)
      const current = await status()
      console.log(current)
      assert.deepEqual(current, [+key - 1, label, 'Marker', 0, state[4]])
    }
    await img('map')
    await p.keyboard.press('c')
    await p.keyboard.press('=')
    await img('local')
    await p.keyboard.press('Backspace')
    assert.equal((await status())[1], 'Marker')
    await p.keyboard.press('Tab')
    await p.keyboard.press('3')
    await p.waitForFunction(()=>window.ammoStatus()[1]==='cells')
    assert.equal((await status())[1], 'cells')
    await img('cells')
    assert.equal(await p.locator('.slot.dry.tracking em:visible').count(),1)
    await p.keyboard.press('3')
    await p.waitForFunction(()=>window.ammoStatus()[1]==='Marker')
    await p.locator('.slot.tracking').waitFor({state:'detached'})
    assert.equal((await status())[1], 'Marker')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('maptest')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const press = async (...codes) => {
      for (const code of codes) await p.keyboard.press(code)
    }
    await press('Tab', 'r')
    await img('start')
    await p.evaluate(() => window.dockMap())
    await press('c', 'Shift+d', 'd', 'Space')
    const [pin, bearing, t] = await p.evaluate(() => window.markStatus())
    console.log(pin, bearing, t)
    assert.equal(bearing.name, 'Launch pad')
    await img('dock')
    await press('q', 'Space')
    await p.mouse.wheel(0, -120)
    await img('floor')
    const [lower, direct, paused] = await p.evaluate(() => window.markStatus())
    assert.equal(lower.upper, false)
    assert.equal(direct.name, 'Marker')
    assert.equal(t, paused)
    await press('f')
    await img('full')
    await press('Backspace', 'Tab')
    assert(!(await p.evaluate(() => window.markStatus()))[0])
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('spring')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [n, name] of [
      [0, 'deck'],
      [58, 'run'],
      [105, 'leap'],
      [92, 'land'],
    ]) {
      const result = await p.evaluate((n) => window.windJump(n), n)
      console.log(name, result)
      if (name === 'land') assert(result[1] && Math.abs(result[0][1] - 16.85) < 0.01)
      await img(name)
    }
    await p.evaluate(() => window.windMap())
    for (const key of ['Tab', 'c', '=']) await p.keyboard.press(key)
    await img('wind-map')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('dock')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['berth', 130, 0, 0.33, -Math.PI / 2],
      ['prow', 168, 46, 0.45, 0],
      ['keel', 143, -6, 0.12, -1.84],
      ['deck', 165, 17, 0.29, 0, 7.6],
      ['hoist', 201, 43, 0.23, 0.69],
    ]) {
      console.log(name, await p.evaluate((a) => window.inspect(...a), args))
      await img(name)
    }
    for (let i = 0; i < 2; i++) {
      console.log(await p.evaluate((n) => window.board(n), i))
      await img(i ? 'guns' : 'seal')
    }
    assert.deepEqual(await p.evaluate(() => window.finalPair(false)), [0, 17, 13, 9])
    await img('final')
    assert.deepEqual(await p.evaluate(() => window.finalPair(true)), [0])
    await img('spent')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('liftjump')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['approach', 'rise', 'apex', 'ring', 'land'].entries()) {
      const s = await p.evaluate((i) => window.liftStudy(i), i)
      console.log(name, s)
      if (i === 2) assert(s.p[1] > 23 && !s.ground)
      if (i === 4) assert(s.armor === 75 && s.ground && Math.abs(s.p[1] - 16.85) < 0.01)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('spectrum')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['ready', 'split', 'spent'].entries()) {
      const state = await p.evaluate((i) => window.spectrum(i), i)
      console.log(name, state)
      await img(name)
      assert.equal(state.lamps, i === 0 ? 3 : 0)
      if (i === 1) assert.deepEqual(state.damage, [65, 65, 65])
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('magnet')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const i of [0, 6, 9, 12, 16, 24]) {
      const ammo = await p.evaluate((n) => window.magnetic(n), i)
      console.log(i, ammo)
      if (i === 24) assert.deepEqual(ammo, [5, 37, 1])
      await img('dash' + i)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('gappack')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const i of [1, 205, 245, 273, 308, 343, 374]) {
      console.log(i, await p.evaluate((n) => window.gapPack(n), i))
      await img('frame' + i)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('anneal')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['plate', 114, 150, 16.85, 2.55, -0.49],
      ['vent', 150, 144, 7.65, 1.57, -0.03],
      ['harp', 113, 88, 16.85, Math.PI, -0.13],
      ['leap', 114, 114, 16.85, Math.PI, -0.16],
      ['glass', 114, 157, 16.85, 1.98, -0.28],
      ['ramp', 143, 144, 7.65, 1.57, 0.29],
      ['under', 130, 102, 1.65, 0.58, 0.54],
      ['back', 114, 156, 16.85, 0, -0.08],
      ['kiln', 72, 151, 1.65, -1.51, 0.35],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args, 0), args)
      await img(name)
    }
    for (const [i, name] of ['flight', 'arrive', 'jump', 'peak', 'north', 'finish'].entries()) {
      const state = await p.evaluate((i) => window.rideFirebird(i), i)
      console.log(name, state)
      if (i === 5) assert(!state.pin && state.hp > 0 && state.landmark === 'Harp Bridge')
      await img(name)
    }
    for (const [i, name] of ['aim', 'shot'].entries()) {
      const state = await p.evaluate((i) => window.firebirdFight(i), i)
      console.log(name, state)
      assert(i ? state.age === 0 && state.kills > 0 : state.targets > 0)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('kiln')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['mouth', 34, 154, 1.65, -1.82, 0.15],
      ['kiln', 56, 156, 1.65, -1.97, 0.31],
      ['ledge', 84, 193, 8.65, 0, 0.14],
      ['east', 116, 156, 1.65, 1.87, 0.22],
      ['rose', 62, 170, 1.65, -2.54, 0.39],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args, 0), args)
      await img(name)
    }
    for (const [stage, name] of ['portal', 'emerge', 'pressure'].entries()) {
      const state = await p.evaluate((stage) => window.horde(stage, false, true), stage)
      console.log(name, state)
      if (stage === 2) assert(state.actors >= 4)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('sabotage')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, counter] of [
      ['lob', 224],
      ['armed', 277],
      ['fuse', 314],
      ['late', 374],
      ['impact', 318, true],
      ['clear', 374, true],
      ['side', 350, 'left'],
      ['safe', 374, 'left'],
    ]) {
      const state = await p.evaluate((a) => window.sabotage(...a), [n, counter])
      console.log(name, state)
      assert.equal(state.hurt, name === 'late' ? 20 : 0)
      assert(state.ride)
      assert.equal(
        state.mines[0]?.[0],
        name === 'lob' ? 'lob' : ['armed', 'fuse', 'side'].includes(name) ? 'attached' : undefined,
      )
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('echo')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, args] of [
      ['under', [268, -14, 0.42, 0]],
      ['across', [284, -32, -0.17, Math.PI / 2, 10.4]],
      ['tee', [279, -23, -0.33, 0, 10.4]],
      ['centre', [258, -38, -0.55, Math.PI, 10.4]],
      ['loft', [279, -19, -0.12, 0, 10.4]],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    for (const n of [0, 220, 283, 310, 327, 353, 411]) {
      const state = await p.evaluate((n) => window.bellowsStudy(n, true), n)
      console.log(n, state)
      if (n === 310) assert(state.ring > 0 && state.reflect < 0)
      if (n === 327) assert(state.reflect > 5.9)
      if (n === 411) assert(state.reflect > 5 && state.reflect < 5.4)
      await img('echo' + n)
    }
    await p.evaluate(() => window.inspect(274, -23, 0.56, -0.5, 0, 8))
    await img('lit')
    await p.evaluate(() => window.inspect(259, -23, 0.44, 0))
    await img('below')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('tickstudy')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const old = await p.evaluate(() => window.tickStudy(10, true))
    assert(Math.abs(old.dir[0] - Math.sin(0.41) * 41) < 1e-6)
    assert(Math.abs(old.travel - 4.1) < 1e-6)
    await img('legacy')
    for (const rate of [10, 30, 60, 120, 240]) {
      const state = await p.evaluate((rate) => window.tickStudy(rate), rate)
      console.log(rate, state)
      assert.equal(state.clock.tick, 12)
      assert.equal(state.rejected, 1400)
      assert(Math.abs(state.aim + 0.41) < 1e-6)
      assert(Math.abs(state.dir[0]) < 1e-6 && state.dir[2] === -41)
      assert(Math.abs(state.travel - (41 * 9) / 120) < 1e-6)
      if (rate === 10 || rate === 240) await img('turn' + rate)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('homeMap')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const side of [-1, 1])
      for (const final of [false, true]) {
        await p.evaluate(([s, f]) => window.homeMap(s, f), [side, final])
        await img((side < 0 ? 'west' : 'east') + (final ? 'Sun' : 'road'))
      }
    assert.deepEqual(errors, [])
  } else if(process.argv.includes('intercept')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    const disarm=await p.evaluate(()=>window.sightMine(false))
    assert.equal(disarm,'lock')
    await img('turn')
    const after=await p.evaluate(()=>window.sightMine(true))
    console.log('disarm',after)
    assert(after[0]===0&&after[1]===13&&after[2]>-225)
    for(const dodge of [false,true]){
      for(const tick of [0,274,318,360,382,407,422,441,459]){
        const state=await p.evaluate(args=>window.keelFight(...args),[tick,true,dodge])
        if(tick)await img((dodge?'cut':'run')+tick)
        if(tick===459){
          console.log(state)
          assert.equal(state.damage,dodge?0:16)
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('keelsalvo')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const dodge of [false,true]){
      for(const tick of [0,328,370,397,428,444,446,448,450,452,456]){
        const state=await p.evaluate(args=>window.keelFight(...args),[tick,false,dodge])
        if(tick)await img((dodge?'cut':'run')+tick)
        if(tick===456){
          console.log(state)
          assert.equal(state.damage,dodge?0:22)
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('bowrun')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const tick of [0,233,251,277,321,369,402,451,498,551,575]){
      const state=await p.evaluate(t=>window.bowRun(t),tick)
      if(tick)await img('bow'+tick)
      console.log(JSON.stringify(state))
      if(tick===575)assert(state.jump&&state.bow&&state.slam&&Math.abs(state.pos[0]+228)<1&&state.damage===0&&state.kills===2)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('keelfight')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const outer of [false,true]){
      for(const tick of [0,114,177,218,264,333,384,480]){
        const state=await p.evaluate(args=>window.keelFight(...args),[tick,outer])
        if(tick)await img((outer?'outside':'jump')+tick)
        if(tick===480){
          console.log(state)
          assert(state.hp>0 && state.pos[0]>-224 && state.boarded===!outer)
          if(outer)assert(state.pos[1]>8)
          assert(state.threats.includes(outer?607:615))
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('swipetest')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(let i=0;i<195;i++){
      const state=await p.evaluate(n=>window.rakeFilm(n),i)
      if([62,66,69,72,76,80,170,179,187].includes(i))await img('spin'+i)
      if(i===69||i===179)assert.equal(state.side,i===69?-1:1)
    }
    for(const evade of [false,true])for(const i of [0,77,85,96,105,117,131]){
      const state=await p.evaluate(a=>window.rushWarning(...a),[i,evade])
      if([85,105,117].includes(i))await img((evade?'evade':'back')+i)
      if(i===85||i===117)console.log(evade,i,state)
      if(i===85)assert(state.claw)
      if(i===117)assert.equal(state.hp,evade?100:96)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('tideclock')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const tick of [0,571,576,619,730,860,927,935,943,956,1002,1310]){
      const state=await p.evaluate(t=>window.soundingRun(t,true,true),tick)
      if(tick)await img('tide'+tick)
      if(tick===935||tick===1310)console.log(state)
      if(tick===935)assert(state.held>=6)
      if(tick===1310)assert((state.mask&16)&&state.kills>0)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('hall')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const tick of [0,130,270,375,520,720,850,1020,1240,1370]){
      const state=await p.evaluate(a=>window.soundingRun(...a),[tick,process.argv.includes('combat')])
      await img('hall'+tick)
      if(tick===520||tick===1370)console.log(state)
      if(tick===1370)assert(state.mask&16)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('sluicerun')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const tick of [0,519,543,575,600,616,628,657,752,876,990,1112,1220,1300]){
      const state=await p.evaluate(n=>window.channelRun(n),tick)
      if(tick)await img('run'+tick)
      if(tick===616||tick===657||tick===1300)console.log(state)
      if(tick===657)assert(state.open&&state.pos[0]>-217)
      if(tick===1300)assert(state.mask&16)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('breakwater')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [name,...args] of [
      ['channel',-230,1.65,-345,-1.47,.12],
      ['door',-218,1.65,-345,-1.57,.14],
      ['crest',-224,7.87,-360,-1.84,.04],
      ['flask',-220,1.65,-329,-1.31,.1],
      ['court',-165,10.65,-339,1.48,-.06],
      ['prow',-246,9.25,-355,-2,-.21]
    ]) {
      await p.evaluate(a=>window.keelStudy(...a),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('keel')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const [name,...args] of [
      ['approach',-268,1.65,-335,-.95,.16],
      ['side',-264,1.65,-345,-1.34,.19],
      ['beam',-255,1.65,-345,-1.5,.04],
      ['channel',-269,1.65,-367,-2.16,.19],
      ['bow',-245,1.65,-370,3.04,.24],
      ['rear',-219,1.65,-332,1.08,.14]
    ]){
      await p.evaluate(a=>window.keelStudy(...a),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('bankrun')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    const combat=process.argv.includes('combat')
    for(const high of [false,true]){
      for(const tick of high?[0,210,535,735,948]:[0,130,260,516]){
        const state=await p.evaluate(args=>window.bankRun(...args),[high,tick,combat])
        if(tick)await img((high?'stair':'pass')+tick)
        if(!tick)assert(state.lights.every(n=>n>.8))
        if(tick===(high?948:516)){
          console.log(state)
          assert(state.hp>0 && state.pos[2]< -325)
          assert(state.lights[high?0:1]<.2 && state.lights[high?1:0]>.8)
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('bankfork')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const [name,...args] of [
      ['fork',-281,1.65,-282,1.16,.13],
      ['choice',-283,1.65,-280,1.04,.24],
      ['flask',-289,1.65,-283,1.03,.12],
      ['low',-300,1.65,-288,0,.1],
      ['high',-326,1.65,-282,.42,.26],
      ['vault',-336,10.65,-310,0,.07],
      ['out',-300,1.65,-322,0,.09]
    ]){
      await p.evaluate(a=>window.bankFork(...a),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('shoal')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    const live=process.argv.includes('combat')
    for(const n of [0,76,185,305,418,508,630,747,848]){
      const state=await p.evaluate(([n,live])=>window.shoalStudy(n,live),[n,live])
      if(n)await img('reef'+n)
      console.log(n,state)
      assert.equal(state.shoal,n!==848)
      if(n===848){
        assert(state.wait>21 && state.hp>0)
        if(live)assert(state.actors>=40)
        else assert.equal(state.hp,72)
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('wakeride')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const n of [0,601,767,800,860,884,930]){
      const state=await p.evaluate(n=>window.boneWake(n,false,true),n)
      if(n)await img('ride'+n)
      console.log(n,state)
      if(n===800)assert(state.ride)
      if(n===930)assert(state.hp>0 && !state.ride && Math.abs(state.pos[0]+214)<.1 && state.kills===3)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('bonewake')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [0, 601, 712, 727, 746, 761, 773, 789, 804, 832, 951, 2165]) {
      const state = await p.evaluate((n) => window.boneWake(n), n)
      if (n) await img('wave' + n)
      if (n === 832 || n === 2165) {
        console.log(state)
        assert.equal(state.kills, 3)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('blindray')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const jump of [false,true])for(const tick of [0,148,164,176,184,199,211,228,248]){
      const state=await p.evaluate(([t,j])=>window.blindSurge(t,j),[tick,jump])
      if(tick) await img((jump?'jump':'run')+tick)
      const cue=p.locator('.incoming[data-kind=surge]:not([hidden]) svg:visible')
      if(tick===148)assert.equal(await cue.count(),1)
      if(tick===176)assert.equal(await p.locator('.incoming[data-kind=surge].urgent:not([hidden]) svg:visible').count(),1)
      if(jump&&tick===211)assert.equal(await cue.count(),0)
      if(tick===248){console.log(state);assert.equal(state.hit,jump?0:18)}
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('raystudy')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [choice,frames] of [
      ['near',[0,91,157,200,234]],['stand',[0,152,229,266,280,308]],['jump',[0,272,292,308]],['cut',[0,192,308]]
    ])for(const tick of frames){
      const state=await p.evaluate(([t,c])=>window.rayStudy(t,c),[tick,choice])
      if(tick) await img(choice+tick)
      if(tick===308){
        console.log(choice,state)
        assert.equal(state.damage,choice==='stand'?18:0)
        if(choice==='cut')assert(state.stun>0)
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('lockrun')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const tick of [0,68,124,170,213,268,320,386,450,510]) {
      const state=await p.evaluate(n=>window.runLock(n),tick)
      await img('pass'+tick)
      if(tick===268)assert.equal(state.where,'Whalebone Lock')
      if(tick===510){console.log(state);assert(state.at[2]<-277&&state.hp>0&&state.active>0)}
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('stairpixels')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    await p.evaluate(()=>window.stairBaseline())
    for (const tick of [0,98,154,245,325,408,480,521,552,604,720]){
      console.log(tick,await p.evaluate(t=>{window.skiffRun(t);return window.stairPixels()},tick))
    }
    for(const [name,...a] of [
      ['armor',-335,-285,.15,0],['lower',-305,-281,.19,1.04],
      ['hub',0,39,.06,0],['high',30,111,-.25,0,15.2],['fountain',275,-207,-.21,.2,7.7],
      ['west',-270,72,.14,Math.PI],['east',249,-32,.04,0,10.4]
    ]){
      console.log(name,await p.evaluate(([x,z,pitch,yaw,y])=>{
        window.follow(x,z,pitch,yaw,null,y,true)
        const diff=window.stairPixels()
        window.forceMirror=true
        return diff
      },a))
      for(const full of [true,false]){
        await p.evaluate(flag=>window.skiffRedraw(flag),full)
        await img(name+(full?'All':'Split'))
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('staircompare')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    console.log('stairs / triangles',await p.evaluate(()=>window.stairBaseline()))
    const runs=[]
    for (const full of [true,false,false,true,true,false]){
      const r=await p.evaluate(flag=>{window.fullStairs=flag;return window.skiffPerf()},full)
      assert.equal(r.peak,37)
      assert.equal(r.scale,1)
      runs.push({...r,full})
      console.log(full?'whole':'split',Math.round(r.fps),r.p95.toFixed(1),r.slow,r.triangles,r.draws)
    }
    for(let i=0;i<6;i+=2){
      const [a,b]=runs.slice(i,i+2).sort((a,b)=>Number(b.full)-Number(a.full))
      assert(b.triangles<a.triangles*.76)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('skiffperf')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const profile of [true,false,false])console.log(await p.evaluate(flag=>window.skiffPerf(flag),profile))
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('burststudy')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const kind of ['remote','wall','catch','close'])for(const age of [0,4,10,17,28,44]){
      const state=await p.evaluate(([k,t])=>window.burstStudy(k,t),[kind,age])
      if(!age){console.log(kind,state);assert.equal(state.caught,kind==='catch')}
      if(age)await img(kind+age)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('skiffshot')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const burst of [false,true]) for(const tick of (burst?[0,190,201,222]:[0,116,130,148,164,176,190,211,228,245,268,290])){
      const state=await p.evaluate(([t,b])=>window.skiffShot(t,b),[tick,burst])
      if(tick)await img((burst?'burst':'fly')+tick)
      if([164,190,222,228,290].includes(tick)){
        console.log(tick,state)
        const marker=p.locator('#catchLock')
        if(tick===164||tick===190){
          assert(await marker.isVisible())
          assert.equal(await marker.getAttribute('data-total'),'3')
          assert.equal(await marker.getAttribute('data-hits'),tick===164?'0':'3')
        }
        if(tick===228)assert(await p.locator('#catchLock.tracking[data-total="2"][data-hits="1"]').isVisible())
        if(tick>=222&&tick!==228){
          assert.equal(state.kills,burst?3:0)
          assert(await marker.isHidden())
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('skiffrun')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for(const tick of [0,98,154,245,325,408,480,521,552,604,720]){
      const state=await p.evaluate(t=>window.skiffRun(t),tick)
      await img('deck'+tick)
      if(tick===480){console.log(state);assert.equal(state.landmark,'Finwalk');assert.equal(state.rockets,6)}
      if(tick===720){console.log(state);assert(state.at[2]<-325&&state.n>=30);assert.equal(state.rockets,7)}
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('finwalk')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [name,...a] of [
      ['pool',-312,-277,.25,-.27],
      ['drop',-332,-300,-.12,-Math.PI/2],
      ['lip',-315,-300,-.3,-1.98,9],
      ['inlet',-294,-284,.26,.38],
      ['arch',-294,-300,-.22,0,9],
      ['stair',-322,-281,.26,.66],
    ]) {
      await p.evaluate(([x,z,pitch,yaw,y])=>window.follow(x,z,pitch,yaw,null,y,true),a)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('lagoon')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name,...a] of [
      ['west',-348,-234,.08,-Math.PI/2],
      ['bank',-332,-234,.08,-Math.PI/2],
      ['south',-318,-234,.17,Math.PI],
      ['north',-318,-231,.17,0],
      ['inlet',-347,-193,.08,0],
      ['east',-289,-223,.09,1.13],
    ]) {
      await p.evaluate(v=>window.follow(...v,null,undefined,true),a)
      await img(name)
    }
    for (const [name,...a] of [
      ['locked',-318,-234,.08,0,3],
      ['open',-318,-234,.08,0,15],
      ['entrance',-325,-230,.31,-.34,15],
      ['exit',-318,-272,.28,Math.PI,15],
      ['ribs',-318,-250,.4,Math.PI,15],
      ['shield',-316,-243,.28,-2.93,15],
      ['spent',-318,-234,.48,-2.6,15],
    ]) {
      await p.evaluate(v=>window.lockView(...v),a)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('pearlhunt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const counter of [false,true]) {
      for (const tick of counter?[0,395,428,465,578,611,637,645,658,689,780]:[0,395,442,461,505,780]) {
        const state=await p.evaluate(([t,c])=>window.pearlHunt(t,c),[tick,counter])
        if(tick) await img((counter?'counter':'wait')+tick)
        if(tick===780){
          console.log(state)
          assert(counter?state.damage===0&&state.fallen&&state.reaver>0:state.damage>=14)
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('marrowhunt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['eye', -184, -252, 0.28, -2.86, 6.86],
      ['tail', -219, -252, 0.19, -2.06],
      ['frieze', -208, -255, 0.19, 2.87],
      ['jaw', -176, -252, 0.25, 2.34, 6.86],
    ]) {
      await p.evaluate((a) => window.follow(...a.slice(0, 4), null, a[4], true), args)
      await img(name)
    }
    for (const pack of [false, true]) {
      for (const tick of pack
        ? [0, 292, 349, 373, 613, 727, 810, 880]
        : [0, 1040, 1086, 1140, 1170, 1203, 1330]) {
        const state = await p.evaluate(([t, m]) => window.marrowHunt(t, m), [tick, pack])
        if (tick) await img((pack ? 'pack' : 'jump') + tick)
        if (tick === 1140) assert.equal(state.active, 1)
        if (tick === 880 || tick === 1330) {
          console.log(tick, state)
          assert(state.damage > 0 && state.climbers >= (pack ? 4 : 1))
        }
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('marrow')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['vault', -144, -281, 0.19, Math.PI],
      ['spring', -138, -252, 0.35, Math.PI / 2],
      ['lip', -196, -252, 0.02, -Math.PI / 2],
      ['arch', -181, -252, 0.09, -Math.PI / 2, 6.86],
      ['back', -150, -252, 0.08, Math.PI / 2, 6.86],
      ['river', -144, -232, 0.14, 0],
    ]) {
      await p.evaluate((a) => window.follow(...a.slice(0, 4), null, a[4], true), args)
      await img(name)
    }
    await p.evaluate(() => window.silkRun(-1, 0, 'ride'))
    const state = await p.evaluate(() => window.silkRun(-1, 2.78, 'ride'))
    console.log(state)
    await img('weaver')
    for (const from of [-198, -138])
      for (const marker of [false, true]) {
        const tip = await p.evaluate(([x, m]) => window.marrowMap(x, m), [from, marker])
        await img((marker ? 'marker' : 'jump') + from)
        if (marker) assert.equal(tip, from === -198 ? 'Jump east' : 'Jump west')
      }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('weaver')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.evaluate(() => window.weaverPortrait())
    await img('weaver')
    for (const [s, action] of [
      [-1, 'ride'],
      [1, 'ride'],
      [1, 'jump'],
      [-1, 'shoot'],
      [-1, 'dash'],
    ]) {
      const west = s < 0
      let a
      for (const t of action === 'ride'
        ? [0, 1.33, 1.78, 1.98, 2.14, 2.37]
        : action === 'shoot'
          ? [0, 1.78, 1.83, 1.87, 1.91, 1.96, 2.02, 2.1, 2.38]
          : [0, 1.72, 1.93, 2.23, 2.38]) {
        a = await p.evaluate(
          ([s, t, action]) => window.silkRun(s, t, action),
          [s, t + (west && t ? 1 : 0), action],
        )
        if (t) await img((west ? 'west' : 'east') + action + Math.round(t * 100))
      }
      console.log(s, action, a)
      assert.equal(a.hp, action === 'ride' ? 92 : 100)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('homeward')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const s of [-1, 1]) {
      await p.evaluate((s) => window.homeStudy(s, s === 1 ? 47 : 31), s)
      const west = s < 0
      for (const [name, ...args] of [
        ['gate', west ? -146 : 134, west ? -342 : -336, -0.24, (s * Math.PI) / 2],
        ['start', west ? -156 : 144, west ? -342 : -336, -0.25, west ? -2.45 : 2.99],
        ['slope', west ? -142 : 142, west ? -325 : -319, -0.09, west ? -2.72 : 3.03],
        ['lane', west ? -132 : 138, west ? -308 : -300, 0.14, Math.PI],
        ['return', west ? -144 : 138, -269, 0.12, Math.PI],
      ]) {
        await p.evaluate((a) => window.inspect(...a), args)
        await img((west ? 'west' : 'east') + name)
      }
      await p.evaluate((s) => window.homeStudy(s, 63), s)
      await p.evaluate(
        (a) => window.inspect(...a),
        west ? [-156, -342, -0.21, -1.7] : [144, -336, -0.21, Math.PI / 2],
      )
      await img(west ? 'westfinal' : 'eastfinal')
      let state
      for (const end of west ? [0, 0.65, 1.3, 1.85, 2.4, 3.8] : [0, 0.65, 1.3, 1.85, 2.65]) {
        state = await p.evaluate(([s, t]) => window.homeRun(s, t), [s, end])
        await img((west ? 'surfW' : 'surfE') + Math.round(end * 100))
      }
      console.log(state)
      assert(state.ride && state.hp > 0 && state.pos[2] > (west ? -244 : -260))
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('beaconFight')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const s of [1, -1]) {
      let a
      for (const t of [0, 1.4, 2.1, 2.7, 3, 3.55, 4.1]) {
        a = await p.evaluate(([s, t]) => window.flowerRun(s, t), [s, t])
        console.log(s, t, a)
        if (t === 3) assert(a.stuns > 0)
        await img((s === 1 ? 'east' : 'west') + Math.round(t * 100))
      }
      assert(a.hp > 0 && a.mask & (s === 1 ? 32 : 16))
      await p.evaluate(
        (s) =>
          window.inspect(s === 1 ? 184 : -194, s === 1 ? -336 : -342, 0.32, (s * Math.PI) / 2, 0, null, 7),
        s,
      )
      await img(s === 1 ? 'litEast' : 'litWest')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('petalCourt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
      window.openCrypt()
    })
    for (const [label, ...args] of [
      ['threshold', 288, -302, 0.17, 0.55],
      ['westward', 286, -315, 0.16, 1.52],
      ['gallery', 337, -296, 0.17, 0.73],
      ['fork', 306, -324, 0.13, 1.15],
      ['upper', 284, -354, 0.17, 1.65],
      ['toward', 232, -316, 0.12, 1.41],
      ['return', 249, -321, 0.17, -1.55],
      ['shrine', 188, -330, 0.17, 1.42],
      ['foot', 231, -308, 0.34, 0],
      ['crest', 231, -357, 0.015, Math.PI],
      ['half', 231, -335, 0.27, 0],
      ['avenue', 266, -354, 0.26, Math.PI / 2],
      ['grove', 252, -313, 0.28, 1.38],
    ]) {
      if (process.argv.includes('benchOnly')) break
      await p.evaluate((a) => window.inspect(...a), args)
      await img(label)
    }
    assert.deepEqual(errors, [])
    let trip
    for (const t of [0, 1.8, 3.3, 4.7, 6, 7.8]) {
      trip = await p.evaluate((a) => window.irisRun(a), t)
      console.log(trip)
      if (!process.argv.includes('benchOnly')) await img('road' + Math.round(t * 10))
    }
    assert(trip.hp > 0 && trip.wait > 0)
    await p.evaluate(() => window.inspect(231, -308, 0.34, 0, 0, null, 9))
    if (!process.argv.includes('benchOnly')) await img('spent')
    console.log(
      await p.evaluate(async () => {
        const times = []
        let prev,
          peak = 0
        window.irisRun(0)
        for (let i = 1; i <= 200; i++) {
          const now = await new Promise(requestAnimationFrame)
          const frame = window.irisRun(i / 30)
          peak = Math.max(peak, frame.enemies)
          if (i > 30) times.push(now - prev)
          prev = now
        }
        times.sort((a, b) => a - b)
        return {
          peak,
          fps: (1000 * times.length) / times.reduce((a, b) => a + b),
          p95: times[Math.floor(0.95 * times.length)],
        }
      }),
    )
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('grotto')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [label, ...args] of [
      ['entry', 270, -258, 0.06, 0],
      ['rear', 290, -320, 0.28, Math.PI - 0.1],
      ['arch', 278, -269, 0.34, 0.54],
      ['hall', 264, -289, 0.27, -1.41],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(label)
    }
    assert.deepEqual(errors, [])
    await p.evaluate(() => window.openCrypt())
    for (const [label, ...args] of [
      ['open', 270, -270, 0.16, 0],
      ['exit', 274, -291, 0.13, -0.94],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(label)
    }
    assert.deepEqual(errors, [])
    let trip
    for (const t of [0, 0.45, 1.3, 2.38, 3.8, 5.9]) {
      trip = await p.evaluate((a) => window.crossCrypt(a), t)
      console.log(trip)
      await img('trip' + Math.round(t * 100))
    }
    assert(trip.hp > 0 && trip.pos[2] < -303 && trip.prisms === 3 && trip.ammo > 0)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('orchard')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [label, ...args] of [
      ['approach', 228, -234, 0.245, -Math.PI / 2],
      ['terrace', 242, -234, 0.32, -Math.PI / 2, 2.4],
      ['bed', 238, -252, -0.1, -1.98],
      ['east', 308, -234, 0.29, Math.PI / 2],
      ['grove', 306, -216, 0.13, 0.85, 6],
      ['spire', 291, -221, 0.19, -0.18, 9.3],
      ['wall', 299, -234, 0.22, -Math.PI / 2],
      ['basin', 261, -234, 0.18, -Math.PI / 2],
      ['high', 291, -234, 0.105, -1.47, 7.7],
      ['lower', 337, -251, 0.19, 2.7],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(label)
    }
    console.log(await p.evaluate(() => window.orchardBench()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('rosehunt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const wait of [true, false]) {
      for (const n of wait ? [0, 125, 154, 181, 203, 222, 242, 300, 520] : [0, 300, 400, 480, 555, 627]) {
        const state = await p.evaluate(([n, w]) => window.roseHunt(n, w), [n, wait])
        console.log(n, state)
        if (n === 520) assert(state.hp < 100)
        if (n === 627) assert(state.z < -256)
        if (n) await img((wait ? 'hold' : 'flee') + n)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('petal')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [label, ...args] of [
      ['rise', 290, -210, -0.17, 0],
      ['tree', 306, -216, 0.13, 0.85, 6],
      ['arch', 290, -234, -0.13, 1.57, 7.7],
      ['gate', 295, -258, -0.08, 1.57],
      ['under', 308, -234, 0.19, 1.57],
    ]) {
      console.log(label, await p.evaluate((a) => window.inspect(...a), args))
      await img(label)
    }
    for (const n of [0, 96, 164, 258, 345, 416, 476]) {
      const state = await p.evaluate((n) => window.roseStudy(n), n)
      console.log(n, state)
      if (n === 476) assert(state.hp > 0 && state.ammo === 26 && state.p[2] < -254 && state.p[1] > 9)
      await img('jump' + n)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('bellows')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const fight = process.argv.includes('combat')
    for (const n of [0, 48, 90, 116, 146, 180, 186, 220, 285]) {
      const state = await p.evaluate(([n, fight]) => window.bellowsStudy(n, fight), [n, fight])
      if (fight && n === 285) assert(state.ring > 0 && state.stun && state.hp > 0)
      console.log(n, state)
      if (n === 285) assert(Math.abs(state.p[1] - 12.05) < 0.01 && state.p[2] < -15)
      await img('rise' + n)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('loftpack')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [949, 988, 1320, 1408, 1430, 1500, 1560, 1630, 1680]) {
      const state = await p.evaluate((n) => window.loftPack(n), n)
      console.log(n, state)
      if (n === 1560) assert(state.pack.length === 2)
      if (n === 1680) assert(state.landed.length >= 4 && state.hp > 0)
      const capture = await img('pack' + n)
      if (n === 1560) {
        // A cyan dart crosses the Reaver's temple. Count near-white pixels
        // inside its head crop, with a brightness floor to catch blackouts.
        const stats = await p.evaluate(async (png) => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + png
          await image.decode()
          const canvas = document.createElement('canvas')
          canvas.width = 340
          canvas.height = 250
          const ctx = canvas.getContext('2d')
          ctx.drawImage(image, -518, -130)
          const data = ctx.getImageData(0, 0, 340, 250).data
          let clipped = 0,
            bright = 0
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i],
              g = data[i + 1],
              b = data[i + 2]
            if (Math.min(r, g, b) >= 245) clipped++
            if (Math.max(r, g, b) >= 225) bright++
          }
          return { clipped, bright }
        }, capture.toString('base64'))
        console.log('Reaver highlights', stats)
        assert(stats.clipped < 1500 && stats.bright > 20000)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('loft')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['ring', 568],
      ['cue', 640],
      ['glide', 731],
      ['lip', 835],
      ['jump', 927],
      ['gap', 999],
      ['fight', 1110],
    ]) {
      const a = await p.evaluate((n) => window.loftStudy(n), n)
      console.log(name, a)
      await img(name)
      assert.equal(a.cue, name === 'cue')
      if (n === 927) assert.equal(a.landmark, 'Bell Loft')
      if (n === 1110) assert(a.hp > 0 && a.p[2] < -18 && a.p[1] > 12)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('smelter')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const name of [
      'hall',
      'pipes',
      'under',
      'face',
      'crown',
      'left',
      'right',
      'rear',
      'bronze',
      'crest',
      'shut',
      'mid',
      'open',
    ]) {
      console.log(name, await p.evaluate((name) => window.smelter(name), name))
      await img(name)
    }
    console.log(await p.evaluate(() => window.smelterCost()))
    const combat = await p.evaluate(() => window.castingRun())
    console.log(combat)
    assert(combat.hp > 0 && combat.actors >= 35)
    assert(Math.hypot(combat.pos[0] - 270, combat.pos[2] - 30) < 0.2)
    await img('combat')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('tram')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['station', 6],
      ['board', 33],
      ['bend', 325],
      ['launch', 560],
      ['through', 670],
      ['gate', 815],
      ['fight', 373],
    ]) {
      const state = await p.evaluate((n) => window.tramStudy(n), n)
      console.log(name, state)
      assert.equal(state.ride, ['bend', 'launch', 'fight'].includes(name))
      if (name === 'gate') assert(Math.hypot(state.p[0] - 270, state.p[2] - 30) < 0.2)
      if (name === 'fight') assert(state.actors > 5)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('crown')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const name of ['walk', 'turn', 'jump', 'pit', 'east']) {
      console.log(name, await p.evaluate((n) => window.crown(n), name))
      await img(name)
    }
    console.log(await p.evaluate(() => window.rideCrown()))
    await img('reward')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('seals')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [vat, age, high, name] of [
      [false, -1, false, 'bell'],
      [false, 4, false, 'charge'],
      [false, 8, true, 'loft'],
      [true, -1, false, 'pot'],
      [true, 9, false, 'refill'],
    ]) {
      await p.evaluate((args) => window.sealStudy(...args), [vat, age, high])
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('pour')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [n, name] of [
      [1, 'vat'],
      [69, 'pour'],
      [106, 'burst'],
      [68, 'rim'],
      [67, 'stacks'],
    ]) {
      console.log(name, await p.evaluate((n) => window.slag(n), n))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if(process.argv.includes('wingtest')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const dodge of [false,true]){
      for (const i of [0,320,350,365,390,435,642,685,704,728,793,956]){
        const state=await p.evaluate(([n,d])=>window.wingRun(n,d),[i,dodge])
        if(i)await img((dodge?'hop':'dash')+i)
        if(i===956){console.log(state);assert.equal(state.damage,dodge?0:28)}
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('gull')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const i of [0,48,84,156,215,282,321,352,360,384,470,545,600,650,685,709,802,900]){
      const state=await p.evaluate(n=>window.gullStudy(n),i)
      if(i)await img('gull'+i)
      if(i===282||i===900){
        console.log(state)
        assert(state.ground&&state.landmark===(i===282?'Gullwing':'Tideway'))
      }
    }
    for(const [name,...view] of [['return',-135,16.15,78,-2.16,-.16],['low',-124,6.65,92,1.04,.59],['wing',-145.5,16.15,65,Math.PI,.16],['lip',-110,13.65,103,.53,-.24]]){
      await p.evaluate(v=>window.gullStudy(900,v),view)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('rainhunt')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const i of [0,810,860,900,912,924,930,945,960,983,1040]){
      const state=await p.evaluate(n=>window.rainfilm(n,true),i)
      if(i)await img('chase'+i)
      if(i>=900){
        await p.evaluate(n=>window.rainfilm(n,'side'),i)
        await img('side'+i)
      }
      if(i===960){console.log(state);assert(state.wakes.length>=2)}
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('rainrunner')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [dir,fight,name] of [[-1,false,'out'],[1,false,'back'],[-1,true,'battle']]){
      for(const i of dir===1?[0,2,47,80,115,208,391]:[0,1,93,260,344,452,500,531,566,605]){
        const state=await p.evaluate(a=>window.rainrunner(...a),[i,dir,fight])
        if(i)await img(name+i)
        if(i===605||i===115){
          console.log(state)
          assert(state.rain>0&&state.ground)
        }
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('downhill')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const view of ['side','rear','front']){
      for(const i of [0,260,300,318,330,342,350,380]){
        const state=await p.evaluate(a=>window.downhill(...a),[i,view])
        if(i)await img(view+i)
        if(view==='side'&&[330,342,380].includes(i)) console.log(state)
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('towerview')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [name,...a] of [
      ['hall',0,1.65,-269,0,9,-314],
      ['flank',9,6.233,-299,36,6,-300],
      ['spent',9,6.233,-299,36,6,-300,2],
      ['near',28,1.65,-306,30,6,-294],
      ['cross',4,6.65,-312,60,8,-312],
      ['approach',44,6,-312,60,12,-312],
      ['pad',56,10.65,-312,75,10,-312],
      ['back',40,16.15,-345,26,17,-335],
      ['leap',56,19,-311,1,16,-317],
    ]){
      await p.evaluate(a=>window.towerView(a),a)
      await img(name)
    }
    console.log(await p.evaluate(()=>window.liveSweeps()))
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('longbeam')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const i of [0,96,358,488,550,595,612,634,657,684,716,760]){
      const state=await p.evaluate(n=>window.longBeam(n),i)
      if(i)await img('ray'+i)
      if(i===550||i===634||i===760)console.log(state)
      if(i===760)assert(state.damage>0)
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('crossbow')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const cut of [false,true])for(const i of [0,351,365,378,401,409,421,447,464,478,510,640]){
      const state=await p.evaluate(a=>window.crossbowRun(...a),[i,cut])
      if(i)await img((cut?'cut':'run')+i)
      if(i===464||i===640)console.log(state)
      if(i===464)assert.equal(state.mark,!cut)
      if(i===640){
        assert.equal(state.broken,cut)
        assert.equal(state.damage,cut?0:14)
      }
    }
    assert.deepEqual(errors,[])
  } else if(process.argv.includes('sunpass')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [s,high] of [[-1,true],[1,false]]){
      for (const i of high?[0,32,104,161,212,280,360,464,533,641]:[0,58,118,180,254,380]){
        const state=await p.evaluate(a=>window.solarRun(...a),[s,high,i])
        await img((high?'upper':'lower')+i)
        if([104,360,641,380].includes(i)) console.log(state)
        if(i===104||i===58)assert.equal(await p.locator('#sunDash').innerText(),'SPACE')
        if(i===641)assert(state.pos[1]>16&&Math.abs(state.pos[0])<49)
        if(i===380)assert.equal(state.mirrors,2)
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('mirrors')) {
    await p.evaluate(() => {
      window.showMirrors = true
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [side, n, name] of [
      [-1, 39, 'entry'],
      [-1, 136, 'dash'],
      [1, 224, 'air'],
      [1, 360, 'hit'],
      [0, 'ramp', 'pad'],
      [0, 'bolt', 'beam'],
      [0, 'sweep', 'danger'],
    ]) {
      console.log(name, await p.evaluate(([s, n]) => (s ? window.flank(s, n) : window.finale(n)), [side, n]))
      await img(name)
      assert.equal(await p.locator('#sunDash').isVisible(), name === 'dash', name)
      assert.equal(
        await p.locator('#boss .mirror.spent').count(),
        ['hit', 'beam'].includes(name) ? 1 : 0,
        name,
      )
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('flanks')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [side, n, name] of [
      [-1, -1, 'lock'],
      [-1, 1, 'ring'],
      [1, 224, 'flight'],
      [1, 360, 'strike'],
    ]) {
      console.log(name, await p.evaluate(([s, n]) => window.flank(s, n), [side, n]))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('finale')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const stage of ['wind', 'sweep', 'ramp', 'bolt']) {
      console.log(stage, await p.evaluate((s) => window.finale(s), stage))
      await img(stage)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('beaconPerf')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const east of [false, true])
      console.log(east ? 'east' : 'west', await p.evaluate((e) => window.shrineBench(e), east))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('shrines')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.evaluate(() => window.inspect(-151, -264, 0.06, 0))
    await img('turn')
    for (const [name, ...args] of [
      ['bones', -188, -282, 0.21, Math.PI / 2],
      ['teeth', -208, -282, 0.46, Math.PI / 2],
      ['tree', 228, -234, 0.24, -Math.PI / 2],
      ['prism', 244, -253, 0.31, -2.14],
      ['west', -194, -339, 0.18, -Math.PI / 2],
      ['east', 178, -337, 0.21, Math.PI / 2],
      ['fork', -145, -257, 0.05, 0],
      ['bend', 337, -280, 0.05, 0],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    for (const [name, east, step] of [
      ['surge', false, 0],
      ['dash', true, 0],
      ['break', true, 1],
    ]) {
      console.log(name, await p.evaluate(([e, s]) => window.rites(e, s), [east, step]))
      await img(name)
    }
    await p.evaluate(() => window.atlas())
    await img('map')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('wet')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const full = await p.evaluate(() => window.wet(true))
    await img('full')
    const reused = await p.evaluate(() => window.wet(false))
    await img('reuse')
    console.log({ full, reused })
    assert(reused < full * 0.8)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('wardPerf')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const force of [true, false, false, true]) {
      console.log(
        force ? 'full' : 'reuse',
        await p.evaluate((f) => {
          window.forceMirror = f
          return window.wardBench()
        }, force),
      )
      await img(force ? 'full' : 'reuse')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('keeper')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['loft', -36, -158, 0.27, 0],
      ['organ', -31, -187, 0.23, Math.PI / 2],
      ['flank', -42, -187, -0.22, -Math.PI / 2],
      ['harp', -36, -177, 0.02, 0],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    for (const [name, ...args] of [
      ['face', 0, -186, true],
      ['nave', 0, -179],
      ['foundry', 261, -45],
      ['tide', -278, -44],
      ['mirror', 153, -211],
      ['ossuary', -143, -182],
    ]) {
      console.log(name, await p.evaluate((a) => window.lantern(...a), args))
      await img(name)
    }
    assert(await p.evaluate(() => window.canticle()))
    await img('canticle')
    console.log(await p.evaluate(() => window.wardBench()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('paddlecue')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['board', 'early', 'ready', 'go', 'land', 'feather', 'jump', 'boost'].entries()) {
      const state = await p.evaluate((i) => window.paddleStudy(i), i)
      console.log(name, state)
      assert.equal(state.msg, '')
      assert.equal(state.ready, i === 2 || i === 3)
      assert.equal(await p.locator('#paddleCue span').isVisible(), state.ready)
      assert.equal(await p.locator('#plume kbd').isVisible(), i === 6)
      if (i >= 5) assert.equal(state.wings, true)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('mill')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['mill', -141, 126, 0.19, Math.PI / 2],
      ['paddle', -175, 172, 0.39, 0.07],
      ['deck', -187, 142, 0.01, Math.PI / 2, 18.3],
      ['wing', -211, 144, 0.1, Math.PI / 2, 14.5],
      ['archive', -230, 142, -0.12, 0, 14.5],
      ['pipe', -201, 179, 0.14, Math.PI / 2],
      ['loop', -187, 172, 0.14, Math.PI / 2],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    for (const jump of [false, true]) {
      const state = await p.evaluate((v) => window.boardWheel(v), jump)
      assert(state[1] > 0)
      if (jump) assert(state[2])
      console.log(state)
      await img(jump ? 'feather' : 'takeoff')
    }
    await p.evaluate(() => window.inspect(-230, 133, 0.055, 0, 14.5))
    await img('flight')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('vistaPerf')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const force of [true, false]) {
      console.log(
        force,
        await p.evaluate((f) => {
          window.forceFull = f
          return window.sunStress()
        }, force),
      )
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('ashPerf')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const flag of [false, true, true, false])
      console.log(await p.evaluate((f) => window.ashPerf(f), flag))
    assert.equal(await p.evaluate(() => window.ashPerf(true, true)), 6)
    await img('crowd')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('breach')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const stage of [
      'sealed',
      'loft',
      'crash',
      'blast',
      'open',
      'early',
      'fall',
      'settle',
      'east',
      'edge',
    ]) {
      const state = await p.evaluate((s) => window.hornPass(s), stage)
      console.log(stage, state)
      await img(stage)
      assert.equal(state[0], !['sealed', 'loft'].includes(stage))
      if (stage === 'edge') assert(Math.abs(state[3][2] + 186) > 4)
      if (stage === 'east') assert(state[3][0] > -66)
    }
    const sight = await p.evaluate(() => window.passRun(true))
    const stats = await p.evaluate(() => window.passRun(false))
    console.log({ ...stats, firstSight: sight.firstSight })
    assert(sight.x === stats.x && stats.x > -66 && stats.frames > 80 && sight.firstSight < 0.65)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('ramart')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const stage of ['rest', 'brace', 'ready', 'gallop', 'clash']) {
      const state = await p.evaluate((stage) => window.ramPortrait(stage), stage)
      console.log(stage, state)
      if (stage === 'clash') assert(state.stun > 1)
      if (stage === 'ready') assert(state.wind > 0 && state.wind < 0.05)
      if (stage === 'gallop') assert(state.charge > 0)
      await img(stage)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('stampede')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, back] of [
      ['lane', 264, false],
      ['run', 340, false],
      ['horns', 369, false],
      ['alarm', 335, true],
    ]) {
      const state = await p.evaluate((args) => window.stampede(...args), [n, back])
      console.log(name, state)
      await img(name)
      if (back) assert.equal(state[3], 'ram')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('boarding')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, up, behind] of [
      ['mark', 0.2, false, false],
      ['rise', 0.68, true, false],
      ['fall', 0.68, false, false],
      ['impact', 0.85, true, false],
      ['warning', 0.71, true, true],
    ]) {
      const state = await p.evaluate((args) => window.galleyFang(...args), [n, up, behind])
      console.log(name, state)
      await img(name)
      if (behind) assert.equal(state[2], 'claw')
    }
    console.log(await p.evaluate(() => window.liveBoarding()))
    await img('live')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('moonfang')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, behind] of [
      ['spring', 0.28, false],
      ['flight', 0.61, false],
      ['rear', 0.62, true],
      ['impact', 0.79, true],
    ]) {
      const state = await p.evaluate(([u, b]) => window.moonFang(u, b), [n, behind])
      console.log(name, state)
      await img(name)
      if (behind) assert.equal(state[2], 'claw')
    }
    const live = await p.evaluate(() => window.liveMoon())
    assert.equal(live[0], 7)
    console.log(live)
    await img('live')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('pursuit')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, side] of [
      ['crouch', 0.18, false],
      ['flight', 0.67, false],
      ['landing', 0.89, false],
      ['return', 0.72, true],
    ]) {
      console.log(name, await p.evaluate(([n, s]) => window.pursuitShot(n, s), [n, side]))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('vault')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, u, d, intercept] of [
      ['warn', 0.41, 6],
      ['rise', 0.68, 6],
      ['swoop', 0.85, 6],
      ['dodge', 1, 6],
      ['hit', 1, 0],
      ['aim', 0.72, 0, 'aim'],
      ['fire', 0.72, 0, 'fire'],
      ['recoil', 0.72, 0, 14],
      ['burn', 0.72, 0, 38],
      ['fade', 0.72, 0, 56],
      ['gone', 0.72, 0, 90],
    ]) {
      const state = await p.evaluate(
        ([u, d, intercept]) => window.vaultShot(u, d, intercept),
        [u, d, intercept],
      )
      console.log(name, state)
      assert.equal(state.damage, d || intercept ? 0 : 14)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('rain')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['aisle', -62, 120, 0.21, Math.PI / 2],
      ['loft', -83, 138, 0.01, 0.68],
      ['balcony', -81, 136, -0.17, 0.76],
      ['vault', -83, 120, 1.04, Math.PI / 2],
      ['stone', -74, 124, 0.12, 2.14],
      ['charge', -88, 120, -0.32, Math.PI / 2],
      ['west', -122, 123, 0.22, -1.47],
      ['alley', -56, 141, 0.08, 0.54],
    ]) {
      await p.evaluate((a) => window.follow(...a, null, undefined, true), args)
      await img(name)
      if (name === 'charge') {
        await p.evaluate(() => window.rainSpent())
        await img('spent')
      }
    }
    const top = await p.evaluate(() => window.rideJet())
    console.log(top)
    assert(top[1] > 13)
    await img('spring')
    const spot = await p.evaluate(() => window.touchDown())
    console.log(spot)
    assert.equal(spot[1], 7.75)
    await img('landed')
    const report = await p.evaluate(() => window.rainRun())
    console.log(report)
    assert(report.stuns >= 2)
    await img('storm')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('guide')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['quiet', 0, 162, 0.012, 0, null],
      ['west', 0, 162, 0.012, 0, 'Sluice wheel'],
      ['east', 0, 162, -0.115, -0.54, 'Hoist wheel'],
      ['stairs', 0, 135, 0.04, 0, 'Sluice wheel'],
      ['fork', 0, 57, -0.15, 1.13, 'Sluice wheel'],
      ['approach', 0, 80, 0, 0, null],
      ['turn', 0, 66, 0.08, -1.05, null],
      ['jump', -30, 55, -0.16, 0, 'Marker', 15.2],
      ['lift', -15, 151, -0.12, 0.73, 'Marker'],
    ]) {
      console.log(name, await p.evaluate((a) => window.follow(...a), args))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('star')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, volley] of [
      ['ready', 1],
      ['launch', 12],
      ['travel', 51],
      ['burst', 75],
      ['behind', 55, true],
      ['swap', 56, true],
      ['warning', 57, true],
      ['catch', 76, true],
      ['expired', 138, true],
    ]) {
      const state = await p.evaluate((args) => window.star(...args), [n, volley])
      console.log(name, state)
      assert.equal(
        await p.locator('#catchLock').isVisible(),
        ['warning', 'catch', 'swap','travel'].includes(name),
        name,
      )
      assert.equal(await p.locator('#meter.restored').count(), name === 'catch' ? 1 : 0)
      if (name === 'swap') {
        assert(await p.locator('#airburst.armed.counter').isVisible())
        assert((await p.locator('#catchLock').boundingBox()).x < 590)
      }
      if (name === 'warning')
        assert.equal(state[4], 3, JSON.stringify(await p.evaluate(() => window.bolts())))
      if (name === 'catch') assert(state[3] <= 0 && !state[0])
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if(process.argv.includes('rack')){
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [width,height] of [[960,540],[1024,768],[1366,768],[1920,1080],[768,768],[1280,720]]) {
      await p.setViewportSize({width,height})
      await p.evaluate(()=>window.supplies(1,true))
      for (const [slot,previous,state] of [[2,0,'pickup'],[0,2,'quick'],[3,1,'empty']]) {
        await p.evaluate(a=>window.rackStudy(...a),[slot,previous,state])
        await img(state+width)
        const issues=await p.evaluate(()=>{
          const box=n=>n.getBoundingClientRect()
          const failures=[]
          const labels=Array.from(document.querySelectorAll('#arsenal .gain:not([hidden]),.slot b,.slot svg,.slot.quick kbd,#sunClock,#surge,#ammo,#hp,#wards,#airburst:not([hidden]),#hp .gain:not([hidden]),#arsenal'))
          for(let i=0;i<labels.length;i++){
            const a=box(labels[i])
            if(!a.width)continue
            for(let j=0;j<i;j++){
              const b=box(labels[j])
              if (!b.width||labels[i].contains(labels[j])||labels[j].contains(labels[i]))continue
              if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>.2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.2)
                failures.push([labels[i].id||labels[i].tagName,labels[j].id||labels[j].tagName])
            }
          }
          return failures
        })
        assert.deepEqual(issues,[],width+' '+state+' '+JSON.stringify(issues))
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('supplies')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['mid', 12],
      ['close', 5],
      ['far', 27],
      ['taken', 1],
    ]) {
      const state = await p.evaluate((n) => window.supplies(n, n === 1), n)
      await img(name)
      if (n === 1) assert.deepEqual(state, [100, 75, 36, 223, 18])
    }
    const text = await p
      .locator('.gain:visible')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')).sort())
    assert.deepEqual(text, ['+18 health', '+23 armor', '+3 shells', '+26 cells', '+1 rocket'].sort())
    for (const n of [5, 14, 1]) {
      const state = await p.evaluate((n) => window.supplies(n, n === 1, false, true), n)
      await img('salvage' + n)
      if (n === 1) assert.deepEqual(state, [82, 52, 5, 37, 1])
    }
    await p.evaluate(() => window.supplies(10, false, true))
    await img('combat')
    await p.evaluate(() => window.supplies(1.7, false, true))
    await img('over')
    for (const [width, height] of [
      [960, 540],
      [1024, 768],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height })
      await p.evaluate(() => window.supplies(1, true))
      for (const slot of [1, 2, 3]) {
        await p.evaluate((i) => window.gainSwitch(i, 0.21), slot)
        await p.waitForTimeout(170)
        const bounds = await p.evaluate(() => {
          const box = (n) => n.getBoundingClientRect()
          const labels = [...document.querySelectorAll('.gain:not([hidden])')]
            .map(box)
            .sort((a, b) => a.left - b.left)
          const cols = [...document.querySelectorAll('.slot')].slice(1)
          return {
            n: labels.length,
            separated: labels.every((a, i) => !i || a.left > labels[i - 1].right),
            aligned: cols.every((n) => {
              const a = box(n),
                b = box(n.nextElementSibling)
              return (
                Math.abs(a.x + a.width / 2 - b.x - b.width / 2) < 1 &&
                b.bottom < a.top &&
                a.top - b.bottom < innerHeight * 0.006
              )
            }),
          }
        })
        assert.deepEqual(bounds, { n: 5, separated: true, aligned: true })
        if (slot === 2) await img('width' + width)
      }
      await p.evaluate(() => window.gainSwitch(1, 0.8))
      assert.equal(await p.locator('.gain:visible').count(), 0)
    }
    assert.deepEqual(errors, [])
  } else if (
    process.argv.includes('salvofilm') ||
    process.argv.includes('loftfilm') ||
    process.argv.includes('rotorfilm') ||
    process.argv.includes('threadfilm') ||
    process.argv.includes('rakefilm')
  ) {
    const thread = process.argv.includes('threadfilm')
    const rake = process.argv.includes('rakefilm')
    const counter = process.argv.includes('loftfilm')
    const volley = process.argv.includes('salvofilm')
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const frames = []
    if (volley) await p.evaluate(() => window.reboundStudy(0, 3, false, true))
    for (let i = 0; i < (volley ? 96 : counter ? 192 : rake ? 212 : 165); i++) {
      const state = await p.evaluate(
        ([n, thread, rake, counter, volley]) =>
          volley
            ? window.advanceVolley(n)
            : counter
              ? window.loftShot(n)
              : rake
                ? window.rakeFilm(n)
                : thread
                  ? window.threadFilm(n)
                  : window.turbineFilm(n),
        [i, thread, rake, counter, volley],
      )
      if (volley && i === 68) assert.deepEqual(state, { targets: 0, turns: 3, active: 0, kills: 3 })
      if (counter && i === 95) assert(state.fall && state.hp > 0)
      if (counter && i === 191) assert(state.daze > 0 && state.y < 2)
      if (rake) {
        assert.equal(state.hp, i < 69 ? 100 : i < 179 ? 96 : 92)
        if (i === 69 || i === 179) {
          assert.equal(state.side, i === 69 ? -1 : 1)
          assert(state.arm[2] > 0.78)
        }
      }
      if (thread && i === 164) assert(state.armor === 55 && state.stun > 1)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
      if (
        (volley
          ? [10, 16, 24, 32, 41, 52]
          : counter
            ? [0, 52, 79, 84, 86, 94, 104, 121, 154, 191]
            : rake
              ? [4, 56, 66, 69, 72, 76, 88, 170, 179, 187]
              : [0, 44, 90, 104, 106, 107, 110, 122, 136, 155]
        ).includes(i)
      ) {
        console.log(i, state)
        await p.screenshot({ path: 'review/' + process.argv[2] + '-spin' + i + '.png' })
      }
    }
    const result = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        volley ? '24' : thread || rake ? '30' : '40',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        volley
          ? 'review/volley.mp4'
          : counter
            ? 'review/bell-loft-interrupt.mp4'
            : rake
              ? 'review/fang-swipe.mp4'
              : thread
                ? 'review/thread.mp4'
                : 'review/helix-windup.mp4',
      ],
      { input: Buffer.concat(frames), windowsHide: true },
    )
    assert.equal(result.status, 0, result.error?.message || result.stderr?.toString())
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('turbine')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['face', 61, 5, 0],
      ['idle', 61, 8, 0],
      ['draw', 101, 8, 0],
      ['hot', 156, 8, 0],
      ['side', 156, 6, 1],
      ['far', 156, 26, 0],
      ['release', 176, 10, 0],
    ]) {
      console.log(name, await p.evaluate((a) => window.turbine(...a), args))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('guardfilm')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const frames = []
    for (const fire of [false, true]) {
      await p.evaluate(() => window.tideParry(0, false))
      for (let i = 128; i <= 358; i += 2) {
        const state = await p.evaluate(([i, f]) => window.tideParry(i, f), [i, fire])
        if (i === 340) assert.equal(state.hp, fire ? 100 : 93)
        frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
      }
    }
    const result = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'review/tideway-parry.mp4',
      ],
      { input: Buffer.concat(frames), windowsHide: true },
    )
    assert.equal(result.status, 0, result.error?.message || result.stderr?.toString())
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('parry')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const fire of [false, true])
      for (const i of fire ? [0, 165, 233, 247, 261, 288, 390, 604] : [0, 288, 340]) {
        const state = await p.evaluate(([i, f]) => window.tideParry(i, f), [i, fire])
        console.log(fire, i, state)
        if (i) await img((fire ? 'return' : 'danger') + i)
        if (i === 340) assert(state.hp < 100)
        if (fire && i === 288) assert(state.hp === 100 && state.stun > 0)
      }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('tidestudy')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (let i = 0; i < 5; i++) {
      await p.evaluate((n) => window.tideStudy(n), i)
      await img('arch' + i)
    }
    for (const frame of [0, 77, 145, 207, 310, 389]) {
      const state = await p.evaluate((n) => window.tideFight(n), frame)
      console.log(frame, state)
      if (frame === 207) assert.equal(state.land, 'Tideway')
      await img('flight' + frame)
    }
    assert.deepEqual(errors, [])
  } else if (
    process.argv.includes('rainfilm') ||
    process.argv.includes('hornfilm') ||
    process.argv.includes('beamfilm') ||
    process.argv.includes('bowcompare') ||
    process.argv.includes('wingfilm') ||
    process.argv.includes('reeffilm') ||
    process.argv.includes('huntfilm') ||
    process.argv.includes('skifffilm') ||
    process.argv.includes('warheadfilm') ||
    process.argv.includes('buckfilm') ||
    process.argv.includes('rayfilm') ||
    process.argv.includes('solarfilm') ||
    process.argv.includes('dialfilm') ||
    process.argv.includes('bowfilm') ||
    process.argv.includes('wakefilm') ||
    process.argv.includes('silkfilm') ||
    process.argv.includes('bloomfilm') ||
    process.argv.includes('orchardfilm') ||
    process.argv.includes('waterfilm') ||
    process.argv.includes('bankfilm') ||
    process.argv.includes('echofilm')
  ) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const frames = []
    const bank = process.argv.includes('bankfilm')
    const echo = process.argv.includes('echofilm')
    const garden = process.argv.includes('orchardfilm')
    const bloom = process.argv.includes('bloomfilm')
    const silk = process.argv.includes('silkfilm')
    const wake = process.argv.includes('wakefilm')
    const bow = process.argv.includes('bowfilm')
    const dial=process.argv.includes('dialfilm')
    const solar=process.argv.includes('solarfilm')
    const beam=process.argv.includes('beamfilm')
    const horn=process.argv.includes('hornfilm')
    const runner=process.argv.includes('rainfilm')
    const counter=runner&&process.argv.includes('counter')
    const wingFilm=process.argv.includes('wingfilm')
    const reefFilm=process.argv.includes('reeffilm')
    const huntFilm=process.argv.includes('huntfilm')
    const rayFilm=process.argv.includes('rayfilm')
    const skiffFilm=process.argv.includes('skifffilm')
    const warheadFilm=process.argv.includes('warheadfilm')
    const buckFilm=process.argv.includes('buckfilm')
    const compare=buckFilm||warheadFilm||skiffFilm||runner||horn||beam||wingFilm||reefFilm||huntFilm||rayFilm||process.argv.includes('bowcompare')
    if (bank || echo || garden || bloom || silk || wake || bow || dial || solar || compare) {
      const score = []
      if(buckFilm){
        await p.evaluate(()=>window.sluiceRam(0,true,true,true))
        for(let n=64;n<544;n+=4){
          const state=await p.evaluate(t=>window.sluiceRam(t,true,true,true),n)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if(n===336)assert(state.daze>1)
        }
        score.push(...await p.evaluate(()=>window.hoofSounds))
        console.log(score.map(a=>[a.id,a.t]))
        for(const id of ['stampede','buck','jet'])assert(score.some(a=>a.id===id),id)
      }else if(warheadFilm){
        for(const burst of [false,true]){
          const offset=frames.length/30
          for(let n=0;n<300;n+=2){
            const state=await p.evaluate(([t,b])=>window.skiffShot(t,b),[n,burst])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if(burst&&[194,200,206,214,224].includes(n))await img('burst'+n)
            if(!burst&&[276,282,288,296].includes(n))await img('impact'+n)
            if(n===164)assert.equal(state.ahead,3)
            if(n===190)assert.equal(state.targets,3)
            if(n===298){console.log(state);assert.equal(state.kills,burst?3:0)}
          }
          for(const a of await p.evaluate(()=>window.rocketScore))score.push({...a,t:a.t+offset})
        }
        for(const id of ['fire','airburst','burst','inRange'])assert(score.some(a=>a.id===id),id)
        assert.deepEqual(score.filter(a=>a.id==='burst'&&a.n===-1).map(a=>a.surface),['impact','remote'])
      }else if(skiffFilm){
        for(let n=0;n<720;n+=4){
          const state=await p.evaluate(t=>window.skiffRun(t,true),n)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if(n===716){console.log(state);assert.equal(state.rockets,7)}
        }
        score.push(...await p.evaluate(()=>window.skiffScore))
        console.log([...new Set(score.map(a=>a.id))])
        assert.equal(score.filter(a=>a.id==='loot').length,2)
        assert(score.some(a=>a.id==='claws'))
      }else if(rayFilm){
        for(const choice of ['stand','jump','cut']){
          const offset=frames.length/30
          for(let n=0;n<400;n+=4){
            const state=await p.evaluate(([t,c])=>window.rayStudy(t,c),[n,choice])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([132,180,216,248,268,284,296,316].includes(n))await img(choice+n)
            if(n===396){
              console.log(choice,state)
              assert.equal(state.damage,choice==='stand'?18:0)
            }
          }
          const sounds=await p.evaluate(()=>window.rayScore)
          for(const a of sounds)score.push({...a,t:a.t+offset})
        }
        for(const id of ['ionize','surge','surgeLift','jump','daze','fire'])assert(score.some(a=>a.id===id),id)
      }else if(huntFilm){
        for(const dodge of [false,true]){
          await p.evaluate(d=>window.pearlHunt(0,d),dodge)
          for(let n=300;n<780;n+=4){
            const state=await p.evaluate(([t,d])=>window.pearlHunt(t,d),[n,dodge])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([388,432,456,492,580,620,636,644,664,692,748].includes(n))await img((dodge?'dodge':'hold')+n)
            if(n===776){
              console.log(state)
              assert(dodge?state.damage===0&&state.fallen&&state.reaver>0:state.damage>=14)
            }
          }
          score.push(...await p.evaluate(()=>window.huntScore))
        }
        for(const id of ['bound','rake','hurt','fire','breakVault','dropClaws'])assert(score.some(a=>a.id===id),id)
      }else if(reefFilm){
        for(let n=0;n<1200;n+=4){
          const state=await p.evaluate(n=>window.reefFilm(n),n)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if([80,212,296,404,584,760,868,940,992,1092,1196].includes(n))await img('reef'+n)
          if(n===1196){console.log(state);assert(state.song&&state.pearl===3&&state.hp>0)}
        }
        score.push(...await p.evaluate(()=>window.reefScore))
        assert.deepEqual(score.filter(a=>a.id==='siren').map(a=>a.n),[1,2,3])
      }else if(wingFilm){
        for(let i=0;i<240;i++){
          const n=i*4
          const state=await p.evaluate(n=>window.wingRun(n,true),n)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if([316,352,368,388,420,648,688,708,744,820].includes(n))await img('arc'+n)
          if(n===956){console.log(state);assert.equal(state.damage,0)}
        }
        score.push(...await p.evaluate(()=>window.wingScore))
        for(const id of ['bowLift','jump'])assert.equal(score.filter(a=>a.id===id).length,2)
      }else if(runner){
        if(counter)await p.evaluate(()=>window.rainfilm(0,'counter'))
        for(let i=0;i<240;i++){
          const n=i*4+(counter?90:0)
          const state=await p.evaluate(([n,c])=>window.rainfilm(n,c?'counter':false),[n,counter])
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if(counter&&[902,914,918,922,934,946,966].includes(n))await img('burst'+n)
          if(n===1046){console.log(state);assert(state.wakes.length>=2&&state.kills>=2)}
          if([80,188,256,328,360,384,420,500,584,628,680,716,768,804,832,876,948].includes(n))await img('run'+n)
          if(n===716||n===956)console.log(state)
          if(n===956)assert(state.rain>0&&state.storm>0&&state.at[2]<99&&state.kills>=5)
        }
        score.push(...await p.evaluate(()=>window.runnerScore))
        for(const id of ['surf','thunder','dash','fire','wash',counter?'bound':'ascend'])assert(score.some(a=>a.id===id),id)
      }else if(horn){
        for(const counter of [false,true]){
          await p.evaluate(d=>window.downhillFilm(0,d),counter)
          for(let i=0;i<120;i++){
            const n=96+4*i
            const state=await p.evaluate(([n,d])=>window.downhillFilm(n,d),[n,counter])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([280,308,316,328,336,344,360,384,412,428,472].includes(n))await img((counter?'counter':'wait')+n)
            if(n===384){
              console.log(state)
              assert.equal(state.damage,counter?0:23)
              if(counter)assert(state.stun>0)
            }
            if(n===572&&counter)assert.equal(state.kills,1)
          }
          score.push(...await p.evaluate(()=>window.ramScore))
        }
        for(const id of ['stampede','warn','dash','clash','hurt','fire'])assert(score.some(a=>a.id===id),id)
      }else if(beam){
        for(const dodge of [false,true]){
          await p.evaluate(d=>window.longBeam(0,d),dodge)
          for(let i=0;i<120;i++){
            const n=348+4*i
            const state=await p.evaluate(([n,d])=>window.longBeam(n,d),[n,dodge])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([488,550,612,628,684,696,716,728,732,744,816].includes(n))await img((dodge?'leap':'ray')+n)
            if(i===119){
              console.log(state)
              assert.equal(state.damage,dodge?0:36)
            }
          }
          score.push(...await p.evaluate(()=>window.beamScore))
        }
        for(const id of ['sweep','focus','jump','hurt'])assert(score.some(a=>a.id===id),id)
      }else if(compare){
        for(const cut of [false,true]){
          await p.evaluate(c=>window.crossbowRun(0,c,true),cut)
          for(let i=0;i<120;i++){
            const state=await p.evaluate(([n,c])=>window.crossbowRun(n,c,true),[184+4*i,cut])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([45,51,55,57,60,65,68,70,72,77,114].includes(i))await img((cut?'cut':'run')+i)
            if(i===70)assert.equal(state.mark,!cut)
            if(i===119){
              console.log(state)
              assert.equal(state.broken,cut)
              assert.equal(state.damage,cut?0:14)
            }
          }
          score.push(...await p.evaluate(()=>window.crossScore))
        }
        for(const id of ['draw','loose','fire','splinter','hurt'])assert(score.some(a=>a.id===id),id)
      }else if(solar){
        for(const [side,high,count] of [[1,false,120],[-1,true,180]]){
          for(let i=0;i<count;i++){
            const state=await p.evaluate(([s,h,n])=>window.solarRun(s,h,n,true),[side,high,i*4])
            frames.push(await p.screenshot({type:'jpeg',quality:94}))
            if([21,48,74,89,102,116,132,147,164,179].includes(i))await img((high?'sky':'sun')+i)
            if(i===count-1){
              console.log(state)
              if(high)assert(state.pos[1]>=16&&state.mirrors===0)
              else assert.equal(state.mirrors,2)
            }
          }
          score.push(...await p.evaluate(()=>window.solarScore))
        }
        for(const id of ['coast','ascend','sunstrike','jump'])assert(score.some(a=>a.id===id),id)
      }else if(dial){
        await p.evaluate(()=>window.soundingRun(0,true,true,true))
        for(let i=0;i<240;i++){
          const state=await p.evaluate(n=>window.soundingRun(n,true,true,true),420+4*i)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if([29,39,49,61,103,114,124,128,131,136,149,196,222].includes(i))await img('dial'+i)
          if(i===128||i===222)console.log(state)
          if(i===128)assert(state.held>=6)
          if(i===222)assert(state.kills>0&&state.mask&16)
        }
        score.push(...await p.evaluate(()=>window.dialSounds))
        for(const id of ['tideStop','tideBeat','tideReturn','dash'])assert(score.some(a=>a.id===id))
      }else if (bow) {
        for(let i=0;i<240;i++){
          const state=await p.evaluate(n=>window.bowRun(n,true),i*4)
          frames.push(await p.screenshot({type:'jpeg',quality:94}))
          if([49,63,92,102,126,136,146,153,187,209,239].includes(i))await img('dive'+i)
          if(i===136||i===194||i===239)console.log(state)
          if(i===136)assert(state.slam&&state.kills===2&&state.damage===0)
          if(i===194)assert(state.kills===3&&state.pos[0]>-219)
          if(i===239)assert(state.pos[0]>-202)
        }
        score.push(...await p.evaluate(()=>window.bowAudio))
        assert(score.some(a=>a.id==='kill'&&a.surface==='nautilus'))
        for(const id of ['breach','slam','dash','ascend','fire','lyre'])assert(score.some(a=>a.id===id),id)
      } else if (wake) {
        await p.evaluate(() => window.boneWake(0, true))
        for (let i = 0; i < 240; i++) {
          const state = await p.evaluate((n) => window.boneWake(n, true), 300 + 4 * i)
          frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
          if ([98, 103, 112, 117, 123, 126, 133, 145, 164, 235].includes(i)) await img('trap' + i)
          if (i === 239) {
            console.log(state)
            assert.equal(state.kills, 3)
          }
        }
        score.push(...(await p.evaluate(() => window.wakeSounds)))
        assert.equal(score.filter((a) => a.id === 'boneChime').length, 9)
      } else if (silk) {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 120; i++) {
            const state = await p.evaluate(
              ([s, i]) => window.silkRun(s, i / 30, s < 0 ? 'shoot' : 'jump', true),
              [s, i],
            )
            frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
            if ([50, 64, 69, 82, 86, 88, 91, 104].includes(i)) await img('silk' + s + 'at' + i)
            if (i === 104) {
              console.log(s, state)
              assert.equal(state.damage, 0)
              assert.equal(state.loom, s < 0 ? 39 : 64)
            }
          }
          score.push(...(await p.evaluate(() => window.silkSounds)))
        }
        for (const id of ['weave', 'taut', 'silkBreak', 'fire', 'jump'])
          assert(
            score.some((a) => a.id === id),
            id,
          )
      } else if (bloom) {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 120; i++) {
            const state = await p.evaluate(([s, i]) => window.flowerRun(s, i / 30, true), [s, i])
            if (i === 90) assert(state.stuns > 0)
            frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
            if ([0, 90, 119].includes(i)) await img('run' + s + 'at' + i)
          }
          score.push(...(await p.evaluate(() => window.bloomSounds)))
        }
        assert.equal(score.filter((a) => a.id === 'bloom').length, 2)
      } else if (garden) {
        for (let i = 0; i < 300; i++) {
          const state = await p.evaluate((n) => window.blossomRun(n), i)
          frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
          if ([24, 89, 109, 155, 205, 252, 299].includes(i)) {
            console.log(i, state)
            await p.screenshot({ path: 'review/' + process.argv[2] + '-run' + i + '.png' })
          }
          if (i === 299) assert(state.rings === 3 && state.ammo === 26 && state.hp > 0)
        }
        score.push(...(await p.evaluate(() => window.gardenSounds)))
        for (const id of ['dash', 'jump', 'prism']) assert.equal(score.filter((a) => a.id === id).length, 2)
      } else if (echo) {
        for (let i = 0; i < 240; i++) {
          const state = await p.evaluate((n) => window.bellowsStudy(n, true), i * 2)
          if (i === 210) assert(state.reflect > 4.9 && state.hp > 0)
          frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
        }
        score.push(...(await p.evaluate(() => window.echoEvents)))
        console.log(score.map((a) => [a.id, a.t]))
        for (const id of ['ascend', 'fire', 'toll', 'dash', 'echoCatch'])
          assert(score.some((a) => a.id === id))
      } else
        for (const shoot of [false, true])
          for (let n = 0; n < 120; n++) {
            const state = await p.evaluate(([i, f]) => window.bankFilm(i, f), [n, shoot])
            frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
            if ([47, 53, 81, 86, 98, 109].includes(n)) await img((shoot ? 'shot' : 'dodge') + n)
            if (n === 119) {
              console.log(state)
              assert.equal(state.damage, shoot ? 0 : 14)
              score.push(...state.events)
            }
          }
      const rate = 24000
      const raw = await p.evaluate(
        async ({ score, rate, garden }) => {
          const ctx = new OfflineAudioContext(2, rate * (garden ? 10 : 8), rate)
          const resume = ctx.resume.bind(ctx)
          window.AudioContext = function () {
            return ctx
          }
          ctx.resume = () => {}
          const fx = await import('/audio.js?bankfilm')
          document.querySelector('#sfx').value = 100
          fx.audio()
          const pos = ([x, y, z]) => ({ x, y, z })
          const moments = Array.from(new Set(score.map((a) => a.t)))
          const jobs = moments.map((t) =>
            ctx.suspend(t).then(() => {
              for (const a of score.filter((a) => a.t === t)) {
                const listener=pos(a.listener)
                fx.sound(a.id, a.n, pos(a.p), listener, a.yaw, a.surface)
                if (a.id==='wash') fx.flushWater(listener,a.yaw)
              }
              return resume()
            }),
          )
          const out = await ctx.startRendering()
          await Promise.all(jobs)
          const pcm = new Int16Array(out.length * 2)
          for (let i = 0; i < 2; i++) {
            const a = out.getChannelData(i)
            for (let j = 0; j < a.length; j++) pcm[2 * j + i] = Math.round(a[j] * 32767)
          }
          let s = ''
          const bytes = new Uint8Array(pcm.buffer)
          for (let i = 0; i < bytes.length; i += 16000)
            s += String.fromCharCode(...bytes.subarray(i, i + 16000))
          return btoa(s)
        },
        { score, rate, garden:garden||solar||reefFilm||rayFilm||warheadFilm },
      )
      writeStereo(
        buckFilm?'review/ram-impact.wav':
        warheadFilm?'review/airburst.wav':
        skiffFilm?'review/finwalk.wav':
        rayFilm?'review/surge-ray.wav':
        huntFilm?'review/pearl-counter.wav':
        reefFilm?'review/siren-run.wav':
        wingFilm?'review/gull-dodge.wav':counter?'review/waterfall-counter.wav':runner?'review/rainrunner.wav':horn?'review/downhill.wav':beam?'review/longbeam.wav':compare?'review/crossbow.wav':solar?'review/solar.wav':dial ? 'review/dial.wav' : bow ? 'review/bow.wav' : wake
          ? 'review/wake.wav'
          : silk
            ? 'review/silk.wav'
            : bloom
              ? 'review/beacons.wav'
              : garden
                ? 'review/rosewalk.wav'
                : echo
                  ? 'review/echo.wav'
                  : 'review/bank.wav',
        rate,
        raw,
      )
    } else
      for (const [weapon, count] of [
        [1, 51],
        [3, 51],
        [-3, 111],
      ]) {
        for (let i = 0; i < count; i++) {
          await p.evaluate(([w, n]) => window.torrent(w, n), [weapon, i * 4])
          frames.push(await p.screenshot({ type: 'jpeg', quality: 94 }))
          if ([4, 13, 71, 79, 85].includes(i)) await img('film' + weapon + 't' + i)
        }
      }
    const result = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-ss',
        bank || echo || garden || bloom || silk || wake || bow || dial || solar || compare ? '0' : '2.1',
        '-i',
        buckFilm?'review/ram-impact.wav':
        warheadFilm?'review/airburst.wav':
        skiffFilm?'review/finwalk.wav':
        rayFilm?'review/surge-ray.wav':
        huntFilm?'review/pearl-counter.wav':
        reefFilm?'review/siren-run.wav':
        wingFilm?'review/gull-dodge.wav':counter?'review/waterfall-counter.wav':runner?'review/rainrunner.wav':horn?'review/downhill.wav':beam?'review/longbeam.wav':compare?'review/crossbow.wav':solar?'review/solar.wav':dial ? 'review/dial.wav' : bow ? 'review/bow.wav' : wake
          ? 'review/wake.wav'
          : silk
            ? 'review/silk.wav'
            : bloom
              ? 'review/beacons.wav'
              : garden
                ? 'review/rosewalk.wav'
                : echo
                  ? 'review/echo.wav'
                  : bank
                    ? 'review/bank.wav'
                    : 'review/water.wav',
        ...(counter || wingFilm ? ['-af', 'volume=-4dB'] : []),
        '-c:a',
        'aac',
        '-b:a',
        '160k',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-shortest',
        buckFilm?'review/ram-impact.mp4':
        warheadFilm?'review/airburst.mp4':
        skiffFilm?'review/finwalk.mp4':
        rayFilm?'review/surge-ray.mp4':
        huntFilm?'review/pearl-counter.mp4':
        reefFilm?'review/siren-run.mp4':
        wingFilm?'review/gull-dodge.mp4':counter?'review/waterfall-counter.mp4':runner?'review/rainrunner.mp4':horn?'review/downhill.mp4':beam?'review/longbeam.mp4':compare?'review/balcony-counter.mp4':solar?'review/sun-balcony.mp4':dial ? 'review/tide-clock.mp4' : bow ? 'review/shipwreck.mp4' : wake
          ? 'review/bone-wake.mp4'
          : silk
            ? 'review/weaver.mp4'
            : bloom
              ? 'review/beacons.mp4'
              : garden
                ? 'review/rosewalk.mp4'
                : echo
                  ? 'review/carillon.mp4'
                  : bank
                    ? 'review/ember-mantis.mp4'
                    : 'review/archive-water.mp4',
      ],
      { input: Buffer.concat(frames), windowsHide: true },
    )
    assert.equal(result.status, 0, result.error?.message || result.stderr?.toString())
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('torrent')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [w, ticks] of [
      [1, [0, 12, 25, 48]],
      [3, [0, 32, 49, 68]],
      [-1, [0, 185, 246, 290, 324, 341]],
      [-2, [0, 330, 350, 366]],
    ]) {
      for (const tick of ticks) {
        const state = await p.evaluate(([w, t]) => window.torrent(w, t), [w, tick])
        if (tick) {
          console.log(w, tick, state)
          await img('w' + w + 'f' + tick)
        }
      }
    }
    await p.evaluate(() => {
      window.torrent(-1, 0)
      window.torrent(-1, 246)
    })
    console.log(await p.evaluate(() => window.waveCost()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('footwork')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, moving] of [
      ['impact', 126, false],
      ['spread', 166, false],
      ['run', 91, true],
      ['still', 266, true],
    ]) {
      const state = await p.evaluate(([n, m]) => window.footwork(n, m), [n, moving])
      console.log(name, state)
      await img(name)
      assert.equal(state.filter(([t]) => t <= 1.05).length, name === 'still' ? 0 : moving ? 2 : 1)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('turn')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
      window.relicStudy = true
      document.querySelector('#motion').value = 100
    })
    for (const width of [1366, 1024, 768, 1792]) {
      await p.setViewportSize({ width, height: 768 })
      const results = await p.evaluate(() => {
        window.dispatchEvent(new Event('resize'))
        return [0, 1, -1].map((turn) => {
          window.turnTest = turn
          return [0, 1, 2, 3].map((i) => window.weaponStudy(i, 0))
        })
      })
      console.log(
        width,
        Math.max(...results[0].map((r) => r.coverage)),
        Math.max(...results[0].map((r) => r.right)),
        results.flat().map((r) => r.inSight),
      )
      await img('turn' + width)
      assert(results[0].every((r) => r.coverage < 11 && r.right < 34))
      assert(results.flat().every((r) => r.inSight === 0))
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('smith')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const stage of ['base', 'relic']) {
      await p.evaluate((stage) => (window.relicStudy = stage === 'relic'), stage)
      for (let i = 0; i < 4; i++) {
        const stats = await p.evaluate((i) => window.weaponStudy(i, 0), i)
        console.log(stage + i, stats)
        await img(stage + i)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('sightFight')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const style of ['classic', 'weapon', 'weapon', 'classic']) {
      const state = await p.evaluate((style) => window.sightFight(style), style)
      console.log(state)
      await img(style)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('kickfilm')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    const frames=[]
    let peak=0
    for(let n=0;n<75;n++){
      const current=await p.evaluate(i=>window.kickFilm(i,false),n)
      assert.equal(current,0)
      const options={type:'jpeg',quality:94,clip:{x:363,y:128,width:640,height:512}}
      const revised=await p.screenshot(options)
      const original=await p.evaluate(i=>window.kickFilm(i,true),n)
      peak=Math.max(peak,Math.abs(original))
      frames.push(await p.screenshot(options),revised)
    }
    console.log('legacy yaw peak',peak*180/Math.PI)
    assert(peak>.005)
    const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0',
      '-filter_complex',"[0:v]split[a][b];[a]select='not(mod(n,2))',setpts=N/(30*TB)[l];[b]select='mod(n,2)',setpts=N/(30*TB)[r];[l][r]hstack",
      '-r','30','-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','review/camera-kick.mp4'],
      {input:Buffer.concat(frames),windowsHide:true})
    assert.equal(result.status,0,result.error?.message||result.stderr?.toString())
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('kickstudy')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [hz,style,amount,stop] of [[30,'weapon'],[60,'weapon'],[120,'weapon'],[240,'weapon'],[120,'dot',75,.05],[120,'classic',75,.05],[120,'weapon',0,.05]]) {
      const state=await p.evaluate(a=>window.kickStudy(...a),[hz,style,amount??75,stop??.45])
      console.log(state)
      assert.equal(state[2],0)
      assert(state[3]<.70 && state[4]<.56 && state[5]<.05)
      if(amount===0)assert.equal(state[3],0)
      else assert(state[3]>.59)
      if(stop)await img(style+amount)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('sights')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['pistol', 0, 69, 3],
      ['charged', 0, 69, 5],
      ['shell', 1, 69, 0],
      ['zoom', 1, 60, 0],
      ['wide', 1, 102, 0],
      ['kick', 1, 69, 1],
      ['reserve', 1, 69, 3],
      ['recoil', 1, 60, 2],
      ['cold', 2, 69, 0],
      ['burst', 2, 69, 6],
      ['rocket', 3, 69, 1],
      ['dot', 3, 69, 1, 'dot'],
      ['classic', 1, 69, 0, 'classic'],
    ]) {
      const state = await p.evaluate((a) => window.sightStudy(...a), args)
      console.log(name, state)
      assert(Math.abs(state.x - 683) < 0.05)
      if (name === 'recoil') assert(Math.abs(state.y - 391.98) < 0.05)
      else assert(Math.abs(state.y - 384) < 0.05)
      if (args[0] === 1 && name !== 'classic')
        assert(Math.abs(+state.radius - 71 / Math.tan((args[1] * Math.PI) / 360)) < 0.001)
      const low = await p.locator('#cross .reserve').isVisible()
      assert.equal(low, ['burst', 'reserve', 'rocket'].includes(name))
      if (name === 'charged') assert.equal(await p.locator('#cross .pips path[fill="#ffdc78"]').count(), 5)
      if (name === 'burst') {
        const span = await p
          .locator('#cross .rail')
          .evaluateAll((nodes) => nodes.map((el) => el.getScreenCTM().e))
        assert(
          Math.abs(Math.abs(span[0] - span[1]) - 2 * 768 * (0.017 / Math.tan((69 * Math.PI) / 360))) < 0.02,
        )
      }
      if (name === 'classic' || name === 'dot') assert.equal(await p.locator('#cross svg').isVisible(), false)
      if (name === 'pistol')
        assert.equal(await p.locator('#cross .energy').getAttribute('stroke-dashoffset'), '49')
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('surgeguns')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (let i = 0; i < 4; i++) {
      for (const [name, seconds, n] of [
        ['normal', 0, 0],
        ['sun', 16, 0],
        ['fire', 16, 2],
        ['dim', 2, 0],
      ]) {
        const stats = await p.evaluate(
          ([i, seconds, n]) => {
            window.surgeStudy = seconds
            return window.weaponStudy(i, n)
          },
          [i, seconds, n],
        )
        assert.equal(stats.inSight, 0)
        if (name === 'sun') {
          assert(stats.hot < 0.11 && stats.steel > 0.42)
          if (i === 2) assert(stats.cool > 0.012)
        }
        const timer = await p.evaluate(() => {
          const n = document.querySelector('#sunClock')
          return [
            !n.hidden,
            n.querySelector('text').textContent,
            n.classList.contains('ending'),
            n.getBoundingClientRect().bottom <=
              document.querySelector('#arsenal').getBoundingClientRect().top,
          ]
        })
        assert.equal(timer[0], seconds > 0)
        if (seconds) assert.deepEqual(timer, [true, String(seconds), seconds <= 3, true])
        if (name === 'sun' || name === 'normal')
          console.log(name + i, ...[stats.hot, stats.steel, stats.cool].map((v) => Math.round(v * 1000) / 10))
        await img(name + i)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('framing')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    if (process.argv.includes('powered')) await p.evaluate(() => (window.relicStudy = true))
    for (let i = 0; i < 4; i++) {
      for (const [name, n] of [
        ['still', 0],
        ['fire', 2],
        ...(i === 1
          ? [
              ['eject', 29],
              ['load', 22],
            ]
          : []),
      ]) {
        const stats = await p.evaluate((args) => window.weaponStudy(...args), [i, n])
        console.log(name + i, stats)
        if (!n) {
          assert(Math.abs(stats.tipX - 50) < 0.35)
          assert(stats.right < 34 && stats.coverage < 11 && stats.far < 130)
        }
        assert.equal(stats.inSight, 0)
        await img(name + i)
      }
    }
    for (const motion of [0, 75, 100]) {
      const overlap = await p.evaluate((motion) => {
        document.querySelector('#motion').value = motion
        window.weaponStudy(1, 0)
        const overlap = []
        for (let i = 0; i < 90; i++) {
          const stats = window.weaponStudy(1, 1, i === 0)
          if (stats.inSight) overlap.push([i, stats.inSight])
        }
        return overlap
      }, motion)
      console.log('reload occlusion', motion, overlap)
      assert.deepEqual(overlap, [])
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('causeway')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['spawn', 0, 162, 1.65, 0, 0, 0],
      ['tide', -1, 160, 1.65, 0.78, -0.056, 0],
      ['approach', -5, 153, 1.65, 0.59, 0.19, 0],
      ['lift', 30, 134, 16.85, 1.88, -0.43, 0],
      ['stair', 0, 103, 7.35, Math.PI, -0.12, 0],
      ['fleet', 0, 108, 16.85, Math.PI, 0.17, 0],
      ['pool', 16, 143, 1.65, -0.22, -0.38, 0],
      ['ship', 0, 108, 7.35, Math.PI, 0.26, 0],
      ['high', 0, 108, 16.85, Math.PI, -0.19, 0],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (const [name, n] of [
      ['takeoff', 334],
      ['flight', 455],
      ['landed', 509],
    ]) {
      const state = await p.evaluate((n) => window.tidalLeap(n), n)
      console.log(state)
      await img(name)
      if (name === 'landed') assert(state.ground && state.landmark === 'Sunwalk')
    }
    console.log(await p.evaluate(() => window.sunStress()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('blind')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['rear', 1],
      ['flank', 3],
      ['urgent', 3],
      ['turn', 2],
      ['wound', 0],
      ['move', 0],
    ]) {
      const state = await p.evaluate((name) => window.blindStudy(name), name)
      assert.equal(state.signals, n)
      if (name === 'move' || name === 'wound') assert.equal(state.wounds[0].bearing, -Math.PI / 2)
      if (name === 'urgent') assert.equal(await p.locator('.incoming.urgent:not([hidden])').count(), 1)
      await img(name)
    }
    for (const option of ['hits', 'off', 'all']) {
      await p.evaluate((option) => {
        document.querySelector('#warnings').value = option
      }, option)
      assert.equal((await p.evaluate(() => window.blindStudy('flank'))).signals, option === 'all' ? 3 : 0)
      await p.evaluate(() => window.blindStudy('wound'))
      assert.equal(await p.locator('.direction:not([hidden])').count(), option === 'off' ? 0 : 1)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('bank')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [108, 144, 177, 200, 234, 264, 305, 345, 399, 460, 505, 538, 585, 675]) {
      const state = await p.evaluate((n) => window.bankStudy(n, n > 435, true), n)
      console.log(n, state)
      await img('wing' + n)
    }
    await p.evaluate(() => window.bankStudy(345))
    await img('below')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('emberline')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['low', -1, 12],
      ['start', 0, 12],
      ['rise', 88, 12],
      ['land', 218, 12],
      ['road', 352, 12],
      ['seal', 370, 4],
      ['dash', 590, 12],
      ['turn', 735, 12],
      ['exit', 992, 12],
      ['rush', 210, 12, true],
      ['fight', 360, 12, true],
    ]) {
      console.log(name, await p.evaluate((a) => window.lineStudy(...a), args))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('helix')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['hover', 55],
      ['early', 101],
      ['lock', 149],
      ['cast', 206],
      ['blade', 239],
      ['center', 250, true],
      ['touch', 279, true],
      ['thread', 299, true],
      ['stunned', 322, true],
      ['hit', 299],
    ]) {
      const state = await p.evaluate((args) => window.bladeStudy(...args), args)
      console.log(name, state)
      await img(name)
      if (name === 'hit') assert(state.armor < 55)
      if (name === 'thread') assert(state.stun > 1 && state.armor === 55)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('slowseal')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const frames = []
    for (let n = 1; n <= 120; n++) {
      const state = await p.evaluate((n) => window.interruptStudy(n), n)
      assert.equal(state.kills, n >= 27 ? 1 : 0)
      frames.push(await p.screenshot({ type: 'jpeg', quality: 96 }))
      if ([9, 34, 41, 49, 60, 78].includes(n))
        await p.screenshot({ path: 'review/' + process.argv[2] + '-frame' + n + '.png' })
    }
    const result = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '30',
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '16',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        'review/portal-interrupt.mp4',
      ],
      { input: Buffer.concat(frames), windowsHide: true },
    )
    assert.equal(result.status, 0, result.error?.message || result.stderr?.toString())
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('interrupt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [1, 9, 20, 27, 34, 41, 49, 60, 78, 100]) {
      const state = await p.evaluate((n) => window.interruptStudy(n), n)
      assert.equal(state.kills, n >= 27 ? 1 : 0)
      if (n === 9) assert.equal(state.hp, 23)
      await img('frame' + n)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('summon')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [1, 10, 19, 29, 39, 49, 60, 78, 100]) {
      const state = await p.evaluate((n) => window.apparition(n), n)
      assert.deepEqual(state, [2, 0, 3, 1, 4])
      await img('frame' + n)
    }
    for (const [stage, name] of ['court', 'court2', 'court3'].entries()) {
      console.log(name, await p.evaluate((n) => window.horde(n, false), stage))
      await img(name)
      if (stage === 0) {
        const cost = await p.evaluate(() => window.riftCost())
        assert(cost.actors >= 25)
        console.log('Matched views', cost)
      }
    }
    for (const [stage, name] of ['portal', 'emerge', 'pressure'].entries()) {
      console.log(name, await p.evaluate((n) => window.horde(n, false, true), stage))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('horde')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const base of [true, false]) {
      for (const [stage, name] of ['portal', 'emerge', 'pressure'].entries()) {
        console.log(name, await p.evaluate(([stage, base]) => window.horde(stage, base), [stage, base]))
        await img((base ? 'old-' : '') + name)
      }
    }
    await p.evaluate(() => window.gateStudy(-95, -69, 9.45, 1.55, -0.14, 3))
    await img('aqueduct')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('swap')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [action, w, name] of [
      ['ready', 1, 'scarce'],
      [1, 3, 'rocket'],
      ['KeyQ', 1],
      ['Digit3', 1],
      [-1, 0, 'charge'],
      ['KeyQ', 1],
    ]) {
      const state = await p.evaluate((action) => window.swapStudy(action), action)
      assert.equal(state.weapon, w)
      assert.equal(state.cool, 0.68)
      assert.deepEqual(state.slots, ['∞', '4', '0', '1'])
      if (name) await img(name)
    }
    await p.setViewportSize({ width: 768, height: 768 })
    await p.evaluate(() => window.swapStudy(1))
    await img('square')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('leaps')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['west', -30, 55, 16.85, 0, -0.17, 0],
      ['return', 30, 29, 16.85, Math.PI, -0.21, 0],
      ['ship', 142, -6, 16.85, -Math.PI / 2, -0.26, 0],
      ['gear', 228, 158, 12.05, 0, -0.18, 0],
      ['below', -30, 51, 1.65, 0, 0.81, 0],
      ['lip', 30, 46, 16.85, 0, -0.26, 0],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('hits')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const q = Math.PI / 2
    for (const [name, ...args] of [
      ['front', 0, 0, 55, 9],
      ['rear', Math.PI, 0, 5, 23],
      ['left', -q, 0.75, 55, 16],
      ['right', q, -0.61, 0, 16],
      ['turn', -q, 0.3, 1, 12, q],
      ['floor', 0, -q, 0, 5],
    ]) {
      const state = await p.evaluate((args) => window.hitStudy(...args), args)
      const markers = await p.locator('.direction:not([hidden])').evaluateAll((nodes) =>
        nodes.map((node) => {
          const m = new DOMMatrix(getComputedStyle(node).transform)
          return { ...node.dataset, angle: Math.atan2(m.e, -m.f) }
        }),
      )
      console.log(name, markers)
      assert.equal(markers.length, name === 'turn' ? 2 : 1)
      assert.equal(markers.length, state.w.length)
      assert.equal(markers[0].height, { left: 'above', right: 'below', floor: 'below' }[name] || 'level')
      assert.equal(markers[0].armor, args[2] === 0 ? 'none' : args[2] <= 5 ? 'broken' : 'hit')
      const angle = name === 'floor' ? Math.PI : args[0] + (args[4] || 0)
      assert(Math.cos(markers[0].angle - angle) > 0.999)
      if (name === 'turn') assert.equal(markers[1].armor, 'none')
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('rake')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const n of [300, 306, 309, 311, 312, 313, 314, 317, 320, 325, 334, 341, 414, 420, 423, 430]) {
      const state = await p.evaluate((n) => window.fangStudy(n), n)
      console.log(n, state.side, state.strike, state.hp)
      assert.equal(state.hp, n < 313 ? 100 : n < 423 ? 96 : 92)
      if (n >= 314) assert.equal(state.side, n >= 423 ? 1 : -1)
      assert(state.far < 7800)
      await img('hand' + n)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('fangface')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['far', 20],
      ['run', 248],
      ['close', 300],
      ['attack', 320],
      ['bite', 355],
    ]) {
      const state = await p.evaluate((n) => window.fangStudy(n), n)
      console.log(name, state)
      assert(state.far < 8300)
      assert.equal(state.hp, n >= 320 ? 96 : 100)
      if (name === 'close') assert(state.heat > 0.8)
      if (name === 'run' || name === 'bite') assert.equal(state.heat, 0)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('deckcut')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, pair, delay] of [
      ['edge', false, 32],
      ['double', true, 34],
      ['urgent', true, 50],
    ]) {
      const state = await p.evaluate(([a, b]) => window.deckCut(a, b), [pair, delay])
      console.log(name, state)
      await img(name)
      if (pair) assert(state[0] - state[1] > 0.22)
      else assert(state.inside > 3000 && state.outside === 0)
    }
    assert((await p.evaluate(() => window.rampCut())) > 1)
    await img('ramp')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('sickle')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, x] of [
      ['face', 0, 0],
      ['wind', 103, 0],
      ['close', 20, 1],
      ['dodge', 7, 1],
      ['cut', 4, 1],
      ['miss', 16, 1],
    ]) {
      const state = await p.evaluate(([n, x]) => window.sickleStudy(n, x), [n, x])
      console.log(name, state)
      if (name === 'wind') assert(state.left > 0)
      if (name === 'miss') assert(state.recover > 0.4 && state.hp === 100)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('manta')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['bridge', -264, -16, 11.49, 0, -0.093, 1],
      ['face', -261, -54, 18.05, Math.PI, -0.3, 1],
      ['low', -262, -4, 1.65, 0, 0.26, 1],
      ['side', -282, -33, 12.15, -Math.PI / 2, -0.12, 1],
      ['above', -266, -46, 24, Math.PI, -0.76, 1],
      ['head', -267, -48, 9.95, Math.PI + 0.2, 0.022, 1],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (const [i, name] of ['catch', 'wing', 'dock', 'key'].entries()) {
      const s = await p.evaluate((i) => window.tidewingDemo(i), i)
      console.log(name, s)
      await img(name)
      if (i < 3) assert(s.ride)
      else assert.equal(s.mask, 3)
    }
    const run = await p.evaluate(() => window.tidewingRun())
    console.log(run)
    await img('combat')
    assert(run.peak > 0 && run.rode && run.mask === 3)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('stormwalk')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['shells', 'lip', 'entry', 'dial', 'zap', 'exit'].entries()) {
      const state = await p.evaluate((i) => window.stormStudy(i), i)
      console.log(name, state)
      await img(name)
      if (i === 2) assert(state.ground && state.landmark === 'Stormwalk')
      if (i === 5) assert(state.storm > 0 && state.pos[2] < 99)
    }
    const report = await p.evaluate(() => window.walkCombat())
    console.log(report)
    await img('combat')
    assert(report.contacts > 0 && report.peak > 0 && report.pos[2] >= 128)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('kick')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['planted', 'blast', 'flight', 'boarded'].entries()) {
      const state = await p.evaluate((i) => window.kickDemo(i), i)
      console.log(name, state)
      await img(name)
      if (i === 1) assert(!state.ground && state.shells === 12)
      if (i === 3) assert(state.ground && Math.abs(state.pos[1] - 9.25) < 0.01 && state.shells === 16)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('score')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
      window.dawnReport()
    })
    await p.waitForTimeout(510)
    for (const [width, height] of [
      [1366, 768],
      [1024, 768],
      [1280, 720],
      [960, 768],
    ]) {
      await p.setViewportSize({ width, height })
      await img('report' + width)
      const bounds = await p.locator('.report').boundingBox()
      assert(bounds.y >= 0 && bounds.y + bounds.height <= height)
    }
    await p.setViewportSize({ width: 1366, height: 768 })
    const feat = p.locator('[data-feat="5"]')
    await feat.click()
    assert.match(await p.innerText('.replay-info'), /both crystals/)
    await img('missed')
    await p.keyboard.press('Escape')
    assert(await feat.evaluate((b) => b === document.activeElement))
    await p.locator('[data-feat="0"]').click()
    assert.equal(await p.inputValue('.transport input'), '2440')
    await img('earned')
    await p.keyboard.press('Escape')
    for (const i of [1, 3]) {
      await p.locator('[data-chamber="' + i + '"]').click()
      assert.match(await p.innerText('.replay-info'), /gold ring/)
      await img('vault' + i)
      await p.keyboard.press('Escape')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('sunrise')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['sealed', 0, -340, 1.65, 0, 0.24, -1],
      ['gate', 0, -340, 1.65, 0, 0.24, 4],
      ['near', 0, -351, 1.65, 0, 0.19, 4],
      ['court', 0, -298, 6.65, 0, 0.37, 4],
      ['side', -44, -318, 16.15, -0.81, -0.12, 3],
      ['dawn', 0, -312, 6.65, 0, 0.42, 0.8],
    ]) {
      assert.equal(await p.evaluate((args) => window.sunrise(...args), args), args[5] >= 0)
      await img(name)
    }
    for (const [name, ...args] of [
      ['corner', -44, -323, 16.15, 0, -0.1, 3],
      ['descent', -18, -346, 16.15, -1.23, -0.27, 5],
    ]) {
      await p.evaluate((args) => window.sunrise(...args), args)
      await img(name)
    }
    const sizes = await p.evaluate(() => window.finishFlight())
    assert(sizes[0] < 0.01 && sizes[5] === 1 && sizes.every((s, i) => !i || s > sizes[i - 1]))
    console.log(sizes)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('iris')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    const samples = {}
    for (const name of ['watch', 'stun', 'rage', 'cast', 'far', 'ash']) {
      samples[name] = await p.evaluate((name) => window.eyeStudy(name), name)
      console.log(name, samples[name])
      await img(name)
    }
    const { watch, stun, rage, cast } = samples
    assert(watch.white < watch.count * 0.035 && watch.amber > watch.count * 0.15)
    assert(stun.black > watch.black * 1.25 && cast.black < watch.black * 0.8)
    assert(rage.amber < watch.amber * 0.65)
    console.log(await p.evaluate(() => window.liveSweeps()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('scan')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['low', false, 1, -0.38],
      ['right', false, -1, -0.38],
      ['high', true, 1, -0.38],
      ['fire', false, 1, 0.48],
      ['hit', true, 1, 0.8],
      ['rear', true, 1, 0.51, true],
    ]) {
      const state = await p.evaluate((args) => window.scanStudy(...args), args)
      assert.equal(state.damage, name === 'hit' ? 22 : 0)
      if (name === 'rear')
        assert.equal(await p.locator('.incoming[data-kind="eye"].urgent svg:visible').count(), 1)
      console.log(name, state)
      await img(name)
    }
    const live = await p.evaluate(() => window.liveSweeps())
    console.log(live)
    assert.deepEqual(live.senses, [1, -1])
    await img('live')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('brand')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['edge', -40, -326, -0.63],
      ['fire', -40, -326, 0.18],
      ['center', -44, -326, -0.28],
      ['ramp', 0, -312, 0.18],
      ['inside', -44, -326, -0.14],
    ]) {
      const state = await p.evaluate((args) => window.sunBrand(...args), args)
      assert(Math.abs(state.y - (args[0] ? 14.66 : 5.16)) < 0.01)
      assert.equal(state.damage, args[2] > 0 ? 12 : 0)
      console.log(name, state)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('corona')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['west', -60, -312, 10.65, -1.57, 0.14, 63],
      ['rear', -44, -346, 16.15, -Math.PI / 2, 0.03, 63],
      ['end', 0, -308, 6.65, 0, 0.15, 63],
      ['wing', -44, -307, 16.15, 0, 0, 63],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (let stage = 0; stage < 4; stage++) {
      const state = await p.evaluate((i) => window.coronaRun(i), stage)
      console.log(state)
      assert(state.p[1] > 16 && state.reward === (stage === 3))
      await img('run' + stage)
    }
    console.log(await p.evaluate(() => window.stress()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('bolts')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
      window.gateStudy(-258, 134, 1.65, 0, 0, 1)
    })
    for (const name of ['head', 'side', 'low', 'reflect', 'stress']) {
      const state = await p.evaluate((name) => window.boltStudy(name), name)
      if (state) {
        console.log(name, state)
        assert(state.calls < 250, '96 bolts should be batched in both main and reflection passes')
      }
      await img(name)
    }
    assert.deepEqual(errors, [])
    console.log('live boss', await p.evaluate(() => window.stress()))
    await img('warden')
    const bolts = await p.evaluate(() => window.volley())
    assert(bolts >= 8)
    await img('volley')
    await p.evaluate(() => window.lateVolley())
    await img('fan')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('wisp')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, d, a] of [
      ['hover', 8, 2.4, 0],
      ['wind', 52, 2.4, 0],
      ['lock', 76, 2.4, 0],
      ['fire', 86, 3.8, 0],
      ['far', 76, 12, 0],
      ['rest', 120, 12, 0],
    ]) {
      const state = await p.evaluate((args) => window.wispStudy(...args), [n, d, a])
      console.log(name, state)
      assert.equal(state.shots, n >= 80 ? 1 : 0)
      if (n === 76) {
        assert(state.tell > 0.95)
        assert(state.cyan.every((count) => count > (d > 8 ? 180 : 3500)))
        assert(state.amber.every((count) => count > (d > 8 ? 32 : 1200)))
      }
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('blight')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, cut = -1] of [
      ['face', 0],
      ['prime', 50],
      ['reach', 51],
      ['rupture', 43, 0],
      ['farcut', 50, 1],
      ['drained', 54, 1],
      ['single', 65, 1],
      ['pool', 197, 0],
      ['cast', 65],
      ['lock', 103],
      ['hit', 197],
    ]) {
      const state = await p.evaluate(
        ([n, name, cut]) => window.blightStudy(n, n < 70 && !['reach', 'farcut'].includes(name), cut),
        [n, name, cut],
      )
      console.log(name, state)
      if (n === 103) assert.equal(state.shots, 2)
      if (n === 197) assert.equal(state.pools, cut < 0 ? 2 : 1)
      if (cut >= 0) assert.deepEqual(state.broken, [cut === 0, cut === 1])
      if (n === 65) assert.equal(state.shots, cut < 0 ? 2 : 1)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('orreryWalk')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['water', -265, 137, 1.65, -0.19, 0.33, 1],
      ['cross', -230, 105, 16.15, Math.PI / 2, 0.01, 1],
      ['under', -227, 117, 1.65, 1.19, 0.29, 1],
      ['return', -298, 105, 16.15, -Math.PI / 2, 0, 1],
      ['over', -268, 94, 16.15, -2.61, -0.08, 1],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (let i = 0; i < 5; i++) {
      const state = await p.evaluate((i) => window.dialRun(i), i)
      console.log(state)
      if (i < 3) assert(state.dials[i] > 0)
      if (i === 4) assert.equal(state.wards, 1)
      await img('run' + i)
    }
    const combat = await p.evaluate(() => window.archiveStress(true))
    console.log(combat)
    assert(combat.actors > 5 && combat.hp > 0)
    await img('patrol')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('moonwalk')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (let i = 0; i <= 3; i++) {
      const state = await p.evaluate((i) => window.moonRun(i), i)
      if (i) assert.equal(state[0], i, JSON.stringify(state))
      await img('jump' + i)
    }
    await p.evaluate(() => window.gateStudy(-282, 96, 8.65, 1.13, -0.05, 1))
    await img('below')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('archive')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['fire', -282, 96, 8.65, 1.13, -0.16, 1],
      ['wall', -289, 96, 9, Math.PI / 2, 0.095, 1],
      ['wheel', -268, 104, 9, 1.1, 0.07, 0],
      ['entry', 0, 158, 1.65, 0.43, 0.09, 0],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    console.log(
      await p.evaluate(async () => {
        window.gateStudy(-282, 96, 8.65, 1.13, -0.16, 1)
        return window.archiveStress()
      }),
    )
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('patrol')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['far', 48],
      ['near', 20],
      ['close', 7],
    ]) {
      assert.equal(await p.evaluate((n) => window.patrolStudy(n), n), n < 35)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('flychase')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, side, u] of [
      ['coil', 1, 0.26],
      ['attack', 1, 0.73],
      ['catch', 1, 0.95],
      ['east', -1, 0.8],
    ]) {
      const state = await p.evaluate(([s, t]) => window.pistonChase(s, t), [side, u])
      console.log(name, state)
      assert(state.hp > 0 && Math.abs(state.land[0] - 150 + side * 19) < 6.4)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('flywheel')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['approach', 171, -96, 11, -Math.PI * 1.5, 0.16, 12],
      ['side', 161, -103, 14.25, 2.1, 0.3, 12],
      ['deck', 153, -96, 21.15, Math.PI / 2, -0.18, 12],
      ['high', 134, -98, 21.15, -1.7, -0.15, 12],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
    for (const [n, name] of [
      [0, 'plate'],
      [95, 'soar'],
      [83, 'run'],
      [53, 'leap'],
      [97, 'reward'],
    ]) {
      const state = await p.evaluate((n) => window.pistonTrial(n), n)
      console.log(name, state)
      await img(name)
      if (name === 'reward') {
        assert.equal(state.reward, 1)
        assert.equal(state.ammo, 7)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('requiem')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['ready', 100],
      ['sing', 88],
      ['charge', 32],
      ['impact', 43],
      ['quiet', 76],
    ]) {
      const state = await p.evaluate(([n, watch]) => window.choirWalk(n, watch), [n, name !== 'ready'])
      console.log(name, state)
      await img(name)
      if (name === 'sing') assert(state.spirits === 6 && state.choir === 0)
      if (name === 'quiet') assert(state.spirits === 0 && state.kills > 0 && state.choir === 0)
    }
    for (const charge of [3, 6]) {
      assert.equal(await p.evaluate((charge) => window.choirDial(charge), charge), charge)
      await img('charge' + charge)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('salvo')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.evaluate(() => window.reboundStudy(0, 3, false, true))
    for (const n of [9, 16, 24, 32, 41, 52, 68]) {
      const state = await p.evaluate((n) => window.advanceVolley(n), n)
      if (n === 68) assert.deepEqual(state, { targets: 0, turns: 3, active: 0, kills: 3 })
      console.log(n, state)
      await img('salvo' + n)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('rebound')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, count] of [
      ['incoming', 9, 2],
      ['pearl', 11, 2],
      ['through', 21, 2],
      ['turn', 18, 2],
      ['flight', 31, 2],
      ['cross', 27, 4],
      ['impact', 55, 2],
    ]) {
      const state = await p.evaluate(
        (a) => window.reboundStudy(...a),
        [n, count, name === 'pearl' || name === 'through'],
      )
      console.log(name, state)
      await img(name)
      assert.equal(state.turns, n === 9 ? 0 : count)
      if (name === 'impact') assert.equal(state.kills, 2)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('skyglass')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, s, combat] of [
      ['up', 1, 1],
      ['landing', 255, 1],
      ['lens', 350, 1],
      ['leap', 416, 1],
      ['shield', 515, 1],
      ['reverse', 270, -1],
      ['fight', 320, -1, true],
    ]) {
      const state = await p.evaluate((args) => window.skyglassStudy(...args), [n, s, combat])
      console.log(name, state)
      await img(name)
      if (name === 'shield') assert(state.shield > 5 && state.land === 'Skyglass')
      if (name === 'fight') assert(state.actors > 0)
    }
    await p.evaluate(() => window.gateStudy(114, -147, 1.65, 0, 0.32, 10))
    await img('aisle')
    const run = await p.evaluate(() => window.skyglassRun())
    console.log(run)
    await img('rush')
    assert(run.active > 30 && run.peak > 0 && run.hp > 0 && run.land === 'Skyglass')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('phase')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.evaluate(() => window.gateStudy(126, -157, 1.65, 0, 0.26, 10))
    await img('entry')
    for (const [name, n] of [
      ['lane', 1],
      ['exit', 34],
      ['link', 135],
      ['live', 241],
    ]) {
      const state = await p.evaluate(([n, combat]) => window.passHall(n, combat), [n, name === 'live'])
      console.log(name, state)
      await img(name)
      if (name === 'live') assert(state.actors > 0 && state.pair === 2 && state.boost > 7)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('cloister')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['landing', 102, -220.5, 3.456, -1.45, 0.29, 10],
      ['aisle', 114, -147, 1.65, 0, 0.32, 10],
      ['glass', 121, -191, 1.65, -0.35, 0.49, 10],
      ['vault', 114, -193, 1.65, 0, 1.15, 10],
      ['cross', 93, -192, 6.85, -Math.PI / 2, 0.12, 10],
      ['north', 138, -230, 7, Math.PI, 0.23, 10],
      ['way', 114, -190, 1.65, -0.31, 0.24, 10],
      ['gate', 138, -233, 8.65, 0, 0.24, 10],
      ['center', 114, -158, 1.65, 0, 0.29, 10],
      ['west', 90, -192, 6.85, Math.PI, 0.35, 10],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('ossuary')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['landing', -102, -209, 1.65, 2.52, 0.36, 10],
      ['north', -120, -209, 1.65, Math.PI, 0.38, 10],
      ['teeth', -111, -187, 1.65, -2.81, 0.22, 10],
      ['tunnel', -120, -174, 1.65, 0, 0.12, 10],
      ['south', -120, -129, 1.65, 0, 0.32, 10],
      ['loft', -93, -201, 11, 2.27, -0.19, 10],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('railrun')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['crypt', -47, -220.5, 16.15, Math.PI / 2, -0.12, 10],
      ['mirror', 47, -220.5, 16.15, -Math.PI / 2, -0.12, 10],
      ['landing', -36, -220.5, 16.15, -Math.PI / 2, -0.07, 10],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (const [s, n, name] of [
      [-1, 82, 'dive'],
      [-1, 119, 'west'],
      [1, 245, 'east'],
    ]) {
      const live = await p.evaluate(([s, n]) => window.railExit(s, n), [s, n])
      console.log(live)
      await img(name)
      if (name !== 'dive') assert(live.pos[0] * s > 100 && live.pos[1] < 5 && live.kills > 0)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('hymn')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['west', -60, -186, 1.65, -1.47, 0.56, 10],
      ['east', -9, -189, 1.65, 1.57, 0.43, 10],
      ['south', -36, -158, 3, 0, 0.4, 10],
      ['launch', -36, -189, 13.65, 0, 0.55, 10],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    for (const [name, n, pitch] of [
      ['rise', 48, 0.36],
      ['flight', 69, -0.39],
      ['rail', 100, -0.07],
    ]) {
      const pos = await p.evaluate(([n, pitch]) => window.hymnStep(n, pitch), [n, pitch])
      console.log(name, pos)
      if (name === 'rail') assert.deepEqual(pos, [-36, 16.15, -220.5])
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('harp')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['upper', 37, 90, 16.85, -Math.PI / 2, 0.016, 0],
      ['lower', 60, 108, 1.65, 0, 0.27, 0],
      ['return', 110, 90, 16.85, Math.PI / 2, 0.05, 0],
      ['below', 35, 90, 1.65, -Math.PI / 2, 0.24, 0],
      ['organ', 117, 97, 1.65, 0, 0.25, 0],
      ['vault', 63, 112, 1.65, 0.13, 0.28, 0],
      ['swans', 45, 93, 16.85, -1.03, 0.39, 0],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    const crossing = await p.evaluate(() => window.harpRun())
    console.log(crossing)
    assert(crossing.x > 66 && crossing.actors >= 2 && crossing.notes >= 5)
    await img('guards')
    await p.evaluate(() => window.harpRun(142))
    await img('approach')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('mantis')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, d] of [
      ['hover', 195, 5],
      ['draw', 267, 5],
      ['lock', 321, 5],
      ['single', 321, 5],
      ['break', 298, 5],
      ['fire', 333, 5],
      ['far', 321, 27],
      ['idle', 195, 27],
    ]) {
      const state = await p.evaluate((args) => window.mantisStudy(...args), [n, d, name])
      console.log(name, state)
      if (name === 'lock') assert(state.white.every((c) => c > 500))
      if (name === 'far') assert(state.white.every((c) => c > 4))
      if (name === 'single') assert(state.white[0] < 100 && state.white[1] > 500 && state.white[2] < 100)
      if (name === 'break') {
        assert.equal(state.volley, 2)
        assert(state.white[0] > 500 && state.white[1] > 500 && state.white[2] < 100)
      }
      if (name === 'hover' || name === 'idle') assert(state.white.every((c) => c < 100))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('counterfire')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['draw', 303],
      ['charged', 365],
      ['reversal', 379],
    ]) {
      const state = await p.evaluate((n) => window.bridgeDuel(n), n)
      console.log(name, state)
      if (name === 'draw') assert.equal(state.targets, 3)
      if (name === 'charged') assert(state.stored)
      assert.equal(state.hp, name === 'reversal' ? 23 : 95)
      await img(name)
    }
    for (const [name, ...args] of [
      ['hit', -1, 31, -1, false],
      ['store', 1, 235, -1, false],
      ['fade', -1, 787, -1, false],
      ['return', -1, 70, 62, true],
      ['east', 1, 70, 62, true],
    ]) {
      const state = await p.evaluate((args) => window.shieldStudy(...args), args)
      console.log(name, state)
      assert.equal(state.hp, 100)
      if (args[3]) assert.deepEqual(state.damage, [72, 72, 72])
      else assert(state.remaining > 0)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('spillfight')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, yaw] of [
      ['west', 346, 1.56],
      ['east', 360, -1.56],
      ['closing', 448, -1.56],
      ['pursuit', 542, 1.56],
    ]) {
      const state = await p.evaluate(([n, y]) => window.spillFight(n, y), [n, yaw])
      console.log(name, state)
      assert(state.hp > 0)
      for (const [id, x, , z] of state.jumps)
        for (const [other, u, , v] of state.jumps) if (other !== id) assert(Math.hypot(x - u, z - v) > 2.63)
      if (name === 'closing') assert(state.jumps.length >= 2)
      if (name === 'pursuit') assert(state.boarded >= 3)
      await img(name)
    }
    for (const side of [-1, 1]) {
      await p.evaluate((s) => window.gateStudy(48 * s, -8.4, 16.85, -s * 1.42, 0.03, 3), side)
      await img(side === 1 ? 'fire' : 'tide')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('spout')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['exit', -60, -69.6, 9.45, -1.34, -0.32, 3],
      ['turn', -53, -69.6, 7.96, -2.16, -0.37, 3],
      ['gate', -45, -64, 4.99, Math.PI, -0.21, 3],
      ['court', -24, -44, 1.65, 1.4, 0.15, 3],
      ['high', -49, -7, 16.85, 0, -0.45, 3],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    if (!process.argv.includes('before')) {
      for (const [name, n] of [
        ['launch', 0],
        ['rise', 67],
        ['air', 86],
        ['land', 49],
      ]) {
        const state = await p.evaluate((n) => window.spoutStudy(n), n)
        console.log(name, state)
        if (name === 'land') assert(state.landed && Math.abs(state.player[1] - 16.85) < 0.01)
        await img(name)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('snapstudy')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const n of [0,9,19,27,36,45,57,62]){
      const state=await p.evaluate(i=>window.impactTest(i,false,true),n)
      if(n>0)assert.equal(state.kills,1)
      if(n>0)await img('snap'+n)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('hingefilm')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    const frames=[]
    for(let n=0;n<180;n++){
      const state=await p.evaluate(i=>window.impactTest(i,true),n)
      if(n===44) assert.equal(state.hp,23)
      if(n===102) assert.equal(state.fall,1)
      if(n===179) assert.equal(state.fall,0)
      frames.push(await p.screenshot({type:'jpeg',quality:94,clip:{x:235,y:64,width:896,height:640}}))
      if([42,103,116].includes(n))await img('live'+n)
    }
    const result=spawnSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
      '-c:v','libx264','-preset','fast','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart','review/fang-impact.mp4'],
      {input:Buffer.concat(frames),windowsHide:true})
    assert.equal(result.status,0,result.stderr?.toString())
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('impactTest')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const n of [0,7,17,50,67,86,120]){
      const state=await p.evaluate(i=>window.impactTest(i),n)
      console.log(n,state)
      if(n===7)assert.equal(state.hp,23)
      if(n===67)assert.equal(state.fall,1)
      if(n===120)assert.equal(state.fall,0)
      if(n!==120)await img('hit'+n)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('districtStudy')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [name,...args] of [
      ['landing',0,162,1.65,0,.03,0],['orrery',0,51,1.65,0,.09,0],
      ['tide',-118,30,1.65,Math.PI/2,.08,0],['ember',118,30,1.65,-Math.PI/2,.08,0],
      ['nave',0,-116,1.65,0,.12,15],
    ]){
      await p.evaluate(a=>window.gateStudy(...a),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('gatekeys')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    await p.evaluate(()=>window.gateStudy(0,-80,1.65,0,-.08,3))
    const direct=await p.evaluate(()=>window.gateKeys(['KeyG']))
    console.log(direct)
    assert.equal(direct.goal,'Hoist wheel')
    assert(direct.turn)
    await img('turn')
    const front=await p.evaluate(()=>window.gateKeys([],true))
    assert(!front.turn)
    await img('trail')
    const off=await p.evaluate(()=>window.gateKeys(['KeyG']))
    assert(!off.gate&&!off.turn)
    const map=await p.evaluate(()=>window.gateKeys(['Tab','KeyG','Tab']))
    assert.equal(map.goal,direct.goal)
    await img('resume')
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('transept')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const [name,...args] of [
      ['nave',0,1.65,21,0,.19],['cross',0,4.25,0,-1.57,.14],
      ['blue',17*-1,5.95,0,1.57,.13],['amber',17,5.95,0,-1.57,.11],
      ['loft',-27,7.51,-5.7,1.82,.05],['return',-39,7.51,-4,-1.68,-.08],
      ['apse',33,1.65,6,-.83,.24],['throne',39,4.85,0,1.59,.07]
    ]){
      await p.evaluate(a=>window.choirView(...a,2),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('valves')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const [name,...args] of [
      ['south',0,1.65,10,Math.PI,.07],['west',-7,3.8,-7,Math.PI/2,.22],
      ['westface',-15,6.25,1,0,.03],['hall',9,1.65,4,2.52,.05],
      ['drain',1,1.65,14,Math.PI-.14,-.12]
    ]){
      await p.evaluate(a=>window.choirView(...a),[...args,1,name==='drain'])
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('millwalk')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const [name,...args] of [
      ['entry',32,1.65,8,.35,.08],['hot',20,1.65,-6,-Math.PI/2,.12],
      ['cold',18,6.25,8,-1.34,-.16],['turn',34,1.65,-7,1.78,.11],
      ['steam',32,1.65,6,1.48,.26],['court',2,1.65,-6,-1.72,.13]
    ]){
      await p.evaluate(a=>window.choirView(...a,1),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('organwalk')) {
    await p.evaluate(()=>document.querySelector('#play').click())
    for (const [name,...args] of [
      ['start',0,1.65,21,0,.06],['court',-3,1.65,-4,.12,.19],
      ['ascent',-18,1.65,-18,-Math.PI/2,.27],['cross',-9,7.25,-18,-Math.PI/2,-.18],
      ['aisle',-3.7,7.25,-19,0,-.06],['below',0,1.65,-21,0,.08],
      ['loft',0,7.25,-31,Math.PI,-.1]
    ]){
      await p.evaluate(a=>window.choirView(...a),args)
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('buckStudy')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const n of [0,295,307,334,372,440,478]) {
      const state=await p.evaluate(n=>window.sluiceRam(n,true,true),n)
      console.log(state)
      if(n===334)assert(state.daze>1)
      if(n)await img('buck'+n)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('sluiceRam')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const dash of [false,true]) {
      for (const n of [0,228,278,306,330]) {
        const state=await p.evaluate(([n,dash])=>window.sluiceRam(n,dash),[n,dash])
        console.log(state)
        if(n)await img((dash?'dash':'run')+n)
      }
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('breaker')) {
    await p.evaluate(()=>{document.querySelector('#third').click();document.querySelector('#play').click()})
    for (const [name,n] of [['start',12],['launch',34],['wave',74],['slope',144],['bend',224]]) {
      await p.evaluate(()=>window.downstream(0))
      const state=await p.evaluate(n=>window.downstream(n),n)
      console.log(name,state)
      assert(state.wave[0]>state.player[0])
      await img(name)
    }
    assert.deepEqual(errors,[])
  } else if (process.argv.includes('current')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['west', -95, -69, 9.45, 1.55, -0.14, 3],
      ['canopy', -151, -73.6, 12.45, -1.55, 0.18, 3],
      ['crest', -179, -70, 6.1, -1.56, 0.21, 3],
      ['turn', -72, -70, 9.45, 1.56, 0.12, 3],
      ['bend', -116, -73.6, 12.45, -Math.PI / 2, -0.24, 3],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    await p.evaluate(() => window.downstream(0))
    const state = await p.evaluate(() => window.downstream(74))
    console.log(state)
    assert(state.wave[0] > state.player[0] + 4)
    await img('wave')
    const crossing = await p.evaluate(() => window.downstream(385))
    console.log(crossing)
    assert(crossing.player[0] > -65 && Math.abs(crossing.player[2] + 69.6) < 0.01)
    await img('outlet')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('chime')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['high', 237, -33, 12.05, -0.33, 0.02, 4],
      ['plate', 237, -47, 12.05, 0, -0.32, 4],
      ['under', 258, -17, 1.65, 0, 0.32, 4],
      ['rear', 258, -95, 11.65, Math.PI, 0.05, 4],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('crosswind')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['north', 0, -180, 8.25, 0, 0.24, 10],
      ['lane', -67, -220.5, 16.15, -Math.PI / 2, 0.04, 10],
      ['entry', -90, -220, 1.65, -Math.PI / 2, 0.41, 10],
      ['loft', -36, -185, 13.65, -0.69, 0.09, 10],
      ['gate', 0, -220.5, 16.15, 0, -0.25, 10],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    const sprint = await p.evaluate(() => window.railRun())
    console.log(sprint)
    await img('dash')
    assert.equal(sprint.zone, 'Starbridge')
    assert.equal(sprint.wind, 1)
    assert(sprint.x > 16)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('sanctums')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, x, z, yaw, tx, tz] of [
      ['spark', -73, 156, 1.91, -90, 162],
      ['frost', -314, -24, 1.57, -330, -24],
      ['jade', 307, 60, -1.57, 324, 60],
      ['nova', 27, -161, 0.12, 24, -180],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), [x, z, 1.65, yaw, 0.19, 1023])
      assert.deepEqual(
        await p.evaluate((args) => window.sightline(...args), [tx, tz]),
        [],
        name + ' entrance blocked',
      )
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('locks')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['crest', 0, -55, 16.85, 0, 0.19, 2],
      ['wheel', 270, 41, 1.65, 0, 0.26, 0],
      ['nave', 0, -60, 1.65, 0, 0.24, 2],
      ['beacons', 0, -224, 1.65, 0, 0.2, 26],
      ['key', -215, -30, 1.65, -Math.PI / 2, 0.22, 1],
      ['back', -172, -30, 1.65, Math.PI / 2, 0.22, 1],
      ['open', 0, -60, 1.65, 0, 0.24, 10],
      ['kiln', 134, 144, 6.45, -Math.PI / 2, 0.06, 0],
      ['vault', 283, 60, 1.65, -Math.PI / 2, 0.16, 0],
      ['relic', -49, 156, 1.65, Math.PI / 2, 0.25, 0],
      ['drop', -49, 156, 1.65, Math.PI / 2, 0.25, 0, 6],
      ['pass', -49, 156, 1.65, Math.PI / 2, 0.25, 0, 92],
    ]) {
      await p.evaluate((args) => window.gateStudy(...args), args)
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('codex')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['hall', -230, 94, 16.15, 1.57, 0.14],
      ['book', -274, 60, 16.15, -1.57, 0.08],
      ['stacks', -228, 120, 1.65, 0.63, 0.36],
      ['sluice', -282, 106, 8.65, 0, 0.33],
      ['pad', -305, 78, 1.65, -1.57, 0.47],
    ]) {
      await p.evaluate((args) => window.codexStudy(...args), args)
      await img(name)
    }
    assert(await p.evaluate(() => window.codexMap()))
    await p.keyboard.press('Tab')
    await img('map')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('spark')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, c] of [
      ['empty', 0, 0],
      ['half', 55, 3],
      ['ready', 40, 5],
      ['beam', 9, 0],
    ]) {
      const state = await p.evaluate((n) => window.spark(n), n)
      console.log(name, state)
      await img(name)
      assert.equal(state[0], c)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('oracle')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [i, name] of ['idle', 'rise', 'sight', 'release', 'dodge'].entries()) {
      const s = await p.evaluate((i) => window.oracleStudy(i), i)
      console.log(name, s)
      await img(name)
      if (i === 2) assert.equal(s.charge, 5)
      if (i === 3) assert.equal(s.shots, 5)
    }
    const counter = await p.evaluate(() => {
      window.oracleStudy(0)
      window.oracleStudy(1)
      window.oracleStudy(2)
      return window.shatterStudy()
    })
    console.log(counter)
    await img('broken')
    assert.equal(counter.hp, 65)
    assert.equal(counter.shots, 4)
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('flux')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n] of [
      ['ready', 0],
      ['cast', 24],
      ['charge', 101],
      ['arcs', 50],
      ['burst', 52],
      ['gone', 39],
    ]) {
      const state = await p.evaluate((n) => window.fluxDemo(n), n)
      console.log(name, state)
      await img(name)
      if (name === 'cast') assert(state.ammo === 66 && state.links === 4)
      if (name === 'burst') assert(state.pulse === 5 && state.charge === 4 && state.links === 8)
      if (name === 'gone') assert(!state.pulse)
    }
    for (const active of [false, true]) {
      const report = await p.evaluate((active) => window.fluxPressure(active), active)
      console.log(report)
      if (active) assert(report.links > 0)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('volt')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, n, a, boost] of [
      ['idle', 20, 160],
      ['spin', 59, 160],
      ['low', 63, 21],
      ['empty', 62, 2],
      ['gold', 63, 234, true],
    ]) {
      console.log(name, await p.evaluate((args) => window.volt(...args), [n, a, boost]))
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('range')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const boost of [false, true]) {
      let prev = 0
      for (const [label, phase] of [
        ['ready', -1],
        ['fire', 0.035],
        ['break', 0.3],
        ['throw', 0.465],
        ['load', 0.64],
        ['close', 0.84],
        ['rest', 1.04],
      ]) {
        const tick = Math.round((phase * 120 * 0.74) / (boost ? 1.6 : 1))
        const state = await p.evaluate(([n, b]) => window.range(n, b), [tick - prev, boost])
        prev = Math.max(0, tick)
        if (phase > 0) assert.equal(state[1], 25)
        if (label === 'rest') assert(state[0] <= 0)
        if (!boost || label === 'throw') await img((boost ? 'fast-' : '') + label)
      }
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('siege')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (let i = 0; i <= 4; i++) {
      const state = await p.evaluate((k) => window.siege(k), i)
      console.log(state)
      await img(['crab', 'brace', 'lob', 'warning', 'blast'][i])
      if (i === 4) assert.equal(state[2], 22)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('siren')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (let i = 0; i < 4; i++) {
      const state = await p.evaluate((k) => window.sirenRun(k), i)
      console.log(state)
      await img('gate' + i)
      assert.equal(state[0], i)
      assert.equal(await p.locator('#surge .lit').count(), i===3?0:i)
      assert.equal(await p.locator('#surge .next').count(), Number(i===1||i===2))
      if (i === 3) assert(state[1] > 21)
      if(i===2) {
       await p.evaluate(()=>window.sirenView(-318,-186,0,0))
       await img('glass')
       await p.evaluate(()=>window.sirenView(-315.99,-186,-Math.PI/2,.01))
      }
    }
    for (const [name,x,z,yaw,pitch] of [
      ['triptych',-319,-181,0,0],
      ['turn',-295,-186,-2.05,-.28],['leap',-288,-187.8,Math.PI,-.24],['return',-348,-168,0,-.17],
    ]) {
      await p.evaluate(a=>window.sirenView(...a),[x,z,yaw,pitch])
      await img(name)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('reefPerf')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const force of [false, true, true, false])
      console.log(force, await p.evaluate((f) => window.reefRun(f), force))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('reef')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [id, ...args] of [
      ['entry', -318, -108, 0.23, 0],
      ['study', -318, -111, 0.24, 0],
      ['shell', -318, -123, 0.26, 0],
      ['ramp', -335, -115, 0.16, 0.28],
      ['rim', -348, -146, 0.04, -1.23],
      ['moon', -290, -173, 0.13, -0.86],
      ['gap', -348, -166, -0.12, -0.3],
      ['cross', -348, -186, -0.05, -1.54, 10],
      ['below', -319, -201, 0.23, 3.14],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(id)
    }
    assert.deepEqual(errors, [])
    assert.ok((await p.evaluate(() => window.reefFight())) > 0)
    await img('battle')
    console.log(await p.evaluate(() => window.reefRun()))
    await img('west')
    console.log(await p.evaluate(() => window.reefMap()))
    await img('map')
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('shrike')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const stage of ['upper', 'hover', 'lock', 'attack', 'fall', 'patrol']) {
      console.log(await p.evaluate((v) => window.shrikeRun(v), stage))
      await img(stage)
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('bridges')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    for (const [name, ...args] of [
      ['west', -30, -6, 0.07, Math.PI / 2, 15.2],
      ['east', 30, -6, 0.07, -Math.PI / 2, 15.2],
      ['board', 136, -6, -0.23, -Math.PI / 2, 15.2],
      ['turn', -102, -7, -0.12, Math.PI, 15.2],
      ['falls', -111, 62, 0.28, -0.38],
      ['low', -61, 18, 0.33, 0.68],
      ['court', 0, 53, 0.28, 0],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    for (const s of [-1, 1]) {
      console.log(await p.evaluate((v) => window.crossingFight(v), s))
      await img(s < 0 ? 'chase' : 'duel')
    }
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('vista')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
      window.ride(0)
    })
    await img('arrival')
    for (const [name, ...args] of [
      ['stairs', 0, 136, 0.11, 0],
      ['court', 0, 53, 0.28, 0],
      ['upper', 30, 65, 0.19, 0.4, 15.2],
      ['arch', 0, 97, 0.18, 0],
      ['reverse', -32, 3, 0.42, -1.69, 7],
      ['blue', -30, 10, 0.31, 0, 15.2],
      ['gap', 30, 51, 0.1, 0, 15.2],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    console.log(await p.evaluate(() => window.sunStress()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('landing')) {
    await p.evaluate(() => {
      document.querySelector('#third').click()
      document.querySelector('#play').click()
    })
    await p.keyboard.press('Tab')
    await p.keyboard.press('r')
    await img('route')
    await p.keyboard.press('Tab')
    for (let i = 0; i < 4; i++) {
      console.log(await p.evaluate((n) => window.ride(n), i))
      await img('ride' + i)
    }
    for (const [name, ...args] of [
      ['landing', 0, 150, 0.05, 0],
      ['start', 0, 162, 0.012, 0],
      ['lift', 14, 151, 0.21, -0.68],
      ['sun', 21, 108, 0.035, Math.PI / 2, 15.2],
      ['deck', 30, 120, 0.08, 0.23, 15.2],
      ['skywalk', 0, 90, 0.06, 0, 15.2],
      ['below', 0, 104, 0.14, 0],
    ]) {
      await p.evaluate((a) => window.inspect(...a), args)
      await img(name)
    }
    console.log(await p.evaluate(() => window.sunStress()))
    assert.deepEqual(errors, [])
  } else if (process.argv.includes('archer')) {
    for (const [i, close] of [
      [0, true],
      [1, false],
    ]) {
      console.log(await p.evaluate(([i, c]) => window.bow(i, c), [i, close]))
      await img('archer' + i)
    }
    await p.evaluate(() => window.ring())
    await img('toll')
    assert.deepEqual(errors, [])
  } else {
    await p.click('#third')
    if (!process.argv.includes('quick')) await img('menu')
    await p.click('#play')
    await img('start')
    await p.keyboard.press('Tab')
    await img('map')
    await p.keyboard.press('r')
    await img('route')
    await p.keyboard.press('Tab')
    await p.waitForTimeout(320)
    for (const [id, ...args] of [
      ['reliquary', -73, 156, 0.141, 1.91],
      ['court', 0, 51, 0.23, 0],
      ['mill', -141, 126, 0.19, Math.PI / 2],
      ['forge', 229, 129, 0.11, -Math.PI / 2],
      ['moon', -206, -141, 0.43, 0.98],
      ['stair', 126, -108, 0.14, 0],
      ['archive', -263, 126, 0.23, 0],
      ['keys', 117, 84, -0.23, 0],
      ['choirwalk', 102, 90, 0.18, -0.34],
      ['smeltery', 134, 154, 0.25, -0.65],
      ['west', -43, 42, 0.038, 1.77],
      ['cistern', -264, -23, 0.27, 0],
      ['tide', -286, -12, 0.144, -0.41],
      ['bells', 244, -15, 0.219, 0],
      ['aqueduct', -152, -80, 0.2, -0.89],
      ['viaduct', 162, -102, 0.14, 1.43],
      ['crypt', -120, -126, 0.265, 0],
      ['glass', 114, -144, 0.25, 0],
      ['nave', 0, -110, 0.12, 0],
      ['end', 0, -263, 0.19, 0],
    ]) {
      if (
        process.argv.includes('quick') &&
        !['stair', 'moon', 'keys', 'archive', 'choirwalk', 'west', 'cistern', 'smeltery'].includes(id)
      )
        continue
      console.log(await p.evaluate((a) => window.inspect(...a), args))
      await img(id)
    }
    console.log(await p.evaluate(() => window.stress()))
    await img('warden')
    assert.deepEqual(errors, [])
  }
} finally {
  await b.close()
  await server.close()
}
