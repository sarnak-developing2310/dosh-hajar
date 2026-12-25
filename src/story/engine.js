// The story engine: decides which scene is ready, plays it through the hub's own interfaces, and remembers what has been said.
// It touches nothing but g (clock, s, ui, sim, people, places, spots, cam, audio), and every one of those may be missing, so the
// same code lives the 45 days in Node (lab/story/test.mjs).
//
//   g.story.talk('raja')              talk to somebody: the scene that is due, or small talk not heard lately
//   g.story.start('kites')            play a scene now          g.story.stop()    leave the running one (it can come back)
//   g.story.flag(k, v)  has(k)        the save's flags          g.story.objective() -> { id, text, sub, p } | null
//   g.story.line({ who, where, p })   an overheard line         g.story.quip(job, kind) -> one work line, at once, no box
//   g.story.interview(job)            banter(job, kind)         adverts(kind, day)       paper(id)      read(id)
//   g.story.book                      the notebook (book.js)    g.story.phone            threads, answers, calls (phone.js)
import { WHERE } from './where.js';
import { CAST, RESIDENTS } from './cast.js';
import { parse, pool, compile } from './parse.js';
import { VARS, SPACES, TEXT, jobKey } from './values.js';
import { Run, ORDERS } from './run.js';
import { Stage } from './stage.js';
import { Phone, parseMessages } from './phone.js';
import { Book, parseBook } from './book.js';
import { SCENES, MESSAGES, THINGS, AMBIENT, QUIPS, PAPERS, ADVERTS, CHAPTERS } from './script.js';

const DAY = 86400;
export const blank = () => ({
  seen: {}, times: {}, at: {}, heard: {},        // scenes finished, scenes begun, when a flag was set, lines heard
  out: [], sent: {}, call: -1,                   // messages on their way, messages delivered, the day of Ma's last call
  cur: null, goal: null, with: null, ch: 1, n: 0, // the scene that is running, an order from a scene, who walks with him, the chapter
});
const between = ([a, b], h) => (a < b ? h >= a && h < b : h >= a || h < b);

export default class Story {
  constructor(g) {
    this.g = g; this.cast = CAST; this.where = WHERE; this.jobKeyOf = jobKey;
    this.run = null; this.next = null; this.ready = false; this.trace = null; this.iv = null;
    this.pollT = 0; this.gap = 0; this.aimT = 0; this.events = []; this.rngN = 0; this.seed = 1;
    this.force = typeof location !== 'undefined' && /[?&]story=1/.test(location.search);
    this.stage = new Stage(this); this.phone = new Phone(this); this.book = new Book(this); this.ui = softUi(this);
  }

  // Text to scenes; about twenty milliseconds, so it can happen while the map loads
  async load(on) {
    this.scenes = []; this.by = new Map(); this.poll = []; this.byEvent = new Map(); this.names = new Set();
    const learn = (list) => { for (const n of list.names) this.names.add(n); return list; };
    for (const [file, src] of SCENES) for (const s of learn(parse(src, file))) {
      if (this.by.has(s.id)) throw new Error('two scenes called ' + s.id);
      this.by.set(s.id, s); this.scenes.push(s);
      if (!s.on.length) this.poll.push(s);
      for (const e of s.on) { if (!this.byEvent.has(e)) this.byEvent.set(e, []); this.byEvent.get(e).push(s); }
    }
    this.poll.sort((a, b) => b.prio - a.prio); this.goals = this.scenes.filter((s) => s.goal && s.open);
    this.phone.list = MESSAGES.flatMap(([f, s]) => learn(parseMessages(s, f)));
    this.book.set(THINGS.flatMap(([f, s]) => learn(parseBook(s, f))).sort((a, b) => a.n - b.n));
    this.lines = AMBIENT.flatMap(([f, s]) => learn(pool(s, f)));
    this.quips = QUIPS.flatMap(([f, s]) => learn(pool(s, f)));
    this.papers = PAPERS; this.ads = ADVERTS;
    for (const r of RESIDENTS) if (r.if && !r.f) { r.f = compile(r.if, this.names); }
    if (!this.listening) this.listen();
    this.ready = true; on && on(1);
  }

  listen() {
    const g = this.g; this.listening = true; if (!g.on) return;
    // an event stays fresh for some seconds of quiet, so a scene that wants to answer it can wait for the player to be free
    const say = (n, id) => { this.events.push({ n, t: 12 }); if (id) this.events.push({ n: n + ':' + id, t: 12 }); if (this.events.length > 24) this.events.splice(0, 6); };
    g.on('sleep', () => say('wake'));
    g.on('enter', (d) => say('enter', d && d.place)); g.on('leave', (d) => say('leave', d && d.place));
    g.on('board', (d) => { say('board', d && d.kind); this.boarded(d); });
    g.on('alight', (d) => { say('alight', d && d.kind); if (this.offShibu) { this.offShibu(); this.offShibu = null; } });
    g.on('station', (d) => say('station', d && (d.name || d.id)));
    g.on('job:start', (d) => say('shift', jobKey(d && d.id)));
    g.on('job:end', (d) => { g.s.flags.lastscore = (d && d.score) || 0; say('work', jobKey(d && d.id)); });
    g.on('found', () => say('found')); g.on('load', () => this.after()); g.on('day', () => { if (g.clock.day > 37) this.book.close(); this.aim(); });
  }

  // ------------------------------------------------------------------ values for conditions, and {variables} for text
  get m() { const s = this.g.s; return s.story || (s.story = blank()); }
  val(n, ...a) {
    const i = n.indexOf('.');
    if (i > 0) { const f = SPACES[n.slice(0, i)]; return f ? f(this, n.slice(i + 1), ...a) : 0; }
    if (VARS[n]) return VARS[n](this);
    const v = this.g.s.flags[n]; return v === undefined || v === null || v === false ? 0 : v === true ? 1 : v;
  }
  fill(t) {
    if (!t.includes('{')) return t;
    const one = (m, k) => (TEXT[k] ? TEXT[k](this) : this.g.s.flags[k] !== undefined ? String(this.g.s.flags[k]) : m);
    return t.replace(/\{\?([^:{}]+):((?:[^~{}]|\{\w+\})*)~((?:[^{}]|\{\w+\})*)\}/g, (_, c, a, b) => (compile(c)(this) ? a : b)).replace(/\{(\w+)\}/g, one);
  }
  jobKey() { return this.g.s.job ? jobKey(this.g.s.job.id) : ''; }
  dice() { this.rngN = (Math.imul(this.rngN ^ (this.m.n * 7919 + this.seed), 1103515245) + 12345) & 0x7fffffff; return this.rngN / 0x7fffffff; }

  // ------------------------------------------------------------------ the save, through the sim where there is one
  flag(k, v = 1) { this.g.s.flags[k] = v; this.m.at[k] = this.g.clock.t; return v; }
  has(k) { return !!this.g.s.flags[k]; }
  rel(who, d) { const R = this.g.s.rel; if (d) { R[who] = Math.max(0, Math.min(100, (R[who] || 0) + d)); } return R[who] || 0; }
  item(k, n) {
    const inv = this.g.sim && this.g.sim.inv, s = inv && inv.give ? inv : this.g.sim, I = this.g.s.inv;
    try { if (s && s.give && n > 0) return s.give(k, n); if (s && s.take && n < 0) return s.take(k, -n); } catch { /* an item only the story knows */ }
    I[k] = Math.max(0, (I[k] || 0) + n); if (!I[k]) delete I[k]; return true;
  }
  afford(n) { const s = this.g.sim; return s && s.afford ? s.afford(n) : this.g.s.cash + this.g.s.bank >= n; }
  pay(n, why) { const s = this.g.sim; if (s && s.pay) return s.pay(n, why, { from: 'any' }); if (this.g.s.cash < n) return false; this.g.s.cash -= n; return true; }
  earn(n, why, to) { const s = this.g.sim; if (s && s.earn) return s.earn(n, why, to ? { to } : {}); this.g.s[to || 'cash'] += n; return true; }

  // ------------------------------------------------------------------ small services for scenes
  sound(n, gain = 1) { const a = this.g.audio; if (a && a.play) try { a.play(n, { gain }); } catch { /* soft */ } }
  wait(sec) { return this.g.wait ? this.g.wait(sec) : new Promise((r) => setTimeout(r, sec * 1000)); }
  async skip(sec, why) { const c = this.g.clock; if (sec > 0 && c.skip) await c.skip(sec, { why }); }
  async jump(w, yaw) {
    const g = this.g; if (g.s.in && g.places && g.places.leave) try { await g.places.leave({ quiet: true }); } catch { /* soft */ }
    if (g.jump) await g.jump([w.x, 0, w.z], yaw); else if (g.player && g.player.teleport) g.player.teleport([w.x, w.z], yaw);
  }
  orders(list) { for (const q of String(list || '').split(';')) { const m = q.trim().match(/^@?(\w+)\s*(.*)$/); if (m && ORDERS[m[1]]) ORDERS[m[1]](this, m[2]); } }

  // ------------------------------------------------------------------ choosing scenes
  ok(s) {
    const t = this.m.seen[s.id];
    if (t !== undefined && (!s.again || this.g.clock.t - t < s.again * DAY)) return false;
    return !s.if || !!s.if(this);
  }
  // the best answer to an event; among equals the one played longest ago
  find(ev) {
    let best = null, bt = 0;
    for (const s of this.byEvent.get(ev) || []) {
      if (!this.ok(s)) continue; const t = this.m.seen[s.id] ?? -1;
      if (!best || s.prio > best.prio || (s.prio === best.prio && t < bt)) { best = s; bt = t; }
    }
    return best;
  }
  // may the story speak now? Never over another scene, a menu or a shift; on a ride only scenes made for one
  free(s) {
    const g = this.g; if (this.run || this.phone.busy) return false;
    if (!(g.mode === 'walk' || (g.mode === 'ride' && (!s || s.ride || s.quiet)))) return false;
    return !(g.spots && g.spots.busy) && !(g.ui && g.ui.busy);
  }
  update(dt) {
    const g = this.g; if (!this.ready || this.off || (g.o && g.o.test && !this.force)) return;
    if (g.mode === 'title' || g.mode === 'boot') return;
    this.stage.companion(dt);
    if (this.gap > 0) this.gap -= dt;
    if (this.free()) for (const e of this.events) e.t -= dt;
    this.pollT -= dt; if (this.pollT > 0) return; const step = 0.4 - this.pollT; this.pollT = 0.4;

    if ((this.stage.t -= step) <= 0) { this.stage.t = 0.8; this.stage.residents(); }
    this.book.watch(step); this.phone.tick();
    if (!this.run && (this.aimT -= step) <= 0) { this.aimT = 3; this.aim(); }
    if (this.run || this.gap > 0) return;
    if (this.m.cur) { this.resume(this.m.cur); return; }
    if (!g.s.flags.begun && g.mode === 'walk' && !this.events.some((e) => e.n === 'start')) this.events.push({ n: 'start', t: 30 });
    if (this.next) { const s = this.by.get(this.next); this.next = null; if (s) { this.playScene(s); return; } }
    if (this.free()) this.phone.evening(); if (this.run) return;

    // first what answers something that has just happened, then what the hour and the place allow
    this.events = this.events.filter((e) => e.t > 0); let best = null, from = null;
    for (const e of this.events) { const s = this.find(e.n); if (s && this.free(s) && (!best || s.prio > best.prio)) { best = s; from = e; } }
    if (from) this.events = this.events.filter((e) => e !== from);
    else for (const s of this.poll) if (this.free(s) && this.ok(s)) { best = s; break; }
    if (best) this.playScene(best);
  }

  // ------------------------------------------------------------------ playing
  async playScene(s, pc = 0) {
    if (this.run) return null;
    const g = this.g, m = this.m, was = g.mode, R = (this.run = new Run(this, s, pc)), pl = g.player; m.n++;
    if (!pc) m.times[s.id] = (m.times[s.id] || 0) + 1;
    this.trace && this.trace('scene', s.id, s.title);
    if (!s.quiet) {
      m.cur = { id: s.id, pc, h: s.hash, cast: (m.cur && m.cur.cast) || [] };
      if (g.setMode) g.setMode(s.cut ? 'cut' : 'talk'); pl && pl.control && pl.control(false);
    }
    g.emit('story:scene', { id: s.id, title: s.title, on: true, quiet: !!s.quiet });
    try { if (!pc && s.main && s.ch > (m.ch || 1)) await this.chapter(s.ch); await R.play(); } catch (e) { console.error('story', s.id, e); R.failed = true; }
    if (!R.stopped) m.seen[s.id] = Math.round(g.clock.t); else if (!s.quiet) m.times[s.id]--;
    R.done(); this.stage.clear();
    if (!s.quiet) {
      m.cur = null; pl && pl.control && pl.control(true);
      if (g.mode === 'talk' || g.mode === 'cut') { if (g.back) g.back(); else if (g.setMode) g.setMode(was === 'ride' ? 'ride' : 'walk'); }
    }
    this.run = null; this.gap = this.next ? 0.2 : s.quiet ? 2 : 3;
    g.emit('story:scene', { id: s.id, on: false }); if (s.main) g.emit('save'); this.aim(); return R;
  }
  // a new chapter: its name on the page, once
  async chapter(n) {
    this.m.ch = n; const c = CHAPTERS[n]; if (!c) return; this.trace && this.trace('chapter', String(n), c[0]);
    this.g.emit('story:chapter', { n, title: c[0], bn: c[1], sub: c[2] }); this.sound('sting_chapter');
    await this.run.race(this.ui.card(c[0], { bn: c[1], sub: c[2], long: true, chapter: n }));
  }
  resume(c) {
    const s = this.by.get(c.id); if (!s) { this.m.cur = null; return; }
    for (const a of c.cast || []) this.stage.cast(a);
    this.playScene(s, s.hash === c.h && c.pc < s.code.length ? c.pc : 0);
  }
  after() {
    if (this.run) { this.run.stop(); this.run = null; } this.stage.off('all');
    this.next = null; this.events = []; this.book.k.clear(); this.lastAim = undefined;
  }
  stop() { if (this.run) { this.run.stop(); if (this.g.ui && this.g.ui.hush) this.g.ui.hush(); } }
  start(id) { const s = this.by.get(id); if (!s) return Promise.resolve(null); if (this.run) { this.next = id; return Promise.resolve(null); } return this.playScene(s); }

  // ------------------------------------------------------------------ talking to people
  async talk(id) {
    if (this.run) return null; const s = this.find('talk:' + id); if (s) return this.playScene(s);
    const l = this.bark(id); if (!l) return null;
    await this.ui.say(id, this.fill(l.text), { bn: l.bn || undefined }); this.stage.quiet(id); return l;
  }
  bark(id) { const L = this.lines.filter((l) => l.who === id && this.fits(l)); return L.length ? this.fresh('bark:' + id, L) : null; }
  // the phone app's green button: Ma, or a friend
  async callMa() {
    if (this.run) return null; const h = this.g.clock.h;
    if (this.has('ma_here')) { this.ui.toast('She is here. You can hear her in the kitchen.'); return null; }
    if (h < 5.5 || h > 22.8) { this.ui.toast('It rings and rings. She is asleep.'); return null; }
    const s = (this.m.call !== this.g.clock.day && h > 18 && this.find('call:ma')) || this.find('ring:ma');
    if (!s) { this.ui.toast('Busy. She is talking to Rekha-mashi.'); return null; }
    if (s.on.includes('call:ma')) this.m.call = this.g.clock.day; await this.playScene(s); return s;
  }
  async call(id) {
    if (id === 'ma') return this.callMa(); if (this.run) return null; const s = this.find('ring:' + id); if (s) return this.playScene(s);
    const h = this.g.clock.h, l = h > 7 && h < 23 ? this.bark(id) : null; if (!l) { this.ui.toast('No answer.'); return null; }
    await this.ui.say(id, this.fill(l.text), { bn: l.bn || undefined, phone: true }); return l;
  }
  // Shibu-da has the first and the last car of route 5, and whatever the roster gives him between
  boarded(d) {
    if (!d || d.kind !== 'tram' || this.offShibu || !this.g.spots) return; const c = this.g.clock, line = String(d.line || '');
    if ((line && !/^\D*5\D*$/.test(line)) || (c.dow === 0 && c.day < 34)) return;
    this.offShibu = this.g.spots.add({
      id: 'talk_shibu', p: () => this.g.player.p, r: 3, label: 'Talk to the conductor', bn: 'শিবুদা', prio: -1,
      when: () => !this.run && this.g.mode === 'ride', fn: () => this.talk('shibu'),
    });
  }

  // ------------------------------------------------------------------ single lines, with memory: the one heard longest ago comes first
  fresh(key, L) {
    const H = this.m.heard, o = Math.floor(this.dice() * L.length); let best = null, bt = Infinity, bk = '';
    for (let i = 0; i < L.length; i++) { const l = L[(i + o) % L.length], k = l.id || key + '#' + (l.n ?? i), t = H[k] ?? -1; if (t < bt) { best = l; bt = t; bk = k; } }
    H[bk] = Math.round(this.g.clock.t); const K = Object.keys(H);
    if (K.length > 900) for (const k of K.sort((x, y) => H[x] - H[y]).slice(0, 200)) delete H[k];
    return best;
  }
  fits(l) {
    const c = this.g.clock; if (l.h && !between(l.h, c.h)) return false;
    if (l.day) { const [a, b] = l.day.split('..').map(Number); if (c.day < a || c.day > (b ?? a)) return false; }
    if (l.dow && !l.dow.split(',').includes(String(c.dow))) return false;
    return !l.f || !!l.f(this);
  }
  // One overheard line. who: 'conductor', 'hawker', 'student' ...  where: 'bus', 'tea', 'market', 'north' ...  crowd: 0..1
  line(o = {}) {
    if (!this.ready) return null; const now = this.g.clock.t, H = this.m.heard, at = (l) => l.where && l.where !== 'any';
    const L = this.lines.filter((l) => !CAST[l.who] && (!o.who || l.who === o.who || (l.like || '').split(',').includes(o.who)) && (!o.set || l.set === o.set)
      && (!at(l) || !o.where || l.where.split(',').includes(o.where)) && (!l.crowd || o.crowd === undefined || o.crowd >= +l.crowd) && this.fits(l));
    const here = o.where ? L.filter((l) => at(l)) : L;
    const P = (here.length > 3 ? here : L).filter((l) => H[l.id] === undefined || now - H[l.id] > 1.5 * DAY); if (!P.length) return null;
    const l = this.fresh('amb', P), r = { id: l.id, who: l.who, text: this.fill(l.text), bn: l.bn || '' };
    if (o.p) this.g.emit('story:bark', { ...r, p: o.p }); return r;
  }

  // ------------------------------------------------------------------ the line that says what to do next
  // An order from a scene holds for some days, unless something that is tied to today is open.
  objective() {
    const m = this.m, give = (id, o) => { const w = WHERE[o.where]; return { id, text: this.fill(o.text), sub: this.fill(o.sub || ''), p: w ? [w.x, 0, w.z] : null }; };
    let b = null; for (const s of this.goals) if (m.seen[s.id] === undefined && (!b || s.prio > b.prio) && s.open(this)) b = s;
    const own = m.goal && this.g.clock.t - (m.goal.t || 0) < 3 * DAY ? m.goal : null;
    if (own && !(b && b.prio >= 75)) return give('goal', own); return b ? give(b.id, b.goal) : null;
  }
  aim() { const o = this.objective(), k = o ? o.text + '|' + o.sub : ''; if (k !== this.lastAim) { this.lastAim = k; this.ui.objective(o); } return o; }

  // ------------------------------------------------------------------ for the other parts of the game
  actor(id) { return this.stage.get(id); }
  cede(id, on = true) { this.stage.cede(id, on); }
  // The interview for a job, acted. The questions are the sim's own (work.interview), with the story's before and after.
  async interview(id) {
    const k = jobKey(id) || id, s = this.find('interview:' + k) || this.find('interview'), W = this.g.sim && this.g.sim.work;
    if (!s) return { ok: true, score: 0.6, pay: 0 };
    this.iv = null; if (W && W.interview) try { this.iv = W.interview(id); } catch (e) { console.warn('story: no interview for', id, e); }
    const R = await this.playScene(s), v = this.iv && this.iv.out; this.iv = null; if (!R) return { ok: false, score: 0, pay: 0, busy: true };
    const own = R.of ? Math.max(0, Math.min(1, R.score / R.of)) : 0.6;
    return v ? { ...v, ok: v.result !== 'no', score: v.k ?? own } : { ok: own >= 0.45, score: own, pay: +this.g.s.flags.asked || 0, result: own >= 0.6 ? 'yes' : own >= 0.45 ? 'maybe' : 'no' };
  }
  // A line for the middle of a shift: no box, no waiting. kind: start rush good mistake late break end pay puja
  quip(id, kind = 'good') {
    if (!this.ready) return null; const k = jobKey(id) || id, all = this.quips.filter((l) => l.kind === kind && this.fits(l)), L = all.filter((l) => l.job === k), P = L.length ? L : all.filter((l) => l.job === 'any');
    if (!P.length) return null; const l = this.fresh('quip', P); return { id: l.id, who: l.who, name: CAST[l.who] ? CAST[l.who].name : l.who || '', text: this.fill(l.text), bn: l.bn || '' };
  }
  // The same, spoken: a small scene if one is due (`: on start:tea`), otherwise a quip in the box
  async banter(id, kind) {
    const k = jobKey(id) || id, g = this.g; if (this.run) return null; const s = this.find(`${kind}:${k}`);
    if (s) { const was = g.mode, R = await this.playScene(s); if (g.mode !== was && g.setMode) g.setMode(was); return R; }
    const q = this.quip(id, kind); if (q) await this.ui.say(q.who, q.text, { bn: q.bn || undefined }); return q;
  }
  adverts(kind, day = this.g.clock.day) {
    return this.ads.filter((a) => (!kind || a.kind === kind) && day >= a.days[0] && day <= a.days[1]).map((a) => ({ ...a, body: this.fill(a.body) }));
  }
  // A piece of paper for ui.sheet. lines = [{ who: 'K' | 'T' | 'A' | 'N' | '', text, bird }], whose hand wrote each one
  paper(id) {
    const p = this.papers[id]; if (!p) return null; const q = typeof p === 'function' ? p(this) : p;
    const lines = this.fill(q.body).split('\n').map((t) => { const m = t.match(/^([KTAN]):\s*(.*)$/), s = m ? m[2] : t; return { who: m ? m[1] : '', text: s.replace(/\s*\(bird\)$/, ''), bird: /\(bird\)$/.test(s) }; });
    return { id, kind: q.kind || 'paper', title: this.fill(q.title), bn: q.bn || '', lines, body: lines.map((l) => l.text).join('\n'), actions: q.actions || [{ id: 'ok', t: q.kind === 'page' ? 'Close the book' : 'Put it away' }] };
  }
  async sheet(id) { const p = this.paper(id); if (!p) { console.warn('story: no paper', id); return 'ok'; } this.trace && this.trace('paper', id, p.title + '\n' + p.body); return (await this.ui.sheet(p)) || 'ok'; }
  read(id) { return this.sheet(id); }
  save() { return this.g.s.story || null; }
  restore(j) { if (j) this.g.s.story = { ...blank(), ...j }; this.after(); }
}

// The interface, with something sensible when a part of it is not there yet.
function softUi(st) {
  const g = st.g, has = (n) => g.ui && typeof g.ui[n] === 'function';
  const ask = (n, other) => async (...a) => { if (!has(n)) return other ? other(...a) : undefined; try { return await g.ui[n](...a); } catch (e) { console.warn('story ui.' + n, e); return undefined; } };
  const tell = (n) => (...a) => { if (has(n)) try { g.ui[n](...a); } catch { /* soft */ } };
  return {
    say: ask('say', (w, t) => st.wait(Math.min(5, 1 + t.length * 0.04))), choose: ask('choose', () => 0), sheet: ask('sheet', () => 'ok'),
    card: ask('card', () => st.wait(2.5)), fade: ask('fade'), book: ask('book'), toast: tell('toast'), bars: tell('bars'), objective: tell('objective'),
  };
}
