// Dosh Hajar, packed by tools/pack.mjs from 30 modules
const __root = new URL("../../", import.meta.url), __reg = {}, __url = (p) => new URL(p, __root).href, __imp = (u, from) => { const id = new URL(u, 'file:///' + from).pathname.slice(1); return __reg[id] ? Promise.resolve(__reg[id]) : Promise.reject(new Error('Failed to fetch dynamically imported module: ' + id)); };
let $0, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29;
// ---- src/audio/dsp/core.js
{

// Signal tools shared by every sound here. Plain JavaScript on Float32Array: runs in the audio worker, in the page and in Node.
const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const db = (d) => Math.pow(10, d / 20);
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// Seeded random source: r() 0..1, r.s() -1..1, r.r(a,b) range, r.n() bell curve, r.i(n) integer, r.pick(list).
function rng(seed) {
  let a = (typeof seed === 'string' ? hash(seed) : seed) >>> 0; const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.s = () => r() * 2 - 1; r.r = (x, y) => x + (y - x) * r(); r.n = () => (r() + r() + r() + r() - 2) * 1.732; r.i = (n) => Math.floor(r() * n); r.pick = (l) => l[Math.floor(r() * l.length)]; return r;
}

// ---- buffers
const buf = (sec, sr) => new Float32Array(Math.max(1, Math.ceil(sec * sr)));
function add(dst, src, at = 0, g = 1) { at = Math.round(at); const n = Math.min(src.length, dst.length - at); for (let i = Math.max(0, -at); i < n; i++) dst[at + i] += src[i] * g; return dst; }
function gain(x, g) { for (let i = 0; i < x.length; i++) x[i] *= g; return x; }
const peak = (x) => { let m = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > m) m = v; } return m; };
function normalize(x, p = 1) { const m = peak(x); return m > 1e-9 ? gain(x, p / m) : x; }
function fades(x, sr, a = 0.002, b = 0.01) { const n = x.length, na = Math.min(n, Math.round(a * sr)), nb = Math.min(n, Math.round(b * sr)); for (let i = 0; i < na; i++) x[i] *= i / na; for (let i = 0; i < nb; i++) { const t = i / nb; x[n - 1 - i] *= t * t * (3 - 2 * t); } return x; }
const dc = (x) => { let s = 0; for (let i = 0; i < x.length; i++) s += x[i]; s /= x.length; for (let i = 0; i < x.length; i++) x[i] -= s; return x; };
// Breakpoint envelope sampled per frame: pts [[time, value], ...]; curve 'lin', 'exp' (values > 0) or 'cos'.
function env(n, sr, pts, curve = 'lin') {
  const o = new Float32Array(n); let k = 0; const last = pts[pts.length - 1];
  for (let i = 0; i < n; i++) { const t = i / sr; while (k < pts.length - 2 && t >= pts[k + 1][0]) k++; const a = pts[k], b = pts[k + 1] || a; let u = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 1; u = u < 0 ? 0 : u > 1 ? 1 : u; if (t >= last[0]) { o[i] = last[1]; continue; } o[i] = curve === 'exp' ? Math.exp(Math.log(a[1]) + (Math.log(b[1]) - Math.log(a[1])) * u) : curve === 'cos' ? a[1] + (b[1] - a[1]) * (0.5 - 0.5 * Math.cos(Math.PI * u)) : a[1] + (b[1] - a[1]) * u; }
  return o;
}
// Percussive envelope: rise in `a` seconds, then falls 60 dB in t60.
function perc(n, sr, a, t60, p = 1) { const o = new Float32Array(n), na = Math.max(1, a * sr), k = Math.exp(-6.908 / (t60 * sr)); let v = 1; for (let i = 0; i < n; i++) { if (i < na) o[i] = Math.pow(i / na, p); else { o[i] = v; v *= k; } } return o; }
const mulEnv = (x, e) => { const n = Math.min(x.length, e.length); for (let i = 0; i < n; i++) x[i] *= e[i]; for (let i = n; i < x.length; i++) x[i] = 0; return x; };

// ---- noise
function white(n, r) { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = r() * 2 - 1; return o; }
function pink(n, r) { const o = new Float32Array(n); let a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0; for (let i = 0; i < n; i++) { const w = r() * 2 - 1; a = 0.99886 * a + w * 0.0555179; b = 0.99332 * b + w * 0.0750759; c = 0.969 * c + w * 0.153852; d = 0.8665 * d + w * 0.3104856; e = 0.55 * e + w * 0.5329522; f = -0.7616 * f - w * 0.016898; o[i] = (a + b + c + d + e + f + g + w * 0.5362) * 0.11; g = w * 0.115926; } return o; }
function brown(n, r) { const o = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { l = 0.997 * l + (r() * 2 - 1) * 0.06; o[i] = l; } return o; }
// Slow random curve in -1..1 with about `hz` turns a second (cubic between random points). Loops cleanly over n when loop is set.
function drift(n, sr, hz, r, loop) { let m = Math.max(2, Math.round((n / sr) * hz)); const v = []; for (let i = 0; i < m + 4; i++) v.push(r.s()); if (loop) for (let i = 0; i < 4; i++) v[m + i] = v[i]; const o = new Float32Array(n), st = m / n; for (let i = 0; i < n; i++) { const p = i * st, k = Math.floor(p), t = p - k, a = v[k], b = v[k + 1], c = v[k + 2], d = v[k + 3]; o[i] = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) * 0.8; } return o; }

// ---- filters
// RBJ biquad, in place. type lp hp bp (peak 0 dB) notch pk ls hs ap; g in dB for shelves and peaks.
function coef(type, f, q, sr, g = 0) {
  const w = TAU * clamp(f / sr, 0.00001, 0.497), c = Math.cos(w), s = Math.sin(w), al = s / (2 * q), A = Math.pow(10, g / 40); let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; } else if (type === 'notch') { b0 = b2 = 1; b1 = -2 * c; a0 = 1 + al; a1 = b1; a2 = 1 - al; } else if (type === 'ap') { b0 = 1 - al; b1 = -2 * c; b2 = 1 + al; a0 = b2; a1 = b1; a2 = b0; }
  else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = b1; a2 = 1 - al / A; } else { const r = 2 * Math.sqrt(A) * al, lo = type === 'ls' ? 1 : -1; b0 = A * (A + 1 - lo * (A - 1) * c + r); b1 = lo * 2 * A * (A - 1 - lo * (A + 1) * c); b2 = A * (A + 1 - lo * (A - 1) * c - r); a0 = A + 1 + lo * (A - 1) * c + r; a1 = -lo * 2 * (A - 1 + lo * (A + 1) * c); a2 = A + 1 + lo * (A - 1) * c - r; }
  return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
}
function biquad(x, k) { const [b0, b1, b2, a1, a2] = k; let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; } return x; }
const filt = (x, sr, type, f, q = 0.707, g = 0) => biquad(x, coef(type, f, q, sr, g));
const lp = (x, sr, f, order = 2) => { for (let i = 0; i < order / 2; i++) filt(x, sr, 'lp', f, order === 4 ? [0.541, 1.307][i] : 0.707); return x; };
const hp = (x, sr, f, order = 2) => { for (let i = 0; i < order / 2; i++) filt(x, sr, 'hp', f, order === 4 ? [0.541, 1.307][i] : 0.707); return x; };
const bp = (x, sr, f, q = 1) => filt(x, sr, 'bp', f, q);
function lp1(x, sr, f) { const a = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] = y; } return x; }
function hp1(x, sr, f) { const a = 1 - Math.exp(-TAU * f / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); x[i] -= y; } return x; }
// State-variable filter with a moving cutoff. f is an array or a function of seconds; q constant or function.
function sweep(x, sr, type, f, q = 0.8) {
  const o = x; let s1 = 0, s2 = 0, g = 0, k = 1 / (typeof q === 'function' ? q(0) : q), a1 = 0, a2 = 0, a3 = 0; const fn = typeof f === 'function';
  for (let i = 0; i < x.length; i++) { if ((i & 15) === 0) { const fc = clamp(fn ? f(i / sr) : f[i], 12, sr * 0.47); if (typeof q === 'function') k = 1 / q(i / sr); g = Math.tan(Math.PI * fc / sr); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; } const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : type === 'hp' ? x[i] - k * v1 - v2 : v1; }
  return o;
}
// Soft saturation. drive 1 = gentle.
function sat(x, drive = 1) { const k = 1 / Math.tanh(drive); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] * drive) * k; return x; }

// ---- modal synthesis
// Adds decaying partials. m: [freq, amp, t60, delay=0, phase=0]. Stops each one when it has fallen 75 dB.
function ring(dst, sr, m, at = 0, g = 1) {
  const s0 = Math.round(at * sr);
  for (const p of m) { const f = p[0], a = p[1] * g; if (f <= 0 || f > sr * 0.48 || !a) continue; const t60 = Math.max(0.001, p[2]), st = s0 + Math.round((p[3] || 0) * sr), n = Math.min(dst.length - st, Math.ceil(t60 * 1.25 * sr)); if (n <= 0) continue; const r = Math.exp(-6.908 / (t60 * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r, ph = p[4] || 0; let y2 = Math.sin(ph - w) / r * 1, y1 = Math.sin(ph); y2 = Math.sin(ph - w) / r; for (let i = 0; i < n; i++) { if (st + i >= 0) dst[st + i] += y1 * a; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; } }
  return dst;
}
// Resonators driven by an excitation signal: modes [freq, gain, t60]. Returns the sum (exc is untouched).
function resonate(exc, sr, modes, dry = 0) {
  const n = exc.length, o = new Float32Array(n); if (dry) for (let i = 0; i < n; i++) o[i] = exc[i] * dry;
  for (const m of modes) { if (m[0] > sr * 0.48) continue; const r = Math.exp(-6.908 / (m[2] * sr)), w = TAU * m[0] / sr, a1 = 2 * r * Math.cos(w), a2 = -r * r, g = m[1] * (1 - r * r) * 0.5; let y1 = 0, y2 = 0, x2 = 0, x1 = 0; for (let i = 0; i < n; i++) { const x = exc[i], y = (x - x2) * g + a1 * y1 + a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] += y; } }
  return o;
}
// A short knock: noise shaped to `ms`, lowpassed at f.
function thud(sr, ms, f, r, sec = ms / 1000 * 6) { const x = white(Math.ceil(sec * sr), r); const k = Math.exp(-6.908 / (ms / 1000 * sr)); let v = 1; for (let i = 0; i < x.length; i++) { x[i] *= v; v *= k; } lp1(x, sr, f); return x; }

// ---- oscillators
// Sum of harmonics with a moving pitch. f: array of Hz per sample. amps: [a1, a2, ...] or function (k, i) of harmonic and sample.
function harm(f, sr, amps, phase0 = 0) { const n = f.length, o = new Float32Array(n); let ph = phase0; const K = amps.length; for (let i = 0; i < n; i++) { ph += f[i] / sr; if (ph > 1) ph -= 1; const lim = sr * 0.45 / f[i]; let s = 0; const w = TAU * ph, c2 = 2 * Math.cos(w); let y1 = Math.sin(w), y0 = 0; for (let k = 0; k < K && k + 1 < lim; k++) { s += amps[k] * y1; const y = c2 * y1 - y0; y0 = y1; y1 = y; } o[i] = s; } return o; }
const blep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };
function saw(f, sr, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { const dt = f[i] / sr; ph += dt; if (ph >= 1) ph -= 1; o[i] = 2 * ph - 1 - blep(ph, dt); } return o; }
function pulse(f, sr, duty = 0.5, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { const dt = f[i] / sr; ph += dt; if (ph >= 1) ph -= 1; let q = ph + 1 - duty; if (q >= 1) q -= 1; o[i] = (ph < duty ? 1 : -1) + blep(ph, dt) - blep(q, dt); } return o; }
function sine(f, sr, ph = 0) { const n = f.length, o = new Float32Array(n); for (let i = 0; i < n; i++) { ph += f[i] / sr; if (ph > 1) ph -= 1; o[i] = Math.sin(TAU * ph); } return o; }
const flat = (n, v) => new Float32Array(n).fill(v);
// Pitch curve in Hz from breakpoints [[t, hz], ...], bent on a log scale.
const glide = (n, sr, pts) => env(n, sr, pts, 'exp');

// ---- delays and space
// One feedback comb with damping, adds to dst.
function comb(x, sr, sec, fb, damp) { const d = Math.max(1, Math.round(sec * sr)), b = new Float32Array(d), o = new Float32Array(x.length); let p = 0, l = 0; for (let i = 0; i < x.length; i++) { const y = b[p]; l += (y - l) * (1 - damp); b[p] = x[i] + l * fb; if (++p >= d) p = 0; o[i] = y; } return o; }
function allpass(x, sr, sec, g) { const d = Math.max(1, Math.round(sec * sr)), b = new Float32Array(d); let p = 0; for (let i = 0; i < x.length; i++) { const y = b[p], v = x[i] + y * g; b[p] = v; if (++p >= d) p = 0; x[i] = y - v * g; } return x; }
// A small baked-in room, for sounds that are always heard with one. Returns [left, right].
function room(x, sr, sec, size = 1, damp = 0.35, wet = 0.3, tail = sec) {
  const n = x.length + Math.round(tail * sr), src = new Float32Array(n); src.set(x); const out = []; for (let c = 0; c < 2; c++) { const o = new Float32Array(n); for (const d of [0.0297, 0.0371, 0.0411, 0.0437, 0.0531, 0.0597]) { const t = (d + c * 0.00073) * size; add(o, comb(src, sr, t, Math.pow(10, -3 * t / sec), damp), 0, 0.35); } allpass(o, sr, 0.0051 * size + c * 0.0003, 0.6); allpass(o, sr, 0.0127 * size, 0.55); for (let i = 0; i < n; i++) o[i] = src[i] + o[i] * wet; out.push(o); } return out;
}
const pan = (x, p, spread = 0) => { const a = (p + 1) * Math.PI / 4, l = Math.cos(a) * 1.414, r = Math.sin(a) * 1.414, L = new Float32Array(x.length), R = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { L[i] = x[i] * l; R[i] = x[i] * r; } return [L, R]; };
// Makes a seamless loop: the last `xf` seconds are blended under the start (equal power) and cut off.
function loopify(x, sr, xf = 0.5) { const m = Math.min(Math.floor(x.length / 2), Math.round(xf * sr)), n = x.length - m, o = x.slice(0, n); for (let i = 0; i < m; i++) { const t = i / m; o[i] = x[i] * Math.sin(t * Math.PI / 2) + x[n + i] * Math.cos(t * Math.PI / 2); } return o; }
// Changes speed and pitch by a constant ratio, cubic.
function speed(x, rate) { const n = Math.floor((x.length - 4) / rate), o = new Float32Array(Math.max(1, n)); for (let i = 0; i < n; i++) { const p = i * rate + 1, k = Math.floor(p), t = p - k, a = x[k - 1], b = x[k], c = x[k + 1], d = x[k + 2]; o[i] = 0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); } return o; }
// Lowers the sample rate by a whole factor (dull sounds), with a proper lowpass first.
function decimate(x, sr, k) { const y = x.slice(); lp(y, sr, sr / k * 0.42, 4); lp(y, sr, sr / k * 0.46, 4); const o = new Float32Array(Math.floor(y.length / k)); for (let i = 0; i < o.length; i++) o[i] = y[i * k]; return o; }

// ---- Fourier
function fft(re, im, inv) {
  const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= n; s <<= 1) { const h = s >> 1, a = (inv ? TAU : -TAU) / s, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += s) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const p = i + k, q = p + h, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
// Fast convolution of x with impulse h (full length).
function convolve(x, h) { const L = x.length + h.length - 1; let n = 1; while (n < h.length * 2) n <<= 1; const B = n - h.length + 1, o = new Float32Array(L), hr = new Float64Array(n), hi = new Float64Array(n); hr.set(h); fft(hr, hi); for (let s = 0; s < x.length; s += B) { const re = new Float64Array(n), im = new Float64Array(n), m = Math.min(B, x.length - s); for (let i = 0; i < m; i++) re[i] = x[s + i]; fft(re, im); for (let i = 0; i < n; i++) { const a = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = a; } fft(re, im, true); for (let i = 0; i < n && s + i < L; i++) o[s + i] += re[i]; } return o; }

// ---- loudness (ITU-R BS.1770): K weighting, 400 ms blocks
const kw = new Map();
function kweight(x, sr) { let k = kw.get(sr); if (!k) { const sh = () => { const f0 = 1681.974450955533, G = 3.999843853973347, Q = 0.7071752369554196, K = Math.tan(Math.PI * f0 / sr), Vh = Math.pow(10, G / 20), Vb = Math.pow(Vh, 0.4996667741545416), a0 = 1 + K / Q + K * K; return [(Vh + Vb * K / Q + K * K) / a0, 2 * (K * K - Vh) / a0, (Vh - Vb * K / Q + K * K) / a0, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }; const hi = () => { const f0 = 38.13547087602444, Q = 0.5003270373238773, K = Math.tan(Math.PI * f0 / sr), a0 = 1 + K / Q + K * K; return [1, -2, 1, 2 * (K * K - 1) / a0, (1 - K / Q + K * K) / a0]; }; k = [sh(), hi()]; kw.set(sr, k); } return biquad(biquad(x.slice(), k[0]), k[1]); }
// chans: list of Float32Array. Returns { M: loudest 400 ms, I: gated integrated, peak }. Short sounds are padded to one block.
function loudness(chans, sr) {
  const B = Math.round(0.4 * sr), H = Math.round(0.1 * sr), n = Math.max(B, chans[0].length); const K = chans.map((c) => kweight(c, sr)); const blocks = []; let pk = 0; for (const c of chans) pk = Math.max(pk, peak(c));
  const cum = K.map((c) => { const s = new Float64Array(c.length + 1); for (let i = 0; i < c.length; i++) s[i + 1] = s[i] + c[i] * c[i]; return s; });
  for (let s = 0; s + B <= n; s += H) { let e = 0; for (const c of cum) { const m = c.length - 1; e += c[Math.min(m, s + B)] - c[Math.min(m, s)]; } blocks.push(e / B); } if (chans.length === 1) for (let i = 0; i < blocks.length; i++) blocks[i] *= 2; // a mono sound plays from both speakers
  const L = (e) => -0.691 + 10 * Math.log10(e + 1e-12); let M = -120; for (const b of blocks) M = Math.max(M, L(b)); const g1 = blocks.filter((b) => L(b) > -70); let I = -120; if (g1.length) { const m1 = g1.reduce((a, b) => a + b, 0) / g1.length, th = L(m1) - 10; const g2 = g1.filter((b) => L(b) > th); I = L(g2.reduce((a, b) => a + b, 0) / Math.max(1, g2.length)); }
  return { M, I, peak: pk };
}

$0 = { TAU: TAU, clamp: clamp, lerp: lerp, smooth: smooth, db: db, mtof: mtof, hash: hash, rng: rng, buf: buf, add: add, gain: gain, peak: peak, normalize: normalize, fades: fades, dc: dc, env: env, perc: perc, mulEnv: mulEnv, white: white, pink: pink, brown: brown, drift: drift, coef: coef, biquad: biquad, filt: filt, lp: lp, hp: hp, bp: bp, lp1: lp1, hp1: hp1, sweep: sweep, sat: sat, ring: ring, resonate: resonate, thud: thud, harm: harm, saw: saw, pulse: pulse, sine: sine, flat: flat, glide: glide, comb: comb, allpass: allpass, room: room, pan: pan, loopify: loopify, speed: speed, decimate: decimate, fft: fft, convolve: convolve, kweight: kweight, loudness: loudness }; __reg["src/audio/dsp/core.js"] = $0;
}
// ---- src/audio/dsp/speech.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const clamp = $0.clamp; const fades = $0.fades; const lerp = $0.lerp; const rng = $0.rng;
// A small vocal tract. Glottal pulses and breath run through five moving resonances; consonants are closures, bursts, hiss and nasal hum.
// It murmurs: Bengali rhythm, vowels and pitch, never words. People in dialogue, crowds, hawkers, children and loudspeakers all use it.


// F1 F2 F3 of the seven Bengali vowels for a grown man; x is the lazy middle they lean towards.
const V = { i: [285, 2200, 2950], e: [410, 2000, 2650], E: [660, 1720, 2450], a: [760, 1230, 2520], O: [600, 930, 2500], o: [440, 860, 2480], u: [330, 820, 2350], x: [500, 1420, 2480] };
// cl closure seconds, vo voicing in the closure, b burst [Hz, level], as aspiration seconds, F2/F3 where the tongue points, fr hiss [Hz, level, seconds], nas nasal, a level, d length of a voiced consonant
const C = {
  p: { cl: 0.055, F2: 900, b: [900, 0.35] }, P: { cl: 0.05, F2: 900, b: [900, 0.4], as: 0.05 }, b: { cl: 0.05, F2: 900, vo: 0.2, b: [800, 0.15] }, B: { cl: 0.045, F2: 900, vo: 0.2, b: [800, 0.2], as: 0.03 },
  t: { cl: 0.055, F2: 1600, b: [4300, 0.35] }, T: { cl: 0.05, F2: 1600, b: [4300, 0.35], as: 0.05 }, d: { cl: 0.045, F2: 1600, vo: 0.2, b: [3900, 0.12] }, r2: { cl: 0.045, F2: 1750, F3: 2150, b: [2700, 0.5] }, D: { cl: 0.04, F2: 1750, F3: 2150, vo: 0.2, b: [2600, 0.2] },
  k: { cl: 0.055, F2: 2000, b: [1900, 0.5] }, K: { cl: 0.05, F2: 2000, b: [1900, 0.5], as: 0.055 }, g: { cl: 0.045, F2: 2000, vo: 0.2, b: [1700, 0.18] },
  c: { cl: 0.045, F2: 2050, fr: [3300, 0.42, 0.035] }, C: { cl: 0.04, F2: 2050, fr: [3300, 0.42, 0.055], as: 0.03 }, j: { cl: 0.04, F2: 2050, vo: 0.2, fr: [2900, 0.18, 0.03] },
  s: { F2: 1900, fr: [3300, 0.42, 0.075] }, S: { F2: 1700, fr: [5600, 0.34, 0.07] }, h: { as: 0.05 }, m: { nas: 1, F2: 1000, d: 0.055 }, n: { nas: 1, F2: 1550, d: 0.05 }, l: { F1: 340, F2: 1300, a: 0.5, d: 0.045 }, r: { F1: 430, F2: 1400, F3: 2000, a: 0.32, d: 0.026 }, w: { F1: 320, F2: 760, a: 0.55, d: 0.045 }, y: { F1: 290, F2: 2100, a: 0.55, d: 0.045 }, '': {},
};
const ONSETS = ['k', 't', 'b', 'r', 'n', 'm', 's', 'j', 'd', 'l', 'p', 'c', 'g', 'r2', 'h', 'T', 'B', 'K', 'D', 'C', 'P', ''], VOW = ['a', 'O', 'i', 'e', 'o', 'u', 'a', 'E', 'o', 'e'];

// segs: [{ c, v, d, f0: [start, middle, end], a, coda }] or { gap }. q: see VOX in voices.js. Returns mono.
function speak(sr, r, q, segs) {
  const dt = 0.0025, sz = q.size || 1, cen = q.lazy ?? 0.14, F = [[], [], [], [], [], [], [], [], []]; // f1 f2 f3 voice breath hiss hissHz f0 damping
  const s1 = Math.pow(sz, 0.85), put = (d, f1, f2, f3, av, ah, af, ff, bw, f) => { const n = Math.max(1, Math.round(d / dt)); for (let i = 0; i < n; i++) { F[0].push(f1); F[1].push(f2); F[2].push(f3); F[3].push(av); F[4].push(ah); F[5].push(af); F[6].push(ff); F[7].push(f); F[8].push(bw); } return n; };
  let last = [500 * s1, 1400 * sz, 2450 * sz], lf = q.f0 || 120;
  for (const s of segs) {
    if (s.gap) { put(s.gap, last[0], last[1], last[2], 0, 0, 0, 2000, 1, lf); continue; } const k = C[s.c || ''] || C[''], raw = V[s.v] || V.a, x = V.x, vf = [lerp(raw[0], x[0], cen) * s1, lerp(raw[1], x[1], cen) * sz, lerp(raw[2], x[2], cen) * sz], a = s.a ?? 1, i0 = F[0].length, sp = clamp(s.d / 0.15, 0.6, 1.4), nz = s.nz || 0;
    if (k.cl) { put(k.cl * sp, 260, (k.F2 * 0.7 + vf[1] / sz * 0.3) * sz, (k.F3 || 2450) * sz, (k.vo || 0) * a, 0, 0, 2000, 2.4, 0); if (k.b) put(0.009, vf[0] * 0.75, lerp(k.F2 * sz, vf[1], 0.3), (k.F3 || 2500) * sz, (k.vo || 0) * a, 0.1 * a, k.b[1] * a, k.b[0] * Math.sqrt(sz), 1.3, 0); }
    if (k.fr) put(k.fr[2] * sp, 300, k.F2 * sz, 2500 * sz, (k.vo || 0) * a, 0.05 * a, k.fr[1] * a, k.fr[0] * Math.sqrt(sz), 1.6, 0); if (k.as) put(k.as * sp, vf[0], vf[1], vf[2], 0.12 * a, 0.55 * a, 0, 2000, 1.8, 0);
    if (k.nas) put(k.d * sp, 270, k.F2 * sz, 2300 * sz, 0.42 * a, 0, 0, 2000, 2.6, 0); else if (k.d) put(k.d * sp, k.F1 * s1, k.F2 * sz, (k.F3 || 2450) * sz, k.a * a, 0, 0, 2000, 1.4, 0);
    const used = (F[0].length - i0) * dt, dv = Math.max(0.045, s.d - used - (s.coda ? 0.05 : 0)); const n = Math.round(dv / dt); for (let i = 0; i < n; i++) { const u = i / n, e = (s.hold ? 1 : 1 - 0.35 * u * u) * a; put(dt, vf[0], vf[1], vf[2], e, 0, 0, 2000, 1 + nz * 1.2, 0); }
    if (s.coda) { const cd = C[s.coda] || C.n; if (cd.nas) put(0.055, 270, cd.F2 * sz, 2300 * sz, 0.36 * a, 0, 0, 2000, 2.6, 0); else put(0.04, (cd.F1 || 300) * s1, (cd.F2 || 1500) * sz, 2400 * sz, (cd.a || 0.1) * a, 0, 0, 2000, 1.6, 0); }
    const m = F[0].length - i0, f = s.f0; for (let i = 0; i < m; i++) { const u = i / m; F[7][i0 + i] = f.length === 3 ? (u < 0.5 ? lerp(f[0], f[1], u * 2) : lerp(f[1], f[2], u * 2 - 1)) : lerp(f[0], f[1], u); } last = vf; lf = f[f.length - 1];
  }
  put(0.03, last[0], last[1], last[2], 0, 0, 0, 2000, 1, lf);
  const N = F[0].length, tau = [0.013, 0.015, 0.015, 0.005, 0.005, 0.002, 0.001, 0.02, 0.008]; F.forEach((A, j) => { const al = dt / (tau[j] + dt); let y = A[0]; if (j === 3 || j === 4) y = 0; for (let i = 0; i < N; i++) { y += (A[i] - y) * al; A[i] = y; } }); // muscles are slow
  const n = Math.floor((N - 1) * dt * sr), o = new Float32Array(n), st = 1 / (dt * sr), Oq = clamp(0.56 + (q.breath || 0) * 0.35 - (q.press || 0) * 0.14, 0.4, 0.85), tp = Oq * 0.68, te = Oq, tl = 1 - Math.exp(-TAU * (q.tilt || 6000) / sr), br = 0.05 + (q.breath || 0) * 0.5, rough = q.rough || 0.008, trem = q.trem || 0, kr = 150 * (1 - 0.55 * (q.breath || 0) + 0.8 * (q.press || 0)); // kr: how abruptly the folds close, which is what makes a voice bright
  let ph = 0, sh = 1, jt = 0, tt = 0, tt2 = 0, seed = (r() * 4294967296) >>> 0, fa1 = 0, fa2 = 0, fB = 0, fC = 0, fA = 0; const Z = new Float64Array(10), Kf = new Float64Array(15), BW = [70, 95, 150, 260, 380]; let kF = -1, sub = 0; const Emax = Math.PI / (2 * (te - tp));
  for (let i = 0; i < n; i++) {
    const p = i * st, k = Math.floor(p), u = p - k;
    if (k !== kF) { kF = k; const fs = [F[0][k], F[1][k], Math.max(F[2][k], F[1][k] + 250), 3450 * sz, Math.min(4400 * sz, sr * 0.44)]; for (let j = 0; j < 5; j++) { const f = Math.min(fs[j], sr * 0.46), b = BW[j] * (j < 3 ? F[8][k] : 1) * Math.sqrt(sz) * (1 + (q.breath || 0) * 0.5), cc = -Math.exp(-TAU * b / sr), bb = 2 * Math.exp(-Math.PI * b / sr) * Math.cos(TAU * f / sr); Kf[j * 3] = 1 - bb - cc; Kf[j * 3 + 1] = bb; Kf[j * 3 + 2] = cc; } const ff = Math.min(F[6][k], sr * 0.42), bf = ff * 0.42; fC = -Math.exp(-TAU * bf / sr); fB = 2 * Math.exp(-Math.PI * bf / sr) * Math.cos(TAU * ff / sr); fA = (1 - Math.exp(-TAU * bf / sr)) * 0.9; }
    const f0 = (F[7][k] + (F[7][k + 1] - F[7][k]) * u) * (1 + jt + (trem ? trem * Math.sin(TAU * 5.3 * i / sr) : 0)), av = F[3][k] + (F[3][k + 1] - F[3][k]) * u, ah = F[4][k] + (F[4][k + 1] - F[4][k]) * u, af = F[5][k] + (F[5][k + 1] - F[5][k]) * u;
    ph += f0 / sr; if (ph >= 1) { ph -= 1; jt = r.n() * rough; sh = 1 + r.n() * rough * 5; sub ^= 1; if (q.creak && sub) { sh *= 1 - q.creak; jt += q.creak * 0.02; } }
    let e; if (ph < tp) e = 0.5 * Math.PI / tp * Math.sin(Math.PI * ph / tp) * 0.5; else if (ph < te) e = -Emax * Math.sin(Math.PI * (ph - tp) / (2 * (te - tp))) * 0.5; else e = -Emax * 0.5 * Math.exp(-(ph - te) * kr); seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const w = seed / 2147483648 - 1, open = ph < te ? Math.sin(Math.PI * ph / te) : 0.12;
    let x = av * sh * e * 0.42 + w * (ah * 0.9 + av * br * open); tt += tl * (x - tt); x = tt; for (let j = 0; j < 5; j++) { const y = Kf[j * 3] * x + Kf[j * 3 + 1] * Z[j * 2] + Kf[j * 3 + 2] * Z[j * 2 + 1]; Z[j * 2 + 1] = Z[j * 2]; Z[j * 2] = y; x = y; }
    if (af > 0.001) { const y = fA * w * af * 2.2 + fB * fa1 + fC * fa2; fa2 = fa1; fa1 = y; x += y; } else { fa1 *= 0.9; fa2 *= 0.9; } x += w * av * open * (0.05 + 0.22 * (q.breath || 0)); tt2 += (x - tt2) * 0.004; o[i] = x - tt2;
  }
  return fades(o, sr, 0.004, 0.02);
}

// ---- prosody. words: [[syllable, ...], ...], syllable { c, v, coda }. end: '.', '?', '!', ',' or '~' (trailing off)
const st = (f, s) => f * Math.pow(2, s / 12);
function phrase(r, q, words, end = '.', { start = 0, final = true } = {}) {
  const R = q.range ?? 5, rate = q.rate || 6.3, W = words.length, segs = [], mel = q.mel || [0.2, -0.1, 0.15]; words.forEach((w, wi) => {
    const x = W > 1 ? wi / (W - 1) : 0.4, base = R * (0.30 - 0.55 * x) + start, lastW = wi === W - 1, acc = (0.75 + (mel[wi % mel.length] || 0) + r.s() * 0.18) * (end === '!' ? 1.35 : 1);
    w.forEach((s, i) => { const n = w.length, u = (i + 0.5) / n, lastS = i === n - 1, lo = base - R * 0.42 * acc, hi = base + R * 0.55 * acc; let a = lerp(lo, hi, i / n), b = lerp(lo, hi, (i + 1) / n), m = (a + b) / 2; let d = (1 / rate) * (1 + r.s() * 0.16) * (i === 0 ? 1.06 : 0.96); if (s.coda) d += 0.03;
      if (lastW && final) { if (end === '?') { if (lastS) { a = base + R * 0.4; m = base + R * 1.25; b = base + R * 0.1; d *= 1.55; } } else if (end === ',' || end === '~') { if (lastS) { a = base; m = base + R * 0.35; b = base + R * (end === ',' ? 0.7 : 0.1); d *= 1.7; } } else { a = lerp(base + R * 0.45 * acc, base - R * 0.55, i / n); b = lerp(base + R * 0.45 * acc, base - R * 0.75, (i + 1) / n); m = (a + b) / 2; if (lastS) d *= 1.45; } }
      const k = r.n() * 0.25; segs.push({ c: s.c, v: s.v, coda: s.coda, nz: s.nz, d, f0: [st(q.f0, a + k), st(q.f0, m + k), st(q.f0, b + k)], a: (0.8 + 0.25 * (i === 0 ? 1 : 0.6) + r.s() * 0.08) * (lastW && lastS && end === '.' ? 0.8 : 1) * (1 - 0.18 * x) }); });
    if (!lastW && r() < 0.22) segs.push({ gap: 0.035 + r() * 0.03 }); }); return segs;
}
const syllable = (r) => { const h = r(); return { c: ONSETS[Math.floor(h * h * 0.9 * ONSETS.length + r() * 2) % ONSETS.length], v: VOW[r.i(VOW.length)], coda: r() < 0.2 ? r.pick(['n', 'r', 'l', 'm']) : '', nz: r() < 0.06 ? 1 : 0 }; };
const words = (r, syl) => { const W = []; let n = syl; while (n > 0) { const k = Math.min(n, 1 + r.i(3) + (r() < 0.3 ? 1 : 0)); W.push(Array.from({ length: k }, () => syllable(r))); n -= k; } return W; };
// Nobody in particular says something of about `syl` syllables.
// People can be muted: talk, calls, laughter and the murmur of crowds then give silence of the same length. Coughs, breathing and cats go on.
let quiet = true, heard = false;
const mutePeople = (on) => { quiet = !!on; }, peopleMuted = () => quiet, peopleHeard = () => { const h = heard; heard = false; return h; };
const say = (sr, r, q, segs) => { heard = true; const x = speak(sr, r, q, segs); return quiet ? x.fill(0) : x; };
function mumble(sr, r, { syl = 9, seed = 0, end = '.', ...q } = {}) { const g = seed ? rng(seed * 7919) : r, v = { f0: 120, range: 5, rate: 6.3, ...q }; return say(sr, g, v, phrase(g, v, words(g, syl), end)); }
function person(r, { kid = 0, woman = 0.45 } = {}) { const c = r(); if (c < kid) return { f0: r.r(250, 330), size: r.r(1.28, 1.4), range: r.r(5, 9), rate: r.r(6, 7.5), breath: 0.15 }; if (c < kid + woman * (1 - kid)) return { f0: r.r(180, 245), size: r.r(1.12, 1.2), range: r.r(4, 7), rate: r.r(5.8, 7.4), breath: r.r(0.08, 0.3) }; return { f0: r.r(92, 155), size: r.r(0.95, 1.06), range: r.r(3.5, 6.5), rate: r.r(5.6, 7.2), breath: r.r(0.02, 0.16), rough: r.r(0.006, 0.016) }; }

// Laughter: puffs of "ha" that fall and shorten.
function laugh(sr, r, q, n = 5, { v = 'a' } = {}) { const segs = [], hi = 1.15 + r() * 0.2; for (let i = 0; i < n; i++) { const u = i / n, f = q.f0 * (hi + 0.25 * Math.sin(Math.PI * Math.min(1, u * 2.4)) - 0.42 * u); segs.push({ c: 'h', v: i % 3 === 2 ? 'E' : v, d: (0.185 - 0.02 * Math.sin(u * 3)) * (1 + r.s() * 0.08), f0: [f * 1.03, f * 1.1, f * 0.86], a: (1 - 0.55 * u) * (0.9 + r() * 0.2) }); } return say(sr, r, { ...q, breath: (q.breath || 0.1) + 0.25 }, segs); }
// A held, half-sung call. notes: [[semitones, seconds, vowel, consonant, slide-to], ...]
function call(sr, r, q, notes) { let p = null; const segs = notes.map(([s, d, v, c, to]) => { if (v === '_') { p = null; return { gap: d }; } const a = st(q.f0, p ?? s), b = st(q.f0, s), e = st(q.f0, to ?? s); p = to ?? s; return { c, v, d, f0: [a, b, e], a: 1, hold: 1, nz: q.nasal || 0 }; }); return say(sr, r, q, segs); }
function cough(sr, r, q) { const n = Math.ceil(0.62 * sr), o = buf(0.62, sr); let t = 0.0; for (let i = 0; i < 2; i++) { const s = speak(sr, r, { ...q, breath: 0.9, rough: 0.09, tilt: 3600 }, [{ c: 'K', v: i ? 'O' : 'a', d: 0.19, f0: [q.f0 * 1.5, q.f0 * 1.35, q.f0 * 0.9], a: i ? 0.7 : 1 }]); add(o, s, t * sr); t += 0.27; } void n; return o; }
// Many people on a circle of `sec` seconds. near: how much louder the closest are than the farthest.
function babble(sr, r, sec, people, { kid = 0.05, woman = 0.4, talk = 0.55, near = 0.8, laughs = 0.04, pitchUp = 0 } = {}) { heard = true; if (quiet) return new Float32Array(Math.round(sec * sr)); const n = Math.round(sec * sr), o = new Float32Array(n), wr = (x, at, g) => { let p = Math.floor(at * sr) % n; for (let i = 0; i < x.length; i++) { o[p] += x[i] * g; if (++p >= n) p = 0; } }; for (let i = 0; i < people; i++) { const q = person(r, { kid, woman }), g = Math.pow(1 - near * r(), 1.6); q.f0 *= 1 + pitchUp; let t = r() * 1.5, e = 0; while (t < sec) { const x = r() < laughs ? laugh(sr, r, q, 3 + r.i(4)) : mumble(sr, r, { ...q, syl: 3 + r.i(9), end: r.pick(['.', '.', '?', ',', '!']) }); if (e + x.length / sr > sec) break; wr(x, t, g * r.r(0.7, 1.1)); const d = x.length / sr; e += d; t += d + r.r(0.15, 1) * (1 / talk - 1) * 2; } } return o; }

$1 = { speak: speak, phrase: phrase, syllable: syllable, words: words, mutePeople: mutePeople, peopleMuted: peopleMuted, peopleHeard: peopleHeard, mumble: mumble, person: person, laugh: laugh, call: call, cough: cough, babble: babble }; __reg["src/audio/dsp/speech.js"] = $1;
}
// ---- src/audio/names.js
{

// The catalogue: every sound, loop, cue and stinger by name. Plain data, no code that can fail.
// The runtime reads levels and reach from here, the worker checks it can make each one, and notes/audio.md is printed from it.
//
// Entry: [description, level, options]
//   level   loudest 400 ms in LUFS at the reference distance, master at 1. Music sits near -20.
//   n       number of recorded variants (one is picked at random, never the same twice running)
//   ref     metres at which `level` is true; reach = metres where it has faded away
//   out     true: belongs to the outdoors, so walls and the metro muffle it
//   sr      sample rate of the stored buffer (dull sounds need less)
const U = (d, lv, o) => ({ d, lv, g: 'ui', head: true, n: 1, ...o });              // interface: no position, no echo
const F = (d, lv, o) => ({ d, lv, g: 'fx', n: 2, ref: 2, reach: 40, ...o });        // things people do, near by
const A = (d, lv, o) => ({ d, lv, g: 'amb', n: 3, ref: 12, reach: 160, out: true, ...o }); // the city around you
const V = (d, lv, o) => ({ d, lv, g: 'fx', n: 2, ref: 8, reach: 220, out: true, ...o });   // vehicles
const L = (d, lv, o) => ({ d, lv, g: 'fx', n: 1, ref: 3, reach: 45, loop: 6, ...o });       // loops
const M = (d, o) => ({ d, lv: -21, g: 'sting', head: true, n: 1, ...o });           // short musical phrases

const SOUNDS = {
  // ---- interface
  ui_tap: U('any button: soft felt tick', -39, { n: 3 }),
  ui_move: U('moving a selection up or down', -44, { n: 3 }),
  ui_ok: U('confirm, two warm notes', -33),
  ui_back: U('cancel or go back, one low note', -36),
  ui_open: U('a sheet or menu slides open', -35),
  ui_close: U('a sheet or menu closes', -37),
  ui_deny: U('not possible: dull double knock', -33),
  ui_next: U('dialogue moves on', -43, { n: 2 }),
  ui_tab: U('switch tab or page of a menu', -40, { n: 2 }),
  ui_slide: U('slider step', -47),
  ui_type: U('one letter of text appears (use sparsely, voices already cover dialogue)', -50, { n: 4 }),
  counter: U('one click of the money counter', -45, { n: 3 }),
  toast: U('small notice slides in', -36),
  card: U('place or chapter card: low bloom and a glint', -29),
  objective: U('new thing to do', -31),
  save: U('game saved', -38),
  start: U('title: the game begins', -25),
  pause: U('pause', -36),
  resume: U('resume', -36),
  map_open: U('paper map unfolds', -34),
  map_close: U('paper map folds', -36),
  map_pin: U('pin on the map', -36),
  camera: U('camera shutter, phone or photo mode', -31),
  // ---- phone
  phone_open: U('phone wakes and unlocks', -36),
  phone_close: U('phone locks', -38),
  phone_key: U('dial pad or phone keyboard key', -42, { n: 3 }),
  phone_msg: U('message arrives', -30),
  phone_send: U('message sent', -35),
  phone_ring: U('ringtone, one round of 3 s (also a loop)', -26, { loop: 3.2 }),
  phone_buzz: U('phone buzzes on a table', -31),
  phone_call: U('ringing tone heard while calling out, one round (also a loop)', -31, { loop: 3 }),
  phone_pick: U('call connects', -36),
  phone_end: U('call ends', -34),
  phone_pay: U('UPI payment went through', -28),
  phone_low: U('battery low', -34),
  soundbox: F('the QR speaker at a stall says money arrived (tune and garbled voice)', -27, { ref: 2, reach: 25 }),
  // ---- money
  coin: F('one coin on a counter', -33, { n: 4 }),
  coins: F('a few coins together', -30, { n: 3 }),
  coin_drop: F('coin falls and spins on stone', -30),
  note: F('a banknote handled', -37, { n: 3 }),
  notes: F('counting out notes', -33),
  money_in: U('money received, warm', -29),
  money_out: U('money spent, plain', -34),
  receipt: F('receipt torn off', -35),
  // ---- notebook and paper
  book_open: U('the notebook opens', -34),
  book_close: U('the notebook closes', -34),
  page: U('page turned', -34, { n: 4 }),
  pencil: U('a word written in pencil', -38, { n: 4 }),
  pencil_line: U('a whole line written in pencil', -37, { n: 2 }),
  eraser: U('rubbing out', -40),
  book_shelf: F('a book slides back on a shelf', -34),
  paper: F('paper rustles', -37, { n: 3 }),
  paper_fold: F('paper folded', -36),
  paper_tear: F('paper torn', -33),
  envelope: F('envelope opened', -35),
  stamp: F('rubber stamp: pad, then paper', -31, { n: 3 }),
  // ---- stingers: all in D pentatonic, so they sit on any cue
  sting_found: M('something from the notebook found'),
  sting_reply: M('T. has written back (first notes of her tune)'),
  sting_chapter: M('chapter card', { lv: -19 }),
  sting_day: M('a new day begins'),
  sting_sleep: M('falling asleep'),
  sting_home: M('a room of your own', { lv: -19 }),
  sting_pay: M('first wages'),
  sting_friend: M('someone grows closer', { lv: -23 }),
  sting_sad: M('a small loss', { lv: -23 }),
  sting_near: M('just missed her'),
  sting_win: M('a job done well', { lv: -19 }),
  // ---- outcomes in work games
  success: U('good: bright plucked third', -29, { n: 2 }),
  success_big: U('excellent: rising arpeggio', -26),
  mistake: U('small mistake: soft wooden dip', -31, { n: 2 }),
  fail: U('failed', -27),
  combo: U('streak step, raise rate by 2^(n/12) for each step', -33),
  tick: U('clock tick for timed work', -43),
  timer_low: U('time nearly up', -34),
  order_new: U('a new order comes in', -31),
  serve_bell: F('counter bell', -29, { reach: 30 }),
  level_up: U('skill improved', -26),
  // ---- tea and kitchen
  stove_light: F('kerosene or gas stove catches', -30),
  stove: L('burner roaring softly', -37),
  kettle_boil: L('milk tea at a rolling boil', -36),
  kettle_lid: F('lid rattles or is put on', -33, { n: 3 }),
  boil_over: F('milk boils over and hisses', -28),
  tea_pour: F('tea poured into a cup', -33, { n: 3 }),
  tea_high: F('tea poured from a height, long stream', -31, { n: 2 }),
  stir: F('spoon stirring in a glass', -34, { n: 3 }),
  glass: F('one glass set down', -34, { n: 4 }),
  glasses: F('wire rack of glasses', -31, { n: 2 }),
  cup_clay: F('clay cup set down', -36, { n: 3 }),
  cup_break: F('clay cup thrown away and breaking', -29, { n: 3 }),
  strain: F('strainer knocked on the pan', -33),
  ginger: F('ginger crushed in a mortar', -31, { n: 3 }),
  sip: F('a sip of tea', -40, { n: 2, reach: 8 }),
  jar: F('glass jar opened or closed', -34, { n: 2 }),
  biscuit: F('biscuit snaps', -38),
  wash: F('glasses dunked and washed', -31, { n: 2 }),
  water_fill: F('a vessel fills with water, pitch rising', -31),
  ladle: F('ladle on a steel pot', -32, { n: 3 }),
  plate: F('steel plate set down', -32, { n: 3 }),
  plates: F('stack of steel plates', -29, { n: 2 }),
  bowl: F('small steel bowl', -34, { n: 3 }),
  rice: F('rice served', -38, { n: 2 }),
  dal: F('dal poured on rice', -37, { n: 2 }),
  leaf: F('banana leaf laid out', -36, { n: 2 }),
  fry: L('hot oil frying', -35),
  fry_drop: F('batter dropped into hot oil', -30, { n: 3 }),
  chop: F('one knife stroke on a board', -33, { n: 4 }),
  cleaver: F('fish cleaver on a block', -28, { n: 3 }),
  wok: F('iron ladle on an iron pan', -29, { n: 3 }),
  tongs: F('steel tongs clack', -35, { n: 3 }),
  tray: F('metal tray slides on to a counter', -32, { n: 2 }),
  chalk: F('chalk on a board', -36, { n: 3 }),
  eat: F('eating, soft', -41, { n: 3, reach: 6 }),
  drink: F('drinking', -39, { n: 2, reach: 6 }),
  phuchka: F('phuchka bitten', -35, { n: 2 }),
  jhalmuri: F('puffed rice shaken in a tin with a spoon', -31, { reach: 60 }),
  roti: F('dough slapped flat', -33, { n: 3 }),
  // ---- shop and office
  shutter_up: F('steel shutter rolled up', -24, { ref: 5, reach: 120, out: true }),
  shutter_down: F('steel shutter pulled down', -23, { ref: 5, reach: 120, out: true }),
  scissors: F('scissors, one snip', -36, { n: 4 }),
  cut_cloth: F('shears running through cloth', -34, { n: 2 }),
  tape: F('sticky tape pulled and torn', -31, { n: 2 }),
  measure: F('measuring tape drawn and snapped back', -35),
  cloth: F('a sari thrown open', -34, { n: 3 }),
  cloth_fold: F('cloth folded and patted', -37, { n: 3 }),
  hanger: F('hanger on a rail', -36, { n: 2 }),
  box_fold: F('sweet box folded', -36, { n: 2 }),
  thread: F('thread wound round a box and snapped', -38),
  wrap: F('brown paper wrapped', -34, { n: 2 }),
  book_thud: F('books put down', -32, { n: 3 }),
  ladder: F('wooden ladder creaks', -35, { n: 2 }),
  scale: F('weighing scale beep', -35),
  register: F('cash drawer opens', -30),
  key: F('computer key', -41, { n: 6 }),
  key_space: F('space bar', -40, { n: 2 }),
  key_enter: F('enter key', -39, { n: 2 }),
  keys: F('short burst of typing', -37, { n: 3 }),
  mouse: F('mouse click', -42, { n: 2 }),
  printer: F('printer prints a page', -32),
  copier: F('photocopier makes one copy', -31),
  staple: F('stapler', -33, { n: 2 }),
  punch: F('hole punch or spiral binder', -31),
  file: F('file dropped in a tray', -34, { n: 2 }),
  drawer: F('steel drawer', -31, { n: 2 }),
  desk_bell: F('call bell for the peon', -29),
  typewriter: F('typewriter key', -33, { n: 5 }),
  type_bell: F('typewriter end-of-line bell', -33),
  type_return: F('typewriter carriage return', -31),
  headset: U('headset plugged in, line opens', -37),
  call_in: U('call-centre line rings in the headset', -31),
  hold_music: U('hold music down a phone line', -31, { loop: 9.6 }),
  pen: F('pen writing', -41, { n: 3 }),
  pills: F('strip of tablets', -37, { n: 2 }),
  fridge_door: F('cold cabinet opens', -34),
  // ---- craft and building
  brush: F('dry brush stroke', -40, { n: 5 }),
  brush_wet: F('loaded brush on clay', -39, { n: 5 }),
  brush_dip: F('brush rinsed in a water pot', -36, { n: 3 }),
  clay: F('clay kneaded', -36, { n: 4 }),
  clay_slap: F('clay slapped on straw', -32, { n: 3 }),
  straw: F('straw bound to a frame', -37, { n: 2 }),
  saw: F('hand saw, one stroke', -31, { n: 3 }),
  hammer: F('hammer on a nail', -27, { n: 4, reach: 90 }),
  mallet: F('mallet on bamboo', -26, { n: 4, reach: 110 }),
  bamboo: F('bamboo poles knock together', -28, { n: 3, reach: 80 }),
  rope: F('coir rope pulled tight', -35, { n: 2 }),
  drill: F('electric drill, short', -25, { n: 2, reach: 110 }),
  roller: F('paint roller', -38, { n: 2 }),
  sand: F('sandpaper', -38, { n: 3 }),
  staple_gun: F('staple gun', -27, { n: 2 }),
  bulb: F('string of bulbs plugged in', -35),
  // ---- carrying and cleaning
  lift: F('something lifted', -37, { n: 2 }),
  put_down: F('box put down', -31, { n: 3 }),
  heavy_down: F('bale dropped', -25, { n: 2 }),
  sack: F('sack shifted', -34, { n: 2 }),
  cart: L('loaded handcart rolling', -30, { reach: 50 }),
  trolley: L('trolley on station floor', -31, { reach: 60 }),
  mop: F('wet mop stroke', -36, { n: 3 }),
  bucket: F('bucket set down', -31, { n: 2 }),
  sweep: F('stick broom on stone', -33, { n: 5 }),
  wipe: F('cloth wiping', -41, { n: 3 }),
  bin: F('bin emptied', -29),
  spray: F('spray bottle', -37, { n: 2 }),
  splash: F('water thrown from a mug or bucket', -29, { n: 3 }),
  // ---- photo studio
  flash: F('studio flash fires and charges', -31),
  cutter: F('paper guillotine', -30, { n: 2 }),
  // ---- home and doors
  door_open: F('wooden door opens', -31, { n: 2 }),
  door_close: F('wooden door shuts', -28, { n: 2 }),
  door_bang: F('door slammed by the wind', -22, { reach: 90 }),
  door_knock: F('knocking on a door', -27, { n: 2, reach: 60 }),
  door_bell: F('door bell', -26, { reach: 60 }),
  latch: F('iron latch', -32, { n: 2 }),
  lock: F('padlock and key', -34),
  gate_iron: F('iron gate', -28, { n: 2, reach: 70 }),
  switch: F('light switch', -37, { n: 2 }),
  fan: L('ceiling fan', -40, { loop: 5.5 }),
  tube_light: L('tube light hum', -52),
  fridge: L('fridge hum', -46),
  clock: L('wall clock ticking', -48, { loop: 8 }),
  bed: F('cot creaks', -34, { n: 3 }),
  curtain: F('curtain drawn', -36),
  window_open: F('louvred shutters open', -31),
  window_close: F('louvred shutters close', -30),
  tap: L('running tap into a bucket', -34),
  shower: L('shower', -31),
  bath_mug: F('a mug of water over the head', -29, { n: 3 }),
  drip: F('one drop from a tap', -42, { n: 4 }),
  alarm_clock: F('small alarm clock', -26),
  clothes: F('changing clothes', -39, { n: 2 }),
  almirah: F('steel cupboard', -31, { n: 2 }),
  mosquito: L('mosquito', -44, { loop: 7 }),
  cooker: A('pressure cooker whistle from a kitchen', -30, { n: 3, ref: 8, reach: 90 }),
  utensils: A('washing up heard from a window', -34, { n: 3, ref: 6, reach: 60 }),
  sewing: L('sewing machine', -33),
  radio: L('radio turned low, a tune with no words', -38, { loop: 14, reach: 30 }),
  tv: L('television in another room: match commentary and crowd', -38, { loop: 11, reach: 30 }),
  harmonium: L('someone practising scales on a harmonium', -34, { loop: 16, reach: 80, out: true }),
  // ---- body (footsteps: use audio.step(), or play step_<surface>)
  jump: F('jump', -38), land: F('landing', -31, { n: 2 }), sit: F('sits down', -39), stand: F('stands up', -40),
  clap: F('hand clap', -30, { n: 4 }), cough: F('a cough', -33, { n: 3 }), breath: F('out of breath', -42, { n: 2, reach: 6 }),
  step_road: F('footstep: asphalt', -39, { n: 6 }), step_path: F('footstep: paving stones', -38, { n: 6 }), step_dirt: F('footstep: earth', -41, { n: 6 }),
  step_grass: F('footstep: grass', -43, { n: 5 }), step_mud: F('footstep: wet mud', -38, { n: 5 }), step_water: F('footstep: puddle', -35, { n: 6 }),
  step_metal: F('footstep: steel deck or foot bridge', -35, { n: 6 }), step_wood: F('footstep: planks, tram floor, boat', -36, { n: 6 }), step_tile: F('footstep: station or room floor', -39, { n: 6 }),
  step_gravel: F('footstep: ballast and rubble', -37, { n: 6 }), step_leaves: F('footstep: fallen leaves', -40, { n: 5 }), step_stairs: F('footstep: stone stairs', -37, { n: 6 }),
  // ---- birds and animals
  crow: A('house crow, two to four calls', -27, { n: 6 }), crows: A('a quarrel of crows', -25, { n: 2 }), koel: A('koel, rising', -29, { n: 2, reach: 260 }),
  doel: A('magpie-robin whistling at first light', -31, { n: 3 }), sparrows: A('sparrows in a hedge', -34, { n: 3, ref: 8, reach: 70 }), mynah: A('mynah chatter', -32, { n: 3 }),
  pigeon: A('pigeons cooing on a ledge', -36, { n: 3, ref: 6, reach: 50 }), pigeon_wings: A('pigeons take off', -29, { n: 3, ref: 6, reach: 70 }), parakeets: A('parakeets overhead', -31, { n: 2 }),
  dove: A('spotted dove', -35, { n: 2 }), kite: A('black kite circling', -33, { n: 2, reach: 260 }), dog: A('street dog barks', -25, { n: 4 }), dogs: A('dogs far away', -33, { n: 2, ref: 60, reach: 420 }),
  cat: A('cat', -32, { n: 2, ref: 5, reach: 50 }), gecko: A('house lizard', -36, { n: 2, ref: 4, reach: 25, out: false }), frog: A('frogs after rain', -35, { n: 3, ref: 8, reach: 80 }),
  crickets: L('night insects', -37, { g: 'amb', loop: 9, reach: 60, out: true }), cicadas: L('cicadas at dusk', -37, { g: 'amb', loop: 8, reach: 90, out: true }),
  // ---- people and rituals of the day
  conch: A('conch shell blown once', -29, { n: 4, ref: 15, reach: 260 }), temple_bell: A('small temple hand bell', -31, { n: 2, ref: 10, reach: 140 }), school_bell: A('school gong', -26, { n: 1, ref: 25, reach: 320 }),
  hawker: A('street seller\'s long call, no words', -29, { n: 6, ref: 10, reach: 170 }), tea_call: A('tea seller on a platform', -29, { n: 3, ref: 6, reach: 90 }), broom: A('street being swept, a few strokes', -33, { n: 3, ref: 8, reach: 90 }),
  tube_well: A('hand pump', -29, { n: 2, ref: 8, reach: 100 }), newspaper: A('newspaper bundles slapped down', -29, { n: 2, ref: 6, reach: 70 }), kids: A('children shouting in a lane', -31, { n: 3, ref: 15, reach: 160 }),
  cricket_ball: A('lane cricket: ball on bat, shout', -28, { n: 3, ref: 12, reach: 140 }), football: A('ball kicked against a shutter', -26, { n: 3, ref: 10, reach: 130 }), carrom: A('carrom strike and pieces', -31, { n: 3, ref: 4, reach: 40 }),
  guard_stick: A('night guard taps his stick', -31, { n: 2, ref: 12, reach: 150 }), grinder: A('knife grinder\'s wheel', -29, { n: 2, ref: 8, reach: 110 }), loudspeaker: A('far loudspeaker, only its colour', -38, { n: 2, ref: 80, reach: 600 }),
  laugh: A('a group laughs', -30, { n: 3, ref: 5, reach: 70 }), firework_far: A('fireworks across the city', -31, { n: 4, ref: 150, reach: 1500 }), firework: A('firework overhead', -20, { n: 3, ref: 60, reach: 900 }), cracker: A('string of crackers', -22, { n: 2, ref: 25, reach: 400 }),
  // ---- Puja
  dhak: L('three dhaks and a kansar at a pandal', -21, { g: 'amb', loop: 14.4, ref: 7, reach: 220, out: true }), dhak_slow: L('slow dhak for the farewell', -23, { g: 'amb', loop: 15, ref: 7, reach: 220, out: true }),
  dhak_far: L('dhak from three lanes away', -36, { g: 'amb', loop: 14.4, ref: 120, reach: 700, out: true }), dhak_roll: A('one long dhak roll', -23, { n: 2, ref: 7, reach: 220 }), kansar: A('bell-metal gong, one stroke', -25, { n: 3, ref: 7, reach: 160 }),
  pandal: L('festival crowd round a pandal', -26, { g: 'amb', loop: 12, ref: 8, reach: 120, out: true }),
  // ---- crowds and places (loops)
  crowd: L('people talking all around, no words', -29, { g: 'amb', loop: 12, ref: 6, reach: 90 }), market: L('market: bargaining, calls, bags', -27, { g: 'amb', loop: 13, ref: 8, reach: 110, out: true }),
  adda: L('three friends talking', -34, { g: 'amb', loop: 12, ref: 4, reach: 40 }), cafe: L('coffee house: talk, cups, fans', -30, { g: 'amb', loop: 13, ref: 8, reach: 60 }), office: L('office: AC, keys, low talk', -38, { g: 'amb', loop: 11, ref: 8, reach: 50 }),
  city: L('the city far away', -36, { g: 'amb', loop: 11, ref: 50, reach: 900, out: true }), street: L('traffic on the next road', -30, { g: 'amb', loop: 12, ref: 20, reach: 220, out: true }), generator: L('diesel generator', -29, { reach: 90, out: true }), pump: L('water pump', -36, { reach: 40 }),
  hydrant: L('street hydrant running along the gutter', -34, { g: 'amb', reach: 45, out: true }),
  // ---- horns and vehicles
  horn_car: V('car horn, short', -21, { n: 6 }), horn_taxi: V('yellow taxi horn', -21, { n: 4 }), horn_bus: V('bus horn', -18, { n: 4, reach: 320 }), horn_truck: V('truck horn', -18, { n: 3, reach: 340 }), horn_auto: V('auto-rickshaw, thin two-tone', -23, { n: 5 }),
  horn_bike: V('scooter or motorbike beep', -24, { n: 4 }), horn_toto: V('electric rickshaw', -25, { n: 3 }), horn_bulb: V('rubber bulb horn of a cycle van', -26, { n: 3, reach: 110 }), cycle_bell: V('bicycle bell', -29, { n: 4, ref: 4, reach: 80 }), rickshaw_bell: V('hand-pulled rickshaw: bell knocked on the shaft', -31, { n: 3, ref: 4, reach: 70 }),
  tram_bell: V('tram gong, foot-struck', -21, { n: 3, reach: 300 }), tram_cord: V('conductor\'s bell inside the tram (rate 1 = stop, play twice = go)', -27, { n: 2, ref: 3, reach: 40 }), tram_brake: V('tram brakes to a stop', -26, { ref: 6, reach: 120 }), tram_start: V('tram moves off', -27, { ref: 6, reach: 110 }),
  bus_go: V('conductor slaps the tin twice: go', -25, { n: 3, ref: 5, reach: 90 }), bus_stop: V('conductor slaps the tin once: stop', -26, { n: 3, ref: 5, reach: 90 }), bus_door: V('bus door folds', -28, { ref: 4, reach: 60 }), bus_brake: V('bus brakes, sigh and squeal', -25, { ref: 6, reach: 130 }), tyre: V('tyre squeal, short', -26, { ref: 8, reach: 120 }),
  car_door: V('car or taxi door', -27, { n: 2, ref: 4, reach: 70 }), engine_start: V('car engine starts', -28, { ref: 5, reach: 80 }), auto_start: V('auto engine starts', -27, { ref: 5, reach: 80 }), splash_car: V('car through a puddle', -25, { n: 2, ref: 6, reach: 90 }),
  car: L('car driving past (loop, set rate with speed)', -29, { ref: 6, reach: 120, out: true }), taxi: L('old taxi engine', -28, { ref: 6, reach: 120, out: true }), bus: L('city bus engine', -24, { ref: 7, reach: 170, out: true }), truck: L('truck engine', -23, { ref: 7, reach: 190, out: true }), auto: L('auto-rickshaw engine', -26, { ref: 6, reach: 130, out: true }),
  toto: L('electric rickshaw whine', -34, { ref: 5, reach: 60, out: true }), bike: L('motorbike engine', -27, { ref: 6, reach: 130, out: true }), tram: L('tram rolling, heard from the street', -25, { ref: 7, reach: 170, out: true, loop: 8 }), cycle: L('bicycle chain and tyres', -40, { ref: 2, reach: 25, out: true }), launch: L('ferry or launch engine across water', -28, { ref: 10, reach: 320, out: true }),
  // ---- riding, heard from inside (the audio module runs these itself from scene.ride and scene.speed)
  tram_in: L('inside a tram', -26, { g: 'amb', loop: 9, head: true }), bus_in: L('inside a bus', -26, { g: 'amb', loop: 8, head: true }), taxi_in: L('inside a taxi', -31, { g: 'amb', loop: 8, head: true }), auto_in: L('inside an auto', -27, { g: 'amb', loop: 7, head: true }),
  metro_in: L('inside a metro train', -28, { g: 'amb', loop: 9, head: true }), train_in: L('inside a local train', -26, { g: 'amb', loop: 9.6, head: true }), ferry_in: L('on a ferry deck', -27, { g: 'amb', loop: 9, head: true }), cycle_in: L('riding a bicycle', -35, { g: 'amb', loop: 7, head: true }), rattle: L('loose windows and rails', -34, { g: 'amb', loop: 7, head: true }), air: L('wind through open windows', -32, { g: 'amb', loop: 8, head: true }),
  // ---- stations
  metro_chime: F('metro door chime', -26, { n: 1, ref: 4, reach: 60 }), metro_doors_open: F('metro doors open', -28, { n: 1, ref: 4, reach: 50 }), metro_doors_close: F('metro doors close', -27, { n: 1, ref: 4, reach: 50 }), metro_arrive: F('metro train arrives: air, roar, brakes (9 s)', -20, { n: 1, ref: 6, reach: 160 }), metro_depart: F('metro train leaves (9 s)', -22, { n: 1, ref: 6, reach: 160 }),
  train_arrive: F('local train arrives (11 s)', -20, { n: 1, ref: 6, reach: 260 }), train_depart: F('local train leaves (10 s)', -22, { n: 1, ref: 6, reach: 260 }), train_pass: F('train runs past (8 s)', -18, { n: 1, ref: 8, reach: 320 }), train_horn: V('local train horn', -18, { n: 3, ref: 15, reach: 900 }), rail_joint: F('one wheel set over a joint', -29, { n: 4, ref: 4, reach: 80 }),
  announce: F('station announcement: chime and melodic speech without words', -26, { n: 4, ref: 8, reach: 120 }), announce_metro: F('announcement inside the metro', -29, { n: 3, ref: 5, reach: 60 }), station_chime: F('station chime alone', -27, { n: 1, ref: 8, reach: 120 }),
  gate_ok: F('ticket gate accepts and opens', -29, { n: 1, reach: 30 }), gate_no: F('ticket gate refuses', -28, { n: 1, reach: 30 }), gate_flap: F('gate flaps', -33, { n: 2, reach: 25 }), ticket: F('paper ticket torn off', -36, { n: 2 }), ticket_machine: F('ticket printed', -32),
  escalator: L('escalator', -36, { reach: 30 }), lift_ding: F('lift arrives', -33, { n: 1 }), guard_whistle: V('guard\'s whistle', -24, { n: 2, ref: 8, reach: 200, out: false }), police_whistle: V('traffic police whistle', -25, { n: 3, ref: 8, reach: 200 }), crossing_bell: L('level crossing bell', -26, { ref: 8, reach: 220, out: true }),
  station_hall: L('big station: thousands of feet and voices', -26, { g: 'amb', loop: 13, ref: 15, reach: 150 }), platform: L('metro platform: air and echo', -34, { g: 'amb', loop: 10, ref: 15, reach: 90 }), tunnel: L('tunnel air', -36, { g: 'amb', loop: 9, ref: 15, reach: 90 }),
  // ---- river
  ferry_horn: V('ferry horn', -20, { n: 2, ref: 12, reach: 900 }), ferry_dock: V('ferry bumps the pontoon', -25, { n: 1, ref: 6, reach: 90 }), gangway: F('chain and steel gangway', -28, { n: 2, reach: 60 }), oar: F('oar stroke', -35, { n: 3 }), pontoon: L('pontoon creaks and knocks', -34, { g: 'amb', loop: 11, reach: 40, out: true }),
  river: L('river water lapping', -33, { g: 'amb', loop: 10, reach: 80, out: true }), wake: L('water along a hull', -31, { g: 'amb', loop: 8, reach: 40, out: true }),
  // ---- weather
  rain: L('rain on a street', -26, { g: 'amb', loop: 9, reach: 60, out: true }), rain_tin: L('rain on a tin roof', -24, { g: 'amb', loop: 9, reach: 40, out: true }), rain_leaves: L('rain on leaves', -29, { g: 'amb', loop: 9, reach: 50, out: true }), rain_umbrella: L('rain on an umbrella overhead', -29, { g: 'amb', loop: 7, head: true }), rain_window: L('rain on window and sill, from inside', -33, { g: 'amb', loop: 9, reach: 20 }),
  gutter: L('gutter and drainpipe', -34, { g: 'amb', loop: 7, reach: 30, out: true }), drips: L('dripping after rain', -40, { g: 'amb', loop: 9, reach: 30, out: true }), wind: L('wind', -34, { g: 'amb', loop: 11, reach: 200, out: true }), leaves: L('leaves in the wind', -36, { g: 'amb', loop: 9, reach: 50, out: true }), gust: A('one gust', -29, { n: 3, ref: 10, reach: 100 }),
  thunder: A('thunder close by', -14, { n: 3, ref: 300, reach: 6000 }), thunder_far: A('thunder far away', -24, { n: 4, ref: 2000, reach: 20000 }), umbrella_open: F('umbrella opens', -30, { n: 1 }), umbrella_close: F('umbrella closes', -34, { n: 1 }),
};
for (const k in SOUNDS) SOUNDS[k].name = k;

// ---- music. Keys are related (D, G, B minor, E minor), so any stinger and the tabla fit everywhere.
const CUES = {
  title: 'title screen, dawn: the main theme on felt piano over a slow shimmer, strings arriving',
  morning: 'first morning at Sealdah: bright, a little nervous, tabla and guitar',
  walk: 'walking by day: fingerpicked guitar, brushes, flute; adds layers when you move and when you run',
  evening: 'godhuli, the hour of cow dust: esraj and strings over a slow sway',
  tram: 'riding a tram: dadra lilt, harmonium and dotara; quiet at stops, full when rolling',
  metro: 'riding the metro: electric piano and gliding pulse',
  river: 'the ferry and the ghats: free boatman-like flute over water-slow harp strokes',
  rain: 'rain: falling piano figures, bells like drops, long bowed line',
  work: 'work: light, plucky, playful',
  night: 'night lane: slow electric piano, soft bass, far flute',
  home: 'your own room: small and warm, guitar and celesta',
  low: 'money is short: one hand at the piano',
  book: 'the notebook: her tune in small bells, his answer on piano',
  nearmiss: 'near miss: both tunes, two bars apart',
  mahalaya: 'Mahalaya before dawn: drone, bowed line, light arriving',
  puja: 'Puja night: dhak, kansar, flute and strings, six-eight dance',
  ma: 'Ma: lullaby on harmonium, guitar and flute',
  dashami: 'Dashami: slow dhak, farewell, lamps on the river',
  meeting: 'the meeting: both tunes at last played together',
  credits: 'credits: the whole theme, everyone playing',
};

// Friendly spellings that other parts may use.
const ALIAS = {
  // the names used by the UI part (written there as ui.tick, ui.phone_up, ...)
  ui_tick: 'ui_move', ui_phone_up: 'phone_open', ui_phone_down: 'phone_close', ui_page: 'page', ui_pen: 'pencil_line', ui_coin: 'coin', ui_note: 'note', ui_counter: 'counter', ui_print: 'ticket_machine', ui_stamp: 'stamp', ui_tear: 'ticket', ui_gate: 'gate_ok', ui_buzz: 'phone_buzz', ui_msg: 'phone_msg', ui_ring: 'phone_ring', ui_shutter: 'camera', ui_card: 'card', ui_done: 'success', ui_no: 'ui_deny', ui_envelope: 'envelope',
  trash: 'paper_tear', bin_it: 'paper_tear', click: 'ui_tap', tap_ui: 'ui_tap', select: 'ui_ok', confirm: 'ui_ok', ok: 'ui_ok', cancel: 'ui_back', back: 'ui_back', hover: 'ui_move', deny: 'ui_deny', error: 'ui_deny', no: 'ui_deny', open: 'ui_open', close: 'ui_close', next: 'ui_next', type: 'ui_type', notify: 'toast', shutter: 'camera', photo: 'camera', snap: 'camera',
  ring: 'phone_ring', ringtone: 'phone_ring', message: 'phone_msg', msg: 'phone_msg', buzz: 'phone_buzz', upi: 'phone_pay', pay: 'money_out', earn: 'money_in', wages: 'sting_pay', cash: 'notes', banknote: 'note', page_turn: 'page', scribble: 'pencil', write: 'pencil', stinger: 'sting_chapter', found: 'sting_found', reply: 'sting_reply', chapter: 'sting_chapter', sleep: 'sting_sleep', day: 'sting_day',
  good: 'success', perfect: 'success_big', great: 'success_big', bad: 'mistake', wrong: 'mistake', lose: 'fail', order: 'order_new', bell: 'serve_bell', kettle: 'kettle_boil', boil: 'kettle_boil', pour: 'tea_pour', pour_high: 'tea_high', cup: 'cup_clay', bhar: 'cup_clay', bhar_break: 'cup_break', keyboard: 'keys', typing: 'keys', photocopy: 'copier', stapler: 'staple', tongs_clack: 'tongs', sizzle: 'fry', knife: 'chop',
  door: 'door_open', knock: 'door_knock', doorbell: 'door_bell', light_switch: 'switch', water: 'river', waves: 'river', horn: 'horn_car', car_horn: 'horn_car', taxi_horn: 'horn_taxi', bus_horn: 'horn_bus', truck_horn: 'horn_truck', auto_horn: 'horn_auto', bike_horn: 'horn_bike', bicycle_bell: 'cycle_bell', tram_ding: 'tram_cord', tram_gong: 'tram_bell', horn_train: 'train_horn', horn_ferry: 'ferry_horn',
  doors_open: 'metro_doors_open', doors_close: 'metro_doors_close', door_chime: 'metro_chime', gate: 'gate_ok', gate_open: 'gate_ok', gate_error: 'gate_no', announcement: 'announce', whistle: 'guard_whistle', step: 'step_road', footstep: 'step_road', rain_roof: 'rain_tin', umbrella: 'umbrella_open', crickets_loop: 'crickets', babble: 'crowd', pressure_cooker: 'cooker', shankh: 'conch', gong: 'kansar', broomstick: 'sweep', phuchka_crunch: 'phuchka', shell: 'conch',
  engine_car: 'car', engine_bus: 'bus', engine_auto: 'auto', engine_taxi: 'taxi', engine_bike: 'bike', engine_truck: 'truck', erickshaw: 'toto', bus_engine: 'bus', auto_engine: 'auto', car_engine: 'car', taxi_engine: 'taxi', bike_engine: 'bike', truck_engine: 'truck', ferry: 'launch', boat: 'launch', scooter: 'bike', tram_run: 'tram',
};

// What to have ready before a job or a place needs it (keys: job ids from research/jobs.json, place kinds, ride kinds).
const SETS = {
  core: ['ui_tap', 'ui_move', 'ui_ok', 'ui_back', 'ui_open', 'ui_close', 'ui_deny', 'ui_next', 'toast', 'card', 'objective', 'money_in', 'money_out', 'step_road', 'step_path', 'step_tile', 'phone_open', 'phone_close', 'phone_msg', 'page', 'counter', 'coin', 'note'],
  tea_stall_helper: ['stove', 'kettle_boil', 'kettle_lid', 'boil_over', 'tea_pour', 'tea_high', 'stir', 'glass', 'glasses', 'cup_clay', 'cup_break', 'strain', 'ginger', 'jar', 'biscuit', 'wash', 'coin', 'note', 'soundbox', 'success', 'mistake', 'combo'],
  bookshop_assistant: ['shutter_up', 'page', 'book_thud', 'ladder', 'wrap', 'thread', 'stamp', 'pencil', 'success', 'mistake', 'note'],
  sweet_shop_counter: ['tongs', 'tray', 'box_fold', 'thread', 'scale', 'plate', 'ladle', 'fry', 'coin', 'success', 'mistake', 'combo'],
  pice_hotel_server: ['leaf', 'ladle', 'rice', 'dal', 'bowl', 'plate', 'plates', 'chalk', 'wash', 'coin', 'success', 'mistake', 'serve_bell'],
  delivery_rider_bicycle: ['cycle', 'cycle_bell', 'order_new', 'door_bell', 'phone_pay', 'success', 'mistake'],
  burrabazar_helper: ['heavy_down', 'sack', 'cart', 'rope', 'chalk', 'put_down', 'lift', 'success', 'mistake'],
  dtp_photocopy_operator: ['copier', 'printer', 'key', 'keys', 'key_enter', 'key_space', 'mouse', 'staple', 'punch', 'paper', 'success', 'mistake'],
  call_centre_trainee: ['headset', 'call_in', 'hold_music', 'keys', 'phone_pick', 'phone_end', 'success', 'mistake', 'office'],
  data_entry_operator: ['key', 'keys', 'key_enter', 'key_space', 'mouse', 'paper', 'file', 'success', 'mistake', 'combo'],
  private_tutor: ['pencil', 'page', 'chalk', 'eraser', 'door_bell', 'biscuit', 'success', 'mistake'],
  clothes_shop_salesman: ['cloth', 'cloth_fold', 'hanger', 'measure', 'scissors', 'cut_cloth', 'success', 'mistake'],
  kumartuli_helper: ['clay', 'clay_slap', 'brush', 'brush_wet', 'brush_dip', 'straw', 'fan', 'rope', 'success', 'mistake'],
  pandal_helper: ['mallet', 'bamboo', 'hammer', 'rope', 'cloth', 'saw', 'drill', 'staple_gun', 'roller', 'bulb', 'success', 'mistake'],
  photo_studio_assistant: ['camera', 'flash', 'cutter', 'printer', 'mouse', 'switch', 'success', 'mistake'],
  pharmacy_delivery: ['pills', 'drawer', 'fridge_door', 'paper', 'cycle', 'cycle_bell', 'door_bell', 'success', 'mistake'],
  station_cleaner: ['mop', 'bucket', 'wipe', 'bin', 'spray', 'sweep', 'trolley', 'success', 'mistake'],
  office_peon: ['file', 'desk_bell', 'copier', 'staple', 'stamp', 'drawer', 'glasses', 'door_knock', 'success', 'mistake'],
};

const words = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const memo = new Map();
// Finds the catalogue name for whatever another part asked for; null when nothing is close.
function resolve(name) {
  if (SOUNDS[name]) return name; if (memo.has(name)) return memo.get(name);
  const w = words(String(name || '')); let r = SOUNDS[w] ? w : ALIAS[w] || null;
  if (!r && w) { const t = w.split('_'); let best = 0; for (const k in SOUNDS) { const q = k.split('_'); let s = 0; for (const a of t) for (const b of q) if (a === b) s += 2; else if (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))) s += 1.4; s /= t.length + q.length; if (s > best) { best = s; r = k; } } if (best < 0.45) r = null; }
  memo.set(name, r); return r;
}

$2 = { SOUNDS: SOUNDS, CUES: CUES, ALIAS: ALIAS, SETS: SETS, resolve: resolve }; __reg["src/audio/names.js"] = $2;
}
// ---- src/audio/dsp/keys.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const clamp = $0.clamp; const db = $0.db; const fades = $0.fades; const filt = $0.filt; const hp = $0.hp; const lp = $0.lp; const lp1 = $0.lp1; const mtof = $0.mtof; const mulEnv = $0.mulEnv; const perc = $0.perc; const pink = $0.pink; const ring = $0.ring; const smooth = $0.smooth; const thud = $0.thud; const white = $0.white;
// Struck and reed keyboards: felt piano, electric piano, celesta, vibraphone, kalimba, glass drops, harmonium.
// Every maker: (midi, velocity 0..1, sr, random, options) -> [left, right] or [mono].


// Adds one decaying partial to both channels at once: the inner loop of all the modal instruments.
function part(L, R, sr, f, aL, aR, t60, ph = 0, from = 0) {
  if (f > sr * 0.47 || f < 12) return; const big = Math.max(Math.abs(aL), Math.abs(aR)); if (big < 2e-5) return;
  const n = Math.min(L.length, from + Math.ceil(t60 * sr * Math.min(1.35, (20 * Math.log10(big) + 92) / 60))), r = Math.exp(-6.908 / (t60 * sr)), w = TAU * f / sr, c = 2 * r * Math.cos(w), r2 = r * r; let y1 = Math.sin(ph), y2 = Math.sin(ph - w) / r;
  for (let i = from; i < n; i++) { L[i] += y1 * aL; R[i] += y1 * aR; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; }
}
// The same soundboard colours every note: a fixed ripple over log frequency.
const board = (f) => 1 + 0.22 * Math.sin(Math.log2(f) * 7.1 + 0.6) + 0.16 * Math.sin(Math.log2(f) * 12.7 + 2.1) + 0.1 * Math.sin(Math.log2(f) * 23.3 + 4.4);

function piano(m, v, sr, r, { sec = 0, felt = 1 } = {}) {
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
function rhodes(m, v, sr, r, { sec = 0 } = {}) {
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
function bar(kind, m, v, sr, r) {
  const K = BARS[kind], f0 = mtof(m), T = clamp(K.T * Math.pow(2, -(m - 72) / 24), 0.35, 7), sec = clamp(T * 0.8, 0.5, 4.5), n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n);
  for (const [q, a, t] of K.p) { const up = q === 1 ? 1 : 0.35 + 1.1 * v, p = r.s() * 0.3, d = 0.12 + f0 * 0.0002; part(L, R, sr, f0 * q, a * up * (1 - p) * 0.8, a * up * (1 + p) * 0.8, T * t * 0.7); if (t > 0.4) { part(L, R, sr, f0 * q + d, a * up * 0.3, 0, T * t); part(L, R, sr, f0 * q - d, 0, a * up * 0.3, T * t); } }
  for (let i = 0; i < K.at * 6 * sr; i++) { const e = 1 - Math.exp(-i / sr / K.at); L[i] *= e; R[i] *= e; } const h = thud(sr, 9, 1800, r, 0.06), h2 = buf(0.12, sr); ring(h2, sr, [[230, 0.5, 0.07], [410, 0.4, 0.05], [690, 0.3, 0.035]]); for (const o of [L, R]) { add(o, h, r() * 0.0006 * sr, K.knock * (0.5 + v)); add(o, h2, 0, K.knock * (0.5 + v)); lp(o, sr, K.lp); fades(o, sr, 0.0002, sec * 0.25); } return [L, R];
}

// Harmonium: brass reeds, two to a key, in a wooden box with breathing bellows. Plays a held note of `sec` seconds.
function harmonium(m, v, sr, r, { sec = 2, bell = null } = {}) {
  const n = Math.ceil((sec + 0.14) * sr), f0 = mtof(m), o = new Float32Array(n), cents = [[-2.1, 1, 1], [2.4, 0.75, 1], [0.8, 0.30, 2]]; const box = (f) => 0.55 + 1.0 * Math.exp(-Math.pow(Math.log2(f / 820), 2) / 0.35) + 0.75 * Math.exp(-Math.pow(Math.log2(f / 2300), 2) / 0.2) + 0.3 * Math.exp(-Math.pow(Math.log2(f / 330), 2) / 0.3);
  for (const [c, g, oct] of cents) { const f = f0 * oct * Math.pow(2, (c + r.s() * 0.6) / 1200), K = Math.min(40, Math.floor(8200 / f)), a = []; for (let k = 1; k <= K; k++) a.push(g * Math.pow(k, -0.62) * box(k * f) * (k === 1 ? 0.75 : 1) * (0.9 + 0.2 * r()) * Math.exp(-Math.pow(k * f / 3100, 1.7))); let ph = r(); const w = f / sr; for (let i = 0; i < n; i++) { ph += w; if (ph > 1) ph -= 1; const x = TAU * ph, c2 = 2 * Math.cos(x); let y1 = Math.sin(x), y0 = 0, s = 0; for (let k = 0; k < K; k++) { s += a[k] * y1; const y = c2 * y1 - y0; y0 = y1; y1 = y; } o[i] += s; } }
  const p0 = r() * 6; for (let i = 0; i < n; i++) { const t = i / sr, at = 1 - Math.exp(-t / 0.032), re = t > sec ? Math.max(0, 1 - (t - sec) / 0.12) : 1; o[i] *= at * re * re * (0.9 + 0.055 * Math.sin(TAU * 0.62 * t + p0) + 0.03 * Math.sin(TAU * 1.7 * t + p0 * 2)) * (0.28 + 0.3 * v); }
  const air = pink(n, r); filt(air, sr, 'bp', 1500, 0.6); for (let i = 0; i < n; i++) o[i] += air[i] * 0.012 * Math.min(1, i / sr / 0.05) * (i / sr > sec ? Math.max(0, 1 - (i / sr - sec) / 0.12) : 1); add(o, thud(sr, 10, 900, r, 0.06), 0, 0.02); return [fades(o, sr, 0.001, 0.01)];
}

$3 = { piano: piano, rhodes: rhodes, bar: bar, harmonium: harmonium }; __reg["src/audio/dsp/keys.js"] = $3;
}
// ---- src/audio/dsp/plucked.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const clamp = $0.clamp; const fades = $0.fades; const filt = $0.filt; const hp = $0.hp; const lp = $0.lp; const lp1 = $0.lp1; const mtof = $0.mtof; const resonate = $0.resonate; const ring = $0.ring; const thud = $0.thud; const white = $0.white;
// Plucked strings: a waveguide string (Karplus-Strong with tuned delay, pick position and two polarisations) into a modal body.
// Every maker: (midi, velocity 0..1, sr, random, options) -> [left, right] or [mono].


// One string. t60 at the fundamental, hf = loop damping 0..0.7 (higher is duller), pos = pluck point, tone = cutoff of the pluck in Hz, grit = share of noise in it.
// bend: cents of extra tension at the start that relaxes over `bt` seconds (hard pluck, or a fretless slide in).
function string(f0, sec, sr, r, { t60 = 3, hf = 0.3, pos = 0.17, tone = 2500, grit = 0.25, bend = 0, bt = 0.05, stiff = 0 } = {}) {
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
function pluck(kind, m, v, sr, r, { sec = 0, slide = 0 } = {}) {
  const K = KIT[kind], f0 = mtof(m), hi = Math.pow(2, -(m - 57) / 20), T = clamp(K.t60 * hi, 0.35, 9); sec = sec || clamp(Math.min(K.len, T * 0.85 + 0.25), 0.5, 5); const hf = clamp(K.hf * Math.pow(2, -(m - 57) / 26), 0.04, 0.8), tone = K.tone + K.v * v;
  const o1 = { t60: T * 0.55, hf, pos: K.pos + r.s() * 0.02, tone, grit: K.grit, bend: (K.bend || 0) * (0.5 + v) + slide, bt: slide ? 0.045 : K.bt }, s1 = string(f0 * (1 + r.s() * 0.0004), sec, sr, r, o1), s2 = string(f0 * (1.0009 + r.s() * 0.0004), sec, sr, r, { ...o1, t60: T, tone: tone * 0.7, pos: o1.pos * 1.3 });
  const n = s1.length, x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { x[i] = s1[i] * 0.72 + s2[i] * 0.34; y[i] = s1[i] * 0.52 + s2[i] * 0.55; }
  const nz = thud(sr, 5, 3200, r, 0.04), B = BODY[K.body]; add(x, nz, 0, K.noise * (0.6 + v)); add(y, nz, 0.0003 * sr, K.noise * (0.6 + v)); const L = resonate(x, sr, B.m, B.dry), R = resonate(y, sr, B.m.map(([f, g, t], i) => [f * (1 + 0.012 * ((i % 3) - 1)), g * (i % 2 ? 1.12 : 0.88), t]), B.dry);
  for (const o of [L, R]) { lp(o, sr, Math.min(K.top, sr * 0.45)); hp(o, sr, kind === 'bass' ? 30 : 60); fades(o, sr, 0.0002, sec * 0.3); } return [L, R];
}
// A section plucking together: several small string bodies, a few ms apart.
function pizz(m, v, sr, r) { const sec = clamp(0.95 * Math.pow(2, -(m - 60) / 30), 0.45, 1.3), n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n); for (let k = 0; k < 5; k++) { const s = string(mtof(m) * Math.pow(2, r.s() * 6 / 1200), sec, sr, r, { t60: clamp(0.62 * Math.pow(2, -(m - 60) / 20), 0.18, 1.1), hf: 0.42, pos: 0.2 + r() * 0.08, tone: 1100 + 1800 * v, grit: 0.10 }); const b = resonate(s, sr, BODY.violin.m.map(([f, g, t]) => [f * (m < 52 ? 0.45 : m < 60 ? 0.72 : 1) * r.r(0.96, 1.04), g, t]), 0.35), p = (k - 2) / 2.6, d = Math.round(r() * 0.011 * sr); add(L, b, d, 0.4 * (1 - p)); add(R, b, d, 0.4 * (1 + p)); } for (const o of [L, R]) { lp(o, sr, 5200); hp(o, sr, 60); fades(o, sr, 0.0003, sec * 0.35); } return [L, R]; }
// Tanpura: the thread under the string lets the upper partials bloom one after another, so a glow slides down through the note.
function tanpura(m, v, sr, r, { sec = 6 } = {}) {
  const n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n), f0 = mtof(m), K = Math.min(44, Math.floor(6500 / f0)), T = 7.5 * Math.pow(2, -(m - 50) / 30);
  for (let k = 1; k <= K; k++) { const f = f0 * k * (1 + 0.000012 * k * k) * Math.pow(2, r.s() * 0.6 / 1200), w = TAU * f / sr, p = r.s() * 0.45, base = 0.55 * Math.pow(k, -0.95), tt = T / (1 + Math.pow(f / 2600, 1.3)); let y1 = Math.sin(r() * 0.4), y2 = Math.sin(-w); const c = 2 * Math.cos(w); const H = 64; let e = 0;
    for (let i = 0; i < n; i += H) { const t = i / sr, fc = 620 + 3300 * Math.exp(-t / 1.05), x = Math.log2(f / fc), glow = 0.95 * Math.exp(-x * x / 0.32) * Math.pow(k, -0.28), e1 = (base + glow) * Math.exp(-6.908 * t / tt) * (1 - Math.exp(-t / 0.004)), de = (e1 - e) / H; const m2 = Math.min(H, n - i); for (let j = 0; j < m2; j++) { e += de; L[i + j] += y1 * e * (1 - p); R[i + j] += y1 * e * (1 + p); const y = c * y1 - y2; y2 = y1; y1 = y; } e = e1; } }
  for (const o of [L, R]) { filt(o, sr, 'pk', 420, 0.8, 3); hp(o, sr, 70); fades(o, sr, 0.001, sec * 0.35); for (let i = 0; i < n; i++) o[i] *= 0.2 * (0.5 + v); } return [L, R];
}

$4 = { string: string, pluck: pluck, pizz: pizz, tanpura: tanpura }; __reg["src/audio/dsp/plucked.js"] = $4;
}
// ---- src/audio/dsp/kit.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const clamp = $0.clamp; const env = $0.env; const filt = $0.filt; const flat = $0.flat; const glide = $0.glide; const harm = $0.harm; const lp1 = $0.lp1; const mulEnv = $0.mulEnv; const pink = $0.pink; const resonate = $0.resonate; const ring = $0.ring; const sweep = $0.sweep; const thud = $0.thud; const white = $0.white;
// The gestures everyday sounds are made of: struck bodies, paper, water, friction, moving air, motors.
// Everything returns a mono Float32Array. Loops are built on a circle (addw, around), so they join without a seam.


// Modes of small objects: [frequency ratio, level, decay ratio].
const BODY = {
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
const sheet = (r, lo, hi, n, tilt = 0.5) => { const m = []; for (let i = 0; i < n; i++) { const u = (i + r()) / n, f = lo * Math.pow(hi / lo, u); m.push([f / lo, r.r(0.4, 1) * Math.pow(f / lo, -tilt), Math.pow(f / lo, -0.45) * r.r(0.6, 1.3)]); } return m; };

// One knock on a body. f: lowest mode. t: its 60 dB decay. hard: above this the striker is too soft to excite (Hz). twin: beating pairs.
function hit(sr, r, kind, f, { t = 0.12, ms = 1.2, hard = 5000, noise = 0.25, spread = 0.015, twin = 0, sec = 0, v = 1 } = {}) {
  const set = typeof kind === 'string' ? BODY[kind] : kind, o = buf(sec || t * 1.4 + 0.03, sr), m = []; for (const [q, a, d] of set) { const fr = f * q * (1 + r.s() * spread), g = v * a * r.r(0.75, 1.2) / (1 + (fr / hard) ** 2); m.push([fr, g, t * d]); if (twin) m.push([fr * (1 + twin * r.r(0.5, 1.5)), g * 0.6, t * d * 0.92]); }
  ring(o, sr, m); if (noise) add(o, thud(sr, ms, hard * 1.4, r), 0, noise * v); return o;
}
const lay = (sr, sec, parts) => { const o = buf(sec, sr); for (const [at, x, g = 1] of parts) add(o, x, at * sr, g); return o; };
const pt = (pts, t) => { if (typeof pts === 'number') return pts; if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; };

// ---- circles
function addw(dst, src, at = 0, g = 1) { const n = dst.length; let p = ((Math.round(at) % n) + n) % n; for (let i = 0; i < src.length; i++) { dst[p] += src[i] * g; if (++p >= n) p = 0; } return dst; }
const around = (x, fn) => { const n = x.length, y = new Float32Array(n * 2); y.set(x); y.set(x, n); const z = fn(y) || y; return z.slice(n); }; // runs a filter round the loop twice and keeps the settled lap

// ---- air: noise with a moving level and a moving band. g, f: number or [[t, value], ...]
function air(sr, r, sec, g, f, { q = 0.8, type = 'bp', src = 'white', curve = 'lin' } = {}) {
  const n = Math.ceil(sec * sr), x = src === 'pink' ? pink(n, r) : white(n, r); if (typeof f === 'number') filt(x, sr, type, f, q); else sweep(x, sr, type, glide(n, sr, f), q); return mulEnv(x, typeof g === 'number' ? flat(n, g) : env(n, sr, g, curve));
}
// ---- crackle: a Poisson shower of tiny ringing clicks. Paper, leaves, fat, plastic, gravel. pow: how much rarer the loud ones are.
function crackle(sr, r, sec, rate, { lo = 1200, hi = 8000, ms = 2.5, pow = 3, g = 1, wrap = false } = {}) {
  const n = Math.ceil(sec * sr), o = new Float32Array(n), top = typeof rate === 'number' ? rate : Math.max(...rate.map((p) => p[1])); let t = 0; if (top <= 0) return o; const G = new Float32Array(Math.ceil(ms * 0.0025 * sr) + 4);
  for (;;) { t += -Math.log(1 - r() * 0.9999) / top; if (t >= sec) break; if (typeof rate !== 'number' && r() * top > pt(rate, t)) continue; const f = lo * Math.pow(hi / lo, r()), T = ms / 1000 * r.r(0.5, 1.8), a = Math.pow(r(), pow) * pt(g, t); G.fill(0); ring(G, sr, [[f, a, T, 0, r.s() * 2], [f * r.r(1.3, 2.1), a * 0.5, T * 0.7, 0, r.s() * 2]]); if (wrap) addw(o, G, t * sr); else add(o, G, t * sr); } return o;
}
// ---- water: bubbles ring at a pitch set by their size and rise as they reach the surface
function bubble(dst, sr, t0, f0, a, xi = 0.1, wrap = false) { const rad = 3 / f0, d = 0.13 / rad + 0.0072 * Math.pow(rad, -1.5), n = Math.min(Math.ceil(6.2 / d * sr), Math.ceil(0.4 * sr)), s = Math.round(t0 * sr), N = dst.length, sg = xi * d; let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, at = Math.min(1, i / (0.0012 * sr)); ph += TAU * f0 * (1 + sg * t) / sr; let p = s + i; if (p >= N) { if (!wrap) break; p -= N; } if (p >= 0) dst[p] += Math.sin(ph) * Math.exp(-d * t) * a * at; } return dst; }
function bubbles(sr, r, sec, rate, { lo = 500, hi = 3000, g = 1, pow = 2.5, xi = 0.1, wrap = false, skew = 1 } = {}) { const o = buf(sec, sr), top = typeof rate === 'number' ? rate : Math.max(...rate.map((p) => p[1])); let t = 0; if (top <= 0) return o; for (;;) { t += -Math.log(1 - r() * 0.9999) / top; if (t >= sec) break; if (typeof rate !== 'number' && r() * top > pt(rate, t)) continue; const L = typeof lo === 'number' ? lo : pt(lo, t), H = typeof hi === 'number' ? hi : pt(hi, t); bubble(o, sr, t, L * Math.pow(H / L, Math.pow(r(), skew)), Math.pow(r(), pow) * pt(g, t), xi * r.r(0, 2), wrap); } return o; }
// ---- friction. creak: slow sticking and slipping that excites a body; f: pulses a second over time.
function creak(sr, r, sec, f, { body = [[420, 1, 0.05], [980, 0.7, 0.03], [1900, 0.4, 0.02]], rough = 0.12, g = 1, hard = 5000 } = {}) { const n = Math.ceil(sec * sr), x = new Float32Array(n); let t = 0.002; while (t < sec - 0.02) { const a = pt(g, t) * r.r(0.6, 1), p = Math.round(t * sr); x[p] += a; x[p + 1] -= a * 0.6; if (r() < 0.3) x[p + Math.round(r.r(0.0004, 0.0016) * sr)] += a * 0.5; t += (1 + r.n() * rough) / Math.max(4, pt(f, t)); } lp1(x, sr, hard); return resonate(x, sr, body.map(([q, a, d]) => [q, a / Math.max(0.002, 6.9 / (d * sr)) * 0.5, d]), 0.15); }
// squeak: a held friction tone with a few harmonics and a nervous pitch
function squeak(sr, r, sec, f, g, { amps = [1, 0.6, 0.35, 0.2, 0.12], shake = 0.02, noise = 0.08 } = {}) { const n = Math.ceil(sec * sr), F = typeof f === 'number' ? flat(n, f) : glide(n, sr, f); let w = 0; for (let i = 0; i < n; i++) { if ((i & 31) === 0) w = w * 0.92 + r.n() * shake * 0.4; F[i] *= 1 + w; } const o = harm(F, sr, amps); const h = white(n, r); sweep(h, sr, 'bp', F, 3); for (let i = 0; i < n; i++) o[i] += h[i] * noise * 4; return mulEnv(o, typeof g === 'number' ? flat(n, g) : env(n, sr, g)); }
function scrape(sr, r, sec, g, f, { q = 0.9, grit = 0.6, rate = 180 } = {}) { const x = air(sr, r, sec, g, f, { q }), m = lp1(lp1(white(x.length, r), sr, rate), sr, rate * 2); let p = 0; for (const v of m) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= 1 - grit + grit * Math.abs(m[i]) / p * 2.4; return x; }
// ---- tuned electric beeper and a small speaker to put it in
function beep(sr, sec, f, { amps = [1, 0, 0.3, 0, 0.12], a = 0.003, b = 0.01 } = {}) { const n = Math.ceil(sec * sr), o = harm(typeof f === 'number' ? flat(n, f) : glide(n, sr, f), sr, amps), na = a * sr, nb = b * sr; for (let i = 0; i < n; i++) o[i] *= Math.min(1, i / na, (n - i) / nb); return o; }
function speaker(x, sr, { lo = 350, hi = 3800, drive = 1.6, res = 900 } = {}) { filt(x, sr, 'hp', lo, 0.9); filt(x, sr, 'pk', res, 1.4, 5); filt(x, sr, 'lp', hi, 0.8); let p = 1e-9; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / p * drive); filt(x, sr, 'lp', hi * 1.15, 0.7); return x; }

// ---- engines on a circle. hz: firings a second (made to fit the loop), cyl: firing order pattern length.
function engine(sr, r, { sec = 4, hz = 30, cyl = 4, uneven = 0.12, jit = 0.02, ms = 9, tone = 90, pipe = [[95, 1, 3], [190, 0.7, 4], [330, 0.4, 5]], clat = 0.2, clatHz = [900, 3200], hiss = 0.15, hissHz = 1200, bright = 900 } = {}) {
  const n = Math.round(sec * sr), k = Math.max(cyl, Math.round(hz * sec / cyl) * cyl), P = n / k, o = new Float32Array(n), amp = Array.from({ length: cyl }, () => 1 + r.s() * uneven * 2), off = Array.from({ length: cyl }, () => r.s() * uneven * 0.25), L = Math.ceil(ms / 1000 * 5 * sr), one = new Float32Array(L);
  for (let i = 0; i < k; i++) { const a = amp[i % cyl] * (1 + r.n() * jit * 3), f = tone * (1 + r.n() * jit), T = ms / 1000; let l = 0; for (let j = 0; j < L; j++) { const t = j / sr, e = Math.exp(-t / T) * Math.min(1, t / 0.0008); l += (r.s() - l) * 0.35; one[j] = e * (Math.sin(TAU * f * t) + 0.55 * Math.sin(TAU * f * 2.03 * t) * Math.exp(-t / T) + l * 0.5); } addw(o, one, (i + off[i % cyl] + r.n() * jit * 0.4) * P, a); }
  let y = around(o, (z) => { const w = new Float32Array(z.length); for (const [f, g, q] of pipe) add(w, filt(z.slice(), sr, 'bp', f, q), 0, g * 1.6); add(w, lp1(lp1(z.slice(), sr, bright), sr, bright * 2), 0, 0.5); return w; });
  if (clat) { const c = new Float32Array(n), m = k; for (let i = 0; i < m; i++) { const g = new Float32Array(Math.ceil(0.012 * sr)), f = clatHz[0] * Math.pow(clatHz[1] / clatHz[0], r()); ring(g, sr, [[f, 1, 0.006], [f * 1.7, 0.6, 0.004]], 0, r.r(0.3, 1)); addw(c, g, (i + 0.35 + r.n() * 0.06) * P); } add(y, c, 0, clat * 0.35); }
  if (hiss) { const h = around(white(n, r), (z) => { filt(z, sr, 'bp', hissHz, 0.6); }); for (let i = 0; i < n; i++) { const ph = (i / P) % 1; y[i] += h[i] * hiss * (0.55 + 0.45 * Math.cos(TAU * ph)); } } return y;
}
// A steady whine with harmonics on a circle: electric motors, gears.
function whine(sr, sec, hz, amps, wob = null) { const n = Math.round(sec * sr), k = Math.round(hz * sec), o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; const p = TAU * (k * i / n + (wob ? wob[i] : 0)); for (let h = 0; h < amps.length; h++) if (amps[h] && (h + 1) * hz < sr * 0.45) s += amps[h] * Math.sin(p * (h + 1)); o[i] = s; } return o; }
// Noise bed on a circle: list of [type, freq, q, gain] bands.
function bed(sr, r, sec, bands, src = 'white') { const n = Math.round(sec * sr), x = src === 'pink' ? pink(n, r) : white(n, r), o = new Float32Array(n); for (const [type, f, q, g] of bands) add(o, around(x, (z) => { filt(z, sr, type, f, q); if (type === 'lp' || type === 'hp') filt(z, sr, type, f, q); }), 0, g); return o; }
const loopDrift = (n, r, turns, lo = 0, hi = 1) => { const h = []; for (let i = 0; i < 4; i++) h.push([Math.max(1, Math.round(turns * r.r(0.5, 1.9))), r() * TAU, r.r(0.4, 1)]); const s = h.reduce((a, b) => a + b[2], 0), o = new Float32Array(n); for (let i = 0; i < n; i++) { let v = 0; for (const [k, p, a] of h) v += Math.sin(TAU * k * i / n + p) * a; o[i] = lo + (hi - lo) * clamp(0.5 + 0.62 * v / s, 0, 1); } return o; };

// Recipes are written against a bound toolbox: S(sampleRate, (tools) => buffer)
const S = (rate, fn) => [rate, (r, sr, k) => fn({ r, sr, k, pick: (l) => l[k % l.length], hit: (a, f, o) => hit(sr, r, a, f, o), air: (d, g, f, o) => air(sr, r, d, g, f, o), crackle: (d, n, o) => crackle(sr, r, d, n, o), bubbles: (d, n, o) => bubbles(sr, r, d, n, o), creak: (d, f, o) => creak(sr, r, d, f, o), squeak: (d, f, g, o) => squeak(sr, r, d, f, g, o), scrape: (d, g, f, o) => scrape(sr, r, d, g, f, o), beep: (d, f, o) => beep(sr, d, f, o), mix: (d, parts) => lay(sr, d, parts), sheet: (a, b, n, t) => sheet(r, a, b, n, t), engine: (o) => engine(sr, r, o), bed: (d, b, s) => bed(sr, r, d, b, s), whine: (d, hz, a, w) => whine(sr, d, hz, a, w), slow: (n, turns, a, b) => loopDrift(n, r, turns, a, b), sing: (x, modes, dry) => resonate(x, sr, modes, dry), speaker: (x, o) => speaker(x, sr, o) })];

$5 = { BODY: BODY, sheet: sheet, hit: hit, lay: lay, pt: pt, addw: addw, around: around, air: air, crackle: crackle, bubble: bubble, bubbles: bubbles, creak: creak, squeak: squeak, scrape: scrape, beep: beep, speaker: speaker, engine: engine, whine: whine, bed: bed, loopDrift: loopDrift, S: S }; __reg["src/audio/dsp/kit.js"] = $5;
}
// ---- src/audio/dsp/fx_ui.js
{
const add = $0.add; const buf = $0.buf; const env = $0.env; const fades = $0.fades; const flat = $0.flat; const hp1 = $0.hp1; const lp = $0.lp; const lp1 = $0.lp1; const mulEnv = $0.mulEnv; const pink = $0.pink; const room = $0.room; const sine = $0.sine; const white = $0.white; const bar = $3.bar; const piano = $3.piano; const pluck = $4.pluck; const air = $5.air; const beep = $5.beep; const crackle = $5.crackle; const hit = $5.hit; const lay = $5.lay; const scrape = $5.scrape; const speaker = $5.speaker; const squeak = $5.squeak;
// Interface sounds. One small orchestra (kalimba, celesta, felt piano, wood, paper) in D, so they agree with whatever music is playing.
// Each entry: [sample rate, (r, sr, k) => mono buffer or [left, right]]; k is the variant.
  


// notes: [[time, instrument, midi, touch, level], ...] with a little room round them
function tune(sr, r, notes, { wet = 0.22, sec = 0.7, len = 0, dull = 0 } = {}) { const T = len || Math.max(...notes.map((q) => q[0])) + 1.6, L = buf(T, sr), R = buf(T, sr); for (const [t, kind, m, v, g = 1] of notes) { const c = kind === 'piano' ? piano(m, v, sr, r, { sec: 2 }) : ['guitar', 'harp', 'dotara', 'steel'].includes(kind) ? pluck(kind, m, v, sr, r, { sec: 1.8 }) : bar(kind, m, v, sr, r); c.forEach((x) => fades(x, sr, 0, 0.05)); add(L, c[0], t * sr, g); add(R, c[1] || c[0], t * sr, g); } if (dull) { lp(L, sr, dull); lp(R, sr, dull); } if (!wet) return [L, R]; const a = room(L, sr, sec, 0.9, 0.45, wet, 0.4), b = room(R, sr, sec, 1.03, 0.45, wet, 0.4); return [a[0], b[1]]; }
const both = (st, x, sr, at = 0, g = 1) => { for (const c of st) add(c, x, at * sr, g); return st; };
const felt = (sr, r, f = 900, t = 0.02) => hit(sr, r, 'wood', f, { t, ms: 1.5, hard: 2400, noise: 0.3 });
const bloom = (sr, mids, sec, up = 0.35) => { const n = Math.ceil(sec * sr), L = new Float32Array(n), R = new Float32Array(n), e = env(n, sr, [[0, 0], [up, 1], [up + 0.25, 0.8], [sec, 0]], 'cos'); mids.forEach((m, i) => { const f = 440 * 2 ** ((m - 69) / 12), a = sine(flat(n, f * 1.0012), sr, i * 0.21), b = sine(flat(n, f * 0.9988), sr, i * 0.37), g = 0.3 / Math.sqrt(i + 1); for (let j = 0; j < n; j++) { L[j] += a[j] * e[j] * g; R[j] += b[j] * e[j] * g; } }); return [L, R]; };
const page = (r, sr, k) => { const T = r.r(0.42, 0.56), x = crackle(sr, r, T, [[0, 250], [0.05, 1300], [0.13, 300], [T * 0.55, 180], [T * 0.76, 2000], [T, 0]], { lo: 1500, hi: 8500, ms: 1.6, pow: 4 }); add(x, air(sr, r, T, [[0, 0], [0.05, 0.10], [T * 0.45, 0.05], [T * 0.78, 0.16], [T, 0]], [[0, 1800], [T * 0.6, 3200], [T, 1500]], { q: 0.7 })); add(x, hit(sr, r, 'box', 210, { t: 0.05, hard: 1200, noise: 0.5 }), T * 0.8 * sr, 0.12); return lp(x, sr, 8200 - k * 300); };
const pencil = (r, sr, strokes, sp = 1) => { const o = buf(strokes * 0.12 / sp + 0.2, sr); let t = 0.01; for (let i = 0; i < strokes; i++) { const d = r.r(0.045, 0.13) / sp, up = r() < 0.5, x = scrape(sr, r, d, [[0, 0], [0.012, 1], [d * 0.8, 0.7], [d, 0]], [[0, up ? 2600 : 4200], [d, up ? 4300 : 2700]], { q: 1.1, grit: 0.8, rate: 420 }); add(o, x, t * sr, r.r(0.5, 1)); if (r() < 0.4) add(o, hit(sr, r, 'wood', 1500, { t: 0.012, hard: 4000 }), t * sr, 0.12); t += d + r.r(0.01, 0.05) / sp; } return o; };
const line = (sr, x) => { hp1(x, sr, 320); return lp(x, sr, 3300, 4); };

const UI = {
  ui_tap: [32000, (r, sr, k) => felt(sr, r, [820, 900, 760][k], 0.022)],
  ui_move: [32000, (r, sr, k) => felt(sr, r, [1250, 1330, 1190][k], 0.014)],
  ui_ok: [32000, (r, sr) => both(tune(sr, r, [[0, 'kalimba', 74, 0.45], [0.075, 'kalimba', 81, 0.5]], { len: 1.1 }), felt(sr, r), sr, 0, 0.12)],
  ui_back: [32000, (r, sr) => both(tune(sr, r, [[0, 'kalimba', 69, 0.4]], { len: 0.8 }), felt(sr, r, 600), sr, 0, 0.16)],
  ui_open: [32000, (r, sr) => both(tune(sr, r, [[0.05, 'celesta', 86, 0.3, 0.6]], { len: 0.9 }), air(sr, r, 0.2, [[0, 0], [0.11, 0.09], [0.2, 0]], [[0, 700], [0.2, 2600]], { q: 0.9 }), sr)],
  ui_close: [32000, (r, sr) => both(tune(sr, r, [[0.03, 'celesta', 81, 0.25, 0.5]], { len: 0.8 }), air(sr, r, 0.18, [[0, 0], [0.05, 0.09], [0.18, 0]], [[0, 2400], [0.18, 600]], { q: 0.9 }), sr)],
  ui_deny: [32000, (r, sr) => lay(sr, 0.3, [[0, hit(sr, r, 'box', 190, { t: 0.07, ms: 3, hard: 900 }), 1], [0.095, hit(sr, r, 'box', 178, { t: 0.08, ms: 3, hard: 800 }), 0.85]])],
  ui_next: [32000, (r, sr, k) => lay(sr, 0.09, [[0, hit(sr, r, 'wood', 1050 - k * 120, { t: 0.018, hard: 3000 }), 1], [0.006, crackle(sr, r, 0.05, 700, { lo: 2000, hi: 6000, pow: 4 }), 0.3]])],
  ui_tab: [32000, (r, sr, k) => lay(sr, 0.14, [[0, air(sr, r, 0.09, [[0, 0], [0.03, 0.4], [0.09, 0]], [[0, 1500], [0.09, 3000 + k * 400]]), 1], [0.055, felt(sr, r, 1000, 0.02), 0.7]])],
  ui_slide: [32000, (r, sr) => hit(sr, r, 'wood', 1700, { t: 0.01, hard: 4200 })],
  ui_type: [32000, (r, sr, k) => hit(sr, r, 'wood', [1500, 1620, 1420, 1560][k], { t: 0.012, hard: 3600, noise: 0.5 })],
  counter: [44100, (r, sr, k) => lay(sr, 0.05, [[0, hit(sr, r, 'wood', 2300 + k * 90, { t: 0.012, hard: 7000 }), 1], [0.011, hit(sr, r, 'wood', 1500 + k * 60, { t: 0.014, hard: 5000 }), 0.6]])],
  toast: [32000, (r, sr) => both(tune(sr, r, [[0.06, 'kalimba', 78, 0.35]], { len: 0.9 }), air(sr, r, 0.16, [[0, 0], [0.07, 0.07], [0.16, 0]], [[0, 900], [0.16, 2200]]), sr)],
  card: [32000, (r, sr) => { const b = bloom(sr, [50, 57, 62, 66, 74], 2.6, 0.7), t = tune(sr, r, [[0.42, 'celesta', 86, 0.35, 0.5], [0.56, 'celesta', 93, 0.3, 0.35]], { len: 2.2, wet: 0.4, sec: 1.4 }); add(b[0], t[0]); add(b[1], t[1]); return b; }],
  objective: [32000, (r, sr) => tune(sr, r, [[0, 'kalimba', 69, 0.45], [0.11, 'kalimba', 74, 0.5], [0.22, 'kalimba', 76, 0.55], [0.22, 'harp', 62, 0.35, 0.5]], { len: 1.6 })],
  save: [32000, (r, sr) => { const o = tune(sr, r, [[0.2, 'celesta', 81, 0.3, 0.7]], { len: 1.1 }); both(o, pencil(r, sr, 1, 1.4), sr, 0, 0.16); return both(o, pencil(r, sr, 1, 0.9), sr, 0.09, 0.2); }],
  start: [32000, (r, sr) => { const b = bloom(sr, [38, 50, 57, 62, 66, 69], 4, 1.1), t = tune(sr, r, [[0, 'harp', 50, 0.5], [0.09, 'harp', 57, 0.5], [0.18, 'harp', 62, 0.5], [0.27, 'harp', 66, 0.5], [0.36, 'harp', 69, 0.5], [0.46, 'harp', 74, 0.55], [0.62, 'celesta', 86, 0.4, 0.7], [0.80, 'celesta', 90, 0.35, 0.5]], { len: 3.2, wet: 0.4, sec: 1.8 }); add(b[0], t[0], 0, 1.4); add(b[1], t[1], 0, 1.4); return b; }],
  pause: [32000, (r, sr) => tune(sr, r, [[0, 'kalimba', 76, 0.4], [0.09, 'kalimba', 69, 0.4]], { len: 1, dull: 2200 })],
  resume: [32000, (r, sr) => tune(sr, r, [[0, 'kalimba', 69, 0.4], [0.08, 'kalimba', 76, 0.45]], { len: 1 })],
  map_open: [32000, (r, sr) => { const o = buf(0.75, sr); for (const [t, d, g] of [[0, 0.2, 0.7], [0.17, 0.24, 1], [0.4, 0.3, 0.8]]) { add(o, crackle(sr, r, d, [[0, 300], [d * 0.3, 1800], [d, 100]], { lo: 900, hi: 6500, ms: 2.4, pow: 3.5 }), t * sr, g); add(o, air(sr, r, d, [[0, 0], [d * 0.35, 0.16], [d, 0]], [[0, 900], [d, 2400]]), t * sr, g); } return o; }],
  map_close: [32000, (r, sr) => { const o = buf(0.6, sr); for (const [t, d, g] of [[0, 0.22, 1], [0.2, 0.2, 0.7]]) { add(o, crackle(sr, r, d, [[0, 1600], [d, 200]], { lo: 900, hi: 6000, ms: 2.4, pow: 3.5 }), t * sr, g); add(o, air(sr, r, d, [[0, 0], [d * 0.3, 0.15], [d, 0]], [[0, 2400], [d, 800]]), t * sr, g); } add(o, hit(sr, r, 'box', 160, { t: 0.06, hard: 700, noise: 0.6 }), 0.4 * sr, 0.35); return o; }],
  map_pin: [32000, (r, sr) => lay(sr, 0.3, [[0, hit(sr, r, 'wood', 1900, { t: 0.012, hard: 6000 }), 0.7], [0.008, hit(sr, r, 'box', 240, { t: 0.08, hard: 1500 }), 1], [0.02, crackle(sr, r, 0.06, 500, { pow: 4 }), 0.3]])],
  camera: [44100, (r, sr) => lay(sr, 0.35, [[0, hit(sr, r, 'steel', 1500, { t: 0.02, ms: 3, hard: 7000, noise: 1.2 }), 0.9], [0.012, air(sr, r, 0.05, [[0, 1], [0.05, 0]], 3600), 0.5], [0.075, hit(sr, r, 'steel', 1150, { t: 0.03, ms: 4, hard: 5000, noise: 1.3 }), 1], [0.09, squeak(sr, r, 0.14, [[0, 900], [0.14, 1250]], [[0, 0], [0.02, 0.05], [0.14, 0]]), 0.6]])],
  phone_open: [32000, (r, sr) => both(tune(sr, r, [[0.03, 'vibes', 81, 0.3, 0.7], [0.10, 'vibes', 86, 0.32, 0.7]], { len: 0.9, wet: 0.12 }), hit(sr, r, 'glass', 2600, { t: 0.02, hard: 6000 }), sr, 0, 0.2)],
  phone_close: [32000, (r, sr) => lay(sr, 0.2, [[0, hit(sr, r, 'glass', 2100, { t: 0.02, hard: 5000 }), 0.8], [0.035, hit(sr, r, 'box', 420, { t: 0.03, hard: 1800 }), 0.9]])],
  phone_key: [44100, (r, sr, k) => hit(sr, r, 'glass', [1900, 2050, 1800][k], { t: 0.02, ms: 2, hard: 4500, noise: 0.5 })],
  phone_msg: [32000, (r, sr) => tune(sr, r, [[0, 'marimba', 81, 0.6], [0, 'celesta', 81, 0.4, 0.5], [0.13, 'marimba', 86, 0.6], [0.13, 'celesta', 86, 0.4, 0.5]], { len: 1.3, wet: 0.16 })],
  phone_send: [32000, (r, sr) => both(tune(sr, r, [[0.09, 'marimba', 88, 0.4, 0.5]], { len: 0.7, wet: 0.1 }), air(sr, r, 0.2, [[0, 0], [0.13, 0.22], [0.2, 0]], [[0, 700], [0.2, 4200]], { q: 1.6 }), sr)],
  phone_ring: [32000, (r, sr) => { const L = buf(3, sr), R = buf(3, sr), m = [[0, 74], [1, 81], [2, 78], [3, 81], [5, 76], [6, 81], [8, 74], [9, 78], [10, 76], [11, 71], [13, 74]]; for (const [u, p] of m) for (const [d, g] of [[0, 1], [12, 0.25]]) { const c = bar('marimba', p + d, 0.7, sr, r); add(L, c[0], u * 0.143 * sr, g); add(R, c[1] || c[0], u * 0.143 * sr, g); } return [L, R]; }],
  phone_buzz: [32000, (r, sr) => { const one = (d) => { const n = Math.ceil(d * sr), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, a = Math.min(1, t / 0.05, (d - t) / 0.06), p = Math.sin(2 * Math.PI * 172 * t); x[i] = a * (p * 0.6 + (p > 0.55 ? r.s() * 0.5 : 0)); } return x; }; const o = lay(sr, 1.2, [[0, one(0.42), 1], [0.58, one(0.42), 1]]); const b = o.slice(); lp1(b, sr, 700); hp1(o, sr, 900); lp1(o, sr, 4000); add(o, b, 0, 0.9); return o; }],
  phone_call: [24000, (r, sr) => { const T = 3, n = T * sr, o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, on = t < 0.4 ? Math.min(1, t / 0.01, (0.4 - t) / 0.01) : t >= 0.6 && t < 1 ? Math.min(1, (t - 0.6) / 0.01, (1 - t) / 0.01) : 0; o[i] = on * Math.sin(2 * Math.PI * 400 * t) * (0.62 + 0.38 * Math.sin(2 * Math.PI * 25 * t)) + r.s() * 0.004; } return line(sr, o); }],
  phone_pick: [24000, (r, sr) => line(sr, lay(sr, 0.5, [[0, hit(sr, r, 'box', 900, { t: 0.02, hard: 3000 }), 1], [0.02, air(sr, r, 0.45, [[0, 0], [0.05, 0.12], [0.45, 0]], 1500, { q: 0.5 }), 1]]))],
  phone_end: [24000, (r, sr) => lay(sr, 0.75, [[0, beep(sr, 0.16, 480, { amps: [1, 0, 0.12] }), 0.7], [0.26, beep(sr, 0.16, 400, { amps: [1, 0, 0.12] }), 0.7], [0.52, beep(sr, 0.2, 400, { amps: [1, 0, 0.12], b: 0.12 }), 0.55]])],
  phone_pay: [32000, (r, sr) => both(tune(sr, r, [[0, 'celesta', 78, 0.5], [0.10, 'celesta', 81, 0.5], [0.20, 'celesta', 86, 0.6], [0.20, 'marimba', 74, 0.5, 0.7]], { len: 1.5 }), air(sr, r, 0.1, [[0, 0], [0.05, 0.06], [0.1, 0]], [[0, 1200], [0.1, 3500]]), sr)],
  phone_low: [32000, (r, sr) => tune(sr, r, [[0, 'marimba', 69, 0.45], [0.16, 'marimba', 64, 0.45], [0.32, 'marimba', 57, 0.4]], { len: 1.1, wet: 0.1, dull: 2600 })],
  money_in: [44100, (r, sr) => { const o = tune(sr, r, [[0.05, 'celesta', 78, 0.4, 0.6], [0.05, 'guitar', 62, 0.45, 0.7], [0.11, 'celesta', 81, 0.45, 0.6], [0.17, 'celesta', 86, 0.5, 0.6]], { len: 1.6 }); return both(o, hit(sr, r, 'coin', 4300, { t: 0.22, hard: 9000, noise: 0.2 }), sr, 0, 0.12); }],
  money_out: [32000, (r, sr) => { const o = tune(sr, r, [[0.05, 'kalimba', 69, 0.35], [0.13, 'kalimba', 66, 0.3]], { len: 1 }); return both(o, page(r, sr, 1).subarray(0, Math.round(0.2 * sr)).slice(), sr, 0, 0.22); }],
  book_open: [32000, (r, sr) => { const o = buf(0.85, sr); add(o, creak(sr, r), 0, 0.25); add(o, hit(sr, r, 'box', 170, { t: 0.09, hard: 900, noise: 0.5 }), 0.03 * sr, 0.5); add(o, page(r, sr, 1), 0.22 * sr, 1); return o; function creak(s, q) { return crackle(s, q, 0.18, [[0, 900], [0.18, 100]], { lo: 500, hi: 2600, ms: 4, pow: 3 }); } }],
  book_close: [32000, (r, sr) => lay(sr, 0.5, [[0, page(r, sr, 2), 0.6], [0.24, hit(sr, r, 'box', 125, { t: 0.12, ms: 5, hard: 700, noise: 0.8 }), 1], [0.24, air(sr, r, 0.12, [[0, 0.5], [0.12, 0]], 700), 0.3]])],
  page: [32000, page],
  pencil: [32000, (r, sr, k) => pencil(r, sr, 4 + k, 1.1)],
  pencil_line: [32000, (r, sr) => { const o = buf(2, sr); let t = 0; for (let w = 0; w < 4; w++) { const p = pencil(r, sr, r.i(3) + 2, 1.3); add(o, p, t * sr); t += p.length / sr - 0.1 + r.r(0.02, 0.1); if (t > 1.5) break; } add(o, hit(sr, r, 'wood', 1300, { t: 0.02, hard: 3500 }), Math.min(1.8, t) * sr, 0.4); return o; }],
  eraser: [32000, (r, sr) => { const o = buf(0.7, sr); for (let i = 0; i < 5; i++) add(o, scrape(sr, r, 0.11, [[0, 0], [0.03, 1], [0.11, 0]], [[0, 700], [0.11, 1300]], { q: 0.7, grit: 0.4, rate: 90 }), i * 0.115 * sr, r.r(0.6, 1)); return o; }],
  success: [32000, (r, sr, k) => tune(sr, r, k ? [[0, 'kalimba', 78, 0.55], [0.075, 'kalimba', 81, 0.6], [0.075, 'guitar', 66, 0.4, 0.6]] : [[0, 'kalimba', 74, 0.55], [0.075, 'kalimba', 78, 0.6], [0.075, 'guitar', 62, 0.4, 0.6]], { len: 1.2 })],
  success_big: [32000, (r, sr) => tune(sr, r, [[0, 'kalimba', 74, 0.6], [0.07, 'kalimba', 78, 0.6], [0.14, 'kalimba', 81, 0.62], [0.21, 'kalimba', 86, 0.66], [0.30, 'celesta', 90, 0.6, 0.7], [0, 'guitar', 50, 0.5, 0.8], [0.21, 'guitar', 66, 0.5, 0.7], [0.30, 'guitar', 69, 0.5, 0.7]], { len: 2.2, wet: 0.3, sec: 1 })],
  mistake: [32000, (r, sr, k) => both(tune(sr, r, [[0, 'marimba', 58 - k, 0.45], [0.09, 'marimba', 53 - k, 0.45]], { len: 0.8, wet: 0.08, dull: 1800 }), hit(sr, r, 'box', 200, { t: 0.05, hard: 900 }), sr, 0, 0.3)],
  fail: [32000, (r, sr) => tune(sr, r, [[0, 'piano', 62, 0.4], [0.2, 'piano', 60, 0.36], [0.42, 'piano', 57, 0.34], [0.42, 'piano', 45, 0.36]], { len: 2.4, wet: 0.2, dull: 2400 })],
  combo: [32000, (r, sr) => tune(sr, r, [[0, 'kalimba', 74, 0.5], [0, 'glock', 86, 0.25, 0.25]], { len: 0.8, wet: 0.14 })],
  tick: [44100, (r, sr) => lay(sr, 0.05, [[0, hit(sr, r, 'wood', 2500, { t: 0.01, hard: 7500 }), 1], [0.004, hit(sr, r, 'steel', 3400, { t: 0.016, hard: 8000, noise: 0 }), 0.25]])],
  timer_low: [32000, (r, sr) => lay(sr, 0.45, [0, 0.13, 0.26].map((t, i) => [t, hit(sr, r, 'wood', 980, { t: 0.05, hard: 3600 }), 0.8 + i * 0.1]))],
  order_new: [44100, (r, sr) => { const o = tune(sr, r, [[0, 'celesta', 86, 0.4, 0.5], [0.1, 'kalimba', 81, 0.45, 0.8]], { len: 1.1, wet: 0.12 }); return both(o, hit(sr, r, 'bell', 2350, { t: 0.5, hard: 9000, noise: 0.1, twin: 0.002 }), sr, 0, 0.18); }],
  level_up: [32000, (r, sr) => { const o = tune(sr, r, [[0, 'kalimba', 69, 0.55], [0.09, 'kalimba', 74, 0.6], [0.18, 'kalimba', 79, 0.6], [0.30, 'celesta', 86, 0.6, 0.8], [0.30, 'harp', 62, 0.5], [0.33, 'harp', 66, 0.5], [0.36, 'harp', 74, 0.5]], { len: 2.4, wet: 0.35, sec: 1.4 }), b = bloom(sr, [62, 69, 74, 78], 1.8, 0.5); add(o[0], b[0], 0.2 * sr, 0.5); add(o[1], b[1], 0.2 * sr, 0.5); return o; }],
  headset: [24000, (r, sr) => line(sr, lay(sr, 0.6, [[0, hit(sr, r, 'box', 700, { t: 0.03, hard: 3000, noise: 1 }), 1], [0.05, crackle(sr, r, 0.1, 600, { lo: 800, hi: 3000 }), 0.8], [0.1, air(sr, r, 0.5, [[0, 0], [0.1, 0.16], [0.5, 0]], 1600, { q: 0.5 }), 1]]))],
  call_in: [24000, (r, sr) => lay(sr, 0.7, [[0, beep(sr, 0.09, 1175, { amps: [1, 0.2] }), 0.8], [0.13, beep(sr, 0.09, 1480, { amps: [1, 0.2] }), 0.8], [0.26, beep(sr, 0.22, 1175, { amps: [1, 0.2], b: 0.16 }), 0.8]])],
  hold_music: [24000, (r, sr) => { const u = 0.25, T = 64 * u, o = buf(T, sr), wrap = (x, t, g) => { let p = Math.round(t * sr) % o.length; for (let i = 0; i < x.length; i++) { o[p] += x[i] * g; if (++p >= o.length) p = 0; } }; const tu = [[0, 76], [2, 79], [3, 81], [4, 79], [6, 76], [8, 74], [10, 76], [12, 72], [16, 76], [18, 79], [19, 81], [20, 84], [24, 83], [26, 81], [28, 79], [32, 81], [34, 79], [36, 76], [38, 72], [40, 74], [42, 76], [44, 77], [46, 74], [48, 76], [50, 74], [52, 72], [54, 69], [56, 71], [58, 74], [60, 72]], ch = [[60, 64, 67], [57, 60, 64], [60, 64, 67], [55, 59, 65], [53, 57, 60], [55, 59, 62], [57, 60, 64], [55, 59, 62]]; for (const [t, m] of tu) wrap(bar('vibes', m, 0.5, sr, r)[0], t * u, 0.8); for (let b = 0; b < 16; b++) for (const m of ch[b >> 1]) wrap(beep(sr, u * 1.6, 440 * 2 ** ((m - 69) / 12), { amps: [1, 0.4, 0.2, 0.1], b: 0.2 }), (b * 4 + (b % 2 ? 2 : 0)) * u, 0.10); return line(sr, o); }],
};

$6 = { tune: tune, UI: UI }; __reg["src/audio/dsp/fx_ui.js"] = $6;
}
// ---- src/audio/dsp/fx_kitchen.js
{
const add = $0.add; const filt = $0.filt; const lp = $0.lp; const lp1 = $0.lp1; const TAU = $0.TAU; const S = $5.S; const addw = $5.addw; const around = $5.around;
// Tea stall, canteen, fish board, street food. Entry: S(sample rate, toolbox => buffer); k is the variant.
 

// A stream into a vessel: hiss of the stream, bubbles under it, and the air above the water sounding higher as it fills.
const pour = ({ r, sr, air, bubbles, sing, mix }, T, f0, f1, { thin = 1, splash = 0.5, rate = 260 } = {}) => {
  const g = [[0, 0], [0.05, 1], [T - 0.18, 0.9], [T - 0.03, 0.3], [T, 0]], x = air(T, g, [[0, 1700], [T, 3200]], { q: 0.45 }), n = x.length; for (let i = 0; i < n; i++) x[i] *= 0.75 + 0.25 * Math.sin(TAU * (7 + 2 * Math.sin(i / sr * 3)) * i / sr + r()); const b = bubbles(T, [[0, 0], [0.04, rate], [T - 0.12, rate], [T, 20]], { lo: [[0, f0 * 1.1], [T, f1 * 1.0]], hi: [[0, f0 * 3.2], [T, f1 * 2.6]], pow: 2.5 }); const ex = air(T, g, 1400, { q: 0.3 }), o = new Float32Array(n);
  for (const [m, a, q] of [[1, 1, 7], [2.9, 0.4, 9]]) { const z = ex.slice(); let y1 = 0, y2 = 0; for (let i = 0; i < n; i++) { const f = f0 * Math.pow(f1 / f0, Math.pow(i / n, 1.4)) * m, w = TAU * f / sr, R = 1 - w / (2 * q), y = z[i] * (1 - R) * 1.6 + 2 * R * Math.cos(w) * y1 - R * R * y2; y2 = y1; y1 = y; o[i] += y * a; } }
  return mix(T + 0.05, [[0, x, 0.10 * thin], [0, o, 0.55], [0, b, 0.6], [0.0, air(0.12, [[0, 0], [0.01, 1], [0.12, 0]], 1200, { q: 0.5 }), splash * 0.35]]);
};
const steel = (hit, f, t, o = {}) => hit('steel', f, { t, hard: 6500, noise: 0.2, spread: 0.03, twin: 0.004, ...o });
const bounce = (r, T, n, d0, k = 0.62) => { const o = []; let t = 0, d = d0, g = 1; for (let i = 0; i < n && t < T; i++) { o.push([t, g]); t += d; d *= k; g *= 0.68; } return o; };

const KITCHEN = {
  stove_light: S(32000, ({ hit, air, crackle, mix }) => mix(1.5, [[0, hit('steel', 2600, { t: 0.02, hard: 9000, noise: 1 }), 0.5], [0.02, crackle(0.1, 400, { lo: 2500, hi: 9000 }), 0.8], [0.32, hit('steel', 2500, { t: 0.02, hard: 9000, noise: 1 }), 0.6], [0.36, air(0.5, [[0, 0], [0.03, 1], [0.12, 0.6], [0.5, 0]], [[0, 160], [0.08, 420], [0.5, 200]], { q: 0.5 }), 1.3], [0.4, air(1.1, [[0, 0], [0.1, 0.3], [0.7, 0.22], [1.1, 0]], 1100, { q: 0.4, src: 'pink' }), 0.8]])),
  stove: S(24000, ({ sr, bed, slow }) => { const x = bed(6, [['lp', 420, 0.7, 0.9], ['bp', 900, 0.5, 0.5], ['hp', 2600, 0.7, 0.10]], 'pink'), e = slow(x.length, 11, 0.72, 1), f = bed(6, [['bp', 30, 1, 3]]); for (let i = 0; i < x.length; i++) x[i] *= e[i] * (1 + Math.max(-0.5, Math.min(0.5, f[i]))); return x; }),
  kettle_boil: S(32000, ({ sr, r, bed, bubbles, slow }) => { const T = 6, b = bubbles(T, 210, { lo: 210, hi: 1100, pow: 2, wrap: true, xi: 0.14 }), h = bed(T, [['bp', 2600, 0.5, 0.22], ['bp', 700, 0.8, 0.16]]), e = slow(b.length, 14, 0.55, 1); const o = around(b, (z) => { const a = filt(z.slice(), sr, 'bp', 430, 3), c = filt(z.slice(), sr, 'bp', 860, 4); for (let i = 0; i < z.length; i++) z[i] = z[i] * 0.6 + a[i] * 0.7 + c[i] * 0.5; }); for (let i = 0; i < o.length; i++) o[i] = (o[i] + h[i] * 0.35) * e[i]; return o; }),
  kettle_lid: S(44100, ({ hit, r, mix, k }) => mix(0.7, bounce(r, 0.6, 5 + k, 0.09 + k * 0.02).map(([t, g]) => [t, steel(hit, 640 + r() * 40, 0.2), g]))),
  boil_over: S(32000, ({ air, crackle, bubbles, mix }) => mix(2.1, [[0, air(2.1, [[0, 0], [0.04, 1], [0.35, 0.5], [2.1, 0]], [[0, 4200], [2.1, 6500]], { q: 0.4 }), 0.5], [0, crackle(2, [[0, 2400], [0.4, 1400], [2, 60]], { lo: 2200, hi: 9500, ms: 2, pow: 4 }), 1.1], [0, bubbles(1, [[0, 120], [1, 10]], { lo: 260, hi: 900 }), 0.5]])),
  tea_pour: S(32000, (q) => pour(q, 1.25 + q.k * 0.22, 720 - q.k * 40, 1500)),
  tea_high: S(32000, (q) => pour(q, 2.1 + q.k * 0.4, 560, 1450, { thin: 1.6, splash: 0.9, rate: 420 })),
  stir: S(44100, ({ hit, r, mix, k, bubbles }) => { const n = 6 + k, P = []; for (let i = 0; i < n; i++) P.push([i * 0.155 + r.r(0, 0.012), hit('glass', [2350, 2180][i % 2] * (1 + r.s() * 0.01), { t: 0.09, hard: 9000, noise: 0.12 }), r.r(0.6, 1)], [i * 0.155 + 0.05, hit('steel', 3900, { t: 0.02, hard: 9000, noise: 0.1 }), 0.16]); P.push([0, bubbles(n * 0.155, 60, { lo: 500, hi: 1500 }), 0.16]); return mix(n * 0.155 + 0.2, P); }),
  glass: S(44100, ({ hit, mix, pick }) => mix(0.4, [[0, hit('glass', pick([1820, 2060, 1930, 2240]), { t: 0.16, hard: 8000, noise: 0.2 }), 0.7], [0.001, hit('box', 260, { t: 0.05, hard: 1400 }), 0.55], [0.034, hit('glass', pick([1840, 2075, 1950, 2255]), { t: 0.10, hard: 7000, noise: 0.1 }), 0.28]])),
  glasses: S(44100, ({ hit, r, mix }) => { const P = [[0, steel(hit, 980, 0.12), 0.5]]; for (let i = 0; i < 11; i++) P.push([Math.pow(r(), 1.6) * 0.42, hit('glass', r.r(1700, 2700), { t: r.r(0.06, 0.16), hard: 8500, noise: 0.12 }), r.r(0.25, 0.9)]); return mix(0.75, P); }),
  cup_clay: S(32000, ({ hit, mix, pick }) => mix(0.2, [[0, hit('clay', pick([940, 1040, 880]), { t: 0.045, hard: 3400, noise: 0.5 }), 1], [0, hit('box', 230, { t: 0.05, hard: 1000 }), 0.5]])),
  cup_break: S(44100, ({ hit, r, mix, crackle }) => { const P = [[0, hit('clay', 760, { t: 0.05, hard: 7000, noise: 1.2 }), 1.2], [0, crackle(0.5, [[0, 1500], [0.1, 500], [0.5, 20]], { lo: 1500, hi: 7000, ms: 4, pow: 3 }), 0.9]]; for (let i = 0; i < 15; i++) P.push([0.02 + Math.pow(r(), 1.8) * 0.55, hit('clay', r.r(1100, 3900), { t: r.r(0.02, 0.05), hard: 8000, noise: 0.4 }), r.r(0.15, 0.7)]); return mix(0.8, P); }),
  strain: S(32000, ({ hit, mix, r, k }) => mix(0.55, [0, 0.13, 0.25].slice(0, 3 - (k ? 0 : 0)).map((t, i) => [t, steel(hit, 860 + r() * 60, 0.07, { noise: 0.5 }), 1 - i * 0.12]))),
  ginger: S(32000, ({ hit, mix, crackle, r }) => { const P = []; [0, 0.24, 0.46].forEach((t, i) => P.push([t, hit('steel', 430 + r() * 25, { t: 0.10, hard: 2600, noise: 0.5 }), 0.8], [t, hit('box', 150, { t: 0.07, hard: 700 }), 0.9], [t + 0.004, crackle(0.09, 900, { lo: 700, hi: 3000, ms: 4, pow: 2.5 }), 0.6])); return mix(0.75, P); }),
  sip: S(32000, ({ sr, air, bubbles, mix, k }) => { const T = 0.42 + k * 0.1, a = air(T, [[0, 0], [0.08, 1], [T - 0.08, 0.8], [T, 0]], [[0, 1000], [T, 2500]], { q: 1.6 }); for (let i = 0; i < a.length; i++) a[i] *= 0.6 + 0.4 * Math.sin(TAU * 34 * i / sr + Math.sin(i / sr * 40)); return mix(T + 0.3, [[0, a, 0.7], [0.05, bubbles(T, 90, { lo: 700, hi: 2200 }), 0.6], [T + 0.12, bubbles(0.12, 30, { lo: 260, hi: 420, pow: 1 }), 0.6]]); }),
  jar: S(44100, ({ hit, scrape, mix, k }) => mix(0.6, k ? [[0, scrape(0.2, [[0, 0], [0.05, 1], [0.2, 0.2]], [[0, 2400], [0.2, 3400]], { grit: 0.7 }), 0.4], [0.2, hit('glass', 980, { t: 0.18, hard: 5000 }), 1]] : [[0, hit('glass', 1040, { t: 0.14, hard: 5000 }), 0.8], [0.09, scrape(0.24, [[0, 0], [0.05, 1], [0.24, 0]], [[0, 3300], [0.24, 2300]], { grit: 0.7 }), 0.4], [0.36, hit('steel', 1900, { t: 0.05 }), 0.4]])),
  biscuit: S(44100, ({ crackle, hit, mix }) => mix(0.25, [[0, hit('wood', 1300, { t: 0.014, hard: 6000, noise: 1.2 }), 1], [0.004, crackle(0.14, [[0, 1300], [0.14, 40]], { lo: 1200, hi: 6500, ms: 3, pow: 3 }), 1]])),
  wash: S(32000, ({ bubbles, air, hit, r, mix }) => { const P = [[0, bubbles(1.7, [[0, 60], [0.1, 300], [0.5, 120], [0.8, 330], [1.7, 30]], { lo: 330, hi: 1900, pow: 2.2 }), 1], [0, air(1.7, [[0, 0], [0.1, 0.5], [0.4, 0.15], [0.8, 0.5], [1.7, 0]], [[0, 700], [0.8, 1500], [1.7, 700]], { q: 0.5 }), 0.35]]; for (let i = 0; i < 5; i++) P.push([0.15 + r() * 1.2, hit('glass', r.r(1500, 2300), { t: 0.07, hard: 5000 }), r.r(0.12, 0.3)]); return mix(1.8, P); }),
  water_fill: S(32000, (q) => pour(q, 2.6 + q.k * 0.5, 240, 920, { thin: 1.2, rate: 340, splash: 0.7 })),
  ladle: S(32000, ({ hit, scrape, mix, pick }) => mix(0.8, [[0, steel(hit, pick([520, 560, 490]), 0.5), 1], [0.06, scrape(0.22, [[0, 0], [0.04, 0.6], [0.22, 0]], [[0, 1500], [0.22, 2600]]), 0.22], [0.24, steel(hit, pick([540, 580, 505]), 0.36), 0.4]])),
  plate: S(44100, ({ hit, r, mix, pick }) => mix(0.7, bounce(r, 0.4, 4, 0.075).map(([t, g]) => [t, steel(hit, pick([760, 820, 710]) + r() * 14, 0.34), g]))),
  plates: S(44100, ({ hit, r, mix }) => { const P = [[0, hit('box', 170, { t: 0.08, hard: 900 }), 0.7]]; for (let i = 0; i < 9; i++) P.push([Math.pow(r(), 1.5) * 0.34, steel(hit, r.r(640, 980), r.r(0.12, 0.3)), r.r(0.4, 1)]); return mix(0.8, P); }),
  bowl: S(44100, ({ hit, r, mix, pick }) => mix(0.5, bounce(r, 0.3, 3, 0.06).map(([t, g]) => [t, steel(hit, pick([1230, 1330, 1150]), 0.24), g]))),
  rice: S(32000, ({ crackle, hit, mix }) => mix(0.6, [[0, crackle(0.4, [[0, 100], [0.08, 1700], [0.4, 40]], { lo: 900, hi: 4200, ms: 1.6, pow: 3.5 }), 1], [0.04, hit('box', 260, { t: 0.05, hard: 700 }), 0.4], [0.3, steel(hit, 900, 0.1, { hard: 3500 }), 0.2]])),
  dal: S(32000, ({ bubbles, air, mix }) => mix(0.95, [[0, bubbles(0.8, [[0, 0], [0.08, 190], [0.6, 120], [0.8, 0]], { lo: 240, hi: 800, pow: 2 }), 1], [0, air(0.8, [[0, 0], [0.1, 0.4], [0.8, 0]], [[0, 900], [0.8, 600]], { q: 0.6 }), 0.2]])),
  leaf: S(32000, ({ crackle, air, hit, mix }) => mix(0.45, [[0, air(0.16, [[0, 0], [0.09, 0.7], [0.16, 0]], [[0, 700], [0.16, 2000]]), 0.5], [0.13, hit('skin', 240, { t: 0.05, hard: 1500, noise: 1.4 }), 0.8], [0.12, crackle(0.25, [[0, 900], [0.25, 50]], { lo: 1500, hi: 5200, ms: 2, pow: 3 }), 0.8]])),
  fry: S(32000, ({ crackle, bed, slow }) => { const T = 6, h = bed(T, [['hp', 3600, 0.7, 0.30], ['bp', 1500, 0.6, 0.14]]), a = crackle(T, 950, { lo: 2200, hi: 11000, ms: 1.4, pow: 5, wrap: true }), b = crackle(T, 40, { lo: 700, hi: 3000, ms: 6, pow: 2.2, wrap: true }), e = slow(h.length, 13, 0.6, 1); for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.42 * e[i] + a[i] * 0.9 + b[i] * 0.5; return h; }),
  fry_drop: S(32000, ({ crackle, air, bubbles, mix, k }) => mix(1.9, [[0, bubbles(0.2, [[0, 200], [0.2, 0]], { lo: 380, hi: 1200 }), 0.6], [0.02, air(1.8, [[0, 0], [0.05, 1], [0.4, 0.5], [1.8, 0]], [[0, 3000 + k * 300], [0.5, 5200], [1.8, 6200]], { q: 0.4 }), 0.42], [0.02, crackle(1.8, [[0, 2600], [0.4, 1500], [1.8, 120]], { lo: 1800, hi: 10000, ms: 1.8, pow: 4 }), 1]])),
  chop: S(44100, ({ hit, mix, pick }) => mix(0.22, [[0, hit('wood', pick([330, 355, 310, 342]), { t: 0.06, hard: 2600, noise: 0.5 }), 1], [0, hit('steel', 2700, { t: 0.04, hard: 9000, noise: 0.4 }), 0.22]])),
  cleaver: S(32000, ({ hit, crackle, mix, pick }) => mix(0.4, [[0, hit('wood', pick([148, 160, 139]), { t: 0.13, hard: 1500, noise: 0.8 }), 1.2], [0, hit('steel', 1350, { t: 0.10, hard: 7000, noise: 0.5 }), 0.26], [0, crackle(0.05, 1200, { lo: 500, hi: 2600, ms: 5, pow: 2 }), 0.6]])),
  wok: S(32000, ({ hit, scrape, mix, pick }) => mix(0.9, [[0, scrape(0.16, [[0, 0], [0.05, 0.8], [0.16, 0.2]], [[0, 1300], [0.16, 2400]], { grit: 0.8 }), 0.4], [0.13, steel(hit, pick([372, 402, 350]), 0.55, { hard: 5200, noise: 0.6 }), 1], [0.29, steel(hit, pick([386, 415, 362]), 0.4, { hard: 5200, noise: 0.5 }), 0.7]])),
  tongs: S(44100, ({ hit, mix, pick }) => mix(0.25, [[0, hit('steel', pick([2050, 2250, 1900]), { t: 0.07, hard: 9500, noise: 0.3 }), 1], [0.085, hit('steel', pick([2150, 2330, 1980]), { t: 0.06, hard: 9500, noise: 0.3 }), 0.7]])),
  tray: S(32000, ({ hit, scrape, mix }) => mix(0.7, [[0, scrape(0.3, [[0, 0], [0.06, 0.7], [0.27, 1], [0.3, 0]], [[0, 1200], [0.3, 2300]], { grit: 0.5 }), 0.5], [0.28, steel(hit, 460, 0.28, { noise: 0.5 }), 1], [0.35, steel(hit, 500, 0.2), 0.4]])),
  chalk: S(32000, ({ hit, scrape, r, mix, k }) => { const P = []; let t = 0; for (let i = 0; i < 3 + k; i++) { const d = r.r(0.07, 0.16); P.push([t, hit('clay', 1500, { t: 0.02, hard: 5000, noise: 0.6 }), 0.7], [t + 0.006, scrape(d, [[0, 0], [0.01, 0.8], [d, 0]], [[0, 2600], [d, 3800]], { q: 1.4, grit: 0.7, rate: 300 }), 0.6]); t += d + r.r(0.03, 0.08); } return mix(t + 0.05, P); }),
  eat: S(24000, ({ crackle, hit, r, mix }) => { const P = []; for (let i = 0; i < 4; i++) P.push([i * 0.28 + r() * 0.05, crackle(0.14, [[0, 100], [0.05, 500], [0.14, 0]], { lo: 400, hi: 2200, ms: 5, pow: 3 }), r.r(0.5, 1)], [i * 0.28 + 0.03, hit('box', 170, { t: 0.05, hard: 400 }), 0.4]); return lp(mix(1.3, P), 24000, 2400); }),
  drink: S(24000, ({ sr, r, mix, hit, k }) => { const P = []; for (let i = 0; i < 3 + k; i++) { const n = Math.ceil(0.12 * sr), x = new Float32Array(n); let ph = 0; for (let j = 0; j < n; j++) { const u = j / n; ph += TAU * (230 + 330 * u * u + r.s() * 4) / sr; x[j] = Math.sin(ph) * Math.sin(Math.PI * Math.pow(u, 0.6)) ** 2; } P.push([i * 0.36 + r() * 0.02, x, r.r(0.7, 1)], [i * 0.36 + 0.10, hit('box', 420, { t: 0.02, hard: 1500 }), 0.25]); } return mix(1.6, P); }),
  phuchka: S(44100, ({ crackle, bubbles, mix, hit }) => mix(0.55, [[0, hit('clay', 1700, { t: 0.02, hard: 8000, noise: 1 }), 0.8], [0, crackle(0.22, [[0, 2600], [0.06, 900], [0.22, 30]], { lo: 1300, hi: 7000, ms: 3, pow: 2.5 }), 1.2], [0.05, bubbles(0.22, 70, { lo: 350, hi: 900 }), 0.35], [0.26, crackle(0.2, [[0, 500], [0.2, 0]], { lo: 900, hi: 3500, ms: 4, pow: 3 }), 0.5]])),
  jhalmuri: S(32000, ({ sr, crackle, air, hit, r, mix, k }) => { const P = [], d = 0.165; for (let i = 0; i < 8; i++) P.push([i * d + r() * 0.01, crackle(d, [[0, 200], [d * 0.4, 2600], [d * 0.7, 300], [d, 0]], { lo: 1400, hi: 6500, ms: 1.8, pow: 3 }), i % 2 ? 1 : 0.7], [i * d + d * 0.35, steel(hit, 1080, 0.07, { hard: 6000 }), i % 2 ? 0.35 : 0.2]); P.push([8 * d + 0.06, steel(hit, 1150, 0.2), 0.8], [8 * d + 0.2 + k * 0.03, steel(hit, 1170, 0.2), 0.6]); return mix(8 * d + 0.55, P); }),
  roti: S(32000, ({ air, hit, mix, pick }) => mix(0.22, [[0, hit('skin', pick([210, 235, 190]), { t: 0.05, hard: 1300, noise: 1.6 }), 1], [0, air(0.05, [[0, 1], [0.05, 0]], 1500, { q: 0.5 }), 0.6], [0.02, air(0.12, [[0, 0.3], [0.12, 0]], 2600, { q: 0.6 }), 0.2]])),
};
void lp1; void add; void addw;

$7 = { KITCHEN: KITCHEN }; __reg["src/audio/dsp/fx_kitchen.js"] = $7;
}
// ---- src/audio/dsp/fx_paper.js
{
const add = $0.add; const hp1 = $0.hp1; const lp = $0.lp; const TAU = $0.TAU; const flat = $0.flat; const S = $5.S; const bar = $3.bar; const mumble = $1.mumble;
// Money, paper, shop counter and desk. Entry: S(sample rate, toolbox => buffer); k is the variant.
   

const coinHit = (hit, f, t = 0.3, v = 1) => hit('coin', f, { t, hard: 12000, noise: 0.15, spread: 0.02, twin: 0.003, v });
const rustle = (crackle, T, amt = 1, lo = 1300, hi = 8000) => crackle(T, [[0, 100], [T * 0.2, 1500 * amt], [T * 0.5, 500 * amt], [T * 0.7, 1200 * amt], [T, 0]], { lo, hi, ms: 2, pow: 3.8 });
const click = (hit, f, t = 0.012, v = 1) => hit('wood', f, { t, ms: 0.8, hard: 6500, noise: 0.7, v });

const PAPER = {
  soundbox: S(24000, ({ sr, r, k, beep, mix, speaker }) => speaker(mix(2.9, [[0, beep(0.11, 1318), 0.5], [0.12, beep(0.11, 1568), 0.5], [0.24, beep(0.2, 2093, { b: 0.12 }), 0.5], [0.55, mumble(sr, r, { syl: 11, f0: 205, rate: 6.2, size: 1.14, seed: 40 + k }), 1.1]]), { lo: 420, hi: 3400, drive: 2.4, res: 1500 })),
  coin: S(44100, ({ hit, mix, pick, r }) => { const f = pick([4300, 5100, 3700, 4700]); return mix(0.5, [[0, coinHit(hit, f, 0.3), 1], [0.052, coinHit(hit, f * 1.01, 0.22), 0.45], [0.085, coinHit(hit, f, 0.15), 0.25], [0, hit('box', 420, { t: 0.02, hard: 2000 }), 0.25]]); }),
  coins: S(44100, ({ hit, mix, r }) => { const P = []; for (let i = 0; i < 9; i++) P.push([Math.pow(r(), 1.4) * 0.38, coinHit(hit, r.r(3400, 6200), r.r(0.08, 0.26)), r.r(0.3, 1)]); return mix(0.75, P); }),
  coin_drop: S(44100, ({ hit, mix, r, k }) => { const f = k ? 4100 : 4600, P = []; let t = 0, d = 0.21, g = 1; for (let i = 0; i < 5; i++) { P.push([t, coinHit(hit, f * (1 + r.s() * 0.01), 0.28), g]); t += d; d *= 0.62; g *= 0.62; } let w = 0.05; for (let i = 0; i < 34 && t < 1.7; i++) { P.push([t, coinHit(hit, f * (1 + r.s() * 0.02), 0.09), 0.14 + 0.1 * i / 34]); t += w; w *= 0.945; } return mix(2, P); }),
  note: S(32000, ({ crackle, air, mix, k }) => { const T = 0.26 + k * 0.05; return mix(T + 0.02, [[0, rustle(crackle, T, 1.1, 2000, 9000), 1], [0, air(T, [[0, 0], [T * 0.3, 0.2], [T, 0]], [[0, 2200], [T, 4000]]), 0.4]]); }),
  notes: S(32000, ({ crackle, air, r, mix }) => { const P = []; for (let i = 0; i < 8; i++) P.push([i * 0.125 + r() * 0.012, crackle(0.07, [[0, 2600], [0.07, 100]], { lo: 2200, hi: 9000, ms: 1.6, pow: 3 }), r.r(0.6, 1)], [i * 0.125, air(0.05, [[0, 0], [0.01, 0.5], [0.05, 0]], 3600), 0.35]); return mix(1.1, P); }),
  receipt: S(32000, ({ scrape, crackle, mix }) => mix(0.45, [[0, scrape(0.13, [[0, 0], [0.02, 1], [0.12, 0.8], [0.13, 0]], [[0, 3000], [0.13, 5200]], { grit: 0.9, rate: 500 }), 1], [0.13, rustle(crackle, 0.22, 0.6), 0.7]])),
  book_shelf: S(32000, ({ scrape, hit, mix, k }) => mix(0.55, [[0, scrape(0.28 + k * 0.05, [[0, 0], [0.08, 0.7], [0.28, 0.3]], [[0, 700], [0.28, 1300]], { q: 0.6 }), 0.5], [0.28 + k * 0.05, hit('box', 150, { t: 0.09, hard: 900, noise: 0.5 }), 1]])),
  paper: S(32000, ({ crackle, k }) => rustle(crackle, 0.4 + k * 0.08, 1)),
  paper_fold: S(32000, ({ crackle, scrape, mix }) => mix(0.6, [[0, rustle(crackle, 0.24, 0.9), 0.8], [0.25, scrape(0.26, [[0, 0], [0.05, 0.9], [0.24, 0.6], [0.26, 0]], [[0, 1500], [0.26, 2600]], { grit: 0.3 }), 0.55]])),
  paper_tear: S(32000, ({ scrape, crackle, mix, k }) => { const T = 0.45 + k * 0.16; return mix(T + 0.1, [[0, scrape(T, [[0, 0], [0.02, 0.7], [T * 0.6, 1], [T, 0]], [[0, 2300], [T, 4800]], { q: 0.6, grit: 0.95, rate: 700 }), 1], [0, crackle(T, 1600, { lo: 1500, hi: 9000, ms: 1.4, pow: 3 }), 0.7]]); }),
  envelope: S(32000, ({ scrape, crackle, mix }) => mix(0.85, [[0, rustle(crackle, 0.2, 0.5), 0.6], [0.18, scrape(0.34, [[0, 0], [0.03, 0.8], [0.3, 0.7], [0.34, 0]], [[0, 1700], [0.34, 3000]], { grit: 0.9, rate: 260 }), 0.8], [0.55, rustle(crackle, 0.26, 0.9), 0.8]])),
  stamp: S(32000, ({ hit, mix, r, k }) => mix(0.55, [[0, hit('box', 260, { t: 0.04, hard: 900, noise: 0.8 }), 0.4], [0.2 + k * 0.015, hit('wood', 175 - k * 8, { t: 0.09, ms: 3, hard: 1500, noise: 1 }), 1], [0.2 + k * 0.015, hit('steel', 820, { t: 0.05, hard: 3000 }), 0.18]])),
  serve_bell: S(44100, ({ hit, mix, k }) => mix(1.5, [[0, hit('bell', 2130 - k * 90, { t: 1.3, hard: 9000, noise: 0.15, twin: 0.0015 }), 1], [0, hit('wood', 900, { t: 0.02 }), 0.25]])),
  scissors: S(44100, ({ scrape, hit, mix, k }) => mix(0.2, [[0, scrape(0.085 + k * 0.008, [[0, 0], [0.015, 0.7], [0.075, 1], [0.085, 0]], [[0, 3200], [0.085, 7200]], { q: 0.9, grit: 0.5, rate: 300 }), 0.8], [0.078 + k * 0.008, hit('steel', 2900 + k * 130, { t: 0.05, hard: 10000, noise: 0.4 }), 0.7]])),
  cut_cloth: S(44100, ({ sr, scrape, hit, r, mix }) => { const x = scrape(1.0, [[0, 0], [0.05, 1], [0.92, 1], [1, 0]], [[0, 2000], [1, 3300]], { q: 0.5, grit: 0.7, rate: 260 }); for (let i = 0; i < x.length; i++) x[i] *= 0.6 + 0.4 * Math.sin(TAU * 9 * i / sr); return mix(1.15, [[0, x, 1], [0.99, hit('steel', 2700, { t: 0.06, hard: 9000, noise: 0.4 }), 0.6]]); }),
  tape: S(32000, ({ sr, r, crackle, scrape, mix, k }) => { const T = 0.55 + k * 0.2, x = crackle(T, [[0, 900], [0.1, 2600], [T, 3400]], { lo: 900, hi: 6000, ms: 1.2, pow: 1.6 }); for (let i = 0; i < x.length; i++) x[i] *= Math.min(1, i / 600) * (0.6 + 0.4 * Math.sin(TAU * (150 + 60 * i / x.length) * i / sr)); return mix(T + 0.3, [[0, x, 1], [T + 0.08, scrape(0.05, [[0, 0], [0.004, 1], [0.05, 0]], [[0, 3000], [0.05, 6000]], { grit: 0.9 }), 1.2]]); }),
  measure: S(32000, ({ scrape, hit, mix }) => mix(0.95, [[0, scrape(0.4, [[0, 0], [0.08, 0.5], [0.38, 0.7], [0.4, 0]], [[0, 1900], [0.4, 3200]], { grit: 0.6, rate: 60 }), 0.6], [0.55, scrape(0.2, [[0, 0], [0.03, 1], [0.2, 0.8]], [[0, 2400], [0.2, 5200]], { grit: 0.7, rate: 90 }), 0.8], [0.745, hit('steel', 1250, { t: 0.05, hard: 6000, noise: 0.8 }), 1]])),
  cloth: S(32000, ({ sr, r, air, mix, k }) => { const P = []; [0, 0.16, 0.29, 0.42].forEach((t, i) => P.push([t, air(0.2, [[0, 0], [0.035, 1], [0.2, 0]], [[0, 380 + k * 60], [0.04, 900], [0.2, 350]], { q: 0.5 }), 0.9 - i * 0.2], [t, air(0.12, [[0, 0], [0.02, 0.4], [0.12, 0]], 2600, { q: 0.5 }), 0.5 - i * 0.1])); return mix(0.75, P); }),
  cloth_fold: S(32000, ({ air, hit, mix, k }) => mix(0.65, [[0, air(0.24, [[0, 0], [0.09, 0.6], [0.24, 0]], [[0, 700], [0.24, 1500]], { q: 0.5 }), 0.6], [0.3, hit('box', 150 + k * 12, { t: 0.05, hard: 500, noise: 1 }), 0.8], [0.44, hit('box', 165 + k * 12, { t: 0.05, hard: 500, noise: 1 }), 0.55]])),
  hanger: S(44100, ({ scrape, hit, mix }) => mix(0.5, [[0, scrape(0.2, [[0, 0], [0.04, 0.6], [0.2, 0.3]], [[0, 3500], [0.2, 5200]], { q: 2, grit: 0.4 }), 0.4], [0.19, hit('steel', 1650, { t: 0.14, hard: 8000 }), 0.8]])),
  box_fold: S(32000, ({ creak, hit, mix }) => mix(0.65, [[0, creak(0.16, [[0, 60], [0.16, 170]], { body: [[520, 1, 0.02], [1300, 0.6, 0.012]] }), 3], [0.19, hit('box', 300, { t: 0.04, hard: 1500, noise: 0.8 }), 0.8], [0.34, creak(0.12, [[0, 90], [0.12, 200]], { body: [[620, 1, 0.02], [1500, 0.6, 0.012]] }), 2.6], [0.47, hit('box', 270, { t: 0.05, hard: 1300, noise: 0.8 }), 1]])),
  thread: S(32000, ({ sr, air, hit, mix }) => { const x = air(0.6, [[0, 0], [0.1, 0.6], [0.55, 0.9], [0.6, 0]], [[0, 1800], [0.6, 3200]], { q: 2 }); for (let i = 0; i < x.length; i++) x[i] *= 0.5 + 0.5 * Math.abs(Math.sin(Math.PI * 11 * i / sr)); return mix(0.75, [[0, x, 0.7], [0.62, hit('wood', 1900, { t: 0.012, hard: 7000, noise: 1 }), 1]]); }),
  wrap: S(32000, ({ crackle, air, mix, k }) => mix(1.1, [[0, rustle(crackle, 0.45, 1.3, 800, 5500), 1], [0.42, rustle(crackle, 0.6, 1.1, 800, 5500), 0.9], [0.1, air(0.8, [[0, 0], [0.2, 0.3], [0.8, 0]], 1400), 0.3]])),
  book_thud: S(32000, ({ hit, air, crackle, mix, pick }) => mix(0.4, [[0, hit('box', pick([98, 112, 88]), { t: 0.13, ms: 5, hard: 700, noise: 0.8 }), 1], [0, air(0.09, [[0, 0.8], [0.09, 0]], 600, { q: 0.4 }), 0.5], [0.02, crackle(0.12, [[0, 600], [0.12, 0]], { pow: 4 }), 0.4]])),
  ladder: S(32000, ({ creak, hit, mix }) => mix(0.9, [[0, creak(0.34, [[0, 34], [0.2, 60], [0.34, 26]]), 3], [0.36, hit('wood', 240, { t: 0.05, hard: 1400 }), 0.6], [0.5, creak(0.28, [[0, 48], [0.28, 80]]), 2.2]])),
  scale: S(24000, ({ beep, hit, mix }) => mix(0.5, [[0, hit('box', 240, { t: 0.05, hard: 900 }), 0.7], [0.22, beep(0.09, 2000, { amps: [1, 0, 0.15] }), 0.35]])),
  register: S(44100, ({ hit, scrape, mix, r }) => { const P = [[0, hit('steel', 1500, { t: 0.03, hard: 8000, noise: 0.8 }), 0.7], [0.01, hit('bell', 2650, { t: 0.55, hard: 10000, twin: 0.002, noise: 0 }), 0.3], [0.04, scrape(0.2, [[0, 0], [0.05, 0.7], [0.2, 0.4]], [[0, 700], [0.2, 1300]], { grit: 0.4 }), 0.6], [0.24, hit('box', 140, { t: 0.09, hard: 900, noise: 0.6 }), 1]]; for (let i = 0; i < 6; i++) P.push([0.24 + r() * 0.12, coinHit(hit, r.r(3500, 6000), 0.08), r.r(0.1, 0.35)]); return mix(0.9, P); }),
  key: S(44100, ({ hit, mix, r, k }) => { const f = 1700 + k * 120, up = r.r(0.06, 0.085); return mix(0.14, [[0, click(hit, f, 0.012), 1], [0.001, hit('box', 330 + k * 14, { t: 0.02, hard: 1800 }), 0.55], [up, click(hit, f * 1.35, 0.008), 0.35]]); }),
  key_space: S(44100, ({ hit, mix, k }) => mix(0.18, [[0, click(hit, 1150 + k * 60, 0.016), 1], [0.001, hit('box', 230, { t: 0.03, hard: 1300 }), 0.9], [0.09, click(hit, 1500, 0.01), 0.4]])),
  key_enter: S(44100, ({ hit, mix, k }) => mix(0.18, [[0, click(hit, 1350 + k * 70, 0.016), 1], [0.001, hit('box', 260, { t: 0.03, hard: 1500 }), 0.8], [0.085, click(hit, 1750, 0.01), 0.4]])),
  keys: S(44100, ({ hit, mix, r }) => { const P = []; let t = 0; for (let i = 0; i < 8; i++) { const f = r.r(1650, 2350); P.push([t, click(hit, f, 0.012), r.r(0.6, 1)], [t, hit('box', r.r(300, 390), { t: 0.02, hard: 1800 }), 0.5], [t + 0.07, click(hit, f * 1.35, 0.008), 0.3]); t += r.r(0.07, 0.17); } return mix(t + 0.12, P); }),
  mouse: S(44100, ({ hit, mix, k }) => mix(0.13, [[0, click(hit, 2700 + k * 150, 0.009), 1], [0.07, click(hit, 3300 + k * 150, 0.007), 0.6]])),
  printer: S(32000, ({ sr, r, air, hit, mix, scrape, k }) => { const T = 2.7, P = [[0, hit('box', 400, { t: 0.03, hard: 2000, noise: 0.7 }), 0.8], [0.06, scrape(0.3, [[0, 0], [0.05, 0.5], [0.3, 0.1]], [[0, 900], [0.3, 1500]]), 0.6]]; for (let i = 0; i < 5; i++) { const d = 0.36, x = air(d, [[0, 0], [0.04, 1], [d - 0.05, 1], [d, 0]], i % 2 ? [[0, 2300], [d, 1700]] : [[0, 1700], [d, 2300]], { q: 1.2 }); for (let j = 0; j < x.length; j++) x[j] = x[j] * 0.7 + 0.13 * Math.sin(TAU * (i % 2 ? 560 : 610) * j / sr) * Math.min(1, j / 900, (x.length - j) / 900); P.push([0.35 + i * 0.41, x, 0.5], [0.35 + i * 0.41 + d, hit('box', 520, { t: 0.02, hard: 2500 }), 0.3]); } P.push([T - 0.3, scrape(0.28, [[0, 0], [0.04, 0.8], [0.28, 0]], [[0, 1800], [0.28, 3400]]), 0.6]); void k; return mix(T, P); }),
  copier: S(32000, ({ sr, air, hit, scrape, mix }) => { const T = 2.9, hum = air(T, [[0, 0], [0.1, 0.6], [T - 0.4, 0.6], [T, 0]], 340, { q: 0.6, src: 'pink' }); for (let i = 0; i < hum.length; i++) { const t = i / sr; hum[i] = hum[i] * 0.8 + 0.10 * Math.sin(TAU * 100 * t) * Math.min(1, t / 0.2, (T - t) / 0.4); } return mix(T, [[0, hum, 1], [0.1, scrape(1.1, [[0, 0], [0.1, 0.5], [1, 0.5], [1.1, 0]], [[0, 900], [1.1, 1700]], { q: 2, grit: 0.2 }), 0.7], [1.25, hit('box', 260, { t: 0.05, hard: 1500, noise: 0.8 }), 0.8], [1.4, scrape(0.5, [[0, 0], [0.08, 0.6], [0.45, 0.6], [0.5, 0]], [[0, 1700], [0.5, 1000]], { q: 2, grit: 0.2 }), 0.6], [1.95, scrape(0.3, [[0, 0], [0.04, 0.9], [0.3, 0]], [[0, 2000], [0.3, 3800]]), 0.7], [2.3, hit('box', 330, { t: 0.04, hard: 1700, noise: 0.8 }), 0.5]]); }),
  staple: S(32000, ({ hit, mix, k }) => mix(0.22, [[0, hit('steel', 900 + k * 60, { t: 0.03, hard: 4000, noise: 0.8 }), 0.6], [0.05, hit('steel', 620, { t: 0.05, hard: 5000, noise: 1 }), 1], [0.05, hit('box', 190, { t: 0.05, hard: 1000 }), 0.7], [0.14, hit('steel', 1300, { t: 0.03, hard: 5000 }), 0.3]])),
  punch: S(32000, ({ hit, crackle, creak, mix }) => mix(0.5, [[0, creak(0.12, [[0, 70], [0.12, 150]]), 2.4], [0.11, hit('steel', 520, { t: 0.06, hard: 4500, noise: 1.2 }), 1], [0.11, crackle(0.05, 1500, { lo: 900, hi: 5000, ms: 3, pow: 2 }), 0.8], [0.3, hit('steel', 700, { t: 0.05, hard: 4000 }), 0.4]])),
  file: S(32000, ({ hit, air, crackle, mix }) => mix(0.5, [[0, air(0.12, [[0, 0], [0.09, 0.5], [0.12, 0]], [[0, 900], [0.12, 1800]]), 0.5], [0.11, hit('box', 170, { t: 0.07, hard: 1100, noise: 1 }), 1], [0.11, hit('steel', 480, { t: 0.12, hard: 2500 }), 0.2], [0.12, crackle(0.2, [[0, 1200], [0.2, 0]], { pow: 3.5 }), 0.6]])),
  drawer: S(32000, ({ scrape, hit, mix, r }) => { const P = [[0, scrape(0.42, [[0, 0], [0.08, 0.6], [0.38, 0.9], [0.42, 0.2]], [[0, 500], [0.42, 1100]], { q: 0.5, grit: 0.7, rate: 70 }), 0.8]]; for (let i = 0; i < 9; i++) P.push([i * 0.045, hit('steel', 700, { t: 0.03, hard: 3000 }), 0.12 + r() * 0.12]); P.push([0.42, hit('steel', 260, { t: 0.22, hard: 2600, noise: 0.8 }), 1], [0.42, hit('box', 110, { t: 0.1, hard: 700 }), 0.8]); return mix(0.85, P); }),
  desk_bell: S(44100, ({ hit, mix, k }) => mix(1.7, [[0, hit('bell', 1880 - k * 60, { t: 1.5, hard: 9500, noise: 0.15, twin: 0.0018 }), 1], [0.11, hit('bell', 1880 - k * 60, { t: 1.3, hard: 9500, noise: 0.1, twin: 0.0018 }), 0.6]])),
  typewriter: S(44100, ({ hit, mix, pick, r }) => mix(0.2, [[0, hit('steel', 2100, { t: 0.015, hard: 6000 }), 0.2], [0.021, hit('steel', pick([1500, 1620, 1430, 1700, 1560]), { t: 0.045, hard: 9000, noise: 1.3 }), 0.9], [0.021, hit('wood', pick([250, 262, 240, 270, 255]), { t: 0.05, hard: 1800 }), 0.9], [0.075 + r() * 0.012, hit('steel', 2300, { t: 0.02, hard: 7000, noise: 0.5 }), 0.35]])),
  type_bell: S(44100, ({ hit, k }) => hit('bell', 2620 + k * 80, { t: 1.0, hard: 11000, noise: 0.12, twin: 0.002 })),
  type_return: S(44100, ({ hit, scrape, mix, r }) => { const P = [[0, hit('steel', 900, { t: 0.04, hard: 5000, noise: 0.6 }), 0.7]]; let t = 0.06; for (let i = 0; i < 30; i++) { P.push([t, hit('steel', 1900 + r() * 200, { t: 0.014, hard: 8000, noise: 0.6 }), 0.3 + 0.2 * Math.sin(i / 30 * Math.PI)]); t += 0.015 + 0.004 * Math.cos(i / 30 * Math.PI); } P.push([0.05, scrape(0.5, [[0, 0], [0.1, 0.4], [0.5, 0.3]], [[0, 800], [0.5, 1500]]), 0.4], [t, hit('steel', 560, { t: 0.09, hard: 4500, noise: 1 }), 1], [t, hit('box', 160, { t: 0.08, hard: 900 }), 0.8]); return mix(t + 0.25, P); }),
  pen: S(32000, ({ scrape, r, mix }) => { const P = []; let t = 0; for (let i = 0; i < 6; i++) { const d = r.r(0.04, 0.1); P.push([t, scrape(d, [[0, 0], [0.01, 0.8], [d, 0]], [[0, r.r(2200, 3200)], [d, r.r(2600, 4200)]], { q: 1.3, grit: 0.35 }), r.r(0.5, 1)]); t += d + r.r(0.012, 0.05); } return mix(t + 0.05, P); }),
  pills: S(44100, ({ crackle, hit, mix, k }) => mix(0.5, [[0, crackle(0.2, 700, { lo: 2500, hi: 10000, ms: 3, pow: 3 }), 0.9], [0.22, hit('wood', 1500, { t: 0.015, hard: 8000, noise: 1.2 }), 1], [0.34 + k * 0.02, hit('wood', 2100, { t: 0.02, hard: 6000 }), 0.4]])),
  sand: S(32000, ({ scrape, mix, k }) => mix(0.5, [[0, scrape(0.21, [[0, 0], [0.07, 1], [0.21, 0]], [[0, 2200 + k * 200], [0.21, 3400]], { q: 0.5, grit: 0.35 }), 1], [0.24, scrape(0.21, [[0, 0], [0.07, 0.85], [0.21, 0]], [[0, 3300], [0.21, 2100]], { q: 0.5, grit: 0.35 }), 1]])),
  cutter: S(32000, ({ scrape, hit, mix }) => mix(0.7, [[0, scrape(0.34, [[0, 0], [0.05, 0.5], [0.32, 1], [0.34, 0]], [[0, 1900], [0.34, 4300]], { grit: 0.5 }), 0.9], [0.33, hit('steel', 700, { t: 0.13, hard: 6000, noise: 1 }), 1], [0.33, hit('box', 130, { t: 0.08, hard: 800 }), 0.8]])),
};
void add; void hp1; void lp; void flat; void bar;

$8 = { PAPER: PAPER }; __reg["src/audio/dsp/fx_paper.js"] = $8;
}
// ---- src/audio/dsp/fx_tools.js
{
const TAU = $0.TAU; const add = $0.add; const filt = $0.filt; const lp1 = $0.lp1; const S = $5.S; const addw = $5.addw; const around = $5.around;
// Idol workshop, pandal, market porters, cleaning, shutters and machines. Entry: S(sample rate, toolbox => buffer); k is the variant.
 

const tube = (hit, f, t = 0.07, o = {}) => hit([[1, 1, 1], [2.02, 0.5, 0.7], [3.1, 0.35, 0.5], [4.6, 0.18, 0.35]], f, { t, hard: 3200, noise: 0.35, ...o }); // hollow bamboo
const thump = (hit, f, t = 0.12, hard = 420) => hit('box', f, { t, ms: 6, hard, noise: 0.7 });
// slats of a steel shutter running through the guide: pts = slats a second over time
const slats = ({ r, hit, sheet }, T, rate, lvl) => { const P = [], set = sheet(170, 4200, 16, 0.35); let t = 0, i = 0; while (t < T) { const u = t / T, v = rate[0] + (rate[1] - rate[0]) * u; P.push([t, hit(set, 170 * (1 + r.s() * 0.03), { t: 0.09, hard: 5200, noise: 0.5 }), (lvl[0] + (lvl[1] - lvl[0]) * u) * r.r(0.55, 1) * (i % 2 ? 0.8 : 1)]); t += (1 / v) * r.r(0.85, 1.15); i++; } return P; };

const TOOLS = {
  shutter_up: S(32000, (q) => { const { hit, scrape, squeak, mix, sheet } = q, T = 1.75; return mix(2.5, [[0, hit('steel', 420, { t: 0.12, hard: 4000, noise: 0.8 }), 0.6], ...slats(q, T, [13, 30], [0.5, 0.8]).map(([t, x, g]) => [t + 0.12, x, g]), [0.1, scrape(T, [[0, 0], [0.2, 0.5], [T, 0.8]], [[0, 300], [T, 700]], { q: 0.4, grit: 0.7, rate: 50 }), 0.9], [0.2, squeak(0.7, [[0, 1100], [0.7, 1700]], [[0, 0], [0.2, 0.05], [0.7, 0]], { shake: 0.05 }), 0.5], [T + 0.14, hit(sheet(120, 3600, 22, 0.4), 120, { t: 0.55, hard: 3500, noise: 1 }), 1.5], [T + 0.14, thump(hit, 82, 0.2), 1.1]]); }),
  shutter_down: S(32000, (q) => { const { hit, scrape, mix, sheet } = q, T = 1.2; return mix(2.3, [...slats(q, T, [16, 36], [0.5, 1]), [0, scrape(T, [[0, 0], [0.15, 0.5], [T, 1]], [[0, 350], [T, 800]], { q: 0.4, grit: 0.7, rate: 50 }), 0.9], [T, hit(sheet(95, 3800, 26, 0.35), 95, { t: 0.8, hard: 3600, noise: 1.3 }), 1.8], [T, thump(hit, 66, 0.24), 1.6], [T + 0.16, hit(sheet(130, 3000, 14, 0.4), 130, { t: 0.3, hard: 3000 }), 0.45], [T + 0.5, hit('steel', 1150, { t: 0.08, hard: 7000, noise: 0.5 }), 0.4]]); }),
  brush: S(32000, ({ scrape, pick, r }) => { const T = pick([0.2, 0.26, 0.17, 0.3, 0.23]); return scrape(T, [[0, 0], [T * 0.35, 1], [T, 0]], [[0, r.r(1700, 2300)], [T, r.r(2600, 3900)]], { q: 0.6, grit: 0.25, rate: 120 }); }),
  brush_wet: S(32000, ({ scrape, bubbles, mix, pick, r }) => { const T = pick([0.22, 0.28, 0.19, 0.32, 0.25]); return mix(T + 0.05, [[0, scrape(T, [[0, 0], [T * 0.3, 1], [T, 0]], [[0, r.r(800, 1200)], [T, r.r(1300, 2000)]], { q: 0.6, grit: 0.3, rate: 80 }), 1], [0, bubbles(T, 60, { lo: 500, hi: 2200 }), 0.25]]); }),
  brush_dip: S(32000, ({ hit, bubbles, r, mix }) => { const P = [[0, bubbles(0.8, [[0, 60], [0.1, 160], [0.7, 60], [0.8, 0]], { lo: 500, hi: 2000 }), 0.8]]; for (let i = 0; i < 5; i++) P.push([0.08 + i * 0.13 + r() * 0.03, hit('clay', r.r(620, 820), { t: 0.05, hard: 2600 }), r.r(0.4, 0.9)]); return mix(0.95, P); }),
  clay: S(24000, ({ bubbles, air, mix, k }) => mix(0.75, [[0, air(0.34, [[0, 0], [0.12, 1], [0.34, 0]], [[0, 260], [0.2, 620], [0.34, 300]], { q: 0.8, src: 'pink' }), 1], [0.06, bubbles(0.3, 90, { lo: 130 + k * 15, hi: 620, pow: 2, xi: 0.4 }), 1.4], [0.4, air(0.28, [[0, 0], [0.1, 0.7], [0.28, 0]], [[0, 300], [0.28, 520]], { q: 0.8, src: 'pink' }), 1], [0.44, bubbles(0.2, 80, { lo: 160, hi: 700, xi: 0.4 }), 1]])),
  clay_slap: S(32000, ({ hit, air, bubbles, mix, k }) => mix(0.4, [[0, hit('skin', 150 - k * 12, { t: 0.09, ms: 4, hard: 700, noise: 1.6 }), 1], [0, air(0.07, [[0, 1], [0.07, 0]], 1300, { q: 0.4 }), 0.7], [0.03, bubbles(0.14, 120, { lo: 250, hi: 900 }), 0.5]])),
  straw: S(32000, ({ crackle, creak, mix }) => mix(0.85, [[0, crackle(0.4, [[0, 200], [0.1, 1500], [0.4, 200]], { lo: 900, hi: 5200, ms: 3, pow: 3 }), 1], [0.38, creak(0.3, [[0, 55], [0.3, 130]], { body: [[700, 1, 0.012], [1700, 0.7, 0.008]] }), 2.5], [0.4, crackle(0.4, [[0, 900], [0.4, 0]], { lo: 1000, hi: 5200, ms: 3 }), 0.7]])),
  saw: S(32000, ({ sr, scrape, hit, mix, k }) => { const T = 0.36 + k * 0.04, x = scrape(T, [[0, 0], [0.06, 0.8], [T * 0.7, 1], [T, 0]], [[0, k % 2 ? 2300 : 1300], [T, k % 2 ? 1400 : 2500]], { q: 0.7, grit: 0.5, rate: 200 }); for (let i = 0; i < x.length; i++) { const u = i / x.length; x[i] *= 0.45 + 0.55 * Math.max(0, Math.sin(TAU * (60 + 130 * Math.sin(Math.PI * u)) * i / sr)); } filt(x, sr, 'pk', 420, 2, 8); return mix(T + 0.06, [[0, x, 1], [T - 0.02, hit('wood', 260, { t: 0.04, hard: 900 }), 0.2]]); }),
  hammer: S(44100, ({ hit, mix, pick, k }) => mix(0.35, [[0, hit('steel', pick([1900, 2100, 2300, 2600]), { t: 0.10, hard: 9500, noise: 0.5 }), 0.6], [0, hit('wood', 250 + k * 14, { t: 0.09, ms: 2, hard: 1700, noise: 0.8 }), 1], [0, thump(hit, 92, 0.1), 0.6]])),
  mallet: S(32000, ({ hit, mix, pick }) => mix(0.35, [[0, tube(hit, pick([372, 410, 345, 455]), 0.11, { hard: 2300 }), 1], [0, thump(hit, 105, 0.12, 600), 1], [0.004, tube(hit, pick([610, 660, 580, 720]), 0.05), 0.35]])),
  bamboo: S(32000, ({ hit, mix, r, pick }) => { const f = pick([420, 495, 365]); return mix(0.55, [[0, tube(hit, f, 0.10), 1], [0.09 + r() * 0.03, tube(hit, f * 1.27, 0.09), 0.6], [0.2 + r() * 0.05, tube(hit, f * 0.9, 0.09), 0.4], [0.31 + r() * 0.05, tube(hit, f * 1.13, 0.07), 0.22]]); }),
  rope: S(32000, ({ creak, crackle, mix }) => mix(0.7, [[0, creak(0.55, [[0, 30], [0.3, 95], [0.55, 150]], { body: [[380, 1, 0.02], [900, 0.8, 0.012], [2100, 0.4, 0.006]], g: [[0, 0.3], [0.4, 1], [0.55, 0.4]] }), 3], [0, crackle(0.55, 500, { lo: 900, hi: 4500, ms: 2, pow: 4 }), 0.6]])),
  drill: S(32000, ({ sr, r, air, hit, mix, k }) => { const T = 1.15 + k * 0.3, n = Math.ceil(T * sr), x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, up = Math.min(1, t / 0.12), dn = Math.min(1, (T - t) / 0.22), load = t > 0.28 && t < T - 0.3 ? 0.78 : 1, f = 205 * up * Math.max(0.2, dn) * load * (1 + 0.01 * Math.sin(TAU * 9 * t)); ph += f / sr; const p = ph % 1; x[i] = (2 * p - 1) * 0.45 * Math.min(1, dn * 1.2) + 0.25 * Math.sin(TAU * ph * 7.02) + 0.14 * Math.sin(TAU * ph * 13.9) + (load < 1 ? r.s() * 0.35 * (0.5 + 0.5 * Math.sin(TAU * ph * 2)) : r.s() * 0.05); } filt(x, sr, 'pk', 1700, 1, 7); return mix(T + 0.1, [[0, x, 1], [0, hit('wood', 1400, { t: 0.02 }), 0.4], [0.28, air(T - 0.55, [[0, 0], [0.05, 0.6], [T - 0.55, 0.3]], 3300, { q: 0.6 }), 0.7]]); }),
  roller: S(24000, ({ sr, scrape, crackle, mix }) => { const x = scrape(0.7, [[0, 0], [0.12, 1], [0.6, 0.8], [0.7, 0]], [[0, 700], [0.7, 1200]], { q: 0.4, grit: 0.3 }); for (let i = 0; i < x.length; i++) x[i] *= 0.7 + 0.3 * Math.sin(TAU * 8.5 * i / sr); return mix(0.75, [[0, x, 1], [0, crackle(0.7, 900, { lo: 1200, hi: 4200, ms: 1.5, pow: 3 }), 0.8]]); }),
  staple_gun: S(44100, ({ hit, mix, k }) => mix(0.3, [[0, hit('steel', 760 + k * 40, { t: 0.05, hard: 8000, noise: 1.6 }), 1], [0, hit('wood', 215, { t: 0.06, hard: 1500, noise: 1 }), 0.9], [0.028, hit('steel', 1450, { t: 0.09, hard: 6000, noise: 0.4 }), 0.35]])),
  bulb: S(44100, ({ sr, hit, crackle, mix, r }) => { const n = Math.ceil(0.6 * sr), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr; x[i] = Math.sign(Math.sin(TAU * 100 * t)) * 0.04 * Math.exp(-t * 5); } const P = [[0, hit('wood', 1500, { t: 0.02, hard: 6000 }), 0.8], [0.05, x, 1], [0.05, crackle(0.06, 900, { lo: 3000, hi: 12000, ms: 1, pow: 2 }), 0.6]]; for (let i = 0; i < 6; i++) P.push([0.12 + r() * 0.4, hit('glass', r.r(3600, 5600), { t: 0.06, hard: 10000 }), r.r(0.06, 0.2)]); return mix(0.75, P); }),
  lift: S(24000, ({ air, hit, mix, k }) => mix(0.45, [[0, air(0.26, [[0, 0], [0.1, 1], [0.26, 0]], [[0, 500], [0.26, 1000]], { q: 0.5 }), 0.7], [0.03, hit('box', 140 + k * 20, { t: 0.05, hard: 500 }), 0.5]])),
  put_down: S(32000, ({ hit, crackle, mix, pick }) => mix(0.3, [[0, thump(hit, pick([88, 98, 80]), 0.14, 600), 1.1], [0, hit('wood', 330, { t: 0.04, hard: 1600 }), 0.4], [0.03, hit('box', 120, { t: 0.08, hard: 600 }), 0.4], [0, crackle(0.08, 500, { lo: 700, hi: 3000 }), 0.3]])),
  heavy_down: S(32000, ({ hit, air, crackle, mix }) => mix(0.7, [[0, thump(hit, 52, 0.3, 260), 1.6], [0, hit('box', 118, { t: 0.14, ms: 8, hard: 700, noise: 1.2 }), 0.8], [0.01, air(0.25, [[0, 0.8], [0.25, 0]], [[0, 700], [0.25, 260]], { q: 0.5 }), 0.8], [0.05, crackle(0.4, [[0, 500], [0.4, 0]], { lo: 800, hi: 4000 }), 0.35]])),
  sack: S(24000, ({ crackle, air, hit, mix, k }) => mix(0.75, [[0, crackle(0.4, [[0, 100], [0.12, 1600], [0.4, 100]], { lo: 500, hi: 3200, ms: 3, pow: 3 }), 1], [0, air(0.4, [[0, 0], [0.15, 0.7], [0.4, 0]], 600, { q: 0.5 }), 0.6], [0.4 + k * 0.05, thump(hit, 76, 0.13, 380), 1.1]])),
  cart: S(24000, ({ sr, r, bed, slow, hit }) => { const T = 6, x = bed(T, [['lp', 150, 0.7, 1.6], ['bp', 420, 0.6, 0.25]], 'pink'), e = slow(x.length, 16, 0.5, 1); for (let i = 0; i < x.length; i++) x[i] *= e[i]; for (let t = 0; t < T; t += r.r(0.05, 0.22)) addw(x, hit(r() < 0.7 ? 'wood' : 'box', r.r(120, 420), { t: r.r(0.03, 0.09), hard: 1300, noise: 0.5 }), t * sr, r.r(0.08, 0.4)); for (let i = 0; i < 4; i++) addw(x, hit('steel', r.r(700, 1300), { t: 0.12, hard: 4000 }), r() * T * sr, 0.09); return x; }),
  trolley: S(32000, ({ sr, r, bed, hit }) => { const T = 5, x = bed(T, [['bp', 420, 0.5, 0.6], ['bp', 1900, 0.5, 0.35], ['hp', 4000, 0.7, 0.08]]), n = x.length, k = 24 * T; for (let i = 0; i < n; i++) x[i] *= 0.62 + 0.38 * Math.sin(TAU * k * i / n) * Math.sin(TAU * 7 * i / n); for (let i = 0; i < 70; i++) addw(x, hit('steel', r.r(900, 2600), { t: 0.05, hard: 6000, noise: 0.5 }), r() * n, r.r(0.03, 0.2)); for (let i = 0; i < 9; i++) { const t = i * T / 9; addw(x, thump(hit, 120, 0.06, 900), t * sr, 0.35); addw(x, thump(hit, 128, 0.06, 900), (t + 0.05) * sr, 0.25); } return x; }),
  mop: S(32000, ({ scrape, bubbles, mix, k }) => mix(0.62, [[0, scrape(0.5, [[0, 0], [0.15, 1], [0.4, 0.8], [0.5, 0]], k % 2 ? [[0, 1500], [0.5, 800]] : [[0, 800], [0.5, 1500]], { q: 0.5, grit: 0.3, rate: 60 }), 1], [0.05, bubbles(0.45, 110, { lo: 400, hi: 1900 }), 0.35]])),
  bucket: S(32000, ({ hit, sheet, mix, r }) => mix(0.8, [[0, hit(sheet(290, 4200, 12, 0.5), 290, { t: 0.5, hard: 3600, noise: 0.5 }), 1], [0, thump(hit, 120, 0.08), 0.5], [0.13 + r() * 0.05, hit('steel', 1250, { t: 0.10, hard: 6000 }), 0.4], [0.22, hit('steel', 1270, { t: 0.09, hard: 6000 }), 0.25]])),
  sweep: S(32000, ({ scrape, crackle, mix, pick }) => { const T = pick([0.4, 0.46, 0.36, 0.5, 0.42]); return mix(T + 0.05, [[0, scrape(T, [[0, 0], [T * 0.25, 0.9], [T * 0.7, 0.7], [T, 0]], [[0, 2100], [T * 0.5, 3600], [T, 2700]], { q: 0.5, grit: 0.7, rate: 240 }), 0.8], [0, crackle(T, [[0, 300], [T * 0.3, 2600], [T, 200]], { lo: 1800, hi: 7500, ms: 1.6, pow: 3 }), 0.9]]); }),
  wipe: S(24000, ({ air, mix, k }) => mix(0.6, [[0, air(0.27, [[0, 0], [0.1, 1], [0.27, 0]], [[0, 900], [0.27, 1700]], { q: 0.6 }), 1], [0.29, air(0.27, [[0, 0], [0.1, 0.9], [0.27, 0]], [[0, 1700 + k * 150], [0.27, 900]], { q: 0.6 }), 1]])),
  bin: S(32000, ({ crackle, hit, bubbles, r, mix }) => { const P = [[0, crackle(0.7, [[0, 300], [0.15, 1700], [0.7, 50]], { lo: 500, hi: 4200, ms: 4, pow: 3 }), 1.1], [0.6, thump(hit, 130, 0.1), 1], [0.66, hit('box', 240, { t: 0.1, hard: 1600, noise: 0.6 }), 0.7]]; for (let i = 0; i < 6; i++) P.push([r() * 0.55, hit(r() < 0.5 ? 'clay' : 'box', r.r(300, 1400), { t: 0.05, hard: 3200 }), r.r(0.2, 0.6)]); void bubbles; return mix(0.95, P); }),
  spray: S(44100, ({ air, hit, mix }) => mix(0.5, [[0, hit('box', 900, { t: 0.02, hard: 4000 }), 0.4], [0.015, air(0.13, [[0, 0], [0.012, 1], [0.13, 0]], 6200, { q: 0.4 }), 0.8], [0.24, hit('box', 940, { t: 0.02, hard: 4000 }), 0.35], [0.255, air(0.13, [[0, 0], [0.012, 0.9], [0.13, 0]], 6000, { q: 0.4 }), 0.8]])),
  splash: S(32000, ({ air, bubbles, crackle, mix, k }) => mix(1.2, [[0, air(0.45, [[0, 0], [0.03, 1], [0.14, 0.6], [0.45, 0]], [[0, 700 + k * 120], [0.06, 1900], [0.45, 1100]], { q: 0.35 }), 0.9], [0.02, bubbles(0.8, [[0, 500], [0.2, 260], [0.8, 20]], { lo: 330, hi: 2600, pow: 2.2 }), 0.9], [0.1, crackle(1.0, [[0, 900], [0.3, 400], [1, 10]], { lo: 1400, hi: 6500, ms: 1.5, pow: 3 }), 0.6]])),
  flash: S(44100, ({ sr, hit, air, mix }) => { const n = Math.ceil(1.3 * sr), x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += (1800 + 7800 * Math.sqrt(u)) / sr; x[i] = Math.sin(TAU * ph) * 0.05 * Math.min(1, u * 8) * (1 - u) ** 0.7; } return mix(1.45, [[0, hit('box', 480, { t: 0.03, hard: 5000, noise: 2 }), 1], [0, air(0.05, [[0, 1], [0.05, 0]], 2600, { q: 0.4 }), 0.7], [0.09, x, 0.8], [1.36, hit('wood', 2600, { t: 0.015, hard: 8000 }), 0.25]]); }),
  sewing: S(32000, ({ sr, r, hit, bed }) => { const T = 4, k = 13 * T, x = bed(T, [['bp', 260, 0.7, 0.30], ['bp', 1700, 0.7, 0.05]]), n = x.length; for (let i = 0; i < n; i++) x[i] *= 0.7 + 0.3 * Math.sin(TAU * k * i / n); for (let i = 0; i < k; i++) { const t = i / k * n; addw(x, hit('steel', 930 + r.s() * 20, { t: 0.03, hard: 5200, noise: 0.8 }), t, 0.42 * r.r(0.85, 1.1)); addw(x, hit('box', 190, { t: 0.035, hard: 900 }), t, 0.6); addw(x, hit('steel', 1500, { t: 0.02, hard: 5000, noise: 0.6 }), t + 0.036 * sr, 0.2); } return x; }),
  grinder: S(44100, ({ sr, scrape, squeak, mix, hit, k }) => { const T = 2.6, x = scrape(T, [[0, 0], [0.25, 0.7], [1.1, 1], [1.35, 0.15], [1.6, 0.9], [2.4, 0.8], [T, 0]], [[0, 3600], [1.1, 5600], [1.6, 4200], [T, 6400]], { q: 1.3, grit: 0.4 }); for (let i = 0; i < x.length; i++) x[i] *= 0.65 + 0.35 * Math.sin(TAU * (7 + k) * i / sr); return mix(T + 0.1, [[0, x, 1], [0, squeak(T, [[0, 2500], [1.1, 2850], [1.5, 2450], [T, 2950]], [[0, 0], [0.3, 0.14], [1.2, 0.05], [1.6, 0.13], [T, 0]], { shake: 0.02, amps: [1, 0.5, 0.4, 0.2] }), 0.8], [0, hit('wood', 200, { t: 0.05 }), 0.2]]); }),
  generator: S(24000, ({ engine, slow }) => { const x = engine({ sec: 5, hz: 25, cyl: 2, uneven: 0.10, jit: 0.025, ms: 13, tone: 74, pipe: [[78, 1, 2.5], [150, 0.9, 3], [310, 0.5, 4]], clat: 0.55, clatHz: [700, 2600], hiss: 0.10, hissHz: 900, bright: 700 }); const e = slow(x.length, 8, 0.85, 1); for (let i = 0; i < x.length; i++) x[i] *= e[i]; return x; }),
  pump: S(24000, ({ whine, bed, bubbles }) => { const T = 5, x = whine(T, 50, [0.5, 1, 0.2, 0.5, 0.1, 0.25, 0, 0.12]), b = bed(T, [['bp', 480, 0.6, 0.3], ['bp', 1500, 0.5, 0.12]]), w = bubbles(T, 90, { lo: 300, hi: 1100, wrap: true }); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.16 + b[i] + w[i] * 0.3; return x; }),
  guard_stick: S(32000, ({ hit, mix, k, r }) => mix(1.6, [0, 0.55, 1.1].slice(0, 2 + k).flatMap((t) => [[t + r() * 0.02, tube(hit, 520, 0.06, { hard: 4200 }), 0.9], [t, hit('wood', 1350, { t: 0.02, hard: 5000 }), 0.35]]))),
};
void add; void lp1; void around;

$9 = { TOOLS: TOOLS }; __reg["src/audio/dsp/fx_tools.js"] = $9;
}
// ---- src/audio/score/theory.js
{

// Harmony: chord names, voicings, and voice leading found by search instead of by luck.
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], sus4: [0, 5, 7], sus2: [0, 2, 7], '7sus4': [0, 5, 7, 10], '9sus4': [0, 5, 7, 10, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 69: [0, 4, 7, 9, 14], dim: [0, 3, 6], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], 13: [0, 4, 10, 14, 21], m11: [0, 3, 7, 10, 17], 'maj7#11': [0, 4, 7, 11, 18], 5: [0, 7], '7b9': [0, 4, 7, 10, 13] };
function chord(s) { const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m || !Q[m[3]]) throw new Error('chord? ' + s); const acc = (x) => (x === '#' ? 1 : x === 'b' ? -1 : 0), root = (PC[m[1]] + acc(m[2]) + 12) % 12, iv = Q[m[3]], pcs = iv.map((i) => (root + i) % 12); const bass = m[4] ? (PC[m[4]] + acc(m[5]) + 12) % 12 : root; const need = pcs.filter((p, i) => i > 0 && iv[i] !== 7); return { s, root, bass, pcs, need, fifth: (root + 7) % 12 }; } // need: third, seventh and colour must sound; root and fifth may rest

// All ways to stack n chord tones between lo and hi, with a cost for mud, gaps, missing colour and doubled thirds.
function stacks(c, lo, hi, n, low) {
  const p = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(m % 12)) p.push(m); const out = []; const go = (i, a) => { if (a.length === n) { let k = 0; const has = new Set(a.map((x) => x % 12)); for (const q of c.need) if (!has.has(q)) k += 7; if (c.pcs.length <= 4 && n >= 4 && !has.has(c.root) && c.bass !== c.root) k += 3; k += (n - has.size) * (c.pcs.length >= n ? 4 : 1.2); for (let j = 1; j < n; j++) { const d = a[j] - a[j - 1]; if (d > 9) k += (d - 9) * 1.2; if (d === 1) k += 3.5; if (d === 2) k += 0.8; if (a[j - 1] < 50 && d < 5) k += (5 - d) * 1.6; if (a[j - 1] < 55 && d < 3) k += 4; } if (a[0] - low > 19) k += (a[0] - low - 19) * 0.5; out.push({ a, k }); return; } for (let j = i; j < p.length; j++) go(j + 1, [...a, p[j]]); }; go(0, []); out.sort((x, y) => x.k - y.k); return out.slice(0, 60);
}
const rub = (a, av) => { if (!av) return 0; let k = 0; for (const [m, w] of av) for (const x of a) { const d = m - x; if (d === 1 || d === -1) k += 9 * w; else if (d === 13) k += 7 * w; else if (d === 0) k += 0.5 * w; } return k; };
// Best path through a list of chords: small steps, no parallel fifths or octaves, a top line that sings. chords: from chord(). Returns [[bass, ...upper], ...].
// avoid: per chord, the tune's notes [[midi, weight], ...]; a voice a semitone (or a minor ninth) from one of them costs extra.
function lead(chords, { lo = 50, hi = 74, n = 3, blo = 36, bhi = 52, centre = 0, avoid = null } = {}) {
  const basses = []; let pb = 0; for (const c of chords) { let best = 0, bk = 1e9; for (let m = blo; m <= bhi; m++) if (m % 12 === c.bass) { const k = (pb ? Math.abs(m - pb) : 0) * 1 + Math.abs(m - (blo + bhi) / 2) * 0.35; if (k < bk) { bk = k; best = m; } } basses.push(best || blo + ((c.bass - blo) % 12 + 12) % 12); pb = basses[basses.length - 1]; }
  const mid = centre || (lo + hi) / 2; const L = chords.map((c, i) => stacks(c, Math.max(lo, basses[i] + 3), hi, Math.min(n, 5), basses[i]).map((s) => ({ ...s, k: s.k + Math.abs(s.a.reduce((x, y) => x + y, 0) / s.a.length - mid) * 0.45 + rub(s.a, avoid && avoid[i]) }))); const T = []; L.forEach((S, i) => { T.push(S.map((s) => { if (!i) return { c: s.k, p: -1 }; let bc = 1e9, bp = 0; const P = L[i - 1]; for (let q = 0; q < P.length; q++) { const o = P[q].a; let k = 0; for (let v = 0; v < n; v++) { const d = Math.abs(s.a[v] - o[v]); k += d * 0.9 + (d > 4 ? (d - 4) * 1.5 : 0); } const dt = Math.abs(s.a[n - 1] - o[n - 1]); k += dt > 2 ? 1 : 0; const V = [basses[i], ...s.a], O = [basses[i - 1], ...o]; for (let x = 0; x < V.length; x++) for (let y = x + 1; y < V.length; y++) { const i1 = (V[y] - V[x]) % 12, i0 = (O[y] - O[x]) % 12; if (i1 === i0 && (i1 === 0 || i1 === 7) && V[x] !== O[x] && Math.sign(V[x] - O[x]) === Math.sign(V[y] - O[y])) k += 6; } const t = T[i - 1][q].c + k; if (t < bc) { bc = t; bp = q; } } return { c: bc + s.k, p: bp }; })); });
  if (!L.length) return []; let q = 0; T[T.length - 1].forEach((t, i) => { if (t.c < T[T.length - 1][q].c) q = i; }); const out = []; for (let i = L.length - 1; i >= 0; i--) { out[i] = [basses[i], ...L[i][q].a]; q = T[i][q].p; } return out;
}

// Melody text -> notes. Degrees of the major scale with octave marks: "1':2 7:1 5:3 | ...", _ rest, - hold.
// Marks after a degree: ~ slide into it, ^ touch the note above first, v from below, * new breath, ! accent, . short. <0.7> sets loudness from there on.
const DEG = [0, 2, 4, 5, 7, 9, 11];
function melody(str, { key = 62, bar = 0, v = 0.6, div = 1 } = {}) {
  const out = []; let u = 0, dyn = v, last = 1; const bars = str.trim().split('|'); bars.forEach((B, bi) => { const s = u; for (const tok of B.trim().split(/\s+/)) { if (!tok) continue; let m; if ((m = /^<([\d.]+)>$/.exec(tok))) { dyn = +m[1]; continue; } if ((m = /^([_-])(?::([\d.]+))?$/.exec(tok))) { const d = m[2] ? +m[2] * div : last; if (m[1] === '-') { const p = out[out.length - 1]; if (p) p.d += d; } u += d; last = d; continue; } m = /^([b#]?)([1-7])([',]*)([~^v*!.]*)(?::(\d+(?:\.\d+)?))?([~^v*!.]*)$/.exec(tok); if (!m) throw new Error('note? ' + tok + ' in ' + str); const d = m[5] ? +m[5] * div : last; let p = key + DEG[+m[2] - 1] + (m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0); for (const c of m[3]) p += c === "'" ? 12 : -12; const f = m[4] + (m[6] || ''); out.push({ u, d, m: p, v: dyn * (f.includes('!') ? 1.18 : 1), s: f.includes('~') ? 1 : 0, g: f.includes('^') ? 2 : f.includes('v') ? -2 : 0, a: f.includes('*') ? 1 : 0, st: f.includes('.') ? 1 : 0 }); u += d; last = d; } if (bar && B.trim() && Math.abs(u - s - bar) > 1e-6) throw new Error(`bar ${bi + 1} has ${u - s} units, wants ${bar}: ${B}`); }); return { notes: out, len: u };
}

$10 = { chord: chord, lead: lead, melody: melody }; __reg["src/audio/score/theory.js"] = $10;
}
// ---- src/audio/score/levels.js
{

// Written by lab/audio/tools/balance.mjs: gains in dB that bring every channel of every cue to its wanted loudness, and each cue (trim) to -20 LUFS.
const LEVELS = {
  evening: { trim: 0.9, harp: 2.7, bass: 2.8, manj: -5.1, tabla: 0.1, piano: 6.2, pad: -6.7, esraj: -2.3, strings: -1.4, flute: -1.4 },
  home: { trim: 2.7, guitar: 3.8, celesta: 5.9, bass: 0.7, kalimba: 5.2, pad: -6, hum: -3.4 },
  low: { trim: 2.5, piano: 8.4, left: 5.3, esraj: -3 },
  morning: { trim: 1.2, guitar: -0.2, piano: 2.7, tabla: -0.7, perc: 2.6, bass: -0.1, steel: -0.5, pizz: -2.7, celesta: -0.3, flute: -2, strings: -4.2 },
  night: { trim: 2, rhodes: 2, bass: 2.9, brush: -3.2, vibes: 5.4, guitar: 3.2, pad: -5.6, flute: -0.6 },
  title: { trim: 1.3, harp: 0.1, piano: 4.6, left: -0.1, celesta: 3.4, pad: -6.4, flute: -0.8, strings: -2.4, esraj: -3.2 },
  walk: { trim: 0.1, guitar: 1.8, brush: -0.3, bass: 0.5, piano: 3.1, tabla: -0.8, steel: 4.5, celesta: -0.5, pad: -6.6, flute: -0.2, strings: -3.7, esraj: -2 },
  work: { trim: 1.5, perc: 7.3, low: 1.5, pizz: 0, brush: 4, kalimba: 3, marimba: 4.7, dotara: 2.2, strings: -4.4, flute: -0.2 },
  tram: { trim: 0, dotara: 0.8, reeds: -4.5, tabla: 1.1, bass: 1, perc: 0.9, harm: 2.9, guitar: 1.9, glock: -3.2, flute: -0.7, strings: -4.3, esraj: -2.5 },
  metro: { trim: 0.8, rhodes: 3.2, bass: 1.8, hats: 4.6, vibes: 3.7, kick: 6.5, celesta: 2.1, piano: 5.8, pad: -2.9, strings: -3.9 },
  river: { trim: -0.2, harp: 3.7, bass: 0.9, guitar: 3.1, piano: 7, pad: -5.1, flute: -0.9, strings: -0.2, esraj: -3 },
  rain: { trim: 0.7, piano: 2.5, drop: 2.9, bass: 2, tune: 3.9, frame: 4.2, pad: -2.9, esraj: -2.9, strings: -2.3 },
  book: { trim: 1.6, drop: 5.5, celesta: 5.8, guitar: 5.6, piano: 7.5, vibes: 7.6, pad: -3.5, strings: 0.1 },
  nearmiss: { trim: 0, tick: 7.5, vibes: 4.9, pizz: 0.7, bass: 2.8, piano: 5.8, frame: 6.6, pad: -2.6, strings: 2.6 },
  mahalaya: { trim: -0.4, tan: 2.7, piano: 6.1, bass: 1.6, harp: 2.3, pad: -3.3, esraj: -0.3, flute: -1.3, strings: -2.2 },
  puja: { trim: -2, dhak: 7, kansar: 7.3, dotara: -2.7, bass: -1.7, dhak2: 13.4, harm: -2.6, flute: -1.9, esraj: -2, strings: -3 },
  ma: { trim: 0.4, guitar: 3.8, harm: -3.6, bass: 0.9, piano: 7.2, hum: 0.7, strings: -1.5, flute: -0.8 },
  dashami: { trim: 0, dhak: 12.7, kansar: 5.6, bass: 2.7, piano: 4.9, harp: 2.1, pad: -3, esraj: -0.2, strings: -0.6, flute: -3.1 },
  meeting: { trim: -1.1, drop: 3.5, celesta: 5.1, guitar: 4.8, piano: 6, left: 0.9, harp: 1, bass: 1.2, pad: -4.1, esraj: -1.2, strings: -1.6, flute: -4 },
  credits: { trim: -1.4, guitar: 0.4, tabla: 0, perc: 0.4, bass: 0.4, steel: 3.4, piano: 2.5, celesta: 1, dhak: 6.1, harm: -2, kansar: 6.8, flute: -2.7, strings: -2.3, esraj: -2.5, hum: -1.8, pad: -5.7 },
  sting_found: { trim: 1.3, harp: 0.8, celesta: 2.5, pad: -3.6 },
  sting_reply: { trim: 0.1, celesta: 3.4, guitar: 6.1, strings: 1.9 },
  sting_chapter: { trim: -0.1, piano: 2.2, harp: 0.1, strings: -2.8, pad: -4.6 },
  sting_day: { trim: -0.7, guitar: 1.1, celesta: 8.2, flute: -2.9 },
  sting_sleep: { trim: 2.3, rhodes: 2.6, celesta: 14.4, pad: -4.8 },
  sting_home: { trim: -0.6, celesta: 4.8, guitar: 1.4, bass: 2.1, strings: 0 },
  sting_pay: { trim: 1.4, pizz: -1.1, bass: -2.6, marimba: 1.5, glock: -2.8 },
  sting_friend: { trim: 2, kalimba: 3.4, guitar: 4.8, pad: -2.4 },
  sting_sad: { trim: 1.2, piano: 7, pad: -2.2, esraj: 4.6 },
  sting_near: { trim: -0.2, vibes: 2.9, piano: 5.6, perc: 13.6, strings: -3 },
  sting_win: { trim: 1.3, pizz: -4.4, marimba: -2, bass: -4.5, glock: -1.2, perc: -7.3, strings: -1.4 },
};

$11 = { LEVELS: LEVELS }; __reg["src/audio/score/levels.js"] = $11;
}
// ---- src/audio/score/score.js
{
const rng = $0.rng; const clamp = $0.clamp; const lerp = $0.lerp; const chord = $10.chord; const lead = $10.lead; const melody = $10.melody; const LEVELS = $11.LEVELS;
// A score in musical units (usually eighths) and the player that turns it into times, touch and phrases.
// Struck instruments become single events (the page plays them from small note buffers); held voices become stems, rendered as whole phrases.

 

const HELD = { flute: 1, esraj: 1, hum: 1 };
class Score {
  // key: midi of degree 1. bar: units in a bar. u: seconds per unit at tempo 1. breath: how much phrases of `phrase` bars slow at their end. swing 0..0.33 delays every second unit.
  constructor(o) { this.o = { key: 62, bar: 6, u: 0.4, seed: 1, breath: 0.03, phrase: 4, swing: 0, human: 1, mix: {}, ...o }; this.r = rng(this.o.seed); this.tp = [[0, 1]]; this.h = []; this.ev = []; this.lines = []; this.tune = []; this.todo = []; this.bars = 0; }
  span(b) { this.bars = Math.max(this.bars, b); }
  // ---- time
  tempo(bar, f) { this.tp.push([bar * this.o.bar, f]); return this; }
  clock() { const o = this.o, q = 0.25, n = Math.ceil((this.bars + 3) * o.bar / q) + 2, c = new Float64Array(n); this.tp.sort((a, b) => a[0] - b[0]); let k = 0; for (let i = 1; i < n; i++) { const u = (i - 0.5) * q; while (k < this.tp.length - 1 && this.tp[k + 1][0] <= u) k++; const a = this.tp[k], b = this.tp[k + 1]; let f = b ? lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])) : a[1]; const P = o.phrase * o.bar, x = (u % P) / P; f *= 1 - o.breath * Math.exp(-Math.pow((x - 1) / 0.09, 2)) + o.breath * 0.35 * Math.sin(Math.PI * x); c[i] = c[i - 1] + q * o.u / f; } this.c = c; this.q = q; }
  T(u) { if (this.o.swing) { const f = Math.floor(u), x = u - f; if (f % 2 === 1 && x < 0.999) u = f + this.o.swing * (1 - x) + x; else if (f % 2 === 0) u = f + x * (1 + this.o.swing); } const p = Math.max(0, u / this.q), k = Math.min(this.c.length - 2, Math.floor(p)); return this.c[k] + (this.c[k + 1] - this.c[k]) * (p - k); }
  // ---- harmony: "D | Bm7 | G:3 A7:3"
  harm(bar, s) { s.split('|').forEach((B, i) => { const t = B.trim().split(/\s+/).filter(Boolean), free = t.filter((x) => !x.includes(':')).length, used = t.reduce((a, x) => a + (x.includes(':') ? +x.split(':')[1] : 0), 0); let u = (bar + i) * this.o.bar; for (const x of t) { const [n, d] = x.split(':'), len = d ? +d : (this.o.bar - used) / free; if (n !== '%') { this.h = this.h.filter((q) => q.u !== u); this.h.push({ u, d: len, c: chord(n) }); } else if (this.h.length) this.h[this.h.length - 1].d += len; u += len; } this.span(bar + i + 1); }); this.h.sort((a, b) => a.u - b.u); return this; }
  chords(a, b) { const u0 = a * this.o.bar, u1 = b * this.o.bar; return this.h.filter((q) => q.u >= u0 - 1e-6 && q.u < u1 - 1e-6); }
  // what the tune is doing while each chord sounds, so the accompaniment can keep out of its way
  avoid(H) { return H.map((h) => { const a = []; for (const q of this.tune) { const o = Math.min(q.u + q.d, h.u + h.d) - Math.max(q.u, h.u); if (o > 0.6) a.push([q.m, Math.min(1.5, o / 2)]); } return a; }); }
  // ---- a melody. Held voices (flute, esraj, hum) become one stem; anything else is struck note by note.
  line(ch, bar, str, { v = 0.6, oct = 0, layer = 'lead', arc = 0.16, roll = 0, len = 1, late = 0, div = 1, key = 0, dbl = 0 } = {}) {
    const inst = (this.o.mix[ch] || {}).inst || ch, m = melody(str, { key: (key || this.o.key) + oct * 12, bar: this.o.bar, v, div }), u0 = bar * this.o.bar; this.span(Math.ceil(bar + m.len / this.o.bar - 1e-6)); const N = m.notes; if (!N.length) return this; let a = 0; for (let i = 0; i <= N.length; i++) { const gap = i === N.length || (i && N[i].u - (N[i - 1].u + N[i - 1].d) > 0.9) || (i && N[i].u - N[a].u >= this.o.bar * 4); if (!gap || i === a) continue; const s = N[a].u, e = N[i - 1].u + N[i - 1].d, top = Math.max(...N.slice(a, i).map((q) => q.m)), bot = Math.min(...N.slice(a, i).map((q) => q.m)); for (let k = a; k < i; k++) { const q = N[k], x = (q.u - s) / Math.max(1, e - s); q.v *= 1 - arc + 1.6 * arc * Math.sin(Math.PI * Math.pow(clamp(x * 0.92 + 0.08, 0, 1), 0.85)) + (top > bot ? 0.10 * ((q.m - bot) / (top - bot) - 0.5) : 0); } a = i; }
    for (const q of N) this.tune.push({ u: u0 + q.u, d: q.d, m: q.m });
    if (HELD[inst]) { this.lines.push({ kind: inst, ch, layer, notes: N.map((q) => ({ ...q, u: q.u + u0 + late })) }); return this; }
    for (const q of N) { const acc = q.u % this.o.bar === 0 ? 0.05 : q.u % 1 ? -0.05 : 0; this.note(ch, layer, u0 + q.u + late, q.d * (q.st ? 0.4 : len), q.m, q.v + acc, { mel: 1, roll }); if (q.g && q.d > 0.4) this.note(ch, layer, u0 + q.u + late - 0.16 / this.o.u * 0.5, 0.2, q.m + q.g, q.v * 0.7, { mel: 1 }); if (dbl) this.note(ch, layer, u0 + q.u + late, q.d, q.m + dbl, q.v * 0.72, {}); } return this;
  }
  note(ch, layer, u, d, m, v, x = {}) { if (u < 0) return this; this.ev.push({ ch, layer, u, d, m, v, ...x }); return this; }
  // ---- broken chords. Pattern tokens (one per `div` units): 0 bass, 9 fifth or octave above the bass, 1..5 upper voices from below, "13" two at once, . rest, ' accent. Bars split by |, repeated.
  comp(...a) { this.span(a[2]); this.todo.push(() => this._comp(...a)); return this; }
  _comp(ch, from, to, pat, { v = 0.5, layer = 'core', lo = 52, hi = 72, n = 4, blo = 38, bhi = 52, div = 1, len = 0, human = 1, centre = 0, sw = 0 } = {}) {
    const H = this.chords(from, to), V = lead(H.map((q) => q.c), { lo, hi, n, blo, bhi, centre, avoid: this.avoid(H) }); if (!H.length) return this; const P = pat.split('|').map((b) => b.trim().split(/\s+/)); this.span(to); for (let b = from; b < to; b++) { const p = P[(b - from) % P.length]; p.forEach((tok, i) => { if (tok === '.' || tok === '-') return; const u = b * this.o.bar + i * div; if (i * div >= this.o.bar) return; let k = H.length - 1; while (k > 0 && H[k].u > u + 1e-6) k--; const vo = V[k], acc = tok.includes("'") ? 0.10 : 0, low = tok.includes(',') ? -0.12 : 0; const t = [...tok.replace(/[^0-9]/g, '')]; t.forEach((c, j) => { const x = +c; let m; if (x === 0) m = vo[0]; else if (x === 9) { m = vo[0] + 7; if (!H[k].c.pcs.includes(m % 12)) m = vo[0] + 12; } else { const up = vo.slice(1); m = up[Math.min(up.length - 1, x - 1)]; if (x > up.length) m = up[x - 1 - up.length] + 12; } const beat = i * div % (this.o.bar === 6 ? 3 : 2) === 0 ? 0.04 : -0.03; this.note(ch, layer, u + (i % 2 ? sw : 0), len || div * 1.0, m, v + acc + low + beat + (x === 0 ? 0.04 : 0), { ring: !len, roll: t.length > 1 ? j : 0, human }); }); }); } return this;
  }
  // ---- string section from the harmony: bass, two inner parts, top; or a written top line. v: number or [[bar, v], ...]
  sect(...a) { this.span(a[2]); const o = a[3] || {}; if (o.top) for (const q of melody(o.top, { key: this.o.key + (o.topOct || 0) * 12, bar: this.o.bar }).notes) this.tune.push({ u: a[1] * this.o.bar + q.u, d: q.d, m: q.m }); this.todo.push(() => this._sect(...a)); return this; }
  _sect(ch, from, to, { v = 0.5, layer = 'strings', top = null, topOct = 0, sord = 0.6, lo = 53, hi = 76, blo = 38, bhi = 55, seg = 8, att = 0.2, bass = 1, n = 3 } = {}) {
    this.span(to); const dyn = (u) => { if (typeof v === 'number') return v; const b = u / this.o.bar; let k = 0; while (k < v.length - 1 && v[k + 1][0] <= b) k++; const p = v[k], q = v[k + 1]; return q ? lerp(p[1], q[1], clamp((b - p[0]) / (q[0] - p[0]), 0, 1)) : p[1]; };
    const H = this.chords(from, to), V = lead(H.map((q) => q.c), { lo, hi, n, blo, bhi, avoid: this.avoid(H) }); const T = top ? melody(top, { key: this.o.key + topOct * 12, bar: this.o.bar, v: 1 }).notes : null;
    for (let s = from; s < to; s += seg) { const a = s * this.o.bar, b = Math.min(to, s + seg) * this.o.bar; const mk = (j) => { const L = []; H.forEach((h, i) => { if (h.u < a - 1e-6 || h.u >= b - 1e-6) return; const m = V[i][j], p = L[L.length - 1]; if (p && p.m === m && Math.abs(p.u + p.d - h.u) < 1e-6 && p.d < this.o.bar * 3) p.d += h.d; else L.push({ u: h.u, d: h.d, m, v: dyn(h.u + h.d * 0.4) }); }); return L; }; const parts = []; if (bass) parts.push({ notes: mk(0), n: 5, pan: 0.42, lo: 1, g: 0.95 }); for (let j = 1; j <= n; j++) parts.push({ notes: mk(j), n: 5, pan: [0.18, -0.1, -0.4, -0.5][j - 1], g: j === n && !T ? 0.95 : 0.75 }); if (T) { const L = T.filter((q) => q.u + from * this.o.bar >= a - 1e-6 && q.u + from * this.o.bar < b - 1e-6).map((q) => ({ ...q, u: q.u + from * this.o.bar, v: dyn(q.u + from * this.o.bar) * 1.08 })); if (L.length) parts.push({ notes: L, n: 9, pan: -0.45, g: 1.25 }); } this.lines.push({ kind: 'strings', ch, layer, parts: parts.filter((p) => p.notes.length), sord, att }); } return this;
  }
  // ---- slow pad from the harmony
  pads(...a) { this.span(a[2]); this.todo.push(() => this._pads(...a)); return this; }
  _pads(ch, from, to, { v = 0.5, layer = 'pad', lo = 55, hi = 76, n = 4, seg = 8, shimmer = 0.5, breath = 0.35, bright = 0.5, blo = 38, bhi = 52, bass = 1, att = 1.4 } = {}) { this.span(to); const H = this.chords(from, to), V = lead(H.map((q) => q.c), { lo, hi, n, blo, bhi, avoid: this.avoid(H) }); for (let s = from; s < to; s += seg) { const a = s * this.o.bar, b = Math.min(to, s + seg) * this.o.bar, C = []; H.forEach((h, i) => { if (h.u >= a - 1e-6 && h.u < b - 1e-6) C.push({ u: h.u, d: h.d, m: bass ? V[i] : V[i].slice(1), v }); }); if (C.length) this.lines.push({ kind: 'pad', ch, layer, chords: C, opt: { shimmer, breath, bright, att } }); } return this; }
  // ---- drums: "dha . dhin na . na". One token per `div` units. name:0.5 sets touch, ' accents, , softens, + joins two.
  beat(ch, from, to, pat, { v = 0.6, layer = 'beat', div = 1, human = 1, sw = 0 } = {}) { this.span(to); const P = pat.split('|').map((b) => b.trim().split(/\s+/)); for (let b = from; b < to; b++) P[(b - from) % P.length].forEach((tok, i) => { if (tok === '.' || i * div >= this.o.bar - 1e-6) return; for (const t of tok.split('+')) { const m = /^([a-z_0-9]+?)(?::([\d.]+))?([',]?)$/.exec(t); if (!m) throw new Error('drum? ' + t); const base = m[2] ? +m[2] : 1, acc = m[3] === "'" ? 0.14 : m[3] === ',' ? -0.18 : 0; this.ev.push({ ch, layer, u: b * this.o.bar + i * div + (i % 2 ? sw : 0), d: 1, drum: m[1], v: clamp(v * base + acc + (i === 0 ? 0.06 : 0), 0.05, 1), human }); } }); return this; }
  // ---- the performance
  out(name) {
    for (const f of this.todo) f(); this.todo = []; this.clock(); const o = this.o, r = this.r, len = this.T(this.bars * o.bar), ev = [], stems = []; const hEnd = (u) => { for (const h of this.h) if (h.u > u + 0.3) return h.u; return this.bars * o.bar; };
    for (const e of this.ev) {
      const c = o.mix[e.ch] || {}, hm = o.human * (e.human ?? 1); let t = this.T(e.u) + r.n() * 0.0055 * hm + (e.roll || 0) * r.r(0.010, 0.019) - (e.mel ? 0.008 * hm : 0); t = Math.max(0, t); const v = clamp(e.v + r.n() * 0.028 * hm, 0.06, 1);
      if (e.drum) { ev.push({ t, ch: e.ch, layer: e.layer, k: ['drum', e.drum, lay(v), c.tune || 62], g: touch(v, c.dyn ?? 20), d: 9 }); continue; }
      const nat = this.T(e.u + e.d) - this.T(e.u), ring = c.ped || e.ring ? Math.max(nat, this.T(hEnd(e.u)) - this.T(e.u) + 0.10) : nat, d = Math.max(0.08, ring); const inst = c.inst || e.ch; ev.push({ t, ch: e.ch, layer: e.layer, k: [inst, e.m, inst === 'harmonium' ? 1 : lay(v), inst === 'harmonium' ? Math.max(0.3, Math.ceil(d * 4) / 4) : span(d + (c.rel ?? 0.16) * 0.8)], g: touch(v, c.dyn ?? 20), d });
    }
    const conv = (N, t0) => N.map((q) => { const a = this.T(q.u) + r.n() * 0.010 * o.human, b = this.T(q.u + q.d); return { t: Math.max(0, a - t0), d: Math.max(0.05, b - a - (q.st ? (b - a) * 0.5 : 0)), m: q.m, v: q.v, s: q.s || 0, g: q.g || 0, a: q.a || 0 }; });
    const glue = (L) => { for (let i = 1; i < L.length; i++) { const p = L[i - 1], g = L[i].t - (p.t + p.d); if (Math.abs(g) < 0.05) p.d = L[i].t - p.t; } return L; };
    for (const s of this.lines) {
      if (s.kind === 'strings') { const u0 = Math.min(...s.parts.map((p) => p.notes[0].u)), t0 = Math.max(0, this.T(u0) - 0.05); const parts = s.parts.map((p) => ({ line: glue(conv(p.notes, t0)), n: p.n, pan: p.pan, lo: p.lo || 0, g: p.g || 1 })); const e = Math.max(...parts.map((p) => p.line.at(-1).t + p.line.at(-1).d)); stems.push({ t: t0, d: e + 1, ch: s.ch, layer: s.layer, kind: 'strings', data: parts, opt: { sord: s.sord, att: s.att } }); }
      else if (s.kind === 'pad') { const t0 = this.T(s.chords[0].u); const C = s.chords.map((q) => ({ t: this.T(q.u) - t0, d: this.T(q.u + q.d) - this.T(q.u), m: q.m, v: q.v })); stems.push({ t: t0, d: C.at(-1).t + C.at(-1).d + 3, ch: s.ch, layer: s.layer, kind: 'pad', data: C, opt: s.opt }); }
      else { let a = 0; const N = s.notes; for (let i = 1; i <= N.length; i++) { const cut = i === N.length || (N[i].u - (N[i - 1].u + N[i - 1].d) > 0.6 && N[i].u - N[a].u > o.bar * 2) || N[i].u - N[a].u >= o.bar * 9; if (!cut) continue; const P = N.slice(a, i), t0 = Math.max(0, this.T(P[0].u) - 0.04), L = glue(conv(P, t0)); stems.push({ t: t0, d: L.at(-1).t + L.at(-1).d + 0.6, ch: s.ch, layer: s.layer, kind: s.kind, data: L, opt: { key: o.key } }); a = i; } }
    }
    ev.sort((a, b) => a.t - b.t); stems.sort((a, b) => a.t - b.t); const lv = LEVELS[name] || {}, mix = {}; for (const c in o.mix) mix[c] = { ...o.mix[c], g: lv[c] ?? 0 };
    return { name, len, tail: o.tail ?? 3, rest: o.rest, ev, stems, mix, trim: lv.trim ?? 0, layers: o.layers || {}, seed: o.seed, bar: this.T(o.bar), chords: this.h.map((h) => ({ t: this.T(h.u), s: h.c.s })) };
  }
}
const lay = (v) => (v < 0.42 ? 0 : v < 0.7 ? 1 : 2); // three touches per note
const span = (d) => (d < 0.9 ? 1.2 : d < 1.7 ? 2 : d < 2.7 ? 3 : d < 3.7 ? 4 : 5.2); // seconds of the note that are kept
const touch = (v, range) => Math.pow(10, (v - 1) * range / 20);

$12 = { Score: Score, lay: lay, span: span }; __reg["src/audio/score/score.js"] = $12;
}
// ---- src/audio/dsp/space.js
{
const add = $0.add; const allpass = $0.allpass; const buf = $0.buf; const coef = $0.coef; const biquad = $0.biquad; const gain = $0.gain; const hp = $0.hp; const lp = $0.lp; const lp1 = $0.lp1; const white = $0.white;
// Impulse responses for places, built from first reflections and a coloured tail. ir(kind, sr, random) -> [left, right], unit energy.

// t: seconds to fall 60 dB in three bands (below 300 Hz, middle, above 3 kHz); pre: gap before the tail; early: [ms, level] pairs; dens: how fast the tail thickens
const SPACES = {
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
function ir(kind, sr, r) {
  const S = SPACES[kind] || SPACES.room, sec = Math.min(3.4, Math.max(...S.t) * 1.05), n = Math.ceil((sec + S.pre) * sr), out = [];
  for (let c = 0; c < 2; c++) {
    const o = new Float32Array(n), w = white(n, r), low = lp(w.slice(), sr, 300), high = hp(w.slice(), sr, 3000), mid = lp(hp(w.slice(), sr, 300), sr, 3000), p0 = Math.round(S.pre * sr), k = S.t.map((t) => Math.exp(-6.908 / (t * sr))); let e = [1.0, 0.85, 0.42]; const bu = 1 - Math.exp(-1 / (S.build * sr)); let b = 0;
    for (let i = p0; i < n; i++) { b += (1 - b) * bu; o[i] = (low[i] * e[0] + mid[i] * e[1] + high[i] * e[2]) * b * S.tail; e[0] *= k[0]; e[1] *= k[1]; e[2] *= k[2]; }
    let s = 0; for (let i = 0; i < n; i++) s += o[i] * o[i]; const g = S.tail * 0.75 / Math.sqrt(s + 1e-12); gain(o, g); let E = 0; for (const [, a] of S.early) E += a * a; for (const [ms, a] of S.early) { const x = buf(0.004, sr); x[2] = r() < 0.5 ? 1 : -1; lp1(x, sr, 5200 - ms * 30 > 1200 ? 5200 - ms * 30 : 1200); add(o, x, (ms * (1 + (c ? 0.031 : -0.021) * (0.5 + r()))) / 1000 * sr, a / Math.sqrt(E) * 0.66 * 1.6); }
    hp(o, sr, 90); const f = Math.round(0.08 * sr); for (let i = 0; i < f; i++) o[n - 1 - i] *= i / f; out.push(o);
  }
  let s = 0; for (const o of out) for (let i = 0; i < n; i++) s += o[i] * o[i]; const g = 1 / Math.sqrt(s / 2 + 1e-12); out.forEach((o) => gain(o, g)); return out;
}

$13 = { SPACES: SPACES, ir: ir }; __reg["src/audio/dsp/space.js"] = $13;
}
// ---- src/audio/dsp/drums.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const clamp = $0.clamp; const env = $0.env; const fades = $0.fades; const filt = $0.filt; const hp = $0.hp; const lp = $0.lp; const lp1 = $0.lp1; const mtof = $0.mtof; const mulEnv = $0.mulEnv; const perc = $0.perc; const ring = $0.ring; const sine = $0.sine; const sweep = $0.sweep; const thud = $0.thud; const white = $0.white;
// Drums and small percussion by modal synthesis. drum(name, velocity, sr, random, tune) -> [left, right].


// A skin that sags in pitch as it relaxes: partial frequencies follow bend(t) = 1 + b * exp(-t / bt).
function skin(o, sr, modes, b, bt, g = 1, at = 0) {
  for (const [f, a, t60] of modes) { if (f > sr * 0.45) continue; const s = Math.round(at * sr), n = Math.min(o.length - s, Math.ceil(t60 * 1.3 * sr)), k = Math.exp(-6.908 / (t60 * sr)), kb = Math.exp(-1 / (bt * sr)); let e = a * g, ph = 0, be = b; for (let i = 0; i < n; i++) { ph += f * (1 + be) / sr; o[s + i] += Math.sin(TAU * ph) * e; e *= k; be *= kb; } }
}
const tap = (o, sr, r, ms, lo, hi, g, at = 0) => { const x = thud(sr, ms, hi, r); hp(x, sr, lo); add(o, x, at * sr, g); };
const sec = { na: 1.1, tin: 1.0, tun: 1.2, te: 0.16, ti: 0.13, ge: 1.1, ke: 0.16, dha: 1.2, dhin: 1.2, dhak: 0.75, dhak_l: 0.45, dhak_r: 0.3, kansar: 1.5, swirl: 0.75, brush: 0.26, kick: 0.5, shaker: 0.13, shaker2: 0.16, stick: 0.12, block: 0.16, clap: 0.3, hat: 0.12, triangle: 2.6, manjira: 1.6, ghungroo: 0.5, frame: 0.6, tick: 0.05, snap: 0.2 };

// tune = midi pitch of the right-hand tabla (62 = D4).
function drum(name, v, sr, r, tune = 62) {
  const n = Math.ceil((sec[name] || 0.6) * sr), o = new Float32Array(n), j = () => r.r(0.992, 1.008), f = mtof(tune) * r.r(0.997, 1.003), hard = 0.5 + 0.7 * v; let pn = 0;
  const na = (g) => { skin(o, sr, [[f * 1.035, 0.16, 0.10], [f * 2.0, 1, 0.95], [f * 3.012 * j(), 0.62 * hard, 0.62], [f * 4.02 * j(), 0.42 * hard, 0.34], [f * 5.04 * j(), 0.28 * hard, 0.2], [f * 6.1 * j(), 0.16 * hard, 0.1], [f * 7.3 * j(), 0.10 * hard, 0.06]], 0.006, 0.02, 0.46 * g); tap(o, sr, r, 4, 1800, 9000, 0.55 * hard * g); };
  const tin = (g) => { skin(o, sr, [[f * 1.035, 0.28, 0.30], [f * 2.0, 1, 0.8], [f * 3.01 * j(), 0.24 * hard, 0.45], [f * 4.02 * j(), 0.12 * hard, 0.22]], 0.004, 0.02, 0.44 * g); tap(o, sr, r, 5, 900, 4200, 0.22 * hard * g); };
  const ge = (g, up = r.r(0.05, 0.22)) => { const f0 = 79 * r.r(0.97, 1.03); const m = Math.ceil(1.05 * sr), c = new Float32Array(m); for (let i = 0; i < m; i++) { const t = i / sr; c[i] = f0 * (1 + up * (1 - Math.exp(-t / 0.10)) + 0.10 * Math.exp(-t / 0.012)); } const x = sine(c, sr); mulEnv(x, perc(m, sr, 0.0015, 0.85)); add(o, x, 0, 0.85 * g); const y = sine(c.map((q) => q * 2.04), sr); mulEnv(y, perc(m, sr, 0.001, 0.28)); add(o, y, 0, 0.26 * hard * g); const z = sine(c.map((q) => q * 3.1), sr); mulEnv(z, perc(m, sr, 0.001, 0.12)); add(o, z, 0, 0.12 * hard * g); tap(o, sr, r, 9, 120, 1400, 0.55 * hard * g); };
  if (name === 'na') { na(1); pn = 0.18; } else if (name === 'tin') { tin(1); pn = 0.18; } else if (name === 'tun') { skin(o, sr, [[f * 1.035, 1, 0.95], [f * 2.0, 0.26, 0.5], [f * 3.01, 0.10 * hard, 0.3]], 0.008, 0.03, 0.55); tap(o, sr, r, 6, 500, 2600, 0.2 * hard); pn = 0.18; }
  else if (name === 'te' || name === 'ti') { const u = name === 'ti' ? 1.35 : 1; skin(o, sr, [[330 * u * j(), 0.55, 0.045], [560 * u * j(), 0.45, 0.038], [905 * u * j(), 0.35, 0.030], [1480 * u * j(), 0.25, 0.02]], 0.05, 0.01, 0.6); tap(o, sr, r, 14, 350, 3600, 0.75 * hard); pn = name === 'ti' ? 0.2 : 0.12; }
  else if (name === 'ge') { ge(1); pn = -0.2; } else if (name === 'ke') { skin(o, sr, [[148 * j(), 0.7, 0.05], [262 * j(), 0.4, 0.035]], 0.1, 0.01, 0.6); tap(o, sr, r, 20, 250, 2200, 0.9 * hard); pn = -0.2; } else if (name === 'dha') { na(0.9); ge(0.95); } else if (name === 'dhin') { tin(0.95); ge(0.95); }
  else if (name === 'dhak') { const q = 128 * r.r(0.985, 1.015); skin(o, sr, [[q, 1, 0.42], [q * 1.594 * j(), 0.85, 0.31], [q * 2.136 * j(), 0.72, 0.25], [q * 2.296 * j(), 0.52, 0.23], [q * 2.653 * j(), 0.5, 0.2], [q * 2.918 * j(), 0.42, 0.17], [q * 3.6 * j(), 0.36, 0.13], [q * 4.23 * j(), 0.3, 0.1], [q * 5.4 * j(), 0.24, 0.07], [q * 7.1 * j(), 0.18, 0.05]], 0.07, 0.03, 0.34 * (0.7 + 0.5 * v)); skin(o, sr, [[86, 1, 0.24]], 0.12, 0.03, 0.30); tap(o, sr, r, 5, 900, 11000, 1.0 * hard); ring(o, sr, [[1720 * j(), 0.16 * hard, 0.03], [2900 * j(), 0.12 * hard, 0.02], [4300 * j(), 0.08 * hard, 0.014]]); }
  else if (name === 'dhak_l') { const q = 176 * r.r(0.98, 1.02); skin(o, sr, [[q, 0.55, 0.18], [q * 1.594 * j(), 0.7, 0.16], [q * 2.136 * j(), 0.7, 0.13], [q * 2.65 * j(), 0.6, 0.11], [q * 3.5 * j(), 0.5, 0.09], [q * 4.6 * j(), 0.4, 0.06], [q * 6.3 * j(), 0.3, 0.04]], 0.05, 0.02, 0.28 * hard); tap(o, sr, r, 4, 1200, 12000, 0.85 * hard); ring(o, sr, [[2050 * j(), 0.14, 0.022], [3400 * j(), 0.12, 0.016]]); }
  else if (name === 'dhak_r') { ring(o, sr, [[640 * j(), 0.35, 0.04], [1180 * j(), 0.4, 0.035], [1910 * j(), 0.34, 0.028], [3150 * j(), 0.22, 0.018]], 0, 0.7 * hard); tap(o, sr, r, 3, 1500, 13000, 0.9 * hard); }
  else if (name === 'kansar') { for (const [q, a, t] of [[548, 0.5, 1.1], [902, 0.8, 1.0], [1283, 0.9, 0.85], [1674, 0.75, 0.75], [2217, 0.8, 0.6], [2846, 0.7, 0.5], [3521, 0.55, 0.4], [4390, 0.45, 0.32], [5480, 0.32, 0.22], [6900, 0.2, 0.14]]) { ring(o, sr, [[q * j(), a * 0.13 * hard, t, 0, r() * 6], [q * 1.0045 * j(), a * 0.09 * hard, t * 0.8, 0, r() * 6]]); } tap(o, sr, r, 3, 2500, 14000, 0.4 * hard); }
  else if (name === 'swirl') { const x = white(n, r); hp(x, sr, 1500); sweep(x, sr, 'bp', (t) => 3300 + 1700 * Math.sin(t / 0.75 * Math.PI), 0.5); for (let i = 0; i < n; i++) { const u = i / n; x[i] *= Math.pow(Math.sin(Math.PI * u), 1.3) * (0.8 + 0.2 * Math.sin(u * 53 + r() * 0.6)); } add(o, x, 0, 0.6); }
  else if (name === 'brush') { const x = white(n, r); hp(x, sr, 900); lp(x, sr, 9500); mulEnv(x, perc(n, sr, 0.004, 0.17)); add(o, x, 0, 0.55); const y = thud(sr, 60, 6500, r, 0.2); hp(y, sr, 2500); add(o, y, 0.006 * sr, 0.4); skin(o, sr, [[188, 0.5, 0.10], [322, 0.35, 0.07], [430, 0.2, 0.05]], 0.05, 0.02, 0.35); }
  else if (name === 'kick') { const m = n, c = new Float32Array(m); for (let i = 0; i < m; i++) c[i] = 47 + 42 * Math.exp(-i / sr / 0.022); const x = sine(c, sr); mulEnv(x, perc(m, sr, 0.003, 0.34)); add(o, x, 0, 1); tap(o, sr, r, 9, 60, 520, 1.1 * hard); }
  else if (name === 'shaker' || name === 'shaker2') { const x = white(n, r); hp(x, sr, 4200); lp(x, sr, 11500); const a = name === 'shaker' ? 0.022 : 0.05; for (let i = 0; i < n; i++) { const t = i / sr; x[i] *= t < a ? Math.pow(t / a, 2) : Math.exp(-(t - a) / 0.018); } add(o, x, 0, 0.7); }
  else if (name === 'stick') { ring(o, sr, [[830 * j(), 0.6, 0.035], [1390 * j(), 0.5, 0.03], [2350 * j(), 0.35, 0.02], [310, 0.3, 0.04]], 0, 0.8); tap(o, sr, r, 3, 1200, 8000, 0.5 * hard); } else if (name === 'block') { ring(o, sr, [[976 * j(), 1, 0.07], [1532 * j(), 0.45, 0.05], [2710 * j(), 0.2, 0.03]], 0, 0.7); tap(o, sr, r, 2, 900, 6000, 0.3 * hard); }
  else if (name === 'clap') { for (let k = 0; k < 4; k++) { const x = thud(sr, k === 3 ? 60 : 9, 5200, r); hp(x, sr, 700); filt(x, sr, 'pk', 1250, 1.2, 7); add(o, x, (k * 0.0105 + r() * 0.003) * sr, 0.5 * (k === 3 ? 1 : 0.7)); } }
  else if (name === 'hat') { const x = white(n, r); hp(x, sr, 7000, 4); mulEnv(x, perc(n, sr, 0.001, 0.06)); add(o, x, 0, 0.8); ring(o, sr, [[6180, 0.05, 0.05], [8240, 0.05, 0.05], [9950, 0.04, 0.04]]); }
  else if (name === 'triangle') { for (const [q, a, t] of [[1640, 0.12, 1.6], [2730, 0.35, 2.2], [4460, 0.55, 2.6], [6150, 0.5, 2.0], [7980, 0.35, 1.4], [10400, 0.2, 0.9]]) ring(o, sr, [[q * j(), a * 0.3, t], [q * 1.0016 * j(), a * 0.2, t]]); }
  else if (name === 'manjira') { for (const [q, a, t] of [[2218, 0.8, 1.4], [3570, 0.5, 1.0], [5310, 0.55, 0.9], [7240, 0.35, 0.6], [9280, 0.2, 0.4]]) ring(o, sr, [[q * j(), a * 0.28, t], [q * 1.0062, a * 0.24, t * 0.9]]); tap(o, sr, r, 3, 4000, 14000, 0.25 * hard); }
  else if (name === 'ghungroo') { for (let k = 0; k < 26; k++) { const q = r.r(3400, 8200); ring(o, sr, [[q, r() * 0.16, r.r(0.05, 0.16)], [q * 1.52, r() * 0.07, 0.06]], Math.pow(r(), 1.6) * 0.22); } }
  else if (name === 'frame') { const q = 92; skin(o, sr, [[q, 1, 0.42], [q * 1.59 * j(), 0.5, 0.26], [q * 2.14 * j(), 0.35, 0.18], [q * 2.65 * j(), 0.25, 0.12], [q * 3.6 * j(), 0.14, 0.08]], 0.05, 0.03, 0.6); tap(o, sr, r, 9, 100, 1500, 0.6 * hard); }
  else if (name === 'tick') { ring(o, sr, [[2600, 0.5, 0.012], [4100, 0.3, 0.008]]); } else if (name === 'snap') { const x = thud(sr, 45, 4200, r); hp(x, sr, 900); filt(x, sr, 'pk', 1850, 3, 12); add(o, x, 0, 0.4); }
  hp(o, sr, 28); fades(o, sr, 0.0002, Math.min(0.08, n / sr * 0.3)); const L = new Float32Array(n), R = new Float32Array(n), a = (1 - pn), b = (1 + pn), d = Math.round(0.00035 * sr); for (let i = 0; i < n; i++) { L[i] = o[i] * a; R[i] = (i >= d ? o[i - d] : 0) * b; } return [L, R];
}

$14 = { drum: drum }; __reg["src/audio/dsp/drums.js"] = $14;
}
// ---- src/audio/dsp/sustained.js
{
const TAU = $0.TAU; const add = $0.add; const allpass = $0.allpass; const buf = $0.buf; const clamp = $0.clamp; const comb = $0.comb; const coef = $0.coef; const biquad = $0.biquad; const filt = $0.filt; const hp = $0.hp; const lp = $0.lp; const lp1 = $0.lp1; const mtof = $0.mtof; const pink = $0.pink; const rng = $0.rng; const sweep = $0.sweep; const white = $0.white;
// Voices that hold a note: bamboo flute, bowed esraj, a hummed voice, string sections and slow pads.
// They are rendered as whole phrases, because the life of these instruments is between the notes.
// A line is a list of { t, d, m, v, s, g, a }: start and length in seconds, midi pitch, loudness 0..1, s = slide into it, g = grace note offset in semitones, a = attack it anew.


const H = 48; // samples per control step
const ease = (t) => t * t * (3 - 2 * t);
// Turns a line into smooth control curves (one value per H samples): pitch in semitones, loudness, vibrato depth, and a "fresh attack" mark.
function curves(line, sr, o) {
  const end = Math.max(...line.map((q) => q.t + q.d)) + o.rel * 3 + 0.05, n = Math.ceil(end * sr / H) + 2, dt = H / sr, P = new Float32Array(n), A = new Float32Array(n), V = new Float32Array(n), X = new Float32Array(n);
  let prev = null; for (const q of line) { q.leg = !!prev && !q.a && q.t - (prev.t + prev.d) < 0.045; prev = q; }
  let k = 0; const at = (t) => clamp(Math.round(t / dt), 0, n - 1);
  for (let i = 0; i < line.length; i++) { // pitch
    const q = line[i], nx = line[i + 1], a = at(q.t), b = nx ? at(nx.t) : n; for (let j = i ? a : 0; j < b; j++) P[j] = q.m; if (q.g) { const gl = Math.min(0.085, q.d * 0.3); for (let j = a; j < Math.min(n, at(q.t + gl * 2)); j++) { const u = (j * dt - q.t) / gl; P[j] = q.m + q.g * (u < 0.75 ? 1 : 1 - ease(clamp((u - 0.75) / 0.8, 0, 1))); } }
  }
  for (let i = 1; i < line.length; i++) { const q = line[i], p = line[i - 1]; if (!q.leg) continue; const to = q.m + (q.g || 0), dist = Math.abs(to - p.m), g = Math.min(q.s ? o.slide * (0.75 + 0.06 * dist) : o.glide * (0.8 + 0.05 * dist), p.d * 0.7, q.d * 0.8 + 0.02), s = q.t - g * (q.s ? 0.55 : 0.4); for (let j = at(s); j <= at(s + g); j++) { const u = clamp((j * dt - s) / g, 0, 1); P[j] = p.m + (to - p.m) * ease(u); } }
  for (const q of line) { if (q.leg) continue; const a = at(q.t); for (let j = a; j < Math.min(n, a + Math.ceil(0.25 / dt)); j++) P[j] -= o.scoop * Math.exp(-(j - a) * dt / 0.045); } // a fresh note is found from just below
  // loudness: each breath or bow is one shape, notes inside it only lean
  for (let i = 0; i < line.length; i++) {
    const q = line[i], nx = line[i + 1], joined = nx && nx.leg, a = at(q.t), b = at(joined ? nx.t : q.t + q.d), long = clamp((q.d - 0.35) / 1.2, 0, 1), v0 = i && q.leg ? line[i - 1].v : q.v, att = o.att * (1.25 - 0.5 * q.v) * (q.g ? 0.8 : 1);
    for (let j = a; j < b; j++) { const t = (j - a) * dt, u = t / q.d; let v = q.leg ? v0 + (q.v - v0) * clamp(t / 0.07, 0, 1) : q.v * (1 - Math.exp(-t / att)) * (1 + 0.10 * Math.exp(-t / 0.09)); v *= 1 + o.swell * long * Math.sin(Math.PI * Math.min(1, u * 1.05)) - 0.10 * long * u; if (q.leg) v *= 1 - o.dip * (q.s ? 0.35 : 1) * Math.exp(-Math.pow(t / 0.03, 2)); A[j] = v; const vb = clamp((t - o.vibOn) / 0.45, 0, 1) * clamp((q.d - o.vibOn) / 0.5, 0, 1); V[j] = vb; }
    if (!q.leg) X[a] = 1; if (!joined) { const v = A[Math.max(0, b - 1)]; for (let j = b; j < (nx ? at(nx.t) : n); j++) { A[j] = v * Math.exp(-(j - b) * dt / o.rel); V[j] = 0.6; } }
  }
  let y = A[0], z = V[0]; const s1 = 1 - Math.exp(-dt / 0.012), s2 = 1 - Math.exp(-dt / 0.08); for (let j = 0; j < n; j++) { y += s1 * (A[j] - y); A[j] = y; z += s2 * (V[j] - z); V[j] = z; }
  return { n, dt, P, A, V, X, N: n * H, end };
}
const wob = (r, hz, dt) => { let a = r.s(), b = r.s(), c = r.s(), d = r.s(), p = 0; return () => { p += hz * dt; if (p >= 1) { p -= 1; a = b; b = c; c = d; d = r.s(); } return 0.5 * (2 * b + (c - a) * p + (2 * a - 5 * b + 4 * c - d) * p * p + (3 * b - a - 3 * c + d) * p * p * p) * 0.8; }; };

// Bansuri. Few harmonics, breath coloured by the pipe, a chiff on fresh notes, late slow vibrato that is as much air as pitch.
function flute(line, sr, r, { air = 1, vib = 1 } = {}) {
  const c = curves(line, sr, { att: 0.050, rel: 0.055, glide: 0.050, slide: 0.17, scoop: 0.32, dip: 0.26, swell: 0.16, vibOn: 0.26 }), o = new Float32Array(c.N), w1 = wob(r, 1.3, c.dt), w2 = wob(r, 7, c.dt), w3 = wob(r, 0.4, c.dt); let ph = 0, vp = 0, f = mtof(c.P[0]), a = 0, chiff = 0; let b1 = 0, b2 = 0, d1 = 0, d2 = 0, e1 = 0, e2 = 0, h1 = 0, h2 = 0; const amp = new Float32Array(6), cur = new Float32Array(6);
  for (let j = 0; j < c.n - 1; j++) {
    vp += (4.75 + 0.35 * w3()) * c.dt; const vb = Math.sin(TAU * vp) * c.V[j] * vib, semi = c.P[j] + 0.035 * w1() + 0.12 * vb, f1 = mtof(semi), p = clamp(c.A[j] * (1 + 0.10 * vb + 0.045 * w2()), 0, 1.3), hiN = clamp((semi - 62) / 26, 0, 1); if (c.X[j]) chiff = 1; chiff *= Math.exp(-c.dt / 0.028);
    const loud = Math.pow(p, 1.15); amp[0] = loud; amp[1] = loud * (0.40 - 0.22 * hiN) * Math.pow(p, 0.8) + chiff * 0.10 * p; amp[2] = loud * (0.26 - 0.19 * hiN) * p; amp[3] = loud * (0.085 - 0.065 * hiN) * Math.pow(p, 1.3); amp[4] = loud * (0.055 - 0.045 * hiN) * Math.pow(p, 1.5); amp[5] = loud * (0.02 - 0.017 * hiN) * p * p; const df = (f1 - f) / H, nz = (0.030 + 0.30 * chiff) * Math.pow(p, 0.75) * air, da = (nz - a) / H;
    // two resonators at the note and its octave-and-a-bit colour the breath
    const rr = Math.exp(-Math.PI * (70 + f1 * 0.10) / sr), ca = 2 * rr * Math.cos(TAU * f1 / sr), ra = -rr * rr, rr2 = Math.exp(-Math.PI * (120 + f1 * 0.16) / sr), cb = 2 * rr2 * Math.cos(TAU * Math.min(f1 * 2.02, sr * 0.45) / sr), rb = -rr2 * rr2, g1 = (1 - rr * rr) * 3.2, g2 = (1 - rr2 * rr2) * 2.0, i0 = j * H;
    for (let i = 0; i < H; i++) { f += df; a += da; ph += f / sr; if (ph > 1) ph -= 1; const w = TAU * ph, c2 = 2 * Math.cos(w); let y1 = Math.sin(w), y0 = 0, s = 0; for (let k = 0; k < 6; k++) { cur[k] += (amp[k] - cur[k]) * 0.012; s += cur[k] * y1; const y = c2 * y1 - y0; y0 = y1; y1 = y; } const n = (r() * 2 - 1) * (0.75 + 0.35 * Math.sin(w)); const q1 = (n - b2) * g1 + ca * d1 + ra * d2; b2 = b1; b1 = n; d2 = d1; d1 = q1; const q2 = (n - e2) * g2 + cb * h1 + rb * h2; e2 = e1; e1 = n; h2 = h1; h1 = q2; o[i0 + i] = s * 0.62 + a * (q1 + q2 * 0.7 + n * 0.16); }
    f = f1; a = nz;
  }
  filt(o, sr, 'pk', 1250, 1, 2); lp(o, sr, 8200); hp(o, sr, 140); return [o];
}

// Esraj: bowed strings over a skin belly, with a rank of open strings that ring along. Returns stereo: the halo is wide.
function esraj(line, sr, r, { halo = 1, taraf = [50, 52, 54, 55, 57, 59, 61, 62, 64, 66, 67, 69, 71, 74], dark = 0 } = {}) {
  const c = curves(line, sr, { att: 0.075, rel: 0.085, glide: 0.075, slide: 0.21, scoop: 0.42, dip: 0.32, swell: 0.20, vibOn: 0.20 }), o = new Float32Array(c.N), w1 = wob(r, 1.7, c.dt), w2 = wob(r, 9, c.dt), w3 = wob(r, 0.5, c.dt), w4 = wob(r, 2.6, c.dt); let ph = 0, vp = 0, f = mtof(c.P[0]), a = 0, s1 = 0, s2 = 0, sc = 0, nl = 0, g = 0.1, L = 0;
  for (let j = 0; j < c.n - 1; j++) {
    vp += (5.35 + 0.45 * w3()) * c.dt; const vb = Math.sin(TAU * vp) * c.V[j], semi = c.P[j] + 0.05 * w1() + 0.23 * vb, f1 = mtof(semi), p = clamp(c.A[j] * (1 + 0.05 * vb + 0.07 * w2() + 0.05 * w4()), 0, 1.3); if (c.X[j]) sc = 1; sc *= Math.exp(-c.dt / 0.04); const fc = (900 + 3300 * Math.pow(p, 1.1)) * (1 - 0.45 * dark) * Math.pow(f1 / 300, 0.25), gg = Math.tan(Math.PI * Math.min(fc, sr * 0.4) / sr), k = 1.25, a1 = 1 / (1 + gg * (gg + k)), a2 = gg * a1, a3 = gg * a2, df = (f1 - f) / H, da = (p - a) / H, i0 = j * H;
    for (let i = 0; i < H; i++) { f += df; a += da; const dt = f / sr; ph += dt; if (ph >= 1) ph -= 1; let b = 0; if (ph < dt) { const t = ph / dt; b = t + t - t * t - 1; } else if (ph > 1 - dt) { const t = (ph - 1) / dt; b = t * t + t + t + 1; } const slip = ph < 0.16 ? 1 : 0.22, n = (r() * 2 - 1); nl += 0.55 * (n - nl); const x = (2 * ph - 1 - b) * a + nl * slip * (0.055 * a + 0.16 * sc * a); const v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; o[i0 + i] = v2; }
    f = f1; a = p;
  }
  for (const [q, w, d] of [[285, 2.2, 3], [470, 2.0, 5.5], [735, 2.4, 2.5], [1080, 1.8, 5], [1750, 2.2, -2], [2650, 2.0, 4]]) filt(o, sr, 'pk', q, w, d); filt(o, sr, 'hs', 5200, 0.7, -10); hp(o, sr, 130); for (let i = 0; i < o.length; i++) o[i] *= 0.42;
  if (!halo) return [o]; const lo = o.slice(); lp1(lo, sr, 2600); const hL = new Float32Array(o.length), hR = new Float32Array(o.length); taraf.forEach((m, i) => { const t = 1 / mtof(m), q = comb(lo, sr, t, Math.pow(10, -3 * t / 2.4), 0.16); const pn = (i % 2 ? 1 : -1) * (0.35 + 0.5 * ((i * 7) % 5) / 5); add(hL, q, 0, 0.020 * (1 - pn)); add(hR, q, 0, 0.020 * (1 + pn)); }); for (const h of [hL, hR]) hp(h, sr, 180);
  const A = new Float32Array(o.length), B = new Float32Array(o.length); for (let i = 0; i < o.length; i++) { A[i] = o[i] + hL[i] * halo; B[i] = o[i] + hR[i] * halo; } return [A, B];
}

// Someone humming with closed lips: a soft voice source, one low nose resonance, breath. pitch range A3..E5 for Ma, an octave lower for Dadu.
function hum(line, sr, r, { size = 1 } = {}) {
  const c = curves(line, sr, { att: 0.085, rel: 0.09, glide: 0.095, slide: 0.24, scoop: 0.55, dip: 0.12, swell: 0.22, vibOn: 0.34 }), o = new Float32Array(c.N), w1 = wob(r, 2.1, c.dt), w2 = wob(r, 8, c.dt), w3 = wob(r, 0.5, c.dt); let ph = 0, vp = 0, f = mtof(c.P[0]), a = 0, jit = 0;
  for (let j = 0; j < c.n - 1; j++) { vp += (5.1 + 0.4 * w3()) * c.dt; const f1 = mtof(c.P[j] + 0.09 * w1() + 0.02 * w2() + 0.26 * Math.sin(TAU * vp) * c.V[j]), p = c.A[j] * (1 + 0.06 * w2()), df = (f1 - f) / H, da = (p - a) / H, i0 = j * H; for (let i = 0; i < H; i++) { f += df; a += da; ph += f / sr * (1 + jit); if (ph >= 1) { ph -= 1; jit = r.s() * 0.004; } const oq = 0.62; let g = 0; if (ph < oq) { const u = ph / oq; g = u * u * (1 - u) * 6.75; } o[i0 + i] = (g - 0.31) * a + (r() * 2 - 1) * 0.02 * a * (0.4 + g); } f = f1; a = p; }
  const F = [[255 / size, 90, 1], [980 / size, 160, 0.10], [2150 / size, 220, 0.05], [3100 / size, 260, 0.025]], out = new Float32Array(o.length); for (const [q, bw, g] of F) add(out, biquad(o.slice(), coef('bp', q, q / bw, sr)), 0, g); add(out, lp(o.slice(), sr, 330), 0, 0.5); hp(out, sr, 110); lp(out, sr, 4200); return [out];
}

// String sections. parts: [{ line, n players, pan -1..1, lo: true for celli and basses }]. sord 0..1 = how muted. Every player has their own time, pitch and vibrato.
function strings(parts, sr, r, { sord = 0.6, att = 0.20, rel = 0.28, wide = 1 } = {}) {
  let N = 0; const cs = parts.map((p) => { const c = curves(p.line, sr, { att, rel, glide: 0.09, slide: 0.2, scoop: 0.06, dip: 0.10, swell: 0.18, vibOn: 0.22 }); N = Math.max(N, c.N); return c; }); N += Math.round(sr * 0.1); const L = new Float32Array(N), R = new Float32Array(N);
  parts.forEach((p, pi) => {
    const c = cs[pi], np = p.n || 6, a0 = new Float32Array(N), a1 = new Float32Array(N), top = (p.lo ? 1050 : 1500) * (1.55 - 0.85 * sord);
    for (let q = 0; q < np; q++) { const w1 = wob(r, 1.1, c.dt), w2 = wob(r, 5.5, c.dt), det = r.n() * 0.045, rate = 5.0 + r() * 1.3, dep = (p.lo ? 0.10 : 0.155) * r.r(0.7, 1.25), off = Math.round(r() * 0.030 / c.dt), pn = clamp((p.pan || 0) + (q / Math.max(1, np - 1) - 0.5) * 0.55 * wide, -1, 1), gl = Math.sqrt(0.5 - 0.5 * pn), gr = Math.sqrt(0.5 + 0.5 * pn); let ph = r(), vp = r(), f = mtof(c.P[0]), a = 0, nl = 0;
      for (let j = 0; j < c.n - 1; j++) { const jj = Math.max(0, j - off); vp += rate * c.dt; const f1 = mtof(c.P[jj] + det + 0.045 * w1() + dep * (0.35 + 0.65 * c.V[jj]) * Math.sin(TAU * vp)), p2 = c.A[jj] * (1 + 0.10 * w2()), df = (f1 - f) / H, da = (p2 - a) / H, i0 = j * H; for (let i = 0; i < H; i++) { f += df; a += da; const dt = f / sr; ph += dt; if (ph >= 1) ph -= 1; let b = 0; if (ph < dt) { const t = ph / dt; b = t + t - t * t - 1; } else if (ph > 1 - dt) { const t = (ph - 1) / dt; b = t * t + t + t + 1; } nl += 0.4 * ((r() * 2 - 1) - nl); const s = (2 * ph - 1 - b + nl * 0.05) * a; a0[i0 + i] += s * gl; a1[i0 + i] += s * gr; } f = f1; a = p2; }
    }
    const EQ = p.lo ? [[105, 1.6, 3], [225, 1.4, 2.5], [420, 1.6, 1.5], [900, 1.4, -2]] : [[285, 1.8, 2.5], [480, 1.6, 3], [820, 1.5, -1.5], [2500, 1.2, 2.5]]; const g = (p.g || 1) * 0.30 / Math.sqrt(np); [[a0, L], [a1, R]].forEach(([x, D], ch) => { for (const [f, q, d] of EQ) filt(x, sr, 'pk', f * (ch ? 1.02 : 0.98), q, d); lp1(x, sr, top); filt(x, sr, 'lp', top * 2.6, 0.6); hp(x, sr, p.lo ? 48 : 150); add(D, x, 0, g); });
  }); return [L, R];
}

// Slow light behind the music. chords: [{ t, d, m: [midi...], v }]. shimmer = share of octave glints, breath = share of tuned air.
function pad(chords, sr, r, { shimmer = 0.5, breath = 0.35, att = 1.6, rel = 2.2, bright = 0.5 } = {}) {
  const end = Math.max(...chords.map((c) => c.t + c.d)) + rel * 1.6, N = Math.ceil(end * sr), L = new Float32Array(N), R = new Float32Array(N);
  for (const c of chords) { const s0 = Math.round(c.t * sr), n = Math.min(N - s0, Math.ceil((c.d + rel * 1.6) * sr)), v = c.v ?? 0.6; const voice = (f, a, pn, hz, late) => { const w = wob(r, hz, 64 / sr), w2 = wob(r, 0.35, 64 / sr); let ph = r(), e = 0; const gl = (1 - pn) * a, gr = (1 + pn) * a; for (let i = 0; i < n; i += 64) { const t = i / sr, up = 1 - Math.exp(-Math.max(0, t - late) / att * 2.2), dn = t > c.d ? Math.exp(-(t - c.d) / rel * 3.2) : 1, e1 = up * dn * (0.62 + 0.38 * w()), de = (e1 - e) / 64, st = f / sr * (1 + 0.0009 * w2()), m = Math.min(64, n - i); for (let j = 0; j < m; j++) { e += de; ph += st; if (ph > 1) ph -= 1; const x = Math.sin(TAU * ph) * e; L[s0 + i + j] += x * gl; R[s0 + i + j] += x * gr; } e = e1; } };
    c.m.forEach((m, i) => { const f = mtof(m), g = 0.075 * v / Math.sqrt(c.m.length) * Math.pow(2, -(m - 60) / 40); for (const [d, p] of [[-0.05, -0.75], [0.045, 0.75], [0.0, 0]]) voice(f * Math.pow(2, d / 12), g, p, 0.5, 0); voice(f * 2.0009, g * 0.42 * bright, r.s() * 0.6, 0.7, 0.3); voice(f * 2.9985, g * 0.20 * bright, r.s() * 0.8, 0.8, 0.5); if (shimmer) { voice(f * 4 * (1 + r.s() * 0.0012), g * 0.16 * shimmer, r.s(), 1.6, 0.9); voice(f * 6 * (1 + r.s() * 0.0015), g * 0.07 * shimmer, r.s(), 2.1, 1.3); } });
    if (breath) { const x = white(n, r), y = new Float32Array(n), z = new Float32Array(n); c.m.forEach((m, i) => { const q = biquad(x.slice(), coef('bp', mtof(m + 12), 38, sr)); add(i % 2 ? y : z, q, 0, 1); }); for (let i = 0; i < n; i++) { const t = i / sr, e = (1 - Math.exp(-t / att * 1.6)) * (t > c.d ? Math.exp(-(t - c.d) / rel * 3.2) : 1) * 0.22 * breath * v; L[s0 + i] += (y[i] + z[i] * 0.4) * e; R[s0 + i] += (z[i] + y[i] * 0.4) * e; } } }
  return [L, R];
}

$15 = { curves: curves, flute: flute, esraj: esraj, hum: hum, strings: strings, pad: pad }; __reg["src/audio/dsp/sustained.js"] = $15;
}
// ---- src/audio/studio.js
{
const gain = $0.gain; const fades = $0.fades; const hash = $0.hash; const loudness = $0.loudness; const rng = $0.rng; const clamp = $0.clamp; const bar = $3.bar; const harmonium = $3.harmonium; const piano = $3.piano; const rhodes = $3.rhodes; const pizz = $4.pizz; const pluck = $4.pluck; const tanpura = $4.tanpura; const drum = $14.drum; const esraj = $15.esraj; const flute = $15.flute; const hum = $15.hum; const pad = $15.pad; const strings = $15.strings;
// Turns what a score asks for into finished, level-matched buffers. Used by the audio worker and by the Node test bench.






const VEL = [0.30, 0.56, 0.86]; // the three recorded touches
const RATE = { bass: 24000, tanpura: 24000, glock: 44100, harmonium: 32000 }, BRIGHT = new Set(['swirl', 'brush', 'shaker', 'shaker2', 'hat', 'triangle', 'manjira', 'ghungroo', 'kansar', 'dhak', 'dhak_l', 'dhak_r', 'clap', 'snap', 'stick', 'block', 'tick']);
// Rounds off the highest peaks the way tape does: quiet parts pass unchanged, a peak comes out at k*tanh(1/k) of its height.
const tame = (ch, k) => { let p = 0; for (const c of ch) for (const x of c) if (x > p) p = x; else if (-x > p) p = -x; p = p * k + 1e-9; for (const c of ch) for (let i = 0; i < c.length; i++) c[i] = p * Math.tanh(c[i] / p); return ch; };
// k = [instrument, midi, touch 0..2, seconds kept] or ['drum', stroke, touch, tuning]. Pitched notes all come out equally loud (-20 LUFS over their loudest 400 ms); the score decides dynamics.
function note(k, take = 0) {
  const [inst, m, t, s] = k, v = VEL[t], r = rng(hash(k.join('|') + '#' + take)); let ch, sr = RATE[inst] || 32000;
  if (inst === 'drum') { sr = BRIGHT.has(m) ? 44100 : 32000; ch = tame(drum(m, v, sr, r, s || 62), 0.55); const g = 0.42; ch.forEach((c) => gain(c, g)); return { ch, sr }; }
  if (inst === 'piano') { sr = m < 55 ? 24000 : 32000; ch = piano(m, v, sr, r, { sec: Math.min(s, 6.2) }); } else if (inst === 'rhodes') ch = rhodes(m, v, sr, r, { sec: Math.min(s, 4.5) }); else if (inst === 'pizz') ch = pizz(m, v, sr, r); else if (inst === 'tanpura') ch = tanpura(m, v, sr, r); else if (inst === 'harmonium') ch = harmonium(m, 0.6, sr, r, { sec: s });
  else if (inst === 'guitar' || inst === 'steel' || inst === 'dotara' || inst === 'bass' || inst === 'harp') ch = pluck(inst, m, v, sr, r, { sec: Math.min(s, 4.4) }); else ch = bar(inst, m, v, sr, r);
  tame(ch, 0.72); ch.forEach((c) => fades(c, sr, 0, 0.06)); const L = loudness(ch, sr); const want = -20 + clamp((m - 66) * -0.05, -1.2, 1.2); ch.forEach((c) => gain(c, Math.min(Math.pow(10, (want - L.M) / 20), 0.95 / (L.peak + 1e-6)))); return { ch, sr };
}
// Fixed trims, measured once, so a line written at loudness 0.6 lands near -24 LUFS whatever plays it.
const CAL = { flute: -14.2, esraj: -18.5, hum: -12.6, strings: -10.0, pad: 1.0 };
function stem(s, seed = 1) {
  const r = rng(hash(s.kind + s.t.toFixed(3)) ^ seed), sr = s.kind === 'pad' ? 24000 : 32000; let ch; const d = JSON.parse(JSON.stringify(s.data));
  if (s.kind === 'flute') ch = flute(d, sr, r, s.opt); else if (s.kind === 'esraj') { const k = s.opt.key || 62; ch = esraj(d, sr, r, { taraf: [-12, -10, -8, -7, -5, -3, -1, 0, 2, 4, 5, 7, 9, 12].map((x) => k + x) }); } else if (s.kind === 'hum') ch = hum(d, sr, r, s.opt); else if (s.kind === 'strings') ch = strings(d, sr, r, s.opt); else ch = pad(d, sr, r, s.opt);
  const g = Math.pow(10, CAL[s.kind] / 20); ch.forEach((c) => gain(c, g)); return { ch, sr };
}

$16 = { note: note, stem: stem }; __reg["src/audio/studio.js"] = $16;
}
// ---- src/audio/score/bounce.js
{
const add = $0.add; const convolve = $0.convolve; const rng = $0.rng; const ir = $13.ir; const note = $16.note; const stem = $16.stem;
// Plays a whole take into one stereo buffer, hall included. Used for stingers (short enough to keep whole) and by the lab.
  
let HALL = null;
function bounce(take, SR = 32000) {
  const n = Math.ceil((take.len + take.tail) * SR), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)], notes = new Map(); const strip = (ch) => { const c = take.mix[ch] || {}, g = Math.pow(10, (c.g || 0) / 20), p = c.pan || 0; return { l: g * Math.min(1, 1 - p), r: g * Math.min(1, 1 + p), w: c.rev ?? 0.25, rel: c.rel ?? 0.16 }; };
  const put = (b, at0, g, s, D) => { const st = b.sr / SR, len = b.ch[0].length, kr = Math.exp(-1 / (s.rel / 3 * SR)); let ge = g; for (let i = 0; ; i++) { const p = i * st, q = Math.floor(p); if (q + 1 >= len || at0 + i >= n || i > D + s.rel * 2.5 * SR) break; if (i > D) ge *= kr; const u = p - q; for (let x = 0; x < 2; x++) { const a = b.ch[Math.min(x, b.ch.length - 1)], v = (a[q] + (a[q + 1] - a[q]) * u) * ge * (x ? s.r : s.l); dry[x][at0 + i] += v; wet[x][at0 + i] += v * s.w; } } };
  for (const e of take.ev) { const id = e.k.join('|'); let b = notes.get(id); if (!b) notes.set(id, b = note(e.k)); put(b, Math.round(e.t * SR), e.g, strip(e.ch), e.d * SR); }
  for (const s of take.stems) put(stem(s, take.seed), Math.round(s.t * SR), 1, strip(s.ch), 1e12);
  HALL ||= ir('hall', SR, rng(7)); for (let x = 0; x < 2; x++) add(dry[x], convolve(wet[x], HALL[x]), 0, 1); return { ch: dry, sr: SR };
}

$17 = { bounce: bounce }; __reg["src/audio/score/bounce.js"] = $17;
}
// ---- src/audio/dsp/fx_house.js
{
const TAU = $0.TAU; const add = $0.add; const filt = $0.filt; const flat = $0.flat; const lp = $0.lp; const lp1 = $0.lp1; const rng = $0.rng; const S = $5.S; const addw = $5.addw; const around = $5.around; const bubble = $5.bubble; const harmonium = $3.harmonium; const babble = $1.babble; const cough = $1.cough; const mumble = $1.mumble; const speak = $1.speak; const Score = $12.Score; const bounce = $17.bounce;
// Rooms: doors, water, fans, clocks, windows, a neighbour's radio; and the body that lives there, with its footsteps.
   
 

const thump = (hit, f, t = 0.12, hard = 420) => hit('box', f, { t, ms: 6, hard, noise: 0.7 });
const cloth = (air, T, f = 1400, g = 1) => air(T, [[0, 0], [T * 0.35, g], [T, 0]], [[0, f * 0.6], [T, f]], { q: 0.5 });
const wallOff = (x, sr, f) => { lp(x, sr, f, 4); return x; };
// A song that exists only in this game, for radios: esraj and harmonium over a light tabla, 8 bars.
let SONG = null; const song = () => { if (SONG) return SONG; const Q = new Score({ key: 60, bar: 8, u: 0.27, seed: 5, breath: 0, tail: 0, mix: { esraj: { rev: 0.2 }, reeds: { inst: 'harmonium', rev: 0.1 }, tabla: { rev: 0.1 }, bass: { rev: 0 } } }); Q.harm(0, 'C | Am | F | G7 | Em | Am | Dm:4 G7:4 | C').line('esraj', 0, "_:2 5:1 6:1 5:2~ 3:2 | 6:3 5:1 3:4 | 4:2 6:2 5:2~ 4:2 | 2:6 _:2 | _:2 5:1 6:1 7:2 5:2 | 1':3 7:1 6:4~ | 5:2 4:2 3:2 2:2 | 1:6 _:2", { v: 0.7 }).comp('reeds', 0, 8, '. . 123 . . . 123 .', { v: 0.45, lo: 55, hi: 69, n: 3, len: 1.6 }).comp('bass', 0, 8, '0 . . . 9 . . .', { v: 0.6, len: 3 }).beat('tabla', 0, 8, 'dha ge:.5 na tin ke:.5 na dhin na', { v: 0.7 }); const b = bounce(Q.out('radio'), 24000), n = Math.round(64 * 0.27 * 24000), o = new Float32Array(n); for (let i = 0; i < b.ch[0].length; i++) o[i % n] += b.ch[0][i] + b.ch[1][i]; return (SONG = o); };

const step = (heel, toe, gap = 0.075, T = 0.32) => ({ mix, r, k }) => { const g = gap * r.r(0.85, 1.2); void k; return (h) => mix(T, [...h(heel, 0, 1), ...h(toe, g, 0.55)]); };
void step;

const HOUSE = {
  door_open: S(32000, ({ hit, creak, air, mix, k }) => mix(1.15, [[0, hit('steel', 900, { t: 0.05, hard: 4000, noise: 0.5 }), 0.5], [0.07, hit('wood', 210, { t: 0.07, hard: 1300 }), 0.6], [0.14, creak(0.8, [[0, 26], [0.3, 44 + k * 16], [0.8, 22]], { body: [[340, 1, 0.05], [760, 0.8, 0.035], [1650, 0.5, 0.02]], g: [[0, 0.3], [0.3, 1], [0.8, 0.2]] }), 3.2], [0.12, air(0.5, [[0, 0], [0.2, 0.3], [0.5, 0]], 320, { q: 0.5 }), 0.6]])),
  door_close: S(32000, ({ hit, creak, air, mix }) => mix(0.9, [[0, creak(0.28, [[0, 30], [0.28, 60]]), 1.6], [0.12, air(0.2, [[0, 0], [0.17, 0.5], [0.2, 0]], 300, { q: 0.5 }), 0.7], [0.32, thump(hit, 84, 0.2, 700), 1.3], [0.32, hit('wood', 230, { t: 0.09, hard: 1700 }), 0.7], [0.36, hit('steel', 1050, { t: 0.05, hard: 4500, noise: 0.5 }), 0.4]])),
  door_bang: S(32000, ({ hit, air, mix, r }) => { const P = [[0, thump(hit, 63, 0.35, 600), 2], [0, hit('wood', 185, { t: 0.14, hard: 2600, noise: 1.4 }), 1.2], [0, air(0.12, [[0, 1], [0.12, 0]], 900, { q: 0.4 }), 0.8]]; for (let i = 0; i < 7; i++) P.push([0.03 + r() * 0.3, hit(r() < 0.5 ? 'steel' : 'wood', r.r(300, 1500), { t: 0.05, hard: 3500 }), r.r(0.08, 0.3)]); return mix(0.9, P); }),
  door_knock: S(32000, ({ hit, mix, r, k }) => mix(0.95, (k ? [0, 0.16, 0.32, 0.62] : [0, 0.17, 0.34]).flatMap((t) => [[t + r() * 0.008, hit('wood', 235, { t: 0.06, ms: 2, hard: 2000, noise: 0.5 }), r.r(0.8, 1)], [t, thump(hit, 118, 0.09, 600), 0.7]]))),
  door_bell: S(44100, ({ sr, hit, mix, k }) => { if (!k) return mix(2, [[0, hit([[1, 1, 1], [2.76, 0.3, 0.5], [5.4, 0.12, 0.3]], 1319, { t: 1.1, hard: 6000, noise: 0.05 }), 1], [0.42, hit([[1, 1, 1], [2.76, 0.3, 0.5], [5.4, 0.12, 0.3]], 1047, { t: 1.4, hard: 6000, noise: 0.05 }), 1]]); const n = Math.ceil(1.5 * sr), x = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, u = (t % 0.13) / 0.13, g = (t % 0.62) < 0.5 ? Math.sin(Math.PI * u) ** 1.5 : 0; ph += TAU * (2300 + 900 * Math.sin(Math.PI * u) + 250 * Math.sin(TAU * 28 * t)) / sr; x[i] = Math.sin(ph) * g * 0.5; } return x; }),
  latch: S(32000, ({ scrape, hit, mix }) => mix(0.42, [[0, scrape(0.18, [[0, 0], [0.03, 0.8], [0.18, 0.4]], [[0, 1500], [0.18, 2300]], { q: 1.2, grit: 0.5 }), 0.6], [0.17, hit('steel', 620, { t: 0.09, hard: 4200, noise: 0.7 }), 1], [0.17, hit('wood', 260, { t: 0.05, hard: 1400 }), 0.5]])),
  lock: S(44100, ({ hit, mix, r }) => { const P = []; for (let i = 0; i < 6; i++) P.push([i * 0.055 + r() * 0.03, hit('steel', r.r(2400, 4200), { t: 0.05, hard: 9000 }), r.r(0.15, 0.45)]); P.push([0.42, hit('steel', 1500, { t: 0.04, hard: 6000, noise: 0.8 }), 0.9], [0.62, hit('steel', 1150, { t: 0.06, hard: 6000, noise: 0.9 }), 1]); return mix(0.8, P); }),
  gate_iron: S(32000, ({ squeak, hit, sheet, mix, k }) => mix(1.8, [[0, squeak(0.75, k ? [[0, 760], [0.4, 1150], [0.75, 640]] : [[0, 620], [0.5, 980], [0.75, 830]], [[0, 0], [0.1, 0.25], [0.6, 0.2], [0.75, 0]], { shake: 0.06, amps: [1, 0.7, 0.5, 0.35, 0.25, 0.15] }), 0.7], [0.82, hit(sheet(210, 3800, 14, 0.4), 210, { t: 0.9, hard: 4200, noise: 0.6 }), 1.1], [0.82, thump(hit, 100, 0.1), 0.5], [0.95, hit('steel', 720, { t: 0.2, hard: 4500 }), 0.4]])),
  switch: S(44100, ({ hit, mix, k }) => mix(0.08, [[0, hit('wood', 1500 + k * 200, { t: 0.014, hard: 7000, noise: 1 }), 1], [0.012, hit('box', 520, { t: 0.02, hard: 2500 }), 0.6]])),
  fan: S(24000, ({ sr, bed, hit, whine }) => { const T = 4, rev = 17, x = bed(T, [['bp', 230, 0.5, 1], ['bp', 700, 0.6, 0.22]], 'pink'), n = x.length, m = whine(T, 100, [0.5, 0.25, 0.1]); for (let i = 0; i < n; i++) { const p = TAU * rev * i / n; x[i] = x[i] * (0.55 + 0.33 * Math.sin(p * 3) + 0.12 * Math.sin(p)) + m[i] * 0.05; } for (let i = 0; i < rev; i++) addw(x, hit('steel', 1250, { t: 0.02, hard: 3000 }), i / rev * n, 0.05); return x; }),
  tube_light: S(24000, ({ r, whine, crackle }) => { const T = 4, x = whine(T, 100, [1, 0.6, 0.5, 0.3, 0.35, 0.2, 0.25, 0.12, 0.15, 0.1, 0.1]), c = crackle(T, 7, { lo: 2500, hi: 7000, ms: 1.5, pow: 3, wrap: true }); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.3 + c[i] * 0.4; void r; return x; }),
  fridge: S(24000, ({ whine, bed, slow }) => { const T = 6, x = whine(T, 50, [0.7, 1, 0.25, 0.4, 0.1, 0.15]), b = bed(T, [['lp', 300, 0.7, 0.4]], 'pink'), e = slow(x.length, 5, 0.75, 1); for (let i = 0; i < x.length; i++) x[i] = (x[i] * 0.2 + b[i]) * e[i]; return x; }),
  clock: S(32000, ({ sr, hit }) => { const x = new Float32Array(4 * sr); for (let i = 0; i < 4; i++) { addw(x, hit('wood', i % 2 ? 1900 : 2150, { t: 0.014, hard: 6000 }), i * sr, 1); addw(x, hit('steel', 3300, { t: 0.02, hard: 7000, noise: 0 }), i * sr + 0.007 * sr, 0.2); addw(x, hit('box', 420, { t: 0.02, hard: 1500 }), i * sr, 0.3); } return x; }),
  fridge_door: S(32000, ({ hit, air, r, mix }) => { const P = [[0, hit('skin', 160, { t: 0.05, hard: 900, noise: 1.2 }), 0.9], [0.01, air(0.2, [[0, 0.8], [0.2, 0]], 500, { q: 0.5 }), 0.4]]; for (let i = 0; i < 5; i++) P.push([0.1 + r() * 0.25, hit('glass', r.r(1300, 2100), { t: 0.09, hard: 6000 }), r.r(0.15, 0.4)]); return mix(0.6, P); }),
  bed: S(32000, ({ creak, air, mix, pick }) => mix(0.9, [[0, creak(0.45, pick([[[0, 22], [0.25, 60], [0.45, 30]], [[0, 50], [0.45, 24]], [[0, 30], [0.2, 85], [0.45, 40]]]), { body: [[290, 1, 0.05], [640, 0.8, 0.04], [1300, 0.4, 0.02]] }), 3], [0.06, cloth(air, 0.4, 900), 0.4], [0.55, creak(0.2, [[0, 60], [0.2, 34]]), 1.6]])),
  curtain: S(44100, ({ hit, air, r, mix }) => { const P = [[0, cloth(air, 0.6, 1500), 0.6]]; let t = 0.05; for (let i = 0; i < 11; i++) { P.push([t, hit('steel', r.r(2600, 3600), { t: 0.05, hard: 8000, noise: 0.3 }), r.r(0.2, 0.5)]); t += r.r(0.025, 0.07); } return mix(0.75, P); }),
  window_open: S(32000, ({ hit, creak, r, mix }) => { const P = [[0, hit('steel', 700, { t: 0.08, hard: 4000, noise: 0.5 }), 0.6], [0.12, creak(0.35, [[0, 40], [0.35, 85]]), 2.4]]; for (let i = 0; i < 9; i++) P.push([0.3 + i * 0.03 + r() * 0.012, hit('wood', r.r(420, 640), { t: 0.03, hard: 2600 }), r.r(0.3, 0.7)]); P.push([0.68, hit('wood', 210, { t: 0.1, hard: 1500, noise: 0.5 }), 1]); return mix(0.95, P); }),
  window_close: S(32000, ({ hit, creak, r, mix }) => { const P = [[0, creak(0.3, [[0, 80], [0.3, 40]]), 2.2], [0.32, hit('wood', 195, { t: 0.11, hard: 1600, noise: 0.6 }), 1.2], [0.36, hit('wood', 220, { t: 0.09, hard: 1500 }), 0.6], [0.62, hit('steel', 640, { t: 0.08, hard: 4200, noise: 0.6 }), 0.7]]; for (let i = 0; i < 8; i++) P.push([0.33 + r() * 0.12, hit('wood', r.r(420, 640), { t: 0.03, hard: 2600 }), r.r(0.15, 0.4)]); return mix(0.85, P); }),
  tap: S(32000, ({ sr, bed, bubbles }) => { const T = 6, h = bed(T, [['bp', 1500, 0.4, 0.45], ['hp', 3500, 0.7, 0.10]]), b = bubbles(T, 330, { lo: 330, hi: 1500, pow: 2.3, wrap: true }); for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.42 + b[i] * 0.8; return around(h, (z) => { filt(z, sr, 'pk', 520, 3, 7); filt(z, sr, 'pk', 1260, 4, 4); }); }),
  shower: S(32000, ({ sr, bed, crackle, bubbles }) => { const T = 6, h = bed(T, [['bp', 3200, 0.35, 0.8], ['bp', 900, 0.5, 0.3]]), c = crackle(T, 2200, { lo: 900, hi: 6500, ms: 1.6, pow: 3.5, wrap: true }), b = bubbles(T, 140, { lo: 500, hi: 2400, wrap: true }); for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.6 + c[i] * 0.8 + b[i] * 0.4; void sr; return h; }),
  bath_mug: S(32000, ({ air, bubbles, crackle, hit, mix, k }) => mix(1.35, [[0, bubbles(0.14, 160, { lo: 280, hi: 700 }), 0.6], [0.26, air(0.7, [[0, 0], [0.05, 1], [0.35, 0.7], [0.7, 0]], [[0, 700 + k * 80], [0.2, 1700], [0.7, 900]], { q: 0.35 }), 0.8], [0.3, crackle(0.95, [[0, 1500], [0.4, 700], [0.95, 10]], { lo: 900, hi: 5200, ms: 2, pow: 3 }), 0.8], [0.3, bubbles(0.8, [[0, 260], [0.8, 10]], { lo: 380, hi: 1900 }), 0.7], [0, hit('box', 420, { t: 0.05, hard: 1500 }), 0.3]])),
  drip: S(32000, ({ sr, mix, pick }) => { const x = new Float32Array(Math.ceil(0.35 * sr)); const f = pick([980, 1180, 860, 1340]); bubble(x, sr, 0.004, f, 1, 0.35); bubble(x, sr, 0.035, f * 1.42, 0.35, 0.3); return mix(0.6, [[0, x, 1], [0.09, x, 0.16], [0.17, x, 0.08]]); }),
  alarm_clock: S(44100, ({ hit, mix, beep, k }) => { const P = []; if (k) { for (let i = 0; i < 8; i++) P.push([Math.floor(i / 4) * 0.72 + (i % 4) * 0.12, beep(0.07, 2050, { amps: [1, 0, 0.3, 0, 0.12] }), 0.6]); return mix(1.5, P); } for (let i = 0; i < 38; i++) P.push([i * 0.043, hit('bell', i % 2 ? 1720 : 1900, { t: 0.35, hard: 9000, noise: 0.3, twin: 0.002 }), 0.5]); return mix(2.1, P); }),
  clothes: S(24000, ({ air, crackle, mix, k }) => mix(1.0, [[0, cloth(air, 0.35, 1300), 1], [0.3, cloth(air, 0.3, 1000 + k * 200), 0.8], [0.62, cloth(air, 0.32, 1500), 0.9], [0, crackle(0.9, 200, { lo: 900, hi: 4000, pow: 4 }), 0.3]])),
  almirah: S(32000, ({ hit, squeak, sheet, mix, k }) => mix(1.3, [[0, hit('steel', 520, { t: 0.1, hard: 3600, noise: 0.8 }), 0.9], [0.1, hit(sheet(130, 2600, 14, 0.5), 130, { t: 0.4, hard: 2200, noise: 0.5 }), 1], [0.2, squeak(0.6, k ? [[0, 540], [0.6, 820]] : [[0, 880], [0.6, 560]], [[0, 0], [0.15, 0.16], [0.6, 0]], { shake: 0.05 }), 0.7], [0.85, hit(sheet(120, 2400, 12, 0.5), 120, { t: 0.35, hard: 1800, noise: 0.4 }), 0.6]])),
  mosquito: S(32000, ({ whine, slow }) => { const T = 7, n = Math.round(T * 32000), w = slow(n, 9, -4, 4), x = whine(T, 545, [1, 0.75, 0.6, 0.4, 0.3, 0.2, 0.12, 0.08], w), e = slow(n, 7, 0, 1); for (let i = 0; i < n; i++) x[i] *= 0.08 + e[i] * e[i] * e[i]; return x; }),
  radio: S(24000, ({ sr, crackle, speaker }) => { const x = speaker(song().slice(), { lo: 330, hi: 3400, drive: 1.3, res: 1100 }), c = crackle(x.length / sr, 25, { lo: 1200, hi: 4500, ms: 1, pow: 4, wrap: true }); for (let i = 0; i < x.length; i++) x[i] += c[i] * 0.12; return x; }),
  tv: S(24000, ({ sr, r, bed, slow }) => { const T = 15, n = T * sr, cr = bed(T, [['bp', 700, 0.5, 1], ['bp', 1800, 0.5, 0.4]], 'pink'), e = slow(n, 6, 0.12, 1), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = cr[i] * (0.25 + e[i] * e[i] * 1.6); const q = { f0: 142, size: 1.02, range: 7, rate: 7.4, press: 0.4 }; let t = 0.3; while (t < T - 2.4) { const k = Math.floor(t / T * n), hot = e[k], m = mumble(sr, r, { ...q, f0: 135 + hot * 70, syl: 7 + r.i(7), end: hot > 0.6 ? '!' : r.pick(['.', ',']) }); addw(x, m, t * sr, 0.16 + hot * 0.06); t += m.length / sr + r.r(0.12, 0.6); } return around(x, (z) => { filt(z, sr, 'hp', 220, 0.7); filt(z, sr, 'pk', 900, 1, 4); wallOff(z, sr, 1500); }); }),
  harmonium: S(32000, ({ sr, r }) => { const T = 15.2, x = new Float32Array(Math.round(T * sr)), M = [57, 59, 61, 62, 64, 66, 68, 69, 69, 68, 66, 64, 62, 61, 59, 57, -1, 57, 61, 59, 62, 61, 64, 62, 66, -1, 62, 66, -1, 64, 68, 69, -1]; let t = 0.05; for (const m of M) { const d = 0.42 + r.s() * 0.03; if (m > 0) addw(x, harmonium(m, 0.6, sr, r, { sec: d })[0], t * sr, 1); t += m > 0 ? d : 0.5; if (t > T - 0.8) break; } return x; }),
  umbrella_open: S(32000, ({ hit, scrape, air, mix }) => mix(0.7, [[0, hit('steel', 1500, { t: 0.03, hard: 6000, noise: 0.5 }), 0.5], [0.05, scrape(0.16, [[0, 0], [0.03, 0.7], [0.16, 0.9]], [[0, 1700], [0.16, 3200]], { q: 1.2 }), 0.5], [0.2, hit('skin', 96, { t: 0.12, ms: 5, hard: 900, noise: 1.3 }), 1.2], [0.2, air(0.2, [[0, 1], [0.2, 0]], [[0, 1100], [0.2, 400]], { q: 0.4 }), 0.9], [0.22, hit('steel', 1150, { t: 0.07, hard: 5000 }), 0.4]])),
  umbrella_close: S(32000, ({ hit, scrape, air, mix }) => mix(0.7, [[0, hit('steel', 1300, { t: 0.03, hard: 5000 }), 0.4], [0.03, scrape(0.2, [[0, 0], [0.04, 0.7], [0.2, 0.3]], [[0, 3000], [0.2, 1500]], { q: 1.1 }), 0.5], [0.08, cloth(air, 0.35, 1300), 0.9], [0.34, hit('steel', 900, { t: 0.05, hard: 4000 }), 0.6]])),
  lift_ding: S(44100, ({ hit }) => hit([[1, 1, 1], [2.0, 0.35, 0.6], [2.76, 0.25, 0.5], [5.4, 0.1, 0.3]], 1760, { t: 1.4, hard: 6000, noise: 0.05, twin: 0.001 })),
  escalator: S(24000, ({ r, whine, bed, hit }) => { const T = 5, x = whine(T, 73, [0.8, 0.6, 0.3, 0.3, 0.15, 0.2]), b = bed(T, [['bp', 240, 0.5, 0.6], ['bp', 1400, 0.6, 0.1]], 'pink'); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.10 + b[i]; for (let i = 0; i < 15; i++) addw(x, hit('steel', r.r(500, 800), { t: 0.06, hard: 2400 }), (i / 15) * x.length, 0.16); return x; }),
};

// ---- body
const foot = (parts) => S(parts.sr || 32000, (q) => { const gap = (parts.gap || 0.075) * q.r.r(0.85, 1.2), P = []; for (const [w, t, g] of [['heel', 0, 1], ['toe', gap, parts.toe ?? 0.5]]) for (const [x, a] of parts.f(q, w)) P.push([t, x, a * g * q.r.r(0.85, 1.1)]); return q.mix(parts.len || 0.34, P); });
const BODY_FX = {
  jump: S(24000, ({ air, hit, mix }) => mix(0.35, [[0, thump(hit, 105, 0.07, 500), 0.8], [0.02, cloth(air, 0.26, 1200), 0.7]])),
  land: S(24000, ({ air, hit, crackle, mix, k }) => mix(0.4, [[0, thump(hit, 74, 0.15, 480), 1.5], [0.022, thump(hit, 92, 0.1, 600), 0.8], [0, crackle(0.12, [[0, 1500], [0.12, 0]], { lo: 1000, hi: 5000, pow: 3 }), 0.6], [0.03, cloth(air, 0.2, 1000 + k * 150), 0.5]])),
  sit: S(24000, ({ air, creak, hit, mix, k }) => mix(0.65, [[0, cloth(air, 0.34, 1000), 1], [0.2, thump(hit, 118, 0.07, 400), 0.7], [0.24, creak(0.22, [[0, 60 + k * 15], [0.22, 28]]), 1]])),
  stand: S(24000, ({ air, creak, mix, k }) => mix(0.5, [[0, creak(0.16, [[0, 30], [0.16, 60 + k * 10]]), 0.8], [0.06, cloth(air, 0.34, 1300), 1]])),
  clap: S(32000, ({ air, hit, mix, pick }) => { const f = pick([1050, 1250, 920, 1140]); return mix(0.3, [[0, hit([[1, 1, 1], [1.9, 0.6, 0.7], [2.8, 0.4, 0.5]], f, { t: 0.018, hard: 6000, noise: 2 }), 1], [0.007, air(0.05, [[0, 0.8], [0.05, 0]], f * 1.6, { q: 0.6 }), 0.6], [0.045, air(0.1, [[0, 0.1], [0.1, 0]], f, { q: 0.5 }), 0.5]]); }),
  cough: S(24000, ({ sr, r, k }) => cough(sr, r, [{ f0: 118, size: 1 }, { f0: 98, size: 0.97 }, { f0: 210, size: 1.15 }][k])),
  breath: S(24000, ({ sr, r, k }) => { const T = 1.9, n = T * sr, o = new Float32Array(n); for (let i = 0; i < 3; i++) { const a = speak(sr, r, { f0: 100, breath: 1, size: 1.02 }, [{ c: '', v: i % 2 ? 'x' : 'e', d: 0.01, f0: [100, 100], a: 0 }]); void a; } const w = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, c = (t % 0.62) / 0.62, inn = c < 0.42, e = inn ? Math.sin(Math.PI * c / 0.42) : Math.sin(Math.PI * (c - 0.42) / 0.58) * 0.8; w[i] = r.s() * e; } const a = w.slice(), b = w.slice(); filt(a, sr, 'bp', 1150 + k * 100, 1.6); filt(b, sr, 'bp', 2600, 2); for (let i = 0; i < n; i++) o[i] = a[i] + b[i] * 0.35; return o; }),
  step_road: foot({ f: ({ hit, crackle, air, k }, w) => (w === 'heel' ? [[hit('box', 112 + k * 4, { t: 0.05, ms: 4, hard: 700, noise: 0.8 }), 1], [crackle(0.05, 1500, { lo: 1300, hi: 6000, ms: 1.5, pow: 3 }), 0.5]] : [[air(0.07, [[0, 0], [0.015, 0.6], [0.07, 0]], [[0, 1500], [0.07, 2600]], { q: 0.5 }), 0.8], [crackle(0.06, 1300, { lo: 1500, hi: 6500, ms: 1.2, pow: 3 }), 0.5]]) }),
  step_path: foot({ f: ({ hit, crackle, k }, w) => (w === 'heel' ? [[hit('wood', 310 + k * 12, { t: 0.03, ms: 2, hard: 2200, noise: 0.7 }), 0.8], [hit('box', 118, { t: 0.05, hard: 600, noise: 0.6 }), 0.8]] : [[hit('wood', 420 + k * 9, { t: 0.02, hard: 2600, noise: 0.9 }), 0.7], [crackle(0.05, 900, { lo: 1500, hi: 6000, ms: 1.2 }), 0.4]]) }),
  step_dirt: foot({ f: ({ hit, air, crackle }, w) => (w === 'heel' ? [[hit('box', 92, { t: 0.06, ms: 7, hard: 380, noise: 1 }), 1], [air(0.09, [[0, 0], [0.02, 0.6], [0.09, 0]], 700, { q: 0.5 }), 0.6]] : [[air(0.1, [[0, 0], [0.03, 0.7], [0.1, 0]], [[0, 700], [0.1, 1300]], { q: 0.5 }), 0.7], [crackle(0.08, 600, { lo: 800, hi: 3500 }), 0.5]]) }),
  step_grass: foot({ gap: 0.09, toe: 0.8, f: ({ air, hit, crackle }, w) => (w === 'heel' ? [[air(0.14, [[0, 0], [0.04, 1], [0.14, 0]], [[0, 1700], [0.14, 3600]], { q: 0.5 }), 0.7], [hit('box', 96, { t: 0.05, hard: 320 }), 0.5]] : [[air(0.15, [[0, 0], [0.05, 0.8], [0.15, 0]], [[0, 2600], [0.15, 4400]], { q: 0.5 }), 0.6], [crackle(0.1, 700, { lo: 2000, hi: 7000, ms: 1.5 }), 0.4]]) }),
  step_mud: foot({ gap: 0.14, toe: 0.8, len: 0.45, f: ({ bubbles, air, hit }, w) => (w === 'heel' ? [[hit('box', 100, { t: 0.07, ms: 8, hard: 420, noise: 1.2 }), 0.9], [bubbles(0.12, 160, { lo: 160, hi: 700, xi: 0.4 }), 1]] : [[bubbles(0.14, 140, { lo: 260, hi: 1100, xi: 0.5 }), 0.9], [air(0.12, [[0, 0], [0.06, 0.6], [0.12, 0]], [[0, 500], [0.12, 1500]], { q: 1 }), 0.6]]) }),
  step_water: foot({ gap: 0.1, toe: 0.7, len: 0.55, f: ({ air, bubbles, crackle }, w) => (w === 'heel' ? [[air(0.16, [[0, 0], [0.015, 1], [0.16, 0]], [[0, 900], [0.05, 2300], [0.16, 1300]], { q: 0.4 }), 0.9], [bubbles(0.28, [[0, 340], [0.28, 20]], { lo: 420, hi: 2400 }), 0.8], [crackle(0.35, [[0, 700], [0.35, 0]], { lo: 1500, hi: 7000, ms: 1.4 }), 0.6]] : [[air(0.13, [[0, 0], [0.03, 0.7], [0.13, 0]], 1900, { q: 0.4 }), 0.7], [bubbles(0.22, 160, { lo: 600, hi: 2600 }), 0.6]]) }),
  step_metal: foot({ len: 0.7, f: ({ hit, sheet, k }, w) => (w === 'heel' ? [[hit(sheet(88, 2800, 16, 0.55), 88 + k * 3, { t: 0.42, hard: 1500, noise: 0.6 }), 1], [hit('steel', 900 + k * 30, { t: 0.05, hard: 3500, noise: 0.6 }), 0.3]] : [[hit(sheet(130, 3200, 12, 0.5), 130, { t: 0.25, hard: 2000, noise: 0.5 }), 0.8]]) }),
  step_wood: foot({ len: 0.42, f: ({ hit, creak, r, k }, w) => (w === 'heel' ? [[hit('box', 138 + k * 5, { t: 0.10, ms: 4, hard: 900, noise: 0.6 }), 1], [hit('wood', 390, { t: 0.04, hard: 1800 }), 0.4]] : [[hit('box', 165 + k * 4, { t: 0.07, hard: 1100, noise: 0.6 }), 0.8], ...(r() < 0.35 ? [[creak(0.12, [[0, 60], [0.12, 30]]), 0.9]] : [])]) }),
  step_tile: foot({ f: ({ hit, air, k }, w) => (w === 'heel' ? [[hit('wood', 760 + k * 25, { t: 0.02, ms: 1, hard: 4200, noise: 0.8 }), 0.7], [hit('box', 132, { t: 0.04, hard: 600 }), 0.7]] : [[hit('wood', 980 + k * 20, { t: 0.014, hard: 4200, noise: 0.8 }), 0.6], [air(0.06, [[0, 0.3], [0.06, 0]], 2600, { q: 0.6 }), 0.4]]) }),
  step_gravel: foot({ toe: 0.8, len: 0.42, f: ({ crackle, hit }, w) => [[crackle(0.15, [[0, 2600], [0.05, 1800], [0.15, 100]], { lo: 700, hi: 5000, ms: 4, pow: 2.6 }), w === 'heel' ? 1 : 0.8], [hit('box', 105, { t: 0.05, hard: 500 }), 0.5]] }),
  step_leaves: foot({ toe: 0.8, len: 0.45, f: ({ crackle, air, hit }, w) => [[crackle(0.18, [[0, 1600], [0.06, 1200], [0.18, 50]], { lo: 1600, hi: 8500, ms: 2.4, pow: 2.8 }), 1], [air(0.16, [[0, 0], [0.04, 0.4], [0.16, 0]], 3000, { q: 0.5 }), 0.5], ...(w === 'heel' ? [[hit('box', 95, { t: 0.04, hard: 350 }), 0.4]] : [])] }),
  step_stairs: foot({ gap: 0.1, f: ({ hit, air, k }, w) => (w === 'heel' ? [[hit('wood', 270 + k * 11, { t: 0.04, ms: 2, hard: 1900, noise: 0.8 }), 0.9], [hit('box', 104, { t: 0.06, hard: 520, noise: 0.6 }), 0.9]] : [[air(0.08, [[0, 0], [0.02, 0.6], [0.08, 0]], [[0, 1200], [0.08, 2400]], { q: 0.5 }), 0.8]]) }),
};
void add; void flat; void lp1; void rng; void TAU; void babble;

$18 = { HOUSE: HOUSE, BODY_FX: BODY_FX }; __reg["src/audio/dsp/fx_house.js"] = $18;
}
// ---- src/audio/dsp/amb_nature.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const env = $0.env; const filt = $0.filt; const flat = $0.flat; const glide = $0.glide; const harm = $0.harm; const hp1 = $0.hp1; const lp = $0.lp; const lp1 = $0.lp1; const mulEnv = $0.mulEnv; const pink = $0.pink; const resonate = $0.resonate; const ring = $0.ring; const sweep = $0.sweep; const white = $0.white; const S = $5.S; const addw = $5.addw; const around = $5.around; const bubble = $5.bubble; const speak = $1.speak;
// Birds, animals, insects, weather and water. Entry: S(sample rate, toolbox => buffer); k is the variant.
  

// ---- birds: a syrinx is close to a sine with a fast, exact pitch
const whistle = (sr, pts, g, { h2 = 0.12, trill = 0, tr = 0, rough = 0, r = null } = {}) => { const T = pts[pts.length - 1][0], n = Math.ceil(T * sr), F = glide(n, sr, pts); if (trill) for (let i = 0; i < n; i++) F[i] *= 1 + trill * Math.sin(TAU * tr * i / sr); const o = harm(F, sr, [1, h2, h2 * 0.4]); if (rough) for (let i = 0; i < n; i++) o[i] *= 1 - rough + rough * r(); return mulEnv(o, env(n, sr, g || [[0, 0], [Math.min(0.02, T * 0.2), 1], [T * 0.7, 0.8], [T, 0]], 'cos')); };
// a harsh caw: many harmonics, a flutter in the pitch, two bands of throat
const caw = (sr, r, f, T, { b1 = 1380, b2 = 2650, flutter = 0.045, breath = 0.35 } = {}) => { const n = Math.ceil(T * sr), F = glide(n, sr, [[0, f * 0.92], [T * 0.2, f * 1.16], [T * 0.65, f * 1.06], [T, f * 0.78]]); let w = 0; for (let i = 0; i < n; i++) { if ((i & 63) === 0) w = w * 0.6 + r.n() * flutter; F[i] *= 1 + w + 0.03 * Math.sin(TAU * 71 * i / sr); } const o = harm(F, sr, Array.from({ length: 18 }, (_, k) => 1 / Math.pow(k + 1, 0.45))), h = white(n, r); for (let i = 0; i < n; i++) o[i] = o[i] * (0.75 + 0.25 * Math.sin(TAU * 83 * i / sr)) + h[i] * breath; const a = filt(o.slice(), sr, 'bp', b1, 2.4), b = filt(o.slice(), sr, 'bp', b2, 2.6), c = filt(o, sr, 'bp', 4200, 2); for (let i = 0; i < n; i++) a[i] = a[i] + b[i] * 0.8 + c[i] * 0.22; return mulEnv(a, env(n, sr, [[0, 0], [0.018, 0.9], [T * 0.3, 1], [T * 0.8, 0.7], [T, 0]])); };
const bark = (sr, r, f, T = 0.16, size = 1) => { const n = Math.ceil(T * sr), F = glide(n, sr, [[0, f * 0.8], [T * 0.22, f * 1.25], [T, f * 0.62]]); for (let i = 0; i < n; i++) F[i] *= 1 + 0.05 * Math.sin(TAU * 47 * i / sr) + r.s() * 0.02; const o = harm(F, sr, Array.from({ length: 14 }, (_, k) => 1 / Math.pow(k + 1, 0.6))), h = white(n, r); for (let i = 0; i < n; i++) o[i] += h[i] * 0.5; const a = filt(o.slice(), sr, 'bp', 760 * size, 1.8), b = filt(o.slice(), sr, 'bp', 1500 * size, 2.2), c = filt(o, sr, 'bp', 2900 * size, 2.2); for (let i = 0; i < n; i++) a[i] = a[i] + b[i] * 0.8 + c[i] * 0.3; return mulEnv(a, env(n, sr, [[0, 0], [0.012, 1], [T * 0.45, 0.8], [T, 0]])); };
const far = (x, sr, f) => { lp(x, sr, f, 2); hp1(x, sr, 180); return x; };
const series = (r, n, gap, jit = 0.15) => { const o = []; let t = 0; for (let i = 0; i < n; i++) { o.push(t); t += gap * (1 + r.s() * jit); } return o; };

const NATURE = {
  crow: S(32000, ({ sr, r, mix, k }) => { const f = 425 + k * 17, n = 2 + (k % 3), T = 0.27 + r() * 0.06; return mix(n * 0.52 + 0.2, series(r, n, 0.5).map((t, i) => [t, caw(sr, r, f * (1 + r.s() * 0.03), T * (i === n - 1 ? 1.15 : 1)), 1 - i * 0.08])); }),
  crows: S(32000, ({ sr, r, mix }) => { const P = []; for (let b = 0; b < 4; b++) { const f = r.r(390, 540); let t = r() * 0.7; for (let i = 0; i < 6; i++) { P.push([t, caw(sr, r, f * (1 + r.s() * 0.05), r.r(0.16, 0.34), { flutter: 0.07, breath: 0.5 }), r.r(0.35, 1)]); t += r.r(0.26, 0.62); if (t > 3) break; } } return mix(3.6, P); }),
  koel: S(24000, ({ sr, mix, k }) => { const P = []; let t = 0; for (let i = 0; i < 6; i++) { const u = 1 + i * 0.045 + k * 0.03; P.push([t, whistle(sr, [[0, 840 * u], [0.10, 960 * u], [0.17, 930 * u]], [[0, 0], [0.05, 0.6], [0.17, 0.1]], { h2: 0.10 }), 0.5 + i * 0.09], [t + 0.17, whistle(sr, [[0, 960 * u], [0.12, 1280 * u], [0.26, 1400 * u], [0.42, 1180 * u]], [[0, 0.1], [0.10, 1], [0.3, 0.9], [0.42, 0]], { h2: 0.14 }), 0.55 + i * 0.09]); t += 0.92 - i * 0.03; } return mix(t + 0.1, P); }),
  doel: S(44100, ({ sr, r, mix }) => { const P = []; let t = 0, f = r.r(2700, 3300); for (let i = 0; i < 6 + r.i(3); i++) { const d = r.r(0.07, 0.22), a = f * r.r(0.85, 1.25), b = a * r.r(0.8, 1.3); P.push([t, whistle(sr, [[0, a], [d * 0.5, (a + b) / 2 * r.r(0.95, 1.1)], [d, b]], null, { trill: r() < 0.25 ? 0.06 : 0, tr: 30, h2: 0.07 }), r.r(0.5, 1)]); t += d + r.r(0.03, 0.12); f *= r.r(0.93, 1.09); } return mix(t + 0.05, P); }),
  sparrows: S(44100, ({ sr, r, mix }) => { const P = []; for (let i = 0; i < 17; i++) { const f = r.r(3300, 4900), d = r.r(0.05, 0.1); P.push([r() * 2.2, whistle(sr, [[0, f * 0.85], [d * 0.35, f * 1.18], [d, f * 0.8]], null, { h2: 0.3 }), r.r(0.2, 1)]); } return mix(2.45, P); }),
  mynah: S(44100, ({ sr, r, mix }) => { const P = []; let t = 0; for (let g = 0; g < 3; g++) { const f = r.r(1700, 2600), n = 2 + r.i(3), c = r(); for (let i = 0; i < n; i++) { if (c < 0.4) P.push([t, caw(sr, r, f * 0.45, 0.12, { b1: 2100, b2: 3700, flutter: 0.03 }), 0.7]); else P.push([t, whistle(sr, [[0, f], [0.05, f * 1.5], [0.12, f * r.r(0.9, 1.3)]], null, { h2: 0.35 }), 0.8]); t += r.r(0.14, 0.2); } t += r.r(0.1, 0.25); } return mix(t + 0.1, P); }),
  pigeon: S(24000, ({ sr, r, mix, k }) => { const coo = (f, T, g) => { const x = whistle(sr, [[0, f * 0.86], [T * 0.4, f * 1.06], [T, f * 0.9]], [[0, 0], [T * 0.25, 1], [T * 0.8, 0.8], [T, 0]], { h2: 0.22 }); for (let i = 0; i < x.length; i++) x[i] *= 0.66 + 0.34 * Math.sin(TAU * 24 * i / sr); return x; }; const f = 410 + k * 22; return mix(2.5, [[0, coo(f, 0.3), 0.6], [0.4, coo(f * 1.12, 0.75), 1], [1.28, coo(f * 0.98, 0.32), 0.6], [1.68, coo(f * 1.08, 0.7), 0.85]]); void r; }),
  pigeon_wings: S(32000, ({ sr, r, air, mix }) => { const P = []; for (let b = 0; b < 4; b++) { let t = r() * 0.35, d = r.r(0.085, 0.105); const n = 9 + r.i(6); for (let i = 0; i < n; i++) { P.push([t, air(0.055, [[0, 0], [0.006, 1], [0.055, 0]], [[0, 1500], [0.055, 700]], { q: 0.5 }), Math.pow(0.86, i) * r.r(0.7, 1)], [t + 0.02, whistle(sr, [[0, 1500], [0.05, 1900]], null, {}), 0.05 * Math.pow(0.9, i)]); t += d; d *= 1.02; } } return mix(1.9, P); }),
  parakeets: S(44100, ({ sr, r, mix }) => { const P = []; for (let i = 0; i < 11; i++) { const f = r.r(2500, 3400), d = r.r(0.11, 0.2); P.push([r() * 2, whistle(sr, [[0, f], [d * 0.3, f * 1.35], [d, f * 1.05]], null, { h2: 0.5, trill: 0.05, tr: r.r(90, 140) }), r.r(0.25, 1)]); } return mix(2.3, P); }),
  dove: S(24000, ({ sr, mix, k }) => { const f = 545 + k * 25, c = (t, d, u, g) => [t, whistle(sr, [[0, f * u * 0.94], [d * 0.5, f * u * 1.03], [d, f * u * 0.95]], [[0, 0], [d * 0.3, 1], [d, 0]], { h2: 0.16 }), g], P = []; for (let i = 0; i < 3; i++) { const t = i * 1.5; P.push(c(t, 0.13, 1, 0.6), c(t + 0.17, 0.12, 0.97, 0.55), c(t + 0.36, 0.3, 1.05, 1), c(t + 0.7, 0.3, 0.98, 0.8)); } return mix(4.2, P); }),
  kite: S(44100, ({ sr, mix, k }) => { const f = 3150 + k * 160; return mix(2.6, [[0, whistle(sr, [[0, f * 1.02], [0.12, f * 1.1], [0.55, f * 0.86]], [[0, 0], [0.06, 1], [0.45, 0.7], [0.55, 0]], { h2: 0.1 }), 1], [0.58, whistle(sr, [[0, f * 0.95], [1.7, f * 0.74]], [[0, 0], [0.1, 0.8], [1.1, 0.6], [1.7, 0]], { trill: 0.055, tr: 10.5, h2: 0.1 }), 0.9]]); }),
  dog: S(32000, ({ sr, r, mix, k }) => { const f = [330, 410, 280, 460][k], z = [0.95, 1.08, 0.88, 1.2][k], n = 3 + (k % 3); return mix(n * 0.42 + 0.3, series(r, n, 0.36, 0.35).map((t, i) => [t, bark(sr, r, f * (1 + r.s() * 0.05), 0.15 + r() * 0.05, z), i % 2 ? 0.85 : 1])); }),
  dogs: S(24000, ({ sr, r, k }) => { const T = 6, o = buf(T, sr); for (let d = 0; d < 4; d++) { const f = r.r(270, 470), z = r.r(0.85, 1.2), g = r.r(0.3, 1); let t = r() * 1.5; while (t < T - 1) { add(o, bark(sr, r, f * (1 + r.s() * 0.06), 0.16, z), t * sr, g); t += r() < 0.7 ? r.r(0.3, 0.5) : r.r(0.8, 2); } } if (k) add(o, whistle(sr, [[0, 330], [0.4, 560], [1.6, 590], [2.4, 420]], [[0, 0], [0.4, 0.8], [1.8, 0.7], [2.4, 0]], { h2: 0.4, trill: 0.01, tr: 5 }), 2 * sr, 0.5); const e = o.slice(); for (const [d, g] of [[0.19, 0.45], [0.33, 0.3], [0.52, 0.2]]) add(o, e, d * sr, g); return far(o, sr, 1100); }),
  cat: S(32000, ({ sr, r, k }) => speak(sr, r, { f0: 560, size: 1.55, rough: 0.012, breath: 0.12, lazy: 0 }, k ? [{ c: 'm', v: 'i', d: 0.16, f0: [470, 560], a: 0.6 }, { c: '', v: 'E', d: 0.26, f0: [600, 760], a: 1, hold: 1 }, { c: '', v: 'a', d: 0.24, f0: [760, 640], a: 1, hold: 1 }, { c: '', v: 'u', d: 0.26, f0: [620, 430], a: 0.6 }] : [{ c: 'm', v: 'i', d: 0.12, f0: [520, 640], a: 0.7 }, { c: '', v: 'a', d: 0.2, f0: [700, 820], a: 1, hold: 1 }, { c: '', v: 'O', d: 0.18, f0: [780, 520], a: 0.8 }])),
  gecko: S(44100, ({ hit, r, mix, k }) => mix(1.6, series(r, 6 + k * 2, 0.165, 0.08).map((t, i) => [t, hit([[1, 1, 1], [1.7, 0.6, 0.7], [2.6, 0.3, 0.5]], 2300 + r.s() * 120, { t: 0.022, hard: 9000, noise: 0.3 }), 0.55 + 0.45 * Math.sin(Math.PI * (i + 0.5) / (6 + k * 2))]))),
  frog: S(24000, ({ sr, r, mix, k }) => { const croak = (f, p, T) => { const n = Math.ceil(T * sr), x = new Float32Array(n); for (let t = 0; t < T - 0.02; t += 1 / (p * (1 + r.s() * 0.04))) { const g = new Float32Array(Math.ceil(0.02 * sr)); ring(g, sr, [[f, 1, 0.014], [f * 2.05, 0.6, 0.01], [f * 3.1, 0.25, 0.008]]); add(x, g, t * sr, Math.sin(Math.PI * Math.min(1, t / T + 0.12))); } return x; }; const P = []; for (let b = 0; b < 3; b++) { const f = r.r(520, 980), p = r.r(38, 66), T = r.r(0.16, 0.34); let t = r() * 0.6; while (t < 3) { P.push([t, croak(f, p, T), r.r(0.7, 1) * (b ? 0.45 : 1)]); t += T + r.r(0.28, 0.7); } } void k; return mix(3.5, P); }),
  crickets: S(44100, ({ sr, r }) => { const T = 8, n = T * sr, o = new Float32Array(n); for (let b = 0; b < 7; b++) { const f = r.r(4150, 5300), rate = Math.round(r.r(1.7, 2.9) * T), pul = 3 + r.i(2), g = b < 2 ? 1 : r.r(0.12, 0.5), off = r(); const p = new Float32Array(Math.ceil(0.016 * sr)); for (let i = 0; i < p.length; i++) p[i] = Math.sin(TAU * f * i / sr) * Math.sin(Math.PI * i / p.length) ** 1.5; for (let c = 0; c < rate; c++) for (let j = 0; j < pul; j++) addw(o, p, ((c + off) / rate + (j * 0.026) / T + r.s() * 0.0004) * n, g * (0.7 + 0.3 * j / pul)); } const k = 6900 * T, am = 43 * T; for (let i = 0; i < n; i++) o[i] += 0.035 * Math.sin(TAU * k * i / n) * (0.5 + 0.5 * Math.sin(TAU * am * i / n)); return o; }),
  cicadas: S(44100, ({ sr, bed, slow }) => { const T = 9, x = bed(T, [['bp', 5400, 5, 1], ['bp', 6900, 6, 0.6]]), n = x.length, a = 118 * T, e = slow(n, 5, 0.12, 1), b = 9 * T; for (let i = 0; i < n; i++) x[i] *= (0.45 + 0.55 * Math.abs(Math.sin(Math.PI * a * i / n))) * e[i] * (0.8 + 0.2 * Math.sin(TAU * b * i / n)); void sr; return x; }),
  conch: S(24000, ({ sr, r, k }) => { const T = [3.0, 2.5, 3.5, 2.8][k], f = [372, 398, 346, 420][k], n = Math.ceil(T * sr), F = glide(n, sr, [[0, f * 0.72], [0.12, f * 0.93], [0.4, f], [T - 0.35, f * 1.015], [T, f * 0.86]]); for (let i = 0; i < n; i++) F[i] *= 1 + 0.004 * Math.sin(TAU * 4.6 * i / sr); const x = harm(F, sr, [1, 0.34, 0.24, 0.10, 0.06, 0.03]), h = white(n, r); sweep(h, sr, 'bp', F.map((v) => v * 2.2), 1.2); const e = env(n, sr, [[0, 0], [0.09, 0.35], [0.4, 0.85], [T * 0.6, 1], [T - 0.3, 0.75], [T, 0]], 'cos'), b = env(n, sr, [[0, 0], [0.04, 1], [0.35, 0.25], [T - 0.3, 0.2], [T, 0]]); for (let i = 0; i < n; i++) x[i] = x[i] * e[i] + h[i] * b[i] * 0.7; return x; }),
  temple_bell: S(44100, ({ hit, r, mix, k }) => { const f = 1240 + k * 170, P = []; let t = 0; for (let i = 0; i < 11; i++) { P.push([t, hit('bell', f, { t: 1.1, hard: 8000, noise: 0.12, twin: 0.0016 }), r.r(0.55, 1) * (i % 2 ? 0.8 : 1)]); t += r.r(0.17, 0.23); } return mix(t + 1, P); }),

  // ---- weather
  rain: S(32000, ({ sr, bed, crackle, bubbles, slow }) => { const T = 10, h = bed(T, [['bp', 2600, 0.3, 0.8], ['hp', 5200, 0.7, 0.22], ['lp', 420, 0.7, 0.35]]), c = crackle(T, 1700, { lo: 900, hi: 8000, ms: 1.8, pow: 4, wrap: true }), b = bubbles(T, 130, { lo: 700, hi: 3600, pow: 2.6, wrap: true }), e = slow(h.length, 9, 0.8, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.5 + c[i] * 0.85 + b[i] * 0.5) * e[i]; void sr; return h; }),
  rain_tin: S(32000, ({ sr, r, bed, slow }) => { const T = 8, n = T * sr, x = new Float32Array(n), N = 760 * T; for (let i = 0; i < N; i++) { const a = Math.pow(r(), 3.2) * 1.2 + 0.03, p = Math.floor(r() * n); x[p] += a; x[(p + 1) % n] -= a * 0.55; } const m = [[310, 0.5, 0.075], [455, 0.8, 0.07], [690, 1, 0.06], [980, 0.9, 0.05], [1370, 0.9, 0.042], [1850, 0.7, 0.035], [2600, 0.6, 0.028], [3500, 0.45, 0.022], [4800, 0.3, 0.016]].map(([f, a, d]) => [f * r.r(0.97, 1.03), a * 0.5 / (6.9 / (d * sr)) * 0.03, d]), y = around(x, (z) => resonate(z, sr, m, 0.10)), h = bed(T, [['bp', 1900, 0.35, 0.16]]), e = slow(n, 9, 0.75, 1); for (let i = 0; i < n; i++) y[i] = (y[i] + h[i] * 0.35) * e[i]; return y; }),
  rain_leaves: S(32000, ({ bed, crackle, slow }) => { const T = 9, h = bed(T, [['bp', 3300, 0.4, 0.6], ['bp', 900, 0.5, 0.2]]), c = crackle(T, 620, { lo: 700, hi: 4200, ms: 3.5, pow: 3, wrap: true }), e = slow(h.length, 9, 0.65, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.35 + c[i]) * e[i]; return h; }),
  rain_umbrella: S(32000, ({ sr, r, bed, slow }) => { const T = 7, n = T * sr, x = new Float32Array(n); for (let i = 0; i < 210 * T; i++) { const a = Math.pow(r(), 2.4) + 0.05, p = Math.floor(r() * n), L = 20 + r.i(30); for (let j = 0; j < L; j++) x[(p + j) % n] += a * Math.sin(Math.PI * j / L) * (r.s() * 0.6 + 0.4); } const y = around(x, (z) => resonate(z, sr, [[235, 0.5, 0.045], [410, 0.6, 0.035], [640, 0.6, 0.028], [980, 0.5, 0.022], [1600, 0.35, 0.014]].map(([f, a, d]) => [f, a * 0.5 / (6.9 / (d * sr)) * 0.03, d]), 0.35)), h = bed(T, [['bp', 2300, 0.35, 0.12]]), e = slow(n, 8, 0.75, 1); for (let i = 0; i < n; i++) y[i] = (y[i] + h[i] * 0.4) * e[i]; return y; }),
  rain_window: S(24000, ({ sr, bed, crackle, bubbles }) => { const T = 9, h = bed(T, [['lp', 700, 0.7, 0.9], ['bp', 1500, 0.5, 0.18]]), c = crackle(T, 26, { lo: 800, hi: 3200, ms: 5, pow: 2.2, wrap: true }), b = bubbles(T, 7, { lo: 600, hi: 1500, pow: 1.5, wrap: true }); for (let i = 0; i < h.length; i++) h[i] = h[i] * 0.32 + c[i] * 0.6 + b[i] * 0.5; void sr; return h; }),
  gutter: S(24000, ({ sr, bed, bubbles, slow }) => { const T = 7, h = bed(T, [['bp', 620, 0.6, 0.5], ['bp', 1900, 0.5, 0.18]]), b = bubbles(T, 240, { lo: 210, hi: 1100, pow: 2.2, wrap: true, xi: 0.2 }), e = slow(h.length, 11, 0.55, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.4 + b[i]) * e[i]; return around(h, (z) => { filt(z, sr, 'pk', 310, 3, 6); }); }),
  drips: S(32000, ({ sr, r }) => { const T = 9, n = T * sr, o = new Float32Array(n), S3 = [[r.r(700, 1000), 0.83], [r.r(1100, 1500), 1.31], [r.r(1500, 2300), 0.57]]; for (const [f, gap] of S3) for (let t = r() * gap; t < T; t += gap * r.r(0.8, 1.25)) { const F = f * r.r(0.94, 1.08), a = r.r(0.5, 1); bubble(o, sr, t, F, a, 0.3, true); bubble(o, sr, t + 0.03, F * 1.4, a * 0.3, 0.3, true); bubble(o, sr, t + 0.13, F, a * 0.12, 0.3, true); } for (let i = 0; i < 14; i++) bubble(o, sr, r() * T, r.r(900, 2800), r.r(0.1, 0.5), 0.3, true); return o; }),
  wind: S(24000, ({ sr, r, bed, slow }) => { const T = 12, n = T * sr, a = bed(T, [['bp', 190, 0.6, 1]], 'pink'), b = bed(T, [['bp', 430, 0.9, 1]], 'pink'), c = bed(T, [['bp', 980, 1.6, 1]], 'pink'), e = slow(n, 4, 0.25, 1), f = slow(n, 5, 0, 1), g = slow(n, 7, 0, 1); for (let i = 0; i < n; i++) a[i] = a[i] * e[i] + b[i] * f[i] * e[i] * 0.9 + c[i] * g[i] * g[i] * e[i] * 0.4; void r; return a; }),
  leaves: S(32000, ({ bed, crackle, slow }) => { const T = 11, h = bed(T, [['bp', 3600, 0.45, 0.8]]), c = crackle(T, 700, { lo: 1800, hi: 8000, ms: 2, pow: 3.4, wrap: true }), e = slow(h.length, 5, 0.06, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.4 + c[i] * 0.8) * e[i]; return h; }),
  gust: S(24000, ({ sr, r, k }) => { const T = 3.8 + k * 0.4, n = Math.ceil(T * sr), x = pink(n, r); sweep(x, sr, 'bp', glide(n, sr, [[0, 180], [T * 0.4, 620 + k * 60], [T, 200]]), 0.7); const y = white(n, r); sweep(y, sr, 'bp', glide(n, sr, [[0, 1500], [T * 0.42, 4200], [T, 1800]]), 0.6); const e = env(n, sr, [[0, 0], [T * 0.4, 1], [T * 0.55, 0.8], [T, 0]], 'cos'); for (let i = 0; i < n; i++) x[i] = (x[i] * 1.6 + y[i] * 0.16) * e[i] * (0.85 + 0.15 * Math.sin(TAU * 3.1 * i / sr)); return x; }),
  // Close thunder: the nearest part of the channel cracks, then the rest of its crooked length arrives as rumble.
  thunder: S(24000, ({ sr, r, k }) => { const T = 8, n = T * sr, o = new Float32Array(n), crack = (t, g, d, f) => { const m = Math.ceil(d * sr), x = white(m, r); lp1(x, sr, f); for (let i = 0; i < m; i++) x[i] *= Math.pow(1 - i / m, 2.2) * Math.min(1, i / 20); add(o, x, t * sr, g); }; let t = 0.02; for (let i = 0; i < 9 + k * 3; i++) { crack(t, r.r(0.5, 1) * Math.exp(-t * 2.2) * 1.5, r.r(0.03, 0.12), 5200 * Math.exp(-t * 2.5) + 500); t += r.r(0.015, 0.09) * (1 + i * 0.12); } for (let i = 0; i < 26; i++) { const u = 0.15 + 6.2 * Math.pow(r(), 1.5); crack(u, r.r(0.5, 1.6) * Math.exp(-u * 0.45), r.r(0.25, 0.9), 420 * Math.exp(-u * 0.35) + 60); } const b = pink(n, r); lp(b, sr, 110); const e = env(n, sr, [[0, 0], [0.2, 1], [1.2, 0.8], [3.5, 0.45], [6, 0.15], [T, 0]], 'cos'); for (let i = 0; i < n; i++) o[i] = o[i] * (i > n - sr ? (n - i) / sr : 1) + b[i] * e[i] * 1.7; return o; }),
  thunder_far: S(24000, ({ sr, r, k }) => { const T = 9 + k * 0.6, n = Math.ceil(T * sr), x = pink(n, r), y = x.slice(); lp(x, sr, 85, 4); lp(y, sr, 230, 4); const pts = [[0, 0]]; let t = 0.4; while (t < T - 1.2) { pts.push([t, r.r(0.15, 1) * Math.exp(-Math.pow((t / T - 0.3) / 0.42, 2))]); t += r.r(0.25, 0.8); } pts.push([T, 0]); const e = env(n, sr, pts, 'cos'); for (let i = 0; i < n; i++) x[i] = (x[i] * 1.8 + y[i] * 0.7) * e[i]; return x; }),
  // ---- water
  river: S(24000, ({ sr, r, bed, bubbles, slow }) => { const T = 12, n = T * sr, h = bed(T, [['bp', 420, 0.5, 0.5], ['bp', 1500, 0.5, 0.15]], 'pink'), e = slow(n, 9, 0.2, 1), o = new Float32Array(n); for (let w = 0; w < 11; w++) { const t0 = w * T / 11 + r.s() * 0.3, d = r.r(0.7, 1.3), b = bubbles(d, [[0, 20], [d * 0.35, 190], [d, 10]], { lo: 260, hi: 1300, pow: 2.2 }), a = bed(d, [['bp', 800, 0.5, 1]], 'pink'); for (let i = 0; i < a.length; i++) a[i] = a[i] * Math.sin(Math.PI * i / a.length) ** 2 * 0.9 + (b[i] || 0) * 0.9; addw(o, a, t0 * sr, r.r(0.5, 1)); } for (let i = 0; i < n; i++) o[i] += h[i] * e[i] * 0.7; return o; }),
  wake: S(24000, ({ bed, bubbles, slow }) => { const T = 8, h = bed(T, [['bp', 700, 0.4, 0.8], ['bp', 2300, 0.4, 0.3]]), b = bubbles(T, 260, { lo: 300, hi: 1800, pow: 2.3, wrap: true }), e = slow(h.length, 10, 0.55, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.45 + b[i] * 0.7) * e[i]; return h; }),
};
void flat; void lp1;

$19 = { NATURE: NATURE }; __reg["src/audio/dsp/amb_nature.js"] = $19;
}
// ---- src/audio/dsp/amb_city.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const env = $0.env; const filt = $0.filt; const hp1 = $0.hp1; const lp = $0.lp; const lp1 = $0.lp1; const pink = $0.pink; const rng = $0.rng; const room = $0.room; const S = $5.S; const addw = $5.addw; const around = $5.around; const bubbles = $5.bubbles; const drum = $14.drum; const babble = $1.babble; const call = $1.call; const laugh = $1.laugh; const mumble = $1.mumble; const person = $1.person; const TOOLS = $9.TOOLS; const HOUSE = $18.HOUSE;
// The city's people: kitchens heard from the lane, sellers, children, crowds, the festival. No words anywhere, and nothing sacred is recited.
  
  

const thump = (hit, f, t = 0.12, hard = 420) => hit('box', f, { t, ms: 6, hard, noise: 0.7 });
const steel = (hit, f, t, o = {}) => hit('steel', f, { t, hard: 6000, noise: 0.25, spread: 0.03, twin: 0.004, ...o });
const wet = (x, sr, sec, size, mixIn) => room(x, sr, sec, size, 0.4, mixIn, sec * 0.7)[0];
const slap = (x, sr, d, g) => { const y = x.slice(); add(x, y, d * sr, g); add(x, y, d * 1.9 * sr, g * 0.45); return x; }; // echo off the houses opposite
const feet = (r, hit, o, sr, n, lvl) => { for (let i = 0; i < n; i++) addw(o, hit(r() < 0.6 ? 'box' : 'wood', r.r(110, 420), { t: r.r(0.02, 0.05), ms: 3, hard: r.r(600, 2200), noise: 0.8 }), r() * o.length, lvl * Math.pow(r(), 1.6)); void sr; };

// dhak rhythms: [stroke, unit, level]; unit = an eighth of a 6/8 bar
const dhakLoop = (sr, r, { u = 0.164, bars = 8, slow = 0 } = {}) => { const T = bars * 6 * u, n = Math.round(T * sr), o = new Float32Array(n), cache = {}; const st = (name, v) => { const k = name + Math.round(v * 5); if (!cache[k]) cache[k] = [0, 1].map(() => drum(name, v, sr, r)[0]); return cache[k][r.i(2)]; }; const pat = slow ? [["dhak", 0, 0.8], ['dhak_l', 3, 0.45], ['dhak_r', 5, 0.3], ['dhak', 6, 0.65], ['dhak_r', 8, 0.3], ['dhak_l', 9, 0.5]] : [['dhak', 0, 1], ['dhak_r', 2, 0.55], ['dhak_r', 3, 0.6], ['dhak_l', 4, 0.7], ['dhak_r', 5, 0.5], ['dhak', 6, 0.85], ['dhak_r', 7, 0.45], ['dhak_r', 8, 0.55], ['dhak', 9, 0.7], ['dhak_r', 11, 0.5]], roll = [['dhak', 0, 1], ['dhak_r', 1, 0.6], ['dhak_r', 2, 0.65], ['dhak', 3, 0.85], ['dhak_r', 4, 0.7], ['dhak_r', 5, 0.75], ['dhak', 6, 1], ['dhak_r', 7, 0.7], ['dhak', 8, 0.8], ['dhak', 9, 0.9], ['dhak_r', 10, 0.75], ['dhak_r', 11, 0.8]];
  for (let p = 0; p < (slow ? 2 : 3); p++) for (let b = 0; b < bars / 2; b++) for (const [s, t, v] of !slow && b === bars / 2 - 1 ? roll : pat) { if (p && r() < 0.18) continue; addw(o, st(s, Math.min(1, v * (p ? 0.8 : 1))), (b * 12 + t) * u * sr + (p * 0.011 + Math.abs(r.n()) * 0.006) * sr, p ? 0.62 : 1); }
  for (let b = 0; b < bars; b++) for (const [t, v] of slow ? [[0, 0.5]] : [[0, 0.8], [2, 0.45], [3, 0.6], [5, 0.4]]) if (!slow || b % 2 === 0) addw(o, st('kansar', v), (b * 6 + t) * u * sr + r.s() * 0.004 * sr, 0.30); return o; };
const bang = (sr, r, T, f, lowf) => { const n = Math.ceil(T * sr), x = new Float32Array(n), b = pink(n, r); lp1(b, sr, lowf); for (let i = 0; i < n; i++) { const t = i / sr; x[i] = r.s() * Math.exp(-t * 60) * 1.4 + b[i] * 4 * Math.exp(-t * 6.5 / T); } lp1(x, sr, f); return x; };

const CITY = {
  cooker: S(32000, ({ sr, r, air, hit, mix, k }) => { const T = 2.3 + k * 0.25, x = air(T, [[0, 0], [0.25, 0.25], [0.5, 1], [T - 0.5, 0.85], [T, 0]], [[0, 1800], [0.45, 3300], [T, 2900]], { q: 0.8 }), n = x.length; let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr, a = Math.max(0, Math.min(1, (t - 0.3) / 0.25, (T - t) / 0.4)); ph += (2380 + k * 160 + 90 * Math.sin(TAU * 19 * t)) / sr; x[i] = x[i] * (0.7 + 0.3 * Math.sin(TAU * 19 * t)) + Math.sin(TAU * ph) * a * 0.32; } const P = [[0, x, 1]]; for (let t = 0.32; t < T - 0.2; t += 0.053) P.push([t, hit('steel', 2100, { t: 0.02, hard: 6000, noise: 0.5 }), 0.10 + r() * 0.08]); return mix(T + 0.1, P); }),
  utensils: S(32000, ({ sr, hit, r, bubbles: bb, mix, k }) => { const P = [[0, bb(3.2, 70, { lo: 400, hi: 1600 }), 0.35]]; let t = 0.05; while (t < 2.8) { P.push([t, steel(hit, r.r(560, 1500), r.r(0.08, 0.35)), Math.pow(r(), 1.3) + 0.15]); t += r() < 0.3 ? 0.07 : r.r(0.15, 0.5); } void k; return wet(mix(3.3, P), sr, 0.5, 0.8, 0.25); }),
  school_bell: S(32000, ({ hit, mix, r }) => { const P = []; for (let i = 0; i < 7; i++) P.push([i * 0.43 + r.s() * 0.02, hit('gong', 540, { t: 1.5, ms: 1.5, hard: 4200, noise: 0.3, twin: 0.003 }), i % 2 ? 0.85 : 1]); return mix(4.4, P); }),
  hawker: S(24000, ({ sr, r, k }) => { const Q = [{ f0: 196, size: 1, nasal: 0.7, press: 0.6 }, { f0: 165, size: 0.97, nasal: 0.4, press: 0.4, rough: 0.02 }, { f0: 262, size: 1.1, nasal: 0.8, press: 0.6 }, { f0: 180, size: 1.02, nasal: 0.5, press: 0.7 }, { f0: 220, size: 1, nasal: 0.9, press: 0.5 }, { f0: 150, size: 0.95, nasal: 0.5, press: 0.3, rough: 0.025 }][k], N = [[[0, 0.18, 'O', 'l'], [3, 0.24, 'a', 'b'], [5, 1.3, 'e', 'k', 3], [0, 0.45, 'o', 'r', -2]], [[0, 0.7, 'a', '', 5], [5, 0.9, 'a', 'y', 7], [7, 0.2, 'i', 'n'], [3, 0.6, 'O', 'm', 0]], [[4, 0.16, 'E', 'p'], [4, 0.16, 'u', 'r'], [7, 0.5, 'a', 'n', 9], [4, 1.0, 'o', 'g', 0]], [[0, 0.22, 'u', 'm'], [0, 0.22, 'a', 'r'], [5, 0.24, 'i', 'k'], [7, 1.5, 'o', '', 5]], [[7, 1.0, 'e', 'y', 5], [3, 0.24, 'a', 'l'], [5, 0.24, 'u', 'b'], [0, 0.9, 'a', 'd', -3]], [[0, 0.3, 'o', 'b'], [2, 0.3, 'i', 'r'], [0, 1.4, 'a', '', -4]]][k]; const x = call(sr, r, { ...Q, tilt: 9000, breath: 0.08 }, N), o = buf(x.length / sr + 0.5, sr); add(o, x); return slap(o, sr, 0.13, 0.22); }),
  tea_call: S(24000, ({ sr, r, k }) => { const q = [{ f0: 176, size: 0.98, rough: 0.02 }, { f0: 205, size: 1.03 }, { f0: 158, size: 0.96, rough: 0.024 }][k]; const x = call(sr, r, { ...q, nasal: 0.9, press: 0.7, tilt: 9000 }, k === 1 ? [[0, 0.2, 'a', 'c'], [4, 0.5, 'e', 'y', 2], ['', 0.18, '_'], [0, 0.2, 'a', 'c'], [5, 0.75, 'e', 'y', 0]] : [[0, 0.24, 'a', 'c'], [5, 0.62, 'E', 'y', 3], ['', 0.12, '_'], [3, 0.2, 'o', 'g'], [2, 0.5, 'O', 'r', -2]]), o = buf(x.length / sr + 0.4, sr); add(o, x); return slap(o, sr, 0.09, 0.2); }),
  broom: S(32000, ({ sr, r, mix, k }) => { const P = [], n = 5 + k, d = 0.86 - k * 0.06; for (let i = 0; i < n; i++) P.push([i * d + r() * 0.04, TOOLS.sweep[1](r, sr, r.i(5)), (i % 2 ? 0.75 : 1) * r.r(0.8, 1)]); return mix(n * d + 0.5, P); }),
  tube_well: S(32000, ({ squeak, hit, bubbles: bb, air, mix, r }) => { const P = []; for (let i = 0; i < 4; i++) { const t = i * 0.86; P.push([t, squeak(0.3, [[0, 620 + r() * 40], [0.3, 880]], [[0, 0], [0.05, 0.3], [0.3, 0]], { shake: 0.05, amps: [1, 0.8, 0.6, 0.4, 0.3] }), 0.6], [t + 0.33, steel(hit, 330, 0.22, { hard: 2600 }), 0.9], [t + 0.36, squeak(0.24, [[0, 840], [0.24, 560]], [[0, 0], [0.04, 0.22], [0.24, 0]], { shake: 0.05, amps: [1, 0.8, 0.6, 0.4] }), 0.5], [t + 0.38, air(0.6, [[0, 0], [0.1, 0.8], [0.6, 0]], [[0, 700], [0.6, 1100]], { q: 0.5 }), 0.6], [t + 0.4, bb(0.55, [[0, 200], [0.55, 20]], { lo: 260, hi: 1200 }), 0.8]); } return mix(4.1, P); }),
  newspaper: S(32000, ({ hit, crackle, air, mix, r }) => { const P = []; for (let i = 0; i < 3; i++) { const t = i * 0.72 + r() * 0.08; P.push([t, thump(hit, 92 + r() * 12, 0.13, 700), 1.2], [t, air(0.08, [[0, 1], [0.08, 0]], 900, { q: 0.4 }), 0.8], [t + 0.02, crackle(0.2, [[0, 1300], [0.2, 0]], { lo: 1000, hi: 5500 }), 0.7]); } return mix(2.1, P); }),
  kids: S(24000, ({ sr, r }) => { const T = 3.6, o = buf(T, sr); for (let c = 0; c < 6; c++) { const q = person(r, { kid: 1 }); let t = r() * 1.2; for (let i = 0; i < 2; i++) { const x = r() < 0.3 ? laugh(sr, r, q, 5) : r() < 0.35 ? call(sr, r, { ...q, press: 0.5 }, [[2, 0.2, 'e', ''], [7, r.r(0.35, 0.7), 'a', 'h', 3]]) : mumble(sr, r, { ...q, f0: q.f0 * 1.15, syl: 4 + r.i(5), end: '!' }); add(o, x, t * sr, r.r(0.3, 1)); t += x.length / sr + r.r(0.1, 0.8); if (t > T - 0.8) break; } } return slap(o, sr, 0.11, 0.3); }),
  cricket_ball: S(32000, ({ sr, r, hit, mix, k }) => mix(1.9, [[0, hit('wood', 560 + k * 45, { t: 0.05, ms: 1, hard: 3200, noise: 0.8 }), 1], [0, hit('box', 210, { t: 0.06, hard: 1200 }), 0.7], [0.4, mumble(sr, r, { ...person(r, { kid: 1 }), press: 0.4, syl: 3 + k, end: '!' }), 0.10], [0.55, hit('box', 170, { t: 0.05, hard: 900 }), 0.3], [0.86, hit('box', 170, { t: 0.05, hard: 900 }), 0.18], [0.9, mumble(sr, r, { ...person(r, { kid: 1 }), syl: 4, end: '!' }), 0.07]])),
  football: S(32000, ({ hit, sheet, mix, k }) => mix(1.5, [[0, thump(hit, 112 + k * 9, 0.10, 800), 1], [0.24 + k * 0.05, hit(sheet(105, 3400, 24, 0.35), 105, { t: 0.55, ms: 4, hard: 2400, noise: 1.1 }), 1.5], [0.3 + k * 0.05, hit(sheet(150, 3000, 14, 0.4), 150, { t: 0.25, hard: 2200 }), 0.4], [0.62 + k * 0.05, thump(hit, 150, 0.06, 700), 0.35], [0.9 + k * 0.05, thump(hit, 150, 0.05, 700), 0.2]])),
  carrom: S(44100, ({ hit, r, scrape, mix, k }) => { const P = [[0, hit('wood', 1250, { t: 0.03, hard: 7000, noise: 0.5 }), 0.9], [0, hit('box', 245, { t: 0.09, hard: 1200 }), 0.6], [0.01, scrape(0.35, [[0, 0.4], [0.35, 0]], 2600, { q: 0.6, grit: 0.3 }), 0.15]]; let t = 0.05; for (let i = 0; i < 7 + k; i++) { P.push([t, hit('wood', r.r(1500, 2300), { t: 0.02, hard: 8000, noise: 0.4 }), Math.pow(0.8, i) * r.r(0.5, 1)]); t += r.r(0.02, 0.09) * (1 + i * 0.12); } if (k !== 1) P.push([t + 0.05, hit('box', 330, { t: 0.05, hard: 1500 }), 0.4], [t + 0.12, hit('wood', 900, { t: 0.02 }), 0.25]); return mix(1.2, P); }),
  loudspeaker: S(24000, ({ sr, r, k }) => { const T = 8, src = HOUSE.radio[1](r, sr, 0), o = new Float32Array(T * sr), at = Math.floor(k * 4.3 * sr); for (let i = 0; i < o.length; i++) o[i] = src[(at + i) % src.length] * Math.min(1, i / sr, (o.length - i) / sr / 1.5); filt(o, sr, 'hp', 420, 0.8); lp(o, sr, 1250, 4); const e = o.slice(); for (const [d, g] of [[0.21, 0.6], [0.37, 0.5], [0.58, 0.35], [0.83, 0.25]]) add(o, e, d * sr, g); for (let i = 0; i < o.length; i++) o[i] *= 0.7 + 0.3 * Math.sin(TAU * 0.4 * i / sr + k); return o; }),
  laugh: S(24000, ({ sr, r, k }) => { const T = 2.9, o = buf(T, sr); for (let i = 0; i < 4 + k; i++) { const q = person(r, { kid: 0, woman: 0.4 }); add(o, laugh(sr, r, q, 5 + r.i(5), { v: r.pick(['a', 'a', 'E', 'O']) }), (i * 0.12 + r() * 0.5) * sr, i ? r.r(0.35, 0.9) : 1); } return o; }),
  // ---- festival
  dhak: S(32000, ({ sr, r }) => dhakLoop(sr, r, { bars: 8 })), dhak_slow: S(32000, ({ sr, r }) => dhakLoop(sr, r, { u: 0.345, bars: 4, slow: 1 })),
  dhak_far: S(16000, ({ r }) => { const x = dhakLoop(32000, r, { bars: 8 }), y = around(x, (z) => { lp(z, 32000, 330, 4); hp1(z, 32000, 60); const e = z.slice(); for (const [d, g] of [[0.17, 0.5], [0.31, 0.35], [0.52, 0.2]]) add(z, e, d * 32000, g); }), o = new Float32Array(Math.floor(y.length / 2)); for (let i = 0; i < o.length; i++) o[i] = y[i * 2]; return o; }),
  dhak_roll: S(32000, ({ sr, r, k }) => { const T = 2.6 + k * 0.6, o = buf(T + 0.9, sr); let t = 0, i = 0; while (t < T) { const u = t / T; add(o, drum(i % 3 === 0 ? 'dhak' : 'dhak_r', Math.min(1, 0.35 + 0.6 * u + r.s() * 0.08), sr, r)[0], t * sr); t += 0.105 - 0.045 * u; i++; } add(o, drum('dhak', 1, sr, r)[0], T * sr, 1.4); add(o, drum('kansar', 0.9, sr, r)[0], T * sr, 0.5); return o; }),
  kansar: S(32000, ({ sr, r, k }) => { const o = buf(1.6, sr); add(o, drum('kansar', 0.9 - k * 0.12, sr, r)[0]); return o; }),
  firework: S(24000, ({ sr, r, k }) => { const T = 4.2, o = buf(T, sr), n = Math.ceil(0.9 * sr); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n; ph += (900 + 1500 * u + 60 * Math.sin(TAU * 31 * i / sr)) / sr; o[i] = Math.sin(TAU * ph) * 0.05 * Math.sin(Math.PI * u) + r.s() * 0.03 * u; } add(o, bang(sr, r, 1.5, 5200, 140), 0.95 * sr, 1); if (k !== 1) for (let i = 0; i < 90; i++) { const m = new Float32Array(Math.ceil(0.02 * sr)); for (let j = 0; j < m.length; j++) m[j] = r.s() * Math.exp(-j / (0.0022 * sr)); add(o, m, (1.15 + Math.pow(r(), 0.8) * 1.6) * sr, r.r(0.03, 0.22)); } else { add(o, bang(sr, r, 1, 4200, 160), 1.35 * sr, 0.6); add(o, bang(sr, r, 1, 4200, 150), 1.62 * sr, 0.7); } return slap(o, sr, 0.24, 0.3); }),
  firework_far: S(24000, ({ sr, r, k }) => { const T = 5, o = buf(T, sr), n = 3 + r.i(4); for (let i = 0; i < n; i++) add(o, bang(sr, r, 1.4, 700, 110), (0.1 + r() * 3) * sr, r.r(0.3, 1)); if (k % 2) for (let i = 0; i < 60; i++) { const m = new Float32Array(400); for (let j = 0; j < 400; j++) m[j] = r.s() * Math.exp(-j / 50); add(o, m, (1 + r() * 2) * sr, r.r(0.01, 0.06)); } lp(o, sr, 620); const e = o.slice(); for (const [d, g] of [[0.22, 0.5], [0.45, 0.35], [0.71, 0.25]]) add(o, e, d * sr, g); return o; }),
  cracker: S(32000, ({ sr, r, k }) => { const o = buf(3.4, sr); let t = 0.02; while (t < 2.4 + k * 0.3) { const m = Math.ceil(0.05 * sr), x = new Float32Array(m); for (let j = 0; j < m; j++) x[j] = r.s() * Math.exp(-j / (0.004 * sr)); lp1(x, sr, r.r(2500, 7000)); add(o, x, t * sr, r.r(0.35, 1)); t += r.r(0.012, 0.075); } return slap(o, sr, 0.10, 0.35); }),
  // ---- many people, on circles
  crowd: S(24000, ({ sr, r, bed, hit }) => { const T = 13, x = babble(sr, r, T, 26, { laughs: 0.06 }), h = bed(T, [['bp', 520, 0.6, 1]], 'pink'); feet(r, hit, x, sr, 90, 0.7); for (let i = 0; i < x.length; i++) x[i] += h[i] * 0.5; return x; }),
  market: S(24000, ({ sr, r, bed, hit, crackle }) => { const T = 15, x = babble(sr, r, T, 24, { talk: 0.65, laughs: 0.02, pitchUp: 0.1 }), h = bed(T, [['bp', 600, 0.6, 1]], 'pink'), c = crackle(T, 70, { lo: 900, hi: 5200, ms: 3, pow: 3, wrap: true }); for (let i = 0; i < 4; i++) { const q = person(r, { woman: 0.25 }); addw(x, call(sr, r, { ...q, f0: q.f0 * 1.35, press: 0.6, nasal: 0.5 }, [[0, 0.16, 'O', 'd'], [r.r(3, 6), r.r(0.3, 0.7), r.pick(['a', 'e', 'o']), r.pick(['k', 'l', 'n', 't']), 0], [0, 0.2, 'i', 'r']]), (i + r()) * T / 4 * sr, 0.55); } for (let i = 0; i < 26; i++) addw(x, r() < 0.5 ? thump(hit, r.r(90, 170), 0.08, 700) : steel(hit, r.r(500, 1300), 0.12), r() * x.length, r.r(0.6, 3)); for (let i = 0; i < x.length; i++) x[i] += h[i] * 0.6 + c[i] * 1.5; feet(r, hit, x, sr, 90, 0.8); return x; }),
  adda: S(24000, ({ sr, r }) => { const T = 16, n = T * sr, x = new Float32Array(n), P = [{ f0: 118, size: 1, range: 6, rate: 6.6, breath: 0.08 }, { f0: 96, size: 0.95, range: 4.5, rate: 5.6, rough: 0.016 }, { f0: 142, size: 1.03, range: 7.5, rate: 7.2 }]; let t = 0.1, who = 0; while (t < T - 2.3) { const y = mumble(sr, r, { ...P[who], syl: 4 + r.i(9), end: r.pick(['.', '?', '!', ',', '.']) }); addw(x, y, t * sr, [1, 0.8, 0.9][who]); if (r() < 0.22) for (let i = 0; i < 3; i++) if (i !== who) addw(x, laugh(sr, r, P[i], 3 + r.i(4)), (t + y.length / sr * 0.8 + r() * 0.2) * sr, 0.6); t += y.length / sr + r.r(-0.15, 0.45); who = (who + 1 + r.i(2)) % 3; } return x; }),
  cafe: S(24000, ({ sr, r, bed, hit }) => { const T = 14, x = babble(sr, r, T, 28, { near: 0.7, laughs: 0.08 }), h = bed(T, [['bp', 480, 0.5, 1]], 'pink'); for (let i = 0; i < 34; i++) addw(x, r() < 0.7 ? hit('glass', r.r(1900, 3200), { t: r.r(0.04, 0.12), hard: 6500 }) : steel(hit, r.r(1500, 2600), 0.08), r() * x.length, r.r(0.4, 2.2)); for (let i = 0; i < 9; i++) addw(x, thump(hit, r.r(90, 140), 0.08, 700), r() * x.length, r.r(1, 3)); const k = 17 * T / 4 * 3; for (let i = 0; i < x.length; i++) x[i] += h[i] * (0.55 + 0.18 * Math.sin(TAU * Math.round(k) * i / x.length)); return around(x, (z) => { const e = z.slice(); for (const [d, g] of [[0.031, 0.3], [0.057, 0.25], [0.089, 0.2], [0.133, 0.16], [0.197, 0.1]]) add(z, e, d * sr, g); }); }),
  office: S(24000, ({ sr, r, bed, hit }) => { const T = 13, x = babble(sr, r, T, 7, { near: 0.5, talk: 0.3 }), h = bed(T, [['bp', 300, 0.5, 1], ['bp', 1400, 0.4, 0.25]], 'pink'); lp(x, sr, 1600); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.55 + h[i] * 1.5; for (let g = 0; g < 9; g++) { let t = r() * T; for (let i = 0; i < 10; i++) { addw(x, hit('wood', r.r(1500, 2300), { t: 0.012, hard: 5000, noise: 0.7 }), t * sr, r.r(0.3, 1)); t += r.r(0.07, 0.2); } } return x; }),
  pandal: S(24000, ({ sr, r, bed, hit }) => { const T = 14, x = babble(sr, r, T, 40, { kid: 0.2, woman: 0.5, laughs: 0.08, talk: 0.65, pitchUp: 0.06 }), h = bed(T, [['bp', 700, 0.5, 1]], 'pink'); feet(r, hit, x, sr, 200, 1); for (let i = 0; i < 5; i++) { const q = person(r, { kid: 0.7 }); addw(x, call(sr, r, q, [[0, 0.18, 'e', ''], [6, r.r(0.3, 0.6), 'a', r.pick(['m', 'b', 'd']), 2]]), r() * x.length, 0.4); } for (let i = 0; i < x.length; i++) x[i] += h[i] * 1.1; return x; }),
  station_hall: S(24000, ({ sr, r, bed, hit }) => { const T = 16, x = babble(sr, r, T, 40, { near: 0.6, laughs: 0.03, pitchUp: 0.05 }), h = bed(T, [['bp', 420, 0.5, 1]], 'pink'); feet(r, hit, x, sr, 520, 1); for (let i = 0; i < 12; i++) addw(x, r() < 0.5 ? thump(hit, r.r(80, 140), 0.12, 600) : steel(hit, r.r(400, 1100), 0.2), r() * x.length, r.r(1, 3.4)); for (let i = 0; i < x.length; i++) x[i] += h[i] * 1.1; return around(x, (z) => { const e = z.slice(); lp1(e, sr, 2600); const g = rng(5); for (let i = 0; i < 26; i++) add(z, e, (0.04 + 1.5 * Math.pow(g(), 1.5)) * sr, g.s() * 0.22 * Math.exp(-i / 22)); }); }),
  platform: S(24000, ({ sr, r, bed, hit }) => { const T = 13, x = babble(sr, r, T, 8, { near: 0.5, talk: 0.35 }), h = bed(T, [['bp', 160, 0.6, 1], ['bp', 700, 0.4, 0.25]], 'pink'); lp1(x, sr, 2200); feet(r, hit, x, sr, 70, 0.9); for (let i = 0; i < x.length; i++) x[i] = x[i] * 0.7 + h[i] * 1.6; return around(x, (z) => { const e = z.slice(), g = rng(9); for (let i = 0; i < 20; i++) add(z, e, (0.05 + 1.2 * Math.pow(g(), 1.4)) * sr, g.s() * 0.24); }); }),
  tunnel: S(24000, ({ bed, slow }) => { const T = 11, x = bed(T, [['lp', 120, 0.7, 1.6], ['bp', 330, 1.2, 0.5], ['bp', 900, 0.7, 0.08]], 'pink'), e = slow(x.length, 5, 0.5, 1); for (let i = 0; i < x.length; i++) x[i] *= e[i]; return x; }),
  city: S(24000, ({ sr, r, bed, slow }) => { const T = 18, x = bed(T, [['bp', 170, 0.45, 1], ['bp', 620, 0.4, 0.28]], 'pink'), e = slow(x.length, 6, 0.7, 1); for (let i = 0; i < x.length; i++) x[i] *= e[i]; for (let i = 0; i < 15; i++) { const f = r.r(340, 560), d = r.r(0.12, 0.7), n = Math.ceil(d * sr), h = new Float32Array(n), two = r.r(1.18, 1.27); for (let j = 0; j < n; j++) { const a = Math.min(1, j / 500, (n - j) / 900), t = j / sr; h[j] = a * (Math.sin(TAU * f * t) + 0.7 * Math.sin(TAU * f * two * t) + 0.4 * Math.sin(TAU * f * 2 * t) + 0.3 * Math.sin(TAU * f * two * 2 * t)); } lp1(h, sr, 900); addw(x, h, r() * x.length, r.r(0.006, 0.03)); } return x; }),
  street: S(24000, ({ sr, r, bed }) => { const T = 16, n = T * sr, x = bed(T, [['bp', 260, 0.45, 0.8], ['bp', 1100, 0.4, 0.22]], 'pink'); for (let c = 0; c < 7; c++) { const d = r.r(3, 5.5), m = Math.ceil(d * sr), a = pink(m, r), f = r.r(55, 105), g = r.r(0.4, 1); lp1(a, sr, r.r(600, 1500)); for (let i = 0; i < m; i++) { const e = Math.sin(Math.PI * i / m) ** 2, t = i / sr; a[i] = (a[i] * 1.3 + 0.22 * Math.sin(TAU * f * (1 - 0.05 * i / m) * t) + 0.12 * Math.sin(TAU * f * 2 * (1 - 0.05 * i / m) * t)) * e * g; } addw(x, a, r() * n, 0.9); } return x; }),
  hydrant: S(24000, ({ sr, bed, slow }) => { const T = 8, r2 = rng(77), h = bed(T, [['bp', 900, 0.45, 0.7], ['bp', 2600, 0.5, 0.2]]), b = bubbles(sr, r2, T, 300, { lo: 280, hi: 1700, pow: 2.3, wrap: true }), e = slow(h.length, 12, 0.6, 1); for (let i = 0; i < h.length; i++) h[i] = (h[i] * 0.45 + b[i] * 0.8) * e[i]; return h; }),
};
void env;

$20 = { CITY: CITY }; __reg["src/audio/dsp/amb_city.js"] = $20;
}
// ---- src/audio/dsp/fx_vehicles.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const env = $0.env; const filt = $0.filt; const flat = $0.flat; const glide = $0.glide; const harm = $0.harm; const hp1 = $0.hp1; const lp1 = $0.lp1; const mulEnv = $0.mulEnv; const pink = $0.pink; const sweep = $0.sweep; const white = $0.white; const S = $5.S; const addw = $5.addw; const around = $5.around; const whineC = $5.whine;
// Road and tram: horns, bells, doors, brakes, and engines as loops whose playback rate follows the speed.
 

// ---- horns. A disc or reed driven hard: many harmonics, lifted where the horn's mouth resonates (`mid`), a scoop up into pitch, a click at the end.
const reed = (sr, r, f, T, { mid = 2200, w = 1500, base = 0.5, scoop = 0.05, on = 0.014, off = 0.03, flut = 0.004, buzz = 0.03, slope = 1 } = {}) => {
  const n = Math.ceil(T * sr), F = new Float32Array(n), dr = 1 + r.s() * 0.004; let q = 0; for (let i = 0; i < n; i++) { const t = i / sr; if ((i & 63) === 0) q = q * 0.8 + r.n() * flut * 0.5; F[i] = f * dr * (1 + q) * (1 - scoop * Math.exp(-t / 0.018)) * (t > T - off ? 1 - 0.03 * (t - T + off) / off : 1); }
  const K = Math.min(40, Math.floor(sr * 0.44 / f)), A = Array.from({ length: K }, (_, k) => { const h = (k + 1) * f; return base / Math.pow(k + 1, slope) + 0.5 * Math.exp(-(((h - mid) / w) ** 2)); }), x = harm(F, sr, A), h = white(n, r); filt(h, sr, 'bp', mid, 1);
  for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (Math.tanh(x[i] * 0.55) + h[i] * buzz) * Math.min(1, t / on) * Math.min(1, (T - t) / off); } return x;
};
const chord = (sr, r, fs, T, o = {}) => { const x = buf(T, sr); fs.forEach((f, i) => add(x, reed(sr, r, f, T - i * 0.004, o), i * 0.004 * sr, 1 - i * 0.12)); return x; };
const toots = (sr, r, list, fn) => { let e = 0; for (const [t, d] of list) e = Math.max(e, t + d); const x = buf(e + 0.03, sr); for (const [t, d, k = 0] of list) add(x, fn(d, k), t * sr); return x; };
const tin = (q, f, t = 0.3) => q.hit(q.sheet(f, 3600, 20, 0.42), f, { t, ms: 4, hard: 2600, noise: 1 });
const thump = (hit, f, t = 0.12, hard = 420) => hit('box', f, { t, ms: 6, hard, noise: 0.7 });

const HORNS = {
  horn_car: S(32000, ({ sr, r, k }) => { const f = [402, 418, 392, 430, 408, 384][k], L = [[[0, 0.26]], [[0, 0.16], [0.25, 0.2]], [[0, 0.44]], [[0, 0.14]], [[0, 0.12], [0.2, 0.12], [0.4, 0.3]], [[0, 0.7]]][k]; return toots(sr, r, L, (d) => chord(sr, r, [f, f * 1.245], d, { mid: 2300 + k * 90 })); }),
  horn_taxi: S(32000, ({ sr, r, k }) => { const f = [352, 368, 344, 380][k], L = [[[0, 0.3]], [[0, 0.18], [0.29, 0.34]], [[0, 0.62]], [[0, 0.16], [0.26, 0.16]]][k]; return toots(sr, r, L, (d) => reed(sr, r, f, d, { mid: 1500, w: 900, base: 0.8, scoop: 0.09, on: 0.022, buzz: 0.06, flut: 0.007 })); }),
  horn_bus: S(32000, ({ sr, r, k }) => { const F = [[311, 370, 466], [294, 370, 440], [330, 392, 494], [311, 392]][k], L = [[[0, 0.75]], [[0, 0.28], [0.4, 0.9]], [[0, 0.35], [0.5, 0.35]], [[0, 1.25]]][k]; return toots(sr, r, L, (d) => { const x = chord(sr, r, F, d, { mid: 1250, w: 1000, base: 0.7, scoop: 0.10, on: 0.045, off: 0.07, buzz: 0.10, flut: 0.003 }), n = x.length, b = white(n, r); filt(b, sr, 'bp', 2600, 0.7); for (let i = 0; i < n; i++) { const t = i / sr; x[i] += b[i] * 0.10 * (Math.exp(-t * 14) + 0.25) * Math.min(1, t / 0.01, (d - t) / 0.06); } return x; }); }),
  // Lorries carry pressure horns that play little figures; these figures are made up here.
  horn_truck: S(32000, ({ sr, r, k }) => { const o = { mid: 1050, w: 800, base: 0.85, scoop: 0.12, on: 0.05, off: 0.08, buzz: 0.10 }; if (k === 1) { const N = [262, 330, 392, 330, 262, 330, 392, 523], x = buf(1.7, sr); N.forEach((f, i) => add(x, chord(sr, r, [f, f * 1.26], i === 7 ? 0.42 : 0.15, { ...o, on: 0.016, off: 0.03 }), i * 0.155 * sr)); return x; } return toots(sr, r, k ? [[0, 0.4], [0.56, 1.0]] : [[0, 1.15]], (d) => chord(sr, r, k ? [220, 262, 330] : [233, 277, 349], d, o)); }),
  horn_auto: S(32000, ({ sr, r, k }) => { const f = [512, 488, 540, 500, 526][k], L = [[[0, 0.13], [0.2, 0.17]], [[0, 0.3]], [[0, 0.1], [0.16, 0.1], [0.32, 0.16]], [[0, 0.16]], [[0, 0.12], [0.19, 0.42]]][k]; return toots(sr, r, L, (d) => { const x = chord(sr, r, [f, f * 1.19], d, { mid: 2700, w: 800, base: 0.22, scoop: 0.07, on: 0.01, off: 0.018, buzz: 0.08, flut: 0.012 }); filt(x, sr, 'hp', 420, 0.8); return x; }); }),
  horn_bike: S(32000, ({ sr, r, k }) => { const f = [468, 520, 585, 445][k], L = [[[0, 0.18]], [[0, 0.1], [0.17, 0.14]], [[0, 0.3]], [[0, 0.12], [0.2, 0.12], [0.4, 0.12]]][k]; return toots(sr, r, L, (d) => reed(sr, r, f, d, { mid: 2900, w: 700, base: 0.3, scoop: 0.05, on: 0.009, off: 0.015, buzz: 0.05 })); }),
  horn_toto: S(32000, ({ sr, r, k, beep }) => { const x = buf(0.95, sr), N = [[[0, 620, 0.1], [0.12, 780, 0.1], [0.24, 620, 0.1], [0.36, 780, 0.14]], [[0, 700, 0.2], [0.27, 700, 0.24]], [[0, 880, 0.08], [0.1, 740, 0.08], [0.2, 880, 0.08], [0.3, 740, 0.08], [0.4, 880, 0.2]]][k]; for (const [t, f, d] of N) add(x, beep(d, f, { amps: [1, 0, 0.55, 0, 0.35, 0, 0.22, 0, 0.12], b: 0.02 }), t * sr); void r; filt(x, sr, 'bp', 1500, 0.6); return x; }),
  // A rubber bulb: the reed speaks as the air comes, sags as it runs out. The mouth opens and closes like "pawk".
  horn_bulb: S(32000, ({ sr, r, k }) => { const f = [296, 262, 325][k], one = (T) => { const n = Math.ceil(T * sr), x = harm(glide(n, sr, [[0, f * 0.8], [0.03, f * 1.08], [T * 0.6, f], [T, f * 0.72]]), sr, Array.from({ length: 24 }, (_, i) => 1 / Math.pow(i + 1, 0.5))), y = x.slice(); sweep(x, sr, 'bp', glide(n, sr, [[0, 500], [T * 0.35, 1050], [T, 520]]), 2.2); sweep(y, sr, 'bp', glide(n, sr, [[0, 1500], [T * 0.4, 2100], [T, 1300]]), 2.5); const h = white(n, r); filt(h, sr, 'bp', 900, 0.8); for (let i = 0; i < n; i++) x[i] = x[i] + y[i] * 0.45 + h[i] * 0.12; return mulEnv(x, env(n, sr, [[0, 0], [0.02, 1], [T * 0.6, 0.75], [T, 0]], 'cos')); }, x = buf(0.9, sr); add(x, one(0.24)); add(x, one(k === 1 ? 0.4 : 0.26), 0.36 * sr, 0.9); return x; }),
};

const dome = (hit, f, t = 0.9, o = {}) => hit([[1, 1, 1], [1.004, 0.6, 0.95], [2.71, 0.55, 0.6], [2.74, 0.3, 0.6], [5.1, 0.25, 0.3], [8.0, 0.1, 0.2]], f, { t, hard: 9000, noise: 0.08, spread: 0.002, ...o });
const BELLS = {
  cycle_bell: S(44100, ({ hit, r, mix, k }) => { const f = [2150, 2380, 1980, 2290][k], P = []; for (let g = 0; g < (k === 2 ? 1 : 2); g++) { let t = g * 0.34; for (let i = 0; i < 7 + (k % 2); i++) { P.push([t, dome(hit, f, 0.85), 0.35 + 0.5 * Math.sin(Math.PI * (i + 0.6) / 8)]); t += (0.030 + 0.0035 * i) * r.r(0.95, 1.05); } } return mix(1.5, P); }),
  rickshaw_bell: S(44100, ({ hit, r, mix, k }) => { const f = 1560 + k * 130, P = []; let t = 0; for (let i = 0; i < 3 + k; i++) { P.push([t, hit('bell', f, { t: 0.55, hard: 6500, noise: 0.1, twin: 0.002 }), r.r(0.7, 1)], [t, hit('wood', 480, { t: 0.05, hard: 2600, noise: 0.5 }), 0.8]); t += i % 2 ? 0.3 : 0.21; } return mix(t + 0.5, P); }),
  tram_bell: S(32000, ({ hit, mix, k }) => { const T = [[0, 0.24], [0, 0.2, 0.62], [0, 0.17, 0.34, 0.8]][k], P = []; for (const t of T) P.push([t, hit('gong', 655, { t: 1.9, ms: 2, hard: 4600, noise: 0.35, twin: 0.0024 }), t ? 0.9 : 1], [t, hit('steel', 240, { t: 0.10, hard: 1500, noise: 0.8 }), 0.7]); return mix(T[T.length - 1] + 1.9, P); }),
  tram_cord: S(44100, ({ hit, mix, k }) => mix(1.3, [[0, hit('wood', 700, { t: 0.02, hard: 2000 }), 0.25], [0.02, dome(hit, 1480 + k * 60, 1.0), 1], [0.02, hit('steel', 3100, { t: 0.04, hard: 9000 }), 0.15]])),
};

const ROAD = {
  tram_brake: S(32000, (q) => { const { sr, r, squeak, scrape, bed, hit, mix } = q, T = 3, n = T * sr, x = bed(T, [['lp', 130, 0.7, 1.4], ['bp', 420, 0.8, 0.35]], 'pink'); for (let i = 0; i < n; i++) { const u = i / n, v = 1 - u; x[i] *= Math.pow(v, 0.9) * (0.7 + 0.3 * Math.sin(TAU * 11 * (u - u * u / 2) * T)); } const P = [[0, x, 1], [0.2, scrape(2.5, [[0, 0], [0.3, 0.5], [2, 0.45], [2.5, 0]], [[0, 2100], [2.5, 1100]], { q: 1.1, grit: 0.4, rate: 60 }), 0.7], [0.9, squeak(1.75, [[0, 2650 + q.k * 200], [1, 2350], [1.75, 1850]], [[0, 0], [0.5, 0.12], [1.4, 0.2], [1.75, 0]], { shake: 0.012, amps: [1, 0.4, 0.25, 0.1] }), 0.8], [2.72, thump(hit, 66, 0.22, 400), 1.1], [2.74, hit('steel', 340, { t: 0.2, hard: 2200 }), 0.35], [2.82, q.air(0.55, [[0, 0], [0.03, 0.5], [0.55, 0]], 2600, { q: 0.4 }), 0.5]]; for (let i = 0; i < 5; i++) { const t = 0.15 + i * i * 0.09 + i * 0.22; P.push([t, thump(hit, 88, 0.1, 700), 0.8 - i * 0.1], [t + 0.12 + i * 0.03, thump(hit, 94, 0.1, 700), 0.6 - i * 0.08]); } void r; return mix(3.6, P); }),
  tram_start: S(32000, (q) => { const { sr, bed, hit, mix, k } = q, T = 4, n = T * sr, F = glide(n, sr, [[0, 34], [0.5, 46], [1.4, 74], [2.6, 112], [T, 138]]), m = harm(F, sr, [0.5, 1, 0.35, 0.5, 0.12, 0.3, 0.08, 0.16, 0, 0.1]), g = harm(F.map((v) => v * 7.3), sr, [1, 0.4, 0.15]), x = bed(T, [['lp', 140, 0.7, 1.5], ['bp', 380, 0.7, 0.4]], 'pink'); for (let i = 0; i < n; i++) { const t = i / sr, u = Math.min(1, t / 2.5), step = 1 + 0.35 * Math.exp(-((t % 0.72) / 0.09)), out = Math.min(1, (T - t) / 1.2); x[i] = (x[i] * u * 0.9 + (m[i] * 0.17 + g[i] * 0.05) * Math.min(1, t / 0.15) * step) * out; } const P = [[0, x, 1], [0, q.air(0.3, [[0, 0.6], [0.3, 0]], 2600, { q: 0.4 }), 0.35]]; for (let i = 0; i < 5; i++) P.push([0.04 + i * 0.72, hit('wood', 620 + k * 40, { t: 0.04, hard: 2600, noise: 0.8 }), 0.6], [0.04 + i * 0.72, hit('steel', 1500, { t: 0.05, hard: 5000 }), 0.25]); for (const t of [1.5, 1.72, 2.6, 2.76, 3.4, 3.52]) P.push([t, thump(hit, 90, 0.1, 700), 0.6 * Math.min(1, (T - t) / 1.2)]); return mix(4.1, P); }),
  bus_go: S(32000, (q) => q.mix(0.8, [0, 0.19 + q.k * 0.015].flatMap((t, i) => [[t, tin(q, 150 + q.k * 8, 0.32), 1 - i * 0.05], [t, q.air(0.04, [[0, 1], [0.04, 0]], 1500, { q: 0.5 }), 0.7]]))),
  bus_stop: S(32000, (q) => q.mix(0.7, [[0, tin(q, 142 + q.k * 8, 0.42), 1], [0, q.air(0.04, [[0, 1], [0.04, 0]], 1500, { q: 0.5 }), 0.7]])),
  bus_door: S(32000, (q) => { const { air, hit, squeak, mix, k } = q; return mix(1.5, [[0, air(0.5, [[0, 0], [0.02, 1], [0.35, 0.5], [0.5, 0]], [[0, 3600], [0.5, 1800]], { q: 0.4 }), 0.7], [0.15, squeak(0.5, k ? [[0, 700], [0.5, 480]] : [[0, 460], [0.5, 760]], [[0, 0], [0.2, 0.12], [0.5, 0]], { shake: 0.05 }), 0.6], [0.72, tin(q, 120, 0.3), 1], [0.8, hit('glass', 620, { t: 0.10, hard: 3000 }), 0.3], [0.9, tin(q, 160, 0.16), 0.45]]); }),
  bus_brake: S(32000, (q) => { const { air, squeak, bed, sr, mix, k } = q, T = 2, x = bed(T, [['lp', 170, 0.7, 1.2], ['bp', 700, 0.6, 0.25]], 'pink'); for (let i = 0; i < x.length; i++) x[i] *= Math.pow(1 - i / x.length, 1.2); void sr; return mix(3, [[0, x, 1], [0.15, squeak(1.7, [[0, 2150 + k * 260], [0.9, 2300 + k * 260], [1.7, 1650]], [[0, 0], [0.4, 0.18], [1.4, 0.26], [1.7, 0]], { shake: 0.02, amps: [1, 0.5, 0.3, 0.2, 0.1] }), 0.8], [1.95, air(0.85, [[0, 0], [0.015, 1], [0.25, 0.5], [0.85, 0]], [[0, 5200], [0.85, 2400]], { q: 0.35 }), 0.75], [1.9, thump(q.hit, 70, 0.18, 380), 0.8]]); }),
  tyre: S(32000, ({ squeak, scrape, mix, k }) => { const T = 0.6 + k * 0.25; return mix(T + 0.05, [[0, squeak(T, [[0, 1050 + k * 120], [T * 0.4, 1240 + k * 100], [T, 820]], [[0, 0], [0.05, 0.6], [T * 0.7, 0.45], [T, 0]], { shake: 0.05, noise: 0.22 }), 1], [0, scrape(T, [[0, 0], [0.05, 0.7], [T, 0]], 1500, { q: 0.6 }), 0.7]]); }),
  car_door: S(32000, (q) => { const { hit, air, mix, k } = q; return mix(0.55, [[0, thump(hit, 78 + k * 10, 0.18, 520), 1.5], [0, tin(q, 135, 0.13), 0.35], [0.012, hit('steel', 820, { t: 0.05, hard: 3600, noise: 0.8 }), 0.45], [0, air(0.09, [[0, 0.7], [0.09, 0]], 420, { q: 0.5 }), 0.6]]); }),
  engine_start: S(24000, ({ sr, r, engine, whine, hit, mix, k }) => { const c = buf(0.9 + k * 0.4, sr), w = whine(1.4, 310, [1, 0.5, 0.6, 0.3, 0.2]); for (let i = 0; i < c.length; i++) { const p = (i / sr * 9.5) % 1; c[i] = w[i] * 0.10 * (0.5 + 0.5 * Math.sin(TAU * p)) + r.s() * 0.05 * (p < 0.4 ? 1 : 0.4); } for (let t = 0.03; t < c.length / sr - 0.05; t += 1 / 9.5) add(c, thump(hit, 95, 0.05, 500), t * sr, 0.35); const e = engine({ sec: 2.2, hz: 58, cyl: 4, ms: 7, tone: 84, clat: 0.3 }), n = e.length, o = new Float32Array(n); for (let i = 0, p = 0; i < n; i++) { const t = i / sr, v = 0.72 + 0.75 * Math.exp(-(((t - 0.28) / 0.22) ** 2)); p += v; const a = Math.floor(p) % n; o[i] = e[a] * Math.min(1, t / 0.05) * (0.8 + 0.7 * Math.exp(-(((t - 0.28) / 0.25) ** 2))) * Math.min(1, (n / sr - t) / 1.1); } return mix(c.length / sr + 2.2, [[0, c, 1.1], [c.length / sr - 0.02, o, 0.7]]); }),
  auto_start: S(24000, ({ sr, crackle, scrape, hit, engine, mix, k }) => { const pull = (t) => [[t, scrape(0.24, [[0, 0], [0.05, 1], [0.24, 0.3]], [[0, 700], [0.24, 1700]], { q: 0.9, grit: 0.9, rate: 70 }), 0.8], [t, crackle(0.24, 160, { lo: 900, hi: 2600, ms: 3, pow: 1 }), 0.8], [t + 0.24, thump(hit, 120, 0.08, 700), 0.6]], e = engine({ sec: 1.8, hz: 30, cyl: 1, ms: 8, tone: 155, jit: 0.05, pipe: [[230, 1, 2.5], [480, 0.7, 3], [900, 0.35, 3]], clat: 0.4 }), n = e.length; for (let i = 0; i < n; i++) { const t = i / sr; e[i] *= Math.min(1, t / 0.03) * Math.min(1, (n / sr - t) / 1); } return mix(2.9, [...pull(0), ...(k ? pull(0.45) : []), [0.5 + k * 0.45, e, 1]]); }),
  splash_car: S(32000, ({ air, bubbles, crackle, mix, k }) => mix(1.9, [[0, air(1.4, [[0, 0], [0.18, 0.9], [0.5, 0.7], [1.4, 0]], [[0, 700], [0.25, 2600 + k * 300], [1.4, 1100]], { q: 0.35 }), 1], [0.12, crackle(1.5, [[0, 2200], [0.5, 900], [1.5, 20]], { lo: 1200, hi: 6000, ms: 1.8, pow: 3 }), 0.8], [0.2, bubbles(1.3, [[0, 220], [1.3, 10]], { lo: 400, hi: 2200 }), 0.5]])),
};

// ---- engines. At rate 1 a vehicle rolls at a normal town pace; the engine module speeds them up and slows them down.
const tyres = (x, h, g) => { for (let i = 0; i < x.length; i++) x[i] += h[i] * g; return x; };
const ENGINES = {
  car: S(24000, ({ engine, bed }) => tyres(engine({ sec: 4, hz: 64, cyl: 4, uneven: 0.06, jit: 0.015, ms: 6, tone: 92, pipe: [[96, 1, 2.5], [205, 0.6, 3], [420, 0.25, 3]], clat: 0.06, hiss: 0.06, bright: 600 }), bed(4, [['bp', 850, 0.6, 1]], 'pink'), 0.55)),
  taxi: S(24000, ({ engine, bed }) => tyres(engine({ sec: 4, hz: 46, cyl: 4, uneven: 0.16, jit: 0.03, ms: 8, tone: 82, pipe: [[88, 1, 2.5], [176, 0.9, 3], [340, 0.5, 4]], clat: 0.42, clatHz: [1000, 3000], hiss: 0.14, bright: 800 }), bed(4, [['bp', 700, 0.6, 1]], 'pink'), 0.4)),
  bus: S(24000, ({ sr, r, engine, bed, hit, sheet, slow }) => { const x = tyres(engine({ sec: 5, hz: 44, cyl: 6, uneven: 0.12, jit: 0.02, ms: 12, tone: 66, pipe: [[70, 1.2, 2.5], [138, 1, 3], [270, 0.55, 3.5], [520, 0.2, 3]], clat: 0.40, clatHz: [800, 2400], hiss: 0.22, hissHz: 1300, bright: 700 }), bed(5, [['bp', 520, 0.5, 1]], 'pink'), 0.5), n = x.length; for (let i = 0; i < 34; i++) addw(x, hit(sheet(300, 2600, 6, 0.4), 300 * r.r(0.8, 1.4), { t: 0.05, hard: 2600, noise: 0.5 }), r() * n, 0.10 * r()); const e = slow(n, 5, 0.85, 1); for (let i = 0; i < n; i++) x[i] *= e[i]; void sr; return x; }),
  truck: S(24000, ({ engine, bed, whine }) => { const x = tyres(engine({ sec: 5, hz: 38, cyl: 6, uneven: 0.14, jit: 0.025, ms: 14, tone: 58, pipe: [[60, 1.2, 2.5], [120, 1, 3], [235, 0.6, 3.5]], clat: 0.46, clatHz: [700, 2200], hiss: 0.25, hissHz: 1000, bright: 640 }), bed(5, [['bp', 420, 0.5, 1]], 'pink'), 0.55), w = whine(5, 1900, [1]); for (let i = 0; i < x.length; i++) x[i] += w[i] * 0.02; return x; }),
  auto: S(24000, ({ engine, bed }) => tyres(engine({ sec: 4, hz: 36, cyl: 1, uneven: 0.05, jit: 0.045, ms: 7, tone: 165, pipe: [[172, 0.8, 2.2], [350, 1, 3], [690, 0.65, 3.5], [1250, 0.3, 3]], clat: 0.35, clatHz: [1500, 3800], hiss: 0.18, hissHz: 1900, bright: 1300 }), bed(4, [['bp', 900, 0.6, 1]], 'pink'), 0.3)),
  bike: S(24000, ({ engine, bed }) => tyres(engine({ sec: 4, hz: 42, cyl: 1, uneven: 0.04, jit: 0.03, ms: 8, tone: 112, pipe: [[118, 1.1, 2.2], [240, 0.9, 3], [500, 0.5, 3]], clat: 0.22, clatHz: [1600, 4200], hiss: 0.14, hissHz: 1500, bright: 1000 }), bed(4, [['bp', 1000, 0.6, 1]], 'pink'), 0.25)),
  toto: S(24000, ({ whine, bed, slow }) => { const x = whine(4, 372, [1, 0.35, 0.5, 0.12, 0.2]), y = whine(4, 1116, [0.4, 0.2]), b = bed(4, [['bp', 520, 0.6, 1], ['bp', 1500, 0.7, 0.3]], 'pink'), e = slow(x.length, 6, 0.6, 1); for (let i = 0; i < x.length; i++) x[i] = (x[i] * 0.14 + y[i] * 0.08) * e[i] + b[i]; return x; }),
  // A tram from the pavement: bogies grumbling, wheels grinding in the groove, the motor's note, joints in pairs.
  tram: S(24000, ({ sr, r, bed, whine, slow, hit }) => { const T = 8, n = T * sr, x = bed(T, [['lp', 150, 0.7, 1.7], ['bp', 330, 0.8, 0.5]], 'pink'), g = bed(T, [['bp', 1150, 1.4, 1], ['bp', 2300, 2, 0.4]]), m = whine(T, 96, [0.6, 1, 0.3, 0.6, 0.12, 0.32, 0, 0.15]), e = slow(n, 10, 0.1, 1), a = slow(n, 6, 0.7, 1), k = 23; for (let i = 0; i < n; i++) x[i] = x[i] * a[i] + g[i] * e[i] * (0.55 + 0.45 * Math.sin(TAU * k * i / n)) * 0.5 + m[i] * 0.09; for (let j = 0; j < 5; j++) for (const [d, v] of [[0, 1], [0.17, 0.8], [0.62, 0.75], [0.79, 0.6]]) { const t = j * T / 5 + d; addw(x, thump(hit, 86, 0.13, 700), t * sr, 0.85 * v); addw(x, hit('steel', 410, { t: 0.16, hard: 2300, noise: 0.5 }), t * sr, 0.28 * v * r.r(0.8, 1.1)); } return x; }),
  cycle: S(32000, ({ sr, r, bed, hit }) => { const T = 4, x = bed(T, [['bp', 2400, 0.5, 0.35], ['bp', 700, 0.6, 0.5]]), n = x.length; for (let i = 0; i < 46; i++) addw(x, hit('steel', 3100 + r.s() * 200, { t: 0.02, hard: 8000, noise: 0.4 }), i / 46 * n, 0.5); for (let i = 0; i < 5; i++) { addw(x, hit('steel', 900, { t: 0.05, hard: 3000 }), i / 5 * n, 0.35); addw(x, hit('steel', 1200, { t: 0.05, hard: 3000 }), (i + 0.5) / 5 * n, 0.18); } void sr; return x; }),
  launch: S(24000, ({ sr, engine, bed, bubbles, slow }) => { const x = engine({ sec: 6, hz: 13, cyl: 3, uneven: 0.2, jit: 0.02, ms: 28, tone: 58, pipe: [[60, 1.5, 2], [118, 1, 2.5], [230, 0.45, 3]], clat: 0.5, clatHz: [500, 1700], hiss: 0.12, hissHz: 700, bright: 420 }), w = bed(6, [['bp', 480, 0.5, 1], ['bp', 1500, 0.5, 0.3]], 'pink'), b = bubbles(6, 160, { lo: 260, hi: 1300, wrap: true }), e = slow(x.length, 7, 0.5, 1); for (let i = 0; i < x.length; i++) x[i] = x[i] + (w[i] * 0.9 + b[i] * 0.35) * e[i]; void sr; return x; }),
};
void flat; void hp1; void lp1; void pink; void around; void whineC;

$21 = { HORNS: HORNS, BELLS: BELLS, ROAD: ROAD, ENGINES: ENGINES }; __reg["src/audio/dsp/fx_vehicles.js"] = $21;
}
// ---- src/audio/dsp/fx_transit.js
{
const TAU = $0.TAU; const add = $0.add; const buf = $0.buf; const env = $0.env; const filt = $0.filt; const glide = $0.glide; const harm = $0.harm; const hp1 = $0.hp1; const lp = $0.lp; const lp1 = $0.lp1; const mtof = $0.mtof; const pink = $0.pink; const rng = $0.rng; const room = $0.room; const sweep = $0.sweep; const white = $0.white; const S = $5.S; const addw = $5.addw; const around = $5.around; const mumble = $1.mumble;
// Riding and waiting: inside trams, buses, metro, trains, ferries; stations, gates, announcements without words, whistles, the river's boats.
  

const thump = (hit, f, t = 0.12, hard = 420) => hit('box', f, { t, ms: 6, hard, noise: 0.7 });
// One wheel set crossing a rail joint, felt through the floor (soft) or heard outside.
const joint = (hit, r, f = 82, soft = 0) => { const x = thump(hit, f, 0.14, soft ? 480 : 900); add(x, hit('steel', 390 * r.r(0.95, 1.05), { t: 0.15, hard: soft ? 1300 : 3000, noise: 0.5 }), 0, soft ? 0.16 : 0.34); return x; };
// Loose things that shake: every rattle is a short burst of taps from one object. At what they rattle follows `e` (0..1 over the loop).
const rattles = (q, o, e, count, kinds, lvl) => { const { r, hit, sr } = q, n = o.length; for (let i = 0; i < count; i++) { const at = r() * n, v = e[Math.floor(at)]; if (r() > v) continue; const [kind, lo, hi, t, hard] = r.pick(kinds), f = r.r(lo, hi), m = 2 + r.i(6), gap = r.r(0.028, 0.06); for (let j = 0; j < m; j++) addw(o, hit(kind, f, { t, hard, noise: 0.5 }), at + (j * gap * r.r(0.8, 1.2)) * sr, lvl * v * Math.pow(r(), 0.8) * (1 - j / m * 0.5)); } };
const WINDOWS = [['glass', 520, 1100, 0.05, 2600], ['steel', 600, 1500, 0.05, 3200], ['wood', 260, 700, 0.04, 2000]];
const amp = (x, e, a = 0, b = 1) => { for (let i = 0; i < x.length; i++) x[i] *= a + (b - a) * e[i]; return x; };
const mixIn = (x, y, g) => { for (let i = 0; i < x.length; i++) x[i] += y[i] * g; return x; };

const INSIDE = {
  // Wooden floor, old windows, the motor under the seat, joints in pairs from two bogies.
  tram_in: S(24000, (q) => { const { sr, r, bed, whine, slow, hit, creak } = q, T = 13, n = T * sr, a = slow(n, 7, 0.45, 1), x = amp(bed(T, [['lp', 120, 0.7, 2], ['bp', 260, 0.7, 0.7], ['bp', 900, 0.5, 0.10]], 'pink'), a), w = slow(n, 9, -0.2, 0.2), m = whine(T, 88, [0.7, 1, 0.35, 0.7, 0.15, 0.3, 0, 0.16, 0, 0.08], w); for (let i = 0; i < n; i++) x[i] += m[i] * 0.10 * (0.4 + 0.6 * a[i]); const k = 9; for (let j = 0; j < k; j++) for (const [d, v] of [[0, 1], [0.18, 0.85], [0.68, 0.6], [0.86, 0.5]]) addw(x, joint(hit, r, 78, 1), (j * T / k + d + r.s() * 0.01) * sr, 1.05 * v); rattles(q, x, a, 46, WINDOWS, 0.42); for (let i = 0; i < 8; i++) addw(x, creak(r.r(0.2, 0.5), [[0, r.r(20, 40)], [0.4, r.r(30, 70)]], { body: [[260, 1, 0.05], [620, 0.7, 0.03]] }), r() * n, 0.9); return x; }),
  bus_in: S(24000, (q) => { const { sr, r, engine, bed, slow, hit } = q, T = 12, n = T * sr, a = slow(n, 6, 0.4, 1), x = engine({ sec: T, hz: 40, cyl: 6, uneven: 0.12, jit: 0.02, ms: 14, tone: 60, pipe: [[64, 1.3, 2.5], [128, 1.1, 3], [250, 0.6, 3.5]], clat: 0.14, clatHz: [700, 2000], hiss: 0.10, hissHz: 700, bright: 480 }); amp(x, a, 0.35, 1); mixIn(x, amp(bed(T, [['bp', 300, 0.5, 1], ['bp', 1100, 0.5, 0.2]], 'pink'), a), 0.8); for (let i = 0; i < 7; i++) { addw(x, thump(hit, r.r(60, 90), 0.2, 420), r() * n, r.r(0.8, 1.8)); } rattles(q, x, a, 88, [...WINDOWS, ['steel', 300, 700, 0.09, 2400]], 0.55); return x; }),
  taxi_in: S(24000, (q) => { const { sr, r, engine, bed, slow, hit } = q, T = 10, n = T * sr, a = slow(n, 5, 0.5, 1), x = engine({ sec: T, hz: 46, cyl: 4, uneven: 0.14, jit: 0.025, ms: 9, tone: 74, pipe: [[76, 1.2, 2.5], [150, 0.9, 3], [290, 0.35, 3]], clat: 0.12, clatHz: [700, 1800], hiss: 0.05, bright: 380 }); amp(x, a, 0.5, 1); mixIn(x, amp(bed(T, [['bp', 210, 0.5, 1], ['bp', 900, 0.5, 0.2]], 'pink'), a), 0.9); for (let i = 0; i < 6; i++) addw(x, thump(hit, r.r(65, 95), 0.15, 380), r() * n, r.r(0.6, 1.3)); rattles(q, x, a, 10, WINDOWS, 0.25); void sr; return x; }),
  auto_in: S(24000, (q) => { const { sr, r, engine, bed, slow, hit } = q, T = 9, n = T * sr, a = slow(n, 6, 0.4, 1), x = engine({ sec: T, hz: 37, cyl: 1, uneven: 0.05, jit: 0.045, ms: 9, tone: 140, pipe: [[145, 1, 2.2], [300, 1, 3], [620, 0.5, 3.5]], clat: 0.22, clatHz: [1200, 3200], hiss: 0.10, hissHz: 1500, bright: 900 }); amp(x, a, 0.5, 1); mixIn(x, amp(bed(T, [['bp', 420, 0.5, 1], ['bp', 1500, 0.5, 0.35]], 'pink'), a), 0.8); rattles(q, x, a, 34, [['steel', 700, 1800, 0.04, 3600], ['skin', 90, 160, 0.09, 700]], 0.4); for (let i = 0; i < 5; i++) addw(x, thump(hit, r.r(70, 110), 0.14, 420), r() * n, r.r(0.6, 1.4)); void sr; return x; }),
  // Underground: the walls throw everything back; welded rail, so a steady roar with the motors singing on top.
  metro_in: S(24000, (q) => { const { sr, r, bed, whine, slow, hit } = q, T = 12, n = T * sr, a = slow(n, 5, 0.55, 1), x = amp(bed(T, [['lp', 95, 0.7, 1.6], ['bp', 230, 0.6, 1], ['bp', 620, 0.6, 0.45], ['bp', 1700, 0.8, 0.07]], 'pink'), a), w = slow(n, 6, -0.6, 0.6), m = whine(T, 432, [1, 0.4, 0.12], w), m2 = whine(T, 648, [0.4], w); for (let i = 0; i < n; i++) x[i] += (m[i] * 0.035 + m2[i] * 0.03) * a[i] * a[i]; for (let i = 0; i < 6; i++) { const t = r() * T; addw(x, joint(hit, r, 74, 1), t * sr, 0.6); addw(x, joint(hit, r, 74, 1), (t + 0.14) * sr, 0.5); } rattles(q, x, a, 12, WINDOWS, 0.14); return x; }),
  // The local: doors open, so the joints come in from outside, two bogies at a time.
  train_in: S(24000, (q) => { const { sr, r, bed, whine, slow, hit } = q, T = 12, n = T * sr, a = slow(n, 5, 0.6, 1), x = amp(bed(T, [['lp', 110, 0.7, 1.8], ['bp', 320, 0.6, 0.8], ['bp', 1300, 0.5, 0.28]], 'pink'), a), m = whine(T, 146, [0.8, 1, 0.3, 0.4, 0.1, 0.2]); for (let i = 0; i < n; i++) x[i] += m[i] * 0.06 * a[i]; const k = 11; for (let j = 0; j < k; j++) for (const [d, v] of [[0, 1], [0.2, 0.9], [0.42, 0.55], [0.62, 0.5]]) addw(x, joint(hit, r, 70, 0), (j * T / k + d) * sr, 1.1 * v); rattles(q, x, a, 60, [...WINDOWS, ['steel', 1500, 2600, 0.05, 4500]], 0.4); return x; }),
  ferry_in: S(24000, (q) => { const { sr, r, engine, bed, bubbles, slow, hit } = q, T = 12, n = T * sr, x = engine({ sec: T, hz: 14, cyl: 3, uneven: 0.18, jit: 0.02, ms: 30, tone: 52, pipe: [[54, 1.5, 2], [108, 1, 2.5], [215, 0.4, 3]], clat: 0.35, clatHz: [400, 1500], hiss: 0.08, hissHz: 600, bright: 340 }), w = bed(T, [['bp', 600, 0.45, 1], ['bp', 2000, 0.5, 0.35]], 'pink'), b = bubbles(T, 220, { lo: 280, hi: 1500, wrap: true }), e = slow(n, 9, 0.45, 1); for (let i = 0; i < n; i++) x[i] += (w[i] * 0.9 + b[i] * 0.4) * e[i]; for (let i = 0; i < 14; i++) addw(x, hit('steel', r.r(600, 1700), { t: 0.09, hard: 3600 }), r() * n, r.r(0.1, 0.5)); void sr; return x; }),
  cycle_in: S(32000, (q) => { const { sr, r, bed, slow, hit } = q, T = 8, x = bed(T, [['bp', 420, 0.5, 1], ['bp', 1500, 0.5, 0.35]], 'pink'), n = x.length, e = slow(n, 6, 0.4, 1), t = bed(T, [['bp', 2600, 0.6, 1]]); for (let i = 0; i < n; i++) x[i] = x[i] * e[i] * 1.4 + t[i] * 0.10; for (let i = 0; i < 84; i++) addw(x, hit('steel', 2900 + r.s() * 150, { t: 0.018, hard: 8000, noise: 0.4 }), i / 84 * n, 0.22); for (let i = 0; i < 9; i++) addw(x, hit('steel', 850, { t: 0.05, hard: 2600 }), i / 9 * n, 0.3); void sr; return x; }),
  rattle: S(24000, (q) => { const { sr, bed, slow } = q, T = 11, n = T * sr, a = slow(n, 9, 0.1, 1), x = amp(bed(T, [['bp', 1300, 0.6, 0.12]]), a); rattles(q, x, a, 190, [...WINDOWS, ['steel', 300, 700, 0.1, 2600], ['steel', 1500, 2800, 0.05, 5000]], 0.6); return x; }),
  air: S(24000, (q) => { const { sr, bed, slow } = q, T = 11, n = T * sr, x = bed(T, [['bp', 520, 0.5, 1], ['lp', 160, 0.7, 0.8]], 'pink'), y = bed(T, [['bp', 1700, 0.5, 1]], 'pink'), e = slow(n, 9, 0.3, 1), f = slow(n, 14, 0, 1), k = 78; for (let i = 0; i < n; i++) x[i] = (x[i] + y[i] * 0.35 * f[i]) * e[i] * (0.86 + 0.14 * Math.sin(TAU * k * i / n)); return x; }),
};

// ---- trains arriving and leaving. v(t): speed 0..1.
const roar = (q, T, v, { low = 110, mid = 420, hi = 1600, tail = 0 } = {}) => { const { sr, r } = q, n = Math.ceil(T * sr), a = pink(n, r), b = pink(n, r), c = white(n, r); lp1(lp1(a, sr, low), sr, low * 2); sweep(b, sr, 'bp', (t) => mid * (0.45 + 0.75 * v(t)), 0.55); sweep(c, sr, 'bp', (t) => hi * (0.4 + 0.8 * v(t)), 0.6); for (let i = 0; i < n; i++) { const s = v(i / sr); a[i] = a[i] * 3 * Math.pow(s, 0.8) + b[i] * 1.6 * Math.pow(s, 1.2) + c[i] * 0.10 * s * s; } void tail; return a; };
// Motors on an inverter: the note follows the speed, and changes gear a few times on the way like a voice breaking.
const motor = (q, T, v, g, { top = 620, steps = [0.12, 0.26, 0.5] } = {}) => { const { sr } = q, n = Math.ceil(T * sr), F = new Float32Array(n); for (let i = 0; i < n; i++) { const s = v(i / sr); let m = 1; for (const b of steps) if (s > b) m *= 0.62; F[i] = Math.max(40, top * m * (0.18 + 2.1 * s)); } lp1(F, sr, 9); const x = harm(F, sr, [1, 0.45, 0.28, 0.1, 0.12]); for (let i = 0; i < n; i++) x[i] *= g(i / sr); return x; };
const clicks = (q, o, T, v, { car = 14.6, mps = 16, f = 82, g = 1, from = 0 } = {}) => { const { sr, r, hit } = q; let s = 0, next = 0; const dt = 0.002, wheels = [0, 2.9, car, car + 2.9]; const evs = []; for (let t = from; t < T; t += dt) { const u = v(t) * mps; s += u * dt; while (s >= next) { evs.push([t, u, next % (car * 2)]); let best = 1e9; const base = Math.floor(next / (car * 2)) * car * 2; for (const w of [...wheels, car * 2, car * 2 + 2.9]) if (base + w > next + 0.01) best = Math.min(best, base + w); next = best; } } for (const [t, u] of evs) if (u > 0.4) add(o, joint(hit, r, f, 0), t * sr, g * Math.min(1.2, 0.35 + u / mps)); return o; };
const whistle = (sr, r, f, T, { trill = 24, depth = 0.035, g = 1 } = {}) => { const n = Math.ceil(T * sr), F = new Float32Array(n); let w = 0; for (let i = 0; i < n; i++) { if ((i & 63) === 0) w = w * 0.8 + r.n() * 0.004; const t = i / sr; F[i] = f * (1 + w + depth * Math.sin(TAU * trill * t) - 0.12 * Math.exp(-t / 0.02) - (t > T - 0.05 ? (t - T + 0.05) * 2.4 : 0)); } const x = harm(F, sr, [1, 0.16, 0.10]), y = harm(F.map((z) => z * 1.026), sr, [0.6]), h = white(n, r); sweep(h, sr, 'bp', F, 2.5); for (let i = 0; i < n; i++) { const t = i / sr, e = Math.min(1, t / 0.012, (T - t) / 0.03); x[i] = (x[i] + y[i] + h[i] * 0.7) * e * g * (0.72 + 0.28 * Math.sin(TAU * trill * t + 1)); } return x; };

// The chimes borrow the first notes of the two tunes of the game: the station plays his, the metro hers.
const chime = (q, list, { t = 1.1, soft = 5200 } = {}) => { const { hit, mix } = q, P = [], end = list[list.length - 1][0]; for (const [at, m, g = 1] of list) P.push([at, hit([[1, 1, 1], [2, 0.42, 0.7], [3, 0.16, 0.5], [4.2, 0.09, 0.3]], mtof(m), { t, hard: soft, noise: 0.03, spread: 0.0008 }), g]); return mix(end + t, P); };
const HIS = [[0, 86, 0.9], [0.44, 85, 0.75], [0.66, 81, 1]], HERS = [[0, 79, 0.8], [0.17, 81, 0.85], [0.34, 83, 1]];
// Someone at a microphone, evenly paced, every phrase on the same little tune, through a horn speaker in a hall. Rhythm and melody only.
const notice = (sr, r, k, { f0 = 212, size = 1.15, hall = 1, phrases = 3 } = {}) => { const P = [], q = { f0, size, range: 5.5, rate: 5.4, breath: 0.12, lazy: 0.22, mel: [0.35, 0, 0.2, -0.15], press: 0.1 }; let t = 0; for (let i = 0; i < phrases; i++) { const x = mumble(sr, r, { ...q, f0: f0 * (1 - i * 0.02), syl: [9, 7, 11, 8, 6][(k + i) % 5], end: i === phrases - 1 ? '.' : ',' }); P.push([t, x]); t += x.length / sr + 0.42; } const o = buf(t + 0.1, sr); for (const [a, x] of P) add(o, x, a * sr); filt(o, sr, 'hp', 420, 0.9); filt(o, sr, 'pk', 1350, 1.2, 6); lp(o, sr, 3000, 4); let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] = Math.tanh(o[i] / m * 1.8); if (!hall) return o; const e = o.slice(), y = buf(o.length / sr + 1.4, sr), g = rng(31 + k); add(y, o, 0, 0.8); lp1(e, sr, 2200); for (let i = 0; i < 34; i++) add(y, e, (0.045 + 1.3 * Math.pow(g(), 1.35)) * sr, g.s() * 0.30 * Math.exp(-i / 40)); return y; };

const TRANSIT = {
  metro_chime: S(32000, (q) => chime(q, HERS, { t: 0.9 })),
  station_chime: S(32000, (q) => room(chime(q, HIS, { t: 1.5, soft: 4200 }), q.sr, 1.8, 1.8, 0.4, 0.22, 1.2)[0]),
  metro_doors_open: S(32000, (q) => { const { air, hit, mix, scrape } = q; return mix(1.8, [[0, hit('steel', 700, { t: 0.05, hard: 3500, noise: 0.8 }), 0.7], [0.03, air(0.3, [[0, 0], [0.02, 1], [0.3, 0]], [[0, 4200], [0.3, 2200]], { q: 0.4 }), 0.6], [0.16, scrape(1.05, [[0, 0], [0.12, 0.8], [0.85, 0.6], [1.05, 0]], [[0, 380], [0.5, 720], [1.05, 340]], { q: 0.6, grit: 0.3, rate: 90 }), 1.1], [1.18, thump(hit, 92, 0.12, 520), 1], [1.2, hit('box', 240, { t: 0.08, hard: 1200 }), 0.35]]); }),
  metro_doors_close: S(32000, (q) => { const { air, hit, mix, scrape } = q; return mix(1.8, [[0, scrape(1.1, [[0, 0], [0.12, 0.7], [0.95, 0.9], [1.1, 0]], [[0, 340], [0.6, 760], [1.1, 420]], { q: 0.6, grit: 0.3, rate: 90 }), 1.1], [1.1, thump(hit, 84, 0.16, 600), 1.3], [1.1, hit('box', 205, { t: 0.09, hard: 1400 }), 0.5], [1.24, hit('steel', 640, { t: 0.06, hard: 3400, noise: 0.8 }), 0.55], [1.28, air(0.35, [[0, 0], [0.02, 0.7], [0.35, 0]], 3000, { q: 0.4 }), 0.45]]); }),
  metro_arrive: S(24000, (q) => { const { sr, air, squeak, mix, hit } = q, T = 9, v = (t) => (t < 2.2 ? 0.92 : Math.max(0, 0.92 * (1 - (t - 2.2) / 5.9))), near = (t) => { const u = Math.min(1, t / 2.6); return u * u * (3 - 2 * u); }, x = roar(q, T, v, { low: 100, mid: 520, hi: 1700 }), m = motor(q, T, v, (t) => (t > 2.4 && t < 7.7 ? 0.10 * Math.min(1, (t - 2.4) / 0.6, (7.7 - t) / 0.5) : 0)); for (let i = 0; i < x.length; i++) x[i] = x[i] * (0.04 + 0.96 * near(i / sr)) + m[i]; clicks(q, x, T, v, { mps: 15, g: 0.45, f: 76, from: 1.6 }); return room(mix(T + 0.4, [[0, air(3.4, [[0, 0], [1.6, 0.9], [2.6, 0.5], [3.4, 0]], [[0, 160], [1.8, 480], [3.4, 260]], { q: 0.5, src: 'pink' }), 1.5], [0, x, 1], [5.4, squeak(2.6, [[0, 2900], [1.4, 2600], [2.6, 1900]], [[0, 0], [0.8, 0.10], [2.1, 0.14], [2.6, 0]], { shake: 0.012, amps: [1, 0.35, 0.2] }), 0.9], [8.1, thump(hit, 62, 0.2, 380), 0.6], [8.25, air(0.8, [[0, 0], [0.02, 0.7], [0.8, 0]], [[0, 3800], [0.8, 2000]], { q: 0.4 }), 0.6]]), sr, 1.6, 1.6, 0.4, 0.16, 0.6)[0]; }),
  metro_depart: S(24000, (q) => { const { sr, air, mix } = q, T = 9, v = (t) => (t < 0.5 ? 0 : Math.min(0.95, (t - 0.5) / 7)), x = roar(q, T, v, { low: 100, mid: 520, hi: 1700 }), m = motor(q, T, v, (t) => (t > 0.45 ? 0.12 * Math.min(1, (t - 0.45) / 0.3) : 0)); for (let i = 0; i < x.length; i++) x[i] += m[i]; clicks(q, x, 8.2, v, { mps: 15, g: 0.45, f: 76, from: 0.5 }); const gone = env(x.length, sr, [[0, 1], [5.6, 1], [T, 0.03]], 'cos'); for (let i = 0; i < x.length; i++) x[i] *= gone[i]; sweep(x, sr, 'lp', glide(x.length, sr, [[0, 7000], [5.8, 6000], [T, 420]]), 0.7); return room(mix(T + 0.2, [[0, air(0.45, [[0, 0], [0.02, 0.6], [0.45, 0]], 2800, { q: 0.4 }), 0.6], [0, x, 1], [6.2, air(2.8, [[0, 0], [1, 0.5], [2.8, 0]], [[0, 420], [2.8, 180]], { q: 0.5, src: 'pink' }), 1.1]]), sr, 1.8, 1.7, 0.4, 0.18, 0.9)[0]; }),
  train_arrive: S(24000, (q) => { const { sr, air, squeak, mix, hit } = q, T = 11, v = (t) => (t < 2 ? 0.7 : Math.max(0, 0.7 * (1 - (t - 2) / 8))), near = (t) => { const u = Math.min(1, t / 2.8); return u * u; }, x = roar(q, T, v, { low: 90, mid: 460, hi: 1500 }), m = motor(q, T, (t) => v(t) * 0.6, () => 0.05, { top: 300, steps: [0.2] }); for (let i = 0; i < x.length; i++) x[i] = (x[i] + m[i]) * (0.05 + 0.95 * near(i / sr)); clicks(q, x, T, v, { mps: 15, g: 0.85, f: 80, from: 1.4 }); return mix(T + 0.6, [[0, x, 1], [6.4, squeak(3.5, [[0, 2300], [1.6, 2500], [3.5, 1500]], [[0, 0], [1, 0.12], [2.9, 0.2], [3.5, 0]], { shake: 0.018, amps: [1, 0.5, 0.3, 0.15] }), 0.8], [10, thump(hit, 58, 0.25, 420), 1], [10.02, hit('steel', 300, { t: 0.25, hard: 1800 }), 0.3], [10.2, air(1.1, [[0, 0], [0.02, 0.8], [1.1, 0]], [[0, 4200], [1.1, 1800]], { q: 0.4 }), 0.6]]); }),
  train_depart: S(24000, (q) => { const { sr, air, mix, hit } = q, T = 10, v = (t) => (t < 0.7 ? 0 : Math.min(0.75, (t - 0.7) / 10)), x = roar(q, T, v, { low: 90, mid: 460, hi: 1500 }), m = motor(q, T, (t) => v(t) * 0.6, (t) => (t > 0.6 ? 0.11 * Math.min(1, (t - 0.6) / 0.5) : 0), { top: 300, steps: [0.2] }); for (let i = 0; i < x.length; i++) x[i] += m[i]; clicks(q, x, T, v, { mps: 16, g: 0.85, f: 80, from: 0.7 }); const gone = env(x.length, sr, [[0, 1], [7, 1], [T, 0.05]], 'cos'); for (let i = 0; i < x.length; i++) x[i] *= gone[i]; return mix(T + 0.1, [[0, air(0.6, [[0, 0], [0.02, 0.7], [0.6, 0]], 3000, { q: 0.4 }), 0.6], [0.62, thump(hit, 58, 0.25, 420), 0.9], [0.8, thump(hit, 64, 0.2, 420), 0.5], [0, x, 1]]); }),
  train_pass: S(24000, (q) => { const { sr } = q, T = 8, v = () => 0.95, x = roar(q, T, v, { low: 100, mid: 620, hi: 2200 }); clicks(q, x, 6.6, v, { mps: 21, g: 1.15, f: 84, from: 1.1 }); const e = env(x.length, sr, [[0, 0.02], [1.3, 0.55], [1.9, 1], [5.9, 1], [6.5, 0.5], [T, 0.02]], 'cos'); for (let i = 0; i < x.length; i++) x[i] *= e[i]; sweep(x, sr, 'lp', glide(x.length, sr, [[0, 700], [1.7, 8000], [6, 8000], [T, 600]]), 0.7); return x; }),
  // The electric local's two-tone horn: low, high, or both.
  train_horn: S(24000, (q) => { const { sr, r, k } = q, L = [[[0, 1.1, 0], [1.2, 1.5, 1]], [[0, 2.2, 2]], [[0, 0.5, 1], [0.62, 0.5, 1], [1.24, 1.3, 0]]][k], x = buf(4.6, sr); for (const [t, d, h] of L) for (const f of h === 2 ? [330, 415] : h ? [415] : [330]) { const n = Math.ceil(d * sr), F = glide(n, sr, [[0, f * 0.9], [0.09, f], [d - 0.12, f], [d, f * 0.94]]), y = harm(F, sr, Array.from({ length: 16 }, (_, i) => Math.exp(-((((i + 1) * f - 900) / 900) ** 2)) + 0.35 / (i + 1))), w = white(n, r); filt(w, sr, 'bp', 1600, 0.6); for (let i = 0; i < n; i++) { const u = i / sr; y[i] = (Math.tanh(y[i] * 0.7) + w[i] * 0.10) * Math.min(1, u / 0.08) * Math.min(1, (d - u) / 0.14); } add(x, y, t * sr, 0.7); } const e = x.slice(); lp1(e, sr, 1200); for (const [d, g] of [[0.27, 0.22], [0.49, 0.14], [0.83, 0.1]]) add(x, e, d * sr, g); return x; }),
  rail_joint: S(24000, ({ hit, r, mix, k }) => mix(0.7, [[0, joint(hit, r, 80 + k * 3), 1], [0.17 + k * 0.012, joint(hit, r, 84 + k * 3), 0.85]])),
  announce: S(24000, (q) => { const { sr, r, k } = q, x = notice(sr, r, k, k === 2 ? { f0: 128, size: 1, phrases: 2 } : { f0: 205 + k * 9, phrases: 2 + (k % 2) }), c = TRANSIT.station_chime[1](r, 32000, 0), o = buf(x.length / sr + 1.9, sr); const m = Math.floor(c.length * 0.75) - 2; for (let i = 0; i < m && i < o.length; i++) { const p = i / 0.75, a = Math.floor(p); o[i] += (c[a] + (c[a + 1] - c[a]) * (p - a)) * 0.5; } add(o, x, 1.75 * sr); return o; }),
  announce_metro: S(24000, (q) => { const { sr, r, k } = q, x = notice(sr, r, k, { f0: 218, hall: 0, phrases: 2 - (k === 2 ? 1 : 0) }), o = buf(x.length / sr + 1.1, sr), c = chime(q, HERS, { t: 0.7 }); add(o, c, 0, 0.55); add(o, x, 1 * sr); return o; }),
  gate_ok: S(32000, (q) => q.mix(0.75, [[0, q.beep(0.11, 1568, { amps: [1, 0, 0.25, 0, 0.08] }), 0.6], [0.14, TRANSIT.gate_flap[1](q.r, q.sr, 0), 0.8]])),
  gate_no: S(32000, (q) => q.mix(0.7, [[0, q.beep(0.15, 392, { amps: [1, 0, 0.45, 0, 0.25, 0, 0.12] }), 0.6], [0.21, q.beep(0.26, 330, { amps: [1, 0, 0.45, 0, 0.25, 0, 0.12] }), 0.6]])),
  gate_flap: S(32000, ({ squeak, hit, air, mix, k }) => mix(0.5, [[0, squeak(0.2, [[0, 240 + k * 20], [0.2, 420]], [[0, 0], [0.04, 0.3], [0.2, 0]], { shake: 0.01, amps: [1, 0.6, 0.4, 0.3, 0.2, 0.2] }), 0.6], [0.02, air(0.18, [[0, 0], [0.08, 0.5], [0.18, 0]], 700, { q: 0.6 }), 0.6], [0.2, thump(hit, 128 + k * 14, 0.07, 700), 1], [0.21, hit('box', 330, { t: 0.05, hard: 1600 }), 0.4]])),
  ticket: S(44100, ({ crackle, air, hit, mix, k }) => mix(0.35, [[0, crackle(0.12, [[0, 900], [0.12, 2600]], { lo: 2000, hi: 9000, ms: 1.4, pow: 2.4 }), 1], [0, air(0.12, [[0, 0], [0.1, 0.8], [0.12, 0]], [[0, 2600], [0.12, 5200 + k * 400]], { q: 0.7 }), 0.6], [0.13, crackle(0.12, [[0, 700], [0.12, 0]], { lo: 1500, hi: 6000, ms: 1.6 }), 0.4], [0.12, hit('wood', 1300, { t: 0.01 }), 0.15]])),
  ticket_machine: S(32000, ({ sr, r, hit, crackle, mix, k }) => { const T = 0.62 + k * 0.16, n = Math.ceil(T * sr), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, line = (t * 19) % 1; x[i] = (Math.sin(TAU * 620 * t) * 0.5 + Math.sin(TAU * 1240 * t) * 0.35 + r.s() * 0.45) * (line < 0.72 ? 1 : 0.25) * Math.min(1, t / 0.01, (T - t) / 0.01); } filt(x, sr, 'bp', 1700, 0.6); return mix(T + 0.4, [[0, x, 1], [T + 0.03, hit('steel', 1100, { t: 0.05, hard: 5200, noise: 1 }), 0.8], [T + 0.1, crackle(0.16, 900, { lo: 1800, hi: 7000, ms: 1.6 }), 0.5]]); }),
  guard_whistle: S(32000, ({ sr, r, k, mix }) => mix(1.5, k ? [[0, whistle(sr, r, 2780, 0.35)], [0.48, whistle(sr, r, 2780, 0.8)]] : [[0, whistle(sr, r, 2820, 1.2)]])),
  police_whistle: S(32000, ({ sr, r, k, mix }) => mix(1.6, [[[0, 0.22], [0.32, 0.22], [0.64, 0.5]], [[0, 0.7]], [[0, 0.15], [0.22, 0.15], [0.5, 0.15], [0.72, 0.4]]][k].map(([t, d]) => [t, whistle(sr, r, 3150 + k * 90, d, { trill: 38, depth: 0.05 })]))),
  crossing_bell: S(32000, ({ sr, hit }) => { const T = 4, o = new Float32Array(T * sr); for (let i = 0; i < 9; i++) addw(o, hit('gong', 905, { t: 1, ms: 1.5, hard: 5200, noise: 0.3, twin: 0.002 }), i / 9 * o.length, i % 2 ? 0.86 : 1); return o; }),
  // ---- the river
  ferry_horn: S(24000, ({ sr, r, k }) => { const d = [2.3, 1.2][k], x = buf(d + 2.6, sr), put = (t, dur) => { for (const f of [174, 220]) { const n = Math.ceil(dur * sr), F = glide(n, sr, [[0, f * 0.82], [0.25, f], [dur - 0.3, f], [dur, f * 0.88]]), y = harm(F, sr, Array.from({ length: 18 }, (_, i) => Math.exp(-((((i + 1) * f - 560) / 520) ** 2)) + 0.4 / (i + 1))), w = pink(n, r); filt(w, sr, 'bp', 700, 0.6); for (let i = 0; i < n; i++) { const u = i / sr; y[i] = (Math.tanh(y[i] * 0.6) + w[i] * 0.35) * Math.min(1, u / 0.2) * Math.min(1, (dur - u) / 0.28); } add(x, y, t * sr, 0.7); } }; put(0, d); if (k) put(1.5, 0.9); const e = x.slice(); lp1(e, sr, 700); for (const [t, g] of [[0.55, 0.22], [1.1, 0.14], [1.6, 0.08]]) add(x, e, t * sr, g); return x; }),
  ferry_dock: S(24000, ({ sr, r, hit, squeak, creak, bubbles, mix }) => { const P = [[0, thump(hit, 48, 0.5, 260), 2], [0, hit('gong', 118, { t: 0.8, hard: 420, noise: 0.5 }), 0.7], [0.12, squeak(0.9, [[0, 210], [0.5, 330], [0.9, 180]], [[0, 0], [0.2, 0.3], [0.9, 0]], { shake: 0.06, noise: 0.2 }), 0.9], [0.5, thump(hit, 56, 0.35, 300), 0.9], [0.3, bubbles(2.4, [[0, 260], [2.4, 40]], { lo: 240, hi: 1200 }), 0.5], [1.2, creak(1.1, [[0, 18], [0.6, 46], [1.1, 24]], { body: [[230, 1, 0.05], [560, 0.7, 0.03]] }), 2]]; for (let i = 0; i < 9; i++) P.push([1.1 + i * 0.09 + r() * 0.06, hit('steel', r.r(700, 1700), { t: 0.10, hard: 4600 }), r.r(0.1, 0.35)]); void sr; return mix(3.4, P); }),
  gangway: S(24000, ({ hit, sheet, r, mix, k }) => { const P = []; for (let i = 0; i < 12; i++) P.push([i * 0.055 + r() * 0.03, hit('steel', r.r(800, 1900), { t: 0.09, hard: 5000 }), r.r(0.15, 0.5)]); P.push([0.72, hit(sheet(82 + k * 8, 2600, 18, 0.5), 82, { t: 0.7, hard: 1900, noise: 0.8 }), 1.5], [0.72, thump(hit, 66, 0.2, 420), 0.9], [0.98, hit(sheet(110, 2200, 12, 0.5), 110, { t: 0.4, hard: 1500 }), 0.6]); return mix(1.9, P); }),
  oar: S(24000, ({ creak, air, bubbles, mix, k }) => mix(1.9, [[0, creak(0.42, [[0, 24], [0.42, 58 + k * 8]], { body: [[310, 1, 0.045], [720, 0.7, 0.03]] }), 2.2], [0.34, air(0.8, [[0, 0], [0.09, 0.8], [0.4, 0.45], [0.8, 0]], [[0, 500], [0.2, 1200], [0.8, 520]], { q: 0.5 }), 0.8], [0.36, bubbles(0.95, [[0, 60], [0.12, 260], [0.95, 20]], { lo: 280, hi: 1300 }), 0.9], [1.35, bubbles(0.45, [[0, 40], [0.45, 5]], { lo: 700, hi: 1900 }), 0.6]])),
  pontoon: S(24000, ({ sr, r, hit, creak, bubbles, bed, slow }) => { const T = 12, n = T * sr, x = bubbles(T, 60, { lo: 190, hi: 900, wrap: true }), h = bed(T, [['bp', 330, 0.6, 1]], 'pink'), e = slow(n, 6, 0.15, 1); for (let i = 0; i < n; i++) x[i] = (x[i] * 0.7 + h[i] * 0.4) * e[i]; for (let i = 0; i < 7; i++) addw(x, hit('gong', r.r(92, 150), { t: 0.6, hard: 420, noise: 0.5 }), r() * n, r.r(0.2, 0.7)); for (let i = 0; i < 6; i++) { const d = r.r(0.5, 1.1); addw(x, creak(d, [[0, r.r(14, 24)], [d * 0.6, r.r(30, 60)], [d, r.r(16, 26)]], { body: [[270, 1, 0.05], [610, 0.7, 0.035], [1500, 0.3, 0.02]] }), r() * n, 1.6); } for (let i = 0; i < 9; i++) addw(x, hit('steel', r.r(500, 1300), { t: 0.12, hard: 3000 }), r() * n, 0.12); return x; }),
};
void hp1; void around;

$22 = { INSIDE: INSIDE, TRANSIT: TRANSIT }; __reg["src/audio/dsp/fx_transit.js"] = $22;
}
// ---- src/audio/score/stings.js
{
const Score = $12.Score;
// Stingers: a few seconds each, all in D so they sit on top of whatever cue is playing. Rendered whole (bounce.js) and played as one sound.

const M = { piano: { lv: -25, rev: 0.4, ped: 1, rel: 0.6 }, celesta: { lv: -25, pan: 0.2, rev: 0.5, ped: 1 }, harp: { lv: -29, pan: -0.3, rev: 0.45, ped: 1 }, strings: { lv: -27, rev: 0.45 }, pad: { lv: -31, rev: 0.35 }, guitar: { lv: -26, pan: -0.15, rev: 0.2, ped: 1, rel: 0.25 }, flute: { lv: -26, pan: 0.15, rev: 0.45 }, rhodes: { lv: -26, rev: 0.35, ped: 1, rel: 0.5 }, vibes: { lv: -26, pan: 0.2, rev: 0.45, ped: 1 }, kalimba: { lv: -25, pan: 0.15, rev: 0.3 }, pizz: { lv: -26, pan: -0.2, rev: 0.28 }, marimba: { lv: -27, pan: 0.2, rev: 0.25 }, glock: { lv: -32, pan: 0.35, rev: 0.5 }, bass: { lv: -29, rev: 0.05, rel: 0.4 }, perc: { lv: -38, pan: 0.25, rev: 0.3 }, esraj: { lv: -26, pan: 0.05, rev: 0.45 } };
const S = (seed, u, use, o = {}) => new Score({ key: 62, bar: 8, u, seed, breath: 0.05, phrase: 2, tail: 3.2, mix: Object.fromEntries(use.map((k) => [k, M[k]])), ...o });

const sting_found = (seed) => S(seed, 0.17, ['celesta', 'harp', 'pad']).harm(0, 'Gmaj9 | Dadd9').line('celesta', 0, "_:2 1:1 2:1 3:1 5:1 6:2 | 1':8", { v: 0.6, oct: 1 }).comp('harp', 0, 2, '0 9 1 2 3 4 . .', { v: 0.4, lo: 57, hi: 81 }).pads('pad', 0, 2, { v: 0.5, shimmer: 1, att: 0.5 }).tempo(1, 0.8).out('sting_found');
const sting_reply = (seed) => S(seed, 0.26, ['celesta', 'strings', 'guitar']).harm(0, 'Dadd9 | Bm7:4 Gmaj7:4').line('celesta', 0, "1:1 2:1 3:6 | 2:1 3:1 5:6", { v: 0.6, oct: 1 }).comp('guitar', 0, 2, '0 . 1 . 2 . 3 .', { v: 0.42, lo: 55, hi: 71 }).sect('strings', 0, 2, { v: [[0, 0.2], [1.2, 0.5], [2, 0.3]], sord: 0.8, att: 0.5, lo: 55, hi: 74 }).tempo(1, 0.95).tempo(2, 0.7).out('sting_reply');
const sting_chapter = (seed) => S(seed, 0.24, ['piano', 'strings', 'harp', 'pad'], { tail: 4.5 }).harm(0, 'Gmaj7 | A7sus4:4 A:4 | Dadd9').line('piano', 0, "1':2 7:1 5:5 | 6:2 7:2 2':4 | 1':8", { v: 0.62, dbl: -12 }).comp('harp', 0, 3, '0 9 1 2 3 4 5 .', { v: 0.5, lo: 57, hi: 84, n: 5 }).sect('strings', 0, 3, { v: [[0, 0.35], [1.8, 0.75], [2.4, 0.7], [3, 0.2]], sord: 0.35, lo: 54, hi: 76, att: 0.3 }).pads('pad', 0, 3, { v: 0.5, shimmer: 0.9, att: 0.6 }).tempo(0, 1).tempo(2, 0.8).tempo(3, 0.7).out('sting_chapter');
const sting_day = (seed) => S(seed, 0.21, ['guitar', 'flute', 'celesta']).harm(0, 'Dadd9 | G/D | Dadd9').comp('guitar', 0, 3, "0' 2 3 4 3 2 4 3", { v: 0.5, lo: 55, hi: 74 }).line('flute', 0, "_:4 5:1 6:1 1':2 | -:4 3':2~ 2':2 | 1':8", { v: 0.6 }).line('celesta', 2, "_:2 5:1 6:1 1':4", { v: 0.42, oct: 1 }).tempo(2, 0.85).tempo(3, 0.7).out('sting_day');
const sting_sleep = (seed) => S(seed, 0.36, ['rhodes', 'pad', 'celesta'], { tail: 4.5 }).harm(0, 'Gmaj9 | F#m7:4 Em9:4 | Dmaj9').line('rhodes', 0, "3':2 2':1 1':3 5:2 | 6:2 5:2 3:4 | 2:8", { v: 0.5 }).comp('rhodes', 0, 3, '012 . . . 3 . . .', { v: 0.32, lo: 54, hi: 69, n: 3 }).pads('pad', 0, 3, { v: 0.5, shimmer: 0.6, att: 0.8 }).line('celesta', 2, "_:4 1':4", { v: 0.32 }).tempo(1, 0.94).tempo(2, 0.8).tempo(3, 0.6).out('sting_sleep');
const sting_home = (seed) => S(seed, 0.27, ['guitar', 'celesta', 'strings', 'bass'], { tail: 4 }).harm(0, 'Gmaj7 | D/F# | Em7:4 A7:4 | Dadd9').comp('guitar', 0, 4, "0' 2 3 4 3 2 3 2", { v: 0.54, lo: 55, hi: 74 }).line('celesta', 0, "1':3 7:1 5:4 | 6:3 5:1 3:4 | 4:3 3:1 2:4 | 1:8", { v: 0.6 }).sect('strings', 0, 4, { v: [[0, 0.25], [2.5, 0.66], [4, 0.2]], sord: 0.6, lo: 55, hi: 74 }).comp('bass', 0, 4, '0 . . . . . . .', { v: 0.55, len: 7, blo: 31, bhi: 43 }).tempo(2, 0.98).tempo(3, 0.82).tempo(4, 0.62).out('sting_home');
const sting_pay = (seed) => S(seed, 0.13, ['pizz', 'marimba', 'glock', 'bass']).harm(0, 'D | G:4 A:4 | D').line('pizz', 0, "1:1 _:1 3:1 5:1 _:1 6:1 5:2 | 4:1 6:1 1':2 7:1 2':1 _:2 | 1':8", { v: 0.66, len: 1 }).comp('marimba', 0, 2, '1 . 23 . 1 . 23 .', { v: 0.44, lo: 57, hi: 74, n: 3, len: 1 }).comp('bass', 0, 3, "0' . . . 9 . . .", { v: 0.6, len: 3, blo: 38, bhi: 50 }).line('glock', 1, "_:6 5':1 6':1 | 1'':6 _:2", { v: 0.6 }).tempo(2, 0.9).out('sting_pay');
const sting_friend = (seed) => S(seed, 0.21, ['kalimba', 'guitar', 'pad']).harm(0, 'Gadd9 | Dadd9').line('kalimba', 0, "5:1 6:1 1':2 _:1 6:1 1':2 | 3':8", { v: 0.6 }).comp('guitar', 0, 2, '0 1 2 3 . . . .', { v: 0.42, lo: 55, hi: 71 }).pads('pad', 0, 2, { v: 0.45, shimmer: 0.6, att: 0.5 }).tempo(1, 0.85).out('sting_friend');
const sting_sad = (seed) => S(seed, 0.33, ['piano', 'esraj', 'pad'], { tail: 4 }).harm(0, 'Bm7 | Gm6 | Dadd9').line('piano', 0, "6:2 5:1 3:5 | 4:2 3:1 1:5 | 2:8", { v: 0.46 }).line('esraj', 1, "b6,:8~ | 5,:8", { v: 0.42 }).pads('pad', 0, 3, { v: 0.4, shimmer: 0.2, att: 0.6 }).tempo(1, 0.94).tempo(2, 0.8).tempo(3, 0.6).out('sting_sad');
const sting_near = (seed) => S(seed, 0.24, ['vibes', 'piano', 'strings', 'perc'], { tail: 3.6 }).harm(0, 'Gmaj9 | A7sus4 | Bm9').line('vibes', 0, "1':1 2':1 3':6 | 2':1 3':1 5':2 _:4 | _:8", { v: 0.6 }).line('piano', 0, "_:4 1':2 7:1 5:1 | 6:3 _:5 | _:4 1':4", { v: 0.52 }).sect('strings', 0, 1.5, { v: [[0, 0.3], [1.4, 0.85]], sord: 0.4, att: 0.3, lo: 55, hi: 76 }).beat('perc', 1, 3, '. . . . tick:.8 . tick:.6 . | tick:.6 . tick:.5 . . . . .', { v: 0.7, human: 0 }).tempo(1.5, 1.05).tempo(2, 0.9).out('sting_near');
const sting_win = (seed) => S(seed, 0.105, ['pizz', 'marimba', 'strings', 'glock', 'perc', 'bass'], { tail: 3 }).harm(0, 'G:4 A:4 | D | D').line('pizz', 0, "5:1 6:1 1':1 2':1 3':1 _:1 2':1 3':1 | 5':2 _:6", { v: 0.7, len: 1 }).line('marimba', 0, "5:1 6:1 1':1 2':1 3':1 _:1 2':1 3':1 | 5':4 _:4", { v: 0.6, len: 1 }).comp('bass', 0, 2, "0' . . . 0 . . .", { v: 0.64, len: 3, blo: 31, bhi: 43 }).sect('strings', 0.5, 3, { v: [[0.5, 0.35], [1, 0.76], [3, 0.2]], sord: 0.2, att: 0.08, lo: 57, hi: 79 }).line('glock', 1, "1':1 3':1 5':1 1'':5", { v: 0.5 }).beat('perc', 1, 2, 'manjira:.9 . . . . . . .').tempo(1, 0.95).tempo(2, 0.8).out('sting_win');

$23 = { sting_found: sting_found, sting_reply: sting_reply, sting_chapter: sting_chapter, sting_day: sting_day, sting_sleep: sting_sleep, sting_home: sting_home, sting_pay: sting_pay, sting_friend: sting_friend, sting_sad: sting_sad, sting_near: sting_near, sting_win: sting_win }; __reg["src/audio/score/stings.js"] = $23;
}
// ---- src/audio/sfx.js
{
const mutePeople = $1.mutePeople; const peopleHeard = $1.peopleHeard; const peopleMuted = $1.peopleMuted; const SOUNDS = $2.SOUNDS; const dc = $0.dc; const fades = $0.fades; const gain = $0.gain; const hash = $0.hash; const hp1 = $0.hp1; const loudness = $0.loudness; const rng = $0.rng; const UI = $6.UI; const KITCHEN = $7.KITCHEN; const PAPER = $8.PAPER; const TOOLS = $9.TOOLS; const HOUSE = $18.HOUSE; const BODY_FX = $18.BODY_FX; const NATURE = $19.NATURE; const CITY = $20.CITY; const HORNS = $21.HORNS; const BELLS = $21.BELLS; const ROAD = $21.ROAD; const ENGINES = $21.ENGINES; const INSIDE = $22.INSIDE; const TRANSIT = $22.TRANSIT; const STINGS = $23; const bounce = $17.bounce;
// Renders one catalogue sound: finds its recipe, cleans it, and sets the loudness given in names.js. Runs in the worker, in the page and in Node.















// name -> [sample rate, (random, sample rate, variant) => buffer or [left, right]]
const RECIPES = { ...UI, ...KITCHEN, ...PAPER, ...TOOLS, ...HOUSE, ...BODY_FX, ...NATURE, ...CITY, ...HORNS, ...BELLS, ...ROAD, ...ENGINES, ...INSIDE, ...TRANSIT };
for (const k of Object.keys(STINGS)) RECIPES[k] = [32000, () => bounce(STINGS[k](5), 32000).ch];

const variants = (name) => SOUNDS[name]?.n || 1;

// -> { ch: [Float32Array, ...], sr, loop } or null
// With people muted, a sound that has people in it is made twice: once with them, to learn how loud its other parts (feet, cups, chimes) belong, and once without.
function sfx(name, k = 0) {
  const q = peopleMuted(); if (!q) { peopleHeard(); const x = bake(name, k); if (x) x.talk = peopleHeard(); return x; }
  peopleHeard(); let x = bake(name, k); if (!peopleHeard() || !x) return x;
  mutePeople(false); try { x = bake(name, k); } finally { mutePeople(true); } x = bake(name, k, x.g); x.talk = true; peopleHeard(); return x;
}
function bake(name, k, fix) {
  const rec = RECIPES[name], def = SOUNDS[name]; if (!rec || !def) return null;
  const [sr, make] = rec, out = make(rng(hash(name + '#' + k)), sr, k); let ch = Array.isArray(out) ? out : [out];
  for (const c of ch) {
    let bad = 0; for (let i = 0; i < c.length; i++) if (!(Math.abs(c[i]) < 1e6)) { c[i] = 0; bad++; }
    if (bad) console.warn('audio: ' + name + ' made ' + bad + ' bad samples');
    if (def.loop) dc(c); else hp1(c, sr, 24);
  }
  if (def.loop) { // stray clicks in a bed must not jump out of it
    const q = loudness(ch, sr), lim = Math.pow(10, (q.I + 15) / 20);
    if (q.peak > lim) for (const c of ch) for (let i = 0; i < c.length; i++) c[i] = lim * Math.tanh(c[i] / lim);
  } else { // cut the silence off the end
    let p = 0, e = 0; for (const c of ch) for (let i = 0; i < c.length; i++) p = Math.max(p, Math.abs(c[i]));
    for (const c of ch) for (let i = c.length - 1; i >= 0; i--) if (Math.abs(c[i]) > p * 0.0007) { e = Math.max(e, i); break; }
    e = Math.min(ch[0].length, e + Math.round(0.012 * sr)); ch = ch.map((c) => fades(c.slice(0, e), sr, 0.0006, 0.01));
  }
  const L = loudness(ch, sr), at = def.loop ? L.I : L.M, most = Math.min(Math.pow(10, (def.lv - at) / 20), 0.94 / (L.peak + 1e-9)), g = fix === undefined ? most : Math.min(fix, most);
  for (const c of ch) gain(c, g);
  return { ch, sr, loop: !!def.loop, g };
}

$24 = { RECIPES: RECIPES, variants: variants, sfx: sfx }; __reg["src/audio/sfx.js"] = $24;
}
// ---- src/audio/score/themes.js
{

// The tunes. Degrees of the major scale; numbers after ":" are units (eighths).
//
// The purse counts down from ten thousand, the notebook counts up. So Arko's tune falls in steps, long-short-long, like the words
// "dosh ha-jar"; T.'s tune climbs in steps, short-short-long, like the call of the titir, the bird she is named after.
// They were written over the same chords, half a bar apart: when one moves the other rests. The score keeps them apart
// (hers in `book`, his in `title`, both but never together in `nearmiss`) until `meeting`, where they are played at once and end on the same note.

const ARKO = {
  a: "1':2 7:1 5:3 | 6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 3:1 5:3",        // asks; its last three notes are already hers
  b: "1':2 7:1 5:3 | 6:2 1':1 3':3 | 2':2 1':1 6:2 5:1 | 5:6",        // looks up
  c: "1':2 7:1 5:3 | 6:2 5:1 3:3 | 4:2 3:1 2:3 | 1:6",                // comes home
  bridge: "3':3 2':2 1':1 | 2':3 7:3 | 1':3 7:2 6:1 | 7:2 5:1 2':3 | 6:2 7:1 1':3 | 2':2 3':1 5':3 | 4':2 3':1 2':2 1':1 | 2':3 7:3",
  // the same in four-four, for walking
  a4: "1':3 7:1 5:4 | 6:3 5:1 3:4 | 4:3 3:1 1:4 | 2:2 3:2 5:4", b4: "1':3 7:1 5:2 5:1 7:1 | 6:2 1':2 3':4 | 2':3 1':1 6:2 5:2 | 5:8", c4: "1':3 7:1 5:4 | 6:3 5:1 3:2 3:1 5:1 | 4:3 3:1 2:3 1:1 | 1:8",
  a4run: "1':3 7:1 5:2 5:1 7:1 | 6:3 5:1 3:2 3:1 5:1 | 4:3 3:1 1:2 1:1 3:1 | 2:2 3:2 5:4",
};
const HARM = {
  a: 'D | Bm7 | Gmaj7 | A7sus4:3 A:3', b: 'D/F# | Gmaj7 | Em7:3 A7:3 | Dadd9', c: 'D/F# | Bm7 | Em7:3 A7:3 | Dadd9',
  dusk: 'Gmaj7 | F#m7 | Em7 | A9sus4', // the same tune remembered
  bridge: 'Bm7 | F#m7 | Gmaj7:3 A/G:3 | F#m7:3 A7:3 | Bm7 | D/F# | G:3 Em7:3 | A7sus4:3 A7:3',
};
// Her tune, in its own bars. Played with his, it starts on the fourth eighth.
const TITIR = { up: "1:1 2:1 3:4 | 2:1 3:1 5:4 | 3:1 5:1 6:4 | 5:1 6:1 1':4", turn: "6:1 5:1 3:4 | 5:1 6:1 1':4 | 2':1 1':1 6:4 | 6:1 7:1 1':4", harm: 'D | Bm7 | Gmaj7 | A7sus4 | F#m7 | Gmaj9 | Em7 | A7:2 D:4' };
// Ma's lullaby, in G: the flat seventh comes down like a hand on the hair.
const MA = { a: "5:3 3:2 2:1 | 3:2 2:1 1:3 | 2:2 1:1 6,:3 | 5,:3 1:3 | 5:3 3:2 2:1 | 3:2 5:1 6:3 | 5:2 3:1 2:2 3:1 | 1:6", b: "1':3 b7:2 6:1 | 5:3 6:3 | 5:2 4:1 3:3 | 2:4 5:2 | 1':3 b7:2 6:1 | 5:2 6:1 3:3 | 4:2 3:1 2:2 1:1 | 1:6", ha: 'G | Em7 | Cadd9 | G/B | G | G/B:3 C:3 | G/D:3 D7:3 | G', hb: 'G7/F | C/E | G/D | D7sus4:3 D7:3 | G7/F | C/E:3 G/D:3 | Cm6:3 D7:3 | G' };
const WALK = { a: "5,:1 1:1 2:1 3:3 2:1 1:1 | 2:3 5:1 3:4 | 5:1 6:1 5:1 3:3 2:1 1:1 | 2:6 _:2", b: "5,:1 1:1 2:1 3:3 5:1 6:1 | 1':3 6:1 5:4 | 4:1 3:1 2:1 1:2 2:1 7,:1 5,:1 | 1:6 _:2", ha: 'G | Em7 | Cmaj7 | D7sus4', hb: 'G/B | Cmaj7 | Am7:4 D7:4 | G' };
const TRAM = { a: "3:2 4:1 5:3 | 6:2 5:1 3:3 | 2:2 3:1 4:3 | 3:6 | 3:2 4:1 5:3 | 1':2 7:1 6:3 | 5:2 3:1 2:3 | 1:6", ha: 'G | Cadd9 | D7 | G/B | G | Cmaj7 | D7sus4:3 D7:3 | G' };
const PUJA = { a: "5:2 6:1 1':3 | 2':2 1':1 6:3 | 5:2 6:1 5:2 3:1 | 2:2 3:1 5:3 | 5:2 6:1 1':2 2':1 | 3':2 2':1 1':3 | 6:2 1':1 2':2 1':1 | 1':6", b: "3':1 3':1 2':1 1':2 6:1 | 1':1 1':1 6:1 5:3 | 3:1 5:1 6:1 1':2 6:1 | 5:6 | 3':1 3':1 2':1 1':2 6:1 | 1':1 2':1 1':1 6:3 | 5:1 6:1 1':1 2':2 1':1 | 1':6", ha: 'D | G | D/F# | A | D | Bm | G:3 A:3 | D', hb: 'D | G | Bm | A | D | G | Em:3 A:3 | D' };

$25 = { ARKO: ARKO, HARM: HARM, TITIR: TITIR, MA: MA, WALK: WALK, TRAM: TRAM, PUJA: PUJA }; __reg["src/audio/score/themes.js"] = $25;
}
// ---- src/audio/score/cues_day.js
{
const Score = $12.Score; const ARKO = $25.ARKO; const HARM = $25.HARM; const TITIR = $25.TITIR; const WALK = $25.WALK; const MA = $25.MA;
// Cues for the city by foot and by hour. Each function writes one performance ("take") of a cue; the seed chooses between equally good ways of playing it.
// mix: per channel { inst, lv: loudness it should have in LUFS (levels.js holds the gains that achieve it), pan, rev: hall send, ped: let notes ring to the next chord, rel: release seconds }.
// layers: which situation brings a layer in: on, move, run, still (see music.js).
 

function title(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.435, seed, breath: 0.07, phrase: 4, tail: 6, rest: 7, trim: 0, mix: { piano: { lv: -24.5, rev: 0.34, ped: 1, rel: 0.5 }, left: { inst: 'piano', lv: -30, rev: 0.30, ped: 1, rel: 0.5 }, strings: { lv: -27, rev: 0.42 }, pad: { lv: -33, rev: 0.30 }, flute: { lv: -27, pan: 0.22, rev: 0.55 }, esraj: { lv: -25.5, pan: -0.12, rev: 0.45 }, harp: { lv: -33, pan: -0.38, rev: 0.45, ped: 1 }, celesta: { lv: -32, pan: 0.35, rev: 0.6, ped: 1 } } });
  S.harm(0, 'Dadd9 | Gmaj7/D | Dadd9 | Gmaj7/D').harm(4, HARM.a).harm(8, HARM.b).harm(12, HARM.dusk).harm(16, HARM.c).harm(20, HARM.bridge).harm(28, HARM.a).harm(32, HARM.c).harm(36, 'Gmaj7/D | Dadd9 | Gmaj7/D | Dadd9');
  S.pads('pad', 0, 20, { v: 0.62, lo: 57, hi: 78, shimmer: 0.8, breath: 0.4 }).pads('pad', 20, 40, { v: 0.5, lo: 57, hi: 78, shimmer: 0.6 });
  S.comp('harp', 0, 4, '0 9 1 2 3 4 | 0 9 1 2 4 3', { v: 0.36, lo: 57, hi: 81, n: 4 });
  S.line('flute', 1, "_:3 5:1 6:1 1':1 | -:5 _:1 | _:3 1':1 2':1 3':1 | -:6", { v: 0.42, layer: 'lead' }); // her tune is already in the air
  S.line('piano', 4, ARKO.a, { v: 0.52 }).line('piano', 8, ARKO.b, { v: 0.58 });
  S.comp('left', 4, 12, '0 . 1 2 . 1 | 0 . 2 1 . 2', { v: 0.36, lo: 50, hi: 66, n: 3, blo: 38, bhi: 50 });
  S.line('piano', 12, ARKO.a, { v: 0.62, dbl: -12 }).sect('strings', 12, 20, { v: [[12, 0.30], [16, 0.55], [19, 0.42]], sord: 0.75, lo: 55, hi: 76 });
  S.line('piano', 16, ARKO.c, { v: 0.62, dbl: -12 }).comp('left', 12, 20, '0 9 1 2 1 9 | 0 9 2 1 2 9', { v: 0.40, lo: 50, hi: 64, n: 3, blo: 36, bhi: 48 });
  S.line('esraj', 20, ARKO.bridge.replace("1':3 7:2 6:1", "1':3 7:2~ 6:1").replace("6:2 7:1 1':3", "6:2 7:1~ 1':3~"), { v: 0.60, oct: -1 }).comp('left', 20, 28, '0 9 1 2 3 2 | 0 9 2 3 2 1', { v: 0.40, lo: 54, hi: 71, n: 3, blo: 36, bhi: 48 });
  S.sect('strings', 20, 28, { v: [[20, 0.38], [25, 0.62], [28, 0.72]], sord: 0.6, lo: 55, hi: 76 }).comp('harp', 24, 28, '0 1 2 3 4 3', { v: 0.36, lo: 57, hi: 81 });
  S.sect('strings', 28, 36, { v: [[28, 0.74], [32, 0.70], [35, 0.45]], sord: 0.35, top: ARKO.a + ' | ' + ARKO.c, topOct: 0, lo: 54, hi: 71, n: 2 }).line('piano', 28, ARKO.a, { v: 0.60, oct: 1, layer: 'glint' }).comp('left', 28, 36, '0 9 1 2 3 2', { v: 0.46, lo: 52, hi: 69, n: 3, blo: 36, bhi: 48 }).comp('harp', 28, 34, '0 9 1 2 3 4', { v: 0.42, lo: 57, hi: 81 });
  S.line('flute', 32, "_:3 6:1 5:1 3:1 | -:3 5:1 6:1 1':1 | -:3 2':1 1':1 6:1 | -:3 6:1 7:1 1':1", { v: 0.5 });
  S.line('piano', 36, "1':2 7:1 5:3 | _:6 | 1':2 7:1 5:3 | _:6", { v: 0.40 }).comp('left', 36, 40, '0 . 1 2 . .', { v: 0.32, lo: 50, hi: 64, n: 3 }).line('celesta', 37, "_:3 1:1 2:1 3:1 | _:6 | _:3 2:1 3:1 5:1", { v: 0.42, oct: 1 }).sect('strings', 36, 40, { v: [[36, 0.4], [40, 0.18]], sord: 0.85, lo: 55, hi: 76 });
  S.tempo(4, 1).tempo(11, 1.0).tempo(12, 0.96).tempo(20, 1.04).tempo(26, 1.05).tempo(27.8, 0.86).tempo(28.2, 1.0).tempo(34, 1.0).tempo(36, 0.86).tempo(40, 0.66); return S.out('title');
}

function morning(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.283, seed, breath: 0.018, tail: 4, rest: 40, mix: { guitar: { lv: -28.5, pan: -0.3, rev: 0.16, ped: 1, rel: 0.12 }, steel: { lv: -34, pan: 0.34, rev: 0.18, ped: 1, rel: 0.12 }, piano: { lv: -28, rev: 0.22, ped: 1, rel: 0.25 }, flute: { lv: -24.5, pan: 0.12, rev: 0.34 }, strings: { lv: -29, rev: 0.34 }, bass: { lv: -29, rev: 0.06, rel: 0.08 }, tabla: { lv: -29, pan: 0.05, rev: 0.12 }, perc: { lv: -40, pan: 0.3, rev: 0.12 }, pizz: { lv: -33, pan: -0.1, rev: 0.28 }, celesta: { lv: -34, pan: 0.4, rev: 0.4 } }, layers: { beat: 'on', lead: 'on' } });
  const go = 'D | Dsus2 | G/D | A7sus4', a = 'D | Bm7 | Gmaj7 | A7sus4:4 A:4', b = 'D/F# | Gmaj7 | Em7:4 A7:4 | Dadd9', c = 'D/F# | Bm7 | Em7:4 A7:4 | D', br = 'Bm7 | F#m7 | Gmaj7 | A | Bm7 | D/F# | Gmaj7:4 Em7:4 | A7sus4:4 A7:4';
  S.harm(0, go).harm(4, a).harm(8, b).harm(12, go).harm(16, br).harm(24, a).harm(28, c).harm(32, go);
  S.comp('guitar', 0, 36, "0' 2 3 2 9 2 4 3 | 0' 3 2 4 9 3 2 3", { v: 0.50, lo: 55, hi: 74, n: 4, blo: 38, bhi: 50 }).comp('steel', 4, 12, '. . 23 . . 24 . 3', { v: 0.36, lo: 62, hi: 79 }).comp('steel', 24, 34, '. 1 23 . . 24 . 3', { v: 0.40, lo: 62, hi: 79 });
  S.line('piano', 0, "_:4 5:1 _:1 5:1 _:1 | _:2 6:1 _:1 5:2 _:2 | _:4 1':1 _:1 7:1 _:1 | _:2 5:1 _:3 5:1 7:1", { v: 0.46, len: 0.8 });
  S.line('flute', 4, ARKO.a4run, { v: 0.62 }).line('flute', 8, ARKO.b4.replace("5:8", "5:6 _:2"), { v: 0.68 }).line('piano', 12, "_:2 3':1 2':1 1':2 5:2 | 6:4 _:4 | _:2 3':1 2':1 1':2 7:2 | 5:4 _:4", { v: 0.52 });
  S.line('piano', 16, "3':3 2':1 2':2 1':2 | 2':4 7:4 | 1':3 7:1 7:2 6:2 | 7:2 5:2 2':4 | 6:2 7:2 1':4 | 2':2 3':2 5':4 | 4':3 3':1 2':2 1':2 | 2':4 7:4", { v: 0.60 });
  S.line('flute', 24, ARKO.a4run, { v: 0.70 }).line('flute', 28, ARKO.c4.replace('1:8', "1:4 5:1 6:1 1':2"), { v: 0.70 }).line('piano', 24, ARKO.a4, { v: 0.48, oct: 1, layer: 'glint' }).line('flute', 32, "2':8 | _:8", { v: 0.55 });
  S.comp('bass', 4, 32, "0 . . 0, . . 9 . | 0 . . 9 . . 0, .", { v: 0.60, len: 1.6, blo: 33, bhi: 45 });
  S.beat('tabla', 2, 4, '. . . . . . na:.6 na:.7 | dha ge:.6 na tin:.7 na:.7 ke:.6 dhin na', { v: 0.55 }).beat('tabla', 4, 32, "dha' ge:.55 na tin:.7 na:.75 ke:.6 dhin na:.8 | dha ge:.5 na:.8 tin:.7 na:.7 ke:.6 dhin' na:.6 | dha' ge:.55 na tin:.7 na:.75 ke:.6 dhin na:.8 | dha te:.6 ti:.5 na ge:.7 na:.8 dhin' na:.8", { v: 0.60 });
  S.beat('perc', 4, 32, 'shaker:.6 shaker2:.4 shaker:.8 shaker2:.4 shaker:.6 shaker2:.4 shaker:.8 shaker2:.5', { v: 0.55 }).beat('perc', 16, 17, 'manjira:.7 . . . . . . .').beat('perc', 24, 25, 'manjira:.8 . . . . . . .');
  S.sect('strings', 16, 24, { v: [[16, 0.35], [22, 0.62], [24, 0.70]], sord: 0.55, lo: 55, hi: 76 }).sect('strings', 24, 34, { v: [[24, 0.55], [31, 0.6], [34, 0.25]], sord: 0.5, lo: 55, hi: 78 }).comp('pizz', 8, 16, '0 . . 2 . . 3 .', { v: 0.5, lo: 57, hi: 72, len: 1 }).line('celesta', 32, "_:4 1:1 2:1 3:2 | _:8 | _:4 2:1 3:1 5:2", { v: 0.45, oct: 1 });
  S.tempo(0, 0.97).tempo(4, 1).tempo(31, 1).tempo(33, 0.96).tempo(36, 0.8); return S.out('morning');
}

function walk(seed) {
  const S = new Score({ key: 67, bar: 8, u: 0.322, seed, breath: 0.022, tail: 5, rest: 50, mix: { guitar: { lv: -25, pan: -0.24, rev: 0.16, ped: 1, rel: 0.14 }, steel: { lv: -33, pan: 0.36, rev: 0.2, ped: 1 }, piano: { lv: -25, pan: 0.05, rev: 0.26, ped: 1, rel: 0.3 }, flute: { lv: -24.5, pan: 0.18, rev: 0.36 }, esraj: { lv: -25, pan: -0.05, rev: 0.36 }, strings: { lv: -30, rev: 0.36 }, pad: { lv: -36, rev: 0.3 }, bass: { lv: -28, rev: 0.05, rel: 0.1 }, brush: { lv: -36, pan: 0.08, rev: 0.14 }, tabla: { lv: -33, pan: -0.12, rev: 0.14 }, celesta: { lv: -34, pan: 0.42, rev: 0.42 } }, layers: { beat: 'move', run: 'run', lead: 'on', strings: 'on' } });
  const r = S.r, l1 = r() < 0.5 ? 'flute' : 'piano', l2 = l1 === 'flute' ? 'piano' : 'flute', ga = 'G | Em7 | Cmaj7 | D7sus4:4 D:4', gb = 'G/B | Cmaj7 | Am7:4 D7:4 | Gadd9', gd = 'Cmaj7 | Bm7 | Am7 | D9sus4', gc = 'G/B | Em7 | Am7:4 D7:4 | G';
  S.harm(0, 'G | Cmaj7/G | G | Cmaj7/G').harm(4, WALK.ha).harm(8, WALK.hb).harm(12, WALK.ha).harm(16, WALK.hb).harm(20, ga).harm(24, gb).harm(28, gd).harm(32, gc).harm(36, WALK.ha).harm(40, WALK.hb).harm(44, 'Cmaj7/G | G | Cmaj7/G | Gadd9');
  S.comp('guitar', 0, 48, "03' 2 9 4 0 3 92 4 | 0 3 92 4 0 2 9 3", { v: 0.54, lo: 55, hi: 74, n: 4, blo: 40, bhi: 52 }).comp('steel', 12, 44, '. 3 . 4 . 2 . 3 | . 4 . 3 . 3 . 2', { v: 0.34, lo: 64, hi: 81, layer: 'run' });
  const lead = (ch, bar, s, v) => S.line(ch, bar, s, { v, oct: ch === 'piano' ? 0 : 0 }); lead(l1, 4, WALK.a, 0.60); lead(l1, 8, WALK.b, 0.62); lead(l2, 12, WALK.a, 0.58); lead(l2, 16, WALK.b, 0.62);
  S.line('esraj', 20, ARKO.a4.replace("5:4 |", "5:4 |"), { v: 0.60, oct: -1 }).line('esraj', 24, ARKO.b4, { v: 0.64, oct: -1 }).line('piano', 28, ARKO.a4, { v: 0.56 }).line('flute', 32, ARKO.c4, { v: 0.60, oct: 0 }).line('celesta', 20, "_:6 1:1 2:1 | 3:4 _:2 2:1 3:1 | 5:4 _:4 | _:8", { v: 0.42, oct: 1 });
  lead(l1, 36, WALK.a, 0.62); lead(l1, 40, WALK.b, 0.62); S.line(l2, 40, "3:8 | 5:4 3:4 | 1:4 7,:4 | 3:8", { v: 0.44, oct: l2 === 'flute' ? 0 : 0 });
  S.comp('bass', 4, 47, "0 . . . 9 . 0, . | 0 . . 0, 9 . . .", { v: 0.60, len: 2, layer: 'beat', blo: 31, bhi: 43 }).sect('strings', 20, 36, { v: [[20, 0.34], [27, 0.52], [32, 0.58], [36, 0.36]], sord: 0.65, lo: 55, hi: 76 }).pads('pad', 0, 20, { v: 0.42, bass: 0 }).pads('pad', 36, 48, { v: 0.42, bass: 0 });
  S.beat('brush', 4, 46, "kick:.8 . brush:.7 . kick:.5 kick:.6 brush:.8 . | kick:.8 . brush:.7 . . kick:.6 brush:.8 brush:.3", { v: 0.60 }).beat('brush', 4, 46, 'swirl:.45 . . . swirl:.45 . . .', { v: 0.55 }).beat('tabla', 12, 44, "dha ge:.5 na:.8 tin:.6 na:.6 ke:.5 dhin na:.7 | dha te:.5 ti:.4 na:.8 ge:.6 na:.6 dhin na:.7", { v: 0.52, layer: 'run' });
  S.tempo(0, 0.96).tempo(4, 1).tempo(20, 1.01).tempo(44, 1).tempo(48, 0.8); return S.out('walk');
}

function evening(seed) {
  // the raga of early evening has a raised fourth; the harmony leans on it like low sun on a wall
  const S = new Score({ key: 62, bar: 8, u: 0.435, seed, breath: 0.05, tail: 6, rest: 45, mix: { esraj: { lv: -24, pan: -0.06, rev: 0.42 }, flute: { lv: -26, pan: 0.24, rev: 0.5 }, strings: { lv: -26, rev: 0.4 }, pad: { lv: -33, rev: 0.3 }, harp: { lv: -30, pan: 0.3, rev: 0.4, ped: 1 }, piano: { lv: -28, rev: 0.34, ped: 1, rel: 0.5 }, bass: { lv: -30, rev: 0.08, rel: 0.2 }, tabla: { lv: -34, rev: 0.2 }, manj: { lv: -44, pan: 0.4, rev: 0.5 } }, layers: { beat: 'move' } });
  const h = 'Dmaj7 | E/D | F#m7 | E/G# | Bm9 | Dmaj7/A | A/C# | D69', g = 'Bm9 | A/C# | D69 | E/D | F#m7 | Bm7 | Dmaj7/A:4 E/G#:4 | Asus4';
  S.harm(0, 'D69 | E/D | D69 | E/D').harm(4, h).harm(12, g).harm(20, h).harm(28, 'E/D | D69 | E/D | D69');
  S.pads('pad', 0, 32, { v: 0.55, lo: 57, hi: 76, shimmer: 0.7 }).comp('harp', 0, 32, "0 9 1 2 3 4 3 2 | 0 9 1 3 2 4 3 1", { v: 0.38, lo: 57, hi: 78, n: 4 }).comp('bass', 4, 31, '0 . . . 9, . . . ', { v: 0.5, len: 3.6, blo: 33, bhi: 45 });
  S.line('esraj', 4, "7,:2 2:2~ 3:4 | #4:2 3:2~ 2:4 | 3:1 #4:1 6:2~ 5:4 | #4:2 3:1~ 2:1 3:4 | 7:2^ 1':2~ 7:2 6:2 | 5:2 #4:1~ 3:1 2:4 | 7,:2 2:2 3:2~ 2:2 | 1:6 _:2", { v: 0.60 });
  S.line('flute', 12, "_:2 3':1 2':1 1':2 7:2 | 7:2 6:2 5:4 | 6:2 5:1 #4:1 3:4 | #4:2 6:2 7:4 | 1':2~ 7:2 6:2 5:2 | 6:4~ 3:4 | #4:2 5:1 6:1 7:2 #4:2 | 2':4 1':4", { v: 0.56 });
  S.sect('strings', 12, 20, { v: [[12, 0.34], [18, 0.60], [20, 0.70]], sord: 0.55, lo: 54, hi: 74 }).sect('strings', 20, 28, { v: [[20, 0.72], [24, 0.70], [28, 0.42]], sord: 0.35, top: "7,:2 2:2 3:4 | #4:2 3:2 2:4 | 3:1 #4:1 6:2 5:4 | #4:2 3:1 2:1 3:4 | 7:2 1':2 7:2 6:2 | 5:2 #4:1 3:1 2:4 | 7,:2 2:2 3:2 2:2 | 1:8", topOct: 1, lo: 54, hi: 72, n: 2 }).line('esraj', 20, "7,:2 2:2~ 3:4 | #4:2 3:2~ 2:4 | 3:1 #4:1 6:2~ 5:4 | #4:2 3:1~ 2:1 3:4 | 7:2^ 1':2~ 7:2 6:2 | 5:2 #4:1~ 3:1 2:4 | 7,:2 2:2 3:2~ 2:2 | 1:8", { v: 0.66 });
  S.line('piano', 28, "_:4 1':3 7:1 | 5:8 | _:4 6:3 5:1 | 3:8", { v: 0.42 }).sect('strings', 28, 32, { v: [[28, 0.4], [32, 0.15]], sord: 0.8 }).beat('tabla', 12, 28, "dha . . te:.5 . . na:.7 . | dhin:.8 . . na:.6 . . ke:.5 .", { v: 0.46 }).beat('manj', 4, 28, 'manjira:.5 . . . . . . . | . . . . . . . .', { v: 0.4 });
  S.tempo(4, 0.98).tempo(12, 1.02).tempo(19, 1.03).tempo(20, 0.94).tempo(26, 0.98).tempo(32, 0.7); return S.out('evening');
}

function work(seed) {
  const S = new Score({ key: 67, bar: 8, u: 0.256, seed, breath: 0.012, tail: 2, rest: 18, mix: { pizz: { lv: -29, pan: -0.15, rev: 0.22 }, low: { inst: 'pizz', lv: -26, pan: 0.1, rev: 0.18 }, marimba: { lv: -32, pan: 0.35, rev: 0.2 }, dotara: { lv: -24.5, pan: -0.05, rev: 0.18, rel: 0.1 }, kalimba: { lv: -25, pan: 0.2, rev: 0.26 }, flute: { lv: -26, pan: -0.25, rev: 0.3 }, perc: { lv: -39, pan: -0.3, rev: 0.12 }, brush: { lv: -37, rev: 0.1 }, strings: { lv: -32, rev: 0.3 } }, layers: { lead: 'on' } });
  const h1 = 'G | D7/F# | G/B | C6 | Am7 | G/B | D7 | G', h2 = 'C6 | G/B | Am7 | D7 | C6 | C#dim7 | G/D:4 E7:4 | Am7:4 D7:4';
  S.harm(0, 'G | D7/F# | G | D7').harm(4, h1).harm(12, h2).harm(20, h1).harm(28, h2).harm(36, h1);
  S.comp('low', 0, 44, '0 . . . 9 . . . | 0 . . 0, 9 . . 9,', { v: 0.62, len: 1, blo: 36, bhi: 48 }).comp('pizz', 0, 44, '. . 12 . . . 13 . | . . 12 . . 2 13 .', { v: 0.44, lo: 55, hi: 70, n: 3, len: 1 }).comp('marimba', 4, 44, ". 1 . 3 . 2 . 3 | . 2 . 3 . 1 . 2", { v: 0.34, lo: 62, hi: 77, n: 3, len: 1, layer: 'glint' });
  const K = "5:1 3:1 5:1 6:1 5:2 3:1 1:1 | 2:1 1:1 2:1 3:1 5,:4 | 5:1 3:1 5:1 6:1 1':2 6:1 5:1 | 3:1 5:1 2:4 _:2 | 4:1 2:1 4:1 5:1 6:2 5:1 4:1 | 3:1 1:1 3:1 5:1 6:2 5:2 | 4:1 3:1 2:1 1:1 7,:1 2:1 5,:2 | 1:4 _:4", M = "_:2 1':1 6:1 5:2 3:2 | 5:3 3:1 1:4 | _:2 6:1 5:1 4:2 2:2 | 4:3 2:1 7,:4 | _:2 1':1 6:1 5:2 3:2 | 5:2 #4:1 5:1 b7:4 | 5:1 3:1 1:1 5:1 7:2 5:2 | 6:1 4:1 2:1 6:1 5:2 2:2";
  const one = S.r() < 0.5 ? 'dotara' : 'kalimba', two = one === 'dotara' ? 'kalimba' : 'dotara'; S.line(one, 4, K, { v: 0.62, oct: one === 'dotara' ? 0 : 0 }).line(two, 12, M, { v: 0.60 }).line(one, 20, K, { v: 0.62 }).line('flute', 28, M, { v: 0.52 }).line('dotara', 36, K, { v: 0.62 }).line('kalimba', 36, K, { v: 0.45, oct: 1, layer: 'glint' });
  S.beat('perc', 0, 44, 'block:.7 . . block:.4 . . block:.6 . | block:.7 . . block:.4 . stick:.5 . .', { v: 0.5 }).beat('brush', 4, 44, "kick:.7 . brush:.6 . kick:.5 . brush:.7 . | kick:.7 . brush:.6 . kick:.5 kick:.4 brush:.7 brush:.3", { v: 0.5 }).sect('strings', 28, 36, { v: 0.4, sord: 0.7 }); S.tempo(0, 1).tempo(43, 1).tempo(44, 0.86); return S.out('work');
}

function night(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.40, seed, breath: 0.035, swing: 0.16, tail: 5, rest: 60, mix: { rhodes: { lv: -26, pan: 0, rev: 0.26, ped: 1, rel: 0.35 }, vibes: { lv: -27, pan: 0.32, rev: 0.4, ped: 1 }, flute: { lv: -26.5, pan: -0.28, rev: 0.6 }, guitar: { lv: -32, pan: -0.34, rev: 0.24, ped: 1 }, bass: { lv: -27, rev: 0.06, rel: 0.12 }, brush: { lv: -38, pan: 0.1, rev: 0.16 }, pad: { lv: -35, rev: 0.3 } }, layers: { beat: 'on' } });
  const a = 'Em9 | A13 | Dmaj9 | Bm11 | Gmaj9 | F#m7 | Em9:4 A7:4 | Dmaj9', b = 'Gmaj9 | Gm6 | F#m7 | B7 | Em9 | A9sus4:4 A7:4 | Dmaj9 | Dmaj9:4 F#m7:4';
  S.harm(0, 'Dmaj9 | Gmaj9/D | Dmaj9 | Gmaj9/D').harm(4, a).harm(12, b).harm(20, a).harm(28, 'Gmaj9/D | Dmaj9 | Gmaj9/D | Dmaj9');
  S.comp('rhodes', 0, 32, '0123 . . . . 24 . 3 | 0123 . . 3 . . 2 .', { v: 0.44, lo: 54, hi: 71, n: 4, blo: 38, bhi: 50, sw: 0 }).comp('guitar', 12, 20, '. . 3 2 1 . 2 3', { v: 0.36, lo: 59, hi: 76 }).pads('pad', 0, 32, { v: 0.4, bass: 0, shimmer: 0.9 });
  const N = "_:2 6:1 7:1 2':3 7:1 | 6:4 _:2 4:1 5:1 | 6:3 5:1 3:2 2:2 | 3:6 _:2 | _:2 2:1 3:1 5:3 6:1 | 7:3 6:1 5:4 | 4:2 3:1 2:1 3:2 7,:2 | 2:6 _:2"; S.line('vibes', 4, N, { v: 0.50 }).line('flute', 20, N, { v: 0.52 });
  S.line('flute', 12, "_:4 2':2 1':2 | 7:3 b7:1 b6:4 | 5:4 3:4 | #2:4~ 7,:2 2:2 | 5:2 4:1 3:1 2:4 | _:2 2:1 4:1 6:2~ 7:2 | 6:6 _:2 | _:8", { v: 0.50 }); S.line('rhodes', 28, "_:4 1':3 7:1 | 5:8 | _:4 6:3 5:1 | 3:8", { v: 0.42 });
  S.comp('bass', 4, 31, '0 . . . . . 9, . | 0 . . . 9 . . 0,', { v: 0.58, len: 3, blo: 31, bhi: 43 }).beat('brush', 4, 30, "swirl:.7 . . . swirl:.6 . . . ", { v: 0.6 }).beat('brush', 4, 30, "kick:.6 . . . brush:.6 . . brush:.3 | kick:.6 . . kick:.4 brush:.6 . . .", { v: 0.46 }); S.tempo(0, 0.96).tempo(4, 1).tempo(28, 0.98).tempo(32, 0.74); return S.out('night');
}

function home(seed) {
  const S = new Score({ key: 67, bar: 6, u: 0.372, seed, breath: 0.05, tail: 5, rest: 50, mix: { guitar: { lv: -25, pan: -0.15, rev: 0.12, ped: 1, rel: 0.2 }, celesta: { lv: -27, pan: 0.3, rev: 0.3, ped: 1 }, kalimba: { lv: -28, pan: 0.25, rev: 0.24 }, pad: { lv: -36, rev: 0.25 }, hum: { lv: -29, pan: -0.05, rev: 0.3 }, bass: { lv: -31, rev: 0.05 } } });
  const h = 'G | Em7 | Cmaj7 | D7sus4:3 D:3', hc = 'G/B | Em7 | Am7:3 D7:3 | Gadd9'; S.harm(0, 'Gadd9 | Cmaj7/G').harm(2, h).harm(6, hc).harm(10, MA.hb).harm(18, 'Cmaj7 | Bm7 | Am7 | D9sus4').harm(22, hc).harm(26, 'Cmaj7/G | Gadd9');
  S.comp('guitar', 0, 28, "0' 2 3 4 3 2 | 0 2 4 3 2 3", { v: 0.52, lo: 55, hi: 72, n: 4, blo: 40, bhi: 52 }).pads('pad', 2, 28, { v: 0.4, bass: 0 }).line('celesta', 2, ARKO.a, { v: 0.50 }).line('celesta', 6, ARKO.c, { v: 0.50 }).line('hum', 10, MA.b, { v: 0.5, oct: -1 }).line('kalimba', 18, ARKO.a, { v: 0.52 }).line('celesta', 22, ARKO.c, { v: 0.48 }).line('kalimba', 22, "_:3 6,:1 5,:1 3,:1 | -:3 5,:1 6,:1 1:1 | -:3 2:1 1:1 6,:1 | -:3 6,:1 7,:1 1:1", { v: 0.36, oct: 1 }).comp('bass', 10, 18, '0 . . . . .', { v: 0.5, len: 5 });
  S.tempo(0, 0.94).tempo(2, 1).tempo(24, 0.98).tempo(28, 0.7); return S.out('home');
}

function low(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.47, seed, breath: 0.10, tail: 6, rest: 70, mix: { piano: { lv: -24, rev: 0.36, ped: 1, rel: 0.6 }, left: { inst: 'piano', lv: -29, rev: 0.32, ped: 1, rel: 0.6 }, esraj: { lv: -33, rev: 0.6, pan: 0.2 } } });
  S.harm(0, 'Bm | Bm/A | Gmaj7 | F#m7').harm(4, 'Em7 | Bm/D | C#m7b5 | F#7sus4:3 F#7:3').harm(8, 'Bm | Bm/A | Gmaj7 | D/F#').harm(12, 'Em7 | A7sus4 | Dadd9 | Dadd9');
  S.line('piano', 0, "6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 1:1 6,:3 | 1:6 | 2:2 1:1 7,:3 | 1:2 7,:1 6,:3 | 7,:2 2:1 5:3 | 7,:3 #6,:3", { v: 0.48 }).line('piano', 8, "6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 1:1 6,:3 | 2:3 3:3 | 5:2 4:1 2:3 | 2:3 1:2 2:1 | 3:6 | _:6", { v: 0.44 }).comp('left', 0, 15, '0 . . 1 . . | 0 . 2 . . .', { v: 0.32, lo: 47, hi: 61, n: 2, blo: 35, bhi: 47 }).line('esraj', 12, "7:6 | 6:3 5:3 | 3:6 | -:6", { v: 0.4, oct: -1 });
  S.tempo(7, 0.92).tempo(8, 1).tempo(14, 0.9).tempo(16, 0.7); return S.out('low');
}

$26 = { title: title, morning: morning, walk: walk, evening: evening, work: work, night: night, home: home, low: low }; __reg["src/audio/score/cues_day.js"] = $26;
}
// ---- src/audio/score/cues_ride.js
{
const Score = $12.Score; const ARKO = $25.ARKO; const HARM = $25.HARM; const TITIR = $25.TITIR; const TRAM = $25.TRAM;
// Cues for riding and for weather. The tram carries his tune, the metro hers: she is always one line further on.
// Format: see cues_day.js.
 

function tram(seed) {
  const S = new Score({ key: 67, bar: 6, u: 0.303, seed, breath: 0.022, tail: 4, rest: 40, mix: { harm: { inst: 'harmonium', lv: -26, pan: -0.2, rev: 0.16, rel: 0.09 }, reeds: { inst: 'harmonium', lv: -34, pan: -0.25, rev: 0.14, rel: 0.12 }, dotara: { lv: -27.5, pan: 0.26, rev: 0.14, rel: 0.12, ped: 1 }, guitar: { lv: -32, pan: -0.4, rev: 0.12, ped: 1 }, tabla: { lv: -28, pan: 0.05, rev: 0.1 }, perc: { lv: -40, pan: 0.35, rev: 0.12 }, bass: { lv: -28, rev: 0.05, rel: 0.09 }, flute: { lv: -25, pan: 0.14, rev: 0.3 }, esraj: { lv: -25, pan: -0.06, rev: 0.32 }, glock: { lv: -36, pan: 0.45, rev: 0.4 }, strings: { lv: -31, rev: 0.32 } }, layers: { beat: 'move', low: 'move', glint: 'run', lead: 'on' } });
  const G = 'G | Cadd9 | G | D7sus4', b = 'Em7 | G/B | Cmaj7 | G/D:3 D7:3 | Em7 | Cmaj7 | Am7:3 D7:3 | Gsus4:3 G:3', A = 'G | Em7 | Cmaj7 | D7sus4:3 D:3', C = 'G/B | Em7 | Am7:3 D7:3 | Gadd9';
  S.harm(0, G).harm(4, TRAM.ha).harm(12, TRAM.ha).harm(20, b).harm(28, A).harm(32, C).harm(36, TRAM.ha).harm(44, b).harm(52, TRAM.ha).harm(60, G);
  // dadra: three and three, the left hand rocking like the car on its springs
  S.comp('dotara', 0, 64, "0' 2 3 9 3 2 | 0' 2 3 9 2 4", { v: 0.52, lo: 55, hi: 72, n: 4, blo: 43, bhi: 55 }).comp('reeds', 2, 64, '123 . . 23 . .', { v: 0.4, lo: 55, hi: 69, n: 3, len: 2.4 }).comp('guitar', 12, 62, '. 12 . . 23 . | . 12 . . 13 .', { v: 0.42, lo: 59, hi: 74, n: 3, layer: 'glint' }).comp('bass', 4, 62, '0 . . 9 . . | 0 . . 9, . 0,', { v: 0.58, layer: 'low', len: 1.8, blo: 31, bhi: 43 });
  S.beat('tabla', 2, 4, '. . . . na:.6 na:.7 | dha dhin:.8 na ke:.6 tin:.8 na').beat('tabla', 4, 62, "dha' dhin:.75 na:.8 na:.7 tin:.7 na:.8 | dha dhin:.7 na:.8 ge:.5 tin:.7 na:.75 | dha' dhin:.75 na:.8 na:.7 tin:.7 na:.8 | dha te:.5 na:.7 ge:.6 na:.6+ti:.4 na:.8", { v: 0.60 }).beat('perc', 4, 62, 'manjira:.5 . shaker2:.6 shaker:.8 . shaker2:.6', { v: 0.42 });
  const first = S.r() < 0.5 ? 'harm' : 'flute', second = first === 'harm' ? 'flute' : 'harm', TA = TRAM.a, TV = "3:2 4:1 5:2 3:1 | 6:2 5:1 3:3 | 2:2 3:1 4:2 2:1 | 3:4 _:2 | 3:2 4:1 5:2 6:1 | 1':2 7:1 6:3 | 5:2 3:1 2:1 3:1 2:1 | 1:5 _:1"; const o = (c) => ({ v: 0.62, oct: 0 });
  S.line(first, 4, TA, o(first)).line(second, 12, TV, o(second)).line('glock', 12, "_:6 | _:3 1':1 2':1 3':1 | _:6 | _:3 5:1 6:1 7:1 | _:6 | _:3 3':1 2':1 1':1 | _:6 | _:3 1':1 5:1 3:1", { v: 0.46, layer: 'glint' });
  S.line('esraj', 20, "6:3 5:2~ 3:1 | 5:4 _:2 | 3:2 5:1 6:3~ | 5:2 3:1 2:3 | 6:3 1':2~ 7:1 | 6:3 5:3 | 4:2 3:1 2:3~ | 4:2 3:4", { v: 0.60 }).sect('strings', 20, 28, { v: [[20, 0.34], [27, 0.55], [28, 0.5]], sord: 0.6, lo: 55, hi: 74 });
  S.line('flute', 28, ARKO.a, { v: 0.60 }).line('harm', 32, ARKO.c, { v: 0.60 }).sect('strings', 28, 36, { v: [[28, 0.44], [36, 0.36]], sord: 0.65, lo: 55, hi: 74 });
  S.line(second, 36, TA, o(second)).line('esraj', 44, "6:3 5:2~ 3:1 | 5:4 _:2 | 3:2 5:1 6:3~ | 5:2 3:1 2:3 | 6:3 1':2~ 7:1 | 6:3 5:3 | 4:2 3:1 2:3~ | 4:2 3:4", { v: 0.58 }).line('harm', 52, TV, { v: 0.60 }).line('flute', 52, "5:6 | 3:3 5:3 | 6:4 4:2 | 5:6 | 5:3 1':3 | 5:3 3:3 | 2:3 4:3 | 3:5 _:1", { v: 0.44 }).line('glock', 52, "_:3 5:1 3:1 1:1 | _:6 | _:3 6:1 4:1 2:1 | _:6 | _:3 5:1 6:1 1':1 | _:6 | _:3 2':1 7:1 5:1 | 1':6", { v: 0.46, layer: 'glint' }).sect('strings', 52, 62, { v: [[52, 0.42], [58, 0.52], [62, 0.2]], sord: 0.6, lo: 55, hi: 74 });
  S.tempo(0, 0.95).tempo(4, 1).tempo(20, 1.01).tempo(60, 1).tempo(64, 0.8); return S.out('tram');
}

function metro(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.278, seed, breath: 0, phrase: 8, tail: 5, rest: 45, human: 0.6, mix: { rhodes: { lv: -26.5, pan: -0.12, rev: 0.2, rel: 0.12 }, vibes: { lv: -25, pan: 0.22, rev: 0.42, ped: 1 }, piano: { lv: -28, pan: 0.3, rev: 0.36, ped: 1 }, pad: { lv: -31, rev: 0.3 }, bass: { lv: -26, rev: 0.03, rel: 0.08 }, kick: { lv: -31, rev: 0.03 }, hats: { lv: -39, pan: 0.2, rev: 0.12 }, strings: { lv: -29, rev: 0.35 }, celesta: { lv: -33, pan: 0.45, rev: 0.5, ped: 1 } }, layers: { beat: 'move', low: 'move', glint: 'run', lead: 'on', strings: 'on' } });
  const a = 'Bm9 | % | Gmaj9 | % | D69 | % | A7sus4 | A', b = 'Gmaj9 | % | F#m7 | % | Em9 | % | A9sus4 | A7', H = [a, a, b, a, b, a]; H.forEach((h, i) => S.harm(i * 8, h)); S.harm(48, 'Bm9 | % | Gmaj9 | %');
  S.comp('rhodes', 0, 52, "02' . 3 . 1 . 4 2 . 3 . 1 4 . 2 . | . 3 1 . 2 . 4 . 1 3 . 2 . 4 3 .", { v: 0.46, lo: 57, hi: 74, n: 4, div: 0.5, len: 0.9, blo: 40, bhi: 52, human: 0.6 }).pads('pad', 0, 52, { v: 0.5, bass: 0, lo: 57, hi: 78, shimmer: 0.6, att: 1.8 });
  S.comp('bass', 8, 48, "0' . . 0, . . 0 . | 0 . . 0, . 9 . 0,", { v: 0.62, layer: 'low', len: 1.3, blo: 30, bhi: 42, human: 0.5 }).comp('bass', 4, 8, '0 . . . . . . .', { v: 0.5, layer: 'low', len: 6, blo: 30, bhi: 42 });
  S.beat('kick', 8, 24, 'kick:.8 . kick:.55 . kick:.75 . kick:.55 .', { v: 0.62, human: 0.5 }).beat('kick', 24, 32, 'kick:.8 . . . . . kick:.5 .', { v: 0.55, human: 0.5 }).beat('kick', 32, 48, 'kick:.8 . kick:.55 . kick:.75 . kick:.55 .', { v: 0.62, human: 0.5 });
  S.beat('hats', 8, 48, 'shaker:.4 shaker2:.3 brush:.6 shaker2:.35 shaker:.4 shaker2:.3 brush:.7 shaker2:.4', { v: 0.6, human: 0.6 }).beat('hats', 16, 48, '. hat:.35 . hat:.3 . hat:.4 . hat:.3', { v: 0.5, layer: 'glint', human: 0.6 });
  // her tune, stretched: three quick notes, then a long look out of the window
  const B1 = "1:1 2:1 3:6 | _:4 5:2 3:2 | 2:1 3:1 5:6 | _:8 | 3:1 5:1 6:6 | _:4 5:2 3:2 | 5:1 6:1 1':6 | _:8", B2 = "6:1 5:1 3:6 | _:4 2:2 3:2 | 5:1 6:1 1':6 | _:8 | 2':1 1':1 6:6 | _:4 5:2 6:2 | 6:1 7:1 1':6 | _:8";
  S.line('vibes', 8, B1, { v: 0.60 }).line('vibes', 16, B2, { v: 0.62 }).line('celesta', 16, "_:4 3:1 5:1 _:2 | _:8 | _:4 6:1 1':1 _:2 | _:8 | _:4 5:1 3:1 _:2 | _:8 | _:4 5:1 7:1 _:2 | _:8", { v: 0.42, oct: 1, layer: 'glint' });
  S.line('piano', 24, "3':6 2':2 | 1':4 7:4 | 6:3 5:1 3:4 | -:8 | 2':6 1':2 | 7:4 6:4 | 5:3 6:1 7:4 | 7:4 2':4", { v: 0.52 }).sect('strings', 24, 40, { v: [[24, 0.3], [31, 0.6], [36, 0.62], [40, 0.35]], sord: 0.55, lo: 55, hi: 78 });
  S.line('vibes', 32, B2, { v: 0.64 }).line('piano', 32, "6:8 | 5:8 | 1':8 | 7:8 | 6:8 | 5:8 | 1':8 | 1':8", { v: 0.40, oct: -1 }).line('vibes', 40, B1, { v: 0.58 }).line('vibes', 48, "1:1 2:1 3:6 | -:8 | 1:1 2:1 3:6 | -:8", { v: 0.46 });
  S.tempo(48, 1).tempo(52, 0.92); return S.out('metro');
}

function river(seed) {
  // long high notes that let the breath go, then come down the steps to the water
  const S = new Score({ key: 62, bar: 8, u: 0.50, seed, breath: 0.12, phrase: 4, tail: 8, rest: 50, human: 1.4, mix: { flute: { lv: -23.5, pan: 0.08, rev: 0.55 }, harp: { lv: -28, pan: -0.2, rev: 0.45, ped: 1 }, guitar: { lv: -32, pan: 0.35, rev: 0.4, ped: 1 }, pad: { lv: -32, rev: 0.3 }, strings: { lv: -27.5, rev: 0.45 }, esraj: { lv: -27, pan: -0.25, rev: 0.5 }, bass: { lv: -31, rev: 0.1, rel: 0.4 }, piano: { lv: -28, rev: 0.45, ped: 1, rel: 0.6 } }, layers: { lead: 'on' } });
  S.harm(0, 'Dsus2 | D').harm(2, 'D | G/D | Cadd9/D | Dsus2').harm(6, 'Bm7 | Gadd9 | D/A | D').harm(10, 'G | D/F# | Em7 | D').harm(14, 'G | Bm7 | Em7:4 A7sus4:4 | Dadd9').harm(18, 'Cadd9/D | Dadd9').harm(20, 'D | G/D | Cadd9/D | Dsus2').harm(24, 'Bm7 | Gmaj7 | Asus4 | Dadd9').harm(28, 'Dsus2 | Dadd9');
  S.pads('pad', 0, 30, { v: 0.5, lo: 57, hi: 74, shimmer: 0.4, breath: 0.6 }).comp('harp', 0, 30, "0' 9 1 2 3 . . . | 0 9 1 3 2 . 4 . ", { v: 0.44, lo: 57, hi: 79, n: 4, blo: 38, bhi: 50 }).comp('guitar', 10, 28, '. . . . . 1 3 2 | . . . . 2 . 4 3', { v: 0.4, lo: 57, hi: 74 }).comp('bass', 6, 28, '0 . . . . . . .', { v: 0.5, len: 7, blo: 33, bhi: 45 });
  const one = "5:1 1':5~ 2':2 | 3':4~ 2':1 1':3 | b7:2 6:2~ 5:4 | -:5 _:3", two = "5:1 6:1 1':4^ b7:1 6:1 | 5:3 3:1 5:4 | 4:2 3:1 2:1 3:4~ | -:5 _:3", three = "1':1 2':1 3':3 4':1~ 3':2 | 2':2 1':2 2':4~ | 1':1 b7:1 6:2 5:2 6:2 | 5:6 _:2", four = "3:1 4:1 5:4^ 6:1 5:1 | 3:3 2:1 1:4 | 2:2 3:1~ 2:1 1:1 2:3 | 1:7 _:1";
  S.line('flute', 2, one, { v: 0.62 }).line('flute', 6, two, { v: 0.60 }).line('flute', 10, three, { v: 0.68 }).line('flute', 14, four, { v: 0.62 }).line('piano', 18, "1':3 7:1 5:4 | -:8", { v: 0.40 }).line('esraj', 20, one, { v: 0.60, oct: -1 }).line('flute', 24, "3':1 5':4~ 4':1 3':2 | 2':3~ 1':1 6:4 | 1':1 2':1 4:2~ 2:4 | 1:7 _:1".replace("1':1 2':1 4:2~ 2:4", "1':1 7:1 5:2~ 4:4"), { v: 0.60 });
  S.sect('strings', 10, 20, { v: [[10, 0.22], [12, 0.50], [14, 0.58], [18, 0.2]], sord: 0.75, lo: 55, hi: 74 }).sect('strings', 20, 30, { v: [[20, 0.28], [25, 0.55], [28, 0.4], [30, 0.12]], sord: 0.7, lo: 55, hi: 74 });
  S.tempo(0, 0.94).tempo(2, 1).tempo(5, 0.92).tempo(6, 1.02).tempo(9.5, 0.9).tempo(10, 1.06).tempo(13.5, 0.94).tempo(14, 1.02).tempo(18, 0.86).tempo(20, 1).tempo(27, 0.94).tempo(30, 0.7); return S.out('river');
}

function rain(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.357, seed, breath: 0.03, tail: 7, rest: 40, mix: { piano: { lv: -26, pan: -0.06, rev: 0.36, ped: 1, rel: 0.5 }, tune: { inst: 'piano', lv: -25.5, pan: 0.05, rev: 0.36, ped: 1, rel: 0.5 }, drop: { lv: -31, pan: 0.36, rev: 0.6 }, esraj: { lv: -25, pan: -0.14, rev: 0.45 }, strings: { lv: -28, rev: 0.4 }, pad: { lv: -32, rev: 0.3 }, bass: { lv: -30, rev: 0.06, rel: 0.3 }, frame: { lv: -36, rev: 0.3 } }, layers: { lead: 'on', beat: 'on' } });
  const p = 'Bm9 | Gmaj7 | D/F# | A7sus4', m = 'Gadd9 | A7sus4 | Gsus4:2 G:6 | D | Bm7 | Gadd9 | Gm6 | Dadd9', q = 'Em9 | A7sus4 | F#m7 | Bm7 | Gmaj7 | D/F# | Em7 | A7sus4:4 A7:4';
  S.harm(0, p).harm(4, m).harm(12, p).harm(16, q).harm(24, m).harm(32, 'Bm9 | Gmaj7 | D/F# | Dadd9');
  // falling sixteenths that never fall the same way twice
  const fall = ["05' 4 3 2 . 4 3 1 . 3 2 1 . 2 1 9", "0 5 3 . 4 2 . 3 1 . 4 3 2 . 1 .", "0 . 5 4 3 2 4 3 . 2 3 1 . 9 1 .", "05 4 . 3 2 4 3 . 1 3 2 . 1 2 . 9"]; for (let i = 0; i < 9; i++) { const k = Math.floor(S.r() * 4); S.comp('piano', i * 4, i * 4 + 4, [0, 1, 2, 3].map((j) => fall[(j + k) % 4]).join(' | '), { v: i === 0 || i === 8 ? 0.34 : 0.40, lo: 57, hi: 81, n: 5, div: 0.5, blo: 38, bhi: 50 }); }
  S.line('drop', 0, "_:3 3':1 _:4 | _:5 5':1 _:2 | _:2 1':1 _:3 6:1 _:1 | _:4 2':1 _:3", { v: 0.5 }).line('drop', 12, "_:1 1:1 2:1 3:1 _:4 | _:6 5:1 _:1 | _:1 2:1 3:1 5:1 _:4 | _:3 6:1 _:4", { v: 0.52, oct: 1 }).line('drop', 32, "_:1 1:1 2:1 3:1 _:4 | _:5 3':1 _:2 | _:3 5:1 _:4 | _:2 3':1 _:2 1':1 _:2", { v: 0.46, oct: 1 });
  const L = "5:4 4:2~ 2:2 | 5:6~ _:2 | b7:2 6:1~ 7:1~ 1':4 | -:6 _:2 | 2':2 1':1 7:1 6:2~ 1':2 | 6:3 5:1~ 4:4 | b3:2~ 4:1 2:1 1:4 | -:6 _:2";
  S.line('esraj', 4, L, { v: 0.60 }).line('tune', 16, "5:2 6:1 7:1 2':4 | 1':2 7:1 6:1 2:4 | 3:2 5:1 6:1 1':4 | 7:3 6:1 2:4 | 7:2 6:1 5:1 7:4 | 5:3 3:1 2:4 | 4:2 5:1 6:1 2':2 1':2 | 1':2~ 2':2 7:4", { v: 0.58 }).line('esraj', 24, L, { v: 0.66, oct: 0 });
  S.sect('strings', 16, 24, { v: [[16, 0.26], [21, 0.5], [24, 0.62]], sord: 0.7, lo: 55, hi: 74 }).sect('strings', 24, 34, { v: [[24, 0.56], [30, 0.60], [34, 0.2]], sord: 0.6, lo: 55, hi: 76 }).pads('pad', 0, 36, { v: 0.42, bass: 0, shimmer: 0.8 }).comp('bass', 4, 34, '0 . . . . . . .', { v: 0.5, len: 7, blo: 31, bhi: 43 }).beat('frame', 16, 32, 'frame:.7 . . . . . frame:.4 .', { v: 0.5 });
  S.tempo(0, 0.95).tempo(4, 1).tempo(23, 1.02).tempo(24, 0.97).tempo(32, 0.97).tempo(36, 0.72); return S.out('rain');
}

$27 = { tram: tram, metro: metro, river: river, rain: rain }; __reg["src/audio/score/cues_ride.js"] = $27;
}
// ---- src/audio/score/cues_story.js
{
const Score = $12.Score; const ARKO = $25.ARKO; const HARM = $25.HARM; const TITIR = $25.TITIR; const MA = $25.MA; const PUJA = $25.PUJA;
// Cues for the story: her notebook, the near miss, Ma, the festival, the meeting, the credits.
// Until `meeting` his tune and hers are never heard at the same time. Format: see cues_day.js.
 

function book(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.42, seed, breath: 0.06, tail: 7, rest: 30, mix: { celesta: { lv: -24.5, pan: 0.16, rev: 0.46, ped: 1 }, drop: { lv: -30, pan: 0.4, rev: 0.6 }, piano: { lv: -25, pan: -0.1, rev: 0.34, ped: 1, rel: 0.5 }, guitar: { lv: -28, pan: -0.32, rev: 0.22, ped: 1, rel: 0.2 }, pad: { lv: -31, rev: 0.3 }, strings: { lv: -28, rev: 0.4 }, vibes: { lv: -30, pan: 0.3, rev: 0.4, ped: 1 } } });
  const up = 'D | Bm7 | Gmaj7 | A7sus4', turn = 'F#m7 | Gmaj9 | Em7 | A7:2 D:4';
  S.harm(0, 'Dadd9 | Gmaj7/D').harm(2, up).harm(6, turn).harm(10, HARM.dusk).harm(14, up).harm(18, turn).harm(22, HARM.c).harm(26, 'Gmaj7/D | Dadd9 | Gmaj7/D | Dadd9');
  S.pads('pad', 0, 30, { v: 0.5, shimmer: 0.9, lo: 57, hi: 78 }).comp('guitar', 2, 28, '0 . 1 2 . 3 | 0 . 2 3 . 1', { v: 0.42, lo: 55, hi: 71, n: 3, blo: 38, bhi: 50 });
  S.line('celesta', 2, TITIR.up, { v: 0.56, oct: 1 }).line('celesta', 6, TITIR.turn, { v: 0.58, oct: 1 }).line('drop', 0, "_:3 5:1 _:2 | _:4 3':1 _:1", { v: 0.5 });
  // he reads it aloud in his own words: falls where she climbed
  S.line('piano', 10, ARKO.a, { v: 0.50 }).sect('strings', 12, 22, { v: [[12, 0.18], [16, 0.44], [20, 0.52], [22, 0.3]], sord: 0.75, lo: 55, hi: 74 });
  S.line('celesta', 14, TITIR.up, { v: 0.60, oct: 1 }).line('vibes', 14, "_:6 | _:3 1':3 | _:6 | _:3 2':3", { v: 0.42 }).line('celesta', 18, TITIR.turn, { v: 0.60, oct: 1 }).line('piano', 22, ARKO.c, { v: 0.48 });
  S.line('celesta', 26, "1:1 2:1 3:4 | -:6", { v: 0.46, oct: 1 }).line('piano', 28, "1':2 7:1 5:3 | -:6", { v: 0.38 });
  S.tempo(0, 0.92).tempo(2, 1).tempo(9.6, 0.88).tempo(10, 0.95).tempo(14, 1).tempo(26, 0.9).tempo(30, 0.64); return S.out('book');
}

function nearmiss(seed) {
  // They take turns, and the turns get shorter, two bars, one bar, half a bar; just before the tunes would meet there is only his father's watch, ten minutes fast.
  const S = new Score({ key: 62, bar: 6, u: 0.375, seed, breath: 0.02, tail: 5, rest: 60, mix: { vibes: { lv: -25, pan: 0.42, rev: 0.45, ped: 1 }, piano: { lv: -25, pan: -0.42, rev: 0.36, ped: 1, rel: 0.4 }, tick: { lv: -43, pan: 0, rev: 0.12 }, strings: { lv: -24.5, rev: 0.36 }, pizz: { lv: -31, pan: 0.05, rev: 0.25 }, bass: { lv: -28, rev: 0.06, rel: 0.2 }, pad: { lv: -31, rev: 0.3 }, frame: { lv: -33, rev: 0.25 } }, layers: {} });
  S.harm(0, 'Bm9 | Bm9').harm(2, 'Bm9 | F#m7 | Gmaj7 | D/F#').harm(6, 'Em9 | F#m7 | Gmaj7 | A7sus4').harm(10, 'Bm7 | Gmaj9 | A7sus4 | A7sus4').harm(14, 'Gmaj7/B | Bm9 | Bm9');
  S.beat('tick', 0, 17, 'tick:.7 . . tick:.5 . .', { v: 0.7, human: 0 }).pads('pad', 0, 13, { v: 0.45, lo: 57, hi: 76, shimmer: 0.4 }).comp('pizz', 2, 13, '0 . 2 . 1 . | 0 . 3 . 2 .', { v: 0.44, lo: 57, hi: 72, n: 3, len: 1 }).comp('bass', 4, 13, '0 . . . . 0, | 0 . . 9 . .', { v: 0.5, len: 3 });
  S.line('vibes', 2, "1:1 2:1 3:4 | 2:1 3:1 5:4", { v: 0.58 }).line('piano', 4, "1':2 7:1 5:3 | 6:2 5:1 3:3", { v: 0.56 }).line('vibes', 6, "3:1 5:1 6:4", { v: 0.60 }).line('piano', 7, "4:2 3:1 1:3", { v: 0.58 }).line('vibes', 8, "5:1 6:1 1':4", { v: 0.62 }).line('piano', 9, "2:2 3:1 5:3", { v: 0.60 });
  S.line('vibes', 10, "1':1 2':1 3':1 _:3 | 2':1 3':1 5':1 _:3 | 3':1 5':1 6':1 _:3", { v: 0.64 }).line('piano', 10, "_:3 1':1 7:1 5:1 | _:3 6:1 5:1 3:1 | _:3 4:1 3:1 2:1", { v: 0.62, oct: 0 }).beat('frame', 10, 13, 'frame:.6 . . frame:.5 . frame:.4', { v: 0.6 });
  S.sect('strings', 6, 13, { v: [[6, 0.18], [10, 0.5], [12.9, 0.88]], sord: 0.35, lo: 55, hi: 78, att: 0.35 });
  // bar 13: nothing but the watch. Then the chord neither of them finished.
  S.line('piano', 14, "_:3 1':3 | _:6 | _:6", { v: 0.34 }).sect('strings', 14, 17, { v: [[14, 0.24], [17, 0.06]], sord: 0.9, lo: 57, hi: 74, att: 0.6 });
  S.tempo(0, 1).tempo(6, 1.0).tempo(10, 1.10).tempo(12.8, 1.16).tempo(13, 1).tempo(14, 0.9).tempo(17, 0.7); return S.out('nearmiss');
}

function mahalaya(seed) {
  // The second and sixth are flat while it is dark; they rise to major when the light does.
  const S = new Score({ key: 62, bar: 8, u: 0.52, seed, breath: 0.12, phrase: 4, tail: 8, rest: 60, human: 1.3, mix: { tan: { inst: 'tanpura', lv: -29, pan: 0.1, rev: 0.25, ped: 0, rel: 1.6 }, esraj: { lv: -23, pan: -0.05, rev: 0.55 }, flute: { lv: -27, pan: 0.3, rev: 0.6 }, pad: { lv: -31, rev: 0.35 }, strings: { lv: -25, rev: 0.45 }, piano: { lv: -26, rev: 0.4, ped: 1, rel: 0.6 }, harp: { lv: -31, pan: -0.35, rev: 0.45, ped: 1 }, bass: { lv: -30, rev: 0.1, rel: 0.5 } } });
  for (let b = 0; b < 26; b++) { const u = b * 8, v = b < 1 ? 0.4 + b * 0.2 : b > 22 ? 0.4 : 0.56; S.note('tan', 'core', u, 7, 57, v).note('tan', 'core', u + 2.1, 6, 62, v * 0.95).note('tan', 'core', u + 4.1, 5, 62, v * 0.9).note('tan', 'core', u + 6.0, 9, 50, v * 1.05); }
  S.harm(0, 'D5 | D5 | D5 | D5 | D5 | D5 | D5 | D5').harm(8, 'D5 | Gm/D | D | D5').harm(12, 'D | G/D | D/F# | A7sus4').harm(16, 'Gmaj7 | D/F# | Em7 | A7sus4:4 A:4').harm(20, 'Dadd9 | G/D | Em7/D:4 A/D:4 | Dadd9 | Dadd9 | D');
  S.pads('pad', 0, 12, { v: 0.36, lo: 50, hi: 70, n: 2, shimmer: 0.2, breath: 0.6 }).pads('pad', 12, 26, { v: 0.5, shimmer: 0.9, lo: 57, hi: 78 });
  S.line('esraj', 1, "_:1 1:7~ | 7,:2 1:6~ | b2:3^~ 1:4 _:1 | 1:1 3:4~ b2:1 1:2", { v: 0.52 }).line('esraj', 5, "_:1 3:1 4:1 5:5~ | b6:2^~ 5:4 _:2 | 4:2 3:2 b2:2^~ 1:2 | -:5 _:3", { v: 0.58 }).line('esraj', 9, "3:1 5:1 b6:3^~ 5:3 | 5:1 b6:1 7:2~ 1':4 | -:6 _:2", { v: 0.64 });
  S.line('flute', 11, "_:4 3':1 2':1 3':2 | 5':5~ 3':1 2':1 1':1 | 2':2 1':1 6:5", { v: 0.50 });
  S.line('esraj', 14, "6:2 5:1 3:5 | 2:2 3:1 5:3 6:1 7:1", { v: 0.62 }).sect('strings', 12, 16, { v: [[12, 0.20], [16, 0.52]], sord: 0.7, lo: 55, hi: 76, att: 0.5 });
  S.sect('strings', 16, 26, { v: [[16, 0.56], [19, 0.86], [20, 0.82], [23, 0.45], [26, 0.12]], sord: 0.35, lo: 54, hi: 72, top: "1':3 7:1 5:4 | 6:3 1':1 3':4 | 2':3 1':1 6:2 5:2 | 5:4 7:4 | 1':8 | 2':4 1':4 | 7:4 6:4 | 5:8 | -:8 | 1':8", topOct: 0, n: 3, att: 0.35 }).line('piano', 16, "1':3 7:1 5:4 | 6:3 1':1 3':4 | 2':3 1':1 6:2 5:2 | 5:8", { v: 0.52 }).comp('harp', 16, 24, '0 9 1 2 3 4 3 2', { v: 0.42, lo: 57, hi: 81 }).comp('bass', 16, 24, '0 . . . . . . .', { v: 0.52, len: 7, blo: 31, bhi: 43 }).line('flute', 21, "_:2 3':1 5':1 6':4~ | 5':3 3':1 2':4 | 1':8", { v: 0.46 });
  S.tempo(0, 0.96).tempo(8, 1).tempo(12, 1.08).tempo(18, 1.06).tempo(20, 0.94).tempo(26, 0.72); return S.out('mahalaya');
}

function puja(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.164, seed, breath: 0.008, tail: 3, rest: 25, human: 0.9, mix: { dhak: { lv: -23.5, pan: -0.12, rev: 0.2 }, dhak2: { inst: 'dhak', lv: -30, pan: 0.42, rev: 0.34 }, kansar: { lv: -33, pan: 0.28, rev: 0.26 }, flute: { lv: -24, pan: 0.12, rev: 0.3 }, dotara: { lv: -28.5, pan: -0.32, rev: 0.14, ped: 1, rel: 0.1 }, strings: { lv: -24.5, rev: 0.32 }, bass: { lv: -27, rev: 0.04, rel: 0.08 }, harm: { inst: 'harmonium', lv: -31, pan: 0.2, rev: 0.16, rel: 0.08 }, esraj: { lv: -26, pan: -0.1, rev: 0.3 } }, layers: { lead: 'on', strings: 'on' } });
  const A = ARKO.a.split('|').map((b) => b.trim()); void A;
  S.harm(0, 'D | D | D | D | D | D | D | D').harm(8, PUJA.ha).harm(16, PUJA.ha).harm(24, PUJA.hb).harm(32, PUJA.ha).harm(40, 'D | D | D | D').harm(44, 'D | % | Bm7 | % | Gmaj7 | % | A7sus4 | A').harm(52, 'D/F# | % | Bm7 | % | Em7 | A7 | D | %').harm(60, PUJA.hb).harm(68, PUJA.hb).harm(76, PUJA.ha).harm(84, 'D | D');
  // "dhyang kur-kur, dhyang kur": the big skin answers the rattling sticks; every fourth bar the sticks run on
  const groove = "dhak' . dhak_r:.55 dhak_r:.6 dhak_l:.7 dhak_r:.5 | dhak:.85 dhak_r:.45 dhak_r:.55 dhak:.7 . dhak_r:.5 | dhak' . dhak_r:.55 dhak_r:.6 dhak_l:.7 dhak_r:.5 | dhak:.8 dhak_r:.6 dhak_r:.65 dhak_l:.75 dhak_r:.7 dhak_r:.75", roll = "dhak' dhak_r:.6 dhak_r:.6 dhak:.8 dhak_r:.6 dhak_r:.6 | dhak:.9 dhak_r:.65 dhak_r:.65 dhak:.9 dhak_r:.7 dhak_r:.7 | dhak' . . dhak' . . | dhak' . dhak:.8 . dhak' .";
  S.beat('dhak', 0, 40, groove, { v: 0.72 }).beat('dhak', 40, 44, roll, { v: 0.84 }).beat('dhak', 44, 60, groove, { v: 0.58 }).beat('dhak', 60, 84, groove, { v: 0.76 }).beat('dhak', 84, 86, "dhak' . . dhak' . . | dhak' . . . . .", { v: 0.95 }).beat('dhak2', 8, 84, ". . dhak:.5 . . dhak:.6 | . . . . dhak:.5 .", { v: 0.6 });
  S.beat('kansar', 2, 40, "kansar:.8 . kansar:.45 kansar:.6 . kansar:.4", { v: 0.56 }).beat('kansar', 60, 85, "kansar:.8 . kansar:.45 kansar:.6 . kansar:.4", { v: 0.60 }).beat('kansar', 44, 60, "kansar:.6 . . . . . | . . . . . .", { v: 0.5 });
  S.comp('dotara', 4, 40, "0' . 2 3 . 2 | 0' 9 2 3 2 1", { v: 0.56, lo: 57, hi: 74, n: 3, blo: 43, bhi: 55 }).comp('dotara', 44, 84, "0' 2 3 9 3 2", { v: 0.54, lo: 57, hi: 74, n: 4, blo: 43, bhi: 55 }).comp('bass', 8, 84, "0' . . 9 . 0, | 0 . . 9, . .", { v: 0.64, len: 2, blo: 31, bhi: 43 }).comp('harm', 24, 84, '123 . . 23 . .', { v: 0.46, lo: 57, hi: 71, n: 3, len: 2.2 });
  S.line('flute', 8, PUJA.a, { v: 0.66, oct: 0 }).line('flute', 16, PUJA.a, { v: 0.70, oct: 0 }).line('esraj', 16, PUJA.a, { v: 0.56, oct: -1 }).line('flute', 24, PUJA.b, { v: 0.70 }).sect('strings', 24, 40, { v: [[24, 0.42], [32, 0.7], [40, 0.8]], sord: 0.25, lo: 55, hi: 72, n: 2, top: PUJA.b + ' | ' + PUJA.a, att: 0.06 });
  // his tune at half speed over the dance: he is in the crowd, looking for one face
  S.sect('strings', 44, 60, { v: [[44, 0.55], [52, 0.72], [60, 0.8]], sord: 0.3, lo: 55, hi: 72, n: 2, top: "1':6 | 7:2 5:4 | 6:6 | 5:2 3:4 | 4:6 | 3:2 1:4 | 2:4 3:2 | 5:6 | 1':6 | 7:2 5:4 | 6:6 | 1':2 3':4 | 2':4 1':2 | 2':3 7:3 | 1':6 | -:6", att: 0.12 }).line('flute', 44, "_:6 | _:3 5:1 6:1 5:1 | _:6 | _:3 3:1 5:1 6:1 | _:6 | _:3 1:1 2:1 3:1 | _:6 | _:3 5:1 6:1 7:1 | _:6 | _:3 5:1 6:1 5:1 | _:6 | _:3 1':1 2':1 1':1 | _:6 | _:3 2':1 1':1 2':1 | 3':6 | -:3 _:3", { v: 0.56 });
  S.line('flute', 60, PUJA.b, { v: 0.72 }).line('esraj', 60, PUJA.b, { v: 0.6, oct: -1 }).line('flute', 68, "5':3 3':3 | 2':2 3':1 1':3 | 3':3 2':3 | 1':3 2':3 | 5':3 3':3 | 2':2 3':1 1':3 | 6:3 7:3 | 1':6", { v: 0.70 }).line('flute', 76, PUJA.a, { v: 0.74 }).sect('strings', 60, 86, { v: [[60, 0.6], [76, 0.84], [86, 0.8]], sord: 0.2, lo: 55, hi: 74, n: 2, top: PUJA.b + ' | ' + PUJA.b + ' | ' + PUJA.a + " | 1':6 | 1':3 _:3", att: 0.06 });
  S.tempo(0, 0.97).tempo(8, 1).tempo(44, 0.985).tempo(60, 1.01).tempo(84, 1.02).tempo(86, 0.9); return S.out('puja');
}

function ma(seed) {
  const S = new Score({ key: 67, bar: 6, u: 0.385, seed, breath: 0.06, tail: 6, rest: 50, mix: { hum: { lv: -24, pan: -0.04, rev: 0.32 }, harm: { inst: 'harmonium', lv: -32, pan: -0.25, rev: 0.16, rel: 0.2 }, guitar: { lv: -26, pan: 0.22, rev: 0.16, ped: 1, rel: 0.2 }, flute: { lv: -26, pan: 0.2, rev: 0.4 }, strings: { lv: -30, rev: 0.4 }, piano: { lv: -26, rev: 0.34, ped: 1, rel: 0.5 }, bass: { lv: -31, rev: 0.05, rel: 0.2 } }, layers: { lead: 'on' } });
  S.harm(0, 'G | Cadd9/G').harm(2, MA.ha).harm(10, MA.hb).harm(18, MA.ha).harm(26, 'G | Em7 | Cmaj7 | D7sus4:3 D:3').harm(30, 'Cadd9/G | G');
  S.comp('guitar', 0, 32, "0' 1 2 3 2 1 | 0 2 3 2 1 2", { v: 0.48, lo: 55, hi: 71, n: 3, blo: 40, bhi: 52 }).comp('harm', 2, 30, '123 . . . . .', { v: 0.4, lo: 55, hi: 67, n: 3, len: 5.6 }).comp('bass', 10, 26, '0 . . . . .', { v: 0.5, len: 5, blo: 31, bhi: 43 });
  S.line('hum', 2, MA.a, { v: 0.60, oct: -1 }).line('flute', 10, MA.b.replace("1':3 b7:2 6:1", "1':3 b7:2~ 6:1"), { v: 0.56 }).line('hum', 18, MA.a, { v: 0.60, oct: -1 }).line('flute', 18, "_:6 | _:3 5:3 | 6:3 5:3~ | 3:6 | _:6 | _:3 1':3 | 7:3 6:3~ | 5:6", { v: 0.42 }).sect('strings', 10, 26, { v: [[10, 0.2], [14, 0.46], [20, 0.4], [26, 0.2]], sord: 0.8, lo: 55, hi: 72 });
  // the lullaby turned over: this is where his own tune comes from
  S.line('piano', 26, "1':2 7:1 5:3 | 6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:6", { v: 0.44 }).line('hum', 30, "5:3 3:2 2:1 | 1:6", { v: 0.46, oct: -1 });
  S.tempo(0, 0.94).tempo(2, 1).tempo(25, 0.95).tempo(26, 0.94).tempo(32, 0.66); return S.out('ma');
}

function dashami(seed) {
  // the dance of `puja`, half as fast and in the relative minor; then, as people here say on this day: next year it will happen again
  const S = new Score({ key: 62, bar: 6, u: 0.345, seed, breath: 0.05, tail: 8, rest: 60, mix: { dhak: { lv: -28, pan: 0.16, rev: 0.5 }, kansar: { lv: -39, pan: 0.36, rev: 0.6 }, esraj: { lv: -23.5, pan: -0.08, rev: 0.45 }, strings: { lv: -25, rev: 0.42 }, flute: { lv: -28, pan: 0.25, rev: 0.55 }, piano: { lv: -26.5, rev: 0.36, ped: 1, rel: 0.5 }, pad: { lv: -32, rev: 0.3 }, bass: { lv: -29, rev: 0.08, rel: 0.4 }, harp: { lv: -32, pan: -0.36, rev: 0.45, ped: 1 } } });
  const h = 'Bm | G | D/F# | F#m7 | Bm | Em7 | G:3 A:3 | Bm', h2 = 'Gmaj7 | A/G | F#m7 | Bm7 | Em7 | A7sus4:3 A7:3 | D | F#7sus4:3 F#7:3';
  S.harm(0, 'Bm | Bm | Gmaj7/B | Bm').harm(4, h).harm(12, h2).harm(20, h).harm(28, 'Gmaj7 | F#m7 | Em7 | A9sus4').harm(32, 'D/F# | Gmaj7 | Em7:3 A7:3 | Dadd9').harm(36, 'Gmaj7/D | Dadd9');
  S.beat('dhak', 0, 28, "dhak:.8 . . dhak_l:.4 . dhak_r:.3 | dhak:.6 . dhak_r:.3 dhak_l:.45 . .", { v: 0.6 }).beat('kansar', 4, 28, 'kansar:.7 . . . . . | . . . . . .', { v: 0.45 }).beat('dhak', 28, 32, 'dhak:.6 . . . . .', { v: 0.45 });
  S.pads('pad', 0, 38, { v: 0.42, lo: 57, hi: 74, shimmer: 0.5 }).comp('bass', 4, 34, '0 . . . . .', { v: 0.5, len: 5, blo: 31, bhi: 43 });
  S.line('esraj', 4, "5:2 6:1~ 1':3 | 2':2 1':1 6:3~ | 5:2 6:1 5:2 3:1 | 2:2 3:1 5:3 | 5:2 6:1~ 1':2 2':1 | 3':2~ 2':1 1':3 | 6:2 1':1 2':2~ 1':1 | 6:6~", { v: 0.62, oct: -1 }).line('flute', 12, "3':3 2':2 1':1 | 2':3 7:3 | 1':3 7:2 6:1 | 6:2 5:1 2':3 | 2':2 1':1 7:3 | 1':2 2':1 7:2 5:1 | 6:6 | 7:3 #6:3".replace("7:3 #6:3", "7:3~ #6:3"), { v: 0.54 });
  S.sect('strings', 12, 20, { v: [[12, 0.26], [18, 0.5], [20, 0.62]], sord: 0.65, lo: 55, hi: 74 }).sect('strings', 20, 28, { v: [[20, 0.72], [25, 0.82], [28, 0.46]], sord: 0.35, lo: 54, hi: 71, n: 2, top: "5:2 6:1 1':3 | 2':2 1':1 6:3 | 5:2 6:1 5:2 3:1 | 2:2 3:1 5:3 | 5:2 6:1 1':2 2':1 | 3':2 2':1 1':3 | 6:2 1':1 2':2 1':1 | 6:6" }).line('esraj', 20, "5:2 6:1~ 1':3 | 2':2 1':1 6:3~ | 5:2 6:1 5:2 3:1 | 2:2 3:1 5:3 | 5:2 6:1~ 1':2 2':1 | 3':2~ 2':1 1':3 | 6:2 1':1 2':2~ 1':1 | 6:6~", { v: 0.62, oct: -1 });
  S.line('piano', 28, ARKO.a, { v: 0.48 }).line('piano', 32, ARKO.c, { v: 0.50 }).comp('harp', 28, 38, '0 . 1 2 3 4', { v: 0.36, lo: 57, hi: 79 }).sect('strings', 28, 38, { v: [[28, 0.3], [33, 0.48], [38, 0.12]], sord: 0.8, lo: 55, hi: 74 }).line('esraj', 36, "_:3 1':3~ | -:6", { v: 0.36, oct: -1 });
  S.tempo(0, 0.96).tempo(4, 1).tempo(27, 0.96).tempo(28, 0.9).tempo(34, 0.88).tempo(38, 0.6); return S.out('dashami');
}

function meeting(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.43, seed, breath: 0.05, tail: 9, rest: 90, mix: { piano: { lv: -24, pan: -0.14, rev: 0.36, ped: 1, rel: 0.5 }, left: { inst: 'piano', lv: -29.5, pan: -0.1, rev: 0.32, ped: 1, rel: 0.5 }, celesta: { lv: -26.5, pan: 0.2, rev: 0.5, ped: 1 }, esraj: { lv: -23.5, pan: 0.16, rev: 0.45 }, flute: { lv: -26, pan: 0.28, rev: 0.5 }, strings: { lv: -24.5, rev: 0.42 }, pad: { lv: -31.5, rev: 0.3 }, drop: { lv: -32, pan: 0.42, rev: 0.6 }, harp: { lv: -31, pan: -0.36, rev: 0.45, ped: 1 }, guitar: { lv: -29.5, pan: -0.3, rev: 0.2, ped: 1 }, bass: { lv: -29.5, rev: 0.06, rel: 0.3 } } });
  S.harm(0, 'Dadd9 | Gmaj7/D').harm(2, 'D | Bm7 | Gmaj7 | A7sus4').harm(6, HARM.dusk).harm(10, 'F#m7 | Gmaj9 | Em7 | A7:2 D:4').harm(14, 'D/F# | Gmaj7 | Em7:3 A7:3 | Dadd9').harm(18, HARM.a).harm(22, HARM.b).harm(26, HARM.a).harm(30, HARM.c).harm(34, 'Gmaj7/D | Dadd9 | Gm6/D | Dadd9 | D');
  S.pads('pad', 0, 39, { v: 0.5, shimmer: 0.9, lo: 57, hi: 78 }).line('drop', 0, "_:4 5:1 _:1 | _:2 3':1 _:3", { v: 0.5 });
  // apart: she speaks, he answers, twice, politely
  S.line('celesta', 2, TITIR.up, { v: 0.54, oct: 1 }).line('piano', 6, ARKO.a, { v: 0.50 }).line('celesta', 10, TITIR.turn, { v: 0.56, oct: 1 }).line('piano', 14, ARKO.b.replace('5:6', '5:3 _:3'), { v: 0.54 }).comp('guitar', 2, 18, '0 . 1 2 . 3', { v: 0.38, lo: 55, hi: 71, n: 3, blo: 38, bhi: 50 });
  // together: she comes in half a bar after him, where he always left room
  const both = TITIR.up + ' | ' + TITIR.turn; S.line('piano', 18, ARKO.a + ' | ' + ARKO.b, { v: 0.60, dbl: -12 }).line('esraj', 18.5, both.replace("1:1 2:1 3:4", "1:1 2:1 3:4~"), { v: 0.60 }).comp('left', 18, 26, '0 . 1 2 . 1 | 0 . 2 1 . 2', { v: 0.36, lo: 50, hi: 64, n: 3, blo: 36, bhi: 48 }).sect('strings', 20, 26, { v: [[20, 0.2], [25, 0.55], [26, 0.68]], sord: 0.7, lo: 55, hi: 72 });
  S.sect('strings', 26, 34, { v: [[26, 0.78], [31, 0.86], [34, 0.6]], sord: 0.25, lo: 52, hi: 67, n: 2, top: ARKO.a + ' | ' + ARKO.c, topOct: 0 }).line('flute', 26.5, both, { v: 0.62, oct: 1 }).line('esraj', 26.5, both, { v: 0.60 }).line('piano', 26, ARKO.a + ' | ' + ARKO.c, { v: 0.56, oct: 1, dbl: -12 }).comp('harp', 26, 34, '0 9 1 2 3 4', { v: 0.44, lo: 57, hi: 81 }).comp('left', 26, 34, '0 9 1 2 1 9', { v: 0.44, lo: 50, hi: 64, n: 3, blo: 36, bhi: 48 }).comp('bass', 26, 34, '0 . . . . .', { v: 0.56, len: 5, blo: 31, bhi: 43 });
  // the last word: his first three notes and her first three, in that order, then one note for both
  S.line('piano', 35, "1':2 7:1 5:3 | _:6 | _:6 | 1':6", { v: 0.42 }).line('celesta', 36, "1:1 2:1 3:4 | _:6 | 1:6", { v: 0.44, oct: 1 }).sect('strings', 34, 39, { v: [[34, 0.45], [39, 0.10]], sord: 0.85, lo: 55, hi: 74 });
  S.tempo(0, 0.92).tempo(2, 1).tempo(17, 0.94).tempo(17.6, 0.78).tempo(18, 0.92).tempo(22, 1).tempo(25.5, 0.9).tempo(26, 0.98).tempo(33, 0.95).tempo(35, 0.84).tempo(39, 0.58); return S.out('meeting');
}

function credits(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.305, seed, breath: 0.018, tail: 8, rest: 30, mix: { guitar: { lv: -28, pan: -0.34, rev: 0.14, ped: 1, rel: 0.12 }, steel: { lv: -33, pan: 0.4, rev: 0.16, ped: 1 }, piano: { lv: -26, pan: -0.06, rev: 0.28, ped: 1, rel: 0.3 }, flute: { lv: -24.5, pan: 0.14, rev: 0.34 }, esraj: { lv: -24.5, pan: -0.12, rev: 0.36 }, celesta: { lv: -29, pan: 0.36, rev: 0.4, ped: 1 }, strings: { lv: -25, rev: 0.36 }, bass: { lv: -28, rev: 0.05, rel: 0.1 }, tabla: { lv: -29, pan: 0.06, rev: 0.12 }, perc: { lv: -40, pan: 0.3, rev: 0.12 }, dhak: { lv: -27.5, pan: -0.1, rev: 0.26 }, kansar: { lv: -37, pan: 0.32, rev: 0.3 }, hum: { lv: -27, pan: 0.05, rev: 0.36 }, pad: { lv: -34, rev: 0.3 }, harm: { inst: 'harmonium', lv: -31, pan: 0.24, rev: 0.16, rel: 0.1 } } });
  const up = 'D | Bm7 | Gmaj7 | A7sus4', turn = 'F#m7 | Gmaj9 | Em7 | A7:2 D:4', go = 'D | Gmaj7/D | D | A7sus4';
  S.harm(0, go).harm(4, HARM.a).harm(8, HARM.b).harm(12, up).harm(16, turn).harm(20, HARM.bridge).harm(28, HARM.a).harm(32, HARM.c).harm(36, PUJA.hb).harm(44, PUJA.ha); S.harm(52, 'D7/C | G/B | D/A | A7sus4:3 A7:3 | D7/C | G/B:3 D/A:3 | Gm6:3 A7:3 | D').harm(60, HARM.a).harm(64, HARM.b).harm(68, HARM.a).harm(72, HARM.c).harm(76, 'Gmaj7/D | Dadd9 | Gmaj7/D | Dadd9');
  S.comp('guitar', 0, 76, "0' 2 3 9 3 2 | 0' 2 4 9 3 2", { v: 0.52, lo: 55, hi: 74, n: 4, blo: 38, bhi: 50 }).comp('guitar', 76, 80, '0 . 1 2 3 .', { v: 0.4, lo: 55, hi: 74, n: 4, blo: 38, bhi: 50 }).comp('steel', 8, 36, '. 3 . . 4 . | . 4 . 3 . .', { v: 0.4, lo: 62, hi: 79 }).comp('steel', 60, 76, '. 3 . . 4 . | . 4 . 3 . .', { v: 0.42, lo: 62, hi: 79 }).comp('bass', 4, 76, '0 . . 9 . 0, | 0 . . 9, . .', { v: 0.6, len: 2, blo: 31, bhi: 43 }).comp('harm', 36, 60, '123 . . 23 . .', { v: 0.44, lo: 55, hi: 69, n: 3, len: 2.3 });
  S.beat('tabla', 2, 4, '. . . . na:.6 na:.7 | dha dhin:.8 na ke:.6 tin:.8 na').beat('tabla', 4, 52, "dha' dhin:.75 na:.8 na:.7 tin:.7 na:.8 | dha dhin:.7 na:.8 ge:.5 tin:.7 na:.75 | dha' dhin:.75 na:.8 na:.7 tin:.7 na:.8 | dha te:.5 na:.7 ge:.6 na:.6+ti:.4 na:.8", { v: 0.6 }).beat('tabla', 60, 76, "dha' dhin:.75 na:.8 na:.7 tin:.7 na:.8 | dha te:.5 na:.7 ge:.6 na:.6+ti:.4 na:.8", { v: 0.62 }).beat('perc', 4, 76, 'manjira:.5 . shaker2:.6 shaker:.8 . shaker2:.6', { v: 0.45 });
  S.line('flute', 4, ARKO.a, { v: 0.62 }).line('flute', 8, ARKO.b, { v: 0.66 }).line('celesta', 12, TITIR.up, { v: 0.60, oct: 1 }).line('piano', 12, TITIR.up, { v: 0.52 }).line('celesta', 16, TITIR.turn, { v: 0.62, oct: 1 }).line('piano', 16, TITIR.turn, { v: 0.54 }).line('esraj', 20, ARKO.bridge.replace("6:2 7:1 1':3", "6:2 7:1~ 1':3~"), { v: 0.64, oct: -1 });
  S.sect('strings', 12, 20, { v: [[12, 0.24], [20, 0.44]], sord: 0.6, lo: 55, hi: 74 }).sect('strings', 20, 28, { v: [[20, 0.44], [27, 0.76]], sord: 0.4, lo: 55, hi: 76 }).sect('strings', 28, 36, { v: [[28, 0.8], [36, 0.7]], sord: 0.25, lo: 54, hi: 70, n: 2, top: ARKO.a + ' | ' + ARKO.c }).line('piano', 28, ARKO.a + ' | ' + ARKO.c, { v: 0.6, oct: 1, dbl: -12 });
  S.line('flute', 36, PUJA.b, { v: 0.68 }).line('flute', 44, PUJA.a, { v: 0.70 }).line('esraj', 44, PUJA.a, { v: 0.6, oct: -1 }).beat('dhak', 34, 52, "dhak' . dhak_r:.5 dhak_l:.7 dhak_r:.5 dhak_r:.5 | dhak:.85 dhak_r:.4 dhak_r:.5 dhak:.7 . dhak_r:.5", { v: 0.66 }).beat('kansar', 36, 52, 'kansar:.8 . kansar:.4 kansar:.6 . .', { v: 0.5 }).sect('strings', 44, 52, { v: [[44, 0.5], [52, 0.66]], sord: 0.35, lo: 55, hi: 72, n: 2, top: PUJA.a });
  S.line('hum', 52, MA.b, { v: 0.58, oct: -1 }).pads('pad', 52, 60, { v: 0.5, bass: 0 }).sect('strings', 54, 60, { v: [[54, 0.24], [60, 0.56]], sord: 0.7, lo: 55, hi: 72 });
  const both = TITIR.up + ' | ' + TITIR.turn; S.line('flute', 60, ARKO.a + ' | ' + ARKO.b, { v: 0.66 }).line('esraj', 60.5, both, { v: 0.64 }).sect('strings', 60, 68, { v: [[60, 0.44], [68, 0.76]], sord: 0.4, lo: 54, hi: 71 }).sect('strings', 68, 77, { v: [[68, 0.84], [75, 0.9], [77, 0.5]], sord: 0.2, lo: 52, hi: 67, n: 2, top: ARKO.a + ' | ' + ARKO.c + " | 1':6" }).line('flute', 68.5, both, { v: 0.72, oct: 1 }).line('esraj', 68.5, both, { v: 0.66 }).line('piano', 68, ARKO.a + ' | ' + ARKO.c, { v: 0.62, oct: 1, dbl: -12 }).beat('dhak', 66, 76, "dhak' . dhak_r:.5 dhak_l:.7 dhak_r:.5 dhak_r:.5 | dhak:.85 dhak_r:.4 dhak_r:.5 dhak:.7 . dhak_r:.5", { v: 0.6 }).beat('kansar', 68, 76, 'kansar:.8 . kansar:.4 kansar:.6 . .', { v: 0.45 });
  S.line('piano', 77, "1':2 7:1 5:3 | _:6 | 1':6", { v: 0.42 }).line('celesta', 78, "1:1 2:1 3:4 | 1:6", { v: 0.46, oct: 1 }).pads('pad', 76, 80, { v: 0.5, shimmer: 0.9 });
  S.tempo(0, 0.96).tempo(4, 1).tempo(28, 1).tempo(36, 1.06).tempo(51, 1.06).tempo(52, 0.90).tempo(59, 0.92).tempo(60, 1).tempo(74, 1).tempo(76, 0.86).tempo(80, 0.56); return S.out('credits');
}

$28 = { book: book, nearmiss: nearmiss, mahalaya: mahalaya, puja: puja, ma: ma, dashami: dashami, meeting: meeting, credits: credits }; __reg["src/audio/score/cues_story.js"] = $28;
}
// ---- src/audio/worker.js
{
const sfx = $24.sfx; const note = $16.note; const stem = $16.stem; const mutePeople = $1.mutePeople; const speak = $1.speak; const ir = $13.ir; const gain = $0.gain; const loudness = $0.loudness; const rng = $0.rng; const DAY = $26; const RIDE = $27; const STORY = $28;
// Makes every sound off the main thread. One job in, one set of channels out. Two of these run: one for music, one for everything else.









const CUE = { ...DAY, ...RIDE, ...STORY }, takes = new Map();
function take(cue, seed) {
  const id = cue + ':' + seed; let t = takes.get(id); if (t) return t;
  t = CUE[cue](seed); takes.set(id, t); if (takes.size > 4) takes.delete(takes.keys().next().value); return t;
}
const OPS = {
  take: (cue, seed) => { const t = take(cue, seed); return { take: { name: t.name, seed, len: t.len, tail: t.tail, rest: t.rest ?? 40, mix: t.mix, trim: t.trim, layers: t.layers, ev: t.ev, stems: t.stems.map((s) => ({ t: s.t, d: s.d, ch: s.ch, layer: s.layer })) } }; },
  note: (k) => note(k),
  stem: (cue, seed, i) => { const t = take(cue, seed); return stem(t.stems[i], t.seed); },
  sfx: (name, k) => sfx(name, k),
  ir: (kind, sr) => ({ ch: ir(kind, sr, rng(7)), sr }),
  voice: (q, segs, seed) => { const sr = 24000, x = speak(sr, rng(seed), q, segs), L = loudness([x], sr); gain(x, Math.min(Math.pow(10, (-20 + (q.db || 0) - L.M) / 20), 0.9 / (L.peak + 1e-6))); return { ch: [x], sr }; },
};
onmessage = (e) => {
  const { id, op, a } = e.data; let r = null, err; if (op === 'people') { mutePeople(!a[0]); return; } // no answer to this one
  try { r = OPS[op](...a); } catch (x) { err = op + ' ' + a[0] + ': ' + (x && x.message); }
  if (r && r.ch) { const ch = r.ch.map((c) => (c.byteOffset || c.length * 4 !== c.buffer.byteLength ? c.slice() : c)); if (ch.length > 1 && ch[0].buffer === ch[1].buffer) ch[1] = ch[1].slice(); postMessage({ id, ch, sr: r.sr, talk: !!r.talk }, ch.map((c) => c.buffer)); } else postMessage({ id, take: r && r.take, err });
};

$29 = {  }; __reg["src/audio/worker.js"] = $29;
}
