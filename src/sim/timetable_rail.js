// One service day of the local trains: when they leave and reach Sealdah and Howrah, at which platform each one stands, which arriving train
// goes out again as which, and which ones run empty to or from the car shed. Trains per hour, first and last trains and the exact times of the
// thin lines are the real ones (research/rail.json); the minutes inside an hour are ours. Times are seconds from midnight of the service day
// (24:58 is two minutes to one the next morning). A trip is a list of halts, as in timetable_metro.js: S metres, A arrival, D departure, I stop. Owner: routes.
import { ramp, runTime, runWhen, MOVE, HOLD, YARD, sec, rnd, seedOf } from './timetable_math.js';

const K = ramp(MOVE.rail.a, MOVE.rail.b), VMAX = 26, GAP = 150;             // seconds between two trains on one line
const TURN = 480, LONG = 1500, CLEAR = 105, ALIGHT = 150;                   // shortest stand at the buffers; longest before a train goes to the shed; platform free again; time to empty
const EDGE = 1200;                                                          // metres beyond the last stop at which a train leaves the map
const BIG = /^(Bidhannagar Road|Dum Dum Junction|Dum Dum Cantonment|Park Circus|Ballygunge Junction|Jadavpur|Sonarpur Junction|Santragachi Junction|Bally|BBD Bagh)$/;
// Minutes from the terminus on the stretch several lines share: equal for all of them, so that trains there keep their distance
const SHARED = { north: [0, 6.5, 10.5], bangaon: [0, 6.5, 10.5], dankuni: [0, 6.5, 10.5], south: [0, 3.2, 8], budge: [0, 3.2, 8] };
const SHED = { 'sealdah-north': 2300, 'sealdah-south': 2100, 'howrah-main': 2700, 'howrah-ser': 2500 };       // metres from the buffers to the way into the car shed
const WANT = { 31812: '4' };                                                // the train Arko comes in on stands at platform 4
const late = (t) => (t < 3 * 3600 ? t + 86400 : t), at = (s) => late(sec(s)), byT = (a, b) => a.t - b.t;

// ---- seconds between the stops of one direction. Booked minutes count; a hop too short for them takes time from the longer ones.
export function railProfile(L, d) {
  if (L.prof && L.prof[d]) return L.prof[d]; const order = L.order[d], s = order.map((i) => L.s[d][i]), n = order.length, sh = SHARED[L.id] || [], M = L.st.map((q, i) => (sh[i] !== undefined ? sh[i] : q.min)), stay = order.map((i) => (BIG.test(L.st[i].n) ? 45 : 30));
  const run = [0], least = [0], free = [false]; let over = 0, slack = 0;
  for (let i = 1; i < n; i++) { const a = order[i - 1], b = order[i], far = Math.max(a, b), m = runTime(s[i] - s[i - 1], VMAX, K), r = Math.abs(M[b] - M[a]) * 60 - (BIG.test(L.st[far].n) ? 45 : 30); least.push(m); free.push(far >= sh.length); if (r < m) over += m - r; run.push(Math.max(r, m)); if (free[i]) slack += run[i] - m; }
  const f = slack > 0 ? Math.min(1, over / slack) : 0, arr = [0], dep = [0]; for (let i = 1; i < n; i++) { const r = free[i] ? run[i] - (run[i] - least[i]) * f : run[i]; arr.push(Math.round(dep[i - 1] + r)); dep.push(arr[i] + stay[i]); }
  const p = { order, s, arr, dep }; (L.prof = L.prof || [])[d] = p; return p;
}

// ---- the trains of one line and direction: { L, d, t, fix, no?, to? }. t is the departure from the terminus (d 0) or the arrival there (d 1).
function trains(L, d, type, night) {
  const v = L.svc, sunday = type === 'sunday', o = [], seed = seedOf(L.id) + d * 77;
  if (v.t) { const skip = sunday && v.notSunday ? v.notSunday[d] : []; for (const q of v.t[d]) if (!skip.includes(q)) o.push({ L, d, t: at(q), fix: true }); }
  else {
    const C = v[type][d], [a, b] = v.edge[d], t0 = at(a), t1 = at(b); for (let h = 3; h < 27; h++) { const n = C[h % 24], from = Math.max(h * 3600, t0), to = Math.min(h * 3600 + 3600, t1 + 1); for (let k = 0; k < n; k++) o.push({ L, d, t: from + (to - from) * ((k + 0.5 + (rnd(seed, h, k) - 0.5) * 0.5) / n) }); }
    o.sort(byT); o[0].t = at(a); o[0].fix = true; o[o.length - 1].t = at(b); o[o.length - 1].fix = true;
    if (d === 1) for (const [no, from, t] of v.pins || []) { const T = at(t); let q = null; for (const e of o) if (!e.fix && (!q || Math.abs(e.t - T) < Math.abs(q.t - T))) q = e; q.t = T; q.fix = true; q.no = no; q.to = L.dest.findIndex((x) => x[0] === from); }
  }
  if (night && v.night) for (const q of v.night[d]) o.push({ L, d, t: sec(q), fix: true });
  return o.sort(byT);
}

// Where each train goes (or comes from) beyond the map, in the real shares, and its number: odd away from Kolkata, even towards it
function name(L, d, Q) {
  const D = L.dest, sum = D.reduce((a, q) => a + q[3], 0), got = D.map(() => 0), used = new Map(), taken = new Set(Q.filter((q) => q.no).map((q) => q.no)); let n = 0;
  for (const q of Q) if (q.to >= 0) got[q.to]++;
  for (const q of Q) {
    n++; if (!(q.to >= 0)) { let b = 0, w = -1e9; for (let i = 0; i < D.length; i++) { const lack = (D[i][3] / sum) * n - got[i]; if (lack > w) { w = lack; b = i; } } q.to = b; got[b]++; }
    if (!q.no) { const pre = D[q.to][4]; let k = used.get(pre) || (d ? 12 : 11), no; do { no = pre + String(k).padStart(2, '0'); k += 2; } while (taken.has(no)); used.set(pre, k > 99 ? (d ? 2 : 1) : k); q.no = no; }
  }
}

// Seconds a train needs from the platform until its tail is past the points (out), and from its nose reaching the points until it stands (in)
function throat(L, p) {
  const w = L.leads.get(p); if (w.t) return w.t; const f = (d) => { const P = railProfile(L, d), n = P.order.length, i = d ? n - 1 : 1, m = P.s[i] - P.s[i - 1], T = P.arr[i] - P.dep[i - 1], q = d ? w.in.s - w.in.j : w.out.j - w.out.s, u = Math.min(m, q + L.len / 2 + 25); return Math.round(d ? T - runWhen(m, T, m - u, MOVE.rail.a, MOVE.rail.b) : runWhen(m, T, u, MOVE.rail.a, MOVE.rail.b)); };
  return (w.t = { out: f(0) + 6, in: Math.max(f(1), Math.round(runTime(Math.max(950, w.in.s - w.in.j + 330), 13, K))) + 6 });
}

// Pushes trains apart until every two have their distance; those with a real time stay where they are
function space(Q, gap) {
  Q.sort(byT); for (let r = 0; r < 400; r++) { let bad = false; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], g = gap + 16 - (b.t - a.t); if (g <= 0 || (a.fix && b.fix)) continue; bad = true; if (a.fix) b.t += g; else if (b.fix) a.t -= g; else { a.t -= g / 2; b.t += g / 2; } } if (!bad) break; }
  for (const q of Q) if (!q.fix) q.t = Math.round(q.t / 15) * 15; return Q.sort(byT);
}

// ---- a terminus: every train that stands there is one visit { in, out, t0 .. t1, p }
function yard(Y, outs, ins) {
  const sets = []; for (const L of Y.lines) { const g = sets.find((q) => q.use.some((p) => L.use.includes(p))); if (g) g.lines.push(L); else sets.push({ lines: [L], use: L.use }); }
  const V = [], cross = new Set(Y.x.map(([i, o]) => i + '>' + o)), away = outs.map((q) => q.t);
  for (const g of sets) { // first come, first out again
    const A = ins.filter((q) => g.lines.includes(q.L)), D = outs.filter((q) => g.lines.includes(q.L)); let i = 0;
    for (const o of D) { while (i + 1 < A.length && o.t - A[i].t > LONG && o.t - A[i + 1].t >= TURN) V.push({ in: A[i++], out: null, g }); V.push(i < A.length && o.t - A[i].t >= TURN ? { in: A[i++], out: o, g } : { in: null, out: o, g }); } while (i < A.length) V.push({ in: A[i++], out: null, g });
  }
  for (const v of V) { v.t0 = v.in ? v.in.t : v.out.t - TURN - 60; v.L = (v.in || v.out).L; } V.sort((a, b) => a.t0 - b.t0);
  // the next moment from t on at which an empty train may slip out between the others
  const slot = (t) => { for (let k = 0; k < 90; k++) { const hit = away.find((q) => Math.abs(q - t) < GAP); if (hit === undefined) return t; t = hit + GAP; } return t; };
  const free = new Map(), gone = [], kept = []; let last = -1e9; for (const v of V) if (v.in && WANT[v.in.no]) kept.push({ p: WANT[v.in.no], a: v.t0 - CLEAR - 15, v });
  for (const v of V) {
    const want = v.in && WANT[v.in.no], use = want ? [want] : (v.L.use || v.g.use), t = Math.max(v.t0, last + GAP); let best = null;
    for (let w = 0; w <= 900 && !best; w += 15) { if (w && v.in && v.in.fix && want) break; const t0 = t + w; if (v.out && v.out.t - t0 < TURN - 120 && w) break;
      for (const p of use) { if ((free.get(p) || -1e9) + CLEAR > t0) continue; if (kept.some((q) => q.v !== v && q.p === p && t0 <= q.v.t0 && (v.out ? v.out.t : t0 + 420) + CLEAR > q.a)) continue;
        const c = throat(v.L, p).in; if (gone.some((q) => q.t < t0 - 6 && (q.p === p ? t0 - c < q.t + q.c - 100 : cross.has(p + '>' + q.p) && t0 - c < q.t + q.c))) continue; best = { p, t0 }; break; } }
    if (!best) { v.lost = true; if (!v.in) { v.out.lost = true; continue; } let p = use[0], m = 1e12; for (const q of use) { const f = free.get(q) || -1e9; if (f < m) { m = f; p = q; } } best = { p, t0: Math.max(t, m + CLEAR) }; }
    v.p = best.p; v.t0 = last = best.t0; if (v.out && v.out.t - v.t0 < TURN - 180) { v.out.cut = true; v.split = v.out; v.out = null; }
    if (v.out) v.t1 = v.out.t; else { v.t1 = slot(v.t0 + 300); away.push(v.t1); } free.set(v.p, v.t1); gone.push({ p: v.p, t: v.t1, c: throat(v.L, v.p).out });
  }
  return V;
}

// ---- lists of halts
function build(L, d) { const q = { L, d, S: [], A: [], D: [], I: [], segs: [[-1e9, L.T[d], 0]], halt(s, a, b, i) { this.S.push(s); this.A.push(a); this.D.push(b); this.I.push(i); } }; return q; }
function close(q, x) { q.S = Float64Array.from(q.S); q.A = Float64Array.from(q.A); q.D = Float64Array.from(q.D); q.I = Int16Array.from(q.I); q.t0 = q.A[0]; q.t1 = q.D[q.D.length - 1]; delete q.halt; return Object.assign(q, { empty: false, no: '', to: -1, p0: null, p1: null, side0: '', side1: '', rake: 0 }, x); }
const lead = (L, p) => L.leads.get(p);
// how long an empty train takes to the shed: no faster than the trains in front of it and behind it
const crawl = (P, i, m) => Math.round(Math.max(runTime(m, 12.5, K), ((P.arr[i + 1] - P.dep[i]) * m) / (P.s[i + 1] - P.s[i])));

// from the platform out of the city; to = metres along the line where an empty train turns into the shed
function goes(v, o, from, H, shed) {
  const L = v.L2 || v.L, q = build(L, 0), w = lead(L, v.p).out, P = railProfile(L, 0), n = P.order.length; q.segs = [[-1e9, w.tr, w.j - w.tr.len], [w.j, L.T[0], 0]]; q.halt(w.s, from, v.t1, 0);
  if (!o) { const e = w.s + shed, r = crawl(P, 0, shed); q.halt(e, v.t1 + r, v.t1 + r + 4, YARD); return close(q, { dep: v.t1, arr: v.t1, empty: true, p0: v.p, side0: w.side, rake: v.rake }); }
  for (let i = 1; i < n; i++) q.halt(P.s[i], o.t + P.arr[i], o.t + P.dep[i], P.order[i]); const e = P.s[n - 1] + EDGE + 600, r = Math.round(runTime(EDGE + 600, 22, K)); q.halt(e, o.t + P.dep[n - 1] + r, o.t + P.dep[n - 1] + r + 4, YARD); return close(q, { dep: o.t, arr: o.t + P.arr[n - 1], no: o.no, to: o.to, p0: v.p, side0: w.side, rake: v.rake });
}
// into the city, sometimes with a wait at the signal outside
function comes(v, o, H, shed, wait) {
  const L = v.L1 || v.L, q = build(L, 1), w = lead(L, v.p).in, P = railProfile(L, 1), n = P.order.length, t = v.t0; q.segs = [[-1e9, L.T[1], 0], [w.j, w.tr, w.j]];
  if (!o) { const r = crawl(P, n - 2, shed); q.halt(w.s - shed, t - r - 4, t - r, YARD); q.halt(w.s, t, t + H, 0); return close(q, { dep: t - r, arr: t, empty: true, p1: v.p, side1: w.side, rake: v.rake }); }
  const z = P.arr[n - 1], b = t - z - wait; { const r = Math.round(runTime(EDGE + 600, 22, K)); q.halt(P.s[0] - EDGE - 600, b - 30 - r - 4, b - 30 - r, YARD); q.halt(P.s[0], b - 30, b, P.order[0]); }
  for (let i = 1; i < n - 1; i++) q.halt(P.s[i], b + P.arr[i], b + P.dep[i], P.order[i]);
  if (wait) { const s = w.s - Math.max(950, w.s - w.j + 330), a = P.s[n - 2], left = Math.round(runTime(w.s - s, 13, K)), A = Math.max(b + P.dep[n - 2] + Math.round(runTime(s - a, 22, K)), t - left - wait); if (s > a + 700 && t - left - A >= 25) q.halt(s, A, t - left, HOLD); }
  q.halt(w.s, t, t + H, 0); return close(q, { dep: b, arr: t, no: o.no, to: o.to, p1: v.p, side1: w.side, rake: v.rake });
}

// ---- the whole network for one kind of day: Map line id -> [trips out of the city, trips into it], each in order of time
export function railDay(net, kind) {
  const type = kind === 'sunday' || kind === 'holiday' || kind === 'dashami' ? 'sunday' : 'weekday', night = kind === 'puja_night', R = new Map(), log = { cut: 0, lost: 0, visits: 0, empties: 0 }; for (const L of net.lines) R.set(L.id, [[], []]);
  for (const Y of net.yards) {
    const outs = [], ins = []; for (const L of Y.lines) { const o = trains(L, 0, type, night), i = trains(L, 1, type, night); name(L, 0, o); name(L, 1, i); outs.push(...o); ins.push(...i); } space(outs, GAP); space(ins, GAP);
    let V = yard(Y, outs, ins); const shed = SHED[Y.id], miss = V.filter((v) => v.split || (v.lost && !v.in)); log.lost += miss.length; log.visits += V.length; V = V.filter((v) => v.p);
    V.forEach((v, i) => { v.rake = 1 + (seedOf(Y.id) & 1023) * 1000 + i; }); let prev = -1e9, held = 0;
    for (const v of V) {
      const H = Math.min(ALIGHT, Math.round((v.t1 - v.t0) / 2)), h = (v.t0 / 3600) % 24, rush = h > 7.5 && h < 11.5 ? 1 : h > 16.5 && h < 21 ? 0.7 : 0.35, gap = v.t0 - prev, room = Math.min(gap - GAP - 12 + held, gap - 125), wait = v.in && !WANT[v.in.no] ? Math.max(0, Math.min(room, Math.round(rnd(v.rake, 5) * 190 * rush))) : 0; prev = v.t0; held = wait >= 30 ? wait : 0;
      v.L1 = v.in ? v.in.L : v.L; v.L2 = v.out ? v.out.L : v.L; const a = comes(v, v.in, H, shed, held), b = goes(v, v.out, v.t0 + H, H, shed); a.turn = b; b.turn = a; R.get(v.L1.id)[1].push(a); R.get(v.L2.id)[0].push(b); if (a.empty) log.empties++; if (b.empty) log.empties++;
    }
  }
  for (const L of net.lines) if (!L.leads.size) loose(L, R.get(L.id), type);
  for (const [, D] of R) for (const l of D) { l.sort((a, b) => a.dep - b.dep); l.forEach((q, k) => (q.k = k)); } R.log = log; return R;
}

// The Circular Railway: no yard, few trains, most of it one single track. Two trains can only pass where there are two tracks at a stop (L.pass), so a train
// waits there until the one coming the other way has left the stretch ahead. The printed times are for the half between Dum Dum and BBD Bagh; a train goes on
// to Majerhat (or comes from there) when that stretch is free, and otherwise turns round at BBD Bagh.
function loose(L, out, type) {
  const P = [railProfile(L, 0), railProfile(L, 1)], n = L.st.length, mid = L.st.findIndex((s) => s.n === 'BBD Bagh'), all = [], done = [], nth = (d, i) => (d ? n - 1 - i : i), M = [nth(0, mid), nth(1, mid)];
  for (const d of [0, 1]) { const Q = trains(L, d, type, false); name(L, d, Q); for (const q of Q) all.push({ d, t: q.t, no: q.no, to: q.to, A: [], D: [], from: d ? M[1] : 0, end: d ? n - 1 : M[0] }); }
  // drives q from its k-th stop to its e-th, leaving no earlier than t; gives up (false) when that means standing longer than `most`
  const drive = (q, k, e, t, most) => {
    const p = P[q.d], A = [], D = []; let late = 0; while (k < e) {
      let m = k + 1; while (m < e && !L.pass[p.order[m]]) m++; const a = Math.min(p.order[k], p.order[m]), b = Math.max(p.order[k], p.order[m]), T = p.arr[m] - p.dep[k], one = L.single.slice(a, b).some(Boolean), t0 = t; let go = t;
      for (let g = 0; g < 30; g++) { const hit = done.find((o) => { if (o === q) return false; const f = o.D[nth(o.d, o.d ? b : a)], till = o.A[nth(o.d, o.d ? a : b)]; if (f === undefined || till === undefined) return false; return o.d === q.d ? Math.abs(f - go) < 300 || (f < go && go + T < o.D[m] + 75) : one && go < till + 50 && go + T + 50 > f; }); if (!hit) break; go = hit.d === q.d ? Math.max(hit.D[k] + 300, hit.D[m] + 80 - T) : hit.A[nth(hit.d, hit.d ? a : b)] + 50; }
      late += go - t0; if (late > most) return false; D[k] = go; for (let j = k + 1; j <= m; j++) { A[j] = go + p.arr[j] - p.dep[k]; D[j] = go + p.dep[j] - p.dep[k]; } k = m; t = D[k];
    }
    for (const j in A) q.A[j] = A[j]; for (const j in D) if (j < e || q.D[j] === undefined) q.D[j] = D[j]; return true;
  };
  const p1 = P[1], half = p1.arr[M[1]] - p1.dep[0], wall = L.st.findIndex((s) => s.n === 'Bagbazar'); all.sort((a, b) => a.t + (a.d ? 0 : P[0].arr[wall]) - b.t - (b.d ? 0 : P[0].arr[wall]));
  for (const q of all) { drive(q, q.from, q.end, q.t, 1e9); q.A[q.from] = q.D[q.from] - 300; q.D[q.end] = q.A[q.end] + 300; done.push(q); }
  all.sort((a, b) => (a.d ? a.D[M[1]] - half : a.A[M[0]]) - (b.d ? b.D[M[1]] - half : b.A[M[0]]));
  for (const q of all) if (q.d === 0) { if (drive(q, M[0], n - 1, q.A[M[0]] + 45, 200)) { q.end = n - 1; q.D[n - 1] = q.A[n - 1] + 300; } } else { const t = q.D[M[1]] - 45 - half, was = q.D[M[1]]; if (t > 6 * 3600 && drive(q, 0, M[1], t, 0)) { q.from = 0; q.A[0] = t - 300; q.D[M[1]] = was; } }
  for (const q of all) { const p = P[q.d], w = build(L, q.d); for (let j = q.from; j <= q.end; j++) w.halt(p.s[j], q.A[j], q.D[j], p.order[j]); out[q.d].push(close(w, { dep: q.D[q.from], arr: q.A[q.end], no: q.no, to: q.to, rake: 900000 + out[0].length + out[1].length })); }
}
