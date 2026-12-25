// Renders one catalogue sound: finds its recipe, cleans it, and sets the loudness given in names.js. Runs in the worker, in the page and in Node.
import { mutePeople, peopleHeard, peopleMuted } from './dsp/speech.js';
import { SOUNDS } from './names.js';
import { dc, fades, gain, hash, hp1, loudness, rng } from './dsp/core.js';
import { UI } from './dsp/fx_ui.js';
import { KITCHEN } from './dsp/fx_kitchen.js';
import { PAPER } from './dsp/fx_paper.js';
import { TOOLS } from './dsp/fx_tools.js';
import { HOUSE, BODY_FX } from './dsp/fx_house.js';
import { NATURE } from './dsp/amb_nature.js';
import { CITY } from './dsp/amb_city.js';
import { HORNS, BELLS, ROAD, ENGINES } from './dsp/fx_vehicles.js';
import { INSIDE, TRANSIT } from './dsp/fx_transit.js';
import * as STINGS from './score/stings.js';
import { bounce } from './score/bounce.js';

// name -> [sample rate, (random, sample rate, variant) => buffer or [left, right]]
export const RECIPES = { ...UI, ...KITCHEN, ...PAPER, ...TOOLS, ...HOUSE, ...BODY_FX, ...NATURE, ...CITY, ...HORNS, ...BELLS, ...ROAD, ...ENGINES, ...INSIDE, ...TRANSIT };
for (const k of Object.keys(STINGS)) RECIPES[k] = [32000, () => bounce(STINGS[k](5), 32000).ch];

export const variants = (name) => SOUNDS[name]?.n || 1;

// -> { ch: [Float32Array, ...], sr, loop } or null
// With people muted, a sound that has people in it is made twice: once with them, to learn how loud its other parts (feet, cups, chimes) belong, and once without.
export function sfx(name, k = 0) {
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
