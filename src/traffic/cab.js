// A yellow taxi hailed from the pavement: any one that stands or crawls within reach. The driver says a price; you pay it, ask for the
// real one, or ask for the meter. Then he sits in the back and is driven there through the traffic (ride.js); E skips the rest of the way.
// Autos and hand-pulled rickshaws can be stopped the same way. At a stand he can also hire something to drive himself.
import { taxiAsk, fareFor } from '../sim/fares.js';
import { WHERE } from '../story/where.js';
const TAXI = { amb: 1, ntaxi: 1, btaxi: 1, auto: 1, rick: 1 }, SAY = { auto: ['Take an auto', 'অটো', 'All three seats'], rick: ['Take a rickshaw', 'রিকশা', 'For short ways'] }, rs = (n) => '₹' + n.toLocaleString('en-IN');
const TO = ['sealdah', 'moulali', 'mess', 'college_sq', 'bablu', 'esplanade', 'newmarket', 'parkst', 'maidan', 'flowers', 'burrabazar', 'hedua', 'sweets', 'fivepoint', 'bagbazar', 'kt_lane', 'nandan', 'kalighat', 'gariahat_x', 'lakes', 'jadavpur', 'garia', 'calls', 'dakshin', 'airport'];
const NO = ['“Meter? It has gone home to Bihar for the Pujas.”', '“The meter works. I do not, at that price.”', 'He looks at you the way one looks at rain, and lets the clutch in half a turn.'], YES = ['“Sit, sit. Do not tell the others.”', 'He clicks his tongue, which is a yes.', '“Your first time in the city, dada? Sit.”'];
export class Cab {
  constructor(g, traffic) { this.g = g; this.tr = traffic; this.v = null; this.t = 0; g.spots.add({ id: 'cab', r: 4.4, prio: -0.15, p: () => (this.v ? [this.v.x, (this.v.y || 0) + 0.9, this.v.z] : null), label: () => (SAY[this.v.kind] || ['Take a taxi'])[0], bn: 'ট্যাক্সি', sub: () => (SAY[this.v.kind] || [0, 0, this.v.rank ? 'Or drive one yourself' : 'Say where'])[2], when: () => !!this.v && !this.v.mine && !this.busy && !g.player.seat && !g.player.frame && !(g.story && g.story.run) && !!g.sim, fn: () => this.hail() }); }
  update(dt) {
    if ((this.t -= dt) > 0) return; this.t = 0.35; const D = this.tr.drive, p = this.g.player && this.g.player.p; if (!D || !p || this.busy) return; let b = null, m = 4.6;
    for (const L of [D.parked, D.list]) for (const v of L || []) if (TAXI[v.kind] && (v.v || 0) < 2.2) { const d = Math.hypot(v.x - p[0], v.z - p[2]); if (d < m) { m = d; b = v; } } this.v = b;
  }
  places() {
    const g = this.g, p = g.player.p, L = [], s = g.s, add = (id, t, x, z, yaw) => { const km = (Math.hypot(x - p[0], z - p[2]) * 1.32) / 1000; if (km > 0.45) L.push({ id, t, x, z, yaw, km }); };
    const U = g.ui, G = U && U.guide, M = (G && G.plan && G.to) || (U && U.hud && U.hud.goal && U.hud.goal.p && { n: 'Where I am expected', x: U.hud.goal.p[0], z: U.hud.goal.p[2] }) || null; if (M && M.x !== undefined) add('goal', M.n || 'The place on my map', M.x, M.z);
    const H = s.home && g.places && g.places.doors ? g.places.doors.door(s.home.id) : null; if (H) add('home', 'Home', H[0], H[2]); for (const k of TO) { const w = WHERE[k]; if (w) add(k, w.name, w.x, w.z, w.yaw); } const rank = (q) => (q.id === 'goal' ? 0 : q.id === 'home' ? 1 : 2); return L.sort((a, b) => rank(a) - rank(b) || a.km - b.km);
  }
  // where he stops: at the kerb of the street the place is named after, if that is close; otherwise at the place itself
  stop(q) {
    const R = this.g.roads; if (!R || !R.near || q.id === 'home') return q; let b = null, bd = 190;
    for (let ring = 0; ring < 5; ring++) for (let k = 0; k < (ring ? 6 + ring * 4 : 1); k++) { const a = (k / (6 + ring * 4)) * 6.283, x = q.x + Math.sin(a) * ring * 36, z = q.z + Math.cos(a) * ring * 36, n = R.near(x, z, { max: 26, main: true }); if (!n || !n.name || n.c > 4) continue; const d = Math.hypot(n.x - q.x, n.z - q.z); if (d < bd && (n.name.includes(q.t) || q.t.includes(n.name))) { bd = d; b = { ...n }; } }
    if (!b) return q; const nx = b.dz, nz = -b.dx, s = (q.x - b.x) * nx + (q.z - b.z) * nz < 0 ? -1 : 1, o = s * (b.w / 2 + 1.4); return { ...q, x: b.x + nx * o, z: b.z + nz * o, yaw: Math.atan2(b.dx, b.dz) };
  }
  // the way there by car at this hour, from the road graph; straight distance and a guess if it finds none
  way(q, h) { const g = this.g, p = g.player.p, R = g.roads; let w = null; try { w = R && R.route ? R.route([p[0], p[2]], [q.x, q.z], { mode: 'car', t: g.clock.t }) : null; } catch { w = null; } if (w && w.len > 200) return { km: w.len / 1000, sec: Math.max(150, w.time) }; const rush = (h > 8.5 && h < 11.5) || (h > 16.8 && h < 20.5); return { km: q.km, sec: Math.max(240, (q.km / (h < 6 || h > 22.5 ? 30 : rush ? 13 : 19)) * 3600) }; }
  async hail() {
    const g = this.g, U = g.ui, v = this.v, k0 = v.kind; let L = this.places(); if (!U || !U.menu) return; this.busy = true;
    try {
      if (v.rank) { const w = await U.menu({ title: 'Taxi stand', bn: 'ট্যাক্সি স্ট্যান্ড', items: [{ id: 'sit', t: 'Sit in the back', sub: 'Say where, agree on a price' }, { id: 'drive', t: this.tr.wheel.car ? 'About the ' + this.tr.wheel.K.t.toLowerCase() : 'Take the wheel yourself', sub: this.tr.wheel.car ? 'Give it back, or keep it longer' : 'Cab, car, auto, motorbike, even a bus, by the hour' }], no: 'Only looking' }); if (!w) return; if (w === 'drive') return await this.tr.wheel.hire(v); }
      if (k0 === 'auto') L = L.filter((q) => q.km < 6.5); if (k0 === 'rick') L = L.filter((q) => q.km < 2.4); if (!L.length) return U.toast(k0 === 'rick' ? '“Too far for these legs, babu.”' : '“That is not my side of the city.”');
      const id = await U.menu({ title: 'Where to?', bn: 'কোথায় যাবেন?', items: L.map((q) => ({ id: q.id, t: q.t, sub: q.km < 10 ? q.km.toFixed(1) + ' km' : Math.round(q.km) + ' km' })), no: 'Nowhere, sorry' }), at = L.find((o) => o.id === id); if (!at) return; const q = this.stop(at), W = this.way(q, g.clock.h); q.km = W.km; q.sec = W.sec;
      const h = g.clock.h, rain = (g.env && g.env.rain) || 0, seed = Math.abs(Math.sin(Math.floor(g.clock.t / 900) * 12.9898 + (this.v ? this.v.seed || 0 : 0) * 78.2)) % 1, near = Math.hypot(g.player.p[0] - 640, g.player.p[2] + 560) < 220, A = taxiAsk(q.km, { t: g.clock.t, rain, station: near, seed }); if (k0 === 'auto' || k0 === 'rick') { const f = k0 === 'auto' ? fareFor('auto', q.km) * 4 : fareFor('rickshaw', q.km); A.ask = Math.ceil((f * 1.25) / 10) * 10; A.floor = f; A.meter = null; } let pay = 0; v.hold = Math.max(v.hold || 0, 60);
      const k = await U.menu({ title: q.t, bn: 'ভাড়া', sub: `He says ${rs(A.ask)}, to the windscreen.`, items: [{ id: 'ask', t: 'Get in', price: A.ask }, { id: 'less', t: '“And the real price?”', price: A.floor }, ...(A.meter ? [{ id: 'meter', t: '“By the meter”', price: A.meter }] : [])], no: 'Walk' }); if (!k) return;
      const lucky = seed < (k === 'less' ? 0.72 : 0.34) - (rain > 0.1 ? 0.25 : 0) - (h > 22 || h < 5 ? 0.2 : 0); pay = k === 'ask' ? A.ask : k === 'less' ? A.floor : A.meter;
      if (k !== 'ask' && !lucky) { await U.say('Taxi driver', NO[Math.floor(seed * 9) % 3]); if (!(await U.menu({ title: q.t, bn: 'ভাড়া', items: [{ id: 1, t: 'Pay what he said', price: A.ask }], no: 'Walk' }))) return; pay = A.ask; } else if (k !== 'ask') await U.say('Taxi driver', YES[Math.floor(seed * 9) % 3]);
      if (!g.sim.eco.pay(pay, 'Taxi, ' + q.t)) { await U.say('Taxi driver', '“First the money, dada. Then the poetry.”'); return; }
      const R = this.tr.ride, D = this.tr.drive, ok = v.still || D.list.includes(v) ? await R.go(v, q) : false; if (ok === false) await this.ride(q);
    } finally { this.busy = false; this.v = null; if (v && !v.mine && v.hold > 5) v.hold = 0.5; }
  }
  async ride(q) {
    const g = this.g, U = g.ui, sec = q.sec; await U.fade(1, 0.8); g.emit && g.emit('board', { kind: 'taxi' });
    const skip = g.clock.skip(sec, { why: 'ride', real: 1.8 }); if (g.jump) await g.jump([q.x, 0.2, q.z], q.yaw ?? g.player.yaw); else g.player.teleport([q.x, 0.2, q.z], q.yaw ?? g.player.yaw); await skip; await new Promise((r) => setTimeout(r, 700));
    if (g.sim.feel && g.sim.feel.need) g.sim.feel.need('energy', 2); g.emit && g.emit('alight', { kind: 'taxi' }); await U.fade(0, 1); if (U.toast) U.toast(q.t, { sub: `${q.km.toFixed(1)} km, ${Math.round(sec / 60)} minutes`, icon: 'taxi' });
  }
}
