// Public buildings raised on their true ground plans: every wall stands where the real one stands, in the storeys, orders and colours the real ones have.
import { Mesh, M, TAU, balustrade, column, finial, onion, dome, chhatri, pediment, figure } from './kit.js';
import { PLANS } from './plans.js';
const GL = [M.GLASS, 0x30383c, { r: 1 }], DARK = [M.WOOD, 0x6f523a], GREEN = [M.WOOD, 0x649c70], BROWN = [M.WOOD, 0x86613f], WHITE = 0xf5f1e6, CREAM = 0xf0e2bd;

// walks round a plan; inside fn the wall runs along x from 0 to L and faces +z
function ring(m, p, fn) { const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.2) continue; m.push().move(a[0], 0, a[1]).rotY(Math.atan2(-dz, dx)); fn(L, i, (Math.atan2(-dz, -dx) * 180) / Math.PI); m.pop(); } }
// floors: { h, bay, w, o (opening height), sill, arch, back, d (depth), col: radius of a column before every pier }
function block(m, p, o) {
  const wall = () => m.mat(...(o.wall || [M.PLASTER, WHITE])), trim = () => m.mat(...(o.trim || o.wall || [M.PLASTER, WHITE])), only = (f, i) => !f.on || f.on.includes(i); let H = o.y || 0; const top = H + o.floors.reduce((s, f) => s + f.h, 0);
  ring(m, p, (L, i) => {
    let y = o.y || 0; if (o.plinth) { m.mat(M.PLASTER, 0xc9beaa); m.box(L / 2, y, 0.05, L + 0.1, o.plinth, 0.5); }
    for (const f0 of o.floors) {
      const f = f0.else && !only(f0, i) ? { ...f0, ...f0.else, col: 0 } : f0, n = Math.max(1, Math.round((L - 0.6) / f.bay)); wall();
      if (L < f.w + 1) m.poly([[0, y, 0], [L, y, 0], [L, y + f.h, 0], [0, y + f.h, 0]]); else m.arcade(0, L, y, y + f.h, { n, w: Math.min(f.w, (L / n) * 0.82), h: f.o, sill: f.sill || 0, arch: !!f.arch, depth: f.d || 0.45, back: f.back || GL, seg: 7 });
      if (f.col && L > 5) { trim(); for (let k = 0; k <= n; k++) column(m, Math.min(L - f.col, Math.max(f.col, (k * L) / n)), y + (f.cy || 0), f.col * 0.7, f.col, f.h - 0.35 - (f.cy || 0), 10); }
      if (f.rail && L > 4) { trim(); for (let k = 0; k < n; k++) m.box(((k + 0.5) * L) / n, y + 0.05, -0.12, L / n - 0.5, 1, 0.16); }
      if (f.hood && L > 3) { trim(); for (let k = 0; k < n; k++) m.box(((k + 0.5) * L) / n, y + (f.sill || 0) + f.o + 0.25, 0.14, f.w + 0.7, 0.24, 0.42); }
      y += f.h; trim(); if (y < top - 0.1) { m.box(L / 2, y - 0.32, 0.16, L + 0.3, 0.42, 0.42); }
    }
    trim(); const c = o.cornice ?? 1; m.box(L / 2, y - 0.1, 0.2 * c, L + 0.4 * c, 0.5 * c, 0.6 * c); m.box(L / 2, y + 0.4 * c, 0.38 * c, L + 0.9 * c, 0.35 * c, 1.05 * c); if (o.par === 'bal') balustrade(m, [0, 0.1], [L, 0.1], y + 0.7 * c, 1.05, 0.7); else if (o.par) m.box(L / 2, y + 0.7 * c, 0, L, o.par, 0.35);
  });
  H = top; m.mat(M.CONCRETE, 0xcfc6b6); m.flat(p.map((q) => [q[0], q[1]]), H + 0.3); return H;
}
const mid = (p, i) => { const a = p[i], b = p[(i + 1) % p.length]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, L: Math.hypot(b[0] - a[0], b[1] - a[1]), a: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; };
// a columned porch standing before wall i: n columns, w wide, d deep, y0 floor, h column height, ped = pediment height
function porch(m, p, i, o) {
  const e = mid(p, i), w = o.w || e.L * 0.8, d = o.d || 5; m.push().move(e.x, 0, e.z).rotY(e.a).move(o.dx || 0, 0, 0); m.mat(...(o.mat || [M.PLASTER, WHITE])); const y0 = o.y0 || 0;
  if (o.steps) { m.mat(M.PLASTER, 0xd6ccba); const n = o.steps, r = y0 / n; m.box(0, 0, d / 2, w + 1, y0, d); for (let k = 0; k < n; k++) m.box(0, 0, d + (n - k - 0.5) * 0.36, w + 1.4 + (n - k) * 0.3, r * (k + 1), 0.36); m.mat(...(o.mat || [M.PLASTER, WHITE])); }
  if (o.base) { m.arcade(-w / 2, w / 2, 0, o.base, { n: o.n - 1, w: (w / (o.n - 1)) * 0.62, h: o.base * 0.82, arch: 1, depth: 1, z: d, back: null }); for (const s of [-1, 1]) m.box(s * (w / 2 - 0.3), 0, d / 2, 0.6, o.base, d); m.box(0, o.base, d / 2, w + 0.8, 0.5, d + 0.8); }
  const y = o.base ? o.base + 0.5 : y0; for (let k = 0; k < o.n; k++) { const x = -w / 2 + o.r + (k * (w - 2 * o.r)) / (o.n - 1); column(m, x, y, d - o.r - 0.1, o.r, o.h, 14, o.plain); if (o.two && (k === 0 || k === o.n - 1)) column(m, x, y, d * 0.42, o.r, o.h, 14, o.plain); }
  m.box(0, y + o.h, d / 2, w + 0.6, 1.3, d + 0.4); m.box(0, y + o.h + 1.3, d / 2, w + 1.5, 0.45, d + 1.2); if (o.ped) pediment(m, w + 0.6, o.ped, d, y + o.h + 1.75, d / 2 + 0.1); else if (o.bal) { const Y = y + o.h + 1.75; balustrade(m, [-w / 2, d], [w / 2, d], Y); } if (o.fn) o.fn(m, w, d, y + o.h + 1.75); m.pop();
}
// where the plan already takes in the porch: the wall behind it stands k metres further in
const pull = (p, i, k) => { const j = (i + 1) % p.length, a = p[i], b = p[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / L) * k, z = ((a[0] - b[0]) / L) * k, q = p.slice(); q[i] = [a[0] + x, a[1] + z]; q[j] = [b[0] + x, b[1] + z]; return q; };
const clock = (m, x, y, z, r) => { m.push().move(x, y, z).rotX(Math.PI / 2); m.mat(M.PAINT, 0xf7f4ea, { e: 0.2, night: 1 }); m.cyl(0, 0, 0, r, r, 0.12, 24); m.mat(M.PAINT, 0x181614); m.box(0, 0.12, -r * 0.33, r * 0.1, 0.05, r * 0.66); m.box(r * 0.22, 0.12, 0, r * 0.45, 0.05, r * 0.1); m.pop(); };

// The museum of 1875 on Chowringhee: two tall white storeys, arches below and an open columned gallery above, round a great court
export function indianMuseum() {
  const m = new Mesh(), p = PLANS.museum.p[0], W = [M.PLASTER, 0xf4ecda], west = [0, 2, 4, 6, 8]; block(m, p, { wall: W, plinth: 1.1, cornice: 1.35, par: 'bal', floors: [{ h: 8.3, bay: 5.2, w: 2.7, o: 6, sill: 1.1, arch: 1, d: 1.1, back: GREEN }, { h: 8.2, bay: 5.2, w: 4.1, o: 7, arch: 0, d: 2.6, col: 0.42, rail: 1, back: [M.PLASTER, 0xd9c9a4], on: west, else: { w: 1.9, o: 4.4, sill: 1.4, arch: 1, d: 0.5, back: GREEN, rail: 0 } }] });
  m.mat(...W); porch(m, p, 2, { mat: W, w: 15.6, d: 5.6, n: 6, r: 0.52, h: 7, base: 8.1, bal: 1 }); const e = mid(p, 2); m.push().move(e.x, 0, e.z).rotY(e.a); m.mat(...W); m.box(0, 17.4, 0.6, 15, 2.6, 1.2); m.box(0, 20, 0.6, 8, 1.5, 1.2); for (const s of [-1, 1]) finial(m, s * 7, 20, 0.6, 0.9); m.pop();
  // the court: four walls let into the roof, so that it is seen from high windows
  const C = [[-12, -62], [28, -62], [28, 2], [-12, 2]]; m.mat(M.GRASS || M.PLASTER, 0xb8c88a); m.box(8, 16.9, -30, 39, 0.05, 63); m.mat(...W); for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; balustrade(m, a, b, 16.9); } return m;
}
// The Grand of Chowringhee: white, four storeys, and an arcade over the pavement that generations have waited under for the rain to stop
export function grandHotel() {
  const m = new Mesh(), p = PLANS.grand.p[0], W = [M.PLASTER, 0xf8f5ec]; block(m, p, { wall: W, cornice: 1.2, par: 'bal', floors: [{ h: 5.6, bay: 4.9, w: 3.2, o: 4.3, d: 0.8, back: DARK }, { h: 5, bay: 4.9, w: 1.7, o: 3.3, sill: 0.7, arch: 1, back: GREEN, hood: 1 }, { h: 4.7, bay: 4.9, w: 1.6, o: 2.9, sill: 0.8, back: GREEN, hood: 1 }, { h: 4.3, bay: 4.9, w: 1.5, o: 2.4, sill: 0.9, back: GREEN }] });
  const e = mid(p, 15), L = e.L, n = 21; m.push().move(e.x, 0, e.z).rotY(e.a); m.mat(...W); for (let k = 0; k <= n; k++) for (const s of k % 7 ? [0] : [-0.55, 0.55]) column(m, -L / 2 + 0.6 + (k * (L - 1.2)) / n + s, 0, 4.1, 0.34, 5.2, 10); m.box(0, 5.2, 2.2, L, 0.9, 4.6); m.box(0, 6.1, 2.2, L + 0.6, 0.25, 5.2); balustrade(m, [-L / 2, 4.4], [L / 2, 4.4], 6.35, 1);
  for (const x of [-L * 0.36, 0, L * 0.36]) { m.mat(...W); m.box(x, 6.3, 0.5, 13, 15.6, 1); for (const s of [-1, 1]) for (const q of [6, 2.2]) column(m, x + s * q, 6.4, 1.5, 0.42, 13.2, 12); m.box(x, 19.6, 1.1, 13.6, 1.1, 2.2); pediment(m, 13.6, 3, 2, 20.9, 1.1); for (const yy of [8, 12.6, 16.8]) { m.mat(...GREEN); m.box(x, yy, 1.02, 2, 2.8, 0.08); m.mat(...W); m.box(x, yy + 2.95, 1.1, 2.7, 0.25, 0.4); } } m.pop(); return m;
}
// The corner shop-palace of 1905 where S. N. Banerjee Road meets Chowringhee: cream and gilt, and a dome over the corner
export const METRO = [[-1296.5, -76], [-1304.5, -16], [-1276.7, -12], [-1268.5, -75], [-1288.5, -82]];
export function metropolitan() {
  const m = new Mesh(), cx = -1287, cz = -46; let p = METRO.map((q) => [q[0] - cx, q[1] - cz]); let A = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; A += q[0] * r[1] - r[0] * q[1]; }); if (A > 0) p = p.reverse(); const W = [M.PLASTER, 0xf6eed6], G = () => m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.7 });
  const H = block(m, p, { wall: W, cornice: 1.3, par: 'bal', floors: [{ h: 6, bay: 5, w: 3.4, o: 4.8, d: 0.9, arch: 1, back: DARK }, { h: 5.2, bay: 5, w: 2.6, o: 4, sill: 0.5, arch: 1, back: GL, hood: 1 }, { h: 5, bay: 2.5, w: 1.3, o: 3.2, sill: 0.8, back: GL, hood: 1 }, { h: 4.4, bay: 2.5, w: 1.3, o: 2.8, sill: 0.7, arch: 1, back: GL }] });
  ring(m, p, (L) => { if (L < 12) return; const n = Math.round(L / 10); m.mat(...W); for (let k = 0; k <= n; k++) { const x = Math.min(L - 0.7, Math.max(0.7, (k * L) / n)); m.box(x, 6, 0.3, 1.1, H - 6, 0.6); } G(); for (let k = 0; k < n; k++) { m.push().move(((k + 0.5) * L) / n, H - 0.6, 0.55); m.sphere(0, 0, 0, 0.42, 8, 6); m.pop(); } });
  const t = [(-1292.5 - cx), (-78 - cz)]; m.push().move(t[0] + 2.4, 0, t[1] + 3.2); m.mat(...W); m.lathe([[6.4, 5.8], [6.4, H], [7, H + 0.5], [7, H + 1.4], [5.6, H + 1.6], [5.6, H + 7.4], [6.4, H + 7.8], [6.4, H + 8.6], [5.3, H + 8.8], [5.3, H + 9.6]], { seg: 32, crease: 25 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; column(m, Math.cos(a) * 6, H + 1.6, -Math.sin(a) * 6, 0.34, 6, 8); m.push().rotY(a + TAU / 24); m.mat(...GL); m.box(5.6, H + 2.6, 0, 0.14, 4, 1.5); for (const y of [7.4, 12.6, 17.4]) m.box(6.42, y, 0, 0.14, 2.9, 1.3); m.mat(...W); m.pop(); } dome(m, 0, H + 9.6, 0, 5.3, 5.8, 32, 0); G(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, P = []; for (let k = 0; k <= 7; k++) { const q = (k / 7) * 1.4; P.push([Math.cos(a) * 5.38 * Math.cos(q), H + 9.6 + 5.9 * Math.sin(q), -Math.sin(a) * 5.38 * Math.cos(q)]); } m.tube(P, 0.11, 4); } m.mat(...W); chhatri(m, 0, H + 15, 0, 1.3, 4.2, 6, 12); G(); finial(m, 0, H + 19, 0, 0.7); m.pop(); return m;
}
// The mosque Tipu Sultan's youngest son built in 1842: arches all round, many domes, four slender corner towers
export function tipuMosque() {
  const m = new Mesh(), p = PLANS.tipu.p[0], W = [M.PLASTER, 0xf3efdd], G = () => m.mat(M.PAINT, 0x5d9a76, { r: 0.9 }); block(m, p, { wall: W, trim: [M.PLASTER, 0x9cc4a6], cornice: 1, par: 0.9, plinth: 0.8, floors: [{ h: 6.4, bay: 5, w: 3, o: 5.2, arch: 1, d: 1.1, back: GREEN }, { h: 3.6, bay: 2.5, w: 1.2, o: 2.1, sill: 0.7, arch: 1, back: DARK }] });
  const e = mid(p, 3), ax = [(p[0][0] - p[3][0]) / e.L, (p[0][1] - p[3][1]) / e.L], az = [-ax[1], ax[0]]; const at = (u, v) => [ax[0] * u + az[0] * v, ax[1] * u + az[1] * v];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const [x, z] = at(-13.2 + i * 6.6, -7 + j * 7), big = i === 2 && j === 1; m.mat(...W); m.cyl(x, 10.4, z, big ? 3.6 : 2.3, big ? 3.6 : 2.3, big ? 2.6 : 1.3, 20); onion(m, x, (big ? 13 : 11.7), z, big ? 3.5 : 2.2, big ? 5.4 : 3.3, 20); }
  for (const [x, z] of p) { const X = x * 0.955, Z = z * 0.955; m.mat(...W); m.lathe([[1.7, 0], [1.7, 9.8], [2.1, 10.2], [2.1, 10.7], [1.25, 11], [1.15, 17], [1.9, 17.5], [1.9, 18.1]], { x: X, z: Z, seg: 12, crease: 30 }); G(); for (const y of [13, 15.6]) m.cyl(X, y, Z, 1.32, 1.32, 0.3, 12); m.mat(...W); chhatri(m, X, 18.1, Z, 1.15, 5, 8, 12); } return m;
}
// Medical College, 1852: six giant Corinthian columns at the head of a broad flight of steps
export function medicalCollege() {
  const m = new Mesh(), p = pull(PLANS.medical.p[0], 5, 11), W = [M.PLASTER, 0xf3ead2]; block(m, p, { wall: W, plinth: 1.6, cornice: 1.5, par: 'bal', floors: [{ h: 6.6, bay: 4.8, w: 2, o: 3.8, sill: 1.6, back: GREEN, hood: 1 }, { h: 6, bay: 4.8, w: 2, o: 4, sill: 1, back: GREEN, hood: 1 }, { h: 5.4, bay: 4.8, w: 1.8, o: 2.9, sill: 1.1, back: GREEN }] }); porch(m, p, 5, { mat: W, w: 19, d: 7.5, n: 6, r: 0.95, h: 13.4, y0: 3.2, steps: 16, ped: 4.6 }); return m;
}
// Presidency, 1874: long arcaded wings in pale yellow, a clock over the porch to the lawn and College Street
export function presidency() {
  const m = new Mesh(), p = PLANS.presidency.p[0], W = [M.PLASTER, 0xf1dfa8], T = [M.PLASTER, 0xf7f1e0]; block(m, p, { wall: W, trim: T, plinth: 0.9, cornice: 1.2, par: 'bal', floors: [{ h: 6.4, bay: 4.2, w: 2.3, o: 5, sill: 0.5, arch: 1, d: 1.3, back: GREEN }, { h: 6, bay: 4.2, w: 2.2, o: 4.7, sill: 0.4, arch: 1, d: 1.3, back: GREEN, rail: 1 }, { h: 5, bay: 4.2, w: 1.7, o: 3, sill: 1, back: GREEN, hood: 1 }] });
  porch(m, p, 30, { mat: T, w: 12.4, d: 5.4, n: 4, r: 0.55, h: 10.6, y0: 1.1, steps: 6, two: 1, ped: 0, bal: 1, fn: (q, w, d, y) => { q.mat(...W); q.box(0, y, 0.6, 9, 7.4, 3.2); q.mat(...T); q.box(0, y + 7.4, 0.6, 10, 0.6, 4.2); pediment(q, 9.4, 2.6, 3.4, y + 8, 0.6); clock(q, 0, y + 4, 2.25, 1.45); } }); return m;
}
// Sanskrit College, 1824: a cream Ionic front looking over the water of College Square
export function sanskritCollege() { const m = new Mesh(), p = PLANS.sanskrit.p[0], W = [M.PLASTER, CREAM], T = [M.PLASTER, 0xf8f2e2]; block(m, p, { wall: W, trim: T, plinth: 0.8, cornice: 1.2, par: 1, floors: [{ h: 6, bay: 4.6, w: 1.9, o: 4, sill: 0.9, back: GREEN, hood: 1 }, { h: 5.6, bay: 4.6, w: 1.9, o: 3.7, sill: 0.8, back: GREEN, hood: 1 }] }); porch(m, p, 1, { mat: T, w: 24, d: 4.6, n: 8, r: 0.6, h: 10.4, y0: 1, steps: 5, two: 1, ped: 3.8 }); return m; }
// The Marble Palace of 1835: a rich man's Palladian house full of statues, behind tall fluted columns
export function marblePalace() {
  const m = new Mesh(), p = PLANS.marble.p[0], W = [M.MARBLE, 0xf6f2e8]; block(m, p, { wall: W, plinth: 1.2, cornice: 1.3, par: 'bal', floors: [{ h: 5.4, bay: 4.4, w: 1.9, o: 3.6, sill: 1.2, arch: 1, back: BROWN, hood: 1 }, { h: 5, bay: 4.4, w: 1.8, o: 3.6, sill: 0.7, back: BROWN, hood: 1 }, { h: 3.8, bay: 4.4, w: 1.6, o: 2.2, sill: 0.8, back: BROWN }] }); porch(m, p, 1, { mat: W, w: 21, d: 5.6, n: 6, r: 0.62, h: 11.6, y0: 1.2, steps: 6, two: 1, ped: 4.2 });
  const e = mid(p, 1); m.push().move(e.x, 0, e.z).rotY(e.a); for (const s of [-1, 1]) for (const z of [9, 14, 19]) { m.mat(M.MARBLE, 0xe9e4d8); m.box(s * 7, 0, z, 1, 1.2, 1); figure(m, s * 7, 1.2, z, 1.1); } m.push().move(0, 0, 24); m.mat(M.MARBLE, 0xe9e4d8); m.lathe([[3.6, 0], [3.6, 0.7], [3.3, 0.7], [3.3, 0.4], [0.5, 0.4], [0.4, 1.8], [1.5, 2.2], [1.4, 2.3], [0.25, 2.2], [0.2, 3], [0.7, 3.2], [0.1, 3.5]], { seg: 24, crease: 40 }); m.pop(); m.pop(); return m;
}
// Jorasanko, the Tagores' house: Indian red, white lines, green louvres
export function jorasanko() { const m = new Mesh(); PLANS.jorasanko.p.forEach((p, i) => block(m, p, { wall: [M.PLASTER, 0xb04a35], trim: [M.PLASTER, 0xf1e9d6], plinth: 0.7, cornice: 1, par: i ? 'bal' : 1, floors: [{ h: 4.8, bay: 3.4, w: 1.5, o: 3.2, sill: 0.6, arch: 1, back: GREEN }, { h: 4.6, bay: 3.4, w: 1.5, o: 3.2, sill: 0.5, arch: 1, back: GREEN, hood: 1 }, ...(i === 0 ? [{ h: 4.2, bay: 3.4, w: 1.4, o: 2.6, sill: 0.7, back: GREEN }] : [])] })); porch(m, PLANS.jorasanko.p[2], 1, { mat: [M.PLASTER, 0xf1e9d6], w: 12, d: 3.6, n: 6, r: 0.34, h: 7.4, y0: 0.7, steps: 3, bal: 1 }); return m; }
// St Andrew's Kirk, 1818: a Doric porch, a square tower with a clock, and a weathercock higher than any bishop liked
export function stAndrews() {
  const m = new Mesh(), p = pull(PLANS.andrew.p[0], 4, 5), W = [M.PLASTER, 0xf5efdf]; const H = block(m, p, { wall: W, plinth: 1, cornice: 1.3, par: 1, floors: [{ h: 12.6, bay: 6, w: 2.4, o: 7.4, sill: 2.4, arch: 1, back: GREEN }] }); porch(m, p, 4, { mat: W, w: 14.4, d: 5.6, n: 6, r: 0.72, h: 10.4, y0: 1.2, steps: 6, ped: 3.6, plain: 1 });
  const e = mid(p, 4); m.push().move(e.x, 0, e.z).rotY(e.a).move(0, H - 0.4, -5); steeple(m, W, 6.6, 38); m.pop(); return m;
}
function steeple(m, W, w, h, stone) { // square stages, an open lantern, a spire
  m.mat(...W); let y = 0; const st = (s, k, open) => { const back = open ? DARK : GL; for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2).move(-s / 2, 0, s / 2); m.mat(...W); m.arcade(0, s, y, y + k, { n: 1, w: s * 0.36, h: k * 0.62, sill: k * 0.18, arch: 1, depth: 0.6, back }); m.pop(); } m.mat(...W); for (const a of [-1, 1]) for (const b of [-1, 1]) column(m, a * (s / 2 - 0.2), y, b * (s / 2 - 0.2), 0.3, k, 8); m.box(0, y + k, 0, s + 1, 0.6, s + 1); y += k + 0.6; };
  st(w, h * 0.2); for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2); clock(m, 0, y - h * 0.045 - 0.3, w / 2 + 0.08, w * 0.13); m.pop(); } st(w * 0.82, h * 0.18, 1); st(w * 0.62, h * 0.13, 1); m.mat(...(stone || W)); const s = w * 0.56, k = h - y; m.lathe([[s * 0.72, 0], [s * 0.56, 0.6], [0.12, k * 0.9], [0.1, k]], { y, seg: 8, crease: 10 }); m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.8 }); m.sphere(0, y + k, 0, 0.34, 10, 6); m.box(0, y + k + 0.3, 0, 0.1, 1.2, 0.1); m.box(0.1, y + k + 1.1, 0, 1.3, 0.5, 0.08);
}
// St John's, 1787: tall columns on every side and a stone spire of 174 feet
export function stJohns() {
  const m = new Mesh(), p = PLANS.john.p[0], W = [M.PLASTER, 0xf3ecd8]; const H = block(m, p, { wall: W, plinth: 0.9, cornice: 1.3, par: 'bal', floors: [{ h: 11.6, bay: 6, w: 2.2, o: 7, sill: 2, arch: 1, back: GREEN }] }); for (const i of [4, 10]) porch(m, p, i, { mat: W, w: mid(p, i).L * 0.9, d: 4, n: 8, r: 0.55, h: 9.8, y0: 0.9, steps: 4 }); porch(m, p, 7, { mat: W, w: 18, d: 4.6, n: 6, r: 0.6, h: 9.8, y0: 0.9, steps: 4, ped: 3.4 });
  const e = mid(p, 15); m.push().move(e.x, 0, e.z).rotY(e.a).move(0, H - 0.4, -6); steeple(m, [M.SANDSTONE, 0xe6d8bb], 7.4, 53 - H, [M.SANDSTONE, 0xd8c8a6]); m.pop(); return m;
}
// The Town Hall of 1813: Roman Doric, white, and steps wide enough for a procession
export function townHall() { const m = new Mesh(), p = pull(PLANS.townhall.p[0], 7, 7.5), W = [M.PLASTER, 0xf8f5ea]; block(m, p, { wall: W, plinth: 1.4, cornice: 1.5, par: 'bal', floors: [{ h: 8, bay: 5.4, w: 2.1, o: 4.6, sill: 2, back: GREEN, hood: 1 }, { h: 8, bay: 5.4, w: 2.1, o: 5, sill: 1.2, back: GREEN, hood: 1 }] }); porch(m, p, 7, { mat: W, w: 25, d: 7, n: 8, r: 0.9, h: 13, y0: 2.8, steps: 14, two: 1, ped: 5, plain: 1 }); porch(m, p, 15, { mat: W, w: 20, d: 6, n: 6, r: 0.8, h: 13, y0: 0.4, two: 1, bal: 1, plain: 1 }); return m; }
// Belvedere, once the Lieutenant Governor's house, then the nation's books: long white arcades and a great outer stair
export function nationalLibrary() {
  const m = new Mesh(), p = PLANS.library.p[0], W = [M.PLASTER, 0xf8f4e8]; block(m, p, { wall: W, plinth: 1, cornice: 1.2, par: 'bal', floors: [{ h: 5.6, bay: 4.8, w: 2.6, o: 4.4, sill: 0.3, arch: 1, d: 1.4, back: DARK }, { h: 7, bay: 4.8, w: 2.6, o: 5.6, sill: 0.2, arch: 1, d: 2.2, back: GREEN, rail: 1 }, { h: 4.4, bay: 4.8, w: 1.5, o: 2.4, sill: 1, back: GREEN }] }); porch(m, p, 9, { mat: W, w: 24, d: 6, n: 8, r: 0.55, h: 10.6, y0: 5.4, steps: 30, two: 1, bal: 1 }); return m;
}
// The temple of Lakshmi and Narayan at Ballygunge: three carved towers of cream stone and marble
export function birlaMandir() {
  const m = new Mesh(), S = () => m.mat(M.MARBLE, 0xf0dfc0), Mb = () => m.mat(M.MARBLE, 0xf8f4ec), G = () => m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.8 }); Mb(); m.box(0, 0, 0, 46, 1.6, 40); for (let i = 0; i < 9; i++) m.box(0, 0, 20 + (8.5 - i) * 0.4, 24, (1.6 / 9) * (i + 1), 0.4); S(); m.box(0, 1.6, 0, 40, 0.8, 34);
  const shikhar = (x, z, w, h) => { m.push().move(x, 2.4, z); S(); m.box(0, 0, 0, w, h * 0.26, w); m.box(0, h * 0.26, 0, w + 1, 0.6, w + 1); const N = 18, prof = (t) => (w / 2) * (0.98 - 0.72 * Math.pow(t, 1.9)); for (let k = 0; k < N; k++) { const t = k / N, y = h * 0.26 + 0.6 + t * h * 0.6, a = prof(t) * 2, d = (h * 0.6) / N; m.box(0, y, 0, a, d * 0.72, a * 0.82); m.box(0, y, 0, a * 0.82, d * 0.72, a); m.box(0, y, 0, a * 0.62, d, a * 1.08); m.box(0, y, 0, a * 1.08, d, a * 0.62); } const y = h * 0.86 + 0.6, r = prof(1) * 1.25; m.lathe([[r * 0.7, 0], [r * 1.15, r * 0.3], [r * 1.25, r * 0.6], [r * 1.1, r * 0.95], [r * 0.6, r * 1.2], [r * 0.4, r * 1.3]], { y, seg: 20, crease: 60 }); G(); finial(m, 0, y + r * 1.3, 0, r * 0.5); m.mat(M.PAINT, 0xe05a2a); m.box(0.9, y + r * 1.3 + r * 1.1, 0, 1.6, 0.7, 0.05); m.pop(); };
  shikhar(0, -7, 13, 44); shikhar(-14.5, -6, 9, 29); shikhar(14.5, -6, 9, 29); S(); for (let q = 0; q < 1; q++) { m.push().move(0, 0, 0); m.box(0, 9.6, 8, 38, 1.1, 14); for (let i = 0; i < 8; i++) for (const z of [2.4, 14.2]) column(m, -17.5 + i * 5, 2.4, z, 0.5, 7.2, 10); m.pop(); } for (const x of [-13, 0, 13]) { Mb(); m.push().move(x, 10.7, 8); m.box(0, 0, 0, x ? 8 : 11, 0.6, x ? 8 : 11); dome(m, 0, 0.6, 0, x ? 3.6 : 5, x ? 3.2 : 4.6, 24, 1); m.pop(); S(); } m.mat(...DARK); for (const x of [-14.5, 0, 14.5]) m.box(x, 2.4, x ? -1.45 : -0.45, 2.6, 5, 0.1); return m;
}
