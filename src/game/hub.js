// The hub: owns the world, loads every module, runs the frame, and is the one object ("g") all parts share.
import { Pace } from './pace.js';
import { Meadow } from '../world/meadow.js';
import { Renderer } from '../render/renderer.js';
import { Materials } from '../render/materials.js';
import { signTexture } from '../render/signs.js';
import { Boards } from '../render/boards.js';
import { Environment } from './environment.js';
import { City } from '../world/city.js';
import { Trees } from '../world/trees.js';
import { Landmarks } from '../world/landmarks/manager.js';
import { PLACES, placeRot } from '../world/landmarks/index.js';
import { CollisionWorld } from '../world/collide.js';
import { matTextures, meshPrograms, Batch } from '../world/meshes.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { Camera } from './camera.js';
import { Spots } from './spots.js';
import { Rides } from '../world/rides.js';
import { loadPacked, bring } from '../core/packed.js';
import { pendingPrograms, caps, mem, gl } from '../core/gl.js';
import { rng, clamp, smooth, damp } from '../core/math.js';

// Module folders in the order they are created. A missing or broken one is skipped; the game runs without it.
const MODS = Object.fromEntries(['ui', 'sim', 'people', 'street', 'bazaar', 'traffic', 'transit', 'rail', 'places', 'jobs', 'festival', 'story', 'audio'].map((n) => [n, `../${n}/index.js`]));
const yieldFrame = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
export const newState = () => ({ v: 1, t: 6 * 3600 + 38 * 60, cash: 10000, bank: 0, phoneNo: '', hunger: 62, energy: 74, mood: 70, clean: 66, p: [0, 0, 0], yaw: 0, in: null, home: null, stay: null, job: null, jobs: {}, applied: {}, docs: { photos: 0, photocopies: 0, cv: 0 }, rel: {}, flags: {}, inv: {}, wear: 'shirt1', book: { found: [], notes: [] }, phone: { unread: 0, threads: {}, photos: [] }, ledger: [], stats: { km: 0, rides: 0, shifts: 0, meals: 0 } });

export class Hub {
  constructor(o) { this.o = o; this.view = o.view; this.root = o.root; this.mode = 'boot'; this.ev = new Map(); this.mods = []; this.s = newState(); this.data = {}; this.time = 0; this.fps = 60; this.pace = new Pace(); this.paused = false; this.waits = []; this.prof = {}; this.input = new Input(this.view); this.spots = new Spots(this); this.rides = new Rides(this); this.fade = 0; this.settings = { quality: 'high', auto: true, sens: 1, invert: false, volume: 0.8, music: 0.6, motion: true, ...(o.settings || {}) }; }

  // ---- events, timing, randomness
  on(n, f) { let L = this.ev.get(n); if (!L) this.ev.set(n, (L = new Set())); L.add(f); return () => L.delete(f); }
  once(n, f) { const off = this.on(n, (d) => { off(); f(d); }); return off; }
  emit(n, d) { const L = this.ev.get(n); if (L) for (const f of [...L]) try { f(d); } catch (e) { console.error('event', n, e); } }
  rng(seed) { return rng(typeof seed === 'string' ? [...seed].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7) : seed); }
  wait(sec) { return new Promise((ok) => this.waits.push({ t: sec, ok })); } // game-loop seconds: pauses with the game
  setMode(m) { if (m === this.mode) return; const was = this.mode; this.mode = m; const play = m === 'walk' || m === 'ride' || m === 'photo'; this.input.on(play || m === 'work'); if (play && !this.o.test) this.input.lock(); else if (!play) this.input.unlock(); this.emit('mode', { m, was }); }
  back() { this.setMode(this.player && this.player.frame ? 'ride' : 'walk'); }

  // ---- start-up
  progress(f, t) { if (f < (this.pf || 0)) f = this.pf; this.pf = f; const ui = this.ui; if (ui && ui.progress) ui.progress(f, t); else this.o.progress && this.o.progress(f, t); }
  async module(name) { if (this.o.mods && !this.o.mods.includes(name)) return null; try { const M = await import(MODS[name]); const m = new M.default(this); this[name] = m; this.mods.push({ name, m, err: 0, muted: false }); return m; } catch (e) { if (!/Failed to fetch dynamically|error loading dynamically|Importing a module script failed/i.test(String(e))) console.error('module', name, e); else console.info('module', name, 'not available'); return null; } }
  async boot() {
    const P = (f, t) => this.progress(f, t); P(0.01, ''); await this.module('ui'); if (this.ui && this.ui.load) await this.ui.load(() => {}); P(0.02, 'দাঁড়ান একটু'); await yieldFrame();
    const S = this.settings, last = S.auto && !this.o.test && this.pic(), R = (this.R = new Renderer(this.view, last ? last[0] : S.quality)); if (last) R.setScale(last[1] * R.top); this.env = new Environment(); this.trees = new Trees(); this.city = new City(this.trees); this.world = new CollisionWorld(this.city); meshPrograms(); this.boards = new Boards(); this.lm = new Landmarks(this.city); const mats = (this.mats = new Materials(512, R.q.detail >= 1 ? 256 : 192)); this.cam = new Camera(this); this.player = new Player(this);
    let got = 0; const map = loadPacked('city', 32, (f) => { got = f; P(0.02 + 0.2 * f, 'Unfolding the map'); }), json = Promise.all(['transit', 'streets', 'plots', 'stations', 'infill', 'shrines'].map((n) => bring('data/' + n + '.json').then((r) => (r.ok ? r.json() : null)).catch(() => null))); const names = Object.keys(MODS).filter((n) => n !== 'ui'); const modP = Promise.all(names.map((n) => import(MODS[n]).catch(() => null)));
    R.sky.bake && R.sky.bake(); for (const f of mats.bake()) { P(0.1 + 0.18 * f, 'Mixing the paints'); await yieldFrame(); } matTextures.m0 = mats.m0; matTextures.m1 = mats.m1; this.city.mats = mats; await Promise.race([document.fonts ? document.fonts.load('800 60px "Baloo Da 2"', 'চা Tea') : 0, new Promise((r) => setTimeout(r, 1800))]).catch(() => {});
    this.city.signs = signTexture(); this.city.fine = R.q.detail >= 0.8; this.trees.bake(mats.m0);
    this.city.onLandmark = (m) => { this.lm.got(m); const p = PLACES[m.k]; if (m.bvh) this.world.addMark(p, m, placeRot(p)); R.hgt.stale = true; }; this.city.meadow = new Meadow(); this.city.onTile = (t) => { if (t.turf) this.city.meadow.forget(t.x, t.z); this.emit('tile', t); }; this.city.onDrop = (t) => this.emit('tiledrop', t);
    const buf = await map; [this.data.transit, this.data.streets, this.data.plots, this.data.stations, this.infill, this.data.shrines] = await json; P(0.3, 'Laying out the streets'); await new Promise((r) => this.city.start(buf, r, this.infill, this.data.shrines)); this.infill = null; this.world.setLines(this.city.info.lines);
    try { const { Roads } = await import('../world/roads.js'); this.roads = new Roads(this.city.info, this.data); } catch (e) { console.info('roads', String(e).slice(0, 200)); }
    await modP; for (const n of names) { await this.module(n); } this.clock = (this.sim && this.sim.clock) || this.clock || stubClock(this); let i = 0; for (const q of this.mods) { if (q.name !== 'ui' && q.m.load) try { await q.m.load((f) => P(0.36 + (0.24 * (i + clamp(f, 0, 1))) / this.mods.length, WORDS[q.name] || '')); } catch (e) { console.error('load', q.name, e); q.err += 2; } i++; P(0.36 + (0.24 * i) / this.mods.length, WORDS[q.name] || ''); await yieldFrame(); }
    // first view: stream what the opening shot needs, then warm every shader
    this.scene = { begin: (c) => this.begin(c), draw: (c) => this.draw(c), forward: (c) => this.call('forward', c, this), lamps: (r, c) => this.call('lamps', r, c, this), distort: null }; const fresh = !this.o.test && !this.o.start && this.ui && this.ui.saves && this.s.p && !(await this.ui.saves.list().catch(() => [0])).length; const st = this.o.start || (fresh ? { p: [this.s.p[0] - 6, this.s.p[1] + 4.2, this.s.p[2] + 15], yaw: 2.6 } : (this.ui && this.ui.titleSpot) || TITLE); this.cam.p = st.p.slice(); this.cam.basis([Math.sin(st.yaw) * Math.cos(st.pitch || 0), Math.sin(st.pitch || 0), Math.cos(st.yaw) * Math.cos(st.pitch || 0)]); this.player.p[0] = st.p[0]; this.player.p[2] = st.p[2]; this.player.vis = this.player.p.slice(); this.cam.focus = this.player.p.slice();
    let first = 0; for (let k = 0; k < 2500; k++) { const left = this.city.update(this.cam.p, [0, 0, 0], this.time, true) + this.lm.pump(); first = Math.max(first, left); P(0.6 + 0.26 * (1 - left / Math.max(1, first)), 'Raising ' + this.city.info.buildings.toLocaleString('en-IN') + ' houses'); if ((left < 6 && this.city.readyAround(this.cam.p, 500)) || (this.o.test && this.city.readyAround(this.cam.p, 260) && k > 20)) break; await new Promise((r) => setTimeout(r, 14)); }
    const L = [...pendingPrograms()], n0 = L.length; let done = 0; while (L.length) { const i = L.findIndex((p) => p.compiled); if (i < 0) { await new Promise((r) => setTimeout(r, 10)); continue; } const p = L.splice(i, 1)[0]; try { p.finish(); } catch (e) { console.error(String(e).slice(0, 1500)); } done++; P(0.86 + 0.13 * (done / Math.max(1, n0)), 'Waiting for the light'); if (done % 3 === 0) await yieldFrame(); }
    this.mode = 'title'; this.last = performance.now(); this.ready = true; P(1, ''); this.emit('ready'); return this;
  }

  // ---- calling modules safely: one that keeps failing is muted, the rest carry on
  call(fn, ...a) { for (const q of this.mods) { if (q.muted || !q.m[fn]) continue; const t0 = this.profiling ? performance.now() : 0; try { q.m[fn](...a); } catch (e) { q.err++; if (q.err < 6) console.error(q.name + '.' + fn, e); if (q.err > 60) { q.muted = true; console.error('muted', q.name); } } if (this.profiling) { const k = q.name + '.' + fn; this.prof[k] = (this.prof[k] || 0) * 0.95 + (performance.now() - t0) * 0.05; } } }
  begin(cam) { const R = this.R; this.city.hidden.off = !!this.under; Batch.eye[0] = cam.p[0]; Batch.eye[1] = cam.p[2]; if (this.under > 0.5) R.under = 1; if (!this.under) this.city.select({ cam }); this.call('begin', cam, this); }
  draw(ctx) { if (!this.under) { this.city.draw(ctx); this.lm.draw(ctx); } this.call('draw', ctx, this); this.boards.draw(ctx); if (ctx.pass === 'g' && !this.under) this.city.hidden.look(ctx.cam.p); }

  // ---- one frame
  // the quality and size of picture this machine could draw last time ([name, share of the full size]); one that had room to spare is tried one step better
  pic(put) {
    try {
      const K = 'dosh-hajar:picture', R = this.R; if (put) { const v = JSON.stringify([R.qName, +(R.scale / R.top).toFixed(2)]); if (v !== this.picV) localStorage.setItem(K, (this.picV = v)); return; }
      const v = JSON.parse(localStorage.getItem(K) || 'null'), up = { low: 'medium', medium: 'high' }; if (!v || !/^(low|medium|high)$/.test(v[0]) || !(v[1] > 0)) return null; return v[1] > 0.97 ? [up[v[0]] || v[0], up[v[0]] ? 0.8 : 1] : v;
    } catch { return null; }
  }
  frame(now) { const dt = this.o.test ? Math.min(0.05, Math.max(0.001, (now - this.last) / 1000)) : this.pace.tick(now); if (!dt) return; this.last = now; this.fps += (1 / dt - this.fps) * 0.05; this.tick(dt); if (!this.o.test) this.pace.size(this.R, dt, this.settings.auto && !document.hidden && !this.hold); if (this.hold) this.pace.s.still = this.pace.t + 2.5; if (this.settings.auto && !this.o.test && this.time > (this.picT || 40)) { this.picT = this.time + 60; this.pic(true); } }
  tick(dt) {
    const inp = this.input, C = this.cam, P = this.player; inp.begin(); this.time += dt; const t0 = performance.now(); for (const w of this.waits) w.t -= dt; if (this.waits.length) { const due = this.waits.filter((w) => w.t <= 0); if (due.length) { this.waits = this.waits.filter((w) => w.t > 0); due.forEach((w) => w.ok()); } }
    if (this.hold) this.holding(dt);
    this.world.movers.length = 0; if (!this.paused) { this.call('update', dt, this); if (this.mode !== 'title' && !this.hold) { P.update(dt); this.rides.update(dt); this.spots.update(dt); this.where(dt); } if (!(this.sim && this.sim.clock) && this.clock.stub) this.clock.update(dt); }
    C.update(dt); const E = this.env, K = this.clock; E.hour = K.h; E.day = K.day; let W = null; if (this.sim && this.sim.weather) try { W = this.sim.weather(K.t); } catch { W = null; } E.update(this.paused ? 0 : dt, C.p[1], W); this.under = P.p[1] < -2.4 && C.p[1] < -1.2 && !this.world.inArea(P.p[0], P.p[2], 'hole', 12) ? 1 : 0; // near a stair the street above still shows
    this.lm.pump(); if (C.p[1] < 45 && !this.under) { this.city.meadow.update(this, this.R.q, C.p); this.city.me = P.p; } const V = P.frame ? P.frame.vel || P.vel : P.vel; this.city.update(C.p, this.mode === 'title' ? [0, 0, 0] : V, E.time, !!this.hold); if (this.R.fx) this.R.fx.fade = Math.max(this.fade, this.hold ? 1 : 0); const t1 = performance.now(); this.R.render(C, E, this.scene, dt); this.cpu = [t1 - t0, performance.now() - t1]; this.call('late', dt, this); inp.end();
  }
  // street and area names as the player moves
  where(dt) { this.tW = (this.tW || 0) - dt; if (this.tW > 0) return; this.tW = 0.5; const P = this.player, p = P.p; const v = Math.hypot(P.vel[0], P.vel[2]); if (!P.frame) this.s.stats.km = (this.s.stats.km || 0) + (v * 0.5) / 1000; this.s.p = [p[0], p[1], p[2]]; this.s.yaw = P.yaw; const S = this.transit && this.transit.here, I = this.city.info; if (P.frame && P.frame.rail) return; if (S && S.zone !== 'street') { const st = S.st; if (this.streetId !== st.id) { this.streetId = st.id; this.streetName = { name: st.n, bn: st.bn }; this.emit('street', this.streetName); } return; } const r = p[1] > -1 && this.world.road(p[0], p[2], 24); if (r && r.name !== this.streetId) { this.streetId = r.name; const en = I.names[r.name], bn = I.bn && I.bn[en]; this.streetName = { name: en, bn: bn || '' }; this.emit('street', this.streetName); } }
  // moves the player anywhere: fades, waits for the streets to load, fades back
  async jump(p, yaw, o = {}) { const fast = o.fast || this.o.test; if (!fast) await this.fadeTo(1, 0.35); this.hold = { t: 0, ok: null }; const done = new Promise((ok) => (this.hold.ok = ok)); this.player.teleport(p, yaw); this.cam.p = [this.player.p[0], this.player.p[1] + 1.5, this.player.p[2]]; await done; this.player.teleport(p, yaw); if (!fast) this.fadeTo(0, 0.6); }
  holding(dt) { const H = this.hold, p = this.player.p; H.t += dt; if ((H.t > 0.15 && this.city.readyAround(p, 220) && this.city.tiles.get(this.tileId(p))?.lod === (this.city.fine ? 3 : 0)) || H.t > 9) { this.hold = null; H.ok && H.ok(); } }
  tileId(p) { return Math.floor((p[2] + 16384) / 512) * 64 + Math.floor((p[0] + 16384) / 512); }
  async fadeTo(v, sec = 0.5) { const a = this.fade; let t = 0; while (t < sec) { await this.wait(0.001); t += 1 / Math.max(20, this.fps); this.fade = a + (v - a) * smooth(0, sec, t); } this.fade = v; }
  stats() { const c = this.city.stats || {}; return { fps: Math.round(this.fps), cpu: this.cpu && this.cpu.map((v) => +v.toFixed(2)), gpu: this.R.gpu, city: c, lamps: this.R.lampN, buf: Math.round(mem.buf / 1e6), tex: Math.round(mem.tex / 1e6), scale: this.R.scale, res: [this.R.rw, this.R.rh], mods: this.mods.map((q) => q.name + (q.muted ? '(muted)' : q.err ? '!' + q.err : '')), prof: Object.fromEntries(Object.entries(this.prof).filter(([, v]) => v > 0.05).map(([k, v]) => [k, +v.toFixed(2)])), renderer: caps.renderer, err: gl.getError() }; }
}
const WORDS = { sim: 'Winding the clock', people: 'Waking the city', street: 'Opening the shutters', bazaar: 'Laying out the stalls', traffic: 'Starting the buses', transit: 'Sweeping the platforms', rail: 'Ringing the station bell', festival: 'Tying the bamboo', places: 'Making the beds', jobs: 'Lighting the stoves', story: 'Finding the page', audio: 'Tuning the harmonium' };
const TITLE = { p: [-1396, 24, -2226], yaw: Math.PI + 0.93, pitch: 0.06 };
// a bare clock for tests when the sim is not loaded
function stubClock(g) { const c = { stub: true, t: g.s.t, rate: 3, lapse: false, get day() { return Math.floor(c.t / 86400); }, get h() { return (c.t % 86400) / 3600; }, get dow() { return (1 + c.day) % 7; }, get str() { const m = Math.floor((c.t % 86400) / 60); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }, set(d, h) { c.t = d * 86400 + h * 3600; }, update(dt) { c.t += dt * c.rate; }, skip(s) { c.t += s; return Promise.resolve(); } }; return c; }
void damp;
