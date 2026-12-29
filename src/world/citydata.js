// The unpacked city and the small helpers every worker file shares. Lives in the city worker (and in Node tests).
// C holds the map: lines, buildings, land polygons, river distance. See DESIGN.md section 10 for its fields.


import { PLANS, FREE, SITES } from './landmarks/plans.js';
import * as ST from './landmarks/stations.js';
import { bodyH } from './shrines_h.js';
const { GONE, BARE, AWAY } = globalThis.RAWCITY ? { GONE: [], BARE: [], AWAY: [] } : ST; // the station builder reads the map as it was
export let C = null; // set by decode()

export const HALF = 16384, TS = 512, NT = 64;
export const un16 = (b, n = b.length / 2) => { const o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8); return o; };
export const unu16 = (b, n = b.length / 2) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8); return o; };
export const un32 = (b, n = b.length / 4) => { const o = new Int32Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8) | (b[i + 2 * n] << 16) | (b[i + 3 * n] << 24); return o; };
export const ihash = (a, b) => { let h = (Math.imul(a, 1664525) + Math.imul(b, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
export const rnd = (a, b) => ihash(a, b) / 4294967296;

// data/infill.json -> per tile a list of plots in columns
async function unpackInfill(j) {
  const z = new Blob(j.d.map((s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))), b = new Uint8Array(await new Response(z.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), T = NT * NT, n = j.n, at = new Uint32Array(T + 1); for (let t = 0; t < T; t++) at[t + 1] = at[t] + (b[t * 2] | (b[t * 2 + 1] << 8));
  const c = (k) => b.subarray(T * 2 + k * n, T * 2 + (k + 1) * n), w16 = (k, i) => c(k)[i] | (c(k + 1)[i] << 8), x = new Float32Array(n * 4), zz = new Float32Array(n * 4), X = [c(0), c(1), c(2), c(3), c(4), c(5), c(6), c(7), c(8), c(9), c(10)];
  for (let i = 0; i < n; i++) { const px = (((X[0][i] | (X[1][i] << 8)) << 16) >> 16) / 8, pz = (((X[2][i] | (X[3][i] << 8)) << 16) >> 16) / 8, w = X[4][i] / 20, d = X[5][i] / 20, a = ((X[6][i] | (X[7][i] << 8)) / 65535) * Math.PI, co = Math.cos(a), si = Math.sin(a); for (let k = 0; k < 4; k++) { const u = k === 0 || k === 3 ? -w : w, v = k < 2 ? -d : d; x[i * 4 + k] = px + u * co - v * si; zz[i * 4 + k] = pz + u * si + v * co; } }
  return { n, at, x, z: zz, hq: X[8], st: X[9], bits: X[10] };
}
function merge(o, m, base = 1000000) {
  const T = NT * NT, n0 = o.nv.length, n = n0 + m.n, bStart = new Uint32Array(T + 1), vs = new Uint32Array(n + 1), nv = new Uint8Array(n), st = new Uint8Array(n), hq = new Uint8Array(n), bits = new Uint8Array((o.vx.length + m.n * 4 + 7) >> 2), put = (k, f) => { bits[k >> 2] |= f << ((k & 3) * 2); }, id = new Uint32Array(n), vx = new Float32Array(o.vx.length + m.n * 4), vz = new Float32Array(vx.length); let q = 0, v = 0;
  for (let t = 0; t < T; t++) { let a = o.bStart[t], b = m.at[t]; const a1 = o.bStart[t + 1], b1 = m.at[t + 1], na = a1 - a, nb = b1 - b; bStart[t] = q; while (a < a1 || b < b1) { const old = b >= b1 || (a < a1 && (a - o.bStart[t]) * nb <= (b - m.at[t]) * na); if (old) { const s = o.vs[a], k = o.nv[a]; nv[q] = k; st[q] = o.st[a]; hq[q] = o.hq[a]; id[q] = a; vs[q] = v; for (let e = 0; e < k; e++) put(v + e, (o.bits[(s + e) >> 2] >> (((s + e) & 3) * 2)) & 3); vx.set(o.vx.subarray(s, s + k), v); vz.set(o.vz.subarray(s, s + k), v); v += k; a++; } else { nv[q] = 4; st[q] = m.st[b]; hq[q] = m.hq[b]; id[q] = base + b; vs[q] = v; for (let e = 0; e < 4; e++) put(v + e, (m.bits[b] >> (e * 2)) & 3); vx.set(m.x.subarray(b * 4, b * 4 + 4), v); vz.set(m.z.subarray(b * 4, b * 4 + 4), v); v += 4; b++; } q++; } }
  bStart[T] = q; vs[n] = v; return { bStart, vs, nv, st, hq, bits, id, vx, vz };
}

// shrines: the houses they replace shrink to a post, and each gets a plain body of its own for the collision world; bit 64 of st says "drawn by shrines.js"
function shrineHouses(o, j) {
  const T = NT * NT, gone = new Set(j.gone), n = j.s.length, by = Array.from({ length: T }, () => []), m = { n, at: new Uint32Array(T + 1), x: new Float32Array(n * 4), z: new Float32Array(n * 4), hq: new Uint8Array(n), st: new Uint8Array(n).fill(66), bits: new Uint8Array(n) };
  for (let b = 0; b < o.nv.length; b++) if (gone.has(o.id[b])) { const s = o.vs[b], k = o.nv[b]; let x = 0, z = 0; for (let i = s; i < s + k; i++) { x += o.vx[i] / k; z += o.vz[i] / k; } for (let i = s; i < s + k; i++) { o.vx[i] = x + (o.vx[i] - x) * 0.004; o.vz[i] = z + (o.vz[i] - z) * 0.004; } o.hq[b] = 2; o.st[b] |= 64; }
  for (const s of j.s) { const t = Math.floor((s[1] + HALF) / TS) * NT + Math.floor((s[0] + HALF) / TS); by[t].push(s); } let q = 0; for (let t = 0; t < T; t++) { m.at[t] = q; const X = (t % NT) * TS - HALF, Z = Math.floor(t / NT) * TS - HALF; for (const [x, z, w, d, yaw, k, seed] of by[t]) { const c = Math.cos(yaw), s = Math.sin(yaw); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i) => { m.x[q * 4 + i] = x - X + (a * w * c) / 2 + (b * d * s) / 2; m.z[q * 4 + i] = z - Z - (a * w * s) / 2 + (b * d * c) / 2; }); m.hq[q] = Math.round(bodyH(k, w, d, seed) * 2); q++; } } m.at[T] = q; o.by = by; return m;
}

export async function decode(buf, extra = null, holy = null) {
  let u8 = new Uint8Array(buf); const raw = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const jl = new DataView(raw.buffer).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + jl))), base = 8 + jl; const S = (k) => raw.subarray(base + meta.sec[k][0], base + meta.sec[k][0] + meta.sec[k][1]);
  const cnt = un32(S('cnt')), nv = S('nv'), n = nv.length; const bStart = new Uint32Array(cnt.length + 1); for (let i = 0; i < cnt.length; i++) bStart[i + 1] = bStart[i] + cnt[i]; const vs = new Uint32Array(n + 1); for (let i = 0; i < n; i++) vs[i + 1] = vs[i] + nv[i];
  const px = unu16(S('px')), pz = unu16(S('pz')), dx = un16(S('dx')), dz = un16(S('dz')); const vx = new Float32Array(vs[n]), vz = new Float32Array(vs[n]); let d = 0; for (let i = 0; i < n; i++) { let x = px[i] - 8192, z = pz[i] - 8192, o = vs[i]; vx[o] = x / 8; vz[o] = z / 8; for (let k = 1; k < nv[i]; k++) { x += dx[d]; z += dz[d]; d++; vx[o + k] = x / 8; vz[o + k] = z / 8; } }
  // lines
  const lh = unu16(S('lh')), lx = un32(S('lx')), lz = un32(S('lz')), lj = S('lj'), ly = S('ly'), lc = S('lc'); const nl = lh.length / 5, L = []; const PX = new Float32Array(lx.length), PZ = new Float32Array(lx.length); let o = 0;
  for (let i = 0; i < nl; i++) { const f = lh[i * 5], np = lh[i * 5 + 3]; let x = 0, z = 0; for (let k = 0; k < np; k++) { x += lx[o + k]; z += lz[o + k]; PX[o + k] = x / 4 - HALF; PZ[o + k] = z / 4 - HALF; } L.push({ c: f & 15, one: (f >> 4) & 1, br: (f >> 5) & 1, w: lh[i * 5 + 1] / 8, name: lh[i * 5 + 2], s: o, n: np, H: lh[i * 5 + 4] / 8 }); o += np; }
  for (const [i, w] of CANALS) if (L[i] && L[i].c === 12) L[i].w = w;
  for (const i of AWAY || []) L[i].n = 0; // a station of ours stands there with its own footbridge
  const ph = unu16(S('ph')), ppx = un32(S('ppx')), ppz = un32(S('ppz')), P = []; o = 0; for (let i = 0; i < ph.length;) { const type = ph[i], nr = ph[i + 1]; i += 2; const rs = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let r = 0; r < nr; r++) { const np = ph[i]; i += 2; let x = 0, z = 0; const q = []; for (let k = 0; k < np; k++) { x += ppx[o]; z += ppz[o]; o++; const a = x / 4 - HALF, b = z / 4 - HALF; q.push([a, b]); if (r === 0) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } } rs.push(q); } P.push({ type, rs, bb: [x0, z0, x1, z1] }); }
  const tx = un32(S('tx')), tz = un32(S('tz')); const clear = [...meta.clear, ...FREE, ...BARE], corr = meta.corr;
  // plain houses that make way for a landmark on the same plan shrink to a post inside it, so that every other house keeps its number and its looks
  for (const b of [...Object.values(PLANS).flatMap((q) => q.b), ...GONE, ...SITES]) { let x = 0, z = 0; for (let i = vs[b]; i < vs[b + 1]; i++) { x += vx[i] / nv[b]; z += vz[i] / nv[b]; } for (let i = vs[b]; i < vs[b + 1]; i++) { vx[i] = x + (vx[i] - x) * 0.004; vz[i] = z + (vz[i] - z) * 0.004; } }
  // houses measured from above that the street map does not have (data/infill.json): they join their tile, tall ones first; id keeps every mapped house on its old number, for its looks
  let st = S('st'), hq = S('hq'), bits = S('bits'), id = Uint32Array.from({ length: n }, (_, i) => i), Bs = bStart, V = vs, Nv = nv, VX = vx, VZ = vz; const more = globalThis.NOINFILL ? null : extra && (await unpackInfill(extra));
  if (more) ({ st, hq, bits, id, bStart: Bs, vs: V, nv: Nv, vx: VX, vz: VZ } = merge({ st, hq, bits, id, bStart, vs, nv, vx, vz }, more));
  let shr = null; if (holy && !globalThis.NOSHRINES && !globalThis.NOINFILL) { const o = { st: st.slice(), hq: hq.slice(), bits, id, bStart: Bs, vs: V, nv: Nv, vx: VX, vz: VZ }, m = shrineHouses(o, holy); shr = o.by; ({ st, hq, bits, id, bStart: Bs, vs: V, nv: Nv, vx: VX, vz: VZ } = merge(o, m, 2000000)); }
  C = { meta, shr, clear, corr, bStart: Bs, vs: V, nv: Nv, vx: VX, vz: VZ, hq, st, bits, id, L, PX, PZ, lj, ly, lc, P, sdf: S('sdf').slice(), sn: meta.sdfN, names: meta.names, tx, tz };
  // indexes: line segments and polygons per tile
  const T = NT * NT; C.segs = Array.from({ length: T }, () => []); C.polyT = Array.from({ length: T }, () => []); const tid = (x, z) => { const i = Math.floor((x + HALF) / TS), j = Math.floor((z + HALF) / TS); return i < 0 || j < 0 || i >= NT || j >= NT ? -1 : j * NT + i; };
  L.forEach((l, li) => { let last = -2; for (let k = 0; k < l.n - 1; k++) { const a = l.s + k, t = tid((PX[a] + PX[a + 1]) / 2, (PZ[a] + PZ[a + 1]) / 2); if (t < 0) { last = -2; continue; } if (t === last) C.segs[t][C.segs[t].length - 1] = k + 1; else C.segs[t].push(li, k, k + 1); last = t; } });
  P.forEach((p, pi) => { const i0 = Math.max(0, Math.floor((p.bb[0] + HALF) / TS)), i1 = Math.min(NT - 1, Math.floor((p.bb[2] + HALF) / TS)), j0 = Math.max(0, Math.floor((p.bb[1] + HALF) / TS)), j1 = Math.min(NT - 1, Math.floor((p.bb[3] + HALF) / TS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) C.polyT[j * NT + i].push(pi); });
  return C;
}

// Tolly Canal is a "river" without a width in the map; these are measured on satellite pictures (line number, metres)
const CANALS = [[77946, 21], [78069, 12], [78050, 11], [79315, 9]];

export const sdfAt = (x, z) => { const n = C.sn, s = n / (2 * HALF); const fx = (x + HALF) * s - 0.5, fz = (z + HALF) * s - 0.5; const i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz))); const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j)), k = j * n + i, d = C.sdf; return ((d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + n] * (1 - u) + d[k + n + 1] * u) * v - 128) * 0.75; };

// growable typed buffers

export class Buf { constructor(stride, n = 4096) { this.stride = stride; this.ab = new ArrayBuffer(stride * n); this.views(); this.n = 0; this.cap = n; this.idx = new Uint32Array(n * 2); this.ni = 0; } views() { this.i16 = new Int16Array(this.ab); this.u8 = new Uint8Array(this.ab); this.i8 = new Int8Array(this.ab); this.f32 = new Float32Array(this.ab); } room(k) { if (this.n + k > this.cap) { while (this.n + k > this.cap) this.cap *= 2; const o = this.u8; this.ab = new ArrayBuffer(this.stride * this.cap); this.views(); this.u8.set(o); } } tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const o = this.idx; this.idx = new Uint32Array(o.length * 2); this.idx.set(o); } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; } out() { const ix = this.n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni); return { vb: this.ab.slice(0, this.n * this.stride), ib: ix, n: this.ni }; } }

export const FLOOR_H = [3.6, 4.1, 3.05, 3.05, 3.05, 3.7, 3.7, 4.2, 2.7, 4.1], BAY_W = [2.9, 3.3, 3.2, 3.3, 3.5, 3.2, 3.6, 4.2, 2.8, 3.4];
export const heightOf = (q) => (q < 200 ? q / 2 : 100 + (q - 200) * 4);

export const inPoly = (vx, vz, s, n, x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const az = vz[s + i], bz = vz[s + j]; if (az > z !== bz > z && x < ((vx[s + j] - vx[s + i]) * (z - az)) / (bz - az) + vx[s + i]) c = !c; } return c; };

export const clip = (p, ax, v, s) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[ax] - v) * s, db = (b[ax] - v) * s; if (da >= 0) o.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };

// resampled line with miters, lengths and distance to the next junction

export function lineGeo(l) {
  if (l.g) return l.g; const n = l.n, s = l.s, x = [], z = [], y = [], j = [], c = [], v = []; let d = 0; const Lseg = []; for (let k = 0; k < n - 1; k++) Lseg.push(Math.hypot(C.PX[s + k + 1] - C.PX[s + k], C.PZ[s + k + 1] - C.PZ[s + k]));
  for (let k = 0; k < n; k++) { x.push(C.PX[s + k]); z.push(C.PZ[s + k]); y.push(C.ly[s + k] / 8); j.push(C.lj[s + k] / 8); c.push(C.lc[s + k] / 8); v.push(d); if (k < n - 1) { const L = Lseg[k], j0 = C.lj[s + k] / 8, j1 = C.lj[s + k + 1] / 8; for (const [on, t] of [[j0, 16], [j1, L - 16]]) if (on && L > 40 && t > 0 && t < L) { const f = t / L; x.push(C.PX[s + k] + (C.PX[s + k + 1] - C.PX[s + k]) * f); z.push(C.PZ[s + k] + (C.PZ[s + k + 1] - C.PZ[s + k]) * f); y.push(y[y.length - 1] + 0); y[y.length - 1] = (C.ly[s + k] + (C.ly[s + k + 1] - C.ly[s + k]) * f) / 8; j.push(0); c.push(Math.min(C.lc[s + k], C.lc[s + k + 1]) / 8); v.push(d + t); } d += L; } }
  const m = x.length, jd = new Float32Array(m).fill(63); let a = 1e9; for (let k = 0; k < m; k++) { if (j[k] > 0) a = -j[k]; else if (k) a += v[k] - v[k - 1]; if (j[k] > 0) jd[k] = 0; else jd[k] = Math.min(jd[k], Math.max(0, a)); } a = 1e9; for (let k = m - 1; k >= 0; k--) { if (j[k] > 0) a = -j[k]; else if (k < m - 1) a += v[k + 1] - v[k]; if (j[k] <= 0) jd[k] = Math.min(jd[k], Math.max(0, a)); }
  const nx = [], nz = []; for (let k = 0; k < m; k++) { const p = Math.max(0, k - 1), q = Math.min(m - 1, k + 1); let ax = x[k] - x[p], az = z[k] - z[p], bx = x[q] - x[k], bz = z[q] - z[k]; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 1e-3) { ax = bx; az = bz; } if (lb < 1e-3) { bx = ax; bz = az; } const l1 = Math.hypot(ax, az) || 1, l2 = Math.hypot(bx, bz) || 1; const px = -az / l1, pz = ax / l1, qx = -bz / l2, qz = bx / l2; const kk = Math.max(0.35, 1 + px * qx + pz * qz); nx.push((px + qx) / kk); nz.push((pz + qz) / kk); }
  // each source point k maps to an index in the refined list
  const map = []; { let q = 0; for (let k = 0; k < n; k++) { while (Math.abs(x[q] - C.PX[s + k]) > 1e-4 || Math.abs(z[q] - C.PZ[s + k]) > 1e-4) q++; map.push(q); q++; } } return (l.g = { x, z, y, j, c, v, jd, nx, nz, m, map, len: d });
}
