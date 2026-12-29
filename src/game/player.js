// Arko on foot, in a seat, or inside something that moves.
//
//   p.p feet position (world), p.vel, p.yaw heading, p.speed m/s, p.frame vehicle or null, p.lp position inside it
//   p.control(false)       cut scenes and menus: he stands still but keeps breathing
//   p.teleport([x,y,z]|[x,z], yaw)      p.goTo([x,y,z], { yaw, speed }) -> Promise   walks there by himself
//   p.board(frame, lp, lyaw)  p.alight([x,y,z], yaw)      p.sit({ p, yaw, h, kind }) (world, or local when riding)   p.stand()
import { damp, wrapPi, clamp, qRot, qConj, qMul, spring } from '../core/math.js';

export const SPEED = { stroll: 1.5, walk: 3.4, run: 5.6 };
const qYaw = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
const yawOf = (q) => { const f = qRot(q, [0, 0, 1]); return Math.atan2(f[0], f[2]); };
export class Player {
  constructor(g) { this.g = g; this.p = [0, 0, 0]; this.vel = [0, 0, 0]; this.yaw = Math.PI; this.speed = 0; this.vis = [0, 0, 0]; this.body = { p: this.p, r: 0.27, h: 1.7, step: 0.42, vy: 0, on: true }; this.frame = null; this.lp = [0, 0, 0]; this.lyaw = 0; this.seat = null; this.free = true; this.auto = null; this.idle = 0; this.dist = 0; this.wade = 0; this.tired = 0; this.sup = 0; this.surface = 'street'; }
  get flat() { return [Math.sin(this.yaw), 0, Math.cos(this.yaw)]; }
  control(v) { this.free = v; }
  // how high he is shown: a kerb or a stair is taken with a soft rise, not a jerk
  lift(on, dt) { const S = this.vy1 || (this.vy1 = [0, 0]); if (!on) { S[1] = this.body.vy; return (S[0] = damp(this.vis[1], this.p[1], 70, dt)); } if (Math.abs(S[0] - this.vis[1]) > 1e-3) { S[0] = this.vis[1]; S[1] = 0; } return spring(S, this.p[1], 0.11, dt); }
  teleport(p, yaw) { if (this.bike) this.bike.off(true); const w = this.g.world, q = p.length === 2 ? [p[0], 0, p[1]] : p; this.seat = null; this.frame = null; this.auto = null; this.p[0] = q[0]; this.p[2] = q[2]; this.p[1] = q[1]; let f = w.floor(q[0], q[2], q[1] + 0.8); if (f < -2 && q[1] > -1 && q[1] < 2.5 && w.shore) { const d = w.shore(q[0], q[2]); if (d) { this.p[0] = d[0]; this.p[2] = d[1]; f = w.floor(d[0], d[1], q[1] + 0.8); } } if (f > q[1] - 3) this.p[1] = f; this.vel.fill(0); this.body.vy = 0; this.body.on = true; this.body.floor = undefined; this.body.drop = 0.6; this.dip = 0; if (yaw !== undefined) this.yaw = yaw; this.vis = this.p.slice(); this.g.cam && this.g.cam.snap(yaw); this.g.emit('teleport', { p: this.p }); }
  goTo(p, o = {}) { if (this.bike) this.bike.off(true); return new Promise((ok) => { this.auto = { p, o, ok, t: 0, stuck: 0 }; }); }
  // turn towards a point or a person: faceTo(actor) until faceTo(null), or faceTo([x,y,z], 0.8) for that many seconds
  faceTo(q, sec) { this.facing = q ? (sec ? { p: q.p || q, once: true, t: sec } : q) : null; }
  stop() { if (this.auto) { const a = this.auto; this.auto = null; a.ok(false); } }
  // ---- riding
  board(fr, lp, lyaw) { if (this.bike) this.bike.off(true); const iq = qConj(fr.q); this.lp = lp ? lp.slice() : qRot(iq, [this.p[0] - fr.p[0], this.p[1] - fr.p[1], this.p[2] - fr.p[2]]); this.lyaw = lyaw ?? wrapPi(this.yaw - yawOf(fr.q)); this.frame = fr; this.seat = null; this.vel.fill(0); this.g.cam && this.g.cam.onBoard(fr); this.ride(0); this.g.emit('board', { kind: fr.kind, line: fr.line, id: fr.id }); if (this.g.mode === 'walk') this.g.setMode('ride'); }
  alight(p, yaw) { const fr = this.frame; if (!fr) return; this.frame = null; this.seat = null; const q = p || this.p; this.p[0] = q[0]; this.p[2] = q[2]; const f = this.g.world.floor(q[0], q[2], q[1] + 1.2); this.p[1] = f > q[1] - 2.5 ? f : q[1]; if (yaw !== undefined) this.yaw = yaw; this.body.on = true; this.body.vy = 0; this.vel.fill(0); this.g.cam && this.g.cam.onAlight(fr); this.g.emit('alight', { kind: fr.kind, line: fr.line, id: fr.id, at: fr.at || null }); if (this.g.mode === 'ride') this.g.setMode('walk'); }
  sit(s) { if (this.bike) this.bike.off(true); this.stop(); this.seat = s; this.vel.fill(0); if (s.taken !== undefined) s.taken = true; this.g.emit('sit', s); }
  stand() { const s = this.seat; if (!s) return; if (s.taken !== undefined) s.taken = false; this.seat = null; if (s.out) { if (this.frame) this.lp = s.out.slice(); else { this.p[0] = s.out[0]; this.p[1] = s.out[1]; this.p[2] = s.out[2]; } } this.g.emit('stand', s); }

  update(dt) {
    if (this.bike) return this.bike.drive(dt); const g = this.g, inp = g.input, cam = g.cam; this.idle = this.speed > 0.2 || this.auto ? 0 : this.idle + dt; const walkable = this.free && (g.mode === 'walk' || g.mode === 'ride');
    let mx = 0, my = 0, pace = 1; if (walkable) [mx, my] = inp.move(); if (this.auto) [mx, my, pace] = this.steer(dt); const push = Math.hypot(mx, my);
    let rose = false; if (this.seat) { if (walkable && (push > 0.4 || inp.pressed('sit')) && !this.seat.fixed) { this.stand(); rose = true; } else return this.seated(dt); }
    if (!rose && walkable && !this.frame && !this.auto && inp.pressed('sit') && this.body.on && this.speed < 0.6 && !(this.wade > 0.1)) { this.sit({ p: this.p.slice(), yaw: this.yaw, h: 0.02, anim: 'sit_ground', kind: 'ground' }); return this.seated(dt); } // where he stands, on the ground
    const top = this.auto ? this.auto.o.speed || SPEED.walk : inp.down('run') ? SPEED.run : inp.down('stroll') ? SPEED.stroll : SPEED.walk; this.wade = damp(this.wade, clamp((g.flood || 0) * (this.p[1] < 0.4 ? 1 : 0), 0, 1), 3, dt); const crowd = g.crowdDrag || 0; const max = top * (1 - 0.45 * this.wade) * (1 - 0.35 * crowd) * (g.tired ? 1 - 0.18 * g.tired : 1) * pace;
    // heading wanted: camera-relative for keys, absolute for the auto walk
    let wx = 0, wz = 0; if (push > 0.05) { const cy = this.auto ? 0 : cam.yaw, s = Math.sin(cy), c = Math.cos(cy); if (this.auto) { wx = mx; wz = my; if (this.frame) { const f = yawOf(this.frame.q), a = Math.sin(f), b = Math.cos(f); wx = mx * b + my * a; wz = my * b - mx * a; } } else { wx = s * my - c * mx; wz = c * my + s * mx; } }
    const sp = max * Math.min(1, push), fast = Math.hypot(this.vel[0], this.vel[2]) > 3.8, k = 1 - Math.exp(-(!this.body.on && !this.frame ? 1.3 : push > 0.05 ? (sp > 4 ? 5 : 8) : fast ? 6 : 10) * dt) /* weight: he needs a few steps to run and to stop, and cannot steer in the air */, l = Math.hypot(wx, wz) || 1; this.vel[0] += ((wx / l) * sp * (push > 0.05 ? 1 : 0) - this.vel[0]) * k; this.vel[2] += ((wz / l) * sp * (push > 0.05 ? 1 : 0) - this.vel[2]) * k; const v = Math.hypot(this.vel[0], this.vel[2]);
    if (v > 0.15) { const want = Math.atan2(this.vel[0], this.vel[2]); this.turn(want, (this.body.on ? (v > 4 ? 8 : 11) : 2.5) * dt); } else if (this.facing) { const q = this.facing.p || this.facing, dx = q[0] - this.p[0], dz = q[2] - this.p[2]; if (Math.hypot(dx, dz) > 0.2) this.turn(Math.atan2(dx, dz), 8 * dt); if (this.frame) this.lyaw = wrapPi(this.yaw - yawOf(this.frame.q)); if (this.facing.once && (this.facing.t -= dt) < 0) this.facing = null; }
    if (this.frame) return this.ride(dt);
    // on foot
    const b = this.body; b.hit = null; if (walkable && inp.pressed('hop')) this.want = 0.13; else this.want = Math.max(0, (this.want || 0) - dt); this.rest = b.on ? Math.max(0, (this.rest || 0) - dt) : 0.12;
    if (this.want > 0 && b.on && this.rest <= 0 && !(this.wade > 0.05)) { this.want = 0; b.vy = 3.35 + 0.35 * clamp((v - 2.5) / 3, 0, 1); b.on = false; b.y0 = this.p[1]; } const flew = !b.on;
    const belt = g.world.inArea(this.p[0], this.p[2], 'belt'); let bx = 0, bz = 0; if (belt && this.p[1] > belt.y0 && this.p[1] < belt.y1) { bx = belt.v[0]; bz = belt.v[2]; } this.belt = belt;
    const x0 = this.p[0], y0 = this.p[1], z0 = this.p[2]; g.world.walk(b, (this.vel[0] + bx) * dt, (this.vel[2] + bz) * dt, dt); const dx = this.p[0] - x0 - bx * dt, dz = this.p[2] - z0 - bz * dt, m = Math.hypot(dx, dz); this.speed = damp(this.speed, dt > 0 ? m / dt : 0, 14, dt); this.dist += m; this.surface = g.world.on;
    if (v > 0.5 && m < v * dt * 0.3) { this.vel[0] *= 0.6; this.vel[2] *= 0.6; }
    if (flew && b.on) { const hit = clamp((b.land || 0) / 6, 0, 1); this.dip = Math.max(this.dip || 0, 0.35 + 0.65 * hit); if (b.land > 6) { this.vel[0] *= 0.4; this.vel[2] *= 0.4; } b.drop = this.p[1] > (b.y0 ?? this.p[1]) + 0.3 ? 1.6 : 0.6; b.up = this.p[1]; } else if (b.on && b.drop > 0.6 && this.p[1] < b.up - 0.3) b.drop = 0.6; // what he jumped onto he can also step off
    this.dip = Math.max(0, (this.dip || 0) - dt * 3.4); const still = b.on && !flew; this.climb = damp(this.climb || 0, still && dt > 0 ? (this.p[1] - y0) / dt : 0, 8, dt); // for the stair animation
    for (let i = 0; i < 3; i++) this.vis[i] = i === 1 && Math.abs(this.p[1] - this.vis[1]) < 1.2 ? this.lift(b.on && !(this.dip > 0), dt) : this.p[i]; this.pose(dt);
  }
  turn(want, k) { this.yaw = wrapPi(this.yaw + wrapPi(want - this.yaw) * (1 - Math.exp(-k))); }
  // walking by himself: returns a world-space direction
  steer(dt) { const a = this.auto, q = this.frame ? this.lp : this.p, dx = a.p[0] - q[0], dz = a.p[a.p.length - 1] - q[2], d = Math.hypot(dx, dz); a.t += dt; a.stuck = this.speed < 0.25 ? a.stuck + dt : 0; if (d < (a.o.near || 0.12) || a.t > (a.o.max || 25) || a.stuck > 1.6) { if (a.o.yaw !== undefined && Math.abs(wrapPi(a.o.yaw - this.yaw)) > 0.05 && a.t < 27) { this.turn(a.o.yaw, 9 * dt); return [0, 0, 1]; } this.auto = null; a.ok(d < 0.6); return [0, 0, 1]; } return [dx / d, dz / d, Math.min(1, Math.max(0.35, d * 1.6))]; }
  // inside a vehicle: move in its own space, then ride along
  ride(dt) {
    const f = this.frame, iq = qConj(f.q), fy = yawOf(f.q); if (dt > 0 && !this.seat) {
      const v = qRot(qYaw(-fy), [this.vel[0], 0, this.vel[2]]), n = [this.lp[0] + v[0] * dt * 0.55, this.lp[1], this.lp[2] + v[2] * dt * 0.55]; if (f.wall) f.wall(n, this.body.r); const y = f.floor ? f.floor(n[0], n[2]) : 0; const ok = y !== null && y !== undefined && Math.abs(y - this.lp[1]) < 0.55; const m = ok ? Math.hypot(n[0] - this.lp[0], n[2] - this.lp[2]) : 0;
      if (ok) { this.lp[0] = n[0]; this.lp[2] = n[2]; this.lp[1] = damp(this.lp[1], y, 14, dt); } else if (y === null && f.onEdge) f.onEdge(n); this.speed = damp(this.speed, m / dt, 12, dt); this.lyaw = wrapPi(this.yaw - fy);
      const a = f.acc || [0, 0, 0], la = qRot(iq, a); this.sway = [damp(this.sway ? this.sway[0] : 0, clamp(-la[0] * 0.05, -0.16, 0.16), 3, dt), damp(this.sway ? this.sway[1] : 0, clamp(-la[2] * 0.06, -0.2, 0.2), 3, dt)];
    }
    const w = qRot(f.q, this.lp); this.p[0] = f.p[0] + w[0]; this.p[1] = f.p[1] + w[1]; this.p[2] = f.p[2] + w[2]; if (dt === 0) this.yaw = wrapPi(fy + this.lyaw); else if (this.speed < 0.2) this.yaw = wrapPi(fy + this.lyaw); this.vis = this.p.slice(); this.pose(dt);
  }
  seated(dt) {
    const s = this.seat; this.vel.fill(0); this.speed = 0; if (this.frame && s.p && !s.world) { const f = this.frame, w = qRot(f.q, s.p); this.p[0] = f.p[0] + w[0]; this.p[1] = f.p[1] + w[1]; this.p[2] = f.p[2] + w[2]; this.lp = s.p.slice(); this.lyaw = s.yaw || 0; this.yaw = wrapPi(yawOf(f.q) + this.lyaw); } else { this.p[0] = s.p[0]; this.p[1] = s.p[1]; this.p[2] = s.p[2]; this.yaw = s.yaw || 0; } this.vis = this.p.slice(); this.pose(dt);
  }
  // hands position, heading and motion to the drawn character
  pose(dt) {
    const h = this.g.people && this.g.people.hero; if (!h) return; h.p = this.vis; h.yaw = this.yaw; h.frame = this.frame; h.sway = this.sway; h.dip = this.frame || this.seat ? 0 : Math.sin(Math.min(1, (this.dip || 0) * 1.25) * Math.PI * 0.5) * (this.dip || 0); h.opt.vy = this.body.vy; h.opt.run = this.speed; if (this.act) return; const s = this.seat, v = this.speed, load = this.g.s && this.g.s.inv && this.g.s.inv.load ? '_load' : ''; let a; if (s) a = s.kind === 'stand' ? s.anim || 'stand_hold' : s.anim || 'sit'; else if (!this.body.on && !this.frame) a = this.body.vy < -7 || (this.body.y0 !== undefined && this.p[1] - this.body.floor < 0.03 && this.body.vy < 0) ? 'idle' : 'hop'; else if (v < 0.25) a = this.idle > 14 ? 'idle2' : 'idle'; else a = v < 1.9 ? 'walk' : v < 4.3 ? 'jog' : 'run'; if (Math.abs(this.climb || 0) > 0.35 && v > 0.3 && !this.frame) a = this.climb > 0 ? 'stairs_up' : 'stairs_down'; void load; if (h.play) h.play(a, { speed: v, loop: true, seat: s });
  }
  // plays a one-off action (drink, wave, pay); movement waits until it ends
  async perform(name, sec = 1.6, o = {}) { const h = this.g.people && this.g.people.hero, f = this.free; this.free = false; this.act = name; if (h && h.play) h.play(name, { loop: false, ...o }); await this.g.wait(sec); this.act = null; this.free = f; }
}
