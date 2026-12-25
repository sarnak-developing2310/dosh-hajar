// The gestures everyday sounds are made of: struck bodies, paper, water, friction, moving air, motors.
// Everything returns a mono Float32Array. Loops are built on a circle (addw, around), so they join without a seam.
import { TAU, add, buf, clamp, env, filt, flat, glide, harm, lp1, mulEnv, pink, resonate, ring, sweep, thud, white } from './core.js';

// Modes of small objects: [frequency ratio, level, decay ratio].
export const BODY = {
  wood: [[1, 1, 1], [1.58, 0.5, 0.8], [2.57, 0.6, 0.6], [4.1, 0.3, 0.45], [5.4, 0.2, 0.35]],
  box: [[1, 1, 1], [1.47, 0.8, 0.9], [2.09, 0.55, 0.7], [2.56, 0.4, 0.6], [3.4, 0.3, 0.5], [4.9, 0.15, 0.35]],
  steel: [[1, 0.6, 1], [1.51, 1, 1], [2.27, 0.9, 0.85], [2.93, 0.7, 0.8], [3.72, 0.55, 0.7], [4.61, 0.5, 0.6], [5.9, 0.35, 0.5], [7.4, 0.25, 0.4], [9.1, 0.18, 0.35]],
  glass: [[1, 1, 1], [2.32, 0.7, 0.7], [4.25, 0.45, 0.5], [6.6, 0.25, 0.35], [9.4, 0.12, 0.25]],
  clay: [[1, 1, 1], [1.87, 0.7, 0.75], [2.9, 0.45, 0.55], [4.3, 0.2, 0.4]],
  coin: [[1, 0.8, 1], [1.73, 1, 0.85], [2.33, 0.7, 0.7], [2.92, 0.5, 0.6], [3.9, 0.35, 0.45]],
  bell: [[0.5, 0.22, 1.7], [1, 1, 1.25], [1.19, 0.4, 1], [1.5, 0.35, 0.9], [2, 0.85, 0.8], [2.51, 0.35, 0.6], [2.66, 0.3, 0.55], [3.01, 0.4, 0.5], [4.17, 0.3, 0.4], [5.43, 0.2, 0.3]],
  gong: [[1, 0.8, 1.3], [1.41, 0.6, 1], [1.87, 0.9, 1.1], [2.23, 0.7, 0.9], [2.74, 0.8, 0.8], [3.31, 0.6, 0.7], [3.97, 0.5, 0.6], [4.8, 0.4, 0.5], [5.9, 0.3, 0.4], [7.3, 0.2, 0.3]],
  skin: [[1, 1, 1], [1.59, 0.6, 0.7], [2.14, 0.45, 0.6], [2.3, 0.3, 0.5], [2.65, 0.3, 0.45], [2.92, 0.2, 0.4]],
};
// A sheet of tin has a crowd of modes. n of them between lo and hi.
export const sheet = (r, lo, hi, n, tilt = 0.5) => { const m = []; for (let i = 0; i < n; i++) { const u = (i + r()) / n, f = lo * Math.pow(hi / lo, u); m.push([f / lo, r.r(0.4, 1) * Math.pow(f / lo, -tilt), Math.pow(f / lo, -0.45) * r.r(0.6, 1.3)]); } return m; };

// One knock on a body. f: lowest mode. t: its 60 dB decay. hard: above this the striker is too soft to excite (Hz). twin: beating pairs.
export function hit(sr, r, kind, f, { t = 0.12, ms = 1.2, hard = 5000, noise = 0.25, spread = 0.015, twin = 0, sec = 0, v = 1 } = {}) {
  const set = typeof kind === 'string' ? BODY[kind] : kind, o = buf(sec || t * 1.4 + 0.03, sr), m = []; for (const [q, a, d] of set) { const fr = f * q * (1 + r.s() * spread), g = v * a * r.r(0.75, 1.2) / (1 + (fr / hard) ** 2); m.push([fr, g, t * d]); if (twin) m.push([fr * (1 + twin * r.r(0.5, 1.5)), g * 0.6, t * d * 0.92]); }
  ring(o, sr, m); if (noise) add(o, thud(sr, ms, hard * 1.4, r), 0, noise * v); return o;
}
export const lay = (sr, sec, parts) => { const o = buf(sec, sr); for (const [at, x, g = 1] of parts) add(o, x, at * sr, g); return o; };
export const pt = (pts, t) => { if (typeof pts === 'number') return pts; if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };

// ---- circles
export function addw(dst, src, at = 0, g = 1) { const n = dst.length; let p = ((Math.round(at) % n) + n) % n; for (let i = 0; i < src.length; i++) { dst[p] += src[i] * g; if (++p >= n) p = 0; } return dst; }
export const around = (x, fn) => { const n = x.length, y = new Float32Array(n * 2); y.set(x); y.set(x, n); const z = fn(y) || y; return z.slice(n); }; // runs a filter round the loop twice and keeps the settled lap

// ---- air: noise with a moving level and a moving band. g, f: number or [[t, value], ...]
export function air(sr, r, sec, g, f, { q = 0.8, type = 'bp', src = 'white', curve = 'lin' } = {}) {
  const n = Math.ceil(sec * sr), x = src === 'pink' ? pink(n, r) : white(n, r); if (typeof f === 'number') filt(x, sr, type, f, q); else sweep(x, sr, type, glide(n, sr, f), q); return mulEnv(x, typeof g === 'number' ? flat(n, g) : env(n, sr, g, curve));
}
// ---- crackle: a Poisson shower of tiny ringing clicks. Paper, leaves, fat, plastic, gravel. pow: how much rarer the loud ones are.
export function crackle(sr, r, sec, rate, { lo = 1200, hi = 8000, ms = 2.5, pow = 3, g = 1, wrap = false } = {}) {
  const n = Math.ceil(sec * sr), o = new Float32Array(n), top = typeof rate === 'number' ? rate : Math.max(...rate.map((p) => p[1])); let t = 0; if (top <= 0) return o; const G = new Float32Array(Math.ceil(ms * 0.0025 * sr) + 4);
  for (;;) { t += -Math.log(1 - r() * 0.9999) / top; if (t >= sec) break; if (typeof rate !== 'number' && r() * top > pt(rate, t)) continue; const f = lo * Math.pow(hi / lo, r()), T = ms / 1000 * r.r(0.5, 1.8), a = Math.pow(r(), pow) * pt(g, t); G.fill(0); ring(G, sr, [[f, a, T, 0, r.s() * 2], [f * r.r(1.3, 2.1), a * 0.5, T * 0.7, 0, r.s() * 2]]); if (wrap) addw(o, G, t * sr); else add(o, G, t * sr); } return o;
}
// ---- water: bubbles ring at a pitch set by their size and rise as they reach the surface
export function bubble(dst, sr, t0, f0, a, xi = 0.1, wrap = false) { const rad = 3 / f0, d = 0.13 / rad + 0.0072 * Math.pow(rad, -1.5), n = Math.min(Math.ceil(6.2 / d * sr), Math.ceil(0.4 * sr)), s = Math.round(t0 * sr), N = dst.length, sg = xi * d; let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, at = Math.min(1, i / (0.0012 * sr)); ph += TAU * f0 * (1 + sg * t) / sr; let p = s + i; if (p >= N) { if (!wrap) break; p -= N; } if (p >= 0) dst[p] += Math.sin(ph) * Math.exp(-d * t) * a * at; } return dst; }
export function bubbles(sr, r, sec, rate, { lo = 500, hi = 3000, g = 1, pow = 2.5, xi = 0.1, wrap = false, skew = 1 } = {}) { const o = buf(sec, sr), top = typeof rate === 'number' ? rate : Math.max(...rate.map((p) => p[1])); let t = 0; if (top <= 0) return o; for (;;) { t += -Math.log(1 - r() * 0.9999) / top; if (t >= sec) break; if (typeof rate !== 'number' && r() * top > pt(rate, t)) continue; const L = typeof lo === 'number' ? lo : pt(lo, t), H = typeof hi === 'number' ? hi : pt(hi, t); bubble(o, sr, t, L * Math.pow(H / L, Math.pow(r(), skew)), Math.pow(r(), pow) * pt(g, t), xi * r.r(0, 2), wrap); } return o; }
// ---- friction. creak: slow sticking and slipping that excites a body; f: pulses a second over time.
export function creak(sr, r, sec, f, { body = [[420, 1, 0.05], [980, 0.7, 0.03], [1900, 0.4, 0.02]], rough = 0.12, g = 1, hard = 5000 } = {}) { const n = Math.ceil(sec * sr), x = new Float32Array(n); let t = 0.002; while (t < sec - 0.02) { const a = pt(g, t) * r.r(0.6, 1), p = Math.round(t * sr); x[p] += a; x[p + 1] -= a * 0.6; if (r() < 0.3) x[p + Math.round(r.r(0.0004, 0.0016) * sr)] += a * 0.5; t += (1 + r.n() * rough) / Math.max(4, pt(f, t)); } lp1(x, sr, hard); return resonate(x, sr, body.map(([q, a, d]) => [q, a / Math.max(0.002, 6.9 / (d * sr)) * 0.5, d]), 0.15); }
// squeak: a held friction tone with a few harmonics and a nervous pitch
export function squeak(sr, r, sec, f, g, { amps = [1, 0.6, 0.35, 0.2, 0.12], shake = 0.02, noise = 0.08 } = {}) { const n = Math.ceil(sec * sr), F = typeof f === 'number' ? flat(n, f) : glide(n, sr, f); let w = 0; for (let i = 0; i < n; i++) { if ((i & 31) === 0) w = w * 0.92 + r.n() * shake * 0.4; F[i] *= 1 + w; } const o = harm(F, sr, amps); const h = white(n, r); sweep(h, sr, 'bp', F, 3); for (let i = 0; i < n; i++) o[i] += h[i] * noise * 4; return mulEnv(o, typeof g === 'number' ? flat(n, g) : env(n, sr, g)); }
export function scrape(sr, r, sec, g, f, { q = 0.9, grit = 0.6, rate = 180 } = {}) { const x = air(sr, r, sec, g, f, { q }), m = lp1(lp1(white(x.length, r), sr, rate), sr, rate * 2); let p = 0; for (const v of m) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= 1 - grit + grit * Math.abs(m[i]) / p * 2.4; return x; }
// ---- tuned electric beeper and a small speaker to put it in
export function beep(sr, sec, f, { amps = [1, 0, 0.3, 0, 0.12], a = 0.003, b = 0.01 } = {}) { const n = Math.ceil(sec * sr), o = harm(typeof f === 'number' ? flat(n, f) : glide(n, sr, f), sr, amps), na = a * sr, nb = b * sr; for (let i = 0; i < n; i++) o[i] *= Math.min(1, i / na, (n - i) / nb); return o; }
export function speaker(x, sr, { lo = 350, hi = 3800, drive = 1.6, res = 900 } = {}) { filt(x, sr, 'hp', lo, 0.9); filt(x, sr, 'pk', res, 1.4, 5); filt(x, sr, 'lp', hi, 0.8); let p = 1e-9; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / p * drive); filt(x, sr, 'lp', hi * 1.15, 0.7); return x; }

// ---- engines on a circle. hz: firings a second (made to fit the loop), cyl: firing order pattern length.
export function engine(sr, r, { sec = 4, hz = 30, cyl = 4, uneven = 0.12, jit = 0.02, ms = 9, tone = 90, pipe = [[95, 1, 3], [190, 0.7, 4], [330, 0.4, 5]], clat = 0.2, clatHz = [900, 3200], hiss = 0.15, hissHz = 1200, bright = 900 } = {}) {
  const n = Math.round(sec * sr), k = Math.max(cyl, Math.round(hz * sec / cyl) * cyl), P = n / k, o = new Float32Array(n), amp = Array.from({ length: cyl }, () => 1 + r.s() * uneven * 2), off = Array.from({ length: cyl }, () => r.s() * uneven * 0.25), L = Math.ceil(ms / 1000 * 5 * sr), one = new Float32Array(L);
  for (let i = 0; i < k; i++) { const a = amp[i % cyl] * (1 + r.n() * jit * 3), f = tone * (1 + r.n() * jit), T = ms / 1000; let l = 0; for (let j = 0; j < L; j++) { const t = j / sr, e = Math.exp(-t / T) * Math.min(1, t / 0.0008); l += (r.s() - l) * 0.35; one[j] = e * (Math.sin(TAU * f * t) + 0.55 * Math.sin(TAU * f * 2.03 * t) * Math.exp(-t / T) + l * 0.5); } addw(o, one, (i + off[i % cyl] + r.n() * jit * 0.4) * P, a); }
  let y = around(o, (z) => { const w = new Float32Array(z.length); for (const [f, g, q] of pipe) add(w, filt(z.slice(), sr, 'bp', f, q), 0, g * 1.6); add(w, lp1(lp1(z.slice(), sr, bright), sr, bright * 2), 0, 0.5); return w; });
  if (clat) { const c = new Float32Array(n), m = k; for (let i = 0; i < m; i++) { const g = new Float32Array(Math.ceil(0.012 * sr)), f = clatHz[0] * Math.pow(clatHz[1] / clatHz[0], r()); ring(g, sr, [[f, 1, 0.006], [f * 1.7, 0.6, 0.004]], 0, r.r(0.3, 1)); addw(c, g, (i + 0.35 + r.n() * 0.06) * P); } add(y, c, 0, clat * 0.35); }
  if (hiss) { const h = around(white(n, r), (z) => { filt(z, sr, 'bp', hissHz, 0.6); }); for (let i = 0; i < n; i++) { const ph = (i / P) % 1; y[i] += h[i] * hiss * (0.55 + 0.45 * Math.cos(TAU * ph)); } } return y;
}
// A steady whine with harmonics on a circle: electric motors, gears.
export function whine(sr, sec, hz, amps, wob = null) { const n = Math.round(sec * sr), k = Math.round(hz * sec), o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; const p = TAU * (k * i / n + (wob ? wob[i] : 0)); for (let h = 0; h < amps.length; h++) if (amps[h] && (h + 1) * hz < sr * 0.45) s += amps[h] * Math.sin(p * (h + 1)); o[i] = s; } return o; }
// Noise bed on a circle: list of [type, freq, q, gain] bands.
export function bed(sr, r, sec, bands, src = 'white') { const n = Math.round(sec * sr), x = src === 'pink' ? pink(n, r) : white(n, r), o = new Float32Array(n); for (const [type, f, q, g] of bands) add(o, around(x, (z) => { filt(z, sr, type, f, q); if (type === 'lp' || type === 'hp') filt(z, sr, type, f, q); }), 0, g); return o; }
export const loopDrift = (n, r, turns, lo = 0, hi = 1) => { const h = []; for (let i = 0; i < 4; i++) h.push([Math.max(1, Math.round(turns * r.r(0.5, 1.9))), r() * TAU, r.r(0.4, 1)]); const s = h.reduce((a, b) => a + b[2], 0), o = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (const [k, p, a] of h) v += Math.sin(TAU * k * i / n + p) * a; o[i] = lo + (hi - lo) * clamp(0.5 + 0.62 * v / s, 0, 1); } return o; };

// Recipes are written against a bound toolbox: S(sampleRate, (tools) => buffer)
export const S = (rate, fn) => [rate, (r, sr, k) => fn({ r, sr, k, pick: (l) => l[k % l.length], hit: (a, f, o) => hit(sr, r, a, f, o), air: (d, g, f, o) => air(sr, r, d, g, f, o), crackle: (d, n, o) => crackle(sr, r, d, n, o), bubbles: (d, n, o) => bubbles(sr, r, d, n, o), creak: (d, f, o) => creak(sr, r, d, f, o), squeak: (d, f, g, o) => squeak(sr, r, d, f, g, o), scrape: (d, g, f, o) => scrape(sr, r, d, g, f, o), beep: (d, f, o) => beep(sr, d, f, o), mix: (d, parts) => lay(sr, d, parts), sheet: (a, b, n, t) => sheet(r, a, b, n, t), engine: (o) => engine(sr, r, o), bed: (d, b, s) => bed(sr, r, d, b, s), whine: (d, hz, a, w) => whine(sr, d, hz, a, w), slow: (n, turns, a, b) => loopDrift(n, r, turns, a, b), sing: (x, modes, dry) => resonate(x, sr, modes, dry), speaker: (x, o) => speaker(x, sr, o) })];
