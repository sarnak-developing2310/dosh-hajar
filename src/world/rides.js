// Things you ride. A RideFrame is a moving room: floor, walls, doors and seats in its own metres (+z = front of the vehicle,
// +x = its left side when you look forward ... the same axes as every yaw in this game). The owner moves it each frame with
// frame.set(p, yaw|q, vel, acc); the hub's Rides notices when the player walks through an open door and gets them on or off.
//
//   const f = new RideFrame({ id, kind:'metro'|'rail'|'tram'|'bus'|'auto'|'taxi'|'ferry'|'rickshaw', line, len, wid, h,
//     y: 1.1,                                        floor height above frame.p (p sits on the rail or road)
//     rooms:  [{ x0,z0,x1,z1, y? }],                 walkable boxes; overlap them where one leads into the next
//     solids: [{ x0,z0,x1,z1 }],                     seats, poles, engine covers you cannot walk through
//     doors:  [{ x,z,w,side:1|-1, open:0 }],         x,z = middle of the sill; side = +1 opens towards +x
//     seats:  [{ x,y,z,yaw,kind:'sit'|'stand',anim?,out? }],  y = height of the seat above the floor (0.45)
//     small:  true })                                autos, taxis, rickshaws: no walking, you just sit
//   g.rides.add(f)   g.rides.drop(f)     events: 'board', 'alight', 'door' {frame, i}   f.at = station or stop name while standing
//   f.noAuto = true  boards only through g.rides.enter(f, seatOrDoor) (tickets first)    f.locked = true  doors do not let you off
import { qRot, qConj, wrapPi, clamp } from '../core/math.js';
const qYaw = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)];
export class RideFrame {
  constructor(o) { Object.assign(this, { kind: 'bus', line: '', len: 9, wid: 2.4, h: 2.6, y: 0.9, rooms: [], solids: [], doors: [], seats: [], small: false, at: null, p: [0, 0, 0], q: [0, 0, 0, 1], iq: [0, 0, 0, 1], yaw: 0, vel: [0, 0, 0], acc: [0, 0, 0], speed: 0 }, o); this.seats = this.seats.map((s, i) => ({ taken: false, kind: 'sit', yaw: 0, y: 0.45, ...s, i, p: [s.x, this.y + (s.y ?? 0.45), s.z] })); this.doors.forEach((d) => { d.open = d.open || 0; d.w = d.w || 1; }); if (!this.rooms.length) this.rooms = [{ x0: -this.wid / 2 + 0.1, x1: this.wid / 2 - 0.1, z0: -this.len / 2 + 0.2, z1: this.len / 2 - 0.2 }]; }
  set(p, rot, vel, acc) { this.p = p; if (typeof rot === 'number') { this.yaw = rot; this.q = qYaw(rot); } else { this.q = rot; const f = qRot(rot, [0, 0, 1]); this.yaw = Math.atan2(f[0], f[2]); } this.iq = qConj(this.q); if (vel) { this.vel = vel; this.speed = Math.hypot(vel[0], vel[1], vel[2]); } if (acc) this.acc = acc; return this; }
  world(l) { const w = qRot(this.q, l); return [w[0] + this.p[0], w[1] + this.p[1], w[2] + this.p[2]]; }
  local(w) { return qRot(this.iq, [w[0] - this.p[0], w[1] - this.p[1], w[2] - this.p[2]]); }
  room(x, z, pad = 0) { for (const r of this.rooms) if (x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad) return r; return null; }
  inside(l) { return l[1] > this.y - 0.8 && l[1] < this.y + this.h && !!this.room(l[0], l[2]); }
  floor(x, z) { const r = this.room(x, z) || this.room(x, z, 0.35); return r ? r.y ?? this.y : null; }
  doorAt(x, z, pad = 0.05) { for (const d of this.doors) if (d.open > 0.7 && Math.abs(z - d.z) < d.w / 2 - 0.12 + pad && (x - d.x) * d.side > -0.75) return d; return null; }
  // keeps a person inside the rooms and out of the solids. An open door lets them through; this.exit is then that door
  wall(l, r) {
    this.exit = null; const d = this.locked ? null : this.doorAt(l[0], l[2]);
    if (d) { const over = (l[0] - d.x) * d.side; if (over > -r - 0.12) { l[2] = clamp(l[2], d.z - d.w / 2 + r * 0.8, d.z + d.w / 2 - r * 0.8); if (over > 0.05) this.exit = d; } if (over > -0.6) return; }
    if (!this.room(l[0], l[2], -r)) { let bd = 1e9, bx = l[0], bz = l[2]; for (const q of this.rooms) { const x = clamp(l[0], Math.min(q.x0 + r, (q.x0 + q.x1) / 2), Math.max(q.x1 - r, (q.x0 + q.x1) / 2)), z = clamp(l[2], Math.min(q.z0 + r, (q.z0 + q.z1) / 2), Math.max(q.z1 - r, (q.z0 + q.z1) / 2)), e = Math.hypot(x - l[0], z - l[2]); if (e < bd) { bd = e; bx = x; bz = z; } } l[0] = bx; l[2] = bz; }
    for (const s of this.solids) { const x = clamp(l[0], s.x0, s.x1), z = clamp(l[2], s.z0, s.z1), ex = l[0] - x, ez = l[2] - z, e = Math.hypot(ex, ez); if (e >= r * 0.8) continue; if (e > 1e-4) { l[0] += (ex / e) * (r * 0.8 - e); l[2] += (ez / e) * (r * 0.8 - e); } else { const a = [l[0] - s.x0, s.x1 - l[0], l[2] - s.z0, s.z1 - l[2]], i = a.indexOf(Math.min(...a)); if (i === 0) l[0] = s.x0 - r * 0.8; else if (i === 1) l[0] = s.x1 + r * 0.8; else if (i === 2) l[2] = s.z0 - r * 0.8; else l[2] = s.z1 + r * 0.8; } }
  }
  // how far a camera can pull back inside before it leaves through a wall or the ceiling
  clear(base, dir, max) { const o = this.local(base), d = qRot(this.iq, dir); let best = 0.12; for (let t = 0.12; t <= max; t += 0.08) { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t; if (!this.room(x, z, -0.1) || y > this.y + this.h - 0.15 || y < this.y + 0.15) break; best = t; } return best; }
  freeSeat(l, max = 1.3) { let b = null, bd = max; for (const s of this.seats) { if (s.taken) continue; const d = Math.hypot(s.p[0] - l[0], s.p[2] - l[2]); if (d < bd) { bd = d; b = s; } } return b; }
}
export class Rides {
  constructor(g) { this.g = g; this.frames = new Set(); this.cool = 0; }
  add(f) { this.frames.add(f); return f; }
  drop(f) { if (this.g.player && this.g.player.frame === f) this.g.player.alight(); this.frames.delete(f); }
  enter(f, how) { const P = this.g.player; if (how && how.p) { P.board(f, how.out || how.p, how.yaw); P.sit(how); } else { const d = how || f.doors[0]; P.board(f, d ? [d.x - d.side * 0.5, f.y, d.z] : [0, f.y, 0]); } this.cool = 0.6; }
  // puts the player down beside a door (or beside the vehicle)
  leave(f, d) { const P = this.g.player, s = d || f.doors[0] || { x: f.wid / 2, z: 0, side: 1 }, w = f.world([s.x + s.side * 0.6, f.y, s.z]); P.alight([w[0], w[1] + 0.1, w[2]], wrapPi(f.yaw + (s.side > 0 ? Math.PI / 2 : -Math.PI / 2))); this.cool = 0.6; }
  update(dt) {
    const g = this.g, P = g.player, W = g.world; this.cool -= dt; if (!P || g.hold) return; const f = P.frame;
    if (f) { if (f.exit && this.cool < 0 && !P.seat && f.speed < 0.6) { const d = f.exit, w = f.world([d.x + d.side * 0.55, f.y, d.z]), y = W.floor(w[0], w[2], w[1] + 0.45); if (y > w[1] - (f.drop || 0.75)) { P.alight([w[0], y, w[2]]); this.cool = 0.7; } else { P.lp[0] = d.x - d.side * 0.3; } } else if (f.exit && f.speed >= 0.6) P.lp[0] = Math.min(Math.abs(P.lp[0]), Math.abs(f.exit.x) - 0.28) * Math.sign(P.lp[0] || 1); return; }
    if (this.cool > 0 || g.mode !== 'walk' || P.bike) return; let near = null, nd = 1e9;
    for (const q of this.frames) { if (q.small || q.noAuto || q.speed > 0.6) continue; if (Math.abs(q.p[0] - P.p[0]) > q.len || Math.abs(q.p[2] - P.p[2]) > q.len) continue; const l = q.local(P.p); if (Math.abs(l[1] - q.y) > 0.75) continue; for (const d of q.doors) { if (d.open < 0.7) continue; const out = (l[0] - d.x) * d.side, along = Math.abs(l[2] - d.z); if (out < 0.62 && out > -0.6 && along < d.w / 2 - 0.05) { const v = qRot(q.iq, P.vel); if (-v[0] * d.side > 0.25 && along < nd) { nd = along; near = [q, d, l]; } } } }
    if (near) { const [q, d, l] = near; P.board(q, [d.x - d.side * 0.32, q.y, l[2]]); this.cool = 0.7; }
  }
}
