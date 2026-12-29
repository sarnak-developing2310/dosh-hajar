// The game clock.
// t counts game seconds since 00:00 IST on Monday 14 September 2026 (day 0). On foot and riding, time runs at
// 3 game seconds per real second. Trains, weather, shops and people are all functions of t, so after any jump
// every part of the game still agrees with every other.

export const HOUR = 3600, DAY = 86400, BASE_RATE = 3, LAPSE_RATE = 120;
export const START_H = 6 + 38 / 60;            // the morning local stops at Sealdah
const EPOCH = Date.UTC(2026, 8, 14), RAD = Math.PI / 180;
const LAT = 22.5726, LON = 88.3639;

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_NAMES_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

const pad = (n) => String(n).padStart(2, '0');
const mod = (a, b) => ((a % b) + b) % b;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

// ---------------------------------------------------------------- dates (pure functions, usable without a game)
export const partsOf = (day) => { const d = new Date(EPOCH + day * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; };
export const dateOf = (day) => { const p = partsOf(day); return `${p.y}-${pad(p.m)}-${pad(p.d)}`; };
export const dayOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 864e5); };
export const dowOf = (day) => mod(day + 1, 7);                       // 0 is Sunday; day 0 was a Monday
export const dayName = (day) => DAY_NAMES[dowOf(day)];
export const dayNameBn = (day) => DAY_NAMES_BN[dowOf(day)];
export const dateShort = (day) => { const p = partsOf(day); return `${p.d} ${MONTHS[p.m - 1].slice(0, 3)}`; };
export const dateLong = (day) => { const p = partsOf(day); return `${DAY_NAMES[p.dow]}, ${p.d} ${MONTHS[p.m - 1]}`; };
export const bnDigits = (s) => String(s).replace(/\d/g, (c) => '০১২৩৪৫৬৭৮৯'[c]);
export const dateBn = (day) => { const p = partsOf(day); return `${bnDigits(p.d)} ${MONTHS_BN[p.m - 1]}, ${DAY_NAMES_BN[p.dow]}`; };
// Bengali month by name only: the almanacs disagree about the exact date, never about the season.
export const bnMonth = (day) => { const p = partsOf(day), k = p.m * 100 + p.d; const T = [[115, 'পৌষ'], [213, 'মাঘ'], [315, 'ফাল্গুন'], [415, 'চৈত্র'], [515, 'বৈশাখ'], [615, 'জ্যৈষ্ঠ'], [716, 'আষাঢ়'], [817, 'শ্রাবণ'], [919, 'ভাদ্র'], [1019, 'আশ্বিন'], [1117, 'কার্তিক'], [1217, 'অগ্রহায়ণ'], [1232, 'পৌষ']]; return T.find((x) => k < x[0])[1]; };

export const hoursOf = (s) => { if (typeof s === 'number') return s; const [h, m] = s.split(':'); return +h + (+m || 0) / 60; };
export const at = (day, h) => Math.round((day * DAY + hoursOf(h) * HOUR) * 1000) / 1000;      // at(3, '17:30') or at(3, 17.5)
export const dayAt = (t) => Math.floor(t / DAY);
export const hourAt = (t) => mod(t, DAY) / HOUR;
export const fmtH = (h) => { const m = Math.floor(mod(h, 24) * 60 + 1e-6); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
export const fmt = (t) => fmtH(hourAt(t));
export const span = (sec) => { const m = Math.round(sec / 60); if (m < 60) return `${m} min`; const h = Math.floor(m / 60), r = m % 60; return r ? `${h} h ${r} min` : `${h} ${h === 1 ? 'hour' : 'hours'}`; };

const N = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const M5 = ['', 'five past', 'ten past', 'quarter past', 'twenty past', 'twenty-five past', 'half past', 'twenty-five to', 'twenty to', 'quarter to', 'ten to', 'five to'];
// "twenty to seven", the way people say it
export const spoken = (t) => { const q = Math.round(hourAt(t) * 12), k = q % 12, h = Math.floor(q / 12) + (k > 6 ? 1 : 0); return k ? `${M5[k]} ${N[h % 12]}` : h % 24 === 0 ? 'midnight' : h === 12 ? 'noon' : `${N[h % 12]} o'clock`; };

// ---------------------------------------------------------------- the sun (NOAA equations; agrees with research/rhythm.json to the minute)
const sunMemo = new Map();
export function sunOf(day) {
  if (sunMemo.has(day)) return sunMemo.get(day);
  const T = ((EPOCH + day * 864e5) / 864e5 + 2440587.5 + 6.5 / 24 - 2451545) / 36525;           // Julian centuries at local noon
  const L0 = mod(280.46646 + T * (36000.76983 + T * 0.0003032), 360) * RAD, Mn = (357.52911 + T * (35999.05029 - 0.0001537 * T)) * RAD, e = 0.016708634 - T * 0.000042037;
  const C = (Math.sin(Mn) * (1.914602 - T * 0.004817) + Math.sin(2 * Mn) * 0.019993 + Math.sin(3 * Mn) * 0.000289) * RAD, om = (125.04 - 1934.136 * T) * RAD;
  const lam = L0 + C - (0.00569 + 0.00478 * Math.sin(om)) * RAD, eps = (23.439291 - 0.0130042 * T + 0.00256 * Math.cos(om)) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam)), y = Math.tan(eps / 2) ** 2;
  const eot = 4 / RAD * (y * Math.sin(2 * L0) - 2 * e * Math.sin(Mn) + 4 * e * y * Math.sin(Mn) * Math.cos(2 * L0) - 0.5 * y * y * Math.sin(4 * L0) - 1.25 * e * e * Math.sin(2 * Mn));
  const half = (zen) => Math.acos((Math.cos(zen * RAD) / (Math.cos(LAT * RAD) * Math.cos(dec))) - Math.tan(LAT * RAD) * Math.tan(dec)) / RAD * 4 / 60;
  const noon = (720 - 4 * LON - eot + 330) / 60, a = half(90.833), b = half(96);
  const s = { rise: noon - a, set: noon + a, dawn: noon - b, dusk: noon + b, noon, dec };     // hours of the day; dec in radians
  sunMemo.set(day, s); return s;
}
// How the day is divided in ordinary talk: bhor, sokal, dupur, bikel, godhuli, shondhe, raat.
export const PARTS_BN = { dawn: 'ভোর', morning: 'সকাল', noon: 'দুপুর', afternoon: 'বিকেল', godhuli: 'গোধূলি', evening: 'সন্ধে', night: 'রাত', late: 'গভীর রাত' };
export function partOf(t) {
  const h = hourAt(t), s = sunOf(dayAt(t));
  return h < s.dawn - 0.5 ? 'late' : h < s.rise + 0.4 ? 'dawn' : h < 11.5 ? 'morning' : h < 15 ? 'noon' : h < s.set - 0.5 ? 'afternoon' : h < s.dusk + 0.1 ? 'godhuli' : h < 21 ? 'evening' : 'night';
}
// "this morning", "in the evening": for sentences that mention a moment
export const partPhrase = (t) => ({ late: 'in the small hours', dawn: 'at dawn', morning: 'in the morning', noon: 'in the middle of the day', afternoon: 'in the afternoon', godhuli: 'at dusk', evening: 'in the evening', night: 'at night' })[partOf(t)];

// ---------------------------------------------------------------- the running clock
const ease = (x) => x * x * x * (x * (6 * x - 15) + 10);               // starts and ends at rest, so the light never jerks
const realFor = (sec) => clamp(1.4 + 1.6 * Math.sqrt(sec / HOUR), 1.6, 8);

export default class Clock {
  constructor(g = null) {
    this.g = g; this.t = at(0, START_H); this.base = BASE_RATE; this.lapseMax = LAPSE_RATE; this.rate = BASE_RATE;
    this.instant = false;                       // tests and the balance simulator: skip() jumps at once
    this.onStep = null;                         // (gameSeconds, t) for every slice of time, before the event at its end
    this.hooks = [];                            // (event, data) called before the hub's listeners: the rules act first
    this._timers = []; this._skip = null; this._queue = []; this._pause = new Set(); this._hold = false; this._k = 0; this._gen = 0; this._ext = 0; this._inside = false; this._slow = new Set();
  }

  get day() { return dayAt(this.t); }
  get h() { return hourAt(this.t); }
  get dow() { return dowOf(this.day); }
  get date() { return dateOf(this.day); }
  get str() { return fmt(this.t); }
  get part() { return partOf(this.t); }
  get lapse() { return !!this._skip || this._k > 0.02; }
  get lapseK() { return this._skip ? Math.sin(Math.PI * clamp(this._skip.el / this._skip.real, 0, 1)) ** 0.5 : this._k; }
  get why() { return this._skip ? this._skip.why : this._k > 0.02 ? 'wait' : null; }
  get paused() { return this._pause.size > 0; }
  set paused(v) { this.pause('hub', v); }
  fmt(t) { return fmt(t); } dayName(day) { return dayName(day); } sun(day = this.day) { return sunOf(day); } spoken(t = this.t) { return spoken(t); }

  emit(ev, data) { for (const f of this.hooks) f(ev, data); if (this.g && this.g.emit) this.g.emit(ev, data); }
  pause(who, on) { if (on) this._pause.add(who); else this._pause.delete(who); }
  hold(on) { this._hold = !!on; }
  // near a moving train a minute lasts a minute: slow('rail', true) lets the day ease from three to one
  slow(who, on) { if (on) this._slow.add(who); else this._slow.delete(who); }

  // Jump without living through the time between: loading, debugging, chapter starts.
  set(day, h = 0) { this.t = at(day, h); this._gen++; this._k = 0; const s = this._skip; this._skip = null; const q = this._queue.splice(0); this.emit('clock:set', { t: this.t, day }); if (s) s.done(); for (const x of q) x.done(); }

  // Runs fn once, in order with the hour events, when the game time passes t. Not saved.
  at(t, fn) { const x = { t, fn }; let i = this._timers.length; while (i && this._timers[i - 1].t > t) i--; this._timers.splice(i, 0, x); return () => { const k = this._timers.indexOf(x); if (k >= 0) this._timers.splice(k, 1); }; }

  // Time-lapse jump: await clock.skip(3600, { why: 'wait' }). A second skip waits for the first.
  skip(seconds, { why = 'wait', real } = {}) {
    if (!(seconds > 0)) return Promise.resolve(this.t);
    if (this.instant) { const w = this._skip; this._skip = { why, el: 0, real: 1 }; try { this._advance(this.t + seconds); } finally { this._skip = w; } return Promise.resolve(this.t); }
    return new Promise((res) => { const s = { seconds, why, real: Math.max(0.05, real ?? realFor(seconds)), el: 0, done: () => res(this.t) }; if (this._skip || this._inside) this._queue.push(s); else this._start(s); });
  }
  // The next time it is that o'clock.
  until(h, opt) { let d = hoursOf(h) * HOUR - this.h * HOUR; if (d <= 0.5) d += DAY; return this.skip(d, opt); }
  finishSkip() { if (this._skip) this._skip.el = this._skip.real; }
  _start(s) { s.from = this.t; s.to = this.t + s.seconds; this._skip = s; this.emit('lapse', { on: true, why: s.why, from: s.from, to: s.to, real: s.real }); }

  // Once per frame with real seconds. The Sim passes itself; if somebody else drives the clock the Sim's call does nothing.
  update(dt, by) {
    if (!by) this._ext = 4; else if (this._ext > 0) { this._ext--; return; }
    if (!this._skip && this._queue.length) this._start(this._queue.shift());
    const s = this._skip;
    if (s) {
      s.el += dt; const k = clamp(s.el / s.real, 0, 1), to = k >= 1 ? s.to : s.from + (s.to - s.from) * ease(k), was = this.t;
      this._advance(Math.max(this.t, to)); this.rate = dt > 0 ? (this.t - was) / dt : this.rate;
      if (k >= 1 && this._skip === s) { this._skip = null; this.rate = this.base; this.emit('lapse', { on: false, why: s.why }); s.done(); }
      return;
    }
    if (this.paused) { this.rate = 0; return; }
    const calm = this._slow.size ? 1 : BASE_RATE; this.base += clamp(calm - this.base, -dt * 4, dt * 4);
    const on = this._k > 0.02; this._k = clamp(this._k + (this._hold ? dt / 2.2 : -dt / 0.7), 0, 1);
    if (on !== this._k > 0.02) this.emit('lapse', { on: this._k > 0.02, why: 'wait' });
    this.rate = this.base * (this.lapseMax / this.base) ** (this._k * this._k * (3 - 2 * this._k));       // speeds up like a camera, not like a switch
    this._advance(this.t + dt * this.rate);
  }

  // Walks forward from boundary to boundary, so an eight hour jump still has eight hours in it.
  _advance(to) {
    const gen = this._gen, outer = this._inside; this._inside = true;
    try {
      while (this.t < to) {
        const hour = (Math.floor(this.t / HOUR) + 1) * HOUR, tm = this._timers[0], next = Math.min(to, hour, tm ? Math.max(this.t, tm.t) : Infinity), d = next - this.t;
        this.t = next; if (d > 0 && this.onStep) this.onStep(d, next);
        while (this._timers.length && this._timers[0].t <= this.t) { const x = this._timers.shift(); try { x.fn(this.t); } catch (e) { console.error('clock timer:', e); } if (gen !== this._gen) return; }
        if (next === hour) {
          const day = dayAt(next), h = Math.round(hourAt(next)) % 24;
          if (h === 0) this.emit('day', { day, date: dateOf(day), dow: dowOf(day) }); if (gen !== this._gen) return;
          this.emit('hour', { h, day, t: next }); if (gen !== this._gen) return;
        }
      }
    } finally { this._inside = outer; }
  }
}
