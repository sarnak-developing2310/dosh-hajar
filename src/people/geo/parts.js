// The wardrobe: every garment and carried thing as a function that adds its cages to a person.
//   x: { body, b (measures), k (scale to the 1.73 m man), lod, info (shared facts such as the shape of the outer garment), cage(fn, level) }
import { MAT, pal, lerp, smooth } from './kit.js';
import { arm, leg, foot } from './body.js';
import { top, trousers, collar, neckBand } from './clothes.js';
import { watch, jhola } from './wear.js';
import { FL } from './folds.js';
import { WARD } from './wardrobe.js';
import * as H from './heads.js';
import { BITS } from './bits.js';

const M = { a: MAT.CLOTHA, b: MAT.CLOTHB, c: MAT.CLOTHC, d: MAT.CLOTHD }; const mat = (s, f) => [M[s || 'a'], f, 1, 0];
const both = (f) => { f(1); f(-1); };
export const PARTS = {
  ...WARD, ...BITS,
  glasses(x, o) { H.glasses(x, o); }, moustache(x, o) { H.moustache(x, o); }, beard(x, o) { H.beard(x, o); }, topi(x, o) { H.topi(x, o); }, cap(x, o) { H.cap(x, o); }, helmet(x, o) { H.helmet(x, o); }, headpad(x, o) { H.headpad(x, o); }, turban(x, o) { H.turban(x, o); }, monkeycap(x, o) { H.monkeycap(x, o); },
  // bare arms from the end of the sleeve; `from` in metres along a 0.52 m arm
  arms(x, o) { both((s) => x.cage((c) => arm(c, x.b, s, (o.from ?? 0.1) * x.k, { ...o, lod: x.lod }))); },
  legs(x, o) { both((s) => x.cage((c) => leg(c, x.b, s, (o.from ?? 0.09) * x.k, (o.to ?? 0.7) * x.k))); },
  feet(x, o) { const q = { ...o, lod: x.lod }; if (o.col) { if (o.kind === 'chappal') q.sole = q.sole || o.col; else q.up = q.up || o.col; } both((s) => x.cage((c) => { foot(c, x.b, s, o.kind || 'bare', q); if (o.socks) leg(c, x.b, s, 0.085 * x.k, (o.socks > 1 ? 0.36 : 0.19) * x.k, { mat: [MAT.PLAIN, pal('white'), 1, 0], add: 0.003 }); })); },
  // shirts, T-shirts, kurtas
  tee(x, o) { x.cage((c) => { const R = top(c, x.body, { hem: 0.875 * x.k, ease: 0.012, drape: 0.65, sleeve: { len: 0.19 * x.k, r0: 0.068, r1: 0.066 }, mat: mat(o.slot, FL.TEE), matS: mat(o.slot, FL.SLEEVE), ...o }); x.info.hang = x.info.hang || R.hang; neckBand(c, x.body, R, { mat: mat(o.slot, 0) }); }); },
  openShirt(x, o) { x.cage((c) => { const R = top(c, x.body, { hem: 0.80 * x.k, ease: 0.03, drape: 0.92, flare: 0.06, tail: (a) => (0.035 * Math.sin(a) ** 2 - 0.012) * x.k, open: { top: 0.30, hem: 0.62 }, sleeve: { len: 0.30 * x.k, r0: 0.078, r1: 0.066, roll: 0.045 }, mat: mat(o.slot, FL.SHIRT), matS: mat(o.slot, FL.SLEEVE), ...o }); x.info.hang = R.hang; collar(c, x.body, R, { lay: 0.7, mat: mat(o.slot, 0) }); }); },
  jeans(x, o) { x.cage((c) => { trousers(c, x.body, { hem: 0.105 * x.k, cuff: 0.04, mat: mat(o.slot || 'c', FL.JEANS), matH: mat(o.slot || 'c', FL.HIP), ...o }); }); },
  watch(x, o) { if (x.lod) x.cage((c) => watch(c, x.body, o.side || 1, o)); },
  jhola(x, o) { jhola(x, o.side || -1, o); },
};
void lerp; void smooth; void pal;
