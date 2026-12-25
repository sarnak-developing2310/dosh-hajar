// The trams of routes 5 and 25 as pure functions of the clock, so that every jump in time finds them in the right place.
// Hours and gaps between cars: research/tram_ferry.json (06:00 to 21:00, every 30 to 45 minutes). A tram waits at red lights.
//   const T = new TramTimes(transit.tram, roads);  T.active(t, out)  T.pos(trip, t, out) -> { s, v, state, stop, next }  T.place(trip, s, out)
export const CRUISE = 3.2, ACC = 0.13, DWELL = 30, LAYOVER = 210; // metres and clock seconds (the clock runs three times as fast as the hands)
const rnd = (a, b, c) => { let h = Math.imul(a + 11, 0x9e3779b1) ^ Math.imul(b + 7, 0x85ebca6b) ^ Math.imul(c + 3, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const secs = (s) => { const [h, m] = s.split(':'); return h * 3600 + m * 60; };
const runTime = (L) => (L >= (CRUISE * CRUISE) / ACC ? L / CRUISE + CRUISE / ACC : 2 * Math.sqrt(L / ACC));

export class Path { // a line of points that can be asked for the place at any distance
  constructor(p) { const n = (this.n = p.length); this.x = new Float64Array(n); this.z = new Float64Array(n); this.c = new Float64Array(n); for (let i = 0; i < n; i++) { this.x[i] = p[i][0]; this.z[i] = p[i][1]; if (i) this.c[i] = this.c[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); } this.len = this.c[n - 1]; }
  at(s, o) { const c = this.c; let a = 0, b = this.n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= s) a = m; else b = m - 1; } const u = (s - c[a]) / (c[a + 1] - c[a] || 1e-6); o[0] = this.x[a] + (this.x[a + 1] - this.x[a]) * u; o[1] = this.z[a] + (this.z[a + 1] - this.z[a]) * u; return o; }
}
export class TramTimes {
  constructor(lines, roads) {
    this.roads = roads; this.lines = lines.map((l) => ({ ...l, path: l.dir.map((d) => new Path(d)), t0: secs(l.first), t1: secs(l.last), gap: ((l.head[0] + l.head[1]) / 2) * 60 })); this.cache = new Map();
  }
  // departure k of a day: even gaps, each a few minutes early or late
  depart(li, d, day, k) { const l = this.lines[li], t = l.t0 + (k + d * 0.5) * l.gap + (k ? (rnd(li * 2 + d, day, k) - 0.5) * 540 : 0); return t > l.t1 ? -1 : day * 86400 + t; }
  // a trip is a list of halts: s, arrival, departure, stop number (-1 = red light)
  trip(li, d, day, k) {
    const key = ((day * 64 + k) * 2 + d) * 4 + li; let T = this.cache.get(key); if (T !== undefined) return T; if (this.cache.size > 200) this.cache.clear(); const go = this.depart(li, d, day, k); if (go < 0) { this.cache.set(key, null); return null; }
    const l = this.lines[li], N = l.st.length, marks = []; for (let i = 0; i < N; i++) marks.push([l.st[d ? N - 1 - i : i].s[d], i, 0]); for (const [s, a, g] of l.sig[d] || []) if (s > marks[0][0] + 4 && s < marks[N - 1][0] - 4) marks.push([s, -1, a, g]); marks.sort((a, b) => a[0] - b[0]);
    const H = [{ s: marks[0][0], a: go - LAYOVER, d: go, i: 0 }]; for (const [s, i, a, g] of marks.slice(1)) { const p = H[H.length - 1], L = s - p.s; if (L < 6 && i < 0) continue; const at = p.d + runTime(L); if (i < 0) { if (!this.roads || !this.roads.signals[a] || this.roads.light(a, g, at - 6) === 'g') continue; const w = this.roads.light(a, g, at) === 'g' ? 0 : Math.min(90, this.roads.left || 20); if (w > 3) H.push({ s, a: at, d: at + w, i: -1 }); } else H.push({ s, a: at, d: at + (i === N - 1 ? 150 : DWELL + 10 * rnd(k, i, day)), i }); }
    T = { id: `tram-${l.no}-${d}-${day}-${k}`, key, li, d, line: l, H, t0: H[0].a, t1: H[H.length - 1].d, k: 0 }; this.cache.set(key, T); return T;
  }
  active(t, out) { out.length = 0; const day = Math.floor(t / 86400), h = t - day * 86400; for (let li = 0; li < this.lines.length; li++) for (let d = 0; d < 2; d++) { const l = this.lines[li], k1 = Math.floor((h - l.t0 + 900) / l.gap) + 1; for (let k = Math.max(0, k1 - 4); k <= k1; k++) { const T = this.trip(li, d, day, k); if (T && t >= T.t0 && t < T.t1) out.push(T); } } return out; }
  pos(T, t, o) {
    const H = T.H; let k = 0, b = H.length - 1; while (k < b) { const m = (k + b + 1) >> 1; if (H[m].a <= t) k = m; else b = m - 1; } const h = H[k]; o.halt = k; o.stop = h.i; if (t <= h.d || k === H.length - 1) { o.s = h.s; o.v = 0; o.state = 'dwell'; o.left = h.d - t; let j = k + 1; while (j < H.length && H[j].i < 0) j++; o.next = j < H.length ? H[j].i : -1; return o; }
    const L = H[k + 1].s - h.s, u = t - h.d, TT = H[k + 1].a - h.d; o.state = 'run'; o.stop = -1; let j = k + 1; while (j < H.length - 1 && H[j].i < 0) j++; o.next = H[j].i; o.left = TT - u; const ta = Math.min(CRUISE / ACC, TT / 2), top = ta * ACC, q = TT - u;
    if (u < ta) { o.s = h.s + 0.5 * ACC * u * u; o.v = ACC * u; } else if (q < ta) { o.s = H[k + 1].s - 0.5 * ACC * q * q; o.v = ACC * q; } else { o.s = h.s + 0.5 * ACC * ta * ta + top * (u - ta); o.v = top; } o.s = Math.min(o.s, h.s + L); return o;
  }
  stopName(T, i) { const l = T.line, st = l.st[T.d ? l.st.length - 1 - i : i]; return st || null; }
}
