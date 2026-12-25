// Loads data split into numbered JSON parts (lists of base64 lines), fetching them side by side.
// A page may bring its own way of fetching (tools/pages.mjs does, for GitHub Pages); otherwise it is the browser's
export const bring = (url) => (self.dhFetch || fetch)(url);
export async function loadPacked(name, parts, on) {
  const out = new Array(parts); let done = 0, next = 0; const get = async (i) => { const url = `data/${name}-${String(i).padStart(2, '0')}.json`; for (let tr = 0; ; tr++) { try { const r = await bring(url); if (!r.ok) throw new Error('status ' + r.status); const L = JSON.parse(await r.text()).map((s) => atob(s)); let n = 0; for (const s of L) n += s.length; const o = new Uint8Array(n); let k = 0; for (const s of L) for (let q = 0; q < s.length; q++) o[k++] = s.charCodeAt(q); return o; } catch (e) { if (tr >= 3) throw new Error('Could not load ' + url + ' (' + e.message + ')'); await new Promise((r) => setTimeout(r, 400 * (tr + 1))); } } };
  const lane = async () => { while (next < parts) { const i = next++; out[i] = await get(i); done++; on && on(done / parts); } }; await Promise.all(Array.from({ length: Math.min(parts, 32) }, lane)); let n = 0; for (const p of out) n += p.length; const all = new Uint8Array(n); let k = 0; for (const p of out) { all.set(p, k); k += p.length; } return all.buffer;
}
