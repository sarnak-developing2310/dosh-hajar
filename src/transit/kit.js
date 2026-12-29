// Shared pieces of all stations. Runs in the city worker. Station frame: x to the left of direction 0, z along it (data/stations.json).
import { Cell, M } from '../world/cell.js';
export { Cell, M };
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const TUBE = [M.PAINT, 0xf2f7ff, { e: 0.72 }], TUBE_N = [M.PAINT, 0xf2f7ff, { e: 0.72, night: true }], STEEL = [M.BRUSHED, 0xc9ccce], DARK = [M.PAINT, 0x23262e], YELLOW = [M.PAINT, 0xf2c21f, { r: 1.2 }], CONC = [M.CONCRETE, 0xd9d3c6], WHITE = [M.PAINT, 0xf7f3e8, { r: 1.2 }], GLASS = [M.GLASS, 0xcfe3e6, { r: 0.7 }];
// a flat piece that faces n
export function face(c, p, n, ao) { const a = p[0], b = p[1], d = p[p.length - 1], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; c.poly(x * n[0] + y * n[1] + z * n[2] >= 0 ? p : p.slice().reverse(), ao); }
export const up = [0, 1, 0], down = [0, -1, 0];
export const level = (c, x0, z0, x1, z1, y, n = up) => face(c, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], n);

// ---- a floor made of rectangles: rooms, corridors, stairwells and holes put together, with walls only round the outside
// kinds: 'f' floor, 'c' floor without a ceiling, 'h' hole in the floor (ceiling goes on), 's' stairwell (no floor, no ceiling, walls up to `top`)
export class Plan {
  constructor() { this.R = []; }
  add(x0, z0, x1, z1, k = 'f', o = {}) { this.R.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), k, ...o }); return this; }
  grid() {
    const uq = (a) => [...new Set(a.map((v) => Math.round(v * 100) / 100))].sort((p, q) => p - q), X = (this.X = uq(this.R.flatMap((r) => [r.x0, r.x1]))), Z = (this.Z = uq(this.R.flatMap((r) => [r.z0, r.z1]))), ORD = { f: 1, c: 1.5, h: 2, s: 3 }, G = (this.G = []);
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; let b = null; for (const r of this.R) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1 && (!b || ORD[r.k] > ORD[b.k])) b = r; G.push(b); } this.nx = X.length - 1; this.nz = Z.length - 1; return this;
  }
  at(i, j) { return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? null : this.G[j * this.nx + i]; }
  // rectangles of cells that satisfy ok, merged
  runs(ok, fn) { const seen = new Uint8Array(this.nx * this.nz); for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const q = (a, b) => !seen[b * this.nx + a] && this.at(a, b) && ok(this.at(a, b)); if (!q(i, j)) continue; let e = i; while (e + 1 < this.nx && q(e + 1, j)) e++; let f = j; for (;;) { if (f + 1 >= this.nz) break; let all = true; for (let a = i; a <= e; a++) if (!q(a, f + 1)) { all = false; break; } if (!all) break; f++; } for (let b = j; b <= f; b++) for (let a = i; a <= e; a++) seen[b * this.nx + a] = 1; fn(this.X[i], this.Z[j], this.X[e + 1], this.Z[f + 1]); } }
  // walls between a and b sides: fn(ax,az,bx,bz, nx,nz, inside, outside) with n pointing inside; neighbours in line are joined
  edges(fn) {
    const E = []; for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const c = this.at(i, j); if (!c) continue; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const o = this.at(i + di, j + dj); if (o === c || (o && o.k !== 's' && c.k !== 's')) continue; if (o && c.k === 's' && o.k === 's') continue; if (o && c.k !== 's') continue; // the stairwell's own cell makes the wall towards a room
          const x = di > 0 ? this.X[i + 1] : this.X[i], z = dj > 0 ? this.Z[j + 1] : this.Z[j]; E.push(di ? { h: 0, p: x, a: this.Z[j], b: this.Z[j + 1], n: -di, c, o } : { h: 1, p: z, a: this.X[i], b: this.X[i + 1], n: -dj, c, o }); } }
    E.sort((p, q) => p.h - q.h || p.p - q.p || p.n - q.n || (p.c.id || 0) - (q.c.id || 0) || p.a - q.a); let g = null; const flush = () => { if (!g) return; if (g.h) fn(g.a, g.p, g.b, g.p, 0, g.n, g.c, g.o); else fn(g.p, g.a, g.p, g.b, g.n, 0, g.c, g.o); g = null; };
    for (const e of E) { if (g && g.h === e.h && g.p === e.p && g.n === e.n && g.c.k === e.c.k && (g.c.k !== 's' || g.c === e.c) && !g.o === !e.o && Math.abs(g.b - e.a) < 0.02) g.b = e.b; else { flush(); g = { ...e }; } } flush();
  }
}

// ---- a flight between two levels. Lower end at (x, zl), climbs along z towards dir. kind 'steps' | 'esc' (moving, dir of travel by `run`)
export function flight(c, o) {
  const n = Math.max(1, Math.round((o.y1 - o.y0) / (o.rise || 0.155))), rise = (o.y1 - o.y0) / n, run = o.run || 0.29, L = n * run, w = o.w, yaw = o.dir > 0 ? 0 : Math.PI, tread = o.tread || [M.MARBLE, 0xb9b4aa, { r: 0.8 }];
  if (o.kind === 'esc') { c.stairs({ x: o.x, y: o.y0, z: o.zl, yaw, w: w - 0.5, n, rise, run, tread: [M.BRUSHED, 0x8d9196, { r: 1.2 }], riser: [M.PAINT, 0x34373d], side: STEEL, edge: YELLOW, closed: true, under: 'slab' }); c.soft(() => { for (const s of [-1, 1]) { const x = o.x + s * (w / 2 - 0.13); c.use(STEEL); c.beam([x, o.y0 + 0.1, o.zl - o.dir * 0.6], [x, o.y1 + 0.1, o.zl + o.dir * (L + 0.2)], 0.22, 0.34); c.use(GLASS); c.beam([x, o.y0 + 0.55, o.zl], [x, o.y1 + 0.55, o.zl + o.dir * L], 0.02, 0.62); c.use(DARK); c.beam([x, o.y0 + 0.92, o.zl - o.dir * 0.7], [x, o.y1 + 0.92, o.zl + o.dir * (L + 0.4)], 0.09, 0.07); } }); for (const s of [-1, 1]) c.ghostly((g) => { const x = o.x + s * (w / 2 - 0.13), q = [[x, o.y0, o.zl - o.dir * 0.4], [x, o.y1, o.zl + o.dir * L], [x, o.y1 + 1.1, o.zl + o.dir * L], [x, o.y0 + 1.1, o.zl - o.dir * 0.4]]; g.poly(q); });
    const v = (o.up ? 1 : -1) * o.dir; c.belt({ x: o.x, y: o.y0, z: o.zl + (o.dir * L) / 2, hx: w / 2 - 0.3, hz: L / 2 - 0.2, y0: -0.3, y1: o.y1 - o.y0 + 0.6, dir: [0, 0, v], speed: 0.75, id: o.id }); }
  else { c.stairs({ x: o.x, y: o.y0, z: o.zl, yaw, w, n, rise, run, tread, riser: o.riser || [M.MARBLE, 0xa39d92], side: o.side || CONC, edge: o.edge === undefined ? YELLOW : o.edge, under: o.under || 'slab', wallsUnder: o.wallsUnder }); if (o.rail !== false) for (const s of o.sides || [-1, 1]) c.railing([[o.x + s * (w / 2 - 0.06), o.y0, o.zl], [o.x + s * (w / 2 - 0.06), o.y1, o.zl + o.dir * L]], { kind: o.railKind || 'pipe', h: 0.92, mat: STEEL }); }
  return L;
}
export const stepsOf = (dy, rise = 0.155, run = 0.29) => Math.max(1, Math.round(dy / rise)) * run;

// ---- signs. Bengali first, then Hindi, then English
export const nameArt = (s, bg = '#123f8f', fg = '#ffffff', line) => ({ key: 'st:' + s.n + bg, bg, fg, style: 'enamel', border: fg, px: 110, lines: [{ t: s.bn, s: 0.4, y: 0.27, w: 700 }, { t: s.hi || '', s: 0.2, y: 0.57, w: 600 }, { t: s.n.toUpperCase(), s: s.n.length > 16 ? 0.17 : 0.22, y: 0.82, w: 700, max: 0.94, c: line || fg }] });
export const wayArt = (bn, en, bg = '#1c2a44', c = '#ffd84a') => ({ bg, style: 'enamel', px: 72, lines: [{ t: bn, s: 0.44, y: 0.32, w: 700, c: '#fff', max: 0.94 }, { t: en, s: 0.32, y: 0.75, w: 600, c, max: 0.94 }] });
export const LED = (rows, key) => ({ key: 'led:' + key, bg: '#15110a', style: 'led', px: 96, lines: rows });
export function bench(c, x, y, z, yaw, len = 1.8, hex = 0x8a8f96) { c.push().move(x, y, z).rotY(yaw); c.use([M.BRUSHED, hex]); c.box(0, 0.42, 0, len, 0.05, 0.42); c.soft(() => c.box(0, 0.5, -0.24, len, 0.34, 0.04)); c.use(DARK); for (const s of [-1, 1]) c.box(s * (len / 2 - 0.25), 0, 0, 0.07, 0.42, 0.36); c.pop(); }
export function bin(c, x, y, z) { c.use([M.BRUSHED, 0xa9afb2]); c.cyl(x, y, z, 0.19, 0.19, 0.7, 12); c.use(DARK); c.cyl(x, y + 0.7, z, 0.15, 0.17, 0.05, 12); }
export function tubes(c, x, y, z, n, dz, yawed, mat = TUBE) { c.soft(() => { for (let k = 0; k < n; k++) { const zz = z + (k - (n - 1) / 2) * dz; c.use(DARK); c.box(x, y - 0.02, zz, yawed ? 1.3 : 0.16, 0.06, yawed ? 0.16 : 1.3); c.use(mat); c.box(x, y - 0.06, zz, yawed ? 1.2 : 0.09, 0.045, yawed ? 0.09 : 1.2); } }); }
// a clock on two arms
export function clock(c, x, y, z, id = 'clock') { c.soft(() => { c.use(DARK); c.box(x, y, z, 0.86, 0.36, 0.2); c.box(x, y + 0.36, z, 0.05, 0.6, 0.05); }); for (const s of [0, Math.PI]) c.board({ id, x, y: y + 0.18, z: z + (s ? -0.105 : 0.105), yaw: s, w: 0.78, h: 0.28, glow: 0.9, range: 60, art: { bg: '#0d0a08', style: 'led', lines: [{ t: '--:--', s: 0.8, y: 0.54, c: '#ff5a3c' }] } }); }
// a level surface with openings [x0, z0, x1, z1]
export function holed(c, x0, z0, x1, z1, y, n, holes) { const uq = (a, lo, hi) => [...new Set([lo, hi, ...a])].filter((v) => v >= lo && v <= hi).sort((p, q) => p - q), Z = uq(holes.flatMap((h) => [h[1], h[3]]), z0, z1); for (let j = 0; j < Z.length - 1; j++) { const m = (Z[j] + Z[j + 1]) / 2, X = holes.filter((h) => m > h[1] && m < h[3]).sort((a, b) => a[0] - b[0]); let x = x0; for (const h of X) { if (h[0] > x) level(c, x, Z[j], h[0], Z[j + 1], y, n); x = Math.max(x, h[2]); } if (x1 > x) level(c, x, Z[j], x1, Z[j + 1], y, n); } }
// ---- the way on foot through a hall: shortest path over a raster of the floor. block: [[x0,z0,x1,z1]] that nobody walks through. Returns [[x,z]...] or null
export function route(P, block, from, to, st = 0.6) {
  const x0 = Math.min(...P.R.map((r) => r.x0)), z0 = Math.min(...P.R.map((r) => r.z0)), nx = Math.ceil((Math.max(...P.R.map((r) => r.x1)) - x0) / st), nz = Math.ceil((Math.max(...P.R.map((r) => r.z1)) - z0) / st), O = new Uint8Array(nx * nz), pad = 0.42;
  const fill = (r, k, v) => { const a = Math.max(0, Math.ceil((r[0] - k - x0) / st - 0.5)), b = Math.min(nx - 1, Math.floor((r[2] + k - x0) / st - 0.5)), c = Math.max(0, Math.ceil((r[1] - k - z0) / st - 0.5)), d = Math.min(nz - 1, Math.floor((r[3] + k - z0) / st - 0.5)); for (let j = c; j <= d; j++) O.fill(v, j * nx + a, j * nx + b + 1); }, q = (r) => [r.x0, r.z0, r.x1, r.z1];
  // floor first, its edge kept clear by growing the outside; then stairwells, openings and furniture
  const F = new Uint8Array(nx * nz); for (const r of P.R) if (r.k === 'f' || r.k === 'c') fill(q(r), 0, 1); F.set(O); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (F[j * nx + i] && (!i || !j || i === nx - 1 || j === nz - 1 || !F[j * nx + i - 1] || !F[j * nx + i + 1] || !F[(j - 1) * nx + i] || !F[(j + 1) * nx + i])) O[j * nx + i] = 0;
  for (const r of P.R) if (r.k === 's' || r.k === 'h') fill(q(r), pad, 0); for (const b of block) fill(b, pad, 0);
  const id = (p) => { let bi = -1, bd = 1e9; const i = Math.floor((p[0] - x0) / st), j = Math.floor((p[1] - z0) / st); for (let b = Math.max(0, j - 6); b <= Math.min(nz - 1, j + 6); b++) for (let a = Math.max(0, i - 6); a <= Math.min(nx - 1, i + 6); a++) if (O[b * nx + a]) { const d = (a - i) ** 2 + (b - j) ** 2; if (d < bd) { bd = d; bi = b * nx + a; } } return bi; }, A = id(from), B = id(to); if (A < 0 || B < 0) return null;
  const D = new Float32Array(nx * nz).fill(1e9), pr = new Int32Array(nx * nz).fill(-1); let cur = [A]; D[A] = 0; const Q = []; Q[0] = cur; for (let l = 0; l < Q.length; l++) { const g = Q[l]; if (!g) continue; for (const k of g) { if (Math.floor(D[k]) < l) continue; if (k === B) { l = 1e9; break; } const i = k % nx, j = (k / nx) | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if ((!a && !b) || i + a < 0 || i + a >= nx || j + b < 0 || j + b >= nz) continue; const m = k + b * nx + a; if (!O[m] || (a && b && (!O[k + a] || !O[k + b * nx]))) continue; const d = D[k] + (a && b ? 1.4142 : 1); if (d < D[m] - 1e-4) { D[m] = d; pr[m] = k; (Q[Math.floor(d)] = Q[Math.floor(d)] || []).push(m); } } } }
  if (pr[B] < 0 && A !== B) return null; const W = []; for (let k = B; k >= 0; k = pr[k]) W.push(k); W.reverse(); const C = (k) => [x0 + ((k % nx) + 0.5) * st, z0 + (((k / nx) | 0) + 0.5) * st], see = (a, b) => { const p = C(a), r = C(b), n = Math.ceil(Math.hypot(r[0] - p[0], r[1] - p[1]) / (st * 0.45)); for (let t = 1; t < n; t++) { const x = p[0] + ((r[0] - p[0]) * t) / n, z = p[1] + ((r[1] - p[1]) * t) / n; if (!O[Math.floor((z - z0) / st) * nx + Math.floor((x - x0) / st)]) return false; } return true; };
  const o = [from]; let a = 0; while (a < W.length - 1) { let b = Math.min(W.length - 1, a + 160); while (b > a + 1 && !see(W[a], W[b])) b = b - a > 12 ? a + Math.floor((b - a) * 0.8) : b - 1; o.push(C(W[b])); a = b; } o.push(to); return o;
}
