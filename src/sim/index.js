// The rules of daily life, in one object: g.sim. It owns the clock, the money, the four needs, rooms, work, weather and saved lives.
// Nothing here draws. The same object runs in the game and in Node (lab/sim/test.mjs), with or without a hub around it.
//
//   sim.pay(10, 'Tea')  sim.earn(300, 'Day pay')  sim.buy('egg_roll')  sim.need('mood', 3)  sim.afford(120)
//   sim.weather(t)  sim.crowd('sealdah', t)  sim.traffic(t)  sim.open('sweet_shop', t)  sim.cal
//   await sim.sleep({ wake: '06:00' })  await sim.meetBoss('dtp')  await sim.meetLandlord('mess_amherst')  await sim.shop('tea_stall')
//   sim.voice says remarks quietly   sim.talk whole conversations
//   sim.eco money   sim.inv things   sim.feel body and mood   sim.housing rooms   sim.work jobs   sim.saves lives   sim.miles milestones
import Clock, { HOUR, DAY, dayAt, hourAt, hoursOf, sunOf } from './clock.js';
import { calDay, pujaAt } from './calendar.js';
import { weatherAt, forecast, nextRain, boltAt } from './weather.js';
import { floodAt, floodSpots } from './water.js';
import { tideAt, moonAt } from './tide.js';
import { crowd, traffic, rideCrowd, tide as officeTide } from './crowd.js';
import { who, umbrellas } from './street_types.js';
import { isOpen, hoursOf as shopHours, nextOpen, nextOpenLine } from './hours.js';
import { fareFor, taxiAsk } from './fares.js';
import { FOODS } from './foods.js';
import { GOODS } from './goods.js';
import { HOMES } from './homes.js';
import { Economy } from './economy.js';
import { Inventory } from './inventory.js';
import { Needs } from './needs.js';
import { Housing } from './housing.js';
import { Work, JOBS } from './jobs_rules.js';
import { Milestones } from './milestones.js';
import { Chance } from './chance.js';
import { Talks } from './talks.js';
import { Voice } from './voice.js';
import { Saves } from './save.js';
import { fresh, freshMind, mend } from './state.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const opt = (o, k) => (typeof o === 'string' ? { [k]: o } : o || {});       // story scripts pass plain words
const STILL = new Set(['title', 'menu', 'photo', 'boot']);                    // modes in which time stands

export default class Sim {
  constructor(g) {
    this.g = g; if (!g.s) g.s = fresh(); this.clock = g.clock = new Clock(g); this.items = GOODS; this.foods = FOODS; this.homes = HOMES; this.jobsInfo = JOBS;
    this.eco = new Economy(this); this.inv = new Inventory(this); this.feel = new Needs(this); this.housing = new Housing(this); this.work = new Work(this); this.miles = new Milestones(this); this.chance = new Chance(this); this.talk = new Talks(this); this.saves = new Saves(this);
    this.flood = 0; this.tS = 0; this.kind = ''; this.live = false; this.pool = [{}, {}, {}, {}]; this.pi = 0;
    if (!g.s.sim) this.newGame({ quiet: true }); else { mend(g.s); this.wake(); }
    this.clock.onStep = (d, t) => { for (let left = d; left > 0;) { const q = Math.min(900, left); left -= q; this.feel.step(q, t - left); } g.s.t = t; };
    this.clock.hooks.push((ev, d) => { if (ev === 'hour') this.onHour(d); else if (ev === 'day') this.miles.see('day', d); }); if (g.on) this.listen(); this.voice = new Voice(this);
  }
  listen() {
    const g = this.g, x = () => this.x; g.on('begin', (d) => { if (d && d.action === 'new') this.newGame(); this.live = true; }); g.on('save', (d) => { if (!d || !d.slot) this.keep(); });
    g.on('board', (d) => { if (!d) return; this.s.stats.rides = (this.s.stats.rides || 0) + 1; const R = x().rode || (x().rode = {}); R[d.kind] = (R[d.kind] || 0) + 1; this.miles.see('board', d); }); g.on('found', (d) => this.miles.see('found', d));
    g.on('job:end', (d) => { if (d && !d.sim) this.work.external(d); }); g.on('job:start', (d) => { if (d && !d.sim && !this.work.on) this.work.clockIn(d.id); });
    g.on('story:mess_ok', () => { x().warm.mess_amherst = 0.75; this.housing.hear('mess_amherst', 'tea'); });
    // Closing the tab keeps the life, unless a scene or a shift is half way through; then the last sleep stands.
    if (typeof addEventListener === 'function' && !(g.o && g.o.test)) addEventListener('pagehide', () => { if (this.live && (g.mode === 'walk' || g.mode === 'ride' || g.mode === 'menu')) this.saves.save('auto'); });
  }

  // ---------------------------------------------------------------- state
  get s() { return this.g.s; }
  get x() { const s = this.g.s; return s.sim || (s.sim = freshMind()); }          // the sim's own memory, kept inside the save
  get t() { return this.clock.t; } get day() { return this.clock.day; } get h() { return this.clock.h; }
  get money() { return this.s.cash + this.s.bank; }
  get cal() { return calDay(this.day); }
  // A new life from 06:38, 14 September. The same g.s object is kept. Event: newgame.
  newGame({ seed, quiet = false } = {}) { const s = this.g.s; for (const k of Object.keys(s)) delete s[k]; Object.assign(s, fresh()); s.sim = freshMind(seed ?? 1 + (Date.now() % 99991)); this.wake(); if (!quiet) this.emit('newgame', {}); return s; }
  // After the state has been replaced: set the clock and forget what was remembered between frames.
  wake() { const t = this.s.t; this.work.on = null; this.feel.oT = 0; this.feel.busy = false; this.feel.last = {}; this.feel.mode = null; this.kind = ''; this.clock.set(dayAt(t), hourAt(t)); this.clock.t = t; this.housing && (this.x.comfort = this.housing.rec ? this.housing.comfort() : this.x.comfort); }
  save() { return null; } restore() {}                                             // everything lives in g.s; saves.js writes it
  keep() { if (this.live && !(this.g.o && this.g.o.test)) this.saves.save('auto'); }
  emit(ev, d = {}) { this.miles.see(ev, d); if (this.g.emit) this.g.emit(ev, d); }

  // ---------------------------------------------------------------- every frame
  update(dt, g = this.g) {
    const C = this.clock, m = g.mode, I = g.input; C.pause('mode', STILL.has(m)); if (m === 'walk' || m === 'ride') this.live = true;
    C.hold(!!((m === 'walk' || m === 'ride') && I && I.down && I.down('lapse') && !this.feel.busy && !g.noLapse)); C.update(dt, this); this.voice.update(dt); if (g.env) g.env.lapse = clamp(C.rate / 3, 1, 60);
    this.tS -= dt; if (this.tS > 0 && !C.lapse) return; this.tS = 0.4; const p = g.player && g.player.p, W = this.weather(C.t); if (W.kind !== this.kind) { const first = !this.kind; this.kind = W.kind; if (!first) this.emit('weather', { kind: W.kind, rain: W.rain0 }); }
    this.flood = p && !this.s.in && p[1] > -1 && !(g.player && g.player.frame) ? floodAt(p[0], p[2], C.t) : 0; g.flood = clamp(this.flood / 0.45); g.tired = this.feel.mods().tired;
  }
  tick(dt) { this.update(dt); }
  onHour(d) {
    const { h, day, t } = d; this.x.low = Math.min(this.x.low ?? 1e9, this.money); this.housing.hour(t); this.work.hour(t); if (h === 5) this.work.absent(day - 1); if (h === 8) this.housing.morning(day); this.chance.hour(t); this.miles.see('hour', d);
    if (h === 7 && !this.inv.umbrella && forecast(day).umbrella && !(this.x.wetTold === day)) { this.x.wetTold = day; this.emit('life', { id: 'umbrella_day', small: true, line: 'Everybody on the road is carrying an umbrella. They know something. You do not have one.' }); }
    if (h === 9) { const left = this.x.phoneUntil - t; if (left > 0 && left < DAY && this.x.packTold !== this.x.phoneUntil) { this.x.packTold = this.x.phoneUntil; this.emit('life', { id: 'pack', small: true, line: 'The phone company has written. It does not love you any more after tonight. A new pack is ₹199 for calls, ₹349 with data.' }); } }
  }

  // ---------------------------------------------------------------- the contract (DESIGN section 9)
  pay(amount, why = '', o) { return this.eco.pay(amount, why, opt(o, 'from')); }
  earn(amount, why = '', o) { return this.eco.earn(amount, why, opt(o, 'to')); }
  need(k, d, why) { return this.feel.need(k, d, why); }
  afford(n, o) { return this.eco.afford(n, opt(o, 'from')); }
  buy(id, o) { return this.inv.buy(id, opt(o, 'seller')); }
  eat(id, o) { return this.inv.buy(id, { ...opt(o, 'seller'), eat: true }); }
  give(id, n = 1) { this.inv.give(id, n); return true; } take(id, n = 1) { return this.inv.take(id, n); }
  // The object is reused after four more calls: read it, do not keep it.
  weather(t = this.t, o) { return weatherAt(t, o || this.pool[(this.pi = (this.pi + 1) & 3)]); }
  forecast(day = this.day) { return forecast(day); } nextRain(within) { return nextRain(this.t, within); } bolt(t = this.t, o) { return boltAt(t, o); }
  crowd(place, t = this.t) { return crowd(place, t); } rideCrowd(kind, t = this.t, dir) { return rideCrowd(kind, t, dir); } traffic(t = this.t, x, z) { return traffic(t, x, z); } tide(district, t = this.t) { return officeTide(district, t); }
  open(kind, t = this.t) { return isOpen(kind, t); } hours(kind, day = this.day) { return shopHours(kind, day); } nextOpen(kind, t = this.t) { return nextOpen(kind, t); } openLine(kind, t = this.t) { return nextOpenLine(kind, t); }
  who(place, t = this.t) { return who(place, t); } umbrellas(t = this.t) { return umbrellas(t); } puja(t = this.t) { return pujaAt(t); } calDay(day = this.day) { return calDay(day); } sun(day = this.day) { return sunOf(day); }
  floodAt(x, z, t = this.t) { return floodAt(x, z, t); } spots(t = this.t) { return floodSpots(t); } river(t = this.t) { return tideAt(t); } moon(t = this.t) { return moonAt(t); }
  fare(kind, km, o) { return fareFor(kind, km, { t: this.t, rain: this.weather().rain0, ...o }); } taxi(km, o) { return taxiAsk(km, { t: this.t, rain: this.weather().rain0, ...o }); }

  // ---------------------------------------------------------------- sleep
  // In your own bed, or { where: 'bench' | 'platform_dorm' | 'night_tea' | 'work_floor' | 'friend_floor' | 'mess_roof' }.
  // wake: '06:00' or 6; hours: a fixed length; neither: until rested. -> { ok, hours, quality, line, washed, woke }
  async sleep({ wake, hours, where, real } = {}) {
    const g = this.g, C = this.clock, t0 = this.t, h0 = this.h; let bed = where ? null : this.housing.bed(), q, line, wash, make = null;
    if (!bed) { make = this.housing.makeshift(where || 'bench'); if (!make) return { ok: false, line: 'Not there. Not tonight.' }; q = make.fixed * (this.x.soak > 0.4 ? 0.85 : 1); line = make.line; wash = make.wash; if (wake === undefined && !hours) wake = make.wakeAt; }
    else { const n = this.feel.night(bed, t0 + 2 * HOUR); q = n.q; line = n.worst; wash = bed.wash; }
    this.x.rest = q; let len; if (wake !== undefined && wake !== null) { len = hoursOf(wake) - h0; if (len <= 0.05) len += 24; } else len = hours || clamp((97 - this.s.energy) / (11.6 * q), 5.2, 9.2); len = Math.min(len, 14);
    const was = g.mode; if (g.setMode && was !== 'cut' && was !== 'sleep') g.setMode('sleep'); this.emit('sleep:start', { from: t0, to: t0 + len * HOUR, where: make ? make.id : bed.id }); await C.skip(len * HOUR, { why: 'sleep', real }); if (g.setMode && g.mode === 'sleep' && was !== 'sleep') g.setMode(was || 'walk');
    let washed = false; if (len > 3.5) { const home = this.housing.rec; if (wash) { const b = wash === 'bath_free' ? { ok: this.feel.wash('home') } : this.bathe(wash === 'tap' ? 'tap' : 'home'); washed = b.ok; } }
    const out = { ok: true, hours: +len.toFixed(2), quality: +q.toFixed(2), line, washed, woke: C.str, from: t0, to: this.t, where: make ? make.id : bed.id }; this.emit('sleep', out); this.keep(); return out;
  }
  // A bath: at home from the tap (06:00 to 09:30 and 17:00 to 22:00 in most houses) or from the tank in the yard, 'bath' at the station, or a street 'tap'.
  bathe(where) { const h = this.housing.rec, H = this.h, dry = h && h.water === 'timed' && !((H >= 6 && H < 9.5) || (H >= 17 && H < 22)); where = where || (h ? 'home' : 'bath'); const tank = where === 'home' && dry, ok = this.feel.wash(tank ? 'tank' : where); return { ok, tank, line: ok ? (tank ? 'The tap is dry till five. You bathe from the tank in the yard, with a mug, under the eyes of a frog who was here first.' : where === 'tap' ? 'Cold, quick, and watched with interest by a goat.' : 'Four mugs of water, one of them only for the pleasure of it.') : 'You do not have ten rupees for the bath.' }; }
  // Closing your eyes for a while, anywhere you can sit. Gives back a little energy.
  async nap(hours = 1, real) { const h0 = this.s.energy; await this.clock.skip(hours * HOUR, { why: 'doze', real }); return { ok: true, hours, gained: this.s.energy - h0, line: hours < 1.5 ? 'Not sleep. The next street to it.' : 'You wake up and for a moment do not know which city this is.' }; }
  // A whole ride at once, when it is not played: pays, passes the time, tires. -> { ok, fare, crowd }
  async journey({ kind = 'bus', min = 30, km = 4, fare, seat = false, real } = {}) { const f = fare ?? fareFor(kind, km, { t: this.t, rain: this.weather().rain0 }); if (f && !this.eco.pay(f, { bus: 'Bus', minibus: 'Minibus', metro: 'Metro', tram: 'Tram', auto: 'Auto', ferry: 'Ferry', rail: 'Local train', taxi: 'Taxi', cab: 'Cab', biketaxi: 'Bike taxi' }[kind] || 'Fare', { seller: kind })) return { ok: false, fare: f, why: this.eco.why }; const crowd = this.feel.commute({ min, kind, seat }); await this.clock.skip(min * 60, { why: 'ride', real }); return { ok: true, fare: f, crowd }; }
  // Waiting without doing anything.
  wait(hours = 1, real) { return this.clock.skip(hours * HOUR, { why: 'wait', real }); }

  // ---------------------------------------------------------------- whole conversations through g.ui (talks.js)
  meetBoss(id) { return this.talk.boss(id); } meetLandlord(id) { return this.talk.landlord(id); } shop(seller, o) { return this.talk.counter(seller, o); } askAround(way, o) { return this.talk.around(way, o); } atm(id) { return this.talk.machine(id); }
  wardrobe() { return this.talk.wardrobe(); } bedtime() { return this.talk.bedtime(); } nowhere() { return this.talk.nowhere(); } payRent() { return this.talk.rent(); } knock() { return this.talk.gate(); }
}
