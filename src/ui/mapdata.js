// Everything the paper map draws and finds, made once from the running city: roads cut into blocks, streets joined into whole names, water, parks, lines and stations, places, search.
import { AREAS, SIGHTS } from './mapnames.js';

export const HALF = 16384, B = 1024, NB = 32; // road blocks of 1024 m
const PB = 4096, PN = 8, GROUP = { 0: 'lawn', 1: 'sport', 2: 'pond', 3: 'wet', 4: 'wood', 5: 'lawn', 6: 'plaza', 7: 'grave', 8: 'yard', 9: 'lawn', 10: 'apron', 11: 'sand' };
const clampI = (v, n) => (v < 0 ? 0 : v >= n ? n - 1 : v), pause = () => new Promise((r) => setTimeout(r, 0));
const RAIL = { north: ['Sealdah Main line'], bangaon: ['Bangaon line'], south: ['Sealdah South line'], budge: ['Budge Budge line'], circular: ['Circular Railway'], dankuni: ['Dankuni line'], howrah: ['Howrah Main line'], ser: ['Kharagpur line'] }, LCOL = { rail: '#3F4668', tram: '#2F7D55', ferry: '#2E7FA3', bus: '#2468B0', auto: '#1E8E4E' }, cap = (t) => String(t || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const NEAR = { food: ['food', 'fast_food', 'bakery'], tea: ['tea', 'cafe'], medicine: ['pharmacy'], atm: ['atm'], toilet: ['toilet'], bed: ['hostel', 'hotel'], groceries: ['grocery', 'market'], sweets: ['sweets'] };
export const WORD = { food: 'Eating house', fast_food: 'Rolls and snacks', bakery: 'Bakery', tea: 'Tea stall', cafe: 'Café', pharmacy: 'Medicine shop', atm: 'ATM', toilet: 'Public toilet', hostel: 'Hostel or mess', hotel: 'Hotel', grocery: 'Grocer', market: 'Market', sweets: 'Sweet shop' };

export class MapData {
  constructor(g) { this.g = g; this.ready = false; this.areas = []; this.lines = []; this.stops = []; this.bus = []; this.town_ = []; this.cats = []; this.poi = []; this.sights = []; this.hx = new Map(); }
  // step by step, so that the first opening never freezes the picture for more than a blink
  load(on) { return this.busy || (this.busy = this.make(on).then(() => { this.ready = true; return this; })); }
  async make(on = () => {}) {
    const city = this.g.city || (this.g.world && this.g.world.city), I = (this.info = city.info); this.city = city; const J = (f) => city.job('../ui/mapjob.js', f, {}).catch((e) => { console.warn('map', f, e); return null; }), jobs = Promise.all([J('river'), J('lands')]);
    this.cut(I.lines); on(0.3); await pause(); this.join(I); on(0.5); await pause(); this.places(I); this.tone(I); on(0.6); await this.transit(); on(0.7); const [r, l] = await jobs; if (r) { const p = (this.water = new Path2D()); let o = 0; for (const n of r.n) { p.moveTo(r.p[o], r.p[o + 1]); for (let k = 1; k < n; k++) p.lineTo(r.p[o + 2 * k], r.p[o + 2 * k + 1]); p.closePath(); o += n * 2; } } if (l) this.lands(l); on(1);
  }

  // ---------------------------------------------------------------- roads
  cut(L) {
    const lh = L.lh, X = L.x, Z = L.z, n = lh.length / 7, bk = (this.bk = Array.from({ length: NB * NB }, () => [])); this.L = L; this.pc = new Map();
    for (let i = 0; i < n; i++) { const c = lh[i * 7], s = lh[i * 7 + 5], m = lh[i * 7 + 6]; if (c > 11) continue; let at = -1, k0 = 0; for (let k = 0; k < m - 1; k++) { const b = clampI(Math.floor(((Z[s + k] + Z[s + k + 1]) / 2 + HALF) / B), NB) * NB + clampI(Math.floor(((X[s + k] + X[s + k + 1]) / 2 + HALF) / B), NB); if (b !== at) { if (at >= 0) (bk[at][c] || (bk[at][c] = [])).push(s + k0, s + k); at = b; k0 = k; } } if (at >= 0) (bk[at][c] || (bk[at][c] = [])).push(s + k0, s + m - 1); }
  }
  // the roads of one class in one block, or (b = -1) in the whole city
  roads(b, c) {
    const key = b * 16 + c; let p = this.pc.get(key); if (p !== undefined) return p; const { x: X, z: Z } = this.L; p = null; const add = (Q) => { if (!Q) return; p = p || new Path2D(); for (let i = 0; i < Q.length; i += 2) { p.moveTo(X[Q[i]], Z[Q[i]]); for (let k = Q[i] + 1; k <= Q[i + 1]; k++) p.lineTo(X[k], Z[k]); } };
    if (b < 0) for (const q of this.bk) add(q[c]); else add(this.bk[b][c]); this.pc.set(key, p); return p;
  }
  // One street is many lines in the data. Joins lines of the same name end to end, the straightest way on, and keeps them for labels and search.
  join(I) {
    const { lh, x: X, z: Z } = I.lines, n = lh.length / 7, by = new Map(); for (let i = 0; i < n; i++) { const c = lh[i * 7], w = lh[i * 7 + 4]; if (w && c <= 6) (by.get(w) || by.set(w, []).get(w)).push(i); } this.streets = []; this.byName = new Map();
    for (const [w, Q] of by) {
      const name = I.names[w]; if (!name) continue; const used = new Set(), E = new Map(), K = (x, z) => Math.round(x) + ',' + Math.round(z), put = (k, i) => (E.get(k) || E.set(k, []).get(k)).push(i); for (const i of Q) { const s = lh[i * 7 + 5], e = s + lh[i * 7 + 6] - 1; put(K(X[s], Z[s]), i); put(K(X[e], Z[e]), i); }
      Q.sort((a, b) => lh[b * 7 + 6] - lh[a * 7 + 6]); const S = { name, bn: (I.bn && I.bn[name]) || '', cls: 9, len: 0, P: [] };
      for (const i0 of Q) {
        if (used.has(i0)) continue; used.add(i0); let c = lh[i0 * 7]; const s0 = lh[i0 * 7 + 5], m0 = lh[i0 * 7 + 6], P = []; for (let k = 0; k < m0; k++) P.push(X[s0 + k], Z[s0 + k]);
        for (let side = 0; side < 2; side++) for (let guard = 0; guard < 400; guard++) { const m = P.length, ex = P[m - 2], ez = P[m - 1], dx = ex - P[m - 4], dz = ez - P[m - 3], dl = Math.hypot(dx, dz) || 1; let best = -1, bd = 0.25, rev = 0; for (const j of E.get(K(ex, ez)) || []) { if (used.has(j)) continue; const s = lh[j * 7 + 5], e = s + lh[j * 7 + 6] - 1; for (const r of [0, 1]) { const a = r ? e : s, q = r ? e - 1 : s + 1; if (Math.abs(X[a] - ex) > 1 || Math.abs(Z[a] - ez) > 1) continue; const ux = X[q] - X[a], uz = Z[q] - Z[a], v = (ux * dx + uz * dz) / ((Math.hypot(ux, uz) || 1) * dl); if (v > bd) { bd = v; best = j; rev = r; } } } if (best < 0) { if (side === 0) { const R = []; for (let k = P.length - 2; k >= 0; k -= 2) R.push(P[k], P[k + 1]); P.splice(0, P.length, ...R); } break; } used.add(best); c = Math.min(c, lh[best * 7]); const s = lh[best * 7 + 5], q = lh[best * 7 + 6]; if (rev) for (let k = q - 2; k >= 0; k--) P.push(X[s + k], Z[s + k]); else for (let k = 1; k < q; k++) P.push(X[s + k], Z[s + k]); }
        const m = P.length / 2, x = new Float32Array(m), z = new Float32Array(m), d = new Float32Array(m); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let k = 0; k < m; k++) { x[k] = P[2 * k]; z[k] = P[2 * k + 1]; if (k) d[k] = d[k - 1] + Math.hypot(x[k] - x[k - 1], z[k] - z[k - 1]); x0 = Math.min(x0, x[k]); x1 = Math.max(x1, x[k]); z0 = Math.min(z0, z[k]); z1 = Math.max(z1, z[k]); } const len = d[m - 1]; if (len < 25) continue; S.P.push({ x, z, d, len, c, bb: [x0, z0, x1, z1], S }); S.len += len; S.cls = Math.min(S.cls, c);
      }
      if (S.P.length) { S.P.sort((a, b) => b.len - a.len); this.streets.push(S); this.byName.set(name, S); }
    }
    this.poly = this.streets.flatMap((s) => s.P).sort((a, b) => a.c - b.c || b.len - a.len);
  }

  // ---------------------------------------------------------------- land
  lands(l) { // polygons grouped by kind and by 4 km block
    const G = (this.land = {}); let rp = 0, np = 0, pp = 0; for (let i = 0; i < l.t.length; i++) { const kind = GROUP[l.t[i]]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const s = pp, ns = np; for (let r = 0; r < l.r[i]; r++) { const n = l.n[np++]; if (r === 0) for (let k = 0; k < n; k++) { const x = l.p[pp + 2 * k], z = l.p[pp + 2 * k + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } pp += n * 2; } void rp; if (!kind) continue; const b = clampI(Math.floor(((z0 + z1) / 2 + HALF) / PB), PN) * PN + clampI(Math.floor(((x0 + x1) / 2 + HALF) / PB), PN), q = (G[kind] || (G[kind] = []))[b] || (G[kind][b] = { p: new Path2D(), bb: [1e9, 1e9, -1e9, -1e9] }); let o = s; for (let r = 0; r < l.r[i]; r++) { const n = l.n[ns + r]; q.p.moveTo(l.p[o], l.p[o + 1]); for (let k = 1; k < n; k++) q.p.lineTo(l.p[o + 2 * k], l.p[o + 2 * k + 1]); q.p.closePath(); o += n * 2; } q.bb = [Math.min(q.bb[0], x0), Math.min(q.bb[1], z0), Math.max(q.bb[2], x1), Math.max(q.bb[3], z1)]; }
  }
  // a soft wash under everything: warmer where it is built up, greener where it is not
  tone(I) { const N = I.land.N, s = I.land.d, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data; for (let k = 0; k < N * N; k++) { const b = s[k * 4] / 255, v = s[k * 4 + 1] / 255, a = Math.min(1, b * 1.5), q = Math.min(1, v * 0.9) * (1 - a * 0.8); if (a > q) { d[k * 4] = 226; d[k * 4 + 1] = 196; d[k * 4 + 2] = 150; d[k * 4 + 3] = a * 120; } else { d[k * 4] = 176; d[k * 4 + 1] = 203; d[k * 4 + 2] = 132; d[k * 4 + 3] = q * 130; } } g.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = o.height = N; const k = o.getContext('2d'); k.filter = 'blur(2.2px)'; k.drawImage(c, 0, 0); this.wash = o; }
  // houses near the view, tile by tile, from the worker
  houses(ti) { const h = this.hx.get(ti); if (h) { this.hx.delete(ti); this.hx.set(ti, h); return h.p ? h : null; } if ((this.asking || 0) > 6) return null; this.asking = (this.asking || 0) + 1; this.hx.set(ti, {}); if (this.hx.size > 90) this.hx.delete(this.hx.keys().next().value); this.city.job('../ui/mapjob.js', 'houses', { ti }, true).then((r) => { this.asking--; const p = [new Path2D(), new Path2D(), new Path2D()], all = new Path2D(); let o = 0; for (let i = 0; i < r.n.length; i++) { const n = r.n[i], hgt = r.hq[i] / 2, q = p[hgt > 21 ? 2 : hgt > 11 ? 1 : 0]; for (const t of [q, all]) { t.moveTo(r.p[o], r.p[o + 1]); for (let k = 1; k < n; k++) t.lineTo(r.p[o + 2 * k], r.p[o + 2 * k + 1]); t.closePath(); } o += n * 2; } this.hx.set(ti, { p, all }); this.onHouses && this.onHouses(); }, () => { this.asking--; }); return null; }

  // ---------------------------------------------------------------- lines and stations
  async transit() {
    const D = this.g.data || {}, get = async (u) => { try { const r = await fetch(new URL('../../data/' + u, import.meta.url)); return r.ok ? await r.json() : null; } catch { return null; } }, [T, S] = await Promise.all([D.transit || get('transit.json'), D.streets || get('streets.json')]); if (!T) return this.town(S); const gh = new Map((T.ghats || []).map((q) => [q.id, q]));
    const pth = (P) => { const p = new Path2D(); for (const q of P || []) if (q && q.length) { p.moveTo(q[0][0], q[0][1]); for (let k = 1; k < q.length; k++) p.lineTo(q[k][0], q[k][1]); } return p; };
    for (const kind of ['metro', 'rail', 'tram', 'ferry', 'bus', 'auto']) for (const l of T[kind] || []) {
      const R = RAIL[l.id], st = (l.st || []).map((q, i) => { const w = q.g && gh.get(q.g), p = q.x != null ? [q.x, q.z] : w ? [w.x, w.z] : (q.p && (q.p[0] || q.p[1])) || [0, 0]; return { n: q.n, bn: q.bn || '', hi: q.hi || '', x: p[0], z: p[1], i, p: q.p, g: q.g, gates: q.gates || [] }; });
      this.lines.push({ kind, id: l.id, no: l.no || '', name: R ? R[0] : kind === 'bus' ? 'Bus ' + l.no : l.n || l.no || l.id, bn: l.bn || '', sub: l.ends ? l.ends.join(' to ') : '', col: kind === 'metro' ? l.col : LCOL[kind], P: kind === 'metro' || kind === 'rail' ? pth([l.dir[0]]) : kind === 'tram' ? pth(l.dir) : null, dir: l.dir, st, raw: l });
    }
    // one station that several lines share becomes one mark
    for (const l of this.lines) { if (l.kind === 'bus' || l.kind === 'auto') continue; for (const s of l.st) { const q = this.stops.find((k) => k.kind === l.kind && ((k.g && k.g === s.g) || (k.n === s.n && Math.hypot(k.x - s.x, k.z - s.z) < 900) || Math.hypot(k.x - s.x, k.z - s.z) < (l.kind === 'tram' ? 60 : 150))); if (q) { if (!q.lines.includes(l)) q.lines.push(l); } else this.stops.push({ ...s, kind: l.kind, lines: [l] }); } }
    for (const q of T.ghats || []) if (!this.stops.some((s) => s.g === q.id)) this.stops.push({ kind: 'ferry', n: q.n, bn: q.bn || '', x: q.x, z: q.z, g: q.id, lines: [], gates: [] }); this.town(S);
  }
  // bus stops and the public places people steer by
  town(S) {
    if (!S) return; const by = new Map(this.lines.filter((l) => l.kind === 'bus').map((l) => [l.no, l])); this.bus = []; for (const q of S.stops || []) { const lines = (q.r || []).map((r) => by.get(r)).filter(Boolean); if (lines.length) this.bus.push({ kind: 'bus', n: q.n, bn: q.bn || '', x: q.x, z: q.z, yaw: q.yaw, lines, gates: [] }); }
    const near = (q) => this.sights.some((s) => Math.hypot(s.x - q.x, s.z - q.z) < 130) || this.stops.some((s) => s.n === q.n); this.town_ = (S.places || []).filter((q) => !near(q)).map((q) => ({ kind: 'place', k: q.k, n: q.n, bn: q.bn || '', x: q.x, z: q.z })); this.cats = S.cats || []; this.poi = S.poi || [];
  }
  // the nearest shops and services of a sort: near('tea', [x, z]) -> entities, closest first
  near(kinds, at, n = 12) { const K = NEAR[kinds] || [kinds], ids = K.map((k) => this.cats.indexOf(k)), out = []; for (const q of this.poi || []) if (ids.includes(q[2])) { const d = Math.hypot(q[0] - at[0], q[1] - at[1]); if (d < 3500) out.push([d, q]); } out.sort((a, b) => a[0] - b[0]); return out.slice(0, n).map(([, q]) => ({ kind: 'shop', k: this.cats[q[2]], n: WORD[this.cats[q[2]]] || cap(this.cats[q[2]]), bn: '', x: q[0], z: q[1] })); }

  // ---------------------------------------------------------------- places
  places(I) {
    const seen = new Set(); for (const q of I.pois || []) { const A = AREAS[q.n]; if (A && !seen.has(q.n)) { seen.add(q.n); this.areas.push({ n: A[0], bn: A[1], rank: A[2], x: q.x, z: q.z, kind: 'area' }); } } this.sights = SIGHTS.map(([n, bn, x, z, pic, rank]) => ({ n, bn, x, z, pic, rank, kind: 'sight' }));
    for (const q of I.pois || []) if (/^(suburb|neighbourhood|town)$/.test(q.k) && !AREAS[q.n] && /^[A-Z][a-z]/.test(q.n) && !/Block|( North| South| East| West| \d+)$|^(City College|Circular Canal|Tiretta|Jagganath Ghat|Howrah Maidan|Ho Chi Minh Sarani|Ripon Street|Kala Bagan|Dharmatala Pachuria|Hat Gachha|Poroshpathor Regency|Machua Bazar)$/.test(q.n)) this.areas.push({ n: q.n, bn: '', rank: 4, x: q.x, z: q.z, kind: 'area' });
  }
  // things of his own life: bed, work, places the story has named
  mine() {
    const g = this.g, s = g.s || {}, out = [], H = s.home || s.stay, get = (L, id) => { try { return L && L.get ? L.get(id) : null; } catch { return null; } }; const h = H && get(g.sim && g.sim.homes, H.id); if (h) out.push({ kind: 'home', n: h.name, bn: h.bn, x: h.x, z: h.z, rank: 0 }); const j = s.job && get(g.sim && g.sim.jobsInfo, s.job.id), jp = j && (j.p || (j.x != null ? [j.x, j.z] : null)); if (jp) out.push({ kind: 'work', n: j.title || j.name, bn: j.bn || j.bengali || '', x: jp[0], z: jp[1], rank: 0 }); return out;
  }
  // ---------------------------------------------------------------- finding
  find(q, at = [0, 0]) {
    const f = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’'.\-]/g, '').replace(/\bstreet\b/g, 'st').replace(/\broad\b/g, 'rd').replace(/\bavenue\b/g, 'ave').replace(/\s+/g, ' ').trim(), k = f(q); if (k.length < 1) return []; const out = [], seen = new Set();
    const test = (e, base) => { const n = f(e.n), b = e.bn || ''; let v = -1; if (n === k || b === q) v = 100; else if (n.startsWith(k) || b.startsWith(q)) v = 70; else if (n.includes(' ' + k)) v = 50; else if (k.length > 2 && (n.includes(k) || (b && b.includes(q)))) v = 30; else if (k.length > 3) { let i = 0; for (const c of n) if (c === k[i]) i++; if (i === k.length && n.length < k.length * 1.6) v = 12; } if (v < 0) return; const id = e.kind + n + Math.round(e.x / 400); if (seen.has(id)) return; seen.add(id); out.push([v + base - Math.min(14, Math.hypot(e.x - at[0], e.z - at[1]) / 900), e]); };
    for (const e of this.mine()) test(e, 30); for (const e of this.stops) test(e, e.kind === 'metro' ? 16 : e.kind === 'rail' ? 14 : 6); for (const e of this.sights) test(e, 15); for (const e of this.areas) test(e, e.rank < 4 ? 12 : 0); for (const e of this.town_) test(e, 10); { const done = new Set(); for (const e of this.bus) { if (done.has(e.n)) continue; done.add(e.n); const L = this.bus.filter((q) => q.n === e.n); test(L.length > 1 ? L.reduce((a, b) => (Math.hypot(a.x - at[0], a.z - at[1]) < Math.hypot(b.x - at[0], b.z - at[1]) ? a : b)) : e, -4); } } for (const l of this.lines) if ((l.kind === 'bus' || l.kind === 'tram') && l.st.length) { const c = l.st.reduce((a, b) => (Math.hypot(a.x - at[0], a.z - at[1]) < Math.hypot(b.x - at[0], b.z - at[1]) ? a : b)); test({ kind: 'line', n: l.name, bn: l.bn, x: c.x, z: c.z, line: l, lines: [] }, 9); } for (const S of this.streets) { const p = S.P[0], m = this.along(p, p.len / 2); test({ kind: 'street', n: S.name, bn: S.bn, x: m[0], z: m[1], S }, Math.max(0, 8 - S.cls * 1.5)); }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 24).map((e) => e[1]);
  }
  along(p, d) { let a = 0, b = p.d.length - 1; d = Math.max(0, Math.min(p.len, d)); while (b - a > 1) { const m = (a + b) >> 1; if (p.d[m] <= d) a = m; else b = m; } const u = (d - p.d[a]) / (p.d[b] - p.d[a] || 1); return [p.x[a] + (p.x[b] - p.x[a]) * u, p.z[a] + (p.z[b] - p.z[a]) * u]; }
  // what is under a finger: nearest mark within r metres, else the nearest named street
  at(x, z, r, onlyStreet) { let best = null, bd = r; const T = (e, w = 1) => { const d = Math.hypot(e.x - x, e.z - z) * w; if (d < bd) { bd = d; best = e; } }; if (!onlyStreet) { this.mine().forEach((e) => T(e, 0.7)); this.stops.forEach((e) => T(e, e.kind === 'metro' ? 0.8 : 1)); this.sights.forEach((e) => T(e, 0.9)); this.town_.forEach((e) => T(e)); if (r < 30) this.bus.forEach((e) => T(e, 1.2)); } if (best) return best; let q = null, qd = r * 0.8; for (const p of this.poly) { if (x < p.bb[0] - qd || x > p.bb[2] + qd || z < p.bb[1] - qd || z > p.bb[3] + qd) continue; for (let k = 0; k < p.x.length - 1; k++) { const ax = p.x[k], az = p.z[k], bx = p.x[k + 1] - ax, bz = p.z[k + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))), d = Math.hypot(ax + bx * t - x, az + bz * t - z); if (d < qd) { qd = d; q = { kind: 'street', n: p.S.name, bn: p.S.bn, x: ax + bx * t, z: az + bz * t, S: p.S }; } } } return q || { kind: 'point', n: 'A point on the map', bn: '', x, z }; }
}
