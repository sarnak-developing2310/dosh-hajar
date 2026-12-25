// Small things that make a room or a stall look lived in. Each draws round x = 0, z = 0 with its foot on y = 0,
// into any Mesh or Cell. Few triangles: the shape carries it, not the detail.
import { MAT_IDS as M } from '../glsl/bake.js';
export { M };
const T = Math.PI * 2;

// hanging or lying cloth: a sheet w wide and h long with soft folds, drawn on both sides. Hangs down from y = 0.
export function cloth(m, w, h, hex, o = {}) {
  const n = o.n || Math.max(6, Math.round(w / 0.14)), amp = o.amp ?? 0.03, f = o.folds || Math.max(2, w * 2.6), ph = o.ph || 0, sag = o.sag || 0, P = (u, v) => [(u - 0.5) * w * (1 - 0.05 * v), -v * h - sag * (1 - (2 * u - 1) ** 2), Math.sin(u * f * T + ph) * amp * (0.35 + v) + (o.lean || 0) * v];
  m.mat(M.FABRIC, hex, { r: 1.1 }); const rows = o.border ? [[0, 0.9, hex], [0.9, 1, o.border]] : [[0, 1, hex]];
  for (const [a, b, c] of rows) { m.mat(M.FABRIC, c, { r: 1.1 }); for (let k = 0; k < n; k++) { const q = [P(k / n, b), P((k + 1) / n, b), P((k + 1) / n, a), P(k / n, a)]; m.poly(q); m.poly(q.slice().reverse()); } }
}
export function bench(m, L = 1.4, h = 0.42, hex = 0x8a5a36, d = 0.3) { m.mat(M.WOOD, hex); m.bbox(0, h - 0.045, 0, L, 0.045, d, 0.012); for (const s of [-1, 1]) { m.beam([s * (L / 2 - 0.16), h - 0.04, -d * 0.34], [s * (L / 2 - 0.09), 0, -d * 0.44], 0.05); m.beam([s * (L / 2 - 0.16), h - 0.04, d * 0.34], [s * (L / 2 - 0.09), 0, d * 0.44], 0.05); } m.box(0, h * 0.42, 0, L - 0.26, 0.03, 0.03); }
export function stool(m, h = 0.26, hex = 0x7a4a2c) { m.mat(M.WOOD, hex); m.bbox(0, h - 0.035, 0, 0.4, 0.035, 0.28, 0.01); for (const s of [-1, 1]) m.box(s * 0.15, 0, 0, 0.03, h - 0.03, 0.24); }
export function claycup(m, s = 1) { m.mat(M.TERRACOTTA, 0xc98a63); m.lathe([[0, 0], [0.021 * s, 0], [0.034 * s, 0.06 * s], [0.03 * s, 0.06 * s], [0.02 * s, 0.014 * s], [0, 0.014 * s]], { seg: 8 }); }
export function cupStack(m, n = 6) { m.mat(M.TERRACOTTA, 0xbf8560); const p = [[0, 0]]; for (let k = 0; k < n; k++) p.push([0.022, k * 0.032 + 0.001], [0.035, k * 0.032 + 0.03]); p.push([0, n * 0.032]); m.lathe(p, { seg: 8, crease: 10 }); }
export function kettle(m, s = 1) {
  m.push().scale(s); m.mat(M.BRUSHED, 0xc3c6c4, { r: 0.8 }); m.lathe([[0, 0], [0.11, 0], [0.135, 0.03], [0.14, 0.09], [0.11, 0.15], [0.06, 0.18], [0.055, 0.19], [0.02, 0.205], [0.02, 0.225], [0, 0.23]], { seg: 16 });
  m.tube([[0.12, 0.05, 0], [0.19, 0.09, 0], [0.24, 0.17, 0]], (t) => 0.026 - 0.013 * t, 8); m.mat(M.PAINT, 0x2a2626); m.tube([[-0.1, 0.15, 0], [-0.1, 0.25, 0], [0, 0.31, 0], [0.09, 0.25, 0], [0.09, 0.16, 0]], 0.008, 6); m.pop();
}
export function jar(m, fill, lid = 0xc9302c) { m.mat(M.PAINT, fill, { r: 0.9 }); m.lathe([[0, 0], [0.075, 0], [0.077, 0.13]], { seg: 12 }); m.mat(M.PAINT, 0xe4efe9, { r: 0.5 }); m.lathe([[0.077, 0.13], [0.077, 0.18], [0.06, 0.2]], { seg: 12 }); m.mat(M.PAINT, lid); m.cyl(0, 0.2, 0, 0.066, 0.062, 0.035, 12); }
export function stove(m) { m.mat(M.TERRACOTTA, 0xa9663f); m.lathe([[0, 0], [0.2, 0], [0.22, 0.06], [0.19, 0.3], [0.13, 0.3], [0.12, 0.24], [0, 0.24]], { seg: 14 }); m.mat(M.PAINT, 0xff7a2a, { e: 0.95 }); m.cyl(0, 0.24, 0, 0.115, 0.1, 0.012, 12); m.mat(M.PAINT, 0x2a1a14); m.box(0, 0.05, 0.195, 0.12, 0.1, 0.03); }
export function bucket(m, hex = 0x2a78c8, h = 0.28) { m.mat(M.PAINT, hex, { r: 0.7 }); m.lathe([[0, 0], [0.11, 0], [0.15, h], [0.16, h], [0.155, h + 0.015], [0.142, h], [0.105, 0.03], [0, 0.03]], { seg: 14 }); m.mat(M.STEEL, 0x9a9da0); m.tube([[-0.15, h, 0], [-0.1, h + 0.1, 0.05], [0.1, h + 0.1, 0.05], [0.15, h, 0]], 0.005, 5); }
export function trunk(m, hex = 0x2f6f63, w = 0.75) { m.mat(M.PAINT, hex, { r: 0.8 }); m.bbox(0, 0, 0, w, 0.24, 0.42, 0.015); m.bbox(0, 0.245, 0, w + 0.015, 0.07, 0.435, 0.02); m.mat(M.BRUSHED, 0xcab27a); m.box(0, 0.18, 0.215, 0.06, 0.09, 0.015); for (const s of [-1, 1]) for (const y of [0.01, 0.2]) m.box(s * (w / 2 - 0.03), y, 0.212, 0.06, 0.05, 0.012); m.mat(M.PAINT, 0xf3e2b0); m.box(0, 0.09, 0.212, w * 0.42, 0.05, 0.004); }
export function suitcase(m, hex = 0x8a3b32, w = 0.62) { m.mat(M.FABRIC, hex, { r: 0.8 }); m.bbox(0, 0, 0, w, 0.42, 0.2, 0.035); m.mat(M.PAINT, 0xe6cf9a); for (const s of [-1, 1]) m.box(s * w * 0.27, 0.005, 0, 0.035, 0.42, 0.208); m.mat(M.PAINT, 0x2a2220); m.tube([[-0.08, 0.42, 0], [-0.07, 0.46, 0], [0.07, 0.46, 0], [0.08, 0.42, 0]], 0.01, 5); }
export function sack(m, hex = 0xc9b083, s = 1) { m.mat(M.FABRIC, hex, { r: 1.2 }); m.push().scale(s, s, s * 0.8); m.lathe([[0, 0], [0.24, 0.02], [0.3, 0.16], [0.28, 0.42], [0.2, 0.6], [0.07, 0.68], [0.12, 0.78], [0, 0.76]], { seg: 12, crease: 50 }); m.pop(); }
export function bundle(m, hex = 0xd9803a) { m.mat(M.FABRIC, hex, { r: 1.2 }); m.push().scale(1, 0.75, 0.9); m.sphere(0, 0.25, 0, 0.27, 12, 7); m.pop(); m.beam([0, 0.34, 0], [0.13, 0.48, 0.03], 0.07, 0.04, { caps: true }); m.beam([0, 0.34, 0], [-0.12, 0.47, -0.04], 0.07, 0.04, { caps: true }); }
// a lying stack of books or papers; every one a little askew
const COVERS = [0xb8322f, 0x2468b0, 0xe8b45a, 0x2f6b4f, 0xf3e6c8, 0x7a3f73, 0xd97a2b, 0x3c78b4, 0x8a3b32, 0xdcd2b4, 0x1f4e6c, 0xe2a7a0];
export const cover = (k) => COVERS[((k * 7919) >>> 3) % COVERS.length];
export function bookPile(m, n, seed = 1, w = 0.2, d = 0.27) { let y = 0; for (let k = 0; k < n; k++) { const h = 0.022 + ((seed * 13 + k * 7) % 5) * 0.007, a = (((seed * 31 + k * 17) % 11) - 5) * 0.03; m.push().move((((seed + k * 5) % 7) - 3) * 0.004, y, 0).rotY(a); m.mat(M.PAINT, cover(seed * 5 + k * 3), { r: 1.4 }); m.box(0, 0, 0, w, h, d); m.mat(M.PAINT, 0xf2e9d2, { r: 1.5 }); m.box(0.004, 0.004, 0, w, h - 0.008, d - 0.01, { skip: 'tb' }); m.pop(); y += h; } return y; }
// standing row of books from x0 to x1, spines to +z, some leaning
export function bookRow(m, x0, x1, y, z, seed, o = {}) { let x = x0, k = 0; const H = o.h || 0.23; while (x < x1 - 0.015) { const r = (Math.imul(seed * 73856093 + k * 19349663, 83492791) >>> 8) & 1023, w = 0.02 + (r % 7) * 0.006, h = H * (0.74 + ((r >> 3) % 9) * 0.032), c = o.grey && r % 3 ? 0xd9cbab : cover(r); m.mat(M.PAINT, c, { r: 1.4 }); const tilt = r % 13 === 0 ? 0.13 : 0; m.push().move(x + w / 2, y, z).rotZ(tilt); m.box(0, 0, 0, w - 0.002, h, o.d || 0.15, { skip: 'bn' }); if (r % 4 === 0) { m.mat(M.PAINT, 0xf1dca2, { r: 1.4 }); m.box(0, h * 0.62, (o.d || 0.15) / 2, w - 0.004, h * 0.16, 0.002, { skip: 'btnew' }); } m.pop(); x += w + (tilt ? 0.03 : 0); k++; } }
// 0.92 x 1.95 plank cot with mattress, sheet folded over the side and pillow at -z
export function cot(m, sheet = 0x8fb7c9, o = {}) {
  m.mat(M.WOOD, 0x6b4128); for (const x of [-0.42, 0.42]) for (const z of [-0.93, 0.93]) m.box(x, 0, z, 0.07, z < 0 ? 0.72 : 0.5, 0.07); m.box(0, 0.3, 0, 0.9, 0.08, 1.92); m.box(0, 0.52, -0.94, 0.8, 0.14, 0.03);
  m.mat(M.FABRIC, o.tick || 0xe9e0cc); m.bbox(0, 0.38, 0.02, 0.86, 0.09, 1.86, 0.03); m.mat(M.FABRIC, sheet, { r: 1.2 }); m.bbox(0, 0.455, 0.12, 0.88, 0.03, 1.6, 0.012);
  for (const s of [-1, 1]) m.at(s * 0.45, 0.475, 0.12, () => { m.rotY(s * Math.PI / 2); cloth(m, 1.58, 0.15, sheet, { amp: 0.012, folds: 5, n: 14 }); });
  m.mat(M.FABRIC, o.pillow || 0xf6efe0); m.push().move(0.02, 0.475, -0.7).rotY(0.08); m.bbox(0, 0, 0, 0.58, 0.11, 0.32, 0.045); m.pop();
  if (o.quilt) { m.mat(M.FABRIC, o.quilt); m.push().move(-0.05, 0.485, 0.72).rotY(-0.1); m.bbox(0, 0, 0, 0.62, 0.07, 0.36, 0.03); m.mat(M.FABRIC, 0xf59a1b); m.bbox(0.02, 0.07, 0, 0.6, 0.04, 0.32, 0.018); m.pop(); }
}
// mosquito net over a cot: strings to four corners, the net rolled up over them for the day
export function net(m, hex = 0xd6e9e2, h = 1.95) {
  m.mat(M.FABRIC, hex, { r: 1.2 }); const c = [[-0.43, -0.92], [0.43, -0.92], [0.43, 0.92], [-0.43, 0.92]]; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], n = 6, q = []; for (let i = 0; i <= n; i++) { const t = i / n; q.push([a[0] + (b[0] - a[0]) * t, h - 0.1 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t]); } m.tube(q, (t) => 0.035 + 0.014 * Math.sin(t * 19 + k), 6); }
  const top = [[-0.43, h, 0.92], [0.43, h, 0.92], [0.43, h, -0.92], [-0.43, h, -0.92]]; void top; m.push().move(-0.43, h, -0.92); m.rotY(0.4); cloth(m, 0.24, 1.05, hex, { amp: 0.03, folds: 2, n: 8 }); m.pop(); m.mat(M.PAINT, 0xe8e0cc); for (const [x, z] of c) m.beam([x, h, z], [x * 1.25, h + 0.5, z * 1.08], 0.008);
}
export function tinShelf(m, w = 0.8, h = 1.5, hex = 0x6f8f8a) { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.2 }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * (w / 2 - 0.015), 0, z * 0.135, 0.03, h, 0.03); for (let k = 0; k < 4; k++) m.box(0, 0.12 + (k * (h - 0.16)) / 3, 0, w, 0.025, 0.3); }
// clothes on wall hooks, back against z = 0
export function hooks(m, list) { const n = list.length; m.mat(M.WOOD, 0x5e3a22); m.box(0, -0.03, 0.012, n * 0.3, 0.07, 0.024); list.forEach((hex, k) => { const x = (k - (n - 1) / 2) * 0.3; m.mat(M.BRUSHED, 0xb0a890); m.box(x, 0, 0.04, 0.02, 0.02, 0.06); if (hex) m.at(x, 0.01, 0.065, () => cloth(m, 0.27, 0.62 + (k % 2) * 0.12, hex, { amp: 0.028, folds: 2.2, n: 8, ph: k })); }); }
export function tube(m, L = 1.2, e = 0.9) { m.mat(M.PAINT, 0xe8ecec); m.box(0, 0, 0, L + 0.08, 0.05, 0.05); m.mat(M.PAINT, 0xeaf2ff, { e, night: true }); m.box(0, -0.035, 0, L, 0.032, 0.032); }
export function bulb(m, drop = 0.4) { m.mat(M.PAINT, 0x222222); m.box(0, -drop, 0, 0.008, drop, 0.008); m.cyl(0, -drop - 0.05, 0, 0.02, 0.018, 0.05, 8); m.mat(M.PAINT, 0xffe2a8, { e: 1, night: true }); m.sphere(0, -drop - 0.085, 0, 0.036, 10, 7); }
export function fanBlades(m) { m.mat(M.PAINT, 0xd9cfb8); m.cyl(0, -0.06, 0, 0.1, 0.09, 0.09, 12); for (let k = 0; k < 3; k++) { m.push().rotY((k * T) / 3); m.beam([0.09, 0, 0], [0.62, 0, 0], 0.13, 0.008, { caps: true }); m.pop(); } }
export function pot(m, leaf = 0x3f8f4a, s = 1) { m.push().scale(s); m.mat(M.TERRACOTTA, 0xb8693f); m.lathe([[0, 0], [0.09, 0], [0.13, 0.2], [0.15, 0.2], [0.15, 0.24], [0.12, 0.24], [0.115, 0.21], [0, 0.21]], { seg: 10 }); for (let k = 0; k < 17; k++) { m.mat(M.PAINT, k % 3 ? leaf : leaf + 0x141c0c, { r: 1.3 }); const a = k * 2.4, L = 0.2 + 0.055 * (k % 4), o = 0.07 + 0.05 * ((k * 5) % 4), c = Math.cos(a), d = Math.sin(a), Q = [[0.02 + 0.02 * (k % 3), 0.22, 0.014], [0.03 + o * 0.6, 0.22 + L * 0.72, 0.034], [0.04 + o * 1.5, 0.22 + L * 0.9, 0.003]].map(([r, y, w]) => [[c * r - d * w, y, d * r + c * w], [c * r + d * w, y, d * r - c * w]]); for (let i = 0; i < 2; i++) { const q = [Q[i][0], Q[i][1], Q[i + 1][1], Q[i + 1][0]]; m.poly(q); m.poly(q.slice().reverse()); } } m.pop(); }
// porter's two-wheeled hand trolley, handle towards -z
export function trolley(m, load = 1) {
  m.mat(M.PAINT, 0x3568a8, { r: 0.8, metal: 0.3 }); m.box(0, 0.34, 0, 0.78, 0.05, 1.5); for (const s of [-1, 1]) { m.beam([s * 0.36, 0.36, -0.72], [s * 0.36, 1.0, -0.98], 0.04); m.box(s * 0.36, 0, 0.6, 0.04, 0.34, 0.04); m.push().move(s * 0.44, 0.24, -0.35).rotZ(Math.PI / 2); m.mat(M.RUBBER, 0x2b2b2e); m.cyl(0, -0.03, 0, 0.24, 0.24, 0.06, 14); m.mat(M.PAINT, 0xe4c23c); m.cyl(0, -0.036, 0, 0.12, 0.12, 0.072, 10); m.pop(); m.mat(M.PAINT, 0x3568a8, { r: 0.8, metal: 0.3 }); } m.beam([-0.38, 1.0, -0.98], [0.38, 1.0, -0.98], 0.045, 0.045, { caps: true });
  if (load) { m.at(-0.16, 0.39, 0.32, () => { trunk(m, 0x9c3b2e, 0.72); }); m.at(0.02, 0.39, -0.25, () => { m.rotY(0.1); suitcase(m, 0x2f5f8f); }); m.at(0.06, 0.71, 0.3, () => bundle(m, 0xe0b23c)); }
}
// three-armed municipal lamp post; returns nothing, lamps are the cell's business
export function lampPost(m, h = 7) { m.mat(M.PAINT, 0x4f6f7a, { r: 0.8, metal: 0.3 }); m.lathe([[0.16, 0], [0.16, 0.5], [0.09, 0.62], [0.065, h * 0.66], [0.1, h * 0.67], [0.05, h * 0.69], [0.04, h], [0, h]], { seg: 10 }); for (let k = 0; k < 3; k++) { m.push().rotY((k * T) / 3); m.tube([[0, h - 0.5, 0], [0.3, h + 0.05, 0], [0.75, h + 0.12, 0]], 0.028, 6); m.mat(M.PAINT, 0xffe9bd, { e: 1, night: true }); m.sphere(0.78, h - 0.02, 0, 0.15, 10, 7); m.mat(M.PAINT, 0x4f6f7a, { r: 0.8, metal: 0.3 }); m.cyl(0.78, h + 0.1, 0, 0.12, 0.04, 0.08, 8); m.pop(); } }
// round water tank on a brick foot
export function waterTank(m, hex = 0x23262b) { m.mat(M.BRICK, 0xffffff); m.box(0, 0, 0, 1.5, 0.5, 1.5); m.mat(M.PAINT, hex, { r: 0.8 }); const p = [[0, 0.5], [0.62, 0.5]]; for (let k = 0; k < 4; k++) p.push([0.65, 0.56 + k * 0.24], [0.65, 0.7 + k * 0.24], [0.62, 0.74 + k * 0.24]); p.push([0.5, 1.62], [0.22, 1.76], [0.22, 1.84], [0, 1.84]); m.lathe(p, { seg: 20, crease: 40 }); }
export function newspaper(m) { m.mat(M.PAINT, 0xe9e3d2, { r: 1.5 }); m.box(0, 0, 0, 0.36, 0.012, 0.27); m.mat(M.PAINT, 0x8a8a88, { r: 1.5 }); m.box(-0.05, 0.012, -0.07, 0.2, 0.001, 0.05); m.box(0.08, 0.012, 0.05, 0.15, 0.001, 0.1); }
