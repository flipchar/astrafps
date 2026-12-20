import * as T from 'three'
import { bowDraw, vaultCue } from './mantis.js'

// Keep the warning on the deck until the actual bolt reaches the mark.
// The same key follows it from the aiming actor to the live projectile.
export function crossbow() {
  const jaws = new T.Mesh(
    new T.PlaneGeometry(5.2, 2.7),
    new T.ShaderMaterial({
      uniforms: { progress: { value: 0 }, remaining: { value: 1 } },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){
        p=uv*2.-1.;
        vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
        float size=clamp(-c.z*.155,.05,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position*size,1.);
      }`,
      fragmentShader: `
      varying vec2 p;uniform float progress,remaining;
      void main(){
        float u=abs(p.x),v=abs(p.y);
        float lead=mix(.735,.14,smoothstep(.04,1.,progress));
        float tooth=u-lead-.32*v;
        float dist=abs(tooth);
        float aa=clamp(fwidth(tooth),.004,.045);
        float arrow=(1.-smoothstep(.04,.04+aa,dist))*(1.-smoothstep(.19,.62,v));
        float flare=exp(-19.*dist-4.*v);
        float pulse=1.-smoothstep(.04,.087,abs(u-lead-.1));
        float barb=(1.-smoothstep(.0,.075,abs(tooth-.113)))*(1.-smoothstep(.04,.28,v));
        vec3 c=vec3(1.34,.012,.021)+vec3(.18,.22,.036)*max(arrow,barb);
        float opacity=arrow+barb*.82+flare*.55+pulse*.26*(1.-v);
        float rise=smoothstep(.0,.075,${vaultCue}-remaining);
        float y=p.y+.17-.31*rise+abs(u-lead)*1.48;
        float crest=(1.-smoothstep(.042,.073,abs(y-.1)))* (1.-smoothstep(.11,.18,abs(u-lead)));
        crest+=.8*(1.-smoothstep(.03,.065,abs(y+.16)))*(1.-smoothstep(.08,.15,abs(u-lead)));
        c=mix(c,vec3(1.,.79,.22),rise);
        opacity=mix(opacity,crest+flare*.22,rise);
        gl_FragColor=vec4(c,opacity*smoothstep(.075,.19,remaining));
      }`,
    }),
  )
  jaws.material.forceSinglePass = true
  const floor = new T.Mesh(
    new T.PlaneGeometry(4.4, 4.4),
    new T.ShaderMaterial({
      uniforms: { progress: { value: 0 }, lane: { value: new T.Vector4() } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 p,deck;void main(){
        p=uv*2.-1.;
        deck=(modelMatrix*vec4(position,1.)).xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p,deck;uniform float progress;uniform vec4 lane;
      float line(float d,float w){return 1.-smoothstep(w,w+max(.012,.83*fwidth(d)),abs(d));}
      void main(){
        if(any(greaterThan(abs(deck-lane.xy),lane.zw)))discard;
        float r=length(p),a=atan(p.x,p.y+.00001);
        float sector=abs(fract(a*1.909859+.5)-.5);
        float teeth=line(r-.805,.087)*smoothstep(.05,.13,sector);
        float arc=line(r-.66,.022);
        float jaw=abs(p.x)-.13-.49*(1.-progress)-abs(p.y)*.65;
        float cut=line(jaw,.049)*(1.-smoothstep(.29,.44,abs(p.y)));
        float hot=smoothstep(.72,.99,progress);
        float ticks=step(fract(a*.15915494),progress);
        vec3 ink=vec3(.069,.004,.03);
        vec3 rim=mix(vec3(1.38,.096,.008),vec3(1.34,.73,.11),hot);
        vec3 c=ink+rim*(arc+teeth*(.22+.78*ticks))+vec3(1.,.51,.12)*cut;
        float alpha=(1.-smoothstep(.85,.96,r))*(.69+.24*hot+.32*max(arc,max(teeth,cut)));
        gl_FragColor=vec4(c,alpha);
      }`,
    }),
  )
  const socket = new T.Mesh(
    new T.PlaneGeometry(1.32, 1.32),
    new T.ShaderMaterial({
      uniforms: { progress: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 p;void main(){
      p=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
      c.xy+=position.xy;c.z+=.17;gl_Position=projectionMatrix*c;}`,
      fragmentShader: `
      varying vec2 p;uniform float progress;
      void main(){
        float r=length(p),a=atan(p.x,p.y+.00001);
        float aa=clamp(fwidth(r),.014,.14);
        float ring=1.-smoothstep(.053,.053+aa,abs(r-.66));
        float flash=pow(.5+.5*cos(a*4.-progress*12.),5.);
        float v=ring*smoothstep(.2,.48,abs(sin(a*2.-progress*6.)))+flash*pow(max(0.,1.-r),1.6);
        gl_FragColor=vec4(1.,.72,.1,v);
      }`,
    }),
  )
  function bind(renderer, scene, camera, geometry, mat) {
    mat.uniforms.progress.value = this.userData.progress
    if (mat.uniforms.remaining) mat.uniforms.remaining.value = this.userData.remaining
    if (mat.uniforms.lane) {
      const { x, z, w, d } = this.userData.lane
      mat.uniforms.lane.value.set(x, z, w, d)
    }
    mat.uniformsNeedUpdate = true
  }
  function mark(get, lead, progress) {
    const m = get(lead, floor)
    m.position.set(lead.goal.x, lead.floor + 0.075, lead.goal.z)
    m.rotation.x = -Math.PI / 2
    m.userData.lane = lead.lane
    m.userData.progress = progress
    m.onBeforeRender = bind
    const arrows = get(lead.goal, jaws)
    arrows.position.copy(lead.goal)
    arrows.rotation.y = lead.northSouth ? 0 : Math.PI / 2
    arrows.userData.progress = progress
    arrows.userData.remaining = (1 - progress) * (bowDraw + lead.flight)
    arrows.onBeforeRender = bind
  }
  return {
    draw(get, e) {
      for (const wing of e.ports) {
        if (!wing.lead || wing.broken) continue
        mark(get, wing.lead, (bowDraw - e.timer) / (bowDraw + wing.lead.flight))
        if (!wing.hidden) {
          const m = get(wing, socket)
          m.position.copy(wing.m)
          m.userData.progress = e.tell
          m.onBeforeRender = bind
        }
      }
    },
    flight(get, b) {
      const age = 5 - b.life
      if (age < b.intercept.flight) mark(get, b.intercept, (bowDraw + age) / (bowDraw + b.intercept.flight))
    },
  }
}
