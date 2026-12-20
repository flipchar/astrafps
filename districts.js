import * as T from 'three'
import { forge } from './forge.js'
import { mains } from './mill.js'
import { windows } from './transept.js'
import { COURT_SCALE } from './layouts.js'
import { stone } from './finish.js'
import { PI, glow, cos, sin, seed } from './art.js'
const black = 0x332935,
  iron = 0x68585b,
  brass = 0xc3854a,
  ember = '#ff7621',
  gold = '#ffd46a'
const sides = [-1, 1]
function gear(group, x, y, z, r, angle, rate) {
  const { rod, hoop, box, mesh, finish } = forge(stone)
  finish(0.75)
  const ring = (color, r, t, z) => hoop(color, [0, 0, z], r, t, 0, 0, 0, 56)
  for (let s of sides) {
    ring(iron, 0.872, 0.108, s * 0.044)
    ring(brass, 0.786, 0.021, s * 0.116)
    ring(brass, 0.934, 0.023, s * 0.116)
    ring(black, 0.29, 0.081, s * 0.066)
    ring(brass, 0.268, 0.019, s * 0.148)
  }
  for (let j = 0; j < 28; j++) {
    let a = (j * PI) / 14,
      u = cos(a),
      v = sin(a)
    box(iron, [u, v, 0], 0.17, 0.102, 0.174, 0, 0, a)
    rod(black, [0.86 * u, 0.86 * v, -0.161], [0.86 * u, 0.86 * v, 0.161], 0.029, 0.029, 6)
    if (j % 4 === 0) {
      box(iron, [0.514 * u, 0.514 * v, 0], 0.65, 0.116, 0.122, 0, 0, a)
      for (let s of sides) box(brass, [0.51 * u, 0.51 * v, s * 0.061], 0.531, 0.016, 0.006, 0, 0, a)
    }
  }
  rod(black, [0, 0, -0.389], [0, 0, 0.245], 0.223, 0.223, 12)
  ring(ember, 0.153, 0.008, 0.247)
  const wheel = mesh()
  wheel.position.set(x, y, z)
  wheel.scale.setScalar(r)
  wheel.rotation.order = 'YXZ'
  wheel.rotation.y = angle
  group.add(wheel)
  return (t) => (wheel.rotation.z = t * rate)
}
export function foundry({ group, rod, arc, box, hoop, rand, pillar, finish, torch }) {
  const wheels = []
  const steam = '#56ecff'
  function chimney(x, z, h, r, core = false) {
    rod(black, [x, -2, z], [x, h, z], r * 1.14, r * 0.92, 18)
    for (let y of [2, h * 0.33, h * 0.65, h - 0.78, h]) {
      rod(iron, [x, y - 0.45, z], [x, y + 0.22, z], r * 1.16, r * 1.16, 18)
      hoop(brass, [x, y + 0.2, z], r * 1.17, 0.085, PI / 2)
    }
    for (let j = 0; j < 14; j++) {
      const u = cos((j * PI) / 7),
        v = sin((j * PI) / 7)
      rod(iron, [x + r * u * 1.08, 1, z + r * v * 1.08], [x + r * u, h, z + r * v], 0.16)
      if (core)
        for (let l = 0; l < 3; l++) {
          const a = (j * PI) / 7 + 0.22
          rod(
            steam,
            [x + r * 1.09 * cos(a), h * (0.066 + l * 0.32), z + r * 1.09 * sin(a)],
            [x + r * 1.09 * cos(a), h * (0.28 + l * 0.32), z + r * 1.09 * sin(a)],
            r * 0.059,
            r * 0.059,
            7,
          )
        }
    }
    if (core)
      for (let i = 0; i < 3; i++) glow(group, 0x33caff, x, h * (0.18 + i * 0.314), z + r * 1.28, r * 4, 0.44)
  }
  finish(0.57)
  chimney(0, -37, 37, 5.6, true)
  for (let s of sides) {
    chimney(s * 9, -33, 21, 3, true)
    for (let j = 0; j < 9; j++) {
      let x = s * (23 + rand() * 12),
        z = -37 + j * 8
      chimney(s > 0 && Math.abs(z) < 15 ? x + 17 : x, z, 11 + rand() * 25, 0.85 + rand() * 1.47)
    }
    for (let j = 0; j < 3; j++) {
      const y = 8 + j * 4
      arc(
        iron,
        [
          [s * 3, y + 1, -30],
          [s * 9, y + 1, -28],
          [s * 14, y, -28],
          [s * 16, 3, -26],
        ],
        [0.62, 0.62],
        19,
        12,
      )
      for (let x = 5; x < 12; x += 1.34) hoop(brass, [s * x, y + 1, -28], 0.707, 0.1, 0, PI / 2)
    }
    for (let j = 0; j < 3; j++) {
      let z = -11 + j * 11
      wheels.push(
        gear(
          group,
          s * 24,
          11 + j * 1.5,
          z,
          j === 1 ? 6.86 : 4.24,
          -s * 1.31,
          s * (j === 1 ? 0.147 : -0.239),
        ),
      )
      rod(black, [s * 24, 11 + j * 1.5, z], [s * 36, 11 + j * 1.5, z], 0.79, 0.79, 12)
    }
    wheels.push(gear(group, s * 16, 12, -23.9, 5.5, -s * 0.26, 0.174 * s))
    for (let i = 0; i < 3; i++) {
      let x = s * (18 + i * 2)
      rod(iron, [x, 6.84, -10 + i * 8], [s * 24, 6.84, -10 + i * 8], 0.29)
      for (let j = 0; j < 54; j++)
        hoop(black, [x, 7 + j * 0.49, -10 + i * 8], 0.317, 0.08, 0, ((j % 2) * PI) / 2, 0, 10)
    }
    for (let z of [-20, 0, 20]) {
      pillar(s * 22.83, z, 7, 1.05)
      torch(22.31 * s, z, 8)
    }
  }
  // Turbine hall. The north and south cut faces meet the edges of the two ramps.
  for (const s of sides) {
    box(black, [29, 9.4, 17 * s], 14, 19.2, 14)
    for (let i = 0; i < 7; i++) {
      const x = 23 + i * 2
      rod(iron, [x, 0, 10.64 * s], [x, 18, 10.64 * s], 0.7, 0.7, 16)
      for (const y of [0.5, 3.8, 8, 12, 15]) hoop(brass, [x, y, 10.64 * s], 0.75, 0.066, PI / 2)
      rod(s < 0 ? ember : steam, [x, 0.42, 9.93 * s], [x, 12, 9.93 * s], 0.046)
      for (let j = 0; j < 3; j++) box(iron, [22, 2 + j * 4, s * (11 + i * 2)], 0.18, 3.89, 1.93)
    }
    for (const y of [0.4, 4, 8, 12, 16]) {
      box(iron, [29, y, 10 * s], 14, 0.3, 0.43)
      box(brass, [22, y, 17 * s], 0.27, 0.14, 14)
    }
    wheels.push(gear(group, 30, 9, 9.35 * s, 4.35, s < 0 ? 0 : PI, s * 0.32))
    const heat = s < 0 ? ember : steam
    // Inlaid arrows carry the eye around the bearing and into each throat.
    for (let i = 0; i < 4; i++) {
      const x = 27.4 + i * 1.12
      for (const wing of sides) {
        rod(heat, [x, 0.063, s * 6], [x + 0.54, 0.063, s * 6 + wing * 0.91], 0.061, 0.026, 6)
        rod(brass, [x, -0.056, s * 6], [x + 0.54, -0.056, s * 6 + wing * 0.91], 0.108, 0.066, 6)
      }
    }
    for (const x of [22.5, 23.5, 24.5, 25.5, 26.5, 27.5]) {
      rod(black, [x, 0, s * 2.35], [x, 12, s * 2.35], 0.164)
      rod(heat, [x, 0.85, s * 2.52], [x, 3.32, s * 2.52], 0.044)
    }
    for (const z of [3.25, 8.75]) {
      rod(heat, [26, 0.045, s * z], [31, 0.045, s * z], 0.032)
      rod(heat, [31, 0.045, s * z], [32, 0.045, s * (z === 3.25 ? 2.25 : 7.75)], 0.032)
    }
    for (let x of [25, 32, 35]) glow(group, s < 0 ? 0xff6419 : 0x25caff, x, 2.4, s * 9.67, 6, 0.47)
    for (let x of [22, 27]) {
      box(brass, [x, 0.014, s * 6], 0.085, 0.024, 6)
      for (let j = 0; j < 12; j++)
        box(iron, [x + 0.22, 0.014, s * (3.25 + j * 0.5)], 0.34, 0.024, 0.24, 0, 0.4 * s)
    }
  }
  box(black, [25, 6.9, 0], 6, 14.2, 4.8)
  for (let y of [0.23, 0.76, 3.5, 4, 7, 10, 13]) box(iron, [25, y, 0], 6.13, 0.24, 4.93)
  for (let i = -2; i <= 2; i++) {
    rod(brass, [27.7, 0, i * 0.87], [27.7, 12, i * 0.87], 0.36, 0.36, 12)
    rod(ember, [28.04, 0.8, i * 0.87], [28.04, 3.5, i * 0.87], 0.04)
  }
  for (let j = -5; j <= 5; j++) {
    const z = j * 1.95
    rod(black, [36.55, -1, z], [36.55, 13, z], 0.6, 0.6, 12)
    for (let y of [0.38, 3, 7, 11]) hoop(brass, [36.55, y, z], 0.62, 0.08, PI / 2)
    box(z < 0 ? ember : steam, [35.93, 1.67, z], 0.06, 2.3, 0.09)
  }
  for (let y of [0.15, 0.63, 7, 11]) box(iron, [36, y, 0], 0.22, 0.21, 20)
  box(black, [0, 4.92, -26], 17, 1.8, 2)
  for (let j = -13; j <= 13; j++) {
    let x = j * 0.533
    rod(iron, [x, 0, -25], [x, 4.19, -25], 0.087)
    rod(ember, [x, 0, -25.34], [x, 4.19, -25.34], 0.048)
  }
  glow(group, 0xff790e, 0, 2, -24.95, 15, 0.92)
  // Return pipes disappear under the sill behind the southern regulator.
  chimney(0, 31, 23, 3.8, true)
  for (const s of sides) {
    chimney(s * 7, 30, 13, 2.1)
    for (let i = 0; i < 3; i++) {
      const x = s * (2.5 + i * 1.12),
        h = 6 + i * 2.7
      arc(
        iron,
        [
          [x, -1, 25],
          [x, h - 1, 25],
          [x, h, 26],
          [x, h, 31],
        ],
        [0.44, 0.44],
        22,
        16,
      )
      for (let j = 0; j < h - 1; j += 1.46) hoop(brass, [x, j, 25], 0.48, 0.055, PI / 2)
      rod(ember, [x, 0.4, 24.56], [x, h - 1.6, 24.56], 0.044)
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (0.73 + i * 0.29)
      rod(brass, [x, 0.024, 20.9], [x, 0.024, 24.9], 0.053)
    }
  }
  wheels.push(gear(group, 0, 9.3, 25.9, 3.3, PI, 0.21))
  const valves = mains.map(({ x, y, z }, index) => {
    // Flush circular drains remain traversable when the valve is depressed.
    for (const r of [1.32, 1.48, 1.75, 1.94])
      hoop(r > 1.6 ? brass : black, [x, y + 0.035, z], r, 0.056, PI / 2)
    for (let i = 0; i < 32; i++) {
      const a = (i * PI) / 16
      box(i % 4 ? iron : gold, [x + 1.63 * cos(a), y + 0.041, z + 1.63 * sin(a)], 0.36, 0.063, 0.14, 0, -a)
    }
    const f = forge(stone)
    f.finish(0.72)
    for (const [color, r, w] of [
      [brass, 0.84, 0.124],
      [gold, 0.95, 0.036],
      [ember, 0.71, 0.043],
      [brass, 0.2, 0.08],
    ])
      f.hoop(color, [0, 0, 0], r, w)
    for (let j = 0; j < 8; j++) {
      let a = (j * PI) / 4
      f.rod(j % 2 ? brass : gold, [0, 0, 0], [0.85 * cos(a), 0.85 * sin(a), 0], 0.05, 0.092)
      f.rod(brass, [0.87 * cos(a), 0.87 * sin(a), 0], [1.14 * cos(a), 1.14 * sin(a), 0], 0.11, 0.07)
    }
    f.rod(gold, [0, 0, -0.16], [0, 0, 0.16], 0.15)
    for (const side of sides) {
      for (let j = 0; j < 2; j++)
        f.rod(gold, [0, 1.35 + 0.29 * j, 0], [side * 0.34, 1.6 + 0.29 * j, 0], 0.044)
    }
    const wheel = f.mesh()
    wheel.position.set(x, y + 1.91, z)
    group.add(wheel)
    const light = glow(group, 0xff920d, x, y + 1.91, z, 5, 0.82)
    const spent = forge(stone)
    for (const r of [1.32, 1.94]) spent.hoop(steam, [x, y + 0.091, z], r, 0.04, PI / 2)
    for (let i = -4; i <= 4; i++) {
      const d = Math.sqrt(1.48 - 0.0625 * i * i)
      spent.rod(iron, [x - d, y + 0.015, z + i * 0.25], [x + d, y + 0.015, z + i * 0.25], 0.067)
    }
    const drain = spent.mesh()
    group.add(drain)
    return (t, g, camera) => {
      const time = g?.mill?.turned[index]
      const u = time == null ? 0 : Math.min(1, Math.max(0, (g.time - time) * 1.6))
      wheel.visible = light.visible = u < 1
      drain.visible = u > 0.48
      if (u === 1) return
      wheel.position.y = light.position.y = y + 1.91 + 0.11 * sin(t * 3) - 1.9 * u * u
      const scale = 1 - u * u
      wheel.scale.set(scale, scale * group.scale.x, scale)
      wheel.rotation.order = 'YXZ'
      wheel.rotation.y = Math.atan2(
        camera.position.x / group.scale.x - x,
        camera.position.z / group.scale.z - z,
      )
      wheel.rotation.z = u * u * PI * 2
      light.scale.setScalar((4.8 + .44 * sin(t * 4)) * scale)
    }
  })
  return (t, g, camera) => {
    wheels.forEach((turn) => turn(t))
    for (const update of valves) update(t, g, camera)
  }
}
// Radial glass assembled from vitreous petals with dark lead borders.
function rose(side=0) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.translate(512, 512)
  c.fillStyle = '#160c26'
  c.beginPath()
  c.arc(0, 0, 511, 0, PI * 2)
  c.fill()
  const colors = side<0?['#46faff','#93faff','#146cc8','#152ca6','#5b92ff']:side>0?['#ffbb39','#ffeed0','#ff6b20','#d32a14','#ffd267']:['#ed6aff', '#c476ff', '#983dcd', '#7732b6', '#ffb3ef', '#6659d8', '#ce49aa']
  const rng = seed(135)
  function petal(y, l, w) {
    c.save()
    c.translate(0, -y)
    c.beginPath()
    c.moveTo(0, -l)
    c.bezierCurveTo(w, -l * 0.5, w, l * 0.5, 0, l)
    c.bezierCurveTo(-w, l * 0.5, -w, -l * 0.5, 0, -l)
    c.closePath()
    let g = c.createLinearGradient(0, -l, 0, l)
    for (let j = 0; j < 6; j++) g.addColorStop(j * 0.2, colors[Math.floor(rng() * colors.length)])
    c.fillStyle = g
    c.fill()
    c.strokeStyle = '#25132b'
    c.lineWidth = 5
    c.stroke()
    c.clip()
    c.lineWidth = 1.7
    for (let j = -l; j < l; j += 17) {
      c.beginPath()
      c.moveTo(-w, j)
      c.lineTo(w, j + w)
      c.moveTo(w, j)
      c.lineTo(-w, j + w)
      c.stroke()
    }
    c.restore()
  }
  for (let i = 0; i < 18; i++) {
    c.rotate(PI / 9)
    petal(213, 148, 49)
    c.save()
    c.translate(0, -421)
    for (let j = 0; j < 6; j++) {
      c.rotate(PI / 3)
      petal(36, 31, 20)
    }
    c.restore()
    c.rotate(PI / 18)
    petal(340, 48, 29)
    c.rotate(-PI / 18)
  }
  for (let j = 0; j < 8; j++) {
    c.rotate(PI / 4)
    petal(31, 29, 18)
  }
  for (let r of [63, 376, 383, 491, 498]) {
    c.beginPath()
    c.arc(0, 0, r, 0, PI * 2)
    c.lineWidth = 3
    c.strokeStyle = side ? '#ffebbd':'#f7acff'
    c.stroke()
  }
  const map = new T.CanvasTexture(canvas)
  let m = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshBasicMaterial({ map, alphaTest: 0.5 }))
  m.userData.release = () => {
    m.geometry.dispose()
    map.dispose()
    m.material.dispose()
  }
  return m
}
export function chapel({ group, rod, arc, box, hoop, rand, pillar, finish, arch }) {
  const violet = '#c157ff'
  const glass = rose()
  stone.uniforms.tracery.value=glass.material.map
  glass.position.set(0, 18.3, -26.5)
  group.add(glass)
  box(black, [0, 16, -28], 62, 46, 1)
  box(black, [0, 16, 28], 62, 46, 1)
  box(black, [0, 32, 0], 60, 1.5, 59)
  for (let s of sides) {
    for(const t of sides) box(black,[s*33,12,t*17],22,30,14)
    for (let j = 0; j < 7; j++) {
      let z = -24 + j * 8
      if(Math.abs(z)>9)pillar(s * 23, z, 17, 1.14)
      if (s === 1) arch(0, z, 23, 16, 14)
      if (j < 6 && (z < -8 || z >=8)) {
        arch(s * 23, z + 4, 4, 10, 6, PI / 2)
        for (let q = 0; q < 4; q++) {
          let offset = z + 1.24 + q * 1.8
          if(Math.abs(offset)<11)continue
          rod(q % 2 ? violet : '#ff7bc8', [s * 24.71, 7, offset], [s * 24.71, 19, offset], 0.76, 0.49, 9)
        }
      }
    }
    for (let j = 0; j < 7; j++) {
      let x = s * (4.12 + j * 2)
      pillar(x, -25, 7, 0.48)
      arch(x + s, -25, 1, 4, 2.1, 0, false)
      rod(violet, [x + s, 0, -25.68], [x + s, 5, -25.68], 0.29)
    }
    for (let z of [-18, -11, -5, 4, 11, 18]) {
      for (let j = 0; j < 14; j++) {
        const x = (8.9 + rand() * 1.11) * s,
          Z = z + rand() * 1.5,
          h = 0.23 + rand() * 0.65
        rod(0xe9aa79, [x, 0, Z], [x, h, Z], 0.065)
        rod(gold, [x, h, Z], [x + 0.046, h + 0.161, Z], 0.048, 0)
      }
      glow(group, 0xff7c18, s * 9.36, 0.63, z + 0.8, 3.8, 0.85)
    }
  }
  for (let j = 0; j < 5; j++)
    hoop(j % 2 ? brass : black, [0, 18.3, -26.24], 12 + j * 0.23, 0.176, 0, 0, 0, 96)
  glow(group, 0xbf4aff, 0, 18, -25.62, 39, 0.63)
  for (let j = -5; j <= 5; j++)
    rod(violet, [j * 0.63, 0, -25.7], [j * 0.63, 6.45 - Math.abs(j) * 0.43, -25.7], 0.18)
  arch(0, -24.89, 3.31, 4, 3.16)
  glow(group, 0xec6fff, 0, 1.7, -24.79, 11, 1)
  const faces=windows.map(({side:s,y,color})=>{
    const tint=s<0?'#62eaff':'#ffa536'
    const backing=rose(s)
    backing.rotation.y=-s*PI/2
    // The court stretches high walls vertically. Keep the colored disc circular.
    const center=6.7+(y-6.7)/COURT_SCALE
    backing.position.set(s*43.9,center,0)
    backing.scale.setScalar(.54)
    group.add(backing)
    box(black,[45*s,12,0],1.6,28,21)
    box(black,[34*s,25,0],24,1,24)
    for(const r of [6.45,6.7,7.17])hoop(brass,[43.75*s,center,0],r,.11,0,PI/2,0,80)
    for(const x of [22.9,29,36,43]){
      arch(s*x,0,10,12,11,PI/2)
      for(const t of sides){
        pillar(s*x,t*10.48,13,.83)
        if(x<40)arch(s*(x+3.45),t*9.94,3.4,8,7)
      }
    }
    for(const t of sides){
      for(let j=0;j<20;j++){
        const x=s*(23.5+j)
        const h=7.6+5*Math.sin(PI*((j%7)+.4)/7)
        rod(iron,[x,0,t*10.02],[x,h,t*10.02],.34,.23,10)
        rod(tint,[x,2,t*9.74],[x,h-.31,t*9.74],.068)
        rod(brass,[x,h,t*10],[x,h+1,t*10],.29,.01,8)
      }
      for(const h of [.43,1.9,7.65])box(brass,[s*33,h,t*9.79],22,.14,.24)
      for(let j=0;j<12;j++){
        const z=t*(3+j*.55)
        rod(brass,[s*43.86,0,z],[s*43.86,4+j*.34,z],.18)
      }
      for(let x of [25,32,39])glow(group,color,x*s,5,t*9.55,9,.48)
    }
    const jewel=forge(stone)
    jewel.finish(.7)
    jewel.hoop(gold,[0,0,0],1.98,.084,0,0,0,48)
    jewel.hoop(brass,[0,0,0],1.77,.16)
    for(let i=0;i<8;i++){
      const a=i*PI/4
      const at=r=>[r*cos(a),r*sin(a),0]
      jewel.rod(brass,at(2.03),at(3.43),.24,.006)
      jewel.rod(gold,at(.72),at(1.71),.038,.14)
    }
    jewel.oval('#fffad6',[0,0,0],.73,.73,.23)
    const heart=jewel.mesh()
    const mount=new T.Group()
    mount.position.set(s*43.6,center,0)
    mount.rotation.y=-s*PI/2
    mount.add(heart)
    group.add(mount)
    const flare=glow(group,color,43.25*s,center,0,11,.83)
    return {heart,backing,flare}
  })
  return (t,g)=>{
    for(const [i,{heart,backing,flare}] of faces.entries()){
      const stamp=g?.chapel?.roses[i].lit
      const u=stamp==null?0:Math.min(1,(g.time-stamp)*1.6)
      const pulse=1+.07*sin(4*t)
      heart.visible=u<1
      // Spin in the window plane before the anisotropic world scale.
      // Compensate on a parent so the ring stays circular at every angle.
      heart.rotation.z=t*.22+u*u*2.7
      heart.scale.setScalar(pulse*(1-u*u))
      stone.uniforms.chancel.value.setComponent(i,1+2.6*sin(PI*u)-.8*u)
      flare.scale.setScalar((pulse+2*sin(PI*u)-u*.72)*12)
      backing.material.color.setScalar(1-.8*u)
    }
  }
}

export function gardens({ group, rod, arc, hoop, rand, finish, oval }) {
  const bark = 0x392c34,
    moss = 0x649121,
    leaf = 0x6bb02b,
    venom = '#b3ff35'
  finish(0.15)
  function tuft(x, y, z, r) {
    for (let i = 0; i < 19; i++) {
      let a = i * 2.39,
        l = rand() * r
      rod(
        i % 2 ? moss : leaf,
        [x, y, z],
        [x + l * cos(a), y + rand() * r * 0.56, z + l * sin(a)],
        r * 0.164,
        0,
        4,
      )
    }
  }
  function pod(x, y, z, r) {
    rod(bark, [x, y, z], [x, y + r * 2.49, z], 0.05)
    oval('#ffc73d', [x, y, z], r, r * 1.52, r)
    for (let j = 0; j < 5; j++) {
      let a = j * PI * 0.4
      arc(
        bark,
        [
          [x, y - 1.6 * r, z],
          [x + cos(a) * r, y, z + sin(a) * r],
          [x, y + 1.56 * r, z],
        ],
        [r * 0.065, r * 0.152, r * 0.061],
        9,
        4,
      )
    }
    glow(group, 0xfde325, x, y, z + r, 4.7 * r, 0.7)
  }
  function tree(x, z, h, s) {
    let point = (t) => [
      x - s * h * (x ? 0.144 : 0.046) * sin(t * 3),
      t * h,
      z + cos(t * 6) * (x ? 1.44 : 0.39),
    ]
    for (let j = 0; j < 4; j++) {
      let pts = []
      for (let i = 0; i <= 7; i++) {
        let [u, y, v] = point(i / 7)
        pts.push([u + sin(j * 1.57 + i) * 1.16, y, v + cos(j * 1.57 + i) * 1.16])
      }
      arc(j === 2 ? 0x47632e : bark, pts, [1.44, 1, 0.54, 0.12], 22, 7, 0.13)
    }
    for (let j = 0; j < 7; j++) {
      let t = 0.47 + j * 0.074,
        start = point(t),
        [u, y, v] = start
      let a = rand() * PI * 2,
        l = 4 + rand() * 8
      let X = u + cos(a) * l,
        Y = y + rand() * 4,
        Z = v + sin(a) * l
      let mid = [(X + u) * 0.5, y + 0.5, (Z + v) * 0.5]
      arc(
        bark,
        [start, mid, [X, Y, Z], [X + 1, Y + rand() * 3, Z + rand() * 3]],
        [1, 0.59, 0.22, 0.006],
        12,
        7,
        0.135,
      )
      for (let n = 0; n < 3; n++) {
        let bx = X + rand() * 3 - 1.5,
          bz = Z + rand() * 4 - 2
        rod(bark, [X, Y, Z], [bx, Y + 0.68, bz], 0.138, 0.042, 6)
        tuft(bx, Y + 0.62, bz, 1.92 + rand())
        let length = 0.75 + rand() * 4.6
        rod(moss, [bx, Y + 0.67, bz], [bx + 0.11, Y - length, bz + 0.19], 0.127, 0.016, 5)
        if (n === 0 && j % 2 === 0) pod(bx + 0.11, Y - length, bz + 0.19, 0.28 + rand() * 0.32)
      }
    }
    for (let j = 0; j < 6; j++) {
      let a = 0.9 * j
      arc(
        bark,
        [point(0.29), [x + cos(a) * 2.1, 1.4, z + sin(a) * 2.1], [x + cos(a) * 3.1, 0, z + sin(a) * 3.1]],
        [0.973, 0.477, 0.05],
        11,
        6,
      )
    }
  }
  for (let s of sides) {
    for (let z of [-18, 3, 22]) tree(24.8 * s, z, 13 + rand() * 8, s)
    tree(12 * s, -29, 19, s)
    for (let z of [-18, 0, 18]) {
      let x = 21.4 * s
      let points = [
        [x, 5, z],
        [x - s * 2.7, 9, z - 0.41],
        [x - s * 6.9, 10, z - 0.14],
        [x - s * 10.4, 11.72, z - 2.14],
        [x - s * 14.64, 11.74, z - 2.7],
      ]
      for (let j = 0; j < 3; j++) {
        arc(
          j === 0 ? bark : 0x493423,
          points.map(([X, Y, Z], i) => [X, Y + 0.59 * sin(i * 2 + j * 0.64), Z + j * 0.4]),
          [1.41, 0.93, 0.513, 0.218, 0.019],
          20,
          8,
          0.159,
        )
      }
      for (let j = 0; j < 30; j++) {
        let t = rand() * 3.59,
          i = Math.floor(t),
          u = t - i
        let [X, Y, Z] = points[i].map((n, l) => n * (1 - u) + points[i + 1][l] * u)
        if (j % 2 === 0) tuft(X, Y + 0.37, Z + 0.25, 2.38)
        let L = 1.16 + rand() * 2.38
        arc(
          j % 2 ? moss : bark,
          [
            [X, Y, Z],
            [X + 0.098, Y - L * 0.65, Z + 0.17],
            [X - 0.19, Y - L, Z + 0.23],
          ],
          [0.117, 0.064, 0.017],
          6,
          4,
        )
        if (j % 9 === 0) pod(X - 0.19, Y - L, Z + 0.23, 0.318)
      }
    }

    for (let j = 0; j < 24; j++) {
      const x = (22.4 + rand() * 0.8) * s,
        z = -24 + j * 2
      tuft(x, 4.21, z, 2.1)
      for (let i = 0; i < 4; i++) {
        let X = x + s * (rand() + 0.11),
          Z = z + rand() - 0.5,
          h = 4 + rand() * 3.92
        rod(i === 1 ? venom : 0x9fe829, [x, 1.5, z], [X, h, Z], 0.342, 0.19, 5)
        rod(i === 1 ? venom : 0x9fe829, [X, h, Z], [X + 0.11, h + 0.77, Z], 0.19, 0, 5)
      }
      if (j % 3 === 0) glow(group, 0x9dff0b, x - 0.23 * s, 5.1, z, 6, 0.83)
    }
    for (let i = 0; i < 7; i++) {
      let x = s * (2 + i * 1.5)
      rod('#64fa94', [x, 0.16, -26], [x, 6 + sin(i) * 2, -26], 0.11)
      rod(bark, [x, 7, -26], [x, 1.9 + rand() * 3, -26], 0.173, 0.017, 6)
      tuft(x, 6.37, -26, 2)
    }
  }
  for (let j = 0; j < 3; j++) {
    hoop(j === 1 ? 0x85aa30 : bark, [0, 11, -26], 7 + j * 0.41, 0.31)
  }
  for (let j = 0; j < 46; j++) {
    let a = j * PI * 0.0434,
      x = 7.4 * cos(a),
      y = 11 + 7.4 * sin(a)
    tuft(x, y, -25.87, 1.04 + rand())
    rod(0x5c9b32, [x, y, -25.67], [x, y - rand() * 3.72, -25.68], 0.064, 0.012)
  }
  tree(0, 0, 15, 1)
  for (let j = 0; j < 21; j++) {
    let a = j * 2.399,
      X = cos(a) * 2.46,
      Z = sin(a) * 2.46
    rod(j % 3 ? 0x639d26 : venom, [X, 0, Z], [X * 1.231, rand() * 3.7 + 0.54, Z * 1.17], 0.371, 0, 5)
    tuft(X, 0.08, Z, 1.43)
  }
  glow(group, 0x64ff33, 0, 3, -24.99, 19, 0.96)
}
export function crucible({ group, rand, rod, hoop, box, torch }) {
  for (let s of sides) {
    for (let j = 0; j < 67; j++) {
      const z = rand() * 66 - 33,
        x = s * (26 + rand() * 8),
        y = 8 + rand() * 22
      rod(black, [x, -2, z], [x + s * 2, y, z + 2], 2.42, rand() * 0.96 + 0.55, 6)
      rod(iron, [x + s * 2, y, z + 2], [x + s * 3, y + rand() * 4, z + 2], 0.54, 0, 5)
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 26; j++) {
        const x = 8 + j * 0.647
        hoop(
          black,
          [x * s, 11.23 + j * 0.239, -20 + 8 * i],
          0.441,
          0.106,
          (j % 2) * PI * 0.5,
          0,
          0.25 * s,
          10,
        )
      }
    for (let j = 0; j < 9; j++) {
      const x = s * (3.46 + j * 2.62)
      rod(iron, [x, -0.4, -26], [x, 6.9 + rand() * 9, -28], 1.29, 0.19, 6)
      torch(x, -24.6, 4.1)
    }
  }
  const magma = new T.ShaderMaterial({
    uniforms: stone.uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float clock;uniform sampler2D grain;varying vec2 v;
 void main(){
 vec3 g=texture2D(grain,vec2(v.x*.49,v.y*.36+clock*.18)).rgb;
 float p=v.x*46.+g.g+sin(v.y*14.+clock)*.52;
 float f=.5+.3*sin(p)+.37*g.r+.2*g.g;
 vec3 c=mix(vec3(.48,.047,.009),vec3(1.,.276,.003),smoothstep(.15,.55,f));
 c+=vec3(.29,.689,.19)*smoothstep(.78,1.1,f);
 gl_FragColor=vec4(c,1.);
 }`,
  })
  const plane = new T.PlaneGeometry(5.36, 17)
  for (let s of sides)
    for (let z of [-15, 0, 15]) {
      let m = new T.Mesh(plane, magma)
      m.position.set(s * 23.1, 8.5, z)
      m.rotation.y = PI / 2
      group.add(m)
      for (let y of [1, 16.9]) box(black, [s * 23.7, y, z], 2.3, 1.12, 6.76)
      glow(group, 0xff3000, 21.88 * s, 4, z, 15, 0.9)
    }
  group.userData.release = () => {
    plane.dispose()
    magma.dispose()
  }
  for (let j = -7; j <= 7; j++)
    rod(ember, [j * 0.389, 0.1, -25.1], [j * 0.389, 6.4 - Math.abs(j) * 0.42, -25.1], 0.12)
  glow(group, 0xff4a02, 0, 2.38, -24.7, 14, 0.91)
}
