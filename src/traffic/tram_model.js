// One tram car, outside and inside in the same mesh, so that you can look in from the street and out from the seat.
// +z front, +x left (doors). Floor at FLOOR above the rail. The front car has the driver, the lamp and the trolley pole.
import { Mesh } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { loft } from './base.js';
import { person } from './models.js';

export const FLOOR = 0.72, HALF = 4.3, W = 1.1, SILL = 1.5, HEAD = 2.42, CEIL = 2.82, DOORS = [3.02, -3.02], DOOR_W = 1.0, ROWS = [-2.04, -1.02, 0, 1.02, 2.04];
const BLUE = 0x2a6fb2, WHITE = 0xe6e3df, WOOD = 0xb3743c, CREAM = 0xeadfbe;

// where one can sit: [x, z] of every place, facing the front
export const SEATS = []; for (const z of ROWS) SEATS.push([0.8, z - 0.06], [0.42, z - 0.06], [-0.78, z - 0.06]);
export const frameSpec = (id, line) => ({
  id, kind: 'tram', line, len: HALF * 2, wid: W * 2, h: CEIL - FLOOR, y: FLOOR, rooms: [{ x0: -W + 0.06, z0: -HALF + 0.35, x1: W - 0.06, z1: HALF - 1.0 }],
  solids: ROWS.flatMap((z) => [{ x0: 0.24, z0: z - 0.36, x1: 1.0, z1: z + 0.14 }, { x0: -1.0, z0: z - 0.36, x1: -0.56, z1: z + 0.14 }]),
  doors: DOORS.map((z) => ({ x: W, z, w: DOOR_W, side: 1, open: 1 })),
  seats: [...SEATS.map(([x, z]) => ({ p: [x, FLOOR, z], x, y: 0.45, z, yaw: 0, kind: 'sit', out: [0.0, FLOOR, z] })), ...[[-0.3, 3.0], [0.5, -2.75], [-0.6, -3.0]].map(([x, z]) => ({ p: [x, FLOOR, z], x, y: 0, z, yaw: 0, kind: 'stand' }))],
});

function seat(m, x, w, z) { // varnished slats on a painted iron frame
  m.mat(M.PAINT, 0x3d6a5c, { r: 1 }); for (const e of [-1, 1]) { const q = x + e * (w / 2 - 0.04); m.beam([q, FLOOR, z + 0.1], [q, FLOOR + 0.4, z + 0.1], 0.035); m.beam([q, FLOOR, z - 0.28], [q, FLOOR + 0.86, z - 0.36], 0.035); m.beam([q, FLOOR + 0.4, z + 0.14], [q, FLOOR + 0.4, z - 0.3], 0.03); }
  m.mat(M.WOOD, WOOD, { r: 0.8 }); for (let k = 0; k < 4; k++) m.box(x, FLOOR + 0.42, z + 0.1 - k * 0.11, w, 0.028, 0.092); for (let k = 0; k < 4; k++) m.box(x, FLOOR + 0.52 + k * 0.1, z - 0.31 - k * 0.012, w, 0.082, 0.026);
  m.mat(M.STEEL, 0xc9ccc8); m.beam([x - w / 2, FLOOR + 0.92, z - 0.35], [x + w / 2, FLOOR + 0.92, z - 0.35], 0.03);
}
export function tramCar(front) {
  const m = new Mesh(), P = (c, r = 0.8) => m.mat(M.PAINT, c, { r });
  const wall = (a, b, y0, y1, c, off = 0, th = 0.035) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = (-dz / l) * off, nz = (dx / l) * off, y = (y0 + y1) / 2; P(c); m.beam([a[0] + nx, y, a[1] + nz], [b[0] + nx, y, b[1] + nz], th, y1 - y0, { caps: 1 }); };
  // plan of the body, front to back along the left side, then round
  const e = HALF - 0.6, tip = [0.72, HALF], both = (a, b, y0, y1, out, inn) => { wall(a, b, y0, y1, out, 0); wall(a, b, y0, y1, inn, 0.036); };
  const post = (x, z, c = WHITE) => { P(c); m.box(x, SILL, z, 0.07, HEAD - SILL, 0.09); };
  const solid = (a, b, win) => { both(a, b, 0.46, SILL, BLUE, CREAM); wall(a, b, SILL - 0.03, SILL + 0.04, WHITE, -0.012, 0.06); both(a, b, HEAD, CEIL, WHITE, CREAM); wall(a, b, HEAD - 0.02, HEAD + 0.02, BLUE, -0.012, 0.05);
    m.mat(M.WOOD, 0x9a6236); const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = (-dz / l) * 0.06, nz = (dx / l) * 0.06; m.beam([a[0] + nx, SILL + 0.01, a[1] + nz], [b[0] + nx, SILL + 0.01, b[1] + nz], 0.09, 0.04); m.beam([a[0] + nx, FLOOR + 0.3, a[1] + nz], [b[0] + nx, FLOOR + 0.3, b[1] + nz], 0.02, 0.6);
    if (win) { m.mat(M.STEEL, 0xd8dcd8, { r: 0.8 }); for (const y of [0.13, 0.26]) m.beam([a[0], SILL + y, a[1]], [b[0], SILL + y, b[1]], 0.016); } };
  // left side: two doorways with five windows between; right side: seven windows. Outside is to the right hand of a -> b
  const D = DOOR_W / 2; solid([W, -DOORS[0] + D], [W, DOORS[0] - D], 1); for (const z of [-2.52, -1.53, -0.51, 0.51, 1.53, 2.52]) post(W, z);
  solid([-W, e], [-W, -e], 1); for (let k = 0; k <= 7; k++) post(-W, -e + (k * 2 * e) / 7);
  for (const z of DOORS) { both([W, z - D], [W, z + D], HEAD, CEIL, WHITE, CREAM); for (const s of [-1, 1]) { P(WHITE); m.box(W, 0.46, z + s * (D + 0.03), 0.08, HEAD - 0.46, 0.08); m.mat(M.BRUSHED, 0xf0d9a0, { r: 0.7 }); m.beam([W + 0.07, FLOOR + 0.35, z + s * (D - 0.06)], [W + 0.07, FLOOR + 1.35, z + s * (D - 0.06)], 0.032); } m.mat(M.STEEL, 0x8d9296); m.box(W + 0.04, 0.34, z, 0.34, 0.05, DOOR_W - 0.06); m.box(W - 0.02, FLOOR - 0.03, z, 0.2, 0.035, DOOR_W); P(BLUE); m.box(W - 0.1, 0.36, z, 0.03, 0.34, DOOR_W); }
  for (const s of [-1, 1]) { const f = s > 0 ? 1 : -1; const A = [W, s * e], B = [tip[0], s * tip[1]], C = [-tip[0], s * tip[1]], E = [-W, s * e]; const R = f > 0 ? [[A, B], [B, C], [C, E]] : [[E, C], [C, B], [B, A]]; for (const [a, b] of R) solid(a, b, 0); for (const q of [A, B, C, E]) post(q[0], q[1]); post(0, s * HALF); // end faces: windows between the posts
    P(BLUE); m.box(0, 0.3, s * (HALF - 0.1), 1.3, 0.2, 0.3); m.mat(M.STEEL, 0x3b4048); m.box(0, 0.34, s * (HALF + 0.12), 0.16, 0.12, 0.4, { c: true }); }
  // floor, ceiling, roof with its slatted ventilator
  m.mat(M.WOOD, 0x8c6a4c, { r: 1.1 }); for (let k = 0; k < 10; k++) m.box(-W + 0.12 + k * 0.218, FLOOR - 0.05, 0, 0.205, 0.05, HALF * 2 - 1.1); m.box(0, FLOOR - 0.06, 0, 1.5, 0.05, HALF * 2 - 0.1); P(0x1f2a38, 1.2); m.box(0, 0.5, 0, W * 2 - 0.14, 0.14, HALF * 2 - 0.9);
  P(CREAM, 1); m.box(0, CEIL - 0.02, 0, W * 2 - 0.02, 0.03, e * 2); m.box(0, CEIL - 0.02, 0, 1.42, 0.03, HALF * 2 - 0.04); P(0xcfd8da, 1); loft(m, [[-HALF - 0.06, 0.74, CEIL, CEIL + 0.14, 4], [-e, W + 0.06, CEIL - 0.01, CEIL + 0.3, 3.4], [e, W + 0.06, CEIL - 0.01, CEIL + 0.3, 3.4], [HALF + 0.06, 0.74, CEIL, CEIL + 0.14, 4]], 22);
  P(0xb9925a, 1); m.box(0, CEIL + 0.24, 0, 1.02, 0.2, e * 1.8); P(0x6b5030, 1); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) m.box(s * 0.52, CEIL + 0.29 + k * 0.045, 0, 0.03, 0.02, e * 1.78); P(0xcfd8da, 1); m.box(0, CEIL + 0.44, 0, 1.16, 0.035, e * 1.84);
  // seats, rails, grips, door poles, fans' hubs, tube lights
  for (const z of ROWS) { seat(m, 0.62, 0.76, z); seat(m, -0.79, 0.42, z); }
  m.mat(M.BRUSHED, 0xe6e6e0, { r: 0.7 }); for (const x of [-0.42, 0.18]) { m.beam([x, CEIL - 0.26, -e + 0.3], [x, CEIL - 0.26, e - 0.5], 0.032); for (const z of [-3, -1.5, 0, 1.5, 3]) m.beam([x, CEIL - 0.26, z], [x, CEIL, z], 0.022); } for (const [x, z] of [[0.62, 2.5], [0.62, -2.42], [-0.42, 2.5]]) m.beam([x, FLOOR, z], [x, CEIL, z], 0.038);
  for (const x of [-0.42, 0.18]) for (let z = -2.6; z < 2.8; z += 0.52) { m.mat(M.RUBBER, 0x9a5a34); m.beam([x, CEIL - 0.28, z], [x, CEIL - 0.45, z], 0.028, 0.012); m.mat(M.PAINT, 0xf3ead0, { r: 0.7 }); m.push().move(x, CEIL - 0.52, z).rotX(Math.PI / 2); m.torus(0, 0, 0, 0.066, 0.011, 10, 5); m.pop(); }
  for (const z of FANS) { m.mat(M.PAINT, 0x4b7f78, { r: 0.7 }); m.cyl(-0.12, CEIL - 0.2, z, 0.07, 0.09, 0.2, 10); m.mat(M.STEEL, 0xd5dad4); for (const [r, y] of [[0.26, 0.24], [0.17, 0.31]]) m.torus(-0.12, CEIL - y, z, r, 0.007, 16, 4); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; m.beam([-0.12 + Math.cos(a) * 0.26, CEIL - 0.24, z + Math.sin(a) * 0.26], [-0.12, CEIL - 0.33, z], 0.007); } }
  m.mat(M.PAINT, 0xfff3d6, { r: 1, e: 0.3, night: 1 }); for (const z of [-2.3, 0.75, 2.55]) m.box(0.72, CEIL - 0.07, z, 0.05, 0.04, 0.95);
  // running gear
  m.mat(M.STEEL, 0x30343c); for (const z of [-2.55, 2.55]) { m.box(0, 0.16, z, 1.7, 0.24, 1.9); for (const s of [-1, 1]) { m.box(s * 0.92, 0.2, z, 0.08, 0.2, 2.1); for (const d of [-0.62, 0.62]) { m.push().move(s * 0.78, 0.33, z + d).rotZ(Math.PI / 2); m.mat(M.BRUSHED, 0x7d8288); m.cyl(0, -0.05, 0, 0.33, 0.33, 0.1, 16); m.pop(); m.mat(M.STEEL, 0x30343c); } } }
  P(0x16406f); for (const s of [-1, 1]) m.box(s * (W - 0.03), 0.3, 0, 0.03, 0.17, 3.0);
  if (front) {
    m.mat(M.PAINT, WHITE, { r: 0.8 }); for (const y of [0.98, 1.16]) for (const s of [-1, 1]) { m.beam([s * 0.7, y + 0.27, HALF + 0.028], [0, y - 0.12, HALF + 0.028], 0.02, 0.07); m.beam([s * (W + 0.012), y + 0.46, e], [s * 0.735, y + 0.28, HALF + 0.012], 0.03, 0.07); }
    m.push().move(0, 1.31, HALF + 0.03).rotX(Math.PI / 2); m.mat(M.BRUSHED, 0xf0f0ea, { r: 0.7 }); m.cyl(0, -0.03, 0, 0.17, 0.15, 0.09, 18); m.mat(M.PAINT, 0xfff2cc, { r: 0.5, e: 0.7, night: 1 }); m.cyl(0, 0.055, 0, 0.13, 0.13, 0.015, 18); m.pop();
    m.mat(M.STEEL, 0x3b4048); for (let k = 0; k < 9; k++) m.beam([-0.8 + k * 0.2, 0.34, HALF + 0.1], [-0.8 + k * 0.2, 0.12, HALF + 0.42], 0.025); m.beam([-0.86, 0.12, HALF + 0.42], [0.86, 0.12, HALF + 0.42], 0.04); m.mat(M.STEEL, 0xb8c0c2); for (let k = 0; k < 6; k++) m.beam([-0.66 + k * 0.115, SILL + 0.04, HALF + 0.03], [-0.66 + k * 0.115, HEAD, HALF + 0.03], 0.01); for (let k = 0; k < 7; k++) m.beam([-0.7, SILL + 0.1 + k * 0.125, HALF + 0.032], [-0.03, SILL + 0.1 + k * 0.125, HALF + 0.032], 0.01);
    P(0x3d6a5c); m.cyl(-0.2, FLOOR, HALF - 0.42, 0.16, 0.16, 1.04, 12); m.mat(M.BRUSHED, 0xe8c877, { r: 0.6 }); m.cyl(-0.2, FLOOR + 1.04, HALF - 0.42, 0.17, 0.14, 0.06, 12); P(0xc22a2a); m.torus(0.42, FLOOR + 1.08, HALF - 0.45, 0.17, 0.018, 18, 6); m.mat(M.STEEL, 0x565c64); for (const [x, z] of [[1, 0], [0, 1]]) m.beam([0.42 - x * 0.17, FLOOR + 1.08, HALF - 0.45 - z * 0.17], [0.42 + x * 0.17, FLOOR + 1.08, HALF - 0.45 + z * 0.17], 0.018); m.mat(M.STEEL, 0x565c64); m.beam([0.42, FLOOR, HALF - 0.45], [0.42, FLOOR + 1.08, HALF - 0.45], 0.05); m.push().move(0.12, FLOOR + 1.12, HALF - 0.2).rotX(-1.1); m.mat(M.BRUSHED, 0xe8c877, { r: 0.5 }); m.cyl(0, -0.03, 0, 0.1, 0.1, 0.05, 18); m.mat(M.PAINT, 0xf5efdc, { e: 0.2, night: 1 }); m.cyl(0, 0.021, 0, 0.085, 0.085, 0.008, 18); m.mat(M.PAINT, 0x23262b); for (let q = 0; q <= 8; q++) { const a = -2.2 + (4.4 * q) / 8; m.beam([Math.sin(a) * 0.062, 0.03, Math.cos(a) * 0.062], [Math.sin(a) * 0.078, 0.03, Math.cos(a) * 0.078], 0.005, 0.002); } m.pop(); m.mat(M.STEEL, 0x30343c); m.beam([0.12, FLOOR + 0.6, HALF - 0.12], [0.12, FLOOR + 1.1, HALF - 0.17], 0.04);
    m.mat(M.BRUSHED, 0xe6e6e0); m.beam([-W + 0.1, FLOOR + 0.95, HALF - 1.42], [0.36, FLOOR + 0.95, HALF - 1.42], 0.03);
    m.mat(M.WOOD, 0x8a6a48); m.box(0, CEIL + 0.47, -0.4, 0.5, 0.08, 1.0); m.mat(M.STEEL, 0x4c525a); m.cyl(0, CEIL + 0.55, -0.4, 0.12, 0.08, 0.16, 10); m.tube([[0, CEIL + 0.7, -0.4], POLE_TIP], [0.034, 0.02], 7); m.mat(M.BRUSHED, 0xd9a860); m.sphere(...POLE_TIP, 0.06, 8, 5); m.mat(M.RUBBER, 0xb8a27a); m.beam([0, 5.0, -3.85], [0.3, 1.9, -HALF - 0.06], 0.012);
  } else { m.mat(M.PAINT, 0xff2a16, { r: 0.6, e: 0.36, night: 1 }); m.box(0.5, 1.2, -HALF - 0.03, 0.13, 0.13, 0.04, { c: true }); }
  return m;
}
// the driver: at the controller, or beside it with his hands behind his back
export function motorman(idle) { const m = new Mesh(); person(m, { hip: [0, 0.9, 0], chest: [0, 1.28, 0.02], head: [0, 1.6, 0.05], hands: idle ? [[0.1, 0.92, -0.2], [-0.1, 0.92, -0.2]] : [[0.2, 1.05, 0.38], [-0.14, 1.05, 0.38]], knees: [[0.1, 0.5, 0.03], [-0.1, 0.5, 0.03]], feet: [[0.1, 0.09, 0], [-0.1, 0.09, 0]] }); return m; }
// the brass handle on the controller; it turns about its own y axis
export function handle() { const m = new Mesh(); m.mat(M.BRUSHED, 0xe8c877, { r: 0.5 }); m.cyl(0, 0, 0, 0.035, 0.03, 0.09, 10); m.beam([0, 0.07, -0.05], [0, 0.07, 0.2], 0.028, 0.02); m.mat(M.WOOD, 0x4a2f22); m.cyl(0, 0.08, 0.18, 0.02, 0.024, 0.09, 10); return m; }
// his own forearm: the hand at the origin, the sleeve along +z
export function arm() { const m = new Mesh(); m.mat(M.PAINT, 0x9a6242, { r: 0.8 }); m.push().scale(1, 0.8, 1.15); m.sphere(0, 0, 0, 0.043, 10, 7); m.pop(); for (let k = 0; k < 4; k++) m.beam([(k - 1.5) * 0.02, 0.004, -0.03], [(k - 1.5) * 0.021, -0.034, -0.052], 0.016); m.tube([[0, 0, 0.02], [0, -0.004, 0.12], [0, -0.01, 0.25]], [0.028, 0.034, 0.042], 8); m.mat(M.FABRIC, 0xffffff, { tint: 'A' }); m.tube([[0, -0.008, 0.21], [0, -0.012, 0.46]], [0.052, 0.066], 9); return m; }
export const NOTCH = [-0.2, FLOOR + 1.1, HALF - 0.42], WHEEL = [0.42, FLOOR + 1.08, HALF - 0.45];
export const FANS = [-1.9, 1.35], POLE_TIP = [0, 5.32, -4.3];
export function fanBlades() { const m = new Mesh(); m.mat(M.PAINT, 0xbfd6cf, { r: 0.8 }); for (let k = 0; k < 4; k++) { m.push().rotY((k * Math.PI) / 2).move(0.13, 0, 0).rotX(0.35); m.box(0, 0, 0, 0.18, 0.008, 0.09, { c: true }); m.pop(); } return m; }
export function sitter() { const m = new Mesh(); person(m, { hip: [0, 0.54, 0], chest: [0, 0.93, -0.08], head: [0, 1.25, -0.03], hands: [[0.12, 0.62, 0.3], [-0.12, 0.62, 0.3]], knees: [[0.11, 0.52, 0.42], [-0.11, 0.52, 0.42]], feet: [[0.11, 0.09, 0.42], [-0.11, 0.09, 0.42]] }, { pant: 0x57504e }); return m; } // sits on a bench, seat 0.45 above y = 0
