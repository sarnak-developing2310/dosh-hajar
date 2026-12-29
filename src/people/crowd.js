// The people in the street around the player: who they are, where they go, what they do. Poses are baked (clips.js), so one person costs a few numbers a frame.
// Everybody lives in a numbered slot; slot + base is the row in the data textures. Staff of stalls (g.street.posts) use the same slots.
import { TYPE } from '../sim/street_types.js';
import { STATE_N } from './shade.js';
import { FACE_N, faceRow } from './faces.js';
import { lookRow } from './looks.js';
import { PROPS, propName } from './geo/props.js';
import { dress, kindOf, known, CROWD, landWeight } from './crowd_looks.js';
import { cleanAnim } from './clips.js';
import { Lanes } from './lanes.js';
import { Hubs } from './hubs.js';
import { wrapPi, clamp } from '../core/math.js';

export const CROWD_MAX = 270; const RANGE = 70, WALKERS = 150, STAND = 60, NEAR = 28; // walkers, people who wait or talk somewhere; the rest are the staff and customers of stalls
// people on a metre of pavement: main road, lane, path, garden path. c is how full the place is now, 0..1
const DENSE = (k, c, cl) => (k <= 3 ? 0.012 + 0.25 * Math.pow(c, 1.15) : k === 4 ? 0.005 + 0.09 * Math.pow(c, 1.4) + 0.05 * cl : k === 5 ? 0.004 + 0.12 * c : 0.008 + 0.55 * c);
const ROLE = { seller: ['lungi1', 'office3', 'labour', 'house1', 'sari4', 'kurta1'], customer: ['office3', 'office1', 'lad2', 'lungi1', 'sari1', 'kurti1', 'old2'], sitter: ['old1', 'house1', 'old2', 'lungi1', 'lad3', 'kurta2'] };
const FO = { blink: 0, gx: 0, gy: 0, hair: 0, mouth: 0, skew: 0 }, OUT = { l: null, dir: 1, D: 0 }, hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

class Person { constructor(slot) { this.slot = slot; this.on = false; this.members = []; this.face = new Float32Array(FACE_N * 4); } }
export class Crowd {
  constructor(P, base) {
    this.P = P; this.g = P.g; this.base = base; this.lanes = new Lanes(P.g); this.all = Array.from({ length: CROWD_MAX }, (_, i) => new Person(i)); this.live = []; this.near = []; this.rnd = rng(20260914); this.t = 0; this.tick = 0; this.want = 0; this.place = 'street'; this.fresh = true; this.last = [1e9, 0]; this.tList = 0; this.tPlan = 0; this.types = []; this.umb = 0; this.rain = 0; this.rush = 1; this.staff = new Map(); this.enabled = true; this.force = null; this.stops = null; this.lookN = 0; this.hubs = new Hubs(this); this.list = []; this.zw = [0, 0, 0]; this.zn = [0, 0, 0]; this.since = 0; this.q = 1;
  }
  get count() { return this.live.length; }
  // ---- making and removing people
  add(look, r, x, y, z, yaw) {
    const p = this.all.find((q) => !q.on); if (!p) return null; const L = typeof look === 'string' ? dress(look, r) : look; if (!L) return null; p.on = true; p.uid = this.uid = (this.uid || 0) + 1; p.kind = ''; p.an = null; p.hush = 0; p.L = L; p.look = L.name; p.kit = this.P.kits.look(CROWD[L.name] ? 'c:' + L.name : L.name, L); p.body = L.body || 'man'; p.gait = L.gait || 'man'; p.scale = L.scale || 1; p.x = x; p.y = y; p.z = z; p.yaw = yaw; p.px = x; p.py = y; p.pz = z; p.age = 0; p.v = 0; p.v0 = 1.3; p.j = r() * 1.6 - 0.8; p.av = 0; p.ph = r(); p.base = 'idle'; p.arm = ''; p.clip = null; p.old = null; p.mix = 1; p.state = 'stand'; p.t = 5; p.lead = null; p.members.length = 0; p.prop = null; p.propName = ''; p.load = false; p.uR = r(); p.post = null; p.slow = 1; p.far = false; p.talk = false; p.blink = 1 + r() * 4; p.expr = r() < 0.25 ? 'smile' : r() < 0.12 ? 'tired' : 'calm'; p.shown = 0; p.wait = 0; p.tuck = false; p.lane = null; p.sp = null; p.bus = null; p.cross = false; p.nowArm = ''; p.next = ''; p.tx = null; p.yw = null; p.umbOn = false; p.tmp = false; p.hair = -1; p.r = null;
    const k = this.base + p.slot, B = this.P.bank; lookRow(L, B.look, k, k); B.sendLook(k); this.setFace(p); this.live.push(p); return p;
  }
  setFace(p) { FO.hair = p.kit.sh.i; p.hair = FO.hair; faceRow(p.L.style || 'man', p.talk ? 'smile' : p.expr, FO, p.face, 0); this.P.bank.face.set(p.face, (this.base + p.slot) * FACE_N * 4); }
  remove(p) { if (!p.on) return; p.on = false; const i = this.live.indexOf(p); this.live[i] = this.live[this.live.length - 1]; this.live.pop(); if (p.post) this.staff.delete(p.post); if (p.lead) { const m = p.lead.members, k = m.indexOf(p); if (k >= 0) m.splice(k, 1); p.lead = null; } for (const m of p.members.slice()) this.remove(m); p.members.length = 0; const o = (this.base + p.slot) * STATE_N * 4; this.P.bank.state[o + 3] = 0; }
  clear() { while (this.live.length) this.remove(this.live[0]); this.fresh = true; this.settled = false; this.walkers = 0; }
  hold(p, name) { p.propName = name; p.prop = name ? this.P.kits.prop(name, p.body) : null; p.load = !!name && PROPS[name].on === 'head'; p.arm = name && !p.load ? PROPS[name].arm || '' : ''; }
  anim(p, base, arm = p.arm) {
    if (p.load && base !== 'idle') base = 'load_walk'; else if (p.load) arm = 'load'; if (base === p.base && arm === p.nowArm && p.clip) return; p.base = base; p.nowArm = arm; p.next = arm ? base + '+' + arm : base;
  }
  // ---- a group of walkers (or people standing about) on a strip
  // o: type, n how many, at { x, y, z } instead of the strip, t how long they stay standing there
  group(l, i, fresh, o = NOTHING) {
    const r = this.rnd, type = o.type || this.type(l), K = kindOf(type.id), dir = r() < (l.bias ?? 0.5) ? 1 : -1, n = o.n || Math.min(4, type.group ? 1 + Math.floor(r() * type.group * (r() < 0.6 ? 1 : 0.4)) : r() < 0.10 ? 2 : 1), stand = type.job ? 0.03 : n > 1 ? 0.14 : 0.07, still = !!o.t || (!o.at && r() < stand); const w = l.w[i], j = r() * 1.7 - 0.85; let lead = null;
    for (let m = 0; m < n; m++) {
      const look = K.looks[(m && type.id !== 'student' ? m : Math.floor(r() * K.looks.length)) % K.looks.length], x = o.at ? o.at.x : l.x[i] + l.nx[i] * j * w, z = o.at ? o.at.z : l.z[i] + l.nz[i] * j * w, i2 = clamp(i + dir, 0, l.n - 1), a = i2 === i ? i - dir : i, b = i2 === i ? i : i2, yaw = Math.atan2(l.x[b] - l.x[a], l.z[b] - l.z[a]); let L = dress(look, r); for (let k = 0; k < 3 && lead && L.a && lead.L.a && L.a[0] === lead.L.a[0] && !L.school; k++) L = dress(look, r); /* friends do not wear the same cloth */ const p = this.add(L, r, x, o.at ? o.at.y : l.y[i], z, yaw); if (!p) return lead;
      p.kind = type.id; p.lane = l; p.dir = dir; p.i = clamp(i + dir, 0, l.n - 1); p.j = j; p.v0 = (type.pace || 1.3) * (0.9 + 0.2 * r()) * (p.body === 'child' ? 0.95 : 1); let q = r(); const X = this.air(); for (const [h, s, f] of K.hold) { if ((q -= f ? s * f(X.h, X) : s) < 0) { if (h !== 'phone' || !m) this.hold(p, h); break; } } p.t = 8 + r() * 60;
      if (m) { p.lead = lead; lead.members.push(p); p.side = m === 1 ? 0.62 : m === 2 ? -0.62 : 0.1; p.back = m === 3 ? 0.85 : 0.1 + r() * 0.2; p.v0 = lead.v0; const q = this.slotOf(p); p.x = q[0]; p.z = q[2]; if (this.lanes.blocked(p.x, p.y, p.z, 0.3)) { p.x = lead.x - Math.sin(yaw) * 0.8; p.z = lead.z - Math.cos(yaw) * 0.8; } } else lead = p;
      p.state = 'walk'; p.d = 0; this.umbrella(p); this.anim(p, 'walk'); p.v = p.v0;
    }
    if (still && lead) { this.halt(lead, o.t || 20 + r() * 80); if (o.at && n > 1) for (const q of [lead, ...lead.members]) if (q.tx != null) { q.x = q.tx; q.z = q.tz; q.tx = null; q.yaw = q.yw; } } return lead;
  }
  slotOf(p) { const L = p.lead, s = Math.sin(L.yaw), c = Math.cos(L.yaw); if (p.tuck) { const b = 0.75 + 0.55 * L.members.indexOf(p); SL[0] = L.x - s * b; SL[2] = L.z - c * b; } else { SL[0] = L.x + c * p.side - s * p.back; SL[2] = L.z - s * p.side - c * p.back; } SL[1] = L.y; return SL; }
  // side lanes keep their own people even beside a market
  // the hour and the weather, for what is worth carrying
  air() { const c = this.g.clock, X = this.X || (this.X = { h: 12, day: 0, sun: 1, rain: 0 }); X.h = c.h ?? ((c.t / 3600) % 24); X.day = c.day ?? Math.floor(c.t / 86400); X.rain = this.rain; X.sun = 1 - Math.min(1, this.rain * 4); return X; }
  // offices, stalls, wards and schools on the map around this very strip change who walks on it
  type(l) { const T = l && l.cls === 4 && this.small && this.rnd() < 0.6 ? this.small : this.types, A = l && this.hubs.land(l); let sum = 1; if (A) { sum = 0; for (const q of T) sum += q.w * landWeight(A, q.id); } let r = this.rnd() * sum; for (const q of T) if ((r -= A ? q.w * landWeight(A, q.id) : q.w) <= 0) return TYPE.get(q.id) || TYPE.get('office_man'); return TYPE.get('office_man'); }
  // stop: alone with the phone or looking about, in company talking
  halt(p, t) {
    const r = this.rnd, all = [p, ...p.members], n = all.length; p.state = 'stand'; p.t = t; const ln = p.lane, off = r() < 0.65 ? 1 : -1; p.tx = null;
    if (n > 1) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), cx = p.x + s * 0.42, cz = p.z + c * 0.42; all.forEach((q, i) => { const a = p.yaw + Math.PI + (i / n) * Math.PI * 2, R = 0.42 + 0.06 * n; const x = cx + Math.sin(a) * R, z = cz + Math.cos(a) * R; q.state = 'stand'; q.t = t; if (!this.lanes.blocked(x, q.y, z, 0.28)) { q.tx = x; q.tz = z; } else q.tx = null; q.yw = Math.atan2(cx - x, cz - z); const says = i === 0 || r() < 0.4; this.anim(q, 'idle', q.umbOn ? 'umbrella' : q.load ? '' : says ? ['talk1', 'talk2', 'talk3', 'laugh'][Math.floor(r() * 3.3)] : r() < 0.3 ? 'nod' : q.arm); }); return; } // from afar only the hands are seen; close by chats.js gives them words
    if (ln) { const i = p.i, x = ln.x[i] + ln.nx[i] * ln.w[i] * off, z = ln.z[i] + ln.nz[i] * ln.w[i] * off; if (Math.hypot(x - p.x, z - p.z) < 5) { p.tx = x; p.tz = z; } p.yw = Math.atan2(-ln.nx[i] * off, -ln.nz[i] * off) + (r() - 0.5) * 1.6; } else p.yw = p.yaw;
    if (!p.prop && !p.umbOn && r() < 0.6) { this.hold(p, 'phone'); p.tmp = true; } this.anim(p, 'idle');
  }
  go(p) { for (const q of [p, ...p.members]) { q.state = 'walk'; q.tx = null; q.sp = null; q.bus = null; if (q.talk) { q.talk = false; this.setFace(q); } if (q.tmp && this.rnd() < 0.75) { this.hold(q, ''); q.tmp = false; this.umbrella(q); } this.anim(q, 'walk'); q.t = 25 + this.rnd() * 90; } }
  umbrella(p) { const free = !p.load && !p.post && !(p.prop && !p.umbOn && /two/.test(PROPS[p.propName].on)) && p.body !== 'child', on = free && p.uR < this.umb && !/dhak|broom|balloons/.test(p.propName); if (on === !!p.umbOn) return; if (on) { p.was = p.propName; this.hold(p, 'umbrella'); } else this.hold(p, p.was || ''); p.umbOn = on; this.anim(p, p.state === 'stand' ? 'idle' : p.base === 'idle' ? 'walk' : p.base, p.arm); }
  // ---- once in a while: how many people, who, from where
  plan(cam) {
    const g = this.g, S = g.sim, t = g.clock.t, x = this.cx, z = this.cz, H = this.hubs; const R = g.env && g.env.rain; const W = S && S.weather ? S.weather(t) : null; this.rain = Math.max(typeof R === 'number' ? R : 0, (W && (W.rain0 ?? W.rain)) || 0); H.look(x, z, t, this.rain, this.q); this.place = H.where(x, z, this.list); let c = 0.6;
    try { c = S && S.crowd ? H.level(S, x, z, t) : 0.6; this.cl = S && S.crowd ? S.crowd('lane', t) : 0.2; this.types = S && S.who ? S.who(this.place, t) : [{ id: 'office_man', w: 0.3 }, { id: 'housewife', w: 0.2 }, { id: 'student', w: 0.2 }, { id: 'student_f', w: 0.3 }]; this.small = S && S.who ? S.who('lane', t) : null; this.umb = S && S.umbrellas ? S.umbrellas(t) : 0; } catch (e) { if (!this.warn) { this.warn = 1; console.warn('people: sim', e); } }
    if (this.rain > 0.06) this.umb = Math.max(this.umb, 0.62); const h = g.clock.h; this.rush = (h > 8.4 && h < 10.6) || (h > 17 && h < 19.6) ? 1.12 : 1; if (this.rain > 0.1) this.rush *= 1.14; this.level = c;
    // how many people belong here: near the player (0), in the picture (1), behind (2)
    const Z = this.zz || (this.zz = [0, 0, 0]); Z[0] = Z[1] = Z[2] = 0; let sum = 0; for (const l of this.list) sum += this.weigh(l, c, Z); this.wsum = sum; const B = WALKERS * this.q * (this.share || 1), T = Z[0] + Z[1] + Z[2], w = this.zw; if (this.force != null) { const k = this.force / Math.max(1, T); for (let i = 0; i < 3; i++) w[i] = Z[i] * k; } else if (T <= B) { w[0] = Z[0]; w[1] = Z[1]; w[2] = Z[2]; } else { w[0] = Math.min(Z[0], B * 0.5); const L = B - w[0], k = Math.min(1, L / Math.max(1, Z[1] + 0.45 * Z[2])); w[1] = Z[1] * k; w[2] = Math.min(Z[2], 0.45 * Z[2] * k); } this.want = Math.round(w[0] + w[1] + w[2]);
    for (const p of this.live) if (!p.post && !p.r) { this.umbrella(p); if (p.d < 45 && p.state !== 'board' && this.lanes.blocked(p.x, p.y, p.z, 0.24)) { const q = this.lanes.body.p; p.x = q[0]; p.z = q[2]; } } /* a stall may have been built round somebody */ this.post(); H.update(t, this.fresh, STAND * this.q * (this.share || 1)); this.zones();
  }
  // people each point of a strip should have: by kind of road, how full the place is, and what is near. Few walk on the carriageway of a big road
  weigh(l, c, Z) {
    const H = this.hubs.near, k = l.cls, st = l.len / Math.max(1, l.n - 1), base = DENSE(k, c, this.cl || 0) * st * (l.k || 1) * (l.br && k <= 2 ? 2.6 : 1) /* a footbridge has one path for everybody */, W = l.pw || (l.pw = new Float32Array(l.n)); let s = 0, m = 0, q = 0;
    for (let i = 0; i < l.n; i++) { const x = l.x[i], z = l.z[i], d = Math.hypot(x - this.cx, z - this.cz); if (d > RANGE) { W[i] = 0; continue; } let a = 1; for (const h of H) if (h.pull > 0.02) { const e = (x - h.x) ** 2 + (z - h.z) ** 2; if (e < 2600) a += h.pull * Math.exp(-e / 640); } let w = base * Math.min(3.6, a); if (l.o && l.o[i] < -0.3 && k <= 3 && !l.br) w *= k <= 1 ? 0.25 : 0.45; W[i] = w; s += w; m += w; q++; Z[d < NEAR ? 0 : this.seen(x, z, 0.1) ? 1 : 2] += w; }
    l.m = q ? m / (q * st) : 0.05; l.ww = s; l.bias = this.hubs.bias(l); return s;
  }
  full() { return this.live.length >= CROWD_MAX - 8; }
  zones() { const N = this.zn; N[0] = N[1] = N[2] = 0; this.walkers = 0; for (const p of this.live) { if (p.post || p.sp || p.r) continue; this.walkers++; N[Math.hypot(p.x - this.cx, p.z - this.cz) < NEAR ? 0 : this.seen(p.x, p.z, 0.1) ? 1 : 2]++; } }
  seen(x, z, m = 0) { const c = this.cam, dx = x - c.p[0], dz = z - c.p[2], d = Math.hypot(dx, dz); return dx * c.f[0] + dz * c.f[2] > d * (this.cosV - m) - 1; }
  spawn(fresh) {
    const r = this.rnd; let q = r() * this.wsum, l = null; for (const k of this.list) if (k.pw && (q -= k.ww) <= 0) { l = k; break; } if (!l) return; let i = 0; q = r() * l.ww; for (; i < l.n - 1; i++) if ((q -= l.pw[i]) <= 0) break; const x = l.x[i], z = l.z[i], d = Math.hypot(x - this.cx, z - this.cz); if (d > RANGE || d < 1.8) return; const zn = d < NEAR ? 0 : this.seen(x, z, 0.1) ? 1 : 2; if (this.zn[zn] >= this.zw[zn] + 0.5) return; if (!fresh && d < 58 && (this.seen(x, z, 0.12) || d < 14)) return; for (const p of this.live) if (Math.abs(p.x - x) < 0.8 && Math.abs(p.z - z) < 0.8) return; const n = this.live.length; this.group(l, i, fresh); this.zn[zn] += this.live.length - n; this.walkers += this.live.length - n;
  }
  // people who work or sit at the places the street builder lists
  post() {
    let L = this.g.street && this.g.street.posts; if (L && this.g.posts) L = L.concat(this.g.posts); if (!L) { for (const p of [...this.staff.values()]) this.remove(p); return; } this.pn = (this.pn || 0) + 1; let left = 3; const S = this.pn;
    for (const o of L) {
      if (!o || !o.p) continue; const d = Math.hypot(o.p[0] - this.cx, o.p[2] - this.cz), p = this.staff.get(o.id); if (p) { if (d < 66) p.seen = S; continue; } if ((this.deep && o.p[1] > -1) || d > 58 || (left <= 0 && !this.fresh) || this.staff.size > 52) continue; if (this.live.length >= CROWD_MAX - 2) { const w = this.live.find((q) => !q.post && !q.lead && !this.seen(q.x, q.z)); if (!w) continue; this.remove(w); }
      const r = rng(hash(o.id)), A = ROLE[o.role] || ROLE.seller; let look = o.look && typeof o.look === 'object' ? o.look : o.look && known(o.look) ? o.look : o.look && KINDS(o.look, r); if (!look) look = A[Math.floor(r() * A.length)]; const gy = this.g.world.groundY(o.p[0], o.p[2]), n = this.add(look, r, o.p[0], gy > o.p[1] && gy - o.p[1] < 0.3 ? gy : o.p[1], o.p[2], o.yaw || 0); if (!n) continue; left--; n.post = o.id; n.seen = S; n.state = 'post'; n.lane = null; const an = cleanAnim(o.anim, /sit/.test(o.role)), [b, a] = an.split('+'); const h = o.hold ? propName(o.hold) : { eat: 'thali', read: 'newspaper', phone: 'phone', pour: 'kettle' }[a || b]; if (h && !/two/.test(PROPS[h].on) || h === 'newspaper') this.hold(n, h); n.base = ''; n.role = o.role; n.trade = o.trade || o.look; n.an = [b, a || (o.role === 'sitter' && r() < 0.3 ? 'talk1' : '')]; this.anim(n, n.an[0], n.an[1]); this.staff.set(o.id, n);
    }
    for (const [id, p] of this.staff) if (p.seen !== S) { this.remove(p); this.staff.delete(id); }
  }
  // somebody for a station or a train: walks and stands as src/rail/riders.js says
  rider(place, r, x, y, z, yaw) {
    if (this.full()) { let w = null, d = 0; for (const q of this.live) if (!q.r && !q.post && !q.lead && q.d > d) { d = q.d; w = q; } if (!w) return null; this.walkers -= 1 + w.members.length; this.remove(w); }
    const S = this.g.sim, t = this.g.clock.t; if (!this.rw || this.rw.k !== place || Math.abs(t - this.rw.t) > 900) { let L = [{ id: 'office_man', w: 1 }]; try { L = S.who(place, t); } catch { /* the street's people will do */ } this.rw = { k: place, t, L }; } let q = r(), id = 'office_man'; for (const o of this.rw.L) if ((q -= o.w) <= 0) { id = o.id; break; } if (/handcart|footballer|dhaki|sweeper|traffic/.test(id)) id = 'office_man'; const K = kindOf(id), p = this.add(K.looks[Math.floor(r() * K.looks.length)], r, x, y, z, yaw); if (!p) return null; p.kind = id; p.state = 'rail'; p.v0 = 1.15 + r() * 0.45; p.d = 0; return p;
  }
  // under the ground there is no street: only who is in the station or the train
  below(dt) {
    this.wt = (this.wt || 0) + dt; if (this.wt > 2.5 && !this.wiped) { this.wiped = true; for (const p of this.live.slice()) if (p.on && !p.r && !p.post && !p.lead) this.remove(p); this.walkers = 0; } this.last[0] = this.cx; this.last[1] = this.cz; if ((this.tPlan -= dt) <= 0) { this.tPlan = 0.6; this.post(); }
    const R = this.g.rail && this.g.rail.riders; for (const p of this.live) { p.px = p.x; p.py = p.y; p.pz = p.z; p.moved = 0; if (p.r && p.r.own) p.r.move(p, dt); else if (p.r && R) R.move(p, dt); } for (const p of this.live) this.pose(p, dt);
  }
  // ---- each frame
  step(dt, cam) {
    this.cam = cam; const G = this.g, pl = G.player; this.cx = pl ? pl.p[0] : cam.p[0]; this.cz = pl ? pl.p[2] : cam.p[2]; if (G.mode === 'photo' || G.freeCam) { this.cx = cam.p[0]; this.cz = cam.p[2]; } this.cosV = Math.cos(Math.min(1.45, ((cam.fov || 50) * Math.PI) / 360 * 1.9 + 0.1)); this.t += dt; this.tick++; const far = Math.hypot(this.cx - this.last[0], this.cz - this.last[1]);
    if (far > 45) { this.clear(); this.last[0] = this.cx; this.last[1] = this.cz; this.tList = 0; this.list.length = 0; this.since = 0; this.lanes.calm = 0; } if (!G.roads || !G.world) return; if (this.deep) return this.below(dt); this.wt = 0; if (this.wiped) { this.wiped = false; this.fresh = true; this.settled = false; this.since = 0; this.tList = 0; } this.since += dt; this.lanes.calm += dt;
    if ((this.tList -= dt) <= 0 || far > 9) { this.last[0] = this.cx; this.last[1] = this.cz; this.lanes.refresh(); const all = this.lanes.around(this.cx, this.cz, RANGE, this.list, this.fresh ? 60 : 8); this.tList = all ? (this.fresh ? 0.25 : 1.2) : 0.05; if (this.fresh && ((all && !this.lanes.miss && this.lanes.calm > 0.9 && this.since > 1.4) || this.since > 6)) this.settled = true; this.tPlan = Math.min(this.tPlan, this.fresh ? 0 : 0.2); }
    if ((this.tPlan -= dt) <= 0) { this.tPlan = this.fresh ? 0.25 : 0.6; this.plan(cam); }
    // just arrived: the street is filled at once and while its houses and stalls appear; afterwards people only come from where nobody looks
    if (this.list.length && this.walkers < this.want) for (let k = this.fresh ? 500 : 8; k > 0 && this.walkers < this.want && !this.full(); k--) this.spawn(this.fresh); if (this.fresh && this.settled) { this.fresh = this.settled = false; }
    let over = this.walkers - this.want - 10; for (let i = this.live.length - 1; i >= 0; i--) { const p = this.live[i]; if (!p || p.post || p.lead || p.r) continue; p.d = Math.hypot(p.x - this.cx, p.z - this.cz); if (p.d > RANGE + 9) this.remove(p); else if (over > 0 && !p.sp && p.d > NEAR && !this.seen(p.x, p.z)) { over -= 1 + p.members.length; this.walkers -= 1 + p.members.length; this.remove(p); } }
    // things to walk round: the player and everybody with a name
    this.near.length = 0; if (pl && !pl.frame) this.near.push(pl.p); for (const a of this.P.actors) if (a !== this.P.hero && a.visible && !a.frame) this.near.push(a.wp);
    for (const p of this.live) { p.px = p.x; p.py = p.y; p.pz = p.z; if (p.state === 'post') { p.moved = 0; continue; } if (p.r) { p.moved = 0; if (p.r.own) p.r.move(p, dt); else if (G.rail) G.rail.riders.move(p, dt); continue; } if (p.state === 'stand') this.standing(p, dt); else if (p.state === 'board') this.hubs.boarding(p, dt); else this.walking(p, dt); p.moved = Math.hypot(p.x - p.px, p.z - p.pz); }
    for (const p of this.live) this.pose(p, dt);
  }
  turn(p, yaw, k, dt) { p.yaw = wrapPi(p.yaw + wrapPi(yaw - p.yaw) * (1 - Math.exp(-k * dt))); }
  standing(p, dt) {
    if (p.tx != null) { const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d > 0.06) { const v = Math.min(0.9, d * 3), s = Math.min(d, v * dt); p.x += (dx / d) * s; p.z += (dz / d) * s; this.turn(p, d > 0.5 ? Math.atan2(dx, dz) : p.yw, 6, dt); if (d > 0.5) this.anim(p, 'walk', p.nowArm); else this.anim(p, 'idle', p.nowArm); } else { p.tx = null; this.anim(p, 'idle', p.nowArm); } } else if (p.yw != null) this.turn(p, p.yw, 5, dt); if (p.lead) return; if ((p.t -= dt) < 0) this.go(p);
  }
  walking(p, dt) {
    let tx, tz, ty = p.y, v = p.v0 * this.rush; const id = (this.tick + p.slot) % (p.d > 32 ? 4 : 2) === 0;
    if (p.lead) { const o = this.slotOf(p); tx = o[0]; tz = o[2]; ty = o[1]; if (id && this.tick % 6 < 2) { const k = p.tuck; p.tuck = false; const q = this.slotOf(p); p.tuck = this.lanes.blocked(q[0], p.y, q[2], 0.32) || (k && this.rnd() < 0.8); } const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); v = p.lead.v * clamp(0.6 + d * 1.3, 0.3, 1.7); if (d > 0.02) { const s = Math.min(d, Math.max(v, d * 1.2) * dt); p.x += (dx / d) * s; p.z += (dz / d) * s; p.v = p.v + (s / dt - p.v) * Math.min(1, 5 * dt); } else p.v = 0; this.turn(p, d > 0.5 && p.lead.v > 0.3 ? Math.atan2(dx, dz) : p.lead.yaw, 6, dt); p.y += (p.lead.y - p.y) * Math.min(1, 10 * dt); this.gaitOf(p); return; }
    const l = p.lane; if (!l) return; if (id) this.avoid(p, l); const w = l.w[p.i], j = clamp(p.j * w + p.av, -w - 0.1, w + 0.1); tx = l.x[p.i] + l.nx[p.i] * j; tz = l.z[p.i] + l.nz[p.i] * j; const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); ty = l.y[p.i];
    if (d < 0.55 + p.v * 0.12) {
      p.cross = false; const n = p.i + p.dir; if (n >= 0 && n < l.n) p.i = n; else if (this.lanes.next(l, p.dir, this.rnd, OUT)) { p.cross = OUT.D > 5.5; p.lane = OUT.l; p.dir = OUT.dir; p.i = OUT.dir > 0 ? 0 : OUT.l.n - 1; } else { p.dir = -p.dir; p.i = clamp(p.i + p.dir, 0, l.n - 1); p.j = -p.j; }
    }
    if (p.cross) { v *= 1.18; if (id) p.wait = this.traffic(p) ? 0.5 : p.wait - dt * 2; if (p.wait > 0) v = 0; } v *= p.slow; p.v += (v - p.v) * Math.min(1, 4 * dt); if (v > 0.05) this.turn(p, Math.atan2(dx, dz), 5, dt); const s = Math.min(p.v * dt, d); if (d > 1e-4) { const k = clamp(Math.cos(wrapPi(Math.atan2(dx, dz) - p.yaw)), 0.2, 1); p.x += (dx / d) * s * k; p.z += (dz / d) * s * k; } const gy = p.cross && Math.abs(ty) < 0.6 ? this.g.world.groundY(p.x, p.z) : ty; if (gy > -1) p.y += (gy - p.y) * Math.min(1, 9 * dt);
    this.gaitOf(p); if ((p.t -= dt) < 0 && !p.cross) { p.t = 30 + this.rnd() * 90; if (this.rain < 0.1 && !p.load && this.rnd() < 0.5) this.halt(p, 5 + this.rnd() * 14); }
  }
  gaitOf(p) { this.anim(p, p.v < 0.18 ? 'idle' : p.v > 2.3 || (this.rain > 0.12 && !p.umbOn && p.gait !== 'old' && p.uR > 0.8 && p.v > 1.3) ? 'jog' : p.v > 1.62 ? 'brisk' : 'walk', p.arm); }
  // step aside for whoever comes, keep left when head to head; slow behind somebody
  avoid(p, l) {
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw); let push = 0, slow = 1; const see = (x, z, r) => { const dx = x - p.x, dz = z - p.z, a = dx * s + dz * c; if (a < -0.1 || a > 2.6) return; const b = dx * c - dz * s, ab = Math.abs(b); if (ab > r) return; push += (b < -0.05 ? 1 : -1) * (r - ab + 0.15) * (1.15 - a / 2.6); if (a < 0.75 && ab < r * 0.6) slow = Math.min(slow, 0.25 + a * 0.5); };
    for (const q of this.live) { if (q === p || q.lead === p || Math.abs(q.x - p.x) > 2.6 || Math.abs(q.z - p.z) > 2.6) continue; see(q.x, q.z, 0.66); } if (p.d < 40) for (const q of this.near) see(q[0], q[2], 0.95);
    // push is to the person's left (+x of their own frame); the strip normal may point the other way
    const side = c * l.nx[p.i] - s * l.nz[p.i] > 0 ? 1 : -1; p.av += (clamp(push * 1.5, -1.1, 1.1) * side - p.av) * (push ? 0.35 : 0.08); p.slow += (slow - p.slow) * 0.4;
  }
  traffic(p) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.x + s * 2.4, z = p.z + c * 2.4; for (const m of this.g.world.movers) { const ex = x - m.x, ez = z - m.z; if (Math.abs(ex) > 14 || Math.abs(ez) > 14) continue; const S = Math.sin(m.yaw), C = Math.cos(m.yaw), lx = Math.abs(ex * C - ez * S), lz = ex * S + ez * C; if (lx < m.hx + 1.1 && lz < m.hz + 5 && lz > -m.hz - 0.8) return true; } return false; }
  // which rows of the baked clips this person shows now
  pose(p, dt) {
    if (p.next) { const c = this.P.clips.get(p.body, p.gait, p.next); if (c) { if (c !== p.clip) { p.old = p.clip; p.oldPh = p.ph; if (p.clip && !(p.clip.stride && c.stride)) p.ph = c.stride ? 0.1 : (p.slot * 0.37) % 1; p.clip = c; p.mix = p.old ? 0 : 1; } p.next = ''; } else if (!p.clip) { const f = this.P.clips.get(p.body, p.gait, 'walk'); if (f) p.clip = f; } }
    const c = p.clip; if (!c) return; c.used = this.P.clips.tick; if (p.old) p.old.used = c.used; p.ph += c.stride ? p.moved / (c.stride * p.scale) : dt / c.dur; p.ph -= Math.floor(p.ph); if (p.mix < 1) { p.mix = Math.min(1, p.mix + dt / 0.28); if (p.mix >= 1) p.old = null; }
  }
  // state rows and draw lists. Returns the highest row in use
  emit(cam, dt, put, shadow) {
    const S = this.P.bank.state, K = this.P.kits, F = this.P.bank.face; let hi = this.base; const cs = this.cosV - 0.06, C = this.g.cam, lens = C && (C.sc || C.two) ? 3.4 : 1.15, hid = this.g.city.hidden;
    for (const p of this.live) {
      const c = p.clip, who = this.base + p.slot; if (!c || (this.deep && p.y > -1)) { S[who * STATE_N * 4 + 3] = 0; continue; } const o = who * STATE_N * 4, x = p.x - cam.p[0], y = p.y - cam.p[1], z = p.z - cam.p[2], f = p.ph * c.n, r0 = Math.floor(f) % c.n; S[o] = x; S[o + 1] = y; S[o + 2] = z; S[o + 3] = p.scale; S[o + 4] = 0; S[o + 5] = Math.sin(p.yaw / 2); S[o + 6] = 0; S[o + 7] = Math.cos(p.yaw / 2);
      let a = c.row + r0, b = c.row + ((r0 + 1) % c.n), m = f - Math.floor(f); if (p.old && p.mix < 1) { a = p.old.row + (Math.floor(p.oldPh * p.old.n) % p.old.n); b = c.row + (Math.round(f) % c.n); m = p.mix * p.mix * (3 - 2 * p.mix); } S[o + 8] = a; S[o + 9] = b; S[o + 10] = m; S[o + 11] = 0; const fr = p.age++ === 0 ? 0 : 1 / dt; S[o + 12] = (p.x - p.px) * fr; S[o + 13] = (p.y - p.py) * fr; S[o + 14] = (p.z - p.pz) * fr; S[o + 15] = 0; if (who > hi) hi = who;
      const d = Math.hypot(x, y, z); p.cd = d; if (d > 95 || d < lens) continue; if (p.hair !== p.kit.sh.i) this.setFace(p); const lv = d < 3.4 ? 3 : d < 12.5 ? 2 : d < 30 ? 1 : 0, mesh = K.pick(p.kit, lv); if (d < 34) { const sm = K.pick(p.kit, d < 7 ? 1 : 0); if (sm) shadow(sm, who); if (p.prop) { const q = K.pick(p.prop, 1); if (q) shadow(q, who); } }
      if (d > 14 && hid.cell(cam.p, p.x, p.y, p.z)) continue; if (d > 3 && x * cam.f[0] + z * cam.f[2] + y * cam.f[1] < d * cs - 1.4) continue; if (mesh) put(mesh, who, d < 26, d > 30); if (p.prop && !(p.umbOn && p.next)) { const q = K.pick(p.prop, d < 9 ? 2 : 1); if (q) put(q, who, d < 20, d > 30); }
      if (d < 11) { // blinking and talking are only seen from close by
        p.blink -= dt; if (p.blink < -0.17) p.blink = 1.5 + this.rnd() * 4; const at = who * FACE_N * 4, bl = p.blink < 0 ? Math.sin((-p.blink / 0.17) * Math.PI) : 0; if (p.talk) { FO.hair = p.hair; FO.mouth = clamp(0.25 + 0.5 * Math.sin(this.t * 12 + p.slot) * Math.sin(this.t * 5.3), 0, 0.8); faceRow(p.L.style || 'man', 'smile', FO, p.face, 0); FO.mouth = 0; F.set(p.face, at); } for (let i = 0; i < 3; i++) { const lo = p.face[4 + i]; F[at + i] = p.face[i] + (lo * 0.62 - 0.02 - p.face[i]) * bl; }
      }
    }
    return hi + 1;
  }
}
const NOTHING = {}, SL = [0, 0, 0], KINDS = (id, r) => { const k = TYPE.get(id) ? kindOf(id).looks : null; return k && k[Math.floor(r() * k.length)]; };
