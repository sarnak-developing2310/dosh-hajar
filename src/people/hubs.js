// Where people gather, and why: stops, stations, the gates of colleges, schools and hospitals, temples, markets, halls, parks, and the corners of quiet lanes.
// Built from the city's own map (data/streets.json, data/transit.json). Every place has a number of people for the hour, and they stand where there is room:
// in a row at the kerb, one behind the other at an auto stand, in small circles at a college gate. They come from the pavement, wait, board, or walk on.
import { hourAt, dayAt } from '../sim/clock.js';
import { calDay } from '../sim/calendar.js';
import { PLACES } from '../sim/crowd_curves.js';
import { TYPE } from '../sim/street_types.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), up = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, win = (a, b, c, d, x) => up(a, b, x) * (1 - up(c, d, x));
// d: h hour, w working day 0..1, sch school day, dow weekday
const RUSH = (d) => 0.2 * win(5, 7, 21.5, 23, d.h) + d.w * (0.8 * win(7.6, 8.8, 10.6, 11.6, d.h) + 0.85 * win(16.3, 17.3, 20, 21.4, d.h) + 0.2 * win(11, 12, 15, 17, d.h)) + (1 - d.w) * 0.35 * win(9, 11, 19.5, 21.5, d.h);
const OUT = (d) => (d.dow === 0 || d.dow === 6 || d.pub ? 1 : 0.65);

// n people when f says 1, far: how far the pavement may be from the dot on the map, pull: how much thicker the stream of walkers gets there, form: how they stand
const KIND = {
  bus: { n: 6, far: 14, pull: 0.5, form: 'kerb', f: RUSH }, tram: { n: 5, far: 14, pull: 0.3, form: 'kerb', f: RUSH }, auto: { n: 6, far: 18, pull: 0.3, form: 'queue', f: RUSH },
  prepaid: { n: 8, far: 26, pull: 0.6, form: 'queue', f: (d) => 0.3 + 0.7 * RUSH(d), who: ['family', 'office_man', 'visitor', 'householder'] },
  metro: { n: 7, far: 28, pull: 1.6, form: 'mixed', f: RUSH }, rail: { n: 18, far: 60, pull: 2.4, form: 'mixed', f: (d) => 0.3 * win(4, 5.5, 22.5, 24, d.h) + 0.7 * RUSH(d), who: [null, null, null, 'family', 'porter', 'vendor_f'] }, ferry: { n: 7, far: 42, pull: 1, form: 'mixed', f: RUSH },
  college: { n: 14, far: 80, pull: 1.3, form: 'knots', f: (d) => (d.dow === 0 ? 0 : d.dow === 6 ? 0.5 : d.w) * win(9.4, 10.4, 17, 18.8, d.h), who: ['student', 'student_f'] },
  school: { n: 13, far: 48, pull: 0.7, form: 'knots', f: (d) => d.sch * Math.max(win(9.6, 10, 10.7, 11, d.h), win(15.6, 16, 16.9, 17.4, d.h), 0.5 * win(6.6, 7, 7.8, 8.3, d.h)), who: ['school_boy', 'school_girl', 'parent', 'parent'] },
  hospital: { n: 10, far: 80, pull: 0.6, form: 'mixed', f: (d) => 0.15 + 0.85 * win(7, 9, 19, 21.5, d.h), who: ['patient_family', 'patient_family', 'patient_family', 'nurse', 'office_man'] },
  temple: { n: 12, far: 70, pull: 1.3, form: 'mixed', f: (d) => Math.max(win(5, 6.5, 11, 12.8, d.h), win(16.6, 17.8, 20, 21.2, d.h)) * (d.dow === 2 || d.dow === 6 ? 1 : 0.7), who: ['worshipper', 'worshipper', 'grandmother', 'family', 'priest', 'vendor_f'] },
  shrine: { n: 4, far: 24, pull: 0.2, form: 'mixed', f: (d) => Math.max(win(5.4, 6.4, 9.6, 11, d.h), win(17.2, 18, 19.6, 20.8, d.h)), who: ['worshipper', 'grandmother', 'housewife'] },
  mosque: { n: 14, far: 40, pull: 0.8, form: 'mixed', f: (d) => 0.12 * win(4.5, 6, 20, 21, d.h) + (d.dow === 5 ? 1 : 0.2) * win(12.2, 12.7, 13.9, 14.6, d.h) + 0.25 * win(17.4, 17.8, 19.4, 20, d.h), who: ['householder', 'shopkeeper', 'young_man', 'grandfather'] },
  church: { n: 8, far: 40, pull: 0.2, form: 'knots', f: (d) => (d.dow === 0 ? win(8, 8.8, 11, 12, d.h) : 0.1 * win(9, 10, 17, 18, d.h)), who: ['family', 'office_man', 'grandmother'] },
  market: { n: 14, far: 80, pull: 2, form: 'mixed', f: (d) => Math.max(win(5.4, 6.8, 11, 13, d.h), 0.9 * win(15.8, 17.4, 20.2, 21.6, d.h), 0.35 * win(9, 11, 16, 18, d.h)), who: ['housewife', 'householder', 'shopper', 'shopper', 'porter', 'vendor_f', 'domestic_worker'] },
  hall: { n: 11, far: 48, pull: 0.6, form: 'knots', f: (d) => OUT(d) * win(14.5, 17.4, 20.4, 22, d.h), who: ['couple', 'young_man', 'young_woman', 'family'] },
  mall: { n: 9, far: 70, pull: 0.8, form: 'knots', f: (d) => OUT(d) * win(11, 16.6, 20.6, 22, d.h), who: ['shopper', 'young_man', 'young_woman', 'family'] },
  office: { n: 9, far: 60, pull: 0.9, form: 'knots', f: (d) => d.w * Math.max(win(8.8, 9.5, 10.4, 11.1, d.h), 0.9 * win(12.6, 13.1, 14.2, 14.9, d.h), win(16.6, 17.3, 18.3, 19.4, d.h)), who: ['office_man', 'office_man', 'office_woman'] },
  sight: { n: 8, far: 70, pull: 0.5, form: 'knots', f: (d) => OUT(d) * win(9.4, 11, 17, 18.6, d.h), who: ['visitor', 'family', 'couple'] },
  park: { n: 9, far: 70, pull: 0.4, form: 'green', f: (d) => Math.max(win(4.8, 5.6, 7.8, 9.2, d.h), OUT(d) * win(15.4, 16.6, 18.6, 20, d.h), 0.15 * win(9, 10, 16, 18, d.h)), who: (d) => (d.h < 10 ? ['walker', 'walker_f', 'grandfather'] : ['couple', 'family', 'child', 'grandfather', 'couple']) },
  snack: { n: 4, far: 16, pull: 0.2, form: 'knots', f: (d) => Math.max(0.4 * win(7.4, 8.4, 10, 11, d.h), 0.5 * win(12.4, 13, 14.4, 15.4, d.h), win(16.6, 18, 21, 22.4, d.h)) },
  adda: { n: 4, far: 9, pull: 0, form: 'knots', f: (d) => Math.max(0.85 * win(6.3, 7.3, 9.4, 10.8, d.h), win(16.6, 17.6, 20.6, 22, d.h)), who: ['grandfather', 'householder', 'householder'] },
  kids: { n: 5, far: 9, pull: 0, form: 'knots', f: (d) => Math.max(win(15.8, 16.5, 18, 18.7, d.h), d.sch ? 0 : win(8, 9, 11.6, 12.6, d.h)), who: ['child'] },
  doorstep: { n: 3, far: 9, pull: 0, form: 'knots', f: (d) => Math.max(0.6 * win(9.8, 10.6, 12, 13, d.h), win(15.2, 16.2, 18, 19, d.h)), who: ['housewife', 'housewife', 'grandmother'] },
};
const FROM = { college: 'college', university: 'college', hospital: 'hospital', market: 'market', temple: 'temple', worship: 'temple', mosque: 'mosque', church: 'church', cinema: 'hall', theatre: 'hall', museum: 'sight', sight: 'sight', monument: 'sight', park: 'park', government: 'office', mall: 'mall' };
const POI = { temple: ['shrine', 1], school: ['school', 1], college: ['college', 0.7], university: ['college', 0.8], hospital: ['hospital', 0.6], mosque: ['mosque', 0.8], church: ['church', 0.7], market: ['market', 0.7], mall: ['mall', 1], cinema: ['hall', 0.8], theatre: ['hall', 0.7], sweets: ['snack', 1], food: ['snack', 1], fast_food: ['snack', 1.2], cafe: ['snack', 0.9], tea: ['snack', 1.2], office: ['office', 0.6], government: ['office', 0.7] };
// Places everybody knows that the fourteen of sim/crowd_curves.js leave out. id is known to sim.crowd() and to who() in street_types.js
const MORE = [
  { id: 'howrah_station', who: 'howrah', x: -2140, z: -2340, r: 260 }, { id: 'bbd_bag', x: -1560, z: -1180, r: 400, office: 1 }, { id: 'hatibagan', x: 724, z: -3545, r: 260 }, { id: 'mullick_ghat', x: -1527, z: -2310, r: 150 }, { id: 'koley_market', x: 442, z: -402, r: 170 }, { id: 'kumartuli', x: -285, z: -4097, r: 200 },
];
const FLOW = { rail: 230, metro: 120, ferry: 160 }, SITS = new Set(['couple', 'family', 'grandfather']);

export class Hubs {
  constructor(C) { this.C = C; this.g = C.g; this.cells = null; this.near = []; this.flow = []; this.para = new Map(); this.D = { h: 12, w: 1, sch: 1, dow: 1, pub: 0 }; this.day = -1; this.buses = 0; }
  // ---- the list, once
  build() {
    const T = this.g.data || {}, S = T.streets, R = T.transit; if (!S || !R) return false; this.cells = new Map(); this.big = MORE.slice(); const put = (k, x, z, m = 1, n = '', gap = 0) => { if (gap) for (const h of this.at(x, z, gap)) if (h.k === k && Math.hypot(h.x - x, h.z - z) < gap) { h.m = Math.max(h.m, m); return h; } const h = { k, x, z, m, n, l: null, s: null, want: 0, pull: 0, d: 0 }, c = (Math.floor(x / 128) + 4096) * 8192 + Math.floor(z / 128) + 4096; (this.cells.get(c) || this.cells.set(c, []).get(c)).push(h); return h; };
    for (const q of S.stops || []) { const h = put('bus', q.x, q.z, 0.35 + Math.min(1.15, 0.28 * ((q.r || []).length)), q.n, 10); h.yaw = q.yaw; }
    for (const l of R.tram || []) for (const s of l.st || []) for (const p of s.p || []) put('tram', p[0], p[1], 1, s.n, 8);
    for (const n of R.nodes || []) if (n && n.k && n.p) { const m = clamp((n.w || 100) / 180, 0.5, 1.3); for (const p of n.p) { const h = put(n.k === 'rail' ? 'rail' : n.k === 'ferry' ? 'ferry' : 'metro', p[0], p[1], n.k === 'metro' ? m / Math.sqrt(Math.max(1, n.p.length / 2)) : m, n.n, 12); h.hall = /^(Sealdah|Howrah)/.test(n.n); } if (n.k === 'rail') this.big.push({ id: 'station', who: 'sealdah', x: n.p[0][0], z: n.p[0][1], r: 110 + 60 * m, k: 0.55 + 0.25 * m }); }
    for (const q of R.stands || []) if (q.k === 'auto' || q.k === 'prepaid') put(q.k, q.x, q.z, 1, q.n, 14);
    for (const q of S.places || []) { const k = FROM[q.k]; if (k) put(k, q.x, q.z, 1, q.n, 50); if (q.k === 'market') this.big.push({ id: 'market', who: 'gariahat', x: q.x, z: q.z, r: 170 }); if (q.k === 'college' || q.k === 'university') this.big.push({ id: 'street', who: 'college_street', x: q.x, z: q.z, r: 90 }); }
    for (const q of S.poi || []) { const k = POI[S.cats[q[2]]]; if (k && !(k[0] === 'shrine' && this.at(q[0], q[1], 60).some((h) => h.k === 'temple')) && !(this.at(q[0], q[1], 70).some((h) => h.k === k[0] && h.n))) put(k[0], q[0], q[1], k[1], '', k[0] === 'snack' ? 26 : 34); }
    return true;
  }
  at(x, z, r) { const out = []; if (!this.cells) return out; for (let i = Math.floor((x - r) / 128); i <= Math.floor((x + r) / 128); i++) for (let j = Math.floor((z - r) / 128); j <= Math.floor((z + r) / 128); j++) { const c = this.cells.get((i + 4096) * 8192 + j + 4096); if (c) for (const h of c) if (Math.hypot(h.x - x, h.z - z) < r) out.push(h); } return out; }
  // ---- what the map has around the middle of a strip of pavement: offices, shops, wards, colleges, schools, temples, 0..1 each, and plain houses where there is none of it
  land(l) {
    if (l.land !== undefined) return l.land; const S = this.g.data && this.g.data.streets; if (!S || !S.poi || !l.n) return null; if (!this.lots) { this.lots = new Map(); const W = { office: ['office', 1], government: ['office', 1.3], bank: ['office', 0.6], post_office: ['office', 0.5], courier: ['office', 0.3], market: ['market', 2.2], mall: ['market', 1.4], supermarket: ['market', 0.7], clothes: ['market', 0.45], shoes: ['market', 0.4], jewellery: ['market', 0.4], grocery: ['market', 0.5], electronics: ['market', 0.35], mobile: ['market', 0.3], hardware: ['market', 0.35], furniture: ['market', 0.3], stationery: ['market', 0.3], books: ['college', 0.35], shop: ['market', 0.4], sweets: ['market', 0.25], hospital: ['care', 1.5], clinic: ['care', 0.5], pharmacy: ['care', 0.2], college: ['college', 1.4], university: ['college', 1.6], library: ['college', 0.5], school: ['school', 1.1], temple: ['temple', 0.5], mosque: ['temple', 0], worship: ['temple', 0.3] }; for (const [x, z, c] of S.poi) { const w = W[S.cats[c]]; if (!w || !w[1]) continue; const k = (Math.floor(x / 128) + 4096) * 8192 + Math.floor(z / 128) + 4096; (this.lots.get(k) || this.lots.set(k, []).get(k)).push([x, z, w[0], w[1]]); } }
    const m = l.n >> 1, x = l.x[m], z = l.z[m], A = { office: 0, market: 0, care: 0, college: 0, school: 0, temple: 0, home: 0 }; for (let i = Math.floor(x / 128) - 1; i <= Math.floor(x / 128) + 1; i++) for (let j = Math.floor(z / 128) - 1; j <= Math.floor(z / 128) + 1; j++) for (const [a, b, k, w] of this.lots.get((i + 4096) * 8192 + j + 4096) || []) { const d = Math.hypot(a - x, b - z), r = k === 'temple' ? 45 : k === 'school' ? 80 : 120; if (d < r) A[k] += w * (1 - (d / r) ** 2); }
    let s = 0; for (const k in A) { A[k] = clamp(A[k] / (k === 'office' || k === 'market' ? 2.2 : 1.2)); s += A[k]; } A.home = l.cls >= 3 ? clamp(1 - s * 1.4) : 0; return (l.land = A);
  }
  // ---- what sort of place this is, for who() in sim/street_types.js, and how full it is
  where(x, z, list) {
    let b = null, bq = 1.15; for (const p of PLACES) { const q = Math.hypot(x - p.x, z - p.z) / p.r; if (q < bq) { bq = q; b = p.id; } } for (const p of this.big || MORE) { const q = Math.hypot(x - p.x, z - p.z) / p.r; if (q < Math.min(1.05, bq + 0.1)) { bq = q; b = p.who || p.id; } } if (b) return b;
    let big = 0, small = 0; for (const l of list || []) if (l.cls >= 4) small += l.len; else big += l.len; return small > big * 2.2 ? 'lane' : 'street';
  }
  level(S, x, z, t) {
    let c = S.crowd([x, z], t); const d = this.D; for (const p of this.big || MORE) { const q = Math.hypot(x - p.x, z - p.z) / p.r; if (q > 1.7) continue; let v = S.crowd(p.id, t) * (p.k || 1) * (1 - up(0.7, 1.7, q)); if (p.office) v *= 0.25 + 0.75 * d.w * win(7.5, 9, 18.4, 20.4, d.h); if (p.office && q < 1) c = Math.max(v, 0.12); else c = Math.max(c, v); } return clamp(c);
  }
  // ---- once in a while: which places are near, how many people each of them wants now
  look(x, z, t, rain, k = 1) {
    if (!this.cells && !this.build()) return; const day = dayAt(t), c = calDay(day), D = this.D; D.h = hourAt(t); D.dow = c.dow; D.w = c.dow === 0 ? 0 : c.dow === 6 ? 0.55 : clamp(c.office); D.sch = c.school ? 1 : 0; D.pub = c.public ? 1 : 0; const home = (day === 33 && D.h > 16.5) || (day === 34 && D.h < 5) ? 0.08 : 1; // that evening it pours and everybody is at home
    const N = this.near, L = this.at(x, z, 125); N.length = 0; for (const h of this.lanes(x, z)) L.push(h);
    for (const h of L) { const q = KIND[h.k]; h.d = Math.hypot(h.x - x, h.z - z); h.f = q.f(D) * home; h.n0 = q.n * h.m; h.want = Math.round(h.n0 * h.f * k * (1 - 0.5 * clamp(rain * 2)) * (0.8 + 0.4 * noise(h, t))); h.pull = q.pull * h.f * Math.min(1.3, h.m); if (h.d < 72 + Math.min(30, q.far) || h.pull > 0.05) N.push(h); }
    N.sort((a, b) => a.d - b.d); this.flow.length = 0; for (const h of this.at(x, z, 320)) if (FLOW[h.k]) this.flow.push(h); for (const n of ['Howrah Junction']) if (Math.hypot(x + 1748, z + 2492) < 700) this.flow.push({ k: 'rail', n, x: -2140, z: -2380, m: 1.3, r: 1300, hall: true });
    const am = win(6.5, 8, 10.6, 12, D.h), pm = win(15.6, 17, 21, 23, D.h); for (const h of this.flow) { const inner = h.hall || Math.hypot(h.x + 300, h.z + 300) < 3600; h.r = h.r || FLOW[h.k]; h.to = 0.5 + (h.hall ? -0.32 : inner ? -0.18 : 0.26) * am * D.w + (h.hall ? 0.32 : inner ? 0.2 : -0.24) * pm * D.w; } // into the city in the morning, home in the evening
  }
  // quiet lanes have their own small gatherings: old men at the corner, children after school, women at the door
  lanes(x, z) {
    const out = []; for (const l of this.C.list || []) { if (l.cls !== 4 || l.len < 24 || l.e < 0) continue; const key = l.e * 2 + (l.s > 0 ? 1 : 0), q = (Math.imul(key, 2654435761) >>> 0) % 12; if (q > 4) continue; let h = this.para.get(key); const i = Math.floor(l.n / 2); if (!h) this.para.set(key, (h = { k: q < 2 ? 'adda' : q < 4 ? 'kids' : 'doorstep', x: l.x[i], z: l.z[i], m: 1, n: '', l: null, s: null, want: 0, pull: 0, d: 0 })); if (Math.hypot(h.x - x, h.z - z) < 80) out.push(h); }
    if (this.para.size > 400) for (const [k, h] of this.para) if (Math.hypot(h.x - x, h.z - z) > 300) this.para.delete(k); return out;
  }
  // which way people walk on a strip: 1 = all towards its end. Set by the nearest station and the hour
  bias(l) {
    let b = 0.5, best = 0; const m = l.n - 1; for (const h of this.flow) { const d0 = Math.hypot(l.x[0] - h.x, l.z[0] - h.z), d1 = Math.hypot(l.x[m] - h.x, l.z[m] - h.z), d = Math.min(d0, d1); if (d > h.r) continue; const k = h.m * (1.1 - d / h.r); if (k > best) { best = k; b = 0.5 + (h.to - 0.5) * clamp((d0 - d1) / Math.max(6, l.len), -1, 1); } } return b;
  }
  // ---- where they stand
  settle(h) { // the pavement nearest to the dot on the map
    let b = null, bi = 0, bd = KIND[h.k].far; for (const l of this.C.list) { if (l.cls === 6 && h.k !== 'park') continue; for (let i = 0; i < l.n; i++) { const d = Math.hypot(l.x[i] - h.x, l.z[i] - h.z) + (l.cls === 5 && h.k === 'bus' ? 6 : 0) + (h.yaw !== undefined && Math.sin(h.yaw) * -l.nz[i] + Math.cos(h.yaw) * l.nx[i] < 0 && l.cls < 4 ? 5 : 0); if (d < bd) { bd = d; b = l; bi = i; } } }
    h.l = b; if (b) h.i = bi; if (b && h.s) { h.s = h.s.filter((s) => this.held(s) || !this.C.lanes.blocked(s.x, s.y, s.z, 0.26)); if (h.s.length < 2) h.s = null; }
  }
  put(l, u, off, o) { const a = clamp(u, 0, l.n - 1), i = Math.min(l.n - 2, Math.floor(a)), f = a - i, j = i + 1, m = (q) => q[i] + (q[j] - q[i]) * f; o.nx = m(l.nx); o.nz = m(l.nz); o.w = m(l.w); o.x = m(l.x) + o.nx * off(o.w); o.z = m(l.z) + o.nz * off(o.w); o.y = m(l.y); o.u = a; return o; }
  spots(h) {
    const l = h.l, F = KIND[h.k].form, C = this.C, L = C.lanes, W = this.g.world, out = [], step = l.len / Math.max(1, l.n - 1) || 3.6, max = Math.min(18, Math.ceil(KIND[h.k].n * h.m * 1.25) + 2), o = {}, r = rng(Math.imul(Math.round(h.x * 8), 73856093) ^ Math.round(h.z * 8)), wide = F === 'knots' ? 1.9 : 0.62, R = this.g.roads;
    const add = (x, z, y, yaw, u, sit) => { const f = W.floor(x, z, y + 0.6); if (!(Math.abs(f - y) < 0.32) || L.blocked(x, f, z, 0.26)) return false; for (const q of out) if (Math.hypot(q.x - x, q.z - z) < wide) return false; out.push({ x, y: f, z, yaw, u, sit: !!sit, p: null, uid: 0 }); return true; };
    if (F === 'kerb') for (let k = 0; k < 40 && out.length < max; k++) { const side = k & 1 ? 1 : -1, u = h.i + (side * ((k >> 2) * 0.95 + 0.45 + r() * 0.3)) / step, back = (k >> 1) & 1; for (const f of back ? [(w) => 0.5 - w * 0.2] : [(w) => -w - 0.28, (w) => -w * 0.7]) { this.put(l, u, f, o); if (add(o.x, o.z, o.y, Math.atan2(-o.nx, -o.nz) + (r() < 0.4 ? -0.8 : 0) + (r() - 0.5) * 0.6, o.u)) break; } } // most look at the road, some to where the bus will come from
    else if (F === 'queue') for (let k = 0; k < 26 && out.length < max; k++) { const e = {}; for (const f of [(w) => w * 0.85, (w) => -w * 0.85, () => 0]) { this.put(l, h.i + (k * 0.7) / step, f, o); this.put(l, h.i + (k * 0.7 - 1) / step, f, e); if (add(o.x, o.z, o.y, Math.atan2(e.x - o.x, e.z - o.z) + (r() - 0.5) * 0.3, o.u)) break; } }
    else if (F === 'knots') for (let k = 0; k < 24 && out.length < Math.ceil(max / 2.4) + 1; k++) { const side = k & 1 ? 1 : -1; for (const f of k % 4 < 2 ? [(w) => w + 0.5, (w) => w * 0.7, (w) => -w * 0.8] : [(w) => -w * 0.8, (w) => w * 0.7]) { this.put(l, h.i + (side * ((k >> 1) * 1.5 + 0.8 + r())) / step, f, o); if (add(o.x, o.z, o.y, r() * 6.28, o.u)) break; } }
    else { const green = F === 'green', R0 = green ? 20 : h.k === 'rail' ? 15 : 7, near = {}; for (let k = 0; k < 90 && out.length < max; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * R0 + 0.6, x = l.x[h.i] + Math.sin(a) * d, z = l.z[h.i] + Math.cos(a) * d; if (R && R.near) { const q = R.near(x, z, { max: 14, out: near }); if (q && q.c <= 4 && q.d < q.w / 2 + 0.35) continue; } if (!L.clear(l.x[h.i], l.y[h.i], l.z[h.i], x, l.y[h.i], z)) continue; add(x, z, l.y[h.i], r() * 6.28, h.i, green && r() < 0.5); } }
    return out;
  }
  held(s) { const p = s.p; if (p && p.on && p.uid === s.uid && p.sp === s && p.state !== 'walk') return p; s.p = null; return null; }
  count(h) { let n = 0; if (h.s) for (const s of h.s) { const p = this.held(s); if (p) n += 1 + p.members.length; } return n; }
  get total() { let n = 0; for (const p of this.C.live) if (p.sp) n++; return n; }
  // ---- filling and emptying
  update(t, fresh, room) {
    if (!this.cells) return; const C = this.C; let left = fresh ? 200 : 3, sum = this.total, fit = fresh ? 40 : 2;
    for (const h of this.near) {
      if (h.d > 74 + 20 || (!h.want && !h.s)) continue; if (!h.l || !C.list.includes(h.l)) { this.settle(h); if (!h.l) continue; } if (!h.s) { if (!h.want || fit-- <= 0) continue; h.s = this.spots(h); }
      let n = this.count(h); for (const s of h.s) { if (n >= h.want || left <= 0 || sum >= room) break; if (this.held(s)) continue; const k = this.come(h, s, fresh, h.want - n); if (!k) continue; left--; n += k; sum += k; }
      if (!fresh && n > h.want + 2) for (const s of h.s) { const p = this.held(s); if (p && !p.members.some((m) => m.talk) && !p.talk) { C.go(p); break; } }
    }
    if (!fresh) this.board();
  }
  kindFor(h) { const r = this.C.rnd, k = KIND[h.k], w = typeof k.who === 'function' ? k.who(this.D) : k.who, id = w && w[Math.floor(r() * w.length)]; return (id && TYPE.get(id)) || this.C.type(h.l); }
  come(h, s, fresh, want) {
    const C = this.C, r = C.rnd, F = KIND[h.k].form, d = Math.hypot(s.x - C.cx, s.z - C.cz); if (d > 78 || d < 1.6) return 0; const hidden = d > 57 || (d > 9 && !C.seen(s.x, s.z, 0.12)), T = 45 + r() * 150; let p = null;
    if (fresh || hidden) { if (C.full()) return 0; const type = this.kindFor(h), many = F === 'knots' || (F !== 'kerb' && F !== 'queue' && r() < 0.35 && (type.group || h.k === 'temple')); p = C.group(h.l, clamp(Math.round(s.u), 0, h.l.n - 1), true, { type, n: many ? Math.min(4, Math.max(2, Math.min(want, 2 + Math.floor(r() * 2.6)))) : 1, at: s, t: T }); if (!p) return 0; }
    else { // somebody who is passing anyway stops here
      let bd = 9; const w = typeof KIND[h.k].who === 'function' ? KIND[h.k].who(this.D) : KIND[h.k].who; for (const q of C.live) { if (q.state !== 'walk' || q.lead || q.cross || q.load || q.sp || q.members.length > 3 || (F === 'knots') !== q.members.length > 0) continue; const e = Math.hypot(q.x - s.x, q.z - s.z); if (e < bd && (!w || w.includes(null) || w.includes(q.kind)) && C.lanes.clear(q.x, q.y, q.z, s.x, s.y, s.z, 0.25)) { bd = e; p = q; } } if (!p || r() < 0.4) return 0; if (p.members.length) C.halt(p, T); else { p.state = 'stand'; p.t = T; p.tx = s.x; p.tz = s.z; C.anim(p, 'idle'); }
    }
    s.p = p; s.uid = p.uid; p.sp = s; for (const m of p.members) m.sp = s; if (!p.members.length) { p.yw = s.yaw; if (fresh || hidden) { p.tx = null; p.yaw = s.yaw; } if (s.sit && SITS.has(p.kind) && !p.prop && p.tx == null) C.anim(p, 'sit_ground', ''); } return 1 + p.members.length;
  }
  // ---- a bus or tram has stopped: some get in, some get out
  board() {
    const C = this.C, G = this.g.traffic; if (!G || !G.drive) return; const V = this.halts || (this.halts = []); V.length = 0; for (const v of G.drive.list) if (v.K && v.K.big && v.kind !== 'lorry') { if (v.hold > 1.5) V.push(v); else if (!(v.hold > 0)) v.let = 0; } const w = G.wheel; if (w && w.on && w.K.big) { if (w.car.hold > 1.5) V.push(w.car); else w.car.let = 0; } // the bus he drives himself
    if (G.trams && G.trams.live) for (const q of G.trams.live.values()) if (!q.hide && q.d < 90) for (const c of q.cars) { const v = c.stop || (c.stop = { tram: 1, x: 0, z: 0, yaw: 0, len: 12, wid: 2.1, hold: 0, v: 0, let: 0 }); v.x = c.p[0]; v.z = c.p[2]; v.yaw = c.yaw; v.v = q.spd; v.hold = q.state === 'dwell' ? 9 : 0; if (v.hold) V.push(v); else v.let = 0; }
    for (const v of V) {
      if (Math.hypot(v.x - C.cx, v.z - C.cz) > 72) continue; const h = this.near.find((q) => (v.tram ? q.k === 'tram' : q.k === 'bus') && q.l && Math.hypot(q.x - v.x, q.z - v.z) < 17); if (!h) continue; const D = [door(v, 0), door(v, 1)];
      if (h.s) { let k = 0; for (const s of h.s) { const p = this.held(s); if (!p || p.state !== 'stand' || p.tx != null || k > 3 || C.rnd() < 0.45) continue; const i = Math.hypot(D[0][0] - p.x, D[0][1] - p.z) < Math.hypot(D[1][0] - p.x, D[1][1] - p.z) ? 0 : 1; if (Math.hypot(D[i][0] - p.x, D[i][1] - p.z) > 11) continue; p.state = 'board'; p.bus = v; p.door = i; p.t = 9; k++; } }
      if (!v.let) { v.let = 1; const n = Math.floor(C.rnd() * 1.2 + C.rnd() * 3.4 * h.f); for (let k = 0; k < n && !C.full(); k++) { const i = C.rnd() < 0.5 ? 0 : 1, q = D[i], y = this.g.world.groundY(q[0], q[1]); let u = h.i, bd = 1e9; for (let j = 0; j < h.l.n; j++) { const e = Math.hypot(h.l.x[j] - q[0], h.l.z[j] - q[1]); if (e < bd) { bd = e; u = j; } } C.group(h.l, u, false, { n: 1, at: { x: q[0] + (C.rnd() - 0.5) * 0.7, y, z: q[1] + (C.rnd() - 0.5) * 0.7 }, out: 1 }); } }
    }
  }
  boarding(p, dt) {
    const C = this.C, v = p.bus, D = v && door(v, p.door), gone = !v || !(v.hold > 0) || v.v > 0.5 || (p.t -= dt) < 0; if (gone) { p.state = 'stand'; p.bus = null; p.t = 20 + C.rnd() * 60; if (p.sp) { p.tx = p.sp.x; p.tz = p.sp.z; p.yw = p.sp.yaw; } return; }
    const dx = D[0] - p.x, dz = D[1] - p.z, d = Math.hypot(dx, dz); if (d < 0.42) { this.buses++; if (v.own) this.g.traffic.wheel.ticket(); return C.remove(p); } const s = Math.min(d, 1.9 * dt); p.x += (dx / d) * s; p.z += (dz / d) * s; const y = this.g.world.groundY(p.x, p.z); if (y > -1) p.y += (y - p.y) * Math.min(1, 9 * dt); C.turn(p, Math.atan2(dx, dz), 8, dt); C.anim(p, 'brisk', p.arm);
  }
}
// the two doors are on the left side, where the pavement is
const door = (v, i) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw), a = v.len * (i ? -0.32 : 0.3), b = v.wid / 2 + 0.12; return [v.x + s * a + c * b, v.z + c * a - s * b]; };
const noise = (h, t) => 0.5 + 0.5 * Math.sin(t / 900 + h.x * 0.37 + h.z * 0.61), rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
