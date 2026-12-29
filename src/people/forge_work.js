// Dosh Hajar, packed by tools/pack.mjs from 20 modules
const __root = new URL("../../", import.meta.url), __reg = {}, __url = (p) => new URL(p, __root).href, __imp = (u, from) => { const id = new URL(u, 'file:///' + from).pathname.slice(1); return __reg[id] ? Promise.resolve(__reg[id]) : Promise.reject(new Error('Failed to fetch dynamically imported module: ' + id)); };
let $0, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19;
// ---- src/people/rig.js
{

// The skeleton: names, parents and rest positions for each body, plus forward kinematics.
// Rest pose: facing +z, left side at +x, arms lowered to an A (38 degrees from hanging).
// Every bone's rest rotation is identity, so a local rotation is always about the model's own x (left), y (up), z (front).
const NAMES = [
  'root', 'hips', 'spine', 'chest', 'neck', 'head',
  'clavL', 'armL', 'foreL', 'twistL', 'handL', 'fingL', 'tipL', 'thumbL',
  'clavR', 'armR', 'foreR', 'twistR', 'handR', 'fingR', 'tipR', 'thumbR',
  'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR',
  'hairB', 'hairE', 'hairL', 'hairR',            // back of the hair, its end, side locks
  'skF', 'skB', 'skL', 'skR',                    // skirt, lungi, sari, long kurta
  'pal1', 'pal2', 'pal3',                        // loose end of a sari or dupatta
  'tailL', 'tailR', 'tailB',                     // open shirt fronts and back
  'bag', 'propR', 'propL', 'spare',
];
const B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const NB = NAMES.length;                   // 48
const PAR = {
  root: null, hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', twistL: 'foreL', handL: 'twistL', fingL: 'handL', tipL: 'fingL', thumbL: 'handL',
  clavR: 'chest', armR: 'clavR', foreR: 'armR', twistR: 'foreR', handR: 'twistR', fingR: 'handR', tipR: 'fingR', thumbR: 'handR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', toeL: 'footL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', toeR: 'footR',
  hairB: 'head', hairE: 'hairB', hairL: 'head', hairR: 'head', skF: 'hips', skB: 'hips', skL: 'hips', skR: 'hips',
  pal1: 'chest', pal2: 'pal1', pal3: 'pal2', tailL: 'spine', tailR: 'spine', tailB: 'spine', bag: 'hips', propR: 'handR', propL: 'handL', spare: 'root',
};
const PARENT = NAMES.map((n) => (PAR[n] ? B[PAR[n]] : -1));

const ARM_A = (38 * Math.PI) / 180;        // rest angle of the arms away from hanging
const S = Math.sin(ARM_A), C = Math.cos(ARM_A);

// Body measures in metres. Heights are for the bare body; `hd` is the head height, chin to crown.
const BODIES = {
  // slim man in his twenties, 1.73 m
  man: { h: 1.73, hd: 0.244, chin: 1.494, headY: 1.55, headZ: 0.004, neckY: 1.455, neckZ: -0.022, chestY: 1.2, spineY: 1.06, hipY: 0.945, shX: 0.157, shY: 1.402, clX: 0.028, ua: 0.274, fa: 0.246, hand: 1, legX: 0.086, thY: 0.915, knY: 0.488, anY: 0.082, foot: 1 },
  // woman, 1.59 m
  woman: { h: 1.59, hd: 0.237, chin: 1.362, headY: 1.418, headZ: 0.006, neckY: 1.328, neckZ: -0.02, chestY: 1.095, spineY: 0.975, hipY: 0.87, shX: 0.132, shY: 1.283, clX: 0.025, ua: 0.248, fa: 0.222, hand: 0.89, legX: 0.084, thY: 0.842, knY: 0.45, anY: 0.075, foot: 0.88 },
  // child of about nine, 1.28 m
  child: { h: 1.28, hd: 0.224, chin: 1.066, headY: 1.118, headZ: 0.006, neckY: 1.036, neckZ: -0.016, chestY: 0.85, spineY: 0.745, hipY: 0.665, shX: 0.118, shY: 0.998, clX: 0.02, ua: 0.192, fa: 0.172, hand: 0.74, legX: 0.064, thY: 0.64, knY: 0.342, anY: 0.062, foot: 0.75 },
};

// Builds: same bones as `base`, other flesh (sections in geo/body.js). limb: thickness of arms and legs
const vary = (base, o) => ({ ...BODIES[base], base, ...o });
Object.assign(BODIES, { thin: vary('man', { limb: 0.9, shX: 0.147 }), stout: vary('man', { limb: 1.16 }), strong: vary('man', { limb: 1.12, shX: 0.162 }), slim: vary('woman', { limb: 0.93, shX: 0.127 }), matron: vary('woman', { limb: 1.2, shX: 0.136 }) });
const baseOf = (n) => BODIES[n].base || n;
const female = (b) => b === BODIES.woman || b.base === 'woman';

// Rest positions of every joint for one body: Float32Array(NB * 3)
function restOf(b) {
  const r = new Float32Array(NB * 3), put = (n, x, y, z) => { const o = B[n] * 3; r[o] = x; r[o + 1] = y; r[o + 2] = z; };
  const k = b.h / 1.73;
  put('root', 0, 0, 0); put('hips', 0, b.hipY, 0); put('spine', 0, b.spineY, -0.006 * k); put('chest', 0, b.chestY, -0.014 * k); put('neck', 0, b.neckY, b.neckZ); put('head', 0, b.headY, b.headZ);
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const x = b.shX, y = b.shY, z = -0.012 * k, e = b.ua, w = b.ua + b.fa, h = b.hand; const at = (d, f = 0, u = 0) => [s * (x + S * d + C * u), y - C * d + S * u, z + f];
    put('clav' + L, s * b.clX, b.shY + 0.012 * k, 0.01 * k); put('arm' + L, ...at(0)); put('fore' + L, ...at(e)); put('twist' + L, ...at(e + b.fa * 0.5)); put('hand' + L, ...at(w));
    put('fing' + L, ...at(w + 0.088 * h, 0.004)); put('tip' + L, ...at(w + 0.13 * h, 0.004)); put('thumb' + L, ...at(w + 0.026 * h, 0.03 * h)); put('prop' + L, ...at(w + 0.082 * h, 0.012, -0.02 * h));
    put('thigh' + L, s * b.legX, b.thY, 0); put('shin' + L, s * (b.legX + 0.004), b.knY, 0.004); put('foot' + L, s * (b.legX + 0.006), b.anY, -0.024 * k); put('toe' + L, s * (b.legX + 0.012), 0.024 * k, 0.102 * b.foot);
    put('hair' + L, s * b.hd * 0.3, b.chin + b.hd * 0.6, b.headZ + 0.02); put('sk' + L, s * 0.12 * k, b.hipY - 0.03 * k, 0); put('tail' + L, s * 0.09 * k, b.spineY + 0.06 * k, 0.09 * k);
  }
  put('hairB', 0, b.chin + b.hd * 0.55, b.headZ - b.hd * 0.36); put('hairE', 0, b.neckY - 0.05 * k, b.headZ - b.hd * 0.48);
  put('skF', 0, b.hipY - 0.03 * k, 0.1 * k); put('skB', 0, b.hipY - 0.03 * k, -0.1 * k); put('pal1', b.shX * 0.72, b.shY + 0.02, -0.09 * k); put('pal2', b.shX * 0.72, b.spineY + 0.12 * k, -0.13 * k); put('pal3', b.shX * 0.72, b.hipY - 0.06 * k, -0.15 * k);
  put('tailB', 0, b.spineY + 0.02 * k, -0.09 * k); put('bag', -0.16 * k, b.hipY + 0.02 * k, 0.0); put('spare', 0, 0, 0); return r;
}

// Forward kinematics. q: NB local quaternions, t: optional NB local extra offsets, rp: root position.
// Writes skinning rows (3 vec4 per bone: rotation | translation, already multiplied by the inverse rest pose) into out at o.
const G = new Float32Array(NB * 7);
function fk(rest, q, t, out, o = 0, world = null) {
  for (let i = 0; i < NB; i++) {
    const p = PARENT[i], a = i * 7, k = i * 4, r = i * 3; const x = q[k], y = q[k + 1], z = q[k + 2], w = q[k + 3]; let lx, ly, lz;
    if (p < 0) { G[a] = x; G[a + 1] = y; G[a + 2] = z; G[a + 3] = w; G[a + 4] = rest[r] + t[r]; G[a + 5] = rest[r + 1] + t[r + 1]; G[a + 6] = rest[r + 2] + t[r + 2]; }
    else {
      const b = p * 7, X = G[b], Y = G[b + 1], Z = G[b + 2], W = G[b + 3], pr = p * 3; lx = rest[r] - rest[pr] + t[r]; ly = rest[r + 1] - rest[pr + 1] + t[r + 1]; lz = rest[r + 2] - rest[pr + 2] + t[r + 2];
      const tx = 2 * (Y * lz - Z * ly), ty = 2 * (Z * lx - X * lz), tz = 2 * (X * ly - Y * lx);
      G[a + 4] = G[b + 4] + lx + W * tx + Y * tz - Z * ty; G[a + 5] = G[b + 5] + ly + W * ty + Z * tx - X * tz; G[a + 6] = G[b + 6] + lz + W * tz + X * ty - Y * tx;
      G[a] = W * x + X * w + Y * z - Z * y; G[a + 1] = W * y - X * z + Y * w + Z * x; G[a + 2] = W * z + X * y - Y * x + Z * w; G[a + 3] = W * w - X * x - Y * y - Z * z;
    }
    if (out) {
      const X = G[a], Y = G[a + 1], Z = G[a + 2], W = G[a + 3], m = o + i * 12, rx = rest[r], ry = rest[r + 1], rz = rest[r + 2];
      const m0 = 1 - 2 * (Y * Y + Z * Z), m1 = 2 * (X * Y - Z * W), m2 = 2 * (X * Z + Y * W), m4 = 2 * (X * Y + Z * W), m5 = 1 - 2 * (X * X + Z * Z), m6 = 2 * (Y * Z - X * W), m8 = 2 * (X * Z - Y * W), m9 = 2 * (Y * Z + X * W), m10 = 1 - 2 * (X * X + Y * Y);
      out[m] = m0; out[m + 1] = m1; out[m + 2] = m2; out[m + 3] = G[a + 4] - (m0 * rx + m1 * ry + m2 * rz);
      out[m + 4] = m4; out[m + 5] = m5; out[m + 6] = m6; out[m + 7] = G[a + 5] - (m4 * rx + m5 * ry + m6 * rz);
      out[m + 8] = m8; out[m + 9] = m9; out[m + 10] = m10; out[m + 11] = G[a + 6] - (m8 * rx + m9 * ry + m10 * rz);
    }
  }
  if (world) world.set(G); return G;
}
const identityPose = () => { const q = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) q[i * 4 + 3] = 1; return { q, t: new Float32Array(NB * 3) }; };

$0 = { NAMES: NAMES, B: B, NB: NB, PARENT: PARENT, ARM_A: ARM_A, BODIES: BODIES, baseOf: baseOf, female: female, restOf: restOf, fk: fk, identityPose: identityPose }; __reg["src/people/rig.js"] = $0;
}
// ---- src/people/geo/kit.js
{
const NB = $0.NB; const B = $0.B;
// Geometry kit for people. Pure JavaScript, runs in the worker and in Node.
//   Cage: quads with bone weights, smoothed by Catmull-Clark (clothes, limbs, hands, shoes).
//   Surf: finished triangles in the packed vertex format the shaders read.


const STRIDE = 32, PSCALE = 4, USCALE = 8;
// What a surface is; the fragment shader switches on this.
const MAT = { SKIN: 0, FACE: 1, HAIR: 2, CLOTHA: 3, CLOTHB: 4, CLOTHC: 5, SARI: 6, PLAIN: 7, METAL: 8, LEATHER: 9, GLASS: 10, GLOW: 11, CLOTHD: 12, PROP: 13 };
// Colours of small things (shoes, bags, props): the `layer` byte of PLAIN, METAL, LEATHER, GLASS, GLOW. 0 = the wearer's own colour.
const PAL = ['own', 'rubber', 'black', 'brown', 'tan', 'steel', 'gold', 'paper', 'wood', 'red', 'green', 'blue', 'marigold', 'clay', 'grey', 'dark', 'screen', 'jute', 'white', 'glass', 'tea', 'cream', 'pink', 'yellow', 'khaki', 'silver', 'shell', 'crimson', 'umbrella', 'leaf', 'violet', 'orange'];
const PAL_HEX = [0xffffff, 0xf1ece0, 0x2a2628, 0x6b4426, 0xc9a878, 0xb8c0c8, 0xd9a93a, 0xefe6d0, 0x9a6b3e, 0xd42a2f, 0x2f7d4f, 0x2a78c8, 0xf59a1b, 0xb5613c, 0x6e747c, 0x23262e, 0xbfe4ff, 0xc2a26b, 0xf5f1e8, 0xa9c4cc, 0x8a4b22, 0xf6ead0, 0xe88aa8, 0xf4c430, 0xa8946a, 0xd5d9de, 0xf4efe6, 0xc0282d, 0x2c2c38, 0x5fa04e, 0x7a4f9e, 0xee7b30];
const pal = (n) => Math.max(0, PAL.indexOf(n));

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
const rng = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// Smooth curve through [[x, y], ...] (monotone cubic, so it never overshoots between keys)
function curve(keys) {
  const n = keys.length, X = keys.map((k) => k[0]), Y = keys.map((k) => k[1]), d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 3 * (X[i + 1] - X[i - 1]) / ((2 * X[i + 1] - X[i] - X[i - 1]) / d[i - 1] + (X[i + 1] + X[i] - 2 * X[i - 1]) / d[i]));
  return (x) => { if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1]; let i = 0; while (x > X[i + 1]) i++; const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t; return Y[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + Y[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h * (t3 - t2); };
}
// Catmull-Rom through 3D points; t runs 0..1
function spline(pts) {
  const n = pts.length - 1; return (t) => { const f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n, i + 2)], o = []; for (let k = 0; k < b.length; k++) o.push(0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); return o; };
}
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(a[0], a[1], a[2]), norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};

// Bone weights are written { hips: 0.4, spine: 0.6 }; helpers to blend them
const mixW = (a, b, t) => { const o = {}; for (const k in a) o[k] = (o[k] || 0) + a[k] * (1 - t); for (const k in b) o[k] = (o[k] || 0) + b[k] * t; return o; };
// Weights along a chain: keys [[position, {weights}], ...]
const chainW = (keys) => (x) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return mixW(keys[i - 1][1], keys[i][1], (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1]; };

// ---------------------------------------------------------------- finished triangles
class Surf {
  constructor() { this.P = []; this.N = []; this.H = []; this.U = []; this.J = []; this.W = []; this.M = []; this.L = []; this.I = []; }
  get count() { return this.L.length; }
  // p position, n shading normal, h outline normal, u uv, w weights {bone: x}, m [mat, layer, shade 0..1, extra 0..255], l outline weight
  v(p, n, u, w, m, l = 1, h = n) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.H.push(h[0], h[1], h[2]); this.U.push(u[0], u[1]); this.M.push(m[0], m[1] || 0, Math.round(sat(m[2] ?? 1) * 255), m[3] || 0); this.L.push(l); this.weights(w); return this.L.length - 1;
  }
  weights(w) { let e = []; for (const k in w) if (w[k] > 0.004) e.push([typeof B[k] === 'number' ? B[k] : +k, w[k]]); e.sort((a, b) => b[1] - a[1]); e = e.slice(0, 4); let s = 0; for (const q of e) s += q[1]; if (!e.length) { e = [[0, 1]]; s = 1; } let left = 255; const by = e.map((q) => { const v = Math.round((q[1] / s) * 255); left -= v; return v; }); by[0] += left; for (let k = 0; k < 4; k++) { this.J.push(e[k] ? e[k][0] : 0); this.W.push(e[k] ? by[k] : 0); } }
  add(o, f) { const b = this.count; for (const k of ['P', 'N', 'H', 'U', 'J', 'W', 'M', 'L']) { const a = this[k], c = o[k]; for (let i = 0; i < c.length; i++) a.push(c[i]); } if (f) for (let i = b; i < this.count; i++) f(this, i); for (const i of o.I) this.I.push(i + b); return this; }
  // Left-right copy: mirrors x and swaps L and R bones
  mirror() {
    const o = new Surf(); for (let i = 0; i < this.count; i++) { const k = i * 3, j = i * 4; o.P.push(-this.P[k], this.P[k + 1], this.P[k + 2]); o.N.push(-this.N[k], this.N[k + 1], this.N[k + 2]); o.H.push(-this.H[k], this.H[k + 1], this.H[k + 2]); o.U.push(this.U[i * 2], this.U[i * 2 + 1]); for (let q = 0; q < 4; q++) { o.J.push(MIR[this.J[j + q]]); o.W.push(this.W[j + q]); o.M.push(this.M[j + q]); } o.L.push(this.L[i]); }
    for (let i = 0; i < this.I.length; i += 3) o.I.push(this.I[i], this.I[i + 2], this.I[i + 1]); return o;
  }
  each(f) { for (let i = 0; i < this.count; i++) f(i, this.P, this.N); return this; }
  pack() {
    const n = this.count, buf = new ArrayBuffer(n * STRIDE), s = new Int16Array(buf), u = new Uint32Array(buf), b = new Uint8Array(buf), mn = [9, 9, 9], mx = [-9, -9, -9]; const q16 = (v, k) => clamp(Math.round((v / k) * 32767), -32767, 32767);
    const pn = (a, i) => { const l = Math.hypot(a[i], a[i + 1], a[i + 2]) || 1, q = (v) => clamp(Math.round((v / l) * 511), -511, 511) & 1023; return (q(a[i]) | (q(a[i + 1]) << 10) | (q(a[i + 2]) << 20)) >>> 0; };
    for (let i = 0; i < n; i++) { const o = i * 16, k = i * 3; for (let a = 0; a < 3; a++) { const v = this.P[k + a]; s[o + a] = q16(v, PSCALE); if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; } s[o + 3] = q16(this.L[i], 4); u[i * 8 + 2] = pn(this.N, k); u[i * 8 + 3] = pn(this.H, k); s[o + 8] = q16(this.U[i * 2], USCALE); s[o + 9] = q16(this.U[i * 2 + 1], USCALE); for (let a = 0; a < 4; a++) { b[i * 32 + 20 + a] = this.J[i * 4 + a]; b[i * 32 + 24 + a] = this.W[i * 4 + a]; b[i * 32 + 28 + a] = this.M[i * 4 + a]; } }
    return { vb: buf, ib: n < 65536 ? new Uint16Array(this.I) : new Uint32Array(this.I), n: this.I.length, verts: n, min: mn, max: mx };
  }
}
const MIR = Array.from({ length: NB }, (_, i) => i); for (const k in B) { const m = k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k; if (m in B) MIR[B[k]] = B[m]; }

// ---------------------------------------------------------------- cages
const S0 = 5, ST = S0 + NB; // per vertex: x y z, outline weight, shade, then dense bone weights
class Cage {
  constructor() { this.A = []; this.F = []; this.UV = []; this.M = []; this.sharp = new Map(); }
  get count() { return this.A.length / ST; }
  v(p, w = {}, o = {}) { const a = this.A, b = a.length; for (let i = 0; i < ST; i++) a.push(0); a[b] = p[0]; a[b + 1] = p[1]; a[b + 2] = p[2]; a[b + 3] = o.l ?? 1; a[b + 4] = o.ao ?? 1; for (const k in w) a[b + S0 + B[k]] = w[k]; return b / ST; }
  pos(i) { const o = i * ST; return [this.A[o], this.A[o + 1], this.A[o + 2]]; }
  setPos(i, p) { const o = i * ST; this.A[o] = p[0]; this.A[o + 1] = p[1]; this.A[o + 2] = p[2]; }
  move(ids, f) { for (const i of ids) this.setPos(i, f(this.pos(i), i)); return this; }
  // quad a b c d counter-clockwise seen from outside; uv per corner; m = [mat, layer, , extra]
  quad(a, b, c, d, uv, m) { this.F.push(a, b, c, d); for (let k = 0; k < 4; k++) this.UV.push(uv ? uv[k][0] : 0, uv ? uv[k][1] : 0); this.M.push(m || this.mat || [0, 0, 1, 0]); return this; }
  crease(a, b, s = 1) { this.sharp.set(a < b ? a * 1e6 + b : b * 1e6 + a, s); return this; }
  creaseRing(r, s = 1, closed = true) { for (let i = 0; i < r.length - (closed ? 0 : 1); i++) this.crease(r[i], r[(i + 1) % r.length], s); return this; }
  ring(pts, w, o) { return pts.map((p, i) => this.v(p, typeof w === 'function' ? w(p, i) : w, typeof o === 'function' ? o(p, i) : o)); }
  // quads between two rings of equal length. Seen from outside, ring b lies above ring a when points run counter-clockwise from above.
  bridge(a, b, va, vb, o = {}) { const n = a.length, last = o.open ? n - 1 : n, u = o.u || ((i) => i / n); for (let i = 0; i < last; i++) { if (o.skip && o.skip(i)) continue; const j = (i + 1) % n; this.quad(a[i], a[j], b[j], b[i], [[u(i), va], [u(i + 1), va], [u(i + 1), vb], [u(i), vb]], o.mat); } return this; }
  // closes a ring with quads towards a centre line (works for even rings)
  cap(r, o = {}) { const n = r.length, h = n / 2; for (let i = 0; i < h - 1; i++) { const q = [r[i], r[i + 1], r[n - 2 - i], r[n - 1 - i]]; const P = q.map((k) => this.pos(k)), uv = o.uv ? P.map(o.uv) : null; if (o.flip) this.quad(q[3], q[2], q[1], q[0], uv && [uv[3], uv[2], uv[1], uv[0]], o.mat); else this.quad(...q, uv, o.mat); } return this; }

  subdivide() {
    const F = this.F, nf = F.length / 4, nv = this.count, A = this.A, E = new Map(), eV = [], eF = [], eS = []; const fe = new Int32Array(nf * 4);
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k], b = F[f * 4 + ((k + 1) & 3)], key = a < b ? a * 1e6 + b : b * 1e6 + a; let e = E.get(key); if (e === undefined) { e = eV.length / 2; E.set(key, e); eV.push(a, b); eF.push(f, -1); eS.push(this.sharp.get(key) || 0); } else if (eF[e * 2 + 1] < 0) eF[e * 2 + 1] = f; else eS[e] = Math.max(eS[e], 9); fe[f * 4 + k] = e; }
    const ne = eS.length, N = nv + ne + nf, O = new Float64Array(N * ST), fo = (nv + ne) * ST, eo = nv * ST;
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k] * ST, o = fo + f * ST; for (let i = 0; i < ST; i++) O[o + i] += A[a + i] * 0.25; }
    const val = new Uint16Array(nv), nfv = new Uint16Array(nv), cr = new Uint8Array(nv), sum = new Float64Array(nv * ST), cs = new Float64Array(nv * ST);
    for (let e = 0; e < ne; e++) {
      const a = eV[e * 2], b = eV[e * 2 + 1], f0 = eF[e * 2], f1 = eF[e * 2 + 1], hard = f1 < 0 || eS[e] >= 1, o = eo + e * ST, A0 = a * ST, B0 = b * ST; val[a]++; val[b]++;
      if (hard) { for (let i = 0; i < ST; i++) { O[o + i] = (A[A0 + i] + A[B0 + i]) / 2; cs[A0 + i] += A[B0 + i]; cs[B0 + i] += A[A0 + i]; } cr[a]++; cr[b]++; }
      else { const x = fo + f0 * ST, y = fo + f1 * ST; for (let i = 0; i < ST; i++) O[o + i] = (A[A0 + i] + A[B0 + i] + O[x + i] + O[y + i]) / 4; }
      for (let i = 0; i < ST; i++) { const m = (A[A0 + i] + A[B0 + i]) / 2; sum[A0 + i] += m * 2; sum[B0 + i] += m * 2; }
    }
    const fs = new Float64Array(nv * ST); for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) { const a = F[f * 4 + k]; nfv[a]++; const o = a * ST, x = fo + f * ST; for (let i = 0; i < ST; i++) fs[o + i] += O[x + i]; }
    for (let v = 0; v < nv; v++) { const o = v * ST, n = val[v]; for (let i = 0; i < ST; i++) O[o + i] = cr[v] > 2 || !n ? A[o + i] : cr[v] === 2 ? (A[o + i] * 6 + cs[o + i]) / 8 : (fs[o + i] / nfv[v] + sum[o + i] / n + (n - 3) * A[o + i]) / n; }
    const c = new Cage(); c.A = O; const U = this.UV; c.mat = this.mat;
    for (let f = 0; f < nf; f++) {
      const u = (k) => [U[f * 8 + k * 2], U[f * 8 + k * 2 + 1]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = [0, 1, 2, 3].map(u), ctr = mid(mid(q[0], q[1]), mid(q[2], q[3])), cf = nv + ne + f;
      for (let k = 0; k < 4; k++) { const p = (k + 3) & 3; c.F.push(F[f * 4 + k], nv + fe[f * 4 + k], cf, nv + fe[f * 4 + p]); const m1 = mid(q[k], q[(k + 1) & 3]), m0 = mid(q[p], q[k]); c.UV.push(...q[k], ...m1, ...ctr, ...m0); c.M.push(this.M[f]); }
    }
    for (let e = 0; e < ne; e++) if (eS[e] > 1 && eS[e] < 9) { const m = nv + e; c.crease(eV[e * 2], m, eS[e] - 1); c.crease(eV[e * 2 + 1], m, eS[e] - 1); }
    return c;
  }
  // Smooth `levels` times and make triangles. post(p, n, uv, m) may move the finished points (folds); normals are then taken again.
  surf(levels = 2, post) {
    let c = this; for (let i = 0; i < levels; i++) c = c.subdivide(); const nv = c.count, A = c.A, F = c.F, nf = F.length / 4; const N = new Float64Array(nv * 3);
    const normals = () => { N.fill(0); for (let f = 0; f < nf; f++) { const [a, b, q, d] = [F[f * 4], F[f * 4 + 1], F[f * 4 + 2], F[f * 4 + 3]].map((k) => k * ST); const ux = A[q] - A[a], uy = A[q + 1] - A[a + 1], uz = A[q + 2] - A[a + 2], vx = A[d] - A[b], vy = A[d + 1] - A[b + 1], vz = A[d + 2] - A[b + 2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (let k = 0; k < 4; k++) { const v = F[f * 4 + k] * 3; N[v] += nx; N[v + 1] += ny; N[v + 2] += nz; } } for (let v = 0; v < nv; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; N[v * 3] /= l; N[v * 3 + 1] /= l; N[v * 3 + 2] /= l; } };
    normals(); if (post) { const uv = new Float64Array(nv * 2), mm = new Array(nv); for (let i = 0; i < F.length; i++) { uv[F[i] * 2] = c.UV[i * 2]; uv[F[i] * 2 + 1] = c.UV[i * 2 + 1]; mm[F[i]] = c.M[i >> 2]; } for (let v = 0; v < nv; v++) { const o = v * ST, p = post([A[o], A[o + 1], A[o + 2]], [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], [uv[v * 2], uv[v * 2 + 1]], mm[v]); if (p) { A[o] = p[0]; A[o + 1] = p[1]; A[o + 2] = p[2]; } } normals(); }
    const s = new Surf(), seen = new Map(); const get = (i) => {
      const v = F[i], u0 = c.UV[i * 2], u1 = c.UV[i * 2 + 1], m = c.M[i >> 2], key = v + ':' + Math.round(u0 * 4096) + ':' + Math.round(u1 * 4096) + ':' + m[0] + ':' + m[1] + ':' + (m[3] || 0); let k = seen.get(key); if (k !== undefined) return k; const o = v * ST, w = {}; for (let b = 0; b < NB; b++) if (A[o + S0 + b] > 0.004) w[b] = A[o + S0 + b]; const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]];
      k = s.v([A[o], A[o + 1], A[o + 2]], n, [u0, u1], w, [m[0], m[1], A[o + 4] * (m[2] ?? 1), m[3]], A[o + 3]); seen.set(key, k); return k; };
    for (let f = 0; f < nf; f++) { const [a, b, q, d] = [get(f * 4), get(f * 4 + 1), get(f * 4 + 2), get(f * 4 + 3)]; if (F[f * 4 + 2] === F[f * 4 + 3]) s.I.push(a, b, q); else s.I.push(a, b, q, a, q, d); } return s;
  }
}

// Regular grid of points -> Surf. fn(i, j) returns { p, u, w, m, l }; nu x nv cells. Normals from the grid itself.
function grid(nu, nv, fn, o = {}) {
  const s = new Surf(), P = [], W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(fn(i, j)); const at = (i, j) => P[clamp(j, 0, nv) * W + (o.wrap ? ((i % nu) + nu) % nu : clamp(i, 0, nu))].p;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), q = P[j * W + i]; let n = V.cross(V.sub(a, b), V.sub(c, d)); if (V.len(n) < 1e-10) n = q.n0 || [0, 1, 0]; n = V.norm(n); if (o.flip) n = V.mul(n, -1); s.v(q.p, q.n || n, q.u, q.w, q.m, q.l ?? 1, n); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W; if (o.flip) s.I.push(a, c, b, a, d, c); else s.I.push(a, b, c, a, c, d); } return s;
}

$1 = { STRIDE: STRIDE, PSCALE: PSCALE, USCALE: USCALE, MAT: MAT, PAL: PAL, PAL_HEX: PAL_HEX, pal: pal, lerp: lerp, clamp: clamp, sat: sat, smooth: smooth, gauss: gauss, rng: rng, curve: curve, spline: spline, V: V, mixW: mixW, chainW: chainW, Surf: Surf, Cage: Cage, grid: grid }; __reg["src/people/geo/kit.js"] = $1;
}
// ---- src/people/geo/head.js
{
const Surf = $1.Surf; const MAT = $1.MAT; const V = $1.V; const curve = $1.curve; const gauss = $1.gauss; const lerp = $1.lerp; const smooth = $1.smooth; const clamp = $1.clamp; const grid = $1.grid; const mixW = $1.mixW; const BODIES = $0.BODIES;
// Heads: a loft of horizontal contours. All curves are in head heights (chin 0, crown 1, front +z), so the numbers read like a drawing.



// Base curves, a young man's face. Keys are [height, value].
const BASE = {
  // half width seen from the front
  w: [[0, 0.006], [0.004, 0.036], [0.014, 0.062], [0.034, 0.092], [0.068, 0.13], [0.11, 0.17], [0.16, 0.213], [0.22, 0.254], [0.28, 0.287], [0.34, 0.309], [0.4, 0.322], [0.47, 0.33], [0.56, 0.337], [0.66, 0.335], [0.75, 0.319], [0.85, 0.272], [0.92, 0.21], [0.96, 0.152], [0.985, 0.093], [0.997, 0.042], [1, 0.012]],
  // where the contour is widest
  zw: [[0, 0.27], [0.035, 0.2], [0.07, 0.14], [0.11, 0.085], [0.16, 0.035], [0.22, 0.0], [0.34, -0.02], [0.47, -0.03], [0.66, -0.045], [0.85, -0.05], [1, -0.055]],
  // profile: front and back
  zf: [[0, 0.272], [0.012, 0.316], [0.035, 0.346], [0.07, 0.358], [0.13, 0.357], [0.2, 0.372], [0.27, 0.377], [0.34, 0.38], [0.42, 0.377], [0.5, 0.372], [0.57, 0.382], [0.66, 0.381], [0.75, 0.357], [0.85, 0.292], [0.92, 0.204], [0.96, 0.131], [0.985, 0.059], [0.997, -0.005], [1, -0.04]],
  zb: [[0, 0.2], [0.035, 0.115], [0.07, 0.035], [0.11, -0.045], [0.16, -0.125], [0.22, -0.21], [0.28, -0.28], [0.34, -0.335], [0.4, -0.375], [0.47, -0.405], [0.56, -0.425], [0.66, -0.43], [0.75, -0.415], [0.85, -0.358], [0.92, -0.283], [0.96, -0.22], [0.985, -0.16], [0.997, -0.105], [1, -0.07]],
  // squareness of the front of the contour (2 = ellipse)
  n: [[0, 2], [0.07, 1.96], [0.16, 2.0], [0.22, 2.1], [0.34, 2.32], [0.47, 2.5], [0.57, 2.5], [0.75, 2.25], [0.9, 2.05], [1, 2]],
};
const NOSE = { z: [[0.23, 0], [0.247, 0.008], [0.262, 0.028], [0.28, 0.046], [0.297, 0.05], [0.33, 0.038], [0.38, 0.021], [0.44, 0.008], [0.5, 0]], s: [[0.23, 0.032], [0.3, 0.027], [0.4, 0.021], [0.52, 0.018]] };

// Face shapes. Everything is a small push on the base curves: { jaw, cheek, chin, nose, noseW, socket, brow, lips, len, wide, age, neck }
const FACES = {
  youth: {}, lad: { jaw: 0.012, chin: 0.004, brow: 0.004, nose: 1.05 }, man: { jaw: 0.02, chin: 0.006, brow: 0.008, nose: 1.15, noseW: 1.15, neck: 1.06 }, stout: { jaw: 0.045, cheek: 0.02, chin: -0.004, nose: 1.1, noseW: 1.25, wide: 0.02, under: 0.05, neck: 1.22 },
  oldman: { jaw: 0.012, cheek: -0.016, chin: 0.008, brow: 0.01, nose: 1.3, noseW: 1.15, age: 1, neck: 0.94 }, girl: { jaw: -0.008, cheek: 0.008, chin: -0.006, nose: 0.8, noseW: 0.86, brow: -0.006, neck: 0.86 }, woman: { jaw: 0.004, cheek: 0.012, nose: 0.9, noseW: 0.95, brow: -0.005, neck: 0.9 },
  matron: { jaw: 0.024, cheek: 0.024, chin: -0.006, nose: 0.95, noseW: 1.1, brow: -0.005, wide: 0.012, under: 0.03, neck: 1.02 }, oldwoman: { jaw: 0.014, cheek: -0.006, nose: 1.1, noseW: 1.05, age: 1, neck: 0.88 }, child: { jaw: 0.012, cheek: 0.028, chin: -0.012, nose: 0.62, noseW: 0.85, brow: -0.008, wide: 0.012, neck: 0.8 },
};

function headShape(f = {}) {
  const c = Object.fromEntries(Object.entries(BASE).map(([k, v]) => [k, curve(v)])), nz = curve(NOSE.z), ns = curve(NOSE.s); const g = (k, d = 0) => f[k] ?? d;
  // one half contour at height y: a(0..1) from the front midline to the back midline -> x, z before sculpting
  const w = (y) => c.w(y) + g('jaw') * gauss(y - 0.14, 0.085) + g('wide') * smooth(0.02, 0.4, y) * smooth(1.0, 0.8, y); const contour = (y, a) => { const p = a * Math.PI, W = w(y), zw = c.zw(y), s = Math.sin(p), k = Math.cos(p); if (k >= 0) { const e = 2 / c.n(y); return [W * Math.pow(s, e), zw + (c.zf(y) - zw) * Math.pow(k, e)]; } return [W * s, zw + (zw - c.zb(y)) * k]; };
  // the same contour by arc length; returns point and the chart coordinate u (distance round the face)
  const rows = new Map(); const row = (y) => { let r = rows.get(y); if (r) return r; const n = 72, X = [0], Z = [], L = [0]; for (let i = 0; i <= n; i++) { const q = contour(y, Math.pow(i / n, 1.0)); X[i] = q[0]; Z[i] = q[1]; if (i) L[i] = L[i - 1] + Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); } r = { X, Z, L, len: L[n] }; rows.set(y, r); return r; };
  const at = (y, t) => { const r = row(y), l = t * r.len; let i = 0; while (i < r.L.length - 2 && r.L[i + 1] < l) i++; const k = (l - r.L[i]) / (r.L[i + 1] - r.L[i] || 1); return [lerp(r.X[i], r.X[i + 1], k), lerp(r.Z[i], r.Z[i + 1], k), l]; };
  // sculpting: pushes in the chart (u, y), returned as [outwards, forwards]
  const sculpt = (u, y) => {
    const out = g('cheek') * gauss(u - 0.25, 0.1) * gauss(y - 0.3, 0.09) + 0.01 * gauss(u - 0.245, 0.085) * gauss(y - 0.335, 0.07) - 0.017 * g('socket', 1) * gauss(u - 0.165, 0.085) * gauss(y - 0.47, 0.048) + (0.006 + g('brow')) * gauss(u - 0.14, 0.11) * gauss(y - 0.572, 0.03) - 0.008 * gauss(u - 0.44, 0.07) * gauss(y - 0.6, 0.1) - 0.007 * gauss(u - 0.215, 0.06) * gauss(y - 0.185, 0.06) - g('age') * (0.012 * gauss(u - 0.2, 0.05) * gauss(y - 0.22, 0.07) + 0.006 * gauss(u - 0.17, 0.08) * gauss(y - 0.4, 0.03)) + g('under') * gauss(y - 0.05, 0.05) * smooth(0.02, 0.2, u);
    const s = ns(y) * g('noseW', 1), nose = nz(y) * g('nose', 1) * gauss(u, s) + 0.011 * g('noseW', 1) * gauss(u - 0.036, 0.013) * gauss(y - 0.283, 0.016); const lips = 0.008 * g('lips', 1) * gauss(u, 0.05) * (gauss(y - 0.207, 0.012) + 0.95 * gauss(y - 0.163, 0.014)) - 0.006 * gauss(u - 0.082, 0.02) * gauss(y - 0.185, 0.02);
    return [out, nose + lips + (0.006 + g('chin')) * gauss(u, 0.055) * gauss(y - 0.055, 0.035)]; };
  return { at, sculpt, row };
}

const BALL = [0.36, 0.52, 0.44]; // the smooth form that face shading follows
// Points for one head in body space. lod 2 near, 1 middle, 0 far
function headSurf(body, face = {}, lod = 2) {
  const b = BODIES[body] || body, H = b.hd, f = typeof face === 'string' ? FACES[face] : face, S = headShape(f); const nu = [16, 30, 60][lod];
  const ys = lod === 2 ? [0.0, 0.004, 0.012, 0.03, 0.05, 0.075, 0.1, 0.125, 0.145, 0.162, 0.178, 0.192, 0.208, 0.225, 0.242, 0.258, 0.272, 0.286, 0.3, 0.318, 0.34, 0.365, 0.39, 0.415, 0.44, 0.465, 0.49, 0.515, 0.54, 0.565, 0.595, 0.63, 0.67, 0.71, 0.755, 0.8, 0.845, 0.885, 0.92, 0.95, 0.973, 0.989, 0.997, 1] : lod === 1 ? [0, 0.015, 0.05, 0.1, 0.15, 0.19, 0.24, 0.272, 0.3, 0.35, 0.42, 0.48, 0.55, 0.64, 0.74, 0.84, 0.92, 0.97, 0.992, 1] : [0, 0.03, 0.1, 0.19, 0.3, 0.45, 0.62, 0.8, 0.93, 1];
  const half = nu / 2, T = []; for (let i = 0; i <= half; i++) { const k = i / half; T.push(lod === 0 ? k : 0.42 * k + 0.58 * Math.pow(k, 1.9)); } // finer columns at the front
  const pt = (i, j, raw) => { const k = i <= half ? i : nu - i, sg = i <= half ? 1 : -1, y = ys[j]; const [x, z, u] = S.at(y, T[k]); const d = 0.004, a = S.at(y, clamp(T[k] - d, 0, 1)), c = S.at(y, clamp(T[k] + d, 0, 1)); let nx = -(c[1] - a[1]), nz = c[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; const s = raw ? [0, 0] : S.sculpt(u, y); return { x: sg * (x + nx * s[0]), y, z: z + nz * s[0] + s[1], u: sg * u, n: [sg * nx, 0, nz] }; };
  const w = (y) => ({ head: 1 }); const pos = (q) => [q.x * H, b.chin + q.y * H, b.headZ + q.z * H];
  const G = grid(nu, ys.length - 1, (i, j) => { const q = pt(i, j); return { p: pos(q), u: [q.u, q.y], w: w(q.y), m: [MAT.FACE, 0, lerp(0.35, 1, smooth(0.0, 0.05, q.y + smooth(0.1, 0.36, q.z) * 0.07))], l: 1, n0: [0, j ? 1 : -1, 0] }; }, { wrap: true });
  // the lines at the back seam meet at u = +-max; keep them apart so the chart does not smear
  // shading normals: smooth ball form, a little of the unsculpted surface, almost nothing of nose and sockets
  const Raw = grid(nu, ys.length - 1, (i, j) => { const q = pt(i, j, true); return { p: pos(q), u: [0, 0], w: { head: 1 }, m: [0], n0: [0, j ? 1 : -1, 0] }; }, { wrap: true });
  for (let i = 0; i < G.count; i++) { const k = i * 3, x = G.P[k] / H, y = (G.P[k + 1] - b.chin) / H, z = (G.P[k + 2] - b.headZ) / H; const ball = V.norm([x / (BALL[0] ** 2), (y - 0.5) / (BALL[1] ** 2), (z + 0.03) / (BALL[2] ** 2)]); const front = smooth(-0.05, 0.2, z) * smooth(-0.02, 0.1, y); let n = V.norm(V.mix([Raw.N[k], Raw.N[k + 1], Raw.N[k + 2]], ball, 0.35 + 0.4 * front)); n = V.norm(V.mix(n, [G.N[k], G.N[k + 1], G.N[k + 2]], 0.1)); G.N[k] = n[0]; G.N[k + 1] = n[1]; G.N[k + 2] = n[2]; }
  // outline: thin on the nose and lips, none inside the mouth
  for (let i = 0; i < G.count; i++) { const u = Math.abs(G.U[i * 2]), y = G.U[i * 2 + 1]; G.L[i] = 1 - 0.35 * gauss(u, 0.07) * gauss(y - 0.28, 0.08); }
  const out = new Surf(); out.add(G); if (lod > 0) { const e = ear(b, H, S, f, lod); out.add(e).add(e.mirror()); } out.add(neck(b, H, f, lod)); return out;
}

// Ear: a shallow cup with a rolled rim, set at an angle on the side of the head
function ear(b, H, S, f, lod) {
  const nt = lod === 2 ? 22 : 12, R = lod === 2 ? [[0.0, -0.018, 0.25], [0.3, -0.02, 0.3], [0.5, -0.012, 0.5], [0.64, 0.004, 0.85], [0.76, -0.002, 0.62], [0.88, 0.009, 0.95], [0.97, 0.01, 1], [1.02, 0.0, 1], [0.97, -0.012, 0.8], [0.72, -0.03, 0.5], [0.45, -0.045, 0.4]] : [[0, -0.018, 0.3], [0.55, -0.01, 0.5], [0.9, 0.008, 1], [1.02, 0, 1], [0.7, -0.04, 0.5]];
  const [sx, sz] = S.at(0.43, 0.5), c = [sx + 0.012, 0.425, sz - 0.02], sc = f.age ? 1.14 : 1; const ax = V.norm([0.36, 0.04, -1]), up = V.norm([0.05, 1, -0.16]), n = V.norm(V.cross(up, ax)).map((q) => q); if (n[0] < 0) for (let k = 0; k < 3; k++) n[k] = -n[k];
  return grid(nt, R.length - 1, (i, j) => { const t = (i / nt) * Math.PI * 2, [r, h, ao] = R[j]; const cs = Math.cos(t), sn = Math.sin(t); const rx = (cs > 0 ? 0.062 : 0.05) * (1 - 0.32 * smooth(-0.2, -1, sn)) * sc, ry = (sn > 0 ? 0.098 : 0.108) * sc; const front = smooth(0.2, -0.9, cs) * r; const u = cs * rx * r + 0.012, v = sn * ry * r, d = h * sc * (1 - 0.7 * front) - 0.016 * front; const p = V.mad(V.mad(V.mad(c, ax, u), up, v), n, d + 0.012 * r * (cs + 1) * 0.5); return { p: [p[0] * H, b.chin + p[1] * H, b.headZ + p[2] * H], u: [2 + r * cs * 0.5, sn * r], w: { head: 1 }, m: [MAT.SKIN, 0, ao], l: 0.7, n0: n }; }, { wrap: true, flip: true });
}

// Neck and the skin down to the collar bones, so any neckline has something under it
function neck(b, H, f, lod) {
  const nt = [8, 14, 26][lod], k = b.h / 1.73, g = f.neck ?? 1; const top = b.chin + H * 0.2, sh = b.shY;
  // rows: y, half width, front z, back z, weight of the head bone, shade
  const Rw = [[top + 0.03, 0.04 * g * k, 0.034 * k, -0.05 * k, 0.9, 0.45], [b.chin + H * 0.1, 0.0455 * g * k, 0.036 * k, -0.056 * k, 0.6, 0.5], [b.chin - 0.012, 0.047 * g * k, 0.034 * k, -0.06 * k, 0.28, 0.6], [lerp(b.chin, sh, 0.5), 0.0495 * g * k, 0.032 * k, -0.068 * k, 0.1, 0.92], [sh + 0.034 * k, 0.062 * g * k, 0.038 * k, -0.08 * k, 0, 1], [sh + 0.014 * k, 0.092 * k, 0.06 * k, -0.092 * k, 0, 1], [sh - 0.012 * k, 0.126 * k, 0.078 * k, -0.1 * k, 0, 1], [sh - 0.06 * k, 0.136 * k, 0.09 * k, -0.1 * k, 0, 1]];
  return grid(nt, Rw.length - 1, (i, j) => { const a = -(i / nt) * Math.PI * 2, [y, w, zf, zb, hw, ao] = Rw[j]; const s = Math.sin(a), c = Math.cos(a), e = 0.92; const x = w * Math.sign(s) * Math.pow(Math.abs(s), e), z0 = (zf + zb) / 2, z = z0 + ((zf - zb) / 2) * Math.sign(c) * Math.pow(Math.abs(c), e); const drop = j > 3 ? (j - 3) * 0.006 * k * c : 0; const mus = j > 0 && j < 5 ? 0.0035 * gauss(Math.abs(a % (Math.PI * 2)) - 5.6, 0.18) + 0.0035 * gauss(Math.abs(a) - 0.68, 0.18) : 0; const w2 = hw > 0 ? { head: hw, neck: 1 - hw } : j < 5 ? { neck: 0.75, chest: 0.25 } : { chest: 1 }; return { p: [x * (1 + mus * 8), y - drop, z + mus + b.neckZ * 0.35], u: [2.6 + i / nt, (y - sh) / H], w: w2, m: [MAT.SKIN, 0, ao < 0.9 && c < -0.3 ? 0.9 : ao], l: 0.9, n0: [s, 0, c] }; }, { wrap: true, flip: false });
}

$2 = { FACES: FACES, headShape: headShape, headSurf: headSurf }; __reg["src/people/geo/head.js"] = $2;
}
// ---- src/people/geo/hair.js
{
const Surf = $1.Surf; const MAT = $1.MAT; const V = $1.V; const curve = $1.curve; const gauss = $1.gauss; const lerp = $1.lerp; const smooth = $1.smooth; const clamp = $1.clamp; const rng = $1.rng; const grid = $1.grid; const sat = $1.sat; const BODIES = $0.BODIES;
// Hair: thick shaped locks over a cap that hides the scalp. Units are head heights, like head.js.
// A lock starts on the skull, flows in its own direction, bends towards gravity, never enters the head, and ends in a point.



const C = [0, 0.575, -0.03], R = [0.337, 0.425, 0.405]; // the skull as an ellipsoid
const D2 = Math.PI / 180;
// az: 0 front, 90 their left, 180 back. el: 90 crown, 0 ear height
const dirOf = (az, el) => { const a = az * D2, e = el * D2; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
const skull = (az, el, off = 0) => { const d = dirOf(az, el); return [C[0] + d[0] * (R[0] + off), C[1] + d[1] * (R[1] + off), C[2] + d[2] * (R[2] + off)]; };
const field = (p, off) => { const x = (p[0] - C[0]) / (R[0] + off), y = (p[1] - C[1]) / (R[1] + off), z = (p[2] - C[2]) / (R[2] + off); return [Math.hypot(x, y, z), x / (R[0] + off), y / (R[1] + off), z / (R[2] + off)]; };
const ballN = (p) => V.norm([(p[0] - C[0]) / (R[0] * R[0]), (p[1] - C[1]) / (R[1] * R[1]), (p[2] - C[2]) / (R[2] * R[2])]);

// Path of one lock. o: az, el (root), to: [az, el] it flows towards, len, lift (height above the skull), g gravity, bend (sideways curl), waves, flip (tip turns out), hug (0..1 how closely it follows the skull)
function lockPath(o) {
  const n = o.n || 11, ds = o.len / (n - 1), lift = o.lift ?? 0.03, hug = o.hug ?? 1; let p = skull(o.az, o.el, lift * Math.max(0.3, (o.root ?? 0.3) * 0.85)); const P = [p], aim = skull(o.to[0], o.to[1], lift); let d = null;
  for (let i = 1; i < n; i++) {
    const t = i / (n - 1), f = field(p, 0), N = V.norm([f[1], f[2], f[3]]), flat = (v) => V.mad(v, N, -V.dot(v, N)); const on = hug * smooth(-0.45, 0.0, N[1]) * smooth(1.02, 0.7, t * (o.free ?? 0.75)); // 1 while lying on the head
    const to = V.norm(flat(V.sub(aim, p))), steer = d ? 0.5 * smooth(0.75, 0.2, t) : 1; let e = V.add(V.mul(d || to, 1), V.mul(to, steer)); e = V.add(e, V.mul([0, -1, 0], (o.g ?? 0.5) * (0.15 + 1.1 * t) * (0.35 + 0.9 * (1 - on)))); e = V.norm(e);
    const side = V.norm(V.cross(e, N)); e = V.norm(V.mad(e, side, (o.bend || 0) * 0.55 * Math.sin((0.15 + t) * Math.PI * (o.waves || 1)))); if (o.flip) e = V.norm(V.mad(e, N, o.flip * 0.7 * smooth(0.5, 1, t)));
    d = V.norm(V.mix(e, V.norm(flat(e)), on)); let q = V.mad(p, d, ds); const rt = o.root ?? 0.45, away = lift * (rt + (1.2 - rt) * Math.sin(Math.min(t * 1.25, 1) * Math.PI * 0.62)) * (1 - (o.sink ?? 0.2) * t); const h = field(q, away), k = [h[1], h[2], h[3]], kl = V.len(k), gap = (h[0] - 1) / kl; // signed distance to the shell the hair lies on
    q = V.mad(q, V.mul(k, 1 / kl), -(gap < 0 ? gap : gap * on)); p = q; P.push(p); }
  return P;
}
// Path drawn by hand: root (az, el) on the skull, then points [x, y, extra] seen from the front (extra = more distance from the face).
// Below the temples the hair hangs straight down instead of following the head inwards. o.back mirrors the drawing to the back of the head.
function lockThrough(o) {
  const n = o.n || 12, lift = o.lift ?? 0.05, S = o.back ? -1 : 1; const shell = (x, y, e = 0) => { const off = lift + e, qy = Math.max(0, (y - C[1]) / (R[1] + off)), qx = clamp(x / (R[0] + off), -0.985, 0.985), k = Math.sqrt(Math.max(0.03, 1 - qx * qx - qy * qy)); return [x, y, C[2] + S * k * (R[2] + off)]; };
  const r = skull(o.az, o.el, lift * (o.root ?? 0.8)), K = [r, ...o.pts.map((q, i) => (q.length === 4 ? q.slice(0, 3) : shell(q[0], q[1], (q[2] ?? 0) - lift * 0.62 * smooth(0.2, 1, (i + 1) / o.pts.length))))]; const P = []; const m = K.length - 1;
  for (let i = 0; i < n; i++) { const f = (i / (n - 1)) * m, j = Math.min(m - 1, Math.floor(f)), t = f - j, a = K[Math.max(0, j - 1)], b = K[j], c = K[j + 1], d = K[Math.min(m, j + 2)]; P.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); }
  return P;
}
// Solid lock along a path: a flattened leaf with a soft ridge. w width, th thickness, both in head heights
function lock(s, P, o, xf, lod = 2) {
  const n = P.length, w = o.w, th = o.th ?? w * 0.32, prof = o.prof || ((t) => (0.62 + 0.38 * Math.sin(Math.min(t * 2.4, 1) * Math.PI * 0.5)) * Math.pow(1 - Math.pow(t, o.point ?? 2.6), 0.8)); const base = s.count, K = lod === 2 ? 8 : 5; const id = o.id ?? 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), T = V.norm(V.sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)])); let O = o.from ? V.norm(V.sub(P[i], o.from)) : ballN(P[i]); if (o.out) O = V.norm(V.add(O, o.out)); O = V.norm(V.mad(O, T, -V.dot(O, T))); let S = V.cross(T, O); const tw = (o.twist || 0) * t; if (tw) { const c = Math.cos(tw), q = Math.sin(tw), O2 = V.add(V.mul(O, c), V.mul(S, q)); S = V.sub(V.mul(S, c), V.mul(O, q)); O = O2; }
    const W = Math.max(w * prof(t), 0.0004), H = Math.max(th * prof(t), 0.0004), bn = o.from ? O : ballN(P[i]);
    for (let k = 0; k < K; k++) {
      // section: 0 = one edge, half way = other edge; outside is a rounded ridge, inside nearly flat
      const a = (k / K) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), yy = y > 0 ? Math.pow(y, 0.9) : y * 0.45; const p = V.add(V.mad(P[i], S, x * W * 0.5), V.mul(O, yy * H)); const gn = V.norm(V.add(V.mul(S, x * H * 1.6), V.mul(O, (y > 0 ? y : y * 0.8) * W * 0.5)));
      const n1 = V.norm(V.mix(gn, bn, o.soft ?? 0.66)); const [q, w8] = xf(p, t, o); s.v(q, n1, [x * W * 0.5, t * (o.len || 1)], w8, [MAT.HAIR, 0, (o.shade ?? 1) * lerp(0.93, 1, smooth(0, 0.3, t)) * (y < -0.2 ? 0.72 : 1), Math.round(id * 255) & 255], (o.line ?? 1) * lerp(0.9, 0.5, t), gn);
    }
    if (i) for (let k = 0; k < K; k++) { const a = base + (i - 1) * K + k, b = base + (i - 1) * K + ((k + 1) % K), c = b + K, d = a + K; s.I.push(a, d, c, a, c, b); }
  }
}

// height of the hairline round the head, by azimuth
const LINE = curve([[0, 0.835], [25, 0.84], [45, 0.8], [60, 0.69], [72, 0.52], [82, 0.45], [96, 0.52], [112, 0.43], [130, 0.29], [150, 0.22], [180, 0.2]]);
function cap(s, xf, o = {}, lod = 2) {
  const nu = [12, 24, 40][lod], nv = [4, 7, 12][lod], off = o.off ?? 0.022, line = o.line || LINE;
  const G = grid(nu, nv, (i, j) => { const az = (i / nu) * 360, a = az > 180 ? 360 - az : az, y = line(a) + (o.drop || 0); const E = (h) => Math.asin(clamp((h - C[1]) / (R[1] + off), -0.95, 0.95)) / D2, e0 = o.band ? E(o.band(az)) : 90, e1 = Math.min(e0, E(y)), t = j / nv, el = lerp(e0, e1, t); const p = skull(az, el, off * (1 - 0.55 * smooth(0.75, 1, t)) + (o.bump ? o.bump(az, el) : 0)); const [q, w] = xf(p, 0, {}); return { p: q, n: ballN(p), u: [az / 60, t * 0.5], w, m: [MAT.HAIR, 0, 0.9, 40], l: t > 0.9 ? 0.4 : 0.8, n0: [0, 1, 0] }; }, { wrap: true, flip: true }); s.add(G);
}

// Rows of locks: a compact way to say "from here to there, this many, this long"
function row(list, o) { const r = rng(o.seed || 1), j = o.jit ?? 0.5; for (let i = 0; i < o.n; i++) { const t = o.n > 1 ? i / (o.n - 1) : 0.5, v = (a) => (Array.isArray(a) ? (a.length === 3 ? (t < 0.5 ? lerp(a[0], a[1], t * 2) : lerp(a[1], a[2], t * 2 - 1)) : lerp(a[0], a[1], t)) : a), k = () => (r() - 0.5) * 2 * j; const step = Math.abs((v(o.az) - (Array.isArray(o.az) ? o.az[0] : o.az)) / Math.max(1, i)) || 0; list.push({ az: v(o.az) + k() * 5, el: v(o.el) + k() * 4, to: [v(o.ta) + k() * 7, v(o.te) + k() * 5], len: v(o.len) * (1 + k() * 0.16), w: v(o.w) * (1 + k() * 0.22), th: o.th ? v(o.th) : undefined, lift: (v(o.lift) ?? 0.03) * (1 + k() * 0.3), g: v(o.g ?? 0.5), bend: (v(o.bend ?? 0)) + k() * (o.wild ?? 0.25), flip: v(o.flip ?? 0) * (1 + k() * 0.5), shade: o.shade, sink: o.sink, soft: o.soft, twist: k() * (o.tw ?? 0.3), id: r(), point: o.point, prof: o.prof, root: o.root, sec: o.sec, waves: o.waves, lodMin: r() < (o.keep ?? 0.6) ? 1 : 2 }); } return list; }

$3 = { skull: skull, ballN: ballN, lockPath: lockPath, lockThrough: lockThrough, lock: lock, cap: cap, row: row }; __reg["src/people/geo/hair.js"] = $3;
}
// ---- src/people/geo/styles.js
{
const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const rng = $1.rng; const row = $3.row; const skull = $3.skull;
// All hair styles except Arko's (hairstyles.js). Units: head heights above the chin, x to their left, z forward.



const front = (L) => (az, el, pts, w, lift, id, o = {}) => L.push({ az, el, pts, w, lift, id, sec: 'F', lodMin: w > 0.08 ? 0 : 2, point: 2.1, th: w * 0.34, len: 0.6, ...o });
const both = (f) => { f(1); f(-1); }; const az = (s, a) => (s > 0 ? a : 360 - a);
// hairlines by azimuth
const FEM = curve([[0, 0.855], [20, 0.845], [42, 0.78], [58, 0.66], [70, 0.52], [82, 0.45], [96, 0.5], [112, 0.38], [135, 0.2], [180, 0.12]]);
const RECEDE = curve([[0, 0.93], [22, 0.975], [40, 0.9], [58, 0.72], [72, 0.52], [82, 0.45], [96, 0.52], [112, 0.43], [130, 0.29], [150, 0.22], [180, 0.2]]);
// weights of hair that hangs below the head
const hang = (p) => { const a = smooth(0.35, 0.05, p[1]), b = smooth(-0.05, -0.55, p[1]); return { head: 1 - a, hairB: a * (1 - b), hairE: a * b }; };

// hair drawn back from a middle parting to a point behind: broad flat pieces that show as clean shapes
function drawnBack(L, o = {}) {
  const to = o.to || [180, 2], seed = o.seed || 60, lift = o.lift ?? 0.042; both((s) => { row(L, { n: o.n || 7, az: [az(s, 7), az(s, 24), az(s, 150)], el: [60, 80, 84], ta: az(s, to[0] - 14), te: [to[1] - 8, to[1], to[1] + 10], len: [0.92, 0.82, 0.5], w: [0.17, 0.17, 0.15], lift, root: 0.85, g: 0.1, sink: 0.35, seed: seed + s, wild: 0.08, jit: 0.25, point: 3.4, tw: 0.1, sec: 'H', keep: 1 }); row(L, { n: 3, az: [az(s, 58), az(s, 100)], el: [38, 20], ta: az(s, to[0] - 10), te: [to[1] - 14, to[1] - 6], len: [0.66, 0.5], w: 0.13, lift: lift * 0.8, root: 0.7, g: 0.12, seed: seed + 5 + s, wild: 0.06, jit: 0.25, point: 3.2, sec: 'H', keep: 1 }); });
  row(L, { n: 5, az: [140, 180, 220], el: [-16, -22, -16], ta: 180, te: to[1] - 6, len: [0.3, 0.24, 0.3], w: 0.12, lift: lift * 0.7, root: 0.5, g: -0.4, seed: seed + 9, wild: 0.08, jit: 0.2, sec: 'H', shade: 0.88 });
}
// wound knot at c (centre), radius r; axis = the way it faces
function knot(L, c, r, o = {}) {
  const ax = V.norm(o.axis || [0, 0.1, -1]), u = V.norm(V.cross([1, 0, 0.01], ax)), v = V.cross(ax, u), turns = o.turns || 3; const rd = rng(o.seed || 3); for (let q = 0; q < turns; q++) { const P = [], a0 = (q / turns) * Math.PI * 2 + 0.4, n = 11; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = a0 + t * (o.wind ?? 3.7), rr = r * lerp(0.80, 0.34, t), up = r * lerp(-0.25, 0.62, Math.pow(t, 0.8)); P.push(V.add(V.add(c, V.mul(ax, up)), V.add(V.mul(u, Math.cos(a) * rr), V.mul(v, Math.sin(a) * rr)))); } L.push({ raw: P, w: r * 1.05, th: r * 0.5, id: rd(), out: V.mul(ax, 1.4), from: c, prof: (t) => 0.75 + 0.25 * Math.sin(t * 3.1) - 0.35 * smooth(0.85, 1, t), len: 0.9, wf: o.wf, lodMin: 0, soft: 0.45 }); }
  for (let q = 0; q < 6; q++) { const P = [], a0 = (q / 6) * Math.PI * 2, n = 7; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = a0 + t * 1.9; P.push(V.add(V.add(c, V.mul(ax, r * lerp(-0.62, 0.35, t))), V.add(V.mul(u, Math.cos(a) * r * 0.86 * Math.sin(0.9 + t * 1.6)), V.mul(v, Math.sin(a) * r * 0.86 * Math.sin(0.9 + t * 1.6))))); } L.push({ raw: P, w: r * 0.95, th: r * 0.34, id: rd(), from: c, prof: (t) => 0.8 + 0.2 * Math.sin(t * 3.1), len: 0.6, wf: o.wf, lodMin: 0, soft: 0.45 }); }
}
// plait: pairs of lobes down a path; w half width. Ends in a tuft below a band
function plait(L, path, w, n, o = {}) {
  const P = (t) => { const f = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(f)); return V.mix(path[i], path[i + 1], f - i); }; const rd = rng(o.seed || 9), out = o.out || [0, 0, -1]; for (let i = 0; i < n; i++) { const t = i / n, c = P(t), d = V.norm(V.sub(P(Math.min(1, t + 0.05)), P(Math.max(0, t - 0.05)))), side = V.norm(V.cross(d, out)), k = lerp(1, 0.62, t), s = i % 2 ? 1 : -1, st = V.len(V.sub(P(1), P(0))) / n; const pts = []; for (let j = 0; j < 6; j++) { const q = j / 5; pts.push(V.add(V.add(c, V.mul(d, st * (-0.75 + 2.1 * q))), V.add(V.mul(side, s * w * k * (0.62 * Math.sin((0.25 + q * 0.75) * Math.PI) + 0.05)), V.mul(V.norm(out), w * 0.34 * Math.sin((0.1 + q * 0.7) * Math.PI))))); } L.push({ raw: pts, w: w * k * 1.12, th: w * k * 0.62, id: rd(), out: V.mul(V.norm(out), 3), prof: (x) => Math.pow(Math.sin((0.12 + 0.82 * x) * Math.PI), 0.6), len: 0.35, wf: hang, lodMin: 0, soft: 0.35, sides: 1 }); }
  const e = P(1), d = V.norm(V.sub(P(1), P(0.9))); for (let q = 0; q < 4; q++) { const a = (q - 1.5) * 0.3, pts = []; for (let j = 0; j < 6; j++) { const t = j / 5; pts.push([e[0] + a * w * 1.2 * Math.sin(t * 2), e[1] + d[1] * t * w * 2.6, e[2] + (out[2] || 0) * 0.02 * Math.sin(t * 3)]); } L.push({ raw: pts, w: w * 0.7, th: w * 0.36, id: rd(), out: V.mul(V.norm(out), 3), len: 0.3, wf: hang, lodMin: q % 2 ? 2 : 0, point: 2 }); }
}

const MORE = {
  // ---------------------------------------------------------------- men
  // office cut with a side parting
  neat: { cap: { off: 0.035, bump: (a, el) => 0.04 * smooth(45, 85, el) }, make() { const L = [], f = front(L); row(L, { n: 9, az: [100, 180, 260], el: [6, 0, 6], ta: [104, 180, 256], te: [-34, -42, -34], len: [0.2, 0.24, 0.2], w: 0.14, lift: 0.028, g: 0.6, seed: 3, sec: 'B', shade: 0.9 }); row(L, { n: 9, az: [92, 180, 268], el: [36, 30, 36], ta: [96, 180, 264], te: [-12, -20, -12], len: [0.32, 0.34, 0.32], w: 0.16, lift: 0.045, g: 0.5, seed: 5, sec: 'B' }); both((s) => row(L, { n: 5, az: [az(s, 56), az(s, 112)], el: [40, 34], ta: [az(s, 84), az(s, 124)], te: [-10, -14], len: [0.32, 0.32], w: 0.13, lift: 0.04, g: 0.45, seed: 11 + s, sec: s > 0 ? 'L' : 'R' })); row(L, { n: 9, az: [40, 180, 320], el: [78, 72, 78], ta: [90, 180, 270], te: [26, 14, 26], len: 0.42, w: 0.17, lift: 0.075, root: 0.95, g: 0.3, seed: 31 }); f(-22, 66, [[-0.04, 0.955], [0.13, 0.915], [0.25, 0.80]], 0.15, 0.085, 0.7); f(-14, 72, [[0.02, 0.985], [0.18, 0.93], [0.30, 0.78]], 0.15, 0.08, 0.3); f(-30, 60, [[-0.13, 0.925], [0.03, 0.905], [0.16, 0.84]], 0.12, 0.09, 0.5); f(-34, 66, [[-0.22, 0.90], [-0.29, 0.80], [-0.325, 0.66]], 0.12, 0.06, 0.15); f(-44, 62, [[-0.28, 0.83], [-0.33, 0.70], [-0.335, 0.55]], 0.1, 0.05, 0.9); f(40, 58, [[0.29, 0.83], [0.335, 0.70], [0.34, 0.55]], 0.11, 0.055, 0.6); return L; } },
  // Raja and the young: short at the sides, pushed up in front
  wiry: { cap: { off: 0.03, bump: (a, el) => 0.05 * smooth(45, 85, el) }, make() { const L = [], f = front(L); row(L, { n: 10, az: [96, 180, 264], el: [10, 2, 10], ta: [100, 180, 260], te: [-30, -38, -30], len: 0.18, w: 0.1, lift: 0.022, g: 0.5, seed: 3, sec: 'B', shade: 0.88, jit: 0.9 }); both((s) => row(L, { n: 6, az: [az(s, 58), az(s, 118)], el: [36, 30], ta: [az(s, 80), az(s, 124)], te: [-6, -10], len: 0.2, w: 0.09, lift: 0.028, g: 0.4, seed: 14 + s, jit: 0.9 })); row(L, { n: 12, az: [70, 180, 290], el: [56, 48, 56], ta: [84, 180, 276], te: [10, 0, 10], len: 0.32, w: 0.12, lift: 0.06, g: 0.25, flip: 0.4, seed: 22, jit: 1 }); row(L, { n: 12, az: [30, 180, 330], el: [80, 74, 80], ta: [60, 180, 300], te: [40, 28, 40], len: 0.3, w: 0.11, lift: 0.12, root: 0.8, g: 0.05, flip: 0.5, seed: 33, jit: 1, wild: 0.4 }); for (const [a, x0, x1, y1, w] of [[-38, -0.24, -0.30, 0.90, 0.1], [-24, -0.15, -0.19, 0.98, 0.12], [-9, -0.05, -0.05, 1.01, 0.125], [8, 0.05, 0.08, 1.0, 0.125], [24, 0.14, 0.2, 0.96, 0.115], [40, 0.23, 0.30, 0.88, 0.1]]) f(a, 72, [[x0, 1.05, 0.10, 1], [(x0 + x1) / 2, y1 + 0.075, 0.24, 1], [x1, y1 + 0.02, 0.33 - Math.abs(x1) * 0.45, 1]], w, 0.09, (a + 40) / 90, { point: 1.7 }); both((s) => { f(s * 46, 54, [[s * 0.31, 0.78], [s * 0.342, 0.64], [s * 0.335, 0.5]], 0.09, 0.035, 0.4); }); return L; } },
  // very short all over
  crop: { cap: { off: 0.034 }, make() { const L = []; row(L, { n: 12, az: [70, 180, 290], el: [20, 14, 20], ta: [80, 180, 280], te: [-20, -30, -20], len: 0.18, w: 0.12, lift: 0.03, g: 0.4, seed: 3, sec: 'B' }); row(L, { n: 12, az: [40, 180, 320], el: [62, 56, 62], ta: [70, 180, 290], te: [16, 10, 16], len: 0.26, w: 0.15, lift: 0.045, g: 0.3, seed: 5 }); const f = front(L); for (const [a, x, y] of [[-34, -0.24, 0.82], [-14, -0.08, 0.862], [6, 0.07, 0.862], [26, 0.2, 0.835]]) f(a, 64, [[x * 0.95, 0.92], [x, y]], 0.13, 0.045, (a + 40) / 90); both((s) => f(s * 48, 50, [[s * 0.32, 0.72], [s * 0.34, 0.56]], 0.09, 0.034, 0.3)); return L; } },
  // gone at the temples, combed back
  receding: { cap: { off: 0.046, line: RECEDE }, make() { const L = []; row(L, { n: 9, az: [96, 180, 264], el: [8, 0, 8], ta: [104, 180, 256], te: [-32, -40, -32], len: 0.22, w: 0.13, lift: 0.028, g: 0.5, seed: 3, sec: 'B' }); both((s) => row(L, { n: 6, az: [az(s, 60), az(s, 116)], el: [36, 32], ta: [az(s, 98), az(s, 140)], te: [-6, -14], len: 0.32, w: 0.12, lift: 0.036, g: 0.3, seed: 12 + s })); row(L, { n: 9, az: [-20, 0, 20], el: [60, 62, 60], ta: [200, 180, 160], te: [50, 46, 50], len: 0.62, w: 0.13, lift: 0.05, root: 0.5, g: 0.1, seed: 24, jit: 0.5 }); row(L, { n: 8, az: [110, 180, 250], el: [66, 60, 66], ta: [130, 180, 230], te: [10, 0, 10], len: 0.36, w: 0.14, lift: 0.045, g: 0.3, seed: 31 }); return L; } },
  // only a wreath round the sides
  bald: { cap: { off: 0.016, band: (az) => 0.60 + 0.05 * Math.cos((az * Math.PI) / 180) }, make() { const L = []; row(L, { n: 16, az: [72, 180, 288], el: [16, 14, 16], ta: [84, 180, 276], te: [-24, -34, -24], len: [0.2, 0.26, 0.2], w: 0.10, lift: 0.03, root: 0.12, g: 0.5, seed: 3, sec: 'B', jit: 0.9, prof: (t) => Math.sin(Math.min(1, t * 1.5 + 0.12) * Math.PI * 0.62) }); row(L, { n: 13, az: [80, 180, 280], el: [2, -6, 2], ta: [94, 180, 266], te: [-40, -46, -40], len: 0.18, w: 0.10, lift: 0.024, root: 0.3, g: 0.5, seed: 8, sec: 'B', jit: 0.7, shade: 0.92 }); return L; } },
  shaved: { cap: { off: 0.022 }, make() { return []; } },
  // school boy: a fringe cut at home
  boy: { cap: { off: 0.045, bump: (a, el) => 0.05 * smooth(48, 86, el) }, make() { const L = [], f = front(L); row(L, { n: 9, az: [100, 180, 260], el: [6, -2, 6], ta: [104, 180, 256], te: [-34, -44, -34], len: 0.24, w: 0.15, lift: 0.036, g: 0.6, seed: 3, sec: 'B' }); row(L, { n: 9, az: [92, 180, 268], el: [40, 34, 40], ta: [96, 180, 264], te: [-10, -18, -10], len: 0.38, w: 0.17, lift: 0.06, g: 0.5, seed: 5, sec: 'B' }); both((s) => row(L, { n: 5, az: [az(s, 58), az(s, 112)], el: [44, 40], ta: [az(s, 72), az(s, 116)], te: [-12, -14], len: 0.36, w: 0.14, lift: 0.05, g: 0.6, seed: 11 + s, sec: s > 0 ? 'L' : 'R' })); row(L, { n: 10, az: [40, 180, 320], el: [82, 76, 82], ta: [66, 180, 294], te: [20, 10, 20], len: 0.46, w: 0.19, lift: 0.09, root: 1, g: 0.35, seed: 31 }); for (const [a, x, y, id] of [[-46, -0.3, 0.62, 0.2], [-30, -0.2, 0.655, 0.6], [-14, -0.1, 0.665, 0.35], [2, 0.01, 0.66, 0.8], [18, 0.12, 0.668, 0.1], [32, 0.215, 0.65, 0.5], [48, 0.305, 0.61, 0.9]]) f(a, 76, [[x * 0.92, 0.9], [x, 0.78], [x * 0.96 + 0.012, y]], 0.145, 0.085, id); L.push({ az: 160, el: 80, to: [150, 20], len: 0.2, w: 0.05, lift: 0.16, root: 0.6, g: 0, hug: 0.3, flip: 1.2, id: 0.4 }); return L; } },
  // ---------------------------------------------------------------- women
  // middle parting and a low knot at the nape
  bun: { cap: { off: 0.036, line: FEM }, make() { const L = [], f = front(L); drawnBack(L, { to: [180, -16] }); knot(L, [0, 0.27, -0.5], 0.155, { seed: 5 }); both((s) => f(s * 16, 62, [[s * 0.15, 0.87], [s * 0.275, 0.735], [s * 0.335, 0.56]], 0.10, 0.036, s > 0 ? 0.3 : 0.7, { point: 3 })); return L; } },
  // Titir: pushed up on top of the head and held by a brush; short ends escape everywhere
  brush: { cap: { off: 0.04, line: FEM }, make() {
    const L = [], f = front(L); both((s) => { row(L, { n: 7, az: [az(s, 14), az(s, 60), az(s, 150)], el: [44, 24, 6], ta: az(s, 172), te: [62, 60, 56], len: [0.5, 0.52, 0.5], w: 0.15, lift: 0.05, root: 0.55, g: -0.35, seed: 40 + s, wild: 0.12, jit: 0.4, point: 3, sec: 'H', keep: 1 }); row(L, { n: 5, az: [az(s, 112), az(s, 176)], el: [-12, -20], ta: 180, te: [50, 44], len: 0.52, w: 0.13, lift: 0.04, root: 0.5, g: -0.6, seed: 50 + s, wild: 0.1, jit: 0.3, sec: 'H', shade: 0.9, keep: 1 }); });
    knot(L, [0, 0.98, -0.32], 0.19, { axis: [0, 0.86, -0.5], turns: 4, wind: 4.4, seed: 8 }); const T = [[0.12, 1.12, -0.3], [-0.14, 1.12, -0.42], [0.02, 1.2, -0.45], [0.16, 1.0, -0.5], [-0.17, 0.98, -0.36]]; T.forEach((p, i) => { const d = V.norm(V.sub(p, [0, 0.98, -0.34])); L.push({ raw: [0, 1, 2, 3, 4].map((j) => V.add(V.mad(p, d, j * 0.035 - 0.03), [0, -0.006 * j * j, 0])), w: 0.07, th: 0.025, id: i / 5, out: d, len: 0.3, lodMin: 2, point: 1.6 }); });
    // loose pieces round the face
    f(-8, 66, [[-0.09, 0.86], [-0.2, 0.755], [-0.225, 0.6]], 0.105, 0.075, 0.2); f(8, 66, [[0.05, 0.875], [0.16, 0.775], [0.205, 0.635]], 0.115, 0.08, 0.6); f(-24, 60, [[-0.23, 0.80], [-0.325, 0.62], [-0.30, 0.40]], 0.09, 0.055, 0.8); f(26, 60, [[0.24, 0.80], [0.335, 0.63], [0.312, 0.36]], 0.10, 0.055, 0.35); f(-2, 68, [[-0.02, 0.86], [-0.075, 0.77], [-0.06, 0.67]], 0.05, 0.088, 0.9); f(34, 56, [[0.31, 0.72], [0.352, 0.5], [0.315, 0.24]], 0.05, 0.04, 0.1); f(-36, 56, [[-0.31, 0.72], [-0.35, 0.48], [-0.32, 0.27]], 0.045, 0.04, 0.5); row(L, { n: 5, az: [140, 180, 220], el: [-20, -26, -20], ta: [136, 180, 224], te: [-64, -70, -64], len: [0.16, 0.12, 0.16], w: 0.05, lift: 0.03, g: 0.8, flip: 0.5, seed: 77, sec: 'B' }); return L; } },
  // one neat plait down the back
  plait: { cap: { off: 0.036, line: FEM }, make() { const L = [], f = front(L); drawnBack(L, { to: [180, -14] }); plait(L, [[0, 0.33, -0.47], [0, 0.1, -0.56], [0.01, -0.2, -0.63], [0.02, -0.6, -0.68], [0.02, -1.05, -0.66], [0.01, -1.5, -0.62]], 0.13, 14); both((s) => f(s * 15, 62, [[s * 0.15, 0.87], [s * 0.275, 0.74], [s * 0.335, 0.57]], 0.10, 0.036, s > 0 ? 0.3 : 0.7, { point: 3 })); return L; } },
  // two plaits over the shoulders (school girls, newcomers)
  plaits: { cap: { off: 0.036, line: FEM }, make() { const L = [], f = front(L); both((s) => { row(L, { n: 6, az: [az(s, 7), az(s, 26), az(s, 168)], el: [60, 80, 60], ta: az(s, 128), te: [-18, -12, -16], len: [0.8, 0.72, 0.5], w: 0.17, lift: 0.042, root: 0.85, g: 0.1, sink: 0.35, seed: 60 + s, wild: 0.08, jit: 0.25, point: 3.4, tw: 0.1, sec: 'H', keep: 1 }); row(L, { n: 3, az: [az(s, 170), az(s, 176)], el: [20, -18], ta: az(s, 126), te: -20, len: 0.42, w: 0.14, lift: 0.034, seed: 70 + s, g: 0.1, sec: 'H', jit: 0.2, keep: 1 }); plait(L, [[s * 0.30, 0.24, -0.2], [s * 0.36, 0.06, -0.17], [s * 0.40, -0.12, 0.02], [s * 0.36, -0.36, 0.40], [s * 0.34, -0.72, 0.50]], 0.088, 9, { out: [s * 0.45, 0.1, 0.9], seed: 4 + s }); f(s * 15, 62, [[s * 0.15, 0.87], [s * 0.275, 0.74], [s * 0.335, 0.57]], 0.10, 0.036, s > 0 ? 0.3 : 0.7, { point: 3 }); }); return L; } },
  // open hair to the shoulder blades
  long: { cap: { off: 0.045, line: FEM, bump: (a, el) => 0.03 * smooth(48, 86, el) }, make() { const L = [], f = front(L), r = rng(4); for (let i = 0; i < 11; i++) { const q = i / 10 * 2 - 1, a = 180 + q * 84, x = Math.sin((180 + q * 84) * Math.PI / 180) * 0.40, e = -0.78 + 0.16 * q * q + (r() - 0.5) * 0.1; L.push({ az: a, el: 52 + 10 * r(), pts: [[x * 0.95, 0.42, lerp(-0.47, -0.12, Math.abs(q) ** 1.6), 1], [x * 1.0, 0.1, lerp(-0.54, -0.16, Math.abs(q) ** 1.6), 1], [x * 1.0, -0.22, lerp(-0.62, -0.28, Math.abs(q) ** 2), 1], [x * 0.93 + (r() - 0.5) * 0.06, e, lerp(-0.68, -0.5, Math.abs(q) ** 2), 1]], w: 0.2, th: 0.06, lift: 0.08, back: true, id: r(), wf: hang, lodMin: 0, point: 4, len: 1.4, n: 14 }); } row(L, { n: 9, az: [40, 180, 320], el: [82, 74, 82], ta: [84, 180, 276], te: [8, -2, 8], len: 0.6, w: 0.19, lift: 0.09, root: 1, g: 0.3, seed: 31, sec: 'H' }); both((s) => { f(s * 10, 68, [[s * 0.14, 0.88], [s * 0.285, 0.72], [s * 0.345, 0.48]], 0.14, 0.06, s > 0 ? 0.3 : 0.7, { point: 3 }); L.push({ az: s * 40, el: 58, pts: [[s * 0.35, 0.62, 0.12, 1], [s * 0.38, 0.32, 0.08, 1], [s * 0.37, 0.02, 0.07, 1], [s * 0.38, -0.34, 0.24, 1], [s * 0.34, -0.66, 0.34, 1]], w: 0.15, th: 0.05, lift: 0.05, id: 0.5 + s * 0.3, wf: (p) => { const q = smooth(0.4, -0.1, p[1]); return { head: 1 - q, [s > 0 ? 'hairL' : 'hairR']: q }; }, lodMin: 0, point: 3.2, len: 1.2, n: 13 }); }); return L; } },
  pony: { cap: { off: 0.036, line: FEM }, make() { const L = [], f = front(L); drawnBack(L, { to: [180, 26] }); const r = rng(6); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, x = Math.cos(a) * 0.055, z = Math.sin(a) * 0.05; L.push({ raw: [[x * 0.5, 0.62, -0.46 + z * 0.5], [x * 1.3, 0.62, -0.62 + z], [x * 1.9, 0.42, -0.72 + z], [x * 2.1, 0.1, -0.73 + z], [x * 1.9, -0.25, -0.72 + z], [x * 1.0, -0.62 - r() * 0.12, -0.70 + z * 0.6]], w: 0.13, th: 0.06, from: [0, 0.2, -0.68], id: r(), wf: (p) => { const q = smooth(-0.5, -0.66, p[2]); return { head: 1 - q, hairB: q * 0.4, hairE: q * 0.6 }; }, lodMin: i % 2 ? 1 : 0, point: 3, len: 1 }); } both((s) => f(s * 15, 62, [[s * 0.15, 0.87], [s * 0.275, 0.74], [s * 0.335, 0.57]], 0.09, 0.036, s > 0 ? 0.3 : 0.7, { point: 3 })); return L; } },
  bob: { cap: { off: 0.05, line: FEM, bump: (a, el) => 0.05 * smooth(48, 86, el) }, make() { const L = [], f = front(L); row(L, { n: 13, az: [78, 180, 282], el: [30, 20, 30], ta: [80, 180, 280], te: [-50, -52, -50], len: [0.62, 0.52, 0.62], w: 0.18, lift: 0.085, g: 0.9, seed: 3, sec: 'B', flip: -0.25 }); row(L, { n: 10, az: [40, 180, 320], el: [82, 74, 82], ta: [80, 180, 280], te: [0, -10, 0], len: 0.62, w: 0.2, lift: 0.1, root: 1, g: 0.4, seed: 31 }); both((s) => { f(s * 12, 68, [[s * 0.16, 0.88], [s * 0.3, 0.72], [s * 0.36, 0.44], [s * 0.325, 0.16]], 0.15, 0.07, s > 0 ? 0.3 : 0.7, { point: 3 }); f(s * 38, 60, [[s * 0.35, 0.66], [s * 0.385, 0.4], [s * 0.35, 0.12]], 0.16, 0.07, s > 0 ? 0.5 : 0.1, { point: 3 }); }); return L; } },
};
void skull;

$4 = { MORE: MORE }; __reg["src/people/geo/styles.js"] = $4;
}
// ---- src/people/geo/hairstyles.js
{
const Surf = $1.Surf; const lerp = $1.lerp; const smooth = $1.smooth; const rng = $1.rng; const BODIES = $0.BODIES; const lock = $3.lock; const lockPath = $3.lockPath; const lockThrough = $3.lockThrough; const cap = $3.cap; const row = $3.row; const MORE = $4.MORE;
// Hair styles, drawn as rows of locks. See hair.js for the meaning of the numbers.





// piece of fringe drawn from the front: root, points, width, lift
const front = (L) => (az, el, pts, w, lift, id, o = {}) => L.push({ az, el, pts, w, lift, id, sec: 'F', lodMin: w > 0.08 ? 0 : 2, point: 2.1, th: w * 0.34, len: 0.6, ...o });
const HAIR = {
  // Arko: thick, wavy, a little too long, parted on his right; some of it never lies down
  arko: { cap: { off: 0.05, bump: (az, el) => 0.075 * smooth(52, 88, el) }, make() {
    const L = [], f = front(L);
    // nape, then the layers above it
    row(L, { n: 8, az: [122, 180, 238], el: [-16, -22, -16], ta: [116, 180, 244], te: [-60, -66, -60], len: [0.22, 0.27, 0.22], w: 0.13, lift: 0.035, g: 0.7, flip: 0.7, shade: 0.84, seed: 3, sec: 'B' });
    row(L, { n: 9, az: [104, 180, 256], el: [10, 6, 10], ta: [100, 180, 260], te: [-45, -52, -45], len: [0.34, 0.4, 0.34], w: 0.165, lift: 0.055, g: 0.6, flip: 0.65, shade: 0.92, seed: 5, sec: 'B', jit: 0.8 });
    row(L, { n: 9, az: [92, 180, 268], el: [38, 34, 38], ta: [92, 180, 268], te: [-20, -26, -20], len: [0.43, 0.47, 0.43], w: 0.18, lift: 0.082, g: 0.5, flip: 0.55, seed: 9, sec: 'B', jit: 0.8 });
    // sides over the top of the ears
    for (const s of [1, -1]) { const a = (x) => (s > 0 ? x : 360 - x); row(L, { n: 4, az: [a(68), a(114)], el: [22, 20], ta: [a(74), a(120)], te: [-32, -36], len: [0.28, 0.33], w: 0.12, lift: 0.045, g: 0.7, bend: 0.15 * s, flip: 0.4, shade: 0.94, seed: 11 + s, sec: s > 0 ? 'L' : 'R' }); row(L, { n: 5, az: [a(60), a(112)], el: [46, 48], ta: [a(72), a(112)], te: [-8, -6], len: [0.38, 0.42], w: 0.15, lift: 0.078, g: 0.55, bend: 0.15 * s, flip: 0.35, seed: 21 + s, sec: s > 0 ? 'L' : 'R', jit: 0.7 }); }
    // crown: out of the whorl at the back of the head, already high at the root so that the top is one full shape
    row(L, { n: 10, az: [48, 180, 312], el: [80, 74, 80], ta: [62, 180, 298], te: [20, 10, 20], len: [0.46, 0.52, 0.46], w: 0.2, lift: 0.125, root: 1.0, g: 0.4, flip: 0.35, seed: 31, wild: 0.5, jit: 0.8 });
    row(L, { n: 5, az: [140, 180, 230], el: [84, 80, 84], ta: [110, 180, 250], te: [40, 34, 40], len: 0.3, w: 0.13, lift: 0.15, root: 0.9, g: 0.3, flip: 0.5, seed: 44, wild: 0.6, jit: 1 });
    // fringe: swept to his left from the parting, the big pieces first
    f(10, 78, [[0.13, 0.90], [0.205, 0.76], [0.175, 0.585]], 0.165, 0.1, 0.7);
    f(28, 74, [[0.23, 0.86], [0.295, 0.70], [0.272, 0.52]], 0.16, 0.088, 0.35);
    f(-14, 80, [[0.035, 0.90], [0.092, 0.76], [0.038, 0.565]], 0.16, 0.112, 0.15);
    f(46, 68, [[0.31, 0.80], [0.352, 0.62], [0.338, 0.41]], 0.13, 0.066, 0.55);
    // to his right of the parting, curling inwards
    f(-34, 76, [[-0.165, 0.90], [-0.185, 0.755], [-0.105, 0.60]], 0.15, 0.1, 0.85);
    f(-46, 72, [[-0.255, 0.85], [-0.285, 0.70], [-0.232, 0.535]], 0.145, 0.085, 0.45);
    f(-58, 64, [[-0.33, 0.77], [-0.362, 0.60], [-0.335, 0.41]], 0.125, 0.062, 0.1);
    // thin ones between
    f(-20, 76, [[-0.055, 0.88], [-0.06, 0.76], [-0.028, 0.65]], 0.06, 0.118, 0.95); f(4, 74, [[0.10, 0.86], [0.135, 0.74], [0.112, 0.63]], 0.055, 0.108, 0.3); f(30, 70, [[0.25, 0.82], [0.262, 0.68], [0.222, 0.575]], 0.05, 0.1, 0.62); f(-40, 72, [[-0.215, 0.85], [-0.225, 0.72], [-0.17, 0.605]], 0.045, 0.1, 0.25);
    // a few that will not lie down
    L.push({ az: 165, el: 78, to: [190, 30], len: 0.26, w: 0.06, lift: 0.17, root: 0.6, g: 0.1, hug: 0.4, flip: 0.9, id: 0.2 }, { az: 232, el: 66, to: [262, 14], len: 0.3, w: 0.065, lift: 0.14, root: 0.7, g: 0.25, hug: 0.5, flip: 0.7, id: 0.8 }, { az: 118, el: 66, to: [96, 18], len: 0.29, w: 0.065, lift: 0.14, root: 0.7, g: 0.25, hug: 0.5, flip: 0.6, id: 0.5 });
    return L; } },
};
Object.assign(HAIR, MORE);
// Where each kind of lock hangs from: tips follow the light springs
const SEC = { B: (t) => ({ head: 1 - 0.75 * smooth(0.25, 1, t), hairB: 0.75 * smooth(0.25, 1, t) }), L: (t) => ({ head: 1 - 0.7 * smooth(0.3, 1, t), hairL: 0.7 * smooth(0.3, 1, t) }), R: (t) => ({ head: 1 - 0.7 * smooth(0.3, 1, t), hairR: 0.7 * smooth(0.3, 1, t) }), F: (t) => ({ head: 1 - 0.4 * smooth(0.4, 1, t), hairL: 0.2 * smooth(0.4, 1, t), hairR: 0.2 * smooth(0.4, 1, t) }) };
// Shadow the hair drops on the face, painted into a small chart picture (u -0.42..0.42, v 0.3..0.9). 128 x 96 bytes, 255 = in shadow
const HS = { w: 128, h: 96, u0: -0.42, u1: 0.42, v0: 0.3, v1: 0.9 };
function hairShade(body, hair, out = new Uint8Array(HS.w * HS.h)) {
  const b = BODIES[body] || body, H = b.hd, n = hair.count, U = new Float32Array(n * 2); const px = (u) => ((u - HS.u0) / (HS.u1 - HS.u0)) * HS.w, py = (v) => ((v - HS.v0) / (HS.v1 - HS.v0)) * HS.h;
  for (let i = 0; i < n; i++) { const x = hair.P[i * 3] / H, y = (hair.P[i * 3 + 1] - b.chin) / H, z = (hair.P[i * 3 + 2] - b.headZ) / H; const az = Math.atan2(x, z + 0.03), r = Math.hypot(x, z + 0.03), skin = 0.335 + 0.075 * Math.cos(az) ** 2, gap = Math.max(0, r - skin) + 0.012; if (z < 0) { U[i * 2] = 1e4; continue; } U[i * 2] = px(az * 0.385 - gap * 0.22); U[i * 2 + 1] = py(y - gap * 0.62 - 0.018); }
  const T = hair.I; for (let t = 0; t < T.length; t += 3) { const [a, c, d] = [T[t] * 2, T[t + 1] * 2, T[t + 2] * 2]; const ax = U[a], ay = U[a + 1], bx = U[c], by = U[c + 1], cx = U[d], cy = U[d + 1]; if (ax > 5e3 || bx > 5e3 || cx > 5e3) continue; const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(HS.w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(HS.h - 1, Math.ceil(Math.max(ay, by, cy))); const ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(ar) < 1e-6) continue; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const qx = x + 0.5, qy = y + 0.5; const w0 = ((bx - qx) * (cy - qy) - (by - qy) * (cx - qx)) / ar, w1 = ((cx - qx) * (ay - qy) - (cy - qy) * (ax - qx)) / ar; if (w0 >= -0.02 && w1 >= -0.02 && 1 - w0 - w1 >= -0.02) out[y * HS.w + x] = 255; } }
  // soften the stairs of the small picture
  for (let p = 0; p < 2; p++) { const q = out.slice(); for (let y = 1; y < HS.h - 1; y++) for (let x = 1; x < HS.w - 1; x++) { const k = y * HS.w + x; out[k] = (q[k] * 4 + (q[k - 1] + q[k + 1] + q[k - HS.w] + q[k + HS.w]) * 2 + q[k - HS.w - 1] + q[k - HS.w + 1] + q[k + HS.w - 1] + q[k + HS.w + 1]) / 16; } }
  return out;
}
function hairSurf(body, style, lod = 2) {
  const b = BODIES[body] || body, H = b.hd, st = typeof style === 'string' ? HAIR[style] : style; const xf = (p, t, o) => [[p[0] * H, b.chin + p[1] * H, b.headZ + p[2] * H], o.wf ? o.wf(p) : o.sec && SEC[o.sec] ? SEC[o.sec](t) : { head: 1 }];
  const s = new Surf(); if (st.cap) cap(s, xf, st.cap, lod); for (const o of st.make()) { if (lod < 2 && (o.lodMin ?? 1) > lod) continue; const n = lod === 2 ? o.n || 12 : 6; lock(s, o.raw ? (lod === 2 ? o.raw : o.raw.filter((_, i, a) => i % 2 === 0 || i === a.length - 1)) : (o.pts ? lockThrough : lockPath)({ ...o, n }), { ...o, w: o.w * (lod < 2 ? 1.12 : 1) }, xf, lod); } return s;
}

$5 = { HAIR: HAIR, HS: HS, hairShade: hairShade, hairSurf: hairSurf }; __reg["src/people/geo/hairstyles.js"] = $5;
}
// ---- src/people/geo/body.js
{
const Cage = $1.Cage; const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const gauss = $1.gauss; const clamp = $1.clamp; const chainW = $1.chainW; const sat = $1.sat; const BODIES = $0.BODIES; const ARM_A = $0.ARM_A; const female = $0.female;
// The body under the clothes: measures by height, arms with hands, legs, feet. Clothes are built from the same measures plus ease.
// Rings run counter-clockwise seen from the far end (from above for the trunk), so Cage.bridge gives outward faces.



// Trunk sections [y, half width, front z, back z], in metres for each body as listed in rig.js
const TRUNK = {
  man: [[0.7, 0.15, 0.07, -0.085], [0.8, 0.155, 0.078, -0.102], [0.87, 0.16, 0.086, -0.12], [0.93, 0.161, 0.09, -0.118], [1.0, 0.148, 0.09, -0.094], [1.07, 0.136, 0.088, -0.074], [1.14, 0.138, 0.093, -0.075], [1.21, 0.147, 0.101, -0.086], [1.28, 0.158, 0.108, -0.097], [1.345, 0.165, 0.104, -0.103], [1.41, 0.168, 0.085, -0.1]],
  woman: [[0.62, 0.15, 0.07, -0.085], [0.72, 0.158, 0.078, -0.102], [0.8, 0.166, 0.086, -0.122], [0.86, 0.165, 0.09, -0.12], [0.92, 0.148, 0.088, -0.095], [0.985, 0.122, 0.08, -0.068], [1.05, 0.122, 0.086, -0.068], [1.1, 0.13, 0.104, -0.076], [1.165, 0.134, 0.121, -0.086], [1.225, 0.135, 0.104, -0.09], [1.29, 0.133, 0.078, -0.088]],
  child: [[0.52, 0.105, 0.055, -0.064], [0.6, 0.112, 0.064, -0.078], [0.66, 0.114, 0.07, -0.082], [0.72, 0.106, 0.072, -0.068], [0.77, 0.101, 0.074, -0.06], [0.83, 0.104, 0.074, -0.06], [0.89, 0.11, 0.075, -0.066], [0.95, 0.114, 0.073, -0.072], [1.0, 0.116, 0.062, -0.07]],
};
// builds: [added half width, front, back] round the belly, and the same all over
const grow = (T, y0, s, [w, f, b], [w2, f2, b2]) => T.map(([y, a, c, d]) => { const g = gauss(y - y0, s); return [y, a + w * g + w2, c + f * g + f2, d - b * g - b2]; });
TRUNK.stout = grow(TRUNK.man, 1.03, 0.115, [0.042, 0.118, 0.022], [0.014, 0.014, 0.012]); TRUNK.matron = grow(TRUNK.woman, 0.93, 0.11, [0.036, 0.05, 0.02], [0.016, 0.018, 0.016]); TRUNK.thin = grow(TRUNK.man, 1.1, 0.2, [-0.006, -0.012, -0.006], [-0.004, -0.004, -0.004]); TRUNK.strong = grow(TRUNK.man, 1.3, 0.1, [0.012, 0.01, 0.008], [0.004, 0.002, 0.002]); TRUNK.slim = grow(TRUNK.woman, 1.1, 0.2, [-0.004, -0.008, -0.003], [-0.004, -0.003, -0.004]);
function trunk(body) {
  const T = TRUNK[body] || TRUNK.man, k = [1, 2, 3].map((i) => curve(T.map((r) => [r[0], r[i]])));
  // point on the trunk at height y, angle a (0 front, 90 degrees their left), pushed out by ease e
  return (y, a, e = 0, sq = 2.45) => { const s = Math.sin(a), c = Math.cos(a), p = 2 / sq, w = k[0](y) + e, zf = k[1](y) + e, zb = k[2](y) - e, zc = (zf + zb) / 2; return [w * Math.sign(s) * Math.pow(Math.abs(s), p), y, zc + ((zf - zb) / 2) * Math.sign(c) * Math.pow(Math.abs(c), p)]; };
}
const trunkW = (b) => { const d = b.neckY - b.hipY, y = (t) => b.hipY + d * t; return chainW([[y(-0.05), { hips: 1 }], [y(0.12), { hips: 0.6, spine: 0.4 }], [y(0.27), { hips: 0.1, spine: 0.9 }], [y(0.42), { spine: 0.7, chest: 0.3 }], [y(0.56), { spine: 0.15, chest: 0.85 }], [y(0.7), { chest: 1 }]]); };

// ---- arms. Frame: d along the arm, u outward/up (back of the hand), f forward (thumb side)
function armFrame(b, s) { const S = Math.sin(ARM_A), C = Math.cos(ARM_A); return { o: [s * b.shX, b.shY, (-0.012 * b.h) / 1.73], d: [s * S, -C, 0], u: [s * C, S, 0], f: [0, 0, 1], s }; }
const armAt = (A, a, u = 0, f = 0) => [A.o[0] + A.d[0] * a + A.u[0] * u, A.o[1] + A.d[1] * a + A.u[1] * u, A.o[2] + f];
function armW(b, s) { const L = s > 0 ? 'L' : 'R', e = b.ua, w = e + b.fa; const n = (x) => x + L; return chainW([[-0.02, { [n('clav')]: 0.35, [n('arm')]: 0.45, chest: 0.2 }], [0.05, { [n('arm')]: 0.9, [n('clav')]: 0.1 }], [0.1, { [n('arm')]: 1 }], [e - 0.045, { [n('arm')]: 0.95, [n('fore')]: 0.05 }], [e, { [n('arm')]: 0.5, [n('fore')]: 0.5 }], [e + 0.045, { [n('arm')]: 0.05, [n('fore')]: 0.95 }], [e + b.fa * 0.3, { [n('fore')]: 1 }], [e + b.fa * 0.62, { [n('fore')]: 0.45, [n('twist')]: 0.55 }], [w - 0.03, { [n('twist')]: 0.95, [n('hand')]: 0.05 }], [w + 0.004, { [n('twist')]: 0.5, [n('hand')]: 0.5 }], [w + 0.03, { [n('hand')]: 1 }]]); }
const RN = 10; // points round an arm or leg
// Ring round the arm at distance a with radii ru (up) and rf (front). Order follows the body side so faces look outward.
const armRing = (A, a, ru, rf, off = 0) => Array.from({ length: RN }, (_, i) => { const t = ((A.s > 0 ? i : -i) / RN) * Math.PI * 2; return armAt(A, a, Math.cos(t) * ru + off, Math.sin(t) * rf); });
const armR = curve([[0, 1.0], [0.07, 1.0], [0.16, 0.9], [0.24, 0.8], [0.274, 0.77], [0.315, 0.83], [0.36, 0.8], [0.42, 0.66], [0.48, 0.53], [0.52, 0.5]]); // share of the upper arm radius, along a 0.52 m arm
const armRadius = (b, a) => armR((a * 0.52) / (b.ua + b.fa)) * 0.0485 * (b.limb || 1) * (b.h / 1.73) ** 0.9 * (female(b) ? 0.9 : 1);

// Bare arm and hand from distance a0 to the finger tips. o: { grip: how curled the fingers rest, mat }
function arm(c, b, s, a0 = 0.02, o = {}) {
  const A = armFrame(b, s), W = armW(b, s), L = b.ua + b.fa, m = o.mat || [MAT.SKIN, 0, 1, 0], m2 = o.mat2 || m, a2 = o.mat2 ? 0.55 * L : 9; const at = [a0]; for (const t of [0.14, 0.3, 0.44, 0.5, 0.527, 0.56, 0.66, 0.78, 0.9]) if (t * L > a0 + 0.02) at.push(t * L); let prev = o.prev || null, pv = a0; if (o.prev) at.shift();
  for (const a of at) { const r = armRadius(b, a), fl = smooth(0.6 * L, 0.97 * L, a); const R = c.ring(armRing(A, a, r * lerp(1, 0.82, fl), r * lerp(0.98, 1.12, fl)), W(a), { l: 0.9 }); if (prev) c.bridge(prev, R, pv / L, a / L, { mat: a > a2 ? m2 : m, u: (i) => 3 + i / RN }); prev = R; pv = a; }
  hand(c, b, s, prev, o, m2); return c;
}
function hand(c, b, s, wrist, o, m) {
  const A = armFrame(b, s), L0 = b.ua + b.fa, k = b.hand, n = s > 0 ? 'L' : 'R', H = { ['hand' + n]: 1 }; const P = (a, f, u) => armAt(A, L0 + a * k, u * k, f * k); const slim = female(b) ? 0.9 : 1;
  // palm rings: 0 top middle, 1 and 2 towards the thumb, 3-5 underneath, 6-7 towards the little finger, 8-9 top again
  const ring = (a, w, t, arch, o2 = {}) => { const p = [[0, t + arch], [0.5, t + arch * 0.7], [1, t * 0.55], [1, -t * 0.6], [0.5, -t], [0, -t * 0.85], [-0.5, -t], [-1, -t * 0.6], [-1, t * 0.5], [-0.5, t + arch * 0.6]].map(([f, u]) => P(a + (o2.sweep || 0) * -Math.max(0, -f), f * w * slim + (o2.sh || 0), u)); return c.ring(s > 0 ? p : [p[0], ...p.slice(1).reverse()], o2.w || H, { l: 0.8 }); };
  const ix = (i) => (s > 0 ? i : (10 - i) % 10); const r0 = ring(0.012, 0.027, 0.0135, 0.001, { w: { ['twist' + n]: 0.3, ['hand' + n]: 0.7 } }), r1 = ring(0.04, 0.034, 0.0135, 0.002, { sh: 0.002 }), r2 = ring(0.066, 0.0385, 0.0125, 0.0025, { sh: 0.001 }), r3 = ring(0.09, 0.0395, 0.0112, 0.003, { sweep: 0.012 });
  const U = { mat: m, u: (i) => 4 + i / RN }; c.bridge(wrist, r0, 0, 0.1, U); c.bridge(r0, r1, 0.1, 0.3, U); c.bridge(r1, r2, 0.3, 0.6, { ...U, skip: (i) => i === (s > 0 ? 2 : 7) }); c.bridge(r2, r3, 0.6, 0.85, U);
  const q4 = (a, b2, d, e) => (s > 0 ? [a, b2, d, e] : [e, d, b2, a]); const curl = o.grip ?? 0.28;
  // fingers: each grows from one face at the end of the palm
  const F = [[1, 2, 3, 4, 0.029, 0.067, 0.0086, 0.06], [0, 1, 4, 5, 0.0098, 0.076, 0.0089, 0.0], [9, 0, 5, 6, -0.0098, 0.07, 0.0085, -0.05], [8, 9, 6, 7, -0.029, 0.055, 0.0076, -0.13]];
  for (const [i0, i1, i2, i3, fx, len, rad, splay] of F) {
    const base = [i1, i2 === 3 ? 2 : i1, i2, i3]; const face = [r3[ix(i0)], r3[ix(i1)], r3[ix(i2)], r3[ix(i3)]]; let prev = face, a = 0.09 - Math.max(0, -fx) * 0.3, u = 0.0015, ang = 0; const sl = slim; const seg = [0.12, 0.42, 0.5, 0.76, 1.0], cu = [0.25, 0.6, 1, 1.3, 1.5]; let last = 0;
    seg.forEach((t, j) => { const dl = (t - last) * len; last = t; ang = curl * cu[j]; a += Math.cos(ang) * dl; u -= Math.sin(ang) * dl; const rr = rad * [1.12, 1.02, 1.08, 0.98, 0.72][j] * 1.12, ca = Math.cos(ang), sa = Math.sin(ang), f0 = fx * sl + splay * (a - 0.09) * 1.0; const p = (df, du) => P(a + sa * du, f0 + df * sl, u + ca * du); const w = t < 0.5 ? { ['fing' + n]: 0.35 + t, ['hand' + n]: 0.65 - t } : t < 0.55 ? { ['fing' + n]: 0.6, ['tip' + n]: 0.4 } : { ['tip' + n]: 1 };
      const R = c.ring([p(-rr, rr * 0.95), p(rr, rr * 0.95), p(rr, -rr * 0.95), p(-rr, -rr * 0.95)], t === 0.12 ? { ['fing' + n]: 0.45, ['hand' + n]: 0.55 } : w, { l: 0.7 }); for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; c.quad(...q4(prev[q], prev[q2], R[q2], R[q]), [[4 + q, 1], [4 + q, 1], [4 + q, 1.2], [4 + q, 1.2]], m); } prev = R; });
    c.quad(...q4(prev[0], prev[1], prev[2], prev[3]), null, m); void base; }
  // thumb from the side of the palm
  { const j0 = ix(2), j1 = ix(3); let prev = [r1[j0], r1[j1], r2[j1], r2[j0]]; const th = [[0.056, 0.049, -0.006, 0.0125], [0.076, 0.061, -0.0125, 0.0105], [0.082, 0.0645, -0.0145, 0.0108], [0.104, 0.074, -0.02, 0.0082]], tw = [{ ['thumb' + n]: 0.6, ['hand' + n]: 0.4 }, { ['thumb' + n]: 1 }, { ['thumb' + n]: 1 }, { ['thumb' + n]: 1 }]; const dir = [0.8, 0.56]; // along, front
    th.forEach(([a, f, u, r], i) => { const p = (along, up) => P(a + dir[1] * -along * r, f * slim + dir[0] * along * r, u + up * r); const R = c.ring([p(1, 0.9), p(1, -0.9), p(-1, -0.9), p(-1, 0.9)], tw[i], { l: 0.7 }); for (let q = 0; q < 4; q++) { const q2 = (q + 1) % 4; c.quad(...q4(prev[q], prev[q2], R[q2], R[q]), null, m); } prev = R; }); c.quad(...q4(...prev), null, m); }
}

// ---- legs. Rings are horizontal, front first, then their left.
const legR = curve([[0.0, 0.62], [0.09, 0.66], [0.12, 0.72], [0.22, 0.98], [0.3, 1.06], [0.36, 1.02], [0.41, 0.96], [0.485, 1.0], [0.56, 1.1], [0.7, 1.32], [0.85, 1.52], [0.95, 1.55]]); // by height for a 1.73 m body, times the knee radius
const legRadius = (b, y) => legR((y * 1.73) / b.h) * 0.0505 * (b.limb || 1) * (b.h / 1.73) ** 0.9 * (female(b) ? 1.02 : 1);
const legAxis = (b, s, y) => { const t = sat((b.thY - y) / (b.thY - b.anY)), yy = (y * 1.73) / b.h; return [s * lerp(b.legX, b.legX + 0.006, t), y, (0.004 - 0.016 * gauss(yy - 0.32, 0.1) - 0.02 * smooth(0.2, 0.08, yy)) * (b.h / 1.73)]; };
function legW(b, s) { const L = s > 0 ? 'L' : 'R', n = (x) => x + L; return chainW([[0.0, { [n('foot')]: 1 }], [b.anY - 0.01, { [n('foot')]: 0.8, [n('shin')]: 0.2 }], [b.anY + 0.045, { [n('shin')]: 1 }], [b.knY - 0.05, { [n('shin')]: 0.95, [n('thigh')]: 0.05 }], [b.knY, { [n('shin')]: 0.5, [n('thigh')]: 0.5 }], [b.knY + 0.05, { [n('shin')]: 0.05, [n('thigh')]: 0.95 }], [b.thY - 0.1, { [n('thigh')]: 1 }], [b.thY - 0.02, { [n('thigh')]: 0.75, hips: 0.25 }], [b.thY + 0.05, { [n('thigh')]: 0.3, hips: 0.7 }]]); }
const legRing = (b, s, y, rx, rz = rx) => { const c = legAxis(b, s, y); return Array.from({ length: RN }, (_, i) => { const a = (i / RN) * Math.PI * 2; return [c[0] + Math.sin(a) * rx, y, c[2] + Math.cos(a) * rz]; }); };
// Bare leg between two heights
function leg(c, b, s, y0, y1, o = {}) {
  const W = legW(b, s), m = o.mat || [MAT.SKIN, 0, 1, 0]; const ys = [y0]; for (const t of [0.09, 0.16, 0.24, 0.32, 0.4, 0.45, 0.485, 0.52, 0.6, 0.72, 0.84]) { const y = (t * b.h) / 1.73; if (y > y0 + 0.02 && y < y1 - 0.02) ys.push(y); } ys.push(y1); let prev = null, pv = 0;
  for (const y of ys) { const r = legRadius(b, y) + (o.add || 0); const R = c.ring(legRing(b, s, y, r * 0.97, r * 1.03), W(y), { l: 0.9 }); if (prev) c.bridge(prev, R, pv, y, { mat: m, u: (i) => 5 + i / RN }); prev = R; pv = y; } return prev;
}

// ---- feet and shoes: plan outline rings that rise from the sole to the ankle
const PLAN = [[0.0, 1.0, 0], [0.62, 0.93, 1], [1.0, 0.68, 1], [0.98, 0.42, 1], [0.74, 0.1, 1], [0.66, -0.2, 1], [0.0, -0.36, 0], [-0.62, -0.2, 1], [-0.62, 0.1, 1], [-0.86, 0.44, 1], [-0.96, 0.7, 1], [-0.68, 0.93, 1]]; // x outward half widths, z share of the front length; 12 points from the toe, outer side first
function footW(b, s) { const L = s > 0 ? 'L' : 'R'; return (p) => { const t = smooth(b.foot * 0.085, b.foot * 0.125, p[2]); return { ['foot' + L]: 1 - t, ['toe' + L]: t }; }; }
const plan = (b, s, y, o) => { const F = 0.182 * b.foot, w = (o.w ?? 0.045) * b.foot, cx = b.legX + 0.008 * b.foot; const pts = PLAN.map(([x, z]) => [s * (cx + x * w), y + (z > 0.6 ? (o.toe || 0) * smooth(0.6, 1, z) : 0), z * F * (z > 0 ? 1 : 1.12) - 0.012 * b.foot]); return s > 0 ? pts : [pts[0], ...pts.slice(1).reverse()]; };
// kind: 'sneaker' | 'shoe' | 'bare' | 'chappal' | 'boot'
function foot(c, b, s, kind = 'sneaker', o = {}) {
  const W = footW(b, s), k = b.foot, L = s > 0 ? 'L' : 'R'; const up = kind === 'bare' || kind === 'chappal' ? [MAT.SKIN, 0, 1, 0] : kind === 'sneaker' ? [MAT.PLAIN, pal(o.up || 'tan'), 1, 0] : [MAT.LEATHER, pal(o.up || 'black'), 1, 0]; const sole = [MAT.PLAIN, pal(o.sole || (kind === 'sneaker' ? 'rubber' : kind === 'chappal' ? 'blue' : 'black')), 1, 0]; const lift = kind === 'bare' ? 0 : kind === 'chappal' ? 0.014 : 0.02;
  const R = (y, o, f, w = W) => { let p = plan(b, s, y * k, o); if (f) p = p.map((q, i) => f(q, i)); return c.ring(p, w, { l: 0.9 }); }; const toe = 0.007 * k;
  if (kind !== 'bare') { const flat = kind === 'chappal'; const w = flat ? 0.047 : 0.0475; const a = R(0.002, { w: w * 0.94, toe: toe * 1.5 }), a2 = R(0.0045, { w, toe: toe * 1.4 }), d = R(lift, { w: w * 1.0, toe: toe * 1.2 }); c.cap(a, { flip: true, mat: sole }); c.bridge(a, a2, 0, 0.1, { mat: sole }); c.bridge(a2, d, 0.1, 0.3, { mat: sole }); if (flat) { const e = R(lift + 0.001, { w: w * 0.9, toe: toe * 1.2 }); c.bridge(d, e, 0.3, 0.32, { mat: sole }); c.cap(e, { mat: sole }); } else { const e = R(lift + 0.001, { w: 0.0425, toe: toe * 1.2 }, (q) => [q[0], q[1], q[2] * 0.985]); c.bridge(d, e, 0.3, 0.32, { mat: sole }); } }
  const an = legAxis(b, s, b.anY), open = kind === 'boot' ? 0.16 : kind === 'bare' || kind === 'chappal' ? 0.115 : 0.088; const w0 = kind === 'bare' || kind === 'chappal' ? 0.04 : 0.0435, y0 = lift + (kind === 'bare' ? 0.003 : 0.0005);
  const lerpTo = (t, y, r) => (q) => { const dx = q[0] - an[0], dz = q[2] - an[2]; const l = Math.hypot(dx, dz) || 1, tx = an[0] + (dx / l) * r, tz = an[2] + (dz / l) * r * 1.18; const fr = smooth(0.0, 0.16 * k, q[2]); return [lerp(q[0], tx, t), lerp(q[1], y * k, 1) - fr * (1 - t) * 0.012 * k, lerp(q[2], tz, t)]; };
  const r0 = R(y0, { w: w0, toe }), r1 = R(y0 + 0.016, { w: w0 * 1.04, toe: toe * 0.8 }), r2 = R(0, { w: w0 }, lerpTo(0.16, y0 + 0.036, 0.04 * k)), r3 = R(0, { w: w0 }, lerpTo(0.58, y0 + 0.055, 0.038 * k)); const sh = { ['shin' + L]: 0.35, ['foot' + L]: 0.65 }, r4 = R(0, { w: w0 }, lerpTo(0.94, Math.max(0.082, open * 0.86), 0.036 * k), sh), r5 = R(0, { w: w0 }, lerpTo(1, open, 0.0345 * k), { ['shin' + L]: 0.8, ['foot' + L]: 0.2 });
  if (kind === 'bare') c.cap(r0, { flip: true, mat: up }); c.bridge(r0, r1, 0, 0.2, { mat: up }); c.bridge(r1, r2, 0.2, 0.4, { mat: up }); c.bridge(r2, r3, 0.4, 0.65, { mat: up }); c.bridge(r3, r4, 0.65, 0.9, { mat: up }); c.bridge(r4, r5, 0.9, 1, { mat: up });
  if (kind === 'sneaker') { // rubber toe cap and laces
    const cap2 = [MAT.PLAIN, pal(o.sole || 'rubber'), 1, 0], n = r0.length, at = (r, i, d) => { const p = c.pos(r[(i + n) % n]); const l = Math.hypot(p[0] - (b.legX + 0.008 * k) * s, p[2] - 0.08 * k) || 1; return c.v([p[0] + ((p[0] - (b.legX + 0.008 * k) * s) / l) * d, p[1] + d * 0.6, p[2] + ((p[2] - 0.08 * k) / l) * d], W(p), { l: 0.7 }); }; const q0 = [], q1 = [], q2 = []; for (let i = -2; i <= 2; i++) { q0.push(at(r0, i, 0.0025)); q1.push(at(r1, i, 0.0032)); q2.push(at(r2, i, 0.0026)); } const f = (a, b2) => { for (let i = 0; i < 4; i++) c.quad(a[i], a[i + 1], b2[i + 1], b2[i], null, cap2); }; f(q0, q1); f(q1, q2);
    for (let j = 0; j < 4; j++) { const z = (0.108 - j * 0.02) * k, y = (0.066 + j * 0.0072) * k + lift * 0.35, x = s * (b.legX + 0.007 * k), w = (0.019 - j * 0.0012) * k, t = 0.0026 * k; const P = (dx, dy, dz) => c.v([x + dx, y + dy - Math.abs(dx) * 0.32, z + dz], W([x, y, z]), { l: 0.45 }); const A = [P(-w, 0, 0.004), P(-w, t, 0), P(-w, 0, -0.004)], M = [P(0, t * 0.6, 0.004), P(0, t * 2, 0), P(0, t * 0.6, -0.004)], Z = [P(w, 0, 0.004), P(w, t, 0), P(w, 0, -0.004)]; for (const [a, d] of [[A, M], [M, Z]]) for (let q = 0; q < 2; q++) c.quad(a[q], d[q], d[q + 1], a[q + 1], null, [MAT.PLAIN, pal('white'), 1, 0]); } }
  if (kind === 'chappal') for (const q of [1, -1]) strap(c, b, s, q, lift, o.strap); return c;
}
// Y-shaped strap of a rubber sandal
function strap(c, b, s, q, lift, col) { const k = b.foot, cx = s * (b.legX + 0.008 * k), W = footW(b, s), m = [MAT.LEATHER, pal(col || 'blue'), 1, 0]; const P = [[cx - s * 0.012 * k, lift * k + 0.03 * k, 0.138 * k], [cx + q * 0.014 * k, 0.066 * k, 0.1 * k], [cx + q * 0.036 * k, 0.05 * k, 0.05 * k], [cx + q * 0.044 * k, 0.018 * k, 0.012 * k]]; let prev = null; P.forEach((p, i) => { const w = 0.009 * k, t = 0.0045 * k; const R = c.ring([[p[0], p[1] + t, p[2] + w], [p[0] + q * t, p[1] + t, p[2] - w], [p[0], p[1] - t, p[2] - w], [p[0] - q * t, p[1] - t, p[2] + w]], W, { l: 0.6 }); if (prev) for (let j = 0; j < 4; j++) { const j2 = (j + 1) % 4; const f = [prev[j], prev[j2], R[j2], R[j]]; c.quad(...(q > 0 ? f : f.reverse()), null, m); } prev = R; }); }

$6 = { trunk: trunk, trunkW: trunkW, armFrame: armFrame, armAt: armAt, armW: armW, RN: RN, armRing: armRing, armRadius: armRadius, arm: arm, legRadius: legRadius, legAxis: legAxis, legW: legW, legRing: legRing, leg: leg, footW: footW, foot: foot }; __reg["src/people/geo/body.js"] = $6;
}
// ---- src/people/geo/folds.js
{

// Fold pictures. Each garment type has one square picture painted with a few tapered strokes, the way an animator indicates cloth:
// a stroke is a ridge with one soft and one steep side, a shadow shape tucked under the steep side and a thin line that swells and fades.
// Channels: r,g = slope of the cloth (0.5 = flat), b = painted shadow, a = line work (folds, seams, pockets).
const FL = { NONE: 0, TEE: 1, SLEEVE: 2, SHIRT: 3, SLEEVEL: 4, LEG: 5, HIP: 6, KURTA: 7, SKIRT: 8, PLEATS: 9, WRAP: 10, SOFT: 11, JEANS: 12, SHOE: 13 };
const FOLD_N = 14, FOLD_PX = 512;
// size in metres covered by each picture; the shader uses the same table
const EXT = Array.from({ length: FOLD_N }, () => [1, 1]); EXT[FL.SLEEVE] = [0.4, 0.6]; EXT[FL.SLEEVEL] = [0.4, 0.6]; EXT[FL.LEG] = [0.5, 1]; EXT[FL.JEANS] = [0.5, 1]; EXT[FL.PLEATS] = [0.6, 1.2]; EXT[FL.SKIRT] = [1, 1.2]; EXT[FL.SHOE] = [0.4, 0.4];

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
class Sheet {
  constructor(layer, n = FOLD_PX) { this.n = n; this.ex = EXT[layer]; this.h = new Float32Array(n * n); this.b = new Float32Array(n * n); this.l = new Float32Array(n * n); }
  curve(P, f, step) { // walks a smooth curve through P (metres); f(x, y, nx, ny, t)
    const m = P.length - 1; let len = 0; for (let i = 0; i < m; i++) len += Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); const N = Math.max(8, Math.ceil(len / step)); const at = (q) => { const g = q * m, j = Math.min(m - 1, Math.floor(g)), t = g - j, a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(m, j + 2)]; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    let p = at(0); for (let i = 0; i <= N; i++) { const t = i / N, q = at(Math.min(1, t + 0.5 / N)), r = at(Math.max(0, t - 0.5 / N)), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; p = at(t); f(p[0], p[1], -dy / l, dx / l, t); } }
  put(A, x, y, v, add) { const n = this.n, i = ((Math.floor((x / this.ex[0]) * n) % n) + n) % n, j = Math.floor((y / this.ex[1]) * n); if (j < 0 || j >= n) return; const k = j * n + i; if (add) A[k] += v; else if (v > A[k]) A[k] = v; }
  // o: w width of the soft side (m), a height (m), s shadow 0..1, i line 0..1, side: +1 or -1 which side is steep, tap: [start, end] taper
  fold(P, o = {}) {
    const w = o.w ?? 0.018, a = o.a ?? w * 0.45, side = o.side ?? 1, w2 = w * (o.steep ?? 0.42), sh = o.s ?? 0.6, ink = o.i ?? 0.5, tp = o.tap || [0.25, 0.45], px = Math.min(this.ex[0], this.ex[1]) / this.n; const T = (t) => Math.pow(sm(0, tp[0], t) * sm(1, 1 - tp[1], t), 0.8);
    this.curve(P, (x, y, nx, ny, t) => { const k = T(t), W = w * (0.35 + 0.65 * k), W2 = w2 * (0.35 + 0.65 * k); for (let d = -W2; d <= W; d += px * 0.6) { const q = d < 0 ? d / W2 : d / W, v = a * k * (1 - q * q) * (1 - q * q); this.put(this.h, x - nx * d * side, y - ny * d * side, v); } const sw = w * 0.95 * k; for (let d = 0; d <= sw; d += px * 0.6) this.put(this.b, x + nx * (W2 * 0.35 + d) * side, y + ny * (W2 * 0.35 + d) * side, sh * sm(0, 0.12, k) * sm(sw, sw * 0.72, d)); if (ink) { const lw = 0.0009 + 0.0011 * k; for (let d = -lw; d <= lw; d += px * 0.5) this.put(this.l, x + nx * (W2 * 0.4 + d) * side, y + ny * (W2 * 0.4 + d) * side, ink * sm(0.05, 0.4, k)); } }, px * 0.6);
  }
  line(P, v = 0.6, w = 0.0011) { const px = Math.min(this.ex[0], this.ex[1]) / this.n; this.curve(P, (x, y, nx, ny) => { for (let d = -w; d <= w; d += px * 0.5) this.put(this.l, x + nx * d, y + ny * d, v); }, px * 0.6); }
  stitch(P, v = 0.45, dash = 0.006) { let s = 0, px = Math.min(this.ex[0], this.ex[1]) / this.n; this.curve(P, (x, y) => { s += px * 0.6; if (s % dash < dash * 0.6) this.put(this.l, x, y, v); }, px * 0.6); }
  shade(P, w, v) { const px = Math.min(this.ex[0], this.ex[1]) / this.n; this.curve(P, (x, y, nx, ny, t) => { for (let d = -w; d <= w; d += px * 0.6) this.put(this.b, x + nx * d, y + ny * d, v * sm(w, w * 0.6, Math.abs(d)) * sm(0, 0.1, t) * sm(1, 0.9, t)); }, px * 0.6); }
  // both sides of the body, the right one slightly different so that it does not look stamped
  both(list, W = 1) { for (const [P, o] of list) { this.fold(P, o); const j = (P[0][0] * 7919 + P[0][1] * 104729) % 1; this.fold(P.map(([x, y], i) => [W - x + 0.006 * Math.sin(j * 40 + i), y + 0.012 * Math.sin(j * 77 + i * 2)]), { ...o, side: -(o && o.side ? o.side : 1) }); } }
  blur(A, r = 1) { const n = this.n, B = new Float32Array(A.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += A[y * n + ((x + k + n) % n)]; B[y * n + x] = s / (2 * r + 1); } for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -r; k <= r; k++) s += B[Math.max(0, Math.min(n - 1, y + k)) * n + x]; A[y * n + x] = s / (2 * r + 1); } }
  pack(out, at) { const n = this.n, sx = n / this.ex[0], sy = n / this.ex[1]; this.blur(this.h, 2); this.blur(this.b, 1); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, H = this.h, gx = ((H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)]) / 2) * sx, gy = ((H[Math.min(n - 1, y + 1) * n + x] - H[Math.max(0, y - 1) * n + x]) / 2) * sy, o = at + k * 4; out[o] = Math.max(0, Math.min(255, 127.5 + gx * 110)); out[o + 1] = Math.max(0, Math.min(255, 127.5 + gy * 110)); out[o + 2] = Math.min(255, this.b[k] * 255); out[o + 3] = Math.min(255, this.l[k] * 255); } }
}

// Trunk pictures: x = once round the body (0 front, .25 their left side, .5 back), y: armpit at .85, shoulder .985
const chest = [
  [[[0.2, 0.845], [0.155, 0.80], [0.105, 0.775]], { w: 0.016, side: 1 }], [[[0.215, 0.82], [0.18, 0.745], [0.145, 0.68]], { w: 0.019, side: 1 }], [[[0.24, 0.79], [0.225, 0.70], [0.21, 0.61]], { w: 0.016, side: 1, s: 0.45 }],
  [[[0.30, 0.845], [0.35, 0.79], [0.41, 0.76]], { w: 0.018, side: -1 }], [[[0.285, 0.81], [0.32, 0.72], [0.35, 0.64]], { w: 0.018, side: -1 }]];
const slack = [[[[0.245, 0.665], [0.19, 0.64], [0.115, 0.637]], { w: 0.014, side: -1, s: 0.5 }], [[[0.25, 0.605], [0.20, 0.572], [0.13, 0.565]], { w: 0.016, side: -1, s: 0.5 }], [[[0.27, 0.64], [0.35, 0.605], [0.46, 0.615]], { w: 0.017, side: 1, s: 0.55 }], [[[0.29, 0.585], [0.38, 0.555], [0.47, 0.565]], { w: 0.015, side: 1, s: 0.45 }]];
const PAINT = {
  [FL.TEE](s) { s.both(chest); s.both(slack); s.fold([[0.03, 0.62], [-0.03, 0.60], [-0.09, 0.61]], { w: 0.013, s: 0.35, i: 0.3 }); s.fold([[0.47, 0.93], [0.475, 0.84], [0.49, 0.74]], { w: 0.022, s: 0.3, i: 0.2 }); },
  [FL.SHIRT](s) {
    s.both(chest); s.both(slack.slice(2)); s.both([[[[0.055, 0.90], [0.075, 0.77], [0.06, 0.60], [0.072, 0.40]], { w: 0.022, s: 0.5, side: -1, tap: [0.35, 0.2] }], [[[0.125, 0.76], [0.12, 0.64], [0.142, 0.50], [0.13, 0.37]], { w: 0.024, s: 0.6, tap: [0.4, 0.15] }], [[[0.205, 0.66], [0.195, 0.55], [0.21, 0.45], [0.2, 0.36]], { w: 0.022, s: 0.55, side: -1, tap: [0.4, 0.15] }], [[[0.30, 0.60], [0.315, 0.50], [0.30, 0.36]], { w: 0.022, s: 0.55, tap: [0.4, 0.15] }], [[[0.40, 0.55], [0.41, 0.46], [0.40, 0.36]], { w: 0.02, s: 0.45, tap: [0.45, 0.15] }]]);
    s.fold([[0.44, 0.94], [0.45, 0.82], [0.47, 0.68]], { w: 0.026, s: 0.4, i: 0.3 }); s.fold([[0.56, 0.93], [0.545, 0.80], [0.535, 0.70]], { w: 0.022, s: 0.35, i: 0.25, side: -1 });
    // chest pocket on his left, yoke at the back, front edges
    s.line([[0.082, 0.925], [0.148, 0.925]], 0.75); s.line([[0.082, 0.925], [0.083, 0.845], [0.115, 0.828], [0.147, 0.845], [0.148, 0.925]].flatMap((p, i, a) => (i ? [a[i - 1].map((v, k) => (v + p[k]) / 2), p] : [p])), 0.6); s.stitch([[0.083, 0.912], [0.147, 0.912]]); s.line([[0.29, 0.955], [0.4, 0.94], [0.5, 0.938], [0.6, 0.94], [0.71, 0.955]], 0.5); for (const x of [0.042, 0.958]) s.stitch([[x, 0.98], [x, 0.7], [x, 0.36]], 0.4, 0.008);
  },
  [FL.KURTA](s) { s.both(chest); s.both(slack.slice(0, 2)); s.both([[[[0.06, 0.66], [0.07, 0.45], [0.055, 0.25], [0.066, 0.04]], { w: 0.026, s: 0.5, side: -1, tap: [0.4, 0.1] }], [[[0.14, 0.62], [0.132, 0.42], [0.15, 0.22], [0.142, 0.03]], { w: 0.028, s: 0.6, tap: [0.4, 0.1] }], [[[0.21, 0.6], [0.2, 0.4], [0.215, 0.2], [0.21, 0.03]], { w: 0.024, s: 0.5, side: -1, tap: [0.45, 0.1] }], [[[0.31, 0.62], [0.32, 0.42], [0.305, 0.2], [0.318, 0.03]], { w: 0.027, s: 0.55, tap: [0.45, 0.1] }], [[[0.41, 0.6], [0.4, 0.4], [0.415, 0.22], [0.405, 0.03]], { w: 0.026, s: 0.5, side: -1, tap: [0.45, 0.1] }]]); s.line([[0.012, 0.95], [0.012, 0.80], [-0.012, 0.80], [-0.012, 0.95]], 0.5); },
  [FL.SLEEVE](s) { const f = (P, o) => s.fold(P, o); f([[0.2, 0.0], [0.15, 0.045], [0.085, 0.06]], { w: 0.013 }); f([[0.205, 0.04], [0.155, 0.09], [0.10, 0.125]], { w: 0.014 }); f([[0.2, 0.0], [0.255, 0.05], [0.32, 0.066]], { w: 0.013, side: -1 }); f([[0.2, 0.05], [0.25, 0.105], [0.305, 0.14]], { w: 0.014, side: -1 }); f([[0.02, 0.215], [0.10, 0.245], [0.18, 0.215]], { w: 0.013, side: -1 }); f([[0.215, 0.235], [0.30, 0.258], [0.385, 0.232]], { w: 0.013 }); f([[0.07, 0.178], [0.13, 0.198], [0.175, 0.18]], { w: 0.011, s: 0.4 }); f([[0.26, 0.19], [0.32, 0.205], [0.37, 0.19]], { w: 0.01, s: 0.4, side: -1 }); },
  [FL.SLEEVEL](s) { const f = (P, o) => s.fold(P, o); f([[0.2, 0.0], [0.15, 0.045], [0.085, 0.06]], { w: 0.013 }); f([[0.205, 0.04], [0.155, 0.10], [0.10, 0.15]], { w: 0.014 }); f([[0.2, 0.0], [0.255, 0.05], [0.32, 0.066]], { w: 0.013, side: -1 }); f([[0.2, 0.05], [0.25, 0.115], [0.305, 0.16]], { w: 0.014, side: -1 }); for (const [y, k] of [[0.235, 1], [0.268, -1], [0.3, 1], [0.33, -1]]) { f([[0.12, y], [0.06, y + 0.012 * k], [0.0, y + 0.03 * k]], { w: 0.0115, side: k }); f([[0.13, y + 0.01], [0.2, y + 0.016 * k], [0.27, y + 0.008]], { w: 0.011, side: -k, s: 0.5 }); } for (const [y, x] of [[0.40, 0.05], [0.425, 0.22], [0.45, 0.1], [0.47, 0.28]]) f([[x, y], [x + 0.08, y + 0.013], [x + 0.16, y]], { w: 0.009, s: 0.45 }); s.line([[0, 0.497], [0.2, 0.497], [0.4, 0.497]], 0.55); },
  [FL.LEG](s) { legFolds(s); },
  [FL.JEANS](s) { legFolds(s); for (const x of [0.12, 0.375]) { s.line([[x, 0.02], [x, 0.4], [x, 0.8], [x, 0.99]], 0.7); s.stitch([[x + 0.006, 0.02], [x + 0.006, 0.4], [x + 0.006, 0.99]], 0.35, 0.007); } },
  [FL.HIP](s) { // y = height above ground minus .3
    s.both([[[[0.03, 0.52], [0.09, 0.545], [0.16, 0.55]], { w: 0.013, s: 0.5 }], [[[0.035, 0.50], [0.10, 0.515], [0.17, 0.51]], { w: 0.014, s: 0.55 }], [[[0.44, 0.50], [0.38, 0.515], [0.31, 0.505]], { w: 0.014, s: 0.5, side: -1 }]]); s.line([[0.0, 0.695], [0.0, 0.6], [0.004, 0.53]], 0.6); s.line([[0.0, 0.692], [0.25, 0.692], [0.5, 0.692], [0.75, 0.692], [1, 0.692]], 0.55); for (const m of [1, -1]) { const x = (v) => (m > 0 ? v : 1 - v); s.line([[x(0.10), 0.688], [x(0.135), 0.655], [x(0.215), 0.635]], 0.65); s.line([[x(0.35), 0.65], [x(0.35), 0.575], [x(0.40), 0.55], [x(0.45), 0.575], [x(0.45), 0.65], [x(0.40), 0.65], [x(0.35), 0.65]], 0.5); } },
  [FL.SKIRT](s) { let q = 7; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 13; i++) { const x = (i + 0.2 + r() * 0.6) / 13, top = 0.86 + r() * 0.3; s.fold([[x, top], [x + 0.012 * (r() - 0.5), 0.6], [x + 0.03 * (r() - 0.5), 0.3], [x + 0.03 * (r() - 0.5), -0.05]], { w: 0.022 + r() * 0.012, s: 0.4 + r() * 0.3, side: r() < 0.5 ? 1 : -1, tap: [0.35, 0.02] }); } },
  [FL.PLEATS](s) { for (let i = 0; i < 10; i++) { const x = (i + 0.5) / 10 * 0.6; s.fold([[x, 1.19], [x + 0.002, 0.7], [x - 0.002, 0.3], [x, -0.02]], { w: 0.034, a: 0.014, steep: 0.3, s: 0.85, i: 0.7, tap: [0.04, 0.01] }); } },
  [FL.WRAP](s) { for (let i = 0; i < 7; i++) { const y = 0.12 + i * 0.12; s.fold([[0.0, y], [0.25, y + 0.05], [0.5, y + 0.03], [0.78, y + 0.10]], { w: 0.02, s: 0.5, side: i % 2 ? 1 : -1, tap: [0.2, 0.3] }); } },
  [FL.SOFT](s) { let q = 11; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 26; i++) { const x = r(), y = r(), a = r() * 6.28, l = 0.05 + r() * 0.07; s.fold([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l], [x + Math.cos(a + 0.4) * l * 2, y + Math.sin(a + 0.4) * l * 2]], { w: 0.014, s: 0.45, i: 0.35 }); } },
  [FL.SHOE](s) { void s; },
};
function legFolds(s) { const f = (P, o) => s.fold(P, o);
  f([[0.40, 0.79], [0.45, 0.755], [0.54, 0.735]], { w: 0.014, side: 1 }); f([[0.41, 0.765], [0.47, 0.715], [0.55, 0.685]], { w: 0.015, side: 1, s: 0.5 }); f([[0.34, 0.775], [0.29, 0.74], [0.21, 0.725]], { w: 0.015, side: -1 }); f([[0.34, 0.75], [0.28, 0.70], [0.22, 0.675]], { w: 0.014, side: -1, s: 0.45 });
  f([[0.42, 0.515], [0.50, 0.53], [0.575, 0.51]], { w: 0.013, s: 0.5 }); f([[0.44, 0.455], [0.5, 0.44], [0.57, 0.458]], { w: 0.012, s: 0.4, side: -1 }); f([[0.16, 0.515], [0.245, 0.495], [0.33, 0.512]], { w: 0.014, side: -1 }); f([[0.17, 0.478], [0.25, 0.455], [0.335, 0.472]], { w: 0.014, side: 1 }); f([[0.2, 0.545], [0.26, 0.56], [0.33, 0.542]], { w: 0.012, s: 0.4 }); f([[0.10, 0.44], [0.12, 0.36], [0.115, 0.27]], { w: 0.02, s: 0.4, i: 0.25 }); f([[0.30, 0.42], [0.29, 0.33], [0.3, 0.24]], { w: 0.018, s: 0.35, i: 0.2, side: -1 });
  f([[0.04, 0.165], [0.13, 0.148], [0.23, 0.168]], { w: 0.013 }); f([[0.27, 0.15], [0.37, 0.132], [0.48, 0.15]], { w: 0.013, side: -1 }); f([[0.0, 0.125], [0.08, 0.108], [0.17, 0.122]], { w: 0.012, side: -1, s: 0.5 }); f([[0.21, 0.115], [0.30, 0.098], [0.40, 0.112]], { w: 0.012, s: 0.5 }); f([[0.42, 0.20], [0.5, 0.185], [0.58, 0.20]], { w: 0.012, s: 0.4 }); }
function foldPixels(n = FOLD_PX) { const out = new Uint8Array(n * n * 4 * FOLD_N); for (let l = 0; l < FOLD_N; l++) { const s = new Sheet(l, n); if (PAINT[l]) PAINT[l](s); s.pack(out, l * n * n * 4); } return out; }

$7 = { FL: FL, FOLD_N: FOLD_N, FOLD_PX: FOLD_PX, EXT: EXT, foldPixels: foldPixels }; __reg["src/people/geo/folds.js"] = $7;
}
// ---- src/people/geo/clothes.js
{
const Cage = $1.Cage; const MAT = $1.MAT; const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const gauss = $1.gauss; const clamp = $1.clamp; const mixW = $1.mixW; const sat = $1.sat; const BODIES = $0.BODIES; const trunk = $6.trunk; const trunkW = $6.trunkW; const armFrame = $6.armFrame; const armAt = $6.armAt; const armRing = $6.armRing; const armW = $6.armW; const armRadius = $6.armRadius; const legRing = $6.legRing; const legW = $6.legW; const legAxis = $6.legAxis; const legRadius = $6.legRadius; const RN = $6.RN; const FL = $7.FL;
// Garments as cages. UVs are in metres (scaled to a 1.73 m body), so prints and folds keep their size: trunk u runs once round (0..1 m), v is height.





// Rings over the shoulder for a man, left half from the front (0) to the back (8): offsets from the shoulder joint height; x and z in metres
const SH = [[0, -0.042, 0.112], [0.065, -0.039, 0.112], [0.125, -0.029, 0.098], [0.170, -0.004, 0.045], [0.186, 0.014, -0.012], [0.172, 0.0, -0.07], [0.125, -0.014, -0.108], [0.065, -0.004, -0.115], [0, -0.002, -0.115]];
const IN = [[0, -0.009, 0.095], [0.045, -0.004, 0.092], [0.082, 0.011, 0.075], [0.112, 0.034, 0.03], [0.124, 0.045, -0.018], [0.112, 0.04, -0.062], [0.08, 0.042, -0.092], [0.042, 0.042, -0.102], [0, 0.042, -0.104]];
const NK = [[0, 0.021, 0.053], [0.025, 0.026, 0.05], [0.046, 0.039, 0.038], [0.06, 0.056, 0.012], [0.066, 0.064, -0.02], [0.06, 0.066, -0.05], [0.045, 0.069, -0.072], [0.024, 0.071, -0.081], [0, 0.072, -0.084]];
// a point on the shoulders between the neck (r = 0), the line above the armhole (1) and the armhole (2)
const skinAt = (i, r) => (r < 1 ? NK[i].map((v, j) => lerp(v, IN[i][j], r)) : IN[i].map((v, j) => lerp(v, SH[i][j], r - 1)));
// edges of a vest as such r values, front to back: [neck line, middle of the strap, outer edge]; the same for a sweater with a V neck
const VEST = [[1.3, 1.65, 2], [1.12, 1.5, 1.92], [0.72, 1.02, 1.42], [0.44, 0.68, 0.94], [0.36, 0.58, 0.82], [0.44, 0.68, 0.96], [0.6, 1.0, 1.5], [0.7, 1.3, 1.92], [0.76, 1.4, 2]], SWEAT = [[1.72, 1.86, 2], [1.16, 1.55, 2], [0.66, 1.2, 1.9], [0.34, 0.95, 1.62], [0.24, 0.85, 1.5], [0.26, 0.9, 1.65], [0.22, 1.0, 1.95], [0.2, 1.05, 2], [0.2, 1.1, 2]];
const tab = (T, f) => { const i = Math.min(7, Math.floor(f)), t = f - i; return T[i].map((v, k) => lerp(v, T[i + 1][k], t)); };

// Upper garment. o: hem (y), ease, drape 0..1 (how straight it hangs from the chest), flare, bust, slit (y),
//   neck { drop, wide, back, deep }, sleeve { len (metres along the arm), r0, r1, roll } or null, open { top, hem } angles of an open front, mat, matS
function top(c, body, o) {
  const b = BODIES[body], k = b.h / 1.73, T = trunk(body), W = trunkW(b), kx = b.shX / 0.163, sy = b.shY, m = o.mat || [MAT.CLOTHA, FL.TEE, 1, 0], ms = o.matS || [m[0], FL.SLEEVE, 1, 0]; const n = 16, ease = o.ease ?? 0.014; const nk = { drop: 0, wide: 0, back: 0, ...(o.neck || {}) }, vv0 = o.vest || 0, ve = vv0 > 0 ? 1 : 0, TV = vv0 > 0 ? VEST : vv0 < 0 ? SWEAT : null, SHV = TV ? TV.map((r, i) => skinAt(i, r[2])) : SH, INV = TV ? TV.map((r, i) => skinAt(i, r[1])) : IN, NKV = TV ? TV.map((r, i) => skinAt(i, r[0])) : NK;
  const open = o.open, N = open ? 17 : 16, half = (i) => (i <= 8 ? i : 16 - i), side = (i) => (i <= 8 ? 1 : -1); // column -> 0..8 on its own side
  const yPit = sy - 0.119 * k, wide = curve([[0, 1], [1, 1]]); void wide;
  // cloth hangs from the widest point above it
  const hang = (y, a) => { if (o.tuck && y < o.hem + 0.10 * k) { const q = T(y, a, 0.003), r = hang0(o.hem + 0.10 * k, a), t = smooth(o.hem + 0.005 * k, o.hem + 0.10 * k, y); return [lerp(q[0], r[0], t), y, lerp(q[2], r[2], t)]; } return hang0(y, a); }, hang0 = (y, a) => { const p = T(y, a, ease), top0 = Math.min(yPit, y + 0.5 * k); if (y >= yPit - 0.03 * k) return p; let mx = Math.abs(p[0]), zf = p[2]; for (let q = y; q <= top0; q += 0.03 * k) { const r = T(q, a, ease); mx = Math.max(mx, Math.abs(r[0])); zf = p[2] > 0 ? Math.max(zf, r[2]) : Math.min(zf, r[2]); } const d = o.drape ?? 0.6, fl = 1 + (o.flare || 0) * sat((yPit - y) / (0.7 * k)); return [lerp(p[0], Math.sign(p[0]) * mx, d) * fl, y, lerp(p[2], zf, d) * fl]; };
  const gap = (y) => (open ? lerp(open.hem, open.top, smooth(o.hem, sy, y)) : 0);
  const rows = []; const v = (y) => 0.85 + ((y - yPit) * 1.73) / b.h; const add = (y, f, w, tag) => rows.push({ y, pts: Array.from({ length: N }, (_, i) => f(half(i), side(i), i)), w, tag });
  const ys = o.rows || []; if (!ys.length) { const cnt = Math.max(2, Math.round((yPit - o.hem) / (0.095 * k))); for (let i = 0; i < cnt; i++) ys.push(lerp(o.hem, yPit, i / cnt)); }
  const ang = (h, y) => lerp(gap(y), Math.PI, h / 8);
  for (const y of ys) add(y, (h, s) => { const p = hang(y, ang(h, y)); return [p[0] * s, p[1] + (o.tail ? o.tail(ang(h, y)) * smooth(yPit, o.hem, y) : 0), p[2]]; }, (h, s, p) => (o.legs ? o.legs(p) : W(y)));
  const L = (s) => (s > 0 ? 'L' : 'R'), aw = (s, a, cl, ch) => ({ ['arm' + L(s)]: a, ['clav' + L(s)]: cl, chest: ch });
  const pitZ = [0.052 * k + ease * 0.6, -0.012 * k, -0.074 * k - ease * 0.6];
  add(yPit, (h, s) => { const p = hang(yPit, ang(h, yPit)); if (h === 4) return [s * (0.168 * kx + ease * 0.7), yPit - 0.008 * k, pitZ[1]]; if (h === 3) return [s * (0.157 * kx + ease), yPit, pitZ[0] + 0.012 * k]; if (h === 5) return [s * (0.157 * kx + ease), yPit, pitZ[2] - 0.006 * k]; return [p[0] * s, yPit, p[2]]; }, (h, s) => (h === 4 ? aw(s, 0.3, 0, 0.7) : h === 3 || h === 5 ? aw(s, 0.12, 0, 0.88) : { chest: 1 }));
  for (const [dy, x, a] of [[-0.079, lerp(0.166, 0.145, ve), 0.15 * (1 - ve)], [-0.04, lerp(0.171, 0.122, ve), 0.18 * (1 - ve)]]) { const y = sy + dy * k; add(y, (h, s) => { const p = T(y, ang(h, y), ease); if (h === 3) return [s * (x * kx + ease * 0.6), y, pitZ[0]]; if (h === 5) return [s * (x * kx + ease * 0.6), y, pitZ[2]]; return [p[0] * s, y, p[2]]; }, (h, s) => (h === 3 || h === 5 ? aw(s, a, 0.17, 0.83 - a) : { chest: 1 }), 'arm'); }
  // the shoulder tables are for the slim man: pull their front and back to this trunk
  const yz = sy - 0.04 * k, fz = T(yz, 0)[2] / (0.1008 * k), bz = T(yz, Math.PI)[2] / (-0.1032 * k);
  const over = (Tb, ex, dyf, wf, tag, row) => add(sy, (h, s, i) => { const f = open ? lerp((gap(sy) / Math.PI) * 8 * 1.25, 8, h / 8) : h; const p0 = tab(Tb, f), p = [p0[0], p0[1], p0[2] * lerp(1, p0[2] > 0 ? fz : bz, smooth(0.045, 0.1, Math.abs(p0[2])))], nx = p[0] * kx, l = Math.hypot(nx, p[2]) || 1; const front = smooth(4.6, 0.5, f); return [s * (nx + (nx / l) * ex * 0.55), sy + p[1] * k + ex * 0.75 - dyf(f, front), p[2] * k + (p[2] / l) * ex * 0.75]; }, wf, tag);
  over(SHV, ease, () => 0, (h, s) => (h === 4 ? aw(s, 0.3, 0.5, 0.2) : h === 3 || h === 5 ? aw(s, 0.18, 0.4, 0.42) : h === 2 || h === 6 ? aw(s, 0, 0.2, 0.8) : { chest: 1 }), 'top');
  const wd = nk.wide; over(INV.map((p, i) => [p[0] + wd * 0.45 * smooth(0, 2, i) * smooth(8, 6, i), p[1] - wd * 0.25, p[2]]), ease * 0.9, (f, fr) => nk.drop * 0.35 * fr + nk.back * 0.4 * smooth(4.5, 8, f), (h, s) => (h === 4 ? aw(s, 0, 0.55, 0.45) : h === 3 || h === 5 ? aw(s, 0, 0.45, 0.55) : { chest: 1 }));
  over(NKV.map((p, i) => [p[0] + wd * smooth(-1, 2, i) * smooth(8.5, 6, i), p[1] - wd * 0.55, p[2] + (i < 4 ? nk.drop * 0.3 * (1 - i / 4) : 0) - (i > 4 ? nk.back * 0.12 * ((i - 4) / 4) : 0)]), ease * (TV ? 0.95 : 0.55), (f, fr) => nk.drop * fr + nk.back * smooth(4.5, 8, f), (h, s) => (h >= 3 && h <= 5 ? { chest: 0.55, ['clav' + L(s)]: 0.2, neck: 0.25 } : { chest: 0.8, neck: 0.2 }));
  // vertices
  const id = rows.map((r) => r.pts.map((p, i) => ((r.tag === 'arm' && half(i) === 4) ? -1 : c.v(p, r.w(half(i), side(i), p), { l: 1 }))));
  // side slits: the front and back panels part below this height
  const slitRow = o.slit ? rows.findIndex((r) => r.y > o.slit) : 0; const twin = []; for (let r = 0; r < slitRow; r++) { const t = {}; for (const i of [4, 12]) { const p = c.pos(id[r][i]); c.setPos(id[r][i], [p[0], p[1], p[2] + 0.012 * k]); t[i] = c.v([p[0], p[1], p[2] - 0.012 * k], rows[r].w(4, side(i), p)); } twin.push(t); }
  const get = (r, i, back) => (r < slitRow && back && (i === 4 || i === 12) ? twin[r][i] : id[r][i % N]);
  const uu = (i) => { if (!open) return i / 16; const h = half(i), g = 0.02 + (0.48 * h) / 8; return i <= 8 ? g : 1 - g; };
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < (open ? 16 : 16); i++) {
    const h0 = Math.min(half(i), half(i + 1)), arm = (rows[r].tag === 'arm' || rows[r + 1].tag === 'arm') && (h0 === 3 || h0 === 4); if (arm) continue; const j = i + 1, back = i >= 4 && i < 12, bk2 = j > 4 && j <= 12; void bk2; const y0 = v(Array.isArray(rows[r].pts[i]) ? rows[r].pts[i][1] : rows[r].y), y1 = v(rows[r + 1].pts[i % N][1]), y2 = v(rows[r + 1].pts[j % N][1]), y3 = v(rows[r].pts[j % N][1]);
    c.quad(get(r, i, back), get(r, j, back), get(r + 1, j, back), get(r + 1, i, back), [[uu(i), y0], [uu(j), y3], [uu(j), y2], [uu(i), y1]], m); }
  const R = { pit: rows.findIndex((r) => r.tag === 'arm') - 1, top: rows.findIndex((r) => r.tag === 'top'), neck: rows.length - 1, id, rows, v, uu, hang: (y, a, e = 0) => { const p = hang(y, a), l = Math.hypot(p[0], p[2]) || 1; return [p[0] + (p[0] / l) * e, y, p[2] + (p[2] / l) * e]; } };
  // sleeves grow from the armholes
  if (o.sleeve) for (const s of [1, -1]) { const col = (h) => (s > 0 ? h : 16 - h), g = (r, h) => id[r][col(h)], a = R.pit, t = R.top; const hole = [g(t, 4), g(t, 3), g(a + 2, 3), g(a + 1, 3), g(a, 3), g(a, 4), g(a, 5), g(a + 1, 5), g(a + 2, 5), g(t, 5)]; (R.arms ||= []).push(sleeve(c, b, s, s > 0 ? hole : [hole[0], ...hole.slice(1).reverse()], o.sleeve, ms, k)); }
  return R;
}
function sleeve(c, b, s, hole, o, m, k) {
  const A = armFrame(b, s), W = armW(b, s), L = b.ua + b.fa, r0 = o.r0 ?? 0.066, r1 = o.r1 ?? 0.062; const as = [0.028 * k]; const n = Math.max(2, Math.round(o.len / (0.062 * k))); for (let i = 1; i <= n; i++) as.push(lerp(0.028 * k, o.len, i / n)); let prev = hole, pv = -0.05; const vv = (a) => (a * 1.73) / b.h;
  // extra rings at the elbow so it bends cleanly
  if (o.len > b.ua + 0.05) for (const d of [-0.035, 0, 0.035]) { const a = b.ua + d * k; let near = as.findIndex((q) => Math.abs(q - a) < 0.02 * k); if (near >= 0) as[near] = a; else as.push(a); } as.sort((x, y) => x - y);
  as.forEach((a, i) => { const t = a / o.len, r = Math.max(lerp(r0, r1, Math.pow(t, o.pow ?? 0.8)) * k, armRadius(b, a) + (o.min ?? 0.004)); const drop = -(o.sag ?? 0.004) * k * Math.sin(Math.min(1, t) * Math.PI); const R = c.ring(armRing(A, a, r * (i === 0 ? 1.02 : 1), r * (i === 0 ? 0.97 : 1.02), drop), W(a)); c.bridge(prev, R, vv(pv), vv(a), { mat: m, u: (q) => (q / RN) * 0.4 }); prev = R; pv = a; });
  if (o.open) return prev;
  if (o.roll) { // rolled cuff: the cloth turns back on itself
    const e = o.len, w = o.roll * k, t = 0.0065 * k, r = r1 * k; const q = (a, d) => c.ring(armRing(A, a, r + d, r * 1.02 + d), W(a)); const m2 = o.rollMat || m; const c1 = q(e + 0.002, t * 0.7), c2 = q(e, t * 1.7), c3 = q(e - w * 0.5, t * 2.1), c4 = q(e - w, t * 1.7), c5 = q(e - w - 0.001, -0.002); c.bridge(prev, c1, vv(e), vv(e) + 0.01, { mat: m2, u: (i) => (i / RN) * 0.4 }); let p2 = c1, v2 = vv(e) + 0.01; for (const x of [c2, c3, c4, c5]) { c.bridge(p2, x, v2, v2 + 0.02, { mat: m2, u: (i) => (i / RN) * 0.4 }); p2 = x; v2 += 0.02; } }
  else { const e = o.len, r = r1 * k; const inn = c.ring(armRing(A, e - 0.02 * k, r - 0.006, r * 1.02 - 0.006), W(e - 0.02), { ao: 0.45 }); const lip = c.ring(armRing(A, e + 0.0005, r - 0.003, r * 1.02 - 0.003), W(e), { ao: 0.7 }); c.bridge(prev, lip, vv(e), vv(e) + 0.002, { mat: m, u: (q) => (q / RN) * 0.4 }); c.bridge(lip, inn, vv(e), vv(e) + 0.02, { mat: m, u: (q) => (q / RN) * 0.4 }); }
}

// Ribbed neck of a T-shirt or kurta: a narrow standing band on the neck ring
function neckBand(c, body, R, o = {}) { const k = BODIES[body].h / 1.73, ring = R.id[R.neck], h = (o.h ?? 0.012) * k, m = o.mat || [MAT.CLOTHA, 0, 1, 0]; const mk = (dx, dy, ao = 1) => ring.map((i) => { const p = c.pos(i), l = Math.hypot(p[0], p[2] + 0.018) || 1; return c.v([p[0] + (p[0] / l) * dx, p[1] + dy, p[2] + ((p[2] + 0.018) / l) * dx], o.w || { chest: 0.7, neck: 0.3 }, { ao, l: 0.8 }); }); const a = mk(0.003 * k, 0.001), b2 = mk(0.001 * k, h * 0.7), d = mk(-0.004 * k, h), e = mk(-0.007 * k, h * 0.5, 0.5); const open = !!o.open; for (const [x, y] of [[ring, a], [a, b2], [b2, d], [d, e]]) c.bridge(x, y, 0.95, 0.96, { mat: m, open }); return R; }

// Turned-down shirt collar. Runs from the left front round the back to the right front.
function collar(c, body, R, o = {}) {
  const k = BODIES[body].h / 1.73, ring = R.id[R.neck], m = o.mat || [MAT.CLOTHA, 0, 1, 0], n = ring.length, closed = n === 16; const seq = closed ? [...Array(17).keys()].map((i) => ring[i % 16]) : ring; const h = (o.h ?? 0.03) * k, fall = (o.fall ?? 0.042) * k; const W = { chest: 0.55, neck: 0.45 };
  const mk = (f, ao) => seq.map((i, q) => { const p = c.pos(i), t = Math.abs(q - (seq.length - 1) / 2) / ((seq.length - 1) / 2), cz = -0.018 * k, l = Math.hypot(p[0], p[2] - cz) || 1; const [d, y, z] = f(t); let sx = Math.sign(p[0]); if (closed && t > 0.99) sx = q === 0 ? 1 : -1; return c.v([p[0] + (p[0] / l) * d + (o.spread ?? 0.006) * k * smooth(0.85, 1, t) * sx, p[1] + y, p[2] + ((p[2] - cz) / l) * d + (z || 0)], W, { ao, l: 0.9 }); });
  const lay = o.lay ?? 0; const base = mk(() => [0.0, -0.004 * k], 1), topIn = mk((t) => [lerp(-0.009, -0.003 + 0.01 * lay, t) * k, h * lerp(1, 0.66 - 0.4 * lay, smooth(0.45, 1, t))], 0.6), crest = mk((t) => [lerp(-0.002, 0.004 + 0.012 * lay, t) * k, h * lerp(1.12, 0.78 - 0.42 * lay, smooth(0.45, 1, t))], 1), out = mk((t) => [lerp(0.012, 0.02 + 0.014 * lay, t) * k, h * lerp(0.4, 0.08 - 0.1 * lay, t), 0], 1), tip = mk((t) => [lerp(0.016, 0.026 + 0.022 * lay, t) * k, h * 0.35 - fall * lerp(0.7, 1.35, smooth(0.62, 1, t)), 0.004 * k * smooth(0.7, 1, t)], 1);
  const go = (a, b2, v0, v1) => { for (let i = 0; i < seq.length - 1; i++) c.quad(a[i], a[i + 1], b2[i + 1], b2[i], [[i / 16, v0], [(i + 1) / 16, v0], [(i + 1) / 16, v1], [i / 16, v1]], m); }; go(base, topIn, 0.96, 0.98); go(topIn, crest, 0.98, 0.985); go(crest, out, 0.985, 0.99); go(out, tip, 0.99, 1.0); return { tip, crest };
}

// Trousers. o: waist, hem (y), ease, thigh, knee, foot (radii for the man), cuff height, mat
function trousers(c, body, o = {}) {
  const b = BODIES[body], k = b.h / 1.73, T = trunk(body), W = trunkW(b), m = o.mat || [MAT.CLOTHB, FL.LEG, 1, 0], mh = o.matH || [m[0], FL.HIP, 1, 0]; const waist = o.waist ?? b.hipY + 0.075 * k, cr = (o.crotch ?? 0.795) * k, ease = o.ease ?? 0.012; const Vh = (y) => (y * 1.73) / b.h;
  const ys = [waist, lerp(waist, cr, 0.28), lerp(waist, cr, 0.6), lerp(waist, cr, 0.86)].reverse(); const rows = ys.map((y, r) => c.ring(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, p = T(y, a, ease * (r === 3 ? 0.5 : 1)); return r === 0 ? [p[0] * 1.02, p[1] - 0.012 * k * (1 - Math.abs(Math.sin(a))), p[2]] : p; }), (p, i) => { const s = p[0] > 0 ? 'L' : 'R', a = Math.abs(p[0]) / (0.16 * k); const w = W(y); return r < 2 ? mixW(w, { ['thigh' + s]: 1 }, (r === 0 ? 0.42 : 0.2) * smooth(0.1, 0.6, a)) : w; }));
  for (let r = 0; r < 3; r++) c.bridge(rows[r], rows[r + 1], Vh(ys[r]) - 0.3, Vh(ys[r + 1]) - 0.3, { mat: mh });
  if (o.waistIn !== false) { const inn = c.ring(rows[3].map((i) => { const p = c.pos(i); return [p[0] * 0.95, p[1] - 0.012 * k, p[2] * 0.94]; }), W(waist), { ao: 0.5 }); c.bridge(rows[3], inn, Vh(waist), Vh(waist) + 0.01, { mat: mh }); }
  const C0 = c.v([0, cr - 0.004 * k, -0.012 * k], { hips: 0.5, thighL: 0.25, thighR: 0.25 }), b0 = rows[0]; const legs = []; const kr = curve([[0, o.foot ?? 0.062], [0.1, o.foot ?? 0.062], [0.3, lerp(o.foot ?? 0.062, o.knee ?? 0.068, 0.6)], [0.488, o.knee ?? 0.068], [0.62, lerp(o.knee ?? 0.068, o.thigh ?? 0.09, 0.55)], [0.76, o.thigh ?? 0.09]]);
  for (const s of [1, -1]) {
    const cols = s > 0 ? [2, 3, 4, 5, 6, 7, 8, -1, 0, 1] : [14, 15, 0, -1, 8, 9, 10, 11, 12, 13]; let prev = cols.map((q) => (q < 0 ? C0 : b0[q])), pv = Vh(ys[0]); const LW = legW(b, s), hem = o.hem ?? 0.05 * k; const at = [0.745, 0.67, 0.58, 0.525, 0.488, 0.45, 0.37, 0.27, 0.18].map((y) => y * k).filter((y) => y > hem + 0.03); at.push(hem);
    for (const y of at) { const r = Math.max(kr(Vh(y)) * k * (b.limb || 1), legRadius(b, y) + 0.003); const wob = (o.break || 0) * smooth(0.2, 0.05, Vh(y)); let P = legRing(b, s, y, r, r * 1.04); if (wob) P = P.map((p) => [p[0], p[1], p[2] + wob * 0.012]); if (Vh(y) > 0.72) { const ax = legAxis(b, s, y); P = P.map((p) => [ax[0] + (p[0] - ax[0]) * ((p[0] - ax[0]) * s < 0 ? 0.86 : 1.0), p[1], p[2]]); } const R = c.ring(P, LW(y)); c.bridge(R, prev, Vh(y), pv, { mat: m, u: (q) => (((s > 0 ? q : 10 - q) + 10) % 10.0001) / RN * 0.5 }); prev = R; pv = Vh(y); }
    const r = (o.foot ?? 0.062) * k; const rg = (y, d, ao = 1) => c.ring(legRing(b, s, y, r + d, (r + d) * 1.04), LW(Math.max(y, 0.05)), { ao }); const mc = o.cuffMat || m;
    if (o.cuff) { const h = o.cuff * k, t = 0.005 * k, Q = [rg(hem - 0.002, t * 0.8), rg(hem + 0.001, t * 1.9), rg(hem + h * 0.5, t * 2.2), rg(hem + h, t * 1.8), rg(hem + h + 0.001, 0.0)]; let p = prev, vv = 1.02; for (const q of Q) { c.bridge(p, q, vv, vv + 0.015, { mat: mc, u: (i) => (i / RN) * 0.5, flip: 1 }); p = q; vv += 0.015; } const inn = rg(hem + 0.03 * k, -0.008, 0.4); c.bridge(inn, prev, 1.0, 1.02, { mat: mc }); }
    else { const inn = rg(hem + 0.03 * k, -0.007, 0.4); c.bridge(inn, prev, 1.0, 1.02, { mat: m }); void 0; }
    legs.push(prev); }
  return { rows, legs };
}

$8 = { top: top, neckBand: neckBand, collar: collar, trousers: trousers }; __reg["src/people/geo/clothes.js"] = $8;
}
// ---- src/people/geo/drape.js
{
const V = $1.V; const lerp = $1.lerp; const smooth = $1.smooth; const mixW = $1.mixW; const clamp = $1.clamp; const B = $0.B; const trunkW = $6.trunkW;
// Things that lie on finished clothes: straps, belts, sashes. The clothes made so far (a Surf) are cut with a plane; the band follows
// the convex outline of the cut, just as a tight strap does, so it never sinks into a fold or a collar.




const TR = new Set(['hips', 'spine', 'chest', 'clavL', 'clavR', 'skF', 'skB', 'skL', 'skR', 'thighL', 'thighR', 'tailL', 'tailR', 'tailB'].map((n) => B[n]));
// Clothes triangles of a Surf (skin of the trunk included), kept until more is added to it
function body(surf) {
  if (surf.cutN === surf.count) return surf.cutT; const ok = new Uint8Array(surf.count), T = []; for (let i = 0; i < surf.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (TR.has(surf.J[i * 4 + k])) w += surf.W[i * 4 + k]; const m = surf.M[i * 4]; ok[i] = w > 130 && m !== 1 && m !== 2 ? 1 : 0; }
  for (let t = 0; t < surf.I.length; t += 3) for (let k = 0; k < 3; k++) { const a = surf.I[t + k], b = surf.I[t + ((k + 1) % 3)]; if (a < b && ok[a] && ok[b]) T.push(a, b); } surf.cutN = surf.count; return (surf.cutT = T);
}
// Points where the plane (through o, normal n) meets the clothes, as [a, b] along u and v
function cut(surf, o, n, u, v, keep) {
  const out = [], P = surf.P, T = body(surf), od = V.dot(o, n), ou = V.dot(o, u), ov = V.dot(o, v);
  for (let t = 0; t < T.length; t += 2) { const a = T[t] * 3, b = T[t + 1] * 3, sa = P[a] * n[0] + P[a + 1] * n[1] + P[a + 2] * n[2] - od, sb = P[b] * n[0] + P[b + 1] * n[1] + P[b + 2] * n[2] - od; if (sa * sb > 0) continue; const f = sa / (sa - sb || 1e-9), x = P[a] + (P[b] - P[a]) * f, y = P[a + 1] + (P[b + 1] - P[a + 1]) * f, z = P[a + 2] + (P[b + 2] - P[a + 2]) * f; if (keep && !keep(x, y, z)) continue; out.push([x * u[0] + y * u[1] + z * u[2] - ou, x * v[0] + y * v[1] + z * v[2] - ov]); } return out;
}
// Convex hull, counter-clockwise in (a, b)
function hull(pts) {
  const p = pts.slice().sort((x, y) => x[0] - y[0] || x[1] - y[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const half = (q) => { const h = []; for (const x of q) { while (h.length >= 2 && cr(h[h.length - 2], h[h.length - 1], x) <= 0) h.pop(); h.push(x); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())];
}
// Evenly spaced points along a polyline, rounded once so that corners of the hull do not show
function even(pts, n, closed) {
  let q = pts; for (let r = 0; r < 2; r++) { const o = []; for (let i = 0; i < q.length - (closed ? 0 : 1); i++) { const a = q[i], b = q[(i + 1) % q.length]; if (!closed && i === 0) o.push(a); o.push(a.map((v, k) => v * 0.75 + b[k] * 0.25), a.map((v, k) => v * 0.25 + b[k] * 0.75)); if (!closed && i === q.length - 2) o.push(b); } q = o; }
  if (closed) q = [...q, q[0]]; const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + Math.hypot(...q[i].map((v, k) => v - q[i - 1][k]))); const T = L[L.length - 1], out = []; let j = 0; const m = closed ? n : n - 1; for (let i = 0; i < n; i++) { const t = (T * i) / m; while (j < L.length - 2 && L[j + 1] < t) j++; const f = (t - L[j]) / (L[j + 1] - L[j] || 1); out.push(q[j].map((v, k) => lerp(v, q[j + 1][k], clamp(f, 0, 1)))); } return out;
}
// Half width of the clothes at height y on side s (+1 left)
function hipSide(surf, y, s, fall = 0.17) { let m = 0; for (const [a] of cut(surf, [0, y, 0], [0, 1, 0], [s, 0, 0], [0, 0, 1])) m = Math.max(m, a); return m || fall; }

// Ribbon along a path of [x, y, z]; out(p, i) gives its outward side, w(p, i) the bones. Returns nothing, writes quads into the cage.
function ribbon(c, path, o) {
  const n = path.length, wd = o.width / 2, th = o.thick ?? 0.0035; let prev = null, len = 0, pv = 0; const rings = [];
  path.forEach((p, i) => { const a = path[Math.max(0, i - 1)], d = path[Math.min(n - 1, i + 1)]; let t = V.norm(V.sub(o.closed && i === 0 ? path[1] : d, o.closed && i === n - 1 ? path[n - 2] : a)); let q = o.out(p, i); q = V.norm(V.mad(q, t, -V.dot(q, t))); const s = V.cross(t, q); if (i) len += V.len(V.sub(p, path[i - 1])); const k = o.taper ? o.taper(i / (n - 1)) : 1; const at = (x, h) => V.add(V.mad(p, s, x * wd * k), V.mul(q, h)); const R = c.ring([at(-1, 0), at(-0.7, th), at(0.7, th), at(1, 0)], o.w(p, i), { l: o.line ?? 0.8 }); rings.push(R); if (prev) c.bridge(prev, R, pv, len, { open: true, mat: o.mat, u: (j) => (j / 3) * o.width }); prev = R; pv = len; });
  return rings;
}
// A strap over the shoulder on side -s down to the hip on side s. Returns the two ends.
function strap(x, s, o = {}) {
  const { b, k, body } = x, W = trunkW(b); void body; const hy = o.hy, hx = o.hx, sh = [-s * (o.sx ?? 0.1) * k, b.shY + 0.03 * k, 0], H = [hx, hy, 0], v = V.norm(V.sub(sh, H)), n = V.norm(V.cross([0, 0, 1], v)), u = [0, 0, 1]; const pts = [-1, 0, 1].flatMap((q) => cut(x.s, V.mad(H, n, q * (o.width ?? 0.04) * 0.5 * k), n, u, v, (px, py) => py > hy - 0.03 * k && py < b.shY + 0.075 * k)); const top = V.len(V.sub(sh, H)); let h = hull(pts.filter((p) => p[1] > 0.02 * k)); if (h.length < 4) h = [[0.13, 0], [0.12, top * 0.6], [0.05, top], [-0.05, top], [-0.12, top * 0.6], [-0.12, 0]].map((p) => [p[0] * k, p[1]]);
  // front end, up the front, over the shoulder, down the back
  const e = o.off ?? 0.004, c0 = [(Math.max(...h.map((p) => p[0])) + Math.min(...h.map((p) => p[0]))) / 2, top * 0.5]; let i0 = 0, best = -1e9; h.forEach((p, i) => { const f = p[0] - p[1] * 3; if (f > best) { best = f; i0 = i; } }); const seq = [...h.slice(i0), ...h.slice(0, i0)]; let i1 = 0; best = -1e9; seq.forEach((p, i) => { const f = -p[0] - p[1] * 3; if (f > best) { best = f; i1 = i; } }); const run = seq.slice(0, i1 + 1).map((p) => { const d = [p[0] - c0[0], p[1] - c0[1]], l = Math.hypot(...d) || 1; return [p[0] + (d[0] / l) * e, p[1] + (d[1] / l) * e]; });
  const ends = o.ends || [[0.045 * k, 0], [-0.055 * k, 0]]; const path = even([ends[0], ...run, ends[1]], o.n || 24).map((p) => V.add(V.add(H, V.mul(u, p[0])), V.mul(v, p[1])));
  const sideName = s > 0 ? 'R' : 'L', cen = V.add(H, V.mul(v, top * 0.45)); x.cage((c) => ribbon(c, path, { width: (o.width ?? 0.04) * k, thick: (o.thick ?? 0.0035) * k, mat: o.mat, closed: false, out: (p) => { const d = V.sub(p, cen); return [d[0] * 0.25 + (p[1] > b.shY - 0.02 ? 0 : 0), Math.max(0, d[1]) * smooth(b.shY - 0.1 * k, b.shY + 0.03 * k, p[1]) * 4, d[2] * 2]; }, w: (p, i) => { const f = Math.min(i, path.length - 1 - i) / (path.length / 2), t = smooth(b.shY - 0.05 * k, b.shY + 0.02 * k, p[1]); const w = mixW(W(p[1]), { chest: 0.55, ['clav' + sideName]: 0.45 }, t); return o.bag === false ? w : mixW({ bag: 1 }, w, smooth(0, 0.3, f)); } }), Math.min(x.lod, 1));
  return path;
}
// A closed belt or band round the body at height y (tilt: rise from front to back). Follows the clothes.
function belt(x, y, o = {}) {
  const { b, k } = x, W = trunkW(b), tilt = o.tilt || 0, v = V.norm([0, -tilt, 1]), n = V.norm(V.cross(v, [1, 0, 0])), h = hull(cut(x.s, [0, y, 0], n, [1, 0, 0], v)); if (h.length < 4) return null; const e = o.off ?? 0.003, path = even(h.map((p) => { const l = Math.hypot(...p) || 1; return [p[0] + (p[0] / l) * e, p[1] + (p[1] / l) * e]; }), o.n || 20, true); const P = [...path, path[0]].reverse().map((p) => V.add([0, y, 0], V.add([p[0], 0, 0], V.mul(v, p[1])))); x.cage((c) => ribbon(c, P, { width: (o.width ?? 0.032) * k, thick: (o.thick ?? 0.003) * k, closed: true, mat: o.mat, out: (p) => [p[0], 0, p[2]], w: o.w || ((p) => W(p[1])) }), Math.min(1, x.lod)); return P;
}

// Height of the clothes on top of the shoulder at x (z about the middle of the arm)
function shoulderTop(x, sx) { let m = 0; for (const [z, y] of cut(x.s, [sx, 0, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0])) if (Math.abs(z + 0.02) < 0.04 && y > m) m = y; return m || x.b.shY + 0.02; }
// The line a taut cloth takes over the clothes from P up to Q ([x, y, z?]); side +1 over the front, -1 over the back. hang: a loose lower end falls straight down
function chain(x, P, Q, side, off, n, o = {}) {
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), v = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L, 0], u = [0, 0, 1], nr = V.cross(u, v); const C = cut(x.s, [P[0], P[1], 0], nr, u, v).filter((p) => p[1] > -0.02 && p[1] < L + 0.012).map((p) => [p[1], p[0] * side]).sort((a, b) => a[0] - b[0]);
  const near = C.filter((p) => p[0] < 0.035).reduce((m, p) => Math.max(m, p[1]), -9), all = C.reduce((m, p) => Math.max(m, p[1]), -9); const z0 = P[2] !== undefined ? P[2] * side : o.hang ? lerp(near > -9 ? near : all, all, o.hang) : near > -9 ? near : 0.1; const pts = [[0, z0], ...C.filter((p) => p[0] > 0.004 && p[0] < L - 0.004), [L, (Q[2] ?? -0.014) * side]]; const h = [];
  for (const p of pts) { while (h.length >= 2) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; } h.push(p); }
  const e = even(h, n); return e.map((p, i) => { const a = e[Math.max(0, i - 1)], b = e[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; const f = off + (o.rise ?? 0) * smooth(0.55, 0.95, p[0] / L), s = p[0] - (ty / l) * f, z = (p[1] + (tx / l) * f) * side; return [P[0] + v[0] * s, P[1] + v[1] * s, z]; });
}
// Thin double-sided cloth from a net of points G[i][j] (i across, j along). uv(i, j), w(p, i, j), out: a point inside the body to look away from
function sheet(c, G, o) {
  const ni = G.length, nj = G[0].length, th = o.th ?? 0.004, at = (i, j) => G[Math.max(0, Math.min(ni - 1, i))][Math.max(0, Math.min(nj - 1, j))]; const N = G.map((R, i) => R.map((_, j) => V.norm(V.cross(V.sub(at(i, j + 1), at(i, j - 1)), V.sub(at(i + 1, j), at(i - 1, j)))))); let vote = 0; for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const p = G[i][j], q = o.out ? o.out(p) : [p[0], 0, p[2]]; vote += V.dot(N[i][j], V.norm(q)); } const f = vote < 0 ? -1 : 1;
  const mk = (d, ao) => G.map((R, i) => R.map((p, j) => c.v(V.mad(p, N[i][j], d * f), o.w(p, i, j), { ao: ao * (o.ao ? o.ao(i, j) : 1), l: o.line ? o.line(i, j) : 0.8 }))); const A = mk(th * 0.5, 1), B2 = o.single ? null : mk(-th * 0.5, 0.75);
  const quad = (S, i, j, rev) => { const q = [S[i][j], S[i][j + 1], S[i + 1][j + 1], S[i + 1][j]], t = [o.uv(i, j), o.uv(i, j + 1), o.uv(i + 1, j + 1), o.uv(i + 1, j)]; if (rev) { q.reverse(); t.reverse(); } c.quad(...q, t, o.mat); }; for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { quad(A, i, j, f < 0); if (B2) quad(B2, i, j, f > 0); }
  if (B2) { const rim = (a, b, a2, b2, t) => { const q = [a, b, b2, a2]; if (f > 0) q.reverse(); c.quad(...q, [t, t, t, t], o.mat); }; for (let j = 0; j < nj - 1; j++) { rim(A[0][j], A[0][j + 1], B2[0][j], B2[0][j + 1], o.uv(0, j)); rim(A[ni - 1][j + 1], A[ni - 1][j], B2[ni - 1][j + 1], B2[ni - 1][j], o.uv(ni - 1, j)); } for (let i = 0; i < ni - 1; i++) { rim(A[i + 1][0], A[i][0], B2[i + 1][0], B2[i][0], o.uv(i, 0)); rim(A[i][nj - 1], A[i + 1][nj - 1], B2[i][nj - 1], B2[i + 1][nj - 1], o.uv(i, nj - 1)); } }
  return A;
}

// The clothed trunk as a map radius(angle, height), for cloth that winds round the body. Angle 0 is the front, positive towards their left.
const NA = 96, NY = 72;
function round(x, o = {}) {
  const { b, k } = x, P = x.s.P, T = body(x.s), ya = b.hipY - (o.low ?? 0.16) * k, yb = b.shY + 0.02 * k, z0 = -0.006 * k, R = new Float32Array(NA * NY), da = NA / (Math.PI * 2), dy = (NY - 1) / (yb - ya);
  for (let t = 0; t < T.length; t += 2) { const p = T[t] * 3, q = T[t + 1] * 3; if ((P[p + 1] < ya && P[q + 1] < ya) || (P[p + 1] > yb && P[q + 1] > yb)) continue; const L = Math.hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2]), n = Math.max(1, Math.ceil(L / 0.007)); for (let i = 0; i <= n; i++) { const f = i / n, X = lerp(P[p], P[q], f), y = lerp(P[p + 1], P[q + 1], f), Z = lerp(P[p + 2], P[q + 2], f) - z0, j = Math.round((y - ya) * dy); if (j < 0 || j >= NY) continue; const a = ((Math.floor(Math.atan2(X, Z) * da + 0.5) % NA) + NA) % NA, r = Math.hypot(X, Z), c = j * NA + a; if (r > R[c]) R[c] = r; } }
  for (let pass = 0; pass < 12; pass++) { let left = 0; const O = R.slice(); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) if (!O[j * NA + a]) { let s = 0, n = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = j + v; if (q < 0 || q >= NY) continue; const r = O[q * NA + ((a + u + NA) % NA)]; if (r) { s += r; n++; } } if (n) R[j * NA + a] = s / n; else left++; } if (!left) break; }
  // bridge from thigh to thigh and over small holes: every direction also sees its neighbours
  if (o.span) { const O = R.slice(), w = Math.round((o.span / 360) * NA); for (let j = 0; j < NY; j++) for (let a = 0; a < NA; a++) { let m = O[j * NA + a]; for (let d = 1; d <= w; d++) { const c = Math.cos((d / NA) * Math.PI * 2); m = Math.max(m, O[j * NA + ((a + d) % NA)] * c, O[j * NA + ((a - d + NA) % NA)] * c); } R[j * NA + a] = m; } }
  const get = (a, y) => { const f = ((((a * da) % NA) + NA) % NA), g = clamp((y - ya) * dy, 0, NY - 1.001), i = Math.floor(f), j = Math.floor(g), u = f - i, v = g - j, q = (r, c) => R[r * NA + (c % NA)] || 0.12 * k; return lerp(lerp(q(j, i), q(j, i + 1), u), lerp(q(j + 1, i), q(j + 1, i + 1), u), v); };
  return { get, z0, ya, yb, at: (a, y, e = 0) => { const r = get(a, y) + e; return [Math.sin(a) * r, y, z0 + Math.cos(a) * r]; } };
}
// A thread laid round the body: path [[angle, y], ...] with n points; it spans hollows instead of sinking into them
function wind(M, path, n, off) {
  const L = [0]; for (let i = 1; i < path.length; i++) L.push(L[i - 1] + Math.hypot((path[i][0] - path[i - 1][0]) * 0.13, path[i][1] - path[i - 1][1])); const at = (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return [lerp(path[i - 1][0], path[i][0], f), lerp(path[i - 1][1], path[i][1], f)]; }; const T = L[L.length - 1], m = 40, pts = []; for (let i = 0; i <= m; i++) { const s = (T * i) / m, [a, y] = at(s); pts.push([s, M.get(a, y)]); }
  const h = []; for (const p of pts) { while (h.length >= 2) { const a = h[h.length - 2], b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; } h.push(p); }
  const out = []; for (let i = 0; i < n; i++) { const s = (T * i) / (n - 1); let j = 1; while (j < h.length - 1 && h[j][0] < s) j++; const f = (s - h[j - 1][0]) / (h[j][0] - h[j - 1][0] || 1), r = lerp(h[j - 1][1], h[j][1], clamp(f, 0, 1)) + (typeof off === 'function' ? off(i / (n - 1)) : off), [a, y] = at(s); out.push([Math.sin(a) * r, y, M.z0 + Math.cos(a) * r]); } return out;
}

// Moves the points of a new garment (a Surf) out of whatever is worn underneath. M: round(x) taken before the garment was added
function press(q, M, gap) { for (let i = 0; i < q.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (TR.has(q.J[i * 4 + k])) w += q.W[i * 4 + k]; if (w < 140) continue; const o = i * 3, y = q.P[o + 1]; if (y < M.ya || y > M.yb) continue; const x = q.P[o], z = q.P[o + 2] - M.z0, r = Math.hypot(x, z) || 1e-3, R = M.get(Math.atan2(x, z), y) + gap; if (r < R && r > R * 0.6) { const f = R / r; q.P[o] = x * f; q.P[o + 2] = M.z0 + z * f; } } return q; }

$9 = { cut: cut, hull: hull, even: even, hipSide: hipSide, ribbon: ribbon, strap: strap, belt: belt, shoulderTop: shoulderTop, chain: chain, sheet: sheet, round: round, wind: wind, press: press }; __reg["src/people/geo/drape.js"] = $9;
}
// ---- src/people/geo/wear.js
{
const Cage = $1.Cage; const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const clamp = $1.clamp; const mixW = $1.mixW; const spline = $1.spline; const BODIES = $0.BODIES; const trunk = $6.trunk; const trunkW = $6.trunkW; const armFrame = $6.armFrame; const armAt = $6.armAt; const armRing = $6.armRing; const armW = $6.armW; const armRadius = $6.armRadius; const RN = $6.RN; const FL = $7.FL; const strap = $9.strap; const hipSide = $9.hipSide;
// Things people wear or carry on the body: watch, cloth side bag, glasses, garlands, lanyards. Built in the rest pose of a body.






// Steel wristwatch on the arm of side s
function watch(c, body, s, o = {}) {
  const b = BODIES[body], A = armFrame(b, s), a = b.ua + b.fa - 0.036 * b.hand, W = armW(b, s)(a - 0.004), m = [MAT.METAL, pal(o.strap || 'steel'), 1, 0], r0 = armRadius(b, a), ru = r0 * 0.83 + 0.0012, rf = r0 * 1.1 + 0.0012; const R = (da, d) => c.ring(armRing(A, a + da, ru + d, rf + d), W, { l: 0.5 }); const h = 0.0075 * b.hand; const q = [R(-h, 0), R(-h, 0.0024), R(h, 0.0024), R(h, 0)]; for (let i = 0; i < 3; i++) c.bridge(q[i], q[i + 1], i / 3, (i + 1) / 3, { mat: m });
  const D = (r, u) => c.ring(Array.from({ length: 8 }, (_, i) => { const t = ((s > 0 ? i : -i) / 8) * Math.PI * 2; return armAt(A, a + Math.sin(t) * r, u, Math.cos(t) * r); }), W, { l: 0.6 }); const u = ru + 0.002, k = 0.0155 * b.hand; const d0 = D(k, u - 0.003), d1 = D(k * 1.02, u + 0.0035), d2 = D(k * 0.8, u + 0.005); const f = s > 0 ? {} : {}; c.bridge(d1, d0, 0, 1, { mat: m, ...f }); c.bridge(d2, d1, 0, 1, { mat: m }); c.cap(d2, { flip: true, mat: [MAT.PLAIN, pal('cream'), 1, 0] });
}
// Point on the clothed trunk at height y with a given x, on the front (f = 1) or back (f = -1)
function onTrunk(T, y, x, f, e) { let lo = 0, hi = Math.PI / 2; const s = x < 0 ? -1 : 1, ax = Math.abs(x); const mx = Math.abs(T(y, Math.PI / 2, e)[0]); if (ax >= mx) return T(y, (Math.PI / 2) * s, e); for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (Math.abs(T(y, m, e)[0]) < ax) lo = m; else hi = m; } const a = f > 0 ? lo : Math.PI - lo; return T(y, a * s, e); }

// Cloth side bag. The strap runs over the shoulder on side -s and the bag hangs at the hip on side s. x: the person being dressed (see parts.js)
function jhola(x, s = -1, o = {}) {
  const { k } = x, hy = (o.y ?? 0.905) * k, hx = s * (hipSide(x.s, hy, s, 0.17 * k) + 0.014 * k); strap(x, s, { hx, hy, mat: [MAT.CLOTHD, FL.NONE, 1, 0], ...o }); x.cage((c) => pouch(c, k, s, hx, hy, o));
}
function pouch(c, k, s, hx, hy, o) {
  const mb = [MAT.CLOTHD, FL.SOFT, 1, 0]; void o;
  // the bag: a soft square with a mouth, sagging at the bottom
  const L = 0.15 * k, H = 0.27 * k, D = 0.036 * k, cx = hx + s * 0.012 * k, row = (y, l, d, dz = 0, ao = 1) => c.ring([[s * d, l * 0.55], [s * d * 0.8, l], [0, l * 1.06], [-s * d * 0.7, l], [-s * d * 0.8, 0], [-s * d * 0.7, -l], [0, -l * 1.06], [s * d * 0.8, -l], [s * d, -l * 0.55], [s * d * 1.18, 0]].map(([x, z]) => [cx + x, y - (y > hy - 0.05 * k ? 0.022 * k * (1 - (z / L) ** 2) : 0) + (y < hy - 0.2 * k ? 0.012 * k * (z / L) ** 2 : 0), z + dz - 0.005 * k]), { bag: 1 }, { ao }); const top0 = hy + 0.012 * k; const rs = [row(top0 - H, L * 0.86, D * 0.7), row(top0 - H * 0.92, L * 0.98, D * 1.25), row(top0 - H * 0.6, L * 1.0, D * 1.45), row(top0 - H * 0.25, L * 0.97, D * 1.0), row(top0, L * 0.94, D * 0.55), row(top0 - 0.004, L * 0.9, D * 0.3, 0, 0.5), row(top0 - 0.03 * k, L * 0.88, D * 0.25, 0, 0.3)]; const f = s < 0; const br = (a, d, v0, v1) => (f ? c.bridge(a, d, v0, v1, { mat: mb, u: (i) => (i / 10) * 0.66 }) : c.bridge(d, a, v1, v0, { mat: mb, u: (i) => (i / 10) * 0.66 })); for (let i = 0; i < rs.length - 1; i++) br(rs[i], rs[i + 1], 0.3 + i * 0.055, 0.3 + (i + 1) * 0.055); c.cap(rs[0], { flip: f, mat: mb });
}

$10 = { watch: watch, onTrunk: onTrunk, jhola: jhola }; __reg["src/people/geo/wear.js"] = $10;
}
// ---- src/people/geo/wraps.js
{
const MAT = $1.MAT; const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const gauss = $1.gauss; const sat = $1.sat; const trunk = $6.trunk; const legRing = $6.legRing; const trousers = $8.trousers; const sheet = $9.sheet; const chain = $9.chain; const FL = $7.FL;
// Cloth worn round both legs: the skirt of a sari, lungi, school skirt, robe, dhuti. All are tubes whose cloth follows both legs at once.






const bell2 = (y, b) => smooth(b.knY - 0.12 * (b.h / 1.73), b.knY + 0.06 * (b.h / 1.73), y); // above the knee only
// Bone weights of a point on such a tube: near the middle both legs pull, at the sides only one; a share swings freely (skF, skB, skL, skR)
function legCloth(b, share = 0.22, top = b.hipY + 0.02) {
  const k = b.h / 1.73, a0 = 0.085 * k; return (p) => {
    const y = p[1], L = smooth(-a0, a0, p[0]), hip = smooth(b.thY - 0.17 * k, top, y), kn = smooth(b.knY + 0.08 * k, b.knY - 0.10 * k, y), leg = 1 - hip, bell = 1 - gauss(y - b.knY, 0.1 * k), sk = share * leg * bell; const l = Math.hypot(p[0], p[2]) || 1, fr = (p[2] / l) ** 2, w = { hips: hip }; const mid = leg * bell2(y, b) * gauss(p[0], 0.055 * k) * 0.62 * smooth(0.35, 0.8, fr); const r = leg - sk - mid; w.thighL = r * L * (1 - kn); w.shinL = r * L * kn; w.thighR = r * (1 - L) * (1 - kn); w.shinR = r * (1 - L) * kn; w[p[2] > 0 ? 'skF' : 'skB'] = sk * fr + mid; w[p[0] > 0 ? 'skL' : 'skR'] = sk * (1 - fr); return w; };
}
// A tube from `top` down to `hem`. hemW, hemF, hemB: half width, front and back at the hem; ripple: depth of the waves at the hem; knee: how much it narrows there
function tube(x, o) {
  const { b, k, body } = x, T = trunk(body), Y0 = b.thY - 0.03 * k, ease = (o.ease ?? 0.016) * 1, top = o.top ?? b.hipY + 0.06 * k, hem = o.hem, N = x.lod ? o.cols || 24 : 14, W = o.w || legCloth(b, o.share), rp = x.lod ? o.ripple ?? 0.012 : 0, nR = o.waves || 8, hw = (o.hemW ?? 0.18) * k, hf = (o.hemF ?? 0.12) * k, hb = (o.hemB ?? 0.13) * k, full = 0.075 * k;
  const pt = (y, a) => { const s = Math.sin(a), c = Math.cos(a); let p; if (y >= Y0) p = T(y, a, ease); else { const t = (Y0 - y) / (Y0 - full), h = T(Y0, a, ease), e = [hw * Math.sign(s) * Math.pow(Math.abs(s), 0.9), y, (c > 0 ? hf : hb) * Math.sign(c) * Math.pow(Math.abs(c), 0.9)], nr = 1 - (o.knee ?? 0.05) * gauss(y - b.knY, 0.2 * k); p = [lerp(h[0], e[0], t) * nr, y, lerp(h[2], e[2], t) * nr]; const q = rp * k * t * t * Math.cos(nR * a + (o.phase ?? 0.6)) + (o.push ? o.push(a, t) * k : 0), l = Math.hypot(p[0], p[2]) || 1; p = [p[0] + (p[0] / l) * q, y, p[2] + (p[2] / l) * q]; } if (o.lift) p[1] += o.lift(a) * k * smooth(Y0, hem, y); return p; };
  x.cage((c) => {
    const n = Math.max(3, Math.round((Y0 - hem) / (0.1 * k))), ys = []; for (let i = 0; i <= n; i++) ys.push(lerp(hem, Y0, i / n)); const m = 2; for (let i = 1; i <= m; i++) ys.push(lerp(Y0, top, i / m)); const u = o.u || ((i) => i / N), v = o.v || ((y) => (y * 1.73) / b.h); let prev = null, py = 0; const rings = [];
    for (const y of ys) { const R = c.ring(Array.from({ length: N }, (_, i) => pt(y, (i / N) * Math.PI * 2)), W, { l: 1 }); if (prev) for (let i = 0; i < N; i++) { const j = (i + 1) % N, mt = o.matAt ? o.matAt((i + 0.5) / N) : o.mat; c.quad(prev[i], prev[j], R[j], R[i], [[u(i), v(py)], [u(i + 1), v(py)], [u(i + 1), v(y)], [u(i), v(y)]], mt); } prev = R; py = y; rings.push(R); }
    const inn = c.ring(rings[0].map((q) => { const p = c.pos(q); return [p[0] * 0.95, p[1] + 0.03 * k, p[2] * 0.95]; }), W, { ao: 0.35 }); for (let i = 0; i < N; i++) { const j = (i + 1) % N; c.quad(inn[i], inn[j], rings[0][j], rings[0][i], [[u(i), v(hem)], [u(i + 1), v(hem)], [u(i + 1), v(hem)], [u(i), v(hem)]], o.mat); }
    if (o.lip !== false) { const R = rings[rings.length - 1], q = c.ring(R.map((i) => { const p = c.pos(i); return [p[0] * 0.95, p[1] - 0.01 * k, p[2] * 0.94]; }), W, { ao: 0.5 }); c.bridge(R, q, v(top), v(top) + 0.01, { mat: o.mat }); }
  }, Math.min(x.lod, 2)); return pt;
}
// Skirt of a sari: cloth twice round the legs, a fan of pleats in front (left of the middle). hem and top in metres of the man
function sariSkirt(x, o = {}) {
  const { b, k } = x, m = [MAT.SARI, FL.SKIRT, 1, 0], mp = [MAT.SARI, FL.PLEATS, 1, 0], pl = o.pleats !== false, hem = (o.hem ?? 0.035) * k; const inP = (f) => pl && (f < 0.115 || f > 0.935); // share of the round that is pleated: from a little right of the middle to his left
  const N = 24, U = [0]; for (let i = 0; i < N; i++) U.push(U[i] + (inP((i + 0.5) / N) ? 0.1 : 0.05)); return tube(x, { top: b.hipY + (o.top ?? 0.075) * k, hem, ease: o.ease ?? (x.body === 'matron' ? 0.004 : 0.013), hemW: o.hemW ?? 0.196, hemF: o.hemF ?? 0.152, hemB: o.hemB ?? 0.150, ripple: o.ripple ?? 0.012, waves: 7, knee: 0.045, share: 0.24, cols: N, push: (a, t) => { const f = (a / (Math.PI * 2) + 0.5) % 1 - 0.5; return pl ? 0.022 * smooth(0.0, 0.8, t) * smooth(0.14, 0.09, Math.abs(f - 0.025)) : 0; }, lift: (a) => 0.012 * Math.max(0, -Math.cos(a)), mat: m, matAt: (f) => (inP(f) ? mp : m), u: (i) => (x.lod ? U[Math.min(i, N)] : i / 9), v: (y) => Math.min(1.02, ((y - hem) * 1.73) / b.h) });
}
function lungi(x, o = {}) { const { b, k } = x, m = [MAT[o.mat || 'CLOTHC'], FL.SKIRT, 1, 0]; tube(x, { top: b.hipY + 0.05 * k, hem: (o.hem ?? 0.11) * k, ease: x.body === 'stout' ? 0.005 : 0.015, hemW: o.hemW ?? 0.185, hemF: 0.13, hemB: 0.125, ripple: 0.013, waves: 6, knee: 0.03, share: 0.26, mat: m, u: (i) => i / (x.lod ? 20 : 12), push: (a, t) => 0.018 * smooth(0, 0.7, t) * gauss(((a + Math.PI) % (Math.PI * 2)) - Math.PI - 0.12, 0.3) }); knot(x, b.hipY + 0.045 * k, m); }
// knot of cloth at the front of the waist
function knot(x, y, m) { const { b, k } = x, z = trunk(x.body)(y, 0.1, 0.022)[2]; void b; if (x.lod < 1) return; x.cage((c) => { const R = (dy, r, zz) => c.ring([[1, 0.7], [0, 1.1], [-1, 0.7], [-0.9, -0.4], [0, -0.5], [0.9, -0.4]].map(([a, q]) => [0.012 * k + a * r, y + dy, z + zz + q * r * 0.6]).reverse(), { hips: 1 }); const a = [R(0.024 * k, 0.012 * k, 0), R(0.012 * k, 0.024 * k, 0.004), R(-0.012 * k, 0.022 * k, 0.004), R(-0.03 * k, 0.012 * k, 0.002)]; for (let i = 0; i < 3; i++) c.bridge(a[i], a[i + 1], i * 0.03, i * 0.03 + 0.03, { mat: m }); c.cap(a[0], { flip: true, mat: m }); c.cap(a[3], { mat: m }); }, 1); }
// Pleated or plain skirt for school
function skirt(x, o = {}) { const { b, k } = x; tube(x, { top: b.hipY + 0.07 * k, hem: (o.hem ?? 0.47) * k, ease: 0.014, hemW: 0.225, hemF: 0.185, hemB: 0.185, ripple: 0.012, waves: 12, cols: 30, knee: 0, share: 0.5, mat: [MAT[o.mat || 'CLOTHC'], FL.PLEATS, 1, 0], u: (i) => i / (x.lod ? 30 : 14) * 1.2 }); }
// Dhuti: two loose trouser legs of thin white cloth and the pleated end falling in front
function dhuti(x, o = {}) {
  const { b, k } = x, m = [MAT[o.mat || 'CLOTHC'], FL.WRAP, 1, 0], mh = [MAT[o.mat || 'CLOTHC'], FL.SKIRT, 1, 0]; x.cage((c) => { trousers(c, x.body, { hem: (o.hem ?? 0.13) * k, waist: b.hipY + 0.055 * k, ease: 0.022, crotch: 0.72, thigh: 0.106, knee: 0.102, foot: 0.096, mat: m, matH: mh }); });
  // the pleated end that falls in front; under a panjabi only its lower half is made
  const yT = o.bare ? b.hipY + 0.045 * k : 0.57 * k, W = legCloth(b, 0.5), hem = (o.fan ?? 0.10) * k, G = [], z = o.bare ? trunk(x.body)(b.hipY + 0.05 * k, 0, 0.026)[2] : 0.088 * k; const ni = x.lod ? 9 : 4, nj = x.lod ? 8 : 4; for (let i = 0; i < ni; i++) { const q = i / (ni - 1) * 2 - 1, R = []; for (let j = 0; j < nj; j++) { const t = j / (nj - 1), y = lerp(yT, hem, t), sp = lerp(o.bare ? 0.028 : 0.05, 0.10, Math.pow(t, 0.8)) * k, zig = (i % 2 ? 1 : -1) * 0.011 * k * smooth(0, 0.3, t); R.push([q * sp + 0.012 * k, y - 0.015 * k * t * (1 - q * q), z + (0.008 + 0.034 * smooth(0, 0.8, t) * (1 - 0.6 * q * q)) * k + zig]); } G.push(R); }
  x.cage((c) => sheet(c, G, { mat: mh, th: 0.005 * k, single: !x.lod, out: () => [0, 0, 1], w: W, uv: (i, j) => [i * 0.075, 1 - j * 0.115] }), Math.min(1, x.lod));
}
void V; void curve; void sat; void legRing; void chain;

$11 = { legCloth: legCloth, tube: tube, sariSkirt: sariSkirt, lungi: lungi, skirt: skirt, dhuti: dhuti }; __reg["src/people/geo/wraps.js"] = $11;
}
// ---- src/people/geo/sheets.js
{
const MAT = $1.MAT; const V = $1.V; const chainW = $1.chainW; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const mixW = $1.mixW; const trunkW = $6.trunkW; const chain = $9.chain; const sheet = $9.sheet; const shoulderTop = $9.shoulderTop; const round = $9.round; const wind = $9.wind; const FL = $7.FL;
// Loose cloth laid over finished clothes: the end of a sari in several drapes, dupatta, gamchha, shawl. Every sheet is a set of threads;
// each thread takes the line a taut cloth would take over the body (see drape.js: chain).





// weights: on the chest like a blouse, on the shoulder with the collar bone, below it on the back the three free bones
function loose(b, s = 1) { const k = b.h / 1.73, y1 = b.shY + 0.02, y2 = b.spineY + 0.12 * k, y3 = b.hipY - 0.06 * k, C = 'clav' + (s > 0 ? 'L' : 'R'); return chainW([[y3 - 0.12 * k, { pal3: 1 }], [y3 + 0.03 * k, { pal3: 0.5, pal2: 0.5 }], [y2 - 0.12 * k, { pal2: 1 }], [y2 + 0.03 * k, { pal2: 0.5, pal1: 0.5 }], [y1 - 0.12 * k, { pal1: 1 }], [y1 - 0.03 * k, { pal1: 0.35, chest: 0.65 }], [y1 + 0.02 * k, { chest: 0.55, [C]: 0.45 }]]); }

const D = Math.PI / 180;
// highest point of the shoulder in a strip round x, so that nothing underneath shows between two threads
const top3 = (x, sx) => Math.max(...[-0.018, 0, 0.018].map((d) => shoulderTop(x, sx + d * x.k)));
// End of a sari: leaves the waist behind, comes round the right side, crosses the front, goes over the left shoulder and hangs down the back.
//   lo, hi: the lower (outer) and upper (inner) edge as [[angle, height above the hips], ...]; heights below 0 on the last key are measured from the shoulder.
//   sh: x of both edges on the shoulder, end: [x lower, x upper, y] behind. n threads; t = 0 is the lower edge
function pallu(x, o = {}) {
  const { b, k } = x, W = trunkW(b), LW = loose(b), n = x.lod ? o.n || 9 : 5, nw = x.lod ? 10 : 5, n1 = x.lod ? 6 : 3, n2 = x.lod ? 9 : 5, off = (o.off ?? 0.005) * k, Mp = round(x), G = [];
  const S = o.sh || [0.15, 0.045], E = o.end || [0.2, -0.07, 0.6], up = (b.shY - b.hipY) / k, edge = (K) => K.map(([a, y], i) => [a, i === K.length - 1 ? up + y : y]), lo = edge(o.lo || [[-188, 0.05], [-95, 0.05], [-35, 0.06], [6, 0.095], [36, 0.21], [60, -0.18]]), hi = edge(o.hi || [[-188, 0.05], [-150, 0.10], [-98, 0.325], [-45, 0.355], [4, -0.082]]), cl = curve(lo), ch = curve(hi);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), fold = x.lod && i > 0 && i < n - 1 ? (i % 2 ? 1 : -1) * (o.fold ?? 0.0055) * k : 0, path = []; for (let q = 0; q <= 14; q++) { const s = q / 14, aL = lerp(lo[0][0], lo[lo.length - 1][0], s), aH = lerp(hi[0][0], hi[hi.length - 1][0], s); path.push([lerp(aL, aH, t) * D, b.hipY + lerp(cl(aL), ch(aH), t) * k]); }
    const w = wind(Mp, path, nw, (s) => off + fold * smooth(0.1, 0.8, s)), sx = lerp(S[0], S[1], t) * k, R = 0.0065 * k, Q = [sx, top3(x, sx) + 0.001, -0.02 * k], f = chain(x, w[nw - 1], Q, 1, off + fold, n1, { rise: R }), ex = lerp(E[0], E[1], t) * k, ey = (E[2] + (o.slant ?? 0.05) * (t - 0.5)) * k, g = chain(x, [ex, ey], Q, -1, off + fold, n2, { hang: 0.85, rise: R });
    G.push([...w.slice(0, -1), V.mix(w[nw - 1], f[0], 0.5), ...f.slice(1, -1), V.mix(f[n1 - 1], g[n2 - 1], 0.5), ...g.slice(0, -1).reverse()]); }
  const nj = G[0].length, jT = nw + n1 - 2, mid = Math.floor(n / 2), U = [0]; for (let j = 1; j < nj; j++) U.push(U[j - 1] + V.len(V.sub(G[mid][j], G[mid][j - 1]))); const u1 = o.u ?? 5.55, sc = 1 / k;
  x.cage((c) => sheet(c, G, { mat: [MAT.SARI, FL.WRAP, 1, 0], th: 0.004 * k, single: !x.lod, out: (p) => [p[0], p[1] > b.shY - 0.02 * k ? 0.8 : 0, p[2]], uv: (i, j) => [u1 - (U[nj - 1] - U[j]) * sc, 0.004 + (1.092 * i) / (n - 1)], w: (p, i, j) => (j <= jT ? mixW(W(p[1]), { chest: 0.6, clavL: 0.4 }, smooth(b.shY - 0.07 * k, b.shY + 0.01, p[1])) : o.tight ? mixW(W(p[1]), LW(p[1]), 0.25) : LW(p[1])) }), Math.min(1, x.lod)); return G;
}
// The end brought round again under the right arm and thrown over the left shoulder: the old way of wearing a sari at home
function around(x, o = {}) { return pallu(x, { lo: [[-222, 0.30], [-160, 0.17], [-95, 0.12], [-35, 0.16], [8, 0.25], [50, -0.14]], hi: [[-215, 0.42], [-160, 0.37], [-100, 0.345], [-45, 0.375], [6, -0.075]], sh: [0.135, 0.05], end: [0.15, 0.03, o.y ?? 0.86], off: 0.013, n: 7, ...o.over }); }
// Tucked in at the waist for work: tight across the front, the end goes down the back to the right hip
function tucked(x, o = {}) { const { b, k } = x; return pallu(x, { sh: [0.142, 0.05], end: [-0.02, -0.135, b.hipY / k + 0.06], tight: 1, slant: 0, u: 5.3, ...o }); }
// Dupatta or shawl. mode 'both': over both shoulders with a curve across the chest; 'one': over one shoulder, front and back; 'back': falls behind only
function scarf(x, o = {}) {
  const { b, k } = x, W = trunkW(b), s = o.side || 1, m = o.mat || [MAT.CLOTHC, FL.WRAP, 1, 0], n = x.lod ? o.n || 6 : 3, off = (o.off ?? 0.007) * k, G = [], mode = o.mode || 'one', h = b.shY / k; const nA = x.lod ? 8 : 4;
  const S = o.sh || (mode === 'both' ? [0.055, 0.135] : [0.07, 0.17]), zg = (i) => (x.lod && i > 0 && i < n - 1 ? (i % 2 ? 1 : -1) * (o.fold ?? 0.006) * k : 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), sx = lerp(S[0], S[1], t) * k, z = zg(i); if (mode === 'both') { const lo = (o.dip ?? h - 0.16) * k - t * (o.width ?? 0.11) * k, ey = (o.y ?? h - 0.55) * k; const side = (q) => { const Q = [q * sx, top3(x, q * sx) + 0.001, -0.02 * k], f = chain(x, [0, lo], Q, 1, off + z, nA, { rise: 0.0065 * k }), g = chain(x, [q * (sx + 0.03 * k * t), ey - 0.03 * t * k], Q, -1, off + z, nA, { hang: 0.85, rise: 0.0065 * k }); return [...g.slice(0, -1), V.mix(g[nA - 1], f[nA - 1], 0.5), ...f.slice(0, -1).reverse()]; }; const L = side(1), R = side(-1); G.push([...L, ...R.slice(0, -1).reverse()]); }
    else { const X = s * sx, Q = [X, top3(x, X) + 0.001, -0.02 * k]; const f = chain(x, [X * (o.toFront ?? 0.95), (o.front ?? h - 0.42) * k + 0.01 * t], Q, 1, off + z, nA, { hang: 0.6, rise: 0.0065 * k }), g = chain(x, [X * 1.04, (o.back ?? h - 0.38) * k - 0.01 * t], Q, -1, off + z, nA, { hang: 0.8, rise: 0.0065 * k }); G.push([...f.slice(0, -1), V.mix(f[nA - 1], g[nA - 1], 0.5), ...g.slice(0, -1).reverse()]); } }
  const nj = G[0].length, len = o.len ?? (mode === 'both' ? 2 : 0.95), wd = o.cloth ?? 0.5; const C = s > 0 ? 'clavL' : 'clavR'; const LW = loose(b, s); x.cage((c) => sheet(c, G, { mat: m, th: 0.005 * k, single: !x.lod, out: (p) => [p[0] * 0.3, p[1] > b.shY - 0.02 * k ? 0.8 : 0, p[2]], uv: (i, j) => [(j / (nj - 1)) * len, (i / (n - 1)) * wd], w: (p) => { const sho = smooth(b.shY - 0.06 * k, b.shY + 0.015, p[1]), base = p[2] < 0 && mode !== 'tight' && p[0] * s > 0 ? LW(p[1]) : p[2] > 0 && mode === 'one' ? mixW(W(p[1]), { [s > 0 ? 'tailL' : 'tailR']: 1 }, 0.5 * smooth(b.shY - 0.1 * k, b.shY - 0.3 * k, p[1])) : W(p[1]); return mixW(base, { chest: 0.55, [mode === 'both' ? (p[0] > 0 ? 'clavL' : 'clavR') : C]: 0.45 }, sho); } }), Math.min(1, x.lod)); return G;
}

$12 = { pallu: pallu, around: around, tucked: tucked, scarf: scarf }; __reg["src/people/geo/sheets.js"] = $12;
}
// ---- src/people/geo/heads.js
{
const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const curve = $1.curve; const lerp = $1.lerp; const smooth = $1.smooth; const grid = $1.grid; const Surf = $1.Surf; const skull = $3.skull; const lock = $3.lock; const ballN = $3.ballN; const trunk = $6.trunk; const trunkW = $6.trunkW; const FL = $7.FL;
// Things on the head: glasses, moustache and beard, caps, helmets, scarves, the sari drawn over the hair, the porter's ring of cloth.
// Positions are in head heights above the chin (like head.js and hair.js); `at` turns them into metres.





const H1 = { head: 1 }, D = Math.PI / 180;
const at = (b, p) => [p[0] * b.hd, b.chin + p[1] * b.hd, b.headZ + p[2] * b.hd];
// Round wire or rod along points (head units), r radius
function rod(x, pts, r, mat, w = H1, o = {}) { const { b } = x, n = o.sides || (x.lod > 1 ? 6 : 4), s = new Surf(), cl = o.closed, m = pts.length; pts.forEach((p, i) => { const a = pts[cl ? (i + m - 1) % m : Math.max(0, i - 1)], d = pts[cl ? (i + 1) % m : Math.min(m - 1, i + 1)], t = V.norm(V.sub(d, a)); let u = V.norm(V.cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])); const q = V.cross(u, t); for (let k = 0; k < n; k++) { const f = (k / n) * Math.PI * 2, d2 = V.add(V.mul(u, Math.cos(f)), V.mul(q, Math.sin(f))), rr = typeof r === 'function' ? r(i / (m - 1)) : r; s.v(o.raw ? V.mad(p, d2, rr) : at(b, V.mad(p, d2, rr)), d2, [k / n, i * 0.05], typeof w === 'function' ? w(p, i) : w, mat, o.line ?? 0.5); } }); const J = cl ? m : m - 1; for (let i = 0; i < J; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b2 = i * n + ((k + 1) % n), c = ((i + 1) % m) * n + ((k + 1) % n), d = ((i + 1) % m) * n + k; s.I.push(a, b2, c, a, c, d); }
  // face outwards whatever the path does
  let vote = 0; for (let t = 0; t < Math.min(60, s.I.length); t += 3) { const [a, c, d] = [s.I[t], s.I[t + 1], s.I[t + 2]].map((i) => [s.P[i * 3], s.P[i * 3 + 1], s.P[i * 3 + 2]]), nn = V.cross(V.sub(c, a), V.sub(d, a)); vote += V.dot(nn, [s.N[s.I[t] * 3], s.N[s.I[t] * 3 + 1], s.N[s.I[t] * 3 + 2]]); } if (vote < 0) for (let t = 0; t < s.I.length; t += 3) { const q = s.I[t + 1]; s.I[t + 1] = s.I[t + 2]; s.I[t + 2] = q; } x.s.add(s); }

// shape: 'round' | 'square' | 'big'. up: pushed up on the forehead, low: hanging on the chest from a string
function glasses(x, o = {}) {
  if (!x.lod) return; const m = [o.metal ? MAT.METAL : MAT.PLAIN, pal(o.col || 'dark'), 1, 0], sq = o.shape === 'square' ? 0.55 : 1, r = o.shape === 'big' ? 0.092 : o.r ?? 0.082, th = o.th ?? 0.0085, dy = o.up ? 0.255 : 0, dz = o.up ? -0.045 : 0, n = x.lod > 1 ? 20 : 12; const cy = 0.448 + dy, cz = 0.412 + dz; const tilt = o.up ? -0.5 : -0.06;
  for (const s of [1, -1]) { const L = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = (v) => Math.sign(v) * Math.pow(Math.abs(v), sq), px = e(c) * r * 1.02, py = e(q) * r * (sq < 1 ? 0.78 : 0.96); L.push([s * (0.163 + px), cy + py, cz - Math.max(0, px) * 0.55 - Math.abs(px) * 0.08 + py * tilt]); } rod(x, L, th, m, H1, { closed: true }); const g = L.map((p) => p.slice()); { const S = new Surf(), c0 = [s * 0.163, cy, cz + 0.004]; const n0 = [0.12 * s, 0, 1]; S.v(at(x.b, c0), n0, [0, 0], H1, [MAT.GLASS, 0, 1, 0], 0); g.forEach((p) => S.v(at(x.b, p), n0, [0, 0], H1, [MAT.GLASS, 0, 1, 0], 0)); void S; }
    rod(x, [[s * (0.163 + r), cy + 0.02, cz - r * 0.6], [s * 0.3, cy + 0.02, 0.24 + dz], [s * 0.345, cy + 0.012, 0.05 + dz], [s * 0.35, cy - 0.01 - (o.up ? 0.02 : 0), -0.05 + dz], [s * 0.342, cy - 0.06, -0.09 + dz]], th * 0.8, m); }
  rod(x, [[-(0.163 - r), cy + 0.022, cz], [0, cy + 0.036, cz + 0.022], [0.163 - r, cy + 0.022, cz]], th * 0.9, m);
}
// Moustache: style 'thick' | 'thin' | 'white'. Drawn as a few flat locks under the nose
function moustache(x, o = {}) {
  const { b } = x, S = new Surf(), xf = (p) => [at(b, p), H1], w = o.w ?? 0.085, d = o.droop ?? 0.03, z = 0.386; const list = x.lod ? [[0.0, 0], [0.012, 0.35], [-0.01, 0.7]] : [[0, 0]]; for (const s of [1, -1]) for (const [dy, id] of list) { const P = []; for (let i = 0; i < 7; i++) { const t = i / 6; P.push([s * (0.004 + w * 1.25 * t), 0.226 + dy * 0.5 - d * t * t + 0.004, z + 0.012 - 0.075 * t * t + 0.004 * id]); } lock(S, P, { w: (o.h ?? 0.042) * (1 - 0.3 * id), th: 0.016, out: [0, 0, 2], id: id + 0.1, line: 0.5, point: 1.8, soft: 0.5 }, xf, Math.min(1, x.lod)); } if (o.mat) for (let i = 0; i < S.count; i++) { S.M[i * 4] = o.mat[0]; S.M[i * 4 + 1] = o.mat[1]; } x.s.add(S);
}
// Beard: a shell along the jaw with a pointed or round end. len in head heights below the chin
function beard(x, o = {}) {
  const { b } = x, len = o.len ?? 0.2, nu = x.lod > 1 ? 26 : 14, nv = x.lod > 1 ? 9 : 5, m = o.mat || [MAT.HAIR, 0, 1, 90]; const G = grid(nu, nv, (i, j) => { const q = (i / nu) * 2 - 1, t = j / nv, a = q * 100 * D, side = Math.abs(q), topY = lerp(0.150, 0.47, smooth(0.42, 1, side)) + 0.012 * Math.cos(q * 40), bot = lerp(-len, 0.30, Math.pow(side, 1.5)); const y = lerp(topY, bot, t); const jw = lerp(0.29, 0.325, smooth(0.15, 0.45, y)) - 0.10 * smooth(0.18, -0.05, y), R = (o.vol ?? 0.03) * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.55), taper = y < 0.02 ? 1 - 0.75 * smooth(0.02, -len, y) : 1; const px = Math.sin(a) * (jw + R) * taper, pz = y < 0.02 ? lerp(0.315, 0.30, 0) + R : 0; const front = 0.352 + R + (y > 0.03 ? 0.01 : 0) - 0.05 * smooth(0.0, -len, y), z = Math.cos(a) > 0 ? lerp(0.02, front, Math.pow(Math.cos(a), 0.62)) : 0.02 + Math.cos(a) * 0.2; void pz; return { p: at(b, [px, y, z]), u: [q * 0.9, t * 0.5 + 0.3], w: y < 0.05 ? { head: 0.85, chest: 0.15 * smooth(0, -0.2, y), neck: 0.05 } : H1, m: [m[0], m[1], t < 0.1 ? 0.95 : 1, m[3] ?? 90], l: 0.7, n0: [0, 0, 1] }; }, { flip: false }); let vote = 0; for (let i = 0; i < G.count; i++) vote += G.N[i * 3 + 2]; if (vote < 0) { for (let i = 0; i < G.N.length; i++) { G.N[i] *= -1; G.H[i] *= -1; } for (let t = 0; t < G.I.length; t += 3) { const q = G.I[t + 1]; G.I[t + 1] = G.I[t + 2]; G.I[t + 2] = q; } } x.s.add(G);
}
// A shape turned on the skull: rows [elevation, extra radius, shade]; az range all round. Used for caps, helmets and pads
function turned(x, rows, mat, o = {}) { const { b } = x, nu = x.lod > 1 ? 36 : x.lod ? 20 : 12; x.s.add(grid(nu, rows.length - 1, (i, j) => { const az = (i / nu) * 360, r = rows[j], q = typeof r === 'function' ? r(az) : r; const p = skull(az, q[0], q[1]); if (q[3] !== undefined) p[1] = q[3]; if (o.tilt) { const c = Math.cos(o.tilt), s = Math.sin(o.tilt), y = p[1] - 0.6, z = p[2]; p[1] = 0.6 + y * c - z * s; p[2] = y * s + z * c; } return { p: at(b, p), u: [i / nu, j * 0.03], w: H1, m: [mat[0], mat[1], q[2] ?? 1, 0], l: 0.8, n0: [0, 1, 0] }; }, { wrap: true, flip: true })); }
// White or crocheted skull cap
function topi(x, o = {}) { const m = o.mat || [MAT.PLAIN, pal(o.col || 'white')]; const v = o.off ?? 0.065; turned(x, [[90, v + 0.02], [66, v + 0.02], [48, v + 0.014], [38, v + 0.01], [26, v + 0.004], [25, v - 0.02, 0.6]], m, { tilt: -0.10 }); }
// Peaked cap (police) or sports cap
function cap(x, o = {}) { const { b } = x, m = [MAT.PLAIN, pal(o.col || 'white')], v = 0.07; if (o.sport) turned(x, [[90, v + 0.03], [68, v + 0.045], [48, v + 0.03], [30, v + 0.012], [22, v + 0.006], [21, v - 0.02, 0.6]], m); else { turned(x, [[90, v + 0.09], [72, v + 0.10], [58, v + 0.125], [50, v + 0.11], [40, v + 0.03]], m); turned(x, [[42, v + 0.02], [40, v + 0.032], [27, v + 0.026], [25, v + 0.01], [24, v - 0.02, 0.6]], [MAT.PLAIN, pal(o.band || 'black')]); } const nu = x.lod ? 14 : 6; const G = grid(nu, 3, (i, j) => { const q = (i / nu) * 2 - 1, a = q * 58, e = j / 3, p = skull(a, o.sport ? 23 : 27, v + 0.01); const reach = (o.sport ? 0.24 : 0.17) * Math.cos(q * 1.5) * Math.sin(Math.min(1, e * 1.5) * Math.PI / 2); const lay = j === 3 ? -0.014 : 0; return { p: at(b, [p[0] * (1 + reach * 0.35), p[1] - reach * (o.sport ? 0.24 : 0.42) + lay, p[2] + reach * (j === 3 ? 0.9 : 1)]), u: [i / nu, e], w: H1, m: [MAT.PLAIN, pal(o.sport ? o.col || 'blue' : 'black'), j === 3 ? 0.5 : 1, 0], l: 0.8, n0: [0, 1, 0] }; }, { flip: true }); x.s.add(G); }
// Motorcycle helmet, open face
function helmet(x, o = {}) { const m = [MAT.PLAIN, pal(o.col || 'red')], v = 0.12, edge = (az) => { const a = Math.min(az, 360 - az); return lerp(24, -34, smooth(48, 72, a)); }; turned(x, [[90, v], [70, v + 0.012], [50, v + 0.018], (az) => [lerp(50, edge(az), 0.5), v + 0.022], (az) => [edge(az) + 4, v + 0.016], (az) => [edge(az), v + 0.004], (az) => [edge(az) + 2, v - 0.05, 0.4]], m); if (x.lod) for (const s of [1, -1]) rod(x, [[s * 0.37, 0.36, 0.06], [s * 0.3, 0.14, 0.14], [s * 0.12, 0.0, 0.26], [0, -0.03, 0.28]], 0.013, [MAT.PLAIN, pal('dark'), 1, 0]); }
// Ring of rolled cloth that carries a load
function headpad(x, o = {}) { const m = o.mat || [MAT.CLOTHD, FL.WRAP], n = x.lod > 1 ? 24 : 12, P = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.2 + 0.006 * Math.sin(a * 7); P.push([Math.sin(a) * r, 1.065 + 0.01 * Math.sin(a * 5), -0.05 + Math.cos(a) * r]); } rod(x, P, 0.072, [m[0], m[1], 1, 0], H1, { closed: true, sides: x.lod > 1 ? 8 : 5, line: 0.9 }); }
// Gamchha wound round the head: a twisted band, the hair shows on top, a knot and one short end at the back
function turban(x, o = {}) {
  const m = o.mat || [MAT.CLOTHD, 0], { b } = x, nu = x.lod > 1 ? 40 : x.lod ? 22 : 12, R = [[52, 0.05, 0.6], [49, 0.085], [41, 0.112], [32, 0.118], [23, 0.108], [16, 0.082], [13, 0.045, 0.55]]; const tilt = (p) => { const c = Math.cos(-0.24), s = Math.sin(-0.24), y = p[1] - 0.6; return [p[0], 0.6 + y * c - p[2] * s, y * s + p[2] * c]; };
  x.s.add(grid(nu, R.length - 1, (i, j) => { const q = R[j], a = (i / nu) * Math.PI * 2, tw = x.lod > 1 ? 0.010 * Math.sin(a * 9 + j * 1.05) : 0; return { p: at(b, tilt(skull((i / nu) * 360, q[0], q[1] + (j > 0 && j < R.length - 1 ? tw : 0)))), u: [(i / nu) * 0.72 + j * 0.012, j * 0.045], w: H1, m: [m[0], m[1], q[2] ?? 1, 0], l: 0.7, n0: [0, 1, 0] }; }, { wrap: true, flip: true }));
  if (!x.lod) return; const k0 = tilt(skull(158, 28, 0.14)); rod(x, [[k0[0] - 0.03, k0[1] + 0.05, k0[2]], k0, [k0[0] + 0.03, k0[1] - 0.05, k0[2]]], (t) => 0.05 * Math.sin(0.5 + t * 2.1), [m[0], m[1], 0.95, 0]); const S = new Surf(); lockCloth(S, x, [[k0[0], k0[1] - 0.02, k0[2] - 0.03], [k0[0] + 0.02, k0[1] - 0.16, k0[2] - 0.075], [k0[0] + 0.05, k0[1] - 0.33, k0[2] - 0.06]], 0.085, m); x.s.add(S);
}
// flat end of a cloth hanging from the head
function lockCloth(S, x, P, w, m) { const { b } = x; for (const side of [1, -1]) { const base = S.count; P.forEach((p, i) => { for (const q of [-1, 0, 1]) S.v(at(b, [p[0] + q * w * (0.45 + 0.4 * i), p[1] - 0.02 * Math.abs(q), p[2] - 0.004 * side + 0.02 * q * q]), [0, 0, side < 0 ? 1 : -1], [0.1 * q, i * 0.05], { head: 1 - 0.35 * i, hairB: 0.35 * i }, [m[0], m[1], 1, 0], 0.8); }); for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < 2; q++) { const a = base + i * 3 + q; if (side > 0) S.I.push(a, a + 1, a + 4, a, a + 4, a + 3); else S.I.push(a, a + 4, a + 1, a, a + 3, a + 4); } } }
// Knitted monkey cap: covers all but the face
function monkeycap(x, o = {}) { hood(x, { mat: o.mat || [MAT.CLOTHD, FL.SOFT], off: 0.055, short: true, ...o }); }

// Scarf or sari over the head. closed: runs under the chin (hijab); short: ends at the neck; veil: only a slit for the eyes.
// uv from the face edge backwards, so a border lies along the edge.
function hood(x, o = {}) {
  const { b, k } = x, H = b.hd, off = o.off ?? 0.075, m = o.mat || [MAT.CLOTHC, FL.SOFT, 1, 0], N = 20, T = trunk(x.body), closed = o.closed !== false, sari = m[0] === MAT.SARI; const toH = (yy) => (yy - b.chin) / H;
  // rows from low to high: [y, rx, zf, zb]; shoulders first
  const shy = toH(b.shY), rows = []; const sh = (y, rx, zf, zb) => rows.push([toH(y), rx * k / H, (zf * k - b.headZ) / H, (zb * k - b.headZ) / H]); const drop = (o.drop ?? 0.2) * k; if (!o.short) { sh(b.shY - drop, 0.178, 0.122, -0.128); sh(b.shY - drop * 0.5, 0.186, 0.126, -0.128); sh(b.shY - 0.025 * k, 0.182, 0.118, -0.122); sh(b.shY + 0.022 * k, 0.135, 0.098, -0.106); sh(b.shY + 0.05 * k, 0.092, 0.08, -0.098); } else sh(b.shY + 0.06 * k, 0.075, 0.062, -0.088);
  const rx = curve([[-0.06, 0.29], [0.06, 0.31], [0.2, 0.345], [0.45, 0.352], [0.62, 0.345], [0.8, 0.29], [0.92, 0.2], [1.0, 0.07]]), zf = curve([[-0.06, 0.335], [0.02, 0.352], [0.2, 0.36], [0.6, 0.35], [0.8, 0.29], [0.92, 0.18], [1, 0.02]]), zb = curve([[-0.06, -0.31], [0.1, -0.36], [0.3, -0.42], [0.55, -0.445], [0.75, -0.42], [0.88, -0.33], [0.96, -0.2], [1, -0.09]]); const bun = o.bun ? (y) => -o.bun * Math.exp(-(((y - 0.4) / 0.17) ** 2)) : () => 0;
  for (const y of [0.0, 0.14, 0.29, 0.44, 0.58, 0.7, 0.8, 0.885, 0.95]) rows.push([y + off * 0.9 * smooth(0.55, 1, y), rx(y) + off, zf(y) + off * 0.55, zb(y) - off + bun(y)]);
  const base = o.short ? 1 : 5, r0 = base + 0, r1 = base + 6, lo = o.veil ? base + 2 : closed ? r0 : -1, top = o.veil ? base + 4 : r1; const win = 3; const W = (y, p) => { const t = smooth(-0.04, 0.12, y), c = smooth(shy + 0.02, -0.1, y); const s = p[0] > 0 ? 'L' : 'R', a = smooth(0.13 * k, 0.19 * k, Math.abs(p[0])) * (1 - c); return { head: t, neck: (1 - t) * c, chest: (1 - t) * (1 - c) * (1 - 0.55 * a), ['clav' + s]: (1 - t) * (1 - c) * 0.3 * a, ['arm' + s]: (1 - t) * (1 - c) * 0.25 * a }; };
  x.cage((c) => {
    const ids = rows.map((r, j) => Array.from({ length: N }, (_, i) => { const q = i > N / 2 ? i - N : i, a = (q / N) * Math.PI * 2; let s = Math.sin(a), co = Math.cos(a), z = co > 0 ? r[2] * Math.pow(co, 0.8) : -r[3] * -Math.pow(-co, 0.9) * 1, X = r[1] * s, y = r[0]; z = co > 0 ? r[2] * Math.pow(co, 0.8) : r[3] * Math.pow(-co, 0.9);
      // the edge round the face
      if (j >= lo && j <= top && Math.abs(q) <= win && !(j > lo && j < top && Math.abs(q) < win)) { const e = q / win; if (Math.abs(q) === win) { X = Math.sign(q) * (o.veil ? 0.27 : lerp(0.25, 0.318, smooth(0.0, 0.4, y))) ; z = o.veil ? 0.27 : lerp(0.2, 0.115, smooth(0.0, 0.5, y)); } if (j === lo) { y -= 0.035 * (1 - e * e); z = o.veil ? 0.41 - 0.1 * e * e : lerp(0.335, 0.2, e * e); } if (j === top) { y += (o.veil ? -0.01 : 0.035) * (1 - e * e); z += o.veil ? 0.03 : 0.02; } }
      if (!closed && Math.abs(q) < win + 1 && j <= top) { if (Math.abs(q) === win) { X = Math.sign(q) * lerp(0.36, 0.325, smooth(-0.1, 0.4, y)) * (y < -0.1 ? (0.1 * k) / H / 0.36 : 1); z = y < -0.1 ? r[2] * 0.72 : 0.13; } }
      const p = [X * H, b.chin + y * H, b.headZ + z * H]; return !closed && Math.abs(q) < win && j < top ? -1 : c.v(p, W(y, p), { l: 0.85 }); }));
    const uv = (i, j) => { const q = i > N / 2 ? i - N : i; return sari ? [2.2 + j * 0.06, Math.min(1.0, Math.max(0, (Math.abs(q) - win) * 0.055 + (j >= top ? (j - top) * 0.06 : 0)))] : [i / N, b.chin + rows[j][0] * H]; };
    const skip = (i, j) => { const q = i >= N / 2 ? i - N : i, ins = q >= -win && q < win; if (!ins) return false; return closed ? j >= lo && j < top : j < top; };
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < N; i++) { if (skip(i, j)) continue; const i2 = (i + 1) % N; const t = [uv(i, j), uv(i + 1 === N ? i2 : i + 1, j), uv(i + 1 === N ? i2 : i + 1, j + 1), uv(i, j + 1)]; if (!sari && i + 1 === N) { t[1][0] = 1; t[2][0] = 1; } c.quad(ids[j][i], ids[j][i2], ids[j + 1][i2], ids[j + 1][i], t, m); }
    const L = ids[ids.length - 1], mid = c.v([0, b.chin + (1.03 + off) * H, b.headZ - 0.05 * H], H1); for (let i = 0; i < N; i += 2) c.quad(L[i], L[(i + 1) % N], L[(i + 2) % N], mid, null, m);
    // turned-in edge, so that the cloth has a thickness
    const loop = []; const idx = (q) => (q + N) % N; if (closed) { for (let q = -win; q <= win; q++) loop.push(ids[lo][idx(q)]); for (let j = lo + 1; j <= top; j++) loop.push(ids[j][idx(win)]); for (let q = win - 1; q >= -win; q--) loop.push(ids[top][idx(q)]); for (let j = top - 1; j > lo; j--) loop.push(ids[j][idx(-win)]); } else { for (let j = 0; j <= top; j++) loop.push(ids[j][idx(win)]); for (let q = win - 1; q >= -win; q--) loop.push(ids[top][idx(q)]); for (let j = top - 1; j >= 0; j--) loop.push(ids[j][idx(-win)]); }
    const inn = loop.map((i) => { const p = c.pos(i), cx = [0, b.chin + 0.42 * H, b.headZ + 0.05 * H], d = V.norm(V.sub(cx, p)); const q = V.mad(p, d, 0.055 * H); return c.v([q[0], q[1], q[2] - 0.03 * H], W((q[1] - b.chin) / H, q), { ao: 0.4, l: 0.5 }); }); for (let i = 0; i < loop.length - (closed ? 0 : 1); i++) { const j = (i + 1) % loop.length; c.quad(loop[j], loop[i], inn[i], inn[j], null, m); }
  }, x.lod); void T; void trunkW; void ballN;
}
// Flowers: a garland as a row of small balls along a path (metres); used round necks, buns, wrists and in hands
function beads(x, pts, r, mats, w, o = {}) { const S = new Surf(), nu = x.lod > 1 ? 7 : 5, nv = x.lod > 1 ? 5 : 3; pts.forEach((p, i) => { const m = mats[i % mats.length], q = o.jit ? r * (0.9 + 0.2 * Math.abs(Math.sin(i * 7.3))) : r; S.add(grid(nu, nv, (a, j) => { const f = (a / nu) * Math.PI * 2, t = (j / nv) * Math.PI, n = [Math.sin(t) * Math.sin(f), Math.cos(t), Math.sin(t) * Math.cos(f)]; return { p: V.mad(p, n, q), n, u: [0, 0], w: typeof w === 'function' ? w(p, i) : w, m: [m[0], m[1], j === nv ? 0.6 : 1, 0], l: 0.5, n0: n }; }, { wrap: true, flip: true })); }); x.s.add(S); }

$13 = { rod: rod, glasses: glasses, moustache: moustache, beard: beard, topi: topi, cap: cap, helmet: helmet, headpad: headpad, turban: turban, monkeycap: monkeycap, hood: hood, beads: beads }; __reg["src/people/geo/heads.js"] = $13;
}
// ---- src/people/geo/wardrobe.js
{
const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const lerp = $1.lerp; const smooth = $1.smooth; const arm = $6.arm; const trunk = $6.trunk; const trunkW = $6.trunkW; const armFrame = $6.armFrame; const armRing = $6.armRing; const armW = $6.armW; const armRadius = $6.armRadius; const top = $8.top; const trousers = $8.trousers; const collar = $8.collar; const neckBand = $8.neckBand; const legCloth = $11.legCloth; const tube = $11.tube; const sariSkirt = $11.sariSkirt; const lungi = $11.lungi; const skirt = $11.skirt; const dhuti = $11.dhuti; const pallu = $12.pallu; const around = $12.around; const tucked = $12.tucked; const scarf = $12.scarf; const chain = $9.chain; const sheet = $9.sheet; const ribbon = $9.ribbon; const belt = $9.belt; const cut = $9.cut; const hull = $9.hull; const hood = $13.hood; const FL = $7.FL;
// Garments made from the cutters in clothes.js, wraps.js and sheets.js. Each takes (x, o); see parts.js.
// Order matters: put on what lies underneath first, since belts, straps and saris lie on whatever is already there.









const M = { a: MAT.CLOTHA, b: MAT.CLOTHB, c: MAT.CLOTHC, d: MAT.CLOTHD, own: MAT.PLAIN, sari: MAT.SARI }; const mat = (s, f = 0, d = 'a') => (typeof s === 'number' ? [MAT.PLAIN, s, 1, 0] : [M[s || d], f, 1, 0]);
const both = (f) => { f(1); f(-1); };
// weights for a long hem: trunk above the hips, both legs below
const longW = (x, share) => { const W = trunkW(x.b), L = legCloth(x.b, share, x.b.hipY + 0.02); return (p) => (p[1] > x.b.hipY ? W(p[1]) : L(p)); };
// Strip of cloth down the front with its buttons, from the neck to y0
function placket(x, y0, o = {}) {
  const { b, k } = x; if (x.lod < 1) return; const W = trunkW(b), w = (o.w ?? 0.013) * k, cx = (o.cx ?? 0.002) * k, yT = b.shY + (o.top ?? 0.012) * k, zT = o.zT ?? 0.06 * k, n = 9; const G = [-1, 1].map((s) => chain(x, [cx + s * w, y0], [cx + s * w, yT, zT], 1, 0.0022 * k, n)); x.cage((c) => { sheet(c, G, { mat: o.mat, th: 0.002 * k, single: true, uv: (i, j) => [i * 0.03, 0.9 + j * 0.01], w: (p) => (o.legs && p[1] < b.hipY ? o.legs(p) : W(p[1])), line: () => 0.35 }); }, 1);
  if (x.lod < 2) return; const L = chain(x, [cx, y0], [cx, yT, zT], 1, 0.0035 * k, 40), step = 0.078 * k; let d = 0.02 * k; x.cage((c) => { for (let i = L.length - 2, a = 0; i > 1; i--) { a += V.len(V.sub(L[i], L[i + 1])); if (a < d) continue; d += step; const p = L[i], r = 0.0052 * k, q = V.norm(V.sub(L[i + 1], L[i - 1])), nn = V.norm(V.cross([1, 0, 0], q)); const R = c.ring([0, 1, 2, 3, 4, 5].map((j) => { const t = (j / 6) * Math.PI * 2; return V.add(V.mad(p, [1, 0, 0], Math.cos(t) * r), V.mul(q, Math.sin(t) * r)); }), W(p[1]), { l: 0.35 }); const R2 = c.ring(R.map((g) => V.mad(c.pos(g), nn, 0.0022 * k)), W(p[1]), { l: 0.35 }); c.bridge(R, R2, 0, 1, { mat: o.button || [MAT.PLAIN, pal('cream'), 1, 0] }); c.cap(R2, { mat: o.button || [MAT.PLAIN, pal('cream'), 1, 0] }); } }, 0);
}
const sleeves = (x, o) => { const k = x.k; if (o.sleeve !== undefined) return o.sleeve; const L = o.len || 'half', loose = o.loose ?? 0; return { half: { len: 0.235 * k, r0: 0.074 + loose, r1: 0.071 + loose }, short: { len: 0.17 * k, r0: 0.068 + loose, r1: 0.064 + loose }, full: { len: 0.505 * k, r0: 0.072 + loose, r1: 0.044 + loose * 0.8, pow: 1.1 }, three: { len: 0.375 * k, r0: 0.066 + loose, r1: 0.052 + loose }, roll: { len: 0.31 * k, r0: 0.074 + loose, r1: 0.062 + loose, roll: 0.045 }, none: null }[L]; };

const WARD = {
  // the bare trunk (under vests, blouses, shawls)
  skin(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: b.hipY + (o.hem ?? 0.018) * k, ease: 0.001, drape: 0, neck: { wide: -0.012 }, sleeve: { len: 0.13 * k, r0: 0.02, r1: 0.02, pow: 1, open: true, min: 0 }, mat: [MAT.SKIN, 0, 1, 0], matS: [MAT.SKIN, 0, 1, 0] }); both((s) => arm(c, b, s, 0.13 * k, { ...o, ...(o.clay ? { mat2: mat(pal(o.clay)) } : {}), lod: x.lod, prev: R.arms[s > 0 ? 0 : 1] })); }); },
  // shirt: len half | full | roll, tuck. slot of the cloth
  shirt(x, o) {
    const { b, k } = x, tuck = o.tuck, S = sleeves(x, o), full = S && S.len > 0.4 * k, m = mat(o.slot, FL.SHIRT), hem = tuck ? b.hipY + 0.05 * k : (o.hem ?? 0.8) * k; let R; x.cage((c) => { R = top(c, x.body, { hem, tuck, ease: o.ease ?? (tuck ? 0.02 : 0.024), drape: tuck ? 0.55 : 0.88, flare: tuck ? 0 : 0.04, tail: tuck ? null : (a) => (0.03 * Math.sin(a) ** 2 - 0.012) * k, neck: o.neck, sleeve: S, mat: m, matS: mat(o.slot, full ? FL.SLEEVEL : FL.SLEEVE) }); collar(c, x.body, R, { lay: o.lay ?? (o.tie ? 0 : 0.35), mat: mat(o.slot, 0) }); }, x.lod, null, tuck ? { gap: 0.002 } : { low: 0.2, span: 30, gap: 0.005 }); x.info.hang = R.hang; if (!o.plain) placket(x, hem + 0.012 * k, { mat: mat(o.slot, 0), top: o.tie ? 0.018 : 0.004, zT: 0.066 * k }); if (o.pocket !== false && x.lod > 1) pocket(x, o); if (o.lapels) epaulettes(x, o);
  },
  // long shirt of cotton: panjabi for men, kurta or kurti for women
  kurta(x, o) {
    const { b, k } = x, w = b.base === 'woman' || x.body === 'woman', S = sleeves(x, { len: w ? 'three' : 'full', loose: w ? 0 : 0.012, ...o }), hem = (o.hem ?? (w ? 0.52 : 0.565)) * k, m = mat(o.slot, FL.KURTA), LW = longW(x, o.free ?? 0.14); let R; x.cage((c) => { R = top(c, x.body, { hem, ease: o.ease ?? (w ? 0.016 : 0.028), drape: o.drape ?? (w ? 0.6 : 0.95), flare: o.flare ?? (w ? 0.16 : 0.10), slit: (o.slit ?? 0.80) * k, neck: o.neck || (w ? { wide: 0.014, drop: 0.045 } : { drop: 0.004 }), sleeve: S, mat: m, matS: mat(o.slot, S && S.len > 0.4 * k ? FL.SLEEVEL : FL.SLEEVE), legs: LW }); neckBand(c, x.body, R, { mat: mat(o.trim || o.slot, 0), h: w ? 0.007 : 0.026 }); }, x.lod, null, { low: 0.42, span: 40, gap: 0.006 }); x.info.hang = R.hang; if (!w || o.placket) placket(x, b.shY - 0.24 * k, { mat: mat(o.trim || o.slot, 0), top: w ? -0.04 : 0.012, zT: (w ? 0.085 : 0.062) * k, w: 0.011 }); else if (o.yoke !== false && x.lod > 1) placket(x, b.shY - 0.2 * k, { mat: mat(o.trim || o.slot, 0), top: -0.045, zT: 0.088 * k, w: 0.009, button: mat(o.trim || o.slot, 0) });
  },
  // cotton vest without sleeves; sweater: the same cut, thick and worn over a shirt
  vest(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: o.hem ? o.hem * k : x.b.hipY - 0.01 * k, tuck: !o.hem, ease: o.ease ?? 0.007, drape: o.drape ?? 0.4, vest: 1, neck: {}, sleeve: null, mat: mat(o.slot, FL.TEE) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.004 }); }, x.lod, null, { gap: 0.0045 }); },
  sweater(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.86) * k, ease: 0.036, drape: 0.8, vest: -1, neck: {}, sleeve: null, mat: mat(o.slot, FL.TEE) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.01 }); }, x.lod, null, { gap: 0.006 }); },
  cardigan(x, o) { const { k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.80) * k, ease: 0.032, drape: 0.9, flare: 0.04, open: { top: 0.42, hem: 0.5 }, neck: { drop: 0.03, wide: 0.01 }, sleeve: { len: 0.49 * k, r0: 0.074, r1: 0.05 }, mat: mat(o.slot, FL.SHIRT), matS: mat(o.slot, FL.SLEEVEL) }); neckBand(c, x.body, R, { mat: mat(o.slot, 0), h: 0.008, open: true }); }, x.lod, null, { gap: 0.006 }); },
  // tight short blouse under a sari
  blouse(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: b.shY - (o.long ?? 0.305) * k, ease: 0.005, drape: 0.0, neck: { drop: 0.05, wide: 0.02, back: 0.045 }, sleeve: { len: (o.sleeve ?? 0.175) * k, r0: 0.05, r1: 0.043, min: 0.0055 }, mat: mat(o.slot || 'c', 0), matS: mat(o.slot || 'c', FL.SLEEVE) }); neckBand(c, x.body, R, { mat: mat(o.slot || 'c', 0), h: 0.004 }); }, Math.min(x.lod, 1)); },
  frock(x, o) { const { b, k } = x; x.cage((c) => { const R = top(c, x.body, { hem: (o.hem ?? 0.44) * k, ease: 0.014, drape: 0.5, flare: o.flare ?? 0.55, sleeve: sleeves(x, { len: 'short', ...o }), neck: { drop: 0.02, wide: 0.006 }, mat: mat(o.slot, FL.SKIRT), matS: mat(o.slot, FL.SLEEVE), legs: longW(x, 0.6) }); neckBand(c, x.body, R, { mat: mat(o.trim || o.slot, 0), h: 0.008 }); }); void b; },
  // ----- legs
  trousers(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: 0.045 * k, ease: 0.014, thigh: 0.094, knee: 0.076, foot: 0.072, break: 0.6, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP), ...num(o, k) })); },
  shorts(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: (o.hem ?? 0.5) * k, ease: 0.016, thigh: 0.102, knee: 0.095, foot: 0.092, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP) })); },
  salwar(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: 0.055 * k, ease: 0.016, thigh: 0.108, knee: 0.092, foot: 0.066, break: 0.5, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP), ...num(o, k) })); },
  leggings(x, o) { const { k } = x; x.cage((c) => trousers(c, x.body, { hem: (o.hem ?? 0.085) * k, ease: 0.006, thigh: 0.078, knee: 0.056, foot: 0.041, mat: mat(o.slot || 'b', FL.LEG), matH: mat(o.slot || 'b', FL.HIP) })); },
  // ----- wraps
  sari(x, o) {
    const d = o.drape || 'nivi', P = { nivi: {}, pinned: { sh: [0.132, 0.07], end: [0.16, 0.03, 0.60], fold: 0.008 }, bengali: { end: [0.18, 0.0, 0.82] }, work: {} }[d]; sariSkirt(x, d === 'bengali' ? { pleats: false, ...o } : d === 'work' ? { hem: 0.14, hemW: 0.165, hemF: 0.125, hemB: 0.125, ...o } : o); if (d === 'work') tucked(x, o.pallu); else pallu(x, { ...P, ...o.pallu }); if (d === 'bengali') around(x, o);
    if (o.head) hood(x, { closed: false, mat: [MAT.SARI, FL.SOFT, 1, 0], off: o.bun ? 0.085 : 0.075, bun: o.bun ?? 0.05, ...(typeof o.head === 'object' ? o.head : {}) });
  },
  lungi(x, o) { lungi(x, o); }, skirt(x, o) { skirt(x, o); }, dhuti(x, o) { dhuti(x, o); },
  // dupatta, gamchha, shawl, namabali: cloth over one shoulder or both
  scarf(x, o) { scarf(x, { ...o, mat: mat(o.slot || 'd', FL.WRAP) }); },
  hijab(x, o) { hood(x, { mat: mat(o.slot || 'c', FL.SOFT), closed: true, ...o }); },
  robe(x, o) { const { k } = x; x.cage((c) => { top(c, x.body, { hem: (o.hem ?? 0.05) * k, ease: 0.04, drape: 1, flare: o.flare ?? 0.32, sleeve: { len: 0.5 * k, r0: 0.085, r1: 0.082, pow: 1 }, mat: mat(o.slot, FL.KURTA), matS: mat(o.slot, FL.SLEEVEL), legs: longW(x, 0.35) }); }); },
  // monk or priest: cloth thrown over the left shoulder, the right one bare
  chadar(x, o) { const { b } = x, h = b.hipY / x.k; pallu(x, { sh: [0.17, 0.045], end: [0.19, -0.06, h - 0.14], ...o }); },
};
const num = (o, k) => { const q = {}; for (const n of ['hem', 'waist']) if (o[n] !== undefined) q[n] = o[n] * k; for (const n of ['ease', 'thigh', 'knee', 'foot', 'break', 'cuff']) if (o[n] !== undefined) q[n] = n === 'cuff' ? o[n] : o[n]; return q; };
// breast pocket on their left side; a pen for clerks
function pocket(x, o) { const { b, k } = x, W = trunkW(b), y1 = b.shY - 0.115 * k, y0 = y1 - 0.095 * k; const G = [0.042, 0.108].map((sx) => { const L = chain(x, [sx * k, y0 - 0.05 * k], [sx * k, b.shY + 0.0 * k, 0.05 * k], 1, 0.003 * k, 30); return [0, 0.5, 1].map((t) => { const y = lerp(y0, y1, t) - (t === 0 ? 0 : 0); let p = L[0]; for (const q of L) if (Math.abs(q[1] - y) < Math.abs(p[1] - y)) p = q; return [p[0], y, p[2]]; }); }); G.splice(1, 0, G[0].map((p, i) => [(p[0] + G[1][i][0]) / 2, p[1] - (i === 0 ? 0.008 * k : 0), (p[2] + G[1][i][2]) / 2 + 0.002 * k])); x.cage((c) => sheet(c, G, { mat: mat(o.slot, 0), th: 0.0015 * k, single: true, uv: (i, j) => [0.12 + i * 0.03, 0.8 + j * 0.045], w: (p) => W(p[1]), line: () => 0.45 }), 1); if (o.pen) { const p = V.mix(G[1][2], G[2][2], 0.55); x.cage((c) => { const R = (y, r) => c.ring([0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2; return [p[0] + Math.sin(a) * r, y, p[2] + 0.002 * k + Math.cos(a) * r]; }), W(y1), { l: 0.4 }); const A = [R(y1 - 0.03 * k, 0.003), R(y1 + 0.028 * k, 0.0035)]; c.bridge(A[0], A[1], 0, 1, { mat: [MAT.PLAIN, pal(o.pen === true ? 'blue' : o.pen), 1, 0] }); c.cap(A[1], { mat: [MAT.PLAIN, pal(o.pen === true ? 'blue' : o.pen), 1, 0] }); }, 0); } }
function epaulettes(x, o) { const { b, k } = x; if (!x.lod) return; both((s) => { const G = [-0.045, -0.005].map((z) => [0.075, 0.105, 0.135].map((q) => { let m = b.shY; for (const [a, y] of cut(x.s, [0, 0, z * k], [0, 0, 1], [1, 0, 0], [0, 1, 0])) if (Math.abs(a - s * q * k) < 0.008) m = Math.max(m, y); return [s * q * k, m + 0.004 * k, z * k]; })); x.cage((c) => sheet(c, G, { mat: mat(o.slot, 0), th: 0.003 * k, single: true, out: () => [0, 1, 0], uv: () => [0.1, 0.1], w: () => ({ chest: 0.5, [s > 0 ? 'clavL' : 'clavR']: 0.5 }) }), 1); }); }
void tube; void ribbon; void belt; void hull; void arm; void armFrame; void armRing; void armW; void armRadius; void smooth; void trunk;

$14 = { mat: mat, WARD: WARD }; __reg["src/people/geo/wardrobe.js"] = $14;
}
// ---- src/people/geo/bits.js
{
const Cage = $1.Cage; const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const lerp = $1.lerp; const smooth = $1.smooth; const mixW = $1.mixW; const rng = $1.rng; const trunkW = $6.trunkW; const armFrame = $6.armFrame; const armRing = $6.armRing; const armW = $6.armW; const armRadius = $6.armRadius; const chain = $9.chain; const ribbon = $9.ribbon; const strap = $9.strap; const belt = $9.belt; const hipSide = $9.hipSide; const shoulderTop = $9.shoulderTop; const cut = $9.cut; const hull = $9.hull; const even = $9.even; const sheet = $9.sheet; const rod = $13.rod; const beads = $13.beads; const FL = $7.FL;
// Small things worn on the body: belts, ties, lanyards, bags, bangles, keys at the end of a sari, a pencil behind the ear, and so on.
// Lengths are metres of the 1.73 m man times k; head things use head heights above the chin (see heads.js).






const P = (c, sh = 1) => [MAT.PLAIN, typeof c === 'number' ? c : pal(c), sh, 0], Me = (c) => [MAT.METAL, pal(c), 1, 0], Le = (c) => [MAT.LEATHER, pal(c), 1, 0]; const M = { a: MAT.CLOTHA, b: MAT.CLOTHB, c: MAT.CLOTHC, d: MAT.CLOTHD };
// Box with rounded edges: centre, half sizes, axes ex ey ez (optional), weights
function box(c, o, h, w, mat, ax, r = 0.18) {
  const X = ax || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], at = (x, y, z) => V.add(o, V.add(V.mul(X[0], x * h[0]), V.add(V.mul(X[1], y * h[1]), V.mul(X[2], z * h[2])))); const ring = (y, s) => c.ring([[1, 1 - r], [1 - r, 1], [-(1 - r), 1], [-1, 1 - r], [-1, -(1 - r)], [-(1 - r), -1], [1 - r, -1], [1, -(1 - r)]].reverse().map(([x, z]) => at(x * s, y, z * s)), w, { l: 0.8 }); const R = [ring(-1, 1 - r), ring(-(1 - r), 1), ring(0, 1), ring(1 - r, 1), ring(1, 1 - r)];
  for (let i = 0; i < 4; i++) c.bridge(R[i + 1], R[i], (i + 1) / 4, i / 4, { mat }); c.cap(R[0], { mat }); c.cap(R[4], { flip: true, mat }); return R;
}
const G2 = (x, sx, y0, y1, z1, off, n = 10) => chain(x, [sx, y0], [sx, y1, z1], 1, off, n);
// a point on the front of the clothes
const spot = (x, sx, y, off = 0.004) => { let z = 0; for (const [a, q] of cut(x.s, [0, y, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1])) if (Math.abs(a - sx) < 0.012 * x.k && q > z) z = q; return [sx, y, (z || 0.1 * x.k) + off * x.k]; };

const BITS = {
  // leather belt with a buckle at height y (above the hips)
  belt(x, o) { const { b, k } = x, y = b.hipY + (o.y ?? 0.062) * k, p = belt(x, y, { width: o.width ?? 0.032, mat: Le(o.col || 'brown') }); if (p && x.lod > 1) x.cage((c) => { const q = spot(x, 0, y, 0.004); box(c, q, [0.019 * k, 0.015 * k, 0.0025 * k], trunkW(b)(y), Me(o.buckle || 'steel')); }, 0); },
  // school or office tie; long: down to the belt
  tie(x, o) {
    const { b, k } = x, W = trunkW(b), mat = [M[o.slot || 'd'], 0, 1, 0], y0 = b.hipY + (o.y ?? 0.10) * k, L = G2(x, 0.002, y0, b.shY + 0.006 * k, 0.074 * k, 0.005 * k, 14).reverse(); x.cage((c) => { ribbon(c, L, { width: 0.062 * k, thick: 0.004 * k, mat, out: () => [0, 0, 1], taper: (t) => (t < 0.05 ? 0.5 : lerp(0.52, 1.0, smooth(0.05, 0.86, t)) * (t > 0.93 ? lerp(1, 0.15, (t - 0.93) / 0.07) : 1)), w: (p) => W(p[1]), line: 0.7 }); const p = L[0]; box(c, [p[0], p[1] - 0.004 * k, p[2] + 0.006 * k], [0.017 * k, 0.015 * k, 0.007 * k], { chest: 0.7, neck: 0.3 }, mat, null, 0.3); }, 1);
  },
  // Bubai: the tie round the waist, its end hanging at the side
  tiebelt(x, o) { const { b, k } = x, y = b.hipY + 0.062 * k, mat = [M[o.slot || 'd'], 0, 1, 0]; belt(x, y, { width: 0.026, mat }); const s = 0.05 * k, q = spot(x, s, y, 0.008); x.cage((c) => { box(c, q, [0.014 * k, 0.014 * k, 0.008 * k], trunkW(b)(y), mat, null, 0.3); ribbon(c, [0, 1, 2, 3, 4, 5].map((i) => [q[0] + i * 0.004 * k, q[1] - i * 0.042 * k, q[2] + (0.004 + 0.003 * Math.sin(i)) * k]), { width: 0.05 * k, thick: 0.003 * k, mat, out: () => [0, 0, 1], taper: (t) => lerp(0.5, 1, t) * (t > 0.9 ? 0.4 : 1), w: (p) => ({ hips: 0.5, thighL: 0.5 * smooth(0, 0.1, y - p[1]), skF: 0.3 }) }); }, 1); },
  // cord round the neck with something on it: card (office), whistle, magnifier, keys, tape, glasses
  cord(x, o) {
    const { b, k } = x, W = trunkW(b), y1 = b.shY - (o.len ?? 0.24) * k, mat = P(o.col || 'blue'), n = 10, side = (s) => { const sx = s * 0.062 * k, Q = [sx, shoulderTop(x, sx) + 0.004 * k, -0.012 * k]; return chain(x, [s * 0.006 * k, y1], Q, 1, 0.004 * k, n); }; const A = side(1), B = side(-1), back = [0.7, 0.35, 0, -0.35, -0.7].map((q) => [q * 0.07 * k, b.shY + (0.055 - 0.02 * q * q) * k, (-0.112 + 0.05 * q * q) * k]); const path = [...A, ...back, ...B.slice().reverse()]; x.cage((c) => ribbon(c, path, { width: (o.width ?? 0.011) * k, thick: 0.002 * k, mat, line: 0.3, out: (p) => [p[0] * 0.3, p[1] > b.shY ? 0.6 : 0, p[2]], w: (p) => mixW(W(p[1]), { chest: 0.8, neck: 0.2 }, smooth(b.shY - 0.05 * k, b.shY + 0.03 * k, p[1])) }), Math.min(1, x.lod)); const e = spot(x, 0, y1, 0.007), w = W(y1);
    if (o.end === 'card' || !o.end) x.cage((c) => { box(c, [0, e[1] - 0.045 * k, e[2] + 0.002 * k], [0.029 * k, 0.043 * k, 0.002 * k], w, P('paper'), null, 0.1); box(c, [0, e[1] - 0.034 * k, e[2] + 0.005 * k], [0.012 * k, 0.014 * k, 0.0008 * k], w, P(o.col || 'blue'), null, 0.1); }, 0);
    else if (o.end === 'magnifier') { const m = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; m.push([Math.sin(a) * 0.026 * k, e[1] - 0.05 * k + Math.cos(a) * 0.026 * k, e[2] + 0.004 * k]); } rod(x, m, 0.0035 * k, Me('gold'), w, { closed: true, raw: true }); rod(x, [[0, e[1] - 0.076 * k, e[2] + 0.004 * k], [0, e[1] - 0.115 * k, e[2] + 0.004 * k]], 0.0045 * k, P('black'), w, { raw: true }); }
    else if (o.end === 'whistle') x.cage((c) => box(c, [0, e[1] - 0.014 * k, e[2] + 0.006 * k], [0.018 * k, 0.010 * k, 0.008 * k], w, Me('steel'), null, 0.35), 0);
  },
  tape(x) { const { b, k } = x, W = trunkW(b), one = (s, y) => { const sx = s * 0.066 * k; return chain(x, [s * 0.075 * k, y], [sx, shoulderTop(x, sx) + 0.004 * k, -0.012 * k], 1, 0.004 * k, 9, { hang: 0.5 }); }; const back = [0.7, 0, -0.7].map((q) => [q * 0.07 * k, b.shY + (0.055 - 0.02 * q * q) * k, (-0.112 + 0.05 * q * q) * k]); x.cage((c) => ribbon(c, [...one(1, b.shY - 0.36 * k), ...back, ...one(-1, b.shY - 0.29 * k).reverse()], { width: 0.017 * k, thick: 0.0015 * k, mat: P('yellow'), line: 0.4, out: (p) => [p[0] * 0.3, p[1] > b.shY ? 0.6 : 0, p[2]], w: (p) => W(p[1]) }), Math.min(1, x.lod)); },
  // headset round the neck
  headset(x, o) { const { b, k } = x, W = { neck: 0.45, chest: 0.55 }, y = b.shY + 0.066 * k, m = P(o.col || 'dark'), L = []; for (let i = 0; i <= 14; i++) { const a = ((i / 14) * 260 - 130 + 180) * (Math.PI / 180); L.push([Math.sin(a) * 0.078 * k, y + 0.012 * k * Math.cos(a) - 0.012 * k, -0.018 * k + Math.cos(a) * 0.082 * k]); } rod(x, L, 0.0055 * k, m, W, { raw: true }); for (const e of [L[0], L[14]]) x.cage((c) => box(c, [e[0] * 1.05, e[1] - 0.012 * k, e[2] + 0.004 * k], [0.013 * k, 0.026 * k, 0.026 * k], W, m, null, 0.35), 1); rod(x, [[L[14][0], L[14][1], L[14][2]], [L[14][0] * 0.4, L[14][1] - 0.03 * k, L[14][2] + 0.045 * k]], 0.0028 * k, m, W, { raw: true }); },
  // shoulder bag hanging from the same shoulder; big: a tote. s: side
  handbag(x, o) { const { b, k } = x, s = o.side || -1, y = (o.y ?? 0.86) * k, hx = s * (hipSide(x.s, y, s, 0.17 * k) + 0.03 * k), W = { bag: 1 }, mat = o.slot ? [M[o.slot], FL.SOFT, 1, 0] : Le(o.col || 'brown'), h = o.big ? [0.032, 0.15, 0.16] : [0.032, 0.095, 0.125], sx = s * 0.125 * k, top = shoulderTop(x, sx) + 0.006 * k; x.cage((c) => { box(c, [hx, y - h[1] * k, 0], [h[0] * k, h[1] * k, h[2] * k], W, mat, null, 0.35); if (!o.big) box(c, [hx + s * 0.022 * k, y - 0.055 * k, 0], [0.016 * k, 0.05 * k, 0.118 * k], W, mat, null, 0.3); }, Math.min(1, x.lod)); const L = []; for (let i = 0; i <= 12; i++) { const q = i / 12, a = q * Math.PI; L.push([lerp(hx, sx, Math.sin(a) ** 0.55), lerp(y - 0.01 * k, top, Math.sin(a) ** 0.7), Math.cos(a) * 0.105 * k * (1 - 0.35 * Math.sin(a))]); } x.cage((c) => ribbon(c, L, { width: 0.016 * k, thick: 0.004 * k, mat, out: (p) => [s, 0.2, 0], w: (p) => mixW({ bag: 1 }, { chest: 0.4, [s > 0 ? 'clavL' : 'clavR']: 0.6 }, smooth(y + 0.05 * k, top - 0.08 * k, p[1])), line: 0.6 }), Math.min(1, x.lod)); },
  // leather cash bag of a conductor, or a messenger bag: strap across the chest
  satchel(x, o) { const { k } = x, s = o.side || 1, hy = (o.y ?? 0.90) * k, hx = s * (hipSide(x.s, hy, s, 0.17 * k) + 0.02 * k), mat = Le(o.col || 'brown'); strap(x, s, { hx, hy, mat, width: 0.026, thick: 0.004, ends: [[0.07 * k, 0], [-0.07 * k, 0]] }); x.cage((c) => { const h = o.h || [0.034, 0.075, 0.105]; box(c, [hx + s * 0.012 * k, hy - 0.07 * k, 0], h.map((q) => q * k), { bag: 1 }, mat, null, 0.22); box(c, [hx + s * 0.034 * k, hy - 0.045 * k, 0], [0.018 * k, 0.05 * k, 0.108 * k], { bag: 1 }, mat, null, 0.22); box(c, [hx + s * 0.053 * k, hy - 0.09 * k, 0], [0.004 * k, 0.010 * k, 0.012 * k], { bag: 1 }, Me('gold')); }, Math.min(1, x.lod)); },
  // school bag or rucksack; big: the box of a delivery rider
  backpack(x, o) {
    const { b, k } = x, W = { chest: 0.75, spine: 0.25 }, big = o.big, mat = o.slot ? [M[o.slot], FL.SOFT, 1, 0] : P(o.col || 'blue'), y1 = b.shY - 0.01 * k; let zb = 0; for (const [, z] of cut(x.s, [0, b.shY - 0.2 * k, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1])) zb = Math.min(zb, z); const h = big ? [0.19, 0.20, 0.15] : [0.125, 0.18, 0.062], cz = zb - h[2] * k - 0.004 * k, cy = y1 - h[1] * k; x.cage((c) => { box(c, [0, cy, cz], h.map((q) => q * k), W, mat, null, big ? 0.08 : 0.3); if (!big) box(c, [0, cy - 0.055 * k, cz - 0.07 * k], [0.095 * k, 0.09 * k, 0.026 * k], W, mat, null, 0.35); else box(c, [0, cy + 0.02 * k, cz - 0.151 * k], [0.10 * k, 0.05 * k, 0.003 * k], W, P('white'), null, 0.1); }, big ? 0 : Math.min(1, x.lod));
    for (const s of [1, -1]) { const sx = s * 0.092 * k, Q = [sx, shoulderTop(x, sx) + 0.004 * k, -0.02 * k], f = chain(x, [s * 0.125 * k, b.shY - 0.30 * k], Q, 1, 0.004 * k, 10); const L = [[s * 0.128 * k, b.shY - 0.33 * k, 0.0], ...f, [s * 0.085 * k, b.shY + 0.0 * k, zb * 0.95]]; x.cage((c) => ribbon(c, L, { width: 0.034 * k, thick: 0.006 * k, mat, out: (p) => [p[0] * 0.4, p[1] > b.shY - 0.02 * k ? 0.8 : 0, p[2] + 0.02], w: (p) => mixW(trunkW(b)(p[1]), { chest: 0.7, [s > 0 ? 'clavL' : 'clavR']: 0.3 }, smooth(b.shY - 0.08 * k, b.shY, p[1])) }), Math.min(1, x.lod)); }
  },
  // steel or shell bangles; list of colours per wrist
  bangles(x, o) { if (!x.lod) return; const { b } = x, list = o.list || ['shell', 'crimson'], L = b.ua + b.fa; for (const s of o.sides || [1, -1]) { const A = armFrame(b, s), W = armW(b, s); list.forEach((col, i) => { const a = L - (0.03 + i * 0.011) * b.hand, r = armRadius(b, a), m = col === 'steel' || col === 'gold' ? Me(col) : P(col); x.cage((c) => { const t = 0.003 * b.hand, R = (d, e) => c.ring(armRing(A, a + d, r * 0.84 + e, r * 1.12 + e), W(a), { l: 0.35 }); const q = [R(-t, 0.0005), R(-t * 0.6, 0.0036), R(t * 0.6, 0.0036), R(t, 0.0005)]; for (let j = 0; j < 3; j++) c.bridge(q[j], q[j + 1], 0, 1, { mat: m }); }, 0); }); } },
  // keys knotted into the end of a sari hanging behind the left shoulder, or at the waist
  keys(x, o) { const { b, k } = x, e = o.at || [0.12, b.shY / k - 0.52, -0.155], c0 = e.map((q) => q * k), W = { pal2: 0.4, pal3: 0.6 }; rod(x, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [c0[0] + Math.sin(a) * 0.018 * k, c0[1] + Math.cos(a) * 0.018 * k, c0[2]]; }), 0.002 * k, Me('steel'), W, { closed: true, raw: true }); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.3; x.cage((c) => box(c, [c0[0] + Math.sin(a) * 0.045 * k, c0[1] - Math.cos(a) * 0.045 * k, c0[2] - 0.002 * i * k], [0.0045 * k, 0.026 * k, 0.0016 * k], W, Me(i % 2 ? 'steel' : 'gold'), [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1]], 0.2), 0); } },
  pencil(x, o) { const s = o.side || -1; rod(x, [[s * 0.352, 0.56, 0.20], [s * 0.372, 0.60, -0.20]], 0.011, P(o.col || 'red')); rod(x, [[s * 0.352, 0.56, 0.20], [s * 0.3495, 0.555, 0.225]], (t) => lerp(0.011, 0.002, t), P('tan')); },
  // a paintbrush pushed through the knot of hair
  hairbrush(x) { const a = [0.40, 1.14, -0.24], b = [-0.36, 0.90, -0.42], at = (t) => V.mix(a, b, t); rod(x, [at(0.12), at(0.5), at(1)], (t) => 0.014 - 0.005 * t, P('wood')); rod(x, [at(0.02), at(0.13)], 0.0155, Me('steel')); rod(x, [at(0.04), at(-0.03), at(-0.12)], (t) => (t < 0.6 ? 0.018 : 0.004), P('dark')); },
  // red powder in the parting
  sindoor(x) { const { b } = x; const pts = []; for (let i = 0; i <= 6; i++) { const e = lerp(50, 78, i / 6) * (Math.PI / 180); pts.push([0, 0.60 + Math.sin(e) * 0.452, 0.0 + Math.cos(e) * 0.452 - 0.045]); } rod(x, pts, (t) => 0.013 * (1 - 0.6 * t), P('crimson'), { head: 1 }, { sides: 5, line: 0.1 }); void b; },
  // brass number of a licensed porter
  badge(x, o) { const { b, k } = x, y = b.shY - 0.14 * k, p = spot(x, -0.075 * k, y, 0.004); x.cage((c) => { const R = (r, z) => c.ring(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [p[0] + Math.cos(a) * r * k, p[1] + Math.sin(a) * r * k, p[2] + z * k]; }), trunkW(b)(y), { l: 0.5 }); const a = R(0.03, -0.002), d = R(0.029, 0.004), e = R(0.022, 0.005); c.bridge(a, d, 0, 1, { mat: Me(o.col || 'gold') }); c.bridge(d, e, 0, 1, { mat: Me(o.col || 'gold') }); c.cap(e, { mat: Me(o.col || 'gold') }); }, 0); },
  // garland of flowers round the neck
  garland(x, o) { const { b, k } = x, W = trunkW(b), y1 = b.shY - (o.len ?? 0.42) * k, m = (o.cols || ['marigold', 'orange']).map((c) => P(c)), side = (s) => { const sx = s * 0.085 * k; return chain(x, [s * 0.02 * k, y1], [sx, shoulderTop(x, sx) + 0.01 * k, -0.02 * k], 1, 0.013 * k, 18); }; const L = [...side(1), ...[0.7, 0, -0.7].map((q) => [q * 0.085 * k, b.shY + 0.05 * k, -0.115 * k]), ...side(-1).reverse()]; const e = even(L, x.lod > 1 ? 46 : 26); beads(x, e, 0.0165 * k, m, (p) => W(p[1]), { jit: 1 }); },
  // dab of paint on the skin of the left elbow
  smear(x, o) { const { b, k } = x, A = armFrame(b, 1), W = armW(b, 1), a0 = b.ua + 0.012 * k; x.cage((c) => { const r = armRadius(b, a0) + 0.0012, L = [-0.03, -0.012, 0.01, 0.034].map((d) => { const a = a0 + d, w = d < -0.02 || d > 0.03 ? 0.3 : 1; return c.ring([-0.9, -0.35, 0.25, 0.8].map((t) => { const u = 0.15 + t * w * 0.62 + d * 6; return V.add(V.add(A.o, V.mul(A.d, a)), V.add(V.mul(A.u, Math.cos(u) * r), V.mul(A.f, -Math.sin(u) * r))); }), W(a), { l: 0 }); }); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.quad(L[i][j + 1], L[i][j], L[i + 1][j], L[i + 1][j + 1], null, P(o.col || 'white')); }, 1); },
  // clay on hands and forearms is a second skin a hair's breadth above the first
  clayhands(x, o) { const { b, k } = x; if (!x.lod) return; for (const s of [1, -1]) { const A = armFrame(b, s), W = armW(b, s), L = b.ua + b.fa; x.cage((c) => { let prev = null; for (const t of [0.56, 0.62, 0.72, 0.84, 0.95]) { const a = t * L + (t === 0.56 ? 0.012 * Math.sin(3) : 0), r = armRadius(b, a), fl = smooth(0.6 * L, 0.97 * L, a), R = c.ring(armRing(A, a, r * lerp(1, 0.82, fl) + 0.0016, r * lerp(0.98, 1.12, fl) + 0.0016), W(a), { l: 0.3 }); if (prev) c.bridge(prev, R, 0, 1, { mat: P(o.col || 'grey') }); prev = R; } }, 1); } void k; },
  stool() {}, // seats are props of the place
};
void Cage; void hull; void sheet; void rng;

$15 = { box: box, BITS: BITS }; __reg["src/people/geo/bits.js"] = $15;
}
// ---- src/people/geo/parts.js
{
const MAT = $1.MAT; const pal = $1.pal; const lerp = $1.lerp; const smooth = $1.smooth; const arm = $6.arm; const leg = $6.leg; const foot = $6.foot; const top = $8.top; const trousers = $8.trousers; const collar = $8.collar; const neckBand = $8.neckBand; const watch = $10.watch; const jhola = $10.jhola; const FL = $7.FL; const WARD = $14.WARD; const H = $13; const BITS = $15.BITS;
// The wardrobe: every garment and carried thing as a function that adds its cages to a person.
//   x: { body, b (measures), k (scale to the 1.73 m man), lod, info (shared facts such as the shape of the outer garment), cage(fn, level) }









const M = { a: MAT.CLOTHA, b: MAT.CLOTHB, c: MAT.CLOTHC, d: MAT.CLOTHD }; const mat = (s, f) => [M[s || 'a'], f, 1, 0];
const both = (f) => { f(1); f(-1); };
const PARTS = {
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

$16 = { PARTS: PARTS }; __reg["src/people/geo/parts.js"] = $16;
}
// ---- src/people/geo/props.js
{
const MAT = $1.MAT; const pal = $1.pal; const V = $1.V; const lerp = $1.lerp; const smooth = $1.smooth; const grid = $1.grid; const Surf = $1.Surf; const armFrame = $6.armFrame; const rod = $13.rod; const beads = $13.beads; const box = $15.box; const FL = $7.FL;
// Things in people's hands, on their heads and in their arms. Each prop is a small mesh on one bone, so any pose carries it along.
//   PROPS[name] = { on: 'R' | 'L' | 'two' | 'head' | 'body', arm: clip that shows how it is held, f(x, G) }
// Hand props use the grip frame: a towards the finger tips, u out of the back of the hand, f towards the thumb; origin in the middle of the fist.






const P = (c, sh = 1) => [MAT.PLAIN, typeof c === 'number' ? c : pal(c), sh, 0], Me = (c = 'steel') => [MAT.METAL, pal(c), 1, 0], Le = (c) => [MAT.LEATHER, pal(c), 1, 0], OWN = [MAT.PROP, 0, 1, 0], OWN2 = [MAT.PROP, 1, 1, 0];
// Turned shape: rows [distance along the axis, radius, shade?, material?]
function lathe(x, o, dir, rows, mat, w, q = {}) {
  const D = V.norm(dir), e1 = V.norm(V.cross(D, Math.abs(D[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), e2 = V.cross(D, e1), n = q.n || (x.lod > 1 ? 18 : x.lod ? 12 : 8), pts = (i, r) => { const a = (i / n) * Math.PI * 2; return V.add(V.mad(o, D, r[0]), V.add(V.mul(e1, Math.cos(a) * r[1] * (q.sx || 1)), V.mul(e2, Math.sin(a) * r[1]))); }; const S = grid(n, rows.length - 1, (i, j) => { const r = rows[j], m = r[3] || mat; return { p: pts(i, r), u: [i / n, r[0]], w, m: [m[0], m[1], (m[2] ?? 1) * (r[2] ?? 1), 0], l: q.line ?? 0.7, n0: D }; }, { wrap: true, flip: false });
  let vote = 0; for (let i = 0; i < S.count; i++) { const p = [S.P[i * 3] - o[0], S.P[i * 3 + 1] - o[1], S.P[i * 3 + 2] - o[2]], h = V.dot(p, D); vote += V.dot(V.mad(p, D, -h), [S.N[i * 3], S.N[i * 3 + 1], S.N[i * 3 + 2]]); } if ((vote < 0) !== !!q.inside) { for (let i = 0; i < S.N.length; i++) { S.N[i] *= -1; S.H[i] *= -1; } for (let t = 0; t < S.I.length; t += 3) { const a = S.I[t + 1]; S.I[t + 1] = S.I[t + 2]; S.I[t + 2] = a; } } x.s.add(S); }
// frame of the fist on side s
function grip(x, s) { const { b } = x, A = armFrame(b, s), h = b.hand, L = b.ua + b.fa, o = V.add(V.mad(V.mad(A.o, A.d, L + 0.082 * h), A.u, -0.02 * h), [0, 0, 0.012]); const G = (a, u, f) => V.add(V.mad(V.mad(o, A.d, a), A.u, u), [0, 0, f]); G.d = A.d; G.u = A.u; G.f = [0, 0, 1]; G.w = { ['prop' + (s > 0 ? 'L' : 'R')]: 1 }; G.o = o; G.s = s; return G; }
const tray = (x, y, z, r, mat, w) => lathe(x, [0, y, z], [0, 1, 0], [[0, 0], [0, r * 0.93], [0.022, r], [0.024, r * 0.985], [0.006, r * 0.9], [0.006, 0]], mat, w);
const ball = (x, o, r, mat, w, sq = 1) => lathe(x, V.add(o, [0, -r * sq, 0]), [0, 1, 0], [0, 0.35, 0.8, 1.25, 1.7, 2.0].map((h) => [h * r * sq, r * Math.sqrt(Math.max(0, 1 - (h - 1) ** 2)), lerp(0.9, 1, h / 2)]), mat, w, { n: x.lod > 1 ? 10 : 6 });
const bagIn = (x, G, mat, o = {}) => { const h = o.h ?? 0.30, w = o.w ?? 0.155, d = o.d ?? 0.055, t = o.loop ?? 0.13; for (const q of [1, -1]) rod(x, [[0, 0, 0], [0.55, 0.5, 0.35], [1, 1, 0.62]].flatMap(([k, m, ff], i) => (i ? [G(t * k, q * d * 0.35 * m, w * ff)] : [G(-0.004, 0, 0)])).concat([]), 0.0045, o.strapM || mat, G.w, { raw: true, sides: 4 }); for (const q of [1, -1]) rod(x, [G(-0.004, 0, 0), G(t * 0.55, q * d * 0.18, -w * 0.35), G(t, q * d * 0.35, -w * 0.62)], 0.0045, o.strapM || mat, G.w, { raw: true, sides: 4 }); x.cage((c) => { const ring = (a, k, m, sh = 1) => c.ring([[1, 0.45], [0.75, 0.95], [0, 1.05], [-0.75, 0.95], [-1, 0.45], [-1, -0.45], [-0.75, -0.95], [0, -1.05], [0.75, -0.95], [1, -0.45]].map(([f, u]) => G(a, u * d * m, f * w * k)), G.w, { ao: sh }); const R = [ring(t + h, 0.9, 0.75), ring(t + h * 0.93, 1, 1.05), ring(t + h * 0.55, 1.03, 1.15), ring(t + h * 0.15, 0.97, 0.75), ring(t, 0.95, 0.5), ring(t + 0.012, 0.92, 0.35, 0.5)]; const f = G.s > 0; for (let i = 0; i < 5; i++) { if (f) c.bridge(R[i + 1], R[i], i / 5, (i + 1) / 5, { mat, u: (k) => k * 0.05 }); else c.bridge(R[i], R[i + 1], i / 5, (i + 1) / 5, { mat, u: (k) => k * 0.05 }); } c.cap(R[0], { flip: !f, mat }); }, Math.min(1, x.lod)); };
const HEADTOP = (b) => b.chin + 1.12 * b.hd;
const HW = { head: 1 };
// umbrella canopy: eight panels with a sagging edge, seen from both sides
function canopy(x, o, dir, R, w, m1, m2) {
  const D = V.norm(dir), e1 = V.norm(V.cross(D, [0.3, 0.2, 1])), e2 = V.cross(D, e1), n = x.lod > 1 ? 32 : 16, nr = x.lod > 1 ? 6 : 3, H = R * 0.36; const pt = (i, j, d) => { const a = (i / n) * Math.PI * 2, r = j / nr, rib = Math.abs(Math.cos(a * 4)), sag = (1 - rib) * 0.055 * R * r * r, rr = R * Math.sin(r * 1.22) / Math.sin(1.22) * (1 - 0.035 * (1 - rib) * r); return V.add(V.mad(o, D, -H * (1 - Math.cos(r * 1.22)) / (1 - Math.cos(1.22)) - sag + d), V.add(V.mul(e1, Math.cos(a) * rr), V.mul(e2, Math.sin(a) * rr))); };
  for (const [d, flip, sh] of [[0, 1, 1], [-0.004, 0, 0.55]]) { const S = grid(n, nr, (i, j) => { const panel = Math.floor(((i + 0.01) / n) * 8 + 0.0) % 2; return { p: pt(i, j, d), u: [i / n, j / nr], w, m: [m1[0], (panel ? m2 : m1)[1], sh * (Math.abs(Math.cos((i / n) * Math.PI * 8)) > 0.92 ? 0.96 : 1), 0], l: j === nr ? 0.8 : 0.4, n0: D }; }, { wrap: true, flip: !!flip }); let v = 0; for (let i = 0; i < S.count; i++) v += V.dot([S.N[i * 3], S.N[i * 3 + 1], S.N[i * 3 + 2]], D); if ((v < 0) === !!flip) { for (let i = 0; i < S.N.length; i++) { S.N[i] *= -1; S.H[i] *= -1; } for (let t = 0; t < S.I.length; t += 3) { const a = S.I[t + 1]; S.I[t + 1] = S.I[t + 2]; S.I[t + 2] = a; } } x.s.add(S); }
  if (x.lod > 1) for (let q = 0; q < 8; q++) { const a = (q / 8) * n, L = [1, 3, 5, 6].map((j) => V.mad(pt(a, j, -0.006), D, 0)); rod(x, L, 0.0016, Me(), w, { raw: true, sides: 3, line: 0 }); const t = pt(a, 6, -0.004); rod(x, [t, V.mad(t, D, -0.022)], 0.003, Me(), w, { raw: true, sides: 3, line: 0.2 }); }
}
const goods = (x, y, z, r, cols, w, n = 14, size = 0.045) => { const N = x.lod > 1 ? n : Math.ceil(n * 0.6), L = []; for (let i = 0; i < N; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / N) * r; L.push([Math.sin(a) * q, y + 0.03 * (1 - q / r), z + Math.cos(a) * q]); } beads(x, L, size, cols.map((c) => P(c)), w, { jit: 1 }); };
const basket = (x, y, z, r, w, h = 0.13) => lathe(x, [0, y, z], [0, 1, 0], [[0, 0], [0, r * 0.62], [h * 0.5, r * 0.9], [h, r], [h + 0.012, r * 1.04], [h + 0.012, r * 0.94, 0.8], [h * 0.55, r * 0.8, 0.45], [h * 0.5, 0, 0.45]], P('jute'), w);
const sack = (x, o, sx, sy, sz, m, w) => { x.cage((c) => box(c, o, [sx, sy, sz], w, m, null, 0.45), Math.min(2, x.lod + 0)); };

const PROPS = {
  cup: { on: 'R', arm: 'cup', f(x, G) { const o = G(0.012, -0.006, -0.028); lathe(x, o, G.f, [[0, 0], [0, 0.022], [0.026, 0.029], [0.062, 0.036], [0.0625, 0.033], [0.05, 0.031, 0.7], [0.05, 0, 1, P('tea')]], P('clay'), G.w); } },
  glass: { on: 'R', arm: 'cup', f(x, G) { const o = G(0.012, -0.006, -0.035); lathe(x, o, G.f, [[0, 0], [0, 0.026], [0.05, 0.029, 1, P('tea')], [0.052, 0.030, 1], [0.082, 0.032], [0.082, 0.029], [0.055, 0.028, 0.8, P('tea')], [0.055, 0, 1, P('tea')]], P('glass'), G.w); } },
  steelcup: { on: 'R', arm: 'cup', f(x, G) { lathe(x, G(0.012, -0.006, -0.035), G.f, [[0, 0], [0, 0.028], [0.08, 0.034], [0.081, 0.031], [0.03, 0.028, 0.6], [0.03, 0, 0.6]], Me(), G.w); } },
  kettle: { on: 'R', arm: 'grasp', f(x, G) { rod(x, [G(0, -0.10, -0.07), G(0, -0.03, -0.055), G(0, 0, 0), G(0, -0.03, 0.055), G(0, -0.10, 0.07)], 0.007, P('dark'), G.w, { raw: true }); const o = G(0, -0.225, 0); lathe(x, o, G.u, [[0, 0], [0, 0.072], [0.03, 0.092], [0.085, 0.082], [0.115, 0.048], [0.125, 0.04], [0.13, 0.012], [0.145, 0.013], [0.148, 0]], Me(), G.w); rod(x, [G(0, -0.17, 0.08), G(0, -0.13, 0.125), G(0, -0.095, 0.15)], (t) => 0.016 - 0.007 * t, Me(), G.w, { raw: true }); } },
  umbrella: { on: 'R', arm: 'umbrella', f(x, G) { const o = G(0, 0, 0), up = V.norm([G.u[0] * 0.0 + G.d[0] * -0.10, -G.d[1] * 0.10, 1]); rod(x, [V.mad(o, up, -0.12), V.mad(o, up, 0.60)], 0.0042, Me(), G.w, { raw: true, sides: 5 }); rod(x, [V.mad(o, up, -0.16), V.mad(o, up, -0.05), V.mad(o, up, 0.045)], 0.0105, P('dark'), G.w, { raw: true }); const t = V.mad(o, up, 0.60); canopy(x, t, up, 0.50, G.w, OWN, OWN2); rod(x, [t, V.mad(t, up, 0.045)], (q) => 0.006 - 0.003 * q, P('dark'), G.w, { raw: true, sides: 5 }); } },
  umbrella_closed: { on: 'R', arm: 'hang', f(x, G) { const a = (h) => G(h, 0, 0.0); rod(x, [G(-0.01, 0, -0.045), G(-0.03, 0, -0.03), G(-0.035, 0, 0), a(0.02), a(0.1)], 0.008, P('brown'), G.w, { raw: true }); lathe(x, a(0.07), G.d, [[0, 0.008], [0.03, 0.022], [0.1, 0.03], [0.38, 0.024], [0.56, 0.010], [0.58, 0.004], [0.62, 0.003]], P('umbrella'), G.w); } },
  stick: { on: 'R', arm: 'stick', f(x, G) { rod(x, [G(-0.02, 0, -0.07), G(-0.04, 0, -0.045), G(-0.035, 0, -0.005), G(0.02, 0, 0), G(0.4, 0, 0.0), G(0.76, 0, 0)], 0.0095, P('wood'), G.w, { raw: true }); } },
  phone: { on: 'R', arm: 'phone', f(x, G) { const o = G(0.030, -0.012, 0.006); x.cage((c) => { box(c, o, [0.0365, 0.074, 0.0042], G.w, P('dark'), [G.f, G.d, G.u], 0.14); box(c, V.mad(o, G.u, -0.0044), [0.033, 0.069, 0.0004], G.w, [MAT.GLOW, pal('screen'), 1, 0], [G.f, G.d, G.u], 0.1); }, 0); } },
  newspaper: { on: 'two', arm: 'read', f(x) { paper(x, 0.26, 0.205, 0.012, [0, 1.235, 0.355], 0.35, P('paper'), 1); } },
  book: { on: 'two', arm: 'read', f(x) { paper(x, 0.135, 0.105, 0.03, [0, 1.215, 0.335], 0.55, P('cream'), 0); x.cage((c) => { const k = x.k; for (const s of [1, -1]) box(c, [s * 0.068 * k, 1.200 * k, 0.348 * k], [0.072 * k, 0.110 * k, 0.003 * k], { chest: 1 }, P('red'), [[1, 0, s * 0.12], [0, 0.88, 0.47], [0, -0.47, 0.88]], 0.05); }, 0); } },
  ledger: { on: 'two', arm: 'write', f(x) { const k = x.k; x.cage((c) => { box(c, [0.06 * k, 1.005 * k, 0.375 * k], [0.115 * k, 0.012 * k, 0.165 * k], { chest: 1 }, P('red'), null, 0.08); box(c, [0.06 * k, 1.019 * k, 0.375 * k], [0.108 * k, 0.004 * k, 0.158 * k], { chest: 1 }, P('paper'), null, 0.05); }, 0); } },
  pen: { on: 'R', f(x, G) { rod(x, [G(0.045, -0.03, 0.02), G(-0.02, 0.05, 0.05)], (t) => 0.0035 + 0.001 * t, P('blue'), G.w, { raw: true, sides: 5 }); } },
  brush: { on: 'R', f(x, G) { rod(x, [G(0.02, -0.03, 0.01), G(-0.06, 0.09, 0.07)], 0.004, P('wood'), G.w, { raw: true, sides: 5 }); rod(x, [G(0.02, -0.03, 0.01), G(0.05, -0.075, -0.012)], (t) => 0.005 * (1 - 0.8 * t), P('dark'), G.w, { raw: true, sides: 5 }); } },
  spoon: { on: 'R', f(x, G) { rod(x, [G(-0.03, 0.02, 0.03), G(0.06, -0.03, 0.01)], 0.003, Me(), G.w, { raw: true, sides: 5 }); ball(x, G(0.075, -0.038, 0.007), 0.014, Me(), G.w, 0.5); } },
  bag: { on: 'L', arm: 'bag', f(x, G) { bagIn(x, G, OWN); } },
  jute_bag: { on: 'L', arm: 'bag', f(x, G) { bagIn(x, G, P('jute'), { h: 0.32, w: 0.17, d: 0.07 }); } },
  plastic_bag: { on: 'L', arm: 'bag', f(x, G) { bagIn(x, G, OWN, { h: 0.24, w: 0.115, d: 0.05, loop: 0.09 }); } },
  shopping: { on: 'L', arm: 'bag', f(x, G) { x.cage((c) => box(c, G(0.30, 0, 0), [0.13, 0.17, 0.05], G.w, OWN, [G.f, G.d, G.u], 0.04), 0); for (const q of [1, -1]) rod(x, [G(0.14, q * 0.03, 0.06), G(0, 0, 0), G(0.14, q * 0.03, -0.06)], 0.003, P('white'), G.w, { raw: true, sides: 4 }); } },
  briefcase: { on: 'L', arm: 'bag', f(x, G) { rod(x, [G(0.045, 0, 0.05), G(0, 0, 0.035), G(0, 0, -0.035), G(0.045, 0, -0.05)], 0.008, Le('black'), G.w, { raw: true }); x.cage((c) => { box(c, G(0.19, 0, 0), [0.20, 0.145, 0.042], G.w, Le('black'), [G.f, G.d, G.u], 0.12); box(c, G(0.13, 0.043, 0), [0.018, 0.012, 0.004], G.w, Me('gold'), [G.f, G.d, G.u], 0.2); }, Math.min(1, x.lod)); } },
  tiffin: { on: 'L', arm: 'bag', f(x, G) { rod(x, [G(0.10, 0, 0.066), G(0.02, 0, 0.055), G(0, 0, 0.03), G(0, 0, -0.03), G(0.02, 0, -0.055), G(0.10, 0, -0.066)], 0.0045, Me(), G.w, { raw: true, sides: 5 }); lathe(x, G(0.285, 0, 0), V.mul(G.d, -1), [[0, 0], [0, 0.058], [0.006, 0.062], [0.058, 0.062], [0.061, 0.066], [0.066, 0.066], [0.069, 0.062], [0.121, 0.062], [0.124, 0.066], [0.129, 0.066], [0.132, 0.062], [0.180, 0.061], [0.196, 0.045], [0.198, 0]], Me(), G.w); } },
  bottle: { on: 'L', arm: 'bag', f(x, G) { lathe(x, G(0.02, -0.01, -0.09), G.f, [[0, 0], [0, 0.034], [0.15, 0.034], [0.18, 0.016], [0.182, 0.017, 1, P('blue')], [0.205, 0.017, 1, P('blue')], [0.206, 0, 1, P('blue')]], P('glass'), G.w); } },
  broom: { on: 'R', arm: null, f(x, G) { const d = V.norm(V.add(G.d, V.mul(G.f, 0.18))), p = (t) => V.mad(G.o, d, t); rod(x, [p(-0.10), p(0.18)], 0.014, P('red'), G.w, { raw: true }); lathe(x, p(0.16), d, [[0, 0.015], [0.14, 0.03], [0.42, 0.075, 0.95], [0.60, 0.10, 0.85], [0.605, 0]], P('jute'), G.w, { sx: 0.45 }); } },
  garland: { on: 'R', arm: 'hang', f(x, G) { const L = []; const n = x.lod > 1 ? 40 : 20; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; L.push(G(0.21 - 0.21 * Math.cos(t), 0.015 * Math.sin(t * 2), 0.075 * Math.sin(t))); } beads(x, L, 0.016, [P('marigold'), P('orange')], G.w, { jit: 1 }); } },
  flowers: { on: 'two', arm: 'carry', f(x) { const k = x.k, W = { chest: 1 }; tray(x, 1.075 * k, 0.375 * k, 0.15 * k, Me('gold'), W); goods(x, 1.10 * k, 0.375 * k, 0.11 * k, ['marigold', 'crimson', 'white', 'marigold'], W, 16, 0.024 * k); } },
  thali: { on: 'two', arm: 'carry', f(x) { const k = x.k, W = { chest: 1 }; tray(x, 1.075 * k, 0.375 * k, 0.155 * k, Me('gold'), W); goods(x, 1.095 * k, 0.375 * k, 0.12 * k, ['marigold', 'crimson', 'leaf'], W, 10, 0.02 * k); lathe(x, [0.02 * k, 1.085 * k, 0.375 * k], [0, 1, 0], [[0, 0.03 * k], [0.02 * k, 0.034 * k], [0.02 * k, 0], [0.021 * k, 0.006 * k, 1, [MAT.GLOW, pal('yellow'), 1, 0]], [0.04 * k, 0.007 * k, 1, [MAT.GLOW, pal('yellow'), 1, 0]], [0.062 * k, 0, 1, [MAT.GLOW, pal('yellow'), 1, 0]]], P('clay'), W, { n: 8 }); } },
  tray: { on: 'two', arm: 'carry', f(x) { const k = x.k, W = { chest: 1 }; tray(x, 1.075 * k, 0.385 * k, 0.17 * k, Me(), W); for (const [a, b] of [[-0.07, 0.03], [0.05, 0.06], [0.07, -0.05], [-0.04, -0.07]]) lathe(x, [a * k, 1.083 * k, (0.385 + b) * k], [0, 1, 0], [[0, 0.022 * k], [0.055 * k, 0.034 * k], [0.05 * k, 0.03 * k, 0.8], [0.05 * k, 0, 1, P('tea')]], P('clay'), W, { n: 9 }); } },
  box: { on: 'two', arm: 'carry', f(x) { const k = x.k; x.cage((c) => { box(c, [0, 1.13 * k, 0.40 * k], [0.19 * k, 0.12 * k, 0.13 * k], { chest: 1 }, P('jute'), null, 0.05); box(c, [0, 1.251 * k, 0.40 * k], [0.03 * k, 0.001 * k, 0.131 * k], { chest: 1 }, P('tan'), null, 0.02); }, 0); } },
  parcel: { on: 'two', arm: 'carry', f(x) { const k = x.k; x.cage((c) => box(c, [0, 1.10 * k, 0.375 * k], [0.14 * k, 0.05 * k, 0.10 * k], { chest: 1 }, P('paper'), null, 0.06), 0); } },
  trunk: { on: 'two', arm: 'carry', f(x) { const k = x.k; trunkBox(x, [0, 1.10 * k, 0.42 * k], k, { chest: 1 }); } },
  saris: { on: 'two', arm: 'carry', f(x) { const k = x.k; ['red', 'marigold', 'green', 'pink', 'violet'].forEach((q, i) => x.cage((c) => box(c, [0.006 * (i % 2) * k, (1.085 + i * 0.030) * k, 0.385 * k], [0.15 * k, 0.0155 * k, 0.10 * k], { chest: 1 }, P(q), null, 0.35), Math.min(1, x.lod))); } },
  ball: { on: 'two', arm: 'carry', f(x) { ball(x, [0, 1.10 * x.k, 0.36 * x.k], 0.105, P('white'), { chest: 1 }); } },
  // ---- on the head
  // what one really sees carried in Kolkata: office files with red tape, X-ray envelopes, greens sticking out of the market bag, a flask for the ward, a bat, a kite
  file: { on: 'L', arm: 'bag', f(x, G) { x.cage((c) => { box(c, G(0.105, 0.006, 0), [0.165, 0.118, 0.011], G.w, P('khaki'), [G.f, G.d, G.u], 0.04); box(c, G(0.105, 0.006, 0.02), [0.007, 0.1195, 0.0125], G.w, P('red'), [G.f, G.d, G.u], 0.05); box(c, G(0.105, 0.004, 0.004), [0.158, 0.121, 0.006], G.w, P('paper'), [G.f, G.d, G.u], 0.02); }, 0); } },
  xray: { on: 'L', arm: 'bag', f(x, G) { x.cage((c) => { box(c, G(0.185, 0, 0), [0.152, 0.19, 0.004], G.w, P('cream'), [G.f, G.d, G.u], 0.03); box(c, G(0.10, 0, 0), [0.12, 0.022, 0.0052], G.w, P('blue'), [G.f, G.d, G.u], 0.03); box(c, G(0.27, 0, -0.03), [0.07, 0.03, 0.0052], G.w, P('grey'), [G.f, G.d, G.u], 0.03); }, 0); } },
  veg_bag: { on: 'L', arm: 'bag', f(x, G) { bagIn(x, G, OWN2, { h: 0.31, w: 0.17, d: 0.075, loop: 0.14 }); const L = []; for (let i = 0; i < (x.lod > 1 ? 16 : 9); i++) L.push(G(0.13 - 0.03 * ((i * 7) % 3), 0.05 * Math.sin(i * 2.4), 0.12 * Math.cos(i * 1.7))); beads(x, L, 0.032, [P('leaf'), P('green'), P('leaf')], G.w, { jit: 1 }); for (const [z, q] of [[0.06, 0.02], [-0.07, -0.02]]) rod(x, [G(0.24, q, z), G(0.06, q * 1.6, z * 1.5)], (t) => 0.020 - 0.008 * t, P(z > 0 ? 'leaf' : 'cream'), G.w, { raw: true, sides: 6 }); } },
  flask: { on: 'L', arm: 'bag', f(x, G) { rod(x, [G(0.06, 0, 0.045), G(0, 0, 0.03), G(0, 0, -0.03), G(0.06, 0, -0.045)], 0.005, P('dark'), G.w, { raw: true, sides: 5 }); lathe(x, G(0.32, 0, 0), V.mul(G.d, -1), [[0, 0], [0, 0.052], [0.21, 0.052], [0.225, 0.038], [0.226, 0.04, 1, P('cream')], [0.275, 0.038, 1, P('cream')], [0.276, 0, 1, P('cream')]], P('red'), G.w); } },
  baton: { on: 'R', arm: 'hang', f(x, G) { rod(x, [G(-0.05, 0, -0.02), G(0.60, 0, 0.10)], 0.0125, P('brown'), G.w, { raw: true, sides: 7 }); } },
  roll_paper: { on: 'L', arm: 'bag', f(x, G) { lathe(x, G(0.012, -0.004, -0.17), G.f, [[0, 0], [0, 0.021], [0.36, 0.023], [0.361, 0.008, 0.7]], P('paper'), G.w, { n: 9 }); } },
  bat: { on: 'R', arm: 'hang', f(x, G) { rod(x, [G(-0.05, 0, 0), G(0.20, 0, 0)], 0.015, P('dark'), G.w, { raw: true, sides: 7 }); x.cage((c) => box(c, G(0.40, 0, 0), [0.05, 0.205, 0.018], G.w, P('cream'), [G.f, G.d, G.u], 0.18), 0); } },
  kite: { on: 'R', arm: 'hang', f(x, G) { lathe(x, G(0.13, 0.03, 0), G.u, [[0, 0], [0, 0.23], [0.003, 0.23], [0.003, 0]], OWN, G.w, { n: 4 }); rod(x, [G(0.36, 0.034, 0), G(-0.10, 0.034, 0)], 0.003, P('jute'), G.w, { raw: true, sides: 4 }); rod(x, [G(0.36, 0.03, 0), G(0.45, 0.02, 0.03), G(0.53, 0.03, 0.0)], 0.006, OWN2, G.w, { raw: true, sides: 4 }); } },
  icecream: { on: 'R', arm: 'cup', f(x, G) { lathe(x, G(0.012, -0.006, -0.06), G.f, [[0, 0.004], [0.10, 0.026], [0.102, 0.030, 1, P('pink')], [0.13, 0.031, 1, P('pink')], [0.155, 0.018, 1, P('pink')], [0.162, 0, 1, P('pink')]], P('tan'), G.w, { n: 9 }); } },
  roll: { on: 'R', arm: 'cup', f(x, G) { lathe(x, G(0.012, -0.006, -0.05), G.f, [[0, 0], [0, 0.022], [0.10, 0.027], [0.101, 0.024, 1, P('tan')], [0.145, 0.025, 1, P('marigold')], [0.15, 0, 1, P('marigold')]], P('white'), G.w, { n: 9 }); } },
  books: { on: 'two', arm: 'carry', f(x) { const k = x.k; ['blue', 'red', 'cream'].forEach((q, i) => x.cage((c) => box(c, [0.008 * (i % 2) * k, (1.075 + i * 0.036) * k, 0.33 * k], [0.12 * k, 0.017 * k, 0.088 * k], { chest: 1 }, P(q), null, 0.06), 0)); } },
  toolbag: { on: 'L', arm: 'bag', f(x, G) { bagIn(x, G, P('khaki'), { h: 0.22, w: 0.19, d: 0.08, loop: 0.10 }); rod(x, [G(0.22, 0.01, 0.07), G(0.02, 0.02, 0.14)], 0.013, P('wood'), G.w, { raw: true, sides: 6 }); rod(x, [G(0.22, -0.01, -0.06), G(0.05, -0.02, -0.16)], 0.010, Me(), G.w, { raw: true, sides: 6 }); } },
  sack_head: { on: 'head', arm: 'load', f(x) { const { b, k } = x, y = HEADTOP(b); sack(x, [0, y + 0.13 * k, -0.02 * k], 0.36 * k, 0.15 * k, 0.21 * k, P('jute'), HW); } },
  basket_head: { on: 'head', arm: 'load', f(x) { const { b, k } = x, y = HEADTOP(b); basket(x, y, -0.02, 0.27 * k, HW, 0.15 * k); goods(x, y + 0.15 * k, -0.02, 0.22 * k, ['leaf', 'green', 'red', 'leaf', 'yellow'], HW, 22, 0.052 * k); } },
  trunk_head: { on: 'head', arm: 'load', f(x) { const { b, k } = x; trunkBox(x, [0, HEADTOP(b) + 0.13 * k, -0.02 * k], k * 1.15, HW); } },
  bundle_head: { on: 'head', arm: 'load', f(x) { const { b, k } = x, y = HEADTOP(b); x.cage((c) => { box(c, [0, y + 0.16 * k, -0.02 * k], [0.29 * k, 0.17 * k, 0.24 * k], HW, OWN, null, 0.5); box(c, [0, y + 0.345 * k, -0.02 * k], [0.05 * k, 0.03 * k, 0.05 * k], HW, OWN, null, 0.5); }, Math.min(2, x.lod)); } },
  bricks_head: { on: 'head', arm: 'load', f(x) { const { b, k } = x, y = HEADTOP(b); for (let i = 0; i < 8; i++) x.cage((c) => box(c, [((i % 2) - 0.5) * 0.13 * k, y + (0.035 + 0.07 * (i >> 1)) * k, -0.02 * k], [0.062 * k, 0.034 * k, 0.12 * k], HW, P('clay'), null, 0.06), 0); } },
  // ---- the big drum of the Puja, hung from the shoulder, white feathers at its far end
  dhak: { on: 'body', arm: null, f(x) { const k = x.k, W = { spine: 0.6, chest: 0.4 }, o = [-0.30 * k, 0.98 * k, 0.30 * k], d = [1, -0.12, 0.10]; lathe(x, o, d, [[0, 0], [0, 0.155 * k, 1, P('cream')], [0.02 * k, 0.165 * k, 1, P('brown')], [0.16 * k, 0.20 * k, 1, P('red')], [0.30 * k, 0.205 * k, 1, P('red')], [0.44 * k, 0.195 * k, 1, P('red')], [0.57 * k, 0.16 * k, 1, P('brown')], [0.59 * k, 0.15 * k, 1, P('cream')], [0.59 * k, 0, 1, P('cream')]], P('red'), W); for (let i = 0; i < (x.lod > 1 ? 13 : 7); i++) { const a = -1.2 + (2.4 * i) / (x.lod > 1 ? 12 : 6), q = V.add(o, [0.03 * k, 0.17 * k, 0]); rod(x, [q, V.add(q, [(-0.10 + 0.02 * Math.abs(a)) * k, 0.24 * Math.cos(a) * k + 0.1 * k, 0.30 * Math.sin(a) * k]), V.add(q, [-0.16 * k, 0.30 * Math.cos(a) * k + 0.12 * k, 0.42 * Math.sin(a) * k])], (t) => 0.028 * Math.sin(0.4 + t * 2.5) * k, P('white'), W, { raw: true, sides: 5 }); } const L = []; for (let i = 0; i <= 10; i++) { const t = i / 10; L.push([lerp(-0.26, 0.28, t) * k, (0.98 + 0.50 * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.7) * k, (0.27 - 0.02 * t - 0.34 * smooth(0.45, 0.8, t) * smooth(1.05, 0.8, t)) * k]); } void L; } },
  dhaksticks: { on: 'R', f(x, G) { rod(x, [G(-0.05, 0, -0.05), G(0.03, -0.02, 0.10), G(0.10, -0.05, 0.28)], (t) => 0.006 - 0.003 * t, P('tan'), G.w, { raw: true, sides: 5 }); const H = grip(x, 1); rod(x, [H(-0.05, 0, -0.05), H(0.03, -0.02, 0.10), H(0.10, -0.05, 0.28)], (t) => 0.006 - 0.003 * t, P('tan'), H.w, { raw: true, sides: 5 }); } },
  dhunuchi: { on: 'R', f(x, G) { for (const q of [G, grip(x, 1)]) { lathe(x, q(0.01, 0, -0.10), q.f, [[0, 0.045], [0.01, 0.042], [0.03, 0.016], [0.13, 0.016], [0.15, 0.045], [0.20, 0.075], [0.215, 0.078], [0.21, 0.07, 0.7], [0.19, 0, 1, [MAT.GLOW, pal('orange'), 1, 0]]], P('clay'), q.w); } } },
  balloons: { on: 'R', arm: 'umbrella', f(x, G) { const o = G(0, 0, 0), up = [0, 0, 1]; rod(x, [V.mad(o, up, -0.5), V.mad(o, up, 0.9)], 0.009, P('wood'), G.w, { raw: true, sides: 5 }); const C = ['red', 'yellow', 'pink', 'green', 'blue', 'violet', 'orange', 'white']; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.20 + 0.10 * ((i * 7) % 3), h = 0.72 + 0.55 * ((i * 5) % 16) / 16, c = V.add(V.mad(o, up, h), V.add(V.mul(G.d, Math.cos(a) * r), V.mul(G.u, Math.sin(a) * r))); lathe(x, V.mad(c, up, -0.13), up, [[0, 0.004], [0.03, 0.045], [0.10, 0.098], [0.17, 0.105], [0.23, 0.07], [0.255, 0]], P(C[i % 8]), G.w, { n: x.lod > 1 ? 12 : 7 }); } } },
  fish: { on: 'R', arm: 'hang', f(x, G) { lathe(x, G(0.03, 0, 0), G.d, [[0, 0.004], [0.03, 0.022], [0.10, 0.045], [0.20, 0.05], [0.31, 0.026], [0.36, 0.012], [0.40, 0.05], [0.405, 0]], Me('silver'), G.w, { sx: 0.42 }); } },
  ticket: { on: 'L', f(x, G) { x.cage((c) => box(c, G(0.03, -0.012, 0), [0.03, 0.045, 0.008], G.w, P('pink'), [G.f, G.d, G.u], 0.05), 0); } },
  clay: { on: 'R', f(x, G) { ball(x, G(0.01, -0.03, 0), 0.036, P('grey'), G.w, 0.8); } },
  basket: { on: 'two', arm: 'carry', f(x) { const k = x.k, W = { chest: 1 }; basket(x, 1.02 * k, 0.40 * k, 0.19 * k, W, 0.11 * k); goods(x, 1.13 * k, 0.40 * k, 0.15 * k, ['leaf', 'red', 'yellow', 'green'], W, 15, 0.038 * k); } },
};
const ALIAS = { tea: 'cup', bhar: 'cup', mug: 'steelcup', water: 'glass', umbrella_open: 'umbrella', chhata: 'umbrella', paper: 'newspaper', notebook: 'book', cloth_bag: 'bag', handbag: 'bag', polythene: 'plastic_bag', load: 'sack_head', headload: 'sack_head', sack: 'sack_head', basketload: 'basket_head', suitcase: 'trunk', plate: 'thali', puja: 'thali', cane: 'stick', lathi: 'stick', mobile: 'phone', register: 'ledger', sweets: 'parcel', gift: 'parcel', football: 'ball', saristack: 'saris', paintbrush: 'brush', drum: 'dhak' };
const propName = (n) => (!n || n === 'none' ? null : PROPS[n] ? n : ALIAS[n] || null);
// Sheet of paper held open in both hands, folded down the middle. columns: draw rows of print
function paper(x, w, h, fold, c0, tilt, mat, print) {
  const k = x.k, n = 6, W = { chest: 1 }, c = Math.cos(tilt), s = Math.sin(tilt), at = (u, v, d) => { const a = Math.abs(u), z = fold * 2 * (1 - a) - fold; return [(c0[0] + u * w) * k, (c0[1] + v * h * c - (z + d) * s * 0.4) * k, (c0[2] + v * h * s * 0.55 - z - d) * k]; }; void print; for (const [d, f, sh] of [[0, 0, 1], [-0.0025, 1, 0.93]]) x.s.add(grid(n, 2, (i, j) => ({ p: at((i / n) * 2 - 1, j - 1, d), u: [i / n, j / 2], w: W, m: [mat[0], mat[1], sh, 0], l: 0.6, n0: [0, 0, 1] }), { flip: !!f })); if (print && x.lod > 1) for (const s2 of [1, -1]) for (let q = 0; q < 2; q++) for (let r = 0; r < 8; r++) { const u0 = s2 > 0 ? 0.08 + q * 0.46 : -0.52 - q * 0.44, u1 = u0 + (r === 7 ? 0.24 : 0.36), v = 0.62 - r * 0.2, g = [[u0, v], [u1, v], [u1, v - (r === 0 && q === 0 ? 0.17 : 0.07)], [u0, v - (r === 0 && q === 0 ? 0.17 : 0.07)]]; const S = new Surf(); for (const e of [-0.004, 0.0016]) { const b = S.count; for (const [a, z] of g) S.v(at(a, z, e), [0, 0, e < 0 ? 1 : -1], [0, 0], W, P('grey', 1), 0); if (e < 0) S.I.push(b, b + 2, b + 1, b, b + 3, b + 2); else S.I.push(b, b + 1, b + 2, b, b + 2, b + 3); } x.s.add(S); }
}
function trunkBox(x, o, k, w) { x.cage((c) => { box(c, o, [0.24 * k, 0.12 * k, 0.15 * k], w, P('blue'), null, 0.06); for (const s of [1, -1]) box(c, V.add(o, [s * 0.15 * k, 0, 0]), [0.012 * k, 0.123 * k, 0.153 * k], w, Me(), null, 0.05); box(c, V.add(o, [0, 0.055 * k, 0.153 * k]), [0.022 * k, 0.026 * k, 0.004 * k], w, Me('gold'), null, 0.1); box(c, V.add(o, [0, 0.055 * k, 0]), [0.243 * k, 0.004 * k, 0.153 * k], w, P('dark'), null, 0.05); }, 0); }
function addProp(x, name) { const n = propName(name), p = n && PROPS[n]; if (!p) return null; p.f(x, p.on === 'L' ? grip(x, 1) : grip(x, -1)); return p; }
void FL;

$17 = { lathe: lathe, grip: grip, PROPS: PROPS, ALIAS: ALIAS, propName: propName, addProp: addProp }; __reg["src/people/geo/props.js"] = $17;
}
// ---- src/people/geo/forge.js
{
const Surf = $1.Surf; const Cage = $1.Cage; const BODIES = $0.BODIES; const headSurf = $2.headSurf; const hairSurf = $5.hairSurf; const hairShade = $5.hairShade; const PARTS = $16.PARTS; const round = $9.round; const press = $9.press; const addProp = $17.addProp;
// Turns a recipe (body, face, hair, list of garments) into one finished mesh at a level of detail.
//   lod 2: close-ups and the hero, 1: up to about 25 m, 0: the crowd in the distance








function forge(r, lod) {
  const s = new Surf(), body = r.body || 'man', b = BODIES[body]; const x = { body, b, k: b.h / 1.73, lod, info: {}, r, s, cage(f, level = lod, post, fit) { const M = fit && lod ? round(x, fit) : null, c = new Cage(); f(c); const q = c.surf(Math.max(0, level), post); if (M) press(q, M, (fit.gap ?? 0.004) * x.k); s.add(q); } };
  if (r.face !== null) s.add(headSurf(body, r.face || 'man', lod)); let shade = null; if (r.hair) { const h = hairSurf(body, r.hair, lod); if (lod === 2) shade = hairShade(body, h); s.add(h); }
  for (const [n, o] of r.wear || []) { const p = PARTS[n]; if (!p) { console.warn('people: no garment', n); continue; } p(x, o || {}); }
  if (r.hold) for (const n of [].concat(r.hold)) addProp(x, n);
  return { pack: s.pack(), shade };
}
// a prop alone, in the rest pose of a body
function forgeProp(name, body = 'man', lod = 2) { const s = new Surf(), b = BODIES[body], x = { body, b, k: b.h / 1.73, lod, info: {}, r: {}, s, cage(f, level = lod) { const c = new Cage(); f(c); s.add(c.surf(Math.max(0, level))); } }; const p = addProp(x, name); return p ? { pack: s.pack(), prop: p } : null; }

$18 = { forge: forge, forgeProp: forgeProp }; __reg["src/people/geo/forge.js"] = $18;
}
// ---- src/people/forge_work.js
{
const forge = $18.forge; const forgeProp = $18.forgeProp; const hairSurf = $5.hairSurf; const hairShade = $5.hairShade; const STRIDE = $1.STRIDE; const PSCALE = $1.PSCALE;
// Sculpts people away from the main thread, so that a new face in the street never stops the picture.
//   in  { id, kind: 'look' | 'prop' | 'shade', L, name, body, hair, lod }     out { id, pack } or { id, shade }
// lod -1 is the crowd in the distance: the lod 0 mesh with neighbouring points melted together.




function melt(d) {
  const src = new Uint8Array(d.vb), i16 = new Int16Array(d.vb), n = d.verts, S2 = STRIDE / 2, K = PSCALE / 32767, cell = new Map(), of = new Int32Array(n), sum = [];
  for (let i = 0; i < n; i++) {
    const m = src[i * STRIDE + 28], p = src[i * STRIDE + 29], s = m === 1 || m === 2 ? 0.03 : 0.052, x = i16[i * S2] * K, y = i16[i * S2 + 1] * K, z = i16[i * S2 + 2] * K;
    const key = `${m},${p},${Math.round(x / s)},${Math.round(y / s)},${Math.round(z / s)}`; let c = cell.get(key); if (c === undefined) { c = sum.length; cell.set(key, c); sum.push([0, 0, 0, 0, -1, 1e9]); } of[i] = c; const q = sum[c]; q[0] += x; q[1] += y; q[2] += z; q[3]++;
  }
  for (let i = 0; i < n; i++) { const q = sum[of[i]], e = (i16[i * S2] * K - q[0] / q[3]) ** 2 + (i16[i * S2 + 1] * K - q[1] / q[3]) ** 2 + (i16[i * S2 + 2] * K - q[2] / q[3]) ** 2; if (e < q[5]) { q[5] = e; q[4] = i; } }
  const vb = new Uint8Array(sum.length * STRIDE), out = [], seen = new Set(); sum.forEach((q, c) => vb.set(src.subarray(q[4] * STRIDE, (q[4] + 1) * STRIDE), c * STRIDE));
  for (let t = 0; t < d.ib.length; t += 3) { const a = of[d.ib[t]], b = of[d.ib[t + 1]], c = of[d.ib[t + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), k = lo === a ? `${a},${b},${c}` : lo === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); }
  return { ...d, vb: vb.buffer, ib: new Uint16Array(out), n: out.length, verts: sum.length };
}
function work(q) {
  if (q.kind === 'shade') return { id: q.id, shade: hairShade(q.body, hairSurf(q.body, q.hair, 2)) };
  const l = Math.max(0, q.lod), r = q.kind === 'prop' ? forgeProp(q.name, q.body, l) : forge(q.L, l === 2 ? 2 : l); let pack = r && r.pack; if (pack && q.lod < 0) pack = melt(pack); return { id: q.id, pack };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = (e) => { let r; try { r = work(e.data); } catch (err) { r = { id: e.data.id, err: String(err) }; } const T = []; if (r.pack) T.push(r.pack.vb, r.pack.ib.buffer); if (r.shade) T.push(r.shade.buffer); self.postMessage(r, T); };

$19 = { melt: melt, work: work }; __reg["src/people/forge_work.js"] = $19;
}
