// The tram in his hands. The driver steps aside at the front platform and lets him work the controller: power, coast, brake, foot gong.
// The rails do the steering. While he drives, the car has its own place on the line; when he gives it back it goes on by the clock from
// where it stands (q.shift). It never runs into anybody: for people and vehicles on the rails it brakes by itself.
import { FLOOR, HALF, W } from './tram_model.js';
import { clamp } from '../core/math.js';

const TOP = 11.2, AT = [-0.05, FLOOR, HALF - 1.12], o1 = [0, 0], o2 = [0, 0];
export class Hand {
  constructor(g, tr) {
    this.g = g; this.tr = tr; this.q = null; this.s = 0; this.v = 0; this.a = 0; this.turn = 2.6; this.wind = 0.4; const S = g.spots, P = () => g.player; if (!S) return;
    S.add({ id: 'tram_take', r: 2.4, prio: 1, p: () => { const f = this.front(); return f ? f.world([AT[0], FLOOR + 0.9, AT[2]]) : null; }, label: 'Take the controller', bn: 'ট্রাম চালান', sub: () => 'The driver would like his tea', when: () => !this.q && !!this.front() && !(g.story && g.story.run) && !!g.sim, fn: () => this.take() });
    S.add({ id: 'tram_give', r: 3, prio: 1, p: () => (this.q ? P().p : null), label: () => (this.done() ? 'End of the line' : 'Give it back'), bn: 'ফেরত দিন', sub: () => this.say(), when: () => !!this.q, fn: () => this.give() });
  }
  front() { const P = this.g.player, f = P && P.frame; if (!f || f.kind !== 'tram' || f.car !== 0) return null; const l = f.local(P.p); return l[2] > 1.2 ? f : null; }
  last() { const H = this.q.T.H; return H[H.length - 1].s; }
  done() { return this.q && this.s > this.last() - 3; }
  // the stop he comes to next, and how far it is
  ahead() { if (!this.q) return null; const H = this.q.T.H; for (const h of H) if (h.i >= 0 && h.s > this.s + (this.v < 0.3 ? 14 : -4)) return h; return H[H.length - 1]; }
  say() { const h = this.ahead(); if (!h) return ''; const n = this.tr.T.stopName(this.q.T, h.i); return n ? `${n.n}, ${Math.max(0, Math.round((h.s - this.s) / 10) * 10)} m` : ''; }
  take() {
    const g = this.g, f = this.front(), q = f && this.tr.live.get(f.trip.key); if (!q) return; const o = this.tr.T.pos(q.T, g.clock.t + (q.shift || 0), {}); this.q = q; q.hand = this; q.shift = 0; this.s = o.s; this.v = o.v * 3; this.a = 0; this.gong = 0; if (this.tr.ride) this.tr.ride.paid = true;
    const P = g.player; P.sit({ p: AT.slice(), yaw: 0, h: 0, kind: 'stand', anim: 'idle', fixed: true, taken: false }); g.cam.yaw = f.yaw; g.cam.pitch = -0.19; g.cam.rideFirst = true; g.cam.outside = false; g.emit('drive', { on: true, kind: 'tram' });
    const F = g.s.flags; if (g.ui && g.ui.toast) g.ui.toast(F && F.trammed ? '“Slowly, slowly.”' : g.ui.touch && g.ui.touch.on ? 'Stick up for power, down to brake. The up arrow is the gong.' : 'W gives power, S brakes, Space is the gong, V looks from outside or inside. Stop at the stops, people are waiting.', { sub: '“She is older than both of us. Slowly.”', ms: F && F.trammed ? 4000 : 11000, icon: 'tram' }); if (F) F.trammed = 1;
  }
  // back to the clock: the moment of the timetable at which the car would stand where it stands now
  give() {
    const q = this.q, g = this.g, T = q && q.T; if (!q) return; const H = T.H; let k = 0; while (k < H.length - 1 && H[k + 1].s <= this.s + 1.5) k++; let t = H[k].a + 4; if (this.s > H[k].s + 2 && k < H.length - 1) { let a = H[k].d, b = H[k + 1].a; const o = {}; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (this.tr.T.pos(T, m, o).s < this.s) a = m; else b = m; } t = (a + b) / 2; }
    q.hand = null; q.shift = t - g.clock.t; this.q = null; const P = g.player, f = P.frame; if (f && P.seat && P.seat.fixed) { P.seat = null; P.lp = [0.25, FLOOR, 2.4]; } g.emit('drive', { on: false }); if (g.ui && g.ui.toast) g.ui.toast('The driver wipes the brass handle before he takes it.', { icon: 'tram' });
  }
  // what stands on the rails ahead: the distance to it from the front of the car
  clear(path, far) {
    const g = this.g, X = this.X || (this.X = []); X.length = 0; const c = this.q.cars[0].p, R = far + 8, put = (x, z, r) => { const dx = x - c[0], dz = z - c[2]; if (dx * dx + dz * dz < R * R) X.push(x, z, r); }; if (g.people && g.people.crowd) for (const p of g.people.crowd.live) if (Math.abs(p.y) < 1) put(p.x, p.z, 0.3);
    const D = this.tr.g.traffic.drive; if (D) { const cars = (v) => { const h = Math.max(0, v.len / 2 - v.wid / 2); put(v.x + v.dx * h, v.z + v.dz * h, v.wid / 2); put(v.x - v.dx * h, v.z - v.dz * h, v.wid / 2); if (v.len > 6) put(v.x, v.z, v.wid / 2); }; for (const v of D.list) cars(v); for (const v of D.parked) cars(v); const w = g.traffic.wheel; if (w && w.car) cars(w.car); } for (const q of this.tr.live.values()) if (q !== this.q && !q.hide) { const b = q.cars[1].p; put(b[0], b[2], 1.2); }
    if (!X.length) return 99; for (let u = 0.5; u < far; u += 1) { path.at(Math.min(path.len, this.s + u), o1); for (let i = 0; i < X.length; i += 3) { const dx = X[i] - o1[0], dz = X[i + 1] - o1[1], r = W + 0.12 + X[i + 2]; if (dx * dx + dz * dz < r * r) return u; } } return 99;
  }
  // one frame at the controller; o is filled as the timetable would fill it
  steer(q, path, o, dt) {
    const g = this.g, I = g.input, H = q.T.H, P = g.player; if (!P.frame || P.frame.trip !== q.T) { this.give(); return this.tr.T.pos(q.T, g.clock.t + q.shift, o); } const can = P.free && (g.mode === 'ride' || g.mode === 'walk'); let my = 0; if (can) my = I.move()[1]; const wet = (g.env && g.env.wet) || 0;
    let a = my > 0.06 ? 1.15 * my * clamp((TOP - this.v) / 2, 0, 1) : my < -0.06 ? 1.9 * my : -0.1; if (can && I.down('stroll')) a = -2.4; if (!can) a = -1.4; const far = 6 + (this.v * this.v) / 2.4; this.tc = (this.tc || 0) - dt; if (this.tc <= 0) { this.tc = 0.1; this.free = this.clear(path, far); } else this.free = Math.max(0, (this.free ?? 99) - this.v * dt); const lim = Math.min(Math.sqrt(2 * 1.7 * Math.max(0, this.free - 1.6)), Math.sqrt(2 * 1.2 * Math.max(0, this.last() - this.s)));
    let v = clamp(this.v + a * (1 - 0.25 * wet) * dt, 0, TOP); if (v > lim) v = Math.max(lim, this.v - 3.2 * dt, 0); if (v < 0.03 && my < 0.06) v = 0; this.turn += ((my > 0.06 ? 0.5 + 0.5 * (1 - my) : my < -0.06 ? 3.0 : 2.2) - this.turn) * Math.min(1, dt * 7); this.wind += ((my < -0.06 ? 1.1 : -0.3) - this.wind) * Math.min(1, dt * 5); this.a = (v - this.v) / Math.max(dt, 1e-3); this.v = v; this.s = Math.min(this.last(), this.s + v * dt);
    this.gong -= dt; if (can && I.pressed('hop') && this.gong <= 0) { this.gong = 0.35; const c = q.cars[0].p, A = g.audio; if (A && A.play) A.play('tram_bell', { p: [c[0], 1.5, c[2]], gain: 1.2 }); const D = g.traffic.drive, s = Math.sin(q.cars[0].yaw), k = Math.cos(q.cars[0].yaw); for (const w of D.list) { const dx = w.x - c[0], dz = w.z - c[2], al = dx * s + dz * k; if (al > 0 && al < 24 && Math.abs(dx * k - dz * s) < 3) w.jump = 1.5; } }
    let b = 0, bd = 1e9; for (let i = 0; i < H.length; i++) if (H[i].i >= 0 && Math.abs(H[i].s - this.s) < bd) { bd = Math.abs(H[i].s - this.s); b = i; } o.s = this.s; o.v = v / 3; o.halt = clamp(b, 1, Math.max(1, H.length - 2)); o.state = v < 0.05 ? 'dwell' : 'run'; o.stop = v < 0.05 && bd < 16 ? H[b].i : -1; const n = this.ahead(); o.next = n.i; o.left = my < -0.3 && v > 2 ? 5 : 99; void o2; return o;
  }
}
