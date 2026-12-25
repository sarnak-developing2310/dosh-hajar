// Sculpts people away from the main thread, so that a new face in the street never stops the picture.
//   in  { id, kind: 'look' | 'prop' | 'shade', L, name, body, hair, lod }     out { id, pack } or { id, shade }
// lod -1 is the crowd in the distance: the lod 0 mesh with neighbouring points melted together.
import { forge, forgeProp } from './geo/forge.js';
import { hairSurf, hairShade } from './geo/hairstyles.js';
import { STRIDE, PSCALE } from './geo/kit.js';

export function melt(d) {
  const src = new Uint8Array(d.vb), i16 = new Int16Array(d.vb), n = d.verts, S2 = STRIDE / 2, K = PSCALE / 32767, cell = new Map(), of = new Int32Array(n), sum = [];
  for (let i = 0; i < n; i++) {
    const m = src[i * STRIDE + 28], p = src[i * STRIDE + 29], s = m === 1 || m === 2 ? 0.03 : 0.052, x = i16[i * S2] * K, y = i16[i * S2 + 1] * K, z = i16[i * S2 + 2] * K;
    const key = `${m},${p},${Math.round(x / s)},${Math.round(y / s)},${Math.round(z / s)}`; let c = cell.get(key); if (c === undefined) { c = sum.length; cell.set(key, c); sum.push([0, 0, 0, 0, -1, 1e9]); } of[i] = c; const q = sum[c]; q[0] += x; q[1] += y; q[2] += z; q[3]++;
  }
  for (let i = 0; i < n; i++) { const q = sum[of[i]], e = (i16[i * S2] * K - q[0] / q[3]) ** 2 + (i16[i * S2 + 1] * K - q[1] / q[3]) ** 2 + (i16[i * S2 + 2] * K - q[2] / q[3]) ** 2; if (e < q[5]) { q[5] = e; q[4] = i; } }
  const vb = new Uint8Array(sum.length * STRIDE), out = [], seen = new Set(); sum.forEach((q, c) => vb.set(src.subarray(q[4] * STRIDE, (q[4] + 1) * STRIDE), c * STRIDE));
  for (let t = 0; t < d.ib.length; t += 3) { const a = of[d.ib[t]], b = of[d.ib[t + 1]], c = of[d.ib[t + 2]]; if (a === b || b === c || a === c) continue; const lo = Math.min(a, b, c), k = lo === a ? `${a},${b},${c}` : lo === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(k)) continue; seen.add(k); out.push(a, b, c); }
  return { ...d, vb: vb.buffer, ib: new Uint16Array(out), n: out.length, verts: sum.length };
}
export function work(q) {
  if (q.kind === 'shade') return { id: q.id, shade: hairShade(q.body, hairSurf(q.body, q.hair, 2)) };
  const l = Math.max(0, q.lod), r = q.kind === 'prop' ? forgeProp(q.name, q.body, l) : forge(q.L, l === 2 ? 2 : l); let pack = r && r.pack; if (pack && q.lod < 0) pack = melt(pack); return { id: q.id, pack };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = (e) => { let r; try { r = work(e.data); } catch (err) { r = { id: e.data.id, err: String(err) }; } const T = []; if (r.pack) T.push(r.pack.vb, r.pack.ib.buffer); if (r.shade) T.push(r.shade.buffer); self.postMessage(r, T); };
