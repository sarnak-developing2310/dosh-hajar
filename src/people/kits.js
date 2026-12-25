// Meshes of looks and props, sculpted in a worker and kept while somebody near wears them.
//   kit.lod[0] far, [1] low, [2] middle, [3] close-up. pick(kit, level) gives the best one that is ready and orders the right one.
import { work } from './forge_work.js';
const BIG = 9; // close-up meshes kept at a time (about 1.6 MB each)
export class Kits {
  constructor(bank) {
    this.bank = bank; this.map = new Map(); this.shadeOf = new Map(); this.shades = []; this.jobs = new Map(); this.n = 1; this.inbox = []; this.big = []; this.clock = 0; this.busy = 0; this.queue = [];
    try { this.w = new Worker(new URL('./forge_work.js', import.meta.url), { type: 'module' }); this.w.onmessage = (e) => this.inbox.push(e.data); this.w.onerror = (e) => { console.warn('people: worker', e.message); this.w = null; const J = [...this.jobs.values()]; for (const j of J) this.queue.unshift(j); this.jobs.clear(); this.busy = 0; }; } catch { this.w = null; }
  }
  look(key, L) { let k = this.map.get(key); if (!k) this.map.set(key, (k = { key, L, lod: [null, null, null, null], ask: [0, 0, 0, 0], sh: this.shade(L.body || 'man', L.hair), used: 0 })); return k; }
  prop(name, body) { const key = 'prop:' + name + ':' + body; let k = this.map.get(key); if (!k) this.map.set(key, (k = { key, name, body, lod: [null, null, null, null], ask: [0, 0, 0, 0], used: 0 })); return k; }
  // shadow of the hair on the forehead: one small picture per head and style
  shade(body, hair) { if (!hair || typeof hair !== 'string') return { i: 0 }; const key = body + ':' + hair; let s = this.shadeOf.get(key); if (!s) { this.shadeOf.set(key, (s = { i: 0 })); this.send({ kind: 'shade', body, hair, s }); } return s; }
  send(q) { q.id = this.n++; this.queue.push(q); }
  ask(k, l, first = 0) { if (k.ask[l]) return; k.ask[l] = 1; const pri = l - 1 - first * 4; this.send(k.name ? { pri, kind: 'prop', name: k.name, body: k.body, lod: l - 1, k, l } : { pri, kind: 'look', L: k.L, lod: l - 1, k, l }); }
  pick(k, l, first = 0) { k.used = this.clock; if (l === 3) k.close = this.clock; if (!k.lod[l]) { if (first && !k.lod[1]) this.ask(k, 1, first); this.ask(k, l, first); } return k.lod[l] || k.lod[l - 1] || k.lod[l + 1] || k.lod[l - 2] || k.lod[l + 2] || k.lod[0] || k.lod[3] || null; }
  take(r) {
    const q = this.jobs.get(r.id) || r.q; this.jobs.delete(r.id); if (!q) return; if (r.err) { console.warn('people: forge', q.name || (q.k && q.k.key), r.err); return; }
    if (q.kind === 'shade') { this.shades.push(r.shade); q.s.i = this.shades.length; this.newShade = true; return; } if (!r.pack) return; const k = q.k; k.lod[q.l] = this.bank.mesh(k.key + ':' + q.l, r.pack);
    if (q.l === 3) { this.big.push(k); if (this.big.length > BIG) { let o = null; for (const b of this.big) if (!b.keep && (b.close || 0) < this.clock - 60 && (!o || (b.close || 0) < (o.close || 0))) o = b; if (o) { this.big.splice(this.big.indexOf(o), 1); this.bank.drop(o.key + ':3'); o.lod[3] = null; o.ask[3] = 0; } } }
  }
  // each frame: at most `max` finished meshes go to the graphics card
  pump(max = 2) {
    this.clock++; while (this.queue.length && this.busy < 3) { // people with a name first, then small jobs: anybody is better than nobody
      let b = 0; for (let i = 1; i < this.queue.length; i++) if ((this.queue[i].pri ?? 0) < (this.queue[b].pri ?? 0)) b = i; const q = this.queue.splice(b, 1)[0];
      if (this.w) { this.jobs.set(q.id, q); this.busy++; const { k, s, ...m } = q; this.w.postMessage(m); } else { if (this.inbox.length) { this.queue.unshift(q); break; } const r = work(q); r.q = q; this.busy++; this.inbox.push(r); }
    }
    for (let i = 0; i < max && this.inbox.length; i++) { this.busy = Math.max(0, this.busy - 1); this.take(this.inbox.shift()); } if (this.newShade && !this.inbox.length) { this.newShade = false; this.bank.setHairShade(this.shades); }
  }
  // sculpted here and now (the hero at start)
  now(k) { for (const l of [1, 2, 3]) { k.ask[l] = 1; this.take({ q: { kind: 'look', k, l }, pack: work({ kind: 'look', L: k.L, lod: l - 1 }).pack }); } k.keep = true; }
  get idle() { return !this.queue.length && !this.jobs.size && !this.inbox.length; }
}
