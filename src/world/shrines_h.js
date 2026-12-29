// How tall the plain body of a neighbourhood shrine is: the models and the collision world must agree.
const ihash = (a, b) => { let h = (Math.imul(a, 1664525) + Math.imul(b, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
// height of the solid body, shared with the collision world: [kind, front, depth, seed] -> metres
export const bodyH = (k, w, d, n) => { const A = w * d, r = (ihash(n, 3) & 255) / 255; return k === 0 ? (A < 14 ? 2.5 : A < 45 ? 3.1 + r * 0.5 : 3.8 + r * 1.2) : k === 1 ? (A < 90 ? 4.4 : A < 300 ? 7.6 + r : 10.8 + r) : k === 2 ? Math.min(9.5, 5 + Math.min(w, d) * 0.28) : A < 60 ? 3.6 : 6.4; };
