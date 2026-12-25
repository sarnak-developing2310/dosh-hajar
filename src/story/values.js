// Everything a condition or a {variable} in the script can ask about. One table, so the test can list what is allowed.
import { WHERE, dist } from './where.js';

// Job ids are those of research/jobs.json; the script uses one short word for each trade.
const KEYS = [[/tea/, 'tea'], [/dtp|photocopy/, 'dtp'], [/pice|albert|coffee/, 'pice'], [/kumartuli|clay/, 'clay'], [/sweet/, 'sweets'], [/call/, 'calls'], [/cloth/, 'cloth'], [/burra|godown/, 'godown'], [/tutor/, 'tutor'], [/delivery_rider|rider|bicycle/, 'rider'], [/book/, 'books'], [/data_entry/, 'data'], [/pandal/, 'pandal'], [/photo_studio/, 'studio'], [/pharmacy/, 'pharmacy'], [/cleaner/, 'cleaner'], [/peon/, 'peon']];
export const jobKey = (id) => (id ? (KEYS.find(([r]) => r.test(id)) || [0, id])[1] : '');
export const HOME_NAMES = { youth_moulali: 'the youth hostel', lodge_sealdah: 'the lodge', mess_amherst: 'Dutta Mess', mess_muktaram: 'the Muktaram Babu Street mess', pg_jadavpur: 'the Jadavpur PG', pg_dumdum: 'the Dum Dum PG', pg_sector5: 'the Sector V PG', room_belgharia: 'the Belgharia room', flat_garia: 'the Garia flat' };
const JOB_WORDS = { tea: 'at the tea stall', dtp: 'at the xerox shop', pice: 'at the pice hotel', clay: 'at the workshop', sweets: 'at the sweet shop', calls: 'at the call centre', cloth: 'at the sari shop', godown: 'at the godown', tutor: 'teaching Bubai', rider: 'on the bicycle', books: 'at the bookshop', data: 'at the data office', pandal: 'at the pandal', studio: 'at the photo studio', pharmacy: 'for the pharmacy', cleaner: 'at the station', peon: 'at the office' };
const BOSS = { tea: 'Bablu-da', dtp: 'Montu-da', pice: 'Jagu-babu', clay: 'Nibaran-babu', sweets: 'Bina-di', calls: 'Sohini', cloth: 'Poltu-da', godown: 'Munim-ji', tutor: 'Sharmistha-di', rider: 'the app' };

const W = (c) => { const s = c.g.sim; try { return (s && s.weather && s.weather(c.g.clock.t)) || {}; } catch { return {}; } };
const homeOf = (c) => { const s = c.g.s; return s.home ? s.home.id : s.stay ? s.stay.id : ''; };
export const VARS = {
  day: (c) => c.g.clock.day, h: (c) => c.g.clock.h, dow: (c) => c.g.clock.dow,
  cash: (c) => c.g.s.cash, bank: (c) => c.g.s.bank, money: (c) => c.g.s.cash + c.g.s.bank,
  hunger: (c) => c.g.s.hunger, energy: (c) => c.g.s.energy, mood: (c) => c.g.s.mood, clean: (c) => c.g.s.clean,
  home: (c) => (c.g.s.home ? 1 : 0), stay: (c) => (c.g.s.stay ? 1 : 0), roof: (c) => (homeOf(c) ? 1 : 0),
  job: (c) => (c.g.s.job ? 1 : 0), shifts: (c) => (c.g.s.job ? c.g.s.job.shifts || 0 : 0), lates: (c) => (c.g.s.job ? c.g.s.job.late || 0 : 0), jobdays: (c) => (c.g.s.job ? c.g.clock.day - Math.floor((c.g.s.job.since || 0) / 86400) : 0), allshifts: (c) => c.g.s.stats.shifts || 0,
  finds: (c) => c.book.mine, letters: (c) => c.g.s.flags.letters || 0, pending: (c) => c.book.pending().length, replies: (c) => c.book.replies().length,
  rain: (c) => W(c).rain || 0, wet: (c) => W(c).wet || 0, flood: (c) => W(c).flood || 0, temp: (c) => W(c).tempC || 30, cloud: (c) => W(c).cloud || 0, wind: (c) => W(c).wind || 0,
  walking: (c) => (c.g.mode === 'walk' ? 1 : 0), riding: (c) => (c.g.player && c.g.player.frame ? 1 : 0), inside: (c) => (c.g.s.in ? 1 : 0), seated: (c) => (c.g.player && c.g.player.seat ? 1 : 0),
  women: () => 0, chance: (c) => c.dice(), papers: (c) => c.g.s.docs.photos || 0, photos: (c) => (c.g.s.phone.photos || []).length,
};
export const SPACES = {
  near: (c, x, r) => { const w = WHERE[x], p = c.g.player && c.g.player.p; if (!w || !p) return 0; if (w.in && c.g.s.in === w.in) return 1; return dist([w.x, w.z], [p[0], p[2]]) <= (r || 14) && !c.g.s.in ? 1 : 0; },
  in: (c, x) => (c.g.s.in === x || (WHERE[x] && WHERE[x].in && c.g.s.in === WHERE[x].in) ? 1 : 0),
  rel: (c, x) => c.g.s.rel[x] || 0, seen: (c, x) => (c.m.seen[x] !== undefined ? 1 : 0), times: (c, x) => c.m.times[x] || 0,
  has: (c, x) => c.g.s.inv[x] || 0, found: (c, x) => (c.book.has(+x || x) ? 1 : 0),
  job: (c, x) => (c.jobKey() === x ? 1 : 0), did: (c, x) => (Object.keys(c.g.s.jobs || {}).some((k) => jobKey(k) === x && (c.g.s.jobs[k].shifts || 0) > 0) ? 1 : 0),
  home: (c, x) => (homeOf(c).startsWith(x) ? 1 : 0), ago: (c, x) => (c.m.at[x] === undefined ? 1e6 : (c.g.clock.t - c.m.at[x]) / 3600),
  since: (c, x) => (c.m.seen[x] === undefined ? 1e6 : (c.g.clock.t - c.m.seen[x]) / 3600),
  ride: (c, x) => { const f = c.g.player && c.g.player.frame; return f && f.kind === x ? 1 : 0; }, line: (c, x) => { const f = c.g.player && c.g.player.frame; return f && String(f.line || '').toLowerCase().includes(x) ? 1 : 0; },
  is: (c, x) => (W(c).kind === x ? 1 : 0), wear: (c, x) => (String(c.g.s.wear || '').startsWith(x) ? 1 : 0),
};

const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const words = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty'], teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], cap = (s) => s[0].toUpperCase() + s.slice(1);
const count = (n) => (n < 10 ? cap(words[n]) : n < 20 ? teens[n - 10] : tens[Math.floor(n / 10)] + (n % 10 ? '-' + words[n % 10] : ''));
export const TEXT = {
  pujas: (c) => count(Math.max(0, 33 - c.g.clock.day)), // days till Shashthi
  cash: (c) => rs(c.g.s.cash), money: (c) => rs(c.g.s.cash + c.g.s.bank), spent: (c) => rs(Math.max(0, 10000 - c.g.s.cash - c.g.s.bank)),
  time: (c) => c.g.clock.str, baba: (c) => { const m = Math.floor(((c.g.clock.t % 86400) + 600) / 60) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  day: (c) => (c.g.clock.dayName ? c.g.clock.dayName(c.g.clock.day) : 'today'), dayn: (c) => c.g.clock.day + 1,
  home: (c) => HOME_NAMES[homeOf(c)] || (homeOf(c) ? 'the room' : 'the station'), job: (c) => JOB_WORDS[c.jobKey()] || 'at work', boss: (c) => BOSS[c.jobKey()] || 'the boss',
  mine: (c) => c.book.mine, hers: (c) => c.book.hers, minew: (c) => words[c.book.mine] || String(c.book.mine), left: () => '9,891', finds: (c) => c.book.found.length,
  greet: (c) => { const h = c.g.clock.h; return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; },
};
