// One person with a life of their own: chooses and blends animations, looks at things, blinks, talks, walks to places, holds things.
//
//   a.p, a.yaw            place and heading (metres, radians). With a.frame set (a vehicle) both are inside that vehicle
//   a.play(name, { fade, loop, speed, seat })     a.walkTo([x,y,z], { speed }) -> Promise      a.lookAt([x,y,z] | actor | null)
//   a.face(expr)  a.talk(true|false)  a.hold(prop | null)  a.sit({ p, yaw, h })  a.visible  a.remove()
import { Pose, solve, newPoseBuffers, KN, QA, FL, FR } from './anim/pose.js';
import { gait, WALKS, strideOf } from './anim/move.js';
import { ACT, MOVE, UP } from './anim/act.js';
import { BODIES, restOf, fk, NB } from './rig.js';
import { Springs } from './springs.js';
import { faceRow, EXPR } from './faces.js';
import { FACE_N } from './gpu.js';
import { damp, clamp, wrapPi, smooth } from '../core/math.js';

const RESTS = {}; export const restFor = (b) => RESTS[b] || (RESTS[b] = restOf(BODIES[b]));
const GAITS = new Set(['walk', 'jog', 'run']), V0 = { walk: 1.3, jog: 3.1, run: 5.2, carry_walk: 1.1, load_walk: 1.25, rickshaw: 1.9, stairs_up: 1.1, stairs_down: 1.2, cycle: 3.6 };
const P1 = new Pose(), P2 = new Pose(); let seedN = 1;
export class Actor {
  constructor(people, o = {}) {
    this.people = people; this.id = o.id || 'p' + seedN; this.look = o.look; this.L = o.L; const b = (this.body = this.L.body || 'man'); this.scale = this.L.scale || 1; this.h = BODIES[b].h * this.scale; this.eye = this.h * 0.93; this.p = o.p ? o.p.slice() : [0, 0, 0]; this.yaw = o.yaw || 0; this.visible = true; this.frame = null; this.sway = null; this.seed = (seedN++ * 7919) % 997;
    this.rest = restFor(b); this.K = new Pose(); this.snap = new Pose(); const pb = newPoseBuffers(); this.q = pb.q; this.t = pb.t; this.M = new Float32Array(NB * 7); this.spr = new Springs(BODIES[b].h / 1.73); this.style = WALKS[this.L.gait || (b === 'child' ? 'child' : 'man')];
    this.base = 'idle'; this.over = null; this.overW = 0; this.time = this.seed * 0.37; this.ph = (this.seed % 10) / 10; this.v = 0; this.fade = 1; this.fadeT = 0.3; this.seat = null; this.opt = { side: this.seed % 2 ? 0.8 : -0.8 };
    this.tgt = null; this.ly = 0; this.lp = 0; this.gy = 0; this.gx = 0; this.tGl = 1 + (this.seed % 5); this.glance = [0, 0]; this.tBl = 1 + (this.seed % 7) * 0.4; this.bl = 0; this.expr = 'calm'; this.fRow = new Float32Array(FACE_N * 4); this.fWant = new Float32Array(FACE_N * 4); this.fInit = false; this.talking = false; this.mouth = 0; this.gl = 0; this.gr = 0; this.prop = null; this.walk = null; this.vp = [0, 0, 0]; this.pw = this.p.slice(); this.rot = new Float32Array([0, 0, 0, 1]); this.lastYaw = this.yaw; this.turnV = 0; this.wp = this.p.slice(); this.slot = -1; this.age = 0;
  }
  // ---- what the others call
  play(name, o = {}) {
    if (!name) name = 'idle'; if (!ACT[name] && !MOVE[name]) { if (!this.warned) { console.warn('people: no animation', name); this.warned = 1; } name = 'idle'; } const A = ACT[name]; if (o.seat !== undefined) this.seat = o.seat || null; const once = o.loop === false || (A && A.once && o.loop !== true);
    if (A && (UP.has(name) || once)) { if (!once && this.over && this.over.name === name && !this.over.once) return A.dur; this.over = { name, t: 0, once, dur: A.dur / (o.rate || 1), full: !A.up, in: o.fade ?? 0.22 }; return A.dur; }
    if (o.speed !== undefined) this.vWant = o.speed; else if (MOVE[name]) this.vWant = V0[name] ?? 1.3; const same = name === this.base || (GAITS.has(name) && GAITS.has(this.base)); if (this.over && !this.over.once && !this.over.held) this.over.end = 1; if (same) { this.base = name; return 0; }
    // start the first step with the foot that is free
    if (GAITS.has(name) && !MOVE[this.base]) this.ph = 0.12; this.snap.copy(this.K); this.fade = 0; this.fadeT = o.fade ?? (GAITS.has(name) || GAITS.has(this.base) ? 0.22 : 0.4); this.base = name; if (ACT[name]) this.time = this.seed % 3; return A ? A.dur : 0;
  }
  stop() { if (this.walk) { const w = this.walk; this.walk = null; w.ok(false); } }
  walkTo(p, o = {}) { this.stop(); this.seat = null; const pts = Array.isArray(p[0]) ? p.map((q) => q.slice()) : [p.length === 2 ? [p[0], this.p[1], p[1]] : p.slice()]; return new Promise((ok) => { this.walk = { pts, i: 0, v: o.speed || 1.3, ok, t: 0, yaw: o.yaw, anim: o.anim || 'walk', near: o.near || 0.12, max: o.max || 60 }; }); }
  lookAt(t) { this.tgt = t || null; return this; }
  face(e) { this.expr = EXPR[e] ? e : 'calm'; return this; }
  talk(on) { this.talking = !!on; return this; }
  hold(prop, o) { this.prop = prop || null; if (this.over && this.over.held) this.over.end = 1; this.people.propOf(this, prop, o); return this; }
  sit(s) { this.stop(); if (!s) { this.seat = null; this.play('idle'); return this; } this.seat = s; if (s.p) { this.p[0] = s.p[0]; this.p[1] = s.p[1]; this.p[2] = s.p[2]; } if (s.yaw !== undefined) this.yaw = s.yaw; this.play(s.anim || (s.h !== undefined && s.h < 0.12 ? 'sit_ground' : 'sit'), { seat: s }); return this; }
  remove() { this.stop(); this.gone = true; this.people.drop(this); }
  get vis() { return this.wp; }

  // ---- each frame
  steer(dt) {
    const w = this.walk; if (!w) return; const q = w.pts[w.i], dx = q[0] - this.p[0], dz = q[2] - this.p[2], d = Math.hypot(dx, dz); w.t += dt; const last = w.i === w.pts.length - 1;
    if (d < (last ? w.near : 0.45) || w.t > w.max) { if (!last && w.t <= w.max) { w.i++; return; } if (w.yaw !== undefined && Math.abs(wrapPi(w.yaw - this.yaw)) > 0.04 && w.t < w.max) { this.yaw = wrapPi(this.yaw + wrapPi(w.yaw - this.yaw) * (1 - Math.exp(-7 * dt))); this.vWant = 0; if (GAITS.has(this.base)) this.play('idle'); return; } this.walk = null; this.vWant = 0; this.play('idle'); w.ok(d < 0.8); return; }
    const want = Math.atan2(dx, dz), dy = wrapPi(want - this.yaw); this.yaw = wrapPi(this.yaw + dy * (1 - Math.exp(-7 * dt))); const v = w.v * (last ? Math.min(1, 0.25 + d * 1.1) : 1) * clamp(1.15 - Math.abs(dy) * 0.6, 0.15, 1); this.play(w.v > 4.3 ? 'run' : w.v > 2.2 ? 'jog' : w.anim, { speed: v }); const s = Math.min(d, this.v * dt); this.p[0] += Math.sin(this.yaw) * s; this.p[2] += Math.cos(this.yaw) * s; this.p[1] = damp(this.p[1], q[1], 10, dt);
  }
  // world place of the root, also inside a vehicle
  place() { const f = this.frame, w = this.wp, r = this.rot, h = this.yaw / 2; if (f && !this.world) { const Q = f.q, l = this.p, X = Q[0], Y = Q[1], Z = Q[2], W = Q[3], a = 2 * (Y * l[2] - Z * l[1]), b = 2 * (Z * l[0] - X * l[2]), c = 2 * (X * l[1] - Y * l[0]); w[0] = f.p[0] + l[0] + W * a + Y * c - Z * b; w[1] = f.p[1] + l[1] + W * b + Z * a - X * c; w[2] = f.p[2] + l[2] + W * c + X * b - Y * a; const s = Math.sin(h), k = Math.cos(h); r[0] = X * k - Z * s; r[1] = W * s + Y * k; r[2] = Z * k + X * s; r[3] = W * k - Y * s; } else { w[0] = this.p[0]; w[1] = this.p[1]; w[2] = this.p[2]; if (this.tilt) { r[0] = this.tilt[0]; r[1] = this.tilt[1]; r[2] = this.tilt[2]; r[3] = this.tilt[3]; return; } r[0] = 0; r[1] = Math.sin(h); r[2] = 0; r[3] = Math.cos(h); } }
  evalBase(K, dt) {
    const st = this.style, sc = this.scale * (BODIES[this.body].h / 1.73), n = this.base; this.v = damp(this.v, this.vWant || 0, 12, dt); K.reset();
    if (MOVE[n]) { const m = MOVE[n], v = this.v / sc, S = (m.stride || strideOf(v, st.stride || 1)) * sc; this.ph = (this.ph + (this.v * dt) / S) % 1; if (GAITS.has(n)) { const g = smooth(0.06, 0.55, v); if (g < 1) { ACT.idle.f(P1.reset(), 0.2, this.opt); gait(K, this.ph, Math.max(v, 0.3), st); P1.mix(K, g); K.copy(P1); } else gait(K, this.ph, v, st); } else m.f(K, this.ph, v, st, this.bars); }
    else { this.time += dt; const A = ACT[n], o = this.seat ? { seat: this.seat, h: (this.seat.h ?? 0.45) / sc, ...this.opt } : this.opt; A.f(K, (this.time / A.dur) % 1, o); }
  }
  animate(dt, wind) {
    const K = this.K; this.evalBase(P2, dt); if (!this.over && this.holdArm && ACT[this.holdArm]) this.over = { name: this.holdArm, t: this.overT || 0, once: false, held: true, dur: ACT[this.holdArm].dur, full: !ACT[this.holdArm].up, in: 0.25 }; // back to holding after a wave or a nod
   
    if (this.over) { const o = this.over, A = ACT[o.name]; o.t += dt; if (o.once && o.t > o.dur - 0.05) o.end = 1; const want = o.end ? 0 : 1; this.overW = clamp(this.overW + (want - this.overW > 0 ? dt / o.in : -dt / 0.3), 0, 1); const w = this.overW * this.overW * (3 - 2 * this.overW); P1.reset(); const sc = this.scale * (BODIES[this.body].h / 1.73); A.f(P1, o.once ? Math.min(1, o.t / o.dur) : (o.t / o.dur) % 1, this.seat ? { seat: this.seat, h: (this.seat.h ?? 0.45) / sc, ...this.opt } : this.opt); P2.mix(P1, w, o.full ? 0 : 1); if (o.end && this.overW <= 0) this.over = null; } else this.overW = 0;
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / this.fadeT); const w = this.fade * this.fade * (3 - 2 * this.fade); K.copy(this.snap); K.mix(P2, w); } else K.copy(P2);
    const k = K.k; // lean into turns and with the sway of a vehicle
    const yr = clamp(wrapPi(this.yaw - this.lastYaw) / Math.max(dt, 1e-3), -5, 5); this.lastYaw = this.yaw; this.turnV = damp(this.turnV, yr, 8, dt); const lean = clamp(-this.turnV * this.v * 0.016, -0.22, 0.22); k[5] += lean; k[8] -= lean * 0.4; k[7] += clamp(this.turnV * 0.05, -0.14, 0.14); k[16] += clamp(this.turnV * 0.07, -0.25, 0.25); if (this.sway) { k[3] += this.sway[1] * 0.8; k[5] += this.sway[0] * 0.8; k[6] -= this.sway[1] * 0.4; k[8] -= this.sway[0] * 0.4; }
    if (this.dip) { const d = this.dip; k[1] -= 0.12 * d; k[3] += 0.16 * d; k[6] += 0.1 * d; k[12] -= 0.1 * d; } // knees take the landing
    this.gaze(dt, k); solve(K, this.rest, BODIES[this.body].h / 1.73, this.q, this.t, this.gl, this.gr); fk(this.rest, this.q, this.t, null, 0, this.M); this.spr.step(this.q, this.M, this.rot, this.wp, dt, wind);
  }
  // eyes first, then the head, then a little of the shoulders
  gaze(dt, k) {
    let y = 0, p = 0, on = 0; const t = this.tgt; if (t) { const q = Array.isArray(t) ? t : t.wp || t.vis || t.p; if (q) { const ey = this.wp[1] + this.eye * (this.seat || /sit|squat/.test(this.base) ? 0.75 : 1), ty = Array.isArray(t) ? q[1] : q[1] + (t.eye ?? 1.55); const dx = q[0] - this.wp[0], dz = q[2] - this.wp[2], D = Math.hypot(dx, dz) || 1; const r = this.rot; y = wrapPi(Math.atan2(dx, dz) - Math.atan2(2 * (r[0] * r[2] + r[3] * r[1]), 1 - 2 * (r[0] * r[0] + r[1] * r[1]))); p = Math.atan2(ey - ty, D); on = Math.abs(y) < 1.9 ? 1 : 0.3; y = clamp(y, -1.15, 1.15); p = clamp(p, -0.6, 0.5); } }
    // glances: people never look at one point for long
    this.tGl -= dt; if (this.tGl < 0) { const r = Math.random(); this.tGl = 1.2 + r * 3.2; if (on) this.glance = r < 0.7 ? [0, 0] : [(Math.random() - 0.5) * 0.24, (Math.random() - 0.5) * 0.14]; else this.glance = Math.random() < 0.45 ? [0, 0] : [(Math.random() - 0.5) * 0.9, (Math.random() - 0.45) * 0.24]; }
    const wy = on ? y + this.glance[0] : this.glance[0] * (this.v > 2.4 ? 0.3 : 1), wp = on ? p + this.glance[1] : this.glance[1]; this.gy = damp(this.gy, wy, 22, dt); this.gx = damp(this.gx, wp, 22, dt); const hy = on ? y * 0.85 + wy * 0.15 : wy * 0.6, hp = on ? p * 0.85 : wp * 0.5; this.ly = damp(this.ly, hy, 5.5, dt); this.lp = damp(this.lp, hp, 5.5, dt);
    k[10] += this.ly * 0.14; k[13] += this.ly * 0.30; k[16] += this.ly * 0.52; k[12] += this.lp * 0.3; k[15] += this.lp * 0.62; if (on) { k[13] -= (k[7] + k[4]) * 0.3; k[16] -= (k[7] + k[4]) * 0.4; }
  }
  // writes the 14 face texels
  faceNow(dt, out, at) {
    this.tBl -= dt; if (this.tBl < 0) { this.bl = 0.17; this.tBl = 1.6 + Math.random() * 3.6; if (Math.random() < 0.15) this.tBl = 0.28; } this.bl = Math.max(0, this.bl - dt); const b = this.bl > 0 ? Math.sin((1 - this.bl / 0.17) * Math.PI) : 0; if (this.talking) { const T = this.people.time * 1; const a = Math.sin(T * 13.1 + this.seed) * 0.5 + Math.sin(T * 7.7 + this.seed * 2) * 0.35 + Math.sin(T * 21) * 0.2; this.mouth = damp(this.mouth, clamp(a * 0.62 + 0.24, 0, 0.8), 24, dt); } else this.mouth = damp(this.mouth, 0, 16, dt);
    const x = EXPR[this.expr] || EXPR.calm; O.blink = 0; O.gx = clamp((this.gy - this.ly * 0.96) * 0.85, -0.42, 0.42); O.gy = clamp(-(this.gx - this.lp * 0.92) * 0.8, -0.3, 0.3); O.hair = this.hairSh || 0; O.mouth = Math.max(x.mouth || 0, this.mouth); O.skew = 0; faceRow(this.L.style || 'arko', this.expr, O, this.fWant, 0); const W = this.fWant, F = this.fRow, k = this.fInit ? 1 - Math.exp(-13 * dt) : 1; this.fInit = true; for (let i = 0; i < F.length; i++) F[i] += (W[i] - F[i]) * k; F[27] = W[27]; F[49] = W[49]; for (let i = 0; i < F.length; i++) out[at + i] = F[i];
    if (b > 0) { for (let i = 0; i < 3; i++) { const lo = F[4 + i], shut = lo * 0.62 - 0.02; out[at + i] = F[i] + (shut - F[i]) * b; } }
  }
}
const O = {}; void KN; void QA; void FL; void FR;
