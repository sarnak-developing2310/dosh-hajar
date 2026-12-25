// Playing with thumbs: the left thumb walks (the stick appears where it lands), the right one looks around, a few round buttons do the rest.
// Appears with the first touch and leaves with the first mouse or key, so laptops with touch screens are not cluttered.
import { h } from './dom.js';
import { icon } from './icons.js';

export class Touch {
  constructor(ui) {
    this.ui = ui; this.on = false; this.view = document.getElementById('view'); this.knob = h('i'); this.stick = h('div.tc-s', { hidden: true }, this.knob); const I = () => ui.g.input, tap = (a) => () => I() && I().tap(a);
    const B = (cls, ic, label, fn) => h('button.tc-b' + (cls ? '.' + cls : ''), { 'aria-label': label, onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); fn(e); } }, ic === 'hop' ? icon('up') : icon(ic)); this.act = B('act', 'hand', 'Do', tap('act')); this.run = B('run', 'run', 'Run', () => { const t = I().touch; t.run = !t.run; this.run.classList.toggle('on', !!t.run); });
    this.box = h('div.tc', { hidden: true }, this.stick, h('div.tc-r', B('sit', 'down', 'Sit or stand up', tap('sit')), B('hop', 'hop', 'Jump', tap('hop')), this.run, this.act), h('div.tc-m', B('', 'clock', 'Let time pass', tap('lapse')), B('', 'phone', 'Phone', tap('phone')), B('', 'pin', 'Map', tap('map')), B('', 'book2', 'Notebook', tap('book')), B('', 'pause', 'Pause', tap('pause')))); ui.at.touch.append(this.box);
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') this.set(true); else if (e.pointerType === 'mouse' && this.on && !this.fing) this.set(false); }, true); addEventListener('keydown', () => this.on && this.set(false), true); if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) this.set(true);
    if (!this.view) return; this.f = new Map(); const V = this.view; V.addEventListener('touchstart', (e) => { if (this.live) e.preventDefault(); }, { passive: false }); // no pretend mouse afterwards
    V.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch' || !this.live) return; try { V.setPointerCapture(e.pointerId); } catch { /* fine */ } const walk = e.clientX < innerWidth * 0.42 && ![...this.f.values()].some((q) => q.walk), q = { walk, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; this.f.set(e.pointerId, q); if (walk) { this.stick.hidden = false; this.stick.style.transform = `translate(${q.x0}px,${q.y0}px)`; this.knob.style.transform = ''; } });
    V.addEventListener('pointermove', (e) => { const q = this.f.get(e.pointerId), t = I() && I().touch; if (!q || !t) return; if (q.walk) { const R = this.ui.rem * 3.4; let x = (e.clientX - q.x0) / R, y = (e.clientY - q.y0) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const dead = l < 0.14; t.mx = dead ? 0 : x; t.my = dead ? 0 : -y; this.knob.style.transform = `translate(${x * R}px,${y * R}px)`; } else { t.lx += (e.clientX - q.x) * (900 / Math.max(640, innerWidth)); t.ly += e.clientY - q.y; } q.x = e.clientX; q.y = e.clientY; });
    const up = (e) => { const q = this.f.get(e.pointerId); if (!q) return; this.f.delete(e.pointerId); if (q.walk) this.rest(); }; V.addEventListener('pointerup', up); V.addEventListener('pointercancel', up);
  }
  get fing() { return this.f && this.f.size > 0; }
  get live() { const m = this.ui.g.mode; return this.on && (m === 'walk' || m === 'ride' || m === 'work') && !this.ui.layers.modal; }
  rest() { const t = this.ui.g.input && this.ui.g.input.touch; if (t) t.mx = t.my = t.lx = t.ly = 0; this.stick.hidden = true; }
  set(on) { if (this.on === on) return; this.on = on; document.documentElement.classList.toggle('touch', on); if (!on) { this.f && this.f.clear(); this.rest(); const t = this.ui.g.input && this.ui.g.input.touch; if (t) t.run = false; this.run.classList.remove('on'); } }
  update() { const v = this.live; if (v === this.was) return; this.was = v; this.box.hidden = !v; if (!v) { this.f && this.f.clear(); this.rest(); } }
}
