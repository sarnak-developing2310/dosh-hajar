// The finish: painterly grouping, eye adaptation, motion blur, glow, sun rays, lens flare, film grade.
import { gl, Program, target, bindTarget, fullscreen, FS_VS, genMips, state } from '../core/gl.js';
import { FRAME, UTIL, VIEW } from '../glsl/common.js';
import { REPROJ, COPY_FS } from '../glsl/passes.js';
import { smooth } from '../core/math.js';

// Painter's eye: of four small windows round a pixel the calmest one gives the colour, so texture melts into flat strokes and
// outlines stay sharp. People (kind 1), lettering (gCrisp) and the very near stay as drawn.
const PAINT_FS = FRAME + UTIL + VIEW + `in vec2 vUv;out vec4 o;uniform sampler2D tCol,tDepth,tG1,tG2,tExpo;uniform vec4 uP; // amount near, far, on the sky, radius in pixels
void main(){vec2 px=1./vec2(textureSize(tCol,0));vec3 c=texture(tCol,vUv).rgb;float keep=0.,d=0.;ivec2 mx=ivec2(uRes.xy)-1,ip=ivec2(vUv*uRes.xy);
  for(int i=0;i<5;i++){ivec2 q=clamp(ip+(i==0?ivec2(0):i==1?ivec2(1,1):i==2?ivec2(-1,1):i==3?ivec2(1,-1):ivec2(-1,-1)),ivec2(0),mx);float e=texelFetch(tDepth,q,0).r;d=max(d,e);if(e<=0.)continue;vec4 g=texelFetch(tG2,q,0);int k=int(texelFetch(tG1,q,0).w*3.+.5);if(g.a<.5||k==1&&!(g.z>.1&&g.z<.27))keep=1.;}
  float z=d>0.?viewZ(d):1e9;float k=d>0.?mix(uP.x,uP.y,smoothstep(12.,160.,z)):uP.z;k*=1.-keep;if(k<.02){o=vec4(c,1.);return;}
  float ex=texelFetch(tExpo,ivec2(0),0).r;vec2 r=px*uP.w;vec3 acc=vec3(0);float ws=0.;
  for(int q=0;q<4;q++){vec2 s=vec2(q&1,q>>1)*2.-1.;vec3 m=vec3(0),v=vec3(0);
    #define T(x,y) {vec3 t=texture(tCol,vUv+s*vec2(x,y)*r).rgb*ex;t/=1.+max(t.r,max(t.g,t.b));m+=t;v+=t*t;}
    T(.12,.12) T(.62,.18) T(.18,.62) T(.70,.70) T(1.05,.36) T(.36,1.05)
    m/=6.;v=abs(v/6.-m*m);float w=1./(1e-7+pow(v.r+v.g+v.b,2.2)*9e5+1e-5);acc+=m*w;ws+=w;}
  acc/=ws;acc/=max(1.-max(acc.r,max(acc.g,acc.b)),.02);o=vec4(mix(c,acc/ex,k),1.);}`;

const MBLUR_FS = FRAME + UTIL + VIEW + `in vec2 vUv;out vec4 o;uniform sampler2D tCol,tDepth,tVel;uniform float uAmt;
` + REPROJ + `
void main(){ivec2 ip=ivec2(vUv*uRes.xy);float d=texelFetch(tDepth,ip,0).r;vec2 v=motion(vUv,ip,d)*uAmt;float l=length(v*uRes.xy);vec3 c=texture(tCol,vUv).rgb;if(l<1.6){o=vec4(c,1.);return;}float mx=uRes.x*.03;if(l>mx)v*=mx/l;float nz=noiseT(gl_FragCoord.xy)-.5;vec3 s=c;float w=1.;
  for(int i=-3;i<=3;i++){if(i==0)continue;vec2 u=vUv+v*((float(i)+nz)/7.);if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))continue;ivec2 q=ivec2(u*uRes.xy);float dq=texelFetch(tDepth,q,0).r;float m=texelFetch(tVel,q,0).r<50.&&dq>d*1.02?0.06:1.;s+=texture(tCol,u).rgb*m;w+=m;}o=vec4(s/w,1.);}`;

const DOWN_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform float uFirst;
void main(){vec2 t=1./vec2(textureSize(tA,0));vec3 s=vec3(0);float w=0.;
  #define S(x,y,k) {vec3 c=texture(tA,vUv+vec2(x,y)*t).rgb;float q=k;if(uFirst>.0){q/=1.+max(c.r,max(c.g,c.b))*uFirst;}s+=c*q;w+=q;}
  S(0,0,.125) S(-2,-2,.03125) S(2,-2,.03125) S(-2,2,.03125) S(2,2,.03125) S(-2,0,.0625) S(2,0,.0625) S(0,-2,.0625) S(0,2,.0625) S(-1,-1,.125) S(1,-1,.125) S(-1,1,.125) S(1,1,.125)
  o=vec4(min(s/w,vec3(600.)),1.);}`;
const UP_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform float uR;
void main(){vec2 t=uR/vec2(textureSize(tA,0));vec3 s=texture(tA,vUv).rgb*4.;s+=(texture(tA,vUv+vec2(t.x,0)).rgb+texture(tA,vUv-vec2(t.x,0)).rgb+texture(tA,vUv+vec2(0,t.y)).rgb+texture(tA,vUv-vec2(0,t.y)).rgb)*2.;s+=texture(tA,vUv+t).rgb+texture(tA,vUv-t).rgb+texture(tA,vUv+vec2(t.x,-t.y)).rgb+texture(tA,vUv+vec2(-t.x,t.y)).rgb;o=vec4(s/16.,1.);}`;

// Bright sky near the sun, with clouds, roofs and leaves cut out of it, then smeared away from the sun in two steps
const RAY0_FS = FRAME + UTIL + VIEW + `in vec2 vUv;out vec4 o;uniform sampler2D tCol,tDepth;uniform vec3 uSunS;
void main(){vec2 a=1./vec2(textureSize(tDepth,0));float sky=0.;for(int i=0;i<4;i++)sky+=step(textureLod(tDepth,vUv+a*(vec2(i&1,i>>1)*4.-2.),0.).r,0.);sky*=.25;vec3 c=texture(tCol,vUv).rgb*P_A.x;vec2 q=(vUv-uSunS.xy)*vec2(uRes.x/uRes.y,1.);float r=length(q);float l=smoothstep(.55,1.9,max(c.r,max(c.g,c.b)));o=vec4(vec3(sky*l*exp(-r*2.4)),1.);}`;
const RAY_FS = UTIL + `in vec2 vUv;out vec4 o;uniform sampler2D tA;uniform vec3 uSunS;uniform float uLen;
void main(){vec2 d=(uSunS.xy-vUv)*uLen;float s=0.,w=0.;for(int i=0;i<10;i++){float t=float(i)/10.;float k=1.-t*.55;s+=texture(tA,vUv+d*t).r*k;w+=k;}o=vec4(vec3(s/w),1.);}`;

const LUMA_FS = `in vec2 vUv;out vec4 o;uniform sampler2D tA;void main(){vec3 c=texture(tA,vUv).rgb;float l=dot(c,vec3(.2126,.7152,.0722));vec2 q=vUv-.5;float w=exp(-dot(q,q)*3.);o=vec4(log2(clamp(l,1e-4,60.))*w,w,0,1);}`;
const EXPO_FS = FRAME + `out vec4 o;uniform sampler2D tL,tPrev;uniform float uBias,uReset;
// The colour script sets the exposure. The eye only opens or closes when the picture is far from what that moment expects: a dark room, a lane at noon.
void main(){vec2 s=textureLod(tL,vec2(.5),20.).rg;float l=exp2(s.r/max(s.g,1e-3));float want=mix(.075,.24,P_C.x);float q=log2(max(l*P_A.x,1e-5)/want);float a=-sign(q)*max(abs(q)-1.1,0.)*(q<0.?.80:.45);a=clamp(a,-1.0,3.4);float e=P_A.x*exp2(a)*uBias;float p=texelFetch(tPrev,ivec2(0),0).r;float r=e<p?3.2:1.3;o=vec4(uReset>.5||p<=0.?e:mix(e,p,exp(-uCamDelta.w*r)),l,0,1);}`;

const FINAL_FS = FRAME + UTIL + `in vec2 vUv;out vec4 o;uniform sampler2D tCol,tBloom,tWide,tExpo,tDist,tRay,tRay0;uniform vec2 uOut;uniform vec4 uFx; // vignette, aberration, sharpen, -
uniform vec4 uFx2; // damage, boost, grain, fade
uniform vec3 uSunS; // sun on the screen, and how far it is from the edge
uniform float uSplit;uniform vec4 uGrade;uniform vec3 uLift,uGain; // saturation, contrast, glow, flare
// ghosts, a thin horizontal streak and a soft veil, all only as strong as the part of the sun that clouds and roofs leave free
vec3 flare(vec2 uv){if(uSunS.z<.01)return vec3(0);vec2 s=uSunS.xy;float free=textureLod(tRay0,s,1.).r;if(free<.01)return vec3(0);float asp=uOut.x/uOut.y;vec2 ax=.5-s;vec3 r=vec3(0);
  for(int i=0;i<6;i++){float f=float(i);float t=.35+f*.38;vec2 c=s+ax*t*2.;float rd=.014+.045*hash11(f+2.);vec2 q=(uv-c)*vec2(asp,1.);float dd=length(q);float a=atan(q.y,q.x);dd*=1.+.035*cos(a*7.+.4);float ring=smoothstep(rd,rd*.90,dd)*(.30+.70*smoothstep(rd*.45,rd,dd));r+=ring*mix(vec3(1.,.62,.34),vec3(.38,.74,1.),hash11(f*3.1))*.030;}
  vec2 q=(uv-s)*vec2(asp,1.);r+=P_GLOWT.rgb*P_A.x*(.085*exp(-abs(q.y)*170.)*exp(-abs(q.x)*2.6)+.030*exp(-abs(q.y)*46.)*exp(-abs(q.x)*1.4));float an=atan(q.y,q.x);r+=P_GLOWT.rgb*P_A.x*.10*exp(-length(q)*7.)*(.6+.4*pow(abs(cos(an*4.+.3)),14.));return r*uSunS.z*free;}
void main(){vec2 uv=vUv;uv+=clamp(texture(tDist,uv).rg,vec2(-.12),vec2(.12));vec2 c=uv-.5;float r2=dot(c,c);float ex=texelFetch(tExpo,ivec2(0),0).r*uMisc.x;vec2 px=1./uOut;vec3 col;
  float ab=uFx.y*r2;if(ab>.00004){col.r=texture(tCol,uv-c*ab).r;col.g=texture(tCol,uv).g;col.b=texture(tCol,uv+c*ab).b;}else col=texture(tCol,uv).rgb;
  vec3 n=texture(tCol,uv+vec2(px.x,0)).rgb,s=texture(tCol,uv-vec2(px.x,0)).rgb,e=texture(tCol,uv+vec2(0,px.y)).rgb,w=texture(tCol,uv-vec2(0,px.y)).rgb;
  {vec3 a=col*ex,b=(n+s+e+w)*.25*ex;float la=lum(a),lb=lum(b);float k=(la-lb)/(1.+max(la,lb))*uFx.z;col*=clamp(1.+k/max(la,.03),.80,1.24);}
  // glow: a clean near halo and a wide warm one, as light spreads in the film base
  vec3 b1=texture(tBloom,uv).rgb,b2=texture(tWide,uv).rgb;float nt=uSunCol.w;col=mix(col,b1,(.045+.025*nt)*uGrade.z);vec3 hot=b2*smoothstep(1.3,3.4,max(b2.r,max(b2.g,b2.b))*ex)*(1.-.45*nt)+max(b2-vec3(.70/ex),0.)*nt*.7;col+=hot*vec3(1.10,.80,.62)*(.10+.12*nt)*uGrade.z+b1*.012;col*=ex;
  col+=P_GLOWT.rgb*P_A.x*texture(tRay,uv).r*uSunS.z*.16*P_WATS.w;col+=flare(uv)*uGrade.w;
  col*=1.-uFx.x*smoothstep(.10,.62,r2)*.85;col=filmCurve(col);
  // grade: the script's shade colour lifts the blacks, its light colour tints the whites
  float l0=lum(col);col*=mix(vec3(1),uGain,smoothstep(.15,.8,l0));col+=uLift*.60*pow(1.-sat(l0*2.4),2.);col=sat(col);col=mix(1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,col*12.92,step(col,vec3(.0031308)));
  float l=lum(col);
  // pale colours gain more than strong ones; shade leans to the script's shade colour, light to its warm side
  {float mx=max(col.r,max(col.g,col.b)),mn=min(col.r,min(col.g,col.b));col=mix(vec3(l),col,uGrade.x*(1.+.20*(1.-smoothstep(.08,.55,mx-mn))));vec3 cs=mix(vec3(1),(uLift+.12)/max(lum(uLift+.12),1e-3),.16),cw=mix(vec3(1),vec3(1.045,1.005,.93),uSplit);float k=smoothstep(.12,.72,l);col*=mix(cs,cw,k);col*=l/max(lum(col),1e-3)*.6+.4;}col=mix(col,col*col*(3.-2.*col),(uGrade.y-1.)*2.);col=sat(col);
  // grain, stronger in the middle tones
  float g=hash12(gl_FragCoord.xy+fract(uCam.w)*917.)-.5;col+=g*(.016*uFx2.z*(.4+1.6*l*(1.-l))+.004);
  if(uFx2.x>0.)col=mix(col,vec3(.75,.05,.02)*(.4+l),uFx2.x*smoothstep(.08,.5,r2)*.75);col*=1.-uFx2.w;o=vec4(col,1.);}`;

export class Post {
  constructor() {
    const P = (n, f) => new Program(n, FS_VS, f); this.pPaint = P('paint', PAINT_FS); this.pCopy = P('copy', COPY_FS); this.pMB = P('mblur', MBLUR_FS); this.pDown = P('down', DOWN_FS); this.pUp = P('up', UP_FS); this.pRay0 = P('ray0', RAY0_FS); this.pRay = P('ray', RAY_FS); this.pLuma = P('luma', LUMA_FS); this.pExpo = P('expo', EXPO_FS); this.pFinal = P('final', FINAL_FS);
    this.luma = target(128, 128, ['rg16f'], { mips: true }); this.expo = [target(1, 1, ['rgba16f'], { filter: 'nearest' }), target(1, 1, ['rgba16f'], { filter: 'nearest' })]; this.ex = 0; this.bloom = []; this.up = [];
  }
  get exposure() { return this.expo[this.ex].t; }
  resize(w, h) {
    this.w = w; this.h = h; [this.a, this.b, this.r0, this.r1, this.r2, ...this.bloom, ...this.up].forEach((t) => t && t.free()); this.a = target(w, h, ['r11g11b10']); this.b = target(w, h, ['r11g11b10']); this.bloom = []; let bw = w >> 1, bh = h >> 1; for (let i = 0; i < 7 && bw > 8 && bh > 8; i++) { this.bloom.push(target(bw, bh, ['r11g11b10'])); bw >>= 1; bh >>= 1; } this.up = this.bloom.slice(0, -1).map((b) => target(b.w, b.h, ['r11g11b10']));
    const q = [w >> 2, h >> 2]; this.r0 = target(q[0], q[1], ['r8'], { mips: 3 }); this.r1 = target(q[0], q[1], ['r8']); this.r2 = target(q[0], q[1], ['r8']);
  }
  // o: {src, depth, g1, g2, vel, dist, cut, first, sun:[x,y,k]}
  run(R, o) {
    const q = R.q, F = R.fx, L = R.palette, e0 = this.expo[this.ex], e1 = this.expo[this.ex ^ 1]; let src = o.src; state.blend(null); state.depth(false, false);
    bindTarget(this.luma); this.pLuma.use({ tA: src }); fullscreen(); genMips(this.luma.t); bindTarget(e1); this.pExpo.use({ tL: this.luma.t, tPrev: e0.t, uBias: F.bias, uReset: o.first ? 1 : 0 }); fullscreen(); this.ex ^= 1;
    if (q.paint > 0 && F.paint > 0.01) { const k = F.paint; bindTarget(this.a); this.pPaint.use({ tCol: src, tDepth: o.depth, tG1: o.g1, tG2: o.g2, tExpo: e1.t, uP: [0.55 * k, 0.80 * k, 0.35 * k, (q.paint * this.h) / 900] }); fullscreen(); src = this.a.t; }
    // rain, dust and other fine strokes go on top of the smoothed picture
    if (o.over) { if (src !== this.a.t) { bindTarget(this.a); this.pCopy.use({ tA: src }); fullscreen(); src = this.a.t; } else bindTarget(this.a); o.over(); state.blend(null); }
    if (F.mblur > 0.01 && !o.cut) { bindTarget(this.b); this.pMB.use({ tCol: src, tDepth: o.depth, tVel: o.vel, uAmt: F.mblur }); fullscreen(); src = this.b.t; }
    let s = src; this.bloom.forEach((b, i) => { bindTarget(b); this.pDown.use({ tA: s, uFirst: i ? 0 : R.ev * 0.10 }); fullscreen(); s = b.t; });
    for (let i = this.bloom.length - 2; i >= 0; i--) { bindTarget(this.up[i]); this.pUp.use({ tA: s, uR: 1.0 }); fullscreen(); state.blend('add'); gl.blendColor(0.55, 0.55, 0.55, 1); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE_MINUS_CONSTANT_COLOR); this.pUp.use({ tA: this.bloom[i].t, uR: 0 }); fullscreen(); state.blend(null); s = this.up[i].t; }
    const sun = o.sun, on = sun[2] > 0.01; if (on) { bindTarget(this.r0); this.pRay0.use({ tCol: this.bloom[0].t, tDepth: o.depth, uSunS: sun }); fullscreen(); genMips(this.r0.t); bindTarget(this.r1); this.pRay.use({ tA: this.r0.t, uSunS: sun, uLen: 0.62 }); fullscreen(); bindTarget(this.r2); this.pRay.use({ tA: this.r1.t, uSunS: sun, uLen: 0.075 }); fullscreen(); }
    bindTarget(null); this.pFinal.use({ tDist: o.dist, tCol: src, tBloom: this.up[0].t, tWide: this.up[Math.min(3, this.up.length - 1)].t, tExpo: e1.t, tRay: on ? this.r2.t : R.black, tRay0: on ? this.r0.t : R.black, uOut: [this.w, this.h], uFx: [F.vignette, F.aberr, F.sharpen, 0], uFx2: [F.damage, F.boost, F.grain, F.fade], uSunS: on ? sun : [0, 0, 0], uSplit: (0.35 + 0.65 * smooth(26, 6, L.el) * smooth(-4, 2, L.el)) * (1 - 0.7 * smooth(0.3, 0.9, L.w.deck)), uGrade: [L.sat, L.con, L.num('bloom'), 0.55 + 0.6 * smooth(20, 4, L.el)], uLift: L.col('lift'), uGain: L.col('gain') }); fullscreen();
  }
}
