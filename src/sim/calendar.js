// What kind of day it is: festivals, holidays, who is shut, how far the Puja has got, how full the city is.
// 14 September to 31 October 2026 is written out day by day from research/rhythm.json. After that the calendar goes on
// by rule, with the festivals a Kolkata wall calendar would print (those dates are our own, see notes/sim.md).
import { DAY, dowOf, dateOf, dayName, dayNameBn, partsOf, dayOf, at, dayAt, hourAt, sunOf } from './clock.js';

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const ramp = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// Fields that differ from an ordinary day of that weekday.
//  title/bn    what the calendar prints          note     one line under it, for the phone
//  state/bank  closed (true)                     school   0 closed, 0.5 half day, 1 open
//  office      share of private office life      transport day type for timetables
//  shop pandal station river temple night        crowd multipliers (1 = as usual)
//  hooks       names the story may listen for    evening  'home': nothing is staged outdoors that evening
const D = [
  { title: 'Ganesh Chaturthi', bn: 'গণেশ চতুর্থী', fest: 'ganesh', note: 'Small Ganesh pandals in a few lanes. Offices open as usual.', hooks: ['arrive', 'notebook'] },
  { note: 'Thirty-three days to Saptami. The bamboo is already lying in the side roads.' },
  { note: 'Kite shops in the north are staying open late. Friday will explain.', hooks: ['kite_shops'] },
  { title: 'Vishwakarma Puja (all India)', bn: 'বিশ্বকর্মা পুজো', fest: 'vishwakarma_eve', note: 'The rest of India keeps Vishwakarma Puja today. Here the holiday has moved to tomorrow, by an order that came on Monday.', hooks: ['kite_shops', 'garages_ready'] },
  { title: 'Vishwakarma Puja', bn: 'বিশ্বকর্মা পুজো', fest: 'vishwakarma', state: true, school: 0, office: 0.8, long: 'vishwakarma', shop: 1.1, note: 'Tools rest, buses wear garlands, and there is a kite over every roof.', hooks: ['kites', 'workshops_rest', 'fewer_autos_morning'] },
  { long: 'vishwakarma', shop: 1.25, note: 'The first big shopping Saturday. Gariahat is best seen from upstairs.', hooks: ['shopping_weekend'] },
  { long: 'vishwakarma', shop: 1.2, note: 'Sunday. The market before ten, mutton at one, sleep at two.', hooks: ['shopping_weekend'] },
  { note: 'A depression is forming over the Bay. The umbrella men look calm.' },
  { title: 'Karam Puja', bn: 'করম পুজো', fest: 'karam', note: 'A holiday for some. Rain in the forecast every day until Friday.' },
  { shop: 0.75, note: 'Heavy rain tonight. Keep your papers on the high shelf.', hooks: ['rain_builds'] },
  { title: 'Deep depression', bn: 'নিম্নচাপ', office: 0.7, school: 0.6, shop: 0.4, station: 0.8, note: 'Water on AJC Bose Road, at Park Circus, in Sector V. Go slowly and stay away from lamp posts.', hooks: ['flood'] },
  { shop: 0.8, note: 'The rain is leaving. Shoes are drying on every balcony.', hooks: ['flood_after'] },
  { shop: 1.3, note: 'Fourth Saturday, so the banks are shut. Full moon tonight.', hooks: ['shopping_weekend', 'full_moon'] },
  { shop: 1.3, note: 'Three weeks to Saptami, and everybody has remembered it on the same Sunday.', hooks: ['shopping_weekend'] },
  { note: 'Kash is flowering along the railway banks. From a train window you cannot miss it.', hooks: ['kash'] },
  { note: 'The club boys are going round with the subscription book. The amount can be discussed.', hooks: ['chanda'] },
  { note: 'End of the month. Offices close their books and landlords open theirs.' },
  { note: 'A new month, and the first real autumn sky.', hooks: ['autumn_sky'] },
  { title: 'Gandhi Jayanti', bn: 'গান্ধী জয়ন্তী', fest: 'gandhi', state: true, bank: true, school: 0, office: 0.1, long: 'gandhi', transport: 'holiday', shop: 1.35, note: 'Banks, schools and offices shut. Shops very much open.', hooks: ['shopping_weekend'] },
  { long: 'gandhi', shop: 1.4, note: 'Two weeks to Shashthi. Every tailor in the city is saying “next week”.', hooks: ['shopping_weekend'] },
  { long: 'gandhi', shop: 1.4, note: 'The long weekend ends. Go out to the river, or stay and be carried along by the shoppers.', hooks: ['shopping_weekend'] },
  { note: 'Shiuli on the pavement at dawn. Walk round them.', hooks: ['shiuli'] },
  { note: 'Red Road closes to cars from ten tonight, to get ready for Saturday.' },
  { note: 'The last lawful day for September’s salary. Count it, then say thank you.', hooks: ['salary_day'] },
  { note: 'Showers until the weekend. The pandal boys are painting in the gaps.' },
  { note: 'Set the radio before you sleep. Four in the morning, as every year.', hooks: ['mahalaya_eve'] },
  { title: 'Mahalaya', bn: 'মহালয়া', fest: 'mahalaya', state: true, bank: true, school: 0, office: 0.1, transport: 'holiday', shop: 1.45, river: 1.7, note: 'The radio at four, the river before sunrise, and in Kumartuli the goddess is given her eyes.', hooks: ['mahalaya_radio', 'tarpan', 'eyes_painted', 'eden_show'] },
  { shop: 1.6, note: 'The last Sunday for shopping. Tonight the idols begin to leave Kumartuli, by handcart and then by truck.', hooks: ['idols_leave', 'shopping_weekend'] },
  { shop: 1.2, note: 'The monsoon leaves Kolkata today, officially. Keep the umbrella anyway.', hooks: ['monsoon_leaves', 'idols_leave'] },
  { shop: 1.25, pandal: 0.35, note: 'Puja traffic orders begin. Lorries wait outside the city by day.', hooks: ['idols_leave', 'puja_orders'] },
  { shop: 1.25, pandal: 0.45, station: 1.1, office: 0.95, note: 'The ferry crews stop work from two. They have not been paid for two months. The Fairlie Place boats still run.', hooks: ['ferry_strike', 'idols_leave', 'puja_envelope'] },
  { title: 'Chaturthi', bn: 'চতুর্থী', fest: 'chaturthi', state: true, school: 0.2, office: 0.75, long: 'puja_state', transport: 'puja_day', shop: 1.2, pandal: 0.6, station: 1.2, note: 'State offices are shut until the 27th. Half the city is going home, and the other half is coming.', hooks: ['ferry_strike_ends', 'going_home'] },
  { title: 'Panchami', bn: 'পঞ্চমী', fest: 'panchami', state: true, school: 0, office: 0.5, long: 'puja_state', transport: 'puja_day', shop: 0.9, pandal: 0.85, station: 1.2, night: 1.6, note: 'Lights on by evening. The metro expects the busiest day of its life.', hooks: ['lights_on', 'kumartuli_empty', 'pandals_open'] },
  { title: 'Shashthi', bn: 'ষষ্ঠী', fest: 'shashthi', state: true, school: 0, office: 0.15, long: 'puja_state', transport: 'puja_night', shop: 0.6, pandal: 0.75, note: 'Rain by evening. A night for khichuri at home.', hooks: ['ma_arrives', 'rain_evening_home'], evening: 'home' },
  { title: 'Saptami', bn: 'সপ্তমী', fest: 'saptami', state: true, bank: true, school: 0, office: 0, long: 'puja', transport: 'puja_night', shop: 0.5, pandal: 1, river: 1.4, night: 2.4, note: 'The banana-plant bride is bathed in the river at dawn. Then new clothes, all day.', hooks: ['kola_bou', 'pandal_night'] },
  { title: 'Ashtami', bn: 'অষ্টমী', fest: 'ashtami', state: true, bank: true, school: 0, office: 0, long: 'puja', transport: 'puja_night', shop: 0.4, pandal: 1, temple: 1.6, night: 2.6, dry: true, note: 'Anjali in the morning, on an empty stomach, in something new. The evening of the year.', hooks: ['anjali', 'sandhi_puja', 'pandal_night'] },
  { title: 'Navami', bn: 'নবমী', fest: 'navami', state: true, bank: true, school: 0, office: 0, long: 'puja', transport: 'puja_night', shop: 0.4, pandal: 1, night: 2.6, note: 'Long queues at the mutton shops, longer ones at the pandals. Nobody will sleep, and nobody mentions tomorrow.', hooks: ['dhunuchi', 'pandal_night', 'last_night'] },
  { title: 'Dashami', bn: 'দশমী', fest: 'dashami', state: true, bank: true, school: 0, office: 0, long: 'puja', transport: 'dashami', shop: 0.35, pandal: 0.6, river: 2.2, night: 1.6, note: 'Sindoor khela before noon, the river after. Say Shubho Bijoya only once she has gone.', hooks: ['sindoor_khela', 'immersion', 'bijoya'] },
  { title: 'Bijoya', bn: 'বিজয়া', fest: 'bijoya', state: true, school: 0, office: 0.35, long: 'puja_state', transport: 'holiday', shop: 0.4, pandal: 0.1, river: 1.4, note: 'Touch the elders’ feet, eat what you are given, then do it again next door.', hooks: ['bijoya_visits', 'immersion'] },
  { title: 'Bijoya', bn: 'বিজয়া', fest: 'bijoya', state: true, school: 0, office: 0.4, long: 'puja_state', transport: 'holiday', shop: 0.45, pandal: 0.05, river: 1.3, note: 'Drums at night, going to the river. By day the lanes have never been so quiet.', hooks: ['bijoya_visits', 'immersion'] },
  { state: true, school: 0, office: 0.2, long: 'puja_state', shop: 0.55, pandal: 0, river: 1.2, note: 'The last day for immersions, and the first cool dawn.', hooks: ['immersion_last', 'first_cool_dawn'] },
  { title: 'Kojagari Lakshmi Puja', bn: 'কোজাগরী লক্ষ্মীপুজো', fest: 'lakshmi', state: true, bank: true, school: 0, office: 0, long: 'puja_state', shop: 0.7, note: 'Rice-paste footprints at the doorsteps, all of them going in. Full moon.', hooks: ['lakshmi_puja', 'full_moon'] },
  { title: 'Lakshmi Puja holiday', bn: 'লক্ষ্মীপুজোর ছুটি', state: true, school: 0.2, office: 0.7, long: 'puja_state', shop: 0.7, note: 'The last day of the long holiday. The bamboo is coming down everywhere.', hooks: ['bamboo_down'] },
  { shop: 0.8, note: 'Offices open again, with twelve days of queue outside. Rain from the evening.', hooks: ['offices_reopen'] },
  { shop: 0.6, note: 'Cyclone Arnab has crossed the Andhra coast. Kolkata gets only the hem of it.', hooks: ['cyclone_rain'] },
  { shop: 0.6, note: 'Gusts and rain. The weather office says it will be gone by Saturday.', hooks: ['cyclone_rain'] },
  { shop: 0.8, note: 'The sky is making up its mind.' },
  { shop: 0.9, note: 'Clear. Eight days to Kali Puja, and somebody has already begun on the lights.', hooks: ['free_play'] },
];
export const STORY_DAYS = D.length;            // 48: the last scripted day is 31 October

// Later festivals, for free play.
const LATER = {
  '2026-11-08': { title: 'Kali Puja', bn: 'কালীপুজো', fest: 'kali', state: true, bank: true, school: 0, office: 0, night: 2.2, pandal: 0.8, note: 'Lamps on every ledge. Keep the cotton shirt away from the sparklers.' },
  '2026-11-09': { title: 'Diwali', bn: 'দীপাবলি', fest: 'diwali', state: true, school: 0, office: 0.4, transport: 'holiday', night: 1.6, pandal: 0.7, note: 'The other half of the city lights its lamps tonight.' },
  '2026-11-11': { title: 'Bhai Phonta', bn: 'ভাইফোঁটা', fest: 'bhaiphonta', state: true, bank: true, school: 0, office: 0.2, transport: 'holiday', shop: 0.8, note: 'Sisters bless brothers, and sweet shops have queues round the corner.' },
  '2026-11-15': { title: 'Chhath Puja', bn: 'ছট পুজো', fest: 'chhath', river: 2, note: 'The ghats fill before sunset, and again before sunrise.' },
  '2026-11-18': { title: 'Jagaddhatri Puja', bn: 'জগদ্ধাত্রী পুজো', fest: 'jagaddhatri', station: 1.2, note: 'Krishnanagar’s own Puja. If you go home once this winter, go today.' },
  '2026-11-24': { title: 'Guru Nanak Jayanti', bn: 'গুরু নানক জয়ন্তী', fest: 'nanak', state: true, bank: true, school: 0, office: 0.2, transport: 'holiday' },
  '2026-12-25': { title: 'Christmas', bn: 'বড়দিন', fest: 'christmas', state: true, bank: true, school: 0, office: 0.1, transport: 'holiday', night: 1.8, note: 'Boro Din. Everybody goes to Park Street to look at everybody.' },
  '2026-12-31': { title: 'New Year’s Eve', bn: 'বর্ষশেষ', fest: 'nye', night: 2 },
  '2027-01-01': { title: 'New Year’s Day', bn: 'ইংরেজি নববর্ষ', fest: 'newyear', state: true, school: 0, office: 0.4, note: 'Picnic buses leave before the fog does.' },
  '2027-01-14': { title: 'Poush Sankranti', bn: 'পৌষ সংক্রান্তি', fest: 'sankranti', note: 'Pithe with new date-palm gur. Find somebody’s grandmother.' },
  '2027-01-23': { title: 'Netaji’s birthday', bn: 'নেতাজি জন্মজয়ন্তী', fest: 'netaji', state: true, bank: true, school: 0, office: 0.2, transport: 'holiday' },
  '2027-01-26': { title: 'Republic Day', bn: 'প্রজাতন্ত্র দিবস', fest: 'republic', state: true, bank: true, school: 0, office: 0.05, transport: 'holiday' },
  '2027-02-11': { title: 'Saraswati Puja', bn: 'সরস্বতী পুজো', fest: 'saraswati', state: true, bank: true, school: 0, office: 0.5, night: 1.3, note: 'Yellow saris, borrowed. The books rest on the altar, so nobody can study.' },
  '2027-04-15': { title: 'Poila Boishakh', bn: 'পয়লা বৈশাখ', fest: 'poila', state: true, bank: true, school: 0, office: 0.2, transport: 'holiday', shop: 1.3, note: 'New account books, open doors, a calendar and a box of sweets from every shop.' },
};
const later = Object.fromEntries(Object.entries(LATER).map(([k, v]) => [dayOf(k), v]));

const memo = new Map();
export function calDay(day) {
  day = Math.floor(day); if (memo.has(day)) return memo.get(day);
  const x = (day >= 0 && day < D.length ? D[day] : later[day]) || {}, p = partsOf(day), dow = p.dow, nth = Math.ceil(p.d / 7);
  const sat = dow === 6, sun = dow === 0, fourth = sat && (nth === 2 || nth === 4);
  const c = {
    day, date: dateOf(day), dow, dowName: dayName(day), dowBn: dayNameBn(day), d: p.d, m: p.m, y: p.y,
    title: x.title || null, bn: x.bn || null, fest: x.fest || null, note: x.note || '',
    state: !!x.state || sat || sun, bank: !!x.bank || sun || fourth, school: x.school ?? (sun ? 0 : sat ? 0.5 : 1), office: x.office ?? (sun ? 0 : sat ? 0.55 : 1),
    public: !!(x.state && x.bank), long: x.long || null, dry: !!x.dry, evening: x.evening || null, hooks: x.hooks || [],
    transport: x.transport || (sun ? 'sunday' : sat ? 'saturday' : 'weekday'),
    mult: { shop: x.shop ?? 1, pandal: x.pandal ?? 0, station: x.station ?? 1, river: x.river ?? 1, temple: x.temple ?? 1, night: x.night ?? 1 },
  };
  c.type = c.transport === 'weekday' || c.transport === 'saturday' || c.transport === 'sunday' ? c.transport : c.transport.startsWith('puja') || c.transport === 'dashami' ? 'puja' : 'holiday';
  c.shut = [c.state && 'state_office', c.bank && 'bank', c.school === 0 && 'school', c.office < 0.15 && 'private_office', c.dry && 'liquor'].filter(Boolean);
  c.puja = pujaStage(day);
  memo.set(day, c); return c;
}

// ---------------------------------------------------------------- how far the Puja has got
// Days on which each stage begins: 0 bamboo frames, 1 frames complete and planked, 2 cloth skins, 3 ornament and light gates,
// 4 idol in, early visitors, 5 full Puja (Panchami to Dashami). Afterwards `down` runs 0..1 until only stacked bamboo is left.
export const STAGES = ['bamboo frames', 'frames up', 'cloth on', 'ornament and lights', 'idol in', 'Puja'];
const STAGE_DAY = [-9, 7, 17, 22, 27, 32], DASHAMI = 37;
export function pujaStage(day) { let s = 0; while (s < 5 && day >= STAGE_DAY[s + 1]) s++; return s; }
// Smooth values for the builders of pandals. Nothing here jumps, so a player who passes daily sees it grow.
export function pujaAt(t) {
  const d = t / DAY, h = hourAt(t), day = dayAt(t), stage = pujaStage(day);
  const a = STAGE_DAY[stage], b = stage < 5 ? STAGE_DAY[stage + 1] : DASHAMI + 1;
  const out = {
    stage, name: STAGES[stage], k: clamp((d - a) / (b - a)),
    build: ramp(-9, 17, d), cloth: ramp(16.5, 23, d), decor: ramp(21, 29, d),
    idol: d >= 27.8 && d < DASHAMI + 0.68, eyes: d >= 26.2, open: d >= 32.6 && d < DASHAMI + 0.6, down: d < DASHAMI + 0.7 ? 0 : 0.05 + 0.95 * ramp(DASHAMI + 0.9, 47, d), lights: lightsAt(t),
  };
  if (day >= 44) { const k = ramp(43, 54.7, d), gone = ramp(57, 62, d); out.kali = k * (1 - gone); }       // smaller frames for Kali Puja
  else out.kali = 0;
  return out;
}
// Share of the Puja lights that is burning, 0..1.
export function lightsAt(t) {
  const d = t / DAY, h = hourAt(t), night = h < 12 ? 24 + h : h, day = h < 12 ? dayAt(t) - 1 : dayAt(t);      // the small hours belong to the evening before
  if (day < 19) return 0;
  const on = ramp(17.2, 18, night), late = day >= 32 && day <= 36 ? 1 - ramp(28.6, 29.4, night) : 1 - ramp(22.4, 23.4, night);
  const lvl = day < 22 ? 0.04 : day < 27 ? 0.15 : day < 31 ? 0.45 : day === 31 ? 0.75 : day <= 36 ? 1 : day === 37 ? 0.55 : day < 41 ? 0.12 : day >= 50 && day <= 56 ? 0.5 : 0;
  return lvl * on * late * (d < 0 ? 0 : 1);
}
// When the idol of one pandal leaves for the river: Dashami afternoon to the night of the 24th.
export const immersionAt = (seed) => { const r = ((Math.imul(seed | 0, 2654435761) >>> 0) / 4294967296); return r < 0.55 ? at(37, 15.5 + r * 9) : at(38 + Math.floor((r - 0.55) / 0.15), 17 + ((r * 97) % 1) * 5.5); };

// ---------------------------------------------------------------- questions people ask a calendar
export const daysTo = (day, iso) => dayOf(iso) - day;
export const LONG = {
  vishwakarma: { from: 4, to: 6, name: 'Vishwakarma Puja weekend', who: 'state offices and state schools' },
  gandhi: { from: 18, to: 20, name: 'Gandhi Jayanti weekend', who: 'offices and schools; banks on the 2nd and 4th' },
  puja: { from: 34, to: 37, name: 'Saptami to Dashami', who: 'nearly everybody, banks included' },
  puja_state: { from: 31, to: 42, name: 'the long Puja holiday', who: 'state offices and state schools' },
};
export const hasHook = (day, name) => calDay(day).hooks.includes(name);
export const findHook = (name, from = 0) => { for (let d = from; d < 200; d++) if (hasHook(d, name)) return d; return -1; };
// The next days worth knowing about: for the phone's calendar.
export function upcoming(day, n = 4) { const o = []; for (let d = day; d < day + 60 && o.length < n; d++) { const c = calDay(d); if (c.title) o.push(c); } return o; }
// "in three days", "tomorrow"
export const inDays = (n) => (n <= 0 ? 'today' : n === 1 ? 'tomorrow' : n === 7 ? 'in a week' : n === 14 ? 'in two weeks' : `in ${['', '', 'two', 'three', 'four', 'five', 'six', '', 'eight', 'nine', 'ten'][n] || n} days`);
export { sunOf };
