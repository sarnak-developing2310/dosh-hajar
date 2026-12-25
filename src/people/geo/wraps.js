// Cloth worn round both legs: the skirt of a sari, lungi, school skirt, robe, dhuti. All are tubes whose cloth follows both legs at once.
import { MAT, V, curve, lerp, smooth, gauss, sat } from './kit.js';
import { trunk, legRing } from './body.js';
import { trousers } from './clothes.js';
import { sheet, chain } from './drape.js';
import { FL } from './folds.js';

const bell2 = (y, b) => smooth(b.knY - 0.12 * (b.h / 1.73), b.knY + 0.06 * (b.h / 1.73), y); // above the knee only
// Bone weights of a point on such a tube: near the middle both legs pull, at the sides only one; a share swings freely (skF, skB, skL, skR)
export function legCloth(b, share = 0.22, top = b.hipY + 0.02) {
  const k = b.h / 1.73, a0 = 0.085 * k; return (p) => {
    const y = p[1], L = smooth(-a0, a0, p[0]), hip = smooth(b.thY - 0.17 * k, top, y), kn = smooth(b.knY + 0.08 * k, b.knY - 0.10 * k, y), leg = 1 - hip, bell = 1 - gauss(y - b.knY, 0.1 * k), sk = share * leg * bell; const l = Math.hypot(p[0], p[2]) || 1, fr = (p[2] / l) ** 2, w = { hips: hip }; const mid = leg * bell2(y, b) * gauss(p[0], 0.055 * k) * 0.62 * smooth(0.35, 0.8, fr); const r = leg - sk - mid; w.thighL = r * L * (1 - kn); w.shinL = r * L * kn; w.thighR = r * (1 - L) * (1 - kn); w.shinR = r * (1 - L) * kn; w[p[2] > 0 ? 'skF' : 'skB'] = sk * fr + mid; w[p[0] > 0 ? 'skL' : 'skR'] = sk * (1 - fr); return w; };
}
// A tube from `top` down to `hem`. hemW, hemF, hemB: half width, front and back at the hem; ripple: depth of the waves at the hem; knee: how much it narrows there
export function tube(x, o) {
  const { b, k, body } = x, T = trunk(body), Y0 = b.thY - 0.03 * k, ease = (o.ease ?? 0.016) * 1, top = o.top ?? b.hipY + 0.06 * k, hem = o.hem, N = x.lod ? o.cols || 24 : 14, W = o.w || legCloth(b, o.share), rp = x.lod ? o.ripple ?? 0.012 : 0, nR = o.waves || 8, hw = (o.hemW ?? 0.18) * k, hf = (o.hemF ?? 0.12) * k, hb = (o.hemB ?? 0.13) * k, full = 0.075 * k;
  const pt = (y, a) => { const s = Math.sin(a), c = Math.cos(a); let p; if (y >= Y0) p = T(y, a, ease); else { const t = (Y0 - y) / (Y0 - full), h = T(Y0, a, ease), e = [hw * Math.sign(s) * Math.pow(Math.abs(s), 0.9), y, (c > 0 ? hf : hb) * Math.sign(c) * Math.pow(Math.abs(c), 0.9)], nr = 1 - (o.knee ?? 0.05) * gauss(y - b.knY, 0.2 * k); p = [lerp(h[0], e[0], t) * nr, y, lerp(h[2], e[2], t) * nr]; const q = rp * k * t * t * Math.cos(nR * a + (o.phase ?? 0.6)) + (o.push ? o.push(a, t) * k : 0), l = Math.hypot(p[0], p[2]) || 1; p = [p[0] + (p[0] / l) * q, y, p[2] + (p[2] / l) * q]; } if (o.lift) p[1] += o.lift(a) * k * smooth(Y0, hem, y); return p; };
  x.cage((c) => {
    const n = Math.max(3, Math.round((Y0 - hem) / (0.1 * k))), ys = []; for (let i = 0; i <= n; i++) ys.push(lerp(hem, Y0, i / n)); const m = 2; for (let i = 1; i <= m; i++) ys.push(lerp(Y0, top, i / m)); const u = o.u || ((i) => i / N), v = o.v || ((y) => (y * 1.73) / b.h); let prev = null, py = 0; const rings = [];
    for (const y of ys) { const R = c.ring(Array.from({ length: N }, (_, i) => pt(y, (i / N) * Math.PI * 2)), W, { l: 1 }); if (prev) for (let i = 0; i < N; i++) { const j = (i + 1) % N, mt = o.matAt ? o.matAt((i + 0.5) / N) : o.mat; c.quad(prev[i], prev[j], R[j], R[i], [[u(i), v(py)], [u(i + 1), v(py)], [u(i + 1), v(y)], [u(i), v(y)]], mt); } prev = R; py = y; rings.push(R); }
    const inn = c.ring(rings[0].map((q) => { const p = c.pos(q); return [p[0] * 0.95, p[1] + 0.03 * k, p[2] * 0.95]; }), W, { ao: 0.35 }); for (let i = 0; i < N; i++) { const j = (i + 1) % N; c.quad(inn[i], inn[j], rings[0][j], rings[0][i], [[u(i), v(hem)], [u(i + 1), v(hem)], [u(i + 1), v(hem)], [u(i), v(hem)]], o.mat); }
    if (o.lip !== false) { const R = rings[rings.length - 1], q = c.ring(R.map((i) => { const p = c.pos(i); return [p[0] * 0.95, p[1] - 0.01 * k, p[2] * 0.94]; }), W, { ao: 0.5 }); c.bridge(R, q, v(top), v(top) + 0.01, { mat: o.mat }); }
  }, Math.min(x.lod, 2)); return pt;
}
// Skirt of a sari: cloth twice round the legs, a fan of pleats in front (left of the middle). hem and top in metres of the man
export function sariSkirt(x, o = {}) {
  const { b, k } = x, m = [MAT.SARI, FL.SKIRT, 1, 0], mp = [MAT.SARI, FL.PLEATS, 1, 0], pl = o.pleats !== false, hem = (o.hem ?? 0.035) * k; const inP = (f) => pl && (f < 0.115 || f > 0.935); // share of the round that is pleated: from a little right of the middle to his left
  const N = 24, U = [0]; for (let i = 0; i < N; i++) U.push(U[i] + (inP((i + 0.5) / N) ? 0.1 : 0.05)); return tube(x, { top: b.hipY + (o.top ?? 0.075) * k, hem, ease: o.ease ?? (x.body === 'matron' ? 0.004 : 0.013), hemW: o.hemW ?? 0.196, hemF: o.hemF ?? 0.152, hemB: o.hemB ?? 0.150, ripple: o.ripple ?? 0.012, waves: 7, knee: 0.045, share: 0.24, cols: N, push: (a, t) => { const f = (a / (Math.PI * 2) + 0.5) % 1 - 0.5; return pl ? 0.022 * smooth(0.0, 0.8, t) * smooth(0.14, 0.09, Math.abs(f - 0.025)) : 0; }, lift: (a) => 0.012 * Math.max(0, -Math.cos(a)), mat: m, matAt: (f) => (inP(f) ? mp : m), u: (i) => (x.lod ? U[Math.min(i, N)] : i / 9), v: (y) => Math.min(1.02, ((y - hem) * 1.73) / b.h) });
}
export function lungi(x, o = {}) { const { b, k } = x, m = [MAT[o.mat || 'CLOTHC'], FL.SKIRT, 1, 0]; tube(x, { top: b.hipY + 0.05 * k, hem: (o.hem ?? 0.11) * k, ease: x.body === 'stout' ? 0.005 : 0.015, hemW: o.hemW ?? 0.185, hemF: 0.13, hemB: 0.125, ripple: 0.013, waves: 6, knee: 0.03, share: 0.26, mat: m, u: (i) => i / (x.lod ? 20 : 12), push: (a, t) => 0.018 * smooth(0, 0.7, t) * gauss(((a + Math.PI) % (Math.PI * 2)) - Math.PI - 0.12, 0.3) }); knot(x, b.hipY + 0.045 * k, m); }
// knot of cloth at the front of the waist
function knot(x, y, m) { const { b, k } = x, z = trunk(x.body)(y, 0.1, 0.022)[2]; void b; if (x.lod < 1) return; x.cage((c) => { const R = (dy, r, zz) => c.ring([[1, 0.7], [0, 1.1], [-1, 0.7], [-0.9, -0.4], [0, -0.5], [0.9, -0.4]].map(([a, q]) => [0.012 * k + a * r, y + dy, z + zz + q * r * 0.6]).reverse(), { hips: 1 }); const a = [R(0.024 * k, 0.012 * k, 0), R(0.012 * k, 0.024 * k, 0.004), R(-0.012 * k, 0.022 * k, 0.004), R(-0.03 * k, 0.012 * k, 0.002)]; for (let i = 0; i < 3; i++) c.bridge(a[i], a[i + 1], i * 0.03, i * 0.03 + 0.03, { mat: m }); c.cap(a[0], { flip: true, mat: m }); c.cap(a[3], { mat: m }); }, 1); }
// Pleated or plain skirt for school
export function skirt(x, o = {}) { const { b, k } = x; tube(x, { top: b.hipY + 0.07 * k, hem: (o.hem ?? 0.47) * k, ease: 0.014, hemW: 0.225, hemF: 0.185, hemB: 0.185, ripple: 0.012, waves: 12, cols: 30, knee: 0, share: 0.5, mat: [MAT[o.mat || 'CLOTHC'], FL.PLEATS, 1, 0], u: (i) => i / (x.lod ? 30 : 14) * 1.2 }); }
// Dhuti: two loose trouser legs of thin white cloth and the pleated end falling in front
export function dhuti(x, o = {}) {
  const { b, k } = x, m = [MAT[o.mat || 'CLOTHC'], FL.WRAP, 1, 0], mh = [MAT[o.mat || 'CLOTHC'], FL.SKIRT, 1, 0]; x.cage((c) => { trousers(c, x.body, { hem: (o.hem ?? 0.13) * k, waist: b.hipY + 0.055 * k, ease: 0.022, crotch: 0.72, thigh: 0.106, knee: 0.102, foot: 0.096, mat: m, matH: mh }); });
  // the pleated end that falls in front; under a panjabi only its lower half is made
  const yT = o.bare ? b.hipY + 0.045 * k : 0.57 * k, W = legCloth(b, 0.5), hem = (o.fan ?? 0.10) * k, G = [], z = o.bare ? trunk(x.body)(b.hipY + 0.05 * k, 0, 0.026)[2] : 0.088 * k; const ni = x.lod ? 9 : 4, nj = x.lod ? 8 : 4; for (let i = 0; i < ni; i++) { const q = i / (ni - 1) * 2 - 1, R = []; for (let j = 0; j < nj; j++) { const t = j / (nj - 1), y = lerp(yT, hem, t), sp = lerp(o.bare ? 0.028 : 0.05, 0.10, Math.pow(t, 0.8)) * k, zig = (i % 2 ? 1 : -1) * 0.011 * k * smooth(0, 0.3, t); R.push([q * sp + 0.012 * k, y - 0.015 * k * t * (1 - q * q), z + (0.008 + 0.034 * smooth(0, 0.8, t) * (1 - 0.6 * q * q)) * k + zig]); } G.push(R); }
  x.cage((c) => sheet(c, G, { mat: mh, th: 0.005 * k, single: !x.lod, out: () => [0, 0, 1], w: W, uv: (i, j) => [i * 0.075, 1 - j * 0.115] }), Math.min(1, x.lod));
}
void V; void curve; void sat; void legRing; void chain;
