// Jobs for the city worker (city.job('../ui/mapjob.js', name, args)): what the paper map needs, as plain number lists.
import { PLANS } from '../world/landmarks/plans.js';
const HALF = 16384;

// The water's edge as closed rings, by marching squares over the river distance field. -> { p: Float32Array [x, z, ...], n: Uint32Array points per ring }
export function river(C) {
  const n = C.sn, d = C.sdf, k = (2 * HALF) / n, V = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : d[j * n + i]), T = 128; const W = n + 1, next = new Map(); // edge -> [edge, x, z]; edge ids: 2 * cell + 0 (top) or 1 (left)
  const row = new Uint8Array(n + 2), last = new Uint8Array(n + 2); const X = (i) => (i + 0.5) * k - HALF; const lerp = (a, b) => (T - a) / (b - a);
  for (let j = 0; j <= n; j++) { // cell (i, j) has corners (i-1, j-1) (i, j-1) (i-1, j) (i, j)
    if (j < n) { const o = j * n; let any = 0; for (let i = 0; i < n; i++) { const w = d[o + i] > T ? 1 : 0; row[i + 1] = w; any |= w; } row[0] = row[n + 1] = 0; } else row.fill(0);
    for (let i = 0; i <= n; i++) {
      const a = last[i], b = last[i + 1], c = row[i], e = row[i + 1], m = a | (b << 1) | (e << 2) | (c << 3); if (m === 0 || m === 15) continue; const id = j * W + i, top = id * 2, left = id * 2 + 1, bottom = (id + W) * 2, right = (id + 1) * 2 + 1; const va = V(i - 1, j - 1), vb = V(i, j - 1), vc = V(i - 1, j), ve = V(i, j);
      const P = (q) => (q === top ? [X(i - 1) + lerp(va, vb) * k, X(j - 1)] : q === left ? [X(i - 1), X(j - 1) + lerp(va, vc) * k] : q === bottom ? [X(i - 1) + lerp(vc, ve) * k, X(j)] : [X(i), X(j - 1) + lerp(vb, ve) * k]); const S = (p, q) => next.set(p, [q, ...P(p)]);
      // water keeps to the right of the direction of travel
      switch (m) { case 1: S(top, left); break; case 2: S(right, top); break; case 3: S(right, left); break; case 4: S(bottom, right); break; case 5: S(top, left); S(bottom, right); break; case 6: S(bottom, top); break; case 7: S(bottom, left); break; case 8: S(left, bottom); break; case 9: S(top, bottom); break; case 10: S(right, top); S(left, bottom); break; case 11: S(right, bottom); break; case 12: S(left, right); break; case 13: S(top, right); break; case 14: S(left, top); break; }
    }
    last.set(row);
  }
  const p = [], N = []; for (const s of next.keys()) { if (!next.has(s)) continue; let e = s, c = 0; const at = p.length; while (next.has(e)) { const q = next.get(e); next.delete(e); p.push(q[1], q[2]); c++; e = q[0]; } if (c < 5) { p.length = at; continue; } // straight runs lose their inner points
    let w = at + 2; for (let r = at + 2; r < p.length - 2; r += 2) { const ax = p[r] - p[w - 2], az = p[r + 1] - p[w - 1], bx = p[r + 2] - p[r], bz = p[r + 3] - p[r + 1]; if (Math.abs(ax * bz - az * bx) > 1.6 * Math.hypot(ax, az) || Math.hypot(ax, az) > 64) { p[w] = p[r]; p[w + 1] = p[r + 1]; w += 2; } } p[w] = p[p.length - 2]; p[w + 1] = p[p.length - 1]; w += 2; p.length = w; if (w - at < 8) { p.length = at; continue; } N.push((w - at) / 2); }
  return { p: new Float32Array(p), n: new Uint32Array(N) };
}
// Parks, ponds and grounds. -> { t: type per polygon, r: rings per polygon, n: points per ring, p: points }
export function lands(C) { const t = [], r = [], n = [], p = []; for (const q of C.P) { t.push(q.type); r.push(q.rs.length); for (const g of q.rs) { n.push(g.length); for (const [x, z] of g) p.push(x, z); } } return { t: new Uint8Array(t), r: new Uint16Array(r), n: new Uint32Array(n), p: new Float32Array(p) }; }
// Houses of one 512 m tile: how tall, how many corners, the corners in metres of the map.
export function houses(C, { ti }) {
  const a = C.bStart[ti], b = C.bStart[ti + 1], X0 = (ti % 64) * 512 - HALF, Z0 = Math.floor(ti / 64) * 512 - HALF, n = new Uint8Array(b - a), hq = new Uint8Array(b - a), p = new Float32Array((C.vs[b] - C.vs[a]) * 2); let o = 0; for (let i = a; i < b; i++) { n[i - a] = C.nv[i]; hq[i - a] = C.hq[i]; for (let k = C.vs[i]; k < C.vs[i + 1]; k++) { p[o++] = C.vx[k] + X0; p[o++] = C.vz[k] + Z0; } } 
  for (const k in PLANS) PLANS[k].b.forEach((b0, j) => { if (b0 < a || b0 >= b) return; const L = PLANS[k], s = C.vs[b0] - C.vs[a]; L.p[j].forEach((q, i) => { p[(s + i) * 2] = q[0] + L.x; p[(s + i) * 2 + 1] = q[1] + L.z; }); }); // the landmarks that stand on these plans
  
  return { n, hq, p };
}
