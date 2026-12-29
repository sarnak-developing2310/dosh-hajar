// STREET: detailed street walls, shops and pavement stalls round the player, one 64 m block at a time.
// Blocks are built in the city worker (block.js); here they are uploaded (one a frame), drawn, lit, opened and closed by the hour.
import { gl, buffer, freeBuffer, vao, state } from '../core/gl.js';
import { STRIDE } from '../core/mesh.js';
import { TS, NT, HALF } from '../world/citydata.js';
import { matTextures } from '../world/meshes.js';
import { isOpen } from '../sim/hours.js';
import { programs } from './shader.js';
import { KINDS, boardArt, posterArt } from './names.js';

const NEAR = 72, FAR = 98, S = STRIDE + 8, LATE = 2100;
const ATTR = (b) => [[0, 3, 5126, 0], [1, 4, 36255, 12, 1], [2, 4, 5121, 16, 1], [3, 4, 5121, 20, 0, 1], [4, 4, 5121, 24, 0, 1], [5, 4, 5121, 28, 0, 1]].map(([loc, n, type, off, norm, int]) => ({ b, loc, n, type, stride: S, off, norm: !!norm, int: !!int }));

export default class Street {
  constructor(g) { this.g = g; this.blocks = new Map(); this.wait = new Map(); this.ready = []; this.paint = []; this.posts = []; this.open = new Float32Array(64); this.want = new Float32Array(64); this.tick = 0; this.hours = 0; this.vis = []; this.lit = []; this.off = [0, 0, 0]; this.stale = true; this.stats = { blocks: 0, tris: 0, ms: 0 }; 
    // hub.where() keeps the current street's number in g.street, the very name this module is reachable by; keep the module there
    // and remember the number apart (see notes/street.md: the hub should use another field)
    try { Object.defineProperty(g, 'street', { configurable: true, get: () => this, set: (v) => { if (typeof v === 'number') this.name = v; } }); } catch { /* the hub's own field stays */ }
    g.on && g.on('tiledrop', (t) => this.dropTile(t && t.id !== undefined ? t.id : t)); }
  load() { programs(); this.setHours(true); }
  isUp(group) { return !group || this.open[(group - 1) >> 1] > 0.5; }
  setHours(now) { const K = this.g.clock, t = K ? K.t : 36000, sim = this.g.sim; let ch = false; for (let i = 0; i < KINDS.length * 2; i++) { const k = KINDS[i >> 1]; let o = 0; if (k !== 'none') { const tt = i & 1 ? t - LATE : t; try { o = (sim && sim.open ? sim.open(k, tt) : isOpen(k, tt)) ? 1 : 0; } catch { o = isOpen(k, tt) ? 1 : 0; } } if (this.want[i] !== o) { this.want[i] = o; ch = true; } if (now) this.open[i] = o; } if (ch) this.stale = true; }
  update(dt) {
    const g = this.g, p = g.player ? g.player.p : g.cam.p; this.time = (this.time || 0) + dt;
    if ((this.hours -= dt) < 0) { this.hours = 0.7; this.setHours(false); }
    const rate = dt * (g.clock && g.clock.lapse ? 3 : 0.45); for (let i = 0; i < 64; i++) { const d = this.want[i] - this.open[i]; if (d) { const a = this.open[i]; this.open[i] = Math.abs(d) <= rate ? this.want[i] : a + Math.sign(d) * rate; if (a > 0.5 !== this.open[i] > 0.5) this.stale = true; } }
    if ((this.tick -= dt) < 0) { this.tick = 0.2; this.choose(p); this.pickLamps(p); if (this.stale) this.relist(); }
    // at most one upload a frame, then one board a frame: neither may cause a hitch
    if (this.ready.length) this.put(this.ready.shift()); else while (this.paint.length) { const [b, d] = this.paint.shift(); if (b.dead) continue; b.boards.push(g.boards.add(d)); break; }
  }
  choose(p) { // which blocks to ask for and which to let go; nearest first, two jobs at a time
    const i0 = Math.floor((p[0] + HALF) / 64), j0 = Math.floor((p[2] + HALF) / 64); let best = null, bd = this.stats.tris > 265000 ? 44 : NEAR; /* in the densest quarters the outer ring stays painted */ const gap = (i, j) => { const x = (i + 0.5) * 64 - HALF, z = (j + 0.5) * 64 - HALF; return Math.hypot(Math.max(0, Math.abs(p[0] - x) - 32), Math.max(0, Math.abs(p[2] - z) - 32)); };
    for (const b of this.blocks.values()) if (gap(b.i, b.j) > FAR || p[1] > 180) this.drop(b);
    if (this.wait.size > 1 || p[1] > 140) return;
    for (let j = j0 - 2; j <= j0 + 2; j++) for (let i = i0 - 2; i <= i0 + 2; i++) { const d = gap(i, j), key = j * 512 + i; if (d >= bd || this.blocks.has(key) || this.wait.has(key)) continue; const tile = (j >> 3) * NT + (i >> 3), t = this.g.city.tiles.get(tile); if (!t || t.lod !== 3 && t.lod !== 0) continue; bd = d; best = { key, i, j, tile, block: (j & 7) * 8 + (i & 7) }; }
    if (best) { this.wait.set(best.key, best); this.g.city.job('../street/block.js', 'buildBlock', { tile: best.tile, block: best.block }).then((r) => { this.wait.delete(best.key); this.ready.push([best, r]); }, (e) => { if (!this.failed) console.error('street block', e); this.failed = true; setTimeout(() => this.wait.delete(best.key), 4000); }); }
  }
  put([k, r]) {
    const g = this.g; if (this.blocks.has(k.key) || !g.city.tiles.get(k.tile)) return; const b = { ...k, x: r.x, z: r.z, lamps: r.lamps, posts: r.posts, steam: r.steam.map((s) => ({ ...s, h: null })), boards: [], mark: null, n: 0, y1: 0 };
    if (r.vis) { const v = r.vis; b.vb = buffer(new Uint8Array(v.vb)); b.ib = buffer(v.ib, gl.ELEMENT_ARRAY_BUFFER); b.va = vao(ATTR(b.vb), b.ib); b.n = v.n; b.it = v.ib.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT; b.cells = v.cells; b.min = v.min; b.max = v.max; b.y1 = v.max[1]; }
    if (r.col) b.mark = g.world.addMark({ x: r.x, y: 0, z: r.z }, r.col); g.city.setNear(k.tile, k.block, true); this.blocks.set(k.key, b);
    for (const s of r.boards) { const [t, i] = s.key.split('|'); this.paint.push([b, { p: s.p, yaw: s.yaw, w: s.w, h: s.h, range: s.r || 85, glow: s.n || 0, night: true, back: false, art: t === 'poster' ? posterArt(+i) : boardArt(s.key) }]); }
    this.stats.blocks = this.blocks.size; this.stats.ms = r.ms; this.stats.tris = 0; for (const q of this.blocks.values()) this.stats.tris += q.n / 3; this.stale = true;
  }
  drop(b, keepNear) { const g = this.g; b.dead = true; this.blocks.delete(b.key); if (!keepNear) g.city.setNear(b.tile, b.block, false); if (b.va) { gl.deleteVertexArray(b.va); freeBuffer(b.vb); freeBuffer(b.ib); } this.stats.blocks = this.blocks.size; this.stats.tris -= b.n / 3; if (b.mark) g.world.dropMark(b.mark); for (const h of b.boards) g.boards.drop(h); for (const s of b.steam) if (s.h) s.h.stop(); this.stale = true; }
  dropTile(id) { for (const b of [...this.blocks.values()]) if (b.tile === id && !this.g.city.tiles.get(id)) this.drop(b, true); }
  // people's places and kettles follow the shutters
  relist() { this.stale = false; const P = this.posts, X = this.shut || (this.shut = []); P.length = X.length = 0; const air = this.g.R.air; for (const b of this.blocks.values()) { for (const q of b.posts) if (this.isUp(q.g)) P.push(q); else if (q.role === 'seller') X.push(q); for (const s of b.steam) { const up = this.isUp(s.g); if (up && !s.h && air && air.emit) s.h = air.emit('steam', s.p, { rate: 5 }); else if (!up && s.h) { s.h.stop(); s.h = null; } } } }
  pickLamps(p) { const E = this.g.env, L = this.lit; L.length = 0; if (!E || !(E.lamps > 0.02)) return; for (const b of this.blocks.values()) for (const l of b.lamps) { l.d = Math.hypot(l.p[0] - p[0], l.p[2] - p[2]); if (l.d < 62 && this.isUp(l.g)) L.push(l); } L.sort((a, b) => a.d - b.d); if (L.length > 64) L.length = 64; }
  begin() { if (this.g.R.under > 0.5) this.vis.length = 0; }
  draw(ctx) {
    if (ctx.pass === 'height' || this.g.R.under > 0.5 || !this.blocks.size) return; const sh = ctx.pass === 'shadow'; if (sh && ctx.cascade > 1) return; /* the wide shadow maps take the plain walls */ const P = programs(), p = sh ? P.s : P.g, c = ctx.cam.p; let on = false;
    for (const b of this.blocks.values()) { if (!b.n) continue; const y = (b.y1 / 2) - c[1], hx = (b.max[0] - b.min[0]) / 2, hz = (b.max[2] - b.min[2]) / 2; if (!ctx.sphere(b.x + (b.max[0] + b.min[0]) / 2 - c[0], y, b.z + (b.max[2] + b.min[2]) / 2 - c[2], Math.hypot(hx, hz, b.y1 / 2))) continue;
      if (!on) { on = true; p.use(sh ? { uLVP: ctx.vp, uOpen: this.open } : { tM0: matTextures.m0, tM1: matTextures.m1, uOpen: this.open }); state.cull(null); gl.disable(gl.CULL_FACE); if (sh) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2.5, 4); } } const o = this.off; o[0] = b.x - c[0]; o[1] = -c[1]; o[2] = b.z - c[2]; p.set({ uOff: o }); gl.bindVertexArray(b.va); const K = b.cells, sz = b.it === gl.UNSIGNED_SHORT ? 2 : 4; let a = 0, n = 0;
      for (let k = 0; k <= K.length; k += 8) { if (k < K.length && ctx.box(o[0] + K[k + 2], o[1] + K[k + 3], o[2] + K[k + 4], o[0] + K[k + 5], o[1] + K[k + 6], o[2] + K[k + 7])) { if (!n) a = K[k]; n = K[k] + K[k + 1] - a; } else if (n) { gl.drawElements(gl.TRIANGLES, n, b.it, a * sz); n = 0; } } }
    if (on) { if (sh) { gl.polygonOffset(0, 0); gl.disable(gl.POLYGON_OFFSET_FILL); } state.cull(gl.BACK); gl.enable(gl.CULL_FACE); }
  }
  lamps(r) { const E = this.g.env.lamps; if (!(E > 0.02)) return; for (const l of this.lit) { const k = 5.5 * E * Math.min(1, (62 - l.d) / 12); r.addLamp(l.p[0], l.p[1], l.p[2], l.r, l.c[0] * k, l.c[1] * k, l.c[2] * k); } }
}
