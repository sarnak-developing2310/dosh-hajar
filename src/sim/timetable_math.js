// Small tools shared by the timetable files: a measured path, a smooth run from stop to stop, seeded numbers. Owner: routes.

// ---- a path that can be asked for the place at any distance. Points are [x, z] or [x, z, y]; it goes straight on beyond both ends.
export class Track {
  constructor(p) {
    const n = (this.n = p.length); this.x = new Float64Array(n); this.y = new Float64Array(n); this.z = new Float64Array(n); this.c = new Float64Array(n);
    for (let i = 0; i < n; i++) { this.x[i] = p[i][0]; this.z[i] = p[i][1]; this.y[i] = p[i][2] || 0; if (i) this.c[i] = this.c[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1]); }
    this.len = this.c[n - 1];
  }
  // which piece holds metre s
  find(s) { const c = this.c; let a = 0, b = this.n - 2; while (a < b) { const m = (a + b + 1) >> 1; if (c[m] <= s) a = m; else b = m - 1; } return a; }
  at(s, out) { const i = this.find(s), l = this.c[i + 1] - this.c[i] || 1e-6, u = (s - this.c[i]) / l; out.x = this.x[i] + (this.x[i + 1] - this.x[i]) * u; out.z = this.z[i] + (this.z[i + 1] - this.z[i]) * u; const w = u < 0 ? 0 : u > 1 ? 1 : u; out.y = this.y[i] + (this.y[i + 1] - this.y[i]) * w; return out; }
}

// ---- a run between two halts. Speed rises along an S-curve, stays level, and falls along an S-curve, so nothing jerks.
// a and b are the mean rates of speeding up and braking (m/s per second); k(a, b) sums them up for the formulas below.
export const ramp = (a, b) => (1 / a + 1 / b) / 2;
// shortest time for L metres when the speed may not pass v
export const runTime = (L, v, k) => (L >= k * v * v ? L / v + k * v : 2 * Math.sqrt(k * L));
// top speed of a run of L metres in T seconds
export const runSpeed = (L, T, k) => { const q = T * T - 4 * k * L; return q > 0 ? (T - Math.sqrt(q)) / (2 * k) : (2 * L) / T; };
// where the run is after u seconds: out.d metres done, out.v speed, out.a rate of change
export function runAt(L, T, u, a, b, out) {
  const k = ramp(a, b), V = runSpeed(L, T, k); let ta = V / a, tb = V / b; if (ta + tb > T) { const f = T / (ta + tb); ta *= f; tb *= f; }
  if (u <= 0) { out.d = 0; out.v = 0; out.a = 0; } else if (u >= T) { out.d = L; out.v = 0; out.a = 0; } else if (u < ta) { const q = u / ta; out.d = V * ta * q * q * q * (1 - q / 2); out.v = V * q * q * (3 - 2 * q); out.a = (V * 6 * q * (1 - q)) / ta; } else if (u > T - tb) { const q = (T - u) / tb; out.d = L - V * tb * q * q * q * (1 - q / 2); out.v = V * q * q * (3 - 2 * q); out.a = (-V * 6 * q * (1 - q)) / tb; } else { out.d = V * (ta / 2 + u - ta); out.v = V; out.a = 0; }
  return out;
}
// the moment (seconds after the start) at which a run has done d metres
export function runWhen(L, T, d, a, b) { if (d <= 0) return 0; if (d >= L) return T; const o = {}; let lo = 0, hi = T; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (runAt(L, T, m, a, b, o).d < d) lo = m; else hi = m; } return (lo + hi) / 2; }

// ---- seeded numbers 0..1: the same question always gets the same answer
export function rnd(a, b = 0, c = 0) { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b) ^ Math.imul((c | 0) + 0x165667b1, 0xc2b2ae35)) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
export const seedOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };

export const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// '27:20' -> seconds
export const sec = (s) => { if (typeof s === 'number') return s; const [h, m] = s.split(':'); return h * 3600 + m * 60; };
export const slab = (km, table) => { for (const [upto, rs] of table) if (km <= upto + 1e-6) return rs; return table[table.length - 1][1]; };
// first index in a sorted array whose value is >= v
export function lower(arr, v, n = arr.length) { let a = 0, b = n; while (a < b) { const m = (a + b) >> 1; if (arr[m] < v) a = m + 1; else b = m; } return a; }

// Kinds of halt in a trip's list: a stop has its index in the line's stop list; the others are negative.
export const HOLD = -1, LIGHT = -2, YARD = -3;
// How each kind of vehicle speeds up and brakes, and its length in metres
export const MOVE = {
  metro: { a: 0.62, b: 0.62, door: 5 }, rail: { a: 0.38, b: 0.42, door: 0 }, tram: { a: 0.42, b: 0.6, door: 0, len: 17.6, cars: 2 }, bus: { a: 0.65, b: 0.8, door: 3, len: 10.4 }, auto: { a: 0.9, b: 1.1, door: 0, len: 2.8 }, ferry: { a: 0.09, b: 0.05, door: 0, len: 22 },
};
