// Shared GLSL. World space is camera-relative in shaders: positions are (world - camera), axes east/up/south.
export const FRAME_FIELDS = [
  ['uViewProj', 16], ['uInvViewProj', 16], ['uViewProjNJ', 16], ['uPrevViewProj', 16], ['uView', 16], ['uShadowMat', 64],
  ['uCam', 4], ['uCamDelta', 4], ['uSun', 4], ['uSunCol', 4], ['uMoon', 4], ['uRes', 4], ['uProjInfo', 4], ['uJitter', 4],
  ['uCascade', 4], ['uWeather', 4], ['uWind', 4], ['uMisc', 4], ['uHero', 4], ['uSH', 36],
  ['uMisc2', 4], ['uCut', 96], ['uRoom', 288], ['uPal', 144],
];

export const FRAME = `
#ifndef PI
#define PI 3.14159265359
#endif
#ifndef sat
#define sat(x) clamp(x,0.,1.)
#endif
layout(std140) uniform Frame{
  mat4 uViewProj,uInvViewProj,uViewProjNJ,uPrevViewProj,uView; mat4 uShadowMat[4];
  vec4 uCam;       // camera world position, time (s)
  vec4 uCamDelta;  // camera movement since last frame, dt
  vec4 uSun;       // direction to key light (sun or moon), 1 = sun is key
  vec4 uSunCol;    // key light illuminance at the ground, night factor 0..1
  vec4 uMoon;      // direction to moon, moon brightness
  vec4 uRes;       // render size, inverse size
  vec4 uProjInfo;  // near, tan(fovx/2), tan(fovy/2), frame index
  vec4 uJitter;    // sub-pixel jitter in ndc, previous jitter
  vec4 uCascade;   // cascade radii
  vec4 uWeather;   // wetness, cloud cover, haze extinction per metre, rain
  vec4 uWind;      // cloud offset xz (m), wind strength, storm
  vec4 uMisc;      // exposure, lightning flash, hour, lamps on 0..1
  vec4 uHero;      // hero position relative to camera, radius
  vec4 uSH[9];     // light in the shade from six sides (+x -x +y -y +z -z), read it with shIrr()
  vec4 uMisc2;     // rooms in use, ground holes in use, camera is underground 0..1, layer of the outermost shadow map
  vec4 uCut[24];   // ground holes: centre xz (camera-relative), half sizes | cos, sin of yaw, spare
  vec4 uRoom[72];  // rooms: centre (camera-relative), cos yaw | half sizes, sin yaw | ambient colour, share of real sky
  vec4 uPal[36];   // the colour script for this moment, see the names below (render/palette.js writes it)
};
#define P_AWAY(i) uPal[i].rgb       // sky away from the sun, 0 horizon .. 4 overhead
#define P_SUNW(i) uPal[5+(i)].rgb   // sky towards the sun
#define P_GLOWT uPal[10]  // glow close round the sun
#define P_GLOWW uPal[11]  // wide glow
#define P_ARCH uPal[12]   // twilight arch over the sun's place on the horizon
#define P_BELT uPal[13]   // rose belt opposite the sun
#define P_DECK(i) uPal[14+(i)] // closed cloud: horizon, half way, overhead; w: amount, relief, coolness
#define P_LIT uPal[17]    // cloud colours: lit, body, shade, base, rim
#define P_BODY uPal[18]
#define P_SHADE uPal[19]
#define P_BASE uPal[20]
#define P_RIM uPal[21]
#define P_HIGH uPal[22]   // thin high cloud, w cirrus amount
#define P_FOGN uPal[23]   // near haze, w sun-side share
#define P_FOGF uPal[24]   // far haze, w mackerel amount
#define P_EDGE uPal[25]   // warm line where light meets shade, w strength
#define P_WATD uPal[26]   // deep water, w moonlit 0..1
#define P_WATS uPal[27]   // shallow water, w shaft strength
#define P_A uPal[28]      // exposure, stars, sun-side power, sun height (radians)
#define P_SUN0 uPal[29]   // true direction to the sun even below the horizon, w sun disc brightness
#define P_B uPal[30]      // sidereal angle, cumulus amount, tower amount, cloud clock (s)
#define P_KEYC uPal[31]   // key light as it shows on white, w strength
#define P_LAMP uPal[32]   // street-glow colour, w city glow in the sky
#define P_C uPal[33]      // day 0..1, cloud base (m), darkness of cloud shadows, ground mist per metre
#define P_METEOR uPal[34] // shooting star: direction, progress (0 = none)
`;

export const UTIL = `
#define TB -.55
#ifndef PI
#define PI 3.14159265359
#endif
#ifndef sat
#define sat(x) clamp(x,0.,1.)
#endif
vec2 octEnc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 o=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return o*.5+.5;}
vec3 octDec(vec2 e){e=e*2.-1.;vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return normalize(n);}
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 hash32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 hash33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// Film curve: straight up to .72, soft shoulder that keeps the hue, then towards white (twin of invTone in render/palette.js)
vec3 filmCurve(vec3 c){float p=max(c.r,max(c.g,c.b));if(p<=.72)return c;float q=1.-.0784/(p+.28-.72);c*=q/p;return mix(c,vec3(q),1.-1./(.13*max(p-q,0.)+1.));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
mat3 basisOf(vec3 n){float s=n.z>=0.?1.:-1.;float a=-1./(s+n.z);float b=n.x*n.y*a;return mat3(vec3(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3(b,s+n.y*n.y*a,-n.y),n);}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;

export const SHLOOK = `
// light in the shade arriving from direction n (irradiance: divide by PI for a white surface)
vec3 shIrr(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?uSH[0].rgb:uSH[1].rgb)+q.y*(n.y>0.?uSH[2].rgb:uSH[3].rgb)+q.z*(n.z>0.?uSH[4].rgb:uSH[5].rgb);}`;

// Interiors are boxes: inside one, sky light gives way to the room's own light and its lamps stay in.
export const ROOMS = `
bool inRoom(int i,vec3 P,float pad){vec4 a=uRoom[i*3],b=uRoom[i*3+1];vec3 d=P-a.xyz;vec3 l=vec3(d.x*a.w-d.z*b.w,d.y,d.x*b.w+d.z*a.w);vec3 e=abs(l)-b.xyz;return max(e.x,max(e.y,e.z))<pad;}
int roomAt(vec3 P){int n=int(uMisc2.x),r=-1;float bv=1e12;for(int i=0;i<24;i++){if(i>=n)break;if(inRoom(i,P,0.)){vec3 h=uRoom[i*3+1].xyz;float v=h.x*h.y*h.z;if(v<bv){bv=v;r=i;}}}return r;}
`;
// Holes in the street for stairs going down. p is camera-relative xz.
export const CUTS = `
bool inCut(vec2 p){int n=int(uMisc2.y);for(int i=0;i<12;i++){if(i>=n)break;vec4 a=uCut[i*2],b=uCut[i*2+1];vec2 d=p-a.xy;vec2 l=vec2(d.x*b.x-d.y*b.y,d.x*b.y+d.y*b.x);if(abs(l.x)<a.z&&abs(l.y)<a.w)return true;}return false;}
`;

export const VIEW = `
float viewZ(float d){return uProjInfo.x/max(d,1e-8);}
vec3 viewRay(vec2 uv){vec2 n=uv*2.-1.-uJitter.xy;return vec3(uView[0][0],uView[1][0],uView[2][0])*(n.x*uProjInfo.y)+vec3(uView[0][1],uView[1][1],uView[2][1])*(n.y*uProjInfo.z)-vec3(uView[0][2],uView[1][2],uView[2][2]);}
vec3 posAt(vec2 uv,float d){return viewRay(uv)*viewZ(d);}
float noiseT(vec2 px){return fract(ign(px)+uProjInfo.w*.61803398875);}
`;

// G-buffer outputs. Every opaque material ends in putSurf().
export const GOUT = `
layout(location=0) out vec4 g0; // sqrt(albedo), occlusion
layout(location=1) out vec4 g1; // octahedral normal, roughness, kind/3
layout(location=2) out vec4 g2; // metalness, emissive (log), translucency, sun shadow hint
layout(location=3) out vec2 g3; // screen velocity (100 = static)
// kind: 0 painted world, 1 character (aux 0 cloth, .33 skin, .66 hair, 1 eyes and lines; aux .2 = shiny vehicle paint), 2 water, 3 foliage
// set gCrisp=1. before putSurf() for lettering and other fine detail that the painterly filter must leave alone
float gCrisp=0.;
void putSurf(vec3 alb,vec3 n,float rough,float metal,float ao,float emis,float kind,float aux,vec2 vel){
  g0=vec4(sqrt(sat(alb)),ao);g1=vec4(octEnc(n),clamp(rough,.02,1.),kind/3.);g2=vec4(metal,log2(1.+max(emis,0.))/7.,aux,1.-gCrisp);g3=vel;}
`;

// Physically based sky (single + multiple scattering), distances in km.
export const ATMOS = `
const float Rg=6360.,Rt=6460.;
void media(float h,float haze,out vec3 sR,out vec3 sM,out vec3 ext){
  float dR=exp(-h/8.),dM=exp(-h/.95),oz=max(0.,1.-abs(h-25.)/15.);
  sR=vec3(5.802,13.558,33.1)*1e-3*dR;float b=haze*1000.;
  sM=b*vec3(.93,.97,1.0)*dM+vec3(1.1e-3)*exp(-h/1.8);
  ext=sR+sM+b*vec3(.045,.075,.135)*dM+vec3(.650,1.881,.085)*1e-3*oz;}
float raySphere(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r;if(c>0.&&b>0.)return -1.;float q=b*b-c;if(q<0.)return -1.;return q>b*b?-b+sqrt(q):-b-sqrt(q);}
float phR(float c){return .0596831*(1.+c*c);}
float phM(float c){float g=.78;float a=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);g=.35;float b=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);return .0795775*mix(b,a,.55);}
`;

export const SKYLOOK = `
uniform sampler2D tSkyView;
// azimuth is measured from the true sun; latitude is square-root spaced around the horizon
vec2 skyUV(vec3 d){float l=asin(clamp(d.y,-1.,1.));vec2 sh=normalize(P_SUN0.xz+vec2(1e-5,0.));vec2 dh=normalize(d.xz+vec2(1e-6,0.));float az=acos(clamp(dot(sh,dh),-1.,1.));
  return vec2(az/PI,.5+.5*sign(l)*sqrt(abs(l)/(PI*.5)));}
vec3 skyLut(vec3 d){return texture(tSkyView,skyUV(d)).rgb;}
// Aerial perspective in hue: the first haze is the cool colour of shaded air, far haze turns into the horizon itself.
float hazeDepth(float y0,vec3 dir,float t){float H=620.;float b=uWeather.z;float a=max(y0,0.)/H,k=dir.y*t/H;float e=exp(-a);float f=abs(k)<1e-3?1.-k*.5:(1.-exp(-k))/k;return b*t*e*min(f,30.);}
vec3 fogColor(vec3 dir){vec3 d=dir;d.y=max(abs(d.y)*.35,.012);return skyLut(normalize(d));}
// thin mist lying on water and streets early in the day, about nine metres deep, in slow drifting banks
float mistDepth(vec3 P,vec3 dir,float t){if(P_C.w*t<.004)return 0.;const float H=9.;float a=max(uCam.y+3.,0.)/H,k=dir.y*t/H;float f=abs(k)<1e-3?1.-k*.5:(1.-exp(-k))/k;vec2 q=(P.xz*.6+uCam.xz)/170.+vec2(uCam.w*.006,uCam.w*.002);float n=vnoise(q)*.65+vnoise(q*2.7+3.)*.35;return P_C.w*t*exp(-a)*min(f,60.)*smoothstep(.22,.80,n)*1.5;}
vec4 fogMix(vec3 P){float t=length(P);vec3 d=P/max(t,1e-3);float o=hazeDepth(uCam.y,d,t);float T=exp(-o);vec2 sh=normalize(P_SUN0.xz+vec2(1e-5,0.));float s=pow(sat(.5+.5*dot(d.xz,sh)),3.);
  // with a low sun far things stay readable as violet shapes in front of the bright sky
  vec3 fc=fogColor(d);float low=smoothstep(.42,.05,P_A.w)*(1.-P_DECK(0).w);vec3 near=mix(P_FOGN.rgb,P_FOGF.rgb,s*P_FOGN.w);vec3 far=mix(fc,mix(P_FOGF.rgb,fc,.55),.8);far=mix(far,near,.46*low);
  vec3 c=mix(near,far,smoothstep(.10,.85,1.-T));float m=1.-exp(-min(mistDepth(P,d,t),3.));vec3 mc=mix(fc,P_FOGF.rgb,.35)*1.03;return vec4(mix(c*(1.-T),mc,m)/max(1.-T*(1.-m),1e-4),1.-T*(1.-m));}
vec4 fogAt(vec3 P){vec4 f=fogMix(P);return vec4(f.rgb*f.a,1.-f.a);}
vec3 applyFog(vec3 c,vec3 P){if(dot(P,P)*(uWeather.z+P_C.w)*(uWeather.z+P_C.w)<9e-6)return c;vec4 f=fogMix(P);
  // warm light travels further than cool light, so bright things far away stay warm while their shade turns blue
  vec3 T=pow(vec3(1.-f.a),vec3(.86,1.,1.18));return c*T+f.rgb*(1.-T);}
`;

export const CLOUDSHADOW = `
uniform sampler2D tCloudMap; // where clouds hide the sun, 18 km across, camera in the middle
float cloudShadow(vec3 wp){if(P_C.z<.01)return 1.;vec2 q=wp.xz-uCam.xz-uSun.xz/max(uSun.y,.16)*wp.y;vec2 u=q/18000.+.5;vec2 e=abs(u-.5);float f=smoothstep(.5,.42,max(e.x,e.y));return 1.-texture(tCloudMap,u).r*P_C.z*f;}
`;

export const SHADOW = `
#ifndef SHTAPS
#define SHTAPS 9
#endif
uniform sampler2DArrayShadow tShadow;
const vec2 VOG[12]=vec2[12](vec2(.2041,0.),vec2(-.2607,.2388),vec2(.0399,-.4547),vec2(.3286,.4288),vec2(-.6035,-.1068),vec2(.5715,-.3636),vec2(-.1911,.7112),vec2(-.3587,-.7051),vec2(.7831,.2875),vec2(-.8181,.3525),vec2(.3843,-.8544),vec2(.3183,.9266));
// share of the sun reaching a surface point, before the edge is drawn. pen: how wide the half shadow is there, in metres
float sunSoft(vec3 P,vec3 N,float nz,float pen){
  float ndl=sat(dot(N,uSun.xyz));
  for(int i=0;i<4;i++){
    float tx=uCascade[i]*2./2048.;vec3 q=P+N*tx*(1.2+2.2*(1.-ndl))+uSun.xyz*tx*.6;
    vec3 s=(uShadowMat[i]*vec4(q,1.)).xyz;vec2 e=abs(s.xy-.5);
    if(max(e.x,e.y)<.488&&s.z<1.&&s.z>0.){
      float a=nz*6.2831853,c=cos(a),n=sin(a);mat2 R=mat2(c,n,-n,c);float r=clamp(pen*.5/uCascade[i],(i==0?3.2:i==1?2.4:1.7)/2048.,(i==0?26.:i==1?8.:2.6)/2048.),v=0.,bz=(i<2?.00005:.00012)*(1.+r*2048.*.22);
      for(int k=0;k<SHTAPS;k++)v+=texture(tShadow,vec4(s.xy+R*VOG[k]*r,i==3?uMisc2.w:float(i),s.z-bz));
      v/=float(SHTAPS);
      if(i==3){float f=smoothstep(.40,.488,max(e.x,e.y));v=mix(v,1.,f);}
      return v;}
  }
  return 1.;}
float sunShadow(vec3 P,vec3 N,float nz){return sunSoft(P,N,nz,.08);}
// x: light with a clean edge, y: how close the point is to that edge (1 on it), for the glowing border
vec2 sunEdge(vec3 P,vec3 N,float nz,float pen){float v=sunSoft(P,N,nz,pen),s=smoothstep(.05,.42,pen);return vec2(smoothstep(mix(.22,.05,s),mix(.72,.95,s),v),4.*v*(1.-v)*smoothstep(.30,.70,v)*mix(1.5,.7,s));}
// one tap anywhere in the air: 1 in the sun
float sunTap(vec3 P){for(int i=0;i<4;i++){vec3 s=(uShadowMat[i]*vec4(P,1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)<.49&&s.z<1.&&s.z>0.)return texture(tShadow,vec4(s.xy,i==3?uMisc2.w:float(i),s.z-.0004));}return 1.;}
`;

export const BRDF = `
float D_GGX(float a2,float nh){float d=(nh*a2-nh)*nh+1.;return a2/(PI*d*d+1e-7);}
float V_Smith(float a2,float nv,float nl){float a=sqrt(a2);return .5/mix(2.*nl*nv,nl+nv,a);}
vec3 F_Sch(vec3 f0,float u){float f=pow(1.-u,5.);return f+f0*(1.-f);}
vec3 envBRDF(vec3 f0,float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;return f0*ab.x+ab.y;}
vec3 specD(vec3 N,vec3 V,vec3 L,float rough,vec3 f0){vec3 H=normalize(V+L);float nl=sat(dot(N,L)),nv=max(dot(N,V),1e-3),nh=sat(dot(N,H)),vh=sat(dot(V,H));float a=max(rough*rough,.0025);float a2=a*a;return D_GGX(a2,nh)*V_Smith(a2,nv,max(nl,1e-3))*F_Sch(f0,vh)*nl;}
`;
