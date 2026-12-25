// g.audio: everything that is heard. Names and use: notes/audio.md. Nothing here may throw or hold up a frame:
// buffers are made in workers (bank.js), a 45 ms timer does the scheduling, update() only counts footsteps.
import { SOUNDS, SETS, resolve } from './names.js';
import Bank from './bank.js';
import Music from './music.js';
import { Scene, ECHO, EVENTS } from './scene.js';
import { line } from './voices.js';

const HANDLE = { set() { return this; }, stop() {} }, clamp = (x, a, b) => (x < a ? a : x > b ? b : x), TICK = 0.045, MAXSHOT = 40, MAXCAR = 7;
const ENGINE = { car: 'car', taxi: 'taxi', bus: 'bus', minibus: 'bus', truck: 'truck', van: 'truck', auto: 'auto', toto: 'toto', bike: 'bike', scooter: 'bike', motorbike: 'bike', tram: 'tram', cycle: 'cycle', bicycle: 'cycle', cyclevan: 'cycle', rickshaw: 'cycle', ferry: 'launch', launch: 'launch', boat: 'launch' };
const HORN = { car: 'horn_car', taxi: 'horn_taxi', bus: 'horn_bus', truck: 'horn_truck', auto: 'horn_auto', toto: 'horn_toto', bike: 'horn_bike', cycle: 'cycle_bell', tram: 'tram_bell' };
const INSIDE = { tram: 'tram_in', bus: 'bus_in', minibus: 'bus_in', taxi: 'taxi_in', car: 'taxi_in', auto: 'auto_in', toto: 'auto_in', metro: 'metro_in', train: 'train_in', ferry: 'ferry_in', cycle: 'cycle_in', bicycle: 'cycle_in', rickshaw: 'cycle_in' };
const FLOOR = { tram: 'wood', bus: 'metal', metro: 'tile', train: 'metal', ferry: 'metal' };
const BASE = { music: 1.25, ambience: 1.6, effects: 1.5, voices: 1.45, ui: 1.5 }, level = (k, v) => curve(v) * (BASE[k] || 1); // how the groups sit against the music
const curve = (v) => Math.pow(clamp(v, 0, 1), 1.5);
const pointOf = (p) => (p ? (p.p || p) : null);

export default class Audio {
  constructor(g) {
    this.g = g; this.on = false; this.vol = { master: 1, music: 0.8, ambience: 1, effects: 1, voices: 1 }; this.shots = []; this.loops = new Set(); this.lastK = {}; this.lastT = {}; this.cars = new Map(); this.carT = 0; this.beds = {}; this.bedL = {}; this.rideL = null; this.rideK = null; this.hushK = 1; this.hushTo = 1; this.hushV = 0; this.ducked = false; this.talkEnd = 0; this.said = []; this.walked = 0; this.tS = 0; this.tN = 0; this.tR = 0; this.worst = 0; this.warned = new Set(); this.L = { p: [0, 0, 0], r: [1, 0, 0], f: [0, 0, 1] };
    this.sc = new Scene(g); try { this.bank = new Bank(); this.mus = new Music(this.bank); } catch (e) { console.warn('audio', e); }
    const go = () => this.unlock(); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, go, { capture: true, passive: true }); this.ears = () => { for (const e of ['pointerdown', 'keydown', 'touchend']) removeEventListener(e, go, { capture: true }); };
    document.addEventListener('visibilitychange', () => { const A = this.ctx; if (A && this.on) (document.hidden ? A.suspend() : A.resume()).catch(() => {}); });
    if (g && g.on) { g.on('enter', (d) => { this.sc.at = d && (d.place || d.id); }); g.on('leave', () => { this.sc.at = null; }); }
  }
  // While the city loads: the opening of the title and the common small sounds. Nobody waits for it.
  async load() { this.safe(() => { this.build(); this.mus.warm('title'); this.want('core'); const E = this.g.env; if (E) { const was = E.onThunder; E.onThunder = (k) => { was && was.call(E, k); this.thunder(k || 1); }; } }); }
  safe(f) { try { return f(); } catch (e) { const m = String(e && e.message); if (!this.warned.has(m)) { this.warned.add(m); console.warn('audio', e); } } }

  // the first click or key. The graph is already there (load), because opening the sound device can take 200 ms
  unlock() {
    this.safe(() => { this.build(); const A = this.ctx; if (!A) return; if (!this.on) { this.on = true; this.now = A.currentTime; this.timer = setInterval(() => this.tick(), TICK * 1000); } if (A.state === 'running') this.ears(); else if (!document.hidden) A.resume().catch(() => {}); });
  }
  build() {
    if (this.ctx) return; {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !this.bank) return this.ears(); const A = (this.ctx = new AC({ latencyHint: 'interactive' })), G = (v = 1) => { const n = A.createGain(); n.gain.value = v; return n; }, V = this.vol;
      // groups -> master -> a limiter that only touches peaks. The browser adds make-up gain to it; `out` takes that away again.
      this.master = G(curve(V.master)); const lim = A.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.16; this.out = G(0.95); this.master.connect(lim); lim.connect(this.out); this.out.connect(A.destination);
      const grp = (k, v) => { const a = G(level(k, v)), d = G(1); a.connect(d); d.connect(this.master); return { vol: a, duck: d, k: 1 }; }; this.grp = { music: grp('music', V.music), ambience: grp('ambience', V.ambience), effects: grp('effects', V.effects), voices: grp('voices', V.voices), ui: grp('ui', 1) };
      // whatever belongs to the outdoors goes through one filter per group, which closes when we step inside
      this.far = {}; for (const k of ['ambience', 'effects']) { const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 18000; f.Q.value = 0.3; const q = G(1); f.connect(q); q.connect(this.grp[k].vol); this.far[k] = { f, q }; }
      this.send = G(1); this.back = G(1); this.back.connect(this.grp.effects.vol); this.rooms = [0, 1].map(() => { const c = A.createConvolver(), q = G(0); c.normalize = false; c.connect(q); q.connect(this.back); return { c, q }; }); this.room = 0; this.echo = null;
      this.mus.open(A, this.grp.music.vol);
    }
  }
  volume(k, v) { if (v === undefined) return this.vol[k] ?? 1; if (!(k in this.vol) || !(v >= 0)) return this.vol[k] ?? 1; this.vol[k] = v; if (this.ctx) this.safe(() => (k === 'master' ? this.master : this.grp[k].vol).gain.setTargetAtTime(level(k, v), this.ctx.currentTime, 0.05)); return v; }
  want(id) { this.safe(() => { for (const n of Array.isArray(id) ? id : SETS[id] || [id]) { const r = resolve(n); if (r) this.fetch(r, 0, 6); } }); }
  fetch(n, k, pri, cb) { this.bank.ask('s:' + n + '#' + k, 'sfx', [n, k], pri, SOUNDS[n].g === 'sting' ? 0 : 1, cb); }
  // one of the recorded takes, never the same twice running; the first use makes one and orders the next
  take(n, pri, cb) { const N = SOUNDS[n].n, was = this.lastK[n]; let k = N > 1 ? Math.floor(Math.random() * N) : 0; if (k === was) k = (k + 1) % N; let b = this.bank.get('s:' + n + '#' + k); if (!b && N > 1) { for (let i = 0; i < N && !b; i++) if (i !== was) { b = this.bank.get('s:' + n + '#' + i); if (b) { this.fetch(n, k, 8); k = i; } } } this.lastK[n] = k; if (b) cb(b); else this.fetch(n, k, pri, cb); }
  find(name) { const n = resolve(name); if (!n || (n !== name && !this.warned.has(name))) { if (!this.warned.has(name)) { this.warned.add(name); if (!n) console.warn('audio: no sound called ' + name); } } return n; }

  // ---- where a sound is: level, side, dullness
  place(d, p, o) {
    const L = this.L, dx = p[0] - L.p[0], dy = (p[1] || 0) - L.p[1], dz = p[2] - L.p[2], r = Math.hypot(dx, dy, dz), ref = d.ref || 3, reach = d.reach || 50; let x = r > reach * 0.55 ? 1 - (r - reach * 0.55) / (reach * 0.45) : 1; x = clamp(x, 0, 1);
    o.r = r; o.g = Math.min(1.5, ref / Math.max(r, ref * 0.66)) * x * x * (3 - 2 * x); const h = Math.hypot(dx, dz) || 1, side = (dx * L.r[0] + dz * L.r[2]) / h, front = (dx * L.f[0] + dz * L.f[2]) / h; o.pan = clamp(side * Math.min(1, r / 2.5) * 0.82, -0.85, 0.85); o.lp = clamp(19000 * Math.exp(-r / 110) * (front < 0 ? 1 + 0.3 * front : 1), 700, 19000); if (o.wall) { o.g *= 0.5; o.lp = Math.min(o.lp, 1300); } return o;
  }
  blocked(p) { const w = this.g.world, L = this.L.p; if (!w || !w.ray || this.rays <= 0) return false; const d = [p[0] - L[0], (p[1] || 0) + 0.6 - L[1], p[2] - L[2]], r = Math.hypot(...d); if (r < 1.5 || r > 60) return false; this.rays--; const h = w.ray(L, [d[0] / r, d[1] / r, d[2] / r], r - 0.9); return !!(h && h.t < r - 0.9); }
  // source -> dullness -> level -> side -> group, with a share for the room
  wire(d, buf, o, p) {
    const A = this.ctx, src = A.createBufferSource(), v = A.createGain(), t = A.currentTime, G = d.g === 'sting' ? 'music' : d.g === 'ui' ? 'ui' : d.g === 'amb' ? 'ambience' : 'effects', n = { src, v, t }; src.buffer = buf; src.playbackRate.value = clamp(o.rate || 1, 0.25, 4); const bus = d.out && this.far[G] ? this.far[G].f : this.grp[G].vol, m = buf.numberOfChannels === 1 ? 0.707 : 1; n.m = p ? 1 : m; let out = v; src.connect(v);
    if (p) { const f = A.createBiquadFilter(), s = A.createStereoPanner(); f.type = 'lowpass'; f.Q.value = 0.2; src.disconnect(); src.connect(f); f.connect(v); v.connect(s); s.connect(bus); n.f = f; n.s = s; out = s; } else v.connect(bus);
    if (!d.head && G !== 'music') { const w = A.createGain(); w.gain.value = 1; out.connect(w); w.connect(this.send); n.w = w; } return n;
  }
  steer(n, q, gain, dt) { const t = this.ctx.currentTime, g = q.g * gain * n.m, k = dt ? 0.06 : 0; const set = (a, v) => (k ? a.setTargetAtTime(v, t, k) : (a.value = v)); if (Math.abs(g - (n.g0 ?? -1)) > 0.01 * (g + 0.02)) { n.g0 = g; set(n.v.gain, g); } if (n.f) { if (Math.abs(q.lp - (n.l0 || 0)) > q.lp * 0.04) { n.l0 = q.lp; set(n.f.frequency, q.lp); } if (Math.abs(q.pan - (n.p0 ?? 9)) > 0.015) { n.p0 = q.pan; set(n.s.pan, q.pan); } } }

  play(name, o = {}) {
    if (!this.on || !name) return HANDLE; return this.safe(() => {
      o = o || {}; const n = this.find(name); if (!n) return HANDLE; const d = SOUNDS[n], p = d.head ? null : pointOf(o.p), q = { g: 1, pan: 0, lp: 19000, wall: false }, t0 = this.ctx.currentTime, gain = o.gain ?? 1; this.lastT[n] = t0; if (p) { this.place(d, p, q); if (q.g * gain < 0.003) return HANDLE; if (d.g !== 'amb' || q.r < 25) { q.wall = this.blocked(p); this.place(d, p, q); } }
      const H = { set: (x) => { if (x && H.n) { if (x.gain !== undefined) H.gain = x.gain; if (x.p) H.p = pointOf(x.p); if (x.rate) H.n.src.playbackRate.value = x.rate; } return H; }, stop: (s = 0.05) => { H.dead = true; if (H.n) this.end(H.n, s); }, gain, p, d, q, dead: false };
      const late = d.g === 'ui' ? 0.6 : d.g === 'sting' ? 2.5 : d.g === 'amb' ? 9 : 1; this.take(n, d.g === 'ui' ? 0 : d.g === 'amb' ? 5 : 1, (b) => this.safe(() => { if (!b || H.dead || this.ctx.currentTime - t0 > late) return; if (this.shots.length >= MAXSHOT) { const x = this.shots.shift(); if (x.n) this.end(x.n, 0.03); } const N = (H.n = this.wire(d, b, o, H.p)); this.steer(N, q, gain, 0); const len = b.duration / (o.rate || 1), t = this.ctx.currentTime; H.until = t + len; if (d.loop) { N.v.gain.setValueAtTime(0, t); N.v.gain.linearRampToValueAtTime(N.g0, t + 0.05); N.v.gain.setValueAtTime(N.g0, t + len - 1.2); N.v.gain.linearRampToValueAtTime(0, t + len); H.p = null; } N.src.start(t); if (d.g === 'sting') this.dip = t + len * 0.75; this.shots.push(H); N.src.onended = () => { this.cut(N); const i = this.shots.indexOf(H); if (i >= 0) this.shots.splice(i, 1); }; })); return H;
    }) || HANDLE;
  }
  end(n, s) { const t = this.ctx.currentTime; n.v.gain.cancelScheduledValues(t); n.v.gain.setTargetAtTime(0, t, Math.max(0.008, s / 3.5)); try { n.src.stop(t + s * 1.2 + 0.05); } catch { /* not started */ } if (!n.src.onended) n.src.onended = () => this.cut(n); }
  cut(n) { for (const k of ['src', 'f', 'v', 's', 'w']) if (n[k]) n[k].disconnect(); }

  // A loop exists from the call on; its sound is only made while it can be heard.
  loop(name, o = {}) {
    const H = { gain: (o && o.gain) ?? 1, rate: (o && o.rate) || 1, p: pointOf(o && o.p), q: { g: 1, pan: 0, lp: 19000, wall: false }, fade: (o && o.fade) ?? 0.35, n: null, name, quiet: 0, set: (x) => { if (!x) return H; if (x.gain !== undefined) H.gain = x.gain; if (x.rate) H.rate = x.rate; if (x.p) H.p = pointOf(x.p); return H; }, stop: (s = 0.4) => { if (H.dead) return; H.dead = true; this.loops.delete(H); if (H.n) this.safe(() => this.end(H.n, s)); H.n = null; } };
    const n = this.safe(() => this.find(name)); if (!n) return HANDLE; H.d = SOUNDS[n]; if (!H.d.loop) { this.play(n, o); return HANDLE; } H.id = n; if (H.d.head) H.p = null; this.loops.add(H); if (this.on) this.safe(() => this.turn(H, 0)); return H;
  }
  turn(H, dt) {
    const d = H.d, q = H.q; if (H.p) this.place(d, H.p, q); else q.g = 1; const loud = q.g * H.gain;
    if (H.n) { if (loud < 0.003) { H.quiet += dt; if (H.quiet > 3) { this.end(H.n, 0.3); H.n = null; } } else H.quiet = 0; if (H.n && this.ctx.currentTime > H.free) { this.steer(H.n, q, H.gain, dt || TICK); if (H.rate !== H.r0) { H.r0 = H.rate; H.n.src.playbackRate.setTargetAtTime(clamp(H.rate, 0.25, 4), this.ctx.currentTime, 0.12); } } return; }
    if (loud < 0.006 || H.asked) return; H.asked = true;
    this.fetch(H.id, 0, 1.5, (b) => this.safe(() => { H.asked = false; if (!b || H.dead || H.n) return; const N = (H.n = this.wire(d, b, H, H.p)), t = this.ctx.currentTime; N.src.loop = true; N.v.gain.value = 0; if (N.f) N.f.frequency.value = q.lp; if (N.s) N.s.pan.value = q.pan; N.g0 = q.g * H.gain * N.m; N.v.gain.setValueAtTime(0, t); N.v.gain.linearRampToValueAtTime(N.g0, t + H.fade); H.free = t + H.fade; H.r0 = H.rate; H.quiet = 0; N.src.start(t, d.name.startsWith('phone') || d.name === 'dhak' ? 0 : Math.random() * b.duration); }));
  }

  music(name, o = {}) { this.safe(() => this.mus.set(name === undefined ? 'auto' : name, (o && o.fade) ?? 2.5)); }
  hush(k = 1, sec = 1) { this.hushTo = clamp(+k || 0, 0, 1); this.hushV = Math.abs(this.hushTo - this.hushK) / Math.max(0.05, sec); }
  duck(v) { this.ducked = !!v; }
  scene(o) { this.sc.say(o); }
  thunder(k) { if (!this.on || this.sc.S.deep) return; const late = 0.3 + Math.random() * 2.5; setTimeout(() => this.play(late > 1.6 ? 'thunder_far' : 'thunder', { gain: 0.6 + 0.4 * Math.min(1, k) }), late * 1000); }

  // People's voices (talk, calls, gossip in the crowd, announcements) on or off. Off unless the settings say otherwise; everything else goes on sounding.
  speech(on) { on = !!on; if (on === !!this.talks) return; this.talks = on; if (!on) this.hold(); this.safe(() => { const was = this.bank.people(on); for (const H of this.loops) if (H.n && was.has(H.id)) { this.end(H.n, 0.4); H.n = null; } }); }
  voice(who, text, o = {}) {
    if (who === null || text === undefined || text === null) { this.hold(); return 0; } if (!this.on || !this.talks || !(this.vol.voices > 0)) return 0;
    return this.safe(() => {
      this.hold(); const id = who.id || who, L = line(id, text, o && o.mood); if (!L.parts.length) return 0; const A = this.ctx, my = (this.turnNo = (this.turnNo || 0) + 1), p = pointOf(o && o.p), t0 = A.currentTime + 0.05; const v = A.createGain(), s = A.createStereoPanner(), w = A.createGain(); w.gain.value = 0.5; v.connect(s); s.connect(this.grp.voices.vol); s.connect(w); w.connect(this.send);
      if (p) { const q = this.place(SOUNDS.adda, p, {}); s.pan.value = q.pan * 0.5; v.gain.value = clamp(q.g, 0.5, 1); } this.said = [{ v, s, w }]; this.talkEnd = t0 + L.len;
      L.parts.forEach((x, i) => this.bank.ask('v:' + my + ':' + i, 'voice', [L.q, x.segs, x.seed], 0.5 + i * 0.1, 1, (b) => this.safe(() => { if (!b || my !== this.turnNo) return; const src = A.createBufferSource(); src.buffer = b; src.connect(v); src.start(Math.max(A.currentTime, t0 + x.at)); }))); return L.len;
    }) || 0;
  }
  hold() { this.turnNo = (this.turnNo || 0) + 1; this.talkEnd = 0; const old = this.said; this.said = []; if (this.ctx) for (const x of old) { x.v.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02); setTimeout(() => { x.v.disconnect(); x.s.disconnect(); x.w.disconnect(); }, 160); } }

  step(surface, o = {}) { const n = 'step_' + (surface || 'road'), k = ((o && o.gain) ?? 1), v = (o && o.speed) ?? 1.4, x = { p: o && o.p, gain: k * clamp(0.55 + v * 0.16, 0.5, 1.4), rate: 0.94 + Math.random() * 0.12 }; this.play(SOUNDS[n] ? n : 'step_road', x); if (o && o.wet > 0.15 && surface !== 'water') this.play('step_water', { p: x.p, gain: x.gain * o.wet * 0.4, rate: 1.1 }); }
  // nearest moving vehicles: one engine each, chosen again ten times a second
  vehicles(list) {
    if (!this.on || !list) return; const t = this.ctx.currentTime; this.carT = t; if (t < (this.carN || 0)) return; this.carN = t + 0.1; this.safe(() => {
      const L = this.L.p, near = this.nearC || (this.nearC = []); near.length = 0; for (const c of list) { const p = c.p; if (!p || !ENGINE[c.kind]) continue; const d = Math.hypot(p[0] - L[0], p[2] - L[2]) * (this.cars.has(c.id) ? 0.8 : 1); if (d > 110) continue; let i = near.length; while (i && near[i - 1].hear > d) i--; c.hear = d; if (i < MAXCAR) { near.splice(i, 0, c); if (near.length > MAXCAR) near.pop(); } }
      for (const [id, x] of this.cars) if (!near.some((c) => c.id === id)) { x.stop(0.5); this.cars.delete(id); }
      for (const c of near) { const kind = ENGINE[c.kind], v = Math.abs(typeof c.v === 'number' ? c.v : Math.hypot(...(c.v || [0]))); let x = this.cars.get(c.id); if (!x) this.cars.set(c.id, (x = this.loop(kind, { p: c.p, gain: 0, fade: 0.5 }))); x.set({ p: c.p, gain: kind === 'cycle' ? Math.min(1, v / 3) : 0.35 + 0.6 * Math.min(1, v / 9), rate: kind === 'tram' ? 0.75 + v * 0.03 : 0.82 + Math.min(0.5, v * 0.032) }); if (HORN[kind] && Math.random() < 0.0035 * (0.4 + 1.6 * this.sc.S.traffic) * (kind === 'cycle' ? 1.5 : 1)) this.play(HORN[kind], { p: c.p, gain: 0.8 }); }
    });
  }

  // ---- every 45 ms
  tick() { const t0 = performance.now(); this.safe(() => this.run()); const ms = performance.now() - t0; if (ms > this.worst) this.worst = ms; }
  run() {
    const A = this.ctx, now = A.currentTime, dt = Math.min(0.5, now - this.now), S = this.sc.S, g = this.g; this.now = now; if (dt <= 0) return; this.rays = 2; this.hear(S);
    if ((this.tS -= dt) <= 0) { this.tS = 0.5; this.sc.look(); this.around(S); }
    const paused = !!g.paused || (g.ui && g.ui.paused), talk = now < this.talkEnd; S.talk = talk || this.ducked; if (this.hushK !== this.hushTo) { const s = this.hushV * dt, d = this.hushTo - this.hushK; this.hushK = Math.abs(d) <= s ? this.hushTo : this.hushK + Math.sign(d) * s; }
    const h = this.hushK * (paused ? 0.35 : 1); this.level('ambience', h * (S.title ? 0.6 : 1) * (talk ? 0.55 : this.ducked ? 0.7 : 1)); this.level('effects', h * (talk ? 0.7 : 1)); this.level('music', (talk ? 0.5 : this.ducked ? 0.65 : 1) * (now < (this.dip || 0) ? 0.35 : 1));
    if (paused) { this.mus.tick(dt, S); return; }
    for (const H of this.loops) { if (H.p && !H.d.head && (H.d.g !== 'fx' || H.d.ref <= 4) && this.rays > 0 && now > (H.look || 0)) { H.look = now + 0.7 + Math.random() * 0.4; H.q.wall = this.blocked(H.p); } this.turn(H, dt); }
    for (const H of this.shots) if (H.n && H.p) { this.place(H.d, H.p, H.q); this.steer(H.n, H.q, H.gain, dt); }
    if (this.cars.size && now - this.carT > 2) { for (const x of this.cars.values()) x.stop(0.8); this.cars.clear(); }
    if ((this.tN -= dt) <= 0) { this.tN = 0.25; this.happen(S, 0.25); } this.riding(S, dt); this.mus.tick(dt, S);
  }
  level(k, v) { const G = this.grp[k]; if (Math.abs(v - G.k) < 0.01) return; G.duck.gain.setTargetAtTime(v, this.ctx.currentTime, v < G.k ? 0.12 : 0.5); G.k = v; }
  // ears: at the player's head, or at the camera when it is on its own; turned like the picture
  hear(S) { const g = this.g, C = g.cam, P = g.player, L = this.L, cam = C && C.p && (S.title || C.free || !P), p = cam ? C.p : P ? P.p : null; if (p) { L.p[0] = p[0]; L.p[1] = p[1] + (cam ? 0 : 1.6); L.p[2] = p[2]; } if (C && C.r && C.f) { L.r = C.r; L.f = C.f; } S.foot = P && !P.frame ? (P.bike ? 0.6 : 1) * (P.speed || 0) : 0; }
  around(S) {
    const t = this.ctx.currentTime, O = this.sc.beds(this.beds); for (const k in O) { const v = O[k]; let L = this.bedL[k]; if (v > 0.02) { if (!L) this.bedL[k] = L = this.loop(k, { gain: v, fade: this.settled ? 2.5 : 1 }); else L.set({ gain: L.gain + (v - L.gain) * 0.4 }); } else if (L) { L.stop(2.5); delete this.bedL[k]; } } this.settled = true;
    const shut = S.deep ? 2 : S.indoor ? 1 : S.ride ? 0.4 : 0; if (shut !== this.shut) { this.shut = shut; for (const k in this.far) { this.far[k].f.frequency.setTargetAtTime([18000, 1100, 260][shut] || 5200, t, 0.35); this.far[k].q.gain.setTargetAtTime([1, 0.45, 0.08][shut] ?? 0.7, t, 0.35); } }
    const [kind, amt] = ECHO[S.ride ? 'ride' : S.place] || ECHO.street; if (kind !== this.echo && this.echoAsk !== kind) { this.echoAsk = kind; this.bank.ask('ir:' + kind, 'ir', [kind, this.ctx.sampleRate], 1, 0, (b) => { if (!b || this.echoAsk !== kind) return; const was = this.rooms[this.room], nxt = this.rooms[(this.room ^= 1)], n = this.ctx.currentTime; this.echo = kind; nxt.c.buffer = b; this.send.connect(nxt.c); nxt.q.gain.setTargetAtTime(amt, n, 0.25); was.q.gain.setTargetAtTime(0, n, 0.25); setTimeout(() => { if (this.rooms[this.room] !== was) try { this.send.disconnect(was.c); } catch { /* was not connected */ } }, 1500); }); }
  }
  // birds, calls, bells, horns: each comes when it likes, somewhere around
  happen(S, dt) { S.far = this.cars.size ? 0.45 : 1; if (S.deep || S.ride === 'metro') return; const b = S.title ? 0.6 : 1; for (const [n, sec, f, a, z, y] of EVENTS) { if (Math.random() > (dt / sec) * 1.0) continue; const w = f(S); if (Math.random() > w * b) continue; const u = Math.random() * 6.283, r = a + (z - a) * Math.random(), L = this.L.p; this.play(n, { p: [L[0] + Math.cos(u) * r, (S.title ? 0 : L[1] - 1.6) + y, L[2] + Math.sin(u) * r], gain: 0.7 + 0.3 * Math.random(), rate: 0.96 + Math.random() * 0.08 }); } }
  auto(n, o) { if (this.ctx.currentTime - (this.lastT[n] ?? -99) > 4) this.play(n, o); }
  riding(S, dt) {
    const k = S.ride ? INSIDE[S.ride] || 'bus_in' : null; if (k !== this.rideK) { this.rideK = k; if (this.rideL) for (const l of this.rideL) l.stop(1.2); this.rideL = k ? [this.loop(k, { gain: 0.3, fade: 0.8 }), this.loop('rattle', { gain: 0 }), this.loop('air', { gain: 0 })] : null; this.roll = S.speed > 1; } if (!k) return;
    if ((this.tR -= dt) > 0) return; this.tR = 0.12; const v = S.ride === 'ferry' ? S.speed * 2 : S.speed, u = Math.min(1, v / 11), [a, b, c] = this.rideL, open = !/metro|taxi|car|ferry/.test(S.ride); a.set({ gain: 0.32 + 0.68 * Math.sqrt(u), rate: 0.8 + 0.32 * u }); b.set({ gain: /tram|bus|auto|train|toto/.test(S.ride) ? u * 0.7 : 0 }); c.set({ gain: open || S.ride === 'ferry' ? u * u * 0.9 : 0 });
    const roll = this.roll ? v > 0.35 : v > 0.9; if (roll !== this.roll) { this.roll = roll; if (S.ride === 'tram') { if (roll) { this.auto('tram_cord'); setTimeout(() => this.play('tram_cord'), 330); this.auto('tram_start', { gain: 0.8 }); } else this.auto('tram_cord'); } else if (/^(mini)?bus$/.test(S.ride)) this.auto(roll ? 'bus_go' : 'bus_stop', { gain: 0.8 }); }
    if (this.wasV !== undefined && this.wasV - S.speed > 0.16 && S.speed < 4 && S.speed > 0.8) this.auto(S.ride === 'tram' ? 'tram_brake' : /bus/.test(S.ride) ? 'bus_brake' : 'x', { gain: 0.7 }); this.wasV = S.speed;
  }
  // ---- every frame: only feet
  update(dt, g) { if (this.on) this.safe(() => this.feet(dt, g || this.g)); }
  feet(dt, g) {
    const P = g.player, b = P && P.body; if (!P || g.mode === 'title' || g.mode === 'sleep') return; const up = b && !b.on && !P.frame; if (up !== !!this.up) { this.up = up; if (up && b.vy > 2) this.play('jump', { gain: 0.6 }); else if (!up) { this.play('land', { gain: 0.6 }); this.walked = 0; } } if (up || P.seat) return; const v = P.speed || 0; if (v < 0.35) { this.walked = Math.min(this.walked + dt * 0.2, 0.45); return; }
    if (P.bike) return; this.walked += v * dt; const st = Math.abs(P.climb || 0) > 0.35, len = st ? 0.42 : clamp(0.38 + 0.235 * v, 0.45, 1.65); if (this.walked < len) return; this.walked = 0; const S = this.sc.S, wet = S.indoor || S.under || P.frame ? 0 : g.env ? g.env.wet || 0 : 0; this.foot = !this.foot; this.step(this.ground(P, g, S, st), { speed: v, wet, gain: this.foot ? 1 : 0.9 });
  }
  ground(P, g, S, st) { if (P.frame) return FLOOR[P.frame.kind] || 'wood'; if (P.wade > 0.08 || P.surface === 'water') return 'water'; if (st) return 'stairs'; if (S.indoor) return S.place === 'workshop' ? 'dirt' : 'tile'; if (P.surface === 'deck') return S.river > 0.7 ? 'metal' : 'path'; if (P.surface === 'mark') return 'tile'; if (P.surface === 'roof') return 'path'; const w = g.world, r = w && w.road ? w.road(P.p[0], P.p[2], 30) : null, half = r && w.L ? (w.L.lh[r.line * 7 + 3] || 6) / 2 : 3; if (S.place === 'park' && (!r || r.d > half + 5)) return S.wet > 0.6 ? 'mud' : 'grass'; return !r || r.d > half ? 'path' : 'road'; }
  stats() { return { on: this.on, state: this.ctx && this.ctx.state, mb: this.bank ? +(this.bank.bytes / 1e6).toFixed(1) : 0, buffers: this.bank ? this.bank.m.size : 0, made: this.bank ? this.bank.made : 0, waiting: this.bank ? this.bank.wait.size : 0, shots: this.shots.length, loops: [...this.loops].filter((l) => l.n).map((l) => l.id + ' ' + (l.gain * l.q.g).toFixed(2)), cue: this.mus && this.mus.deck ? this.mus.deck.name : null, lost: this.mus ? this.mus.lost : 0, echo: this.echo, place: this.sc.S.place, worst: +this.worst.toFixed(1) }; }
}
