// Kolkata's vehicles as clean painted shapes. +z = front, +x = left (kerb side), y = 0 on the road.
// tint A = body paint or shirt.
import { Mesh } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { loft, wheel, CHROME, PAINT, lights, GLASS, taxiSign, hatch as hatchBody, suv as suvBody, auto as autoBody, truck } from './base.js';

const SKIN = 0x9a6242, HAIR = 0x17131a;
const flat = (m, c, o) => m.mat(M.PAINT, c, { r: 1, ...o });
// window: dark cool pane with one light slanting streak, the way glass is painted in animation
export function pane(m, side, x, y0, y1, z0, z1, night = 0.1) {
  const w = z1 - z0, h = y1 - y0, e = 0.006 * side; m.mat(M.PAINT, 0x34495c, { r: 0.35 }); quadX(m, side, x, y0, y1, z0, z1);
  if (night) { m.mat(M.PAINT, 0xffd79a, { r: 1, e: night, night: 1 }); quadX(m, side, x + e * 0.5, y0 + h * 0.42, y1 - 0.02, z0 + 0.03, z1 - 0.03, 0x4a5f70); }
  m.mat(M.PAINT, 0x9fc0cf, { r: 0.4 }); const s = Math.min(w * 0.22, 0.2); strip(m, side, x + e, y0 + 0.03, y1 - 0.03, z0 + w * 0.24, s, h * 0.35);
}
function quadX(m, side, x, y0, y1, z0, z1, c) { if (c) m.col = [(c >> 16) & 255, (c >> 8) & 255, c & 255, 255]; const q = [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]]; m.poly(side > 0 ? q : q.reverse()); }
function strip(m, side, x, y0, y1, z, w, lean) { const q = [[x, y0, z + w], [x, y0, z], [x, y1, z + lean], [x, y1, z + w + lean]]; m.poly(side > 0 ? q : q.reverse()); }
function quadZ(m, dir, z, x0, x1, y0, y1, z1 = z) { const q = [[x0, y0, z], [x1, y0, z], [x1, y1, z1], [x0, y1, z1]]; m.poly(dir > 0 ? q : q.reverse()); }

// a person made of a few soft tubes. J: { hip, chest, head, hands:[l,r], feet:[l,r], knees:[l,r], elbows? }
export function person(m, J, o = {}) {
  const T = (pts, r, seg = 6) => m.tube(pts, r, seg), mid = (a, b, d) => [(a[0] + b[0]) / 2 + d[0], (a[1] + b[1]) / 2 + d[1], (a[2] + b[2]) / 2 + d[2]];
  for (const i of [0, 1]) { const s = i ? -1 : 1, h = [J.hip[0] + s * 0.09, J.hip[1], J.hip[2]], k = J.knees[i], f = J.feet[i];
    if (o.lungi) { m.mat(M.FABRIC, o.lungi); T([h, mid(h, k, [0, 0, 0]), k], [0.1, 0.105, 0.1]); flat(m, SKIN); T([k, f], [0.05, 0.035]); } else { m.mat(M.FABRIC, o.pant || 0x4a5468); T([h, k, f], [0.092, 0.07, 0.052]); }
    m.mat(M.RUBBER, 0x5a4334); m.box(f[0], f[1] - 0.06, f[2] + 0.05, 0.09, 0.07, 0.24); }
  const c = J.chest; m.mat(M.FABRIC, 0xffffff, { tint: 'A' }); m.push(); T([[J.hip[0], J.hip[1] - 0.06, J.hip[2]], mid(J.hip, c, [0, 0, 0]), c, [c[0], c[1] + 0.12, c[2]], [c[0], c[1] + 0.17, c[2]]], [0.145, 0.15, 0.185, 0.13, 0.05], 9); m.pop();
  for (const i of [0, 1]) { const s = i ? -1 : 1, sh = [c[0] + s * 0.18, c[1] + 0.07, c[2]], h = J.hands[i], e = J.elbows ? J.elbows[i] : mid(sh, h, [s * 0.07, -0.09, -0.02]); m.mat(M.FABRIC, 0xffffff, { tint: 'A' }); T([sh, mid(sh, e, [0, 0, 0]), e], [0.062, 0.056, 0.052]); m.sphere(...e, 0.053, 6, 4); flat(m, SKIN); T([e, h], [0.04, 0.034]); m.sphere(...h, 0.045, 6, 4); }
  const d = J.head; flat(m, SKIN); T([[c[0], c[1] + 0.12, c[2]], [d[0], d[1] - 0.06, d[2]]], 0.05); m.push().move(...d); m.scale(0.88, 1.08, 0.98); m.sphere(0, 0, 0, 0.112, 12, 9); if (!o.blank) { m.sphere(0, -0.018, 0.112, 0.017, 6, 5); for (const s of [-1, 1]) m.sphere(s * 0.111, -0.005, -0.005, 0.02, 6, 4); flat(m, 0x2a1c18); for (const s of [-1, 1]) { m.sphere(s * 0.04, 0.012, 0.098, 0.0125, 6, 5); m.beam([s * 0.022, 0.041, 0.106], [s * 0.062, 0.044, 0.092], 0.009, 0.007); } if (o.must !== 0) m.beam([-0.03, -0.044, 0.103], [0.03, -0.044, 0.103], 0.013, 0.012); flat(m, 0x8a4038); m.beam([-0.024, -0.063, 0.096], [0.024, -0.063, 0.096], 0.008, 0.008); }
  if (o.helmet) { flat(m, o.helmet, { r: 0.5 }); m.sphere(0, 0.03, -0.012, 0.142, 12, 8); m.mat(M.PAINT, 0x23303e, { r: 0.3 }); m.box(0, 0.0, 0.128, 0.17, 0.09, 0.03, { c: true }); } else { flat(m, HAIR, { r: 1.9 }); m.push().move(0, 0.035, -0.022); m.sphere(0, 0, 0, 0.12, 10, 7); m.pop(); if (o.gamcha) { m.mat(M.FABRIC, 0xc8452f); m.torus(0, 0.05, 0, 0.115, 0.028, 10, 5); } }
  m.pop();
}
const spoked = (m, x, z, r, w = 0.045) => { m.push().move(x, r, z).rotZ(Math.PI / 2); m.mat(M.RUBBER, 0x2a2a2e); m.torus(0, 0, 0, r - w / 2, w / 2, 18, 5); m.mat(M.BRUSHED, 0xd8d8d8, { r: 0.8 }); m.cyl(0, -0.05, 0, 0.035, 0.035, 0.1, 6); for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 4, c = Math.cos(a) * (r - w), s = Math.sin(a) * (r - w); m.beam([-c, 0, -s], [c, 0, s], 0.008); } m.pop(); };

// ---- cars and taxis
export { taxiSign, truck };
// small and tall modern cars: the plain body gets a face (slanted lamps, grille, number plate) and light on its windows
const face = (m, z, y, w, gy, side, zs, y0, y1) => { for (const e of [-1, 1]) { flat(m, 0x20262e); m.push().move(e * w, y, z).rotY(e * 0.5); m.box(0, 0, 0, 0.36, 0.15, 0.1, { c: true }); m.mat(M.PAINT, 0xfff4dc, { r: 0.4, e: 0.6, night: 1 }); m.box(0, 0, 0.035, 0.28, 0.09, 0.06, { c: true }); m.pop(); m.mat(M.PAINT, 0x9fc0cf, { r: 0.4 }); for (const q of zs) strip(m, e, e * side, y0, y1, q, 0.13, 0.17); } flat(m, 0x20262e); m.box(0, gy, z + 0.09, w * 1.25, 0.13, 0.05, { c: true }); flat(m, 0xf4f3ec); m.box(0, gy - 0.02, z + 0.122, 0.4, 0.09, 0.01, { c: true }); return m; };
export const hatch = () => face(hatchBody(), 1.79, 0.64, 0.52, 0.47, 0.705, [-0.95, -0.05], 1.02, 1.36);
export const suv = () => face(suvBody(), 2.05, 0.8, 0.62, 0.62, 0.785, [-1.2, -0.15], 1.18, 1.56);
// The Ambassador: high rounded bonnet between separate wings, round lamps at their tips, upright cabin, sloping boot
export function sedan() {
  const m = new Mesh(); PAINT(m); loft(m, [[-2.12, 0.5, 0.5, 0.76, 3], [-2.0, 0.69, 0.42, 0.88, 3.4], [-1.6, 0.79, 0.36, 0.98, 4.4], [-0.9, 0.82, 0.33, 1.02, 5], [0.9, 0.82, 0.33, 1.02, 5], [1.5, 0.78, 0.36, 0.94, 4], [1.95, 0.7, 0.42, 0.8, 3.4], [2.08, 0.62, 0.48, 0.72, 3]], 22);
  loft(m, [[0.7, 0.56, 0.8, 1.05, 3], [1.3, 0.46, 0.75, 1.08, 2.8], [1.85, 0.34, 0.66, 1.0, 2.6], [2.1, 0.26, 0.56, 0.88, 2.6]], 16);
  for (const e of [-1, 1]) { m.push().move(e * 0.63, 0, 0); loft(m, [[0.75, 0.14, 0.6, 0.98, 3], [1.35, 0.2, 0.46, 1.01, 3], [1.9, 0.18, 0.5, 0.96, 2.6], [2.12, 0.13, 0.64, 0.92, 2.2]], 14); loft(m, [[-2.02, 0.1, 0.5, 0.82, 2.6], [-1.6, 0.19, 0.42, 0.95, 3], [-1.0, 0.19, 0.42, 0.96, 3], [-0.7, 0.12, 0.45, 0.92, 3]], 12); m.pop(); }
  GLASS(m); loft(m, [[-1.46, 0.5, 0.95, 1.04, 5], [-1.1, 0.62, 0.95, 1.4, 5], [-0.62, 0.655, 0.95, 1.535, 5], [0.12, 0.655, 0.95, 1.535, 5], [0.55, 0.62, 0.95, 1.36, 5], [0.92, 0.54, 0.95, 1.03, 5]], 18);
  PAINT(m); loft(m, [[-1.16, 0.55, 1.38, 1.44, 3], [-0.95, 0.63, 1.43, 1.545, 3], [-0.55, 0.665, 1.45, 1.592, 3], [0.05, 0.665, 1.45, 1.592, 3], [0.36, 0.62, 1.44, 1.545, 3], [0.5, 0.55, 1.41, 1.45, 3]], 18);
  for (const e of [-1, 1]) for (const [z0, y0, z1, y1, x0, x1] of [[0.86, 1.0, 0.44, 1.45, 0.555, 0.63], [-0.22, 1.0, -0.22, 1.5, 0.655, 0.645], [-1.38, 1.0, -1.06, 1.43, 0.525, 0.615]]) m.beam([e * x0, y0, z0], [e * x1, y1, z1], 0.045, 0.075);
  m.mat(M.PAINT, 0x9fc0cf, { r: 0.4 }); for (const e of [-1, 1]) for (const z of [-0.75, 0.1]) strip(m, e, e * 0.668, 1.06, 1.42, z, 0.12, 0.16);
  m.mat(M.PAINT, 0x1b5e9c, { r: 0.8 }); for (const e of [-1, 1]) m.box(e * 0.825, 0.86, -0.1, 0.02, 0.095, 2.3, { c: true }); flat(m, 0x3a2a14); for (const e of [-1, 1]) for (const z of [0.62, -0.24, -1.0]) m.box(e * 0.824, 0.68, z, 0.012, 0.6, 0.014, { c: true });
  CHROME(m); for (const z of [2.22, -2.17]) m.tube([[-0.8, 0.46, z * 0.93], [-0.5, 0.46, z], [0.5, 0.46, z], [0.8, 0.46, z * 0.93]], 0.05, 6); for (const e of [-1, 1]) { m.box(e * 0.83, 0.93, 0.36, 0.025, 0.03, 0.12, { c: true }); m.box(e * 0.83, 0.93, -0.5, 0.025, 0.03, 0.12, { c: true }); m.push().move(e * 0.63, 0.79, 2.1).rotX(Math.PI / 2); m.cyl(0, -0.04, 0, 0.13, 0.13, 0.07, 16); m.pop(); }
  m.mat(M.PAINT, 0x23262c, { r: 1 }); m.box(0, 0.68, 2.09, 0.5, 0.3, 0.06, { c: true }); CHROME(m); for (let k = 0; k < 7; k++) m.box(-0.225 + k * 0.075, 0.68, 2.125, 0.022, 0.3, 0.02, { c: true }); m.box(0, 0.84, 2.12, 0.56, 0.03, 0.04, { c: true }); flat(m, 0xf4c818); for (const z of [2.27, -2.23]) m.box(0, 0.47, z, 0.44, 0.11, 0.015, { c: true });
  lights(m, 0.63, 0.79, 2.14, -2.07, 0.105); for (const e of [-1, 1]) for (const z of [1.3, -1.32]) { m.mat(M.PAINT, 0x14171d, { r: 1.4 }); m.push().move(e * 0.775, 0.34, z).scale(0.05, 1, 1); m.sphere(0, 0, 0, 0.38, 20, 10); m.pop(); wheel(m, e * 0.745, z, 0.31, 0.19); } return m;
}
export function cabBand() { // what turns a small yellow or white car into a metered taxi
  const m = new Mesh(); m.mat(M.PAINT, 0x145f9c, { r: 0.7 }); for (const s of [-1, 1]) m.box(s * 0.826, 0.70, 0, 0.016, 0.1, 3.0, { c: true }); m.add(taxiSign()); return m;
}
export function taxiMarks() { // Ambassador: badge ring on the rear doors, roof carrier, garland of marigolds behind the windscreen
  const m = new Mesh(); for (const s of [-1, 1]) { m.push().move(s * 0.832, 0.72, -0.62).rotZ(-s * Math.PI / 2); flat(m, 0xfbf6e6); m.cyl(0, 0, 0, 0.12, 0.12, 0.006, 16); flat(m, 0x1b5e9c); m.torus(0, 0.006, 0, 0.115, 0.012, 16, 4); m.pop(); }
  m.mat(M.FABRIC, 0xf59a1b); for (let k = 0; k < 9; k++) { const u = k / 8 * 2 - 1; m.sphere(u * 0.32, 0.6 + u * u * 0.24, 2.17, 0.036, 6, 4); } m.add(taxiSign()); return m;
}
// ---- auto-rickshaw: body from the old model, with a real driver, white side stripe and a fringe on the hood
export function auto(empty) { // empty: without its driver, for the one who drives it himself
  const m = new Mesh(); m.add(autoBody()); flat(m, 0xf4f1e2); for (const s of [-1, 1]) m.box(s * 0.645, 0.62, -0.68, 0.012, 0.07, 0.86, { c: true });
  m.mat(M.FABRIC, 0x20232a); m.box(0, 1.60, -0.25, 1.33, 0.035, 1.75, { c: true });
  if (empty) return m;
  person(m, { hip: [0, 0.78, 0.12], chest: [0, 1.12, 0.14], head: [0, 1.42, 0.2], hands: [[0.24, 0.98, 0.62], [-0.24, 0.98, 0.62]], knees: [[0.16, 0.74, 0.5], [-0.16, 0.74, 0.5]], feet: [[0.15, 0.42, 0.62], [-0.15, 0.42, 0.62]] }); m.mat(M.STEEL, 0x404048); m.beam([-0.28, 0.98, 0.64], [0.28, 0.98, 0.64], 0.035); return m;
}
// ---- buses. L length, one or two doors on the left, a broad band for the painted route names
function busShell(o) {
  const m = new Mesh(), { L, W, H, low, band, up, roof, grille, doors } = o, h = L / 2, y0 = 0.46, yb = 1.02, yt = 1.44, yw = 2.36;
  PAINT(m, low, ''); m.mat(M.PAINT, low, { r: 0.8 }); loft(m, [[-h, W * 0.96, y0 + 0.06, yb + 0.5, 12], [-h + 0.12, W, y0, yb + 0.5, 14], [h - 0.2, W, y0, yb + 0.5, 14], [h, W * 0.95, y0 + 0.08, yb + 0.5, 11]], 24);
  m.mat(M.PAINT, 0x2a3844, { r: 0.6 }); m.box(0, yt, 0, W * 2 - 0.1, yw - yt, L - 0.12);
  m.mat(M.PAINT, up, { r: 0.8 }); loft(m, [[-h, W * 0.95, yw - 0.03, H - 0.12, 9], [-h + 0.15, W, yw - 0.03, H - 0.05, 8], [h - 0.35, W, yw - 0.03, H - 0.05, 8], [h - 0.02, W * 0.94, yw + 0.02, H - 0.12, 8]], 24);
  m.mat(M.PAINT, roof, { r: 1 }); loft(m, [[-h + 0.2, W * 0.86, H - 0.12, H, 6], [h - 0.5, W * 0.86, H - 0.12, H, 6]], 18); m.mat(M.STEEL, 0x9aa6ad); for (const s of [-1, 1]) m.beam([s * W * 0.7, H + 0.1, -h + 0.7], [s * W * 0.7, H + 0.1, h - 1.6], 0.03); for (let z = -h + 0.8; z < h - 1.5; z += 1.1) m.beam([-W * 0.7, H + 0.1, z], [W * 0.7, H + 0.1, z], 0.025);
  for (const s of [-1, 1]) {
    m.mat(M.PAINT, band, { r: 0.8 }); m.box(s * (W + 0.004), (yb + yt) / 2, 0, 0.02, yt - yb, L - 0.16, { c: true }); flat(m, 0xb02c28); m.box(s * (W + 0.01), yb + 0.01, 0, 0.02, 0.03, L - 0.16, { c: true }); m.box(s * (W + 0.01), yt - 0.01, 0, 0.02, 0.03, L - 0.16, { c: true });
    const n = Math.round((L - 1.0) / 0.92), p = (L - 0.9) / n; for (let i = 0; i < n; i++) { const z0 = -h + 0.4 + i * p, zc = z0 + p / 2; if (s > 0 && doors.some((d) => Math.abs(d - zc) < p * 0.62)) continue; pane(m, s, s * (W - 0.02), yt + 0.05, yw - 0.06, z0 + 0.06, z0 + p - 0.06, 0.13);
      if (!o.empty && (i * 7 + (s > 0 ? 3 : 1)) % 5 < 3) { // somebody at the window: neck, head, hair, shoulders
        const k = i * 3 + (s > 0 ? 1 : 0), x = s * (W - 0.075), y = yt + 0.37 + (k % 3) * 0.015, zh = zc - 0.1; flat(m, [0x9a6242, 0x84502f, 0xb07a52][i % 3]); m.push().move(x, y, zh).scale(0.9, 1.12, 1); m.sphere(0, 0, 0, 0.098, 10, 8); m.sphere(0, -0.012, 0.098, 0.016, 5, 4); m.pop(); m.cyl(x, y - 0.18, zh, 0.045, 0.042, 0.1, 8); flat(m, k % 5 === 2 ? 0xa8a4a0 : HAIR, { r: 1.9 }); m.push().move(x, y + 0.034, zh - 0.022).scale(0.95, 1.06, 1); m.sphere(0, 0, 0, 0.104, 10, 7); m.pop(); if (k % 3 === 1) { m.sphere(x, y - 0.03, zh - 0.1, 0.055, 8, 6); }
        m.mat(M.FABRIC, [0xb8423a, 0x3f7f8c, 0xd9a23c, 0x7a5a96, 0xe9e2d0][k % 5]); m.bbox(x, yt + 0.0, zh - 0.01, 0.13, 0.215, 0.36, 0.05); }
      m.mat(M.PAINT, up, { r: 0.8 }); m.box(s * (W - 0.004), yt, z0, 0.03, yw - yt, 0.1); m.mat(M.STEEL, 0xb7c0c4); for (const y of [0.2, 0.34]) m.box(s * (W + 0.012), yt + y, zc, 0.02, 0.018, p - 0.06, { c: true }); }
    m.mat(M.PAINT, low, { r: 0.7 }); for (let z = -h + 0.5; z < h - 0.3; z += 0.46) m.box(s * (W + 0.006), 0.78, z, 0.02, 0.34, 0.025, { c: true });
  }
  for (const z of doors) { m.mat(M.PAINT, 0x1c222a, { r: 1 }); m.box(W + 0.004, y0 + 0.04, z, 0.05, yw - y0 - 0.08, 0.86); m.mat(M.PAINT, 0x5a4a3c, { r: 1, e: 0.2, night: 1 }); m.box(W + 0.012, 1.55, z, 0.045, 0.72, 0.7); m.mat(M.STEEL, 0xaab2b6); m.box(W + 0.05, y0, z, 0.16, 0.05, 0.86); for (const e of [-0.4, 0.4]) m.beam([W + 0.06, 0.9, z + e], [W + 0.06, 2.1, z + e], 0.035); }
  // face: split windscreen under a painted visor, grille, round lamps, garland
  m.mat(M.PAINT, 0x34495c, { r: 0.3 }); quadZ(m, 1, h + 0.012, -W * 0.88, -0.03, 1.46, 2.34, h - 0.05); quadZ(m, 1, h + 0.012, 0.03, W * 0.88, 1.46, 2.34, h - 0.05); m.mat(M.PAINT, 0xa9c8d6, { r: 0.4 }); for (const x of [-0.75, 0.35]) { const q = [[x, 1.5, h + 0.02], [x + 0.16, 1.5, h + 0.02], [x + 0.44, 2.3, h - 0.035], [x + 0.28, 2.3, h - 0.035]]; m.poly(q); }
  m.mat(M.PAINT, band, { r: 0.8 }); m.box(0, 1.2, h + 0.0, W * 1.86, 0.4, 0.03, { c: true }); m.mat(M.GRILLE, 0xffffff); m.box(0, 0.78, h + 0.01, 1.1, 0.34, 0.04, { c: true }); flat(m, grille); for (const s of [-1, 1]) m.box(s * 0.62, 0.78, h + 0.02, 0.1, 0.4, 0.04, { c: true });
  CHROME(m); m.box(0, 0.44, h + 0.07, W * 1.9, 0.14, 0.12, { c: true }); m.box(0, 0.5, -h - 0.05, W * 1.8, 0.12, 0.1, { c: true }); lights(m, W * 0.78, 0.8, h + 0.02, -h - 0.02, 0.13);
  m.mat(M.FABRIC, 0xf59a1b); for (let k = 0; k < 17; k++) { const u = k / 8 - 1; m.sphere(u * 0.72, 1.12 + u * u * 0.3, h + 0.05, 0.05, 6, 4); } m.mat(M.FABRIC, 0xc22a2a); m.sphere(0, 1.05, h + 0.06, 0.07, 6, 4);
  m.mat(M.PAINT, 0x34495c, { r: 0.4 }); quadZ(m, -1, -h - 0.004, -W * 0.72, W * 0.72, 1.55, 2.25); m.mat(M.PAINT, band, { r: 0.8 }); m.box(0, 1.22, -h - 0.004, W * 1.8, 0.42, 0.03, { c: true });
  m.mat(M.STEEL, 0x3c4046); for (const s of [-1, 1]) m.beam([s * W, 2.05, h - 0.1], [s * (W + 0.22), 1.95, h + 0.18], 0.03), m.box(s * (W + 0.24), 1.68, h + 0.18, 0.16, 0.3, 0.04);
  for (const z of [h - 2.0, -h + 2.2]) for (const s of [-1, 1]) { m.mat(M.PAINT, 0x14171d, { r: 1.4 }); m.push().move(s * (W - 0.02), 0.5, z).scale(0.1, 1, 1); m.sphere(0, 0, 0, 0.56, 14, 8); m.pop(); wheel(m, s * (W - 0.1), z, 0.46, 0.28); }
  return m;
}
export const bus = (empty) => busShell({ empty, L: 9.8, W: 1.24, H: 3.06, low: 0x2a74a8, band: 0xf0ae45, up: 0x2f7cb0, roof: 0x7d9db4, grille: 0xf0ae45, doors: [3.55, -2.3] });
export const mini = (empty) => busShell({ empty, L: 7.2, W: 1.12, H: 2.72, low: 0xa3161a, band: 0xf6bb03, up: 0xa81a1c, roof: 0xb9402f, grille: 0xf6bb03, doors: [2.2] });
export const stateBus = (empty) => busShell({ empty, L: 10.6, W: 1.27, H: 3.12, low: 0x1e88c9, band: 0xf4f3ec, up: 0xf2f2ee, roof: 0xdfe5e6, grille: 0x1e88c9, doors: [3.9, -1.2] });

// ---- two wheels
const seated = (o) => ({ hip: [0, o.h, o.z], chest: [0, o.h + 0.4, o.z + (o.lean ?? 0.1)], head: [0, o.h + 0.73, o.z + (o.lean ?? 0.1) + 0.07], hands: [[0.29, o.bar, o.bz], [-0.29, o.bar, o.bz]], knees: [[0.17, o.h - 0.06, o.z + 0.42], [-0.17, o.h - 0.06, o.z + 0.42]], feet: [[0.15, o.f, o.z + 0.3], [-0.15, o.f, o.z + 0.3]] });
export function bike() {
  const m = new Mesh(); wheel(m, 0, 0.66, 0.31, 0.1); wheel(m, 0, -0.66, 0.31, 0.11); PAINT(m); loft(m, [[-0.16, 0.06, 0.72, 0.84, 3], [0.02, 0.14, 0.68, 0.96, 3], [0.26, 0.15, 0.7, 0.98, 3], [0.42, 0.06, 0.76, 0.92, 3]], 12); loft(m, [[-0.86, 0.05, 0.74, 0.84, 3], [-0.6, 0.11, 0.66, 0.82, 3], [-0.2, 0.1, 0.62, 0.8, 3]], 10);
  m.mat(M.RUBBER, 0x23232a); loft(m, [[-0.72, 0.08, 0.8, 0.88, 3], [-0.4, 0.13, 0.78, 0.87, 3], [-0.05, 0.11, 0.76, 0.84, 3]], 10); m.mat(M.STEEL, 0x565c64); m.box(0, 0.42, 0.02, 0.24, 0.32, 0.42, { c: true }); m.beam([0, 0.31, 0.66], [0, 0.98, 0.4], 0.055); m.beam([-0.33, 1.02, 0.34], [0.33, 1.02, 0.34], 0.035); CHROME(m); m.tube([[-0.16, 0.32, 0.1], [-0.17, 0.3, -0.5], [-0.17, 0.42, -0.85]], 0.04, 7); m.push().move(0, 0.9, 0.52).rotX(Math.PI / 2); m.cyl(0, -0.05, 0, 0.07, 0.1, 0.08, 10); m.mat(M.PAINT, 0xfff4dc, { e: 0.6, night: 1 }); m.cyl(0, 0.03, 0, 0.085, 0.085, 0.012, 10); m.pop(); m.mat(M.PAINT, 0xff1c0c, { e: 0.34, night: 1 }); m.box(0, 0.76, -0.88, 0.12, 0.07, 0.03);
  return m;
}
export function scooter() {
  const m = new Mesh(); wheel(m, 0, 0.6, 0.23, 0.1); wheel(m, 0, -0.6, 0.23, 0.1); PAINT(m); loft(m, [[-0.86, 0.09, 0.5, 0.74, 3], [-0.6, 0.19, 0.32, 0.8, 3], [-0.1, 0.18, 0.3, 0.74, 3], [0.02, 0.12, 0.3, 0.5, 3]], 12); m.box(0, 0.28, 0.2, 0.34, 0.07, 0.42); loft(m, [[0.36, 0.2, 0.3, 0.98, 4], [0.46, 0.19, 0.34, 1.0, 4], [0.56, 0.08, 0.5, 0.94, 3]], 12); m.mat(M.RUBBER, 0x2a2024); loft(m, [[-0.78, 0.12, 0.76, 0.84, 3], [-0.4, 0.16, 0.74, 0.84, 3], [0, 0.12, 0.7, 0.8, 3]], 10);
  m.mat(M.STEEL, 0x565c64); m.beam([-0.32, 1.02, 0.36], [0.32, 1.02, 0.36], 0.04); m.beam([0, 0.23, 0.6], [0, 0.6, 0.5], 0.06); m.mat(M.PAINT, 0xfff4dc, { e: 0.6, night: 1 }); m.box(0, 0.92, 0.56, 0.16, 0.1, 0.05, { c: true }); m.mat(M.PAINT, 0xff1c0c, { e: 0.34, night: 1 }); m.box(0, 0.6, -0.87, 0.16, 0.08, 0.03); return m;
}
export function rider(two) { // one or two people for motorbike and scooter
  const m = new Mesh(); person(m, seated({ h: 0.86, z: -0.14, bar: 1.05, bz: 0.32, f: 0.36, lean: 0.1 }), { helmet: 0xe9e4d8 }); if (two) person(m, { ...seated({ h: 0.9, z: -0.56, bar: 0, bz: 0, f: 0.4, lean: 0.06 }), hands: [[0.17, 1.0, -0.28], [-0.17, 1.0, -0.28]] }, { helmet: 0x2c3f6a, pant: 0x7a5a48 }); return m;
}
export function cycle() {
  const m = new Mesh(); spoked(m, 0, 0.54, 0.34); spoked(m, 0, -0.54, 0.34); m.mat(M.PAINT, 0x20242c, { r: 0.6 }); const F = [[0, 0.92, -0.18], [0, 0.88, 0.36], [0, 0.34, -0.02], [0, 0.34, -0.54], [0, 0.34, 0.54]]; for (const [a, b] of [[0, 1], [0, 2], [1, 2], [2, 3], [0, 3], [1, 4]]) m.beam(F[a], F[b], 0.028); m.beam([0, 0.88, 0.36], [0, 1.04, 0.34], 0.025); m.beam([-0.26, 1.05, 0.28], [0.26, 1.05, 0.28], 0.026); m.mat(M.RUBBER, 0x4a2c20); m.box(0, 0.94, -0.2, 0.15, 0.06, 0.25); m.mat(M.STEEL, 0x7c848c); m.box(0, 0.72, -0.6, 0.14, 0.02, 0.34); m.beam([-0.1, 0.34, 0.08], [0.1, 0.34, -0.12], 0.02); m.mat(M.PAINT, 0xff1c0c, { e: 0.2, night: 1 }); m.box(0, 0.62, -0.86, 0.05, 0.05, 0.02);
  person(m, { hip: [0, 1.0, -0.18], chest: [0, 1.36, 0.02], head: [0, 1.68, 0.12], hands: [[0.24, 1.08, 0.28], [-0.24, 1.08, 0.28]], knees: [[0.12, 0.86, 0.22], [-0.12, 0.7, 0.24]], feet: [[0.1, 0.46, 0.08], [-0.1, 0.27, 0.0]] }); return m;
}
// cycle van: three wheels, a plank deck, sacks and green coconuts
export function van() {
  const m = new Mesh(); spoked(m, 0, 1.05, 0.34); for (const s of [-1, 1]) spoked(m, s * 0.56, -0.62, 0.34); m.mat(M.PAINT, 0x1f5a48, { r: 0.8 }); m.beam([0, 0.9, 0.3], [0, 0.88, 0.86], 0.035); m.beam([0, 0.88, 0.86], [0, 0.34, 1.05], 0.035); m.beam([0, 0.9, 0.3], [0, 0.4, 0.3], 0.035); m.beam([0, 0.4, 0.4], [0, 0.42, -0.6], 0.05); m.beam([-0.27, 1.06, 0.78], [0.27, 1.06, 0.78], 0.028); m.beam([0, 0.88, 0.86], [0, 1.06, 0.8], 0.03); m.mat(M.WOOD, 0xc79a66); for (let i = 0; i < 5; i++) m.box(-0.5 + i * 0.25, 0.72, -0.72, 0.23, 0.045, 1.6); m.mat(M.WOOD, 0x8a6240); for (const z of [-1.45, 0.02]) m.box(0, 0.66, z, 1.2, 0.07, 0.07);
  for (let i = 0; i < 4; i++) { m.mat(M.FABRIC, [0xd8c7a0, 0xc9b088, 0xe2d6b8, 0xcfae7a][i]); m.push().move(-0.28 + (i & 1) * 0.55, 0.92, -1.1 + (i >> 1) * 0.55).scale(1, 0.62, 0.95); m.sphere(0, 0, 0, 0.3, 10, 7); m.pop(); } m.mat(M.PAINT, 0x5f9a3c, { r: 1 }); for (let i = 0; i < 9; i++) m.sphere(-0.4 + (i % 5) * 0.2, 0.86 + (i > 4 ? 0.14 : 0), -0.14 - (i > 4 ? 0.06 : 0) + (i & 1) * 0.08, 0.1, 8, 6);
  person(m, { hip: [0, 1.0, 0.3], chest: [0, 1.36, 0.46], head: [0, 1.68, 0.58], hands: [[0.24, 1.09, 0.78], [-0.24, 1.09, 0.78]], knees: [[0.12, 0.84, 0.68], [-0.12, 0.7, 0.66]], feet: [[0.1, 0.46, 0.52], [-0.1, 0.27, 0.46]] }, { lungi: 0x4c6f9a, gamcha: 1 }); return m;
}
const stride = (z, hands, lean = 0.08) => ({ hip: [0, 0.9, z], chest: [0, 1.28, z + lean], head: [0, 1.6, z + lean * 1.6], hands, knees: [[0.1, 0.52, z + 0.2], [-0.1, 0.48, z - 0.04]], feet: [[0.1, 0.09, z + 0.3], [-0.1, 0.14, z - 0.36]] });
export function rickshaw() { // hand-pulled: two tall wheels, red buttoned seat, folded black hood, long shafts
  const m = new Mesh(); for (const s of [-1, 1]) spoked(m, s * 0.5, -0.45, 0.56, 0.05); m.mat(M.PAINT, 0x8e2a22, { r: 0.7 }); m.box(0, 0.62, -0.4, 0.84, 0.34, 0.62); m.box(0, 0.42, 0.06, 0.74, 0.05, 0.34); m.mat(M.FABRIC, 0xc8382e); m.bbox(0, 0.95, -0.38, 0.8, 0.12, 0.56, 0.04); m.bbox(0, 1.05, -0.7, 0.8, 0.5, 0.12, 0.04); m.mat(M.FABRIC, 0x23242c); loft(m, [[-1.02, 0.42, 1.3, 1.52, 3], [-0.86, 0.45, 1.2, 1.78, 4], [-0.7, 0.45, 1.4, 1.9, 4], [-0.52, 0.43, 1.72, 1.9, 3]], 12); m.mat(M.PAINT, 0xf0c23c, { r: 0.8 }); for (const s of [-1, 1]) m.box(s * 0.425, 0.7, -0.4, 0.012, 0.16, 0.44); m.mat(M.WOOD, 0x6a4028); for (const s of [-1, 1]) m.tube([[s * 0.38, 0.6, -0.6], [s * 0.38, 0.66, 0.3], [s * 0.33, 0.92, 1.5]], 0.026, 6); m.beam([-0.33, 0.92, 1.5], [0.33, 0.92, 1.5], 0.035);
  person(m, stride(1.22, [[0.33, 0.9, 1.34], [-0.33, 0.9, 1.34]]), { lungi: 0x5a7a52, gamcha: 1 }); return m;
}
export function handcart() { // thela pushed from behind, piled with cloth bales
  const m = new Mesh(); for (const s of [-1, 1]) spoked(m, s * 0.62, 0.1, 0.48, 0.07); m.mat(M.WOOD, 0xb58a5a); for (let i = 0; i < 5; i++) m.box(-0.46 + i * 0.23, 0.78, 0.15, 0.2, 0.05, 2.5); m.mat(M.WOOD, 0x7a5638); for (const s of [-1, 1]) m.beam([s * 0.5, 0.74, -1.85], [s * 0.5, 0.76, 1.4], 0.07); m.beam([-0.5, 0.78, -1.8], [0.5, 0.78, -1.8], 0.05); const C = [0xd8c39a, 0xc9a56c, 0x7fa3b8, 0xc9836a, 0xe6dcc2, 0xb7a05e]; for (let i = 0; i < 6; i++) { m.mat(M.FABRIC, C[i]); m.bbox(i < 4 ? -0.26 + (i & 1) * 0.52 : 0.02, i < 4 ? 0.83 : 1.27, i < 4 ? -0.25 + (i >> 1) * 0.85 : -0.1 + (i - 4) * 0.75, 0.5, 0.42, 0.78, 0.1); } m.mat(M.STEEL, 0x8c6a48); for (const z of [-0.3, 0.6]) m.box(0, 1.25, z, 1.08, 0.02, 0.03);
  person(m, stride(-2.1, [[0.4, 0.92, -1.76], [-0.4, 0.92, -1.76]], 0.2), { lungi: 0x7c5048, gamcha: 1 }); return m;
}
// ---- lamps, posts
export function lens() { const m = new Mesh(); m.mat(M.PAINT, 0xffffff, { tint: 'A', r: 1, e: 0.42 }); m.box(0, 0, 0, 1, 1, 0.3, { c: true }); return m; } // brake lamp, indicator, signal light
export function post() { // traffic signal; the lamps look towards -z, at the drivers who come up to it
  const m = new Mesh(); for (let i = 0; i < 6; i++) { flat(m, i & 1 ? 0xf2ead2 : 0x22252c); m.cyl(0, i * 0.4, 0, 0.055, 0.055, 0.4, 8); } m.mat(M.STEEL, 0x59616a); m.cyl(0, 2.4, 0, 0.045, 0.045, 1.1, 8); flat(m, 0x1b2028); m.bbox(0, 2.55, -0.03, 0.32, 0.98, 0.2, 0.04); m.mat(M.PAINT, 0x11151b); for (let k = 0; k < 3; k++) m.box(0, 2.84 + k * 0.3, -0.2, 0.24, 0.025, 0.2); return m;
}

// ---- the bicycle one rides oneself, in the parts that move. Black roadster with two top tubes, a chain case and a stand at the back.
// Origin on the ground between the wheels, +z forwards. The rider is anim/move.js `pedal`: ball of the foot 0.165 around BB, grips at (0.25, 1.0, 0.44).
export const BIKE = { R: 0.345, rear: [0, 0.345, -0.39], front: [0, 0.345, 0.708], bb: [0, 0.272, 0.07], axis: [0, 0.9272, -0.3746] };
export function bicycleParts(col = 0x1b2f4a) {
  const { R, rear: H, front: F, bb: B } = BIKE, paint = (m) => m.mat(M.PAINT, col, { r: 0.45 }), steel = (m) => m.mat(M.BRUSHED, 0xd9dde0, { r: 0.6 });
  const guard = (m, y, z, a0, a1, n) => { for (let k = 0; k < n; k++) { const t = ((a0 + ((a1 - a0) * (k + 0.5)) / n) * Math.PI) / 180, r = R + 0.034; if (k === n - 1) m.mat(M.PAINT, 0xf3efe2, { r: 0.6 }); m.push().move(0, y + r * Math.sin(t), z + r * Math.cos(t)).rotX(Math.PI / 2 - t); m.box(0, 0, 0, 0.074, 0.009, ((a1 - a0) / n / 57.3) * r * 1.08, { c: true }); m.pop(); } };
  const f = new Mesh(), S = [0, 0.8, -0.075], T = [0, 0.86, 0.5], L = [0, 0.66, 0.581]; paint(f); f.beam(S, [0, 0.83, 0.512], 0.03); f.beam([0, 0.725, -0.052], [0, 0.755, 0.542], 0.026); f.beam(B, L, 0.034); f.beam(B, [0, 0.87, -0.1], 0.03); f.beam([0, 0.875, 0.494], L, 0.044);
  for (const s of [-1, 1]) { f.beam([s * 0.035, B[1], B[2]], [s * 0.062, H[1], H[2]], 0.018); f.beam([s * 0.03, S[1], S[2]], [s * 0.062, H[1], H[2]], 0.016); } guard(f, H[1], H[2], 38, 196, 11);
  f.mat(M.PAINT, col, { r: 0.45 }); f.push().move(-0.058, 0.31, -0.16).rotX(0.157); f.box(0, 0, 0, 0.02, 0.095, 0.5, { c: true }); f.pop(); f.push().move(-0.058, B[1], B[2]).rotZ(Math.PI / 2); f.cyl(0, -0.012, 0, 0.108, 0.108, 0.024, 16); f.pop(); f.mat(M.PAINT, 0xe3a83a, { r: 0.6 }); f.push().move(-0.071, 0.31, -0.16).rotX(0.157); f.box(0, 0, 0, 0.004, 0.012, 0.44, { c: true }); f.pop(); f.beam([0, 0.842, 0.2], [0, 0.846, 0.34], 0.024);
  steel(f); f.box(0, 0.735, -0.47, 0.15, 0.012, 0.36, { c: true }); for (const s of [-1, 1]) f.beam([s * 0.066, 0.735, -0.58], [s * 0.066, H[1], H[2]], 0.01); for (const s of [-1, 1]) f.cyl(s * 0.04, 0.83, -0.2, 0.018, 0.018, 0.05, 8); f.mat(M.RUBBER, 0x6b3a22); f.push().move(0, 0.9, -0.17).scale(1, 0.36, 1.05); f.sphere(0, 0, 0, 0.115, 12, 7); f.pop(); f.push().move(0, 0.902, -0.04).scale(0.42, 0.3, 1.15); f.sphere(0, 0, 0, 0.09, 10, 6); f.pop(); f.mat(M.PAINT, 0xff1c0c, { e: 0.25, night: 1 }); f.box(0, 0.7, -0.655, 0.06, 0.05, 0.02, { c: true });
  // fork, bars, lamp and bell, around the front hub
  const k = new Mesh(), q = (x, y, z) => [x, y - F[1], z - F[2]]; paint(k); for (const s of [-1, 1]) k.beam(q(s * 0.055, F[1], F[2]), q(s * 0.05, 0.64, 0.589), 0.02); k.beam(q(-0.06, 0.652, 0.584), q(0.06, 0.652, 0.584), 0.032); guard(k, 0, 0, 24, 150, 9); steel(k); k.beam(q(0, 0.66, 0.581), q(0, 0.985, 0.45), 0.026); k.beam(q(0, 0.985, 0.45), q(0, 1.0, 0.51), 0.026); k.tube([q(-0.262, 0.99, 0.37), q(-0.25, 1.012, 0.5), q(-0.12, 1.008, 0.535), q(0, 1, 0.512), q(0.12, 1.008, 0.535), q(0.25, 1.012, 0.5), q(0.262, 0.99, 0.37)], 0.012, 6);
  for (const s of [-1, 1]) { k.beam(q(s * 0.225, 0.975, 0.5), q(s * 0.232, 0.96, 0.4), 0.009); } CHROME(k); k.sphere(...q(0.1, 1.044, 0.53), 0.034, 10, 7); k.push().move(...q(0, 0.925, 0.545)).rotX(Math.PI / 2); k.cyl(0, -0.05, 0, 0.034, 0.056, 0.09, 12); k.mat(M.PAINT, 0xfff4dc, { e: 0.6, night: 1 }); k.cyl(0, 0.041, 0, 0.05, 0.05, 0.008, 12); k.pop(); k.mat(M.RUBBER, 0x8a2f26); for (const s of [-1, 1]) k.beam(q(s * 0.252, 1.008, 0.485), q(s * 0.263, 0.989, 0.365), 0.032);
  const w = new Mesh(); w.push().rotZ(Math.PI / 2); w.mat(M.RUBBER, 0x26262b); w.torus(0, 0, 0, R - 0.018, 0.018, 30, 6); w.mat(M.BRUSHED, 0xdfe2e4, { r: 0.6 }); w.torus(0, 0, 0, R - 0.042, 0.009, 30, 5); w.cyl(0, -0.05, 0, 0.022, 0.022, 0.1, 8); for (let i = 0; i < 9; i++) { const a = (i * Math.PI) / 9, c = Math.cos(a) * (R - 0.045), s = Math.sin(a) * (R - 0.045); w.beam([-c, 0, -s], [c, 0, s], 0.0055); } w.pop();
  const c = new Mesh(); steel(c); c.push().rotZ(Math.PI / 2); c.cyl(0, -0.075, 0, 0.02, 0.02, 0.15, 8); c.pop(); c.beam([0.07, 0, 0], [0.08, -0.165, 0], 0.02); c.beam([-0.08, 0, 0], [-0.088, 0.165, 0], 0.02); c.mat(M.RUBBER, 0x2a2a2e); c.box(0.128, -0.178, 0, 0.085, 0.022, 0.082, { c: true }); c.box(-0.136, 0.152, 0, 0.085, 0.022, 0.082, { c: true });
  const d = new Mesh(); steel(d); for (const s of [-1, 1]) d.beam([s * 0.075, 0, 0], [s * 0.115, -0.345, 0.03], 0.014); d.beam([-0.107, -0.28, 0.024], [0.107, -0.28, 0.024], 0.012); return { frame: f, fork: k, wheel: w, crank: c, stand: d };
}
// The repair man's corner: bamboo, a blue sheet, old tyres, a basin to find the hole, a pump. Origin on the ground, +z to the street
export function stallMesh() {
  const m = new Mesh(); m.mat(M.PAINT, 0xc89a56, { r: 0.9 }); for (const x of [-1.05, 1.05]) { m.beam([x, 0, 0.62], [x, 2.52, 0.62], 0.045); m.beam([x, 0, -0.5], [x, 2.3, -0.5], 0.045); } m.beam([-1.05, 2.5, 0.62], [1.05, 2.5, 0.62], 0.04); m.beam([-1.05, 2.0, -0.5], [1.05, 2.0, -0.5], 0.035); m.mat(M.FABRIC, 0x2f7fc4); m.push().move(0, 2.46, 0.08).rotX(-0.17); m.box(0, 0, 0, 2.5, 0.02, 1.5, { c: true }); m.pop();
  m.mat(M.RUBBER, 0x26262b); for (const [x, y, r] of [[-0.62, 1.62, 0.33], [-0.18, 1.66, 0.31], [0.34, 1.63, 0.33], [0.72, 1.68, 0.3]]) { m.push().move(x, y, -0.5).rotX(Math.PI / 2); m.torus(0, 0, 0, r, 0.022, 24, 6); m.pop(); } m.mat(M.PAINT, 0x8a5a34, { r: 0.8 }); m.box(-0.42, 0.13, 0.12, 0.52, 0.26, 0.32, { c: true }); m.box(-0.42, 0.275, 0.12, 0.56, 0.03, 0.36, { c: true });
  m.mat(M.BRUSHED, 0xd9dde0, { r: 0.6 }); m.cyl(0.62, 0, 0.5, 0.17, 0.22, 0.11, 16, { open: 1 }); m.mat(M.PAINT, 0x5b8fa8, { r: 0.3 }); m.cyl(0.62, 0.07, 0.5, 0.19, 0.19, 0.008, 16); m.mat(M.PAINT, 0xc3392b, { r: 0.6 }); m.cyl(-0.82, 0, 0.42, 0.03, 0.03, 0.52, 10); m.beam([-0.92, 0.72, 0.42], [-0.72, 0.72, 0.42], 0.026); m.beam([-0.82, 0.5, 0.42], [-0.82, 0.72, 0.42], 0.014); return m;
}
