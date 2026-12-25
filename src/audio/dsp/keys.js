// Struck and reed keyboards: felt piano, electric piano, celesta, vibraphone, kalimba, glass drops, harmonium.
// Every maker: (midi, velocity 0..1, sr, random, options) -> [left, right] or [mono].
import { TAU, add, buf, clamp, db, fades, filt, hp, lp, lp1, mtof, mulEnv, perc, pink, ring, smooth, thud, white } from './core.js';

// Adds one decaying partial to both channels at once: the inner loop of all the modal instruments.
function part(L, R, sr, f, aL, aR, t60, ph = 0, from = 0) {
  if (f > sr * 0.47 || f < 12) return; const big = Math.max(Math.abs(aL), Math.abs(aR)); if (big < 2e-5) return;
  const n = Math.min(L.length, from + Math.ceil(t60 * sr * Math.min(1.35, (20 * Math.log10(big) + 92) / 60))), r = Math.exp(-6.908 / (t60 * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r; let y1 = Math.sin(ph), y2 = Math.sin(ph - w) / r;
  for (let i = from; i < n; i++) { L[i] += y1 * aL; R[i] += y1 * aR; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; }
}
// The same soundboard colours every note: a fixed ripple over log frequency.
const board = (f) => 1 + 0.22 * Math.sin(Math.log2(f) * 7.1 + 0.6) + 0.16 * Math.sin(Math.log2(f) * 12.7 + 2.1) + 0.1 * Math.sin(Math.log2(f) * 23.3 + 4.4);

export function piano(m, v, sr, r, { sec = 0, felt = 1 } = {}) {
  const f0 = mtof(m + 0.0006 * (m - 60) * Math.abs(m - 60) / 10), B = Math.exp(-0.0847 * m - 5.82) + Math.exp(0.0926 * m - 13.64);
  const T0 = clamp(11.5 * Math.pow(2, -(m - 60) / 26), 1.4, 17); sec = sec || clamp(T0 * 0.62, 1.8, 6.5); const n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n);
  const fc = (felt ? 390 : 900) * Math.pow(2, (m - 60) / 30) * (0.55 + 1.15 * v), beta = 0.121; const lay = clamp((m - 60) / 60, -0.5, 0.5); // low notes sit left, high notes right
  for (let k = 1; k <= 64; k++) {
    const f = k * f0 * Math.sqrt(1 + B * k * k); if (f > Math.min(sr * 0.45, 9500)) break;
    const strike = Math.pow(Math.abs(Math.sin(k * Math.PI * beta)), 0.62) + 0.03, ham = 1 / (1 + Math.pow(f / fc, 2.55)), low = 1 / (1 + Math.pow(78 / f, 2.4)); const a = strike * ham * low * board(f); if (a < 0.00008) continue;
    const T = T0 / (1 + Math.pow(f / 1150, 1.15)) * r.r(0.85, 1.15), p = clamp(lay * 0.7 + r.s() * 0.32, -0.8, 0.8), gl = Math.sqrt(0.5 - 0.5 * p) * 1.35, gr = Math.sqrt(0.5 + 0.5 * p) * 1.35;
    // three strings: one quick mode moving together, two slow ones apart, a hair out of tune, so the tone breathes as it fades
    const d = (0.10 + 0.00028 * f) * r.r(0.6, 1.4); part(L, R, sr, f, a * 0.74 * gl, a * 0.74 * gr, T * 0.47); part(L, R, sr, f + d, a * 0.17 * gl * 1.3, a * 0.17 * gr * 0.7, T); part(L, R, sr, f - d * 0.8, a * 0.13 * gl * 0.7, a * 0.13 * gr * 1.3, T * 0.86);
    // open strings answering: starts silent, swells for a quarter second, wide
    if (k <= 9 && f < 3200) { const h = 0.042 * Math.pow(a, 0.75) * (0.7 + 0.6 * r()), T2 = clamp(T0 * 0.9, 2.5, 9), e1 = r.r(0.25, 0.9), e2 = -r.r(0.25, 0.9); part(L, R, sr, f + e1, h, h * 0.15, T2, 1); part(L, R, sr, f + e1, -h, -h * 0.15, 0.9, 1); part(L, R, sr, f + e2, h * 0.15, h, T2, 2.2); part(L, R, sr, f + e2, -h * 0.15, -h, 0.9, 2.2); }
  }
  const ta = (felt ? 0.0034 : 0.0014) - 0.0014 * v; for (let i = 0; i < Math.min(n, 0.03 * sr); i++) { const e = 1 - Math.exp(-i / sr / ta); L[i] *= e; R[i] *= e; }
  // hammer and key: felt pushes the soundboard, wood knocks softly underneath
  const hv = (0.05 + 0.09 * v) * (felt ? 1.15 : 0.8), k0 = clamp(1 - (m - 48) / 90, 0.45, 1.15); for (const [f, a, t] of [[71, 1, 0.17], [109, 0.95, 0.15], [163, 0.8, 0.12], [214, 0.62, 0.10], [291, 0.5, 0.08], [402, 0.36, 0.06], [538, 0.26, 0.045], [770, 0.16, 0.03]]) { const p = r.s() * 0.4; part(L, R, sr, f * r.r(0.97, 1.03), a * hv * k0 * (1 - p) * 0.42, a * hv * k0 * (1 + p) * 0.42, t, r() * 3); }
  const fz = thud(sr, 16, 900 + 1500 * v, r, 0.09); lp(fz, sr, 2600); add(L, fz, 0.0008 * sr, hv * 0.9); add(R, fz, 0.0013 * sr, hv * 0.8);
  const e = Math.round(sr * Math.min(0.5, sec * 0.2)); for (let i = 0; i < e; i++) { const q = i / e, g = q * q * (3 - 2 * q); L[n - 1 - i] *= g; R[n - 1 - i] *= g; } return [L, R];
}

// Tine electric piano: a sine through a pickup curve, so the tone is round when soft and barks a little when played harder.
export function rhodes(m, v, sr, r, { sec = 0 } = {}) {
  const f0 = mtof(m), T = clamp(6.5 * Math.pow(2, -(m - 60) / 22), 1.6, 9); sec = sec || clamp(T * 0.65, 1.6, 5); const n = Math.ceil(sec * sr), o = new Float32Array(n), w = TAU * f0 / sr, off = 0.50 + r.s() * 0.02, dr = 0.30 + 0.75 * v; const k = Math.exp(-6.908 / (T * sr)), kf = Math.exp(-6.908 / (0.55 * sr)); let e = 1, e2 = 1;
  const g0 = 1 / (1 + off * off); for (let i = 0; i < n; i++) { const x = Math.sin(w * i) * (e * 0.72 + e2 * 0.28) * dr, q = x + off; o[i] = (1 / (1 + q * q) - g0) * -1.5; e *= k; e2 *= kf; }
  hp(o, sr, 35); const t = buf(0.6, sr); ring(t, sr, [[f0 * 6.27, 0.16 * (0.3 + v), 0.16], [f0 * 17.5 > 9000 ? 0 : f0 * 17.5, 0.05 * v, 0.05], [f0 * 2.0, 0.05, 0.4]]); add(o, t, 0, 0.8); add(o, thud(sr, 8, 1400, r, 0.05), 0, 0.05 + 0.05 * v); lp(o, sr, 5200); for (let i = 0; i < 0.002 * sr; i++) o[i] *= i / (0.002 * sr); return [fades(o, sr, 0.0005, sec * 0.2)];
}

// Tuned bars. kind: celesta, vibes, glock, marimba, kalimba, drop (a water-clear bell used in the rain and notebook cues).
const BARS = {
  celesta: { p: [[1, 1, 1], [2.0, 0.05, 0.5], [2.756, 0.10, 0.22], [5.404, 0.05, 0.09]], T: 2.6, knock: 0.05, at: 0.0012, lp: 9000 },
  vibes: { p: [[1, 1, 1], [3.98, 0.16, 0.32], [10.1, 0.05, 0.08]], T: 5.5, knock: 0.04, at: 0.0016, lp: 7000 },
  glock: { p: [[1, 1, 1], [2.756, 0.24, 0.45], [5.404, 0.14, 0.2], [8.93, 0.05, 0.1]], T: 2.4, knock: 0.05, at: 0.0006, lp: 14000 },
  marimba: { p: [[1, 1, 1], [3.93, 0.12, 0.22], [9.4, 0.04, 0.06]], T: 0.9, knock: 0.14, at: 0.0015, lp: 6000 },
  kalimba: { p: [[1, 1, 1], [2.0, 0.07, 0.6], [5.95, 0.13, 0.14], [11.3, 0.04, 0.05]], T: 1.5, knock: 0.16, at: 0.0012, lp: 7000 },
  drop: { p: [[1, 1, 1], [2.01, 0.14, 0.5], [3.02, 0.06, 0.25], [5.2, 0.05, 0.1]], T: 2.2, knock: 0.02, at: 0.003, lp: 8000 },
};
export function bar(kind, m, v, sr, r) {
  const K = BARS[kind], f0 = mtof(m), T = clamp(K.T * Math.pow(2, -(m - 72) / 24), 0.35, 7), sec = clamp(T * 0.8, 0.5, 4.5), n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n);
  for (const [q, a, t] of K.p) { const up = q === 1 ? 1 : 0.35 + 1.1 * v, p = r.s() * 0.3, d = 0.12 + f0 * 0.0002; part(L, R, sr, f0 * q, a * up * (1 - p) * 0.8, a * up * (1 + p) * 0.8, T * t * 0.7); if (t > 0.4) { part(L, R, sr, f0 * q + d, a * up * 0.3, 0, T * t); part(L, R, sr, f0 * q - d, 0, a * up * 0.3, T * t); } }
  for (let i = 0; i < K.at * 6 * sr; i++) { const e = 1 - Math.exp(-i / sr / K.at); L[i] *= e; R[i] *= e; } const h = thud(sr, 9, 1800, r, 0.06), h2 = buf(0.12, sr); ring(h2, sr, [[230, 0.5, 0.07], [410, 0.4, 0.05], [690, 0.3, 0.035]]); for (const o of [L, R]) { add(o, h, r() * 0.0006 * sr, K.knock * (0.5 + v)); add(o, h2, 0, K.knock * (0.5 + v)); lp(o, sr, K.lp); fades(o, sr, 0.0002, sec * 0.25); } return [L, R];
}

// Harmonium: brass reeds, two to a key, in a wooden box with breathing bellows. Plays a held note of `sec` seconds.
export function harmonium(m, v, sr, r, { sec = 2, bell = null } = {}) {
  const n = Math.ceil((sec + 0.14) * sr), f0 = mtof(m), o = new Float32Array(n), cents = [[-2.1, 1, 1], [2.4, 0.75, 1], [0.8, 0.30, 2]]; const box = (f) => 0.55 + 1.0 * Math.exp(-Math.pow(Math.log2(f / 820), 2) / 0.35) + 0.75 * Math.exp(-Math.pow(Math.log2(f / 2300), 2) / 0.2) + 0.3 * Math.exp(-Math.pow(Math.log2(f / 330), 2) / 0.3);
  for (const [c, g, oct] of cents) { const f = f0 * oct * Math.pow(2, (c + r.s() * 0.6) / 1200), K = Math.min(40, Math.floor(8200 / f)), a = []; for (let k = 1; k <= K; k++) a.push(g * Math.pow(k, -0.62) * box(k * f) * (k === 1 ? 0.75 : 1) * (0.9 + 0.2 * r()) * Math.exp(-Math.pow(k * f / 3100, 1.7))); let ph = r(); const w = f / sr; for (let i = 0; i < n; i++) { ph += w; if (ph > 1) ph -= 1; const x = TAU * ph, c2 = 2 * Math.cos(x); let y1 = Math.sin(x), y0 = 0, s = 0; for (let k = 0; k < K; k++) { s += a[k] * y1; const y = c2 * y1 - y0; y0 = y1; y1 = y; } o[i] += s; } }
  const p0 = r() * 6; for (let i = 0; i < n; i++) { const t = i / sr, at = 1 - Math.exp(-t / 0.032), re = t > sec ? Math.max(0, 1 - (t - sec) / 0.12) : 1; o[i] *= at * re * re * (0.9 + 0.055 * Math.sin(TAU * 0.62 * t + p0) + 0.03 * Math.sin(TAU * 1.7 * t + p0 * 2)) * (0.28 + 0.3 * v); }
  const air = pink(n, r); filt(air, sr, 'bp', 1500, 0.6); for (let i = 0; i < n; i++) o[i] += air[i] * 0.012 * Math.min(1, i / sr / 0.05) * (i / sr > sec ? Math.max(0, 1 - (i / sr - sec) / 0.12) : 1); add(o, thud(sr, 10, 900, r, 0.06), 0, 0.02); return [fades(o, sr, 0.001, 0.01)];
}
