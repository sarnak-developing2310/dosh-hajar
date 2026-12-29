// The trams you see, hear and ride. Where they are comes from tramline.js (clock only); here they get wheels, people, bells and rooms.
import { Batch } from '../world/meshes.js';
import { RideFrame } from '../world/rides.js';
import { Mesh } from '../core/mesh.js';
import { TramTimes } from './tramline.js';
import { Hand } from './hand.js';
import { qEuler, qMul, qAxis } from '../core/math.js';
import { needle } from '../rail/cab_model.js';
import { tramCar, motorman, handle, arm, NOTCH, WHEEL, fanBlades, sitter, frameSpec, FANS, SEATS, POLE_TIP, FLOOR, HALF, CEIL, W } from './tram_model.js';
import { person } from './models.js';
import { lin } from './drive.js';

const SPACING = HALF * 2 + 0.42, BOGIE = 2.55, NEAR = 230, WHITE = [1, 1, 1], KHAKI = lin(0xb39a6a), BN = '০১২৩৪৫৬৭৮৯', bn = (n) => String(n).replace(/\d/g, (d) => BN[d]);
const CLOTH = [0xf0ece2, 0xb8463e, 0x5f8fb8, 0xe6c26a, 0x7fa88c, 0xc77fa0, 0x3d5578, 0xd98f7c, 0xe9e2d0, 0x6b9a9e].map(lin);
const conductor = () => { const m = new Mesh(); person(m, { hip: [0, 0.9, 0], chest: [0, 1.28, 0], head: [0, 1.6, 0.03], hands: [[0.3, 1.72, 0.12], [-0.16, 1.05, 0.26]], elbows: [[0.34, 1.46, 0.1], [-0.27, 1.08, 0.05]], knees: [[0.1, 0.5, 0.03], [-0.1, 0.5, 0.03]], feet: [[0.11, 0.09, 0], [-0.11, 0.09, 0]] }); m.mat(16 + 7, 0x6a4028); m.bbox(-0.2, 0.86, 0.08, 0.12, 0.24, 0.26, 0.03); return m; };
const rnd = (a, b) => { let h = Math.imul(a + 17, 0x9e3779b1) ^ Math.imul(b + 5, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };

export class Trams {
  constructor(g) {
    this.g = g; const B = (m, n, o) => new Batch(m.build(), n, { move: 1, ...o }); this.b = { front: B(tramCar(1), 14), rear: B(tramCar(0), 14), fan: B(fanBlades(), 24, { noShadow: 1 }), sit: B(sitter(), 90), stand: B(conductor(), 12), man: B(motorman(0), 14), idle: B(motorman(1), 2), notch: B(handle(), 14, { noShadow: 1 }), arm: B(arm(), 2, { noShadow: 1 }), needle: B(needle(), 14, { noShadow: 1 }) };
    this.T = new TramTimes(g.data.transit.tram, g.roads); this.now = []; this.live = new Map(); this.boxes = []; this.o = {}; this.a = [0, 0]; this.c = [0, 0]; this.ride = null; this.snd = []; this.hand = new Hand(g, this);
  }
  paths() { return this.T.lines.flatMap((l) => l.path); }
  body(T) { // everything that belongs to one trip while it is on the road
    const cars = [0, 1].map((k) => ({ p: [0, 0, 0], v: [0, 0, 0], q: [0, 0, 0, 1], yaw: 0, fresh: true, frame: null, mover: { x: 0, z: 0, hx: W, hz: HALF, yaw: 0, y0: 0, y1: 3.4 }, box: { tram: 1, x: 0, z: 0, dx: 0, dz: 1, len: HALF * 2 + 0.4, wid: W * 2 + 0.1, v: 0 }, k })); return { T, cars, boards: null, state: '', seen: 0, sway: 0, near: false, front: cars[0].p, spd: 0 };
  }
  open(q) { // close enough to board: rooms with doors, and the route boards
    q.near = true; const g = this.g, l = q.T.line; for (const c of q.cars) { const f = (c.frame = new RideFrame(frameSpec(`${q.T.id}-${c.k}`, l.no))); f.car = c.k; f.trip = q.T; f.drop = 0.9; SEATS.forEach((s, i) => { f.seats[i].taken = this.sits(q.T, c.k, i); }); f.seats.forEach((s) => { s.taken = !!s.taken; }); if (g.rides) g.rides.add(f); }
    const ends = q.T.d ? [l.st[l.st.length - 1], l.st[0]] : [l.st[0], l.st[l.st.length - 1]], art = { key: `tram${l.no}${q.T.d}`, bg: '#f2c230', border: '#1b2340', lines: [{ t: bn(l.no), s: 0.74, a: 'left', x: 0.05, c: '#b3202a', w: 800 }, { t: ends[1].bn, s: 0.6, x: 0.61, max: 0.72, c: '#1b2340', w: 700 }] };
    const side = { key: `tramside${l.no}${q.T.d}`, bg: '#f2c230', border: '#1b2340', lines: [{ t: `${bn(l.no)}  ${ends[0].bn} – ${ends[1].bn}`, s: 0.74, c: '#1b2340', w: 700 }] }; q.boards = g.boards ? [[0, 0, CEIL - 0.17, HALF + 0.05, 1.3, 0.3, 0, art], [0, W + 0.045, 2.62, 0, 2.2, 0.24, Math.PI / 2, side], [0, -W - 0.045, 2.62, 0, 2.2, 0.24, -Math.PI / 2, side]].map(([k, x, y, z, w, h, yaw, a]) => ({ k, x, y, z, yaw, p: [0, -50, 0], h: g.boards.add({ p: [0, -50, 0], yaw: 0, w, h, glow: 0.12, night: true, range: 70, art: a }) })) : [];
  }
  close(q) { q.near = false; for (const c of q.cars) if (c.frame) { if (this.g.rides) this.g.rides.drop(c.frame); c.frame = null; } if (q.boards) for (const b of q.boards) this.g.boards.drop(b.h); q.boards = null; }
  sits(T, k, i) { return rnd(T.key * 2 + k, i) < 0.16 + 0.42 * (this.crowd ?? 0.5); }

  update(dt, t) {
    const g = this.g, P = g.player ? g.player.p : g.cam.p, mine = g.player && g.player.frame, o = this.o; this.crowd = 0.5; if (g.sim && g.sim.traffic) { const v = g.sim.traffic(t); if (Number.isFinite(v)) this.crowd = Math.min(1, v); } this.T.active(t, this.now); for (const q of this.live.values()) if ((q.hand || (q.shift && t + q.shift < q.T.t1)) && !this.now.some((n) => n.key === q.T.key)) this.now.push(q.T); /* the one he drives, or has driven, keeps its own time */ this.boxes.length = 0; this.tick = (this.tick || 0) + 1; for (const k in this.b) this.b[k].clear();
    for (const T of this.now) {
      let q = this.live.get(T.key); if (!q) this.live.set(T.key, (q = this.body(T))); q.seen = this.tick; const path = T.line.path[T.d]; if (q.hand) q.hand.steer(q, path, o, dt); else this.T.pos(T, t + (q.shift || 0), o); const D = g.traffic && g.traffic.drive; if (D && D.lanes.length) { D.tram(q, path, o, t, dt); if (!q.hand) this.T.pos(T, t + (q.shift || 0), o); } const was = q.state; q.state = o.state; q.spd = o.v * 3 * (q.hand ? 1 : q.r ?? 1); q.stop = o.stop; q.next = o.next;
      const d0 = this.place(q.cars[0], path, o.s - HALF, dt, q), d = Math.hypot(q.cars[0].p[0] - P[0], q.cars[0].p[2] - P[2]); this.place(q.cars[1], path, o.s - HALF - SPACING, dt, q); q.d = d; q.hide = false;
      if (!q.hand && (o.halt === 0 || o.halt === T.H.length - 1)) for (const b of this.boxes) if (Math.hypot(b.x - q.cars[0].p[0], b.z - q.cars[0].p[2]) < 9 && !(q.near && (mine === q.cars[0].frame || mine === q.cars[1].frame))) q.hide = true; // two trams at one terminus: the later one waits in the depot
      if (d < NEAR && !q.near && !q.hide) this.open(q); else if (q.near && (d > NEAR + 40 || q.hide)) this.close(q); if (q.hide || d > 900) continue;
      const fast = Math.hypot(...q.cars[0].v) > 25, name = o.state === 'dwell' && o.stop >= 0 ? this.T.stopName(T, o.stop) : null;
      for (const c of q.cars) { const B = c.box; B.x = c.p[0]; B.z = c.p[2]; B.dx = Math.sin(c.yaw); B.dz = Math.cos(c.yaw); B.v = q.spd; if (!fast) this.boxes.push(B); if (c.frame) { c.frame.set(c.p, c.q, c.v); c.frame.at = name ? name.n : null; if (!fast && c.frame !== mine) { const M = c.mover; M.x = c.p[0]; M.z = c.p[2]; M.yaw = c.yaw; g.world.movers.push(M); } } this.draw(c, q, d, t); }
      if (q.boards) for (const b of q.boards) { this.at(q.cars[b.k], b.x, b.y, b.z, b.p); g.boards.move(b.h, b.p, q.cars[b.k].yaw + b.yaw); }
      if (d < 140 && !fast) this.sounds(q, was, o, dt, P);
    }
    for (const [k, q] of this.live) if (q.seen !== this.tick) { if (q.near) this.close(q); this.live.delete(k); }
    this.fare(dt, mine);
  }
  place(c, path, s, dt, q) {
    const a = path.at(s + BOGIE, this.a), b = path.at(s - BOGIE, this.c), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, k = 1 / Math.max(dt, 1e-3), vx = (x - c.p[0]) * k, vz = (z - c.p[2]) * k; if (c.fresh || Math.abs(vx) + Math.abs(vz) > 4000) { c.v[0] = c.v[2] = 0; c.fresh = false; } else { c.v[0] = vx; c.v[2] = vz; } c.p[0] = x; c.p[2] = z; c.yaw = Math.atan2(a[0] - b[0], a[1] - b[1]);
    const u = s * 0.55 + c.k * 2, m = Math.min(1, q.spd / 6), r = (Math.sin(u) * 0.006 + Math.sin(u * 2.3) * 0.003) * m, h = c.yaw / 2, sh = Math.sin(h), ch = Math.cos(h), sr = Math.sin(r), cr = Math.cos(r); c.p[1] = Math.abs(Math.sin(u * 3.1)) * 0.006 * m; c.q[0] = sh * sr * 1; c.q[1] = sh * cr; c.q[2] = ch * sr; c.q[3] = ch * cr; return 0; // the old cars roll a little on their springs
  }
  arm(c, a, b) { const w = this.w, v = c.v; this.at(c, ...a, w); const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], q = qEuler(c.yaw + Math.atan2(x, z), -Math.atan2(y, Math.hypot(x, z)), 0); this.b.arm.add(w[0], w[1], w[2], 1, q, v[0], 0, v[2], 0, 0.82, 0.8, 0.74, 0); }
  at(c, x, y, z, out) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); out[0] = c.p[0] + x * k + z * s; out[1] = c.p[1] + y; out[2] = c.p[2] - x * s + z * k; return out; }
  draw(c, q, d, t) {
    const B = this.b, v = c.v, p = c.p, T = q.T, w = (this.w = this.w || [0, 0, 0]); (c.k ? B.rear : B.front).add(p[0], p[1], p[2], 1, c.q, v[0], 0, v[2], 0, ...KHAKI, 0); if (!c.k && d < 320) { if (q.hand) { this.at(c, 0.66, FLOOR, HALF - 1.45, w); B.idle.add(w[0], w[1], w[2], 1, c.q, v[0], 0, v[2], 0, ...KHAKI, 0); } else { this.at(c, -0.12, FLOOR, HALF - 0.85, w); B.man.add(w[0], w[1], w[2], 1, c.q, v[0], 0, v[2], 0, ...KHAKI, 0); } }
    if (!c.k && d < 60) { this.at(c, ...NOTCH, w); const a = (c.yaw + (q.hand ? q.hand.turn : q.state === 'run' ? 1.5 : 2.6)) / 2; (this.nq = this.nq || [0, 0, 0, 1])[1] = Math.sin(a); this.nq[3] = Math.cos(a); B.notch.add(w[0], w[1], w[2], 1, this.nq, v[0], 0, v[2], 0, ...WHITE, 0); this.at(c, 0.12, FLOOR + 1.136, HALF - 0.175, w); B.needle.add(w[0], w[1], w[2], 0.08, qMul(qEuler(c.yaw, -1.1, 0), qAxis([0, 1, 0], 2.2 - 4.4 * Math.min(1, (q.spd || 0) / 12.5))), v[0], 0, v[2], 0, ...WHITE, 0); const C = this.g.cam; if (q.hand && C.rideFirst && !C.outside && !C.free && !C.sc) { const h = q.hand.turn; this.arm(c, [NOTCH[0] + Math.sin(h) * 0.18, NOTCH[1] + 0.15, NOTCH[2] + Math.cos(h) * 0.18], [-0.44, FLOOR + 1.0, HALF - 1.12]); const b = q.hand.wind; this.arm(c, [WHEEL[0] + Math.sin(b) * 0.17, WHEEL[1] + 0.025, WHEEL[2] - Math.cos(b) * 0.17], [0.3, FLOOR + 0.98, HALF - 1.12]); } } if (d > 130) return;
    const real = this.g.traffic.aboard && this.g.traffic.aboard.has(c); if (!real) for (let i = 0; i < SEATS.length; i++) if (this.sits(T, c.k, i)) { const [x, z] = SEATS[i]; this.at(c, x, FLOOR - 0.05, z, w); B.sit.add(w[0], w[1], w[2], 0.96 + rnd(i, T.key) * 0.07, c.q, v[0], 0, v[2], 0, ...CLOTH[(rnd(T.key + i * 3, c.k) * CLOTH.length) | 0], 0); }
    this.at(c, -0.12, FLOOR, -3.2, w); B.stand.add(w[0], w[1], w[2], 1.0, c.q, v[0], 0, v[2], 0, ...KHAKI, 0);
    if (d < 45) for (const z of FANS) { this.at(c, -0.12, CEIL - 0.28, z, w); const a = (c.yaw + this.g.env.time * 21 + z) / 2; (this.fq = this.fq || [0, 0, 0, 1])[1] = Math.sin(a); this.fq[3] = Math.cos(a); B.fan.add(w[0], w[1], w[2], 1, this.fq, v[0], 0, v[2], 0, ...WHITE, 0); }
  }
  sounds(q, was, o, dt, P) {
    const g = this.g, A = g.audio, p = q.cars[0].p, say = (n, k) => A && A.play && A.play(n, { p: [p[0], 1.5, p[2]], gain: k || 1 }); if (was === 'dwell' && o.state === 'run') { say('tram_bell'); say('tram_start'); q.braked = false; } if (o.state === 'run' && o.left < 14 && !q.braked) { q.braked = true; say('tram_brake'); }
    // the gong, when somebody stands on the rails ahead
    q.gong = (q.gong || 0) - dt; if (o.state === 'run' && q.gong < 0) { const s = Math.sin(q.cars[0].yaw), k = Math.cos(q.cars[0].yaw), ex = P[0] - p[0], ez = P[2] - p[2], f = ex * s + ez * k, l = ex * k - ez * s; if (f > 4 && f < 34 && Math.abs(l) < 2.2) { say('tram_bell', 1.2); q.gong = 1.1; } else if (Math.random() < dt * 0.05) { say('tram_bell', 0.8); q.gong = 5; } }
    if (o.state === 'run' && g.R.air && g.R.air.sparks && Math.random() < dt * (g.env.wet > 0.3 ? 1.3 : 0.5)) { const w = this.at(q.cars[0], ...POLE_TIP, [0, 0, 0]); g.R.air.sparks(w, 7, [0.75, 0.88, 1.0]); q.flash = 0.12; } q.flash = Math.max(0, (q.flash || 0) - dt);
  }
  // the conductor comes round after about twenty seconds. ₹6 up to four kilometres, ₹7 beyond (transit.json fares.tram)
  fare(dt, mine) {
    const R = this.ride; if (!mine || !mine.trip || mine.kind !== 'tram') { this.ride = null; return; } if (!R || R.id !== mine.trip.id) { this.ride = { id: mine.trip.id, t: 0, paid: false, stop: mine.at }; return; } if (R.paid) return; R.t += dt; if (R.t < 20 || this.g.mode === 'talk') return; R.paid = true;
    const T = mine.trip, q = this.live.get(T.key), left = (T.H[T.H.length - 1].s - (q && q.hand ? q.hand.s : this.T.pos(T, this.g.clock.t + ((q && q.shift) || 0), this.o).s)) / 1000, tab = this.g.data.transit.fares.tram, rs = (tab.find(([km]) => left <= km) || tab[tab.length - 1])[1], g = this.g; if (g.audio && g.audio.play) g.audio.play('tram_cord'); const ok = g.sim && g.sim.pay ? g.sim.pay(rs, `Tram ${T.line.no} ticket`, { from: 'cash' }) : true; if (!ok && g.ui && g.ui.toast) g.ui.toast('“Next time,” says the conductor, and looks out of the window.', { icon: 'tram' }); if (q) q.fared = true;
  }
  begin(cam) { // the two nearest trams have rooms, so that inside is shaded and the lamps stay in
    const R = this.g.R, day = this.day ?? 1; for (const q of this.live.values()) { for (const c of q.cars) c.room = 0; if (!q.near || q.d > 45 || q.hide) continue; for (const c of q.cars) { this.ro = this.ro || []; c.r = c.r || { x: 0, y: 0, z: 0, hx: W - 0.03, hy: (CEIL - FLOOR) / 2 + 0.02, hz: HALF - 0.05, yaw: 0, amb: [0, 0, 0], sky: 0.62 }; const r = c.r; r.x = c.p[0]; r.y = c.p[1] + (CEIL + FLOOR) / 2; r.z = c.p[2]; r.yaw = c.yaw; r.amb[0] = 0.02 + 0.1 * day; r.amb[1] = 0.017 + 0.085 * day; r.amb[2] = 0.016 + 0.075 * day; c.room = R.addRoom(r); } }
  }
  lamps(r, night) {
    const w = this.w; if (!w) return; for (const q of this.live.values()) { if (q.hide || !(q.d < 160)) continue; const c = q.cars[0]; if (q.flash > 0) { this.at(c, ...POLE_TIP, w); r.addLamp(w[0], w[1], w[2], 9, 5, 7, 11); } if (night < 0.05) continue;
      this.at(c, 0, 1.35, HALF + 0.4, w); r.addLamp(w[0], w[1], w[2], 26, 40 * night, 34 * night, 22 * night, Math.sin(c.yaw) * 0.98, -0.18, Math.cos(c.yaw) * 0.98, 0.8); if (q.d > 60) continue; for (const k of q.cars) { for (const z of [-1.8, 1.8]) { this.at(k, 0.4, CEIL - 0.2, z, w); r.addLamp(w[0], w[1], w[2], 4.2, 2.6 * night, 2.2 * night, 1.5 * night, 0, 0, 0, 0, k.room || 0); } this.at(k, W + 0.7, 2.0, 0, w); r.addLamp(w[0], w[1], w[2], 5, 1.5 * night, 1.2 * night, 0.7 * night); } }
  }
}
