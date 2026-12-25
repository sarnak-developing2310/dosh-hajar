// The phone's camera: a frame over the living picture, walk it about by hand, press. No filters. Small prints are kept in the save.
import { h, fill, play, enter, hm, dateOf, clamp, still } from '../dom.js';
import { icon } from '../icons.js';

const MAX = 24, FOV = [16, 74];
const photos = (g) => { const P = g.s.phone; return P.photos || (P.photos = []); };
export class Photo {
  constructor(ui) { this.ui = ui; this.on = false; this.want = false; }
  open() {
    const ui = this.ui, g = ui.g; if (this.on) return; const from = g.mode; if (from !== 'walk' && from !== 'ride' && from !== 'menu') return; this.on = true; this.fov = 46; this.roll = 0;
    const range = (l, a, b, v, f, d) => { const i = h('input', { type: 'range', min: a, max: b, step: d || 1, value: v, 'aria-label': l, oninput: () => f(+i.value) }); return h('label', h('small', l), i); };
    this.zoomEl = range('Closer', 0, 100, 45, (v) => { this.fov = FOV[1] + (FOV[0] - FOV[1]) * (v / 100); this.apply(); }); this.rollEl = range('Tilt', -30, 30, 0, (v) => { this.roll = (Math.abs(v) < 1.5 ? 0 : v) * Math.PI / 180; this.apply(); });
    this.shut = h('button.pm-shut', { 'aria-label': 'Take the picture', onclick: () => this.press() }, h('i')); this.thumb = h('button.pm-last', { 'aria-label': 'Pictures', onclick: () => { this.close(); ui.phone.open('camera', { gallery: true }); } }); this.count();
    this.el = h('div.pm', { role: 'dialog', 'aria-label': 'Camera' }, h('i.c.a'), h('i.c.b'), h('i.c.d'), h('i.c.e'), h('div.pm-t', h('b.num', hm(g.clock.t)), h('span', (g.streetName && g.streetName.name) || '')), this.level = h('i.pm-lv'), h('div.pm-bar', this.thumb, this.zoomEl, this.shut, this.rollEl, h('button.pm-x', { 'aria-label': 'Put the camera away', onclick: () => this.close() }, icon('x'))), h('p.pm-h', h('span.on-keys', 'WASD to move, Space and Q for up and down, wheel to come closer, Z and X to tilt. Click or Enter takes it. Esc frees the pointer, then puts the camera away.'), h('span.on-touch', 'Drag to look. The round button takes the picture.')), this.flash = h('div.pm-f'));
    ui.at.stage.append(this.el); ui.hidden = true; g.setMode('photo'); if (g.cam) { const c = g.cam; c.free = { p: c.p.slice(), roll: 0, fov: this.fov }; } this.off = ui.layers.push({ el: this.el, first: this.shut, pass: true, back: () => this.close(), key: (e) => { if ((e.code === 'Enter' || e.code === 'KeyF') && !e.repeat) { this.press(); return true; } if (e.code === 'KeyZ' || e.code === 'KeyX') { this.tilt(e.code === 'KeyZ' ? -1 : 1); return true; } return false; } }); enter(this.el, { y: 0, ms: 420 }); this.apply();
  }
  tilt(d) { const i = this.rollEl.querySelector('input'); i.value = +i.value + d; i.dispatchEvent(new Event('input')); }
  // wheel to come closer; while the pointer is held by the game a click is the shutter
  update() { if (!this.on) return; const I = this.ui.g.input; if (!I) return; if (I.wheel) { const i = this.zoomEl.querySelector('input'); i.value = +i.value - I.wheel * 5; i.dispatchEvent(new Event('input')); } if (I.locked && I.btnHit && I.btnHit[0] && this.armed) this.press(); this.armed = I.locked; }
  apply() { const F = this.ui.g.cam && this.ui.g.cam.free; if (F) { F.fov = this.fov; F.roll = this.roll; } this.level.style.rotate = -this.roll + 'rad'; this.level.classList.toggle('ok', this.roll === 0); }
  count() { const L = photos(this.ui.g), p = L[L.length - 1]; fill(this.thumb, p && p.src ? h('img', { src: p.src, alt: '' }) : icon('photo')); }
  press() { if (this.want) return; this.want = true; this.ui.sfx('shutter'); if (!still()) play(this.flash, [{ opacity: 0.85 }, { opacity: 0 }], { ms: 320, fill: 'none' }); }
  // called by the hub right after the picture has been drawn, while its pixels are still there
  late() {
    if (!this.want) return; this.want = false; const g = this.ui.g, v = document.getElementById('view'); let src = ''; try { const W = 432, a = v.width / v.height, H = Math.round(W / clamp(a, 0.7, 1.9)), c = h('canvas', { width: W, height: H }), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; const s = Math.max(W / v.width, H / v.height); k.drawImage(v, (W - v.width * s) / 2, (H - v.height * s) / 2, v.width * s, v.height * s); src = c.toDataURL('image/jpeg', 0.8); } catch { src = ''; }
    const L = photos(g), P = g.player ? g.player.p : [0, 0, 0], q = { id: 'p' + Math.round(g.clock.t) + '_' + L.length, t: Math.round(g.clock.t), src, at: (g.streetName && g.streetName.name) || '', bn: (g.streetName && g.streetName.bn) || '', p: [Math.round(P[0]), Math.round(P[2])] }; L.push(q); while (L.filter((x) => x.src).length > MAX) { const i = L.findIndex((x) => x.src); L.splice(i, 1); } this.count(); if (src) enter(this.thumb, { y: 0, s: 1.6, ms: 420 }); g.emit && g.emit('photo', q);
  }
  close() { if (!this.on) return; this.on = false; const g = this.ui.g; if (g.cam) { g.cam.free = null; if (g.cam.snap && g.player) g.cam.snap(g.cam.yaw); } this.off && this.off(); this.off = null; const e = this.el; play(e, [{ opacity: 1 }, { opacity: 0 }], { ms: 220 }).then(() => e.remove()); this.ui.hidden = false; if (g.mode === 'photo') g.setMode(g.player && g.player.seat ? 'ride' : 'walk'); this.ui.sfx('back', 0.7); }
}

const print = (p, big) => (p.src ? h('img', { src: p.src, alt: p.at ? 'Picture taken at ' + p.at : 'A picture', loading: 'lazy' }) : h('span.gl-none', icon('photo'), big ? h('small', p.note || p.id) : null));
export const camera = {
  id: 'camera', name: 'Camera', bn: 'ক্যামেরা', icon: 'camera', order: 10,
  mount(el, ctx) {
    const g = ctx.g, draw = () => { const L = photos(g).slice().reverse(); fill(el, h('button.btn.go.full', { onclick: () => { ctx.close(); setTimeout(() => ctx.ui.photo(), 120); } }, icon('camera'), 'Take a picture'), L.length ? h('div.gl', L.map((p) => h('button', { 'aria-label': 'Picture from ' + hm(p.t), onclick: () => look(p) }, print(p)))) : h('p.empty', 'No pictures yet. Titir would say: look first.'), L.length ? h('p.mute', { style: { marginTop: '1em' } }, `${L.length} of ${MAX}. The oldest one makes room when the roll is full.`) : null); };
    const look = (p) => { const D = dateOf(Math.floor(p.t / 86400)); ctx.page({ title: p.at || 'A picture', bn: p.bn, sub: D.en + ' ' + D.d + ' ' + D.short.slice(-3) + ', ' + hm(p.t), cls: 'gl-one', body: h('figure', print(p, true)), foot: h('div.tw-foot', p.p ? h('button.btn.quiet', { onclick: () => ctx.phone.launch('map', { at: p.p }) }, icon('pin'), 'Where') : null, h('button.btn.quiet', { onclick: () => { const L = photos(g), i = L.indexOf(p); if (i >= 0) L.splice(i, 1); ctx.ui.sfx('trash'); ctx.back(); draw(); } }, icon('trash'), 'Throw away')) }); };
    draw(); ctx.root.again = draw;
  },
};
