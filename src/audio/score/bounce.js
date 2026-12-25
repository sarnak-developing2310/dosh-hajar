// Plays a whole take into one stereo buffer, hall included. Used for stingers (short enough to keep whole) and by the lab.
import { add, convolve, rng } from '../dsp/core.js'; import { ir } from '../dsp/space.js'; import { note, stem } from '../studio.js';
let HALL = null;
export function bounce(take, SR = 32000) {
  const n = Math.ceil((take.len + take.tail) * SR), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)], notes = new Map(); const strip = (ch) => { const c = take.mix[ch] || {}, g = Math.pow(10, (c.g || 0) / 20), p = c.pan || 0; return { l: g * Math.min(1, 1 - p), r: g * Math.min(1, 1 + p), w: c.rev ?? 0.25, rel: c.rel ?? 0.16 }; };
  const put = (b, at0, g, s, D) => { const st = b.sr / SR, len = b.ch[0].length, kr = Math.exp(-1 / (s.rel / 3 * SR)); let ge = g; for (let i = 0; ; i++) { const p = i * st, q = Math.floor(p); if (q + 1 >= len || at0 + i >= n || i > D + s.rel * 2.5 * SR) break; if (i > D) ge *= kr; const u = p - q; for (let x = 0; x < 2; x++) { const a = b.ch[Math.min(x, b.ch.length - 1)], v = (a[q] + (a[q + 1] - a[q]) * u) * ge * (x ? s.r : s.l); dry[x][at0 + i] += v; wet[x][at0 + i] += v * s.w; } } };
  for (const e of take.ev) { const id = e.k.join('|'); let b = notes.get(id); if (!b) notes.set(id, b = note(e.k)); put(b, Math.round(e.t * SR), e.g, strip(e.ch), e.d * SR); }
  for (const s of take.stems) put(stem(s, take.seed), Math.round(s.t * SR), 1, strip(s.ch), 1e12);
  HALL ||= ir('hall', SR, rng(7)); for (let x = 0; x < 2; x++) add(dry[x], convolve(wet[x], HALL[x]), 0, 1); return { ch: dry, sr: SR };
}
