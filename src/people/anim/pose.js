// A pose in the animator's terms, and the solver that turns it into bone rotations.
//
// K is a Float32Array. Angles in radians, distances in metres of the 1.73 m man (other bodies scale them).
//   torso: pitch + leans forward, yaw + turns to his left, roll + leans to his right
//   feet: offset of the ball of the foot from its rest place, pitch + lifts the toes, - lifts the heel; the legs are solved from this,
//   so a foot that should stand still does stand still, whatever the hips do.
//   arms: rotations relative to the chest, made by armFK (swing, out, twist, bend) or armIK (put the hand there).
import { B, NB, ARM_A, BODIES, restOf } from '../rig.js';
export const HX = 0, HP = 3, SP = 6, CH = 9, NK = 12, HD = 15, FL = 18, FR = 24, KN = 30, CL = 32, FG = 36, PLANT = 42, SKF = 43, SKB = 44, LOAD = 45, BAG = 46, QA = 48, KSIZE = 72;
const S0 = Math.sin(ARM_A), C0 = Math.cos(ARM_A), sin = Math.sin, cos = Math.cos, hyp = Math.hypot;

// ---- small quaternion helpers on arrays with offsets
const T = new Float64Array(64);
export function qmul(o, i, a, j, b, k) { const x = a[j], y = a[j + 1], z = a[j + 2], w = a[j + 3], X = b[k], Y = b[k + 1], Z = b[k + 2], W = b[k + 3]; o[i] = w * X + x * W + y * Z - z * Y; o[i + 1] = w * Y - x * Z + y * W + z * X; o[i + 2] = w * Z + x * Y - y * X + z * W; o[i + 3] = w * W - x * X - y * Y - z * Z; }
export function qcmul(o, i, a, j, b, k) { const x = -a[j], y = -a[j + 1], z = -a[j + 2], w = a[j + 3], X = b[k], Y = b[k + 1], Z = b[k + 2], W = b[k + 3]; o[i] = w * X + x * W + y * Z - z * Y; o[i + 1] = w * Y - x * Z + y * W + z * X; o[i + 2] = w * Z + x * Y - y * X + z * W; o[i + 3] = w * W - x * X - y * Y - z * Z; } // conj(a) * b
export function qrot(o, i, q, j, x, y, z) { const X = q[j], Y = q[j + 1], Z = q[j + 2], W = q[j + 3], a = 2 * (Y * z - Z * y), b = 2 * (Z * x - X * z), c = 2 * (X * y - Y * x); o[i] = x + W * a + Y * c - Z * b; o[i + 1] = y + W * b + Z * a - X * c; o[i + 2] = z + W * c + X * b - Y * a; }
// pitch about x, then roll about z, then yaw about y
export function qeul(o, i, p, y, r) { const a = sin(p / 2), A = cos(p / 2), b = sin(y / 2), Bc = cos(y / 2), c = sin(r / 2), C = cos(r / 2); /* q = Y * X * Z */ const x = Bc * a, yy = b * A, z = -b * a, w = Bc * A; o[i] = x * C + yy * c; o[i + 1] = yy * C - x * c; o[i + 2] = z * C + w * c; o[i + 3] = w * C - z * c; }
export const qaxis = (o, i, x, y, z, a) => { const s = sin(a / 2); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = cos(a / 2); };
// rotation that carries frame (d0, h0) to (d1, h1); both pairs orthonormal
function qframe(o, i, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
  const ex = ay * bz - az * by, ey = az * bx - ax * bz, ez = ax * by - ay * bx, fx = cy * dz - cz * dy, fy = cz * dx - cx * dz, fz = cx * dy - cy * dx;
  const m00 = cx * ax + dx * bx + fx * ex, m01 = cx * ay + dx * by + fx * ey, m02 = cx * az + dx * bz + fx * ez, m10 = cy * ax + dy * bx + fy * ex, m11 = cy * ay + dy * by + fy * ey, m12 = cy * az + dy * bz + fy * ez, m20 = cz * ax + dz * bx + fz * ex, m21 = cz * ay + dz * by + fz * ey, m22 = cz * az + dz * bz + fz * ez;
  const t = m00 + m11 + m22; let x, y, z, w; if (t > 0) { const s = Math.sqrt(t + 1) * 2; w = s / 4; x = (m21 - m12) / s; y = (m02 - m20) / s; z = (m10 - m01) / s; } else if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; w = (m21 - m12) / s; x = s / 4; y = (m01 + m10) / s; z = (m02 + m20) / s; } else if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; w = (m02 - m20) / s; x = (m01 + m10) / s; y = s / 4; z = (m12 + m21) / s; } else { const s = Math.sqrt(1 + m22 - m00 - m11) * 2; w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = s / 4; }
  o[i] = x; o[i + 1] = y; o[i + 2] = z; o[i + 3] = w;
}
const MAN = restOf(BODIES.man), mr = (n, k) => MAN[B[n] * 3 + k];

// ---------------------------------------------------------------- writing a pose
export class Pose {
  constructor() { this.k = new Float32Array(KSIZE); this.reset(); }
  reset() { const k = this.k; k.fill(0); for (let i = 0; i < 6; i++) k[QA + i * 4 + 3] = 1; k[PLANT] = 1; for (const s of [0, 1]) { this.fk(s, 0.05, 0.10, 0, 0.22); this.fingers(s, 0.35, 0.3, 0.1); } return this; }
  copy(o) { this.k.set(o.k); return this; }
  hips(x, y, z, p = 0, yw = 0, r = 0) { const k = this.k; k[0] = x; k[1] = y; k[2] = z; k[3] = p; k[4] = yw; k[5] = r; return this; }
  spine(p, y = 0, r = 0, cp = p, cy = y, cr = r) { const k = this.k; k[6] = p; k[7] = y; k[8] = r; k[9] = cp; k[10] = cy; k[11] = cr; return this; } // lower back, then chest
  head(p, y = 0, r = 0, np = p * 0.5, ny = y * 0.5, nr = r * 0.5) { const k = this.k; k[12] = np; k[13] = ny; k[14] = nr; k[15] = p - np; k[16] = y - ny; k[17] = r - nr; return this; }
  // foot s (0 left, 1 right): x sideways (+ = outwards), z forward, y up, of the point that touches the ground (heel while the toes are up, ball otherwise)
  foot(s, x, y, z, pitch = 0, yaw = 0, toe = null) {
    const o = s ? FR : FL, k = this.k, sd = s ? -1 : 1; let by = y, bz = z; if (pitch > 0) { const hz = -0.165, c = cos(pitch), q = sin(pitch); bz = z + hz + -hz * c; by = y + -hz * q; } // heel stays, ball rises
    k[o] = x * sd; k[o + 1] = by; k[o + 2] = bz; k[o + 3] = pitch; k[o + 4] = yaw * sd; k[o + 5] = toe ?? (pitch < 0 ? -pitch * 0.92 : 0); return this; }
  knees(l, r = l) { this.k[KN] = l; this.k[KN + 1] = r; return this; } // outwards
  shrug(s, up, fwd = 0) { this.k[CL + s * 2] = up; this.k[CL + s * 2 + 1] = fwd; return this; }
  fingers(s, base, tip = base, thumb = base * 0.6) { const o = FG + s * 3; this.k[o] = base; this.k[o + 1] = tip; this.k[o + 2] = thumb; return this; }
  // arm by angles: swing forward, out to the side, twist of the upper arm (+ brings the forearm across the body), elbow bend; wrist flex and turn
  fk(s, swing, out, twist, bend, wr = 0, turn = 0, dev = 0) {
    const sd = s ? -1 : 1, k = this.k, o = QA + s * 12; // hanging arm: direction (0,-1,0), hinge -x
    qframe(T, 0, sd * S0, -C0, 0, -C0, -sd * S0, 0, 0, -1, 0, -1, 0, 0); // rest -> hanging
    qaxis(T, 4, 0, 1, 0, -twist * sd); qmul(T, 8, T, 4, T, 0); qaxis(T, 4, 0, 0, 1, out * sd); qmul(T, 12, T, 4, T, 8); qaxis(T, 4, 1, 0, 0, -swing); qmul(k, o, T, 4, T, 12);
    qaxis(k, o + 4, -C0, -sd * S0, 0, bend); this.wrist(s, wr, turn, dev); return this; }
  // wr: hand bends towards the palm, turn: palm turns (0 faces the body, + faces back/down), dev: towards the thumb
  wrist(s, wr, turn = 0, dev = 0) { const sd = s ? -1 : 1, o = QA + s * 12 + 8; qaxis(T, 0, sd * S0, -C0, 0, turn * sd); qaxis(T, 4, 0, 0, 1, -sd * wr); qmul(T, 8, T, 0, T, 4); qaxis(T, 4, sd * C0, S0, 0, dev * -sd); qmul(this.k, o, T, 8, T, 4); return this; }
  // rotation of the chest in model space for the torso as written so far, and its place
  chest() { const k = this.k; qeul(T, 32, k[3], k[4], k[5]); qeul(T, 40, k[6], k[7], k[8]); qmul(T, 44, T, 32, T, 40); qeul(T, 40, k[9], k[10], k[11]); qmul(T, 36, T, 44, T, 40); qrot(T, 48, T, 32, 0, mr('spine', 1) - mr('hips', 1), mr('spine', 2)); const y1 = T[48], y2 = T[49], y3 = T[50]; qrot(T, 48, T, 44, 0, mr('chest', 1) - mr('spine', 1), mr('chest', 2) - mr('spine', 2)); T[52] = k[0] + y1 + T[48]; T[53] = k[1] + mr('hips', 1) + y2 + T[49]; T[54] = k[2] + y3 + T[50]; return this; }
  // Puts the wrist of hand s at (x, y, z). space 0: relative to the chest as if he stood straight (x + = outwards on that side), 1: model space (x + = his left).
  // elbow: direction it points to, [out, up, forward]; fing: direction of the fingers; palm: where the palm looks. Both in the same space; null keeps the hand straight.
  ik(s, x, y, z, o = {}) {
    const sd = s ? -1 : 1, k = this.k, sp = o.space ? 1 : 0, L1 = BODIES.man.ua, L2 = BODIES.man.fa; if (sp) this.chest(); else { T[36] = T[37] = T[38] = 0; T[39] = 1; T[52] = 0; T[53] = mr('chest', 1); T[54] = mr('chest', 2); x *= sd; }
    // everything in chest space
    const inv = (i, X, Y, Z) => { T[56] = -T[36]; T[57] = -T[37]; T[58] = -T[38]; T[59] = T[39]; qrot(T, i, T, 56, X, Y, Z); }; inv(16, x - T[52], y - T[53], z - T[54]);
    const Sx = mr(s ? 'armR' : 'armL', 0) - 0, Sy = mr('armL', 1) - mr('chest', 1) + k[CL + s * 2] * 0.13, Sz = mr('armL', 2) - mr('chest', 2) + k[CL + s * 2 + 1] * 0.13; let dx = T[16] - Sx, dy = T[17] - Sy, dz = T[18] - Sz, D = hyp(dx, dy, dz) || 1e-3; const m = (L1 + L2) * 0.997; const D1 = Math.min(m, Math.max(0.09, D)); dx /= D; dy /= D; dz /= D; D = D1;
    const e = o.elbow || [0.5, -1, -0.35]; let ex = e[0] * (sp && o.raw ? 1 : sd), ey = e[1], ez = e[2]; if (sp) { inv(20, ex, ey, ez); ex = T[20]; ey = T[21]; ez = T[22]; } let q = ex * dx + ey * dy + ez * dz; ex -= dx * q; ey -= dy * q; ez -= dz * q; q = hyp(ex, ey, ez) || 1; ex /= q; ey /= q; ez /= q;
    const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)); const ux = (dx * a + ex * h) / L1, uy = (dy * a + ey * h) / L1, uz = (dz * a + ez * h) / L1, vx = (dx * D - ux * L1) / L2, vy = (dy * D - uy * L1) / L2, vz = (dz * D - uz * L1) / L2; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; q = hyp(nx, ny, nz); if (q < 1e-4) { nx = dy * ez - dz * ey; ny = dz * ex - dx * ez; nz = dx * ey - dy * ex; q = hyp(nx, ny, nz) || 1; nx = -nx; ny = -ny; nz = -nz; } nx /= q; ny /= q; nz /= q;
    const i = QA + s * 12, a0 = sd * S0, a1 = -C0, b0 = -C0, b1 = -sd * S0; qframe(T, 0, a0, a1, 0, b0, b1, 0, ux, uy, uz, nx, ny, nz); const vl = hyp(vx, vy, vz) || 1; qframe(T, 4, a0, a1, 0, b0, b1, 0, vx / vl, vy / vl, vz / vl, nx, ny, nz); k[i] = T[0]; k[i + 1] = T[1]; k[i + 2] = T[2]; k[i + 3] = T[3]; qcmul(k, i + 4, T, 0, T, 4);
    if (o.fing || o.palm) { let f = o.fing, p = o.palm; let fx, fy, fz, px, py, pz; if (f) { fx = f[0] * sd; fy = f[1]; fz = f[2]; if (sp) { inv(20, fx, fy, fz); fx = T[20]; fy = T[21]; fz = T[22]; } } else { fx = vx; fy = vy; fz = vz; } q = hyp(fx, fy, fz) || 1; fx /= q; fy /= q; fz /= q; if (p) { px = p[0] * sd; py = p[1]; pz = p[2]; if (sp) { inv(20, px, py, pz); px = T[20]; py = T[21]; pz = T[22]; } } else { qrot(T, 20, T, 4, -sd * C0, -S0, 0); px = T[20]; py = T[21]; pz = T[22]; } q = px * fx + py * fy + pz * fz; px -= fx * q; py -= fy * q; pz -= fz * q; q = hyp(px, py, pz) || 1; px /= -q; py /= -q; pz /= -q; qframe(T, 8, a0, a1, 0, sd * C0, S0, 0, fx, fy, fz, px, py, pz); qcmul(k, i + 8, T, 4, T, 8); } else this.wrist(s, o.wr || 0, o.turn || 0, o.dev || 0);
    return this; }
  // mixes another pose in. part: 0 all, 1 only above the hips
  mix(o, w, part = 0) { if (w <= 0) return this; const a = this.k, b = o.k; if (w >= 1 && !part) { a.set(b); return this; } for (let i = part ? SP : 0; i < QA; i++) if (!part || i < FL || (i >= CL && i < PLANT) || i === LOAD) a[i] += (b[i] - a[i]) * w; for (let i = QA; i < KSIZE; i += 4) { const d = a[i] * b[i] + a[i + 1] * b[i + 1] + a[i + 2] * b[i + 2] + a[i + 3] * b[i + 3], g = d < 0 ? -w : w; let l = 0; for (let j = 0; j < 4; j++) { a[i + j] += (b[i + j] * (d < 0 ? -1 : 1) - a[i + j]) * w; l += a[i + j] * a[i + j]; } void g; l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) a[i + j] /= l; } return this; }
}

// A closed hand lays its thumb across the curled index finger. The turn that does this, for both hands: from where the thumb points at rest to where it lies on a fist (along the hand, to the thumb side, to the back of the hand).
const ramp = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const thumbTurn = (from, to) => [1, -1].map((sd) => { const v = ([a, f, u]) => { const l = Math.hypot(a, f, u); return [(sd * (S0 * a + C0 * u)) / l, (-C0 * a + S0 * u) / l, f / l]; }, p = v(from), q = v(to), r = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0], 1 + p[0] * q[0] + p[1] * q[1] + p[2] * q[2]], l = Math.hypot(...r); return r.map((x) => x / l); });
export const FIST = thumbTurn([0.078, 0.044, -0.02], [0.066, -0.004, -0.036]);
// ---------------------------------------------------------------- from pose to bones
const W = new Float64Array(80);
// rest: Float32Array of one body, scale: its height / 1.73. q, t: outputs for rig.fk. gl, gr: ground height under each foot (metres, man scale)
export function solve(K, rest, scale, q, t, gl = 0, gr = 0) {
  const k = K.k, R = (n, c) => rest[n * 3 + c], put = (n, i) => { const o = n * 4; q[o] = W[i]; q[o + 1] = W[i + 1]; q[o + 2] = W[i + 2]; q[o + 3] = W[i + 3]; }; const pl = k[PLANT], low = Math.min(gl, gr) * pl;
  const hi = B.hips; t[hi * 3] = k[0] * scale; t[hi * 3 + 1] = (k[1] + low * 0.92) * scale; t[hi * 3 + 2] = k[2] * scale; qeul(W, 0, k[3], k[4], k[5]); put(hi, 0);
  qeul(W, 4, k[6], k[7], k[8]); put(B.spine, 4); qeul(W, 4, k[9], k[10], k[11]); put(B.chest, 4); qeul(W, 4, k[12], k[13], k[14]); put(B.neck, 4); qeul(W, 4, k[15], k[16], k[17]); put(B.head, 4);
  // legs: two-bone solve towards the ankle, knees pointing where the feet point
  const Hx = t[hi * 3], Hy = R(hi, 1) + t[hi * 3 + 1], Hz = t[hi * 3 + 2];
  for (let s = 0; s < 2; s++) {
    const o = s ? FR : FL, th = s ? B.thighR : B.thighL, sh = th + 1, ft = th + 2, to = th + 3, sd = s ? -1 : 1; const g = (s ? gr : gl) * pl;
    qrot(W, 8, W, 0, R(th, 0), R(th, 1) - R(hi, 1), R(th, 2)); const Tx = Hx + W[8], Ty = Hy + W[9], Tz = Hz + W[10]; qeul(W, 12, -k[o + 3], k[o + 4], 0); qrot(W, 16, W, 12, R(ft, 0) - R(to, 0), R(ft, 1) - R(to, 1), R(ft, 2) - R(to, 2));
    const Ax = R(to, 0) + k[o] * scale + W[16], Ay = R(to, 1) + (k[o + 1] + g) * scale + W[17], Az = R(to, 2) + k[o + 2] * scale + W[18]; let dx = Ax - Tx, dy = Ay - Ty, dz = Az - Tz, D = hyp(dx, dy, dz) || 1e-3; const ax = R(sh, 0) - R(th, 0), ay = R(sh, 1) - R(th, 1), az = R(sh, 2) - R(th, 2), bx = R(ft, 0) - R(sh, 0), by = R(ft, 1) - R(sh, 1), bz = R(ft, 2) - R(sh, 2), L1 = hyp(ax, ay, az), L2 = hyp(bx, by, bz); dx /= D; dy /= D; dz /= D; D = Math.min(D, (L1 + L2) * 0.9985);
    const ky = k[4] * 0.5 + k[o + 4] * 0.5 + k[KN + s] * sd; let ex = sin(ky), ey = 0.12, ez = cos(ky); let p = ex * dx + ey * dy + ez * dz; ex -= dx * p; ey -= dy * p; ez -= dz * p; p = hyp(ex, ey, ez) || 1; ex /= p; ey /= p; ez /= p;
    const a = (L1 * L1 + D * D - L2 * L2) / (2 * D), h = Math.sqrt(Math.max(1e-6, L1 * L1 - a * a)); const ux = (dx * a + ex * h) / L1, uy = (dy * a + ey * h) / L1, uz = (dz * a + ez * h) / L1; let vx = dx * D - ux * L1, vy = dy * D - uy * L1, vz = dz * D - uz * L1; p = hyp(vx, vy, vz) || 1; vx /= p; vy /= p; vz /= p; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; p = hyp(nx, ny, nz) || 1; nx /= p; ny /= p; nz /= p;
    // hinge at rest: x axis made square to each rest bone
    const sq = (i, x, y, z, l, X, Y, Z) => { x /= l; y /= l; z /= l; let mx = 1 - x * x, my = -x * y, mz = -x * z; const m = hyp(mx, my, mz); qframe(W, i, x, y, z, mx / m, my / m, mz / m, X, Y, Z, nx, ny, nz); }; sq(20, ax, ay, az, L1, ux, uy, uz); sq(24, bx, by, bz, L2, vx, vy, vz); qcmul(W, 28, W, 0, W, 20); put(th, 28); qcmul(W, 28, W, 20, W, 24); put(sh, 28); qcmul(W, 28, W, 24, W, 12); put(ft, 28); qaxis(W, 28, 1, 0, 0, -k[o + 5]); put(to, 28);
  }
  // skirts and long shirts: the front panel goes with the leading thigh, the back panel with the trailing one, the sides with their own
  { const f = (n) => { qrot(W, 48, q, n * 4, 0, -1, 0); W[52] = Math.atan2(W[50], -W[49]); W[53] = Math.atan2(W[48], Math.max(0.35, -W[49])); }; f(B.thighL); const fl = W[52], ol = W[53]; f(B.thighR); const fr = W[52], or_ = W[53]; const F = Math.max(fl, fr), Bk = Math.min(fl, fr); qeul(W, 28, -F * 0.96, 0, 0); put(B.skF, 28); qeul(W, 28, -Bk * 0.92, 0, 0); put(B.skB, 28); qeul(W, 28, -fl, 0, ol); put(B.skL, 28); qeul(W, 28, -fr, 0, or_); put(B.skR, 28); }
  t[B.bag * 3 + 1] = k[BAG] * scale;
  // arms: stored relative to the chest; the collar bone follows raised arms a little
  for (let s = 0; s < 2; s++) {
    const i = QA + s * 12, sd = s ? -1 : 1, c = s ? B.clavR : B.clavL, up = k[CL + s * 2], fw = k[CL + s * 2 + 1]; qrot(W, 32, k, i, sd * S0, -C0, 0); const lift = Math.max(0, W[33] + 0.15) * 0.42 - 0.07 * Math.min(1, Math.max(0, -W[33] - 0.72) * 4) + up; qaxis(W, 36, 0, 0, 1, sd * lift); qaxis(W, 40, 0, 1, 0, -sd * (fw + Math.max(0, W[34]) * 0.12)); qmul(W, 44, W, 36, W, 40); put(c, 44); qcmul(W, 36, W, 44, k, i); put(c + 1, 36); const f = c + 2; for (let j = 0; j < 4; j++) q[f * 4 + j] = k[i + 4 + j];
    // half of the hand's turn happens in the forearm
    const hx = k[i + 8], hy_ = k[i + 9], hz_ = k[i + 10], hw = k[i + 11], pr = hx * sd * S0 - hy_ * C0; let ang = 2 * Math.atan2(pr, hw); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI; qaxis(W, 40, sd * S0, -C0, 0, ang * 0.62); put(c + 3, 40); W[44] = hx; W[45] = hy_; W[46] = hz_; W[47] = hw; qcmul(W, 36, W, 40, W, 44); put(c + 4, 36);
    const g = FG + s * 3; qaxis(W, 36, 0, 0, -sd, k[g]); put(c + 5, 36); qaxis(W, 36, 0, 0, -sd, k[g + 1] * 1.25); put(c + 6, 36); qaxis(W, 36, S0 * 0.9, -sd * C0 * 0.9, -sd * 0.44, k[g + 2] * 1.35); { const w = ramp(0.8, 1.02, k[g]) * ramp(0.85, 1.1, k[g + 1]), F = FIST[s]; let l = 0; for (let j = 36; j < 40; j++) l += W[j] * W[j]; l = Math.sqrt(l); for (let j = 36; j < 40; j++) W[j] /= l; if (w > 0) { const d = W[36] * F[0] + W[37] * F[1] + W[38] * F[2] + W[39] * F[3] < 0 ? -1 : 1; l = 0; for (let j = 0; j < 4; j++) { W[36 + j] += (F[j] * d - W[36 + j]) * w; l += W[36 + j] * W[36 + j]; } l = Math.sqrt(l); for (let j = 36; j < 40; j++) W[j] /= l; } } put(c + 7, 36);
  }
}
export const newPoseBuffers = () => { const q = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) q[i * 4 + 3] = 1; return { q, t: new Float32Array(NB * 3) }; };
