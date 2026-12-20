import * as T from 'three'
import { roads, activeRoad } from './homeward.js'
import { elevation } from './layouts.js'

// A tapered brass and enamel runner. Build the bends on the same
// centreline as the movement and drape each rail independently.
export function homeLights(group, moving, terrain) {
  for (const road of roads) {
    const positions = [],
      uv = [],
      indices = []
    const { stations: a, length, spacing } = road
    const width = road.final ? 1.54 : 2.35
    const cols = 18
    for (let i = 0; i < a.length; i++) {
      const tangent = a[Math.min(i + 1, a.length - 1)]
        .clone()
        .sub(a[Math.max(0, i - 1)])
        .normalize()
      const d = i * spacing
      for (let j = 0; j <= cols; j++) {
        const u = (2 * j) / cols - 1
        const x = a[i].x + u * width * tangent.z,
          z = a[i].z - u * width * tangent.x
        positions.push(x, elevation(terrain, x, z) + 0.102, z)
        uv.push(u, d)
        const n = i * (cols + 1) + j
        if (i && j) indices.push(n - cols - 2, n - 1, n, n, n - cols - 1, n - cols - 2)
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    const ink = road.final ? 0xffbe37 : road.side < 0 ? 0xff579b : 0x28ecef
    const mat = new T.ShaderMaterial({
      uniforms: {
        clock: { value: 0 },
        ink: { value: new T.Color(ink) },
        reach: { value: length },
        boost: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec2 tile;void main(){tile=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
       uniform float clock,reach,boost;
       uniform vec3 ink;
       varying vec2 tile;
       void main(){
         float u=abs(tile.x),d=tile.y;
         float fade=smoothstep(1.7,4.4,d)*smoothstep(0.,3.8,reach-d);
         float phase=d-clock*9.;
         float pulse=pow(.5+.5*cos(.48*phase),5.);
         float bright=.87+pulse*.78+boost*.33;
         float k=mod(d+u*1.35,6.6);
         float tooth=min(abs(k-1.6),abs(k-2.38));
         float aa=clamp(fwidth(d+u*1.35)*.6,.02,.23);
         float chevron=(1.-smoothstep(.15,.23+aa,tooth))*(1.-smoothstep(.48,.69,u));
         float line=1.-smoothstep(.014,.034+fwidth(u),abs(u-.84));
         float rim=1.-smoothstep(.009,.028+fwidth(u),abs(u-.96));
         float knot=1.-smoothstep(.08,.14,abs(u-.82)+.48*abs(mod(d,3.3)-1.65));
         float marks=max(chevron,max(line,knot));
         vec3 col=vec3(.014,.016,.034)+ink*(.16+pulse*.27);
         col=mix(col,vec3(.98,.56,.14),rim);
         col=mix(col,ink*bright+vec3(.32)*pulse+vec3(.13)*chevron,marks);
         gl_FragColor=vec4(col,fade*max(.34, max(rim,marks)));
       }`,
    })
    const strip = new T.Mesh(geometry, mat)
    // Follow the turn in the air as well. The two fletchings stay
    // below eye level on the outside of the lane.
    const gems = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: ink }), 14)
    gems.frustumCulled = false
    const pose = new T.Object3D()
    gems.userData.release = () => {
      gems.geometry.dispose()
      gems.material.dispose()
    }
    group.add(gems)
    strip.userData.release = () => {
      geometry.dispose()
      mat.dispose()
    }
    group.add(strip)
    moving.push((t, g) => {
      strip.visible = activeRoad(road, g.journey.mask) && g.p.distanceToSquared(a[0]) < 156 ** 2
      gems.visible = strip.visible
      if (!strip.visible) return
      mat.uniforms.clock.value = t
      mat.uniforms.boost.value = g.journey.coast?.road === road ? 1 : 0
      for (let i = 0; i < 7; i++) {
        const d = (t * 12 + (i * length) / 7) % length
        const at = d / spacing,
          k = Math.min(a.length - 2, Math.floor(at))
        const u = (a[k + 1].x - a[k].x) / spacing,
          v = (a[k + 1].z - a[k].z) / spacing
        const size = Math.max(0, Math.min(1, (d - 2) / 2, (length - d) / 4))
        for (const s of [-1, 1]) {
          const x = a[k].x + u * (d - k * spacing) + s * v * width * 0.84
          const z = a[k].z + v * (d - k * spacing) - s * u * width * 0.84
          pose.position.set(x, elevation(terrain, x, z) + 0.57 + 0.14 * Math.sin(d), z)
          pose.rotation.set(0, Math.atan2(u, v), d)
          pose.scale.set(0.105 * size, 0.13 * size, 0.51 * size)
          pose.updateMatrix()
          gems.setMatrixAt(2 * i + (s > 0 ? 1 : 0), pose.matrix)
        }
      }
      gems.instanceMatrix.needsUpdate = true
    })
  }
}
