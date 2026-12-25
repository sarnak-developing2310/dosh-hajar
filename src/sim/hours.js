// When things are open. Hours from research/rhythm.json (opening_hours); the small trades are our estimates.
// A kind has weekday hours w, and optionally sat, sun, puja (18 to 21 Oct) and late (shopping weeks before Puja, extra closing hours).
// 26 means two in the morning. An empty list means shut.
import { DAY, HOUR, dayAt, hourAt, dayName } from './clock.js';
import { calDay } from './calendar.js';

const T = {
  tea_stall: { name: 'the tea stall', w: [[5, 22.5]], puja: [[5, 28]] },
  tea_night: { name: 'the hospital tea stall', w: [[0, 24]] },
  sweet_shop: { name: 'the sweet shop', w: [[7, 22]], puja: [[6.5, 24]] },
  grocer: { name: 'the grocer', w: [[7, 13.5], [16, 22]], sun: [[7, 13.5]], puja: [[7.5, 13], [17, 21]] },
  street_cart: { name: 'the cart', w: [[6, 23]], puja: [[6, 28]] }, fruit_cart: { name: 'the fruit cart', w: [[6, 21.5]] }, office_cart: { name: 'the office stall', w: [[11, 16.5]], sun: [], puja: [] },
  roll_counter: { name: 'the roll counter', w: [[12, 23]], puja: [[11, 28]] }, biryani_shop: { name: 'the biryani shop', w: [[11, 23]], puja: [[11, 26]] },
  pice_hotel: { name: 'the pice hotel', w: [[10, 16], [19, 22.5]], puja: [[10, 16], [19, 23.5]], shutDays: [37] }, canteen: { name: 'the canteen', w: [[8, 23.5]], sun: [] }, canteen_public: { name: 'the public canteen', w: [[11.5, 15]], sun: [], puja: [], holiday: [] },
  mess: { name: 'the mess kitchen', w: [[7.5, 10], [13, 15], [20, 22.5]] }, home: { name: 'home', w: [[0, 24]] }, visit: { name: 'the visit', w: [[8, 22]] }, tubewell: { name: 'the tube-well', w: [[0, 24]] }, none: { name: 'the shop', w: [] },
  coffee_house: { name: 'the Coffee House', w: [[9, 21]], sun: [[9, 12.5], [17, 21]], puja: [], shutDays: [38] },
  bookshop: { name: 'the bookshop', w: [[11, 19.5]], sun: [], puja: [], shutDays: [33, 38] }, bookstall: { name: 'the bookstall', w: [[10.5, 19.5]], sun: [], puja: [] },
  hawker: { name: 'the pavement stall', w: [[10.5, 21]], puja: [[11, 20]], late: 1.25 }, cloth_shop: { name: 'the cloth shop', w: [[11, 21]], puja: [[11, 17]], shutDays: [36, 37, 38], late: 1.5 }, shoe_shop: { name: 'the shoe shop', w: [[11, 21]], puja: [[11, 17]], shutDays: [37], late: 1.5 },
  bedding: { name: 'the bedding shop', w: [[10, 20.5]], sun: [[10, 14]], puja: [] }, secondhand: { name: 'the second-hand shop', w: [[11, 19.5]], sun: [[11, 15]], puja: [] }, kite_shop: { name: 'the kite shop', w: [[9, 21]] },
  print_shop: { name: 'the print shop', w: [[10, 20]], sun: [], puja: [], shutDays: [38] }, photo_studio: { name: 'the photo studio', w: [[10.5, 20.5]], sun: [[10.5, 14]], puja: [[11, 21]] }, recharge: { name: 'the recharge shop', w: [[9, 21.5]], puja: [[11, 20]] }, cycle_shop: { name: 'the cycle shop', w: [[8, 20]], sun: [[8, 13]], puja: [], shutDays: [4] },
  pharmacy: { name: 'the pharmacy', w: [[8.5, 22.5]], sun: [[8.5, 14], [17.5, 22.5]] }, pharmacy_night: { name: 'the all-night pharmacy', w: [[0, 24]] }, laundry: { name: 'the laundry', w: [[8, 20]], sun: [[8, 13]], puja: [] }, barber: { name: 'the barber', w: [[7, 19]], shutDays: [], sun: [[7, 14]] }, salon: { name: 'the salon', w: [[9, 21]], late: 1 }, cobbler: { name: 'the cobbler', w: [[9, 19]], sun: [], puja: [] },
  newsstand: { name: 'the news stand', w: [[5, 11], [16, 19.5]], puja: [] }, flower_market: { name: 'the flower market', w: [[0, 24]] }, flower_stall: { name: 'the flower stall', w: [[5.5, 21.5]] }, toilet: { name: 'the public bath', w: [[5, 22]] },
  bank: { name: 'the bank', w: [[10, 16]], sun: [], bank: true }, atm: { name: 'the bank machine', w: [[0, 24]] }, state_office: { name: 'the government office', w: [[10.25, 17.25]], state: true }, office: { name: 'the office', w: [[9.5, 18.5]], office: true }, call_centre: { name: 'the call centre', w: [[0, 24]] },
  school: { name: 'the school', w: [[10.75, 16.5]], school: true }, mall: { name: 'the mall', w: [[11, 21.5]], late: 1 }, new_market: { name: 'New Market', w: [[10, 20]], sat: [[10, 19]], sun: [], puja: [[11, 17]], late: 0.75 }, gariahat: { name: 'Gariahat market', w: [[6, 21]], late: 1 },
  wholesale: { name: 'Burrabazar', w: [[10, 19.5]], sun: [], puja: [] }, godown: { name: 'the godown', w: [[10, 19.5]], sun: [], puja: [] }, koley_market: { name: 'Koley Market', w: [[0, 24]] }, fish_market: { name: 'the fish market', w: [[6, 12], [17, 21]] }, fish_wholesale: { name: 'Patipukur fish market', w: [[3.5, 9]] },
  kalighat: { name: 'the temple', w: [[5, 14], [17, 22.5]] }, dakshineswar: { name: 'the temple', w: [[6, 12.5], [15, 20.5]] }, sarobar: { name: 'the lake', w: [[5, 20]] }, kumartuli: { name: 'the workshop', w: [[8, 20]], shutDays: [33, 34, 35, 36, 37] }, pandal: { name: 'the pandal', w: [], shown: true },
  youth_office: { name: 'the hostel desk', w: [[7, 23]] }, police: { name: 'the police station', w: [[0, 24]] }, station: { name: 'the station', w: [[0, 24]] }, ferry: { name: 'the ferry ghat', w: [[6.5, 20.5]] }, metro: { name: 'the metro', w: [[6.75, 21.75]], sun: [[9, 21.75]], puja: [[13, 28]] },
};
const ALIAS = { tea: 'tea_stall', sweets: 'sweet_shop', roll: 'roll_counter', biryani: 'biryani_shop', dtp: 'print_shop', xerox: 'print_shop', books: 'bookshop', albert_hall: 'coffee_house', coffee: 'coffee_house', tutor: 'visit', cloth: 'cloth_shop', sari: 'cloth_shop', shop: 'grocer', stall: 'hawker', chemist: 'pharmacy', market: 'fish_market', vegetable: 'fish_market', temple: 'kalighat', park: 'sarobar', photo: 'photo_studio', phone_shop: 'recharge', mobile: 'recharge', jewellery: 'cloth_shop', shoe: 'shoe_shop', shoes: 'shoe_shop', medicine: 'pharmacy', flowers: 'flower_stall', restaurant: 'biryani_shop', school_state: 'school', government: 'state_office' };
export const KIND = (k) => (T[k] ? k : ALIAS[k] || null);
export const KIND_NAME = (k) => (T[KIND(k)] || { name: 'the shop' }).name;
export const KINDS = Object.keys(T);

// Hours of a kind of place on a day: [[from, to], ...]
export function hoursOf(kind, day) {
  const k = KIND(kind), o = T[k]; if (!o) return [[9, 21]]; const c = calDay(day);
  if (o.shutDays && o.shutDays.includes(day)) return []; if (o.bank) return c.bank ? [] : o.w; if (o.state) return c.state || c.dow === 0 || c.dow === 6 ? [] : o.w; if (o.school) return c.school > 0.5 ? (c.dow === 6 ? [[10.75, 13.5]] : o.w) : []; if (o.office) return c.office > 0.3 ? o.w : [];
  if (o.shown) return day >= 32 && day <= 37 ? (day === 33 ? [[8, 17]] : day === 37 ? [[7, 20]] : [[7, 28]]) : [];
  const big = day >= 34 && day <= 37; if (k === 'metro' && day === 33) return [[8, 24]]; if (big && o.puja) return o.puja; if (o.holiday && c.public) return o.holiday; let L = c.dow === 0 && o.sun ? o.sun : c.dow === 6 && o.sat ? o.sat : o.w;
  if (o.late && day >= 19 && day <= 32 && L.length) { L = L.map((q) => q.slice()); L[L.length - 1][1] += o.late; if (c.dow === 0 && !o.sun) L[0][0] = Math.max(9.5, L[0][0] - 1); } if (o.late && c.dow === 0 && day >= 5 && day <= 32 && !L.length) return [[11, 20]]; return L;
}
export function isOpen(kind, t) { const d = dayAt(t), h = hourAt(t); for (const [a, b] of hoursOf(kind, d)) if (h >= a && h < b) return true; for (const [, b] of hoursOf(kind, d - 1)) if (b > 24 && h < b - 24) return true; return false; }
// Next time it opens, or null within ten days. If it is open now, returns t.
export function nextOpen(kind, t) { if (isOpen(kind, t)) return t; const d0 = dayAt(t), h = hourAt(t); for (let d = d0; d < d0 + 12; d++) for (const [a] of hoursOf(kind, d)) if (d > d0 || a > h) return d * DAY + a * HOUR; return null; }
export function closesAt(kind, t) { const d = dayAt(t), h = hourAt(t); for (const [a, b] of hoursOf(kind, d)) if (h >= a && h < b) return d * DAY + b * HOUR; for (const [, b] of hoursOf(kind, d - 1)) if (b > 24 && h < b - 24) return (d - 1) * DAY + b * HOUR; return null; }
const clock12 = (h) => { h = ((h % 24) + 24) % 24; const m = Math.round((h % 1) * 60), k = Math.floor(h) % 12 || 12; return h === 0 ? 'midnight' : h === 12 ? 'noon' : m === 0 ? `${k}` : m === 30 ? `half past ${k}` : m === 15 ? `quarter past ${k}` : m === 45 ? `quarter to ${(k % 12) + 1}` : `${k}.${String(m).padStart(2, '0')}`; };
export const sayHour = clock12;
// "Shut. The pice hotel opens again at 7."
export function nextOpenLine(kind, t) {
  const n = nextOpen(kind, t), name = KIND_NAME(kind), Name = name[0].toUpperCase() + name.slice(1); if (n === null) return `${Name} is shut until further notice.`; if (n === t) return `${Name} is open.`;
  const dd = dayAt(n) - dayAt(t), h = hourAt(n), part = h < 12 ? ' in the morning' : h < 17 ? ' in the afternoon' : ' in the evening'; return `Shut. ${Name} opens ${dd === 0 ? `at ${clock12(h)}` : dd === 1 ? `at ${clock12(h)} tomorrow` : `on ${dayName(dayAt(n))} at ${clock12(h)}`}${dd === 0 && h >= 5 && h < 11 && hourAt(t) < 5 ? part : ''}.`;
}
// How many shutters are up along an ordinary street at this moment, 0..1. For drawing: shutter i is up if hash(i) < shutters(t).
export function shutters(t) { const c = calDay(dayAt(t)), h = hourAt(t), s = (a, b) => Math.max(0, Math.min(1, (h - a) / (b - a))), base = s(6.5, 11) * (1 - s(20.5, 22.75)), nap = 1 - 0.22 * s(13.2, 14.2) * (1 - s(15.6, 16.8)); let k = c.dow === 0 ? 0.55 : 1; if (c.puja) k = day4(c.day) ? 0.45 : 0.8; return base * nap * k; }
const day4 = (d) => d >= 34 && d <= 37;
