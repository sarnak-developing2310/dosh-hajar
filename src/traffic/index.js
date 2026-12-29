// Traffic: everything on wheels in the streets. drive.js moves it, trams.js runs the trams, models.js shapes it; this file draws and lights it.
//   g.traffic.near(x, z, r) -> the nearest moving vehicle or null     g.traffic.drive.list / .parked     g.traffic.trams.T (tram times)
import { Bicycle } from '../game/bicycle.js';
import { Batch } from '../world/meshes.js';
import * as V from './models.js';
import { Drive, KIND, lin } from './drive.js';
import { Trams } from './trams.js';

const MODEL = { amb: ['sedan', 'marks'], ntaxi: ['hatch', 'band'], btaxi: ['hatch', 'band'], car: ['hatch'], suv: ['suv'], auto: ['auto'], bike: ['bike', 'one'], scoot: ['scooter', 'one'], bus: ['bus'], mini: ['mini'], state: ['state'], lorry: ['truck'], cycle: ['cycle'], van: ['van'], cart: ['cart'], rick: ['rick'] };
const RED = lin(0xff2a16), AMBER = lin(0xff9a14), GREEN = lin(0x24e08a), OFF = [0.012, 0.012, 0.014], smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const BN = '০১২৩৪৫৬৭৮৯', num = (s) => s.replace(/AC-?/, 'এসি-').replace(/S-?/, 'এস-').replace(/A$/, 'এ').replace(/B$/, 'বি').replace(/\d/g, (d) => BN[d]);

import { Cab } from './cab.js';
import { Ride, Wheel } from './ride.js';
import { cabin, steering, busCabin, standPost, opened, clearAuto } from './cabin.js';
import { qEuler, qMul, qAxis, qRot } from '../core/math.js';
export default class Traffic {
  constructor(g) { this.g = g; this.ready = false; }
  async load(on) {
    const g = this.g; if (!g.roads || !g.data || !g.data.transit) return; const B = (m, n, o) => new Batch(m.build(), n, { move: 1, ...o }), step = (v) => { if (on) on(v); return new Promise((r) => setTimeout(r)); };
    this.b = { sedan: B(V.sedan(), 70), marks: B(V.taxiMarks(), 70), hatch: B(V.hatch(), 90), band: B(V.cabBand(), 50), suv: B(V.suv(), 40), auto: B(V.auto(), 40), bike: B(V.bike(), 90), scooter: B(V.scooter(), 40), one: B(V.rider(), 60), two: B(V.rider(1), 50) }; await step(0.4);
    Object.assign(this.b, { bus: B(V.bus(), 24), mini: B(V.mini(), 16), state: B(V.stateBus(), 16), truck: B(V.truck(), 40), cycle: B(V.cycle(), 40), van: B(V.van(), 50), cart: B(V.handcart(), 12), rick: B(V.rickshaw(), 24), post: B(V.post(), 60), lens: B(V.lens(), 420, { noShadow: 1 }), cabR: B(cabin(1), 1, { noShadow: 1 }), cabD: B(cabin(0), 1, { noShadow: 1 }), helm: B(steering(), 1, { noShadow: 1 }), busIn: B(busCabin(), 1, { noShadow: 1 }), stateIn: B(busCabin(10.6, 1.27), 1, { noShadow: 1 }), miniIn: B(busCabin(7.2, 1.12), 1, { noShadow: 1 }), stand: B(standPost(), 60), sedanIn: B(opened(V.sedan(), -1.7, 0.8, 0.8, 1.12, 0.9), 1), hatchIn: B(opened(V.hatch(), -1.8, 0.62, 0.8, 1.12, 0.9), 1), busX: B(opened(V.bus(), -4.8, 4.75, 1.2, 1.62, 1.3, 2.2, 3.2), 1), stateX: B(opened(V.stateBus(), -5.2, 5.1, 1.2, 1.62, 1.35, 2.2, 3.2), 1), autoX: B(clearAuto(V.auto()), 1), miniX: B(opened(V.mini(), -3.5, 3.45, 1.2, 1.62, 1.2, 2.2, 3.2), 1) }); await step(0.7);
    g.bike = new Bicycle(g); g.bike.load(); this.trams = new Trams(g); this.drive = new Drive(g); this.drive.setTracks(this.trams.paths()); this.drive.onGone = (v) => this.unboard(v); this.pool = Array.from({ length: 24 }, () => ({ x: 0, z: 0, hx: 1, hz: 1, yaw: 0, y0: 0, y1: 2 })); this.heard = Array.from({ length: 7 }, () => ({ id: 0, kind: 'car', p: [0, 0, 0], v: 0 })); this.say = []; this.q = [0, 0, 0, 1]; this.tm = 0; this.ready = true; this.ride = new Ride(g, this); this.wheel = new Wheel(g, this); if (g.spots) this.cab = new Cab(g, this); this.signs(); await step(1);
  }
  save() { return { wheel: this.wheel ? this.wheel.keep() : null }; } restore(d) { if (this.wheel) this.wheel.back(d && d.wheel); }
  update(dt, g) { if (this.ready && this.g.bike) this.g.bike.update(dt); if (this.wheel && this.wheel.again && g.mode === 'walk' && !g.hold && !g.player.frame) { this.wheel.again = false; this.wheel.get(); }
    if (!this.ready) return; const t = g.clock.t, P = g.player && g.mode !== 'title' ? (g.player.frame ? g.player.frame.p : g.player.p) : g.cam.p, h = (t / 3600) % 24; this.tm += dt; this.night = Math.max(1 - smooth(5.3, 6.1, h), smooth(17.4, 18.3, h), 0.6 * smooth(0.5, 0.95, g.env.cloud || 0) * smooth(0.3, 0.8, g.env.rain || 0));
    this.trams.day = 1 - Math.max(1 - smooth(5, 6.5, h), smooth(17, 18.6, h)); this.trams.update(dt, t); this.drive.trams = this.trams.boxes; this.drive.rider = this.ride.v; this.drive.car = this.wheel.car; this.drive.update(dt, t, P, g.cam); this.ride.update(dt); this.wheel.update(dt); if (this.cab) this.cab.update(dt); this.push(P, dt); this.fill(t);
  }
  // boxes that hold people back, and what the ears get
  push(P, dt) {
    const M = this.g.world.movers, D = this.drive; let n = 0; const add = (v) => { if (n >= this.pool.length) return; const ex = v.x - P[0], ez = v.z - P[2]; if (ex * ex + ez * ez > 240) return; const m = this.pool[n++]; m.x = v.x; m.z = v.z; m.hx = v.wid / 2; m.hz = v.len / 2; m.yaw = v.yaw; m.y0 = v.y; m.y1 = v.y + (v.K && v.K.big ? 3 : 1.6); M.push(m); }; for (const v of D.list) if (v !== this.ride.v) add(v); for (const v of D.parked) add(v);
    this.ear = (this.ear || 0) - dt; const A = this.g.audio; if (this.ear > 0 || !A || !A.vehicles) return; this.ear = 0.1; const S = this.say; S.length = 0; const put = (id, kind, p, v, d) => { let i = S.length; if (i >= 7) { if (S[6].d <= d) return; i = 6; } const o = (S[i] = S[i] || {}); if (!o.p) o.p = [0, 0, 0]; o.id = id; o.kind = kind; o.p[0] = p[0]; o.p[1] = p[1] + 0.8; o.p[2] = p[2]; o.v = v; o.d = d; S.sort((a, b) => a.d - b.d); };
    const bk = this.g.bike; if (bk && bk.on && Math.abs(bk.v) > 0.4) put(-8, 'cycle', [P[0], P[1] + 0.3, P[2]], Math.abs(bk.v), 0.5); if (this.wheel.on) { const c = this.wheel.car; put(-7, this.wheel.K.snd, [c.x, c.y, c.z], c.v + 1.2, 0.5); } for (const v of D.list) if (v.K.snd) { const d = Math.hypot(v.x - P[0], v.z - P[2]); if (d < 70) put(v.id, v.K.snd, [v.x, v.y, v.z], v.v, d); } for (const q of this.trams.live.values()) if (q.d < 90 && !q.hide) put(q.T.id, 'tram', q.cars[0].p, q.spd, q.d * 0.5); A.vehicles(S);
  }
  near(x, z, r = 30) { let b = null, bd = r; if (this.drive) for (const v of this.drive.list) { const d = Math.hypot(v.x - x, v.z - z); if (d < bd) { bd = d; b = v; } } return b; }

  // ---- instances for this frame
  fill(t) {
    const B = this.b, D = this.drive, C = this.g.cam, cx = C.p[0], cz = C.p[2], q = this.q, blink = (this.tm * 2.8) % 1 < 0.55, inn = this.within(); for (const k in B) B[k].clear();
    const hid = this.g.city.hidden, put = (v) => {
      const d = Math.hypot(v.x - cx, v.z - cz); v.dc = d; if (d > 330 || (d > 40 && hid.cell(C.p, v.x, v.y, v.z, 3.4))) return; const h = v.yaw / 2, p = (v.pitch || 0) / 2, s = Math.sin(h), c = Math.cos(h), sp = Math.sin(p), cp = Math.cos(p); q[0] = c * sp; q[1] = s * cp; q[2] = -s * sp; q[3] = c * cp; if (v.roll) { const e = qEuler(v.yaw, v.pitch || 0, v.roll); for (let i = 0; i < 4; i++) q[i] = e[i]; } const [r, g, b] = v.col, vx = v.still ? 0 : v.vx, vz = v.still ? 0 : v.vz, sc = v.still && v.kind === 'cycle' ? 1 : 0.985 + v.seed * 0.03;
      const M = MODEL[v.kind], In = v === inn && (B[M[0] + 'In'] && !v.K.big ? B[M[0] + 'In'] : B[M[0] + 'X']); (In || B[M[0]]).add(v.x, v.y, v.z, sc, q, vx, 0, vz, v.seed, r, g, b, 0); if (M[1] === 'one') { if (!v.still) { const w = v.col2; B[v.two ? 'two' : 'one'].add(v.x, v.y, v.z, sc, q, vx, 0, vz, v.seed, w[0], w[1], w[2], 0); } } else if (M[1] && d < 160) B[M[1]].add(v.x, v.y, v.z, sc, q, vx, 0, vz, v.seed, 1, 1, 1, 0);
      if (v.still || d > 130 || !v.K.snd) return; const S = Math.sin(v.yaw), K = Math.cos(v.yaw), hw = v.wid / 2, lens = (x, y, z, w, hh, c2) => B.lens.add(v.x + x * K + z * S, v.y + y, v.z - x * S + z * K, w, q, vx, 0, vz, 0, c2[0], c2[1], c2[2], 0), big = v.K.big, y = big ? 1.02 : v.kind === 'auto' ? 0.62 : 0.76, zr = -v.len / 2 - 0.03;
      if (v.brake) for (const e of v.wid < 1 ? [0] : [-1, 1]) lens(e * hw * 0.72, y, zr, big ? 0.17 : 0.12, 0, RED); if (v.ind && blink && v.wid > 1) { const e = v.ind < 0 ? 1 : -1; lens(e * hw * 0.93, y - 0.02, zr, 0.11, 0, AMBER); lens(e * hw * 0.88, y - 0.06, v.len / 2 + (big ? 0.02 : -0.06), 0.11, 0, AMBER); }
    };
    for (const v of D.list) { put(v); if (v.K.big && v.kind !== 'lorry') this.board(v); } for (const v of D.parked) put(v); if (this.wheel.car) put(this.wheel.car); this.inside(B); for (const s of this.signL) { if (Math.hypot(s.x - cx, s.z - cz) > 190) continue; q[0] = q[2] = 0; q[1] = Math.sin(s.yaw / 2); q[3] = Math.cos(s.yaw / 2); B.stand.add(s.x, s.y, s.z, 1, q, 0, 0, 0, 0, 1, 1, 1, 0); }
    const R = this.g.roads; for (const p of D.posts) { const d = Math.hypot(p.x - cx, p.z - cz); p.d = d; if (d > 200) continue; const h = p.yaw / 2; q[0] = q[2] = 0; q[1] = Math.sin(h); q[3] = Math.cos(h); B.post.add(p.x, p.y, p.z, 1, q, 0, 0, 0, 0, 1, 1, 1, 0); const c = (p.c = R.light(p.sig, p.g, t)), S = Math.sin(p.yaw), K = Math.cos(p.yaw); for (let k = 0; k < 3; k++) { const on = k === (c === 'g' ? 0 : c === 'a' ? 1 : 2), w = on ? (k === 0 ? GREEN : k === 1 ? AMBER : RED) : OFF; B.lens.add(p.x - S * 0.14, p.y + 2.72 + k * 0.3, p.z - K * 0.14, 0.2, q, 0, 0, 0, 0, w[0], w[1], w[2], 0); } }
  }
  // the interior of the vehicle he sits in, only when he looks out of it
  within() { const g = this.g, C = g.cam, R = this.ride, W = this.wheel; if (C.free || C.sc) return null; return R.v && g.player.frame === R.f && C.rideFirst && !C.outside ? R.v : W.on && C.first ? W.car : null; }
  inside(B) {
    const g = this.g, C = g.cam, R = this.ride, W = this.wheel; if (C.free || C.sc) return; const K = [0.62, 0.5, 0.3];
    if (R.v && g.player.frame === R.f && C.rideFirst && !C.outside) { const v = R.v, f = R.f, b = { amb: 'cabR', ntaxi: 'cabR', btaxi: 'cabR', bus: 'busIn', state: 'stateIn', mini: 'miniIn' }[v.kind]; if (b) B[b].add(f.p[0], f.p[1], f.p[2], 1, f.q, v.vx, 0, v.vz, 0.5, K[0], K[1], K[2], 0); }
    if (W.on && W.K.closed && C.first && W.q) { const c = W.car, h = qRot(W.q, [-0.36, 0.95, 0.3]); B.cabD.add(c.x, c.y, c.z, 1, W.q, c.vx, 0, c.vz, 0.5, K[0], K[1], K[2], 0); B.helm.add(c.x + h[0], c.y + h[1], c.z + h[2], 1, qMul(qMul(W.q, qAxis([1, 0, 0], -1.0)), qAxis([0, 1, 0], W.st * 3.4)), c.vx, 0, c.vz, 0.5, c.col2[0], c.col2[1], c.col2[2], 0); }
  }
  // an enamel sign at every taxi and auto stand of the map, readable from both sides, and drivers who wait beside it
  signs() {
    const g = this.g, T = g.data.transit, L = (T.stands || []).filter((q) => q.k !== 'prepaid'), R = g.roads; this.signL = []; const P = g.posts || (g.posts = []);
    L.forEach((q, i) => {
      const taxi = q.k === 'taxi', n = R.near(q.x, q.z, { max: 40, main: true }) || {}; let yaw = q.yaw ?? Math.atan2(n.dx || 0, n.dz || 1), x = q.x, z = q.z; if (n.d < n.w / 2 + 0.8) { const s = (q.x - n.x) * n.dz - (q.z - n.z) * n.dx < 0 ? -1 : 1, o = s * (n.w / 2 + 0.9); x = n.x + n.dz * o; z = n.z - n.dx * o; } const y = Math.max(0, n.y || 0) > 2 ? 0 : 0.12; this.signL.push({ x, y, z, yaw });
      const art = { key: 'stand_' + q.k, bg: taxi ? '#f4c21c' : '#1d7a4c', fg: taxi ? '#17181c' : '#fdf6dc', border: taxi ? '#17181c' : '#fdf6dc', style: 'enamel', lines: taxi ? [{ t: 'ট্যাক্সি স্ট্যান্ড', s: 0.4, y: 0.34, w: 800 }, { t: 'TAXI STAND', s: 0.25, y: 0.74, w: 800 }] : [{ t: 'অটো স্ট্যান্ড', s: 0.4, y: 0.34, w: 800 }, { t: 'AUTO STAND', s: 0.25, y: 0.74, w: 800 }] }; if (g.boards) for (const e of [1, -1]) g.boards.add({ p: [x + Math.sin(yaw) * 0.045 * e, y + 2.355, z + Math.cos(yaw) * 0.045 * e], yaw: yaw + (e < 0 ? Math.PI : 0), w: 0.98, h: 0.64, range: 110, art });
      const s = Math.sin(yaw), c = Math.cos(yaw), at = (u, v) => [x + u * c + v * s, y, z - u * s + v * c]; P.push({ id: `stand${i}a`, p: at(0.15, -1.1), yaw: yaw + 0.3, role: 'sitter', anim: 'squat', look: 'labourer', trade: 'driver' }, { id: `stand${i}b`, p: at(0.3, -2.3), yaw: yaw + Math.PI - 0.4, role: 'seller', anim: taxi ? 'stand+read' : 'talk1', look: 'labourer', trade: 'driver' });
    });
  }
  // painted boards of a bus: number and end above the windscreen, the route along the golden band
  board(v) {
    const g = this.g; if (!g.boards) return; if (v.dc > 95) return this.unboard(v); const L = KIND[v.kind].len / 2, W = v.wid / 2; if (!v.bd) { if (v.dc > 75) return; const A = this.art(v); v.bd = [[0, v.kind === 'mini' ? 2.44 : 2.62, L + 0.05, v.kind === 'mini' ? 1.6 : 1.9, 0.32, 0, A[0]], [W + 0.03, 1.23, v.kind === 'mini' ? -1 : 0.6, v.kind === 'mini' ? 3.6 : 4.6, 0.35, Math.PI / 2, A[1]], [-W - 0.03, 1.23, 0, v.kind === 'mini' ? 4.6 : 6.4, 0.35, -Math.PI / 2, A[1]], [0, 1.22, -L - 0.05, 1.7, 0.36, Math.PI, A[2]]].map(([x, y, z, w, h, yaw, art]) => ({ x, y, z, yaw, p: [0, -50, 0], h: g.boards.add({ p: [0, -50, 0], yaw: 0, w, h, glow: 0.1, night: true, range: 90, art }) })); }
    const S = Math.sin(v.yaw), K = Math.cos(v.yaw); for (const b of v.bd) { b.p[0] = v.x + b.x * K + b.z * S; b.p[1] = v.y + b.y - b.z * (v.pitch || 0); b.p[2] = v.z - b.x * S + b.z * K; g.boards.move(b.h, b.p, v.yaw + b.yaw); }
  }
  unboard(v) { if (v.bd) for (const b of v.bd) this.g.boards.drop(b.h); v.bd = null; }
  art(v) {
    const r = v.route, state = v.kind === 'state', mini = v.kind === 'mini', no = r && !mini ? num(r.no) : 'মিনি', st = r ? r.st : null, a = st ? st[0].bn : 'শিয়ালদহ', z = st ? st[st.length - 1].bn : 'হাওড়া স্টেশন', mid = st ? st.filter((s, i) => i % Math.ceil(st.length / 5) === 2).slice(0, 3).map((s) => s.bn) : ['বউবাজার', 'ডালহৌসি'], key = `bus-${v.kind}-${r ? r.no : 0}`, band = state ? '#f4f3ec' : mini ? '#f6bb03' : '#f0ae45', ink = mini ? '#085b23' : state ? '#17508a' : '#b3202a', flower = (x, X, Y, R) => { for (let k = 0; k < 6; k++) { x.fillStyle = '#d42a2f'; x.beginPath(); x.arc(X + Math.cos(k * 1.047) * R, Y + Math.sin(k * 1.047) * R, R * 0.62, 0, 7); x.fill(); } x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(X, Y, R * 0.6, 0, 7); x.fill(); };
    return [{ key: key + 'f', bg: state ? '#10161f' : '#fbf3d2', lines: [{ t: no, s: 0.8, a: 'left', x: 0.04, c: state ? '#ffb52e' : '#b3202a', w: 800 }, { t: z, s: 0.62, x: 0.64, max: 0.66, c: state ? '#ffb52e' : '#1b2340' }] },
      { key: key + 's', bg: band, lines: [{ t: (mini ? [a, z] : [no, a, mid[1] || mid[0], z]).join(' • '), s: 0.74, max: 0.84, c: ink, w: 800 }], draw: (x, W, H) => { if (!state) { flower(x, H * 0.55, H / 2, H * 0.2); flower(x, W - H * 0.55, H / 2, H * 0.2); } } },
      { key: key + 'b', bg: band, lines: [{ t: state ? no : 'হর্ন প্লিজ', s: 0.62, max: 0.62, c: ink, w: 800 }], draw: (x, W, H) => { if (!state) { flower(x, H * 0.5, H / 2, H * 0.2); flower(x, W - H * 0.5, H / 2, H * 0.2); } } }];
  }
  begin(cam) { if (this.ready) this.trams.begin(cam); }
  draw(ctx) { if (!this.ready || this.g.under) return; this.g.bike.draw(ctx); if (this.g.ui && this.g.ui.trail) this.g.ui.trail.draw(ctx); for (const k in this.b) this.b[k].draw(ctx); const T = this.trams.b; for (const k in T) T[k].draw(ctx); }
  // head lamps with a beam on the road for the nearest, a soft red behind, and the glow of the signals
  lamps(r) {
    if (!this.ready || this.g.under) return; const n = this.night; this.trams.lamps(r, n); if (n < 0.05) return; let heads = 0, tails = 0; const mine = this.wheel.on ? [this.wheel.car, ...this.drive.list] : this.drive.list; for (const v of mine) { if (!v.K.snd || !(v.dc < 80)) continue; const S = Math.sin(v.yaw), K = Math.cos(v.yaw), f = v.len / 2 + 0.25, big = v.K.big ? 1.4 : v.wid < 1 ? 0.6 : 1; if (heads < 22) { heads++; r.addLamp(v.x + S * f, v.y + 0.85, v.z + K * f, 19, 26 * n * big, 22 * n * big, 15 * n * big, S * 0.98, -0.2, K * 0.98, 0.8); } if (v.dc < 45 && tails < 14) { tails++; r.addLamp(v.x - S * (f + 0.15), v.y + 0.8, v.z - K * (f + 0.15), 4, (v.brake ? 3.4 : 1.2) * n, 0.12 * n, 0.06 * n); } }
    for (const p of this.drive.posts) if (p.d < 60) { const c = p.c === 'g' ? GREEN : p.c === 'a' ? AMBER : RED, k = 2.2 * n; r.addLamp(p.x - Math.sin(p.yaw) * 0.6, p.y + 2.9, p.z - Math.cos(p.yaw) * 0.6, 7, c[0] * k, c[1] * k, c[2] * k); }
  }
}
