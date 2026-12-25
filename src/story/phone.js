// The telephone as the story uses it: messages that arrive at their hour, quick answers, and calls that ring.
// Threads live in the save (g.s.phone.threads) so the phone app can draw them without asking anybody.
//   thread = { name, bn, msgs: [{ t, me, text, bn }], unread, ask: { id, opts: [text] } | null }
import { CAST } from './cast.js';
import { compile } from './parse.js';

const DAY = 86400;
// Written as   * d=0 h=11.3 who=ma if=...   then lines, one message each;   < an answer | orders | what comes back
export function parseMessages(src, file = '') {
  const out = [], names = new Set(); let M = null;
  src.split('\n').forEach((raw, n) => {
    const t = raw.trim(); if (!t || t[0] === '#') return;
    if (t[0] === '*') { const K = {}; for (const m of t.slice(1).matchAll(/(\w+)=("[^"]*"|\S+)/g)) K[m[1]] = m[2].replace(/"/g, ''); M = { id: K.id || `${K.who}_${K.d}_${K.h}`, who: K.who, d: +K.d, h: +K.h, keep: K.keep ? +K.keep : 2, text: [], opts: [], n: n + 1 }; if (K.if) try { M.src = K.if; M.f = compile(K.if, names); } catch (e) { throw new Error(`${file}:${n + 1}: ${e.message}`); } out.push(M); return; }
    if (t[0] === '<') { const [a, o, b] = t.slice(1).split('|').map((x) => x.trim()); M.opts.push({ t: a, does: o || '', back: b || '' }); return; }
    M.text.push(t);
  });
  out.names = names; return out;
}

export class Phone {
  constructor(st) { this.st = st; this.g = st.g; this.list = []; this.t = 0; this.busy = false; }
  get s() { return this.g.s.phone; }
  thread(id) { const T = this.s.threads; return T[id] || (T[id] = { name: CAST[id] ? CAST[id].name : id, bn: CAST[id] ? CAST[id].bn : '', msgs: [], unread: 0, ask: null }); }
  receive(id, text, o = {}) { const T = this.thread(id), [a, bn] = text.split('||').map((x) => x.trim()), m = { t: Math.round(o.t ?? this.g.clock.t), me: !!o.me, text: a }; if (bn) m.bn = bn; T.msgs.push(m); if (T.msgs.length > 160) T.msgs.splice(0, T.msgs.length - 160); if (!o.me) { T.unread++; this.s.unread = (this.s.unread || 0) + 1; if (!o.silent) { this.g.emit('msg', { from: id, text: a }); this.st.sound('phone_msg'); } } this.st.trace && this.st.trace('msg', id, a, o); return m; }
  later(id, sec, text) { this.st.m.out.push({ who: id, t: this.g.clock.t + sec, text }); }
  read(id) { const T = this.thread(id); this.s.unread = Math.max(0, (this.s.unread || 0) - T.unread); T.unread = 0; return T; }
  // quick answers offered under the last message
  opts(id) { const a = this.thread(id).ask; return a ? a.opts : []; }
  reply(id, i) { const T = this.thread(id), a = T.ask, M = a && this.list.find((m) => m.id === a.id), o = M && M.opts[i]; if (!o) return false; T.ask = null; this.receive(id, this.st.fill(o.t), { me: true }); this.st.orders(o.does); if (o.back) this.later(id, 90 + (o.back.length % 7) * 40, o.back); return true; }
  // messages whose hour has come, in order, even after a long sleep
  tick() {
    const c = this.g.clock, m = this.st.m; if (m.out.length) { const due = m.out.filter((q) => q.t <= c.t); if (due.length) { m.out = m.out.filter((q) => q.t > c.t); for (const q of due.sort((a, b) => a.t - b.t)) this.receive(q.who, this.st.fill(q.text), { t: q.t }); } }
    for (const M of this.list) { if (m.sent[M.id]) continue; const t = M.d * DAY + M.h * 3600; if (c.t < t) continue; m.sent[M.id] = 1; if (c.t > t + M.keep * DAY) continue; if (M.f && !M.f(this.st)) continue; for (const x of M.text) this.receive(M.who, this.st.fill(x), { t: t + M.text.indexOf(x) * 40, silent: x !== M.text[M.text.length - 1] }); const T = this.thread(M.who); T.ask = M.opts.length ? { id: M.id, opts: M.opts.map((o) => this.st.fill(o.t)) } : null; }
  }
  // Ma rings when her kitchen is done. If he is working or on his feet in a scene, she waits, then writes.
  evening() {
    const c = this.g.clock, m = this.st.m, d = c.day; if (m.call === d || c.h < 20.4 || c.h > 22.6 || this.busy) return; const S = this.st.has('ma_here') ? null : this.st.find('call:ma'); if (!S) { m.call = d; return; }
    if (this.g.mode !== 'walk' && this.g.mode !== 'ride') { if (c.h > 22.3) { m.call = d; this.missed(); } return; } if (this.st.run) return; m.call = d; this.ring('ma', S);
  }
  missed() { this.g.s.flags.missed = (this.g.s.flags.missed || 0) + 1; const n = this.g.s.flags.missed; this.receive('ma', n % 3 === 1 ? 'You are busy. Good. Eat first, then be busy.' : n % 3 === 2 ? 'I rang. Nothing. Only I rang.' : 'Ring tomorrow. I am awake till ten, the cat is awake all night.'); this.st.rel('ma', -1); }
  async ring(id, S) {
    this.busy = true; const ui = this.st.ui; let a = 'answer'; try { if (this.g.ui && this.g.ui.ring) a = await this.g.ui.ring(id); else { this.st.sound('phone_ring'); a = (await ui.choose(`${CAST[id].name} is calling`, [{ t: 'Pick up' }, { t: 'Let it ring' }])) === 0 ? 'answer' : 'later'; } } catch { a = 'later'; }
    this.busy = false; if (a !== 'answer') { this.missed(); return false; } this.st.sound('phone_pick'); await this.st.playScene(S); this.st.sound('phone_end'); return true;
  }
}
