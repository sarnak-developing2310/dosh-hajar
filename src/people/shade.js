// All GLSL for people. One vertex shader (skinning from the pose texture) and one material function feed three outputs:
//   MODE_G  the game's G-buffer (putSurf, kind 1)     MODE_S  the studio: cel shading straight to colour (portraits, lab)     MODE_D  depth only
import { NB } from './rig.js';
import { PSCALE, USCALE, PAL_HEX } from './geo/kit.js';
import { FACE_GLSL } from './face_glsl.js';
import { CLOTH_GLSL, CLOTH_HEAD } from './cloth_glsl.js';

// Per-person data. tState (moves every frame): 0 position rel. to camera, scale | 1 rotation | 2 pose rows a, b, mix, sway | 3 previous position, flag | 4 previous pose rows, mix, line weight
// tLook (set once): 0 skin, face row | 1 hair, band | 2 cloth A, pattern | 3 A second colour, fold strength | 4 cloth B, pattern | 5 B second | 6 cloth C, pattern | 7 C second | 8 cloth D (bag, shawl) or own colour, pattern | 9 head: chin height, z, head height, body | 10 D second | 11, 12 the two colours of the thing in hand (umbrella, bag)
export const STATE_N = 6, LOOK_N = 13;
const lin = (h) => [16, 8, 0].map((k) => Math.pow(((h >> k) & 255) / 255, 2.2).toFixed(4)).join(',');

const COMMON = `
#ifndef PI
#define PI 3.14159265359
#endif
#ifndef sat
#define sat(x) clamp(x,0.,1.)
#endif
`;
const SMALL = `
float ph11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float ph12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float pnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph12(i),ph12(i+vec2(1,0)),f.x),mix(ph12(i+vec2(0,1)),ph12(i+vec2(1,1)),f.x),f.y);}
vec3 prot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;

export const VERT = (mode) => COMMON + SMALL + `
layout(location=0) in vec4 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aH;layout(location=3) in vec2 aU;layout(location=4) in uvec4 aJ;layout(location=5) in vec4 aW;layout(location=6) in uvec4 aM;layout(location=7) in float iWho;
uniform highp sampler2D tPose,tState,tLook;
#ifdef MODE_S
uniform mat4 uVP;uniform vec2 uRes2;uniform float uFocal;
#define VP uVP
#define VPN uVP
#define RESV uRes2
#define FOCAL uFocal
#endif
#ifdef MODE_G
#define VP uViewProj
#define VPN uViewProjNJ
#define RESV uRes.xy
#define FOCAL (uRes.y*.5/uProjInfo.z)
#endif
const vec3 PALC[32]=vec3[32](${PAL_HEX.map((h) => `vec3(${lin(h)})`).join(',')});
out vec3 vP,vN;out vec2 vU;out float vA;flat out vec3 vC0,vC1;flat out vec4 vK;flat out int vRow;flat out ivec2 vMat;flat out vec4 vQ;out vec3 vB;
#ifdef MODE_G
out vec4 vNow,vPrev;
#endif
void bones(int row,inout vec4 a,inout vec4 b,inout vec4 c,float k){for(int i=0;i<4;i++){float w=aW[i]*k;if(w<=0.)continue;int x=int(aJ[i])*3;a+=w*texelFetch(tPose,ivec2(x,row),0);b+=w*texelFetch(tPose,ivec2(x+1,row),0);c+=w*texelFetch(tPose,ivec2(x+2,row),0);}}
void main(){
  int who=int(iWho+.5);vec4 s0=texelFetch(tState,ivec2(0,who),0),s1=texelFetch(tState,ivec2(1,who),0),s2=texelFetch(tState,ivec2(2,who),0);
  vec3 p=aP.xyz*${PSCALE.toFixed(1)};vec4 a=vec4(0),b=vec4(0),c=vec4(0);bones(int(s2.x),a,b,c,1.-s2.z);
#ifndef FAR
  if(s2.z>0.)bones(int(s2.y),a,b,c,s2.z);
#endif
  vec4 h=vec4(p,1.);vec3 q=vec3(dot(a,h),dot(b,h),dot(c,h));vec3 n=vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz));
  vec3 w=prot(s1,q*s0.w)+s0.xyz;vN=prot(s1,n);vP=w;vU=aU*${USCALE.toFixed(1)};vA=float(aM.z)/255.;vMat=ivec2(aM.xy);vQ=s1;
#ifdef MODE_D
  gl_Position=uLVP*vec4(w-normalize(vN)*.018,1.); // the shadow caster is a coarser mesh: a little thinner, or it would hatch the cloth above it
#ifdef SHADOWP
  gl_Position.z=max(gl_Position.z,NEARZ);
#endif
#else
  // colours for this material
  vec4 l0=texelFetch(tLook,ivec2(0,who),0);int m=vMat.x;int k=m<=1?0:m==2?1:m==3||m==6?2:m==4?4:m==5?6:m==12?8:0;vec4 c0=k==0?l0:texelFetch(tLook,ivec2(k,who),0);vec4 c1=k==0||k==1?texelFetch(tLook,ivec2(1,who),0):texelFetch(tLook,ivec2(k==8?10:k+1,who),0);
  vRow=int(l0.w+.5);vC0=c0.rgb;vC1=c1.rgb;vK=vec4(c0.w,c1.w,float(aM.w),float(who));
  vB=vN;if(m==2){vec4 l9=texelFetch(tLook,ivec2(9,who),0);vec3 e=(p-vec3(0,l9.x+.575*l9.z,l9.y-.03*l9.z))/(l9.z*vec3(.337,.425,.405));e/=vec3(.337,.425,.405);vB=prot(s1,vec3(dot(a.xyz,e),dot(b.xyz,e),dot(c.xyz,e)));} // hair: the round of the head under the locks
  if(m==13){vC0=texelFetch(tLook,ivec2(vMat.y>0?12:11,who),0).rgb;vC1=vC0;}else if(m>=7&&m<12){vC0=vMat.y>0?PALC[vMat.y&31]:texelFetch(tLook,ivec2(8,who),0).rgb;vC1=vC0;}
  vec4 cp=VP*vec4(w,1.);
#ifdef HULL
  // ink line: constant width on screen, thinner far away and where the sculptor asked for it
  vec3 hn=prot(s1,vec3(dot(a.xyz,aH.xyz),dot(b.xyz,aH.xyz),dot(c.xyz,aH.xyz)));vec2 d=(VP*vec4(hn,0.)).xy*RESV;float dl=length(d);d=dl>1e-5?d/dl:vec2(0);
  float px=clamp(.0026*FOCAL/max(cp.w,.05),LINEMIN,LINEMAX)*aP.w*4.;cp.xy+=d*px*2./RESV*cp.w;cp.z-=.00004*cp.w;
#endif
  gl_Position=cp;
#ifdef MODE_G
  vec4 s3=texelFetch(tState,ivec2(3,who),0);vec3 wp=w-s3.xyz*uCamDelta.w;
  vNow=VPN*vec4(w,1.);
#ifdef NEAR
  if(s3.w>.5){vec4 s4=texelFetch(tState,ivec2(4,who),0),s5=texelFetch(tState,ivec2(5,who),0);a=b=c=vec4(0);bones(int(s4.x),a,b,c,1.-s4.z);if(s4.z>0.)bones(int(s4.y),a,b,c,s4.z);vec3 q2=vec3(dot(a,h),dot(b,h),dot(c,h));wp=prot(s5,q2*s0.w)+s0.xyz-s3.xyz*uCamDelta.w;}
#endif
  vPrev=uPrevViewProj*vec4(wp,1.);
#endif
#endif
}`;

// What the surface is made of, before any light
export const MATERIAL = `
in vec3 vP,vN;in vec2 vU;in float vA;flat in vec3 vC0,vC1;flat in vec4 vK;flat in int vRow;flat in ivec2 vMat;flat in vec4 vQ;in vec3 vB;
uniform mediump sampler2DArray tFold,tPat; // folds: slope xy, hollow, ink | patterns: three masks
` + CLOTH_HEAD + `
struct Surf{vec3 col;vec3 n;float shade;float aux;float band;float rough;};
` + FACE_GLSL + `
vec3 shadeInk(vec3 c,float k){float l=dot(c,vec3(.3,.6,.1));return mix(c*k,c*c*k*1.3/max(l,.05),.35);}
void surface(vec3 L,vec3 Vw,out Surf s){
  int m=vMat.x;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;s=Surf(vC0,N,vA,0.,0.,.8);
  if(m==1){vec4 iq=vec4(-vQ.xyz,vQ.w);Face f=face(vU,vC0,prot(iq,L));s.col=f.col;s.shade=min(s.shade,f.shade);s.aux=mix(.33,1.,step(.5,f.det));}
  else if(m==0){s.aux=.33;s.col=vC0*mix(vec3(1),vec3(1.02,.86,.82),vK.z/255.);}
  else if(m==2){ // hair: strands run along v; band is a loose zigzag of light that follows the view
    s.aux=.66;float id=vK.z/255.;float st=pnoise(vec2(vU.x*34.+id*37.,vU.y*1.8+id*9.));float fine=pnoise(vec2(vU.x*110.+id*50.,vU.y*3.));s.col=vC0*(.86+.20*st+.12*fine);
    // band of light: one ring round the head, broken lock by lock, with long pointed strands at its edges
    vec3 H=normalize(Vw*.9+vec3(0,.62,0)+L*.42);vec3 B=normalize(normalize(vB)*.84+N*.16);float c=dot(B,H)+(id-.5)*.05;float sp=pnoise(vec2(vU.x*95.+id*71.,id*13.)),sp2=pnoise(vec2(vU.x*60.+id*31.,7.+id*5.));
    float lo=.872+.075*sp,hi=.955+.05*sp2;s.band=smoothstep(lo-.01,lo+.012,c)*smoothstep(hi+.012,hi-.01,c)*smoothstep(.06,.2,vK.z<41.&&vK.z>39.?0.:vU.y);}
  else if(m<=6||m==12){` + CLOTH_GLSL + `}
  else if(m==8){s.rough=.25;}
}`;

// The cel ramp. The same function is recommended to the light pass for kind 1 (see notes/people.md).
export const CEL = `
// kind 1: two clean tones, coloured shade, light rim, hair band. key: colour of direct light on the surface; amb: colour of the shade (already includes sky)
// aux 0 cloth, .33 skin, .66 hair, 1 eyes and lines. shade: painted shadow (G-buffer ao), 1 = none. band: painted hair light (G-buffer roughness channel for hair)
vec3 celTint(vec3 alb,float aux){ // the colour a painter would mix for the shadow: deeper, more saturated, turned towards violet (skin towards red)
  float l=dot(alb,vec3(.3,.59,.11));vec3 sat1=max(mix(vec3(l),alb,1.22),0.);bool skin=aux>.2&&aux<.5;return skin?sat1*vec3(.86,.66,.66):sat1*vec3(.66,.64,.80);}
vec3 celLight(vec3 alb,vec3 N,vec3 V,vec3 L,float sun,float shade,float aux,float band,vec3 key,vec3 amb,float rimK){
  bool skin=aux>.2&&aux<.5,hair=aux>.5&&aux<.8,det=aux>.8;float nl=dot(N,L)+(shade-1.)*1.25;
  float e=skin?.055:.03;float k=smoothstep(-e,e,nl-(skin?.02:.06));if(det)k=smoothstep(-.35,.25,nl);k*=sun;
  vec3 lit=alb*key,dark=celTint(alb,aux)*amb;
  if(skin){float edge=k*(1.-smoothstep(0.,.16,nl-.02))*sun;lit=mix(lit,lit*vec3(1.06,.80,.70),edge*.55);} // warm line where light turns to shade
  if(hair){lit+=mix(alb,vec3(.5),.22)*band*key*.8;dark+=alb*band*amb*.35;}
  vec3 c=mix(dark,lit,k);float nv=clamp(dot(N,V),0.,1.);float back=smoothstep(-.35,.75,dot(-V,L));
  float rim=smoothstep(.62,.80,1.-nv)*smoothstep(-.1,.45,dot(N,L)+back*.4)*(det?0.:1.);c+=mix(alb,vec3(1),.3)*key*rim*(.10+.75*back)*sun*rimK;return c;}
`;

const OUT_S = `
out vec4 o;uniform vec3 uL,uKey,uAmb,uEye;uniform vec4 uRim;
void main(){Surf s;vec3 V=normalize(-vP);surface(uL,V,s);
#ifdef HULL
  o=vec4(pow(shadeInk(s.aux>.8?vC0:s.col,.30)*(uKey*.5+uAmb*.8),vec3(1./2.2)),1.);
#else
  vec3 c=celLight(s.col,s.n,V,uL,1.,s.shade,s.aux,s.band,uKey,uAmb,uRim.w);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
#endif
}`;
const OUT_G = `
in vec4 vNow,vPrev;
void main(){Surf s;vec3 V=normalize(-vP);surface(uSun.xyz,V,s);vec2 v=vNow.xy/vNow.w*.5-vPrev.xy/vPrev.w*.5;
#ifdef HULL
  putSurf(shadeInk(s.aux>.8?vC0:s.col,.26),s.n,.9,0.,.55,0.,1.,1.,v);
#else
  putSurf(s.col,s.n,s.aux>.5&&s.aux<.8?1.-s.band*.9:s.rough,0.,s.shade,0.,1.,s.aux,v);
#endif
}`;
export const FRAG = (mode) => COMMON + SMALL + MATERIAL + CEL + (mode === 'S' ? OUT_S : OUT_G);
export const POSE_W = NB * 3;
