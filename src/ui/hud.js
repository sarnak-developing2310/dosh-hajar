// The quiet layer over the world: hour, purse, needs, street name, objective, interaction label, slips, cards, passing speech.
import { h, node, play, enter, leave, clamp, group, inr, hm, dateOf, still, dist, sleep, wire, frame } from './dom.js';
import { icon } from './icons.js';

const NEED = {
  hunger: { d: 'M7 13h14a7 7 0 0 1-14 0zM11 9.5c-1.2-1.4 1.2-2 0-3.6M16 9.5c-1.2-1.4 1.2-2 0-3.6M10 21h8', low: 'Getting hungry', bad: 'Very hungry' },
  energy: { d: 'M18.5 16.5A7 7 0 0 1 11.6 7.4a7 7 0 1 0 6.9 9.1zM17 7h3.5L17 11h3.5', low: 'Tired', bad: 'Worn out' },
  mood: { d: 'M14 6.5l5.5 6L14 21l-5.5-8.5zM14 6.5V21M8.5 12.5h11M14 21c-1 1.5 1.5 1.5 .5 3', low: 'A little low', bad: 'Low and lonely' },
  clean: { d: 'M14 6c3.5 4.5 5 6.8 5 9.2a5 5 0 0 1-10 0C9 12.8 10.5 10.5 14 6zM11.8 15.5a2.3 2.3 0 0 0 2 2.3', low: 'Could use a wash', bad: 'In need of a bath' },
};
export class Hud {
  constructor(ui) {
    this.ui = ui; const root = ui.at.hud; this.el = h('div.hud.off', { 'aria-hidden': 'true' }); root.append(this.el);
    this.arc = node(`<svg viewBox="0 0 40 24" fill="none"><path d="M3 21A17 17 0 0 1 37 21" stroke="currentColor" stroke-width="1.3" opacity=".62" stroke-dasharray="1.5 2.6" stroke-linecap="round"/><path d="M0 21H40" stroke="currentColor" stroke-width="1.1" opacity=".7"/><g class="orb"><circle r="4.3" fill="#FFC24A"/><path d="M-1.5 -3.8A4.2 4.2 0 1 0 3.7 1.9 4.6 4.6 0 0 1 -1.5 -3.8Z" fill="#F3F1E2" opacity="0"/></g></svg>`); this.orb = this.arc.querySelector('.orb');
    this.clockB = h('b.num', '--:--'); this.dayBn = h('span', { lang: 'bn' }); this.dayEn = h('span'); this.time = h('div.h-time', h('div.wire'), this.arc, this.clockB, h('div.d', this.dayBn, this.dayEn));
    this.odo = new Odometer(); this.bank = h('div.bankline.num'); this.deltas = h('div.h-deltas'); this.needs = h('div.h-needs'); this.purse = h('div.h-purse', h('div.wire'), this.odo.el, this.bank, this.deltas, this.needs);
    this.obj = h('div.h-obj', { hidden: true }); this.street = h('div.h-street'); this.el.append(this.time, this.purse, this.obj, this.street);
    this.marks = ui.at.marks; this.mark = h('div.h-mark', { hidden: true }, node('<svg class="arr" viewBox="0 0 40 40"><path d="M36 20l-6-5v10z" fill="#FBF6EA"/></svg>'), h('i'), h('span.num')); this.promptEl = h('div.h-prompt', { hidden: true }); this.marks.append(this.mark, this.promptEl); this.bubs = new Set(); this.nEl = {}; this.nShow = {}; this.last = {};
  }
  show(on) { this.on = on; this.el.classList.toggle('off', !on); }
  // Projects a world point; x and y in page pixels, z = metres ahead of the camera (negative when behind).
  project(p, o = {}) {
    const C = this.ui.g.cam; if (!C || !C.p || !C.f) return null; const dx = p[0] - C.p[0], dy = p[1] - C.p[1], dz = p[2] - C.p[2], W = innerWidth, H = innerHeight; const f = C.f, r = C.r, u = C.u || [0, 1, 0]; const z = dx * f[0] + dy * f[1] + dz * f[2], a = dx * r[0] + dy * r[1] + dz * r[2], b = dx * u[0] + dy * u[1] + dz * u[2];
    const ty = Math.tan(((C.fov || 60) * Math.PI) / 360), tx = (ty * W) / H, k = Math.max(Math.abs(z), 1e-3); o.x = W / 2 + ((a / (k * tx)) * W) / 2; o.y = H / 2 - ((b / (k * ty)) * H) / 2; o.z = z; o.d = Math.hypot(dx, dy, dz); return o;
  }
  update(dt) {
    const g = this.ui.g, s = g.s, c = g.clock, L = this.last; this.tick = (this.tick || 0) + dt; if (!s || !c) return;
    const show = this.ui.hudOn(); if (show !== this.on) this.show(show);
    const t = hm(c.t || 0); if (t !== L.t) { L.t = t; this.clockB.textContent = t; const hr = ((c.t || 0) / 3600) % 24, day = hr > 5.4 && hr < 17.7, q = day ? (hr - 5.4) / 12.3 : ((hr - 17.7 + 24) % 24) / 11.7, A = Math.PI * (1 - clamp(q, 0, 1)); this.orb.setAttribute('transform', `translate(${(20 + 17 * Math.cos(A)).toFixed(1)},${(21 - 17 * Math.sin(A)).toFixed(1)})`); this.orb.children[0].setAttribute('opacity', day ? 1 : 0); this.orb.children[1].setAttribute('opacity', day ? 0 : 1); }
    const d = Math.floor((c.t || 0) / 86400); if (d !== L.d) { L.d = d; const q = dateOf(d); this.dayBn.textContent = q.bn; this.dayEn.textContent = q.short.slice(4); } const lp = !!c.lapse; if (lp !== L.lp) { L.lp = lp; this.time.classList.toggle('fast', lp); }
    if (s.cash !== L.cash) { L.cash === undefined ? this.odo.set(s.cash) : this.odo.to(s.cash); L.cash = s.cash; } if (s.bank !== L.bank) { L.bank = s.bank; this.bank.textContent = s.bank ? 'UPI ' + inr(s.bank) : ''; } this.odo.update(dt, this.ui);
    this.needTick(dt, s); this.markTick(); this.promptTick(); if (this.bubs.size) this.bubbles();
  }
  // Needs stay hidden until one is low, jumps, or the player asks.
  needTick(dt, s) {
    for (const k in NEED) { const v = s[k]; if (v === undefined) continue; const o = this.nShow[k] || (this.nShow[k] = { v, hold: 0 }); if (Math.abs(v - o.v) >= 6) { o.hold = 4.5; } o.v += (v - o.v) * Math.min(1, dt * 0.6); o.hold = Math.max(0, o.hold - dt); const want = v < 38 || o.hold > 0 || this.ui.peek; let e = this.nEl[k];
      if (want && !e) { e = this.nEl[k] = h('div.need', h('span'), node(`<svg viewBox="0 0 28 28"><circle class="ring" cx="14" cy="14" r="13"/><g class="g"><path transform="translate(2.5 2.3) scale(.82)" d="${NEED[k].d}"/></g><circle class="arc" cx="14" cy="14" r="12.4" stroke-dasharray="77.9" transform="rotate(-90 14 14)"/></svg>`)); this.needs.append(e); enter(e, { x: 12, y: 0 }); e.v = -1; }
      if (!want && e) { delete this.nEl[k]; leave(e, { x: 12, y: 0, ms: 420 }); e = null; } if (e && Math.round(v) !== e.v) { e.v = Math.round(v); e.querySelector('.arc').style.strokeDashoffset = 77.9 * (1 - clamp(v, 0, 100) / 100); e.classList.toggle('low', v < 38); e.classList.toggle('bad', v < 16); e.firstChild.textContent = v < 16 ? NEED[k].bad : v < 38 ? NEED[k].low : ''; } }
  }
  money(delta, why) { if (!delta) return; const e = h('div.h-delta.num', { class: delta > 0 ? 'up' : 'down' }, inr(delta, true), why && h('span', why)); const D = this.deltas, fit = () => { const L = [...D.children].filter((c) => !c.gone); L.forEach((c, i) => (c.style.top = 0.18 + i * 1.34 + 'rem')); D.style.height = L.length ? 0.3 + L.length * 1.34 + 'rem' : 0; }; D.prepend(e); [...D.children].slice(3).forEach((c) => c.remove()); fit(); enter(e, { y: -8 }); sleep(3000).then(async () => { e.gone = true; await leave(e, { y: 0, ms: 500 }); fit(); }); }
  async streetName({ name, bn, kind }) {
    if (!name || name === this.last.street) return; this.last.street = name; const tok = (this.stTok = {}); for (const c of [...this.street.children]) leave(c, { y: 0, ms: 300 }); await sleep(this.street.children.length ? 260 : 0); if (tok !== this.stTok) return;
    const head = h('span', bn ? { lang: 'bn' } : {}, bn || name); if (!bn) head.style.cssText = 'display:block;width:max-content;font:400 1.75rem/1.3 var(--serif)'; const e = h('div', head, bn && h('span.en', name)); this.street.append(e); if (bn) { const l = wire(head, '3rem', '5.5rem'); play(l, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { ms: 900, ease: 'soft' }); }
    [...e.querySelectorAll('span')].forEach((q, i) => play(q, [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(-20% -5% -20% 0)' }], { ms: 800, delay: 160 + i * 160, ease: 'soft' }));
    await sleep(4800); if (tok === this.stTok) leave(e, { y: 0, ms: 900 });
  }
  objective(o) { this.goal = o; if (!o || !o.text) { this.obj.hidden = true; this.mark.hidden = true; this.last.obj = null; return; } if (this.last.obj === o.text + (o.sub || '')) return; this.last.obj = o.text + (o.sub || ''); this.obj.hidden = false; this.obj.classList.remove('rest'); this.obj.replaceChildren(h('span.dot'), h('div', h('b', o.text), o.sub && h('small', o.sub))); enter(this.obj, { x: -18, y: 0, ms: 600 }); clearTimeout(this.objT); this.objT = setTimeout(() => this.obj.classList.add('rest'), 6000); }
  markTick() {
    const o = this.goal, m = this.mark; if (!o || !o.p || !this.on) { if (!m.hidden) m.hidden = true; return; } const q = this.project([o.p[0], (o.p[1] || 0) + (o.lift ?? 2.4), o.p[2]], this._q || (this._q = {})); if (!q) return; const W = innerWidth, H = innerHeight, near = q.d < (o.near ?? 5); if (near !== m.near) { m.near = near; m.style.opacity = near ? 0 : 1; m.style.transition = 'opacity .5s'; } if (m.hidden) m.hidden = false;
    const px = parseFloat(getComputedStyle(document.documentElement).fontSize), mx = px * 3.2, my = px * 5; let x = q.x, y = q.y, edge = false; if (q.z < 0.3 || x < mx || x > W - mx || y < my || y > H - my) { edge = true; let ax = x - W / 2, ay = y - H / 2; if (q.z < 0.3) { ay = Math.abs(ay) + H * 0.15; } const k = Math.min((W / 2 - mx) / Math.max(1, Math.abs(ax)), (H / 2 - my) / Math.max(1, Math.abs(ay))); x = W / 2 + ax * k; y = H / 2 + ay * k; m.firstChild.style.transform = `rotate(${Math.atan2(ay, ax)}rad)`; } m.classList.toggle('edge', edge); m.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; const lab = m.lastChild, right = x > W - px * 8; if (right !== m.right) { m.right = right; lab.style.left = right ? 'auto' : ''; lab.style.right = right ? '.9rem' : ''; }
    const P = this.ui.g.player, dd = P && P.p ? Math.hypot(P.p[0] - o.p[0], P.p[2] - o.p[2]) : q.d, t = dist(dd); if (t !== this.last.md) { this.last.md = t; lab.textContent = t; }
  }
  // The hub hands over the best thing in reach; it can also be read from g.spots.
  prompt(s) { this.given = true; this.spot = s || null; }
  promptTick() {
    const g = this.ui.g; let s = this.given ? this.spot : g.spots && (typeof g.spots.best === 'function' ? null : g.spots.best || g.spots.current); if (!this.on || this.ui.layers.top?.modal) s = null; if (s && s.when && !s.when(g)) s = null; /* gone since the last look, so its words may be gone too */ const e = this.promptEl; const kv = (v) => (typeof v === 'function' ? v() : v); const key = s ? [s.id, kv(s.label), kv(s.sub)].join('|') : '';
    if (key !== this.last.pk) { this.last.pk = key; if (!s) e.hidden = true; else { const val = (v) => (typeof v === 'function' ? v() : v); e.replaceChildren(h('div.ringd'), node('<svg class="thread" viewBox="0 0 34 30" preserveAspectRatio="none" fill="none"><path pathLength="1" d="M0 30L24 0H34" stroke="#FBF6EA" stroke-width="1.7" vector-effect="non-scaling-stroke"/></svg>'), h('button.tag', { tabindex: -1, onclick: () => this.ui.use(s) }, h('span.key', s.key || 'E'), h('span.t', val(s.label), s.bn && h('span', { lang: 'bn' }, val(s.bn))), h('span.s', val(s.sub) || ''))); e.hidden = false; e.low = undefined; play(e.querySelector('.tag'), [{ clipPath: 'inset(-10% 100% -30% 0)', opacity: 0.2 }, { clipPath: 'inset(-10% -6% -30% -4%)', opacity: 1 }], { ms: 260 }); play(e.querySelector('.ringd'), [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ms: 260 }); } }
    if (!s) return; const p = s.p && this.project(s.p, this._pq || (this._pq = {})), W = innerWidth, H = innerHeight, px = this.ui.rem; const low = !p || p.z < 0.2 || p.x < W * 0.06 || p.x > W * 0.94 || p.y < H * 0.12 || p.y > H * 0.86; if (low !== e.low) { e.low = low; e.classList.toggle('low', low); if (low) e.style.transform = ''; } if (!low) { const l = p.x > W - px * 20; if (l !== e.lf) { e.lf = l; e.classList.toggle('left', l); } e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; }
  }
  // Speech of people passing by. who: actor {p, h} or a point.
  bubble(who, text, { bn, ms, lift = 2.05, keep } = {}) {
    if (this.bubs.size > 5) { const o = this.bubs.values().next().value; this.drop(o); } const e = h('div.bub', h('div', bn && h('span', { lang: 'bn' }, bn), text && h('span.en', text))); const b = { e, who, lift: who && who.h ? who.h + 0.32 : lift }; this.marks.append(e); this.bubs.add(b); b.w = e.firstChild.offsetWidth; b.t = e.firstChild.offsetHeight; this.bubbles(); play(e.firstChild, [{ opacity: 0, transform: 'translate(-50%, 6px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { ms: 240 }); const hold = ms || clamp(1400 + ((text || '').length + (bn || '').length * 0.6) * 46, 1900, 6500); const done = keep ? null : sleep(hold).then(() => this.drop(b)); return { done, close: () => this.drop(b), hide: (v) => (b.off = v) };
  }
  drop(b) { if (!this.bubs.delete(b)) return; play(b.e, [{ opacity: 1 }, { opacity: 0 }], { ms: 260 }).then(() => b.e.remove()); }
  place(b) { const w = b.who, p = Array.isArray(w) ? w : w && (w.head || w.p); if (!p) return; const q = this.project([p[0], p[1] + (Array.isArray(w) ? 0 : b.lift), p[2]], b.q || (b.q = {})); if (!q) return; b.on = q.z > 0.4 && q.d < 34 && !b.off; b.k = clamp(9 / q.d, 0.8, 1.1); const m = (b.w * b.k) / 2 + 8; b.x = clamp(q.x, m, Math.max(m, innerWidth - m)); b.y = Math.max(this.ui.rem + b.t * b.k, q.y); }
  // the nearest speaker keeps his place; whoever would cover him moves up
  bubbles() { const L = [...this.bubs]; for (const b of L) this.place(b); L.sort((a, b) => ((a.q && a.q.d) || 0) - ((b.q && b.q.d) || 0)); L.forEach((b, i) => { if (b.on) for (const o of L.slice(0, i)) if (o.on && Math.abs(o.x - b.x) < (o.w * o.k + b.w * b.k) / 2 && b.y > o.y - o.t * o.k - 6 && o.y > b.y - b.t * b.k - 6) b.y = o.y - o.t * o.k - 8; if (b.on !== b.vis) { b.vis = b.on; b.e.style.visibility = b.on ? '' : 'hidden'; } if (b.on) b.e.style.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px) scale(${b.k.toFixed(3)})`; }); }

  toast(text, { sub, icon: ic, kind, ms, title, bn } = {}) { const e = h('div.toast', { class: (kind || '') + (title ? ' msg' : ''), role: 'status' }, ic && h('span.ico', icon(ic)), h('div', title && h('small.who', bn && h('span', { lang: 'bn' }, bn), title), h('b', text), !title && bn && h('span.tb', { lang: 'bn' }, bn), sub && h('small', sub))); const box = this.ui.at.toasts; box.append(e); while (box.children.length > 4) box.firstChild.remove(); enter(e, { x: 40, y: 0, ms: 420 }); sleep(ms || clamp(2400 + (text.length + (sub || '').length) * 42, 3000, 7500)).then(() => leave(e, { x: 30, y: 0, ms: 380 })); return e; }

  // Place cards sit low on the left; long cards (chapters) take the whole frame. The wire runs through the title first, then the words hang from it.
  async card(title, { bn, sub, long, n, ms } = {}) {
    const box = this.ui.at.cards; for (const c of [...box.children]) leave(c, { y: 0, ms: 200 }); this.ui.sfx('card', long ? 0.9 : 0.5); const head = h('span.b', bn ? { lang: 'bn' } : {}, bn || title), W = [head, bn && h('span.e', title), sub && h('span.s', sub)].filter(Boolean);
    const e = h(long ? 'div.chapter' : 'div.pcard', { role: 'status' }, long && n !== undefined && h('span.n', typeof n === 'number' ? 'Chapter ' + n : n), W); box.append(e); await frame(); const L = bn ? wire(head, long ? '100vw' : '40vw', long ? '100vw' : '14vw') : null; const t0 = long ? 700 : 300;
    if (long) play(e, [{ opacity: 0 }, { opacity: 1 }], { ms: 900, ease: 'soft' }); if (L) play(L, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { ms: long ? 1700 : 1100, ease: 'soft' }); W.forEach((q, i) => play(q, i ? [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, clipPath: 'inset(20% -10% 78% -10%)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, clipPath: 'inset(-10% -10% -40% -10%)' }], { ms: long ? 1300 : 850, delay: t0 + i * (long ? 480 : 240), ease: 'soft' }));
    // a chapter card holds the film up, so a click or E may send it away once it can be read
    const born = performance.now(); let quick = false; const wait = sleep(ms || (long ? 5600 : 4200)); if (long) { const early = new Promise((ok) => (this.hurry = () => { if (performance.now() - born < 900) return false; quick = true; this.hurry = null; ok(); return true; })); await Promise.race([wait, early]); this.hurry = null; } else await wait;
    await play(e, [{ opacity: 1 }, { opacity: 0 }], { ms: quick ? 380 : long ? 1200 : 800, ease: 'soft' }); e.remove();
  }
}

// A counter with drums: the last drum turns smoothly and carries the next one over between 9 and 0, like the meter in a taxi.
export class Odometer {
  constructor({ cur = '₹' } = {}) { this.el = h('span.odo'); this.cur = cur; this.v = 0; this.goal = 0; this.w = []; this.build(1); }
  build(n) { this.n = n; this.w = []; const K = [this.cur && h('i.cur', this.cur)]; for (let i = n - 1; i >= 0; i--) { const s = h('span', Array.from({ length: 11 }, (_, k) => h('em', String(k % 10)))); this.w[i] = s; K.push(h('span.w', s)); if (i && (i === 3 || (i > 3 && (i - 3) % 2 === 0))) K.push(h('i.com', ',')); } this.el.replaceChildren(...K.filter(Boolean)); }
  set(v) { this.v = this.goal = this.from = Math.max(0, v || 0); this.k = 1; this.draw(); }
  to(v) { this.from = this.v; this.goal = Math.max(0, v || 0); this.k = 0; const d = Math.abs(this.goal - this.from); this.dur = still() ? 0.01 : clamp(0.55 + Math.log10(1 + d) * 0.38, 0.6, 2.1); }
  update(dt, ui) { if (this.k === undefined || this.k >= 1) return; const a = Math.floor(this.v); this.k = Math.min(1, this.k + dt / this.dur); const e = 1 - Math.pow(1 - this.k, 3); this.v = this.k >= 1 ? this.goal : this.from + (this.goal - this.from) * e; this.draw(); if (ui && Math.floor(this.v) !== a) { this.click = (this.click || 0) - 1; if (this.click <= 0) { ui.sfx('counter', 0.35); this.click = 3; } } }
  draw() { const n = Math.max(1, String(Math.floor(this.v + 1e-6)).length); if (n !== this.n) this.build(n); let v = this.v, carry = v % 1; for (let i = 0; i < n; i++) { const p = Math.floor(this.v / Math.pow(10, i) + 1e-9) % 10; const pos = p + carry; this.w[i].style.transform = `translateY(${(-pos * 1.16).toFixed(3)}em)`; carry = p === 9 ? carry : 0; } this.el.setAttribute('aria-label', '₹' + group(this.goal)); }
}
