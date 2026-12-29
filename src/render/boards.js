// Everything with writing on it: station names, shop boards, posters, price lists, number plates, screens.
// Text is painted on a canvas into a shared texture (Bengali and Latin), then drawn as flat boards in the world.
//
//   const h = g.boards.add({ p:[x,y,z], yaw, pitch:0, w:2.4, h:.6, glow:0..1, night:false, back:false, range:80, art })
//   art = { key?, bg:'#1a4fa0', fg:'#fff', border:'#fff', radius:0, style:'enamel'|'paint'|'flex'|'paper'|'led'|'chalk'|'wood',
//           lines:[{ t:'শিয়ালদহ', s:.5, w:800, c:'#fff', y:.4, a:'center', x:.5, f:'serif'|'sans' }], draw:(ctx,w,h)=>{}, px:128 }
//   Boards with the same art share one painting. (x,y,z) is the middle; yaw is the way the board faces.
//   g.boards.set(h, { art })   repaint      g.boards.move(h, p, yaw)      g.boards.drop(h)
import { gl, Program, buffer, vao, texture, bindTex, resetTexCache } from '../core/gl.js';
import { FRAME, UTIL, GOUT } from '../glsl/common.js';

const SIZE = 2048, CELL = 64, N = SIZE / CELL, LAYERS = 3, MAX = 900;
const VS = FRAME + UTIL + `layout(location=0) in vec4 iP;layout(location=1) in vec4 iS;layout(location=2) in vec4 iUv;layout(location=3) in vec4 iX;out vec3 vP,vN;out vec2 vUv;flat out vec4 vX;out vec2 vL;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);float s=sin(iP.w),c=cos(iP.w),sp=sin(iS.z),cp=cos(iS.z);vec3 f=vec3(s*cp,sp,c*cp),r=vec3(c,0.,-s),u=cross(f,r);vec3 w=iP.xyz-uCam.xyz+r*(q.x-.5)*iS.x+u*(q.y-.5)*iS.y;vP=w;vN=f;vUv=mix(iUv.xy,iUv.zw,vec2(q.x,1.-q.y));vX=iX;vL=q;gl_Position=uViewProj*vec4(w,1.);}`;
const FS = FRAME + UTIL + GOUT + `in vec3 vP,vN;in vec2 vUv,vL;flat in vec4 vX;uniform sampler2DArray tArt;
void main(){vec4 a=texture(tArt,vec3(vUv,vX.x),-.6);if(a.a<.4)discard;bool back=!gl_FrontFacing;if(back&&vX.z<.5)discard;vec3 al=back?vec3(.09,.09,.10):a.rgb/max(a.a,.01);vec3 N=back?-vN:vN;float em=vX.y>=0.?vX.y:-vX.y*uMisc.w;putSurf(al*al*(al*.305+.682)+al*.0125,N,vX.w,0.,1.,back?0.:em*3.,0.,0.,vec2(100.));}`;
let boardId = 0;
const FONT = { sans: '"Baloo Da 2","Hind Siliguri","Noto Sans Bengali","Bangla Sangam MN",sans-serif', serif: '"Tiro Bangla","Noto Serif Bengali","Bangla MN","Times New Roman",serif', hand: '"Galada","Atma","Bangla MN",cursive', mono: '"DM Mono",ui-monospace,Menlo,monospace' };

export class Boards {
  constructor() {
    this.prog = new Program('board', VS, FS); this.tex = texture({ kind: 'array', w: SIZE, h: SIZE, d: LAYERS, fmt: 'rgba8', mips: 6, aniso: 8 }); this.used = Array.from({ length: LAYERS }, () => new Uint8Array(N * N)); this.arts = new Map(); this.list = new Map(); this.data = new Float32Array(MAX * 16); this.buf = buffer(this.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.va = vao([0, 1, 2, 3].map((l) => ({ b: this.buf, loc: l, n: 4, stride: 64, off: l * 16, div: 1 }))); this.n = 0; this.dirtyMips = false;
    this.cv = document.createElement('canvas'); this.x = this.cv.getContext('2d', { willReadFrequently: true });
  }
  add(o) { const h = ++boardId, b = { range: 90, glow: 0, pitch: 0, rough: 0.55, ...o, id: h }; b.a = this.paint(b.art, b.w, b.h); this.list.set(h, b); return h; }
  move(h, p, yaw) { const b = this.list.get(h); if (b) { b.p = p; if (yaw !== undefined) b.yaw = yaw; } }
  set(h, o) { const b = this.list.get(h); if (!b) return; if (o.art) { const old = b.a; b.a = this.paint(o.art, b.w, b.h); this.release(old); } Object.assign(b, o); }
  drop(h) { const b = this.list.get(h); if (!b) return; this.release(b.a); this.list.delete(h); }
  release(a) { if (!a || --a.refs > 0) return; a.idle = performance.now(); }
  // paints (or finds) a piece of art and returns its place in the texture
  paint(art, w, h) {
    const px = art.px || Math.min(256, Math.max(64, Math.round(h * 150))), ch = Math.max(1, Math.min(8, Math.round(px / CELL))), cw = Math.max(1, Math.min(16, Math.round((ch * w) / h))); const key = (art.key || JSON.stringify(art.lines ? { ...art, draw: undefined } : art)) + '|' + cw + 'x' + ch; let a = this.arts.get(key); if (a) { a.refs++; return a; }
    let s = this.find(cw, ch); if (!s) { this.sweep(true); s = this.find(cw, ch); } if (!s) return null; const [layer, x, y] = s; this.fillCells(layer, x, y, cw, ch, 1); a = { key, layer, x, y, cw, ch, refs: 1, uv: [(x * CELL + 0.75) / SIZE, (y * CELL + 0.75) / SIZE, ((x + cw) * CELL - 0.75) / SIZE, ((y + ch) * CELL - 0.75) / SIZE] }; this.arts.set(key, a); this.render(art, a); return a;
  }
  find(cw, ch) { for (let l = 0; l < LAYERS; l++) { const U = this.used[l]; for (let y = 0; y + ch <= N; y += ch) for (let x = 0; x + cw <= N; x++) { let ok = true; for (let j = 0; j < ch && ok; j++) for (let i = 0; i < cw; i++) if (U[(y + j) * N + x + i]) { ok = false; x += i; break; } if (ok) return [l, x, y]; } } return null; }
  fillCells(l, x, y, cw, ch, v) { for (let j = 0; j < ch; j++) this.used[l].fill(v, (y + j) * N + x, (y + j) * N + x + cw); }
  sweep(all) { const now = performance.now(); for (const [k, a] of this.arts) if (a.refs <= 0 && (all || now - a.idle > 60000)) { this.fillCells(a.layer, a.x, a.y, a.cw, a.ch, 0); this.arts.delete(k); } }
  render(art, a) {
    const W = a.cw * CELL, H = a.ch * CELL, x = this.x; this.cv.width = W; this.cv.height = H; x.clearRect(0, 0, W, H); x.save(); const st = art.style || 'enamel';
    if (art.bg !== null) { x.fillStyle = art.bg || '#f4efe2'; if (art.radius) { x.beginPath(); x.roundRect(0, 0, W, H, art.radius * H); x.fill(); x.clip(); } else x.fillRect(0, 0, W, H); }
    if (st === 'flex' && art.bg) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.18)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    if (art.border) { x.strokeStyle = art.border; const b = art.bw || Math.max(2, H * 0.035); x.lineWidth = b; x.strokeRect(b * 1.6, b * 1.6, W - b * 3.2, H - b * 3.2); }
    x.textBaseline = 'middle'; for (const l of art.lines || []) { let sz = (l.s || 0.5) * H; const max = (l.max || 0.92) * W; const face = (z) => `${l.i ? 'italic ' : ''}${l.w || 700} ${z.toFixed(1)}px ${FONT[l.f || art.f || 'sans'] || l.f}`; x.font = face(sz); const wide = x.measureText(l.t).width; if (wide > max) { sz = Math.max(6.6, (sz * max * 0.985) / wide); x.font = face(sz); } x.textAlign = l.a || 'center'; const X = (l.x ?? (l.a === 'left' ? 0.05 : l.a === 'right' ? 0.95 : 0.5)) * W, Y = (l.y ?? 0.5) * H + sz * 0.07; if (l.shadow || (art.shadow && l.shadow !== null)) { x.fillStyle = l.shadow || art.shadow; x.fillText(l.t, X + sz * 0.05, Y + sz * 0.05); } if (l.stroke) { x.strokeStyle = l.stroke; x.lineWidth = sz * 0.12; x.lineJoin = 'round'; x.strokeText(l.t, X, Y); } x.fillStyle = l.c || art.fg || '#1b2340'; x.fillText(l.t, X, Y); }
    if (art.draw) { x.save(); art.draw(x, W, H); x.restore(); }
    if (st === 'paint' || st === 'wood' || st === 'enamel') { let r = (a.x * 7919 + a.y * 104729 + a.layer * 31) >>> 0; const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296); x.globalCompositeOperation = 'source-atop'; const n = st === 'enamel' ? 10 : 34; for (let k = 0; k < n; k++) { x.globalAlpha = 0.03 + rnd() * (st === 'enamel' ? 0.04 : 0.09); x.fillStyle = rnd() < 0.5 ? '#1a1206' : '#fff8e8'; const y = rnd() * H; x.fillRect(rnd() * W, y, (0.02 + rnd() * 0.12) * W, 1 + rnd() * H * 0.05); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    x.restore(); const im = x.getImageData(0, 0, W, H); gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex.tex); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, a.x * CELL, a.y * CELL, a.layer, W, H, 1, gl.RGBA, gl.UNSIGNED_BYTE, im.data); resetTexCache(); this.dirtyMips = true;
  }
  draw(ctx) {
    if (ctx.pass !== 'g' || !this.list.size) return; const c = ctx.cam.p, d = this.data; let n = 0; for (const b of this.list.values()) { if (!b.a || b.hide || n >= MAX) continue; const dx = b.p[0] - c[0], dy = b.p[1] - c[1], dz = b.p[2] - c[2]; if (Math.hypot(dx, dy, dz) > b.range || !ctx.sphere(dx, dy, dz, b.w)) continue; const o = n++ * 16; d[o] = b.p[0]; d[o + 1] = b.p[1]; d[o + 2] = b.p[2]; d[o + 3] = b.yaw || 0; d[o + 4] = b.w; d[o + 5] = b.h; d[o + 6] = b.pitch; d[o + 7] = 0; d.set(b.a.uv, o + 8); d[o + 12] = b.a.layer; d[o + 13] = b.night ? -b.glow : b.glow; d[o + 14] = b.back ? 1 : 0; d[o + 15] = b.rough; } this.n = n; if (!n) return;
    if (this.dirtyMips) { gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex.tex); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); resetTexCache(); this.dirtyMips = false; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.subarray(0, n * 16)); this.prog.use({ tArt: this.tex }); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.enable(gl.CULL_FACE);
  }
}
