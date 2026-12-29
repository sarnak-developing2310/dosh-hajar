// Mesh builder for street blocks: core Mesh plus the eight extra bytes shader.js reads, and a few flat-shape helpers.
import { Mesh } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { PAT } from './shader_ids.js';
export { M, PAT };

export class SMesh extends Mesh {
  constructor() { super(); this.x = []; this.grp = 0; this.e = [0, 0, 0, 0]; this.s = [0, 0, 0, 0]; }
  // o adds: pat (PAT), rand 0..255, wear 0..255 (height inside a pattern), win 1..255 (a window that lights up at night)
  mat(layer, color, o = {}) { if (!o.grain && (layer === M.PLASTER || layer === M.CONCRETE)) { layer = M.PAINT; o = { ...o, r: (o.r ?? 1) * 1.7 }; } /* small trims stay flat and clean; only broad walls carry plaster grain */ super.mat(layer, color, o); this.e = [this.grp, o.rand | 0, o.pat | 0, o.wear | 0]; if (o.win) { this.mt[2] = 128 + Math.round((o.e ?? 0.5) * 127); this.mt[3] = o.win; } return this; }
  v(...a) { const k = super.v(...a), e = this.e, s = this.s; this.x.push(e[0], e[1], e[2], e[3], s[0], s[1], s[2], s[3]); return k; }
  // rectangle in the XY plane facing +Z; ao = [bottom, top]
  q(x0, x1, y0, y1, z, ao) { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return this; return this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ao ? [ao[0], ao[0], ao[1], ao[1]] : undefined); }
  // the same, remembering the height inside the piece for patterns that need it (book tops)
  qp(x0, x1, y0, y1, z) { const k = this.count; this.q(x0, x1, y0, y1, z); this.x[(k + 2) * 8 + 3] = this.x[(k + 3) * 8 + 3] = 255; return this; }
  // horizontal rectangle, facing up
  top(x0, x1, z0, z1, y, ao) { return this.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], ao); }
  world(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  yaw(a = 0) { const m = this.m, s = Math.sin(a), c = Math.cos(a); return Math.atan2(m[0] * s + m[6] * c, m[2] * s + m[8] * c); } // world yaw of a local one
  pack() { // 32-byte vertices
    const d = this.build(), n = d.verts, src = new Uint32Array(d.vb), out = new Uint32Array(n * 8), ex = new Uint32Array(new Uint8Array(this.x).buffer);
    for (let k = 0; k < n; k++) { for (let j = 0; j < 6; j++) out[k * 8 + j] = src[k * 6 + j]; out[k * 8 + 6] = ex[k * 2]; out[k * 8 + 7] = ex[k * 2 + 1]; }
    return { vb: out.buffer, ib: d.ib, n: d.n, verts: n, min: d.min, max: d.max, cells: cells(new Float32Array(out.buffer), 8, d.ib, 12) };
  }
}
// puts the triangles in order of the squares of `s` metres they lie in; list of [first, count, box] for drawing only the squares in view
export function cells(P, st, ib, s) {
  const M = new Map(), nt = ib.length / 3, at = new Int32Array(nt); for (let t = 0; t < nt; t++) { const a = ib[t * 3] * st, b = ib[t * 3 + 1] * st, c = ib[t * 3 + 2] * st, k = (Math.floor((P[a] + P[b] + P[c]) / 3 / s) + 64) * 256 + Math.floor((P[a + 2] + P[b + 2] + P[c + 2]) / 3 / s) + 64; let m = M.get(k); if (!m) M.set(k, (m = { k, n: 0, o: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] })); m.n++; at[t] = k; for (const v of [a, b, c]) for (let q = 0; q < 3; q++) { const w = P[v + q]; if (w < m.b[q]) m.b[q] = w; if (w > m.b[q + 3]) m.b[q + 3] = w; } }
  const L = [...M.values()].sort((a, b) => a.k - b.k), src = ib.slice(), out = new Float32Array(L.length * 8); let o = 0; L.forEach((m, i) => { m.o = o; out[i * 8] = o * 3; out[i * 8 + 1] = m.n * 3; out.set(m.b, i * 8 + 2); o += m.n; }); for (let t = 0; t < nt; t++) { const m = M.get(at[t]), q = m.o++ * 3; ib[q] = src[t * 3]; ib[q + 1] = src[t * 3 + 1]; ib[q + 2] = src[t * 3 + 2]; } return out;
}
export const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
export const CLOTH = [0xD8432F, 0xF2B233, 0x2F6FB5, 0xF6EFE0, 0x3E9B6B, 0xE58AA0, 0x7A3F8C, 0xF08A3C, 0x9CC9DD, 0xC22F55];
// a sagging sheet or awning: from the wall edge down to the front edge, with a hanging lip
export function awning(m, x0, x1, y, z0, z1, drop, col, o = {}) { m.mat(M.PAINT, col, { r: 1.4, ...o }); const n = o.n || 3; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, s = (u) => 0.10 * Math.sin(Math.PI * ((u - x0) / (x1 - x0) * n % 1 || 0)); const zm = (z0 + z1) / 2, ym = y - drop * 0.5 - (o.sag ?? 0.06); m.poly([[a, ym, zm], [b, ym, zm], [b, y, z0], [a, y, z0]]); m.poly([[a, y - drop, z1], [b, y - drop, z1], [b, ym, zm], [a, ym, zm]]); m.poly([[a, y - drop - 0.16 - s(a + 0.01), z1 + 0.01], [b, y - drop - 0.16 - s(b - 0.01), z1 + 0.01], [b, y - drop, z1], [a, y - drop, z1]]); } }
export const leaves = (m, x, y, z, r, n, R, col = 0x4F8F45) => { m.mat(M.FABRIC, col, { r: 0.8 }); for (let k = 0; k < n; k++) { const a = R() * 6.28, e = 0.2 + R() * 1.1, l = r * (0.6 + R() * 0.6), dx = Math.cos(a) * Math.cos(e) * l, dz = Math.sin(a) * Math.cos(e) * l, dy = Math.sin(e) * l, w = l * 0.28; m.poly([[x, y, z], [x + dx * 0.5 - Math.sin(a) * w, y + dy * 0.6, z + dz * 0.5 + Math.cos(a) * w], [x + dx, y + dy * 0.8, z + dz], [x + dx * 0.5 + Math.sin(a) * w, y + dy * 0.6, z + dz * 0.5 - Math.cos(a) * w]], [0.6, 0.85, 1, 0.85]); } };
export const pot = (m, x, y, z, r, R) => { m.mat(M.TERRACOTTA, 0xC86B45); m.cyl(x, y, z, r * 0.7, r, r * 1.5, 6, { open: 1 }); leaves(m, x, y + r * 1.4, z, r * 2.6, 7, R, pick([0x4F8F45, 0x6DA548, 0x3F7F58], R())); };
export const garland = (m, x0, x1, y, z, sag, col, n = 6) => { m.mat(M.FABRIC, col, { e: 0.12 }); let p = null; for (let k = 0; k <= n; k++) { const t = k / n, c = [x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z]; if (p) m.beam(p, c, 0.055, 0.055); p = c; } };
export const ball = (m, x, y, z, r) => m.sphere(x, y, z, r, 5, 3);
