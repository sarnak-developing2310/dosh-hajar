// Cumulus as sculpted sheets. At load every cloud is modelled once in 3D (thousands of round puffs piled on each other,
// plus fine billows), and a picture is taken of how light from six sides reaches it. In the game these pictures are hung
// in the sky as sheets and lit from the real sun with the colours of render/palette.js, so one cloud can be
// white at noon, on fire from below at sunset and blue under the moon.
import { gl, Program, texture, target, framebuffer, bindTarget, fullscreen, FS_VS, genMips, freeTex, state, buffer, vao } from '../core/gl.js';
import { FRAME, UTIL, SKYLOOK } from '../glsl/common.js';
import { rng, clamp, sat, smooth, DEG } from '../core/math.js';

// ------------------------------------------------------------------ the pictures: place in the atlas and shape
// kind, x, y, w, h (pixels), tilt = how far below the cloud the painter stands (degrees)
export const ATLAS = [2048, 3072];
export const CELLS = [
  { k: 'tower', x: 0, y: 0, w: 1024, h: 1024, tilt: 5, seed: 11 }, { k: 'tower', x: 1024, y: 0, w: 1024, h: 1024, tilt: 5, seed: 27 },
  { k: 'anvil', x: 0, y: 1024, w: 1024, h: 1024, tilt: 4, seed: 5 },
  { k: 'heap', x: 1024, y: 1024, w: 512, h: 512, tilt: 18, seed: 3 }, { k: 'heap', x: 1536, y: 1024, w: 512, h: 512, tilt: 18, seed: 8 }, { k: 'heap', x: 1024, y: 1536, w: 512, h: 512, tilt: 24, seed: 14 }, { k: 'heap', x: 1536, y: 1536, w: 512, h: 512, tilt: 24, seed: 21 },
  { k: 'puff', x: 0, y: 2048, w: 512, h: 256, tilt: 24, seed: 31 }, { k: 'puff', x: 512, y: 2048, w: 512, h: 256, tilt: 24, seed: 36 }, { k: 'puff', x: 1024, y: 2048, w: 512, h: 256, tilt: 20, seed: 44 }, { k: 'puff', x: 1536, y: 2048, w: 512, h: 256, tilt: 20, seed: 52 },
  { k: 'bank', x: 0, y: 2304, w: 1024, h: 256, tilt: 2, seed: 61 }, { k: 'bank', x: 1024, y: 2304, w: 1024, h: 256, tilt: 2, seed: 75 },
  { k: 'under', x: 0, y: 2560, w: 512, h: 512, tilt: 88, seed: 81 }, { k: 'under', x: 512, y: 2560, w: 512, h: 512, tilt: 88, seed: 93 }, { k: 'under', x: 1024, y: 2560, w: 512, h: 512, tilt: 88, seed: 97 }, { k: 'under', x: 1536, y: 2560, w: 512, h: 512, tilt: 88, seed: 99 },
];
const byKind = (k) => CELLS.map((c, i) => (c.k === k ? i : -1)).filter((i) => i >= 0);
export const KIND = { tower: byKind('tower'), anvil: byKind('anvil'), heap: byKind('heap'), puff: byKind('puff'), bank: byKind('bank'), under: byKind('under') };

// ------------------------------------------------------------------ modelling: puffs on puffs on puffs
// Units: half the width of the picture = 1. Returns [x, y, z, r] of every puff and the box they fill.
function model(cell) {
  const R = rng(cell.seed * 7919), a = [], out = []; const rnd = (p, q) => p + (q - p) * R(); const k = cell.k;
  const dir = (up) => { for (;;) { const x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1), l = Math.hypot(x, y, z); if (l > 0.1 && l < 1 && y / l > up) return [x / l, y / l, z / l]; } };
  // one rising column of big domes: wide foot, waist, swollen head
  const column = (x, z, h, r, lean = 0) => { let y = r * 0.35; const n = Math.max(1, Math.round(h / (r * 0.62))); for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 1; const s = r * (1.12 - 0.42 * Math.sin(t * 2.3) + 0.26 * t * t) * rnd(0.82, 1.12); a.push([x + lean * t * h + rnd(-0.2, 0.2) * r, y, z + rnd(-0.25, 0.25) * r, s]); y += (h - r) / Math.max(1, n - 1); } };
  let H = 2, hz = 0.8, top = 1;
  if (k === 'tower') { const m = rnd(-0.18, 0.18), s = R() < 0.5 ? -1 : 1; column(m, 0, 1.72, 0.36, 0.05 * s); column(m + 0.30 * s, 0.14, 1.34, 0.29, 0.03 * s); column(m - 0.36 * s, 0.05, 1.08, 0.27, -0.04 * s); column(m + 0.60 * s, 0.02, 0.76, 0.21); column(m - 0.62 * s, 0.10, 0.58, 0.19); column(m + 0.10, 0.32, 0.72, 0.24); column(m - 0.16 * s, 0.38, 0.46, 0.20); for (let i = 0; i < 9; i++) column(rnd(-0.86, 0.86), rnd(-0.15, 0.42), rnd(0.12, 0.34), rnd(0.10, 0.17)); hz = 0.75; }
  else if (k === 'anvil') { column(-0.05, 0, 1.45, 0.33, 0.04); column(0.26, 0.1, 1.15, 0.25); column(-0.34, 0.08, 0.95, 0.24); column(0.5, 0.05, 0.6, 0.18); column(-0.58, 0.1, 0.5, 0.17); column(0.05, 0.3, 0.55, 0.2); for (let i = 0; i < 8; i++) column(rnd(-0.8, 0.8), rnd(-0.1, 0.4), rnd(0.12, 0.3), rnd(0.1, 0.16)); hz = 0.75; }
  else if (k === 'heap') { H = 1.55; const n = 5 + Math.floor(R() * 3), m = rnd(-0.25, 0.25); for (let i = 0; i < n; i++) { const x = -0.74 + (1.48 * (i + rnd(0.2, 0.8))) / n, q = Math.exp(-((x - m) ** 2) / 0.22); column(x, rnd(-0.2, 0.3), 0.26 + 0.92 * q * rnd(0.75, 1.1), 0.17 + 0.13 * q); } for (let i = 0; i < 6; i++) column(rnd(-0.8, 0.8), rnd(0, 0.45), rnd(0.1, 0.28), rnd(0.10, 0.16)); hz = 0.7; }
  else if (k === 'puff') { H = 0.82; const n = 5 + Math.floor(R() * 3), m = rnd(-0.35, 0.35); for (let i = 0; i < n; i++) { const x = -0.7 + (1.4 * (i + rnd(0.15, 0.85))) / n, q = Math.exp(-((x - m) ** 2) / 0.2); column(x, rnd(-0.15, 0.2), 0.14 + 0.42 * q * rnd(0.7, 1.15), 0.10 + 0.10 * q); } hz = 0.5; }
  else if (k === 'bank') { H = 0.46; for (let i = 0; i < 46; i++) { const x = -0.95 + (1.9 * (i + R())) / 46, q = 0.22 + 0.78 * Math.pow(Math.abs(Math.sin(x * 3.7 + cell.seed) * Math.sin(x * 7.9 + cell.seed * 1.7)), 0.7), e = 1 - Math.pow(Math.abs(x), 6); column(x, rnd(-0.1, 0.12), (0.05 + 0.33 * q * rnd(0.7, 1.15)) * e, rnd(0.035, 0.05) + 0.045 * q); } hz = 0.22; }
  else { H = 0.5; hz = 1; const n = 13; for (let i = 0; i < n; i++) { const an = rnd(0, 6.283), rr = Math.sqrt(R()) * 0.62; a.push([Math.cos(an) * rr, rnd(0.08, 0.2), Math.sin(an) * rr, rnd(0.16, 0.30) * (1.1 - 0.5 * rr)]); } }
  // cauliflower: two generations of smaller domes growing out of the big ones
  const cap = k === 'bank' ? 2 : 1; for (const [x, y, z, r] of a) { out.push([x, y, z, r]); const n1 = k === 'bank' ? 7 : 15; for (let i = 0; i < n1; i++) { const d = dir(k === 'under' ? -0.6 : -0.25), s = r * rnd(0.34, 0.58), q = r * rnd(0.72, 0.98); const c = [x + d[0] * q, y + d[1] * q, z + d[2] * q, s]; if (c[1] < s * 0.2) continue; out.push(c); const n2 = cap > 1 ? 3 : 7; for (let j = 0; j < n2; j++) { const e = dir(-0.7), w = [e[0] + d[0] * 1.3, e[1] + d[1] * 1.3, e[2] + d[2] * 1.3], l = Math.hypot(...w) || 1, s2 = s * rnd(0.32, 0.55), q2 = s * rnd(0.74, 1.02); const g = [c[0] + (w[0] / l) * q2, c[1] + (w[1] / l) * q2, c[2] + (w[2] / l) * q2, s2]; if (g[1] > 0.02) out.push(g); } } }
  // loose tufts that have torn off
  for (let i = 0; i < (k === 'bank' ? 10 : 16); i++) { const p = out[Math.floor(R() * out.length)], d = dir(-0.2), s = rnd(0.012, 0.035) * (k === 'bank' ? 0.6 : 1), q = p[3] + s * rnd(1.2, 3.5); for (let j = 0; j < 4; j++) out.push([p[0] + d[0] * q + rnd(-2, 2) * s, Math.max(0.03, p[1] + d[1] * q + rnd(-0.6, 0.6) * s), p[2] + d[2] * q * 0.5, s * rnd(0.6, 1.2)]); }
  // fit into the picture
  let mx = 0, my = 0, mz = 0; for (const p of out) { mx = Math.max(mx, Math.abs(p[0]) + p[3]); my = Math.max(my, p[1] + p[3]); mz = Math.max(mz, Math.abs(p[2]) + p[3]); } const f = Math.min(0.93 / mx, (H * (k === 'anvil' ? 0.80 : 0.94)) / my, (hz * 0.96) / mz); for (const p of out) for (let i = 0; i < 4; i++) p[i] *= f; top = my * f;
  return { puffs: out, box: [1, H, hz], top };
}

// ------------------------------------------------------------------ GLSL for the pictures
const NOISE3 = UTIL + `in vec2 vUv;out vec4 o;uniform float uZ;
float wo(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);float d=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z);vec3 q=g+.12+.76*hash33(mod(i+g,n)+n*3.1)-f;d=min(d,dot(q,q));}return sat(1.-d*1.15);}
float vn(vec3 p,float n){p*=n;vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
#define C(a,b,c) hash13(mod(i+vec3(a,b,c),n)+n)
return mix(mix(mix(C(0,0,0),C(1,0,0),f.x),mix(C(0,1,0),C(1,1,0),f.x),f.y),mix(mix(C(0,0,1),C(1,0,1),f.x),mix(C(0,1,1),C(1,1,1),f.x),f.y),f.z);}
void main(){vec3 p=vec3(vUv,uZ);o=vec4(wo(p,4.),wo(p,8.),wo(p,16.),vn(p,4.)*.5+vn(p,8.)*.3+vn(p,16.)*.2);}`;
// one slice of the volume: every puff that touches it leaves its depth below the surface, the largest wins
const PUFF_VS = `layout(location=0) in vec4 iP;uniform vec3 uBox;uniform float uZ;out vec3 vD;flat out float vR;
void main(){float m=iP.w+.10,dz=uZ-iP.z;vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;if(abs(dz)>m){gl_Position=vec4(9,9,9,1);return;}vD=vec3(q*m,dz);vR=iP.w;vec2 p=iP.xy+q*m;gl_Position=vec4(p.x/uBox.x,(p.y+.1)/(uBox.y+.1)*2.-1.,.5,1.);}`;
const PUFF_FS = `in vec3 vD;flat in float vR;out vec4 o;void main(){o=vec4(vR-length(vD),0,0,1);}`;
const SHOT_FS = UTIL + `in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
uniform sampler3D tS,tN;uniform vec3 uBox;uniform vec4 uCam2;uniform vec4 uK;uniform vec3 uSeed; // uCam2: tilt, lower edge, height, top of the cloud   uK: billow size, crispness, anvil, base ragged
float body(vec3 p){vec3 q=vec3(p.x/uBox.x*.5+.5,(p.y+.1)/(uBox.y+.1),p.z/uBox.z*.5+.5);vec3 e=max(abs(q-.5)-.5,0.)*vec3(uBox.x*2.,uBox.y+.1,uBox.z*2.);return -texture(tS,q).r+length(e);}
float bil(vec3 p,float lod){vec4 a=texture(tN,p*1.55*uK.x+uSeed);vec4 b=texture(tN,p*5.3*uK.x+uSeed.zxy);return ((a.r-.52)*.060+(a.g-.52)*.040+(a.b-.52)*.020+(b.r-.5)*.017+(b.g-.5)*.010+(b.b-.5)*.006)/uK.x;}
float map(vec3 p){float d=body(p);float h=sat(p.y/.35);d-=bil(p,0.)*mix(.55,1.15,h);
  if(uK.z>.5){float y=p.y-1.55;vec4 n=texture(tN,vec3(p.x*.34,p.y*1.9,p.z*.5)+uSeed);vec4 n2=texture(tN,vec3(p.x*.9,p.y*5.,p.z*1.7)+uSeed.yzx);float x=p.x-.16;float r=length(vec2(x*(x>0.?1.16:1.30),p.z*1.25));
    float th=.17*exp(-r*r*3.2)+.055*(1.-smoothstep(.35,1.,r));float top=y-.05-.05*exp(-r*r*7.);float bot=-(y+th+.10*smoothstep(.1,.9,r)*(n.a-.35));float s=max(top,bot)-(n.a-.5)*.09-(n2.a-.5)*.05;s=max(s,(r-.86-(n.a-.5)*.55-(n2.a-.5)*.22)*.55);
    float k=.20;float hh=sat(.5+.5*(s-d)/k);d=mix(s,d,hh)-k*hh*(1.-hh);}
  float fl=.02+.03*(texture(tN,vec3(p.x*.7,.3,p.z*.7)+uSeed).a-.5)*uK.w;d=max(d,(fl-p.y)*.9);return d;}
float den(vec3 p){float w=mix(.055,uK.y,smoothstep(.02,.30,p.y));if(uK.z>.5)w=mix(w,.13,smoothstep(1.30,1.5,p.y));return smoothstep(0.,1.,-map(p)/w);}
float cheap(vec3 p){float d=body(p)-bil(p,0.)*.9;if(uK.z>.5)d=map(p);d=max(d,.02-p.y);return sat(-d*18.);}
float lightTo(vec3 p,vec3 l){float od=0.,t=.012,s=.018;for(int i=0;i<9;i++){t+=s*.5;od+=cheap(p+l*t)*s;t+=s*.5;s*=1.62;}od*=15.;return .60*exp(-od*1.25)+.27*exp(-od*.36)+.13*exp(-od*.10);}
void main(){float ct=cos(uCam2.x),st=sin(uCam2.x);vec3 rd=vec3(0,st,-ct),up=vec3(0,ct,st);vec3 ro=vec3((vUv.x*2.-1.)*uBox.x,0,0)+up*(uCam2.y+vUv.y*uCam2.z)-rd*2.6;
  float t=0.,T=1.,dep=0.;vec3 A=vec3(0),B=vec3(0);float G=0.,mxd=0.;float jt=hash12(gl_FragCoord.xy);vec3 a0=vec3(0),b0=vec3(0);float g0=0.,nx=2.; // light is worked out at most three times along a ray
  for(int i=0;i<170;i++){vec3 p=ro+rd*t;if(t>5.4||T<.015)break;float d=map(p);if(d>.004){t+=max(d*.62,.006);continue;}
    float r=den(p);float ds=.0065+.004*jt;float a=1.-exp(-r*ds*95.);mxd=max(mxd,-body(p));
    if(a>.03&&T<nx){vec2 e=vec2(.010,0);vec3 n=normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))+1e-5);
      // creases between domes are darker, crests catch the light
      float cv=sat(map(p+n*.045)/.045)*.55+sat(map(p+n*.13)/.13)*.45;float cr=mix(.55,1.,cv);
      for(int k=0;k<6;k++){vec3 l=k==0?vec3(1,0,0):k==1?vec3(-1,0,0):k==2?vec3(0,1,0):k==3?vec3(0,-1,0):k==4?-rd:rd;float v=mix(.50,1.,smoothstep(-.35,.65,dot(n,l)))*cr*lightTo(p,l);if(k<3)a0[k]=v;else b0[k-3]=v;}g0=sat(1.-p.y/uCam2.w);nx=T>.8?.62:T>.4?.26:.0;}
    A+=a0*a*T;B+=b0*a*T;G+=T*a*g0;
    T*=1.-a;t+=ds;}
  float al=1.-T;al=sat(al*1.02);G=al*sat(.12+.62*(G/max(al,.01))+.40*sat(mxd*4.));o0=vec4(min(A*1.12,vec3(al)),al);o1=vec4(min(B*1.12,vec3(al)),G);}`;

// ------------------------------------------------------------------ hanging the sheets in the sky
const MAXN = 420, FL = 16, R_EARTH = 6371000;
// iA: foot of the cloud relative to the camera, width   iB: height, picture, mirrored, seed   iC: growth 0..1, opacity, base height above sea, lightning   iD: mode (0 upright, 1 lying overhead, 2 rain hanging below the base), relief, -, -
const SHEET_VS = FRAME + UTIL + `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iC;layout(location=3) in vec4 iD;uniform mat4 uVP;uniform vec4 uCell[CN];uniform vec4 uCell2[CN];
out vec2 vQ;out vec3 vP;flat out vec4 vR,vG,vK;flat out vec3 vL,vX,vY,vZ;out float vAlt;
void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);int c=int(iB.y+.5);vec4 e=uCell[c],f=uCell2[c];float grow=iC.x;float W=iA.w*mix(.72,1.,grow),H=iB.x*mix(.50,1.,smoothstep(0.,1.,grow));vec3 C=iA.xyz;
  vec3 dir=normalize(C+vec3(0,H*.4,0));vec3 X,Y,Z;
  if(iD.x>1.5){X=normalize(vec3(-dir.z,0,dir.x));Z=-dir;Y=vec3(0,1,0);vP=C+X*((q.x-.5)*W+(1.-q.y)*iB.x*.35*sign(X.x+X.z+1e-4))-Y*(1.-q.y)*iB.x;}
  else if(iD.x>.5){float a=iB.w*6.283;X=vec3(cos(a),0,sin(a));Y=vec3(-sin(a),0,cos(a));Z=vec3(0,-1,0);vP=C+X*(q.x-.5)*W+Y*(q.y-.5)*W;}
  else{X=normalize(vec3(-dir.z,0,dir.x));Z=-dir;Y=cross(Z,X);if(Y.y<0.)Y=-Y;vP=C+X*(q.x-.5)*W+Y*(q.y-f.x)*H;}
  vX=X;vY=Y;vZ=Z;vQ=q;vR=e;vG=vec4(iC.x,iC.y,iB.z,iB.w);vK=vec4(iC.w,iD.x,iC.z,iD.y);vAlt=iC.z+(iD.x>.5?0.:max(q.y-f.x,0.)*H);
  gl_Position=uVP*vec4(vP,1.);
#ifdef CLIP01
  gl_Position.z=0.;
#else
  gl_Position.z=-gl_Position.w;
#endif
}`;
const SHEET_FS = FRAME + UTIL + SKYLOOK + `in vec2 vQ;in vec3 vP;flat in vec4 vR,vG,vK;flat in vec3 vL,vX,vY,vZ;in float vAlt;out vec4 o;uniform sampler2D tC0,tC1;uniform vec4 uBoil;uniform float uLod; // uBoil: clock, strength
// air between here and there
vec3 inAir(vec3 c,vec3 V,float t,float k){float H=900.,e=max(V.y,0.)+.012,od=uWeather.z*H*(1.-exp(-t*e/H))/e*k,T=exp(-od);vec3 fc=skyLut(normalize(vec3(V.x,max(V.y,.004),V.z)));vec3 nc=mix(fc,P_FOGN.rgb,.38*exp(-od*.5));return mix(mix(nc,fc,smoothstep(.3,.9,1.-T)),c,pow(vec3(T),vec3(.88,1.,1.14)));}
// a curtain of rain seen from far away: soft folds and fine threads, some of it drying up before it reaches the ground
void curtain(){vec2 q=vQ;float ph=uBoil.x,s=vG.w*91.;float bend=(1.-q.y)*(.10+.12*vG.w);float x=q.x+bend*.3*(vnoise(vec2(q.y*2.,s+ph))-.5);float fold=vnoise(vec2(x*5.+s,q.y*.6-ph*.5)),fine=vnoise(vec2(x*46.+s,q.y*1.5+ph*3.))*.6+vnoise(vec2(x*120.+s,q.y*2.5+ph*5.))*.4;
  float al=smoothstep(0.,.30,q.x)*smoothstep(1.,.70,q.x)*smoothstep(.18,.62,fold+.16)*(.55+.45*fine)*smoothstep(1.,.86,q.y)*mix(1.,smoothstep(.0,.55,q.y+fold*.5),.55);if(al<.01)discard;
  vec3 V=normalize(vP);float ang=acos(clamp(dot(V,P_SUN0.xyz),-1.,1.)),tw=smoothstep(-.20,-.02,P_A.w);vec3 c=mix(P_BASE.rgb,P_SHADE.rgb,.25+.4*fine)*mix(.80,.92,q.y);c=mix(c,P_GLOWW.rgb+P_FOGF.rgb*.6,.62*exp(-ang*1.9)*tw*smoothstep(.45,.0,P_A.w));c+=uMisc.y*vec3(.5,.6,.9)*.3/P_A.x;
  c=inAir(c,V,length(vP),vK.w*mix(1.,.5,smoothstep(.30,.02,P_A.w)*tw));al*=vG.y*.92;o=vec4(c*al,al);}
void main(){if(vK.y>1.5){curtain();return;}
  // slow boiling: the picture is bent by noise that rises through it
  vec2 q=vQ;float ph=uBoil.x+vG.w*37.;vec2 n1=vec2(vnoise(q*5.+vec2(vG.w*91.,-ph)),vnoise(q*5.+vec2(13.+vG.w*57.,-ph*1.13)))-.5;vec2 n2=vec2(vnoise(q*15.+vec2(vG.w*33.,-ph*2.3)),vnoise(q*15.+vec2(7.,-ph*2.1+vG.w*71.)))-.5;
  float up=vK.y>.5?1.:smoothstep(.10,.45,q.y);q+=(n1*.050+n2*.016)*uBoil.y*(.25+.75*up)*smoothstep(0.,.06,min(min(q.x,1.-q.x),min(q.y,1.-q.y)));
  q=clamp(q,vec2(.004),vec2(.996));vec2 u=q;if(vG.z<0.)u.x=1.-u.x;vec2 uv=(vR.xy+u*vR.zw);vec4 a=texture(tC0,uv,uLod),b=texture(tC1,uv,uLod);float al=a.a;if(al<.004)discard;float iv=1./max(al,.02);if(vG.z<0.)a.rg=a.gr;
  // young and dying clouds show only their heart
  float er=1.-vG.x;float g=b.a*iv+(n1.x+n2.y*.6)*.10;float k=er<.01?1.:smoothstep(er*1.10-.09,er*1.10+.01,g);al*=k;if(al<.004)discard;
  vec3 V=normalize(vP);float se=P_A.w,cs=dot(V,P_SUN0.xyz);
  // the sun as this cloud sees it: high tops keep the light after it has left the ground
  float dip=sqrt(2.*vAlt/6.371e6);float day=smoothstep(-dip-.016,-dip+.012,se);float tw=smoothstep(-.20,-.02,se);
  vec3 S=normalize(vec3(P_SUN0.x,max(P_SUN0.y,-.10)+.02*day,P_SUN0.z));float moon=uSunCol.w*(1.-tw);if(moon>.5)S=uSun.xyz;
  vec3 s=vec3(dot(S,vX),dot(S,vY),dot(S,vZ));vec3 w=s*s;float top=a.b*iv,face=b.g*iv,back=b.b*iv;float rel=(a.r+a.g+a.b)*iv*.3333;
  // light from behind the viewer still models the domes: what the sides and the top cannot see stays darker
  float l=((s.x>0.?a.r:a.g)*w.x+(s.y>0.?a.b:b.r)*w.y)*iv+(s.z>0.?face*mix(.30,1.06,smoothstep(.16,.62,rel)):back)*w.z;float amb=sat(top*.55+face*.33+(a.r+a.g)*iv*.06);
  if(vK.y>.5)l=mix(l,.30+.35*l,.55);
  // night and twilight: soft light from the bright part of the sky, no hard sun
  l*=mix(mix(.62,1.,moon),1.,day);l=sat(l*1.04);
  float br=(vnoise(q*vec2(26.,40.)+vG.w*50.)-.5)*.07+n2.x*.05;l+=br*smoothstep(.02,.2,l)*(1.-l);
  // painter's ramp: base, shade, body, light, with quick turns between them
  vec3 c=mix(P_BASE.rgb,P_SHADE.rgb,smoothstep(.12,.62,amb+br));c=mix(c,P_BODY.rgb,smoothstep(.13,.44,l));c=mix(c,P_LIT.rgb,smoothstep(.36,.74,l));
  // low sun: feet of the cloud burn deeper than the heads
  float low=smoothstep(.22,.0,se)*(1.-moon);float hh=vK.y>.5?.0:sat((vQ.y-.12)*1.3);c=mix(c,c*mix(vec3(1.02,.74,.70),vec3(1.04,1.03,.98),hh),low*.55);
  // silver lining where thin edges stand against the sun
  float ang=acos(clamp(cs,-1.,1.));float thin=sat(back*1.30-.26);float near=exp(-ang*2.4);float brk=.35+1.1*vnoise(q*9.+vG.w*19.);c+=P_RIM.rgb*(pow(thin,2.6)*near*1.25*brk+pow(thin,6.)*.16*sat(cs)*brk)*max(day,.35*tw)*(1.-moon*.4);
  c*=mix(1.,.93+.07*face,1.);
  // lightning inside
  c+=vec3(.62,.70,1.)*vK.x*(face*.8+back*.8)*exp(-dot(vQ-vec2(.5,.45),vQ-vec2(.5,.45))*7.)/P_A.x;c+=uMisc.y*vec3(.55,.65,.9)*(.35+.65*amb)*.8/P_A.x*.4;
  c=inAir(c,V,length(vP),vK.w*mix(1.,.46,smoothstep(.30,.02,se)*tw));
  al*=vG.y;o=vec4(c*al,al);}`;
// soft shapes on the ground where a cloud hides the sun
const SHADE_VS = FRAME + `layout(location=0) in vec4 iA;layout(location=1) in vec4 iB;layout(location=2) in vec4 iC;uniform vec4 uMap;uniform vec4 uCell[CN];out vec2 vUv;flat out float vA;void main(){vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1);float a=iB.w*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));float g=mix(.6,1.,iC.x);vec2 s=normalize(uSun.xz+1e-4);vec2 c=iA.xz-uSun.xz/max(uSun.y,.16)*iC.z;vec2 p=R*((q-.5)*iA.w*g);p+=s*dot(p,s)*(min(1./max(uSun.y,.3),2.)-1.)*.5;vec4 e=uCell[int(iB.y+.5)];vUv=e.xy+q*e.zw;vA=smoothstep(.12,.6,iC.x);gl_Position=vec4((c+p-uMap.xy)/uMap.z,.5,1.);}`;
const SHADE_FS = `in vec2 vUv;flat in float vA;out vec4 o;uniform sampler2D tC0;void main(){float a=textureLod(tC0,vUv,3.).a;o=vec4(smoothstep(.15,.75,a)*vA);}`;

const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// slow patches of more and less cloud, about four cells wide
const patch = (x, y, s) => { x /= 3.7; y /= 3.7; const a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(a, b, s) * (1 - u) + hash(a + 1, b, s) * u) * (1 - v) + (hash(a, b + 1, s) * (1 - u) + hash(a + 1, b + 1, s) * u) * v; };

export class Clouds {
  constructor() { this.pNoise = new Program('cloudnoise', FS_VS, NOISE3); this.pPuff = new Program('cloudpuff', PUFF_VS, PUFF_FS); this.pShot = new Program('cloudshot', FS_VS, SHOT_FS);
    const D = { CN: CELLS.length }; this.pSheet = new Program('cloudsheet', SHEET_VS, SHEET_FS, D); this.pShade = new Program('cloudshade', SHADE_VS, SHADE_FS, D); this.data = new Float32Array(MAXN * FL); this.buf = buffer(this.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.sbuf = buffer(this.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); const at = (b) => vao([0, 1, 2, 3].map((l) => ({ b, loc: l, n: 4, stride: FL * 4, off: l * 16, div: 1 }))); this.va = at(this.buf); this.sva = at(this.sbuf); this.n = 0; this.ns = 0;
    this.map = target(512, 512, ['r8'], { mips: 4 }); this.mapAt = [0, 0, 9000]; this.cell = new Float32Array(CELLS.length * 4); this.cell2 = new Float32Array(CELLS.length * 4); this.list = []; }
  // models and photographs every cloud; about a quarter of a second of graphics time
  bake() {
    state.blend(null); state.depth(false, false); state.cull(null);
    const N = 64, n3 = texture({ kind: '3d', w: N, h: N, d: N, wrap: 'repeat' }); this.pNoise.use(); for (let z = 0; z < N; z++) { const f = framebuffer([{ t: n3, layer: z }], null); bindTarget(f); this.pNoise.use({ uZ: (z + 0.5) / N }); fullscreen(); gl.deleteFramebuffer(f.fb); }
    const [W, H] = ATLAS; this.t0 = texture({ w: W, h: H, mips: 6 }); this.t1 = texture({ w: W, h: H, mips: 6 }); const fb = framebuffer([{ t: this.t0 }, { t: this.t1 }], null); bindTarget(fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const vols = {}; const vol = (w, h, d) => (vols[[w, h, d]] ??= texture({ kind: '3d', w, h, d, fmt: 'r16f' }));
    for (const c of CELLS) this.shoot(c, vol, n3, fb); gl.deleteFramebuffer(fb.fb); for (const k in vols) freeTex(vols[k]); freeTex(n3); genMips(this.t0); genMips(this.t1);
    // the second picture (light from below, front and back) is soft anyway: keep it at half size
    { const big = this.t1, sm = texture({ w: W / 2, h: H / 2, mips: 5 }), from = framebuffer([{ t: big, level: 1 }], null), to = framebuffer([{ t: sm }], null); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fb); gl.blitFramebuffer(0, 0, W / 2, H / 2, 0, 0, W / 2, H / 2, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.deleteFramebuffer(from.fb); gl.deleteFramebuffer(to.fb); freeTex(big); genMips(sm); this.t1 = sm; }
    CELLS.forEach((c, i) => { this.cell.set([(c.x + 2) / W, (c.y + 2) / H, (c.w - 4) / W, (c.h - 4) / H], i * 4); this.cell2.set([c.base, c.asp, c.top, 0], i * 4); });
  }
  shoot(c, vol, n3, fb) {
    const M = model(c), [bx, by, bz] = M.box, size = c.k === 'bank' ? [320, 96, 72] : c.k === 'puff' ? [192, 96, 96] : c.k === 'under' ? [160, 64, 160] : c.k === 'heap' ? [160, 136, 112] : [176, 176, 128]; const V = vol(...size); const data = new Float32Array(M.puffs.length * 4); M.puffs.forEach((p, i) => data.set(p, i * 4)); const b = buffer(data), va = vao([{ b, loc: 0, n: 4, div: 1 }]);
    state.blend('add'); gl.blendEquation(gl.MAX); this.pPuff.use({ uBox: M.box }); for (let z = 0; z < size[2]; z++) { const f = framebuffer([{ t: V, layer: z }], null); bindTarget(f); gl.clearColor(-0.1, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); this.pPuff.use({ uZ: ((z + 0.5) / size[2]) * 2 * bz - bz }); gl.bindVertexArray(va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M.puffs.length); gl.deleteFramebuffer(f.fb); }
    gl.blendEquation(gl.FUNC_ADD); state.blend(null); gl.bindVertexArray(null); gl.deleteBuffer(b); gl.deleteVertexArray(va);
    // the camera sees from the lower back edge of the base to the top; remember where the base line is
    const t = c.tilt * DEG, h = (2 * bx * c.h) / c.w; let lo; if (c.k === 'under') lo = -h / 2; else lo = -0.02 - Math.min(bz * Math.sin(t), h * 0.16); c.base = -lo / h; c.hgt = h; c.asp = c.h / c.w; c.top = M.top;
    bindTarget(fb, c.x, c.y, c.w, c.h); gl.enable(gl.SCISSOR_TEST); gl.scissor(c.x, c.y, c.w, c.h); const s = rng(c.seed); this.pShot.use({ tS: V, tN: n3, uBox: M.box, uCam2: [t, lo, h, c.top], uK: [c.k === 'bank' ? 3.2 : c.k === 'puff' ? 2.0 : c.k === 'heap' ? 1.5 : 1, c.k === 'bank' ? 0.010 : 0.016, c.k === 'anvil' ? 1 : 0, 1], uSeed: [s(), s(), s()] }); fullscreen(); gl.disable(gl.SCISSOR_TEST);
  }
  // Decides which clouds hang where. T: cloud clock in seconds, off: how far the wind has carried them, w: weather of the palette
  place(cam, T, off, w, o = {}) {
    const L = this.list; L.length = 0; this.pool = this.pool || []; const p = cam.p, px = p[0] - off[0], pz = p[2] - off[1]; const add = (x, z, base, wd, cell, mir, seed, grow, op, mode, relief, flash = 0, hh = 0) => { const d2 = x * x + z * z, y = base - p[1] - d2 / (2 * R_EARTH), c = CELLS[cell]; const q = this.pool[L.length] || (this.pool[L.length] = new Array(17).fill(0.5)); q[0] = x; q[1] = y; q[2] = z; q[3] = wd; q[4] = hh || wd * c.asp; q[5] = cell; q[6] = mir; q[7] = seed; q[8] = grow; q[9] = op; q[10] = base; q[11] = flash; q[12] = mode; q[13] = relief; q[14] = 0; q[15] = 0; q[16] = d2; L.push(q); }; const life = (per, h) => { const a = T / per + h, i = Math.floor(a), f = a - i; return [i, smooth(0, 0.34, f) * (1 - smooth(0.70, 0.99, f))]; };
    const near = clamp(o.far || 1, 0.4, 1), curt = smooth(0.35, 0.95, w.tow);
    // fair-weather heaps, 1.5 to 17 km away
    const G = 2700, N = Math.round(6 * near), ix = Math.floor(px / G), iz = Math.floor(pz / G); const cum = w.cum; if (cum > 0.02) for (let i = ix - N; i <= ix + N; i++) for (let j = iz - N; j <= iz + N; j++) {
      const h0 = hash(i, j, 1), [li, gr] = life(2600 + 2600 * h0, hash(i, j, 2)); const pr = cum * (0.35 + 1.15 * patch(i, j, 5)); if (hash(i, j, 11 + li) > pr || gr < 0.04) continue; const h1 = hash(i, j, 31 + li), h2 = hash(i, j, 41 + li), h3 = hash(i, j, 51 + li); const x = (i + 0.15 + 0.7 * h1) * G - px, z = (j + 0.15 + 0.7 * h2) * G - pz, d = Math.hypot(x, z); if (d > (N - 0.2) * G) continue;
      const big = h3 > 0.52 - 0.2 * cum, wd = big ? 1500 + 1500 * hash(i, j, 61) : 800 + 900 * hash(i, j, 61), base = 1120 + 90 * hash(i, j, 71), fade = 1 - smooth((N - 1.6) * G, (N - 0.3) * G, d); const e = Math.atan2(base - p[1], Math.max(d - wd * 0.2, 1)) / DEG; const ov = smooth(40, 57, e), mir = hash(i, j, 81) < 0.5 ? -1 : 1, seed = hash(i, j, 91 + li);
      if (ov > 0.01) add(x, z, base, wd * 1.15, KIND.under[Math.floor(seed * 3.999)], mir, seed, gr, ov * fade, 1, 1); if (ov < 0.99) { const K = big ? KIND.heap : KIND.puff; add(x, z, base, wd, K[Math.floor(seed * 3.999)], mir, seed, gr, (1 - ov) * fade, 0, 1); }
    }
    // towers and their courts, 14 to 80 km away
    const G2 = 15000, N2 = Math.round(5 * near), jx = Math.floor(px / G2), jz = Math.floor(pz / G2), tow = w.tow; if (tow > 0.02) for (let i = jx - N2; i <= jx + N2; i++) for (let j = jz - N2; j <= jz + N2; j++) {
      const h0 = hash(i, j, 101), [li, gr] = life(6500 + 5000 * h0, hash(i, j, 102)); if (hash(i, j, 111 + li) > tow * (0.30 + 0.75 * patch(i * 1.7, j * 1.7, 105)) || gr < 0.04) continue; const h1 = hash(i, j, 131 + li), h2 = hash(i, j, 141 + li), h3 = hash(i, j, 151 + li); const x = (i + 0.1 + 0.8 * h1) * G2 - px, z = (j + 0.1 + 0.8 * h2) * G2 - pz, d = Math.hypot(x, z); if (d < 12500 || d > (N2 - 0.1) * G2) continue; const near = smooth(12500, 19000, d), fade = smooth(12300, 13400, d) * (1 - smooth((N2 - 0.9) * G2, (N2 - 0.15) * G2, d)), mir = h3 < 0.5 ? -1 : 1, seed = hash(i, j, 191 + li);
      const wd = (6800 + 5200 * h3) * (0.72 + 0.38 * tow), an = (o.anvil || 0) > hash(i, j, 171), cell = an ? KIND.anvil[0] : KIND.tower[Math.floor(seed * 1.999)]; const lf = o.flick > 0 && hash(i, j, 300 + Math.floor(T0(o) * 0.9)) < o.flick * 0.5 ? Math.max(0, Math.sin(T0(o) * 23 + seed * 9)) * hash(i, j, 400 + Math.floor(T0(o) * 9)) : 0; const gt = gr * (0.30 + 0.70 * near); add(x, z, 950, wd * (0.8 + 0.2 * near), cell, mir, seed, gt, fade, 0, 1, lf);
      // rain hanging from grown towers
      if (gr > 0.6) for (let k = 0; k < 2; k++) if (hash(i, j, 601 + k + li) < curt * (k ? 0.45 : 0.85)) { const s = (hash(i, j, 611 + k) - 0.5) * 0.62 * wd, q = 1 - (0.05 + 0.03 * k) * (wd / d); add(x * q - (z / d) * s, z * q + (x / d) * s, 1010, wd * (0.34 + 0.34 * hash(i, j, 621 + k)), cell, 1, hash(i, j, 631 + k + li), 1, fade * smooth(0.6, 0.9, gr), 2, 0.34, lf * 0.5, 1080); }
      // lower heaps gathered round the foot, some in front, some behind
      const rx = -z / d, rz = x / d; for (let k = 0; k < 4; k++) { const a = hash(i, j, 201 + k + li), b = hash(i, j, 221 + k + li), s = (a - 0.5) * 1.75 * wd, f = (b - 0.62) * 0.8 * wd, ww = wd * (0.30 + 0.34 * hash(i, j, 241 + k)); add(x + rx * s + (x / d) * f, z + rz * s + (z / d) * f, 950, ww, KIND.heap[Math.floor(hash(i, j, 261 + k) * 3.999)], b < 0.5 ? -1 : 1, a, clamp(gr * 1.2, 0, 1) * (0.45 + 0.55 * near), fade, 0, 1); }
    }
    // the far bank along the horizon turns slowly with the wind
    const bank = sat(cum * 0.5 + tow * 0.9 + 0.12) * (o.bank ?? 1); if (bank > 0.05) for (let ring = 0; ring < 2; ring++) { const n = 17 - ring * 4, D = 72000 + ring * 34000, sh = (off[0] + off[1]) / (D * (3 - ring)); for (let i = 0; i < n; i++) { const h = hash(i, ring, 501), [li, gr] = life(9000 + 6000 * h, h); if (hash(i, ring, 511 + li) > bank * 1.15) continue; const a = ((i + 0.6 * hash(i, ring, 521)) / n) * 6.2832 + sh, wd = (34000 + 22000 * hash(i, ring, 531 + li)) * (1 + 0.35 * ring); add(Math.sin(a) * D, Math.cos(a) * D, 700, wd, KIND.bank[hash(i, ring, 541 + li) < 0.5 ? 0 : 1], hash(i, ring, 551) < 0.5 ? -1 : 1, h, 0.35 + 0.65 * gr, smooth(0.02, 0.25, gr), 0, 0.72); } }
    L.sort((a, b) => b[16] - a[16]); this.n = Math.min(MAXN, L.length); const D = this.data; for (let i = 0; i < this.n; i++) { const q = L[L.length - this.n + i]; for (let k = 0; k < FL; k++) D[i * FL + k] = q[k]; } gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.subarray(0, this.n * FL)); return this.n;
  }
  // ground shadows of the near heaps; uMap: centre relative to the camera, half size
  shade(on) {
    const D = this.data; let n = 0; const M = this.mapAt; bindTarget(this.map); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (on) { const S = (this.sd ??= new Float32Array(MAXN * FL)); for (const q of this.list) { if (q[5] === KIND.tower[0] || q[5] === KIND.tower[1] || q[3] > 4000 || q[12] > 1.5 || n >= MAXN) continue; if (q[12] > 0.5 && q[9] < 0.99) continue; const u = KIND.under[Math.floor(q[7] * 3.999)]; for (let k = 0; k < FL; k++) S[n * FL + k] = q[k]; S[n * FL + 5] = u; S[n * FL + 3] = q[3] * (q[12] > 0.5 ? 1 : 1.1); n++; }
      if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, this.sbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.subarray(0, n * FL)); state.blend('add'); gl.blendEquation(gl.MAX); this.pShade.use({ tC0: this.t0, uMap: [M[0], M[1], M[2], 0], uCell: this.cell }); gl.bindVertexArray(this.sva); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.blendEquation(gl.FUNC_ADD); state.blend(null); } }
    genMips(this.map.t); this.ns = n;
  }
  // paints the sheets into the bound target. lutTex: sky look-up for the air in between
  draw(vp, lutTex, boil, lod = 0) { if (!this.n) return; state.blend('premul'); state.cull(null); this.pSheet.use({ uVP: vp, tC0: this.t0, tC1: this.t1, tSkyView: lutTex, uBoil: boil, uLod: lod, uCell: this.cell, uCell2: this.cell2 }); gl.bindVertexArray(this.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n); state.blend(null); }
}
const T0 = (o) => o.time || 0;
