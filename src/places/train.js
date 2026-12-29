// A standing Eastern Railway local (EMU): cream body, yellow-ochre front mask with a thin maroon edge. The cars near
// the buffers can be walked through; the far ones are painted sides only.
import { Cell, M } from '../world/cell.js';
const BODY = [M.PAINT, 0xefdca6, { r: 1.1 }], LOW = [M.PAINT, 0xe0c078, { r: 1.1 }], RED = [M.PAINT, 0x8c4a40], MASK = [M.PAINT, 0xd6a03a, { r: 0.9 }], INN = [M.PAINT, 0xcfe0d4, { r: 1.1 }], DARK = [M.PAINT, 0x26262b], ROOF = [M.PAINT, 0x9a978c, { r: 1.2 }], STEEL = [M.BRUSHED, 0xc9ccc8], SEAT = [M.PAINT, 0x3d7d6a];
const L = 20, HW = 1.62, FL = 1.02, TOP = 3.62, DOORS = [2.6, 7.6, 12.6, 17.6];

export function shell(c, z, full) { // one car from z back to z - L
  c.push().move(0, 0, z - L); const at = DOORS, win = [0.9, 4.3, 5.9, 9.3, 10.9, 14.3, 15.9, 19.1], U = (k) => c.use(k);
  for (const s of [-1, 1]) {
    const op = []; for (const d of at) op.push({ at: d, w: 1.3, y0: 0, y1: 2.0, reveal: STEEL }); for (const w of win) op.push({ at: w, w: 0.95, y0: 0.92, y1: 1.7, reveal: DARK });
    if (full) { const o = op.map((q) => ({ ...q, at: s > 0 ? L - q.at : q.at })); c.wall(s * HW, s > 0 ? L : 0, s * HW, s > 0 ? 0 : L, FL, TOP - 0.32, { t: 0.09, front: BODY, back: INN, open: o, ends: false, cap: false }); c.soft(() => { U(STEEL); for (const w of win) for (let b = -2; b <= 2; b++) c.box(s * HW, FL + 0.92, w + b * 0.18, 0.02, 0.78, 0.02, { skip: 'tb' }); for (const d of at) c.box(s * (HW - 0.55), FL, d, 0.035, 2.1, 0.035, { skip: 'tb' }); }); }
    else c.soft(() => { U(BODY); const q = [[s * HW, FL, L], [s * HW, FL, 0], [s * HW, TOP - 0.32, 0], [s * HW, TOP - 0.32, L]]; c.poly(s > 0 ? q : q.reverse()); U(DARK); for (const o of op) c.box(s * (HW + 0.002), FL + o.y0, o.at, 0.02, o.y1 - o.y0, o.w, { skip: 'tb' }); });
    c.soft(() => { U(LOW); c.box(s * (HW + 0.012), FL - 0.24, L / 2, 0.05, 0.26, L); U(RED); c.box(s * (HW + 0.05), FL + 0.7, L / 2, 0.012, 0.05, L); c.box(s * (HW + 0.05), TOP - 0.52, L / 2, 0.012, 0.09, L); U(BODY); for (const d of at) c.box(s * (HW + 0.052), FL, d, 0.016, 2.0, 1.32, { skip: 'btew' + (s > 0 ? 'w' : 'e') }); });
    if (full) { U(STEEL); for (const d of at) c.box(s * (HW + 0.05), FL - 0.06, d, 0.26, 0.06, 1.24); } // sill: closes the gap to the platform
    if (full) c.soft(() => { U(RED); for (const d of at) for (const e of [-1, 1]) c.box(s * (HW + 0.02), FL + 2.0, d, 0.1, 0.06, 1.4), c.box(s * (HW + 0.05), FL + 0.6, d + e * 0.72, 0.03, 0.9, 0.03); });
  }
  c.soft(() => { // roof: low arch, ventilators, underframe
    U(ROOF); const A = [[HW + 0.06, TOP - 0.34], [HW - 0.12, TOP - 0.1], [HW * 0.55, TOP + 0.06], [0, TOP + 0.12], [-HW * 0.55, TOP + 0.06], [-HW + 0.12, TOP - 0.1], [-HW - 0.06, TOP - 0.34]]; for (let k = 0; k < 6; k++) { const a = A[k], b = A[k + 1]; c.poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], L], [a[0], a[1], L]].reverse()); }
    for (const e of [0, 1]) { U(BODY); const p = A.map(([x, y]) => [x, y, e * L]); c.poly(e ? [[-HW, FL - 0.2, L], [HW, FL - 0.2, L], ...p] : [[HW, FL - 0.2, 0], [-HW, FL - 0.2, 0], ...p.reverse()]); }
    U([M.PAINT, 0x87857c]); for (let k = 0; k < 6; k++) c.box(0, TOP + 0.08, 1.8 + k * 3.3, 0.5, 0.16, 0.6); U(DARK); c.box(0, 0.5, L / 2, 2.4, 0.3, L - 1); for (const b of [3, L - 3]) { c.box(0, 0.35, b, 2.3, 0.35, 3); for (const w of [-1.1, 1.1]) for (const s of [-1, 1]) c.push().move(s * 0.86, 0.5, b + w).rotZ(Math.PI / 2), c.cyl(0, -0.06, 0, 0.42, 0.42, 0.12, 10), c.pop(); }
  });
  c.use([M.PAINT, 0x7f8784, { r: 1.2 }]); c.box(0, FL - 0.12, L / 2, HW * 2, 0.12, L, full ? {} : { skip: 'tb' });
  if (full) c.soft(() => { // inside: benches back to back, grab handles, fans and tubes
    U(INN); c.poly([[-HW, TOP - 0.36, 0], [HW, TOP - 0.36, 0], [HW, TOP - 0.36, L], [-HW, TOP - 0.36, L]]);
    for (const m of [5.1, 10.1, 15.1]) for (const s of [-1, 1]) { for (const e of [-0.62, 0.62]) { U(SEAT); c.box(s * 1.06, FL + 0.4, m + e, 1.0, 0.05, 0.42); U(STEEL); c.box(s * 1.06, FL, m + e, 0.05, 0.4, 0.3); } U(SEAT); c.box(s * 1.06, FL + 0.45, m + 0.86, 1.0, 0.5, 0.04); c.box(s * 1.06, FL + 0.45, m - 0.86, 1.0, 0.5, 0.04); }
    for (const s of [-1, 1]) { U(STEEL); c.box(s * 0.5, FL + 1.92, L / 2, 0.03, 0.03, L - 0.6); U([M.PAINT, 0xf2efe6]); for (let k = 0; k < 22; k++) c.box(s * 0.5, FL + 1.68, 1.2 + k * 0.82, 0.02, 0.24, 0.1); U([M.PAINT, 0xeaf2ff, { e: 0.8, night: true }]); for (const q of [3.8, 8.8, 13.8]) c.box(s * 0.9, TOP - 0.42, q, 0.05, 0.05, 1.1); }
  });
  c.pop();
}
export function face(c, z) { // the driving end, looking to +z
  c.soft(() => { c.push().move(0, 0, z); c.use(MASK); c.bbox(0, 0.78, 0.02, 3.2, 2.62, 0.34, 0.14); c.use(RED); for (const s of [-1, 1]) c.box(s * 1.54, 0.85, 0.12, 0.07, 2.4, 0.16); c.box(0, 3.36, 0.12, 3.1, 0.06, 0.16);
    c.mat(M.GLASS, 0x2c3c46, { r: 0.4 }); for (const s of [-1, 1]) c.box(s * 0.68, 2.1, 0.19, 1.1, 0.82, 0.02); c.use([M.PAINT, 0xf4f0e4, { r: 0.8 }]); c.box(0, 1.98, 0.2, 2.7, 0.07, 0.04); for (const s of [-1, 1]) c.beam([s * 0.9, 2.12, 0.215], [s * 0.45, 2.66, 0.215], 0.02);
    c.use(DARK); c.box(0, 1.32, 0.195, 0.9, 0.24, 0.02); for (const s of [-1, 1]) { c.use([M.PAINT, 0xfff3cf, { e: 0.5 }]); c.push().move(s * 1.12, 1.42, 0.18).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.13, 0.13, 0.05, 12); c.pop(); c.use(DARK); c.push().move(s * 0.9, 0.95, 0.2).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.09, 0.09, 0.4, 10); c.use([M.PAINT, 0xf2eee2]); c.cyl(0, 0.4, 0, 0.23, 0.23, 0.05, 14); c.pop(); }
    c.use([M.PAINT, 0xf2eee2]); for (let k = -4; k <= 4; k++) c.box(k * 0.11, 0.42, 0.24, 0.03, 0.42, 0.03); c.box(0, 0.8, 0.24, 1.0, 0.04, 0.04); c.use([M.PAINT, 0xfff3cf, { e: 0.6 }]); c.push().move(0, 3.5, 0.12).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.16, 0.16, 0.1, 14); c.pop(); c.pop(); });
  c.ghost(0, 0, z + 0.05, 3.2, 3.4, 0.3);
}
// o: {x,z,yaw} world, cars, full = number of cars with an inside, no = number painted under the windscreen, bn = where it goes
export function buildTrain(o) {
  const c = new Cell({ id: o.id, x: o.x, y: 0, z: o.z, yaw: o.yaw, range: 260 }); for (let k = 0; k < o.cars; k++) shell(c, -0.3 - k * 20.6, k < o.full); face(c, -0.2);
  for (let k = 0; k < o.full; k++) { c.zone({ x: 0, y: FL + 1.2, z: -10.3 - k * 20.6, hx: HW, hy: 1.35, hz: 10, amb: [0.42, 0.44, 0.4], sky: 0.35 }); c.lamp(0, TOP - 0.6, -10.3 - k * 20.6, 9, [1.1, 1.2, 1.3], { on: 'night' }); }
  c.board({ x: 0, y: 1.44, z: 0.02, yaw: 0, w: 0.84, h: 0.2, art: { bg: '#1c1c20', fg: '#fff', style: 'paint', lines: [{ t: o.no || '31612', s: 0.8, y: 0.52 }] }, range: 50 }); c.board({ x: 0, y: 3.12, z: 0.012, yaw: 0, w: 1.5, h: 0.26, glow: 0.5, art: { bg: '#15110a', style: 'led', lines: [{ t: o.bn || 'কৃষ্ণনগর', s: 0.86, y: 0.52, c: '#ffae2b' }] }, range: 60 });
  return c;
}
