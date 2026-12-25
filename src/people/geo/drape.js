// Things that lie on finished clothes: straps, belts, sashes. The clothes made so far (a Surf) are cut with a plane; the band follows
// the convex outline of the cut, just as a tight strap does, so it never sinks into a fold or a collar.
import { V, lerp, smooth, mixW, clamp } from './kit.js';
import { B } from '../rig.js';
import { trunkW } from './body.js';

const TR = new Set(['hips', 'spine', 'chest', 'clavL', 'clavR', 'skF', 'skB', 'skL', 'skR', 'thighL', 'thighR', 'tailL', 'tailR', 'tailB'].map((n) => B[n]));
// Clothes triangles of a Surf (skin of the trunk included), kept until more is added to it
function body(surf) {
  if (surf.cutN === surf.count) return surf.cutT; const ok = new Uint8Array(surf.count), T = []; for (let i = 0; i < surf.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (TR.has(surf.J[i * 4 + k])) w += surf.W[i * 4 + k]; const m = surf.M[i * 4]; ok[i] = w > 130 && m !== 1 && m !== 2 ? 1 : 0; }
  for (let t = 0; t < surf.I.length; t += 3) for (let k = 0; k < 3; k++) { const a = surf.I[t + k], b = surf.I[t + ((k + 1) % 3)]; if (a < b && ok[a] && ok[b]) T.push(a, b); } surf.cutN = surf.count; return (surf.cutT = T);
}
// Points where the plane (through o, normal n) meets the clothes, as [a, b] along u and v
export function cut(surf, o, n, u, v, keep) {
  const out = [], P = surf.P, T = body(surf), od = V.dot(o, n), ou = V.dot(o, u), ov = V.dot(o, v);
  for (let t = 0; t < T.length; t += 2) { const a = T[t] * 3, b = T[t + 1] * 3, sa = P[a] * n[0] + P[a + 1] * n[1] + P[a + 2] * n[2] - od, sb = P[b] * n[0] + P[b + 1] * n[1] + P[b + 2] * n[2] - od; if (sa * sb > 0) continue; const f = sa / (sa - sb || 1e-9), x = P[a] + (P[b] - P[a]) * f, y = P[a + 1] + (P[b + 1] - P[a + 1]) * f, z = P[a + 2] + (P[b + 2] - P[a + 2]) * f; if (keep && !keep(x, y, z)) continue; out.push([x * u[0] + y * u[1] + z * u[2] - ou, x * v[0] + y * v[1] + z * v[2] - ov]); } return out;
}
// Convex hull, counter-clockwise in (a, b)
export function hull(pts) {
  const p = pts.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const half = (q) => { const h = []; for (const x of q) { while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())];
}
// Evenly spaced points along a polyline, rounded once so that corners of the hull do not show
export function even(pts, n, closed) {
  let q = pts; for (let r = 0; r < 2; r++) { const o = []; for (let i = 0; i < q.length - (closed ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; if (!closed && i === 0) o.push(a); o.push(a.map((v, k) => v * 0.75 + b[k] * 0.25), a.map((v, k) => v * 0.25 + b[k] * 0.75)); if (!closed && i === q.length - 2) o.push(b); } q = o; }
  if (closed) q = [...q, q[0]]; const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(...q[i].map((v, k) => v - q[i - 1][k]))); const T = L[L.length - 1], out = []; let j = 0; const m = closed ? n : n - 1; for (let i = 0; i < n; i++) { const t = (T * i) / m; while (j < L.length - 2 && L[j + 1] < t) j++; const f = (t - L[j]) / (L[j + 1] - L[j] || 1); out.push(q[j].map((v, k) => lerp(v, q[j + 1][k], clamp(f, 0, 1)))); } return out;
}
// Half width of the clothes at height y on side s (+1 left)
export function hipSide(surf, y, s, fall = 0.17) { let m = 0; for (const [a] of cut(surf, [0, y, 0], [0, 1, 0], [s, 0, 0], [0, 0, 1])) m = Math.max(m, a); return m || fall; }

// Ribbon along a path of [x, y, z]; out(p, i) gives its outward side, w(p, i) the bones. Returns nothing, writes quads into the cage.
export function ribbon(c, path, o) {
  const n = path.length, wd = o.width / 2, th = o.thick ?? 0.0035; let prev = null, len = 0, pv = 0; const rings = [];
  path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], d = path[Math.min(n - 1, i + 1)]; let t = V.norm(V.sub(o.closed && i === 0 ? path[1] : d, o.closed && i === n - 1 ? path[n - 2] : a)); let q = o.out(p, i); q = V.norm(V.mad(q, t, -V.dot(q, t))); const s = V.cross(t, q); if (i) len += V.len(V.sub(p, path[i - 1])); const k = o.taper ? o.taper(i / (n - 1)) : 1; const at = (x, h) => V.add(V.mad(p, s, x * wd * k), V.mul(q, h)); const R = c.ring([at(-1, 0), at(-0.7, th), at(0.7, th), at(1, 0)], o.w(p, i), { l: o.line ?? 0.8 }); rings.push(R); if (prev) c.bridge(prev, R, pv, len, { open: true, mat: o.mat, u: (j) => (j / 3) * o.width }); prev = R; pv = len; });
  return rings;
}
// A strap over the shoulder on side -s down to the hip on side s. Returns the two ends.
export function strap(x, s, o = {}) {
  const { b, k, body } = x, W = trunkW(b); void body; const hy = o.hy, hx = o.hx, sh = [-s * (o.sx ?? 0.1) * k, b.shY + 0.03 * k, 0], H = [hx, hy, 0], v = V.norm(V.sub(sh, H)), n = V.norm(V.cross([0, 0, 1], v)), u = [0, 0, 1]; const pts = [-1, 0, 1].flatMap((q) => cut(x.s, V.mad(H, n, q * (o.width ?? 0.04) * 0.5 * k), n, u, v, (px, py) => py > hy - 0.03 * k && py < b.shY + 0.075 * k)); const top = V.len(V.sub(sh, H)); let h = hull(pts.filter((p) => p[1] > 0.02 * k)); if (h.length < 4) h = [[0.13, 0], [0.12, top * 0.6], [0.05, top], [-0.05, top], [-0.12, top * 0.6], [-0.12, 0]].map((p) => [p[0] * k, p[1]]);
  // front end, up the front, over the shoulder, down the back
  const e = o.off ?? 0.004, c0 = [(Math.max(...h.map((p) => p[0])) + Math.min(...h.map((p) => p[0]))) / 2, top * 0.5]; let i0 = 0, best = -1e9; h.forEach((p, i) => { const f = p[0] - p[1] * 3; if (f > best) { best = f; i0 = i; } }); const seq = [...h.slice(i0), ...h.slice(0, i0)]; let i1 = 0; best = -1e9; seq.forEach((p, i) => { const f = -p[0] - p[1] * 3; if (f > best) { best = f; i1 = i; } }); const run = seq.slice(0, i1 + 1).map((p) => { const d = [p[0] - c0[0], p[1] - c0[1]], l = Math.hypot(...d) || 1; return [p[0] + (d[0] / l) * e, p[1] + (d[1] / l) * e]; });
  const ends = o.ends || [[0.045 * k, 0], [-0.055 * k, 0]]; const path = even([ends[0], ...run, ends[1]], o.n || 24).map((p) => V.add(V.add(H, V.mul(u, p[0])), V.mul(v, p[1])));
  const sideName = s > 0 ? 'R' : 'L', cen = V.add(H, V.mul(v, top * 0.45)); x.cage((c) => ribbon(c, path, { width: (o.width ?? 0.04) * k, thick: (o.thick ?? 0.0035) * k, mat: o.mat, closed: false, out: (p) => { const d = V.sub(p, cen); return [d[0] * 0.25 + (p[1] > b.shY - 0.02 ? 0 : 0), Math.max(0, d[1]) * smooth(b.shY - 0.1 * k, b.shY + 0.03 * k, p[1]) * 4, d[2] * 2]; }, w: (p, i) => { const f = Math.min(i, path.length - 1 - i) / (path.length / 2), t = smooth(b.shY - 0.05 * k, b.shY + 0.02 * k, p[1]); const w = mixW(W(p[1]), { chest: 0.55, ['clav' + sideName]: 0.45 }, t); return o.bag === false ? w : mixW({ bag: 1 }, w, smooth(0, 0.3, f)); } }), Math.min(x.lod, 1));
  return path;
}
// A closed belt or band round the body at height y (tilt: rise from front to back). Follows the clothes.
export function belt(x, y, o = {}) {
  const { b, k } = x, W = trunkW(b), tilt = o.tilt || 0, v = V.norm([0, -tilt, 1]), n = V.norm(V.cross(v, [1, 0, 0])), h = hull(cut(x.s, [0, y, 0], n, [1, 0, 0], v)); if (h.length < 4) return null; const e = o.off ?? 0.003, path = even(h.map((p) => { const l = Math.hypot(...p) || 1; return [p[0] + (p[0] / l) * e, p[1] + (p[1] / l) * e]; }), o.n || 20, true); const P = [...path, path[0]].reverse().map((p) => V.add([0, y, 0], V.add([p[0], 0, 0], V.mul(v, p[1])))); x.cage((c) => ribbon(c, P, { width: (o.width ?? 0.032) * k, thick: (o.thick ?? 0.003) * k, closed: true, mat: o.mat, out: (p) => [p[0], 0, p[2]], w: o.w || ((p) => W(p[1])) }), Math.min(1, x.lod)); return P;
}

// Height of the clothes on top of the shoulder at x (z about the middle of the arm)
export function shoulderTop(x, sx) { let m = 0; for (const [z, y] of cut(x.s, [sx, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0])) if (Math.abs(z + 0.02) < 0.04 && y > m) m = y; return m || x.b.shY + 0.02; }
// The line a taut cloth takes over the clothes from P up to Q ([x, y, z?]); side +1 over the front, -1 over the back. hang: a loose lower end falls straight down
export function chain(x, P, Q, side, off, n, o = {}) {
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), v = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L, 0], u = [0, 0, 1], nr = V.cross(u, v); const C = cut(x.s, [P[0], P[1], 0], nr, u, v).filter((p) => p[1] > -0.02 && p[1] < L + 0.012).map((p) => [p[1], p[0] * side]).sort((a, b) => a[0] - b[0]);
  const near = C.filter((p) => p[0] < 0.035).reduce((m, p) => Math.max(m, p[1]), -9), all = C.reduce((m, p) => Math.max(m, p[1]), -9); const z0 = P[2] !== undefined ? P[2] * side : o.hang ? lerp(near > -9 ? near : all, all, o.hang) : near > -9 ? near : 0.1; const pts = [[0, z0], ...C.filter((p) => p[0] > 0.004 && p[0] < L - 0.004), [L, (Q[2] ?? -0.014) * side]]; const h = [];
  for (const p of pts) { while (h.length >= 2) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; } h.push(p); }
  const e = even(h, n); return e.map((p, i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; const f = off + (o.rise ?? 0) * smooth(0.55, 0.95, p[0] / L), s = p[0] - (ty / l) * f, z = (p[1] + (tx / l) * f) * side; return [P[0] + v[0] * s, P[1] + v[1] * s, z]; });
}
// Thin double-sided cloth from a net of points G[i][j] (i across, j along). uv(i, j), w(p, i, j), out: a point inside the body to look away from
export function sheet(c, G, o) {
  const ni = G.length, nj = G[0].length, th = o.th ?? 0.004, at = (i, j) => G[Math.max(0, Math.min(ni - 1, i))][Math.max(0, Math.min(nj - 1, j))]; const N = G.map((R, i) => R.map((_, j) => V.norm(V.cross(V.sub(at(i, j + 1), at(i, j - 1)), V.sub(at(i + 1, j), at(i - 1, j)))))); let vote = 0; for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const p = G[i][j], q = o.out ? o.out(p) : [p[0], 0, p[2]]; vote += V.dot(N[i][j], V.norm(q)); } const f = vote < 0 ? -1 : 1;
  const mk = (d, ao) => G.map((R, i) => R.map((p, j) => c.v(V.mad(p, N[i][j], d * f), o.w(p, i, j), { ao: ao * (o.ao ? o.ao(i, j) : 1), l: o.line ? o.line(i, j) : 0.8 }))); const A = mk(th * 0.5, 1), B2 = o.single ? null : mk(-th * 0.5, 0.75);
  const quad = (S, i, j, rev) => { const q = [S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j]], t = [o.uv(i, j), o.uv(i, j + 1), o.uv(i + 1, j + 1), o.uv(i + 1, j)]; if (rev) { q.reverse(); t.reverse(); } c.quad(...q, t, o.mat); }; for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { quad(A, i, j, f < 0); if (B2) quad(B2, i, j, f > 0); }
  if (B2) { const rim = (a, b, a2, b2, t) => { const q = [a, b, b2, a2]; if (f > 0) q.reverse(); c.quad(...q, [t, t, t, t], o.mat); }; for (let j = 0; j < nj - 1; j++) { rim(A[0][j], A[0][j + 1], B2[0][j], B2[0][j + 1], o.uv(0, j)); rim(A[ni - 1][j + 1], A[ni - 1][j], B2[ni - 1][j + 1], B2[ni - 1][j], o.uv(ni - 1, j)); } for (let i = 0; i < ni - 1; i++) { rim(A[i + 1][0], A[i][0], B2[i + 1][0], B2[i][0], o.uv(i, 0)); rim(A[i][nj - 1], A[i + 1][nj - 1], B2[i][nj - 1], B2[i + 1][nj - 1], o.uv(i, nj - 1)); } }
  return A;
}

// The clothed trunk as a map radius(angle, height), for cloth that winds round the body. Angle 0 is the front, positive towards their left.
const NA = 96, NY = 72;
export function round(x, o = {}) {
  const { b, k } = x, P = x.s.P, T = body(x.s), ya = b.hipY - (o.low ?? 0.16) * k, yb = b.shY + 0.02 * k, z0 = -0.006 * k, R = new Float32Array(NA * NY), da = NA / (Math.PI * 2), dy = (NY - 1) / (yb - ya);
  for (let t = 0; t < T.length; t += 2) { const p = T[t] * 3, q = T[t + 1] * 3; if ((P[p + 1] < ya && P[q + 1] < ya) || (P[p + 1] > yb && P[q + 1] > yb)) continue; const L = Math.hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2]), n = Math.max(1, Math.ceil(L / 0.007)); for (let i = 0; i <= n; i++) { const f = i / n, X = lerp(P[p], P[q], f), y = lerp(P[p + 1], P[q + 1], f), Z = lerp(P[p + 2], P[q + 2], f) - z0, j = Math.round((y - ya) * dy); if (j < 0 || j >= NY) continue; const a = ((Math.floor(Math.atan2(X, Z) * da + 0.5) % NA) + NA) % NA, r = Math.hypot(X, Z), c = j * NA + a; if (r > R[c]) R[c] = r; } }
  for (let pass = 0; pass < 12; pass++) { let left = 0; const O = R.slice(); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) if (!O[j * NA + a]) { let s = 0, n = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = j + v; if (q < 0 || q >= NY) continue; const r = O[q * NA + ((a + u + NA) % NA)]; if (r) { s += r; n++; } } if (n) R[j * NA + a] = s / n; else left++; } if (!left) break; }
  // bridge from thigh to thigh and over small holes: every direction also sees its neighbours
  if (o.span) { const O = R.slice(), w = Math.round((o.span / 360) * NA); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) { let m = O[j * NA + a]; for (let d = 1; d <= w; d++) { const c = Math.cos((d / NA) * Math.PI * 2); m = Math.max(m, O[j * NA + ((a + d) % NA)] * c, O[j * NA + ((a - d + NA) % NA)] * c); } R[j * NA + a] = m; } }
  const get = (a, y) => { const f = ((((a * da) % NA) + NA) % NA), g = clamp((y - ya) * dy, 0, NY - 1.001), i = Math.floor(f), j = Math.floor(g), u = f - i, v = g - j, q = (r, c) => R[r * NA + (c % NA)] || 0.12 * k; return lerp(lerp(q(j, i), q(j, i + 1), u), lerp(q(j + 1, i), q(j + 1, i + 1), u), v); };
  return { get, z0, ya, yb, at: (a, y, e = 0) => { const r = get(a, y) + e; return [Math.sin(a) * r, y, z0 + Math.cos(a) * r]; } };
}
// A thread laid round the body: path [[angle, y], ...] with n points; it spans hollows instead of sinking into them
export function wind(M, path, n, off) {
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) * 0.13, path[i][1] - path[i - 1][1])); const at = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [lerp(path[i - 1][0], path[i][0], f), lerp(path[i - 1][1], path[i][1], f)]; }; const T = L[L.length - 1], m = 40, pts = []; for (let i = 0; i <= m; i++) { const s = (T * i) / m, [a, y] = at(s); pts.push([s, M.get(a, y)]); }
  const h = []; for (const p of pts) { while (h.length >= 2) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; } h.push(p); }
  const out = []; for (let i = 0; i < n; i++) { const s = (T * i) / (n - 1); let j = 1; while (j < h.length - 1 && h[j][0] < s) j++; const f = (s - h[j - 1][0]) / (h[j][0] - h[j - 1][0] || 1), r = lerp(h[j - 1][1], h[j][1], clamp(f, 0, 1)) + (typeof off === 'function' ? off(i / (n - 1)) : off), [a, y] = at(s); out.push([Math.sin(a) * r, y, M.z0 + Math.cos(a) * r]); } return out;
}

// Moves the points of a new garment (a Surf) out of whatever is worn underneath. M: round(x) taken before the garment was added
export function press(q, M, gap) { for (let i = 0; i < q.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (TR.has(q.J[i * 4 + k])) w += q.W[i * 4 + k]; if (w < 140) continue; const o = i * 3, y = q.P[o + 1]; if (y < M.ya || y > M.yb) continue; const x = q.P[o], z = q.P[o + 2] - M.z0, r = Math.hypot(x, z) || 1e-3, R = M.get(Math.atan2(x, z), y) + gap; if (r < R && r > R * 0.6) { const f = R / r; q.P[o] = x * f; q.P[o + 2] = M.z0 + z * f; } } return q; }
