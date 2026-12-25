// A list that can be used three ways: foods.map(...), foods.egg_roll, foods.get('egg_roll').
// `alias` maps other names people may use for the same thing.
export function catalog(rows, alias = {}) {
  const L = rows.slice(), by = new Map(); for (const r of L) by.set(r.id, r); for (const k in alias) if (by.has(alias[k])) by.set(k, by.get(alias[k]));
  const hide = (k, v) => { if (!(k in L)) Object.defineProperty(L, k, { value: v, enumerable: false }); };
  for (const [k, r] of by) hide(k, r);
  Object.defineProperty(L, 'get', { value: (id) => (id && typeof id === 'object' ? id : by.get(id) || null), enumerable: false });
  Object.defineProperty(L, 'has', { value: (id) => by.has(id), enumerable: false });
  Object.defineProperty(L, 'idOf', { value: (id) => { const r = by.get(id); return r ? r.id : null; }, enumerable: false });
  return L;
}
