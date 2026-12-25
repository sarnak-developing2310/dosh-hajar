// Everything that hangs in the air: rain, splashes, dust in the sunbeams, floating seeds and petals, insects round the lamps,
// steam, smoke, sparks, kites, fireworks, paper lanterns, lightning, heat shimmer, drops on the lens.
// The renderer owns one instance, g.R.air, updates it and draws it after temporal smoothing, so fine strokes stay crisp.
// Weather, motes, seeds, kites and fireworks need no calls: they follow env (hour, day, rain, wind, wet).
import { gl, Program, buffer, vao, bindTarget, fullscreen, FS_VS, state } from '../core/gl.js';
import { FRAME, UTIL, VIEW, SHLOOK, ROOMS, SHADOW } from '../glsl/common.js';
import { clamp, sat, smooth, TAU } from '../core/math.js';

// ------------------------------------------------------------------ shaders
const LAMPS = `
uniform vec4 uLP[10],uLC[10]; // the lamps that matter most here: place relative to the camera and reach, colour
uniform vec4 uAir; // way the wind has blown (m, x and z), clock (s)
uniform vec2 uPx;  // size of one output pixel
vec3 lampAt(vec3 P){vec3 s=vec3(0);for(int i=0;i<10;i++){float r=uLP[i].w;if(r<=0.)break;vec3 d=uLP[i].xyz-P;float D=dot(d,d);if(D<r*r){float w=1.-D/(r*r);s+=uLC[i].rgb*w*w/(D+1.2);}}return s*pow(max(3.3/P_A.x,1.),.62);}
float pxSize(float z){return z*uProjInfo.z*2.*uPx.y;}
vec3 camF(){return -vec3(uView[0][2],uView[1][2],uView[2][2]);}
`;
const FIELD = `
uniform sampler2D tHeight;uniform vec4 uHgt;
// particles live in a box that wraps round the camera, so they stay put in the world while it moves
vec3 wrapBox(vec3 h,vec3 S,vec3 drift,vec3 off){return mod(h*S+drift-uCam.xyz-off,S)-S*.5+off;}
// 1 under the open sky, 0 below a roof or inside a room
float openAir(vec3 P){if(uMisc2.x>.5&&roomAt(P)>=0)return 0.;if(uHgt.w>.5){vec3 w=P+uCam.xyz;vec2 u=(w.xz-uHgt.xy)/uHgt.z*.5+.5;if(textureLod(tHeight,u,0.).r>w.y+.3)return 0.;}return 1.;}
`;
const SOFT = `
uniform sampler2D tDepth;uniform vec2 uPx;
float softD(float s){float d=textureLod(tDepth,gl_FragCoord.xy*uPx,0.).r;float z=d>0.?viewZ(d):1e7;return sat((z-1./gl_FragCoord.w)/s);}
`;

// rain close by: strokes that lean with the wind and with the viewer's own speed, bright where a lamp stands near
const RAIN_VS = `
uniform float uRain;out float vA;out vec2 vU;flat out vec3 vC;
void main(){float i=float(gl_InstanceID);vec3 h=hash33(vec3(i*1.37,i*.713+2.,3.7)),k=hash33(vec3(i*.91+5.,i*.37,8.1));vec3 f=camF();vec3 off=normalize(vec3(f.x,0.,f.z)+1e-4)*8.;float fall=13.+6.*k.x;
  vec3 p=wrapBox(h,vec3(28.,18.,28.),vec3(uAir.x*1.7,-uAir.z*fall,uAir.y*1.7),off);vec3 v=vec3((.5+uWind.z*2.6)*1.7,-fall,(.3+uWind.z*1.5)*1.7)-uCamDelta.xyz/max(uCamDelta.w,.004);float sp=length(v);vec3 a=v/max(sp,.1);
  float z=length(p),L=mix(.26,.78,k.y*k.y)*(.6+sp*.022);vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)&1);vec3 s=normalize(cross(a,p+.01));float w=max(.0012+.0014*k.z,pxSize(z)*.62);
  vA=smoothstep(16.,8.,z)*smoothstep(.4,1.3,z)*(.45+.55*k.z);if(vA>0.)vA*=openAir(p);vU=q;vC=shIrr(vec3(0,1,0))/PI*1.25+lampAt(p)*.26+uMisc.y*vec3(.7,.8,1.)*.5/P_A.x;gl_Position=vA>0.?uViewProjNJ*vec4(p+a*L*(q.y-.5)+s*q.x*w,1.):vec4(9,9,9,1);}`;
const RAIN_FS = SOFT + `in float vA;in vec2 vU;flat in vec3 vC;out vec4 o;void main(){float a=vA*(1.-vU.x*vU.x)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.90,vU.y)*.50*softD(.2);o=vec4(vC*a,a*.55);}`;

// rain farther off: three curtains of fine strokes and slow grey gusts between them
const VEIL_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tDepth;uniform float uRain;uniform vec4 uAir;
void main(){float d=textureLod(tDepth,vUv,0.).r;vec3 ray=viewRay(vUv);float rl=length(ray);float z=d>0.?viewZ(d)*rl:1e5;vec3 dir=ray/rl;float hl=max(length(dir.xz),.08),az=atan(dir.x,-dir.z)/6.2831853,tl=dir.y/hl;float a=0.;
  for(int k=0;k<3;k++){float D=k==0?17.:k==1?36.:80.;if(z<D*.9)continue;float N=k==0?3600.:k==1?4800.:6400.;float sl=(.5+uWind.z*2.6)*.10;float y=tl*D;float u=fract(az+y*sl/(6.28*D))*N;float id=floor(u),x=fract(u)*2.-1.;float h=hash12(vec2(id,float(k)*17.+3.));float Y=(y+uAir.z*(14.+5.*h))/5.5+h*31.;float c=floor(Y),f=fract(Y);
    float on=step(hash12(vec2(id+.5,mod(c,911.)+float(k)*5.)),.05+.25*uRain);a+=on*(1.-x*x)*smoothstep(0.,.03,f)*smoothstep(.19,.05,f)*(k==0?.46:k==1?.34:.26);}
  a*=smoothstep(.96,.75,abs(dir.y));vec2 g=vec2(az*21.+uAir.x*.006,tl*1.6+uAir.z*.30);float m=smoothstep(.38,.80,fbm(g))*(1.-exp(-z/120.))*.16*uRain*uRain;
  vec3 c=mix(P_DECK(1).rgb,P_FOGF.rgb,.55)*1.10+P_LAMP.rgb*P_LAMP.w*.6+uMisc.y*vec3(.6,.7,1.)*.25/P_A.x;{float gy=min(z,140.)*dir.y+uCam.y;float n=fbm(vec2(az*34.+uAir.x*.02,uAir.z*.25+min(z,140.)*.05));m+=uRain*uRain*.55*exp(-max(gy,0.)*1.5)*(1.-exp(-min(z,140.)/38.))*smoothstep(.25,.75,n)*step(-.2,gy);}float al=sat(a*.85+m);o=vec4(c*al,al);}`;

// little crowns where drops meet the ground
const SPLASH_VS = `
uniform float uRain,uGround;uniform sampler2D tDepth,tG1;out vec2 vU;flat out float vF,vE2;flat out vec3 vC;flat out vec4 vS;
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);float i=float(gl_InstanceID);gl_Position=vec4(9,9,9,1);vU=vec2(q.x*2.-1.,q.y);float ph=uAir.z/(.24+.16*hash11(i*.73))+hash11(i*1.9)*9.;float k=mod(floor(ph),997.),f=fract(ph);vec2 r=hash22(vec2(i*1.31,k*.71+i*.07));
  vec3 cf=camF();float yaw=atan(cf.x,cf.z)+(r.x-.5)*2.3,D=.9+15.*r.y*r.y+3.*r.y;vec3 G=vec3(sin(yaw)*D,uGround-uCam.y,cos(yaw)*D);vec4 c=uViewProjNJ*vec4(G,1.);if(c.w<.2)return;vec2 uv=c.xy/c.w*.5+.5;if(any(lessThan(uv,vec2(0)))||any(greaterThan(uv,vec2(1))))return;
  float d=textureLod(tDepth,uv,0.).r;if(d<=0.)return;vec3 P=posAt(uv,d);if(abs(P.y-G.y)>.7||distance(P.xz,G.xz)>.6+.15*D||octDec(textureLod(tG1,uv,0.).xy).y<.75||openAir(P+vec3(0,.45,0))<.5)return;
  float s=(.030+.050*hash11(i*3.1+k))*(.8+.4*uRain);vec3 X=normalize(vec3(P.z,0.,-P.x));
  gl_Position=uViewProjNJ*vec4(P*.998+X*vU.x*s+vec3(0,(q.y-.16)*1.5,0)*s,1.);vF=f;vS=vec4(hash22(vec2(i,k)),hash22(vec2(k,i+3.)));vE2=sat(uCam.y-P.y>0.?normalize(P).y*-1.:.3);vC=shIrr(vec3(0,1,0))/PI*1.35+lampAt(P)*.30;}`;
const SPLASH_FS = `in vec2 vU;flat in float vF,vE2;flat in vec3 vC;flat in vec4 vS;out vec4 o;void main(){vec2 p=vec2(vU.x,(vU.y-.16)*1.5);float f=vF,R=.12+.80*sqrt(f),fl=max(vE2,.10);float r=length(vec2(p.x,p.y/fl));float a=smoothstep(.16,.03,abs(r-R))*(1.-f)*(1.-f)*.55;
  for(int k=0;k<4;k++){float h=fract(vS[k]*7.31+.13*float(k)),x=(vS[k]*2.-1.)*(.15+.75*f),y=(3.2*f*(1.-f)*(.45+.75*h)-.55*f*f)*1.05;vec2 d=(p-vec2(x,max(y,0.)))*vec2(1.,.62);a+=smoothstep(.085,.035,length(d))*(1.-f*f)*step(0.,y);}
  a+=smoothstep(.10,.03,abs(p.x))*smoothstep(.62*(1.-f*3.),.0,p.y)*step(0.,p.y)*step(f,.33)*.8;a=min(a,1.);if(a<.01)discard;o=vec4(vC*a,a*.62);}`;

// dust that only shows where the sun reaches it, brightest against the light; near lamps the same points are insects
const MOTE_VS = `
uniform float uMote;out vec2 vU;flat out vec3 vC;flat out float vB;
void main(){float i=float(gl_InstanceID);gl_Position=vec4(9,9,9,1);if(i>uMote*900.)return;vec3 h=hash33(vec3(i*1.71,i*.59+4.,1.3)),k=hash33(vec3(i*.83+7.,i*.41,2.9));float t=uAir.z;vec3 sw=vec3(sin(t*(.21+.2*k.x)+h.y*40.),.6*sin(t*(.17+.2*k.y)+h.z*50.),cos(t*(.19+.2*k.z)+h.x*30.))*.45;
  vec3 p=wrapBox(h,vec3(13.,7.,13.),vec3(uAir.x*.12,-t*.012*k.x,uAir.y*.12)+sw,camF()*5.);float z=length(p);if(z<.15)return;float s=uSunCol.w<.5?sunTap(p):0.;float ph=.07+1.7*pow(sat(.5+.5*dot(p/z,uSun.xyz)),7.);float tw=.55+.45*sin(t*(1.4+3.*k.z)+h.x*60.);
  vec3 c=uSunCol.rgb/PI*s*ph*tw*1.5+lampAt(p)*.42*tw;if(max(c.r,max(c.g,c.b))*P_A.x<.02)return;float near=smoothstep(1.5,.35,z);float r=max(.0018+.0022*k.y*k.y,pxSize(z)*(.70+1.0*k.y*k.y))*(1.+7.*near);vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;
  vec3 X=vec3(uView[0][0],uView[1][0],uView[2][0]),Y=vec3(uView[0][1],uView[1][1],uView[2][1]);vU=q;vB=near;vC=c*mix(1.,.12,near);gl_Position=uViewProjNJ*vec4(p+(X*q.x+Y*q.y)*r*1.5,1.);}`;
const MOTE_FS = SOFT + `in vec2 vU;flat in vec3 vC;flat in float vB;out vec4 o;void main(){float r=length(vU)*1.5;float a=mix(exp(-r*r*2.6),smoothstep(1.5,1.38,r)*(.55+.35*r),vB)*softD(.08);if(a<.01)discard;o=vec4(vC*a,0.);}`;

// kash fluff, turning leaves and, at dawn in autumn, shiuli flowers coming down
const DRIFT_VS = `
uniform vec4 uDrift;out vec2 vU;flat out vec4 vK;flat out vec3 vL;
void main(){float i=float(gl_InstanceID);gl_Position=vec4(9,9,9,1);if(i>uDrift.x)return;vec3 h=hash33(vec3(i*2.11,i*.77+1.,6.3)),k=hash33(vec3(i*.93+3.,i*.61,4.7));float t=uAir.z;float ty=k.x<uDrift.y*.75?2.:k.x<uDrift.y*.75+(1.-uDrift.y*.75)*.62*uDrift.z?0.:1.;
  float fall=ty<.5?.10+.10*k.y:ty<1.5?.55+.3*k.y:.8+.3*k.y,car=ty<.5?.95:ty<1.5?.50:.22;vec3 f=camF();vec3 off=vec3(f.x,0.,f.z)*6.5;vec3 S=vec3(18.,7.,18.);float w=t*(.9+k.z)+h.x*40.;vec3 p=wrapBox(h,S,vec3(uAir.x*car,-t*fall,uAir.y*car),off);p.xz+=vec2(sin(w),cos(w*.83))*(ty<.5?.5:.28);
  float gy=max(uCam.y-3.,0.);p.y=mod(h.y*S.y-t*fall-gy,S.y)+gy-.4-uCam.y+.12*sin(w*1.7);float z=length(p);if(z<.6||p.y+uCam.y<.03||openAir(p)<.5)return;
  float s=ty<.5?.030+.02*k.z:ty<1.5?.032+.022*k.z:.030;s=max(s,pxSize(z)*1.1);vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 X=vec3(uView[0][0],uView[1][0],uView[2][0]),Y=vec3(uView[0][1],uView[1][1],uView[2][1]),n=-p/z;
  if(ty>.5){vec3 a=normalize(hash33(vec3(i,3.,8.))-.5);float g=t*(1.4+2.6*k.y)+h.z*30.;mat3 B=basisOf(a);X=B[0]*cos(g)+B[1]*sin(g);Y=a;n=cross(X,Y);}
  float su=uSunCol.w<.5?sunTap(p):0.;vL=uSunCol.rgb/PI*su*(.35+.75*abs(dot(n,uSun.xyz)))+vec3(lum(shIrr(vec3(0,1,0))))*vec3(1.05,1.,.97)/PI*1.05+lampAt(p)*.35;if(ty<.5)vL+=uSunCol.rgb/PI*su*pow(sat(.5+.5*dot(p/z,uSun.xyz)),5.)*1.2;vU=q;vK=vec4(ty,k.y,k.z,smoothstep(14.,8.,z));gl_Position=uViewProjNJ*vec4(p+(X*q.x+Y*q.y)*s,1.);}`;
const DRIFT_FS = SOFT + `in vec2 vU;flat in vec4 vK;flat in vec3 vL;out vec4 o;void main(){float r=length(vU),an=atan(vU.y,vU.x),a;vec3 c;
  if(vK.x<.5){float l=.5+.5*cos(an*13.+vK.y*9.+3.*sin(an*2.+vK.z*6.));a=pow(sat(1.-r),1.4)*(.45+.55*l)*.85+smoothstep(.20,.05,r)*.5;c=vec3(1.,.98,.94);}
  else if(vK.x<1.5){float w=.46*(1.-vU.y*vU.y);a=smoothstep(w,w-.10,abs(vU.x));c=mix(vec3(.34,.44,.09),vec3(.80,.58,.12),vK.y*vK.y);c*=1.-.3*smoothstep(.06,.0,abs(vU.x));}
  else{float p=.56+.42*abs(cos(an*3.+r*.9));a=smoothstep(p,p-.10,r);c=mix(vec3(1.,.40,.05),vec3(1.,.98,.95),smoothstep(.16,.26,r));}
  a*=vK.w*softD(.05);if(a<.01)discard;o=vec4(vL*c*a,a);}`;

// single sprites kept by the script
const SPR_VS = `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iC;layout(location=3) in vec4 iD;out vec2 vU;out vec3 vP;flat out vec4 vC,vD;flat out vec3 vS,vE;
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 c=iA.xyz-uCam.xyz;int t=int(iD.x+.5);float s=iA.w,z=length(c);vec3 r=vec3(uView[0][0],uView[1][0],uView[2][0]),u=vec3(uView[0][1],uView[1][1],uView[2][1]),X,Y;float sn=sin(iB.w),cs=cos(iB.w);
  if(t==2){vec3 a=normalize(iB.xyz+1e-5);s=max(s,pxSize(z)*(iD.z>10.?1.25:.75));X=normalize(cross(a,c+1e-4))*s;Y=a*s*(1.+iD.z);}
  else if(t==4){vec3 a=normalize(hash33(vec3(iD.w*91.,3.,8.))-.5);mat3 B=basisOf(a);X=(B[0]*cs+B[1]*sn)*s;Y=a*s;}
  else if(t==5){X=vec3(s,0,0);Y=vec3(0,0,s);}
  else{s=max(s,pxSize(z)*(t==8?4.2:.6));X=(r*cs+u*sn)*s;Y=(u*cs-r*sn)*s;if(t==8)X*=1.16;}
  vS=uSunCol.w<.5?uSunCol.rgb/PI*sunTap(c):vec3(0);vE=shIrr(vec3(0,1,0))/PI+(t==1||t==3||t==4?lampAt(c)*.45:vec3(0));vU=q;vC=iC;vD=iD;vP=c+X*q.x+Y*q.y;gl_Position=uViewProjNJ*vec4(vP,1.);}`;
const SPR_FS = SOFT + `in vec2 vU;in vec3 vP;flat in vec4 vC,vD;flat in vec3 vS,vE;out vec4 o;
void main(){int t=int(vD.x+.5);float r=length(vU),a=0.,op=1.;vec3 c=vC.rgb;float g=1./P_A.x; // g: how much light looks like full white now
  if(t==0){a=exp(-r*r*4.)*(1.-smoothstep(.8,1.,r));c*=g;op=0.;}
  else if(t==1){vec2 q=vU*1.35+vD.w*37.;float n=fbm(q*vec2(1.25,.8)+vec2(0.,-vD.y*1.6)),e=r*.92+(.55-n)*1.5;a=smoothstep(1.,.45,e)*smoothstep(1.,.82,r);vec3 nn=normalize(vec3(vU*.9+(n-.5)*.8,.62));vec3 w=vec3(uView[0][0],uView[1][0],uView[2][0])*nn.x+vec3(uView[0][1],uView[1][1],uView[2][1])*nn.y+vec3(uView[0][2],uView[1][2],uView[2][2])*nn.z;float l=smoothstep(.40,.62,dot(w,uSun.xyz)*.5+.5+(n-.5)*.35),bk=pow(sat(.5+.5*dot(normalize(vP),uSun.xyz)),5.);float wh=smoothstep(.75,.98,min(c.r,min(c.g,c.b)));c*=mix(vE,vec3(lum(vE))*1.25,.30+.60*wh)*mix(.92,1.12,l)+vS*(l*.62+bk*.85);}
  else if(t==2){float y=vU.y*.5+.5,w=1.-abs(vU.x);a=pow(sat(w),1.6)*y*y*smoothstep(1.,.93,y);c=mix(c,vec3(1.),pow(sat(w),4.)*y*.65)*g;op=0.;}
  else if(t==3){a=smoothstep(1.,.75,r)*.8;c=(vE*1.1+vS*.5)*(.8+.5*smoothstep(.5,.0,length(vU-vec2(-.3,.35))));}
  else if(t==4){float an=atan(vU.y,vU.x);if(vD.y>1.5){float w=.46*(1.-vU.y*vU.y);a=smoothstep(w,w-.12,abs(vU.x));}else if(vD.y>.5){float p=.56+.42*abs(cos(an*3.+r));a=smoothstep(p,p-.1,r);c=mix(vec3(1.,.40,.05),c,smoothstep(.16,.26,r));}else{vec2 p=vU*vec2(1.25,1.)+vec2(0,.1);a=smoothstep(.92,.80,length(p)+.18*p.y);c*=.86+.25*vU.y;}c*=mix(vE,vec3(lum(vE))*vec3(1.10,1.,.92),.7)*1.15+vS*.8;}
  else if(t==5){float e=smoothstep(.16,.0,abs(r-.82));a=e*.7;c=vE*1.2+vS*.2;}
  else if(t==7){float y=vU.y*.5+.5,w=mix(.50,.72,smoothstep(0.,.7,y))*sqrt(sat(1.-pow(max(y-.62,0.)/.38,2.6)));float e=smoothstep(w,w-.07,abs(vU.x))*smoothstep(0.,.03,y);float f=.9+.1*sin(uCam.w*9.+vD.y*9.);c=mix(vec3(1.,.90,.46),vec3(.98,.36,.08),smoothstep(.05,.95,y))*(1.25-.45*abs(vU.x)/max(w,.1))*f*g;a=e;vec2 q=vU-vec2(0,-.55);c+=vec3(1.,.80,.35)*exp(-dot(q,q)*9.)*g*.8;}
  else if(t==8){float d=abs(vU.x)+abs(vU.y)*1.02;a=smoothstep(1.,.86,d);vec3 b=vD.w>.66?mix(vC.rgb,vec3(1.,.95,.84),smoothstep(-.02,.04,-vU.y-.05)):vD.w>.33?mix(vC.rgb,vec3(.10,.10,.16),smoothstep(.22,.18,length(vU-vec2(0,.1)))):vC.rgb;c=b*(1.-.4*smoothstep(.05,.0,abs(vU.x)))*mix(.62,1.,smoothstep(1.,.80,d));vec3 L=mix(vE,vec3(lum(vE)),.6)*.8+uSunCol.rgb/PI*step(uSunCol.w,.5)*.55;c*=L*1.1;}
  a*=vC.a*softD(t==1?.45:t==5?.004:.05);if(a<.003)discard;float fg=exp(-length(vP)*uWeather.z*.8);o=vec4(min(c*a,vec3(90.))*fg,a*op*fg);}`;

// ribbons: 1 lightning, 3 thread
const RIB_VS = `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iC;layout(location=3) in vec4 iD;uniform vec2 uPx;out vec2 vU;out vec3 vP;flat out vec4 vC;flat out float vT;
void main(){vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)&1);vec3 a=iA.xyz-uCam.xyz,b=iB.xyz-uCam.xyz;vec3 p=mix(a,b,q.y),d=normalize(b-a+1e-5);vec3 s=normalize(cross(d,p)+1e-6);float w=mix(iA.w,iB.w,q.y),px=length(p)*uProjInfo.z*2.*uPx.y;vT=iD.x;vC=iC;if(iD.x>2.){vC.a*=sat(w/px*3.+.25);w=max(w,px*.7);}else w=max(w,px*1.2)*7.;vP=p+s*q.x*w;vU=q;gl_Position=uViewProjNJ*vec4(vP,1.);}`;
const RIB_FS = SOFT + `in vec2 vU;in vec3 vP;flat in vec4 vC;flat in float vT;out vec4 o;void main(){float x=abs(vU.x);if(vT>2.){float a=(1.-x*x)*vC.a*softD(.3);o=vec4(vC.rgb*(shIrrUp()*a),a);return;}float a=(smoothstep(.17,.09,x)*1.4+exp(-x*x*9.)*.22)*vC.a*softD(20.);o=vec4(mix(vC.rgb,vec3(1),smoothstep(.2,.05,x))*a/P_A.x,0.);}`.replace('in vec2 vU;', 'vec3 shIrrUp(){return uSH[2].rgb/PI+uSunCol.rgb/PI*.3;}in vec2 vU;');

// heat over sunlit tar far down the road, and drops on the lens
const SHIMMER_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tDepth;uniform vec4 uK;
vec2 drops(vec2 p,float n,float s){vec2 c=floor(p*n),f=fract(p*n)-.5;vec3 h=hash32(c+s);float slide=step(.82,h.z);f.y+=slide*(fract(uCam.w*(.05+.1*h.x)+h.y)-.5)*.8;vec2 q=f-(h.xy-.5)*.6;q.y*=mix(1.,.72,h.z);float r=.05+.22*h.z*h.z,l=length(q)/r;return h.x>uK.y*.9||l>1.?vec2(0):-q/r*(.5+l*.5)*.055;}
void main(){vec2 v=vec2(0);if(uK.x>.01){float d=textureLod(tDepth,vUv,0.).r;float z=d>0.?viewZ(d):6e3;float y=viewRay(vUv).y*min(z,1500.)+uCam.y;float k=smoothstep(30.,140.,z)*exp(-max(y-.3,0.)/4.)*smoothstep(-4.,0.,y);if(k>.01){vec2 q=vec2(vUv.x*90.,vUv.y*230.-uCam.w*3.);v+=vec2(vnoise(q)-.5,vnoise(q+31.)-.5)*vec2(.0030,.0022)*k*uK.x;}}
  if(uK.y>.01){vec2 p=vUv*vec2(uRes.x/uRes.y,1.);v+=drops(p,6.,3.)+drops(p+.37,13.,9.)*.8;}o=vec4(v,0.,0.);}`;
const DIST_VS = `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iC;out vec2 vU;flat out vec2 vK;void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec3 c=iA.xyz-uCam.xyz;vec3 r=vec3(uView[0][0],uView[1][0],uView[2][0]),u=vec3(uView[0][1],uView[1][1],uView[2][1]);vU=q;vK=vec2(iC.w,iB.w);gl_Position=uViewProjNJ*vec4(c+(r*q.x+u*q.y)*iA.w,1.);}`;
const DIST_FS = `in vec2 vU;flat in vec2 vK;out vec4 o;uniform sampler2D tDepth;void main(){vec2 uv=gl_FragCoord.xy/vec2(textureSize(tDepth,0))*2.;float d=textureLod(tDepth,uv,0.).r;float z=d>0.?viewZ(d):1e7;if(1./gl_FragCoord.w>z+.4)discard;float n=vnoise(vU*3.+vec2(vK.y*7.,-uCam.w*7.))-.5,m=vnoise(vU*3.+vec2(vK.y*3.+9.,-uCam.w*8.5))-.5;o=vec4(vec2(n,m)*2.*exp(-dot(vU,vU)*3.2)*vK.x,0.,0.);}`;

const R = Math.random, rs = () => R() * 2 - 1;
const onBall = (s = 1) => { const a = R() * TAU, y = rs(), q = Math.sqrt(1 - y * y); return [Math.cos(a) * q * s, y * s, Math.sin(a) * q * s]; };
const hash = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h); };

// A growing list of 16-number instances
class Inst {
  constructor(max) { this.max = max; this.d = new Float32Array(max * 16); this.b = buffer(this.d, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.va = vao([0, 1, 2, 3].map((l) => ({ b: this.b, loc: l, n: 4, stride: 64, off: l * 16, div: 1 }))); this.n = 0; }
  put(...a) { if (this.n < this.max) this.d.set(a, this.n++ * 16); }
  flush() { if (!this.n) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d.subarray(0, this.n * 16)); gl.bindVertexArray(this.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); }
}

// Sprite types: 0 glow, 1 painted puff (lit by sun, sky and lamps), 2 spark, 3 water drop, 4 petal or leaf, 5 ring on the ground, 6 star, 7 paper lantern, 8 kite
// s size, gr growth per second, life seconds, v start velocity, sp spread, g gravity, dr drag, a opacity
const KINDS = {
  steam: { t: 1, col: [1.0, 1.0, 1.0], a: 0.22, s: [0.05, 0.08], gr: 0.17, life: [0.9, 1.7], v: [0, 0.62, 0], sp: 0.07, g: -0.12, dr: 1.0 },
  smoke: { t: 1, col: [0.56, 0.54, 0.54], a: 0.26, s: [0.10, 0.17], gr: 0.38, life: [2.2, 3.8], v: [0, 0.8, 0], sp: 0.16, g: -0.10, dr: 0.7 },
  incense: { t: 1, col: [0.84, 0.86, 0.92], a: 0.26, s: [0.012, 0.018], gr: 0.05, life: [1.6, 2.6], v: [0, 0.30, 0], sp: 0.02, g: -0.02, dr: 0.4 },
  dhuno: { t: 1, col: [0.94, 0.91, 0.85], a: 0.26, s: [0.12, 0.2], gr: 0.42, life: [2.0, 3.6], v: [0, 0.55, 0], sp: 0.22, g: -0.08, dr: 0.8 }, // coconut-husk smoke of a dhunuchi
  fry: { t: 1, col: [0.98, 0.95, 0.90], a: 0.22, s: [0.08, 0.14], gr: 0.34, life: [0.9, 1.6], v: [0, 0.75, 0], sp: 0.18, g: -0.1, dr: 1.0 },
  dust: { t: 1, col: [0.80, 0.70, 0.56], a: 0.26, s: [0.12, 0.26], gr: 0.7, life: [0.8, 1.5], v: [0, 0.35, 0], sp: 0.8, g: -0.05, dr: 2.4 },
  flour: { t: 1, col: [1.0, 0.97, 0.92], a: 0.34, s: [0.05, 0.1], gr: 0.35, life: [0.7, 1.3], v: [0, 0.3, 0], sp: 0.5, g: 0.2, dr: 2.6 },
  sindur: { t: 1, col: [0.95, 0.12, 0.10], a: 0.5, s: [0.06, 0.12], gr: 0.4, life: [0.8, 1.5], v: [0, 0.4, 0], sp: 0.7, g: 0.4, dr: 2.4 },
  exhaust: { t: 1, col: [0.42, 0.41, 0.42], a: 0.20, s: [0.07, 0.12], gr: 0.6, life: [0.7, 1.3], v: [0, 0.2, 0], sp: 0.2, g: -0.1, dr: 1.6 },
  spray: { t: 1, col: [0.93, 0.97, 1.0], a: 0.30, s: [0.14, 0.3], gr: 0.9, life: [0.4, 0.9], v: [0, 0.8, 0], sp: 0.9, g: 1.2, dr: 1.8 },
};
const PETALS = { marigold: [[1.0, 0.52, 0.06], [1.0, 0.70, 0.12]], shiuli: [[1, 0.99, 0.95], [1, 0.99, 0.95]], rose: [[0.78, 0.07, 0.12], [0.90, 0.20, 0.24]], leaf: [[0.42, 0.52, 0.12], [0.66, 0.52, 0.14]] };
const FIRE = [[1.0, 0.34, 0.24], [1.0, 0.74, 0.28], [0.42, 1.0, 0.52], [0.40, 0.66, 1.0], [0.86, 0.46, 1.0], [1.0, 0.92, 0.78], [1.0, 0.46, 0.70]];
const KITE = [[0.93, 0.17, 0.16], [0.98, 0.77, 0.13], [0.13, 0.52, 0.86], [0.12, 0.62, 0.36], [0.95, 0.44, 0.12], [0.62, 0.22, 0.66], [0.96, 0.95, 0.90]];

export class FX {
  constructor() {
    const P = (n, v, f, d) => new Program(n, v, f, d);
    this.pRain = P('rain', FRAME + UTIL + ROOMS + SHLOOK + FIELD + LAMPS + RAIN_VS, FRAME + UTIL + VIEW + RAIN_FS); this.pVeil = P('rainveil', FS_VS, FRAME + UTIL + VIEW + SHLOOK + VEIL_FS); this.pSplash = P('splash', FRAME + UTIL + VIEW + ROOMS + SHLOOK + FIELD + LAMPS + SPLASH_VS, FRAME + SPLASH_FS);
    this.pMote = P('motes', FRAME + UTIL + ROOMS + SHADOW + FIELD + LAMPS + MOTE_VS, FRAME + UTIL + VIEW + MOTE_FS); this.pDrift = P('drift', FRAME + UTIL + ROOMS + SHLOOK + SHADOW + FIELD + LAMPS + DRIFT_VS, FRAME + UTIL + VIEW + DRIFT_FS);
    this.pS = P('sprite', FRAME + UTIL + SHLOOK + SHADOW + LAMPS + SPR_VS, FRAME + UTIL + VIEW + SPR_FS); this.pR = P('ribbon', FRAME + UTIL + RIB_VS, FRAME + UTIL + VIEW + RIB_FS); this.pShim = P('shimmer', FS_VS, FRAME + UTIL + VIEW + SHIMMER_FS); this.pD = P('distort', FRAME + UTIL + DIST_VS, FRAME + UTIL + VIEW + DIST_FS);
    this.spr = new Inst(6000); this.rib = new Inst(1400); this.dis = new Inst(64); this.none = gl.createVertexArray(); this.P = []; this.src = []; this.D = []; this.lights = []; this.bolts = []; this.lanterns = []; this.queue = []; this.max = 5200; this.lp = new Float32Array(40); this.lc = new Float32Array(40); this.t = 0; this.flash = 0; this.nextFire = 2; this.nextLan = 1; this.blown = [0, 0, 0, 0];
    // Set any of these to a number to overrule the automatic value (null = automatic): dust in the air, seeds and leaves, kites, fireworks, paper lanterns, heat shimmer, 0..1
    Object.assign(this, { motes: null, seeds: null, kites: null, fireworks: null, lanternsUp: null, heat: null, lens: 0, rainK: 1 });
  }

  // ------------------------------------------------------------------ for other builders
  // one burst of a kind from KINDS at p. o: {n, size, v:[x,y,z], col:[r,g,b], a, spread}
  puff(kind, p, o = {}) { const K = KINDS[kind] || KINDS.dust; for (let i = 0; i < (o.n || 6); i++) this.one(K, p, o); }
  // steady source; returns a handle: h.p can be moved every frame, h.on switched, h.stop() ends it. o: {rate per second, size, v, col, a}
  emit(kind, p, o = {}) { const h = { K: KINDS[kind] || KINDS.steam, p: p.slice(), o, rate: o.rate ?? 9, on: true, acc: 0, dead: false, stop() { this.dead = true; } }; this.src.push(h); return h; }
  splash(p, k = 1) { for (let i = 0; i < 6 + 16 * k; i++) { const a = R() * TAU, s = 0.3 + R(); this.add({ t: 3, x: p[0], y: p[1] + 0.02, z: p[2], vx: Math.cos(a) * s * 1.5 * k, vy: 1.2 + R() * 2.2 * Math.sqrt(k), vz: Math.sin(a) * s * 1.5 * k, s: 0.010 + 0.014 * R(), life: 0.45 + 0.4 * R(), g: 9.8, dr: 0.4, a: 0.85, fl: p[1] - 0.02 }); } this.add({ t: 5, x: p[0], y: p[1] + 0.015, z: p[2], s: 0.08, gr: 0.9, life: 0.6, a: 0.5 }); if (k > 0.8) this.puff('spray', p, { n: Math.round(4 * k), size: 0.8 * k }); }
  // one footfall. water: depth in metres, wet: 0..1
  step(p, { water = 0, wet = 0, dust = 0 } = {}) { if (water > 0.01) this.splash([p[0], p[1] + water, p[2]], clamp(0.25 + water * 3, 0.25, 1.4)); else if (wet > 0.4) this.splash(p, 0.16); else if (dust > 0) this.puff('dust', p, { n: 2, size: 0.5, a: 0.5 * dust, spread: 0.4 }); }
  sparks(p, n = 14, col = [1.0, 0.72, 0.36]) { for (let i = 0; i < n; i++) { const v = onBall(1.5 + R() * 3.5); this.add({ t: 2, x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1] + 1.2, vz: v[2], s: 0.0035 + 0.0035 * R(), life: 0.25 + 0.5 * R(), g: 7, dr: 0.7, st: 9, c: col, a: 9 }); } this.lights.push({ p: p.slice(), r: 9, c: col.map((q) => q * 5), life: 0.12, t: 0 }); }
  // falling petals: 'marigold', 'shiuli', 'rose', 'leaf'
  petals(p, n = 20, kind = 'marigold', spread = 0.6) { const C = PETALS[kind] || PETALS.marigold; for (let i = 0; i < n; i++) { const f = R(), v = onBall(0.7); this.add({ t: 4, x: p[0] + rs() * spread, y: p[1] + R() * 0.3, z: p[2] + rs() * spread, vx: v[0], vy: 0.4 + v[1] * 0.5, vz: v[2], s: 0.022 + 0.014 * R(), life: 3 + 2.5 * R(), g: 1.3, dr: 1.9, c: C[0].map((a, j) => a + (C[1][j] - a) * f), a: 1, w: kind === 'shiuli' ? 1 : kind === 'leaf' ? 2 : 0, fl: o0(p) }); } }
  // shell in the sky. o: {col:[r,g,b], size metres, kind:'peony'|'willow'|'ring'|'palm', from:[x,y,z] adds a rising trail}
  firework(p, o = {}) {
    const col = o.col || FIRE[Math.floor(R() * FIRE.length)], size = o.size || 34 + 30 * R(), kind = o.kind || ['peony', 'peony', 'willow', 'ring', 'palm'][Math.floor(R() * 5)]; const go = () => {
      const n = kind === 'palm' ? 26 : kind === 'ring' ? 44 : 92, two = R() < 0.45 ? FIRE[Math.floor(R() * FIRE.length)] : null, tilt = onBall(1), life = kind === 'willow' ? 2.9 : 1.7; for (let i = 0; i < n; i++) { let v = onBall(1); if (kind === 'ring') { const a = (i / n) * TAU, b = [tilt[2], 0, -tilt[0]], l = Math.hypot(b[0], b[2]) || 1, u = [b[0] / l, 0, b[2] / l], w = [tilt[1] * u[2], tilt[2] * u[0] - tilt[0] * u[2], -tilt[1] * u[0]]; v = [0, 1, 2].map((k) => u[k] * Math.cos(a) + w[k] * Math.sin(a)); } const s = size * (kind === 'willow' ? 1.0 : 1.5) * (0.90 + 0.14 * R()); this.add({ t: 2, x: p[0], y: p[1], z: p[2], vx: v[0] * s, vy: v[1] * s, vz: v[2] * s, s: size * 0.011, life: life * (0.75 + 0.4 * R()), g: kind === 'willow' ? 7 : 4.2, dr: 1.65, st: kind === 'willow' ? 26 : 13, c: kind === 'willow' ? [1.0, 0.70, 0.34] : two && i % 2 ? two : col, a: 13, tw: 1 }); }
      this.add({ t: 0, x: p[0], y: p[1], z: p[2], s: size * 0.7, gr: size * 2, life: 0.22, c: col, a: 1.6 }); this.add({ t: 0, x: p[0], y: p[1], z: p[2], s: size * 2.4, gr: size * 0.6, life: 1.5, c: col, a: 0.16 }); this.lights.push({ p: p.slice(), r: size * 6, c: col.map((q) => q * size * 90), life: 1.1, t: 0 }); if (this.onBoom) this.onBoom(p, size); };
    if (o.from) { const f = o.from, T = 1.5; this.add({ t: 2, x: f[0], y: f[1], z: f[2], vx: (p[0] - f[0]) / T, vy: (p[1] - f[1]) / T + 4, vz: (p[2] - f[2]) / T, s: 0.16, life: T, g: 5.2, dr: 0, st: 22, c: [1, 0.78, 0.5], a: 2.4 }); this.queue.push({ t: T, f: go }); } else go();
  }
  lantern(p, o = {}) { const L = { p: p.slice(), s: o.size || 0.42, t: 0, life: o.life || 100, k: R() * 9, vy: 0.9 + 0.5 * R() }; this.lanterns.push(L); return L; } // a phanush rises from p and drifts away
  bolt(a, b) { this.bolts.push({ a, b, t: 0, s: R() * 99 }); } // lightning from a to b
  shake(p, size, amt, life) { this.D.push({ p, s: size, a: amt, life, t: 0, seed: R() }); } // hot air over a stove or a tarred road: size metres, amt about 0.004

  // ------------------------------------------------------------------ inner workings
  add(q) { if (this.P.length >= this.max) return; q.vx ||= 0; q.vy ||= 0; q.vz ||= 0; q.gr ||= 0; q.g ||= 0; q.dr ??= 0; q.st ||= 0; q.w ||= 0; q.c ||= [1, 1, 1]; q.rot = R() * TAU; q.vr = rs() * (q.t === 4 ? 5 : 0.7); q.age = 0; q.sd = R(); this.P.push(q); }
  one(K, p, o) { const z = o.size || 1, sp = (o.spread ?? K.sp) * z, v = o.v || [0, 0, 0], c = o.col || K.col; this.add({ t: K.t, x: p[0] + rs() * sp * 0.3, y: p[1] + rs() * sp * 0.15, z: p[2] + rs() * sp * 0.3, vx: K.v[0] + v[0] + rs() * sp, vy: K.v[1] * z + v[1] + rs() * sp * 0.5, vz: K.v[2] + v[2] + rs() * sp, s: (K.s[0] + (K.s[1] - K.s[0]) * R()) * z, gr: K.gr * z, life: K.life[0] + (K.life[1] - K.life[0]) * R(), g: K.g, dr: K.dr, c, a: K.a * (o.a ?? 1), wd: 1 }); }

  update(dt, env, cam) {
    this.t += dt; const wind = env.wind ?? 0.3, wx = 0.5 + wind * 2.6, wz = 0.3 + wind * 1.5, c = cam.p; this.env = env; this.blown[0] += wx * dt; this.blown[1] += wz * dt; this.blown[2] = this.t;
    for (const h of this.src) { if (!h.on || h.dead || Math.hypot(h.p[0] - c[0], h.p[2] - c[2]) > (h.o.far || 70)) continue; h.acc += dt * h.rate; for (let k = 0; h.acc >= 1 && k < 6; k++) { h.acc -= 1; this.one(h.K, h.p, h.o); } h.acc = Math.min(h.acc, 1); } if (this.src.some((h) => h.dead)) this.src = this.src.filter((h) => !h.dead);
    let n = 0; const P = this.P; for (let i = 0; i < P.length; i++) { const q = P[i]; q.age += dt; if (q.age >= q.life) continue; const e = Math.exp(-q.dr * dt); if (q.wd) { q.vx += (wx * 0.35 - q.vx) * (1 - e) * 0.8; q.vz += (wz * 0.35 - q.vz) * (1 - e) * 0.8; q.vy *= Math.exp(-q.dr * 0.35 * dt); } else { q.vx *= e; q.vy *= e; q.vz *= e; if (q.t === 4) { q.vx += Math.sin(q.age * 4 + q.sd * 9) * dt * 1.6 + wx * dt * 0.3; q.vz += Math.cos(q.age * 3.4 + q.sd * 7) * dt * 1.6; } } q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.fl !== undefined && q.y < q.fl) { q.y = q.fl; q.vx = q.vz = 0; q.vy = 0; if (q.t === 3) continue; q.vr = 0; } q.s += q.gr * dt; q.rot += q.vr * dt; P[n++] = q; } P.length = n;
    const run = (L) => { let j = 0; for (const b of L) { b.t += dt; if (b.t < b.life) L[j++] = b; } L.length = j; }; run(this.D); run(this.lights); run(this.lanterns); for (const L of this.lanterns) { L.p[0] += dt * (wx * 0.8 + 0.3 * Math.sin(L.t * 0.4 + L.k)); L.p[1] += dt * L.vy; L.p[2] += dt * (wz * 0.8 + 0.3 * Math.cos(L.t * 0.33 + L.k)); } let j = 0; for (const b of this.bolts) { b.t += dt; if (b.t < 0.34) this.bolts[j++] = b; } this.bolts.length = j; for (const q of this.queue) q.t -= dt; if (this.queue.length && this.queue.some((q) => q.t <= 0)) { const due = this.queue.filter((q) => q.t <= 0); this.queue = this.queue.filter((q) => q.t > 0); for (const q of due) q.f(); }
    this.auto(dt, env, cam);
  }
  // what the calendar and the weather put into the air by themselves
  auto(dt, env, cam) {
    const h = env.hour, d = env.day | 0, c = cam.p, dry = 1 - sat(env.rain * 4), el = env.sunEl ?? 30, day = smooth(-2, 6, el), wind = env.wind ?? 0.3;
    this.kMote = (this.motes ?? (0.28 + 0.5 * smooth(35, 8, el) * day + 0.4 * smooth(0.00012, 0.00026, env.haze || 0))) * dry * (1 - 0.6 * sat(env.wet || 0)); this.kSeed = (this.seeds ?? 0.35 + 0.5 * wind) * dry; this.kShiuli = smooth(4, 5, h) * (1 - smooth(7.2, 8.6, h)) * (d < 40 ? 1 : 0.3); this.kHeat = this.heat ?? smooth(38, 58, el) * dry * (1 - sat(env.wet || 0)) * (1 - 0.8 * smooth(0.5, 0.85, env.cloud || 0)); this.kKite = this.kites ?? (d >= 3 && d <= 6 ? [0.35, 1, 0.5, 0.4][d - 3] : 0.10) * dry * smooth(7, 9, h) * (1 - smooth(17.6, 18.2, h));
    // lightning: a drawn stroke for every second flash or so
    if (env.flash > 0.95 && this.flash < 0.5 && !(env.under > 0.5) && R() < 0.6) { const a = R() * TAU, D = 2600 + 5200 * R(), x = c[0] + Math.sin(a) * D, z = c[2] + Math.cos(a) * D; this.bolt([x, 1050, z], [x + rs() * 500, 10, z + rs() * 500]); } this.flash = env.flash;
    // Kali Puja and Diwali
    const eve = smooth(18.2, 19.4, h) * (1 - smooth(23, 24, h)); const fire = this.fireworks ?? (d === 55 ? 1 : d === 56 ? 0.8 : d === 54 || d === 57 ? 0.25 : 0) * eve * dry, lan = this.lanternsUp ?? (d === 55 ? 0.8 : d === 56 ? 0.35 : 0) * eve * dry;
    if (fire > 0.01 && (this.nextFire -= dt * fire) < 0) { this.nextFire = 0.35 + 1.5 * R(); const a = Math.atan2(cam.f[0], cam.f[2]) + rs() * 1.5, D = 160 + 900 * R() * R(), x = c[0] + Math.sin(a) * D, z = c[2] + Math.cos(a) * D, y = 70 + 90 * R(); this.firework([x, y, z], { from: [x + rs() * 14, 10, z + rs() * 14] }); }
    if (lan > 0.01 && this.lanterns.length < 46 && (this.nextLan -= dt * lan) < 0) { this.nextLan = 0.5 + 2.2 * R(); const a = Math.atan2(cam.f[0], cam.f[2]) + rs() * 1.7, D = 30 + 420 * R(); this.lantern([c[0] + Math.sin(a) * D, 14 + 70 * R(), c[2] + Math.cos(a) * D]); }
    // shooting stars on clear nights, one or two in a waking hour of play
    const Rr = this.r; if (Rr && Rr.palette) { if (Rr.meteor) { Rr.meteor[3] += dt / 1.1; if (Rr.meteor[3] >= 1) Rr.meteor = null; } else if (Rr.palette.num('stars') > 0.4 && (env.cloud || 0) < 0.5 && R() < dt / (this.meteorEvery || 420)) this.star(cam); }
  }
  star(cam) { const a = Math.atan2(cam.f[0], cam.f[2]) + rs() * 0.5, e = 0.45 + 0.4 * R(); this.r.meteor = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e), 0.001]; }
  // light thrown by sparks, shells and lanterns; the renderer calls this with the other lamps
  lamps(r) { const c = r.camP; for (const l of this.lights) { const f = (1 - l.t / l.life) ** 2; r.addLamp(...l.p, l.r, l.c[0] * f, l.c[1] * f, l.c[2] * f); } for (const L of this.lanterns) if (Math.hypot(L.p[0] - c[0], L.p[1] - c[1], L.p[2] - c[2]) < 60) r.addLamp(...L.p, 7, 3.4, 1.7, 0.6); }

  // the ten lamps that matter most here, so that rain, steam and insects light up beside them
  pickLamps(r) {
    const d = r.lampData, c = r.camP, L = []; for (let i = 0; i < r.lampN; i++) { const o = i * 12, x = d[o] - c[0], y = d[o + 1] - c[1], z = d[o + 2] - c[2], D = Math.hypot(x, y, z); if (D > d[o + 3] + 26) continue; L.push([(d[o + 4] + d[o + 5] + d[o + 6]) / (D * D + 30), x, y, z, o]); } L.sort((a, b) => b[0] - a[0]); this.lp.fill(0); this.lc.fill(0);
    for (let i = 0; i < Math.min(10, L.length); i++) { const q = L[i], o = q[4]; this.lp.set([q[1], q[2], q[3], d[o + 3]], i * 4); this.lc.set([d[o + 4], d[o + 5], d[o + 6], d[o + 11]], i * 4); }
  }

  // ctx: {cam, env, depth, g1, shadow, height, hgt, out:[w,h]} ; draws over the finished picture before glow and grading
  draw(r, ctx) {
    const { cam, env, depth } = ctx, c = cam.p, S = this.spr, B = this.rib; this.r = r; S.n = B.n = 0; this.pickLamps(r); const U = { tDepth: depth, tG1: ctx.g1, tShadow: ctx.shadow, tHeight: ctx.height, uHgt: ctx.hgt, uPx: [1 / ctx.out[0], 1 / ctx.out[1]], uLP: this.lp, uLC: this.lc, uAir: this.blown }; const rain = env.rain * this.rainK, open = !r.under;
    for (const q of this.P) { const f = q.age / q.life; let a = q.a; if (q.t === 1) a *= Math.min(1, q.age / (q.life * 0.14)) * (1 - f) * (1 - 0.35 * f); else if (q.t === 2) a *= (1 - f) * (q.tw && f > 0.55 ? 0.35 + 0.9 * R() : 1); else if (q.t === 4) a *= Math.min(1, (q.life - q.age) * 1.5); else a *= 1 - f; S.put(q.x, q.y, q.z, q.s, q.vx, q.vy, q.vz, q.rot, q.c[0], q.c[1], q.c[2], a, q.t, q.t === 4 ? q.w : f, q.st, q.sd); }
    for (const L of this.lanterns) S.put(...L.p, L.s, 0, 1, 0, 0, 1, 0.62, 0.24, Math.min(1, L.t * 0.7) * Math.min(1, (L.life - L.t) * 0.2), 7, L.k, 0, 0);
    if (this.kKite > 0.02 && open) this.drawKites(c, S, B, this.kKite, env); for (const b of this.bolts) this.drawBolt(b, B, c); if (this.extra) this.extra(S, B, ctx);
    state.depth(false, false); state.cull(null); state.blend('premul');
    if (this.kSeed > 0.02 && open) { this.pDrift.use({ ...U, uDrift: [this.kSeed * 60 + this.kShiuli * 60, this.kShiuli, smooth(60, 40, env.day | 0), 0] }); gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 140); }
    if (rain > 0.02 && open) { this.pVeil.use({ ...U, uRain: rain }); fullscreen(); }
    if (B.n) { this.pR.use(U); B.flush(); } if (S.n) { this.pS.use(U); S.flush(); }
    if (this.kMote > 0.02) { this.pMote.use({ ...U, uMote: this.kMote }); gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 900); }
    if (rain > 0.02) { const n = Math.round(600 + 4800 * rain); this.pSplash.use({ ...U, uRain: rain, uGround: ctx.ground ?? 0 }); gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(900 * Math.min(1, rain * 1.3))); this.pRain.use({ ...U, uRain: rain }); gl.bindVertexArray(this.none); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    state.blend(null);
  }
  // paper kites over the roofs, each on its own patch of sky with its string running down to a roof
  drawKites(c, S, B, k, env) {
    const G = 130, ix = Math.floor(c[0] / G), iz = Math.floor(c[2] / G), t = this.t, w = 0.6 + (env.wind ?? 0.3); for (let i = ix - 3; i <= ix + 3; i++) for (let j = iz - 3; j <= iz + 3; j++) for (let m = 0; m < 2; m++) {
      if (hash(i, j, 3 + m) > k * 0.75) continue; const h = hash(i, j, 11 + m), g = hash(i, j, 17 + m), x0 = (i + 0.2 + 0.6 * h) * G, z0 = (j + 0.2 + 0.6 * g) * G, y0 = 11 + 5 * h, p = t * (0.35 + 0.3 * g) + h * 60; const dive = Math.sin(p * 1.7) * Math.sin(p * 0.61 + 2); const x = x0 + 46 * w + 16 * Math.sin(p) + 7 * Math.sin(p * 2.7), y = 48 + 46 * g + 11 * Math.sin(p * 0.8 + 1) + 13 * dive, z = z0 + 26 * w + 16 * Math.cos(p * 0.9) + 6 * Math.cos(p * 2.2); if (Math.hypot(x - c[0], z - c[2]) > 440) continue;
      const col = KITE[Math.floor(hash(i, j, 23 + m) * 6.99)], lean = 0.9 * Math.cos(p) + 1.3 * dive; S.put(x, y, z, 0.74, 0, 1, 0, lean, col[0], col[1], col[2], 1, 8, h, 0, g); let q = [x, y, z]; for (let s = 1; s <= 4; s++) { const f = s / 4, sag = -9 * f * (1 - f) * 2; const e = [x + (x0 - x) * f, y + (y0 - y) * f + sag, z + (z0 - z) * f]; B.put(...q, 0.004, ...e, 0.004, 0.95, 0.95, 0.98, 0.34, 3, 0, 0, 0); q = e; } }
  }
  drawBolt(b, B) {
    const life = b.t / 0.34, a = (b.t < 0.05 || (b.t > 0.1 && b.t < 0.16) ? 1 : 0.45) * (1 - life); let r = b.s; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 - 0.5; }; const go = (p, e, n, w, k) => { let q = p; for (let i = 1; i <= n; i++) { const f = i / n, L = Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) / n; const u = i === n ? e : [p[0] + (e[0] - p[0]) * f + rnd() * L * 1.1, p[1] + (e[1] - p[1]) * f + rnd() * L * 0.5, p[2] + (e[2] - p[2]) * f + rnd() * L * 1.1]; B.put(...q, w, ...u, w * 0.94, 0.80, 0.86, 1.0, 7 * a * k, 1, 0, 0, 0); if (k > 0.9 && n > 9 && rnd() > 0.30) go(u, [u[0] + rnd() * 900, u[1] - 120 - 330 * (rnd() + 0.5), u[2] + rnd() * 900], 5, w * 0.45, 0.45); q = u; } }; go(b.a, b.b, 14, 5.5, 1);
  }
  // bending of the picture: hot air over the road, stoves, drops on the lens (photo mode sets lens)
  distort(r, ctx, tgt) {
    const X = this.dis; X.n = 0; for (const d of this.D) { const f = d.t / Math.max(d.life, 1e-3); X.put(...d.p, d.s, 0, 1, 0, d.seed * 6, 0, 0, 0, d.a * (1 - f), 0, f, 0, 0); } for (const h of this.src) if (h.o.heat && h.on && !h.dead) X.put(h.p[0], h.p[1] + 0.35, h.p[2], 0.55, 0, 1, 0, 1, 0, 0, 0, 0.004 * h.o.heat, 0, 0, 0, 0);
    bindTarget(tgt); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const heat = r.under ? 0 : this.kHeat || 0, lens = this.lens * sat(ctx.env.rain * 3 + this.lens * 0.4); if (heat < 0.02 && lens < 0.02 && !X.n) return; state.depth(false, false); state.cull(null); state.blend('add');
    if (heat > 0.02 || lens > 0.02) { this.pShim.use({ tDepth: ctx.depth, uK: [heat, lens, 0, 0] }); fullscreen(); } if (X.n) { this.pD.use({ tDepth: ctx.depth }); X.flush(); } state.blend(null);
  }
}
const o0 = (p) => Math.min(p[1], 0) + 0.015; // petals come to rest on the street
export { KINDS as AIR_KINDS };
