// Money. Two pockets: cash (notes that have to be changed) and the bank, which is also the phone's UPI balance.
// Everything that costs or pays goes through pay() and earn(), so the ledger always adds up.
import { DAY, dayAt } from './clock.js';
import { calDay } from './calendar.js';

const hash = (a, b = 0) => { let h = (Math.imul(a | 0, 1664525) + Math.imul(b | 0, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
export const rs = (n) => (n < 0 ? '−' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN');

// Who takes what (research/living.json, upi_vs_cash). Anyone not listed takes both.
const TAKES = {
  bus: 'cash', minibus: 'cash', auto: 'cash', toto: 'cash', tram: 'cash', ferry: 'cash', rickshaw: 'cash', pice_hotel: 'cash', mess: 'cash', barber: 'cash', street_cart: 'cash', tubewell: 'cash', cobbler: 'cash', newsstand: 'cash', canteen_public: 'cash', flower_market: 'cash', toilet: 'cash',
  cab: 'both', biketaxi: 'both', taxi: 'both', tea_stall: 'both', roll_counter: 'both', sweet_shop: 'both', biryani_shop: 'both', pharmacy: 'both', print_shop: 'both', recharge: 'both', metro: 'both', rail: 'both', hawker: 'both', cloth_shop: 'both', landlord: 'both', office_cart: 'both', coffee_house: 'cash', app: 'upi',
};
export const takes = (seller) => TAKES[seller] || 'both';

// ---------------------------------------------------------------- change
const NOTES = [500, 200, 100, 50, 20, 10, 5, 2, 1];
// Ma’s tiffin box: five-hundreds on top, for courage, then hundreds, fifties, and a brick of tens. Exactly 10,000.
export const FRESH_PURSE = { 500: 10, 200: 5, 100: 20, 50: 12, 20: 15, 10: 100, 5: 10, 2: 15, 1: 20 };
const total = (P) => NOTES.reduce((s, n) => s + n * (P[n] || 0), 0);
const breakUp = (amount, big = true) => { const P = {}; for (const n of NOTES) { if (!big && n > 100) continue; const k = Math.floor(amount / n); if (k) { P[n] = k; amount -= k * n; } } return P; };
// The notes you would hand over: exact if the purse can do it, else the smallest sum that covers the price.
export function handOver(P, amount) {
  const give = {}; let left = amount; for (const n of NOTES) { const k = Math.min(P[n] || 0, Math.floor(left / n)); if (k) { give[n] = k; left -= k * n; } }
  if (!left) return { give, sum: amount, exact: true };
  for (const n of [...NOTES].reverse()) if ((P[n] || 0) > 0 && n >= amount) return { give: { [n]: 1 }, sum: n, exact: false };
  const g2 = {}; let need = amount; for (const n of NOTES) { while (need > 0 && (P[n] || 0) - (g2[n] || 0) > 0) { g2[n] = (g2[n] || 0) + 1; need -= n; } } return { give: g2, sum: amount - need, exact: need === 0 };
}
const CHANGE_LINES = {
  bus: ['“Change! Give change!” He says it to the whole bus, but he is looking at you.', 'He folds your note lengthways, tucks it behind his ear and says “getting down where?”, which means later.', '“Five hundred? On a ten-rupee ticket? Dada, I am a bus, not a bank.”'],
  tram: ['He counts your change out of the leather bag, one coin at a time, and does not seem to mind.'],
  auto: ['“No change.” He has not looked. He never looks.', '“Khuchro din, dada.” Change, please. The whole auto waits while you search.'],
  tea_stall: ['He sends the boy to the shop next door with your note. The boy takes his time.', '“Pay tomorrow,” he says, and pushes the note back. He will remember. So will you.'],
  street_cart: ['He looks at the note, then at the sky, then goes off to three other carts to break it.'],
  pice_hotel: ['Change comes back on the saucer, under the fennel.'], any: ['“Anything smaller?”', 'The drawer is opened, stirred, and shut again. “Wait two minutes.”'],
};

export class Economy {
  constructor(sim) { this.sim = sim; this.why = ''; }
  get s() { return this.sim.s; } get x() { return this.sim.x; }

  // ---- the purse always agrees with s.cash, whoever changed it
  purse() { const x = this.x; if (!x.purse) x.purse = { ...FRESH_PURSE }; const d = this.s.cash - total(x.purse); if (d > 0) { const add = breakUp(d); for (const n in add) x.purse[n] = (x.purse[n] || 0) + add[n]; } else if (d < 0) x.purse = breakUp(this.s.cash); return x.purse; }
  small() { const P = this.purse(); return NOTES.filter((n) => n <= 50).reduce((q, n) => q + n * (P[n] || 0), 0); }
  // What happens when you hold out money: { give, back, exact, hard, line }. Nothing is paid yet.
  tender(amount, seller = 'any') {
    const q = handOver(this.purse(), amount), back = q.sum - amount, big = seller === 'bus' || seller === 'auto' || seller === 'tea_stall' || seller === 'street_cart' || seller === 'minibus', hard = !q.exact && (big ? back > 85 : back > 390), L = CHANGE_LINES[seller === 'minibus' ? 'bus' : seller] || CHANGE_LINES.any;
    return { give: q.sum, notes: q.give, back, exact: q.exact, hard, line: hard ? L[Math.floor(hash(Math.floor(this.sim.t / 60), 3) * L.length)] : '' };
  }

  // ---- pay and earn
  afford(n, { from = 'any', seller } = {}) { const s = this.s, w = seller ? takes(seller) : 'both', cash = from !== 'upi' && w !== 'upi' ? s.cash : 0, upi = from !== 'cash' && w !== 'cash' && this.upi() ? s.bank : 0; return cash + upi >= n; }
  upi() { return this.sim.inv.online(); }
  // from: 'cash' | 'upi' | 'any'. With 'any', small sums go in cash, larger ones by phone, and a sum may be split between the two.
  pay(amount, why = '', { from = 'any', seller, quiet } = {}) {
    amount = Math.round(amount); this.why = ''; if (!(amount > 0)) return amount === 0; const s = this.s, w = seller ? takes(seller) : 'both', upiOk = w !== 'cash' && from !== 'cash' && this.upi(), cashOk = w !== 'upi' && from !== 'upi';
    let c = 0, b = 0; if (cashOk && s.cash >= amount && (amount <= 120 || !upiOk || s.bank < amount || from === 'cash')) c = amount; else if (upiOk && s.bank >= amount) b = amount; else if (cashOk && s.cash >= amount) c = amount; else if (cashOk && upiOk && s.cash + s.bank >= amount) { b = s.bank; c = amount - b; }
    else { this.why = s.cash + s.bank < amount ? 'money' : w === 'cash' || from === 'cash' ? 'cash' : !this.upi() ? 'phone' : 'money'; return false; }
    if (c) { const P = this.purse(), q = handOver(P, c); if (q.exact && /^(bus|minibus|auto|tram|ferry)$/.test(seller || '')) this.x.exact = (this.x.exact || 0) + 1; for (const n in q.give) P[n] -= q.give[n]; const back = breakUp(q.sum - c); for (const n in back) P[n] = (P[n] || 0) + back[n]; s.cash -= c; }
    s.bank -= b; this.log(-amount, why); if (!quiet) this.sim.emit('money', { delta: -amount, why, cash: s.cash, bank: s.bank, by: b && c ? 'both' : b ? 'upi' : 'cash' }); return true;
  }
  earn(amount, why = '', { to = 'cash', quiet } = {}) { amount = Math.round(amount); if (!(amount > 0)) return 0; const s = this.s; if (to === 'cash') { this.purse(); s.cash += amount; } else s.bank += amount; this.log(amount, why); if (!quiet) this.sim.emit('money', { delta: amount, why, cash: s.cash, bank: s.bank, by: to }); return amount; }
  log(amount, why) { const L = this.s.ledger || (this.s.ledger = []); L.push([Math.round(this.sim.t), amount, why]); if (L.length > 600) L.splice(0, L.length - 600); }

  // ---- bank machines. Three free withdrawals a month, then a fee (our estimate of the 2026 charge).
  atm(amount, id = 'atm') {
    const x = this.x, day = this.sim.day, month = Math.floor((day + 14) / 30.5); amount = Math.floor(amount / 100) * 100; const out = this.atmOut(id); if (out) return { ok: false, why: 'empty', line: out };
    if (x.atmMonth !== month) { x.atmMonth = month; x.atmN = 0; } const fee = x.atmN >= 3 ? 23 : 0; if (amount < 100) return { ok: false, why: 'least', line: 'The machine gives hundreds and five hundreds. Nothing smaller has ever come out of it.' };
    if (this.s.bank < amount + fee) return { ok: false, why: 'money', line: 'Insufficient balance, says the screen, in three languages.' };
    x.atmN = (x.atmN || 0) + 1; const s = this.s, P = this.purse(); s.bank -= amount + fee; const k = Math.max(0, Math.floor((amount - 200) / 500)), h = (amount - k * 500) / 100; P[500] = (P[500] || 0) + k; P[100] = (P[100] || 0) + h; s.cash += amount; if (fee) this.log(-fee, 'Bank machine fee');
    this.sim.emit('money', { delta: -fee, why: fee ? 'Bank machine fee' : 'From the bank', cash: s.cash, bank: s.bank, moved: amount, by: 'atm' }); return { ok: true, fee, line: fee ? 'Out come the notes, warm. The fourth time in a month costs twenty-three rupees.' : 'Out come the notes, warm, face down.' };
  }
  atmOut(id) { const d = this.sim.day, c = calDay(d), long = c.puja || !c.bank, r = hash(seedOf(id), d * 5 + Math.floor(this.sim.h / 5)); return r < (long ? 0.34 : 0.07) ? (long ? 'NO CASH, on a square of cardboard. The whole city got here before you.' : 'The screen says it regrets the inconvenience. It does not look sorry.') : ''; }
  deposit(amount) { const s = this.s; amount = Math.min(Math.round(amount), s.cash); if (amount <= 0) return false; this.purse(); s.cash -= amount; s.bank += amount; this.sim.emit('money', { delta: 0, why: 'Into the bank', cash: s.cash, bank: s.bank, moved: -amount, by: 'atm' }); return true; }
  // A friend at the counter turns your cash into phone money, or the other way round.
  swap(amount, to = 'upi') { const s = this.s; if (to === 'upi') return this.deposit(amount); if (s.bank < amount) return false; s.bank -= amount; this.purse(); s.cash += amount; this.sim.emit('money', { delta: 0, why: 'Changed for cash', cash: s.cash, bank: s.bank, moved: amount, by: 'swap' }); return true; }

  // ---- fines. Nobody is ruined by one; everybody remembers it.
  fine(kind, { fare = 0 } = {}) {
    const F = { ticketless: [250 + fare, 'Travelling without a ticket', 'He writes the receipt slowly and in full. Your name looks strange in his handwriting.'], jaywalk: [10 + 10 * Math.floor(hash(Math.floor(this.sim.t / 600), 5) * 5), 'Crossing where you should not', '“There is a zebra crossing, dada. The zebra died for you.”'], no_tap: [25, 'Left without tapping out', 'The gate stays shut until the card has paid for its bad manners.'], platform: [250, 'No platform ticket', 'Ten rupees would have done it.'] }[kind] || [50, 'Fine', ''];
    const n = Math.min(F[0], this.s.cash + this.s.bank); if (n > 0) this.pay(n, F[1]); this.sim.feel.need('mood', -5, F[1]); this.x.fines = (this.x.fines || 0) + 1; return { amount: n, line: F[2], short: n < F[0] };
  }

  // ---- haggling. const h = haggle('shirt_formal'); h.line; h.offer(250) -> { state:'deal'|'counter'|'no'|'gone', price, line }
  haggle(item, { price, seed = Math.floor(this.sim.t / 3600), warm = 0 } = {}) {
    const g = this.sim.items.get(item) || { id: String(item), price: price || 100, name: String(item) }, base = price || g.price, r = hash(seedOf(g.id), seed), r2 = hash(seedOf(g.id) + 9, seed), round = (n) => (n < 100 ? 5 : 10) * Math.round(n / (n < 100 ? 5 : 10)), H = { item: g.id, ask: round(base * (1.4 + 0.35 * r)), floor: round(base * (0.82 + 0.1 * r2 - 0.05 * warm)), tries: 0, state: 'open', price: 0 }; H.first = H.ask;
    H.line = [`“${rs(H.ask)}. Fixed price.” Nothing on this pavement has a fixed price.`, `“For you, ${rs(H.ask)}. For anyone else, more.”`, `“${rs(H.ask)}. Feel the cloth, dada. Feel it.”`][Math.floor(r * 3)];
    H.offer = (n) => {
      n = Math.round(n); H.tries++; if (H.state === 'deal' || H.state === 'gone') return H; if (n >= H.ask || n >= H.floor * (1.12 - 0.05 * H.tries)) { H.state = 'deal'; H.price = Math.min(n, H.ask); this.sim.emit('haggle', { id: g.id, price: H.price, ask: H.first }); H.line = n >= H.ask ? 'He agrees so fast that you both feel a little sorry.' : ['“Take it, take it. My children will eat air.” He is already folding it.', '“First sale of the day, I cannot refuse.” ' + (this.sim.h > 16 ? 'The lamps are already lit.' : 'It may even be true.'), '“Because you asked nicely.” You had not, particularly.'][H.tries % 3]; return H; }
      if (n < H.floor * 0.6) { H.state = H.tries > 1 ? 'gone' : 'no'; H.line = H.state === 'gone' ? 'He turns to another customer. There is no other customer.' : '“At that price, dada, I will come and buy from you.”'; return H; }
      H.ask = round(Math.max(H.floor, H.ask - (H.ask - H.floor) * (0.42 + 0.12 * H.tries))); H.state = 'counter'; if (H.tries >= 4) { H.ask = H.floor; H.line = `“${rs(H.floor)}. Last. Really last.” His hand is on the bag.`; } else H.line = [`“${rs(H.ask)}, and I am losing money.”`, `“Cost price is more than that. All right, ${rs(H.ask)}.”`, `He looks away, at the traffic, for a long moment. “${rs(H.ask)}.”`][(H.tries + seed) % 3]; return H;
    }; return H;
  }

  // ---- how long will it last? Everyday spending of the last six days against what is in the two pockets.
  outlook() {
    const s = this.s, t = this.sim.t, from = Math.max(0, t - 6 * DAY); let spent = 0; for (const [q, a, why] of s.ledger || []) if (q >= from && a < 0 && a > -260 && !/Rent|deposit|broker|Fine/i.test(why)) spent -= a;
    const days = Math.max(1, (t - from) / DAY), perDay = Math.max(70, days < 2 ? 160 : spent / days), money = s.cash + s.bank, due = this.sim.housing ? this.sim.housing.nextDue() : null, n = Math.floor(money / perDay);
    // The question everybody in a mess asks from the tenth of the month: does it reach until the wages?
    const W = this.sim.work, j = W && W.current(), np = j ? W.nextPay(j.id) : null, wait = np ? np.in : null, before = due && due.kind === 'rent' && due.days >= 0 && (wait === null || due.days < wait) && due.days < 14 ? due.amount : 0, reach = Math.floor((money - before) / perDay), short = wait !== null && wait > 1 && reach < wait, idle = !j && !(W && W.mine().length) && s.home && reach < 14;
    const word = (k) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][k] || String(k), cap = (q) => q[0].toUpperCase() + q.slice(1);
    const line = money < 20 ? 'Nothing in the pocket but the pocket.' : due && due.amount > money && due.day - dayAt(t) < 8 ? `${rs(money)}. The rent is ${rs(due.amount)}, ${due.in}.` : n <= 1 ? `${rs(money)}. Enough for today.` : n < 5 ? `${rs(money)}. ${['', '', 'Two', 'Three', 'Four'][n]} days, if nothing happens. Something usually happens.` : short ? `${rs(money)}. ${cap(word(Math.max(1, reach)))} days at this rate${before ? ', after the rent' : ''}. The ${this.x.firstPay ? 'next' : 'first'} wages are ${word(wait)} days away.` : idle ? `${rs(money)}. About ${word(Math.max(1, reach))} days at this rate, and no wages in sight.` : n < 14 ? `${rs(money)}. About ${n} days at this rate.` : `${rs(money)}. Enough to stop counting for a while.`;
    return { money, perDay: Math.round(perDay), days: n, reach, wait, due, line, why: money < 20 || n < 5 ? 'purse' : due && due.amount > money && due.day - dayAt(t) < 5 ? 'rent' : short ? 'reach' : idle ? 'idle' : '', worry: money < 20 ? 1 : due && due.amount > money && due.day - dayAt(t) < 5 ? 0.8 : n < 2 ? 0.75 : n < 5 ? 0.45 : short ? 0.35 : idle ? 0.3 : 0 };
  }
  // today / this week, for the phone's account page: [{ day, in, out }]
  daily(n = 7) { const d1 = this.sim.day, L = Array.from({ length: n }, (_, i) => ({ day: d1 - n + 1 + i, in: 0, out: 0 })); for (const [t, a] of this.s.ledger || []) { const q = L[dayAt(t) - (d1 - n + 1)]; if (q) if (a > 0) q.in += a; else q.out -= a; } return L; }
}
