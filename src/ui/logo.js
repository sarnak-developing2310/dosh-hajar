// The name of the game, lettered for it. Every letter is a pen path; the pen is a broad nib held at 38 degrees
// (thin going up to the right, thick going down to the right), the way Bengali letters get their weight.
// The letters hang from the tram wire, and the dot of the last letter is the sun.
import { node, play, still } from './dom.js';

const nib = (deg, w, t) => { const a = (deg * Math.PI) / 180, dx = Math.cos(a), dy = -Math.sin(a), k = t / w; const m = (q) => [q + (1 - q) * dx * dx, (1 - q) * dx * dy, q + (1 - q) * dy * dy]; return { w, fwd: m(k), inv: m(1 / k) }; };
// Moves a path (absolute M L C Q only) to x,y at scale s, then into the space where the slanted nib is a round one.
const put = (d, N, x, y, s) => d.replace(/(-?[\d.]+)[ ,]+(-?[\d.]+)/g, (_, a, b) => { const p = a * s + x, q = b * s + y, [m, n, o] = N.inv; return (m * p + n * q).toFixed(2) + ',' + (n * p + o * q).toFixed(2); });

// The clean outline of a nib stroke, as a filled path: each piece is offset in nib space, where the pen is a circle, and brought back.
const f1 = (v) => v.toFixed(2);
export function outline(d, N, x = 0, y = 0, s = 1, r = N.w / 2) {
  const [a, b, c] = N.inv, [m, n, o] = N.fwd, to = (p, q) => { p = p * s + x; q = q * s + y; return [a * p + b * q, b * p + c * q]; }; let out = '', at = null;
  const piece = (P) => { const K = P.length, T = P.map((_, i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(K - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }); const O = [], cap = (p, t) => { const A = Math.atan2(t[1], t[0]); for (let i = 1; i < 12; i++) { const u = A - Math.PI / 2 + (Math.PI * i) / 12; O.push([p[0] + Math.cos(u) * r, p[1] + Math.sin(u) * r]); } }; P.forEach((p, i) => O.push([p[0] + T[i][1] * r, p[1] - T[i][0] * r])); cap(P[K - 1], T[K - 1]); for (let i = K - 1; i >= 0; i--) O.push([P[i][0] - T[i][1] * r, P[i][1] + T[i][0] * r]); cap(P[0], [-T[0][0], -T[0][1]]); out += 'M' + O.map(([p, q]) => f1(m * p + n * q) + ' ' + f1(n * p + o * q)).join('L') + 'Z'; };
  for (const q of d.match(/[MLCQ][^MLCQ]*/g)) { const v = q.slice(1).match(/-?[\d.]+/g).map(Number), k = q[0]; if (k === 'M') { at = to(v[0], v[1]); for (let i = 2; i < v.length; i += 2) { const e = to(v[i], v[i + 1]); piece([at, e]); at = e; } } else if (k === 'L') for (let i = 0; i < v.length; i += 2) { const e = to(v[i], v[i + 1]); piece([at, e]); at = e; } else { const w = k === 'C' ? 6 : 4; for (let i = 0; i < v.length; i += w) { const B = [at]; for (let j = 0; j < w; j += 2) B.push(to(v[i + j], v[i + j + 1])); const P = []; for (let j = 0; j <= 26; j++) { const t = j / 26, u = 1 - t; P.push([0, 1].map((h) => (w === 6 ? u * u * u * B[0][h] + 3 * u * u * t * B[1][h] + 3 * u * t * t * B[2][h] + t * t * t * B[3][h] : u * u * B[0][h] + 2 * u * t * B[1][h] + t * t * B[2][h]))); } piece(P); at = B[B.length - 1]; } } }
  return out;
}

const BN = {
  d: { w: 90, line: [-7, 90], s: ['M20,1 L20,61 C22,60 40,42 73,24', 'M73,24 C62,41 56,62 61,83 C63,92 67,100 73,107'] },
  sh: { w: 107, line: [80, 107], s: ['M-4,0 L12,0 C33,0 42,10 43,27 C44,45 36,56 25,56 C15,56 10,49 12,42', 'M92,30 C90,10 80,-1 67,0 C50,1 44,12 44,27 C44,45 54,56 65,55 C75,54 80,47 78,41', 'M92,0 L92,106'], drop: [[14.5, 45], [75.5, 44]] },
  h: { w: 92, line: [-7, 92], s: ['M46,1 C49,7 49,12 45,17', 'M25,50 C13,45 13,30 27,22 C42,13 64,16 70,32 C76,51 57,66 33,69 C25,70 18,70 11,66', 'M11,66 C25,82 45,86 62,97 C72,103 80,110 86,119'], drop: [[27, 46]] },
  a: { w: 31, line: [0, 31], s: ['M15,0 L15,106'] },
  j: { w: 122, line: [0, 122], s: ['M56,2 C38,10 31,26 36,40 C41,54 59,55 73,41', 'M73,41 C88,56 85,99 47,99 C21,99 8,72 8,24', 'M63,4 C70,20 88,31 114,28', 'M114,28 C100,46 97,76 109,108'] },
  r: { w: 90, line: [0, 88], s: ['M68,0 L68,106', 'M68,17 L13,47', 'M13,47 L68,99'], sun: [21, 101] },
};
const LA = {
  D: [50, 'M0,0 L0,70', 'M0,0 C34,-1 50,13 50,35 C50,58 34,71 0,70'], O: [58, 'M29,-1 C9,-1 0,16 0,35 C0,56 11,71 29,71 C48,71 58,54 58,35 C58,14 48,-1 29,-1'], S: [40, 'M36,9 C28,-3 3,-3 3,17 C3,36 39,32 39,53 C39,74 8,75 0,60'],
  H: [48, 'M0,0 L0,70', 'M48,0 L48,70', 'M0,35 L48,35'], A: [54, 'M0,70 L27,0', 'M27,0 L54,70', 'M10,46 L44,46'], J: [26, 'M24,0 L24,50 C24,67 9,75 -3,65'], R: [42, 'M0,0 L0,70', 'M0,0 C27,-2 38,6 38,18 C38,32 24,37 0,36', 'M16,36 C26,46 34,60 45,70'],
};

function bengali(word, x0, y, s, N, t) { // -> svg pieces and the pen's finishing time
  let x = x0, o = '', S = ''; const seg = [], sun = []; for (const k of word) {
    const L = BN[k]; seg.push([x + L.line[0] * s, x + L.line[1] * s]);
    for (const d of L.s) { o += `<path class="pen" pathLength="1" d="${put(d, N, x, y, s)}" style="--t:${t.toFixed(2)}s"/>`; S += outline(d, N, x, y, s); t += 0.13; }
    if (L.drop) for (const [a, b] of L.drop) { S += outline(`M${a},${b} L${a + 0.1},${b}`, N, x, y, s, N.w * 0.71); o += `<path class="pen dot" pathLength="1" d="${put(`M${a},${b} L${a + 0.1},${b}`, N, x, y, s)}" style="--t:${(t - 0.08).toFixed(2)}s;stroke-width:${N.w * 1.42}"/>`; }
    if (L.sun) sun.push([x + L.sun[0] * s, y + L.sun[1] * s]); x += L.w * s;
  }
  // headlines that touch become one bar
  const bars = []; for (const [a, b] of seg) { const q = bars[bars.length - 1]; if (q && a <= q[1] + 1) q[1] = b; else bars.push([a, b]); }
  const line = bars.map(([a, b]) => `<path class="pen" pathLength="1" d="${put(`M${a},0 L${b},0`, N, 0, y, 1)}" style="--t:${Math.max(0, t - word.length * 0.3 - 0.3).toFixed(2)}s;stroke-width:${N.w * 0.88}"/>`).join('');
  for (const [a, b] of bars) S += outline(`M${a},0 L${b},0`, N, 0, y, 1, N.w * 0.44); return { svg: line + o, solid: S, x, t, sun };
}
const wordW = (word, s) => word.reduce((a, k) => a + BN[k].w * s, 0);
function latin(text, x0, y, s, gap, N, t) { let x = x0, o = ''; for (const c of text) { if (c === ' ') { x += gap * 1.9; continue; } const [w, ...D] = LA[c]; o += `<path class="lat" style="--t:${t.toFixed(2)}s" d="${D.map((d) => outline(d, N, x, y, s)).join('')}"/>`; x += w * s + gap; t += 0.06; } return { svg: o, x: x - gap }; }
const latW = (text, s, gap) => { let x = 0; for (const c of text) x += c === ' ' ? gap * 1.9 : LA[c][0] * s + gap; return x - gap; };

// layout: 'wide' (one line), 'stack' (two lines, for tall screens), 'mark' (one word, small)
export function logo({ layout = 'wide', latin: lat = true, crows = true, wire = 900 } = {}) {
  const N = nib(38, 12.6, 4.3), NL = nib(38, 5.2, 1.9), M = (n) => `matrix(${n.fwd[0]},${n.fwd[1]},${n.fwd[1]},${n.fwd[2]},0,0)`; const A = ['d', 'sh'], B = ['h', 'a', 'j', 'a', 'r']; let g = '', solid = '', suns = [], W, H, wires = '', ly, words, birds;
  if (layout === 'stack') { const wb = wordW(B, 1), wa = wordW(A, 1), xa = (wb - wa) / 2 - 4; const a = bengali(A, xa, 0, 1, N, 0.5), b = bengali(B, 0, 168, 1, N, a.t + 0.1); g = a.svg + b.svg; solid = a.solid + b.solid; suns = b.sun; W = wb; H = 356; wires = wirePath(-wire, xa - 7, wa + xa, wb + wire, 0) + wirePath(-wire, -7, wb - 2, wb + wire, 168); ly = 324; words = [['DOSH HAJAR', wb / 2 - 4, 13]]; birds = [[xa + wa + 46, 7], [xa - 66, 8.5]]; }
  else { const gap = 46, wa = wordW(A, 1), a = bengali(A, 0, 0, 1, N, 0.5), b = bengali(B, wa + gap, 0, 1, N, a.t + 0.1); g = a.svg + b.svg; solid = a.solid + b.solid; suns = b.sun; W = b.x; H = 205; wires = wirePath(-wire, -7, W - 2, W + wire, 0); ly = 160; words = [['DOSH', wa / 2 - 4, 33], ['HAJAR', wa + gap + (W - wa - gap) / 2 - 2, 33]]; birds = [[wa + 20, 0], [W + 62, 7]]; }
  let l = ''; if (lat) words.forEach(([txt, cx, gp], i) => { l += latin(txt, cx - latW(txt, 0.36, gp) / 2, ly, 0.36, gp, NL, 2.5 + i * 0.3).svg; });
  const sun = suns.map(([x, y]) => `<g class="sun" style="transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="34" fill="url(#lgGlow)"/><circle cx="${x}" cy="${y}" r="11.6" fill="url(#lgSun)"/></g>`).join('');
  const el = node(`<svg class="logo ${layout}" viewBox="-14 -40 ${W + 24} ${H + 44}" role="img" aria-label="দশ হাজার, Dosh Hajar" fill="none" overflow="visible" stroke-linecap="round" stroke-linejoin="round">
<defs><radialGradient id="lgSun" cx=".4" cy=".34" r=".8"><stop stop-color="#FFC24A"/><stop offset=".55" stop-color="#F5731F"/><stop offset="1" stop-color="#D42A2F"/></radialGradient><radialGradient id="lgGlow"><stop stop-color="#FFAE45" stop-opacity=".55"/><stop offset="1" stop-color="#FFAE45" stop-opacity="0"/></radialGradient></defs>
<g class="wire" stroke="currentColor" stroke-width="1.5">${wires}</g><path class="solid" fill="currentColor" d="${solid}"/><g class="pens" display="none" transform="${M(N)}" stroke="currentColor" stroke-width="${N.w}">${g}</g>${sun}${lat ? `<g class="latin" fill="currentColor">${l}</g>` : ''}${crows ? birds.map((b, i) => crow(b[0], b[1], i ? 0.92 : 1, i)).join('') : ''}</svg>`);
  return el;
}
// taut under the letters, slack on the way to the poles
const wirePath = (a, b, c, d, y) => `<path pathLength="1" d="M${a},${y - 46} Q${(a + b) / 2},${y + 26} ${b},${y} L${c},${y} Q${(c + d) / 2},${y + 26} ${d},${y - 46}"/>`;
const crow = (x, y, s, i) => `<g class="crow c${i}" transform="translate(${x},${y - 1}) scale(${i ? -s * 0.21 : s * 0.21},${s * 0.21})"><g class="hop"><path d="M-6,-1 L-5,-17 M7,-1 L6,-17" stroke="currentColor" stroke-width="3"/><path fill="currentColor" d="M-58,-7 C-52,-15 -40,-26 -30,-38 C-20,-54 -2,-66 16,-70 C20,-82 34,-90 47,-85 C54,-82 57,-78 60,-74 L79,-69 L60,-64 C56,-50 46,-30 26,-20 C6,-10 -18,-14 -34,-9 C-44,-6 -52,-4 -58,-7 Z"/></g></g>`;

// Draws the letters on, stroke by stroke. Resolves when the sun is up.
export async function drawLogo(el, { speed = 1 } = {}) {
  if (still()) return; const all = [], solid = el.querySelector('.solid'), pens = el.querySelector('.pens'); solid.setAttribute('display', 'none'); pens.removeAttribute('display'); const T = (n) => parseFloat(getComputedStyle(n).getPropertyValue('--t')) * 1000 / speed || 0;
  for (const p of el.querySelectorAll('.wire path')) { p.style.strokeDasharray = 1; all.push(play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { ms: 1900 / speed, ease: 'soft' })); }
  for (const p of el.querySelectorAll('.pen')) { p.style.strokeDasharray = '1 1.2'; all.push(play(p, [{ strokeDashoffset: 1.02, opacity: 0 }, { opacity: 1, offset: 0.02 }, { strokeDashoffset: 0, opacity: 1 }], { ms: (p.classList.contains('dot') ? 220 : 620) / speed, delay: 300 / speed + T(p), ease: 'soft' })); }
  for (const p of el.querySelectorAll('.lat')) all.push(play(p, [{ opacity: 0 }, { opacity: 1 }], { ms: 700 / speed, delay: T(p), ease: 'soft' }));
  for (const p of el.querySelectorAll('.sun')) all.push(play(p, [{ opacity: 0, transform: 'translateY(16px) scale(.3)' }, { opacity: 1, transform: 'none' }], { ms: 1500 / speed, delay: 2200 / speed, ease: 'out' }));
  Promise.all(all.slice()).then(() => { solid.removeAttribute('display'); pens.remove(); });
  el.querySelectorAll('.crow').forEach((c, i) => all.push(play(c.querySelector('.hop'), [{ opacity: 0, transform: `translate(${i ? -190 : -250}px,-330px) rotate(12deg)` }, { opacity: 1, offset: 0.2 }, { transform: 'translate(0,-14px) rotate(-6deg)', offset: 0.88 }, { opacity: 1, transform: 'none' }], { ms: 1100 / speed, delay: (2900 + i * 420) / speed, ease: 'out' })));
  await Promise.all(all); for (const p of el.querySelectorAll('.wire path')) p.style.strokeDasharray = '';
}
