// Building shaders: painted walls, windows, shutters, roofs. They write the shared G-buffer.
import { FRAME, UTIL, GOUT } from '../glsl/common.js';

import { PAL, TRM } from '../street/palette.js';

export const IH = `uint ih(uint a,uint b){uint h=a*1664525u+b*1013904223u+12345u;h=(h^(h>>15))*0x2c1b3c6du;h=(h^(h>>12))*0x297a2d39u;return h^(h>>15);}
float ihf(uint a,uint b){return float(ih(a,b)>>8)/16777216.;}`;

// ------------------------------------------------------------------ buildings
export const BLD_VS = FRAME + `layout(location=0) in ivec4 aP;layout(location=1) in uvec4 aA;layout(location=2) in uvec2 aS;layout(location=3) in vec2 aN;uniform vec3 uOff;uniform float uSink;uniform highp ivec2 uNearM;
out vec3 vP;out vec2 vC;flat out uvec4 vA;flat out uvec2 vS;out vec2 vN;
// uNearM: one bit per 64 m block of the tile. Walls of marked blocks are drawn in full detail by src/street instead.
void main(){vec3 p=vec3(aP.xyz)/32.;p.y-=uSink;vP=p+uOff;int tg=int(aP.w),ch=tg&63;bool hide=tg>63&&(ch<32?((uNearM.x>>ch)&1):((uNearM.y>>(ch-32))&1))!=0;vC=vec2(aA.xy);vA=uvec4(aA.z,aA.w&15u,(aA.w>>4)&3u,aA.w>>6);vS=aS;vN=aN;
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
export const DEPTH_HEAD = `uniform mat4 uLVP;
#ifdef CLIP01
#define NEARZ 0.
#else
#define NEARZ -gl_Position.w
#endif
`;
export const DEPTH_FS = FRAME + `#ifdef HEIGHTP
in vec3 vP;out vec4 o;void main(){o=vec4(max(vP.y+uCam.y,0.),0,0,1);}
#else
void main(){}
#endif`;

const lin = (h) => 'vec3(' + [16, 8, 0].map((k) => (((h >> k & 255) / 255) ** 2).toFixed(3)).join() + ')';
const GPAL = `const vec3 PAL[30]=vec3[30](${PAL.map(lin).join()});\nconst vec3 TRM[8]=vec3[8](${TRM.map(lin).join()});`;
// damp, soot and algae: streaks from the roof line, stains at the foot, broad mottling. Needs tM0.
export const WEAR = `vec3 wearOf(vec3 al,float along,float y,float nfl,int st,int kd,float r1,float r2,float age,float k){
  float g1=texture(tM0,vec3(along/11.+r1*9.,y/38.,14.),TB).r,g3=texture(tM0,vec3(along/29.+.3,y/23.,12.),TB).r;
  float wear=st==4||st==5?.18:st==3?.45:st==6?.55:.85;wear*=(.35+.8*age)*k;float top=nfl*3.2-y;float sk=smoothstep(.44,.32,g1)*exp(-max(top,0.)/5.)+smoothstep(.38,.27,g1)*.30;if(kd==2)sk=max(sk,smoothstep(.55,.35,g1)*.8);float ft=exp(-max(y,0.)/.7)*.5;
  al*=mix(vec3(1.),vec3(.44,.45,.46),sat(sk*wear));al*=mix(vec3(1.),vec3(.58,.58,.48),ft*wear);al*=.84+.34*g3;return mix(al,al*vec3(1.05,1.,.90),.4*age);}`;
export const BLD_FS = FRAME + UTIL + GOUT + IH + `
in vec3 vP;in vec2 vC;flat in uvec4 vA;flat in uvec2 vS;in vec2 vN;
uniform sampler2DArray tF0,tF1,tF2,tM0,tM1;uniform sampler2D tSign;uniform float uFade;
${GPAL}
${WEAR}
void main(){
#ifdef FADE
  if(fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034)>uFade)discard;
#endif
  vec3 wp=vP+uCam.xyz;int st=int(vA.y),fc=int(vA.z),kd=int(vA.w);uint sa=vS.x,sb=vS.y;uint sd=sa*256u+sb;float r1=float(sa)/255.,r2=float(sb)/255.;float r3=ihf(sd,91u),r4=ihf(sd,92u),age=ihf(sd,93u);float dist=length(vP);
  if(kd==1){ // roofs
    int rk=int(vC.y+.5);float an=vC.x/255.*1.5707963;vec2 q=mat2(cos(an),-sin(an),sin(an),cos(an))*wp.xz+vec2(r1,r2)*37.;int L;vec3 t=vec3(1);
    if(rk==1){L=11;t=r3<.30?vec3(.92):r3<.5?vec3(.42,.62,.82):r3<.65?vec3(.52,.72,.56):r3<.8?vec3(.86,.48,.36):vec3(.74,.72,.68);}
    else if(rk==2){L=r3<.42?16:r3<.8?11:12;t=vec3(.95);}
    else{L=st==5||st==6||st==4?(r3<.6?12:15):r3<.40?12:r3<.62?14:r3<.80?13:15;t=vec3(.80+.42*r4);t*=mix(vec3(1.03,1.,.95),vec3(.96,1.,1.03),r1);if(r2>.965)t*=vec3(.55,.85,.70)*1.2;}
    float sc=rk==1?3.:rk==2?2.4:9.;vec4 a=texture(tM0,vec3(q/sc,float(L)),TB),b=texture(tM1,vec3(q/sc,float(L)),TB);vec3 al=a.rgb*a.rgb*t;
    vec4 g=texture(tM0,vec3(q/47.+r1,12.),TB);al*=.62+.85*g.r;vec3 N0=vec3(vN.x,sqrt(max(0.,1.-dot(vN,vN))),vN.y);float nf=1.-smoothstep(40.,260.,dist);vec2 n2=(b.xy*2.-1.)*nf;mat2 Ri=mat2(cos(an),sin(an),-sin(an),cos(an));n2=Ri*n2;vec3 N=normalize(N0+vec3(n2.x,0.,n2.y)*.8);
    float ro=b.z;float wet=uWeather.x;float pu=smoothstep(.50,.62,g.r)*wet;al*=mix(1.,.55,wet);ro=mix(ro,mix(.42,.06,pu),wet);N=normalize(mix(N,N0,pu));putSurf(al,N,ro,b.w*.6,mix(1.,a.a,nf),0.,0.,0.,vec2(100.));return;}
  vec3 N=normalize(vec3(vN.x,0.,vN.y)+vec3(0,1e-5,0));if(dot(vN,vN)<.2)N=vec3(0,1,0);vec3 T=vec3(-N.z,0.,N.x);float along=dot(wp,T);
  uint ib=uint(max(floor(vC.x),0.)),jf=uint(max(floor(vC.y),0.));int nfl=int(vA.x);uint hc=ih(sd,ib*7u+3u),hw=ih(sd+ib*131u,jf*17u+5u);int role=3;
  if(kd==2)role=8;
  else if(jf==0u){float r=float(hc&255u)/255.;if(fc==2){float op=uMisc.z;role=r<.82?(op>8.6+r*3.&&op<19.8+fract(r*17.)*2.5?1:0):2;}else if(fc==1)role=r<.14?0:r<.22?1:r<.42?2:st==5?3:((hc>>8)&3u)==0u?9:((hc>>8)&3u)==1u?3:4;else role=r<.13?2:r<.70?4:8;if(st==7)role=fc>0?(r<.5?0:2):8;if(st==8)role=r<.4?2:r<.8?3:5;}
  else{float r=float(hc&255u)/255.;uint nb=ib;
    if(st==4){uint k=(ib+sa)%5u;role=k==0u?6:k==1u?3:k==2u?4:k==3u?9:7;if(fc==0&&r<.18)role=8;}
    else if(st==5){role=r<.1&&r1>.5?8:3+int(hw%3u);if(r1>.72)role=(sb&1u)==0u?6:7;}
    else if(st==6){role=r1<.25?3:r1<.5?4:r1<.75?5:6;if(r<.06)role=9;if(fc==0&&r>.8)role=8;}
    else if(st==7)role=r<.6?3:8;else if(st==8)role=r<.6?3:r<.8?4:8;
    else{float bp=fc>0?.30:.12;if(r<bp)role=(sa&1u)==0u?6:7;else if(r<bp+(fc>0?.10:.34))role=8;else{role=3+int((hw>>5)%3u);if(((hw>>9)&15u)<3u)role=9;}}}
  vec2 uv=fract(vC);if((hc&64u)!=0u&&jf>0u)uv.x=1.-uv.x;float ly=float(st*10+role);vec2 dx=dFdx(vC)*.68,dy=dFdy(vC)*.68;
  vec4 a,b,c;
  if(kd==2){vec2 q=vec2(along,wp.y)/4.;a=texture(tM0,vec3(q,1.),TB);b=texture(tM1,vec3(q,1.),TB);a.a=st==9||st==5?.0:1.;if(st==9){q=vec2(along,wp.y)/2.4;a=texture(tM0,vec3(q,3.),TB);a.a=0.;}c=vec4(0);b.w=1.;}
  else{
#ifdef RELIEF
    // shallow relief: slide the lookup along the view ray so frames and ledges have depth up close
    if(dist<70.){vec3 Vd=normalize(vP);float vn=max(-dot(Vd,N),.18);vec2 k=vec2(dot(Vd,T)*((hc&64u)!=0u&&jf>0u?-1.:1.),Vd.y)/vn/3.2;float fd=1.-smoothstep(35.,70.,dist);vec2 st0=k*.30*fd/7.;vec2 u=uv+k*.02;float hh=.05;for(int i=0;i<7;i++){float h=textureGrad(tF2,vec3(clamp(u,.004,.996),ly),dx,dy).a*1.45-1.;if(h>hh)break;u+=st0;hh-=.30/7.;}uv=clamp(u,.004,.996);}
#endif
    a=textureGrad(tF0,vec3(uv,ly),dx,dy);b=textureGrad(tF1,vec3(uv,ly),dx,dy);c=textureGrad(tF2,vec3(uv,ly),dx,dy);if((hc&64u)!=0u&&jf>0u)b.x=1.-b.x;}
  // painted shop signs, read left to right from the street
  if(kd==0&&jf==0u&&role<=1&&fc==2&&st!=5&&st!=7&&st!=8){vec2 q=vec2(1.-(uv.x-.03)/.94,(uv.y*3.2-2.57)/.47);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){uint k=ih(sd+ib*97u,71u)%40u;vec2 t=vec2(float(k%4u),float(k/4u));vec2 su=(t+vec2(q.x,1.-q.y)*vec2(.985,.96)+vec2(.0075,.02))/vec2(4.,10.);vec4 g=textureGrad(tSign,su,vec2(-dx.x,-dx.y*6.8)*.25*vec2(1.06,.1),vec2(-dy.x,-dy.y*6.8)*.25*vec2(1.06,.1));a=vec4(sqrt(g.rgb),0.);c.r=0.;c.b=max(c.b,.5);b.z=.5;}}
  vec3 base=a.rgb*a.rgb;vec3 wall=PAL[int(sa)%30];if(st==1)wall=mix(vec3(.70,.60,.42),mix(vec3(.74,.70,.60),vec3(.47,.27,.21),step(.72,r2)),r3);else if(st==4)wall=mix(vec3(.76,.72,.65),PAL[10+int(sa)%20],.42);else if(st==6)wall=mix(vec3(.62,.60,.55),PAL[10+int(sb)%20],.35);else if(st==0)wall=mix(wall,PAL[int(sb)%10],.5)*.92;else if(st==9)wall=vec3(.76,.70,.58);
  if(st==3&&jf>0u&&((sb>>3)&3u)==0u){float bd=step(.5,fract(float(jf)*.5));wall=mix(wall,PAL[(int(sa)+7)%30],bd*.0+step(.80,ihf(sd,ib+400u))*.8);}
  vec3 trim=TRM[int(sb)%8];if(st==5)trim=mix(vec3(.55,.75,.85),mix(vec3(.45,.62,.55),vec3(.70,.62,.50),step(.6,r1)),step(.4,r2));vec3 al=mix(base,base*wall*1.12,a.a);al=mix(al,base*trim*1.5,c.r*(1.-c.g*.5));
  // damp, soot and algae: streaks from the roof line, stains at the foot, broad mottling
  al=wearOf(al,along,wp.y,float(nfl),st,kd,r1,r2,age,1.);
  float nf=1.-smoothstep(60.,320.,dist);vec3 n3=vec3((b.xy*2.-1.)*nf*1.15,1.);vec3 Nn=normalize(T*n3.x+vec3(0,1,0)*n3.y+N*sqrt(max(.05,1.-min(dot(n3.xy,n3.xy),.95))));if(N.y>.5)Nn=N;
  float ro=b.z,ao=mix(1.,b.w,.9),me=0.,em=0.;if(c.g>.02){float q=ihf(sd+ib*31u,jf+7u);ro=mix(ro,.045+.06*q,c.g);vec2 wob=(vec2(ihf(sd+ib,jf*3u),ihf(sd+ib,jf*3u+1u))-.5)*.022*c.g;Nn=normalize(Nn+T*wob.x+vec3(0,wob.y,0));if(st==5)al*=mix(vec3(1.),trim*1.4,c.g);}
  if(st==5&&c.g<.3)me=.5;
  // lit rooms after dark; shops stay lit longer
  float hr=uMisc.z;float ev=uMisc.w;float dim=hr<5.?.16:hr<8.?.3:hr>22.?.45:.72;float pr=jf==0u&&fc==2?.92:st==5||st==6?.42:dim*.62;float on=step(ihf(sd+ib*53u,jf*29u+11u),pr);float lt=c.b*max(on*ev,jf==0u&&role==1?.22:0.);
  if(lt>.01){float t=ihf(sd+ib*7u,jf*3u+77u);vec3 lc=t<.55?vec3(1.,.70,.38):t<.9?vec3(.92,.96,1.):vec3(.55,.75,1.);if(jf==0u&&fc==2)lc=mix(lc,vec3(1.,.95,.85),.5);float room=.30+.70*smoothstep(.1,.85,fract(vC.y));if(st==5||st==6){float q=hash12(floor(vec2(vC.x*3.,vC.y))+float(sd%97u));room*=.35+.65*q;room*=.75+.6*smoothstep(.12,.05,abs(fract(vC.y)-.86));}vec3 src=role<=1&&jf==0u?base*2.2+.05:vec3(.8);al=mix(al,lc*src*room,min(1.,lt*3.));em=lt*(jf==0u?1.5:.62)*(.30+.95*ihf(sd+ib*17u,jf+3u));}
  if(fc>0&&ev>.01&&lt<.01){float gl=exp(-max(wp.y-2.5,0.)/5.5)*(.55+.45*sin(along*.21+r1*9.));em=max(em,.052*gl*ev*smoothstep(60.,190.,dist)*(fc==2?1.4:.7));}
  float wet=uWeather.x;al*=mix(1.,.70,wet*(1.-c.g));ro=mix(ro,min(ro,.45),wet);
  putSurf(al,Nn,ro,me,ao,em,0.,0.,vec2(100.));}`;

