// City geometry worker: receives requests, builds tiles from build.js, ground.js and greens.js, runs jobs for other modules.
import { C, HALF, ihash, rnd, decode, sdfAt, Buf, FLOOR_H, heightOf, lineGeo, TS, NT, BAY_W } from './citydata.js';
import { building } from './build.js';
import { ground } from './ground.js';
import { trees } from './greens.js';
import { Mesh, triangulate, STRIDE } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { buildLandmark } from './landmarks/index.js';
import { buildBVH } from './bvh.js';

// Houses are laid down in an order that lets the picture leave out what cannot be seen: near tiles by squares of 128 m (parts: first index, count, box),
// far ones from the tallest to the lowest (cut[k]: indices of all houses at least STEPS[k] metres high).
const STEPS = [0, 4, 6, 8, 10, 12, 14, 17, 21, 30], N4 = 4;
function lay(B, list, near, lay1) {
  if (!near) { list.sort((a, b) => b[1] - a[1]); const cut = new Uint32Array(STEPS.length); let k = STEPS.length - 1; for (const q of list) { while (k >= 0 && q[1] < STEPS[k]) cut[k--] = B.ni; lay1(q); } while (k >= 0) cut[k--] = B.ni; return { cut }; }
  const parts = new Float32Array(N4 * N4 * 7); list.sort((a, b) => a[2] - b[2] || b[1] - a[1]); let at = 0; for (let c = 0; c < N4 * N4; c++) { const o = c * 7; parts[o] = B.ni; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, y = 0; for (; at < list.length && list[at][2] === c; at++) { const q = list[at]; y = Math.max(y, lay1(q)); x0 = Math.min(x0, q[3]); z0 = Math.min(z0, q[4]); x1 = Math.max(x1, q[5]); z1 = Math.max(z1, q[6]); } parts[o + 1] = B.ni - parts[o]; parts[o + 2] = x0 - 1.2; parts[o + 3] = z0 - 1.2; parts[o + 4] = x1 + 1.2; parts[o + 5] = z1 + 1.2; parts[o + 6] = y + 3.7; } return { parts };
}
// [number, height, square, box] of one house, corners from the middle of the tile
function entry(bi, hx) { const s = C.vs[bi], n = C.nv[bi]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = s; k < s + n; k++) { const x = C.vx[k] - hx, z = C.vz[k] - hx; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } const g = (v) => Math.max(0, Math.min(N4 - 1, Math.floor((v + hx) / (TS / N4)))); return [bi, heightOf(C.hq[bi]), g((z0 + z1) / 2) * N4 + g((x0 + x1) / 2), x0, z0, x1, z1]; }
function tile(ti, lod) {
  const i = ti % NT, j = Math.floor(ti / NT), hx = TS / 2; const B = new Buf(16, 16384), props = { tank: [], roof: [] }; const X0 = i * TS - HALF, Z0 = j * TS - HALF; let top = 0; const b0 = C.bStart[ti], b1 = C.bStart[ti + 1];
  const list = []; for (let bi = b0; bi < b1; bi++) list.push(entry(bi, hx)); const cull = lay(B, list, lod === 0 || lod === 3, (q) => { const h = building(B, q[0], hx, hx, lod, props); top = Math.max(top, h); return h; }); // vertices are tile-local (0..512) so subtract half
  const g = ground(ti, lod), tr = trees(ti, lod === 3 ? 0 : lod); const o = B.out(); for (const k of ['tank', 'roof']) { const a = props[k], st = k === 'tank' ? 4 : 5; for (let q = 0; q < a.length; q += st) { a[q] += X0; a[q + 2] += Z0; } props[k] = new Float32Array(a); }
  const nb = b1 - b0, s0 = C.vs[b0], s1 = C.vs[b1]; const cs = new Uint32Array(nb + 1), ch = new Float32Array(nb), cv = new Float32Array((s1 - s0) * 2), cst = new Uint8Array(nb); for (let k = 0; k < nb; k++) { cs[k] = C.vs[b0 + k] - s0; ch[k] = heightOf(C.hq[b0 + k]); cst[k] = C.st[b0 + k]; } cs[nb] = s1 - s0; for (let k = s0; k < s1; k++) { cv[(k - s0) * 2] = C.vx[k] + X0; cv[(k - s0) * 2 + 1] = C.vz[k] + Z0; }
  return { t: 'tile', id: ti, lod, cull, b: o, g, trees: tr, props, top, coll: { s: cs, h: ch, v: cv, st: cst } };
}
// whole-city silhouette: larger buildings only, grouped in 4x4 tiles
function region(ri, rj) { const B = new Buf(16, 16384), cx = (ri * 4 + 2) * TS - HALF, cz = (rj * 4 + 2) * TS - HALF; let top = 0; const gs = [], list = []; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const ti = (rj * 4 + b) * NT + ri * 4 + a, n = C.bStart[ti + 1] - C.bStart[ti]; const X0 = (ri * 4 + a) * TS - HALF, Z0 = (rj * 4 + b) * TS - HALF; const keep = Math.max(Math.ceil(n * 0.34), Math.min(n, 60)); let c = 0; for (let bi = C.bStart[ti]; bi < C.bStart[ti + 1] && c < keep; bi++, c++) list.push([bi, heightOf(C.hq[bi]), 0, cx - X0, cz - Z0]); gs.push(ti); } const cull = lay(B, list, false, (q) => { top = Math.max(top, building(B, q[0], q[3], q[4], 2, null)); }); return { t: 'region', id: rj * (NT / 4) + ri, b: B.out(), top, cull }; }
// far ground: one coarse mesh per region
function regionGround(ri, rj) { const parts = []; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const ti = (rj * 4 + b) * NT + ri * 4 + a; parts.push(ground(ti, 2)); } let nv = 0, ni = 0, fv = 0, fi = 0; for (const p of parts) { nv += p.vb.byteLength / 20; ni += p.n; if (p.fly) { fv += p.fly.verts; fi += p.fly.n; } } const vb = new Uint8Array(nv * 20), i16 = new Int16Array(vb.buffer), ib = new Uint32Array(ni), fb = new Uint8Array(fv * STRIDE), ff = new Float32Array(fb.buffer), fx = new Uint32Array(fi); let o = 0, q = 0, fo = 0, fq = 0, wt = 0; parts.forEach((p, k) => { const a = k % 4, b = k >> 2, dx = (a - 1.5) * TS, dz = (b - 1.5) * TS; const src = new Uint8Array(p.vb); vb.set(src, o * 20); const n = src.length / 20; for (let v = 0; v < n; v++) { const w = (o + v) * 10; i16[w] = Math.round((i16[w] / 32 + dx) * 16); i16[w + 1] = Math.round(i16[w + 1] / 2); i16[w + 2] = Math.round((i16[w + 2] / 32 + dz) * 16); } for (let v = 0; v < p.n; v++) ib[q++] = p.ib[v] + o; o += n; wt |= p.water; if (p.fly) { fb.set(new Uint8Array(p.fly.vb), fo * STRIDE); for (let v = 0; v < p.fly.verts; v++) { ff[(fo + v) * 6] += dx; ff[(fo + v) * 6 + 2] += dz; } for (let v = 0; v < p.fly.n; v++) fx[fq++] = p.fly.ib[v] + fo; fo += p.fly.verts; } }); return { vb: vb.buffer, ib, n: ni, water: wt, fly: fv ? { vb: fb.buffer, ib: fx, n: fi } : null }; }

// coarse land-cover map for distant ground: r built density, g greenery, b water, a mean height
function landcover() { const N = 1024, s = N / (2 * HALF), d = new Float32Array(N * N * 4); const n = C.nv.length; let ti = 0; for (let bi = 0; bi < n; bi++) { while (C.bStart[ti + 1] <= bi) ti++; const X0 = (ti % NT) * TS - HALF, Z0 = Math.floor(ti / NT) * TS - HALF, o = C.vs[bi], m = C.nv[bi]; let a = 0, cx = 0, cz = 0; for (let k = 0; k < m; k++) { const q = (k + 1) % m; a += C.vx[o + k] * C.vz[o + q] - C.vx[o + q] * C.vz[o + k]; cx += C.vx[o + k]; cz += C.vz[o + k]; } const x = Math.floor((X0 + cx / m + HALF) * s), z = Math.floor((Z0 + cz / m + HALF) * s); if (x < 0 || z < 0 || x >= N || z >= N) continue; const k = (z * N + x) * 4; d[k] += a / 2; d[k + 3] = Math.max(d[k + 3], heightOf(C.hq[bi])); }
  const o = new Uint8Array(N * N * 4), cell = (1 / s) ** 2; for (let k = 0; k < N * N; k++) { o[k * 4] = Math.min(255, (d[k * 4] / cell) * 330); o[k * 4 + 3] = Math.min(255, d[k * 4 + 3] * 4); const x = ((k % N) + 0.5) / s - HALF, z = (Math.floor(k / N) + 0.5) / s - HALF; const w = sdfAt(x, z); if (w > 0) o[k * 4 + 2] = 255; o[k * 4 + 1] = 70; }
  for (const p of C.P) { const g = { 0: 235, 1: 200, 3: 160, 4: 255, 5: 190, 7: 210, 9: 205 }[p.type], w = p.type === 2; if (g === undefined && !w) continue; const r = p.rs[0]; for (let b = Math.max(0, Math.floor((p.bb[1] + HALF) * s)); b <= Math.min(N - 1, Math.floor((p.bb[3] + HALF) * s)); b++) { const z = (b + 0.5) / s - HALF, xs = []; for (let q = 0, k = r.length - 1; q < r.length; k = q++) if (r[q][1] > z !== r[k][1] > z) xs.push(((r[k][0] - r[q][0]) * (z - r[q][1])) / (r[k][1] - r[q][1]) + r[q][0]); xs.sort((a, c) => a - c); for (let q = 0; q + 1 < xs.length; q += 2) for (let a = Math.max(0, Math.ceil((xs[q] + HALF) * s - 0.5)); a <= Math.min(N - 1, Math.floor((xs[q + 1] + HALF) * s - 0.5)); a++) { const k = (b * N + a) * 4; if (w) o[k + 2] = 200; else o[k + 1] = g; } } }
  // unbuilt fringe land is green
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const k = (z * N + x) * 4; if (o[k] < 12 && o[k + 1] === 70 && o[k + 2] === 0) { let s2 = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) s2 += o[k + (b * N + a) * 4]; if (s2 < 90) o[k + 1] = 205; } } return { N, d: o }; }

// helpers handed to job functions: job(C, args, TOOLS) -> plain object with typed arrays
const TOOLS = { Mesh, triangulate, buildBVH, ihash, rnd, sdfAt, heightOf, lineGeo, building, Buf, M, FLOOR_H, BAY_W, TS, NT, HALF };
const xfer = (o, a = []) => { if (!o || typeof o !== 'object') return a; if (o instanceof ArrayBuffer) a.push(o); else if (ArrayBuffer.isView(o)) a.push(o.buffer); else for (const k in o) xfer(o[k], a); return [...new Set(a)]; };
const send = (m) => postMessage(m, xfer(m));
onmessage = async (e) => {
  const m = e.data; try {
    if (m.t === 'init') { await decode(m.buf, m.infill, m.shrines); const L = C.L; const lh = new Float32Array(L.length * 7); L.forEach((l, i) => lh.set([l.c, l.one, l.br, l.w, l.name, l.s, l.n], i * 7)); send({ t: 'ready', names: C.names, bn: C.meta.bn || {}, pois: C.meta.pois, buildings: C.nv.length, sdf: C.sdf.slice(), sn: C.sn, land: landcover(), lines: { lh, x: C.PX.slice(), z: C.PZ.slice(), y: C.ly.slice(), j: C.lj.slice(), c: C.lc.slice() }, counts: C.bStart.slice() }); }
    else if (m.t === 'tile') { const r = tile(m.id, m.lod); r.ver = m.ver; send(r); }
    else if (m.t === 'landmark') { const r = buildLandmark(m.k); r.t = 'landmark'; r.k = m.k; const f = new Float32Array(r.vb), pos = new Float32Array(r.verts * 3); for (let i = 0; i < r.verts; i++) { pos[i * 3] = f[i * 6]; pos[i * 3 + 1] = f[i * 6 + 1]; pos[i * 3 + 2] = f[i * 6 + 2]; } r.bvh = buildBVH(pos, r.ib); send(r); }
    else if (m.t === 'job') { const mod = await import(m.url); const r = await mod[m.fn](C, m.args, TOOLS); const out = { t: 'job', id: m.id, r }; send(out); }
    else if (m.t === 'region') { const r = region(m.i, m.j); r.g = regionGround(m.i, m.j); send(r); }
  } catch (err) { postMessage({ t: 'error', msg: String(err.stack || err), id: m.id, job: m.t === 'job' }); }
};
