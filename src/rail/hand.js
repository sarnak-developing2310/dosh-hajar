// A metro or a local train in his hands: power, brake, doors, and the mark at the end of the platform. The rails do the steering, the train ahead and the end of the
// line do the rest: it never comes closer than it should. While he drives, the train has its own place on the line and the trains behind it wait their turn; given
// back, it goes on by the timetable from where it stands (q.shift), as the trams do.
import { METRO, LOCAL } from './models.js';
import { SEAT_AT } from './cab_model.js';
import { pos } from '../sim/timetable.js';
import { clamp } from '../core/math.js';

const DAY = 86400, RUN = { metro: { top: 22.2, up: 1.05, dn: 1.25, tol: 5, wage: 30 }, rail: { top: 26.4, up: 0.72, dn: 0.95, tol: 9, wage: 30 } }, REACH = 34, TMP = {};
export class Hand {
  constructor(R) { this.R = R; this.g = R.g; this.q = null; this.s = 0; this.v = 0; this.a = 0; this.turn = 0; this.brk = 0; this.good = 0; }
  spots() {
    const S = this.g.spots, P = this.g.player; if (!S || this.sp) return; this.sp = 1; const sub = () => 'The driver would like his tea';
    S.add({ id: 'rail_take', r: 2.6, prio: 1.2, p: () => { const e = this.at(); return e ? e.f.world([0, e.K.fl + 1, e.K.len / 2 - 0.5]) : null; }, label: 'Drive the train', bn: 'ট্রেন চালান', sub, when: () => !this.q && !!this.at() && !(this.g.story && this.g.story.run) && !!this.g.sim, fn: () => this.take(this.at()) });
    S.add({ id: 'rail_give', r: 3, prio: 1.2, p: () => (this.q ? P.p : null), label: () => (this.done() ? 'End of the line' : 'Give it back'), bn: 'ফেরত দিন', sub: () => this.say(), when: () => !!this.q, fn: () => this.give() });
  }
  // the front of a train he is in, or that stands beside him at the platform: { q, f, K }
  at() {
    const P = this.g.player, F = P.frame; if (F) { if (!F.rail || F.car !== 0 || F.body.w.empty) return null; const K = F.body.w.kind === 'metro' ? METRO : LOCAL; return F.local(P.p)[2] > K.len / 2 - 3.2 ? { q: F.body, f: F, K } : null; } if (P.bike || P.seat) return null;
    for (const q of this.R.live.values()) { if (q.w.empty || q.state !== 'dwell' || q.v > 0.05 || q.left < 3) continue; const e = q.cars[0], f = e.frame; if (!f) continue; const K = q.w.kind === 'metro' ? METRO : LOCAL, l = f.local(P.p); if (Math.abs(l[2] - K.len / 2 + 0.5) < 2.4 && Math.abs(l[0]) < K.hw + 2.6 && Math.abs(l[1] - K.fl) < 1.3) return { q, f, K }; } return null;
  }
  take(o) {
    const g = this.g, P = g.player, q = o && o.q; if (!q || this.q) return; const w = q.w, K = o.K; this.q = q; q.hand = this; this.R2 = RUN[w.kind]; this.K = K; this.s = q.s; this.v = q.v || 0; this.a = 0; this.good = 0; this.H = []; for (let i = 0; i < w.q.A.length; i++) if (w.q.I[i] >= 0) this.H.push({ i, k: w.q.I[i], s: w.q.S[i], side: (pos(w, w.day * DAY + (w.q.A[i] + w.q.D[i]) / 2, TMP) || {}).side || 'L' });
    this.here = this.H.find((h) => Math.abs(h.s - this.s) < REACH && this.v < 0.1) || null; this.door = this.here ? 1 : 0; this.td = this.here ? 9 : 0; this.shutting = 0; this.told = null; if (!P.frame) { if (P.seat) P.stand(); P.board(o.f, [SEAT_AT[0], K.fl, K.len / 2 - 0.6], 0); }
    P.sit({ p: [SEAT_AT[0], K.fl, K.len / 2 + SEAT_AT[2]], yaw: 0, h: 0.46, kind: 'sit', fixed: true, taken: false }); g.cam.yaw = o.f.yaw; g.cam.pitch = -0.1; g.cam.rideFirst = true; g.cam.outside = false; g.emit('drive', { on: true, kind: w.kind });
    const F = g.s.flags, n = F && F['drove_' + w.kind], T = g.ui && g.ui.touch && g.ui.touch.on; if (g.ui && g.ui.toast) g.ui.toast(n ? '“Mind the mark, not the clock.”' : T ? 'Stick up for power, down to brake. Stop at the mark; the doors see to themselves.' : 'W gives power, S brakes, C is the hard brake, Space the horn, V looks from outside. Stop at the mark; the doors see to themselves.', { sub: 'The distance to the mark is on the button below', ms: n ? 4000 : 12000, icon: w.kind === 'metro' ? 'metro' : 'rail' }); if (F) F['drove_' + w.kind] = 1;
  }
  last() { return this.H[this.H.length - 1]; }
  done() { return !!this.q && this.here === this.last() && this.v < 0.05; }
  next() { return this.H.find((h) => h !== this.here && h !== this.left && h.s > this.s - (this.v > 0.3 ? 4 : REACH) && (!this.here || h.i > this.here.i)) || this.last(); }
  say() { if (!this.q) return ''; const st = this.q.l.st; if (this.here) return this.shutting ? 'Doors closing' : this.done() ? st[this.here.k].n : `${st[this.here.k].n}. Next: ${st[this.next().k].n}`; const h = this.next(), d = h.s - this.s; return d < -1 ? `${Math.round(-d)} m past the mark, hold S to creep back` : `${st[h.k].n}, ${d > 300 ? Math.round(d / 50) * 50 : d > 60 ? Math.round(d / 10) * 10 : Math.max(0, Math.round(d))} m`; }
  give(quiet) {
    const q = this.q, g = this.g; if (!q) return; const w = q.w, Q = w.q, n = Q.A.length - 1; let k = 0; while (k < n && Q.S[k + 1] <= this.s + REACH) k++; let u = this.here ? Q.A[this.here.i] + Math.min(6, (Q.D[this.here.i] - Q.A[this.here.i]) * 0.4) : Q.A[k] + 1; if (!this.here && k < n) { let a = Q.D[k], b = Q.A[k + 1]; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (pos(w, w.day * DAY + m, TMP).s < this.s) a = m; else b = m; } u = (a + b) / 2; } if (this.done()) u = Math.max(Q.A[n], Q.D[n] - 12);
    q.hand = null; q.shift = u + w.day * DAY - g.clock.t; this.q = null; const P = g.player, f = P.frame; if (f && P.seat && P.seat.fixed) { P.seat = null; P.lp = [0, this.K.fl, this.K.len / 2 - 1.4]; P.lyaw = Math.PI; g.cam.yaw = f.yaw + Math.PI; } g.emit('drive', { on: false }); if (quiet) return;
    const m = this.good * this.R2.wage; if (m && g.sim && g.sim.eco) g.sim.eco.earn(m, `Relief driver, ${this.good} station${this.good > 1 ? 's' : ''}`); if (g.ui && g.ui.toast) g.ui.toast(m ? `${this.good} station${this.good > 1 ? 's' : ''}, ₹${m} for the relief driver` : 'The driver folds his newspaper and takes his seat.', { icon: w.kind === 'metro' ? 'metro' : 'rail' });
  }
  // the tail of the train ahead on the same line
  gap() { const w = this.q.w, L = this.q.l; let b = 1e9; for (const o of this.R.live.values()) if (o !== this.q && o.w.line === w.line && o.w.dir === w.dir && o.s > this.s + 5 && o.state !== 'yard') b = Math.min(b, o.s - this.s - L.len - 25); return b; }
  // one frame at the controller; o is filled as the timetable would fill it
  steer(o, dt) {
    const g = this.g, q = this.q, I = g.input, P = g.player, R = this.R2, metro = q.w.kind === 'metro', can = P.free && (g.mode === 'ride' || g.mode === 'walk'), my = can ? I.move()[1] : 0, hard = can && I.down('stroll'); let v = this.v, a = 0; if (!P.frame || P.frame.body !== q) { this.give(true); return false; }
    const h = this.here, end = this.last().s - this.s, D = metro ? 1.6 : 0.6; if (h) { // at a platform: the doors
      this.td += dt; v = 0; if (this.shutting) { this.shutting += dt; this.door = clamp(1 - (this.shutting - (metro ? 1.0 : 0)) / D, 0, 1); if (this.door <= 0) { this.here = null; this.left = h; } } else { this.door = clamp(this.door + dt / D, 0, 1); if (my > 0.3 && h !== this.last()) { if (this.td > (metro ? 6 : 4)) { this.shutting = 0.001; if (metro && g.audio && g.audio.play) { const c = q.cars[0].p; g.audio.play('metro_chime', { p: [c[0], c[1] + 1.4, c[2]] }); } } else if (this.told !== h) { this.told = h; if (g.ui && g.ui.toast) g.ui.toast('“People are still getting in.”', { ms: 2200 }); } } }
    } else {
      this.door = 0; const nx = this.next(), d = nx.s - this.s; a = hard ? -1.5 * R.dn : my > 0.06 ? R.up * my * clamp((R.top - v) / 5, 0, 1) * clamp(1.15 - v / R.top / 1.6, 0.4, 1) : my < -0.06 ? R.dn * my : -0.03; if (!can) a = -0.9; const lim = Math.sqrt(2 * 0.85 * Math.max(0, Math.min(end + 0.2, this.gap()))); v += a * dt; if (v > lim) v = Math.max(lim, this.v - 1.8 * dt); if (my < -0.06 && this.v <= 0.02 && d < -0.5 && d > -REACH) v = Math.max(-1.4, this.v - 0.5 * dt); /* a little too far: creep back */ else if (this.v < 0) v = Math.min(0, this.v + 1.5 * dt); else v = Math.max(0, v); if (Math.abs(v) < 0.04 && my < 0.06 && my > -0.06) v = 0;
      if (Math.abs(v) < 0.03 && my <= 0.06 && nx !== this.left && Math.abs(d) <= R.tol) { v = 0; this.here = nx; this.td = 0; this.shutting = 0; this.door = 0; this.good++; const c = Math.abs(d); if (g.ui && g.ui.toast) g.ui.toast(c < 0.8 ? 'On the mark' : `${c.toFixed(1)} m ${d > 0 ? 'short of' : 'past'} the mark`, { sub: c < 0.8 ? 'The guard shows a thumb out of the last window' : 'Good enough, the doors open', icon: metro ? 'metro' : 'rail' }); if (g.sim && g.sim.skills && g.sim.skills.gain) g.sim.skills.gain('roads', 1); }
    }
    this.a = (v - this.v) / Math.max(dt, 1e-3); this.v = v; this.s += v * dt; if (this.left && Math.abs(this.left.s - this.s) > REACH) this.left = null; const k = Math.min(1, dt * 7); this.turn += ((h ? 0 : my > 0.06 ? 0.35 + 0.9 * my : 0) - this.turn) * k; this.brk += ((h || hard ? 1.3 : my < -0.06 ? 0.25 + 0.75 * -my : 0) - this.brk) * k;
    if (can && I.pressed('hop') && !(this.th > g.env.time)) { this.th = g.env.time + 1.2; const c = q.cars[0].p, A = g.audio; if (A && A.play) A.play('train_horn', { p: [c[0], c[1] + 1.6, c[2]], gain: metro ? 0.6 : 1 }); }
    const H = this.here, n = this.next(); o.s = this.s; o.v = Math.abs(v); o.a = this.a; o.state = H ? 'dwell' : 'run'; o.stop = H ? H.k : -1; o.next = H === this.last() ? -1 : n.k; o.side = H ? H.side : ''; o.door = H ? (metro ? this.door : 1) : 0; o.left = H ? (this.shutting ? Math.max(0.2, 2.6 - this.shutting) : 60) : n.s - this.s < 120 && my < 0 ? 6 : 99; return true;
  }
}
