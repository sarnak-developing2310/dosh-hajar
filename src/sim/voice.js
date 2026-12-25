// How the rules speak. Remarks, small accidents, pay days, rent and milestones arrive as events; this puts them on the screen one at a time,
// as quiet subtitles (or a toast with a title), only while the player is walking or riding, never on top of a scene, a shift or a night.
// Whoever wants to show an event in a grander way calls  g.sim.voice.mute('job:pay')  and does it himself.
const FREE = new Set(['walk', 'ride']);

// event: [rank, way]. The rank decides who goes first, and who is dropped when too much has happened at once.
const HOW = {
  rescue: [6, 'line'],
  'job:dismissed': [6, 'line'],
  'home:out': [5, 'line'],
  'rent:due': [5, 'line'],
  'job:pay': [5, 'line'],
  'job:over': [5, 'line'],
  'job:call': [5, 'call'],
  'job:promo': [4, 'line'],
  'job:food': [4, 'line'],
  'job:late': [4, 'line'],
  milestone: [3, 'mark'],
  life: [3, 'line'],
  small: [1, 'line'],                                                            // a life event marked small
};
const KEEP = 4;                                                                  // at most this many waiting
const STALE = 900;                                                               // a small remark is worth nothing after 15 game minutes

const upper = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

export class Voice {
  constructor(sim) {
    this.sim = sim; this.q = []; this.wait = 0; this.n = 0; this.off = new Set(); this.said = [];
    const g = sim.g; if (!g.on) return;
    for (const e of Object.keys(HOW)) if (e !== 'small') g.on(e, (d) => this.hear(e, d));
    g.on('newgame', () => this.clear()); g.on('load', () => this.clear());
    g.on('mode', (d) => { if (d && !FREE.has(d.m)) this.hush(); });
  }

  mute(e, on = true) { if (on) this.off.add(e); else this.off.delete(e); }
  clear() { this.q.length = 0; this.wait = 2; this.hush(); }

  hear(e, d) {
    if (!d || !d.line || this.off.has(e) || this.said[0] === d.line) return;
    const [rank, way] = HOW[e === 'life' && d.small ? 'small' : e]; if (rank === 1 && this.q.length) return;
    this.q.push({ e, rank, way, d, t: this.sim.t, n: ++this.n });
    this.q.sort((a, b) => b.rank - a.rank || a.n - b.n); if (this.q.length > KEEP) this.q.length = KEEP;
  }

  // Is this a moment to speak?
  free() {
    const S = this.sim, g = S.g, C = S.clock;
    return !!g.ui && FREE.has(g.mode) && !C.why && !C.lapse && !S.feel.busy && !(g.ui.phone && g.ui.phone.isOpen) && !(g.story && g.story.run);
  }

  // called every frame with real seconds
  update(dt) {
    this.wait -= dt; if (this.wait > 0 || !this.q.length) return;
    if (!this.free()) { this.wait = 0.6; return; }
    const o = this.q.shift(); if (o.rank === 1 && this.sim.t - o.t > STALE) return;
    this.wait = 1.6 + this.show(o); this.said.unshift(o.d.line); this.said.length = Math.min(this.said.length, 6);
  }

  // Puts one on the screen; returns how many seconds it needs to be read.
  show({ way, d }) {
    const g = this.sim.g, ui = g.ui, sec = Math.min(11, 1.6 + d.line.length * 0.05);
    try {
      if (way === 'call' && ui.toast) { ui.toast(d.line, { title: upper(d.from) || d.title, icon: 'call', ms: (sec + 1.5) * 1000 }); return sec; }
      if (way === 'mark') { if (ui.toast) ui.toast(d.title, { bn: d.bn, icon: 'stamp', kind: 'good', ms: (sec + 1) * 1000 }); if (g.audio && g.audio.play) g.audio.play('stamp', { gain: 0.5 }); }
      if (ui.say) ui.say(null, d.line, { quiet: true, auto: sec });
    } catch (e) { console.warn('voice', e); }
    return sec;
  }

  // A conversation begins: a remark still on the screen must not shine through it. ('go' is the dialogue module's own mark for a line on its way out.)
  hush() {
    const box = this.sim.g.ui && this.sim.g.ui.at && this.sim.g.ui.at.talk; if (!box || !box.querySelectorAll) return;
    for (const e of box.querySelectorAll('.tk-quiet:not(.go)')) { e.classList.add('go'); e.remove(); }
  }
}
