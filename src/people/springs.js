// Loose things: hair, shirt fronts, bag, skirts, the end of a sari. Each is a damped pendulum hung on its parent bone, driven by how the
// parent moves through the world and by wind. Positions are followed in world directions, so running, stopping and turning all show.
import { B, NB, PARENT } from './rig.js';
import { qmul, qcmul, qrot } from './anim/pose.js';
// bone, length (m), stiffness (towards the rest direction), damping, gravity share, limit (rad), rest direction
const D = [
  ['hairB', 0.16, 190, 13, 0.25, 0.5, [0, -1, -0.15]], ['hairE', 0.34, 34, 5.5, 0.9, 0.8, [0, -1, 0]], ['hairL', 0.14, 210, 13, 0.25, 0.45, [0.1, -1, 0.1]], ['hairR', 0.14, 210, 13, 0.25, 0.45, [-0.1, -1, 0.1]],
  ['tailL', 0.24, 60, 7, 0.8, 0.5, [0, -1, 0]], ['tailR', 0.24, 60, 7, 0.8, 0.5, [0, -1, 0]], ['tailB', 0.24, 70, 8, 0.8, 0.4, [0, -1, 0]],
  ['skF', 0.5, 42, 7, 0.8, 0.5, [0, -1, 0]], ['skB', 0.5, 42, 7, 0.8, 0.5, [0, -1, 0]], ['skL', 0.5, 42, 7, 0.8, 0.4, [0, -1, 0]], ['skR', 0.5, 42, 7, 0.8, 0.4, [0, -1, 0]],
  ['pal1', 0.3, 26, 5, 1, 0.7, [0, -1, -0.1]], ['pal2', 0.35, 14, 4, 1, 0.8, [0, -1, 0]], ['pal3', 0.35, 9, 3.4, 1, 0.9, [0, -1, 0]], ['bag', 0.34, 30, 4.6, 1, 0.6, [0, -1, 0]],
].map(([n, len, k, c, g, lim, d]) => { const l = Math.hypot(...d); const leg = n.startsWith('sk'); return { i: B[n], leg, p: PARENT[B[n]], len, k: leg ? k * 6 : k, c: leg ? c * 2.4 : c, g, lim: leg ? 1.9 : lim, d: d.map((v) => v / l) }; });
export const SPR_N = D.length; const T = new Float64Array(24), DN = [0, -1, 0];
export class Springs {
  constructor(scale = 1) { this.x = new Float32Array(SPR_N * 3); this.v = new Float32Array(SPR_N * 3); this.a = new Float32Array(SPR_N * 6); this.init = false; this.s = scale; }
  reset() { this.init = false; }
  // q: local rotations (written), M: model transforms of every bone from the last fk (rotation 4, position 3), rot: model -> world quaternion, pos: world position, wind: [x, z] m/s
  step(q, M, rot, pos, dt, wind) {
    if (dt <= 0) return; const n = Math.max(1, Math.min(4, Math.ceil(dt / 0.012))), h = dt / n, X = this.x, V = this.v, A = this.a;
    for (let j = 0; j < SPR_N; j++) {
      const s = D[j], b = s.i * 7, p = s.p * 7, o = j * 3, a = j * 6, L = s.len * this.s; // anchor in world space and its acceleration
      qrot(T, 0, rot, 0, M[b + 4], M[b + 5], M[b + 6]); const ax = T[0] + pos[0], ay = T[1] + pos[1], az = T[2] + pos[2]; if (s.leg) { qrot(T, 16, q, s.i * 4, s.d[0], s.d[1], s.d[2]); qrot(T, 3, M, p, T[16], T[17], T[18]); } else qrot(T, 3, M, p, s.d[0], s.d[1], s.d[2]); qrot(T, 6, rot, 0, T[3], T[4], T[5]); let rx = T[6], ry = T[7], rz = T[8]; const gk = s.g * (s.leg ? 0.1 : 0.6); rx *= 1 - gk; ry = ry * (1 - gk) - gk; rz *= 1 - gk; const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
      if (!this.init || Math.abs(ax - A[a]) + Math.abs(az - A[a + 2]) > 1.5) { X[o] = rx; X[o + 1] = ry; X[o + 2] = rz; V[o] = V[o + 1] = V[o + 2] = 0; A[a] = ax; A[a + 1] = ay; A[a + 2] = az; A[a + 3] = A[a + 4] = A[a + 5] = 0; }
      const vx = (ax - A[a]) / dt, vy = (ay - A[a + 1]) / dt, vz = (az - A[a + 2]) / dt; const lim = 60, cx = Math.max(-lim, Math.min(lim, (vx - A[a + 3]) / dt)), cy = Math.max(-lim, Math.min(lim, (vy - A[a + 4]) / dt)), cz = Math.max(-lim, Math.min(lim, (vz - A[a + 5]) / dt)); A[a] = ax; A[a + 1] = ay; A[a + 2] = az; A[a + 3] = vx; A[a + 4] = vy; A[a + 5] = vz;
      const drag = 0.9 / Math.sqrt(s.k), wx = (wind ? wind[0] : 0) - vx, wz = (wind ? wind[1] : 0) - vz; const fx = -cx * 0.55 / L + wx * drag * 6, fy = -cy * 0.4 / L, fz = -cz * 0.55 / L + wz * drag * 6;
      for (let i = 0; i < n; i++) { let x = X[o], y = X[o + 1], z = X[o + 2]; V[o] += ((rx - x) * s.k - V[o] * s.c + fx) * h; V[o + 1] += ((ry - y) * s.k - V[o + 1] * s.c + fy) * h; V[o + 2] += ((rz - z) * s.k - V[o + 2] * s.c + fz) * h; x += V[o] * h; y += V[o + 1] * h; z += V[o + 2] * h; const l = Math.hypot(x, y, z) || 1; X[o] = x / l; X[o + 1] = y / l; X[o + 2] = z / l; const d = (V[o] * x + V[o + 1] * y + V[o + 2] * z) / l; V[o] -= (x / l) * d; V[o + 1] -= (y / l) * d; V[o + 2] -= (z / l) * d; }
      // turn the pointer back into the parent's space, limit the angle, write the shortest rotation
      T[9] = -rot[0]; T[10] = -rot[1]; T[11] = -rot[2]; T[12] = rot[3]; qrot(T, 0, T, 9, X[o], X[o + 1], X[o + 2]); T[9] = -M[p]; T[10] = -M[p + 1]; T[11] = -M[p + 2]; T[12] = M[p + 3]; qrot(T, 13, T, 9, T[0], T[1], T[2]); const ux = T[13], uy = T[14], uz = T[15], d = s.d; let co = d[0] * ux + d[1] * uy + d[2] * uz; let kx = d[1] * uz - d[2] * uy, ky = d[2] * ux - d[0] * uz, kz = d[0] * uy - d[1] * ux; const sl = Math.hypot(kx, ky, kz); let ang = Math.atan2(sl, co); if (ang > s.lim) ang = s.lim; const w = s.i * 4; if (sl < 1e-5) { q[w] = q[w + 1] = q[w + 2] = 0; q[w + 3] = 1; } else { const si = Math.sin(ang / 2) / sl; q[w] = kx * si; q[w + 1] = ky * si; q[w + 2] = kz * si; q[w + 3] = Math.cos(ang / 2); }
    }
    this.init = true;
  }
}
void NB; void qmul; void qcmul; void DN;
