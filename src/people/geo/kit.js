// Geometry kit for people. Pure JavaScript, runs in the worker and in Node.
//   Cage: quads with bone weights, smoothed by Catmull-Clark (clothes, limbs, hands, shoes).
//   Surf: finished triangles in the packed vertex format the shaders read.
import { NB, B } from '../rig.js';

export const STRIDE = 32, PSCALE = 4, USCALE = 8;
// What a surface is; the fragment shader switches on this.
export const MAT = { SKIN: 0, FACE: 1, HAIR: 2, CLOTHA: 3, CLOTHB: 4, CLOTHC: 5, SARI: 6, PLAIN: 7, METAL: 8, LEATHER: 9, GLASS: 10, GLOW: 11, CLOTHD: 12, PROP: 13 };
// Colours of small things (shoes, bags, props): the `layer` byte of PLAIN, METAL, LEATHER, GLASS, GLOW. 0 = the wearer's own colour.
export const PAL = ['own', 'rubber', 'black', 'brown', 'tan', 'steel', 'gold', 'paper', 'wood', 'red', 'green', 'blue', 'marigold', 'clay', 'grey', 'dark', 'screen', 'jute', 'white', 'glass', 'tea', 'cream', 'pink', 'yellow', 'khaki', 'silver', 'shell', 'crimson', 'umbrella', 'leaf', 'violet', 'orange'];
export const PAL_HEX = [0xffffff, 0xf1ece0, 0x2a2628, 0x6b4426, 0xc9a878, 0xb8c0c8, 0xd9a93a, 0xefe6d0, 0x9a6b3e, 0xd42a2f, 0x2f7d4f, 0x2a78c8, 0xf59a1b, 0xb5613c, 0x6e747c, 0x23262e, 0xbfe4ff, 0xc2a26b, 0xf5f1e8, 0xa9c4cc, 0x8a4b22, 0xf6ead0, 0xe88aa8, 0xf4c430, 0xa8946a, 0xd5d9de, 0xf4efe6, 0xc0282d, 0x2c2c38, 0x5fa04e, 0x7a4f9e, 0xee7b30];
export const pal = (n) => Math.max(0, PAL.indexOf(n));

export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
export const rng = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Smooth curve through [[x, y], ...] (monotone cubic, so it never overshoots between keys)
export function curve(keys) {
  const n = keys.length, X = keys.map((k) => k[0]), Y = keys.map((k) => k[1]), d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 3 * (X[i + 1] - X[i - 1]) / ((2 * X[i + 1] - X[i] - X[i - 1]) / d[i - 1] + (X[i + 1] + X[i] - 2 * X[i - 1]) / d[i]));
  return (x) => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t; return Y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + Y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2); };
}
// Catmull-Rom through 3D points; t runs 0..1
export function spline(pts) {
  const n = pts.length - 1; return (t) => { const f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)], o = []; for (let k = 0; k < b.length; k++) o.push(0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); return o; };
}
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// Bone weights are written { hips: 0.4, spine: 0.6 }; helpers to blend them
export const mixW = (a, b, t) => { const o = {}; for (const k in a) o[k] = (o[k] || 0) + a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };
// Weights along a chain: keys [[position, {weights}], ...]
export const chainW = (keys) => (x) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return mixW(keys[i - 1][1], keys[i][1], (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };

// ---------------------------------------------------------------- finished triangles
export class Surf {
  constructor() { this.P = []; this.N = []; this.H = []; this.U = []; this.J = []; this.W = []; this.M = []; this.L = []; this.I = []; }
  get count() { return this.L.length; }
  // p position, n shading normal, h outline normal, u uv, w weights {bone: x}, m [mat, layer, shade 0..1, extra 0..255], l outline weight
  v(p, n, u, w, m, l = 1, h = n) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.H.push(h[0], h[1], h[2]); this.U.push(u[0], u[1]); this.M.push(m[0], m[1] || 0, Math.round(sat(m[2] ?? 1) * 255), m[3] || 0); this.L.push(l); this.weights(w); return this.L.length - 1;
  }
  weights(w) { let e = []; for (const k in w) if (w[k] > 0.004) e.push([typeof B[k] === 'number' ? B[k] : +k, w[k]]); e.sort((a, b) => b[1] - a[1]); e = e.slice(0, 4); let s = 0; for (const q of e) s += q[1]; if (!e.length) { e = [[0, 1]]; s = 1; } let left = 255; const by = e.map((q) => { const v = Math.round((q[1] / s) * 255); left -= v; return v; }); by[0] += left; for (let k = 0; k < 4; k++) { this.J.push(e[k] ? e[k][0] : 0); this.W.push(e[k] ? by[k] : 0); } }
  add(o, f) { const b = this.count; for (const k of ['P', 'N', 'H', 'U', 'J', 'W', 'M', 'L']) { const a = this[k], c = o[k]; for (let i = 0; i < c.length; i++) a.push(c[i]); } if (f) for (let i = b; i < this.count; i++) f(this, i); for (const i of o.I) this.I.push(i + b); return this; }
  // Left-right copy: mirrors x and swaps L and R bones
  mirror() {
    const o = new Surf(); for (let i = 0; i < this.count; i++) { const k = i * 3, j = i * 4; o.P.push(-this.P[k], this.P[k + 1], this.P[k + 2]); o.N.push(-this.N[k], this.N[k + 1], this.N[k + 2]); o.H.push(-this.H[k], this.H[k + 1], this.H[k + 2]); o.U.push(this.U[i * 2], this.U[i * 2 + 1]); for (let q = 0; q < 4; q++) { o.J.push(MIR[this.J[j + q]]); o.W.push(this.W[j + q]); o.M.push(this.M[j + q]); } o.L.push(this.L[i]); }
    for (let i = 0; i < this.I.length; i += 3) o.I.push(this.I[i], this.I[i + 2], this.I[i + 1]); return o;
  }
  each(f) { for (let i = 0; i < this.count; i++) f(i, this.P, this.N); return this; }
  pack() {
    const n = this.count, buf = new ArrayBuffer(n * STRIDE), s = new Int16Array(buf), u = new Uint32Array(buf), b = new Uint8Array(buf), mn = [9, 9, 9], mx = [-9, -9, -9]; const q16 = (v, k) => clamp(Math.round((v / k) * 32767), -32767, 32767);
    const pn = (a, i) => { const l = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1, q = (v) => clamp(Math.round((v / l) * 511), -511, 511) & 1023; return (q(a[i]) | (q(a[i + 1]) << 10) | (q(a[i + 2]) << 20)) >>> 0; };
    for (let i = 0; i < n; i++) { const o = i * 16, k = i * 3; for (let a = 0; a < 3; a++) { const v = this.P[k + a]; s[o + a] = q16(v, PSCALE); if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; } s[o + 3] = q16(this.L[i], 4); u[i * 8 + 2] = pn(this.N, k); u[i * 8 + 3] = pn(this.H, k); s[o + 8] = q16(this.U[i * 2], USCALE); s[o + 9] = q16(this.U[i * 2 + 1], USCALE); for (let a = 0; a < 4; a++) { b[i * 32 + 20 + a] = this.J[i * 4 + a]; b[i * 32 + 24 + a] = this.W[i * 4 + a]; b[i * 32 + 28 + a] = this.M[i * 4 + a]; } }
    return { vb: buf, ib: n < 65536 ? new Uint16Array(this.I) : new Uint32Array(this.I), n: this.I.length, verts: n, min: mn, max: mx };
  }
}
const MIR = Array.from({ length: NB }, (_, i) => i); for (const k in B) { const m = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; if (m in B) MIR[B[k]] = B[m]; }

// ---------------------------------------------------------------- cages
const S0 = 5, ST = S0 + NB; // per vertex: x y z, outline weight, shade, then dense bone weights
export class Cage {
  constructor() { this.A = []; this.F = []; this.UV = []; this.M = []; this.sharp = new Map(); }
  get count() { return this.A.length / ST; }
  v(p, w = {}, o = {}) { const a = this.A, b = a.length; for (let i = 0; i < ST; i++) a.push(0); a[b] = p[0]; a[b + 1] = p[1]; a[b + 2] = p[2]; a[b + 3] = o.l ?? 1; a[b + 4] = o.ao ?? 1; for (const k in w) a[b + S0 + B[k]] = w[k]; return b / ST; }
  pos(i) { const o = i * ST; return [this.A[o], this.A[o + 1], this.A[o + 2]]; }
  setPos(i, p) { const o = i * ST; this.A[o] = p[0]; this.A[o + 1] = p[1]; this.A[o + 2] = p[2]; }
  move(ids, f) { for (const i of ids) this.setPos(i, f(this.pos(i), i)); return this; }
  // quad a b c d counter-clockwise seen from outside; uv per corner; m = [mat, layer, , extra]
  quad(a, b, c, d, uv, m) { this.F.push(a, b, c, d); for (let k = 0; k < 4; k++) this.UV.push(uv ? uv[k][0] : 0, uv ? uv[k][1] : 0); this.M.push(m || this.mat || [0, 0, 1, 0]); return this; }
  crease(a, b, s = 1) { this.sharp.set(a < b ? a * 1e6 + b : b * 1e6 + a, s); return this; }
  creaseRing(r, s = 1, closed = true) { for (let i = 0; i < r.length - (closed ? 0 : 1); i++) this.crease(r[i], r[(i + 1) % r.length], s); return this; }
  ring(pts, w, o) { return pts.map((p, i) => this.v(p, typeof w === 'function' ? w(p, i) : w, typeof o === 'function' ? o(p, i) : o)); }
  // quads between two rings of equal length. Seen from outside, ring b lies above ring a when points run counter-clockwise from above.
  bridge(a, b, va, vb, o = {}) { const n = a.length, last = o.open ? n - 1 : n, u = o.u || ((i) => i / n); for (let i = 0; i < last; i++) { if (o.skip && o.skip(i)) continue; const j = (i + 1) % n; this.quad(a[i], a[j], b[j], b[i], [[u(i), va], [u(i + 1), va], [u(i + 1), vb], [u(i), vb]], o.mat); } return this; }
  // closes a ring with quads towards a centre line (works for even rings)
  cap(r, o = {}) { const n = r.length, h = n / 2; for (let i = 0; i < h - 1; i++) { const q = [r[i], r[i + 1], r[n - 2 - i], r[n - 1 - i]]; const P = q.map((k) => this.pos(k)), uv = o.uv ? P.map(o.uv) : null; if (o.flip) this.quad(q[3], q[2], q[1], q[0], uv && [uv[3], uv[2], uv[1], uv[0]], o.mat); else this.quad(...q, uv, o.mat); } return this; }

  subdivide() {
    const F = this.F, nf = F.length / 4, nv = this.count, A = this.A, E = new Map(), eV = [], eF = [], eS = []; const fe = new Int32Array(nf * 4);
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k], b = F[f * 4 + ((k + 1) & 3)], key = a < b ? a * 1e6 + b : b * 1e6 + a; let e = E.get(key); if (e === undefined) { e = eV.length / 2; E.set(key, e); eV.push(a, b); eF.push(f, -1); eS.push(this.sharp.get(key) || 0); } else if (eF[e * 2 + 1] < 0) eF[e * 2 + 1] = f; else eS[e] = Math.max(eS[e], 9); fe[f * 4 + k] = e; }
    const ne = eS.length, N = nv + ne + nf, O = new Float64Array(N * ST), fo = (nv + ne) * ST, eo = nv * ST;
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k] * ST, o = fo + f * ST; for (let i = 0; i < ST; i++) O[o + i] += A[a + i] * 0.25; }
    const val = new Uint16Array(nv), nfv = new Uint16Array(nv), cr = new Uint8Array(nv), sum = new Float64Array(nv * ST), cs = new Float64Array(nv * ST);
    for (let e = 0; e < ne; e++) {
      const a = eV[e * 2], b = eV[e * 2 + 1], f0 = eF[e * 2], f1 = eF[e * 2 + 1], hard = f1 < 0 || eS[e] >= 1, o = eo + e * ST, A0 = a * ST, B0 = b * ST; val[a]++; val[b]++;
      if (hard) { for (let i = 0; i < ST; i++) { O[o + i] = (A[A0 + i] + A[B0 + i]) / 2; cs[A0 + i] += A[B0 + i]; cs[B0 + i] += A[A0 + i]; } cr[a]++; cr[b]++; }
      else { const x = fo + f0 * ST, y = fo + f1 * ST; for (let i = 0; i < ST; i++) O[o + i] = (A[A0 + i] + A[B0 + i] + O[x + i] + O[y + i]) / 4; }
      for (let i = 0; i < ST; i++) { const m = (A[A0 + i] + A[B0 + i]) / 2; sum[A0 + i] += m * 2; sum[B0 + i] += m * 2; }
    }
    const fs = new Float64Array(nv * ST); for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k]; nfv[a]++; const o = a * ST, x = fo + f * ST; for (let i = 0; i < ST; i++) fs[o + i] += O[x + i]; }
    for (let v = 0; v < nv; v++) { const o = v * ST, n = val[v]; for (let i = 0; i < ST; i++) O[o + i] = cr[v] > 2 || !n ? A[o + i] : cr[v] === 2 ? (A[o + i] * 6 + cs[o + i]) / 8 : (fs[o + i] / nfv[v] + sum[o + i] / n + (n - 3) * A[o + i]) / n; }
    const c = new Cage(); c.A = O; const U = this.UV; c.mat = this.mat;
    for (let f = 0; f < nf; f++) {
      const u = (k) => [U[f * 8 + k * 2], U[f * 8 + k * 2 + 1]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [0, 1, 2, 3].map(u), ctr = mid(mid(q[0], q[1]), mid(q[2], q[3])), cf = nv + ne + f;
      for (let k = 0; k < 4; k++) { const p = (k + 3) & 3; c.F.push(F[f * 4 + k], nv + fe[f * 4 + k], cf, nv + fe[f * 4 + p]); const m1 = mid(q[k], q[(k + 1) & 3]), m0 = mid(q[p], q[k]); c.UV.push(...q[k], ...m1, ...ctr, ...m0); c.M.push(this.M[f]); }
    }
    for (let e = 0; e < ne; e++) if (eS[e] > 1 && eS[e] < 9) { const m = nv + e; c.crease(eV[e * 2], m, eS[e] - 1); c.crease(eV[e * 2 + 1], m, eS[e] - 1); }
    return c;
  }
  // Smooth `levels` times and make triangles. post(p, n, uv, m) may move the finished points (folds); normals are then taken again.
  surf(levels = 2, post) {
    let c = this; for (let i = 0; i < levels; i++) c = c.subdivide(); const nv = c.count, A = c.A, F = c.F, nf = F.length / 4; const N = new Float64Array(nv * 3);
    const normals = () => { N.fill(0); for (let f = 0; f < nf; f++) { const [a, b, q, d] = [F[f * 4], F[f * 4 + 1], F[f * 4 + 2], F[f * 4 + 3]].map((k) => k * ST); const ux = A[q] - A[a], uy = A[q + 1] - A[a + 1], uz = A[q + 2] - A[a + 2], vx = A[d] - A[b], vy = A[d + 1] - A[b + 1], vz = A[d + 2] - A[b + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (let k = 0; k < 4; k++) { const v = F[f * 4 + k] * 3; N[v] += nx; N[v + 1] += ny; N[v + 2] += nz; } } for (let v = 0; v < nv; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; N[v * 3] /= l; N[v * 3 + 1] /= l; N[v * 3 + 2] /= l; } };
    normals(); if (post) { const uv = new Float64Array(nv * 2), mm = new Array(nv); for (let i = 0; i < F.length; i++) { uv[F[i] * 2] = c.UV[i * 2]; uv[F[i] * 2 + 1] = c.UV[i * 2 + 1]; mm[F[i]] = c.M[i >> 2]; } for (let v = 0; v < nv; v++) { const o = v * ST, p = post([A[o], A[o + 1], A[o + 2]], [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], [uv[v * 2], uv[v * 2 + 1]], mm[v]); if (p) { A[o] = p[0]; A[o + 1] = p[1]; A[o + 2] = p[2]; } } normals(); }
    const s = new Surf(), seen = new Map(); const get = (i) => {
      const v = F[i], u0 = c.UV[i * 2], u1 = c.UV[i * 2 + 1], m = c.M[i >> 2], key = v + ':' + Math.round(u0 * 4096) + ':' + Math.round(u1 * 4096) + ':' + m[0] + ':' + m[1] + ':' + (m[3] || 0); let k = seen.get(key); if (k !== undefined) return k; const o = v * ST, w = {}; for (let b = 0; b < NB; b++) if (A[o + S0 + b] > 0.004) w[b] = A[o + S0 + b]; const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]];
      k = s.v([A[o], A[o + 1], A[o + 2]], n, [u0, u1], w, [m[0], m[1], A[o + 4] * (m[2] ?? 1), m[3]], A[o + 3]); seen.set(key, k); return k; };
    for (let f = 0; f < nf; f++) { const [a, b, q, d] = [get(f * 4), get(f * 4 + 1), get(f * 4 + 2), get(f * 4 + 3)]; if (F[f * 4 + 2] === F[f * 4 + 3]) s.I.push(a, b, q); else s.I.push(a, b, q, a, q, d); } return s;
  }
}

// Regular grid of points -> Surf. fn(i, j) returns { p, u, w, m, l }; nu x nv cells. Normals from the grid itself.
export function grid(nu, nv, fn, o = {}) {
  const s = new Surf(), P = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i, j)); const at = (i, j) => P[clamp(j, 0, nv) * W + (o.wrap ? ((i % nu) + nu) % nu : clamp(i, 0, nu))].p;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), q = P[j * W + i]; let n = V.cross(V.sub(a, b), V.sub(c, d)); if (V.len(n) < 1e-10) n = q.n0 || [0, 1, 0]; n = V.norm(n); if (o.flip) n = V.mul(n, -1); s.v(q.p, q.n || n, q.u, q.w, q.m, q.l ?? 1, n); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W; if (o.flip) s.I.push(a, c, b, a, d, c); else s.I.push(a, b, c, a, c, d); } return s;
}
