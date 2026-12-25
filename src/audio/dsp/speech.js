// A small vocal tract. Glottal pulses and breath run through five moving resonances; consonants are closures, bursts, hiss and nasal hum.
// It murmurs: Bengali rhythm, vowels and pitch, never words. People in dialogue, crowds, hawkers, children and loudspeakers all use it.
import { TAU, add, buf, clamp, fades, lerp, rng } from './core.js';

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
export function speak(sr, r, q, segs) {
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
export function phrase(r, q, words, end = '.', { start = 0, final = true } = {}) {
  const R = q.range ?? 5, rate = q.rate || 6.3, W = words.length, segs = [], mel = q.mel || [0.2, -0.1, 0.15]; words.forEach((w, wi) => {
    const x = W > 1 ? wi / (W - 1) : 0.4, base = R * (0.30 - 0.55 * x) + start, lastW = wi === W - 1, acc = (0.75 + (mel[wi % mel.length] || 0) + r.s() * 0.18) * (end === '!' ? 1.35 : 1);
    w.forEach((s, i) => { const n = w.length, u = (i + 0.5) / n, lastS = i === n - 1, lo = base - R * 0.42 * acc, hi = base + R * 0.55 * acc; let a = lerp(lo, hi, i / n), b = lerp(lo, hi, (i + 1) / n), m = (a + b) / 2; let d = (1 / rate) * (1 + r.s() * 0.16) * (i === 0 ? 1.06 : 0.96); if (s.coda) d += 0.03;
      if (lastW && final) { if (end === '?') { if (lastS) { a = base + R * 0.4; m = base + R * 1.25; b = base + R * 0.1; d *= 1.55; } } else if (end === ',' || end === '~') { if (lastS) { a = base; m = base + R * 0.35; b = base + R * (end === ',' ? 0.7 : 0.1); d *= 1.7; } } else { a = lerp(base + R * 0.45 * acc, base - R * 0.55, i / n); b = lerp(base + R * 0.45 * acc, base - R * 0.75, (i + 1) / n); m = (a + b) / 2; if (lastS) d *= 1.45; } }
      const k = r.n() * 0.25; segs.push({ c: s.c, v: s.v, coda: s.coda, nz: s.nz, d, f0: [st(q.f0, a + k), st(q.f0, m + k), st(q.f0, b + k)], a: (0.8 + 0.25 * (i === 0 ? 1 : 0.6) + r.s() * 0.08) * (lastW && lastS && end === '.' ? 0.8 : 1) * (1 - 0.18 * x) }); });
    if (!lastW && r() < 0.22) segs.push({ gap: 0.035 + r() * 0.03 }); }); return segs;
}
export const syllable = (r) => { const h = r(); return { c: ONSETS[Math.floor(h * h * 0.9 * ONSETS.length + r() * 2) % ONSETS.length], v: VOW[r.i(VOW.length)], coda: r() < 0.2 ? r.pick(['n', 'r', 'l', 'm']) : '', nz: r() < 0.06 ? 1 : 0 }; };
export const words = (r, syl) => { const W = []; let n = syl; while (n > 0) { const k = Math.min(n, 1 + r.i(3) + (r() < 0.3 ? 1 : 0)); W.push(Array.from({ length: k }, () => syllable(r))); n -= k; } return W; };
// Nobody in particular says something of about `syl` syllables.
// People can be muted: talk, calls, laughter and the murmur of crowds then give silence of the same length. Coughs, breathing and cats go on.
let quiet = true, heard = false;
export const mutePeople = (on) => { quiet = !!on; }, peopleMuted = () => quiet, peopleHeard = () => { const h = heard; heard = false; return h; };
const say = (sr, r, q, segs) => { heard = true; const x = speak(sr, r, q, segs); return quiet ? x.fill(0) : x; };
export function mumble(sr, r, { syl = 9, seed = 0, end = '.', ...q } = {}) { const g = seed ? rng(seed * 7919) : r, v = { f0: 120, range: 5, rate: 6.3, ...q }; return say(sr, g, v, phrase(g, v, words(g, syl), end)); }
export function person(r, { kid = 0, woman = 0.45 } = {}) { const c = r(); if (c < kid) return { f0: r.r(250, 330), size: r.r(1.28, 1.4), range: r.r(5, 9), rate: r.r(6, 7.5), breath: 0.15 }; if (c < kid + woman * (1 - kid)) return { f0: r.r(180, 245), size: r.r(1.12, 1.2), range: r.r(4, 7), rate: r.r(5.8, 7.4), breath: r.r(0.08, 0.3) }; return { f0: r.r(92, 155), size: r.r(0.95, 1.06), range: r.r(3.5, 6.5), rate: r.r(5.6, 7.2), breath: r.r(0.02, 0.16), rough: r.r(0.006, 0.016) }; }

// Laughter: puffs of "ha" that fall and shorten.
export function laugh(sr, r, q, n = 5, { v = 'a' } = {}) { const segs = [], hi = 1.15 + r() * 0.2; for (let i = 0; i < n; i++) { const u = i / n, f = q.f0 * (hi + 0.25 * Math.sin(Math.PI * Math.min(1, u * 2.4)) - 0.42 * u); segs.push({ c: 'h', v: i % 3 === 2 ? 'E' : v, d: (0.185 - 0.02 * Math.sin(u * 3)) * (1 + r.s() * 0.08), f0: [f * 1.03, f * 1.1, f * 0.86], a: (1 - 0.55 * u) * (0.9 + r() * 0.2) }); } return say(sr, r, { ...q, breath: (q.breath || 0.1) + 0.25 }, segs); }
// A held, half-sung call. notes: [[semitones, seconds, vowel, consonant, slide-to], ...]
export function call(sr, r, q, notes) { let p = null; const segs = notes.map(([s, d, v, c, to]) => { if (v === '_') { p = null; return { gap: d }; } const a = st(q.f0, p ?? s), b = st(q.f0, s), e = st(q.f0, to ?? s); p = to ?? s; return { c, v, d, f0: [a, b, e], a: 1, hold: 1, nz: q.nasal || 0 }; }); return say(sr, r, q, segs); }
export function cough(sr, r, q) { const n = Math.ceil(0.62 * sr), o = buf(0.62, sr); let t = 0.0; for (let i = 0; i < 2; i++) { const s = speak(sr, r, { ...q, breath: 0.9, rough: 0.09, tilt: 3600 }, [{ c: 'K', v: i ? 'O' : 'a', d: 0.19, f0: [q.f0 * 1.5, q.f0 * 1.35, q.f0 * 0.9], a: i ? 0.7 : 1 }]); add(o, s, t * sr); t += 0.27; } void n; return o; }
// Many people on a circle of `sec` seconds. near: how much louder the closest are than the farthest.
export function babble(sr, r, sec, people, { kid = 0.05, woman = 0.4, talk = 0.55, near = 0.8, laughs = 0.04, pitchUp = 0 } = {}) { heard = true; if (quiet) return new Float32Array(Math.round(sec * sr)); const n = Math.round(sec * sr), o = new Float32Array(n), wr = (x, at, g) => { let p = Math.floor(at * sr) % n; for (let i = 0; i < x.length; i++) { o[p] += x[i] * g; if (++p >= n) p = 0; } }; for (let i = 0; i < people; i++) { const q = person(r, { kid, woman }), g = Math.pow(1 - near * r(), 1.6); q.f0 *= 1 + pitchUp; let t = r() * 1.5, e = 0; while (t < sec) { const x = r() < laughs ? laugh(sr, r, q, 3 + r.i(4)) : mumble(sr, r, { ...q, syl: 3 + r.i(9), end: r.pick(['.', '.', '?', ',', '!']) }); if (e + x.length / sr > sec) break; wr(x, t, g * r.r(0.7, 1.1)); const d = x.length / sr; e += d; t += d + r.r(0.15, 1) * (1 / talk - 1) * 2; } } return o; }
