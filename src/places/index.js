// Places you can walk into. See notes/places.md. Cells come from jobs.js through the city worker; this file decides when,
// hangs the interactables on them and keeps g.s.in (the place the player is inside) up to date.
import { CellSet } from '../world/cells.js';
import { SEAL, CABS, WAYS } from './sealdah.js';
import { MESS } from './mess.js';
import { BABLU, FARHAD } from './stalls.js';
import { HOSTEL } from './hostel.js';
import { HomeDoors } from './doors.js';
import { clockArt, departures } from './sealdah.js';
const world = (o, x, z) => { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); return [o.x + x * c + z * s, o.z - x * s + z * c]; };
const T4 = world(SEAL, -5.3, -50.2);

export default class Places {
  constructor(g) { this.g = g; this.set = new CellSet(g); this.offs = new Map(); this.anchors = {}; this.list = []; this.t = 0; this.min = -1; this.standing = true; this.cabs = CABS; this.doors = new HomeDoors(g, () => this.lie());
    this.def('sealdah', 'Sealdah station', 'শিয়ালদহ', { x: 690, z: -600, near: 420, far: 520, open: true }); this.def('sealdah_platforms', 'Sealdah, the platforms', 'শিয়ালদহ', { x: 760, z: -650, near: 330, far: 430, open: true });
    this.def('sealdah_train', 'The 31612 local', '', { x: T4[0], z: T4[1], near: 260, far: 340, open: true, k: 'train', o: { id: 'sealdah_train', x: T4[0], z: T4[1], yaw: SEAL.yaw, cars: 8, full: 4, no: '31612', bn: 'শিয়ালদহ' } });
    this.def('mess_amherst', 'Dutta Mess', 'দত্ত মেস', { x: MESS.x, z: MESS.z, near: 150, far: 210 }); this.def('bablu', 'Bablu-da’s tea stall', 'বাবলুর চা', { x: BABLU.x, z: BABLU.z, near: 130, far: 180, open: true }); this.def('farhad', 'Farhad-chacha’s stall', 'বইয়ের দোকান', { x: FARHAD.x, z: FARHAD.z, near: 130, far: 180, open: true }); this.def('youth_moulali', 'State Youth Hostel, Moulali', 'রাজ্য যুব আবাস', { x: HOSTEL.x, z: HOSTEL.z, near: 130, far: 180, open: true });
  }
  def(id, name, bn, d) { this.list.push({ id, name, bn, x: d.x, z: d.z, open: !!d.open, view: null, get anchors() { return this.view ? this.points || (this.points = Object.fromEntries(Object.keys(this.view.d.anchors).map((k) => [k, this.view.at(k)]))) : null; }, floorplan: null }); this.set.add({ id, ...d, build: () => this.g.city.job('../places/jobs.js', 'build', { k: d.k || id, o: d.o }), ready: (v) => this.ready(id, v), gone: () => this.gone(id) }); }
  // every worker forgets the map's own Sealdah blocks before it builds a tile
  async load(on) { const C = this.g.city; await Promise.all((C.workers || []).map((w) => new Promise((ok) => { const id = ++C.jobId; C.jobCb.set(id, [ok, ok]); w.busy++; w.postMessage({ t: 'job', id, url: '../places/jobs.js', fn: 'clear', args: {} }); }))); on && on(1); }
  get(id) { return this.list.find((p) => p.id === id) || null; }
  at(p) { const r = this.set.at(p, 0.1); return r ? this.get(r.view.o.id) : null; }
  async enter(id, anchor) { const v = await this.set.need(id), p = this.get(id); if (!v || !p) return null; const a = v.at(anchor || (id === 'mess_amherst' ? 'room' : Object.keys(v.d.anchors)[0])); if (a) this.g.player.teleport(a.p, a.yaw); this.inside(p); return p; }
  async leave() { const id = this.g.s.in, v = id && this.set.get(id), a = v && v.at('door_in'); if (a) this.g.player.teleport([a.p[0] + Math.sin(v.o.yaw) * 1.6, 0.2, a.p[2] + Math.cos(v.o.yaw) * 1.6], v.o.yaw); this.inside(null); }
  inside(p) { const s = this.g.s, id = p && !p.open ? p.id : null; if ((s.in || null) === id) return; if (s.in && !this.get(s.in)) return; const was = s.in; s.in = id; if (was) this.g.emit('leave', { place: was }); if (id) this.g.emit('enter', { place: id, name: p.name, bn: p.bn }); }
  gone(id) { const p = this.get(id); p.view = null; p.points = null; (this.offs.get(id) || []).forEach((f) => f()); this.offs.delete(id); }
  ready(id, v) {
    const g = this.g, p = this.get(id), L = []; p.view = v; p.points = null; this.offs.set(id, L); const spot = (n, o, up = 1) => { const a = v.at(n); if (a && g.spots) L.push(g.spots.add({ id: 'pl_' + id + '_' + n, p: [a.p[0], a.p[1] + up * 0.9, a.p[2]], r: 1.7, ...o })); }, S = () => g.sim, buy = (k) => async () => { if (g.bazaar) await g.bazaar.trade(k); else if (S() && S().buy) await S().buy(k, { eat: true }); };
    const sit = (n, h = 0.44, dy = 0) => { const a = v.at(n); if (a) spot(n, { label: 'Sit down', bn: 'বসুন', prio: -0.2, when: () => !g.player.seat, fn: () => g.player.sit && g.player.sit({ p: [a.p[0], a.p[1] + dy, a.p[2]], yaw: a.yaw, h, kind: 'sit' }) }); };
    const open = (h0, h1) => { const h = g.clock.h; return h >= h0 && h < h1; };
    if (id === 'sealdah') { const W = g.people && g.people.crowd && g.people.crowd.lanes; if (W && W.add) { for (const o of WAYS) W.add(o); L.push(() => { for (const o of WAYS) W.drop(o.id); }); } spot('tea', { label: 'Drink tea', sub: '₹10', bn: 'চা', fn: buy('tea') }); spot('tea_out', { label: 'Drink tea', sub: '₹10', bn: 'চা', prio: -0.1, when: () => open(4.5, 23), fn: buy('tea') }); sit('bench', 0.46);
      for (let k = 1; k < 5; k++) spot('ticket' + k, { label: 'Ask at the ticket window', bn: 'টিকিট ঘর', prio: -0.1, fn: async () => { if (g.transit && g.transit.ticket) return g.transit.ticket('Sealdah'); if (g.ui && g.ui.say) await g.ui.say('Ticket clerk', 'Where to? Say it once, and loudly.', { bn: 'কোথায় যাবেন?' }); } });
      spot('taxi', { label: 'Prepaid taxi', bn: 'প্রিপেড ট্যাক্সি', prio: -0.1, fn: async () => { if (g.traffic && g.traffic.prepaid) return g.traffic.prepaid(); if (g.ui && g.ui.say) await g.ui.say('Taxi clerk', 'Name, place, how many bags. Pay here, not in the car.', { bn: 'নাম, জায়গা, ক’টা ব্যাগ?' }); } });
      const a = v.at('clockface'); this.clock = g.boards ? g.boards.add({ p: a.p, yaw: a.yaw, w: 2.1, h: 2.1, glow: 0.5, night: true, range: 330, art: this.face(g.clock.h) }) : 0; if (this.clock) L.push(() => g.boards.drop(this.clock)); this.min = -1; }
    if (id === 'mess_amherst') { const mine = () => { const r = g.s.home; return !!(r && (r === id || r.plot === id || r.id === id)) || !!(S() && S().housing && S().housing.rec && (S().housing.rec.plot === id || S().housing.rec.id === id)); };
      spot('bed', { label: 'Sleep', bn: 'ঘুম', when: mine, fn: () => this.lie() }, 0.6); spot('window', { label: 'Look out of your half of the window', bn: 'জানালা', prio: -0.3, fn: async () => { if (g.ui && g.ui.say) await g.ui.say(null, 'Half a window. All of the morning.'); } });
      spot('door_in', { r: 2.4, prio: -0.1, label: 'Knock', bn: 'কড়া নাড়ুন', when: () => !mine() && !(g.story && g.story.stage && g.story.stage.here('mashima')) && !(g.story && g.story.run), fn: async () => { const h = g.clock.h; if (g.ui && g.ui.say) await g.ui.say(null, h > 11.5 && h < 16.2 ? '“Mashima sleeps from twelve to four,” says a boy on the stairs, without taking out his earphones. “Nobody has ever woken her twice.”' : h >= 22.7 || h < 5.5 ? 'Shut. Behind it, very faintly, somebody is adding up. She is up again at six.' : 'Nobody comes. Somewhere above, a pressure cooker answers for the house.'); } });
      spot('wash', { label: 'Wash', bn: 'হাত-মুখ ধোয়া', when: mine, fn: async () => { if (S() && S().wash) await S().wash(); else if (S() && S().need) S().need('clean', 35); } }); sit('roof_bench', 0.42, 0); }
    if (id === 'bablu') { const on = () => open(6, 19.5) && g.clock.dow !== 0; spot('counter', { label: 'Drink tea', sub: '₹10', bn: 'চা', when: on, fn: buy('tea') }); sit('bench', 0.42); this.sign(v); if (g.R.air && g.R.air.emit) { const h = this.steam = g.R.air.emit('steam', v.at('stove').p, { rate: 7 }); L.push(() => { h.stop(); this.steam = null; }); } }
    if (id === 'youth_moulali') { const on = () => open(7, 23) || this.stay(); spot('counter', { r: 2, prio: 0.6, label: () => (this.stay() ? 'Go up to bed' : 'Take a bed for the night'), sub: () => (this.stay() ? 'Bed eleven, second floor' : '₹236'), bn: 'শয্যা', when: on, fn: () => this.desk() }); sit('bench', 0.42); }
    if (id === 'sealdah_train') v.show = this.standing;
  }
  // lying down, at the mess or at the hostel: how long is the player's to say
  async lie() {
    const g = this.g, S = g.sim; if (!S || !S.sleep) return; const h = g.clock.h, night = h > 18.5 || h < 5; let w = night ? '06:00' : 'nap';
    if (g.ui && g.ui.menu) w = await g.ui.menu({ title: 'Lie down', bn: 'শুয়ে পড়া', items: [...(night ? [{ id: '06:00', t: 'Till six, before the taps go dry' }, { id: '07:30', t: 'Till half past seven' }] : []), { id: 'nap', t: 'For an hour' }], no: 'Not yet' }); if (!w) return;
    const r = w === 'nap' ? await S.nap(1) : await S.sleep({ wake: w }); if (r && r.line && g.ui && g.ui.toast) g.ui.toast(r.line, { icon: 'bed' });
  }
  // the hostel's counter: a bed by the night, paid now; afterwards the same counter is the way up to it
  stay() { const s = this.g.s.stay; return !!(s && s.id === 'youth_moulali' && s.until > this.g.clock.t); }
  async desk() {
    const g = this.g, H = g.sim && g.sim.housing; if (!H) return; if (this.stay()) return this.lie(); const T = g.story; if (T && T.find && !T.run && T.find('talk:hostel')) await T.talk('hostel'); const say = (t) => (g.ui && g.ui.say ? g.ui.say('hostel', t) : 0), c = H.check('youth_moulali'); if (!c.ok) return say(c.line);
    const n = g.ui && g.ui.menu ? await g.ui.menu({ title: 'A bed in the dormitory', bn: 'শয্যা', items: [1, 2, 3].map((k) => ({ id: k, t: ['One night', 'Two nights', 'Three nights'][k - 1], price: k * c.cost.rent, sub: k === 1 ? 'Out by ten in the morning' : '' })), no: 'Not tonight' }) : 1; if (!n) return;
    const r = H.moveIn('youth_moulali', { nights: +n }); await say(r.ok ? 'Bed number eleven, second floor. The sheet was washed on Saturday. Come to me when you want the key.' : r.line);
  }
  // Bablu's sign is bare wood until the story has it painted
  sign(v) { const g = this.g, a = v.at('sign'); if (this.signOn || !(g.story && g.story.has && (g.story.has('sign_painted') || g.story.has('bablu_sign'))) || !g.boards) return; this.signOn = g.boards.add({ p: a.p, yaw: a.yaw, w: 1.86, h: 0.34, range: 90, art: { bg: '#f4c430', border: '#c9302c', style: 'paint', lines: [{ t: 'বাবলুর চা', s: 0.8, y: 0.55, w: 800, c: '#b8322f', f: 'serif' }] } }); this.offs.get('bablu').push(() => { g.boards.drop(this.signOn); this.signOn = 0; }); }
  face(h) { const m = Math.floor(h * 60); return { key: 'stface' + (m % 720), bg: '#fffaf0', px: 80, lines: [], draw: (x, w) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, w); x.strokeStyle = '#1b2340'; x.lineCap = 'round'; for (const [a, l, b] of [[(m / 720) * Math.PI * 2, 0.29, 0.06], [((m % 60) / 60) * Math.PI * 2, 0.45, 0.035]]) { x.lineWidth = w * b; x.beginPath(); x.moveTo(w / 2 - Math.sin(a) * w * 0.06, w / 2 + Math.cos(a) * w * 0.06); x.lineTo(w / 2 + Math.sin(a) * l * w, w / 2 - Math.cos(a) * l * w); x.stroke(); } } }; }
  update(dt, g) {
    this.set.update(dt); this.doors.update(dt); this.t -= dt; if (this.t > 0) return; this.t = 0.4; const p = g.player && g.player.p; if (p && !(g.player && g.player.frame)) this.inside(this.at([p[0], p[1] + 1, p[2]]));
    const v = this.set.get('sealdah'), m = Math.floor(g.clock.h * 60); // station clocks and departures, once a game minute
    if (v && g.boards && m !== this.min) { this.min = m; const t = clockArt(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')), D = departures(m / 60); v.d.boards.forEach((b, i) => { const h = v.boards && v.boards[i]; if (h === undefined) return; if (b.id === 'clock') g.boards.set(h, { art: t }); else if (b.id === 'departures' && this.dep !== D.key) g.boards.set(h, { art: D }); }); this.dep = D.key; if (this.clock) g.boards.set(this.clock, { art: this.face(g.clock.h) }); }
    if (v) { const z = v.zones.find((q) => q.id === 'hall'), k = 1 - Math.min(1, (g.env && g.env.lamps) || 0); if (z) { z.amb[0] = 0.13 + 0.11 * k; z.amb[1] = 0.16 + 0.46 * k; z.amb[2] = 0.16 + 0.27 * k; } } // green comes through the sheets only while there is day
    const T = this.set.get('sealdah_train'); if (T) T.show = this.standing && !(g.transit && g.transit.trains); const B = this.set.get('bablu'); if (B) { this.sign(B); const on = g.clock.h > 6 && g.clock.h < 19.5; if (this.steam) this.steam.on = on; }
  }
  begin(cam) { this.set.begin(cam); }
  draw(ctx) { this.set.draw(ctx); }
  lamps(r, ctx) { this.set.lamps(r, ctx); }
}
