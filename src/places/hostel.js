// The front of the youth hostel at Moulali: porch, sign, the counter and the man who fills in the form. The rooms upstairs are
// not built yet; the map's own house stands behind. Local frame: +z looks at the lane, z = 0 is the house wall.
import { Cell, M } from '../world/cell.js';
import * as P from './props.js';
export const HOSTEL = { x: 627.56, z: 177.2, yaw: 1.302 };

export function buildHostel() {
  const c = new Cell({ id: 'youth_moulali', ...HOSTEL, y: 0, range: 120 }), G = 0.17, cream = 0xf2dca6, green = 0x2f7a5c, red = 0x9c3b34, H = 3.12;
  c.mat(M.PAINT, 0xa8483c, { r: 0.55 }); c.box(0, -0.25, 1.4, 5.6, G + 0.25, 2.9); c.soft(() => { c.mat(M.PAINT, 0xd9cdb4, { r: 1 }); c.box(0, G - 0.06, 2.86, 5.62, 0.065, 0.06); c.box(1.2, -0.05, 3.0, 2.0, 0.13, 0.34); });
  // the wall of the porch, with the way in on the right
  c.mat(M.PLASTER, cream, { r: 1 }); c.box(-1.15, G, 0.5, 3.1, H - G, 0.16); c.box(2.4, G, 0.5, 0.8, H - G, 0.16); c.box(1.2, G + 2.3, 0.5, 1.6, H - G - 2.3, 0.16);
  c.soft(() => {
    c.mat(M.PAINT, red, { r: 1 }); c.box(-1.15, G, 0.585, 3.1, 0.9, 0.02); c.box(2.4, G, 0.585, 0.8, 0.9, 0.02); c.mat(M.PAINT, 0xf6e7c0); c.box(-1.15, G + 0.9, 0.59, 3.1, 0.05, 0.03); c.box(2.4, G + 0.9, 0.59, 0.8, 0.05, 0.03);
    // stairs going up into the dark, a green folding gate pushed to one side
    c.mat(M.PAINT, 0x3a3340, { r: 1 }); c.box(1.2, G, 0.06, 1.6, 2.3, 0.04); for (let k = 0; k < 4; k++) { c.mat(M.PAINT, [0xb8584a, 0xa84e42, 0x8a4440, 0x5e363c][k], { r: 0.6 }); c.box(1.2, G, 0.98 - k * 0.17, k ? 1.5 : 1.56, 0.17 * (k + 1), 0.18); }
    c.mat(M.PAINT, green, { r: 0.9 }); for (let k = 0; k < 7; k++) c.box(0.46 + k * 0.045, G, 0.44, 0.02, 2.26, 0.035); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) c.beam([0.46, G + 0.2 + k * 0.36 + (s > 0 ? 0 : 0.2), 0.42], [0.74, G + 0.2 + k * 0.36 + (s > 0 ? 0.2 : 0), 0.42], 0.012); c.box(1.2, G + 2.27, 0.5, 1.66, 0.05, 0.1);
    // window behind the clerk: green shutters, folded back, and the dormitory's towels
    c.mat(M.PAINT, 0x4a5a6a, { r: 0.5 }); c.box(-1.25, G + 1.25, 0.59, 0.95, 1.05, 0.02); c.mat(M.PAINT, green); for (const s of [-1, 1]) { c.box(-1.25 + s * 0.74, G + 1.22, 0.62, 0.48, 1.12, 0.03); for (let k = 0; k < 9; k++) c.box(-1.25 + s * 0.74, G + 1.28 + k * 0.115, 0.645, 0.4, 0.03, 0.02); } c.box(-1.25, G + 2.3, 0.62, 1.05, 0.05, 0.06); c.box(-1.25, G + 1.2, 0.64, 1.05, 0.05, 0.1); c.mat(M.STEEL, 0x3c4148); for (let k = 0; k < 6; k++) c.box(-1.62 + k * 0.148, G + 1.25, 0.61, 0.014, 1.05, 0.014);
  });
  // canopy on two posts
  c.mat(M.PAINT, 0xf6e7c0, { r: 1 }); for (const x of [-2.55, 2.55]) c.box(x, G, 2.6, 0.2, H - G, 0.2); c.soft(() => { c.mat(M.PAINT, red); for (const x of [-2.55, 2.55]) c.box(x, G, 2.6, 0.225, 0.5, 0.225); c.mat(M.PAINT, 0xf1e4c6, { r: 1 }); c.box(0, H, 1.55, 5.7, 0.13, 2.75); c.mat(M.PAINT, green); c.box(0, H + 0.02, 2.94, 5.72, 0.09, 0.03); c.mat(M.STEEL, 0x596068); for (const x of [-1.9, 1.9]) c.beam([x, H + 0.12, 2.3], [x, H + 0.85, 2.72], 0.03); });
  c.board({ x: 0, y: H + 0.52, z: 2.8, w: 4.7, h: 0.74, glow: 0.3, night: true, range: 110, art: { bg: '#1f4e9c', border: '#f5e6b8', style: 'paint', lines: [{ t: 'রাজ্য যুব আবাস, মৌলালি', s: 0.54, y: 0.36, w: 800, c: '#fff3d0', f: 'serif' }, { t: 'STATE YOUTH HOSTEL · MOULALI', s: 0.23, y: 0.79, w: 600, c: '#f5c518' }] } });
  // the counter: green, with a wooden top worn pale in the middle
  c.mat(M.PAINT, 0x3f8a66, { r: 1.1 }); c.box(-1.2, G, 1.62, 1.9, 0.98, 0.46);
  c.soft(() => {
    c.mat(M.PAINT, 0x347556); for (let k = 0; k < 4; k++) c.box(-1.9 + k * 0.467, G + 0.14, 1.856, 0.4, 0.72, 0.014); c.mat(M.WOOD, 0xa8713f); c.box(-1.2, G + 0.98, 1.64, 2.04, 0.045, 0.62);
    c.at(-1.2, G + 1.025, 1.6, () => {
      c.mat(M.PAINT, 0xb8322f); c.box(-0.05, 0, 0.02, 0.62, 0.012, 0.4); c.mat(M.PAINT, 0xfbf3dc); c.box(-0.2, 0.012, 0.02, 0.29, 0.02, 0.37); c.box(0.1, 0.012, 0.02, 0.29, 0.016, 0.37); c.mat(M.PAINT, 0x6f86b8); for (let k = 0; k < 7; k++) c.box(-0.2, 0.033, -0.12 + k * 0.045, 0.24, 0.001, 0.005); c.mat(M.PAINT, 0x1f4e9c); c.beam([0.02, 0.045, 0.12], [0.16, 0.05, 0.02], 0.008);
      c.at(0.62, 0, 0.1, () => { c.mat(M.BRUSHED, 0xe0b04a, { r: 0.6 }); c.cyl(0, 0, 0, 0.055, 0.06, 0.012, 14); c.lathe([[0.052, 0.014], [0.046, 0.04], [0.026, 0.056], [0, 0.06]], { seg: 14 }); c.cyl(0, 0.058, 0, 0.008, 0.008, 0.016, 8); });
      c.at(-0.72, 0, -0.02, () => P.bookPile(c, 4, 5, 0.2, 0.28)); c.at(0.78, 0, -0.12, () => { c.mat(M.PAINT, 0x7fb09a); c.bbox(0, 0, 0, 0.19, 0.07, 0.17, 0.02); c.bbox(0, 0.08, 0, 0.23, 0.035, 0.05, 0.015); });
      c.at(0.42, 0, -0.1, () => P.claycup(c));
    });
    c.at(0, H - 0.03, 1.5, () => P.tube(c, 1.2, 0.9));
  });
  // a bench for those who wait, plants in paint tins, keys on their board, what the day has free
  c.push().move(2.05, G, 1.55).rotY(-Math.PI / 2); P.bench(c, 1.5, 0.42, 0x2f78b8); c.pop(); c.soft(() => { c.at(-2.5, G, 2.18, () => P.pot(c, 0x3f8f4a, 1.1)); c.at(2.45, G, 0.78, () => P.pot(c, 0x4f9a48, 0.9)); c.at(1.75, 0, 3.0, () => {}); });
  c.board({ x: -2.35, y: G + 1.72, z: 0.62, w: 0.5, h: 0.68, range: 30, art: { bg: '#23302b', border: '#8a5a36', style: 'chalk', lines: [{ t: 'আজ খালি', s: 0.17, y: 0.18, w: 800, c: '#fff6d8' }, { t: '১২টি শয্যা', s: 0.16, y: 0.42, c: '#f5c518' }, { t: 'এক রাত', s: 0.12, y: 0.66, c: '#d9efe0' }, { t: '₹ ২৩৬', s: 0.2, y: 0.85, w: 800, c: '#fff6d8' }] } });
  c.board({ x: 2.4, y: G + 1.7, z: 0.6, w: 0.52, h: 0.66, range: 26, art: { bg: '#fbf6ea', border: '#1f4e9c', style: 'enamel', lines: [{ t: 'নিয়ম', s: 0.17, y: 0.16, w: 800, c: '#b8322f' }, { t: 'ফটক বন্ধ রাত ১১টা', s: 0.1, y: 0.42, c: '#1b2340' }, { t: 'বেরোবেন বেলা ১০টায়', s: 0.1, y: 0.62, c: '#1b2340' }, { t: 'Gate shuts 11 pm', s: 0.09, y: 0.83, c: '#1f4e9c' }] } });
  c.lamp(0, H - 0.35, 1.6, 6.5, [2.3, 2.4, 2.2], { on: 'night' }); c.lamp(1.2, 1.9, 0.3, 1.8, [1.6, 1.1, 0.55], { on: 'always' });
  c.anchor('desk', -1.2, G, 1.08, 0); c.anchor('counter', -0.95, G, 2.25, Math.PI); c.anchor('bench', 2.05, G, 1.55, -Math.PI / 2); c.anchor('stairs', 1.2, G, 1.15, Math.PI);
  return c.data();
}
