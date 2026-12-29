// The timetable of metro and local trains: which train is where at any second of any day. Pure functions; call init(transit.json) once. Owner: routes.
//   lines() -> [{ id, kind, n, bn, col, cars, carL, len, st }]        line(id)
//   trips(id, t0, t1) -> [trip] on the way between two moments (t: seconds since 00:00 of day 0). trip = { id, line, dir, no, dest: { n, bn, hi }, from, empty, rake, t0, t1 }
//   pos(trip, t, out) -> { s, x, y, z, yaw, v, a, state: 'dwell' | 'hold' | 'run' | 'yard', stop, next, side, left, door } or null when it is not running
//   spot(trip, s, out) -> { x, y, z, yaw } at any metre of the train's own way: give every car its own s
//   next(id, stop, dir, t, n) -> [{ trip, arr, dep, dest, no, pf, side, last }]          dir 0 runs along the stop list, 1 runs back; stop = index or name
//   fare(id, from, to) rupees          crowd(id, dir, t) 0..1 (0.25: every seat taken, 1: the worst hour)          active(t, [x, z], r) -> trips near a place
import { calDay } from './calendar.js';
import { Track, runAt, lower, slab, smooth, HOLD, YARD, MOVE } from './timetable_math.js';
import { metroDay } from './timetable_metro.js';
import { railDay } from './timetable_rail.js';

const DAY = 86400, L = new Map(), days = new Map(), plans = new Map(); let T = null, net = null;

export function init(transit) {
  if (T === transit) return; T = transit; L.clear(); days.clear(); plans.clear();
  const tr = (w) => ({ s: w.s, j: w.j, side: w.side || '', tr: new Track(w.pts) });
  for (const q of [...T.metro, ...T.rail]) {
    const l = { ...q, len: q.cars * q.carL, T: q.dir.map((p) => new Track(p)), order: [[], []], s: [[], []], leads: new Map(), prof: null, end: [] };
    for (const d of [0, 1]) { q.st.forEach((s, i) => { l.s[d][i] = s.s[d]; if (s.s[d] !== null && s.s[d] !== undefined) l.order[d].push(i); }); if (d) l.order[d].reverse(); }
    if (q.term) l.term = q.term.map((w) => ({ out: tr(w.out), in: tr(w.in) })); for (const w of q.leads || []) l.leads.set(w.no, { out: tr(w.out), in: tr(w.in) });
    if (q.kind === 'rail' && !l.leads.size) { // where the two directions share one track, and at which stops they have two
      const o = { x: 0, y: 0, z: 0 }, far = (s) => { l.T[0].at(s, o); return off(l.T[1], o); }, h = l.len / 2; l.single = q.st.slice(1).map((s, i) => { for (let u = q.st[i].s[0] + h; u < s.s[0] - h; u += 40) if (far(u) < 2.6) return true; return false; }); l.pass = q.st.map((s) => [-h, 0, h].every((u) => far(s.s[0] + u) > 2.9)); }
    L.set(q.id, l);
  }
  const rails = T.rail.map((q) => L.get(q.id)); net = { lines: rails, yards: T.yards.map((y) => ({ id: y.id, lines: y.lines.map((k) => L.get(k)), x: y.x })) };
}
// distance of a place from a path
function off(t, p) { let b = 1e9; for (let i = 1; i < t.n; i++) { const ax = t.x[i - 1], az = t.z[i - 1], dx = t.x[i] - ax, dz = t.z[i] - az, u = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * u - p.x, az + dz * u - p.z); if (d < b) b = d; } return b; }

export const ready = () => !!T;
export const lines = (kind) => [...L.values()].filter((l) => !kind || l.kind === kind);
export const line = (id) => L.get(id) || null;
export const kindOf = (day) => { try { return calDay(day).transport || 'weekday'; } catch { return 'weekday'; } };

// ---- the trains of one line on one service day, with a table of departures per stop; days of the same kind share one plan
function plan(l, kind) {
  const key = l.id + '|' + kind; let p = plans.get(key); if (p) return p;
  if (l.kind === 'rail') { const k = 'rail|' + kind; let R = plans.get(k); if (!R) plans.set(k, (R = railDay(net, kind))); p = { dirs: R.get(l.id), log: R.log }; } else p = { dirs: metroDay(l, kind) || [[], []] };
  p.tab = p.dirs.map((Q, d) => l.st.map((_, i) => { const o = []; for (const q of Q) if (!q.empty) { const h = q.I.lastIndexOf(i); if (h >= 0) o.push([q.D[h], q, h]); } o.sort((a, b) => a[0] - b[0]); return { t: Float64Array.from(o, (e) => e[0]), o }; })); plans.set(key, p); return p;
}
const EMPTY = { n: 'Not in service', bn: 'যাত্রী নেওয়া হবে না', hi: 'यात्री सेवा में नहीं' };
function wrap(l, q, day, d) {
  const E = Array.from(q.I).filter((i) => i >= 0), end = l.st[E[E.length - 1]], beg = l.st[E[0]], X = l.dest && q.to >= 0 ? l.dest[q.to] : null, far = X ? { n: X[0], bn: X[1], hi: X[2] } : null, here = (s) => ({ n: s.n, bn: s.bn, hi: s.hi });
  return { id: `${l.id}/${d}/${q.k}@${day}`, line: l.id, kind: l.kind, dir: d, day, no: q.no || '', dest: q.empty ? EMPTY : d === 0 && far && l.leads.size ? far : here(end), from: d === 1 && far && l.leads.size ? far : here(beg), empty: !!q.empty, rake: q.rake || 0, t0: day * DAY + q.t0, t1: day * DAY + q.t1, q };
}
function dayOf(l, day) {
  const key = l.id + '@' + day; let w = days.get(key); if (w) return w; if (days.size > 60) for (const k of days.keys()) { days.delete(k); if (days.size < 40) break; }
  const p = plan(l, kindOf(day)); w = { day, p, W: p.dirs.map((Q, d) => Q.map((q) => wrap(l, q, day, d))) }; days.set(key, w); return w;
}

export function trips(id, t0, t1 = t0) { const l = L.get(id), o = []; if (!l) return o; const a = Math.floor(t0 / DAY); for (let d = a - 1; d <= Math.floor(t1 / DAY); d++) for (const W of dayOf(l, d).W) for (const w of W) if (w.t1 >= t0 && w.t0 <= t1) o.push(w); return o; }

// ---- where a train is
const R = { d: 0, v: 0, a: 0 }, P = { x: 0, y: 0, z: 0 }, Q = { x: 0, y: 0, z: 0 };
export function spot(w, s, out) {
  const G = w.q.segs; let k = G.length - 1; while (k > 0 && G[k][0] > s) k--; const t = G[k][1], u = s - G[k][2]; t.at(u, P); t.at(u + 0.6, Q); const l = Math.hypot(Q.x - P.x, Q.z - P.z) || 1; out.yaw = Math.atan2((Q.x - P.x) / l, (Q.z - P.z) / l); out.pitch = Math.atan2(Q.y - P.y, 0.6); out.x = P.x; out.y = P.y; out.z = P.z; return out;
}
export function pos(w, t, out = {}) {
  const q = w.q, l = L.get(w.line), u = t - w.day * DAY; if (u < q.t0 || u > q.t1) return null; let i = 0, b = q.A.length - 1; while (i < b) { const m = (i + b + 1) >> 1; if (q.A[m] <= u) i = m; else b = m - 1; }
  const n = q.A.length - 1, I = q.I[i]; let s = q.S[i]; out.v = 0; out.a = 0; out.door = 0; out.side = ''; out.stop = I; out.next = -1; for (let k = i + 1; k <= n; k++) if (q.I[k] >= 0) { out.next = q.I[k]; break; }
  if (u <= q.D[i] || i === n) { out.state = I === HOLD ? 'hold' : I === YARD ? 'yard' : 'dwell'; out.left = q.D[i] - u; if (I >= 0) { out.side = sideAt(l, w, i); const g = MOVE[l.kind].door; out.door = g ? Math.min(smooth(1.5, 1.5 + g * 0.55, u - q.A[i]), smooth(0.6, 0.6 + g * 0.55, q.D[i] - u)) : 1; } }
  else { const T1 = q.A[i + 1] - q.D[i], D = q.S[i + 1] - s; runAt(D, T1, u - q.D[i], MOVE[l.kind].a, MOVE[l.kind].b, R); s += R.d; out.v = R.v; out.a = R.a; out.state = 'run'; out.stop = -1; out.left = q.A[i + 1] - u; }
  out.s = s; return spot(w, s, out);
}
// the side of travel the platform is on at halt i of a trip
function sideAt(l, w, i) {
  const q = w.q, k = q.I[i], n = q.A.length - 1; if (l.kind === 'rail') { if (i === 0 && q.side0) return q.side0; if (i === n && q.side1) return q.side1; const f = l.st[k].pf; return (f && f[w.dir] && f[w.dir].side) || 'L'; }
  const wrong = (k === q.I[0] && q.p0 === 0 && k === l.order[w.dir][0]) || (k === l.order[w.dir][l.order[w.dir].length - 1] && q.p1 === 1), isl = !!l.st[k].isl; return isl !== wrong ? 'R' : 'L';
}
export function platform(w, i) { const q = w.q, l = L.get(w.line), k = q.I[i]; if (l.kind === 'rail') { if (k === 0 && w.dir === 0 && q.p0) return q.p0; if (k === 0 && w.dir === 1 && q.p1) return q.p1; const f = l.st[k].pf; return (f && f[w.dir] && f[w.dir].r) || ''; } return String(w.dir + 1); }

const stopOf = (l, s) => (typeof s === 'number' ? s : l.st.findIndex((q) => q.n === s));
export function next(id, stop, dir, t, n = 3) {
  const l = L.get(id), o = []; if (!l) return o; const i = stopOf(l, stop); if (i < 0) return o; const a = Math.floor(t / DAY);
  for (let d = a - 1; d <= a + 7 && o.length < n; d++) { const D = dayOf(l, d), b = D.p.tab[dir][i]; if (!b.t.length) continue; for (let k = lower(b.t, t - d * DAY); k < b.t.length && o.length < n; k++) { const [dep, q, h] = b.o[k], w = D.W[dir][q.k]; o.push({ trip: w, arr: d * DAY + q.A[h], dep: d * DAY + dep, dest: w.dest, no: w.no, pf: platform(w, h), side: sideAt(l, w, h), last: h === q.A.length - 1 }); } }
  return o.sort((x, y) => x.dep - y.dep);
}
export function fare(id, a, b) { const l = L.get(id); if (!l) return 0; a = stopOf(l, a); b = stopOf(l, b); if (a < 0 || b < 0 || a === b) return 0; if (l.kind === 'rail') return slab(Math.abs(l.st[a].km - l.st[b].km), T.fares.rail); const d = l.s[0][a] !== null && l.s[0][b] !== null ? 0 : 1; return slab((Math.abs(l.s[d][a] - l.s[d][b]) / 1000) * (id === 'green' ? 0.94 : 1), // the railway's own kilometres are a little shorter there
    T.fares.metro[id === 'blue' ? 'blue' : 'other']); }
export function crowd(id, dir, t) { const l = L.get(id), k = kindOf(Math.floor(t / DAY)), C = T && T.crowd[k === 'weekday' || k === 'saturday' ? k : k === 'puja_day' ? 'saturday' : 'sunday']; if (!l || !C || l.kind !== 'rail') return 0; const h = (((t / 3600) % 24) + 24) % 24, i = Math.floor(h), f = h - i; return Math.min(1, (C[dir][i] * (1 - f) + C[dir][(i + 1) % 24] * f) * (l.crowd || 1)); }
// trains with any part within r metres of a place now
const N = {}; export function active(t, p, r = 1500, kind) { const o = []; for (const l of L.values()) if (!kind || l.kind === kind) for (const w of trips(l.id, t)) if (pos(w, t, N) && Math.hypot(N.x - p[0], N.z - p[1]) < r + l.len / 2) o.push(w); return o; }
