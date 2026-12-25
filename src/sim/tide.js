// The moon and the river. The Hooghly is tidal as far as Kolkata: at high water the city's sluices are shut and the drains
// back up, so the same rain does more harm at noon on a full moon than at six. The phase is approximate (our estimate):
// high water about 13:00 on full and new moon days, fifty minutes later each day, a quick flood and a slow ebb.
import { DAY, HOUR, at } from './clock.js';
const TAU = Math.PI * 2, sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

const NEW_MOON = at(-3, 3.45 + 5.5) , SYNODIC = 29.530588 * DAY;        // 11 Sep 2026, 03:27 UTC
// phase 0 new, 0.25 first quarter, 0.5 full; lit = share of the disc; lag = hours by which the moon follows the sun
export function moonAt(t) {
  const age = (((t - NEW_MOON) % SYNODIC) + SYNODIC) % SYNODIC, phase = age / SYNODIC;
  return { age: age / DAY, phase, lit: (1 - Math.cos(phase * TAU)) / 2, lag: phase * 24, waxing: phase < 0.5 };
}
export const moonName = (t) => { const p = moonAt(t).phase; return p < 0.03 || p > 0.97 ? 'new moon' : p < 0.22 ? 'waxing crescent' : p < 0.28 ? 'half moon' : p < 0.47 ? 'waxing gibbous' : p < 0.53 ? 'full moon' : p < 0.72 ? 'waning gibbous' : p < 0.78 ? 'half moon' : 'waning crescent'; };

const HIGH0 = at(12, 13), M2 = 12.4206 * HOUR;
// level -1.3..1.3, rising?, sluice 0..1 = how far the gates are shut
export function tideAt(t) {
  const w = ((t - HIGH0) / M2) * TAU, spring = 1 + 0.3 * Math.cos(((t - HIGH0 - 1.5 * DAY) / (SYNODIC / 2)) * TAU);
  const level = spring * Math.cos(w + 0.42 * Math.sin(w)), rising = Math.sin(w) < 0;
  return { level, rising, spring, sluice: sat((level - 0.45) / 0.4) };
}
