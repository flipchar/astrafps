// Horizontal dimensions are in chapel plan units. Glass heights use metres.
export const windows = [
  { side: -1, name: 'Azure', y: 13.5, color: 0x41eaff },
  { side: 1, name: 'Amber', y: 11.5, color: 0xff9f28 },
]

export function chapelState(scale) {
  return {
    order:[0], next:0, index:0,
    roses:windows.map((w,i)=>({...w, rose:true, i, x:w.side*43.6*scale, z:0, radius:3.2, lit:null}))
  }
}

function request(c,n){
  if(!c.order.includes(n))c.order.push(n)
}

export function enterChapel(g) {
  const c=g.chapel
  if(g.p.z<12*g.scale)request(c,1)
  for(const r of c.roses)if(g.p.x*r.side>21*g.scale)request(c,2+r.i)
}

export function lightRose(g,r) {
  if(r.lit!==null)return false
  r.lit=g.time
  request(g.chapel,1)
  request(g.chapel,2+r.i)
  request(g.chapel,4+r.i)
  return true
}

export function chapelTarget(g) {
  if(!g.chapel || g.clear)return
  if(g.chapel.order.length===1)return {x:0,z:0,name:''}
  const [a,b]=g.chapel.roses
  const r=a.lit===null && (b.lit!==null || g.p.x<=0)?a:b
  if(r.lit!==null)return
  const near=g.p.x*r.side>22*g.scale
  return {x:r.x,z:r.z,y:r.y,side:r.side,name:near?'Shoot '+r.name+' heart':r.name+' gallery'}
}
