// Conversation: a lower third hung from one fine line. Words arrive with a speaker's rhythm and rest at punctuation;
// answers hang above the line; everything said is kept for reading back.
//   await say(who, text, { bn, face, auto, quiet, phone })   who: character id, a plain name, or null for a thought / the narrator
//   await choose(prompt | null, [{ t, sub, cost, disabled }]) -> index
import { h, fill, play, enter, leave, clamp, inr, sleep, still, wire } from './dom.js';
import { icon } from './icons.js';
import { readSecs } from '../story/parse.js';

const REST = { ',': 0.15, ';': 0.2, ':': 0.22, '.': 0.32, '।': 0.32, '?': 0.34, '!': 0.3, '…': 0.45, '–': 0.2, '-': 0 };
const CPS = 32; // letters a second at normal speed: a little quicker than speech, slower than skimming

export class Talk {
  constructor(ui) {
    this.ui = ui; this.log = []; this.cur = null; this.turn = 0; this.clock = 0; this.words = []; this.i = 0; this.live = [];
    addEventListener('keyup', (e) => { if (/^(KeyE|Enter|Space)$/.test(e.code)) this.held = false; }); addEventListener('pointerup', () => (this.held = false)); addEventListener('blur', () => (this.held = false));
  }
  who(id) { if (!id || id === 'narrator') return null; const g = this.ui.g, c = g.story && g.story.cast && g.story.cast[id], own = NAMES[id]; if (c) return { id, name: c.name, bn: c.bn, look: typeof c.look === 'string' && c.look ? c.look : id, known: true }; if (own) return { id, name: own[0], bn: own[1], look: id, known: true }; return { id, name: String(id).replace(/^"|"$/g, ''), bn: '', look: null }; }

  // ---------------------------------------------------------------- the box
  build() {
    this.face = h('div.tk-face'); this.name = h('div.tk-name'); this.text = h('p.tk-t'); this.bn = h('p.tk-bn', { lang: 'bn' }); this.next = h('button.tk-next', { 'aria-label': 'Go on', onclick: (e) => { e.stopPropagation(); this.press(); this.held = false; } }, h('span.key', 'E'), h('i.fly')); this.lead = h('div.tk-line');
    this.tools = h('div.tk-tools', h('button', { tabindex: '-1', title: 'Said earlier (H)', onclick: (e) => { e.stopPropagation(); this.next.focus({ preventScroll: true }); this.history(); } }, icon('book2'), 'Earlier')); this.say_ = h('div.tk-say', { 'aria-live': 'polite' }, this.name, this.text, this.bn);
    const el = h('div.talk', h('div.tk-catch', { onpointerdown: () => this.press(), onmousedown: (e) => e.preventDefault() /* keeps the marked answer marked */ }), h('div.tk-shade'), this.lead, this.face, this.say_, this.next, this.tools); return el;
  }
  open() {
    clearTimeout(this.closing); if (this.el) return; this.el = this.build(); this.ui.at.talk.append(this.el); this.free = this.ui.hold('talk'); play(this.el.querySelector('.tk-shade'), [{ opacity: 0 }, { opacity: 1 }], { ms: 380 }); play(this.lead, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { ms: 620, ease: 'soft' });
    this.off = this.ui.layers.push({ el: this.el, first: this.next, key: (e) => this.key(e), back: () => this.ui.pause && this.ui.pause() });
  }
  // the box stays for a moment so that the next line does not make it blink
  later(ms = 170) { clearTimeout(this.closing); this.closing = setTimeout(() => this.close(), ms); }
  close() { const e = this.el; if (!e) return; this.el = null; this.cur = null; this.shownFor = null; this.words = []; this.live = []; this.off && this.off(); this.free && this.free(); this.off = this.free = null; e.style.pointerEvents = 'none'; e.firstChild.style.pointerEvents = 'none'; play(e, [{ opacity: 1 }, { opacity: 0 }], { ms: 240 }).then(() => e.remove()); }

  key(e) {
    if (/^(KeyE|Enter|Space)$/.test(e.code)) { if (this.picking) { if (e.repeat) return true; const a = document.activeElement, b = this.picking.includes(a) ? a : null; if (b) b.click(); else { const f = this.picking.find((q) => !q.disabled); f && f.focus({ preventScroll: true }); } return true; } if (!e.repeat) this.press(); return true; }
    if (this.picking) { const m = e.code.match(/^(?:Digit|Numpad)([1-9])$/); if (m) { const b = this.picking[+m[1] - 1]; if (b && !b.disabled) b.click(); return true; } return e.code === 'KeyH' ? (this.history(), true) : false; }
    // not W or the up arrow: whoever walks into a conversation is still holding them
    if (/^(KeyH|PageUp)$/.test(e.code)) { this.history(); return true; } return false;
  }
  press() { const c = this.cur; if (!c || this.picking) return; this.held = true; this.heldT = 0; if (!c.done) { this.clock = 1e9; return; } this.go(); }
  go() { const c = this.cur; if (!c) return; this.cur = null; this.held = false; this.ui.sfx('next', 0.6); this.next.classList.remove('on'); this.later(); c.ok(); }

  // ---------------------------------------------------------------- a line
  say(who, text, o = {}) {
    text = String(text ?? ''); const W = this.who(who); this.log.push({ who: W && W.name, bn: W && W.bn, text, tbn: o.bn }); if (this.log.length > 160) this.log.shift(); if (o.quiet) return this.quiet(W, text, o);
    this.open(); this.turn++; if (this.cur) { const c = this.cur; this.cur = null; c.ok(); } this.clearPick(); const el = this.el; el.classList.toggle('narr', !W); el.classList.toggle('call', !!o.phone && !!W && W.id !== 'arko');
    if (this.shownFor !== (W && W.id)) { fill(this.name, W && W.bn && h('span', { lang: 'bn' }, W.bn), W && h('span.en', W.name), o.phone && W && W.id !== 'arko' && h('small', icon('call'), 'on the phone')); if (W) play(this.name, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { ms: 300 }); }
    this.setFace(W, o.face || 'calm'); this.shownFor = W && W.id;
    // words
    fill(this.text); this.words = []; this.live = []; this.i = 0; this.clock = 0; let secs = 0; try { const a = this.ui.g.audio; if (a && a.voice && W) secs = +a.voice(W.id, text, { mood: o.face }) || 0; } catch { /* quiet */ }
    const sp = this.ui.settings.get('textSpeed'); let t = 0.06; for (const tok of text.split(/(\s+)/)) { if (!tok) continue; if (/^\s+$/.test(tok)) { this.text.append(' '); t += 0.4 / CPS; continue; } const m = tok.match(/([,;:.।?!…–])["”’')]*$/), w = h('span.w', tok), dur = Math.max(1, tok.length) / CPS; this.text.append(w); this.words.push({ w, t, dur }); t += dur + (m ? REST[m[1]] || 0 : 0); }
    if (secs > 0.6 && t > 0.3) { const k = clamp(secs / t, 0.75, 1.45); for (const q of this.words) { q.t *= k; q.dur *= k; } } this.speed = sp >= 50 || still() ? 1e6 : sp; this.voiced = secs > 0;
    fill(this.bn, o.bn || ''); this.bn.style.opacity = 0; this.next.classList.remove('on'); return new Promise((ok) => { this.cur = { ok, auto: o.auto, done: false, face: o.face }; });
  }
  update(dt) {
    if (this.quietQ) this.quietQ.update(dt); if (!this.el) return; this.faceLife(dt); if (this.held) this.heldT = (this.heldT || 0) + dt; const c = this.cur; if (!c) return;
    if (!c.done) {
      const hurry = this.held && this.heldT > 0.16 ? 6 : 1; this.clock += dt * Math.min(1e6, this.speed * hurry);
      const L = this.words; while (this.i < L.length && this.clock >= L[this.i].t) { this.live.push(L[this.i]); this.i++; if (!this.voiced && this.i % 2 === 0) this.ui.sfx('type', 0.35); }
      for (let j = this.live.length - 1; j >= 0; j--) { const q = this.live[j], k = (this.clock - q.t) / q.dur; if (k >= 1) { q.w.className = 'w on'; q.w.style.removeProperty('--k'); this.live.splice(j, 1); } else q.w.style.setProperty('--k', k.toFixed(3)); }
      if (this.i >= L.length && !this.live.length) { c.done = true; c.t = 0; this.next.classList.add('on'); if (this.bn.textContent) play(this.bn, [{ opacity: 0 }, { opacity: 0.82 }], { ms: 420 }); }
    } else { c.t += dt; if ((c.auto && c.t > c.auto) || (this.held && this.heldT > 0.5 && c.t > 0.22)) this.go(); }
  }
  // portrait: rest, mid-word and blink pictures, swapped by a small clock
  setFace(W, expr) {
    const key = W && W.look ? W.look + '|' + expr : ''; if (key === this.faceKey && this.face.firstChild) return; this.faceKey = key; const P = key ? this.ui.portrait(W.look, expr, { set: true }) : null; this.el.classList.toggle('noface', !P); if (!P) { fill(this.face); this.pics = null; return; }
    const was = this.pics && this.pics.id === W.look, box = h('div.pic', P.rest, P.say, P.blink); this.pics = { ...P, id: W.look, t: 0, next: 2.4 }; const old = this.face.firstChild; this.face.append(box); if (was) { play(box, [{ opacity: 0 }, { opacity: 1 }], { ms: 180 }).then(() => old && old.remove()); } else { old && old.remove(); enter(this.face, { y: 16, ms: 380 }); }
  }
  faceLife(dt) { const p = this.pics; if (!p) return; p.t += dt; const talking = this.cur && !this.cur.done && this.live.length; if (p.say) p.say.style.opacity = talking && Math.sin(p.t * 21) > -0.1 ? 1 : 0; if (p.blink) { const b = p.t > p.next; p.blink.style.opacity = b ? 1 : 0; if (p.t > p.next + 0.12) { p.next = p.t + 1.6 + ((p.t * 7919) % 1) * 3.6; } } }

  // ---------------------------------------------------------------- answers
  clearPick() { if (!this.pickEl) return; const e = this.pickEl; this.pickEl = null; this.picking = null; leave(e, { y: 0, x: 10, ms: 160 }); }
  async choose(prompt, opts) {
    const had = !!this.el && !!this.shownFor !== undefined && this.text && this.text.textContent; this.open(); this.clearPick(); if (prompt) { this.cur = null; this.shownFor = undefined; this.log.push({ who: null, text: prompt }); this.el.classList.add('narr'); this.el.classList.remove('call'); fill(this.name); fill(this.face); this.faceKey = ''; this.pics = null; fill(this.text, prompt); fill(this.bn); play(this.text, [{ opacity: 0 }, { opacity: 1 }], { ms: 320 }); } else if (!had) this.el.classList.add('bare');
    this.next.classList.remove('on'); return new Promise((ok) => {
      const born = performance.now(); const done = (i, b) => { if (!this.picking || performance.now() - born < 320) return; /* a press meant for the last line must not answer */ this.picking = null; this.ui.sfx('ok', 0.7); this.log.push({ me: true, text: opts[i].t }); const box = this.pickEl; this.pickEl = null; for (const c of box.children) if (c !== b) play(c, [{ opacity: 1 }, { opacity: 0 }], { ms: 160 }); b.classList.add('took'); setTimeout(() => leave(box, { y: 0, ms: 200 }), 210); this.el && this.el.classList.remove('bare', 'picks'); setTimeout(() => { this.later(); ok(i); }, 260); };
      const B = opts.map((o, i) => { const b = h('button', { disabled: !!o.disabled, onclick: (e) => { e.stopPropagation(); done(i, b); }, onpointerenter: () => !b.disabled && b.focus({ preventScroll: true }) }, h('i.n.num', String(i + 1)), h('span.t', o.t, (o.sub || (o.disabled && o.cost)) && h('small', o.sub || '', o.disabled && o.cost ? (o.sub ? '. ' : '') + 'Not enough money' : '')), o.cost ? h('b.num', inr(o.cost)) : null); return b; });
      this.picking = B; this.pickEl = h('div.tk-pick', { role: 'group', 'aria-label': 'Answers', class: opts.length > 5 ? 'many scroll' : '' }, B); this.el.append(this.pickEl); this.el.classList.add('picks'); B.forEach((b, i) => enter(b, { x: 22, y: 0, ms: 300, delay: 60 + i * 55 })); const f = B.find((b) => !b.disabled); f && f.focus({ preventScroll: true });
    });
  }

  // ---------------------------------------------------------------- lines that do not stop the game
  quiet(W, text, o) {
    const box = this.ui.at.talk, old = box.querySelector('.tk-quiet:not(.go)'); if (old) { old.classList.add('go'); leave(old, { y: 0, ms: 160 }); } const e = h('div.tk-quiet', { role: 'status' }, W && h('b', W.name), h('span', text), o.bn && h('span.bn', { lang: 'bn' }, o.bn)); box.append(e); enter(e, { y: 8, ms: 260 }); let s = o.auto || readSecs(text); try { const a = this.ui.g.audio; if (a && a.voice && W) s = Math.max(s, +a.voice(W.id, text, { mood: o.face }) || 0); } catch { /* quiet */ } this.low = (this.low || 0) + 1; return sleep(s * 1000).then(() => { this.low--; if (!e.classList.contains('go')) { e.classList.add('go'); setTimeout(() => leave(e, { y: 0, ms: 260 }), 60); } });
  }
  history() {
    if (this.hist || !this.log.length) return; this.ui.sfx('open', 0.6); let off; const shut = () => { off(); this.hist = null; this.ui.sfx('close', 0.6); leave(p, { x: 24, y: 0 }); }; const body = h('div.body.scroll', { tabindex: '0' }, this.log.map((q) => h('div.hl' + (q.me ? '.me' : q.who ? '' : '.th'), q.who && h('b', q.who), h('p', q.text), q.tbn && h('p.bn', { lang: 'bn' }, q.tbn)))); const p = (this.hist = h('section.tk-hist', { role: 'dialog', 'aria-label': 'Said earlier' }, h('header', h('h2', 'Said earlier', h('span', { lang: 'bn' }, 'আগের কথা')), h('button.cls', { 'aria-label': 'Close', onclick: shut }, icon('x'))), body));
    this.ui.at.stage.append(p); enter(p, { x: 30, y: 0, ms: 340 }); off = this.ui.layers.push({ el: p, first: '.body', back: shut, key: (e) => { const d = { ArrowDown: 80, ArrowUp: -80, KeyS: 80, KeyW: -80, PageDown: 400, PageUp: -400 }[e.code]; if (d) { body.scrollBy({ top: d, behavior: 'smooth' }); return true; } if (/^(KeyH|KeyE|Space)$/.test(e.code)) { shut(); return true; } return false; } }); body.scrollTop = 1e6;
  }
}
// names used when the story part is not loaded
const NAMES = { arko: ['Arko', 'অর্ক'], ma: ['Ma', 'মা'], titir: ['Titir', 'তিতির'], kartik: ['Nibaran Pal', 'নিবারণ পাল'], bablu: ['Bablu-da', 'বাবলুদা'], raja: ['Raja', 'রাজা'], nafisa: ['Nafisa', 'নাফিসা'], shibu: ['Shibu-da', 'শিবুদা'], mashima: ['Mashima', 'মাসিমা'], haradhan: ['Haradhan-babu', 'হারাধনবাবু'], bubai: ['Bubai', 'বুবাই'], farhad: ['Farhad-chacha', 'ফরহাদ চাচা'], ramdin: ['Ramdin', 'রামদিন'] };
void wire;
