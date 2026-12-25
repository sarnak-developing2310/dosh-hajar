// Plays the scores: struck notes one by one from small buffers, held voices as whole phrases, all through one hall.
// Deck = one performance of one cue. Music = decks that hand over to each other, and the director who picks when nobody else does.
import { CUES } from './names.js';

const db = (x) => Math.pow(10, x / 20), AHEAD = 1.1, ASK = 9;
class Deck {
  constructor(M, name, seed, fade) {
    this.M = M; this.name = name; this.seed = seed; this.fade = fade; this.id = name + ':' + seed; this.t0 = 0; this.iE = this.iS = this.aE = 0; this.strips = new Map(); this.dead = false; this.born = performance.now();
    M.bank.ask('take:' + this.id + ':' + ++M.n, 'take', [name, seed], 0, 0, (t) => { if (this.dead) return; if (!t) { this.failed = true; return; } this.take = t; this.need(0); });
  }
  key(e) { return 'n:' + e.k.join('|'); }
  // asks for everything that sounds before time t (seconds into the piece)
  need(at) {
    const T = this.take, B = this.M.bank, to = at + ASK; if (!T) return;
    while (this.aE < T.ev.length && T.ev[this.aE].t < to) { const e = T.ev[this.aE++], pri = e.t < 2.5 && !this.t0 ? 1 : 2 + Math.max(0, e.t - at) * 0.4; B.ask(this.key(e), 'note', [e.k], pri, 0); }
    T.stems.forEach((s, i) => { if (!s.ask && s.t < to) { s.ask = 1; B.ask('t:' + this.id + ':' + i, 'stem', [this.name, this.seed, i], s.t < 2.5 && !this.t0 ? 1.1 : 2 + Math.max(0, s.t - at) * 0.4, 0); } });
  }
  ready() { const T = this.take, B = this.M.bank; if (!T) return false; for (const e of T.ev) { if (e.t > 1.6) break; if (!B.get(this.key(e), 3)) return false; } for (let i = 0; i < T.stems.length; i++) if (T.stems[i].t < 1.2 && !B.get('t:' + this.id + ':' + i, 3)) return false; return true; }
  open(at) { const A = this.M.ctx, T = this.take; this.t0 = at; this.bus = A.createGain(); this.wet = A.createGain(); this.bus.gain.value = 0; this.wet.gain.value = 0; for (const n of [this.bus, this.wet]) { n.gain.setValueAtTime(0, at - 0.02); n.gain.linearRampToValueAtTime(db(T.trim), at + this.fade); } this.bus.connect(this.M.dry); this.wet.connect(this.M.send); }
  // channel strip: level, place in the stereo picture, share of hall, and the layer it belongs to
  strip(ch, layer) {
    const id = ch + '/' + layer; let s = this.strips.get(id); if (s) return s; const A = this.M.ctx, c = this.take.mix[ch] || {}, p = c.pan || 0, g = db(c.g || 0), inp = A.createGain(), rule = this.take.layers[layer]; inp.channelCount = 2; inp.channelCountMode = 'explicit'; const k = this.M.layer(rule); inp.gain.value = k;
    const sp = A.createChannelSplitter(2), mg = A.createChannelMerger(2), l = A.createGain(), r = A.createGain(), w = A.createGain(); l.gain.value = g * Math.min(1, 1 - p); r.gain.value = g * Math.min(1, 1 + p); w.gain.value = c.rev ?? 0.25; inp.connect(sp); sp.connect(l, 0); sp.connect(r, 1); l.connect(mg, 0, 0); r.connect(mg, 0, 1); mg.connect(this.bus); mg.connect(w); w.connect(this.wet);
    this.strips.set(id, (s = { inp, rule, k, rel: c.rel ?? 0.16 })); return s;
  }
  tick() {
    if (this.dead) return; const A = this.M.ctx, now = A.currentTime, T = this.take, B = this.M.bank; if (!T) return;
    if (!this.t0) { if (this.ready() || performance.now() - this.born > 4000) this.open(now + 0.07); else return; }
    const at = now - this.t0; this.need(at); if (this.stopAt && now > this.stopAt) return this.kill();
    while (this.iE < T.ev.length && T.ev[this.iE].t < at + AHEAD) {
      const e = T.ev[this.iE], b = B.get(this.key(e), 1); if (!b) { if (e.t < at + 0.03) { this.iE++; this.M.lost++; continue; } break; } this.iE++; if (e.t < at - 0.12) { this.M.lost++; continue; }
      const s = this.strip(e.ch, e.layer), t = Math.max(now, this.t0 + e.t), src = A.createBufferSource(), g = A.createGain(); src.buffer = b; g.gain.value = e.g; if (e.d < b.duration) { g.gain.setValueAtTime(e.g, t + e.d); g.gain.setTargetAtTime(0, t + e.d, s.rel / 3); src.start(t); src.stop(t + e.d + s.rel * 2.5); } else src.start(t); src.connect(g); g.connect(s.inp);
    }
    for (let i = 0; i < T.stems.length; i++) { const q = T.stems[i]; if (q.done || q.t > at + AHEAD) continue; const b = B.get('t:' + this.id + ':' + i, 2); if (!b) continue; q.done = 1; const s = this.strip(q.ch, q.layer), t = this.t0 + q.t, late = now - t, src = A.createBufferSource(); src.buffer = b; if (late > b.duration) continue; if (late > 0.01) { const g = A.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 0.4); src.connect(g); g.connect(s.inp); src.start(now, late); } else { src.connect(s.inp); src.start(t); } }
    for (const s of this.strips.values()) { const k = this.M.layer(s.rule); if (k !== s.k) { s.k = k; s.inp.gain.setTargetAtTime(k, now, k ? 0.7 : 1.3); } }
  }
  get over() { return this.failed || (this.take && this.t0 && this.M.ctx.currentTime > this.t0 + this.take.len + this.take.tail); }
  stop(sec) { if (this.dead || this.stopAt) return; if (!this.t0) return this.kill(); const now = this.M.ctx.currentTime; for (const n of [this.bus, this.wet]) { n.gain.cancelScheduledValues(now); n.gain.setValueAtTime(n.gain.value, now); n.gain.setTargetAtTime(0, now, Math.max(0.05, sec / 3.5)); } this.stopAt = now + sec * 1.3 + 0.2; }
  kill() { this.dead = true; if (this.bus) { this.bus.disconnect(); this.wet.disconnect(); } this.strips.clear(); this.M.bank.cancel((k) => k.startsWith('t:' + this.id + ':')); this.take = null; }
}

export default class Music {
  constructor(bank) { this.bank = bank; this.n = 0; this.lost = 0; this.held = 'auto'; this.fade = 2.5; this.deck = null; this.old = []; this.gap = 0; this.last = ''; this.move = 0; this.run = 0; this.talk = false; this.seed = 11; this.ctxMood = ''; this.first = 1 + Math.floor(Math.random() * 3); }
  // makes the opening of the title ready while the city is still loading, so that the first click is answered at once
  warm(name) { this.pre = this.pre || { name, seed: this.first }; const s = this.first; this.bank.ask('take:warm:' + name, 'take', [name, s], 0, 0, (T) => { if (!T) return; for (const e of T.ev) { if (e.t > 6) break; this.bank.ask('n:' + e.k.join('|'), 'note', [e.k], 1 + e.t, 0); } T.stems.forEach((q, i) => { if (q.t < 5) this.bank.ask('t:' + name + ':' + s + ':' + i, 'stem', [name, s, i], 1 + q.t, 0); }); }); }
  open(ctx, out) {
    this.ctx = ctx; this.dry = ctx.createGain(); this.dry.connect(out); this.send = ctx.createGain(); this.hall = ctx.createConvolver(); this.hall.normalize = false; this.send.connect(this.hall); this.hall.connect(this.dry);
    this.bank.ask('ir:hall', 'ir', ['hall', ctx.sampleRate], 0.5, 0, (b) => { if (b) this.hall.buffer = b; });
  }
  // 'on' = the tune, which steps back while somebody speaks; 'move' and 'run' come in with the feet or the wheels
  layer(rule) { return rule === 'on' ? (this.talk ? 0.4 : 1) : rule === 'move' ? (this.move ? 1 : 0) : rule === 'run' ? (this.run ? 1 : 0) : 1; }
  set(name, fade = 2.5) {
    if (name !== null && name !== 'auto' && !CUES[name]) { console.warn('audio: no cue called ' + name); return; }
    if (name === this.held && (name !== 'auto')) return; const was = this.held; this.held = name; this.fade = fade; this.gap = 0; if (!this.ctx) return;
    if (name === 'auto') { if (was !== 'auto') { if (this.deck && was !== null) this.drop(Math.max(fade, 4)); this.gap = 8 + Math.random() * 12; this.ctxMood = ''; } }
    else if (name === null) this.drop(fade); else if (!this.deck || this.deck.name !== name || this.deck.over) this.start(name, fade); else this.deck.fade = fade;
  }
  drop(sec) { if (this.deck) { this.deck.stop(sec); this.old.push(this.deck); this.deck = null; } }
  start(name, fade = 1.5) { this.drop(fade); const s = this.pre && this.pre.name === name ? this.pre.seed : ++this.seed; this.pre = null; this.last = name; this.deck = new Deck(this, name, s, name === 'title' ? 0.4 : Math.min(3, fade * 0.5)); }
  // what the moment asks for: [cue, how strongly a change of it interrupts]
  pick(S) {
    const h = S.hour; if (S.title) return ['title', 1]; if (S.ride) { const r = { tram: 'tram', metro: 'metro', train: 'metro', ferry: 'river' }[S.ride]; if (r) return [r, 1]; }
    if (S.work) return ['work', 1]; if (S.rain > 0.35) return ['rain', 0]; if (S.festival > 0.5) return ['puja', 0]; if (S.home) return ['home', 0]; if (S.poor && Math.random() < 0.4) return ['low', 0];
    if (S.river > 0.6) return ['river', 0]; if (h >= 19.3 || h < 4.5) return ['night', 0]; if (h >= 16.4) return ['evening', 0]; if (h < 9.5 && (S.day === 0 || this.last !== 'morning')) return ['morning', 0]; return ['walk', 0];
  }
  tick(dt, S) {
    if (!this.ctx) return; const v = S.ride ? S.speed : S.foot; this.move = this.move ? v > 0.5 : v > 0.9; this.run = this.run ? v > 3.9 : v > (S.ride ? 6 : 4.4); this.talk = S.talk;
    for (let i = this.old.length; i--;) { this.old[i].tick(); if (this.old[i].dead) this.old.splice(i, 1); }
    if (this.held === null) return; const D = this.deck;
    if (this.held === 'auto') {
      const strong = S.title ? 'title' : S.work ? 'work' : S.ride ? 'ride' + S.ride : ''; if (strong !== this.ctxMood) { this.ctxMood = strong; if (S.title) { this.start('title', 0.5); return; } if (D) this.drop(D.name === 'title' ? 5 : 3.5); this.gap = strong ? 2.5 : 14 + Math.random() * 20; return; }
      if (D && D.name === 'rain' && S.rain < 0.1) { this.drop(8); this.gap = 25; return; }
    }
    if (D) { D.tick(); if (D.over) { const r = (D.take && D.take.rest) || 30; D.kill(); this.deck = null; this.gap = this.held === 'auto' && !S.title ? Math.max(35, r * (0.9 + Math.random() * 0.9)) : Math.min(r, 24); } return; }
    this.gap -= dt; if (this.gap > 0 || S.quiet) return; this.start(this.held === 'auto' ? this.pick(S)[0] : this.held, 2);
  }
}
