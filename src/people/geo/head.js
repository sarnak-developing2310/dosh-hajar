// Heads: a loft of horizontal contours. All curves are in head heights (chin 0, crown 1, front +z), so the numbers read like a drawing.
import { Surf, MAT, V, curve, gauss, lerp, smooth, clamp, grid, mixW } from './kit.js';
import { BODIES } from '../rig.js';

// Base curves, a young man's face. Keys are [height, value].
const BASE = {
  // half width seen from the front
  w: [[0, 0.006], [0.004, 0.036], [0.014, 0.062], [0.034, 0.092], [0.068, 0.13], [0.11, 0.17], [0.16, 0.213], [0.22, 0.254], [0.28, 0.287], [0.34, 0.309], [0.4, 0.322], [0.47, 0.33], [0.56, 0.337], [0.66, 0.335], [0.75, 0.319], [0.85, 0.272], [0.92, 0.21], [0.96, 0.152], [0.985, 0.093], [0.997, 0.042], [1, 0.012]],
  // where the contour is widest
  zw: [[0, 0.27], [0.035, 0.2], [0.07, 0.14], [0.11, 0.085], [0.16, 0.035], [0.22, 0.0], [0.34, -0.02], [0.47, -0.03], [0.66, -0.045], [0.85, -0.05], [1, -0.055]],
  // profile: front and back
  zf: [[0, 0.272], [0.012, 0.316], [0.035, 0.346], [0.07, 0.358], [0.13, 0.357], [0.2, 0.372], [0.27, 0.377], [0.34, 0.38], [0.42, 0.377], [0.5, 0.372], [0.57, 0.382], [0.66, 0.381], [0.75, 0.357], [0.85, 0.292], [0.92, 0.204], [0.96, 0.131], [0.985, 0.059], [0.997, -0.005], [1, -0.04]],
  zb: [[0, 0.2], [0.035, 0.115], [0.07, 0.035], [0.11, -0.045], [0.16, -0.125], [0.22, -0.21], [0.28, -0.28], [0.34, -0.335], [0.4, -0.375], [0.47, -0.405], [0.56, -0.425], [0.66, -0.43], [0.75, -0.415], [0.85, -0.358], [0.92, -0.283], [0.96, -0.22], [0.985, -0.16], [0.997, -0.105], [1, -0.07]],
  // squareness of the front of the contour (2 = ellipse)
  n: [[0, 2], [0.07, 1.96], [0.16, 2.0], [0.22, 2.1], [0.34, 2.32], [0.47, 2.5], [0.57, 2.5], [0.75, 2.25], [0.9, 2.05], [1, 2]],
};
const NOSE = { z: [[0.23, 0], [0.247, 0.008], [0.262, 0.028], [0.28, 0.046], [0.297, 0.05], [0.33, 0.038], [0.38, 0.021], [0.44, 0.008], [0.5, 0]], s: [[0.23, 0.032], [0.3, 0.027], [0.4, 0.021], [0.52, 0.018]] };

// Face shapes. Everything is a small push on the base curves: { jaw, cheek, chin, nose, noseW, socket, brow, lips, len, wide, age, neck }
export const FACES = {
  youth: {}, lad: { jaw: 0.012, chin: 0.004, brow: 0.004, nose: 1.05 }, man: { jaw: 0.02, chin: 0.006, brow: 0.008, nose: 1.15, noseW: 1.15, neck: 1.06 }, stout: { jaw: 0.045, cheek: 0.02, chin: -0.004, nose: 1.1, noseW: 1.25, wide: 0.02, under: 0.05, neck: 1.22 },
  oldman: { jaw: 0.012, cheek: -0.016, chin: 0.008, brow: 0.01, nose: 1.3, noseW: 1.15, age: 1, neck: 0.94 }, girl: { jaw: -0.008, cheek: 0.008, chin: -0.006, nose: 0.8, noseW: 0.86, brow: -0.006, neck: 0.86 }, woman: { jaw: 0.004, cheek: 0.012, nose: 0.9, noseW: 0.95, brow: -0.005, neck: 0.9 },
  matron: { jaw: 0.024, cheek: 0.024, chin: -0.006, nose: 0.95, noseW: 1.1, brow: -0.005, wide: 0.012, under: 0.03, neck: 1.02 }, oldwoman: { jaw: 0.014, cheek: -0.006, nose: 1.1, noseW: 1.05, age: 1, neck: 0.88 }, child: { jaw: 0.012, cheek: 0.028, chin: -0.012, nose: 0.62, noseW: 0.85, brow: -0.008, wide: 0.012, neck: 0.8 },
};

export function headShape(f = {}) {
  const c = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, curve(v)])), nz = curve(NOSE.z), ns = curve(NOSE.s); const g = (k, d = 0) => f[k] ?? d;
  // one half contour at height y: a(0..1) from the front midline to the back midline -> x, z before sculpting
  const w = (y) => c.w(y) + g('jaw') * gauss(y - 0.14, 0.085) + g('wide') * smooth(0.02, 0.4, y) * smooth(1.0, 0.8, y); const contour = (y, a) => { const p = a * Math.PI, W = w(y), zw = c.zw(y), s = Math.sin(p), k = Math.cos(p); if (k >= 0) { const e = 2 / c.n(y); return [W * Math.pow(s, e), zw + (c.zf(y) - zw) * Math.pow(k, e)]; } return [W * s, zw + (zw - c.zb(y)) * k]; };
  // the same contour by arc length; returns point and the chart coordinate u (distance round the face)
  const rows = new Map(); const row = (y) => { let r = rows.get(y); if (r) return r; const n = 72, X = [0], Z = [], L = [0]; for (let i = 0; i <= n; i++) { const q = contour(y, Math.pow(i / n, 1.0)); X[i] = q[0]; Z[i] = q[1]; if (i) L[i] = L[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); } r = { X, Z, L, len: L[n] }; rows.set(y, r); return r; };
  const at = (y, t) => { const r = row(y), l = t * r.len; let i = 0; while (i < r.L.length - 2 && r.L[i + 1] < l) i++; const k = (l - r.L[i]) / (r.L[i + 1] - r.L[i] || 1); return [lerp(r.X[i], r.X[i + 1], k), lerp(r.Z[i], r.Z[i + 1], k), l]; };
  // sculpting: pushes in the chart (u, y), returned as [outwards, forwards]
  const sculpt = (u, y) => {
    const out = g('cheek') * gauss(u - 0.25, 0.1) * gauss(y - 0.3, 0.09) + 0.01 * gauss(u - 0.245, 0.085) * gauss(y - 0.335, 0.07) - 0.017 * g('socket', 1) * gauss(u - 0.165, 0.085) * gauss(y - 0.47, 0.048) + (0.006 + g('brow')) * gauss(u - 0.14, 0.11) * gauss(y - 0.572, 0.03) - 0.008 * gauss(u - 0.44, 0.07) * gauss(y - 0.6, 0.1) - 0.007 * gauss(u - 0.215, 0.06) * gauss(y - 0.185, 0.06) - g('age') * (0.012 * gauss(u - 0.2, 0.05) * gauss(y - 0.22, 0.07) + 0.006 * gauss(u - 0.17, 0.08) * gauss(y - 0.4, 0.03)) + g('under') * gauss(y - 0.05, 0.05) * smooth(0.02, 0.2, u);
    const s = ns(y) * g('noseW', 1), nose = nz(y) * g('nose', 1) * gauss(u, s) + 0.011 * g('noseW', 1) * gauss(u - 0.036, 0.013) * gauss(y - 0.283, 0.016); const lips = 0.008 * g('lips', 1) * gauss(u, 0.05) * (gauss(y - 0.207, 0.012) + 0.95 * gauss(y - 0.163, 0.014)) - 0.006 * gauss(u - 0.082, 0.02) * gauss(y - 0.185, 0.02);
    return [out, nose + lips + (0.006 + g('chin')) * gauss(u, 0.055) * gauss(y - 0.055, 0.035)]; };
  return { at, sculpt, row };
}

const BALL = [0.36, 0.52, 0.44]; // the smooth form that face shading follows
// Points for one head in body space. lod 2 near, 1 middle, 0 far
export function headSurf(body, face = {}, lod = 2) {
  const b = BODIES[body] || body, H = b.hd, f = typeof face === 'string' ? FACES[face] : face, S = headShape(f); const nu = [16, 30, 60][lod];
  const ys = lod === 2 ? [0.0, 0.004, 0.012, 0.03, 0.05, 0.075, 0.1, 0.125, 0.145, 0.162, 0.178, 0.192, 0.208, 0.225, 0.242, 0.258, 0.272, 0.286, 0.3, 0.318, 0.34, 0.365, 0.39, 0.415, 0.44, 0.465, 0.49, 0.515, 0.54, 0.565, 0.595, 0.63, 0.67, 0.71, 0.755, 0.8, 0.845, 0.885, 0.92, 0.95, 0.973, 0.989, 0.997, 1] : lod === 1 ? [0, 0.015, 0.05, 0.1, 0.15, 0.19, 0.24, 0.272, 0.3, 0.35, 0.42, 0.48, 0.55, 0.64, 0.74, 0.84, 0.92, 0.97, 0.992, 1] : [0, 0.03, 0.1, 0.19, 0.3, 0.45, 0.62, 0.8, 0.93, 1];
  const half = nu / 2, T = []; for (let i = 0; i <= half; i++) { const k = i / half; T.push(lod === 0 ? k : 0.42 * k + 0.58 * Math.pow(k, 1.9)); } // finer columns at the front
  const pt = (i, j, raw) => { const k = i <= half ? i : nu - i, sg = i <= half ? 1 : -1, y = ys[j]; const [x, z, u] = S.at(y, T[k]); const d = 0.004, a = S.at(y, clamp(T[k] - d, 0, 1)), c = S.at(y, clamp(T[k] + d, 0, 1)); let nx = -(c[1] - a[1]), nz = c[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const s = raw ? [0, 0] : S.sculpt(u, y); return { x: sg * (x + nx * s[0]), y, z: z + nz * s[0] + s[1], u: sg * u, n: [sg * nx, 0, nz] }; };
  const w = (y) => ({ head: 1 }); const pos = (q) => [q.x * H, b.chin + q.y * H, b.headZ + q.z * H];
  const G = grid(nu, ys.length - 1, (i, j) => { const q = pt(i, j); return { p: pos(q), u: [q.u, q.y], w: w(q.y), m: [MAT.FACE, 0, lerp(0.35, 1, smooth(0.0, 0.05, q.y + smooth(0.1, 0.36, q.z) * 0.07))], l: 1, n0: [0, j ? 1 : -1, 0] }; }, { wrap: true });
  // the lines at the back seam meet at u = +-max; keep them apart so the chart does not smear
  // shading normals: smooth ball form, a little of the unsculpted surface, almost nothing of nose and sockets
  const Raw = grid(nu, ys.length - 1, (i, j) => { const q = pt(i, j, true); return { p: pos(q), u: [0, 0], w: { head: 1 }, m: [0], n0: [0, j ? 1 : -1, 0] }; }, { wrap: true });
  for (let i = 0; i < G.count; i++) { const k = i * 3, x = G.P[k] / H, y = (G.P[k + 1] - b.chin) / H, z = (G.P[k + 2] - b.headZ) / H; const ball = V.norm([x / (BALL[0] ** 2), (y - 0.5) / (BALL[1] ** 2), (z + 0.03) / (BALL[2] ** 2)]); const front = smooth(-0.05, 0.2, z) * smooth(-0.02, 0.1, y); let n = V.norm(V.mix([Raw.N[k], Raw.N[k + 1], Raw.N[k + 2]], ball, 0.35 + 0.4 * front)); n = V.norm(V.mix(n, [G.N[k], G.N[k + 1], G.N[k + 2]], 0.1)); G.N[k] = n[0]; G.N[k + 1] = n[1]; G.N[k + 2] = n[2]; }
  // outline: thin on the nose and lips, none inside the mouth
  for (let i = 0; i < G.count; i++) { const u = Math.abs(G.U[i * 2]), y = G.U[i * 2 + 1]; G.L[i] = 1 - 0.35 * gauss(u, 0.07) * gauss(y - 0.28, 0.08); }
  const out = new Surf(); out.add(G); if (lod > 0) { const e = ear(b, H, S, f, lod); out.add(e).add(e.mirror()); } out.add(neck(b, H, f, lod)); return out;
}

// Ear: a shallow cup with a rolled rim, set at an angle on the side of the head
function ear(b, H, S, f, lod) {
  const nt = lod === 2 ? 22 : 12, R = lod === 2 ? [[0.0, -0.018, 0.25], [0.3, -0.02, 0.3], [0.5, -0.012, 0.5], [0.64, 0.004, 0.85], [0.76, -0.002, 0.62], [0.88, 0.009, 0.95], [0.97, 0.01, 1], [1.02, 0.0, 1], [0.97, -0.012, 0.8], [0.72, -0.03, 0.5], [0.45, -0.045, 0.4]] : [[0, -0.018, 0.3], [0.55, -0.01, 0.5], [0.9, 0.008, 1], [1.02, 0, 1], [0.7, -0.04, 0.5]];
  const [sx, sz] = S.at(0.43, 0.5), c = [sx + 0.012, 0.425, sz - 0.02], sc = f.age ? 1.14 : 1; const ax = V.norm([0.36, 0.04, -1]), up = V.norm([0.05, 1, -0.16]), n = V.norm(V.cross(up, ax)).map((q) => q); if (n[0] < 0) for (let k = 0; k < 3; k++) n[k] = -n[k];
  return grid(nt, R.length - 1, (i, j) => { const t = (i / nt) * Math.PI * 2, [r, h, ao] = R[j]; const cs = Math.cos(t), sn = Math.sin(t); const rx = (cs > 0 ? 0.062 : 0.05) * (1 - 0.32 * smooth(-0.2, -1, sn)) * sc, ry = (sn > 0 ? 0.098 : 0.108) * sc; const front = smooth(0.2, -0.9, cs) * r; const u = cs * rx * r + 0.012, v = sn * ry * r, d = h * sc * (1 - 0.7 * front) - 0.016 * front; const p = V.mad(V.mad(V.mad(c, ax, u), up, v), n, d + 0.012 * r * (cs + 1) * 0.5); return { p: [p[0] * H, b.chin + p[1] * H, b.headZ + p[2] * H], u: [2 + r * cs * 0.5, sn * r], w: { head: 1 }, m: [MAT.SKIN, 0, ao], l: 0.7, n0: n }; }, { wrap: true, flip: true });
}

// Neck and the skin down to the collar bones, so any neckline has something under it
function neck(b, H, f, lod) {
  const nt = [8, 14, 26][lod], k = b.h / 1.73, g = f.neck ?? 1; const top = b.chin + H * 0.2, sh = b.shY;
  // rows: y, half width, front z, back z, weight of the head bone, shade
  const Rw = [[top + 0.03, 0.04 * g * k, 0.034 * k, -0.05 * k, 0.9, 0.45], [b.chin + H * 0.1, 0.0455 * g * k, 0.036 * k, -0.056 * k, 0.6, 0.5], [b.chin - 0.012, 0.047 * g * k, 0.034 * k, -0.06 * k, 0.28, 0.6], [lerp(b.chin, sh, 0.5), 0.0495 * g * k, 0.032 * k, -0.068 * k, 0.1, 0.92], [sh + 0.034 * k, 0.062 * g * k, 0.038 * k, -0.08 * k, 0, 1], [sh + 0.014 * k, 0.092 * k, 0.06 * k, -0.092 * k, 0, 1], [sh - 0.012 * k, 0.126 * k, 0.078 * k, -0.1 * k, 0, 1], [sh - 0.06 * k, 0.136 * k, 0.09 * k, -0.1 * k, 0, 1]];
  return grid(nt, Rw.length - 1, (i, j) => { const a = -(i / nt) * Math.PI * 2, [y, w, zf, zb, hw, ao] = Rw[j]; const s = Math.sin(a), c = Math.cos(a), e = 0.92; const x = w * Math.sign(s) * Math.pow(Math.abs(s), e), z0 = (zf + zb) / 2, z = z0 + ((zf - zb) / 2) * Math.sign(c) * Math.pow(Math.abs(c), e); const drop = j > 3 ? (j - 3) * 0.006 * k * c : 0; const mus = j > 0 && j < 5 ? 0.0035 * gauss(Math.abs(a % (Math.PI * 2)) - 5.6, 0.18) + 0.0035 * gauss(Math.abs(a) - 0.68, 0.18) : 0; const w2 = hw > 0 ? { head: hw, neck: 1 - hw } : j < 5 ? { neck: 0.75, chest: 0.25 } : { chest: 1 }; return { p: [x * (1 + mus * 8), y - drop, z + mus + b.neckZ * 0.35], u: [2.6 + i / nt, (y - sh) / H], w: w2, m: [MAT.SKIN, 0, ao < 0.9 && c < -0.3 ? 0.9 : ao], l: 0.9, n0: [s, 0, c] }; }, { wrap: true, flip: false });
}
