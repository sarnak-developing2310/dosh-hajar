// Weather as a pure function of the clock. weather_days.js holds the script; this file turns it into smooth values,
// lets the streets dry and the drains fill, and names what the sky is doing. Same t, same sky, on every machine.
import { DAY, HOUR, dayAt, hourAt, sunOf, partsOf } from './clock.js';
import { MOOD, DAYS, BEFORE, MONTH, TEMPLATE, NOW } from './weather_days.js';
import { tideAt } from './tide.js';

const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = sat((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 1664525) + Math.imul(b | 0, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const noise = (x, s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i, s), hash(i + 1, s), u); };
const RAD = Math.PI / 180;

// ---------------------------------------------------------------- script -> keys
const OPT = { r: 4, w: 6, h: 5, l: 7, c: 2, o: 3 };
function parse(s, day) {
  return s.split(';').map((q) => {
    const [h, mood, ...opt] = q.trim().split(/\s+/), v = MOOD[mood].slice(); let from = null;
    for (const o of opt) { const n = parseFloat(o.slice(1)); if (o[0] === 'd') from = n; else v[OPT[o[0]]] = n; }
    return { h: day * 24 + parseFloat(h), v, from };
  });
}
const weighted = (table, r) => { const e = Object.entries(table); let s = 0; for (const [, w] of e) s += w; r *= s; for (const [k, w] of e) if ((r -= w) <= 0) return k; return e[0][0]; };
const scriptMemo = new Map();
// The record behind one day: { keys, max, min, from, hum, say, sort }
export function dayScript(day) {
  if (scriptMemo.has(day)) return scriptMemo.get(day); let o;
  if (day < 0) o = { ...BEFORE, sort: 'before', say: '' }; else if (day < DAYS.length) o = { ...DAYS[day], sort: 'story' };
  else {      // free play: weather has some memory, so pairs of days tend to be alike
    const p = partsOf(day), [mx, mn, hum, from, mix] = MONTH[p.m], b = hash(day, 5) < 0.45 ? day - (day % 2) : day, sort = p.m === 11 && p.d >= 7 && p.d <= 9 ? 'hemanta' : weighted(mix, hash(b, 9));
    const T = TEMPLATE[sort], A = T.a ? lerp(T.a[0], T.a[1], hash(day, 11)) : 0, j = (hash(day, 13) - 0.5) * 2.2;
    const s = T.s[Math.floor(hash(day, 17) * T.s.length)].replace(/\{A([+-][\d.]+)?\}/g, (_, d) => (A + (parseFloat(d) || 0)).toFixed(2));
    o = { s, sort, max: mx + j + (T.dt || 0), min: mn + j * 0.5 + (T.dt ? T.dt * 0.2 : 0), hum: hum + (T.dt < 0 ? 14 : 0), from: from + (hash(day, 19) - 0.5) * 40, say: T.say[Math.floor(hash(day, 23) * T.say.length)] };
  }
  o.keys = parse(o.s, day); for (const k of o.keys) if (k.from === null) k.from = o.from;
  scriptMemo.set(day, o); return o;
}

// Monotone cubic slopes: curves pass through every key without overshooting, so nothing rains that was not written.
function slopes(x, y) {
  const n = x.length, m = new Float64Array(n); for (let i = 1; i < n - 1; i++) { const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], d0 = (y[i] - y[i - 1]) / h0, d1 = (y[i + 1] - y[i]) / h1; if (d0 * d1 > 0) { const a = 2 * h1 + h0, b = h1 + 2 * h0; m[i] = (a + b) / (a / d0 + b / d1); } } return m;
}
const track = (x, y) => ({ x, y, m: slopes(x, y) });
function read(T, x) {
  const X = T.x; let a = 0, b = X.length - 1; if (x <= X[0]) return T.y[0]; if (x >= X[b]) return T.y[b];
  while (b - a > 1) { const c = (a + b) >> 1; if (X[c] <= x) a = c; else b = c; }
  const h = X[b] - X[a], s = (x - X[a]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * T.y[a] + (s3 - 2 * s2 + s) * h * T.m[a] + (-2 * s3 + 3 * s2) * T.y[b] + (s3 - s2) * h * T.m[b];
}
const dayMemo = new Map();
function tracks(day) {
  let o = dayMemo.get(day); if (o) return o;
  const K = [...dayScript(day - 1).keys, ...dayScript(day).keys, ...dayScript(day + 1).keys], X = Float64Array.from(K, (k) => k.h); o = { ch: [] };
  for (let c = 0; c < 8; c++) if (c !== 4) o.ch[c] = track(X, Float64Array.from(K, (k) => k.v[c]));
  o.dx = track(X, Float64Array.from(K, (k) => Math.sin(k.from * RAD))); o.dz = track(X, Float64Array.from(K, (k) => Math.cos(k.from * RAD)));
  // Rain begins and ends quickly, whatever the distance to the next key.
  const rx = [], ry = []; K.forEach((k, i) => { const p = K[i - 1], n = K[i + 1], r = k.v[4]; if (r > 0 && p && p.v[4] === 0) { rx.push(k.h - Math.min(0.28, (k.h - p.h) * 0.5)); ry.push(0); } rx.push(k.h); ry.push(r); if (r > 0 && n && n.v[4] === 0) { rx.push(k.h + Math.min(0.75, (n.h - k.h) * 0.85)); ry.push(0); } });
  o.ch[4] = track(Float64Array.from(rx), Float64Array.from(ry)); if (dayMemo.size > 80) dayMemo.clear(); dayMemo.set(day, o); return o;
}
const script = (t, c) => read(tracks(dayAt(t)).ch[c], t / HOUR);
export const rainAt = (t) => { const r = script(t, 4); return r < 0.02 ? 0 : r; };
export const mmPerHour = (r) => 34 * r ** 2.9;                  // rain 1 is a cloudburst, 0.4 a steady wet hour; fitted to the 74 mm of 24 September and the 19 mm of 27 October

// ---------------------------------------------------------------- water that lags the rain, in ten minute steps
// wet: shine on the road. pud: puddles. cool: rain-chilled air. w1..w3: millimetres standing in low streets of three classes.
const STEP = 600, FIRST = -DAY, S = []; let last = null;
function fill(n) {
  while (S.length <= n) {
    if (!last) { last = { wet: 0.8, pud: 0.5, cool: 0.6, w1: 0, w2: 0, w3: 1 }; S.push(last); continue; }
    const t = FIRST + S.length * STEP, h = hourAt(t), r = rainAt(t), mm = mmPerHour(r), d = STEP / HOUR, sun = Math.max(0, Math.sin(Math.PI * (h - 5.5) / 12)), ov = script(t, 3), wind = script(t, 6), p = last;
    const dry = d * (0.13 + (0.95 * sun * (1 - 0.8 * ov) + 0.35 * wind) * (r > 0 ? 0 : 1)), shut = 1 - 0.68 * tideAt(t).sluice;
    const pool = (w, c, out) => Math.max(0, w + (mm * c - out * shut) * d);
    last = {
      wet: r > 0 ? sat(p.wet + (1 - p.wet) * (1 - Math.exp(-(0.25 + 9 * r)))) * (r < 0.12 ? 0.85 + r : 1) : Math.max(0, p.wet - dry), pud: sat(p.pud + mm * d * 0.09 - dry * 0.34),
      cool: r > 0 ? p.cool + (Math.min(1, 0.35 + r) - p.cool) * 0.4 : p.cool * Math.exp(-d / 2.6), w1: pool(p.w1, 1.0, 6.4), w2: pool(p.w2, 1.3, 4.9), w3: pool(p.w3, 1.6, 4.9),
    }; S.push(last);
  }
}
const W = { wet: 0, pud: 0, cool: 0, w1: 0, w2: 0, w3: 0 };
export function waterAt(t, o = W) { const x = Math.max(0, (t - FIRST) / STEP), i = Math.floor(x), f = x - i; fill(i + 1); const a = S[i], b = S[i + 1]; for (const k in W) o[k] = lerp(a[k], b[k], f); return o; }
// metres of water for a class of low street (3 floods first)
export const depthOf = (w, cls) => (cls === 3 ? 0.0095 : cls === 2 ? 0.0088 : 0.0075) * Math.max(0, w['w' + cls] - 1.5);

// ---------------------------------------------------------------- the sun's height, for light effects
export function sunAlt(t) { const s = sunOf(dayAt(t)), H = (hourAt(t) - s.noon) * 15 * RAD, L = 22.5726 * RAD; return Math.asin(Math.sin(L) * Math.sin(s.dec) + Math.cos(L) * Math.cos(s.dec) * Math.cos(H)); }

function temperature(t, cool) {
  const d = dayAt(t), h = hourAt(t), D = dayScript(d), rise = sunOf(d).rise + 0.2; let T;
  if (h < rise) { const P = dayScript(d - 1), k = (h + 24 - 14.2) / (24 + rise - 14.2); T = D.min + (P.max - D.min) * (1 - k) ** 1.5; }
  else if (h < 14.2) T = D.min + (D.max - D.min) * Math.sin((Math.PI / 2) * ((h - rise) / (14.2 - rise))) ** 1.25;
  else { const N = dayScript(d + 1), k = (h - 14.2) / (24 + sunOf(d + 1).rise + 0.2 - 14.2); T = N.min + (D.max - N.min) * (1 - k) ** 1.5; }
  return T - 4.6 * cool * sat((T - D.min + 1.4) / 5);
}

// ---------------------------------------------------------------- everything at once
// Fills and returns `o`, so a caller that keeps its own object allocates nothing.
// Units the renderer expects (game/environment.js, render/palette.js): cloud, rain, wind, storm, wet, flood 0..1; haze is
// extinction per metre (0.00006 glass air, 0.0003 river mist); clouds = {cu, tw, ci, ma, ov, ltg}. hazy is the same haze as 0..1.
export function weatherAt(t, o = {}) {
  const K = tracks(dayAt(t)).ch, x = t / HOUR, cu = sat(read(K[0], x)), tw = sat(read(K[1], x)), ci = sat(read(K[2], x)), ov = sat(read(K[3], x)), r0 = rainAt(t);
  const T = tracks(dayAt(t)), fx = read(T.dx, x), fz = read(T.dz, x), w = waterAt(t), alt = sunAlt(t) / RAD;
  o.t = t; o.cumulus = cu; o.towers = tw; o.cirrus = ci; o.overcast = ov;
  o.cloud = 1 - (1 - 0.72 * cu) * (1 - 0.7 * tw) * (1 - Math.min(1, 1.03 * ov)) * (1 - 0.22 * ci);
  const C = o.clouds || (o.clouds = {}); C.cu = cu; C.tw = Math.max(tw, 0.07 + 0.32 * cu * (1 - ov)); C.ci = ci; C.ma = 0.4 * ci * (1 - 0.4 * ci) + 0.9 * ov * (1 - ov); C.ov = ov;      // there are always towers far away when there is cumulus near
  o.rain = r0 ? sat(r0 * (0.8 + 0.3 * noise(t / 150, 1) + 0.16 * noise(t / 38, 2))) ** 0.78 : 0; o.rain0 = r0;       // sheets of rain come in waves
  const hz = (o.hazy = sat(read(K[5], x))); o.haze = 0.000056 + 0.00011 * hz + 0.0002 * hz ** 3 + 0.00007 * r0; const g = noise(t / 70, 3), wind = sat(read(K[6], x)); o.wind = sat(wind * (0.78 + 0.44 * g)); o.gust = sat(wind * (0.6 + 1.1 * g ** 2)); o.windKmh = Math.round(wind * 42);
  o.windFrom = ((Math.atan2(fx, fz) / RAD) + 360) % 360; o.windDir = -Math.atan2(fx, fz);                      // windDir is the yaw it blows towards
  o.lightning = C.ltg = sat(read(K[7], x)); o.storm = sat(1.6 * o.lightning); o.wet = w.wet; o.puddle = w.pud; o.flood = sat(depthOf(w, 2) / 0.42); o.depth = [0, depthOf(w, 1), depthOf(w, 2), depthOf(w, 3)];
  o.tempC = temperature(t, w.cool); const D = dayScript(dayAt(t)), k = sat((o.tempC - D.min) / Math.max(2, D.max - D.min));
  o.humid = o.humidity = Math.round(sat((96 - (96 - D.hum) * k ** 0.9 + 14 * w.cool * k) / 100) * 100); o.tempC = Math.round(o.tempC * 10) / 10;
  const e = (o.humid / 100) * 6.105 * Math.exp((17.27 * o.tempC) / (237.7 + o.tempC)); o.feels = Math.round((o.tempC + 0.33 * e - 6 * o.wind - 4) * 10) / 10;
  // Moments a film would wait for, all 0..1.
  o.slate = smooth(0.62, 0.95, tw) * smooth(0.16, 0.42, ov) * (1 - smooth(0.05, 0.4, r0));                         // the dark before the shower
  o.gold = smooth(-3, 2, alt) * (1 - smooth(9, 20, alt)) * (1 - 0.9 * ov) * (hourAt(t) > 12 ? 1 : 0.7) * (0.75 + 0.25 * sat(w.wet)); // low sun, best on wet streets
  o.rainbow = smooth(3, 8, alt) * (1 - smooth(34, 42, alt)) * (1 - smooth(0.25, 0.6, ov)) * smooth(0.04, 0.2, Math.max(r0, 0.8 * rainAt(t - 900)));
  o.halo = smooth(0.5, 0.9, ci) * (1 - smooth(0.2, 0.5, ov)); o.rays = smooth(2, 7, alt) * (1 - smooth(30, 48, alt)) * 4 * o.cloud * (1 - o.cloud) * smooth(0.1, 0.32, ov + 0.5 * tw) * (1 - smooth(0.1, 0.3, r0));
  o.kind = kindOf(o, alt); o.look = r0 > 0.62 ? 'storm' : r0 > 0.3 ? 'rain' : r0 > 0 ? 'drizzle' : ov > 0.6 ? 'overcast' : o.cloud > 0.62 ? 'cloudy' : hz > 0.5 ? 'haze' : o.kind === 'washed' ? 'washed' : cu > 0.4 ? 'cumulus' : 'clear';
  return o;
}
function kindOf(o, alt) {
  const r = o.rain0; if (r > 0) return o.overcast < 0.34 && o.towers < 0.62 && r < 0.5 && alt > -1 ? 'sunshower' : r > 0.68 && o.lightning > 0.25 ? 'storm' : r > 0.55 ? 'downpour' : r > 0.25 ? 'rain' : 'drizzle';
  if (o.slate > 0.35) return 'towers'; if (o.overcast > 0.55) return 'overcast'; if (o.towers > 0.6) return 'towers'; if (o.wet > 0.42 && o.hazy < 0.2 && o.cloud < 0.62) return 'washed';
  if (o.hazy > 0.4) return o.tempC < 26.5 && hourAt(o.t) < 9.5 ? 'mist' : o.hazy > 0.46 ? 'haze' : 'clear';
  return o.cloud > 0.5 ? 'cloudy' : o.cloud > 0.22 ? 'fair' : 'clear';
}
export const KINDS = Object.keys(NOW);

// Lightning at fixed moments, so sky, sound and people looking up can agree. flash 0..1.5, dist in metres, az = yaw towards it.
export function boltAt(t, o = {}) {
  o.flash = 0; o.dist = 0; o.id = -1; const base = Math.floor(t / 14);
  for (let i = base - 1; i <= base; i++) { const l = sat(script(i * 14, 7)), p = l ** 1.25; if (hash(i, 71) > p) continue; const t0 = (i + hash(i, 73) * 0.8) * 14, d = t - t0; if (d < 0 || d > 2.4) continue; const f = Math.exp(-d * 3.2) * (0.55 + 0.45 * Math.cos(d * 17)) * (0.7 + 0.8 * hash(i, 79)); if (f > o.flash) { const near = rainAt(t) > 0.3 ? 1 : 0; o.flash = f; o.id = i; o.at = t0; o.az = hash(i, 83) * Math.PI * 2; o.dist = near ? 500 + 4200 * hash(i, 89) : 9000 + 16000 * hash(i, 89); } }
  return o;
}

// ---------------------------------------------------------------- the phone
const outlookMemo = new Map();
// { day, max, min, say, icon, chance, rain: [[from, to]], umbrella, sort }
export function forecast(day) {
  if (outlookMemo.has(day)) return outlookMemo.get(day);
  const D = dayScript(day), spells = []; let peak = 0, cloud = 0, haze = 0, tw = 0, ov = 0, n = 0, cur = null;
  for (let h = 5; h < 24; h += 0.25) { const t = day * DAY + h * HOUR, r = rainAt(t); peak = Math.max(peak, r); if (r > 0.1) { if (cur && h - cur[1] <= 0.75) cur[1] = h + 0.25; else spells.push(cur = [h, h + 0.25]); } if (h > 7 && h < 18) { cloud += sat(script(t, 0) * 0.5 + script(t, 3)); haze += script(t, 5); tw = Math.max(tw, script(t, 1)); ov += script(t, 3); n++; } }
  const wet = spells.reduce((s, q) => s + q[1] - q[0], 0), icon = peak > 0.62 ? (wet > 5 ? 'rain' : 'storm') : peak > 0.12 ? (ov / n > 0.5 ? 'rain' : 'shower') : haze / n > 0.5 ? 'haze' : ov / n > 0.5 ? 'cloud' : cloud / n > 0.16 ? 'partly' : 'sun';
  const o = { day, max: Math.round(D.max), min: Math.round(D.min), say: D.say, icon, chance: peak > 0.5 ? 90 : peak > 0.25 ? 70 : peak > 0.12 ? 50 : tw > 0.7 ? 30 : ov / n > 0.4 ? 20 : 5, rain: spells, umbrella: peak > 0.2, sort: D.sort };
  outlookMemo.set(day, o); return o;
}
export const nowLine = (w) => { const L = NOW[w.kind]; return L[Math.floor(w.t / (3 * HOUR)) % L.length]; };
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const windName = (deg) => COMPASS[Math.round(deg / 45) % 8];
export const totalMm = (t0, t1) => { let s = 0; for (let t = t0 + 150; t < t1; t += 300) s += mmPerHour(rainAt(t)) * (300 / HOUR); return s; };
export const nextRain = (t, within = 12 * HOUR) => { for (let q = t; q < t + within; q += 600) if (rainAt(q) > 0.1) return q; return null; };
export const nextDry = (t, within = 18 * HOUR) => { for (let q = t; q < t + within; q += 300) if (rainAt(q) < 0.06) return q; return null; };
