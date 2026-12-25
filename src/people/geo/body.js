// The body under the clothes: measures by height, arms with hands, legs, feet. Clothes are built from the same measures plus ease.
// Rings run counter-clockwise seen from the far end (from above for the trunk), so Cage.bridge gives outward faces.
import { Cage, MAT, pal, V, curve, lerp, smooth, gauss, clamp, chainW, sat } from './kit.js';
import { BODIES, ARM_A, female } from '../rig.js';

// Trunk sections [y, half width, front z, back z], in metres for each body as listed in rig.js
const TRUNK = {
  man: [[0.7, 0.15, 0.07, -0.085], [0.8, 0.155, 0.078, -0.102], [0.87, 0.16, 0.086, -0.12], [0.93, 0.161, 0.09, -0.118], [1.0, 0.148, 0.09, -0.094], [1.07, 0.136, 0.088, -0.074], [1.14, 0.138, 0.093, -0.075], [1.21, 0.147, 0.101, -0.086], [1.28, 0.158, 0.108, -0.097], [1.345, 0.165, 0.104, -0.103], [1.41, 0.168, 0.085, -0.1]],
  woman: [[0.62, 0.15, 0.07, -0.085], [0.72, 0.158, 0.078, -0.102], [0.8, 0.166, 0.086, -0.122], [0.86, 0.165, 0.09, -0.12], [0.92, 0.148, 0.088, -0.095], [0.985, 0.122, 0.08, -0.068], [1.05, 0.122, 0.086, -0.068], [1.1, 0.13, 0.104, -0.076], [1.165, 0.134, 0.121, -0.086], [1.225, 0.135, 0.104, -0.09], [1.29, 0.133, 0.078, -0.088]],
  child: [[0.52, 0.105, 0.055, -0.064], [0.6, 0.112, 0.064, -0.078], [0.66, 0.114, 0.07, -0.082], [0.72, 0.106, 0.072, -0.068], [0.77, 0.101, 0.074, -0.06], [0.83, 0.104, 0.074, -0.06], [0.89, 0.11, 0.075, -0.066], [0.95, 0.114, 0.073, -0.072], [1.0, 0.116, 0.062, -0.07]],
};
// builds: [added half width, front, back] round the belly, and the same all over
const grow = (T, y0, s, [w, f, b], [w2, f2, b2]) => T.map(([y, a, c, d]) => { const g = gauss(y - y0, s); return [y, a + w * g + w2, c + f * g + f2, d - b * g - b2]; });
TRUNK.stout = grow(TRUNK.man, 1.03, 0.115, [0.042, 0.118, 0.022], [0.014, 0.014, 0.012]); TRUNK.matron = grow(TRUNK.woman, 0.93, 0.11, [0.036, 0.05, 0.02], [0.016, 0.018, 0.016]); TRUNK.thin = grow(TRUNK.man, 1.1, 0.2, [-0.006, -0.012, -0.006], [-0.004, -0.004, -0.004]); TRUNK.strong = grow(TRUNK.man, 1.3, 0.1, [0.012, 0.01, 0.008], [0.004, 0.002, 0.002]); TRUNK.slim = grow(TRUNK.woman, 1.1, 0.2, [-0.004, -0.008, -0.003], [-0.004, -0.003, -0.004]);
export function trunk(body) {
  const T = TRUNK[body] || TRUNK.man, k = [1, 2, 3].map((i) => curve(T.map((r) => [r[0], r[i]])));
  // point on the trunk at height y, angle a (0 front, 90 degrees their left), pushed out by ease e
  return (y, a, e = 0, sq = 2.45) => { const s = Math.sin(a), c = Math.cos(a), p = 2 / sq, w = k[0](y) + e, zf = k[1](y) + e, zb = k[2](y) - e, zc = (zf + zb) / 2; return [w * Math.sign(s) * Math.pow(Math.abs(s), p), y, zc + ((zf - zb) / 2) * Math.sign(c) * Math.pow(Math.abs(c), p)]; };
}
export const trunkW = (b) => { const d = b.neckY - b.hipY, y = (t) => b.hipY + d * t; return chainW([[y(-0.05), { hips: 1 }], [y(0.12), { hips: 0.6, spine: 0.4 }], [y(0.27), { hips: 0.1, spine: 0.9 }], [y(0.42), { spine: 0.7, chest: 0.3 }], [y(0.56), { spine: 0.15, chest: 0.85 }], [y(0.7), { chest: 1 }]]); };

// ---- arms. Frame: d along the arm, u outward/up (back of the hand), f forward (thumb side)
export function armFrame(b, s) { const S = Math.sin(ARM_A), C = Math.cos(ARM_A); return { o: [s * b.shX, b.shY, (-0.012 * b.h) / 1.73], d: [s * S, -C, 0], u: [s * C, S, 0], f: [0, 0, 1], s }; }
export const armAt = (A, a, u = 0, f = 0) => [A.o[0] + A.d[0] * a + A.u[0] * u, A.o[1] + A.d[1] * a + A.u[1] * u, A.o[2] + f];
export function armW(b, s) { const L = s > 0 ? 'L' : 'R', e = b.ua, w = e + b.fa; const n = (x) => x + L; return chainW([[-0.02, { [n('clav')]: 0.35, [n('arm')]: 0.45, chest: 0.2 }], [0.05, { [n('arm')]: 0.9, [n('clav')]: 0.1 }], [0.1, { [n('arm')]: 1 }], [e - 0.045, { [n('arm')]: 0.95, [n('fore')]: 0.05 }], [e, { [n('arm')]: 0.5, [n('fore')]: 0.5 }], [e + 0.045, { [n('arm')]: 0.05, [n('fore')]: 0.95 }], [e + b.fa * 0.3, { [n('fore')]: 1 }], [e + b.fa * 0.62, { [n('fore')]: 0.45, [n('twist')]: 0.55 }], [w - 0.03, { [n('twist')]: 0.95, [n('hand')]: 0.05 }], [w + 0.004, { [n('twist')]: 0.5, [n('hand')]: 0.5 }], [w + 0.03, { [n('hand')]: 1 }]]); }
export const RN = 10; // points round an arm or leg
// Ring round the arm at distance a with radii ru (up) and rf (front). Order follows the body side so faces look outward.
export const armRing = (A, a, ru, rf, off = 0) => Array.from({ length: RN }, (_, i) => { const t = ((A.s > 0 ? i : -i) / RN) * Math.PI * 2; return armAt(A, a, Math.cos(t) * ru + off, Math.sin(t) * rf); });
const armR = curve([[0, 1.0], [0.07, 1.0], [0.16, 0.9], [0.24, 0.8], [0.274, 0.77], [0.315, 0.83], [0.36, 0.8], [0.42, 0.66], [0.48, 0.53], [0.52, 0.5]]); // share of the upper arm radius, along a 0.52 m arm
export const armRadius = (b, a) => armR((a * 0.52) / (b.ua + b.fa)) * 0.0485 * (b.limb || 1) * (b.h / 1.73) ** 0.9 * (female(b) ? 0.9 : 1);

// Bare arm and hand from distance a0 to the finger tips. o: { grip: how curled the fingers rest, mat }
export function arm(c, b, s, a0 = 0.02, o = {}) {
  const A = armFrame(b, s), W = armW(b, s), L = b.ua + b.fa, m = o.mat || [MAT.SKIN, 0, 1, 0], m2 = o.mat2 || m, a2 = o.mat2 ? 0.55 * L : 9; const at = [a0]; for (const t of [0.14, 0.3, 0.44, 0.5, 0.527, 0.56, 0.66, 0.78, 0.9]) if (t * L > a0 + 0.02) at.push(t * L); let prev = o.prev || null, pv = a0; if (o.prev) at.shift();
  for (const a of at) { const r = armRadius(b, a), fl = smooth(0.6 * L, 0.97 * L, a); const R = c.ring(armRing(A, a, r * lerp(1, 0.82, fl), r * lerp(0.98, 1.12, fl)), W(a), { l: 0.9 }); if (prev) c.bridge(prev, R, pv / L, a / L, { mat: a > a2 ? m2 : m, u: (i) => 3 + i / RN }); prev = R; pv = a; }
  hand(c, b, s, prev, o, m2); return c;
}
function hand(c, b, s, wrist, o, m) {
  const A = armFrame(b, s), L0 = b.ua + b.fa, k = b.hand, n = s > 0 ? 'L' : 'R', H = { ['hand' + n]: 1 }; const P = (a, f, u) => armAt(A, L0 + a * k, u * k, f * k); const slim = female(b) ? 0.9 : 1;
  // palm rings: 0 top middle, 1 and 2 towards the thumb, 3-5 underneath, 6-7 towards the little finger, 8-9 top again
  const ring = (a, w, t, arch, o2 = {}) => { const p = [[0, t + arch], [0.5, t + arch * 0.7], [1, t * 0.55], [1, -t * 0.6], [0.5, -t], [0, -t * 0.85], [-0.5, -t], [-1, -t * 0.6], [-1, t * 0.5], [-0.5, t + arch * 0.6]].map(([f, u]) => P(a + (o2.sweep || 0) * -Math.max(0, -f), f * w * slim + (o2.sh || 0), u)); return c.ring(s > 0 ? p : [p[0], ...p.slice(1).reverse()], o2.w || H, { l: 0.8 }); };
  const ix = (i) => (s > 0 ? i : (10 - i) % 10); const r0 = ring(0.012, 0.027, 0.0135, 0.001, { w: { ['twist' + n]: 0.3, ['hand' + n]: 0.7 } }), r1 = ring(0.04, 0.034, 0.0135, 0.002, { sh: 0.002 }), r2 = ring(0.066, 0.0385, 0.0125, 0.0025, { sh: 0.001 }), r3 = ring(0.09, 0.0395, 0.0112, 0.003, { sweep: 0.012 });
  const U = { mat: m, u: (i) => 4 + i / RN }; c.bridge(wrist, r0, 0, 0.1, U); c.bridge(r0, r1, 0.1, 0.3, U); c.bridge(r1, r2, 0.3, 0.6, { ...U, skip: (i) => i === (s > 0 ? 2 : 7) }); c.bridge(r2, r3, 0.6, 0.85, U);
  const q4 = (a, b2, d, e) => (s > 0 ? [a, b2, d, e] : [e, d, b2, a]); const curl = o.grip ?? 0.28;
  // fingers: each grows from one face at the end of the palm
  const F = [[1, 2, 3, 4, 0.029, 0.067, 0.0086, 0.06], [0, 1, 4, 5, 0.0098, 0.076, 0.0089, 0.0], [9, 0, 5, 6, -0.0098, 0.07, 0.0085, -0.05], [8, 9, 6, 7, -0.029, 0.055, 0.0076, -0.13]];
  for (const [i0, i1, i2, i3, fx, len, rad, splay] of F) {
    const base = [i1, i2 === 3 ? 2 : i1, i2, i3]; const face = [r3[ix(i0)], r3[ix(i1)], r3[ix(i2)], r3[ix(i3)]]; let prev = face, a = 0.09 - Math.max(0, -fx) * 0.3, u = 0.0015, ang = 0; const sl = slim; const seg = [0.12, 0.42, 0.5, 0.76, 1.0], cu = [0.25, 0.6, 1, 1.3, 1.5]; let last = 0;
    seg.forEach((t, j) => { const dl = (t - last) * len; last = t; ang = curl * cu[j]; a += Math.cos(ang) * dl; u -= Math.sin(ang) * dl; const rr = rad * [1.12, 1.02, 1.08, 0.98, 0.72][j] * 1.12, ca = Math.cos(ang), sa = Math.sin(ang), f0 = fx * sl + splay * (a - 0.09) * 1.0; const p = (df, du) => P(a + sa * du, f0 + df * sl, u + ca * du); const w = t < 0.5 ? { ['fing' + n]: 0.35 + t, ['hand' + n]: 0.65 - t } : t < 0.55 ? { ['fing' + n]: 0.6, ['tip' + n]: 0.4 } : { ['tip' + n]: 1 };
      const R = c.ring([p(-rr, rr * 0.95), p(rr, rr * 0.95), p(rr, -rr * 0.95), p(-rr, -rr * 0.95)], t === 0.12 ? { ['fing' + n]: 0.45, ['hand' + n]: 0.55 } : w, { l: 0.7 }); for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; c.quad(...q4(prev[q], prev[q2], R[q2], R[q]), [[4 + q, 1], [4 + q, 1], [4 + q, 1.2], [4 + q, 1.2]], m); } prev = R; });
    c.quad(...q4(prev[0], prev[1], prev[2], prev[3]), null, m); void base; }
  // thumb from the side of the palm
  { const j0 = ix(2), j1 = ix(3); let prev = [r1[j0], r1[j1], r2[j1], r2[j0]]; const th = [[0.056, 0.049, -0.006, 0.0125], [0.076, 0.061, -0.0125, 0.0105], [0.082, 0.0645, -0.0145, 0.0108], [0.104, 0.074, -0.02, 0.0082]], tw = [{ ['thumb' + n]: 0.6, ['hand' + n]: 0.4 }, { ['thumb' + n]: 1 }, { ['thumb' + n]: 1 }, { ['thumb' + n]: 1 }]; const dir = [0.8, 0.56]; // along, front
    th.forEach(([a, f, u, r], i) => { const p = (along, up) => P(a + dir[1] * -along * r, f * slim + dir[0] * along * r, u + up * r); const R = c.ring([p(1, 0.9), p(1, -0.9), p(-1, -0.9), p(-1, 0.9)], tw[i], { l: 0.7 }); for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; c.quad(...q4(prev[q], prev[q2], R[q2], R[q]), null, m); } prev = R; }); c.quad(...q4(...prev), null, m); }
}

// ---- legs. Rings are horizontal, front first, then their left.
const legR = curve([[0.0, 0.62], [0.09, 0.66], [0.12, 0.72], [0.22, 0.98], [0.3, 1.06], [0.36, 1.02], [0.41, 0.96], [0.485, 1.0], [0.56, 1.1], [0.7, 1.32], [0.85, 1.52], [0.95, 1.55]]); // by height for a 1.73 m body, times the knee radius
export const legRadius = (b, y) => legR((y * 1.73) / b.h) * 0.0505 * (b.limb || 1) * (b.h / 1.73) ** 0.9 * (female(b) ? 1.02 : 1);
export const legAxis = (b, s, y) => { const t = sat((b.thY - y) / (b.thY - b.anY)), yy = (y * 1.73) / b.h; return [s * lerp(b.legX, b.legX + 0.006, t), y, (0.004 - 0.016 * gauss(yy - 0.32, 0.1) - 0.02 * smooth(0.2, 0.08, yy)) * (b.h / 1.73)]; };
export function legW(b, s) { const L = s > 0 ? 'L' : 'R', n = (x) => x + L; return chainW([[0.0, { [n('foot')]: 1 }], [b.anY - 0.01, { [n('foot')]: 0.8, [n('shin')]: 0.2 }], [b.anY + 0.045, { [n('shin')]: 1 }], [b.knY - 0.05, { [n('shin')]: 0.95, [n('thigh')]: 0.05 }], [b.knY, { [n('shin')]: 0.5, [n('thigh')]: 0.5 }], [b.knY + 0.05, { [n('shin')]: 0.05, [n('thigh')]: 0.95 }], [b.thY - 0.1, { [n('thigh')]: 1 }], [b.thY - 0.02, { [n('thigh')]: 0.75, hips: 0.25 }], [b.thY + 0.05, { [n('thigh')]: 0.3, hips: 0.7 }]]); }
export const legRing = (b, s, y, rx, rz = rx) => { const c = legAxis(b, s, y); return Array.from({ length: RN }, (_, i) => { const a = (i / RN) * Math.PI * 2; return [c[0] + Math.sin(a) * rx, y, c[2] + Math.cos(a) * rz]; }); };
// Bare leg between two heights
export function leg(c, b, s, y0, y1, o = {}) {
  const W = legW(b, s), m = o.mat || [MAT.SKIN, 0, 1, 0]; const ys = [y0]; for (const t of [0.09, 0.16, 0.24, 0.32, 0.4, 0.45, 0.485, 0.52, 0.6, 0.72, 0.84]) { const y = (t * b.h) / 1.73; if (y > y0 + 0.02 && y < y1 - 0.02) ys.push(y); } ys.push(y1); let prev = null, pv = 0;
  for (const y of ys) { const r = legRadius(b, y) + (o.add || 0); const R = c.ring(legRing(b, s, y, r * 0.97, r * 1.03), W(y), { l: 0.9 }); if (prev) c.bridge(prev, R, pv, y, { mat: m, u: (i) => 5 + i / RN }); prev = R; pv = y; } return prev;
}

// ---- feet and shoes: plan outline rings that rise from the sole to the ankle
const PLAN = [[0.0, 1.0, 0], [0.62, 0.93, 1], [1.0, 0.68, 1], [0.98, 0.42, 1], [0.74, 0.1, 1], [0.66, -0.2, 1], [0.0, -0.36, 0], [-0.62, -0.2, 1], [-0.62, 0.1, 1], [-0.86, 0.44, 1], [-0.96, 0.7, 1], [-0.68, 0.93, 1]]; // x outward half widths, z share of the front length; 12 points from the toe, outer side first
export function footW(b, s) { const L = s > 0 ? 'L' : 'R'; return (p) => { const t = smooth(b.foot * 0.085, b.foot * 0.125, p[2]); return { ['foot' + L]: 1 - t, ['toe' + L]: t }; }; }
const plan = (b, s, y, o) => { const F = 0.182 * b.foot, w = (o.w ?? 0.045) * b.foot, cx = b.legX + 0.008 * b.foot; const pts = PLAN.map(([x, z]) => [s * (cx + x * w), y + (z > 0.6 ? (o.toe || 0) * smooth(0.6, 1, z) : 0), z * F * (z > 0 ? 1 : 1.12) - 0.012 * b.foot]); return s > 0 ? pts : [pts[0], ...pts.slice(1).reverse()]; };
// kind: 'sneaker' | 'shoe' | 'bare' | 'chappal' | 'boot'
export function foot(c, b, s, kind = 'sneaker', o = {}) {
  const W = footW(b, s), k = b.foot, L = s > 0 ? 'L' : 'R'; const up = kind === 'bare' || kind === 'chappal' ? [MAT.SKIN, 0, 1, 0] : kind === 'sneaker' ? [MAT.PLAIN, pal(o.up || 'tan'), 1, 0] : [MAT.LEATHER, pal(o.up || 'black'), 1, 0]; const sole = [MAT.PLAIN, pal(o.sole || (kind === 'sneaker' ? 'rubber' : kind === 'chappal' ? 'blue' : 'black')), 1, 0]; const lift = kind === 'bare' ? 0 : kind === 'chappal' ? 0.014 : 0.02;
  const R = (y, o, f, w = W) => { let p = plan(b, s, y * k, o); if (f) p = p.map((q, i) => f(q, i)); return c.ring(p, w, { l: 0.9 }); }; const toe = 0.007 * k;
  if (kind !== 'bare') { const flat = kind === 'chappal'; const w = flat ? 0.047 : 0.0475; const a = R(0.002, { w: w * 0.94, toe: toe * 1.5 }), a2 = R(0.0045, { w, toe: toe * 1.4 }), d = R(lift, { w: w * 1.0, toe: toe * 1.2 }); c.cap(a, { flip: true, mat: sole }); c.bridge(a, a2, 0, 0.1, { mat: sole }); c.bridge(a2, d, 0.1, 0.3, { mat: sole }); if (flat) { const e = R(lift + 0.001, { w: w * 0.9, toe: toe * 1.2 }); c.bridge(d, e, 0.3, 0.32, { mat: sole }); c.cap(e, { mat: sole }); } else { const e = R(lift + 0.001, { w: 0.0425, toe: toe * 1.2 }, (q) => [q[0], q[1], q[2] * 0.985]); c.bridge(d, e, 0.3, 0.32, { mat: sole }); } }
  const an = legAxis(b, s, b.anY), open = kind === 'boot' ? 0.16 : kind === 'bare' || kind === 'chappal' ? 0.115 : 0.088; const w0 = kind === 'bare' || kind === 'chappal' ? 0.04 : 0.0435, y0 = lift + (kind === 'bare' ? 0.003 : 0.0005);
  const lerpTo = (t, y, r) => (q) => { const dx = q[0] - an[0], dz = q[2] - an[2]; const l = Math.hypot(dx, dz) || 1, tx = an[0] + (dx / l) * r, tz = an[2] + (dz / l) * r * 1.18; const fr = smooth(0.0, 0.16 * k, q[2]); return [lerp(q[0], tx, t), lerp(q[1], y * k, 1) - fr * (1 - t) * 0.012 * k, lerp(q[2], tz, t)]; };
  const r0 = R(y0, { w: w0, toe }), r1 = R(y0 + 0.016, { w: w0 * 1.04, toe: toe * 0.8 }), r2 = R(0, { w: w0 }, lerpTo(0.16, y0 + 0.036, 0.04 * k)), r3 = R(0, { w: w0 }, lerpTo(0.58, y0 + 0.055, 0.038 * k)); const sh = { ['shin' + L]: 0.35, ['foot' + L]: 0.65 }, r4 = R(0, { w: w0 }, lerpTo(0.94, Math.max(0.082, open * 0.86), 0.036 * k), sh), r5 = R(0, { w: w0 }, lerpTo(1, open, 0.0345 * k), { ['shin' + L]: 0.8, ['foot' + L]: 0.2 });
  if (kind === 'bare') c.cap(r0, { flip: true, mat: up }); c.bridge(r0, r1, 0, 0.2, { mat: up }); c.bridge(r1, r2, 0.2, 0.4, { mat: up }); c.bridge(r2, r3, 0.4, 0.65, { mat: up }); c.bridge(r3, r4, 0.65, 0.9, { mat: up }); c.bridge(r4, r5, 0.9, 1, { mat: up });
  if (kind === 'sneaker') { // rubber toe cap and laces
    const cap2 = [MAT.PLAIN, pal(o.sole || 'rubber'), 1, 0], n = r0.length, at = (r, i, d) => { const p = c.pos(r[(i + n) % n]); const l = Math.hypot(p[0] - (b.legX + 0.008 * k) * s, p[2] - 0.08 * k) || 1; return c.v([p[0] + ((p[0] - (b.legX + 0.008 * k) * s) / l) * d, p[1] + d * 0.6, p[2] + ((p[2] - 0.08 * k) / l) * d], W(p), { l: 0.7 }); }; const q0 = [], q1 = [], q2 = []; for (let i = -2; i <= 2; i++) { q0.push(at(r0, i, 0.0025)); q1.push(at(r1, i, 0.0032)); q2.push(at(r2, i, 0.0026)); } const f = (a, b2) => { for (let i = 0; i < 4; i++) c.quad(a[i], a[i + 1], b2[i + 1], b2[i], null, cap2); }; f(q0, q1); f(q1, q2);
    for (let j = 0; j < 4; j++) { const z = (0.108 - j * 0.02) * k, y = (0.066 + j * 0.0072) * k + lift * 0.35, x = s * (b.legX + 0.007 * k), w = (0.019 - j * 0.0012) * k, t = 0.0026 * k; const P = (dx, dy, dz) => c.v([x + dx, y + dy - Math.abs(dx) * 0.32, z + dz], W([x, y, z]), { l: 0.45 }); const A = [P(-w, 0, 0.004), P(-w, t, 0), P(-w, 0, -0.004)], M = [P(0, t * 0.6, 0.004), P(0, t * 2, 0), P(0, t * 0.6, -0.004)], Z = [P(w, 0, 0.004), P(w, t, 0), P(w, 0, -0.004)]; for (const [a, d] of [[A, M], [M, Z]]) for (let q = 0; q < 2; q++) c.quad(a[q], d[q], d[q + 1], a[q + 1], null, [MAT.PLAIN, pal('white'), 1, 0]); } }
  if (kind === 'chappal') for (const q of [1, -1]) strap(c, b, s, q, lift, o.strap); return c;
}
// Y-shaped strap of a rubber sandal
function strap(c, b, s, q, lift, col) { const k = b.foot, cx = s * (b.legX + 0.008 * k), W = footW(b, s), m = [MAT.LEATHER, pal(col || 'blue'), 1, 0]; const P = [[cx - s * 0.012 * k, lift * k + 0.03 * k, 0.138 * k], [cx + q * 0.014 * k, 0.066 * k, 0.1 * k], [cx + q * 0.036 * k, 0.05 * k, 0.05 * k], [cx + q * 0.044 * k, 0.018 * k, 0.012 * k]]; let prev = null; P.forEach((p, i) => { const w = 0.009 * k, t = 0.0045 * k; const R = c.ring([[p[0], p[1] + t, p[2] + w], [p[0] + q * t, p[1] + t, p[2] - w], [p[0], p[1] - t, p[2] - w], [p[0] - q * t, p[1] - t, p[2] + w]], W, { l: 0.6 }); if (prev) for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; const f = [prev[j], prev[j2], R[j2], R[j]]; c.quad(...(q > 0 ? f : f.reverse()), null, m); } prev = R; }); }
