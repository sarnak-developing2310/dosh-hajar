// Garments as cages. UVs are in metres (scaled to a 1.73 m body), so prints and folds keep their size: trunk u runs once round (0..1 m), v is height.
import { Cage, MAT, V, curve, lerp, smooth, gauss, clamp, mixW, sat } from './kit.js';
import { BODIES } from '../rig.js';
import { trunk, trunkW, armFrame, armAt, armRing, armW, armRadius, legRing, legW, legAxis, legRadius, RN } from './body.js';
import { FL } from './folds.js';

// Rings over the shoulder for a man, left half from the front (0) to the back (8): offsets from the shoulder joint height; x and z in metres
const SH = [[0, -0.042, 0.112], [0.065, -0.039, 0.112], [0.125, -0.029, 0.098], [0.170, -0.004, 0.045], [0.186, 0.014, -0.012], [0.172, 0.0, -0.07], [0.125, -0.014, -0.108], [0.065, -0.004, -0.115], [0, -0.002, -0.115]];
const IN = [[0, -0.009, 0.095], [0.045, -0.004, 0.092], [0.082, 0.011, 0.075], [0.112, 0.034, 0.03], [0.124, 0.045, -0.018], [0.112, 0.04, -0.062], [0.08, 0.042, -0.092], [0.042, 0.042, -0.102], [0, 0.042, -0.104]];
const NK = [[0, 0.021, 0.053], [0.025, 0.026, 0.05], [0.046, 0.039, 0.038], [0.06, 0.056, 0.012], [0.066, 0.064, -0.02], [0.06, 0.066, -0.05], [0.045, 0.069, -0.072], [0.024, 0.071, -0.081], [0, 0.072, -0.084]];
// a point on the shoulders between the neck (r = 0), the line above the armhole (1) and the armhole (2)
const skinAt = (i, r) => (r < 1 ? NK[i].map((v, j) => lerp(v, IN[i][j], r)) : IN[i].map((v, j) => lerp(v, SH[i][j], r - 1)));
// edges of a vest as such r values, front to back: [neck line, middle of the strap, outer edge]; the same for a sweater with a V neck
const VEST = [[1.3, 1.65, 2], [1.12, 1.5, 1.92], [0.72, 1.02, 1.42], [0.44, 0.68, 0.94], [0.36, 0.58, 0.82], [0.44, 0.68, 0.96], [0.6, 1.0, 1.5], [0.7, 1.3, 1.92], [0.76, 1.4, 2]], SWEAT = [[1.72, 1.86, 2], [1.16, 1.55, 2], [0.66, 1.2, 1.9], [0.34, 0.95, 1.62], [0.24, 0.85, 1.5], [0.26, 0.9, 1.65], [0.22, 1.0, 1.95], [0.2, 1.05, 2], [0.2, 1.1, 2]];
const tab = (T, f) => { const i = Math.min(7, Math.floor(f)), t = f - i; return T[i].map((v, k) => lerp(v, T[i + 1][k], t)); };

// Upper garment. o: hem (y), ease, drape 0..1 (how straight it hangs from the chest), flare, bust, slit (y),
//   neck { drop, wide, back, deep }, sleeve { len (metres along the arm), r0, r1, roll } or null, open { top, hem } angles of an open front, mat, matS
export function top(c, body, o) {
  const b = BODIES[body], k = b.h / 1.73, T = trunk(body), W = trunkW(b), kx = b.shX / 0.163, sy = b.shY, m = o.mat || [MAT.CLOTHA, FL.TEE, 1, 0], ms = o.matS || [m[0], FL.SLEEVE, 1, 0]; const n = 16, ease = o.ease ?? 0.014; const nk = { drop: 0, wide: 0, back: 0, ...(o.neck || {}) }, vv0 = o.vest || 0, ve = vv0 > 0 ? 1 : 0, TV = vv0 > 0 ? VEST : vv0 < 0 ? SWEAT : null, SHV = TV ? TV.map((r, i) => skinAt(i, r[2])) : SH, INV = TV ? TV.map((r, i) => skinAt(i, r[1])) : IN, NKV = TV ? TV.map((r, i) => skinAt(i, r[0])) : NK;
  const open = o.open, N = open ? 17 : 16, half = (i) => (i <= 8 ? i : 16 - i), side = (i) => (i <= 8 ? 1 : -1); // column -> 0..8 on its own side
  const yPit = sy - 0.119 * k, wide = curve([[0, 1], [1, 1]]); void wide;
  // cloth hangs from the widest point above it
  const hang = (y, a) => { if (o.tuck && y < o.hem + 0.10 * k) { const q = T(y, a, 0.003), r = hang0(o.hem + 0.10 * k, a), t = smooth(o.hem + 0.005 * k, o.hem + 0.10 * k, y); return [lerp(q[0], r[0], t), y, lerp(q[2], r[2], t)]; } return hang0(y, a); }, hang0 = (y, a) => { const p = T(y, a, ease), top0 = Math.min(yPit, y + 0.5 * k); if (y >= yPit - 0.03 * k) return p; let mx = Math.abs(p[0]), zf = p[2]; for (let q = y; q <= top0; q += 0.03 * k) { const r = T(q, a, ease); mx = Math.max(mx, Math.abs(r[0])); zf = p[2] > 0 ? Math.max(zf, r[2]) : Math.min(zf, r[2]); } const d = o.drape ?? 0.6, fl = 1 + (o.flare || 0) * sat((yPit - y) / (0.7 * k)); return [lerp(p[0], Math.sign(p[0]) * mx, d) * fl, y, lerp(p[2], zf, d) * fl]; };
  const gap = (y) => (open ? lerp(open.hem, open.top, smooth(o.hem, sy, y)) : 0);
  const rows = []; const v = (y) => 0.85 + ((y - yPit) * 1.73) / b.h; const add = (y, f, w, tag) => rows.push({ y, pts: Array.from({ length: N }, (_, i) => f(half(i), side(i), i)), w, tag });
  const ys = o.rows || []; if (!ys.length) { const cnt = Math.max(2, Math.round((yPit - o.hem) / (0.095 * k))); for (let i = 0; i < cnt; i++) ys.push(lerp(o.hem, yPit, i / cnt)); }
  const ang = (h, y) => lerp(gap(y), Math.PI, h / 8);
  for (const y of ys) add(y, (h, s) => { const p = hang(y, ang(h, y)); return [p[0] * s, p[1] + (o.tail ? o.tail(ang(h, y)) * smooth(yPit, o.hem, y) : 0), p[2]]; }, (h, s, p) => (o.legs ? o.legs(p) : W(y)));
  const L = (s) => (s > 0 ? 'L' : 'R'), aw = (s, a, cl, ch) => ({ ['arm' + L(s)]: a, ['clav' + L(s)]: cl, chest: ch });
  const pitZ = [0.052 * k + ease * 0.6, -0.012 * k, -0.074 * k - ease * 0.6];
  add(yPit, (h, s) => { const p = hang(yPit, ang(h, yPit)); if (h === 4) return [s * (0.168 * kx + ease * 0.7), yPit - 0.008 * k, pitZ[1]]; if (h === 3) return [s * (0.157 * kx + ease), yPit, pitZ[0] + 0.012 * k]; if (h === 5) return [s * (0.157 * kx + ease), yPit, pitZ[2] - 0.006 * k]; return [p[0] * s, yPit, p[2]]; }, (h, s) => (h === 4 ? aw(s, 0.3, 0, 0.7) : h === 3 || h === 5 ? aw(s, 0.12, 0, 0.88) : { chest: 1 }));
  for (const [dy, x, a] of [[-0.079, lerp(0.166, 0.145, ve), 0.15 * (1 - ve)], [-0.04, lerp(0.171, 0.122, ve), 0.18 * (1 - ve)]]) { const y = sy + dy * k; add(y, (h, s) => { const p = T(y, ang(h, y), ease); if (h === 3) return [s * (x * kx + ease * 0.6), y, pitZ[0]]; if (h === 5) return [s * (x * kx + ease * 0.6), y, pitZ[2]]; return [p[0] * s, y, p[2]]; }, (h, s) => (h === 3 || h === 5 ? aw(s, a, 0.17, 0.83 - a) : { chest: 1 }), 'arm'); }
  // the shoulder tables are for the slim man: pull their front and back to this trunk
  const yz = sy - 0.04 * k, fz = T(yz, 0)[2] / (0.1008 * k), bz = T(yz, Math.PI)[2] / (-0.1032 * k);
  const over = (Tb, ex, dyf, wf, tag, row) => add(sy, (h, s, i) => { const f = open ? lerp((gap(sy) / Math.PI) * 8 * 1.25, 8, h / 8) : h; const p0 = tab(Tb, f), p = [p0[0], p0[1], p0[2] * lerp(1, p0[2] > 0 ? fz : bz, smooth(0.045, 0.1, Math.abs(p0[2])))], nx = p[0] * kx, l = Math.hypot(nx, p[2]) || 1; const front = smooth(4.6, 0.5, f); return [s * (nx + (nx / l) * ex * 0.55), sy + p[1] * k + ex * 0.75 - dyf(f, front), p[2] * k + (p[2] / l) * ex * 0.75]; }, wf, tag);
  over(SHV, ease, () => 0, (h, s) => (h === 4 ? aw(s, 0.3, 0.5, 0.2) : h === 3 || h === 5 ? aw(s, 0.18, 0.4, 0.42) : h === 2 || h === 6 ? aw(s, 0, 0.2, 0.8) : { chest: 1 }), 'top');
  const wd = nk.wide; over(INV.map((p, i) => [p[0] + wd * 0.45 * smooth(0, 2, i) * smooth(8, 6, i), p[1] - wd * 0.25, p[2]]), ease * 0.9, (f, fr) => nk.drop * 0.35 * fr + nk.back * 0.4 * smooth(4.5, 8, f), (h, s) => (h === 4 ? aw(s, 0, 0.55, 0.45) : h === 3 || h === 5 ? aw(s, 0, 0.45, 0.55) : { chest: 1 }));
  over(NKV.map((p, i) => [p[0] + wd * smooth(-1, 2, i) * smooth(8.5, 6, i), p[1] - wd * 0.55, p[2] + (i < 4 ? nk.drop * 0.3 * (1 - i / 4) : 0) - (i > 4 ? nk.back * 0.12 * ((i - 4) / 4) : 0)]), ease * (TV ? 0.95 : 0.55), (f, fr) => nk.drop * fr + nk.back * smooth(4.5, 8, f), (h, s) => (h >= 3 && h <= 5 ? { chest: 0.55, ['clav' + L(s)]: 0.2, neck: 0.25 } : { chest: 0.8, neck: 0.2 }));
  // vertices
  const id = rows.map((r) => r.pts.map((p, i) => ((r.tag === 'arm' && half(i) === 4) ? -1 : c.v(p, r.w(half(i), side(i), p), { l: 1 }))));
  // side slits: the front and back panels part below this height
  const slitRow = o.slit ? rows.findIndex((r) => r.y > o.slit) : 0; const twin = []; for (let r = 0; r < slitRow; r++) { const t = {}; for (const i of [4, 12]) { const p = c.pos(id[r][i]); c.setPos(id[r][i], [p[0], p[1], p[2] + 0.012 * k]); t[i] = c.v([p[0], p[1], p[2] - 0.012 * k], rows[r].w(4, side(i), p)); } twin.push(t); }
  const get = (r, i, back) => (r < slitRow && back && (i === 4 || i === 12) ? twin[r][i] : id[r][i % N]);
  const uu = (i) => { if (!open) return i / 16; const h = half(i), g = 0.02 + (0.48 * h) / 8; return i <= 8 ? g : 1 - g; };
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < (open ? 16 : 16); i++) {
    const h0 = Math.min(half(i), half(i + 1)), arm = (rows[r].tag === 'arm' || rows[r + 1].tag === 'arm') && (h0 === 3 || h0 === 4); if (arm) continue; const j = i + 1, back = i >= 4 && i < 12, bk2 = j > 4 && j <= 12; void bk2; const y0 = v(Array.isArray(rows[r].pts[i]) ? rows[r].pts[i][1] : rows[r].y), y1 = v(rows[r + 1].pts[i % N][1]), y2 = v(rows[r + 1].pts[j % N][1]), y3 = v(rows[r].pts[j % N][1]);
    c.quad(get(r, i, back), get(r, j, back), get(r + 1, j, back), get(r + 1, i, back), [[uu(i), y0], [uu(j), y3], [uu(j), y2], [uu(i), y1]], m); }
  const R = { pit: rows.findIndex((r) => r.tag === 'arm') - 1, top: rows.findIndex((r) => r.tag === 'top'), neck: rows.length - 1, id, rows, v, uu, hang: (y, a, e = 0) => { const p = hang(y, a), l = Math.hypot(p[0], p[2]) || 1; return [p[0] + (p[0] / l) * e, y, p[2] + (p[2] / l) * e]; } };
  // sleeves grow from the armholes
  if (o.sleeve) for (const s of [1, -1]) { const col = (h) => (s > 0 ? h : 16 - h), g = (r, h) => id[r][col(h)], a = R.pit, t = R.top; const hole = [g(t, 4), g(t, 3), g(a + 2, 3), g(a + 1, 3), g(a, 3), g(a, 4), g(a, 5), g(a + 1, 5), g(a + 2, 5), g(t, 5)]; (R.arms ||= []).push(sleeve(c, b, s, s > 0 ? hole : [hole[0], ...hole.slice(1).reverse()], o.sleeve, ms, k)); }
  return R;
}
function sleeve(c, b, s, hole, o, m, k) {
  const A = armFrame(b, s), W = armW(b, s), L = b.ua + b.fa, r0 = o.r0 ?? 0.066, r1 = o.r1 ?? 0.062; const as = [0.028 * k]; const n = Math.max(2, Math.round(o.len / (0.062 * k))); for (let i = 1; i <= n; i++) as.push(lerp(0.028 * k, o.len, i / n)); let prev = hole, pv = -0.05; const vv = (a) => (a * 1.73) / b.h;
  // extra rings at the elbow so it bends cleanly
  if (o.len > b.ua + 0.05) for (const d of [-0.035, 0, 0.035]) { const a = b.ua + d * k; let near = as.findIndex((q) => Math.abs(q - a) < 0.02 * k); if (near >= 0) as[near] = a; else as.push(a); } as.sort((x, y) => x - y);
  as.forEach((a, i) => { const t = a / o.len, r = Math.max(lerp(r0, r1, Math.pow(t, o.pow ?? 0.8)) * k, armRadius(b, a) + (o.min ?? 0.004)); const drop = -(o.sag ?? 0.004) * k * Math.sin(Math.min(1, t) * Math.PI); const R = c.ring(armRing(A, a, r * (i === 0 ? 1.02 : 1), r * (i === 0 ? 0.97 : 1.02), drop), W(a)); c.bridge(prev, R, vv(pv), vv(a), { mat: m, u: (q) => (q / RN) * 0.4 }); prev = R; pv = a; });
  if (o.open) return prev;
  if (o.roll) { // rolled cuff: the cloth turns back on itself
    const e = o.len, w = o.roll * k, t = 0.0065 * k, r = r1 * k; const q = (a, d) => c.ring(armRing(A, a, r + d, r * 1.02 + d), W(a)); const m2 = o.rollMat || m; const c1 = q(e + 0.002, t * 0.7), c2 = q(e, t * 1.7), c3 = q(e - w * 0.5, t * 2.1), c4 = q(e - w, t * 1.7), c5 = q(e - w - 0.001, -0.002); c.bridge(prev, c1, vv(e), vv(e) + 0.01, { mat: m2, u: (i) => (i / RN) * 0.4 }); let p2 = c1, v2 = vv(e) + 0.01; for (const x of [c2, c3, c4, c5]) { c.bridge(p2, x, v2, v2 + 0.02, { mat: m2, u: (i) => (i / RN) * 0.4 }); p2 = x; v2 += 0.02; } }
  else { const e = o.len, r = r1 * k; const inn = c.ring(armRing(A, e - 0.02 * k, r - 0.006, r * 1.02 - 0.006), W(e - 0.02), { ao: 0.45 }); const lip = c.ring(armRing(A, e + 0.0005, r - 0.003, r * 1.02 - 0.003), W(e), { ao: 0.7 }); c.bridge(prev, lip, vv(e), vv(e) + 0.002, { mat: m, u: (q) => (q / RN) * 0.4 }); c.bridge(lip, inn, vv(e), vv(e) + 0.02, { mat: m, u: (q) => (q / RN) * 0.4 }); }
}

// Ribbed neck of a T-shirt or kurta: a narrow standing band on the neck ring
export function neckBand(c, body, R, o = {}) { const k = BODIES[body].h / 1.73, ring = R.id[R.neck], h = (o.h ?? 0.012) * k, m = o.mat || [MAT.CLOTHA, 0, 1, 0]; const mk = (dx, dy, ao = 1) => ring.map((i) => { const p = c.pos(i), l = Math.hypot(p[0], p[2] + 0.018) || 1; return c.v([p[0] + (p[0] / l) * dx, p[1] + dy, p[2] + ((p[2] + 0.018) / l) * dx], o.w || { chest: 0.7, neck: 0.3 }, { ao, l: 0.8 }); }); const a = mk(0.003 * k, 0.001), b2 = mk(0.001 * k, h * 0.7), d = mk(-0.004 * k, h), e = mk(-0.007 * k, h * 0.5, 0.5); const open = !!o.open; for (const [x, y] of [[ring, a], [a, b2], [b2, d], [d, e]]) c.bridge(x, y, 0.95, 0.96, { mat: m, open }); return R; }

// Turned-down shirt collar. Runs from the left front round the back to the right front.
export function collar(c, body, R, o = {}) {
  const k = BODIES[body].h / 1.73, ring = R.id[R.neck], m = o.mat || [MAT.CLOTHA, 0, 1, 0], n = ring.length, closed = n === 16; const seq = closed ? [...Array(17).keys()].map((i) => ring[i % 16]) : ring; const h = (o.h ?? 0.03) * k, fall = (o.fall ?? 0.042) * k; const W = { chest: 0.55, neck: 0.45 };
  const mk = (f, ao) => seq.map((i, q) => { const p = c.pos(i), t = Math.abs(q - (seq.length - 1) / 2) / ((seq.length - 1) / 2), cz = -0.018 * k, l = Math.hypot(p[0], p[2] - cz) || 1; const [d, y, z] = f(t); let sx = Math.sign(p[0]); if (closed && t > 0.99) sx = q === 0 ? 1 : -1; return c.v([p[0] + (p[0] / l) * d + (o.spread ?? 0.006) * k * smooth(0.85, 1, t) * sx, p[1] + y, p[2] + ((p[2] - cz) / l) * d + (z || 0)], W, { ao, l: 0.9 }); });
  const lay = o.lay ?? 0; const base = mk(() => [0.0, -0.004 * k], 1), topIn = mk((t) => [lerp(-0.009, -0.003 + 0.01 * lay, t) * k, h * lerp(1, 0.66 - 0.4 * lay, smooth(0.45, 1, t))], 0.6), crest = mk((t) => [lerp(-0.002, 0.004 + 0.012 * lay, t) * k, h * lerp(1.12, 0.78 - 0.42 * lay, smooth(0.45, 1, t))], 1), out = mk((t) => [lerp(0.012, 0.02 + 0.014 * lay, t) * k, h * lerp(0.4, 0.08 - 0.1 * lay, t), 0], 1), tip = mk((t) => [lerp(0.016, 0.026 + 0.022 * lay, t) * k, h * 0.35 - fall * lerp(0.7, 1.35, smooth(0.62, 1, t)), 0.004 * k * smooth(0.7, 1, t)], 1);
  const go = (a, b2, v0, v1) => { for (let i = 0; i < seq.length - 1; i++) c.quad(a[i], a[i + 1], b2[i + 1], b2[i], [[i / 16, v0], [(i + 1) / 16, v0], [(i + 1) / 16, v1], [i / 16, v1]], m); }; go(base, topIn, 0.96, 0.98); go(topIn, crest, 0.98, 0.985); go(crest, out, 0.985, 0.99); go(out, tip, 0.99, 1.0); return { tip, crest };
}

// Trousers. o: waist, hem (y), ease, thigh, knee, foot (radii for the man), cuff height, mat
export function trousers(c, body, o = {}) {
  const b = BODIES[body], k = b.h / 1.73, T = trunk(body), W = trunkW(b), m = o.mat || [MAT.CLOTHB, FL.LEG, 1, 0], mh = o.matH || [m[0], FL.HIP, 1, 0]; const waist = o.waist ?? b.hipY + 0.075 * k, cr = (o.crotch ?? 0.795) * k, ease = o.ease ?? 0.012; const Vh = (y) => (y * 1.73) / b.h;
  const ys = [waist, lerp(waist, cr, 0.28), lerp(waist, cr, 0.6), lerp(waist, cr, 0.86)].reverse(); const rows = ys.map((y, r) => c.ring(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, p = T(y, a, ease * (r === 3 ? 0.5 : 1)); return r === 0 ? [p[0] * 1.02, p[1] - 0.012 * k * (1 - Math.abs(Math.sin(a))), p[2]] : p; }), (p, i) => { const s = p[0] > 0 ? 'L' : 'R', a = Math.abs(p[0]) / (0.16 * k); const w = W(y); return r < 2 ? mixW(w, { ['thigh' + s]: 1 }, (r === 0 ? 0.42 : 0.2) * smooth(0.1, 0.6, a)) : w; }));
  for (let r = 0; r < 3; r++) c.bridge(rows[r], rows[r + 1], Vh(ys[r]) - 0.3, Vh(ys[r + 1]) - 0.3, { mat: mh });
  if (o.waistIn !== false) { const inn = c.ring(rows[3].map((i) => { const p = c.pos(i); return [p[0] * 0.95, p[1] - 0.012 * k, p[2] * 0.94]; }), W(waist), { ao: 0.5 }); c.bridge(rows[3], inn, Vh(waist), Vh(waist) + 0.01, { mat: mh }); }
  const C0 = c.v([0, cr - 0.004 * k, -0.012 * k], { hips: 0.5, thighL: 0.25, thighR: 0.25 }), b0 = rows[0]; const legs = []; const kr = curve([[0, o.foot ?? 0.062], [0.1, o.foot ?? 0.062], [0.3, lerp(o.foot ?? 0.062, o.knee ?? 0.068, 0.6)], [0.488, o.knee ?? 0.068], [0.62, lerp(o.knee ?? 0.068, o.thigh ?? 0.09, 0.55)], [0.76, o.thigh ?? 0.09]]);
  for (const s of [1, -1]) {
    const cols = s > 0 ? [2, 3, 4, 5, 6, 7, 8, -1, 0, 1] : [14, 15, 0, -1, 8, 9, 10, 11, 12, 13]; let prev = cols.map((q) => (q < 0 ? C0 : b0[q])), pv = Vh(ys[0]); const LW = legW(b, s), hem = o.hem ?? 0.05 * k; const at = [0.745, 0.67, 0.58, 0.525, 0.488, 0.45, 0.37, 0.27, 0.18].map((y) => y * k).filter((y) => y > hem + 0.03); at.push(hem);
    for (const y of at) { const r = Math.max(kr(Vh(y)) * k * (b.limb || 1), legRadius(b, y) + 0.003); const wob = (o.break || 0) * smooth(0.2, 0.05, Vh(y)); let P = legRing(b, s, y, r, r * 1.04); if (wob) P = P.map((p) => [p[0], p[1], p[2] + wob * 0.012]); if (Vh(y) > 0.72) { const ax = legAxis(b, s, y); P = P.map((p) => [ax[0] + (p[0] - ax[0]) * ((p[0] - ax[0]) * s < 0 ? 0.86 : 1.0), p[1], p[2]]); } const R = c.ring(P, LW(y)); c.bridge(R, prev, Vh(y), pv, { mat: m, u: (q) => (((s > 0 ? q : 10 - q) + 10) % 10.0001) / RN * 0.5 }); prev = R; pv = Vh(y); }
    const r = (o.foot ?? 0.062) * k; const rg = (y, d, ao = 1) => c.ring(legRing(b, s, y, r + d, (r + d) * 1.04), LW(Math.max(y, 0.05)), { ao }); const mc = o.cuffMat || m;
    if (o.cuff) { const h = o.cuff * k, t = 0.005 * k, Q = [rg(hem - 0.002, t * 0.8), rg(hem + 0.001, t * 1.9), rg(hem + h * 0.5, t * 2.2), rg(hem + h, t * 1.8), rg(hem + h + 0.001, 0.0)]; let p = prev, vv = 1.02; for (const q of Q) { c.bridge(p, q, vv, vv + 0.015, { mat: mc, u: (i) => (i / RN) * 0.5, flip: 1 }); p = q; vv += 0.015; } const inn = rg(hem + 0.03 * k, -0.008, 0.4); c.bridge(inn, prev, 1.0, 1.02, { mat: mc }); }
    else { const inn = rg(hem + 0.03 * k, -0.007, 0.4); c.bridge(inn, prev, 1.0, 1.02, { mat: m }); void 0; }
    legs.push(prev); }
  return { rows, legs };
}
