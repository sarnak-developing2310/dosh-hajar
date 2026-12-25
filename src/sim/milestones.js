// Small things worth remembering. Nothing is unlocked, nothing is counted out loud; a line appears once and goes into the back of the phone.
//   sim.miles.list() -> [{ id, title, bn, line, t }]  those reached, oldest first        event: milestone { id, title, bn, line }
import { hourAt } from './clock.js';

const M = (id, on, title, bn, line, test) => ({ id, on: [].concat(on), title, bn, line, test });
const money = (S) => S.s.cash + S.s.bank;
export const MILESTONES = [
  M('spent', 'money', 'Not Ten Thousand Any More', 'আর দশ হাজার নয়', 'The first one hurts. After that it is only arithmetic.', (S, d) => d.delta < 0),
  M('bed', 'home:in', 'A Name in a Register', 'খাতায় নাম', 'Name, father’s name, purpose of visit. You are officially somewhere.', () => true),
  M('key', 'home:in', 'Your Own Key', 'নিজের চাবি', 'It is a small key, for a small lock, on a thin door. You check your pocket for it four times on the stairs.', (S, d) => d.per === 'month'),
  M('hired', 'job:hired', 'Come Tomorrow', 'কাল এসো', 'Two words, and the whole street looks different on the way back.', () => true),
  M('wage', 'job:end', 'Money You Made', 'নিজের রোজগার', 'The notes are the same as the others. You keep them in a different pocket all the same.', (S, d) => d.pay > 0),
  M('salary', 'job:pay', 'First Salary', 'প্রথম মাইনে', 'You looked at it under three different lights.', (S, d) => d.why === 'month' || d.why === 'Puja envelope'),
  M('envelope', 'job:pay', 'The Puja Envelope', 'পুজোর বোনাস', 'For nothing. For having been there. It is the custom, and it makes you want to stay for ever.', (S, d) => d.bonus > 0),
  M('change', 'money', 'Knew the Change Before the Conductor', 'কন্ডাক্টরের আগে', 'The right coins, in the right hand, before the ticket was torn. He looked at you as one professional at another.', (S) => (S.x.exact || 0) >= 10),
  M('regular', 'eat', 'The Usual', 'যেটা রোজ খান', 'He starts to pour when he sees you waiting to cross the road.', (S) => ['tea', 'tea_large', 'tea_black'].reduce((n, k) => n + ((S.x.seen || {})[k] || 0), 0) >= 12),
  M('five', 'eat', 'Five Rupees, Rice and Dal', 'পাঁচ টাকার ভাত', 'A lawyer in front of you, a rickshaw puller behind. The same ladle.', (S, d) => d.id === 'maa_ahar'),
  M('sweets', 'eat', 'A Scholar of Chhana', 'মিষ্টির পণ্ডিত', 'Six kinds so far. The research goes on.', (S) => ['jilipi', 'rosogolla', 'sandesh', 'mishti_doi', 'luchi', 'kochuri', 'shingara', 'sweets_box'].filter((k) => (S.x.seen || {})[k]).length >= 6),
  M('phuchka', 'eat', 'One Dry, Free', 'একটা ফাউ', 'You asked for the last one dry. You did not even think about it.', (S, d) => d.id === 'phuchka' && S.x.seen.phuchka >= 3),
  M('punctual', 'job:end', 'Ten Days, Not Once Late', 'দশ দিন, এক দিনও দেরি নয়', 'Baba’s watch is ten minutes fast. For the first time you see the use of it.', (S) => S.s.job && S.s.job.shifts >= 10 && !S.s.job.late),
  M('promo', 'job:promo', 'A Little Further In', 'আরেকটু ভিতরে', 'Nothing was announced. Somebody simply stopped explaining things to you.', () => true),
  M('good', 'job:end', 'Good Hands', 'ভালো হাত', 'Nobody clapped. The next customer was simply served.', (S, d) => d.score >= 90),
  M('trades', 'job:end', 'Three Trades', 'তিন রকম কাজ', 'You can now be tired in three different ways.', (S) => Object.values(S.s.jobs).filter((j) => j.shifts > 0).length >= 3),
  M('soaked', 'life', 'Stopped Running', 'আর দৌড়ে লাভ নেই', 'There is a moment, in every proper rain, when you are as wet as you can be. After it you are free.', (S, d) => d.id === 'soaked'),
  M('waded', 'job:start', 'Came Anyway', 'তবু এসেছি', 'Knee deep, shoes in hand. Only half the others came. You will all talk about it for years.', (S) => S.flood > 0.1),
  M('fever', 'life', 'Somebody Knocked With Sago', 'সাবু', 'You were ill in a city where nobody knew you, and it turned out that somebody did.', (S, d) => d.id === 'well'),
  M('gate', 'home:knock', 'Eleven Fifteen', 'রাত এগারোটা পনেরো', 'The bolt, the sigh, the slippers. And the gap in the door, just as wide as you.', (S, d) => d.in),
  M('early_rent', 'rent:paid', 'Early', 'আগেভাগে', 'It was talked about on the stairs.', (S) => S.s.home && S.s.home.paidTo - S.t > 31 * 86400),
  M('zero', 'money', 'Under Twenty Rupees', 'কুড়ি টাকারও কম', 'And the evening was beautiful all the same, which you thought was in poor taste.', (S) => money(S) < 20),
  M('back', 'money', 'And Back Again', 'আবার', 'You have been to the bottom of the pocket. It is only cloth.', (S) => S.x.done.zero && money(S) >= 2000),
  M('ten', 'money', 'Ten Thousand Again', 'আবার দশ হাজার', 'The same number as on the first morning. It weighs less and is worth more.', (S) => (S.x.low || 1e9) < 5000 && money(S) >= 10000),
  M('sari', 'buy', 'Folded in Newspaper', 'খবরের কাগজে মোড়া', 'You carried it home under your shirt because it looked like rain.', (S, d) => /^sari/.test(d.id)),
  M('fixed', 'haggle', 'Fixed Price', 'এক দাম', 'You walked away, slowly, counting. He called on four.', (S, d) => d.price <= d.ask * 0.68),
  M('smart', 'hour', 'Mistaken for Somebody', 'কাকে ভেবেছিল', 'A man asked you the way to the High Court, and called you Sir, and you knew the way.', (S) => S.inv.look().v > 84),
  M('sunday', 'hour', 'A Sunday With Nothing in It', 'কিচ্ছু না করার রবিবার', 'You did not do anything. You did it very well.', (S, d) => d.h === 18 && S.clock.dow === 0 && S.day > 2 && S.s.mood > 74 && Math.floor((S.x.lastShift || 0) / 86400) !== S.day),
  M('dawn', 'hour', 'Before the Milk', 'দুধওয়ালারও আগে', 'Four in the morning belongs to vegetable sellers, bakers and dogs. They made room.', (S, d) => d.h === 4 && S.s.energy > 30 && !S.clock.lapse && !S.s.in),
  M('modes', 'board', 'By Everything That Moves', 'যাতে চড়া যায়', 'Bus, tram, metro, ferry, auto and train. Only the horses are left.', (S) => Object.keys(S.x.rode || {}).length >= 6),
  M('last_tram', 'board', 'Last Car', 'শেষ ট্রাম', 'Four passengers, all asleep. The conductor turned the lights down for them.', (S, d) => d.kind === 'tram' && (hourAt(S.t) > 21 || hourAt(S.t) < 3)),
  M('rides', 'board', 'Standing Room', 'দাঁড়িয়ে যাওয়া', 'Fifty journeys. You no longer hold the strap; you only know where it is.', (S) => (S.s.stats.rides || 0) >= 50),
  M('feet', 'day', 'Fifty Kilometres', 'পঞ্চাশ কিলোমিটার', 'On foot, in one pair of sandals. The cobbler at the corner greets them by name.', (S) => (S.s.stats.km || 0) >= 50),
  M('month', 'day', 'Asked the Way', 'রাস্তা জিজ্ঞেস', 'Somebody asked you how to get to Hatibagan. You told them, and only later noticed that you had known.', (S, d) => d.day >= 30),
  M('ten_found', 'found', 'Ten From the Notebook', 'খাতার দশটা', 'You have begun to look up without being told.', (S, d) => (d.n || 0) >= 10),
  M('hundred', 'found', 'More Than Rupees', 'টাকার চেয়ে বেশি', 'There are now more things in the notebook than notes in the purse.', (S, d) => (d.n || 0) * 100 > money(S) && (d.n || 0) > 8),
];

export class Milestones {
  constructor(sim) { this.sim = sim; this.by = new Map(); for (const m of MILESTONES) for (const e of m.on) { if (!this.by.has(e)) this.by.set(e, []); this.by.get(e).push(m); } this.queue = []; }
  // called for every event that passes through the sim or the hub
  see(ev, d = {}) { const L = this.by.get(ev), x = this.sim.x; if (!L || !x) return; for (const m of L) { if (x.done[m.id] !== undefined) continue; let ok = false; try { ok = m.test(this.sim, d || {}); } catch { ok = false; } if (ok) { x.done[m.id] = Math.round(this.sim.t); this.sim.emit('milestone', { id: m.id, title: m.title, bn: m.bn, line: m.line }); } } }
  list() { const D = this.sim.x.done; return MILESTONES.filter((m) => D[m.id] !== undefined).map((m) => ({ id: m.id, title: m.title, bn: m.bn, line: m.line, t: D[m.id] })).sort((a, b) => a.t - b.t); }
  get total() { return MILESTONES.length; }
}
