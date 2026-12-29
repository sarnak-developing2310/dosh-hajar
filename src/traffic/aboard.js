// Who sits with him: in the tram car or bus he is in, the simple figures of the models give way to real people of the crowd (people/crowd.js),
// each in his or her seat, with a phone, a newspaper, a bag. p.r is set, so the crowd leaves them to us. Everybody else in the city keeps the simple figures.
// And whoever stands on the rails before a tram gets out of its way.
import { qRot } from '../core/math.js';
import { busPeople } from './cabin.js';
import { SEATS, FLOOR, W } from './tram_model.js';

export class Aboard {
  constructor(g, tr) { this.g = g; this.tr = tr; this.L = []; this.key = null; this.car = null; this.t = 0; }
  get C() { return this.g.people && this.g.people.crowd; }
  // the vehicle he is in: { key, place, seats: [x, y, z, yaw, how], n, at() -> [p, q, yaw] }
  host() {
    const g = this.g, P = g.player, T = this.tr, W = T.wheel, R = T.ride; if (!P) return null;
    if (P.frame && P.frame.kind === 'tram') { const q = T.trams.live.get(P.frame.trip.key), c = q && q.cars[P.frame.car]; if (!c) return null; return { key: `t${q.T.key}/${c.k}`, place: 'tram', c, seats: () => SEATS.map(([x, z], i) => [x, FLOOR - 0.05, z, 0, 'sit', i]).filter((s) => T.trams.sits(q.T, c.k, s[5])), p: c.p, q: c.q, yaw: c.yaw }; }
    if (R.v && R.f && P.frame === R.f && R.v.K.big) { const v = R.v, mine = P.seat && P.seat.p; return { key: `b${v.id}`, place: 'bus', seats: () => busPeople(v.len - 0.1).filter((s) => !mine || Math.hypot(s[0] - mine[0], s[1] - mine[2]) > 0.32).map(([x, z]) => [x, 0.92, z, 0, 'sit']), p: R.f.p, q: R.f.q, yaw: v.yaw }; }
    if (W.on && W.K.big && W.q) { const v = W.car; this.wp = this.wp || [0, 0, 0]; this.wp[0] = v.x; this.wp[1] = v.y; this.wp[2] = v.z; return { key: 'own', place: 'bus', n: W.load || 0, seats: () => busPeople(v.len - 0.1, 1).map(([x, z]) => [x, 0.92, z, 0, 'sit']), p: this.wp, q: W.q, yaw: v.yaw }; }
    return null;
  }
  has(c) { return this.car === c && this.L.length > 0; }
  drop() { const C = this.C; for (const r of this.L) if (r.p.r === r) { r.p.r = null; if (C) C.remove(r.p); } this.L.length = 0; this.key = null; this.car = null; this.S = null; }
  update(dt) {
    const C = this.C, h = C && this.g.people.ready ? this.host() : null; if (!h) { if (this.key) this.drop(); return; } if (h.key !== this.key) { this.drop(); this.key = h.key; this.car = h.c || null; this.S = h.seats(); this.max = this.S.length; this.t = 0; } this.h = h;
    if (this.L.some((r) => r.dead || !r.p.on || r.p.r !== r)) this.L = this.L.filter((r) => (r.p.on && r.p.r === r) || (this.S.push(r.l), false)); // the crowd was cleared: others take the seats
    const want = Math.min(this.max, h.n ?? 99); if ((this.t -= dt) <= 0 && this.L.length < want) { for (let k = this.first === this.key ? 2 : want; k-- > 0 && this.L.length < want && this.S.length; ) { const s = this.S.shift(); if (!this.seat(s)) { this.S.push(s); break; } } this.first = this.key; this.t = 0.3; } while (h.n !== undefined && this.L.length > want) { const r = this.L.pop(); this.S.unshift(r.l); r.p.r = null; C.remove(r.p); }
    for (const r of this.L) this.put(r);
  }
  seat(s) {
    const C = this.C, h = this.h, w = qRot(h.q, s), p = C.rider(h.place, Math.random, h.p[0] + w[0], h.p[1] + w[1], h.p[2] + w[2], h.yaw + s[3]); if (!p) return false; const r = { p, l: s, own: this, move: (q) => { q.moved = 0; } }; p.r = r; this.L.push(r); const k = Math.random(), st = /^student/.test(p.kind); C.hold(p, ''); if (k < 0.34) C.hold(p, 'phone'); else if (k < 0.44) C.hold(p, st ? 'book' : 'newspaper'); C.anim(p, 'sit', p.prop ? p.arm : k > 0.92 ? 'talk1' : ''); this.put(r); p.px = p.x; p.py = p.y; p.pz = p.z; return true;
  }
  put(r) { const h = this.h, p = r.p, w = qRot(h.q, r.l); p.x = h.p[0] + w[0]; p.y = h.p[1] + w[1]; p.z = h.p[2] + w[2]; p.yaw = h.yaw + r.l[3]; p.d = 0; }
  // people in front of the wheels he turns: they let him pass when he waits for them, quicker when he sounds the horn
  yieldTo(dt) {
    const C = this.C, w = this.tr.wheel, c = w.car; if (!C || !w.on || !this.g.world) return; const s = Math.sin(c.yaw), k = Math.cos(c.yaw), back = w.v < -0.05 ? -1 : 1, h = c.len / 2, lim = c.wid / 2 + 0.56; this.hoot = w.hooted ? 2.6 : Math.max(0, (this.hoot || 0) - dt); w.hooted = false; const slow = Math.abs(w.v) < 2.5 ? 1 : 0.35, sp = (this.hoot > 0 ? 2.1 : 1.15) * slow;
    for (const p of C.live) { if (p.r || Math.abs(p.y - c.y) > 1) continue; const dx = p.x - c.x, dz = p.z - c.z, al = (dx * s + dz * k) * back; if (al < h - 0.6 || al > h + (this.hoot > 0 ? 11 : 5)) continue; const la = dx * k - dz * s; if (Math.abs(la) > lim) continue; const e = la >= 0 ? 1 : -1, v = Math.min(lim - Math.abs(la) + 0.02, sp * dt), nx = p.x + k * e * v, nz = p.z - s * e * v; if (!p.lead && C.lanes.blocked(nx, p.y, nz, 0.25)) { const ox = p.x - k * e * v * 1.5, oz = p.z + s * e * v * 1.5; if (C.lanes.blocked(ox, p.y, oz, 0.25)) continue; p.x = ox; p.z = oz; continue; } p.x = nx; p.z = nz; }
  }
  // people between the rails, or closer to them than a hand, step aside for the tram that comes; those who wait for one stay behind the line
  aside(dt) {
    const C = this.C, w = this.g.world; if (!C || !w) return; for (const q of this.tr.trams.live.values()) {
      if (q.hide || !(q.d < 80)) continue; const c = q.cars[0], s = Math.sin(c.yaw), k = Math.cos(c.yaw), far = 4.3 + 3.2 + q.spd * 2.6 + (q.hand ? 3 : 0), lim = W + 0.62;
      for (const p of C.live) { if (p.r || Math.abs(p.y) > 1) continue; const dx = p.x - c.p[0], dz = p.z - c.p[2], al = dx * s + dz * k; if (al < -13 || al > far) continue; const la = dx * k - dz * s; if (la > lim || la < -lim) continue; const e = la >= 0 ? 1 : -1, v = Math.min(lim - Math.abs(la) + 0.02, 1.9 * dt * (p.d > 30 ? 2 : 1)), nx = p.x + k * e * v, nz = p.z - s * e * v; if (p.lead) { p.x = nx; p.z = nz; continue; } if (C.lanes.blocked(nx, p.y, nz, 0.25)) continue; p.x = nx; p.z = nz; if (p.tx != null) { const tl = (p.tx - c.p[0]) * k - (p.tz - c.p[2]) * s; if (Math.abs(tl) < lim) { const m = e * lim - tl; p.tx += k * m; p.tz -= s * m; } } }
    }
  }
}
