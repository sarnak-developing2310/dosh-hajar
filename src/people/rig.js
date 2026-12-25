// The skeleton: names, parents and rest positions for each body, plus forward kinematics.
// Rest pose: facing +z, left side at +x, arms lowered to an A (38 degrees from hanging).
// Every bone's rest rotation is identity, so a local rotation is always about the model's own x (left), y (up), z (front).
export const NAMES = [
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
export const B = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const NB = NAMES.length;                   // 48
const PAR = {
  root: null, hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck',
  clavL: 'chest', armL: 'clavL', foreL: 'armL', twistL: 'foreL', handL: 'twistL', fingL: 'handL', tipL: 'fingL', thumbL: 'handL',
  clavR: 'chest', armR: 'clavR', foreR: 'armR', twistR: 'foreR', handR: 'twistR', fingR: 'handR', tipR: 'fingR', thumbR: 'handR',
  thighL: 'hips', shinL: 'thighL', footL: 'shinL', toeL: 'footL', thighR: 'hips', shinR: 'thighR', footR: 'shinR', toeR: 'footR',
  hairB: 'head', hairE: 'hairB', hairL: 'head', hairR: 'head', skF: 'hips', skB: 'hips', skL: 'hips', skR: 'hips',
  pal1: 'chest', pal2: 'pal1', pal3: 'pal2', tailL: 'spine', tailR: 'spine', tailB: 'spine', bag: 'hips', propR: 'handR', propL: 'handL', spare: 'root',
};
export const PARENT = NAMES.map((n) => (PAR[n] ? B[PAR[n]] : -1));

export const ARM_A = (38 * Math.PI) / 180;        // rest angle of the arms away from hanging
const S = Math.sin(ARM_A), C = Math.cos(ARM_A);

// Body measures in metres. Heights are for the bare body; `hd` is the head height, chin to crown.
export const BODIES = {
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
export const baseOf = (n) => BODIES[n].base || n;
export const female = (b) => b === BODIES.woman || b.base === 'woman';

// Rest positions of every joint for one body: Float32Array(NB * 3)
export function restOf(b) {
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
export function fk(rest, q, t, out, o = 0, world = null) {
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
export const identityPose = () => { const q = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) q[i * 4 + 3] = 1; return { q, t: new Float32Array(NB * 3) }; };
