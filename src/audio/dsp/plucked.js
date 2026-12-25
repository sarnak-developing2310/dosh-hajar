// Plucked strings: a waveguide string (Karplus-Strong with tuned delay, pick position and two polarisations) into a modal body.
// Every maker: (midi, velocity 0..1, sr, random, options) -> [left, right] or [mono].
import { TAU, add, buf, clamp, fades, filt, hp, lp, lp1, mtof, resonate, ring, thud, white } from './core.js';

// One string. t60 at the fundamental, hf = loop damping 0..0.7 (higher is duller), pos = pluck point, tone = cutoff of the pluck in Hz, grit = share of noise in it.
// bend: cents of extra tension at the start that relaxes over `bt` seconds (hard pluck, or a fretless slide in).
export function string(f0, sec, sr, r, { t60 = 3, hf = 0.3, pos = 0.17, tone = 2500, grit = 0.25, bend = 0, bt = 0.05, stiff = 0 } = {}) {
  const n = Math.ceil(sec * sr), o = new Float32Array(n), w0 = TAU * f0 / sr, a = clamp(hf, 0, 0.92), pd = Math.atan2(a * Math.sin(w0), 1 - a * Math.cos(w0)) / w0, mag = (1 - a) / Math.sqrt(1 - 2 * a * Math.cos(w0) + a * a); const g = Math.min(0.99995, Math.pow(10, -3 / (f0 * t60)) / mag);
  const P = sr / f0, size = Math.ceil(P * 1.12) + 8, b = new Float32Array(size); // excitation: a soft-edged pluck plus a little skin noise, combed by the pluck point
  const m = Math.ceil(P), ex = new Float32Array(m + 1), k = 1 - Math.exp(-TAU * tone / sr); let y1 = 0, y2 = 0; for (let i = 0; i <= m; i++) { const x = (i === 1 ? 1 / k * 0.8 : 0) + r.s() * grit * 0.9; y1 += k * (x - y1); y2 += k * (y1 - y2); ex[i] = y2; } const dp = Math.max(1, Math.round(P * pos)), e2 = new Float32Array(m + 1); for (let i = 0; i <= m; i++) e2[i] = ex[i] - (i >= dp ? ex[i - dp] : 0) * 0.92; let mean = 0; for (let i = 0; i <= m; i++) mean += e2[i]; mean /= m + 1;
  let wp = 0, l = 0, ap = 0, apx = 0; const kb = bend ? Math.exp(-1 / (bt * sr)) : 0; let be = bend; const st = stiff;
  for (let i = 0; i < n; i++) {
    let D = P - pd - (st ? (1 + st) / (1 - st) - 0 : 0); if (be > 0.02 || be < -0.02) { D = (P / Math.pow(2, be / 1200)) - pd - (st ? (1 + st) / (1 - st) : 0); be *= kb; }
    const p = wp - D, q = Math.floor(p), t = p - q; const at = (j) => b[(((q + j) % size) + size) % size]; const c0 = at(-1), c1 = at(0), c2 = at(1), c3 = at(2); let y = c1 + 0.5 * t * (c2 - c0 + t * (2 * c0 - 5 * c1 + 4 * c2 - c3 + t * (3 * (c1 - c2) + c3 - c0)));
    if (st) { const z = -st * y + apx + st * ap; apx = y; ap = z; y = z; } l = (1 - a) * y + a * l; const v = g * l + (i <= m ? e2[i] - mean : 0); b[wp] = v; o[i] = v; if (++wp >= size) wp = 0;
  }
  return o;
}
const BODY = {
  nylon: { dry: 0.42, m: [[101, 1.25, 0.20], [196, 1.55, 0.16], [238, 0.9, 0.13], [288, 0.8, 0.11], [392, 1.0, 0.085], [448, 0.7, 0.075], [534, 0.75, 0.065], [655, 0.55, 0.05], [782, 0.6, 0.045], [935, 0.45, 0.04], [1180, 0.4, 0.03], [1560, 0.35, 0.024], [2150, 0.35, 0.018], [2900, 0.25, 0.013]] },
  steel: { dry: 0.62, m: [[104, 1.0, 0.18], [204, 1.3, 0.13], [252, 0.7, 0.11], [398, 0.8, 0.075], [520, 0.6, 0.06], [760, 0.5, 0.045], [1100, 0.45, 0.03], [1750, 0.4, 0.02], [2600, 0.45, 0.014], [3900, 0.4, 0.01]] },
  skin: { dry: 0.30, m: [[235, 0.7, 0.07], [342, 1.5, 0.055], [518, 1.7, 0.045], [735, 1.35, 0.034], [1040, 1.2, 0.026], [1480, 0.95, 0.018], [2150, 0.75, 0.013], [3100, 0.5, 0.009]] },
  bass: { dry: 0.40, m: [[58, 1.0, 0.24], [98, 1.6, 0.20], [146, 1.1, 0.13], [212, 0.9, 0.10], [330, 0.6, 0.06], [510, 0.4, 0.04], [820, 0.25, 0.025]] },
  violin: { dry: 0.30, m: [[278, 1.3, 0.07], [442, 1.2, 0.055], [540, 1.4, 0.05], [790, 0.8, 0.03], [1180, 0.8, 0.022], [2400, 0.9, 0.013], [3200, 0.5, 0.009]] },
  harp: { dry: 0.55, m: [[132, 0.8, 0.24], [186, 1.0, 0.20], [262, 0.9, 0.15], [371, 0.7, 0.11], [560, 0.5, 0.07], [900, 0.35, 0.04]] },
};
const KIT = {
  guitar: { body: 'nylon', t60: 4.2, hf: 0.30, tone: 1500, v: 2600, pos: 0.19, grit: 0.10, noise: 0.05, len: 3.6, top: 9000 },
  steel: { body: 'steel', t60: 6.5, hf: 0.13, tone: 2600, v: 4200, pos: 0.14, grit: 0.12, noise: 0.05, len: 4.2, top: 12000, stiff: 0 },
  dotara: { body: 'skin', t60: 1.25, hf: 0.16, tone: 3200, v: 4200, pos: 0.11, grit: 0.16, noise: 0.10, len: 1.5, top: 9000, bend: 26, bt: 0.035 },
  bass: { body: 'bass', t60: 3.2, hf: 0.62, tone: 520, v: 900, pos: 0.24, grit: 0.05, noise: 0.05, len: 2.6, top: 2600, bend: 10, bt: 0.05 },
  harp: { body: 'harp', t60: 5.2, hf: 0.22, tone: 1100, v: 2200, pos: 0.36, grit: 0.05, noise: 0.03, len: 4.2, top: 8000 },
};
export function pluck(kind, m, v, sr, r, { sec = 0, slide = 0 } = {}) {
  const K = KIT[kind], f0 = mtof(m), hi = Math.pow(2, -(m - 57) / 20), T = clamp(K.t60 * hi, 0.35, 9); sec = sec || clamp(Math.min(K.len, T * 0.85 + 0.25), 0.5, 5); const hf = clamp(K.hf * Math.pow(2, -(m - 57) / 26), 0.04, 0.8), tone = K.tone + K.v * v;
  const o1 = { t60: T * 0.55, hf, pos: K.pos + r.s() * 0.02, tone, grit: K.grit, bend: (K.bend || 0) * (0.5 + v) + slide, bt: slide ? 0.045 : K.bt }, s1 = string(f0 * (1 + r.s() * 0.0004), sec, sr, r, o1), s2 = string(f0 * (1.0009 + r.s() * 0.0004), sec, sr, r, { ...o1, t60: T, tone: tone * 0.7, pos: o1.pos * 1.3 });
  const n = s1.length, x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { x[i] = s1[i] * 0.72 + s2[i] * 0.34; y[i] = s1[i] * 0.52 + s2[i] * 0.55; }
  const nz = thud(sr, 5, 3200, r, 0.04), B = BODY[K.body]; add(x, nz, 0, K.noise * (0.6 + v)); add(y, nz, 0.0003 * sr, K.noise * (0.6 + v)); const L = resonate(x, sr, B.m, B.dry), R = resonate(y, sr, B.m.map(([f, g, t], i) => [f * (1 + 0.012 * ((i % 3) - 1)), g * (i % 2 ? 1.12 : 0.88), t]), B.dry);
  for (const o of [L, R]) { lp(o, sr, Math.min(K.top, sr * 0.45)); hp(o, sr, kind === 'bass' ? 30 : 60); fades(o, sr, 0.0002, sec * 0.3); } return [L, R];
}
// A section plucking together: several small string bodies, a few ms apart.
export function pizz(m, v, sr, r) { const sec = clamp(0.95 * Math.pow(2, -(m - 60) / 30), 0.45, 1.3), n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n); for (let k = 0; k < 5; k++) { const s = string(mtof(m) * Math.pow(2, r.s() * 6 / 1200), sec, sr, r, { t60: clamp(0.62 * Math.pow(2, -(m - 60) / 20), 0.18, 1.1), hf: 0.42, pos: 0.2 + r() * 0.08, tone: 1100 + 1800 * v, grit: 0.10 }); const b = resonate(s, sr, BODY.violin.m.map(([f, g, t]) => [f * (m < 52 ? 0.45 : m < 60 ? 0.72 : 1) * r.r(0.96, 1.04), g, t]), 0.35), p = (k - 2) / 2.6, d = Math.round(r() * 0.011 * sr); add(L, b, d, 0.4 * (1 - p)); add(R, b, d, 0.4 * (1 + p)); } for (const o of [L, R]) { lp(o, sr, 5200); hp(o, sr, 60); fades(o, sr, 0.0003, sec * 0.35); } return [L, R]; }
// Tanpura: the thread under the string lets the upper partials bloom one after another, so a glow slides down through the note.
export function tanpura(m, v, sr, r, { sec = 6 } = {}) {
  const n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n), f0 = mtof(m), K = Math.min(44, Math.floor(6500 / f0)), T = 7.5 * Math.pow(2, -(m - 50) / 30);
  for (let k = 1; k <= K; k++) { const f = f0 * k * (1 + 0.000012 * k * k) * Math.pow(2, r.s() * 0.6 / 1200), w = TAU * f / sr, p = r.s() * 0.45, base = 0.55 * Math.pow(k, -0.95), tt = T / (1 + Math.pow(f / 2600, 1.3)); let y1 = Math.sin(r() * 0.4), y2 = Math.sin(-w); const c = 2 * Math.cos(w); const H = 64; let e = 0;
    for (let i = 0; i < n; i += H) { const t = i / sr, fc = 620 + 3300 * Math.exp(-t / 1.05), x = Math.log2(f / fc), glow = 0.95 * Math.exp(-x * x / 0.32) * Math.pow(k, -0.28), e1 = (base + glow) * Math.exp(-6.908 * t / tt) * (1 - Math.exp(-t / 0.004)), de = (e1 - e) / H; const m2 = Math.min(H, n - i); for (let j = 0; j < m2; j++) { e += de; L[i + j] += y1 * e * (1 - p); R[i + j] += y1 * e * (1 + p); const y = c * y1 - y2; y2 = y1; y1 = y; } e = e1; } }
  for (const o of [L, R]) { filt(o, sr, 'pk', 420, 0.8, 3); hp(o, sr, 70); fades(o, sr, 0.001, sec * 0.35); for (let i = 0; i < n; i++) o[i] *= 0.2 * (0.5 + v); } return [L, R];
}
