// Kit for spaces people walk through: homes, shops, workplaces, stations, stairs, footbridges, pandals.
//
// A Cell is a Mesh (core/mesh.js: mat, box, cyl, lathe, beam, tube, push/move/rotY/pop ...) that also remembers what is
// solid, where the lamps, rooms and named points are, and which pieces move. It is plain JavaScript with no GPU calls,
// so a cell can be built on the main thread or inside a worker with city.job(). world/cells.js puts it in the world.
//
//   const c = new Cell({ id: 'mess', x, y, z, yaw });          local frame: +x left of forward, +y up, +z forward (yaw)
//   c.skin([M.PLASTER, 0xE8B45A], [M.PLASTER, 0xF3EBD9]);      default wall skins: front (right of a->b), back
//   c.wall(ax,az, bx,bz, y0,y1, { t:.22, open:[{ at:1.5, w:.9, y1:2.1 }, { at:4, w:1.1, y0:.9, y1:2.1, fill:'louvre' }], dado:{h:1.2, mat:[..]} })
//   c.room({ x0,z0,x1,z1, y, h, floor:[..], ceil:[..], wall:[..], out:[..], open:{ n:[{at,w,..}], s:[..], e:[..], w:[..] }, amb:[r,g,b], sky:.2 })
//          sides: n = -z, s = +z, e = +x, w = -x; `at` is the opening's x (n, s) or z (e, w) in the cell's own frame
//   c.slab(x0,z0, x1,z1, y, { t, top:[..], under:[..], holes:[[x0,z0,x1,z1]] })
//   c.stairs({ x,y,z,yaw, w, n, rise, run, tread:[..], riser:[..] })  climbs along +z of yaw; returns the top point
//   c.railing([[x,y,z],...], { h, kind:'bars'|'pipe'|'deco'|'glass'|'jali', mat })
//   c.door({ id, x,y,z,yaw, w,h, kind, hex, auto })            a moving leaf (cells.js opens it when someone is near)
//   c.part({ id, x,y,z,yaw, spin:[ax,ay,az,rps], solid, make:(m)=>{} })   any other moving piece
//   c.lamp(x,y,z, radius, [r,g,b], { dir, cone, on:'always'|'night'|'day', flicker, id })
//   c.zone({ x,y,z,hx,hy,hz, amb, sky })                       light volume (room() makes one for you)
//   c.anchor(name, x,y,z, yaw)    c.board({ x,y,z,yaw,w,h, art })    c.ghost(x,y,z, sx,sy,sz)  invisible solid box
//   c.soft(() => {...})                                        draw without collision (props)
//   c.hole({x,z,hx,hz,yaw})  c.void({...})                     missing street surface / ignored building walls. The street is drawn
//                                                              slightly raised, so cut a hole under every ground floor lower than 0.15 m
//   c.data()                                                   plain data for cells.js (typed arrays, transferable)
import { Mesh } from '../core/mesh.js';
import { buildBVH } from './bvh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
export { Mesh, M };

export class Cell extends Mesh {
  constructor(o = {}) {
    super(); this.o = { id: 'cell', x: 0, y: 0, z: 0, yaw: 0, range: 90, ...o };
    this.gh = new Mesh(); this.marksI = [[0, 1]]; this.solid = 1; this.parts = []; this.lampsL = []; this.zones = []; this.anchors = {}; this.boards = []; this.holes = []; this.voids = []; this.belts = [];
    this.front = [M.PLASTER, 0xf0e6d2]; this.back = [M.PLASTER, 0xf0e6d2];
  }
  skin(front, back) { this.front = front; this.back = back || front; return this; }
  // ---- solid or not
  setSolid(v) { if (v !== this.solid) { this.solid = v; this.marksI.push([this.i.length, v]); } }
  soft(fn) { const k = this.solid; this.setSolid(0); fn(this); this.setSolid(k); return this; }
  hard(fn) { const k = this.solid; this.setSolid(1); fn(this); this.setSolid(k); return this; }
  ghostly(fn) { this.gh.m = this.m.slice(); fn(this.gh); return this; }
  ghost(x, y, z, sx, sy, sz) { return this.ghostly((g) => g.box(x, y, z, sx, sy, sz)); }
  // ---- current transform applied to points and headings
  pt(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  dir(x, y, z) { const m = this.m, a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, c = m[2] * x + m[5] * y + m[8] * z, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
  head(yaw = 0) { return yaw + Math.atan2(this.m[6], this.m[8]); }
  use(s, alt) { const q = s || alt; if (q) this.mat(q[0], q[1], q[2]); return this; }

  // ---- walls. Walking from a to b the "front" face is on your right.
  wall(ax, az, bx, bz, y0, y1, o = {}) {
    const L = Math.hypot(bx - ax, bz - az), t = o.t ?? 0.22, H = y1 - y0, F = o.front || this.front, B = o.back || this.back, h = t / 2; if (L < 0.02 || H < 0.02) return this;
    this.push().move(ax, y0, az).rotY(Math.atan2(-(bz - az), bx - ax));
    const op = (o.open || []).map((q) => ({ y0: 0, y1: 2.1, ...q })).map((q) => ({ ...q, a: Math.max(0, q.at - q.w / 2), b: Math.min(L, q.at + q.w / 2), vs: q.arch ? Math.max(q.y0 + 0.1, q.y1 - (q.rise ?? q.w / 2)) : q.y1 })).sort((p, q) => p.a - q.a);
    const face = (z, s, skin) => {
      const D = o.dado && (o.dado.side === undefined || o.dado.side === s) ? o.dado : null; const quad = (q) => this.poly(s > 0 ? q : q.reverse());
      const rect = (u0, u1, v0, v1) => { if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return; if (D && v0 < D.h - 1e-3 && v1 > D.h + 1e-3) { rect(u0, u1, v0, D.h); rect(u0, u1, D.h, v1); return; } if (D && v1 <= D.h + 1e-3) this.use(D.mat); else this.use(skin); quad([[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z]]); };
      let u = 0; for (const q of op) {
        rect(u, q.a, 0, H); if (q.y0 > 0) rect(q.a, q.b, 0, q.y0);
        if (q.arch) { this.use(skin); const T = arcTop(q); for (let k = 0; k < T.length - 1; k++) quad([[T[k][0], T[k][1], z], [T[k + 1][0], T[k + 1][1], z], [T[k + 1][0], H, z], [T[k][0], H, z]]); } else rect(q.a, q.b, q.y1, H);
        u = q.b;
      } rect(u, L, 0, H);
    };
    if (F !== null) face(h, 1, F); if (B !== null) face(-h, -1, B);
    for (const q of op) { // reveals: the thickness you see inside an opening
      this.use(q.reveal || o.reveal, B); const T = arcTop(q); this.poly([[q.a, q.y0, h], [q.a, q.y0, -h], [q.a, q.vs, -h], [q.a, q.vs, h]], 0.85); this.poly([[q.b, q.y0, -h], [q.b, q.y0, h], [q.b, q.vs, h], [q.b, q.vs, -h]], 0.85);
      if (q.y0 > 0) this.poly([[q.a, q.y0, h], [q.b, q.y0, h], [q.b, q.y0, -h], [q.a, q.y0, -h]], 0.95);
      for (let k = 0; k < T.length - 1; k++) this.poly([[T[k][0], T[k][1], -h], [T[k + 1][0], T[k + 1][1], -h], [T[k + 1][0], T[k + 1][1], h], [T[k][0], T[k][1], h]], 0.75);
      if (q.y0 > 0.3 || q.block) this.ghost((q.a + q.b) / 2, q.y0, 0, q.b - q.a, q.y1 - q.y0, t);
      if (q.fill) this.fill(q, t, o);
    }
    if (o.cap !== false) { this.use(o.capMat, B); this.poly([[0, H, h], [L, H, h], [L, H, -h], [0, H, -h]]); }
    if (o.ends !== false) { this.use(F || B); this.poly([[0, 0, -h], [0, 0, h], [0, H, h], [0, H, -h]]); this.poly([[L, 0, h], [L, 0, -h], [L, H, -h], [L, H, h]]); }
    if (o.skirt) { this.use(o.skirt.mat); const e = o.skirt.t || 0.02, sh = o.skirt.h || 0.12; let u = 0; for (const q of [...op.filter((q) => q.y0 < 0.05), { a: L, b: L }]) { for (const s of [1, -1]) if (o.skirt.side === undefined || o.skirt.side === s) { if (q.a - u > 0.05) this.box((u + q.a) / 2, 0, s * (h + e / 2), q.a - u, sh, e); } u = q.b; } }
    return this.pop();
  }
  // what sits in an opening: 'louvre' (green slatted shutters), 'glass', 'bars' (iron rods), 'grille' (patterned iron), or a list
  fill(q, t, o) {
    const w = q.b - q.a, hh = q.y1 - q.y0, cx = (q.a + q.b) / 2, list = Array.isArray(q.fill) ? q.fill : [q.fill], hx = q.hex ?? 0x2f6b4f;
    this.soft(() => { for (const f of list) this.at(cx, q.y0, 0, () => {
      if (f === 'louvre' || f === 'louvre_open') { const op = f === 'louvre_open' ? q.swing ?? 1.75 : q.swing ?? 0, z = -t / 2 * (q.side ?? 1); frame(this, w, hh, 0.055, 0.07, [M.PAINT, hx, { r: 1.1 }], z * 0.8); for (const s of [-1, 1]) this.push().move(s * (w / 2 - 0.03), 0, z).rotY(-s * op * (q.side ?? 1)).move(-s * (w / 4 - 0.015), 0, 0), louvre(this, w / 2 - 0.05, hh - 0.08, hx), this.pop(); }
      else if (f === 'glass') { frame(this, w, hh, 0.05, 0.05, [q.frame || M.WOOD, q.frameHex ?? 0xb48a5a]); this.mat(M.GLASS, 0xcfe2e2, { r: 0.8 }); const n = q.panes || Math.max(1, Math.round(w / 0.55)); for (let k = 0; k < n; k++) this.box(-w / 2 + (k + 0.5) * w / n, 0.03, 0, w / n - 0.03, hh - 0.06, 0.012); this.use([q.frame || M.WOOD, q.frameHex ?? 0xb48a5a]); for (let k = 1; k < n; k++) this.box(-w / 2 + k * w / n, 0, 0, 0.035, hh, 0.045); if (hh > 1.3) this.box(0, hh * 0.68, 0, w, 0.035, 0.045); }
      else if (f === 'bars') { this.mat(M.PAINT, q.barHex ?? 0x3a3f45, { r: 0.9, metal: 0.4 }); const n = Math.max(3, Math.round(w / 0.115)); for (let k = 1; k < n; k++) this.box(-w / 2 + (k * w) / n, 0, 0, 0.014, hh, 0.014); for (const y of [0.12, hh * 0.5, hh - 0.12]) this.box(0, y, 0, w, 0.022, 0.01); }
      else if (f === 'grille') grille(this, w, hh, q.barHex ?? 0x55606a, q.pattern);
    }); });
  }
  // ---- a rectangular room: four walls facing in, floor, ceiling, light volume. Sides: n = -z, s = +z, e = +x, w = -x
  room(r) {
    const { x0, z0, x1, z1 } = r, y = r.y || 0, h = r.h || 3, t = r.t ?? 0.22, k = t / 2, op = r.open || {}, S = r.skip || ''; const inn = r.wall || this.back, out = r.out === undefined ? this.front : r.out;
    // openings are given at their real x (n, s) or z (e, w); walls run so that their front looks into the room
    const pos = { n: (v) => v - (x0 - k), s: (v) => x1 + k - v, w: (v) => z1 + k - v, e: (v) => v - (z0 - k) }; const W = (s, ax, az, bx, bz) => { if (!S.includes(s)) this.wall(ax, az, bx, bz, y, y + h, { t, front: inn, back: out, open: (op[s] || []).map((q) => ({ ...q, at: pos[s](q.at) })), dado: r.dado && { side: 1, ...r.dado }, skirt: r.skirt && { side: 1, ...r.skirt }, reveal: r.reveal || inn, cap: r.cap, ends: false }); };
    W('n', x0 - k, z0 - k, x1 + k, z0 - k); W('s', x1 + k, z1 + k, x0 - k, z1 + k); W('w', x0 - k, z1 + k, x0 - k, z0 - k); W('e', x1 + k, z0 - k, x1 + k, z1 + k);
    if (r.floor) { this.use(r.floor); this.poly([[x0 - k, y, z1 + k], [x1 + k, y, z1 + k], [x1 + k, y, z0 - k], [x0 - k, y, z0 - k]]); }
    if (r.ceil) { this.use(r.ceil); this.poly([[x0 - k, y + h, z0 - k], [x1 + k, y + h, z0 - k], [x1 + k, y + h, z1 + k], [x0 - k, y + h, z1 + k]]); }
    if (r.amb !== null) this.zone({ x: (x0 + x1) / 2, y: y + h / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + k, hy: h / 2 + 0.1, hz: (z1 - z0) / 2 + k, amb: r.amb || [0.34, 0.29, 0.25], sky: r.sky ?? 0.12, id: r.id }); return this;
  }
  // ---- horizontal slab with rectangular holes
  slab(x0, z0, x1, z1, y, o = {}) {
    const t = o.t ?? 0.16, X = [x0, x1], Z = [z0, z1], H = o.holes || []; for (const h of H) { X.push(h[0], h[2]); Z.push(h[1], h[3]); } const xs = [...new Set(X)].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b), zs = [...new Set(Z)].filter((v) => v >= z0 && v <= z1).sort((a, b) => a - b);
    const open = (a, b) => a <= x0 || a >= x1 || b <= z0 || b >= z1 || H.some((h) => a > h[0] && a < h[2] && b > h[1] && b < h[3]);
    for (let j = 0; j < zs.length - 1; j++) { let i = 0; while (i < xs.length - 1) { const cz = (zs[j] + zs[j + 1]) / 2; if (open((xs[i] + xs[i + 1]) / 2, cz)) { i++; continue; } let e = i; while (e + 1 < xs.length - 1 && !open((xs[e + 1] + xs[e + 2]) / 2, cz)) e++; const a = xs[i], b = xs[e + 1], c = zs[j], d = zs[j + 1]; this.use(o.top, this.front); if (o.top !== null) this.poly([[a, y, d], [b, y, d], [b, y, c], [a, y, c]]); if (o.under !== null) { this.use(o.under, this.back); this.poly([[a, y - t, c], [b, y - t, c], [b, y - t, d], [a, y - t, d]]); } i = e + 1; } }
    this.use(o.edge || o.under, this.back); if (o.edge !== null) for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1], mx = (a + b) / 2, mz = (c + d) / 2, e = 1e-3; if (open(mx, mz)) continue; if (open(a - e, mz)) this.poly([[a, y - t, c], [a, y - t, d], [a, y, d], [a, y, c]]); if (open(b + e, mz)) this.poly([[b, y - t, d], [b, y - t, c], [b, y, c], [b, y, d]]); if (open(mx, c - e)) this.poly([[b, y - t, c], [a, y - t, c], [a, y, c], [b, y, c]]); if (open(mx, d + e)) this.poly([[a, y - t, d], [b, y - t, d], [b, y, d], [a, y, d]]); }
    return this;
  }
  // ---- a straight flight. Real steps to look at, a smooth hidden ramp to walk on. Climbs towards +z of its yaw.
  stairs(o) {
    const { w = 1.1, n = 10, rise = 0.165, run = 0.28 } = o, T = o.tread || [M.PLASTER, 0x9c3b2e, { r: 0.6 }], R = o.riser || T, S = o.side || R, L = n * run, H = n * rise, nose = o.nose ?? 0.015;
    this.push().move(o.x || 0, o.y || 0, o.z || 0).rotY(o.yaw || 0);
    this.soft(() => {
      for (let k = 0; k < n; k++) { const z = k * run, y = k * rise; this.use(R); this.poly([[w / 2, y, z], [-w / 2, y, z], [-w / 2, y + rise, z], [w / 2, y + rise, z]], [0.75, 0.75, 1, 1]); this.use(T); this.poly([[-w / 2, y + rise, z + run], [w / 2, y + rise, z + run], [w / 2, y + rise, z - nose], [-w / 2, y + rise, z - nose]], [0.8, 0.8, 1, 1]); if (o.edge) { this.use(o.edge); this.box(0, y + rise - 0.002, z + 0.02, w * 0.98, 0.006, 0.05, { skip: 'b' }); } }
      if (o.closed !== false) { this.use(S); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const z = k * run, y0 = o.under === 'slab' ? Math.max(0, k * rise - 0.22) : 0, q = [[s * w / 2, y0, z], [s * w / 2, o.under === 'slab' ? Math.max(0, (k + 1) * rise - 0.22) : 0, z + run], [s * w / 2, (k + 1) * rise, z + run], [s * w / 2, (k + 1) * rise, z]]; this.poly(s > 0 ? q.reverse() : q); } if (o.under === 'slab') { this.use(o.belly || S); this.poly([[-w / 2, -0.22, 0], [w / 2, -0.22, 0], [w / 2, H - 0.22, L], [-w / 2, H - 0.22, L]]); } }
    });
    this.ghostly((g) => { const a = -0.5 * run, b = (n - 0.5) * run; g.poly([[-w / 2, 0, a], [-w / 2, H, b], [w / 2, H, b], [w / 2, 0, a]].reverse()); g.poly([[-w / 2, H, b], [-w / 2, H, L + 0.02], [w / 2, H, L + 0.02], [w / 2, H, b]].reverse()); if (o.wallsUnder !== false && H > 1) { g.box(-w / 2, 0, L * 0.72, 0.04, H * 0.72, L * 0.5); g.box(w / 2, 0, L * 0.72, 0.04, H * 0.72, L * 0.5); } });
    if (o.rail) for (const s of o.rail === 'both' ? [-1, 1] : [o.rail === 'left' ? 1 : -1]) this.railing([[s * (w / 2 - 0.05), rise, 0], [s * (w / 2 - 0.05), H, L - run]], o.railing || {});
    const top = this.pt(0, H, L); this.pop(); return top;
  }
  ramp(x, y, z, yaw, w, L, H, skin) { this.push().move(x, y, z).rotY(yaw); this.use(skin, this.front); this.poly([[-w / 2, 0, 0], [-w / 2, H, L], [w / 2, H, L], [w / 2, 0, 0]].reverse()); this.pop(); return this; }
  // ---- railings along a line of floor points
  railing(pts, o = {}) {
    const h = o.h ?? 0.95, k = o.kind || 'bars', m = o.mat || [M.PAINT, 0x3a3f45, { r: 0.8, metal: 0.5 }], rail = o.top || m;
    this.soft(() => { for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), H = b[1] - a[1], up = (p, d) => [p[0], p[1] + d, p[2]], at = (f, d) => [a[0] + (b[0] - a[0]) * f, a[1] + H * f + d, a[2] + (b[2] - a[2]) * f]; if (L < 0.05) continue;
      this.use(rail); this.beam(up(a, h), up(b, h), o.tw || 0.06, o.th || 0.045, { caps: true }); this.use(m);
      if (k === 'pipe') { for (const f of [0.35, 0.68]) this.beam(up(a, h * f), up(b, h * f), 0.035, 0.035); const n = Math.max(1, Math.round(L / 1.6)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0); this.box(p[0], p[1], p[2], 0.045, h, 0.045, { skip: 'tb' }); } }
      else if (k === 'glass') { this.mat(M.GLASS, 0xd6ecec, { r: 0.7 }); this.beam(up(a, h * 0.5), up(b, h * 0.5), 0.012, h * 0.86); this.use(m); const n = Math.max(1, Math.round(L / 1.4)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0); this.box(p[0], p[1], p[2], 0.05, h, 0.05, { skip: 'tb' }); } }
      else if (k === 'jali') { this.beam(up(a, h * 0.46), up(b, h * 0.46), 0.08, h * 0.88); }
      else { this.beam(up(a, 0.09), up(b, 0.09), 0.03, 0.02); const n = Math.max(2, Math.round(L / 0.12)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0.09), post = q % 10 === 0; this.box(p[0], p[1] - (post ? 0.09 : 0), p[2], post ? 0.03 : 0.013, h - (post ? 0 : 0.09), post ? 0.03 : 0.013, { skip: 'tb' }); } if (k === 'deco') { const c = Math.max(1, Math.round(L / 0.48)); for (let q = 0; q < c; q++) { const p = at((q + 0.5) / c, h * 0.52); this.push().move(...p).rotY(Math.atan2(-(b[2] - a[2]), b[0] - a[0])).rotX(Math.PI / 2); this.torus(0, 0, 0, 0.15, 0.009, 14, 4); this.torus(0, 0, 0, 0.07, 0.008, 10, 4); this.pop(); } } }
    } });
    this.ghostly((g) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; g.poly([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1] + 1.15, b[2]], [a[0], a[1] + 1.15, a[2]]]); } }); return this;
  }
  // ---- moving pieces
  part(o) { const m = new Mesh(); o.make(m); const p = this.pt(o.x || 0, o.y || 0, o.z || 0); this.parts.push({ id: o.id || 'part' + this.parts.length, kind: o.kind || 'part', p, yaw: this.head(o.yaw || 0), spin: o.spin || null, slide: o.slide ? this.dir(...o.slide).map((v) => v * Math.hypot(...o.slide)) : null, swing: o.swing || 0, solid: !!o.solid, auto: o.auto ?? 0, open: o.open || 0, rate: o.rate || 2.2, on: o.on || 'always', m }); return this; }
  // hinged or sliding door leaf in an opening. (x,y,z) = middle of the sill, yaw = way you face when walking through
  door(o) {
    const { w = 0.9, h = 2.05, kind = 'panel', hex = 0x2f6b4f } = o, id = o.id || 'door' + this.parts.length, leaf = (m, lw, k) => (DOORS[kind] || DOORS.panel)(m, lw, h, hex, k), two = o.two ?? w > 1.15; if (o.frame !== false) this.push().move(o.x, o.y || 0, o.z).rotY(o.yaw || 0), frame(this, w, h, 0.06, o.t || 0.12, [M.PAINT, o.frameHex ?? hex, { r: 1.1 }], 0, true), this.pop();
    this.push().move(o.x, o.y || 0, o.z).rotY(o.yaw || 0); const lw = (two ? w / 2 : w) - 0.02;
    for (const s of two ? [1, -1] : [o.hinge === 'right' ? -1 : 1]) { const base = { id, kind: 'door', solid: true, auto: o.auto ?? 1.5, open: o.open || 0, rate: o.rate, on: 'always' }; if (kind === 'slide' || kind === 'collapsible') this.part({ ...base, x: s * lw / 2, slide: [s * lw * (kind === 'slide' ? 0.96 : 0.8), 0, 0], make: (m) => leaf(m, lw, s) }); else this.part({ ...base, x: s * (w / 2 - 0.01), swing: s * (o.out ? 1 : -1) * 1.72, make: (m) => { m.push().move(-s * lw / 2, 0, 0); leaf(m, lw, s); m.pop(); } }); }
    this.pop(); if (o.name) this.anchor(o.name, o.x, o.y || 0, o.z, o.yaw || 0); return this;
  }
  // ---- light, points, writing, openings in the street
  lamp(x, y, z, r, c, o = {}) { this.lampsL.push({ p: this.pt(x, y, z), r, c, d: o.dir ? this.dir(...o.dir) : [0, 0, 0], cone: o.cone || 0, on: o.on || 'always', fl: o.flicker || 0, id: o.id || null, zone: o.zone ?? -1 }); return this; }
  zone(o) { this.zones.push({ id: o.id || null, p: this.pt(o.x, o.y, o.z), hx: o.hx, hy: o.hy, hz: o.hz, yaw: this.head(o.yaw || 0), amb: o.amb, sky: o.sky ?? 0 }); return this.zones.length - 1; }
  anchor(name, x, y, z, yaw = 0) { this.anchors[name] = { p: this.pt(x, y, z), yaw: this.head(yaw) }; return this; }
  board(o) { this.boards.push({ ...o, p: this.pt(o.x || 0, o.y || 0, o.z || 0), yaw: this.head(o.yaw || 0) }); return this; }
  hole(o) { const p = this.pt(o.x, 0, o.z); this.holes.push({ x: p[0], z: p[2], hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0) }); return this; }
  void(o) { const p = this.pt(o.x, 0, o.z); this.voids.push({ x: p[0], z: p[2], hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0) }); return this; }
  // moving walkway or escalator: carries whoever stands on it
  belt(o) { const p = this.pt(o.x, o.y || 0, o.z); this.belts.push({ x: p[0], z: p[2], y0: p[1] + (o.y0 ?? -0.3), y1: p[1] + (o.y1 ?? 3), hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0), v: this.dir(...o.dir).map((q) => q * (o.speed || 0.5)), id: o.id || null }); return this; }
  // ---- everything as plain data. {vis, col, parts, lamps, zones, anchors, boards, holes, voids, belts}
  data() {
    const idx = [], mk = [...this.marksI, [this.i.length, 0]]; for (let k = 0; k < mk.length - 1; k++) if (mk[k][1]) for (let j = mk[k][0]; j < mk[k + 1][0]; j++) idx.push(this.i[j]);
    const base = this.p.length / 3, pos = Float32Array.from([...chunk(this.p), ...chunk(this.gh.p)].flat()); for (const j of this.gh.i) idx.push(j + base);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const j of idx) for (let a = 0; a < 3; a++) { const v = pos[j * 3 + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
    return { o: this.o, vis: this.i.length ? this.build() : null, col: idx.length ? { bvh: buildBVH(pos, idx), min: mn, max: mx } : null, parts: this.parts.map(({ m, ...p }) => ({ ...p, vis: m.build(), col: p.solid ? solidOf(m) : null })), lamps: this.lampsL, zones: this.zones, anchors: this.anchors, boards: this.boards, holes: this.holes, voids: this.voids, belts: this.belts };
  }
}
const chunk = (a) => { const r = []; for (let k = 0; k < a.length; k += 20000) r.push(a.slice(k, k + 20000)); return r; };
export const solidOf = (m) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let k = 0; k < m.p.length; k++) { const a = k % 3; if (m.p[k] < mn[a]) mn[a] = m.p[k]; if (m.p[k] > mx[a]) mx[a] = m.p[k]; } return { bvh: buildBVH(Float32Array.from(m.p), m.i), min: mn, max: mx }; };
const arcTop = (q) => { if (!q.arch) return [[q.a, q.y1], [q.b, q.y1]]; const T = [], n = q.seg || 10, c = (q.a + q.b) / 2, w = (q.b - q.a) / 2, r = q.y1 - q.vs; for (let k = 0; k <= n; k++) { const a = Math.PI - (Math.PI * k) / n; T.push([c + Math.cos(a) * w, q.vs + Math.sin(a) * r]); } return T; };

// ---- joinery drawn around x = 0, sill at y = 0, in the plane z = 0
export function frame(m, w, h, b, d, skin, z = 0, noSill) { m.mat(...skin); for (const s of [-1, 1]) m.box(s * (w / 2 - b / 2), 0, z, b, h, d); m.box(0, h - b, z, w - b * 2, b, d); if (!noSill) m.box(0, 0, z, w - b * 2, b, d); }
export function louvre(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1.1 }); const b = 0.055, n = Math.max(4, Math.round((h - 0.2) / 0.075)); for (const s of [-1, 1]) m.box(s * (w / 2 - b / 2), 0, 0, b, h, 0.032); for (const y of [0, h * 0.5 - b / 2, h - b]) m.box(0, y, 0, w - b * 2, b, 0.032); const iw = w - b * 2; for (let k = 0; k < n; k++) { const y = 0.075 + ((h - 0.15) * (k + 0.5)) / n; if (Math.abs(y - h * 0.5) < 0.04) continue; m.poly([[-iw / 2, y - 0.03, 0.014], [iw / 2, y - 0.03, 0.014], [iw / 2, y + 0.03, -0.012], [-iw / 2, y + 0.03, -0.012]]); m.poly([[iw / 2, y - 0.034, 0.012], [-iw / 2, y - 0.034, 0.012], [-iw / 2, y + 0.026, -0.014], [iw / 2, y + 0.026, -0.014]], 0.8); } m.beam([0, 0.1, 0.022], [0, h - 0.1, 0.022], 0.014); }
export function grille(m, w, h, hex, pattern = 'deco') { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.4 }); const R = (x, y, sx, sy) => m.box(x, y, 0, sx, sy, 0.012); R(0, 0, w, 0.02); R(0, h - 0.02, w, 0.02); for (const s of [-1, 1]) R(s * (w / 2 - 0.01), 0, 0.02, h); if (pattern === 'diamond') { const s = 0.16, n = Math.ceil((w + h) / s); for (let k = -n; k < n; k++) for (const d of [1, -1]) { const x0 = k * s; let a = [x0, 0], b = [x0 + d * h, h]; const cl = (p, q) => { const lim = w / 2; if (p[0] < -lim || p[0] > lim) { const t = ((p[0] < 0 ? -lim : lim) - p[0]) / (q[0] - p[0]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; } return p; }; if (Math.max(a[0], b[0]) < -w / 2 || Math.min(a[0], b[0]) > w / 2) continue; a = cl(a, b); b = cl(b, a); if (Math.abs(a[1] - b[1]) > 0.04) m.beam([a[0], a[1], 0], [b[0], b[1], 0], 0.01); } } else { const n = Math.max(2, Math.round(w / 0.16)); for (let k = 1; k < n; k++) R(-w / 2 + (k * w) / n, 0, 0.012, h); const c = Math.max(1, Math.round(w / 0.42)); for (const y of h > 1 ? [h * 0.25, h * 0.75] : [h * 0.5]) for (let k = 0; k < c; k++) { m.push().move(-w / 2 + ((k + 0.5) * w) / c, y, 0).rotX(Math.PI / 2); m.torus(0, 0, 0, Math.min(0.15, w / c / 2.4), 0.007, 14, 4); m.pop(); } } }
export const DOORS = {
  panel(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.038); for (const [y, k] of [[0.12, h * 0.36], [h * 0.36 + 0.24, h * 0.6 - 0.36]]) for (const s of w > 0.6 ? [-1, 1] : [0]) for (const z of [-1, 1]) m.box(s * w * 0.225, y, z * 0.024, w * (s ? 0.33 : 0.7), k, 0.014); m.mat(M.BRUSHED, 0xd9b66a); for (const z of [-1, 1]) m.sphere(w * 0.38, h * 0.47, z * 0.05, 0.026, 8, 6); },
  flush(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.035); m.mat(M.BRUSHED, 0xcfcfcf); for (const z of [-1, 1]) m.box(w * 0.36, h * 0.46, z * 0.04, 0.13, 0.02, 0.02); },
  louvre(m, w, h, hex) { louvre(m, w, h, hex); },
  plank(m, w, h, hex) { m.mat(M.WOOD, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.035); m.mat(M.STEEL, 0x50545a); for (const y of [h * 0.18, h * 0.8]) for (const z of [-1, 1]) m.box(0, y, z * 0.022, w * 0.94, 0.04, 0.008); },
  tin(m, w, h, hex) { m.mat(M.TIN, hex); m.box(0, 0, 0, w, h, 0.02); m.mat(M.STEEL, 0x8a8f94); for (const y of [0.05, h * 0.5, h - 0.08]) m.box(0, y, 0.016, w, 0.04, 0.02); },
  glass(m, w, h, hex) { m.mat(M.BRUSHED, hex); for (const s of [-1, 1]) m.box(s * (w / 2 - 0.02), 0, 0, 0.04, h, 0.04); m.box(0, 0, 0, w, 0.08, 0.04); m.box(0, h - 0.06, 0, w, 0.06, 0.04); m.mat(M.GLASS, 0xd2e6e6, { r: 0.7 }); m.box(0, 0.08, 0, w - 0.06, h - 0.14, 0.01); m.mat(M.BRUSHED, 0xd8d8d8); for (const z of [-1, 1]) m.box(w * 0.38, h * 0.4, z * 0.05, 0.025, 0.4, 0.025); },
  slide(m, w, h, hex) { DOORS.glass(m, w, h, hex); },
  collapsible(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.5 }); const n = Math.max(4, Math.round(w / 0.11)); for (let k = 0; k <= n; k++) m.box(-w / 2 + (k * w) / n, 0, 0, 0.02, h, 0.02); for (let k = 0; k < n; k += 1) for (const y of [0.25, h * 0.38, h * 0.62, h - 0.45]) { const a = -w / 2 + (k * w) / n, b = a + w / n; m.beam([a, y, 0.014], [b, y + 0.2, 0.014], 0.012, 0.005); m.beam([b, y, -0.014], [a, y + 0.2, -0.014], 0.012, 0.005); } },
};
// Rolling shop shutter, `up` 0 closed .. 1 rolled away
export function rollShutter(m, w, h, hex, up = 0) { m.mat(M.TIN, hex, { r: 0.9 }); const y0 = (h - 0.3) * up, n = Math.max(1, Math.round((h - 0.3 - y0) / 0.09)); for (let k = 0; k < n; k++) { const y = y0 + (k * (h - 0.3 - y0)) / n, d = (h - 0.3 - y0) / n; m.poly([[-w / 2, y, 0.012], [w / 2, y, 0.012], [w / 2, y + d * 0.55, 0.03], [-w / 2, y + d * 0.55, 0.03]]); m.poly([[-w / 2, y + d * 0.55, 0.03], [w / 2, y + d * 0.55, 0.03], [w / 2, y + d, 0.012], [-w / 2, y + d, 0.012]]); } m.mat(M.STEEL, 0x767b80); m.box(0, h - 0.3, 0.02, w + 0.1, 0.3, 0.3); if (y0 < h - 0.4) m.box(0, y0, 0.02, w, 0.05, 0.04); for (const s of [-1, 1]) m.box(s * (w / 2 + 0.03), 0, 0.02, 0.06, h - 0.3, 0.07); }
