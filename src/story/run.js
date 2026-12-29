// Plays one scene, step by step. Orders (@...) are the table below; everything the scene touches goes through the hub's own
// interfaces, and a part that is missing is simply skipped, so the same scene runs in the game and in Node.
import { readSecs } from './parse.js';
import { WHERE } from './where.js';
import { CAST } from './cast.js';

const num = (s) => parseFloat(s);
const args = (s) => (s.match(/"[^"]*"|\S+/g) || []).map((x) => x.replace(/^"|"$/g, ''));
const bars = (s) => s.split(/\s*\|\s*/).map((x) => x.trim());
const secs = (s) => { const m = String(s).match(/^([\d.]+)(s|m|h|d)?$/); return m ? +m[1] * { s: 1, m: 60, h: 3600, d: 86400 }[m[2] || 's'] : 0; };

// lines in somebody's hand, for the notebook sheet, and the same as plain text
const pageOf = (L) => ({ lines: L.map((l) => ({ who: l.who, text: l.text, bird: false })), body: L.map((l) => l.text).join('\n') });

export const ORDERS = {
  label() {}, end() { return { stop: true }; }, goto: (st, a) => ({ go: a.trim() }),
  // ---- the save
  rel: (st, a) => { const [w, d] = args(a); st.rel(w, num(d)); },
  flag: (st, a) => { const [k, v] = args(a); st.flag(k, v === undefined ? 1 : /^-?[\d.]+$/.test(v) ? +v : v); },
  add: (st, a) => { const [k, v] = args(a); st.flag(k, (+st.g.s.flags[k] || 0) + (v === undefined ? 1 : +v)); },
  unflag: (st, a) => { delete st.g.s.flags[a.trim()]; },
  need: (st, a) => { const [k, d] = args(a), s = st.g.sim; if (s && s.need) s.need(k, +d); else st.g.s[k] = Math.max(0, Math.min(100, (st.g.s[k] || 0) + +d)); },
  pay: (st, a) => { const m = a.match(/^(\d+)\s+"([^"]+)"(?:\s*->\s*(\w+))?/); return st.pay(+m[1], m[2]) ? null : m[3] ? { go: m[3] } : null; },
  earn: (st, a) => { const m = a.match(/^(\d+)\s+"([^"]+)"(?:\s+(bank))?/); st.earn(+m[1], m[2], m[3]); },
  give: (st, a) => { const [k, n] = args(a); st.item(k, +(n || 1)); }, take: (st, a) => { const [k, n] = args(a); st.item(k, -(n || 1)); },
  found: (st, a) => { for (const x of args(a)) st.book.find(+x || x, 'scene'); },
  letter: (st, a) => { st.book.write(a.trim()); },
  // the last page before 108: what he never found, she fills in
  filled: (st) => { st.book.close(); }, inked: (st, a) => { st.book.ink(+a); },
  // at the stall: what he has on tickets goes into the book; what she has written since is read
  copy: (st) => { const L = st.book.copy(); return L.length ? st.ui.sheet({ id: 'copied', kind: 'page', title: L.length === 1 ? 'Copied in' : `Copied in: ${L.length}`, bn: '', ...pageOf(L.flatMap((b) => [{ who: 'K', text: `${b.n}. ${b.hint}` }, { who: 'A', text: b.text }])), actions: [{ id: 'ok', t: 'Close the book' }] }) : null; },
  replies: async (st) => { for (const b of st.book.readAll()) { st.trace && st.trace('paper', 'margin ' + b.n, b.margin.map((m) => m.who + ': ' + m.text).join('\n')); await st.ui.sheet({ id: 'margin', kind: 'page', n: b.n, title: `${b.n}. ${b.title}`, bn: b.bn, ...pageOf([{ who: 'A', text: b.text }, ...b.margin]), actions: [{ id: 'ok', t: 'Turn the page' }] }); } },
  // the bed: the sim's own way of moving in, which knows about papers, deposits and Mashima's two halves
  rent: async (st, a) => { const id = a.trim(), H = st.g.sim && st.g.sim.housing; let r = null; if (H && H.moveIn) r = H.moveIn(id); else { const n = st.g.s.flags.mess_half ? 1400 : 2800; r = st.pay(n, 'A month at the mess') ? { ok: true } : { ok: false, line: 'Not enough.' }; if (r.ok) { st.g.s.home = { id, paidTo: st.g.clock.t + 30 * 86400, deposit: 500, since: st.g.clock.t }; st.g.s.stay = null; st.g.emit('home:in', { id }); } } if (r && r.ok) { st.flag('rented', id); delete st.g.s.flags.rent_no; } else { st.flag('rent_no'); if (r && r.line) await st.ui.say('', r.line, {}); } },
  // an interview from the sim, spoken through the story's own people; @verdict says how it ended
  quiz: async (st) => {
    const v = st.iv; if (!v) return; const boss = st.jobKeyOf && CAST[v.bossId] ? v.bossId : '', say = (t) => { const m = String(t || '').match(/^“([^“”]+)”$/); st.trace && st.trace('say', m ? boss : '', m ? m[1] : t, {}); st.stage.speak(m ? boss : ''); return st.ui.say(m ? boss || v.boss : '', m ? m[1] : t, {}); };
    if (v.open) await say(v.open); const d = v.dress && v.dress(); if (d) await say(d);
    for (let i = 0; i < v.list.length && !st.run.stopped; i++) { await say(v.list[i].q); let k = await st.ui.choose(null, v.list[i].a.map((o) => ({ t: o.t }))); if (!(k >= 0 && k < v.list[i].a.length)) k = v.list[i].a.length - 1; await say(v.answer(i, k)); }
  },
  verdict: async (st) => { const v = st.iv; if (!v) return; const r = v.finish(); v.out = r; st.flag('iv', r.result); for (const t of [r.line, r.result !== 'no' && r.terms, r.when && `${r.when}.`]) if (t) { st.trace && st.trace('say', '', t, {}); await st.ui.say('', t, {}); } },
  photo: (st, a) => { (st.g.s.phone.photos = st.g.s.phone.photos || []).push({ id: a.trim(), t: st.g.clock.t }); st.g.audio && st.sound('camera'); },
  // ---- the phone
  msg: (st, a) => { const m = st.fill(a).match(/^(\w+)\s+(.*)$/); st.phone.receive(m[1], m[2]); },
  me: (st, a) => { const m = a.match(/^(\w+)\s+(.*)$/); st.phone.receive(m[1], st.fill(m[2]), { me: true }); },
  later: (st, a) => { const m = a.match(/^(\w+)\s+([\d.]+[smhd])\s+(.*)$/); st.phone.later(m[1], secs(m[2]), m[3]); },
  // ---- the page
  card: (st, a) => { const [t, bn, sub] = bars(a); return st.ui.card(st.fill(t), { bn, sub: sub && st.fill(sub), long: true }); },
  toast: (st, a) => { const [t, sub, icon] = bars(a); st.ui.toast(st.fill(t), { sub: sub && st.fill(sub), icon }); },
  goal: (st, a) => { if (!a.trim() || a.trim() === 'off') st.m.goal = null; else { const [text, sub, where] = bars(a); st.m.goal = { text, sub: sub || '', where: where || '', t: st.g.clock.t }; } st.aim(); },
  sheet: async (st, a) => { const [id, k] = args(a); const r = await st.sheet(id); st.g.s.flags[k || 'answer'] = r; },
  book: (st) => st.ui.book(),
  // ---- time and light
  wait: (st, a) => st.wait(num(a)), skip: (st, a) => { const [d, why] = args(a); return st.skip(secs(d), why || 'cut'); },
  until: (st, a) => { const h = num(a), c = st.g.clock; let d = h * 3600 - (c.t % 86400); if (d < 0) d += 86400; return st.skip(d, 'cut'); },
  fade: (st, a) => { const [v, s, col] = args(a); return st.ui.fade(+v, +(s || 0.6), col); }, bars: (st, a) => { st.ui.bars(a.trim() !== 'off'); st.run.barred = a.trim() !== 'off'; },
  music: (st, a) => { const [n, f] = args(a), au = st.g.audio; if (au && au.music) au.music(n === 'none' ? null : n, { fade: +(f || 2.5) }); st.run.music = n; },
  sound: (st, a) => { const [n, gain] = args(a); st.sound(n, +(gain || 1)); },
  loop: (st, a) => { const [n, gain] = args(a), au = st.g.audio; for (const l of st.run.loops) try { l.stop(1.2); } catch { /* gone */ } st.run.loops = []; if (n && n !== 'off' && au && au.loop) { const l = au.loop(n, { gain: +(gain || 0.7) }); if (l) st.run.loops.push(l); } },
  // ---- people and camera
  cast: (st, a) => st.stage.cast(args(a)), off: (st, a) => st.stage.off(a.trim()), move: (st, a) => st.stage.move(args(a)), go: (st, a) => { st.stage.move(args(a)); },
  follow: (st, a) => { const [w, on] = args(a); st.stage.follow(w, on !== 'off'); },
  anim: (st, a) => { const [w, n] = args(a); st.stage.anim(w, n); }, face: (st, a) => { const [w, n] = args(a); st.stage.face(w, n); }, look: (st, a) => { const [w, t] = args(a); st.stage.look(w, t); }, hold: (st, a) => { const [w, n] = args(a); st.stage.hold(w, n === 'none' ? null : n); }, hero: (st, a) => st.stage.anim('arko', a.trim()),
  shot: (st, a) => st.stage.shot(args(a)),
  place: (st, a) => { const [w, yaw] = args(a), q = WHERE[w]; return q ? st.jump(q, yaw === undefined ? q.yaw : +yaw) : null; },
  // ---- the rest of the game
  start: (st, a) => { st.next = a.trim(); }, emit: (st, a) => { const [n, v] = args(a); st.g.emit(n, { id: v }); },
  sim: (st, a) => { const [f, ...r] = args(a), s = st.g.sim; if (s && typeof s[f] === 'function') try { return s[f](...r.map((x) => (/^-?[\d.]+$/.test(x) ? +x : x))); } catch (e) { console.warn('story @sim', f, e); } },
  score: (st, a) => { const [v, m] = args(a); st.run.score += +v; st.run.of += +(m || 0); },
};

export class Run {
  constructor(st, scene, pc = 0) { this.st = st; this.sc = scene; this.pc = pc; this.score = 0; this.of = 0; this.loops = []; this.barred = false; this.lines = 0; this.halt = new Promise((ok) => { this.stop = () => { this.stopped = true; ok('halt'); }; }); }
  // a step may be left at any time: the interface's promise is raced against stop()
  race(p) { return Promise.race([Promise.resolve(p), this.halt]); }
  async play() {
    const st = this.st, sc = this.sc, C = sc.code; let guard = 0;
    while (this.pc < C.length && !this.stopped) {
      if (++guard > 4000) throw new Error('scene runs in circles: ' + sc.id);
      const c = C[this.pc]; if (st.m.cur && !sc.quiet) st.m.cur.pc = this.pc;
      if (c.k === 'end') break;
      if (c.k === 'jmp') { this.pc = c.to; continue; }
      if (c.k === 'br') { this.pc = c.e(st) ? this.pc + 1 : c.to; continue; }
      if (c.k === 'say') { await this.say(c); this.pc++; continue; }
      if (c.k === 'pick') { await this.say(st.fresh(c.id, c.G)); this.pc++; continue; }
      if (c.k === 'ask') { const O = c.O.filter((o) => !o.if || o.if(st)); if (!O.length) { this.pc = this.after(c); continue; } const L = O.map((o) => ({ t: st.fill(o.t), sub: o.sub && st.fill(o.sub), cost: o.cost || undefined, disabled: o.cost ? !st.afford(o.cost) : false })); if (L.every((o) => o.disabled)) { this.pc = this.after(c); continue; } st.stage.quiet(); let i = await this.race(st.ui.choose(c.t ? st.fill(c.t) : null, L)); if (this.stopped) return; if (!(i >= 0 && i < O.length)) i = O.length - 1; if (O[i].cost) st.pay(O[i].cost, st.fill(O[i].t)); st.trace && st.trace('choice', sc.id, L[i].t); this.pc = O[i].to; continue; }
      if (c.k === 'do') { const f = ORDERS[c.c]; if (!f) { console.warn('story: no order @' + c.c); this.pc++; continue; } let r = null; try { r = await this.race(f(st, c.a)); } catch (e) { console.warn('story @' + c.c, c.a, e); } if (r && r.stop) break; if (r && r.go) { const to = sc.labels[r.go]; if (to === undefined) throw new Error('no label ' + r.go + ' in ' + sc.id); this.pc = to; continue; } this.pc++; continue; }
      this.pc++;
    }
  }
  after(c) { return Math.max(...c.O.map((o) => { const j = this.sc.code[this.sc.code.findIndex((x, i) => i >= o.to && x.k === 'jmp' && x.to > i)]; return j ? j.to : this.pc + 1; })); }
  async say(c) {
    const st = this.st, t = st.fill(c.t), who = c.who; this.lines++; st.stage.speak(who, c.face, c.anim); st.trace && st.trace('say', who, t, c);
    const o = { bn: c.bn || undefined, face: c.face || undefined }; if (this.sc.film) o.auto = 1.2 + t.length * 0.022; /* goes on by itself */ if (this.sc.quiet) { o.auto = readSecs(t); o.quiet = true; } if (this.sc.on.some((x) => x.startsWith('call'))) o.phone = true;
    await this.race(st.ui.say(who, t, o)); st.stage.quiet(who);
  }
  done() { for (const l of this.loops) try { l.stop(1.5); } catch { /* gone */ } this.loops = []; if (this.barred) this.st.ui.bars(false); const au = this.st.g.audio; if (this.music && au && au.music) au.music('auto', { fade: 4 }); }
}
export const speaker = (id) => (CAST[id] ? CAST[id].name : id);
