// Trees: leafy meshes up close, view-dependent picture cards farther out.
import { gl, Program, texture, framebuffer, bindTarget, fullscreen, FS_VS, buffer, vao, genMips, state } from '../core/gl.js';
import { FRAME, UTIL, GOUT } from '../glsl/common.js';
import { DEPTH_HEAD } from './surfaces.js';
import { Mesh, STRIDE } from '../core/mesh.js';
import { rng, sat } from '../core/math.js';

export const TREE_TYPES = 6; const FR = 9, CELL = 128, SIZE = FR * CELL; const NEAR = 95;
// overall height and capture radius of each type at scale 1
const DIM = [[12.5, 9.2], [9.6, 6.2], [9.2, 7.4], [13.5, 8.4], [12.5, 6.8], [2.7, 2.1]];

const LEAF_FS = UTIL + `
in vec2 vUv;out vec4 o;uniform int uId;
void main(){vec2 p=vUv*2.-1.;vec4 c=vec4(.10,.15,.05,0.);
  if(uId==3){float t=vUv.x,s=(vUv.y-.5)*2.,as=abs(s);float w=pow(sin(clamp(t*.93+.05,0.,1.)*PI),.55)*.98;float q=t*44.-as*5.5+hash11(floor(t*44.-as*5.5)+step(0.,s)*50.)*.0;float f=fract(q);float id=hash12(vec2(floor(q),step(0.,s)));float l=step(f,.60-.30*as/max(w,.01))*step(as,w*(.80+.2*id));float rib=step(as,.045*(1.-t*.6));vec3 g=mix(vec3(.15,.21,.055),vec3(.25,.28,.08),id)*(.7+.5*f);if(rib>0.)g=vec3(.36,.33,.14);o=vec4(sqrt(g),max(l,rib));return;}
  int N=uId==2?230:uId==4?110:uId==1?240:230;for(int i=0;i<N;i++){float fi=float(i);vec3 r=hash32(vec2(fi*1.7+3.,float(uId)*13.7+1.));vec3 r2=hash32(vec2(fi*2.3+9.,float(uId)*7.1+5.));float an=r.x*6.28318,ra=sqrt(r.y)*.86;vec2 ct=vec2(cos(an),sin(an))*ra;float dr=an+(r2.x-.5)*1.7;if(uId==4)dr=-PI*.5+(r2.x-.5)*.9;float L=uId==0?.088:uId==1?.108:uId==2?.092:uId==4?.215:.10,W=uId==0?.041:uId==1?.027:uId==2?.031:uId==4?.030:.043;L*=.75+.5*r2.y;W*=.8+.4*r2.z;vec2 d=p-ct;vec2 ax=vec2(cos(dr),sin(dr));vec2 q=vec2(dot(d,ax),dot(d,vec2(-ax.y,ax.x)));q.x/=L;q.y/=W;if(uId==4)q.y+=.35*sin(q.x*7.);float m=q.x*q.x+q.y*q.y*(1.+.7*clamp(q.x,-1.,1.));
    if(m<1.){float sh=.55+.45*fi/float(N);vec3 g=uId==0?mix(vec3(.085,.145,.035),vec3(.19,.24,.06),r.z):uId==1?mix(vec3(.060,.115,.030),vec3(.13,.185,.045),r.z):uId==2?mix(vec3(.13,.19,.045),vec3(.22,.27,.07),r.z):uId==4?mix(vec3(.055,.125,.030),vec3(.12,.20,.045),r.z):mix(vec3(.10,.16,.04),vec3(.20,.24,.06),r.z);g*=sh*(1.-.28*smoothstep(.10,.0,abs(q.y)))*(.85+.25*q.x);if(uId==2&&fi>float(N)*.60)g=mix(vec3(.62,.10,.03),vec3(.80,.24,.05),r2.y)*sh*(.8+.3*q.x);if(r2.z>.965)g=vec3(.34,.27,.07);c=vec4(sqrt(g),1.);}}
  o=c;}`;

// packed vertex: position, normal, colour(+ao); material bytes: u, v, leaf layer (255 bark), sway
const TV = (extra, body) => FRAME + UTIL + extra + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in vec4 iP;
out vec3 vP,vN,vL;out vec4 vC;out vec2 vU;flat out int vT;flat out float vS;` + body;
const NEAR_VS = (extra) => TV(extra, `uniform vec3 uBase;
void main(){float s=iP.w,yaw=fract(iP.x*.317+iP.z*.731)*6.28318,c=cos(yaw),n=sin(yaw);vec3 p=aP*s;p.xz=mat2(c,-n,n,c)*p.xz;float sw=float(aM.w)/255.;float t=uCam.w;float g=(.35+uWind.z*2.2);p.xz+=sw*g*.11*vec2(sin(t*1.6+iP.x*.3+p.y*.4)+.5*sin(t*4.7+p.x*1.9),cos(t*1.3+iP.z*.3+p.y*.3)+.5*sin(t*5.3+p.z*1.7));p.y+=sw*g*.05*sin(t*3.7+p.x*1.3+p.z*1.1);
  vP=p+vec3(iP.x,0.,iP.z)-uCam.xyz;vL=aP;vN=aN.xyz;vN.xz=mat2(c,-n,n,c)*vN.xz;vC=aC;vU=vec2(aM.xy)/255.;vT=int(aM.z);vS=fract(iP.x*3.17+iP.z*1.31);
#ifdef DEPTH
  gl_Position=uLVP*vec4(vP,1.);gl_Position.z=max(gl_Position.z,NEARZ);
#else
  gl_Position=uViewProj*vec4(vP,1.);
#endif
}`);
const NEAR_FS = (g) => FRAME + UTIL + (g ? GOUT : '') + `in vec3 vP,vN,vL;in vec4 vC;in vec2 vU;flat in int vT;flat in float vS;uniform sampler2DArray tLeaf,tM0,tM1;
void main(){vec4 t=vec4(1);if(vT<200){t=texture(tLeaf,vec3(vU,float(vT)));if(t.a<.42)discard;}
` + (g ? `vec3 N=normalize(vN);float d=length(vP);float nz=fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034);if(smoothstep(${NEAR - 14}.,${NEAR}.,d)>nz||smoothstep(1.6,5.2,d)<nz)discard;
  if(vT>=200){vec2 q=vec2(atan(vL.x,vL.z)*.35,vL.y*.5);vec4 a=texture(tM0,vec3(q,24.)),b=texture(tM1,vec3(q,24.));putSurf(a.rgb*a.rgb*vC.rgb*1.3,normalize(N+vec3(b.x-.5,0,b.y-.5)),.95,0.,vC.a*a.a,0.,0.,0.,vec2(100.));return;}
  vec3 a=t.rgb*t.rgb*vC.rgb*2.;a*=mix(vec3(.86,.94,.82),vec3(1.14,1.05,1.),vS);putSurf(a,N,.62,0.,vC.a,0.,3.,.9,vec2(100.));}` : `}`);
const BAKE_VS = UTIL + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;uniform vec3 uR,uU,uD;uniform vec2 uDim;out vec3 vN,vL;out vec4 vC;out vec2 vU;flat out int vT;
void main(){vec3 p=aP-vec3(0,uDim.x*.5,0);gl_Position=vec4(dot(p,uR)/uDim.y,dot(p,uU)/uDim.y,.5-dot(p,uD)/uDim.y*.45,1.);vN=aN.xyz;vL=aP;vC=aC;vU=vec2(aM.xy)/255.;vT=int(aM.z);}`;
const BAKE_FS = `in vec3 vN,vL;in vec4 vC;in vec2 vU;flat in int vT;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2DArray tLeaf,tM0;
void main(){vec4 t=vec4(1);if(vT<200){t=texture(tLeaf,vec3(vU,float(vT)));if(t.a<.42)discard;}vec3 a=vT>=200?texture(tM0,vec3(atan(vL.x,vL.z)*.35,vL.y*.5,24.)).rgb*sqrt(vC.rgb*1.3):t.rgb*sqrt(vC.rgb*2.);o0=vec4(a,1.);o1=vec4(normalize(vN)*.5+.5,vC.a);}`;

const HEMI = `
vec2 hEnc(vec3 d){d/=abs(d.x)+abs(d.y)+abs(d.z);return vec2(d.x+d.z,d.z-d.x)*.5+.5;}
vec3 hDec(vec2 e){e=e*2.-1.;vec3 d=vec3((e.x-e.y)*.5,0.,(e.x+e.y)*.5);d.y=1.-abs(d.x)-abs(d.z);return normalize(d+vec3(0,1e-4,0));}
void fbasis(vec3 d,out vec3 r,out vec3 u){r=dot(d.xz,d.xz)>1e-5?normalize(vec3(d.z,0.,-d.x)):vec3(1,0,0);u=cross(d,r);}`;
const CARD_VS = (extra) => FRAME + UTIL + HEMI + extra + `layout(location=0) in vec4 iT;uniform vec2 uDim[6];uniform float uNear;out vec2 vU;flat out int vT;flat out vec4 vI;out vec3 vP;flat out vec2 vY;
void main(){int ty=int(iT.z);float s=iT.w;vec2 dm=uDim[ty]*s;vec3 c=vec3(iT.x,dm.x*.5,iT.y)-uCam.xyz;float d=length(c);
#ifdef DEPTH
  vec3 v=uSun.xyz;
#else
  vec3 v=-c/d;
#endif
  float yaw=fract(iT.x*.317+iT.y*.731)*6.28318,cs=cos(yaw),sn=sin(yaw);vec3 l=v;l.xz=mat2(cs,sn,-sn,cs)*v.xz;l.y=max(l.y,.0);l=normalize(l);vec2 f=hEnc(l)*${FR - 1}.;vec2 fi=clamp(floor(f+.5),vec2(0),vec2(${FR - 1}.));vec3 fd=hDec(fi/${FR - 1}.),r,u;fbasis(fd,r,u);mat2 M=mat2(cs,-sn,sn,cs);r.xz=M*r.xz;u.xz=M*u.xz;
  vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.;float k=1.;
#ifndef DEPTH
  if(d<uNear-15.)k=0.;
#else
  if(length(vec3(iT.x,0.,iT.y)-uCam.xyz)<uNear-6.)k=0.;
#endif
  vP=c+(r*q.x+u*q.y)*dm.y*k;vU=(fi+q*.5+.5)/${FR}.;vT=ty;vI=vec4(fract(iT.x*3.17+iT.y*1.31),d,s,uNear);vY=vec2(cs,sn);
#ifdef DEPTH
  gl_Position=uLVP*vec4(vP,1.);gl_Position.z=max(gl_Position.z,NEARZ);
#else
  gl_Position=uViewProj*vec4(vP,1.);
#endif
}`;
const CARD_FS = (g) => FRAME + UTIL + (g ? GOUT : '') + `in vec2 vU;flat in int vT;flat in vec4 vI;in vec3 vP;flat in vec2 vY;uniform sampler2DArray tC0,tC1;
void main(){vec4 a=texture(tC0,vec3(vU,float(vT)));if(a.a<${g ? 'mix(.40,.24,smoothstep(200.,1500.,vI.y))' : '.3'})discard;
` + (g ? `float nz=fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034);if(smoothstep(vI.w-14.,vI.w,vI.y)<nz)discard;vec4 b=texture(tC1,vec3(vU,float(vT)));vec3 n=normalize(b.xyz*2.-1.);n.xz=mat2(vY.x,-vY.y,vY.y,vY.x)*n.xz;vec3 c=a.rgb/max(a.a,.4);c*=c;c*=mix(vec3(.86,.94,.82),vec3(1.14,1.05,1.),vI.x);putSurf(c,n,.7,0.,b.a,0.,3.,.75,vec2(100.));}` : `}`);

// ---- mesh construction
function treeMesh(type) {
  const m = new Mesh(), R = rng(type * 97 + 11); const [H] = DIM[type]; const bark = (g = 0xb0a090) => { m.col = [(g >> 16) & 255, (g >> 8) & 255, g & 255, 200]; m.mt = [0, 0, 255, 0]; };
  const card = (c, n, size, cell, ao, tint, sway, asp = 1, roll) => { // quad centred at c facing n
    const l = Math.hypot(...n) || 1; n = n.map((q) => q / l); let a = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let r = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]]; const rl = Math.hypot(...r); r = r.map((q) => q / rl); const u = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]]; const t = roll ?? R() * 6.28, cs = Math.cos(t), sn = Math.sin(t); const X = r.map((q, i) => (q * cs + u[i] * sn) * size), Y = u.map((q, i) => (q * cs - r[i] * sn) * size * asp); return { X, Y, n };
  };
  const leaf = (c, face, size, cell, ao, tint, sway, nrm, asp, roll) => { const { X, Y } = card(c, face, size, cell, ao, tint, sway, asp, roll); m.col = [tint[0], tint[1], tint[2], Math.round(ao * 255)]; const id = []; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.mt = [sx > 0 ? 255 : 0, sy > 0 ? 255 : 0, cell, Math.round(sway * 255)]; id.push(m.v(c[0] + X[0] * sx + Y[0] * sy, c[1] + X[1] * sx + Y[1] * sy, c[2] + X[2] * sx + Y[2] * sy, ...nrm)); } m.quadI(...id); };
  const blob = (c, r, n, cell, size, cc, cr) => { for (let k = 0; k < n; k++) { const y = R() * 1.8 - 0.8, a = R() * 6.283, q = Math.sqrt(Math.max(0, 1 - y * y)); const d = [Math.cos(a) * q, y, Math.sin(a) * q], f = 0.62 + 0.42 * Math.sqrt(R()); const p = [c[0] + d[0] * r[0] * f, c[1] + d[1] * r[1] * f, c[2] + d[2] * r[0] * f]; const g = [(p[0] - cc[0]) / cr[0], (p[1] - cc[1]) / cr[1], (p[2] - cc[2]) / cr[0]], gl2 = Math.hypot(...g) || 1; const nn = [g[0] / gl2 + d[0] * 0.55, g[1] / gl2 + d[1] * 0.55 + 0.28, g[2] / gl2 + d[2] * 0.55]; const ao = sat(0.30 + 0.62 * Math.min(1, gl2) * (0.55 + 0.45 * sat(0.5 + g[1])) + 0.12 * d[1]); const tw = 0.42 + R() * 0.16; leaf(p, [d[0] + (R() - 0.5) * 1.3, d[1] + (R() - 0.5) * 1.3 + 0.3, d[2] + (R() - 0.5) * 1.3], size * (0.8 + 0.5 * R()), cell, ao, [tw * 255, tw * 255 * (0.96 + 0.08 * R()), tw * 240], 0.6 + 0.4 * f, nn); } };
  const limb = (a, b, r0, r1, bend = 0.6) => { const pts = []; for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push([a[0] + (b[0] - a[0]) * t + Math.sin(t * 3.1) * (R() - 0.5) * bend, a[1] + (b[1] - a[1]) * Math.pow(t, 0.85), a[2] + (b[2] - a[2]) * t + Math.sin(t * 3.1) * (R() - 0.5) * bend]); } m.tube(pts, (t) => r0 + (r1 - r0) * t, 6); };
  if (type === 0 || type === 1 || type === 2) {
    const S = type === 0 ? { t: 3.6, r: 0.46, cr: [8.0, 4.0], cy: 8.4, nb: 11, br: [3.1, 2.1], out: 5.0, n: 30, sz: 1.05, c: 0 } : type === 1 ? { t: 2.4, r: 0.28, cr: [4.9, 3.9], cy: 5.8, nb: 8, br: [2.5, 2.1], out: 2.6, n: 30, sz: 0.82, c: 1 } : { t: 2.9, r: 0.26, cr: [6.6, 2.4], cy: 7.0, nb: 9, br: [2.7, 1.25], out: 4.2, n: 26, sz: 0.9, c: 2 };
    bark(type === 2 ? 0xc0b8a8 : 0xa89880); m.tube([[0, -0.2, 0], [0.05, S.t * 0.5, 0.04], [0.0, S.t, 0]], (t) => S.r * (1.45 - 0.55 * t), 8); const cc = [0, S.cy - S.cr[1] * 0.25, 0];
    for (let k = 0; k < S.nb; k++) { const a = (k / S.nb) * 6.283 + R() * 0.6, rr = k < 2 ? S.out * 0.25 : S.out * (0.72 + 0.4 * R()); const c = [Math.cos(a) * rr, S.cy + (k < 2 ? S.cr[1] * 0.42 : (R() - 0.45) * S.cr[1] * 0.7), Math.sin(a) * rr]; bark(0xa09078); limb([0, S.t * (0.75 + 0.25 * R()), 0], [c[0] * 0.8, c[1] - 0.5, c[2] * 0.8], S.r * 0.55, 0.05); blob(c, S.br, S.n, S.c, S.sz, cc, S.cr); }
  } else if (type === 3) { bark(0xb8b0a0); const lean = 1.1; const P = []; for (let k = 0; k <= 7; k++) { const t = k / 7; P.push([lean * t * t, t * 10.4 - 0.1, 0.35 * t * t]); } m.tube(P, (t) => 0.25 - 0.10 * t + 0.10 * Math.exp(-t * 14), 8); const top = P[7];
    for (let k = 0; k < 19; k++) { const a = k * 2.39996, el = 0.95 - (k / 19) * 1.75, L = 3.6 + R() * 0.6; const N = 6, w = 0.52; let pr = null; const dir = [Math.cos(a), Math.sin(a)], pp = [-dir[1], dir[0]]; const tw = 0.44 + 0.14 * R(); m.col = [tw * 255, tw * 255, tw * 235, Math.round(150 + 90 * sat(0.6 + el * 0.4))]; for (let q = 0; q <= N; q++) { const t = q / N, r = t * L * (1 - 0.12 * t), y = Math.sin(el) * r - 0.23 * r * r * (0.55 + 0.45 * Math.cos(el)) * 0.62; const c = [top[0] + dir[0] * r * Math.cos(el * 0.8), top[1] + y + 0.15, top[2] + dir[1] * r * Math.cos(el * 0.8)]; const dr = -0.22 * w; const ids = []; for (const s of [-1, 0, 1]) { m.mt = [Math.round(t * 255), s < 0 ? 0 : s > 0 ? 255 : 128, 3, Math.round((0.3 + t) * 0.7 * 255)]; ids.push(m.v(c[0] + pp[0] * w * s, c[1] + (s ? dr : 0), c[2] + pp[1] * w * s, dir[0] * 0.3 + pp[0] * s * 0.4, 1, dir[1] * 0.3 + pp[1] * s * 0.4)); } if (pr) { m.quadI(pr[0], ids[0], ids[1], pr[1]); m.quadI(pr[1], ids[1], ids[2], pr[2]); } pr = ids; } }
    bark(0x8a7a40); for (let k = 0; k < 6; k++) { const a = k * 1.05; m.sphere(top[0] + Math.cos(a) * 0.32, top[1] - 0.15, top[2] + Math.sin(a) * 0.32, 0.16, 6, 5); }
  } else if (type === 4) { bark(0xa89c88); m.tube([[0, -0.1, 0], [0, 5, 0], [0, 11.6, 0]], (t) => 0.17 * (1 - 0.8 * t), 7); for (let k = 0; k < 150; k++) { const t = Math.pow(R(), 0.85), y = 0.9 + t * 11.2, r = 1.5 * Math.pow(1 - t, 0.65) + 0.16, a = R() * 6.283, d = [Math.cos(a), 0, Math.sin(a)]; const tw = 0.42 + 0.16 * R(); leaf([d[0] * r * 0.8, y, d[2] * r * 0.8], [d[0], 0.25, d[2]], 0.62, 4, 0.55 + 0.4 * R(), [tw * 255, tw * 255, tw * 235], 0.4 + 0.4 * t, [d[0], 0.35, d[2]], 1.15, 0); } }
  else { bark(); for (let k = 0; k < 3; k++) limb([0, 0, 0], [(R() - 0.5) * 1.6, 1.3, (R() - 0.5) * 1.6], 0.05, 0.02, 0.2); for (let k = 0; k < 4; k++) blob([(R() - 0.5) * 1.6, 1.15 + (R() - 0.5) * 0.6, (R() - 0.5) * 1.6], [0.95, 0.85], 17, 5, 0.42, [0, 1, 0], [1.8, 1.4]); }
  return m.build();
}

const TATTR = (b) => [{ b, loc: 0, n: 3, type: 5126, stride: STRIDE, off: 0 }, { b, loc: 1, n: 4, type: 36255, norm: true, stride: STRIDE, off: 12 }, { b, loc: 2, n: 4, type: 5121, norm: true, stride: STRIDE, off: 16 }, { b, loc: 3, n: 4, type: 5121, int: true, stride: STRIDE, off: 20 }];
export class Trees {
  constructor() {
    this.pLeaf = new Program('leaf', FS_VS, LEAF_FS); this.pBake = new Program('treebake', BAKE_VS, BAKE_FS); this.pNear = new Program('tree', NEAR_VS(''), NEAR_FS(true)); this.pNearS = new Program('treeS', NEAR_VS(DEPTH_HEAD), NEAR_FS(false), { DEPTH: 1 }); this.pCard = new Program('card', CARD_VS(''), CARD_FS(true)); this.pCardS = new Program('cardS', CARD_VS(DEPTH_HEAD), CARD_FS(false), { DEPTH: 1 });
    this.dims = new Float32Array(DIM.flat()); this.maxNear = 420; this.near = []; for (let t = 0; t < TREE_TYPES; t++) { const d = treeMesh(t); const vb = buffer(new Uint8Array(d.vb)), ib = buffer(d.ib, gl.ELEMENT_ARRAY_BUFFER), data = new Float32Array(this.maxNear * 4), inst = buffer(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.near.push({ n: d.n, it: d.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, data, inst, count: 0, bva: vao(TATTR(vb), ib), va: vao([...TATTR(vb), { b: inst, loc: 4, n: 4, stride: 16, off: 0, div: 1 }], ib) }); }
  }
  bake(m0) {
    state.blend(null); state.cull(null); state.depth(false, false); this.leaf = texture({ kind: 'array', w: 512, h: 512, d: 6, fmt: 'rgba8', mips: true, aniso: 4 }); for (let l = 0; l < 6; l++) { const f = framebuffer([{ t: this.leaf, layer: l }], null); bindTarget(f); this.pLeaf.use({ uId: l }); fullscreen(); gl.deleteFramebuffer(f.fb); } genMips(this.leaf);
    this.c0 = texture({ kind: 'array', w: SIZE, h: SIZE, d: TREE_TYPES, fmt: 'rgba8', mips: 5, aniso: 2 }); this.c1 = texture({ kind: 'array', w: SIZE, h: SIZE, d: TREE_TYPES, fmt: 'rgba8', mips: 5 }); const dep = texture({ w: SIZE, h: SIZE, fmt: 'd24', filter: 'nearest' });
    for (let t = 0; t < TREE_TYPES; t++) { const f = framebuffer([{ t: this.c0, layer: t }, { t: this.c1, layer: t }], { t: dep }); bindTarget(f); gl.clearColor(0.12, 0.17, 0.06, 0); gl.clearDepth(1); state.depth(true, true, gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const nr = this.near[t]; gl.bindVertexArray(nr.bva);
      for (let j = 0; j < FR; j++) for (let i = 0; i < FR; i++) { const ex = (i / (FR - 1)) * 2 - 1, ey = (j / (FR - 1)) * 2 - 1; let d = [(ex - ey) / 2, 0, (ex + ey) / 2]; d[1] = 1 - Math.abs(d[0]) - Math.abs(d[2]) + 1e-4; const l = Math.hypot(...d); d = d.map((q) => q / l); const hl = Math.hypot(d[0], d[2]); const r = hl > 0.0032 ? [d[2] / hl, 0, -d[0] / hl] : [1, 0, 0]; const u = [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]]; gl.viewport(i * CELL, j * CELL, CELL, CELL); this.pBake.use({ uR: r, uU: u, uD: d, uDim: DIM[t], tLeaf: this.leaf, tM0: m0 }); gl.bindVertexArray(nr.bva); gl.drawElements(gl.TRIANGLES, nr.n, nr.it, 0); } gl.deleteFramebuffer(f.fb); }
    genMips(this.c0); genMips(this.c1); state.depth(false, false);
  }
  // per-tile instance buffer
  tileVAO(arr) { const b = buffer(arr); return { va: vao([{ b, loc: 0, n: 4, stride: 16, off: 0, div: 1 }]), b, n: arr.length / 4, arr }; }
  gather(tiles, cam) { for (const n of this.near) n.count = 0; const R2 = (NEAR + 4) ** 2; for (const t of tiles) { const a = t.trees.arr; for (let k = 0; k < a.length; k += 4) { const dx = a[k] - cam[0], dz = a[k + 1] - cam[2], dy = cam[1] - 4; if (dx * dx + dz * dz + dy * dy > R2) continue; const n = this.near[a[k + 2]]; if (n.count >= this.maxNear) continue; const o = n.count++ * 4; n.data[o] = a[k]; n.data[o + 1] = 0; n.data[o + 2] = a[k + 1]; n.data[o + 3] = a[k + 3]; } } for (const n of this.near) if (n.count) { gl.bindBuffer(gl.ARRAY_BUFFER, n.inst); gl.bufferSubData(gl.ARRAY_BUFFER, 0, n.data.subarray(0, n.count * 4)); } }
  drawNear(ctx, m0, m1) { const sh = ctx.pass === 'shadow'; if (sh && ctx.cascade > 1) return; (sh ? this.pNearS : this.pNear).use(sh ? { uLVP: ctx.vp, tLeaf: this.leaf } : { tLeaf: this.leaf, tM0: m0, tM1: m1 }); for (const n of this.near) if (n.count) { gl.bindVertexArray(n.va); gl.drawElementsInstanced(gl.TRIANGLES, n.n, n.it, 0, n.count); } }
  begin(ctx) { const sh = ctx.pass === 'shadow'; (sh ? this.pCardS : this.pCard).use({ uLVP: ctx.vp, uDim: this.dims, uNear: sh && ctx.cascade > 1 ? 0 : NEAR, tC0: this.c0, tC1: this.c1 }); }
  drawTile(t, frac = 1) { if (!t.n) return; gl.bindVertexArray(t.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.ceil(t.n * frac)); }
}
