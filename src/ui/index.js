// Everything drawn over the world. Other modules talk to this class only; see notes/ui.md for the full list with examples.
import { h, play, clamp, sleep, Layers } from './dom.js';
import boot from './boot.js';
import { Settings } from './settings.js';
import { Saves } from './saves.js';
import { Hud } from './hud.js';
import { Talk } from './talk.js';
import { titleScreen, pauseScreen } from './title.js';
import { portrait as paintFace, knows } from './portrait.js';
import { Phone } from './phone.js';
import { messages, calls, ring } from './apps/msgs.js';
import { weather, calendar, music, settings as settingsApp } from './apps/daily.js';
import { wallet } from './apps/wallet.js';
import { work, rooms } from './apps/town.js';
import { camera, Photo } from './apps/camera.js';
import { map, mapKit } from './apps/map.js';
import { Guide } from './guide.js';
import { MiniMap } from './minimap.js';
import { Trail } from './trail.js';
import { openBook } from './book.js';
import { sheet } from './sheets.js';
import { menu } from './menus.js';
import { Meters, count } from './widgets.js';
import { Touch } from './touch.js';

// what the interface calls a sound -> its name in notes/audio.md
const SFX = { tick: 'ui_move', tap: 'ui_tap', ok: 'ui_ok', back: 'ui_back', open: 'ui_open', close: 'ui_close', no: 'ui_deny', next: 'ui_next', tab: 'ui_tab', slide: 'ui_slide', type: 'ui_type', toast: 'toast', card: 'card', goal: 'objective', start: 'start', pause: 'pause', resume: 'resume', save: 'save', phone_up: 'phone_open', phone_down: 'phone_close', key: 'phone_key', buzz: 'phone_buzz', msg: 'phone_msg', send: 'phone_send', ring: 'phone_ring', pay: 'phone_pay', coin: 'coin', coins: 'coins', note: 'note', notes: 'notes', receipt: 'receipt', page: 'page', pen: 'pencil', penline: 'pencil_line', book_open: 'book_open', book_close: 'book_close', paper: 'paper', envelope: 'envelope', stamp: 'stamp', tear: 'ticket', print: 'ticket_machine', gate: 'gate_ok', shutter: 'camera', done: 'success', map_open: 'map_open', map_close: 'map_close', pin: 'map_pin', scale: 'scale', drawer: 'register', typekey: 'key', brush: 'brush', mistake: 'mistake', combo: 'combo', timer: 'tick', low: 'timer_low', order: 'order_new' };

export default class UI {
  constructor(g) {
    this.g = g; g.ui = g.ui || this; this.root = document.getElementById('ui') || document.body.appendChild(h('div#ui')); this.at = {}; this.holds = [];
    for (const k of ['marks', 'hud', 'work', 'bars', 'fade', 'cards', 'talk', 'touch', 'stage', 'toasts', 'title']) this.root.append((this.at[k] = h('div.u.u-' + k)));
    this.rem = 16; this.settings = new Settings(this); this.layers = new Layers(this); this.saves = new Saves(this); this.hud = new Hud(this); this.talk = new Talk(this); this.phone = new Phone(this); this.cam = new Photo(this); this.guide = new Guide(this); this.mini = new MiniMap(this); this.trail = new Trail(this); this.meters = new Meters(this); this.touch = new Touch(this); this.parts = [this.hud, this.talk, this.phone, this.cam, this.guide, this.mini, this.touch];
    for (const a of [map, messages, calls, work, rooms, wallet, weather, calendar, camera, music, settingsApp]) this.phone.app(a);
    addEventListener('resize', () => this.resize()); this.resize(); this.wire(); this.settings.on(() => this.tune()); this.tune();
  }
  // before the hub makes anything: fonts, so that the first Bengali letters are already the right ones
  async load() { try { await Promise.race([Promise.all(["400 20px 'Tiro Bangla'", "italic 400 20px 'Tiro Bangla'", "500 20px 'Anek Bangla'"].flatMap((f) => ['দশ', 'Do', '₹'].map((t) => document.fonts.load(f, t)))), sleep(2500)]); } catch { /* system fonts do */ } }
  // One number scales everything: the smaller side of the window decides, the reader's text size multiplies it.
  resize() { const w = innerWidth, hh = innerHeight, tall = hh > w; const k = tall ? clamp(Math.min(w / 430, hh / 800), 0.8, 1.9) : clamp(Math.min(w / 1280, hh / 720), 0.8, 2.8); this.rem = 16 * k * (this.settings ? this.settings.get('size') : 1); document.documentElement.style.fontSize = this.rem.toFixed(2) + 'px'; for (const p of this.parts || []) p.resize && p.resize(w, hh); }
  sfx(name, gain = 1, rate) { try { const a = this.g.audio; if (a && a.play) a.play(SFX[name] || name, { gain: gain * this.settings.get('uiVol') * 1.4, rate }); } catch { /* silent is fine */ } }
  // passes the player's settings on to the parts that own them
  tune() { const S = this.settings, g = this.g; try { const G = g.settings; if (G) { G.sens = S.get('sens'); G.invert = S.get('invert'); G.volume = S.get('vol'); G.music = S.get('music'); G.motion = !S.still; const q = S.get('quality'); if (q !== 'auto') { G.quality = q; G.auto = false; } else G.auto = true; } if (g.input) { g.input.sens = S.get('sens'); g.input.invert = S.get('invert'); } const a = g.audio; if (a && a.volume) { a.volume('master', S.get('vol')); a.volume('music', S.get('music')); a.volume('ambience', S.get('world')); a.volume('effects', S.get('world')); a.volume('voices', S.get('voice')); if (a.speech) a.speech(S.get('speech')); } } catch (e) { console.warn('ui settings', e); } }
  wire() {
    const on = (e, f) => { try { this.g.on && this.g.on(e, (d) => { try { f(d || {}); } catch (err) { console.warn('ui', e, err); } }); } catch { /* hub not ready */ } };
    on('money', (d) => this.money(d.delta, d.why)); on('street', (d) => this.hud.streetName(d)); on('area', (d) => this.area(d)); on('spot', (s) => this.prompt(s && s.id ? s : null)); on('ready', () => { this.tune(); boot.done(); }); on('msg', (d) => this.message(d)); on('load', () => { this.hud.reset && this.hud.reset(); });
    on('story:bark', (d) => { if (d.p && d.text) this.bubble(d.p, d.text, { bn: d.bn, who: d.who }); });
    const I = this.g.input; if (I) I.onUnlock = () => { if (this.free && !this.layers.modal) this.pause(); };
    for (const k of ['pointerdown', 'keydown']) addEventListener(k, (e) => this.relook(e));
    addEventListener('pointerdown', () => !this.layers.modal && this.hud.hurry && this.hud.hurry());
  }
  // Browsers sometimes refuse to take the mouse back after a screen closes, and the input part then stops asking.
  // So the next key or click in the open asks again; inside a frame that never allows it, only clicks go on trying.
  freeKey(e) { return /^(KeyE|Enter|Space)$/.test(e.code) && !e.repeat && !!this.hud.hurry && this.hud.hurry(); }
  relook(e) { const g = this.g, I = g.input; if (!I || !I.lock || I.locked || !this.free || this.layers.modal || (g.o && g.o.test) || this.touch.on || e.code === 'Escape' || e.repeat) return; if (e.type === 'keydown' && (this.asked = (this.asked || 0) + 1) > 6) return; if (e.type !== 'keydown') this.asked = 0; I.noLock = false; I.lock(); }
  message(d) { const T = ((this.g.s || {}).phone || {}).threads || {}, t = T[d.from]; if (this.phone.isOpen) { this.phone.ping(d); return; } this.toast(d.text, { icon: 'msg', title: (t && t.name) || d.from, bn: t && t.bn, ms: 4600 }); }
  area(d) { this.seen = this.seen || new Set(); if (!d.name || this.seen.has(d.name)) return; this.seen.add(d.name); this.card(d.name, { bn: d.bn, sub: d.sub }); }
  hudOn() { const m = this.g.mode; return (m === 'walk' || m === 'ride' || m === 'work' || !m) && !this.hidden && !this.at.title.firstChild; }
  get free() { const m = this.g.mode; return m === 'walk' || m === 'ride'; }
  layerChange() { this.root.classList.toggle('busy', !!this.layers.modal); }
  // Changes the mode while a screen is open and puts back whatever was there. Films and sleep are never interrupted.
  hold(mode) {
    const g = this.g, m = g.mode; if (/^(cut|title|sleep|boot)$/.test(m) || m === mode || !g.setMode) return () => {}; const H = { mode, was: m }; this.holds.push(H); g.setMode(mode); let on = true;
    return () => { if (!on) return; on = false; const i = this.holds.indexOf(H), up = this.holds[i + 1]; this.holds.splice(i, 1); if (up) up.was = H.was; else if (g.mode === mode) g.setMode(H.was); };
  }
  update(dt) { for (const p of this.parts) if (p.update && !(p.bad > 60)) try { p.update(dt); } catch (e) { p.bad = (p.bad || 0) + 1; if (p.bad < 4) console.error('ui ' + p.constructor.name, e); } this.layers.pad(this.g.input, dt); if (this.free && !this.layers.modal) this.shortcuts(); }
  shortcuts() { const I = this.g.input; if (!I || !I.pressed) return; if (I.pressed('phone')) this.phone.open(); else if (I.pressed('map')) this.phone.open('map', { wide: true }); else if (I.pressed('book')) this.book(); else if (I.pressed('camera')) this.photo(); else if (I.pressed('help')) this.help(); else if (I.pressed('pause')) this.pause(); }

  // ---------------------------------------------------------------- film
  loading(p, label) { boot.progress(p, label); } progress(p, label) { boot.progress(p, label); } ready() { return boot.done(); } fail(kind, detail) { boot.fail(kind, detail); }
  lost() { boot.fail('lost'); } error(m) { boot.fail(/WebGL|graphics|float/i.test(m) ? 'webgl' : /memory|allocation/i.test(m) ? 'memory' : 'load', m); }
  // The title screen. Resolves with { action:'new'|'continue', slot } after the game has been asked to begin.
  async title(o = {}) {
    const g = this.g; if (g.setMode && g.mode !== 'title') g.setMode('title'); const saves = o.saves !== undefined ? o.saves : await this.saves.list();
    // somebody who has never been here gets no menu: the story begins as soon as the city is there, and the loading picture opens on to it
    if (!o.only && !o.menu && !saves.length && boot.el) { const r = { action: 'new', slot: 0 }; await this.launch(r); for (let k = 0; k < 60 && g.mode !== 'cut'; k++) await sleep(50); await sleep(350); await boot.done(); return r; }
    await boot.done(); const r = await titleScreen(this, { saves }); if (o.only) return r; await this.launch(r); return r; }
  // Whoever owns the beginning can take it: g.start(pick), or an event listener for 'begin'. Otherwise the player simply stands in the city.
  async launch(r) { const g = this.g; try { this.sfx('start'); if (r.action === 'continue' && !g.start) await this.saves.load(r.slot); if (g.start) await g.start(r); else { g.emit('begin', r); await sleep(60); if (g.mode === 'title') { const s = g.s || {}; if (g.jump && s.p && (s.p[0] || s.p[2])) await g.jump(s.p, s.yaw || 0); g.setMode('walk'); } } } catch (e) { console.error('begin', e); if (g.mode === 'title') g.setMode('walk'); } }
  pause() { if (this.layers.modal) return; return pauseScreen(this); }
  help() { return pauseScreen(this, 'help'); }
  card(title, o) { return this.hud.card(title, o); }
  bars(on) { this.at.bars.classList.toggle('on', !!on); }
  async fade(v, sec = 0.6, color) { const f = this.at.fade, a = +getComputedStyle(f).opacity || 0; if (color) f.style.background = color; else if (v > 0 && a < 0.01) f.style.background = ''; f.style.visibility = 'visible'; f.getAnimations && f.getAnimations().forEach((q) => q.cancel()); if (sec <= 0) { f.style.opacity = v; if (!v) f.style.visibility = ''; return; } const t = (this.fadeT = {}); f.style.opacity = v; await play(f, [{ opacity: a }, { opacity: v }], { ms: sec * 1000, ease: 'soft', fill: 'none' }); if (t === this.fadeT && v < 0.01) f.style.visibility = ''; }

  // ---------------------------------------------------------------- talk
  say(who, text, o) { return this.talk.say(who, text, o); }
  choose(prompt, opts) { return this.talk.choose(prompt, opts); }
  // a painted face for boxes, calls and messages; the PEOPLE part may supply better ones as g.people.portrait(id, expr, { w, h })
  portrait(id, expr = 'calm', o = {}) {
    if (!id) return null; const P = this.g.people; if (P && P.portrait && P.portrait !== this.portrait) try { const c = P.portrait(id, expr, { w: 260, h: 312 }); if (c && c.nodeName === 'CANVAS') return o.set ? { rest: c } : c; } catch { /* ours will do */ }
    if (!knows(id) && !o.any) return null; const f = (x) => paintFace(id, expr, { w: o.w || 220, h: o.h || 264, ...x }); return o.set ? { rest: f(), say: f({ mouth: 'say' }), blink: /laugh|closed/.test(expr) ? null : f({ blink: 1 }) } : f();
  }

  // ---------------------------------------------------------------- paper
  // the notebook; before he has it there is nothing to open
  async book(o) { const B = this.g.story && this.g.story.book; if (!B || !B.have) { this.toast('Nothing to write in yet', { icon: 'pencil' }); return; } if (this.layers.modal && this.layers.top.el?.matches?.('.bk')) return; return openBook(this, o); }
  sheet(p) { return sheet(this, p); }
  menu(m) { return menu(this, m); }
  meter(o) { this.meters.set(o); }
  count(o) { return count(this, o); }

  // ---------------------------------------------------------------- phone
  // draws a way into the picture: await ui.way([x, z], 'Coffee House') plans it from where he stands and shows the first turn; ui.way(null) stops
  // the way along the streets by whatever he sits on now: on foot, by bicycle, at the wheel
  async road(p, name, o = {}) { if (!this.mapKit || !this.mapKit.ways) await mapKit(this); else await mapKit(this); const g = this.g, P = g.player.p, to = p.length > 2 ? [p[0], p[2]] : p, L = this.mapKit.ways.roadLeg([P[0], P[2]], to, g.clock.t, this.guide.kind); if (!L) return null; const w = { legs: [{ from: '', to: name || '', ...L }], fare: 0, dep: L.dep, arr: L.arr, mins: Math.max(1, Math.round((L.arr - L.dep) / 60)), fareRun: !!o.fare }; this.guide.set(w, { kind: 'goal', n: name || 'there', bn: '', x: to[0], z: to[1] }); return w; }
  async way(p, name, o = {}) { if (!p) return this.guide.clear(); if (this.g.player && this.g.player.bike) return this.road(p, name); if (!this.mapKit) this.mapKit = await mapKit(this); const g = this.g, P = g.player.p, to = p.length > 2 ? [p[0], p[2]] : p, L = await this.mapKit.ways.plans([P[0], P[2]], to, g.clock.t, o); const w = o.walk ? L.find((q) => q.legs.every((l) => l.kind === 'walk')) || L[0] : L[0]; if (w) this.guide.set(w, { kind: 'goal', n: name || 'there', bn: '', x: to[0], z: to[1] }); return w || null; }
  ring(id) { return ring(this, id); }          // -> 'answer' | 'later'
  photo() { this.cam.open(); }
  late() { this.cam.late(); }                  // right after the frame is drawn, while its pixels can still be read

  // ---------------------------------------------------------------- hud
  toast(text, o) { return this.hud.toast(text, o); }
  money(delta, why) { if (!delta) return; const k = delta + '|' + why, n = performance.now(); if (k === this.lastM && n - this.lastMt < 500) return; this.lastM = k; this.lastMt = n; this.hud.money(delta, why); this.sfx(Math.abs(delta) >= 50 ? 'note' : 'coin', 0.7); }
  objective(o) { this.hud.objective(o); }
  prompt(spot) { this.hud.prompt(spot); }
  bubble(who, text, o) { return this.settings.get('bubbles') || (o && o.must) ? this.hud.bubble(who, text, o) : { done: Promise.resolve(), close() {}, hide() {} }; }
  use(spot) { if (!spot) return; const S = this.g.spots; try { if (S && S.run) S.run(spot); else spot.fn && spot.fn(this.g, spot); } catch (e) { console.error(e); } }
}
export { sleep };
