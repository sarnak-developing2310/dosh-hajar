// Streams the city around the camera and draws it.
import { gl, Program, buffer, freeBuffer, vao, texture, state, roomBuffer, fillBuffer } from '../core/gl.js';
import { BLD_VS, BLD_FS, GND_VS, GND_FS, RIV_VS, RIV_FS, DEPTH_HEAD, DEPTH_FS } from './surfaces.js';
import { StaticMesh, matTextures } from './meshes.js';
import { smooth } from '../core/math.js';
import { Hidden } from './hidden.js';
import { caps } from '../core/gl.js';
import { FRAME } from '../glsl/common.js';

const HALF = 16384, TS = 512, NT = 64, NR = 16, RS = TS * 4; const LK = caps.clip ? '.0012' : '.006';
const SO = [0, 0, 0], SB = { uOff: SO, uSink: 0, uFade: 1, uNearM: null }, SG = { uOff: SO, uScale: 32, uFade: 1 };
const STEPS = [0, 4, 6, 8, 10, 12, 14, 17, 21, 30]; // heights of worker.js lay()
const LOWH = 17; // one of STEPS: trees and most houses are lower
const STEP = 1.2e6; // bytes of new meshes a frame may carry over
const ix = (d) => ({ ib: d.IB || buffer(d.ib, gl.ELEMENT_ARRAY_BUFFER), it: d.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, n: d.n });
const bldVAO = (d) => { const vb = d.VB || buffer(new Uint8Array(d.vb)), i = ix(d), s = 16; return { ...i, vb, va: vao([{ b: vb, loc: 0, n: 4, type: gl.SHORT, int: true, stride: s, off: 0 }, { b: vb, loc: 1, n: 4, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 8 }, { b: vb, loc: 2, n: 2, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 12 }, { b: vb, loc: 3, n: 2, type: gl.BYTE, norm: true, stride: s, off: 14 }], i.ib) }; };
const gndVAO = (d) => { const vb = d.VB || buffer(new Uint8Array(d.vb)), i = ix(d), s = 20; return { ...i, vb, va: vao([{ b: vb, loc: 0, n: 4, type: gl.SHORT, int: true, stride: s, off: 0 }, { b: vb, loc: 1, n: 1, type: gl.FLOAT, stride: s, off: 8 }, { b: vb, loc: 2, n: 4, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 12 }, { b: vb, loc: 3, n: 4, type: gl.UNSIGNED_BYTE, int: true, stride: s, off: 16 }], i.ib) }; };
const free = (g) => { if (!g) return; gl.deleteVertexArray(g.va); freeBuffer(g.vb); freeBuffer(g.ib); };

const NONE = [0, 0], NOBODY = [1e6, 0, 0];
export class City {
  constructor(trees) {
    const dv = (vs) => FRAME + DEPTH_HEAD + vs.slice(FRAME.length); const lk = { LIFTK: LK };
    this.pB = new Program('building', BLD_VS, BLD_FS, { RELIEF: 1 }); this.pBf = new Program('buildingfade', BLD_VS, BLD_FS, { FADE: 1 }); this.pBd = new Program('buildingfar', BLD_VS, BLD_FS, { FAR: 1 }); this.pBs = new Program('bldS', dv(BLD_VS), DEPTH_FS, { DEPTH: 1, SHADOWP: 1 }); this.pBh = new Program('bldH', dv(BLD_VS), DEPTH_FS, { DEPTH: 1, HEIGHTP: 1 });
    this.pG = new Program('ground', GND_VS, GND_FS, lk); this.pGc = new Program('groundcut', GND_VS, GND_FS, { ...lk, CUT: 1 }); this.pGf = new Program('groundfade', GND_VS, GND_FS, { ...lk, FADE: 1 }); this.pR = new Program('river', RIV_VS, RIV_FS); this.trees = trees; this.rVAO = gl.createVertexArray();
    this.hidden = new Hidden(); this.inbox = []; this.tiles = new Map(); this.regions = new Map(); this.pending = new Map(); this.regPending = new Set(); this.ver = 1; this.r0 = 850; this.r1 = 3600; this.wakes = new Float32Array(96); this.fine = true; this.jobs = []; this.jobCb = new Map(); this.jobId = 0; this.onTile = null; this.onDrop = null; this.stats = {};
  }
  start(buf, onReady, infill = null, shrines = null) {
    this.workers = []; const nW = Math.max(2, Math.min(4, (navigator.hardwareConcurrency || 4) - 2)); let ready = 0;
    for (let k = 0; k < nW; k++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.busy = 0; w.onmessage = (e) => { const m = e.data; if (m.t === 'ready') { ready++; w.ok = true; if (k === 0) { this.info = m; this.land = texture({ w: m.land.N, h: m.land.N, data: m.land.d, mips: true }); this.sdfTex = texture({ w: m.sn, h: m.sn, fmt: 'r8', data: m.sdf }); } if (ready === nW) onReady(this.info); } else if (m.t === 'tile') { w.busy--; this.inbox.push(m); } else if (m.t === 'region') { w.busy--; this.inbox.push(m); } else if (m.t === 'landmark') { w.busy--; this.onLandmark && this.onLandmark(m); } else if (m.t === 'job') { w.busy--; const cb = this.jobCb.get(m.id); this.jobCb.delete(m.id); cb && cb[0](m.r); } else if (m.t === 'error') { w.busy--; console.error('worker', m.msg); if (m.job) { const cb = this.jobCb.get(m.id); this.jobCb.delete(m.id); cb && cb[1](new Error(m.msg)); } } this.pumpJobs(); }; w.onerror = (e) => console.error('worker failed', e.message, e.filename, e.lineno); w.postMessage({ t: 'init', buf: buf.slice(0), infill, shrines }); this.workers.push(w); }
  }
  sdf(x, z) { const n = this.info.sn, s = n / (2 * HALF), d = this.info.sdf; const fx = (x + HALF) * s - 0.5, fz = (z + HALF) * s - 0.5, i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz))), u = fx - i, v = fz - j, k = j * n + i; return ((d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + n] * (1 - u) + d[k + n + 1] * u) * v - 128) * 0.75; }
  // Runs export `fn` of a module (URL relative to world/worker.js) in a worker: fn(C, args, tools) -> plain data. Low prio runs last.
  job(url, fn, args, low) { return new Promise((ok, no) => { const id = ++this.jobId; this.jobCb.set(id, [ok, no]); const m = { t: 'job', id, url, fn, args }; if (low) this.jobs.push(m); else this.jobs.unshift(m); this.pumpJobs(); }); }
  pumpJobs() { while (this.jobs.length && this.post(this.jobs[0])) this.jobs.shift(); }
  post(msg) { let w = null; for (const q of this.workers) if (q.ok && (!w || q.busy < w.busy)) w = q; if (!w || w.busy > 2) return false; w.busy++; w.postMessage(msg); return true; }
  // Finished meshes wait here. While he plays, at most STEP bytes a frame go to the graphics card and at most one tile or region is put up; behind a black screen (all) everything goes at once.
  intake(all) {
    let room = all ? 1e12 : STEP; while (this.inbox.length) {
      let k = 0; if (!this.inbox[0].up) for (let i = 0; i < this.inbox.length; i++) if (this.inbox[i].t === 'tile') { k = i; break; } if (k) this.inbox.unshift(this.inbox.splice(k, 1)[0]); const m = this.inbox[0];
      if (!m.up) { m.up = []; for (const d of [m.b, m.g, m.g.fly]) if (d && d.n) { const v = new Uint8Array(d.vb.buffer || d.vb, d.vb.byteOffset || 0, d.vb.byteLength), q = new Uint8Array(d.ib.buffer, d.ib.byteOffset, d.ib.byteLength); if (!v.length || !q.length) continue; d.VB = roomBuffer(v.length); d.IB = roomBuffer(q.length, gl.ELEMENT_ARRAY_BUFFER); m.up.push([d.VB, gl.ARRAY_BUFFER, v, 0], [d.IB, gl.ELEMENT_ARRAY_BUFFER, q, 0]); } if (!all) return; }
      while (m.up.length && room > 0) { const u = m.up[0], n = Math.min(u[2].length - u[3], room); fillBuffer(u[0], u[1], u[3], u[2].subarray(u[3], u[3] + n)); u[3] += n; room -= n; if (u[3] >= u[2].length) m.up.shift(); } if (m.up.length || (room <= 0 && !all)) return;
      this.inbox.shift(); if (m.t === 'tile') this.gotTile(m); else this.gotRegion(m); if (!all) return;
    }
  }
  gotTile(m) {
    this.pending.delete(m.id); const old = this.tiles.get(m.id), keep = old && old.near; const i = m.id % NT, j = Math.floor(m.id / NT); const t = { id: m.id, gh: m.g.gh || null, turf: m.g.turf || null, lod: m.lod, x: i * TS - HALF + TS / 2, z: j * TS - HALF + TS / 2, b: m.b.n ? bldVAO(m.b) : null, g: gndVAO(m.g), top: m.top, cull: m.cull, water: m.g.water, lamps: m.g.lamps, stalls: m.g.stalls, coll: m.coll, props: m.props, born: old ? -10 : this.time, trees: this.trees.tileVAO(m.trees), tri: (m.b.n + m.g.n) / 3 };
    if (m.g.fly) { t.fly = new StaticMesh(m.g.fly, [t.x, 0, t.z]); t.flyData = m.g.fly; } t.near = keep || [0, 0]; if (old) this.drop(old, true); this.tiles.set(m.id, t); this.onTile && this.onTile(t);
  }
  // Marks a 64 m block (0..63) of a tile as drawn by the near-street module, so its flat walls are skipped.
  setNear(id, block, on) { const t = this.tiles.get(id); if (!t) return; const k = block >> 5, b = 1 << (block & 31); t.near = t.near.slice(); if (on) t.near[k] |= b; else t.near[k] &= ~b; }
  drop(t, quiet) { free(t.b); free(t.g); if (t.fly) t.fly.free(); gl.deleteVertexArray(t.trees.va); freeBuffer(t.trees.b); this.tiles.delete(t.id); if (this.onDrop) this.onDrop(t); }
  gotRegion(m) { this.regPending.delete(m.id); const i = m.id % NR, j = Math.floor(m.id / NR); const r = { id: m.id, x: i * RS - HALF + RS / 2, z: j * RS - HALF + RS / 2, top: m.top, cull: m.cull, b: m.b.n ? bldVAO(m.b) : null, g: gndVAO(m.g), water: m.g.water }; if (m.g.fly) { r.fly = new StaticMesh({ ...m.g.fly, min: [-1100, 0, -1100], max: [1100, 30, 1100] }, [r.x, 0, r.z]); } this.regions.set(m.id, r); }
  // Requests what is missing, nearest first. Returns outstanding work near the camera.
  update(cam, vel, time, all) {
    this.time = time; this.intake(all); const p = [cam[0] + vel[0] * 1.6, cam[1], cam[2] + vel[2] * 1.6]; const want = []; const hi = Math.max(0, cam[1] - 400); const R0 = this.r0 - Math.min(500, hi * 0.35), R1 = this.r1;
    const ci = Math.floor((p[0] + HALF) / RS), cj = Math.floor((p[2] + HALF) / RS), span = Math.ceil(R1 / RS) + 1; this.nearRegions = new Set();
    for (let j = cj - span; j <= cj + span; j++) for (let i = ci - span; i <= ci + span; i++) { if (i < 0 || j < 0 || i >= NR || j >= NR) continue; const x = i * RS - HALF, z = j * RS - HALF; const dx = Math.max(x - p[0], 0, p[0] - x - RS), dz = Math.max(z - p[2], 0, p[2] - z - RS); if (Math.hypot(dx, dz) > R1 - RS * 0.35) continue; this.nearRegions.add(j * NR + i); for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const id = (j * 4 + b) * NT + i * 4 + a, tx = x + a * TS, tz = z + b * TS; const ex = Math.max(tx - p[0], 0, p[0] - tx - TS), ez = Math.max(tz - p[2], 0, p[2] - tz - TS), d = Math.hypot(ex, ez); const fine = this.fine && cam[1] < 260; const t = this.tiles.get(id); const lod = d < R0 ? (fine && d < (t && t.lod === 3 ? 170 : 70) ? 3 : 0) : 1; if (this.pending.has(id)) continue; if (!t) want.push([d, id, lod]); else if (t.lod !== lod && (lod === 3 || (lod === 0 ? t.lod === 3 || d < R0 - 60 : d > R0 + 420))) want.push([d + (lod === 3 ? 120 : 300), id, lod]); } }
    want.sort((a, b) => a[0] - b[0]); let left = want.length; for (const [, id, lod] of want) { if (!this.post({ t: 'tile', id, lod })) break; this.pending.set(id, lod); left--; }
    if (!want.length || this.regions.size < 40) { const rq = []; for (let j = 0; j < NR; j++) for (let i = 0; i < NR; i++) { const id = j * NR + i; if (this.regions.has(id) || this.regPending.has(id)) continue; rq.push([Math.hypot(i * RS - HALF + RS / 2 - p[0], j * RS - HALF + RS / 2 - p[2]), id, i, j]); } rq.sort((a, b) => a[0] - b[0]); for (const [, id, i, j] of rq) { if (!this.post({ t: 'region', i, j })) break; this.regPending.add(id); } left += rq.length; }
    for (const t of this.tiles.values()) { const r = Math.floor(Math.floor(t.id / NT) / 4) * NR + Math.floor((t.id % NT) / 4); if (!this.nearRegions.has(r) && Math.hypot(t.x - p[0], t.z - p[2]) > R1 + 1500) this.drop(t); }
    this.left = left + this.pending.size + this.regPending.size; return this.left;
  }
  // True once everything within r metres of p is loaded and showing at full detail
  readyAround(p, r) { const a0 = Math.floor((p[0] - r + HALF) / RS), a1 = Math.floor((p[0] + r + HALF) / RS), b0 = Math.floor((p[2] - r + HALF) / RS), b1 = Math.floor((p[2] + r + HALF) / RS); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { if (i < 0 || j < 0 || i >= NR || j >= NR) continue; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) if (!this.tiles.has((j * 4 + b) * NT + i * 4 + a)) return false; if (!this.regions.has(j * NR + i)) return false; } return true; }
  // Decides, per region, whether detailed tiles can replace the far version
  select(ctx) {
    const c = ctx.cam.p; const T = [], R = []; for (const r of this.regions.values()) { let near = this.nearRegions && this.nearRegions.has(r.id); if (near) { const i = r.id % NR, j = Math.floor(r.id / NR); for (let b = 0; b < 4 && near; b++) for (let a = 0; a < 4; a++) if (!this.tiles.has((j * 4 + b) * NT + i * 4 + a)) { near = false; break; } } r.near = near; if (!near) { r.d = Math.hypot(Math.max(Math.abs(r.x - c[0]) - RS / 2, 0), Math.max(Math.abs(r.z - c[2]) - RS / 2, 0)); R.push(r); } }
    for (const t of this.tiles.values()) { const r = this.regions.get(Math.floor(Math.floor(t.id / NT) / 4) * NR + Math.floor((t.id % NT) / 4)); if (!r || r.near) { t.d = Math.hypot(Math.max(Math.abs(t.x - c[0]) - TS / 2, 0), Math.max(Math.abs(t.z - c[2]) - TS / 2, 0)); T.push(t); } } T.sort((a, b) => a.d - b.d); this.drawT = T; this.drawR = R; if (this.meadow && this.mats) this.meadow.bake(this.mats.m0, this.land);
  }
  draw(ctx) {
    const c = ctx.cam.p, P = ctx.pass, sh = P === 'shadow', ht = P === 'height', g = P === 'g'; if (!this.drawT) this.select(ctx); const M = this.mats; let dc = 0, tri = 0; const vis = (t, s, top) => ctx.box(t.x - s - c[0], -6 - c[1], t.z - s - c[2], t.x + s - c[0], top - c[1], t.z + s - c[2]); state.cull(sh || ht ? null : 'back');
    const lim = sh ? [500, 700, 2600, 9000][ctx.cascade] : 1e9; const T = this.fT || (this.fT = []), R = this.fR || (this.fR = []); T.length = R.length = 0; for (const t of this.drawT) if (t.d < lim && vis(t, 264, t.top + 6)) T.push(t); if (!sh || ctx.cascade === 3) for (const r of this.drawR) if (vis(r, 1030, r.top + 8)) R.push(r);
    // which blocks stand behind others: t.low, nothing below LOWH metres shows (ground, trees, low houses); t.gone, nothing at all
    const Q = this.hidden; if (g) { Q.begin(ctx.cam.f, ctx.planes); const ask = (t, s, top) => { const low = Math.min(LOWH, top); t.low = c[1] < 60 && Q.hid(t.oL || (t.oL = {}), c, t.x - s, -2, t.z - s, t.x + s, low, t.z + s); t.gone = t.low && top <= low + 0.5 ? true : t.low && Q.hid(t.oT || (t.oT = {}), c, t.x - s, low - 1, t.z - s, t.x + s, top, t.z + s); }; for (const t of T) ask(t, 262, t.top + 3); for (const r of R) ask(r, 1030, r.top + 3); }
    // from the street only what stands above the roofs in front of it shows in the distance; and a house whose shadow is too short to reach the picture throws none
    const low0 = 1 - smooth(8, 45, c[1]), wide = sh && ctx.cascade === 2, low = (d) => (ht ? 0 : Math.max(sh && ctx.cascade < 3 ? 0 : Math.min(16, Math.max(0, (d - 700) / 130)) * low0, sh ? (d - 1.8 * ctx.R) * ctx.slope : 0));
    const U = sh || ht ? { uLVP: ctx.vp } : { tF0: M.f0, tF1: M.f1, tF2: M.f2, tM0: M.m0, tM1: M.m1, tSign: this.signs }; const go = (p, L, s) => { if (!L.length) return; p.use(U); for (const t of L) { if (!t.b || (g && t.gone)) continue; SO[0] = t.x - c[0]; SO[1] = -c[1]; SO[2] = t.z - c[2]; SB.uFade = t.f ?? 1; SB.uNearM = (!wide && t.near) || NONE; const K = t.cull, size = t.b.it === gl.UNSIGNED_SHORT ? 2 : 4; let a = 0, n = t.b.n; if (K.parts && !t.oP) t.oP = [];
      if (K.cut) { const lo = g && t.low ? Math.max(LOWH, low(t.d)) : low(t.d); if (lo > 0) { let k = 0; while (k + 1 < STEPS.length && STEPS[k + 1] <= lo) k++; n = K.cut[k]; } if (!n) continue; }
      p.set(SB); gl.bindVertexArray(t.b.va); if (!K.parts) { gl.drawElements(gl.TRIANGLES, n, t.b.it, 0); dc++; tri += n / 3; continue; }
      n = 0; for (let k = 0; k <= K.parts.length; k += 7) { const q = K.parts, on = k < q.length && q[k + 1] > 0 && (!sh || q[k + 6] > low(t.d)) && ctx.box(SO[0] + q[k + 2], -6 - c[1], SO[2] + q[k + 3], SO[0] + q[k + 4], q[k + 6] - c[1], SO[2] + q[k + 5]) && !(g && c[1] < 60 && Q.hid(t.oP[k / 7] || (t.oP[k / 7] = {}), c, t.x + q[k + 2], -2, t.z + q[k + 3], t.x + q[k + 4], q[k + 6], t.z + q[k + 5])); if (on) { if (!n) a = q[k]; n = q[k] + q[k + 1] - a; } else if (n && (k >= q.length || q[k + 1] > 0)) { gl.drawElements(gl.TRIANGLES, n, t.b.it, a * size); dc++; tri += n / 3; n = 0; } } } };
    if (sh) { go(this.pBs, T); go(this.pBs, R); } else if (ht) { go(this.pBh, T); go(this.pBh, R); } else { const old = [], nw = []; for (const t of T) { t.f = Math.min(1, (this.time - t.born) / 0.7); (t.f < 1 ? nw : old).push(t); } go(this.pB, old.filter((t) => t.d < 450)); go(this.pBd, old.filter((t) => t.d >= 450)); go(this.pBf, nw); go(this.pBd, R); }
    if (!ht) { for (const t of T) if (t.fly && (!sh || ctx.cascade > 0) && (t.d < 1700 || low0 < 0.6)) { t.fly.draw(ctx); dc++; } for (const r of R) if (r.fly) { r.fly.draw(ctx); dc++; } }
    // trees
    if (!ht && this.trees.c0) { state.cull(null); if (g) { this.trees.gather(T.filter((t) => t.d < 110), c); } this.trees.drawNear(ctx, M.m0, M.m1); if (!sh || ctx.cascade > 0) { this.trees.begin(ctx); for (const t of T) { if ((sh && ctx.cascade === 3 && t.d > 2200) || (g && t.low)) continue; const fr = (t.d > 2600 ? 0.55 : t.d > 1700 ? 0.8 : 1) * Math.min(1, ctx.q.trees); this.trees.drawTile(t.trees, fr); dc++; } } state.cull(sh ? null : 'back'); }
    if (g && this.meadow) { state.cull(null); tri += this.meadow.draw(ctx, this.me || NOBODY); state.cull('back'); }
    if (g) {
      const Ug = { tM0: M.m0, tM1: M.m1, tLand: this.land }; const gd = (p, L, sc) => { if (!L.length) return; p.use(Ug); for (const t of L) { if (t.low) continue; SO[0] = t.x - c[0]; SO[1] = -c[1]; SO[2] = t.z - c[2]; SG.uScale = sc; p.set(SG); gl.bindVertexArray(t.g.va); gl.drawElements(gl.TRIANGLES, t.g.n, t.g.it, 0); dc++; tri += t.g.n / 3; } }; state.cull(null); const cuts = ctx.r ? ctx.r.cuts : [], over = (t) => cuts.some((k) => Math.abs(k.x - t.x) < 256 + k.hx + k.hz && Math.abs(k.z - t.z) < 256 + k.hx + k.hz); gd(this.pG, cuts.length ? T.filter((t) => !over(t)) : T, 32); if (cuts.length) gd(this.pGc, T.filter(over), 32); gd(this.pG, R, 16);
      this.pR.use({ tM0: M.m0, tM1: M.m1, tSdf: this.sdfTex, uWake: this.wakes }); gl.bindVertexArray(this.rVAO); for (const r of [...T, ...R]) if (r.water) { const s = r.g && this.regions.get(r.id) === r ? 1024 : 256; this.pR.set({ uY: -3, uRect: [r.x - s, r.z - s, r.x + s, r.z + s], uOuter: 0 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); dc++; } this.pR.set({ uY: -0.6, uRect: [-90000, -90000, 90000, 90000], uOuter: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); state.cull('back'); this.stats = { dc, tri: Math.round(tri), T: T.length, R: R.length };
    }
  }
}
