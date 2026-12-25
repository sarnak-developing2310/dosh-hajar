// Things the player can do where they stand. The best one in front of them becomes `current`; the interface shows it, E runs it.
//   const off = g.spots.add({ id, p:[x,y,z] | ()=>[x,y,z], r:1.8, label, sub, bn, when:()=>bool, prio:0, hold:0, frame?, fn: async (g)=>{} })
import { qRot } from '../core/math.js';
export class Spots {
  constructor(g) { this.g = g; this.all = new Map(); this.current = null; this.busy = false; this.t = 0; this.n = 0; }
  add(o) { const id = o.id || 'spot' + ++this.n; if (this.all.has(id)) this.all.delete(id); const s = { r: 1.8, prio: 0, ...o, id }; this.all.set(id, s); return () => { if (this.all.get(id) === s) this.all.delete(id); if (this.current === s) this.show(null); }; }
  drop(prefix) { for (const k of [...this.all.keys()]) if (k.startsWith(prefix)) this.all.delete(k); }
  where(s) { const p = typeof s.p === 'function' ? s.p() : s.p; if (!s.frame || !p) return p; const w = qRot(s.frame.q, p); return [w[0] + s.frame.p[0], w[1] + s.frame.p[1], w[2] + s.frame.p[2]]; }
  show(s) { if (s === this.current) return; this.current = s; this.g.emit('spot', s); }
  update(dt) {
    const g = this.g, P = g.player; if (!P || this.busy || !P.free || (g.mode !== 'walk' && g.mode !== 'ride')) { this.show(null); return; }
    this.t -= dt; if (this.t <= 0) { this.t = 0.09; let best = null, bs = 1e9; const p = P.p, f = P.flat, c = g.cam.f, cl = Math.hypot(c[0], c[2]) || 1; for (const s of this.all.values()) { if (!!P.bike !== !!s.bike) continue; const q = this.where(s); if (!q) continue; const dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz); if (d > s.r || Math.abs(q[1] - p[1]) > (s.dy || 1.9)) continue; const a = d > 0.3 ? (dx * f[0] + dz * f[2]) / d : 1, b = d > 0.3 ? (dx * c[0] + dz * c[2]) / d / cl : 1, face = Math.max(a, b); if (d > 0.6 && face < 0.1) continue; let ok = true; if (s.when) try { ok = s.when(g); } catch (e) { ok = false; if (!s.bad) { s.bad = 1; console.error('spot', s.id, e); } } if (!ok) continue; const k = d - face * 0.7 - (typeof s.prio === 'function' ? s.prio() : s.prio) * 1.5 - (s === this.current ? 0.25 : 0); if (k < bs) { bs = k; best = s; } } this.show(best); }
    if (this.current && g.input.pressed('act')) this.run(this.current);
  }
  async run(s) { if (this.busy) return; this.busy = true; this.show(null); this.g.audio && this.g.audio.play && this.g.audio.play('ui_ok', { gain: 0.5 }); try { await s.fn(this.g, s); } catch (e) { console.error('spot', s.id, e); } this.busy = false; this.t = 0.15; }
}
