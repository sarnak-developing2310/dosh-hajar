// Passengers: they wait along the platform, let people off, get in, look for a seat, hold on, and walk out through the gates.
// They are people of the street crowd (people/crowd.js) with p.r set; here is what they do. The car the player rides in, or stands beside, is filled with them;
// the cars further off have the simple figures of models.js.
import { qRot, clamp, wrapPi } from '../core/math.js';
import { METRO, LOCAL, standsOf } from './models.js';

const MAXP = 168, HWAY = { metro: 420, rail: 900 }, rnd = Math.random, KOF = (q) => (q.w.kind === 'metro' ? METRO : LOCAL), qyaw = (q) => 2 * Math.atan2(q[1], q[3]);
export class Riders {
  constructor(R) { this.R = R; this.g = R.g; this.L = []; this.host = null; this.t = 0; this.st = null; this.E = []; this.stopped = new Map(); this.posts = new Map(); }
  has(e) { return this.host && this.host.e === e; }
  get C() { return this.g.people && this.g.people.crowd; }
  lose(e) { if (this.host && this.host.e === e) this.drop(); }
  add(x, y, z, yaw, r, place) { if (this.L.length >= MAXP * this.q) return null; const p = this.C.rider(place || 'metro', rnd, x, y, z, yaw); if (!p) return null; r.p = p; p.r = r; this.L.push(r); return r; }
  kill(r) { if (r.p.r === r) { r.p.r = null; this.C.remove(p0(r)); } r.dead = true; }

  update(dt) {
    const g = this.g, C = this.C, H = g.transit.here; if (!C || !g.people.ready || g.mode === 'title') return; this.q = g.R.qName === 'low' ? 0.8 : 1; let dead = 0; for (const r of this.L) if (r.dead || !r.p.on || r.p.r !== r) { r.dead = true; dead++; } if (dead) this.L = this.L.filter((r) => !r.dead); if (this.host && !this.L.some((r) => r.e === this.host.e) && this.host.n) this.host = null;
    if ((this.t -= dt) < 0) { this.t = 0.25; this.pick(); this.station(H); C.share = this.L.length > 12 && !g.under ? 0.4 : 1; } this.trains(dt); if (H && this.st === H.st) this.keep(dt, H);
    // nobody stands in anybody
    const L = this.L; this.k = ((this.k || 0) + 1) & 1; for (let i = this.k; i < L.length; i += 2) { const a = L[i]; if (a.e || !a.p.on) continue; a.sx = a.sz = 0; for (let j = 0; j < L.length; j++) { const b = L[j]; if (a === b || b.e) continue; const dx = a.p.x - b.p.x, dz = a.p.z - b.p.z; if (Math.abs(dx) > 0.55 || Math.abs(dz) > 0.55) continue; const d = Math.hypot(dx, dz); if (d < 0.55) { const k = (0.55 - d) / (d + 0.05); a.sx += dx * k; a.sz += dz * k; } } const P = g.player; if (!P.frame) { const dx = a.p.x - P.p[0], dz = a.p.z - P.p[2], d = Math.hypot(dx, dz); if (d < 0.7 && Math.abs(a.p.y - P.p[1]) < 1.2) { const k = (1.6 * (0.7 - d)) / (d + 0.05); a.sx += dx * k; a.sz += dz * k; } } }
  }

  // ---- the car with real people in it
  pick() {
    const g = this.g, P = g.player, F = P.frame && P.frame.rail ? P.frame.cell : null; let b = null, bd = 1e9; if (F) { b = [P.frame.body, F]; } else for (const q of this.R.live.values()) { if (q.v > 3 || q.w.empty || q.d > 60) continue; for (const e of q.cars) { const d = Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]) + (this.has(e) ? -6 : 0); if (d < bd && d < 15 && Math.abs(e.p[1] - P.p[1]) < 3) { bd = d; b = [q, e]; } } }
    if (!b || !b[1].frame) { if (this.host) { const e = this.host.e, d = Math.hypot(e.p[0] - P.p[0], e.p[2] - P.p[2]); if (d > 24 || !e.frame) this.drop(); } return; } if (this.host && this.host.e === b[1]) return; this.drop(); this.fill(b[0], b[1]);
  }
  drop() { if (!this.host) return; const e = this.host.e; for (const r of this.L) if (r.e === e) this.kill(r); this.host = null; }
  fill(q, e) {
    const f = e.frame, m = q.w.kind === 'metro', K = KOF(q), h = (this.host = { q, e, n: 0, spots: standsOf(m ? 'metro' : 'rail', 44, e.k + 3).map((s) => ({ ...s, r: null })) }), full = q.full, P = this.g.player, ns = Math.round(clamp((full - 0.24) / 0.76, 0, 1) * (m ? 38 : 40) * this.q), in0 = P.frame === f ? P.lp : null; if (q.w.empty) return;
    for (const s of f.seats) if (s.taken === true && s !== P.seat) { const r = this.inside(q, e, s.x, K.fl, s.z, s.yaw, 'seat', s); if (!r) s.taken = false; } let n = 0; for (const s of h.spots) { if (n >= ns) break; if (in0 && Math.hypot(in0[0] - s.x, in0[2] - s.z) < 0.55) continue; if (this.inside(q, e, s.x, K.fl, s.z, s.yaw, 'stand', s)) n++; }
  }
  inside(q, e, x, y, z, yaw, m, s) { const w = this.world(e, [x, y, z]), r = this.add(w[0], w[1], w[2], e.yaw + yaw, { m, e, q, l: [x, y, z], ly: yaw, hx: x, hz: z, hy: yaw, s }, q.w.kind === 'metro' ? 'metro' : 'train'); if (!r) return null; this.host.n++; if (m === 'seat') this.seat(r); else { s.r = r; this.stand(r); } return r; }
  seat(r) { const p = r.p, k = rnd(); r.m = 'seat'; const st = /^student/.test(p.kind); this.C.hold(p, ''); if (k < 0.34) this.C.hold(p, 'phone'); this.C.anim(p, 'sit', p.prop ? p.arm : k < 0.42 ? 'read' : k > 0.93 ? 'talk1' : ''); if (k >= 0.34 && k < 0.42) { this.C.hold(p, st ? 'book' : 'newspaper'); this.C.anim(p, 'sit', p.arm || 'read'); } }
  stand(r) { const p = r.p; r.m = 'stand'; const h = r.s && r.s.hold; if (h && !p.load) { if (!p.propName || !/^(bag|tiffin|briefcase|file|xray|veg_bag|jute_bag|shopping|plastic_bag|toolbag)$/.test(p.propName)) this.C.hold(p, ''); /* one hand for the strap, the other keeps the bag */ this.C.anim(p, 'stand_hold', ''); } else { if (rnd() < 0.4 && !p.load) this.C.hold(p, 'phone'); this.C.anim(p, 'idle'); } }
  world(e, l) { const w = qRot(e.q, l); return [e.p[0] + w[0], e.p[1] + w[1], e.p[2] + w[2]]; }

  // ---- the platform he is on or comes to
  station(H) {
    const g = this.g, st = H && H.st.view && H.v.d ? H.st : null; if (st !== this.st) { for (const r of this.L) if (r.st && r.st !== st && (r.m === 'wait' || r.m === 'come')) this.kill(r); this.st = st; this.E = st ? this.edges(st, H.v) : []; this.first = true; this.staff(st, H && H.v); }
    if (st && (this.ts = (this.ts || 0) - 0.25) < 0) { this.ts = 3; this.staff(st, H.v); }
  }
  // platform edges: where one waits, for which trains, and on which side the rails lie
  edges(st, v) {
    const T = this.g.transit, E = []; if (st.kind === 'metro') { for (const d of [0, 1]) { const a = ['a', 'b'].map((k) => v.at(`edge${d}${k}`)).find(Boolean); if (!a) continue; const l = v.local(a.p), f = Math.sign(T.track(st, d, l[2]) - l[0]) || 1; E.push({ st, v, who: [[st.line, d]], f, y: st.P, u0: -st.half + 5, u1: st.half - 5, x: (z) => T.track(st, d, z) - f * 1.55, pf: d }); } return E; }
    (st.pf || []).forEach((q, i) => { for (const k of ['a', 'b']) { const e = q[k]; if (!e) continue; const A = e.p, at = (u, j) => { let n = 1; while (n < A.length - 1 && A[n][0] < u) n++; const a = A[n - 1], b = A[n], t = clamp((u - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[j] + (b[j] - a[j]) * t; }; E.push({ st, v, who: e.who.map(([l, d]) => [l, d === 2 ? 0 : d]), f: -e.side, y: null, ay: (u) => at(u, 2) + 0.9, u0: A[0][0] + 8, u1: A[A.length - 1][0] - 8, x: (u) => at(u, 1) + e.side * 1.72, pf: i, nos: e.nos }); } }); return E;
  }
  spotOn(E, z0, spread) {
    const g = this.g, W = g.world, C = this.C; for (let k = 0; k < 7; k++) { const z = z0 + (rnd() - 0.5) * 2 * spread; if (z < E.u0 || z > E.u1) continue; const o = 0.85 + rnd() * rnd() * 2.6, x = E.x(z) - E.f * o, y = E.y ?? E.ay(z), p = E.v.world([x, y, z]), f = W.floor(p[0], p[2], p[1] + 0.5); if (Math.abs(f - p[1]) > 0.45 || C.lanes.blocked(p[0], f, p[2], 0.3)) continue; if (this.L.some((r) => !r.e && Math.abs((r.tx ?? r.p.x) - p[0]) < 0.55 && Math.abs((r.tz ?? r.p.z) - p[2]) < 0.55)) continue; p[1] = f; return { p, z, yaw: qyaw(E.v.q) + (E.f * Math.PI) / 2 + (rnd() - 0.5) * 1.1 }; } return null;
  }
  keep(dt, H) {
    if ((this.tk = (this.tk || 0) - dt) > 0) return; this.tk = 0.35; const g = this.g, st = this.st, t = g.clock.t, P = g.player, l = H.v.local(P.p); if (st.kind === 'metro' && st.t === 'ug' && P.p[1] > -2.5 && !P.frame) { this.first = true; return; }
    for (const E of this.E) {
      if (Math.abs(E.x(l[2]) - l[0]) > 34) continue; if (!E.tt || t > E.tt || Math.abs(t - E.t0) > 90) { E.t0 = t; E.tt = t + 20; let n = null; for (const [L, d] of E.who) { const o = st.on.find((q) => q[0] === L); if (!o) continue; for (const q of this.R.TT.next(L, o[1], d, t, st.term ? 8 : 1)) if (!q.last && (!st.term || !E.nos || !E.nos.length || E.nos.includes(String(q.pf))) && (!n || q.dep < n.dep)) n = q; } E.nx = n; }
      const n = E.nx; if (!n || n.arr - t > 5400) { E.want = 0; continue; } const c = clamp(n.trip.kind === 'metro' ? this.R.crowdOf(n.trip) : this.R.TT.crowd(n.trip.line, n.trip.dir, t), 0.05, 1), fill = clamp(1.12 - Math.max(0, n.arr - t) / HWAY[st.kind], 0.22, 1); E.want = Math.round(c * fill * (st.term ? 22 : 42) * this.q); E.have = 0; for (const r of this.L) if (r.E === E && (r.m === 'wait' || r.m === 'come')) E.have++;
      const all = this.first || Math.abs(E.want - E.have) > 9; let k = all ? E.want - E.have : Math.min(1, E.want - E.have); while (k-- > 0) { const far = !all, s = this.spotOn(E, l[2], 42); if (!s) continue; if (!far) { this.wait(this.add(s.p[0], s.p[1], s.p[2], s.yaw, { m: 'wait', E, st, tx: s.p[0], tz: s.p[2], ty: s.p[1], yaw: s.yaw, z: s.z }, st.kind === 'metro' ? 'metro' : 'station')); } else this.come(E, s); }
    } this.first = false;
  }
  wait(r) { if (!r) return; const p = r.p, k = rnd(); r.m = 'wait'; if (!p.load && !p.prop && k < 0.4) this.C.hold(p, 'phone'); else if (k > 0.94 && !p.prop) this.C.hold(p, 'newspaper'); this.C.anim(p, k > 0.8 && k < 0.88 ? 'idle2' : 'idle'); }
  // somebody comes down the steps to wait here
  come(E, s) {
    const W = this.way(E.st, E, s.z, s.p); if (!W) return; const pts = W.map((q) => (q ? { p: q.p, bar: q.bar } : q)).reverse(), a = pts[Math.max(0, pts.length - 4)]; const y = this.g.world.floor(a.p[0], a.p[2], E.st.kind === 'metro' ? E.st.H + 1.3 : 6); if (Math.hypot(a.p[0] - this.g.player.p[0], a.p[2] - this.g.player.p[2]) < 5 || !(y > -90)) return;
    const r = this.add(a.p[0], y, a.p[2], 0, { m: 'come', E, st: E.st, path: pts.slice(Math.max(0, pts.length - 4) + 1), i: 0, tx: s.p[0], tz: s.p[2], ty: s.p[1], yaw: s.yaw, z: s.z }, E.st.kind === 'metro' ? 'metro' : 'station'); if (r) this.C.anim(r.p, 'walk');
  }
  // from a place on the platform out to the street: world points, the nearest steps first
  way(st, E, z, from) {
    if (st.main) { const v = E ? E.v : this.g.places.set.get('sealdah'); if (!v) return null; const l = v.local(from); return [[l[0], -44], [l[0] * 0.5, -24], [0, 5]].map(([x, q]) => ({ p: v.world([x, 1.3, q]) })); }
    const v = st.view, L = (st.paths || []).filter((w) => (st.kind === 'metro' ? true : w.pf === E.pf)); if (!v || !L.length) return null; const l = v.local(from); let b = null, bd = 1e9; for (const w of L) { const a = w.pts[0], d = st.kind === 'metro' ? Math.abs(a[1] - l[2]) + Math.abs(a[0] - l[0]) * (st.isl ? 0.3 : 6) + rnd() * 16 : Math.abs(a[1] - l[2]) + rnd() * 24; if (d < bd) { bd = d; b = w; } }
    const o = [], y = st.kind === 'metro' ? st.P : 1, w = (x, q, bar) => o.push({ p: v.world([x, y, q]), bar }), a = b.pts[0], e = Math.sign(l[2] - a[1]) || 1; { const z1 = a[1] + e * 1.4, n = Math.ceil(Math.abs(l[2] - z1) / 14); if (Math.abs(l[2] - a[1]) > 3) for (let k = 1; k <= n; k++) { const z = l[2] + ((z1 - l[2]) * k) / n; w(this.keepOn(E, l[0], z), z); } } for (const q of b.pts) if (q) w(q[0], q[1]); else { const n = b.bar[2], k = Math.floor(rnd() * n.length), s = b.bar[0] === 'a' ? 1 : -1; w(n[k], b.bar[1] - s * 1.2); w(n[k], b.bar[1] + s * 1.3, [b.bar[0], k]); } return o;
  }

  // stay a good step from the edges, which follow the bend of the track
  keepOn(E, x, z) { let a = -1e9, b = 1e9; for (const q of this.E) { if (!E || (q.st.kind === 'metro' ? !q.st.isl && q.pf !== E.pf : q.pf !== E.pf)) continue; const v = q.x(z); if (q.f > 0) b = Math.min(b, v - 0.9); else a = Math.max(a, v + 0.9); } return a > b ? (a + b) / 2 : clamp(x, a, b); }
  // the edge he has fallen from: { E, z } or null
  fallen(H, p) { if (!H || this.st !== H.st) return null; const l = H.v.local(p); let b = null, bd = 3.2; for (const E of this.E) { if (l[2] < E.u0 - 6 || l[2] > E.u1 + 6) continue; const y = E.y ?? E.ay(l[2]), h = l[1] - y, d = (l[0] - E.x(l[2])) * E.f; if (h > -0.55 || h < -2 || d < -0.4 || d > bd) continue; bd = d; b = { E, z: clamp(l[2], E.u0, E.u1), y }; } return b; }

  // ---- a train stands at the platform
  trains(dt) {
    const g = this.g, P = g.player; for (const q of this.R.live.values()) { if (q.w.empty) continue; const open = q.state === 'dwell' && q.v < 0.25 && (q.w.kind !== 'metro' || q.door > 0.55) && q.stop >= 0; let S = this.stopped.get(q.w.id); if (q.w.kind === 'metro' && q.stop >= 0 && q.d < 160) { const v = (this.stOf(q) || {}).view; if (v && v.at('edge' + q.w.dir + 'a')) for (const o of v.parts) if (o.id === 'psd' + q.w.dir || (o.p && o.p.id === 'psd' + q.w.dir)) { v.door('psd' + q.w.dir, q.door > 0.05 ? 1 : 0); break; } } if (!open) { if (S) { this.stopped.delete(q.w.id); for (const r of this.L) if (r.q === q && r.m === 'board') { if (r.in) this.kill(r); else { r.q = null; if (r.E) this.wait(Object.assign(r, { m: 'wait' })); else this.kill(r); } } } continue; } if (q.d > 95) continue; if (!S || S.stop !== q.stop) this.stopped.set(q.w.id, (S = { stop: q.stop, t: 0, off: false, on: false })); S.t += dt; if (!S.off) { S.off = true; this.getOff(q); } if (!S.on && S.t > 1.6) { S.on = true; S.tr = 1; if (q.stop !== this.R.end(q.w)) this.getOn(q); } if (S.on && (S.tr -= dt) < 0) { S.tr = 1.3; if (q.stop !== this.R.end(q.w) && q.left > 5) this.getOn(q); } } void P;
  }
  sides(q, e) { if (q.side === 'L') return [1]; if (q.side === 'R') return [-1]; const K = KOF(q), W = this.g.world; return [1, -1].filter((s) => { const w = this.world(e, [s * (K.hw + 1), K.fl + 0.4, K.doors[1]]); return W.floor(w[0], w[2], w[1]) > w[1] - 1.1; }); }
  near(q, r = 44) { const P = this.g.player.p; return q.cars.filter((e) => Math.hypot(e.p[0] - P[0], e.p[2] - P[2]) < r && Math.abs(e.p[1] - P[1]) < 4.5); }
  stOf(q) { return this.g.transit.stations.find((s) => s.on.some(([l, i]) => l === q.w.line && i === q.stop)) || null; }
  getOff(q) {
    const st = this.stOf(q), K = KOF(q), term = q.stop === this.R.end(q.w), first = q.stop === q.w.q.I.find((i) => i >= 0); if (!st || first) return; if (!st.main && !st.view) return; const E = this.st === st ? this.E.find((x) => x.who.some(([l, d]) => l === q.w.line && d === q.w.dir)) || (term ? this.E.find((x) => (x.nos || []).includes(String(this.R.TT.line(q.w.line).st[q.stop].pf)) || true) : null) : null; const cars = this.near(q); let left = Math.max(0, Math.round(MAXP * this.q - this.L.length - 4));
    for (const e of cars) {
      const sd = this.sides(q, e)[0]; if (!sd) continue; let n = Math.min(left, Math.round(q.full * (term ? 15 : 3 + rnd() * 4) * this.q)); left -= n; const own = this.has(e) ? this.L.filter((r) => r.e === e && (r.m === 'stand' || r.m === 'seat')).sort((a, b) => (a.m === 'seat') - (b.m === 'seat') + rnd() - 0.5) : null; if (own && term) n = own.length;
      for (let k = 0; k < n; k++) { const dz = K.doors[k % 4], out = this.world(e, [sd * (K.hw + 0.9), K.fl, dz]); if (own) { const r = own[k]; if (!r) break; if (r.s) { if (r.m === 'seat') r.s.taken = false; else r.s.r = null; } r.m = 'off'; r.dz = K.doors.slice().sort((a, b) => Math.abs(a - r.l[2]) - Math.abs(b - r.l[2]))[0]; r.sd = sd; r.wait = k * 0.22; r.st = st; r.Eo = E; continue; } const w = this.world(e, [sd * 0.7, K.fl, dz]), r = this.add(w[0], w[1], w[2], e.yaw + (sd * Math.PI) / 2, { m: 'off', q, e, l: [sd * 0.7, K.fl, dz], ly: (sd * Math.PI) / 2, dz, sd, wait: Math.floor(k / 4) * 0.75 + rnd() * 0.3, st, Eo: E }, q.w.kind === 'metro' ? 'metro' : 'train'); if (!r) return; this.C.anim(r.p, 'walk'); void out; }
    }
  }
  getOn(q) {
    const cars = this.near(q, 60), K = KOF(q); if (!cars.length) return; for (const r of this.L) { if (r.m !== 'wait' || !r.E || !r.E.who.some(([l, d]) => l === q.w.line && d === q.w.dir)) continue; if (r.E.nos && r.E.nos.length && this.st && this.st.term && this.R.TT && q.w.q.p0 && !r.E.nos.includes(String(q.w.dir === 0 ? q.w.q.p0 : q.w.q.p1))) continue; let b = null, bd = 1e9; for (const e of cars) { const sd = this.sides(q, e)[0]; if (!sd) continue; for (const z of K.doors) { const w = this.world(e, [sd * (K.hw + 0.75), K.fl, z]), d = Math.hypot(w[0] - r.p.x, w[2] - r.p.z); if (d < bd) { bd = d; b = { e, sd, z }; } } } if (!b || bd > 14) continue; Object.assign(r, { m: 'board', q, c: b.e, sd: b.sd, dz: b.z, wait: rnd() * 1.6, in: false }); this.C.anim(r.p, 'walk'); }
  }
  // a place for somebody who has just got in
  settle(r, e) { const f = e.frame, H = this.host; if (!f || !H) return this.kill(r); r.e = e; const l = r.l, S = f.seats.filter((s) => !s.taken && this.g.player.seat !== s).sort((a, b) => Math.abs(a.z - l[2]) - Math.abs(b.z - l[2]))[0]; if (S && Math.abs(S.z - l[2]) < 7) { S.taken = true; r.s = S; r.m = 'in'; r.hx = Math.sign(S.x) * 0.5 * (r.q.w.kind === 'metro' ? 1 : 0.7); r.hz = S.z; r.hy = S.yaw; r.sit = true; } else { const s = H.spots.filter((x) => !x.r).sort((a, b) => Math.abs(a.z - l[2]) - Math.abs(b.z - l[2]))[0]; if (!s) return this.kill(r); s.r = r; r.s = s; r.m = 'in'; r.hx = s.x; r.hz = s.z; r.hy = s.yaw; r.sit = false; } }

  // ---- one step of one person; called by the crowd
  move(p, dt) {
    const r = p.r, g = this.g, C = this.C; p.d = Math.hypot(p.x - C.cx, p.z - C.cz); if (r.dead) return; if (!r.e && (p.d > 85 || (r.m !== 'wait' && p.d > 60 && !C.seen(p.x, p.z)))) return this.kill(r);
    if (r.e && r.m !== 'board') { // inside: in the frame of the car
      const e = r.e, l = r.l, P = g.player, F = P.frame === e.frame && e.frame ? P.lp : null; let tx = r.hx, tz = r.hz, v = 1.1, mv = 0;
      if (r.m === 'off') { if ((r.wait -= dt) > 0) { tx = l[0]; tz = l[2]; } else if (Math.abs(l[0]) > 0.62 && Math.abs(l[2] - r.dz) > 0.7) { tx = Math.sign(l[0]) * 0.4; tz = l[2]; } else if (Math.abs(l[2] - r.dz) > 0.35) { tx = l[0] * 0.5; tz = r.dz; } else { tx = r.sd * 3; tz = r.dz; if (Math.abs(l[0]) > KOF(r.q).hw + 0.35) { r.e = null; const w = this.world(e, l), W = this.way(r.st, r.Eo || { pf: 0, v: r.st.view }, 0, w); if (!W) return this.kill(r); r.m = 'walk'; r.path = W; r.i = 0; r.q = null; p.y = g.world.floor(w[0], w[2], w[1] + 0.5); if (p.y < w[1] - 1.6) return this.kill(r); C.hold(p, p.propName === 'phone' || p.propName === 'newspaper' ? '' : p.propName); C.anim(p, 'walk'); return; } } v = 1.25; }
      const dx = tx - l[0], dz = tz - l[2], d = Math.hypot(dx, dz); if (r.m !== 'seat' && d > 0.03) { const s = Math.min(d, v * dt * (r.m === 'stand' ? 0.5 : 1)); l[0] += (dx / d) * s; l[2] += (dz / d) * s; mv = s; if (r.m !== 'stand') r.ly += wrapPi(Math.atan2(dx, dz) - r.ly) * Math.min(1, 8 * dt); } if (r.m === 'in' && d < 0.08) { if (r.sit) { l[0] = r.s.x; l[2] = r.s.z; r.ly = r.s.yaw; this.seat(r); } else { r.ly = r.hy; this.stand(r); } } else if (r.m === 'in' || r.m === 'off') C.anim(p, mv > 0.002 ? 'walk' : 'idle');
      if (F && r.m === 'stand') { const ex = l[0] - F[0], ez = l[2] - F[2], n = Math.hypot(ex, ez); if (n < 0.52) { const k = ((0.52 - n) / (n + 0.02)) * Math.min(1, dt * 9); l[0] = clamp(l[0] + ex * k, -1.16, 1.16); l[2] += ez * k; r.hx += (l[0] - r.hx) * 0.2; r.hz += (l[2] - r.hz) * 0.2; } } p.moved = mv; const w = this.world(e, l); p.x = w[0]; p.y = w[1]; p.z = w[2]; p.yaw = wrapPi(e.yaw + r.ly); return;
    }
    if (r.m === 'wait') { const ox = r.tx - p.x + (r.sx || 0), oz = r.tz - p.z + (r.sz || 0), d = Math.hypot(ox, oz); if (d > 0.12) { const s = Math.min(d, 0.8 * dt); p.x += (ox / d) * s; p.z += (oz / d) * s; p.moved = s; } C.turn(p, r.yaw, 4, dt); if (d > 0.5) C.anim(p, 'walk'); else if (p.base === 'walk') C.anim(p, 'idle'); return; }
    if (r.m === 'board') { if ((r.wait -= dt) > 0) return; const e = r.c, K = KOF(r.q); if (!r.in) { const w = this.world(e, [r.sd * (K.hw + 0.5), K.fl, r.dz]); if (this.go(p, r, w[0], w[2], 1.35, dt) < 0.4) r.in = true; } else { const w = this.world(e, [r.sd * 0.7, K.fl, r.dz]), d = this.go(p, r, w[0], w[2], 1.1, dt, w[1]); if (d < 0.35) { if (!this.has(e)) return this.kill(r); r.l = [r.sd * 0.7, K.fl, r.dz]; r.ly = wrapPi(p.yaw - e.yaw); r.E = null; this.settle(r, e); } } return; }
    // walking a way
    const q = r.path[r.i]; if (!q) { if (r.m === 'come') { if (this.go(p, r, r.tx, r.tz, p.v0, dt) < 0.25) this.wait(r); } else this.kill(r); return; } if (q.bar && r.st && r.st.view) { if (!r.op) { r.op = true; g.transit.gateAt(r.st.view, q.bar[0], q.bar[1], true); } } if (this.go(p, r, q.p[0], q.p[2], p.v0, dt) < 0.45 || (r.stuck > 6 && (r.i++, true))) { r.stuck = 0; if (q.bar && r.st && r.st.view) { g.transit.gateAt(r.st.view, q.bar[0], q.bar[1], false); r.op = false; } r.i++; }
  }
  go(p, r, tx, tz, v, dt, y) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz) || 1e-3; let mx = (dx / d) * v + clamp(r.sx || 0, -1, 1) * 1.1, mz = (dz / d) * v + clamp(r.sz || 0, -1, 1) * 1.1; const n = Math.hypot(mx, mz) || 1, s = Math.min(d, Math.min(n, v) * dt); mx /= n; mz /= n; p.x += mx * s; p.z += mz * s; p.moved = s; this.C.turn(p, Math.atan2(mx, mz), 7, dt); r.fy = (r.fy || 0) - dt; if (y !== undefined) r.gy = y; else if (r.fy <= 0 || r.gy === undefined) { r.fy = 0.07; const f = this.g.world.floor(p.x, p.z, p.y + 0.75); if (f > p.y - 1.4) r.gy = f; } if (r.gy !== undefined) p.y += (r.gy - p.y) * Math.min(1, 14 * dt); this.C.anim(p, v > 1.6 ? 'brisk' : 'walk'); r.best = Math.min(r.best ?? 1e9, d); r.stuck = d < (r.lastd ?? 1e9) - 0.01 ? 0 : (r.stuck || 0) + dt; r.lastd = d; return d;
  }

  // ---- those who work here: the ticket window, the tea man
  staff(st, v) {
    const g = this.g, P = g.posts || (g.posts = []); if (this.sp) for (const o of this.sp) { const i = P.indexOf(o); if (i >= 0) P.splice(i, 1); } this.sp = []; if (!st || !v || !v.d || st.main) return; const h = g.clock.h, n = this.R.TT.next(st.on[0][0], st.on[0][1], 0, g.clock.t, 1)[0], open = n && n.arr - g.clock.t < 3600; for (const k of Object.keys(v.d.anchors)) { const a = v.at(k); let o = null; if (/^clerk/.test(k) && open) o = { role: 'seller', look: 'office_man', anim: 'write' }; else if (/^teaman/.test(k) && h > 4.5 && h < 23) o = { role: 'seller', look: 'vendor', anim: 'pour', hold: 'kettle' }; if (o) { const q = { id: 'rl_' + st.id + k, p: a.p, yaw: a.yaw, ...o }; P.push(q); this.sp.push(q); } }
  }
}
const p0 = (r) => r.p;
