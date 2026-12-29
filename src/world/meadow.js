// Real blades of grass, weeds, kash plumes and fallen leaves round the camera. The worker says where soil lies open (tile.turf, one byte a metre);
// the vertex shader asks the same noise as the painted ground, so blades stand exactly where the paint is green.
import { gl, Program, buffer, vao, target, bindTarget, state } from '../core/gl.js';
import { FRAME, UTIL, GOUT } from '../glsl/common.js';

const CS = 4, HALF = 16384, TS = 512; // patches of 4 m
const h2 = (a, b) => { let h = (Math.imul(a, 374761393) + Math.imul(b, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; };
const VS = FRAME + UTIL + `
#define TB -.55
layout(location=0) in vec4 aP;layout(location=1) in vec4 aQ;layout(location=2) in vec4 iP;layout(location=3) in float iK;uniform sampler2D tG;uniform int uBase;uniform float uR;uniform vec3 uMe;
out vec3 vC,vN;out vec3 vP;out float vA;
void main(){vec2 p=iP.xz;float kd=floor(iK),r=fract(iK),dist=length(iP.xyz-uCam.xyz);int id=gl_InstanceID+uBase;vec4 G=texelFetch(tG,ivec2(id&255,id>>8),0);float g=G.a;
  float s=iP.w*g*(1.-smoothstep(uR*.62,uR,dist));if(s<.012){gl_Position=vec4(2.,2.,2.,1.);return;}
  float a=r*6.2832,c=cos(a),n=sin(a);vec3 q=aP.xyz*vec3(.55+.45*g,1.,.55+.45*g);q.xz=mat2(c,-n,n,c)*q.xz;float wd=kd>4.5?1.:mix(1.5,1.,smoothstep(.05,.3,iP.w));q*=vec3(s*wd,s,s*wd);
  float t=uCam.w,h=aP.y;if(kd<4.5||kd>5.5){float w=(.30+uWind.z*2.6)*h*h*s*.55;q.x+=w*(sin(t*1.5+p.x*.35+p.y*.2)+.45*sin(t*4.1+p.x*2.1));q.z+=w*(cos(t*1.2+p.y*.35)+.45*sin(t*4.6+p.y*1.9));
    vec2 d=p+q.xz-uMe.xz;float dl=length(d);float b=(1.-smoothstep(.16,.62,dl))*step(abs(iP.y-uMe.y),.6);q.xz+=d/max(dl,.05)*b*h*s*.8;q.y*=1.-.72*b;}
  vP=iP.xyz+q-uCam.xyz;vN=normalize(mix(vec3(q.x,s*1.6,q.z),vec3(0,1,0),.55));
  vec3 gr=G.rgb*G.rgb;vec3 tip=mix(vec3(1.55,1.50,1.05),vec3(1.25,1.45,1.0),r);vec3 co=gr*mix(vec3(.78,.82,.80),tip,h);
  if(r>.88&&kd<2.5)co=mix(co,vec3(.52,.44,.20)*(.7+.5*h),.65*h);if(kd>=3.5&&kd<4.5){co=mix(gr*vec3(.95,1.0,.8),vec3(.86,.83,.76),smoothstep(.55,.72,h));}
  if(aQ.w>.5)co=mix(co,aQ.rgb*aQ.rgb,1.);
  if(kd>4.5){float v=fract(r*37.);vec3 L=v<.42?vec3(.45,.29,.07):v<.68?vec3(.27,.15,.06):v<.88?vec3(.30,.33,.07):vec3(.60,.42,.08);if(kd>5.5)L=vec3(.70,.13,.05);co=L*(.75+.5*fract(r*91.));vN=vec3(0,1,0);}
  vC=co;vA=kd>4.5?1.:mix(.55,1.,h);gl_Position=uViewProj*vec4(vP,1.);}`;
// What the painted ground says about each tuft (how green it is there and in which colour) is asked once, when the tufts are laid out, and kept in a small picture, one dot a tuft.
const BAKE_H = 160, BAKE_VS = FRAME + UTIL + `
layout(location=0) in vec4 iP;layout(location=1) in float iK;uniform sampler2DArray tM0;uniform sampler2D tLand;uniform int uBase;out vec4 vG;
float t0(vec2 q,float l){return textureLod(tM0,vec3(q,l),1.).r;}
void main(){vec2 p=iP.xz;float kd=floor(iK);float nz=t0(p/61.,12.),nz2=t0(p/17.+.3,9.);float g=1.;
  if(kd<1.5){vec4 lc=textureLod(tLand,(p+16384.)/32768.,0.);float n3=t0(p/7.3+.6,12.);float old=max(smoothstep(2500.,1700.,abs(p.x+350.))*smoothstep(3500.,2900.,abs(p.y+2350.)),.85*smoothstep(2300.,1700.,abs(p.x+700.))*smoothstep(4100.,3700.,abs(p.y-2900.)))*(1.-.75*smoothstep(.7,.95,lc.g))*smoothstep(.03,.22,lc.r);
    g=smoothstep(.085,.22,.07+lc.g*1.05+.80*(nz-.5)+.50*(nz2-.5)+.10*(n3-.5)-lc.r*.80-.52*old);}
  else if(kd<2.5)g=smoothstep(.69,.62,.6*nz2+.7*t0(mat2(.79,.61,-.61,.79)*p/47.+.1,9.)+.3*nz-.31);else if(kd<3.5)g=smoothstep(.62,.56,nz2);
  int id=gl_VertexID+uBase;vG=vec4(textureLod(tM0,vec3(p/6.,8.),2.).rgb,g);gl_PointSize=1.;gl_Position=vec4((float(id&255)+.5)/128.-1.,(float(id>>8)+.5)/float(${BAKE_H / 2})-1.,0.,1.);}`, BAKE_FS = `in vec4 vG;out vec4 o;void main(){o=vG;}`;
const FS = FRAME + UTIL + GOUT + `in vec3 vC,vN,vP;in float vA;void main(){gCrisp=1.;putSurf(vC,normalize(vN),.8,0.,vA,0.,3.,.6,vec2(100.));}`;

// one tuft of unit height: n bent blades of two pieces; k 0 grass, 1 broad weed with small flowers, 2 kash
function tuft(k) {
  const v = [], ix = []; let sd = k * 91 + 7; const R = () => h2(sd++, 17) / 4294967296; const put = (x, y, z, c) => { v.push(x, y, z, 0, ...(c || [0, 0, 0, 0])); return v.length / 8 - 1; };
  const n = [8, 7, 6][k]; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + R(), o = 0.10 + 0.55 * R(), l = [0.35, 0.8, 0.22][k] * (0.5 + R()), H = 0.62 + 0.38 * R(), w = [0.055, 0.17, 0.02][k], ca = Math.cos(a), sa = Math.sin(a), x = ca * o * (k === 2 ? 0.3 : 0.6), z = sa * o * (k === 2 ? 0.3 : 0.6), P = (t, e) => { const y = H * (1 - (1 - t) ** 1.5 * 1) * (k === 1 ? 0.7 : 1), d = l * t * t, ww = w * (k === 1 ? Math.sin(0.35 + t * 2.7) : 1 - t * 0.85); return [x + ca * d - sa * ww * e, y, z + sa * d + ca * ww * e]; };
    const p = [put(...P(0, -1)), put(...P(0, 1)), put(...P(0.5, -1)), put(...P(0.5, 1)), put(...P(1, 0))]; ix.push(p[0], p[1], p[3], p[0], p[3], p[2], p[2], p[3], p[4]);
    if (k === 2) { const T = P(1, 0); for (let e = 0; e < 9; e++) { const u = e / 9, f = e * 2.4, C = [0.86 + 0.06 * (e & 1), 0.83 + 0.05 * (e & 1), 0.76, 1], bx = T[0] + ca * 0.10 * u * u, by = T[1] - 0.03 + 0.17 * u, bz = T[2] + sa * 0.10 * u * u, r = 0.030 * (1 - u * 0.5), q = [put(bx - Math.sin(f) * 0.004, by, bz + Math.cos(f) * 0.004, C), put(bx + Math.sin(f) * 0.004, by + 0.01, bz - Math.cos(f) * 0.004, C), put(bx + Math.cos(f) * r + ca * 0.03, by + 0.055, bz + Math.sin(f) * r + sa * 0.03, C)]; ix.push(q[0], q[1], q[2]); } }
    if (k === 1 && i < 3) { const T = P(0.8, 0), C = i === 0 ? [0.98, 0.95, 0.9, 1] : i === 1 ? [0.95, 0.8, 0.25, 1] : [0.75, 0.55, 0.9, 1], u = 0.075; const q = [put(T[0] - u, T[1] + 0.12, T[2], C), put(T[0], T[1] + 0.12, T[2] - u, C), put(T[0] + u, T[1] + 0.12, T[2], C), put(T[0], T[1] + 0.12, T[2] + u, C)]; ix.push(q[0], q[2], q[1], q[0], q[3], q[2]); } }
  return [new Float32Array(v), new Uint16Array(ix)];
}
// a fallen leaf: a curled lozenge of four faces, a few centimetres long
const LEAFM = [new Float32Array([-0.5, 0.10, 0, 0, 0, 0, 0, 0, 0, 0.02, -0.21, 0, 0, 0, 0, 0, 0.55, 0.16, 0.04, 0, 0, 0, 0, 0, 0, 0.06, 0.22, 0, 0, 0, 0, 0, 0.02, 0.09, 0, 0, 0, 0, 0, 0]), new Uint16Array([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4])];

export class Meadow {
  constructor() { this.prog = new Program('meadow', VS, FS); this.pBake = new Program('meadowbake', BAKE_VS, BAKE_FS); this.tG = target(256, BAKE_H, ['rgba8'], { filter: 'nearest' }); this.max = 30000; this.kinds = [tuft(0), tuft(1), tuft(2), LEAFM].map(([v, i], k) => { const vb = buffer(v), ib = buffer(i, gl.ELEMENT_ARRAY_BUFFER), cap = k === 0 ? this.max : k === 3 ? 5000 : 2600, data = new Float32Array(cap * 5), b = buffer(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); return { va: vao([{ b: vb, loc: 0, n: 4, stride: 32, off: 0 }, { b: vb, loc: 1, n: 4, stride: 32, off: 16 }, { b, loc: 2, n: 4, stride: 20, off: 0, div: 1 }, { b, loc: 3, n: 1, stride: 20, off: 16, div: 1 }], ib), pts: vao([{ b, loc: 0, n: 4, stride: 20, off: 0 }, { b, loc: 1, n: 1, stride: 20, off: 16 }]), b, data, cap, ni: i.length, n: 0, sec: [] }; }); this.cells = new Map(); this.dirty = true; this.c = [1e9, 0]; }
  // open soil at a point: 0 none, 1 land between houses, 2 park or field, 3 mown pitch, 4 tall wild growth
  turf(g, x, z) { const t = g.world.tileAt(x, z); if (!t || !t.turf) return -1; const i = Math.floor(x - t.x + TS / 2), j = Math.floor(z - t.z + TS / 2); return t.turf[Math.min(512, Math.max(0, j)) * 513 + Math.min(512, Math.max(0, i))]; }
  patch(g, a, b, dens) {
    const out = [[], [], [], []], x0 = a * CS, z0 = b * CS, m = this.turf(g, x0 + 2, z0 + 2); if (m < 0) return null; let any = 0; for (const [u, v] of [[0, 0], [4, 0], [0, 4], [4, 4], [2, 2]]) if (this.turf(g, x0 + u, z0 + v) > 0) any = 1;
    const W = g.world; if (any) { const n = Math.round(CS * CS * dens); for (let k = 0; k < n; k++) { const h = h2(a * 7919 + k, b * 104729 + k * 31), x = x0 + ((h & 1023) / 1024) * CS, z = z0 + (((h >>> 10) & 1023) / 1024) * CS, r = ((h >>> 20) & 1023) / 1024, t = this.turf(g, x, z); if (t <= 0) continue; const y = W.floor(x, z, 2.4); if (!(y > -0.5) || y > 0.35) continue; const r2 = (h2(h, 5) & 1023) / 1024;
      if (t === 4 && r2 < 0.03) { out[2].push(x, y, z, 1.35 + 0.8 * r, 4 + r * 0.999); continue; }
      const wild = t === 4 ? 1.9 : t === 3 ? 0.45 : t === 2 ? 0.8 : 1, big = r2 > 0.93 ? 1.7 : 1; if (r2 < 0.045 && t !== 3) out[1].push(x, y, z, (0.13 + 0.15 * r) * Math.min(1.3, wild), t + r * 0.999); else out[0].push(x, y, z, (0.085 + 0.105 * r2) * wild * big, Math.min(t, 3) + r * 0.999); } }
    // leaves under the trees of this patch, on soil and pavement alike
    const tl = W.tileAt(x0 + 2, z0 + 2); if (tl && tl.trees) for (const T of [tl.trees.arr]) for (let q = 0; q < T.length; q += 4) { const dx = T[q] - x0 - 2, dz = T[q + 1] - z0 - 2, ty = T[q + 2], R = [5.2, 3.6, 4.4, 1.2, 2.6, 0.9][ty] * T[q + 3]; if (Math.abs(dx) > R + 2 || Math.abs(dz) > R + 2) continue; const n = Math.round(CS * CS * [0.9, 0.7, 1.5, 0.15, 0.6, 0.4][ty]); for (let k = 0; k < n; k++) { const h = h2(a * 31 + k * 977 + q, b * 131 + k), x = x0 + ((h & 1023) / 1024) * CS, z = z0 + (((h >>> 10) & 1023) / 1024) * CS, d = Math.hypot(x - T[q], z - T[q + 1]); if (d > R * (0.55 + 0.5 * ((h >>> 20) & 255) / 255) || d < 0.3) continue; const y = W.floor(x, z, 2.4); if (!(y > -0.5) || y > 0.6) continue; out[3].push(x, y + 0.012 + (this.turf(g, x, z) > 0 ? 0.03 : 0), z, 0.10 + 0.08 * ((h >>> 24) & 127) / 127, (ty === 2 && h & 0x40000000 ? 6 : 5) + (((h >>> 6) & 1023) / 1024) * 0.999); } }
    return out.map((q) => new Float32Array(q));
  }
  update(g, q, p) {
    const R = (this.R = q.detail >= 1.2 ? 32 : q.detail >= 0.8 ? 25 : 16), dens = q.detail >= 1.2 ? 19 : q.detail >= 0.8 ? 14 : 7, ca = Math.floor(p[0] / CS), cb = Math.floor(p[2] / CS), n = Math.ceil(R / CS); if (dens !== this.dens) { this.cells.clear(); this.dens = dens; }
    let made = 0; const t0 = performance.now(); outer: for (let r = 0; r <= n; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const k = (ca + i) * 65536 + cb + j; if (this.cells.has(k) || Math.hypot(i * CS, j * CS) > R + CS) continue; const c = this.patch(g, ca + i, cb + j, dens); if (!c) continue; this.cells.set(k, { a: ca + i, b: cb + j, c }); this.dirty = true; if (++made && performance.now() - t0 > (this.cells.size < 60 ? 5 : 1.4)) break outer; }
    if (this.cells.size > 700) for (const [k, c] of this.cells) if (Math.abs(c.a - ca) > n + 3 || Math.abs(c.b - cb) > n + 3) { this.cells.delete(k); }
    if (this.dirty || Math.hypot(p[0] - this.c[0], p[2] - this.c[1]) > 5) { this.dirty = false; this.c = [p[0], p[2]]; this.lay(p, R); }
  }
  // the tufts of sixteen squares one after another, so that squares behind the camera cost nothing
  lay(p, R) {
    const S = (R + 8) / 2, box = Array.from({ length: 16 }, () => []); for (const c of this.cells.values()) { const x = (c.a + 0.5) * CS - p[0], z = (c.b + 0.5) * CS - p[2]; if (Math.hypot(x, z) > R + 8) continue; box[Math.min(3, Math.max(0, Math.floor(z / S + 2))) * 4 + Math.min(3, Math.max(0, Math.floor(x / S + 2)))].push(c); }
    let base = 0; for (let e = 0; e < 4; e++) { const K = this.kinds[e]; let o = 0; K.sec.length = 0; K.base = base; for (let s = 0; s < 16; s++) { const o0 = o; for (const c of box[s]) { const d = c.c[e]; if (!d.length || o + d.length > K.data.length) continue; K.data.set(d, o); o += d.length; } if (o > o0) K.sec.push([o0 / 5, (o - o0) / 5, p[0] + ((s & 3) - 1.5) * S, p[2] + ((s >> 2) - 1.5) * S, S * 0.71 + CS]); } K.n = o / 5; base += K.n; if (o) { gl.bindBuffer(gl.ARRAY_BUFFER, K.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, K.data.subarray(0, o)); } } this.todo = true;
  }
  forget(x, z) { for (const [k, c] of this.cells) if (Math.abs((c.a + 0.5) * CS - x) < TS / 2 + 4 && Math.abs((c.b + 0.5) * CS - z) < TS / 2 + 4) this.cells.delete(k); this.dirty = true; }
  bake(m0, land) { if (!this.todo || !m0 || !land) return; this.todo = false; bindTarget(this.tG); state.blend(null); state.depth(false, false); this.pBake.use({ tM0: m0, tLand: land }); for (const K of this.kinds) if (K.n) { this.pBake.set({ uBase: K.base }); gl.bindVertexArray(K.pts); gl.drawArrays(gl.POINTS, 0, K.n); } }
  draw(ctx, me) { if (ctx.cam.p[1] > 45) return 0; if (this.todo) return 0; this.prog.use({ tG: this.tG.t }); this.prog.set({ uR: this.R, uMe: me }); const c = ctx.cam.p; let tri = 0; for (const K of this.kinds) { if (!K.n) continue; gl.bindVertexArray(K.va); gl.bindBuffer(gl.ARRAY_BUFFER, K.b); for (const [at, n, x, z, r] of K.sec) { if (!ctx.sphere(x - c[0], -c[1], z - c[2], r)) continue; gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 20, at * 20); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 20, at * 20 + 16); this.prog.set({ uBase: K.base + at }); gl.drawElementsInstanced(gl.TRIANGLES, K.ni, gl.UNSIGNED_SHORT, 0, n); tri += (n * K.ni) / 3; } } return tri; }
}
