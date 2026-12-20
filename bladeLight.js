import { Mesh, RingGeometry, ShaderMaterial, DoubleSide } from 'three'
import { aperture, rim } from './helix.js'

// The entire annulus cuts, even between the spinning teeth. Use the same
// world radii as the swept collision test. Rotor rotation drives the flames.
export function bladeLight(mode) {
  // Leave the aperture empty so a near pass doesn't shade the whole screen.
  const shape = new RingGeometry(mode === 2 ? 0.66 : aperture - 0.15, mode === 2 ? 2 : rim + 0.01, 96)
  const material = new ShaderMaterial({
    defines: { MODE: mode },
    uniforms: { charge: { value: 0 } },
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec2 xy;
    void main(){
      xy=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 xy;
    uniform float charge;
    void main(){
      const float inner=${aperture}, outer=${rim};
      float r=length(xy), a=atan(xy.y,xy.x+.00001);
      float w=clamp(.65*fwidth(r),.008,.1);
      vec3 cold=vec3(.17,1.15,1.4);
      float d=r-inner;
      float t=d/(outer-inner);
      float wave=sin(a*12.-t*9.+.8*sin(24.*a-9.*t));
      float tooth=abs(fract(a*1.909859+.5)-.5);
      float point=1.-smoothstep(.028,.028+w,abs(d-.11-.81*tooth));
      point*=1.-smoothstep(.24,.26,tooth);
      float seal=1.-smoothstep(.041,.041+w,abs(d));
      float opacity; vec3 c;
      #if MODE == 0
        float fire=smoothstep(-.45,1.,wave);
        float edge=1.-smoothstep(.018,.018+w,abs(r-outer+.04));
        float burn=fire*(.4+.6*smoothstep(.15,.83,t));
        c=vec3(.84,.018,.006)+vec3(.51,.28,.05)*burn+edge*vec3(.47,.37,.09);
        opacity=(.31+.46*burn+.54*edge)*smoothstep(.04,.22,d);
        opacity*=1.-smoothstep(outer-w,outer,r);
        c=mix(c,cold,seal);
        opacity=max(opacity,seal);
      #elif MODE == 1
        float slot=fract(a*1.909859+.5);
        float ticks=1.-smoothstep(.39,.45,tooth);
        float fill=1.-smoothstep(charge-.03,charge+.03,slot);
        float rim=1.-smoothstep(.019,.019+w,abs(r-outer+.035));
        float hot=1.-smoothstep(.05,.05+w,abs(r-outer+.13));
        float stripe=ticks*max(.76*rim,hot*fill);
        float vane=1.-smoothstep(.019,.019+w,abs(tooth-.19*(r-outer+.62))*r*.5);
        vane*=smoothstep(outer-.65,outer-.56,r)*(1.-smoothstep(outer-.24,outer-.18,r));
        c=mix(cold,vec3(1.,.215,.024)+fill*charge*vec3(.18,.48,.12),step(2.,r));
        opacity=max(max(seal,point),max(stripe,vane))*.96;
      #else
        float band=1.-smoothstep(.016,.016+w,abs(d-.43-.055*wave));
        c=cold+vec3(.6,.1,.05)*seal;
        opacity=max(max(seal,point),band*.67);
        opacity=max(opacity,.34*exp(-abs(d)*6.));
      #endif
      if(opacity<.012) discard;
      gl_FragColor=vec4(c,opacity);
    }`,
  })
  material.forceSinglePass = true
  return new Mesh(shape, material)
}
