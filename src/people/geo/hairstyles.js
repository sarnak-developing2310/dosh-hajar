// Hair styles, drawn as rows of locks. See hair.js for the meaning of the numbers.
import { Surf, lerp, smooth, rng } from './kit.js';
import { BODIES } from '../rig.js';
import { lock, lockPath, lockThrough, cap, row } from './hair.js';
import { MORE } from './styles.js';

// piece of fringe drawn from the front: root, points, width, lift
const front = (L) => (az, el, pts, w, lift, id, o = {}) => L.push({ az, el, pts, w, lift, id, sec: 'F', lodMin: w > 0.08 ? 0 : 2, point: 2.1, th: w * 0.34, len: 0.6, ...o });
export const HAIR = {
  // Arko: thick, wavy, a little too long, parted on his right; some of it never lies down
  arko: { cap: { off: 0.05, bump: (az, el) => 0.075 * smooth(52, 88, el) }, make() {
    const L = [], f = front(L);
    // nape, then the layers above it
    row(L, { n: 8, az: [122, 180, 238], el: [-16, -22, -16], ta: [116, 180, 244], te: [-60, -66, -60], len: [0.22, 0.27, 0.22], w: 0.13, lift: 0.035, g: 0.7, flip: 0.7, shade: 0.84, seed: 3, sec: 'B' });
    row(L, { n: 9, az: [104, 180, 256], el: [10, 6, 10], ta: [100, 180, 260], te: [-45, -52, -45], len: [0.34, 0.4, 0.34], w: 0.165, lift: 0.055, g: 0.6, flip: 0.65, shade: 0.92, seed: 5, sec: 'B', jit: 0.8 });
    row(L, { n: 9, az: [92, 180, 268], el: [38, 34, 38], ta: [92, 180, 268], te: [-20, -26, -20], len: [0.43, 0.47, 0.43], w: 0.18, lift: 0.082, g: 0.5, flip: 0.55, seed: 9, sec: 'B', jit: 0.8 });
    // sides over the top of the ears
    for (const s of [1, -1]) { const a = (x) => (s > 0 ? x : 360 - x); row(L, { n: 4, az: [a(68), a(114)], el: [22, 20], ta: [a(74), a(120)], te: [-32, -36], len: [0.28, 0.33], w: 0.12, lift: 0.045, g: 0.7, bend: 0.15 * s, flip: 0.4, shade: 0.94, seed: 11 + s, sec: s > 0 ? 'L' : 'R' }); row(L, { n: 5, az: [a(60), a(112)], el: [46, 48], ta: [a(72), a(112)], te: [-8, -6], len: [0.38, 0.42], w: 0.15, lift: 0.078, g: 0.55, bend: 0.15 * s, flip: 0.35, seed: 21 + s, sec: s > 0 ? 'L' : 'R', jit: 0.7 }); }
    // crown: out of the whorl at the back of the head, already high at the root so that the top is one full shape
    row(L, { n: 10, az: [48, 180, 312], el: [80, 74, 80], ta: [62, 180, 298], te: [20, 10, 20], len: [0.46, 0.52, 0.46], w: 0.2, lift: 0.125, root: 1.0, g: 0.4, flip: 0.35, seed: 31, wild: 0.5, jit: 0.8 });
    row(L, { n: 5, az: [140, 180, 230], el: [84, 80, 84], ta: [110, 180, 250], te: [40, 34, 40], len: 0.3, w: 0.13, lift: 0.15, root: 0.9, g: 0.3, flip: 0.5, seed: 44, wild: 0.6, jit: 1 });
    // fringe: swept to his left from the parting, the big pieces first
    f(10, 78, [[0.13, 0.90], [0.205, 0.76], [0.175, 0.585]], 0.165, 0.1, 0.7);
    f(28, 74, [[0.23, 0.86], [0.295, 0.70], [0.272, 0.52]], 0.16, 0.088, 0.35);
    f(-14, 80, [[0.035, 0.90], [0.092, 0.76], [0.038, 0.565]], 0.16, 0.112, 0.15);
    f(46, 68, [[0.31, 0.80], [0.352, 0.62], [0.338, 0.41]], 0.13, 0.066, 0.55);
    // to his right of the parting, curling inwards
    f(-34, 76, [[-0.165, 0.90], [-0.185, 0.755], [-0.105, 0.60]], 0.15, 0.1, 0.85);
    f(-46, 72, [[-0.255, 0.85], [-0.285, 0.70], [-0.232, 0.535]], 0.145, 0.085, 0.45);
    f(-58, 64, [[-0.33, 0.77], [-0.362, 0.60], [-0.335, 0.41]], 0.125, 0.062, 0.1);
    // thin ones between
    f(-20, 76, [[-0.055, 0.88], [-0.06, 0.76], [-0.028, 0.65]], 0.06, 0.118, 0.95); f(4, 74, [[0.10, 0.86], [0.135, 0.74], [0.112, 0.63]], 0.055, 0.108, 0.3); f(30, 70, [[0.25, 0.82], [0.262, 0.68], [0.222, 0.575]], 0.05, 0.1, 0.62); f(-40, 72, [[-0.215, 0.85], [-0.225, 0.72], [-0.17, 0.605]], 0.045, 0.1, 0.25);
    // a few that will not lie down
    L.push({ az: 165, el: 78, to: [190, 30], len: 0.26, w: 0.06, lift: 0.17, root: 0.6, g: 0.1, hug: 0.4, flip: 0.9, id: 0.2 }, { az: 232, el: 66, to: [262, 14], len: 0.3, w: 0.065, lift: 0.14, root: 0.7, g: 0.25, hug: 0.5, flip: 0.7, id: 0.8 }, { az: 118, el: 66, to: [96, 18], len: 0.29, w: 0.065, lift: 0.14, root: 0.7, g: 0.25, hug: 0.5, flip: 0.6, id: 0.5 });
    return L; } },
};
Object.assign(HAIR, MORE);
// Where each kind of lock hangs from: tips follow the light springs
const SEC = { B: (t) => ({ head: 1 - 0.75 * smooth(0.25, 1, t), hairB: 0.75 * smooth(0.25, 1, t) }), L: (t) => ({ head: 1 - 0.7 * smooth(0.3, 1, t), hairL: 0.7 * smooth(0.3, 1, t) }), R: (t) => ({ head: 1 - 0.7 * smooth(0.3, 1, t), hairR: 0.7 * smooth(0.3, 1, t) }), F: (t) => ({ head: 1 - 0.4 * smooth(0.4, 1, t), hairL: 0.2 * smooth(0.4, 1, t), hairR: 0.2 * smooth(0.4, 1, t) }) };
// Shadow the hair drops on the face, painted into a small chart picture (u -0.42..0.42, v 0.3..0.9). 128 x 96 bytes, 255 = in shadow
export const HS = { w: 128, h: 96, u0: -0.42, u1: 0.42, v0: 0.3, v1: 0.9 };
export function hairShade(body, hair, out = new Uint8Array(HS.w * HS.h)) {
  const b = BODIES[body] || body, H = b.hd, n = hair.count, U = new Float32Array(n * 2); const px = (u) => ((u - HS.u0) / (HS.u1 - HS.u0)) * HS.w, py = (v) => ((v - HS.v0) / (HS.v1 - HS.v0)) * HS.h;
  for (let i = 0; i < n; i++) { const x = hair.P[i * 3] / H, y = (hair.P[i * 3 + 1] - b.chin) / H, z = (hair.P[i * 3 + 2] - b.headZ) / H; const az = Math.atan2(x, z + 0.03), r = Math.hypot(x, z + 0.03), skin = 0.335 + 0.075 * Math.cos(az) ** 2, gap = Math.max(0, r - skin) + 0.012; if (z < 0) { U[i * 2] = 1e4; continue; } U[i * 2] = px(az * 0.385 - gap * 0.22); U[i * 2 + 1] = py(y - gap * 0.62 - 0.018); }
  const T = hair.I; for (let t = 0; t < T.length; t += 3) { const [a, c, d] = [T[t] * 2, T[t + 1] * 2, T[t + 2] * 2]; const ax = U[a], ay = U[a + 1], bx = U[c], by = U[c + 1], cx = U[d], cy = U[d + 1]; if (ax > 5e3 || bx > 5e3 || cx > 5e3) continue; const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(HS.w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(HS.h - 1, Math.ceil(Math.max(ay, by, cy))); const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-6) continue; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const qx = x + 0.5, qy = y + 0.5; const w0 = ((bx - qx) * (cy - qy) - (by - qy) * (cx - qx)) / ar, w1 = ((cx - qx) * (ay - qy) - (cy - qy) * (ax - qx)) / ar; if (w0 >= -0.02 && w1 >= -0.02 && 1 - w0 - w1 >= -0.02) out[y * HS.w + x] = 255; } }
  // soften the stairs of the small picture
  for (let p = 0; p < 2; p++) { const q = out.slice(); for (let y = 1; y < HS.h - 1; y++) for (let x = 1; x < HS.w - 1; x++) { const k = y * HS.w + x; out[k] = (q[k] * 4 + (q[k - 1] + q[k + 1] + q[k - HS.w] + q[k + HS.w]) * 2 + q[k - HS.w - 1] + q[k - HS.w + 1] + q[k + HS.w - 1] + q[k + HS.w + 1]) / 16; } }
  return out;
}
export function hairSurf(body, style, lod = 2) {
  const b = BODIES[body] || body, H = b.hd, st = typeof style === 'string' ? HAIR[style] : style; const xf = (p, t, o) => [[p[0] * H, b.chin + p[1] * H, b.headZ + p[2] * H], o.wf ? o.wf(p) : o.sec && SEC[o.sec] ? SEC[o.sec](t) : { head: 1 }];
  const s = new Surf(); if (st.cap) cap(s, xf, st.cap, lod); for (const o of st.make()) { if (lod < 2 && (o.lodMin ?? 1) > lod) continue; const n = lod === 2 ? o.n || 12 : 6; lock(s, o.raw ? (lod === 2 ? o.raw : o.raw.filter((_, i, a) => i % 2 === 0 || i === a.length - 1)) : (o.pts ? lockThrough : lockPath)({ ...o, n }), { ...o, w: o.w * (lod < 2 ? 1.12 : 1) }, xf, lod); } return s;
}
