import { chromium } from 'playwright-core'
import { createServer } from 'vite'
let server = await createServer({
  plugins: [
    {
      name: 'review',
      transform(src, id) {
        if (id.endsWith('/main.js'))
          return (
            src +
            `
window.shot=(n)=>{
 if(${process.argv.includes('districts')})load(Math.max(0,n))
 for(let m of actors.values())scene.remove(m);actors.clear();mode=n<0?'intro':'play';menuCast.visible=n<0
 $('menu').hidden=$('shade').hidden=n>=0;$('hud').hidden=n<0||!${process.argv.includes('hud')}
 g.enemies.length=0
 if(${process.argv.includes('hazards')}&&n===6){
 g.rings.push({m:V(0,0,12),kind:'vent',age:.42,radius:3.45},{m:V(-5,0,12),kind:'venom',age:.51,radius:2.24},{m:V(0,0,0),kind:'wave',age:1,radius:9})
 input.pitch=-.11
 }
 if(n===8&&${process.argv.includes('choir')}){g.enemies.push({type:5,choir:true,hp:1600,m:V(0,4.36,5),size:2.25,age:2,flash:0});g.seals.forEach(s=>s.taken=true);g.claimed=3}
 for(let [x,z,id] of [[-2.56,15.4,n<1?0:n],[.14,10.6,0]]){
 if(n>=0&&!${process.argv.includes('districts')})g.enemies.push({type:id,m:V(x,1.12,z),size:.81,age:1.55,flash:0,wind:0})
 }
 if(${process.argv.includes('combat')}&&n===0){
 g.enemies=[[1,-4,3.8,14],[2,-.55,1.28,13],[4,4.4,3.34,14]].map(([type,x,y,z])=>({type,m:V(x,y,z),size:type===1?.74:.93,age:1.55,flash:0,wind:0}))
 }
 if(${process.argv.includes('charge')}&&n===0){
   g.enemies=[{type:3,m:V(-1.5,1.45,10),rush:V(.175,0,.985),distance:13,hp:151,size:1.04,age:1,wind:.46,flash:0,tell:.725}]
 }
 if(${process.argv.includes('terrace')}&&n===0){
 g.p.set(-18,5.45,5)
 input.yaw=-1.24
 }
 input.x=0;g.time=1.55;g.weapon=Math.min(3,Math.max(0,n));camera.fov=69
 input.pitch=${process.argv.includes('terrace')}?-.233:.113
 if(${process.argv.includes('span')}&&n===2){
   g.p.set(-12,7.51,-6)
   input.yaw=-1.52
   input.pitch=-.201
 }
 render(.3,1.55)
 if(${process.argv.includes('effects')}&&n>=0){
 event('fire',g.p,n)
 if(n===3)event('burst',V(0,1.1,4),-1)
 render(.022,1.572);render(.01,1.582)
 }
 if((${process.argv.includes('cast')}||${process.argv.includes('ram')})&&n===0){
 const studio=new T.Scene()
 studio.background=new T.Color(0x756474)
 const cam=new T.PerspectiveCamera(36,1366/768,.01,50)
 cam.position.set(0,0,10.58)
 for(let [x,y,j] of ${process.argv.includes('ram')}?[[-2.96,0,3],[2.94,0,3]]:[[-3.67,.394,1],[0,-.34,2],[3.62,.04,4]]){
 let m=models[j].clone();m.position.set(x,y,0);studio.add(m);if(j===3){m.scale.setScalar(1.29);m.rotation.y=x<0?.21:-1.35}
 }
 updateLight(1.09,0,0,false,cam.position,[])
 compose(renderer,()=>{renderer.clear();renderer.render(studio,cam)})
 }
 mode='freeze'
}
`
          )
      },
    },
  ],
  server: { host: '127.0.0.1', port: 5192 },
})
await server.listen()
let browser = await chromium.launch({ channel: 'chrome' })
try {
  let p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  // Never capture the desktop pointer during headless playback.
  await p.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {},
      configurable: false,
    })
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 1000))
  })
  p.on('pageerror', console.error)
  await p.goto(server.resolvedUrls.local[0])
  for (let i of process.argv.includes('districts')
    ? process.argv.includes('choir')
      ? [8]
      : process.argv.includes('ice')
        ? [6, 7, 8]
        : [1, 2, 3, 4, 5]
    : [-1, 0, ...(process.argv.includes('all') ? [1, 2, 3] : [])]) {
    await p.evaluate((i) => window.shot(i), i)
    await p.waitForTimeout(150)
    await p.screenshot({ path: 'review/' + process.argv[2] + '-' + (i < 0 ? 'menu' : i) + '.png' })
  }
} finally {
  await browser.close()
  await server.close()
}
