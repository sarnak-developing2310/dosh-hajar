// Small instruments for work games. They sit over the picture and never stop it.
//   ui.meter({ id, label, v, max, warn, icon })    a hanging gauge; same id moves it; { id, off: true } takes one away; null all
//   await ui.count({ paid, price, who, sec, line }) -> { given, right, sec }     give change out of a tray of real-looking notes and coins
import { h, play, enter, leave, clamp, inr } from './dom.js';
import { icon, hasIcon } from './icons.js';

export class Meters {
  constructor(ui) { this.ui = ui; this.m = new Map(); this.box = h('div.wg-m'); ui.at.work.append(this.box); }
  set(o) {
    if (!o) { for (const q of this.m.values()) leave(q.el, { y: -8 }); this.m.clear(); return; } const id = o.id || 'm'; let q = this.m.get(id); if (o.off) { if (q) { leave(q.el, { y: -8 }); this.m.delete(id); } return; }
    if (!q) { q = { fill: h('i.f'), lab: h('span.l'), val: h('b.num') }; q.el = h('div.wg-g', { role: 'meter' }, h('div.hd', o.icon && hasIcon(o.icon) ? icon(o.icon) : null, q.lab, q.val), h('div.bar', q.fill)); this.box.append(q.el); this.m.set(id, q); enter(q.el, { y: -10 }); }
    const max = o.max ?? q.max ?? 100, v = o.v ?? q.v ?? 0, k = clamp(v / max, 0, 1); q.max = max; if (o.label !== undefined && o.label !== q.label) q.lab.textContent = q.label = o.label; const t = o.text ?? (max <= 20 && Number.isInteger(max) ? `${Math.round(v)}/${max}` : ''); if (t !== q.t) q.val.textContent = q.t = t; const p = Math.round(k * 500); if (p !== q.p) { q.p = p; q.fill.style.transform = `scaleX(${p / 500})`; q.el.setAttribute('aria-valuenow', Math.round(k * 100)); q.el.classList.toggle('low', o.warn === 'high' ? k > 0.8 : k < 0.22); } q.v = v;
  }
}
// colours follow the notes in use now; the drawings on them are our own
const CASH = { 1: ['c', '#B9BDC4'], 2: ['c', '#B9BDC4'], 5: ['c', '#D3A94A'], 10: ['n', '#A9683F', 'M4 20h40M8 20v-9h32v9M14 11l10-7 10 7'], 20: ['n', '#A9B93E', 'M6 21q9-15 18 0q9-15 18 0'], 50: ['n', '#3E9FC0', 'M8 21V9l16-6 16 6v12M20 21v-8h8v8'], 100: ['n', '#9A93C9', 'M5 21h38M12 21l4-9h16l4 9M20 12l4-8 4 8'], 200: ['n', '#E58F35', 'M24 4a9 9 0 0 1 9 9v8H15v-8a9 9 0 0 1 9-9'], 500: ['n', '#8F9184', 'M4 21h40M9 21V9h30v12M17 21v-7h14v7'] };
const piece = (v, on, tag) => { const [k, col, d] = CASH[v], b = h('button.wg-c.' + k, { style: { '--c': col }, 'aria-label': (tag || '') + '₹' + v, onclick: on }, k === 'n' ? h('span', { html: `<svg viewBox="0 0 48 24"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>` }) : null, h('b.num', String(v))); return b; };

export function count(ui, { paid = 50, price = 12, who, sec = 0, line } = {}) {
  return new Promise((ok) => {
    const due = paid - price, pile = [], t0 = performance.now(), tray = Object.keys(CASH).map(Number).filter((v) => v <= Math.max(10, due)); let off, open = true, timer = 0; const sum = () => pile.reduce((a, v) => a + v, 0);
    const out = h('div.pile', { 'aria-live': 'polite' }), tot = h('b.num.tot'), draw = () => { out.replaceChildren(...pile.map((v, i) => piece(v, () => { pile.splice(i, 1); ui.sfx('coin', 0.5); draw(); }, 'Take back '))); tot.textContent = inr(sum()); };
    const add = (v) => { if (pile.length >= 14) return; pile.push(v); ui.sfx(v < 10 ? 'coin' : 'note', 0.8); draw(); const e = out.lastChild; play(e, [{ transform: 'translateY(40px) scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: 200 }); };
    const end = (gave) => { if (!open) return; open = false; clearTimeout(timer); const given = gave ? sum() : null, right = given === due; ui.sfx(right ? 'done' : 'mistake', 0.7); el.classList.add(right ? 'ok' : 'bad'); off(); setTimeout(() => leave(el, { y: 20 }), 420); ok({ given, due, right, sec: (performance.now() - t0) / 1000 }); };
    const el = h('section.wg-tray', { role: 'group', 'aria-label': 'Give change' }, h('div.top', h('p', who && h('b', who + ' '), line || h('span', `gives you ${inr(paid)}. It costs ${inr(price)}.`)), tot, h('button.btn.go', { onclick: () => end(true) }, 'Hand it over')), out, h('div.till', tray.map((v) => piece(v, () => add(v)))), sec ? h('i.time', { style: { animationDuration: sec + 's' } }) : null); draw();
    ui.at.stage.append(el); enter(el, { y: 60, ms: 380 }); if (sec) timer = setTimeout(() => end(false), sec * 1000); off = ui.layers.push({ el, first: '.till button', back: () => { if (pile.length) { pile.length = 0; draw(); } }, key: (e) => { const m = e.code.match(/^Digit([1-9])$/); if (m) { const v = tray[+m[1] - 1]; if (v) add(v); return true; } if (e.code === 'Backspace') { pile.pop(); draw(); return true; } if (e.code === 'Enter') { if (!e.repeat) end(true); return true; } return false; } });
  });
}
