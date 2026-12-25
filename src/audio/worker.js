// Makes every sound off the main thread. One job in, one set of channels out. Two of these run: one for music, one for everything else.
import { sfx } from './sfx.js';
import { note, stem } from './studio.js';
import { mutePeople, speak } from './dsp/speech.js';
import { ir } from './dsp/space.js';
import { gain, loudness, rng } from './dsp/core.js';
import * as DAY from './score/cues_day.js';
import * as RIDE from './score/cues_ride.js';
import * as STORY from './score/cues_story.js';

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
