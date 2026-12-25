// How full the city is. crowd(place or [x, z], t) and traffic(t, x, z), both 0..1 and smooth in time.
// The curves are in crowd_curves.js. Around them: the pull of the shopping weeks, Puja nights, rain, and ordinary streets by district.
import { DAY, HOUR, dayAt, hourAt } from './clock.js';
import { calDay, pujaAt } from './calendar.js';
import { rainAt } from './weather.js';
import { PLACES, PANDAL, TRAFFIC } from './crowd_curves.js';

const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = sat((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const curve = (c, h) => { h = (((h - 0.5) % 24) + 24) % 24; const i = Math.floor(h), f = h - i; return lerp(c[i], c[(i + 1) % 24], f * f * (3 - 2 * f)); };
export const PLACE = new Map(PLACES.map((p) => [p.id, p]));
// Other names people may use, and neighbourhoods that behave like one of the fourteen. k scales the pavement.
const LIKE = {
  howrah: ['howrah_bridge', 1], howrah_station: ['sealdah', 1], bbd_bag: ['esplanade', 0.8, 'office'], dalhousie: ['esplanade', 0.8, 'office'], hatibagan: ['gariahat', 0.9], mullick_ghat: ['howrah_bridge', 0.9], koley_market: ['burrabazar', 0.8, 'night'], kumartuli: ['college_street', 0.45], dum_dum: ['shyambazar', 0.95], jadavpur: ['shyambazar', 0.75], garia: ['shyambazar', 0.8], salt_lake: ['sector5', 0.3],
  princep: ['sarobar', 1.1], river: ['sarobar', 1], ghat: ['sarobar', 1], lake: ['sarobar', 1], market: ['gariahat', 0.8], station: ['sealdah', 0.9], metro: ['esplanade', 1, 'ride'], train: ['sealdah', 1, 'ride'], bus: ['shyambazar', 1, 'ride'], tram: ['college_street', 0.7, 'ride'], ferry: ['howrah_bridge', 0.8, 'ride'], auto: ['shyambazar', 0.8], platform: ['sealdah', 0.95], temple: ['kalighat', 1], pandal: ['pandal', 1], lane: ['lane', 1], street: ['street', 1], sudder: ['park_street', 0.7], burrabazar_lane: ['burrabazar', 1],
};
const LANE_W = [0.03, 0.02, 0.02, 0.03, 0.09, 0.22, 0.38, 0.5, 0.55, 0.5, 0.45, 0.4, 0.34, 0.26, 0.2, 0.24, 0.36, 0.5, 0.6, 0.6, 0.5, 0.34, 0.17, 0.07];
const STREET_W = [0.05, 0.03, 0.03, 0.05, 0.12, 0.25, 0.4, 0.58, 0.76, 0.85, 0.82, 0.72, 0.64, 0.56, 0.52, 0.58, 0.72, 0.9, 1, 0.95, 0.76, 0.5, 0.26, 0.1];
const officeK = (c) => (c.dow === 0 ? 0 : c.dow === 6 ? 0.55 : sat(c.office));        // 1 = full working day, 0 = Sunday

function one(p, t, c, h) {
  if (p === 'pandal') { const o = pujaAt(t).open; return o ? curve(PANDAL, h) * o * (c.day === 33 ? 0.35 : 1) : c.day >= 32 && c.day <= 33 ? 0.2 : 0; }
  if (p === 'lane') return 0.42 * curve(LANE_W, h) * (c.dow === 0 ? 0.9 : 1); if (p === 'street') return 0.5 * curve(STREET_W, h) * lerp(0.7, 1, officeK(c));
  let v = lerp(curve(p.sun, h), curve(p.week, h), officeK(c)); const eve = smooth(15.3, 17, h) * (1 - smooth(20.7, 21.8, h)), m = c.mult || {};
  if (p.kind === 'shopping' || p.id === 'esplanade' || p.id === 'shyambazar' || p.id === 'burrabazar') { if (c.day >= 0 && c.day <= 31) v *= 1 + eve * ((c.dow === 0 || c.dow === 6 || c.public ? 0.6 : 0.3) * smooth(-6, 16, c.day) + 0.05); v *= lerp(1, m.shop || 1, 0.45); }
  if (p.kind === 'temple') v *= m.temple || 1; if (p.kind === 'station') v *= m.station || 1; if (p.id === 'kalighat' && (c.dow === 2 || c.dow === 6)) v *= 1.15; if (p.id === 'sarobar' || p.id === 'howrah_bridge') v *= lerp(1, m.river || 1, 0.5); return v * p.peak;
}
// Puja nights fill every ordinary street as well.
const nightOut = (c, h, t) => { const o = pujaAt(t).open; if (!o || c.day === 33 || (c.day === 34 && h < 5)) return 0; const x = h < 5 ? h + 24 : h; return o * smooth(16, 19, x) * (1 - smooth(26, 29, x)); };
const RAIN = (t, indoor) => { const r = rainAt(t); return 1 - (indoor ? 0.12 : 0.55) * smooth(0.06, 0.55, r); };

export function crowd(place, t) {
  const d = dayAt(t), h = hourAt(t), c = calDay(d); if (athome(d, h)) return 0.16 * crowdOf(place, t, c, h);        // that evening everybody is at home, and so are we
  return crowdOf(place, t, c, h);
}
function crowdOf(place, t, c, h) {
  if (Array.isArray(place)) return at(place[0], place[place.length - 1], t, c, h);
  const k = String(place || 'street'), L = LIKE[k], id = L ? L[0] : k, p = PLACE.get(id) || (id === 'pandal' || id === 'lane' || id === 'street' ? id : null); if (!p) { const q = PLACES.find((x) => x.name.toLowerCase().includes(k.toLowerCase())); return q ? sat(one(q, t, c, h) * RAIN(t)) : crowdOf('street', t, c, h); }
  if (L && L[2] === 'night') { const x = h > 14 ? h - 24 : h; return sat(0.3 + 0.7 * smooth(-1, 2.5, x) * (1 - smooth(7, 10, x))); }
  const ride = L && L[2] === 'ride', v = one(p, t, c, h) * (L ? L[1] : 1); return sat(Math.max(v, ride ? 0 : 0.8 * nightOut(c, h, t) * (id === 'lane' ? 0.5 : 0.8)) * RAIN(t, ride || (p.kind === 'station')));
}
// anywhere on the map: the nearest known places, faded into an ordinary street that thins out towards the edge of the city
function at(x, z, t, c, h) {
  let w = 0, v = 0; for (const p of PLACES) { const q = Math.hypot(x - p.x, z - p.z) / p.r; if (q > 2.4) continue; const k = q < 0.6 ? 1 : (1 - smooth(0.6, 2.4, q)) ** 1.5; w += k; v += k * one(p, t, c, h); }
  const r = Math.hypot(x, z), base = one('street', t, c, h) * lerp(1, 0.55, smooth(5000, 13000, r)), k = Math.min(1, w), city = w ? lerp(base, v / w, k) : base; return sat(Math.max(city, 0.62 * nightOut(c, h, t) * (1 - 0.5 * smooth(4000, 12000, r))) * RAIN(t));
}
// The other kind of crowd: inside a bus, a coach, a boat. dir 1 = with the tide (into the centre in the morning), -1 = against it.
export function rideCrowd(kind, t, dir = 1) { const h = hourAt(t), c = calDay(dayAt(t)), am = smooth(7.6, 9.2, h) * (1 - smooth(10.8, 12, h)), pm = smooth(16.4, 17.8, h) * (1 - smooth(19.8, 21.2, h)), o = officeK(c), base = { metro: 0.42, rail: 0.38, train: 0.38, bus: 0.45, minibus: 0.5, tram: 0.22, ferry: 0.3, auto: 0.7 }[kind] || 0.4; const tide = o * (am * (dir > 0 ? 1 : 0.35) + pm * (dir < 0 ? 1 : 0.4)); return sat((base * (0.35 + 0.65 * smooth(5, 8, h) * (1 - smooth(20.5, 23.5, h))) + 0.62 * tide + 0.35 * nightOut(c, h, t)) * (kind === 'tram' ? 0.75 : 1) * (athome(c.day, h) ? 0.3 : 1)); }
const athome = (d, h) => (d === 33 && h > 16.5) || (d === 34 && h < 5);

// ---------------------------------------------------------------- traffic
// 1 = the evening rush average. Speed of the general stream: 27 / (1 + 0.965 * index) km/h.
const SHOP = [[123, 4784, 700], [724, -3545, 600], [-1192, 255, 600]], PANDALS = [[-956, 4020, 800], [123, 4784, 900], [0, -4640, 700], [0, -1340, 500], [905, -4253, 600]];
export function traffic(t, x, z) {
  const d = dayAt(t), h = hourAt(t), c = calDay(d), o = officeK(c), sun = curve(TRAFFIC.sun, h), wk = curve(c.dow === 6 ? TRAFFIC.sat : TRAFFIC.week, h); let v = c.dow === 6 ? wk : lerp(sun, wk, o); v *= 1 + 0.38 * smooth(0.1, 0.6, rainAt(t));
  if (d >= 12 && d <= 28 && (c.dow === 0 || c.dow === 6 || c.public)) v += 0.15 * smooth(15.5, 17.5, h) * (1 - smooth(20.5, 22, h)) * (x === undefined ? 0.4 : Math.max(...SHOP.map(([a, b, r]) => 1 - smooth(r * 0.5, r * 1.6, Math.hypot(x - a, z - b)))));
  const n = nightOut(c, h, t); if (n) v = Math.max(v, 0.85 * n * (x === undefined ? 0.8 : 0.6 + 0.4 * Math.max(...PANDALS.map(([a, b, r]) => 1 - smooth(r * 0.6, r * 1.8, Math.hypot(x - a, z - b)))))); if (athome(d, h)) v *= 0.35; return Math.min(1, v);
}
export const speedKmh = (index) => 27 / (1 + 0.965 * index);
// minutes on the road for a distance in km
export const roadMinutes = (km, t, x, z) => (km / speedKmh(traffic(t, x, z))) * 60;

// Office tide of a district: 1 in the hour when everybody arrives, -1 when everybody leaves.
export function tide(district, t) { const h = hourAt(t), c = calDay(dayAt(t)), k = officeK(c), late = /sector|salt|new_town/.test(district) ? 0.3 : 0; if (/school/.test(district)) return c.school * (smooth(9.7, 10.4, h) * (1 - smooth(10.7, 11, h)) - smooth(16.1, 16.5, h) * (1 - smooth(17, 17.5, h))); return k * (smooth(8.2 + late, 9.4 + late, h) * (1 - smooth(10.2 + late, 11.2 + late, h)) - smooth(16.9 + late, 18 + late, h) * (1 - smooth(19 + late, 20.4 + late, h))); }
export { DAY, HOUR };
