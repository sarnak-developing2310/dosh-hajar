// The line between the stations: viaduct, line on the ground, ramp down into the earth, tunnel. One piece of about 200 m per cell, built in the
// city worker from the timetable's own tracks. o: { id, x, z, line, kind: 'E'|'G'|'R'|'U', a: [[x,y,z]..], b: same places on the other track or null, k0 }
import { Cell, M, face, STEEL, DARK, CONC, TUBE } from './kit.js';
const HEX = { blue: 0x1f56b8, green: 0x16834a, purple: 0x7d2f95, orange: 0xe0702a, yellow: 0xe5b81c };
const BEAM = [M.CONCRETE, 0xe3dccd], RAIL = [M.BRUSHED, 0xb9a99a], SLEEP = [M.CONCRETE, 0xc4bdb0], STONE = [M.BALLAST, 0xb9b0a4], WALL = [M.CONCRETE, 0xb7b3a8], LINER = [M.CONCRETE, 0xa8acab];
// a path with its left hand: points, half width at each
export function pathOf(P, hw) { return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return { x: p[0], y: p[1], z: p[2], lx: dz / l, lz: -dx / l, hw: typeof hw === 'number' ? hw : hw[i] }; }); }
// prof: [side, du, v, absolute?] listed so that the outside is on the right hand going from point to point (inside for tunnels: list it the other way)
export function sweep(c, W, prof, mat, o = {}) {
  c.use(mat); const n = prof.length, end = o.open ? n - 1 : n, at = (w, q) => { const u = q[0] * w.hw + q[1]; return [w.x + w.lx * u, q[3] ? q[2] : w.y + q[2], w.z + w.lz * u]; };
  for (let k = 0; k < end; k++) { const p = prof[k], q = prof[(k + 1) % n]; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], A = at(a, p), B = at(a, q), C = at(b, q), D = at(b, p), du = q[0] * a.hw + q[1] - p[0] * a.hw - p[1], dv = B[1] - A[1], nu = dv, nv = -du; if (Math.abs(du) + Math.abs(dv) < 1e-4) continue; face(c, [A, B, C, D], [a.lx * nu, nv, a.lz * nu], o.ao); } }
}
const box = (u, v, w, h) => [[0, u + w / 2, v], [0, u + w / 2, v + h], [0, u - w / 2, v + h], [0, u - w / 2, v]];
function rails(c, T, g, light) { for (const s of [-1, 1]) sweep(c, T, box(s * (g / 2 + 0.035), -0.16, 0.07, 0.16), RAIL, { open: true }); void light; }
export function buildWay(o) {
  const c = new Cell({ id: o.id, x: o.x, y: 0, z: o.z, yaw: 0, range: o.kind === 'U' ? 230 : o.kind === 'R' ? 420 : 1500 }), A = pathOf(o.a, 0), B = o.b && pathOf(o.b, 0), col = HEX[o.line], gauge = o.line === 'blue' ? 1.676 : 1.435; let y0 = 1e9; for (const p of o.a) y0 = Math.min(y0, p[1]);
  // both tracks on one bed, or a bed for each
  const n = o.a.length, sep = B ? o.a.map((p, i) => Math.hypot(p[0] - o.b[i][0], p[2] - o.b[i][2])) : null, max = sep ? Math.max(...sep) : 0, one = B && max < (o.kind === 'U' && o.line !== 'blue' ? 5.4 : 8.4);
  const beds = one ? [pathOf(o.a.map((p, i) => [(p[0] + o.b[i][0]) / 2, (p[1] + o.b[i][1]) / 2, (p[2] + o.b[i][2]) / 2]), sep.map((d) => d / 2))] : B ? [A, B] : [A]; const T = B ? [A, B] : [A];
  c.soft(() => {
    for (const t of T) rails(c, t, gauge);
    if (o.kind === 'E') {
      for (const W of beds) {
        sweep(c, W, [[1, 2.35, 1.15], [1, 2.35, -0.5], [1, 0.9, -1.0], [1, 0.35, -1.95], [-1, -0.35, -1.95], [-1, -0.9, -1.0], [-1, -2.35, -0.5], [-1, -2.35, 1.15], [-1, -2.17, 1.15], [-1, -2.17, -0.34], [1, 2.17, -0.34], [1, 2.17, 1.15]].reverse(), BEAM);
        for (const s of [-1, 1]) sweep(c, W, [[s, s * 2.36, 0.86], [s, s * 2.36, 0.62]].sort((p, q) => (s > 0 ? q[2] - p[2] : p[2] - q[2])).reverse(), [M.PAINT, col], { open: true });
        for (const s of [-1, 1]) sweep(c, W, [[s, s * 1.9 + 0.12, -0.33], [s, s * 1.9 + 0.12, 0.12], [s, s * 1.9 - 0.12, 0.12], [s, s * 1.9 - 0.12, -0.33]], DARK, { open: true }); // cable trough
      }
      for (const t of T) for (const s of [-1, 1]) sweep(c, t, box(s * (gauge / 2 + 0.035), -0.35, 0.62, 0.19), SLEEP, { open: true });
    } else if (o.kind === 'G') {
      for (const W of beds) sweep(c, W, [[1, 3.1, 0.02, 1], [1, 2.2, -0.16], [-1, -2.2, -0.16], [-1, -3.1, 0.02, 1]], STONE, { open: true });
      for (const t of T) sleepers(c, t);
    } else if (o.kind === 'R') {
      for (const W of beds) { sweep(c, W, [[1, 2.3, 1.1, 1], [1, 2.3, -0.36], [-1, -2.3, -0.36], [-1, -2.3, 1.1, 1], [-1, -2.62, 1.1, 1], [-1, -2.62, 0, 1]], WALL, { open: true }); sweep(c, W, [[1, 2.62, 0, 1], [1, 2.62, 1.1, 1], [1, 2.3, 1.1, 1]], WALL, { open: true }); }
      for (const t of T) for (const s of [-1, 1]) sweep(c, t, box(s * (gauge / 2 + 0.035), -0.35, 0.62, 0.19), SLEEP, { open: true });
    } else {
      for (const W of beds) {
        const round = !one; if (round) sweep(c, W, [[1, 1.5, -0.36], [1, 2.3, 0.7], [1, 2.55, 1.9], [1, 2.2, 3.2], [1, 1.25, 4.15], [-1, -1.25, 4.15], [-1, -2.2, 3.2], [-1, -2.55, 1.9], [-1, -2.3, 0.7], [-1, -1.5, -0.36]].reverse(), LINER);
        else sweep(c, W, [[1, 2.25, -0.36], [1, 2.25, 4.3], [-1, -2.25, 4.3], [-1, -2.25, -0.36]].reverse(), LINER);
        for (const s of [-1, 1]) for (const v of [1.1, 1.3, 1.5]) sweep(c, W, [[s, s * 2.2 - s * 0.02, v], [s, s * 2.14 - s * 0.02, v + 0.03], [s, s * 2.2 - s * 0.02, v + 0.06]].sort((p, q) => (s > 0 ? p[2] - q[2] : q[2] - p[2])).reverse(), DARK, { open: true });
        let run = 0, next = 6; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); while (next < run + L) { const f = (next - run) / L, yaw = Math.atan2(b.x - a.x, b.z - a.z), hw = a.hw + (b.hw - a.hw) * f; for (const s of one ? [-1, 1] : [1]) { const u = s * (hw + (round ? 2.3 : 2.2)); c.push().move(a.x + (b.x - a.x) * f + a.lx * u, a.y + (b.y - a.y) * f + 3.05, a.z + (b.z - a.z) * f + a.lz * u).rotY(yaw); c.use(TUBE); c.box(0, 0, 0, 0.06, 0.07, 1.2); c.pop(); }
          if (Math.round((next - 6) / 12) % 2 === 0) c.lamp(a.x + (b.x - a.x) * f, a.y + 3.4, a.z + (b.z - a.z) * f, 13, [1.5, 1.7, 1.9]); next += 12; } run += L; }
        if (one && max > 3.7) { run = 0; next = 2; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); while (next < run + L) { const f = (next - run) / L; c.use(CONC); c.push().move(a.x + (b.x - a.x) * f, a.y - 0.36, a.z + (b.z - a.z) * f).rotY(Math.atan2(b.x - a.x, b.z - a.z)); c.box(0, 0, 0, 0.32, 4.66, 0.5); c.pop(); next += 5; } run += L; } }
      }
      for (const t of T) for (const s of [-1, 1]) sweep(c, t, box(s * (gauge / 2 + 0.035), -0.35, 0.62, 0.19), SLEEP, { open: true });
    }
  });
  if (o.kind === 'E') for (const W of beds) { // piers, one every twenty-eight metres of the whole line, so that pieces fit together
    let run = o.k0 || 0, next = Math.ceil((run + 1) / 28) * 28; for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); while (next < run + L) { const f = (next - run) / L, y = a.y + (b.y - a.y) * f - 1.95, hw = a.hw + 0.5; next += 28; if (y < 1.4) continue; c.push().move(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f).rotY(Math.atan2(b.x - a.x, b.z - a.z)); c.use(BEAM); const r = 0.92, h = Math.max(0.4, y - 1.5); c.cyl(0, 0, 0, r, r, h, 14, { cap: false }); c.soft(() => { c.use(BEAM); const w = hw + 0.35; for (const e of [-1, 1]) face(c, [[-r, h, e * r], [r, h, e * r], [w, y, e * 1.0], [-w, y, e * 1.0]], [0, -0.2, e]); for (const e of [-1, 1]) face(c, [[e * r, h, -r], [e * r, h, r], [e * w, y, 1.0], [e * w, y, -1.0]], [e, -0.6, 0]); c.box(0, y - 0.02, 0, w * 2, 0.02, 2); c.use([M.PAINT, 0xf2c21f]); c.cyl(0, 0.15, 0, r + 0.02, r + 0.02, 0.22, 14, { cap: false }); c.use(DARK); c.cyl(0, 0.37, 0, r + 0.02, r + 0.02, 0.22, 14, { cap: false }); }); c.pop(); } run += L; }
  }
  if (o.kind === 'R') { for (const W of beds) for (let i = 0; i < W.length - 1; i++) { const a = W[i], b = W[i + 1]; for (const s of [-1, 1]) c.ghostly((g) => { const p = (w) => [w.x + w.lx * s * (w.hw + 2.62), w.z + w.lz * s * (w.hw + 2.62)], [x, z] = p(a), [X, Z] = p(b); g.poly([[x, 0, z], [X, 0, Z], [X, 1.1, Z], [x, 1.1, z]]); }); }
    // the street is missing above the ramp
    for (const W of beds) { let i = 0; while (i < W.length - 1) { let j = i + 1, L = 0; while (j < W.length - 1 && L < 24) { L = Math.hypot(W[j].x - W[i].x, W[j].z - W[i].z); j++; } const a = W[i], b = W[j]; L = Math.hypot(b.x - a.x, b.z - a.z); if (Math.min(a.y, b.y) < -0.5) c.hole({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hx: Math.max(a.hw, b.hw) + 2.32, hz: L / 2 + 0.05, yaw: Math.atan2(b.x - a.x, b.z - a.z) }); i = j; } }
    for (const [W, k] of beds.flatMap((q) => [[q, 0], [q, q.length - 1]])) if (W[k].y < -4.3) { const w = W[k], u = k ? 1 : -1, hw = w.hw + 2.62, fx = w.lz * -1, P = (v, y) => [w.x + w.lx * v, y, w.z + w.lz * v]; void fx; for (const n1 of [1, -1]) face(c, [P(-hw, w.y + 4.2), P(hw, w.y + 4.2), P(hw, 1.1), P(-hw, 1.1)], [-w.lz * u * n1, 0, w.lx * u * n1]); } }
  return c.data();
}
function sleepers(c, t) { c.use(SLEEP); let run = 0, next = 0.3; for (let i = 0; i < t.length - 1; i++) { const a = t[i], b = t[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z); while (next < run + L) { const f = (next - run) / L; c.push().move(a.x + (b.x - a.x) * f, a.y - 0.24, a.z + (b.z - a.z) * f).rotY(Math.atan2(b.x - a.x, b.z - a.z)); c.box(0, 0, 0, 2.6, 0.09, 0.24, { skip: 'b' }); c.pop(); next += 1.3; } run += L; } }
