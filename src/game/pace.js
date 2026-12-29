// Keeps the motion steady. A screen shows a new picture at fixed beats; one that comes a little late waits for the next beat, and the walk
// stutters however high the average is. So: move the world on by whole beats, leave out every second beat of very fast screens, and draw
// a little smaller when beats are missed, but only if that helps, and never up and down in turns.
const N = 120, M = 60, SLACK = 0.22; // beats looked at to learn the screen, and to judge the picture
export class Pace {
  constructor() { this.beat = 1 / 60; this.every = 1; this.k = 0; this.last = 0; this.due = 0; this.iv = new Float32Array(N); this.n = 0; this.got = new Float32Array(N); this.m = 0; this.t = 0; this.s = { bad: 0, good: 0, from: null, still: 0, noUp: 0, up: 0 }; this.slow = false; this.back = 0; }
  // one beat of the screen; returns the seconds to move the world on, or 0 when this beat is left out
  tick(now) {
    now /= 1000; const raw = now - this.last; this.last = now; if (!(raw > 0) || raw > 0.4) { this.due = now; this.k = 0; this.m = 0; return raw > 0 ? 1 / 60 : 0; }
    this.iv[this.n++] = raw; if (this.n === N) { this.n = 0; this.learn(); } if (++this.k < this.every && raw < this.beat * 1.5) return 0; this.k = 0;
    let dt = now - this.due; this.due = now; const q = Math.round(dt / this.beat); if (q >= 1 && Math.abs(dt - q * this.beat) < SLACK * this.beat) dt = q * this.beat; if (this.m < M) this.got[this.m++] = dt; return Math.min(0.05, Math.max(0.001, dt));
  }
  // how long a beat of this screen is: the usual shortest gap, averaged over its like
  learn() { const a = this.iv.slice().sort(), lo = a[N >> 3]; let s = 0, c = 0; for (const v of a) if (Math.abs(v - lo) < lo * 0.12) { s += v; c++; } const b = s / Math.max(1, c); if (c < N / 6 || b < 0.0035) return; if (b < 0.0145 || Math.abs(b - 1 / 60) < 0.0012 || (b < 0.021 && c > N * 0.8)) this.beat = b; this.every = (this.beat < 0.0105 ? Math.max(1, Math.floor(1 / this.beat / 58)) : 1) * (this.slow ? 2 : 1); }
  // called every frame: makes the picture of R lighter when beats are missed again and again. First fewer dots; if that helped but not enough, the next plainer
  // quality; at last every second beat, which is slower but even. If far fewer dots changed nothing, something else is holding the browser back (another program,
  // a battery saver, a window in the background): then the good picture comes back. After a long steady while a little more is tried again.
  size(R, dt, on) {
    this.t += dt; if (this.m < M) return; let miss = 0, avg = 0; const T = Math.max(this.beat * this.every, 1 / 62) * 1.45; for (let i = 0; i < M; i++) { avg += this.got[i] / M; if (this.got[i] > T) miss++; } miss /= M; this.m = 0; this.miss = miss; const s = this.s, t = this.t; if (!on || t < s.still) return;
    if (s.up && t < s.up) { if (miss > 0.08) { R.setScale(R.scale / 1.07); s.up = 0; s.noUp = 1e9; s.still = t + 3; return; } } else s.up = 0;
    if (miss > 0.07) {
      s.good = 0; if (this.back && t < this.back && miss > 0.25) return this.half(true, 240); if (++s.bad < (miss > 0.3 ? 1 : 3)) return; s.bad = 0; s.noUp = Math.max(s.noUp, t + 150); s.still = t + 0.6; if (!s.from) s.from = { q: R.qName, s: R.scale, avg, miss };
      if (R.scale > 0.66 * R.top) { R.setScale(Math.max(0.64 * R.top, R.scale * (miss > 0.5 ? 0.82 : miss > 0.25 ? 0.88 : 0.93))); return; }
      const F = s.from, q = { ultra: 'high', high: 'medium', medium: 'low' }[R.qName]; if (avg > 0.93 * F.avg && miss > F.miss - 0.15) { if (R.qName !== F.q) R.setQuality(F.q); R.setScale(F.s); s.from = null; s.still = t + 180; if (miss > 0.6) this.half(true, 60); return; }
      if (q) { const w = R.scale * R.w; R.setQuality(q); R.setScale(Math.min(R.top, (w / R.w) * 0.95)); s.still = t + 2; } else if (miss > 0.25 && !this.slow) this.half(true, 120);
    } else {
      s.bad = 0; if (miss > 0.017) { s.good = 0; return; } if (++s.good < 10 || t < s.noUp) return; s.good = 0; s.from = null; if (this.slow) { this.half(false, 60); this.back = t + 10; } else if (R.scale < R.top - 0.001) { R.setScale(Math.min(R.top, R.scale * 1.07)); s.up = t + 15; }
    }
  }
  half(on, wait) { if (on === !!this.slow) return; this.slow = on; this.every = on ? this.every * 2 : Math.max(1, this.every >> 1); this.back = 0; this.s.noUp = this.t + wait; this.s.good = 0; }
}
