// Walking, running, stairs, cycling. One gait function covers everything from an old man's shuffle to a sprint, so speeds blend without a seam.
import { CL, LOAD } from './pose.js';
const PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// table by speed (m/s for a 1.73 m man)
const V = [0, 0.8, 1.45, 2.2, 3.4, 5.6];
const tab = (T, v) => { let i = 0; while (i < V.length - 2 && v > V[i + 1]) i++; return lerp(T[i], T[i + 1], sat((v - V[i]) / (V[i + 1] - V[i]))); };
const G = {
  S: [0.66, 0.98, 1.36, 1.74, 2.30, 3.25],      // length of a full cycle (two steps)
  duty: [0.72, 0.67, 0.615, 0.50, 0.35, 0.265], // share of the cycle a foot is on the ground
  drop: [0.012, 0.03, 0.044, 0.056, 0.066, 0.072], bob: [0.006, 0.014, 0.024, 0.030, 0.040, 0.044], late: [0, 0, 0.01, 0.08, 0.19, 0.16],
  yaw: [0.03, 0.07, 0.11, 0.13, 0.15, 0.18], list: [0.02, 0.045, 0.062, 0.06, 0.055, 0.05], sway: [0.02, 0.024, 0.021, 0.016, 0.012, 0.008], lean: [0.0, 0.015, 0.035, 0.075, 0.13, 0.20],
  arm: [0.05, 0.18, 0.36, 0.5, 0.62, 0.86], elb: [0.2, 0.24, 0.30, 0.65, 1.35, 1.52], elbA: [0.04, 0.12, 0.30, 0.42, 0.42, 0.36], lift: [0.03, 0.045, 0.06, 0.09, 0.17, 0.27], kick: [0.3, 0.62, 0.86, 1.05, 1.3, 1.62], heel: [0.1, 0.22, 0.34, 0.26, 0.10, 0.02], in: [0.0, 0.02, 0.034, 0.045, 0.056, 0.064], front: [0.46, 0.46, 0.455, 0.44, 0.40, 0.375],
};
export const strideOf = (v, k = 1) => tab(G.S, v) * k;
// style: small multipliers that make a person: stride, bounce, arms, sway, hip, stoop, width, knees, elbow, still (upper body quiet)
const D = { stride: 1, bounce: 1, arms: 1, sway: 1, hip: 1, stoop: 0, width: 0, crouch: 0, still: 0, lean: 0, head: 0, armOut: 0.07 };
export const WALKS = {
  hero: { bounce: 1.05, arms: 0.95, hip: 0.9 }, man: {}, brisk: { arms: 1.1, lean: 0.03 }, lazy: { sway: 1.4, bounce: 1.2, arms: 0.8, lean: -0.03, width: 0.02 }, heavy: { stride: 0.93, sway: 1.9, bounce: 0.8, width: 0.055, arms: 0.8, lean: -0.05, armOut: 0.2, hip: 0.8 },
  woman: { stride: 0.95, hip: 1.45, sway: 1.15, width: -0.018, arms: 0.8, bounce: 0.85, armOut: 0.10 }, sari: { stride: 0.82, hip: 1.2, sway: 1.1, width: -0.02, arms: 0.62, bounce: 0.75, armOut: 0.10 }, child: { bounce: 1.7, arms: 1.35, hip: 0.9, armOut: 0.16, stride: 1.05 },
  old: { stride: 0.72, bounce: 0.6, arms: 0.5, stoop: 0.30, crouch: 0.035, width: 0.03, sway: 1.3, hip: 0.6, armOut: 0.12, head: -0.22 }, load: { stride: 0.82, bounce: 0.35, arms: 0, still: 0.75, crouch: 0.03, width: 0.02, lean: 0.02, hip: 0.8 },
};
const O = { ...D };
export function gait(K, ph, v, st = D) {
  for (const k in D) O[k] = st[k] ?? D[k]; const k = K.k, S = tab(G.S, v) * O.stride, du = tab(G.duty, v), cy = PI2 * ph, still = 1 - O.still;
  const bob = tab(G.bob, v) * O.bounce, late = tab(G.late, v), y = -tab(G.drop, v) - O.crouch - bob * cos(2 * cy - 2 * PI2 * late); const yaw = -tab(G.yaw, v) * O.hip * cos(cy), list = tab(G.list, v) * O.hip * cos(cy - 1.25), lean = tab(G.lean, v) + O.lean, sway = tab(G.sway, v) * O.sway * cos(cy - 1.9);
  K.hips(sway, y, 0, lean * 0.45 + O.stoop * 0.15, yaw, list);
  const nod = 0.02 * O.bounce * cos(2 * cy - 0.9), tw = -yaw * 1.75 * still; K.spine(lean * 0.3 + O.stoop * 0.42 + nod * 0.5, tw * 0.45, -list * 0.55, lean * 0.25 + O.stoop * 0.43 - nod * 0.4, tw * 0.55, -list * 0.5 - sway * 0.8 * (v < 2 ? 1 : 0.4)); const tot = lean + O.stoop; K.head(-tot * 0.85 + O.head * 0.3 + 0.03 - nod * 0.6, -(yaw + tw) * 0.95, sway * 0.5);
  for (let s = 0; s < 2; s++) {
    let u = ph + s * 0.5; u -= Math.floor(u); const z0 = S * du * tab(G.front, v), z1 = z0 - S * du, inn = -tab(G.in, v) + O.width, hs = tab(G.heel, v), kk = tab(G.kick, v) * (0.75 + 0.25 * O.stride), lift = tab(G.lift, v) * (0.6 + 0.4 * O.stride); let z, yy = 0, p;
    if (u < du) { const q = u / du; z = z0 + (z1 - z0) * q; p = hs * (1 - sm(0, 0.17, q)) - kk * 0.78 * Math.pow(sm(0.55, 1.08, q), 1.35) * 1.28; }
    else { const q = (u - du) / (1 - du), q2 = q * q, q3 = q2 * q, m = -S * (1 - du) * 0.75; z = (2 * q3 - 3 * q2 + 1) * z1 + (q3 - 2 * q2 + q) * m + (-2 * q3 + 3 * q2) * z0 + (q3 - q2) * m; const run = sm(1.8, 3.6, v); yy = lift * Math.pow(sin(Math.PI * Math.pow(q, lerp(0.72, 0.62, run))), 1.25) * (1 - q * q * 0.25); const e = kk * 0.78 * Math.pow(sm(0.55, 1.08, 1), 1.35) * 1.28; p = q < 0.62 ? -lerp(e, 0, sm(0.1, 0.62, q)) - kk * 0.55 * run * sin(Math.PI * sat(q / 0.62)) : hs * sm(0.62, 0.95, q); }
    K.foot(s, inn * (1 - 0.2 * Math.abs(z)), yy, z, p, 0.06 + O.width);
    // Arms swing against the legs, a little late. Walking: long loose arms. Running: elbows at a right angle that drive back and out, so the forearm passes beside the shirt and the fist
    // travels from the hip pocket to the breastbone, never through the body and never up to the chin.
    const a = -cos(cy - 0.22 + s * Math.PI), A = tab(G.arm, v) * O.arms, f = 0.5 + 0.5 * a, lag = -cos(cy - 0.75 + s * Math.PI), r = sm(2.0, 3.3, v), h = lerp(0.74, 1, sm(3.2, 5.6, v)) * (0.5 + 0.5 * O.arms), pass = Math.max(0, sin(cy - 0.22 + s * Math.PI));
    const swing = lerp(A * a * (a > 0 ? 1.05 : 0.85) + 0.02 + lean * 0.2, (a > 0 ? 0.46 : 1.0) * h * a - 0.02, r), out = O.armOut + lerp(0.03 * f, lerp(0.30, 0.10, f), r), twist = lerp(0.06 + 0.10 * f, lerp(-0.14, 0.40, sm(0.1, 1, f)), r);
    const bend = lerp(tab(G.elb, v) + tab(G.elbA, v) * f * (0.4 + 0.6 * O.arms), 1.50 + 0.22 * sm(0.4, 1, f) - 0.16 * pass, r);
    K.fk(s, swing, out, twist, bend, lerp(0.05 - lag * 0.10 * sat(A * 2), 0.06 - lag * 0.10, r), lerp(0.12, 0.05, r)); K.fingers(s, lerp(0.42 - lag * 0.06, 1.18, r), lerp(0.4, 1.25, r), lerp(0.15, 0.62, r)); k[CL + s * 2 + 1] = a * lerp(A * 0.10, 0.16 * h, r); k[CL + s * 2] = 0.01 * cos(2 * cy);
  }
  return K;
}
// Going up or down steps of about 16 cm; ph is one cycle of two steps, dir +1 up, -1 down
export function stairs(K, ph, dir) {
  const cy = PI2 * ph; K.hips(0.022 * cos(cy - 1.9), -0.055 - 0.03 * cos(2 * cy - (dir > 0 ? 2.6 : 0.6)), dir > 0 ? 0.03 : -0.02, dir > 0 ? 0.13 : 0.02, -0.07 * cos(cy), 0.05 * cos(cy - 1.2)); K.spine(dir > 0 ? 0.1 : 0.04, 0.06 * cos(cy), -0.03 * cos(cy - 1.2)); K.head(dir > 0 ? -0.12 : 0.16, 0, 0);
  for (let s = 0; s < 2; s++) { let u = ph + s * 0.5; u -= Math.floor(u); const du = 0.6, S = 0.62; let z, y, p; const rise = 0.17 * dir; if (u < du) { const q = u / du; z = 0.17 - S * du * q; y = rise * (0.5 - q) * 1.0; p = dir > 0 ? -0.5 * sm(0.6, 1, q) : -0.25 * (1 - sm(0, 0.2, q)) - 0.45 * sm(0.55, 1, q); } else { const q = (u - du) / (1 - du); z = lerp(0.17 - S * du, 0.17, sm(0, 1, q)); y = lerp(-rise * 0.5, rise * 0.5, sm(0, 0.85, q)) + 0.13 * sin(Math.PI * Math.pow(q, 0.8)); p = dir > 0 ? -0.5 * (1 - sm(0, 0.5, q)) + 0.1 * sm(0.5, 1, q) : lerp(-0.45, -0.25, q); } K.foot(s, -0.03, y, z, p, 0.05); const a = -cos(cy - 0.2 + s * Math.PI); K.fk(s, 0.24 * a + 0.05, 0.09, 0.2, 0.42 + 0.2 * a, 0.05, 0.1); K.fingers(s, 0.4, 0.4, 0.15); }
  return K;
}
// Pedalling: feet run round the crank, hands on the bars (positions in metres from the hips' ground point)
// On a bicycle. ph turns the crank forwards. o.steer turn of the bars, o.up 0..1 out of the saddle, o.foot 0..1 left foot on the ground
const FREE = {};
export function pedal(K, ph, o) {
  o = o || FREE; const cy = PI2 * ph, r = 0.165, up = o.up || 0, dn = o.foot || 0, st = o.steer || 0, sw = 0.012 + 0.03 * up; K.hips(sw * sin(cy) + 0.035 * dn, 0.012 + 0.085 * up - 0.03 * dn, -0.13 + 0.13 * up, 0.24 + 0.12 * up, 0.02 * sin(cy), 0.03 * sin(cy) + 0.05 * up * sin(cy)); K.spine(0.2 + 0.06 * up, 0.1 * st, -0.02 * sin(cy), 0.12, 0.12 * st, -0.012 * sin(cy)); K.head(-0.42 - 0.1 * up, 0.22 * st, 0);
  for (let s = 0; s < 2; s++) { const a = cy + s * Math.PI, g = s ? 0 : dn, sd = s ? -1 : 1, cs = cos(st), sn = sin(st), X = sd * 0.262, Z = -0.135; K.foot(s, 0.022 + 0.13 * g, (0.285 - r * cos(a)) * (1 - g), (0.07 - r * sin(a)) * (1 - g) + 0.1 * g, (-0.1 + 0.2 * sin(a + 0.6)) * (1 - g), 0.02 + 0.2 * g); K.ik(s, X * cs + Z * sn, 1.038, 0.49 - X * sn + Z * cs, { space: 1, elbow: [0.85, -0.55, -0.45], fing: [0, -0.2, 1], palm: [0, -1, -0.15] }); K.fingers(s, 1.25, 1.1, 0.7); } // the wrists stand behind the grips and turn with the bars
  return K;
}
void LOAD;
