// Conversations in the street. Whoever stands together near the player says real sentences (story/street_talk.js): one speaks at a time,
// only then do lips and hands move, and the words stand over their head (ui.bubble). A group too close to be out of earshot, but without
// words of its own, stands quietly: nobody near him moves his mouth for nothing.
import TEXT from '../story/street_talk.js';
import { compile, hash, readSecs } from '../story/parse.js';
import { BODIES } from './rig.js';

// kind of people (sim/street_types.js) -> what they talk about
const S = (s) => s.split(' ');
export const SETS = {
  student: S('student young'), student_f: S('student young'), young_man: S('young'), young_woman: S('young'), it_staff: S('it office young'), it_staff_f: S('it office young'), night_worker: S('it office'), office_man: S('office'), office_woman: S('office'), nurse: S('office'),
  shopper: S('shop'), shopper_m: S('shop'), housewife: S('shop home'), householder: S('home old'), grandfather: S('old home'), grandmother: S('old home'), walker: S('walker old'), walker_f: S('walker home'), worshipper: S('home'), parent: S('parent home'),
  family: S('family'), puja_family: S('family puja'), school_boy: S('child'), school_girl: S('child'), child: S('child'), puja_child: S('child'), footballer: S('field'), couple: S('couple'), patient_family: S('patient home'), visitor: S('visitor'),
  labourer: S('work'), porter: S('work'), handcart: S('work'), vendor: S('work'), vendor_f: S('work'), domestic_worker: S('work home'), sweeper: S('work'), delivery_rider: S('work'), shopkeeper: S('counter'), puja_girl: S('puja young'), puja_boy: S('puja young'), dhaki: S('drum'),
};
const TRADE = { tea: S('tea'), s_tea: S('tea'), phuchka: S('phuchka'), local: S('old home') }, KIDS = /child/;
const NEAR = 9.5, EAR = 12, FAR = 15, AT_ONCE = 2, AGAIN = 3 * 3600, TALK = ['talk1', 'talk2', 'talk3'];

// -> [{ id, who, h, day, dow, where, f, n, kid, L: [{ w, t, fun }] }]
export function read(src = TEXT) {
  const out = []; let K = {}, L = [], at = 0; const shut = () => { if (!L.length) return; const W = new Set(L.map((l) => l.w)); out.push({ ...K, id: 'chat_' + hash(L.map((l) => l.t).join('|')).toString(36), n: W.size - (W.has('K') ? 1 : 0), kid: W.has('K'), L, line: at }); L = []; };
  src.split('\n').forEach((raw, i) => {
    const t = raw.trim(); if (!t) return shut(); if (t[0] === '#') return;
    if (t[0] === '*') { shut(); K = {}; for (const m of t.slice(1).matchAll(/(\w+)=("[^"]*"|\S+)/g)) K[m[1]] = m[2].replace(/"/g, ''); K.who = (K.who || 'any').split(','); if (K.h) K.h = K.h.split('..').map(Number); if (K.where) K.where = K.where.split(','); if (K.if) K.f = compile(K.if); return; }
    const m = t.match(/^([ABCK]):\s+(.+?)(\s*\^)?$/); if (!m) throw new Error(`street_talk:${i + 1}: ${t}`); if (!L.length) at = i + 1; L.push({ w: m[1], t: m[2], fun: !!m[3] });
  }); shut(); return out;
}
// long enough to be read while walking past
export const secs = (t, speed = 1) => readSecs(t) / Math.max(0.7, Math.min(1.35, speed));

export class Chats {
  constructor(P) { this.P = P; this.g = P.g; this.C = P.crowd; this.T = read(); this.L = []; this.t = 0; this.time = 0; }
  // may anybody be overheard now? Not over a scene, a menu or a film, not indoors, not while the clock runs fast
  may() {
    const g = this.g, U = g.ui, c = g.clock, r = g.story && g.story.run, W = U && U.settings; if (g.mode !== 'walk' || !U || !U.bubble || g.s.in || g.under || g.hold || c.lapse || c.why || (r && !(r.sc && r.sc.quiet)) || (U.layers && U.layers.modal) || (U.talk && U.talk.low)) return false;
    return !W || W.get('bubbles') || !!(g.audio && g.audio.talks);
  }
  // everybody who belongs to one circle, the one who begins first
  circle(p) {
    if (p.state === 'stand') return p.lead || !p.members.length ? null : { lead: p, all: [p, ...p.members], sets: SETS[p.kind] || [], kids: KIDS.test(p.kind) || /school/.test(p.kind) };
    if (p.state !== 'post' || !p.an || !/talk/.test(p.an.join())) return null; const by = []; for (const q of this.C.staff.values()) if (q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 2.5 && Math.abs(q.y - p.y) < 1.2 && !by.some((o) => o === q)) by.push(q);
    const guests = by.filter((q) => q.role !== 'seller').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)), shop = p.role === 'seller' ? p : by.find((q) => q.role === 'seller');
    if (p.role !== 'seller' && guests.length) return { lead: p, all: [p, ...guests.slice(0, 2)], sets: this.over(TRADE[p.trade] || TRADE[guests[0].trade] || ['any']) }; const who = p.role === 'seller' ? guests[0] : p; return who && shop ? { lead: p, all: [who, shop], sets: ['counter'], only: true } : { lead: p, all: [p], sets: [] };
  }
  // over a cup of tea the office comes along: on weekdays, and the computers in Sector V
  over(s) { const c = this.g.clock; return s[0] !== 'tea' ? s : [...s, ...(c.dow > 0 && c.dow < 6 && c.h > 8.5 && c.h < 21 ? ['office'] : []), ...(this.C.place === 'sector5' ? ['it'] : [])]; }
  pick(G) {
    const st = this.g.story, now = this.g.clock.t, H = st && st.ready ? st.m.heard : this.H || (this.H = {}), kids = G.all.filter((q) => q.body === 'child').length, big = G.kids ? G.all.length : G.all.length - kids, place = this.C.place;
    const fit = (t) => (t.who.some((w) => G.sets.includes(w)) || (!G.kids && !G.only && t.who.includes('any'))) && t.n <= big && (!t.kid || (kids > 0 && !G.kids)) && (!t.where || t.where.includes(place)) && (H[t.id] === undefined || now - H[t.id] > AGAIN || now < H[t.id]) && (st && st.ready ? st.fits(t) : !t.f && !t.h && !t.day && !t.dow);
    let P = this.T.filter(fit); if (!P.length) return null; const own = P.filter((t) => t.where || t.f || t.day), mine = P.filter((t) => !t.who.includes('any')); const r = this.C.rnd(); if (own.length && r < 0.4) P = own; else if (mine.length && r < 0.9) P = mine;
    if (st && st.ready) return st.fresh('chat', P); const t = P[Math.floor(this.C.rnd() * P.length)]; H[t.id] = now; return t;
  }
  sees(q) { const c = this.g.cam, W = this.g.world, y = q.y + this.tall(q) - 0.1, d = [q.x - c.p[0], y - c.p[1], q.z - c.p[2]], l = Math.hypot(...d); if (l < 1) return true; const s = this.g.ui.hud.project([q.x, y, q.z], this.o || (this.o = {})); if (!s || s.z < 0.4 || s.x < -0.06 * innerWidth || s.x > 1.06 * innerWidth) return false; try { return !W.ray(c.p, d.map((v) => v / l), l - 0.35); } catch { return true; } }
  tall(q) { const h = (BODIES[q.body] || BODIES.man).h * q.scale; return q.state === 'post' && /^sit/.test(q.an[0]) ? h * 0.77 : q.state === 'post' && /^squat/.test(q.an[0]) ? h * 0.62 : h; }

  // ---- hands and faces
  rest(q) { const C = this.C; if (q.talk) { q.talk = false; C.setFace(q); } if (q.state === 'post') { const [b, a] = q.an; C.anim(q, b === 'sit_talk' ? 'sit' : b, /talk|laugh/.test(a) ? '' : a); } else if (q.state === 'stand') C.anim(q, q.base, q.umbOn ? 'umbrella' : q.load ? '' : q.arm); }
  act(q, arm) { const C = this.C, b = q.state === 'post' ? (q.an[0] === 'sit_talk' ? 'sit' : q.an[0]) : q.base; if (!q.umbOn && !q.load) C.anim(q, b, arm); }

  // ---- a conversation
  begin(G) {
    const t = this.pick(G); if (!t) { for (const q of G.all) this.rest(q); G.lead.hush = this.time + 6; return; } const kid = G.kids ? null : G.all.find((q) => q.body === 'child'), big = G.kids ? G.all : G.all.filter((q) => q.body !== 'child'), W = { A: big[0], B: big[1], C: big[2], K: kid };
    for (const q of G.all) this.rest(q); this.L.push({ G, t, W, uid: G.all.map((q) => q.uid), i: -1, left: 0.25 + this.C.rnd() * 0.5, now: null, at: { p: [0, 0, 0], h: 1.7 }, b: null });
  }
  shut(c) { if (c.b) c.b.close(); c.b = null; if (c.now) { const q = c.now; c.now = null; if (q.on) this.rest(q); } }
  stop(c) { this.shut(c); const i = this.L.indexOf(c); if (i >= 0) this.L.splice(i, 1); c.G.all.forEach((q, k) => { if (q.on && q.uid === c.uid[k]) this.rest(q); }); c.G.lead.hush = this.time + 5 + this.C.rnd() * 7; }
  end() { while (this.L.length) this.stop(this.L[0]); if (this.g.audio && this.g.audio.talks && this.said) this.g.audio.hold(); this.said = false; }
  put(c) { const q = c.now; if (!q) return; const p = c.at.p; p[0] = q.x; p[1] = q.y; p[2] = q.z; }
  run(c, dt) {
    const G = c.G, l = G.lead, P = this.g.player.p; if (G.all.some((q, k) => !q.on || q.uid !== c.uid[k] || q.state !== l.state) || Math.hypot(l.x - P[0], l.z - P[2]) > FAR) return this.stop(c); if (l.state === 'stand') l.t = Math.max(l.t, 2.5); // nobody walks off in the middle of a sentence
    this.put(c); if (c.fun && (c.fun -= dt) <= 0) { c.fun = 0; for (const q of G.all) if (q !== c.now) { if (c.merry) this.act(q, 'laugh'); } } if ((c.left -= dt) > 0) return;
    if (c.now) { this.shut(c); if (c.i >= c.t.L.length - 1) { if (!c.merry) return this.stop(c); c.left = 1.1; c.i = 99; return; } c.left = 0.28; return; } if (c.i >= c.t.L.length - 1) return this.stop(c);
    const x = c.t.L[++c.i], q = c.W[x.w], g = this.g, st = g.story, text = st && st.ready ? st.fill(x.t) : x.t, S0 = g.ui.settings; if (c.merry) for (const o of G.all) this.rest(o); c.merry = x.fun; c.now = q; q.talk = true; this.C.setFace(q); this.act(q, TALK[Math.floor(this.C.rnd() * 3)]); c.left = secs(text, S0 ? S0.get('textSpeed') : 1); c.fun = x.fun ? c.left * 0.55 : 0;
    if (g.audio && g.audio.talks && this.L[0] === c) try { this.said = true; c.left = Math.max(c.left, +g.audio.voice(`${/woman|slim|matron/.test(q.body) ? 'woman' : q.body === 'child' ? 'kid' : 'man'}_${q.slot}`, text, { p: [q.x, q.y + 1.5, q.z] }) || 0); } catch { /* silent is fine */ }
    c.at.h = this.tall(q); this.put(c); c.b = g.ui.bubble(c.at, text, { keep: true });
  }
  update(dt) {
    this.time += dt; const ok = this.may(); if (!ok && this.L.length) this.end(); for (const c of [...this.L]) this.run(c, dt); if ((this.t -= dt) > 0) return; this.t = 0.3; const P = this.g.player && this.g.player.p, C = this.C; if (!P) return;
    for (const c of this.L) if (c.b && c.now) c.b.hide(!this.sees(c.now)); const N = []; for (const p of C.live) { const d = Math.hypot(p.x - P[0], p.z - P[2]); if (d > EAR || p.lead || (p.state !== 'stand' && p.state !== 'post')) continue; const G = this.circle(p); if (G) N.push({ d, G }); }
    N.sort((a, b) => a.d - b.d); for (const { d, G } of N) { const l = G.lead; if (this.L.some((c) => c.G.all.some((q) => G.all.includes(q)))) continue; if (ok && this.L.length < AT_ONCE && d < NEAR && !(l.hush > this.time) && G.all.length > 1 && G.all.every((q) => q.tx == null) && this.sees(l)) this.begin(G); else for (const q of G.all) if (/talk|laugh/.test(`${q.base} ${q.nowArm}`)) this.rest(q); }
  }
}
