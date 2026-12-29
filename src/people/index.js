// People of the game: the hero, everyone with a name, and the crowd. See notes/people.md for the API.
import { Bank, POSE_W, FACE_N } from './gpu.js';
import { STATE_N } from './shade.js';
import { Painter } from './draw.js';
import { Actor } from './actor.js';
import { LOOKS, lookRow } from './looks.js';
import { fk } from './rig.js';
import { Kits } from './kits.js';
import { Clips } from './clips.js';
import { Crowd, CROWD_MAX } from './crowd.js';
import { Chats } from './chats.js';
import { dress, known, CROWD, kindOf } from './crowd_looks.js';
import { PROPS, propName } from './geo/props.js';

export const NEAR_MAX = 20; // people with live poses: the hero and everybody spawned by name
const CLIP_ROWS = 4000, hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, rng = (a) => () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
const clampW = (v) => Math.max(-1.1, Math.min(1.1, (v || 0) * 0.35)); // among houses the wind only stirs a sari end, it does not lift it
const ANYONE = ['office3', 'sari1', 'lungi1', 'kurti1', 'lad2', 'kurta1', 'old2', 'sari3'];
export default class People {
  constructor(g) { this.g = g; this.time = 0; this.actors = new Set(); this.near = []; this.freeSlots = Array.from({ length: NEAR_MAX }, (_, i) => NEAR_MAX - 1 - i); this.list = []; this.lists = [{ map: new Map(), use: [] }, { map: new Map(), use: [] }]; this.frameN = 0; this.wind = [0, 0]; this.hero = this.make({ id: 'hero', look: 'arko' }); this.hero.world = true; this.crowd = new Crowd(this, NEAR_MAX); this.chats = new Chats(this); }
  async load(on) {
    this.bank = new Bank(2 * NEAR_MAX + CLIP_ROWS); this.painter = new Painter(this.bank); this.pose = new Float32Array(2 * NEAR_MAX * POSE_W * 4); this.kits = new Kits(this.bank); this.clips = new Clips(this.bank, 2 * NEAR_MAX, CLIP_ROWS); this.kits.now(this.kits.look('arko', LOOKS.arko)); on && on(0.5);
    // the plain walk and stand of the common bodies and two sizes of each crowd look, so that the first street is not empty
    for (const n in CROWD) { const L = CROWD[n], k = this.kits.look('c:' + n, L); this.kits.ask(k, 0); this.kits.ask(k, 1); for (const a of ['walk', 'idle']) this.clips.get(L.body, L.gait, a); }
    const t0 = performance.now(); while (performance.now() - t0 < 5000 && (!this.kits.idle || this.clips.todo.length)) { this.kits.pump(12); this.clips.pump(3); await new Promise((r) => setTimeout(r, 4)); } on && on(1); this.ready = true;
  }
  // a look by name: cast, crowd recipe, kind from the sim ('student_f'), or a finished recipe. Unknown names get a passer-by, always the same one
  lookOf(look, id) { if (look && typeof look === 'object') return look; if (LOOKS[look] && !CROWD[look]) return LOOKS[look]; const r = rng(hash(String(id || look))); r(); let n = known(look) ? look : null; if (!n && look) { const K = kindOf(look).looks; n = K[hash(String(look) + id) % K.length]; } return dress(n || ANYONE[hash(String(id)) % ANYONE.length], r) || LOOKS.arko; }
  make(o) { const L = this.lookOf(o.look, o.id), a = new Actor(this, { ...o, L }); a.key = L.pal || L.sari || L.school ? 'c:' + L.name : typeof o.look === 'object' ? 'x:' + (o.id || a.id) : L.name || 'arko'; this.actors.add(a); return a; }
  spawn(o) { const a = this.make(o); if (o.scale) a.scale = o.scale; if (o.seat) a.sit(o.seat === true ? { h: 0.45 } : o.seat); else a.play(o.anim || 'idle'); if (o.hold) a.hold(o.hold); if (o.face) a.face(o.face); return a; }
  drop(a) { if (a.slot >= 0) { this.freeSlots.push(a.slot); if (this.bank) this.bank.state[a.slot * STATE_N * 4 + 3] = 0; a.slot = -1; } this.actors.delete(a); }
  // what an actor carries: the mesh, and the arm that goes with it
  propOf(a, prop, o = {}) { const n = propName(prop); a.propN = n; a.holdArm = n ? (o && o.arm !== undefined ? o.arm : PROPS[n].arm) : null; if (n && o && o.col) { a.L = { ...a.L, held: [].concat(o.col) }; if (a.slot >= 0) this.look(a); } }
  look(a) { lookRow(a.L, this.bank.look, a.slot, a.slot); this.bank.sendLook(a.slot); }
  update(dt, g) { this.time += dt; const E = g.env || {}; this.wind[0] = clampW(E.windX) * (0.6 + 0.4 * Math.sin(this.time * 1.7)); this.wind[1] = clampW(E.windZ) * (0.6 + 0.4 * Math.sin(this.time * 1.3 + 1)); for (const a of this.actors) if (a !== this.hero) a.steer(dt); if (this.ready) this.chats.update(dt); }
  // draw lists by mesh. which: 0 picture, 1 shadow
  put(which, mesh, who, line, far) { const L = this.lists[which]; let q = L.map.get(mesh); if (!q) L.map.set(mesh, (q = { mesh, ids: new Uint16Array(CROWD_MAX), n: 0, off: 0, line: false, far: true })); if (!q.n) { L.use.push(q); q.line = false; q.far = true; } if (line) q.line = true; if (!far) q.far = false; q.ids[q.n++] = who; }
  flush() { const B = this.bank; let at = 0; for (const L of this.lists) for (const q of L.use) { q.off = at; for (let i = 0; i < q.n; i++) B.who[at++] = q.ids[i]; } B.whoN = at; B.sendWho(); }
  begin(cam, g) {
    if (!this.ready) return; const real = this.time - (this.tAnim ?? this.time - 1 / 60), dt = Math.max(1e-3, Math.min(0.05, real)); this.tAnim = this.time; this.frameN++; const cur = this.frameN & 1, S = this.bank.state; this.list.length = 0; this.kits.pump(2); this.clips.pump(1); let n = 0; const T0 = performance.now();
    for (const a of this.actors) {
      a.place(); const w = a.wp, far = a !== this.hero && Math.hypot(w[0] - cam.p[0], w[2] - cam.p[2]); if (!a.visible || far > 90) { a.age = 0; if (a.slot >= 0) { S[a.slot * STATE_N * 4 + 3] = 0; if (far > 90) { this.freeSlots.push(a.slot); a.slot = -1; } } continue; }
      if (a.slot < 0) { if (!this.freeSlots.length) continue; a.slot = this.freeSlots.pop(); a.age = 0; a.kitRef = this.kits.look(a.key, a.L); this.look(a); } a.hairSh = a.kitRef.sh.i;
      const o = a.slot * STATE_N * 4, r = a.rot, pw = a.pw, pr = a.prot || (a.prot = new Float32Array(4)), d = Math.hypot(w[0] - cam.p[0], w[1] - cam.p[1], w[2] - cam.p[2]), fresh = a.age === 0 || Math.hypot(w[0] - pw[0], w[2] - pw[2]) > 3; a.dist = d; let row = a.slot * 2 + cur, prev = a.row ?? row;
      if (d < 24 || fresh || (this.frameN + a.slot) % 3 === 0) { if (row === prev && !fresh) row ^= 1; a.animate(d < 24 ? dt : Math.min(0.1, dt * 3), this.wind); fk(a.rest, a.q, a.t, this.pose, row * POSE_W * 4); this.bank.sendPose(row, this.pose.subarray(row * POSE_W * 4, (row + 1) * POSE_W * 4)); } else row = prev; a.row = row;
      S[o] = w[0] - cam.p[0]; S[o + 1] = w[1] - cam.p[1]; S[o + 2] = w[2] - cam.p[2]; S[o + 3] = a.scale; S.set(r, o + 4); S[o + 8] = row; S[o + 9] = 0; S[o + 10] = 0; S[o + 11] = 0; S[o + 12] = fresh ? 0 : (w[0] - pw[0]) / dt; S[o + 13] = fresh ? 0 : (w[1] - pw[1]) / dt; S[o + 14] = fresh ? 0 : (w[2] - pw[2]) / dt; S[o + 15] = 1; S[o + 16] = fresh ? row : prev; S[o + 17] = 0; S[o + 18] = 0; S[o + 19] = 0; S.set(fresh ? r : pr, o + 20); pw[0] = w[0]; pw[1] = w[1]; pw[2] = w[2]; pr.set(r); a.age++;
      a.faceNow(dt, this.bank.face, a.slot * FACE_N * 4); const lv = a === this.hero ? (d < 6 ? 3 : 2) : d < 5 ? 3 : d < 16 ? 2 : 1, mesh = this.kits.pick(a.kitRef, lv, 1), q = { a, mesh, shadow: this.kits.pick(a.kitRef, d < 5 ? 2 : 1), who: a.slot, line: d < 30, x: S[o], y: S[o + 1] + a.h * 0.5, z: S[o + 2] }; if (d < 1.15 && a !== this.hero) { n++; continue; } // nobody stands in front of the lens
      if (mesh) this.list.push(q);
      if (a.propN) { const m = this.kits.pick(this.kits.prop(a.propN, a.body), d < 9 ? 3 : 1, 1); if (m) this.list.push({ ...q, mesh: m, shadow: m }); } n++;
    }
    for (const L of this.lists) { for (const q of L.use) q.n = 0; L.use.length = 0; if (L.map.size > 260) L.map.clear(); }
    const under = g.under && g.player && g.player.p[1] < -2.4; let hi = NEAR_MAX; if (this.crowd.enabled) { this.crowd.deep = under; if (real > 0) this.crowd.step(dt, cam); hi = this.crowd.emit(cam, dt, this.pA || (this.pA = (m, w, l, f) => this.put(0, m, w, l, f)), this.pB || (this.pB = (m, w) => this.put(1, m, w))); }
    this.flush(); this.rows = hi; this.bank.sendState(hi); this.bank.sendFace(0, hi); this.near.length = 0; for (const a of this.actors) if (a !== this.hero) this.near.push(a.wp); this.cpu = (this.cpu || 0) * 0.95 + (performance.now() - T0) * 0.05; void n;
  }
  draw(ctx) { if (!this.ready || ctx.pass === 'height') return; const L = this.list.filter((q) => ctx.sphere(q.x, q.y, q.z, 1.4)); if (ctx.pass === 'shadow') { if (ctx.cascade > 1) return; const G = this.lists[1].use; if (L.length || G.length) this.painter.shadow(ctx, L, G); return; } this.painter.g(L, this.lists[0].use); }
  forward(ctx) { if (this.ready && this.rows && ctx.depth) this.painter.feet(ctx, this.rows); }
}
