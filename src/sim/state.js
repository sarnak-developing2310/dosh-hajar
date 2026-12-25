// A new life. fresh() is g.s as DESIGN section 8 describes it; the sim's own small memory sits beside it in g.s.sim.
import { DAY, HOUR } from './clock.js';
import { FRESH_CLOTHES } from './inventory.js';
import { FRESH_NEEDS } from './needs.js';
import { FRESH_PURSE } from './economy.js';

export const VERSION = 1;
// 06:38 on Monday 14 September, the forecourt at Sealdah, facing the city
export const START = { t: 6 * HOUR + 38 * 60, p: [640, 0, -560], yaw: -Math.PI / 2 };
const copy = (o) => JSON.parse(JSON.stringify(o));

export const fresh = () => ({
  v: VERSION, t: START.t, cash: 10000, bank: 0, phoneNo: '55501 06480',      // no Indian mobile number begins with a five
  hunger: 58, energy: 70, mood: 66, clean: 72, p: START.p.slice(), yaw: START.yaw, in: null,
  home: null, stay: null, job: null, jobs: {}, applied: {}, docs: { photos: 2, photocopies: 2, cv: 1, aadhaar: true, pan: true, marks: true },
  rel: {}, flags: {}, inv: { shirt1: 1, shirt2: 1, trousers1: 1, sandals1: 1, pickle: 1 }, wear: 'shirt1',
  book: { found: [], notes: [] }, phone: { unread: 0, threads: {}, photos: [] }, ledger: [], stats: { km: 0, rides: 0, shifts: 0, meals: 0 },
});
// seed: the small accidents of this particular life (chance.js)
export const freshMind = (seed = 1) => ({
  seed, purse: { ...FRESH_PURSE }, uses: { pickle: 14 }, clothes: copy(FRESH_CLOTHES), worn: { legs: 'trousers1', feet: 'sandals1' }, ...FRESH_NEEDS,
  phoneUntil: 2 * DAY + 20 * HOUR, phoneData: true, rest: 0.8, comfort: 0.3, rooms: {}, warm: {}, owed: {}, payDone: {}, done: {}, luck: {},
});
// Fills whatever an older or half-made state is missing, and keeps the numbers in range. Never throws, never deletes.
export function mend(s, seed) {
  const f = fresh(), num = (k, a, b) => { const v = +s[k]; s[k] = Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : f[k]; };
  for (const k in f) if (s[k] === undefined) s[k] = f[k]; for (const k of ['hunger', 'energy', 'mood', 'clean']) num(k, 0, 100); num('cash', 0, 1e9); num('bank', 0, 1e9); s.cash = Math.round(s.cash); s.bank = Math.round(s.bank);
  for (const k of ['docs', 'stats', 'phone', 'book']) s[k] = { ...f[k], ...s[k] }; if (!s.inv[s.wear]) { s.inv.shirt1 = s.inv.shirt1 || 1; s.wear = 'shirt1'; }
  const m = freshMind(seed), x = s.sim || (s.sim = {}); for (const k in m) if (x[k] === undefined) x[k] = m[k]; s.v = VERSION; return s;
}
