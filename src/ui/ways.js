// How to get there. Asks the sim's planner and timetable; if they are missing, falls back on walking directions, a simple metro ride and a taxi, marked as rough.
//   await ways.plans([x, z], [x, z], t) -> [{ id, mins, fare, dep, arr, walk, rough, legs: [{ kind, name, bn, col, from, to, dep, arr, len, fare, pts: [[x, z]..], stops, steps }] }]
//   ways.next(stop, t) -> [{ col, line, dest, at }]          ways.steps(leg) -> [{ turn, name, bn, len, p }]
export const KIND = { walk: ['walk', 'Walk'], metro: ['metro', 'Metro'], rail: ['rail', 'Local train'], tram: ['tram', 'Tram'], bus: ['bus', 'Bus'], minibus: ['bus', 'Minibus'], auto: ['auto', 'Shared auto'], ferry: ['ferry', 'Ferry'], taxi: ['taxi', 'Yellow taxi'], toto: ['auto', 'Toto'], cycle: ['walk', 'Cycle'], drive: ['taxi', 'Drive'] };
// legs he goes by himself along the streets, with turns to say; everything else is getting on and getting off
export const road = (l) => !!l && (l.kind === 'walk' || l.kind === 'cycle' || l.kind === 'drive');
const COL = { metro: '#1f55d6', rail: '#4A5074', tram: '#2F7D55', bus: '#2468B0', minibus: '#8E2F2F', auto: '#1E8E4E', ferry: '#2E7FA3', taxi: '#E2A40C', cycle: '#2F8F6B', drive: '#D2622B' }, get = (u) => import(u).catch(() => null), d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const TN = { 'turn back': 'back', 'slight left': 'slight_left', 'slight right': 'slight_right' };
const TURN = { start: 'Start on', straight: 'Straight on into', left: 'Left into', right: 'Right into', slight_left: 'Bear left into', slight_right: 'Bear right into', back: 'Turn round into', end: 'You are there' };

export class Ways {
  constructor(ui, data) { this.ui = ui; this.g = ui.g; this.d = data; }
  load() { return this.up || (this.up = Promise.all([get('../sim/planner.js'), get('../sim/timetable.js'), get('../world/roads.js')]).then(([P, T, R]) => { this.P = P; this.T = T; this.R = R; return this; })); }
  // planner and timetable may be plain functions or objects somebody already made and hung on the game
  get planner() { const g = this.g; for (const q of [g.planner, g.routes, g.sim && g.sim.planner, this.P]) if (q && typeof q.plan === 'function') return q; return null; }
  get times() { const g = this.g; for (const q of [g.timetable, g.sim && g.sim.timetable, this.T]) if (q && typeof q.next === 'function') return q; return null; }
  get roads() { const g = this.g, r = g.roads || (g.world && g.world.roads) || this.own; if (r) return r; const R = this.R && (this.R.Roads || this.R.default), I = this.d && this.d.info; if (R && I) try { this.own = new R(I, (g.data && g.data.streets) || null); } catch (e) { console.warn('roads', e); } return this.own || null; }
  line(id) { return (this.d && this.d.lines.find((l) => l.id === id || l.id === id + '' || l.name === id)) || null; }

  async plans(a, b, t, o = {}) {
    await this.load(); let L = []; const P = this.planner; if (P) try { L = (await P.plan(a, b, t, o)) || []; } catch (e) { console.warn('planner', e); } if (!L.length) L = this.simple(a, b, t); L = this.own_(a, b, t).concat(L); return L.map((p, i) => this.tidy(p, i, t, a, b)).filter((p) => p.legs.length);
  }
  tidy(p, i, t, a, b) {
    const legs = (p.legs || []).map((l) => { const kind = l.kind || 'walk', D = this.line(l.line) || {}, nm = (q) => (q == null ? '' : typeof q === 'string' ? q : q.n || q.name || ''), pt = (q) => (q && q.x != null ? [q.x, q.z] : Array.isArray(q) ? q : null); let pts = l.pts && l.pts.length ? l.pts : [pt(l.from) || a, pt(l.to) || b]; pts = pts.map((q) => (l.y3 ? q : q.length === 3 && Math.abs(q[2]) > 60 ? [q[0], q[2]] : [q[0], q[1]])); return { kind, name: l.name || D.name || (kind === 'walk' ? '' : KIND[kind] ? KIND[kind][1] : kind) + (kind === 'bus' && l.line ? ' ' + l.line : ''), bn: l.bn || '', col: l.col || D.col || COL[kind], from: nm(l.from), to: nm(l.to), dep: l.dep, arr: l.arr, len: l.len || 0, fare: l.fare || 0, pts, stops: l.stops, steps: l.steps, dest: l.dest, raw: l }; }).filter((l) => l.kind !== 'walk' || l.len > 15 || (p.legs || []).length === 1);
    const dep = p.dep ?? t, arr = p.arr ?? (legs.length ? legs[legs.length - 1].arr : t); return { id: p.id || 'p' + i, dep, arr, mins: Math.max(1, Math.round((arr - t) / 60)), fare: p.fare ?? legs.reduce((s, l) => s + l.fare, 0), walk: p.walk ?? legs.reduce((s, l) => s + (l.kind === 'walk' ? l.len : 0), 0), rough: p.rough, note: p.note, legs };
  }
  // his own wheels, if he has any: the bicycle, and the car he has hired
  own_(a, b, t) {
    const g = this.g, bk = g.bike, w = g.traffic && g.traffic.wheel, P = g.player, out = []; if (d2(a, b) < 350) return out; const one = (kind, name) => { const l = this.roadLeg(a, b, t, kind); if (l && l.kind === kind) out.push({ legs: [{ ...l, name }], dep: t, arr: l.arr, fare: 0, walk: 0, rough: 1 }); };
    if (bk && (bk.own || bk.hired) && !(P && P.bike && P.bike.K)) one('cycle', 'Bicycle'); if (w && w.car && !(P && P.bike === bk && bk && bk.on)) one('drive', w.K.t); return out;
  }
  // a way along the streets for somebody who walks, cycles or drives. A driver is led in the lanes, on the left, by streets that are open his way at this hour
  roadLeg(a, b, t, kind = 'walk') {
    if (kind === 'walk') return this.walkLeg(a, b, t); const R = this.roads; let r = null; try { r = R && R.route(a, b, { mode: kind === 'drive' ? 'car' : 'cycle', t }); } catch { r = null; } if (!r || !r.pts || r.pts.length < 2) return kind === 'drive' ? null : this.walkLeg(a, b, t);
    const pts = (kind === 'drive' && this.lanes(R, r, t)) || r.pts.map((q) => q.slice()); return { kind, col: COL[kind], len: r.len, pts, y3: 1, dep: t, arr: t + (r.time || r.len / (kind === 'drive' ? 5.2 : 3.6)), steps: r.steps, end: r.pts[r.pts.length - 1] };
  }
  lanes(R, r, t) {
    if (!r.arcs || !R.lane) return null; const S = r.pts[0], G = r.pts[r.pts.length - 1], out = [[...S]]; let bad = 0; r.arcs.forEach((a, i) => { if (a < 0) return; const n = R.laneCount(a, t), L = n ? R.lane(a, Math.min(1, n - 1), t) : null; if (!L) { bad++; return; } const p = L.p, m = p.length / 3; for (let k = 0; k < m; k++) { const x = p[k * 3], y = p[k * 3 + 1], z = p[k * 3 + 2], j = Math.min(m - 2, k), dx = p[j * 3 + 3] - p[j * 3], dz = p[j * 3 + 5] - p[j * 3 + 2]; if (i === 0 && (x - S[0]) * dx + (z - S[1]) * dz < 0) continue; if (i === r.arcs.length - 1 && (x - G[0]) * dx + (z - G[1]) * dz > 0) continue; const q = out[out.length - 1]; if (Math.hypot(q[0] - x, q[1] - z) > 1.4) out.push([x, z, y]); } }); if (bad > r.arcs.length / 3) return null; out.push([...G]); return out;
  }
  walkLeg(a, b, t) { const R = this.roads; let r = null; try { r = R && R.route(a, b, { mode: 'walk', t, side: 'l' }); } catch { r = null; } if (!r || !r.pts) { const len = d2(a, b) * 1.3; return { kind: 'walk', len, pts: [a, b], dep: t, arr: t + len / 1.3, steps: [] }; } return { kind: 'walk', len: r.len, pts: [a, ...r.pts.map((q) => [q[0], q[1]]), b], dep: t, arr: t + (r.time || r.len / 1.3), steps: r.steps }; }
  // ---- without a planner: on foot, one metro journey, a taxi. Times are averages, so these are marked rough.
  simple(a, b, t) {
    const out = [], w = this.walkLeg(a, b, t); if (w.len < 9000) out.push({ legs: [w], dep: t, arr: w.arr, fare: 0, walk: w.len, rough: 1 }); const m = this.metro(a, b, t); if (m && m.arr < w.arr - 120) out.push(m);
    if (w.len > 900) { const R = this.roads; let r = null; try { r = R && R.route(a, b, { mode: 'car', t }); } catch { r = null; } const len = r ? r.len : w.len, sec = r && r.time ? r.time : len / 5.2; out.push({ legs: [{ kind: 'taxi', from: '', to: '', len, pts: r ? r.pts.map((q) => [q[0], q[1]]) : [a, b], dep: t + 180, arr: t + 180 + sec, fare: 30 + Math.max(0, Math.ceil(len / 1000 - 2)) * 15 }], dep: t, arr: t + 180 + sec, rough: 1 }); } return out.sort((p, q) => p.arr - q.arr);
  }
  metro(a, b, t) {
    const S = this.d ? this.d.stops.filter((s) => s.kind === 'metro') : []; if (!S.length) return null; const N = [], id = new Map(); for (const l of this.d.lines) if (l.kind === 'metro') l.st.forEach((q, i) => { const s = S.find((k) => k.lines.includes(l) && Math.hypot(k.x - q.x, k.z - q.z) < 900 && (k.n === q.n || Math.hypot(k.x - q.x, k.z - q.z) < 160)); id.set(l.id + i, N.length); N.push({ l, i, s, q, e: [] }); });
    N.forEach((n, k) => { const j = id.get(n.l.id + (n.i + 1)); if (j !== undefined) { const m = N[j], c = d2([n.q.x, n.q.z], [m.q.x, m.q.z]) * 1.06, sec = c / 9.2 + 32; n.e.push([j, sec, c]); m.e.push([k, sec, c]); } N.forEach((m, j2) => { if (m !== n && m.s && m.s === n.s && m.l !== n.l) n.e.push([j2, 420, 0]); }); });
    const D = N.map((n) => (d2(a, [n.q.x, n.q.z]) < 2600 ? (d2(a, [n.q.x, n.q.z]) * 1.3) / 1.3 + 300 : 1e9)), F = N.map(() => -1), done = new Set(); for (;;) { let k = -1; for (let i = 0; i < N.length; i++) if (!done.has(i) && D[i] < 1e8 && (k < 0 || D[i] < D[k])) k = i; if (k < 0) break; done.add(k); for (const [j, c] of N[k].e) if (D[k] + c < D[j]) { D[j] = D[k] + c; F[j] = k; } }
    let z = -1, zc = 1e9; N.forEach((n, i) => { const c = D[i] + d2(b, [n.q.x, n.q.z]); if (d2(b, [n.q.x, n.q.z]) < 2600 && c < zc) { zc = c; z = i; } }); if (z < 0) return null; const path = [z]; while (F[path[0]] >= 0) path.unshift(F[path[0]]); if (path.length < 2) return null;
    const legs = [], P = (n) => [n.q.x, n.q.z]; let T = t; const w0 = this.walkLeg(a, P(N[path[0]]), T); legs.push(w0); T = w0.arr; let i = 0, fare = 0; while (i < path.length - 1) { let j = i, len = 0, sec = 0; while (j + 1 < path.length && N[path[j + 1]].l === N[path[i]].l) { const e = N[path[j]].e.find((q) => q[0] === path[j + 1]); len += e[2]; sec += e[1]; j++; } const l = N[path[i]].l; if (j > i) { const km = len / 1000, f = l.id === 'blue' ? (km <= 2 ? 5 : km <= 5 ? 10 : km <= 10 ? 15 : km <= 20 ? 20 : 25) : km <= 2 ? 5 : km <= 5 ? 10 : km <= 10 ? 20 : 30; T += 300; legs.push({ kind: 'metro', line: l.id, name: l.name, from: N[path[i]].q.n, to: N[path[j]].q.n, dep: T, arr: T + sec, len, fare: f, pts: path.slice(i, j + 1).map((k) => P(N[k])), stops: j - i }); T += sec; fare += f; } i = Math.max(j, i + 1); if (i < path.length && j === i && N[path[i]].l !== l) continue; if (j < path.length - 1) { T += 180; i = j + 1; } }
    const w1 = this.walkLeg(P(N[path[path.length - 1]]), b, T); legs.push(w1); return { legs, dep: t, arr: w1.arr, fare: Math.min(70, fare), rough: 1 };
  }

  // ---------------------------------------------------------------- words
  steps(leg) { let S = leg.steps; if (!S && road(leg)) S = this.walkLeg(leg.pts[0], leg.pts[leg.pts.length - 1], leg.dep || this.g.clock.t).steps; const out = []; for (const s0 of S || []) { const s = { ...s0, name: String(s0.name || '').replace(/ Ln$/, ' Lane').replace(/ Rd$/, ' Road').replace(/ St$/, ' Street').replace(/ Ave$/, ' Avenue') }; const small = !s.name || /^small lane|^path|^service/.test(s.name), last = out[out.length - 1]; if (last && (s.len < 12 || (small && last.small) || s.name === last.name)) { last.len += s.len; continue; } out.push({ turn: TN[s.turn] || s.turn || 'straight', name: small ? 'the small lane' : s.name, bn: s.bn || '', len: s.len, p: s.p, small }); } return out; }
  say(s, i) { return (i === 0 ? TURN.start : TURN[s.turn] || TURN.straight) + ' ' + s.name; }
  // trains and trams due at a stop, soonest first
  next(stop, t, n = 5) {
    const T = this.times; if (!T || !stop) return []; const out = []; for (const l of stop.lines) { const i = l.st.findIndex((q) => q.n === stop.n || Math.hypot(q.x - stop.x, q.z - stop.z) < 160); for (const dir of [0, 1]) try { for (const q of T.next(l.id, i < 0 ? stop.n : i, dir, t, 2) || []) out.push({ line: l, col: l.col, dest: (q.dest && (q.dest.n || q.dest)) || (q.trip && q.trip.dest) || '', at: q.dep ?? q.arr }); } catch { /* this line does not know the stop */ } } return out.filter((q) => q.at >= t - 5).sort((a, b) => a.at - b.at).slice(0, n);
  }
}
