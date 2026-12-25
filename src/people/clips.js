// Baked movement for the crowd: a clip is a strip of pose rows made once per body and way of walking, cloth and hair swinging included.
// Names: 'walk', 'brisk', 'jog', 'load_walk', 'idle', 'sit', any act; with '+' a second act for the arms: 'walk+umbrella', 'sit+drink'.
import { Pose, solve, newPoseBuffers } from './anim/pose.js';
import { WALKS, strideOf } from './anim/move.js';
import { ACT, MOVE, UP } from './anim/act.js';
import { BODIES, fk, NB } from './rig.js';
import { Springs } from './springs.js';
import { restFor } from './actor.js';
import { POSE_W } from './gpu.js';

const SPEED = { walk: 1.2, brisk: 1.75, jog: 2.9, load_walk: 1.3, carry_walk: 1.1 }, K = new Pose(), P1 = new Pose(), NW = 16, NA = 24, ROT = new Float32Array([0, 0, 0, 1]), WIND = [0, 0], TAU = Math.PI * 2;
export const cleanAnim = (n, seated) => { n = n || 'idle'; if (n.includes('+')) return n; if (!ACT[n] && !MOVE[n]) return seated ? 'sit' : 'idle'; return UP.has(n) ? (seated ? 'sit+' : 'idle+') + n : n; };
export class Clips {
  constructor(bank, row0, rows) { this.bank = bank; this.at = row0; this.end = row0 + rows; this.map = new Map(); this.todo = []; this.buf = new Float32Array(NA * POSE_W * 4); this.b = newPoseBuffers(); this.M = new Float32Array(NB * 7); }
  // -> { row, n, dur, stride } or null while it waits its turn
  get(body, gait, name) { if (!MOVE[name.split('+')[0]] && !/^brisk/.test(name)) gait = '-'; const key = body + ':' + gait + ':' + name; let c = this.map.get(key); if (c === undefined) { c = { key, body, gait, name, ready: false }; this.map.set(key, c); this.todo.push(c); } return c.ready ? c : null; }
  pump(n = 1) { this.tick = (this.tick || 0) + 1; while (n-- > 0 && this.todo.length) this.bake(this.todo.shift()); }
  bake(c) {
    let [base, arm] = c.name.split('+'); const gaitName = base === 'brisk' ? 'walk' : base, mv = MOVE[gaitName], cnt = mv ? NW : NA; let row = this.at;
    if (row + cnt > this.end) { // full: take over the strip nobody has used for longest
      let f = null; for (const q of this.map.values()) if (q.ready && q.n === cnt && (q.used || 0) < this.tick - 200 && (!f || (q.used || 0) < (f.used || 0))) f = q; if (!f) { this.todo.push(c); return; } f.ready = false; this.map.delete(f.key); row = f.row;
    } else this.at += cnt;
    const A = mv ? null : ACT[base] || ACT.idle, B = arm ? ACT[arm] : null, st = WALKS[c.gait] || WALKS.man, b = BODIES[c.body], sc = b.h / 1.73, rest = restFor(c.body), v = SPEED[base] || 1.2, stride = mv ? (mv.stride || strideOf(v / sc, st.stride || 1)) * sc : 0, dur = mv ? stride / v : B ? B.dur : A.dur, sub = mv ? 3 : 2, N = cnt * sub, dt = dur / N, spr = new Springs(sc), pos = [0, 0, 0], opt = { side: 0.8, h: 0.45 / sc }, { q, t } = this.b;
    for (let i = mv ? -N : -8; i < N; i++) {
      const f = (((i % N) + N) % N) / N; K.reset(); if (mv) mv.f(K, f, v / sc, st); else A.f(K, f, opt);
      if (B) { P1.reset(); B.f(P1, mv && !/talk|laugh|eat|drink/.test(arm) ? 0.35 : f, opt); K.mix(P1, 1, B.up ? 1 : 0); }
      const k = K.k; if (!mv && !/phone|read|write|type/.test(c.name)) { k[13] += 0.16 * Math.sin(TAU * f + 1); k[16] += 0.24 * Math.sin(TAU * f + 1) + 0.10 * Math.sin(TAU * 2 * f); } else if (mv) k[15] += 0.02 * Math.sin(TAU * f);
      solve(K, rest, sc, q, t, 0, 0); fk(rest, q, t, null, 0, this.M); pos[2] += v * (mv ? dt : 0); spr.step(q, this.M, ROT, pos, Math.min(dt, 0.034), WIND); if (i >= 0 && i % sub === 0) fk(rest, q, t, this.buf, (i / sub) * POSE_W * 4);
    }
    c.row = row; c.n = cnt; c.dur = dur; c.stride = stride; c.used = this.tick; this.bank.sendPose(c.row, this.buf.subarray(0, cnt * POSE_W * 4), cnt); c.ready = true;
  }
}
