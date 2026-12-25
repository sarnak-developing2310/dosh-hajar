// Signal tools shared by every sound here. Plain JavaScript on Float32Array: runs in the audio worker, in the page and in Node.
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const db = (d) => Math.pow(10, d / 20);
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// Seeded random source: r() 0..1, r.s() -1..1, r.r(a,b) range, r.n() bell curve, r.i(n) integer, r.pick(list).
export function rng(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.s = () => r() * 2 - 1; r.r = (x, y) => x + (y - x) * r(); r.n = () => (r() + r() + r() + r() - 2) * 1.732; r.i = (n) => Math.floor(r() * n); r.pick = (l) => l[Math.floor(r() * l.length)]; return r;
}

// ---- buffers
export const buf = (sec, sr) => new Float32Array(Math.max(1, Math.ceil(sec * sr)));
export function add(dst, src, at = 0, g = 1) { at = Math.round(at); const n = Math.min(src.length, dst.length - at); for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g; return dst; }
export function gain(x, g) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
export const peak = (x) => { let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; };
export function normalize(x, p = 1) { const m = peak(x); return m > 1e-9 ? gain(x, p / m) : x; }
export function fades(x, sr, a = 0.002, b = 0.01) { const n = x.length, na = Math.min(n, Math.round(a * sr)), nb = Math.min(n, Math.round(b * sr)); for (let i = 0; i < na; i++) x[i] *= i / na; for (let i = 0; i < nb; i++) { const t = i / nb; x[n - 1 - i] *= t * t * (3 - 2 * t); } return x; }
export const dc = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; s /= x.length; for (let i = 0; i < x.length; i++) x[i] -= s; return x; };
// Breakpoint envelope sampled per frame: pts [[time, value], ...]; curve 'lin', 'exp' (values > 0) or 'cos'.
export function env(n, sr, pts, curve = 'lin') {
  const o = new Float32Array(n); let k = 0; const last = pts[pts.length - 1];
  for (let i = 0; i < n; i++) { const t = i / sr; while (k < pts.length - 2 && t >= pts[k + 1][0]) k++; const a = pts[k], b = pts[k + 1] || a; let u = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1; u = u < 0 ? 0 : u > 1 ? 1 : u; if (t >= last[0]) { o[i] = last[1]; continue; } o[i] = curve === 'exp' ? Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * u) : curve === 'cos' ? a[1] + (b[1] - a[1]) * (0.5 - 0.5 * Math.cos(Math.PI * u)) : a[1] + (b[1] - a[1]) * u; }
  return o;
}
// Percussive envelope: rise in `a` seconds, then falls 60 dB in t60.
export function perc(n, sr, a, t60, p = 1) { const o = new Float32Array(n), na = Math.max(1, a * sr), k = Math.exp(-6.908 / (t60 * sr)); let v = 1; for (let i = 0; i < n; i++) { if (i < na) o[i] = Math.pow(i / na, p); else { o[i] = v; v *= k; } } return o; }
export const mulEnv = (x, e) => { const n = Math.min(x.length, e.length); for (let i = 0; i < n; i++) x[i] *= e[i]; for (let i = n; i < x.length; i++) x[i] = 0; return x; };

// ---- noise
export function white(n, r) { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 2 - 1; return o; }
export function pink(n, r) { const o = new Float32Array(n); let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = 0.99886 * a + w * 0.0555179; b = 0.99332 * b + w * 0.0750759; c = 0.969 * c + w * 0.153852; d = 0.8665 * d + w * 0.3104856; e = 0.55 * e + w * 0.5329522; f = -0.7616 * f - w * 0.016898; o[i] = (a + b + c + d + e + f + g + w * 0.5362) * 0.11; g = w * 0.115926; } return o; }
export function brown(n, r) { const o = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { l = 0.997 * l + (r() * 2 - 1) * 0.06; o[i] = l; } return o; }
// Slow random curve in -1..1 with about `hz` turns a second (cubic between random points). Loops cleanly over n when loop is set.
export function drift(n, sr, hz, r, loop) { let m = Math.max(2, Math.round((n / sr) * hz)); const v = []; for (let i = 0; i < m + 4; i++) v.push(r.s()); if (loop) for (let i = 0; i < 4; i++) v[m + i] = v[i]; const o = new Float32Array(n), st = m / n; for (let i = 0; i < n; i++) { const p = i * st, k = Math.floor(p), t = p - k, a = v[k], b = v[k + 1], c = v[k + 2], d = v[k + 3]; o[i] = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) * 0.8; } return o; }

// ---- filters
// RBJ biquad, in place. type lp hp bp (peak 0 dB) notch pk ls hs ap; g in dB for shelves and peaks.
export function coef(type, f, q, sr, g = 0) {
  const w = TAU * clamp(f / sr, 0.00001, 0.497), c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, g / 40); let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'notch') { b0 = b2 = 1; b1 = -2 * c; a0 = 1 + al; a1 = b1; a2 = 1 - al; } else if (type === 'ap') { b0 = 1 - al; b1 = -2 * c; b2 = 1 + al; a0 = b2; a1 = b1; a2 = b0; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; } else { const r = 2 * Math.sqrt(A) * al, lo = type === 'ls' ? 1 : -1; b0 = A * (A + 1 - lo * (A - 1) * c + r); b1 = lo * 2 * A * (A - 1 - lo * (A + 1) * c); b2 = A * (A + 1 - lo * (A - 1) * c - r); a0 = A + 1 + lo * (A - 1) * c + r; a1 = -lo * 2 * (A - 1 + lo * (A + 1) * c); a2 = A + 1 + lo * (A - 1) * c - r; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
export function biquad(x, k) { const [b0, b1, b2, a1, a2] = k; let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; } return x; }
export const filt = (x, sr, type, f, q = 0.707, g = 0) => biquad(x, coef(type, f, q, sr, g));
export const lp = (x, sr, f, order = 2) => { for (let i = 0; i < order / 2; i++) filt(x, sr, 'lp', f, order === 4 ? [0.541, 1.307][i] : 0.707); return x; };
export const hp = (x, sr, f, order = 2) => { for (let i = 0; i < order / 2; i++) filt(x, sr, 'hp', f, order === 4 ? [0.541, 1.307][i] : 0.707); return x; };
export const bp = (x, sr, f, q = 1) => filt(x, sr, 'bp', f, q);
export function lp1(x, sr, f) { const a = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; }
export function hp1(x, sr, f) { const a = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] -= y; } return x; }
// State-variable filter with a moving cutoff. f is an array or a function of seconds; q constant or function.
export function sweep(x, sr, type, f, q = 0.8) {
  const o = x; let s1 = 0, s2 = 0, g = 0, k = 1 / (typeof q === 'function' ? q(0) : q), a1 = 0, a2 = 0, a3 = 0; const fn = typeof f === 'function';
  for (let i = 0; i < x.length; i++) { if ((i & 15) === 0) { const fc = clamp(fn ? f(i / sr) : f[i], 12, sr * 0.47); if (typeof q === 'function') k = 1 / q(i / sr); g = Math.tan(Math.PI * fc / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : type === 'hp' ? x[i] - k * v1 - v2 : v1; }
  return o;
}
// Soft saturation. drive 1 = gentle.
export function sat(x, drive = 1) { const k = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * k; return x; }

// ---- modal synthesis
// Adds decaying partials. m: [freq, amp, t60, delay=0, phase=0]. Stops each one when it has fallen 75 dB.
export function ring(dst, sr, m, at = 0, g = 1) {
  const s0 = Math.round(at * sr);
  for (const p of m) { const f = p[0], a = p[1] * g; if (f <= 0 || f > sr * 0.48 || !a) continue; const t60 = Math.max(0.001, p[2]), st = s0 + Math.round((p[3] || 0) * sr), n = Math.min(dst.length - st, Math.ceil(t60 * 1.25 * sr)); if (n <= 0) continue; const r = Math.exp(-6.908 / (t60 * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r, ph = p[4] || 0; let y2 = Math.sin(ph - w) / r * 1, y1 = Math.sin(ph); y2 = Math.sin(ph - w) / r; for (let i = 0; i < n; i++) { if (st + i >= 0) dst[st + i] += y1 * a; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; } }
  return dst;
}
// Resonators driven by an excitation signal: modes [freq, gain, t60]. Returns the sum (exc is untouched).
export function resonate(exc, sr, modes, dry = 0) {
  const n = exc.length, o = new Float32Array(n); if (dry) for (let i = 0; i < n; i++) o[i] = exc[i] * dry;
  for (const m of modes) { if (m[0] > sr * 0.48) continue; const r = Math.exp(-6.908 / (m[2] * sr)), w = TAU * m[0] / sr, a1 = 2 * r * Math.cos(w), a2 = -r * r, g = m[1] * (1 - r * r) * 0.5; let y1 = 0, y2 = 0, x2 = 0, x1 = 0; for (let i = 0; i < n; i++) { const x = exc[i], y = (x - x2) * g + a1 * y1 + a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] += y; } }
  return o;
}
// A short knock: noise shaped to `ms`, lowpassed at f.
export function thud(sr, ms, f, r, sec = ms / 1000 * 6) { const x = white(Math.ceil(sec * sr), r); const k = Math.exp(-6.908 / (ms / 1000 * sr)); let v = 1; for (let i = 0; i < x.length; i++) { x[i] *= v; v *= k; } lp1(x, sr, f); return x; }

// ---- oscillators
// Sum of harmonics with a moving pitch. f: array of Hz per sample. amps: [a1, a2, ...] or function (k, i) of harmonic and sample.
export function harm(f, sr, amps, phase0 = 0) { const n = f.length, o = new Float32Array(n); let ph = phase0; const K = amps.length; for (let i = 0; i < n; i++) { ph += f[i] / sr; if (ph > 1) ph -= 1; const lim = sr * 0.45 / f[i]; let s = 0; const w = TAU * ph, c2 = 2 * Math.cos(w); let y1 = Math.sin(w), y0 = 0; for (let k = 0; k < K && k + 1 < lim; k++) { s += amps[k] * y1; const y = c2 * y1 - y0; y0 = y1; y1 = y; } o[i] = s; } return o; }
const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };
export function saw(f, sr, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { const dt = f[i] / sr; ph += dt; if (ph >= 1) ph -= 1; o[i] = 2 * ph - 1 - blep(ph, dt); } return o; }
export function pulse(f, sr, duty = 0.5, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { const dt = f[i] / sr; ph += dt; if (ph >= 1) ph -= 1; let q = ph + 1 - duty; if (q >= 1) q -= 1; o[i] = (ph < duty ? 1 : -1) + blep(ph, dt) - blep(q, dt); } return o; }
export function sine(f, sr, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { ph += f[i] / sr; if (ph > 1) ph -= 1; o[i] = Math.sin(TAU * ph); } return o; }
export const flat = (n, v) => new Float32Array(n).fill(v);
// Pitch curve in Hz from breakpoints [[t, hz], ...], bent on a log scale.
export const glide = (n, sr, pts) => env(n, sr, pts, 'exp');

// ---- delays and space
// One feedback comb with damping, adds to dst.
export function comb(x, sr, sec, fb, damp) { const d = Math.max(1, Math.round(sec * sr)), b = new Float32Array(d), o = new Float32Array(x.length); let p = 0, l = 0; for (let i = 0; i < x.length; i++) { const y = b[p]; l += (y - l) * (1 - damp); b[p] = x[i] + l * fb; if (++p >= d) p = 0; o[i] = y; } return o; }
export function allpass(x, sr, sec, g) { const d = Math.max(1, Math.round(sec * sr)), b = new Float32Array(d); let p = 0; for (let i = 0; i < x.length; i++) { const y = b[p], v = x[i] + y * g; b[p] = v; if (++p >= d) p = 0; x[i] = y - v * g; } return x; }
// A small baked-in room, for sounds that are always heard with one. Returns [left, right].
export function room(x, sr, sec, size = 1, damp = 0.35, wet = 0.3, tail = sec) {
  const n = x.length + Math.round(tail * sr), src = new Float32Array(n); src.set(x); const out = []; for (let c = 0; c < 2; c++) { const o = new Float32Array(n); for (const d of [0.0297, 0.0371, 0.0411, 0.0437, 0.0531, 0.0597]) { const t = (d + c * 0.00073) * size; add(o, comb(src, sr, t, Math.pow(10, -3 * t / sec), damp), 0, 0.35); } allpass(o, sr, 0.0051 * size + c * 0.0003, 0.6); allpass(o, sr, 0.0127 * size, 0.55); for (let i = 0; i < n; i++) o[i] = src[i] + o[i] * wet; out.push(o); } return out;
}
export const pan = (x, p, spread = 0) => { const a = (p + 1) * Math.PI / 4, l = Math.cos(a) * 1.414, r = Math.sin(a) * 1.414, L = new Float32Array(x.length), R = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { L[i] = x[i] * l; R[i] = x[i] * r; } return [L, R]; };
// Makes a seamless loop: the last `xf` seconds are blended under the start (equal power) and cut off.
export function loopify(x, sr, xf = 0.5) { const m = Math.min(Math.floor(x.length / 2), Math.round(xf * sr)), n = x.length - m, o = x.slice(0, n); for (let i = 0; i < m; i++) { const t = i / m; o[i] = x[i] * Math.sin(t * Math.PI / 2) + x[n + i] * Math.cos(t * Math.PI / 2); } return o; }
// Changes speed and pitch by a constant ratio, cubic.
export function speed(x, rate) { const n = Math.floor((x.length - 4) / rate), o = new Float32Array(Math.max(1, n)); for (let i = 0; i < n; i++) { const p = i * rate + 1, k = Math.floor(p), t = p - k, a = x[k - 1], b = x[k], c = x[k + 1], d = x[k + 2]; o[i] = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); } return o; }
// Lowers the sample rate by a whole factor (dull sounds), with a proper lowpass first.
export function decimate(x, sr, k) { const y = x.slice(); lp(y, sr, sr / k * 0.42, 4); lp(y, sr, sr / k * 0.46, 4); const o = new Float32Array(Math.floor(y.length / k)); for (let i = 0; i < o.length; i++) o[i] = y[i * k]; return o; }

// ---- Fourier
export function fft(re, im, inv) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, a = (inv ? TAU : -TAU) / s, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += s) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// Fast convolution of x with impulse h (full length).
export function convolve(x, h) { const L = x.length + h.length - 1; let n = 1; while (n < h.length * 2) n <<= 1; const B = n - h.length + 1, o = new Float32Array(L), hr = new Float64Array(n), hi = new Float64Array(n); hr.set(h); fft(hr, hi); for (let s = 0; s < x.length; s += B) { const re = new Float64Array(n), im = new Float64Array(n), m = Math.min(B, x.length - s); for (let i = 0; i < m; i++) re[i] = x[s + i]; fft(re, im); for (let i = 0; i < n; i++) { const a = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = a; } fft(re, im, true); for (let i = 0; i < n && s + i < L; i++) o[s + i] += re[i]; } return o; }

// ---- loudness (ITU-R BS.1770): K weighting, 400 ms blocks
const kw = new Map();
export function kweight(x, sr) { let k = kw.get(sr); if (!k) { const sh = () => { const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr), Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K; return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }; const hi = () => { const f0 = 38.13547087602444, Q = 0.5003270373238773, K = Math.tan(Math.PI * f0 / sr), a0 = 1 + K / Q + K * K; return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }; k = [sh(), hi()]; kw.set(sr, k); } return biquad(biquad(x.slice(), k[0]), k[1]); }
// chans: list of Float32Array. Returns { M: loudest 400 ms, I: gated integrated, peak }. Short sounds are padded to one block.
export function loudness(chans, sr) {
  const B = Math.round(0.4 * sr), H = Math.round(0.1 * sr), n = Math.max(B, chans[0].length); const K = chans.map((c) => kweight(c, sr)); const blocks = []; let pk = 0; for (const c of chans) pk = Math.max(pk, peak(c));
  const cum = K.map((c) => { const s = new Float64Array(c.length + 1); for (let i = 0; i < c.length; i++) s[i + 1] = s[i] + c[i] * c[i]; return s; });
  for (let s = 0; s + B <= n; s += H) { let e = 0; for (const c of cum) { const m = c.length - 1; e += c[Math.min(m, s + B)] - c[Math.min(m, s)]; } blocks.push(e / B); } if (chans.length === 1) for (let i = 0; i < blocks.length; i++) blocks[i] *= 2; // a mono sound plays from both speakers
  const L = (e) => -0.691 + 10 * Math.log10(e + 1e-12); let M = -120; for (const b of blocks) M = Math.max(M, L(b)); const g1 = blocks.filter((b) => L(b) > -70); let I = -120; if (g1.length) { const m1 = g1.reduce((a, b) => a + b, 0) / g1.length, th = L(m1) - 10; const g2 = g1.filter((b) => L(b) > th); I = L(g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length)); }
  return { M, I, peak: pk };
}
