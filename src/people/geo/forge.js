// Turns a recipe (body, face, hair, list of garments) into one finished mesh at a level of detail.
//   lod 2: close-ups and the hero, 1: up to about 25 m, 0: the crowd in the distance
import { Surf, Cage } from './kit.js';
import { BODIES } from '../rig.js';
import { headSurf } from './head.js';
import { hairSurf, hairShade } from './hairstyles.js';
import { PARTS } from './parts.js';
import { round, press } from './drape.js';
import { addProp } from './props.js';

export function forge(r, lod) {
  const s = new Surf(), body = r.body || 'man', b = BODIES[body]; const x = { body, b, k: b.h / 1.73, lod, info: {}, r, s, cage(f, level = lod, post, fit) { const M = fit && lod ? round(x, fit) : null, c = new Cage(); f(c); const q = c.surf(Math.max(0, level), post); if (M) press(q, M, (fit.gap ?? 0.004) * x.k); s.add(q); } };
  if (r.face !== null) s.add(headSurf(body, r.face || 'man', lod)); let shade = null; if (r.hair) { const h = hairSurf(body, r.hair, lod); if (lod === 2) shade = hairShade(body, h); s.add(h); }
  for (const [n, o] of r.wear || []) { const p = PARTS[n]; if (!p) { console.warn('people: no garment', n); continue; } p(x, o || {}); }
  if (r.hold) for (const n of [].concat(r.hold)) addProp(x, n);
  return { pack: s.pack(), shade };
}
// a prop alone, in the rest pose of a body
export function forgeProp(name, body = 'man', lod = 2) { const s = new Surf(), b = BODIES[body], x = { body, b, k: b.h / 1.73, lod, info: {}, r: {}, s, cage(f, level = lod) { const c = new Cage(); f(c); s.add(c.surf(Math.max(0, level))); } }; const p = addProp(x, name); return p ? { pack: s.pack(), prop: p } : null; }
