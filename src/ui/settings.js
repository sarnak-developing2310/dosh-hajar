// Settings: values, storage (works without it), and the page that edits them. Used by the title screen and by the phone.
import { h, clamp } from './dom.js';
import { icon } from './icons.js';

const KEY = 'dosh-hajar.settings.1';
export const DEFAULTS = { size: 1, motion: 'auto', textSpeed: 1, bubbles: true, hints: true, touch: 'auto', mini: 'on', quality: 'auto', sens: 1, invert: false, vol: 0.85, music: 0.7, world: 0.9, voice: 0.85, speech: false, uiVol: 0.7 };
export class Settings {
  constructor(ui) { this.ui = ui; this.v = { ...DEFAULTS }; this.subs = new Set(); try { Object.assign(this.v, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* no storage here */ } this.mq = matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null; if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', () => this.apply()); this.apply(); }
  get(k) { return this.v[k]; }
  set(k, v) { if (this.v[k] === v) return; this.v[k] = v; try { localStorage.setItem(KEY, JSON.stringify(this.v)); } catch { /* kept for this visit only */ } this.apply(); for (const f of this.subs) f(k, v); try { this.ui.g.emit && this.ui.g.emit('settings', { k, v, all: this.v }); } catch (e) { console.warn(e); } }
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }
  get still() { return this.v.motion === 'less' || (this.v.motion === 'auto' && !!(this.mq && this.mq.matches)); }
  apply() { document.documentElement.classList.toggle('still', this.still); this.ui.resize && this.ui.resize(); }
}

const seg = (S, k, opts) => { const box = h('div.seg', { role: 'radiogroup' }, opts.map(([v, t]) => h('button', { role: 'radio', 'aria-checked': String(S.get(k) === v), onclick: (e) => { S.set(k, v); S.ui.sfx('tap'); for (const b of box.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); } }, t))); return box; };
const toggle = (S, k) => { const b = h('button.tog', { role: 'switch', 'aria-checked': String(!!S.get(k)), onclick: () => { S.set(k, !S.get(k)); b.setAttribute('aria-checked', String(!!S.get(k))); S.ui.sfx('tap'); } }, h('i')); return b; };
const slide = (S, k, min, max, step, fmt) => { const o = h('output.num', fmt(S.get(k))); const i = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(S.get(k)), oninput: () => { const v = +i.value; S.set(k, v); o.textContent = fmt(v); i.style.setProperty('--v', (v - min) / (max - min)); } }); i.style.setProperty('--v', (S.get(k) - min) / (max - min)); return h('div.sld', i, o); };
const row = (label, sub, ctl) => { const id = 's' + Math.random().toString(36).slice(2, 8); const c = ctl.matches('.sld') ? ctl.firstChild : ctl; c.setAttribute('aria-labelledby', id); return h('div.set', h('div', h('b', { id }, label), sub && h('small', sub)), ctl); };
const pc = (v) => Math.round(v * 100) + '%';

export function settingsPanel(ui) {
  const S = ui.settings; const R = [
    h('h3', 'Reading'), row('Text size', null, seg(S, 'size', [[0.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Largest']])), row('Talking speed', 'Hold E or the mouse to hurry a line along', seg(S, 'textSpeed', [[0.6, 'Slow'], [1, 'Normal'], [1.8, 'Fast'], [99, 'At once']])), row('Words over people’s heads', 'What people in the street say to each other', toggle(S, 'bubbles')),
    h('h3', 'Picture'), row('Quality', 'Change this first if the picture stutters', seg(S, 'quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']])), row('Movement on screen', 'Less movement stills page turns, slides and drifting', seg(S, 'motion', [['auto', 'Same as computer'], ['full', 'Full'], ['less', 'Less']])),
    h('h3', 'Sound'), row('Everything', null, slide(S, 'vol', 0, 1, 0.05, pc)), row('Music', null, slide(S, 'music', 0, 1, 0.05, pc)), row('City', null, slide(S, 'world', 0, 1, 0.05, pc)), row('Voices', 'The murmur of people talking, calling and announcing. Off: you only read them', toggle(S, 'speech')), row('Voices, how loud', null, slide(S, 'voice', 0, 1, 0.05, pc)), row('Phone and paper', null, slide(S, 'uiVol', 0, 1, 0.05, pc)),
    h('h3', 'Controls'), row('Looking around', null, slide(S, 'sens', 0.3, 2.5, 0.05, (v) => v.toFixed(2) + '×')), row('Flip up and down', null, toggle(S, 'invert')), row('Buttons on the screen', 'For tablets and phones', seg(S, 'touch', [['auto', 'Auto'], ['on', 'Always'], ['off', 'Never']])), row('Small map', 'The round map in the corner', seg(S, 'mini', [['on', 'Always'], ['way', 'When riding or guided'], ['off', 'Never']])), row('Key hints', null, toggle(S, 'hints')),
  ]; return h('div.settings', R);
}

export const KEYS = [['W A S D', 'Walk'], ['Shift', 'Run'], ['Mouse', 'Look around'], ['E', 'Do the thing in front of you'], ['P', 'Phone (Tab does the same)'], ['M', 'Map'], ['N', 'Notebook'], ['F', 'Camera'], ['T', 'Wait: let time pass (hold it to let the day run)'], ['X', 'Sit down where you are, or stand up'], ['Bicycle', 'W pedals, S brakes, A D steer, Shift stands up, C hops, Space rings the bell'], ['Driving', 'W drives, S brakes and reverses, A D steer, Shift full throttle, C handbrake, Space the horn'], ['V', 'Change the view'], ['Esc', 'Step back, or pause']];
export const TOUCH = [['Left thumb', 'Walk. Push further to run'], ['Right thumb', 'Look around'], ['Round button', 'Do the thing in front of you'], ['Phone button', 'Phone, map, notebook'], ['Clock button', 'Wait: let time pass'], ['Bicycle', 'Left thumb up to pedal, down to brake. The jump button rings the bell']];
export const PAD = [['Left stick', 'Walk'], ['Right stick', 'Look'], ['A or cross', 'Do the thing in front of you, choose'], ['B or circle', 'Back, sit'], ['Y or triangle', 'Phone'], ['X or square', 'Map'], ['Left shoulder', 'Wait: let time pass'], ['Options', 'Pause']];
const keyRow = ([k, t]) => h('div.kr', h('span.ks', k.replace(' (hold)', '').split(/ (?=[A-Z]$| [A-Z])| /).map((c) => h('span.key', c)), /hold/.test(k) && h('small', 'hold')), h('span', t));
export function helpPanel(ui, { short } = {}) {
  const touch = ui.touch && ui.touch.on; const sec = (t, L, plain) => [h('h3', t), h('div.keys', L.map((r) => (plain ? h('div.kr', h('span.ks', h('b', r[0])), h('span', r[1])) : keyRow(r))))];
  return h('div.helpp', touch ? sec('Touch', TOUCH, true) : sec('Keyboard and mouse', KEYS), short ? null : [touch ? sec('Keyboard and mouse', KEYS) : sec('Touch', TOUCH, true), sec('Gamepad', PAD, true), h('h3', 'Good to know'), h('ul.tips', ['Nothing here can be lost for ever. If the money runs out, a public canteen serves a ₹5 plate and Ma always picks up.', 'Buses and autos want small change. Keep some tens.', 'Trains and trams keep their timetable whether or not you are on them. The map shows the next ones.', 'The notebook grows by looking. When something small makes you stop, stay a moment.'].map((t) => h('li', t)))]);
}
