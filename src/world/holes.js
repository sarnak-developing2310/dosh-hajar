// The potholes painted by the ground shader (worn() in surfaces_ground.js), found again on this side so that wheels can feel them.
//   holeAt(x, z, bad) → { x, z, r } or null: the hole, if any, of the 6.7 m square around the point      bad: 1 lanes, 0.6 small streets, 0.15 main roads
const fr = (v) => v - Math.floor(v);
export function hash12(x, y) { let a = fr(x * 0.1031), b = fr(y * 0.1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }
function hash22(x, y) { let a = fr(x * 0.1031), b = fr(y * 0.103), c = fr(x * 0.0973); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return [fr((a + b) * c), fr((a + c) * b)]; }
const S = 6.7;
export function holeAt(x, z, bad = 1) { const i = Math.floor(x / S), j = Math.floor(z / S); if (hash12(i + 41, j + 41) >= 0.05 + 0.1 * bad) return null; const h = hash22(i, j); return { x: (i + 0.22 + 0.56 * h[0]) * S, z: (j + 0.22 + 0.56 * h[1]) * S, r: 0.17 + 0.3 * hash12(i + 9, j + 9) }; }
// how rough the ground is under a wheel: { amp 0..1, bad } from the kind of road
export function roughAt(g, x, z) { const n = g.roads && g.roads.near(x, z, { max: 20 }); if (!n || n.d > n.w / 2 + 0.3) return { amp: 0.8, bad: 0, on: false }; const c = n.c, w = n.e !== undefined && g.roads.wide ? g.roads.wide(n.e) : n.w; return { amp: c <= 2 ? 0.22 : c === 3 ? 0.42 : c === 4 ? 0.68 : 0.95, bad: c >= 4 ? 1 : c === 3 ? 0.6 : 0.15, on: n.d < w / 2 - 0.5 }; }
