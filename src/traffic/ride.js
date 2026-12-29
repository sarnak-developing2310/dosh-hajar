// Vehicles with him inside.
//   Ride   he is a passenger: the taxi, auto, rickshaw or bus stays a real vehicle of the traffic (it waits at lights, brakes for people),
//          only its way is no longer left to chance but follows the road graph to the place he named.
//   Wheel  he drives: a car, an auto, a scooter or a motorbike, hired at a taxi stand by the hour. Weight on springs, grip that ends,
//          brakes that need room. Nobody is ever run over: he brakes for people by himself. An empty taxi is waved at; fares are his.
import { RideFrame } from '../world/rides.js';
import { fareFor, taxiAsk } from '../sim/fares.js';
import { KIND, lin } from './drive.js';
import { BUS_SEAT } from './cabin.js';
import { qEuler, qRot, qMul, qAxis, wrapPi, damp, clamp } from '../core/math.js';

const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN'), pick = (a) => a[(Math.random() * a.length) | 0], wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const near = (R, L, x, z) => { let b = 1e18, s = 0, lat = 0; const p = L.p; for (let k = 0; k < L.s.length - 1; k++) { const a = k * 3, dx = p[a + 3] - p[a], dz = p[a + 5] - p[a + 2], l = Math.hypot(dx, dz) || 1e-6, u = clamp(((x - p[a]) * dx + (z - p[a + 2]) * dz) / (l * l), 0, 1), ex = x - p[a] - dx * u, ez = z - p[a + 2] - dz * u, d = ex * ex + ez * ez; if (d < b) { b = d; s = L.s[k] + l * u; lat = (ez * dx - ex * dz) / l; } } return { s, d: Math.sqrt(b), lat }; };

// where he sits: x, z, and p.y so that his eyes come 1.13 m higher
const SEAT = { amb: [0.33, 0.13, -0.86], ntaxi: [0.33, 0.13, -0.86], btaxi: [0.33, 0.13, -0.86], auto: [0.26, 0.28, -0.52], rick: [0, 0.62, -0.42] }, SNAME = { amb: 'taxi', ntaxi: 'taxi', btaxi: 'taxi', auto: 'auto', rick: 'rickshaw' };
export class Ride {
  constructor(g, tr) {
    this.g = g; this.tr = tr; this.v = null; const S = g.spots, P = () => g.player; if (!S) return;
    S.add({ id: 'ride_ask', p: () => (this.v && !this.over ? P().p : null), r: 3, label: () => 'To ' + this.to.t, sub: () => this.left(), bn: 'চলুন', when: () => !!this.v && !this.over, fn: () => this.ask() });
    S.add({ id: 'bus_on', r: 4.6, prio: 0.2, p: () => (this.bus ? this.door(this.bus) : null), label: () => 'Bus ' + this.bus.route.no, bn: 'বাস', sub: () => 'towards ' + this.bus.head, when: () => !!this.bus && this.bus.hold > 0.6 && !P().seat && !P().frame && !(g.story && g.story.run) && !!g.sim, fn: () => this.getOn() });
  }
  left() { const v = this.v; if (!v) return ''; const m = this.metres(); return m > 950 ? (m / 1000).toFixed(1) + ' km more' : Math.round(m / 50) * 50 + ' m more'; }
  metres() { const v = this.v, R = this.g.roads; let m = v.con ? v.con.len - v.s : v.L.len - v.s; for (let i = v.pi + (v.con ? 1 : 1); i < v.plan.length; i++) m += R.eLen[v.plan[i] >> 1]; const L = v.plan.length > 1 ? this.end : 0; return Math.max(0, m - L); }
  // puts vehicle v on the way to q. false when the roads do not lead there
  plan(v, q, o = {}) {
    const g = this.g, R = g.roads, t = g.clock.t, D = this.tr.drive; let w = null; try { w = R.route([v.x, v.z], [q.x, q.z], { mode: 'car', t, ...o }); } catch (e) { console.error('ride', e); } if (!w || !w.arcs || !w.arcs.length || w.len < 60) return false;
    const A = w.arcs, n = R.laneCount(A[0], t); if (!n) return false; let L = null, b = null; for (let i = 0; i < n; i++) { const l = R.lane(A[0], i, t), h = near(R, l, v.x, v.z); if (!b || h.d < b.d) { b = h; L = l; } } if (!L || b.d > 16) return false;
    if (v.still) { D.parked = D.parked.filter((p) => p !== v); const K = KIND[v.kind]; v = { kind: v.kind, K, k: 0, latT: 0, v: 0, len: K.len, wid: K.wid, x: v.x, y: v.y, z: v.z, dx: v.dx, dz: v.dz, yaw: v.yaw, pitch: 0, a: 0, wait: 0, pass: 0, hold: 0, stopAt: -1, turn: '', seed: v.seed, mood: 1, col: v.col, col2: v.col, two: false, vx: 0, vz: 0, blink: 0, id: ++D.n, bd: null, route: null }; D.list.push(v); }
    v.L = L; v.con = null; v.s = b.s; v.k = 0; v.lat = clamp(b.lat, -3.5, 3.5); v.latT = 0; v.plan = A; v.pi = 0; v.goal = [q.x, q.z]; v.mood = 1.08; v.hold = 0; v.gone = 0; v.mine = 1; v.jump = 6; if (!L._t) D.study(L, D.stopsNear(L)); D.enter(v); const G = R.lane(A[A.length - 1], 0, t); this.end = G ? Math.max(0, G.len - near(R, G, q.x, q.z).s) : 0; this.len = w.len; return v;
  }
  // he gets in and is driven to q = { x, z, t, yaw, sec, km }. Resolves when he stands on the pavement again
  async go(v, q, o = {}) {
    const g = this.g, P = g.player, U = g.ui; v = this.plan(v, q, o); if (!v) return false; const D = this.tr.drive, k = v.kind, big = v.K.big, s = big ? [0.84, 0.9, BUS_SEAT(v.len - 0.1)] : SEAT[k] || SEAT.amb, closed = !big && k !== 'auto' && k !== 'rick';
    const f = (this.f = new RideFrame({ id: 'ride', kind: SNAME[k] || 'bus', line: v.route ? v.route.no : '', len: v.len, wid: v.wid, h: big ? 3 : 1.6, y: 0, small: true, noAuto: true, locked: true, seats: [], doors: [] })); f.closed = closed || !!big; const seat = { p: s.slice(), yaw: 0, h: 0.4, kind: 'sit', fixed: true, taken: false };
    this.v = v; this.to = q; this.over = false; this.t0 = g.clock.t; this.stuck = 0; this.sec = q.sec || this.len / 6; v.hold = 1.6; this.set(0.016); if (g.audio && g.audio.play && !big && k !== 'rick') g.audio.play('car_door', { p: [v.x, v.y + 0.8, v.z] }); g.rides && g.rides.add(f); P.board(f, s, 0); P.sit(seat); g.cam.yaw = v.yaw; g.cam.pitch = -0.02; g.cam.rideFirst = true;
    if (g.audio && g.audio.play && closed) setTimeout(() => { g.audio.play('car_door', { p: P.p }); g.audio.play('engine_start', { p: P.p }); }, 500); const F = g.s.flags; if (F && !F.rode && U && U.toast) { F.rode = 1; U.toast(g.ui.touch && g.ui.touch.on ? 'Drag to look about. The hand button stops or skips the way.' : 'Look about with the mouse. V shows the car from outside, E to stop or to skip the way.', { ms: 8000 }); }
    return new Promise((ok) => (this.ok = ok));
  }
  set(dt) { const v = this.v, f = this.f, c = v.wid > 1 ? 1 : 1.4; this.ph = (this.ph || 0) + v.v * dt; const n = Math.sin(this.ph * 1.9) * 0.6 + Math.sin(this.ph * 4.3 + 1) * 0.4, w = wrapPi(v.yaw - (this.py ?? v.yaw)) / Math.max(dt, 0.004); this.py = v.yaw; this.rl = damp(this.rl || 0, clamp(w * v.v * 0.012, -0.05, 0.05), 4, dt); v.roll = this.rl + n * 0.0035 * Math.min(1, v.v / 5) * c; const a = clamp(v.a, -4, 3), S = Math.sin(v.yaw), K = Math.cos(v.yaw); f.set([v.x, v.y + Math.abs(n) * 0.006 * Math.min(1, v.v / 5), v.z], qEuler(v.yaw, v.pitch || 0, v.roll), [S * v.v, 0, K * v.v], [S * a, 0, K * a]); }
  update(dt) {
    const g = this.g, D = this.tr.drive, P = g.player; if (!this.v) return this.look(dt); const v = this.v; if (P.frame !== this.f) return this.drop(); this.set(dt); if (this.over) return;
    if (!D.list.includes(v)) { this.end = 0; return this.skip(); } // the road ended under him (one-way hours): the rest passes in a fade
    this.stuck = v.v < 0.3 && !v.red && !(v.hold > 0 && v.hold < 1e3) ? this.stuck + dt : 0; const last = v.pi >= v.plan.length - 1 && !v.con && v.stopAt > 0;
    if (v.hold > 1e3 || (last && v.stopAt - v.s < 22 && this.stuck > 1.5)) return this.finish(); if (this.stuck > 7) { v.jump = 5; this.stuck = 0; }
  }
  // the vehicle goes back to being one of many
  drop() { const v = this.v, f = this.f; this.v = null; this.f = null; this.over = false; if (v) { v.mine = 0; v.plan = null; v.roll = 0; v.stopAt = -1; v.hold = v.K.big ? 3 : 1.8; if (this.tr.drive.list.includes(v) && !v.con) this.tr.drive.enter(v), (v.hold = 1.8); } if (f && this.g.rides) this.g.rides.frames.delete(f); const ok = this.ok; this.ok = null; if (ok) ok(true); }
  out() { const g = this.g, P = g.player, v = this.v, f = this.f, C = g.people && g.people.crowd && g.people.crowd.lanes; let q = null; const zs = v.K.big ? [v.len > 9 ? 3.5 : 2.2, -2.3] : [-0.6, 0.6]; for (const e of [1, 1.7, 2.6]) for (const z of zs) { const w = f.world([v.wid / 2 + 0.5 * e, 0.1, z]); if (!q) q = w; if (!C || !C.blocked(w[0], g.world.floor(w[0], w[2], w[1] + 0.6), w[2], 0.3)) { P.alight(w, wrapPi(v.yaw + 1.2)); return; } } P.alight(q, wrapPi(v.yaw + 1.2)); }
  async finish() { if (this.over) return; this.over = true; const g = this.g, v = this.v, q = this.to, U = g.ui; await wait(500); if (!this.v) return; if (g.audio && g.audio.play && !v.K.big) g.audio.play('car_door', { p: g.player.p }); this.out(); this.drop(); g.cam.snap(g.player.yaw); if (g.sim && g.sim.feel && g.sim.feel.need) g.sim.feel.need('energy', 2); if (U && U.toast && !q.here) U.toast(q.t, { sub: `${(this.len / 1000).toFixed(1)} km, ${Math.max(1, Math.round((g.clock.t - this.t0) / 60))} minutes`, icon: 'taxi' }); }
  async ask() {
    const g = this.g, v = this.v, m = this.metres(), mins = Math.max(1, Math.round((this.sec * m) / Math.max(200, this.len) / 60)), big = v.K.big; const id = await g.ui.menu({ title: this.to.t, bn: 'চলুন', sub: this.left(), items: [{ id: 'skip', t: 'Look up when we get there', sub: `${mins} minutes` }, { id: 'stop', t: big ? '“Conductor-da, I get down here.”' : '“Here, here. Stop here.”', sub: big ? 'At the next stop' : 'At the kerb' }], no: 'Ride on' }); if (!this.v || this.over) return; if (id === 'skip') return this.skip(); if (id === 'stop') this.halt();
  }
  // stop as soon as it can be done decently
  halt() { const v = this.v, R = this.g.roads, D = this.tr.drive; if (v.con || v.L.len - v.s < 26) { let j = v.pi + 1, m = 0; while (j < v.plan.length && (m += R.eLen[v.plan[j] >> 1]) < 24) j++; if (j >= v.plan.length) return; const a = v.plan[j]; v.plan = v.plan.slice(0, j + 1); const L = R.lane(a, 0, this.g.clock.t); if (L) { const k = Math.min(L.len * 0.7, 18), i = L.s.findIndex((s) => s >= k), j = Math.max(0, i) * 3; v.goal = [L.p[j], L.p[j + 2]]; } } else { v.plan = v.plan.slice(0, v.pi + 1); let k = v.L.s.findIndex((s) => s > v.s + 16); if (k < 0) k = v.L.s.length - 1; const a = Math.max(0, k - 1), u = clamp((v.s + 16 - v.L.s[a]) / (v.L.s[k] - v.L.s[a] || 1), 0, 1), p = v.L.p; v.goal = [p[a * 3] + (p[k * 3] - p[a * 3]) * u, p[a * 3 + 2] + (p[k * 3 + 2] - p[a * 3 + 2]) * u]; } this.end = 0; this.to = { ...this.to, here: 1, t: 'the kerb' }; if (!v.con) D.enter(v); }
  async skip() {
    if (this.over) return; this.over = true; const g = this.g, U = g.ui, P = g.player, q = this.to, v = this.v, D = this.tr.drive, sec = Math.max(60, (this.sec * this.metres()) / Math.max(200, this.len)); await U.fade(1, 0.7); const go = g.clock.skip(sec, { why: 'ride', real: 1.6 }); if (P.frame) this.out(); this.drop(); const i = D.list.indexOf(v); if (i >= 0) { if (D.onGone) D.onGone(v); D.list.splice(i, 1); }
    if (g.jump) await g.jump([q.x, 0.2, q.z], q.yaw ?? P.yaw); else P.teleport([q.x, 0.2, q.z], q.yaw ?? P.yaw); await go; await wait(500); if (g.sim && g.sim.feel && g.sim.feel.need) g.sim.feel.need('energy', 2); await U.fade(0, 1); if (U.toast) U.toast(q.t, { sub: `${(this.len / 1000).toFixed(1)} km, ${Math.round((g.clock.t - this.t0) / 60)} minutes`, icon: 'taxi' });
  }

  // ---- buses: a real route number at a real stop
  door(v) { const S = Math.sin(v.yaw), K = Math.cos(v.yaw), x = v.wid / 2, z = v.len > 9 ? 3.5 : 2.2; return [v.x + x * K + z * S, v.y + 1, v.z - x * S + z * K]; }
  look(dt) {
    if ((this.tb = (this.tb || 0) - dt) > 0) return; this.tb = 0.3; const g = this.g, D = this.tr.drive, p = g.player && g.player.p; if (!D || !p) return; let b = null, m = 5; for (const v of D.list) if (v.K.big && v.route && v.hold > 0.6 && !v.con) { const d = this.door(v), e = Math.hypot(d[0] - p[0], d[2] - p[2]); if (e < m) { m = e; b = v; } } if (b && !b.head) this.study(b); this.bus = b && b.stops && b.stops.length ? b : null;
  }
  // which way along its line, and the stops still to come
  study(v) {
    const r = v.route, best = { d: 90 }; r.dir.forEach((P, i) => { let u = 0; for (let k = 0; k < P.length - 1; k++) { const dx = P[k + 1][0] - P[k][0], dz = P[k + 1][1] - P[k][1], l = Math.hypot(dx, dz) || 1e-6, f = clamp(((v.x - P[k][0]) * dx + (v.z - P[k][1]) * dz) / (l * l), 0, 1), d = Math.hypot(P[k][0] + dx * f - v.x, P[k][1] + dz * f - v.z) + ((dx * v.dx + dz * v.dz) / l > 0.4 ? 0 : 60); if (d < best.d) Object.assign(best, { d, i, u: u + l * f }); u += l; } });
    if (best.i === undefined) { v.head = '—'; v.stops = null; return; } const i = best.i, S = r.st.filter((s) => s.s[i] > best.u + 250).sort((a, b) => a.s[i] - b.s[i]); v.dirn = i; v.at = best.u; v.stops = S.slice(0, 40).map((s) => ({ t: s.n, bn: s.bn, x: s.p[i][0], z: s.p[i][1], u: s.s[i], km: (s.s[i] - best.u) / 1000 })); const e = v.stops[v.stops.length - 1]; v.head = e ? e.t : '—';
  }
  async getOn() {
    const g = this.g, v = this.bus, U = g.ui; if (!v) return; v.hold = Math.max(v.hold, 30); const st = v.route.type && /AC/.test(v.route.type), L = v.stops, step = Math.max(1, Math.ceil(L.length / 12)), S = L.filter((_, i) => i < 4 || i % step === 0 || i === L.length - 1).slice(0, 14).map((s, i) => ({ ...s, id: i + 1, fare: Math.round(fareFor('bus', s.km, { t: g.clock.t }) * (st ? 2 : 1)) }));
    const id = await U.menu({ title: 'Bus ' + v.route.no, bn: v.stops[v.stops.length - 1].bn, sub: '“Come, come, get in! Where to?” The conductor folds a ticket.', items: S.map((s) => ({ id: s.id, t: s.t, price: s.fare, sub: s.km.toFixed(1) + ' km' })), no: 'Stay here' }), q = S.find((s) => s.id === id); v.hold = 1.5; if (!q || !this.tr.drive.list.includes(v)) return; if (!g.sim.eco.pay(q.fare, `Bus ${v.route.no}, ${q.t}`)) return U.toast('Not enough money for the ticket.');
    const R = g.roads, P = v.route.dir[v.dirn], own = new Set(); let u = 0; for (let k = 0; k < P.length - 1 && u < q.u + 40; k++) { const l = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); if (u + l > v.at - 40) for (let s = 0; s < l; s += 22) { const x = P[k][0] + ((P[k + 1][0] - P[k][0]) * s) / l, z = P[k][1] + ((P[k + 1][1] - P[k][1]) * s) / l, n = R.near(x, z, { max: 24, main: true }); if (n) own.add(n.e); } u += l; }
    const ok = await this.go(v, { ...q, sec: (q.km / 13) * 3600 }, { bias: (e) => (own.has(e) ? 1 : 3) }); if (ok === false) { g.sim.eco.earn(q.fare, 'Ticket back', { quiet: true }); U.toast('“Not this one, dada. The road is dug up. Take the next.”'); }
  }
}

// ------------------------------------------------------------------ at the wheel
// base = wheelbase, acc m/s2, pow = m2/s3 (what the engine has left at speed), top, brk, grip m/s2, turn = full lock, soft = springs, eye
export const HIRE = {
  amb: { t: 'Yellow Ambassador', sub: 'heavy, soft, floats like a boat', price: 160, base: 2.62, acc: 2.5, pow: 23, top: 18, brk: 6.6, grip: 5.8, turn: 0.62, soft: 1.25, eye: [-0.36, 1.24, -0.1], snd: 'taxi', horn: 'horn_taxi', closed: 1, cab: 1 },
  ntaxi: { t: 'Small yellow cab', sub: 'light and quick', price: 180, base: 2.4, acc: 3.1, pow: 30, top: 21, brk: 7.4, grip: 6.8, turn: 0.6, soft: 0.85, eye: [-0.36, 1.24, -0.1], snd: 'taxi', horn: 'horn_taxi', closed: 1, cab: 1 },
  auto: { t: 'Auto-rickshaw', sub: 'three wheels, turns anywhere', price: 120, base: 1.95, acc: 2.2, pow: 14, top: 13, brk: 5.6, grip: 4.7, turn: 0.78, soft: 1.5, eye: [0, 1.4, 0.24], snd: 'auto', horn: 'horn_auto', cab: 1 },
  scoot: { t: 'Scooter', sub: 'for one, through any gap', price: 80, base: 1.2, acc: 2.8, pow: 22, top: 17, brk: 6.2, grip: 6.2, turn: 0.6, soft: 0.5, eye: [0, 1.62, 0.12], snd: 'bike', horn: 'horn_bike', two: 1 },
  bike: { t: 'Motorbike', sub: 'strong, and it knows it', price: 110, base: 1.32, acc: 4.2, pow: 48, top: 24, brk: 7.2, grip: 7.2, turn: 0.55, soft: 0.5, eye: [0, 1.62, 0.12], snd: 'bike', horn: 'horn_bike', two: 1 },
};
const HOURS = 2, SHIRT = lin(0x5b9bb5), YELLOW = lin(0xf2ac18), BODY = { amb: YELLOW, ntaxi: lin(0xf4c61c), auto: SHIRT, scoot: lin(0x2f8f86), bike: lin(0xa92b2f) };
export class Wheel {
  constructor(g, tr) {
    this.g = g; this.tr = tr; this.on = false; this.car = null; this.v = 0; this.F = { p: [0, 0, 0], step: 0.23, h: 1.5, on: true, vy: 0 }; this.R = { p: [0, 0, 0], step: 0.23, h: 1.5, on: true, vy: 0 }; this.box = { x: 0, z: 0, hx: 1, hz: 1, yaw: 0, y0: 0, y1: 1.5 }; this.cool = 0; const S = g.spots, P = () => g.player; if (!S) return;
    S.add({ id: 'wheel_on', p: () => (this.car && !this.on ? [this.car.x, this.car.y + 0.9, this.car.z] : null), r: 2.9, prio: 1.2, label: () => this.K.t, bn: 'গাড়ি', sub: () => `Drive. Yours for ${this.mins()} more`, when: () => !P().frame && !P().seat, fn: () => this.get() });
    S.add({ id: 'wheel_off', bike: true, p: () => (this.on ? P().p : null), r: 3, label: 'Get out', bn: 'নামুন', when: () => this.on && Math.abs(this.v) < 0.8 && !(this.fare && this.fare.near), fn: () => this.off() });
    S.add({ id: 'wheel_fare', bike: true, prio: 2, p: () => (this.on ? P().p : null), r: 3, label: () => (this.fare.who ? 'Take them along' : 'Set them down'), sub: () => `${this.fare.t}, ${rs(this.fare.pay)}`, when: () => this.on && this.fare && this.fare.near && Math.abs(this.v) < 0.8, fn: () => (this.fare.who ? this.pickup() : this.arrive()) });
  }
  mins() { const m = Math.max(0, (this.until - this.g.clock.t) / 60); return m > 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`; }
  get eye() { return this.q && this.K.eye; }
  get lean() { return -this.sr * (this.K.two ? 0.42 : 0.8); }
  get kmh() { return Math.abs(this.v) * 3.6; }
  // the stand's owner lets out whatever stands in his yard
  async hire(at) {
    const g = this.g, U = g.ui, cash = g.s.cash; if (this.car) { const id = await U.menu({ title: this.K.t, bn: 'গাড়ি', sub: `Yours for ${this.mins()} more.`, items: [{ id: 'back', t: 'Give it back' }, { id: 'more', t: 'Two hours more', price: this.K.price, disabled: cash < this.K.price }], no: 'Never mind' }); if (id === 'back') { this.end(); U.toast('He walks round it once, looking for scratches, and nods.'); } else if (id === 'more' && g.sim.eco.pay(this.K.price, this.K.t + ', two hours')) this.until += HOURS * 3600; return; }
    const id = await U.menu({ title: 'Drive yourself', bn: 'নিজে চালান', sub: `“You have a licence? Good. Two hours, and bring it back washed.” What you earn with a cab is yours.`, items: Object.entries(HIRE).map(([k, q]) => ({ id: k, t: q.t, sub: q.sub, price: q.price, disabled: cash < q.price })), no: 'Not today' }); if (!id) return; if (!g.sim.eco.pay(HIRE[id].price, HIRE[id].t + ', two hours')) return; this.until = g.clock.t + HOURS * 3600; this.make(id, at); await this.get();
  }
  // v = the standing car it takes the place of, or [x, z, yaw]
  make(kind, v) {
    const D = this.tr.drive, K = (this.K = HIRE[kind]), k = KIND[kind]; let x, z, yaw; if (Array.isArray(v)) [x, z, yaw] = v; else { ({ x, z, yaw } = v); D.parked = D.parked.filter((p) => p !== v); } const y = this.g.world.floor(x, z, (v.y || this.g.player.p[1] || 0) + 1); this.gone = Array.isArray(v) ? null : [x, z];
    this.car = { kind, K: k, x, y, z, yaw, dx: Math.sin(yaw), dz: Math.cos(yaw), len: k.len, wid: k.wid, v: 0, seed: 0.5, col: BODY[kind], col2: SHIRT, two: false, vx: 0, vz: 0, pitch: 0, roll: 0, own: 1, me: 1, brake: false, ind: 0 }; this.kind = kind; this.v = 0; this.vel = [0, 0]; this.st = this.w = 0; this.sr = this.sp = this.dr = this.dp = 0; this.hb = 0; this.ys = y; this.pu = 0; this.ph = 0; this.lift = 0; this.knocks = 0; this.tf = 14; void K; this.seat(yaw, x, y, z);
  }
  seat(yaw, x, y, z) { const c = this.car, r = (this.r = Math.min(0.8, c.wid / 2)), o = (this.o = c.len / 2 - r), s = Math.sin(yaw), k = Math.cos(yaw); for (const [b, e] of [[this.F, 1], [this.R, -1]]) { b.r = r; b.p[0] = x + s * o * e; b.p[1] = y; b.p[2] = z + k * o * e; b.vy = 0; b.on = true; b.drop = 0.5; } }
  async get() {
    const g = this.g, P = g.player, c = this.car; if (this.on || !c || P.frame) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), sd = -(c.wid / 2 + 0.45); if (Math.hypot(P.p[0] - c.x, P.p[2] - c.z) < 7) await P.goTo([c.x + sd * k, c.y, c.z - sd * s], { speed: 2.6, max: 2.2, near: 0.3 }); if (g.mode !== 'walk') return; P.stop(); P.seat = null; P.facing = null; P.sway = null; this.on = true; P.bike = this; this.v = 0; this.vel = [0, 0]; P.vel.fill(0); P.p[0] = c.x; P.p[1] = c.y; P.p[2] = c.z; P.yaw = c.yaw; g.cam.yaw = c.yaw; g.cam.pitch = -0.12; g.cam.piv = null; const A = g.audio; if (A && A.play) { if (this.K.closed) A.play('car_door', { p: P.p }); A.play('engine_start', { p: P.p }); }
    g.emit('drive', { on: true, kind: this.kind }); const F = g.s.flags; if (F && !F.drove && g.ui && g.ui.toast) { F.drove = 1; g.ui.toast(g.ui.touch && g.ui.touch.on ? 'Stick up to drive, down to brake and reverse, sideways to steer. The runner is full throttle, the down arrow the handbrake, the up arrow the horn. Keep left.' : 'W drives, S brakes and reverses, A and D steer. Shift is full throttle, C the handbrake, Space the horn, V looks from inside. Keep left.', { ms: 11000 }); }
  }
  off(quiet) {
    const g = this.g, P = g.player, c = this.car; if (!this.on) return; this.on = false; P.bike = null; P.speed = 0; P.vel.fill(0); this.v = 0; this.vel = [0, 0]; c.v = c.vx = c.vz = 0; c.brake = false; const h = g.people && g.people.hero; if (h) { h.tilt = null; h.bars = null; h.visible = true; } P.body.on = true; P.body.vy = 0; if (this.fare) this.lose(); g.emit('drive', { on: false });
    if (!quiet) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), C = g.people && g.people.crowd && g.people.crowd.lanes, W = g.world; let q = null; for (const e of [-1, 1, -1.5, 1.5]) { const d = e * (c.wid / 2 + 0.5), p = [c.x + d * k, c.y, c.z - d * s]; p[1] = W.floor(p[0], p[2], c.y + 0.6); if (p[1] < c.y - 1.5) continue; if (!q) q = p; if (!C || !C.blocked(p[0], p[1], p[2], 0.3)) { q = p; break; } } if (!q) { const d = W.shore(c.x, c.z) || [c.x, c.z]; q = [d[0], c.y, d[1]]; } for (let i = 0; i < 3; i++) P.p[i] = q[i]; P.vis = P.p.slice(); g.cam.snap(c.yaw); if (g.audio && g.audio.play && this.K.closed) g.audio.play('car_door', { p: P.p }); }
  }
  end() { if (this.on) this.off(); this.car = null; }
  // the hire is paid for: it is kept with the life, where it stands, and he is back at the wheel if he was driving
  keep() { const c = this.car; return c ? { k: this.kind, x: c.x, y: c.y, z: c.z, yaw: c.yaw, u: this.until, on: this.on ? 1 : 0 } : null; }
  back(q) { if (this.on) this.off(true); this.car = null; this.again = false; if (!q || !HIRE[q.k] || ![q.x, q.y, q.z, q.yaw, q.u].every(Number.isFinite) || q.u <= this.g.s.t) return; this.until = q.u; this.make(q.k, [q.x, q.z, q.yaw]); this.car.y = this.ys = q.y; this.seat(q.yaw, q.x, q.y, q.z); this.again = !!q.on; }
  horn() { const g = this.g, c = this.car, C = g.people && g.people.crowd, s = Math.sin(c.yaw), k = Math.cos(c.yaw); if (this.cool > 0) return; this.cool = 0.5; if (g.audio && g.audio.play) g.audio.play(this.K.horn, { p: [c.x, c.y + 1, c.z] }); for (const v of this.tr.drive.list) { const dx = v.x - c.x, dz = v.z - c.z, al = dx * s + dz * k; if (al > 0 && al < 16 && Math.abs(dx * k - dz * s) < 2.4) v.jump = 1.5; } if (C) for (const q of C.live) { if (q.state !== 'walk' || q.j === undefined || q.lead) continue; const dx = q.x - c.x, dz = q.z - c.z, al = dx * s + dz * k, sd = dx * k - dz * s; if (al < 0.5 || al > 16 || Math.abs(sd) > 2.1) continue; q.j = clamp(q.j + (sd >= 0 ? 1 : -1) * (Math.cos(q.yaw - c.yaw) > 0 ? 1 : -1) * 0.8, -0.95, 0.95); } }
  bump(e) { const g = this.g; if (this.cool > 0) return; this.cool = 0.5; this.knocks++; g.cam.shake = Math.min(1, g.cam.shake + 0.25 + e * 0.06); this.dp += -e * 0.16; if (g.audio && g.audio.play) g.audio.play('book_thud', { p: [this.car.x, this.car.y + 0.6, this.car.z], gain: 1.6 }); }

  // ---- once a frame, in place of walking
  drive(dt) {
    const g = this.g, P = g.player, I = g.input, W = g.world, c = this.car, K = this.K, F = this.F, R = this.R; if (dt <= 0) return; const can = P.free && g.mode === 'walk', wet = (g.env && g.env.wet) || 0; let mx = 0, my = 0; if (can) [mx, my] = I.move(); const hard = can && I.down('run'), hand = can && I.down('stroll'); this.cool -= dt; if (can && I.pressed('hop')) this.horn();
    let yaw = c.yaw; const s = Math.sin(yaw), k = Math.cos(yaw); let vf = this.vel[0] * s + this.vel[1] * k, vl = this.vel[0] * k - this.vel[1] * s; const v0 = vf, half = c.len / 2;
    // people in front, or behind when he reverses: he always stops for them
    let lim = 99; const C = g.people && g.people.crowd, d0 = vf < -0.05 || (Math.abs(vf) < 0.05 && my < 0) ? -1 : 1; if (C) for (const q of C.live) { const dx = q.x - c.x, dz = q.z - c.z, al = (dx * s + dz * k) * d0 - half, sd = Math.abs(dx * k - dz * s - this.w * d0 * 0.4 * Math.max(0, al)); if (al < -0.5 || al > 4 + (vf * vf) / 9 || Math.abs(q.y - c.y) > 1.2 || sd > c.wid / 2 + 0.42) continue; lim = Math.min(lim, Math.sqrt(2 * 4.6 * Math.max(0, al - 0.7))); }
    // engine, brakes, wind, slope
    const grip = K.grip * (1 - 0.34 * wet) * (1 - 0.3 * (P.wade || 0)), wade = (P.wade = damp(P.wade || 0, clamp((g.flood || 0) * (c.y < 0.4 ? 1 : 0), 0, 1), 3, dt)), top = K.top * (hard ? 1 : 0.62) * (1 - 0.5 * wade); let a = 0, brake = false;
    if (my > 0.06) { if (vf < -0.3) { a = K.brk * my; brake = true; } else a = my * Math.min(K.acc, K.pow / Math.max(1.5, Math.abs(vf))) * (hard ? 1 : 0.8) * clamp((top - vf) / 1.6, vf > top ? -0.4 : 0, 1); } else if (my < -0.06) { if (vf > 0.25) { a = -K.brk * (1 - 0.3 * wet) * -my; brake = true; } else a = vf > -3 ? my * 1.7 : 0; }
    if (!can) { a = -Math.sign(vf) * Math.min(4.5, Math.abs(vf) / dt); brake = Math.abs(vf) > 0.1; } a -= Math.sign(vf) * Math.min(Math.abs(vf) / dt, (Math.abs(my) < 0.06 ? 0.55 : 0.12) + 0.0028 * vf * vf + wade * 1.6) + 9.81 * Math.sin(this.pu) * 0.8 * (Math.abs(vf) > 0.25 || Math.abs(my) > 0.06 ? 1 : 0); if (hand) { a -= Math.sign(vf) * Math.min(Math.abs(vf) / dt, 3.4); brake = true; }
    let v = vf + a * dt; if (vf * v < 0 && Math.abs(my) < 0.06) v = 0; if (v * d0 > lim) { v = d0 * Math.max(lim, Math.abs(v) - 8.6 * dt); brake = true; } vf = v; if (Math.abs(vf) < 0.02 && Math.abs(my) < 0.06) vf = 0;
    // steering: a lock that closes with speed, and tyres that let go
    const want = (-mx * K.turn) / (1 + (K.two ? 0.05 : 0.018) * vf * vf); this.st = damp(this.st, want, Math.abs(want) < Math.abs(this.st) ? 7 : 4.6, dt); let w = (vf * Math.tan(this.st)) / K.base; const wm = (grip * (hand ? 1.35 : 1)) / Math.max(1.2, Math.abs(vf)); w = clamp(w, -wm, wm); this.w = damp(this.w, w, 9, dt); const turn = this.w * dt; yaw = wrapPi(yaw + turn);
    // the body turns, its way follows only as fast as the rubber holds: that is a slide
    const c1 = Math.cos(turn), s1 = Math.sin(turn), f1 = vf * c1 + vl * s1, l1 = vl * c1 - vf * s1; vf = f1; const hold = grip * (hand ? 0.45 : 1.25) * dt; vl = Math.abs(l1) <= hold ? 0 : l1 - Math.sign(l1) * hold; this.slide = Math.abs(vl); const S = Math.sin(yaw), Kc = Math.cos(yaw), vx = vf * S + vl * Kc, vz = vf * Kc - vl * S, nx = c.x + vx * dt, nz = c.z + vz * dt;
    // two round bodies under the axles meet kerbs, walls and other cars; the car lies between them
    for (const [b, e] of [[F, 1], [R, -1]]) { b.hit = null; W.walk(b, nx + S * this.o * e - b.p[0], nz + Kc * this.o * e - b.p[2], dt); } const ax = F.p[0] - R.p[0], az = F.p[2] - R.p[2], al = Math.hypot(ax, az); const y2 = al > 0.3 ? Math.atan2(ax, az) : yaw, cx = (F.p[0] + R.p[0]) / 2, cz = (F.p[2] + R.p[2]) / 2, want2 = Math.hypot(vx, vz) * dt, off = Math.hypot(cx - nx, cz - nz) + Math.abs(wrapPi(y2 - yaw)) * this.o; yaw = c.yaw + clamp(wrapPi(y2 - c.yaw), -2.6 * dt, 2.6 * dt);
    const ox = c.x, oz = c.z; c.x = cx; c.z = cz; if (off > 0.012 + want2 * 0.25) { const g2 = clamp(1 - off / Math.max(want2, 0.02), 0, 1), e = Math.abs(vf) * (1 - g2); if (e > 1.6) this.bump(e); vf *= Math.max(0, g2 * 0.9); vl *= 0.3; } const S2 = Math.sin(yaw), K2 = Math.cos(yaw); this.vel[0] = vf * S2 + vl * K2; this.vel[1] = vf * K2 - vl * S2; this.v = vf; for (const [b, e] of [[F, 1], [R, -1]]) { b.p[0] = cx + S2 * this.o * e; b.p[2] = cz + K2 * this.o * e; }
    // springs: nose down when braking, over to the outside in a bend, and the road itself
    const m = Math.hypot(cx - ox, cz - oz); this.ph += m; const y = (F.p[1] + R.p[1]) / 2, up = Math.atan2(F.p[1] - R.p[1], this.o * 2), real = (vf - v0) / dt; this.pu = damp(this.pu, up, 10, dt); this.ys = Math.abs(y - this.ys) > 1 ? y : damp(this.ys, y, 14, dt); if (Math.abs(y - (this.yl ?? y)) > 0.05) { this.dp += (y - this.yl) * 1.3 * Math.min(1, m * 8); this.dr += (Math.random() - 0.5) * 0.3; g.cam.shake = Math.min(1, g.cam.shake + 0.1); } this.yl = y;
    const rough = (Math.sin(this.ph * 1.7) + Math.sin(this.ph * 3.9 + 2) * 0.6 + Math.sin(this.ph * 0.53) * 0.8) * 0.0035 * Math.min(1, Math.abs(vf) / 6), lat = clamp(vf * this.w, -8, 8), k1 = 70 / K.soft, k2 = 9; const tr = K.two ? -Math.atan(lat / 9.81) : lat * 0.0085 * K.soft + rough * 1.5, tp = clamp(-real, -7, 9) * 0.0062 * K.soft * (K.two ? 0.5 : 1) + rough; this.dr += ((tr - this.sr) * k1 - this.dr * k2 * (K.two ? 1.6 : 1)) * dt; this.sr += this.dr * dt; this.dp += ((tp - this.sp) * k1 - this.dp * k2) * dt; this.sp += this.dp * dt; this.sr = clamp(this.sr, -0.8, 0.8); this.sp = clamp(this.sp, -0.16, 0.16);
    c.yaw = yaw; c.dx = S2; c.dz = K2; c.v = Math.abs(vf); c.vx = this.vel[0]; c.vz = this.vel[1]; c.y = this.ys + rough * 1.2; c.pitch = -this.pu + this.sp; c.roll = this.sr; c.brake = brake && Math.abs(vf) > 0.05; c.ind = Math.abs(this.st) > 0.2 && c.v < 9 ? (this.st > 0 ? -1 : 1) : 0; this.q = qEuler(c.yaw, c.pitch, c.roll);
    P.p[0] = c.x; P.p[1] = c.y; P.p[2] = c.z; P.vis[0] = c.x; P.vis[1] = c.y; P.vis[2] = c.z; P.yaw = yaw; P.speed = c.v; P.idle = 0; P.climb = 0; const h = g.people && g.people.hero; if (h) { h.p = P.vis; h.yaw = yaw; h.frame = null; h.tilt = null; } this.work(dt);
  }

  // ---- fares: somebody at the kerb puts out a hand
  work(dt) {
    const g = this.g, c = this.car, U = g.ui; if (!this.K.cab || (g.story && g.story.run)) return; const f = this.fare; if (f && f.who) { f.p[0] = f.who.x; f.p[1] = f.who.y || 0; f.p[2] = f.who.z; }
    if ((this.tf -= dt) > 0) return; this.tf = 0.25; if (!f) { this.tf = 1.2; return this.seek(); } const d = Math.hypot(f.p[0] - c.x, f.p[2] - c.z); f.near = d < (f.who ? 7 : 17); if (f.who && (!f.who.on || d > 130)) { this.lose(); return; } void U;
  }
  seek() {
    const g = this.g, c = this.car, C = g.people && g.people.crowd, R = g.roads, cab = this.tr.cab; if (!C || !cab || Math.abs(this.v) > 12) return; let b = null, m = 1e9; for (const q of C.live) { if ((q.state !== 'walk' && q.state !== 'stand') || q.lead || q.post || q.cross || q.sp || q.bus) continue; const dx = q.x - c.x, dz = q.z - c.z, al = dx * c.dx + dz * c.dz, d = Math.hypot(dx, dz); if (al < 16 || d > 75 || d > m) continue; const n = R.near(q.x, q.z, { max: 14, main: true }); if (!n || n.c > 4 || n.d > n.w / 2 + 3.6) continue; m = d; b = q; } if (!b || Math.random() < 0.5) return;
    const L = cab.places().filter((q) => q.id !== 'home' && q.km > 0.8 && q.km < 4.2); if (!L.length) return; const q = cab.stop(pick(L)), W = cab.way(q, g.clock.h), auto = this.kind === 'auto', pay = auto ? fareFor('auto', W.km) * 3 : taxiAsk(W.km, { t: g.clock.t, rain: (g.env && g.env.rain) || 0, seed: 0.5 }).floor; this.fare = { who: b, p: [b.x, b.y || 0, b.z], q, t: q.t, pay: Math.round(pay), km: W.km, sec: W.sec }; this.mark('Somebody waves: ' + q.t, `${rs(this.fare.pay)}. Stop beside them`, 1.9);
  }
  mark(text, sub, lift) { const H = this.g.ui && this.g.ui.hud; if (!H) return; if (!this.was && H.goal !== this.goal) this.was = H.goal || null; this.goal = { text, sub, p: this.fare.p, lift, near: 2 }; H.objective(this.goal); }
  unmark() { const H = this.g.ui && this.g.ui.hud; if (H && H.goal === this.goal) H.objective(this.was || null); this.was = null; this.goal = null; const G = this.g.ui && this.g.ui.guide; if (G && G.plan && G.plan.fareRun) G.clear(); }
  lose() { this.unmark(); this.fare = null; this.tf = 16; }
  async pickup() { const g = this.g, f = this.fare, C = g.people.crowd; C.remove(f.who); f.who = null; f.near = false; f.p = [f.q.x, 0.2, f.q.z]; f.t0 = g.clock.t; this.knocks = 0; if (g.audio && g.audio.play) g.audio.play('car_door', { p: g.player.p }); this.unmark(); this.mark('Drive to ' + f.t, `${f.km.toFixed(1)} km, ${rs(f.pay)}`, 3); if (g.ui.road) g.ui.road([f.q.x, f.q.z], f.t, { fare: true }); this.tf = 1; }
  async arrive() { const g = this.g, f = this.fare, slow = (g.clock.t - f.t0) / Math.max(240, f.sec), tip = this.knocks === 0 && slow < 1.7 ? pick([10, 10, 20]) : 0; if (g.audio && g.audio.play) g.audio.play('car_door', { p: g.player.p }); this.unmark(); this.fare = null; this.tf = 14; g.sim.eco.earn(f.pay + tip, 'Fare to ' + f.t); g.ui.toast(tip ? '“Smooth, dada. Keep the change.”' : this.knocks > 2 ? '“I have been on quieter boats.”' : '“Here is fine.”', { sub: `${rs(f.pay + tip)} earned`, icon: 'taxi' }); if (g.sim.skills && g.sim.skills.gain) g.sim.skills.gain('roads', 1); }

  // ---- standing by, and the end of the two hours
  update(dt) {
    const g = this.g, c = this.car; if (!c) return; if (!this.on) { const b = this.box, P = g.player; if (Math.hypot(P.p[0] - c.x, P.p[2] - c.z) < 16) { b.x = c.x; b.z = c.z; b.hx = c.wid / 2; b.hz = c.len / 2; b.yaw = c.yaw; b.y0 = c.y; b.y1 = c.y + 1.5; g.world.movers.push(b); } }
    if ((this.tu = (this.tu || 0) - dt) > 0) return; this.tu = 2; if (g.clock.t > this.until && !this.fare) { const U = g.ui; if (this.on) { if (g.s.cash >= this.K.price / 2 && g.sim.eco.pay(this.K.price / 2, this.K.t + ', one hour more')) { this.until += 3600; U.toast('The two hours are over. One more hour, half the price.'); } else if (Math.abs(this.v) < 1) { this.end(); U.toast('The owner’s boy has come for the ' + this.K.t.toLowerCase() + '.'); } } else if (Math.hypot(g.player.p[0] - c.x, g.player.p[2] - c.z) > 40) { this.car = null; U.toast('The owner’s boy has taken the ' + this.K.t.toLowerCase() + ' back.'); } }
  }
}
void qRot; void qMul; void qAxis;
