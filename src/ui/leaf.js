// Paper to write on, and how handwriting runs down it. Shared by the notebook and by every letter and slip.
//   leaf(g, w, h, { seed, rule, top, margin, spine })   paints a sheet into a 2D context, in page units
//   flow(ink, lines, x, y, w, o)                        writes [{ who, text, bird }] from y down; returns the next free line
//   sheetCanvas(w, h, k)                                a canvas of w by h units, k device pixels to a unit
import { rng } from './dom.js';
import { wrap, widthOf } from './hand.js';
import { bird } from './sketch.js';

export const HANDPX = { K: 15.5, T: 17.5, A: 16.5, N: 16 };
export function sheetCanvas(w, h, k) { const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d'); g.scale(k, k); return [c, g]; }

export function leaf(g, w, h, { seed = 1, rule = 0, top = 0, margin = 0, spine = 0, tone = '#FBF3DF', stain = '190,140,60' } = {}) {
  const r = rng('leaf' + seed); g.fillStyle = tone; g.fillRect(0, 0, w, h);
  // broad damp washes, the way old paper goes warm in patches
  for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, q = w * (0.25 + r() * 0.4), G = g.createRadialGradient(x, y, q * 0.2, x, y, q); G.addColorStop(0, `rgba(${stain},${0.03 + r() * 0.05})`); G.addColorStop(1, `rgba(${stain},0)`); g.fillStyle = G; g.fillRect(0, 0, w, h); }
  if (rule) { g.lineWidth = 0.8; g.strokeStyle = 'rgba(58,104,170,.23)'; g.beginPath(); for (let y = top; y < h - 18; y += rule) { g.moveTo(0, y + 3.5); g.lineTo(w, y + 3.5 + (r() - 0.5) * 0.8); } g.stroke(); }
  if (margin) { g.strokeStyle = 'rgba(205,70,60,.36)'; g.lineWidth = 1; g.beginPath(); g.moveTo(margin, 0); g.lineTo(margin, h); g.moveTo(margin + 2.6, 0); g.lineTo(margin + 2.6, h); g.stroke(); }
  // outer edges darker with handling; the gutter falls into violet shade
  const edge = (x0, y0, x1, y1, a, c) => { const G = g.createLinearGradient(x0, y0, x1, y1); G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(0, 0, w, h); };
  edge(0, h, 0, h - 26, 0.16, stain); edge(0, 0, 0, 18, 0.1, stain); if (spine >= 0) edge(w, 0, w - 24, 0, 0.18, stain); if (spine <= 0) edge(0, 0, 24, 0, 0.18, stain);
  if (spine > 0) { edge(0, 0, 60, 0, 0.3, '60,52,110'); edge(0, 0, 14, 0, 0.3, '40,34,80'); } else if (spine < 0) { edge(w, 0, w - 46, 0, 0.24, '60,52,110'); edge(w, 0, w - 12, 0, 0.26, '40,34,80'); }
}

export function flow(ink, lines, x, y, w, { pitch = 24, k = 1, gap = 0, plain = 'K' } = {}) {
  let last = null; for (const l of lines) {
    if (!l.text) { y += pitch; continue; } const H = l.who || plain, px = HANDPX[H] * k; if (gap && last && last !== H) y += gap; last = H;
    const struck = /^~~.*~~$/.test(l.text), L = wrap(H, l.text.replace(/~~/g, ''), px, w); let x1 = x;
    L.forEach((t, i) => { ink.write(H, t, x, y, px); x1 = x + widthOf(H, t, px); if (struck) ink.line(H, [[x - 3, y - px * 0.3], [x1 + 4, y - px * 0.42]], px, { heavy: 1.2 }); if (i === L.length - 1 && l.bird) bird(ink, x1 + 14, y + 3, 24 * k, H === 'A' ? 'A' : 'T'); y += pitch; });
  } return y;
}
