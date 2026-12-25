// Homes whose rooms are not built yet: ask at the door, and once it is yours, sleep and wash behind it. The talk, the price and the
// rules are g.sim's (meetLandlord, housing). A home with real rooms (mess_amherst, youth_moulali) looks after itself in index.js.
import { HOMES } from '../sim/homes.js';
const BUILT = new Set(['mess_amherst', 'youth_moulali']);
// the middle of the wall that looks at the street (off = metres along it), and a step in front of it. P = a record of data/plots.json
export function frontDoor(P, off = 0) {
  if (!P || !P.front) return null; const i = P.front.i, a = P.p[i], b = P.p[(i + 1) % P.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = 0.5 + Math.max(-0.35, Math.min(0.35, off / L));
  let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; const x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k; if ((x - P.x) * nx + (z - P.z) * nz < 0) { nx = -nx; nz = -nz; }
  return { p: [x + nx * 1.5, 0.2, z + nz * 1.5], wall: { p: [x + nx * 0.16, 1.62, z + nz * 0.16], yaw: Math.atan2(nx, nz) } };
}
export class HomeDoors {
  constructor(g, lie) { this.g = g; this.lie = lie; this.near = new Map(); this.t = 0; this.at = null; }
  list() { if (!this.at) { const P = this.g.data && this.g.data.plots; if (!P) return []; this.at = HOMES.filter((h) => h.plot && !BUILT.has(h.plot) && h.open !== false).map((h) => ({ h, ...(frontDoor(P[h.plot]) || {}) })).filter((q) => q.p); } return this.at; }
  door(id) { const q = this.list().find((o) => o.h.id === id); return q ? q.p : null; }
  mine(h) { const s = this.g.s; return !!((s.home && s.home.id === h.id) || (s.stay && s.stay.id === h.id && s.stay.until > this.g.clock.t)); }
  spot(q) {
    const g = this.g, h = q.h, per = h.per === 'night' ? 'a night' : 'a month', off = [g.spots.add({ id: 'home_' + h.id, p: q.p, r: 2.2, label: () => (this.mine(h) ? 'Go in' : 'Ask about a room'), sub: () => (this.mine(h) ? h.name : `₹${h.rent.toLocaleString('en-IN')} ${per}`), bn: () => (this.mine(h) ? 'বাড়ি' : 'ঘর আছে?'), when: () => !(g.story && g.story.run) && !!g.sim, fn: () => this.act(h) })];
    if (g.boards) { const b = g.boards.add({ p: q.wall.p, yaw: q.wall.yaw, w: 0.9, h: 0.5, range: 40, art: { bg: '#1f4e9c', border: '#f5e6b8', style: 'enamel', lines: [{ t: h.per === 'night' ? 'লজ · ঘর খালি' : 'ঘর ভাড়া', s: 0.44, y: 0.36, w: 800, c: '#fff3d0' }, { t: h.per === 'night' ? 'ROOMS' : 'TO LET', s: 0.22, y: 0.76, w: 700, c: '#f5c518' }] } }); off.push(() => g.boards.drop(b)); }
    return off;
  }
  async act(h) {
    const g = this.g, U = g.ui, H = g.sim.housing; if (!this.mine(h)) return g.sim.meetLandlord(h.id);
    if (g.s.home && g.s.home.id === h.id && H.knock) { const r = H.knock(); if (r && !r.in) { if (U && U.say) await U.say(null, r.line); return; } }
    const k = U && U.menu ? await U.menu({ title: h.name, bn: h.bn, items: [{ id: 'bed', t: 'Lie down' }, { id: 'wash', t: 'Wash' }], no: 'Go out again' }) : 'bed'; if (k === 'bed') return this.lie(); if (k === 'wash' && g.sim.wash) { const r = await g.sim.wash(); if (r && r.line && U.toast) U.toast(r.line, { icon: 'drop' }); }
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.9; const p = this.g.player && this.g.player.p; if (!p || !this.g.spots) return;
    for (const q of this.list()) { const d = Math.hypot(q.p[0] - p[0], q.p[2] - p[2]), k = q.h.id, on = this.near.has(k); if (!on && d < 60) this.near.set(k, this.spot(q)); else if (on && d > 75) { this.near.get(k).forEach((f) => f()); this.near.delete(k); } }
  }
}
