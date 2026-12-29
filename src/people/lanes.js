// Where people can walk: one strip per side of every road piece, kept clear of walls, stalls and water, and how strips join at corners.
//   lane = { e, s, n, x, y, z, nx, nz, w, o, len, cls, a, b, cut, cutA, parts }  points along the road as drawn; (nx, nz) points away from the road, w = free half width
const SW = [2.6, 3.2, 2.8, 2.2, 1.25], NONE = [], STEP = 3.6, MAXL = 700;
export class Lanes {
  constructor(g) { this.g = g; this.map = new Map(); this.body = { p: [0, 0, 0] }; this.built = 0; this.mk = 0; this.extra = []; this.miss = 0; this.calm = 0; }
  // true when a person of radius r cannot stand here. Moving vehicles are left out: they are a matter for the walker
  blocked(x, y, z, r = 0.36) { const W = this.g.world, P = this.body.p, mv = W.movers; P[0] = x; P[1] = y; P[2] = z; W.movers = NONE; W.pushOut(this.body, r, 0.42, false); W.movers = mv; return Math.abs(P[0] - x) + Math.abs(P[2] - z) > 0.02; }
  clear(x0, y0, z0, x1, y1, z1, r = 0.3) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.9)); for (let i = 1; i < n; i++) { const t = i / n; if (this.blocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, r)) return false; } return true; }
  // new stalls or shops change what is free: forget the old strips (people on them finish their walk)
  // strips that are not streets (station halls, forecourts): add({ id, p: [[x, z], ...] in world metres, w half width, k how busy })
  add(o) { this.drop(o.id); o.x0 = Math.min(...o.p.map((q) => q[0])); o.x1 = Math.max(...o.p.map((q) => q[0])); o.z0 = Math.min(...o.p.map((q) => q[1])); o.z1 = Math.max(...o.p.map((q) => q[1])); o.l = undefined; this.extra.push(o); }
  drop(id) { const i = this.extra.findIndex((o) => o.id === id); if (i >= 0) this.extra.splice(i, 1); }
  path(o) {
    const W = this.g.world, P = o.p; if (!this.ready(P[0][0], P[0][1]) || !this.ready(P[P.length - 1][0], P[P.length - 1][1])) return undefined; const q = []; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(d / STEP)); for (let k = i ? 1 : 0; k <= n; k++) q.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); }
    const n = q.length, l = { e: -1, s: 1, n, cls: 4, k: o.k || 1, len: 0, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), nx: new Float32Array(n), nz: new Float32Array(n), w: new Float32Array(n), a: -1, b: -1, seen: 0 };
    for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, y = W.floor(q[i][0], q[i][1], 1.2); if (!(y > -1)) return undefined; l.x[i] = q[i][0]; l.z[i] = q[i][1]; l.y[i] = y; l.nx[i] = (b[1] - a[1]) / h; l.nz[i] = -(b[0] - a[0]) / h; if (i) l.len += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); let w = o.w || 1; while (w > 0.2 && (this.blocked(l.x[i] + l.nx[i] * w, y, l.z[i] + l.nz[i] * w, 0.3) || this.blocked(l.x[i] - l.nx[i] * w, y, l.z[i] - l.nz[i] * w, 0.3))) w *= 0.6; l.w[i] = w; }
    return l;
  }
  // A new stall changes what is free beside it: only those strips are looked at again, and the old strip serves until its successor is ready
  refresh() {
    const M = this.g.world.marks, K = this.known || (this.known = new Set()), N = []; for (const h of M) if (!K.has(h)) { K.add(h); N.push(h); } for (const h of K) if (!M.has(h)) { K.delete(h); N.push(h); }
    if (N.length) { this.calm = 0; const hit = (b) => N.some((h) => h.p[0] + h.r > b[0] && h.p[0] - h.r < b[1] && h.p[2] + h.r > b[2] && h.p[2] - h.r < b[3]); for (const r of this.map.values()) if (!r.old && hit(r.b)) r.old = true; for (const o of this.extra) if (hit([o.x0, o.x1, o.z0, o.z1])) o.l = undefined; }
    if (this.map.size > MAXL) for (const [k, r] of this.map) if (r.seen < (this.stamp || 0) - 40) this.map.delete(k);
  }
  ready(x, z) { const t = this.g.world.tileAt(x, z); return !!(t && t.coll); }
  get(e, s) {
    const k = e * 2 + (s > 0 ? 1 : 0); let r = this.map.get(k); if (r && !r.old) return r.v; const v = this.build(e, s); if (v === undefined) { this.miss++; return r ? r.v : null; } // the houses there are not loaded yet
    if (!r) this.map.set(k, (r = { v: null, b: this.box(e), old: false, seen: this.stamp || 0 })); r.v = v; r.old = false; this.built++; return v;
  }
  box(e) { const R = this.g.roads; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let k = R.e0[e]; k <= R.e1[e]; k++) { a = Math.min(a, R.X[k]); b = Math.max(b, R.X[k]); c = Math.min(c, R.Z[k]); d = Math.max(d, R.Z[k]); } return [a - 9, b + 9, c - 9, d + 9]; }
  build(e, s) {
    const R = this.g.roads, W = this.g.world, q = R.eL[e] * 7, c = R.lh[q], one = R.lh[q + 1], br = R.lh[q + 2], hw = R.lh[q + 3] / 2; if (!(R.eF[e] & 2) || c > 6 || (c === 6 && s < 0) || (one && c <= 1 && s < 0)) return null;
    const k0 = R.e0[e], k1 = R.e1[e], X = R.X, Z = R.Z, Y = R.Y; let len = 0; for (let k = k0; k < k1; k++) len += Math.hypot(X[k + 1] - X[k], Z[k + 1] - Z[k]); if (len < 1.5) return null; const mk = (k0 + k1) >> 1; if (!this.ready(X[mk], Z[mk])) return undefined;
    const sw = SW[c] || 0, cand = c === 6 ? [0] : br || c === 5 ? [hw - 0.6, hw - 1.1, 0.4] : c === 4 ? [hw + 0.45, hw - 0.35, hw - 0.9, hw - 1.4] : [hw + sw * 0.55, hw + sw * 0.28, hw + 0.1, hw + sw * 0.85, hw + sw + 0.8, hw + sw + 1.8, hw - 0.6, hw - 1.1, hw - 1.7];
    const ta = Math.min(this.trim(R.eA[e], e), len * 0.34), tb = Math.min(this.trim(R.eB[e], e), len * 0.34), LL = len - ta - tb, n = Math.max(2, Math.ceil(LL / STEP) + 1), parts = [], from = [0, 0, 0], way = [0, 0, 0]; let P = null;
    let k = k0, at = 0, sl = Math.hypot(X[k + 1] - X[k], Z[k + 1] - Z[k]); const shut = (cut) => { if (P && (P.x.length > 2 || (P.x.length === 2 && !cut && !P.cutA))) { P.cut = cut; parts.push(P); } P = null; };
    for (let i = 0; i < n; i++) {
      const d = ta + (LL * i) / (n - 1); while (k < k1 - 1 && at + sl < d) { at += sl; k++; sl = Math.hypot(X[k + 1] - X[k], Z[k + 1] - Z[k]); } const f = sl > 0 ? Math.min(1, (d - at) / sl) : 0, dx = (X[k + 1] - X[k]) / (sl || 1), dz = (Z[k + 1] - Z[k]) / (sl || 1), px = X[k] + (X[k + 1] - X[k]) * f, pz = Z[k] + (Z[k + 1] - Z[k]) * f, ry = (Y[k] + (Y[k + 1] - Y[k]) * f) / 8, nx = dz * s, nz = -dx * s;
      const step = () => {
        const m = P.x.length - 1; for (let j = 0; j < cand.length; j++) {
          const o = cand[j]; if (j && o < 0.3) continue; const x = px + nx * o, z = pz + nz * o, y = br || ry > 0.6 ? W.floor(x, z, ry + 1) : W.groundY(x, z); if (!(y > -1)) continue; if (this.blocked(x, y, z, 0.42)) continue;
          if (c <= 3 && !br && o > hw + sw * 0.6) { from[0] = px + nx * hw; from[1] = y + 1.2; from[2] = pz + nz * hw; way[0] = nx; way[2] = nz; const h = W.ray(from, way, o - hw + 0.3); if (h && h.what === 'wall') continue; } // that would be inside a house
          if (m >= 0 && !this.clear(P.x[m], P.y[m], P.z[m], x, y, z)) continue; const lim = c === 6 ? 0.5 : c >= 4 ? 0.5 : 0.75; P.x.push(x); P.y.push(y); P.z.push(z); P.nx.push(nx); P.nz.push(nz); P.o.push(o - hw); P.w.push(br || this.blocked(x + nx * lim, y, z + nz * lim, 0.32) || this.blocked(x - nx * lim, y, z - nz * lim, 0.32) ? 0.12 : lim); return true;
        } return false;
      };
      if (P && step()) continue; shut(true); P = { x: [], y: [], z: [], nx: [], nz: [], w: [], o: [], cut: false, cutA: i > 0 }; if (!step()) P = null; // a stall in the way: the strip goes on behind it
    }
    shut(false); if (!parts.length) return null;
    const out = parts.map((p) => { const l = { e, s, n: p.x.length, cls: c, len: 0, a: R.eA[e], b: R.eB[e], cut: p.cut, cutA: p.cutA, br: !!br, seen: 0 }; for (const q of ['x', 'y', 'z', 'nx', 'nz', 'w', 'o']) l[q] = Float32Array.from(p[q]); for (let i = 1; i < l.n; i++) l.len += Math.hypot(l.x[i] - l.x[i - 1], l.z[i] - l.z[i - 1]); return l; }); for (const l of out) l.parts = out; return out[0];
  }
  // how far from the crossing a strip ends: the half width of the widest other road
  trim(v, e) { const R = this.g.roads; let m = 0; for (let i = R.nS[v]; i < R.nS[v + 1]; i++) { const f = R.nA[i] >> 1; if (f === e) continue; const c = R.lh[R.eL[f] * 7]; if (c <= 5) m = Math.max(m, R.lh[R.eL[f] * 7 + 3] / 2 + (c <= 3 ? 1.4 : 0.6)); } return m; }
  // where to go at the end of a strip: round the corner, straight on or across. Writes { l, dir } into out, or false (turn back)
  next(l, dir, rnd, out) {
    const R = this.g.roads, end = dir > 0 ? l.n - 1 : 0; if (dir > 0 ? l.cut : l.cutA) return false; const v = dir > 0 ? l.b : l.a, x = l.x[end], y = l.y[end], z = l.z[end], pe = end - dir, hx = x - l.x[pe], hz = z - l.z[pe], hl = Math.hypot(hx, hz) || 1; let N = 0;
    for (let i = R.nS[v]; i < R.nS[v + 1]; i++) { const f = R.nA[i] >> 1; for (let s = -1; s <= 1; s += 2) { if (f === l.e) continue; const g = this.get(f, s); if (!g) continue; const d2 = R.eA[f] === v ? 1 : -1, q = d2 > 0 ? g.parts[0] : g.parts[g.parts.length - 1], i0 = d2 > 0 ? 0 : q.n - 1; if (d2 > 0 ? q.cutA : q.cut) continue; const D = Math.hypot(q.x[i0] - x, q.z[i0] - z); if (D > 34) continue; const i1 = i0 + d2, st = ((q.x[i1] - q.x[i0]) * hx + (q.z[i1] - q.z[i0]) * hz) / (hl * (Math.hypot(q.x[i1] - q.x[i0], q.z[i1] - q.z[i0]) || 1)); const w = [0.8, 1.3, 1.3, 1, 0.5, 0.25, 0.25][q.cls] * Math.exp(-D / 11) * (st > 0.6 ? 2.4 : st < -0.5 ? 0.15 : 1) * (0.35 + Math.min(2.4, (q.m ?? 0.07) * 10)) * (0.4 + 1.2 * (d2 > 0 ? q.bias ?? 0.5 : 1 - (q.bias ?? 0.5))); /* most go where the others go, and to or from the station with the tide */ C[N] = q; CD[N] = d2; CW[N++] = w * (0.15 + rnd()); if (N === 24) break; } }
    for (let t = 0; t < Math.min(N, 5); t++) { let b = -1; for (let i = 0; i < N; i++) if (CW[i] > 0 && (b < 0 || CW[i] > CW[b])) b = i; if (b < 0) break; const q = C[b], i0 = CD[b] > 0 ? 0 : q.n - 1; if (this.clear(x, y, z, q.x[i0], q.y[i0], q.z[i0])) { out.l = q; out.dir = CD[b]; out.D = Math.hypot(q.x[i0] - x, q.z[i0] - z); return true; } CW[b] = 0; } return false;
  }
  // all strips with a point within r of (x, z); at most `budget` new ones are built per call. Returns true when nothing is missing
  around(x, z, r, out, budget = 6) {
    const R = this.g.roads, H = 16384, NC = 512, seg = R.seg; out.length = 0; this.stamp = (this.stamp || 0) + 1; const S = this.stamp; if (!this.es || this.es.length < R.ne) this.es = new Int32Array(R.ne); let done = true; this.miss = 0;
    for (let j = (z - r + H) >> 6; j <= (z + r + H) >> 6; j++) for (let i = (x - r + H) >> 6; i <= (x + r + H) >> 6; i++) { if (i < 0 || j < 0 || i >= NC || j >= NC) continue; const c = j * NC + i; for (let q = R.gS[c]; q < R.gS[c + 1]; q++) { const e = seg[R.gI[q]]; if (e < 0 || this.es[e] === S) continue; this.es[e] = S; if (!(R.eF[e] & 2)) continue; for (let s = -1; s <= 1; s += 2) { const key = e * 2 + (s > 0 ? 1 : 0); let r = this.map.get(key); if (!r || r.old) { if (this.built >= budget) done = false; else { this.get(e, s); r = this.map.get(key); } } if (r) { r.seen = S; if (r.v) for (const l of r.v.parts) out.push(l); } } } }
    for (const o of this.extra) { if (o.x0 > x + r || o.x1 < x - r || o.z0 > z + r || o.z1 < z - r) continue; if (o.l === undefined) o.l = this.path(o); if (o.l) out.push(o.l); else done = false; }
    this.built = 0; return done;
  }
}
const C = new Array(24), CD = new Int8Array(24), CW = new Float32Array(24);
