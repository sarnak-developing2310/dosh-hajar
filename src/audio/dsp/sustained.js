// Voices that hold a note: bamboo flute, bowed esraj, a hummed voice, string sections and slow pads.
// They are rendered as whole phrases, because the life of these instruments is between the notes.
// A line is a list of { t, d, m, v, s, g, a }: start and length in seconds, midi pitch, loudness 0..1, s = slide into it, g = grace note offset in semitones, a = attack it anew.
import { TAU, add, allpass, buf, clamp, comb, coef, biquad, filt, hp, lp, lp1, mtof, pink, rng, sweep, white } from './core.js';

const H = 48; // samples per control step
const ease = (t) => t * t * (3 - 2 * t);
// Turns a line into smooth control curves (one value per H samples): pitch in semitones, loudness, vibrato depth, and a "fresh attack" mark.
export function curves(line, sr, o) {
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
export function flute(line, sr, r, { air = 1, vib = 1 } = {}) {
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
export function esraj(line, sr, r, { halo = 1, taraf = [50, 52, 54, 55, 57, 59, 61, 62, 64, 66, 67, 69, 71, 74], dark = 0 } = {}) {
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
export function hum(line, sr, r, { size = 1 } = {}) {
  const c = curves(line, sr, { att: 0.085, rel: 0.09, glide: 0.095, slide: 0.24, scoop: 0.55, dip: 0.12, swell: 0.22, vibOn: 0.34 }), o = new Float32Array(c.N), w1 = wob(r, 2.1, c.dt), w2 = wob(r, 8, c.dt), w3 = wob(r, 0.5, c.dt); let ph = 0, vp = 0, f = mtof(c.P[0]), a = 0, jit = 0;
  for (let j = 0; j < c.n - 1; j++) { vp += (5.1 + 0.4 * w3()) * c.dt; const f1 = mtof(c.P[j] + 0.09 * w1() + 0.02 * w2() + 0.26 * Math.sin(TAU * vp) * c.V[j]), p = c.A[j] * (1 + 0.06 * w2()), df = (f1 - f) / H, da = (p - a) / H, i0 = j * H; for (let i = 0; i < H; i++) { f += df; a += da; ph += f / sr * (1 + jit); if (ph >= 1) { ph -= 1; jit = r.s() * 0.004; } const oq = 0.62; let g = 0; if (ph < oq) { const u = ph / oq; g = u * u * (1 - u) * 6.75; } o[i0 + i] = (g - 0.31) * a + (r() * 2 - 1) * 0.02 * a * (0.4 + g); } f = f1; a = p; }
  const F = [[255 / size, 90, 1], [980 / size, 160, 0.10], [2150 / size, 220, 0.05], [3100 / size, 260, 0.025]], out = new Float32Array(o.length); for (const [q, bw, g] of F) add(out, biquad(o.slice(), coef('bp', q, q / bw, sr)), 0, g); add(out, lp(o.slice(), sr, 330), 0, 0.5); hp(out, sr, 110); lp(out, sr, 4200); return [out];
}

// String sections. parts: [{ line, n players, pan -1..1, lo: true for celli and basses }]. sord 0..1 = how muted. Every player has their own time, pitch and vibrato.
export function strings(parts, sr, r, { sord = 0.6, att = 0.20, rel = 0.28, wide = 1 } = {}) {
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
export function pad(chords, sr, r, { shimmer = 0.5, breath = 0.35, att = 1.6, rel = 2.2, bright = 0.5 } = {}) {
  const end = Math.max(...chords.map((c) => c.t + c.d)) + rel * 1.6, N = Math.ceil(end * sr), L = new Float32Array(N), R = new Float32Array(N);
  for (const c of chords) { const s0 = Math.round(c.t * sr), n = Math.min(N - s0, Math.ceil((c.d + rel * 1.6) * sr)), v = c.v ?? 0.6; const voice = (f, a, pn, hz, late) => { const w = wob(r, hz, 64 / sr), w2 = wob(r, 0.35, 64 / sr); let ph = r(), e = 0; const gl = (1 - pn) * a, gr = (1 + pn) * a; for (let i = 0; i < n; i += 64) { const t = i / sr, up = 1 - Math.exp(-Math.max(0, t - late) / att * 2.2), dn = t > c.d ? Math.exp(-(t - c.d) / rel * 3.2) : 1, e1 = up * dn * (0.62 + 0.38 * w()), de = (e1 - e) / 64, st = f / sr * (1 + 0.0009 * w2()), m = Math.min(64, n - i); for (let j = 0; j < m; j++) { e += de; ph += st; if (ph > 1) ph -= 1; const x = Math.sin(TAU * ph) * e; L[s0 + i + j] += x * gl; R[s0 + i + j] += x * gr; } e = e1; } };
    c.m.forEach((m, i) => { const f = mtof(m), g = 0.075 * v / Math.sqrt(c.m.length) * Math.pow(2, -(m - 60) / 40); for (const [d, p] of [[-0.05, -0.75], [0.045, 0.75], [0.0, 0]]) voice(f * Math.pow(2, d / 12), g, p, 0.5, 0); voice(f * 2.0009, g * 0.42 * bright, r.s() * 0.6, 0.7, 0.3); voice(f * 2.9985, g * 0.20 * bright, r.s() * 0.8, 0.8, 0.5); if (shimmer) { voice(f * 4 * (1 + r.s() * 0.0012), g * 0.16 * shimmer, r.s(), 1.6, 0.9); voice(f * 6 * (1 + r.s() * 0.0015), g * 0.07 * shimmer, r.s(), 2.1, 1.3); } });
    if (breath) { const x = white(n, r), y = new Float32Array(n), z = new Float32Array(n); c.m.forEach((m, i) => { const q = biquad(x.slice(), coef('bp', mtof(m + 12), 38, sr)); add(i % 2 ? y : z, q, 0, 1); }); for (let i = 0; i < n; i++) { const t = i / sr, e = (1 - Math.exp(-t / att * 1.6)) * (t > c.d ? Math.exp(-(t - c.d) / rel * 3.2) : 1) * 0.22 * breath * v; L[s0 + i] += (y[i] + z[i] * 0.4) * e; R[s0 + i] += (z[i] + y[i] * 0.4) * e; } } }
  return [L, R];
}
