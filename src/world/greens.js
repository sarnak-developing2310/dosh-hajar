// Where trees stand: road verges, parks, gaps between houses.
import { PLANS } from './landmarks/plans.js';
import { C, HALF, ihash, sdfAt, heightOf, lineGeo, TS, NT } from './citydata.js';
import { MAT_IDS as M } from '../glsl/bake.js';

// What ground() settled for the fine tile it has just built: trees() of the same tile picks it up so that pits, pots and plants agree.
let last = null; export const noGreens = () => { last = null; };

// verge trees along the kerb: calls add(x, z, type, scale, yaw of the street)
function verge(ti, ok, add) {
  const sg = C.segs[ti]; for (let q = 0; q < sg.length; q += 3) { const l = C.L[sg[q]]; if (l.c > 5 || l.br) continue; const g = lineGeo(l), a = g.map[sg[q + 1]], b = g.map[sg[q + 2]], sp = [13, 12, 13, 14, 18, 26][l.c], pr = [0.55, 0.62, 0.6, 0.52, 0.38, 0.2][l.c];
    for (let t = Math.ceil(g.v[a] / sp); t * sp < g.v[b]; t++) for (const sgn of [-1, 1]) {
      const h = ihash(sg[q] * 31 + t, sgn + 5); if ((h & 1023) / 1023 > pr) continue; let k = a; const d = t * sp + ((h >> 10) & 7); while (k < b - 1 && g.v[k + 1] < d) k++; if (g.jd[k] < 5) continue;
      const f = Math.min(1, (d - g.v[k]) / Math.max(0.1, g.v[k + 1] - g.v[k])), cl = Math.min(g.c[k], g.c[k + 1]), o = Math.min(l.w / 2 + 1.05, cl - 0.9); if (o < l.w / 2 + 0.5) continue; const x = g.x[k] + (g.x[k + 1] - g.x[k]) * f + g.nx[k] * o * sgn, z = g.z[k] + (g.z[k + 1] - g.z[k]) * f + g.nz[k] * o * sgn; if (sdfAt(x, z) > -3 || !ok(x, z)) continue;
      // avenues: big spreading crowns and neem; lanes: smaller round crowns, debdaru and a few palms
      const r = ((h >> 13) & 255) / 255, ty = l.c <= 2 ? (r < 0.44 ? 0 : r < 0.54 ? 2 : r < 0.86 ? 1 : 4) : r < 0.42 ? 1 : r < 0.66 ? 4 : r < 0.78 ? 0 : r < 0.92 ? 2 : 3; add(x, z, ty, (l.c <= 2 ? 0.68 : 0.55) + 0.5 * (((h >> 21) & 255) / 255), Math.atan2(g.nx[k], g.nz[k])); } }
}

const LEAF = [0x3f6b34, 0x57853a, 0x7aa347, 0x9dbb55], POT = [0xb5603c, 0xa9512f, 0xc97a50, 0x5f7f9c, 0xd9d2c2], TRUNK = [0.46, 0.28, 0.26, 0.2, 0.17];

// a fan of pointed leaves, facing away from the wall (nx, nz)
function leaves(F, x, y, z, nx, nz, S, h, n, thin) {
  const tx = nz, tz = -nx;
  for (let e = 0; e < n; e++) { const g = ihash(h, e + 9), a = ((e + 0.5) / n - 0.5) * (thin ? 1.7 : 3.4) + ((g & 255) / 255 - 0.5) * 0.4, L = S * (0.8 + 0.7 * (((g >> 8) & 255) / 255)), w = L * (thin ? 0.12 : 0.3), c = Math.cos(a), s = Math.sin(a), o = 0.05 + 0.14 * (((g >> 16) & 255) / 255), py = Math.max(0, c);
    const f = (u, v, d) => [x + tx * (s * u + c * v) + nx * d, y + py * u - s * v * 0.6 + (thin ? 0 : 0.04), z + tz * (s * u + c * v) + nz * d]; F.mat(M.PAINT, thin ? LEAF[(g >>> 24) % 3] : LEAF[1 + ((g >>> 24) % 3)], { r: 1.6 }); F.poly([f(0, 0, 0), f(L * 0.55, w, o * 0.6), f(L * 1.25, 0, o), f(L * 0.55, -w, o * 0.6)]); }
}

// Everything green that leans on the houses of a fine tile, built into the static mesh F: tree pits and lime bands, weeds, pots, climbers.
// w is the road field of ground.js: D distance to the road, P <= 0 on pavements, IN inside a house.
export function wallGreens(ti, x0, z0, F, w, nearBuildings) {
  const N = 513, H = TS / 2, at = (x, z) => Math.max(0, Math.min(N - 1, Math.round(z))) * N + Math.max(0, Math.min(N - 1, Math.round(x))); const L = (last = { ti, verge: [], shrubs: [] });
  verge(ti, (x, z) => w.D[at(x - x0, z - z0)] > 0.35 && !w.IN[at(x - x0, z - z0)], (x, z, ty, s, yaw) => {
    L.verge.push(x, z, ty, s); const pv = w.P[at(x - x0, z - z0)] <= 0; if (ty === 3) return;
    F.at(x - x0 - H, pv ? 0.15 : 0, z - z0 - H, (m) => { m.rotY(yaw);
      if (pv) { m.mat(M.DIRT, 0xb9a898); m.box(0, 0, 0, 1.0, 0.045, 1.0, { skip: 'b' }); m.mat(M.PAINT, s > 0.9 ? 0xb4654a : 0xb9b3a8, { r: 1.7 }); for (const e of [-0.55, 0.55]) { m.box(e, 0, 0, 0.1, 0.13, 1.2); m.box(0, 0, e, 1.0, 0.13, 0.1); } }
      if (ty !== 4 || s > 0.8) { const r = TRUNK[ty] * s; m.mat(M.PAINT, 0xe9e3d5, { r: 1.8 }); m.cyl(0, 0.02, 0, r * 1.52, r * 1.36, 1.0, 9, { open: true }); m.mat(M.PAINT, 0x9c4a36, { r: 1.8 }); m.cyl(0, 1.0, 0, r * 1.38, r * 1.34, 0.14, 9, { open: true }); } }); });
  let nS = 0, nP = 0, nC = 0, nW = 0;
  nearBuildings(ti, x0, z0, (s, n, X, Z, b, own) => {
    if (!own) return; let ar = 0; for (let k = 0; k < n; k++) { const q = (k + 1) % n; ar += C.vx[s + k] * C.vz[s + q] - C.vx[s + q] * C.vz[s + k]; } const sg = ar > 0 ? 1 : -1, hB = heightOf(C.hq[b]);
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n, ax = C.vx[s + k], az = C.vz[s + k], dx = C.vx[s + q] - ax, dz = C.vz[s + q] - az, len = Math.hypot(dx, dz); if (len < 2.6) continue; const ux = dx / len, uz = dz / len, nx = uz * sg, nz = -ux * sg, h = ihash(C.id[b] * 13 + k, 211), r = (h & 1023) / 1023, r2 = ((h >> 10) & 1023) / 1023, r3 = ((h >> 20) & 1023) / 1023;
      const P = (t, o, y) => [ax + ux * t + nx * o - H, y, az + uz * t + nz * o - H], tm = 0.8 + r2 * (len - 1.6), px = ax + ux * tm + nx * 0.9, pz = az + uz * tm + nz * 0.9; if (px < 1 || pz < 1 || px > TS - 1 || pz > TS - 1) continue; const m = at(px, pz); if (w.IN[m] || w.D[m] < 0.4) continue; const pave = w.P[m] <= 0, y0 = pave ? 0.16 : 0;
      if (!pave && r < 0.2 && nS < 80 && w.D[m] > 1) { nS++; L.shrubs.push(x0 + px, z0 + pz, 5, 0.32 + 0.42 * r3); if (r < 0.07) L.shrubs.push(x0 + px + ux * 1.3, z0 + pz + uz * 1.3, 5, 0.26 + 0.2 * r2); }
      // a row of pots beside a door
      if (r > 0.5 && r < 0.62 && nP < 60 && len > 4) { const c = 2 + ((h >>> 28) & 1); for (let e = 0; e < c; e++) { const p = P(tm + (e - c / 2) * 0.46, 0.32, y0), R = 0.13 + 0.05 * (((h >> (e * 4)) & 3) / 3); nP++; F.mat(M.PAINT, POT[(h >>> (e * 3 + 5)) % 5], { r: 1.7 }); F.at(p[0], p[1], p[2], (o) => o.lathe([[R * 0.72, 0], [R, R * 1.7], [R * 1.12, R * 1.7], [R * 1.12, R * 1.95], [R * 0.9, R * 1.95]], { seg: 7 })); leaves(F, p[0], p[1] + R * 1.8, p[2], nx, nz, 0.24 + 0.1 * e, h + e * 77, 9); } }
      // creeper: a dark painted mass with brighter leaf dabs along its edge, now and then bougainvillea
      if (r > 0.9 && r < 0.925 && nC < 14 && hB > 5 && len > 4) {
        nC++; const top = Math.min(hB - 0.3, 2.6 + r3 * 5), wd = Math.min(len * 0.42, 1.3 + r2 * 1.8), pink = ((h >> 7) & 3) === 0, pts = []; for (let e = 0; e < 13; e++) { const a = (e / 13) * 6.2832, jj = 0.78 + 0.32 * ((ihash(h, e) & 255) / 255), up = Math.sin(a); pts.push([len / 2 + Math.cos(a) * wd * jj * (up < 0 ? 0.45 : 1), top * (0.52 + 0.46 * up * jj)]); } if (sg < 0) pts.reverse();
        F.mat(M.GRASS, 0x9fc79a, { r: 1.6 }); F.poly(pts.map(([t, y]) => P(t, 0.06, Math.max(0, y))));
        for (let e = 0; e < 46; e++) { const g = ihash(h, e + 40), a = ((g & 255) / 255) * 6.2832, rr = 0.55 + 0.5 * (((g >> 8) & 255) / 255), up = Math.sin(a), t = len / 2 + Math.cos(a) * wd * rr * (up < 0 ? 0.45 : 1), y = Math.max(0.1, top * (0.52 + 0.46 * up * rr)), z = 0.13 + 0.12 * ((g >> 17) & 1), S = 0.13 + 0.12 * (((g >> 18) & 255) / 255); F.mat(M.PAINT, pink && up > -0.1 && g & 512 ? 0xd0457f : LEAF[(up > 0.2 ? 1 : 0) + ((g >>> 26) % 3)], { r: 1.6 }); const Q = [P(t - S, z, y), P(t, z - 0.05, y - S * 0.9), P(t + S, z, y + 0.03), P(t, z + 0.05, y + S)]; F.poly(sg > 0 ? Q : Q.reverse()); } }
      // tufts where wall meets ground
      if (r3 < (pave ? 0.1 : 0.42) && nW < 260) for (let e = 0; e < 2; e++) { nW++; const p = P(0.4 + (((h >> (e * 7 + 3)) & 127) / 127) * (len - 0.8), 0.1 + 0.12 * e, y0); leaves(F, p[0], p[1], p[2], nx, nz, 0.16 + 0.12 * r2, h + e * 31, 5, true); } } });
}

export function trees(ti, lod, coll) {
  const i = ti % NT, j = Math.floor(ti / NT), x0 = i * TS - HALF, z0 = j * TS - HALF; const N = 128, cs = TS / N; const occ = new Uint8Array(N * N), zone = new Uint8Array(N * N);
  const mark = (x, z, v) => { const a = Math.floor((x - x0) / cs), b = Math.floor((z - z0) / cs); if (a >= 0 && b >= 0 && a < N && b < N) occ[b * N + a] |= v; };
  const fillPoly = (r, fn) => { for (let b = 0; b < N; b++) { const z = z0 + (b + 0.5) * cs, xs = []; for (let q = 0, k = r.length - 1; q < r.length; k = q++) { const p = r[q], w = r[k]; if (p[1] > z !== w[1] > z) xs.push(((w[0] - p[0]) * (z - p[1])) / (w[1] - p[1]) + p[0]); } xs.sort((a, c) => a - c); for (let q = 0; q + 1 < xs.length; q += 2) { const a0 = Math.max(0, Math.ceil((xs[q] - x0) / cs - 0.5)), a1 = Math.min(N - 1, Math.floor((xs[q + 1] - x0) / cs - 0.5)); for (let a = a0; a <= a1; a++) fn(b * N + a); } } };
  for (const pi of C.polyT[ti]) { const p = C.P[pi]; const w = { 0: 1, 4: 2, 5: 3, 7: 1, 1: 9, 2: 9, 3: 4, 6: 9, 8: 9, 9: 5, 10: 9, 11: 9 }[p.type] || 0; fillPoly(p.rs[0], (k) => { if (zone[k] !== 9 || w === 9) zone[k] = w; }); }
  for (let bi = C.bStart[ti]; bi < C.bStart[ti + 1]; bi++) { const s = C.vs[bi], n = C.nv[bi], r = []; for (let k = 0; k < n; k++) { r.push([C.vx[s + k] + x0, C.vz[s + k] + z0]); const q = (k + 1) % n, L = Math.hypot(C.vx[s + q] - C.vx[s + k], C.vz[s + q] - C.vz[s + k]); for (let t = 0; t < L; t += 2) mark(C.vx[s + k] + x0 + ((C.vx[s + q] - C.vx[s + k]) * t) / L, C.vz[s + k] + z0 + ((C.vz[s + q] - C.vz[s + k]) * t) / L, 1); } fillPoly(r, (k) => { occ[k] |= 1; }); }
  for (const [cx, cz, cr] of C.clear) if (Math.abs(cx - x0 - 256) < 256 + cr && Math.abs(cz - z0 - 256) < 256 + cr) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) if (Math.hypot(x0 + (a + 0.5) * cs - cx, z0 + (b + 0.5) * cs - cz) < cr) { occ[b * N + a] |= 1; zone[b * N + a] = 9; }
  for (const k in PLANS) { const A = PLANS[k]; if (Math.abs(A.x - x0 - 256) > 370 || Math.abs(A.z - z0 - 256) > 370) continue; for (const p of A.p) { const r = p.map((q) => [q[0] + A.x, q[1] + A.z]); r.forEach((a, q) => { const b = r[(q + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < L; t += 2) mark(a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L, 1); }); fillPoly(r, (q) => { occ[q] |= 1; }); } }
  for (const d of [0, -1, 1, -NT, NT]) { const sg = C.segs[ti + d]; if (!sg) continue; for (let q = 0; q < sg.length; q += 3) { const l = C.L[sg[q]]; if (l.c === 6) continue; for (let k = sg[q + 1]; k < sg[q + 2]; k++) { const a = l.s + k; const L = Math.hypot(C.PX[a + 1] - C.PX[a], C.PZ[a + 1] - C.PZ[a]) || 1, ux = (C.PX[a + 1] - C.PX[a]) / L, uz = (C.PZ[a + 1] - C.PZ[a]) / L; for (let t = 0; t <= L; t += 3) for (let u = -l.w / 2 - 0.4; u <= l.w / 2 + 0.41; u += 2.5) mark(C.PX[a] + ux * t - uz * u, C.PZ[a] + uz * t + ux * u, 2); } } }
  const out = []; const free = (x, z, r) => { const a0 = Math.floor((x - r - x0) / cs), a1 = Math.floor((x + r - x0) / cs), b0 = Math.floor((z - r - z0) / cs), b1 = Math.floor((z + r - z0) / cs); for (let b = Math.max(0, b0); b <= Math.min(N - 1, b1); b++) for (let a = Math.max(0, a0); a <= Math.min(N - 1, a1); a++) if (occ[b * N + a]) return false; return true; };
  const lat = 22.5626 - (z0 + 256) / 110744; const add = (x, z, t, s) => out.push(x, z, t, s); const taken = new Set();
  // verge trees
  const mine = last && last.ti === ti ? last : null;
  if (mine) { for (const A of [mine.verge, mine.shrubs]) for (let q = 0; q < A.length; q += 4) add(A[q], A[q + 1], A[q + 2], A[q + 3]); }
  else verge(ti, (x, z) => { const a = Math.floor((x - x0) / cs), b = Math.floor((z - z0) / cs); return !(a >= 0 && b >= 0 && a < N && b < N && occ[b * N + a] & 2); }, add);
  // a line of trees along the banks of canals
  { const sg = C.segs[ti]; for (let q = 0; q < sg.length; q += 3) { const l = C.L[sg[q]]; if (l.c !== 12 || l.w < 6) continue; for (let k = sg[q + 1]; k < sg[q + 2]; k++) { const a = l.s + k, ax = C.PX[a], az = C.PZ[a], dx = C.PX[a + 1] - ax, dz = C.PZ[a + 1] - az, L = Math.hypot(dx, dz) || 1; for (let t = 0; t < L; t += 5) for (const e of [-1, 1]) { const h = ihash(sg[q] * 97 + k * 13 + ((t / 5) | 0), e + 400), r = (h & 255) / 255, o = l.w / 2 + 2.6 + ((h >> 8) & 255) / 255 * 5, x = ax + (dx * t) / L - (dz / L) * o * e, z = az + (dz * t) / L + (dx / L) * o * e; if (r > 0.62 || x < x0 || z < z0 || x >= x0 + TS || z >= z0 + TS || !free(x, z, 1.4)) continue; const r2 = ((h >> 16) & 255) / 255; add(x, z, r2 < 0.45 ? 1 : r2 < 0.7 ? 0 : r2 < 0.82 ? 3 : 5, 0.5 + 0.5 * (((h >>> 24) & 255) / 255)); } } } }
  // interior trees on a jittered lattice
  const G = 32, gs = TS / G; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) for (let rep = 0; rep < 3; rep++) { const h = ihash(ti * 4096 + b * G + a, 77 + rep), x = x0 + (a + ((h & 255) / 255)) * gs, z = z0 + (b + (((h >> 8) & 255) / 255)) * gs, ia = Math.min(N - 1, Math.floor((x - x0) / cs)), ib = Math.min(N - 1, Math.floor((z - z0) / cs)), zn = zone[ib * N + ia]; if (zn === 9 || sdfAt(x, z) > -4) continue; const pr = [0.46, 0.36, 0.8, 0.26, 0.16, 0.03][zn] ?? 0.3; const r = ((h >> 16) & 255) / 255; if (r > pr) continue; const r2 = ((h >> 24) & 255) / 255; const s = 0.55 + 0.65 * r2; if (!free(x, z, zn ? 2.2 : 1.9)) continue; const ty = zn === 0 ? (r2 < 0.24 ? 3 : r2 < 0.62 ? 1 : r2 < 0.80 ? 4 : 0) : zn === 5 ? 5 : r2 < 0.40 ? 0 : r2 < 0.64 ? 1 : r2 < 0.70 ? 2 : r2 < 0.86 ? 4 : 3; add(x, z, ty, s * (zn === 1 ? 1.12 : 1)); }
  return new Float32Array(out);
}
