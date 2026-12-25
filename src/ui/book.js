// The notebook on the screen: a red cloth ledger, open at two facing pages. Everything on them is written with hand.js:
// Thakuma's numbers and places in black, Titir's blue pencil, Arko's graphite, and a small drawing where something was found.
//   await openBook(ui, { n })      n = the entry to open at; without it, the newest one
import { h, fill, play, enter, leave, still, group } from './dom.js';
import { Ink, wrap } from './hand.js';
import { sketch, hasSketch } from './sketch.js';
import { icon } from './icons.js';
import { leaf, flow, sheetCanvas, HANDPX } from './leaf.js';

const W = 440, H = 604, P = 24, TOP = 54, X = 62, R = 20, ROWS = 21, MW = W - X - R, SK = 96;
const RULES = [{ who: 'K', text: '10,000' }, { who: 'K', text: 'Kolkata. Things that cost nothing.' }];
const seen = new Set(); let first = true; // finds already looked at, so that a new one is written while you watch

// one entry -> its lines and how many ruled rows it needs
function entry(b) {
  const hand = b.who === 'both' ? 'T' : b.who || 'A', pic = !!b.text && !b.pending && hasSketch(b.n), w = pic ? MW - SK - 12 : b.pending ? MW - 30 : MW;
  const hint = wrap('K', b.hint, HANDPX.K, MW), text = b.text ? wrap(hand, b.text, HANDPX[hand], w) : [], also = b.also ? wrap('A', b.also, HANDPX.A, w) : [], side = b.margin.map((m) => ({ who: m.who, L: wrap(m.who, m.text, HANDPX[m.who] * 0.94, MW - 28) }));
  const mid = Math.max(text.length + also.length, pic ? 3 : b.text ? 0 : 1); return { b, hand, pic, hint, text, also, side, mid, rows: hint.length + mid + side.reduce((a, s) => a + s.L.length, 0) + 1 };
}
function put(ink, g, e, y) {
  const { b } = e, num = String(b.n), nx = X - 12 - num.length * 9.5; ink.write('K', num, nx, y, HANDPX.K * 1.06); for (const t of e.hint) { ink.write('K', t, X, y, HANDPX.K); y += P; }
  if (b.been) ink.line('A', [[12, y - P * e.hint.length + 11], [17, y - P * e.hint.length + 18, true], [31, y - P * e.hint.length - 2]], 17, { heavy: 1.7 });
  // what is only on the back of a ticket so far: the ticket itself, tucked in
  if (b.pending) { const h0 = e.mid * P + 8; g.save(); g.translate(X + 4, y - P * 0.86); g.rotate(-0.012); g.shadowColor = 'rgba(40,34,80,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = '#F4D9A0'; g.fillRect(-6, 0, MW - 4, h0); g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(156,59,46,.55)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(MW - 26, 2); g.lineTo(MW - 26, h0 - 2); g.stroke(); g.setLineDash([]); g.restore(); }
  const y0 = y; for (const t of e.text) { ink.write(e.hand, t, X, y, HANDPX[e.hand]); y += P; } for (const t of e.also) { ink.write('A', t, X, y, HANDPX.A); y += P; }
  if (e.pic) sketch(ink, b.n, W - R - SK, y0 - P * 0.78, SK, b.who === 'A' ? 'A' : 'T'); y = y0 + e.mid * P;
  for (const s of e.side) for (const t of s.L) { ink.write(s.who, t, X + 28, y, HANDPX[s.who] * 0.94); y += P; }
}

class BookView {
  constructor(ui, o) {
    this.ui = ui; this.book = ui.g.story.book; this.cache = new Map(); const E = this.book.pages(); let rules = null; try { rules = ui.g.story.paper('book_cover'); } catch { /* the first words do */ }
    this.pages = [{ rules: (rules && rules.lines) || RULES }]; let L = [], n = 0; for (const b of E) { const e = entry(b); if (n + e.rows > ROWS + 1 && L.length) { this.pages.push({ L }); L = []; n = 0; } e.at = n; L.push(e); n += e.rows; } if (L.length) this.pages.push({ L }); if (this.pages.length % 2) this.pages.push({ L: [] });
    const done = E.filter((b) => b.been || b.who === 'A' || b.who === 'both'); this.fresh = new Set(done.filter((b) => !first && !seen.has(b.n)).map((b) => b.n)); first = false; for (const b of done) seen.add(b.n);
    const F = this.book.found, want = o.n || [...this.fresh].pop() || F[F.length - 1] || 1; this.i = Math.max(0, this.pages.findIndex((p) => p.L && p.L.some((e) => e.b.n === want))); this.count = [F.length, E.filter((b) => b.text).length];
  }
  open() {
    const ui = this.ui, turn = (d) => () => this.turn(d); this.L = h('div.bk-p.l', { onclick: turn(-1) }); this.R = h('div.bk-p.r', { onclick: turn(1) }); this.words = h('div.sr', { 'aria-live': 'polite' });
    this.prev = h('button.bk-go', { 'aria-label': 'Page before', onclick: turn(-1) }, icon('back')); this.next = h('button.bk-go', { 'aria-label': 'Next page', onclick: turn(1) }, icon('fwd'));
    this.where = h('span.num'); this.foot = h('div.bk-foot', this.prev, h('p', h('span', { lang: 'bn' }, 'দশ হাজার'), this.where), this.next); this.block = h('div.bk-block', this.L, this.R); this.cov = h('div.bk-cov', h('i.sp'), h('i.edge.a'), h('i.edge.b'), this.block);
    this.el = h('section.bk', { role: 'dialog', 'aria-label': 'The notebook' }, h('div.veil', { onclick: () => this.close() }), this.cov, this.foot, h('button.bk-x', { 'aria-label': 'Close the notebook', onclick: () => this.close() }, icon('x')), this.words);
    ui.at.stage.append(this.el); this.free = ui.hold('menu'); this.off = ui.layers.push({ el: this.el, first: this.next, back: () => this.close(), key: (e) => this.key(e) }); this.onSize = () => { this.fit(); this.show(); }; addEventListener('resize', this.onSize);
    ui.sfx('book_open'); this.fit(); this.show(true); play(this.el.firstChild, [{ opacity: 0 }, { opacity: 1 }], { ms: 320 }); enter(this.cov, { y: 40, s: 0.96, ms: 460 }); enter(this.foot, { y: 10, delay: 160 }); return new Promise((ok) => (this.ok = ok));
  }
  fit() { const w = innerWidth, hh = innerHeight; this.one = w < hh * 0.95; const s = Math.min((hh * 0.985 - this.ui.rem * 5.4) / H, (w * (this.one ? 0.9 : 0.93)) / (this.one ? W : W * 2)); this.s = s; this.cov.style.width = (this.one ? W : W * 2) * s + 'px'; this.cov.style.height = H * s + 'px'; this.el.classList.toggle('one', this.one); this.k = s * Math.min(2, devicePixelRatio || 1); this.cache.clear(); if (!this.one) this.i &= ~1; }
  // paints a page once; `write` leaves the new entries out and returns a function that writes them
  page(i, write) {
    const p = this.pages[i]; if (!p) return h('i'); if (!write && this.cache.has(i)) return this.cache.get(i); const [c, g] = sheetCanvas(W, H, this.k), late = []; leaf(g, W, H, { seed: i, rule: p.rules ? 0 : P, top: TOP, margin: p.rules ? 0 : X - 8, spine: i % 2 ? 1 : -1 });
    const ink = new Ink(i * 131 + 7); if (p.rules) { this.label(g); flow(ink, p.rules.slice(2), 40, 208, W - 84, { pitch: 25, gap: 4 }); } else for (const e of p.L) { const own = write && this.fresh.has(e.b.n) ? new Ink(e.b.n + 5) : ink; put(own, g, e, TOP + e.at * P); if (own !== ink) late.push(own); }
    ink.draw(g); if (late.length && !still()) this.write(g, late); else for (const q of late) q.draw(g); if (!write) { if (this.cache.size > 7) this.cache.delete(this.cache.keys().next().value); this.cache.set(i, c); } return c;
  }
  // the pasted label every school notebook has: her grandmother's title in black
  label(g) { g.save(); g.translate(W / 2, 98); g.rotate(-0.015); g.shadowColor = 'rgba(60,40,60,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; g.fillStyle = '#FFFDF4'; g.fillRect(-150, -56, 300, 122); g.shadowColor = 'transparent'; g.strokeStyle = '#B5382F'; g.lineWidth = 2; g.strokeRect(-143, -49, 286, 108); g.lineWidth = 0.8; g.strokeRect(-138, -44, 276, 98); g.fillStyle = '#1E1B26'; g.textAlign = 'center'; g.font = "400 38px 'Tiro Bangla',serif"; g.fillText('দশ হাজার', 0, 2); g.restore(); const k = new Ink(3); k.write('K', 'Kolkata. Things that cost nothing.', W / 2 - 112, 138, 14.5); k.draw(g); }
  write(g, L) { let q = 0, at = 0, base = 0; const t0 = performance.now() + 500; this.ui.sfx('penline', 0.7); const go = (t) => { if (!this.el || q >= L.length) return; const k = L[q], to = Math.max(0, (t - t0) * 1.5) - base; if (to > at) { k.draw(g, to, Math.max(0, at - 1)); at = to; } if (at >= k.len) { base += k.len; q++; at = 0; } requestAnimationFrame(go); }; requestAnimationFrame(go); }
  show(write) {
    if (this.one) { fill(this.L); fill(this.R, this.page(this.i, write)); } else { fill(this.L, this.page(this.i, write)); fill(this.R, this.page(this.i + 1, write)); } const last = this.pages.length - (this.one ? 1 : 2); this.prev.disabled = this.i <= 0; this.next.disabled = this.i >= last;
    this.where.textContent = `${this.count[0]} found, ${this.count[1]} written, ${group(10000 - this.count[1])} to go`; const a = this.cov.style, q = this.i / Math.max(1, last); a.setProperty('--a', (1 - q).toFixed(3)); a.setProperty('--q', q.toFixed(3));
    this.words.textContent = (this.one ? [this.i] : [this.i, this.i + 1]).flatMap((i) => (this.pages[i]?.L || []).map((e) => `${e.b.n}. ${e.b.hint} ${e.b.text}`)).join(' ');
  }
  async turn(d) {
    const st = this.one ? 1 : 2, to = this.i + d * st; if (this.busy || to < 0 || to >= this.pages.length) return; this.ui.sfx('page', 0.8, 0.94 + (to % 5) * 0.03); this.busy = true;
    if (still()) { this.i = to; this.show(); this.busy = false; return; }
    if (this.one) { const old = h('div.bk-p.r.over', this.page(this.i)); this.i = to; this.show(); this.block.append(old); await play(old, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d * 60}%) rotate(${-d * 4}deg)`, opacity: 0 }], { ms: 300, ease: 'soft' }); old.remove(); this.busy = false; return; }
    // a leaf with two sides swings about the spine; what lies under it is already the next spread
    const front = this.page(d > 0 ? this.i + 1 : this.i), back = this.page(d > 0 ? to : to + 1), under = this.page(d > 0 ? to + 1 : to), f = h('div.bk-flip' + (d > 0 ? '.fw' : '.bw'), h('div.f', front), h('div.b', back)); fill(d > 0 ? this.R : this.L, under); this.block.append(f); const a = d > 0 ? -180 : 180;
    f.querySelectorAll('.f,.b').forEach((e) => { const s = h('i.sh'); e.append(s); play(s, [{ opacity: 0 }, { opacity: 0.55, offset: 0.5 }, { opacity: 0 }], { ms: 560, ease: 'line' }); });
    await play(f, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${a * 0.5}deg) rotateX(1.5deg)`, offset: 0.48 }, { transform: `rotateY(${a}deg)` }], { ms: 560, ease: 'soft' }); this.i = to; if (this.el) this.show(); f.remove(); this.busy = false;
  }
  key(e) {
    if (/^(ArrowLeft|KeyA|PageUp)$/.test(e.code)) this.turn(-1); else if (/^(ArrowRight|KeyD|PageDown|Space|KeyE|Enter)$/.test(e.code)) { if (e.code === 'Enter' && document.activeElement?.matches('.bk-x')) this.close(); else if (!e.repeat && /^(KeyE|Enter|Space)$/.test(e.code) && !this.busy && this.i + (this.one ? 1 : 2) >= this.pages.length) this.close(); /* the last page: the same key puts it away */ else if (!e.repeat || e.code[0] === 'A') this.turn(1); } else if (e.code === 'Home' || e.code === 'End') { this.i = e.code === 'Home' ? 0 : (this.pages.length - 1) & (this.one ? ~0 : ~1); this.show(); } else if (/^(KeyN|KeyB)$/.test(e.code)) { if (!e.repeat) this.close(); } else return false; return true;
  }
  close() { const e = this.el; if (!e) return; this.el = null; removeEventListener('resize', this.onSize); this.ui.sfx('book_close'); this.off(); this.free(); this.cache.clear(); leave(e, { y: 26, ms: 240 }); this.ok(); }
}
let now = null;
export async function openBook(ui, o = {}) { if (now) return now; const v = new BookView(ui, o); try { return await (now = v.open()); } finally { now = null; } }
