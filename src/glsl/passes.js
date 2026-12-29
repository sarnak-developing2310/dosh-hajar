// Full-screen passes: ambient occlusion, reflections, lighting, temporal AA, bloom, grading.
import { FRAME, UTIL, VIEW, SKYLOOK, SHADOW, BRDF, CLOUDSHADOW, SHLOOK, ROOMS } from './common.js';
import { SKYPAINT } from '../render/sky.js';

// Occlusion from the true horizon round each point (contact and street canyon in one), the colour that nearby lit things
// throw onto it (from the last picture), and how far away the thing is that shades it, which sets how soft that shadow is.
export const AO_FS = FRAME + UTIL + VIEW + SHADOW + `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 gi;uniform sampler2D tDepth,tG1,tHist;uniform highp sampler2DArray tShadowZ;uniform float uGi;
#ifndef SL
#define SL 2
#define ST 4
#endif
float penumbra(vec3 P,vec3 N,float nz){if(uSunCol.w>.9||dot(N,uSun.xyz)<-.3)return .05;
  for(int i=0;i<3;i++){vec3 s=(uShadowMat[i]*vec4(P+N*uCascade[i]*.0016,1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)>.48||s.z>=1.||s.z<=0.)continue;
    float un=length(vec3(uShadowMat[i][0][2],uShadowMat[i][1][2],uShadowMat[i][2][2])),R=(i==0?.34:i==1?.9:5.)*.5/uCascade[i],b=0.,w=0.;float a=nz*6.2831853,c=cos(a),n=sin(a);mat2 M=mat2(c,n,-n,c);
    for(int k=0;k<7;k++){float z=textureLod(tShadowZ,vec3(s.xy+M*VOG[k+k/2]*R,float(i)),0.).r;if(z<s.z-.05*un){b+=s.z-z;w+=1.;}}
    return w<.5?.04:clamp(b/w/un*.021,.03,.75);}
  return .3;}
void main(){float d=textureLod(tDepth,vUv,0.).r;gi=vec4(0);if(d<=0.){o=vec4(1,6e4,0,1);return;}vec3 P=posAt(vUv,d);vec3 N=octDec(textureLod(tG1,vUv,0.).xy);float z=viewZ(d),nz=noiseT(gl_FragCoord.xy),nb=fract(nz*5.17+.31);float pen=penumbra(P,N,nz);
  if(z>420.){o=vec4(1,min(z,6e4),pen,1);return;}
  vec3 V=-normalize(P);P+=V*z*.0012;vec3 rx=vec3(uView[0][0],uView[1][0],uView[2][0]),uy=vec3(uView[0][1],uView[1][1],uView[2][1]);float R=min(7.+z*.05,16.),k=.5*uRes.y/(z*uProjInfo.z),px=clamp(R*k,5.,uRes.y*.26),vis=0.;vec3 G=vec3(0);
  for(int s=0;s<SL;s++){float ph=(float(s)+nz)*PI/float(SL);vec2 om=vec2(cos(ph),sin(ph));vec3 D=rx*om.x+uy*om.y;vec3 oD=D-V*dot(D,V);vec3 ax=normalize(cross(D,V));vec3 pN=N-ax*dot(N,ax);float pl=max(length(pN),1e-4);float cn=clamp(dot(pN,V)/pl,-1.,1.);float n=(dot(oD,pN)<0.?-1.:1.)*acos(cn);float hz[2];
    for(int q=0;q<2;q++){float sd=q==0?-1.:1.;float lo=cos(n+sd*PI*.5),h=lo;
      for(int t=0;t<ST;t++){float f=(float(t)+nb)/float(ST);f=f*f*.985+.015;vec2 u=vUv+om*sd*f*px*uRes.zw;if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))break;float dq=textureLod(tDepth,u,0.).r;if(dq<=0.)continue;vec3 Q=posAt(u,dq),v=Q-P;float l=length(v);if(l<1e-4)continue;v/=l;float w=sat(1.15-l/R);float hc=mix(lo,dot(v,V),w*w*(3.-2.*w));
        if(hc>h){if(uGi>.5){float nl=dot(N,v);if(nl>.02){vec4 pq=uPrevViewProj*vec4(Q,1.);vec3 c=textureLod(tHist,pq.xy/pq.w*.5+.5,2.).rgb;c=min(c,vec3(2.6)/P_A.x);G+=c*(acos(clamp(h,-1.,1.))-acos(clamp(hc,-1.,1.)))*nl*step(0.,dot(octDec(textureLod(tG1,u,0.).xy),-v)+.15);}}h=hc;}}
      hz[q]=acos(clamp(h,-1.,1.));}
    float h0=n+max(-hz[0]-n,-PI*.5),h1=n+min(hz[1]-n,PI*.5);vis+=pl*.25*((cn+2.*h0*sin(n)-cos(2.*h0-n))+(cn+2.*h1*sin(n)-cos(2.*h1-n)));}
  vis=sat(vis/float(SL));vis=mix(vis,1.,smoothstep(150.,400.,z));gi=vec4(G/float(SL),1.);if(any(isnan(gi))||any(isinf(gi)))gi=vec4(0);if(isnan(vis))vis=1.;o=vec4(pow(vis,1.25),min(z,6e4),pen,1);}`;

export const AOBLUR_FS = FRAME + `in vec2 vUv;layout(location=0) out vec4 o;layout(location=1) out vec4 gi;uniform sampler2D tA,tB;uniform vec2 uDir;
void main(){vec4 c=texture(tA,vUv);vec3 b=texture(tB,vUv).rgb;vec2 s=c.rb;float w=1.;for(int i=1;i<=4;i++)for(int k=-1;k<2;k+=2){vec2 u=vUv+uDir*float(i*k)*1.25;vec4 q=texture(tA,u);float g=exp(-abs(q.g-c.g)/(c.g*.02+.05))*(1.-float(i)*.17);s+=q.rb*g;b+=texture(tB,u).rgb*g;w+=g;}o=vec4(s.x/w,c.g,s.y/w,1);gi=vec4(b/w,1);}`;

// Screen-space reflections at half size: depth is linear in screen space with this projection, so a straight walk is exact.
// Mirror direction only; REFBLUR then draws the result out into vertical strokes where the ground is rough.
export const SSR_FS = FRAME + UTIL + VIEW + `in vec2 vUv;out vec4 o;uniform sampler2D tDepth,tG1,tG0,tG2,tHist;uniform float uSteps;
void main(){o=vec4(0);ivec2 ip=ivec2(vUv*uRes.xy);float d=texelFetch(tDepth,ip,0).r;if(d<=0.)return;vec4 g=texelFetch(tG1,ip,0);float rough=g.z;int kind=int(g.w*3.+.5);if(rough>.46||kind==3||kind==1&&rough>.2)return;vec2 uv=(vec2(ip)+.5)*uRes.zw;
  vec3 P=posAt(uv,d),V=normalize(P),N=octDec(g.xy);vec2 xi=hash22(gl_FragCoord.xy+uProjInfo.w*7.13)-.5;if(kind==2){N=normalize(mix(vec3(0,1,0),N,.42));}else if(N.y>.7)N=normalize(mix(N,vec3(0,1,0),.55*(1.-smoothstep(3.,30.,length(P)))));
  vec3 R=normalize(reflect(V,N)+vec3(xi.x,0.,xi.y)*rough*.10);if(dot(R,N)<0.)R=reflect(V,N);
  float L=min(length(P)*3.+60.,2600.);vec3 fw=-vec3(uView[0][2],uView[1][2],uView[2][2]);float pw=dot(P,fw),rw=dot(R,fw);if(rw<0.)L=min(L,(pw-uProjInfo.x*1.5)/-rw);
  vec4 c1=uViewProj*vec4(P+R*L,1.);vec2 u0=uv,u1=c1.xy/c1.w*.5+.5;float d1=uProjInfo.x/c1.w;vec2 du=u1-u0;float tm=1.;for(int i=0;i<2;i++){if(u1[i]>1.)tm=min(tm,(1.-u0[i])/du[i]);if(u1[i]<0.)tm=min(tm,-u0[i]/du[i]);}
  float lp=length(du*tm*uRes.xy);if(lp<2.)return;float n=min(uSteps,lp*.5);float jt=noiseT(gl_FragCoord.xy+17.);float pt=0.;float hit=-1.;
  for(int i=0;i<64;i++){if(float(i)>=n)break;float f=(float(i)+.35+jt*.65)/n;float t=tm*f*mix(f,1.,.45);vec2 u=u0+du*t;float dr=mix(d,d1,t);float ds=textureLod(tDepth,u,0.).r;
    if(ds>dr*1.0005&&ds>0.){float zr=viewZ(dr),zs=viewZ(ds);float th=max((viewZ(mix(d,d1,pt))-zr)*-1.3,0.)+zr*.018+.35;if(zr-zs<th+4.*step(80.,zr)){hit=t;float a0=pt,b0=t;for(int k=0;k<5;k++){float m=(a0+b0)*.5;vec2 um=u0+du*m;if(textureLod(tDepth,um,0.).r>mix(d,d1,m))b0=m;else a0=m;}hit=b0;break;}}
    pt=t;}
  if(hit<0.)return;vec2 u=u0+du*hit;float dh=textureLod(tDepth,u,0.).r;if(dh<=0.)return;vec3 Q=posAt(u,dh);vec3 hn=octDec(textureLod(tG1,u,0.).xy);if(dot(hn,R)>.25)return;vec4 q=uPrevViewProj*vec4(Q,1.);vec2 pu=q.xy/q.w*.5+.5;if(any(lessThan(pu,vec2(.002)))||any(greaterThan(pu,vec2(.998))))return;
  vec2 e=smoothstep(vec2(0),vec2(.07),pu)*smoothstep(vec2(0),vec2(.07),1.-pu);float cf=e.x*e.y*(1.-smoothstep(.30,.46,rough));vec3 c=textureLod(tHist,pu,0.).rgb;c=min(c,vec3(14.)/P_A.x);o=vec4(c*cf,cf);}`;

// Reflections on wet ground are drawn out towards the viewer, like strokes of a wet brush
export const REFBLUR_FS = FRAME + UTIL + VIEW + `in vec2 vUv;out vec4 o;uniform sampler2D tA,tDepth,tG1;
void main(){ivec2 ip=ivec2(vUv*uRes.xy);float d=texelFetch(tDepth,ip,0).r;o=vec4(0);if(d<=0.)return;vec4 g=texelFetch(tG1,ip,0);if(g.z>.46)return;int kind=int(g.w*3.+.5);vec3 N=octDec(g.xy);float z=viewZ(d);vec2 px=1./vec2(textureSize(tA,0));
  float up=smoothstep(.55,.9,N.y);float r0=up*(kind==2?.012+.06*g.z:g.z*.17)*uRes.y*.5+.7,R=min(r0*7.,uRes.y*.17);float nz=noiseT(gl_FragCoord.xy)-.5;vec4 s=vec4(0);float w=0.;
  for(int i=-8;i<=8;i++){float t=(float(i)+nz)/8.;float f=sign(t)*t*t*R;float k=(abs(t)*2.*R/8.+.4)/(1.+f*f/(r0*r0));vec2 q=vUv+vec2(0.,f)*px;float wob=(vnoise(vec2(q.y*90.,vUv.x*14.))-.5)*g.z*5.*up;q.x+=wob*px.x;if(q.y<0.||q.y>1.)continue;float dq=textureLod(tDepth,q,0.).r;vec4 gq=textureLod(tG1,q,0.);if(dq<=0.||abs(gq.w-g.w)>.1||octDec(gq.xy).y<N.y-.3)continue;s+=texture(tA,q)*k;w+=k;}
  o=s/max(w,1e-3);}`;

// Lit air at quarter size (a): the sun marched through the shadow maps, thicker near the ground and in slow banks of dust.
// rgb hands on the light thrown between surfaces, softened once more.
export const SHAFT_FS = FRAME + UTIL + VIEW + SHADOW + CLOUDSHADOW + `in vec2 vUv;out vec4 o;uniform sampler2D tDepth,tGI;
#ifndef SN
#define SN 16
#endif
void main(){vec2 px=1.5/vec2(textureSize(tGI,0));vec3 g=(texture(tGI,vUv+px).rgb+texture(tGI,vUv-px).rgb+texture(tGI,vUv+vec2(px.x,-px.y)).rgb+texture(tGI,vUv+vec2(-px.x,px.y)).rgb)*.25;o=vec4(g,0.);if(uSunCol.w>.98||P_WATS.w<.01)return;
  float d=textureLod(tDepth,vUv,0.).r;vec3 r=viewRay(vUv);float rl=length(r);float z=d>0.?viewZ(d):1e6;float L=min(z*rl,260.);vec3 dir=r/rl;float nz=noiseT(gl_FragCoord.xy);float s=0.,w=0.;
  for(int i=0;i<SN;i++){float f=(float(i)+nz)/float(SN);float t=L*f*f;vec3 p=dir*t;float y=max(p.y+uCam.y,0.);float n=vnoise(vec2(dot(p.xz+uCam.xz,vec2(.7,.71)),dot(p.xz+uCam.xz,vec2(-.71,.7)))*.035+vec2(uCam.w*.02,y*.05));float k=f*exp(-t*.0055);w+=k;s+=sunTap(p)*k*(.45+.75*exp(-y/22.))*(.6+.8*n);}
  o.a=s/max(w,1e-3)*cloudShadow(dir*min(L,120.)+uCam.xyz);}`;

// The cel ramp for characters, the same rules as src/people/shade.js
const CEL = `
vec3 celTint(vec3 alb,float aux){float l=dot(alb,vec3(.3,.59,.11));vec3 s=max(mix(vec3(l),alb,1.22),0.);return aux>.27&&aux<.5?s*vec3(.86,.66,.66):s*vec3(.66,.64,.80);}
vec3 celLight(vec3 alb,vec3 N,vec3 V,vec3 L,float sun,float shade,float aux,float band,vec3 key,vec3 amb,float rimK){
  bool skin=aux>.27&&aux<.5,hair=aux>.5&&aux<.8,det=aux>.8;float nl=dot(N,L)+(shade-1.)*1.25;float e=skin?.055:.03;float k=smoothstep(-e,e,nl-(skin?.02:.06));if(det)k=smoothstep(-.35,.25,nl);k*=sun;
  vec3 lit=alb*key,dark=celTint(alb,aux)*amb*1.18;if(skin){float edge=k*(1.-smoothstep(0.,.16,nl-.02))*sun;lit=mix(lit,lit*vec3(1.06,.80,.70),edge*.55);}
  if(hair){lit+=mix(alb,vec3(.5),.22)*band*key*.8;dark+=alb*band*amb*.35;}
  vec3 c=mix(dark,lit+dark*.35,k);float nv=sat(dot(N,V));float back=smoothstep(-.35,.75,dot(-V,L));float thru=smoothstep(.0,.9,dot(-V,L))*sun*(det?0.:1.);c+=thru*key*(skin?alb*vec3(1.15,.34,.18)*pow(1.-nv,1.6)*1.1:hair?alb*vec3(1.1,.7,.45)*pow(1.-nv,2.)*.9:pow(max(alb,0.),vec3(1.35))*pow(1.-nv,1.3)*.55);/* light that has passed through ears, fingers, hair ends and thin cotton */float rim=smoothstep(.62,.80,1.-nv)*smoothstep(-.1,.45,dot(N,L)+back*.4)*(det?0.:1.);c+=mix(alb,vec3(1),.3)*key*rim*(.10+.75*back)*sun*rimK;return c;}
`;

// The painter's light. Order: sky, sun with a glowing border, coloured shade, light thrown back by sunlit ground, drawn edges, reflections, air.
export const LIGHT_FS = FRAME + UTIL + VIEW + ROOMS + SKYLOOK + SHLOOK + SHADOW + BRDF + CLOUDSHADOW + SKYPAINT + CEL + `
in vec2 vUv;out vec4 o;uniform sampler2D tG0,tG1,tG2,tDepth,tAO,tSSR,tHeight,tShaft;uniform samplerCube tEnv,tEnvS;uniform vec4 uHgt; // height map: centre xz, half extent, on
float contact(vec3 P,vec3 N,float z,float nz){if(z>90.)return 1.;float L=clamp(z*.035,.12,1.6);vec4 c0=uViewProj*vec4(P+N*z*.0016,1.),c1=uViewProj*vec4(P+N*z*.0016+uSun.xyz*L,1.);if(c1.w<uProjInfo.x)return 1.;vec2 u0=c0.xy/c0.w*.5+.5,u1=c1.xy/c1.w*.5+.5;float d0=uProjInfo.x/c0.w,d1=uProjInfo.x/c1.w;
  for(int i=0;i<7;i++){float t=(float(i)+nz)/7.;vec2 u=mix(u0,u1,t);float ds=textureLod(tDepth,u,0.).r,dr=mix(d0,d1,t);if(ds>dr){float dz=viewZ(dr)-viewZ(ds);if(dz>z*.0009&&dz<L*.55)return smoothstep(.55,1.,t)*.5+.12;}}return 1.;}
// Low sun or moon on water: a road of short bright dashes, dense in the middle and scattered at its edges
vec3 glitter(vec3 wp,vec3 V,vec3 N,float z){vec3 R=reflect(-V,vec3(0,1,0));vec3 L=uSunCol.w>.5?uSun.xyz:P_SUN0.xyz;if(L.y<-.02)return vec3(0);float ax=atan(R.x*L.z-R.z*L.x,dot(R.xz,L.xz));float ay=asin(sat(R.y))-asin(sat(L.y));
  float path=exp(-ax*ax/(.0016+.030*sat(R.y)))*exp(-ay*ay/.085);if(path<.01)return vec3(0);vec2 f=normalize(V.xz+1e-4),r=vec2(-f.y,f.x);float hc=max(uCam.y+3.,1.);float l=log2(max(z,2.)),l0=floor(l),fr=l-l0;float g=0.;
  // dashes keep their size on the screen: long across, short in height, whatever the distance
  for(int i=0;i<2;i++){float k=exp2(l0+float(i));vec2 s=vec2(.024*k,max(.0019*k*k/hc,.02*k));vec2 q=vec2(dot(wp.xz,r),dot(wp.xz,f)+uCam.w*.35*s.y)/s;q.x+=sin(uCam.w*.7+q.y*1.7)*.35;float n=vnoise(q)*.70+vnoise(q*vec2(2.1,2.3)+7.)*.30;float t=mix(1.02,.44,path);g+=smoothstep(t,t+.07,n)*(i==0?1.-fr:fr);}
  vec3 c=uSunCol.w>.5?uSunCol.rgb*.8:mix(P_GLOWW.rgb*1.6,P_GLOWT.rgb*2.4,smoothstep(.15,.8,path));return c*g;}
// rings where drops strike wet ground: the tilt they give the surface (xy) and their bright crest (z)
vec3 rainRings(vec2 p,float z){float f=smoothstep(30.,5.,z)*uWeather.w;if(f<=.01)return vec3(0);vec3 s=vec3(0);for(int k=0;k<3;k++){float C=k==0?.62:k==1?.38:.25;vec2 q=p/C+float(k)*vec2(7.3,3.1),i=floor(q);float ph=uCam.w*(1.2+.5*float(k))+hash12(i+float(k)*17.)*7.,n=floor(ph),t=fract(ph);vec2 c=hash22(i+n*.37+float(k)*5.)-.5,d=fract(q)-.5-c*.5;float r=length(d),e=(r-t*.40)/(.028+.03*t),a=exp(-e*e)*(1.-t)*(1.-t)*step(r,.48);s+=vec3(d/max(r,1e-3)*e*1.6,1.)*a;}return s*f;}
// what glass sees where the screen has no answer: a hazy line of roofs under the sky
vec3 roofs(vec3 R,vec3 sky){if(R.y>.34||R.y<-.02)return sky;float a=atan(R.z,R.x)*9.;vec3 c=sky;for(int k=0;k<2;k++){float f=float(k);float id=floor(a*(1.+f*.7)+f*3.3);float h=(.07+.21*hash11(id*1.7+f*31.))*(1.-.45*f);float m=smoothstep(h+.006,h-.006,R.y);vec3 w=mix(P_FOGN.rgb,P_FOGF.rgb,.35+.3*f)*mix(.62,.92,hash11(id*3.1+f));w+=P_LAMP.rgb*P_LAMP.w*3.*step(.62,hash12(vec2(id,floor(R.y*70.))))*(1.-f*.5);c=mix(c,w,m*(.85-.25*f));}return c;}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float d=texelFetch(tDepth,ip,0).r;vec3 ray=viewRay(vUv);vec3 dir=normalize(ray);float cs=dot(dir,P_SUN0.xyz);
  if(d<=0.&&uMisc2.z>.5){o=vec4(0,0,0,1);return;}
  if(d<=0.){o=vec4(min(skyPaint(dir,1.),vec3(900.)),1.);return;}
  vec4 a=texelFetch(tG0,ip,0),b=texelFetch(tG1,ip,0),c=texelFetch(tG2,ip,0);vec3 alb=a.rgb*a.rgb;vec3 N=octDec(b.xy);float rough=b.z;int kind=int(b.w*3.+.5);float metal=c.x,emis=exp2(c.y*7.)-1.,aux=c.z;bool lacq=kind==1&&aux>.1&&aux<.27;bool person=kind==1&&!lacq;
  // painter's pigments: no black, no pure white, a little more colour
  {float l=max(lum(alb),.003);alb=max(mix(vec3(l),alb,1.10),0.);alb=min(alb*min((l*.93+.022)/l,3.2)+vec3(.004,.004,.007),vec3(.84));
  // grass, moss and leaves on flat ground: one fresh green instead of khaki
  float gr=smoothstep(.0,.35,(alb.g-max(alb.r*.94,alb.b*1.15))/max(alb.g,.01));if(kind==0&&gr>0.){float q=lum(alb);alb=mix(alb,q*vec3(.72,1.24,.30),.62*gr);}}
  bool glass=kind==0&&rough<.13&&abs(N.y)<.4&&metal<.4&&emis<.02;
  // large flat surfaces drift between a warm and a cool mix of the same colour, as if laid down with a broad brush; bright paving is held back
  if(kind==0&&!glass){vec3 w0=ray*viewZ(d)+uCam.xyz;vec2 q=abs(N.y)>.6?w0.xz:vec2(dot(w0.xz,normalize(vec2(-N.z,N.x)+1e-4)),w0.y*1.4);float g=vnoise(q*.13+3.)*.55+vnoise(q*.47+vec2(q.y*.2,0.))*.45;alb*=mix(vec3(.87,.91,1.),vec3(1.10,1.04,.95),smoothstep(.2,.8,g));if(N.y>.8){float l=lum(alb);alb*=1.-.42*smoothstep(.24,.75,l);}}
  if(kind==3){float l=lum(alb);alb=max(mix(vec3(l),alb,1.18),0.)*1.42;}
  float z=viewZ(d);vec3 P=ray*z,V=-dir;vec3 wp=P+uCam.xyz;float nz=noiseT(gl_FragCoord.xy),nz2=fract(nz*7.31+.17+.618*uProjInfo.w);vec4 aoT=texture(tAO,vUv);float ss=aoT.r,pen=aoT.b;/* lit air and thrown light come from a small picture: take only the parts at this distance */vec4 sf=vec4(0);{float w=1e-4;vec2 q=1./vec2(textureSize(tShaft,0));for(int k=0;k<4;k++){vec2 u=vUv+vec2(float(k&1)-.5,float(k>>1)-.5)*q*1.1;float g=1./(.03+abs(texture(tAO,u).g-z)/(z*.06+.1));sf+=texture(tShaft,u)*g;w+=g;}sf/=w;}float ao=person?mix(1.,ss,.45):a.a*(kind==3?mix(1.,ss,.35):ss);
  // broad sky visibility from the blurred city height map keeps narrow lanes shaded
  float sv=1.;if(uHgt.w>.5){vec2 hu=(wp.xz-uHgt.xy)/uHgt.z*.5+.5;if(all(greaterThan(hu,vec2(.01)))&&all(lessThan(hu,vec2(.99)))){float h1=textureLod(tHeight,hu,3.5).r,h2=textureLod(tHeight,hu,5.).r;float dh=max(0.,mix(h1,h2,.5)-wp.y);float e=smoothstep(.5,.42,max(abs(hu.x-.5),abs(hu.y-.5)));sv=mix(1.,1./(1.+dh*.055),e);}}
  float ndl=dot(N,uSun.xyz);float cl=cloudShadow(wp);vec2 se=vec2(0);if(kind==3)se=vec2(sunShadow(P+uSun.xyz*(z>95.?4.2:1.5),uSun.xyz,nz),0.);else if(ndl>-.25){se=sunEdge(P,N,nz,pen);if(se.x>0.&&uSun.y>0.)se.x*=contact(P,N,z,nz);}if(kind!=3&&!person){float gz=mix(smoothstep(.05,.20,ndl),1.,smoothstep(.5,.8,N.y));se*=gz;}/* walls that only graze the sun are thinner than a shadow texel: one clean tone */float sh=se.x*smoothstep(-.03,.03,uSun.y)*cl;
  // rooms: real sky only as far as the room lets it in, the rest is the room's own soft light
  int ri=uMisc2.x>.5?roomAt(P+N*.03):-1;float out1=1.;vec3 rAmb=vec3(0);if(ri>=0){vec4 rm=uRoom[ri*3+2];out1=rm.w;rAmb=rm.rgb;sv=mix(1.,sv,rm.w);sh*=smoothstep(0.,.06,rm.w);se.y*=step(.06,rm.w);}
  vec3 f0=mix(vec3(.04),alb,metal);if(kind==2)f0=vec3(.02);vec3 dif=alb*(1.-metal)*(emis>.02?.35:1.);float nv=max(dot(N,V),1e-3);vec3 dN=kind==2?vec3(0,1,0):N;
  vec3 E=uSunCol.rgb,key=E/PI;vec3 col=vec3(0);
  // ---- shade: sky from six sides, deepened with colour instead of grey, plus light thrown back by sunlit ground and walls
  float aoA=min(ao,mix(1.,sv,.70));vec3 aoC=pow(vec3(aoA),vec3(1.12,1.04,.80));aoC=mix(aoC,vec3(1),alb*(1.-aoA)*.55);/* the painted sky itself, with its clouds and its bright side, lights every surface by direction */vec3 irr=shIrr(dN);{vec3 en=textureLod(tEnv,normalize(dN+vec3(0,.12,0)),5.).rgb*PI;float a0=lum(irr),a1=max(lum(en),1e-4);en*=mix(1.,clamp(a0/a1,.5,1.6),.55);irr=mix(irr,en,.42*(1.-.5*uSunCol.w));}irr=mix(irr,vec3(lum(irr))*vec3(1.06,.98,1.04),(1.-uSunCol.w)*.28+.46*(1.-sv)*(1.-.6*uSunCol.w));irr=irr*out1+rAmb*(.82+.18*N.y)*PI;
  vec3 bnc=vec3(0);if(uSunCol.w<.9&&out1>.05&&z<900.){vec3 tg=normalize(vec3(-N.z,0.,N.x)+1e-4);vec3 side=normalize(vec3(N.x,0.,N.z)+1e-4);float lg=0.,la=0.;for(int k=0;k<4;k++){float a=(float(k)+nz)*.25,b=fract(a*2.618+nz2*.25);vec3 Q=P+side*(1.+8.*a)+tg*(b-.5)*9.;lg+=sunTap(vec3(Q.x,.35-uCam.y,Q.z));la+=sunTap(Q+vec3(0,.5+2.*b,0));}lg*=.25*exp(-max(wp.y-1.,0.)/11.);la*=.25;
    bnc=E*cl*(lg*max(uSun.y,.12)*vec3(.46,.37,.27)*(.52-.48*N.y)+la*vec3(.42,.33,.26)*.42*(1.-.5*abs(N.y)))*out1;}
  float nite=uSunCol.w*uMisc.w;vec3 glow=nite*P_LAMP.rgb*PI*(.52*exp(-max(wp.y,0.)/13.)+.16*exp(-max(wp.y,0.)/90.))*(.72-.28*N.y)*out1;
  vec3 amb=irr*aoC+(bnc+glow)*mix(ao,1.,.25)+uMisc.y*vec3(.55,.68,1.)*2.0/P_A.x*(.6+.4*N.y)*ao*out1+sf.rgb*PI*(person?.7:1.15);
  // ---- sun
  float w=sat(ndl);float nl=mix(w,smoothstep(0.,.40,w),.50);
  if(person){float shp=sh;col=celLight(alb,N,V,uSun.xyz,shp,a.a,aux,aux>.5&&aux<.8?sat((1.-rough)/.9):0.,key,amb/PI,1.);}
  else{
    if(kind==3){float wr=sat((ndl+.40)/1.40);wr=mix(wr*wr,smoothstep(.34,.66,wr),.68);float bk=pow(sat(dot(dir,uSun.xyz)*.5+.5),4.);float gl=pow(sat(dot(N,normalize(uSun.xyz-dir))),18.)*.5;vec3 lf=dif*key*(wr*vec3(1.16,1.12,.70)+1.30*bk*aux*vec3(1.24,1.36,.34)+.16*aux*(1.-wr)*vec3(.9,1.25,.3))*sh*mix(1.,ao,.45);col+=lf+key*gl*sh*vec3(.16,.17,.11)*wr;amb*=1.22*vec3(.74,1.06,.98);}
    else{col+=dif*key*nl*sh;
      // the border between light and shade burns
      col+=dif*P_EDGE.rgb*P_EDGE.w*.62*se.y*se.y*smoothstep(.02,.22,w)*mix(.45,1.,smoothstep(.12,.55,w))*cl*(1.-smoothstep(60.,300.,z));}
    col+=dif*amb/PI*(emis>.02?.5:1.);
    if(kind==2)col+=glitter(wp,V,N,z)*mix(sh,1.,uSunCol.w<.5&&uSun.y<.12?.5:0.)*cl;else col+=min(specD(N,V,uSun.xyz,max(rough,.10),f0)*E*sh,vec3(12.)/P_A.x);}
  // ---- drawn edges: lit rims on corners, coloured ink in creases and round silhouettes, gone in the distance
  if(kind!=2&&z<110.){float f=1.-smoothstep(14.,person?90.:110.,z);vec3 rx=vec3(uView[0][0],uView[1][0],uView[2][0]),uy=vec3(uView[0][1],uView[1][1],uView[2][1]);float cu=0.,far=0.;for(int k=0;k<4;k++){ivec2 of=k==0?ivec2(1,0):k==1?ivec2(-1,0):k==2?ivec2(0,1):ivec2(0,-1);float dq=texelFetch(tDepth,ip+of,0).r;float zq=dq>0.?viewZ(dq):1e5;float df=zq-z;far=max(far,smoothstep(.02*z+.10,.05*z+.45,df));if(abs(df)<.03*z+.05){vec3 q=octDec(texelFetch(tG1,ip+of,0).xy);cu+=dot(q-N,k<2?rx:uy)*(k==0||k==2?1.:-1.);}}
    if(!person){float rd=sat(cu*.55-.16),cr=sat(-cu*.55-.16);col+=dif*(key*sh*w*.55+amb/PI*.35)*rd*f;col*=mix(vec3(1),vec3(.60,.55,.72),cr*f*.8);}
    float ink=far*f*(person?.78:kind==3?.25:.42);col=mix(col,col*vec3(.30,.26,.38),ink);}
  // ---- reflections: mirror cube for wet and glass, soft cube for the rest, the screen itself where it can answer
  vec3 R=reflect(-V,N);if(R.y<0.&&kind==2)R.y=-R.y*.6;if(kind!=2&&N.y>.8&&rough<.46)R=normalize(mix(R,reflect(-V,vec3(0,1,0)),.5));float so=sat(pow(nv+aoA,exp2(-16.*rough-1.))-1.+aoA)*mix(1.,sv,.55*sat(1.2-R.y));
  if(!person){vec3 rr=vec3(0);if(kind==0&&N.y>.8&&rough<.40&&uWeather.w>.02&&ri<0)rr=rainRings(wp.xz,z)*(1.-smoothstep(.12,.40,rough));R=normalize(R+vec3(rr.x,0.,rr.y)*.16);vec4 rf=texture(tSSR,vUv+(rr.x*normalize(vec2(uView[0][0],uView[2][0])+1e-4)+rr.y*vec2(0.,1.)).xy*vec2(.010,.022));vec3 sk=mix(textureLod(tEnvS,R,rough*5.5).rgb,textureLod(tEnv,R,rough*5.).rgb,smoothstep(.18,.42,rough));if(kind==0&&rough<.22&&abs(N.y)<.4)sk=roofs(R,sk);
    vec3 env=(sk*out1+rAmb*.8)*so;vec3 spec=env*(1.-rf.a)+rf.rgb;vec3 eb=envBRDF(f0,kind==2?rough*.6:rough,nv);
    // wet streets shine more than physics asks for
    float wetk=uWeather.x*smoothstep(.75,.95,N.y)*(1.-smoothstep(.26,.46,rough))*step(float(kind),.5);eb=mix(eb,max(eb,vec3(.10+.75*pow(1.-nv,2.6))),wetk);col=mix(col,col*(1.-eb),wetk*.8);if(glass){eb=max(eb,vec3(.17+.72*pow(1.-nv,2.0)));col*=1.-eb*.8;}eb*=1.+rr.z*.9;col+=P_DECK(1).rgb*rr.z*.05;if(kind==0&&N.y>.8)eb=max(eb,vec3(mix(.24*pow(1.-nv,3.2),.46*pow(1.-nv,2.5),smoothstep(.20,.0,P_A.w))*(1.-smoothstep(200.,900.,z))));col+=spec*eb;
    if(lacq){float cr=.05+.12*aux;vec3 fc=vec3(.04);float fr=.05+.95*pow(1.-nv,4.5);col*=1.-fr*.7;col+=min(specD(N,V,uSun.xyz,max(cr,.06),fc)*E*sh,vec3(14.)/P_A.x);vec3 cs2=textureLod(tEnvS,R,cr*4.).rgb;col+=mix((roofs(R,cs2)*out1+rAmb*.8)*so,rf.rgb,rf.a)*fr;}}
  col+=alb*emis*mix(1.,pow(max(3.3/P_A.x,1.),.42),uMisc.w);
  // ---- air: aerial colour, then sunlit shafts
  col=applyFog(col,P);float ph=.11+.55*pow(sat(.5+.5*cs),5.)+.75*pow(sat(.5+.5*cs),22.);float lt=sf.a*(1.-exp(-min(z*length(ray),260.)*.0026*(.6+1.6*P_WATS.w)))*(1.-uSunCol.w)*out1;col+=(key*.50+P_FOGF.rgb*.20)*lt*ph*P_WATS.w;
  o=vec4(max(col,vec3(0)),1.);if(any(isnan(o)))o=vec4(0,0,0,1);}`;

// Local lamps, headlights and shop light as additive volumes over the G-buffer, with the glow of the damp air round each lamp
export const LAMP_VS = FRAME + `layout(location=0) in vec4 iPos;layout(location=1) in vec4 iCol;layout(location=2) in vec4 iDir;flat out vec4 vPos,vCol,vDir;
void main(){vec3 c=iPos.xyz-uCam.xyz;vPos=vec4(c,iPos.w);vCol=vec4(iCol.rgb*pow(max(3.3/P_A.x,1.),.62),iCol.a);vDir=iDir;vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;vec4 p=uViewProjNJ*vec4(c,1.);float r=iPos.w;
  if(length(c)<r*1.15||p.w<r){gl_Position=vec4(q,.5,1.);if(p.w<-r)gl_Position=vec4(9,9,9,1);return;}
  float d2=p.w*p.w-r*r;float s=r/sqrt(max(d2,1e-3))*1.25;gl_Position=vec4((p.xy/p.w+q*vec2(s/uProjInfo.y,s/uProjInfo.z)),.5,1.);}`;
export const LAMP_FS = FRAME + UTIL + VIEW + ROOMS + BRDF + `flat in vec4 vPos,vCol,vDir;out vec4 o;uniform sampler2D tG0,tG1,tG2,tDepth;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 uv=gl_FragCoord.xy*uRes.zw;float d=texelFetch(tDepth,ip,0).r;vec3 ray=viewRay(uv);float rl=length(ray);vec3 dir=ray/rl;float tz=d>0.?viewZ(d)*rl:1e5;float r=vPos.w;vec3 col=vec3(0);
  // glow in the air: the light met along the line of sight, solved exactly. Stronger in rain and haze
  float b=dot(vPos.xyz,dir),h2=max(dot(vPos.xyz,vPos.xyz)-b*b,0.);if(h2<r*r*.36){float h=sqrt(h2+.05);float hf=sqrt(max(r*r-h2,0.));float t0=max(b-hf,0.),t1=min(b+hf,tz);if(t1>t0){float I=(atan((t1-b)/h)-atan((t0-b)/h))/h;float k=1.-h2/(r*r*.36);float air=.00009+uWeather.z*.34+.00008*uWeather.x+.00020*uWeather.w;float cn=1.;if(vDir.w>0.){vec3 m=dir*clamp(b,t0,t1)-vPos.xyz;cn=smoothstep(vDir.w-.12,mix(vDir.w,1.,.5),dot(normalize(m+1e-4),vDir.xyz));}col+=vCol.rgb*I*k*k*air*cn;}}
  if(d>0.){vec3 P=dir*tz;vec3 l=vPos.xyz-P;float D=dot(l,l);if(D<r*r&&!(vCol.w>.5&&!inRoom(int(vCol.w+.5)-1,P,.12))){float ds=sqrt(D);l/=ds;
    vec4 a=texelFetch(tG0,ip,0),g=texelFetch(tG1,ip,0),c=texelFetch(tG2,ip,0);vec3 alb=a.rgb*a.rgb;alb=min(alb*.93+.022,vec3(.84));vec3 N=octDec(g.xy);float nd=dot(N,l);int kind=int(g.w*3.+.5);bool person=kind==1&&!(c.z>.1&&c.z<.27);float nl=sat(nd);nl=mix(nl,smoothstep(0.,.45,nl),.4);if(kind==3)nl=sat(nd)*.6+.25;if(person)nl=smoothstep(-.02,.10,nd+(a.a-1.)*1.1)*.8+.10;
    float w=1.-D/(r*r);float at=w*w/(D+1.4);if(vDir.w>0.){float s=dot(-l,vDir.xyz);at*=smoothstep(vDir.w,mix(vDir.w,1.,.45),s);}
    float metal=c.x;vec3 V=-dir;vec3 f0=mix(vec3(.04),alb,metal);vec3 e=vCol.rgb*at;vec3 s=alb*(1.-metal)/PI*nl*e;if(!person){vec3 sp=specD(N,V,l,max(g.z,.14),f0)*e;
      // on wet ground the reflection of a lamp is a long stroke towards the viewer
      if(N.y>.8&&g.z<.46){vec3 q=vPos.xyz-2.*N*dot(vPos.xyz-P,N);vec2 rp=q.xz-P.xz;vec2 vd=normalize(P.xz+1e-4);float al=dot(rp,vd),ac=dot(rp,vec2(-vd.y,vd.x));float wd=.05+.03*g.z*length(P);float st=exp(-ac*ac/(wd*wd))*smoothstep(-r,-r*.1,al)*smoothstep(r*.8,0.,al);sp+=vCol.rgb*st*(1.-g.z*1.6)*.0;}
      s+=min(sp,vec3(9.)/P_A.x);}
    col+=s*mix(a.a,1.,.3)*exp(-tz*uWeather.z*1.2);}}
  o=vec4(col,1.);}`;

// Temporal anti-aliasing with upsampling to output resolution
export const REPROJ = `vec2 motion(vec2 uv,ivec2 ip,float d){vec2 v=texelFetch(tVel,ip,0).rg;if(v.x<50.)return v;vec3 P=posAt(uv+uJitter.xy*.5,max(d,1e-8));vec4 q=uPrevViewProj*vec4(P,1.);return uv-(q.xy/q.w*.5+.5);}`;
export const TAA_FS = FRAME + UTIL + VIEW + `in vec2 vUv;layout(location=0) out vec4 o;uniform sampler2D tCur,tHist,tDepth,tVel,tExpo;uniform vec2 uOut;uniform float uReset;
` + REPROJ + `
vec3 toY(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 fromY(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
vec4 hist(vec2 uv){vec2 p=uv*uOut-.5,f=fract(p),b=(floor(p)+.5);vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2;vec2 t0=(b-1.)/uOut,t3=(b+2.)/uOut,t12=(b+w2/w12)/uOut;
  vec4 c=texture(tHist,vec2(t12.x,t0.y))*w12.x*w0.y+texture(tHist,vec2(t0.x,t12.y))*w0.x*w12.y+texture(tHist,t12)*w12.x*w12.y+texture(tHist,vec2(t3.x,t12.y))*w3.x*w12.y+texture(tHist,vec2(t12.x,t3.y))*w12.x*w3.y;float w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;return max(c/w,0.);}
void main(){float ex=texelFetch(tExpo,ivec2(0),0).r;vec2 rr=uRes.xy;vec2 p=vUv*rr,jp=uJitter.xy*.5*rr;vec2 cc=floor(p+jp);ivec2 mx=ivec2(rr)-1;vec3 m1=vec3(0),m2=vec3(0),s=vec3(0),mn=vec3(1e9),mm=vec3(-1e9);float sw=0.,bd=-1.;ivec2 bi=ivec2(cc);float cf=0.;
  vec2 fr=p+jp-cc-.5;ivec2 dg=ivec2(fr.x<0.?-1:1,fr.y<0.?-1:1);for(int i=0;i<6;i++){ivec2 k=i==0?ivec2(0):i==1?ivec2(-1,0):i==2?ivec2(1,0):i==3?ivec2(0,-1):i==4?ivec2(0,1):dg;ivec2 q=clamp(ivec2(cc)+k,ivec2(0),mx);vec3 c=texelFetch(tCur,q,0).rgb*ex;c/=1.+lum(c);vec3 yc=toY(c);m1+=yc;m2+=yc*yc;mn=min(mn,yc);mm=max(mm,yc);vec2 of=(vec2(q)+.5-jp)-p;float w=exp(-1.9*dot(of,of));s+=yc*w;sw+=w;cf=max(cf,exp(-2.6*dot(of,of)*pow(uOut.x/rr.x,1.5)));float d=texelFetch(tDepth,q,0).r;if(d>bd){bd=d;bi=q;}}
  vec3 cur=s/sw;m1/=6.;m2/=6.;vec3 sd=sqrt(max(m2-m1*m1,0.));vec2 v=motion(vUv,bi,bd);vec2 hu=vUv-v;
  if(uReset>.5||any(lessThan(hu,vec2(0)))||any(greaterThan(hu,vec2(1)))){vec3 c=fromY(cur);c/=max(1.-lum(c),.02);o=vec4(c/ex,1.);return;}
  vec4 hh=hist(hu);vec3 h=hh.rgb*ex;h/=1.+lum(h);h=toY(h);float mv=length(v*uOut);float g=mix(1.45,1.0,sat(mv*.12));vec3 lo=max(mn,m1-g*sd),hi=min(mm,m1+g*sd);vec3 ce=(lo+hi)*.5,ex2=(hi-lo)*.5+1e-5,dv=h-ce;vec3 u=abs(dv/ex2);float k=max(u.x,max(u.y,u.z));if(k>1.)h=ce+dv/k;
  float al=mix(.045,.12,sat(mv*.06))*mix(.35,1.,cf);al=mix(al,.22,sat(k-1.)*.35);vec3 c=fromY(mix(h,cur,al));c=max(c,0.);c/=max(1.-lum(c),.02);o=vec4(c/ex,1.);}`;

export const COPY_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tA;void main(){o=texture(tA,vUv);}`;
