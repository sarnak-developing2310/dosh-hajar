// The painted sky: colour-script gradient, glow, twilight arch, high cloud, closed cloud, sun, moon, stars, and the
// reflection cube made from all of it. Cumulus clouds live in clouds.js and are drawn on top of this.
import { gl, Program, texture, target, framebuffer, bindTarget, fullscreen, FS_VS, genMips, state } from '../core/gl.js';
import { FRAME, UTIL, SKYLOOK, SHLOOK } from '../glsl/common.js';
import { Clouds } from './clouds.js';

// ------------------------------------------------------------------ sky look-up: x = angle from the sun's bearing, y = height
const VIEW_FS = FRAME + UTIL + `in vec2 vUv;layout(location=0) out vec4 oAll;layout(location=1) out vec4 oClear;
vec3 q(vec3 c){return sqrt(max(c,vec3(0)));}
vec3 cr(vec3 a,vec3 b,vec3 c,vec3 d,float t){vec3 r=b+.5*t*(c-a+t*(2.*a-5.*b+4.*c-d+t*(3.*(b-c)+d-a)));r=max(r,vec3(0));return r;}
vec3 stops(int o,float x){int i=int(min(floor(x),3.));float t=x-float(i);int m=max(i-1,0),n=min(i+2,4);return cr(q(uPal[o+m].rgb),q(uPal[o+i].rgb),q(uPal[o+i+1].rgb),q(uPal[o+n].rgb),t);}
void main(){float az=vUv.x*PI,v=(vUv.y-.5)*2.;float l=sign(v)*v*v*PI*.5;vec2 sh=normalize(P_SUN0.xz+vec2(1e-5,0));vec2 pr=vec2(-sh.y,sh.x);vec2 dh=sh*cos(az)+pr*sin(az);vec3 d=vec3(dh.x*cos(l),sin(l),dh.y*cos(l));
  float el=max(l,0.);float x=4.*sqrt(el/(PI*.5));float s=pow(.5+.5*cos(az),P_A.z);
  vec3 c=mix(stops(0,x),stops(5,x),s);c*=c;
  float se=P_A.w,ang=acos(clamp(dot(d,normalize(P_SUN0.xyz)),-1.,1.));
  // glow round the sun, widest near the ground where the air is thick
  c+=P_GLOWW.rgb*(exp(-ang*5.)*.85+exp(-ang*2.1)*.20)*(.35+.65*exp(-el*4.))*smoothstep(-.10,.02,se);
  // twilight arch over the place where the sun went, and the rose belt on the other side
  float low=smoothstep(.26,-.02,se);c+=P_ARCH.rgb*low*exp(-pow(el/.15,1.25))*(.75*exp(-az*az/.55)+.25*exp(-az*az/2.4));
  float belt=smoothstep(.25,1.,-cos(az))*exp(-pow((el-.15-.5*max(-se,0.))/.10,2.))*smoothstep(.20,.03,se)*smoothstep(-.14,-.03,se);c=mix(c,max(c,P_BELT.rgb),belt*P_BELT.w);
  c*=1.-.22*smoothstep(.5,1.,-cos(az))*exp(-pow(el/.07,2.))*smoothstep(.02,-.04,se)*smoothstep(-.14,-.05,se);
  // the city's own light caught in the haze
  c+=P_LAMP.rgb*P_LAMP.w*(exp(-el*7.)*1.+exp(-el*2.1)*.30);
  vec3 cl=c;float dk=P_DECK(0).w;
  if(dk>.001){vec3 a=q(P_DECK(0).rgb),b=q(P_DECK(1).rgb),e=q(P_DECK(2).rgb);float y=el/(PI*.5);vec3 g=mix(mix(a,b,smoothstep(0.,.30,y)),e,smoothstep(.22,.95,y));g*=g;g+=P_GLOWW.rgb*exp(-ang*2.2)*.35*(1.-P_DECK(1).w*.5);g+=P_LAMP.rgb*P_LAMP.w*(.35+.65*exp(-el*4.));c=mix(c,g,dk);}
  if(l<0.){float k=smoothstep(0.,-.35,l);vec3 gr=mix(P_FOGN.rgb,P_WATD.rgb,.5)*.8;c=mix(c,gr,k*.75);cl=mix(cl,gr,k*.75);}
  oAll=vec4(c,1.);oClear=vec4(cl,1.);}`;

// ------------------------------------------------------------------ tiling pictures of high cloud and of the closed deck
const PER = UTIL + `
float pn(vec2 p,vec2 n,float s){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define H(o) hash12(mod(i+o,n)+s)
 return mix(mix(H(vec2(0)),H(vec2(1,0)),f.x),mix(H(vec2(0,1)),H(vec2(1,1)),f.x),f.y);}
float pf(vec2 u,vec2 n,float s,int o){float a=.5,r=0.,t=0.;for(int i=0;i<o;i++){r+=a*pn(u*n,n,s+float(i)*17.);t+=a;n*=2.;a*=.52;}return r/t;}
vec3 wv(vec2 p,vec2 n,float s,float j){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,n);vec2 q=g+.5+(hash22(c+s)-.5)*j-f;float d=dot(q,q);if(d<a){b=a;a=d;id=hash12(c*1.7+s);}else b=min(b,d);}return vec3(sqrt(a),sqrt(b),id);}
`;
// r: cirrus brushed out by the wind, g: mackerel ripples, b: thin veil, a: fine threads
const HIGH_FS = PER + `in vec2 vUv;out vec4 o;
void main(){vec2 u=vUv;vec2 w=vec2(pf(u,vec2(2),1.,4),pf(u+.31,vec2(2),9.,4))-.5;vec2 w2=vec2(pf(u,vec2(7),3.,3),pf(u+.7,vec2(7),19.,3))-.5;
  vec2 q=u+w*vec2(.20,.30)+w2*.018;float fib=0.,am=.5,tt=0.;vec2 n=vec2(3,22);for(int i=0;i<5;i++){float r=pn(q*n,n,31.+float(i)*7.);fib+=am*(1.-abs(r*2.-1.));tt+=am;n*=vec2(2,2);am*=.6;}fib/=tt;
  float env=pf(u+w*.35,vec2(3,2),51.,5);float env2=pf(q,vec2(5,3),77.,4);float body=smoothstep(.46,.74,env*.62+env2*.38);
  float cir=body*pow(sat(fib*1.25-.12),1.7)*1.5;float comb=pow(sat(pn(q*vec2(5,46),vec2(5,46),5.)*1.3-.2),2.);cir=sat(cir*(.72+.5*comb));
  // mackerel: rows of small rounded cells that break up towards the edge of the sheet
  vec2 m=u+w*.10+w2*.01;vec3 v=wv(m*vec2(34,44),vec2(34,44),3.,.75);vec3 vb=wv(m*vec2(68,88),vec2(68,88),8.,.9);float cell=sat(1.12-v.x*1.55)*.75+.25*sat(1.1-vb.x*1.4);float row=.5+.5*sin((m.y*22.+m.x*5.+w2.x*5.)*6.28318);float me=smoothstep(.45,.70,pf(u+.13,vec2(3),23.,5));float mac=sat(cell*1.25-.30-.25*(1.-row))*me;
  float veil=smoothstep(.30,.80,pf(u+w*.2,vec2(2),91.,6));o=vec4(cir,sat(mac*1.35),veil,fib);}`;
// closed deck seen from below: height of the hanging folds, slope, fine break-up
const DECK_FS = PER + `in vec2 vUv;out vec4 o;
float hgt(vec2 u){vec2 w=vec2(pf(u,vec2(3),1.,4),pf(u+.5,vec2(3),5.,4))-.5;vec2 q=u+w*.16;float b=0.,a=.5,t=0.;vec2 n=vec2(5,7);for(int i=0;i<4;i++){vec3 v=wv(q*n,n,11.+float(i)*3.,.95);b+=a*(1.-v.x*v.x);t+=a;n*=2.;a*=.46;}b/=t;float l=pf(u+w*.1,vec2(2,3),41.,5);return sat(b*.55+l*.75-.22);}
void main(){vec2 e=vec2(1./1024.,0);float h=hgt(vUv);vec2 g=vec2(hgt(vUv+e.xy*2.)-hgt(vUv-e.xy*2.),hgt(vUv+e.yx*2.)-hgt(vUv-e.yx*2.))*22.;o=vec4(h,sat(g*.5+.5),pf(vUv,vec2(24),71.,4));}`;

// ------------------------------------------------------------------ everything above the city except cumulus. Used by the light pass and the cube.
export const SKYPAINT = `
uniform sampler2D tSkyClear,tHigh,tDeck,tStars;
vec3 toStars(vec3 d){const float la=.39397;float x=d.y*cos(la)+d.z*sin(la),y=-d.x,z=d.y*sin(la)-d.z*cos(la);float c=cos(P_B.x),s=sin(P_B.x);return vec3(c*x+s*y,s*x-c*y,z);}
vec3 cubeCell(vec3 d,float n,out vec2 f){vec3 a=abs(d);vec2 u;float k;if(a.z>a.x&&a.z>a.y){u=d.xy/a.z;k=d.z>0.?1.:2.;}else if(a.x>a.y){u=d.yz/a.x;k=d.x>0.?3.:4.;}else{u=d.zx/a.y;k=d.y>0.?5.:6.;}u=(u*.5+.5)*n;f=fract(u);return vec3(floor(u),k);}
vec3 starField(vec3 d){if(P_A.y<.01||d.y<-.02)return vec3(0);vec3 e=toStars(d);vec3 r=vec3(0);
  // two sheets of small stars, the finer one gathers along the Milky Way
  vec3 gp=vec3(-.8676,-.1981,.4560);float gl=dot(e,gp);vec3 gc=vec3(-.0549,-.8734,-.4838);float band=exp(-gl*gl*26.);
  for(int i=0;i<2;i++){float n=i==0?64.:150.;vec2 f;vec3 id=cubeCell(e,n,f);vec3 h=hash33(id+float(i)*31.);vec2 q=f-.25-.5*h.xy;float m=i==0?pow(h.z,22.)*1.35+.10*pow(h.z,7.):pow(h.z,11.)*(.07+.42*band);float tw=.72+.28*sin(uCam.w*(2.+4.*h.x)+h.y*60.);float px=n/uRes.y*uProjInfo.z*(i==0?.72+.60*pow(h.z,30.):.62);float s=dot(q,q)/(px*px);vec3 t=mix(vec3(1.,.82,.62),vec3(.68,.82,1.),h.x);r+=t*m*tw*(exp(-s*1.3)*1.15+exp(-s*.10)*.07*pow(h.z,30.));}
  // faint river of light with a dark rift
  if(band>.02){float a=atan(dot(e,cross(gp,gc)),dot(e,gc));vec2 p=vec2(a*4.,gl*9.);float n=fbm(p*1.6+3.)*.65+fbm(p*4.7)*.35;float rift=smoothstep(.10,.0,abs(gl+.025*sin(a*3.)))*smoothstep(.38,.62,fbm(p*2.3+17.));float core=.45+.75*exp(-a*a*.7);r+=mix(vec3(.50,.60,1.),vec3(1.,.80,.72),core*.45)*band*pow(n,1.8)*(1.-.80*rift)*core*.19;}
  return r*P_A.y*smoothstep(.0,.30,d.y)/P_A.x;}
vec3 moonPaint(vec3 d){vec3 m=uMoon.xyz;if(uMoon.w<.01||m.y<-.05)return vec3(0);float c=dot(d,m);float a=acos(min(c,1.));vec3 glow=mix(vec3(.55,.72,1.),vec3(1.,.93,.8),exp(-a*18.))*(exp(-a*26.)*.30+exp(-a*7.)*.10+exp(-a*2.2)*.025);float R=.0115;vec3 r=glow*uMoon.w;
  if(a<R*1.3){mat3 B=basisOf(m);vec2 q=vec2(dot(d,B[0]),dot(d,B[1]))/sin(R);float rr=dot(q,q);if(rr<1.15){float z=sqrt(max(1.-rr,0.));vec3 n=B[0]*q.x+B[1]*q.y-m*z;float li=smoothstep(-.06,.10,dot(n,P_SUN0.xyz));float e=smoothstep(1.04,.96,rr);float t=fbm(q*2.1+3.)*.62+fbm(q*5.5)*.30;vec3 col=mix(vec3(1.05,1.,.90),vec3(.60,.64,.74),smoothstep(.36,.60,t));r=mix(r,col*(1.35*li+.035),e*sat(uMoon.w*3.));}}
  return r/P_A.x;}
vec3 meteor(vec3 d){float k=P_METEOR.w;if(k<=0.||k>=1.)return vec3(0);vec3 a=normalize(P_METEOR.xyz);vec3 t=normalize(cross(a,vec3(.3,1.,.2)));t=normalize(t*.8-vec3(0,.45,0));vec3 h=normalize(a+t*k*.55);vec3 n=normalize(cross(a,h+t*.001));float off=abs(dot(d,n));float s=dot(d-h,t);float w=uProjInfo.z*uRes.w*2.2;return vec3(.8,.92,1.)*exp(-off*off/(w*w))*smoothstep(-.22,0.,s)*step(s,.002)*sin(k*PI)*2.2/P_A.x;}
// flat layer at height h: where the ray meets it, bent down with the earth so that it reaches the horizon
vec2 layerUV(vec3 d,float h,float s){return (uCam.xz+d.xz*h/(d.y+.045))/s;}
vec3 skyPaint(vec3 d,float full){
  vec3 c=textureLod(tSkyClear,skyUV(d),0.).rgb;vec3 sd=P_SUN0.xyz;float cs=dot(d,sd),ang=acos(clamp(cs,-1.,1.));float up=max(d.y,0.);
  float br=fbm(vec2(atan(d.x,d.z)*3.,d.y*13.))-.48;c*=1.+br*.05;
  vec3 st=starField(d);float veil=0.;
  // cirrus and mackerel
  float ci=P_HIGH.w,ma=P_FOGF.w;if(full>.5&&(ci>.01||ma>.01)&&d.y>.005){vec2 u=layerUV(d,7500.,46000.)+uWind.xy/60000.;mat2 R=mat2(.82,.57,-.57,.82);vec4 h=texture(tHigh,R*u);vec4 h2=texture(tHigh,R*u*1.9+vec2(.37,.11)+P_B.w*2e-6);float lo=smoothstep(.01,.16,d.y);
    float a=sat((h.r*.95+h2.r*.35)*ci*1.25+h.b*.10*ci);float m=sat(h.g*ma*1.5);float th=max(a*.82,m*.80)*lo;vec3 hi=P_HIGH.rgb;hi=mix(hi,P_RIM.rgb*1.15,exp(-ang*3.2)*.65);hi=mix(hi,mix(hi,P_BELT.rgb+P_SHADE.rgb*.4,.5),smoothstep(.1,-.9,cs)*smoothstep(.2,-.05,P_A.w)*(1.-uSunCol.w));hi=mix(hi,P_SHADE.rgb,m*(1.-h.g)*.55);c=mix(c,hi,th);veil=th;}
  c+=st*(1.-veil*.8);c+=(moonPaint(d)+meteor(d))*(1.-veil*.4);
  // aureole and disc. Low suns are drawn larger and softer
  float disc=P_SUN0.w;if(disc>.001){float R=mix(.0078,.0125,smoothstep(.35,.0,P_A.w));c+=P_GLOWT.rgb*(exp(-ang*34.)*.95+exp(-ang*11.)*.30)*disc;float di=smoothstep(R*1.08,R*.94,ang);c=mix(c,max(c,P_GLOWT.rgb*5.+vec3(3.)/P_A.x),di*disc*(1.-veil*.5));}
  // closed cloud
  float dk=P_DECK(0).w;if(dk>.004){vec3 all=skyLut(d);float t=1.-smoothstep(.0,.10,d.y);if(full<.5||d.y<.004)return mix(c,all,smoothstep(.0,.5,dk));vec2 dr=uWind.xy;vec2 u=layerUV(d,900.,9500.)+dr/9500.;vec4 a=texture(tDeck,u),b=texture(tDeck,u*.43+dr/21000.*.4+.21);vec2 us=layerUV(d,520.,5200.)+dr/3100.;vec4 s=texture(tDeck,us);float h=a.r*.62+b.r*.38;vec2 g=(a.gb-.5)*1.3+(b.gb-.5)*.9;
    vec2 sh=normalize(sd.xz+1e-4);float rel=P_DECK(1).w;float li=dot(g,sh)*.55;vec3 v=all;vec3 lo=P_DECK(2).rgb*mix(vec3(.80,.82,.92),vec3(.62,.70,.86),P_DECK(2).w),hi=mix(P_DECK(0).rgb,all,.25)*1.06;float k=sat(.5+(.52-h)*1.7*rel+li*.6*rel);vec3 p=mix(lo,hi,smoothstep(.08,.95,k));p=mix(p,all,.30+.70*t);
    // torn low scud racing under the deck
    float sc=smoothstep(.56,.80,s.r+.25*s.a)*rel;p=mix(p,mix(lo,all,.25+t*.7),sc*.55*(1.-t));p+=P_GLOWT.rgb*exp(-ang*5.)*.16*sat(1.3-h*1.6)*disc;
    float cov=smoothstep(1.-dk-.16,1.-dk+.10,h*.75+.18);c=mix(c,p,dk>.96?1.:cov*(1.-t)+t*dk);}
  return c;}
`;
export const SKYALL = SKYPAINT; // older name

// ------------------------------------------------------------------ reflection cube
const FACE = `vec3 faceDir(int f,vec2 p){return normalize(f==0?vec3(1,-p.y,-p.x):f==1?vec3(-1,-p.y,p.x):f==2?vec3(p.x,1,p.y):f==3?vec3(p.x,-1,-p.y):f==4?vec3(p.x,-p.y,1):vec3(-p.x,-p.y,-1));}`;
const ENV_FS = FRAME + UTIL + SKYLOOK + SHLOOK + SKYPAINT + FACE + `in vec2 vUv;out vec4 o;uniform int uFace;
void main(){vec3 d=faceDir(uFace,vUv*2.-1.);vec3 c;
  if(d.y>-.002)c=skyPaint(d,1.);
  else{float t=max(uCam.y,8.)/max(-d.y,.004);vec3 g=vec3(.21,.20,.17)*(uSunCol.rgb*sat(uSun.y)*.55+shIrr(vec3(0,1,0)))/PI;c=applyFog(g,d*t);}
  c+=uMisc.y*vec3(.5,.6,.8);o=vec4(min(c,vec3(60.)),1.);}`;
const PREF_FS = FRAME + UTIL + FACE + `in vec2 vUv;out vec4 o;uniform int uFace;uniform samplerCube tEnv;uniform float uRough;
void main(){vec3 N=faceDir(uFace,vUv*2.-1.);mat3 B=basisOf(N);float a=uRough*uRough;vec3 s=vec3(0);float w=0.;
  for(int i=0;i<28;i++){float e=(float(i)+.5)/28.,ph=float(i)*2.39996;float ct=sqrt((1.-e)/(1.+(a*a-1.)*e)),st=sqrt(1.-ct*ct);vec3 H=B*vec3(cos(ph)*st,sin(ph)*st,ct);vec3 L=reflect(-N,H);float nl=dot(N,L);if(nl>0.){s+=min(textureLod(tEnv,L,2.+uRough*4.5).rgb,vec3(20.)/P_A.x*.2)*nl;w+=nl;}}
  o=vec4(s/max(w,1e-3),1.);}`;

// view-projection of one cube face, for drawing the clouds into it
const faceVP = (f) => { const [F, R, U] = [[[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[-1, 0, 0], [0, 0, 1], [0, -1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, -1, 0]], [[0, 0, -1], [-1, 0, 0], [0, -1, 0]]][f]; const m = new Float32Array(16); for (let i = 0; i < 3; i++) { m[i * 4] = R[i]; m[i * 4 + 1] = U[i]; m[i * 4 + 2] = 0; m[i * 4 + 3] = F[i]; } return m; };

export class Sky {
  constructor() {
    this.lut = target(256, 192, ['rgba16f', 'rgba16f']); this.view = { t: this.lut.tex[0] }; this.clear = this.lut.tex[1];
    this.pView = new Program('skyview', FS_VS, VIEW_FS); this.pHigh = new Program('highcloud', FS_VS, HIGH_FS); this.pDeck = new Program('deck', FS_VS, DECK_FS); this.pEnv = new Program('env', FS_VS, ENV_FS); this.pPref = new Program('prefilter', FS_VS, PREF_FS);
    this.rawSize = 512; this.envMips = 6; this.envRaw = texture({ kind: 'cube', w: this.rawSize, h: this.rawSize, fmt: 'r11g11b10', mips: true }); this.env = texture({ kind: 'cube', w: 128, h: 128, fmt: 'r11g11b10', mips: this.envMips });
    this.rawFB = []; this.envFB = []; this.faceVP = []; for (let f = 0; f < 6; f++) { this.rawFB.push(framebuffer([{ t: this.envRaw, face: f }], null)); const l = []; for (let m = 0; m < this.envMips; m++) l.push(framebuffer([{ t: this.env, face: f, level: m }], null)); this.envFB.push(l); this.faceVP.push(faceVP(f)); }
    this.clouds = new Clouds(); this.face = 0; this.pf = 0; this.first = true;
  }
  bake() {
    this.clouds.bake();
    state.blend(null); state.depth(false, false); state.cull(null); this.high = texture({ w: 1024, h: 1024, wrap: 'repeat', mips: true, aniso: 8 }); let f = framebuffer([{ t: this.high }], null); bindTarget(f); this.pHigh.use(); fullscreen(); gl.deleteFramebuffer(f.fb); genMips(this.high);
    this.deck = texture({ w: 1024, h: 1024, wrap: 'repeat', mips: true, aniso: 8 }); f = framebuffer([{ t: this.deck }], null); bindTarget(f); this.pDeck.use(); fullscreen(); gl.deleteFramebuffer(f.fb); genMips(this.deck);
  }
  // samplers every shader with SKYPAINT needs
  get tex() { return { tSkyView: this.lut.tex[0], tSkyClear: this.clear, tHigh: this.high, tDeck: this.deck }; }
  // sky look-up each frame, one reflection face per frame. drawClouds(vp, fb) paints the cumulus into a face.
  update(drawClouds) {
    state.blend(null); state.depth(false, false); state.cull(null); bindTarget(this.lut); this.pView.use(); fullscreen();
    // one reflection face per frame, its blurred versions on the frame after
    this.odd = !this.odd; const n = this.first ? 6 : this.odd ? 1 : 0; for (let k = 0; k < n; k++) { const f = this.face; bindTarget(this.rawFB[f]); this.pEnv.use({ ...this.tex, uFace: f }); fullscreen(); if (drawClouds && f !== 3) drawClouds(this.faceVP[f], this.rawFB[f]); this.face = (f + 1) % 6; }
    if (this.first || (n && (this.face === 0 || this.face === 3))) genMips(this.envRaw);
    const list = this.first ? [0, 1, 2, 3, 4, 5] : n ? [] : [this.pf]; for (const f of list) for (let m = 0; m < this.envMips; m++) { bindTarget(this.envFB[f][m]); this.pPref.use({ uFace: f, tEnv: this.envRaw, uRough: m / (this.envMips - 1) }); fullscreen(); }
    if (!n || this.first) this.pf = (this.pf + 1) % 6; this.first = false;
  }
}
