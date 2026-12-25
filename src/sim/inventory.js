// What he owns: clothes and their state, the umbrella, the phone pack, small medicines, gifts, papers. And buying and using it all.
import { DAY, HOUR, dayAt, hourAt } from './clock.js';
import { FOODS, foodPrice, servedAt } from './foods.js';
import { GOODS, goodsPrice, inSeason } from './goods.js';
import { isOpen, KIND_NAME, nextOpenLine } from './hours.js';
import { takes, rs } from './economy.js';

const clamp = (x, a = 0, b = 100) => (x < a ? a : x > b ? b : x);
const WEAR_SLOT = (g) => g.slot || 'body';
export const FRESH_CLOTHES = { shirt1: { dirt: 8, crease: 5 }, shirt2: { dirt: 20, crease: 35 }, trousers1: { dirt: 15, crease: 20 }, sandals1: {} };

export class Inventory {
  constructor(sim) { this.sim = sim; }
  get s() { return this.sim.s; } get x() { return this.sim.x; }
  has(id) { const k = this.sim.items.idOf(id) || id; return (this.s.inv[k] || 0) > 0; }
  count(id) { return this.s.inv[this.sim.items.idOf(id) || id] || 0; }
  give(id, n = 1) { const g = GOODS.get(id), k = g ? g.id : id; if (g && g.bundle) { for (const b of g.bundle) this.give(b, n); return; } this.s.inv[k] = (this.s.inv[k] || 0) + n; if (g && g.uses) this.x.uses[k] = (this.x.uses[k] || 0) + g.uses * n; if (g && g.kind === 'wear') this.x.clothes[k] = this.x.clothes[k] || { dirt: 0, crease: 10 }; if (k === 'umbrella') this.x.umbrella = 1; if (g && g.card) this.x.card = (this.x.card || 0) + g.card; }
  take(id, n = 1) { const k = this.sim.items.idOf(id) || id; if ((this.s.inv[k] || 0) < n) return false; this.s.inv[k] -= n; if (this.s.inv[k] <= 0) delete this.s.inv[k]; return true; }

  // ---------------------------------------------------------------- buying
  // buy('egg_roll'), buy('shirt_formal', { price: 290 }), buy('veg_rice', { seller: 'pice_hotel', eat: false })
  // -> { ok, why, line, item, price }. why: 'closed' 'notnow' 'season' 'cash' 'phone' 'money' 'have' 'unknown'
  buy(id, { qty = 1, seller, from = 'any', price, eat = true, force = false } = {}) {
    const f = FOODS.get(id), g = f ? null : GOODS.get(id), it = f || g, t = this.sim.t, day = this.sim.day, h = this.sim.h; if (!it) return { ok: false, why: 'unknown', line: 'There is no such thing here.', item: null, price: 0 };
    if (it.where[0] === 'none') return { ok: false, why: 'unknown', line: id === 'pickle' ? 'There is only one maker of that, and she is in Krishnanagar.' : 'That was not bought in any shop.', item: it, price: 0 }; const sellers = seller ? [seller] : it.where, cost = Math.round((price ?? (f ? foodPrice(f, day) : goodsPrice(g, day))) * qty), no = (why, line) => ({ ok: false, why, line, item: it, price: cost });
    const at = sellers.find((k) => isOpen(k, t)); if (!at && !force) return no('closed', nextOpenLine(sellers[0], t)); if (f && !force && !servedAt(f, day, h)) return no('notnow', this.notNow(f, day, h)); if (g && !force && !inSeason(g, day)) return no('season', g.from !== undefined && day < g.from ? 'Not yet. Ask again in a week or two.' : 'All gone. The season is over.');
    if (g && g.kind === 'wear' && this.has(g.id) && !g.many) return no('have', 'You have one already. It is a good one.');
    const who = at || sellers[0]; if (cost && !this.sim.eco.pay(cost, (qty > 1 ? qty + ' × ' : '') + it.name, { from, seller: who })) { const w = this.sim.eco.why; return no(w, w === 'cash' ? `Cash only here, and you have ${rs(this.s.cash)}.` : w === 'phone' ? 'The phone has no balance to pay with, and the cash is not enough.' : `${rs(cost)}. You have ${rs(this.s.cash + this.s.bank)}.`); }
    this.sim.emit('buy', { id: it.id, price: cost, qty, seller: who });
    if (f) { if (eat) return { ok: true, item: it, price: cost, seller: who, ...this.sim.feel.eat(f, { qty }) }; this.give(f.id, qty); return { ok: true, item: it, price: cost, seller: who, line: f.line }; }
    return { ok: true, item: it, price: cost, seller: who, line: this.got(g, qty) };
  }
  notNow(f, day, h) { if (f.days && (day < f.days[0] || day > f.days[1])) return 'Not today. That belongs to a different week.'; const n = f.hours.find(([a]) => a > h), w = (q) => { const m = Math.round((q % 1) * 60), k = Math.floor(q) % 12 || 12; return m === 30 ? `half past ${k}` : m ? `${k}.${String(m).padStart(2, '0')}` : `${k}`; }; return n ? `Not yet. ${f.name} from ${w(n[0])}.` : `${f.name} is finished for today. Come at ${w(f.hours[0][0])}${f.hours[0][0] < 12 ? ' in the morning' : ''}.`; }
  // the effect of having bought it; services happen at once
  got(g, qty = 1) {
    const s = this.s, x = this.x, need = (k, d) => this.sim.feel.need(k, d, g.name);
    if (g.doc) { s.docs[g.doc] = (s.docs[g.doc] || 0) + g.n * qty; return g.line; }
    if (g.kind === 'phone') { const base = Math.max(this.sim.t, x.phoneUntil || 0); x.phoneUntil = base + g.days * DAY; x.phoneData = g.data; this.sim.emit('phone:pack', { until: x.phoneUntil, data: g.data }); return g.line; }
    if (g.kind === 'service') { const c = x.clothes[s.wear]; if (g.id === 'ironing' && c) c.crease = 0; else if (g.id === 'laundry' && c) { c.dirt = 0; c.crease = 0; } else if (g.id === 'laundry_bag') for (const k in x.clothes) Object.assign(x.clothes[k], { dirt: 0, crease: 25 }); else if (g.id === 'haircut' || g.id === 'haircut_salon') { x.hair = this.sim.t; need('mood', g.id === 'haircut' ? 3 : 4); need('clean', 6); } else if (g.id === 'umbrella_repair') x.umbrella = 1; else if (g.id === 'bicycle_day') x.cycleUntil = (dayAt(this.sim.t) + 1) * DAY; else if (g.id === 'cobbler') x.shoes = 1; return g.line; }
    this.give(g.id, qty); if (g.kind === 'gift') need('mood', 2); if (g.id === 'newspaper') need('mood', 1); if (g.id === 'metro_card') this.sim.emit('card', { balance: x.card }); return g.line;
  }

  // ---------------------------------------------------------------- the phone
  // Calls come in for a while after a pack has run out; data stops at once.
  get phoneUntil() { return this.x.phoneUntil || 0; }
  online() { return this.x.phoneUntil > this.sim.t && this.x.phoneData !== false; }
  canCall() { return this.x.phoneUntil > this.sim.t; }
  phone() { const left = (this.x.phoneUntil - this.sim.t) / DAY; return { online: this.online(), call: this.canCall(), days: Math.max(0, Math.ceil(left)), line: left <= 0 ? 'Your pack has expired. Calls come in. Nothing goes out.' : left < 2 ? 'Your pack ends ' + (left < 1 ? 'today.' : 'tomorrow.') : `${Math.ceil(left)} days left${this.x.phoneData === false ? ', calls only' : ''}.` }; }

  // ---------------------------------------------------------------- clothes
  wear(id) { const g = GOODS.get(id), k = g ? g.id : id; if (!g || g.kind !== 'wear' || !this.has(k)) return false; if (WEAR_SLOT(g) === 'body') this.s.wear = k; else this.x.worn[WEAR_SLOT(g)] = k; this.sim.emit('wear', { id: k, slot: WEAR_SLOT(g) }); return true; }
  // 0..100: what someone across a desk sees in the first two seconds, and the word for it
  look() {
    const s = this.s, x = this.x, w = GOODS.get(s.wear) || { smart: 0 }, c = x.clothes[s.wear] || { dirt: 20, crease: 30 }, legs = GOODS.get(x.worn.legs), feet = GOODS.get(x.worn.feet), hair = x.hair === undefined ? 0 : clamp(12 - Math.max(0, (this.sim.t - x.hair) / DAY - 7) * 0.7, 0, 12);
    const v = clamp(16 + 13 * (w.smart || 0) + 10 * ((legs && legs.smart) || 0) + 10 * ((feet && feet.smart) || 0) + 0.24 * s.clean + hair - 0.32 * c.dirt - 0.16 * c.crease - 22 * (x.soak || 0));
    return { v: Math.round(v), word: v > 82 ? 'very smart' : v > 64 ? 'neat' : v > 44 ? 'all right' : v > 26 ? 'a little crumpled' : 'as if you slept in it' };
  }
  // washing clothes in a bucket; needs detergent and somewhere to hang them. Dry in four hours of sun, two days of drizzle.
  washClothes() { if (!this.use('detergent')) return { ok: false, line: 'No detergent. Ten rupees at any grocer.' }; const w = this.sim.weather(this.sim.t); for (const k in this.x.clothes) if (k !== this.s.wear) Object.assign(this.x.clothes[k], { dirt: 0, crease: 40 }); const c = this.x.clothes[this.s.wear]; if (c) { c.dirt = Math.min(c.dirt, 12); c.crease = 40; } this.sim.feel.need('energy', -4, 'Washing'); return { ok: true, line: w.rain0 > 0.05 || w.overcast > 0.7 ? 'Everything is wet, and so is the air. It will dry by the weekend.' : 'Four shirts on a line, waving at another roof.' }; }

  // ---------------------------------------------------------------- umbrella
  get umbrella() { return this.has('umbrella') && this.x.umbrella > 0.12; }
  // called while it is open in the wind; a cyclone's edge turns it inside out sooner or later
  gust(k, minutes) { if (!this.umbrella || k < 0.6) return false; this.x.umbrella -= (k - 0.56) * minutes * 0.02; if (this.x.umbrella <= 0.12) { this.x.umbrella = 0; this.sim.emit('life', { id: 'umbrella', line: 'The umbrella turns inside out with a clap, like something giving its opinion. A cobbler can mend it.' }); return true; } return false; }

  // ---------------------------------------------------------------- using things
  use(id) {
    const g = GOODS.get(id), f = FOODS.get(id); if (f) { if (!this.take(f.id)) return false; this.sim.feel.eat(f); return true; } if (!g) return false; const k = g.id, x = this.x;
    if (g.uses) { if (!(x.uses[k] > 0)) return false; x.uses[k]--; if (x.uses[k] <= 0) { delete x.uses[k]; this.take(k); } if (g.cures === 'fever' && x.fever) x.fever.k *= 0.45; if (g.cures === 'stomach') x.stomach = 0; if (k === 'ointment') this.sim.feel.need('energy', 4, g.name); return true; }
    return this.take(k);
  }
  // Metro card: tap in and out. fareOff(12) -> true or false
  cardPay(fare) { if ((this.x.card || 0) < fare) return false; this.x.card = Math.round((this.x.card - fare) * 100) / 100; return true; }
  cardAdd(n, from) { if (!this.sim.eco.pay(n, 'Metro card recharge', { from, seller: 'metro' })) return false; this.x.card = (this.x.card || 0) + n * 1.05; return true; }
  // For the bag page: [{ id, name, bn, n, note, kind }]
  list() {
    return Object.entries(this.s.inv).filter(([, n]) => n > 0).map(([id, n]) => { const g = GOODS.get(id) || FOODS.get(id) || { id, name: id, kind: 'thing' }, c = this.x.clothes[id], u = this.x.uses[id]; return { id, n, name: g.name, bn: g.bn, kind: g.kind, line: g.line, note: c ? (c.dirt > 60 ? 'needs a wash' : c.dirt > 32 ? 'worn a few times' : c.crease > 50 ? 'creased' : 'clean') : id === 'umbrella' ? (this.umbrella ? '' : 'broken') : u ? `${u} left` : id === 'metro_card' ? rs(this.x.card || 0) : '' }; });
  }
}
export { takes, KIND_NAME, HOUR, hourAt };
