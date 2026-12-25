// Buying in the street: every open stall and shop near the player can be used. STREET says who sells where (g.street.posts),
// SIM knows prices, hours and what it does to him, UI shows the painted price board, PEOPLE lets him eat it.
//   await g.bazaar.trade('tea')            the board of one trade -> what was bought, or null
//   g.bazaar.have(item)                    eat or drink something that has been paid for (he can walk on with a cup)
import { foodsAt, servedAt, foodPrice } from '../sim/foods.js';
import { GOODS, goodsAt, goodsPrice, inSeason } from '../sim/goods.js';
import { isOpen, nextOpen, nextOpenLine } from '../sim/hours.js';
import { Pass, LONG, spell, when } from './pass.js';

// trade -> name, Bengali name, sellers in the sim, and (where the sim's seller is wider than the stall) the things on this board
export const TRADES = {
  tea: ['Tea stall', 'চায়ের দোকান', ['tea_stall']], roll: ['Rolls', 'রোল কর্নার', ['roll_counter']], phuchka: ['Phuchka', 'ফুচকা', ['street_cart'], ['phuchka', 'jhalmuri', 'ghugni']],
  fruit: ['Fruit', 'ফল', ['fruit_cart']], flower: ['Flowers', 'ফুল', ['flower_stall']], news: ['Newspapers', 'খবরের কাগজ', ['newsstand']], paan: ['Paan and small things', 'পান', ['tea_stall', 'recharge'], ['water', 'biscuits', 'recharge_calls', 'recharge_entry', 'recharge_data']],
  cobbler: ['Cobbler', 'মুচি', ['cobbler']], books: ['Old books', 'পুরোনো বই', ['bookstall']], hawker: ['Pavement shop', 'হকার', ['hawker']],
  s_books: ['Bookshop', 'বইয়ের দোকান', ['bookshop']], s_stationery: ['Paper and pens', 'খাতা কলম', ['bookshop'], ['notebook_plain', 'puja_magazine']], s_print: ['Print and photocopy', 'জেরক্স', ['print_shop']], s_tea: ['Tea cabin', 'কেবিন', ['tea_stall']],
  s_sweets: ['Sweet shop', 'মিষ্টির দোকান', ['sweet_shop']], s_cloth: ['Cloth shop', 'কাপড়ের দোকান', ['cloth_shop']], s_shoes: ['Shoe shop', 'জুতোর দোকান', ['shoe_shop']], s_pharmacy: ['Pharmacy', 'ওষুধের দোকান', ['pharmacy']], s_grocer: ['Grocer', 'মুদির দোকান', ['grocer']],
  s_phone: ['Mobile recharge', 'মোবাইল রিচার্জ', ['recharge']], s_electric: ['Electrical goods', 'ইলেকট্রিক', ['recharge']], s_salon: ['Salon', 'সেলুন', ['salon']], s_eatery: ['Pice hotel', 'পাইস হোটেল', ['pice_hotel']], s_biryani: ['Biryani', 'বিরিয়ানি', ['biryani_shop']], s_roll: ['Rolls', 'রোল কর্নার', ['roll_counter']],
  s_furniture: ['Second-hand goods', 'পুরোনো জিনিস', ['secondhand']], s_paan: ['Paan and small things', 'পান', ['tea_stall', 'recharge'], ['water', 'biscuits', 'recharge_calls', 'recharge_entry', 'recharge_data']], s_puja: ['Things for worship', 'দশকর্মা ভাণ্ডার', ['flower_stall']],
};
// what second-hand trades take back, and at what share of the new price; things from home are not for sale
const TAKES = { books: [0.4, ['book_old', 'puja_magazine']], s_books: [0.35, ['book_old', 'puja_magazine']], s_furniture: [0.42, ['table_fan', 'bicycle', 'mattress', 'bucket', 'mat', 'mosquito_net', 'pillow', 'padlock']] }, LATE = 2100;
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), NEAR = 8;

export default class Bazaar {
  constructor(g) { this.g = g; this.t = 0; this.spots = new Map(); this.cup = null; this.pass = new Pass(g); }
  // what this trade has on its board right now: [{ id, t, bn, price, sub, disabled, seller }]
  board(k) {
    const T = TRADES[k], t = this.g.clock.t, day = this.g.clock.day, h = this.g.clock.h, L = []; if (!T) return L;
    for (const s of T[2]) { if (!isOpen(s, t)) continue; for (const f of foodsAt(s)) if ((!T[3] || T[3].includes(f.id)) && servedAt(f, day, h) && !L.some((q) => q.id === f.id)) L.push({ id: f.id, t: f.name, bn: f.bn, price: foodPrice(f, day), seller: s }); for (const g of goodsAt(s)) if ((!T[3] || T[3].includes(g.id)) && inSeason(g, day) && !L.some((q) => q.id === g.id)) L.push({ id: g.id, t: g.name, bn: g.bn, price: goodsPrice(g, day), seller: s }); }
    return L;
  }
  say(line, icon) { const U = this.g.ui; if (line && U && U.toast) U.toast(line, { icon }); }
  sound(n, o) { const A = this.g.audio; if (A && A.play) try { A.play(n, o); } catch { /* silent */ } }
  async trade(k, post) {
    const g = this.g, T = TRADES[k], items = this.board(k); if (!T || !g.sim) return null; const more = this.sells(k); if (!items.length) { this.say(nextOpenLine(T[2][0], g.clock.t)); return null; }
    if (post && g.player && g.player.faceTo) g.player.faceTo(post.p, 0.9); const id = items.length === 1 && !(g.ui && g.ui.menu) ? items[0].id : g.ui && g.ui.menu ? await g.ui.menu({ title: T[0], bn: T[1], items: [...items, ...more] }) : items[0].id; if (!id) return null; if (id[0] === '!') return this.sell(k, id.slice(1));
    const q = items.find((i) => i.id === id), r = await g.sim.buy(id, { seller: q.seller }); if (!r || !r.ok) { this.sound('ui_deny'); this.say(r && r.line); return null; }
    if (r.price) this.sound('coins', { gain: 0.7 }); if (r.item.kind === 'food') { this.have(r.item, r.line); return r.item; } this.sound('wrap', { gain: 0.6 }); this.say(r.line); return r.item;
  }
  // what he could sell here: the two accountancy books of the first days, and used things this trade takes back
  sells(k) {
    const g = this.g, f = g.s.flags || {}, L = []; if ((k === 'books' || k === 's_books') && f.begun && !f.book && g.clock.day < 10) L.push({ id: '!accountancy', t: 'Sell the two accountancy books', bn: 'বই বিক্রি', sub: 'Ask what they would fetch', icon: 'book2' });
    const T = TAKES[k]; if (T && g.sim && g.sim.inv) for (const id of T[1]) if (g.sim.inv.has(id)) L.push({ id: '!' + id, t: 'Sell: ' + GOODS.get(id).name, bn: GOODS.get(id).bn, sub: 'They would give ₹' + this.worth(k, id), icon: 'coin' }); return L;
  }
  worth(k, id) { return Math.max(5, Math.round((goodsPrice(GOODS.get(id), this.g.clock.day) * TAKES[k][0]) / 5) * 5); }
  async sell(k, id) {
    const g = this.g; if (id === 'accountancy') { const there = this.pass.here('farhad'), sun = g.clock.dow === 0, who = k === 'books' ? 'Bookseller' : 'Bookshop'; if (g.ui && g.ui.say) { await g.ui.say(who, 'Accountancy? I have forty of those. They are holding up the shelf.'); await g.ui.say(who, there ? 'Farhad-chacha takes them. The green stall by the college railings, he is there now. It is a kind of illness.' : sun ? 'Farhad-chacha takes them. By the college railings. But not on a Sunday.' : 'Farhad-chacha takes them. By the college railings, from half past ten.'); } return null; }
    const G = GOODS.get(id), p = this.worth(k, id); if (!G || !g.sim.inv.take(id)) return null; g.sim.eco.earn(p, 'Sold: ' + G.name); this.sound('coins', { gain: 0.7 }); this.say(`Sold for ₹${p}.`, 'coin'); return { id, sold: p };
  }
  // a shutter that is down: when it goes up, and whether he wants to stand there till then
  async shut(k, late) {
    const g = this.g, T = TRADES[k], now = g.clock.t, L = T[2].map((s) => nextOpen(s, now)).filter((t) => t !== null), t = L.length ? Math.min(...L) : null; if (t === null || t - now > LONG || !g.ui || !g.ui.menu) return this.say(nextOpenLine(T[2][0], now), 'clock');
    const id = await g.ui.menu({ title: T[0], bn: T[1], sub: nextOpenLine(T[2][0], now), items: [{ id: 'wait', icon: 'clock', t: 'Wait till it opens', sub: spell(t - now) }], no: 'Walk on' }); if (id) await this.pass.until(t + (late ? LATE : 0) + 120);
  }
  // a cup stays in the hand while he walks on; food takes a moment of standing still
  async have(f, line) {
    const g = this.g, H = g.people && g.people.hero, n = (this.n = (this.n || 0) + 1), mine = () => this.n === n, drink = !!f.drink || /tea|coffee|water|infusion|tubewell/.test(f.id), clay = /^tea/.test(f.id), glass = /water|tubewell/.test(f.id), prop = drink ? (clay ? 'cup' : 'glass') : /rice|meal|plate|chicken|biryani|khichuri|bhog|ruti/.test(f.id) ? 'thali' : null;
    if (drink) this.sound(glass ? 'water_fill' : 'tea_pour', { gain: 0.8 }); else this.sound(/phuchka/.test(f.id) ? 'phuchka' : /jhalmuri/.test(f.id) ? 'jhalmuri' : 'plate', { gain: 0.8 }); if (H) { try { H.hold(prop); } catch { /* no such thing to hold */ } }
    await wait(0.9); this.say(line, drink ? 'cup' : 'food'); for (let i = 0; i < (drink ? 3 : 2) && mine(); i++) { if (g.mode === 'walk' || g.mode === 'ride') { if (H && H.play) try { H.play(drink ? 'drink' : 'eat', { loop: false }); } catch { /* soft */ } this.sound(drink ? 'sip' : 'eat', { gain: 0.6 }); } await wait(drink ? 5.5 : 3.4); }
    if (!mine()) return; if (H) { try { H.hold(null); } catch { /* soft */ } } if (clay && g.mode === 'walk') this.sound('cup_break', { gain: 0.7 });
  }
  // sellers within a few steps become spots; the rest stays quiet
  update(dt, g) {
    this.pass.update(dt); if ((this.t -= dt) > 0) return; this.t = 0.4; const P = g.player && g.player.p, L = g.street && g.street.posts, S = g.spots; if (!P || !S) return; const seen = new Set();
    if (L && g.mode === 'walk') for (const o of L) { if (o.role !== 'seller' || !o.p) continue; const k = o.trade || o.look, dx = o.p[0] - P[0], dz = o.p[2] - P[2]; if (!TRADES[k] || dx * dx + dz * dz > NEAR * NEAR || Math.abs(o.p[1] - P[1]) > 2) continue; seen.add(o.id); if (this.spots.has(o.id)) continue; const T = TRADES[k], a = k.startsWith('s_') ? 1.5 : 0.95, B = this.board(k); if (!B.length) continue; const lo = Math.min(...B.map((q) => q.price || 0)); this.spots.set(o.id, S.add({ id: 'bz_' + o.id, p: [o.p[0] + Math.sin(o.yaw) * a, P[1] + 1, o.p[2] + Math.cos(o.yaw) * a], r: 1.9, dy: 3, prio: 0.05, label: T[0], bn: T[1], sub: B.length === 1 ? '₹' + lo : 'from ₹' + lo, when: () => this.board(k).length > 0, fn: () => this.trade(k, o) })); }
    const X = g.street && g.street.shut; if (X && g.mode === 'walk') for (const o of X) { const k = o.trade || o.look, T = TRADES[k], dx = o.p[0] - P[0], dz = o.p[2] - P[2], id = 'x' + o.id; if (!T || dx * dx + dz * dz > 30 || Math.abs(o.p[1] - P[1]) > 2) continue; seen.add(id); if (this.spots.has(id)) continue; const a = k.startsWith('s_') ? 1.5 : 0.95, late = !!(o.g && ((o.g - 1) >> 1) & 1);
      this.spots.set(id, S.add({ id: 'bz_' + id, p: [o.p[0] + Math.sin(o.yaw) * a, P[1] + 1, o.p[2] + Math.cos(o.yaw) * a], r: 1.7, dy: 3, prio: -0.1, label: T[0], bn: T[1], sub: () => { const n = nextOpen(T[2][0], g.clock.t); return n === null || n <= g.clock.t ? 'Shut' : 'Shut till ' + when(n, g.clock.t); }, when: () => !this.pass.on && (g.player.speed || 0) < 0.4 && !this.board(k).length, fn: () => this.shut(k, late) })); }
    for (const [id, off] of this.spots) if (!seen.has(id)) { off(); this.spots.delete(id); }
  }
}
