// The iron railings between footpath and carriageway: blue and white panels with pointed bars, along main roads and most of all where they meet.
// They leave gaps at crossings, lane mouths, bus and tram stops, taxi stands and station stairs, and now and then for no reason at all.
// Each panel is solid: people, bicycles and cars go round it (CollisionWorld.fence).
import { Mesh } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { Batch } from './meshes.js';

const LEN = 2.4, H = 0.9, TS = 512, HALF = 16384, NEAR = 42, FAR = 150, WINDOW = 26;
const BLUE = [0.045, 0.155, 0.44], GREEN = [0.05, 0.24, 0.13], SKY = [0.12, 0.36, 0.6];
const hash = (a, b) => { let h = Math.imul(a ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(b + 0x9e37, 0x165667b1); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

function panel(far) {
  const m = new Mesh(), col = () => m.mat(M.PAINT, 0xffffff, { tint: 'A', r: 1.2 }), white = () => m.mat(M.PAINT, 0xe9e8e0, { r: 1.3 }), n = far ? 7 : 13, w = far ? 0.042 : 0.02;
  col(); for (const y of [0.16, 0.74]) m.box(0, y, 0, LEN, 0.04, 0.03, { c: true });
  for (let k = 0; k < n; k++) { const x = -LEN / 2 + 0.1 + ((LEN - 0.2) * k) / (n - 1), top = k & 1 ? 0.82 : 0.88; if (k & 1) col(); else white(); m.box(x, 0.05, 0, w, top - 0.05, w); if (!far) m.cyl(x, top, 0, 0.018, 0.002, 0.06, 4, { open: true }); }
  for (const x of far ? [-LEN / 2] : [-LEN / 2, LEN / 2 - 0.001]) { white(); m.box(x, -0.12, 0, 0.055, H + 0.12, 0.055); col(); m.box(x, 0.36, 0, 0.06, 0.16, 0.06); if (!far) m.cyl(x, H, 0, 0.034, 0.003, 0.09, 4, { open: true }); }
  return m;
}

export class Railings {
  constructor(g) { this.g = g; this.tiles = new Map(); this.at = [1e9, 0]; this.b = { near: new Batch(panel().build(), 420), far: new Batch(panel(1).build(), 900, { noShadow: 1 }) }; g.on('tile', (t) => { this.queue.push(t.id); }); g.on('tiledrop', (t) => this.drop(t.id)); this.queue = [...g.city.tiles.keys()]; }
  // places with free passage: stops, stands, stairs
  open(x, z) {
    if (!this.gaps) { this.gaps = new Map(); const put = (x, z, r) => { const k = (Math.floor(x / 64) + 4096) * 8192 + Math.floor(z / 64) + 4096; if (!this.gaps.has(k)) this.gaps.set(k, []); this.gaps.get(k).push([x, z, r * r]); }, D = this.g.data || {}, T = D.transit || {}; for (const q of (D.streets && D.streets.stops) || []) put(q.x, q.z, 13); for (const q of T.stands || []) put(q.x, q.z, 14); for (const l of T.tram || []) for (const s of l.st || []) for (const p of s.p || []) put(p[0], p[1], 10); for (const n of T.nodes || []) for (const p of (n && n.p) || []) put(p[0], p[1], 11); }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of this.gaps.get((Math.floor(x / 64) + i + 4096) * 8192 + Math.floor(z / 64) + j + 4096) || []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < q[2]) return true; return false;
  }
  drop(id) { const L = this.tiles.get(id); if (!L) return; this.g.world.fence(id, null); this.tiles.delete(id); this.at[0] = 1e9; }
  // all panels of one tile, from the city's own road lines
  lay(id) {
    const g = this.g, t = g.city.tiles.get(id), W = g.world, R = W.L; this.drop(id); if (!t || !t.gh || !t.gh.d || !R) return; const { lh, x: X, z: Z, y: Y, j: J, c: CL } = R, seen = new Set(), out = [], x0 = t.x - TS / 2, z0 = t.z - TS / 2, cell = (v) => Math.floor((v + HALF) / 64);
    for (let a = cell(x0 + 1); a <= cell(x0 + TS - 1); a++) for (let b = cell(z0 + 1); b <= cell(z0 + TS - 1); b++) for (const v of W.near.get(a * 1024 + b) || []) {
      if (seen.has(v)) continue; seen.add(v); const i = v % 262144, k = Math.floor(v / 262144), o = i * 7, c = lh[o]; if (c > 2 || lh[o + 2] || Y[k] > 2 || Y[k + 1] > 2) continue; const hw = lh[o + 3] / 2, s0 = lh[o + 5]; if (CL && Math.min(CL[k], CL[k + 1]) < hw + 1.75) continue;
      const dx = X[k + 1] - X[k], dz = Z[k + 1] - Z[k], L = Math.hypot(dx, dz), n = Math.floor(L / LEN); if (!n) continue; const ux = dx / L, uz = dz / L, pad = (L - n * LEN) / 2; let s = 0; for (let q = s0; q < k; q++) s += Math.hypot(X[q + 1] - X[q], Z[q + 1] - Z[q]);
      // metres to the next junction on this line, either way
      let ja = 1e3, jb = 1e3, d = 0; for (let q = k; q >= s0 && d < 60; q--) { if (J[q] > 0) { ja = d; break; } if (q > s0) d += Math.hypot(X[q] - X[q - 1], Z[q] - Z[q - 1]); } d = 0; for (let q = k + 1; q < s0 + lh[o + 6] && d < 60; q++) { if (J[q] > 0) { jb = d; break; } if (q < s0 + lh[o + 6] - 1) d += Math.hypot(X[q + 1] - X[q], Z[q + 1] - Z[q]); }
      const yaw = Math.atan2(ux, uz) - Math.PI / 2; for (let e = -1; e <= 1; e += 2) for (let p = 0; p < n; p++) {
        const m = pad + (p + 0.5) * LEN, jd = Math.min(ja + m, jb + L - m); if (jd < 8.5) continue; const w = Math.floor((s + m) / WINDOW), into = (s + m) - w * WINDOW, h = hash(i * 2 + (e > 0 ? 1 : 0), w); if (into < 4.9 || h > (jd < 45 ? 0.72 : c === 0 ? 0.3 : 0.42)) continue;
        const off = e * (hw + 0.24), x = X[k] + ux * m + uz * off, z = Z[k] + uz * m - ux * off; if (x < x0 || z < z0 || x >= x0 + TS || z >= z0 + TS) continue;
        let ok = true; for (let q = -1; q <= 1 && ok; q++) { const ax = x + ux * q * 1.15, az = z + uz * q * 1.15; ok = W.groundY(ax + uz * e * 0.7, az - ux * e * 0.7) > 0.11 && W.groundY(ax - uz * e * 1.1, az + ux * e * 1.1) < 0.06 && !(q && W.groundY(ax + uz * e * 1.5, az - ux * e * 1.5) < 0.05); } if (!ok || this.open(x, z)) continue;
        const y = Y[k] / 8 + 0.14, r = hash(i, 77); out.push({ x, z, y, yaw, hx: LEN / 2, hz: 0.05, y0: y - 0.1, y1: y + H, c: r < 0.72 ? BLUE : r < 0.88 ? SKY : GREEN });
      }
    }
    if (out.length) { this.tiles.set(id, out); W.fence(id, out); } this.at[0] = 1e9;
  }
  update() {
    if (!this.g.world.L) return; if (this.queue.length) this.lay(this.queue.shift()); const c = this.g.cam.p; if (Math.hypot(c[0] - this.at[0], c[2] - this.at[1]) < 6) return; this.at = [c[0], c[2]]; const { near, far } = this.b; near.clear(); far.clear(); if (c[1] > 160) return;
    for (const [id, L] of this.tiles) { const t = this.g.city.tiles.get(id); if (!t || Math.max(Math.abs(t.x - c[0]), Math.abs(t.z - c[2])) > 256 + FAR) continue; for (const p of L) { const d = Math.hypot(p.x - c[0], p.z - c[2]); if (d < FAR) (d < NEAR ? near : far).add(p.x, p.y, p.z, 1, [0, Math.sin(p.yaw / 2), 0, Math.cos(p.yaw / 2)], 0, 0, 0, 0, p.c[0], p.c[1], p.c[2], 0); } }
  }
  draw(ctx) { this.b.near.draw(ctx); this.b.far.draw(ctx); }
}
