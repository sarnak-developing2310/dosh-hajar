// The store of finished buffers and the two workers that fill it. Least recently used goes first; what is needed soon is held.
export default class Bank {
  constructor(cap = 86e6) { this.cap = cap; this.m = new Map(); this.bytes = 0; this.wait = new Map(); this.n = 0; this.made = 0; this.lanes = [this.lane(), this.lane()]; }
  lane() {
    const L = { q: [], busy: null, w: null };
    try {
      L.w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      L.w.onmessage = (e) => this.done(L, e.data); L.w.onerror = (e) => { e.preventDefault && e.preventDefault(); console.warn('audio worker', e.message || 'did not start'); L.w = null; L.busy = null; for (const j of L.q.splice(0)) this.give(j.key, null); };
    } catch (e) { console.warn('audio worker', e.message); }
    return L;
  }
  // People's voices on or off. Throws away what was made the other way and says which sounds those were.
  people(on) { this.ver = (this.ver || 0) + 1; for (const L of this.lanes) if (L.w) L.w.postMessage({ op: 'people', a: [!!on] }); const out = new Set(); for (const [k, b] of this.m) if (b.talk) { this.m.delete(k); this.bytes -= b.size; out.add(k.slice(2, k.lastIndexOf('#'))); } return out; }
  // finished buffer or null. hold: seconds it must not be thrown away
  get(key, hold = 0) { const b = this.m.get(key); if (!b) return null; const t = performance.now(); b.last = Math.max(b.last, t + hold * 1000); return b.buf; }
  // asks for a buffer. Smaller pri = sooner. Asking again moves a waiting job forward. lane 0 music, 1 sounds and voices
  ask(key, op, a, pri = 5, lane = 1, cb) {
    const b = this.m.get(key); if (b) { if (cb) cb(b.buf); return; }
    const w = this.wait.get(key); if (w) { if (pri < w.pri) w.pri = pri; if (cb) w.cb.push(cb); return; }
    const L = this.lanes[lane]; if (!L.w) { if (cb) cb(null); return; }
    const j = { key, op, a, pri, id: ++this.n, cb: cb ? [cb] : [] }; this.wait.set(key, j); L.q.push(j); this.pump(L);
  }
  pump(L) { if (L.busy || !L.w || !L.q.length) return; let k = 0; for (let i = 1; i < L.q.length; i++) if (L.q[i].pri < L.q[k].pri) k = i; const j = L.q.splice(k, 1)[0]; L.busy = j; j.ver = this.ver; L.w.postMessage({ id: j.id, op: j.op, a: j.a }); }
  done(L, d) {
    const j = L.busy; L.busy = null; if (j && d.talk && j.ver !== this.ver) { L.q.push(j); this.pump(L); return; } /* asked for before the switch was turned */ this.pump(L); if (!j) return; if (d.err) console.warn('audio', d.err); let v = d.take || null;
    if (d.ch && d.ch[0].length) try { v = new AudioBuffer({ length: d.ch[0].length, numberOfChannels: d.ch.length, sampleRate: d.sr }); d.ch.forEach((c, i) => v.copyToChannel(c, i)); const size = d.ch.length * d.ch[0].length * 4; this.m.set(j.key, { buf: v, size, talk: !!d.talk, last: performance.now() + 1500 }); this.bytes += size; this.made++; if (this.bytes > this.cap) this.trim(); } catch (e) { console.warn('audio', e.message); v = null; }
    this.give(j.key, v, j);
  }
  give(key, v, j = this.wait.get(key)) { this.wait.delete(key); if (j) for (const f of j.cb) try { f(v); } catch (e) { console.warn('audio', e); } }
  trim() { const now = performance.now(), L = [...this.m].sort((a, b) => a[1].last - b[1].last); for (const [k, b] of L) { if (this.bytes < this.cap * 0.88 || b.last > now) break; this.m.delete(k); this.bytes -= b.size; } }
  // forget jobs nobody needs any more (a cue that was dropped)
  cancel(test) { for (const L of this.lanes) L.q = L.q.filter((j) => { if (!test(j.key) || j.pri < 1) return true; this.wait.delete(j.key); return false; }); }
}
