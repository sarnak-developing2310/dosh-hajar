// Handwriting made of strokes, not a font. One alphabet of pen paths, written by four different people:
//   K  Thakuma: black ink, small, upright, long stems, no crossings-out, the faintest tremor
//   T  Titir: blue pencil, slanted, round, quick, letters holding hands
//   A  Arko: graphite, upright, careful, presses hard; his 7 looks like a 1
//   N  somebody new: green ball-point, wide and loopy
//
//   const ink = new Ink(); ink.write('T', 'It can be both.', x, y, 17)   // y = the line the letters stand on; 17 = size in px
//   ink.draw(ctx)              everything            ink.draw(ctx, 120)   the first 120 px of line, for writing that appears
//   wrap('T', text, 17, 240) -> ['line', 'line']     widthOf('T', text, 17) -> px
import { rng } from './dom.js';

// x-height 50, capitals 95, tails -44, y up. "x y x y ..." is a smooth line through the points, ! a sharp turn, | lifts the pen.
const G = {
  a: [47, '40 41 27 50 9 41 3 21 10 3 23 1 35 14 42 45! 40 20 43 4 51 5'], b: [43, '9 107 7 60 5 3! 9 29 22 47 36 42 40 22 30 4 15 0 5 8'], c: [37, '35 39 24 50 9 41 3 21 11 3 25 1 38 11'],
  d: [48, '40 40 27 50 9 41 3 20 11 2 24 2 36 15 43 60 45 107! 42 40 43 9 52 5'], e: [40, '5 23 21 26 35 35 29 49 16 49 4 32 6 11 18 0 30 3 41 13'], f: [29, '37 96 29 107 19 97 16 60 13 0 | 1 50 31 52'],
  g: [45, '40 42 27 50 9 41 3 22 10 5 23 4 35 17 41 46! 40 2 35 -30 20 -44 3 -35'], h: [45, '9 107 7 50 5 1! 9 29 23 48 35 41 37 20 38 4 47 5'], i: [19, '8 48 6 16 10 2 20 6 | 10 69 11 71'],
  j: [20, '13 48 12 2 7 -30 -4 -43 -14 -33 | 15 69 16 71'], k: [39, '9 107 7 50 5 1 | 34 47 8 21! 23 16 40 2'], l: [19, '9 107 7 50 7 13 12 1 21 6'],
  m: [68, '5 48 5 1! 8 28 20 48 29 40 29 2! 32 28 46 48 55 40 56 15 58 3 68 6'], n: [45, '5 48 5 1! 9 28 22 48 33 41 35 19 37 3 46 5'], o: [42, '25 49 9 42 3 22 10 3 24 0 37 14 37 36 25 49 17 46'],
  p: [42, '7 48 6 0 3 -44! 7 18 14 41 26 49 37 40 38 20 28 3 14 2 5 9'], q: [45, '40 42 27 50 9 41 3 22 10 5 23 4 35 17 41 46! 40 0 38 -42 48 -33'], r: [30, '5 48 5 1! 8 27 18 44 31 45'],
  s: [32, '29 40 19 50 8 42 11 30 24 21 28 9 16 0 2 6'], t: [28, '14 83 11 30 13 6 20 1 30 9 | 1 51 27 54'], u: [46, '5 48 4 18 10 2 21 2 32 14 37 48! 36 14 38 3 48 6'], v: [37, '3 48 17 1! 34 49'],
  w: [56, '3 48 14 2! 27 39 39 2! 53 50'], x: [38, '4 48 18 24 35 1 | 34 49 18 25 2 0'], y: [42, '5 48 6 24 15 12 28 19 36 48! 34 2 27 -32 13 -44 0 -36'], z: [38, '4 46 32 48! 4 2! 21 4 37 1'],
  A: [60, '2 0 28 96! 54 0 | 13 32 46 34'], B: [54, '8 94 6 0 | 4 91 28 95 40 79 29 55 8 50! 34 48 48 27 36 4 6 0'], C: [57, '52 80 35 95 13 79 4 44 15 8 35 0 54 14'], D: [62, '8 94 7 1 | 2 91 30 93 55 66 55 30 33 3 3 0'],
  E: [48, '44 92 8 93! 6 1! 44 2 | 7 50 36 51'], F: [45, '46 92 8 93! 6 0 | 7 50 34 51'], G: [63, '52 81 35 95 13 79 4 44 14 8 34 0 52 11 54 41! 34 41'], H: [60, '7 95 6 0 | 52 95 52 0 | 6 48 52 50'],
  I: [25, '2 93 22 95 | 12 94 11 1 | 1 0 22 2'], J: [41, '35 95 35 24 25 2 9 4 2 19'], K: [53, '8 95 6 0 | 48 94 9 44! 25 47 51 0'], L: [45, '8 95 6 1! 42 3'], M: [74, '4 0 12 94! 36 24! 60 95! 68 0'], N: [62, '6 0 8 94! 52 2! 54 96'],
  O: [65, '37 95 13 81 4 44 16 6 36 0 56 20 58 60 44 90 27 94'], P: [49, '8 94 6 0 | 3 90 29 95 44 76 33 51 7 46'], Q: [66, '37 95 13 81 4 44 16 6 36 0 56 20 58 60 44 90 27 94 | 40 24 62 -6'], R: [55, '8 94 6 0 | 3 90 29 95 42 76 31 53 8 48! 25 46 51 0'],
  S: [49, '43 82 28 96 11 83 15 60 37 43 42 19 24 0 4 12'], T: [53, '2 93 52 95 | 28 94 26 0'], U: [60, '6 95 5 30 17 2 35 2 50 26 52 95'], V: [55, '3 95 26 0! 52 96'], W: [79, '3 95 20 0! 38 70 56 0! 76 96'], X: [55, '5 95 50 0 | 50 95 4 0'],
  Y: [53, '4 95 26 48! 50 95 | 26 48 24 0'], Z: [54, '5 92 48 94! 4 2! 50 3'],
  0: [48, '27 92 9 77 4 44 12 6 25 0 39 22 42 60 31 90 20 90'], 1: [27, '4 73 16 92! 14 0'], 2: [46, '5 74 18 92 36 80 31 54 4 2! 42 3'], 3: [44, '6 84 22 93 36 78 26 55 13 50! 32 46 40 24 24 0 4 10'], 4: [48, '30 92 4 32! 44 33 | 33 60 31 0'],
  5: [44, '38 92 12 91! 8 54! 26 58 40 38 34 8 16 0 2 10'], 6: [46, '34 90 14 66 5 30 14 2 30 2 40 20 32 42 15 40 6 24'], 7: [42, '3 89 40 92! 16 0'], 8: [46, '35 78 22 92 9 78 16 56 33 40 38 16 22 0 6 14 14 38 31 56 36 76'], 9: [46, '38 72 22 92 6 76 8 52 24 46 37 66 40 88! 37 42 28 0'],
  '.': [16, '6 1 8 2'], ',': [16, '8 5 8 -5 3 -15'], ':': [17, '7 40 8 41 | 6 2 7 3'], ';': [17, '8 40 9 41 | 8 5 8 -5 3 -15'], '!': [18, '9 96 8 26 | 8 3 9 4'], '?': [38, '4 76 18 94 34 80 28 58 16 44 16 26 | 16 3 17 4'],
  '’': [13, '9 103 9 93 4 83'], '‘': [13, '5 83 5 93 10 103'], '“': [27, '5 83 5 93 10 103 | 17 83 17 93 22 103'], '”': [27, '8 103 8 93 3 83 | 20 103 20 93 15 83'], "'": [11, '6 103 5 84'], '"': [21, '6 103 5 84 | 15 103 14 84'],
  '-': [30, '3 35 26 36'], '–': [44, '3 35 40 36'], '—': [60, '3 35 56 36'], '…': [44, '6 1 7 2 | 20 1 21 2 | 34 1 35 2'], '(': [22, '18 104 6 72 6 28 18 -8'], ')': [22, '4 104 16 72 16 28 4 -8'], '/': [36, '2 -4 34 100'],
  '&': [52, '48 2 15 62 15 84 26 92 34 78 10 40 4 18 16 0 34 8 47 36'], '%': [62, '14 92 4 80 14 68 24 80 14 92 | 52 96 10 -2 | 48 24 38 12 48 0 58 12 48 24'], '₹': [48, '4 92 44 93 | 4 70 42 71 | 8 92 26 90 33 72 25 53 6 50! 36 0'], '+': [40, '20 14 20 58 | 2 36 38 37'], '=': [40, '3 44 36 45 | 3 26 36 27'], '*': [30, '15 90 15 62 | 4 84 26 68 | 26 84 4 68'], '~': [40, '3 32 12 42 24 34 36 44'],
};
// other ways to make the same letter, by hand
const ALT = {
  T: { a: G.a, f: [30, '37 97 29 107 20 95 14 40 9 -24 1 -40 -5 -27 9 -6 32 7 | 3 50 30 52'], g: [45, '40 42 27 50 9 41 3 22 10 5 23 4 35 17 41 46! 40 0 33 -36 18 -46 4 -34 20 -14 48 4'], y: [44, '5 48 6 24 15 12 28 19 36 48! 34 0 26 -36 12 -46 1 -34 18 -14 46 4'], l: [20, '4 26 16 70 16 100 9 104 5 70 6 14 12 1 22 7'], h: [46, '3 28 16 74 15 101 9 100 6 50 5 1! 9 29 23 48 35 41 37 20 38 4 48 6'], k: [42, '9 107 7 50 5 1! 9 24 24 46 32 34 10 22! 24 16 42 4'], I: [18, '10 95 8 0'], T: [50, '-2 88 20 95 56 93 | 26 93 22 20 12 1 2 10'], W: [80, '3 95 14 14 22 2 38 66! 48 6 58 2 76 98'], M: [76, '3 0 14 94! 34 22! 58 96! 64 16 72 4'], r: [31, '5 46 5 1! 8 27 18 44 32 44'], E: [47, '42 84 24 96 11 82 24 55! 8 44 4 18 22 0 44 12'], z: [38, '4 46 32 48! 6 4! 22 10 24 -20 10 -40 0 -28'] },
  K: { a: [46, '8 42 22 50 36 42 38 6! 38 26 20 28 5 16 10 1 24 1 38 12 | 38 6 44 2'], y: [40, '4 48 18 6! | 35 49 20 6 8 -34 -4 -42'], g: [44, '40 43 26 50 8 41 4 24 14 12 30 16 39 34 41 48! 40 2 34 -30 18 -42 2 -32'], t: [27, '13 80 12 24 16 3 27 5 | 1 50 27 51'], 1: [26, '13 92 12 0'], r: [30, '5 48 5 1! 7 25 16 43 30 47'], 4: [46, '14 92 8 44 40 46! | 32 74 30 0'], f: [28, '34 98 26 107 17 96 15 50 13 0 | 2 49 28 50'] },
  A: { 7: [34, '5 80 22 91! 18 0'], 1: [26, '4 72 15 92! 13 0'], e: [40, '5 25 35 26 33 42 20 50 6 38 4 16 16 0 38 8'], I: [27, '2 94 24 95 | 13 94 12 1 | 1 0 24 1'], t: [29, '14 80 12 14 18 1 28 4 | 1 50 28 50'], u: [44, '5 48 4 16 11 1 25 3 36 18 | 37 48 36 1'], k: [40, '8 105 6 0 | 35 46 7 20 | 14 25 38 0'], M: [72, '5 0 6 94! 34 30! 62 95! 65 0'] },
  N: { a: [52, '44 42 28 52 8 42 3 21 12 1 28 1 40 18 46 48! 44 20 48 3 60 8'], o: [46, '26 50 8 43 2 22 12 1 28 0 42 16 40 40 26 50 30 40 46 46'], g: [48, '42 42 28 50 8 42 3 22 12 4 26 4 38 18 44 46! 42 -10 32 -46 10 -50 4 -30 30 -10 54 6'], y: [46, '4 48 6 20 18 10 32 20 40 48! 38 -4 28 -46 8 -50 2 -30 26 -10 50 6'], '.': [17, '7 5 4 1 9 0 8 5'], i: [20, '8 48 6 16 10 2 21 6 | 10 74 6 70 10 66 14 70 10 74'], 7: [44, '3 89 40 92! 16 0 | 12 46 34 48'] },
};
// slant, width, stem length, weight (part of the size), how much each point wanders, joining, gap between letters and words
export const HANDS = {
  K: { ink: '#1E1B26', kind: 'pen', slant: 0.05, wide: 0.93, stem: 1.1, w: 0.082, wander: 1.1, shake: 0.7, join: 0, track: 6.5, space: 25, tilt: 0.6, drift: 0.8, size: 0.94 },
  T: { ink: '#2C5BB4', kind: 'pencil', slant: 0.2, wide: 0.98, stem: 0.98, w: 0.092, wander: 1.7, shake: 0, join: 0.86, track: 5.5, space: 25, tilt: 1.6, drift: 2.2, size: 1 },
  A: { ink: '#43424E', kind: 'pencil', slant: -0.02, wide: 1.04, stem: 0.94, w: 0.1, wander: 1.5, shake: 0, join: 0, track: 7.5, space: 28, tilt: 1.3, drift: 1, size: 0.98 },
  N: { ink: '#1C7D48', kind: 'ball', slant: 0.08, wide: 1.12, stem: 0.96, w: 0.075, wander: 1.4, shake: 0, join: 0.5, track: 6, space: 27, tilt: 1, drift: 1.4, size: 1.04 },
};
const parsed = new Map();
function glyph(hand, c) {
  const k = hand + c; let g = parsed.get(k); if (g !== undefined) return g; const d = (ALT[hand] && ALT[hand][c]) || G[c]; if (!d) { parsed.set(k, null); return null; }
  g = { w: d[0], s: d[1].split('|').map((s) => { const x = [], y = [], sharp = []; const t = s.trim().split(/\s+/); for (let i = 0; i < t.length; i += 2) { x.push(+t[i]); const q = t[i + 1]; sharp.push(q.endsWith('!')); y.push(parseFloat(q)); } return { x, y, sharp }; }) }; parsed.set(k, g); return g;
}
const FALL = "'Alkatra','Tiro Bangla',serif"; let mc = null;
const isBn = (c) => c > '\u0900' && c < '\u0DFF', fallW = (s, px) => { mc = mc || document.createElement('canvas').getContext('2d'); mc.font = `400 ${px}px ${FALL}`; return mc.measureText(s).width; };
// text cut into runs this hand can write and runs that need the Bengali letters
function* runs(hand, text) { let a = 0, on = null; for (let i = 0; i <= text.length; i++) { const c = text[i], ok = c === undefined ? null : c === ' ' ? on ?? true : !!glyph(hand, c); if (ok !== on) { if (i > a) yield [text.slice(a, i), on]; a = i; on = ok; } } }
export function widthOf(hand, text, px) { const H = HANDS[hand], k = (px * H.size) / 100; let w = 0; for (const [s, ok] of runs(hand, text)) { if (!ok) { w += fallW(s, px * 0.98) + 4 * k; continue; } for (const c of s) w += c === ' ' ? H.space * k : (glyph(hand, c).w * H.wide + H.track) * k; } return w; }
export function wrap(hand, text, px, max) { const out = []; let line = '', w = 0; const sp = widthOf(hand, ' ', px); for (const t of String(text).split(/\s+/)) { if (!t) continue; const q = widthOf(hand, t, px); if (line && w + sp + q > max) { out.push(line); line = t; w = q; } else { line += (line ? ' ' : '') + t; w += (w ? sp : 0) + q; } } if (line) out.push(line); return out; }

const LEFTSTART = 'ijmnpruvwxyltbhk', ENDLOW = 'acdehiklmntuxszg'; // letters a quick hand runs into and out of along the line
export class Ink {
  constructor(seed = 1) { this.r = rng(seed); this.S = []; this.words = []; this.len = 0; this.at = 0; }
  // writes one line; returns its width
  write(hand, text, x, y, px, o = {}) {
    const H = HANDS[hand], k = (px * H.size) / 100, r = this.r, n = (a) => (r() - 0.5) * 2 * a; let cx = x, ph = r() * 9, last = null; const col = o.ink || H.ink, W = Math.max(0.75, px * H.w * (o.heavy || 1)); const base = (u) => y + Math.sin(ph + u * 0.021) * H.drift * k * 1.2 - (hand === 'T' ? (u - x) * 0.006 : 0);
    for (const [s, ok] of runs(hand, text)) {
      if (!ok) { const w = fallW(s, px * 0.98); this.words.push({ s, x: cx, y: base(cx), px: px * 0.98, col, kind: H.kind, at: this.len }); this.len += s.length * px * 0.9; cx += w + 4 * k; last = null; continue; }
      let prev = ''; for (const c of s) {
        if (c === ' ') { cx += H.space * k * (1 + n(0.09)); last = null; prev = ''; continue; } const g = glyph(hand, c), z = 1 + n(0.035), a = (n(H.tilt) * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), by = base(cx); const X = (u, v) => { const gx = (u * H.wide + v * H.slant) * z, gy = v * (v > 50 ? 1 + (H.stem - 1) * ((v - 50) / 50) : 1) * z; return [cx + (gx * ca + gy * sa) * k, by - (gy * ca - gx * sa) * k]; };
        g.s.forEach((st, si) => {
          const P = []; for (let i = 0; i < st.x.length; i++) { const dot = st.x.length < 3 && Math.abs(st.x[1] - st.x[0]) < 3; const [px0, py0] = X(st.x[i] + n(dot ? 0.5 : H.wander), st.y[i] + n(dot ? 0.5 : H.wander)); P.push([px0, py0, st.sharp[i]]); }
          if (si === 0 && last && LEFTSTART.includes(c) && ENDLOW.includes(prev) && r() < H.join) { const [lx, ly] = last, q = P[0]; if (q[0] > lx && q[0] - lx < 34 * k) this.curve([[lx, ly, false], [(lx + q[0]) / 2 + 1.5 * k, (ly + q[1]) / 2 + 5 * k, false], [q[0], q[1], true]], W * 0.72, H, col, px); }
          this.curve(P, W * (o.press || 1) * (1 + n(0.06)) * (st.x.length < 3 && Math.abs(st.x[1] - st.x[0]) < 3 && Math.abs(st.y[1] - st.y[0]) < 3 ? 1.55 : 1), H, col, px); if (si === 0) last = P[P.length - 1];
        }); cx += (g.w * H.wide + H.track) * k * z; prev = c;
      }
    }
    return cx - x;
  }
  // a smooth line through points, sampled fine enough for its size, as [x, y, ...] with its length on the way
  curve(P, w, H, col, px) {
    const o = [P[0][0], P[0][1]], N = P.length, step = Math.max(1.3, px * 0.075); for (let i = 0; i < N - 1; i++) { const p1 = P[i], p2 = P[i + 1], p0 = i === 0 || p1[2] ? p1 : P[i - 1], p3 = i + 2 >= N || p2[2] ? p2 : P[i + 2], d = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), m = Math.max(1, Math.min(14, Math.round(d / step))); for (let j = 1; j <= m; j++) { const t = j / m, t2 = t * t, t3 = t2 * t; for (const q of [0, 1]) o.push(0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t3)); } }
    if (H.shake) for (let i = 2; i < o.length - 2; i++) o[i] += (this.r() - 0.5) * H.shake * px * 0.012; let L = 0; for (let i = 2; i < o.length; i += 2) L += Math.hypot(o[i] - o[i - 2], o[i + 1] - o[i - 1]); this.S.push({ p: o, w, col, kind: H.kind, len: Math.max(1, L), at: this.len }); this.len += Math.max(1.5, L);
  }
  // free lines (underlines, crossings-out, ticks, her bird) in somebody's pencil: points as [[x, y], ...]
  line(hand, pts, px, o = {}) { const H = HANDS[hand], n = o.wander ?? 0.8; this.curve(pts.map((q) => [q[0] + (this.r() - 0.5) * n, q[1] + (this.r() - 0.5) * n, !!q[2]]), Math.max(0.7, px * H.w * (o.heavy || 1)), H, o.ink || H.ink, px); }
  // draws everything between two lengths; called with a growing `to` it writes
  draw(g, to = Infinity, from = 0) {
    g.save(); g.lineCap = g.lineJoin = 'round'; const B = new Map(); for (const s of this.S) {
      if (s.at >= to || s.at + s.len <= from) continue; const p = s.p, part = s.at + s.len > to || s.at < from; let d = s.at; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], l = Math.hypot(dx, dy); if (part && (d > to || d + l < from)) { d += l; continue; } d += l; let w = s.w; if (s.kind === 'pen') w *= 0.6 + 0.62 * Math.abs(Math.sin(Math.atan2(dy, dx) + 0.55)); else if (s.kind === 'pencil' && p.length > 8) { const e = Math.min(i, p.length - i) / 2; if (e < 2) w *= 0.8; } const q = Math.round(w * 6), k = s.col + s.kind + q; let b = B.get(k); if (!b) B.set(k, (b = { P: new Path2D(), w: q / 6, s })); b.P.moveTo(p[i - 2], p[i - 1]); b.P.lineTo(p[i], p[i + 1]); }
    }
    for (const b of B.values()) { g.strokeStyle = tone(g, b.s.col, b.s.kind); g.lineWidth = b.w; g.stroke(b.P); }
    for (const w of this.words) if (w.at < to && w.at >= from) { g.font = `400 ${w.px}px ${FALL}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = tone(g, w.col, w.kind); g.fillText(w.s, w.x, w.y); } g.restore();
  }
}
// pencil sits on the tips of the paper, so it is full of small gaps; ink only pales a little here and there
const tones = new Map();
export function tone(g, col, kind) {
  if (kind === 'ball') return col; const k = col + kind; let c = tones.get(k); if (!c) { const N = 128, r = rng(k.length * 77 + kind.length), n = parseInt(col.slice(1), 16); c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d'), im = q.createImageData(N, N), d = im.data, low = new Float32Array(17 * 17).map(() => r()); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / 8, gy = y / 8, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, at = (a, b) => low[(b % 16) * 17 + (a % 16)], v = (at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx) * (1 - fy) + (at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx) * fy, i = (y * N + x) * 4; d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; d[i + 3] = kind === 'pencil' ? (r() < 0.16 ? 60 + r() * 70 : 165 + v * 60 + r() * 30) : 205 + v * 50; } q.putImageData(im, 0, 0); tones.set(k, c); }
  let p = c.pat; if (!p) p = c.pat = g.createPattern(c, 'repeat'); const m = g.getTransform(); p.setTransform(new DOMMatrix().scale(1 / (m.a || 1))); return p;
}
export const canWrite = (hand, c) => !!glyph(hand, c) || c === ' ';
void isBn;
