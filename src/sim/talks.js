// Ready conversations through g.ui: asking for work, taking a room, a shop counter, a bank machine, a wardrobe, going to bed.
// Places and jobs can call one line and get the whole exchange; everything also works without them. Nothing here holds rules of its own.
//   await sim.meetBoss('dtp')        -> { result: 'yes'|'maybe'|'no'|'later'|..., when }
//   await sim.meetLandlord('pg_dumdum') -> { ok, home }
//   await sim.shop('tea_stall', { title, bn, who, line })   -> [bought ids]
//   await sim.askAround('tea')       rooms and work this person knows of
//   await sim.atm()   await sim.wardrobe()   await sim.bedtime()   await sim.nowhere()   await sim.payRent()
import { HOUR, hourAt, fmtH, dayAt } from './clock.js';
import { foodsAt, foodPrice, servedAt } from './foods.js';
import { goodsAt, goodsPrice, inSeason, GOODS } from './goods.js';
import { isOpen, KIND_NAME, nextOpenLine, sayHour, closesAt } from './hours.js';
import { rs } from './economy.js';

const NUM = ['', 'one night', 'two nights', 'three nights', 'four nights', 'five nights'];
export class Talks {
  constructor(sim) { this.sim = sim; }
  get ui() { return this.sim.g.ui || {}; }
  async say(who, text, o) { if (text && this.ui.say) await this.ui.say(who, text, o || {}); }
  // One line can hold speech and description: “...” spoken, the rest told. Kept together, the way a page would.
  async tell(who, text) { if (!text) return; await this.say(/^[“‘]/.test(text) ? who : null, text); }
  async choose(prompt, L) { if (!this.ui.choose) return 0; const i = await this.ui.choose(prompt, L); return i >= 0 && i < L.length ? i : L.length - 1; }
  toast(t, o) { if (t && this.ui.toast) this.ui.toast(t, o || {}); }

  // ---------------------------------------------------------------- work
  async boss(id) {
    const W = this.sim.work, j = W.job(id); if (!j) return { result: 'none' }; const who = j.boss === 'none' ? j.bossName : j.boss, st = W.stage(j.id); if (['hired', 'warned', 'trial'].includes(st)) return this.atWork(j, who);
    const a = W.walkIn(j.id); if (!a.interview) { await this.tell(a.ok ? null : who, a.line); return { result: a.ok ? 'applied' : a.why || 'later' }; }
    const S = this.sim.g.story, k = S && S.jobKeyOf ? S.jobKeyOf(j.id) : '', scene = S && S.find && S.interview ? S.find('interview:' + k) : null; let end;
    if (scene) { const r = await S.interview(j.id); if (r.busy) return { result: 'later' }; end = W.judge(j.id, r.score); }
    else {
      const v = W.interview(j.id); await this.say(null, v.open); const d = v.dress(); if (d) await this.say(null, d);
      for (let i = 0; i < v.list.length; i++) { const q = v.list[i]; await this.tell(who, q.q); const n = await this.choose(null, q.a.map((x) => ({ t: x.t }))); await this.tell(who, v.answer(i, n)); } end = v.finish();
    }
    await this.tell(who, end.line); if (end.result === 'no') return end; const n = await this.choose(end.terms, [{ t: 'Take it', sub: end.when || '' }, { t: 'Think about it' }]); if (n === 1) { W.set(j.id, 'heard', { again: 0 }); await this.tell(who, '“Think, think. It is free. The place is not.”'); return { ...end, result: 'later' }; }
    if (end.when) this.toast(end.when, { sub: j.shop, icon: 'work' }); return end;
  }
  // The boss of a job you have: start, ask for an advance, ask for a day, leave.
  async atWork(j, who) {
    const W = this.sim.work, p = W.now(j.id), n = W.nextShift(j.id), due = W.payDue(j.id); const L = [{ id: 'go', t: p ? 'Start work' : 'Not now', sub: p ? `until ${fmtH(hourAt(p.to))}` : n ? n.when : '', off: !p }]; if (!j.casual && W.stage(j.id) !== 'trial') { if (due && due.amount > 400) L.push({ id: 'adv', t: 'Ask for part of the pay now', sub: `${rs(due.amount)} earned so far` }); L.push({ id: 'ill', t: 'Say you cannot come tomorrow' }, { id: 'quit', t: 'Say you are leaving' }); } L.push({ id: 'x', t: 'Nothing' });
    const c = L[await this.choose(null, L.map((q) => ({ t: q.t, sub: q.sub, disabled: q.off })))]; if (c.id === 'go') return { result: 'work', part: p }; if (c.id === 'adv') { const r = W.advance(); await this.tell(who, r.line); } else if (c.id === 'ill') { const r = W.excuse(j.id); await this.tell(who, r.line); } else if (c.id === 'quit') { const i = await this.choose(`Leave ${j.shop}?`, [{ t: 'Yes, today was the last day' }, { t: 'No' }]); if (i === 0) { const r = W.quit(j.id, { quiet: true }); await this.tell(who, r.line); return { result: 'quit' }; } } return { result: c.id };
  }

  // ---------------------------------------------------------------- rooms
  async landlord(id) {
    const H = this.sim.housing, h = this.sim.homes.get(id); if (!h) return { ok: false }; H.hear(id, 'signboard'); const who = h.who || h.owner, v = H.viewing(id); if (!v.ok) { await this.tell(who, v.line); return { ok: false, why: v.why }; } if (H.id === h.id && this.sim.s.home) return this.rent();
    await this.say(null, v.line); if (h.per === 'night') return this.night(h, who);
    const T = H.talk(id); await this.say(null, T.open); for (let i = 0; i < T.list.length; i++) { await this.tell(who, T.list[i].q); const n = await this.choose(null, T.list[i].a.map((a) => ({ t: a.t }))); await this.tell(who, T.answer(i, n)); } const end = T.done(), c = H.cost(id); await this.tell(who, end.line);
    const body = [`One month: ${rs(c.rent)}`, c.deposit && `Deposit, comes back: ${rs(c.deposit)}`, c.broker && `The broker: ${rs(c.broker)}`, c.later && `Half now, half with the first salary: ${rs(c.later)} later`, h.power ? `Electricity: about ${rs(h.power)} a month` : '', '', ...h.rules].filter((q) => q !== '' && q).join('\n');
    const k = this.ui.sheet ? await this.ui.sheet({ title: h.name, bn: h.bn, body, actions: [{ id: 'take', t: `Pay ${rs(c.total)}` }, { id: 'no', t: 'Not today' }] }) : 'take'; if (k !== 'take') { await this.tell(who, '“It will not wait for ever. Neither shall I.”'); return { ok: false, why: 'no' }; } const r = H.moveIn(id); await this.tell(who, r.line); if (r.ok && r.missLine) this.toast(r.missLine, { icon: 'rooms' }); return r;
  }
  async night(h, who) {
    const H = this.sim.housing, L = []; if (h.half) L.push({ o: { half: true }, t: 'Twelve hours', c: H.cost(h.id, { half: true }).total }); for (const n of [1, 2, 3]) if (n <= (h.max || 9)) L.push({ o: { nights: n }, t: NUM[n][0].toUpperCase() + NUM[n].slice(1), c: H.cost(h.id, { nights: n }).total }); L.push({ t: 'Not tonight' });
    const q = L[await this.choose(h.line, L.map((x) => ({ t: x.t, cost: x.c, disabled: x.c ? !this.sim.eco.afford(x.c) : false })))]; if (!q.o) return { ok: false, why: 'no' }; const r = H.moveIn(h.id, q.o); await this.tell(who, r.line); return r;
  }
  async rent() { const H = this.sim.housing, q = H.nextDue(), h = H.rec; if (!q || !h) return { ok: false }; const who = h.who || h.owner; if (q.kind !== 'rent') { await this.tell(who, `“Paid until noon, ${q.in}.”`); return { ok: false }; } const i = await this.choose(`${rs(q.amount)}, ${q.in}${q.power ? `. ${rs(q.power)} of it is electricity` : ''}.`, [{ t: 'Pay it', cost: q.amount, disabled: !this.sim.eco.afford(q.amount) }, { t: q.late ? '“A few more days, please.”' : 'Not yet' }]); if (i) { await this.tell(who, q.late ? '“I also have a house to feed,” and then, less loudly, “Have you eaten?”' : '“I did not say anything.”'); return { ok: false }; } const r = H.payRent(); await this.tell(who, r.line); return r; }
  // Rooms and work that this person knows about. way: 'tea', 'porter', 'college', 'poster', 'station' ...
  async around(way, { near = null, who = null } = {}) { const p = near || (this.sim.s.p && [this.sim.s.p[0], this.sim.s.p[2]]), R = this.sim.housing.ask(way, { near: p }), J = this.sim.work.leads(way, { near: p, n: 2 }); if (!R.length && !J.length) { await this.tell(who, '“Nothing new since yesterday. Drink your tea. Something always comes.”'); return { rooms: [], jobs: [] }; } if (J.length) await this.tell(who, J[0].line); for (const q of J) await this.tell(who, `“${q.job.shop[0].toUpperCase() + q.job.shop.slice(1)}, ${q.job.area}. They need somebody. ${this.sim.work.payLine(q.job)}.”`); for (const q of R) await this.tell(who, `“${q.home.name}. ${rs(q.home.rent)} a ${q.home.per}. ${q.home.near[0].toUpperCase() + q.home.near.slice(1)}.”`); return { rooms: R, jobs: J }; }

  // ---------------------------------------------------------------- counters
  // Everything this kind of seller has at this hour. Food is eaten on the spot; the menu stays open until he has had enough.
  async counter(seller, { title, bn, who = null, line, once = false, only } = {}) {
    const S = this.sim, got = []; if (!isOpen(seller, S.t)) { await this.say(null, nextOpenLine(seller, S.t)); return got; } if (line) await this.tell(who, line);
    for (let guard = 0; guard < 12; guard++) {
      const F = foodsAt(seller).filter((f) => servedAt(f, S.day, S.h) && (!only || only.includes(f.id))), G = goodsAt(seller).filter((g) => inSeason(g, S.day) && (!only || only.includes(g.id)) && !(g.kind === 'wear' && S.inv.has(g.id))); const items = [...F.map((f) => ({ id: f.id, t: f.name, bn: f.bn, price: foodPrice(f, S.day), sub: f.line, icon: f.drink ? 'tea' : 'food' })), ...G.map((g) => ({ id: g.id, t: g.name, bn: g.bn, price: goodsPrice(g, S.day), sub: g.line, icon: 'bag' }))].map((q) => ({ ...q, disabled: !S.eco.afford(q.price, { seller }) }));
      if (!items.length) { await this.say(null, 'Everything is finished for now.'); break; } if (!this.ui.menu) break; const id = await this.ui.menu({ title: title || KIND_NAME(seller).replace(/^the /, '').replace(/^./, (c) => c.toUpperCase()), bn, sub: S.h > 12 ? `Open until ${sayHour(hourAt(closesAt(seller, S.t) || S.t))}` : '', items }); if (!id) break; const k = Array.isArray(id) ? id[0] : id, item = GOODS.get(k);
      if (item && item.haggle) { const r = await this.bargain(k, who, seller); if (r) got.push(k); } else { const f = !item, was = S.eco.tender(items.find((q) => q.id === k).price, seller), r = S.inv.buy(k, { seller }); if (r.ok) { got.push(k); if (was.hard) this.toast(was.line); this.toast(r.line, { icon: f ? 'food' : 'bag' }); if (f && S.g.mode !== 'cut') await S.clock.skip((S.foods.get(k).meal > 24 ? 14 : 5) * 60, { why: 'wait', real: 1.6 }); } else await this.tell(who, r.line); } if (once) break;
    } return got;
  }
  async bargain(id, who = null, seller) { const S = this.sim, g = GOODS.get(id), H = S.eco.haggle(id); await this.tell(who, H.line); for (let i = 0; i < 6 && (H.state === 'open' || H.state === 'counter' || H.state === 'no'); i++) { const lo = Math.round((H.floor * 0.86 + (i * (H.ask - H.floor)) / 6) / 10) * 10, mid = Math.round((lo + H.ask) / 20) * 10, L = [...new Set([lo, mid])].filter((n) => n < H.ask).map((n) => ({ t: `“${rs(n)}.”`, n })); L.push({ t: `Pay ${rs(H.ask)}`, n: H.ask }, { t: 'Walk away, slowly', n: 0 }); const c = L[await this.choose(g.name, L.map((q) => ({ t: q.t, disabled: q.n ? !S.eco.afford(q.n) : false })))]; if (!c.n) { if (i && H.ask > H.floor * 1.05) { H.ask = Math.round((H.floor * 1.06) / 10) * 10; await this.tell(who, `“All right, all right! ${rs(H.ask)}! Come back!”`); H.state = 'counter'; continue; } return false; } H.offer(c.n); await this.tell(who, H.line); } if (H.state !== 'deal') return false; const r = S.inv.buy(id, { price: H.price, seller }); if (!r.ok) { await this.tell(who, r.line); return false; } this.toast(r.line, { icon: 'bag' }); return true; }
  async machine(id = 'atm') { const S = this.sim, out = S.eco.atmOut(id); if (out) { await this.say(null, out); return 0; } const L = [200, 500, 1000, 2000].filter((n) => n <= S.s.bank).map((n) => ({ t: rs(n), n })); if (S.s.cash >= 1000) L.push({ t: `Put ${rs(Math.floor(S.s.cash / 2 / 500) * 500)} into the bank`, n: -Math.floor(S.s.cash / 2 / 500) * 500 }); L.push({ t: 'Nothing', n: 0 }); const c = L[await this.choose(`In the bank: ${rs(S.s.bank)}. In the pocket: ${rs(S.s.cash)}.`, L.map((q) => ({ t: q.t })))]; if (c.n > 0) { const r = S.eco.atm(c.n, id); await this.say(null, r.line); return r.ok ? c.n : 0; } if (c.n < 0) { S.eco.deposit(-c.n); await this.say(null, 'The machine counts faster than Ma, and with less feeling.'); } return c.n; }

  // ---------------------------------------------------------------- at home
  async wardrobe() { const S = this.sim, L = Object.keys(S.s.inv).map((k) => GOODS.get(k)).filter((g) => g && g.kind === 'wear'); if (!L.length || !this.ui.menu) return null; const on = [S.s.wear, S.x.worn.legs, S.x.worn.feet, S.x.worn.neck], B = S.inv.list(), id = await this.ui.menu({ title: 'What to wear', bn: 'কী পরব', sub: `You look ${S.inv.look().word}.`, items: L.map((g) => ({ id: g.id, t: g.name, bn: g.bn, sub: [on.includes(g.id) ? 'wearing it' : '', (B.find((q) => q.id === g.id) || {}).note].filter(Boolean).join(', ') || g.line })) }); if (id) { S.inv.wear(id); this.toast(`You look ${S.inv.look().word}.`); } return id; }
  // At his own bed: when to wake.
  async bedtime() { const S = this.sim, p = S.work.nextShift(), h = S.h, L = []; if (h > 19.5 || h < 4) { if (p && p.from - S.t < 20 * HOUR && p.from - S.t > 3 * HOUR) { const w = Math.max(4, hourAt(p.from) - 1.5); L.push({ t: `Until ${fmtH(w)}`, sub: `Work is at ${fmtH(hourAt(p.from))}`, o: { wake: w } }); } L.push({ t: 'Until morning', sub: 'As long as it takes', o: {} }, { t: 'Until 05:00', sub: 'To see the city begin', o: { wake: 5 } }); } L.push({ t: 'An hour or so', o: { nap: 1.2 } }, { t: 'Stay up' }); const c = L[await this.choose(null, L.map((q) => ({ t: q.t, sub: q.sub })))]; if (!c.o) return null; if (c.o.nap) return S.nap(c.o.nap); return S.sleep(c.o); }
  // No bed tonight.
  async nowhere() { const S = this.sim, E = S.housing.emergency().filter((e) => e.ok || e.id === 'platform_dorm'), i = await this.choose('It is late, and there is no door to knock on.', [...E.map((e) => ({ t: e.name, cost: e.cost || undefined, sub: e.ok ? '' : e.why, disabled: !e.ok })), { t: 'Keep walking' }]); return E[i] ? S.sleep({ where: E[i].id }) : null; }
  // Coming home after the gate has been shut.
  async gate() { const S = this.sim, H = S.housing, who = H.rec && (H.rec.who || H.rec.owner); for (let i = 0; i < 4; i++) { const r = H.knock(); if (r.in) { if (r.line) { if (r.wait) await S.clock.skip(r.wait * 60, { why: 'wait', real: 1.2 }); await this.tell(who, r.line); } return true; } await this.tell(null, r.line); const n = await this.choose(null, [{ t: 'Wait, and knock again', sub: 'half an hour' }, { t: 'Go somewhere else' }]); if (n) return false; await S.clock.skip(0.5 * HOUR, { why: 'wait' }); } return false; }
}
void dayAt;
