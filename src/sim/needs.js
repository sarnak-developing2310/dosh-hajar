// Hunger, energy, mood and cleanliness. All 0..100, 100 is best. They give a day its texture; they never kill and never nag.
// The worst that happens: you nod off, someone feeds you, you get a cold, you have a day you would rather not talk about.
import { HOUR, DAY, hourAt } from './clock.js';
import { calDay, pujaAt } from './calendar.js';
import { rideCrowd } from './crowd.js';
import { goodsAt } from './goods.js';

const clamp = (x, a = 0, b = 100) => (x < a ? a : x > b ? b : x);
// per game hour: hunger lost, energy lost, cleanliness lost
const BODY = {
  idle: [5.6, 2.8, 1.6], walk: [6.8, 3.9, 2.4], run: [9.5, 9.0, 4.4], ride: [5.4, 3.0, 2.0], talk: [5.4, 2.8, 1.2], wait: [5.2, 2.3, 1.4],
  desk: [5.6, 4.0, 1.2], stand: [6.6, 5.4, 2.2], heavy: [8.8, 7.8, 4.6], clay: [6.8, 5.5, 5.0], night: [5.8, 5.2, 1.2], cycle: [8.4, 7.0, 4.0], teach: [5.6, 3.8, 1.0], sleep: [3.1, 0, 0.5], doze: [4.0, -7, 0.8], vigil: [3.6, -3, 0.8],
};
const WHY = { sleep: 'sleep', doze: 'doze', wait: 'wait', ride: 'ride', cut: 'idle', walk: 'walk', work: 'stand', study: 'desk' };
const DOZE = ['You close your eyes for one second. It is a long second.', 'You sat down to tie a lace. The lace is tied, the light has moved, and there is a dog asleep on your foot.', 'You wake with the pattern of a bench on your cheek. Nobody has taken anything. Somebody has left a banana.', 'You were only resting your head on the railing. The railing has been resting on you.', 'A boy is poking you with a cricket bat, politely. “Dada, you are on the pitch.”', 'You wake because it is quiet, and it is quiet because somebody has asked the whole tea stall to let you sleep.'];
const SOAKED = ['Wet to the skin. After this there is no point in running, and it becomes almost pleasant.', 'Your shoes have opinions about the rain, and at every step they state them.', 'You are wet in places you had forgotten. Under a shop awning eleven strangers move up to make room for a twelfth.', 'The rain has got into the collar and is reading downwards.', 'Wet through. A man selling umbrellas watches you go by with real sorrow.'];
export const FRESH_NEEDS = { soak: 0, lonely: 20, lastMeal: 0, awake: 0.6, ma: 0 };

export class Needs {
  constructor(sim) { this.sim = sim; this.mode = null; this.acc = 0; this.shelter = false; this.last = {}; this.W = {}; }
  get s() { return this.sim.s; } get x() { return this.sim.x; }

  // The one door for changing a need. why is shown nowhere by itself; UI may use it.
  need(k, d, why = '') { const s = this.s; if (!(k in s) || !d) return s[k]; const a = s[k]; if (k === 'mood') d *= d > 0 ? clamp((102 - a) / 48, 0.1, 1.2) : clamp(a / 50, 0.45, 1.15); s[k] = clamp(a + d); if (Math.abs(d) >= 0.75) this.sim.emit('need', { k, v: s[k], d: s[k] - a, why }); return s[k]; }

  // What he is doing right now, as a word from BODY. Jobs and the clock's `why` decide; otherwise the feet do.
  activity() { const g = this.sim.g, c = this.sim.clock; if (this.mode) return this.mode; if (c.why === 'cut' && (c.h >= 22.5 || c.h < 5.3)) return 'vigil'; if (c.why && WHY[c.why]) return c.why === 'work' && this.sim.work && this.sim.work.load ? this.sim.work.load : WHY[c.why]; const p = g.player; if (g.mode === 'talk' || g.mode === 'menu') return 'talk'; if (g.mode === 'work') return (this.sim.work && this.sim.work.load) || 'stand'; if (p && p.frame) return 'ride'; const v = p && p.vel ? Math.hypot(p.vel[0], p.vel[2]) : 0; return v > 4.2 ? 'run' : v > 0.4 ? 'walk' : 'idle'; }
  indoors() { const g = this.sim.g; return !!(this.s.in || this.shelter || (g.player && g.player.frame) || g.under); }

  // dt in game seconds
  step(dt, t) {
    const s = this.s, x = this.x, h = dt / HOUR, act = this.activity(), B = BODY[act] || BODY.idle, sleeping = act === 'sleep', W = this.sim.weather(t, this.W), inside = this.indoors() || sleeping || this.sim.clock.why === 'work', hot = clamp((W.feels - 36) / 10, 0, 1) * (inside ? 0.35 : 1);
    const p = this.sim.g.player, ride = act === 'ride' && p && p.frame ? rideCrowd(p.frame.kind || 'bus', t, hourAt(t) < 13 ? 1 : -1) : 0, stand = ride && !p.seat ? 1 : 0;
    if (this.sim.clock.why === 'work' || this.sim.g.mode === 'work') x.toil = Math.min(16, (x.toil || 0) + h * 0.26); x.toil = (x.toil || 0) * Math.exp(-h / 92);      // settles at the hours worked per day
    // hunger
    s.hunger = clamp(s.hunger - B[0] * h); const empty = clamp((14 - s.hunger) / 14, 0, 1);
    // energy: sleep gives it back, everything else spends it
    if (sleeping) s.energy = clamp(s.energy + 11.6 * h * (x.rest ?? 0.8) * (1 - 0.35 * empty) * (x.fever ? 1 - 0.4 * x.fever.k : 1)); else s.energy = clamp(s.energy - h * (B[1] * (1 + 0.22 * hot + 0.18 * empty + (x.fever ? 0.5 * x.fever.k : 0)) + 3.4 * ride * stand - (act === 'ride' && !stand ? 1.2 : 0)));
    if (ride * stand > 0.72) x.crush = t;
    // cleanliness and clothes
    const soak = x.soak || 0; s.clean = clamp(s.clean - h * (B[2] * (1 + 0.9 * hot) + 4 * ride)); const c = x.clothes && x.clothes[s.wear]; if (c && !sleeping) { c.dirt = clamp((c.dirt || 0) + h * (B[2] * 0.95 + 1.5 * ride)); c.crease = clamp((c.crease || 0) + h * (2.4 + 9 * ride * stand)); }
    // rain: a few minutes are nothing, a quarter of an hour without an umbrella is a story
    const out = !inside && W.rain0 > 0.05; if (out) { const um = this.sim.inv.umbrella, k = W.rain0 * (um ? 0.1 + 0.4 * clamp(W.wind - 0.5, 0, 1) : 1); x.soak = Math.min(1, soak + k * h * 6.5); if (um) this.sim.inv.gust(W.wind, dt / 60); if (x.soak > 0.45 && !x.wetSaid) { x.wetSaid = t; this.need('mood', -3, 'Soaked'); this.need('clean', -5, 'Soaked'); if (x.wetDay !== this.sim.day) { x.wetN = (x.wetN || 0) + 1; x.wetDay = this.sim.day; this.say('soaked', SOAKED[(x.wetN - 1) % SOAKED.length]); } } } else { x.soak = Math.max(0, soak - h * (inside ? 0.62 : 0.5 + 0.5 * (1 - W.cloud))); if (x.soak < 0.05) x.wetSaid = 0; }
    if (soak > 0.55) x.chill = Math.min(3, (x.chill || 0) + h * soak * (inside ? 0.4 : 1)); else x.chill = Math.max(0, (x.chill || 0) - 0.4 * h);
    if (x.chill > 1.5 && !x.fever && s.energy < 42 && t > (x.immune || 0)) { x.fever = { t, k: 0.75 }; x.chill = 0; this.say('fever', 'Your eyes feel hot and the light has edges. You have caught a cold, the honest kind.'); }
    if (x.fever) { x.fever.k -= h * (sleeping ? 0.045 : 0.016) * (s.hunger > 35 ? 1.2 : 0.8); if (x.fever.k <= 0.05) { x.fever = null; x.immune = t + 14 * DAY; x.chill = 0; this.say('well', 'The fever is gone. Everything smells of something again.'); } }
    // mood drifts slowly towards what the days amount to; events move it directly
    if (!sleeping) { x.lonely = clamp((x.lonely ?? 20) + h * 1.15); x.awake = (x.awake || 0) + h; const aim = this.aim(t, W, inside); s.mood = clamp(s.mood + (aim - s.mood) * (1 - Math.exp(-h * 0.07)) - 1.5 * h * ride * stand); } else { x.awake = Math.max(0, (x.awake || 0) - 2.4 * h); s.mood = clamp(s.mood + (56 - s.mood) * (1 - Math.exp(-h * 0.02))); }
    this.watch(t, act, h, empty);
  }
  // Where the mood is heading: body, bed, money, company, sky, season.
  aim(t, W, inside) {
    const s = this.s, x = this.x, o = this.outlook(t), puja = pujaAt(t).open || 0, c = calDay(this.sim.day); let a = 51; a += 0.26 * (s.hunger - 58) + 0.28 * (s.energy - 55) + 0.1 * (s.clean - 58); a += 24 * ((x.comfort ?? 0.35) - 0.45); a -= 20 * o; a -= 0.24 * Math.max(0, (x.lonely || 0) - 38);
    if (!inside) a += 9 * W.gold + 5 * W.rainbow + (W.kind === 'washed' || W.kind === 'fair' ? 2 : 0) - 5 * (x.soak || 0) - 3 * (W.overcast > 0.8 && !W.rain0 ? 1 : 0) - 7 * clamp((W.feels - 41) / 8, 0, 1); a += 9 * puja + (c.dow === 0 && !puja ? 2 : 0) - 2.4 * clamp((x.toil || 0) - 8.6, 0, 6); if (x.fever) a -= 12 * x.fever.k; return clamp(a, 14, 92);
  }
  outlook(t) { if (!this.oT || t - this.oT > 2 * HOUR || t < this.oT) { this.oT = t; this.oV = this.sim.eco.outlook().worry; } return this.oV; }

  // Low values have consequences, once, with a hand held out.
  watch(t, act, h, empty) {
    const s = this.s, x = this.x; if (act === 'sleep' || act === 'doze' || act === 'vigil') return; if (this.sim.clock.why === 'work') { if (s.energy < 6) x.nod = this.sim.day; s.energy = Math.max(s.energy, 2); x.starve = 0; return; } x.starve = empty >= 1 ? (x.starve || 0) + h : 0;
    if (x.starve > 3 && !this.busy) { x.starve = 0; this.rescue('faint'); } else if (s.energy <= 0.5 && !this.busy && t > (x.dozeT || 0)) { x.dozeT = t + 15 * HOUR; this.rescue('doze'); }
    if (act !== 'idle' && act !== 'walk') return; if (t < (x.hintT || 0)) return; const H = this.hint(t); if (H) { x.hintT = t + 2.5 * HOUR; if (!(this.sim.day - this.last[H.id] < 2)) { this.last[H.id] = this.sim.day; this.sim.emit('life', { id: 'hint:' + H.id, line: H.line, small: true }); } }
  }
  // One quiet remark, at most every couple of hours and each kind once a day. Null when there is nothing to say.
  hint(t = this.sim.t) {
    const s = this.s, x = this.x, h = hourAt(t), d = this.sim.day, one = (L) => L[Math.floor(d / 2) % L.length];
    if (s.hunger < 22) return { id: 'hunger', line: h < 11 ? one(['Something is frying in a sweet shop, and it is talking to you personally.', 'Breakfast is happening to everybody else in this street.']) : h < 16 ? one(['You have started reading the menus on other people’s walls.', 'A plate goes by at the height of your eyes. You watch it all the way to its table.', 'It is rice time. The whole city smells of mustard oil and other people’s mothers.']) : one(['You notice every roll counter on the street. There are a great many.', 'Your stomach makes a remark. The man beside you pretends it was the bus.', 'You think about an egg. Then, in some detail, about two.']) };
    if (s.energy < 20) return { id: 'energy', line: h > 21 || h < 5 ? one(['The pavement looks soft. That is a sign.', 'Every step has begun to ask for a reason.', 'Your eyes close at the red light and open at the horn.']) : one(['You read the same signboard three times. It still says the same thing.', 'You nod at something a stranger has said, and then find that he was on the phone.', 'There is a bench in the shade. It has been keeping a place for you.']) };
    if (s.clean < 22) return { id: 'clean', line: one(['The seat next to you on the bus stays empty. There is a tap in every lane and a bath at the station for a few rupees.', 'You have become the colour of the road. A tap, a mug, five minutes.']) };
    if ((x.lonely || 0) > 82) return { id: 'lonely', line: one(['You have not said anything since yesterday except “how much?”. Ma would pick up on the first ring.', 'You laugh at something and look round for somebody to show it to.', 'Today you have spoken to two conductors and a cat. The phone is in your pocket.']) };
    if (x.clothes && x.clothes[s.wear] && x.clothes[s.wear].dirt > 78) return { id: 'shirt', line: 'The collar has gone the colour of the pavement. It is time for a bucket and a Sunday.' }; return null;
  }
  say(id, line) { this.sim.emit('life', { id, line }); }

  // A bad moment with someone kind in it. The effects are applied here; UI and story only have to tell it.
  rescue(kind) {
    const s = this.s, x = this.x; let o; x.rescues = (x.rescues || 0) + 1; const n = x.rescues;
    if (kind === 'faint') {
      const free = s.cash + s.bank < 60; s.hunger = Math.max(s.hunger, 46); s.energy = Math.max(s.energy, 12); this.need('mood', free ? 2 : -3, 'Looked after'); let cost = 0; if (free) x.owe = (x.owe || 0) + 40; else if (this.sim.eco.pay(40, 'Rice and dal, on the spot')) cost = 40;
      o = { kind, cost, line: ['The street tips slowly to one side. Somebody has your elbow. “When did you eat?” says a woman with a ladle, and does not wait for the answer. Rice, dal, a fried egg.', 'You sit down on a step because the step has come up to meet you. A man you have never seen puts a plate in your hand. “Eat first. Faint later.”', 'Black spots, then a paper cup of sugar water, then a circle of opinions about young people and breakfast. One of the opinions brings rice.'][n % 3] + (free ? ' “Pay when you can.” She writes nothing down. You will have to remember it yourself.' : '') };
    } else o = { kind: 'doze', cost: 0, hours: 1.2, line: DOZE[n % DOZE.length] };
    this.sim.emit('rescue', o); if (kind === 'doze') { s.energy = Math.max(s.energy, this.sim.clock.lapse ? 10 : 3); if (n % 3 === 2) this.need('hunger', 8, 'A banana'); if (!this.sim.clock.lapse) { this.busy = true; Promise.resolve(this.sim.clock.skip(1.2 * HOUR, { why: 'doze' })).finally(() => { this.busy = false; }); } } return o;
  }

  // ---------------------------------------------------------------- things that do you good
  eat(f, { qty = 1 } = {}) {
    const s = this.s, x = this.x, t = this.sim.t, was = s.hunger, full = was > 88 && f.meal > 20; x.seen = x.seen || {}; const first = !x.seen[f.id]; x.seen[f.id] = (x.seen[f.id] || 0) + 1; const tired = (x.lastFood === f.id && f.meal > 25 ? 0.5 : 1); if (f.meal > 25) x.lastFood = f.id;
    this.need('hunger', f.meal * qty * (full ? 0.4 : 1), f.name); this.need('mood', (f.mood * tired + (first && f.meal ? 2 : 0)) * (was < 25 && f.meal > 20 ? 1.35 : 1), f.name); if (f.energy) this.need('energy', f.energy * (x.teaN > 4 ? 0.4 : 1), f.name); if (f.drink) { if (x.teaDay !== this.sim.day) { x.teaDay = this.sim.day; x.teaN = 0; } x.teaN = (x.teaN || 0) + 1; }
    let extra = ''; if (f.meal >= 45 && f.mood <= 4 && x.uses && x.uses.pickle > 0 && this.sim.inv.has('pickle')) { this.sim.inv.use('pickle'); this.need('mood', 3, 'Ma’s pickle'); extra = x.uses.pickle ? ' A little of Ma’s pickle on the side.' : ' That was the last of Ma’s pickle. You wipe the jar with a piece of ruti, and then with a finger.'; } if (f.meal >= 24) { x.lastMeal = t; s.stats.meals = (s.stats.meals || 0) + 1; } if (f.where && f.where[0] === 'street_cart' && !f.drink && f.id !== 'banana' && this.sim.weather(t, this.W).wet > 0.6) x.risky = t; this.sim.emit('eat', { id: f.id, first }); return { line: full ? 'You are full, but nobody ever refused a ' + f.name.toLowerCase().replace(/^two |^four |, .*$/g, '') + ' for a reason like that.' : f.line + extra, first };
  }
  // time spent with somebody; k 0..1 how good it was
  friend(id, k = 0.6) { const x = this.x; x.lonely = clamp((x.lonely ?? 20) - 30 - 40 * k); this.need('mood', 2 + 7 * k, id); if (id === 'ma') x.ma = this.sim.t; }
  // a place worth the walk: full effect the first time, a little on later days, once a day
  place(id, v = 1) { const x = this.x; x.places = x.places || {}; const d = this.sim.day, p = x.places[id]; if (p === d) return 0; x.places[id] = d; const n = (p === undefined ? 11 : 5) * v * (0.8 + 0.5 * this.sim.weather(this.sim.t, this.W).gold); this.need('mood', n, id); return n; }
  // What a crowded ride adds to the time it takes. For journeys that are jumped over: sim.journey() does the clock and this together.
  commute({ min = 30, kind = 'bus', seat = false, crowd } = {}) { const k = crowd ?? rideCrowd(kind, this.sim.t, this.sim.h < 13 ? 1 : -1), h = min / 60; if (k > 0.72 && !seat) this.x.crush = this.sim.t; if (!seat) this.need('energy', -4.5 * k * h, 'The journey'); this.need('mood', seat ? 1.2 * h : -4.5 * h * k, 'The journey'); this.need('clean', -5 * k * h, 'The journey'); return k; }

  // ---------------------------------------------------------------- washing
  // where: 'home' (free with a tap), 'bath' (public bath, a few rupees), 'tap' (street tap, honest and cold)
  wash(where = 'home') { const s = this.s, soap = this.sim.inv.use('soap'), full = { home: 94, tank: 86, bath: 90, tap: 74 }[where] || 86; if (where === 'bath' && !this.sim.eco.pay(10, 'Public bath', { seller: 'toilet' })) return false; s.clean = Math.max(s.clean, full - (soap ? 0 : 14)); this.x.soak = Math.max(0, (this.x.soak || 0) - 0.5); this.need('mood', 2, 'A bath'); this.sim.emit('need', { k: 'clean', v: s.clean, d: 0, why: 'wash' }); return true; }

  // ---------------------------------------------------------------- reading them
  // Words for the four, for people who do not like numbers.
  status() {
    const s = this.s, w = (v, L) => L[v > 82 ? 0 : v > 58 ? 1 : v > 34 ? 2 : v > 14 ? 3 : 4];
    return { hunger: w(s.hunger, ['full', 'fine', 'peckish', 'hungry', 'very hungry']), energy: w(s.energy, ['wide awake', 'fine', 'a little tired', 'tired', 'asleep on your feet']), mood: w(s.mood, ['happy', 'all right', 'flat', 'low', 'very low']), clean: w(s.clean, ['fresh', 'fine', 'dusty', 'grubby', 'in need of a tap']) };
  }
  // How the body changes play: walking speed, work, talk. 1 = normal.
  mods() { const s = this.s, x = this.x, tired = clamp((26 - s.energy) / 26, 0, 1), empty = clamp((18 - s.hunger) / 18, 0, 1); return { tired: clamp(Math.max(tired, 0.7 * empty, x.fever ? 0.6 * x.fever.k : 0), 0, 1), work: clamp(1 - 0.28 * tired - 0.18 * empty - (x.fever ? 0.15 * x.fever.k : 0) + 0.06 * clamp((s.mood - 60) / 30, -1, 1), 0.4, 1.08), charm: clamp(0.5 + 0.004 * s.mood + 0.002 * s.clean, 0, 1.1) }; }

  // ---------------------------------------------------------------- sleep
  // How well this bed will do tonight, 0..1, with the reason that matters most.
  night({ comfort = 0.4, kit = {}, noise = 0.3, shared = 1, fan = true, roof = true } = {}, t = this.sim.t) {
    const W = this.sim.weather(t, this.W), d = this.sim.day, L = []; let q = 0.6 + 0.36 * comfort; const warm = clamp((W.tempC - 26.4) / 3, 0, 1) * (fan ? 0.35 : 1), bites = kit.mosquito_net || comfort > 0.8 || W.rain0 > 0.3 ? 0 : d < 60 || d > 170 ? 1 : 0.3;
    const add = (v, line) => { if (v > 0.015) { q -= v; L.push([v, line]); } }; add(0.09 * warm, 'The fan moved the heat from one side of the room to the other.'); add(0.11 * bites, 'One mosquito, all night, in your left ear.'); add(0.1 * noise, 'The street talked until two and began again at four.'); add(shared > 2 ? 0.035 : shared > 1 ? 0.015 : 0, 'Somebody in the next bed was sawing wood in his sleep.'); if (!(kit.mattress || comfort >= 0.5)) add(0.08, 'You could feel every slat, and by morning you knew them by name.'); add(0.28 * (this.x.soak || 0), 'You went to bed damp and woke up damp.'); if (!roof) add(0.12, 'A bench was made for sitting.'); add(this.s.hunger < 18 ? 0.09 : 0, 'You dreamt about rice.'); if (pujaAt(t).open > 0.5 && d !== 33) add(0.06, 'The dhak played until four. You did not mind as much as you should have.');
    L.sort((a, b) => b[0] - a[0]); return { q: clamp(q, 0.3, 0.98), worst: L[0] ? L[0][1] : W.rain0 > 0.1 ? 'Rain on the roof all night. Nobody sleeps badly in that.' : 'You slept the way you used to at home.' };
  }
}
export { DAY, goodsAt };
