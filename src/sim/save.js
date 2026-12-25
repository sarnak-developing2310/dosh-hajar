// Saved lives: 'auto' (every sleep and every chapter) and three places of the player's own. Kept in localStorage; where that is
// blocked, in memory for this visit. The record is the one src/ui/saves.js writes: { v, when, head, s, mods }.
//   saves.list() -> [{ slot, when, t, cash, bank, place, found, home, job }]   saves.save(slot) -> true | 'visit' | false   saves.load(slot) -> bool
//   saves.drop(slot)   saves.text(slot?) -> a line of text to copy   saves.fromText(text, slot?) -> bool
import { dateShort, dayAt, fmt } from './clock.js';
import { mend, VERSION } from './state.js';

const KEY = 'dosh-hajar.life.', MARK = 'DOSHHAJAR1:';
export const SLOTS = ['auto', 1, 2, 3];
const sum = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const pack = (s) => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 4096) o += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(o); };
const unpack = (s) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

export class Saves {
  constructor(sim) { this.sim = sim; this.mem = new Map(); }
  get store() { try { return globalThis.localStorage || null; } catch { return null; } }       // reading the property itself can throw
  read(slot) { try { const j = this.store && this.store.getItem(KEY + slot); if (j) return JSON.parse(j); } catch { /* blocked or broken: try memory */ } const m = this.mem.get(String(slot)); return m ? JSON.parse(m) : null; }
  write(slot, rec) { const j = JSON.stringify(rec); this.mem.set(String(slot), j); try { if (!this.store) return 'visit'; this.store.setItem(KEY + slot, j); return true; } catch { return 'visit'; } }

  head() { const g = this.sim.g, s = this.sim.s, h = this.sim.housing.rec, j = this.sim.work.current(); return { t: Math.round(this.sim.t), cash: s.cash, bank: s.bank, place: (g.streetName && g.streetName.name) || '', found: ((s.book || {}).found || []).length, home: h ? h.name : '', job: j ? j.title : '', label: `${dateShort(dayAt(this.sim.t))}, ${fmt(this.sim.t)}` }; }
  // everything another module wants kept: its save() result, by module name (story keeps itself in g.s)
  mods() { const o = {}; for (const q of this.sim.g.mods || []) if (q.name !== 'sim' && q.name !== 'story' && q.m && typeof q.m.save === 'function') try { const j = q.m.save(); if (j !== undefined && j !== null) o[q.name] = j; } catch (e) { console.warn('save', q.name, e); } return o; }
  record() { const g = this.sim.g; g.emit && g.emit('save:before', {}); const s = this.sim.s; s.t = this.sim.t; return { v: VERSION, when: Date.now(), head: this.head(), s: JSON.parse(JSON.stringify(s)), mods: this.mods() }; }

  list() { return SLOTS.map((k) => { const d = this.read(k); return d && d.s ? { slot: k, when: d.when || 0, ...d.head } : null; }).filter(Boolean); }
  save(slot = 'auto') { let r = false; try { r = this.write(slot, this.record()); } catch (e) { console.warn('save', e); return false; } this.sim.emit('saved', { slot, kept: r === true }); return r; }
  // Puts the life back into g.s (the same object, so everybody's reference stays good) and tells the others with 'load'.
  load(slot = 'auto') { const d = this.read(slot); return d && d.s ? this.apply(d, slot) : false; }
  apply(d, slot) {
    const g = this.sim.g, s = g.s; try { const n = mend(JSON.parse(JSON.stringify(d.s))); for (const k of Object.keys(s)) delete s[k]; Object.assign(s, n); } catch (e) { console.warn('load', e); return false; }
    this.sim.wake(); for (const q of g.mods || []) if (q.name !== 'sim' && q.name !== 'story' && d.mods && d.mods[q.name] !== undefined && q.m && typeof q.m.restore === 'function') try { q.m.restore(d.mods[q.name]); } catch (e) { console.warn('load', q.name, e); } this.sim.emit('load', { slot }); return true;
  }
  drop(slot) { this.mem.delete(String(slot)); try { this.store && this.store.removeItem(KEY + slot); } catch { /* nothing was kept */ } return true; }

  // As text, to carry a life to another computer. A damaged or foreign text is refused, never half loaded.
  text(slot) { const d = slot === undefined ? this.record() : this.read(slot); if (!d) return ''; const b = pack(JSON.stringify(d)); return MARK + sum(b) + ':' + b; }
  fromText(text, slot) { try { const q = String(text).replace(/\s+/g, ''); if (!q.startsWith(MARK)) return false; const [c, b] = q.slice(MARK.length).split(':'); if (!b || sum(b) !== c) return false; const d = JSON.parse(unpack(b)); if (!d || !d.s || typeof d.s.t !== 'number') return false; if (slot !== undefined) return this.write(slot, d) !== false; return this.apply(d, 'text'); } catch { return false; } }
}
