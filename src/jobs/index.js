// The doors of work. In front of every workplace there is a place to stand: ask for work there, and later begin your shift.
// The talk with the employer and all rules are g.sim's (meetBoss, work.now, work.jump). A shift passes as a time-lapse until
// that job has its own playable shift; a module that brings one registers it: g.jobs.play.set(id, async (job, part) => result).
import { JOBS } from '../sim/jobs_data.js';
import { hourAt } from '../sim/clock.js';
import { sayHour } from '../sim/hours.js';
import { frontDoor } from '../places/doors.js';
const PLOT = { bookshop_assistant: ['albert_hall', -6], coffee_house_bearer: ['albert_hall', 4], sweet_shop_counter: ['sweet_shop', 0], pice_hotel_server: ['pice_hotel', 0], burrabazar_helper: ['godown', 0], dtp_photocopy_operator: ['dtp', 0], call_centre_trainee: ['call_centre', 0], private_tutor: ['tutor', 0], clothes_shop_salesman: ['cloth_shop', 0], kumartuli_helper: ['kumartuli', 0] };
// places without a house of their own: x, z, the way the notice looks, radius
const OPEN = { tea_stall_helper: { x: -1366, z: -1046, yaw: -1.895, side: [2.0, 1.1], r: 1.5 }, koley_loader: { x: 442, z: -399, r: 7 } };

export default class Jobs {
  constructor(g) { this.g = g; this.play = new Map(); this.near = new Map(); this.t = 0; this.at = []; }
  async load(on) { for (const j of JOBS) { const s = this.place(j); if (s) this.at.push(s); } on && on(1); }
  // the middle of the wall that looks at the street, a step in front of it
  place(j) {
    const o = OPEN[j.id]; if (o) { const s = Math.sin(o.yaw || 0), c = Math.cos(o.yaw || 0), [a, b] = o.side || [0, 0]; return { j, p: [o.x + a * c + b * s, 0.2, o.z - a * s + b * c], r: o.r, wall: null }; }
    const q = PLOT[j.id], d = q && this.g.data && this.g.data.plots && frontDoor(this.g.data.plots[q[0]], q[1]); return d ? { j, r: 2.2, ...d } : null;
  }
  get work() { return this.g.sim && this.g.sim.work; }
  mine(id) { return !!this.work && this.work.mine().includes(id); }
  // can he do anything here now: begin a shift, or find somebody to ask
  can(j) { const W = this.work, g = this.g, h = g.clock.h; if (!W || W.on || (g.story && g.story.run)) return false; if (this.mine(j.id)) return !!W.now(j.id); if (!W.open(j.id) || (j.off || []).includes(g.clock.dow)) return false; return j.parts.some(([a, b]) => (h >= a && h < b) || (h + 24 >= a && h + 24 < b)); }
  spot(s) {
    const j = s.j, off = [this.g.spots.add({ id: 'job_' + j.id, p: s.p, r: s.r, prio: 0.1, bn: () => (this.mine(j.id) ? 'কাজ শুরু' : 'কাজ আছে?'), label: () => (this.mine(j.id) ? 'Begin the shift' : 'Ask about work'), sub: () => { const n = this.mine(j.id) && this.work.now(j.id); return n ? 'Till ' + sayHour(hourAt(n.to)) : j.shop; }, when: () => this.can(j), fn: () => this.act(j) })];
    if (s.wall && this.g.boards) { const h = this.g.boards.add({ p: s.wall.p, yaw: s.wall.yaw, w: 0.62, h: 0.46, range: 34, art: { bg: '#fbf3d8', border: '#b8322f', style: 'paper', lines: [{ t: 'লোক চাই', s: 0.42, y: 0.34, w: 800, c: '#b8322f' }, { t: 'HANDS WANTED', s: 0.15, y: 0.66, w: 700, c: '#1b2340' }, { t: 'Ask inside', s: 0.13, y: 0.85, c: '#1f4e9c' }] } }); off.push(() => this.g.boards.drop(h)); }
    return off;
  }
  async act(j) {
    const g = this.g, W = this.work, U = g.ui; if (!this.mine(j.id)) return g.sim.meetBoss(j.id);
    const own = this.play.get(j.id); if (own) return own(j, W.now(j.id));
    const r = await W.jump(j.id); if (!r) return; if (!r.ok) { if (U && U.toast) U.toast(r.line, { icon: 'work' }); return; }
    if (U && U.toast) { const line = [r.lateLine, r.line].filter(Boolean).join(' '); if (line) U.toast(line, { icon: 'work' }); }
  }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.8; const p = this.g.player && this.g.player.p; if (!p || !this.g.spots) return;
    for (const s of this.at) { const d = Math.hypot(s.p[0] - p[0], s.p[2] - p[2]), k = s.j.id, on = this.near.has(k); if (!on && d < 60) this.near.set(k, this.spot(s)); else if (on && d > 75) { this.near.get(k).forEach((f) => f()); this.near.delete(k); } }
  }
}
