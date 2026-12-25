// The phone in Arko's pocket. Its system is called Jonaki (firefly): one small drifting light says that something waits.
//   phone.open(app?, arg?)   phone.close()   phone.app({ id, name, bn, icon, badge, order, mount(el, ctx), unmount(), tick(dt, ctx), plain })
//   ctx: { ui, g, phone, arg, page({ title, bn, body, cls, actions, foot }), back(), home(), close(), wide(on), every(fn) }
import { h, fill, play, enter, clamp, hm, dateOf, banglaDate, still, sleep } from './dom.js';
import { icon, appIcon } from './icons.js';
import { paint } from './paint.js';

export class Phone {
  constructor(ui) {
    this.ui = ui; this.defs = new Map(); this.isOpen = false; this.stack = []; this.cur = null; this.t = 0; this.wall = h('canvas.ph-wall', { 'aria-hidden': 'true' });
    this.clk = h('b.num'); this.sig = h('span.ph-sig', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')); this.bat = h('span.ph-bat', { 'aria-hidden': 'true' }, h('i')); this.status = h('div.ph-status', this.clk, h('span.r', h('small', '4G'), this.sig, this.bat));
    this.homeEl = h('div.ph-home'); this.appEl = h('div.ph-app'); this.dot = h('button.ph-dot', { 'aria-label': 'Home', onclick: () => (this.cur ? this.home() : this.close()) }, h('i')); this.ban = h('div.ph-ban');
    this.screen = h('div.ph-screen', this.wall, this.homeEl, this.appEl, this.status, this.ban, this.dot); this.dev = h('div.ph', { role: 'dialog', 'aria-label': 'Phone' }, h('span.ph-cam'), this.screen); this.el = h('div.phw', h('div.ph-out', { onclick: () => this.close() }), this.dev);
  }
  get s() { const s = this.ui.g.s || (this.ui.g.s = {}); return s.phone || (s.phone = { unread: 0, threads: {}, photos: [] }); }
  app(d) { this.defs.set(d.id, { order: 60 + this.defs.size, icon: d.id, ...this.defs.get(d.id), ...d }); if (this.isOpen && !this.cur) this.drawHome(); return () => this.defs.delete(d.id); }
  badge(d) { try { return typeof d.badge === 'function' ? d.badge(this.ui.g) : d.badge || 0; } catch { return 0; } }
  unread() { let n = 0; for (const d of this.defs.values()) n += +this.badge(d) || 0; return n; }

  // ---------------------------------------------------------------- size
  // On a computer it is a phone held in the corner of the picture; on a real phone it is the whole screen.
  fit() {
    const w = innerWidth, H = innerHeight, tall = H > w, full = tall ? w < 640 : H < 470, S = this.dev.style; this.full = full; this.dev.classList.toggle('full', full); this.dev.classList.toggle('land', full && !tall); const wide = this.isWide && !full, k = this.ui.settings.get('size');
    if (full) { S.width = '100vw'; S.height = '100%'; S.fontSize = (tall ? clamp(w / 24.2, 13, 20) : clamp(H / 25, 12.5, 16)) + 'px'; } else { const hh = Math.min(H * 0.945, w * 1.5), f = hh / 47; S.fontSize = f + 'px'; S.height = hh + 'px'; S.width = wide ? Math.min(w * 0.93, hh * 1.72) + 'px' : 23.3 * f + 'px'; }
    this.dev.classList.toggle('wide', wide || (full && !tall)); this.screen.style.fontSize = k === 1 ? '' : k + 'em';
  }
  resize() { if (this.isOpen) { this.fit(); this.cur && this.cur.def.resize && this.cur.def.resize(this.cur.ctx); } }
  wide(on) { this.isWide = !!on; this.fit(); if (this.cur && this.cur.def.resize) { const t0 = performance.now(), c = this.cur, f = () => { if (this.cur !== c) return; c.def.resize(c.ctx); if (performance.now() - t0 < 520) requestAnimationFrame(f); }; f(); } }

  // ---------------------------------------------------------------- in and out
  async open(id, arg) {
    if (this.isOpen) { if (id) this.launch(id, arg); return; } this.isOpen = true; this.isWide = false; const ui = this.ui; this.free = ui.hold('menu'); this.fit(); this.night(); this.paper(); this.drawHome(); this.el.classList.remove('away'); ui.at.stage.append(this.el); ui.sfx('phone_up');
    this.off = ui.layers.push({ el: this.dev, first: id ? undefined : '.hm-grid button', back: () => this.back(), key: (e, typing) => this.key(e, typing) }); this.tick(1);
    play(this.dev, this.full ? [{ opacity: 0, transform: 'translateY(8%)' }, { opacity: 1, transform: 'none' }] : [{ transform: 'translate(3%,104%) rotate(7deg)' }, { transform: 'none' }], { ms: 460 }); if (id) this.launch(id, arg, true); else this.homeIn();
  }
  close() { if (!this.isOpen) return; this.isOpen = false; this.quit(); this.off && this.off(); this.free && this.free(); this.off = this.free = null; this.ui.sfx('phone_down'); const e = this.el; e.classList.add('away'); play(this.dev, this.full ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(8%)' }] : [{ transform: 'none' }, { transform: 'translate(3%,106%) rotate(5deg)' }], { ms: 300, ease: 'in' }).then(() => { if (!this.isOpen) { e.remove(); fill(this.appEl); } }); }
  toggle(id) { this.isOpen ? this.close() : this.open(id); }
  key(e, typing) { if (typing) return false; const c = this.cur; if (c && c.def.key && c.def.key(e, c.ctx)) return true; if (e.code === 'KeyP') { this.close(); return true; } if (!c && e.code === 'KeyM') { this.launch('map'); return true; } const top = this.stack[this.stack.length - 1]; if (top && /^Page(Up|Down)$/.test(e.code)) { top.body.scrollBy({ top: e.code === 'PageDown' ? 300 : -300, behavior: 'smooth' }); return true; } return false; }
  back() { if (this.stack.length > 1) return this.pop(); if (this.cur) return this.home(); this.close(); }

  // ---------------------------------------------------------------- home
  drawHome() {
    const g = this.ui.g, c = g.clock || { t: 0, day: 0, h: 7 }, D = dateOf(c.day), B = banglaDate(c.day), o = this.ui.hud.goal; this.hc = h('b.num', hm(c.t));
    const L = [...this.defs.values()].filter((d) => !d.hidden).sort((a, b) => a.order - b.order);
    fill(this.homeEl, h('div.hm-clock', h('i.w'), this.hc, h('div', h('span', { lang: 'bn' }, D.bn), h('small', h('span', { lang: 'bn' }, B.bn), ' · ' + D.en + ' ' + D.d + ' ' + D.short.slice(-3)))),
      o && h('button.hm-next', { onclick: () => (o.p ? this.launch('map', { to: o }) : null) }, h('small', 'Now'), h('b', o.text), o.sub && h('span', o.sub)),
      h('div.hm-grid', L.map((d) => { const n = this.badge(d); return h('button', { onclick: () => this.launch(d.id), 'aria-label': d.name + (n ? ', ' + n + ' new' : '') }, h('span.ic', appIcon(d.icon, { date: D.d }), n ? h('i.bd.num', String(n)) : null), h('span.nm', d.name)); })));
    this.homeEl.classList.toggle('waits', this.unread() > 0);
  }
  homeIn() { if (still()) return; const q = this.homeEl.querySelectorAll('.hm-grid button'); q.forEach((b, i) => enter(b, { y: 18, ms: 360, delay: 90 + (i % 4) * 26 + Math.floor(i / 4) * 40 })); }
  home() { this.ui.sfx('back', 0.7); if (this.isWide) { this.isWide = false; this.fit(); } this.quit(); this.drawHome(); this.homeEl.inert = false; const old = this.appEl.firstChild; play(this.homeEl, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { ms: 260 }); this.appEl.classList.remove('on'); setTimeout(() => { if (!this.cur && old) fill(this.appEl); }, 260); const f = this.homeEl.querySelector('.hm-grid button'); f && f.focus({ preventScroll: true }); }
  paper() { const g = this.ui.g, H = g.clock ? g.clock.h : 7, k = Math.floor(H * 2); if (this.wk === k) return; this.wk = k; let W = null; try { W = g.sim && g.sim.weather && g.sim.weather(g.clock.t); } catch { W = null; } const c = this.wall; c.width = 420; c.height = 860; paint(c, { hour: H, kind: 'bridge', seed: 5, cloud: W ? clamp(W.cloud * 0.9, 0.15, 0.95) : 0.45, rain: W ? W.rain : 0, horizon: 0.86, wires: false }); }
  night() { const H = this.ui.g.clock ? this.ui.g.clock.h : 12; this.dev.classList.toggle('night', H >= 18.75 || H < 5.4); }

  // ---------------------------------------------------------------- apps and their pages
  quit() { const c = this.cur; if (!c) return; this.cur = null; this.stack = []; try { c.def.unmount && c.def.unmount(c.ctx); } catch (e) { console.warn('phone app', c.def.id, e); } for (const f of c.offs) try { f(); } catch { /* gone */ } }
  launch(id, arg, now) {
    const d = this.defs.get(id); if (!d) { console.warn('no phone app', id); return; } if (d.run) { d.run(this, arg); return; } this.quit(); fill(this.appEl); if (!now) this.ui.sfx('tap'); const ui = this.ui, me = this, ctx = { ui, g: ui.g, phone: this, arg, page: (o) => me.push(o), back: () => me.back(), home: () => me.home(), close: () => me.close(), wide: (v) => me.wide(v), every: (f) => c.every.push(f), on: (ev, f) => { const o = ui.g.on && ui.g.on(ev, f); if (o) c.offs.push(o); } }; const c = (this.cur = { def: d, ctx, offs: [], every: [], t: 0 });
    this.homeEl.inert = true; this.appEl.classList.add('on'); if (!now && !still()) play(this.appEl, [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { ms: 260, fill: 'none' });
    try { if (d.own) d.mount(this.appEl, ctx); else { const p = this.push({ title: d.name, bn: d.bn, root: true, cls: 'app-' + d.id }); ctx.root = p; d.mount(p.body, ctx); } } catch (e) { console.error('phone app', id, e); fill(this.appEl, h('p', { style: { padding: '5em 1.6em' } }, 'This does not open just now.')); } this.focusTop();
  }
  // a page slides over the last one; body may be a node, a list of nodes or a function that fills it
  push({ title, bn, sub, body, cls, actions, foot, root }) {
    const b = h('div.pg-body.scroll'), hd = h('header.pg-head', h('button.bk', { 'aria-label': 'Back', onclick: () => this.back() }, icon('back')), h('div.tt', h('h2', title, bn && h('span', { lang: 'bn' }, bn)), sub && h('small', sub)), (actions || []).map((a) => h('button.ac', { 'aria-label': a.label, title: a.label, onclick: a.fn }, a.node || icon(a.icon)))), el = h('section.pg', { class: cls || '' }, hd, b, foot && h('footer.pg-foot', foot)); const p = { el, body: b, head: hd, title: (t, n, s) => { fill(hd.querySelector('.tt'), h('h2', t, n && h('span', { lang: 'bn' }, n)), s && h('small', s)); } };
    if (body) typeof body === 'function' ? body(b, p) : fill(b, body); const under = this.stack[this.stack.length - 1]; this.stack.push(p); this.appEl.append(el); if (under) { under.el.inert = true; this.ui.sfx('tab', 0.6); play(el, [{ transform: 'translateX(100%)' }, { transform: 'none' }], { ms: 300, fill: 'none' }); play(under.el, [{ transform: 'none' }, { transform: 'translateX(-24%)' }], { ms: 300 }); if (!root) setTimeout(() => this.focusTop(), 30); } return p;
  }
  pop() { const p = this.stack.pop(), u = this.stack[this.stack.length - 1]; if (!p) return; this.ui.sfx('back', 0.6); p.gone && p.gone(); p.el.inert = true; play(p.el, [{ transform: 'none' }, { transform: 'translateX(100%)' }], { ms: 240, ease: 'soft' }).then(() => p.el.remove()); if (u) { u.el.inert = false; play(u.el, [{ transform: 'translateX(-24%)' }, { transform: 'none' }], { ms: 240, ease: 'soft' }); u.again && u.again(); if (u.was && u.was.isConnected) u.was.focus({ preventScroll: true }); else this.focusTop(); } }
  focusTop() { const p = this.stack[this.stack.length - 1]; if (!p) return; const u = this.stack[this.stack.length - 2]; if (u) u.was = u.el.contains(document.activeElement) ? document.activeElement : u.was; const f = p.body.querySelector('button:not([disabled]),input,[tabindex="0"]') || p.head.querySelector('button'); if (f && !/^(INPUT|TEXTAREA)$/.test(f.tagName)) f.focus({ preventScroll: true }); else p.head.querySelector('button').focus({ preventScroll: true }); }

  // ---------------------------------------------------------------- while it is out
  // a slip from the top: { face, icon, title, text, fn }
  banner({ face, icon: ic, title, text, fn }) { const b = h('button', { onclick: () => { b.remove(); fn && fn(); } }, face ? h('span.fc', face) : icon(ic || 'bell'), h('span', h('b', title), h('small', text))); fill(this.ban, b); enter(b, { y: -40, ms: 360 }); sleep(4200).then(async () => { if (b.isConnected) { await play(b, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-1.4em)' }], { ms: 260 }); b.remove(); } }); }
  ping(d) { const c = this.cur; if (c && c.def.ping && c.def.ping(d, c.ctx)) return; const T = this.s.threads[d.from], f = this.ui.portrait(d.from, 'calm', { w: 110, h: 132 }); this.banner({ face: f, icon: 'msg', title: (T && T.name) || d.from, text: d.text, fn: () => this.launch('messages', { thread: d.from }) }); if (!c) this.drawHome(); }
  tick(dt) {
    this.t += dt; if (this.t > 0.25) { this.t = 0; const c = this.ui.g.clock, s = hm(c ? c.t : 0); if (this.clk.textContent !== s) { this.clk.textContent = s; if (this.hc) this.hc.textContent = s; this.night(); } const H = c ? c.h : 12, home = this.ui.g.s && this.ui.g.s.in, b = home && H < 7 ? 1 : clamp(1 - ((H + 24 - 6.5) % 24) / 22, 0.08, 1); this.bat.firstChild.style.width = b * 100 + '%'; this.bat.classList.toggle('low', b < 0.18); const under = !!this.ui.g.under; this.sig.classList.toggle('weak', under); }
    const c = this.cur; if (c) { c.def.tick && c.def.tick(dt, c.ctx); c.t += dt; if (c.t > 1) { c.t = 0; for (const f of c.every) try { f(); } catch (e) { console.warn(e); } } }
  }
  update(dt) { if (this.isOpen) this.tick(dt); }
}
