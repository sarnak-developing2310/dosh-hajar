// Collision world: loaded buildings, registered solid meshes ("marks"), decks (flyovers, raised railway, viaducts),
// street level with its kerbs, holes in the street (stairs down), and the river.
//
//   const h = world.addMark({x,y,z}, {bvh,min,max}, quat)   solid mesh; world.dropMark(h) removes it
//   const h = world.addHole({x,z,hx,hz,yaw})                street surface missing here; world.dropArea(h)
//   const h = world.addVoid({x,z,hx,hz,yaw})                building walls ignored here (walk-in shop in a real house); world.dropArea(h)
//   world.addDeck([[x,y,z],...], halfWidth)                 a walkable ribbon above the street
//   world.movers = [{x,z,hx,hz,yaw,y0,y1}]                  boxes that move (cars, buses); refilled each frame by their owner
//   world.floor(x,z,y)                                      height of the surface under y (feet height + step)
//   world.walk(body, dx, dz, dt)                            moves a person; see below
//   world.ray(o, d, max)                                    first hit {t,p,n,what}
import { rayBVH, sphereBVH } from './bvh.js';
import { qRot, qConj } from '../core/math.js';

const HALF = 16384, TS = 512, NT = 64, GC = 32, GN = TS / GC, DC = 64;
const cell = (v) => Math.floor((v + HALF) / DC);
const key = (a, b) => a * 1024 + b;
const put = (map, k, v) => { let g = map.get(k); if (!g) map.set(k, (g = [])); g.push(v); };
const pull = (map, k, v) => { const g = map.get(k); if (!g) return; const i = g.indexOf(v); if (i >= 0) g.splice(i, 1); if (!g.length) map.delete(k); };
const EMPTY = [];

export class CollisionWorld {
  constructor(city) { this.city = city; this.marks = new Set(); this.big = []; this.mg = new Map(); this.areas = new Map(); this.deck = new Map(); this.near = new Map(); this.movers = []; this.stamp = 0; this.edge = true; this.fences = new Map(); this.fenced = new Map(); }

  // ---- lines from the city data: bridges and raised railway become decks, streets are indexed for names
  setLines(L) {
    this.L = L; const { lh, x, z, y } = L; this.nl = lh.length / 7;
    for (let i = 0; i < this.nl; i++) {
      const o = i * 7, c = lh[o], br = lh[o + 2], hw = lh[o + 3] / 2, s = lh[o + 5], n = lh[o + 6]; if (c > 7 || (c === 6 && !br)) continue;
      for (let k = s; k < s + n - 1; k++) {
        const up = Math.max(y[k], y[k + 1]) > 4, el = up && (br || c === 7);
        if (el) this.ribbon(x[k], y[k] / 8, z[k], x[k + 1], y[k + 1] / 8, z[k + 1], hw + 0.5, c);
        if (c <= 5) for (let a = cell(Math.min(x[k], x[k + 1]) - 3); a <= cell(Math.max(x[k], x[k + 1]) + 3); a++) for (let b = cell(Math.min(z[k], z[k + 1]) - 3); b <= cell(Math.max(z[k], z[k + 1]) + 3); b++) put(this.near, key(a, b), k * 65536 * 4 + i);
      }
    }
  }
  ribbon(ax, ay, az, bx, by, bz, hw, c) { const g = { ax, ay, az, bx, by, bz, hw, c, l2: (bx - ax) ** 2 + (bz - az) ** 2 || 1 }; for (let a = cell(Math.min(ax, bx) - hw); a <= cell(Math.max(ax, bx) + hw); a++) for (let b = cell(Math.min(az, bz) - hw); b <= cell(Math.max(az, bz) + hw); b++) put(this.deck, key(a, b), g); }
  addDeck(pts, hw) { for (let k = 0; k < pts.length - 1; k++) this.ribbon(...pts[k], ...pts[k + 1], hw, 9); }
  // calls fn(y) for every raised surface over the point
  decks(x, z, fn) {
    const g = this.deck.get(key(cell(x), cell(z))); if (!g) return;
    for (const s of g) { let t = ((x - s.ax) * (s.bx - s.ax) + (z - s.az) * (s.bz - s.az)) / s.l2; if (t < -0.02 || t > 1.02) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - s.ax - (s.bx - s.ax) * t, z - s.az - (s.bz - s.az) * t) > s.hw) continue; const y = s.ay + (s.by - s.ay) * t; if (y > 0.25) fn(y + 0.1, s); }
  }
  // nearest named road, for the street name read-out
  road(x, z, max = 40) {
    const g = this.near.get(key(cell(x), cell(z))); if (!g) return null; let bd = max, b = null; const { lh, x: X, z: Z } = this.L;
    for (const v of g) { const k = Math.floor(v / 262144), i = v % 262144, dx = X[k + 1] - X[k], dz = Z[k + 1] - Z[k], l = dx * dx + dz * dz || 1; let t = ((x - X[k]) * dx + (z - Z[k]) * dz) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - X[k] - dx * t, z - Z[k] - dz * t), nm = lh[i * 7 + 4]; if (d < bd && nm) { bd = d; b = { name: nm, d, line: i, k }; } }
    return b;
  }

  // ---- railings: thin boxes {x,z,hx,hz,yaw,y0,y1} that stand still, one list for a tile; null takes them away
  fence(id, L) { const at = (m, f) => { for (let a = cell(m.x - 2); a <= cell(m.x + 2); a++) for (let b = cell(m.z - 2); b <= cell(m.z + 2); b++) f(this.fences, key(a, b), m); }; const old = this.fenced.get(id); if (old) { for (const m of old) at(m, pull); this.fenced.delete(id); } if (L) { for (const m of L) at(m, put); this.fenced.set(id, L); } }
  // ---- registered solids and areas
  addMark(p, m, q = [0, 0, 0, 1]) {
    const r = Math.hypot(Math.max(-m.min[0], m.max[0]), Math.max(-m.min[2], m.max[2])) + 0.5, y = p.y || 0;
    const h = { p: [p.x, y, p.z], q, iq: qConj(q), B: m.bvh, r, y0: y + m.min[1], y1: y + m.max[1], s: 0, c: null }; this.marks.add(h);
    if (r > 160) this.big.push(h); else { h.c = [cell(p.x - r), cell(p.x + r), cell(p.z - r), cell(p.z + r)]; for (let a = h.c[0]; a <= h.c[1]; a++) for (let b = h.c[2]; b <= h.c[3]; b++) put(this.mg, key(a, b), h); }
    return h;
  }
  dropMark(h) { if (!h || !this.marks.delete(h)) return; if (!h.c) this.big.splice(this.big.indexOf(h), 1); else for (let a = h.c[0]; a <= h.c[1]; a++) for (let b = h.c[2]; b <= h.c[3]; b++) pull(this.mg, key(a, b), h); }
  marksAt(x, z) { return this.mg.get(key(cell(x), cell(z))) || EMPTY; }
  area(o, kind) { const h = { x: o.x, z: o.z, hx: o.hx, hz: o.hz, s: Math.sin(o.yaw || 0), c: Math.cos(o.yaw || 0), kind }, r = Math.hypot(o.hx, o.hz); h.cc = [cell(o.x - r), cell(o.x + r), cell(o.z - r), cell(o.z + r)]; for (let a = h.cc[0]; a <= h.cc[1]; a++) for (let b = h.cc[2]; b <= h.cc[3]; b++) put(this.areas, key(a, b), h); return h; }
  addHole(o) { return this.area(o, 'hole'); }
  addVoid(o) { return this.area(o, 'void'); }
  dropArea(h) { if (h) for (let a = h.cc[0]; a <= h.cc[1]; a++) for (let b = h.cc[2]; b <= h.cc[3]; b++) pull(this.areas, key(a, b), h); }
  inArea(x, z, kind, pad = 0) { const g = this.areas.get(key(cell(x), cell(z))); if (!g) return null; for (const h of g) { if (h.kind !== kind) continue; const dx = x - h.x, dz = z - h.z; if (Math.abs(dx * h.c - dz * h.s) <= h.hx + pad && Math.abs(dx * h.s + dz * h.c) <= h.hz + pad) return h; } return null; }

  // ---- buildings
  grid(t) {
    if (t.cg) return t.cg; const c = t.coll, n = c.h.length, ox = t.x - TS / 2, oz = t.z - TS / 2, bb = new Float32Array(n * 4), cells = Array.from({ length: GN * GN }, () => []);
    for (let i = 0; i < n; i++) {
      let a = 1e9, b = 1e9, d = -1e9, e = -1e9; for (let k = c.s[i]; k < c.s[i + 1]; k++) { const x = c.v[k * 2], z = c.v[k * 2 + 1]; if (x < a) a = x; if (x > d) d = x; if (z < b) b = z; if (z > e) e = z; }
      bb[i * 4] = a; bb[i * 4 + 1] = b; bb[i * 4 + 2] = d; bb[i * 4 + 3] = e;
      for (let j = Math.max(0, Math.floor((b - oz) / GC)); j <= Math.min(GN - 1, Math.floor((e - oz) / GC)); j++) for (let q = Math.max(0, Math.floor((a - ox) / GC)); q <= Math.min(GN - 1, Math.floor((d - ox) / GC)); q++) cells[j * GN + q].push(i);
    }
    return (t.cg = { bb, cells });
  }
  tileAt(x, z) { return this.city.tiles.get(Math.floor((z + HALF) / TS) * NT + Math.floor((x + HALF) / TS)); }
  // calls fn(tile, building) for buildings whose bounds overlap the box (a building may come twice)
  each(x0, z0, x1, z1, fn) {
    for (let j = Math.floor((z0 + HALF) / TS); j <= Math.floor((z1 + HALF) / TS); j++) for (let i = Math.floor((x0 + HALF) / TS); i <= Math.floor((x1 + HALF) / TS); i++) {
      const t = this.city.tiles.get(j * NT + i); if (!t || !t.coll) continue; const g = this.grid(t), ox = t.x - TS / 2, oz = t.z - TS / 2;
      const a0 = Math.max(0, Math.floor((x0 - ox) / GC)), a1 = Math.min(GN - 1, Math.floor((x1 - ox) / GC)), b0 = Math.max(0, Math.floor((z0 - oz) / GC)), b1 = Math.min(GN - 1, Math.floor((z1 - oz) / GC));
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) for (const k of g.cells[b * GN + a]) { const q = k * 4; if (g.bb[q] > x1 || g.bb[q + 2] < x0 || g.bb[q + 1] > z1 || g.bb[q + 3] < z0) continue; fn(t, k); }
    }
  }
  static inside(c, i, x, z) { let r = false; for (let k = c.s[i], j = c.s[i + 1] - 1; k < c.s[i + 1]; j = k++) { const az = c.v[k * 2 + 1], bz = c.v[j * 2 + 1]; if (az > z !== bz > z && x < ((c.v[j * 2] - c.v[k * 2]) * (z - az)) / (bz - az) + c.v[k * 2]) r = !r; } return r; }
  // nearest point on a building outline: fills E = [distance, dx, dz] (from outline to the point)
  static outline(c, i, x, z) { let bd = 1e9; for (let k = c.s[i], j = c.s[i + 1] - 1; k < c.s[i + 1]; j = k++) { const ax = c.v[j * 2], az = c.v[j * 2 + 1], dx = c.v[k * 2] - ax, dz = c.v[k * 2 + 1] - az, l = dx * dx + dz * dz || 1; let q = ((x - ax) * dx + (z - az) * dz) / l; q = q < 0 ? 0 : q > 1 ? 1 : q; const ex = x - ax - dx * q, ez = z - az - dz * q, d = Math.hypot(ex, ez); if (d < bd) { bd = d; E[1] = ex; E[2] = ez; } } E[0] = bd; return bd; }

  // ---- heights
  // how deep in a pond or canal, smooth between the metre points: above 128 is water
  wetAt(t, g, x, z) { const n = g.n, a = Math.max(0, Math.min(n - 1.001, x - t.x + TS / 2)), b = Math.max(0, Math.min(n - 1.001, z - t.z + TS / 2)), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = j * n + i, w = g.w; return (w[q] * (1 - u) + w[q + 1] * u) * (1 - v) + (w[q + n] * (1 - u) + w[q + n + 1] * u) * v; }
  // nearest dry spot to a point in the water, or null when it is dry already
  shore(x, z) { if (this.groundY(x, z) > -2) return null; for (let r = 0.5; r < 160; r += 0.5) for (let k = 0, m = Math.max(8, Math.round(r * 5)); k < m; k++) { const a = (k / m) * Math.PI * 2, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (this.groundY(X, Z) > -2 && this.groundY(X + Math.cos(a) * 0.5, Z + Math.sin(a) * 0.5) > -2) return [X + Math.cos(a) * 0.4, Z + Math.sin(a) * 0.4]; } return null; }
  // street or pavement level (kerbs from the tile's height grid), river -3, NaN in a hole
  groundY(x, z) { if (this.inArea(x, z, 'hole')) return NaN; if (this.city.sdf(x, z) > 0) return -3; const t = this.tileAt(x, z), g = t && t.gh; if (!g) return 0; if (g.w && this.wetAt(t, g, x, z) > 128) return -3; if (!g.d) return 0; if (g.e) { const n = TS * 4, a = Math.floor((x - t.x + TS / 2) * 4), b = Math.floor((z - t.z + TS / 2) * 4); if (a >= 0 && b >= 0 && a < n && b < n && (g.e[(b * n + a) >> 3] >> ((b * n + a) & 7)) & 1) return 0.1; } const s = (g.n - 1) / TS, i = Math.round((x - t.x + TS / 2) * s), j = Math.round((z - t.z + TS / 2) * s); return g.d[j * g.n + i] / 100; }
  // highest surface at or below y. Sets this.on = 'ground'|'water'|'roof'|'deck'|'mark'|'none'
  floor(x, z, y = 1e9) {
    let h = -1e3; this.on = 'none'; const G = this.groundY(x, z); if (G <= y + 0.01) { h = G; this.on = G < -2.9 ? 'water' : 'ground'; }
    this.each(x, z, x, z, (t, i) => { const H = t.coll.h[i]; if (H <= y && H > h && CollisionWorld.inside(t.coll, i, x, z)) { h = H; this.on = 'roof'; } });
    this.decks(x, z, (d) => { if (d <= y && d > h) { h = d; this.on = 'deck'; } });
    const M = (m) => { if (y <= m.y0 || Math.hypot(x - m.p[0], z - m.p[2]) > m.r) return; const top = Math.min(y, m.y1 + 1), r = this.rayMark(m, [x, top, z], DOWN, top - m.y0 + 1); if (r && top - r.t > h) { h = top - r.t; this.on = 'mark'; this.onMark = m; } };
    for (const m of this.big) M(m); for (const m of this.marksAt(x, z)) M(m); return h;
  }
  rayMark(m, o, d, t) { const lo = qRot(m.iq, [o[0] - m.p[0], o[1] - m.p[1], o[2] - m.p[2]]), r = rayBVH(m.B, lo, qRot(m.iq, d), t); return r && { t: r.t, n: qRot(m.q, r.n), mark: m }; }

  // ---- people
  // body: {p:[x,y,z] feet, r, h, step, vy, on}. Tries to move it by (dx,dz). Walls slide, steps up to body.step are climbed,
  // drops of more than body.drop (default 0.6 m) hold the person back, as a sensible person would. Returns metres really moved.
  walk(b, dx, dz, dt) {
    const P = b.p, r = b.r || 0.28, air = b.on === false, step = air ? 0.16 : b.step || 0.42 /* in the air only what his feet really clear */, drop = b.drop ?? 0.6, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.14)), sx = P[0], sz = P[2]; const inVoid = !!this.inArea(P[0], P[2], 'void', 0.2);
    for (let i = 0; i < n; i++) {
      const ox = P[0], oz = P[2]; P[0] += dx / n; P[2] += dz / n; this.pushOut(b, r, step, inVoid);
      let f = this.floor(P[0], P[2], P[1] + step);
      if (b.on !== false && f < P[1] - drop) { // an edge: slide along it instead of stepping off
        const tx = P[0], tz = P[2]; P[0] = tx; P[2] = oz; f = this.floor(P[0], P[2], P[1] + step); if (f < P[1] - drop) { P[0] = ox; P[2] = tz; f = this.floor(P[0], P[2], P[1] + step); if (f < P[1] - drop) { P[0] = ox; P[2] = oz; f = this.floor(ox, oz, P[1] + step); } }
      }
      if (b.on === false && f < -2 && !b.swim) { P[0] = ox; P[2] = oz; f = this.floor(ox, oz, P[1] + step); } // nobody leaps into a tank or the river
      b.floor = f; if (b.on !== false && f >= P[1] - drop) { P[1] = f; b.vy = 0; b.on = true; }
    }
    if (b.floor === undefined) b.floor = this.floor(P[0], P[2], P[1] + step);
    // in the air until the feet touch: rising is slower than falling, and a landing always ends the jump
    if (air || P[1] > b.floor + 0.02) {
      if (!air) { b.on = false; b.vy = Math.min(0, b.vy || 0); } const v0 = b.vy || 0; b.vy = Math.max(-30, v0 - (v0 > 0 ? 12.5 : 15.5) * dt); P[1] += (v0 + b.vy) * 0.5 * dt;
      if (P[1] <= b.floor && (b.vy <= 0 || b.floor - P[1] > 0.02)) { P[1] = b.floor; b.land = Math.max(0, -b.vy); b.vy = 0; b.on = true; }
    } else if (P[1] < b.floor && b.floor - P[1] <= step + 0.01) { P[1] = b.floor; b.vy = 0; b.on = true; }
    return Math.hypot(P[0] - sx, P[2] - sz);
  }
  // pushes a standing person out of walls, solids and vehicles
  pushOut(b, r, step, inVoid) {
    const P = b.p, y = P[1] + step;
    for (let pass = 0; pass < 2; pass++) {
      let moved = false; const x = P[0], z = P[2];
      if (!inVoid) this.each(x - r, z - r, x + r, z + r, (t, i) => { const c = t.coll; if (c.h[i] < y || y < -0.4) return; const inn = CollisionWorld.inside(c, i, P[0], P[2]), d = CollisionWorld.outline(c, i, P[0], P[2]); if (!inn && d >= r) return; const k = d || 1, m = inn ? -(d + r) : r - d; P[0] += (E[1] / k) * m; P[2] += (E[2] / k) * m; moved = true; });
      const S = (m) => { if (y > m.y1 || P[1] + (b.h || 1.7) < m.y0 || Math.hypot(P[0] - m.p[0], P[2] - m.p[2]) > m.r + r) return; for (const h of [step + r, 1.05, (b.h || 1.7) - r]) { const l = qRot(m.iq, [P[0] - m.p[0], P[1] + h - m.p[1], P[2] - m.p[2]]), s = sphereBVH(m.B, l, r); if (!s) continue; const w = qRot(m.q, s), hl = Math.hypot(w[0], w[2]); if (hl < 1e-5 || Math.abs(w[1]) > hl * 2.2) continue; const k = Math.min(1.6, Math.hypot(w[0], w[1], w[2]) / hl); P[0] += w[0] * k; P[2] += w[2] * k; moved = true; } };
      for (const m of this.big) S(m); for (const m of this.marksAt(P[0], P[2])) S(m);
      const X = (m) => { if (Math.abs(m.x - P[0]) > 12 || Math.abs(m.z - P[2]) > 12 || y > m.y1 || P[1] + 1.6 < m.y0) return; const s = Math.sin(m.yaw), c = Math.cos(m.yaw), ex = P[0] - m.x, ez = P[2] - m.z, lx = ex * c - ez * s, lz = ex * s + ez * c, qx = Math.max(-m.hx, Math.min(m.hx, lx)), qz = Math.max(-m.hz, Math.min(m.hz, lz)); let ux = lx - qx, uz = lz - qz, d = Math.hypot(ux, uz); if (d >= r) return; if (d < 1e-4) { const a = m.hx - Math.abs(lx), g = m.hz - Math.abs(lz); if (a < g) { ux = Math.sign(lx) || 1; uz = 0; d = -a; } else { ux = 0; uz = Math.sign(lz) || 1; d = -g; } } else { ux /= d; uz /= d; } const k = r - d; P[0] += (ux * c + uz * s) * k; P[2] += (-ux * s + uz * c) * k; moved = true; b.hit = m; };
      for (const m of this.movers) X(m); if (this.fenced.size) for (const m of this.fences.get(key(cell(P[0]), cell(P[2]))) || EMPTY) X(m);
      if (!moved) break;
    }
  }

  // ---- general sphere (thrown things, free camera). Moves p in place, returns contacts.
  sphere(p, r) {
    const C = [], push = (nx, ny, nz, d, what) => { p[0] += nx * d; p[1] += ny * d; p[2] += nz * d; C.push({ n: [nx, ny, nz], d, what }); };
    this.each(p[0] - r, p[2] - r, p[0] + r, p[2] + r, (t, i) => { const c = t.coll, H = c.h[i]; if (p[1] - r > H) return; const inn = CollisionWorld.inside(c, i, p[0], p[2]), d = CollisionWorld.outline(c, i, p[0], p[2]), k = d || 1; if (inn) { const up = H + r - p[1]; if (up < d + 1.2) push(0, 1, 0, up, 'roof'); else push(-E[1] / k, 0, -E[2] / k, d + r, 'wall'); } else if (d < r) push(E[1] / k, 0, E[2] / k, r - d, 'wall'); });
    this.decks(p[0], p[2], (y) => { if (p[1] - r < y && p[1] > y - 0.7) push(0, 1, 0, y + r - p[1], 'deck'); else if (p[1] + r > y - 1.4 && p[1] <= y - 0.7) push(0, -1, 0, p[1] + r - (y - 1.4), 'deck'); });
    const S = (m) => { if (p[1] > m.y1 + r || p[1] < m.y0 - r || Math.hypot(p[0] - m.p[0], p[2] - m.p[2]) > m.r + r) return; const s = sphereBVH(m.B, qRot(m.iq, [p[0] - m.p[0], p[1] - m.p[1], p[2] - m.p[2]]), r); if (s) { const w = qRot(m.q, s), d = Math.hypot(...w); if (d > 1e-5) push(w[0] / d, w[1] / d, w[2] / d, d, w[1] / d > 0.7 ? 'roof' : 'wall'); } };
    for (const m of this.big) S(m); for (const m of this.marksAt(p[0], p[2])) S(m);
    const g = this.groundY(p[0], p[2]); if (p[1] - r < g && p[1] > g - 1) push(0, 1, 0, g + r - p[1], g < -2.9 ? 'water' : 'ground'); return C;
  }

  // ---- rays
  ray(o, d, tMax = 1000, opt = {}) {
    let best = tMax, R = null; const set = (t, n, what, ex) => { if (t > 0.001 && t < best) { best = t; R = { t, n, what, ...ex }; } };
    if (d[1] < 0 && o[1] > 0) { const t = -o[1] / d[1], x = o[0] + d[0] * t, z = o[2] + d[2] * t; if (t < best && !this.inArea(x, z, 'hole') && this.city.sdf(x, z) <= 0) { const g = this.groundY(x, z); set(g > 0 ? (g - o[1]) / d[1] : t, UP, 'ground'); } const w = (-3 - o[1]) / d[1]; if (w > 0 && w < best && this.city.sdf(o[0] + d[0] * w, o[2] + d[2] * w) > 0) set(w, UP, 'water'); }
    else if (d[1] > 0 && o[1] < 0) { const t = -o[1] / d[1]; if (t < best && !this.inArea(o[0] + d[0] * t, o[2] + d[2] * t, 'hole')) set(t, DOWN, 'ground'); }
    const hl = Math.hypot(d[0], d[2]), id = ++this.stamp; let steps = 0, x = o[0], z = o[2], tt = 0; const noB = opt.noBuildings || (o[1] < 0 && d[1] <= 0) || !!this.inArea(o[0], o[2], 'void'), seen = SEEN; seen.clear();
    const M = (m) => { if (m.s === id) return; m.s = id; const bx = m.p[0] - o[0], bz = m.p[2] - o[2], tc = hl > 1e-6 ? (bx * d[0] + bz * d[2]) / (hl * hl) : 0, q = Math.max(0, Math.min(best, tc)); if (Math.hypot(bx - d[0] * q, bz - d[2] * q) > m.r) return; const r = this.rayMark(m, o, d, best); if (r) set(r.t, r.n, 'mark', { mark: m }); };
    if (!opt.noMarks) for (const m of this.big) M(m);
    while (tt < best && steps++ < 400) { // walk 32 m cells
      if (!opt.noMarks) for (const m of this.marksAt(x, z)) M(m);
      const t = noB ? null : this.tileAt(x, z);
      if (t && t.coll) {
        const g = this.grid(t), ci = Math.max(0, Math.min(GN - 1, Math.floor((x - t.x + TS / 2) / GC))), cj = Math.max(0, Math.min(GN - 1, Math.floor((z - t.z + TS / 2) / GC)));
        for (const i of g.cells[cj * GN + ci]) {
          const k0 = t.id * 4096 + i; if (seen.has(k0)) continue; seen.add(k0); const c = t.coll, H = c.h[i] + ((c.st[i] & 15) < 7 ? 0.9 : 0);
          if (d[1] < 0 && o[1] > c.h[i]) { const q = (c.h[i] - o[1]) / d[1]; if (q > 0 && q < best && CollisionWorld.inside(c, i, o[0] + d[0] * q, o[2] + d[2] * q)) set(q, UP, 'roof', { tile: t, b: i }); }
          for (let k = c.s[i], j = c.s[i + 1] - 1; k < c.s[i + 1]; j = k++) { const ax = c.v[j * 2], az = c.v[j * 2 + 1], ex = c.v[k * 2] - ax, ez = c.v[k * 2 + 1] - az, den = d[0] * ez - d[2] * ex; if (Math.abs(den) < 1e-9) continue; const q = ((ax - o[0]) * ez - (az - o[2]) * ex) / den, u = ((ax - o[0]) * d[2] - (az - o[2]) * d[0]) / den; if (q > 0 && q < best && u >= 0 && u <= 1) { const y = o[1] + d[1] * q; if (y >= -0.5 && y <= H) { const l = Math.hypot(ex, ez) || 1; let nx = ez / l, nz = -ex / l; if (nx * d[0] + nz * d[2] > 0) { nx = -nx; nz = -nz; } set(q, [nx, 0, nz], 'wall', { tile: t, b: i }); } } }
        }
      }
      if (hl < 1e-6) break; const cx = Math.floor((x + HALF) / GC), cz = Math.floor((z + HALF) / GC), bx = d[0] > 0 ? (cx + 1) * GC - HALF : cx * GC - HALF, bz = d[2] > 0 ? (cz + 1) * GC - HALF : cz * GC - HALF, tx = d[0] ? (bx - o[0]) / d[0] : 1e18, tz = d[2] ? (bz - o[2]) / d[2] : 1e18; tt = Math.min(tx, tz) + 1e-3; x = o[0] + d[0] * tt; z = o[2] + d[2] * tt;
    }
    if (opt.decks) this.decks(o[0], o[2], (y) => { if (d[1] > 0.2 && y > o[1]) set((y - 1.2 - o[1]) / d[1], DOWN, 'deck'); });
    if (R) R.p = [o[0] + d[0] * R.t, o[1] + d[1] * R.t, o[2] + d[2] * R.t]; return R;
  }
  // clear distance for a camera of radius r behind a person: the shortest of five rays
  clear(o, d, max, r = 0.22) { let best = max; const u = Math.abs(d[1]) > 0.95 ? [1, 0, 0] : UP, a = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(...a) || 1, s = [a[0] / l, a[1] / l, a[2] / l], t = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]]; for (const [x, y] of FIVE) { const h = this.ray([o[0] + (s[0] * x + t[0] * y) * r, o[1] + (s[1] * x + t[1] * y) * r, o[2] + (s[2] * x + t[2] * y) * r], d, best + r); if (h && h.t - r < best) best = Math.max(0.15, h.t - r); } return Math.min(best, this.clearMovers(o, d, best, r)); }
  // the same against cars, buses and trams
  clearMovers(o, d, max, r) { let best = max; for (const m of this.movers) { const ex = m.x - o[0], ez = m.z - o[2], R = m.hx + m.hz + max; if (ex * ex + ez * ez > R * R) continue; const S = Math.sin(m.yaw || 0), K = Math.cos(m.yaw || 0), y0 = m.y0 ?? 0, y1 = m.y1 ?? 2; const px = -(ex * K - ez * S), pz = -(ex * S + ez * K), dx = d[0] * K - d[2] * S, dz = d[0] * S + d[2] * K; let a = 0, b = best, ok = true; for (const [p, q, lo, hi] of [[px, dx, -m.hx - r, m.hx + r], [o[1], d[1], y0 - r, y1 + r], [pz, dz, -m.hz - r, m.hz + r]]) { if (Math.abs(q) < 1e-6) { if (p < lo || p > hi) { ok = false; break; } continue; } let t0 = (lo - p) / q, t1 = (hi - p) / q; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) { ok = false; break; } } if (ok && a > 0.05 && a < best) best = Math.max(0.15, a); } return best; }
  // height of whatever is overhead (roof, deck, ceiling), or Infinity under the open sky
  over(x, y, z, max = 60) { let h = Infinity; const r = this.ray([x, y, z], UP, max, { noBuildings: true }); if (r) h = y + r.t; this.decks(x, z, (d) => { if (d - 0.9 > y && d < h) h = d - 0.9; }); return h; }
}
const E = [0, 0, 0], UP = [0, 1, 0], DOWN = [0, -1, 0], SEEN = new Set(), FIVE = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
