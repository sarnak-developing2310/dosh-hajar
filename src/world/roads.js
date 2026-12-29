// Road graph of the whole city: nearest road, names, routes on foot, by cycle and by car, driving lanes, junction curves and traffic lights.
// Pure logic (browser and Node). Build once: new Roads(city.info, streetsJson). See notes/routes.md for examples.
//
// Words used here
//   line  one road line of the packed city (index into info.lines.lh)      edge  piece of a line between two junction nodes
//   arc   an edge driven one way: arc = edge * 2 (as drawn) or edge * 2 + 1 (against)      lane  one driving strip of an arc, 0 = kerb side
// Left of a travel direction (dx, dz) is (dz, -dx), because x is east and z is south.

const HALF = 16384, CELL = 64, NC = 512, KMH = 1 / 3.6;
export const CLASS = ['expressway', 'main road', 'avenue', 'street', 'lane', 'service lane', 'path'];

// ---- speeds. The city-wide curve is measured: 27 km/h on empty roads, 27 / (1 + 0.965 i) at traffic level i (research/road.json, traffic.speed_detail).
// The split between road classes is our estimate, tuned so that whole routes come out on that curve once waiting at junctions is counted.
const V0 = [52, 43, 39, 33, 19, 11], JAM = [0.75, 0.86, 0.86, 0.8, 0.45, 0.25];
export const WALK_SPEED = 1.3, CYCLE_SPEED = 3.6; // metres per game second
const WALK_COST = [1.5, 1.12, 1.05, 1.0, 1.0, 1.02, 1.06], CYCLE_COST = [2.6, 1.5, 1.25, 1.05, 1.0, 1.1, 1.6];
// traffic level by hour, 1 = evening rush average (research/road.json)
export const TRAFFIC = {
  week: [0.12, 0.07, 0.05, 0.04, 0.06, 0.12, 0.24, 0.42, 0.64, 0.8, 0.84, 0.78, 0.7, 0.66, 0.64, 0.68, 0.78, 0.95, 1, 0.98, 0.86, 0.64, 0.42, 0.24],
  sat: [0.14, 0.08, 0.05, 0.04, 0.05, 0.1, 0.19, 0.32, 0.48, 0.62, 0.7, 0.7, 0.68, 0.64, 0.6, 0.64, 0.72, 0.82, 0.92, 0.92, 0.82, 0.62, 0.42, 0.25],
  sun: [0.15, 0.09, 0.06, 0.04, 0.05, 0.08, 0.14, 0.2, 0.28, 0.36, 0.44, 0.48, 0.48, 0.44, 0.38, 0.4, 0.5, 0.62, 0.72, 0.74, 0.66, 0.5, 0.34, 0.2],
};
// traffic level at clock time t (seconds since Monday 14 September 2026, 00:00), read between the hours so that nothing jumps
export function trafficAt(t) {
  const h = t / 3600, d = Math.floor(h / 24), dow = (((d + 1) % 7) + 7) % 7, x = h - d * 24 - 0.5, i = Math.floor(x), u = x - i;
  const T = dow === 0 ? TRAFFIC.sun : dow === 6 ? TRAFFIC.sat : TRAFFIC.week; return T[(i + 24) % 24] * (1 - u) + T[(i + 25) % 24] * u;
}

// ---- roads whose direction depends on the hour (research/road.json, traffic.time_based_one_ways). am and pm are compass directions of travel.
// box limits a rule to part of a road [x0, z0, x1, z1]. Outside the hours the road works both ways unless night says otherwise.
const TIMED = [
  { n: ['Mother Teresa Sarani', 'Park Street'], am: 'W', pm: 'E' }, { n: ['Shakespeare Sarani'], am: 'E', pm: 'W', night: 'E' }, { n: ['Lord Sinha Road'], am: 'N', pm: 'S' },
  { n: ['Cathedral Road'], am: 'N', pm: 'S' }, { n: ['Jawaharlal Nehru Road'], am: 'S', pm: 'N', box: [-1750, 1500, -1250, 2560], two: 1 }, { n: ['Camac Street', 'Abanindranath Tagore Sarani'], am: 'N', pm: 'S' },
  { n: ['Little Russel Street', 'Little Russell Street', 'Nandalal Bose Sarani'], am: 'S', pm: 'N' }, { n: ['Wood Street'], am: 'S', pm: 'N' }, { n: ['Pretoria Street', 'Pretoria Strret', 'Dr Harendra Kumar Mukherjee Sarani'], am: 'SW', pm: 'NE' },
  { n: ['Sudder Street'], am: 'E', pm: 'W' }, { n: ['Queensway'], am: 'E', pm: 'W' }, { n: ['Raja Rammohan Sarani'], am: 'S', pm: 'S', from: 6, to: 21, two: 1 },
];
const COMPASS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0], SW: [-1, 1], NE: [1, -1] };
// flyovers and expressways where nobody walks; other bridges have footpaths
const NO_WALK = /^(Maa|Garden Reach|Batanagar|Vidyasagar|Acharya Jagadish Chandra Bose|Kestopur-Baguiati|Ultadanga|Park Street|Gariahat|Lake Gardens|Taratala|Chingrighata|Brabourne Road|Eastern Metropolitan Bypass|Lock Gate Road|Biswa Bangla Sarani|Belghoria Expressway|Dunlop|Vidyapati) Flyover|Belghoria Expressway|Kona Expressway|Kalyani Expressway|Durgapur Expressway/;
const WALK_OK = /Majherhat Flyover/;

export class Roads {
  constructor(info, streets) {
    if (streets && streets.streets) streets = streets.streets; else if (streets && !streets.signals && !streets.links) streets = null; // takes data/streets.json, or the hub's whole data object
    const L = streets && streets.links ? withLinks(info, streets.links) : info.lines, X = L.x, Z = L.z, lh = L.lh, nl = lh.length / 7, np = X.length;
    this.info = info; this.cityLines = info.lines.lh.length / 7; this.X = X; this.Z = Z; this.Y = L.y; this.J = L.j; this.CL = L.c || null; this.lh = lh; this.nl = nl; this.names = L.names || info.names; this.bn = info.bn || {};
    // 1. give equal points one number: open hashing on the exact stored coordinates (they are multiples of a quarter metre)
    let bits = 16; while (1 << bits < np * 2) bits++; const T = new Int32Array(1 << bits), mask = (1 << bits) - 1, rep = new Int32Array(np), use = new Uint8Array(np); let ends = 0, inner = 0;
    for (let i = 0, o = 0; i < nl; i++, o += 7) {
      if (lh[o] > 6) continue; const s = lh[o + 5], n = lh[o + 6]; ends += 2; inner += n;
      for (let k = s, e = s + n; k < e; k++) { const x = X[k], z = Z[k]; let h = (Math.imul((x * 4) | 0, 0x9e3779b1) ^ Math.imul((z * 4) | 0, 0x85ebca6b)); h = (h ^ (h >>> 15)) & mask; let q; while ((q = T[h]) !== 0 && (X[q - 1] !== x || Z[q - 1] !== z)) h = (h + 1) & mask; if (q === 0) { T[h] = k + 1; rep[k] = k; use[k] = k === s || k === e - 1 ? 3 : 2; } else { rep[k] = q - 1; use[q - 1] = 3; } }
    }
    // 2. nodes are line ends and shared points; 3. edges run between them
    const cap = inner, node = new Int32Array(np).fill(-1), nK = new Int32Array(Math.min(np, ends + inner)); let nn = 0, ne = 0;
    const eA = new Int32Array(cap), eB = new Int32Array(cap), e0 = new Int32Array(cap), e1 = new Int32Array(cap), eL = new Int32Array(cap), eLen = new Float32Array(cap), seg = new Int32Array(np).fill(-1);
    for (let i = 0, o = 0; i < nl; i++, o += 7) {
      if (lh[o] > 6) continue; const s = lh[o + 5], n = lh[o + 6]; let a = -1, ka = s, len = 0;
      for (let k = s, e = s + n; k < e; k++) {
        if (k > s) { len += Math.hypot(X[k] - X[k - 1], Z[k] - Z[k - 1]); seg[k - 1] = ne; }
        const r = rep[k]; if (use[r] !== 3) continue; let v = node[r]; if (v < 0) { v = node[r] = nn; nK[nn++] = r; }
        if (a >= 0) { eA[ne] = a; eB[ne] = v; e0[ne] = ka; e1[ne] = k; eL[ne] = i; eLen[ne] = len; ne++; } a = v; ka = k; len = 0;
      }
    }
    this.nn = nn; this.ne = ne; this.nK = nK.slice(0, nn); this.eA = eA.slice(0, ne); this.eB = eB.slice(0, ne); this.e0 = e0.slice(0, ne); this.e1 = e1.slice(0, ne); this.eL = eL.slice(0, ne); this.eLen = eLen.slice(0, ne); this.seg = seg;
    this._attributes(); this._links(); this._grid(); if (streets && streets.both) this._both(streets.both); this._joinLoose(); this._parts(); this._arrays();
    this.signals = []; if (streets) this.setStreets(streets);
  }

  // per edge: class, use flags, direction rule, unit directions at both ends
  _attributes() {
    const { ne, eL, e0, e1, X, Z, lh, names } = this; const C = (this.eC = new Uint8Array(ne)), F = (this.eF = new Uint8Array(ne)), R = (this.eR = new Uint8Array(ne)), D = (this.eD = new Int8Array(ne * 4)); const nC = (this.nC = new Uint8Array(this.nn).fill(9));
    const ruleOf = new Map(); TIMED.forEach((r, i) => r.n.forEach((n) => { const id = names.indexOf(n); if (id > 0) ruleOf.set(id, i + 1); })); const noWalk = new Uint8Array(names.length); names.forEach((n, i) => { if (NO_WALK.test(n)) noWalk[i] = 1; else if (WALK_OK.test(n)) noWalk[i] = 2; });
    for (let e = 0; e < ne; e++) {
      const o = eL[e] * 7, c = lh[o], w = lh[o + 3], nm = lh[o + 4], br = lh[o + 2]; C[e] = c; const a = e0[e], b = e1[e];
      // flags: 1 cars, 2 walkers, 4 cycles
      const walk = noWalk[nm] === 1 ? 0 : c === 0 && br && noWalk[nm] !== 2 ? 0 : 1; F[e] = (c <= 5 && w >= 2.3 ? 1 : 0) | (walk ? 2 : 0) | (c <= 5 && !(c === 0 && br) ? 4 : 0);
      if (lh[o + 1]) R[e] = 1; const rule = ruleOf.get(nm); if (rule) R[e] = this._timed(rule, a, b, R[e]);
      // direction a few metres in, so that a tiny first piece does not fool the turn finder
      let k = a + 1; while (k < b && Math.abs(X[k] - X[a]) + Math.abs(Z[k] - Z[a]) < 7) k++; let dx = X[k] - X[a], dz = Z[k] - Z[a], l = 127 / (Math.sqrt(dx * dx + dz * dz) || 1); D[e * 4] = dx * l; D[e * 4 + 1] = dz * l;
      k = b - 1; while (k > a && Math.abs(X[k] - X[b]) + Math.abs(Z[k] - Z[b]) < 7) k--; dx = X[k] - X[b]; dz = Z[k] - Z[b]; l = 127 / (Math.sqrt(dx * dx + dz * dz) || 1); D[e * 4 + 2] = dx * l; D[e * 4 + 3] = dz * l;
      if (c < nC[this.eA[e]]) nC[this.eA[e]] = c; if (c < nC[this.eB[e]]) nC[this.eB[e]] = c;
    }
  }
  // direction rule codes: 0 both ways, 1 as drawn, 2 against, then 3 + 2 * rule for a timed road (odd: the morning direction is as drawn)
  _timed(rule, a, b, now) { const r = TIMED[rule - 1], { X, Z } = this; const mx = (X[a] + X[b]) / 2, mz = (Z[a] + Z[b]) / 2; if (r.box && (mx < r.box[0] || mz < r.box[1] || mx > r.box[2] || mz > r.box[3])) return now; if (r.two && now) return now; const am = COMPASS[r.am], s = (X[b] - X[a]) * am[0] + (Z[b] - Z[a]) * am[1]; return 3 + (rule - 1) * 2 + (s >= 0 ? 0 : 1); }
  // which directions are open at hour h, for every rule code: bit 1 as drawn, bit 2 against
  open(t) {
    const h = t === undefined ? 12 : (((t / 3600) % 24) + 24) % 24, key = Math.floor(h * 4); if (this._openKey === key) return this._open; this._openKey = key; const O = (this._open = this._open || new Uint8Array(3 + TIMED.length * 2)); O[0] = 3; O[1] = 1; O[2] = 2;
    TIMED.forEach((r, i) => { const from = r.from ?? 7, to = r.to ?? 22; const d = h >= from && h < to ? (h < 13 ? r.am : r.pm) : r.night; for (let k = 0; k < 2; k++) { if (!d) { O[3 + i * 2 + k] = 3; continue; } const same = d === r.am; O[3 + i * 2 + k] = same === (k === 0) ? 1 : 2; } }); return O;
  }

  // streets.both: places [x, z] on roads that the map calls one-way although buses run both ways there (Mahatma Gandhi Road). They become two-way for everybody, so nobody meets a bus head-on.
  _both(list) { const h = {}; for (const [x, z] of list) { const q = this._near(x, z, 4, 1, h); if (q) this.eR[q.e] = 0; } }

  _links() { // arcs leaving each node, packed
    const { nn, ne, eA, eB } = this, S = (this.nS = new Int32Array(nn + 1)), A = (this.nA = new Int32Array(ne * 2)); for (let e = 0; e < ne; e++) { S[eA[e] + 1]++; S[eB[e] + 1]++; } for (let i = 0; i < nn; i++) S[i + 1] += S[i]; const at = S.slice(0, nn); for (let e = 0; e < ne; e++) { A[at[eA[e]]++] = e * 2; A[at[eB[e]]++] = e * 2 + 1; }
  }
  _grid() { // road pieces per 64 m square, packed
    const { seg, X, Z } = this, np = seg.length, S = new Int32Array(NC * NC + 1); const run = (fn) => { for (let k = 0; k < np; k++) { if (seg[k] < 0) continue; const xa = X[k], xb = X[k + 1], za = Z[k], zb = Z[k + 1]; const i0 = ((xa < xb ? xa : xb) + HALF) >> 6, i1 = ((xa < xb ? xb : xa) + HALF) >> 6, j0 = ((za < zb ? za : zb) + HALF) >> 6, j1 = ((za < zb ? zb : za) + HALF) >> 6; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * NC + i, k); } };
    run((c) => S[c + 1]++); for (let i = 0; i < NC * NC; i++) S[i + 1] += S[i]; const at = S.slice(0, NC * NC), I = new Int32Array(S[NC * NC]); run((c, k) => { I[at[c]++] = k; }); this.gS = S; this.gI = I;
  }
  // Footpaths in the map often stop a step short of the road. Tie such loose ends to the nearest other road so that people can walk on.
  _joinLoose() {
    const { nn, nS, nA, nK, eF, X, Z } = this; const loose = []; for (let v = 0; v < nn; v++) { if (nS[v + 1] - nS[v] !== 1) continue; const e = nA[nS[v]] >> 1; if (this.eC[e] === 6 || this.eC[e] === 5) loose.push(v, e); }
    const tie = (this.tie = new Map()), hit = {}; for (let i = 0; i < loose.length; i += 2) { const v = loose[i], e = loose[i + 1], k = nK[v]; if (!(eF[e] & 2)) continue; const q = this._near(X[k], Z[k], 14, 2, hit, e); if (!q) continue; const a = this.eA[q.e], b = this.eB[q.e], da = Math.hypot(X[nK[a]] - q.x, Z[nK[a]] - q.z), db = Math.hypot(X[nK[b]] - q.x, Z[nK[b]] - q.z); const o = da < db ? a : b, d = q.d + Math.min(da, db); if (o === v || Math.min(da, db) > 90) continue; for (const [p, r] of [[v, o], [o, v]]) { let l = tie.get(p); if (!l) tie.set(p, (l = [])); l.push(r, d); } }
  }
  _parts() { // connected pieces for walkers and for cars, so that a search never starts on an island
    const { nn, eA, eB, eF, eLen, ne, tie } = this; const uf = (bit) => { const p = new Int32Array(nn); for (let i = 0; i < nn; i++) p[i] = i; const f = (a) => { while (p[a] !== a) { p[a] = p[p[a]]; a = p[a]; } return a; }; for (let e = 0; e < ne; e++) if (eF[e] & bit) { const a = f(eA[e]), b = f(eB[e]); if (a !== b) p[a] = b; } if (bit === 2) for (const [v, l] of tie) for (let i = 0; i < l.length; i += 2) { const a = f(v), b = f(l[i]); if (a !== b) p[a] = b; } const len = new Map(); let all = 0; for (let e = 0; e < ne; e++) if (eF[e] & bit) { const r = f(eA[e]); len.set(r, (len.get(r) || 0) + eLen[e]); all += eLen[e]; } let best = -1, bl = 0; for (const [r, l] of len) if (l > bl) { bl = l; best = r; } const main = new Uint8Array(nn); for (let i = 0; i < nn; i++) main[i] = f(i) === best ? 1 : 0; return { main, share: bl / all }; };
    this.walkPart = uf(2); this.carPart = uf(1);
  }
  _arrays() { const m = this.ne * 2; this.gs = new Float32Array(m); this.pv = new Int32Array(m); this.st = new Int32Array(m); this.run = 0; this.hk = new Float32Array(1 << 15); this.hv = new Int32Array(1 << 15); this.hn = 0; this.vC = new Float64Array(8); this._hit = {}; this._hit2 = {}; }

  // ------------------------------------------------------------------ nearest road
  _near(x, z, max, bit, out, skip = -1, main = null) {
    const { X, Z, gS, gI, seg, eF, eA } = this; const ci = (x + HALF) >> 6, cj = (z + HALF) >> 6; let best = max * max, bk = -1, bt = 0; const R = Math.ceil(max / CELL);
    for (let r = 0; r <= R; r++) {
      if (r > 1 && ((r - 1) * CELL) ** 2 > best) break;
      for (let j = cj - r; j <= cj + r; j++) { if (j < 0 || j >= NC) continue; const step = j === cj - r || j === cj + r ? 1 : 2 * r || 1; for (let i = ci - r; i <= ci + r; i += step) { if (i < 0 || i >= NC) continue; const c = j * NC + i; for (let q = gS[c], e = gS[c + 1]; q < e; q++) { const k = gI[q], ed = seg[k]; if (ed === skip || !(eF[ed] & bit) || (main && !main[eA[ed]])) continue; const ax = X[k], az = Z[k], dx = X[k + 1] - ax, dz = Z[k + 1] - az, l = dx * dx + dz * dz; let t = l > 0 ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - x, ez = az + dz * t - z, d = ex * ex + ez * ez; if (d < best) { best = d; bk = k; bt = t; } } } }
    }
    if (bk < 0) return null; const e = seg[bk]; out.e = e; out.p = bk; out.t = bt; out.d = Math.sqrt(best); out.x = X[bk] + (X[bk + 1] - X[bk]) * bt; out.z = Z[bk] + (Z[bk + 1] - Z[bk]) * bt; out.y = (this.Y[bk] + (this.Y[bk + 1] - this.Y[bk]) * bt) / 8; return out;
  }
  // near(x, z, { max: 60, walk: false, out }) -> { line, k, t, x, y, z, d, name, bn, c, w, e, dx, dz } or null. k counts from the start of the line, t is 0..1 within that piece, (dx, dz) the road direction as drawn.
  near(x, z, o = {}) {
    const h = this._near(x, z, o.max || 60, o.walk ? 2 : 1, this._hit2, -1, o.main ? (o.walk ? this.walkPart.main : this.carPart.main) : null); if (!h) return null; const line = this.eL[h.e], q = line * 7, r = o.out || {}, a = h.p, dx = this.X[a + 1] - this.X[a], dz = this.Z[a + 1] - this.Z[a], l = Math.hypot(dx, dz) || 1;
    r.line = line; r.k = a - this.lh[q + 5]; r.t = h.t; r.x = h.x; r.y = h.y; r.z = h.z; r.d = h.d; r.e = h.e; r.c = this.lh[q]; r.w = this.lh[q + 3]; r.dx = dx / l; r.dz = dz / l; r.name = this.names[this.lh[q + 4]] || ''; r.bn = this.bn[r.name] || BN[r.name] || ''; return r;
  }
  name(line) { const en = this.names[this.lh[line * 7 + 4]] || ''; return { en, bn: this.bn[en] || BN[en] || '' }; }
  line(i) { const o = i * 7, h = this.lh; return { c: h[o], one: !!h[o + 1], br: !!h[o + 2], w: h[o + 3], name: this.names[h[o + 4]] || '', s: h[o + 5], n: h[o + 6] }; }
  arcsOf(line) { const r = [], q = line * 7, s = this.lh[q + 5], n = this.lh[q + 6]; let last = -1; for (let k = s; k < s + n - 1; k++) { const e = this.seg[k]; if (e !== last && e >= 0) r.push(e * 2); last = e; } return r; }

  // ------------------------------------------------------------------ search
  _push(k, v) { if (this.hn === this.hk.length) { const a = new Float32Array(this.hn * 2), b = new Int32Array(this.hn * 2); a.set(this.hk); b.set(this.hv); this.hk = a; this.hv = b; } const K = this.hk, V = this.hv; let i = this.hn++; while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = k; V[i] = v; }
  _pop() { const K = this.hk, V = this.hv, r = V[0]; this.topK = K[0]; const n = --this.hn; if (n > 0) { const k = K[n], v = V[n]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= k) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = k; V[i] = v; } return r; }

  // seconds per metre for each class, for cars at clock time t (or at a given traffic level)
  carCost(t, level) { const i = level ?? (t === undefined ? 0.66 : trafficAt(t)); for (let c = 0; c < 6; c++) this.vC[c] = (1 + JAM[c] * i) / (V0[c] * KMH); return i; }

  // route([x, z], [x, z], { mode: 'walk' | 'cycle' | 'car', t, traffic, side, bias }) -> { pts: [[x, z, y]], len, time, steps, arcs, w } or null
  // t is clock time (one-way hours and traffic). side: 'l' or 'r' moves a walking path on to that pavement. bias(edge) multiplies cost (used by the data builder).
  route(a, b, o = {}) {
    const mode = o.mode || 'walk', car = mode === 'car', bit = car ? 1 : mode === 'cycle' ? 4 : 2; const main = o.any ? null : car ? this.carPart.main : this.walkPart.main; const max = o.max || 400;
    const S = this._near(a[0], a[1], max, bit, { }, -1, main), G = S && this._near(b[0], b[1], max, bit, { }, -1, main); if (!G) return null;
    let r = null; if (car) { for (const R of o.wide ? [1e9] : [900, 2600, 1e9]) { r = this._car(S, G, o, R); if (r) break; } } else r = this._foot(S, G, o, mode === 'cycle'); return r && this._result(r, S, G, o, mode);
  }
  _part(q, dir) { const { X, Z, e0, e1 } = this, e = q.e; let l = Math.hypot(q.x - X[q.p + (dir ? 0 : 1)], q.z - Z[q.p + (dir ? 0 : 1)]); if (dir) for (let k = q.p; k > e0[e]; k--) l += Math.hypot(X[k] - X[k - 1], Z[k] - Z[k - 1]); else for (let k = q.p + 1; k < e1[e]; k++) l += Math.hypot(X[k + 1] - X[k], Z[k + 1] - Z[k]); return l; } // metres from a point on an edge to its far end, going as drawn (0) or against (1)

  // cars: states are arcs, so that turns can cost time; small lanes only count near the two ends, as drivers do
  _car(S, G, o, R) {
    const { X, Z, nK, eA, eB, eC, eF, eR, eLen, eD, nS, nA, nC, gs, pv, st, vC } = this, O = this.open(o.t), lev = this.carCost(o.t, o.traffic), run = ++this.run, bias = o.bias; this.hn = 0; const gx = G.x, gz = G.z, sx = S.x, sz = S.z, R2 = R * R, hm = o.bias ? vC[0] * 0.15 : vC[0]; const sig = this.nSig; let best = Infinity, last = -1; const wait = 5 + 16 * lev;
    const h = (n) => { const k = nK[n]; return Math.hypot(X[k] - gx, Z[k] - gz) * hm; }; const cost = (e) => vC[eC[e]] * (bias ? bias(e) : 1);
    if (S.e === G.e) for (let d = 0; d < 2; d++) { const u = this._part(S, d), v = this._part(G, d); if ((O[eR[S.e]] >> d) & 1 && u >= v) return { arcs: [S.e * 2 + d], g: (u - v) * cost(S.e), same: 1 }; }
    for (let d = 0; d < 2; d++) if ((O[eR[S.e]] >> d) & 1) { const a = S.e * 2 + d, g = this._part(S, d) * cost(S.e); gs[a] = g; pv[a] = -1; st[a] = run; this._push(g + h(d ? eA[S.e] : eB[S.e]), a); }
    const endCost = [0, 1].map((d) => ((O[eR[G.e]] >> d) & 1 ? (eLen[G.e] - this._part(G, d)) * cost(G.e) : Infinity)); let steps = 0;
    while (this.hn) {
      const a = this._pop(); if (this.topK >= best) break; if (st[a] === -run) continue; st[a] = -run; if (++steps > 400000) break; const e = a >> 1, dd = a & 1, n = dd ? eA[e] : eB[e], g = gs[a]; const ix = -eD[e * 4 + (dd ? 0 : 2)], iz = -eD[e * 4 + (dd ? 1 : 3)]; const many = nS[n + 1] - nS[n], cIn = eC[e];
      for (let q = nS[n], qe = nS[n + 1]; q < qe; q++) {
        const b = nA[q], f = b >> 1, bd = b & 1; if (!(eF[f] & 1) || !((O[eR[f]] >> bd) & 1)) continue; if (st[b] === -run && f !== G.e) continue; const c = eC[f];
        if (b === (a ^ 1) && many > 1 && !(cIn >= 4)) continue; if (c >= 4) { const k = nK[n], ux = X[k] - gx, uz = Z[k] - gz, vx = X[k] - sx, vz = Z[k] - sz; if (ux * ux + uz * uz > R2 && vx * vx + vz * vz > R2) continue; }
        let turn = 0; if (many > 2 || b === (a ^ 1)) { const ox = eD[f * 4 + (bd ? 2 : 0)], oz = eD[f * 4 + (bd ? 3 : 1)], dot = (ix * ox + iz * oz) / 16129, left = ox * iz - oz * ix > 0; if (dot < -0.8) turn = 34; else if (dot < 0.72) turn = left ? 3 : 8; if (sig && sig[n]) turn += wait; else if (nC[n] <= 2 && cIn > nC[n]) turn += 5 + 6 * lev; else turn += 0.6; }
        const g2 = g + turn; if (f === G.e) { const t = g2 + endCost[bd]; if (t < best) { best = t; last = a; this._goal = b; } } const m = g2 + eLen[f] * cost(f); if (st[b] === run && gs[b] <= m) continue; if (st[b] === -run) continue; st[b] = run; gs[b] = m; pv[b] = a; this._push(m + h(bd ? eA[f] : eB[f]), b);
      }
    }
    if (last < 0) return null; const arcs = [this._goal]; for (let a = last; a >= 0; a = pv[a]) arcs.push(a); return { arcs: arcs.reverse(), g: best, steps };
  }
  // walkers and cyclists: states are nodes
  _foot(S, G, o, cyc) {
    const { X, Z, nK, eA, eB, eC, eF, eR, eLen, nS, nA, nC, gs, pv, st, tie } = this, W = cyc ? CYCLE_COST : WALK_COST, bit = cyc ? 4 : 2, O = this.open(o.t), run = ++this.run; this.hn = 0; const gx = G.x, gz = G.z; let best = Infinity, last = -1, lastArc = -1;
    const hour = o.t === undefined ? 12 : (((o.t / 3600) % 24) + 24) % 24, ban = cyc && hour >= 7 && hour < 23 ? 1.7 : 1; // cycles are kept off the main roads by day
    const cost = (e) => W[eC[e]] * (eC[e] <= 1 ? ban : 1), ok = (e, d) => !cyc || eC[e] >= 4 || (O[eR[e]] >> d) & 1; const h = (n) => { const k = nK[n]; return Math.hypot(X[k] - gx, Z[k] - gz); };
    if (S.e === G.e) { const d = this._part(S, 0) >= this._part(G, 0) ? 0 : 1; if (ok(S.e, d)) return { arcs: [S.e * 2 + d], same: 1 }; }
    for (let d = 0; d < 2; d++) if (ok(S.e, d)) { const n = d ? eA[S.e] : eB[S.e], g = this._part(S, d) * cost(S.e); if (st[n] === run && gs[n] <= g) continue; gs[n] = g; pv[n] = -2 - (S.e * 2 + d); st[n] = run; this._push(g + h(n), n); }
    while (this.hn) {
      const n = this._pop(); if (this.topK >= best) break; if (st[n] === -run) continue; st[n] = -run; const g = gs[n] + (nC[n] <= 1 ? 9 : nC[n] === 2 ? 5 : 0);
      for (let q = nS[n], qe = nS[n + 1]; q < qe; q++) { const b = nA[q], f = b >> 1, bd = b & 1; if (!(eF[f] & bit) || !ok(f, bd)) continue; if (f === G.e) { const t = g + (eLen[f] - this._part(G, bd)) * cost(f); if (t < best) { best = t; last = n; lastArc = b; } } const m = bd ? eA[f] : eB[f]; if (st[m] === -run) continue; const v = g + eLen[f] * cost(f); if (st[m] === run && gs[m] <= v) continue; st[m] = run; gs[m] = v; pv[m] = b; this._push(v + h(m), m); }
      if (!cyc) { const l = tie.get(n); if (l) for (let i = 0; i < l.length; i += 2) { const m = l[i], v = g + l[i + 1] + 2; if (st[m] === -run || (st[m] === run && gs[m] <= v)) continue; st[m] = run; gs[m] = v; pv[m] = -1000000000 - n; this._push(v + h(m), m); } }
    }
    if (last < 0) return null; const arcs = [lastArc]; let n = last; for (let i = 0; i < 100000; i++) { const p = pv[n]; if (p <= -1000000000) { n = -p - 1000000000; arcs.push(-1 - n); continue; } if (p <= -2) { arcs.push(-p - 2); break; } arcs.push(p); n = p & 1 ? eB[p >> 1] : eA[p >> 1]; } return { arcs: arcs.reverse(), g: best };
  }

  // turns a list of arcs into points and spoken steps
  _result(r, S, G, o, mode) {
    const { X, Z, Y, e0, e1, eL, eC, lh, names } = this, pts = [], steps = []; let len = 0; const put = (x, z, y) => { const p = pts[pts.length - 1]; if (p) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < 0.05) return; len += d; } pts.push([x, z, y]); }; const arcs = r.arcs, n = arcs.length; let cur = null, ix = 0, iz = 0; const at = [];
    for (let i = 0; i < n; i++) {
      const a = arcs[i]; if (a < 0) { at.push(pts.length); continue; } const e = a >> 1, d = a & 1; let k0 = d ? e1[e] : e0[e], k1 = d ? e0[e] : e1[e]; const inc = d ? -1 : 1, first = i === 0, lastA = i === n - 1; at.push(Math.max(0, pts.length - 1)); const L0 = len;
      const nm = lh[eL[e] * 7 + 4], ex = this.eD[e * 4 + (d ? 2 : 0)] / 127, ez = this.eD[e * 4 + (d ? 3 : 1)] / 127;
      if (cur) { const dot = ix * ex + iz * ez, left = ex * iz - ez * ix > 0, tn = dot < -0.82 ? 'turn back' : dot > 0.9 ? 'straight' : dot > 0.6 ? (left ? 'slight left' : 'slight right') : left ? 'left' : 'right'; const same = nm === cur.nm || (nm === 0 && eC[e] >= 5 && dot > 0.75) || (nm === 0 && this.eLen[e] < 14); if (!same || (dot < 0.35 && this.eLen[e] > 14)) { cur = { nm: same ? cur.nm : nm, name: '', bn: '', len: 0, turn: tn, i: Math.max(0, pts.length - 1), c: eC[e] }; steps.push(cur); } } else { cur = { nm, name: '', bn: '', len: 0, turn: 'start', i: 0, c: eC[e] }; steps.push(cur); }
      if (first) { put(S.x, S.z, S.y); k0 = d ? S.p : S.p + 1; } if (lastA) k1 = d ? G.p + 1 : G.p; const go = lastA && first ? (d ? k0 >= k1 : k0 <= k1) : true; if (go) for (let k = k0; d ? k >= k1 : k <= k1; k += inc) put(X[k], Z[k], Y[k] / 8); if (lastA) put(G.x, G.z, G.y);
      ix = -this.eD[e * 4 + (d ? 0 : 2)] / 127; iz = -this.eD[e * 4 + (d ? 1 : 3)] / 127; cur.len += len - L0;
    }
    for (const s of steps) { const N = names[s.nm] || ''; s.name = N || (s.c === 6 ? 'footpath' : s.c >= 4 ? 'small lane' : 'side road'); s.bn = N ? this.bn[N] || BN[N] || '' : ''; s.p = pts[s.i]; s.len = Math.round(s.len); delete s.nm; } // short hops between two pieces of the same road are not worth saying
    for (let i = steps.length - 2; i > 0; i--) if (steps[i].len < 18 && steps[i - 1].name === steps[i + 1].name && !/left|right|back/.test(steps[i + 1].turn)) { steps[i - 1].len += steps[i].len + steps[i + 1].len; steps.splice(i, 2); }
    const time = mode === 'car' ? r.g : len / (mode === 'cycle' ? CYCLE_SPEED : WALK_SPEED); const out = { pts, len, time, steps, arcs, at }; if (o.side && mode === 'walk') out.pts = this._pavement(arcs, S, G, o.side === 'r' ? 1 : -1); return out;
  }
  _pavement(arcs, S, G, side) { // the same way, but beside the traffic
    const out = [[S.x, S.z, S.y]]; for (let i = 0; i < arcs.length; i++) { const a = arcs[i]; if (a < 0) continue; const c = this.eC[a >> 1], w = this.wide(a >> 1); const off = c >= 6 ? 0 : c <= 3 ? w / 2 + 1 : Math.max(0.3, w / 2 - 0.5); const g = this._offset(a, off * side, 1.5, 1.5); const from = i === 0 ? S : null, to = i === arcs.length - 1 ? G : null; for (let k = 0; k < g.length; k += 3) { const x = g[k], z = g[k + 2]; if (from && (x - from.x) * this._dx(a, S) + (z - from.z) * this._dz(a, S) < 0) continue; if (to && (x - to.x) * this._dx(a, G) + (z - to.z) * this._dz(a, G) > 0) continue; out.push([x, z, g[k + 1]]); } } out.push([G.x, G.z, G.y]); return out;
  }
  _dx(a, q) { return (this.X[q.p + 1] - this.X[q.p]) * (a & 1 ? -1 : 1); } _dz(a, q) { return (this.Z[q.p + 1] - this.Z[q.p]) * (a & 1 ? -1 : 1); }

  // reach([x, z], metres) -> walking distance to every node within reach, as a filled table; ask it with dist(x, z). One search serves many stops.
  reach(a, max, o = {}) {
    const S = this._near(a[0], a[1], o.max || 400, 2, {}, -1, this.walkPart.main); if (!S) return null; const { X, Z, nK, eA, eB, eC, eF, eLen, nS, nA, tie } = this, D = this._reachD?.pop() || new Float32Array(this.nn), seen = []; D.fill(Infinity); this.hn = 0; const off = S.d;
    for (let d = 0; d < 2; d++) { const n = d ? eA[S.e] : eB[S.e], g = this._part(S, d) + off; if (g < D[n]) { D[n] = g; this._push(g, n); } }
    while (this.hn) { const n = this._pop(), g = this.topK; if (g > D[n] + 0.01) continue; if (g > max) break; seen.push(n); for (let q = nS[n], qe = nS[n + 1]; q < qe; q++) { const b = nA[q], f = b >> 1; if (!(eF[f] & 2)) continue; const m = b & 1 ? eA[f] : eB[f], v = g + eLen[f]; if (v < D[m]) { D[m] = v; this._push(v, m); } } const l = tie.get(n); if (l) for (let i = 0; i < l.length; i += 2) { const v = g + l[i + 1]; if (v < D[l[i]]) { D[l[i]] = v; this._push(v, l[i]); } } }
    const self = this, h = {}; return { from: a, max, dist(x, z, snap = 120) { const q = self._near(x, z, snap, 2, h, -1, self.walkPart.main); if (!q) return Infinity; let r = Math.min(D[eB[q.e]] + self._part(q, 0), D[eA[q.e]] + self._part(q, 1)); if (q.e === S.e) r = Math.min(r, off + Math.abs(self._part(q, 0) - self._part(S, 0))); return r + q.d; }, free() { (self._reachD = self._reachD || []).push(D); } };
  }

  // ------------------------------------------------------------------ lanes
  // points of an arc moved sideways by `off` metres (right positive), cut back by r0 and r1 metres at its ends: [x, y, z, ...] in travel order
  _offset(a, off, r0 = 0, r1 = 0) {
    const { X, Z, Y, e0, e1 } = this, e = a >> 1, d = a & 1, inc = d ? -1 : 1, k0 = d ? e1[e] : e0[e], n = e1[e] - e0[e] + 1, L = this.eLen[e]; if (r0 + r1 > L - 0.5) { const m = Math.max(0, (L - 0.5) / (r0 + r1)); r0 *= m; r1 *= m; } const out = []; let s = 0, end = L - r1;
    const put = (x, z, y, tx, tz, m) => out.push(x - tz * off * m, y / 8, z + tx * off * m); let px = 0, pz = 0;
    for (let i = 0; i < n; i++) {
      const k = k0 + inc * i, x = X[k], z = Z[k]; let nx = px, nz = pz, l = 0; if (i < n - 1) { const q = k + inc; nx = X[q] - x; nz = Z[q] - z; l = Math.hypot(nx, nz) || 1e-6; nx /= l; nz /= l; } if (i === 0) { px = nx; pz = nz; }
      if (s >= r0 && s <= end) { let tx = px + nx, tz = pz + nz; const tl = Math.hypot(tx, tz); let m = 1; if (tl > 0.3) { tx /= tl; tz /= tl; m = Math.min(1.6, 1 / Math.max(0.5, tx * nx + tz * nz)); } else { tx = nx; tz = nz; } put(x, z, Y[k], tx, tz, m); }
      if (i < n - 1) { const q = k + inc; for (const c of [r0, end]) if (c > s + 1e-3 && c < s + l - 1e-3) { const u = (c - s) / l; put(x + nx * (c - s), z + nz * (c - s), Y[k] + (Y[q] - Y[k]) * u, nx, nz, 1); } } s += l; px = nx; pz = nz;
    }
    if (out.length < 6) { const m = Math.min(L, Math.max(0, (r0 + end) / 2)); return this._at(a, m, off, out); } return out;
  }
  _at(a, s, off, out) { const { X, Z, Y, e0, e1 } = this, e = a >> 1, d = a & 1, inc = d ? -1 : 1; let k = d ? e1[e] : e0[e]; const last = d ? e0[e] : e1[e]; let c = 0; while (k !== last) { const q = k + inc, dx = X[q] - X[k], dz = Z[q] - Z[k], l = Math.hypot(dx, dz) || 1e-6; if (c + l >= s || q === last) { const u = Math.max(0, Math.min(1, (s - c) / l)), tx = dx / l, tz = dz / l; out.length = 0; for (const v of [Math.max(0, u - 0.25 / l), Math.min(1, u + 0.25 / l)]) out.push(X[k] + dx * v - tz * off, (Y[k] + (Y[q] - Y[k]) * v) / 8, Z[k] + dz * v + tx * off); return out; } c += l; k = q; } return out; }
  // on the inside of a sharp bend a line moved sideways can run back over itself: those points go
  _unfold(q) { for (let k = 3; k + 5 < q.length; ) { const ax = q[k] - q[k - 3], az = q[k + 2] - q[k - 1], bx = q[k + 3] - q[k], bz = q[k + 5] - q[k + 2]; if (ax * bx + az * bz < 0) { q.splice(k, 3); k = Math.max(3, k - 3); } else k += 3; } return q; }
  _radius(n) { return this.nS[n + 1] - this.nS[n] > 2 ? (this.J[this.nK[n]] || 16) / 8 : 0; }
  // how many lanes an arc has, and how far lane i lies from the middle of the road (negative = left of travel)
  // the width that is really paved on edge e: where houses crowd a street the kerbs come closer, on both sides alike
  wide(e) { const M = this._wide || (this._wide = new Float32Array(this.eL.length)); if (M[e]) return M[e]; const o = this.eL[e] * 7, w = this.lh[o + 3]; let m = w; if (this.CL && this.lh[o] <= 5 && !this.lh[o + 2]) for (let k = this.e0[e]; k <= this.e1[e]; k++) if (this.CL[k]) m = Math.min(m, (this.CL[k] / 8 - 0.15) * 2); return (M[e] = Math.max(m, Math.min(w, this.lh[o] <= 3 ? 5 : 2.6))); }
  laneCount(a, t) { const o = this.eL[a >> 1] * 7, c = this.lh[o], open = this.open(t)[this.eR[a >> 1]]; if (!((open >> (a & 1)) & 1) || !(this.eF[a >> 1] & 1)) return 0; const W0 = this.wide(a >> 1), W = open === 3 ? W0 / 2 : W0; return c >= 4 ? 1 : Math.max(1, Math.min(4, Math.floor((W + 0.45) / 3.2))); }
  laneOffset(a, i, n, t) { const w = this.wide(a >> 1), both = this.open(t)[this.eR[a >> 1]] === 3, W = both ? w / 2 : w, lw = W / n; return -(w / 2) + lw * (i + 0.5); }
  // lane(arc, i, t) -> { arc, i, n, line, c, w, off, v (m/s), p: Float32Array [x,y,z,...], s: Float32Array metres, len, stop, sig, from, to }. Kept once made (until the one-way hour flips).
  lane(a, i = 0, t) {
    const n = this.laneCount(a, t); if (!n) return null; i = Math.min(i, n - 1); const code = this.open(t)[this.eR[a >> 1]], key = a * 64 + i * 4 + code; const M = (this._lanes = this._lanes || new Map()); let l = M.get(key); if (l) return l; if (M.size > 6000) M.clear();
    const e = a >> 1, d = a & 1, from = d ? this.eB[e] : this.eA[e], to = d ? this.eA[e] : this.eB[e], off = this.laneOffset(a, i, n, t), c = this.eC[e]; const r0 = this._radius(from), r1 = this._radius(to), E = this.eLen[e], p = Float32Array.from(this._unfold(E - r0 - r1 < 1.5 ? this._at(a, Math.max(0, Math.min(E, (r0 + E - r1) / 2)), off, []) : this._offset(a, off, r0, r1))), s = new Float32Array(p.length / 3); for (let k = 1; k < s.length; k++) s[k] = s[k - 1] + Math.hypot(p[k * 3] - p[k * 3 - 3], p[k * 3 + 2] - p[k * 3 - 1]);
    const len = s[s.length - 1], sg = this.arcSig ? this.arcSig.get(a) : null; l = { arc: a, i, n, line: this.eL[e], c, w: this.wide(e), off, v: V0[c] * KMH, p, s, len, stop: Math.max(0, len - (sg ? 1.6 : 0.8)), sig: sg ? sg[0] : -1, grp: sg ? sg[1] : 0, from, to, yield: !sg && this.nS[to + 1] - this.nS[to] > 2 && this.nC[to] < c }; M.set(key, l); return l;
  }
  // lanes(line, t) -> every lane of a line, both ways, junction piece by junction piece
  lanes(line, t) { const r = []; for (const a of this.arcsOf(line)) for (const q of [a, a + 1]) { const n = this.laneCount(q, t); for (let i = 0; i < n; i++) r.push(this.lane(q, i, t)); } return r; }
  // next(arc, t) -> arcs a car may take after this one: [{ arc, turn: 'straight' | 'left' | 'right' | 'back', dot }], best first
  next(a, t) {
    const { nS, nA, eA, eB, eD, eF, eR } = this, O = this.open(t), e = a >> 1, d = a & 1, n = d ? eA[e] : eB[e], ix = -eD[e * 4 + (d ? 0 : 2)], iz = -eD[e * 4 + (d ? 1 : 3)], r = []; for (let q = nS[n]; q < nS[n + 1]; q++) { const b = nA[q], f = b >> 1, bd = b & 1; if (!(eF[f] & 1) || !((O[eR[f]] >> bd) & 1) || b === (a ^ 1)) continue; const ox = eD[f * 4 + (bd ? 2 : 0)], oz = eD[f * 4 + (bd ? 3 : 1)], dot = (ix * ox + iz * oz) / 16129, left = ox * iz - oz * ix > 0; r.push({ arc: b, dot, turn: dot < -0.85 ? 'back' : dot > 0.72 ? 'straight' : left ? 'left' : 'right' }); }
    if (!r.length && ((O[eR[e]] >> (d ^ 1)) & 1)) r.push({ arc: a ^ 1, dot: -1, turn: 'back' }); return r.sort((x, y) => y.dot - x.dot);
  }
  // connector(laneA, laneB) -> { p: [x,y,z,...], s, len }: smooth curve from the end of one lane to the start of the next. Same shape every time.
  connector(A, B) {
    const M = (this._con = this._con || new Map()), key = A.arc * 8 + A.i + '>' + (B.arc * 8 + B.i); let c = M.get(key); if (c) return c; if (M.size > 6000) M.clear(); const p = [], a = A.p, b = B.p, n = a.length; const ux = a[n - 3] - a[n - 6], uz = a[n - 1] - a[n - 4], ul = Math.hypot(ux, uz) || 1, gx = b[0] - a[n - 3], gz = b[2] - a[n - 1], g = Math.hypot(gx, gz), wx = b[3] - b[0], wz = b[5] - b[2];
    if (g < 6 && (ux * gx + uz * gz) / ul < g * 0.6 && ux * wx + uz * wz > 0.3 * ul * Math.hypot(wx, wz)) p.push(b[0], b[1], b[2], b[0], b[1], b[2]); // the next lane begins beside or behind the end of this one: straight over to it, no hook
    else { curve(p, a[n - 3], a[n - 2], a[n - 1], ux, uz, b[0], b[1], b[2], wx, wz); this._unfold(p); } const s = new Float32Array(p.length / 3); for (let k = 1; k < s.length; k++) s[k] = s[k - 1] + Math.hypot(p[k * 3] - p[k * 3 - 3], p[k * 3 + 2] - p[k * 3 - 1]); c = { p: Float32Array.from(p), s, len: s[s.length - 1] }; M.set(key, c); return c;
  }
  // drive(arcs, { lane, t, from, to }) -> { pts: [[x, z, y]], len, stops: [[s, signal, group]] }: one smooth driving line through a list of arcs, in lane `lane` (0 = kerb). Used for buses, autos and taxis.
  drive(arcs, o = {}) {
    const P = [], marks = [], t = o.t; const list = arcs.filter((a) => a >= 0); const pieces = [];
    for (let i = 0; i < list.length; i++) { const a = list[i], e = a >> 1, d = a & 1; const open = this.open(t)[this.eR[e]]; let n = this.laneCount(a, t); let off; if (n) off = this.laneOffset(a, Math.min(o.lane || 0, n - 1), n, t); else off = -this.wide(e) / 4; if (this.eC[e] >= 4 && open === 3) off = -Math.min(1.5, this.wide(e) / 4); const from = d ? this.eB[e] : this.eA[e], to = d ? this.eA[e] : this.eB[e]; const turnIn = i ? this._bend(list[i - 1], a) : 0, turnOut = i < list.length - 1 ? this._bend(a, list[i + 1]) : 0; const r0 = i ? Math.max(turnIn > 0.25 ? 3 : 0, turnIn > 0.05 ? this._radius(from) : 0) : 0, r1 = i < list.length - 1 ? Math.max(turnOut > 0.25 ? 3 : 0, turnOut > 0.05 ? this._radius(to) : 0) : 0; pieces.push({ a, g: this.eLen[e] < 1.4 * (r0 + r1) && i && i < list.length - 1 ? null : this._offset(a, off, r0, r1), sig: this.arcSig && this.arcSig.get(a) }); }
    let prev = null; for (const q of pieces) { const g = q.g; if (g) { if (prev) { const n = prev.length, gap = Math.hypot(prev[n - 3] - g[0], prev[n - 1] - g[2]); if (gap > 0.4) curve(P, prev[n - 3], prev[n - 2], prev[n - 1], prev[n - 3] - prev[n - 6], prev[n - 1] - prev[n - 4], g[0], g[1], g[2], g[3] - g[0], g[5] - g[2], true); } for (const v of g) P.push(v); prev = g; } if (q.sig) marks.push([P.length / 3 - 1, q.sig[0], q.sig[1]]); }
    const pts = [], S = []; let len = 0; for (let k = 0; k < P.length; k += 3) { const l = pts[pts.length - 1]; const d = l ? Math.hypot(P[k] - l[0], P[k + 2] - l[1]) : 1; if (l && d < 0.15) { S.push(len); continue; } if (l) len += d; pts.push([P[k], P[k + 2], P[k + 1]]); S.push(len); } return { pts, len, stops: marks.map(([k, a, b]) => [Math.max(0, S[Math.max(0, k)] - 1.5), a, b]) };
  }
  _bend(a, b) { const D = this.eD, e = a >> 1, d = a & 1, f = b >> 1, g = b & 1; return 1 - (-D[e * 4 + (d ? 0 : 2)] * D[f * 4 + (g ? 2 : 0)] - D[e * 4 + (d ? 1 : 3)] * D[f * 4 + (g ? 3 : 1)]) / 16129; } // 0 = straight on, 1 = right angle, 2 = back

  // ------------------------------------------------------------------ traffic lights
  // streets.signals: [x, z, reach, cycle, shift, e?]. Every arc that enters the circle gets a group; groups have green one after the other.
  setStreets(streets) {
    this.streets = streets; const { X, Z, nK, nn, eA, eB, eF, eC, nS, nA, eD } = this; this.arcSig = new Map(); const nSig = (this.nSig = new Uint8Array(nn)); this.signals = [];
    const cell = new Map(); for (let v = 0; v < nn; v++) if (this.nC[v] <= 4 && this.Y[nK[v]] < 20) { /* flyovers have no lights */ const c = ((X[nK[v]] + HALF) >> 6) * 1000 + ((Z[nK[v]] + HALF) >> 6); let l = cell.get(c); if (!l) cell.set(c, (l = [])); l.push(v); }
    (streets.signals || []).forEach((q, i) => {
      const [x, z, R, cycle, shift] = q, inside = new Set(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const v of cell.get((((x + HALF) >> 6) + a) * 1000 + ((z + HALF) >> 6) + b) || []) if (Math.hypot(X[nK[v]] - x, Z[nK[v]] - z) <= R) { inside.add(v); nSig[v] = 1; } const arms = [];
      for (const v of inside) for (let k = nS[v]; k < nS[v + 1]; k++) { const out = nA[k], arc = out ^ 1, e = arc >> 1, tail = arc & 1 ? eB[e] : eA[e]; if (inside.has(tail) || !(eF[e] & 1) || eC[e] > 4) continue; const d = arc & 1, ix = -eD[e * 4 + (d ? 0 : 2)] / 127, iz = -eD[e * 4 + (d ? 1 : 3)] / 127; arms.push({ arc, ang: Math.atan2(ix, iz), c: eC[e] }); }
      // group the arms: facing pairs share a green. The widest road sets the first axis.
      arms.sort((p, r) => p.c - r.c || p.arc - r.arc); const axes = []; for (const m of arms) { const u = ((m.ang % Math.PI) + Math.PI) % Math.PI; let g = axes.findIndex((w) => Math.abs(((u - w + Math.PI * 1.5) % Math.PI) - Math.PI / 2) < 0.62); if (g < 0) { if (axes.length < 3) { axes.push(u); g = axes.length - 1; } else g = 1; } m.g = g; this.arcSig.set(m.arc, [i, g]); }
      this.signals.push({ i, x, z, r: R, cycle, shift, groups: Math.max(1, axes.length), axes, arms, e: q[5] || 0 });
    });
  }
  // light(i, group, t) -> 'g' | 'a' | 'r'; also sets this.left, the seconds until that light changes (for countdown boards)
  light(i, g, t) { const S = this.signals[i]; if (!S || S.groups < 2) { this.left = 0; return 'g'; } const w = phase(S.groups), u = ((((t + S.shift) % S.cycle) + S.cycle) % S.cycle) / S.cycle; const a = w[g] * S.cycle, b = w[g + 1] * S.cycle - 6, x = u * S.cycle; this.span = b - a; if (x >= a && x < b) { this.left = b - x; return 'g'; } if (x >= b && x < b + 4) { this.left = b + 4 - x; return 'a'; } this.left = x < a ? a - x : S.cycle - x + a; return 'r'; }
}
// The packed city leaves out roads tagged as tunnels or below ground (underpasses at Ultadanga and Dum Dum station, some mistagged lanes).
// streets.links brings them back for routing: [class, oneway, width, name, [x, z, x, z, ...]]. They become extra lines after the city's own; nothing is drawn for them.
function withLinks(info, links) {
  const L = info.lines, n0 = L.x.length, l0 = L.lh.length; let np = 0; for (const q of links) np += q[4].length / 2; const grow = (a, n) => { const b = new a.constructor(n); b.set(a); return b; };
  const x = grow(L.x, n0 + np), z = grow(L.z, n0 + np), y = grow(L.y, n0 + np), j = grow(L.j, n0 + np), lh = grow(L.lh, l0 + links.length * 7), names = info.names.slice(); let k = n0, o = l0;
  for (const [c, one, w, name, p] of links) { let id = name ? names.indexOf(name) : 0; if (id < 0) { id = names.length; names.push(name); } lh.set([c, one, 0, w, id, k, p.length / 2], o); o += 7; for (let i = 0; i < p.length; i += 2) { x[k] = p[i]; z[k++] = p[i + 1]; } } const c = grow(L.c || new Uint8Array(n0), n0 + np); c.fill(255, n0); return { x, z, y, j, c, lh, names };
}
// share of the cycle for each group: the main road gets most
const PH = [null, [0, 1], [0, 0.56, 1], [0, 0.44, 0.74, 1]], phase = (n) => PH[n];
// when a vehicle reaching signal S (from streets.json: [x, z, r, cycle, shift, e, groups]) at time t in group g may go: t itself on green, else the next green
export function greenAt(cycle, shift, groups, g, t) { if (groups < 2) return t; const w = PH[groups], u = (((t + shift) % cycle) + cycle) % cycle, a = w[g] * cycle, b = w[g + 1] * cycle - 4; return u >= a && u < b ? t : t + (u < a ? a - u : cycle - u + a); }

// Hermite curve between two headings, about one point per 1.2 m; `inner` leaves out both end points
function curve(P, x0, y0, z0, dx0, dz0, x1, y1, z1, dx1, dz1, inner) { const l0 = Math.hypot(dx0, dz0) || 1, l1 = Math.hypot(dx1, dz1) || 1, D = Math.hypot(x1 - x0, z1 - z0); dx0 /= l0; dz0 /= l0; dx1 /= l1; dz1 /= l1; const m = D * (1.05 + 0.35 * Math.max(0, 1 - (dx0 * dx1 + dz0 * dz1))), n = Math.max(2, Math.min(24, Math.ceil(D / 1.2))); for (let i = inner ? 1 : 0; i <= n - (inner ? 1 : 0); i++) { const t = i / n, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = 3 * t2 - 2 * t3, d = t3 - t2; P.push(a * x0 + b * m * dx0 + c * x1 + d * m * dx1, y0 + (y1 - y0) * c, a * z0 + b * m * dz0 + c * z1 + d * m * dz1); } }

// Bengali names of main roads that the map leaves out (public street names, standard spelling)
const BN = {};
export default Roads;
