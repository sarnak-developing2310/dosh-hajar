// The small drawings in the notebook, one for every entry: pencil lines in a box of 100 by 80, drawn with the same pencils as the writing.
//   sketch(ink, 21, x, y, 110, 'T')      adds drawing 21 (the kettle), 110 px wide, to an Ink        bird(ink, x, y, 18, 'T')   her signature
// A drawing is a text: strokes divided by ;   first sign  . light  * heavy  #angle,gap hatched inside the outline   then a path (M L H V Q C Z, small letters relative) or
//   o x y r ring    e x y rx ry oval    b x y r n leafy round    w x y n len water    i x y len steam    k x y s sparrow (s < 0 looks left)    p x y s sandal    m x y s small person    h x y w h house with windows
import { HANDS } from './hand.js';
import { ONE } from './sketch_1.js';
import { TWO } from './sketch_2.js';
const ALL = { ...ONE, ...TWO }, TAU = Math.PI * 2;

const oval = (x, y, a, b, s = 0, n = 22) => { const P = []; for (let i = 0; i <= n; i++) { const t = s + (i / n) * TAU; P.push(x + a * Math.cos(t), y + b * Math.sin(t)); } return P; };
const bump = (x, y, r, n = 7) => { const P = [], N = n * 6; for (let i = 0; i <= N; i++) { const t = (i / N) * TAU, q = r * (0.86 + 0.2 * Math.abs(Math.sin((t * n) / 2))); P.push(x + q * Math.cos(t), y + q * 0.86 * Math.sin(t)); } return P; };
const MAC = {
  o: (x, y, r) => [oval(x, y, r, r, -1.9)], e: (x, y, a, b) => [oval(x, y, a, b, -2)], b: (x, y, r, n) => [bump(x, y, r, n)],
  w: (x, y, n, l) => { const P = []; for (let i = 0; i <= n * 6; i++) { const u = i / 6; P.push(x + u * l, y - Math.abs(Math.sin(u * Math.PI)) * l * 0.2); } return [P]; },
  i: (x, y, l) => { const P = []; for (let i = 0; i <= 10; i++) { const u = i / 10; P.push(x + Math.sin(u * 7) * l * 0.12 * (0.4 + u), y - u * l); } return [P]; },
  k: (x, y, s) => ['M-7 1 Q-6 -6 1 -6 Q3 -10 7 -8 L10 -7 L7.5 -5.500 Q8 3 1 4 Q-5 4 -7 1 L-13 3', 'M-4 -1 Q0 2 3 -2', 'M0 4 V8 M3 4 V8', 'M6 -7.200 l.3 .3'].flatMap((d) => path(d)).map((P) => P.map((v, i) => (i % 2 ? y + v * Math.abs(s) : x + v * s))),
  p: (x, y, s) => ['M-4 9 Q-6 0 -4 -8 Q0 -13 4 -8 Q6 0 4 9 Q0 13 -4 9', 'M0 -8 L-4 1 M0 -8 L4 1'].flatMap((d) => path(d)).map((P) => P.map((v, i) => (i % 2 ? y : x) + v * s)),
  m: (x, y, s) => ['M0 -16 a', 'M0 -12 Q-3.500 -10 -3.500 -4 L-3 1 M0 -12 Q3.500 -10 3.500 -4 L3 1 M-3 1 H3 M-1.800 1 V9 M1.800 1 V9'].flatMap((d, j) => (j ? path(d) : [oval(0, -15.5, 3, 3.3)])).map((P) => P.map((v, i) => (i % 2 ? y : x) + v * s)),
  h: (x, y, w, h) => { const L = [[x, y + h, x, y, x + w, y, x + w, y + h], [x - 2, y, x + w + 2, y]]; const n = Math.max(1, Math.round(w / 11)), m = Math.max(1, Math.round(h / 15)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x + ((i + 0.5) * w) / n, c = y + ((j + 0.5) * h) / m; L.push([a - 2.4, c - 3, a + 2.4, c - 3, a + 2.4, c + 3, a - 2.4, c + 3, a - 2.4, c - 3]); } return L; },
};
// path text -> lists of points
export function path(d) {
  const T = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) || [], out = []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, P = null; const num = () => parseFloat(T[i++]);
  while (i < T.length) {
    if (/[a-zA-Z]/.test(T[i])) c = T[i++]; const r = c === c.toLowerCase(), C = c.toUpperCase(), X = () => num() + (r ? x : 0), Y = () => num() + (r ? y : 0);
    if (C === 'M') { x = X(); y = Y(); sx = x; sy = y; P = [x, y]; out.push(P); c = r ? 'l' : 'L'; } else if (C === 'L') { const a = X(), b = Y(); x = a; y = b; P.push(x, y); } else if (C === 'H') { x = X(); P.push(x, y); } else if (C === 'V') { y = Y(); P.push(x, y); } else if (C === 'Z') { x = sx; y = sy; P.push(x, y); }
    else if (C === 'Q') { const a = X(), b = Y(), e = X(), f = Y(), n = Math.max(3, Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(e - a, f - b)) / 3)); for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; P.push(u * u * x + 2 * u * t * a + t * t * e, u * u * y + 2 * u * t * b + t * t * f); } x = e; y = f; }
    else if (C === 'C') { const a = X(), b = Y(), e = X(), f = Y(), p = X(), q = Y(), n = Math.max(4, Math.ceil((Math.hypot(a - x, b - y) + Math.hypot(e - a, f - b) + Math.hypot(p - e, q - f)) / 3)); for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; P.push(u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * e + t * t * t * p, u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * f + t * t * t * q); } x = p; y = q; } else i++;
  }
  return out;
}
// lines at an angle inside an outline
function hatch(PP, ang, gap) { const a = (ang * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = []; let lo = 1e9, hi = -1e9; for (const P of PP) { const Q = []; for (let i = 0; i < P.length; i += 2) { const u = P[i] * c + P[i + 1] * s, v = -P[i] * s + P[i + 1] * c; Q.push([u, v]); lo = Math.min(lo, v); hi = Math.max(hi, v); } R.push(Q); } const out = []; let f = 0; for (let v = lo + gap / 2; v < hi; v += gap) { const X = []; for (const Q of R) for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (Q[i][1] > v !== Q[j][1] > v) X.push(Q[j][0] + ((v - Q[j][1]) / (Q[i][1] - Q[j][1])) * (Q[i][0] - Q[j][0])); X.sort((p, q) => p - q); for (let k = 0; k + 1 < X.length; k += 2) { const e = f++ % 2 ? [X[k + 1], X[k]] : [X[k], X[k + 1]]; out.push([e[0] * c - v * s, e[0] * s + v * c, e[1] * c - v * s, e[1] * s + v * c]); } } return out; }
const cache = new Map();
function strokes(key, d) {
  let L = cache.get(key); if (L) return L; L = []; for (let q of d.split(';')) { q = q.trim(); if (!q) continue; let w = 1, hat = null; const h = q.match(/^#(-?\d+),([\d.]+)/); if (h) { hat = [+h[1], +h[2]]; q = q.slice(h[0].length).trim(); } else if (q[0] === '.' && !/\d/.test(q[1])) { w = 0.62; q = q.slice(1).trim(); } else if (q[0] === '*') { w = 1.5; q = q.slice(1).trim(); } const m = MAC[q[0]], all = m ? m(...(q.slice(1).match(/-?\d*\.?\d+/g) || []).map(Number)) : path(q); if (hat) for (const l of hatch(all, hat[0], hat[1])) L.push({ P: l, w: 0.62 }); else for (const P of all) L.push({ P, w }); } cache.set(key, L); return L;
}
function put(ink, L, x, y, k, hand, amp) {
  const H = HANDS[hand], r = ink.r, base = Math.max(0.9, Math.min(2.6, 1.28 * Math.pow(k, 0.6))); for (const s of L) {
    const P = s.P, o = [], a = r() * 9, b = r() * 9, f = 0.05 + r() * 0.05; let L0 = 0; for (let i = 0; i < P.length; i += 2) { const dx = i ? P[i] - P[i - 2] : 0, dy = i ? P[i + 1] - P[i - 1] : 0, l = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(l / 7)); for (let j = i ? 1 : n; j <= n; j++) { const u = j / n, px = i ? P[i - 2] + dx * u : P[0], py = i ? P[i - 1] + dy * u : P[1], t = L0 + l * u; o.push(x + (px + amp * (Math.sin(a + t * f) + 0.5 * Math.sin(b + t * f * 2.7))) * k, y + (py + amp * (Math.sin(b + t * f * 1.1) + 0.5 * Math.sin(a + t * f * 2.3))) * k); } L0 += l; }
    if (o.length < 4) o.push(o[0] + 0.6, o[1] + 0.4); let len = 0; for (let i = 2; i < o.length; i += 2) len += Math.hypot(o[i] - o[i - 2], o[i + 1] - o[i - 1]); ink.S.push({ p: o, w: base * s.w, col: H.ink, kind: H.kind, len: Math.max(1, len), at: ink.len }); ink.len += Math.max(1.5, len * 0.6);
  }
}
export const hasSketch = (n) => !!ALL[n];
export function sketch(ink, n, x, y, w, hand = 'T') { const d = ALL[n]; if (d) put(ink, strokes('n' + n, d), x, y, w / 100, hand, hand === 'T' ? 0.5 : 0.85); }
// the small fat bird she signs with. The tail is wrong; it has been wrong since she was nine.
const BIRD = 'M8 30 Q6 12 26 10 Q32 0 42 4 Q48 7 46 13 L54 15 L46 18 Q50 34 34 40 Q14 44 8 30;M41 9.500 l.8 .8;M16 24 Q26 34 36 22;.M20 29 q4 4 9 0;M8 28 L-3 18 M8 30 L-5 25 M9 33 L-3 33;M24 41 L22 50 M22 50 l-4 1 M22 50 l3 2 M32 40 L32 49 M32 49 l-4 1 M32 49 l4 1.500';
export function bird(ink, x, y, w, hand = 'T') { put(ink, strokes('bird', BIRD), x, y - w * 0.92, w / 54, hand, 0.5); }
