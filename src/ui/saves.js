// Saved lives. Uses whoever keeps them (g.saves or g.sim.saves with list/save/load/drop); without one, this browser's storage;
// without storage, this visit's memory. Slots: 'auto', 1, 2, 3.
const KEY = 'dosh-hajar.life.'; const mem = new Map();
const read = (k) => { try { const j = localStorage.getItem(KEY + k); if (j) return JSON.parse(j); } catch { /* no storage here */ } return mem.get(String(k)) || null; };
const write = (k, v) => { mem.set(String(k), v); try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } };
export const SLOTS = ['auto', 1, 2, 3];
export class Saves {
  constructor(ui) { this.ui = ui; }
  get far() { const g = this.ui.g, a = g.saves || (g.sim && g.sim.saves); return a && a.list && a.save && a.load ? a : null; }
  async list() { try { if (this.far) return ((await this.far.list()) || []).filter(Boolean); } catch (e) { console.warn('saves', e); } return SLOTS.map((k) => { const d = read(k); return d && { slot: k, when: d.when, ...d.head }; }).filter(Boolean); }
  head() { const g = this.ui.g, s = g.s || {}; return { t: g.clock ? g.clock.t : s.t, cash: s.cash, bank: s.bank, place: (g.streetName && g.streetName.name) || '', found: ((s.book || {}).found || []).length }; }
  // -> true kept, 'visit' only until this page is closed, false not kept
  async save(slot) { const g = this.ui.g; if (this.far) return (await this.far.save(slot)) !== false; g.emit && g.emit('save', { slot }); if (g.clock) g.s.t = g.clock.t; return write(slot, { when: Date.now(), head: this.head(), s: JSON.parse(JSON.stringify(g.s)) }) ? true : 'visit'; }
  async load(slot) { const g = this.ui.g; if (this.far) return (await this.far.load(slot)) !== false; const d = read(slot); if (!d) return false; for (const k of Object.keys(g.s)) delete g.s[k]; Object.assign(g.s, d.s); if (g.clock && g.s.t !== undefined) { if (g.clock.set) g.clock.set(Math.floor(g.s.t / 86400), (g.s.t % 86400) / 3600); else g.clock.t = g.s.t; } g.emit && g.emit('load', { slot }); return true; }
  async drop(slot) { if (this.far && this.far.drop) return this.far.drop(slot); mem.delete(String(slot)); try { localStorage.removeItem(KEY + slot); } catch { /* nothing kept */ } return true; }
}
