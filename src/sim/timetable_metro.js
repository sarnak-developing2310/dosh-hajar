// One service day of a metro line: when trains leave both ends, which platform each uses there, which arriving train becomes which departing train,
// and where trains go that are not needed. Times are seconds from midnight of the service day (26:30 is half past two the next morning). Owner: routes.
//
// A plan of a trip (called a sheet here) is a list of halts: S metres along the path, A arrival, D departure, I stop index (or HOLD, LIGHT, YARD).
import { ramp, runTime, MOVE, YARD, sec, rnd } from './timetable_math.js';

const K = ramp(MOVE.metro.a, MOVE.metro.b), DWELL = 36, BUSY = 46, BUSY_STOPS = /^(Esplanade|Howrah|Sealdah|Dum Dum|Noapara|Kalighat|Rabindra Sadan|Maidan|Park Street|Central|Mahatma Gandhi Road|Mahanayak Uttam Kumar|Salt Lake Sector V|Majerhat)$/;
const TURN = 170, ALIGHT = 45, CLEAR = 80, CROSS = 95, GAP = 95; // seconds: shortest turn round, time to empty a train, platform free again, crossover free again, between two arrivals
// How each line is worked. master: the end (0 or 1) whose departures follow the published headways; the other end sends each train back `lay` seconds after it came in.
// store: where trains wait when they are not needed: 'tail' = in the tunnel beyond the platforms, a station name = the depot near that station, null = they stay at the platform.
// stand: longest wait at a platform before a train is put away.
const WORK = {
  blue: { master: 1, lay: 240, stand: 640, store: ['Noapara', 'tail'] }, green: { master: 0, lay: 230, stand: 640, store: ['tail', 'Central Park'] }, yellow: { master: 1, lay: 300, stand: 1100, store: [null, 'tail'] },
  purple: { stand: 5000, store: [null, null] }, orange: { stand: 5000, store: [null, null] },
};
const RUSH = { weekday: [[9, 11], [17, 20]], saturday: [[9, 11], [17, 20]], sunday: [[17, 20]], holiday: [[17, 20]], puja_day: [[9, 11], [16, 21]], puja_night: [[17, 25]], dashami: [[17, 21]] };

// n departure times between first and last, closer together in the rush
export function spread(first, last, n, [hr, ho], type) {
  const R = RUSH[type] || [], H = (t) => { const h = t / 3600; let k = 0; for (const [a, b] of R) k = Math.max(k, Math.min(1, Math.max(0, Math.min((h - a) / 0.6 + 0.5, (b - h) / 0.6 + 0.5)))); const early = h < 7.5 && type !== 'puja_night' ? 1.12 : h > 21 && type !== 'puja_night' ? 1.12 : 1; return (ho + (hr - ho) * k) * early; };
  const N = [0], step = 60; for (let t = first; t < last - 1; t += step) N.push(N[N.length - 1] + Math.min(step, last - t) / H(t)); const f = (n - 1) / N[N.length - 1], o = []; let i = 0;
  for (let k = 0; k < n; k++) { const w = k / f; while (i < N.length - 2 && N[i + 1] < w) i++; const t = first + (i + (w - N[i]) / (N[i + 1] - N[i] || 1)) * step; o.push(Math.round(Math.min(last, t) / 15) * 15); } return o;
}

// seconds after leaving the first stop at which each stop is reached and left, so that the whole way takes L.min minutes
export function profile(L, d) {
  if (L.prof && L.prof[d]) return L.prof[d]; const order = L.order[d], s = order.map((i) => L.s[d][i]), stay = order.map((i) => (BUSY_STOPS.test(L.st[i].n) ? BUSY : DWELL)), n = order.length;
  const total = (v) => { let t = 0; for (let i = 1; i < n; i++) t += runTime(s[i] - s[i - 1], v, K) + (i < n - 1 ? stay[i] : 0); return t; }; let lo = 4, hi = 30; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (total(m) > L.min * 60) lo = m; else hi = m; }
  const arr = [0], dep = [0]; for (let i = 1; i < n; i++) { arr.push(Math.round(dep[i - 1] + runTime(s[i] - s[i - 1], hi, K))); dep.push(arr[i] + stay[i]); } arr[n - 1] = L.min * 60; const p = { order, s, arr, dep, v: hi }; (L.prof = L.prof || [])[d] = p; return p;
}

export function metroDay(L, type) {
  const svc = L.svc[type]; if (!svc) return null; const W = WORK[L.id] || WORK.orange, run = L.min * 60, P = [profile(L, 0), profile(L, 1)];
  // ---- departures at both ends
  const list = svc.d.map(([a, b, n]) => ({ first: sec(a), last: sec(b), n })), times = [null, null];
  if (W.master === undefined) for (const d of [0, 1]) times[d] = spread(list[d].first, list[d].last, list[d].n, svc.h, type);
  else {
    const m = W.master === 0 ? 0 : 1, f = 1 - m, M = (times[m] = spread(list[m].first, list[m].last, list[m].n, svc.h, type)), F = list[f]; const back = M.map((t) => t + run + W.lay).filter((t) => t <= F.last + 200); if (back.length) back[back.length - 1] = F.last - back[back.length - 1] < 1500 ? F.last : back[back.length - 1]; // the last train leaves when the notice says
    const need = Math.max(0, F.n - back.length), out = []; const gap = (back[0] - F.first) / Math.max(1, need); for (let k = 0; k < need; k++) out.push(Math.round((F.first + gap * k) / 15) * 15); times[f] = out.concat(back.slice(Math.max(0, back.length + need - F.n))); times[f][0] = F.first;
  }
  const trips = times.map((T, d) => T.map((t) => ({ d, dep: t, arr: t + run, empty: false }))), extra = [];
  for (const k of [0, 1]) terminal(L, W, k, trips[1 - k], trips[k], extra, P);
  const out = [[], []]; for (const q of [...trips[0], ...trips[1], ...extra]) out[q.d].push(q); for (const l of out) { l.sort((a, b) => a.dep - b.dep); l.forEach((q, i) => (q.k = i)); }
  for (const l of out) for (const q of l) sheet(L, q, P[q.d]); return out;
}

// ---- one end of the line (k = 0 first station, 1 last). `ins` arrive here, `outs` leave from here, both in order of time.
// Platform 0 is the track trains come in on: a train that leaves from it crosses over to the other line. Platform 1 is the track trains leave on: a train that comes in there crosses over first.
function terminal(L, W, k, ins, outs, extra, P) {
  const store = W.store[k], tail = store === 'tail' && L.tail[k] > 0 ? L.tail[k] : 0, depot = store && store !== 'tail' ? L.st.findIndex((s) => s.n === store) : -1, din = 1 - k, dout = k; // trains arrive by direction din
  const free = [-1e9, -1e9], over = []; let last = -1e9, used = 1, i = 0, j = 0;
  const land = (t, p) => { t = Math.max(t, free[p], last + GAP); for (let r = 0; r < 6; r++) { let hit = false; for (let q = Math.max(0, over.length - 6); q < over.length; q++) if (t > over[q] - 8 && t < over[q] + CROSS) { t = over[q] + CROSS; hit = true; } if (!hit) break; } return t; };
  const pick = (t, only) => { const a = only === 1 ? Infinity : land(t, 0), b = only === 0 ? Infinity : land(t, 1); return a < b || (a === b && used === 1) ? [0, a] : [1, b]; };
  const depotRun = (d) => { const p = P[d], q = p.order.indexOf(depot), n = p.order.length - 1; return d === dout ? { s: p.s[q] + 60, T: p.arr[q] } : { s: p.s[q] - 60, T: p.arr[n] - p.dep[q] }; };
  const leave = (o, p) => { free[p] = o + CLEAR; if (p === 0) { over.push(o); over.sort((x, y) => x - y); } };
  for (;;) {
    while (j < outs.length && outs[j].from !== undefined) j++; const tp = j < outs.length ? outs[j].dep - TURN - 10 : Infinity, ta = i < ins.length ? ins[i].arr : Infinity; if (tp === Infinity && ta === Infinity) break;
    if (tp < ta) { // no train will be here in time for this departure: one comes out of store
      const o = outs[j++]; if (tail) { const t = Math.min(o.dep - 60, Math.max(tp, free[1])); o.from = null; o.start = { p: 1, t, yard: tail }; leave(o.dep, 1); used = 1; }
      else if (depot >= 0) { const [p, t] = pick(tp), r = depotRun(din); const e = { d: din, dep: t - r.T, arr: t, empty: true, s0: r.s, from: null, to: o, end: { p, t, t1: t + ALIGHT } }; extra.push(e); o.from = e; o.start = { p, t: t + ALIGHT }; last = t; used = p; leave(o.dep, p); }
      else { const p = free[0] <= free[1] ? (free[1] <= tp && used === 0 ? 1 : 0) : 1, t = Math.max(free[p], Math.min(tp, o.dep - 480)); o.from = null; o.start = { p, t }; used = p; leave(o.dep, p); } continue;
    }
    const a = ins[i++]; let q = j; while (q < outs.length && (outs[q].from !== undefined || outs[q].dep < a.arr + TURN)) q++; const o = outs[q]; let away = !o; if (o && o.dep - a.arr > W.stand && (i < ins.length ? ins[i].arr + TURN + 10 <= o.dep : false)) away = true;
    if (!away) { const [p, t] = pick(a.arr); if (o.dep - t >= TURN - 75) { a.arr = t; a.end = { p, t, t1: t + ALIGHT }; a.to = o; o.from = a; o.start = { p, t: t + ALIGHT }; last = t; used = p; leave(o.dep, p); continue; } } // it turns round here
    if (tail) { const t = land(a.arr, 0), x = t + 70; a.arr = t; a.end = { p: 0, t, t1: x, yard: tail }; a.to = null; free[0] = x + CLEAR; last = t; used = 0; }
    else if (depot >= 0) { const [p, t] = pick(a.arr), r = depotRun(dout); const gap = (ahead) => { let x = t + 75; for (let g = 0; g < 8; g++) { const n = outs.find((v) => v.dep > x - 110 && v.dep < x + ahead); if (!n) return x; x = n.dep + 112; } return ahead > 110 ? null : x; }, x = gap(215) ?? gap(110); a.arr = t; const e = { d: dout, dep: x, arr: x + r.T, empty: true, s1: r.s, from: a, to: null, start: { p, t: t + ALIGHT } }; a.to = e; a.end = { p, t, t1: t + ALIGHT }; extra.push(e); last = t; used = p; leave(x, p); }
    else { const [p, t] = pick(a.arr); a.arr = t; a.to = null; a.end = { p, t, t1: t + 420 }; last = t; used = p; free[p] = t + 440; }
  }
}

// ---- turn a planned trip into its list of halts
function sheet(L, q, P) {
  const d = q.d, n = P.order.length - 1, k0 = d, k1 = 1 - d, S = [], A = [], D = [], I = [], T = L.T[d], segs = [[-1e9, T, 0]], halt = (s, a, b, i) => { S.push(s); A.push(a); D.push(b); I.push(i); };
  const t0 = L.term[k0], t1 = L.term[k1];
  if (q.s0 !== undefined) { halt(q.s0, q.dep - 4, q.dep, YARD); } else {
    let s = P.s[0]; if (q.start.p === 0) { s = t0.out.s; segs[0] = [-1e9, t0.out.tr, t0.out.j - t0.out.tr.len]; segs.push([t0.out.j, T, 0]); }
    if (q.start.yard) { const y = q.start.yard, r = Math.round(runTime(y, 8.5, K)); halt(s - y, q.start.t - r - 4, q.start.t - r, YARD); } halt(s, q.start.t, q.dep, P.order[0]);
  }
  if (!q.empty) for (let i = 1; i < n; i++) halt(P.s[i], q.dep + P.arr[i], q.dep + P.dep[i], P.order[i]);
  if (q.s1 !== undefined) halt(q.s1, q.arr, q.arr + 4, YARD); else { let s = P.s[n]; if (q.end.p === 1) { s = t1.in.s; segs.push([t1.in.j, t1.in.tr, t1.in.j]); } halt(s, q.end.t, q.end.t1, P.order[n]); if (q.end.yard) { const y = q.end.yard, r = Math.round(runTime(y, 8.5, K)); halt(s + y, q.end.t1 + r, q.end.t1 + r + 4, YARD); } }
  q.S = Float64Array.from(S); q.A = Float64Array.from(A); q.D = Float64Array.from(D); q.I = Int16Array.from(I); q.segs = segs; q.t0 = A[0]; q.t1 = D[D.length - 1]; q.p0 = q.start ? q.start.p : -1; q.p1 = q.end ? q.end.p : -1; q.rake = 0; void rnd;
}
