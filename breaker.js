import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The leading face and spray share a profile and one transparent draw.
// Each spray triangle carries a seed in uv.x and corner number in uv.y.
export function breaker(uniforms) {
  const face = new T.PlaneGeometry(5.1, 2.4, 100, 26)
  face.deleteAttribute('normal')
  const count = 280
  const spray = new T.BufferGeometry()
  const corners = new Float32Array(count * 6)
  for (let i = 0; i < count * 3; i++) {
    corners[i * 2] = 1 + Math.floor(i / 3)
    corners[i * 2 + 1] = 2 + (i % 3)
  }
  spray.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 9), 3))
  spray.setAttribute('uv', new T.BufferAttribute(corners, 2))
  spray.setIndex(Array.from({ length: count * 3 }, (_, i) => i))
  const geometry = mergeGeometries([face, spray])
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 4.4)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    uniforms,
    vertexShader: `
    varying vec2 st;
    varying float alpha;
    uniform float clock;
    float hash(float n){return fract(sin(n*15.371)*4713.71);}
    vec3 surface(float x, float t, float s){
      float a=abs(x);
      float rim=smoothstep(.22,1.56,a);
      float chop=.123*sin(x*6.+s*8.)+.048*sin(13.*x-s*12.)+.019*cos(x*24.+s*9.);
      float h=1.40+.63*rim-.34*smoothstep(1.95,2.6,a)+chop*(.48+rim);
      float top=smoothstep(.75,1.,t);
      return vec3(x+.065*sin(x*3.+s*4.)*t,-1.23+h*t+.24*sin(top*3.1),
        1.47*pow(1.-t,3.)-.38*t+.08*x*x+.64*top+chop*t*.45);
    }
    void main(){
      vec3 p;
      if(uv.y<1.5){
        st=uv; alpha=1.;
        p=surface(position.x,uv.y,clock);
      }else{
        float id=uv.x;
        float age=fract(clock*(2.+hash(id)*1.5)+hash(id+574.));
        float x=4.94*(hash(id+338.)-.5);
        float speed=hash(id+821.);
        p=surface(x,.88,clock-age*.25);
        vec3 velocity=vec3(x*.18, (1.-age*2.)*(.22+speed)*1.85,.45+speed*1.13);
        p+=age*vec3(velocity.x,(1.-age)*(.22+speed)*1.85,velocity.z);
        vec3 side=normalize(vec3(1.,-.32*velocity.x,0.));
        float size=(.009+.025*hash(id+1234.))*(1.-age*.73);
        float k=uv.y-3.;
        p+=size*(k*side+(1.-abs(k))*velocity*1.86);
        st=vec2(3.+k,1.-abs(k));
        alpha=(1.-age)*(.26+.74*smoothstep(.24,1.4,abs(x)));
      }
      vec4 view=modelViewMatrix*vec4(p,1.);
      alpha*=smoothstep(.24,1.18,-view.z);
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader: `
    varying vec2 st;
    varying float alpha;
    uniform float clock;
    uniform sampler2D grain;
    void main(){
      if(st.x>1.5){
        float drop=1.-length(vec2((st.x-3.)*1.72,(st.y-.31)*1.95));
        gl_FragColor=vec4(.67,1.,1.,alpha*smoothstep(.04,.62,drop));return;
      }
      float edge=abs(st.x*2.-1.);
      vec2 uv=vec2(st.x*1.8,st.y*.44-clock*.62);
      vec3 a=texture2D(grain,uv).rgb;
      vec3 b=texture2D(grain,uv*vec2(1.86,2.3)+a.xy*.073).rgb;
      float f=st.y+.23*(a.g-.5)+.095*(b.x-.5);
      float foam=smoothstep(.73,.92,f);
      float veins=pow(max(0.,1.-abs(a.x+b.g-1.)*6.),2.);
      float froth=foam+veins*(.18+smoothstep(.38,.87,f)*.54);
      vec3 c=mix(vec3(.002,.105,.23),vec3(.01,.78,.74),clamp(f*.86+.46*(a.b-.5),0.,1.));
      c+=froth*vec3(.56,.71,.72);
      float opacity=smoothstep(0.,.26,st.y)*(1.-smoothstep(.84,1.,edge));
      opacity*=mix(.24,1.,smoothstep(.09,.58,edge))*(.36+.32*b.b+.4*froth);
      opacity*=1.-smoothstep(.85,1.,st.y+.1*(a.r-.5)+.07*(b.b-.5));
      gl_FragColor=vec4(c,opacity*alpha);
    }`,
  })
  const crest = new T.Mesh(geometry, material)
  crest.rotation.y = -Math.PI / 2
  crest.userData.release = () => {
    geometry.dispose()
    material.dispose()
  }
  return crest
}
