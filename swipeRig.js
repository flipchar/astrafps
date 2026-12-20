// Shared by the articulated fingers and all three ribbons swept by their tips.
export const swipeRig = `
void bendFangArm(inout vec3 p,inout vec3 n,float s,vec4 swipe,float t,float stride,float strike){
   vec3 rest=p;
   float activeArm=step(0.,swipe.x*s);
   float draw=activeArm*swipe.y, lunge=swipe.z*activeArm, crossBody=swipe.w*activeArm;
   float weight=clamp(draw+lunge+crossBody,0.,1.);
   // Flex the elbow first, then rotate the whole arm about the shoulder.
   float bend=smoothstep(.015,.18,rest.z)*(1.-smoothstep(-.05,.26,rest.y));
   float a=-bend*(draw*1.14+lunge*.28);
   mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   vec2 elbow=vec2(.098,-.098);
   p.yz=elbow+rot*(p.yz-elbow);n.yz=rot*n.yz;
   vec3 root=vec3(.64*s,.49,-.03);
   a=-.51*s*sin(t)*stride*(1.-weight)-.49*draw-.87*lunge+.26*crossBody;
   rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.yz=root.yz+rot*(p.yz-root.yz);n.yz=rot*n.yz;
   a=s*(-.54*draw+.34*lunge+.66*crossBody);
   rot=mat2(cos(a),sin(a),-sin(a),cos(a));
   p.xz=root.xz+rot*(p.xz-root.xz);n.xz=rot*n.xz;
   p.z-=(.33*max(0.,strike)*weight+.19*lunge)*smoothstep(.04,.52,rest.z);
}
`
