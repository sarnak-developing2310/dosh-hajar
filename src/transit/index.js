// Stations: loads the metro and local stations of data/stations.json around the player with the viaducts and tunnels between them, keeps their
// clocks and boards on the timetable, opens ticket gates, and knows at every moment which platform he stands on.
//   g.transit.here  -> { st, kind, v, l:[x,y,z], zone: 'street'|'hall'|'paid'|'platform', pf } or null        g.transit.nextAt(here, n) -> departures
//   g.transit.stations  every station with its entries     g.transit.ticket('Sealdah')  the ticket window     g.timetable  the timetable
import { CellSet } from '../world/cells.js';
import * as TT from '../sim/timetable.js';
import { fmt } from '../sim/clock.js';
import { strip, span } from './local.js';
import { LANES, LW } from './metro.js';
import { LED } from './kit.js';
import { Tickets } from './tickets.js';

const url = '../transit/jobs.js', BN = '০১২৩৪৫৬৭৮৯', bn = (s) => String(s).replace(/\d/g, (d) => BN[d]), clockArt = (t) => ({ key: 'stclock' + t, bg: '#140808', style: 'led', lines: [{ t, s: 0.88, y: 0.54, w: 700, c: '#ff3a2a', f: 'mono' }] });
// Sealdah's main hall was built by hand (places/sealdah.js); for tickets and trains it is a station like the others
const MAIN = { id: 'rail-sealdah', n: 'Sealdah', bn: 'শিয়ালদহ', hi: 'सियालदह', main: 1, term: 1, x: 740.6, z: -594.3, on: [] };
export default class Transit {
  constructor(g) { this.g = g; this.set = new CellSet(g, { max: 3 }); this.ways = new CellSet(g, { max: 2 }); this.stations = []; this.by = new Map(); this.here = null; this.t = 0; this.min = -1; this.offs = new Map(); this.tickets = new Tickets(this); this.trains = false; }
  async load(on) {
    const g = this.g, S = g.data.stations; if (!S || !g.data.transit) return; TT.init(g.data.transit); g.timetable = this.TT = TT;
    for (const s of S.metro) { const o = { ...s, raw: s, kind: 'metro', on: [[s.line, s.i]] }, R = Math.max(...s.gates.map((q) => Math.hypot(q.u, q.v)), s.half); this.list(o); if (s.t === 'ug') { this.def(o, 'low', R + 110, R + 170); this.def(o, 'top', 380, 460); } else this.def(o, 'high', 950, 1100); }
    MAIN.on = TT.lines('rail').filter((l) => l.st[0].n === 'Sealdah' && l.id !== 'south' && l.id !== 'budge').map((l) => [l.id, 0]); this.list({ ...MAIN, kind: 'rail', pf: [] }); for (const s of S.rail) { const o = { ...s, raw: s, kind: 'rail' }; this.list(o); this.def(o, 'local', 760, 900); } on && on(0.5); this.lay(); on && on(1);
  }
  list(o) { this.stations.push(o); this.by.set(o.id, o); }
  def(st, k, near, far) { const id = k + ':' + st.id; this.set.add({ id, x: st.x, z: st.z, near, far, st, k, build: () => this.g.city.job(url, 'build', { k, st: st.raw }), ready: (v) => this.ready(st, k, v), gone: () => { (this.offs.get(id) || []).forEach((f) => f()); this.offs.delete(id); if (st.view) for (const q of ['low', 'high', 'local']) if (q === k) st.view = null; if (k === 'top') st.top = null; } }); }
  stop(name, kind) { return this.stations.filter((s) => s.n === name && (!kind || s.kind === kind)); }

  // inside a station the rails lie level, 1.13 m under the platform; outside they find their own height again within fifty metres
  level(line, x, y, z) { const L = this.byLine && this.byLine.get(line); if (!L) return y; for (const s of L) { const dx = x - s.x, dz = z - s.z; if (Math.abs(dx) > 150 || Math.abs(dz) > 150) continue; const u = Math.abs(dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) - s.half; if (u > 50) continue; const k = u < 0 ? 1 : 1 - (u / 50) * (u / 50) * (3 - (2 * u) / 50); return y + (s.P - 1.13 - y) * k; } return y; }

  // ---- the line between the stations, cut into pieces of 200 metres
  lay() {
    this.byLine = new Map(); for (const s of this.stations) if (s.kind === 'metro') { if (!this.byLine.has(s.line)) this.byLine.set(s.line, []); this.byLine.get(s.line).push(s); } const D = 5, o = { x: 0, y: 0, z: 0 }; let n = 0; const cls = (y) => (y > 1.2 ? 'E' : y > -0.3 ? 'G' : y > -4.9 ? 'R' : 'U');
    const piece = (line, P, Q, kind, k0) => { const m = P[P.length >> 1], x = m[0], z = m[2], sub = (L) => L && L.map((p) => [p[0] - x, p[1], p[2] - z]), R = { E: [1450, 1600], G: [420, 500], R: [420, 500], U: [240, 320] }[kind], id = 'way' + n++; this.ways.add({ id, x, z, near: R[0], far: R[1], kind, build: () => this.g.city.job(url, 'build', { k: 'way', st: { id, x, z, line, kind, a: sub(P), b: sub(Q), k0 } }), ready: (v) => { v.way = kind; } }); };
    const cut = (line, P, Q) => { for (const p of P) p[1] = this.level(line, ...p); if (Q) for (const q of Q) q[1] = this.level(line, ...q); let i = 0; while (i < P.length - 1) { const k = cls(P[i][1] * 0.5 + P[i + 1][1] * 0.5); let j = i + 1; while (j < P.length - 1 && j - i < 40 && cls((P[j][1] + P[j + 1][1]) * 0.5) === k) j++; piece(line, P.slice(i, j + 1), Q && Q.slice(i, j + 1), k, i * D); i = j; } };
    for (const l of TT.lines('metro')) {
      const T = l.T[0], hole = this.stations.filter((s) => s.line === l.id).map((s) => { const c = l.s[0][s.i] ?? l.T[0].len - l.s[1][s.i]; return [c - s.half, c + s.half]; }).sort((a, b) => a[0] - b[0]), nb = this.nearest(l.T[1]); let s = Math.min(0, hole[0][0]); if (hole[0][0] <= 5) s = hole[0][1]; let from = s;
      const ends = [...hole.filter((h) => h[0] >= from - 1), [T.len, T.len]]; for (const h of ends) { const L = h[0] - from; if (L > 6) { const m = Math.max(1, Math.round(L / D)), P = [], Q = []; for (let k = 0; k <= m; k++) { T.at(from + (L * k) / m, o); const p = [o.x, o.y, o.z]; P.push(p); Q.push(nb(p)); } cut(l.id, P, Q.every((q, i) => q && Math.hypot(q[0] - P[i][0], q[2] - P[i][2]) < 40) ? Q : null); } from = Math.max(from, h[1]); }
      (l.term || []).forEach((w, e) => { const t = w.out.tr, st = this.stations.filter((q) => q.line === l.id); void st; const P = [], h = hole[e ? hole.length - 1 : 0], half = (h[1] - h[0]) / 2, a = w.out.s + half; for (let u = a; u <= t.len; u += D) { t.at(u, o); P.push([o.x, o.y, o.z]); } const J = w.in.tr, near = this.nearest(J), Q = P.map((p) => near(p)); if (P.length > 4) cut(l.id, P, Q.every((q, i) => q && Math.hypot(q[0] - P[i][0], q[2] - P[i][2]) < 14) ? Q : null); }); // where trains turn round
    }
  }
  nearest(t) { const G = new Map(), C = 60, key = (a, b) => a * 4096 + b; for (let i = 1; i < t.n; i++) { const L = Math.hypot(t.x[i] - t.x[i - 1], t.z[i] - t.z[i - 1]), m = Math.max(1, Math.ceil(L / 30)), seen = new Set(); for (let k = 0; k <= m; k++) { const x = t.x[i - 1] + ((t.x[i] - t.x[i - 1]) * k) / m, z = t.z[i - 1] + ((t.z[i] - t.z[i - 1]) * k) / m; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) seen.add(key(Math.floor(x / C) + a + 1000, Math.floor(z / C) + b + 1000)); } for (const q of seen) { let l = G.get(q); if (!l) G.set(q, (l = [])); l.push(i); } }
    return (p) => { let b = 1e9, r = null; for (const i of G.get(key(Math.floor(p[0] / C) + 1000, Math.floor(p[2] / C) + 1000)) || []) { const ax = t.x[i - 1], az = t.z[i - 1], dx = t.x[i] - ax, dz = t.z[i] - az, u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[2] - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * u - p[0], az + dz * u - p[2]); if (d < b) { b = d; r = [ax + dx * u, t.y[i - 1] + (t.y[i] - t.y[i - 1]) * u, az + dz * u]; } } return r; }; }

  // ---- a station has come up: its windows, gates, benches
  ready(st, k, v) {
    const g = this.g, id = k + ':' + st.id, L = []; this.offs.set(id, L); v.k = k; v.st = st; if (k === 'top') { st.top = v; return; } st.view = v; this.min = -1; if (!st.paths) { st.paths = []; g.city.job(url, 'paths', { k, st: st.raw }).then((q) => { st.paths = q; }).catch((e) => console.warn('paths', st.id, e)); } const T = this.tickets;
    const spot = (n, o, up = 0.9) => { const a = v.at(n); if (a) L.push(g.spots.add({ id: 'tr_' + st.id + '_' + n, p: [a.p[0], a.p[1] + up, a.p[2]], r: 1.6, ...o })); };
    for (const n of Object.keys(v.d.anchors)) {
      if (/^ticket/.test(n)) spot(n, { label: 'Buy a ticket', bn: 'টিকিট', sub: st.kind === 'metro' ? 'Ticket or smart card' : '', prio: 0.1, fn: () => T.window(st) }); else if (/^machine/.test(n)) spot(n, { label: 'Ticket machine', bn: 'টিকিট মেশিন', fn: () => T.window(st, true) });
      else if (/^tea\d/.test(n)) spot(n, { label: 'Drink tea', sub: '₹10', bn: 'চা', when: () => g.clock.h > 4.5 && g.clock.h < 23, fn: async () => { if (g.bazaar) await g.bazaar.trade('tea'); else if (g.sim) await g.sim.buy('tea', { eat: true }); } });
      else if (/^bench/.test(n)) spot(n, { label: 'Sit down', bn: 'বসুন', prio: -0.2, when: () => !g.player.seat, fn: () => { const a = v.at(n); g.player.sit({ p: a.p, yaw: a.yaw, h: 0.44, kind: 'sit' }); } });
    }
    if (st.hall && v.at('exit')) spot('exit', { r: 3, label: 'Go out to the street', bn: 'বাইরে', fn: () => this.out(st) });
  }
  // the long walk between a terminal's platforms and its front door
  front(st) { if (!st.front) return null; const s = Math.sin(st.yaw), c = Math.cos(st.yaw), [u, v] = st.front; return [st.x + v * c + u * s, 0.2, st.z - v * s + u * c]; }
  async walkTo(p, yaw, min, sub) { const g = this.g, U = g.ui; if (U && U.fade) await U.fade(1, 0.5); const w = g.clock.skip(min * 60, { why: 'walk', real: 0.9 }); await g.jump(p, yaw, { fast: true }); await w; if (U && U.fade) await U.fade(0, 0.7); if (sub && U) U.toast(sub, { icon: 'walk' }); }
  async out(st) { const g = this.g; if (st.id === 'rail-howrah-new') { const w = await g.ui.menu({ title: 'Howrah, the new hall', bn: 'হাওড়া', items: [{ id: 'old', t: 'To the old hall, platforms 1 to 7' }, { id: 'street', t: 'Out to the street and the river' }], no: 'Stay' }); if (!w) return; const H = this.by.get('rail-howrah'); if (w === 'old') return this.hall(H); return this.walkTo(this.front(H), H.yaw + Math.PI, 4); } if (this.front(st)) return this.walkTo(this.front(st), st.yaw + Math.PI, 2); return null; }
  async hall(st) { const v = await this.set.need('local:' + st.id), a = v && v.at('exit'); if (a) await this.walkTo(a.p, a.yaw, 2); }
  terminals() { const g = this.g, H = this.by.get('rail-howrah'), S = this.by.get('rail-sealdah-south'); if (!H || !S || this.doors) return; this.doors = 1; const f = this.front(H), s = this.front(S);
    if (f) g.spots.add({ id: 'tr_howrah_front', p: [f[0], 1, f[2]], r: 5, dy: 3, label: 'Into Howrah Station', bn: 'হাওড়া স্টেশন', fn: async () => { const w = await g.ui.menu({ title: 'Howrah Station', bn: 'হাওড়া স্টেশন', items: [{ id: 'rail-howrah', t: 'Old hall, platforms 1 to 7', sub: 'Liluah, Belur, Bally, Uttarpara' }, { id: 'rail-howrah-new', t: 'New hall, platforms 12 to 15', sub: 'Tikiapara, Santragachi, Mourigram' }], no: 'Not now' }); if (w) await this.hall(this.by.get(w)); } });
    if (s) g.spots.add({ id: 'tr_south_front', p: [s[0], 1, s[2]], r: 4, dy: 3, label: 'Into Sealdah, South section', bn: 'শিয়ালদহ দক্ষিণ', sub: 'Jadavpur, Garia, Budge Budge', fn: () => this.hall(S) });
    const p = [673.9 + Math.cos(-1.1756) * 30 + Math.sin(-1.1756) * -33, 1.2, -616.3 - Math.sin(-1.1756) * 30 + Math.cos(-1.1756) * -33]; g.spots.add({ id: 'tr_south_hall', p, r: 3, dy: 3, label: 'To the South section', bn: 'দক্ষিণ শাখা', sub: 'Jadavpur, Garia, Budge Budge', fn: () => this.hall(S) }); }

  // ---- where he is
  find() {
    const g = this.g, p = g.player.p; let best = null; for (const v of this.set.live.values()) { if (v.k === 'top') continue; const l = v.local(p), st = v.st; if (Math.abs(l[2]) > (st.half || 330) + 12 || Math.abs(l[0]) > 90) continue; const d = Math.abs(l[0]) + Math.abs(l[2]) * 0.1; if (st.kind === 'metro') {
        if (Math.abs(l[1] - st.P) < 0.9 && Math.abs(l[2]) < st.half + 1 && Math.abs(l[0]) < st.Vh + 1) { const X = [0, 1].map((k) => Math.abs(this.track(st, k, l[2]) - l[0])), pf = st.isl ? (X[0] < X[1] ? 0 : 1) : X[0] < X[1] ? 0 : 1; if (!best || d < best.d) best = { st, v, l, d, kind: 'metro', zone: 'platform', pf }; }
        else if (l[1] < st.P - 0.8 && l[1] > st.P - 2 && Math.abs(l[2]) < st.half + 12 && Math.abs(l[0]) < st.Vh + 6) { if (!best || d < best.d) best = { st, v, l, d, kind: 'metro', zone: 'track', pf: Math.abs(this.track(st, 0, l[2]) - l[0]) < Math.abs(this.track(st, 1, l[2]) - l[0]) ? 0 : 1 }; }
        else if (Math.abs(l[1] - st.H) < 1.2 && Math.abs(l[2]) < st.end + 2) { if (!best || d < best.d) best = { st, v, l, d, kind: 'metro', zone: Math.abs(l[2]) < st.paid && Math.abs(l[0]) < st.Vh ? 'paid' : 'hall', pf: -1 }; }
      } else { let hit = -1; if (l[1] > 0.5) st.pf.forEach((q, i) => { const [a, b] = span(q); if (l[2] < a - 1 || l[2] > b + 1) return; const s = strip(q, l[2]); if (l[0] > s.v0 - 0.3 && l[0] < s.v1 + 0.3 && Math.abs(l[1] - s.y0) < 1.2) hit = i; }); if (hit >= 0) best = { st, v, l, d: 0, kind: 'rail', zone: 'platform', pf: hit }; else if (st.hall && l[2] < st.hall[0] + 8 && l[2] > st.hall[0] - 45 && l[0] > st.hall[1] - 2 && l[0] < st.hall[2] + 2) best = { st, v, l, d: 1, kind: 'rail', zone: 'hall', pf: -1 }; else if (!best && Math.abs(l[2]) < 135 && Math.abs(l[0]) < 50) best = { st, v, l, d: 60, kind: 'rail', zone: 'street', pf: -1 }; } }
    const S = !best && g.places && g.places.set.get('sealdah'); if (S) { const l = S.local(p); if (l[2] < 4 && l[2] > -330 && Math.abs(l[0]) < 62) best = { st: this.by.get('rail-sealdah'), v: S, l, kind: 'rail', zone: l[2] < -48 ? 'platform' : 'hall', pf: -1, d: 0 }; } return best;
  }
  track(st, d, z) { const T = st.tr[d]; let k = 0; while (k < T.length - 2 && T[k + 1][0] < z) k++; const a = T[k], b = T[k + 1]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0] || 1); }
  // trains from the platform he stands on, or from the whole station
  nextAt(h, n = 3, t = this.g.clock.t) {
    const st = h.st, O = []; if (st.kind === 'metro') { for (const d of h.pf >= 0 ? [h.pf] : [0, 1]) O.push(...TT.next(st.line, st.i, d, t, n).filter((q) => !q.last)); }
    else { const E = h.pf >= 0 ? [st.pf[h.pf].a, st.pf[h.pf].b].filter(Boolean) : null, W = E ? E.flatMap((e) => e.who.map((w) => [...w, e.nos])) : st.on.flatMap(([l]) => [[l, 0, []], [l, 1, []]]); for (const [l, d, nos] of W) { const on = st.on.find((q) => q[0] === l); if (!on) continue; const dir = d === 2 ? 0 : d; for (const q of TT.next(l, on[1], dir, t, st.term ? n * 4 : n)) if (!q.last && (!st.term || !nos.length || nos.includes(String(q.pf)))) O.push({ ...q, line: l }); } }
    O.sort((a, b) => a.dep - b.dep); const seen = new Set(); return O.filter((q) => !seen.has(q.trip.id) && seen.add(q.trip.id)).slice(0, n);
  }

  // ---- clocks and boards, once a game minute
  boards(force) {
    const g = this.g, m = Math.floor(g.clock.t / 60); if (m === this.min && !force) return; this.min = m; const t = fmt(g.clock.t), art = clockArt(t), P = g.player.p;
    for (const v of this.set.live.values()) { if (v.k === 'top' || !v.boards || Math.hypot(v.p[0] - P[0], v.p[2] - P[2]) > 420) continue; const st = v.st, memo = {}; v.d.boards.forEach((b, i) => { if (!b.id) return; const h = v.boards[i]; if (b.id === 'clock') g.boards.set(h, { art }); else if (b.id === 'departures') g.boards.set(h, { art: memo.d || (memo.d = this.big(st, 6)) }); else { const q = b.id.match(/^next(\d+)([ab])?$/); if (q) g.boards.set(h, { art: memo[b.id] || (memo[b.id] = this.led(st, +q[1], q[2])) }); } }); }
    const S = g.places && g.places.set.get('sealdah'); if (S && S.boards) { const a = this.big(this.by.get('rail-sealdah'), 5); S.d.boards.forEach((b, i) => { if (b.id === 'departures' && S.boards[i] !== undefined) g.boards.set(S.boards[i], { art: a }); }); }
  }
  led(st, pf, ab) {
    const t = this.g.clock.t; let L; if (st.kind === 'metro') L = this.nextAt({ st, pf }, 2); else { const p = st.pf[pf], e = p && (ab === 'b' ? p.b || p.a : p.a); L = e ? this.nextAt({ st: { ...st, pf: [{ a: e, b: null }] }, pf: 0 }, 2) : []; }
    if (!L.length) return LED([{ t: st.kind === 'metro' ? 'পরিষেবা বন্ধ · No service' : 'আজ আর ট্রেন নেই', s: 0.4, y: 0.52, c: '#ff8a3c' }], 'none' + st.kind); const row = (q, y, s) => { const m = Math.max(0, Math.round((q.arr - t) / 60)); return [{ t: q.dest.bn, s: s * 1.05, y, a: 'left', x: 0.03, c: '#ffb02e', max: 0.56 }, { t: m > 60 ? fmt(q.dep) : m ? `${fmt(q.dep)}  ${m} min` : 'আসছে', s, y, a: 'right', x: 0.97, c: '#ffe08a', max: 0.4 }]; };
    return LED([...row(L[0], L[1] ? 0.29 : 0.5, 0.36), ...(L[1] ? row(L[1], 0.75, 0.33) : [])], L.map((q) => q.trip.id + Math.round((q.arr - t) / 60)).join());
  }
  big(st, n) { const L = this.nextAt({ st, pf: -1 }, n), y = (k) => 0.17 + (k + 0.55) * (0.8 / n); return { key: 'dep:' + st.id + L.map((q) => q.trip.id).join(), bg: '#0b0d12', style: 'led', px: 256, lines: [['ট্রেন', 0.03, 'left'], ['গন্তব্য', 0.2, 'left'], ['সময়', 0.8, 'right'], ['প্ল্যাটফর্ম', 0.97, 'right']].map(([q, x, a]) => ({ t: q, s: 0.075, y: 0.075, x, a, c: '#7fd0ff' })).concat(L.flatMap((q, k) => [{ t: q.no || '—', s: 0.1, y: y(k), x: 0.03, a: 'left', c: '#ffd84a' }, { t: q.dest.bn, s: 0.115, y: y(k), x: 0.2, a: 'left', c: '#ffb02e', max: 0.42 }, { t: fmt(q.dep), s: 0.11, y: y(k), x: 0.8, a: 'right', c: '#fff' }, { t: bn(q.pf || ''), s: 0.12, y: y(k), x: 0.97, a: 'right', c: '#7fe08a' }])) }; }

  update(dt, g) {
    if (!this.TT) return; this.set.update(dt); this.ways.update(dt); if (!this.doors && g.spots) this.terminals(); const P = g.player; if (!P) return; if ((this.t -= dt) < 0) { this.t = 0.2; this.here = g.mode === 'title' ? null : this.find(); this.shows(); this.boards(); } else if (this.here) this.here.l = this.here.v.local(P.p); this.tickets.update(dt, g);
  }
  // what lies under the street is only drawn from below or down a flight of steps
  shows() { const g = this.g, p = g.player.p, c = g.cam.p; for (const v of this.set.live.values()) if (v.k === 'low') v.show = p[1] < -0.6 || c[1] < -0.3 || v.st.gates.some((q) => { const w = v.world([q.v, 0, q.u]); return Math.hypot(w[0] - c[0], w[2] - c[2]) < 32; }); for (const v of this.ways.live.values()) v.show = v.way === 'U' ? p[1] < -2 : v.way === 'E' ? !g.under : true; }
  gateAt(v, q, k, open) { v.door('flap' + q + k, open ? 1 : 0, open ? 0.5 : 0); }
  begin(cam) { if (!this.TT) return; this.set.begin(cam); this.ways.begin(cam); }
  draw(ctx) { if (!this.TT) return; this.set.draw(ctx); this.ways.draw(ctx); }
  lamps(r, ctx) { if (!this.TT) return; this.set.lamps(r, ctx); this.ways.lamps(r, ctx); }
}
void LANES; void LW;
