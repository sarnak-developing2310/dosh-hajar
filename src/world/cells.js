// Puts cells (world/cell.js) into the world: loads them when the player comes near, draws them, lights them,
// registers what is solid, runs their doors, fans and belts, and lets go of everything when the player leaves.
//
//   const set = new CellSet(g);
//   set.add({ id, x, z, near: 160, far: 220, build: () => cell.data() | Promise, ready: (view) => {}, gone: (view) => {} })
//   set.update(dt) · set.begin(cam) · set.draw(ctx) · set.lamps(r, ctx)      call these from your module
//   view.at('bed') -> { p:[x,y,z], yaw } world space     view.door('door_in', 0..1, hold)     view.on = { lampId: bool }
//   view.world([x,y,z]) / view.local([x,y,z])           view.show = false hides it (its walls stay solid)
//   Heavy cells: build: () => g.city.job('../places/homes.js', 'buildHome', { id }) runs `buildHome(C, args, tools)` in a worker.
import { gl } from '../core/gl.js';
import { StaticMesh, meshPrograms, matTextures } from './meshes.js';
import { qRot, qConj, qMul, qAxis, clamp } from '../core/math.js';

const qYaw = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
export class CellView {
  constructor(d, g) {
    this.d = d; this.g = g; const o = d.o; this.o = o; this.q = qYaw(o.yaw || 0); this.iq = qConj(this.q); this.p = [o.x || 0, o.y || 0, o.z || 0]; this.show = true; this.on = {}; this.handles = []; this.areas = [];
    this.mesh = d.vis ? new StaticMesh(d.vis, this.p, this.q) : null; const W = g.world, P = { x: this.p[0], y: this.p[1], z: this.p[2] };
    if (d.col && W) this.handles.push(W.addMark(P, d.col, this.q));
    this.parts = d.parts.map((p) => { const wp = this.world(p.p), yaw = (o.yaw || 0) + p.yaw, s = { ...p, wp, yaw, q: qYaw(yaw), mesh: new StaticMesh(p.vis, wp, qYaw(yaw)), k: p.open, want: p.open, mark: null, a: 0 }; s.slideW = p.slide ? qRot(this.q, p.slide) : null; this.place(s); return s; });
    this.lampsW = d.lamps.map((l) => ({ ...l, p: this.world(l.p), d: qRot(this.q, l.d) })); this.zones = d.zones.map((z) => ({ ...z, p: this.world(z.p), yaw: (o.yaw || 0) + z.yaw, n: 0 }));
    this.lampsW.forEach((l) => { if (l.zone < 0) l.zone = this.zones.findIndex((z) => this.inZone(z, l.p, 0.05)); });
    const area = (h, fn) => { const p = this.world([h.x, 0, h.z]); return W && this.areas.push(fn.call(W, { ...h, x: p[0], z: p[2], yaw: (o.yaw || 0) + (h.yaw || 0) })); };
    d.holes.forEach((h) => area(h, W.addHole)); d.voids.forEach((h) => area(h, W.addVoid)); this.cuts = d.holes.map((h) => { const p = this.world([h.x, 0, h.z]); return { x: p[0], z: p[2], hx: h.hx, hz: h.hz, yaw: (o.yaw || 0) + (h.yaw || 0) }; });
    if (W) d.belts.forEach((b) => { const p = this.world([b.x, 0, b.z]), h = W.area({ x: p[0], z: p[2], hx: b.hx, hz: b.hz, yaw: (o.yaw || 0) + (b.yaw || 0) }, 'belt'); h.y0 = b.y0 + this.p[1]; h.y1 = b.y1 + this.p[1]; h.v = qRot(this.q, b.v); h.id = b.id; this.areas.push(h); });
    if (g.boards) this.boards = d.boards.map((b) => g.boards.add({ ...b, p: this.world(b.p), yaw: (o.yaw || 0) + b.yaw }));
    const b = d.vis || { min: [-1, 0, -1], max: [1, 1, 1] }; this.r = Math.hypot(Math.max(-b.min[0], b.max[0]), Math.max(-b.min[2], b.max[2])); this.y0 = this.p[1] + b.min[1]; this.y1 = this.p[1] + b.max[1];
  }
  world(l) { const w = qRot(this.q, l); return [w[0] + this.p[0], w[1] + this.p[1], w[2] + this.p[2]]; }
  local(w) { return qRot(this.iq, [w[0] - this.p[0], w[1] - this.p[1], w[2] - this.p[2]]); }
  at(name) { const a = this.d.anchors[name]; return a ? { p: this.world(a.p), yaw: (this.o.yaw || 0) + a.yaw } : null; }
  inZone(z, p, pad = 0) { const dx = p[0] - z.p[0], dz = p[2] - z.p[2], c = Math.cos(z.yaw), s = Math.sin(z.yaw); return Math.abs(dx * c - dz * s) < z.hx + pad && Math.abs(p[1] - z.p[1]) < z.hy + pad && Math.abs(dx * s + dz * c) < z.hz + pad; }
  inside(p, pad = 0) { return this.zones.find((z) => this.inZone(z, p, pad)) || null; }
  part(id) { return this.parts.find((p) => p.id === id); }
  door(id, open, hold = 0) { for (const p of this.parts) if (p.id === id) { p.want = open; p.hold = hold; } }
  place(s) { // moves a piece to its opening amount and refreshes its solid copy
    if (s.swing) s.q = qMul(qYaw(s.yaw), qYaw(s.swing * s.k)); if (s.slideW) s.now = [s.wp[0] + s.slideW[0] * s.k, s.wp[1] + s.slideW[1] * s.k, s.wp[2] + s.slideW[2] * s.k]; else s.now = s.wp;
    s.mesh.pos = s.now; s.mesh.q = s.q; const W = this.g.world; if (s.col && W) { if (s.mark) W.dropMark(s.mark); s.mark = s.k > 0.35 && s.swing ? null : W.addMark({ x: s.now[0], y: s.now[1], z: s.now[2] }, s.col, s.q); }
  }
  update(dt, who) { // who: list of [x,y,z] that doors open for
    for (const s of this.parts) {
      if (s.spin) { s.a = (s.a + s.spin[3] * Math.PI * 2 * dt * (this.on[s.id] === false ? 0 : 1)) % (Math.PI * 2); s.mesh.q = qMul(s.q, qAxis([s.spin[0], s.spin[1], s.spin[2]], s.a)); continue; }
      if (s.auto > 0 && !(s.hold > 0) && !s.locked) { let near = 1e9; for (const p of who) if (Math.abs(p[1] - s.wp[1]) < 2) near = Math.min(near, Math.hypot(p[0] - s.wp[0], p[2] - s.wp[2])); if (near < s.auto) s.want = 1; else if (near > s.auto + 1.2) s.want = 0; } if (s.hold > 0) s.hold -= dt;
      if (Math.abs(s.k - s.want) > 1e-3) { const k0 = s.k; s.k = s.want > s.k ? Math.min(s.want, s.k + dt * s.rate) : Math.max(s.want, s.k - dt * s.rate); this.place(s); if (k0 === 0 || (s.k === 0 && k0 > 0)) this.g.audio && this.g.audio.play && this.g.audio.play(s.k > k0 ? 'door_open' : 'door_close', { p: s.wp, gain: 0.5 }); }
    }
  }
  draw(ctx) { if (!this.show) return; if (this.mesh) this.mesh.draw(ctx); if (ctx.pass === 'height') return; const c = ctx.cam.p; for (const s of this.parts) if (!s.hidden && Math.hypot(s.now[0] - c[0], s.now[2] - c[2]) < 45 && s.mesh.visible(ctx)) s.mesh.draw(ctx); }
  free() { const W = this.g.world; if (W) { this.handles.forEach((h) => W.dropMark(h)); this.areas.forEach((h) => typeof h === 'object' && W.dropArea(h)); this.parts.forEach((s) => s.mark && W.dropMark(s.mark)); } if (this.boards) this.boards.forEach((b) => this.g.boards.drop(b)); if (this.mesh) this.mesh.free(); this.parts.forEach((s) => s.mesh.free()); }
}

export class CellSet {
  constructor(g, o = {}) { this.g = g; this.defs = new Map(); this.live = new Map(); this.busy = 0; this.max = o.max || 2; this.who = []; this.vis = []; }
  add(def) { this.defs.set(def.id, { near: 160, far: 220, y: 0, ...def, state: 0 }); return def; }
  remove(id) { const v = this.live.get(id); if (v) this.close(id, v); this.defs.delete(id); }
  get(id) { return this.live.get(id) || null; }
  close(id, v) { const d = this.defs.get(id); d && d.gone && d.gone(v); v.free(); this.live.delete(id); if (d) d.state = 0; }
  // loads and unloads around the player; cells marked `pin` stay
  update(dt) {
    const p = this.g.player ? this.g.player.p : this.g.cam.p, want = [];
    for (const d of this.defs.values()) { const r = Math.hypot(d.x - p[0], d.z - p[2]); if (d.state === 0 && (r < d.near || d.pin)) want.push([r, d]); else if (d.state === 2 && r > d.far && !d.pin) { const v = this.live.get(d.id); if (v) this.close(d.id, v); } }
    want.sort((a, b) => a[0] - b[0]); for (const [, d] of want) { if (this.busy >= this.max) break; this.open(d); }
    this.who.length = 0; this.who.push(p); if (this.g.people && this.g.people.near) for (const q of this.g.people.near) this.who.push(q); for (const v of this.live.values()) if (Math.hypot(v.p[0] - p[0], v.p[2] - p[2]) < v.r + 30) v.update(dt, this.who);
  }
  open(d) { d.state = 1; this.busy++; return Promise.resolve().then(() => d.build(d)).then((data) => { this.busy--; if (!this.defs.has(d.id)) return null; const v = new CellView(data.data ? data.data() : data, this.g); this.live.set(d.id, v); d.state = 2; d.ready && d.ready(v); return v; }).catch((e) => { this.busy--; d.state = 3; console.error('cell', d.id, e); return null; }); }
  // builds now if needed and resolves with the view (for jumps, sleeping, cut scenes)
  async need(id) { const d = this.defs.get(id); if (!d) return null; if (d.state === 2) return this.live.get(id); if (d.state === 0 || d.state === 3) return this.open(d); while (d.state === 1) await new Promise((r) => setTimeout(r, 30)); return this.live.get(id) || null; }
  begin(cam) {
    const R = this.g.R, c = cam.p, L = []; for (const v of this.live.values()) { const d = Math.hypot(v.p[0] - c[0], v.p[2] - c[2]) - v.r; if (!v.show || d > (v.o.range || 90)) continue; L.push([d, v]); } L.sort((a, b) => a[0] - b[0]); this.vis = L.map((q) => q[1]);
    const Z = []; for (const v of this.vis) { for (const z of v.zones) { z.n = 0; const d = Math.max(0, Math.hypot(z.p[0] - c[0], z.p[1] - c[1], z.p[2] - c[2]) - Math.hypot(z.hx, z.hz)); if (d < 60) Z.push([d, z]); } for (const h of v.cuts) if (Math.hypot(h.x - c[0], h.z - c[2]) < 130) R.addCut(h); }
    Z.sort((a, b) => a[0] - b[0]); for (const [, z] of Z.slice(0, 20)) z.n = R.addRoom({ x: z.p[0], y: z.p[1], z: z.p[2], hx: z.hx, hy: z.hy, hz: z.hz, yaw: z.yaw, amb: z.amb, sky: z.sky });
  }
  draw(ctx) { const c = ctx.cam.p; for (const v of this.vis) { if (ctx.pass === 'shadow' && ctx.cascade > 1 && Math.hypot(v.p[0] - c[0], v.p[2] - c[2]) > ctx.R * 1.6 + v.r) continue; if (v.mesh && !v.mesh.visible(ctx)) continue; v.draw(ctx); } }
  lamps(r, ctx) { const c = ctx.cam.p, E = this.g.env, dark = E ? E.lamps : 1, t = ctx.time || 0; for (const v of this.vis) for (const l of v.lampsW) { const s = v.on[l.id]; if (s === false || (s === undefined && ((l.on === 'night' && dark < 0.05) || (l.on === 'day' && dark > 0.5)))) continue; const d = Math.hypot(l.p[0] - c[0], l.p[1] - c[1], l.p[2] - c[2]); if (d > 55 + l.r) continue; if (!ctx.sphere(l.p[0] - c[0], l.p[1] - c[1], l.p[2] - c[2], l.r)) continue; let k = clamp((55 + l.r - d) / 12, 0, 1) * (l.on === 'night' && s === undefined ? dark : 1); if (l.fl) k *= 1 - l.fl * (0.5 + 0.5 * Math.sin(t * 13 + l.p[0] * 7) * Math.sin(t * 7.3 + l.p[2] * 3)); const z = v.zones[l.zone]; r.addLamp(l.p[0], l.p[1], l.p[2], l.r, l.c[0] * k, l.c[1] * k, l.c[2] * k, l.d[0], l.d[1], l.d[2], l.cone, z ? z.n : 0); } }
  // room the point is in, or null: { view, zone }
  at(p, pad = 0) { for (const v of this.live.values()) { if (Math.hypot(p[0] - v.p[0], p[2] - v.p[2]) > v.r + 2) continue; const z = v.inside(p, pad); if (z) return { view: v, zone: z }; } return null; }
  free() { for (const [id, v] of [...this.live]) this.close(id, v); }
}
