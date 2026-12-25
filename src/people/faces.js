// Faces as numbers: a style (whose face) plus an expression gives the 14 texels that face_glsl.js draws.
export const FACE_N = 14;
export const rgb = (h) => { const f = (v) => Math.pow(v / 255, 2.2); return [f((h >> 16) & 255), f((h >> 8) & 255), f(h & 255)]; };

// eye: [upper lid 3 points, inner corner], [lower lid 3 points, outer corner]; units are half eye widths
const EYE = {
  open: { up: [0.62, 0.92, 0.7], lo: [-0.42, -0.62, -0.44], inn: -0.2, out: -0.02, u: 0.172, v: 0.452, w: 0.1, lash: 0.13, iris: 0.52, fem: 0, fold: 1 },
  soft: { up: [0.62, 0.98, 0.76], lo: [-0.5, -0.66, -0.46], inn: -0.18, out: 0.06, u: 0.170, v: 0.456, w: 0.101, lash: 0.17, iris: 0.55, fem: 1, fold: 0.9 },
  big: { up: [0.66, 1.04, 0.84], lo: [-0.54, -0.70, -0.48], inn: -0.16, out: 0.08, u: 0.172, v: 0.448, w: 0.106, lash: 0.18, iris: 0.57, fem: 1, fold: 1 },
  wide: { up: [0.70, 1.08, 0.82], lo: [-0.56, -0.74, -0.52], inn: -0.14, out: 0.0, u: 0.170, v: 0.435, w: 0.104, lash: 0.14, iris: 0.6, fem: 0.2, fold: 0.6 },
  narrow: { up: [0.42, 0.64, 0.44], lo: [-0.34, -0.46, -0.34], inn: -0.12, out: -0.04, u: 0.166, v: 0.462, w: 0.09, lash: 0.15, iris: 0.45, fem: 0, fold: 1 },
  old: { up: [0.40, 0.58, 0.30], lo: [-0.36, -0.5, -0.4], inn: -0.1, out: -0.18, u: 0.166, v: 0.458, w: 0.088, lash: 0.115, iris: 0.44, fem: 0, fold: 1 },
  oldf: { up: [0.44, 0.66, 0.38], lo: [-0.4, -0.54, -0.42], inn: -0.12, out: -0.12, u: 0.168, v: 0.456, w: 0.09, lash: 0.13, iris: 0.47, fem: 0.45, fold: 1 },
  sharp: { up: [0.44, 0.80, 0.68], lo: [-0.42, -0.52, -0.3], inn: -0.2, out: 0.14, u: 0.168, v: 0.460, w: 0.098, lash: 0.16, iris: 0.5, fem: 0.7, fold: 1 },
  keen: { up: [0.5, 0.78, 0.6], lo: [-0.38, -0.54, -0.36], inn: -0.2, out: 0.06, u: 0.168, v: 0.458, w: 0.096, lash: 0.14, iris: 0.48, fem: 0, fold: 1 },
};
const BROW = {
  plain: { y: [1.22, 1.52, 1.18], t: 0.13, x: [-0.92, 1.24] }, thick: { y: [0.9, 1.13, 1.0], t: 0.15, x: [-0.88, 1.14] }, heavy: { y: [0.98, 1.24, 0.94], t: 0.21, x: [-1.02, 1.3] },
  fine: { y: [1.22, 1.56, 1.2], t: 0.075, x: [-0.82, 1.2] }, soft: { y: [1.16, 1.42, 1.16], t: 0.10, x: [-0.86, 1.14] }, old: { y: [1.16, 1.4, 0.98], t: 0.15, x: [-0.95, 1.3] }, bush: { y: [1.02, 1.32, 0.9], t: 0.24, x: [-1.0, 1.34] }, flat: { y: [1.02, 1.12, 1.06], t: 0.12, x: [-0.9, 1.16] },
};

// Whose face: eye and brow preset (e, b: changes to them), mw, mv mouth half width and height, lip strength, iris, ink (lashes and brows), lipc, blush, nose line,
// age 0..1, stub(ble), mark 1 red bindi 2 black bindi 3 red in the parting 4 clay 5 tilak, tooth 1 chipped 2 missing
export const STYLE = {
  arko: { eye: 'open', brow: 'thick', mw: 0.066, mv: 0.178, lip: 0.35, iris: 0x4a2c1a, ink: 0x1d1216, lipc: 0xb0675a, blush: 0.55, nose: 1 },
  titir: { eye: 'big', brow: 'soft', mw: 0.064, mv: 0.180, lip: 0.55, iris: 0x5a3418, ink: 0x201318, lipc: 0xb85a58, blush: 0.65, nose: 0.75, mark: 0, stud: 1 },
  ma: { eye: 'oldf', e: { up: [0.52, 0.78, 0.5], w: 0.094 }, brow: 'soft', mw: 0.070, mv: 0.182, lip: 0.45, iris: 0x46291a, ink: 0x2a1c20, lipc: 0xa65a50, blush: 0.4, nose: 0.85, age: 0.5 },
  kartik: { eye: 'old', brow: 'bush', mw: 0.074, mv: 0.172, lip: 0.2, iris: 0x4a3324, ink: 0xb8b0aa, lipc: 0x8f5a4a, blush: 0.25, nose: 1, age: 1, stub: 0.35, stubc: 1 },
  bablu: { eye: 'narrow', e: { up: [0.5, 0.74, 0.5], iris: 0.5 }, brow: 'heavy', mw: 0.084, mv: 0.166, lip: 0.35, iris: 0x3c2416, ink: 0x1c1214, lipc: 0x93503f, blush: 0.5, nose: 1, age: 0.35, stub: 0.2 },
  raja: { eye: 'keen', brow: 'thick', b: { y: [0.86, 1.2, 0.94] }, mw: 0.076, mv: 0.176, lip: 0.35, iris: 0x4a2a18, ink: 0x1a1114, lipc: 0xa0594b, blush: 0.35, nose: 1, stub: 0.28, tooth: 1 },
  nafisa: { eye: 'sharp', brow: 'soft', b: { y: [1.1, 1.44, 1.12] }, mw: 0.064, mv: 0.18, lip: 0.6, iris: 0x4e2f1c, ink: 0x1b1118, lipc: 0xb55560, blush: 0.5, nose: 0.75 },
  shibu: { eye: 'old', e: { up: [0.44, 0.66, 0.38] }, brow: 'old', mw: 0.074, mv: 0.174, lip: 0.25, iris: 0x402818, ink: 0x4a4446, lipc: 0x8a5545, blush: 0.25, nose: 1, age: 0.75, stub: 0.55, stubc: 1 },
  mashima: { eye: 'oldf', brow: 'fine', mw: 0.072, mv: 0.176, lip: 0.35, iris: 0x46301f, ink: 0x6a6266, lipc: 0xa86558, blush: 0.5, nose: 0.8, age: 0.8 },
  haradhan: { eye: 'narrow', e: { up: [0.44, 0.68, 0.40], out: -0.12 }, brow: 'bush', mw: 0.070, mv: 0.176, lip: 0.22, iris: 0x3e2a1c, ink: 0xa8a29e, lipc: 0x9a6252, blush: 0.25, nose: 1, age: 0.95 },
  bubai: { eye: 'wide', brow: 'flat', b: { y: [1.24, 1.42, 1.2], t: 0.1 }, mw: 0.066, mv: 0.182, lip: 0.4, iris: 0x4a2c1a, ink: 0x1d1216, lipc: 0xb86458, blush: 0.7, nose: 0.7, tooth: 2 },
  farhad: { eye: 'old', e: { out: -0.1 }, brow: 'bush', mw: 0.072, mv: 0.180, lip: 0.2, iris: 0x3f2c20, ink: 0xc8c2bc, lipc: 0x9a6252, blush: 0.35, nose: 1, age: 0.9 },
  // ---- generic faces for everyone else
  lad: { eye: 'open', brow: 'plain', mw: 0.068, mv: 0.178, lip: 0.32, iris: 0x3e2416, ink: 0x1b1114, lipc: 0xa86055, blush: 0.4, nose: 1 },
  lad2: { eye: 'keen', brow: 'flat', b: { t: 0.15 }, mw: 0.072, mv: 0.176, lip: 0.35, iris: 0x342014, ink: 0x1b1114, lipc: 0x9a564a, blush: 0.3, nose: 1, stub: 0.3 },
  man: { eye: 'narrow', brow: 'thick', mw: 0.076, mv: 0.174, lip: 0.3, iris: 0x38230f, ink: 0x1b1114, lipc: 0x96543f, blush: 0.3, nose: 1, age: 0.2, stub: 0.3 },
  man2: { eye: 'narrow', e: { out: -0.1 }, brow: 'heavy', mw: 0.080, mv: 0.172, lip: 0.3, iris: 0x38230f, ink: 0x1b1114, lipc: 0x8e4e3c, blush: 0.3, nose: 1, age: 0.4, stub: 0.15 },
  elder: { eye: 'old', brow: 'old', mw: 0.074, mv: 0.174, lip: 0.2, iris: 0x3c281a, ink: 0x8a8482, lipc: 0x935a4a, blush: 0.25, nose: 1, age: 0.9, stub: 0.2, stubc: 1 },
  girl: { eye: 'soft', brow: 'soft', mw: 0.062, mv: 0.180, lip: 0.55, iris: 0x4a2c1a, ink: 0x1d1216, lipc: 0xb4585a, blush: 0.6, nose: 0.75, mark: 2 },
  girl2: { eye: 'sharp', brow: 'fine', b: { t: 0.09 }, mw: 0.066, mv: 0.180, lip: 0.7, iris: 0x3e2416, ink: 0x1d1216, lipc: 0xa8424e, blush: 0.5, nose: 0.75 },
  woman: { eye: 'soft', e: { up: [0.54, 0.84, 0.62], w: 0.096 }, brow: 'fine', mw: 0.068, mv: 0.180, lip: 0.6, iris: 0x3e2416, ink: 0x1d1216, lipc: 0xa84a4a, blush: 0.45, nose: 0.8, mark: 1, age: 0.12 },
  matron: { eye: 'oldf', e: { up: [0.5, 0.76, 0.5], w: 0.093 }, brow: 'fine', b: { t: 0.09 }, mw: 0.072, mv: 0.176, lip: 0.5, iris: 0x3c2416, ink: 0x241619, lipc: 0xa04a42, blush: 0.45, nose: 0.85, mark: 1, age: 0.45 },
  granny: { eye: 'oldf', brow: 'fine', mw: 0.072, mv: 0.178, lip: 0.3, iris: 0x46301f, ink: 0x7a7276, lipc: 0xa06054, blush: 0.45, nose: 0.8, age: 1 },
  kid: { eye: 'wide', brow: 'flat', b: { y: [1.26, 1.4, 1.2], t: 0.1 }, mw: 0.064, mv: 0.184, lip: 0.4, iris: 0x40281a, ink: 0x1d1216, lipc: 0xb86458, blush: 0.75, nose: 0.65 },
  kidf: { eye: 'big', e: { v: 0.438 }, brow: 'soft', mw: 0.060, mv: 0.184, lip: 0.5, iris: 0x4a2c1a, ink: 0x1d1216, lipc: 0xb85a5a, blush: 0.75, nose: 0.6, mark: 2 },
};
// Expressions change the drawing by these amounts. open, lo: upper and lower lid; b0 b1 b2: brow heights (inner, middle, outer); corner: mouth corners up; mouth: how far open; mw: wider
export const EXPR = {
  calm: {},
  smile: { corner: 0.34, lo: 0.16, open: -0.05, b1: 0.06, blush: 0.15, mw: 0.08, teeth: 0 },
  grin: { corner: 0.5, mouth: 0.42, mw: 0.22, lo: 0.34, open: -0.10, b0: 0.08, b1: 0.16, b2: 0.05, blush: 0.25, teeth: 1, bow: 0.1 },
  laugh: { corner: 0.55, mouth: 0.95, mw: 0.26, open: -1.0, lo: -0.2, arc: 1, b0: 0.16, b1: 0.3, b2: 0.08, blush: 0.45, teeth: 0.8, bow: 0 },
  sad: { corner: -0.34, open: -0.20, lo: 0.05, b0: 0.42, b1: 0.10, b2: -0.16, mw: -0.10, gy: -0.12, shine: 1.2, out: -0.08 },
  worried: { corner: -0.20, mouth: 0.10, open: 0.02, b0: 0.36, b1: 0.12, b2: -0.10, mw: -0.06, iris: -0.05, teeth: 0 },
  surprised: { mouth: 0.95, mw: -0.40, corner: -0.12, open: 0.22, lo: -0.12, iris: -0.16, b0: 0.42, b1: 0.55, b2: 0.36, teeth: 0.2, bow: 0.1 },
  shy: { corner: 0.18, open: -0.24, lo: 0.10, gx: 0.26, gy: -0.24, b0: 0.24, b1: 0.10, b2: -0.05, blush: 0.75, mw: -0.14 },
  tired: { corner: -0.12, open: -0.46, lo: 0.0, b0: 0.10, b1: -0.05, b2: -0.12, gy: -0.10, shine: 0.6, bags: 0.6 },
  angry: { corner: -0.30, open: -0.18, lo: 0.18, b0: -0.36, b1: -0.12, b2: 0.12, mw: -0.04, teeth: 0.4, bow: 0.2, out: 0.06, iris: -0.06 },
  closed: { open: -1, corner: 0.10, b1: 0.04, arc: -1 },
};
export function faceRow(st, ex = {}, o = {}, out = new Float32Array(FACE_N * 4), at = 0) {
  const s = typeof st === 'string' ? STYLE[st] : st, e = { ...EYE[s.eye || 'open'], ...(s.e || {}) }, b = { ...BROW[s.brow || 'plain'], ...(s.b || {}) }, x = typeof ex === 'string' ? EXPR[ex] || {} : ex; const g = (k, d = 0) => x[k] ?? d;
  const open = Math.max(0, 1 + g('open')) * (1 - (o.blink || 0)), arc = Math.max(0, 1 - open * 3) * g('arc'), lo = e.lo.map((v, i) => (v * (1 - g('lo'))) * (arc > 0 ? 1 - arc : 1) + (arc > 0 ? arc * [0.42, 0.56, 0.42][i] : 0)), up = e.up.map((v, i) => { const shut = lo[i] * (arc > 0 ? 1 : 0.62) - 0.02 + (arc > 0 ? 0.03 : 0); return shut + (v - shut) * open; }); if (open < 0.4 && !(arc > 0)) { const t = 1 - open / 0.4; for (let i = 0; i < 3; i++) lo[i] += (lo[i] * 0.62 - 0.03 - lo[i]) * t; }
  const put = (i, a, b2, c, d) => { const k = at + i * 4; out[k] = a; out[k + 1] = b2; out[k + 2] = c; out[k + 3] = d; };
  put(0, up[0], up[1], up[2], e.inn); put(1, lo[0], lo[1], lo[2], e.out + g('out')); put(2, e.u, e.v, e.w, e.lash); put(3, e.iris * (1 + g('iris')), (o.gx || 0) + g('gx'), (o.gy || 0) + g('gy'), e.fem);
  put(4, b.y[0] + g('b0'), b.y[1] + g('b1'), b.y[2] + g('b2'), b.t); put(5, b.x[0], b.x[1], s.browA ?? 1, e.fold); put(6, s.mv ?? 0.184, (s.mw ?? 0.078) * (1 + g('mw')), g('corner', 0.08), o.mouth ?? g('mouth')); put(7, g('bow', 0.6), g('teeth', 0.5), s.tooth || 0, g('skew') + (o.skew || 0));
  put(8, (s.blush ?? 0.4) + g('blush'), s.nose ?? 1, Math.min(1, (s.age || 0) + g('bags') * 0.4), s.stub || 0); put(9, ...rgb(s.iris), g('shine', 1)); put(10, ...rgb(s.ink), 0); put(11, ...rgb(s.lipc), s.lip ?? 0.35); put(12, s.mark || 0, o.hair || 0, s.stubc || 0, s.stud || 0); put(13, ...rgb(s.markc || 0xb01020), 0); return out;
}
