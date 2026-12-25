// Garments made from the cutters in clothes.js, wraps.js and sheets.js. Each takes (x, o); see parts.js.
// Order matters: put on what lies underneath first, since belts, straps and saris lie on whatever is already there.
import { MAT, pal, V, lerp, smooth } from './kit.js';
import { arm, trunk, trunkW, armFrame, armRing, armW, armRadius } from './body.js';
import { top, trousers, collar, neckBand } from './clothes.js';
import { legCloth, tube, sariSkirt, lungi, skirt, dhuti } from './wraps.js';
import { pallu, around, tucked, scarf } from './sheets.js';
import { chain, sheet, ribbon, belt, cut, hull } from './drape.js';
import { hood } from './heads.js';
import { FL } from './folds.js';

const M = { a: MAT.CLOTHA, b: MAT.CLOTHB, c: MAT.CLOTHC, d: MAT.CLOTHD, own: MAT.PLAIN, sari: MAT.SARI }; export const mat = (s, f = 0, d = 'a') => (typeof s === 'number' ? [MAT.PLAIN, s, 1, 0] : [M[s || d], f, 1, 0]);
const both = (f) => { f(1); f(-1); };
// weights for a long hem: trunk above the hips, both legs below
const longW = (x, share) => { const W = trunkW(x.b), L = legCloth(x.b, share, x.b.hipY + 0.02); return (p) => (p[1] > x.b.hipY ? W(p[1]) : L(p)); };
// Strip of cloth down the front with its buttons, from the neck to y0
function placket(x, y0, o = {}) {
  const { b, k } = x; if (x.lod < 1) return; const W = trunkW(b), w = (o.w ?? 0.013) * k, cx = (o.cx ?? 0.002) * k, yT = b.shY + (o.top ?? 0.012) * k, zT = o.zT ?? 0.06 * k, n = 9; const G = [-1, 1].map((s) => chain(x, [cx + s * w, y0], [cx + s * w, yT, zT], 1, 0.0022 * k, n)); x.cage((c) => { sheet(c, G, { mat: o.mat, th: 0.002 * k, single: true, uv: (i, j) => [i * 0.03, 0.9 + j * 0.01], w: (p) => (o.legs && p[1] < b.hipY ? o.legs(p) : W(p[1])), line: () => 0.35 }); }, 1);
  if (x.lod < 2) return; const L = chain(x, [cx, y0], [cx, yT, zT], 1, 0.0035 * k, 40), step = 0.078 * k; let d = 0.02 * k; x.cage((c) => { for (let i = L.length - 2, a = 0; i > 1; i--) { a += V.len(V.sub(L[i], L[i + 1])); if (a < d) continue; d += step; const p = L[i], r = 0.0052 * k, q = V.norm(V.sub(L[i + 1], L[i - 1])), nn = V.norm(V.cross([1, 0, 0], q)); const R = c.ring([0, 1, 2, 3, 4, 5].map((j) => { const t = (j / 6) * Math.PI * 2; return V.add(V.mad(p, [1, 0, 0], Math.cos(t) * r), V.mul(q, Math.sin(t) * r)); }), W(p[1]), { l: 0.35 }); const R2 = c.ring(R.map((g) => V.mad(c.pos(g), nn, 0.0022 * k)), W(p[1]), { l: 0.35 }); c.bridge(R, R2, 0, 1, { mat: o.button || [MAT.PLAIN, pal('cream'), 1, 0] }); c.cap(R2, { mat: o.button || [MAT.PLAIN, pal('cream'), 1, 0] }); } }, 0);
}
const sleeves = (x, o) => { const k = x.k; if (o.sleeve !== undefined) return o.sleeve; const L = o.len || 'half', loose = o.loose ?? 0; return { half: { len: 0.235 * k, r0: 0.074 + loose, r1: 0.071 + loose }, short: { len: 0.17 * k, r0: 0.068 + loose, r1: 0.064 + loose }, full: { len: 0.505 * k, r0: 0.072 + loose, r1: 0.044 + loose * 0.8, pow: 1.1 }, three: { len: 0.375 * k, r0: 0.066 + loose, r1: 0.052 + loose }, roll: { len: 0.31 * k, r0: 0.074 + loose, r1: 0.062 + loose, roll: 0.045 }, none: null }[L]; };

export const WARD = {
  // the bare trunk (under vests, blouses, shawls)
  skin(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: b.hipY + (o.hem ?? 0.018) * k, ease: 0.001, drape: 0, neck: { wide: -0.012 }, sleeve: { len: 0.13 * k, r0: 0.02, r1: 0.02, pow: 1, open: true, min: 0 }, mat: [MAT.SKIN, 0, 1, 0], matS: [MAT.SKIN, 0, 1, 0] }); both((s) => arm(c, b, s, 0.13 * k, { ...o, ...(o.clay ? { mat2: mat(pal(o.clay)) } : {}), lod: x.lod, prev: R.arms[s > 0 ? 0 : 1] })); }); },
  // shirt: len half | full | roll, tuck. slot of the cloth
  shirt(x, o) {
    const { b, k } = x, tuck = o.tuck, S = sleeves(x, o), full = S && S.len > 0.4 * k, m = mat(o.slot, FL.SHIRT), hem = tuck ? b.hipY + 0.05 * k : (o.hem ?? 0.8) * k; let R; x.cage((c) => { R = top(c, x.body, { hem, tuck, ease: o.ease ?? (tuck ? 0.02 : 0.024), drape: tuck ? 0.55 : 0.88, flare: tuck ? 0 : 0.04, tail: tuck ? null : (a) => (0.03 * Math.sin(a) ** 2 - 0.012) * k, neck: o.neck, sleeve: S, mat: m, matS: mat(o.slot, full ? FL.SLEEVEL : FL.SLEEVE) }); collar(c, x.body, R, { lay: o.lay ?? (o.tie ? 0 : 0.35), mat: mat(o.slot, 0) }); }, x.lod, null, tuck ? { gap: 0.002 } : { low: 0.2, span: 30, gap: 0.005 }); x.info.hang = R.hang; if (!o.plain) placket(x, hem + 0.012 * k, { mat: mat(o.slot, 0), top: o.tie ? 0.018 : 0.004, zT: 0.066 * k }); if (o.pocket !== false && x.lod > 1) pocket(x, o); if (o.lapels) epaulettes(x, o);
  },
  // long shirt of cotton: panjabi for men, kurta or kurti for women
  kurta(x, o) {
    const { b, k } = x, w = b.base === 'woman' || x.body === 'woman', S = sleeves(x, { len: w ? 'three' : 'full', loose: w ? 0 : 0.012, ...o }), hem = (o.hem ?? (w ? 0.52 : 0.565)) * k, m = mat(o.slot, FL.KURTA), LW = longW(x, o.free ?? 0.14); let R; x.cage((c) => { R = top(c, x.body, { hem, ease: o.ease ?? (w ? 0.016 : 0.028), drape: o.drape ?? (w ? 0.6 : 0.95), flare: o.flare ?? (w ? 0.16 : 0.10), slit: (o.slit ?? 0.80) * k, neck: o.neck || (w ? { wide: 0.014, drop: 0.045 } : { drop: 0.004 }), sleeve: S, mat: m, matS: mat(o.slot, S && S.len > 0.4 * k ? FL.SLEEVEL : FL.SLEEVE), legs: LW }); neckBand(c, x.body, R, { mat: mat(o.trim || o.slot, 0), h: w ? 0.007 : 0.026 }); }, x.lod, null, { low: 0.42, span: 40, gap: 0.006 }); x.info.hang = R.hang; if (!w || o.placket) placket(x, b.shY - 0.24 * k, { mat: mat(o.trim || o.slot, 0), top: w ? -0.04 : 0.012, zT: (w ? 0.085 : 0.062) * k, w: 0.011 }); else if (o.yoke !== false && x.lod > 1) placket(x, b.shY - 0.2 * k, { mat: mat(o.trim || o.slot, 0), top: -0.045, zT: 0.088 * k, w: 0.009, button: mat(o.trim || o.slot, 0) });
  },
  // cotton vest without sleeves; sweater: the same cut, thick and worn over a shirt
  vest(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: o.hem ? o.hem * k : x.b.hipY - 0.01 * k, tuck: !o.hem, ease: o.ease ?? 0.007, drape: o.drape ?? 0.4, vest: 1, neck: {}, sleeve: null, mat: mat(o.slot, FL.TEE) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.004 }); }, x.lod, null, { gap: 0.0045 }); },
  sweater(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.86) * k, ease: 0.036, drape: 0.8, vest: -1, neck: {}, sleeve: null, mat: mat(o.slot, FL.TEE) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.01 }); }, x.lod, null, { gap: 0.006 }); },
  cardigan(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.80) * k, ease: 0.032, drape: 0.9, flare: 0.04, open: { top: 0.42, hem: 0.5 }, neck: { drop: 0.03, wide: 0.01 }, sleeve: { len: 0.49 * k, r0: 0.074, r1: 0.05 }, mat: mat(o.slot, FL.SHIRT), matS: mat(o.slot, FL.SLEEVEL) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.008, open: true }); }, x.lod, null, { gap: 0.006 }); },
  // tight short blouse under a sari
  blouse(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: b.shY - (o.long ?? 0.305) * k, ease: 0.005, drape: 0.0, neck: { drop: 0.05, wide: 0.02, back: 0.045 }, sleeve: { len: (o.sleeve ?? 0.175) * k, r0: 0.05, r1: 0.043, min: 0.0055 }, mat: mat(o.slot || 'c', 0), matS: mat(o.slot || 'c', FL.SLEEVE) }); neckBand(c, x.body, R, { mat: mat(o.slot || 'c', 0), h: 0.004 }); }, Math.min(x.lod, 1)); },
  frock(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.44) * k, ease: 0.014, drape: 0.5, flare: o.flare ?? 0.55, sleeve: sleeves(x, { len: 'short', ...o }), neck: { drop: 0.02, wide: 0.006 }, mat: mat(o.slot, FL.SKIRT), matS: mat(o.slot, FL.SLEEVE), legs: longW(x, 0.6) }); neckBand(c, x.body, R, { mat: mat(o.trim || o.slot, 0), h: 0.008 }); }); void b; },
  // ----- legs
  trousers(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: 0.045 * k, ease: 0.014, thigh: 0.094, knee: 0.076, foot: 0.072, break: 0.6, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP), ...num(o, k) })); },
  shorts(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: (o.hem ?? 0.5) * k, ease: 0.016, thigh: 0.102, knee: 0.095, foot: 0.092, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP) })); },
  salwar(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: 0.055 * k, ease: 0.016, thigh: 0.108, knee: 0.092, foot: 0.066, break: 0.5, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP), ...num(o, k) })); },
  leggings(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: (o.hem ?? 0.085) * k, ease: 0.006, thigh: 0.078, knee: 0.056, foot: 0.041, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP) })); },
  // ----- wraps
  sari(x, o) {
    const d = o.drape || 'nivi', P = { nivi: {}, pinned: { sh: [0.132, 0.07], end: [0.16, 0.03, 0.60], fold: 0.008 }, bengali: { end: [0.18, 0.0, 0.82] }, work: {} }[d]; sariSkirt(x, d === 'bengali' ? { pleats: false, ...o } : d === 'work' ? { hem: 0.14, hemW: 0.165, hemF: 0.125, hemB: 0.125, ...o } : o); if (d === 'work') tucked(x, o.pallu); else pallu(x, { ...P, ...o.pallu }); if (d === 'bengali') around(x, o);
    if (o.head) hood(x, { closed: false, mat: [MAT.SARI, FL.SOFT, 1, 0], off: o.bun ? 0.085 : 0.075, bun: o.bun ?? 0.05, ...(typeof o.head === 'object' ? o.head : {}) });
  },
  lungi(x, o) { lungi(x, o); }, skirt(x, o) { skirt(x, o); }, dhuti(x, o) { dhuti(x, o); },
  // dupatta, gamchha, shawl, namabali: cloth over one shoulder or both
  scarf(x, o) { scarf(x, { ...o, mat: mat(o.slot || 'd', FL.WRAP) }); },
  hijab(x, o) { hood(x, { mat: mat(o.slot || 'c', FL.SOFT), closed: true, ...o }); },
  robe(x, o) { const { k } = x; x.cage((c) => { top(c, x.body, { hem: (o.hem ?? 0.05) * k, ease: 0.04, drape: 1, flare: o.flare ?? 0.32, sleeve: { len: 0.5 * k, r0: 0.085, r1: 0.082, pow: 1 }, mat: mat(o.slot, FL.KURTA), matS: mat(o.slot, FL.SLEEVEL), legs: longW(x, 0.35) }); }); },
  // monk or priest: cloth thrown over the left shoulder, the right one bare
  chadar(x, o) { const { b } = x, h = b.hipY / x.k; pallu(x, { sh: [0.17, 0.045], end: [0.19, -0.06, h - 0.14], ...o }); },
};
const num = (o, k) => { const q = {}; for (const n of ['hem', 'waist']) if (o[n] !== undefined) q[n] = o[n] * k; for (const n of ['ease', 'thigh', 'knee', 'foot', 'break', 'cuff']) if (o[n] !== undefined) q[n] = n === 'cuff' ? o[n] : o[n]; return q; };
// breast pocket on their left side; a pen for clerks
function pocket(x, o) { const { b, k } = x, W = trunkW(b), y1 = b.shY - 0.115 * k, y0 = y1 - 0.095 * k; const G = [0.042, 0.108].map((sx) => { const L = chain(x, [sx * k, y0 - 0.05 * k], [sx * k, b.shY + 0.0 * k, 0.05 * k], 1, 0.003 * k, 30); return [0, 0.5, 1].map((t) => { const y = lerp(y0, y1, t) - (t === 0 ? 0 : 0); let p = L[0]; for (const q of L) if (Math.abs(q[1] - y) < Math.abs(p[1] - y)) p = q; return [p[0], y, p[2]]; }); }); G.splice(1, 0, G[0].map((p, i) => [(p[0] + G[1][i][0]) / 2, p[1] - (i === 0 ? 0.008 * k : 0), (p[2] + G[1][i][2]) / 2 + 0.002 * k])); x.cage((c) => sheet(c, G, { mat: mat(o.slot, 0), th: 0.0015 * k, single: true, uv: (i, j) => [0.12 + i * 0.03, 0.8 + j * 0.045], w: (p) => W(p[1]), line: () => 0.45 }), 1); if (o.pen) { const p = V.mix(G[1][2], G[2][2], 0.55); x.cage((c) => { const R = (y, r) => c.ring([0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2; return [p[0] + Math.sin(a) * r, y, p[2] + 0.002 * k + Math.cos(a) * r]; }), W(y1), { l: 0.4 }); const A = [R(y1 - 0.03 * k, 0.003), R(y1 + 0.028 * k, 0.0035)]; c.bridge(A[0], A[1], 0, 1, { mat: [MAT.PLAIN, pal(o.pen === true ? 'blue' : o.pen), 1, 0] }); c.cap(A[1], { mat: [MAT.PLAIN, pal(o.pen === true ? 'blue' : o.pen), 1, 0] }); }, 0); } }
function epaulettes(x, o) { const { b, k } = x; if (!x.lod) return; both((s) => { const G = [-0.045, -0.005].map((z) => [0.075, 0.105, 0.135].map((q) => { let m = b.shY; for (const [a, y] of cut(x.s, [0, 0, z * k], [0, 0, 1], [1, 0, 0], [0, 1, 0])) if (Math.abs(a - s * q * k) < 0.008) m = Math.max(m, y); return [s * q * k, m + 0.004 * k, z * k]; })); x.cage((c) => sheet(c, G, { mat: mat(o.slot, 0), th: 0.003 * k, single: true, out: () => [0, 1, 0], uv: () => [0.1, 0.1], w: () => ({ chest: 0.5, [s > 0 ? 'clavL' : 'clavR']: 0.5 }) }), 1); }); }
void tube; void ribbon; void belt; void hull; void arm; void armFrame; void armRing; void armW; void armRadius; void smooth; void trunk;
