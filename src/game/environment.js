// Sun, moon, weather and light levels for the renderer. Real sky positions for Kolkata on the game's date.
import { sunTransmittance } from '../render/renderer.js';
import { DEG, damp, norm, smooth, sat } from '../core/math.js';

// Used when the sim gives no weather (title, tests) and by name in dh.weather().
export const WEATHERS = {
  clear: { cloud: 0.30, haze: 0.000085, rain: 0, wind: 0.25, storm: 0, wet: 0 },
  cumulus: { cloud: 0.48, haze: 0.000080, rain: 0, wind: 0.3, storm: 0, wet: 0 },
  haze: { cloud: 0.28, haze: 0.00026, rain: 0, wind: 0.12, storm: 0, wet: 0 },
  cloudy: { cloud: 0.70, haze: 0.00012, rain: 0, wind: 0.4, storm: 0.1, wet: 0 },
  overcast: { cloud: 0.90, haze: 0.00016, rain: 0, wind: 0.35, storm: 0.1, wet: 0.1 },
  drizzle: { cloud: 0.86, haze: 0.00018, rain: 0.25, wind: 0.3, storm: 0.1, wet: 0.7 },
  rain: { cloud: 0.93, haze: 0.00020, rain: 0.75, wind: 0.55, storm: 0.4, wet: 1 },
  storm: { cloud: 0.98, haze: 0.00015, rain: 1, wind: 1, storm: 1, wet: 1 },
  washed: { cloud: 0.36, haze: 0.000060, rain: 0, wind: 0.3, storm: 0, wet: 0.85 },
};
const LAT = 22.5626 * DEG, LON = 88.3639, J2000 = 2451545; // game day 0 = 14 Sep 2026
const JD0 = 2461297.5 - 5.5 / 24; // Julian date of 00:00 IST on 14 Sep 2026
const wrap = (d) => ((d % 360) + 360) % 360;

// Unit vector (x east, y up, z south) towards something at ecliptic longitude/latitude (degrees) at Julian date jd
function horizon(jd, lon, lat) {
  const e = 23.436 * DEG, l = lon * DEG, b = lat * DEG; const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const gmst = wrap(280.46061837 + 360.98564736629 * (jd - J2000)), H = (gmst + LON) * DEG - ra;
  const y = Math.sin(LAT) * Math.sin(dec) + Math.cos(LAT) * Math.cos(dec) * Math.cos(H), east = -Math.cos(dec) * Math.sin(H), north = Math.cos(LAT) * Math.sin(dec) - Math.sin(LAT) * Math.cos(dec) * Math.cos(H); return norm([east, y, -north]);
}
export function sunMoon(day, h) {
  const jd = JD0 + day + h / 24, n = jd - J2000; const g = (357.528 + 0.9856003 * n) * DEG, sl = 280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  const M = (134.963 + 13.064993 * n) * DEG, F = (93.272 + 13.22935 * n) * DEG, D = (297.85 + 12.190749 * n) * DEG, ml = 218.316 + 13.176396 * n + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D), mb = 5.128 * Math.sin(F);
  const el = wrap(ml - sl); return { sun: horizon(jd, sl, 0), moon: horizon(jd, ml, mb), phase: el / 360, lit: (1 - Math.cos(el * DEG)) / 2 };
}

export class Environment {
  constructor() { Object.assign(this, { hour: 16.6, day: 0, time: 0, windX: 0, windZ: 0, flash: 0, exposure: 1, kind: 'clear', force: null, sunVis: 1 }); this.w = { ...WEATHERS.clear }; this.nextBolt = 6; this.update(0.0001, 0, null); }
  // forces a named weather (tests, cut scenes); null hands it back to the sim
  set(name, now) { this.force = name; if (name && now) this.w = { ...this.w, ...WEATHERS[name] }; }
  // W: the sim's weather values for this moment, any of {cloud, haze, rain, wind, storm, wet, flood}
  update(dt, alt, W) {
    this.time += dt; const T = this.force ? WEATHERS[this.force] || WEATHERS.clear : W || WEATHERS[this.kind] || WEATHERS.clear, w = this.w; this.kind = this.force || (W && W.kind) || this.kind;
    if (W && !this.force) { for (const k in WEATHERS.clear) if (typeof W[k] === 'number') w[k] = Math.abs(W[k] - w[k]) > 0.35 * (k === 'haze' ? 1e-4 : 1) && dt < 1 ? damp(w[k], W[k], 1.2, dt) : W[k]; } else for (const k in WEATHERS.clear) w[k] = damp(w[k], T[k], k === 'wet' ? (T.wet > w.wet ? 0.35 : 0.05) : 0.4, dt);
    this.cloud = w.cloud; this.haze = w.haze; this.rain = w.rain; this.wind = w.wind; this.storm = w.storm; this.wet = sat(w.wet); this.flood = (W && W.flood) || 0; this.clouds = (W && W.clouds) || null; const lapse = this.lapse || 1; this.windX -= dt * (6 + 16 * w.wind) * lapse; this.windZ += dt * (3 + 8 * w.wind) * lapse;
    const S = sunMoon(this.day, this.hour), s = S.sun; this.sun = s; this.phase = S.phase; this.moonLit = S.lit; const el = Math.asin(s[1]); this.sunEl = el / DEG; this.night = smooth(2.5 * DEG, -7 * DEG, el); this.lamps = smooth(3.5 * DEG, -2 * DEG, el); if (w.storm > 0.6 || (w.cloud > 0.9 && w.rain > 0.5)) this.lamps = Math.max(this.lamps, 0.5);
    this.moonTrue = S.moon; const up = smooth(-2 * DEG, 6 * DEG, Math.asin(S.moon[1])); const m = S.moon.slice(); m[1] = Math.max(m[1], 0.25); this.moon = up > 0.02 ? S.moon : norm(m); this.moonB = this.night * up * (0.15 + 0.85 * S.lit); const E = 10, over = 1 - 0.93 * smooth(0.72, 1.02, w.cloud);
    if (el > -8.5 * DEG) { const t = sunTransmittance(s[1], this.haze, Math.min(alt, 4000)); this.isSun = true; this.key = s; const f = smooth(-1.2 * DEG, 0.6 * DEG, el); this.keyCol = t.map((q) => q * E * over * f); this.skyE = E; }
    else { this.isSun = false; const f = smooth(-8.5 * DEG, -12 * DEG, el), k = f * over * (0.35 + 0.65 * this.moonB); this.key = norm(m); this.keyCol = [0.075 * k, 0.095 * k, 0.14 * k]; this.skyE = 0.05 * f; }
    this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 7 : 3)); if (w.storm > 0.7) { this.nextBolt -= dt; if (this.nextBolt < 0) { this.flash = 1 + Math.random(); this.nextBolt = 5 + Math.random() * 16; this.onThunder && this.onThunder(0.6 + Math.random() * 2.5); } }
  }
}
