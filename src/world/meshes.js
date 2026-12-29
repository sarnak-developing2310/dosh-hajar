// Drawing for packed meshes: landmarks, vehicles, props, flyovers. One shader, instanced or single.
import { gl, Program, buffer, freeBuffer, vao } from '../core/gl.js';
import { FRAME, UTIL, GOUT } from '../glsl/common.js';
import { DEPTH_HEAD, DEPTH_FS } from './surfaces.js';
import { STRIDE } from '../core/mesh.js';
import { MAT_SCALE } from '../glsl/bake.js';

const VS = (extra) => FRAME + UTIL + extra + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in vec4 iP;layout(location=5) in vec4 iQ;layout(location=6) in vec4 iV;layout(location=7) in vec4 iC;
out vec3 vP,vL,vN,vNl;out vec4 vC;flat out uvec4 vM;flat out vec4 vI;out vec4 vNow,vPrev;flat out vec4 vQ;
#ifdef MOVE
uniform float uAnim;
vec3 animate(vec3 p){
#ifdef WALK
  float ph=uCam.w*6.4*iC.w+iV.w*40.;float leg=step(p.y,.86)*sign(p.x);float arm=step(.23,abs(p.x))*step(.75,p.y);float a=sin(ph)*leg*.62*step(.02,iC.w);float h=.88;vec3 q=p;q.z+=sin(a)*(h-p.y)*1.;q.y+=(1.-cos(a))*(h-p.y)*.6;q.z-=arm*sin(ph)*sign(p.x)*.5*(1.42-p.y)*step(.02,iC.w);q.y+=abs(cos(ph))*.03;return q;
#else
  return p;
#endif
}
#endif
void main(){vec3 p=aP;
#ifdef MOVE
  p=animate(p);
#endif
  vL=aP*iP.w;vec3 w=qrot(iQ,p*iP.w)+(iP.xyz-uCam.xyz);vP=w;vN=qrot(iQ,aN.xyz);vNl=aN.xyz;vC=aC;vM=aM;vI=iC;vQ=iQ;
#ifdef DEPTH
  gl_Position=uLVP*vec4(w,1.);
#ifdef SHADOWP
  gl_Position.z=max(gl_Position.z,NEARZ);
#endif
#else
  gl_Position=uViewProj*vec4(w,1.);vNow=uViewProjNJ*vec4(w,1.);vPrev=uPrevViewProj*vec4(w-iV.xyz*uCamDelta.w,1.);
#endif
}`;
const FS = FRAME + UTIL + GOUT + `in vec3 vP,vL,vN,vNl;in vec4 vC;flat in uvec4 vM;flat in vec4 vI;in vec4 vNow,vPrev;flat in vec4 vQ;uniform sampler2DArray tM0,tM1;uniform float uFade;
const float SC[32]=float[32](${MAT_SCALE.map((v) => v.toFixed(2)).join()});
void main(){
#ifdef FADE
  if(fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034)>uFade)discard;
#endif
  uint ly=vM.x&63u;bool tA=(vM.x&128u)!=0u,tB=(vM.x&64u)!=0u;vec3 nl=normalize(vNl);vec3 w=pow(abs(nl),vec3(6.));w/=w.x+w.y+w.z;float r=fract(ign(gl_FragCoord.xy)+uProjInfo.w*.618034);int ax=r<w.x?0:r<w.x+w.y?1:2;vec2 uv=ax==0?vL.zy:ax==1?vL.xz:vL.xy;float sc=SC[int(ly)];
  vec4 a=texture(tM0,vec3(uv/sc,float(ly)),TB),b=texture(tM1,vec3(uv/sc,float(ly)),TB);vec3 al=a.rgb*a.rgb;vec3 tint=vC.rgb*vC.rgb;if(tA)tint*=vI.rgb;if(tB)tint*=fract(vI.rgb*vec3(3.7,5.3,2.9)+.35)*.8+.1;al*=tint;
  float dist=length(vP);float nf=1.-smoothstep(60.,420.,dist);vec2 t=(b.xy*2.-1.)*nf;vec3 nt=ax==0?vec3(0,t.y,t.x):ax==1?vec3(t.x,0,t.y):vec3(t.x,t.y,0);vec3 N=normalize(vN+qrot(vQ,nt)*.9);if(!gl_FrontFacing)N=-N;
  float ro=clamp(b.z*float(vM.y)/128.,.03,1.),me=max(float(vM.w)/255.,ly==11u||ly==26u||ly==28u?b.w:0.);float e=float(vM.z);float em=0.;if(e>.5){bool nt2=e>=128.;float k=(nt2?e-128.:e)/127.;em=k*k*60.*(nt2?uMisc.w:1.);}
  float kind=(tA&&ly==0u&&vM.y<110u)?1.:0.;float ao=vC.a*mix(1.,a.a,nf);float wet=uWeather.x*step(.35,N.y);al*=mix(1.,.65,wet*step(.5,ro));ro=mix(ro,ro*.45,wet);
#ifdef MOVE
  vec2 v=vNow.xy/vNow.w*.5-vPrev.xy/vPrev.w*.5;
#else
  vec2 v=vec2(100.);
#endif
  putSurf(al,N,ro,me,ao,em,kind,.2,v);}`;

let P = null;
export function meshPrograms() {
  if (P) return P; const D = (o) => new Program('meshdepth', VS(DEPTH_HEAD), DEPTH_FS, { DEPTH: 1, ...o });
  P = { g: new Program('mesh', VS(''), FS), gm: new Program('meshmove', VS(''), FS, { MOVE: 1 }), gw: new Program('meshwalk', VS(''), FS, { MOVE: 1, WALK: 1 }), gf: new Program('meshfade', VS(''), FS, { FADE: 1 }), s: D({ SHADOWP: 1 }), sw: D({ SHADOWP: 1, MOVE: 1, WALK: 1 }), h: D({ HEIGHTP: 1 }) }; return P;
}
export const matTextures = { m0: null, m1: null };

const ATTR = (b) => [{ b, loc: 0, n: 3, type: 5126, stride: STRIDE, off: 0 }, { b, loc: 1, n: 4, type: 36255, norm: true, stride: STRIDE, off: 12 }, { b, loc: 2, n: 4, type: 5121, norm: true, stride: STRIDE, off: 16 }, { b, loc: 3, n: 4, type: 5121, int: true, stride: STRIDE, off: 20 }];
const constInst = (x, y, z, s = 1, q = [0, 0, 0, 1], c = [1, 1, 1, 0]) => { gl.vertexAttrib4f(4, x, y, z, s); gl.vertexAttrib4f(5, ...q); gl.vertexAttrib4f(6, 0, 0, 0, 0); gl.vertexAttrib4f(7, ...c); };

// A single placed mesh (landmark, tile flyover)
export class StaticMesh {
  constructor(d, pos = [0, 0, 0], quat = [0, 0, 0, 1]) { this.vb = d.VB || buffer(new Uint8Array(d.vb)); this.ib = d.IB || buffer(d.ib, gl.ELEMENT_ARRAY_BUFFER); this.n = d.n; this.it = d.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; this.va = vao(ATTR(this.vb), this.ib); this.pos = pos; this.q = quat; if (d.min) { this.r = Math.hypot(Math.max(-d.min[0], d.max[0]), Math.max(-d.min[2], d.max[2])); this.y0 = d.min[1]; this.y1 = d.max[1]; } }
  draw(ctx, fade = 1) { const P = meshPrograms(), sh = ctx.pass === 'shadow', ht = ctx.pass === 'height'; const p = sh ? P.s : ht ? P.h : fade < 1 ? P.gf : P.g; p.use(sh || ht ? { uLVP: ctx.vp } : { tM0: matTextures.m0, tM1: matTextures.m1, uFade: fade }); gl.bindVertexArray(this.va); constInst(...this.pos, 1, this.q); gl.drawElements(gl.TRIANGLES, this.n, this.it, 0); }
  visible(ctx) { const c = ctx.cam.p; return ctx.sphere(this.pos[0] - c[0], this.pos[1] + (this.y0 + this.y1) / 2 - c[1], this.pos[2] - c[2], Math.hypot(this.r, (this.y1 - this.y0) / 2)); }
  free() { gl.deleteVertexArray(this.va); freeBuffer(this.vb); freeBuffer(this.ib); }
}

// Many copies of one mesh with position, rotation, velocity and colour
const SHY = 46;
export class Batch {
  constructor(d, max, o = {}) { this.max = max; this.vb = buffer(new Uint8Array(d.vb)); this.ib = buffer(d.ib, gl.ELEMENT_ARRAY_BUFFER); this.n = d.n; this.it = d.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; this.data = new Float32Array(max * 16); this.inst = buffer(this.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.va = vao([...ATTR(this.vb), ...[4, 5, 6, 7].map((l, i) => ({ b: this.inst, loc: l, n: 4, stride: 64, off: i * 16, div: 1 }))], this.ib); this.count = 0; this.move = o.move; this.walk = o.walk; this.noShadow = o.noShadow; this.dirty = false; }
  clear() { this.count = 0; this.dirty = true; }
  add(x, y, z, s, q, vx, vy, vz, seed, r, g, b, w) { if (this.count >= this.max) return; const o = this.count++ * 16, d = this.data; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = s; d[o + 4] = q[0]; d[o + 5] = q[1]; d[o + 6] = q[2]; d[o + 7] = q[3]; d[o + 8] = vx; d[o + 9] = vy; d[o + 10] = vz; d[o + 11] = seed; d[o + 12] = r; d[o + 13] = g; d[o + 14] = b; d[o + 15] = w; this.dirty = true; }
  // the copies within SHY metres of the eye go first: only they can throw a shadow into the sharpest shadow map
  sort() { const d = this.data, e = Batch.eye, T = Batch.tmp; let n = 0; for (let i = 0; i < this.count; i++) { const o = i * 16, x = d[o] - e[0], z = d[o + 2] - e[1]; if (x * x + z * z > SHY * SHY) continue; if (n !== i) { const q = n * 16; T.set(d.subarray(o, o + 16)); d.copyWithin(o, q, q + 16); d.set(T, q); } n++; } this.nearN = n; this.ex = e[0]; this.ez = e[1]; }
  upload() { if (!this.dirty) return; this.sort(); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); if (this.count) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.count * 16)); this.dirty = false; }
  draw(ctx) { if (!this.count) return; this.upload(); const P = meshPrograms(), sh = ctx.pass === 'shadow'; if (ctx.pass === 'height' || (sh && (this.noShadow || ctx.cascade === 3))) return; const p = sh ? (this.walk ? P.sw : P.s) : this.walk ? P.gw : this.move ? P.gm : P.g; p.use(sh ? { uLVP: ctx.vp } : { tM0: matTextures.m0, tM1: matTextures.m1, uFade: 1 }); const k = sh && ctx.cascade === 0 && Math.abs(this.ex - Batch.eye[0]) + Math.abs(this.ez - Batch.eye[1]) < 2 ? this.nearN : this.count; if (!k) return; gl.bindVertexArray(this.va); gl.drawElementsInstanced(gl.TRIANGLES, this.n, this.it, 0, k); }
}
Batch.eye = [0, 0]; Batch.tmp = new Float32Array(16);
