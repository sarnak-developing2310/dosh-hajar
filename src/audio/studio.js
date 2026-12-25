// Turns what a score asks for into finished, level-matched buffers. Used by the audio worker and by the Node test bench.
import { gain, fades, hash, loudness, rng, clamp } from './dsp/core.js';
import { bar, harmonium, piano, rhodes } from './dsp/keys.js';
import { pizz, pluck, tanpura } from './dsp/plucked.js';
import { drum } from './dsp/drums.js';
import { esraj, flute, hum, pad, strings } from './dsp/sustained.js';

const VEL = [0.30, 0.56, 0.86]; // the three recorded touches
const RATE = { bass: 24000, tanpura: 24000, glock: 44100, harmonium: 32000 }, BRIGHT = new Set(['swirl', 'brush', 'shaker', 'shaker2', 'hat', 'triangle', 'manjira', 'ghungroo', 'kansar', 'dhak', 'dhak_l', 'dhak_r', 'clap', 'snap', 'stick', 'block', 'tick']);
// Rounds off the highest peaks the way tape does: quiet parts pass unchanged, a peak comes out at k*tanh(1/k) of its height.
const tame = (ch, k) => { let p = 0; for (const c of ch) for (const x of c) if (x > p) p = x; else if (-x > p) p = -x; p = p * k + 1e-9; for (const c of ch) for (let i = 0; i < c.length; i++) c[i] = p * Math.tanh(c[i] / p); return ch; };
// k = [instrument, midi, touch 0..2, seconds kept] or ['drum', stroke, touch, tuning]. Pitched notes all come out equally loud (-20 LUFS over their loudest 400 ms); the score decides dynamics.
export function note(k, take = 0) {
  const [inst, m, t, s] = k, v = VEL[t], r = rng(hash(k.join('|') + '#' + take)); let ch, sr = RATE[inst] || 32000;
  if (inst === 'drum') { sr = BRIGHT.has(m) ? 44100 : 32000; ch = tame(drum(m, v, sr, r, s || 62), 0.55); const g = 0.42; ch.forEach((c) => gain(c, g)); return { ch, sr }; }
  if (inst === 'piano') { sr = m < 55 ? 24000 : 32000; ch = piano(m, v, sr, r, { sec: Math.min(s, 6.2) }); } else if (inst === 'rhodes') ch = rhodes(m, v, sr, r, { sec: Math.min(s, 4.5) }); else if (inst === 'pizz') ch = pizz(m, v, sr, r); else if (inst === 'tanpura') ch = tanpura(m, v, sr, r); else if (inst === 'harmonium') ch = harmonium(m, 0.6, sr, r, { sec: s });
  else if (inst === 'guitar' || inst === 'steel' || inst === 'dotara' || inst === 'bass' || inst === 'harp') ch = pluck(inst, m, v, sr, r, { sec: Math.min(s, 4.4) }); else ch = bar(inst, m, v, sr, r);
  tame(ch, 0.72); ch.forEach((c) => fades(c, sr, 0, 0.06)); const L = loudness(ch, sr); const want = -20 + clamp((m - 66) * -0.05, -1.2, 1.2); ch.forEach((c) => gain(c, Math.min(Math.pow(10, (want - L.M) / 20), 0.95 / (L.peak + 1e-6)))); return { ch, sr };
}
// Fixed trims, measured once, so a line written at loudness 0.6 lands near -24 LUFS whatever plays it.
const CAL = { flute: -14.2, esraj: -18.5, hum: -12.6, strings: -10.0, pad: 1.0 };
export function stem(s, seed = 1) {
  const r = rng(hash(s.kind + s.t.toFixed(3)) ^ seed), sr = s.kind === 'pad' ? 24000 : 32000; let ch; const d = JSON.parse(JSON.stringify(s.data));
  if (s.kind === 'flute') ch = flute(d, sr, r, s.opt); else if (s.kind === 'esraj') { const k = s.opt.key || 62; ch = esraj(d, sr, r, { taraf: [-12, -10, -8, -7, -5, -3, -1, 0, 2, 4, 5, 7, 9, 12].map((x) => k + x) }); } else if (s.kind === 'hum') ch = hum(d, sr, r, s.opt); else if (s.kind === 'strings') ch = strings(d, sr, r, s.opt); else ch = pad(d, sr, r, s.opt);
  const g = Math.pow(10, CAL[s.kind] / 20); ch.forEach((c) => gain(c, g)); return { ch, sr };
}
