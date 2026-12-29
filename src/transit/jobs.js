// Runs inside the city worker: stations and the line between them.
import { buildLow, buildTop, buildHigh } from './metro.js';
import { buildLocal } from './local.js';
import { layout, ways } from './metro.js';
import { waysLocal } from './local.js';
import { buildWay } from './way.js';
const KIND = { low: buildLow, top: buildTop, high: buildHigh, local: buildLocal, way: buildWay };
export const build = (C, { k, st }) => { const d = KIND[k](st); return d.data ? d.data() : d; };
// how passengers walk: from the platform up to the street, as points [x, z] in the station's own frame, with the ticket gate as a mark
export function paths(C, { k, st }) {
  if (k === 'local') return waysLocal(st).map((w) => ({ pf: w.pf, end: w.end || 0, pts: w.pts.slice().reverse() })); const G = layout(st), W = ways(st, G), O = [];
  for (const i of W.inn) { const f = G.F[i.f], o = W.out.filter((q) => q.e === i.e), b = G.bars.find((q) => q.e === i.e); if (!i.p || !o.length) continue; const a = G.above ? [f.x, f.zh + 1.3 * f.e] : [f.x, f.zl + 1.3 * f.e], x = G.above || f.w <= 3 ? f.x : f.x - f.w / 4, up = i.p.slice().reverse(); for (const g of o) if (g.out) { const S = st.gates[g.i], dn = g.out.slice().reverse(); O.push({ f: i.f, x: f.x, z: a[1], gate: S.r, bar: [i.e > 0 ? 'a' : 'b', b.z, b.x], pts: [[x, a[1]], ...up, null, ...dn, [S.v, S.u]] }); } } // null: through the gate, any lane
  return O;
}
