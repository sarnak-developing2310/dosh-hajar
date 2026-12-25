// Impulse responses for places, built from first reflections and a coloured tail. ir(kind, sr, random) -> [left, right], unit energy.
import { add, allpass, buf, coef, biquad, gain, hp, lp, lp1, white } from './core.js';
// t: seconds to fall 60 dB in three bands (below 300 Hz, middle, above 3 kHz); pre: gap before the tail; early: [ms, level] pairs; dens: how fast the tail thickens
export const SPACES = {
  hall: { t: [2.7, 2.35, 1.35], pre: 0.022, early: [[11, 0.35], [17, 0.3], [23, 0.28], [31, 0.24], [41, 0.2], [53, 0.16]], tail: 1, build: 0.030 },
  room: { t: [0.42, 0.34, 0.22], pre: 0.004, early: [[3.1, 0.8], [5.2, 0.7], [7.7, 0.6], [11, 0.45], [15, 0.3]], tail: 0.8, build: 0.004 },
  cafe: { t: [1.25, 1.05, 0.55], pre: 0.012, early: [[8, 0.5], [13, 0.45], [19, 0.4], [28, 0.3], [37, 0.2]], tail: 1, build: 0.015 },
  lane: { t: [0.55, 0.75, 0.45], pre: 0.006, early: [[9, 0.9], [18, 0.62], [27, 0.45], [36, 0.32], [45, 0.22], [13, 0.4], [31, 0.25]], tail: 0.55, build: 0.01 },
  street: { t: [0.75, 1.0, 0.45], pre: 0.03, early: [[34, 0.7], [58, 0.5], [71, 0.42], [96, 0.3], [122, 0.22]], tail: 0.45, build: 0.04 },
  park: { t: [0.5, 0.7, 0.3], pre: 0.05, early: [[70, 0.3], [120, 0.22], [180, 0.16]], tail: 0.3, build: 0.08 },
  station: { t: [3.4, 3.0, 1.3], pre: 0.032, early: [[21, 0.35], [38, 0.3], [55, 0.26], [77, 0.2], [101, 0.16]], tail: 1, build: 0.05 },
  platform: { t: [2.1, 2.2, 1.0], pre: 0.010, early: [[12, 0.6], [21, 0.5], [29, 0.44], [43, 0.36], [58, 0.28], [74, 0.2]], tail: 0.9, build: 0.02 },
  tunnel: { t: [3.2, 2.4, 0.8], pre: 0.008, early: [[7, 0.6], [14, 0.55], [21, 0.5], [28, 0.44], [35, 0.38], [49, 0.3]], tail: 1, build: 0.03 },
  river: { t: [0.9, 1.3, 0.35], pre: 0.09, early: [[160, 0.2], [310, 0.13]], tail: 0.35, build: 0.12 },
};
export function ir(kind, sr, r) {
  const S = SPACES[kind] || SPACES.room, sec = Math.min(3.4, Math.max(...S.t) * 1.05), n = Math.ceil((sec + S.pre) * sr), out = [];
  for (let c = 0; c < 2; c++) {
    const o = new Float32Array(n), w = white(n, r), low = lp(w.slice(), sr, 300), high = hp(w.slice(), sr, 3000), mid = lp(hp(w.slice(), sr, 300), sr, 3000), p0 = Math.round(S.pre * sr), k = S.t.map((t) => Math.exp(-6.908 / (t * sr))); let e = [1.0, 0.85, 0.42]; const bu = 1 - Math.exp(-1 / (S.build * sr)); let b = 0;
    for (let i = p0; i < n; i++) { b += (1 - b) * bu; o[i] = (low[i] * e[0] + mid[i] * e[1] + high[i] * e[2]) * b * S.tail; e[0] *= k[0]; e[1] *= k[1]; e[2] *= k[2]; }
    let s = 0; for (let i = 0; i < n; i++) s += o[i] * o[i]; const g = S.tail * 0.75 / Math.sqrt(s + 1e-12); gain(o, g); let E = 0; for (const [, a] of S.early) E += a * a; for (const [ms, a] of S.early) { const x = buf(0.004, sr); x[2] = r() < 0.5 ? 1 : -1; lp1(x, sr, 5200 - ms * 30 > 1200 ? 5200 - ms * 30 : 1200); add(o, x, (ms * (1 + (c ? 0.031 : -0.021) * (0.5 + r()))) / 1000 * sr, a / Math.sqrt(E) * 0.66 * 1.6); }
    hp(o, sr, 90); const f = Math.round(0.08 * sr); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; out.push(o);
  }
  let s = 0; for (const o of out) for (let i = 0; i < n; i++) s += o[i] * o[i]; const g = 1 / Math.sqrt(s / 2 + 1e-12); out.forEach((o) => gain(o, g)); return out;
}
