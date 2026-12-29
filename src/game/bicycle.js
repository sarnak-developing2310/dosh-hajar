// The bicycle he rides himself: his own, bought second-hand, or hired till midnight, both from the repair stall in Amherst Street.
//   W pedals, Shift stands up on them, S brakes (and walks it back), A D turn the bars, Space rings the bell, C hops, E gets on and off
// Legs give power, not speed: it pulls away hard, rolls on for a long time, and standing on the pedals costs breath. It leans before it turns.
// It is one thing in the world with a place of its own, g.s.bike = { p, yaw }, and it stays where he leaves it.
//   g.bike.get()   g.bike.off()   g.bike.drive(dt) is called by the player instead of walking       g.player.bike is set while riding
import { Batch } from '../world/meshes.js';
import { bicycleParts, stallMesh, BIKE } from '../traffic/models.js';
import { holeAt, roughAt } from '../world/holes.js';
import { qRot, qMul, qAxis, qEuler, wrapPi, damp, clamp, lerp } from '../core/math.js';

const CRUISE = 5.1, SPRINT = 8.4, BASE = BIKE.front[2] - BIKE.rear[2], X = [1, 0, 0], ROW = [-1.75, -1.2, 1.2, 1.75];
export const SHOP = { p: [376.6, 0, -1289], yaw: 1.2 };
export class Bicycle {
  constructor(g) {
    this.g = g; this.p = [0, 0, 0]; this.yaw = 0; this.v = 0; this.steer = 0; this.roll = 0; this.pitch = 0; this.phase = 0.2; this.spin = 0; this.up = 0; this.foot = 1; this.mt = 0; this.on = false; this.here = false; this.rec = null; this.t = 0; this.cool = 0; this.clk = 0; this.w = 0; this.breath = 1; this.jy = 0; this.jv = 0; this.rt = 0; this.rough = { amp: 0.3, bad: 0.15, on: true }; this.pre = 0; this.eye = [0, 1.5, -0.02]; this.lean = 0; this.dive = 0; this.bars = { steer: 0, up: 0, foot: 1 }; this.b = null;
    const S = g.spots, P = () => g.player; if (!S) return;
    S.add({ id: 'bike_on', p: () => (this.here && !this.on ? this.p : null), r: 1.9, prio: 1, label: 'Your bicycle', bn: 'সাইকেল', sub: () => (this.own ? 'Get on' : 'Get on. Hired till midnight'), fn: () => this.get() });
    S.add({ id: 'bike_off', bike: true, p: () => P().p, r: 3, label: 'Get off', bn: 'নামুন', when: () => this.on && Math.abs(this.v) < 1.6, fn: () => this.off() });
    S.add({ id: 'cycle_shop', p: SHOP.p, r: 2.6, label: 'Netai’s cycle stall', bn: 'নিতাইয়ের সাইকেলের দোকান', sub: () => (this.own ? 'Everything still turning?' : 'From ₹50 a day'), fn: () => this.shop() });
  }
  load() {
    const g = this.g, B = (m, n) => new Batch(m.build(), n, { move: 1 }), a = bicycleParts(), b = bicycleParts(0x2c5a46), c3 = bicycleParts(0x1c1d22), d = bicycleParts(0xb03a2e); this.b = { frame: B(a.frame, 4), fork: B(a.fork, 4), frame2: B(b.frame, 4), fork2: B(b.fork, 4), frame3: B(c3.frame, 2), fork3: B(c3.fork, 2), frame4: B(d.frame, 2), fork4: B(d.fork, 2), wheel: B(a.wheel, 14), crank: B(a.crank, 7), stand: B(a.stand, 7), stall: B(stallMesh(), 1) };
    const s = Math.sin(SHOP.yaw), c = Math.cos(SHOP.yaw), at = (x, y, z) => [SHOP.p[0] + x * c + z * s, SHOP.p[1] + y, SHOP.p[2] - x * s + z * c]; this.at = at; (g.posts || (g.posts = [])).push({ id: 'cycle_shop', p: at(0.25, 0, 0.35), yaw: SHOP.yaw, role: 'seller', anim: 'squat', look: 'labourer', trade: 'cycle' });
    if (g.boards) g.boards.add({ p: at(0, 2.28, 0.62), yaw: SHOP.yaw, w: 2.1, h: 0.46, art: { key: 'cycle_shop', bg: '#1c6f86', fg: '#fff6df', border: '#f2b632', style: 'enamel', lines: [{ t: 'সাইকেল সারাই ও ভাড়া', s: 0.46, y: 0.36, w: 700 }, { t: 'CYCLE REPAIR & HIRE', s: 0.23, y: 0.77, w: 600 }] } });
    this.row = ROW.map((x, i) => ({ p: at(x, 0, -0.05), yaw: SHOP.yaw + (i % 2 ? 0.05 : -0.04), steer: [0.35, -0.2, 0.3, -0.4][i], col: ['', 2, '', 4][i] })); // blue ones to hire, a green one, and the red one: "From Netai. Not the red one."
  }
  get inv() { return (this.g.sim && this.g.sim.inv) || null; }
  get own() { return !!(this.inv && this.inv.has('bicycle')); }
  get hired() { const x = this.inv && this.inv.x; return !!(x && x.cycleUntil > this.g.clock.t); }

  // ---- where it is
  put(p, yaw) { const f = this.g.world.floor(p[0], p[2], p[1] + 0.9); this.p = [p[0], f > p[1] - 2 ? f : p[1], p[2]]; this.yaw = yaw; this.v = this.steer = this.roll = this.pitch = 0; this.g.s.bike = this.rec = { p: this.p.slice(), yaw }; this.here = true; }
  sync() {
    const s = this.g.s, r = s.bike || null; if (r !== this.rec && this.on && r && Math.hypot(r.p[0] - this.p[0], r.p[2] - this.p[2]) < 8) this.rec = r; // saving makes a copy of everything: he stays in the saddle
    else if (r !== this.rec) { if (this.on) this.off(true); this.rec = r; if (r) { this.p = r.p.slice(); this.yaw = r.yaw; } } const has = this.own || this.hired;
    if (has && !r && this.at) this.place(); else if (!has && r && !this.on) { delete s.bike; this.rec = null; if (this.g.mode === 'walk' && this.g.ui && this.g.ui.toast) this.g.ui.toast('Netai’s boy has come for the hired bicycle.'); } this.here = !!s.bike;
  }
  // a new one stands at the stall, or beside him when he bought it somewhere else
  place() {
    const g = this.g, P = g.player, q = this.at(2.6, 0, 0.9), L = g.people && g.people.crowd && g.people.crowd.lanes; if (!P || g.s.in || P.frame || Math.hypot(P.p[0] - q[0], P.p[2] - q[2]) < 25) return this.put(q, SHOP.yaw); const s = Math.sin(P.yaw), c = Math.cos(P.yaw);
    for (const [u, v] of [[0.95, 0], [-0.95, 0], [1, 1], [-1, 1], [0, -1.3], [1.7, 0], [-1.7, 0], [0, 1.6]]) { const p = [P.p[0] + u * c + v * s, P.p[1], P.p[2] - u * s + v * c]; if (!L || !L.blocked(p[0], p[1], p[2], 0.34)) return this.put(p, P.yaw); } this.put(P.p, P.yaw);
  }
  async shop() {
    const g = this.g, U = g.ui, h = g.clock.h, I = this.inv; if (!U || !I) return; if (h < 7 || h >= 21) return U.toast('Netai’s stall is shut. He opens at seven.'); const cash = g.s.cash, O = [], far = this.here && Math.hypot(this.p[0] - SHOP.p[0], this.p[2] - SHOP.p[2]) > 20;
    if (!this.own && !this.hired) O.push({ id: 'bicycle_day', t: 'Hire one till midnight', sub: '₹50', disabled: cash < 50 }); if (!this.own) O.push({ id: 'bicycle', t: 'Buy one, second-hand', sub: '₹2,200', disabled: cash < 2200 }); if (far) O.push({ id: 'fetch', t: 'I left it somewhere. Can you bring it?', sub: '₹30', disabled: cash < 30 }); O.push({ id: '', t: O.length ? 'Not today' : 'Only saying hello' });
    const o = O[await U.choose(this.own ? '“Your chain is dry. Everybody’s chain is dry.”' : '“Hire it, buy it, or only look. Looking is free.”', O)]; if (!o || !o.id) return;
    if (o.id === 'fetch') { if (g.sim.pay) g.sim.pay(30, 'Bicycle brought back'); else g.s.cash -= 30; this.put(this.at(2.6, 0, 0.9), SHOP.yaw); return U.toast('A boy goes off whistling, and comes back pedalling.'); }
    const r = I.buy(o.id, { force: true }); if (!r || r.ok === false) return U.toast((r && r.line) || 'Not today.'); this.sync(); U.toast(o.id === 'bicycle' ? 'It is yours. It squeaks a little, so people will hear you coming.' : 'The blue one, at the kerb. Not the red one. Back by midnight.');
  }

  // ---- on and off
  async get() {
    const g = this.g, P = g.player; if (this.on || !this.here || P.frame) return; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); await P.goTo([this.p[0] + c * 0.5, this.p[1], this.p[2] - s * 0.5], { speed: 2.4, max: 1.6, near: 0.2 }); if (g.mode !== 'walk') return;
    P.stop(); P.seat = null; P.facing = null; this.on = true; P.bike = this; this.mt = 1; this.side = [P.p[0] - this.p[0], 0, P.p[2] - this.p[2]]; for (let i = 0; i < 3; i++) P.p[i] = this.p[i]; P.vel.fill(0); P.body.vy = 0; P.body.on = true; P.body.step = 0.27; P.body.r = 0.3; P.yaw = this.yaw; this.v = 0; this.foot = 1; g.emit('bike', { on: true });
    const F = g.s.flags; if (!F.biked) { F.biked = 1; const U = g.ui; if (U && U.toast) U.toast(U.touch && U.touch.on ? 'Stick up to pedal, down to brake, sideways to steer. The jump button rings the bell.' : 'W pedals, S brakes, A and D steer. Shift stands up on the pedals, C hops over a hole, Space rings the bell.', { ms: 9000 }); }
  }
  off(quiet) {
    const g = this.g, P = g.player, same = (g.s.bike || null) === this.rec; if (!this.on) return; this.on = false; P.bike = null; P.body.step = 0.42; P.body.r = 0.27; P.speed = 0; P.vel.fill(0); this.jq = this.jy = this.jv = this.w = this.lean = 0; this.ry = undefined; const h = g.people && g.people.hero; if (h) { h.tilt = null; h.bars = null; } this.p = P.p.slice(); this.v = 0; if (same) this.put(P.p, this.yaw); this.up = 0; /* another game was loaded: its bicycle stands where that game left it */ g.emit('bike', { on: false });
    if (!quiet) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); P.goTo([this.p[0] + c * 0.62, this.p[1], this.p[2] - s * 0.62], { speed: 2, max: 0.9, near: 0.1 }); }
  }
  ring() {
    if (this.cool > 0) return; this.cool = 0.45; const g = this.g, P = g.player, A = g.audio, C = g.people && g.people.crowd, s = Math.sin(this.yaw), c = Math.cos(this.yaw); if (A && A.play) A.play('cycle_bell', { p: [P.p[0], P.p[1] + 1, P.p[2]] }); if (!C) return;
    for (const q of C.live) { if (q.state !== 'walk' || q.j === undefined || q.lead) continue; const dx = q.x - P.p[0], dz = q.z - P.p[2], al = dx * s + dz * c, sd = dx * c - dz * s; if (al < 0.5 || al > 11 || Math.abs(sd) > 1.5) continue; const same = Math.cos(q.yaw - this.yaw) > 0 ? 1 : -1; q.j = clamp(q.j + (sd >= 0 ? 1 : -1) * same * 0.75, -0.95, 0.95); } // people on foot make room
  }
  knock() { const g = this.g; if (this.cool > 0) return; this.cool = 0.5; if (g.cam) g.cam.shake = Math.min(1, g.cam.shake + 0.45); if (g.audio && g.audio.play) g.audio.play('cycle', { p: [this.g.player.p[0], this.g.player.p[1] + 0.4, this.g.player.p[2]] }); }

  // ---- riding, once a frame
  drive(dt) {
    const g = this.g, P = g.player, I = g.input, W = g.world, b = P.body; this.clk += dt; const can = P.free && g.mode === 'walk' && this.mt <= 0, wet = (g.env && g.env.wet) || 0; P.wade = damp(P.wade, clamp((g.flood || 0) * (P.p[1] < 0.4 ? 1 : 0), 0, 1), 3, dt);
    let mx = 0, my = 0, v = this.v; if (can) [mx, my] = I.move(); const push = my > 0.08, hard = push && I.down('run'), s0 = Math.sin(this.yaw), c0 = Math.cos(this.yaw), top = (hard ? SPRINT : CRUISE) * (1 - 0.55 * P.wade) * (1 - 0.25 * (g.tired || 0)) * clamp(my, 0.35, 1); let lim = this.stairs ? 0 : 99;
    // nobody is run over: he brakes for whoever is in front of the wheel, and for walls and cars
    const C = g.people && g.people.crowd; if (C && v > 0.4) for (const q of C.live) { const dx = q.x - P.p[0], dz = q.z - P.p[2], al = dx * s0 + dz * c0; if (al < 0.3 || al > 1.6 + v * 0.9 || Math.abs(q.y - P.p[1]) > 1) continue; if (Math.abs(dx * c0 - dz * s0) < 0.56) lim = Math.min(lim, Math.max(0.8, (al - 1.2) * 1.5)); }
    if (Math.abs(v) > 0.25) { const d = v > 0 ? 1 : -1, h = W.ray([P.p[0], P.p[1] + 0.5, P.p[2]], [s0 * d, 0, c0 * d], 1.1 + Math.abs(v) * 0.6); if (h) { const free = h.t - (d > 0 ? 0.9 : 0.62); if (free < Math.abs(v) * dt + 0.02) { if (Math.abs(v) > 2.4) this.knock(); v = 0; } else if (d > 0) lim = Math.min(lim, Math.max(0.6, free * 3)); } }
    let turning = false; const air = !b.on, wade = P.wade * 1.2, roll = 0.1 + 0.05 * this.rough.amp + 0.0125 * v * v + wade; this.breath = clamp(this.breath + (hard && v > 1 ? -dt / 24 : dt / (push ? 34 : 15)), 0, 1); if (this.breath < 0.04 && hard && this.cool <= 0 && g.audio && g.audio.play) { this.cool = 2.5; g.audio.play('breath'); }
    if (air) { /* nothing to push against */ } else if (push && v > -0.05) { const puff = hard ? 0.5 + 0.5 * Math.min(1, this.breath * 3) : 1, pow = (0.115 + 0.0125 * top * top) * top * puff, beat = 1 + 0.32 * Math.cos(this.phase * 4 * Math.PI) * clamp(1.4 - v / 6, 0.2, 1); if (v < top + 0.3) { v += Math.min(hard ? 3 : 2.1, (pow * (1 + 0.75 * clamp(1 - v / top, 0, 1))) / Math.max(1, v)) * beat * dt; turning = true; } v -= Math.min(v, roll * dt); } else if (push) v = Math.min(0, v + 4 * dt); else if (my < -0.08) { if (v > 0.05) { v = Math.max(0, v - (5.2 - 2 * wet) * dt); this.stop = 0.12; } else v = Math.max(-0.9, v - 1.4 * dt); } else v -= Math.sign(v) * Math.min(Math.abs(v), roll * dt);
    if (!can) v = v > 0 ? Math.max(0, v - 3.8 * dt) : 0; v -= 5.4 * Math.sin(this.pitch) * dt * (Math.abs(v) > 0.3 ? 1 : 0); if (v > lim) v = Math.max(lim, v - 7 * dt); v = clamp(v, -0.9, 12.5); if (!push && Math.abs(v) < 0.03) v = 0;
    // bars, turn and lean
    const wob = v > 0.15 && v < 1.6 ? Math.sin(this.clk * 4.1) * 0.035 * (1.6 - v) : 0; const fast = clamp((v - 1.5) / 2.5, 0, 1); this.steer = damp(this.steer, (-mx * 0.66) / (1 + 0.105 * v * v) + wob, air ? 2 : 7.5, dt); const cap = (4.6 - 1.7 * wet) / Math.max(1, Math.abs(v)), w0 = air ? this.w : clamp((v * Math.tan(this.steer)) / BASE, -cap, cap);
    // first the lean, then the bend: the turn follows the tilt of the bicycle once it rolls
    const lean = Math.atan((v * w0) / 9.81); this.lean = damp(this.lean, lean * 1.12, air ? 1.5 : 8, dt); this.w = lerp(w0, clamp((9.81 * Math.tan(this.lean)) / Math.max(1.5, v), -cap, cap), fast); const w = this.w; this.yaw = wrapPi(this.yaw + w * dt); this.roll = damp(this.roll, -this.lean + this.up * 0.085 * Math.sin(this.phase * 2 * Math.PI) - 0.07 * this.foot, 14, dt);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), x0 = P.p[0], z0 = P.p[2], e = Math.abs(v) * dt; b.hit = null; if (can && b.on && v > 1.2 && I.pressed('stroll')) { b.vy = 2.55; b.on = false; b.y0 = P.p[1]; this.jv = -0.25; } const flew = !b.on, was = P.p[1]; W.walk(b, s * v * dt, c * v * dt, dt); this.feel(dt, v, s, c, flew, was); const m = Math.hypot(P.p[0] - x0, P.p[2] - z0); if (e > 1e-4 && m < e * 0.6) { if (Math.abs(v) > 2.6) this.knock(); v *= m / e; } this.v = v; P.surface = W.on;
    this.stop = Math.max(0, (this.stop || 0) - dt); this.dive = damp(this.dive, this.stop > 0 && v > 1 ? 0.035 : 0, 8, dt); const y1 = W.floor(P.p[0] + s * 0.7, P.p[2] + c * 0.7, P.p[1] + 0.45), y2 = W.floor(P.p[0] - s * 0.4, P.p[2] - c * 0.4, P.p[1] + 0.45), up = y1 - y2; this.stairs = v > 0 && Math.abs(up) > 0.34; this.pitch = damp(this.pitch, b.on ? (Math.abs(up) < 0.7 ? Math.atan2(up, 1.1) : 0) : clamp((b.vy || 0) * 0.07, -0.16, 0.2), 9, dt);
    this.spin += (v * dt) / BIKE.R; if (turning) this.phase += (Math.max(0.5, v) * dt) / (hard ? 5 : 4.2); this.up = damp(this.up, hard && v > 1.2 ? 1 : 0, 5, dt); this.foot = damp(this.foot, Math.abs(v) < 0.35 && !push ? 1 : 0, 9, dt); this.cool -= dt; if (can && I.pressed('hop')) this.ring();
    P.yaw = this.yaw; P.speed = Math.abs(v); P.dist += m; P.idle = 0; P.climb = 0; P.vis[0] = P.p[0]; P.vis[2] = P.p[2]; this.ry = this.ry !== undefined && Math.abs(P.p[1] - this.ry) < 1.2 ? damp(this.ry, P.p[1], b.on ? 13 : 40, dt) : P.p[1]; P.vis[1] = this.ry + this.jy; this.p = P.p; if (this.rec) { this.rec.yaw = this.yaw; for (let i = 0; i < 3; i++) this.rec.p[i] = P.p[i]; }
    const h = g.people && g.people.hero; if (h) { const k = this.mt * this.mt * (3 - 2 * this.mt), q = this.q = qEuler(this.yaw, -this.pitch + this.dive + this.jy * 1.1, this.roll); h.p = k > 0 ? [P.vis[0] + this.side[0] * k, P.vis[1], P.vis[2] + this.side[2] * k] : P.vis; h.yaw = this.yaw; h.frame = null; h.tilt = q; this.bars.steer = this.steer; this.bars.up = this.up; this.bars.foot = this.foot; h.bars = this.bars; h.play('cycle', { speed: 0 }); h.ph = this.phase - Math.floor(this.phase); } if (this.mt > 0) this.mt = Math.max(0, this.mt - dt / 0.35);
  }

  // what the road does to the wheels: a fine tremble, now and then a knock, real potholes, and kerbs
  feel(dt, v, s, c, flew, was) {
    const g = this.g, P = g.player, b = P.body, a = Math.abs(v); if ((this.rt -= dt) < 0) { this.rt = 0.3; this.rough = roughAt(g, P.p[0], P.p[2]); } const R = this.rough, jolt = (k, snd) => { this.jv -= k; if (g.cam) g.cam.shake = Math.min(1, g.cam.shake + k * 0.28); if (snd && g.audio && g.audio.play) g.audio.play('land', { gain: Math.min(1, 0.35 + k * 0.6), p: P.p }); };
    if (flew && b.on) { jolt(clamp((b.land || 0) * 0.32, 0.1, 1.1), true); this.v *= 0.985; } else if (b.on && !flew) { const dy = P.p[1] - was; if (Math.abs(dy) > 0.05) { this.jv += clamp(dy * 3, -0.7, 0.6); jolt(0.12 + 0.05 * a, true); this.v *= 1 - 0.05 * Math.min(1, a / 5); } }
    if (b.on && a > 0.8) { if (R.on && R.bad) for (const k of [0.62, -0.5]) { const x = P.p[0] + s * k, z = P.p[2] + c * k, h = holeAt(x, z, R.bad), id = h ? Math.round(h.x * 8) * 1e5 + Math.round(h.z * 8) + (k > 0 ? 0.5 : 0) : 0; if (h && Math.hypot(h.x - x, h.z - z) < h.r + 0.02) { if (this[k > 0 ? 'hf' : 'hr'] !== id) { this[k > 0 ? 'hf' : 'hr'] = id; const q = Math.min(1, a / 6) * (0.45 + h.r * 1.6); jolt(q, true); this.v *= 1 - 0.09 * q; this.holes = (this.holes || 0) + 1; } } } if ((this.pre -= a * dt) < 0) { this.pre = (9 + 30 * Math.random()) / (0.3 + R.amp); if (R.amp > 0.35) jolt(0.1 + 0.16 * Math.random() * R.amp * Math.min(1, a / 5)); } }
    const d = P.dist, tr = (Math.sin(d * 9.1) * 0.6 + Math.sin(d * 15.7 + 1) * 0.4 + Math.sin(d * 3.3 + 2) * 0.7) * 0.0042 * R.amp * Math.min(1, a / 5) * (b.on ? 1 : 0); this.jv += (-(this.jq || 0) * 420 - this.jv * 17) * dt; this.jq = clamp((this.jq || 0) + this.jv * dt, -0.06, 0.05); this.jy = this.jq + tr;
  }

  // ---- drawn in its moving parts
  update(dt) {
    if (!this.b) return; if ((this.t -= dt) < 0) { this.t = 0.4; this.sync(); } const B = this.b, C = this.g.cam.p; for (const k in B) B[k].clear(); this.solid();
    const add = (b, p, q, vx, vz) => b.add(p[0], p[1], p[2], 1, q, vx, 0, vz, 0, 1, 1, 1, 0), off = (p, q, o) => { const w = qRot(q, o); return [p[0] + w[0], p[1] + w[1], p[2] + w[2]]; };
    const one = (o, col = '') => { const q = o.q, p = o.p, vx = o.vx || 0, vz = o.vz || 0, f = off(p, q, BIKE.front), r = off(p, q, BIKE.rear), qf = qMul(q, qAxis(BIKE.axis, o.steer)), w = qAxis(X, (o.spin || 0) % (2 * Math.PI)); add(B['frame' + col], p, q, vx, vz); add(B['fork' + col], f, qf, vx, vz); add(B.wheel, r, qMul(q, w), vx, vz); add(B.wheel, f, qMul(qf, w), vx, vz); add(B.crank, off(p, q, BIKE.bb), qMul(q, qAxis(X, (o.phase || 0) * 2 * Math.PI)), vx, vz); add(B.stand, r, qMul(q, qAxis(X, o.stand ? 0 : 1.5)), vx, vz); };
    if (this.here && Math.hypot(this.p[0] - C[0], this.p[2] - C[2]) < 260) { const v = this.on ? this.v : 0, P = this.g.player; one({ p: this.on ? P.vis : this.p, q: this.on && this.q ? this.q : qEuler(this.yaw, 0, 0), steer: this.on ? this.steer : 0.3, spin: this.spin, phase: this.phase, stand: !this.on, vx: Math.sin(this.yaw) * v, vz: Math.cos(this.yaw) * v }, this.own ? 3 : ''); }
    if (this.row && Math.hypot(SHOP.p[0] - C[0], SHOP.p[2] - C[2]) < 170) { add(B.stall, SHOP.p, qEuler(SHOP.yaw, 0, 0), 0, 0); for (const r of this.row) one({ p: r.p, q: qEuler(r.yaw, 0, 0), steer: r.steer, phase: 0.2, stand: 1 }, r.col); }
  }
  // nobody walks through it, or through the stall
  solid() { const W = this.g.world, P = this.g.player; if (!W || !P) return; if (this.here && !this.on && Math.hypot(this.p[0] - P.p[0], this.p[2] - P.p[2]) < 12) W.movers.push(this.box(this.p[0], this.p[1], this.p[2], 0.14, 0.72, this.yaw, 0)); if (Math.hypot(SHOP.p[0] - P.p[0], SHOP.p[2] - P.p[2]) < 14) for (const [i, x, z, hx, hz] of [[1, 0, -0.1, 1.12, 0.5], [2, -1.48, 0.1, 0.42, 0.7], [3, 1.48, 0.1, 0.42, 0.7]]) { const q = this.at(x, 0, z); W.movers.push(this.box(q[0], q[1], q[2], hx, hz, SHOP.yaw, i)); } }
  box(x, y, z, hx, hz, yaw, i) { const L = this.boxes || (this.boxes = []), b = L[i] || (L[i] = {}); b.x = x; b.z = z; b.hx = hx; b.hz = hz; b.yaw = yaw; b.y0 = y; b.y1 = y + 1.1; return b; }
  draw(ctx) { if (this.b && !this.g.under) for (const k in this.b) this.b[k].draw(ctx); }
}
