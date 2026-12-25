// The notebook. Thakuma wrote numbers, places and hours down the left side; what is there had to be gone and found.
//   g.story.book.pages()        everything the notebook screen needs, in order
//   g.story.book.nearby()       the entry you are close to right now: { n, k: 0..1 } or null (k = how far you have noticed it)
//   g.story.book.find(n)        mark one as found (scenes do this); normally `watch` does it by itself
// Finds are scribbled on a ticket first (pending) and copied in at the stall; an answer waits there from the next day.
import { compile, splitBar } from './parse.js';
import { WHERE, dist } from './where.js';

// How an entry is noticed is forgiving: where a direction is asked for, simply standing there works too, it only takes longer.
//   == 17 | Title | বাংলা
//   : T | bridge r 60 | h 5..6.5 | day 0..44 | if rain>0.3 | look 1.6 0.1 | look up 0.3 | ride tram 5 | sit | still 4 | walk ghat 80 | in coffee | scene
//   ~ Thakuma's line            T what Titir wrote           A what Arko writes           t if she fills it herself
//   + T: margin line            + A: margin line
export function parseBook(src, file = '') {
  const out = [], names = new Set(); let B = null;
  src.split('\n').forEach((raw, i) => {
    const t = raw.trim(), bad = (w) => { throw new Error(`${file}:${i + 1}: ${w}`); }; if (!t || t[0] === '#') return;
    if (t.startsWith('== ')) { const [n, title, bn] = splitBar(t.slice(3)); B = { n: +n, id: 'n' + n, title, bn: bn || '', who: 'A', x: 0, z: 0, r: 30, h: null, days: null, how: { k: 'still', sec: 3 }, margin: [], hint: '', text: '', fill: '' }; out.push(B); return; }
    if (t[0] === ':') for (const q of splitBar(t.slice(1))) {
      const a = q.split(/\s+/), k = a[0]; if (k === 'T' || k === 'A' || k === 'both' || k === 'N') B.who = k; else if (k === 'h') B.h = a[1].split('..').map(Number); else if (k === 'day') B.days = a[1].split('..').map(Number); else if (k === 'if') { B.src = q.slice(3); try { B.f = compile(B.src, names); } catch (e) { bad(e.message); } }
      else if (k === 'still' || k === 'sit') B.how = { k, sec: +(a[1] || 3) }; else if (k === 'look') B.how = { k, yaw: a[1] === 'up' ? null : +a[1], up: +(a[2] || 0), sec: 2 }; else if (k === 'ride') B.how = { k, kind: a[1], line: a[2] || '', sec: 4 }; else if (k === 'walk') B.how = { k, to: a[1], r: +(a[2] || 40), sec: 1 }; else if (k === 'in') B.how = { k, id: a[1], sec: 4 }; else if (k === 'scene' || k === 'event') B.how = { k, ev: a[1] || '' };
      else if (WHERE[k]) { B.at = k; B.x = WHERE[k].x; B.z = WHERE[k].z; const r = a.indexOf('r'); if (r > 0) B.r = +a[r + 1]; } else if (/^-?\d/.test(k)) { B.x = +a[0]; B.z = +a[1]; const r = a.indexOf('r'); if (r > 0) B.r = +a[r + 1]; } else if (k === 'any') B.r = 1e6; else if (k === 'area') B.area = a.slice(1).join(' '); else bad('cannot read ' + q);
    } else if (t[0] === '~') B.hint = t.slice(1).trim(); else if (t.startsWith('T ') || t.startsWith('N ')) B.text = t.slice(2).trim(); else if (t.startsWith('A ')) { if (B.who === 'both') B.also = t.slice(2).trim(); else B.text = t.slice(2).trim(); } else if (t.startsWith('t ')) B.fill = t.slice(2).trim();
    else if (t[0] === '+') { const m = t.match(/^\+\s*([TAK]):\s*(.*)$/); if (!m) bad('margin line'); B.margin.push({ who: m[1], text: m[2] }); } else bad('cannot read: ' + t.slice(0, 40));
  });
  out.names = names; return out;
}

export class Book {
  constructor(st) { this.st = st; this.g = st.g; this.items = []; this.by = new Map(); this.k = new Map(); this.near = null; this.t = 0; }
  set(items) { this.items = items; this.by = new Map(items.map((b) => [b.n, b])); }
  get s() { return this.g.s.book; }
  get have() { return !!this.g.s.flags.book; }
  get found() { return this.s.found; }
  has(n) { return this.s.found.includes(typeof n === 'number' ? n : +n || 0); }
  // what he found himself, not counting the ones she had already written
  get mine() { return this.s.found.filter((n) => { const b = this.by.get(n); return b && b.who !== 'T' && n < 108; }).length; }
  get walked() { return this.s.found.filter((n) => { const b = this.by.get(n); return b && b.who === 'T'; }).length; }
  get hers() { return 107 - this.mine; }
  note(n) { return this.s.notes.find((q) => q.n === n); }
  pending() { return this.s.notes.filter((q) => q.who === 'A' && !q.in); }
  replies() { const t = this.g.clock.t; return this.s.notes.filter((q) => q.in && !q.read && q.back !== undefined && q.back <= t); }
  find(n, why = 'seen') {
    const b = this.by.get(n); if (!b || this.has(n)) return false; this.s.found.push(n); const t = Math.round(this.g.clock.t), hers = b.who === 'T' || !!this.note(n); if (!hers) this.s.notes.push({ n, who: b.who, t, in: b.who !== 'A', read: b.who !== 'A' }); else if (b.who === 'T') this.s.notes.push({ n, who: 'T', t, in: true, read: true });
    this.g.emit('found', { n, id: b.id, title: b.title, bn: b.bn, who: hers ? 'T' : b.who, why }); this.st.sound('sting_found'); this.st.ui.toast(`${n}. ${b.title}`, { sub: hers ? 'You have been there now' : b.who === 'A' ? 'Scribbled on a ticket' : 'In the notebook', icon: 'pencil', bn: b.bn }); this.st.orders('need mood +3'); this.st.trace && this.st.trace('found', String(n), b.title); return true;
  }
  // at the stall: copies what he has into the book, and says what she has written since
  copy() { const L = this.pending(), t = this.g.clock.t, c = this.g.clock; for (const q of L) { q.in = true; const b = this.by.get(q.n); if (b && b.margin.length) q.back = (c.day + 1) * 86400 + 9 * 3600; } if (L.length) { this.g.s.flags.letters = (this.g.s.flags.letters || 0) + 1; this.g.s.flags.copied = Math.round(t); } return L.map((q) => this.by.get(q.n)); }
  readAll() { const L = this.replies(); for (const q of L) q.read = true; return L.map((q) => this.by.get(q.n)); }
  // she has been there herself: the entry fills in blue, and he may still go and see
  ink(n) { if (!this.note(n) && !this.has(n)) this.s.notes.push({ n, who: 'T', t: Math.round(this.g.clock.t), in: true, read: true }); }
  // everything left blank is hers by the last day
  close() { if (this.have) for (const b of this.items) if (b.n < 107 && b.who !== 'T') this.ink(b.n); }
  write(id) { this.g.s.flags['L_' + id] = Math.round(this.g.clock.t); }
  ok(b) { const c = this.g.clock; if (b.days && (c.day < b.days[0] || c.day > b.days[1])) return false; if (b.h) { const [a, z] = b.h; if (!(a < z ? c.h >= a && c.h <= z : c.h >= a || c.h <= z)) return false; } return !b.f || !!b.f(this.st); }
  // twice a second: has he stopped long enough, looked the right way, taken the right seat?
  watch(dt) {
    const P = this.g.player; if (!this.have || !P || (this.g.mode !== 'walk' && this.g.mode !== 'ride' && this.g.mode !== 'photo')) { this.near = null; return; }
    const p = P.p, sp = P.speed || 0, fr = P.frame; let best = null;
    for (const b of this.items) {
      if (b.how.k === 'scene' || b.how.k === 'event' || this.has(b.n)) continue; const d = b.r > 1e5 ? 0 : dist([b.x, b.z], [p[0], p[2]]), H = b.how; if (d > b.r) { if (this.k.has(b.n) && H.k !== 'walk') this.k.delete(b.n); if (H.k !== 'walk') continue; } if (!this.ok(b)) continue; let go = false;
      if (H.k === 'still') go = sp < 0.35 && !fr; else if (H.k === 'look') { const c = this.g.cam, y = c && c.yaw !== undefined ? c.yaw : P.yaw; go = sp < 0.6 && !fr && ((H.yaw === null || Math.cos(y - H.yaw) > 0.72) && (H.up <= 0 || !c || c.pitch === undefined || c.pitch > H.up - 0.12) ? 1 : 0.22); } else if (H.k === 'ride') go = !!fr && fr.kind === H.kind && (!H.line || String(fr.line || '').toLowerCase().includes(H.line)); else if (H.k === 'sit') go = !!P.seat; else if (H.k === 'in') go = this.g.s.in === (WHERE[H.id] ? WHERE[H.id].in : H.id);
      else if (H.k === 'walk') { const w = WHERE[H.to], e = this.k.get(b.n); if (d <= b.r && !fr) { this.k.set(b.n, { t: this.g.clock.t }); continue; } if (e && e.t && !fr && w && dist([w.x, w.z], [p[0], p[2]]) <= H.r && this.g.clock.t - e.t < 3600) go = true; if (go) { this.find(b.n); this.k.delete(b.n); } continue; }
      const v = Math.max(0, (this.k.get(b.n) || 0) + (go ? (+go * dt) / H.sec : -dt / 6)); if (v >= 1) { this.k.delete(b.n); this.find(b.n); continue; } this.k.set(b.n, v); if (b.r > 1e5 && v < 0.45) continue; if (!best || v > best.k) best = { n: b.n, k: v, title: b.who === 'T' ? b.title : '', hint: b.hint };
    }
    if ((best && best.n) !== (this.near && this.near.n)) this.g.emit('story:near', best); this.near = best;
  }
  nearby() { return this.near; }
  // for the notebook screen: who = whose ink fills the entry now ('T', 'A', 'both' or '' if it is still only a place and an hour)
  pages() {
    const t = this.g.clock.t; return this.items.filter((b) => b.n < 109 || this.has(b.n)).map((b) => { const q = this.note(b.n), hers = b.who === 'T', mine = q && q.who === 'A', filled = hers || !!q, back = mine && q.in && q.back !== undefined && q.back <= t && q.read;
      return { n: b.n, hint: b.hint, title: filled ? b.title : '', bn: filled ? b.bn : '', text: !filled ? '' : mine || hers ? b.text : b.fill || b.text, also: q && q.who === 'both' ? b.also : '', who: hers ? 'T' : q ? q.who : '', been: this.has(b.n), pending: !!(mine && !q.in), h: b.h, x: b.x, z: b.z, r: b.r, area: b.area || (b.at && WHERE[b.at] ? WHERE[b.at].name : ''), margin: hers ? b.margin : back ? b.margin : mine && q.in ? b.margin.filter((m, i) => m.who === 'A' && i === 0) : [] }; });
  }
  get left() { return 10000 - 108 - 1; }
}
