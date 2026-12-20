import * as T from 'three'
import { U } from './atlas.js'
import { elevation } from './layouts.js'
import { deckAt, onDeck } from './waypoint.js'

// Trace only the visible stretch, stopping at an access point until the
// rider boards. Gaps between upper decks stay empty under the jump.
export function traceGuide(world, g, bearing, write) {
  if (!bearing) return
  const { guide, first } = bearing,
    { path, access } = guide
  const upper =
    !access &&
    (guide.item
      ? guide.upper
      : guide.name === 'Marker'
        ? g.journey.pin?.upper
        : guide.name.endsWith(' pearl') && guide.tail)
  const fromDeck = onDeck(world, g.p)
  const drop = guide.tip === 'Drop to floor'
  let x = g.p.x,
    z = g.p.z,
    travel = 0
  for (let i = first; i < path.length && travel < 40; i++) {
    const t = path[i],
      tx = t.x * U,
      tz = t.z * U
    const dx = tx - x,
      dz = tz - z,
      d = Math.hypot(dx, dz)
    if (d > 0.001) {
      const samples = Math.ceil(d / 0.5)
      let start = true
      for (let j = 0; j <= samples; j++) {
        const u = j / samples,
          X = x + dx * u,
          Z = z + dz * u
        const dist = travel + d * u
        if (dist > 40) break
        const deck = deckAt(world, X / U, Z / U)
        let y = elevation(world.terrain, X, Z)
        if (upper) {
          if (deck) y = deck.h
          else if (y < g.p.y - 4 && y < 8) {
            start = true
            continue
          }
        } else if (fromDeck && deck && (!drop || i === first)) y = deck.h
        write(X, y + 0.14, Z, dz / d, -dx / d, dist, start)
        start = false
      }
    }
    if (t === access) break
    travel += d
    x = tx
    z = tz
  }
}

export function makeGuide(scene) {
  const geometry = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(320 * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(320 * 2), 2).setUsage(T.DynamicDrawUsage)
  const indices = new T.BufferAttribute(new Uint16Array(960), 1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position', pos)
  geometry.setAttribute('uv', uv)
  geometry.setIndex(indices)
  const uniforms = { ink: { value: new T.Color() }, phase: { value: 0 }, gate: { value: false } }
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms,
      vertexShader: `varying vec2 road;
   void main(){road=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 road;
   uniform vec3 ink;
   uniform float phase;
   uniform bool gate;
   void main(){
    float x=abs(road.x),d=road.y;
    float tick=abs(fract((d+x*.94-phase)/4.3)-.5)*4.3;
    float aa=min(.34,.55*fwidth(road.y+road.x*.94));
    float chevron=(1.-smoothstep(.13-aa,.18+aa,tick))*(1.-smoothstep(.56,.73,x));
    float line=(1.-smoothstep(.013,.046+fwidth(road.x),x))*.61;
    float edge=(1.-smoothstep(.21-aa,.28+aa,tick))*(1.-smoothstep(.63,.78,x));
    float light=max(line*.72,chevron);
    float alpha=max(edge*.86,max(.26*exp(-x*6.),line));
    gl_FragColor=vec4(mix(vec3(.008,.014,.026),mix(ink*1.4,vec3(1.),.24*chevron),light),alpha*smoothstep(2.4,5.6,d)*(1.-smoothstep(24.,40.,d))*.92);
    if(gate){
      float stripe=1.-smoothstep(.19,.28+aa,tick);
      float outline=1.-smoothstep(.35,.44+aa,tick);
      float mask=1.-smoothstep(.74,.87,x);
      float strength=max(stripe*mask,.64*(1.-smoothstep(.02,.05,x)));
      vec3 glow=mix(vec3(.005,.012,.027),mix(ink,vec3(1.),.28)*1.24,strength);
      gl_FragColor=vec4(glow,max(mask*outline,1.-smoothstep(.09,.145,x))*smoothstep(1.7,3.8,d)*(1.-smoothstep(24.,40.,d)));
    }
    #include <colorspace_fragment>
   }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  // A camera-facing cutout stays depth-tested and is only drawn when
  // the tracked patrol can actually be seen from the player's eye.
  const arrow = new T.Mesh(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      uniforms: { accent: { value: new T.Color() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;
    void main(){v=position.xy*2.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*clamp(-p.z*.046,.42,1.62);gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec2 v;
    uniform vec3 accent;
    void main(){
      float y=v.y+.52-.78*abs(v.x);
      if(abs(y-.27)>.46||abs(v.x)>.95)discard;
      vec3 ink=abs(y-.27)<.27&&abs(v.x)<.79?accent:vec3(.09,.013,.03);
      gl_FragColor=vec4(ink,.98);
    }`,
    }),
  )
  arrow.visible = false
  scene.add(arrow)
  let n, k, prev
  const write = (x, y, z, rx, rz, d, start) => {
    if (n >= 320) return
    for (const s of [-1, 1]) {
      const width = uniforms.gate.value ? 1.48 : 1
      pos.setXYZ(n, x + rx * s * width, y + (uniforms.gate.value ? .13 : 0), z + rz * s * width)
      uv.setXY(n++, s, d)
    }
    if (!start && Math.abs(prev - y) < 0.92) {
      const i = n - 4
      indices.setXYZ(k, i, i + 1, i + 2)
      indices.setXYZ(k + 3, i + 1, i + 3, i + 2)
      k += 6
    }
    prev = y
  }
  return (world, g, bearing, motion) => {
    mesh.visible = false
    arrow.visible = false
    if (!bearing) return
    if (bearing.focus) {
      const target = g.enemies.find((e) => e.m === bearing.focus)
      if (target) {
        arrow.material.uniforms.accent.value.setRGB(1, 0.79, 0.19)
        arrow.position.copy(target.m)
        arrow.position.y += target.size * 1.72 + 0.38 + Math.sin(g.time * 4) * 0.1 * motion
        arrow.visible = true
      }
      return
    }
    const item = bearing.guide.item
    if (item && g.p.distanceToSquared(item.pos) < 45 ** 2 && g.sight(g.p, item.pos)) {
      arrow.position.copy(item.pos)
      arrow.position.y += 1.38 + Math.sin(g.time * 4) * 0.12 * motion
      arrow.material.uniforms.accent.value.set(bearing.color)
      arrow.visible = true
    }
    n = k = 0
    uniforms.gate.value = !!g.journey?.gate && !g.journey.detour
    traceGuide(world, g, bearing, write)
    if (!k) return
    pos.needsUpdate = uv.needsUpdate = indices.needsUpdate = true
    geometry.setDrawRange(0, k)
    uniforms.ink.value.set(bearing.color)
    uniforms.phase.value = bearing.distance + g.time * 2.7 * motion
    mesh.visible = true
  }
}
