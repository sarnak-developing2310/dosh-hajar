// Things people wear or carry on the body: watch, cloth side bag, glasses, garlands, lanyards. Built in the rest pose of a body.
import { Cage, MAT, pal, V, curve, lerp, smooth, clamp, mixW, spline } from './kit.js';
import { BODIES } from '../rig.js';
import { trunk, trunkW, armFrame, armAt, armRing, armW, armRadius, RN } from './body.js';
import { FL } from './folds.js';
import { strap, hipSide } from './drape.js';

// Steel wristwatch on the arm of side s
export function watch(c, body, s, o = {}) {
  const b = BODIES[body], A = armFrame(b, s), a = b.ua + b.fa - 0.036 * b.hand, W = armW(b, s)(a - 0.004), m = [MAT.METAL, pal(o.strap || 'steel'), 1, 0], r0 = armRadius(b, a), ru = r0 * 0.83 + 0.0012, rf = r0 * 1.1 + 0.0012; const R = (da, d) => c.ring(armRing(A, a + da, ru + d, rf + d), W, { l: 0.5 }); const h = 0.0075 * b.hand; const q = [R(-h, 0), R(-h, 0.0024), R(h, 0.0024), R(h, 0)]; for (let i = 0; i < 3; i++) c.bridge(q[i], q[i + 1], i / 3, (i + 1) / 3, { mat: m });
  const D = (r, u) => c.ring(Array.from({ length: 8 }, (_, i) => { const t = ((s > 0 ? i : -i) / 8) * Math.PI * 2; return armAt(A, a + Math.sin(t) * r, u, Math.cos(t) * r); }), W, { l: 0.6 }); const u = ru + 0.002, k = 0.0155 * b.hand; const d0 = D(k, u - 0.003), d1 = D(k * 1.02, u + 0.0035), d2 = D(k * 0.8, u + 0.005); const f = s > 0 ? {} : {}; c.bridge(d1, d0, 0, 1, { mat: m, ...f }); c.bridge(d2, d1, 0, 1, { mat: m }); c.cap(d2, { flip: true, mat: [MAT.PLAIN, pal('cream'), 1, 0] });
}
// Point on the clothed trunk at height y with a given x, on the front (f = 1) or back (f = -1)
export function onTrunk(T, y, x, f, e) { let lo = 0, hi = Math.PI / 2; const s = x < 0 ? -1 : 1, ax = Math.abs(x); const mx = Math.abs(T(y, Math.PI / 2, e)[0]); if (ax >= mx) return T(y, (Math.PI / 2) * s, e); for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (Math.abs(T(y, m, e)[0]) < ax) lo = m; else hi = m; } const a = f > 0 ? lo : Math.PI - lo; return T(y, a * s, e); }

// Cloth side bag. The strap runs over the shoulder on side -s and the bag hangs at the hip on side s. x: the person being dressed (see parts.js)
export function jhola(x, s = -1, o = {}) {
  const { k } = x, hy = (o.y ?? 0.905) * k, hx = s * (hipSide(x.s, hy, s, 0.17 * k) + 0.014 * k); strap(x, s, { hx, hy, mat: [MAT.CLOTHD, FL.NONE, 1, 0], ...o }); x.cage((c) => pouch(c, k, s, hx, hy, o));
}
function pouch(c, k, s, hx, hy, o) {
  const mb = [MAT.CLOTHD, FL.SOFT, 1, 0]; void o;
  // the bag: a soft square with a mouth, sagging at the bottom
  const L = 0.15 * k, H = 0.27 * k, D = 0.036 * k, cx = hx + s * 0.012 * k, row = (y, l, d, dz = 0, ao = 1) => c.ring([[s * d, l * 0.55], [s * d * 0.8, l], [0, l * 1.06], [-s * d * 0.7, l], [-s * d * 0.8, 0], [-s * d * 0.7, -l], [0, -l * 1.06], [s * d * 0.8, -l], [s * d, -l * 0.55], [s * d * 1.18, 0]].map(([x, z]) => [cx + x, y - (y > hy - 0.05 * k ? 0.022 * k * (1 - (z / L) ** 2) : 0) + (y < hy - 0.2 * k ? 0.012 * k * (z / L) ** 2 : 0), z + dz - 0.005 * k]), { bag: 1 }, { ao }); const top0 = hy + 0.012 * k; const rs = [row(top0 - H, L * 0.86, D * 0.7), row(top0 - H * 0.92, L * 0.98, D * 1.25), row(top0 - H * 0.6, L * 1.0, D * 1.45), row(top0 - H * 0.25, L * 0.97, D * 1.0), row(top0, L * 0.94, D * 0.55), row(top0 - 0.004, L * 0.9, D * 0.3, 0, 0.5), row(top0 - 0.03 * k, L * 0.88, D * 0.25, 0, 0.3)]; const f = s < 0; const br = (a, d, v0, v1) => (f ? c.bridge(a, d, v0, v1, { mat: mb, u: (i) => (i / 10) * 0.66 }) : c.bridge(d, a, v1, v0, { mat: mb, u: (i) => (i / 10) * 0.66 })); for (let i = 0; i < rs.length - 1; i++) br(rs[i], rs[i + 1], 0.3 + i * 0.055, 0.3 + (i + 1) * 0.055); c.cap(rs[0], { flip: f, mat: mb });
}
