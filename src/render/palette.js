// The colour script of the city: every colour of sky, light, shade, haze, cloud and water for each moment of the day
// and each kind of weather. Colours are written as they should appear on the screen (sRGB); toScene() undoes the tone
// curve and the exposure so the renderer can light with them. Neighbouring moments are meant to differ clearly.
import { clamp, sat, smooth, DEG } from '../core/math.js';

// ------------------------------------------------------------------ moments of the day
// away / sun : sky colours looking away from and towards the sun, at 0, 5.6, 22.5, 50.6 and 90 degrees above the horizon
// key  : direct light colour and strength (what a white wall facing it adds on screen)   edge : glow where light meets shade
// amb  : light in the shade from above, from the sun's side, from the other side, bounced from below (on white)
// cloud: lit, body, shade, base, rim   high : thin high cloud   deck : closed cloud at the horizon, half way, overhead
// fog  : near haze, far haze   water : deep, shallow   glow : close round the sun, wide round the sun, twilight arch, belt opposite
const KEYS = {
  night: {
    away: ['#33416f', '#27376b', '#1b2b5e', '#131f4e', '#0d1741'], sun: ['#36436f', '#29386a', '#1c2b5d', '#131f4d', '#0d1741'],
    key: ['#8fb0ee', 0.055], edge: ['#6fa0c8', 0.2], amb: ['#22356e', '#24325f', '#1f2f61', '#2c2a4c'],
    cloud: ['#44598f', '#2f4279', '#213162', '#2e3560', '#8ba6dc'], high: ['#3f5188', 0.35], deck: ['#3f4679', '#283062', '#1a2350'],
    fog: ['#25356a', '#33416f'], water: ['#0f1f45', '#1c3560'], glow: ['#000000', '#000000', '#000000', '#000000'], g: [0, 0, 0, 0],
    ev: 3.3, stars: 1, lamp: 1, grade: { sat: 1.06, con: 1.05, lift: '#0a1230', gain: '#fff4e6' }, haze: 1.3, bloom: 1.25, sunside: 1.5, mist: 0.2,
  },
  moon: {
    away: ['#46639a', '#365690', '#254681', '#19356e', '#11285b'], sun: ['#4a679c', '#385891', '#264781', '#1a366f', '#11285b'],
    key: ['#a9c8ff', 0.17], edge: ['#7fc0e0', 0.25], amb: ['#2d4c8e', '#2c4680', '#26407c', '#2c3660'],
    cloud: ['#8fabde', '#5a78b6', '#2f4a86', '#2a3f78', '#d6e6ff'], high: ['#6f8cc4', 0.5], deck: ['#4d5a86', '#364675', '#283a69'],
    fog: ['#2f4c88', '#46639a'], water: ['#12305e', '#25507f'], glow: ['#bcd2ff', '#5f7fc0', '#000000', '#000000'], g: [0.4, 0.3, 0, 0],
    ev: 3.0, stars: 0.62, lamp: 1, grade: { sat: 1.05, con: 1.05, lift: '#08142f', gain: '#f4f4ff' }, haze: 1.3, bloom: 1.2, sunside: 1.6, mist: 0.3,
  },
  predawn: {
    away: ['#5b6298', '#53609a', '#3f5291', '#2b3f7f', '#1d2e6b'], sun: ['#f2a066', '#d07c80', '#74649f', '#3a4c93', '#223475'],
    key: ['#f08e84', 0.13], edge: ['#ff8a70', 0.35], amb: ['#4a5a9c', '#8c6a90', '#40508f', '#4b4a78'],
    cloud: ['#f0a08c', '#b27f9f', '#5f679f', '#4a5590', '#ffc39c'], high: ['#e58f92', 0.75], deck: ['#767a9d', '#59628e', '#454f7f'],
    fog: ['#5a669f', '#8f7aa0'], water: ['#2a3f74', '#56679c'], glow: ['#ff9c66', '#b06a80', '#ff9450', '#6f6aa6'], g: [0, 0.16, 0.42, 0.2],
    ev: 1.25, stars: 0.35, lamp: 0.95, grade: { sat: 1.08, con: 1.02, lift: '#10183c', gain: '#fff2ea' }, haze: 1.5, bloom: 1.15, sunside: 2.6, mist: 0.6,
  },
  dawn: {
    away: ['#a7a6d8', '#c9b0d6', '#9da9e2', '#6896de', '#4479c9'], sun: ['#ffe09a', '#ffc094', '#dcaed0', '#86a0e0', '#4a7ccc'],
    key: ['#ffab78', 0.72], edge: ['#ff7f5c', 0.5], amb: ['#8890c9', '#d1a1ae', '#8689bd', '#a7848c'],
    cloud: ['#ffdcb0', '#f8b4a8', '#a796cb', '#8482be', '#fff0cc'], high: ['#ffc1a6', 1], deck: ['#d3bab8', '#aaa3ba', '#868fae'],
    fog: ['#a49fd0', '#efc0b8'], water: ['#5a6fae', '#a0a0cc'], glow: ['#ffe0a0', '#ff9f74', '#ffb060', '#f2a0b8'], g: [1.0, 0.34, 0.45, 0.45],
    ev: 0.55, stars: 0.0, lamp: 0.35, grade: { sat: 1.08, con: 1.06, lift: '#1b1c44', gain: '#fff3ea' }, haze: 1.15, bloom: 1.1, sunside: 3.0, mist: 0.72,
  },
  early: {
    away: ['#dbe3f3', '#bddaf6', '#92c5f5', '#64a8ee', '#4a8add'], sun: ['#ffeaa8', '#ffe3bc', '#dfe0ec', '#9cc6f4', '#5a94e0'],
    key: ['#ffd090', 1.14], edge: ['#ff8c52', 0.5], amb: ['#96a2cd', '#cbb1b6', '#9094c0', '#bd9b7f'],
    cloud: ['#fff0d2', '#f9ddd0', '#b0aed9', '#9297cb', '#fff8e2'], high: ['#fff0dc', 0.9], deck: ['#e0d6cb', '#bcbecb', '#949fba'],
    fog: ['#a9b6e2', '#f0d9c2'], water: ['#5a86b4', '#9fbcd8'], glow: ['#fff0c4', '#ffcf90', '#ffd690', '#e0c0d0'], g: [1.0, 0.3, 0.2, 0.18],
    ev: 0.36, stars: 0, lamp: 0, grade: { sat: 1.07, con: 1.02, lift: '#1a2148', gain: '#fffaf0' }, haze: 1.3, bloom: 1.05, sunside: 2.6, mist: 0.45,
  },
  morning: {
    away: ['#dcf1f8', '#b6e2f9', '#7cc2f5', '#4a9ae6', '#3478cf'], sun: ['#f5f9f5', '#dff1f8', '#a6d6f7', '#66abea', '#3f84d8'],
    key: ['#fff0cc', 1.26], edge: ['#ff9c5c', 0.40], amb: ['#98abd4', '#aab4da', '#8a99c6', '#c4b398'],
    cloud: ['#fffcf2', '#f1f2fa', '#aebce4', '#8fa0d6', '#ffffff'], high: ['#f7fbff', 0.8], deck: ['#dce4e8', '#bac7d2', '#98a8bc'],
    fog: ['#9dbbe8', '#d3e8f2'], water: ['#3f86a8', '#86c0d4'], glow: ['#fffbe6', '#fff0c8', '#ffffff', '#ffffff'], g: [0.9, 0.2, 0, 0],
    ev: 0.29, stars: 0, lamp: 0, grade: { sat: 1.07, con: 1.03, lift: '#18224a', gain: '#fffdf6' }, haze: 1.8, bloom: 1.0, sunside: 2.0,
  },
  noon: {
    away: ['#d6f2f6', '#a8e2f6', '#66bbf1', '#378ce0', '#2a6fcb'], sun: ['#ecf9f8', '#c9eef8', '#84cbf4', '#4a9be6', '#317bd2'],
    key: ['#fff4dc', 1.34], edge: ['#ffa566', 0.36], amb: ['#96add8', '#a4aeda', '#8b9acb', '#c9bb9e'],
    cloud: ['#ffffff', '#f2f5fc', '#a4b4e4', '#8495d2', '#ffffff'], high: ['#ffffff', 0.7], deck: ['#e0e7e9', '#bfcad3', '#9cabbd'],
    fog: ['#90b8ec', '#c8e8f2'], water: ['#2f7f98', '#74bccb'], glow: ['#fffdf0', '#f6fbf0', '#ffffff', '#ffffff'], g: [0.85, 0.16, 0, 0],
    ev: 0.27, stars: 0, lamp: 0, grade: { sat: 1.08, con: 1.04, lift: '#17234e', gain: '#fffefa' }, haze: 1.5, bloom: 0.95, sunside: 2.2,
  },
  afternoon: {
    away: ['#d9eaf2', '#b2d9f5', '#72b0ec', '#4486da', '#346cc4'], sun: ['#fdf3d6', '#f4f0e2', '#b8d8f2', '#6aa4e6', '#4278cd'],
    key: ['#ffe6b4', 1.32], edge: ['#ff9450', 0.42], amb: ['#96a4cd', '#b6b1d1', '#8a93c0', '#c9ae8e'],
    cloud: ['#fff8e6', '#f6ecea', '#abb2de', '#8a93cd', '#fffef4'], high: ['#fff8ea', 0.8], deck: ['#e0ddd4', '#bcc1cb', '#989fb6'],
    fog: ['#9db4e2', '#e2e2d8'], water: ['#3c7c9c', '#8abccb'], glow: ['#fff6d2', '#ffe6ae', '#ffffff', '#ffffff'], g: [0.95, 0.24, 0, 0],
    ev: 0.29, stars: 0, lamp: 0, grade: { sat: 1.07, con: 1.04, lift: '#1a224a', gain: '#fffbf2' }, haze: 1.7, bloom: 1.0, sunside: 1.9,
  },
  late: {
    away: ['#c4cdea', '#a2bfec', '#80b0ea', '#568edc', '#3f70c6'], sun: ['#ffe07c', '#ffcf86', '#efc8c0', '#86a8e4', '#3a6cc2'],
    key: ['#ffc46c', 1.26], edge: ['#ff7a3c', 0.46], amb: ['#9293b2', '#d3aa98', '#8885a5', '#c1956f'],
    cloud: ['#ffe9ba', '#fccfae', '#aaa0cd', '#868abf', '#fff6d0'], high: ['#ffe2b4', 0.95], deck: ['#e2cfb8', '#bab2bb', '#9095ae'],
    fog: ['#a8abd6', '#f8cf9e'], water: ['#5a7ba8', '#b4b0b8'], glow: ['#fff0b4', '#ffc070', '#ffcc78', '#d8b8d4'], g: [1.05, 0.38, 0.22, 0.25],
    ev: 0.36, stars: 0, lamp: 0, grade: { sat: 1.08, con: 1.07, lift: '#1f1f48', gain: '#fff8ec' }, haze: 1.45, bloom: 1.05, sunside: 2.8, mist: 0,
  },
  sunset: {
    away: ['#8a86c4', '#b78fc6', '#7f8bd0', '#4c6cc0', '#304ea4'], sun: ['#ffc452', '#ff8c42', '#d9668c', '#6f64b6', '#3a5ab0'],
    key: ['#ff9048', 0.92], edge: ['#ff5a34', 0.46], amb: ['#857fa2', '#d99385', '#736f94', '#926a7a'],
    cloud: ['#ffc276', '#fa8c66', '#9a72ae', '#6860a2', '#ffe9a4'], high: ['#ff9c74', 1.05], deck: ['#dfa08a', '#ab829a', '#73699a'],
    fog: ['#857bba', '#f0905e'], water: ['#46559a', '#b9808e'], glow: ['#ffe28c', '#ff8444', '#ff7c34', '#e88cb0'], g: [1.1, 0.5, 0.55, 0.5],
    ev: 0.52, stars: 0, lamp: 0.35, grade: { sat: 1.06, con: 1.08, lift: '#221a48', gain: '#fff2e4' }, haze: 1.45, bloom: 1.1, sunside: 3.2, mist: 0,
  },
  godhuli: {
    away: ['#4c5796', '#6f6aa8', '#5a66ae', '#3b509a', '#273f84'], sun: ['#ff9238', '#f0604a', '#a64f8a', '#524c9b', '#2c428a'],
    key: ['#f4746a', 0.2], edge: ['#ff5c50', 0.4], amb: ['#666c96', '#b07482', '#585f8e', '#665c74'],
    cloud: ['#ff9c58', '#dd5e74', '#6a5298', '#454786', '#ffc078'], high: ['#f8706a', 1.1], deck: ['#a8748a', '#705f90', '#4b4c80'],
    fog: ['#5a62a2', '#d46f70'], water: ['#33427e', '#a2607e'], glow: ['#ffb060', '#e05a50', '#ff7030', '#a06aa0'], g: [0, 0.3, 0.75, 0.32],
    ev: 1.0, stars: 0.12, lamp: 0.85, grade: { sat: 1.02, con: 1.06, lift: '#1a1846', gain: '#fff0e8' }, haze: 1.45, bloom: 1.2, sunside: 2.6, mist: 0.12,
  },
  blue: {
    away: ['#3b5796', '#30509a', '#24458c', '#1a3678', '#142a66'], sun: ['#d8747a', '#805f9a', '#38509a', '#214084', '#16306e'],
    key: ['#9a86d0', 0.075], edge: ['#a070c0', 0.25], amb: ['#334e92', '#584f8a', '#2a4484', '#33386a'],
    cloud: ['#a07ab4', '#5a62a2', '#34488a', '#2c3d7a', '#e0a0b4'], high: ['#7a6cb0', 0.8], deck: ['#4d5684', '#3a4476', '#2b3767'],
    fog: ['#30498c', '#5f5c96'], water: ['#1b346c', '#3f5690'], glow: ['#000000', '#7a4c80', '#d0607a', '#4a5a9c'], g: [0, 0.14, 0.34, 0.12],
    ev: 2.0, stars: 0.5, lamp: 1, grade: { sat: 1.1, con: 1.04, lift: '#0e1640', gain: '#fff2ea' }, haze: 1.35, bloom: 1.25, sunside: 2.3, mist: 0.18,
  },
};
// Sun height in degrees at which each moment is at its fullest, before and after midday
const AM = [[-17, 'night'], [-8.5, 'predawn'], [-0.6, 'dawn'], [7, 'early'], [25, 'morning'], [50, 'noon']];
const PM = [[-16, 'night'], [-8.6, 'blue'], [-3.4, 'godhuli'], [2.2, 'sunset'], [13, 'late'], [33, 'afternoon'], [52, 'noon']];

// ------------------------------------------------------------------ weather
// How much of the sky each kind of cloud takes, 0..1: [cumulus, great towers, cirrus, mackerel, closed cloud].
// The sim says it in numbers (env.clouds = {cu, tw, ci, ma, ov}); this table serves tests, menus and forced weather by name.
export const SKIES = {
  clear: [0.12, 0.10, 0.20, 0.10, 0], blue: [0.24, 0.08, 0.10, 0.05, 0], cotton: [0.55, 0.16, 0.10, 0.10, 0], fair: [0.42, 0.30, 0.22, 0.15, 0], cumulus: [0.50, 0.55, 0.12, 0.10, 0], cloudy: [0.55, 0.6, 0.2, 0.2, 0.22],
  build: [0.55, 0.60, 0.16, 0.05, 0.02], towers: [0.46, 1.0, 0.20, 0, 0.03], anvil: [0.25, 1.0, 0.30, 0, 0.42], gust: [0.2, 0.9, 0.1, 0, 0.62], shower: [0.14, 0.8, 0, 0, 0.72], burst: [0, 0.8, 0, 0, 0.97], steady: [0, 0.1, 0, 0, 0.97], rain: [0, 0.1, 0, 0, 0.97], drizzle: [0.05, 0, 0, 0, 0.9], storm: [0, 0.9, 0, 0, 1],
  sunshower: [0.45, 0.6, 0.05, 0.1, 0.05], overcast: [0.08, 0, 0, 0.1, 0.9], racing: [0.2, 0, 0, 0, 0.82], broken: [0.5, 0.25, 0.18, 0.3, 0.3], washed: [0.36, 0.55, 0.32, 0.25, 0.02], veil: [0.06, 0.05, 0.95, 0.2, 0.14], tails: [0.12, 0.12, 0.75, 0.35, 0], glare: [0.18, 0.1, 0.3, 0, 0], haze: [0.12, 0.1, 0.15, 0, 0], mist: [0.04, 0, 0.1, 0, 0],
  night: [0.14, 0.15, 0.12, 0.1, 0], stars: [0.05, 0.1, 0.04, 0, 0], moon: [0.18, 0.15, 0.25, 0.3, 0], flicker: [0.18, 0.7, 0.15, 0, 0],
};
const ALIAS = { monsoon: 'rain', showers: 'shower', heavy: 'burst', afterrain: 'washed', sunny: 'clear', partly: 'fair', fog: 'mist', hazy: 'haze', thunder: 'storm', thunderstorm: 'storm', grey: 'overcast' };

// ------------------------------------------------------------------ colour helpers
const s2l = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const l2s = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
export const lin = (h) => [1, 3, 5].map((i) => s2l(parseInt(h.slice(i, i + 2), 16) / 255));
export const css = (c) => '#' + c.map((x) => Math.round(255 * l2s(sat(x))).toString(16).padStart(2, '0')).join('');
// The film curve: straight up to KNEE, then a soft shoulder that keeps the hue. GLSL twin: filmCurve() in glsl/common.js
export const KNEE = 0.72;
export const invTone = (c) => { const p = Math.min(0.965, Math.max(c[0], c[1], c[2])); if (p <= KNEE) return c.slice(); const d = 1 - KNEE, q = (d * d) / (1 - p) - d + KNEE, k = q / Math.max(c[0], c[1], c[2]); return [c[0] * k, c[1] * k, c[2] * k]; };
// blending happens in OKLab so that orange to indigo passes through rose, not through mud
const toLab = (c) => { const l = Math.cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]), m = Math.cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]), s = Math.cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };

// Every colour of a moment in one flat list, so that a blend is one short loop
const NAMES = ['a0', 'a1', 'a2', 'a3', 'a4', 's0', 's1', 's2', 's3', 's4', 'key', 'edge', 'ambU', 'ambS', 'ambA', 'ambD', 'lit', 'body', 'shade', 'base', 'rim', 'high', 'dk0', 'dk1', 'dk2', 'fogN', 'fogF', 'watD', 'watS', 'gT', 'gW', 'gA', 'gB', 'lift', 'gain'];
const NUMS = ['keyS', 'edgeS', 'highS', 'gTs', 'gWs', 'gAs', 'gBs', 'ev', 'stars', 'lamp', 'gsat', 'gcon', 'hazeK', 'bloom', 'side', 'mist'];
const IX = Object.fromEntries(NAMES.map((n, i) => [n, i * 3])), NX = Object.fromEntries(NUMS.map((n, i) => [n, i]));
const PACK = {};
for (const k in KEYS) {
  const q = KEYS[k]; const cols = [...q.away, ...q.sun, q.key[0], q.edge[0], ...q.amb, ...q.cloud, q.high[0], ...q.deck, ...q.fog, ...q.water, ...q.glow, q.grade.lift, q.grade.gain];
  PACK[k] = { c: new Float32Array(cols.flatMap((h) => toLab(lin(h)))), n: new Float32Array([q.key[1], q.edge[1], q.high[1], ...q.g, Math.log2(q.ev), q.stars, q.lamp, q.grade.sat, q.grade.con, q.haze, q.bloom, q.sunside, q.mist || 0]) };
}

// ------------------------------------------------------------------ the blend
const pick = (T, el) => { if (el <= T[0][0]) return [T[0][1], T[0][1], 0]; for (let i = 1; i < T.length; i++) if (el < T[i][0]) { const t = (el - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return [T[i - 1][1], T[i][1], t * t * (3 - 2 * t) * 0.6 + t * 0.4]; } const l = T[T.length - 1][1]; return [l, l, 0]; };

export class Palette {
  constructor() { this.lab = new Float32Array(NAMES.length * 3); this.c = new Float32Array(NAMES.length * 3); this.n = new Float32Array(NUMS.length); this.w = { cum: 0.2, tow: 0.1, cir: 0.2, mac: 0.1, deck: 0, cool: 0, dust: 0, rain: 0, storm: 0 }; this.fresh = true; }
  // cloud amounts for this moment: from the sim's numbers, else by name, else guessed from cover and rain
  sky(env) {
    const q = env.force ? null : env.clouds; if (q) return Array.isArray(q) ? [q[0], q[1], q[2], q[4] ?? q[2] * 0.4, q[3]] : [q.cu ?? 0.2, q.tw ?? 0, q.ci ?? 0, q.ma ?? (q.ci || 0) * 0.35, q.ov ?? 0]; const k = env.force || env.kind || env.weather, S = SKIES[k] || SKIES[ALIAS[k]]; if (S) return S;
    const c = env.cloud || 0, r = env.rain || 0; return r > 0.05 || c > 0.84 ? [0.1, 0.2 * r, 0, 0, Math.max(c, 0.85)] : [c, sat(c * 1.6 - 0.4), 0.25, 0.1, smooth(0.62, 0.84, c) * 0.6];
  }
  // env.sun (true direction, x east y up z south), moonTrue, moonLit, weather numbers; dt real seconds.
  // Fills this.c (display-linear colours), this.n (numbers) and this.w (weather, eased).
  update(env, dt) {
    const S = this.sky(env), w = this.w, k = this.fresh || env.jump ? 1 : 1 - Math.exp(-dt * 0.5 * Math.min(20, env.lapse || 1)); const go = (f, v) => { w[f] += (v - w[f]) * k; }; go('cum', S[0]); go('tow', S[1]); go('cir', S[2]); go('mac', S[3]); go('deck', S[4]); go('rain', env.rain || 0); go('storm', env.storm || 0); go('dust', smooth(0.00012, 0.00027, env.haze || 0)); w.cool = sat(Math.max(w.storm, w.rain * 0.7) * (0.35 + w.deck) * 1.05); this.fresh = false;
    const s = env.sun, el = Math.asin(clamp(s[1], -1, 1)) / DEG, am = s[0] > 0; const [a, b, t] = pick(am ? AM : PM, el); const A = PACK[a], B = PACK[b], C = this.lab, N = this.n; for (let i = 0; i < C.length; i++) C[i] = A.c[i] + (B.c[i] - A.c[i]) * t; for (let i = 0; i < N.length; i++) N[i] = A.n[i] + (B.n[i] - A.n[i]) * t;
    // moonlight takes over the deep night
    const md = env.moonTrue || env.moon, mf = env.moonLit ?? 0.8; const mo = (this.moonlit = sat(mf * 1.15 - 0.1) * smooth(-0.02, 0.25, md ? md[1] : 0) * smooth(-9, -15, el) * (1 - 0.8 * smooth(0.3, 0.9, w.deck))); if (mo > 0) { const M = PACK.moon; for (let i = 0; i < C.length; i++) C[i] += (M.c[i] - C[i]) * mo; for (let i = 0; i < N.length; i++) N[i] += (M.n[i] - N[i]) * mo; }
    const c = this.c; for (let i = 0; i < C.length; i += 3) { const L = C[i], p = C[i + 1], q = C[i + 2]; const l = (L + 0.3963377774 * p + 0.2158037573 * q) ** 3, m = (L - 0.1055613458 * p - 0.0638541728 * q) ** 3, z = (L - 0.0894841775 * p - 1.291485548 * q) ** 3; c[i] = Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * z); c[i + 1] = Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * z); c[i + 2] = Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * z); }
    this.el = el; this.from = a; this.to = b; this.t = t; this.weather(w, el); return this;
  }
  // weather reshapes the clear-sky colours
  weather(w, el) {
    const c = this.c, d = w.deck, day = smooth(-6, 8, el); const mixc = (n, r, g, b, k) => { const i = IX[n]; c[i] += (r - c[i]) * k; c[i + 1] += (g - c[i + 1]) * k; c[i + 2] += (b - c[i + 2]) * k; }; const g3 = (n) => [c[IX[n]], c[IX[n] + 1], c[IX[n] + 2]]; const toward = (n, m, k) => { const q = g3(m); mixc(n, q[0], q[1], q[2], k); };
    // storm slate: darker, slightly green below and violet above
    if (w.cool > 0) { const k = w.cool; const st = w.storm; for (const [n, f] of [['dk0', [0.86 + 0.06 * st, 0.95, 0.94 - 0.10 * st]], ['dk1', [0.52 - 0.24 * st, 0.63 - 0.27 * st, 0.80 - 0.33 * st]], ['dk2', [0.40 - 0.24 * st, 0.50 - 0.29 * st, 0.70 - 0.36 * st]]]) { const i = IX[n]; for (let j = 0; j < 3; j++) c[i + j] *= 1 + (f[j] - 1) * k; } }
    // a closed sky by day is pearl, not lead: bright near the horizon, soft blue overhead. Storms stay dark
    const lite = d * smooth(3, 20, el) * (1 - 0.8 * w.storm) * (1 - 0.3 * w.rain); if (lite > 0) { mixc('dk0', 0.84, 0.88, 0.89, 0.8 * lite); mixc('dk1', 0.66, 0.75, 0.83, 0.8 * lite); mixc('dk2', 0.47, 0.60, 0.75, 0.8 * lite); }
    // dusty air: the sky pales from below, the sun turns softer
    if (w.dust > 0) { const k = w.dust * 0.55; for (let i = 1; i < 4; i++) { toward('a' + i, 'a' + (i - 1), k); toward('s' + i, 's' + (i - 1), k); } toward('a4', 'a3', k * 0.6); toward('s4', 's3', k * 0.6); }
    const f = smooth(0.1, 0.85, d);
    if (d > 0.001) {
      const m = g3('dk1'), z = g3('dk2'), o = g3('dk0'); mixc('ambU', m[0] * 0.98, m[1] * 0.98, m[2] * 1.04, f * 0.86); mixc('ambS', m[0] * 0.66 + o[0] * 0.1, m[1] * 0.68 + o[1] * 0.1, m[2] * 0.8 + o[2] * 0.1, f * 0.88); mixc('ambA', m[0] * 0.58, m[1] * 0.62, m[2] * 0.78, f * 0.88); mixc('ambD', m[0] * 0.34, m[1] * 0.33, m[2] * 0.36, f * 0.8);
      toward('key', 'dk0', f * 0.8); toward('fogF', 'dk0', f * 0.94); mixc('fogN', m[0] * 0.8, m[1] * 0.86, m[2] * 0.98, f * 0.85); mixc('lit', o[0] * 1.02, o[1] * 1.02, o[2] * 1.02, f * 0.7); mixc('body', m[0], m[1], m[2], f * 0.7); mixc('shade', z[0], z[1], z[2], f * 0.7); mixc('base', z[0] * 0.8, z[1] * 0.82, z[2] * 0.9, f * 0.7); mixc('rim', o[0], o[1], o[2], f * 0.6); mixc('watS', o[0] * 0.8, o[1] * 0.85, o[2] * 0.88, f * 0.7); mixc('watD', z[0] * 0.55, z[1] * 0.64, z[2] * 0.66, f * 0.6); toward('edge', 'dk0', f * 0.6);
    }
    const g = smooth(0.3, 0.95, d); this.keyS = this.n[NX.keyS] * (1 - g * (0.8 + 0.15 * w.cool)) * (1 - 0.14 * w.dust); this.ambK = 1 + (0.17 + 0.16 * smooth(3, 20, el)) * g + 0.1 * w.dust - (0.36 - 0.14 * smooth(3, 20, el)) * w.cool * g; this.hz = this.n[NX.hazeK]; this.sat = this.n[NX.gsat] * (1 - 0.07 * w.dust - 0.03 * g); this.con = this.n[NX.gcon] * (1 - 0.05 * w.dust + 0.05 * w.rain * g + 0.05 * w.storm); this.shaft = (0.75 + 0.6 * w.dust) * (1 - 0.8 * g) + 0.1; this.day = day;
  }
  col(n) { const i = IX[n]; return [this.c[i], this.c[i + 1], this.c[i + 2]]; }
  num(n) { return this.n[NX[n]]; }
  get ev() { return 2 ** this.n[NX.ev]; }
  // colour as the renderer needs it: tone curve and exposure undone
  scene(n, k = 1) { const q = invTone(this.col(n)), e = k / this.ev; return [q[0] * e, q[1] * e, q[2] * e]; }
  // colour for menus and other flat pictures: css string of any entry, for example css('s0') for the horizon under the sun
  css(n) { return css(this.col(n)); }
}
export { NAMES as PALETTE_NAMES, KEYS as PALETTE_KEYS };
