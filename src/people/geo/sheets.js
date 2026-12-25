// Loose cloth laid over finished clothes: the end of a sari in several drapes, dupatta, gamchha, shawl. Every sheet is a set of threads;
// each thread takes the line a taut cloth would take over the body (see drape.js: chain).
import { MAT, V, chainW, curve, lerp, smooth, mixW } from './kit.js';
import { trunkW } from './body.js';
import { chain, sheet, shoulderTop, round, wind } from './drape.js';
import { FL } from './folds.js';

// weights: on the chest like a blouse, on the shoulder with the collar bone, below it on the back the three free bones
function loose(b, s = 1) { const k = b.h / 1.73, y1 = b.shY + 0.02, y2 = b.spineY + 0.12 * k, y3 = b.hipY - 0.06 * k, C = 'clav' + (s > 0 ? 'L' : 'R'); return chainW([[y3 - 0.12 * k, { pal3: 1 }], [y3 + 0.03 * k, { pal3: 0.5, pal2: 0.5 }], [y2 - 0.12 * k, { pal2: 1 }], [y2 + 0.03 * k, { pal2: 0.5, pal1: 0.5 }], [y1 - 0.12 * k, { pal1: 1 }], [y1 - 0.03 * k, { pal1: 0.35, chest: 0.65 }], [y1 + 0.02 * k, { chest: 0.55, [C]: 0.45 }]]); }

const D = Math.PI / 180;
// highest point of the shoulder in a strip round x, so that nothing underneath shows between two threads
const top3 = (x, sx) => Math.max(...[-0.018, 0, 0.018].map((d) => shoulderTop(x, sx + d * x.k)));
// End of a sari: leaves the waist behind, comes round the right side, crosses the front, goes over the left shoulder and hangs down the back.
//   lo, hi: the lower (outer) and upper (inner) edge as [[angle, height above the hips], ...]; heights below 0 on the last key are measured from the shoulder.
//   sh: x of both edges on the shoulder, end: [x lower, x upper, y] behind. n threads; t = 0 is the lower edge
export function pallu(x, o = {}) {
  const { b, k } = x, W = trunkW(b), LW = loose(b), n = x.lod ? o.n || 9 : 5, nw = x.lod ? 10 : 5, n1 = x.lod ? 6 : 3, n2 = x.lod ? 9 : 5, off = (o.off ?? 0.005) * k, Mp = round(x), G = [];
  const S = o.sh || [0.15, 0.045], E = o.end || [0.2, -0.07, 0.6], up = (b.shY - b.hipY) / k, edge = (K) => K.map(([a, y], i) => [a, i === K.length - 1 ? up + y : y]), lo = edge(o.lo || [[-188, 0.05], [-95, 0.05], [-35, 0.06], [6, 0.095], [36, 0.21], [60, -0.18]]), hi = edge(o.hi || [[-188, 0.05], [-150, 0.10], [-98, 0.325], [-45, 0.355], [4, -0.082]]), cl = curve(lo), ch = curve(hi);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), fold = x.lod && i > 0 && i < n - 1 ? (i % 2 ? 1 : -1) * (o.fold ?? 0.0055) * k : 0, path = []; for (let q = 0; q <= 14; q++) { const s = q / 14, aL = lerp(lo[0][0], lo[lo.length - 1][0], s), aH = lerp(hi[0][0], hi[hi.length - 1][0], s); path.push([lerp(aL, aH, t) * D, b.hipY + lerp(cl(aL), ch(aH), t) * k]); }
    const w = wind(Mp, path, nw, (s) => off + fold * smooth(0.1, 0.8, s)), sx = lerp(S[0], S[1], t) * k, R = 0.0065 * k, Q = [sx, top3(x, sx) + 0.001, -0.02 * k], f = chain(x, w[nw - 1], Q, 1, off + fold, n1, { rise: R }), ex = lerp(E[0], E[1], t) * k, ey = (E[2] + (o.slant ?? 0.05) * (t - 0.5)) * k, g = chain(x, [ex, ey], Q, -1, off + fold, n2, { hang: 0.85, rise: R });
    G.push([...w.slice(0, -1), V.mix(w[nw - 1], f[0], 0.5), ...f.slice(1, -1), V.mix(f[n1 - 1], g[n2 - 1], 0.5), ...g.slice(0, -1).reverse()]); }
  const nj = G[0].length, jT = nw + n1 - 2, mid = Math.floor(n / 2), U = [0]; for (let j = 1; j < nj; j++) U.push(U[j - 1] + V.len(V.sub(G[mid][j], G[mid][j - 1]))); const u1 = o.u ?? 5.55, sc = 1 / k;
  x.cage((c) => sheet(c, G, { mat: [MAT.SARI, FL.WRAP, 1, 0], th: 0.004 * k, single: !x.lod, out: (p) => [p[0], p[1] > b.shY - 0.02 * k ? 0.8 : 0, p[2]], uv: (i, j) => [u1 - (U[nj - 1] - U[j]) * sc, 0.004 + (1.092 * i) / (n - 1)], w: (p, i, j) => (j <= jT ? mixW(W(p[1]), { chest: 0.6, clavL: 0.4 }, smooth(b.shY - 0.07 * k, b.shY + 0.01, p[1])) : o.tight ? mixW(W(p[1]), LW(p[1]), 0.25) : LW(p[1])) }), Math.min(1, x.lod)); return G;
}
// The end brought round again under the right arm and thrown over the left shoulder: the old way of wearing a sari at home
export function around(x, o = {}) { return pallu(x, { lo: [[-222, 0.30], [-160, 0.17], [-95, 0.12], [-35, 0.16], [8, 0.25], [50, -0.14]], hi: [[-215, 0.42], [-160, 0.37], [-100, 0.345], [-45, 0.375], [6, -0.075]], sh: [0.135, 0.05], end: [0.15, 0.03, o.y ?? 0.86], off: 0.013, n: 7, ...o.over }); }
// Tucked in at the waist for work: tight across the front, the end goes down the back to the right hip
export function tucked(x, o = {}) { const { b, k } = x; return pallu(x, { sh: [0.142, 0.05], end: [-0.02, -0.135, b.hipY / k + 0.06], tight: 1, slant: 0, u: 5.3, ...o }); }
// Dupatta or shawl. mode 'both': over both shoulders with a curve across the chest; 'one': over one shoulder, front and back; 'back': falls behind only
export function scarf(x, o = {}) {
  const { b, k } = x, W = trunkW(b), s = o.side || 1, m = o.mat || [MAT.CLOTHC, FL.WRAP, 1, 0], n = x.lod ? o.n || 6 : 3, off = (o.off ?? 0.007) * k, G = [], mode = o.mode || 'one', h = b.shY / k; const nA = x.lod ? 8 : 4;
  const S = o.sh || (mode === 'both' ? [0.055, 0.135] : [0.07, 0.17]), zg = (i) => (x.lod && i > 0 && i < n - 1 ? (i % 2 ? 1 : -1) * (o.fold ?? 0.006) * k : 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), sx = lerp(S[0], S[1], t) * k, z = zg(i); if (mode === 'both') { const lo = (o.dip ?? h - 0.16) * k - t * (o.width ?? 0.11) * k, ey = (o.y ?? h - 0.55) * k; const side = (q) => { const Q = [q * sx, top3(x, q * sx) + 0.001, -0.02 * k], f = chain(x, [0, lo], Q, 1, off + z, nA, { rise: 0.0065 * k }), g = chain(x, [q * (sx + 0.03 * k * t), ey - 0.03 * t * k], Q, -1, off + z, nA, { hang: 0.85, rise: 0.0065 * k }); return [...g.slice(0, -1), V.mix(g[nA - 1], f[nA - 1], 0.5), ...f.slice(0, -1).reverse()]; }; const L = side(1), R = side(-1); G.push([...L, ...R.slice(0, -1).reverse()]); }
    else { const X = s * sx, Q = [X, top3(x, X) + 0.001, -0.02 * k]; const f = chain(x, [X * (o.toFront ?? 0.95), (o.front ?? h - 0.42) * k + 0.01 * t], Q, 1, off + z, nA, { hang: 0.6, rise: 0.0065 * k }), g = chain(x, [X * 1.04, (o.back ?? h - 0.38) * k - 0.01 * t], Q, -1, off + z, nA, { hang: 0.8, rise: 0.0065 * k }); G.push([...f.slice(0, -1), V.mix(f[nA - 1], g[nA - 1], 0.5), ...g.slice(0, -1).reverse()]); } }
  const nj = G[0].length, len = o.len ?? (mode === 'both' ? 2 : 0.95), wd = o.cloth ?? 0.5; const C = s > 0 ? 'clavL' : 'clavR'; const LW = loose(b, s); x.cage((c) => sheet(c, G, { mat: m, th: 0.005 * k, single: !x.lod, out: (p) => [p[0] * 0.3, p[1] > b.shY - 0.02 * k ? 0.8 : 0, p[2]], uv: (i, j) => [(j / (nj - 1)) * len, (i / (n - 1)) * wd], w: (p) => { const sho = smooth(b.shY - 0.06 * k, b.shY + 0.015, p[1]), base = p[2] < 0 && mode !== 'tight' && p[0] * s > 0 ? LW(p[1]) : p[2] > 0 && mode === 'one' ? mixW(W(p[1]), { [s > 0 ? 'tailL' : 'tailR']: 1 }, 0.5 * smooth(b.shY - 0.1 * k, b.shY - 0.3 * k, p[1])) : W(p[1]); return mixW(base, { chest: 0.55, [mode === 'both' ? (p[0] > 0 ? 'clavL' : 'clavR') : C]: 0.45 }, sho); } }), Math.min(1, x.lod)); return G;
}
