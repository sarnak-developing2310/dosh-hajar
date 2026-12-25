// Letting time go by. A tap on T (on a touch screen the clock button) opens a small board: a quarter of an hour, an hour, till noon,
// or until the person he is looking for comes. Holding T still lets the day run while he walks. Where somebody is expected later
// a spot says so and offers to wait, and the stalls do the same at a shut shutter (see index.js).
import { HOUR, DAY, dayAt, hourAt, dayName } from '../sim/clock.js';
import { sayHour } from '../sim/hours.js';
import { RESIDENTS, CAST } from '../story/cast.js';
import { WHERE } from '../story/where.js';

export const LONG = 5.5 * HOUR;          // nobody stands before a shutter longer than this
const MARKS = [[8.5, 'Till the morning rush'], [12, 'Till noon'], [16, 'Till four, when the shops wake up again'], [18, 'Till the lamps come on'], [21, 'Till nine at night']];
const TAP = 0.32, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// "half past 10", "half past 10 tomorrow", "Monday at half past 10"
export const when = (t, now) => { const d = dayAt(t) - dayAt(now), h = sayHour(hourAt(t)); return d <= 0 ? h : d === 1 ? h + ' tomorrow' : `${dayName(dayAt(t))} at ${h}`; };
export const spell = (sec) => { const m = Math.max(5, Math.round(sec / 300) * 5), h = Math.floor(m / 60), r = m % 60; return h ? (h === 1 ? 'an hour' : `${h} hours`) + (r ? ` and ${r} minutes` : '') : `${m} minutes`; };
// The next time somebody comes to a place of theirs, or null within eight days
export function due(r, now) { const d0 = dayAt(now); for (let d = d0; d < d0 + 8; d++) { if (r.off && r.off.includes((1 + d) % 7)) continue; if (r.days && (d < r.days[0] || d > r.days[1])) continue; const t = d * DAY + r.h[0] * HOUR; if (t > now) return t; } return null; }

export class Pass {
  constructor(g) { this.g = g; this.held = 0; this.on = false; this.t = 0; this.L = new Map(); }
  // Who belongs to a place: the first in the list, out of doors, with no conditions attached
  host(at) { return RESIDENTS.find((r) => r.at === at && !r.if && !r.only && WHERE[at] && !WHERE[at].in) || null; }
  here(at) { const st = this.g.story, h = this.host(at); return !!(h && st && st.stage && RESIDENTS.some((r) => r.id === h.id && r.at === at && st.stage.on(r))); }
  next(at) { const h = this.host(at), now = this.g.clock.t; let b = null; if (h) for (const r of RESIDENTS) if (r.id === h.id && r.at === at) { const t = due(r, now); if (t !== null && (b === null || t < b)) b = t; } return b === null ? null : { t: b, who: h.id, call: (CAST[h.id] && CAST[h.id].call) || 'him' }; }
  // the person the line at the top of the screen sends him to, if they are not there yet
  expected() { const st = this.g.story, o = st && st.objective && st.objective(); if (!o || !o.p) return null; for (const k in WHERE) { const w = WHERE[k]; if (Math.abs(w.x - o.p[0]) < 0.5 && Math.abs(w.z - o.p[2]) < 0.5 && this.host(k)) return this.here(k) ? null : this.next(k); } return null; }

  // Runs the clock to t while he stands where he is and looks at his phone
  async until(t, why = 'wait') {
    const g = this.g, c = g.clock, P = g.player, H = g.people && g.people.hero, sec = t - c.t; if (this.on || !c.skip || !(sec > 1)) return false; this.on = true; const free = P.free; P.free = false; P.speed = 0; if (P.vel && P.vel.fill) P.vel.fill(0);
    if (!P.seat) { P.act = 'wait'; if (H && H.play) try { H.play('phone', { loop: true }); if (H.hold) H.hold('phone'); } catch { /* he just stands */ } }
    try { await c.skip(sec, { why, real: clamp(2.2 + (1.05 * sec) / HOUR, 2.4, 7) }); }
    finally { if (P.act === 'wait') { P.act = null; if (H) try { H.hold(null); H.play('idle'); } catch { /* fine */ } } P.free = free; this.on = false; }
    return true;
  }
  async menu() {
    const g = this.g, c = g.clock, now = c.t, L = [], at = new Map(), put = (id, t, name, sub) => { if (t - now < 240 || [...at.values()].some((q) => Math.abs(q - t) < 600)) return; at.set(id, t); L.push({ id, t: name, sub, icon: 'clock' }); };
    if (this.on || g.mode !== 'walk' || !g.ui || !g.ui.menu || g.ui.busy || g.spots.busy || (g.story && g.story.run) || !c.skip) return; const q = this.expected();
    if (q && q.t - now < 15 * HOUR) put('who', q.t + 90, 'Till ' + when(q.t, now), `${q.call[0].toUpperCase() + q.call.slice(1)} comes then. ${spell(q.t - now)}`.replace(/\. ([a-z])/, (m, a) => '. ' + a.toUpperCase()));
    L.push({ id: 'q', t: 'A quarter of an hour', sub: 'Till ' + sayHour(hourAt(now + 900)), icon: 'clock' }); at.set('q', now + 900); L.push({ id: 'h', t: 'An hour', sub: 'Till ' + sayHour(hourAt(now + HOUR)), icon: 'clock' }); at.set('h', now + HOUR);
    let n = 0; for (const [h, name] of MARKS) { const t = dayAt(now) * DAY + h * HOUR; if (n < 2 && t - now > 1.4 * HOUR && t - now < LONG) { put('m' + h, t, name, spell(t - now)); n++; } }
    g.spots.busy = true; try { const id = await g.ui.menu({ title: 'Let time pass', bn: 'একটু দাঁড়াই', sub: `It is ${c.str}. You can also hold T and walk on.`, items: L, no: 'No, go on' }); if (id) await this.until(at.get(id)); } finally { g.spots.busy = false; }
  }
  // At a place where somebody is expected: how long, and whether to stand there for it
  async wait(at) { const g = this.g, q = this.next(at), now = g.clock.t; if (!q) return; const Name = q.call[0].toUpperCase() + q.call.slice(1); if (q.t - now > LONG) { if (g.ui && g.ui.toast) g.ui.toast(`Nobody here. ${Name} comes at ${when(q.t, now)}.`.replace('at Mon', 'on Mon').replace(/at (Tues|Wednes|Thurs|Fri|Satur|Sun)/, 'on $1'), { icon: 'clock' }); return; } await this.until(q.t + 90); }

  update(dt) {
    const g = this.g, I = g.input; if (!I || !g.player) return;
    if (I.pressed('lapse')) this.held = 1e-3; else if (this.held > 0) { if (I.down('lapse')) this.held += dt; else { const tap = this.held < TAP; this.held = 0; if (tap) this.menu(); } }
    if ((this.t -= dt) > 0) return; this.t = 0.7; const S = g.spots, st = g.story, P = g.player.p, seen = new Set();
    if (g.mode === 'walk' && st && st.stage && g.s.flags && g.s.flags.begun) for (const r of RESIDENTS) { const w = WHERE[r.at]; if (seen.has(r.at) || !w || w.in || Math.hypot(w.x - P[0], w.z - P[2]) > 14 || this.host(r.at) !== r || this.here(r.at)) continue; const q = this.next(r.at); if (!q) continue; seen.add(r.at); if (this.L.has(r.at)) continue;
      this.L.set(r.at, S.add({ id: 'wait_' + r.at, p: () => [w.x, g.player.p[1] + 1, w.z], r: 3.2, dy: 3, prio: 0.6, label: 'Wait for ' + q.call, bn: 'অপেক্ষা', sub: () => { const n = this.next(r.at); return n ? 'Comes at ' + when(n.t, g.clock.t) : ''; }, when: () => !this.on && !(st && st.run) && !this.here(r.at), fn: () => this.wait(r.at) })); }
    for (const [k, off] of this.L) if (!seen.has(k)) { off(); this.L.delete(k); }
  }
}
