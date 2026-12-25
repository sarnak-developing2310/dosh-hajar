// Shaders for near street blocks. Same light and weathering as the far painted walls, plus a few painted patterns
// (louvres, rolling shutters, book spines, folded cloth) that would cost far too many triangles as geometry.
// Vertex, 32 bytes: core/mesh.js layout (24) + u8 group, rand, pattern, wear + u8 seedA, seedB, floors, style.
import { FRAME, UTIL, GOUT } from '../glsl/common.js';
import { MAT_SCALE } from '../glsl/bake.js';
import { IH, WEAR, DEPTH_HEAD, DEPTH_FS } from '../world/surfaces_build.js';
import { Program } from '../core/gl.js';

export { PAT } from './shader_ids.js';
const VS = (extra) => FRAME + extra + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in uvec4 aX;layout(location=5) in uvec4 aS;
uniform vec3 uOff;uniform float uOpen[64];out vec3 vP,vL,vN;out vec4 vC;flat out uvec4 vM,vX,vS;out float vV;
void main(){vec3 p=aP;vL=aP;bool hide=false;
  // group 0 always shows; the others follow the opening hours of their trade, and shutters roll
  if(aX.x>0u){int g=int(aX.x)-1;float o=uOpen[min(g>>1,63)];bool cl=(g&1)==1;if(cl&&aX.z==2u){p.y=mix(p.y,float(aX.y)/25.,o*.985);vL.y=p.y-float(aX.y)/25.*o;}else hide=cl?o>.5:o<=.5;}
  vP=p+uOff;vN=aN.xyz;vC=aC;vM=aM;vX=aX;vS=aS;vV=float(aX.w)/255.;
#ifdef DEPTH
  gl_Position=uLVP*vec4(vP,1.);
#ifdef SHADOWP
  gl_Position.z=max(gl_Position.z,NEARZ);
#endif
#else
  gl_Position=uViewProj*vec4(vP,1.);
#endif
  if(hide)gl_Position=vec4(2.,2.,2.,1.);
}`;
const FS = FRAME + UTIL + GOUT + IH + `in vec3 vP,vL,vN;in vec4 vC;flat in uvec4 vM,vX,vS;in float vV;uniform sampler2DArray tM0,tM1;
const float SC[32]=float[32](${MAT_SCALE.map((v) => v.toFixed(2)).join()});
` + WEAR + `
float hs(vec2 c){return hash12(c+.37);}
vec3 dye(float h){vec3 c=.5+.5*cos(6.2832*(h+vec3(0.,.36,.62)));return mix(vec3(.62,.30,.16),c*c*.75+.05,.72);}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 wp=vP+uCam.xyz;bool fl=abs(N.y)>.75;vec3 T=fl?vec3(1,0,0):normalize(vec3(-N.z,0.,N.x));vec2 q=fl?vL.xz:vec2(dot(vL,T),vL.y);
  uint ly=vM.x&63u;float sc=SC[int(ly)];vec4 a=texture(tM0,vec3(q/sc,float(ly)),TB),b=texture(tM1,vec3(q/sc,float(ly)),TB);float dist=length(vP),nf=1.-smoothstep(30.,110.,dist);
  vec3 al=mix(vec3(dot(a.rgb*a.rgb,vec3(.333))),a.rgb*a.rgb,.8)*vC.rgb*vC.rgb;vec2 t=(b.xy*2.-1.)*nf*.7;vec3 B=fl?vec3(0,0,1):vec3(0,1,0);
  float ro=clamp(b.z*float(vM.y)/128.,.04,1.),me=ly==26u||ly==28u?b.w:0.,ao=vC.a*mix(1.,a.a,.6*nf);int pt=int(vX.z);float rs=float(vX.y);
  if(pt==1){float s=vL.y/.058,f=fwidth(s);float k=mix(mix(.50,1.18,fract(s)),.84,smoothstep(.35,.9,f));al*=k;t.y-=.35*(1.-smoothstep(.35,.9,f));}
  else if(pt==2){float s=vL.y/.095,f=fwidth(s);float w=sin(s*6.2832)*(1.-smoothstep(.3,.8,f));al*=.86+.16*w;t.y+=.4*cos(s*6.2832)*(1.-smoothstep(.3,.8,f));float ru=smoothstep(.56,.74,texture(tM0,vec3(q/5.+rs,12.),TB).r);al=mix(al,vec3(.30,.13,.07),ru*.45);}
  else if(pt==3){float s=q.x/.11,f=fwidth(s);float w=sin(s*6.2832)*(1.-smoothstep(.3,.8,f));al*=.88+.14*w;t.x+=.4*cos(s*6.2832)*(1.-smoothstep(.3,.8,f));}
  else if(pt>=4&&pt<=6){float cw=pt==4?.036:pt==5?.15:.34,x=q.x/cw,row=floor(vL.y/.07)*(pt==6?1.:0.),c=floor(x),f=smoothstep(.45,1.1,fwidth(x));float h=hs(vec2(c,rs+row*3.1)),h2=hs(vec2(c+7.,rs*1.7+row));
    vec3 k=dye(h);if(pt==4)k=h2<.28?vec3(.72,.62,.44):h2<.45?vec3(.55,.10,.07):h2<.6?vec3(.08,.20,.34):k;if(pt==5&&h2<.35)k=vec3(.85,.80,.70);float top=pt==4?.62+.36*h2:pt==5?.45+.5*h2:1.;float on=step(vV,top);
    float ed=smoothstep(.0,.12,fract(x))*smoothstep(1.,.88,fract(x));if(pt==5)k=mix(k,vec3(.93,.88,.78),step(abs(vV/top-.45),.16)*step(abs(fract(x)-.5),.32));if(pt==4)k=mix(k,k*1.7+.12,step(abs(vV/top-.75),.05));if(pt==6)k*=.72+.5*fract(vL.y/.07);
    k*=mix(.55,1.,ed);vec3 av=pt==4?vec3(.34,.24,.17):pt==5?vec3(.42,.34,.27):vec3(.40,.22,.20);k=mix(k,av,f);al=mix(vec3(.05,.035,.03),k,mix(on,.8,f))*(vC.rgb*vC.rgb)*1.25;t*=.2;}
  else if(pt==7){vec2 e=abs(fract(q/.16)-.5);float l=max(step(.40,e.x),step(.40,e.y));al=mix(al,al*.35+vec3(.25,.22,.2),l*.6*nf);}
  else if(pt==8){vec2 e=abs(fract(q/.15)-.5);al*=1.-.28*smoothstep(.44,.48,max(e.x,e.y))*(1.-smoothstep(.1,.5,fwidth(q.x/.15)));ro=.22;}
  else if(pt==9){al=mix(al,vec3(.86,.80,.68),step(.5,fract(q.x/.44)));}
  if(vS.z>0u){uint sd=uint(vS.x)*256u+uint(vS.y);float r1=float(vS.x)/255.,r2=float(vS.y)/255.;al=wearOf(al,dot(wp,T),wp.y,float(vS.z),int(vS.w),0,r1,r2,ihf(sd,93u),1.);}
  vec3 Nn=normalize(N+T*t.x+B*t.y);
  // faces that only graze the sun are thinner than a shadow texel here: lean them out of the light so they stay one clean tone
  Nn=normalize(Nn-uSun.xyz*.45*(1.-smoothstep(-.02,.16,dot(N,uSun.xyz)))*step(-.6,dot(N,uSun.xyz)));float e=float(vM.z),em=0.;
  // e >= 128 burns after dark; windows also carry a number that decides whether anyone is home at this hour
  if(e>.5){bool nt=e>=128.;float k=(nt?e-128.:e)/127.;float hr=uMisc.z,dim=hr<5.?.10:hr<8.?.2:hr>22.?.28:.46;float on=vM.w>0u?step(float(vM.w)/255.,dim):1.;em=k*k*4.*(nt?uMisc.w*on:mix(.62,.78,uMisc.w));if(nt&&on*uMisc.w>.05)al=mix(al,vec3(1.,.68,.36)*(.3+.7*vC.rgb),.55*uMisc.w);}
  float wet=uWeather.x;al*=mix(1.,.74,wet*step(.1,1.-em));ro=mix(ro,min(ro,.45),wet);putSurf(al,Nn,ro,me,ao,em,0.,0.,vec2(100.));}`;
let P = null;
export function programs() { return P || (P = { g: new Program('street', VS(''), FS), s: new Program('streetshadow', VS(DEPTH_HEAD), DEPTH_FS, { DEPTH: 1, SHADOWP: 1 }) }); }
