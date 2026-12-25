// The rules of work. Heard of it, applied, called, interview, trial, hired, warned, dismissed or left.
// One steady job at a time (s.job); day work, evening slots and teaching can be done beside it.
//   work.hear(id, how)            a job becomes known
//   work.walkIn(id) / apply(id)   -> { ok, line, interview? }    ask at the door, or by phone and wait for the call
//   const v = work.interview(id)  v.open, v.list[i].q, .a[k].t; v.answer(i, k) -> reply; v.finish() -> { result:'yes'|'maybe'|'no', line, terms }
//   work.judge(id, 0..1)          the same ending for a conversation somebody else has played (g.story.interview gives such a score)
//   work.shift(id, day)           [{ from, to, half }] today's hours, or [] if there is none
//   work.clockIn(id)  work.clockOut(id, { score: 0..100, tips })   a shift played in the JOBS module
//   await work.jump(id)           the same shift as a time-lapse; the score comes from skill, sleep, food and mood
import { DAY, HOUR, dayAt, hourAt, dowOf, dayName, dateShort, fmtH, partsOf } from './clock.js';
import { calDay } from './calendar.js';
import { rainAt } from './weather.js';
import { floodAt } from './water.js';
import { JOBS, CHANNELS, SCAMS } from './jobs_data.js';
import { A } from './interviews_a.js';
import { B } from './interviews_b.js';
import { rs } from './economy.js';
import { sayHour } from './hours.js';

const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 1664525) + Math.imul(b | 0, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
const clamp = (x, a = 0, b = 100) => (x < a ? a : x > b ? b : x), pick = (L, r) => L[Math.min(L.length - 1, Math.floor(r * L.length))];
export const INTERVIEWS = { ...A, ...B };
// The rule of every small office in the city: three late days make half a day's pay.
const HALF_DAY = ['“Three late days make one half day,” says {boss}, writing it down. “I did not invent it. My father did.”', '{boss} holds up three fingers, folds one and a half of them down, and goes back to work.', 'The register is turned round so that you can read it. Another half day. The handwriting is beautiful.'];
export const PUJA_ENVELOPE = 30, GRACE = 0.25;                    // 14 October; a quarter of an hour
// One line for each stage, stored in s.applied[id].say
const SAY = {
  heard: (j, a) => (a.again ? 'They said no, for now' : `Heard of it from ${(CHANNELS[a.how] || CHANNELS.walk).say}`), applied: () => 'Sent. It is their turn', called: () => 'They want to see you this week', interview: () => 'You are talking', trial: (j, a) => `On trial, ${a.left === 1 ? 'one day' : a.left + ' days'} to go`,
  hired: () => 'You work here', warned: () => 'You work here, for the present', dismissed: () => 'It is over', over: () => 'The season is finished', quit: () => 'You left',
};
const DOC = { id: 'your identity card', copy: 'a photocopy of it', pan: 'your PAN card', bank: 'a bank account', marks: 'your mark sheets', photo: 'a passport photograph', police: 'police verification' };

export class Work {
  constructor(sim) { this.sim = sim; this.on = null; }              // on: the shift being worked
  get s() { return this.sim.s; } get x() { return this.sim.x; } get day() { return this.sim.day; }
  job(id) { return JOBS.get(id); }
  current() { return this.s.job ? JOBS.get(this.s.job.id) : null; }
  get load() { return this.on ? this.on.job.load : null; }
  // everything about one job so far
  st(id) { const j = JOBS.get(id); return this.s.applied[j.id] || null; }
  stage(id) { const a = this.st(id); return a ? a.stage : null; }
  set(id, stage, extra = {}) { const j = JOBS.get(id), a = this.s.applied[j.id] || (this.s.applied[j.id] = { stage: '', t: 0 }); Object.assign(a, extra); a.say = (SAY[stage] || (() => ''))(j, a); if (a.stage !== stage) { a.stage = stage; a.t = this.sim.t; this.sim.emit('job:stage', { id: j.id, stage, title: j.title }); } return a; }
  rec(id) { const j = JOBS.get(id); return this.s.jobs[j.id] || (this.s.jobs[j.id] = { skill: 0, shifts: 0, best: 0 }); }

  // ---------------------------------------------------------------- finding work
  hear(id, how = 'walk') { const j = JOBS.get(id); if (!j) return null; const a = this.st(j.id), first = !a; if (first) this.set(j.id, 'heard', { how }); return { id: j.id, job: j, first, line: (CHANNELS[how] || CHANNELS.walk).line }; }
  open(id, day = this.day) { const j = JOBS.get(id); if (!j) return false; return !j.season || (day >= j.season[0] && day <= j.season[1] - (j.id === 'kumartuli_helper' ? 2 : 3)) || (j.season && day > 60 && calDay(day).m === 9); }
  // Up to n jobs this channel can tell you about today that you have not heard of. near = [x, z] puts close ones first.
  leads(how, { n = 2, near = null } = {}) { const L = JOBS.filter((j) => j.find.includes(how) && !this.st(j.id) && this.open(j.id)); L.sort((a, b) => (near ? Math.hypot(a.x - near[0], a.z - near[1]) - Math.hypot(b.x - near[0], b.z - near[1]) : hash(seedOf(a.id), this.day) - hash(seedOf(b.id), this.day))); return L.slice(0, n).map((j) => this.hear(j.id, how)); }
  // The phone app: a page of adverts, changing daily, a false one among them now and then.
  adverts(day = this.day) { const L = JOBS.filter((j) => j.find.includes('app') && this.open(j.id, day)).sort((a, b) => hash(seedOf(a.id), day) - hash(seedOf(b.id), day)).slice(0, 5).map((j) => ({ id: j.id, title: j.title, from: j.shop, pay: this.payLine(j), area: j.area, body: j.line, scam: false })); if (hash(day, 77) < 0.55) { const s = SCAMS[Math.floor(hash(day, 78) * SCAMS.length)]; L.splice(1 + Math.floor(hash(day, 79) * L.length), 0, { ...s, scam: true, area: '' }); } return L; }
  payLine(id) { const j = JOBS.get(id); return j.id === 'private_tutor' ? '₹800 a subject, monthly' : j.id === 'delivery_rider_bicycle' ? '₹350 to 650 a day, both shifts' : j.per === 'day' ? `${rs(j.pay)} a day` : `${rs(j.pay)} a month`; }
  // Falling for one of the false ones. Returns what it cost and what you know now.
  scam(id) { const s = SCAMS.find((q) => q.id === id); if (!s) return null; const lost = Math.min(s.asks, this.s.cash + this.s.bank); if (lost) this.sim.eco.pay(lost, s.from); this.sim.feel.need('mood', -10, 'Cheated'); this.x.scams = [...(this.x.scams || []), id]; return { lost, line: s.tell + ' ' + s.right }; }

  // ---------------------------------------------------------------- asking for it
  missing(id) { const j = JOBS.get(id), d = this.s.docs, L = []; for (const k of j.docs) if ((k === 'copy' && !(d.photocopies > 0)) || (k === 'photo' && !(d.photos > 0)) || (k === 'marks' && d.marks === false) || (k === 'pan' && d.pan === false)) L.push(DOC[k]); if (j.cv && !(d.cv > 0)) L.push('a printed CV'); for (const k of j.items || []) if (!this.sim.inv.has(k) && !(k === 'bicycle' && this.x.cycleUntil > this.sim.t)) L.push(k === 'bicycle' ? 'a bicycle' : k); if (j.needPhone && !this.sim.inv.online()) L.push('a phone with data'); return L; }
  goodHour(id, t = this.sim.t) { const h = hourAt(t), j = JOBS.get(id); if (j.always || j.per === 'day') return true; const r = j.rush.some(([a, b]) => h >= a && h < b); return !r; }
  // Walking in and asking. -> { ok, line, interview } ok: they will talk to you now
  walkIn(id) {
    const j = JOBS.get(id), t = this.sim.t; if (!j) return { ok: false, why: 'unknown', line: 'Nobody is hiring here.' }; this.hear(j.id, 'walk'); const a = this.st(j.id); if (!this.open(j.id)) return { ok: false, why: 'season', line: 'The season is over. Ask again next year; they mean it.' }; if (a && a.stage === 'hired') return { ok: false, why: 'have', line: 'You work here.' }; if (a && a.again && t < a.again) return { ok: false, why: 'wait', line: `They remember you. “Come on ${dayName(dayAt(a.again))}.”` }; if (j.play === 'jump' && j.wait && !(a && a.stage === 'called')) return this.apply(j.id);
    if (j.id === 'call_centre_trainee' || j.id === 'data_entry_operator') { if (!(a && a.stage === 'called')) return this.apply(j.id); } const c = calDay(this.day); if (j.per === 'month' && !this.shift(j.id).length && !(a && a.stage === 'called')) return { ok: false, why: 'shut', line: c.puja ? 'Shut. A paper garland hangs over the shutter.' : 'Shut today.' };
    if (!this.goodHour(j.id) && !(a && a.stage === 'called')) return { ok: false, why: 'busy', line: `You have come in the middle of the rush. “Later!” ${this.quiet(j)}` }; const m = this.missing(j.id).filter((q) => q !== 'a photocopy of it'); if (m.length && (j.items || j.cv)) return { ok: false, why: 'papers', missing: m, line: `They want ${m.join(' and ')}.` }; return { ok: true, interview: true, line: CHANNELS.walk.line };
  }
  quiet(j) { const b = CHANNELS.walk.best.find(([a]) => a > this.sim.h) || CHANNELS.walk.best[0]; return `Try at ${sayHour(b[0])}.`; }
  // By phone or on paper. The call comes a day or a few later, at a civil hour (event job:call).
  apply(id, ad = null) {
    const j = JOBS.get(id), t = this.sim.t; if (!j || (ad && ad.scam)) return { ok: false, why: ad && ad.scam ? 'scam' : 'unknown', line: ad && ad.scam ? 'A very friendly voice picks up before it has rung. It asks for money before it asks your name.' : 'It rings for a long time in an empty room.' }; if (!this.sim.inv.canCall()) return { ok: false, why: 'phone', line: 'Your pack has run out. Calls come in. Nothing goes out.' };
    const a = this.st(j.id); if (a && ['applied', 'called', 'trial', 'hired', 'warned'].includes(a.stage)) return { ok: false, why: 'have', line: a.stage === 'applied' ? 'You have applied. Now it is their turn.' : 'It is already in hand.' }; if (a && a.again && t < a.again) return { ok: false, why: 'wait', line: `Not before ${dayName(dayAt(a.again))}.` }; if (!this.open(j.id)) return { ok: false, why: 'season', line: 'The vacancy is closed.' };
    const m = this.missing(j.id); if (m.length) return { ok: false, why: 'papers', missing: m, line: `It asks for ${m.join(' and ')}.` }; const [lo, hi] = j.wait || [0, 1], d = lo + Math.floor(hash(seedOf(j.id), this.day) * (hi - lo + 1)); let on = this.day + Math.max(d, this.sim.h > 14 ? 1 : 0); while (calDay(on).dow === 0 || calDay(on).public) on++; if (j.cv) this.s.docs.cv = Math.max(0, this.s.docs.cv - 1); this.set(j.id, 'applied', { how: (a && a.how) || 'app', call: on * DAY + (10.5 + 5 * hash(seedOf(j.id), on)) * HOUR, again: 0 }); return { ok: true, line: j.id === 'station_cleaner' ? 'The papers go to the police station. The police station will look at them when it looks at them.' : 'Sent. A small grey tick.' };
  }

  // ---------------------------------------------------------------- the interview
  interview(id) {
    const j = JOBS.get(id), I = INTERVIEWS[j.id], seed = seedOf(j.id) + ((this.st(j.id) || {}).tries || 0) * 101, qs = I.ask.map((q, i) => ({ q, i })), n = Math.min(4, qs.length); this.set(j.id, 'interview'); if (qs.length > n) { qs.sort((a, b) => hash(seed, a.i) - hash(seed, b.i)); qs.length = n; qs.sort((a, b) => a.i - b.i); }
    const list = qs.map(({ q, i }) => { const a = q.slice(1).map((r, k) => ({ t: r[0], v: r[1], r: r[2], o: hash(seed + i, k) })).sort((p, r) => p.o - r.o); return { q: q[0], a }; }); let got = 0, asked = 0; const look = this.sim.inv.look(); this.lastList = list;
    return {
      job: j, open: I.open, boss: j.bossName, bossId: j.boss, look, list: list.map((q) => ({ q: q.q, a: q.a.map((a) => ({ t: a.t })) })), task: I.task,
      answer: (i, k) => { const a = list[i].a[k]; got += a.v; asked++; return a.r; },
      // what they saw before you said a word
      dress: () => { const v = look.v; return v < j.smart - 12 ? 'Before you have said a word, the shirt has.' : v > j.smart + 30 ? 'You are better dressed than the work. It is noticed, not unkindly.' : ''; },
      finish: () => this.judge(j.id, asked ? got / (2 * asked) : 0.5),
    };
  }
  // talk 0..1: how well the conversation went. Clothes, clean hands, a friend's word and an earlier try count as well.
  judge(id, talk) {
    const j = JOBS.get(id), I = INTERVIEWS[j.id], st = this.st(j.id) || this.set(j.id, 'interview'), look = this.sim.inv.look().v, rush = this.day <= 25 && ['cloth', 'clay', 'pandal', 'sweets'].includes(j.word);
    const k = talk + clamp((look - j.smart) / 60, -0.22, 0.1) + (j.clean && this.s.clean < j.clean ? -0.12 : 0) + 0.1 * (st.tries || 0) + (['raja', 'nafisa', 'mashima', 'friend'].includes(st.how) ? 0.1 : 0) + (rush ? 0.06 : 0), result = k >= 0.62 ? 'yes' : k >= 0.36 ? 'maybe' : 'no';
    if (result === 'no') { const n = (st.tries || 0) + 1; this.set(j.id, 'heard', { tries: n, again: this.sim.t + (2 + 2 * hash(seedOf(j.id) + n * 101, 5)) * DAY }); this.sim.feel.need('mood', -4, 'Turned down'); return { result, k, line: I.no }; }
    return { result, k, terms: I.terms, line: I[result], ...this.take(j.id, result, k) };
  }
  // After a yes: a trial, or straight in. Returns when to come.
  take(id, result, k = 0.6) { const j = JOBS.get(id), days = j.casual && calDay(this.day).puja ? 0 : result === 'yes' ? Math.max(0, j.trialDays - (k > 0.95 ? 1 : 0)) : j.trialDays + 1;   // on Puja nights nobody has time for trials
    if (j.docs.includes('copy')) this.s.docs.photocopies = Math.max(0, this.s.docs.photocopies - 1); if (j.docs.includes('photo')) this.s.docs.photos = Math.max(0, this.s.docs.photos - 1); if (!days || j.id === 'koley_loader') { this.hire(j.id, k); } else this.set(j.id, 'trial', { left: days, k }); const n = this.nextShift(j.id); return { trial: days, from: n && n.from, when: n ? n.when : '' }; }
  hire(id, k = 0.6) {
    const j = JOBS.get(id), r = this.rec(j.id); r.skill = Math.max(r.skill, 0.1 + 0.15 * k); r.pay = r.pay || j.pay; if (!j.casual) { if (this.s.job && this.s.job.id !== j.id) this.quit(this.s.job.id, { quiet: true }); this.s.job = { id: j.id, since: this.sim.t, shifts: 0, late: 0, score: 0, paidTo: this.sim.t }; } this.set(j.id, 'hired', { strikes: 0, late: 0 }); this.sim.feel.need('mood', 10, 'Work'); this.sim.emit('job:hired', { id: j.id, title: j.title, casual: j.casual, line: j.say + '.' }); if (this.sim.housing && j.night) this.sim.housing.tell('night shift'); return r;
  }

  // ---------------------------------------------------------------- hours
  // Today's parts for a job: [{ from, to, i, half }] in game seconds. Off days, holidays, rain and Puja are all taken care of.
  shift(id, day = this.day) {
    const j = JOBS.get(id); if (!j) return []; const c = calDay(day), rec = this.s.jobs[j.id], fest = day >= 34 && day <= 37; if (j.season && (day < j.season[0] || day > j.season[1]) && !(day > 330)) return []; if (j.shutDays && day >= j.shutDays[0] && day <= j.shutDays[1]) return []; let P = j.parts;
    if (j.days && !j.days.includes(c.dow)) return []; if (Array.isArray(j.off) && j.off.includes(c.dow) && !(j.per === 'month' && j.noOff && day >= j.noOff[0] && day <= j.noOff[1])) return []; if (j.off === 'rota' && c.dow === j.rotaDay && !fest && !(j.noOff && day >= j.noOff[0] && day <= j.noOff[1])) return []; if (j.off === 'rota2' && (c.dow === j.rotaDay || c.dow === (j.rotaDay + 1) % 7)) return [];
    if (j.dryOnly && this.rainedOff(day)) return []; const w = j.word;
    if (['books', 'dtp', 'godown', 'data', 'peon'].includes(w) && (fest || day === 38 || (day === 33 && w !== 'godown') || (c.public && ['data', 'peon'].includes(w)))) return []; if (w === 'coffee' && (fest || day === 38)) return []; if (w === 'cloth' && day >= 35 && day <= 38) return []; if (w === 'tea' && c.office < 0.3 && !fest) return []; if (w === 'tea' && fest) P = [[18, 26]]; if (w === 'clay' && day >= 21 && day <= 31 && rec && rec.shifts >= 6 && day % 3 === 0) P = [...P, [21, 25]]; if (w === 'sweets' && day === 37) P = [[7, 22.5]];
    if (w === 'calls' && fest && !(this.x.pujaNights || []).includes(day)) return []; if (j.late && day >= 19 && day <= 31) P = P.map(([a, b], i) => (i === P.length - 1 ? [a, b + j.late] : [a, b])); if (day === 33) P = P.map(([a, b]) => [a, Math.min(b, 17)]).filter(([a, b]) => b - a > 1.5 && a < 16);
    return P.map(([a, b], i) => ({ from: day * DAY + a * HOUR, to: day * DAY + b * HOUR, i, half: j.half, h: b - a, day }));
  }
  rainedOff(day) { let s = 0; for (let h = 7; h < 19; h += 0.5) s += rainAt(day * DAY + h * HOUR) > 0.24 ? 0.5 : 0; return s >= 3; }
  // the next one: { from, to, t, when: 'Tomorrow at 06:00', line }. Without an id: the steady job, or else the first thing promised.
  nextShift(id, t = this.sim.t) {
    if (!id) { const L = this.mine().map((k) => this.nextShift(k, t)).filter(Boolean).sort((a, b) => a.from - b.from); return (this.s.job && this.nextShift(this.s.job.id, t)) || L[0] || null; }
    const d0 = dayAt(t); for (let d = d0; d < d0 + 14; d++) for (const p of this.shift(id, d)) if (p.from > t - 0.25 * HOUR) { const when = `${d === d0 ? 'Today' : d === d0 + 1 ? 'Tomorrow' : dayName(d)} at ${fmtH(hourAt(p.from))}`; return { ...p, id: JOBS.get(id).id, t: p.from, when, line: `${JOBS.get(id).title}: ${when.toLowerCase().replace(/^(\w+day)/, (w) => (w === 'today' ? w : w[0].toUpperCase() + w.slice(1)))}.` }; } return null;
  }
  mine() { return Object.keys(this.s.applied).filter((id) => ['hired', 'trial', 'warned'].includes(this.s.applied[id].stage)); }
  // the part you could start now: from 45 minutes before it begins until an hour before it ends
  now(id, t = this.sim.t) { for (const d of [dayAt(t), dayAt(t) - 1]) for (const p of this.shift(id, d)) if (t >= p.from - 0.75 * HOUR && t < p.to - HOUR) return p; return null; }
  // for the phone's calendar and the notebook: what you have promised today
  today(day = this.day) { const L = []; for (const id of this.mine()) for (const p of this.shift(id, day)) L.push({ id, title: JOBS.get(id).title, ...p, must: !JOBS.get(id).casual }); return L.sort((a, b) => a.from - b.from); }

  // ---------------------------------------------------------------- working
  clockIn(id) {
    const j = JOBS.get(id), t = this.sim.t, a = this.st(j.id); if (this.on) return { ok: false, why: 'busy', line: 'One job at a time.' }; if (!a || !['trial', 'hired', 'warned'].includes(a.stage)) return { ok: false, why: 'not', line: 'You do not work here. Yet.' }; const p = this.now(j.id); if (!p) { const n = this.nextShift(j.id); return { ok: false, why: 'early', line: n ? `Not now. ${n.day === this.day ? 'Today' : dayName(n.day)} at ${sayHour(hourAt(n.from))}.` : 'There is no work here for the present.' }; }
    const miss = (j.items || []).filter((k) => !this.sim.inv.has(k) && !(k === 'bicycle' && this.x.cycleUntil > t)); if (miss.length) return { ok: false, why: 'item', line: 'You need a bicycle. Netai hires them out at fifty a day.' }; const late = Math.max(0, (t - Math.max(p.from, (a.t || 0) + 0.6 * HOUR)) / HOUR), isLate = late > GRACE; this.on = { id: j.id, job: j, part: p, t0: t, late: isLate ? late : 0, trial: a.stage === 'trial' }; let line = '';
    if (isLate) { a.late = (a.late || 0) + 1; a.lateN = (a.lateN || 0) + 1; if (this.s.job && this.s.job.id === j.id) this.s.job.late++; const third = j.per === 'month' && a.lateN % 3 === 0; if (third) this.on.cut = 0.5; line = third ? HALF_DAY[(a.lateN / 3 - 1) % HALF_DAY.length].replace('{boss}', j.bossName) : this.lateLine(j, late, a.late); this.sim.emit('job:late', { id: j.id, min: Math.round(late * 60), n: a.lateN, cut: this.on.cut || 0, line }); if (a.stage !== 'trial' && a.lateN % 5 === 0) this.strike(j); } this.sim.emit('job:start', { id: j.id, day: p.day, part: p.i, sim: true }); return { ok: true, part: p, late: this.on.late, line };
  }
  lateLine(j, h, n) { const m = Math.round(h * 60); return n >= 4 ? `${j.bossName} does not say anything. That is worse.` : n >= 2 ? `“Again,” says ${j.bossName}, to the clock.` : pick([`“${m} minutes,” says ${j.bossName}. “I counted them for you.”`, `${j.bossName} looks at you, then at the wall where a clock would be if it were still there.`], hash(this.day, 4)); }
  // score 0..100 (0..1 is understood). Ends the shift, pays or notes the pay, teaches you something.
  clockOut(id, { score = 60, tips = null, left = false, quiet = false } = {}) {
    const on = this.on, j = JOBS.get(id || (on && on.id)); if (!on || !j || on.id !== j.id) return null; this.on = null; if (score <= 1 && score > 0) score *= 100; score = clamp(Math.round(score)); const t = this.sim.t, r = this.rec(j.id), a = this.st(j.id), full = this.shift(j.id, on.part.day), hours = clamp((Math.min(t, on.part.to) - Math.max(on.t0, on.part.from)) / HOUR, 0, 24), tot = full.reduce((q, p) => q + p.h, 0) || 8, k = clamp(hours / Math.max(1, on.part.h - 0.3), 0, 1), out = { id: j.id, title: j.title, score, pay: 0, tips: 0, due: 0, hours, promo: null, line: '' };
    const wage = this.wage(j, on.part.day, r) * (j.slot ? 1 : on.part.h / (j.word === 'clay' && on.part.i === 2 ? 11 : j.word === 'tea' && on.part.day >= 34 && on.part.day <= 37 ? on.part.h : j.parts.reduce((q, p) => q + p[1] - p[0], 0))) * k;
    if (on.trial) { out.pay = Math.round(((j.trialPay || 0) * (j.half ? 1 : on.part.h / j.parts.reduce((q, p) => q + p[1] - p[0], 0))) / 10) * 10; if (out.pay) this.sim.eco.earn(out.pay, `${j.title}, trial day`); if (on.part.i === full.length - 1 || j.half) this.trialDone(j.id, score, out); }
    else if (j.payday === 'day') { out.pay = Math.round(wage / 5) * 5; if (out.pay) this.sim.eco.earn(out.pay, j.title); } else { const O = this.x.owed || (this.x.owed = {}); O[j.id] = Math.max(0, (O[j.id] || 0) + wage - (on.cut || 0) * this.wage(j, on.part.day, r)); out.due = Math.round(O[j.id]); }
    const tip = tips ?? (j.tips ? Math.round((j.tips * (0.35 + 0.9 * (score / 100)) * (on.part.h / tot) * (calDay(on.part.day).puja ? 1.8 : 1) * (0.7 + 0.6 * hash(this.day, seedOf(j.id)))) / 5) * 5 : 0) + (j.commission && on.part.day >= 5 && on.part.day <= 34 ? Math.round((j.commission * (score / 100) * (on.part.h / tot)) / 5) * 5 : 0); if (tip) { out.tips = this.sim.eco.earn(tip, j.commission ? 'Commission' : 'Tips'); }
    r.skill = clamp(r.skill + (1 - r.skill) * 0.055 * (j.skillUp || 1) * (0.4 + score / 100) * (on.part.h / tot), 0, 1); r.best = Math.max(r.best, score); r.avg = r.avg === undefined ? score : r.avg * 0.85 + score * 0.15; if (on.part.i === 0 || j.half) { r.shifts++; this.s.stats.shifts = (this.s.stats.shifts || 0) + 1; if (this.s.job && this.s.job.id === j.id) { this.s.job.shifts++; } } if (this.s.job && this.s.job.id === j.id) this.s.job.score = Math.round(r.avg); (this.x.lastWork || (this.x.lastWork = {}))[j.id] = on.part.day * 10 + on.part.i; if (a && a.late && score > 75 && hash(this.day, 6) < 0.4) a.late = Math.max(0, a.late - 0.5);
    if (!on.trial && !left) { out.promo = this.promote(j, r); out.bonus = this.settle(j.id, true); if (!out.bonus) out.food = this.khoraki(j); } this.sim.feel.need('mood', (score - 55) / 9 + (j.joy || 0) * (on.part.h / tot) * (j.joy > 0 ? score / 70 : 1), j.title); out.line = this.x.nod === on.part.day && score < 62 ? pick([`You slept for a minute standing up. ${j.bossName} saw, and moved you to where the light was better.`, `“Go home,” says ${j.bossName}. “Not to the river, not to a friend. Home. Bed.”`, 'At four o’clock you dreamt that you were working. You were, more or less.'], hash(this.day, 12)) : this.endLine(j, score); this.x.lastShift = t; const E = { id: j.id, pay: out.pay, tips: out.tips, score, day: on.part.day, part: on.part.i, sim: true, promo: out.promo, line: out.line }; if (quiet) this.sim.miles.see('job:end', E); else this.sim.emit('job:end', E); return out;
  }
  // Food money. A boss who pays by the month does not let a hand go hungry until the seventh: a little of your own wages, most evenings, unasked.
  khoraki(j) {
    const m = this.s.cash + this.s.bank, have = this.owed(j.id); if (j.per !== 'month' || m >= 90 || have < 120 || this.x.foodDay === this.day) return 0; this.x.foodDay = this.day; const n = 100; this.x.owed[j.id] -= n; this.sim.eco.earn(n, 'Food money, from the wages');
    const line = pick([`${j.bossName} looks at you for some time, then opens the drawer. A hundred rupees. “It is your own money,” you are told. “It is only early.”`, `“Have you eaten?” says ${j.bossName}, who has not asked before. A hundred, folded small, out of your own wages.`, `A hundred rupees is lying on the stool where you left your bag. ${j.bossName} is studying the ceiling.`], hash(this.day, 21)); this.sim.emit('job:food', { id: j.id, amount: n, line }); this.sim.feel.need('mood', 3, 'Food money'); return n;
  }
  endLine(j, s) { const L = s > 85 ? [`${j.bossName} says nothing and gives you the good stool.`, 'Your hands knew what to do before you did. You only noticed afterwards.', `“You will do,” says ${j.bossName}. From here, that is a medal.`] : s > 62 ? ['A day like a day. Nothing broken, nothing brilliant.', 'You are tired in the right places.', `“Tomorrow,” says ${j.bossName}, which means yes.`] : s > 40 ? ['You were half a step behind all day.', `${j.bossName} did twice what you did and was kind enough not to mention it more than three times.`] : ['Some days the floor comes up to meet you.', `“Sleep,” says ${j.bossName}. “Whatever this was, sleep.”`]; return pick(L, hash(Math.floor(this.sim.t / 3600), seedOf(j.id))); }
  // what a full day (or slot) brings at present
  wage(j, day, r = this.rec(j.id)) { let w = r.pay || j.pay; if (j.steps) for (const [n, p] of j.steps) if (r.shifts >= n) w = Math.max(w, p); if (j.per === 'month') w /= 26; if (j.training && r.shifts < j.training.shifts) w *= j.training.k; const c = calDay(day); if (j.pujaPay && c.puja && day >= 34) w *= j.pujaPay; if (j.word === 'tea' && day >= 34 && day <= 37) w = 450; if (j.rainPay && this.wetSlot(day)) w *= j.rainPay; if (j.word === 'rider' && c.puja) w *= 1.2; return w; }
  wetSlot(day) { const h = this.sim.h; return rainAt(this.sim.t) > 0.1 || rainAt(day * DAY + (h - 1.5) * HOUR) > 0.15; }
  trialDone(id, score, out) { const j = JOBS.get(id), a = this.st(j.id); a.sum = (a.sum || 0) + score; a.n = (a.n || 0) + 1; a.left--; if (a.left > 0) { out.line = `${a.left === 1 ? 'One more day' : a.left + ' more days'} on trial.`; return; } if (a.sum / a.n >= 38) { this.hire(j.id, a.k); out.hired = true; out.line = INTERVIEWS[j.id].terms; } else { this.set(j.id, 'heard', { again: this.sim.t + 4 * DAY, tries: 1, sum: 0, n: 0 }); out.hired = false; out.line = INTERVIEWS[j.id].no; } }
  promote(j, r) { const n = r.step || 0, p = j.promo[n]; if (!p || r.shifts < p.shifts || (r.avg || 0) < p.score) return null; r.step = n + 1; r.pay = p.pay; r.title = p.title; this.sim.feel.need('mood', 8, p.title); this.sim.emit('job:promo', { id: j.id, title: p.title, pay: p.pay, line: p.line }); return p; }

  // ---------------------------------------------------------------- the same day as a time-lapse
  // How well a shift would go, 0..100, if you did not play it yourself.
  guess(id) { const j = JOBS.get(id), r = this.rec(j.id), m = this.sim.feel.mods(), n = hash(this.day * 7 + Math.floor(this.sim.h / 4), seedOf(j.id)); return clamp((44 + 42 * r.skill + 14 * (n - 0.5)) * m.work + 5 * (m.charm - 0.7) * 10 * (['cloth', 'calls', 'coffee', 'sweets'].includes(j.word) ? 0.5 : 0.2) - (this.on && this.on.late ? 6 : 0) - (this.x.nod === this.day ? 10 : 0)); }
  // lunch: 'auto' buys something sensible, 'none', or a food id. Meals that come with the job are eaten in any case.
  async jump(id, { lunch = 'auto', real } = {}) {
    const j = JOBS.get(id), g = this.clockIn(j.id); if (!g.ok) return g; const p = g.part, S = this.sim, stops = []; for (const [f, h] of j.meals) { const at = p.day * DAY + h * HOUR; if (at > S.t && at < p.to) stops.push([at, () => S.feel.eat(S.foods.get(f))]); } if (lunch !== 'none') { const at = p.day * DAY + 13.4 * HOUR, fed = j.meals.some(([f, h]) => S.foods.get(f).meal > 40 && h > 10.5 && h < 16); if (!fed && at > S.t && at < p.to + 900) stops.push([Math.min(at, p.to - 60), () => this.lunch(lunch)]); } stops.sort((a, b) => a[0] - b[0]); const total = p.to - S.t, rt = real ?? clamp(3.5 + total / HOUR / 3, 3.5, 7);
    for (const [at, fn] of stops) { const d = at - S.t; if (d > 0) await S.clock.skip(d, { why: 'work', real: (rt * d) / total }); fn(); } const left = p.to - S.t; if (left > 0) await S.clock.skip(left, { why: 'work', real: (rt * left) / total }); const o = this.clockOut(j.id, { score: this.guess(j.id) }); return { ok: true, late: g.late, lateLine: g.line, ...o };
  }
  lunch(what = 'auto') { const S = this.sim, m = this.s.cash; if (this.s.hunger > 78) return null; const L = what !== 'auto' ? [what] : m > 1500 ? ['veg_rice', 'ruti_torkari', 'muri'] : m > 250 ? ['maa_ahar', 'ghugni', 'muri'] : ['maa_ahar', 'muri']; for (const f of L) { const r = S.inv.buy(f, { force: f !== 'maa_ahar' }); if (r.ok) return r; } return null; }

  // ---------------------------------------------------------------- pay
  // Bank wages arrive by themselves; cash wages are counted into your hand at the end of a shift.
  settle(id, atWork = false) {
    const j = JOBS.get(id), O = this.x.owed || (this.x.owed = {}), day = this.day, p = partsOf(day); if (!j || j.payday === 'day' || !(O[j.id] > 0) || (j.to === 'cash' && !atWork)) return null; const P = this.x.payDone || (this.x.payDone = {}); let due = 0, why = '', key = '';
    const A = this.x.owedAt || (this.x.owedAt = {});
    if (j.payday === 'week') { key = 'w' + Math.floor((day + 1) / 7); if (dowOf(day) !== 1 && !(P[j.id] && P[j.id] !== key && dowOf(day) > 1)) return null; if (P[j.id] === key) return null; due = O[j.id]; why = 'week'; }
    else if (j.payday === 'tutor') { key = day >= 28 && day <= 30 ? 'puja' : 'm' + p.m; if (!((p.d >= 1 && p.d <= 3) || key === 'puja') || P[j.id] === key) return null; due = O[j.id]; why = key === 'puja' ? 'before Puja' : 'month'; }
    else if (day >= PUJA_ENVELOPE && day <= 33 && P[j.id] !== 'puja' && j.word !== 'calls') { key = 'puja'; O[j.id] += this.holidays(j) * this.wage(j, day); due = O[j.id]; why = 'Puja envelope'; } else if (j.word === 'calls' && day >= PUJA_ENVELOPE && day <= 33 && P[j.id] !== 'puja') { key = 'puja'; O[j.id] += this.holidays(j) * this.wage(j, day); due = O[j.id]; why = 'October, early'; } else if (p.d >= 7 && p.d <= 12 && P[j.id] !== 'm' + p.m) { key = 'm' + p.m; const last = A[j.id] && A[j.id].m === p.m ? A[j.id].v : O[j.id]; due = Math.min(O[j.id], last); why = 'month'; } else return null;
    const adv = Math.min(this.x.adv && this.x.adv[j.id] ? this.x.adv[j.id] : 0, due); if (adv) { this.x.adv[j.id] -= adv; due -= adv; O[j.id] -= adv; } due = Math.round(due / 5) * 5; P[j.id] = key; O[j.id] = Math.max(0, O[j.id] - due); const bonus = key === 'puja' && j.bonus ? Math.round((j.bonus * clamp(0.35 + this.rec(j.id).shifts / 24, 0.4, 1) * (0.8 + 0.4 * ((this.rec(j.id).avg || 60) / 100))) / 50) * 50 : 0; if (due > 0) this.sim.eco.earn(due, `${j.title}, ${why === 'month' ? 'wages' : why}`, { to: j.to }); if (bonus) this.sim.eco.earn(bonus, 'Puja bonus', { to: j.to }); if (this.s.job && this.s.job.id === j.id) this.s.job.paidTo = this.sim.t;
    const line = why === 'October, early' ? `October’s salary, in the middle of October. ${rs(due)}, and a cartoon of a drum. November is going to be very long, but November is not here.` : key === 'puja' ? `${j.bossName} hands round the envelopes. ${rs(due + bonus)}${this.holidays(j) > 2 ? ', the holidays included' : ''}, and a box of sweets that weighs about the same.` : j.to === 'cash' ? `${j.bossName} counts it twice. You count it once, in your head, and again on the stairs. ${rs(due)}.` : `${rs(due)} credited. The most beautiful grammar in the language.`; this.sim.emit('job:pay', { id: j.id, amount: due, bonus, why, line, first: !this.x.firstPay }); this.x.firstPay = this.x.firstPay || this.sim.t; this.sim.feel.need('mood', 9, 'Pay day'); return { due, bonus, line };
  }
  // Monthly people are paid for the Puja days on which the shop is shut (18 to 21 October).
  holidays(j) { return j.per === 'month' ? [34, 35, 36, 37].filter((d) => !this.shift(j.id, d).length).length : 0; }
  // earned and not yet in your hand: { amount, day, in, line } or null
  payDue(id) { const j = JOBS.get(id || (this.s.job && this.s.job.id)); if (!j || j.payday === 'day') return null; const n = this.nextPay(j.id), v = this.owed(j.id); if (!n) return null; return { amount: v, day: n.day, in: n.in, line: v > 0 ? `${rs(v)} earned so far. ${j.payday === 'week' ? 'Paid on Monday' : `Paid ${n.in < 1 ? 'today' : n.in === 1 ? 'tomorrow' : 'on ' + dateShort(n.day)}`}.` : `First pay ${n.in < 1 ? 'today' : 'on ' + dateShort(n.day)}.` }; }
  owed(id) { const j = JOBS.get(id); return Math.round((this.x.owed || {})[j.id] || 0); }
  nextPay(id) { const j = JOBS.get(id || (this.s.job && this.s.job.id)); if (!j) return null; for (let d = this.day; d < this.day + 40; d++) { const p = partsOf(d); if ((j.payday === 'day' && this.shift(j.id, d).length) || (j.payday === 'week' && dowOf(d) === 1 && d > this.day) || (j.payday === 'tutor' && (p.d === 1 || d === 28) && d > this.day) || (j.payday === 'month' && ((p.d === 7 && (this.x.payDone || {})[j.id] !== 'm' + p.m) || (d === PUJA_ENVELOPE && (this.x.payDone || {})[j.id] !== 'puja')))) return { day: d, in: d - this.day, about: this.owed(j.id) }; } return null; }
  // Part of what you have already earned, before its day. Once a month, and it is remembered.
  advance(amount) { const j = this.current(), have = j ? this.owed(j.id) : 0, m = partsOf(this.day).m; if (!j) return { ok: false, line: 'There is nobody to ask.' }; if (this.x.advM === m) return { ok: false, line: `“You asked this month,” says ${j.bossName}. “I remember, because I gave it.”` }; const max = Math.floor((have * 0.5) / 100) * 100, r = this.rec(j.id); if (max < 200 || (r.avg || 50) < 45) return { ok: false, line: `“Work first,” says ${j.bossName}. “Then we shall both have something to talk about.”` }; const n = Math.min(amount || max, max); this.x.advM = m; const V = this.x.adv || (this.x.adv = {}); V[j.id] = (V[j.id] || 0) + n; this.sim.eco.earn(n, 'Advance on wages'); this.sim.feel.need('mood', -2, 'Asking'); return { ok: true, amount: n, line: pick([`${j.bossName} opens the drawer without a word and closes it without a word. ${rs(n)}.`, `“Everybody’s mother is ill in the last week of the month,” says ${j.bossName}, counting. “Give yours my respects.”`], hash(this.day, 8)) }; }

  // ---------------------------------------------------------------- lateness, absence, leaving
  excuse(id, why = 'ill') { const j = JOBS.get(id || (this.s.job && this.s.job.id)); if (!j) return null; const E = this.x.excuse || (this.x.excuse = {}), m = partsOf(this.day).m, k = j.id + m; E[k] = (E[k] || 0) + 1; const on = this.nextShift(j.id); if (on) E[j.id + '@' + on.day] = why; return { ok: E[k] <= 2, line: E[k] <= 2 ? `“Stay in bed,” says ${j.bossName}. “Drink something hot. Do not come and give it to everybody.”` : `“Ill,” says ${j.bossName}. “Again.” You can hear the shop going on behind the silence.` }; }
  // called once a day at 05:00 for the day before: who was expected and did not come
  absent(day) {
    for (const id of this.mine()) { const q = JOBS.get(id); if (q.season && day >= q.season[1] && day < q.season[1] + 60) this.over(q); }
    const j = this.current(); if (!j) return; const a = this.st(j.id), P = this.shift(j.id, day); if (!P.length || dayAt(this.s.job.since) >= day) return; const lw = (this.x.lastWork || {})[j.id] ?? -1; if (Math.floor(lw / 10) === day) return; const E = this.x.excuse || {}, ok = E[j.id + '@' + day] && E[j.id + partsOf(day).m] <= 2; if (ok) return; const flood = floodAt(j.x, j.z, day * DAY + 12 * HOUR) > 0.25; if (flood) { this.sim.emit('job:late', { id: j.id, n: a.strikes || 0, line: `Nobody came yesterday. ${j.bossName} waded in alone, found eleven inches of water, and waded home.` }); return; }
    this.strike(j, true);
  }
  // Seasonal work ends by itself, and well.
  over(j) {
    this.set(j.id, 'over', { again: 0 }); const line = j.word === 'clay' ? 'The last goddess has gone up the lane on a lorry, looking backwards. Nibaran Pal sweeps the floor himself. “After Lakshmi there is Kali,” he says. “Small work. If your hands are free, bring them.”' : 'The bamboo has become a palace and the palace has become a temple. The foreman counts out the last notes under the gate. “Now go and stand in the queue,” he says, “like everybody.”';
    this.sim.feel.need('mood', 4, 'Finished'); this.sim.emit('job:over', { id: j.id, line }); return line;
  }
  // Four of these and the job is gone. The last one but one is said kindly, which is how you know.
  strike(j, missed = false) {
    const a = this.st(j.id); a.strikes = (a.strikes || 0) + 1; if (a.strikes >= 4) { this.dismiss(j.id); return; } if (a.strikes >= 2) this.set(j.id, 'warned'); if (!missed) return;
    this.sim.emit('job:late', { id: j.id, n: a.strikes, missed: true, line: a.strikes === 1 ? `You were missed yesterday. ${j.bossName} did your work and is telling everyone about it.` : a.strikes === 2 ? `“Two days now,” says ${j.bossName}. “There is a boy who asks for your place every morning. He is very polite.”` : `“Once more,” says ${j.bossName}, “and I shall have to be somebody I do not like being.”` });
  }
  dismiss(id) { const j = JOBS.get(id), due = this.owed(j.id); if (due) { this.x.owed[j.id] = 0; this.sim.eco.earn(Math.round((due * 0.9) / 5) * 5, `${j.title}, last wages`, { to: j.to }); } if (this.s.job && this.s.job.id === j.id) this.s.job = null; this.set(j.id, 'dismissed', { again: this.sim.t + 12 * DAY, strikes: 0, late: 0 }); this.sim.feel.need('mood', -12, 'Out of work'); this.sim.emit('job:dismissed', { id: j.id, line: `${j.bossName} pays you what is owed, to the rupee, and shakes your hand. “You are not a bad boy,” is the last thing you hear. “You are just never here.”` }); }
  quit(id, { quiet = false, polite = true } = {}) { const j = JOBS.get(id || (this.s.job && this.s.job.id)); if (!j) return null; const due = this.owed(j.id), pay = Math.round((due * (polite ? 1 : 0.6)) / 5) * 5; if (due) { this.x.owed[j.id] = 0; if (pay) this.sim.eco.earn(pay, `${j.title}, last wages`, { to: j.to }); } if (this.s.job && this.s.job.id === j.id) this.s.job = null; this.set(j.id, 'quit', { again: this.sim.t + 5 * DAY }); const line = polite ? pick([`“So,” says ${j.bossName}. Then: “Come and eat here sometimes. Come and pay for it, I mean.”`, `${j.bossName} counts out ${rs(pay)} and adds a tea. “Everybody goes,” he tells the kettle. “That is how I know they came.”`.replace('the kettle', j.word === 'tea' ? 'the kettle' : 'the wall')], hash(this.day, 12)) : 'You do not go back. For a week you take the other road.'; if (!quiet) this.sim.emit('job:quit', { id: j.id, line }); return { pay, line }; }
  // Puja nights for the call centre: choose which of 34..37 you give them
  pujaNights(days) { this.x.pujaNights = days.slice(); return this.x.pujaNights; }

  // hourly housekeeping: calls that come, bank wages
  hour(t) {
    const h = hourAt(t); for (const id in this.s.applied) { const a = this.s.applied[id]; if (a.stage === 'applied' && a.call && t >= a.call) { const j = JOBS.get(id); this.set(id, 'called', { by: t + 6 * DAY }); this.sim.emit('job:call', { id, title: j.title, from: j.shop, line: j.id === 'station_cleaner' ? '“Your paper has come. Yes, I also was surprised. Come and see me.”' : j.id === 'delivery_rider_bicycle' ? 'Your documents have been approved. Take the test when you are ready.' : `“You applied. Can you come and see us? Any day this week, ${j.play === 'full' ? 'before the rush' : 'between eleven and four'}.”` }); } else if (a.stage === 'called' && a.by && t > a.by) this.set(id, 'heard', { again: 0 }); }
    if (h >= 10.9 && h < 12) for (const id in this.x.owed || {}) if (JOBS.get(id).to === 'bank') this.settle(id); const m = partsOf(this.day); if (m.d === 1 && h < 1) { const A = this.x.owedAt || (this.x.owedAt = {}); for (const id in this.x.owed || {}) A[id] = { m: m.m, v: this.x.owed[id] }; }
  }
  // Something the JOBS module finished by itself: keep the books, pay only if nobody has.
  external(d) { const j = JOBS.get(d.id); if (!j || d.sim) return null; if (!this.on || this.on.id !== j.id) { if (!this.st(j.id)) this.set(j.id, 'hired'); const p = this.now(j.id) || this.shift(j.id, this.day)[0] || { from: this.sim.t - 4 * HOUR, to: this.sim.t, i: 0, half: true, h: 4, day: this.day }; this.on = { id: j.id, job: j, part: p, t0: p.from, late: 0, trial: this.stage(j.id) === 'trial' }; } return this.clockOut(j.id, { score: d.score ?? 60, tips: d.tips ?? null, quiet: true }); }
}
Work.book = INTERVIEWS;
export { JOBS, CHANNELS, SCAMS };
