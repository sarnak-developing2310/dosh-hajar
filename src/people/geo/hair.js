// Hair: thick shaped locks over a cap that hides the scalp. Units are head heights, like head.js.
// A lock starts on the skull, flows in its own direction, bends towards gravity, never enters the head, and ends in a point.
import { Surf, MAT, V, curve, gauss, lerp, smooth, clamp, rng, grid, sat } from './kit.js';
import { BODIES } from '../rig.js';

const C = [0, 0.575, -0.03], R = [0.337, 0.425, 0.405]; // the skull as an ellipsoid
const D2 = Math.PI / 180;
// az: 0 front, 90 their left, 180 back. el: 90 crown, 0 ear height
const dirOf = (az, el) => { const a = az * D2, e = el * D2; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
export const skull = (az, el, off = 0) => { const d = dirOf(az, el); return [C[0] + d[0] * (R[0] + off), C[1] + d[1] * (R[1] + off), C[2] + d[2] * (R[2] + off)]; };
const field = (p, off) => { const x = (p[0] - C[0]) / (R[0] + off), y = (p[1] - C[1]) / (R[1] + off), z = (p[2] - C[2]) / (R[2] + off); return [Math.hypot(x, y, z), x / (R[0] + off), y / (R[1] + off), z / (R[2] + off)]; };
export const ballN = (p) => V.norm([(p[0] - C[0]) / (R[0] * R[0]), (p[1] - C[1]) / (R[1] * R[1]), (p[2] - C[2]) / (R[2] * R[2])]);

// Path of one lock. o: az, el (root), to: [az, el] it flows towards, len, lift (height above the skull), g gravity, bend (sideways curl), waves, flip (tip turns out), hug (0..1 how closely it follows the skull)
export function lockPath(o) {
  const n = o.n || 11, ds = o.len / (n - 1), lift = o.lift ?? 0.03, hug = o.hug ?? 1; let p = skull(o.az, o.el, lift * Math.max(0.3, (o.root ?? 0.3) * 0.85)); const P = [p], aim = skull(o.to[0], o.to[1], lift); let d = null;
  for (let i = 1; i < n; i++) {
    const t = i / (n - 1), f = field(p, 0), N = V.norm([f[1], f[2], f[3]]), flat = (v) => V.mad(v, N, -V.dot(v, N)); const on = hug * smooth(-0.45, 0.0, N[1]) * smooth(1.02, 0.7, t * (o.free ?? 0.75)); // 1 while lying on the head
    const to = V.norm(flat(V.sub(aim, p))), steer = d ? 0.5 * smooth(0.75, 0.2, t) : 1; let e = V.add(V.mul(d || to, 1), V.mul(to, steer)); e = V.add(e, V.mul([0, -1, 0], (o.g ?? 0.5) * (0.15 + 1.1 * t) * (0.35 + 0.9 * (1 - on)))); e = V.norm(e);
    const side = V.norm(V.cross(e, N)); e = V.norm(V.mad(e, side, (o.bend || 0) * 0.55 * Math.sin((0.15 + t) * Math.PI * (o.waves || 1)))); if (o.flip) e = V.norm(V.mad(e, N, o.flip * 0.7 * smooth(0.5, 1, t)));
    d = V.norm(V.mix(e, V.norm(flat(e)), on)); let q = V.mad(p, d, ds); const rt = o.root ?? 0.45, away = lift * (rt + (1.2 - rt) * Math.sin(Math.min(t * 1.25, 1) * Math.PI * 0.62)) * (1 - (o.sink ?? 0.2) * t); const h = field(q, away), k = [h[1], h[2], h[3]], kl = V.len(k), gap = (h[0] - 1) / kl; // signed distance to the shell the hair lies on
    q = V.mad(q, V.mul(k, 1 / kl), -(gap < 0 ? gap : gap * on)); p = q; P.push(p); }
  return P;
}
// Path drawn by hand: root (az, el) on the skull, then points [x, y, extra] seen from the front (extra = more distance from the face).
// Below the temples the hair hangs straight down instead of following the head inwards. o.back mirrors the drawing to the back of the head.
export function lockThrough(o) {
  const n = o.n || 12, lift = o.lift ?? 0.05, S = o.back ? -1 : 1; const shell = (x, y, e = 0) => { const off = lift + e, qy = Math.max(0, (y - C[1]) / (R[1] + off)), qx = clamp(x / (R[0] + off), -0.985, 0.985), k = Math.sqrt(Math.max(0.03, 1 - qx * qx - qy * qy)); return [x, y, C[2] + S * k * (R[2] + off)]; };
  const r = skull(o.az, o.el, lift * (o.root ?? 0.8)), K = [r, ...o.pts.map((q, i) => (q.length === 4 ? q.slice(0, 3) : shell(q[0], q[1], (q[2] ?? 0) - lift * 0.62 * smooth(0.2, 1, (i + 1) / o.pts.length))))]; const P = []; const m = K.length - 1;
  for (let i = 0; i < n; i++) { const f = (i / (n - 1)) * m, j = Math.min(m - 1, Math.floor(f)), t = f - j, a = K[Math.max(0, j - 1)], b = K[j], c = K[j + 1], d = K[Math.min(m, j + 2)]; P.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  return P;
}
// Solid lock along a path: a flattened leaf with a soft ridge. w width, th thickness, both in head heights
export function lock(s, P, o, xf, lod = 2) {
  const n = P.length, w = o.w, th = o.th ?? w * 0.32, prof = o.prof || ((t) => (0.62 + 0.38 * Math.sin(Math.min(t * 2.4, 1) * Math.PI * 0.5)) * Math.pow(1 - Math.pow(t, o.point ?? 2.6), 0.8)); const base = s.count, K = lod === 2 ? 8 : 5; const id = o.id ?? 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), T = V.norm(V.sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); let O = o.from ? V.norm(V.sub(P[i], o.from)) : ballN(P[i]); if (o.out) O = V.norm(V.add(O, o.out)); O = V.norm(V.mad(O, T, -V.dot(O, T))); let S = V.cross(T, O); const tw = (o.twist || 0) * t; if (tw) { const c = Math.cos(tw), q = Math.sin(tw), O2 = V.add(V.mul(O, c), V.mul(S, q)); S = V.sub(V.mul(S, c), V.mul(O, q)); O = O2; }
    const W = Math.max(w * prof(t), 0.0004), H = Math.max(th * prof(t), 0.0004), bn = o.from ? O : ballN(P[i]);
    for (let k = 0; k < K; k++) {
      // section: 0 = one edge, half way = other edge; outside is a rounded ridge, inside nearly flat
      const a = (k / K) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), yy = y > 0 ? Math.pow(y, 0.9) : y * 0.45; const p = V.add(V.mad(P[i], S, x * W * 0.5), V.mul(O, yy * H)); const gn = V.norm(V.add(V.mul(S, x * H * 1.6), V.mul(O, (y > 0 ? y : y * 0.8) * W * 0.5)));
      const n1 = V.norm(V.mix(gn, bn, o.soft ?? 0.66)); const [q, w8] = xf(p, t, o); s.v(q, n1, [x * W * 0.5, t * (o.len || 1)], w8, [MAT.HAIR, 0, (o.shade ?? 1) * lerp(0.93, 1, smooth(0, 0.3, t)) * (y < -0.2 ? 0.72 : 1), Math.round(id * 255) & 255], (o.line ?? 1) * lerp(0.9, 0.5, t), gn);
    }
    if (i) for (let k = 0; k < K; k++) { const a = base + (i - 1) * K + k, b = base + (i - 1) * K + ((k + 1) % K), c = b + K, d = a + K; s.I.push(a, d, c, a, c, b); }
  }
}

// height of the hairline round the head, by azimuth
const LINE = curve([[0, 0.835], [25, 0.84], [45, 0.8], [60, 0.69], [72, 0.52], [82, 0.45], [96, 0.52], [112, 0.43], [130, 0.29], [150, 0.22], [180, 0.2]]);
export function cap(s, xf, o = {}, lod = 2) {
  const nu = [12, 24, 40][lod], nv = [4, 7, 12][lod], off = o.off ?? 0.022, line = o.line || LINE;
  const G = grid(nu, nv, (i, j) => { const az = (i / nu) * 360, a = az > 180 ? 360 - az : az, y = line(a) + (o.drop || 0); const E = (h) => Math.asin(clamp((h - C[1]) / (R[1] + off), -0.95, 0.95)) / D2, e0 = o.band ? E(o.band(az)) : 90, e1 = Math.min(e0, E(y)), t = j / nv, el = lerp(e0, e1, t); const p = skull(az, el, off * (1 - 0.55 * smooth(0.75, 1, t)) + (o.bump ? o.bump(az, el) : 0)); const [q, w] = xf(p, 0, {}); return { p: q, n: ballN(p), u: [az / 60, t * 0.5], w, m: [MAT.HAIR, 0, 0.9, 40], l: t > 0.9 ? 0.4 : 0.8, n0: [0, 1, 0] }; }, { wrap: true, flip: true }); s.add(G);
}

// Rows of locks: a compact way to say "from here to there, this many, this long"
export function row(list, o) { const r = rng(o.seed || 1), j = o.jit ?? 0.5; for (let i = 0; i < o.n; i++) { const t = o.n > 1 ? i / (o.n - 1) : 0.5, v = (a) => (Array.isArray(a) ? (a.length === 3 ? (t < 0.5 ? lerp(a[0], a[1], t * 2) : lerp(a[1], a[2], t * 2 - 1)) : lerp(a[0], a[1], t)) : a), k = () => (r() - 0.5) * 2 * j; const step = Math.abs((v(o.az) - (Array.isArray(o.az) ? o.az[0] : o.az)) / Math.max(1, i)) || 0; list.push({ az: v(o.az) + k() * 5, el: v(o.el) + k() * 4, to: [v(o.ta) + k() * 7, v(o.te) + k() * 5], len: v(o.len) * (1 + k() * 0.16), w: v(o.w) * (1 + k() * 0.22), th: o.th ? v(o.th) : undefined, lift: (v(o.lift) ?? 0.03) * (1 + k() * 0.3), g: v(o.g ?? 0.5), bend: (v(o.bend ?? 0)) + k() * (o.wild ?? 0.25), flip: v(o.flip ?? 0) * (1 + k() * 0.5), shade: o.shade, sink: o.sink, soft: o.soft, twist: k() * (o.tw ?? 0.3), id: r(), point: o.point, prof: o.prof, root: o.root, sec: o.sec, waves: o.waves, lodMin: r() < (o.keep ?? 0.6) ? 1 : 2 }); } return list; }
