// What it costs to be carried. Tables from research/road.json, metro.json, tram_ferry.json, rail.json.
// Distances in km along the route. The planner (sim/planner.js) has its own exact stop-to-stop fares; these are the rules behind them.
import { hourAt } from './clock.js';
const slab = (km, table) => { for (const [upto, rs] of table) if (km <= upto) return rs; return table[table.length - 1][1]; };
export const FARES = {
  bus: [[4, 10], [8, 12], [12, 15], [20, 18], [99, 20]],                       // what conductors take, not the lower legal fare
  minibus: [[3, 10], [6, 12], [10, 15], [16, 18], [99, 20]],
  metro_blue: [[2, 5], [5, 10], [10, 15], [20, 20], [99, 25]],
  metro: [[2, 5], [5, 10], [10, 20], [99, 30]],                               // green, purple, orange, yellow
  tram: [[4, 6], [99, 7]], ferry: [[99, 6]],
  rail: [[20, 5], [45, 10], [70, 15], [80, 20], [115, 25], [135, 30], [155, 35]],
  auto: [[2, 10], [3.5, 15], [5.5, 20], [7.5, 25], [10, 35], [99, 40]],
  prepaid_day: [[2, 50], [4, 75], [6, 100], [8, 130], [10, 155], [12, 180], [16, 225], [20, 275], [99, 330]],
  prepaid_night: [[2, 55], [4, 80], [6, 110], [8, 145], [10, 175], [12, 205], [16, 255], [20, 310], [99, 370]],
};
const night = (t) => { const h = hourAt(t); return h >= 22.5 || h < 4.5; };
export const PLATFORM_TICKET = 10, METRO_CARD = { price: 100, deposit: 50, value: 52, bonus: 0.05, min: 25, noTapOut: 25 };

// fareFor('bus', 6.2) -> 12. kinds: bus minibus metro (with line) tram ferry rail auto toto taxi_meter prepaid cab biketaxi
export function fareFor(kind, km, { t = 43200, line = '', rain = 0 } = {}) {
  switch (kind) {
    case 'metro': return slab(km, /blue/i.test(line) || line === '' ? FARES.metro_blue : FARES.metro);
    case 'toto': return Math.max(10, Math.min(25, 5 * Math.round((8 + 4 * km) / 5)));
    case 'taxi': case 'taxi_meter': return Math.round(30 + 3 * Math.ceil(Math.max(0, km - 2) / 0.2));
    case 'prepaid': return slab(km, night(t) ? FARES.prepaid_night : FARES.prepaid_day);
    case 'cab': return Math.round((50 + 15 * km) * surge(t, rain));
    case 'biketaxi': return Math.round((20 + 8 * km) * Math.min(1.3, surge(t, rain)));
    case 'rickshaw': return Math.max(20, 10 * Math.round((10 + 22 * km) / 10));
    case 'walk': case 'cycle': return 0;
    default: return slab(km, FARES[kind] || FARES.bus);
  }
}
export function surge(t, rain = 0) { const h = hourAt(t), rush = Math.max(0, 1 - Math.abs(h - 18.5) / 2.2) * 0.35 + Math.max(0, 1 - Math.abs(h - 9.7) / 1.4) * 0.25; return Math.min(1.5, Math.round((1 + rush + 0.45 * Math.min(1, rain * 1.6) + (night(t) ? 0.15 : 0)) * 20) / 20); }
// The price a taxi driver says out loud, and what he will really take. mood of the hour: station, rain, night.
export function taxiAsk(km, { t = 43200, rain = 0, station = false, seed = 0.5 } = {}) {
  const meter = fareFor('taxi', km), k = 1.3 + 0.25 * seed + (station ? 0.2 : 0) + (night(t) ? 0.2 : 0) + 0.3 * Math.min(1, rain * 1.5), ask = Math.ceil((meter * Math.min(2, k)) / 10) * 10; return { meter, ask, floor: Math.ceil((meter * (1.12 + 0.12 * seed)) / 10) * 10 };
}
// What a second-class monthly season costs: about fifteen single journeys.
export const seasonFare = (km) => 15 * fareFor('rail', km) + 25;
