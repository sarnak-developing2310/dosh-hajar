// Who sounds how, and how a written line becomes a murmur of the same length and shape.
import { hash, rng } from './dsp/core.js';
import { person, phrase, words } from './dsp/speech.js';

// f0 pitch in Hz, size of the head (1 = grown man; larger is smaller), range in semitones, rate in syllables a second,
// breath, rough, trem(or), press(ed), nasal colour through tilt (Hz, lower is duller), mel the habit of the tune
const V = (f0, size, range, rate, o) => ({ f0, size, range, rate, ...o });
export const VOX = {
  arko: V(132, 1.03, 4.6, 6.3, { breath: 0.14, mel: [0.2, -0.2, 0.1] }), titir: V(222, 1.17, 6.6, 6.8, { breath: 0.16, mel: [0.35, -0.1, 0.25] }), ma: V(196, 1.13, 5, 5.4, { breath: 0.24, mel: [0.3, 0.1, -0.1] }),
  kartik: V(112, 0.99, 5.4, 5, { rough: 0.02, trem: 0.012, breath: 0.2 }), bablu: V(104, 0.95, 5.2, 5.8, { press: 0.3, tilt: 4200 }), raja: V(146, 1.04, 7, 7.6, { press: 0.25, mel: [0.4, 0, 0.3] }), nafisa: V(208, 1.15, 5, 6.6, { breath: 0.1 }),
  shibu: V(124, 1, 3.6, 5, { breath: 0.3, trem: 0.01 }), mashima: V(184, 1.09, 6.4, 5.2, { rough: 0.018, trem: 0.016, press: 0.2 }), haradhan: V(118, 1, 6, 4.4, { trem: 0.022, breath: 0.28, rough: 0.016 }), bubai: V(296, 1.36, 8, 7.2, { breath: 0.12, mel: [0.5, 0.1, 0.4] }),
  farhad: V(108, 0.98, 4.2, 4.8, { trem: 0.012, breath: 0.22 }), ramdin: V(98, 0.94, 4.4, 5.6, { rough: 0.026, press: 0.35 }), newcomer: V(232, 1.18, 6, 6.5, { breath: 0.2 }), montu: V(140, 1.02, 5, 7, { press: 0.3 }), jagu: V(96, 0.93, 5, 4.8, { rough: 0.014, tilt: 4000 }),
  bina: V(200, 1.12, 6.4, 6.2, { press: 0.25 }), sohini: V(204, 1.15, 4.8, 7, { breath: 0.1 }), poltu: V(120, 1, 5.4, 6, { press: 0.4, rough: 0.012 }), munim: V(126, 1.01, 3, 5.2, { rough: 0.018, press: 0.3 }), sharmistha: V(192, 1.12, 4.6, 5.8, { breath: 0.14 }),
  gour: V(110, 0.97, 4, 5, { rough: 0.014 }), rekha: V(206, 1.12, 5.6, 6.2, {}), roy: V(116, 0.99, 3.4, 6.4, { press: 0.2 }), hostel: V(122, 1, 4, 6, {}), teaseller: V(136, 1.01, 6, 6.6, { press: 0.35 }), rajababa: V(106, 0.97, 4, 4.8, { rough: 0.03, breath: 0.2 }),
  t: null, narrator: null,
};
VOX.t = VOX.titir; VOX.narrator = { ...VOX.arko, range: 3.4, rate: 5.8, breath: 0.24 };

// face -> [pitch, range, rate, extra breath, extra press, dB]
const MOOD = { smile: [1.04, 1.15, 1.02, 0, 0, 0], grin: [1.07, 1.3, 1.06, 0, 0, 0.5], laugh: [1.12, 1.5, 1.1, 0.1, 0, 1], sad: [0.94, 0.6, 0.82, 0.2, 0, -2], worried: [1.05, 0.9, 1.05, 0.12, 0, -1], surprised: [1.16, 1.5, 1.08, 0.04, 0, 1], shy: [1.04, 0.75, 0.92, 0.25, 0, -3], tired: [0.93, 0.65, 0.8, 0.2, 0, -2], angry: [1.08, 1.3, 1.12, 0, 0.45, 2], closed: [0.97, 0.7, 0.9, 0.12, 0, -1], whisper: [1, 0.5, 0.95, 0.7, 0, -6] };
const MOODS = (m) => MOOD[m] || null;

// Anybody not in the list gets a steady voice of their own, guessed from the id.
export function vox(id) { const q = VOX[id]; if (q) return q; const s = String(id || 'someone'), r = rng(hash(s)), old = /old|grand|dadu|uncle/.test(s); const p = person(r, { kid: /kid|child|boy|bubai/.test(s) ? 1 : 0, woman: /aunt|girl|woman|_f\b|didi|ma\b|nurse|lady/.test(s) ? 1 : /_m\b|man|uncle|guard|driver|seller|priest|dhaki|conductor/.test(s) ? 0 : 0.4 }); if (old) Object.assign(p, { trem: 0.015, rate: 4.9 }); return (VOX[id] = p); }

const syllables = (s) => { let n = 0; for (const w of s.toLowerCase().split(/\s+/)) { const lat = w.match(/[aeiouy]+/g), bn = w.match(/[\u0985-\u0994\u09BE-\u09CC]/g); if (/[₹0-9]/.test(w)) n += 2 + w.length * 0.6; else if (lat) n += Math.max(1, lat.length - (/[^l]e$/.test(w) && lat.length > 1 ? 1 : 0)); else if (bn || /[\u0980-\u09FF]/.test(w)) n += Math.max(1, (bn || []).length); } return Math.round(n); };
// -> { q, parts: [{ at, segs, dur, seed }], len }
export function line(id, text, mood) {
  const m = MOODS(mood), b = vox(id), q = { ...b, seg: 0 }; if (m) { q.f0 *= m[0]; q.range *= m[1]; q.rate *= m[2]; q.breath = Math.min(0.9, (q.breath || 0) + m[3]); q.press = (q.press || 0) + m[4]; q.db = m[5]; }
  const parts = [], seed = hash(id + '|' + text); let at = 0;
  for (const c of String(text).split(/(?<=[.?!।,;:…–—])\s+/)) {
    const n = syllables(c); if (!n) continue; const tail = (c.match(/[.?!।,;:…–—]+["”’')]*$/) || ['.'])[0], end = tail.includes('?') ? '?' : tail.includes('!') ? '!' : /…|\.\.\.|[–—]/.test(tail) ? '~' : /[,;:]/.test(tail) ? ',' : '.';
    const sd = (seed + parts.length * 7919) >>> 0, segs = phrase(rng(sd), q, words(rng(sd ^ 0x5bd1), Math.min(n, 46)), end); let d = 0; for (const s of segs) d += s.gap || s.d * 1.02 + (s.c ? 0.004 : 0);
    parts.push({ at, segs, dur: d, seed: sd }); at += d + (end === ',' ? 0.14 : end === '~' ? 0.42 : 0.3); if (at > 24) break;
  }
  const z = parts[parts.length - 1]; return { q, parts, len: z ? z.at + z.dur + 0.05 : 0 };
}
