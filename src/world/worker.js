// Dosh Hajar, packed by tools/pack.mjs from 31 modules
const __root = new URL("../../", import.meta.url), __reg = {}, __url = (p) => new URL(p, __root).href, __imp = (u, from) => { const id = new URL(u, 'file:///' + from).pathname.slice(1); return __reg[id] ? Promise.resolve(__reg[id]) : Promise.reject(new Error('Failed to fetch dynamically imported module: ' + id)); };
let $0, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30;
// ---- src/core/mesh.js
{

// Procedural mesh builder. Pure JavaScript (no GL calls) so it also runs inside the worker.
// Packed vertex, 24 bytes: position f32x3, normal 10-10-10-2, colour u8x4 (rgb tint, ambient occlusion), material u8x4.
// Material bytes: [layer | 128 = tint A | 64 = tint B, roughness (128 = as texture), emissive (>=128 = night only), metalness]
const STRIDE = 24;
const packN = (x, y, z) => { const q = (v) => (Math.max(-511, Math.min(511, Math.round(v * 511))) & 1023); return (q(x) | (q(y) << 10) | (q(z) << 20)) >>> 0; };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.st = []; this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; this.col = [255, 255, 255, 255]; this.mt = [0, 128, 0, 0]; }
  get count() { return this.p.length / 3; }
  // current surface: layer id, hex colour, options {r: roughness 0..2, e: emissive 0..1, night, metal 0..1, tint: 'A'|'B', ao}
  mat(layer, color = 0xffffff, o = {}) {
    const c = hex(color); this.col = [c[0], c[1], c[2], Math.round((o.ao ?? 1) * 255)];
    this.mt = [layer | (o.tint === 'A' ? 128 : o.tint === 'B' ? 64 : 0), Math.min(255, Math.round((o.r ?? 1) * 128)), o.e ? (o.night ? 128 : 0) + Math.min(127, Math.max(1, Math.round(o.e * 127))) : 0, Math.round((o.metal ?? 0) * 255)]; return this;
  }
  // ---- transform stack: columns x,y,z then translation
  push() { this.st.push(this.m.slice()); return this; }
  pop() { this.m = this.st.pop(); return this; }
  move(x, y, z) { const m = this.m; m[9] += m[0] * x + m[3] * y + m[6] * z; m[10] += m[1] * x + m[4] * y + m[7] * z; m[11] += m[2] * x + m[5] * y + m[8] * z; return this; }
  basis(a) { const m = this.m, r = new Array(12); for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) r[c * 3 + k] = m[k] * a[c * 3] + m[3 + k] * a[c * 3 + 1] + m[6 + k] * a[c * 3 + 2]; r[9] = m[9]; r[10] = m[10]; r[11] = m[11]; this.m = r; return this; }
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return this.basis([c, 0, -s, 0, 1, 0, s, 0, c]); }
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return this.basis([1, 0, 0, 0, c, s, 0, -s, c]); }
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return this.basis([c, s, 0, -s, c, 0, 0, 0, 1]); }
  scale(x, y = x, z = x) { return this.basis([x, 0, 0, 0, y, 0, 0, 0, z]); }
  at(x, y, z, f) { this.push().move(x, y, z); f(this); return this.pop(); }
  // ---- raw vertices
  v(x, y, z, nx, ny, nz, ao) {
    const m = this.m; this.p.push(m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]);
    // Normals use the cofactor form so non-uniform scales stay correct.
    const c0 = m[4] * m[8] - m[5] * m[7], c1 = m[5] * m[6] - m[3] * m[8], c2 = m[3] * m[7] - m[4] * m[6];
    const d0 = m[7] * m[2] - m[8] * m[1], d1 = m[8] * m[0] - m[6] * m[2], d2 = m[6] * m[1] - m[7] * m[0];
    const e0 = m[1] * m[5] - m[2] * m[4], e1 = m[2] * m[3] - m[0] * m[5], e2 = m[0] * m[4] - m[1] * m[3];
    let a = c0 * nx + d0 * ny + e0 * nz, b = c1 * nx + d1 * ny + e1 * nz, c = c2 * nx + d2 * ny + e2 * nz; const l = Math.hypot(a, b, c) || 1;
    this.n.push(packN(a / l, b / l, c / l)); const k = this.col; this.c.push(k[0], k[1], k[2], ao === undefined ? k[3] : Math.round(ao * 255), this.mt[0], this.mt[1], this.mt[2], this.mt[3]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); return this; }
  quadI(a, b, c, d) { this.i.push(a, b, c, a, c, d); return this; }
  // flat polygon from points in counter-clockwise order (convex)
  poly(pts, ao) {
    const [a, b, c] = pts; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map((q) => q / l);
    const k = pts.map((q, i) => this.v(q[0], q[1], q[2], n[0], n[1], n[2], Array.isArray(ao) ? ao[i] : ao)); for (let i = 2; i < k.length; i++) this.i.push(k[0], k[i - 1], k[i]); return this;
  }
  // ---- solids. box: centre x,z and base y unless o.c is set
  box(x, y, z, sx, sy, sz, o = {}) {
    const x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2, y0 = o.c ? y - sy / 2 : y, y1 = y0 + sy; const f = o.skip || '';
    const lo = o.aoLow;
    if (!f.includes('t')) this.poly([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]);
    if (!f.includes('b')) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], lo);
    const s = lo === undefined ? undefined : [lo, lo, undefined, undefined].map((q) => q ?? 1);
    if (!f.includes('s')) this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], s);
    if (!f.includes('n')) this.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], s);
    if (!f.includes('e')) this.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], s);
    if (!f.includes('w')) this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], s);
    return this;
  }
  // box with chamfered edges, smooth-looking highlights
  bbox(x, y, z, sx, sy, sz, b = 0.05, o = {}) {
    const y0 = o.c ? y - sy / 2 : y; b = Math.min(b, sx / 2.01, sy / 2.01, sz / 2.01); const X = [x - sx / 2, x + sx / 2], Y = [y0, y0 + sy], Z = [z - sz / 2, z + sz / 2];
    const P = (i, j, k, ax) => [X[i] + (ax === 0 ? 0 : i ? -b : b), Y[j] + (ax === 1 ? 0 : j ? -b : b), Z[k] + (ax === 2 ? 0 : k ? -b : b)];
    const face = (ax, s, q) => this.poly(s ? q : q.reverse());
    for (const i of [0, 1]) { face(0, i, [P(i, 0, 1, 0), P(i, 0, 0, 0), P(i, 1, 0, 0), P(i, 1, 1, 0)]); face(1, i, [P(0, i, 1, 1), P(1, i, 1, 1), P(1, i, 0, 1), P(0, i, 0, 1)]); face(2, i, [P(0, 0, i, 2), P(1, 0, i, 2), P(1, 1, i, 2), P(0, 1, i, 2)]); }
    for (const i of [0, 1]) for (const j of [0, 1]) {
      let q = [P(i, j, 0, 0), P(i, j, 0, 1), P(i, j, 1, 1), P(i, j, 1, 0)]; this.poly(i === j ? q : q.reverse());
      q = [P(i, 0, j, 0), P(i, 0, j, 2), P(i, 1, j, 2), P(i, 1, j, 0)]; this.poly(i !== j ? q : q.reverse());
      q = [P(0, i, j, 1), P(0, i, j, 2), P(1, i, j, 2), P(1, i, j, 1)]; this.poly(i === j ? q : q.reverse());
      for (const k of [0, 1]) { q = [P(i, j, k, 0), P(i, j, k, 1), P(i, j, k, 2)]; this.poly((i + j + k) % 2 ? q : q.reverse()); }
    }
    return this;
  }
  // surface of revolution around Y. profile: [[radius, y], ...] bottom to top. o: {x,y,z, seg, from, sweep, crease (deg), sx, sz}
  lathe(profile, o = {}) {
    const seg = o.seg || 24, sweep = o.sweep ?? Math.PI * 2, from = o.from || 0, crease = Math.cos(((o.crease ?? 35) * Math.PI) / 180); const x = o.x || 0, y = o.y || 0, z = o.z || 0;
    const sn = []; for (let k = 0; k < profile.length - 1; k++) { const dr = profile[k + 1][0] - profile[k][0], dy = profile[k + 1][1] - profile[k][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    const fin = Math.abs(sweep) > 6.283;
    for (let k = 0; k < profile.length - 1; k++) {
      const s = sn[k]; const na = k > 0 && sn[k - 1][0] * s[0] + sn[k - 1][1] * s[1] > crease ? [s[0] + sn[k - 1][0], s[1] + sn[k - 1][1]] : s; const nb = k < sn.length - 1 && sn[k + 1][0] * s[0] + sn[k + 1][1] * s[1] > crease ? [s[0] + sn[k + 1][0], s[1] + sn[k + 1][1]] : s;
      const base = this.count; const [r0, y0] = profile[k], [r1, y1] = profile[k + 1];
      for (let i = 0; i <= seg; i++) {
        const j = o.facet ? i : i, a = from + (sweep * j) / seg, c = Math.cos(a), si = Math.sin(a);
        this.v(x + c * r0, y + y0, z - si * r0, c * na[0], na[1], -si * na[0]); this.v(x + c * r1, y + y1, z - si * r1, c * nb[0], nb[1], -si * nb[0]);
        if (i < seg) { const q = base + i * 2; if (r0 > 1e-6) this.i.push(q, q + 2, q + 3); if (r1 > 1e-6) this.i.push(q, q + 3, q + 1); }
      }
    }
    return fin ? this : this;
  }
  cyl(x, y, z, r0, r1, h, seg = 16, o = {}) {
    const pr = []; if (!o.open) pr.push([0, 0]); pr.push([r0, 0], [r1, h]); if (!o.open) pr.push([0, h]); return this.lathe(pr, { x, y, z, seg, crease: 30, ...o });
  }
  dome(x, y, z, r, h, seg = 24, rings = 8, o = {}) { const pr = []; const top = o.top || 0; for (let k = 0; k <= rings; k++) { const a = (k / rings) * (Math.PI / 2 - top); pr.push([r * Math.cos(a), h * Math.sin(a)]); } return this.lathe(pr, { x, y, z, seg, ...o }); }
  sphere(x, y, z, r, seg = 16, rings = 10, o = {}) { const pr = []; for (let k = 0; k <= rings; k++) { const a = -Math.PI / 2 + (k / rings) * Math.PI; pr.push([Math.max(0, r * Math.cos(a)), r * (o.sy || 1) * Math.sin(a)]); } pr[0][0] = pr[rings][0] = 0; return this.lathe(pr, { x, y, z, seg, crease: 80 }); }
  torus(x, y, z, R, r, seg = 24, tube = 8, o = {}) {
    const from = o.from || 0, sweep = o.sweep ?? Math.PI * 2, base = this.count;
    for (let i = 0; i <= seg; i++) { const a = from + (sweep * i) / seg, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j <= tube; j++) { const b = (j / tube) * Math.PI * 2, cb = Math.cos(b), sb = Math.sin(b); this.v(x + c * (R + r * cb), y + r * sb, z - s * (R + r * cb), c * cb, sb, -s * cb); if (i < seg && j < tube) { const q = base + i * (tube + 1) + j, w = q + tube + 1; this.i.push(q, w, w + 1, q, w + 1, q + 1); } } }
    return this;
  }
  // straight member between two points with rectangular section
  beam(a, b, w, h = w, o = {}) {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(...d); if (L < 1e-6) return this; d = d.map((q) => q / L); let up = o.up || (Math.abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]);
    let r = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]; const l = Math.hypot(...r) || 1; r = r.map((q) => q / l); up = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    this.push().move(...a).basis([r[0], r[1], r[2], up[0], up[1], up[2], -d[0], -d[1], -d[2]]); this.box(0, 0, -L / 2, w, h, L, { c: true, skip: o.caps ? '' : 'ns' }); return this.pop();
  }
  // round tube through points
  tube(pts, r, seg = 8, o = {}) {
    const n = pts.length; let pu = null; const base = this.count;
    for (let k = 0; k < n; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)]; let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const l = Math.hypot(...d) || 1; d = d.map((q) => q / l);
      let u = pu || (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); const dp = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = [u[0] - d[0] * dp, u[1] - d[1] * dp, u[2] - d[2] * dp]; const ul = Math.hypot(...u) || 1; u = u.map((q) => q / ul); pu = u;
      const s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]]; const rr = Array.isArray(r) ? r[k] : typeof r === 'function' ? r(k / (n - 1)) : r;
      for (let j = 0; j <= seg; j++) { const t = (j / seg) * Math.PI * 2, c = Math.cos(t), q = Math.sin(t); const nx = u[0] * c + s[0] * q, ny = u[1] * c + s[1] * q, nz = u[2] * c + s[2] * q; this.v(pts[k][0] + nx * rr, pts[k][1] + ny * rr, pts[k][2] + nz * rr, nx, ny, nz); }
      if (k) for (let j = 0; j < seg; j++) { const q = base + (k - 1) * (seg + 1) + j, w = q + seg + 1; this.i.push(q, q + 1, w + 1, q, w + 1, w); }
    }
    return this;
  }
  // vertical prism from a simple polygon [[x,z],...]; o: {holes, top, bottom, sides}
  extrude(poly, y0, y1, o = {}) {
    const ar = area2(poly); const P = ar < 0 ? poly.slice().reverse() : poly;
    if (o.sides !== false) for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length]; this.poly([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]], o.ao); }
    if (o.top !== false) this.flat(P, y1, 1, o.holes); if (o.bottom) this.flat(P, y0, -1, o.holes);
    if (o.holes && o.sides !== false) for (const h0 of o.holes) { const h = area2(h0) > 0 ? h0.slice().reverse() : h0; for (let k = 0; k < h.length; k++) { const a = h[k], b = h[(k + 1) % h.length]; this.poly([[b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]]); } }
    return this;
  }
  flat(poly, y, s = 1, holes) {
    const { v, t } = triangulate(poly, holes); const id = v.map((q) => this.v(q[0], y, q[1], 0, s, 0)); for (let k = 0; k < t.length; k += 3) { if (s > 0) this.i.push(id[t[k]], id[t[k + 2]], id[t[k + 1]]); else this.i.push(id[t[k]], id[t[k + 1]], id[t[k + 2]]); } return this;
  }
  // wall panel in the XY plane facing +Z with arched or square openings. o: {n, w, h, sill, arch, depth, back:[layer,color,opts]}
  arcade(x0, x1, y0, y1, o) {
    const W = x1 - x0, n = o.n || 1, bw = W / n, ow = o.w, sill = o.sill || 0, oh = o.h, D = o.depth || 0.5, z = o.z || 0, seg = o.arch ? o.seg || 8 : 1; const keep = [this.col, this.mt];
    for (let k = 0; k < n; k++) {
      const cx = x0 + bw * (k + 0.5), a = cx - ow / 2, b = cx + ow / 2, l = x0 + bw * k, r = l + bw, yb = y0 + sill, ys = yb + oh - (o.arch ? ow / 2 : 0);
      this.poly([[l, y0, z], [a, y0, z], [a, y1, z], [l, y1, z]]); this.poly([[b, y0, z], [r, y0, z], [r, y1, z], [b, y1, z]]); if (sill > 0) this.poly([[a, y0, z], [b, y0, z], [b, yb, z], [a, yb, z]]);
      const top = []; for (let s = 0; s <= seg; s++) { const t = o.arch ? Math.PI - (Math.PI * s) / seg : 0; top.push(o.arch ? [cx + (Math.cos(t) * ow) / 2, ys + (Math.sin(t) * ow) / 2 * (o.rise || 1)] : [s ? b : a, ys]); }
      for (let s = 0; s < seg; s++) { const p = top[s], q = top[s + 1]; this.poly([[p[0], p[1], z], [q[0], q[1], z], [q[0], y1, z], [p[0], y1, z]]); this.poly([[p[0], p[1], z - D], [q[0], q[1], z - D], [q[0], q[1], z], [p[0], p[1], z]], 0.7); }
      this.poly([[a, yb, z], [a, yb, z - D], [a, ys, z - D], [a, ys, z]], 0.75); this.poly([[b, yb, z - D], [b, yb, z], [b, ys, z], [b, ys, z - D]], 0.75); this.poly([[a, yb, z], [b, yb, z], [b, yb, z - D], [a, yb, z - D]], 0.8);
      if (o.back) { this.mat(...o.back); const f = [[a, yb, z - D], [b, yb, z - D]]; for (let s = seg; s >= 0; s--) f.push([top[s][0], top[s][1], z - D]); this.poly(f, 0.8); [this.col, this.mt] = keep; }
    }
    return this;
  }
  // copy of another mesh under the current transform
  add(o, tf) { if (tf) { this.push(); tf(this); } const base = this.count, kc = this.col, km = this.mt; for (let k = 0; k < o.count; k++) { const nn = o.n[k]; const s = (q) => { q &= 1023; return (q > 511 ? q - 1024 : q) / 511; }; const c = k * 8; this.col = [o.c[c], o.c[c + 1], o.c[c + 2], o.c[c + 3]]; this.mt = [o.c[c + 4], o.c[c + 5], o.c[c + 6], o.c[c + 7]]; this.v(o.p[k * 3], o.p[k * 3 + 1], o.p[k * 3 + 2], s(nn), s(nn >>> 10), s(nn >>> 20)); } for (const q of o.i) this.i.push(q + base); this.col = kc; this.mt = km; if (tf) this.pop(); return this; }
  build() {
    const n = this.count, buf = new ArrayBuffer(n * STRIDE), f = new Float32Array(buf), u = new Uint32Array(buf), b = new Uint8Array(buf); const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let k = 0; k < n; k++) { const o = k * 6; for (let a = 0; a < 3; a++) { const q = this.p[k * 3 + a]; f[o + a] = q; if (q < mn[a]) mn[a] = q; if (q > mx[a]) mx[a] = q; } u[o + 3] = this.n[k]; for (let a = 0; a < 8; a++) b[k * STRIDE + 16 + a] = this.c[k * 8 + a]; }
    return { vb: buf, ib: n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), n: this.i.length, verts: n, min: mn, max: mx };
  }
}

const area2 = (p) => { let a = 0; for (let k = 0, n = p.length; k < n; k++) { const q = p[(k + 1) % n]; a += p[k][0] * q[1] - q[0] * p[k][1]; } return a; };

// Ear-clipping triangulation with optional holes (bridged into the outline).
function triangulate(outer, holes) {
  let v = outer.slice(); if (area2(v) < 0) v.reverse();
  if (holes && holes.length) {
    const hs = holes.map((h) => (area2(h) > 0 ? h.slice().reverse() : h.slice())).sort((a, b) => Math.max(...b.map((q) => q[0])) - Math.max(...a.map((q) => q[0])));
    for (const h of hs) { let hi = 0; for (let k = 1; k < h.length; k++) if (h[k][0] > h[hi][0]) hi = k; const p = h[hi]; let best = -1, bd = 1e18; for (let k = 0; k < v.length; k++) { const d = (v[k][0] - p[0]) ** 2 + (v[k][1] - p[1]) ** 2; if (d < bd && visible(p, v[k], v, k)) { bd = d; best = k; } } if (best < 0) continue; const ring = h.slice(hi).concat(h.slice(0, hi + 1)); v = v.slice(0, best + 1).concat(ring, v.slice(best)); }
  }
  const n = v.length, idx = Array.from({ length: n }, (_, k) => k), t = []; let guard = n * 3;
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (idx.length > 3 && guard-- > 0) {
    let cut = false;
    for (let k = 0; k < idx.length; k++) {
      const L = idx.length, i0 = idx[(k + L - 1) % L], i1 = idx[k], i2 = idx[(k + 1) % L], a = v[i0], b = v[i1], c = v[i2]; if (cr(a, b, c) <= 1e-9) continue; let ok = true;
      for (let q = 0; q < L; q++) { const j = idx[q]; if (j === i0 || j === i1 || j === i2) continue; const p = v[j]; if ((p[0] === a[0] && p[1] === a[1]) || (p[0] === b[0] && p[1] === b[1]) || (p[0] === c[0] && p[1] === c[1])) continue; if (cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0) { ok = false; break; } }
      if (ok) { t.push(i0, i1, i2); idx.splice(k, 1); cut = true; break; }
    }
    if (!cut) { let bk = 0, ba = 1e18; for (let k = 0; k < idx.length; k++) { const L = idx.length, q = Math.abs(cr(v[idx[(k + L - 1) % L]], v[idx[k]], v[idx[(k + 1) % L]])); if (q < ba) { ba = q; bk = k; } } if (ba > 1e-6) { const L = idx.length; t.push(idx[(bk + L - 1) % L], idx[bk], idx[(bk + 1) % L]); } idx.splice(bk, 1); }
  }
  if (idx.length === 3) t.push(...idx); return { v, t };
}
function visible(p, q, v, skip) { for (let k = 0, n = v.length; k < n; k++) { const j = (k + 1) % n; if (k === skip || j === skip) continue; const a = v[k], b = v[j]; const d1 = (q[0] - p[0]) * (a[1] - p[1]) - (q[1] - p[1]) * (a[0] - p[0]), d2 = (q[0] - p[0]) * (b[1] - p[1]) - (q[1] - p[1]) * (b[0] - p[0]), d3 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), d4 = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); if (d1 * d2 < 0 && d3 * d4 < 0) return false; } return true; }

$0 = { STRIDE: STRIDE, hex: hex, Mesh: Mesh, area2: area2, triangulate: triangulate }; __reg["src/core/mesh.js"] = $0;
}
// ---- src/world/bvh.js
{

// Bounding volume hierarchy over a triangle mesh: ray and sphere queries. Built inside the worker.
function buildBVH(pos, idx) { // pos: Float32Array xyz, idx: triangle indices
  const n = idx.length / 3, cen = new Float32Array(n * 3), bb = new Float32Array(n * 6); for (let t = 0; t < n; t++) { let a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k] * 3; for (let c = 0; c < 3; c++) { const q = pos[v + c]; if (q < a[c]) a[c] = q; if (q > a[c + 3]) a[c + 3] = q; } } bb.set(a, t * 6); for (let c = 0; c < 3; c++) cen[t * 3 + c] = (a[c] + a[c + 3]) / 2; }
  const ord = new Uint32Array(n); for (let i = 0; i < n; i++) ord[i] = i; const nodes = [], meta = []; const rec = (s, e) => { const id = nodes.length / 6; const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = s; i < e; i++) { const o = ord[i] * 6; for (let c = 0; c < 3; c++) { if (bb[o + c] < b[c]) b[c] = bb[o + c]; if (bb[o + c + 3] > b[c + 3]) b[c + 3] = bb[o + c + 3]; } } nodes.push(...b); meta.push(0, 0); if (e - s <= 6) { meta[id * 2] = s; meta[id * 2 + 1] = e - s; return id; } const d = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], ax = d[0] > d[1] && d[0] > d[2] ? 0 : d[1] > d[2] ? 1 : 2; const mid = (s + e) >> 1; nth(ord, cen, ax, s, e - 1, mid); rec(s, mid); meta[id * 2] = rec(mid, e); meta[id * 2 + 1] = 0; return id; }; if (n) rec(0, n);
  const T = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = idx[ord[i] * 3 + k] * 3; T[i * 9 + k * 3] = pos[v]; T[i * 9 + k * 3 + 1] = pos[v + 1]; T[i * 9 + k * 3 + 2] = pos[v + 2]; } return { nodes: Float32Array.from(nodes), meta: Uint32Array.from(meta), T };
}
function nth(o, c, ax, l, r, k) { while (l < r) { const p = c[o[(l + r) >> 1] * 3 + ax]; let i = l, j = r; while (i <= j) { while (c[o[i] * 3 + ax] < p) i++; while (c[o[j] * 3 + ax] > p) j--; if (i <= j) { const t = o[i]; o[i] = o[j]; o[j] = t; i++; j--; } } if (k <= j) r = j; else if (k >= i) l = i; else return; } }
const st = new Uint32Array(128);
function rayBVH(B, o, d, tMax) { // returns {t, n} in local space or null
  const N = B.nodes, M = B.meta, T = B.T; if (!M.length) return null; const ix = 1 / (d[0] || 1e-12), iy = 1 / (d[1] || 1e-12), iz = 1 / (d[2] || 1e-12); let sp = 0, best = tMax, bi = -1; st[sp++] = 0;
  while (sp) { const id = st[--sp], q = id * 6; const a = (N[q] - o[0]) * ix, b = (N[q + 3] - o[0]) * ix, c = (N[q + 1] - o[1]) * iy, e = (N[q + 4] - o[1]) * iy, f = (N[q + 2] - o[2]) * iz, g = (N[q + 5] - o[2]) * iz; const t0 = Math.max(Math.min(a, b), Math.min(c, e), Math.min(f, g), 0), t1 = Math.min(Math.max(a, b), Math.max(c, e), Math.max(f, g), best); if (t0 > t1) continue; const cnt = M[id * 2 + 1]; if (!cnt) { st[sp++] = M[id * 2]; st[sp++] = id + 1; continue; }
    for (let i = M[id * 2]; i < M[id * 2] + cnt; i++) { const v = i * 9, e1x = T[v + 3] - T[v], e1y = T[v + 4] - T[v + 1], e1z = T[v + 5] - T[v + 2], e2x = T[v + 6] - T[v], e2y = T[v + 7] - T[v + 1], e2z = T[v + 8] - T[v + 2]; const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-10) continue; const inv = 1 / det, tx = o[0] - T[v], ty = o[1] - T[v + 1], tz = o[2] - T[v + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, w = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (w < 0 || u + w > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 0 && t < best) { best = t; bi = v; } } }
  if (bi < 0) return null; const e1 = [T[bi + 3] - T[bi], T[bi + 4] - T[bi + 1], T[bi + 5] - T[bi + 2]], e2 = [T[bi + 6] - T[bi], T[bi + 7] - T[bi + 1], T[bi + 8] - T[bi + 2]]; let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n) || 1; n = n.map((x) => x / l); if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0) n = n.map((x) => -x); return { t: best, n };
}
// Pushes a sphere out of the mesh. Returns accumulated correction or null.
function sphereBVH(B, p, r, out) {
  const N = B.nodes, M = B.meta, T = B.T; if (!M.length) return null; let hit = false; const c = p.slice(); for (let pass = 0; pass < 3; pass++) { let sp = 0, bd = r, bx = 0, by = 0, bz = 0, any = false; st[sp++] = 0; while (sp) { const id = st[--sp], q = id * 6; const dx = Math.max(N[q] - c[0], 0, c[0] - N[q + 3]), dy = Math.max(N[q + 1] - c[1], 0, c[1] - N[q + 4]), dz = Math.max(N[q + 2] - c[2], 0, c[2] - N[q + 5]); if (dx * dx + dy * dy + dz * dz > bd * bd) continue; const cnt = M[id * 2 + 1]; if (!cnt) { st[sp++] = M[id * 2]; st[sp++] = id + 1; continue; } for (let i = M[id * 2]; i < M[id * 2] + cnt; i++) { closest(T, i * 9, c); const ex = c[0] - cp[0], ey = c[1] - cp[1], ez = c[2] - cp[2], l = Math.hypot(ex, ey, ez); if (l < bd) { bd = l; const k = l > 1e-5 ? 1 / l : 0; bx = ex * k; by = l > 1e-5 ? ey * k : 1; bz = ez * k; any = true; } } }
    if (!any) break; hit = true; const m = r - bd + 1e-4; c[0] += bx * m; c[1] += by * m; c[2] += bz * m; }
  if (!hit) return null; return [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
}
const cp = [0, 0, 0];
function closest(T, v, p) { const ax = T[v], ay = T[v + 1], az = T[v + 2], abx = T[v + 3] - ax, aby = T[v + 4] - ay, abz = T[v + 5] - az, acx = T[v + 6] - ax, acy = T[v + 7] - ay, acz = T[v + 8] - az, apx = p[0] - ax, apy = p[1] - ay, apz = p[2] - az; const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; const S = (x, y, z) => { cp[0] = x; cp[1] = y; cp[2] = z; }; if (d1 <= 0 && d2 <= 0) return S(ax, ay, az); const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return S(ax + abx, ay + aby, az + abz); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const t = d1 / (d1 - d3); return S(ax + abx * t, ay + aby * t, az + abz * t); } const cx = apx - acx, cy = apy - acy, cz = apz - acz, d5 = abx * cx + aby * cy + abz * cz, d6 = acx * cx + acy * cy + acz * cz; if (d6 >= 0 && d5 <= d6) return S(ax + acx, ay + acy, az + acz); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const t = d2 / (d2 - d6); return S(ax + acx * t, ay + acy * t, az + acz * t); } const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const t = (d4 - d3) / (d4 - d3 + (d5 - d6)); return S(ax + abx + (acx - abx) * t, ay + aby + (acy - aby) * t, az + abz + (acz - abz) * t); } const k = 1 / (va + vb + vc), u = vb * k, w = vc * k; S(ax + abx * u + acx * w, ay + aby * u + acy * w, az + abz * u + acz * w); }

$1 = { buildBVH: buildBVH, rayBVH: rayBVH, sphereBVH: sphereBVH }; __reg["src/world/bvh.js"] = $1;
}
// ---- src/glsl/common.js
{

// Shared GLSL. World space is camera-relative in shaders: positions are (world - camera), axes east/up/south.
const FRAME_FIELDS = [
  ['uViewProj', 16], ['uInvViewProj', 16], ['uViewProjNJ', 16], ['uPrevViewProj', 16], ['uView', 16], ['uShadowMat', 64],
  ['uCam', 4], ['uCamDelta', 4], ['uSun', 4], ['uSunCol', 4], ['uMoon', 4], ['uRes', 4], ['uProjInfo', 4], ['uJitter', 4],
  ['uCascade', 4], ['uWeather', 4], ['uWind', 4], ['uMisc', 4], ['uHero', 4], ['uSH', 36],
  ['uMisc2', 4], ['uCut', 96], ['uRoom', 288], ['uPal', 144],
];

const FRAME = `
#ifndef PI
#define PI 3.14159265359
#endif
#ifndef sat
#define sat(x) clamp(x,0.,1.)
#endif
layout(std140) uniform Frame{
  mat4 uViewProj,uInvViewProj,uViewProjNJ,uPrevViewProj,uView; mat4 uShadowMat[4];
  vec4 uCam;       // camera world position, time (s)
  vec4 uCamDelta;  // camera movement since last frame, dt
  vec4 uSun;       // direction to key light (sun or moon), 1 = sun is key
  vec4 uSunCol;    // key light illuminance at the ground, night factor 0..1
  vec4 uMoon;      // direction to moon, moon brightness
  vec4 uRes;       // render size, inverse size
  vec4 uProjInfo;  // near, tan(fovx/2), tan(fovy/2), frame index
  vec4 uJitter;    // sub-pixel jitter in ndc, previous jitter
  vec4 uCascade;   // cascade radii
  vec4 uWeather;   // wetness, cloud cover, haze extinction per metre, rain
  vec4 uWind;      // cloud offset xz (m), wind strength, storm
  vec4 uMisc;      // exposure, lightning flash, hour, lamps on 0..1
  vec4 uHero;      // hero position relative to camera, radius
  vec4 uSH[9];     // light in the shade from six sides (+x -x +y -y +z -z), read it with shIrr()
  vec4 uMisc2;     // rooms in use, ground holes in use, camera is underground 0..1, spare
  vec4 uCut[24];   // ground holes: centre xz (camera-relative), half sizes | cos, sin of yaw, spare
  vec4 uRoom[72];  // rooms: centre (camera-relative), cos yaw | half sizes, sin yaw | ambient colour, share of real sky
  vec4 uPal[36];   // the colour script for this moment, see the names below (render/palette.js writes it)
};
#define P_AWAY(i) uPal[i].rgb       // sky away from the sun, 0 horizon .. 4 overhead
#define P_SUNW(i) uPal[5+(i)].rgb   // sky towards the sun
#define P_GLOWT uPal[10]  // glow close round the sun
#define P_GLOWW uPal[11]  // wide glow
#define P_ARCH uPal[12]   // twilight arch over the sun's place on the horizon
#define P_BELT uPal[13]   // rose belt opposite the sun
#define P_DECK(i) uPal[14+(i)] // closed cloud: horizon, half way, overhead; w: amount, relief, coolness
#define P_LIT uPal[17]    // cloud colours: lit, body, shade, base, rim
#define P_BODY uPal[18]
#define P_SHADE uPal[19]
#define P_BASE uPal[20]
#define P_RIM uPal[21]
#define P_HIGH uPal[22]   // thin high cloud, w cirrus amount
#define P_FOGN uPal[23]   // near haze, w sun-side share
#define P_FOGF uPal[24]   // far haze, w mackerel amount
#define P_EDGE uPal[25]   // warm line where light meets shade, w strength
#define P_WATD uPal[26]   // deep water, w moonlit 0..1
#define P_WATS uPal[27]   // shallow water, w shaft strength
#define P_A uPal[28]      // exposure, stars, sun-side power, sun height (radians)
#define P_SUN0 uPal[29]   // true direction to the sun even below the horizon, w sun disc brightness
#define P_B uPal[30]      // sidereal angle, cumulus amount, tower amount, cloud clock (s)
#define P_KEYC uPal[31]   // key light as it shows on white, w strength
#define P_LAMP uPal[32]   // street-glow colour, w city glow in the sky
#define P_C uPal[33]      // day 0..1, cloud base (m), darkness of cloud shadows, ground mist per metre
#define P_METEOR uPal[34] // shooting star: direction, progress (0 = none)
`;

const UTIL = `
#define TB -.55
#ifndef PI
#define PI 3.14159265359
#endif
#ifndef sat
#define sat(x) clamp(x,0.,1.)
#endif
vec2 octEnc(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 o=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return o*.5+.5;}
vec3 octDec(vec2 e){e=e*2.-1.;vec3 n=vec3(e.x,1.-abs(e.x)-abs(e.y),e.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return normalize(n);}
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 hash32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 hash33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
// Film curve: straight up to .72, soft shoulder that keeps the hue, then towards white (twin of invTone in render/palette.js)
vec3 filmCurve(vec3 c){float p=max(c.r,max(c.g,c.b));if(p<=.72)return c;float q=1.-.0784/(p+.28-.72);c*=q/p;return mix(c,vec3(q),1.-1./(.13*max(p-q,0.)+1.));}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
mat3 basisOf(vec3 n){float s=n.z>=0.?1.:-1.;float a=-1./(s+n.z);float b=n.x*n.y*a;return mat3(vec3(1.+s*n.x*n.x*a,s*b,-s*n.x),vec3(b,s+n.y*n.y*a,-n.y),n);}
vec3 qrot(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
`;

const SHLOOK = `
// light in the shade arriving from direction n (irradiance: divide by PI for a white surface)
vec3 shIrr(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?uSH[0].rgb:uSH[1].rgb)+q.y*(n.y>0.?uSH[2].rgb:uSH[3].rgb)+q.z*(n.z>0.?uSH[4].rgb:uSH[5].rgb);}`;

// Interiors are boxes: inside one, sky light gives way to the room's own light and its lamps stay in.
const ROOMS = `
bool inRoom(int i,vec3 P,float pad){vec4 a=uRoom[i*3],b=uRoom[i*3+1];vec3 d=P-a.xyz;vec3 l=vec3(d.x*a.w-d.z*b.w,d.y,d.x*b.w+d.z*a.w);vec3 e=abs(l)-b.xyz;return max(e.x,max(e.y,e.z))<pad;}
int roomAt(vec3 P){int n=int(uMisc2.x),r=-1;float bv=1e12;for(int i=0;i<24;i++){if(i>=n)break;if(inRoom(i,P,0.)){vec3 h=uRoom[i*3+1].xyz;float v=h.x*h.y*h.z;if(v<bv){bv=v;r=i;}}}return r;}
`;
// Holes in the street for stairs going down. p is camera-relative xz.
const CUTS = `
bool inCut(vec2 p){int n=int(uMisc2.y);for(int i=0;i<12;i++){if(i>=n)break;vec4 a=uCut[i*2],b=uCut[i*2+1];vec2 d=p-a.xy;vec2 l=vec2(d.x*b.x-d.y*b.y,d.x*b.y+d.y*b.x);if(abs(l.x)<a.z&&abs(l.y)<a.w)return true;}return false;}
`;

const VIEW = `
float viewZ(float d){return uProjInfo.x/max(d,1e-8);}
vec3 viewRay(vec2 uv){vec2 n=uv*2.-1.-uJitter.xy;return vec3(uView[0][0],uView[1][0],uView[2][0])*(n.x*uProjInfo.y)+vec3(uView[0][1],uView[1][1],uView[2][1])*(n.y*uProjInfo.z)-vec3(uView[0][2],uView[1][2],uView[2][2]);}
vec3 posAt(vec2 uv,float d){return viewRay(uv)*viewZ(d);}
float noiseT(vec2 px){return fract(ign(px)+uProjInfo.w*.61803398875);}
`;

// G-buffer outputs. Every opaque material ends in putSurf().
const GOUT = `
layout(location=0) out vec4 g0; // sqrt(albedo), occlusion
layout(location=1) out vec4 g1; // octahedral normal, roughness, kind/3
layout(location=2) out vec4 g2; // metalness, emissive (log), translucency, sun shadow hint
layout(location=3) out vec2 g3; // screen velocity (100 = static)
// kind: 0 painted world, 1 character (aux 0 cloth, .33 skin, .66 hair, 1 eyes and lines; aux .2 = shiny vehicle paint), 2 water, 3 foliage
// set gCrisp=1. before putSurf() for lettering and other fine detail that the painterly filter must leave alone
float gCrisp=0.;
void putSurf(vec3 alb,vec3 n,float rough,float metal,float ao,float emis,float kind,float aux,vec2 vel){
  g0=vec4(sqrt(sat(alb)),ao);g1=vec4(octEnc(n),clamp(rough,.02,1.),kind/3.);g2=vec4(metal,log2(1.+max(emis,0.))/7.,aux,1.-gCrisp);g3=vel;}
`;

// Physically based sky (single + multiple scattering), distances in km.
const ATMOS = `
const float Rg=6360.,Rt=6460.;
void media(float h,float haze,out vec3 sR,out vec3 sM,out vec3 ext){
  float dR=exp(-h/8.),dM=exp(-h/.95),oz=max(0.,1.-abs(h-25.)/15.);
  sR=vec3(5.802,13.558,33.1)*1e-3*dR;float b=haze*1000.;
  sM=b*vec3(.93,.97,1.0)*dM+vec3(1.1e-3)*exp(-h/1.8);
  ext=sR+sM+b*vec3(.045,.075,.135)*dM+vec3(.650,1.881,.085)*1e-3*oz;}
float raySphere(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r;if(c>0.&&b>0.)return -1.;float q=b*b-c;if(q<0.)return -1.;return q>b*b?-b+sqrt(q):-b-sqrt(q);}
float phR(float c){return .0596831*(1.+c*c);}
float phM(float c){float g=.78;float a=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);g=.35;float b=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5);return .0795775*mix(b,a,.55);}
`;

const SKYLOOK = `
uniform sampler2D tSkyView;
// azimuth is measured from the true sun; latitude is square-root spaced around the horizon
vec2 skyUV(vec3 d){float l=asin(clamp(d.y,-1.,1.));vec2 sh=normalize(P_SUN0.xz+vec2(1e-5,0.));vec2 dh=normalize(d.xz+vec2(1e-6,0.));float az=acos(clamp(dot(sh,dh),-1.,1.));
  return vec2(az/PI,.5+.5*sign(l)*sqrt(abs(l)/(PI*.5)));}
vec3 skyLut(vec3 d){return texture(tSkyView,skyUV(d)).rgb;}
// Aerial perspective in hue: the first haze is the cool colour of shaded air, far haze turns into the horizon itself.
float hazeDepth(float y0,vec3 dir,float t){float H=620.;float b=uWeather.z;float a=max(y0,0.)/H,k=dir.y*t/H;float e=exp(-a);float f=abs(k)<1e-3?1.-k*.5:(1.-exp(-k))/k;return b*t*e*min(f,30.);}
vec3 fogColor(vec3 dir){vec3 d=dir;d.y=max(abs(d.y)*.35,.012);return skyLut(normalize(d));}
// thin mist lying on water and streets early in the day, about nine metres deep, in slow drifting banks
float mistDepth(vec3 P,vec3 dir,float t){if(P_C.w*t<.004)return 0.;const float H=9.;float a=max(uCam.y+3.,0.)/H,k=dir.y*t/H;float f=abs(k)<1e-3?1.-k*.5:(1.-exp(-k))/k;vec2 q=(P.xz*.6+uCam.xz)/170.+vec2(uCam.w*.006,uCam.w*.002);float n=vnoise(q)*.65+vnoise(q*2.7+3.)*.35;return P_C.w*t*exp(-a)*min(f,60.)*smoothstep(.22,.80,n)*1.5;}
vec4 fogMix(vec3 P){float t=length(P);vec3 d=P/max(t,1e-3);float o=hazeDepth(uCam.y,d,t);float T=exp(-o);vec2 sh=normalize(P_SUN0.xz+vec2(1e-5,0.));float s=pow(sat(.5+.5*dot(d.xz,sh)),3.);
  // with a low sun far things stay readable as violet shapes in front of the bright sky
  vec3 fc=fogColor(d);float low=smoothstep(.42,.05,P_A.w)*(1.-P_DECK(0).w);vec3 near=mix(P_FOGN.rgb,P_FOGF.rgb,s*P_FOGN.w);vec3 far=mix(fc,mix(P_FOGF.rgb,fc,.55),.8);far=mix(far,near,.46*low);
  vec3 c=mix(near,far,smoothstep(.10,.85,1.-T));float m=1.-exp(-min(mistDepth(P,d,t),3.));vec3 mc=mix(fc,P_FOGF.rgb,.35)*1.03;return vec4(mix(c*(1.-T),mc,m)/max(1.-T*(1.-m),1e-4),1.-T*(1.-m));}
vec4 fogAt(vec3 P){vec4 f=fogMix(P);return vec4(f.rgb*f.a,1.-f.a);}
vec3 applyFog(vec3 c,vec3 P){if(dot(P,P)*(uWeather.z+P_C.w)*(uWeather.z+P_C.w)<9e-6)return c;vec4 f=fogMix(P);
  // warm light travels further than cool light, so bright things far away stay warm while their shade turns blue
  vec3 T=pow(vec3(1.-f.a),vec3(.86,1.,1.18));return c*T+f.rgb*(1.-T);}
`;

const CLOUDSHADOW = `
uniform sampler2D tCloudMap; // where clouds hide the sun, 18 km across, camera in the middle
float cloudShadow(vec3 wp){if(P_C.z<.01)return 1.;vec2 q=wp.xz-uCam.xz-uSun.xz/max(uSun.y,.16)*wp.y;vec2 u=q/18000.+.5;vec2 e=abs(u-.5);float f=smoothstep(.5,.42,max(e.x,e.y));return 1.-texture(tCloudMap,u).r*P_C.z*f;}
`;

const SHADOW = `
#ifndef SHTAPS
#define SHTAPS 9
#endif
uniform sampler2DArrayShadow tShadow;
const vec2 VOG[12]=vec2[12](vec2(.2041,0.),vec2(-.2607,.2388),vec2(.0399,-.4547),vec2(.3286,.4288),vec2(-.6035,-.1068),vec2(.5715,-.3636),vec2(-.1911,.7112),vec2(-.3587,-.7051),vec2(.7831,.2875),vec2(-.8181,.3525),vec2(.3843,-.8544),vec2(.3183,.9266));
// share of the sun reaching a surface point, before the edge is drawn. pen: how wide the half shadow is there, in metres
float sunSoft(vec3 P,vec3 N,float nz,float pen){
  float ndl=sat(dot(N,uSun.xyz));
  for(int i=0;i<4;i++){
    float tx=uCascade[i]*2./2048.;vec3 q=P+N*tx*(1.2+2.2*(1.-ndl))+uSun.xyz*tx*.6;
    vec3 s=(uShadowMat[i]*vec4(q,1.)).xyz;vec2 e=abs(s.xy-.5);
    if(max(e.x,e.y)<.488&&s.z<1.&&s.z>0.){
      float a=nz*6.2831853,c=cos(a),n=sin(a);mat2 R=mat2(c,n,-n,c);float r=clamp(pen*.5/uCascade[i],(i==0?3.2:i==1?2.4:1.7)/2048.,(i==0?26.:i==1?8.:2.6)/2048.),v=0.,bz=(i<2?.00005:.00012)*(1.+r*2048.*.22);
      for(int k=0;k<SHTAPS;k++)v+=texture(tShadow,vec4(s.xy+R*VOG[k]*r,float(i),s.z-bz));
      v/=float(SHTAPS);
      if(i==3){float f=smoothstep(.40,.488,max(e.x,e.y));v=mix(v,1.,f);}
      return v;}
  }
  return 1.;}
float sunShadow(vec3 P,vec3 N,float nz){return sunSoft(P,N,nz,.08);}
// x: light with a clean edge, y: how close the point is to that edge (1 on it), for the glowing border
vec2 sunEdge(vec3 P,vec3 N,float nz,float pen){float v=sunSoft(P,N,nz,pen),s=smoothstep(.05,.42,pen);return vec2(smoothstep(mix(.22,.05,s),mix(.72,.95,s),v),4.*v*(1.-v)*smoothstep(.30,.70,v)*mix(1.5,.7,s));}
// one tap anywhere in the air: 1 in the sun
float sunTap(vec3 P){for(int i=0;i<4;i++){vec3 s=(uShadowMat[i]*vec4(P,1.)).xyz;vec2 e=abs(s.xy-.5);if(max(e.x,e.y)<.49&&s.z<1.&&s.z>0.)return texture(tShadow,vec4(s.xy,float(i),s.z-.0004));}return 1.;}
`;

const BRDF = `
float D_GGX(float a2,float nh){float d=(nh*a2-nh)*nh+1.;return a2/(PI*d*d+1e-7);}
float V_Smith(float a2,float nv,float nl){float a=sqrt(a2);return .5/mix(2.*nl*nv,nl+nv,a);}
vec3 F_Sch(vec3 f0,float u){float f=pow(1.-u,5.);return f+f0*(1.-f);}
vec3 envBRDF(vec3 f0,float r,float nv){vec4 c0=vec4(-1.,-.0275,-.572,.022),c1=vec4(1.,.0425,1.04,-.04);vec4 q=r*c0+c1;float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a+q.zw;return f0*ab.x+ab.y;}
vec3 specD(vec3 N,vec3 V,vec3 L,float rough,vec3 f0){vec3 H=normalize(V+L);float nl=sat(dot(N,L)),nv=max(dot(N,V),1e-3),nh=sat(dot(N,H)),vh=sat(dot(V,H));float a=max(rough*rough,.0025);float a2=a*a;return D_GGX(a2,nh)*V_Smith(a2,nv,max(nl,1e-3))*F_Sch(f0,vh)*nl;}
`;

$2 = { FRAME_FIELDS: FRAME_FIELDS, FRAME: FRAME, UTIL: UTIL, SHLOOK: SHLOOK, ROOMS: ROOMS, CUTS: CUTS, VIEW: VIEW, GOUT: GOUT, ATMOS: ATMOS, SKYLOOK: SKYLOOK, CLOUDSHADOW: CLOUDSHADOW, SHADOW: SHADOW, BRDF: BRDF }; __reg["src/glsl/common.js"] = $2;
}
// ---- src/glsl/bake.js
{
const UTIL = $2.UTIL;
// Procedural texture painting. Everything here runs once at load to fill texture arrays.

const PI = '\n#ifndef PI\n#define PI 3.14159265359\n#endif\n#ifndef sat\n#define sat(x) clamp(x,0.,1.)\n#endif\n';

// Periodic noise so every material tiles
const PER = PI + UTIL + `
float pn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 #define PH(o) hash12(mod(i+o,n)+vec2(uSeed*3.7,uSeed*1.3))
 return mix(mix(PH(vec2(0)),PH(vec2(1,0)),f.x),mix(PH(vec2(0,1)),PH(vec2(1,1)),f.x),f.y);}
float pf(vec2 u,float n,int o){float a=.5,s=0.,t=0.;for(int i=0;i<o;i++){s+=a*pn(u*n+float(i)*3.1,n);t+=a;n*=2.;a*=.52;}return s/t;}
vec3 pv(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,n);vec2 q=g+hash22(c+uSeed)*.9+.05-f;float d=dot(q,q);if(d<a){b=a;a=d;id=hash12(c*1.7+uSeed);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
`;

// ------------------------------------------------------------------ general materials (tileable, u in 0..1)
const MAT_IDS = { PAINT: 0, PLASTER: 1, CONCRETE: 2, BRICK: 3, MARBLE: 4, SANDSTONE: 5, ASPHALT: 6, PAVER: 7, GRASS: 8, DIRT: 9, STEEL: 10, TIN: 11, ROOFGREY: 12, ROOFRED: 13, ROOFDARK: 14, ROOFLIME: 15, CLAYTILE: 16, WOOD: 17, GLASS: 18, BALLAST: 19, MUD: 20, GHAT: 21, TERRACOTTA: 22, FABRIC: 23, BARK: 24, RUBBER: 25, GRILLE: 26, CARBON: 27, BRUSHED: 28, HEXWEAVE: 29, LITTER: 30, SAND: 31 };
// metres covered by one repeat of each material
const MAT_SCALE = [3, 4, 5, 2.4, 6, 5, 7, 3.2, 6, 6, 4, 3, 9, 9, 9, 9, 2.4, 2.4, 4, 4, 7, 4, 2.2, 2, 1.2, 1, .5, .12, .6, .10, 5, 6];

const MAT_FS = `uniform float uSeed;uniform int uId;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;
` + PER + `
void main(){vec2 u=vUv;float h=.5,ro=.9,me=0.;vec3 a=vec3(1);float n=pf(u,4.,6),f=pf(u,32.,4),g=pf(u,90.,2);
 if(uId==0){h=.5+.04*f;a=vec3(.97+.05*n);ro=.48+.12*n;}
 else if(uId==1){float c=pv(u+.02*vec2(n,f),5.).y-pv(u+.02*vec2(n,f),5.).x;float cr=smoothstep(.02,.0,c)*smoothstep(.45,.75,n);h=.55+.25*f*g+.12*n-cr*.5;a=vec3(.93)*(.84+.22*n)*(1.-cr*.5);a*=mix(vec3(1.),vec3(.92,.90,.84),smoothstep(.45,.75,pf(u+.3,3.,5)));ro=.93;}
 else if(uId==2){vec2 q=u*vec2(4.,2.);float l=min(abs(fract(q.x)-.5),abs(fract(q.y)-.5));float j=smoothstep(.485,.5,.5-0.*l)*0.;vec2 e=abs(fract(q)-.5);j=smoothstep(.488,.497,max(e.x,e.y));float pr=smoothstep(.72,.8,pn(u*70.,70.))*.5;h=.6+.12*n+.1*g-j*.35-pr*.35;a=vec3(.60,.585,.55)*(.72+.5*n)*(1.-j*.35)*(1.-pr*.35);ro=.88;}
 else if(uId==3){vec2 q=u*vec2(10.,32.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 c=floor(q),e=fract(q);vec2 cw=vec2(mod(c.x,10.),c.y);float m=smoothstep(0.,.045,min(e.x,1.-e.x))*smoothstep(0.,.14,min(e.y,1.-e.y));vec3 k=hash32(cw+uSeed);h=mix(.25,.62+.18*k.x+.15*f,m);a=mix(vec3(.62,.58,.52)*(.8+.3*f),mix(vec3(.50,.19,.12),vec3(.68,.33,.21),k.y)*(.75+.35*f)*(.85+.3*k.z),m);ro=.9;}
 else if(uId==4){vec2 w=u+.06*vec2(pf(u,3.,5),pf(u+.5,3.,5));float v=abs(pn(w*5.,5.)-.5)*2.;v=pow(1.-v,9.);float v2=pow(1.-abs(pf(w+.2,7.,5)-.5)*2.,14.);vec2 q=u*vec2(3.,6.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=abs(fract(q)-.5);float j=smoothstep(.493,.4995,max(e.x*.5+.25,e.y));float id=hash12(mod(floor(q),vec2(3.,6.))+uSeed);h=.7-j*.16+.02*n;a=vec3(.93,.915,.88)*(.965+.05*id)-.05*v*vec3(1.,.95,.9)-.06*v2;a*=1.-j*.13;a*=mix(1.,.90,smoothstep(.5,.8,n));ro=.34+.22*n;}
 else if(uId==5){vec2 q=u*vec2(3.,8.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=abs(fract(q)-.5);float j=smoothstep(.475,.497,max(e.x*.38+.31,e.y));float id=hash12(mod(floor(q),vec2(3.,8.))+uSeed);h=.65+.15*f-j*.4;a=mix(vec3(.72,.60,.42),vec3(.62,.50,.36),id)*(.8+.35*n)*(1.-j*.35);ro=.9;}
 else if(uId==6){vec2 w=u+.05*vec2(pf(u+.3,5.,3),pf(u+.7,5.,3));float s=pf(w,3.,3),d=pn(w*18.,18.),e=pn(w*11.+.4,11.);float z=.5*smoothstep(.44,.48,s)+.5*smoothstep(.55,.59,s);h=.5+.05*z+.03*g;a=mix(vec3(.128,.120,.142),vec3(.186,.176,.184),z);a*=1.+.09*smoothstep(.66,.72,d)-.10*smoothstep(.70,.76,e);a+=.012*(g-.5);ro=.86-.06*z;}
 else if(uId==7){vec2 q=u*8.,c=floor(q),e=fract(q);vec3 k=hash32(mod(c,8.)+uSeed);vec2 m=min(e,1.-e);float j=1.-smoothstep(.018,.045,min(m.x,m.y));float s=pf(u+.04*vec2(n,f),3.,3);float z=smoothstep(.45,.49,s);h=.6+.05*k.x-j*.3;a=mix(vec3(.335,.310,.320),vec3(.455,.420,.385),.35+.45*z+.35*(k.x-.5));a=mix(a,vec3(.30,.275,.29),step(.90,k.z)*.7);a*=1.+.10*smoothstep(.10,.05,m.x)*step(e.x,.5)-.07*smoothstep(.10,.05,m.y)*step(.5,e.y);a*=1.-j*.38;ro=.88;}
 else if(uId==8){vec2 w=u+.05*vec2(pf(u+.2,6.,3),pf(u+.6,6.,3));vec3 v=pv(vec2(w.x,w.y+w.x)+.05*vec2(f,g),44.),v2=pv(w+.06*vec2(g,f)+.37,23.);float s=pf(w,4.,3);float z=.5*smoothstep(.42,.47,s)+.5*smoothstep(.55,.60,s);a=mix(mix(vec3(.058,.112,.050),vec3(.112,.186,.050),smoothstep(0.,.5,z)),vec3(.190,.255,.066),smoothstep(.5,1.,z));float t=smoothstep(.40,.30,v.x)*step(.62,v.z),t2=smoothstep(.36,.28,v2.x)*step(.70,v2.z);a=mix(a,a*1.25+vec3(.010,.012,0.),t*.6);a=mix(a,a*.74,t2*.5);a=mix(a,vec3(.36,.31,.13),smoothstep(.62,.66,pf(u+.4,5.,3))*.45);h=.45+.2*t-.15*t2;ro=.96;}
 else if(uId==9){vec2 w=u+.06*vec2(pf(u+.2,5.,3),pf(u+.6,5.,3));float s=pf(w,3.,3);float z=.5*smoothstep(.43,.47,s)+.5*smoothstep(.55,.59,s);a=mix(vec3(.268,.208,.178),vec3(.420,.330,.232),z);vec3 v=pv(u,17.);float p=smoothstep(.20,.15,v.x)*step(.80,v.z);a=mix(a,vec3(.50,.45,.40),p*.7);a*=1.-.10*smoothstep(.68,.74,pn(w*13.,13.))+.07*smoothstep(.68,.74,pn(w*16.+.5,16.));h=.5+.08*z+.12*p;ro=.96;}
 else if(uId==10){float r=smoothstep(.60,.76,pf(u,6.,6));float r2=smoothstep(.55,.62,pf(u+.4,14.,4))*r;vec2 e=abs(fract(u*4.)-.5);h=.55+.05*f-r2*.12;a=mix(vec3(.86),mix(vec3(.42,.22,.12),vec3(.24,.13,.09),f),r*.75);a*=.86+.22*n;ro=mix(.46,.92,r);me=.0;}
 else if(uId==11){float w=sin(u.x*6.28318*20.);h=.5+.42*w;float r=smoothstep(.42,.70,pf(u*vec2(1.,1.),5.,6));float j=smoothstep(.985,.995,fract(u.y*2.));a=mix(vec3(.60,.60,.585),mix(vec3(.44,.23,.13),vec3(.27,.15,.10),f),r*.85);a*=(.82+.25*n)*(1.-j*.5);ro=mix(.42,.9,r);me=(1.-r)*.55;}
 else if(uId>=12&&uId<=15){float pt=smoothstep(.50,.515,pn(u*4.+.7,4.));vec2 q=u*3.;vec2 e=abs(fract(q)-.5);float j=smoothstep(.492,.499,max(e.x,e.y));float st=smoothstep(.40,.72,pf(u+.15,3.,6)),al=smoothstep(.46,.70,pf(u+.55,5.,6)),pu=smoothstep(.66,.74,pf(u+.8,2.,4));vec3 cr=pv(u+.03*vec2(n,f),5.);float ck=smoothstep(.02,.0,cr.y-cr.x)*step(.55,n);
  vec3 b=uId==12?vec3(.46,.44,.405):uId==13?vec3(.47,.235,.165):uId==14?vec3(.235,.23,.21):vec3(.70,.69,.65);b*=.80+.36*n;b=mix(b,b*1.16+.02,pt*.45);b=mix(b,vec3(.115,.115,.095),al*(uId==14?.75:.52));b=mix(b,b*.72,st*.5);b*=1.-j*.22-ck*.35;b=mix(b,b*.62,pu*.6);a=b;h=.55+.1*f+.06*pt-j*.2-ck*.2;ro=mix(.94,.42,pu*.55);}
 else if(uId==16){vec2 q=u*vec2(12.,8.);float r=floor(q.y);float w=sin(fract(q.x)*3.14159);float st=1.-fract(q.y);h=.25+.45*w*(.7+.3*st)+.2*st;vec3 k=hash32(vec2(mod(floor(q.x),12.),r)+uSeed);a=mix(vec3(.50,.22,.13),vec3(.33,.15,.10),k.x)*(.7+.45*n);a=mix(a,vec3(.12,.12,.09),smoothstep(.55,.75,pf(u+.3,5.,5))*.7);a*=.55+.45*smoothstep(0.,.15,fract(q.y));ro=.9;}
 else if(uId==17){float s=floor(u.x*8.);float gr=pf(vec2(u.x*1.,u.y*.12)+hash11(s+uSeed),64.,3);float j=smoothstep(.46,.5,abs(fract(u.x*8.)-.5));h=.6+.15*gr-j*.5;a=mix(vec3(.36,.22,.12),vec3(.22,.13,.075),gr)*(.8+.4*hash11(s*3.+uSeed))*(1.-j*.6);ro=.72;}
 else if(uId==18){h=.5;a=vec3(.06,.08,.09);ro=.06+.05*n;me=.0;}
 else if(uId==19){vec3 v=pv(u,64.);float t=floor(v.z*3.99)/3.;h=1.-v.x*1.1;a=mix(vec3(.200,.182,.210),vec3(.430,.400,.375),t)*mix(.50,1.,smoothstep(.62,.42,v.x));a=mix(a,vec3(.27,.17,.12),.45*smoothstep(.52,.58,n));ro=.95;}
 else if(uId==20){float s=pf(u+.05*vec2(n,f),3.,3);float z=.5*smoothstep(.43,.47,s)+.5*smoothstep(.55,.59,s);h=.45+.15*z;a=mix(vec3(.185,.150,.128),vec3(.318,.262,.192),z);ro=mix(.32,.8,smoothstep(.2,.6,z));}
 else if(uId==21){vec2 q=u*vec2(4.,8.);q.x+=mod(floor(q.y),2.)*.5;vec2 c=mod(floor(q),vec2(4.,8.)),e=fract(q),m=min(e,1.-e)*vec2(2.,1.);vec3 k=hash32(c+uSeed);float j=1.-smoothstep(.03,.09,min(m.x,m.y)+.03*(f-.5));float z=smoothstep(.46,.51,pf(u+.04*vec2(n,f),4.,3));h=.65+.06*k.x-j*.4;a=mix(vec3(.300,.272,.272),vec3(.470,.420,.365),.55*k.x+.45*z);a*=1.+.10*smoothstep(.20,.12,m.y)*step(e.y,.5);a=mix(a,vec3(.105,.140,.070),smoothstep(.60,.65,pf(u+.6,4.,3))*.5);a*=1.-j*.5;ro=.86;}
 else if(uId==22){vec2 q=u*6.;vec2 e=fract(q)-.5;float r=length(e);float an=atan(e.y,e.x);float fl=.26+.09*cos(an*8.);float m=smoothstep(.02,0.,r-fl)-smoothstep(.02,0.,r-.09);float fr=smoothstep(.43,.46,max(abs(e.x),abs(e.y)));h=.4+.3*m+.35*fr+.1*f;a=mix(vec3(.55,.27,.16),vec3(.67,.36,.22),n)*(.6+.6*h);ro=.92;}
 else if(uId==23){vec2 q=u*96.;float w=.5+.5*sin(q.x*6.283)*sin(q.y*6.283);h=.5+.2*w+.3*n;a=vec3(.9)*(.75+.35*n)*(.9+.1*w);ro=.88;}
 else if(uId==24){float r=pf(vec2(u.x,u.y*.25)+.04*n,14.,5);h=smoothstep(.25,.75,r);a=mix(vec3(.13,.10,.075),vec3(.33,.27,.205),h)*(.75+.4*f);ro=.96;}
 else if(uId==25){h=.5+.06*g;a=vec3(.055+.02*n);ro=.72;}
 else if(uId==26){float s=abs(fract(u.y*8.)-.5)*2.;h=smoothstep(.25,.7,s);a=vec3(.10+.35*h);ro=.4;me=.9;}
 else if(uId==27){vec2 q=u*8.;vec2 c=floor(q),e=fract(q);float k=mod(c.x+c.y,2.);float t=k>.5?e.x:e.y;float s=k>.5?e.y:e.x;h=.5+.45*sin(t*3.14159)*.6+.05*sin(s*60.);a=vec3(.045,.048,.055)*(.8+.6*k);ro=.36+.1*k;me=.15;}
 else if(uId==28){float r=pf(vec2(u.x*.06,u.y),160.,3);h=.5+.1*r;a=vec3(.80)*(.86+.2*r);ro=.24+.16*r;me=1.;}
 else if(uId==29){vec2 q=u*vec2(8.,8.);vec2 s=vec2(1.,1.732);vec2 b=mod(vec2(u.x*8.,u.y*8.*.866*1.1547*1.),s)-s*.5;vec2 c=mod(vec2(u.x*8.,u.y*8.)-s*.5,s)-s*.5;vec2 w=dot(b,b)<dot(c,c)?b:c;w=abs(w);float d=max(dot(w,vec2(.5,.866)),w.x);float e=smoothstep(.5,.40,d);h=.2+.7*e;a=vec3(.050,.055,.066)*(.6+.8*e);ro=.52;me=.2;}
 else if(uId==30){vec3 v=pv(u,26.);float t=floor(v.z*3.99)/3.;h=.4+.4*(1.-v.x);a=mix(vec3(.175,.118,.088),vec3(.420,.290,.120),t)*mix(.62,1.,smoothstep(.60,.40,v.x));a=mix(a,vec3(.125,.165,.058),smoothstep(.55,.60,n)*.65);ro=.96;}
 else{float s=pf(u+.05*vec2(n,f),4.,3);float z=.5*smoothstep(.44,.48,s)+.5*smoothstep(.54,.58,s);h=.5+.1*z;a=mix(vec3(.455,.375,.300),vec3(.660,.575,.430),z);ro=.95;}
 o0=vec4(sqrt(sat(a)),h);o1=vec4(h,ro,me,1.);}`;

const MAT2_FS = `in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2D tA,tB;uniform float uK;
void main(){vec2 t=1./vec2(textureSize(tA,0));vec4 a=texture(tA,vUv),b=texture(tB,vUv);float l=texture(tB,vUv-vec2(t.x,0)).r,r=texture(tB,vUv+vec2(t.x,0)).r,d=texture(tB,vUv-vec2(0,t.y)).r,u=texture(tB,vUv+vec2(0,t.y)).r;vec2 n=vec2(l-r,d-u)*uK;n/=sqrt(1.+dot(n,n));
  float s=0.;for(int i=0;i<12;i++){float g=float(i)*2.4,q=(float(i)+1.)*1.3;s+=max(0.,texture(tB,vUv+vec2(cos(g),sin(g))*q*t).r-b.r);}float ao=clamp(1.-s*.32,.25,1.);o0=vec4(a.rgb,ao);o1=vec4(n*.5+.5,b.g,b.b);}`;

// ------------------------------------------------------------------ facade bays: one bay x one floor, p in metres (x -1.6..1.6, y 0..3.2)
// Styles: 0 old north, 1 colonial, 2 mid-century, 3 modern flats, 4 tower flats, 5 glass office, 6 ribbon office, 7 shed, 8 hut, 9 red brick institution
// Roles: 0 shop shuttered, 1 shop open, 2 ground wall/door, 3 window, 4 window alt, 5 window open/lit, 6 balcony, 7 balcony alt, 8 blank/pipes, 9 window with AC
const FAC_STYLES = 10, FAC_ROLES = 10;
const FACADE_FS = `uniform float uSeed;uniform int uId;in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;
` + PER + `
struct S{float h;vec3 a;float pt,tr,gl,ro,me,lt;};
float AA=.007;
float sd(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return max(q.x,q.y);}
float bx(vec2 p,vec2 c,vec2 h){return 1.-smoothstep(-AA,AA,sd(p,c,h));}
void put(inout S s,float m,float h,vec3 a,float pt,float tr,float gl,float ro,float me,float lt){s.h=mix(s.h,h,m);s.a=mix(s.a,a,m);s.pt=mix(s.pt,pt,m);s.tr=mix(s.tr,tr,m);s.gl=mix(s.gl,gl,m);s.ro=mix(s.ro,ro,m);s.me=mix(s.me,me,m);s.lt=mix(s.lt,lt,m);}
void mould(inout S s,vec2 p,vec2 c,vec2 h,float z,float b){float d=-sd(p,c,h);float m=smoothstep(-AA,AA,d);put(s,m,s.h+z*sat(d/b+.25),vec3(1.),1.,0.,0.,.9,0.,0.);}
void white(inout S s,vec2 p,vec2 c,vec2 h,float z,float b){float d=-sd(p,c,h);float m=smoothstep(-AA,AA,d);put(s,m,z*sat(d/b+.25),vec3(.86,.84,.79),0.,0.,0.,.85,0.,0.);}
void hole(inout S s,vec2 p,vec2 c,vec2 h,float z){float m=bx(p,c,h);put(s,m,z,vec3(.10,.09,.085),0.,0.,0.,.9,0.,.0);}
// louvred shutter leaf
void louv(inout S s,vec2 p,vec2 c,vec2 h,float z,float wear){float m=bx(p,c,h);if(m<=0.)return;vec2 q=p-c;float fr=max(smoothstep(h.x-.055,h.x-.045,abs(q.x)),max(smoothstep(h.y-.065,h.y-.055,abs(q.y)),smoothstep(.05,.04,abs(q.y+h.y*.05))));float t=fract(q.y/.052);float sl=t;float n=pf(p*.13+.5,16.,3);vec3 col=vec3(.86)*(.70+.35*n);float ch=smoothstep(.62,.72,pf(p*.2+.2,12.,4))*wear;col=mix(col,vec3(1.05,.95,.8),ch*.35);put(s,m,z+mix(-.02+.028*sl,.022,fr),col*mix(.55+.55*sl,1.,fr),0.,1.-ch*.6,0.,.7,0.,0.);}
void pane(inout S s,vec2 p,vec2 c,vec2 h,float z,vec2 n,float fw,vec3 fc,float tr,float lit){float m=bx(p,c,h);if(m<=0.)return;vec2 q=(p-c+h)/(2.*h);vec2 e=abs(fract(q*n)-.5)/n*2.*h;vec2 cell=h/n;float f=max(smoothstep(cell.x-fw-.004,cell.x-fw+.004,e.x),smoothstep(cell.y-fw-.004,cell.y-fw+.004,e.y));vec2 o=abs(p-c)-h;f=max(f,smoothstep(-fw*1.6-.004,-fw*1.6+.004,max(o.x,o.y)));float cu=smoothstep(.35,.65,fract(p.x*7.+pn(p*3.,9.)*1.5));vec3 g=mix(vec3(.050,.058,.062),vec3(.085,.085,.080),cu*.35);put(s,m,z,g,0.,0.,1.,.07,0.,lit);put(s,m*f,z+.035,fc,0.,tr,0.,.55,0.,0.);}
void grill(inout S s,vec2 p,vec2 c,vec2 h,float z,int k,vec3 col){float m=bx(p,c,h);if(m<=0.)return;vec2 q=p-c;float l=0.;float w=.0085;if(k==0){l=max(smoothstep(w+.004,w-.002,abs(fract(q.x/.115)-.5)*.115),smoothstep(w+.004,w-.002,abs(fract(q.y/.32)-.5)*.32));}else if(k==1){vec2 e=fract(q/.23)-.5;float d=abs(length(e)-.38)*.23;l=smoothstep(w+.005,w-.002,d);l=max(l,smoothstep(w+.004,w-.002,abs(e.x)*.23));}else{vec2 e=fract(vec2(q.x+q.y,q.x-q.y)/.2)-.5;l=smoothstep(w+.004,w-.002,min(abs(e.x),abs(e.y))*.14);l=max(l,smoothstep(w+.004,w-.002,abs(fract(q.y/.45)-.5)*.45));}put(s,m*l,z,col,0.,0.,0.,.5,.2,0.);}
void acu(inout S s,vec2 p,vec2 c){float m=bx(p,c,vec2(.40,.27));if(m<=0.)return;vec2 q=p-c;float d=length(q-vec2(-.1,0.));float fan=smoothstep(.225,.215,d);float ring=fan*step(.5,fract(d/.028));float n=pf(p*.2,9.,3);put(s,m,.30,vec3(.72,.71,.66)*(.8+.3*n),0.,0.,0.,.5,0.,0.);put(s,fan,.26,vec3(.13),0.,0.,0.,.6,0.,0.);put(s,ring,.295,vec3(.55),0.,0.,0.,.5,0.,0.);float g=bx(p,c+vec2(.27,0.),vec2(.07,.2))*step(.5,fract(q.y/.04));put(s,g,.28,vec3(.3),0.,0.,0.,.6,0.,0.);}
void pipe(inout S s,vec2 p,float x,float r,vec3 col){float d=abs(p.x-x);float m=smoothstep(r+AA,r-AA,d);float z=sqrt(max(0.,1.-d*d/(r*r)));float j=smoothstep(.03,.02,abs(fract(p.y/1.6)-.5)*1.6);put(s,m,.05+r*z+.012*j,col*(.8+.3*pf(p*.3,7.,3)),0.,0.,0.,.65,0.,0.);}
void chajja(inout S s,vec2 p,float x,float y,float w){float m=bx(p,vec2(x,y),vec2(w,.045));put(s,m,.42,vec3(.90),1.,0.,0.,.9,0.,0.);}
void rail(inout S s,vec2 p,float y0,float y1,float z,int k,vec3 col,float tr){float m=bx(p,vec2(0,(y0+y1)*.5),vec2(1.7,(y1-y0)*.5));if(m<=0.)return;float l=0.;float t=smoothstep(.028,.02,abs(p.y-y1+.03));t=max(t,smoothstep(.02,.012,abs(p.y-y0-.06)));if(k==0)l=smoothstep(.014,.008,abs(fract(p.x/.12)-.5)*.12);else if(k==1){vec2 e=vec2(fract(p.x/.32)-.5,(p.y-(y0+y1)*.5)/.32);float d=abs(length(e)-.36)*.32;l=smoothstep(.016,.008,d);l=max(l,smoothstep(.013,.007,abs(e.x)*.32));l=max(l,smoothstep(.013,.006,abs(abs(e.x)-.5)*.32));float sp=abs(length(e-vec2(.0,.0))-.16)*.32;l=max(l,smoothstep(.013,.006,sp));}else l=max(smoothstep(.012,.006,abs(fract(p.y/.13)-.5)*.13),smoothstep(.02,.012,abs(fract(p.x/.8)-.5)*.8));l=max(l,t);put(s,m*l,z,col,0.,tr,0.,.55,.25,0.);}
void balcony(inout S s,vec2 p,float dep){hole(s,p,vec2(0,1.6),vec2(1.42,1.42),-dep);float n=pf(p*.2,8.,3);put(s,bx(p,vec2(0,1.6),vec2(1.42,1.42)),-dep,vec3(.62)*(.75+.2*n),1.,0.,0.,.9,0.,.0);}
void shutterR(inout S s,vec2 p,vec2 c,vec2 h,vec3 col){float m=bx(p,c,h);float t=fract(p.y/.085);float n=pf(p*.2+.4,10.,4);float ru=smoothstep(.58,.78,n);put(s,m,-.14+.02*sin(t*6.283),mix(col*(.72+.35*n),vec3(.33,.19,.12),ru*.65)*(.75+.3*t),0.,.0,0.,.55,.2,0.);float b=bx(p,vec2(c.x,c.y-h.y+.07),vec2(h.x,.05));put(s,b,-.10,vec3(.25),0.,0.,0.,.5,.4,0.);}
void goods(inout S s,vec2 p,vec2 c,vec2 h,float k){float m=bx(p,c,h);if(m<=0.)return;put(s,m,-.9,vec3(.16,.13,.10),0.,0.,0.,.9,0.,.55);vec2 q=(p-c+h);float sh=floor(q.y/.36);float f=fract(q.y/.36);vec2 g=vec2(floor(q.x/.13+hash11(sh+k)*3.),sh);vec3 r=hash32(g+k*7.);float it=step(f,.35+.5*r.x)*step(.06,fract(q.x/.13+hash11(sh+k)*3.))*step(.15,r.y);vec3 col=.12+.75*hash32(g*1.7+k*3.+5.);put(s,m*it,-.55,col*(.6+.5*r.z),0.,0.,0.,.6,0.,.75);put(s,m*step(.93,f),-.5,vec3(.42,.36,.28),0.,0.,0.,.7,0.,.5);float ct=bx(p,vec2(c.x,c.y-h.y+.42),vec2(h.x*.92,.42));put(s,ct,-.08,vec3(.40,.27,.17)*(.7+.4*pf(p*.3,6.,3)),0.,0.,0.,.6,0.,.25);}
void board(inout S s,vec2 p,float y,float hh,float k){float m=bx(p,vec2(0,y),vec2(1.52,hh));if(m<=0.)return;vec3 pal=k<.2?vec3(.62,.07,.06):k<.4?vec3(.05,.17,.45):k<.6?vec3(.86,.62,.06):k<.8?vec3(.05,.33,.16):vec3(.85,.84,.80);vec3 ink=k<.4||k>=.6&&k<.8?vec3(.95,.92,.8):vec3(.45,.05,.04);put(s,m,.10,pal,0.,0.,0.,.42,0.,.35);float x=p.x*5.5+k*31.;float c=floor(x);float w=step(.12,fract(x))*step(abs(p.y-y),hh*.42)*step(.14,hash11(c))*step(abs(p.x),1.25);vec2 e=vec2(fract(x),(p.y-y)/hh);float gl=step(.35,hash12(vec2(floor(e.x*4.),floor(e.y*4.))+c*3.));float tp=step(abs(e.y-.30),.07);put(s,m*w*max(gl*step(e.y,.3),tp),.105,ink,0.,0.,0.,.4,0.,.5);}
void door(inout S s,vec2 p,float x,float w,float h,float tr){float m=bx(p,vec2(x,h*.5),vec2(w,h*.5));vec2 q=vec2(p.x-x,p.y);float pn1=0.;for(int i=0;i<3;i++){float y=.38+float(i)*.72;float d=-sd(vec2(abs(q.x)-w*.5,q.y),vec2(0,y),vec2(w*.32,.27));pn1=max(pn1,smoothstep(0.,.03,d));}float n=pf(p*vec2(.6,.06),32.,3);put(s,m,-.12-.02*pn1,mix(vec3(.80),vec3(.6),pn1)*(.7+.4*n),0.,tr,0.,.6,0.,0.);put(s,m*smoothstep(.012,.006,abs(q.x)),-.16,vec3(.05),0.,0.,0.,.9,0.,0.);}
void main(){vec2 p=vec2(vUv.x*3.2-1.6,vUv.y*3.2);int st=uId/10,ro=uId-st*10;float k=hash11(float(uId)+.5+uSeed),k2=hash11(float(uId)*1.7+9.);S s=S(0.,vec3(1),1.,0.,0.,.92,0.,0.);
  float n=pf(vUv,5.,6),f=pf(vUv,40.,4);s.h+=.006*f+.004*n;s.a=vec3(.93+.10*(n-.5));
  if(st==0||st==1||st==9){ // lime plaster / masonry
    if(st==9){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.07,min(e.x,1.-e.x))*smoothstep(0.,.18,min(e.y,1.-e.y));vec3 r=hash32(mod(floor(q),vec2(13.,42.)));s.a=mix(vec3(.62,.58,.52),mix(vec3(.50,.17,.105),vec3(.62,.26,.17),r.x)*(.75+.4*f),m);s.h=mix(-.008,.004*r.y,m);s.pt=0.;}
    else{float pl=smoothstep(.735,.765,pf(vUv+.21,4.,6)+.03*k)*(st==0&&(ro==4||ro==8)?1.:0.);if(pl>0.){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.09,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,pl,-.022+.01*m,mix(vec3(.42,.36,.30),vec3(.46,.20,.13)*(.7+.5*f),m),0.,0.,0.,.95,0.,0.);}}
    if(st==1&&ro<=2){float r=smoothstep(.02,.0,abs(fract(p.y/.46)-.5)*.46-.0);s.h-=.03*smoothstep(.022,.012,abs(fract(p.y/.46)-.5)*.46);}
    mould(s,p,vec2(0,3.10),vec2(1.7,.07),.09,.05);mould(s,p,vec2(0,2.99),vec2(1.7,.03),.045,.02);
    if(st==1){for(int i=0;i<2;i++){float x=i==0?-1.42:1.42;mould(s,p,vec2(x,1.55),vec2(.13,1.42),.07,.03);mould(s,p,vec2(x,2.86),vec2(.17,.07),.10,.03);mould(s,p,vec2(x,.09),vec2(.17,.09),.10,.03);}}
    float w=st==0?.52:.58,y0=ro<=2?.7:.42,y1=2.52;vec2 c=vec2(0,(y0+y1)*.5),h=vec2(w,(y1-y0)*.5);
    if(ro>=3&&ro!=8&&ro!=6&&ro!=7){
      if(st==1||st==9){float arc=length(vec2(p.x,(p.y-y1)*1.05))-w;float m=smoothstep(AA,-AA,arc)*step(y1,p.y);float md=smoothstep(.13+AA,.13-AA,arc)*step(y1-.02,p.y);if(st==9)put(s,md,.05,vec3(.80,.76,.68),0.,0.,0.,.85,0.,0.);else put(s,md,.055,vec3(1.),1.,0.,0.,.9,0.,0.);float a=atan(p.y-y1,p.x);float spk=smoothstep(.022,.012,abs(fract(a/PI*5.)-.5)*w*.6);put(s,m,-.16,vec3(.05,.06,.065),0.,0.,1.,.08,0.,.6);put(s,m*max(spk,smoothstep(.045,.03,abs(arc+.03))),-.12,vec3(.85),0.,1.,0.,.6,0.,0.);}
      else{mould(s,p,vec2(0,y1+.13),vec2(w+.17,.045),.16,.04);mould(s,p,vec2(0,y1+.06),vec2(w+.11,.03),.08,.03);}
      if(st==9){white(s,p,vec2(0,c.y),h+vec2(.11,.0),.04,.03);white(s,p,vec2(0,y0-.05),vec2(w+.16,.06),.10,.04);}else{mould(s,p,c,h+vec2(.10,.06),.045,.03);mould(s,p,vec2(0,y0-.05),vec2(w+.16,.05),.12,.04);}
      hole(s,p,c,h,-.20);
      if(ro==3){louv(s,p,c+vec2(-w*.5,0),vec2(w*.485,h.y-.01),-.10,k);louv(s,p,c+vec2(w*.5,0),vec2(w*.485,h.y-.01),-.10,k);}
      else if(ro==4){pane(s,p,c,h-.02,-.17,vec2(2,4),.022,vec3(.86),1.,.8);grill(s,p,c,h-.03,-.10,0,vec3(.16));}
      else if(ro==5){pane(s,p,c,h-.02,-.19,vec2(2,3),.02,vec3(.86),1.,1.);louv(s,p,vec2(-w-.27,c.y),vec2(.25,h.y-.01),.05,k);louv(s,p,vec2(w+.27,c.y),vec2(.25,h.y-.01),.05,k2);}
      else{louv(s,p,vec2(-w*.5,c.y+h.y*.5),vec2(w*.485,h.y*.485),-.10,k);louv(s,p,vec2(w*.5,c.y+h.y*.5),vec2(w*.485,h.y*.485),-.10,k);pane(s,p,vec2(0,c.y-h.y*.5),vec2(w-.02,h.y*.48),-.17,vec2(2,2),.02,vec3(.86),1.,.9);acu(s,p,vec2(.98,.55));pipe(s,p,1.18,.022,vec3(.75));}}
    if(ro==6||ro==7){balcony(s,p,.95);if(ro==6){louv(s,p,vec2(-.36,1.32),vec2(.26,1.16),-.84,k);louv(s,p,vec2(.17,1.32),vec2(.26,1.16),-.84,k);rail(s,p,.12,1.08,.04,1,vec3(.10,.11,.10),st==0?.55:.0);}else{pane(s,p,vec2(0,1.35),vec2(.62,1.2),-.86,vec2(2,3),.03,vec3(.8),1.,1.);rail(s,p,.12,1.08,.04,0,vec3(.12),.6);}
      if(st==1||k>.5){for(int i=0;i<2;i++){float x=i==0?-1.34:1.34;float d=abs(p.x-x);float m=smoothstep(.12+AA,.12-AA,d)*step(.1,p.y)*step(p.y,2.98);put(s,m,.02+.12*sqrt(max(0.,1.-d*d/.0144)),vec3(1.),1.,0.,0.,.88,0.,0.);}}mould(s,p,vec2(0,.05),vec2(1.7,.075),.16,.04);}
    if(ro==8){pipe(s,p,.45,.055,vec3(.42,.38,.33));pipe(s,p,.62,.035,vec3(.35,.31,.28));if(k>.4){hole(s,p,vec2(-.6,2.3),vec2(.22,.18),-.15);louv(s,p,vec2(-.6,2.3),vec2(.2,.16),-.08,k);}}
  }
  if(st==2||st==3||st==4){
    float md=float(st==3);float w=st==2?.66:st==3?.80:.92,y0=ro<=2?1.0:st==4?.55:.92,y1=2.30;vec2 c=vec2(0,(y0+y1)*.5),h=vec2(w,(y1-y0)*.5);vec3 fr=st==2?vec3(.85):vec3(.55,.54,.52);
    if(st==4){s.h-=.012*smoothstep(.012,.004,abs(p.x+1.45));s.pt=1.;float bd=step(2.62,p.y);s.a*=mix(1.,.86,bd);}
    if(st==3){float gr=smoothstep(.015,.005,abs(p.y-2.9));s.h-=.015*gr;}
    put(s,bx(p,vec2(0,3.13),vec2(1.7,.05)),.012,vec3(.88),st==3?0.:1.,st==3?.8:0.,0.,.9,0.,0.);
    if(ro>=3&&ro!=6&&ro!=7&&ro!=8){chajja(s,p,0.,y1+.13,w+.2);mould(s,p,vec2(0,y0-.03),vec2(w+.07,.035),.06,.03);hole(s,p,c,h,-.13);
      if(st==2){pane(s,p,c,h-.01,-.12,vec2(ro==4?3:4,2),.026,fr,1.,.95);if(ro!=5)grill(s,p,c,h-.02,-.05,ro==3?1:2,vec3(.80,.79,.74));}
      else if(st==3){pane(s,p,c,h-.01,-.11,vec2(ro==4?3:2,1),.030,fr,.0,.95);grill(s,p,c,h+.01,ro==5?.12:-.03,ro==3?0:2,vec3(.72,.71,.68));if(ro==5)put(s,bx(p,vec2(0,y0+.02),vec2(w+.02,.03)),.14,vec3(.6),0.,0.,0.,.5,.3,0.);}
      else pane(s,p,c,h-.01,-.10,vec2(ro==4?3:2,1),.028,vec3(.30,.31,.33),0.,.95);
      if(ro==9){acu(s,p,vec2(st==4?.95:.85,.42));pipe(s,p,1.28,.02,vec3(.8));}
      if(ro==5&&st==2){acu(s,p,vec2(-.8,.45));}
      if(k2>.6&&st!=4&&ro==4){vec2 q=p-vec2(0,y0-.35);float cl=step(abs(q.y),.28)*step(abs(p.x),w)*step(.25,hash11(floor(p.x/.27)+k*9.));vec3 r=hash32(vec2(floor(p.x/.27),k*50.));put(s,cl*step(.06,fract(p.x/.27)),.16,.18+.72*r,0.,0.,0.,.9,0.,0.);}}
    if(ro==6||ro==7){balcony(s,p,1.0);pane(s,p,vec2(ro==6?-.35:.3,1.28),vec2(.72,1.16),-.95,vec2(2,1),.04,fr,st==2?1.:0.,1.);if(st==2){if(ro==6)rail(s,p,.12,1.02,.03,0,vec3(.80),.9);else{put(s,bx(p,vec2(0,.52),vec2(1.7,.46)),.05,vec3(1.),1.,0.,0.,.9,0.,0.);for(int i=0;i<3;i++)hole(s,p,vec2(0,.36+float(i)*.18),vec2(1.3,.03),-.05);}}
      else if(st==3){rail(s,p,.12,1.02,.03,ro==6?0:2,vec3(.30,.30,.32),0.);if(ro==7)grill(s,p,vec2(0,2.02),vec2(1.42,1.0),.02,0,vec3(.6));}
      else{put(s,bx(p,vec2(0,.56),vec2(1.6,.46)),.03,vec3(.20,.27,.28),0.,0.,.55,.08,0.,.0);rail(s,p,.12,1.06,.05,2,vec3(.62),0.);}
      put(s,bx(p,vec2(0,.05),vec2(1.7,.075)),.10,vec3(.95),1.,0.,0.,.9,0.,0.);
      if(k>.45&&st!=4){float cl=step(abs(p.y-1.35),.34)*step(abs(p.x),1.2)*step(.3,hash11(floor(p.x/.31)+k*11.));vec3 r=hash32(vec2(floor(p.x/.31),k*70.));put(s,cl*step(.08,fract(p.x/.31)),-.25,.15+.75*r,0.,0.,0.,.9,0.,0.);}}
    if(ro==8){pipe(s,p,-.3,.05,vec3(.62,.60,.56));pipe(s,p,-.12,.035,vec3(.5,.48,.46));hole(s,p,vec2(.7,2.35),vec2(.3,.2),-.12);pane(s,p,vec2(.7,2.35),vec2(.28,.18),-.10,vec2(1,3),.015,fr,0.,.5);}
  }
  if(st==5){float sp=step(p.y,.62);float mu=max(smoothstep(.035,.025,abs(abs(p.x)-.8)),smoothstep(.04,.03,1.6-abs(p.x)));float tr=max(smoothstep(.035,.025,abs(p.y-.62)),smoothstep(.05,.04,min(p.y,3.2-p.y)));
    vec3 g=vec3(.045,.062,.070);put(s,1.,0.,g,0.,.55,1.,.045,0.,1.);put(s,sp,.0,vec3(.085,.10,.11),0.,.55,.8,.12,0.,0.);put(s,max(mu,tr),.055,vec3(.52,.54,.56),0.,0.,0.,.32,.8,0.);
    if(ro<=1){put(s,1.,-.1,vec3(.05,.055,.06),0.,0.,1.,.05,0.,1.);put(s,max(smoothstep(.04,.03,abs(p.x)),smoothstep(.05,.04,abs(p.y-2.55))),.02,vec3(.55),0.,0.,0.,.3,.9,0.);put(s,step(2.6,p.y),.12,vec3(.42,.44,.46),0.,0.,0.,.35,.6,.0);}
    if(ro==8){put(s,1.,.0,vec3(.55,.56,.56),0.,0.,0.,.45,.4,0.);s.h-=.012*max(smoothstep(.015,.006,abs(p.x)),smoothstep(.015,.006,abs(p.y-1.6)));}
    if(ro==6||ro==7){float fz=smoothstep(.06,.05,abs(fract(p.x/.8)-.5)*.8);put(s,fz,.32,vec3(.78,.77,.74),0.,0.,0.,.6,0.,0.);}}
  if(st==6){put(s,1.,.0,vec3(.93)*(.86+.2*n),1.,0.,0.,.88,0.,0.);if(ro!=8){float y0=ro<=2?.4:.95;vec2 c=vec2(0,(y0+2.45)*.5),h=vec2(1.7,(2.45-y0)*.5);hole(s,p,c,h,-.32);pane(s,p,c,h,-.30,vec2(3,1),.03,vec3(.42),0.,1.);if(ro==4||ro==6||ro==3){float d=abs(abs(p.x)-1.6);put(s,smoothstep(.14+AA,.14-AA,d),.18,vec3(.95),1.,0.,0.,.88,0.,0.);}if(ro==5||ro==7){float l=step(.55,fract(p.y/.24))*bx(p,vec2(0,2.1),vec2(1.7,.36));put(s,l,.05,vec3(.8),1.,0.,0.,.85,0.,0.);}if(ro==9){acu(s,p,vec2(-.7,.5));acu(s,p,vec2(.6,.5));}}else{s.h-=.02*max(smoothstep(.02,.01,abs(p.y-1.6)),smoothstep(.02,.01,abs(p.x)));pipe(s,p,1.0,.06,vec3(.45));}}
  if(st==7){float w=sin(p.x*6.28318/.16);if(p.y>1.1){float r=smoothstep(.40,.72,pf(vUv,5.,6));put(s,1.,.018*w,mix(vec3(.62,.62,.60),vec3(.40,.21,.12),r*.8)*(.85+.25*n),.35,0.,0.,mix(.45,.9,r),(1.-r)*.4,0.);}else{vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.08,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,1.,.01*m,mix(vec3(.5,.47,.42),vec3(.46,.21,.14)*(.7+.5*f),m),0.,0.,0.,.94,0.,0.);}
    if(ro>=3&&ro<=5){vec2 c=vec2(0,2.45);hole(s,p,c,vec2(1.2,.42),-.06);pane(s,p,c,vec2(1.18,.40),-.05,vec2(6,2),.02,vec3(.35),0.,.6);}if(ro<=1){shutterR(s,p,vec2(0,1.35),vec2(1.35,1.35),vec3(.30,.38,.42));}if(ro==2)door(s,p,.3,.45,2.1,1.);}
  if(st==8){float br=step(.5,k);if(br>.5){vec2 q=vUv*vec2(13.,42.);q.x+=mod(floor(q.y),2.)*.5;vec2 e=fract(q);float m=smoothstep(0.,.08,min(e.x,1.-e.x))*smoothstep(0.,.2,min(e.y,1.-e.y));put(s,smoothstep(.35,.5,n),.01*m,mix(vec3(.5,.46,.40),vec3(.47,.22,.15)*(.7+.5*f),m),0.,0.,0.,.95,0.,0.);}
    if(ro>=3&&ro!=8){vec2 c=vec2(.1,1.55);put(s,bx(p,c,vec2(.46,.42)),.03,vec3(.6),0.,1.,0.,.8,0.,0.);hole(s,p,c,vec2(.38,.34),-.08);grill(s,p,c,vec2(.38,.34),-.03,0,vec3(.2));if(ro==4)louv(s,p,c,vec2(.37,.33),-.02,k);}if(ro==6||ro==7||ro==9)door(s,p,-.75,.38,1.95,1.);if(ro==5){put(s,bx(p,vec2(-.6,1.),vec2(.7,1.)),.02,mix(vec3(.13,.28,.52),vec3(.10,.2,.4),f),0.,0.,0.,.5,0.,0.);}}
  if(ro<=2&&st!=5&&st!=7){ // street level
    if(st==8){door(s,p,.2,.42,2.0,1.);if(ro<2)goods(s,p,vec2(-.85,1.35),vec2(.5,.7),k);}
    else if(ro==0){hole(s,p,vec2(0,1.28),vec2(1.36,1.28),-.18);vec3 cs=k<.33?vec3(.32,.42,.50):k<.66?vec3(.50,.50,.47):vec3(.24,.36,.27);shutterR(s,p,vec2(0,1.28),vec2(1.36,1.28),cs);board(s,p,2.80,.22,k2);}
    else if(ro==1){hole(s,p,vec2(0,1.28),vec2(1.36,1.28),-.6);goods(s,p,vec2(0,1.28),vec2(1.36,1.28),k);board(s,p,2.80,.24,fract(k2+.35));}
    else{if(st==1||st==9){mould(s,p,vec2(0,2.62),vec2(.8,.06),.12,.04);}door(s,p,st==3?-.8:0.,.52,2.2,1.);if(st!=1&&st!=9){vec2 c=vec2(st==3?.7:1.05,1.7);if(st==3||k>.5){hole(s,p,c,vec2(.42,.5),-.12);pane(s,p,c,vec2(.40,.48),-.11,vec2(2,1),.02,vec3(.6),0.,.7);grill(s,p,c,vec2(.42,.5),-.04,0,vec3(.6));}}put(s,bx(p,vec2(0,.12),vec2(1.7,.12)),s.h+.03,vec3(.55),.4,0.,0.,.9,0.,0.);}}
  o0=vec4(sqrt(sat(s.a)),s.pt);o1=vec4(s.h,s.ro,s.me,s.lt);o2=vec4(s.tr,s.gl,0.,1.);}`;

// Second pass: normals, occlusion and rain streaks from the painted relief
const FACADE2_FS = `in vec2 vUv;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;layout(location=2) out vec4 o2;uniform sampler2D tA,tB,tC;uniform float uSeed;
float H(vec2 u){return texture(tB,clamp(u,vec2(.002),vec2(.998))).r;}
` + PI + UTIL + `
void main(){vec2 t=1./vec2(textureSize(tA,0));vec4 a=texture(tA,vUv),b=texture(tB,vUv),c=texture(tC,vUv);float h=b.r;float m=3.2*t.x;vec2 n=vec2(H(vUv-vec2(t.x,0))-H(vUv+vec2(t.x,0)),H(vUv-vec2(0,t.y))-H(vUv+vec2(0,t.y)))/(2.*m);n=clamp(n,-2.2,2.2);n/=sqrt(1.+dot(n,n));
  float s=0.;for(int i=0;i<28;i++){float g=float(i)*2.39996,q=(.012+.21*sqrt((float(i)+.5)/28.)*(.35+.65*float(i)/28.))/3.2*1.6;float d=H(vUv+vec2(cos(g),sin(g))*q)-h;s+=clamp(d/(q*3.2+.04),0.,1.);}float ao=clamp(1.-s/28.*1.35,.12,1.);
  // overhead shade from anything projecting above, and dark rain streaks beneath it
  float sh=0.,st=0.;for(int i=1;i<=22;i++){float dy=float(i)*.022;float d=H(vUv+vec2(0,dy))-h;sh=max(sh,smoothstep(.0,.35,d-dy*3.2*.35));float d2=smoothstep(.03,.09,d)*(1.-float(i)/23.);st=max(st,d2);}
  float ns=vnoise(vec2(vUv.x*46.+uSeed*5.,vUv.y*2.2))*.6+vnoise(vec2(vUv.x*120.,vUv.y*3.+7.))*.4;float stain=st*smoothstep(.42,.78,ns)*a.a;ao*=1.-sh*.42;vec3 al=a.rgb*mix(1.,.62,stain);
  o0=vec4(al,a.a);o1=vec4(n*.5+.5,b.g,ao);o2=vec4(c.r,c.g,b.a,b.b);}`;

$3 = { MAT_IDS: MAT_IDS, MAT_SCALE: MAT_SCALE, MAT_FS: MAT_FS, MAT2_FS: MAT2_FS, FAC_STYLES: FAC_STYLES, FAC_ROLES: FAC_ROLES, FACADE_FS: FACADE_FS, FACADE2_FS: FACADE2_FS }; __reg["src/glsl/bake.js"] = $3;
}
// ---- src/world/cell.js
{
const Mesh = $0.Mesh; const buildBVH = $1.buildBVH; const M = $3.MAT_IDS;
// Kit for spaces people walk through: homes, shops, workplaces, stations, stairs, footbridges, pandals.
//
// A Cell is a Mesh (core/mesh.js: mat, box, cyl, lathe, beam, tube, push/move/rotY/pop ...) that also remembers what is
// solid, where the lamps, rooms and named points are, and which pieces move. It is plain JavaScript with no GPU calls,
// so a cell can be built on the main thread or inside a worker with city.job(). world/cells.js puts it in the world.
//
//   const c = new Cell({ id: 'mess', x, y, z, yaw });          local frame: +x left of forward, +y up, +z forward (yaw)
//   c.skin([M.PLASTER, 0xE8B45A], [M.PLASTER, 0xF3EBD9]);      default wall skins: front (right of a->b), back
//   c.wall(ax,az, bx,bz, y0,y1, { t:.22, open:[{ at:1.5, w:.9, y1:2.1 }, { at:4, w:1.1, y0:.9, y1:2.1, fill:'louvre' }], dado:{h:1.2, mat:[..]} })
//   c.room({ x0,z0,x1,z1, y, h, floor:[..], ceil:[..], wall:[..], out:[..], open:{ n:[{at,w,..}], s:[..], e:[..], w:[..] }, amb:[r,g,b], sky:.2 })
//          sides: n = -z, s = +z, e = +x, w = -x; `at` is the opening's x (n, s) or z (e, w) in the cell's own frame
//   c.slab(x0,z0, x1,z1, y, { t, top:[..], under:[..], holes:[[x0,z0,x1,z1]] })
//   c.stairs({ x,y,z,yaw, w, n, rise, run, tread:[..], riser:[..] })  climbs along +z of yaw; returns the top point
//   c.railing([[x,y,z],...], { h, kind:'bars'|'pipe'|'deco'|'glass'|'jali', mat })
//   c.door({ id, x,y,z,yaw, w,h, kind, hex, auto })            a moving leaf (cells.js opens it when someone is near)
//   c.part({ id, x,y,z,yaw, spin:[ax,ay,az,rps], solid, make:(m)=>{} })   any other moving piece
//   c.lamp(x,y,z, radius, [r,g,b], { dir, cone, on:'always'|'night'|'day', flicker, id })
//   c.zone({ x,y,z,hx,hy,hz, amb, sky })                       light volume (room() makes one for you)
//   c.anchor(name, x,y,z, yaw)    c.board({ x,y,z,yaw,w,h, art })    c.ghost(x,y,z, sx,sy,sz)  invisible solid box
//   c.soft(() => {...})                                        draw without collision (props)
//   c.hole({x,z,hx,hz,yaw})  c.void({...})                     missing street surface / ignored building walls. The street is drawn
//                                                              slightly raised, so cut a hole under every ground floor lower than 0.15 m
//   c.data()                                                   plain data for cells.js (typed arrays, transferable)





class Cell extends Mesh {
  constructor(o = {}) {
    super(); this.o = { id: 'cell', x: 0, y: 0, z: 0, yaw: 0, range: 90, ...o };
    this.gh = new Mesh(); this.marksI = [[0, 1]]; this.solid = 1; this.parts = []; this.lampsL = []; this.zones = []; this.anchors = {}; this.boards = []; this.holes = []; this.voids = []; this.belts = [];
    this.front = [M.PLASTER, 0xf0e6d2]; this.back = [M.PLASTER, 0xf0e6d2];
  }
  skin(front, back) { this.front = front; this.back = back || front; return this; }
  // ---- solid or not
  setSolid(v) { if (v !== this.solid) { this.solid = v; this.marksI.push([this.i.length, v]); } }
  soft(fn) { const k = this.solid; this.setSolid(0); fn(this); this.setSolid(k); return this; }
  hard(fn) { const k = this.solid; this.setSolid(1); fn(this); this.setSolid(k); return this; }
  ghostly(fn) { this.gh.m = this.m.slice(); fn(this.gh); return this; }
  ghost(x, y, z, sx, sy, sz) { return this.ghostly((g) => g.box(x, y, z, sx, sy, sz)); }
  // ---- current transform applied to points and headings
  pt(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  dir(x, y, z) { const m = this.m, a = m[0] * x + m[3] * y + m[6] * z, b = m[1] * x + m[4] * y + m[7] * z, c = m[2] * x + m[5] * y + m[8] * z, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }
  head(yaw = 0) { return yaw + Math.atan2(this.m[6], this.m[8]); }
  use(s, alt) { const q = s || alt; if (q) this.mat(q[0], q[1], q[2]); return this; }

  // ---- walls. Walking from a to b the "front" face is on your right.
  wall(ax, az, bx, bz, y0, y1, o = {}) {
    const L = Math.hypot(bx - ax, bz - az), t = o.t ?? 0.22, H = y1 - y0, F = o.front || this.front, B = o.back || this.back, h = t / 2; if (L < 0.02 || H < 0.02) return this;
    this.push().move(ax, y0, az).rotY(Math.atan2(-(bz - az), bx - ax));
    const op = (o.open || []).map((q) => ({ y0: 0, y1: 2.1, ...q })).map((q) => ({ ...q, a: Math.max(0, q.at - q.w / 2), b: Math.min(L, q.at + q.w / 2), vs: q.arch ? Math.max(q.y0 + 0.1, q.y1 - (q.rise ?? q.w / 2)) : q.y1 })).sort((p, q) => p.a - q.a);
    const face = (z, s, skin) => {
      const D = o.dado && (o.dado.side === undefined || o.dado.side === s) ? o.dado : null; const quad = (q) => this.poly(s > 0 ? q : q.reverse());
      const rect = (u0, u1, v0, v1) => { if (u1 - u0 < 1e-3 || v1 - v0 < 1e-3) return; if (D && v0 < D.h - 1e-3 && v1 > D.h + 1e-3) { rect(u0, u1, v0, D.h); rect(u0, u1, D.h, v1); return; } if (D && v1 <= D.h + 1e-3) this.use(D.mat); else this.use(skin); quad([[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z]]); };
      let u = 0; for (const q of op) {
        rect(u, q.a, 0, H); if (q.y0 > 0) rect(q.a, q.b, 0, q.y0);
        if (q.arch) { this.use(skin); const T = arcTop(q); for (let k = 0; k < T.length - 1; k++) quad([[T[k][0], T[k][1], z], [T[k + 1][0], T[k + 1][1], z], [T[k + 1][0], H, z], [T[k][0], H, z]]); } else rect(q.a, q.b, q.y1, H);
        u = q.b;
      } rect(u, L, 0, H);
    };
    if (F !== null) face(h, 1, F); if (B !== null) face(-h, -1, B);
    for (const q of op) { // reveals: the thickness you see inside an opening
      this.use(q.reveal || o.reveal, B); const T = arcTop(q); this.poly([[q.a, q.y0, h], [q.a, q.y0, -h], [q.a, q.vs, -h], [q.a, q.vs, h]], 0.85); this.poly([[q.b, q.y0, -h], [q.b, q.y0, h], [q.b, q.vs, h], [q.b, q.vs, -h]], 0.85);
      if (q.y0 > 0) this.poly([[q.a, q.y0, h], [q.b, q.y0, h], [q.b, q.y0, -h], [q.a, q.y0, -h]], 0.95);
      for (let k = 0; k < T.length - 1; k++) this.poly([[T[k][0], T[k][1], -h], [T[k + 1][0], T[k + 1][1], -h], [T[k + 1][0], T[k + 1][1], h], [T[k][0], T[k][1], h]], 0.75);
      if (q.y0 > 0.3 || q.block) this.ghost((q.a + q.b) / 2, q.y0, 0, q.b - q.a, q.y1 - q.y0, t);
      if (q.fill) this.fill(q, t, o);
    }
    if (o.cap !== false) { this.use(o.capMat, B); this.poly([[0, H, h], [L, H, h], [L, H, -h], [0, H, -h]]); }
    if (o.ends !== false) { this.use(F || B); this.poly([[0, 0, -h], [0, 0, h], [0, H, h], [0, H, -h]]); this.poly([[L, 0, h], [L, 0, -h], [L, H, -h], [L, H, h]]); }
    if (o.skirt) { this.use(o.skirt.mat); const e = o.skirt.t || 0.02, sh = o.skirt.h || 0.12; let u = 0; for (const q of [...op.filter((q) => q.y0 < 0.05), { a: L, b: L }]) { for (const s of [1, -1]) if (o.skirt.side === undefined || o.skirt.side === s) { if (q.a - u > 0.05) this.box((u + q.a) / 2, 0, s * (h + e / 2), q.a - u, sh, e); } u = q.b; } }
    return this.pop();
  }
  // what sits in an opening: 'louvre' (green slatted shutters), 'glass', 'bars' (iron rods), 'grille' (patterned iron), or a list
  fill(q, t, o) {
    const w = q.b - q.a, hh = q.y1 - q.y0, cx = (q.a + q.b) / 2, list = Array.isArray(q.fill) ? q.fill : [q.fill], hx = q.hex ?? 0x2f6b4f;
    this.soft(() => { for (const f of list) this.at(cx, q.y0, 0, () => {
      if (f === 'louvre' || f === 'louvre_open') { const op = f === 'louvre_open' ? q.swing ?? 1.75 : q.swing ?? 0, z = -t / 2 * (q.side ?? 1); frame(this, w, hh, 0.055, 0.07, [M.PAINT, hx, { r: 1.1 }], z * 0.8); for (const s of [-1, 1]) this.push().move(s * (w / 2 - 0.03), 0, z).rotY(-s * op * (q.side ?? 1)).move(-s * (w / 4 - 0.015), 0, 0), louvre(this, w / 2 - 0.05, hh - 0.08, hx), this.pop(); }
      else if (f === 'glass') { frame(this, w, hh, 0.05, 0.05, [q.frame || M.WOOD, q.frameHex ?? 0xb48a5a]); this.mat(M.GLASS, 0xcfe2e2, { r: 0.8 }); const n = q.panes || Math.max(1, Math.round(w / 0.55)); for (let k = 0; k < n; k++) this.box(-w / 2 + (k + 0.5) * w / n, 0.03, 0, w / n - 0.03, hh - 0.06, 0.012); this.use([q.frame || M.WOOD, q.frameHex ?? 0xb48a5a]); for (let k = 1; k < n; k++) this.box(-w / 2 + k * w / n, 0, 0, 0.035, hh, 0.045); if (hh > 1.3) this.box(0, hh * 0.68, 0, w, 0.035, 0.045); }
      else if (f === 'bars') { this.mat(M.PAINT, q.barHex ?? 0x3a3f45, { r: 0.9, metal: 0.4 }); const n = Math.max(3, Math.round(w / 0.115)); for (let k = 1; k < n; k++) this.box(-w / 2 + (k * w) / n, 0, 0, 0.014, hh, 0.014); for (const y of [0.12, hh * 0.5, hh - 0.12]) this.box(0, y, 0, w, 0.022, 0.01); }
      else if (f === 'grille') grille(this, w, hh, q.barHex ?? 0x55606a, q.pattern);
    }); });
  }
  // ---- a rectangular room: four walls facing in, floor, ceiling, light volume. Sides: n = -z, s = +z, e = +x, w = -x
  room(r) {
    const { x0, z0, x1, z1 } = r, y = r.y || 0, h = r.h || 3, t = r.t ?? 0.22, k = t / 2, op = r.open || {}, S = r.skip || ''; const inn = r.wall || this.back, out = r.out === undefined ? this.front : r.out;
    // openings are given at their real x (n, s) or z (e, w); walls run so that their front looks into the room
    const pos = { n: (v) => v - (x0 - k), s: (v) => x1 + k - v, w: (v) => z1 + k - v, e: (v) => v - (z0 - k) }; const W = (s, ax, az, bx, bz) => { if (!S.includes(s)) this.wall(ax, az, bx, bz, y, y + h, { t, front: inn, back: out, open: (op[s] || []).map((q) => ({ ...q, at: pos[s](q.at) })), dado: r.dado && { side: 1, ...r.dado }, skirt: r.skirt && { side: 1, ...r.skirt }, reveal: r.reveal || inn, cap: r.cap, ends: false }); };
    W('n', x0 - k, z0 - k, x1 + k, z0 - k); W('s', x1 + k, z1 + k, x0 - k, z1 + k); W('w', x0 - k, z1 + k, x0 - k, z0 - k); W('e', x1 + k, z0 - k, x1 + k, z1 + k);
    if (r.floor) { this.use(r.floor); this.poly([[x0 - k, y, z1 + k], [x1 + k, y, z1 + k], [x1 + k, y, z0 - k], [x0 - k, y, z0 - k]]); }
    if (r.ceil) { this.use(r.ceil); this.poly([[x0 - k, y + h, z0 - k], [x1 + k, y + h, z0 - k], [x1 + k, y + h, z1 + k], [x0 - k, y + h, z1 + k]]); }
    if (r.amb !== null) this.zone({ x: (x0 + x1) / 2, y: y + h / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2 + k, hy: h / 2 + 0.1, hz: (z1 - z0) / 2 + k, amb: r.amb || [0.34, 0.29, 0.25], sky: r.sky ?? 0.12, id: r.id }); return this;
  }
  // ---- horizontal slab with rectangular holes
  slab(x0, z0, x1, z1, y, o = {}) {
    const t = o.t ?? 0.16, X = [x0, x1], Z = [z0, z1], H = o.holes || []; for (const h of H) { X.push(h[0], h[2]); Z.push(h[1], h[3]); } const xs = [...new Set(X)].filter((v) => v >= x0 && v <= x1).sort((a, b) => a - b), zs = [...new Set(Z)].filter((v) => v >= z0 && v <= z1).sort((a, b) => a - b);
    const open = (a, b) => a <= x0 || a >= x1 || b <= z0 || b >= z1 || H.some((h) => a > h[0] && a < h[2] && b > h[1] && b < h[3]);
    for (let j = 0; j < zs.length - 1; j++) { let i = 0; while (i < xs.length - 1) { const cz = (zs[j] + zs[j + 1]) / 2; if (open((xs[i] + xs[i + 1]) / 2, cz)) { i++; continue; } let e = i; while (e + 1 < xs.length - 1 && !open((xs[e + 1] + xs[e + 2]) / 2, cz)) e++; const a = xs[i], b = xs[e + 1], c = zs[j], d = zs[j + 1]; this.use(o.top, this.front); if (o.top !== null) this.poly([[a, y, d], [b, y, d], [b, y, c], [a, y, c]]); if (o.under !== null) { this.use(o.under, this.back); this.poly([[a, y - t, c], [b, y - t, c], [b, y - t, d], [a, y - t, d]]); } i = e + 1; } }
    this.use(o.edge || o.under, this.back); if (o.edge !== null) for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1], mx = (a + b) / 2, mz = (c + d) / 2, e = 1e-3; if (open(mx, mz)) continue; if (open(a - e, mz)) this.poly([[a, y - t, c], [a, y - t, d], [a, y, d], [a, y, c]]); if (open(b + e, mz)) this.poly([[b, y - t, d], [b, y - t, c], [b, y, c], [b, y, d]]); if (open(mx, c - e)) this.poly([[b, y - t, c], [a, y - t, c], [a, y, c], [b, y, c]]); if (open(mx, d + e)) this.poly([[a, y - t, d], [b, y - t, d], [b, y, d], [a, y, d]]); }
    return this;
  }
  // ---- a straight flight. Real steps to look at, a smooth hidden ramp to walk on. Climbs towards +z of its yaw.
  stairs(o) {
    const { w = 1.1, n = 10, rise = 0.165, run = 0.28 } = o, T = o.tread || [M.PLASTER, 0x9c3b2e, { r: 0.6 }], R = o.riser || T, S = o.side || R, L = n * run, H = n * rise, nose = o.nose ?? 0.015;
    this.push().move(o.x || 0, o.y || 0, o.z || 0).rotY(o.yaw || 0);
    this.soft(() => {
      for (let k = 0; k < n; k++) { const z = k * run, y = k * rise; this.use(R); this.poly([[w / 2, y, z], [-w / 2, y, z], [-w / 2, y + rise, z], [w / 2, y + rise, z]], [0.75, 0.75, 1, 1]); this.use(T); this.poly([[-w / 2, y + rise, z + run], [w / 2, y + rise, z + run], [w / 2, y + rise, z - nose], [-w / 2, y + rise, z - nose]], [0.8, 0.8, 1, 1]); if (o.edge) { this.use(o.edge); this.box(0, y + rise - 0.002, z + 0.02, w * 0.98, 0.006, 0.05, { skip: 'b' }); } }
      if (o.closed !== false) { this.use(S); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const z = k * run, y0 = o.under === 'slab' ? Math.max(0, k * rise - 0.22) : 0, q = [[s * w / 2, y0, z], [s * w / 2, o.under === 'slab' ? Math.max(0, (k + 1) * rise - 0.22) : 0, z + run], [s * w / 2, (k + 1) * rise, z + run], [s * w / 2, (k + 1) * rise, z]]; this.poly(s > 0 ? q.reverse() : q); } if (o.under === 'slab') { this.use(o.belly || S); this.poly([[-w / 2, -0.22, 0], [w / 2, -0.22, 0], [w / 2, H - 0.22, L], [-w / 2, H - 0.22, L]]); } }
    });
    this.ghostly((g) => { const a = -0.5 * run, b = (n - 0.5) * run; g.poly([[-w / 2, 0, a], [-w / 2, H, b], [w / 2, H, b], [w / 2, 0, a]].reverse()); g.poly([[-w / 2, H, b], [-w / 2, H, L + 0.02], [w / 2, H, L + 0.02], [w / 2, H, b]].reverse()); if (o.wallsUnder !== false && H > 1) { g.box(-w / 2, 0, L * 0.72, 0.04, H * 0.72, L * 0.5); g.box(w / 2, 0, L * 0.72, 0.04, H * 0.72, L * 0.5); } });
    if (o.rail) for (const s of o.rail === 'both' ? [-1, 1] : [o.rail === 'left' ? 1 : -1]) this.railing([[s * (w / 2 - 0.05), rise, 0], [s * (w / 2 - 0.05), H, L - run]], o.railing || {});
    const top = this.pt(0, H, L); this.pop(); return top;
  }
  ramp(x, y, z, yaw, w, L, H, skin) { this.push().move(x, y, z).rotY(yaw); this.use(skin, this.front); this.poly([[-w / 2, 0, 0], [-w / 2, H, L], [w / 2, H, L], [w / 2, 0, 0]].reverse()); this.pop(); return this; }
  // ---- railings along a line of floor points
  railing(pts, o = {}) {
    const h = o.h ?? 0.95, k = o.kind || 'bars', m = o.mat || [M.PAINT, 0x3a3f45, { r: 0.8, metal: 0.5 }], rail = o.top || m;
    this.soft(() => { for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), H = b[1] - a[1], up = (p, d) => [p[0], p[1] + d, p[2]], at = (f, d) => [a[0] + (b[0] - a[0]) * f, a[1] + H * f + d, a[2] + (b[2] - a[2]) * f]; if (L < 0.05) continue;
      this.use(rail); this.beam(up(a, h), up(b, h), o.tw || 0.06, o.th || 0.045, { caps: true }); this.use(m);
      if (k === 'pipe') { for (const f of [0.35, 0.68]) this.beam(up(a, h * f), up(b, h * f), 0.035, 0.035); const n = Math.max(1, Math.round(L / 1.6)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0); this.box(p[0], p[1], p[2], 0.045, h, 0.045, { skip: 'tb' }); } }
      else if (k === 'glass') { this.mat(M.GLASS, 0xd6ecec, { r: 0.7 }); this.beam(up(a, h * 0.5), up(b, h * 0.5), 0.012, h * 0.86); this.use(m); const n = Math.max(1, Math.round(L / 1.4)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0); this.box(p[0], p[1], p[2], 0.05, h, 0.05, { skip: 'tb' }); } }
      else if (k === 'jali') { this.beam(up(a, h * 0.46), up(b, h * 0.46), 0.08, h * 0.88); }
      else { this.beam(up(a, 0.09), up(b, 0.09), 0.03, 0.02); const n = Math.max(2, Math.round(L / 0.12)); for (let q = 0; q <= n; q++) { const p = at(q / n, 0.09), post = q % 10 === 0; this.box(p[0], p[1] - (post ? 0.09 : 0), p[2], post ? 0.03 : 0.013, h - (post ? 0 : 0.09), post ? 0.03 : 0.013, { skip: 'tb' }); } if (k === 'deco') { const c = Math.max(1, Math.round(L / 0.48)); for (let q = 0; q < c; q++) { const p = at((q + 0.5) / c, h * 0.52); this.push().move(...p).rotY(Math.atan2(-(b[2] - a[2]), b[0] - a[0])).rotX(Math.PI / 2); this.torus(0, 0, 0, 0.15, 0.009, 14, 4); this.torus(0, 0, 0, 0.07, 0.008, 10, 4); this.pop(); } } }
    } });
    this.ghostly((g) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; g.poly([[a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1] + 1.15, b[2]], [a[0], a[1] + 1.15, a[2]]]); } }); return this;
  }
  // ---- moving pieces
  part(o) { const m = new Mesh(); o.make(m); const p = this.pt(o.x || 0, o.y || 0, o.z || 0); this.parts.push({ id: o.id || 'part' + this.parts.length, kind: o.kind || 'part', p, yaw: this.head(o.yaw || 0), spin: o.spin || null, slide: o.slide ? this.dir(...o.slide).map((v) => v * Math.hypot(...o.slide)) : null, swing: o.swing || 0, solid: !!o.solid, auto: o.auto ?? 0, open: o.open || 0, rate: o.rate || 2.2, on: o.on || 'always', m }); return this; }
  // hinged or sliding door leaf in an opening. (x,y,z) = middle of the sill, yaw = way you face when walking through
  door(o) {
    const { w = 0.9, h = 2.05, kind = 'panel', hex = 0x2f6b4f } = o, id = o.id || 'door' + this.parts.length, leaf = (m, lw, k) => (DOORS[kind] || DOORS.panel)(m, lw, h, hex, k), two = o.two ?? w > 1.15; if (o.frame !== false) this.push().move(o.x, o.y || 0, o.z).rotY(o.yaw || 0), frame(this, w, h, 0.06, o.t || 0.12, [M.PAINT, o.frameHex ?? hex, { r: 1.1 }], 0, true), this.pop();
    this.push().move(o.x, o.y || 0, o.z).rotY(o.yaw || 0); const lw = (two ? w / 2 : w) - 0.02;
    for (const s of two ? [1, -1] : [o.hinge === 'right' ? -1 : 1]) { const base = { id, kind: 'door', solid: true, auto: o.auto ?? 1.5, open: o.open || 0, rate: o.rate, on: 'always' }; if (kind === 'slide' || kind === 'collapsible') this.part({ ...base, x: s * lw / 2, slide: [s * lw * (kind === 'slide' ? 0.96 : 0.8), 0, 0], make: (m) => leaf(m, lw, s) }); else this.part({ ...base, x: s * (w / 2 - 0.01), swing: s * (o.out ? 1 : -1) * 1.72, make: (m) => { m.push().move(-s * lw / 2, 0, 0); leaf(m, lw, s); m.pop(); } }); }
    this.pop(); if (o.name) this.anchor(o.name, o.x, o.y || 0, o.z, o.yaw || 0); return this;
  }
  // ---- light, points, writing, openings in the street
  lamp(x, y, z, r, c, o = {}) { this.lampsL.push({ p: this.pt(x, y, z), r, c, d: o.dir ? this.dir(...o.dir) : [0, 0, 0], cone: o.cone || 0, on: o.on || 'always', fl: o.flicker || 0, id: o.id || null, zone: o.zone ?? -1 }); return this; }
  zone(o) { this.zones.push({ id: o.id || null, p: this.pt(o.x, o.y, o.z), hx: o.hx, hy: o.hy, hz: o.hz, yaw: this.head(o.yaw || 0), amb: o.amb, sky: o.sky ?? 0 }); return this.zones.length - 1; }
  anchor(name, x, y, z, yaw = 0) { this.anchors[name] = { p: this.pt(x, y, z), yaw: this.head(yaw) }; return this; }
  board(o) { this.boards.push({ ...o, p: this.pt(o.x || 0, o.y || 0, o.z || 0), yaw: this.head(o.yaw || 0) }); return this; }
  hole(o) { const p = this.pt(o.x, 0, o.z); this.holes.push({ x: p[0], z: p[2], hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0) }); return this; }
  void(o) { const p = this.pt(o.x, 0, o.z); this.voids.push({ x: p[0], z: p[2], hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0) }); return this; }
  // moving walkway or escalator: carries whoever stands on it
  belt(o) { const p = this.pt(o.x, o.y || 0, o.z); this.belts.push({ x: p[0], z: p[2], y0: p[1] + (o.y0 ?? -0.3), y1: p[1] + (o.y1 ?? 3), hx: o.hx, hz: o.hz, yaw: this.head(o.yaw || 0), v: this.dir(...o.dir).map((q) => q * (o.speed || 0.5)), id: o.id || null }); return this; }
  // ---- everything as plain data. {vis, col, parts, lamps, zones, anchors, boards, holes, voids, belts}
  data() {
    const idx = [], mk = [...this.marksI, [this.i.length, 0]]; for (let k = 0; k < mk.length - 1; k++) if (mk[k][1]) for (let j = mk[k][0]; j < mk[k + 1][0]; j++) idx.push(this.i[j]);
    const base = this.p.length / 3, pos = Float32Array.from([...chunk(this.p), ...chunk(this.gh.p)].flat()); for (const j of this.gh.i) idx.push(j + base);
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (const j of idx) for (let a = 0; a < 3; a++) { const v = pos[j * 3 + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
    return { o: this.o, vis: this.i.length ? this.build() : null, col: idx.length ? { bvh: buildBVH(pos, idx), min: mn, max: mx } : null, parts: this.parts.map(({ m, ...p }) => ({ ...p, vis: m.build(), col: p.solid ? solidOf(m) : null })), lamps: this.lampsL, zones: this.zones, anchors: this.anchors, boards: this.boards, holes: this.holes, voids: this.voids, belts: this.belts };
  }
}
const chunk = (a) => { const r = []; for (let k = 0; k < a.length; k += 20000) r.push(a.slice(k, k + 20000)); return r; };
const solidOf = (m) => { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let k = 0; k < m.p.length; k++) { const a = k % 3; if (m.p[k] < mn[a]) mn[a] = m.p[k]; if (m.p[k] > mx[a]) mx[a] = m.p[k]; } return { bvh: buildBVH(Float32Array.from(m.p), m.i), min: mn, max: mx }; };
const arcTop = (q) => { if (!q.arch) return [[q.a, q.y1], [q.b, q.y1]]; const T = [], n = q.seg || 10, c = (q.a + q.b) / 2, w = (q.b - q.a) / 2, r = q.y1 - q.vs; for (let k = 0; k <= n; k++) { const a = Math.PI - (Math.PI * k) / n; T.push([c + Math.cos(a) * w, q.vs + Math.sin(a) * r]); } return T; };

// ---- joinery drawn around x = 0, sill at y = 0, in the plane z = 0
function frame(m, w, h, b, d, skin, z = 0, noSill) { m.mat(...skin); for (const s of [-1, 1]) m.box(s * (w / 2 - b / 2), 0, z, b, h, d); m.box(0, h - b, z, w - b * 2, b, d); if (!noSill) m.box(0, 0, z, w - b * 2, b, d); }
function louvre(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1.1 }); const b = 0.055, n = Math.max(4, Math.round((h - 0.2) / 0.075)); for (const s of [-1, 1]) m.box(s * (w / 2 - b / 2), 0, 0, b, h, 0.032); for (const y of [0, h * 0.5 - b / 2, h - b]) m.box(0, y, 0, w - b * 2, b, 0.032); const iw = w - b * 2; for (let k = 0; k < n; k++) { const y = 0.075 + ((h - 0.15) * (k + 0.5)) / n; if (Math.abs(y - h * 0.5) < 0.04) continue; m.poly([[-iw / 2, y - 0.03, 0.014], [iw / 2, y - 0.03, 0.014], [iw / 2, y + 0.03, -0.012], [-iw / 2, y + 0.03, -0.012]]); m.poly([[iw / 2, y - 0.034, 0.012], [-iw / 2, y - 0.034, 0.012], [-iw / 2, y + 0.026, -0.014], [iw / 2, y + 0.026, -0.014]], 0.8); } m.beam([0, 0.1, 0.022], [0, h - 0.1, 0.022], 0.014); }
function grille(m, w, h, hex, pattern = 'deco') { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.4 }); const R = (x, y, sx, sy) => m.box(x, y, 0, sx, sy, 0.012); R(0, 0, w, 0.02); R(0, h - 0.02, w, 0.02); for (const s of [-1, 1]) R(s * (w / 2 - 0.01), 0, 0.02, h); if (pattern === 'diamond') { const s = 0.16, n = Math.ceil((w + h) / s); for (let k = -n; k < n; k++) for (const d of [1, -1]) { const x0 = k * s; let a = [x0, 0], b = [x0 + d * h, h]; const cl = (p, q) => { const lim = w / 2; if (p[0] < -lim || p[0] > lim) { const t = ((p[0] < 0 ? -lim : lim) - p[0]) / (q[0] - p[0]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; } return p; }; if (Math.max(a[0], b[0]) < -w / 2 || Math.min(a[0], b[0]) > w / 2) continue; a = cl(a, b); b = cl(b, a); if (Math.abs(a[1] - b[1]) > 0.04) m.beam([a[0], a[1], 0], [b[0], b[1], 0], 0.01); } } else { const n = Math.max(2, Math.round(w / 0.16)); for (let k = 1; k < n; k++) R(-w / 2 + (k * w) / n, 0, 0.012, h); const c = Math.max(1, Math.round(w / 0.42)); for (const y of h > 1 ? [h * 0.25, h * 0.75] : [h * 0.5]) for (let k = 0; k < c; k++) { m.push().move(-w / 2 + ((k + 0.5) * w) / c, y, 0).rotX(Math.PI / 2); m.torus(0, 0, 0, Math.min(0.15, w / c / 2.4), 0.007, 14, 4); m.pop(); } } }
const DOORS = {
  panel(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.038); for (const [y, k] of [[0.12, h * 0.36], [h * 0.36 + 0.24, h * 0.6 - 0.36]]) for (const s of w > 0.6 ? [-1, 1] : [0]) for (const z of [-1, 1]) m.box(s * w * 0.225, y, z * 0.024, w * (s ? 0.33 : 0.7), k, 0.014); m.mat(M.BRUSHED, 0xd9b66a); for (const z of [-1, 1]) m.sphere(w * 0.38, h * 0.47, z * 0.05, 0.026, 8, 6); },
  flush(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.035); m.mat(M.BRUSHED, 0xcfcfcf); for (const z of [-1, 1]) m.box(w * 0.36, h * 0.46, z * 0.04, 0.13, 0.02, 0.02); },
  louvre(m, w, h, hex) { louvre(m, w, h, hex); },
  plank(m, w, h, hex) { m.mat(M.WOOD, hex, { r: 1 }); m.box(0, 0, 0, w, h, 0.035); m.mat(M.STEEL, 0x50545a); for (const y of [h * 0.18, h * 0.8]) for (const z of [-1, 1]) m.box(0, y, z * 0.022, w * 0.94, 0.04, 0.008); },
  tin(m, w, h, hex) { m.mat(M.TIN, hex); m.box(0, 0, 0, w, h, 0.02); m.mat(M.STEEL, 0x8a8f94); for (const y of [0.05, h * 0.5, h - 0.08]) m.box(0, y, 0.016, w, 0.04, 0.02); },
  glass(m, w, h, hex) { m.mat(M.BRUSHED, hex); for (const s of [-1, 1]) m.box(s * (w / 2 - 0.02), 0, 0, 0.04, h, 0.04); m.box(0, 0, 0, w, 0.08, 0.04); m.box(0, h - 0.06, 0, w, 0.06, 0.04); m.mat(M.GLASS, 0xd2e6e6, { r: 0.7 }); m.box(0, 0.08, 0, w - 0.06, h - 0.14, 0.01); m.mat(M.BRUSHED, 0xd8d8d8); for (const z of [-1, 1]) m.box(w * 0.38, h * 0.4, z * 0.05, 0.025, 0.4, 0.025); },
  slide(m, w, h, hex) { DOORS.glass(m, w, h, hex); },
  collapsible(m, w, h, hex) { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.5 }); const n = Math.max(4, Math.round(w / 0.11)); for (let k = 0; k <= n; k++) m.box(-w / 2 + (k * w) / n, 0, 0, 0.02, h, 0.02); for (let k = 0; k < n; k += 1) for (const y of [0.25, h * 0.38, h * 0.62, h - 0.45]) { const a = -w / 2 + (k * w) / n, b = a + w / n; m.beam([a, y, 0.014], [b, y + 0.2, 0.014], 0.012, 0.005); m.beam([b, y, -0.014], [a, y + 0.2, -0.014], 0.012, 0.005); } },
};
// Rolling shop shutter, `up` 0 closed .. 1 rolled away
function rollShutter(m, w, h, hex, up = 0) { m.mat(M.TIN, hex, { r: 0.9 }); const y0 = (h - 0.3) * up, n = Math.max(1, Math.round((h - 0.3 - y0) / 0.09)); for (let k = 0; k < n; k++) { const y = y0 + (k * (h - 0.3 - y0)) / n, d = (h - 0.3 - y0) / n; m.poly([[-w / 2, y, 0.012], [w / 2, y, 0.012], [w / 2, y + d * 0.55, 0.03], [-w / 2, y + d * 0.55, 0.03]]); m.poly([[-w / 2, y + d * 0.55, 0.03], [w / 2, y + d * 0.55, 0.03], [w / 2, y + d, 0.012], [-w / 2, y + d, 0.012]]); } m.mat(M.STEEL, 0x767b80); m.box(0, h - 0.3, 0.02, w + 0.1, 0.3, 0.3); if (y0 < h - 0.4) m.box(0, y0, 0.02, w, 0.05, 0.04); for (const s of [-1, 1]) m.box(s * (w / 2 + 0.03), 0, 0.02, 0.06, h - 0.3, 0.07); }

$4 = { Mesh: $0.Mesh, M: $3.MAT_IDS, Cell: Cell, solidOf: solidOf, frame: frame, louvre: louvre, grille: grille, DOORS: DOORS, rollShutter: rollShutter }; __reg["src/world/cell.js"] = $4;
}
// ---- src/places/props.js
{
const M = $3.MAT_IDS;
// Small things that make a room or a stall look lived in. Each draws round x = 0, z = 0 with its foot on y = 0,
// into any Mesh or Cell. Few triangles: the shape carries it, not the detail.


const T = Math.PI * 2;

// hanging or lying cloth: a sheet w wide and h long with soft folds, drawn on both sides. Hangs down from y = 0.
function cloth(m, w, h, hex, o = {}) {
  const n = o.n || Math.max(6, Math.round(w / 0.14)), amp = o.amp ?? 0.03, f = o.folds || Math.max(2, w * 2.6), ph = o.ph || 0, sag = o.sag || 0, P = (u, v) => [(u - 0.5) * w * (1 - 0.05 * v), -v * h - sag * (1 - (2 * u - 1) ** 2), Math.sin(u * f * T + ph) * amp * (0.35 + v) + (o.lean || 0) * v];
  m.mat(M.FABRIC, hex, { r: 1.1 }); const rows = o.border ? [[0, 0.9, hex], [0.9, 1, o.border]] : [[0, 1, hex]];
  for (const [a, b, c] of rows) { m.mat(M.FABRIC, c, { r: 1.1 }); for (let k = 0; k < n; k++) { const q = [P(k / n, b), P((k + 1) / n, b), P((k + 1) / n, a), P(k / n, a)]; m.poly(q); m.poly(q.slice().reverse()); } }
}
function bench(m, L = 1.4, h = 0.42, hex = 0x8a5a36, d = 0.3) { m.mat(M.WOOD, hex); m.bbox(0, h - 0.045, 0, L, 0.045, d, 0.012); for (const s of [-1, 1]) { m.beam([s * (L / 2 - 0.16), h - 0.04, -d * 0.34], [s * (L / 2 - 0.09), 0, -d * 0.44], 0.05); m.beam([s * (L / 2 - 0.16), h - 0.04, d * 0.34], [s * (L / 2 - 0.09), 0, d * 0.44], 0.05); } m.box(0, h * 0.42, 0, L - 0.26, 0.03, 0.03); }
function stool(m, h = 0.26, hex = 0x7a4a2c) { m.mat(M.WOOD, hex); m.bbox(0, h - 0.035, 0, 0.4, 0.035, 0.28, 0.01); for (const s of [-1, 1]) m.box(s * 0.15, 0, 0, 0.03, h - 0.03, 0.24); }
function claycup(m, s = 1) { m.mat(M.TERRACOTTA, 0xc98a63); m.lathe([[0, 0], [0.021 * s, 0], [0.034 * s, 0.06 * s], [0.03 * s, 0.06 * s], [0.02 * s, 0.014 * s], [0, 0.014 * s]], { seg: 8 }); }
function cupStack(m, n = 6) { m.mat(M.TERRACOTTA, 0xbf8560); const p = [[0, 0]]; for (let k = 0; k < n; k++) p.push([0.022, k * 0.032 + 0.001], [0.035, k * 0.032 + 0.03]); p.push([0, n * 0.032]); m.lathe(p, { seg: 8, crease: 10 }); }
function kettle(m, s = 1) {
  m.push().scale(s); m.mat(M.BRUSHED, 0xc3c6c4, { r: 0.8 }); m.lathe([[0, 0], [0.11, 0], [0.135, 0.03], [0.14, 0.09], [0.11, 0.15], [0.06, 0.18], [0.055, 0.19], [0.02, 0.205], [0.02, 0.225], [0, 0.23]], { seg: 16 });
  m.tube([[0.12, 0.05, 0], [0.19, 0.09, 0], [0.24, 0.17, 0]], (t) => 0.026 - 0.013 * t, 8); m.mat(M.PAINT, 0x2a2626); m.tube([[-0.1, 0.15, 0], [-0.1, 0.25, 0], [0, 0.31, 0], [0.09, 0.25, 0], [0.09, 0.16, 0]], 0.008, 6); m.pop();
}
function jar(m, fill, lid = 0xc9302c) { m.mat(M.PAINT, fill, { r: 0.9 }); m.lathe([[0, 0], [0.075, 0], [0.077, 0.13]], { seg: 12 }); m.mat(M.PAINT, 0xe4efe9, { r: 0.5 }); m.lathe([[0.077, 0.13], [0.077, 0.18], [0.06, 0.2]], { seg: 12 }); m.mat(M.PAINT, lid); m.cyl(0, 0.2, 0, 0.066, 0.062, 0.035, 12); }
function stove(m) { m.mat(M.TERRACOTTA, 0xa9663f); m.lathe([[0, 0], [0.2, 0], [0.22, 0.06], [0.19, 0.3], [0.13, 0.3], [0.12, 0.24], [0, 0.24]], { seg: 14 }); m.mat(M.PAINT, 0xff7a2a, { e: 0.95 }); m.cyl(0, 0.24, 0, 0.115, 0.1, 0.012, 12); m.mat(M.PAINT, 0x2a1a14); m.box(0, 0.05, 0.195, 0.12, 0.1, 0.03); }
function bucket(m, hex = 0x2a78c8, h = 0.28) { m.mat(M.PAINT, hex, { r: 0.7 }); m.lathe([[0, 0], [0.11, 0], [0.15, h], [0.16, h], [0.155, h + 0.015], [0.142, h], [0.105, 0.03], [0, 0.03]], { seg: 14 }); m.mat(M.STEEL, 0x9a9da0); m.tube([[-0.15, h, 0], [-0.1, h + 0.1, 0.05], [0.1, h + 0.1, 0.05], [0.15, h, 0]], 0.005, 5); }
function trunk(m, hex = 0x2f6f63, w = 0.75) { m.mat(M.PAINT, hex, { r: 0.8 }); m.bbox(0, 0, 0, w, 0.24, 0.42, 0.015); m.bbox(0, 0.245, 0, w + 0.015, 0.07, 0.435, 0.02); m.mat(M.BRUSHED, 0xcab27a); m.box(0, 0.18, 0.215, 0.06, 0.09, 0.015); for (const s of [-1, 1]) for (const y of [0.01, 0.2]) m.box(s * (w / 2 - 0.03), y, 0.212, 0.06, 0.05, 0.012); m.mat(M.PAINT, 0xf3e2b0); m.box(0, 0.09, 0.212, w * 0.42, 0.05, 0.004); }
function suitcase(m, hex = 0x8a3b32, w = 0.62) { m.mat(M.FABRIC, hex, { r: 0.8 }); m.bbox(0, 0, 0, w, 0.42, 0.2, 0.035); m.mat(M.PAINT, 0xe6cf9a); for (const s of [-1, 1]) m.box(s * w * 0.27, 0.005, 0, 0.035, 0.42, 0.208); m.mat(M.PAINT, 0x2a2220); m.tube([[-0.08, 0.42, 0], [-0.07, 0.46, 0], [0.07, 0.46, 0], [0.08, 0.42, 0]], 0.01, 5); }
function sack(m, hex = 0xc9b083, s = 1) { m.mat(M.FABRIC, hex, { r: 1.2 }); m.push().scale(s, s, s * 0.8); m.lathe([[0, 0], [0.24, 0.02], [0.3, 0.16], [0.28, 0.42], [0.2, 0.6], [0.07, 0.68], [0.12, 0.78], [0, 0.76]], { seg: 12, crease: 50 }); m.pop(); }
function bundle(m, hex = 0xd9803a) { m.mat(M.FABRIC, hex, { r: 1.2 }); m.push().scale(1, 0.75, 0.9); m.sphere(0, 0.25, 0, 0.27, 12, 7); m.pop(); m.beam([0, 0.34, 0], [0.13, 0.48, 0.03], 0.07, 0.04, { caps: true }); m.beam([0, 0.34, 0], [-0.12, 0.47, -0.04], 0.07, 0.04, { caps: true }); }
// a lying stack of books or papers; every one a little askew
const COVERS = [0xb8322f, 0x2468b0, 0xe8b45a, 0x2f6b4f, 0xf3e6c8, 0x7a3f73, 0xd97a2b, 0x3c78b4, 0x8a3b32, 0xdcd2b4, 0x1f4e6c, 0xe2a7a0];
const cover = (k) => COVERS[((k * 7919) >>> 3) % COVERS.length];
function bookPile(m, n, seed = 1, w = 0.2, d = 0.27) { let y = 0; for (let k = 0; k < n; k++) { const h = 0.022 + ((seed * 13 + k * 7) % 5) * 0.007, a = (((seed * 31 + k * 17) % 11) - 5) * 0.03; m.push().move((((seed + k * 5) % 7) - 3) * 0.004, y, 0).rotY(a); m.mat(M.PAINT, cover(seed * 5 + k * 3), { r: 1.4 }); m.box(0, 0, 0, w, h, d); m.mat(M.PAINT, 0xf2e9d2, { r: 1.5 }); m.box(0.004, 0.004, 0, w, h - 0.008, d - 0.01, { skip: 'tb' }); m.pop(); y += h; } return y; }
// standing row of books from x0 to x1, spines to +z, some leaning
function bookRow(m, x0, x1, y, z, seed, o = {}) { let x = x0, k = 0; const H = o.h || 0.23; while (x < x1 - 0.015) { const r = (Math.imul(seed * 73856093 + k * 19349663, 83492791) >>> 8) & 1023, w = 0.02 + (r % 7) * 0.006, h = H * (0.74 + ((r >> 3) % 9) * 0.032), c = o.grey && r % 3 ? 0xd9cbab : cover(r); m.mat(M.PAINT, c, { r: 1.4 }); const tilt = r % 13 === 0 ? 0.13 : 0; m.push().move(x + w / 2, y, z).rotZ(tilt); m.box(0, 0, 0, w - 0.002, h, o.d || 0.15, { skip: 'bn' }); if (r % 4 === 0) { m.mat(M.PAINT, 0xf1dca2, { r: 1.4 }); m.box(0, h * 0.62, (o.d || 0.15) / 2, w - 0.004, h * 0.16, 0.002, { skip: 'btnew' }); } m.pop(); x += w + (tilt ? 0.03 : 0); k++; } }
// 0.92 x 1.95 plank cot with mattress, sheet folded over the side and pillow at -z
function cot(m, sheet = 0x8fb7c9, o = {}) {
  m.mat(M.WOOD, 0x6b4128); for (const x of [-0.42, 0.42]) for (const z of [-0.93, 0.93]) m.box(x, 0, z, 0.07, z < 0 ? 0.72 : 0.5, 0.07); m.box(0, 0.3, 0, 0.9, 0.08, 1.92); m.box(0, 0.52, -0.94, 0.8, 0.14, 0.03);
  m.mat(M.FABRIC, o.tick || 0xe9e0cc); m.bbox(0, 0.38, 0.02, 0.86, 0.09, 1.86, 0.03); m.mat(M.FABRIC, sheet, { r: 1.2 }); m.bbox(0, 0.455, 0.12, 0.88, 0.03, 1.6, 0.012);
  for (const s of [-1, 1]) m.at(s * 0.45, 0.475, 0.12, () => { m.rotY(s * Math.PI / 2); cloth(m, 1.58, 0.15, sheet, { amp: 0.012, folds: 5, n: 14 }); });
  m.mat(M.FABRIC, o.pillow || 0xf6efe0); m.push().move(0.02, 0.475, -0.7).rotY(0.08); m.bbox(0, 0, 0, 0.58, 0.11, 0.32, 0.045); m.pop();
  if (o.quilt) { m.mat(M.FABRIC, o.quilt); m.push().move(-0.05, 0.485, 0.72).rotY(-0.1); m.bbox(0, 0, 0, 0.62, 0.07, 0.36, 0.03); m.mat(M.FABRIC, 0xf59a1b); m.bbox(0.02, 0.07, 0, 0.6, 0.04, 0.32, 0.018); m.pop(); }
}
// mosquito net over a cot: strings to four corners, the net rolled up over them for the day
function net(m, hex = 0xd6e9e2, h = 1.95) {
  m.mat(M.FABRIC, hex, { r: 1.2 }); const c = [[-0.43, -0.92], [0.43, -0.92], [0.43, 0.92], [-0.43, 0.92]]; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], n = 6, q = []; for (let i = 0; i <= n; i++) { const t = i / n; q.push([a[0] + (b[0] - a[0]) * t, h - 0.1 * Math.sin(t * Math.PI), a[1] + (b[1] - a[1]) * t]); } m.tube(q, (t) => 0.035 + 0.014 * Math.sin(t * 19 + k), 6); }
  const top = [[-0.43, h, 0.92], [0.43, h, 0.92], [0.43, h, -0.92], [-0.43, h, -0.92]]; void top; m.push().move(-0.43, h, -0.92); m.rotY(0.4); cloth(m, 0.24, 1.05, hex, { amp: 0.03, folds: 2, n: 8 }); m.pop(); m.mat(M.PAINT, 0xe8e0cc); for (const [x, z] of c) m.beam([x, h, z], [x * 1.25, h + 0.5, z * 1.08], 0.008);
}
function tinShelf(m, w = 0.8, h = 1.5, hex = 0x6f8f8a) { m.mat(M.PAINT, hex, { r: 0.9, metal: 0.2 }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * (w / 2 - 0.015), 0, z * 0.135, 0.03, h, 0.03); for (let k = 0; k < 4; k++) m.box(0, 0.12 + (k * (h - 0.16)) / 3, 0, w, 0.025, 0.3); }
// clothes on wall hooks, back against z = 0
function hooks(m, list) { const n = list.length; m.mat(M.WOOD, 0x5e3a22); m.box(0, -0.03, 0.012, n * 0.3, 0.07, 0.024); list.forEach((hex, k) => { const x = (k - (n - 1) / 2) * 0.3; m.mat(M.BRUSHED, 0xb0a890); m.box(x, 0, 0.04, 0.02, 0.02, 0.06); if (hex) m.at(x, 0.01, 0.065, () => cloth(m, 0.27, 0.62 + (k % 2) * 0.12, hex, { amp: 0.028, folds: 2.2, n: 8, ph: k })); }); }
function tube(m, L = 1.2, e = 0.9) { m.mat(M.PAINT, 0xe8ecec); m.box(0, 0, 0, L + 0.08, 0.05, 0.05); m.mat(M.PAINT, 0xeaf2ff, { e, night: true }); m.box(0, -0.035, 0, L, 0.032, 0.032); }
function bulb(m, drop = 0.4) { m.mat(M.PAINT, 0x222222); m.box(0, -drop, 0, 0.008, drop, 0.008); m.cyl(0, -drop - 0.05, 0, 0.02, 0.018, 0.05, 8); m.mat(M.PAINT, 0xffe2a8, { e: 1, night: true }); m.sphere(0, -drop - 0.085, 0, 0.036, 10, 7); }
function fanBlades(m) { m.mat(M.PAINT, 0xd9cfb8); m.cyl(0, -0.06, 0, 0.1, 0.09, 0.09, 12); for (let k = 0; k < 3; k++) { m.push().rotY((k * T) / 3); m.beam([0.09, 0, 0], [0.62, 0, 0], 0.13, 0.008, { caps: true }); m.pop(); } }
function pot(m, leaf = 0x3f8f4a, s = 1) { m.push().scale(s); m.mat(M.TERRACOTTA, 0xb8693f); m.lathe([[0, 0], [0.09, 0], [0.13, 0.2], [0.15, 0.2], [0.15, 0.24], [0.12, 0.24], [0.115, 0.21], [0, 0.21]], { seg: 10 }); for (let k = 0; k < 17; k++) { m.mat(M.PAINT, k % 3 ? leaf : leaf + 0x141c0c, { r: 1.3 }); const a = k * 2.4, L = 0.2 + 0.055 * (k % 4), o = 0.07 + 0.05 * ((k * 5) % 4), c = Math.cos(a), d = Math.sin(a), Q = [[0.02 + 0.02 * (k % 3), 0.22, 0.014], [0.03 + o * 0.6, 0.22 + L * 0.72, 0.034], [0.04 + o * 1.5, 0.22 + L * 0.9, 0.003]].map(([r, y, w]) => [[c * r - d * w, y, d * r + c * w], [c * r + d * w, y, d * r - c * w]]); for (let i = 0; i < 2; i++) { const q = [Q[i][0], Q[i][1], Q[i + 1][1], Q[i + 1][0]]; m.poly(q); m.poly(q.slice().reverse()); } } m.pop(); }
// porter's two-wheeled hand trolley, handle towards -z
function trolley(m, load = 1) {
  m.mat(M.PAINT, 0x3568a8, { r: 0.8, metal: 0.3 }); m.box(0, 0.34, 0, 0.78, 0.05, 1.5); for (const s of [-1, 1]) { m.beam([s * 0.36, 0.36, -0.72], [s * 0.36, 1.0, -0.98], 0.04); m.box(s * 0.36, 0, 0.6, 0.04, 0.34, 0.04); m.push().move(s * 0.44, 0.24, -0.35).rotZ(Math.PI / 2); m.mat(M.RUBBER, 0x2b2b2e); m.cyl(0, -0.03, 0, 0.24, 0.24, 0.06, 14); m.mat(M.PAINT, 0xe4c23c); m.cyl(0, -0.036, 0, 0.12, 0.12, 0.072, 10); m.pop(); m.mat(M.PAINT, 0x3568a8, { r: 0.8, metal: 0.3 }); } m.beam([-0.38, 1.0, -0.98], [0.38, 1.0, -0.98], 0.045, 0.045, { caps: true });
  if (load) { m.at(-0.16, 0.39, 0.32, () => { trunk(m, 0x9c3b2e, 0.72); }); m.at(0.02, 0.39, -0.25, () => { m.rotY(0.1); suitcase(m, 0x2f5f8f); }); m.at(0.06, 0.71, 0.3, () => bundle(m, 0xe0b23c)); }
}
// three-armed municipal lamp post; returns nothing, lamps are the cell's business
function lampPost(m, h = 7) { m.mat(M.PAINT, 0x4f6f7a, { r: 0.8, metal: 0.3 }); m.lathe([[0.16, 0], [0.16, 0.5], [0.09, 0.62], [0.065, h * 0.66], [0.1, h * 0.67], [0.05, h * 0.69], [0.04, h], [0, h]], { seg: 10 }); for (let k = 0; k < 3; k++) { m.push().rotY((k * T) / 3); m.tube([[0, h - 0.5, 0], [0.3, h + 0.05, 0], [0.75, h + 0.12, 0]], 0.028, 6); m.mat(M.PAINT, 0xffe9bd, { e: 1, night: true }); m.sphere(0.78, h - 0.02, 0, 0.15, 10, 7); m.mat(M.PAINT, 0x4f6f7a, { r: 0.8, metal: 0.3 }); m.cyl(0.78, h + 0.1, 0, 0.12, 0.04, 0.08, 8); m.pop(); } }
// round water tank on a brick foot
function waterTank(m, hex = 0x23262b) { m.mat(M.BRICK, 0xffffff); m.box(0, 0, 0, 1.5, 0.5, 1.5); m.mat(M.PAINT, hex, { r: 0.8 }); const p = [[0, 0.5], [0.62, 0.5]]; for (let k = 0; k < 4; k++) p.push([0.65, 0.56 + k * 0.24], [0.65, 0.7 + k * 0.24], [0.62, 0.74 + k * 0.24]); p.push([0.5, 1.62], [0.22, 1.76], [0.22, 1.84], [0, 1.84]); m.lathe(p, { seg: 20, crease: 40 }); }
function newspaper(m) { m.mat(M.PAINT, 0xe9e3d2, { r: 1.5 }); m.box(0, 0, 0, 0.36, 0.012, 0.27); m.mat(M.PAINT, 0x8a8a88, { r: 1.5 }); m.box(-0.05, 0.012, -0.07, 0.2, 0.001, 0.05); m.box(0.08, 0.012, 0.05, 0.15, 0.001, 0.1); }

$5 = { M: $3.MAT_IDS, cloth: cloth, bench: bench, stool: stool, claycup: claycup, cupStack: cupStack, kettle: kettle, jar: jar, stove: stove, bucket: bucket, trunk: trunk, suitcase: suitcase, sack: sack, bundle: bundle, cover: cover, bookPile: bookPile, bookRow: bookRow, cot: cot, net: net, tinShelf: tinShelf, hooks: hooks, tube: tube, bulb: bulb, fanBlades: fanBlades, pot: pot, trolley: trolley, lampPost: lampPost, waterTank: waterTank, newspaper: newspaper }; __reg["src/places/props.js"] = $5;
}
// ---- src/places/sealdah.js
{
const Cell = $4.Cell; const M = $3.MAT_IDS; const P = $5;
// Sealdah station: forecourt, front, entrance hall, green-roofed concourse (one cell) and the platforms (another).
// Both cells share one frame that lies along the real platforms: +z runs from the buffers out to the forecourt,
// +x is south, 0 is the middle of platform 4/5. Platform and track places come from data/transit.json.


const SEAL = { x: 673.9, z: -616.3, yaw: -1.1756 };
const seal = (lx, lz) => { const s = Math.sin(SEAL.yaw), c = Math.cos(SEAL.yaw); return [SEAL.x + lx * c + lz * s, SEAL.z - lx * s + lz * c]; };
// where taxis wait (world x, z, yaw) and the ways people take through the hall and over the forecourt
const CABS = [[20, 35.2], [25.2, 35.2], [30.4, 35.2], [44, 35.2], [27, 58.6], [32.6, 58.6], [38.2, 58.6]].map(([x, z]) => [...seal(x, z), SEAL.yaw + Math.PI / 2 + (x % 3) * 0.012]);
const WAYS = [
  { id: 'a', w: 1.9, k: 2.2, p: [[10.2, -44], [10.2, 9], [10.6, 24], [10.6, 60], [13, 70]] }, { id: 'b', w: 1.7, k: 2.0, p: [[18.8, -44], [18.8, 9], [13, 21], [12.6, 46], [20, 62], [24, 70]] },
  { id: 'c', w: 1.7, k: 2.0, p: [[1.6, -44], [1.6, 9], [8, 21], [8.4, 46], [8.2, 60]] }, { id: 'd', w: 1.4, k: 1.6, p: [[27.4, -44], [27.4, 10.5], [37, 20.5], [63.6, 21], [65, 44], [62.6, 58]] },
  { id: 'e', w: 1.5, k: 0.9, p: [[-28, 4], [58, 4]] }, { id: 'f', w: 1.1, k: 1.0, p: [[30, 31], [58, 30.4]] }, { id: 'g', w: 1.3, k: 1.1, p: [[27, 44], [58, 43.5]] },
].map((o) => ({ id: 'sealdah_' + o.id, w: o.w, k: o.k, p: o.p.map(([x, z]) => seal(x, z)) }));
const CREAM = [M.PLASTER, 0xf4e8cb], WARM = [M.PLASTER, 0xe9cf9f], WHITE = [M.PLASTER, 0xfaf4e4], MAROON = [M.PAINT, 0x8a3040, { r: 1.1 }], GRANITE = [M.MARBLE, 0x6e4a40, { r: 0.7 }], FLOOR = [M.MARBLE, 0xc6c4b6, { r: 0.8 }], PAVE = [M.PAVER, 0xd8cdb8], CONC = [M.CONCRETE, 0xe8dfcc], STEEL = [M.PAINT, 0x7f8b8c, { r: 0.9, metal: 0.2 }], GREEN = [M.PAINT, 0x18c987, { r: 1.2, e: 0.09 }], GREEN2 = [M.PAINT, 0x3fdca0, { r: 1.2, e: 0.15 }], NAVY = '#0b2c4f', LANE = [M.PAINT, 0xf6f0dc, { r: 1.4 }];
const IWALL = [M.PAINT, 0xfbf0d4, { r: 1.5 }], ICOL = [M.PAINT, 0xf6e6bf, { r: 1.4 }];
const G0 = 0.16, X0 = -47.7, X1 = 58.3, BAY = 10.6, ZH = -14, ZB = -48;
const sign = (bn, en, hi, o = {}) => ({ bg: o.bg || NAVY, border: o.border, style: 'enamel', fg: '#fff', lines: [{ t: bn, s: 0.44, y: 0.29, w: 700 }, { t: [hi, en].filter(Boolean).join('   '), s: 0.26, y: 0.73, w: 600, c: o.c || '#ffd84a' }] });

function front(c) {
  const XA = -47.7, XB = 104, doors = [-7, 1.6, 10.2, 18.8, 27.4], op = doors.map((x) => ({ at: x - XA, w: 6.6, y0: 0, y1: 4.7 })); const shops = []; for (let x = 40; x < 100; x += 6) shops.push({ at: x - XA, w: 3.2, y0: 0.9, y1: 3.1, fill: ['bars'] }); for (let x = -43; x < -14; x += 6) shops.push({ at: x - XA, w: 3.2, y0: 0.9, y1: 3.1, fill: ['bars'] });
  const dado = { h: 1.1, mat: GRANITE, side: 1 };
  c.wall(XA, 0, XB, 0, G0, 5.6, { t: 0.5, front: CREAM, back: IWALL, open: [...op, ...shops], dado, cap: false }); c.soft(() => { c.mat(M.PAINT, 0x24424a, { r: 0.5 }); for (const s of shops) c.box(XA + s.at, G0 + 0.9, -0.2, 3.2, 2.2, 0.03); });
  c.wall(XB, ZH, XA, ZH, G0, 15, { t: 0.4, front: ICOL, back: IWALL, open: doors.map((x) => ({ at: XB - x, w: 7, y0: 0, y1: 4.7 })), dado: { h: 1.1, mat: GRANITE }, cap: false });
  c.wall(XA, ZH, XA, 0, G0, 15, { front: CREAM, cap: false }); c.wall(XB, 0, XB, ZH, G0, 15, { front: CREAM, cap: false });
  // three upper floors: ribbon of deep windows between fins
  c.push().move(0, 0, -0.25); const n = 34, W = (XB - XA) / n; for (let f = 0; f < 3; f++) { c.use(f % 2 ? WARM : CREAM); c.arcade(XA, XB, 5.6 + f * 3.1, 8.7 + f * 3.1, { n, w: W - 1.2, h: 1.65, sill: 0.95, depth: 0.45, back: [M.GLASS, 0x5f8f9c, { r: 0.7 }] }); }
  c.pop(); c.soft(() => {
    for (let k = 0; k <= n; k++) { const x = XA + k * W; if (x > -12 && x < 33) continue; c.use(WHITE); c.box(x, 5.6, 0.25, 0.32, 9.5, 0.95); } for (let f = 0; f < 3; f++) { c.use(MAROON); c.box((XA + XB) / 2, 6.25 + f * 3.1, 0.02, XB - XA, 0.16, 0.1); }
    for (let k = 0; k < n; k += 1) if (k % 3 !== 1) { const x = XA + (k + 0.5) * W; if (x > -12 && x < 33) continue; c.mat(M.PAINT, 0xf0e2b8, { e: 1, night: true }); c.box(x, 6.6 + (k % 3) * 3.1, -0.6, W - 1.3, 1.5, 0.02); }
  });
  c.slab(XA - 0.3, ZH - 0.3, XB + 0.3, 0.7, 15.25, { t: 0.4, top: [M.ROOFGREY, 0xffffff], under: CREAM }); c.use(CREAM); c.box((XA + XB) / 2, 15.25, 0.55, XB - XA, 0.9, 0.2); c.box((XA + XB) / 2, 15.25, ZH, XB - XA, 0.9, 0.2);
  // the tall middle piece that carries the names
  c.use(WHITE); c.box(10.2, 5.6, 0.55, 44, 12.4, 1.5); c.use(MAROON); for (const s of [-1, 1]) c.box(10.2 + s * 22.2, 5.3, 0.6, 0.9, 13.1, 2.0); c.box(10.2, 18, 0.55, 45.3, 0.45, 2.1); c.use(WARM); c.box(10.2, 5.62, 1.32, 43, 0.5, 0.12);
  const B = (t, x, y, w, h, s) => { c.use(WARM); c.box(x, y - h / 2 - 0.15, 1.34, w + 0.3, h + 0.3, 0.12); c.board({ x, y, z: 1.45, w, h, glow: 0.55, night: true, range: 330, art: { bg: '#16509c', border: '#ffffff', fg: '#ffffff', style: 'enamel', px: 60, lines: [{ t, s, y: 0.54, w: 800, f: 'serif' }] } }); };
  B('শিয়ালদহ', 10.2, 14.7, 19, 4.4, 0.78); B('सियालदह', -0.6, 9.4, 13.6, 3.2, 0.74); B('SEALDAH', 21, 9.4, 13.6, 3.2, 0.7);
  c.soft(() => { c.push().move(10.2, 9.4, 1.3).rotX(Math.PI / 2); c.use(MAROON); c.cyl(0, 0, 0, 1.75, 1.7, 0.2, 32); c.mat(M.PAINT, 0xfffaf0, { e: 0.7, night: true }); c.cyl(0, 0.2, 0, 1.5, 1.5, 0.03, 32); c.pop(); c.mat(M.PAINT, 0x1b2340); for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; c.push().move(10.2, 9.4, 1.55).rotZ(a); c.box(0, 1.12, 0, k % 3 ? 0.06 : 0.12, 0.26, 0.02); c.pop(); } });
  c.anchor('clockface', 10.2, 9.4, 1.56, 0); // index.js paints the hands
  // porch: a thin wing on slim columns, pavement under it
  c.slab(-14, 0.2, 34.4, 8.4, 5.35, { t: 0.32, top: CONC, under: [M.PLASTER, 0xfff4da], edge: [M.PAINT, 0xf4c430, { r: 1 }] }); c.use(MAROON); c.box(10.2, 4.95, 8.42, 48.5, 0.1, 0.06);
  for (let x = -11.4; x < 34; x += 8.6) { c.use(CREAM); c.cyl(x, G0, 7.2, 0.2, 0.3, 4.9, 14); c.use(GRANITE); c.cyl(x, G0, 7.2, 0.36, 0.34, 0.9, 14); }
  for (const x of [-2.7, 10.2, 23.1]) { c.lamp(x, 4.7, 4.4, 14, [13, 10.5, 7], { on: 'night', dir: [0, -1, 0], cone: 0.2 }); c.soft(() => c.at(x, 5.0, 4.4, () => P.tube(c, 1.4))); }
  c.slab(-30, -48.4, 60, 0.2, G0, { t: 0.2, top: FLOOR, under: null, edge: CONC }); c.slab(-30, 0.2, 60, 9.4, G0, { t: 0.2, top: PAVE, under: null, edge: CONC }); c.slab(X0, -48.4, -30, 0.2, G0, { t: 0.2, top: FLOOR, under: null, edge: CONC });
}
function entrance(c) { // ticket hall between the front and the concourse
  const xa = -12, xb = 33; c.wall(xa, 0, xa, ZH, G0, 5.6, { front: IWALL, back: IWALL, dado: { h: 1.1, mat: GRANITE }, cap: false }); c.wall(xb, ZH, xb, 0, G0, 5.6, { front: IWALL, back: IWALL, dado: { h: 1.1, mat: GRANITE }, cap: false });
  c.use([M.PAINT, 0xfdf6e2, { r: 1.5 }]); c.poly([[xa, 5.4, ZH], [xb, 5.4, ZH], [xb, 5.4, 0], [xa, 5.4, 0]]); c.zone({ x: 10.5, y: 2.9, z: -7, hx: 22.5, hy: 2.8, hz: 7, amb: [0.6, 0.55, 0.45], sky: 0.4 });
  for (const x of [-2.7, 5.9, 14.5, 23.1]) for (const z of [-4.2, -9.8]) { c.use(GRANITE); c.box(x, G0, z, 0.62, 2.2, 0.62); c.use(ICOL); c.box(x, 2.36, z, 0.7, 3.1, 0.7); }
  c.soft(() => { for (const x of [-7, 1.6, 10.2, 18.8, 27.4]) for (const z of [-3, -7, -11]) c.at(x, 5.36, z, () => P.tube(c, 1.3)); }); for (const x of [-4, 10.2, 24.5]) c.lamp(x, 5, -7, 13, [2.0, 2.2, 2.4], { on: 'always' });
  for (let k = 0; k < 4; k++) for (const [x, s] of [[xa + 0.12, 1], [xb - 0.12, -1]]) { const z = -11.6 + k * 3.1; c.push().move(x, G0, z).rotY((s * Math.PI) / 2); c.use(MAROON); c.box(0, 0, 0.12, 2.5, 0.95, 0.3); c.use(GRANITE); c.box(0, 0.95, 0.2, 2.6, 0.06, 0.5); c.soft(() => { c.mat(M.PAINT, 0xffe9b8, { e: 0.35 }); c.box(0, 1.05, 0.02, 2.2, 1.15, 0.02); c.mat(M.PAINT, 0x5b6a70); for (let b = -7; b <= 7; b++) c.box(b * 0.15, 1.05, 0.1, 0.016, 1.15, 0.016); c.use(CREAM); c.box(0, 2.2, 0.1, 2.5, 0.1, 0.24); });
    const id = s < 0 ? 'টিকিট ঘর' : k < 2 ? 'অনুসন্ধান' : 'সংরক্ষণ', en = s < 0 ? 'Tickets' : k < 2 ? 'Enquiry' : 'Reservation'; c.board({ x: 0, y: 2.62, z: 0.14, w: 2.3, h: 0.56, glow: 0.35, range: 60, art: sign(id + (s < 0 ? ' ' + '১২৩৪'[k] : ''), en + (s < 0 ? ' ' + (k + 1) : ''), s < 0 ? 'टिकट' : '') }); c.pop(); }
  for (let k = 0; k < 4; k++) c.anchor('ticket' + (k + 1), xb - 1.1, G0, -11.6 + k * 3.1, Math.PI / 2);
  for (const [x, a] of [[10.2, sign('প্রস্থান', 'Exit', 'निकास', { bg: '#0d5b37' })], [-7, sign('ট্যাক্সি ও বাস', 'Taxi and bus', 'टैक्सी'), 1], [27.4, sign('মেট্রো', 'Metro', 'मेट्रो')]]) c.board({ x, y: 4.95, z: ZH - 0.24, yaw: Math.PI, w: 4.2, h: 0.78, glow: 0.6, range: 90, art: a });
}
function column(c, x, z, h) { // riveted lattice column, cream above brown
  const r = 0.2; for (const [y0, y1, hx] of [[G0, 2.0, 0x7a4632], [2.0, h, 0xf0e3c0]]) { c.mat(M.PAINT, hx, { r: 1 }); for (const a of [-1, 1]) c.box(x + a * r, y0, z, 0.09, y1 - y0, 0.34, { skip: 'tb' }); c.soft(() => { const n = Math.round((y1 - y0) / 0.55); for (let k = 0; k < n; k++) { const y = y0 + (k * (y1 - y0)) / n, d = (y1 - y0) / n; for (const s of [-1, 1]) c.beam([x - r * (k % 2 ? 1 : -1), y, z + s * 0.14], [x + r * (k % 2 ? 1 : -1), y + d, z + s * 0.14], 0.05, 0.016); } }); } c.use(CONC); c.box(x, G0, z, 0.72, 0.28, 0.62);
}
function concourse(c) { // steel hall under translucent green sheets, open along the ridges so that real sun falls in
  const E = 8.6, R = 11.4, nb = Math.round((X1 - X0) / BAY), zs = [ZH - 0.4, -22.6, -31.2, -39.8, ZB - 0.2];
  c.wall(X0, ZH, X0, ZB, G0, E, { front: WHITE, back: CREAM, dado: { h: 1.4, mat: GRANITE } }); c.wall(X1, ZB, X1, ZH, G0, E, { front: WHITE, back: CREAM, dado: { h: 1.4, mat: GRANITE } });
  c.soft(() => { for (let b = 0; b < nb; b++) {
    const a = X0 + b * BAY, m = a + BAY / 2, e = a + BAY, g = 0.75, ry = R - (g / (BAY / 2)) * (R - E); // two slopes, each in sheets of two greens
    for (let k = 0; k < 8; k++) { const z1 = ZH - (k * (ZH - ZB + 1.6)) / 8, z0 = ZH - ((k + 1) * (ZH - ZB + 1.6)) / 8; c.use((k + b) % 3 === 1 ? GREEN2 : GREEN); for (const [x0, y0, x1, y1] of [[a, E, m - g, ry], [m + g, ry, e, E]]) { const q = [[x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0]]; c.poly(q); c.poly(q.slice().reverse()); } }
    c.use(GREEN); for (const s of [-1, 1]) c.beam([m, R + 0.75, ZH - 0.2], [m, R + 0.75, ZB - 1.5], 2.3, 0.05, { caps: true }); // raised ridge hood, light comes in under it
    c.use(STEEL); for (const z of zs) { c.beam([a, E - 0.1, z], [m, R - 0.12, z], 0.12, 0.16); c.beam([m, R - 0.12, z], [e, E - 0.1, z], 0.12, 0.16); c.beam([a, E - 0.75, z], [e, E - 0.75, z], 0.1, 0.12); for (let k = 0; k < 4; k++) { const x = a + ((k + 0.5) * BAY) / 4, n = a + ((k + 1) * BAY) / 4, h = (q) => E - 0.1 + (1 - Math.abs(q - m) / (BAY / 2)) * (R - E); c.beam([x, E - 0.75, z], [x, h(x), z], 0.06); if (k < 3) c.beam([x, h(x), z], [n, E - 0.75, z], 0.05); } c.box(m, R - 0.1, z, 0.1, 0.9, 0.1); }
    c.use([M.PAINT, 0x12a56e, { r: 1.2, e: 0.03 }]); c.box(m, 7.0, ZB - 0.3, BAY, 1.6, 0.05); // valance on the platform side
    for (const z of [-19, -27, -35.5, -43.5]) c.at(m, E - 0.82, z, () => P.tube(c, 1.6, 0.95));
  } c.use(STEEL); for (let b = 0; b <= nb; b++) c.beam([X0 + b * BAY, E - 0.12, ZH], [X0 + b * BAY, E - 0.12, ZB - 1.4], 0.34, 0.3); });
  for (let b = 1; b < nb; b++) for (const z of [-22.6, -31.2, -39.8]) column(c, X0 + b * BAY, z, E - 0.2); for (let b = 0; b <= nb; b++) column(c, X0 + b * BAY, ZB - 0.2, E - 0.2);
  c.zone({ x: (X0 + X1) / 2, y: 4.6, z: (ZH + ZB) / 2, hx: (X1 - X0) / 2, hy: 5, hz: (ZH - ZB) / 2, amb: [0.24, 0.62, 0.43], sky: 0.5, id: 'hall' });
  for (const x of [-27, 0, 21, 42]) for (const z of [-24, -41]) c.lamp(x, 7, z, 17, [14, 18, 17], { on: 'night' });
  // long green-toned pictures of the old city high on the front wall, as in the real hall
  c.soft(() => { for (let k = 0; k < 5; k++) { const x = -38 + k * 20; c.use(MAROON); c.box(x, 5.6, ZH - 0.24, 14, 2.4, 0.06); const g = [0xb7d8b4, 0x7fb592, 0x4d8f74, 0x2f6a5a]; c.mat(M.PAINT, g[0], { r: 1.3 }); c.box(x, 5.75, ZH - 0.28, 13.6, 2.1, 0.03); for (let i = 0; i < 15; i++) { const h = 0.35 + ((k * 7 + i * 5) % 9) * 0.12, w = 0.6 + ((k + i * 3) % 4) * 0.2; c.mat(M.PAINT, g[1 + (i % 3)], { r: 1.3 }); c.box(x - 6.2 + i * 0.88, 5.75, ZH - 0.3 - (i % 3) * 0.004, w, h, 0.02); if (i % 5 === 2) c.box(x - 6.2 + i * 0.88, 5.75 + h, ZH - 0.3, 0.14, 0.45, 0.02); } } });
  // big departure board and hanging direction signs over the platform heads
  c.soft(() => { c.use([M.PAINT, 0x15181c]); c.box(0, 5.25, -40.2, 9.6, 2.5, 0.24); c.use(STEEL); for (const s of [-1, 1]) c.box(s * 4.2, 7.7, -40.2, 0.08, 0.9, 0.08); });
  c.board({ id: 'departures', x: 0, y: 6.5, z: -40.05, w: 9.3, h: 2.25, glow: 1, range: 120, art: departures(6.6) }); c.board({ x: 0, y: 6.5, z: -40.35, yaw: Math.PI, w: 9.3, h: 2.25, glow: 0.5, range: 90, art: { bg: NAVY, style: 'enamel', lines: [{ t: 'প্রস্থান ↑ Exit', s: 0.3, y: 0.3, w: 700 }, { t: 'বি বি গাঙ্গুলি স্ট্রিট · ট্যাক্সি · বাস · মেট্রো', s: 0.17, y: 0.68, c: '#ffd84a' }] } });
  for (const [x, no] of [[-29.1, '১ ২'], [-11.9, '৩ ৪'], [0, '৪ ৫'], [36.8, '৬ ৭']]) { const z = ZB + 0.6; c.soft(() => { c.use([M.PAINT, 0x0b2c4f]); c.box(x, 4.55, z, 4.8, 0.82, 0.14); c.use([M.PAINT, 0x722133]); c.box(x - 2.0, 4.54, z, 0.8, 0.84, 0.16); c.use(STEEL); for (const s of [-1, 1]) c.box(x + s * 2.1, 5.37, z, 0.05, 2.6, 0.05); }); const [a, b] = no.split(' '), e = (q) => '০১২৩৪৫৬৭৮৯'.indexOf(q); const art = { bg: NAVY, style: 'enamel', lines: [{ t: `প্ল্যাটফর্ম ${a} ও ${b}`, s: 0.46, y: 0.31, w: 700 }, { t: `प्लेटफॉर्म   Platforms ${e(a)}, ${e(b)}`, s: 0.27, y: 0.75, c: '#ffd84a' }] }; c.board({ x: x + 0.4, y: 4.96, z: z + 0.09, w: 3.9, h: 0.76, glow: 0.6, range: 90, art }); c.board({ x: x, y: 4.96, z: z - 0.09, yaw: Math.PI, w: 4.6, h: 0.76, glow: 0.6, range: 90, art: sign('বাহির', 'Way out', 'बाहर', { bg: '#0d5b37' }) }); }
  c.board({ id: 'clock', x: 0, y: 4.72, z: -40.36, yaw: Math.PI, w: 1.5, h: 0.52, glow: 1, range: 90, art: clockArt('06:38') }); c.soft(() => { c.use([M.PAINT, 0x15181c]); c.box(0, 4.42, -40.2, 1.6, 0.62, 0.28); }); c.board({ id: 'clock', x: 0, y: 4.72, z: -40.05, w: 1.5, h: 0.52, glow: 1, range: 90, art: clockArt('06:38') });
}
const clockArt = (t) => ({ key: 'stclock' + t, bg: '#140808', style: 'led', lines: [{ t, s: 0.92, y: 0.54, w: 700, c: '#ff3a2a', f: 'mono' }] });
const DEST = [['31613', 'কৃষ্ণনগর', 'Krishnanagar', 4], ['31415', 'নৈহাটি', 'Naihati', 2], ['33815', 'বনগাঁ', 'Bangaon', 3], ['32215', 'ডানকুনি', 'Dankuni', 5], ['31513', 'শান্তিপুর', 'Shantipur', 1], ['31613', 'রানাঘাট', 'Ranaghat', 6], ['33511', 'হাসনাবাদ', 'Hasnabad', 3]];
function departures(h) { // five rows, a train every eight minutes; numbers and minutes are our estimate
  const m0 = Math.floor((h * 60) / 8), L = [{ t: 'ছাড়বে', s: 0.13, y: 0.1, x: 0.05, a: 'left', c: '#ffffff' }, { t: 'Departures', s: 0.12, y: 0.1, x: 0.32, a: 'left', c: '#ffffff' }, { t: 'Pf', s: 0.12, y: 0.1, x: 0.94, a: 'right', c: '#ffffff' }];
  for (let k = 0; k < 5; k++) { const m = ((m0 + k + 1) * 8) % 1440, d = DEST[(m0 + k) % DEST.length], y = 0.27 + k * 0.165, c = k ? '#ffb02e' : '#fff0c0', t = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); L.push({ t, s: 0.14, y, x: 0.05, a: 'left', c }, { t: d[1], s: 0.14, y, x: 0.2, a: 'left', c }, { t: d[2], s: 0.13, y, x: 0.5, a: 'left', c }, { t: String(d[3]), s: 0.14, y, x: 0.94, a: 'right', c }); }
  return { key: 'stdep' + m0, bg: '#0d0e10', style: 'led', px: 110, lines: L };
}
function hallThings(c) {
  // long steel benches in pairs, off the walking line from platform 4 to the door
  for (const [x, z] of [[-21.5, -20], [-21.5, -28.5], [-31, -24], [16, -28.5], [26.6, -28.5], [37, -21], [47, -28]]) { c.push().move(x, G0, z); for (const s of [-1, 1]) { c.use([M.BRUSHED, 0xb9c2c4]); c.box(0, 0.42, s * 0.3, 3.0, 0.04, 0.44); c.push().move(0, 0.46, s * 0.06).rotX(-s * 0.12); c.box(0, 0, 0, 3.0, 0.42, 0.03); c.pop(); } c.use([M.PAINT, 0x2c4a5a]); for (const e of [-1.2, 1.2]) c.box(e, 0, 0, 0.06, 0.42, 0.9); c.pop(); }
  c.anchor('bench', -21.5, G0, -19.3, 0);
  const lug = (x, z, a, f) => c.push().move(x, G0, z).rotY(a) && (f(), c.pop());
  lug(-19.6, -18.4, 0.3, () => { P.trunk(c, 0x9c3b2e); c.at(0.1, 0.32, 0, () => P.suitcase(c, 0x2f5f8f, 0.55)); c.at(0.75, 0, 0.1, () => P.bundle(c, 0xf0b63c)); }); lug(17.8, -26.9, -0.4, () => { P.suitcase(c, 0x7a3f73); c.at(0.7, 0, 0.1, () => P.sack(c)); }); lug(-9.4, -17, 0.8, () => P.trolley(c)); lug(24, -40, 2.2, () => P.trolley(c)); lug(-25, -42, 0.2, () => { P.sack(c, 0xd8c08c); c.at(0.55, 0, 0.1, () => P.sack(c, 0xc7a870, 0.9)); c.at(0.25, 0, 0.5, () => P.sack(c, 0xe0cfa0, 0.85)); });
  tea(c, 9.6, -33, -2.2); kiosk(c, -9.6, -30.5, Math.PI / 2);
  // drinking water
  c.push().move(X1 - 0.6, G0, -30).rotY(-Math.PI / 2); c.use([M.MARBLE, 0xbfe0ea]); c.box(0, 0, 0, 4, 0.95, 0.7); c.box(0, 0.95, -0.3, 4, 1.1, 0.1); c.soft(() => { c.mat(M.BRUSHED, 0xd9b66a); for (let k = -2; k <= 2; k++) c.box(k * 0.75, 1.35, -0.16, 0.05, 0.05, 0.2); }); c.board({ x: 0, y: 2.45, z: -0.2, w: 2.6, h: 0.56, range: 60, art: sign('পানীয় জল', 'Drinking water', 'पेय जल', { bg: '#1d6fa8' }) }); c.pop();
}
function tea(c, x, z, yaw) { // station tea counter: cream and green box under its own small awning
  c.push().move(x, G0, z).rotY(yaw); c.mat(M.PAINT, 0x2f7f57); c.bbox(0, 0, 0, 2.6, 0.92, 0.9, 0.03); c.mat(M.PAINT, 0xf6e8c4); c.box(0, 0.18, 0.455, 2.3, 0.56, 0.02); c.mat(M.BRUSHED, 0xd8dcda); c.box(0, 0.92, 0, 2.75, 0.04, 1.0);
  c.soft(() => { for (const s of [-1, 1]) for (const e of [-1, 1]) { c.mat(M.PAINT, 0x2f7f57); c.box(s * 1.24, 0.95, e * 0.4, 0.05, 1.45, 0.05); } for (let k = 0; k < 7; k++) { c.mat(M.PAINT, k % 2 ? 0xfaf2dc : 0xd8402f); c.push().move(-1.29 + k * 0.43, 2.42, 0).rotX(0.12); c.box(0, 0, 0.05, 0.43, 0.03, 1.5); c.box(0, -0.16, 0.79, 0.43, 0.18, 0.02); c.pop(); }
    c.at(-0.85, 0.96, 0, () => { P.stove(c); c.at(0, 0.3, 0, () => P.kettle(c, 1.1)); }); c.at(-0.3, 0.96, 0.1, () => P.kettle(c, 0.8)); for (let k = 0; k < 5; k++) c.at(0.15 + k * 0.2, 0.96, -0.22, () => P.jar(c, [0xd9a45a, 0xe9cf8a, 0x9a5b34, 0xe8b45a, 0xc77a45][k])); for (let k = 0; k < 6; k++) c.at(0.2 + (k % 3) * 0.1, 0.96, 0.15 + (k > 2 ? 0.1 : 0), () => P.cupStack(c, 5 + (k % 3) * 2)); for (let k = 0; k < 4; k++) c.at(0.65 + k * 0.1, 0.96, 0.3, () => P.claycup(c)); c.at(1.05, 0.96, 0.2, () => P.newspaper(c)); });
  c.board({ x: 0, y: 2.78, z: 0.35, w: 2.2, h: 0.46, glow: 0.5, night: true, range: 70, art: { bg: '#d8402f', border: '#fff3d0', style: 'paint', lines: [{ t: 'গরম চা · Hot Tea', s: 0.62, y: 0.53, w: 800, c: '#fff3d0' }] } }); c.soft(() => { c.mat(M.PAINT, 0x8a3040); c.box(0, 2.53, 0.33, 2.3, 0.52, 0.03); });
  c.lamp(0, 2.2, 0.5, 5, [2.4, 1.7, 0.9], { on: 'always' }); c.anchor('tea', 0.3, 0, 1.15, Math.PI); c.anchor('tea_seller', 0, 0, -0.85, 0); c.pop();
}
function kiosk(c, x, z, yaw) { // railway bookstall
  c.push().move(x, G0, z).rotY(yaw); c.mat(M.WOOD, 0x6b3a24); c.box(0, 0, 0, 3.2, 0.85, 1.3); c.box(0, 0, -0.62, 3.2, 2.5, 0.06); c.box(0, 2.5, 0.05, 3.5, 0.14, 1.7); for (const s of [-1, 1]) c.box(s * 1.57, 0.85, 0, 0.06, 1.65, 1.3); c.soft(() => { for (let r = 0; r < 4; r++) { c.mat(M.WOOD, 0x8a5636); c.box(0, 0.95 + r * 0.38, -0.5, 3.05, 0.02, 0.2); P.bookRow(c, -1.5, 1.5, 0.97 + r * 0.38, -0.5, 11 + r, { h: 0.26, d: 0.16 }); } for (let k = 0; k < 11; k++) { c.mat(M.PAINT, P.cover(k * 3 + 1), { r: 1.2 }); c.push().move(-1.4 + k * 0.28, 0.86, 0.35).rotX(-0.5); c.box(0, 0, 0, 0.23, 0.012, 0.3); c.pop(); } });
  c.board({ x: 0, y: 2.82, z: 0.7, w: 3, h: 0.5, glow: 0.4, night: true, range: 70, art: { bg: '#f3e3b8', border: '#6b3a24', style: 'paint', lines: [{ t: 'বই ও পত্রিকা   Books', s: 0.6, y: 0.53, w: 800, c: '#7a2230', f: 'serif' }] } }); c.soft(() => { c.mat(M.WOOD, 0x6b3a24); c.box(0, 2.55, 0.66, 3.1, 0.56, 0.04); }); c.lamp(0, 2.3, 0.3, 5, [2.2, 1.7, 1.1], { on: 'always' }); c.pop();
}
const put0 = (c, x, z, a, f) => { c.push().move(x, G0, z).rotY(a); f(); c.pop(); };
function forecourt(c) {
  // one lowered sheet of asphalt with raised islands: pavement, taxi canopy, porters' corner
  c.hole({ x: 21, z: 34.8, hx: 48, hz: 25.6 }); c.use([M.ASPHALT, 0xd6d2cc]); c.poly([[-27, 0.02, 60.4], [69, 0.02, 60.4], [69, 0.02, 9.2], [-27, 0.02, 9.2]]); c.use(CONC); for (const [x, z, a, b] of [[-27, 34.8, 0.3, 51.2], [69, 34.8, 0.3, 51.2]]) c.box(x, 0, z, a, 0.2, b); for (const [x, w] of [[-9, 36], [55, 28]]) c.box(x, 0, 60.4, w, 0.2, 0.3);
  const isle = (x0, z0, x1, z1) => { c.use(PAVE); c.poly([[x0, G0, z1], [x1, G0, z1], [x1, G0, z0], [x0, G0, z0]]); for (const [a, b, w, d] of [[(x0 + x1) / 2, z0, x1 - x0, 0.16], [(x0 + x1) / 2, z1, x1 - x0, 0.16], [x0, (z0 + z1) / 2, 0.16, z1 - z0], [x1, (z0 + z1) / 2, 0.16, z1 - z0]]) { const n = Math.round(Math.max(w, d) / 1.2); for (let k = 0; k < n; k++) { c.mat(M.PAINT, k % 2 ? 0xf5c832 : 0xf6f1e2, { r: 1.4 }); c.box(w > d ? a - w / 2 + ((k + 0.5) * w) / n : a, 0, w > d ? b : b - d / 2 + ((k + 0.5) * d) / n, w > d ? w / n : w, 0.17, w > d ? d : d / n); } } };
  isle(16, 24, 62, 32.4); isle(28, 47.4, 60, 56.4); isle(-22, 24, 4, 27);
  c.use(LANE); for (let k = 0; k < 12; k++) c.box(-20 + k * 7.4, 0.02, 17.2, 3, 0.012, 0.14, { skip: 'b' }); for (let k = 0; k < 9; k++) c.box(-6 + k * 7.4, 0.02, 40, 3, 0.012, 0.14, { skip: 'b' }); for (let k = 0; k < 9; k++) c.box(8.4 + k * 0.95, 0.02, 40, 0.5, 0.012, 14, { skip: 'b' }); for (let k = 0; k < 8; k++) c.box(7.2 + k * 0.95, 0.02, 16.6, 0.5, 0.012, 13.6, { skip: 'b' });
  // taxi canopy on the place of the real one
  for (let x = 19; x <= 60; x += 8.2) { c.mat(M.PAINT, 0x2468b0, { r: 0.9 }); c.box(x, G0, 28.2, 0.26, 3.6, 0.26); c.soft(() => { for (const s of [-1, 1]) c.beam([x, 3.0, 28.2], [x, 4.0, 28.2 + s * 3.2], 0.12); }); }
  c.use([M.TIN, 0xf4c430]); for (const s of [-1, 1]) { const q = [[17, 3.95, 28.2], [61, 3.95, 28.2], [61, 4.45, 28.2 + s * 4.6], [17, 4.45, 28.2 + s * 4.6]]; c.use([M.TIN, 0xf4c430]); c.poly(s > 0 ? q.slice().reverse() : q); c.use([M.PAINT, 0xfff0bd, { r: 1.4 }]); c.poly(s > 0 ? q : q.slice().reverse()); } c.soft(() => { for (const s of [-1, 1]) { c.mat(M.PAINT, 0x2468b0); c.box(39, 4.3, 28.2 + s * 4.62, 44.2, 0.34, 0.06); } for (const x of [23, 39.4, 55.8]) c.at(x, 3.9, 28.2, () => P.tube(c, 1.4)); }); c.lamp(27, 3.7, 28.2, 12, [9, 9.4, 9.8], { on: 'night' }); c.lamp(51, 3.7, 28.2, 12, [9, 9.4, 9.8], { on: 'night' });
  c.push().move(35.2, G0, 28.6); c.mat(M.PAINT, 0xf7b718); c.box(0, 0, 0, 2.6, 1.0, 2); c.mat(M.PAINT, 0x23262b); c.box(0, 0.42, 1.01, 2.6, 0.18, 0.02); c.box(0, 1.0, 1.05, 2.7, 0.06, 0.4); c.soft(() => { c.mat(M.GLASS, 0xbfe0e4, { r: 0.6 }); c.box(0, 1.0, 0, 2.5, 1.1, 1.9); c.mat(M.PAINT, 0xf6f0dc); for (const x of [-1.27, 0, 1.27]) for (const z of [-0.97, 0.97]) c.box(x, 1, z, 0.07, 1.15, 0.07); c.mat(M.PAINT, 0xf7b718); c.box(0, 2.12, 0, 2.9, 0.7, 2.3); }); c.ghost(0, 1, 0, 2.6, 1.6, 2);
  const tx = { bg: '#f7b718', border: '#1b2340', style: 'enamel', lines: [{ t: 'প্রিপেড ট্যাক্সি', s: 0.5, y: 0.32, w: 800, c: '#1b2340' }, { t: 'PREPAID TAXI', s: 0.3, y: 0.76, w: 800, c: '#1b2340' }] }; c.board({ x: 0, y: 2.47, z: 1.17, w: 2.7, h: 0.64, glow: 0.5, night: true, range: 90, art: tx }); c.board({ x: 0, y: 2.47, z: -1.17, yaw: Math.PI, w: 2.7, h: 0.64, glow: 0.5, night: true, range: 90, art: tx }); c.lamp(0, 2, 0, 5, [2.4, 2, 1.4], { on: 'night' }); c.anchor('taxi', 0, 0, 1.9, Math.PI); c.pop();
  c.railing([[19, G0, 31.6], [32, G0, 31.6]], { kind: 'pipe', h: 1, mat: [M.PAINT, 0x3b74c4] }); c.railing([[41, G0, 31.6], [58, G0, 31.6]], { kind: 'pipe', h: 1, mat: [M.PAINT, 0x3b74c4] }); c.railing([[-26, 0.2, 60.4], [4, 0.2, 60.4]], { kind: 'bars', h: 1.1, mat: [M.PAINT, 0xf4c430] }); c.railing([[46, 0.2, 60.4], [68, 0.2, 60.4]], { kind: 'bars', h: 1.1, mat: [M.PAINT, 0xf4c430] });
  // the rank, and what lies about the porters' corner: this is the first picture of the game, so it must not be bare
  // (the taxis themselves are drawn by TRAFFIC at CABS)
  c.use(PAVE); c.box(50, 0, 68.6, 36, G0, 16.2); c.use(CONC); c.box(50, 0, 76.8, 36, 0.2, 0.2); for (const [x, z, a] of [[36, 66, 0], [44.5, 74, 0.1]]) put0(c, x, z, a, () => P.bench(c, 1.7, 0.44, 0x2468b0)); for (const [x, z] of [[34, 74.5], [64, 63], [64, 74]]) c.at(x, G0, z, () => P.pot(c, 0x4c9a4a, 2.4));
  put0(c, 44.6, 54.4, 0.9, () => P.trolley(c, 1)); put0(c, 46.4, 53.6, 0.2, () => { P.trunk(c, 0xb8322f, 0.95); c.at(0.05, 0.32, 0, () => P.trunk(c, 0x2f7f86, 0.8)); c.at(0, 0.64, 0, () => P.bundle(c, 0xf0b63c)); c.at(0.95, 0, 0.1, () => P.sack(c, 0xe0cfa0)); }); put0(c, 32.4, 54.9, 0, () => P.bench(c, 1.7, 0.44, 0x2f7f57)); put0(c, 36.2, 48.6, -0.2, () => { P.suitcase(c, 0x7a3f73); c.at(0.62, 0, 0, () => P.suitcase(c, 0x2f5f8f, 0.5)); c.at(-0.6, 0, 0.1, () => P.bundle(c, 0xc4587e)); });
  for (const s of [-6, 10.2, 26.4]) c.lamp(s, 6.2, 8.0, 20, [34, 28, 19], { on: 'night', dir: [0, 0.55, -0.83], cone: 0.1 }); // floodlights on the name wall
  // the forecourt tea man of the story (where.js: sealdah_tea) stands here with his box, stove and one bench
  c.push().move(52.6, G0, 71.8).rotY(2.747); c.mat(M.PAINT, 0x2f8f6a, { r: 1.2 }); c.box(0, 0.12, 0.62, 1.15, 0.62, 0.5); c.soft(() => { c.mat(M.WOOD, 0x8a5a36); for (const x of [-0.5, 0.5]) for (const z of [0.42, 0.82]) c.box(x, 0, z, 0.06, 0.13, 0.06); c.mat(M.BRUSHED, 0xd3d9d9, { r: 1.1 }); c.box(0, 0.74, 0.62, 1.25, 0.03, 0.6); c.mat(M.PAINT, 0xf5c832); c.box(0, 0.62, 0.875, 1.15, 0.07, 0.012); c.at(-0.36, 0.77, 0.62, () => { P.stove(c); c.at(0, 0.3, 0, () => P.kettle(c, 1.05)); }); for (let k = 0; k < 6; k++) c.at(0.02 + (k % 3) * 0.09, 0.77, 0.7 + (k > 2 ? 0.09 : 0), () => P.cupStack(c, 5 + k % 3)); for (let k = 0; k < 3; k++) c.at(0.1 + k * 0.18, 0.77, 0.48, () => P.jar(c, [0xd9a45a, 0xf0dca0, 0xc77a45][k]));
    c.mat(M.WOOD, 0xb58a4c); c.cyl(-0.72, 0, 0.35, 0.025, 0.025, 2.35, 6); for (let k = 0; k < 8; k++) { c.mat(M.FABRIC, k % 2 ? 0xfaf2dc : 0xd8402f); const a0 = (k * Math.PI) / 4, a1 = a0 + Math.PI / 4, p = (a) => [-0.72 + Math.cos(a) * 1.35, 2.05, 0.35 - Math.sin(a) * 1.35], q = [p(a0), p(a1), [-0.72, 2.45, 0.35]]; c.poly(q); c.poly(q.slice().reverse()); } }); c.push().move(0.2, 0, 1.9); P.bench(c, 1.5, 0.42, 0x3568a8); c.pop(); c.anchor('tea_out', 0.2, 0, 1.35, Math.PI); c.pop();
  // porters' corner: trolleys, waiting luggage, a bench
  const put = (x, y, z, a, f) => { c.push().move(x, y, z).rotY(a); f(); c.pop(); };
  put(55.5, G0, 50, 0.5, () => P.trolley(c, 1)); put(57.4, G0, 50.6, 0.4, () => P.trolley(c, 0)); put(57.6, G0, 54, -1.3, () => P.bench(c, 1.6)); put(55.6, G0, 54.8, 0.2, () => { P.trunk(c, 0x2468b0, 0.9); c.at(0, 0.32, 0, () => P.trunk(c, 0xb8322f, 0.7)); }); put(33.4, G0, 49.2, 0.7, () => { P.suitcase(c, 0xd97a2b); c.at(0.55, 0, 0.15, () => P.bundle(c, 0x5aa06a)); }); put(23, G0, 26, 0.1, () => P.trolley(c, 1));
  put(26, G0, 3.4, 0.3, () => { P.trunk(c, 0x2f6f63); c.at(0.8, 0, 0, () => P.sack(c)); }); put(-9, G0, 5, 1.1, () => P.trolley(c, 1));
  for (const [x, z] of [[-10, 25.5], [31, 53.8], [47, 48.6], [-18, 7.8], [48, 7.8]]) { c.at(x, G0, z, () => P.lampPost(c, 7.2)); c.lamp(x, 6.9, z, 19, [46, 33, 17], { on: 'night' }); }
  for (const [x, z] of [[29.6, 55.2], [43, 55.4], [-6, 25.5], [58.6, 48.4]]) c.at(x, G0, z, () => P.pot(c, 0x4c9a4a, 2.2));
  for (let x = -26; x <= 58; x += 3.5) if (x < -12 || x > 33) { c.mat(M.PAINT, 0xf5c832); c.cyl(x, G0, 9, 0.09, 0.09, 0.75, 8); }
  c.anchor('forecourt', 14, 0.05, 20, 0); c.anchor('exit', 10.2, G0, 6, 0); c.anchor('porters', 52.2, G0, 52, 0); c.anchor('hall', 0, G0, -30, 0);
}
function buildSealdah() { const c = new Cell({ id: 'sealdah', x: SEAL.x, y: 0, z: SEAL.z, yaw: SEAL.yaw, range: 420 }); front(c); entrance(c); concourse(c); hallThings(c); forecourt(c); return c.data(); }

// ---- platforms -------------------------------------------------------------------------------------------------------
const PH = 0.84;
function track(c, x, z0, z1, yaw = 0) { // ballast, rails, sleepers near the buffers, and the buffer stop
  c.soft(() => { c.push().move(x, 0, z0).rotY(yaw); const L = z0 - z1; c.use([M.BALLAST, 0xcabfae]); c.box(0, 0, -L / 2, 3.1, 0.14, L, { skip: 'b' }); c.use([M.CONCRETE, 0xd6cdbd]); for (let k = 0; k < Math.min(L / 0.68, 110); k++) c.box(0, 0.14, -0.6 - k * 0.68, 2.6, 0.05, 0.24, { skip: 'b' }); for (const s of [-1, 1]) { c.mat(M.PAINT, 0x6b4a38, { r: 1 }); c.box(s * 0.86, 0.19, -L / 2, 0.09, 0.13, L, { skip: 'tb' }); c.mat(M.BRUSHED, 0xdfe4e6, { r: 0.6 }); c.box(s * 0.86, 0.32, -L / 2, 0.07, 0.012, L, { skip: 'b' }); }
    c.mat(M.PAINT, 0xc9302c); c.box(0, 0.85, 0.2, 2.5, 0.34, 0.24); c.mat(M.PAINT, 0xf6f0dc); for (const s of [-0.85, 0, 0.85]) c.box(s, 0.86, 0.33, 0.4, 0.32, 0.02); c.mat(M.PAINT, 0x3a3f45); for (const s of [-1, 1]) { c.box(s * 0.86, 0.14, 0.2, 0.16, 0.75, 0.2); c.beam([s * 0.86, 0.9, 0.3], [s * 0.86, 0.15, 1.4], 0.12); } c.pop(); });
  c.push().move(x, 0, z0).rotY(yaw); c.ghost(0, 0, 0.3, 2.6, 1.6, 0.4); c.pop();
}
// one platform drawn along -z from its head. nos = [left number, right number] as seen walking out
function platform(c, o) {
  const { x, z, w, len, yaw = 0, nos, rich = 0, gap } = o, h = w / 2; c.push().move(x, 0, z).rotY(yaw); const mid = -len / 2;
  c.use(PAVE); c.poly([[-h + 0.45, PH, 0], [h - 0.45, PH, 0], [h - 0.45, PH, -len], [-h + 0.45, PH, -len]]);
  for (const s of [-1, 1]) { c.mat(M.PAINT, 0x9a4a38, { r: 1.4 }); c.box(s * (h - 0.225), PH - 0.14, mid, 0.45, 0.14, len, { skip: 'b' }); c.use(CONC); const q = [[s * (h - 0.04), 0, 0], [s * (h - 0.04), 0, -len], [s * (h - 0.04), PH - 0.14, -len], [s * (h - 0.04), PH - 0.14, 0]]; c.poly(s > 0 ? q : q.reverse()); c.soft(() => { c.mat(M.PAINT, 0xf5c832, { r: 1.3 }); c.box(s * (h - 0.75), PH, mid, 0.34, 0.012, len, { skip: 'b' }); }); }
  c.use(PAVE); const r = o.ramp ?? 5; c.poly([[-h, G0, r], [h, G0, r], [h, PH, 0], [-h, PH, 0]]); c.use(CONC); c.poly([[-h, 0, 0], [-h, 0, r], [-h, G0, r], [-h, PH, 0]]); c.poly([[h, 0, r], [h, 0, 0], [h, PH, 0], [h, G0, r]]);
  // roof: two sheets dipping to a gutter over a single row of columns
  const RL = Math.min(len - 4, o.roof || 190), z0 = -1.5, seg = Math.round(RL / 8), dz = RL / seg, inGap = (q) => gap && q < gap[0] && q > gap[1]; const top = [M.TIN, 0x9fd0b4], und = [M.PAINT, 0x9fd8b8, { r: 1.2 }], X = h + 0.55;
  c.soft(() => { for (let k = 0; k < seg; k++) { const a = z0 - k * dz, b = a - dz, m = (a + b) / 2; if (!inGap(m)) { for (const s of [-1, 1]) { const q = [[0, 4.35, a], [s * X, 4.95, a], [s * X, 4.95, b], [0, 4.35, b]]; if (s < 0) q.reverse(); c.use(top); c.poly(q); c.use((k % 4 === 2) ? GREEN2 : und); c.poly(q.map(([p, y, r]) => [p, y - 0.05, r]).reverse()); c.mat(M.PAINT, 0x2f7f5c); c.box(s * X, 4.72, m, 0.05, 0.3, dz); } if (rich || k % 3 === 0) c.at(k % 2 ? 1.5 : -1.5, 4.38, m, () => { c.rotY(Math.PI / 2); P.tube(c, 1.4, 0.95); }); }
    if (!inGap(a)) { c.mat(M.PAINT, 0xe9dcb4); for (const s of [-1, 1]) { c.beam([0, 3.5, a], [s * (X - 0.4), 4.78, a], 0.09, 0.12); c.beam([0, 4.28, a], [s * X, 4.86, a], 0.07, 0.1); } } } });
  for (let k = 0; k <= seg; k++) { const a = z0 - k * dz; if (inGap(a)) continue; c.mat(M.PAINT, 0x7a4632); c.box(0, PH, a, 0.32, 1.3, 0.32, { skip: 'b' }); c.mat(M.PAINT, 0xf0e3c0); c.box(0, PH + 1.3, a, 0.26, 2.3, 0.26, { skip: 'tb' }); }
  for (let k = 0; k < (rich ? 5 : 2); k++) { const a = z0 - (k * 4 + 1) * dz; if (inGap(a) || a < -RL) continue; for (const [s, no] of [[-1, nos[0]], [1, nos[1]]]) { if (!no) continue; for (const f of [0, 1]) c.board({ x: s * 1.25, y: 3.72, z: a + (f ? -0.11 : 0.11), yaw: f ? Math.PI : 0, w: 0.62, h: 0.62, glow: 0.9, range: 90, art: { bg: '#2f8ff0', border: '#fff', style: 'flex', lines: [{ t: String(no), s: 0.86, y: 0.55, w: 800, c: '#fff' }] } }); c.soft(() => { c.mat(M.PAINT, 0x1f5fa8); c.box(s * 1.25, 3.38, a, 0.68, 0.68, 0.2); c.box(s * 1.25, 4.06, a, 0.04, 0.5, 0.04); }); } }
  const name = (z1) => { for (const s of [-1, 1]) { c.use(CONC); c.box(s * 1.05, PH, z1, 0.14, 1.0, 0.14); } c.mat(M.PAINT, 0xf5c832); c.box(0, PH + 1.0, z1, 2.7, 1.25, 0.08); for (const f of [0, 1]) c.board({ x: 0, y: PH + 1.625, z: z1 + (f ? -0.05 : 0.05), yaw: f ? Math.PI : 0, w: 2.6, h: 1.16, range: 110, art: { bg: '#f5c518', border: '#17181c', style: 'enamel', lines: [{ t: 'শিয়ালদহ', s: 0.36, y: 0.21, w: 800, c: '#17181c' }, { t: 'सियालदह', s: 0.3, y: 0.53, w: 800, c: '#17181c' }, { t: 'SEALDAH', s: 0.27, y: 0.82, w: 800, c: '#17181c' }] } }); };
  if (rich) { name(z0 - 3.5 * dz); name(z0 - 16.5 * dz); c.soft(() => 0);
    for (const k of [1.5, 5.5, 8.5, 12.5]) { const a = z0 - k * dz; if (inGap(a - 1) || inGap(a + 1)) continue; for (const s of [-1, 1]) { c.use([M.MARBLE, 0xa8473a, { r: 0.8 }]); c.box(s * 0.42, PH + 0.4, a, 0.44, 0.06, 2.4); c.use(CONC); for (const e of [-0.85, 0.85]) c.box(s * 0.42, PH, a + e, 0.36, 0.4, 0.14); } c.use(CONC); c.box(0, PH + 0.46, a, 0.1, 0.4, 2.4); }
    c.at(0.1, PH, z0 - 2.4 * dz, () => { c.push().rotY(0.3); P.trolley(c, 1); c.pop(); }); c.at(-0.7, PH, z0 - 6.4 * dz, () => { P.sack(c); c.at(0.5, 0, 0.3, () => P.sack(c, 0xe0cfa0, 0.9)); c.at(0.1, 0, 0.65, () => P.bundle(c, 0x4f8fc0)); }); c.at(1.4, PH, z0 - 1.6 * dz, () => { c.rotY(0.5); P.suitcase(c, 0xb8322f); });
    for (const k of [2, 6, 10, 15]) c.lamp(0.6, 3.9, z0 - k * dz, 15, [18, 20, 20], { on: 'night' }); }
  c.pop();
}
function footbridge(c) { // deck across three platforms with a flight down to each
  const y = PH + 34 * 0.165, za = -117.35, zb = -120.9, legs = [[-11.9, 0], [0, 0], [31.7, 0]], T = [M.PLASTER, 0x9c3b2e, { r: 0.7 }], R = [M.PAINT, 0x3b74c4, { r: 0.9 }];
  for (const [x] of legs) c.stairs({ x, y: PH, z: za + 34 * 0.29 , yaw: Math.PI, w: 2.3, n: 34, rise: 0.165, run: 0.29, tread: T, riser: [M.PLASTER, 0xe9d8bc], side: CREAM, under: 'slab', rail: 'both', railing: { kind: 'bars', h: 1, mat: R }, edge: [M.PAINT, 0xf5c832] });
  c.slab(-15, zb, 35, za, y, { t: 0.3, top: CONC, under: CREAM, edge: MAROON }); for (const [x] of legs) for (const s of [-1, 1]) { c.use(CREAM); c.box(x + s * 1.35, PH, (za + zb) / 2, 0.4, y - PH - 0.3, 0.6); }
  c.railing([[-15, y, zb + 0.08], [35, y, zb + 0.08]], { kind: 'bars', h: 1.15, mat: R }); c.railing([[-15, y, zb], [-15, y, za]], { h: 1.15, mat: R }); c.railing([[35, y, zb], [35, y, za]], { h: 1.15, mat: R }); let p = -15; for (const [x] of legs) { c.railing([[p, y, za - 0.08], [x - 1.2, y, za - 0.08]], { h: 1.15, mat: R }); p = x + 1.2; } c.railing([[p, y, za - 0.08], [35, y, za - 0.08]], { h: 1.15, mat: R });
  c.soft(() => { for (let x = -14; x <= 34; x += 6) { c.use(R); for (const z of [za - 0.1, zb + 0.1]) c.box(x, y, z, 0.1, 2.7, 0.1); } c.use([M.TIN, 0x9fd0b4]); for (const s of [-1, 1]) { const q = [[-15.6, y + 3.15, (za + zb) / 2], [35.6, y + 3.15, (za + zb) / 2], [35.6, y + 2.65, (za + zb) / 2 + s * 2.2], [-15.6, y + 2.65, (za + zb) / 2 + s * 2.2]]; c.poly(q); c.poly(q.slice().reverse()); } }); c.anchor('bridge', 14, y, -119.1, Math.PI); c.lamp(0, y + 2.4, -119.1, 12, [2, 1.9, 1.6], { on: 'night' });
}
function buildPlatforms() {
  const c = new Cell({ id: 'sealdah_platforms', x: SEAL.x, y: 0, z: SEAL.z, yaw: SEAL.yaw, range: 420 }); const gap = [-52, -72.5];
  platform(c, { x: -40.5, z: -51, w: 6, len: 200, nos: [1, 1], roof: 130 }); platform(c, { x: -29.1, z: -51, w: 9.5, len: 215, nos: [1, 2], roof: 150 }); platform(c, { x: -11.9, z: -51, w: 9.6, len: 215, nos: [3, 4], rich: 1, gap, roof: 180 }); platform(c, { x: 0, z: -51, w: 7.1, len: 200, nos: [4, 5], rich: 1, gap, roof: 180 });
  platform(c, { x: 37.1, z: -51, w: 7.6, len: 215, yaw: 0.0634, nos: [6, 7], gap, roof: 170 }); platform(c, { x: 60, z: -72, w: 9.4, len: 200, yaw: 0.076, nos: [8, 9], roof: 130, ramp: 8 }); platform(c, { x: 95.6, z: -40, w: 3.3, len: 190, yaw: 0.075, nos: [11, 0], roof: 120 }); platform(c, { x: 109, z: -40, w: 8, len: 220, yaw: 0.075, nos: [12, 13], roof: 150 });
  for (const [x, z, y] of [[-35.8, -48.6, 0], [-22.4, -48.6, 0], [-18.7, -48.6, 0], [-5.3, -48.6, 0], [5.4, -48.6, 0], [31.2, -48.6, 0.0634], [43, -48.6, 0.0634], [101.5, -42, 0.075]]) track(c, x, z, z - 230, y);
  footbridge(c); c.anchor('spawn', 2.0, PH, -94, 0); c.anchor('platform4', -1.6, PH, -70, 0); return c.data();
}

$6 = { SEAL: SEAL, seal: seal, CABS: CABS, WAYS: WAYS, clockArt: clockArt, departures: departures, buildSealdah: buildSealdah, buildPlatforms: buildPlatforms }; __reg["src/places/sealdah.js"] = $6;
}
// ---- src/places/train.js
{
const Cell = $4.Cell; const M = $3.MAT_IDS;
// A standing Eastern Railway local (EMU): cream body, yellow-ochre front mask with a thin maroon edge. The cars near
// the buffers can be walked through; the far ones are painted sides only.

const BODY = [M.PAINT, 0xefdca6, { r: 1.1 }], LOW = [M.PAINT, 0xe0c078, { r: 1.1 }], RED = [M.PAINT, 0x8c4a40], MASK = [M.PAINT, 0xd6a03a, { r: 0.9 }], INN = [M.PAINT, 0xcfe0d4, { r: 1.1 }], DARK = [M.PAINT, 0x26262b], ROOF = [M.PAINT, 0x9a978c, { r: 1.2 }], STEEL = [M.BRUSHED, 0xc9ccc8], SEAT = [M.PAINT, 0x3d7d6a];
const L = 20, HW = 1.62, FL = 1.02, TOP = 3.62, DOORS = [2.6, 7.6, 12.6, 17.6];

function shell(c, z, full) { // one car from z back to z - L
  c.push().move(0, 0, z - L); const at = DOORS, win = [0.9, 4.3, 5.9, 9.3, 10.9, 14.3, 15.9, 19.1], U = (k) => c.use(k);
  for (const s of [-1, 1]) {
    const op = []; for (const d of at) op.push({ at: d, w: 1.3, y0: 0, y1: 2.0, reveal: STEEL }); for (const w of win) op.push({ at: w, w: 0.95, y0: 0.92, y1: 1.7, reveal: DARK });
    if (full) { const o = op.map((q) => ({ ...q, at: s > 0 ? L - q.at : q.at })); c.wall(s * HW, s > 0 ? L : 0, s * HW, s > 0 ? 0 : L, FL, TOP - 0.32, { t: 0.09, front: BODY, back: INN, open: o, ends: false, cap: false }); c.soft(() => { U(STEEL); for (const w of win) for (let b = -2; b <= 2; b++) c.box(s * HW, FL + 0.92, w + b * 0.18, 0.02, 0.78, 0.02, { skip: 'tb' }); for (const d of at) c.box(s * (HW - 0.55), FL, d, 0.035, 2.1, 0.035, { skip: 'tb' }); }); }
    else c.soft(() => { U(BODY); const q = [[s * HW, FL, L], [s * HW, FL, 0], [s * HW, TOP - 0.32, 0], [s * HW, TOP - 0.32, L]]; c.poly(s > 0 ? q : q.reverse()); U(DARK); for (const o of op) c.box(s * (HW + 0.002), FL + o.y0, o.at, 0.02, o.y1 - o.y0, o.w, { skip: 'tb' }); });
    c.soft(() => { U(LOW); c.box(s * (HW + 0.012), FL - 0.24, L / 2, 0.05, 0.26, L); U(RED); c.box(s * (HW + 0.05), FL + 0.7, L / 2, 0.012, 0.05, L); c.box(s * (HW + 0.05), TOP - 0.52, L / 2, 0.012, 0.09, L); U(BODY); for (const d of at) c.box(s * (HW + 0.052), FL, d, 0.016, 2.0, 1.32, { skip: 'btew' + (s > 0 ? 'w' : 'e') }); });
    if (full) { U(STEEL); for (const d of at) c.box(s * (HW + 0.05), FL - 0.06, d, 0.26, 0.06, 1.24); } // sill: closes the gap to the platform
    if (full) c.soft(() => { U(RED); for (const d of at) for (const e of [-1, 1]) c.box(s * (HW + 0.02), FL + 2.0, d, 0.1, 0.06, 1.4), c.box(s * (HW + 0.05), FL + 0.6, d + e * 0.72, 0.03, 0.9, 0.03); });
  }
  c.soft(() => { // roof: low arch, ventilators, underframe
    U(ROOF); const A = [[HW + 0.06, TOP - 0.34], [HW - 0.12, TOP - 0.1], [HW * 0.55, TOP + 0.06], [0, TOP + 0.12], [-HW * 0.55, TOP + 0.06], [-HW + 0.12, TOP - 0.1], [-HW - 0.06, TOP - 0.34]]; for (let k = 0; k < 6; k++) { const a = A[k], b = A[k + 1]; c.poly([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], L], [a[0], a[1], L]].reverse()); }
    for (const e of [0, 1]) { U(BODY); const p = A.map(([x, y]) => [x, y, e * L]); c.poly(e ? [[-HW, FL - 0.2, L], [HW, FL - 0.2, L], ...p] : [[HW, FL - 0.2, 0], [-HW, FL - 0.2, 0], ...p.reverse()]); }
    U([M.PAINT, 0x87857c]); for (let k = 0; k < 6; k++) c.box(0, TOP + 0.08, 1.8 + k * 3.3, 0.5, 0.16, 0.6); U(DARK); c.box(0, 0.5, L / 2, 2.4, 0.3, L - 1); for (const b of [3, L - 3]) { c.box(0, 0.35, b, 2.3, 0.35, 3); for (const w of [-1.1, 1.1]) for (const s of [-1, 1]) c.push().move(s * 0.86, 0.5, b + w).rotZ(Math.PI / 2), c.cyl(0, -0.06, 0, 0.42, 0.42, 0.12, 10), c.pop(); }
  });
  c.use([M.PAINT, 0x7f8784, { r: 1.2 }]); c.box(0, FL - 0.12, L / 2, HW * 2, 0.12, L, full ? {} : { skip: 'tb' });
  if (full) c.soft(() => { // inside: benches back to back, grab handles, fans and tubes
    U(INN); c.poly([[-HW, TOP - 0.36, 0], [HW, TOP - 0.36, 0], [HW, TOP - 0.36, L], [-HW, TOP - 0.36, L]]);
    for (const m of [5.1, 10.1, 15.1]) for (const s of [-1, 1]) { for (const e of [-0.62, 0.62]) { U(SEAT); c.box(s * 1.06, FL + 0.4, m + e, 1.0, 0.05, 0.42); U(STEEL); c.box(s * 1.06, FL, m + e, 0.05, 0.4, 0.3); } U(SEAT); c.box(s * 1.06, FL + 0.45, m + 0.86, 1.0, 0.5, 0.04); c.box(s * 1.06, FL + 0.45, m - 0.86, 1.0, 0.5, 0.04); }
    for (const s of [-1, 1]) { U(STEEL); c.box(s * 0.5, FL + 1.92, L / 2, 0.03, 0.03, L - 0.6); U([M.PAINT, 0xf2efe6]); for (let k = 0; k < 22; k++) c.box(s * 0.5, FL + 1.68, 1.2 + k * 0.82, 0.02, 0.24, 0.1); U([M.PAINT, 0xeaf2ff, { e: 0.8, night: true }]); for (const q of [3.8, 8.8, 13.8]) c.box(s * 0.9, TOP - 0.42, q, 0.05, 0.05, 1.1); }
  });
  c.pop();
}
function face(c, z) { // the driving end, looking to +z
  c.soft(() => { c.push().move(0, 0, z); c.use(MASK); c.bbox(0, 0.78, 0.02, 3.2, 2.62, 0.34, 0.14); c.use(RED); for (const s of [-1, 1]) c.box(s * 1.54, 0.85, 0.12, 0.07, 2.4, 0.16); c.box(0, 3.36, 0.12, 3.1, 0.06, 0.16);
    c.mat(M.GLASS, 0x2c3c46, { r: 0.4 }); for (const s of [-1, 1]) c.box(s * 0.68, 2.1, 0.19, 1.1, 0.82, 0.02); c.use([M.PAINT, 0xf4f0e4, { r: 0.8 }]); c.box(0, 1.98, 0.2, 2.7, 0.07, 0.04); for (const s of [-1, 1]) c.beam([s * 0.9, 2.12, 0.215], [s * 0.45, 2.66, 0.215], 0.02);
    c.use(DARK); c.box(0, 1.32, 0.195, 0.9, 0.24, 0.02); for (const s of [-1, 1]) { c.use([M.PAINT, 0xfff3cf, { e: 0.5 }]); c.push().move(s * 1.12, 1.42, 0.18).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.13, 0.13, 0.05, 12); c.pop(); c.use(DARK); c.push().move(s * 0.9, 0.95, 0.2).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.09, 0.09, 0.4, 10); c.use([M.PAINT, 0xf2eee2]); c.cyl(0, 0.4, 0, 0.23, 0.23, 0.05, 14); c.pop(); }
    c.use([M.PAINT, 0xf2eee2]); for (let k = -4; k <= 4; k++) c.box(k * 0.11, 0.42, 0.24, 0.03, 0.42, 0.03); c.box(0, 0.8, 0.24, 1.0, 0.04, 0.04); c.use([M.PAINT, 0xfff3cf, { e: 0.6 }]); c.push().move(0, 3.5, 0.12).rotX(Math.PI / 2); c.cyl(0, 0, 0, 0.16, 0.16, 0.1, 14); c.pop(); c.pop(); });
  c.ghost(0, 0, z + 0.05, 3.2, 3.4, 0.3);
}
// o: {x,z,yaw} world, cars, full = number of cars with an inside, no = number painted under the windscreen, bn = where it goes
function buildTrain(o) {
  const c = new Cell({ id: o.id, x: o.x, y: 0, z: o.z, yaw: o.yaw, range: 260 }); for (let k = 0; k < o.cars; k++) shell(c, -0.3 - k * 20.6, k < o.full); face(c, -0.2);
  for (let k = 0; k < o.full; k++) { c.zone({ x: 0, y: FL + 1.2, z: -10.3 - k * 20.6, hx: HW, hy: 1.35, hz: 10, amb: [0.42, 0.44, 0.4], sky: 0.35 }); c.lamp(0, TOP - 0.6, -10.3 - k * 20.6, 9, [1.1, 1.2, 1.3], { on: 'night' }); }
  c.board({ x: 0, y: 1.44, z: 0.02, yaw: 0, w: 0.84, h: 0.2, art: { bg: '#1c1c20', fg: '#fff', style: 'paint', lines: [{ t: o.no || '31612', s: 0.8, y: 0.52 }] }, range: 50 }); c.board({ x: 0, y: 3.12, z: 0.012, yaw: 0, w: 1.5, h: 0.26, glow: 0.5, art: { bg: '#15110a', style: 'led', lines: [{ t: o.bn || 'কৃষ্ণনগর', s: 0.86, y: 0.52, c: '#ffae2b' }] }, range: 60 });
  return c;
}

$7 = { buildTrain: buildTrain }; __reg["src/places/train.js"] = $7;
}
// ---- src/places/mess.js
{
const Cell = $4.Cell; const M = $3.MAT_IDS; const frame = $4.frame; const louvre = $4.louvre; const P = $5;
// Dutta Mess, Sitaram Ghosh Street: a rose-and-green three-storey house of about 1935. Local frame: +z is the street (north),
// +x is west, 0 the street door. Ground: passage with Mashima's stool, stairs, washing place. First floor: Arko's room
// at the sunny east end, where a later partition cuts the window in two. Top: the roof.


const MESS = { x: 357.02, z: -1314.5, yaw: -3.1182 };
const OUT = [M.PLASTER, 0xf0b3a0], TRIM = [M.PLASTER, 0xfbf0da], GRN = 0x2f6b4f, OX = [M.PLASTER, 0xa8402f, { r: 0.55 }], IN = [M.PLASTER, 0xe9efd8], DADO = { h: 1.25, mat: [M.PAINT, 0x7fae95, { r: 0.8 }] }, WOOD = [M.WOOD, 0x6b4128], HALL = [M.PLASTER, 0xf6e6b8], DADO2 = { h: 1.25, mat: [M.PAINT, 0x4f8f86, { r: 0.8 }] };
const XE = -8.9, XW = 8.9, ZB = -10.2, F0 = 0.2, FH = 3.3, F1 = F0 + FH, F2 = F1 + FH, RF = F2 + FH, HE = -2.3, HW = 2.3;
const SV = [-2.2, -7.62, 0.42, -3.6]; // stair well x0,z0,x1,z1

function shutter(c, x, y, z, yaw, w, h, open = 0) { // window drawn on a wall: stone hood, sill, green louvres, iron rods
  c.soft(() => { c.push().move(x, y, z).rotY(yaw); c.use(TRIM); c.box(0, h + 0.06, 0.07, w + 0.5, 0.1, 0.36); c.box(0, h, 0.04, w + 0.24, 0.07, 0.16); c.box(0, -0.09, 0.05, w + 0.3, 0.09, 0.2); c.mat(M.PAINT, 0x2a2b33); c.box(0, 0, 0.005, w, h, 0.02); frame(c, w, h, 0.06, 0.09, [M.PAINT, GRN, { r: 1.1 }], 0.04); for (const s of [-1, 1]) { c.push().move(s * (w / 2 - 0.04), 0, 0.07).rotY(-s * -open).move(-s * (w / 4 - 0.02), 0, 0); louvre(c, w / 2 - 0.05, h - 0.08, GRN); c.pop(); } c.pop(); });
}
function closedDoor(c, x, y, z, yaw, hex = GRN) { c.push().move(x, y, z).rotY(yaw); frame(c, 0.96, 2.1, 0.07, 0.1, [M.WOOD, 0x6b4128], 0.03, true); c.mat(M.PAINT, hex, { r: 1.1 }); c.box(0, 0, 0.02, 0.84, 2.03, 0.04); c.soft(() => { for (const s of [-1, 1]) for (const [a, b] of [[0.14, 0.75], [1.05, 0.82]]) c.box(s * 0.2, a, 0.045, 0.3, b, 0.016); c.mat(M.BRUSHED, 0xd9b66a); c.box(0.02, 1.0, 0.06, 0.16, 0.03, 0.03); }); c.pop(); }

function shellOf(c) {
  const win = (x) => ({ at: x - XE, w: 1.15, y0: 0.95, y1: 2.35, fill: ['bars', 'louvre_open'], swing: 1.9, side: -1 }), door = { at: -XE, w: 1.3, y0: 0, y1: 2.35 };
  c.wall(XE, 0, XW, 0, F0, F1, { front: OUT, back: HALL, open: [door], cap: false, dado: { h: 1.0, mat: [M.PLASTER, 0xa8574a], side: 1 } });
  c.wall(XE, 0, XW, 0, F1, F2, { front: OUT, back: IN, open: [win(-6.9), win(-4.2), win(0.9)], cap: false, dado: { side: -1, ...DADO } }); c.wall(XE, 0, XW, 0, F2, RF, { front: OUT, back: HALL, cap: false });
  c.wall(XE, ZB, XE, 0, F0, F1, { front: OUT, back: HALL, cap: false }); c.wall(XE, ZB, XE, 0, F1, F2, { front: OUT, back: IN, open: [{ at: -4.15 - ZB, w: 1.5, y0: 0.85, y1: 2.45, fill: ['bars', 'louvre_open'], swing: 2.3, side: -1 }], cap: false, dado: { side: -1, ...DADO } }); c.wall(XE, ZB, XE, 0, F2, RF, { front: OUT, back: HALL, cap: false });
  c.wall(XW, 0, XW, ZB, F0, RF, { front: OUT, back: HALL, cap: false }); c.wall(XW, ZB, XE, ZB, F0, RF, { front: OUT, back: HALL, cap: false, open: [{ at: XW - 1.4, w: 0.8, y0: 1.5, y1: 2.2, fill: 'grille' }, { at: XW + 0.9, w: 1.0, y0: 4.4, y1: 5.6, fill: 'grille' }, { at: XW + 0.9, w: 1.0, y0: 7.7, y1: 8.9, fill: 'grille' }] });
  for (const x of [-7, -4.3, 4.4, 7]) shutter(c, x, F0 + 0.95, 0.11, 0, 1.15, 1.4, 0); for (const x of [4.2, 7]) shutter(c, x, F1 + 0.95, 0.11, 0, 1.15, 1.4, x > 5 ? 2.2 : 0); for (const x of [-6.9, -4.2, 0.9, 4.2, 7]) shutter(c, x, F2 + 0.95, 0.11, 0, 1.15, 1.4, x === -4.2 || x === 7 ? 2.2 : 0);
  c.soft(() => { // hoods for the real windows, cornices, corner strips, a rain pipe, a hanging bamboo of washing
    c.use(TRIM); for (const x of [-6.9, -4.2, 0.9]) { c.box(x, F1 + 2.41, 0.18, 1.65, 0.1, 0.36); c.box(x, F1 + 0.86, 0.16, 1.45, 0.09, 0.2); } for (const y of [F1 - 0.12, F2 - 0.12, RF - 0.1]) c.box(0, y, 0.18, 18.2, 0.2, y > 10 ? 0.6 : 0.3); for (const x of [XE + 0.15, -2.6, 2.6, XW - 0.15]) c.box(x, F1, 0.15, 0.4, RF - F1, 0.14); c.box(0, F0 + 2.42, 0.2, 2.1, 0.16, 0.5);
    c.mat(M.PAINT, 0x6e7a70); c.tube([[2.95, RF, 0.2], [2.95, 0.3, 0.2]], 0.055, 7); c.mat(M.WOOD, 0xb58a4c); c.beam([5.4, F2 + 0.75, 0.15], [5.8, F2 + 0.95, 1.9], 0.05); c.at(5.6, F2 + 0.84, 1.0, () => { c.rotY(Math.PI / 2 - 0.2); P.cloth(c, 1.3, 1.5, 0xd4574a, { border: 0xf5c832, amp: 0.05 }); });
    c.mat(M.PAINT, 0x5b5f66); for (let k = 0; k < 4; k++) c.box(1.4 + k * 0.32, F0 + 1.5, 0.16, 0.24, 0.32, 0.1); for (let k = 0; k < 3; k++) c.tube([[1.5 + k * 0.3, F0 + 1.82, 0.16], [1.5 + k * 0.2, F1 - 0.2, 0.2], [2.4, F1 + 0.4, 0.3], [3.2 + k * 0.4, F2 + 1.1, 0.35]], 0.012, 4);
  });
  // plinth, steps, the sitting ledge (rowak) either side of the door
  c.use([M.PAVER, 0xd8cdb8]); c.box(0, 0, 1.0, 17.8, 0.17, 2.0); c.use(OX); c.box(0, 0.1, 0.42, 1.9, 0.09, 0.7); for (const [x, w] of [[-5.2, 7], [5.6, 6.2]]) { c.use(TRIM); c.box(x, 0, 0.45, w, 0.42, 0.7); c.use(OX); c.box(x, 0.42, 0.45, w + 0.06, 0.06, 0.76); }
  c.board({ x: 0, y: F0 + 2.86, z: 0.3, w: 2.3, h: 0.56, range: 80, art: { bg: '#2f6b4f', border: '#f5e6b8', style: 'paint', lines: [{ t: 'দত্ত মেস', s: 0.58, y: 0.36, w: 800, c: '#fff3d0', f: 'serif' }, { t: 'DUTTA MESS · 1935', s: 0.22, y: 0.79, w: 600, c: '#f5c518' }] } }); c.board({ x: 1.05, y: F0 + 1.75, z: 0.13, w: 0.34, h: 0.24, range: 30, art: { bg: '#f7f3e6', border: '#1f4e9c', style: 'enamel', lines: [{ t: '১৭/বি', s: 0.6, y: 0.54, w: 800, c: '#1f4e9c' }] } });
  c.board({ x: -1.35, y: F0 + 1.55, z: 0.13, w: 0.7, h: 0.5, range: 25, art: { bg: '#f7efd8', style: 'paper', lines: [{ t: 'সিট খালি আছে', s: 0.34, y: 0.33, w: 800, c: '#b8322f' }, { t: 'Seat vacant. Gents', s: 0.2, y: 0.72, c: '#1b2340' }] } });
}
function halls(c) { // passage, stairs, landings
  const skirt = { h: 0.12, mat: OX };
  for (const [k, y] of [[0, F0], [1, F1], [2, F2]]) {
    c.wall(HW, 0, HW, ZB, y, y + FH, { t: 0.2, front: HALL, back: HALL, dado: DADO2, cap: false, skirt, ends: false }); c.wall(HE, ZB, HE, 0, y, y + FH, { t: 0.2, front: HALL, back: k === 1 ? IN : HALL, dado: k === 1 ? DADO2 : DADO2, cap: false, skirt, ends: false, open: k === 1 ? [{ at: -1.9 - ZB, w: 0.92, y0: 0, y1: 2.12 }] : [] });
    c.slab(k === 1 ? XE : HE, ZB, HW, 0, y, { t: 0.2, top: OX, under: [M.PLASTER, 0xf7efdc], edge: OX, holes: k ? [SV] : [] });
    if (k !== 1) closedDoor(c, HE + 0.1, y, -1.9, Math.PI / 2, 0x3b7f68); for (const z of [-2.2, -8.7]) closedDoor(c, HW - 0.1, y, z, -Math.PI / 2, k === 2 ? 0x3568a8 : GRN); if (k) c.wall(HE, -7.72, -0.2, -7.72, y, y + 1.0, { t: 0.1, front: HALL, back: HALL });
    // two flights round a small landing; the well opens to the next floor
    const st = { w: 1.18, n: 10, rise: 0.165, run: 0.27, tread: OX, riser: [M.PLASTER, 0xb5503c], edge: [M.PLASTER, 0xd9927a], side: HALL, under: 'slab' }; c.stairs({ ...st, x: -1.58, y, z: -3.62, yaw: Math.PI }); c.slab(-2.2, -7.62, 0.42, -6.31, y + 1.65, { t: 0.18, top: OX, under: HALL, edge: HALL }); c.stairs({ ...st, x: -0.2, y: y + 1.65, z: -6.32, yaw: 0 });
    const R = { h: 0.92, kind: 'deco', mat: [M.PAINT, 0x2f5f4c], top: WOOD, tw: 0.07 }; c.railing([[-0.92, y + 0.1, -3.7], [-0.92, y + 1.65, -6.2]], R); c.railing([[-0.84, y + 1.75, -6.2], [-0.84, y + 3.3, -3.7]], R); if (k) { c.railing([[0.5, y, -7.6], [0.5, y, -3.6]], R); }
  }
  c.railing([[0.5, RF, -7.6], [0.5, RF, -3.6]], { h: 0.92, kind: 'deco', mat: [M.PAINT, 0x2f5f4c], top: WOOD });
  c.door({ id: 'street', x: 0, y: F0, z: 0, yaw: Math.PI, w: 1.3, h: 2.32, kind: 'plank', hex: 0x2f6b4f, auto: 1.7, two: true, name: 'door_in' });
  c.zone({ x: 0, y: F0 + 1.6, z: ZB / 2, hx: 2.25, hy: 1.65, hz: 5.1, amb: [0.4, 0.33, 0.25], sky: 0.35 }); c.zone({ x: 0, y: F1 + 3.2, z: ZB / 2, hx: 2.25, hy: 3.3, hz: 5.1, amb: [0.42, 0.36, 0.28], sky: 0.4 });
  for (const [k, y] of [F0, F1, F2].entries()) { c.at(1.3, y + 3.08, -3.1, () => P.bulb(c, 0.35)); c.lamp(1.3, y + 2.55, -3.1, 7.5, k ? [2.0, 1.4, 0.75] : [2.6, 1.8, 0.95], { on: k ? 'night' : 'always' }); }
  // ---- foot of the stairs: Mashima's low stool, her brass betel box, ledger, keys, Lakshmi's shelf
  c.push().move(0.35, F0, -2.75); c.soft(() => { P.stool(c, 0.26); c.mat(M.FABRIC, 0xc9443a); c.bbox(0, 0.26, 0, 0.36, 0.03, 0.25, 0.012); c.at(0.42, 0, 0.12, () => { P.stool(c, 0.2, 0x5e3a22); c.at(0, 0.2, 0, () => { c.mat(M.BRUSHED, 0xe0b04a); c.lathe([[0, 0], [0.09, 0], [0.11, 0.05], [0.1, 0.09], [0.03, 0.13], [0, 0.14]], { seg: 14 }); }); }); c.at(-0.4, 0, 0.1, () => { c.mat(M.PAINT, 0x8a2f35); c.box(0, 0, 0, 0.24, 0.03, 0.33); c.mat(M.PAINT, 0xf4ecd6); c.box(0.01, 0.006, 0, 0.23, 0.018, 0.31); }); }); c.pop(); c.anchor('stool', 0.35, F0, -2.75, 0); c.anchor('hall', 0.6, F0, -1.2, Math.PI);
  c.soft(() => { c.push().move(HW - 0.1, F0 + 1.55, -4.6).rotY(-Math.PI / 2); c.use(WOOD); c.box(0, 0, 0.12, 0.6, 0.03, 0.26); c.box(0, 0.62, 0.12, 0.66, 0.05, 0.28); c.mat(M.PAINT, 0xd84a3a); c.box(0, 0.05, 0.02, 0.42, 0.52, 0.02); c.mat(M.PAINT, 0xffd45a, { e: 0.5 }); c.sphere(0, 0.35, 0.05, 0.09, 12, 8); c.mat(M.PAINT, 0xf59a1b); c.tube([[-0.24, 0.55, 0.1], [-0.12, 0.42, 0.13], [0, 0.38, 0.14], [0.12, 0.42, 0.13], [0.24, 0.55, 0.1]], 0.026, 6); c.mat(M.PAINT, 0xffb84a, { e: 1 }); c.sphere(0.2, 0.06, 0.16, 0.02, 6, 5); c.pop();
    for (let k = 0; k < 5; k++) c.at(1.95, F0, -5.3 - k * 0.17, () => { c.mat(M.RUBBER, [0x3568a8, 0x7a4632, 0x2b2b2e, 0xb8322f, 0x4f8f86][k]); for (const z of [-0.045, 0.045]) c.box(0, 0, z, 0.25, 0.025, 0.08); }); c.at(1.95, F0, -6.6, () => { c.mat(M.PAINT, 0x23262b); for (const x of [-0.05, 0.05]) { c.beam([x, 0, 0], [x + 0.12, 0.85, 0], 0.025); } });
    c.push().move(HE + 0.12, F0 + 1.4, -0.9).rotY(Math.PI / 2); c.use(WOOD); c.box(0, 0, 0, 0.6, 0.7, 0.04); c.mat(M.PAINT, 0x2b2b2e); for (let k = 0; k < 6; k++) c.box(-0.18 + (k % 3) * 0.18, 0.42 - (k > 2 ? 0.25 : 0), 0.03, 0.1, 0.14, 0.05); c.pop(); });
  c.board({ x: HW - 0.12, y: F0 + 1.85, z: -3.55, yaw: -Math.PI / 2, w: 0.5, h: 0.72, range: 14, art: { bg: '#fbf6ea', style: 'paper', border: '#c4587e', lines: [{ t: 'নিয়মাবলি', s: 0.13, y: 0.12, w: 800, c: '#b8322f' }, { t: '১। রাত এগারোটায় দরজা বন্ধ', s: 0.065, y: 0.32 }, { t: '২। জল নষ্ট করবেন না', s: 0.065, y: 0.46 }, { t: '৩। ছাদে রান্না নয়', s: 0.065, y: 0.6 }, { t: '৪। ভাড়া পাঁচ তারিখের মধ্যে', s: 0.065, y: 0.74 }, { t: '— মাসিমা', s: 0.085, y: 0.9, c: '#1f4e9c' }].map((l) => ({ c: '#1b2340', ...l })) } });
  // ---- washing place at the back of the passage: cement tank, brass tap, buckets, drying towel
  c.push().move(1.35, F0, -9.3); c.use([M.CONCRETE, 0xd8d6cc]); c.box(0, 0, -0.35, 1.7, 0.78, 0.7); c.mat(M.GLASS, 0x5fa0a4, { r: 0.2 }); c.box(0, 0.781, -0.35, 1.5, 0.004, 0.5); c.use([M.MARBLE, 0xa9d2cf]); c.box(0, 0.8, -0.72, 1.8, 0.9, 0.03); c.soft(() => { c.mat(M.BRUSHED, 0xd9b66a); c.tube([[0.3, 1.25, -0.7], [0.3, 1.25, -0.45], [0.3, 1.15, -0.42]], 0.02, 6); c.at(-0.4, 0, 0.42, () => P.bucket(c, 0x2a78c8)); c.at(0.15, 0, 0.3, () => P.bucket(c, 0xd4574a, 0.24)); c.at(0.4, 0.78, 0.0, () => { c.mat(M.PAINT, 0xf4a6b8); c.box(0, 0, 0, 0.09, 0.035, 0.06); }); c.mat(M.PAINT, 0xe8e0cc); c.beam([-3.4, 2.1, 0.5], [0.9, 2.1, 0.5], 0.01); c.at(-0.3, 2.1, 0.5, () => P.cloth(c, 0.7, 1.05, 0xd8463c, { border: 0xfaf2dc })); }); c.anchor('wash', 0, 0, 0.75, Math.PI); c.pop();
}
function room(c) { // Arko's room, first floor, east end. Three cots; his is the one by the half of the window.
  const zs = -4.15, y = F1; c.push().move(0, 0, 0); c.use([M.PLASTER, 0xf7efdc]); c.poly([[XE, F2 - 0.2, ZB], [HE, F2 - 0.2, ZB], [HE, F2 - 0.2, 0], [XE, F2 - 0.2, 0]]);
  c.wall(HE, zs, XE, zs, y, F2 - 0.2, { t: 0.07, front: [M.PAINT, 0xd8c39a, { r: 1.2 }], back: IN, cap: false, ends: false }); c.soft(() => { c.use(WOOD); for (let x = XE + 0.3; x < HE; x += 1.2) c.box(x, y, zs + 0.05, 0.05, 3.1, 0.03); c.box((XE + HE) / 2, y + 1.6, zs + 0.05, HE - XE, 0.05, 0.03); }); // the plywood partition
  c.zone({ x: (XE + HE) / 2, y: y + 1.55, z: zs / 2, hx: (HE - XE) / 2 + 0.05, hy: 1.6, hz: -zs / 2 + 0.05, amb: [0.36, 0.34, 0.27], sky: 0.4 });
  c.door({ id: 'room', x: HE, y, z: -1.9, yaw: -Math.PI / 2, w: 0.92, h: 2.1, kind: 'panel', hex: GRN, auto: 1.3, name: 'room_in' });
  // cots along the north and partition walls
  const bed = (x, z, a, o, n) => { c.push().move(x, y, z).rotY(a); P.cot(c, o.sheet, o); c.soft(() => P.net(c, n)); c.pop(); };
  bed(-8.25, -2.95, Math.PI, { sheet: 0x7fb2cf, pillow: 0xfbf4e2, quilt: 0xd98a3a }, 0xd6efe4); bed(-6.2, -0.72, Math.PI / 2, { sheet: 0xe0a24a, quilt: 0x4f7fae }, 0xf2d9dc); bed(-4.9, -3.55, -Math.PI / 2, { sheet: 0x9fc08a, quilt: 0xb8473c }, 0xdfe6f2);
  c.anchor('bed', -7.45, y, -2.6, -Math.PI / 2); c.anchor('lie', -8.25, y + 0.49, -2.95, Math.PI); c.anchor('window', -8.0, y, -3.6, -Math.PI / 2); c.anchor('room', -4.4, y, -2.1, -Math.PI / 2); c.anchor('cot2', -6.2, y, -1.5, 0); c.anchor('cot3', -4.9, y, -2.8, Math.PI);
  c.soft(() => {
    c.at(-8.35, y, -1.35, () => { c.rotY(Math.PI / 2); P.trunk(c, 0x2f7f86, 0.72); }); c.at(-8.35, y + 0.32, -1.35, () => { c.mat(M.PAINT, 0xf6f1e2); c.box(0.02, 0, 0.1, 0.24, 0.03, 0.17); P.bookPile(c, 3, 4); });
    c.at(-7.45, y, -0.32, () => { P.tinShelf(c, 0.7, 1.5); P.bookRow(c, -0.3, 0.12, 0.62, 0, 5, { d: 0.18 }); c.at(0.22, 0.62, 0, () => P.jar(c, 0xe0c080)); c.at(-0.18, 1.09, 0, () => P.jar(c, 0xf0e6c8, 0x2f6b4f)); c.at(0.1, 1.09, 0, () => { c.mat(M.BRUSHED, 0xcfd4d4); c.cyl(0, 0, 0, 0.045, 0.05, 0.11, 10); }); c.at(0, 0.17, 0, () => { c.mat(M.BRUSHED, 0xc6caca); c.cyl(-0.12, 0, 0, 0.1, 0.1, 0.16, 12); c.mat(M.FABRIC, 0x4f7fae); c.bbox(0.18, 0, 0, 0.22, 0.12, 0.2, 0.03); }); c.at(0, 1.53, 0, () => { P.suitcase(c, 0x7a4a2c, 0.5); }); });
    c.at(-3.2, y + 1.78, zs + 0.06, () => P.hooks(c, [0x6f9fc8, 0xf3ead2, 0xc8574a, 0]));
    c.at(HE - 0.45, y, -0.55, () => { P.stool(c, 0.44, 0x8a5636); c.at(0, 0.44, 0, () => { c.mat(M.TERRACOTTA, 0xb8693f); c.lathe([[0, 0], [0.09, 0.01], [0.14, 0.1], [0.12, 0.2], [0.05, 0.25], [0.055, 0.31], [0, 0.3]], { seg: 12 }); c.mat(M.BRUSHED, 0xd0d6d6); c.at(0.0, 0.31, 0, () => c.cyl(0, 0, 0, 0.035, 0.04, 0.09, 9)); }); });
    c.mat(M.PAINT, 0xe8e0cc); c.beam([XE + 0.1, y + 2.35, -1.9], [HE - 0.1, y + 2.35, zs + 0.3], 0.01); c.at(-4.0, y + 2.35, -3.23, () => { c.rotY(-0.29); P.cloth(c, 0.62, 0.72, 0xe8f0ee, { amp: 0.03 }); });
    c.at(-5.4, F2 - 0.27, zs + 0.09, () => P.tube(c, 1.2)); c.at(-8.1, F2 - 0.2, -2.0, () => P.bulb(c, 0.5)); c.push().move(-7.0, y + 0.001, -2.0).rotY(0.1); c.mat(M.FABRIC, 0xc9a86a, { r: 1.3 }); c.box(0, 0, 0, 1.0, 0.008, 1.5); c.mat(M.FABRIC, 0xb8473c, { r: 1.3 }); for (const e of [-0.68, 0.68]) c.box(0, 0.008, e, 0.98, 0.002, 0.06); c.pop();
  });
  c.lamp(-5.4, F2 - 0.5, zs + 0.5, 6.5, [1.9, 2.0, 2.0], { on: 'night', id: 'tube' }); c.lamp(-8.1, F2 - 0.9, -2.0, 6, [2.2, 1.5, 0.75], { on: 'night', id: 'bulb' });
  c.soft(() => { c.mat(M.PAINT, 0xcfc6b0); c.box(-5.9, F2 - 0.55, -2.1, 0.025, 0.35, 0.025); }); c.part({ id: 'fan', x: -5.9, y: F2 - 0.55, z: -2.1, spin: [0, 1, 0, 1.3], make: (m) => P.fanBlades(m) });
  c.board({ x: -5.55, y: y + 1.85, z: -0.125, yaw: Math.PI, w: 0.42, h: 0.62, range: 14, art: { bg: '#fbf6ea', style: 'paper', lines: [{ t: 'ॐ', s: 0.34, y: 0.2, c: '#d42a2f', w: 700 }, { t: 'সেপ্টেম্বর ২০২৬', s: 0.1, y: 0.48, w: 800, c: '#1f4e9c' }, { t: '১৩ ১৪ ১৫ ১৬ ১৭ ১৮ ১৯', s: 0.066, y: 0.62, c: '#1b2340' }, { t: '২০ ২১ ২২ ২৩ ২৪ ২৫ ২৬', s: 0.066, y: 0.73, c: '#1b2340' }, { t: 'মা লক্ষ্মী ভাণ্ডার, মুদি', s: 0.066, y: 0.9, c: '#b8322f' }] } });
  c.pop();
}
function buildMess() {
  const c = new Cell({ id: 'mess_amherst', x: MESS.x, y: 0, z: MESS.z, yaw: MESS.yaw, range: 170 }); shellOf(c); halls(c); room(c); top(c); return c.data();
}
function top(c) { // roof: head room over the stairs with an open doorway on the north side, clothes lines, tank, plants, view
  const y = RF, Y = [M.PLASTER, 0xf6d99c]; c.slab(XE - 0.25, ZB - 0.25, XW + 0.25, 0.25, y, { t: 0.2, top: [M.ROOFRED, 0xf0bda4], under: null, edge: TRIM, holes: [SV] }); const p = { t: 0.16, front: OUT, back: [M.PLASTER, 0xf3e3c8], capMat: TRIM };
  const jal = []; for (let u = 0.9; u < 17.2; u += 1.5) jal.push({ at: u, w: 0.7, y0: 0.25, y1: 0.72, fill: 'grille', barHex: 0x9c6a52 }); c.wall(XE, 0.08, XW, 0.08, y, y + 0.98, { ...p, open: jal }); c.wall(XE, ZB, XE, 0, y, y + 0.98, p); c.wall(XW, 0, XW, ZB, y, y + 0.98, p); c.wall(XW, ZB, XE, ZB, y, y + 0.98, p);
  const h = { t: 0.14, front: Y, back: HALL, cap: false }; c.wall(-2.3, -2.4, 1.6, -2.4, y, y + 2.4, { ...h, open: [{ at: 3.2, w: 0.9, y1: 2.05 }] }); c.wall(1.6, -2.4, 1.6, -7.75, y, y + 2.4, h); c.wall(1.6, -7.75, -2.3, -7.75, y, y + 2.4, h); c.wall(-2.3, -7.75, -2.3, -2.4, y, y + 2.4, { ...h, open: [{ at: 2.6, w: 0.9, y0: 1, y1: 1.9, fill: 'louvre_open' }] }); c.slab(-2.65, -8.1, 1.95, -2.0, y + 2.56, { t: 0.16, top: [M.ROOFGREY, 0xffffff], under: HALL, edge: TRIM }); c.zone({ x: -0.35, y: y + 1.2, z: -5.1, hx: 1.95, hy: 1.25, hz: 2.7, amb: [0.42, 0.36, 0.28], sky: 0.5 });
  c.door({ id: 'roof', x: 0.9, y, z: -2.4, yaw: 0, w: 0.9, h: 2.03, kind: 'plank', hex: 0x3568a8, auto: 1.3, name: 'roof_door' }); c.lamp(0.9, y + 2.3, -2.0, 7, [2.2, 1.5, 0.8], { on: 'night' });
  c.soft(() => { for (const [z, list] of [[-0.95, [[0xd4574a, 0xf5c832, 1.7, 1.25], [0xfaf4e6, 0, 0.8, 0.9], [0x4f8fc0, 0xf5e6b8, 1.8, 1.3], [0xe59a3a, 0, 0.6, 0.7]]], [-3.4, [[0x5aa06a, 0xd42a2f, 1.8, 1.3], [0xf4d6dc, 0, 0.9, 0.8], [0x7a4f8f, 0xf5c832, 1.7, 1.2]]]]) { c.mat(M.WOOD, 0xb58a4c); for (const x of [XE + 0.5, -3.1]) c.cyl(x, y, z, 0.035, 0.03, 2.1, 6); c.mat(M.PAINT, 0xf0e8d2); c.tube([[XE + 0.5, y + 2.05, z], [-6.6, y + 1.93, z], [-4.5, y + 1.93, z], [-3.1, y + 2.05, z]], 0.007, 4); let x = XE + 0.85; for (const [a, b, w, l] of list) { if (x + w > -3.1) break; c.at(x + w / 2, y + 1.94, z, () => P.cloth(c, w, l, a, { border: b || undefined, amp: 0.06, ph: x, lean: 0.12 })); x += w + 0.16; } } });
  c.at(6.9, y, -8.6, () => P.waterTank(c)); c.at(4.9, y, -8.8, () => { c.scale(0.85); P.waterTank(c, 0x2f6fa8); }); c.soft(() => { c.mat(M.PAINT, 0x8a9296); c.tube([[6.9, y + 0.6, -7.9], [6.9, y + 0.15, -7.6], [2.0, y + 0.15, -7.6], [1.8, y + 0.15, -7.0]], 0.025, 5);
    for (const [x, z, s, h] of [[3.0, -0.45, 1.1, 0x3f8f4a], [3.5, -0.42, 0.9, 0x5aa04a], [4.1, -0.46, 1.2, 0x2f7f45], [5.1, -0.44, 1, 0x6fae4a], [8.4, -2.2, 1.3, 0x3f8f4a], [8.45, -2.9, 1, 0x5aa04a]]) c.at(x, y, z, () => P.pot(c, h, s)); c.mat(M.PAINT, 0xd42a2f); for (let k = 0; k < 5; k++) c.sphere(4.1 + Math.cos(k * 2.2) * 0.16, y + 0.55 + (k % 3) * 0.08, -0.46 + Math.sin(k * 2.2) * 0.16, 0.035, 6, 4);
    c.push().move(7.6, y + 0.98, 0.0); c.mat(M.PAINT, 0x9aa3a8); c.cyl(0, 0, 0, 0.025, 0.025, 0.7, 6); c.push().move(0, 0.75, 0).rotX(0.9); c.lathe([[0, 0], [0.2, 0.03], [0.38, 0.11]], { seg: 14 }); c.lathe([[0.38, 0.115], [0.2, 0.04], [0, 0.01]], { seg: 14 }); c.pop(); c.pop(); });
  c.push().move(5.6, y, -3.2); P.bench(c, 1.5); c.pop(); c.push().move(6.6, y, -2.6).rotY(0.4); P.stool(c, 0.4); c.pop(); // where evenings happen
  // Mashima's tulsi altar
  c.push().move(7.6, y, -5.6); c.use([M.PLASTER, 0xfaf2de]); c.box(0, 0, 0, 0.6, 0.55, 0.6); c.use(OX); c.box(0, 0.55, 0, 0.7, 0.07, 0.7); c.soft(() => c.at(0, 0.5, 0, () => P.pot(c, 0x4f9a55, 1.2))); c.pop();
  c.anchor('roof', 4.2, y, -1.0, 0); c.anchor('roof_bench', 5.6, y, -3.0, 0); c.anchor('roof_edge', -5.6, y, -0.5, 0);
}

$8 = { MESS: MESS, buildMess: buildMess }; __reg["src/places/mess.js"] = $8;
}
// ---- src/places/stalls.js
{
const Cell = $4.Cell; const M = $3.MAT_IDS; const P = $5;
// The two stalls of the first days: Bablu's tea by Mahakaran and Farhad-chacha's second-hand books on College Street.
// Local frame: +z looks at the road, 0 is where the seller stands or sits.


const BABLU = { x: -1366, z: -1046, yaw: -1.895 }, FARHAD = { x: -7.7, z: -1540, yaw: 1.184 };

function buildBablu() {
  const c = new Cell({ id: 'bablu', ...BABLU, y: 0, range: 120 }), G = 0.17, blue = 0x2f78b8; c.push().move(0, G, 0);
  // box counter on three sides, tin top
  c.mat(M.PAINT, blue, { r: 1.2 }); c.box(0, 0.06, 0.72, 2.3, 0.78, 0.5); c.box(-1.05, 0.06, 0.05, 0.42, 0.78, 0.9); c.soft(() => { c.mat(M.PAINT, 0x245f96, { r: 1.2 }); for (let k = 0; k < 10; k++) c.box(-1.03 + k * 0.23, 0.08, 0.975, 0.02, 0.74, 0.012); c.mat(M.BRICK, 0xffffff); for (const x of [-1, 1]) c.box(x, 0, 0.72, 0.26, 0.07, 0.4); c.mat(M.BRUSHED, 0xcfd6d8, { r: 1.1 }); c.box(0, 0.84, 0.72, 2.42, 0.03, 0.62); c.box(-1.05, 0.84, 0.05, 0.5, 0.03, 0.95); c.mat(M.PAINT, 0xf4c430); c.box(0, 0.76, 1.01, 2.3, 0.06, 0.03); });
  c.soft(() => {
    for (const [x, z, h] of [[-1.22, 1.0, 2.25], [1.22, 1.0, 2.25], [-1.22, -0.75, 2.5], [1.22, -0.75, 2.5]]) { c.mat(M.WOOD, 0xb58a4c); c.cyl(x, 0, z, 0.032, 0.028, h, 7); }
    // blue tarpaulin, sagging between the poles, propped out over the bench
    const n = 10, m = 7, P0 = (u, v) => [-1.45 + 2.9 * u, 2.56 - 0.42 * v - 0.13 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - (v > 0.85 ? 0.06 : 0) + 0.02 * Math.sin(u * 19 + v * 5), -0.95 + 3.3 * v]; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.mat(M.FABRIC, (i + j) % 5 === 0 ? 0x3f90dc : 0x2a78c8, { r: 0.9 }); const q = [P0(i / n, (j + 1) / m), P0((i + 1) / n, (j + 1) / m), P0((i + 1) / n, j / m), P0(i / n, j / m)]; c.poly(q); c.poly(q.slice().reverse()); }
    c.push().move(0, 2.08, 2.35); P.cloth(c, 2.9, 0.2, 0x2a78c8, { amp: 0.025, folds: 9, n: 26 }); c.pop(); c.mat(M.WOOD, 0xb58a4c); for (const x of [-1.38, 1.38]) c.beam([x, 0, 2.5], [x, 2.12, 2.33], 0.045);
    // stove and kettle at one end, the second kettle, milk pan, jars, cups
    c.at(-0.85, 0.87, 0.72, () => { P.stove(c); c.at(0, 0.3, 0, () => { c.rotY(0.5); P.kettle(c, 1.25); }); }); c.at(-1.08, 0.87, 0.1, () => { c.mat(M.BRUSHED, 0xb9bfbf); c.lathe([[0, 0], [0.13, 0], [0.15, 0.13], [0.145, 0.13], [0.125, 0.012], [0, 0.012]], { seg: 14 }); c.mat(M.PAINT, 0xe9cfa4); c.cyl(0, 0.09, 0, 0.135, 0.135, 0.004, 14); c.mat(M.WOOD, 0x4a3020); c.beam([0.14, 0.12, 0], [0.42, 0.16, 0.05], 0.025); }); c.at(-0.42, 0.87, 0.62, () => { c.rotY(-0.7); P.kettle(c, 0.95); });
    const J = [0xd9a45a, 0xf0dca0, 0x9a5b34, 0xe8b45a, 0xc77a45, 0xe9cf8a]; for (let k = 0; k < 6; k++) c.at(0.06 + k * 0.19, 0.87, 0.53, () => P.jar(c, J[k], k % 2 ? 0x2468b0 : 0xc9302c)); for (let k = 0; k < 9; k++) c.at(0.12 + (k % 5) * 0.085, 0.87, 0.78 + (k > 4 ? 0.09 : 0), () => P.cupStack(c, 4 + ((k * 5) % 5))); for (let k = 0; k < 6; k++) c.at(0.65 + (k % 3) * 0.095, 0.87, 0.8 + (k > 2 ? 0.1 : 0), () => P.claycup(c));
    c.at(1.0, 0.87, 0.85, () => { c.mat(M.BRUSHED, 0xd9dedc); c.cyl(0, 0, 0, 0.11, 0.12, 0.02, 14); c.mat(M.PAINT, 0xe0b060); for (let k = 0; k < 6; k++) c.box(Math.cos(k) * 0.05, 0.02 + (k % 3) * 0.015, Math.sin(k) * 0.05, 0.09, 0.018, 0.045); });
    // back shelf with packets, strainer on a nail, the framed goddess, a radio
    c.mat(M.WOOD, 0x7a4a2c); for (const y of [1.2, 1.6]) c.box(0.1, y, -0.72, 2.3, 0.03, 0.24); c.box(0.1, 0, -0.84, 2.4, 1.95, 0.03); for (let k = 0; k < 15; k++) { c.mat(M.PAINT, P.cover(k * 5 + 2), { r: 0.9 }); c.box(-0.95 + k * 0.15, 1.23, -0.72, 0.13, 0.13 + (k % 3) * 0.035, 0.14); } for (let k = 0; k < 5; k++) c.at(-0.8 + k * 0.2, 1.63, -0.72, () => P.jar(c, J[5 - k])); c.at(0.55, 1.63, -0.7, () => { c.mat(M.PAINT, 0x8a2f35); c.bbox(0, 0, 0, 0.34, 0.2, 0.12, 0.02); c.mat(M.PAINT, 0xe8dcc0); c.box(-0.06, 0.03, 0.062, 0.18, 0.14, 0.006); c.mat(M.BRUSHED, 0xd0d0d0); c.beam([0.14, 0.2, 0], [0.3, 0.55, 0], 0.006); }); c.at(1.0, 1.63, -0.7, () => { c.mat(M.PAINT, 0xf59a1b); c.box(0, 0, 0, 0.2, 0.27, 0.03); c.mat(M.PAINT, 0xd42a2f); c.box(0, 0.04, 0.018, 0.13, 0.19, 0.004); });
    c.at(0, 2.2, 0.55, () => P.bulb(c, 0.2)); c.at(1.75, 0, 0.3, () => { P.bucket(c, 0x2f8f57, 0.32); }); c.at(1.72, 0, 0.8, () => { c.mat(M.TIN, 0x8a9a9a); c.cyl(0, 0, 0, 0.2, 0.24, 0.42, 12, { open: true }); for (let k = 0; k < 7; k++) c.at(Math.cos(k * 2.3) * 0.11, 0.34 + (k % 2) * 0.03, Math.sin(k * 2.3) * 0.11, () => { c.rotX(k); P.claycup(c, 1.1); }); }); for (let k = 0; k < 5; k++) c.at(1.5 + (k * 0.37) % 0.6, 0, 1.25 + (k * 0.23) % 0.4, () => { c.rotZ(1.4); P.claycup(c); });
  });
  c.push().move(-0.45, 0, 1.75); P.bench(c, 1.7, 0.42, 0x3f8a66); c.soft(() => c.at(0.5, 0.42, 0, () => { c.rotY(0.3); P.newspaper(c); })); c.pop(); c.push().move(-2.15, 0, 0.75).rotY(Math.PI / 2 + 0.1); P.bench(c, 1.4, 0.42, 0xb8693f); c.pop();
  // his sign stays blank board until the story paints it (index.js, flag `sign_painted`)
  c.soft(() => { c.mat(M.WOOD, 0xd8c39a); c.box(0, 2.18, 1.12, 1.9, 0.36, 0.03); }); c.board({ x: -1.23, y: 1.5, z: 1.0, w: 0.4, h: 0.56, range: 30, art: { bg: '#23302b', style: 'chalk', lines: [{ t: 'চা ১০', s: 0.24, y: 0.25, w: 700 }, { t: 'লেড়ো ১০', s: 0.17, y: 0.53, w: 600 }, { t: 'ধার চাহিয়া', s: 0.1, y: 0.76 }, { t: 'লজ্জা দিবেন না', s: 0.1, y: 0.89 }].map((l) => ({ c: '#f4efe0', ...l })) } });
  c.lamp(0, 1.9, 0.6, 6, [3, 2, 1], { on: 'night', id: 'bulb' }); c.lamp(-0.85, 1.12, 0.95, 1.7, [1.6, 0.6, 0.2], { on: 'always', flicker: 0.3 }); c.anchor('counter', 0.35, 0, 1.45, Math.PI); c.anchor('stove', -0.85, 1.3, 0.72, 0); c.anchor('sign', 0, 2.36, 1.14, 0); c.anchor('bench', -0.45, 0, 1.75, 0); c.anchor('seller', 0, 0, 0, 0); c.pop(); return c.data();
}

function buildFarhad() {
  const c = new Cell({ id: 'farhad', ...FARHAD, y: 0, range: 120 }), G = 0.17, GR = [M.PAINT, 0x1f6a48, { r: 1.1 }], GD = [M.PAINT, 0x174f38, { r: 1.1 }]; c.push().move(1.15, G, -0.35); // he sits at the left end, stall to his side
  const w = 3.0, d = 1.15, H = 2.45; c.use(GR); c.box(0, 0, -d / 2, w, 0.62, d); c.box(0, 0, -d - 0.02, w, H, 0.05); for (const s of [-1, 1]) c.box(s * (w / 2), 0, -d / 2, 0.06, H, d);
  c.soft(() => { c.use(GD); for (let k = 0; k < 4; k++) c.box(-1.12 + k * 0.75, 0.08, 0.012, 0.64, 0.46, 0.02); c.use(GR); c.box(0, H, -d / 2 + 0.12, w + 0.3, 0.09, d + 0.5); c.box(0, H - 0.22, 0.03, w + 0.06, 0.22, 0.06); c.use([M.PAINT, 0xf4c430]); c.box(0, H - 0.24, 0.045, w + 0.06, 0.03, 0.06);
    for (const s of [-1, 1]) { c.push().move(s * (w / 2 + 0.03), 0.66, 0).rotY(-s * 1.95); c.use(GR); c.box(s * 0.42, 0, 0, 0.84, 1.5, 0.04); c.use(GD); c.box(s * 0.42, 0.1, 0.025, 0.66, 1.3, 0.012); c.pop(); } // folding doors thrown back
    for (let r = 0; r < 5; r++) { const y = 0.66 + r * 0.33; c.use(GD); c.box(0, y - 0.025, -d + 0.2, w - 0.08, 0.025, 0.34); if (r === 2) { P.bookRow(c, -1.44, 0.22, y, -d + 0.24, 40 + r, { h: 0.27, d: 0.2, grey: 1 }); P.bookRow(c, 0.42, 1.44, y, -d + 0.24, 70, { h: 0.27, d: 0.2, grey: 1 }); } else P.bookRow(c, -1.44, 1.44, y, -d + 0.24, 40 + r, { h: 0.29, d: 0.2, grey: r > 2 }); for (let k = 0; k < 4; k++) if ((k + r) % 2) c.at(-1.1 + k * 0.7, y + 0.262, -d + 0.24, () => { c.rotY(Math.PI / 2); P.bookPile(c, 1, r * 4 + k, 0.18, 0.26); }); }
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { c.push().move(s * (w / 2 - 0.12), 0.66 + r * 0.42, -0.42).rotY(-s * Math.PI / 2); c.use(GD); c.box(0, -0.025, 0, 0.8, 0.025, 0.2); P.bookRow(c, -0.38, 0.38, 0, 0, 90 + r * 2 + s, { h: 0.28, d: 0.16 }); c.pop(); }
    // counter: flat books in tilted rows, piles at the ends, more on the pavement tied with string
    for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) { c.mat(M.PAINT, P.cover(k * 7 + r * 13), { r: 1.2 }); c.push().move(-1.22 + k * 0.243, 0.635 + (2 - r) * 0.06, -0.12 - (2 - r) * 0.2).rotX(0.25).rotY(((k * 5 + r) % 5 - 2) * 0.02); c.box(0, 0, 0, 0.2, 0.03, 0.27); c.mat(M.PAINT, 0xf6ecd0, { r: 1.2 }); c.box(0, 0.03, -0.05, 0.13, 0.002, 0.05); c.pop(); }
    for (const [x, z, n, a] of [[1.72, 0.35, 15, 0.2], [1.98, 0.1, 21, -0.3], [2.1, 0.45, 9, 0.7], [-0.2, 0.32, 6, 0.1], [0.12, 0.34, 9, 0.3], [0.45, 0.3, 5, -0.2]]) c.at(x, 0, z, () => { c.rotY(a); const h = P.bookPile(c, n, Math.round(x * 9) + 40, 0.21, 0.28); c.mat(M.PAINT, 0xc9a86a); c.box(0, h * 0.002, 0, 0.008, h + 0.006, 0.292); });
    c.push().move(0, H + 0.14, -0.15); c.use([M.FABRIC, 0xd9e6e2]); c.rotZ(Math.PI / 2); c.cyl(0, -1.4, 0, 0.07, 0.07, 2.8, 8); c.pop(); c.mat(M.WOOD, 0xb58a4c); c.beam([1.42, 0.02, 0.12], [1.55, 2.5, -0.05], 0.03); c.at(0, H - 0.3, -0.35, () => P.tube(c, 1.1, 1));
  });
  // the notebook's own place: a gap on the third shelf, with a slip of paper sticking out
  c.soft(() => { c.push().move(0.32, 1.32, -d + 0.26).rotZ(0.12); c.mat(M.FABRIC, 0x7a2f4f, { r: 1.2 }); c.box(0, 0, 0, 0.045, 0.235, 0.17); c.mat(M.PAINT, 0xf6ecd0); c.box(0, 0.23, 0.02, 0.028, 0.03, 0.05); c.mat(M.PAINT, 0xf5c832); c.box(0, 0.17, 0.0865, 0.042, 0.02, 0.003); c.pop(); }); c.anchor('shelf', 0.32, 1.42, -d + 0.35, 0); c.anchor('counter', 0.2, 0, 1.15, Math.PI);
  c.board({ x: 0, y: H + 0.4, z: 0.33, w: 2.9, h: 0.5, glow: 0.3, night: true, range: 80, art: { bg: '#174f38', border: '#f5c518', style: 'paint', lines: [{ t: 'পুরনো বই কেনা ও বেচা', s: 0.56, y: 0.37, w: 800, c: '#fff3d0', f: 'serif' }, { t: 'OLD BOOKS BOUGHT & SOLD', s: 0.22, y: 0.79, w: 600, c: '#f5c518' }] } }); c.soft(() => { c.use(GD); c.box(0, H + 0.09, 0.29, 3.0, 0.62, 0.04); });
  c.lamp(0, H - 0.45, 0, 5, [2.2, 2.2, 2.0], { on: 'night' }); c.lamp(0, H - 0.4, -0.3, 2.2, [0.7, 0.66, 0.55], { on: 'day' }); c.pop();
  c.push().move(-0.62, G, 0.0); P.stool(c, 0.42, 0x5e3a22); c.soft(() => c.at(0, 0.42, 0, () => { c.mat(M.FABRIC, 0x8a5aa0); c.bbox(0, 0, 0, 0.36, 0.04, 0.26, 0.015); })); c.pop(); c.anchor('stool', -0.62, G, 0, 0); return c.data();
}

$9 = { BABLU: BABLU, FARHAD: FARHAD, buildBablu: buildBablu, buildFarhad: buildFarhad }; __reg["src/places/stalls.js"] = $9;
}
// ---- src/places/hostel.js
{
const Cell = $4.Cell; const M = $3.MAT_IDS; const P = $5;
// The front of the youth hostel at Moulali: porch, sign, the counter and the man who fills in the form. The rooms upstairs are
// not built yet; the map's own house stands behind. Local frame: +z looks at the lane, z = 0 is the house wall.


const HOSTEL = { x: 627.56, z: 177.2, yaw: 1.302 };

function buildHostel() {
  const c = new Cell({ id: 'youth_moulali', ...HOSTEL, y: 0, range: 120 }), G = 0.17, cream = 0xf2dca6, green = 0x2f7a5c, red = 0x9c3b34, H = 3.12;
  c.mat(M.PAINT, 0xa8483c, { r: 0.55 }); c.box(0, -0.25, 1.4, 5.6, G + 0.25, 2.9); c.soft(() => { c.mat(M.PAINT, 0xd9cdb4, { r: 1 }); c.box(0, G - 0.06, 2.86, 5.62, 0.065, 0.06); c.box(1.2, -0.05, 3.0, 2.0, 0.13, 0.34); });
  // the wall of the porch, with the way in on the right
  c.mat(M.PLASTER, cream, { r: 1 }); c.box(-1.15, G, 0.5, 3.1, H - G, 0.16); c.box(2.4, G, 0.5, 0.8, H - G, 0.16); c.box(1.2, G + 2.3, 0.5, 1.6, H - G - 2.3, 0.16);
  c.soft(() => {
    c.mat(M.PAINT, red, { r: 1 }); c.box(-1.15, G, 0.585, 3.1, 0.9, 0.02); c.box(2.4, G, 0.585, 0.8, 0.9, 0.02); c.mat(M.PAINT, 0xf6e7c0); c.box(-1.15, G + 0.9, 0.59, 3.1, 0.05, 0.03); c.box(2.4, G + 0.9, 0.59, 0.8, 0.05, 0.03);
    // stairs going up into the dark, a green folding gate pushed to one side
    c.mat(M.PAINT, 0x3a3340, { r: 1 }); c.box(1.2, G, 0.06, 1.6, 2.3, 0.04); for (let k = 0; k < 4; k++) { c.mat(M.PAINT, [0xb8584a, 0xa84e42, 0x8a4440, 0x5e363c][k], { r: 0.6 }); c.box(1.2, G, 0.98 - k * 0.17, k ? 1.5 : 1.56, 0.17 * (k + 1), 0.18); }
    c.mat(M.PAINT, green, { r: 0.9 }); for (let k = 0; k < 7; k++) c.box(0.46 + k * 0.045, G, 0.44, 0.02, 2.26, 0.035); for (let k = 0; k < 6; k++) for (const s of [-1, 1]) c.beam([0.46, G + 0.2 + k * 0.36 + (s > 0 ? 0 : 0.2), 0.42], [0.74, G + 0.2 + k * 0.36 + (s > 0 ? 0.2 : 0), 0.42], 0.012); c.box(1.2, G + 2.27, 0.5, 1.66, 0.05, 0.1);
    // window behind the clerk: green shutters, folded back, and the dormitory's towels
    c.mat(M.PAINT, 0x4a5a6a, { r: 0.5 }); c.box(-1.25, G + 1.25, 0.59, 0.95, 1.05, 0.02); c.mat(M.PAINT, green); for (const s of [-1, 1]) { c.box(-1.25 + s * 0.74, G + 1.22, 0.62, 0.48, 1.12, 0.03); for (let k = 0; k < 9; k++) c.box(-1.25 + s * 0.74, G + 1.28 + k * 0.115, 0.645, 0.4, 0.03, 0.02); } c.box(-1.25, G + 2.3, 0.62, 1.05, 0.05, 0.06); c.box(-1.25, G + 1.2, 0.64, 1.05, 0.05, 0.1); c.mat(M.STEEL, 0x3c4148); for (let k = 0; k < 6; k++) c.box(-1.62 + k * 0.148, G + 1.25, 0.61, 0.014, 1.05, 0.014);
  });
  // canopy on two posts
  c.mat(M.PAINT, 0xf6e7c0, { r: 1 }); for (const x of [-2.55, 2.55]) c.box(x, G, 2.6, 0.2, H - G, 0.2); c.soft(() => { c.mat(M.PAINT, red); for (const x of [-2.55, 2.55]) c.box(x, G, 2.6, 0.225, 0.5, 0.225); c.mat(M.PAINT, 0xf1e4c6, { r: 1 }); c.box(0, H, 1.55, 5.7, 0.13, 2.75); c.mat(M.PAINT, green); c.box(0, H + 0.02, 2.94, 5.72, 0.09, 0.03); c.mat(M.STEEL, 0x596068); for (const x of [-1.9, 1.9]) c.beam([x, H + 0.12, 2.3], [x, H + 0.85, 2.72], 0.03); });
  c.board({ x: 0, y: H + 0.52, z: 2.8, w: 4.7, h: 0.74, glow: 0.3, night: true, range: 110, art: { bg: '#1f4e9c', border: '#f5e6b8', style: 'paint', lines: [{ t: 'রাজ্য যুব আবাস, মৌলালি', s: 0.54, y: 0.36, w: 800, c: '#fff3d0', f: 'serif' }, { t: 'STATE YOUTH HOSTEL · MOULALI', s: 0.23, y: 0.79, w: 600, c: '#f5c518' }] } });
  // the counter: green, with a wooden top worn pale in the middle
  c.mat(M.PAINT, 0x3f8a66, { r: 1.1 }); c.box(-1.2, G, 1.62, 1.9, 0.98, 0.46);
  c.soft(() => {
    c.mat(M.PAINT, 0x347556); for (let k = 0; k < 4; k++) c.box(-1.9 + k * 0.467, G + 0.14, 1.856, 0.4, 0.72, 0.014); c.mat(M.WOOD, 0xa8713f); c.box(-1.2, G + 0.98, 1.64, 2.04, 0.045, 0.62);
    c.at(-1.2, G + 1.025, 1.6, () => {
      c.mat(M.PAINT, 0xb8322f); c.box(-0.05, 0, 0.02, 0.62, 0.012, 0.4); c.mat(M.PAINT, 0xfbf3dc); c.box(-0.2, 0.012, 0.02, 0.29, 0.02, 0.37); c.box(0.1, 0.012, 0.02, 0.29, 0.016, 0.37); c.mat(M.PAINT, 0x6f86b8); for (let k = 0; k < 7; k++) c.box(-0.2, 0.033, -0.12 + k * 0.045, 0.24, 0.001, 0.005); c.mat(M.PAINT, 0x1f4e9c); c.beam([0.02, 0.045, 0.12], [0.16, 0.05, 0.02], 0.008);
      c.at(0.62, 0, 0.1, () => { c.mat(M.BRUSHED, 0xe0b04a, { r: 0.6 }); c.cyl(0, 0, 0, 0.055, 0.06, 0.012, 14); c.lathe([[0.052, 0.014], [0.046, 0.04], [0.026, 0.056], [0, 0.06]], { seg: 14 }); c.cyl(0, 0.058, 0, 0.008, 0.008, 0.016, 8); });
      c.at(-0.72, 0, -0.02, () => P.bookPile(c, 4, 5, 0.2, 0.28)); c.at(0.78, 0, -0.12, () => { c.mat(M.PAINT, 0x7fb09a); c.bbox(0, 0, 0, 0.19, 0.07, 0.17, 0.02); c.bbox(0, 0.08, 0, 0.23, 0.035, 0.05, 0.015); });
      c.at(0.42, 0, -0.1, () => P.claycup(c));
    });
    c.at(0, H - 0.03, 1.5, () => P.tube(c, 1.2, 0.9));
  });
  // a bench for those who wait, plants in paint tins, keys on their board, what the day has free
  c.push().move(2.05, G, 1.55).rotY(-Math.PI / 2); P.bench(c, 1.5, 0.42, 0x2f78b8); c.pop(); c.soft(() => { c.at(-2.5, G, 2.18, () => P.pot(c, 0x3f8f4a, 1.1)); c.at(2.45, G, 0.78, () => P.pot(c, 0x4f9a48, 0.9)); c.at(1.75, 0, 3.0, () => {}); });
  c.board({ x: -2.35, y: G + 1.72, z: 0.62, w: 0.5, h: 0.68, range: 30, art: { bg: '#23302b', border: '#8a5a36', style: 'chalk', lines: [{ t: 'আজ খালি', s: 0.17, y: 0.18, w: 800, c: '#fff6d8' }, { t: '১২টি শয্যা', s: 0.16, y: 0.42, c: '#f5c518' }, { t: 'এক রাত', s: 0.12, y: 0.66, c: '#d9efe0' }, { t: '₹ ২৩৬', s: 0.2, y: 0.85, w: 800, c: '#fff6d8' }] } });
  c.board({ x: 2.4, y: G + 1.7, z: 0.6, w: 0.52, h: 0.66, range: 26, art: { bg: '#fbf6ea', border: '#1f4e9c', style: 'enamel', lines: [{ t: 'নিয়ম', s: 0.17, y: 0.16, w: 800, c: '#b8322f' }, { t: 'ফটক বন্ধ রাত ১১টা', s: 0.1, y: 0.42, c: '#1b2340' }, { t: 'বেরোবেন বেলা ১০টায়', s: 0.1, y: 0.62, c: '#1b2340' }, { t: 'Gate shuts 11 pm', s: 0.09, y: 0.83, c: '#1f4e9c' }] } });
  c.lamp(0, H - 0.35, 1.6, 6.5, [2.3, 2.4, 2.2], { on: 'night' }); c.lamp(1.2, 1.9, 0.3, 1.8, [1.6, 1.1, 0.55], { on: 'always' });
  c.anchor('desk', -1.2, G, 1.08, 0); c.anchor('counter', -0.95, G, 2.25, Math.PI); c.anchor('bench', 2.05, G, 1.55, -Math.PI / 2); c.anchor('stairs', 1.2, G, 1.15, Math.PI);
  return c.data();
}

$10 = { HOSTEL: HOSTEL, buildHostel: buildHostel }; __reg["src/places/hostel.js"] = $10;
}
// ---- src/places/jobs.js
{
const buildSealdah = $6.buildSealdah; const buildPlatforms = $6.buildPlatforms; const buildTrain = $7.buildTrain; const buildMess = $8.buildMess; const buildBablu = $9.buildBablu; const buildFarhad = $9.buildFarhad; const buildHostel = $10.buildHostel;
// Runs inside the city worker. Building there keeps the picture smooth.





const build = (C, { k, o }) => ({ sealdah: buildSealdah, sealdah_platforms: buildPlatforms, mess_amherst: buildMess, bablu: buildBablu, farhad: buildFarhad, youth_moulali: buildHostel }[k] || (() => buildTrain(o).data()))();

// The map holds Sealdah's roofs as solid blocks (station, sheds, two forecourt canopies). We shrink those four footprints
// to a brick inside our own end wall, in every worker, before the first street tile is built.
const GONE = [[760, -517.8], [751.4, -534.3], [651.1, -587.5], [642.6, -580.9]], INTO = [655.8, -659.4];
function clear(C) {
  let n = 0; for (let t = 0; t < C.bStart.length - 1; t++) { const ox = (t % 64) * 512 - 16384, oz = Math.floor(t / 64) * 512 - 16384; if (Math.abs(ox + 256 - 700) > 700 || Math.abs(oz + 256 + 560) > 700) continue;
    for (let b = C.bStart[t]; b < C.bStart[t + 1]; b++) { const s = C.vs[b], x = ox + C.vx[s], z = oz + C.vz[s]; if (!GONE.some((g) => Math.hypot(g[0] - x, g[1] - z) < 0.6)) continue; n++; for (let k = s, e = s + C.nv[b], i = 0; k < e; k++, i++) { C.vx[k] = INTO[0] - ox + [0, 0.4, 0.4, 0][i & 3]; C.vz[k] = INTO[1] - oz + [0, 0, 0.4, 0.4][i & 3]; } C.nv[b] = 4; C.hq[b] = 2; } }
  // and keep trees out of the station, its forecourt and the pavement in front of the stalls
  if (!C.clear.some((q) => q[3] === 'places')) for (const [x, z] of [[8, -24], [45, -24], [-32, -24], [80, -24], [-14, 18], [14, 18], [44, 18], [66, 22], [2, 44], [28, 46], [54, 46]]) { const a = -1.1756, s = Math.sin(a), c = Math.cos(a); C.clear.push([673.9 + x * c + z * s, -616.3 - x * s + z * c, 27, 'places']); C.clear.push([357, -1313, 13, 'places'], [-1367, -1046, 5, 'places'], [630, 178, 8, 'places']); }
  return { n };
}

$11 = { build: build, clear: clear }; __reg["src/places/jobs.js"] = $11;
}
// ---- src/world/landmarks/plans.js
{

// True ground plans (metres from the centre of each building, x east, z south) of the public buildings modelled in civic.js, from the city data, and the numbers of the plain houses they replace.
const PLANS = {museum:{x:-1330.1,z:551.6,b:[263163],p:[[[-28.3,-84.5],[-26.3,-47.1],[-33.3,-47.7],[-35,-30.9],[-28.2,-30.1],[-35.5,34.1],[-44.5,33.3],[-46.3,51],[-37.5,51.9],[-41,82.6],[-29.3,83.9],[-28.9,80],[14.5,84.4],[16.3,65],[-26.9,60.6],[-21.9,11.3],[45.5,18],[46.2,-71]]]},grand:{x:-1260.1,z:129.1,b:[259568],p:[[[-67.9,25.4],[-54.2,27.5],[-52.4,16.4],[-21.7,21.3],[-25.4,44.8],[-37,43],[-38.7,53.7],[-33.3,54.5],[-36.4,74.8],[-4.3,79.8],[3.3,31.2],[30.5,35.4],[36.6,-2.8],[58.1,0.5],[67.8,-61.2],[-51.3,-79.8]]]},tipu:{x:-1209.7,z:-319.6,b:[255545],p:[[[16.5,14],[19.1,-10.3],[-16.5,-14],[-19.2,10.1]]]},medical:{x:-198,z:-1212.9,b:[240788],p:[[[-39.8,-35.3],[-50,1.5],[31.9,35.4],[50,-10.8],[12.1,-20.3],[15.3,-31.8],[-3.5,-35.1],[-7.8,-22.5]]]},presidency:{x:-59.1,z:-1539.7,b:[230618],p:[[[29.7,-40.5],[23.4,-23.8],[20.4,-24.9],[16.1,-13.8],[18.7,-12.9],[6.9,17.8],[4.2,17],[6.1,12.2],[1.1,10.3],[-0.4,14.2],[-22.5,5.8],[-13.5,-17.5],[-16.4,-18.7],[-14.9,-22.5],[-25,-26.4],[-26.5,-22.7],[-29.9,-23.9],[-32.5,-17.2],[-29.3,-15.9],[-38.4,7.8],[-41.6,6.6],[-44.3,13.3],[-41.9,14.2],[-43.5,18.6],[13.5,40.5],[14.6,37.6],[16.9,38.5],[19.9,30.7],[17.4,29.7],[26.1,7.1],[29.6,8.3],[34.2,-3.7],[31.5,-4.8],[38.7,-23.4],[41.5,-22.4],[44.4,-29.9],[41.5,-31],[43.2,-35.4]]]},sanskrit:{x:29.9,z:-1425.7,b:[240983],p:[[[-29.1,1.2],[-27.8,-2.7],[27.4,18.5],[26,22.2],[38.6,27],[45.1,10],[29.9,4.2],[35.2,-9.8],[-9.5,-26.9],[-13.5,-16.7],[-37,-25.7],[-45,-4.9]]]},marble:{x:-379.1,z:-2162.4,b:[219792],p:[[[-12.9,-12.1],[-15.9,6.9],[12,12.2],[15.9,-7.1]]]},jorasanko:{x:-500.9,z:-2493.7,b:[219378,219773,219782],p:[[[-18.2,-37.6],[-23,-19.8],[-37.7,-23.8],[-44.4,1.3],[-19,8.1],[-7.6,-34.8]],[[-7.1,5.7],[-6,2.7],[11.9,8.7],[14.4,1.1],[19.5,2.8],[23.6,-8.9],[14.4,-12.1],[12,-5.3],[-9.7,-12.7],[-15.1,2.9]],[[22.5,-1.8],[11.6,29.9],[33.5,37.4],[44.4,5.6]]]},andrew:{x:-1335.7,z:-1165.2,b:[240308],p:[[[0.6,-20.3],[-4.5,-22],[-17.8,17.5],[-13.2,19],[-14.8,23.7],[-1,28.3],[0.5,23.6],[4.1,24.8],[17.7,-15.7],[13.5,-17.2],[15.8,-24.3],[3.3,-28.4]]]},john:{x:-1851.8,z:-812.7,b:[249264],p:[[[-30.7,-5.8],[-18.3,-1.9],[-20.8,6.1],[-14.5,8.1],[-15.8,12.6],[8.2,20.1],[9.7,15.3],[23.5,19.7],[30.7,-2.9],[16.3,-7.4],[18,-12.8],[-5,-20],[-6.5,-15.2],[-12.8,-17.2],[-15,-10.7],[-27.8,-14.8]]]},townhall:{x:-1941.2,z:-603.9,b:[249250],p:[[[-0.5,-30],[-3.9,-20.5],[-8.8,-22.2],[-9.5,-20.1],[-19.3,-23.6],[-31,9.5],[-17.5,14.3],[-20,21.4],[4.2,29.9],[6.7,22.5],[19.2,26.9],[31,-6.5],[20.1,-10.4],[20.6,-11.6],[16.7,-13],[20.2,-22.6]]]},library:{x:-3208.7,z:3392.7,b:[282424],p:[[[-55.6,-70.8],[-56.2,-62.8],[-59.7,-63.1],[-61.1,-12.3],[-54.2,-11.8],[-53.7,38.9],[-57.8,38.2],[-58.1,63.9],[-35.2,65.1],[-35.7,61.3],[15.3,63.1],[15.6,69.7],[54.2,71.1],[53.7,50.1],[59.1,49.7],[60.9,34.9],[50.3,26.1],[43.4,31.6],[22.8,8.1],[22.7,2.8],[17.8,2.6],[17.8,-10.1],[5.1,-11.6],[4.6,-16.7],[-0.7,-16.4],[-2.4,-19.2],[-3.2,-45.6],[-23.2,-46.6],[-22.9,-61.3],[-32.7,-62.3],[-32.7,-71.1]]]}};
// Ground to keep free of trees: [building, part, wall, width, depth] of every porch, and the two buildings that stand on no plain house: [x, z, radius].
const PORCHES = [['museum', 0, 2, 16, 6], ['grand', 0, 15, 107, 5], ['medical', 0, 5, 20, 13], ['presidency', 0, 30, 14, 8], ['sanskrit', 0, 1, 24, 7], ['marble', 0, 1, 21, 9], ['jorasanko', 2, 1, 12, 5], ['andrew', 0, 4, 15, 8], ['john', 0, 4, 22, 6], ['john', 0, 10, 22, 6], ['john', 0, 7, 19, 7], ['townhall', 0, 7, 26, 13], ['townhall', 0, 15, 20, 7], ['library', 0, 9, 25, 17]];
const FREE = [[-1296, -62, 19], [-1284, -30, 19], [-1290, -20, 17], [108, 3556, 29]];
for (const [k, j, i, w, d] of PORCHES) { const L = PLANS[k], p = L.p[j], a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz), ux = dx / q, uz = dz / q, r = d / 2 + 2.5, n = Math.max(1, Math.ceil(w / r)); for (let s = 0; s < n; s++) { const t = q / 2 - w / 2 + ((s + 0.5) * w) / n; FREE.push([L.x + a[0] + ux * t - (-uz) * (-d / 2), L.z + a[1] + uz * t - ux * (-d / 2), r]); } }

$12 = { PLANS: PLANS, FREE: FREE }; __reg["src/world/landmarks/plans.js"] = $12;
}
// ---- src/world/citydata.js
{
const PLANS = $12.PLANS; const FREE = $12.FREE;
// The unpacked city and the small helpers every worker file shares. Lives in the city worker (and in Node tests).
// C holds the map: lines, buildings, land polygons, river distance. See DESIGN.md section 10 for its fields.



let C = null; // set by decode()

const HALF = 16384, TS = 512, NT = 64;
const un16 = (b, n = b.length / 2) => { const o = new Int16Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8); return o; };
const unu16 = (b, n = b.length / 2) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8); return o; };
const un32 = (b, n = b.length / 4) => { const o = new Int32Array(n); for (let i = 0; i < n; i++) o[i] = b[i] | (b[i + n] << 8) | (b[i + 2 * n] << 16) | (b[i + 3 * n] << 24); return o; };
const ihash = (a, b) => { let h = (Math.imul(a, 1664525) + Math.imul(b, 1013904223) + 12345) | 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; };
const rnd = (a, b) => ihash(a, b) / 4294967296;

async function decode(buf) {
  let u8 = new Uint8Array(buf); const raw = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const jl = new DataView(raw.buffer).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(raw.subarray(8, 8 + jl))), base = 8 + jl; const S = (k) => raw.subarray(base + meta.sec[k][0], base + meta.sec[k][0] + meta.sec[k][1]);
  const cnt = un32(S('cnt')), nv = S('nv'), n = nv.length; const bStart = new Uint32Array(cnt.length + 1); for (let i = 0; i < cnt.length; i++) bStart[i + 1] = bStart[i] + cnt[i]; const vs = new Uint32Array(n + 1); for (let i = 0; i < n; i++) vs[i + 1] = vs[i] + nv[i];
  const px = unu16(S('px')), pz = unu16(S('pz')), dx = un16(S('dx')), dz = un16(S('dz')); const vx = new Float32Array(vs[n]), vz = new Float32Array(vs[n]); let d = 0; for (let i = 0; i < n; i++) { let x = px[i] - 8192, z = pz[i] - 8192, o = vs[i]; vx[o] = x / 8; vz[o] = z / 8; for (let k = 1; k < nv[i]; k++) { x += dx[d]; z += dz[d]; d++; vx[o + k] = x / 8; vz[o + k] = z / 8; } }
  // lines
  const lh = unu16(S('lh')), lx = un32(S('lx')), lz = un32(S('lz')), lj = S('lj'), ly = S('ly'), lc = S('lc'); const nl = lh.length / 5, L = []; const PX = new Float32Array(lx.length), PZ = new Float32Array(lx.length); let o = 0;
  for (let i = 0; i < nl; i++) { const f = lh[i * 5], np = lh[i * 5 + 3]; let x = 0, z = 0; for (let k = 0; k < np; k++) { x += lx[o + k]; z += lz[o + k]; PX[o + k] = x / 4 - HALF; PZ[o + k] = z / 4 - HALF; } L.push({ c: f & 15, one: (f >> 4) & 1, br: (f >> 5) & 1, w: lh[i * 5 + 1] / 8, name: lh[i * 5 + 2], s: o, n: np, H: lh[i * 5 + 4] / 8 }); o += np; }
  const ph = unu16(S('ph')), ppx = un32(S('ppx')), ppz = un32(S('ppz')), P = []; o = 0; for (let i = 0; i < ph.length;) { const type = ph[i], nr = ph[i + 1]; i += 2; const rs = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let r = 0; r < nr; r++) { const np = ph[i]; i += 2; let x = 0, z = 0; const q = []; for (let k = 0; k < np; k++) { x += ppx[o]; z += ppz[o]; o++; const a = x / 4 - HALF, b = z / 4 - HALF; q.push([a, b]); if (r === 0) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); z0 = Math.min(z0, b); z1 = Math.max(z1, b); } } rs.push(q); } P.push({ type, rs, bb: [x0, z0, x1, z1] }); }
  const tx = un32(S('tx')), tz = un32(S('tz')); const clear = [...meta.clear, ...FREE], corr = meta.corr;
  // plain houses that make way for a landmark on the same plan shrink to a post inside it, so that every other house keeps its number and its looks
  for (const k in PLANS) for (const b of PLANS[k].b) { let x = 0, z = 0; for (let i = vs[b]; i < vs[b + 1]; i++) { x += vx[i] / nv[b]; z += vz[i] / nv[b]; } for (let i = vs[b]; i < vs[b + 1]; i++) { vx[i] = x + (vx[i] - x) * 0.004; vz[i] = z + (vz[i] - z) * 0.004; } }
  C = { meta, clear, corr, bStart, vs, nv, vx, vz, hq: S('hq'), st: S('st'), bits: S('bits'), L, PX, PZ, lj, ly, lc, P, sdf: S('sdf').slice(), sn: meta.sdfN, names: meta.names, tx, tz };
  // indexes: line segments and polygons per tile
  const T = NT * NT; C.segs = Array.from({ length: T }, () => []); C.polyT = Array.from({ length: T }, () => []); const tid = (x, z) => { const i = Math.floor((x + HALF) / TS), j = Math.floor((z + HALF) / TS); return i < 0 || j < 0 || i >= NT || j >= NT ? -1 : j * NT + i; };
  L.forEach((l, li) => { let last = -2; for (let k = 0; k < l.n - 1; k++) { const a = l.s + k, t = tid((PX[a] + PX[a + 1]) / 2, (PZ[a] + PZ[a + 1]) / 2); if (t < 0) { last = -2; continue; } if (t === last) C.segs[t][C.segs[t].length - 1] = k + 1; else C.segs[t].push(li, k, k + 1); last = t; } });
  P.forEach((p, pi) => { const i0 = Math.max(0, Math.floor((p.bb[0] + HALF) / TS)), i1 = Math.min(NT - 1, Math.floor((p.bb[2] + HALF) / TS)), j0 = Math.max(0, Math.floor((p.bb[1] + HALF) / TS)), j1 = Math.min(NT - 1, Math.floor((p.bb[3] + HALF) / TS)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) C.polyT[j * NT + i].push(pi); });
  return C;
}

const sdfAt = (x, z) => { const n = C.sn, s = n / (2 * HALF); const fx = (x + HALF) * s - 0.5, fz = (z + HALF) * s - 0.5; const i = Math.max(0, Math.min(n - 2, Math.floor(fx))), j = Math.max(0, Math.min(n - 2, Math.floor(fz))); const u = Math.min(1, Math.max(0, fx - i)), v = Math.min(1, Math.max(0, fz - j)), k = j * n + i, d = C.sdf; return ((d[k] * (1 - u) + d[k + 1] * u) * (1 - v) + (d[k + n] * (1 - u) + d[k + n + 1] * u) * v - 128) * 0.75; };

// growable typed buffers

class Buf { constructor(stride, n = 4096) { this.stride = stride; this.ab = new ArrayBuffer(stride * n); this.views(); this.n = 0; this.cap = n; this.idx = new Uint32Array(n * 2); this.ni = 0; } views() { this.i16 = new Int16Array(this.ab); this.u8 = new Uint8Array(this.ab); this.i8 = new Int8Array(this.ab); this.f32 = new Float32Array(this.ab); } room(k) { if (this.n + k > this.cap) { while (this.n + k > this.cap) this.cap *= 2; const o = this.u8; this.ab = new ArrayBuffer(this.stride * this.cap); this.views(); this.u8.set(o); } } tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const o = this.idx; this.idx = new Uint32Array(o.length * 2); this.idx.set(o); } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; } out() { const ix = this.n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni); return { vb: this.ab.slice(0, this.n * this.stride), ib: ix, n: this.ni }; } }

const FLOOR_H = [3.6, 4.1, 3.05, 3.05, 3.05, 3.7, 3.7, 4.2, 2.7, 4.1], BAY_W = [2.9, 3.3, 3.2, 3.3, 3.5, 3.2, 3.6, 4.2, 2.8, 3.4];
const heightOf = (q) => (q < 200 ? q / 2 : 100 + (q - 200) * 4);

const inPoly = (vx, vz, s, n, x, z) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const az = vz[s + i], bz = vz[s + j]; if (az > z !== bz > z && x < ((vx[s + j] - vx[s + i]) * (z - az)) / (bz - az) + vx[s + i]) c = !c; } return c; };

const clip = (p, ax, v, s) => { const o = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[ax] - v) * s, db = (b[ax] - v) * s; if (da >= 0) o.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };

// resampled line with miters, lengths and distance to the next junction

function lineGeo(l) {
  if (l.g) return l.g; const n = l.n, s = l.s, x = [], z = [], y = [], j = [], c = [], v = []; let d = 0; const Lseg = []; for (let k = 0; k < n - 1; k++) Lseg.push(Math.hypot(C.PX[s + k + 1] - C.PX[s + k], C.PZ[s + k + 1] - C.PZ[s + k]));
  for (let k = 0; k < n; k++) { x.push(C.PX[s + k]); z.push(C.PZ[s + k]); y.push(C.ly[s + k] / 8); j.push(C.lj[s + k] / 8); c.push(C.lc[s + k] / 8); v.push(d); if (k < n - 1) { const L = Lseg[k], j0 = C.lj[s + k] / 8, j1 = C.lj[s + k + 1] / 8; for (const [on, t] of [[j0, 16], [j1, L - 16]]) if (on && L > 40 && t > 0 && t < L) { const f = t / L; x.push(C.PX[s + k] + (C.PX[s + k + 1] - C.PX[s + k]) * f); z.push(C.PZ[s + k] + (C.PZ[s + k + 1] - C.PZ[s + k]) * f); y.push(y[y.length - 1] + 0); y[y.length - 1] = (C.ly[s + k] + (C.ly[s + k + 1] - C.ly[s + k]) * f) / 8; j.push(0); c.push(Math.min(C.lc[s + k], C.lc[s + k + 1]) / 8); v.push(d + t); } d += L; } }
  const m = x.length, jd = new Float32Array(m).fill(63); let a = 1e9; for (let k = 0; k < m; k++) { if (j[k] > 0) a = -j[k]; else if (k) a += v[k] - v[k - 1]; if (j[k] > 0) jd[k] = 0; else jd[k] = Math.min(jd[k], Math.max(0, a)); } a = 1e9; for (let k = m - 1; k >= 0; k--) { if (j[k] > 0) a = -j[k]; else if (k < m - 1) a += v[k + 1] - v[k]; if (j[k] <= 0) jd[k] = Math.min(jd[k], Math.max(0, a)); }
  const nx = [], nz = []; for (let k = 0; k < m; k++) { const p = Math.max(0, k - 1), q = Math.min(m - 1, k + 1); let ax = x[k] - x[p], az = z[k] - z[p], bx = x[q] - x[k], bz = z[q] - z[k]; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la < 1e-3) { ax = bx; az = bz; } if (lb < 1e-3) { bx = ax; bz = az; } const l1 = Math.hypot(ax, az) || 1, l2 = Math.hypot(bx, bz) || 1; const px = -az / l1, pz = ax / l1, qx = -bz / l2, qz = bx / l2; const kk = Math.max(0.35, 1 + px * qx + pz * qz); nx.push((px + qx) / kk); nz.push((pz + qz) / kk); }
  // each source point k maps to an index in the refined list
  const map = []; { let q = 0; for (let k = 0; k < n; k++) { while (Math.abs(x[q] - C.PX[s + k]) > 1e-4 || Math.abs(z[q] - C.PZ[s + k]) > 1e-4) q++; map.push(q); q++; } } return (l.g = { x, z, y, j, c, v, jd, nx, nz, m, map, len: d });
}

$13 = { get C() { return C; }, HALF: HALF, TS: TS, NT: NT, un16: un16, unu16: unu16, un32: un32, ihash: ihash, rnd: rnd, decode: decode, sdfAt: sdfAt, Buf: Buf, FLOOR_H: FLOOR_H, BAY_W: BAY_W, heightOf: heightOf, inPoly: inPoly, clip: clip, lineGeo: lineGeo }; __reg["src/world/citydata.js"] = $13;
}
// ---- src/street/shader_ids.js
{

// Pattern numbers understood by shader.js. In their own file because the worker must not load any GL code.
const PAT = { LOUVRE: 1, ROLL: 2, TIN: 3, BOOKS: 4, PACKS: 5, FOLDS: 6, CHECK: 7, TILE: 8, STRIPE: 9 };

$14 = { PAT: PAT }; __reg["src/street/shader_ids.js"] = $14;
}
// ---- src/street/kit.js
{
const Mesh = $0.Mesh; const M = $3.MAT_IDS; const PAT = $14.PAT;
// Mesh builder for street blocks: core Mesh plus the eight extra bytes shader.js reads, and a few flat-shape helpers.





class SMesh extends Mesh {
  constructor() { super(); this.x = []; this.grp = 0; this.e = [0, 0, 0, 0]; this.s = [0, 0, 0, 0]; }
  // o adds: pat (PAT), rand 0..255, wear 0..255 (height inside a pattern), win 1..255 (a window that lights up at night)
  mat(layer, color, o = {}) { if (!o.grain && (layer === M.PLASTER || layer === M.CONCRETE)) { layer = M.PAINT; o = { ...o, r: (o.r ?? 1) * 1.7 }; } /* small trims stay flat and clean; only broad walls carry plaster grain */ super.mat(layer, color, o); this.e = [this.grp, o.rand | 0, o.pat | 0, o.wear | 0]; if (o.win) { this.mt[2] = 128 + Math.round((o.e ?? 0.5) * 127); this.mt[3] = o.win; } return this; }
  v(...a) { const k = super.v(...a), e = this.e, s = this.s; this.x.push(e[0], e[1], e[2], e[3], s[0], s[1], s[2], s[3]); return k; }
  // rectangle in the XY plane facing +Z; ao = [bottom, top]
  q(x0, x1, y0, y1, z, ao) { if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) return this; return this.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], ao ? [ao[0], ao[0], ao[1], ao[1]] : undefined); }
  // the same, remembering the height inside the piece for patterns that need it (book tops)
  qp(x0, x1, y0, y1, z) { const k = this.count; this.q(x0, x1, y0, y1, z); this.x[(k + 2) * 8 + 3] = this.x[(k + 3) * 8 + 3] = 255; return this; }
  // horizontal rectangle, facing up
  top(x0, x1, z0, z1, y, ao) { return this.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], ao); }
  world(x, y, z) { const m = this.m; return [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]]; }
  yaw(a = 0) { const m = this.m, s = Math.sin(a), c = Math.cos(a); return Math.atan2(m[0] * s + m[6] * c, m[2] * s + m[8] * c); } // world yaw of a local one
  pack() { // 32-byte vertices
    const d = this.build(), n = d.verts, src = new Uint32Array(d.vb), out = new Uint32Array(n * 8), ex = new Uint32Array(new Uint8Array(this.x).buffer);
    for (let k = 0; k < n; k++) { for (let j = 0; j < 6; j++) out[k * 8 + j] = src[k * 6 + j]; out[k * 8 + 6] = ex[k * 2]; out[k * 8 + 7] = ex[k * 2 + 1]; }
    return { vb: out.buffer, ib: d.ib, n: d.n, verts: n, min: d.min, max: d.max };
  }
}
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const CLOTH = [0xD8432F, 0xF2B233, 0x2F6FB5, 0xF6EFE0, 0x3E9B6B, 0xE58AA0, 0x7A3F8C, 0xF08A3C, 0x9CC9DD, 0xC22F55];
// a sagging sheet or awning: from the wall edge down to the front edge, with a hanging lip
function awning(m, x0, x1, y, z0, z1, drop, col, o = {}) { m.mat(M.PAINT, col, { r: 1.4, ...o }); const n = o.n || 3; for (let k = 0; k < n; k++) { const a = x0 + (x1 - x0) * k / n, b = x0 + (x1 - x0) * (k + 1) / n, s = (u) => 0.10 * Math.sin(Math.PI * ((u - x0) / (x1 - x0) * n % 1 || 0)); const zm = (z0 + z1) / 2, ym = y - drop * 0.5 - (o.sag ?? 0.06); m.poly([[a, ym, zm], [b, ym, zm], [b, y, z0], [a, y, z0]]); m.poly([[a, y - drop, z1], [b, y - drop, z1], [b, ym, zm], [a, ym, zm]]); m.poly([[a, y - drop - 0.16 - s(a + 0.01), z1 + 0.01], [b, y - drop - 0.16 - s(b - 0.01), z1 + 0.01], [b, y - drop, z1], [a, y - drop, z1]]); } }
const leaves = (m, x, y, z, r, n, R, col = 0x4F8F45) => { m.mat(M.FABRIC, col, { r: 0.8 }); for (let k = 0; k < n; k++) { const a = R() * 6.28, e = 0.2 + R() * 1.1, l = r * (0.6 + R() * 0.6), dx = Math.cos(a) * Math.cos(e) * l, dz = Math.sin(a) * Math.cos(e) * l, dy = Math.sin(e) * l, w = l * 0.28; m.poly([[x, y, z], [x + dx * 0.5 - Math.sin(a) * w, y + dy * 0.6, z + dz * 0.5 + Math.cos(a) * w], [x + dx, y + dy * 0.8, z + dz], [x + dx * 0.5 + Math.sin(a) * w, y + dy * 0.6, z + dz * 0.5 - Math.cos(a) * w]], [0.6, 0.85, 1, 0.85]); } };
const pot = (m, x, y, z, r, R) => { m.mat(M.TERRACOTTA, 0xC86B45); m.cyl(x, y, z, r * 0.7, r, r * 1.5, 6, { open: 1 }); leaves(m, x, y + r * 1.4, z, r * 2.6, 7, R, pick([0x4F8F45, 0x6DA548, 0x3F7F58], R())); };
const garland = (m, x0, x1, y, z, sag, col, n = 6) => { m.mat(M.FABRIC, col, { e: 0.12 }); let p = null; for (let k = 0; k <= n; k++) { const t = k / n, c = [x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z]; if (p) m.beam(p, c, 0.055, 0.055); p = c; } };
const ball = (m, x, y, z, r) => m.sphere(x, y, z, r, 5, 3);

$15 = { M: $3.MAT_IDS, PAT: $14.PAT, SMesh: SMesh, pick: pick, CLOTH: CLOTH, awning: awning, leaves: leaves, pot: pot, garland: garland, ball: ball }; __reg["src/street/kit.js"] = $15;
}
// ---- src/street/names.js
{

// Shop trades: invented names in Bengali and English, how their boards are painted, and which trades each area has.
// Plain data with no GL or DOM at import time, so the worker (block.js) and the page (index.js, render/signs.js) both use it.

// hours = kind in sim/hours.js, stock = how the inside is dressed (goods.js), n = names
const TRADES = {
  books: { hours: 'bookshop', stock: 'books', n: [['বিদ্যাসাথী বুক ডিপো', 'BIDYASATHI BOOK DEPOT'], ['অক্ষরমালা প্রকাশনী', 'AKSHARMALA PRAKASHANI'], ['বাণী গ্রন্থালয়', 'BANI GRANTHALAY'], ['ছাত্রবন্ধু বই ঘর', 'CHHATRABANDHU BOI GHAR'], ['কিশলয় পুস্তকালয়', 'KISHALAY PUSTAKALAY'], ['নবজ্ঞান বুক হাউস', 'NABAGYAN BOOK HOUSE'], ['পাঠ্যপুস্তক ভাণ্ডার', 'TEXTBOOKS & GUIDES'], ['পুরোনো বইয়ের দোকান', 'OLD BOOKS BOUGHT & SOLD']] },
  stationery: { hours: 'bookshop', stock: 'packs', n: [['খাতাঘর', 'KHATA GHAR STATIONERS'], ['কালি ও কলম', 'PENS · INK · PAPER'], ['লেখনী স্টেশনার্স', 'LEKHANI STATIONERS'], ['রূপালি পেপার হাউস', 'RUPALI PAPER HOUSE'], ['বর্ণমালা', 'BARNAMALA SCHOOL GOODS']] },
  print: { hours: 'print_shop', stock: 'print', n: [['সোনালি ফটোকপি', 'PHOTOCOPY · SCAN · BINDING'], ['মুদ্রণী প্রেস', 'MUDRANI PRESS'], ['অক্ষর ডিটিপি', 'AKSHAR DTP CENTRE'], ['কুইক প্রিন্ট', 'QUICK PRINT'], ['নিউ ছাপাখানা', 'WEDDING CARDS PRINTED']] },
  tea: { hours: 'tea_stall', stock: 'cabin', n: [['চুমুক', 'CHUMUK TEA'], ['মিতালি কেবিন', 'MITALI CABIN'], ['ভোরের চা', 'TEA · TOAST · OMELETTE'], ['আড্ডা টি স্টল', 'ADDA TEA STALL'], ['বন্ধু কেবিন', 'BANDHU CABIN']] },
  sweets: { hours: 'sweet_shop', stock: 'sweets', n: [['রসময় মিষ্টান্ন ভাণ্ডার', 'RASAMAY SWEETS'], ['ক্ষীরসাগর', 'KHIRSAGAR SWEETS & CURD'], ['মধুমিতা সুইটস', 'MADHUMITA SWEETS'], ['জয়গুরু মিষ্টান্ন ভাণ্ডার', 'JOYGURU SWEETS'], ['নলিনী মিষ্টান্ন', 'NALINI MISHTANNA'], ['মিষ্টিমুখ', 'MISHTIMUKH']] },
  cloth: { hours: 'cloth_shop', stock: 'cloth', n: [['লক্ষ্মী বস্ত্রালয়', 'LAKSHMI BASTRALAY'], ['তাঁতঘর', 'TANT GHAR SAREES'], ['আঁচল', 'ANCHAL SAREE CENTRE'], ['নববধূ শাড়ি', 'NABABADHU SAREES'], ['মীনাক্ষী টেক্সটাইল', 'MINAKSHI TEXTILES'], ['শাড়ি মহল', 'SAREE MAHAL'], ['রাঙামাটি বস্ত্রালয়', 'RANGAMATI GARMENTS'], ['নিউ ফ্যাশন', 'NEW FASHION']] },
  tailor: { hours: 'cloth_shop', stock: 'cloth', n: [['মডার্ন টেলার্স', 'MODERN TAILORS'], ['পরিধান টেলার্স', 'PARIDHAN TAILORS'], ['সূচিশিল্প', 'SUCHISHILPA BLOUSE & FALL'], ['ফিটওয়েল টেলার্স', 'FITWELL TAILORS']] },
  shoes: { hours: 'shoe_shop', stock: 'packs', n: [['পদক্ষেপ', 'PADAKSHEP SHOES'], ['চরণ শু হাউস', 'CHARAN SHOE HOUSE'], ['পাদুকালয়', 'PADUKALAY'], ['আরাম শুজ', 'ARAM SHOES'], ['নিউ ফুটওয়্যার', 'NEW FOOTWEAR']] },
  bags: { hours: 'shoe_shop', stock: 'bags', n: [['ব্যাগ বাজার', 'BAG BAZAAR'], ['সফর ব্যাগ হাউস', 'SAFAR BAG HOUSE'], ['ছুটি লাগেজ', 'CHHUTI LUGGAGE'], ['থলে ঘর', 'THOLE GHAR']] },
  jewel: { hours: 'cloth_shop', stock: 'jewel', style: 'gold', n: [['কনকলতা জুয়েলার্স', 'KANAKLATA JEWELLERS'], ['স্বর্ণকমল', 'SWARNAKAMAL'], ['অলংকার জুয়েলার্স', 'ALANKAR JEWELLERS'], ['নূপুর জুয়েলার্স', 'NUPUR JEWELLERS'], ['মণিদীপা জুয়েলার্স', 'MANIDIPA JEWELLERS'], ['শ্রী স্বর্ণালয়', 'SHREE SWARNALAY']] },
  pharmacy: { hours: 'pharmacy', stock: 'pharmacy', n: [['সেবা মেডিকেল হল', 'SEBA MEDICAL HALL'], ['আরোগ্য ফার্মেসি', 'AROGYA PHARMACY'], ['নিরাময় মেডিকেল', 'NIRAMAY MEDICAL'], ['জীবন ফার্মেসি', 'JIBAN PHARMACY'], ['সঞ্জীবনী ঔষধালয়', 'SANJIBANI AUSHADHALAY']] },
  grocer: { hours: 'grocer', stock: 'grocer', n: [['অন্নপূর্ণা ভাণ্ডার', 'ANNAPURNA BHANDAR'], ['শ্যামা স্টোর্স', 'SHYAMA STORES'], ['দাস গ্রসারি', 'DAS GROCERY'], ['গৃহলক্ষ্মী স্টোর্স', 'GRIHALAKSHMI STORES'], ['জয় মা স্টোর্স', 'JOY MA STORES'], ['চাল ডাল তেল', 'RICE · DAL · OIL']] },
  spice: { hours: 'wholesale', stock: 'grocer', n: [['মশলা ভাণ্ডার', 'SPICE MERCHANTS'], ['এলাচ দারুচিনি', 'CARDAMOM & CINNAMON'], ['শুকনো ফল ভাণ্ডার', 'DRY FRUIT STORES'], ['কেশর ট্রেডার্স', 'KESAR TRADERS']] },
  hardware: { hours: 'wholesale', stock: 'hardware', n: [['বিশ্বকর্মা হার্ডওয়্যার', 'BISWAKARMA HARDWARE'], ['লোহাঘর', 'LOHA GHAR'], ['যন্ত্রপাতি ভাণ্ডার', 'TOOLS & SPARES'], ['নাট বল্টু হাউস', 'NUT BOLT HOUSE'], ['ভারত আয়রন স্টোর্স', 'BHARAT IRON STORES']] },
  electric: { hours: 'recharge', stock: 'electric', n: [['আলোছায়া ইলেকট্রিক', 'ALOCHHAYA ELECTRIC'], ['বিজলি ইলেকট্রিক', 'BIJLI ELECTRIC'], ['জ্যোতি লাইট হাউস', 'JYOTI LIGHT HOUSE'], ['দীপশিখা ইলেকট্রিক', 'DIPSHIKHA ELECTRIC'], ['পাখা ঘর', 'FANS & LAMPS']] },
  phone: { hours: 'recharge', stock: 'electric', n: [['হ্যালো মোবাইল', 'HELLO MOBILE'], ['নিউ টেলিকম', 'NEW TELECOM'], ['সিগন্যাল মোবাইল', 'SIGNAL MOBILE'], ['রিচার্জ ও রিপেয়ার', 'RECHARGE & REPAIR']] },
  salon: { hours: 'salon', stock: 'salon', n: [['নিউ স্টাইল সেলুন', 'NEW STYLE SALOON'], ['আধুনিক সেলুন', 'ADHUNIK SALOON'], ['রূপসী পার্লার', 'RUPASI BEAUTY PARLOUR'], ['রাজা হেয়ার কাটিং', 'RAJA HAIR CUTTING']] },
  eatery: { hours: 'pice_hotel', stock: 'cabin', n: [['অন্নদা পাইস হোটেল', 'ANNADA PICE HOTEL'], ['মায়ের রান্না', 'MAYER RANNA'], ['তৃপ্তি হোটেল', 'TRIPTI HOTEL · RICE & FISH'], ['পেট ভরে', 'PET BHORE EATING HOUSE'], ['ভাত ঘর', 'BHAT GHAR'], ['দুই বেলা হোটেল', 'DUI BELA HOTEL']] },
  biryani: { hours: 'biryani_shop', stock: 'cabin', style: 'fascia', n: [['বিরিয়ানি মহল', 'BIRYANI MAHAL'], ['নবাবি রান্নাঘর', 'NAWABI KITCHEN'], ['সুগন্ধা বিরিয়ানি', 'SUGANDHA BIRYANI'], ['দাওয়াত', 'DAWAT RESTAURANT']] },
  roll: { hours: 'roll_counter', stock: 'roll', n: [['রোল কর্নার', 'ROLL CORNER'], ['কাঠি রোল ঘর', 'KATHI ROLL GHAR'], ['জিভে জল', 'ROLL · CHOP · CUTLET'], ['এগ রোল সেন্টার', 'EGG ROLL CENTRE']] },
  cafe: { hours: 'salon', stock: 'sweets', style: 'fascia', n: [['কেক ও কফি', 'CAKE & COFFEE'], ['দার্জিলিং টি রুম', 'DARJEELING TEA ROOM'], ['সাঁঝবাতি ক্যাফে', 'SANJHBATI CAFE'], ['বেকারি নম্বর নয়', 'BAKERY No. 9']] },
  furniture: { hours: 'secondhand', stock: 'furniture', n: [['সেগুন ফার্নিচার', 'SEGUN FURNITURE'], ['কাঠগোলা', 'TIMBER MERCHANTS'], ['আরামকেদারা', 'ARAMKEDARA FURNITURE'], ['গৃহসজ্জা', 'GRIHASAJJA FURNITURE']] },
  music: { hours: 'photo_studio', stock: 'music', n: [['সুরমন্দির', 'SUR MANDIR INSTRUMENTS'], ['তানপুরা ঘর', 'SITAR · TANPURA · TABLA'], ['স্বরলিপি', 'SWARALIPI MUSIC HOUSE'], ['সুর ও ছন্দ', 'HARMONIUM MAKERS']] },
  utensils: { hours: 'wholesale', stock: 'utensils', n: [['কাঁসা পিতল ভাণ্ডার', 'BRASS & BELL METAL'], ['বাসনালয়', 'BASANALAY UTENSILS'], ['স্টিল বাসন ঘর', 'STEEL UTENSILS'], ['গৃহস্থালি', 'GRIHASTHALI']] },
  puja: { hours: 'grocer', stock: 'puja', n: [['দশকর্মা ভাণ্ডার', 'DASHAKARMA BHANDAR'], ['পূজা সামগ্রী', 'PUJA SAMAGRI'], ['মঙ্গলঘট', 'MANGALGHAT PUJA GOODS'], ['প্রদীপ দশকর্মা', 'PRADIP DASHAKARMA'], ['শাঁখা সিঁদুর', 'CONCH BANGLES']] },
  idol: { hours: 'kumartuli', stock: 'idol', n: [['শ্রীমা মৃৎশিল্পালয়', 'SHREEMA CLAY STUDIO'], ['মৃন্ময়ী শিল্পালয়', 'MRINMOYEE SHILPALAY'], ['রূপকার শিল্পালয়', 'RUPKAR SHILPALAY'], ['প্রতিমা ঘর', 'PRATIMA GHAR']] },
  optical: { hours: 'photo_studio', stock: 'electric', n: [['দৃষ্টি অপটিক্যাল', 'DRISHTI OPTICAL'], ['নয়ন চশমা ঘর', 'NAYAN OPTICIANS'], ['ছায়াছবি স্টুডিও', 'CHHAYACHHABI PHOTO STUDIO']] },
  paan: { hours: 'street_cart', stock: 'paan', n: [['পান বিলাস', 'PAN BILAS'], ['মিঠা পান', 'MITHA PAN · COLD DRINKS'], ['পান সুপারি', 'PAN SUPARI']] },
  lodge: { hours: 'home', stock: 'lobby', style: 'flex', n: [['শান্তি নিবাস লজ', 'SHANTI NIBAS LODGE'], ['যাত্রী নিবাস', 'JATRI NIBAS · ROOMS'], ['পান্থনিবাস', 'PANTHANIBAS GUEST HOUSE']] },
  bank: { hours: 'bank', stock: 'lobby', style: 'fascia', n: [['জনসেবা সমবায় ব্যাঙ্ক', 'JANASEBA CO-OPERATIVE BANK'], ['নগর সঞ্চয় সমিতি', 'NAGAR SAVINGS SOCIETY'], ['বীমা ও ভ্রমণ', 'INSURANCE · TRAVEL · TICKETS']] },
};
const TRADE_LIST = Object.keys(TRADES);

// hour kinds that move shutters and stalls. A vertex carries 1 + (kind*2 + late)*2 + closed (shader.js)
const KINDS = ['none', 'bookshop', 'bookstall', 'print_shop', 'tea_stall', 'sweet_shop', 'cloth_shop', 'shoe_shop', 'pharmacy', 'grocer', 'wholesale', 'recharge', 'salon', 'pice_hotel', 'biryani_shop', 'roll_counter', 'secondhand', 'photo_studio', 'kumartuli', 'street_cart', 'home', 'bank', 'hawker', 'fruit_cart', 'flower_stall', 'newsstand', 'cobbler', 'fish_market'];
const groupOf = (kind, late, closed) => 1 + (Math.max(0, KINDS.indexOf(kind)) * 2 + (late ? 1 : 0)) * 2 + (closed ? 1 : 0);

// Areas from research/look.json: centre, radius, trade weights (shut = always down), sign styles, pavement trade level.
// signs: tin = hand-painted board, flex = printed banner, fascia = back-lit box, enamel = plate
const A = (id, la, lo, r, mix, signs, stalls, rick = 0) => ({ id, x: (lo - 88.3639) * 102798, z: -(la - 22.5626) * 110744, r, mix, signs, stalls, rick });
const AREAS = [
  A('sealdah', 22.56797, 88.3711, 700, { tea: 9, eatery: 9, sweets: 5, lodge: 12, pharmacy: 10, print: 9, stationery: 4, cloth: 8, bags: 7, shoes: 6, phone: 5, electric: 5, shut: 10 }, { flex: 6, tin: 3, fascia: 1 }, 1.25, 1),
  A('college_street', 22.57729, 88.36418, 600, { books: 52, stationery: 8, print: 8, tea: 4, sweets: 6, cloth: 6, tailor: 3, pharmacy: 6, optical: 3, shut: 4 }, { tin: 6, flex: 4 }, 1.2, 1),
  A('burrabazar', 22.58139, 88.35284, 600, { cloth: 30, spice: 12, hardware: 10, electric: 8, puja: 10, jewel: 5, utensils: 10, tea: 4, eatery: 3, shut: 8 }, { tin: 6, fascia: 2, flex: 2 }, 1.4, 1),
  A('bbd_bagh', 22.5716, 88.35026, 600, { bank: 40, eatery: 14, tea: 8, stationery: 12, print: 12, shut: 14 }, { enamel: 5, fascia: 3, flex: 2 }, 1.3),
  A('esplanade_new_market', 22.5625, 88.3522, 650, { cloth: 20, shoes: 14, bags: 11, cafe: 7, biryani: 6, roll: 3, phone: 9, electric: 6, lodge: 9, optical: 5, jewel: 4, bank: 6 }, { fascia: 7, flex: 2, enamel: 1 }, 1.5, 1),
  A('park_street', 22.5535, 88.3525, 650, { cafe: 22, biryani: 13, bank: 27, cloth: 8, shoes: 6, books: 5, roll: 6, music: 3, shut: 6 }, { fascia: 9, enamel: 1 }, 0.6, 1),
  A('kumartuli_shobhabazar', 22.5985, 88.3635, 650, { idol: 44, puja: 18, grocer: 12, tea: 9, sweets: 5, hardware: 8, shut: 4 }, { tin: 9, flex: 1 }, 0.7, 1),
  A('shyambazar', 22.60133, 88.3725, 700, { cloth: 28, tailor: 6, sweets: 14, tea: 6, eatery: 5, jewel: 9, grocer: 11, pharmacy: 9, salon: 4, music: 3, shut: 4 }, { tin: 5, flex: 3, fascia: 2 }, 1.3, 1),
  A('bowbazar', 22.56914, 88.35961, 600, { jewel: 35, furniture: 20, music: 7, optical: 5, electric: 4, tea: 5, sweets: 5, eatery: 4, hardware: 8, shut: 7 }, { tin: 6, fascia: 3, flex: 1 }, 1, 1),
  A('bhowanipore', 22.53318, 88.34593, 700, { grocer: 14, sweets: 11, tea: 6, cloth: 14, tailor: 9, hardware: 12, pharmacy: 12, eatery: 8, salon: 6, shut: 6 }, { flex: 5, fascia: 4, tin: 1 }, 0.9),
  A('kalighat', 22.52, 88.343, 650, { puja: 32, sweets: 14, utensils: 12, eatery: 10, tea: 6, grocer: 12, idol: 5, cloth: 6, shut: 3 }, { tin: 7, flex: 3 }, 1.4),
  A('gariahat_ballygunge', 22.51944, 88.36515, 750, { cloth: 38, bags: 7, shoes: 8, jewel: 7, roll: 4, sweets: 7, cafe: 4, bank: 5, electric: 4, grocer: 6, salon: 4, shut: 3 }, { fascia: 7, flex: 3 }, 1.6),
  A('jadavpur', 22.49508, 88.37501, 700, { tea: 9, roll: 7, cafe: 6, print: 13, stationery: 6, grocer: 14, pharmacy: 11, cloth: 7, phone: 8, salon: 6, shut: 6 }, { flex: 9, fascia: 1 }, 1),
  A('tollygunge', 22.49477, 88.34509, 700, { eatery: 10, tea: 12, sweets: 8, grocer: 18, cloth: 10, phone: 10, pharmacy: 10, electric: 8, salon: 6, shut: 6 }, { flex: 8, tin: 2 }, 0.9),
  A('behala', 22.4932, 88.3154, 750, { cloth: 20, shoes: 8, grocer: 22, sweets: 12, tea: 8, pharmacy: 8, phone: 8, hardware: 8, shut: 6 }, { flex: 8, tin: 2 }, 1),
  A('salt_lake', 22.58638, 88.41553, 1500, { grocer: 24, pharmacy: 16, sweets: 12, salon: 10, tea: 10, print: 8, bank: 14, shut: 6 }, { fascia: 5, flex: 4, enamel: 1 }, 0.4),
  A('sector_v', 22.5752, 88.4315, 900, { cafe: 28, bank: 26, eatery: 20, tea: 12, print: 6, shut: 8 }, { fascia: 8, flex: 2 }, 0.8),
  A('howrah', 22.58387, 88.33403, 900, { hardware: 25, eatery: 10, tea: 8, sweets: 5, cloth: 12, shoes: 7, lodge: 11, grocer: 9, pharmacy: 6, shut: 7 }, { tin: 5, flex: 4, fascia: 1 }, 1.1),
];
const PLAIN = A('plain', 22.5, 88.36, 1, { grocer: 18, sweets: 10, tea: 9, cloth: 12, pharmacy: 9, phone: 8, salon: 7, hardware: 7, tailor: 5, print: 5, roll: 3, electric: 5, shut: 6 }, { flex: 7, tin: 3 }, 0.85);
function areaOf(x, z) { let b = PLAIN, bd = 1.35; for (const a of AREAS) { const d = Math.hypot(x - a.x, z - a.z) / a.r; if (d < bd) { bd = d; b = a; } } return b; }
function pickW(o, r) { let s = 0; for (const k in o) s += o[k]; r *= s; let last; for (const k in o) { last = k; if ((r -= o[k]) <= 0) return k; } return last; }

// ---- boards. Same key = same painting, so a busy street shares its paintings.
const TIN = [['#1F4E9C', '#F9D23C'], ['#F5C518', '#1F4E9C'], ['#C9302C', '#FFF6E0'], ['#1E6B45', '#F9D34A'], ['#F6EFDC', '#C2261F'], ['#0F6D78', '#FFF3D0'], ['#F2B632', '#8E1B16'], ['#8C2130', '#FFE28A']];
const FLEX = [['#D9251D', '#FFFFFF'], ['#FFD21F', '#B3121A'], ['#1356A8', '#FFFFFF'], ['#0E8A4A', '#FFF7C8'], ['#F47B20', '#FFFFFF'], ['#FFFFFF', '#C4161C'], ['#6A1B7A', '#FFE066']];
const FASC = [['#B5121B', '#FFF4E0'], ['#17315E', '#FFFFFF'], ['#0B5D4B', '#FFE9B0'], ['#FFF3DC', '#9A1420'], ['#2B2B33', '#FFD98A'], ['#D8447A', '#FFFFFF']];
const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function boardArt(key) { // 'trade|index|style'
  const [t, i, st] = key.split('|'), T = TRADES[t], [bn, en] = T.n[i % T.n.length], h = h32(key), gold = st === 'gold';
  const [bg, fg] = gold ? [h & 1 ? '#5A0F1C' : '#17131A', '#F2C75C'] : st === 'enamel' ? ['#F4F0E2', '#1D3C78'] : (st === 'tin' ? TIN : st === 'fascia' ? FASC : FLEX)[h % (st === 'tin' ? 8 : st === 'fascia' ? 6 : 7)];
  const long = bn.length > 15;
  return { key: 'st|' + key, px: 128, bg, fg, border: st === 'flex' ? null : fg, bw: st === 'tin' ? 3 : 2, style: st === 'tin' ? 'paint' : st === 'enamel' ? 'enamel' : 'flex', f: st === 'tin' && (h >> 4) % 3 === 0 ? 'serif' : 'sans',
    lines: [{ t: bn, s: long ? 0.46 : 0.56, w: 800, c: fg, y: 0.4, max: 0.86 }, { t: en, s: 0.19, w: 700, c: fg, y: 0.82, max: 0.84, f: 'sans' }],
    draw: st === 'tin' || st === 'flex' ? (x, W, H) => { x.globalAlpha = 0.9; x.fillStyle = fg; const r = H * 0.09; for (const s of [0.035, 0.965]) { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.moveTo(W * s, H * 0.42); x.ellipse(W * s + Math.cos(a) * r, H * 0.42 + Math.sin(a) * r, r * 0.8, r * 0.38, a, 0, 7); } x.fill(); } } : null };
}
// posters pasted on walls: invented plays, tutors, rooms to let
const POST = [['যাত্রাপালা', 'রাজা ও রাখাল', '#D8261E', '#FFE04A'], ['নাটক', 'শেষ ট্রামের যাত্রী', '#20386E', '#F6EBD0'], ['ঘর ভাড়া', 'মেস · ছাত্রদের জন্য', '#F7F1DE', '#1E2A4A'], ['কোচিং সেন্টার', 'অঙ্ক · ইংরেজি', '#FFD21F', '#B01217'], ['সার্কাস', 'এলো শহরে', '#E8742A', '#FFF7D8'], ['শারদ সংখ্যা', 'গল্প · কবিতা · ভ্রমণ', '#8E2A55', '#FFE9C0'], ['গানের ক্লাস', 'রবিবার সকালে', '#1E7A5C', '#FFF2C4'], ['রক্তদান শিবির', 'সবাই আসুন', '#FBF7EC', '#C4161C']];
const POSTERS = POST.length;
const posterArt = (i) => { const [a, b, bg, fg] = POST[i % POST.length]; return { key: 'poster|' + i, px: 128, bg, fg, style: 'paint', lines: [{ t: a, s: 0.17, w: 800, c: fg, y: 0.16, max: 0.86 }, { t: b, s: 0.085, w: 700, c: fg, y: 0.88, max: 0.86 }],
  draw: (x, W, H) => { const c = W / 2, y = H * 0.52; x.fillStyle = fg; x.globalAlpha = 0.92; x.beginPath(); if (i % 4 === 0) { x.arc(c, y, H * 0.17, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(c, y + H * 0.05, H * 0.09, 0, 7); } else if (i % 4 === 1) { x.roundRect(c - W * 0.3, y - H * 0.12, W * 0.6, H * 0.2, 8); x.fill(); x.fillStyle = bg; x.beginPath(); for (let k = 0; k < 4; k++) x.rect(c - W * 0.25 + k * W * 0.13, y - H * 0.08, W * 0.1, H * 0.07); } else if (i % 4 === 2) { x.moveTo(c - W * 0.32, y); x.lineTo(c, y - H * 0.18); x.lineTo(c + W * 0.32, y); x.lineTo(c + W * 0.24, y); x.lineTo(c + W * 0.24, y + H * 0.17); x.lineTo(c - W * 0.24, y + H * 0.17); x.lineTo(c - W * 0.24, y); } else for (let k = 0; k < 10; k++) { const a = k * 0.6283; x.moveTo(c, y); x.arc(c, y, H * 0.19, a, a + 0.32); } x.fill(); x.globalAlpha = 1; } }; };

$16 = { TRADES: TRADES, TRADE_LIST: TRADE_LIST, KINDS: KINDS, groupOf: groupOf, AREAS: AREAS, areaOf: areaOf, pickW: pickW, boardArt: boardArt, POSTERS: POSTERS, posterArt: posterArt }; __reg["src/street/names.js"] = $16;
}
// ---- src/street/goods.js
{
const M = $3.MAT_IDS; const PAT = $14.PAT; const pick = $15.pick; const CLOTH = $15.CLOTH; const ball = $15.ball; const garland = $15.garland; const leaves = $15.leaves;
// What is inside a shop: shelves and counter by trade. Local frame: x across, y up from the shop floor, z 0 at the wall face,
// negative inside. a = { x0, x1, h, d (depth), R (random), late, G(open) sets the open group }


const WOODC = [0x8A5A36, 0x6E472C, 0xA8743F];
const LIT = 0.30; // shop goods glow a little: they stand under tube lights
function shelf(m, x0, x1, y0, y1, z, pat, R, o = {}) { // rows of goods as painted fronts on real boards
  const n = o.n || Math.max(2, Math.round((y1 - y0) / (o.rh || 0.36))), rh = (y1 - y0) / n; const e = o.e ?? LIT;
  for (let k = 0; k < n; k++) { m.mat(M.PAINT, o.col || 0xE8E0D4, { pat, rand: Math.floor(R() * 255), e }); m.qp(x0 + 0.02, x1 - 0.02, y0 + k * rh + 0.035, y0 + (k + 1) * rh - 0.01, z - 0.03); m.mat(M.WOOD, o.wood || 0x9A6B42, { e: 0.14 }); m.box((x0 + x1) / 2, y0 + k * rh, z + 0.03, x1 - x0, 0.035, 0.16, { skip: 'n' }); }
}
function sides(m, a, pat, o = {}) { for (const s of [-1, 1]) { const x = s < 0 ? a.x0 : a.x1; m.push().move(x + -s * 0.02, 0, -a.d / 2 - 0.1).rotY(-s * Math.PI / 2); shelf(m, -a.d / 2 + 0.2, a.d / 2 - 0.15, 0.1, a.h - 0.3, 0.12, pat, a.R, o); m.pop(); } }
function counter(m, a, x0, x1, z, h, o = {}) { const w = x1 - x0, cx = (x0 + x1) / 2; m.mat(o.l ?? M.WOOD, o.c ?? pick(WOODC, a.R()), { e: 0.12, pat: o.pat, r: o.r }); m.box(cx, 0, z, w, h - 0.05, 0.42, { skip: 'b', aoLow: 0.6 }); m.mat(M.MARBLE, o.t ?? 0xEDE6D8, { e: 0.18 }); m.box(cx, h - 0.05, z, w + 0.06, 0.05, 0.5); }
function glassCase(m, a, x0, x1, z, h, fill) { // glass-front counter with lit trays inside
  const cx = (x0 + x1) / 2, w = x1 - x0; m.mat(M.PAINT, 0xF4F0E6, { e: 0.2, pat: PAT.TILE }); m.box(cx, 0, z, w, h * 0.45, 0.5, { skip: 'b' }); m.mat(M.PAINT, 0xFFF6DF, { e: 0.42 }); m.q(x0, x1, h * 0.45, h, z - 0.2); for (let k = 0; k < 2; k++) { m.mat(M.BRUSHED, 0xD6D8DA, { e: 0.2 }); const y = h * 0.45 + k * h * 0.27 + 0.02; m.box(cx, y, z, w - 0.04, 0.02, 0.4); fill(y + 0.02, z); } m.mat(M.BRUSHED, 0xC8CCD0); m.box(cx, h, z, w, 0.03, 0.5); for (const x of [x0, x1]) m.box(x, h * 0.45, z + 0.24, 0.025, h * 0.55, 0.025);
}
const stack = (m, x, y, z, n, R) => { for (let k = 0; k < n; k++) { m.mat(M.PAINT, pick([0xC9463A, 0xEAD9AE, 0x355F8C, 0xE9B23C, 0x4B8A63, 0x8E4B6E, 0xF3EBD9], R()), { e: 0.16 }); m.box(x + (R() - 0.5) * 0.03, y + k * 0.045, z + (R() - 0.5) * 0.03, 0.24, 0.042, 0.18, { skip: 'b' }); } };


const S = {
  books(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.BOOKS, a.R, { rh: 0.3 }); sides(m, a, PAT.BOOKS, { rh: 0.3 }); const w = a.x1 - a.x0; counter(m, a, a.x0 + 0.05, a.x1 - 0.6, -0.35, 0.72); for (let x = a.x0 + 0.2; x < a.x1 - 0.75; x += 0.27) stack(m, x, 0.72, -0.35, 2 + Math.floor(a.R() * 7), a.R); if (w > 2) stack(m, a.x1 - 0.25, 0, -0.3, 14, a.R); },
  packs(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R); sides(m, a, PAT.PACKS); glassCase(m, a, a.x0 + 0.05, a.x1 - 0.65, -0.4, 0.95, (y, z) => { for (let x = a.x0 + 0.2; x < a.x1 - 0.8; x += 0.3) { m.mat(M.PAINT, pick(CLOTH, a.R()), { e: 0.3 }); m.box(x, y, z, 0.2, 0.1, 0.22, { skip: 'b' }); } }); },
  print(m, a) { shelf(m, a.x0, a.x1, 1.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { col: 0xFFFFFF }); for (const x of [a.x0 + 0.5, a.x1 - 0.55]) { m.mat(M.PAINT, 0xD9DAD6, { e: 0.2 }); m.box(x, 0, -a.d + 0.5, 0.75, 0.95, 0.6); m.mat(M.PAINT, 0x3A4450, { e: 0.2 }); m.box(x, 0.95, -a.d + 0.5, 0.7, 0.12, 0.55); m.mat(M.PAINT, 0x7CE0C0, { e: 0.6 }); m.box(x, 0.98, -a.d + 0.79, 0.5, 0.03, 0.02); } counter(m, a, a.x0 + 0.05, a.x1 - 0.6, -0.35, 0.95, { l: M.PAINT, c: 0x3F78A8 }); stack(m, a.x0 + 0.5, 0.95, -0.35, 6, a.R); },
  cabin(m, a) { m.mat(M.PAINT, 0xF1E3C0, { e: 0.26, pat: PAT.TILE }); m.q(a.x0, a.x1, 0, 1.3, -a.d + 0.02); m.mat(M.PAINT, pick([0x8CC4B4, 0xE9B36B, 0xD98C7A], a.R()), { e: 0.24 }); m.q(a.x0, a.x1, 1.3, a.h, -a.d + 0.02); for (const z of [-0.75, -1.6]) if (-z < a.d - 0.4) { m.mat(M.MARBLE, 0xF2EDE2, { e: 0.2 }); m.box(a.x0 + 0.75, 0.7, z, 1.1, 0.04, 0.5); m.mat(M.WOOD, 0x6E472C, { e: 0.1 }); m.box(a.x0 + 0.75, 0, z, 0.08, 0.7, 0.3); for (const s of [-1, 1]) m.box(a.x0 + 0.75, 0.4, z + s * 0.38, 1.1, 0.04, 0.2); m.mat(M.STEEL, 0xE6E8EA, { e: 0.2 }); for (let k = 0; k < 3; k++) m.cyl(a.x0 + 0.4 + k * 0.3, 0.74, z, 0.035, 0.045, 0.1, 6); } counter(m, a, a.x1 - 1.0, a.x1 - 0.1, -0.4, 0.9, { l: M.PAINT, c: 0xB5483A }); m.mat(M.STEEL, 0xC9CCD0, { e: 0.15 }); m.cyl(a.x1 - 0.75, 0.9, -0.4, 0.17, 0.17, 0.24, 8); m.cyl(a.x1 - 0.32, 0.9, -0.4, 0.12, 0.12, 0.16, 8); },
  sweets(m, a) { m.mat(M.PAINT, 0xF6EEDC, { e: 0.3, pat: PAT.TILE }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); shelf(m, a.x0 + 0.2, a.x1 - 0.2, 1.3, a.h - 0.2, -a.d + 0.3, PAT.PACKS, a.R, { n: 2 }); glassCase(m, a, a.x0 + 0.05, a.x1 - 0.05, -0.36, 1.05, (y, z) => { let i = 0; for (let x = a.x0 + 0.22; x < a.x1 - 0.2; x += 0.34, i++) { const c = pick([0xFFF8EA, 0xF39A2B, 0x7A3B1E, 0xF7D046, 0xF3E3C2, 0xE86A4A], a.R()); m.mat(M.PAINT, c, { e: 0.34 }); for (let k = 0; k < 4; k++) ball(m, x + (k % 2) * 0.13 - 0.065, y + 0.045, z + 0.1 - (k >> 1) * 0.14, 0.055); } }); m.mat(M.TERRACOTTA, 0xD07A50, { e: 0.2 }); for (let k = 0; k < 4; k++) m.cyl(a.x0 + 0.3 + k * 0.25, 1.09, -0.36, 0.07, 0.09, 0.1, 6); },
  cloth(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.FOLDS, a.R, { rh: 0.44 }); sides(m, a, PAT.FOLDS, { rh: 0.44 }); m.mat(M.FABRIC, 0xF5EFE4, { e: 0.22 }); m.box((a.x0 + a.x1) / 2, 0, -a.d * 0.55, a.x1 - a.x0 - 0.4, 0.3, a.d * 0.5); for (let k = 0; k < 3; k++) { m.mat(M.FABRIC, pick(CLOTH, a.R()), { e: 0.24 }); m.box(a.x0 + 0.5 + a.R() * (a.x1 - a.x0 - 1), 0.3, -0.7 - a.R() * 0.5, 0.5, 0.06, 0.35); } a.out(() => { for (const s of [0, 1]) for (let k = 0; k < 3; k++) { const x = s ? a.x1 - 0.12 - k * 0.27 : a.x0 + 0.12 + k * 0.27, c = pick(CLOTH, a.R()), y = a.h - 0.12 - k * 0.04; m.mat(M.FABRIC, c, { e: 0.12 }); m.q(x - 0.13, x + 0.13, y - 1.35 + k * 0.12, y, 0.05 + k * 0.03, [0.8, 1]); m.mat(M.FABRIC, 0xF2C14E, { e: 0.12 }); m.q(x - 0.13, x + 0.13, y - 1.35 + k * 0.12, y - 1.22 + k * 0.12, 0.055 + k * 0.03); } }); },
  bags(m, a) { S.packs(m, a); a.out(() => { for (let k = 0; k < 7; k++) { const x = a.x0 + 0.2 + k * (a.x1 - a.x0 - 0.4) / 6, y = a.h - 0.65 - (k % 2) * 0.35; m.mat(M.FABRIC, pick([0x8A3A2C, 0x2A2E3A, 0xC98A3A, 0x3E6A8C, 0xB0486A, 0x5B7A4A], a.R()), { e: 0.1 }); m.box(x, y, 0.08, 0.3, 0.3, 0.12); m.mat(M.RUBBER, 0x55504A); m.beam([x - 0.08, y + 0.3, 0.08], [x, y + 0.5, 0.08], 0.02); m.beam([x + 0.08, y + 0.3, 0.08], [x, y + 0.5, 0.08], 0.02); } }); },
  jewel(m, a) { m.mat(M.FABRIC, 0x8A1F33, { e: 0.34 }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); m.mat(M.BRUSHED, 0xFFD873, { e: 0.5 }); for (let r = 0; r < 3; r++) for (let x = a.x0 + 0.3; x < a.x1 - 0.2; x += 0.36) { m.torus ? m.at(x, 1.15 + r * 0.45, -a.d + 0.06, (q) => { q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.1, 0.018, 8, 3); }) : 0; } glassCase(m, a, a.x0 + 0.05, a.x1 - 0.5, -0.4, 1.0, (y, z) => { for (let x = a.x0 + 0.2; x < a.x1 - 0.65; x += 0.2) { m.mat(M.FABRIC, 0x7A1730, { e: 0.3 }); m.box(x, y, z, 0.15, 0.03, 0.26, { skip: 'b' }); m.mat(M.BRUSHED, 0xFFD873, { e: 0.55 }); m.box(x, y + 0.03, z, 0.09, 0.02, 0.1); } }); },
  pharmacy(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { rh: 0.26, col: 0xFFFFFF, wood: 0xE9ECEA, e: 0.42 }); sides(m, a, PAT.PACKS, { rh: 0.26, col: 0xFFFFFF, wood: 0xE9ECEA }); glassCase(m, a, a.x0 + 0.05, a.x1 - 0.55, -0.4, 1.0, (y, z) => { for (let x = a.x0 + 0.2; x < a.x1 - 0.7; x += 0.22) { m.mat(M.PAINT, pick([0xFFFFFF, 0x6FC0D8, 0xF07A6A, 0x8FCB8A], a.R()), { e: 0.4 }); m.box(x, y, z, 0.15, 0.1, 0.2, { skip: 'b' }); } }); a.out(() => { const x = a.x1 - 0.2, y = a.h - 0.45; m.mat(M.PAINT, 0x19A55B, { e: 0.5 }); m.box(x, y, 0.4, 0.05, 0.12, 0.42); m.box(x, y - 0.15, 0.4, 0.05, 0.42, 0.12); }); },
  grocer(m, a) { shelf(m, a.x0, a.x1, 0.5, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R); sides(m, a, PAT.PACKS); counter(m, a, a.x0 + 0.1, a.x1 - 0.7, -0.75, 0.85); a.out(() => { const n = Math.max(2, Math.floor((a.x1 - a.x0 - 0.7) / 0.46)); for (let k = 0; k < n; k++) { const x = a.x0 + 0.28 + k * 0.46; m.mat(M.FABRIC, 0xD9C08E); m.cyl(x, 0, -0.26, 0.2, 0.21, 0.42, 7, { open: 1 }); m.mat(M.SAND, pick([0xF7EDD0, 0xF0B43C, 0xC8542E, 0x8B5A34, 0xE9D9A8, 0x93A24E], a.R()), { e: 0.1 }); m.cyl(x, 0.36, -0.26, 0.19, 0.03, 0.14, 7); } for (let k = 0; k < 5; k++) { const x = a.x0 + 0.15 + k * 0.17; for (let j = 0; j < 6; j++) { m.mat(M.PAINT, pick(CLOTH, (k * 0.37 + 0.1) % 1), { e: 0.14 }); m.q(x, x + 0.13, a.h - 0.3 - j * 0.15, a.h - 0.17 - j * 0.15, 0.0 - (j % 2) * 0.015); } } }); },
  hardware(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { col: 0xB9C0C4 }); a.out(() => { for (let k = 0; k < 7; k++) { m.mat(M.STEEL, pick([0xC9CDD0, 0x7E96A8, 0xB06A3E, 0xE8E4DA], a.R())); m.beam([a.x0 + 0.1 + k * 0.06, 0, -0.1 - k * 0.03], [a.x0 + 0.06 + k * 0.05, 1.9 + (k % 3) * 0.15, -0.3], 0.045); } for (let k = 0; k < 3; k++) m.at(a.x1 - 0.35 - k * 0.42, a.h - 0.5, 0.0, (q) => { q.mat(M.PAINT, pick([0xE4B52E, 0x2F6FB5, 0x3E9B6B, 0xC9302C], a.R())); q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.17, 0.04, 9, 4); }); m.mat(M.PAINT, 0x3E7FC0); for (let k = 0; k < 2; k++) m.cyl(a.x1 - 0.4 - k * 0.4, 0, -0.3, 0.13, 0.18, 0.3, 8, { open: 1 }); }); counter(m, a, a.x0 + 0.7, a.x1 - 0.1, -0.8, 0.85); },
  electric(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { e: 0.42 }); sides(m, a, PAT.PACKS); counter(m, a, a.x0 + 0.05, a.x1 - 0.6, -0.4, 0.95, { l: M.PAINT, c: 0x2F5E8C }); for (let k = 0; k < 5; k++) { m.mat(M.PAINT, pick([0xFFF1C8, 0xFFC86A, 0xF6F8FF, 0xFF8A6A], a.R()), { e: 0.85 }); const x = a.x0 + 0.3 + k * (a.x1 - a.x0 - 0.6) / 4; ball(m, x, a.h - 0.45 - (k % 2) * 0.2, -0.5, 0.08); m.mat(M.RUBBER, 0x777777); m.beam([x, a.h - 0.4 - (k % 2) * 0.2, -0.5], [x, a.h, -0.5], 0.012); } },
  salon(m, a) { m.mat(M.PAINT, 0xBFE0DC, { e: 0.3 }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); for (const x of [a.x0 + 0.7, a.x1 - 0.7]) { m.mat(M.GLASS, 0xCFE4EE, { e: 0.4, r: 0.5 }); m.q(x - 0.35, x + 0.35, 1.0, 1.9, -a.d + 0.06); m.mat(M.PAINT, 0xFFF4DA, { e: 0.8 }); m.q(x - 0.35, x + 0.35, 1.95, 2.02, -a.d + 0.07); m.mat(M.PAINT, 0xB5302E, { e: 0.16 }); m.box(x, 0.45, -a.d + 0.9, 0.55, 0.12, 0.5); m.box(x, 0.57, -a.d + 1.12, 0.5, 0.6, 0.1); m.mat(M.STEEL, 0xD0D4D8); m.cyl(x, 0, -a.d + 0.9, 0.2, 0.06, 0.45, 8); } },
  roll(m, a) { m.mat(M.PAINT, 0xF3D9A8, { e: 0.3, pat: PAT.TILE }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); counter(m, a, a.x0 + 0.05, a.x1 - 0.6, -0.3, 0.95, { l: M.PAINT, c: 0xD23B2B }); m.mat(M.CARBON, 0x555555); m.cyl(a.x0 + 0.6, 0.95, -0.3, 0.32, 0.32, 0.04, 12); m.mat(M.PAINT, 0xE8B45A, { e: 0.2 }); m.cyl(a.x0 + 0.55, 0.99, -0.28, 0.11, 0.11, 0.015, 8); m.mat(M.PAINT, 0xF4EDDC, { e: 0.2 }); for (let k = 0; k < 12; k++) ball(m, a.x0 + 1.15 + (k % 4) * 0.085, 1.0 + Math.floor(k / 8) * 0.07, -0.42 + (Math.floor(k / 4) % 2) * 0.09, 0.042); a.steam(a.x0 + 0.6, 1.05, -0.3); },
  furniture(m, a) { for (let k = 0; k < 3; k++) { const c = pick(WOODC, a.R()), x = a.x0 + 0.45 + k * (a.x1 - a.x0 - 0.9) / 2, z = -0.5 - (k % 2) * 0.9; m.mat(M.WOOD, c, { e: 0.12 }); m.box(x, 0.42, z, 0.5, 0.06, 0.48); m.box(x, 0.48, z - 0.22, 0.5, 0.62, 0.05); for (const s of [-1, 1]) for (const t of [-1, 1]) m.box(x + s * 0.21, 0, z + t * 0.2, 0.05, 0.42, 0.05, { skip: 'tb' }); } m.mat(M.WOOD, 0x7B4A2B, { e: 0.14 }); m.box(a.x0 + 0.5, 0, -a.d + 0.35, 0.95, 1.9, 0.5); m.mat(M.GLASS, 0xD6E6EC, { e: 0.3 }); m.q(a.x0 + 0.15, a.x0 + 0.85, 0.4, 1.7, -a.d + 0.61); m.mat(M.WOOD, 0x9A6338, { e: 0.14 }); m.box(a.x1 - 0.6, 0, -a.d + 0.2, 1.1, 1.3, 0.08); m.lathe([[0.04, 0], [0.09, 0.2], [0.04, 0.4], [0.08, 0.7], [0.03, 0.9]], { x: a.x1 - 0.2, z: -0.4, seg: 6 }); },
  music(m, a) { m.mat(M.PAINT, 0xEAD2A0, { e: 0.28 }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); for (let k = 0; k < 4; k++) { const x = a.x0 + 0.35 + k * (a.x1 - a.x0 - 0.7) / 3; m.mat(M.WOOD, k % 2 ? 0xC07A3A : 0x8A4A26, { e: 0.2 }); m.sphere(x, 0.85, -a.d + 0.25, 0.2, 8, 5, { sy: 1.1 }); m.box(x, 0.95, -a.d + 0.22, 0.09, 1.15, 0.06); } for (let k = 0; k < 4; k++) { m.mat(M.WOOD, 0x9A5A30, { e: 0.14 }); m.cyl(a.x0 + 0.35 + k * 0.4, 0, -0.45, 0.13, 0.15, 0.3, 9); m.mat(M.PAINT, 0xF5EDDC, { e: 0.2 }); m.cyl(a.x0 + 0.35 + k * 0.4, 0.3, -0.45, 0.14, 0.13, 0.02, 9); } },
  utensils(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { col: 0xF4E2B0 }); a.out(() => { for (let k = 0; k < 9; k++) { m.mat(M.BRUSHED, k % 2 ? 0xE9C169 : 0xE2E5E8, { e: 0.14 }); const x = a.x0 + 0.25 + (k % 5) * 0.42, y = k < 5 ? 0 : 0.27; if (x < a.x1 - 0.2) m.lathe([[0.1, 0], [0.17, 0.09], [0.15, 0.2], [0.18, 0.25]], { x, y, z: -0.3, seg: 8 }); } for (let k = 0; k < 4; k++) m.at(a.x0 + 0.3 + k * 0.45, a.h - 0.35, -0.05, (q) => { q.rotX(Math.PI / 2); q.mat(M.BRUSHED, 0xE9C169, { e: 0.16 }); q.cyl(0, 0, 0, 0.16, 0.13, 0.05, 9); }); }); },
  puja(m, a) { shelf(m, a.x0, a.x1, 0.1, a.h - 0.15, -a.d + 0.12, PAT.PACKS, a.R, { col: 0xFFD98A }); sides(m, a, PAT.PACKS, { col: 0xFFB06A }); counter(m, a, a.x0 + 0.05, a.x1 - 0.6, -0.4, 0.8, { l: M.PAINT, c: 0xC9302C }); a.out(() => { for (let k = 0; k < 4; k++) garland(m, a.x0 + 0.08 + k * (a.x1 - a.x0 - 0.16) / 4, a.x0 + 0.08 + (k + 1) * (a.x1 - a.x0 - 0.16) / 4, a.h - 0.06, 0.03, 0.22, k % 2 ? 0xF59A1B : 0xFFD23C, 5); m.mat(M.FABRIC, 0xD42A2F, { e: 0.14 }); for (let k = 0; k < 4; k++) m.q(a.x1 - 0.6 + k * 0.14, a.x1 - 0.5 + k * 0.14, a.h - 0.95, a.h - 0.2, 0.04); }); },
  idol(m, a) { m.mat(M.MUD, 0xD8BE96, { e: 0.18 }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); for (let k = 0; k < 3; k++) { const x = a.x0 + 0.5 + k * (a.x1 - a.x0 - 1) / 2, z = -a.d * 0.55 + (k % 2) * 0.3, c = k === 1 ? 0xE3D5BC : pick([0xA79A86, 0xC2A67C, 0xF3E7CF], a.R()), s = 0.95 + a.R() * 0.2; m.mat(M.MUD, c, { e: 0.2 }); m.lathe([[0.27, 0], [0.22, 0.5], [0.13, 0.85], [0.19, 1.12], [0.17, 1.25], [0.06, 1.32], [0.06, 1.38]].map((p) => [p[0] * s, p[1] * s]), { x, y: 0.2, z, seg: 8 }); m.sphere(x, 0.2 + 1.5 * s, z, 0.125, 8, 5, { sy: 1.2 }); for (const t of [-1, 1]) for (let j = 0; j < (k === 1 ? 4 : 1); j++) { const r = 0.5 + j * 0.42; m.beam([x + t * 0.15, 0.2 + 1.18 * s, z], [x + t * (0.15 + 0.34 * Math.sin(r)), 0.2 + 1.18 * s - 0.34 * Math.cos(r), z + 0.05], 0.065); m.beam([x + t * (0.15 + 0.34 * Math.sin(r)), 0.2 + 1.18 * s - 0.34 * Math.cos(r), z + 0.05], [x + t * (0.2 + 0.5 * Math.sin(r)), 0.35 + 1.18 * s - 0.34 * Math.cos(r), z + 0.2], 0.055); } m.mat(M.WOOD, 0x9A7048); m.box(x, 0.1, z, 0.7, 0.1, 0.5); } a.out(() => { m.mat(M.FABRIC, 0xE0BE6C); for (let k = 0; k < 8; k++) m.beam([a.x1 - 0.5 + a.R() * 0.3, 0, -0.35 + a.R() * 0.2], [a.x1 - 0.4 + a.R() * 0.3, 1.0 + a.R() * 0.4, -0.3], 0.05); }); },
  paan(m, a) { shelf(m, a.x0, a.x1, 0.8, a.h - 0.15, -a.d + 0.4, PAT.PACKS, a.R, { e: 0.4 }); counter(m, a, a.x0 + 0.05, a.x1 - 0.05, -0.3, 0.9, { l: M.PAINT, c: 0x2F7A57 }); m.mat(M.BRUSHED, 0xE9C169, { e: 0.2 }); m.box(a.x0 + 0.6, 0.9, -0.3, 0.6, 0.06, 0.35); leaves(m, a.x0 + 0.6, 0.94, -0.3, 0.3, 8, a.R, 0x3FA04A); },
  lobby(m, a) { m.mat(M.MARBLE, 0xF1E7D2, { e: 0.28 }); m.q(a.x0, a.x1, 0, a.h, -a.d + 0.02); counter(m, a, a.x0 + 0.3, a.x1 - 0.8, -a.d + 0.7, 1.05); m.mat(M.WOOD, 0x6E472C, { e: 0.16 }); m.q(a.x0 + 0.4, a.x1 - 0.9, 1.4, 2.1, -a.d + 0.05); m.mat(M.PAINT, 0xF2C14E, { e: 0.3 }); for (let k = 0; k < 8; k++) m.q(a.x0 + 0.5 + k * 0.14, a.x0 + 0.56 + k * 0.14, 1.6, 1.8, -a.d + 0.06); m.mat(M.PAINT, 0xF6F2E8, { e: 0.95 }); m.box((a.x0 + a.x1) / 2, a.h - 0.06, -a.d / 2, 1.2, 0.05, 0.12); },
};
const stock = (kind, m, a) => (S[kind] || S.packs)(m, a);

$17 = { shelf: shelf, stack: stack, stock: stock }; __reg["src/street/goods.js"] = $17;
}
// ---- src/street/stalls.js
{
const M = $3.MAT_IDS; const PAT = $14.PAT; const pick = $15.pick; const CLOTH = $15.CLOTH; const ball = $15.ball; const garland = $15.garland; const leaves = $15.leaves; const awning = $15.awning; const shelf = $17.shelf; const stack = $17.stack;
// Things that stand on the pavement. Local frame: x along the kerb, +z towards the buildings (where people walk), y 0 on the pavement.
// k = { R, area, open(fn) drawn in trading hours, shut(fn) drawn otherwise, post(x,z,yaw,role,anim,y), lamp, steam, solid(x,z,w,d,h) }



const TARP = [0x2A78C8, 0x2A78C8, 0x3C8AD6, 0x1F62AE, 0xE0A23A, 0x3E9B7B];
const BAMBOO = 0xD8B878;
function canopy(m, w, d, h, col, R) { // bamboo poles and a sagging plastic sheet
  m.mat(M.WOOD, BAMBOO); for (const x of [-w / 2, w / 2]) { m.beam([x, 0, -d / 2], [x, h - 0.28, -d / 2], 0.05); m.beam([x, 0, d / 2], [x, h, d / 2], 0.05); } m.beam([-w / 2, h, d / 2], [w / 2, h, d / 2], 0.045); m.beam([-w / 2, h - 0.28, -d / 2], [w / 2, h - 0.28, -d / 2], 0.045);
  m.mat(M.PAINT, col, { r: 1 }); const n = 4, a = w / 2 + 0.18, f = d / 2 + 0.3; let p = null; for (let i = 0; i <= n; i++) { const t = i / n, x = -a + 2 * a * t, s = 0.10 * Math.sin(Math.PI * ((t * 2) % 1)); const q = [[x, h + 0.10 - s * 0.6, f], [x, h - 0.05 - s, 0], [x, h - 0.40 - s * 0.5, -f], [x, h - 0.10 - R() * 0.14, f + 0.02]]; if (p) { m.poly([p[0], q[0], q[1], p[1]]); m.poly([p[1], q[1], q[2], p[2]]); m.poly([p[3], q[3], q[0], p[0]]); } p = q; }
}
function bundle(m, w, d, h, R) { m.mat(M.PAINT, pick(TARP, R()), { r: 1 }); m.bbox(0, 0, 0, w, h, d, 0.14); m.mat(M.WOOD, 0xC9B084); for (const x of [-w * 0.25, w * 0.28]) { m.box(x, 0, d / 2 + 0.012, 0.03, h, 0.02); m.box(x, h, 0, 0.03, 0.02, d); } m.mat(M.BRICK, 0xE8C0A8); m.box(-w * 0.3, h, 0.1, 0.24, 0.08, 0.12); }
const table = (m, w, d, h, col, pat) => { m.mat(M.WOOD, col, { pat }); m.box(0, h - 0.07, 0, w, 0.07, d); for (const x of [-1, 1]) for (const z of [-1, 1]) m.box(x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), 0.06, h - 0.07, 0.06, { skip: 'tb' }); };
const bench = (m, x, z, w) => { m.mat(M.WOOD, 0x8F6540); m.box(x, 0.42, z, w, 0.05, 0.28); for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.12), 0, z, 0.06, 0.42, 0.24, { skip: 'tb' }); };
const heap = (m, x, y, z, r, col, n = 9) => { m.mat(M.PAINT, col); const q = r * 0.42; for (let k = 0; k < n; k++) { const l = k < 5 ? 0 : k < 8 ? 1 : 2, a = k * 2.4; ball(m, x + Math.cos(a) * q * (1.5 - l * 0.6), y + q * (0.7 + l * 1.1), z + Math.sin(a) * q * (1.5 - l * 0.6), q); } };
const basket = (m, x, y, z, r, col) => { m.mat(M.HEXWEAVE, 0xD9B27A); m.cyl(x, y, z, r * 0.8, r, r * 0.45, 9, { open: 1 }); m.mat(M.PAINT, col); m.cyl(x, y + r * 0.3, z, r * 0.94, r * 0.3, r * 0.42, 8); };

const STALLS = {
  tea: { hours: 'tea_stall', w: 3.0, d: 0.95, make(m, k) {
    const R = k.R; k.solid(-0.6, 0, 1.6, 0.85, 1); m.push().move(-0.6, 0, 0); m.mat(M.WOOD, pick([0x4F83B8, 0x3E8C6B, 0xB5583A], R())); m.box(0, 0, 0, 1.5, 0.78, 0.72, { skip: 'b', aoLow: 0.6 }); m.mat(M.TIN, 0xC9CED2); m.box(0, 0.78, 0, 1.6, 0.035, 0.8);
    k.open(() => { canopy(m, 1.7, 0.95, 2.25, pick(TARP, R()), R); m.mat(M.TERRACOTTA, 0xB86A48); m.cyl(-0.42, 0.8, 0, 0.21, 0.19, 0.24, 9); m.mat(M.PAINT, 0xFF8A3A, { e: 0.8 }); m.box(-0.42, 0.84, 0.195, 0.13, 0.09, 0.02); m.mat(M.BRUSHED, 0xD9DBDC); m.lathe([[0.14, 0], [0.18, 0.06], [0.16, 0.18], [0.07, 0.24], [0.03, 0.27]], { x: -0.42, y: 1.04, seg: 10 }); m.beam([-0.28, 1.12, 0], [-0.15, 1.25, 0], 0.035); m.torus(-0.42, 1.28, 0, 0.1, 0.012, 8, 3); const J = [0xE8B45A, 0xC98246, 0xF3E3B8, 0xA85A32]; for (let i = 0; i < 4; i++) { m.mat(M.PAINT, J[i], { r: 0.4 }); m.cyl(-0.05 + i * 0.2, 0.815, -0.12, 0.08, 0.08, 0.2, 7); m.mat(M.PAINT, 0xD03B30); m.cyl(-0.05 + i * 0.2, 1.015, -0.12, 0.082, 0.082, 0.035, 7); } m.mat(M.TERRACOTTA, 0xD98A5E); for (let i = 0; i < 5; i++) m.cyl(0.05 + i * 0.11, 0.815, 0.22, 0.03, 0.045, 0.08 + (i % 3) * 0.08, 6); k.steam(-0.17, 1.3, 0); k.lamp(0, 1.95, 0.1, [1, 0.72, 0.4]); m.mat(M.PAINT, 0xFFE2A8, { e: 0.95, night: true }); ball(m, 0, 1.92, 0.1, 0.055); k.post(-0.1, -0.62, 0, 'seller', 'pour'); k.post(0.15, 0.95, Math.PI, 'customer', 'drink'); });
    k.shut(() => { m.mat(M.PAINT, pick(TARP, R()), { r: 1 }); m.bbox(0, 0.8, 0, 1.45, 0.4, 0.68, 0.12); }); m.pop(); bench(m, 0.95, 0.05, 1.3); k.solid(0.95, 0.05, 1.3, 0.3, 0.45); k.open(() => { k.post(0.65, 0.05, 0, 'sitter', 'sit', 0.45); k.post(1.25, 0.05, 0.3, 'sitter', 'sit_talk', 0.45); }); } },
  roll: { hours: 'roll_counter', w: 1.9, d: 0.9, make(m, k) {
    const R = k.R, c = pick([0xD23B2B, 0xF0B428, 0x2468B0], R()); k.solid(0, 0, 1.6, 0.85, 1); m.mat(M.PAINT, c); m.box(0, 0.28, 0, 1.6, 0.6, 0.78, { aoLow: 0.6 }); m.mat(M.PAINT, 0xFFF1CF); m.q(-0.7, 0.7, 0.42, 0.74, 0.395); m.mat(M.PAINT, c); for (let i = 0; i < 5; i++) m.q(-0.6 + i * 0.26, -0.44 + i * 0.26, 0.48, 0.68, 0.4); m.mat(M.RUBBER, 0x666666); for (const x of [-0.5, 0.5]) m.at(x, 0.25, 0.32, (q) => { q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.21, 0.04, 10, 4); }); m.mat(M.STEEL, 0xC4C9CD); m.box(0, 0.88, 0, 1.66, 0.03, 0.84);
    k.open(() => { canopy(m, 1.7, 0.95, 2.2, pick([0xD8432F, 0xF2B233, 0x2A78C8], R()), R); m.mat(M.CARBON, 0x565656); m.cyl(-0.35, 0.91, 0, 0.32, 0.32, 0.05, 12); m.mat(M.PAINT, 0xEBC06A); m.cyl(-0.42, 0.965, 0.05, 0.11, 0.11, 0.014, 8); m.cyl(-0.22, 0.965, -0.08, 0.1, 0.1, 0.014, 8); m.mat(M.PAINT, 0xF6EFDE); for (let i = 0; i < 16; i++) ball(m, 0.25 + (i % 4) * 0.085, 0.95 + (i >> 3) * 0.065, -0.2 + ((i >> 2) & 1) * 0.09, 0.043); heap(m, 0.6, 0.9, 0.2, 0.14, 0xB0487A, 7); m.mat(M.PAINT, 0xC92A20); m.cyl(0.2, 0.91, 0.25, 0.035, 0.03, 0.2, 6); m.mat(M.PAINT, 0x3E9B4B); m.cyl(0.3, 0.91, 0.27, 0.035, 0.03, 0.2, 6); k.steam(-0.35, 1.0, 0); k.lamp(0, 1.95, 0.15, [1, 0.94, 0.82]); m.mat(M.PAINT, 0xF6F4EA, { e: 0.95, night: true }); m.box(0, 1.93, 0.2, 0.9, 0.04, 0.05); k.post(0, -0.68, 0, 'seller', 'reach'); k.post(-0.4, 1.0, Math.PI, 'customer', 'eat'); k.post(0.45, 1.05, Math.PI + 0.3, 'customer', 'stand_hold'); });
    k.shut(() => { m.mat(M.PAINT, pick(TARP, R()), { r: 1 }); m.bbox(0, 0.9, 0, 1.55, 0.35, 0.75, 0.1); }); } },
  phuchka: { hours: 'street_cart', w: 1.3, d: 0.9, make(m, k) {
    k.open(() => { k.solid(0, 0, 0.9, 0.7, 1); m.mat(M.HEXWEAVE, 0xD9B27A); m.lathe([[0.3, 0], [0.17, 0.4], [0.32, 0.82]], { seg: 10 }); m.mat(M.FABRIC, 0xD42A2F); m.cyl(0, 0.82, 0, 0.5, 0.5, 0.06, 12); m.cyl(0, 0.66, 0, 0.52, 0.5, 0.17, 12, { open: 1 }); m.mat(M.PAINT, 0xE9B45C); for (let i = 0; i < 26; i++) { const l = i < 12 ? 0 : i < 21 ? 1 : 2, a = i * 2.39, r = (0.27 - l * 0.08) * Math.sqrt(((i * 7) % 10 + 3) / 12); ball(m, -0.12 + Math.cos(a) * r, 0.93 + l * 0.085, -0.08 + Math.sin(a) * r, 0.052); } m.mat(M.TERRACOTTA, 0xB5603C); m.lathe([[0.1, 0], [0.17, 0.1], [0.11, 0.24], [0.13, 0.27]], { x: 0.3, y: 0.88, z: 0.12, seg: 9 }); m.mat(M.PAINT, 0x5F8F3A); m.cyl(0.3, 1.1, 0.12, 0.1, 0.1, 0.02, 8); m.mat(M.PAINT, 0x8FBF5A); for (let i = 0; i < 4; i++) ball(m, 0.05 + i * 0.07, 0.92, 0.33, 0.035); k.lamp(0, 1.5, 0, [1, 0.8, 0.5]); m.mat(M.PAINT, 0xFFE9B8, { e: 0.95, night: true }); m.cyl(-0.38, 0.88, 0.2, 0.05, 0.05, 0.16, 6); k.post(0, -0.7, 0, 'seller', 'give'); k.post(-0.55, 0.85, 2.6, 'customer', 'eat'); k.post(0.1, 1.0, Math.PI, 'customer', 'eat'); k.post(0.7, 0.8, -2.6, 'customer', 'talk1'); }); } },
  fruit: { hours: 'fruit_cart', w: 2.1, d: 0.95, make(m, k) {
    const R = k.R; k.solid(0, 0, 1.9, 0.85, 0.9); m.mat(M.WOOD, 0x9A6B42); m.push().move(0, 0.62, 0).rotX(0.2); m.box(0, 0, 0, 1.9, 0.07, 0.85); m.pop(); m.mat(M.PAINT, 0x3E8C6B); for (const x of [-0.75, 0.75]) m.box(x, 0, 0, 0.07, 0.6, 0.7, { skip: 't' }); m.mat(M.FABRIC, pick([0xD42A2F, 0x3E9B6B, 0xF2B233], R())); m.q(-0.95, 0.95, 0.22, 0.56, 0.44, [0.7, 1]);
    k.open(() => { const F = [0xE8432E, 0xF59A1B, 0xF6D23A, 0x9CC24A, 0x7A2F5A, 0xF3B45C, 0xC92A3A]; for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) heap(m, -0.76 + i * 0.38, 0.76 - j * 0.16, -0.18 + j * 0.42, 0.19, F[Math.floor(R() * 7)], 8); canopy(m, 1.95, 0.95, 2.25, pick(TARP, R()), R); m.mat(M.PAINT, 0xF2D23A); for (let b = 0; b < 3; b++) for (let i = 0; i < 6; i++) m.beam([-0.6 + b * 0.55 + Math.sin(i * 1.05) * 0.03, 1.95 - (i % 2) * 0.09, 0.42 + Math.cos(i * 1.05) * 0.03], [-0.6 + b * 0.55 + Math.sin(i * 1.05) * 0.075, 1.8 - (i % 2) * 0.09, 0.42 + Math.cos(i * 1.05) * 0.06], 0.028); k.lamp(0, 1.9, 0.2, [1, 0.95, 0.8]); m.mat(M.PAINT, 0xFFF6DC, { e: 0.95, night: true }); ball(m, 0.2, 1.9, 0.2, 0.06); k.post(0.2, -0.7, 0, 'seller', 'idle'); k.post(-0.4, 1.0, Math.PI, 'customer', 'reach'); });
    k.shut(() => { m.push().move(0, 0.62, 0); bundle(m, 1.85, 0.8, 0.35, R); m.pop(); }); } },
  veg: { hours: 'fruit_cart', w: 2.2, d: 1.0, make(m, k) {
    const R = k.R; k.open(() => { k.solid(0, 0.05, 1.9, 0.8, 0.3); m.mat(M.FABRIC, pick([0x3C8AD6, 0xC9B084, 0x5E8F6A], R())); m.box(0, 0, 0, 2.1, 0.025, 0.95, { skip: 'b' }); const V = [0x6B3A7A, 0x7FAF3F, 0xE6432F, 0x4F8F3A, 0xF0E6CF, 0xE8862E, 0xC9D45A]; for (let i = 0; i < 6; i++) { const x = -0.8 + (i % 3) * 0.8, z = i < 3 ? -0.22 : 0.24, c = pick(V, R()); if (R() < 0.5) basket(m, x, 0.02, z, 0.26, c); heap(m, x, R() < 0.5 ? 0.1 : 0.02, z, 0.23, c, 9); } leaves(m, 0.35, 0.05, 0.3, 0.3, 12, R, 0x4FA040); leaves(m, -0.4, 0.05, -0.1, 0.28, 10, R, 0x7DBB4A); m.mat(M.STEEL, 0xBFC4C8); m.beam([0.95, 0.5, 0], [0.55, 0.5, 0], 0.02); k.post(0, -0.68, 0, 'seller', 'squat'); k.post(0.5, 0.95, Math.PI, 'customer', 'lean'); k.lamp(0.2, 0.9, -0.2, [1, 0.78, 0.45]); });
    k.shut(() => { m.mat(M.HEXWEAVE, 0xD9B27A); for (let i = 0; i < 4; i++) m.cyl(-0.4, i * 0.09, -0.1, 0.24, 0.3, 0.13, 9, { open: 1 }); }); } },
  flower: { hours: 'flower_stall', w: 1.8, d: 0.85, make(m, k) {
    const R = k.R; k.solid(0, 0, 1.6, 0.7, 0.7); table(m, 1.6, 0.7, 0.6, 0x8A5A36); m.mat(M.FABRIC, 0xF3EBD9); m.q(-0.8, 0.8, 0.2, 0.6, 0.36, [0.75, 1]);
    k.open(() => { canopy(m, 1.7, 0.85, 2.15, pick(TARP, R()), R); const C = [0xF59A1B, 0xFFC928, 0xF59A1B, 0xFFF6E6, 0xD42A2F]; for (let i = 0; i < 11; i++) { const x = -0.78 + i * 0.156, l = 0.75 + R() * 0.4, c = C[Math.floor(R() * 5)]; m.mat(M.FABRIC, c, { e: 0.14 }); for (let j = 0; j < 2; j++) m.box(x + j * 0.055, 2.08 - l, 0.42, 0.05, l, 0.05); m.mat(M.FABRIC, 0x4F8F45); m.box(x + 0.03, 2.02 - l, 0.42, 0.07, 0.06, 0.07); } heap(m, -0.45, 0.6, 0.05, 0.26, 0xF59A1B, 9); heap(m, 0.1, 0.6, 0.05, 0.24, 0xFFD23C, 9); heap(m, 0.55, 0.6, 0.05, 0.22, 0xD42A2F, 9); basket(m, 0.55, 0, 0.55, 0.22, 0xFFF3E6); k.lamp(0, 1.7, 0.2, [1, 0.85, 0.55]); m.mat(M.PAINT, 0xFFF1CC, { e: 0.95, night: true }); ball(m, 0, 1.75, 0.1, 0.05); k.post(0.1, -0.62, 0, 'seller', 'sit'); k.post(-0.3, 0.98, Math.PI, 'customer', 'take'); });
    k.shut(() => { m.push().move(0, 0.6, 0); bundle(m, 1.5, 0.6, 0.25, R); m.pop(); }); } },
  news: { hours: 'newsstand', w: 1.7, d: 0.9, make(m, k) {
    const R = k.R; k.open(() => { m.mat(M.FABRIC, 0x7FA8C8); m.box(0, 0, 0, 1.7, 0.02, 0.9, { skip: 'b' }); for (let i = 0; i < 12; i++) { const x = -0.65 + (i % 4) * 0.43, z = -0.27 + Math.floor(i / 4) * 0.28, h = 0.03 + R() * 0.09; m.mat(M.PAINT, 0xF1ECE0); m.box(x, 0.02, z, 0.38, h, 0.25, { skip: 'b' }); m.mat(M.PAINT, pick(CLOTH, R())); m.top(x - 0.17, x + 0.17, z - 0.11, z - 0.05, h + 0.024); m.mat(M.PAINT, 0x8E8C86); m.top(x - 0.17, x + 0.02, z - 0.03, z + 0.1, h + 0.024); } k.post(0, -0.65, 0, 'seller', 'squat'); k.post(0.4, 0.95, Math.PI, 'customer', 'look_up'); }); } },
  paan: { hours: 'street_cart', w: 1.4, d: 0.85, make(m, k) {
    const R = k.R, c = pick([0x2F7A57, 0xC9302C, 0x2468B0], R()); k.solid(0, 0, 1.25, 0.75, 2); m.mat(M.WOOD, c); m.box(0, 0.35, 0, 1.25, 0.5, 0.72); for (const x of [-0.6, 0.6]) m.box(x, 0, 0, 0.06, 2.1, 0.66, { skip: 'b' }); m.box(0, 0.85, -0.34, 1.25, 1.25, 0.04); m.mat(M.TIN, 0xB9C3C9, { pat: PAT.TIN }); m.box(0, 2.1, 0.05, 1.45, 0.05, 1.0);
    k.open(() => { shelf(m, -0.57, 0.57, 1.2, 2.0, -0.26, PAT.PACKS, R, { n: 3, e: 0.36 }); m.mat(M.FABRIC, 0xD42A2F, { e: 0.1 }); m.box(0, 0.85, 0.08, 1.15, 0.04, 0.55); leaves(m, -0.3, 0.87, 0.15, 0.22, 9, R, 0x3FA04A); m.mat(M.BRUSHED, 0xE9C169); for (let i = 0; i < 4; i++) m.cyl(0.05 + i * 0.13, 0.89, 0.12, 0.045, 0.05, 0.08, 6); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { m.mat(M.PAINT, pick(CLOTH, (i * 0.31) % 1), { e: 0.12 }); m.q(-0.55 + i * 0.09, -0.47 + i * 0.09, 1.95 - j * 0.11, 2.05 - j * 0.11, 0.36); } k.lamp(0.2, 1.75, 0.2, [0.92, 0.96, 1]); m.mat(M.PAINT, 0xF4F8FF, { e: 0.95, night: true }); m.box(0.1, 2.03, 0.1, 0.7, 0.03, 0.05); k.post(0, -0.12, 0, 'seller', 'sit', 0.85); k.post(-0.2, 0.95, Math.PI, 'customer', 'give'); });
    k.shut(() => { m.mat(M.WOOD, c); m.box(0, 0.85, 0.32, 1.2, 1.25, 0.04); m.mat(M.STEEL, 0xD8C26A); m.box(0, 1.4, 0.36, 0.06, 0.08, 0.04); }); } },
  cobbler: { hours: 'cobbler', w: 1.4, d: 0.8, make(m, k) {
    const R = k.R; k.open(() => { m.mat(M.FABRIC, 0xA98C62); m.box(0, 0, 0, 1.3, 0.02, 0.75, { skip: 'b' }); m.mat(M.WOOD, 0x6E472C); m.box(-0.42, 0, -0.05, 0.34, 0.26, 0.26, { skip: 'b' }); for (let i = 0; i < 6; i++) { m.mat(M.PAINT, pick([0x2B2320, 0x6B3A22, 0x8A5A36, 0x1F2A3A], R()), { r: 0.5 }); m.box(-0.05 + (i % 3) * 0.23, 0.02, 0.05 + (i > 2 ? 0.26 : 0), 0.09, 0.07, 0.23, { skip: 'b' }); m.box(-0.05 + (i % 3) * 0.23, 0.09, -0.02 + (i > 2 ? 0.26 : 0), 0.085, 0.05, 0.1, { skip: 'b' }); } m.mat(M.FABRIC, 0x30333C); m.lathe([[0.85, 0], [0.6, 0.16], [0.02, 0.3]], { y: 1.75, z: -0.15, seg: 8 }); m.mat(M.STEEL, 0x9FA4A8); m.beam([0.0, 0, -0.35], [0, 2.05, -0.15], 0.02); k.post(-0.05, -0.5, 0, 'seller', 'squat'); }); } },
  books: { hours: 'bookstall', w: 2.5, d: 0.74, make(m, k) { // College Street: head-high boxes with flap tops, spines out on both faces
    const R = k.R, c = pick([0x6F8FA3, 0x7FA0B0, 0x5E7F8C, 0x6E8C74, 0x8A6A4C], R()), W = 2.4, H = 2.1 + R() * 0.2; k.solid(0, -0.1, W, 0.62, H); m.mat(M.WOOD, c); for (const x of [-W / 2, W / 2]) m.box(x, 0, -0.1, 0.05, H, 0.6, { skip: 'b' }); m.box(0, 0, -0.1, W, 0.3, 0.6, { skip: 'b', aoLow: 0.6 }); m.box(0, H, -0.1, W + 0.1, 0.05, 0.7); m.mat(M.WOOD, 0x4A3828); m.box(0, 0.3, -0.12, W - 0.06, H - 0.3, 0.06);
    // the road side: spines and hanging comics by day, planks at night
    const face = (fn) => { m.push().move(0, 0, -0.42).rotY(Math.PI); fn(); m.pop(); };
    k.open(() => face(() => { m.mat(M.WOOD, c); m.q(-W / 2, W / 2, 0.3, 0.62, 0); shelf(m, -W / 2 + 0.03, W / 2 - 0.03, 0.62, H - 0.02, 0.02, PAT.BOOKS, R, { n: 4, e: 0.12, wood: c }); for (let i = 0; i < 6; i++) { const x = -W / 2 + 0.3 + i * 0.36; if (R() < 0.7) { m.mat(M.PAINT, pick([0xF6D23A, 0xD8432F, 0xF3EBD9, 0x3C8AD6, 0x3E9B6B], R())); m.q(x - 0.12, x + 0.12, H - 0.42, H - 0.08, 0.16); m.mat(M.PAINT, pick([0x20386E, 0xF6EFE0, 0x8A1F33], R())); m.q(x - 0.09, x + 0.09, H - 0.2, H - 0.12, 0.163); } } m.mat(M.PAINT, pick([0x2A78C8, 0x3C8AD6], R()), { r: 1 }); m.poly([[-W / 2 - 0.05, H - 0.16, 0.62], [W / 2 + 0.05, H - 0.2, 0.62], [W / 2 + 0.05, H + 0.1, 0], [-W / 2 - 0.05, H + 0.1, 0]]); }));
    k.shut(() => face(() => { m.mat(M.WOOD, c); m.q(-W / 2, W / 2, 0.3, H, 0); m.mat(M.WOOD, 0xE9E2CE); for (let i = 1; i < 4; i++) m.q(-W / 2 + i * W / 4 - 0.012, -W / 2 + i * W / 4 + 0.012, 0.3, H, 0.006); }));
    m.mat(M.FABRIC, pick([0x2A78C8, 0x3C8AD6, 0xE0A23A], R()), { r: 0.45 }); m.at(0, H + 0.12, 0.2, (q) => { q.rotZ(Math.PI / 2); q.cyl(0, -W / 2, 0, 0.075, 0.075, W, 7); });
    k.open(() => { shelf(m, -W / 2 + 0.03, W / 2 - 0.03, 0.82, H - 0.02, 0.1, PAT.BOOKS, R, { n: 4, e: 0.16, wood: c }); m.mat(M.WOOD, 0x9A6B42); m.box(0, 0.3, 0.22, W, 0.45, 0.5, { skip: 'b', aoLow: 0.6 }); for (let x = -W / 2 + 0.16; x < W / 2 - 0.1; x += 0.265) { stack(m, x, 0.75, 0.32, 2 + Math.floor(R() * 7), R); if (R() < 0.7) stack(m, x, 0.75, 0.12, 5 + Math.floor(R() * 8), R); } m.mat(M.WOOD, c); m.push().move(0, H - 0.02, 0.2).rotX(-0.18); m.box(0, 0, 0.42, W, 0.03, 0.85); m.pop(); for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) m.beam([x, 1.6, 0.2], [x, H + 0.1, 0.95], 0.03); k.lamp(0.3, 1.85, 0.5, [1, 0.78, 0.45]); m.mat(M.PAINT, 0xFFE9B8, { e: 0.95, night: true }); ball(m, 0.3, 1.9, 0.45, 0.05); k.post(-0.95, 0.72, 0.3, 'seller', 'idle'); k.post(0.35, 1.12, Math.PI, 'customer', 'look_up'); if (R() < 0.5) k.post(0.95, 1.05, Math.PI, 'customer', 'reach'); });
    k.shut(() => { m.mat(M.WOOD, c); m.q(-W / 2, W / 2, 0.3, H, 0.205); m.mat(M.WOOD, 0x4A3828); for (let i = 1; i < 5; i++) m.q(-W / 2 + i * W / 5 - 0.01, -W / 2 + i * W / 5 + 0.01, 0.3, H, 0.21); m.mat(M.STEEL, 0xD8C26A); m.box(0.24, 1.1, 0.22, 0.07, 0.1, 0.04); }); } },
  hawker: { hours: 'hawker', w: 2.3, d: 0.95, make(m, k) {
    const R = k.R; k.solid(0, 0, 2.0, 0.8, 0.8); table(m, 2.05, 0.8, 0.72, 0x8A5A36); m.mat(M.FABRIC, pick(CLOTH, R()), { pat: R() < 0.5 ? PAT.CHECK : 0 }); m.q(-1.02, 1.02, 0.12, 0.72, 0.41, [0.75, 1]);
    k.open(() => { canopy(m, 2.1, 0.95, 2.35, pick(TARP, R()), R); m.mat(M.STEEL, 0xB9C0C4); m.beam([-1.05, 2.05, -0.3], [1.05, 2.05, -0.3], 0.03); for (let i = 0; i < 8; i++) { const x = -0.92 + i * 0.262, l = 0.8 + R() * 0.35; m.mat(M.FABRIC, pick(CLOTH, R()), { pat: R() < 0.3 ? PAT.CHECK : 0 }); m.poly([[x - 0.09, 2.05 - l, -0.27], [x + 0.13, 2.05 - l, -0.25], [x + 0.15, 1.95, -0.28], [x + 0.05, 2.04, -0.3], [x - 0.02, 2.04, -0.3], [x - 0.12, 1.95, -0.28]]); } for (let i = 0; i < 14; i++) { m.mat(M.FABRIC, pick(CLOTH, R())); m.box(-0.88 + (i % 7) * 0.29, 0.72, -0.12 + (i > 6 ? 0.32 : 0), 0.24, 0.05 + R() * 0.12, 0.26, { skip: 'b' }); } k.lamp(0, 2.0, 0.2, [0.95, 0.97, 1]); m.mat(M.PAINT, 0xF4F8FF, { e: 0.95, night: true }); m.box(0, 2.12, 0.2, 0.9, 0.035, 0.05); k.post(0.2, -0.66, 0, 'seller', 'talk2'); k.post(-0.5, 0.98, Math.PI, 'customer', 'reach'); if (R() < 0.5) k.post(0.5, 1.0, Math.PI, 'customer', 'think'); });
    k.shut(() => { m.push().move(0, 0.72, 0); bundle(m, 2.0, 0.75, 0.5, R); m.pop(); }); } },
  cycle: { w: 1.9, d: 0.6, make(m, k) { const n = 1 + Math.floor(k.R() * 2.4); for (let i = 0; i < n; i++) m.at(-0.1 + i * 0.32, 0, (i % 2) * 0.12, (q) => { q.rotY(0.25 + k.R() * 0.2).rotX(0.1); bike(q, pick([0x23303A, 0x7A1F26, 0x1F4A3A, 0x2A4A7A], k.R())); }); k.solid(0, 0, 1.6, 0.5, 0.9); } },
  scooter: { w: 1.9, d: 0.7, make(m, k) { scooter(m, pick([0x2F6FB5, 0xD8432F, 0xE9E4DA, 0x33383F, 0x6FB0A0, 0xF0C23C], k.R())); k.solid(0, 0, 1.6, 0.5, 0.9); } },
  rickshaw: { w: 2.7, d: 1.1, make(m, k) { rickshaw(m, k.R); k.solid(-0.35, 0, 1.0, 0.95, 1.2); k.open(() => k.post(0.9, 0.55, 0.4, 'sitter', 'squat')); }, hours: 'street_cart' },
  crates: { w: 1.4, d: 0.7, make(m, k) { const R = k.R; for (let i = 0; i < 5; i++) { m.mat(i % 2 ? M.WOOD : M.PAINT, pick([0xC79A62, 0x3E7FC0, 0xD8432F, 0xE8B23C], R())); m.box(-0.42 + (i % 3) * 0.42, i > 2 ? 0.3 : 0, 0, 0.4, 0.28, 0.36 + R() * 0.1, { skip: 'b' }); m.mat(M.WOOD, 0x4A3828); m.q(-0.58 + (i % 3) * 0.42, -0.26 + (i % 3) * 0.42, (i > 2 ? 0.3 : 0) + 0.12, (i > 2 ? 0.3 : 0) + 0.16, 0.242); } k.solid(0, 0, 1.3, 0.45, 0.5); } },
  tap: { w: 1.0, d: 0.7, make(m, k) { m.mat(M.CONCRETE, 0xB9B4A8); m.box(0, 0, 0, 0.9, 0.1, 0.65, { skip: 'b' }); m.mat(M.PAINT, 0x2F6F8A); m.cyl(-0.2, 0.1, -0.1, 0.09, 0.07, 0.85, 8); m.sphere(-0.2, 0.97, -0.1, 0.1, 8, 5); m.beam([-0.2, 0.8, -0.1], [-0.2, 0.74, 0.16], 0.05); m.mat(M.PAINT, pick([0xE8B23C, 0x3E7FC0, 0xD8432F], k.R())); m.cyl(-0.18, 0.1, 0.2, 0.11, 0.15, 0.26, 9, { open: 1 }); m.mat(M.BRUSHED, 0xD8DADC); m.lathe([[0.1, 0], [0.16, 0.1], [0.08, 0.24], [0.1, 0.28]], { x: 0.25, y: 0.1, z: 0.1, seg: 9 }); k.solid(-0.2, -0.1, 0.25, 0.25, 0.9); } },
  letter: { w: 0.6, d: 0.6, make(m, k) { m.mat(M.PAINT, 0xC4242A); m.cyl(0, 0, 0, 0.24, 0.24, 0.1, 6); m.cyl(0, 0.1, 0, 0.19, 0.19, 1.1, 6); m.cyl(0, 1.2, 0, 0.26, 0.22, 0.1, 6); m.lathe([[0.2, 0], [0.12, 0.1], [0.05, 0.14], [0.07, 0.2], [0.01, 0.27]], { y: 1.3, seg: 6 }); m.mat(M.PAINT, 0x22181A); m.box(0, 1.0, 0.165, 0.17, 0.03, 0.02); m.mat(M.PAINT, 0xF6E7B0); m.q(-0.07, 0.07, 0.6, 0.78, 0.17); k.solid(0, 0, 0.42, 0.42, 1.4); } },
  shrine: { w: 1.1, d: 0.8, make(m, k) { const c = pick([0xF2E3C0, 0xF0B4A0, 0xA9CFDC], k.R()); m.mat(M.PAINT, 0xC94A3A, { pat: PAT.TILE }); m.box(0, 0, 0, 0.95, 0.65, 0.68, { skip: 'b' }); m.mat(M.PLASTER, c); for (const x of [-0.38, 0.38]) m.box(x, 0.65, 0, 0.12, 0.7, 0.55); m.box(0, 0.65, -0.25, 0.7, 0.7, 0.08); m.box(0, 1.35, 0, 0.98, 0.1, 0.7); m.lathe([[0.36, 0], [0.33, 0.2], [0.2, 0.42], [0.07, 0.56], [0.09, 0.62], [0.01, 0.75]], { y: 1.45, seg: 8 }); m.mat(M.PAINT, 0xB5302E, { e: 0.3 }); m.q(-0.3, 0.3, 0.66, 1.33, -0.2); m.mat(M.PAINT, 0x2A3A6A, { e: 0.2 }); m.cyl(0, 0.68, -0.08, 0.12, 0.05, 0.3, 7); m.mat(M.PAINT, 0xF2C75C, { e: 0.3 }); m.sphere(0, 1.05, -0.08, 0.075, 6, 4); garland(m, -0.35, 0.35, 1.33, 0.29, 0.2, 0xF59A1B, 7); garland(m, -0.12, 0.12, 1.0, 0.03, 0.12, 0xD42A2F, 4); m.mat(M.PAINT, 0xFFC45A, { e: 1 }); m.cyl(0.2, 0.66, 0.15, 0.03, 0.005, 0.07, 5); k.lamp(0, 1.1, 0.35, [1, 0.6, 0.28]); k.solid(0, 0, 0.95, 0.68, 1.5); } },
};
function bike(m, c) { m.mat(M.RUBBER, 0x555555); for (const x of [-0.52, 0.52]) m.at(x, 0.34, 0, (q) => { q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.32, 0.02, 12, 3); }); m.mat(M.PAINT, c, { r: 0.6 }); const B = (a, b, w = 0.032) => m.beam([...a, 0], [...b, 0], w); B([-0.52, 0.34], [-0.05, 0.3]); B([-0.05, 0.3], [-0.2, 0.82]); B([-0.2, 0.78], [0.38, 0.82]); B([-0.05, 0.3], [0.38, 0.8]); B([0.52, 0.34], [0.36, 0.95]); B([-0.52, 0.34], [-0.2, 0.78], 0.02); m.mat(M.STEEL, 0xC4C8CA); m.beam([0.33, 0.98, -0.26], [0.33, 0.98, 0.26], 0.025); m.box(-0.5, 0.7, 0, 0.42, 0.02, 0.14); m.mat(M.RUBBER, 0x6A4A3A); m.box(-0.22, 0.86, 0, 0.26, 0.06, 0.16); }
function scooter(m, c) { m.mat(M.RUBBER, 0x555555); for (const x of [-0.6, 0.62]) m.at(x, 0.23, 0, (q) => { q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.17, 0.06, 10, 5); }); m.mat(M.PAINT, c, { r: 0.4 }); m.bbox(-0.42, 0.33, 0, 0.85, 0.36, 0.34, 0.12); m.bbox(0.12, 0.22, 0, 0.5, 0.08, 0.34, 0.03); m.push().move(0.48, 0.25, 0).rotZ(0.22); m.bbox(0, 0, 0, 0.12, 0.78, 0.38, 0.05); m.pop(); m.bbox(0.64, 0.38, 0, 0.32, 0.08, 0.16, 0.03); m.mat(M.RUBBER, 0x6A5A50); m.bbox(-0.38, 0.69, 0, 0.72, 0.1, 0.28, 0.04); m.mat(M.STEEL, 0xC4C8CA); m.beam([0.32, 1.03, -0.32], [0.32, 1.03, 0.32], 0.03); m.mat(M.GLASS, 0xF2F6F4, { e: 0.2 }); m.sphere(0.45, 0.93, 0, 0.075, 7, 5); }
function rickshaw(m, R) { const wd = 0x5A3A26; m.mat(M.WOOD, 0x7A4A2C); for (const z of [-0.47, 0.47]) m.at(-0.45, 0.52, z, (q) => { q.rotX(Math.PI / 2); q.torus(0, 0, 0, 0.49, 0.03, 16, 4); for (let k = 0; k < 6; k++) q.beam([0, 0, 0], [Math.cos(k * 1.047) * 0.48, 0, Math.sin(k * 1.047) * 0.48], 0.025); }); m.mat(M.WOOD, wd); m.beam([-0.45, 0.52, -0.47], [-0.45, 0.52, 0.47], 0.05); for (const z of [-0.33, 0.33]) { m.beam([-0.75, 0.72, z], [0.35, 0.62, z], 0.055); m.beam([0.35, 0.62, z], [1.45, 0.1, z], 0.05); } m.beam([1.4, 0.13, -0.33], [1.4, 0.13, 0.33], 0.045); m.mat(M.FABRIC, pick([0xB5302E, 0x2F6B4F, 0x8A2A3A], R())); m.bbox(-0.5, 0.86, 0, 0.48, 0.12, 0.66, 0.04); m.bbox(-0.78, 0.95, 0, 0.1, 0.5, 0.66, 0.04); m.mat(M.WOOD, wd); m.box(-0.45, 0.7, 0, 0.6, 0.16, 0.7); m.box(0.12, 0.52, 0, 0.35, 0.04, 0.62); for (const z of [-0.36, 0.36]) m.box(-0.5, 0.98, z, 0.5, 0.2, 0.04); m.mat(M.FABRIC, pick([0x2B2E38, 0x3A2A26, 0x24483A], R())); const f = [[-0.86, 1.4], [-0.98, 1.72], [-0.75, 1.98], [-0.35, 1.95]]; for (let k = 0; k < 3; k++) m.poly([[f[k][0], f[k][1], 0.37], [f[k][0], f[k][1], -0.37], [f[k + 1][0], f[k + 1][1], -0.37], [f[k + 1][0], f[k + 1][1], 0.37]]); m.mat(M.STEEL, 0xE3C160); m.sphere(1.3, 0.24, 0.38, 0.045, 6, 4); }

$18 = { STALLS: STALLS }; __reg["src/street/stalls.js"] = $18;
}
// ---- src/street/palette.js
{

// Lime-wash colours and joinery paints, shared with src/street so near and far walls agree. sRGB hex; colours in shaders are hex squared.
const PAL = [0xE3B565, 0xD9A24E, 0xF0E2BE, 0xDBAA9C, 0x9C6052, 0xA9CFDC, 0xC3D6A6, 0xF3EBD9, 0xD3CBB9, 0x94564A, 0xEED29A, 0xEDBE9C, 0xBFD6E2, 0xF5EBCB, 0xD8CBA0, 0xF6F1E6, 0xBF8E76, 0x8FB8D0, 0xF2DC9C, 0xCDBDA8,
  0xF4E3B4, 0xC9DEC8, 0xEBC3B4, 0xA8CDB5, 0xEFEAE0, 0xCFC4CC, 0xE0BE6C, 0xBDBAB2, 0xF0D5C4, 0xA57C68];
const TRM = [0x2F7A57, 0x8A3A2C, 0x6B4A32, 0xEDE4D2, 0x3B6FA0, 0x3C8C7E, 0xA98C62, 0x55606A];

$19 = { PAL: PAL, TRM: TRM }; __reg["src/street/palette.js"] = $19;
}
// ---- src/street/block.js
{
const Mesh = $0.Mesh; const ihash = $13.ihash; const rnd = $13.rnd; const FLOOR_H = $13.FLOOR_H; const BAY_W = $13.BAY_W; const TS = $13.TS; const NT = $13.NT; const HALF = $13.HALF; const heightOf = $13.heightOf; const lineGeo = $13.lineGeo; const sdfAt = $13.sdfAt; const inPoly = $13.inPoly; const buildBVH = $1.buildBVH; const SMesh = $15.SMesh; const M = $3.MAT_IDS; const PAT = $14.PAT; const pick = $15.pick; const CLOTH = $15.CLOTH; const pot = $15.pot; const leaves = $15.leaves; const awning = $15.awning; const TRADES = $16.TRADES; const areaOf = $16.areaOf; const pickW = $16.pickW; const groupOf = $16.groupOf; const POSTERS = $16.POSTERS; const stock = $17.stock; const STALLS = $18.STALLS; const PAL = $19.PAL; const TRM = $19.TRM;
// One 64 m block of street walls, shops and pavement life, built in the city worker: g.city.job('../street/block.js', 'buildBlock', { tile, block }).
// The bay and floor grid, roles, colours and seeds repeat world/build.js and world/surfaces_build.js exactly, so the far wall and this one agree.









const f24 = (a, b) => (ihash(a, b) >>> 8) / 16777216; // the shader's ihf
const lin = (h) => [16, 8, 0].map((k) => ((h >> k & 255) / 255) ** 2), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const hexOf = (c) => c.reduce((s, v) => (s << 8) | Math.max(0, Math.min(255, Math.round(Math.sqrt(Math.max(0, v)) * 255))), 0);
const shade = (h, f) => hexOf(lin(h).map((v) => v * f)), blend = (a, b, t) => hexOf(mix(lin(a), lin(b), t));

function wallColour(st, sa, sb, ib, jf) { const sd = sa * 256 + sb, r2 = sb / 255, r3 = f24(sd, 91), P = (i) => lin(PAL[i]); let w = P(sa % 30);
  if (st === 1) w = mix([.70, .60, .42], r2 >= .72 ? [.47, .27, .21] : [.74, .70, .60], r3); else if (st === 4) w = mix([.76, .72, .65], P(10 + sa % 20), .42); else if (st === 6) w = mix([.62, .60, .55], P(10 + sb % 20), .35); else if (st === 0) w = mix(w, P(sb % 10), .5).map((v) => v * .92); else if (st === 9) w = [.62, .50, .44];
  if (st === 3 && jf > 0 && ((sb >> 3) & 3) === 0 && f24(sd, ib + 400) >= .8) w = mix(w, P((sa + 7) % 30), .8); return hexOf(w); }
// what fills a bay, as in BLD_FS. fc 0 back, 1 lane, 2 busy road
function roleOf(st, fc, jf, ib, sa, sb) { const sd = sa * 256 + sb, hc = ihash(sd, ib * 7 + 3), hw = ihash(sd + ib * 131, jf * 17 + 5), r = (hc & 255) / 255; let o = 3;
  if (jf === 0) { if (fc === 2) o = r < .82 ? 1 : 2; else if (fc === 1) o = r < .14 ? 0 : r < .22 ? 1 : r < .42 ? 2 : st === 5 ? 3 : [9, 3, 4, 4][(hc >>> 8) & 3]; else o = r < .13 ? 2 : r < .70 ? 4 : 8; if (st === 7) o = fc > 0 ? (r < .5 ? 0 : 2) : 8; if (st === 8) o = r < .4 ? 2 : r < .8 ? 3 : 5; }
  else if (st === 4) { const k = (ib + sa) % 5; o = k === 0 ? 6 : k === 1 ? 3 : k === 2 ? 4 : k === 3 ? 9 : 7; if (fc === 0 && r < .18) o = 8; }
  else if (st === 5) { o = 3; } else if (st === 6) { const r1 = sa / 255; o = r1 < .25 ? 3 : r1 < .5 ? 4 : r1 < .75 ? 5 : 6; if (r < .06) o = 9; if (fc === 0 && r > .8) o = 8; }
  else if (st === 7) o = r < .6 ? 3 : 8; else if (st === 8) o = r < .6 ? 3 : r < .8 ? 4 : 8;
  else { const bp = fc > 0 ? .30 : .12; if (r < bp) o = (sa & 1) === 0 ? 6 : 7; else if (r < bp + (fc > 0 ? .10 : .34)) o = 8; else { o = 3 + (hw >>> 5) % 3; if (((hw >>> 9) & 15) < 3) o = 9; } }
  return [o, jf > 0 && (hc & 64) !== 0 ? 1 : -1, hc]; }

const WIN = { 0: [.52, .42, 2.52], 1: [.58, .42, 2.40], 9: [.58, .42, 2.40], 2: [.66, .92, 2.30], 3: [.80, .92, 2.30], 4: [.92, .55, 2.30] };
class Block {
  constructor(C, tile, block) {
    this.C = C; this.ti = tile; this.bl = block; const X0 = (tile % NT) * TS - HALF, Z0 = Math.floor(tile / NT) * TS - HALF; this.cx = (block & 7) * 64 + 32; this.cz = (block >> 3) * 64 + 32; this.X = X0 + this.cx; this.Z = Z0 + this.cz; this.X0 = X0; this.Z0 = Z0;
    this.m = new SMesh(); this.col = new Mesh(); this.area = areaOf(this.X, this.Z); this.boards = []; this.lamps = []; this.posts = []; this.steam = []; this.doors = []; this.b0 = C.bStart[tile]; this.b1 = C.bStart[tile + 1];
  }
  W(p) { return [p[0] + this.X, p[1], p[2] + this.Z]; }
  solid(x, y, z, sx, sy, sz) { this.col.m = this.m.m.slice(); this.col.box(x, y, z, sx, sy, sz, { skip: 'b' }); }
  board(x, y, z, w, h, key, o = {}) { this.boards.push({ key, p: this.W(this.m.world(x, y, z)), yaw: this.m.yaw(o.a || 0), w, h, g: this.m.grp, ...o }); }
  lamp(x, y, z, c, r = 6) { this.lamps.push({ p: this.W(this.m.world(x, y, z)), c, r, g: this.m.grp }); }
  post(x, y, z, a, role, anim, look, trade) { const id = `st${this.ti}.${this.bl}.${this.posts.length}`; this.posts.push({ id, p: this.W(this.m.world(x, y, z)), yaw: this.m.yaw(a), role, anim, look, trade, g: this.m.grp }); }
  // free depth behind a wall point, so a shop never pokes out at the back of a thin house
  depth(bi, px, pz, nx, nz) { const C = this.C, s = C.vs[bi], n = C.nv[bi]; let best = 9; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = C.vx[s + i], az = C.vz[s + i], ex = C.vx[s + j] - ax, ez = C.vz[s + j] - az, det = -nx * -ez - -nz * -ex; if (Math.abs(det) < 1e-6) continue; const wx = ax - px, wz = az - pz, t = (wx * -ez - wz * -ex) / det, u = (-nx * wz - -nz * wx) / det; if (t > 0.05 && u >= 0 && u <= 1) best = Math.min(best, t); } return best; }
  // distance from a tile-local point to the nearest road edge
  road(x, z, skip = -1, pad = 0) { const C = this.C, sg = C.segs[this.ti]; let d = 1e9; x += this.X0; z += this.Z0; for (let q = 0; q < sg.length; q += 3) { if (sg[q] === skip) continue; const l = C.L[sg[q]]; if (l.c > 5 || l.br) continue; for (let k = sg[q + 1]; k < sg[q + 2]; k++) { const a = l.s + k, ax = C.PX[a], az = C.PZ[a], ex = C.PX[a + 1] - ax, ez = C.PZ[a + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); d = Math.min(d, Math.hypot(ax + ex * t - x, az + ez * t - z) - l.w / 2 - pad); } } return d; }

  // is this tile-local point inside a building? (walls that look on to another house at arm's length stay plain)
  built(x, z) { const C = this.C; if (!this.bb) { this.bb = new Float32Array((this.b1 - this.b0) * 4); for (let bi = this.b0; bi < this.b1; bi++) { const o = (bi - this.b0) * 4, s = C.vs[bi]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < C.nv[bi]; i++) { const X = C.vx[s + i], Z = C.vz[s + i]; a = Math.min(a, X); b = Math.max(b, X); c = Math.min(c, Z); d = Math.max(d, Z); } this.bb.set([a, b, c, d], o); } } const B = this.bb; for (let k = 0, bi = this.b0; bi < this.b1; bi++, k += 4) if (x > B[k] && x < B[k + 1] && z > B[k + 2] && z < B[k + 3] && inPoly(C.vx, C.vz, C.vs[bi], C.nv[bi], x, z)) return true; return false; }
  walls() { const C = this.C; for (let bi = this.b0; bi < this.b1; bi++) { const s = C.vs[bi], n = C.nv[bi]; let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += C.vx[s + i]; cz += C.vz[s + i]; } cx /= n; cz /= n; const ch = Math.max(0, Math.min(7, Math.floor(cx / 64))) + 8 * Math.max(0, Math.min(7, Math.floor(cz / 64))); if (ch === this.bl) this.house(bi, s, n); } }
  house(bi, s, n) { const C = this.C, st = C.st[bi] & 15, H = heightOf(C.hq[bi]), sa = ihash(bi, 1) & 255, sb = ihash(bi, 2) & 255, nf = Math.max(1, Math.min(200, Math.round((H - 0.4) / FLOOR_H[st])));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = C.vx[s + i], z0 = C.vz[s + i], x1 = C.vx[s + j], z1 = C.vz[s + j], L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue; const q = s + i, fc = (C.bits[q >> 2] >> ((q & 3) * 2)) & 3; const nb = Math.max(1, Math.min(255, Math.round(L / BAY_W[st]))), dx = (x1 - x0) / L, dz = (z1 - z0) / L, nx = dz, nz = -dx, m = this.m;
      m.push().move(x1 - this.cx, 0, z1 - this.cz).basis([-dx, 0, -dz, 0, 1, 0, nx, 0, nz]); // x to the right as seen from the street, z out of the wall
      const w = { bi, st, H, sa, sb, nf, fc, L, nb, nx, nz, px: x1, pz: z1, dx, dz, bw: L / nb, fh: H / nf, trim: st === 5 ? 0x9CC4CC : TRM[sb % 8], base: wallColour(st, sa, sb, 0, 0), old: st === 0 || st === 1 || st === 9 }; m.s = [sa, sb, Math.min(255, nf), st];
      if (L < 1.3) { this.wall(w, w.base); m.q(0, L, 0, H, 0); } else { w.room = fc > 0 ? this.road((x0 + x1) / 2, (z0 + z1) / 2) : 0; w.lite = fc === 0; w.open = fc > 0 || !this.built((x0 + x1) / 2 + nx * 2.6, (z0 + z1) / 2 + nz * 2.6); for (let jf = 0; jf < nf; jf++) for (let ib = 0; ib < nb; ib++) this.cell(w, ib, jf); if (w.open) this.dress(w); } m.pop(); } }
  wall(w, hex, o) { if (w.st === 9) this.m.mat(M.BRICK, blend(hex, 0xFFFFFF, 0.55), o); else if (w.st === 7) this.m.mat(M.TIN, hex, { pat: PAT.TIN, ...o }); else this.m.mat(w.old || w.st === 8 ? M.PLASTER : M.PAINT, blend(hex, 0xFFFFFF, w.old ? 0.08 : 0), { r: w.old ? 1.1 : 1.7, grain: 1, ...o }); }
  // wall face with a rectangular opening and its reveals
  hole(w, c, a, b, y0, y1, dep) { const m = this.m, x0 = c.x, x1 = c.x + w.bw, Y0 = c.y, Y1 = c.y + w.fh, o = 0.004; this.wall(w, c.hex); m.q(x0, a, Y0, Y1, 0); m.q(b, x1, Y0, Y1, 0); m.q(a - o, b + o, Y0, y0, 0); m.q(a - o, b + o, y1, Y1, 0); m.s = [0, 0, 0, 0]; m.mat(M.PLASTER, shade(w.st === 9 ? 0xE8DCC4 : c.hex, 0.9)); m.poly([[a, y0, 0], [a, y0, -dep], [a, y1, -dep], [a, y1, 0]], [1, 0.6, 0.55, 0.9]); m.poly([[b, y0, -dep], [b, y0, 0], [b, y1, 0], [b, y1, -dep]], [0.6, 1, 0.9, 0.55]); m.poly([[a, y1, 0], [a, y1, -dep], [b, y1, -dep], [b, y1, 0]], 0.5); m.poly([[a, y0, -dep], [a, y0, 0], [b, y0, 0], [b, y0, -dep]], 0.85); }
  louvre(x0, x1, y0, y1, z, hex) { const m = this.m, f = 0.05; m.mat(M.PAINT, hex, { r: 1.1 }); m.box((x0 + x1) / 2, y0, z, x1 - x0, y1 - y0, 0.035, { skip: 'n' }); const ym = (y0 + y1) / 2; m.mat(M.PAINT, shade(hex, 0.82), { pat: PAT.LOUVRE }); m.q(x0 + f, x1 - f, y0 + f, ym - f * 0.6, z + 0.021); m.q(x0 + f, x1 - f, ym + f * 0.6, y1 - f, z + 0.021); }
  // a window opening: what you see behind it, joinery, bars, shutters
  window(w, c, role, D) {
    const m = this.m, st = w.st, [hw, q0, q1] = st === 8 ? [.38, 1.21, 1.89] : WIN[st] || WIN[2], sx = w.bw / 3.2, sy = w.fh / 3.2, X = st === 8 ? c.cx + c.mir * .1 * sx : c.cx, a = X - hw * sx, b = X + hw * sx, y0 = c.y + (c.j === 0 && w.old ? .7 : q0) * sy, y1 = c.y + q1 * sy, W = b - a, R = c.R, dep = w.old ? 0.22 : 0.15; const winR = 1 + Math.floor(R(1) * 254);
    this.hole(w, c, a, b, y0, y1, dep); const shut = w.old && role === 3, zb = -dep + 0.005;
    if (!shut) { const room = pick([0xE9C9A0, 0xBFD8D2, 0xE7B8A4, 0xF0DFB4, 0xA9C4D8], R(2)); m.mat(M.PAINT, shade(role === 5 ? room : 0x7D93A6, role === 5 ? 0.5 : 0.35), { win: winR, e: 0.52, r: role === 5 ? 1 : 0.35 }); m.q(a, b, y0, y1, zb, [0.95, 0.5]); if (D && R(3) < 0.6) { const cc = pick(CLOTH, R(4)); m.mat(M.FABRIC, blend(cc, 0xFFFFFF, 0.25), { win: winR, e: 0.6 }); const s = 0.22 + R(5) * 0.22; m.q(a, a + W * s, y0, y1 - 0.02, zb + 0.015, [0.8, 0.55]); if (R(6) < 0.6) m.q(b - W * s, b, y0, y1 - 0.02, zb + 0.015, [0.8, 0.55]); } }
    if (!D) { if (shut) { m.mat(M.PAINT, w.trim, { pat: PAT.LOUVRE }); m.q(a, b, y0, y1, zb + 0.08, [0.95, 0.7]); } return; }
    const jo = w.old ? w.trim : st === 2 ? blend(w.trim, 0xEFE6D2, 0.35) : 0xC9C6BE; // joinery
    if (shut) { const g = 0.012; if (R(7) < 0.35) { m.mat(M.PAINT, 0x3A3440, { win: winR, e: 0.5 }); m.q(a, b, y0, y1, zb, [0.8, 0.5]); m.push().move(a + 0.01, 0, -0.03).rotY(-0.5 - R(8) * 0.9); this.louvre(0, W / 2 - g, y0 + g, y1 - g, 0, w.trim); m.pop(); } else this.louvre(a + g, X - g / 2, y0 + g, y1 - g, zb + 0.09, w.trim); this.louvre(X + g / 2, b - g, y0 + g, y1 - g, zb + 0.09, w.trim); }
    else { const nx = role === 4 ? 3 : 2, z = zb + 0.05, t = 0.04; m.mat(M.PAINT, jo); for (let k = 0; k <= nx; k++) { const x = a + t / 2 + (W - t) * k / nx; m.q(x - t / 2, x + t / 2, y0, y1, z); } const rows = st === 3 || st === 4 ? [0, 1] : [0, .62, 1]; for (const r of rows) { const y = y0 + t / 2 + (y1 - y0 - t) * r; m.q(a, b, y - t / 2, y + t / 2, z + 0.002); }
      if ((role === 4 || st === 3 || (st === 2 && role !== 5)) && c.j < 4 && !w.lite) { m.mat(M.STEEL, w.old ? 0x3E4A48 : 0xE8E2D4); const n = Math.round(W / 0.13); for (let k = 1; k < n; k++) { const x = a + W * k / n; m.q(x - 0.008, x + 0.008, y0, y1, -0.05); } for (const r of [.3, .7]) m.q(a, b, y0 + (y1 - y0) * r - 0.009, y0 + (y1 - y0) * r + 0.009, -0.045); }
      if (w.old && role === 5) for (const s of [-1, 1]) { m.push().move(s < 0 ? a : b, 0, 0.02).rotY(s < 0 ? -2.5 - R(9) * 0.45 : -0.6 + R(10) * 0.45); this.louvre(0.0, W / 2, y0, y1, 0.02, w.trim); m.pop(); }
      if (w.old && role === 9) for (const s of [0, 1]) this.louvre(s ? X + 0.01 : a, s ? b : X - 0.01, (y0 + y1) / 2, y1, zb + 0.1, w.trim); }
    // stone dressings, sunshade, sill
    const lt = w.st === 9 ? 0xF1E6CC : blend(c.hex, 0xFFFFFF, 0.5), box = (x0, x1, y, h, d, k) => { m.mat(M.PLASTER, k || lt); m.box((x0 + x1) / 2, y, d / 2, x1 - x0, h, d, { skip: 'n', aoLow: 0.6 }); };
    const plain = w.lite || c.j > 3; if (st !== 8) box(a - 0.12, b + 0.12, y0 - 0.08, 0.08, 0.12); if (w.old) { if (!plain) { m.mat(M.PLASTER, lt); m.q(a - 0.12, a, y0, y1, 0.02); m.q(b, b + 0.12, y0, y1, 0.02); }
      if (st === 0) { if (!plain) box(a - 0.17, b + 0.17, y1 + 0.03, 0.07, 0.10); box(a - 0.22, b + 0.22, y1 + 0.10, 0.07, 0.19); } else { const r = W / 2, k = Math.min(1, (c.y + 2.94 * sy - y1) / r), G = [0x2F9E6B, 0xE8B23C, 0xC9402F, 0x3B7FC4, 0x2F9E6B, 0xE8B23C]; for (let i = 0; i < 6; i++) { const p = (t, u) => [X + Math.cos(t) * r * u, y1 + Math.sin(t) * r * u * k], t0 = Math.PI * i / 6, t1 = Math.PI * (i + 1) / 6, A = p(t0, 1), B = p(t1, 1), E = p(t0, 1.2), F = p(t1, 1.2); m.mat(M.GLASS, blend(G[i], 0xFFFFFF, 0.3), { win: winR, e: 0.6, r: 1 }); m.poly([[X, y1, 0.02], [...A, 0.02], [...B, 0.02]]); m.mat(M.PLASTER, lt); m.poly([[...A, 0.05], [...E, 0.05], [...F, 0.05], [...B, 0.05]]); } } }
    else if (st !== 8) { m.mat(M.CONCRETE, blend(c.hex, 0xE8E2D6, 0.5)); m.box(X, y1 + 0.09, 0.21, W + 0.4, 0.075, 0.42, { skip: 'n', aoLow: 0.45 }); }
    if (role === 9) this.ac(X + c.mir * (w.old ? .98 : .85) * sx, c.y + .28 * sy); else if (st === 2 && role === 5 && R(11) < 0.6) this.ac(X - c.mir * .8 * sx, c.y + .18 * sy);
    if (c.j > 0 && c.j < 6 && R(12) < 0.16) { for (let k = 0; k < 2; k++) pot(m, X - 0.2 + k * 0.38, y0, 0.12, 0.075, this.rs); }
  }
  ac(x, y) { const m = this.m; m.mat(M.PAINT, 0xE9E6DC); m.box(x, y, 0.2, 0.78, 0.52, 0.28, { aoLow: 0.7 }); m.mat(M.CARBON, 0x4A4E52); m.at(x - 0.1, y + 0.26, 0.342, (q) => { q.rotX(Math.PI / 2); const v = []; for (let k = 0; k < 9; k++) v.push([Math.cos(k * .698) * .2, 0, -Math.sin(k * .698) * .2]); q.poly(v); }); m.mat(M.STEEL, 0x8C9094); m.box(x, y - 0.05, 0.18, 0.66, 0.04, 0.34); m.mat(M.RUBBER, 0xC9C4B8); m.beam([x + 0.36, y + 0.1, 0.05], [x + 0.36, y - 0.7, 0.05], 0.03); }
  balcony(w, c, role, D) { const m = this.m, sx = w.bw / 3.2, sy = w.fh / 3.2, hw = 1.42 * sx, a = c.cx - hw, b = c.cx + hw, y0 = c.y + .16, y1 = c.y + 3.02 * sy, d = 0.95, R = c.R, st = w.st, lt = blend(c.hex, 0xFFFFFF, 0.45); this.hole(w, c, a, b, y0, y1, d); m.mat(M.PLASTER, shade(blend(c.hex, 0xFFF2DC, 0.35), 0.8)); m.q(a, b, y0, y1, -d, [0.75, 0.5]); const wr = 1 + Math.floor(R(1) * 254);
    const dx = w.old ? 0 : c.mir * -.35 * sx, dw = w.old ? .5 : .68, dh = Math.min(2.25, y1 - y0 - 0.2); if (w.old) { this.louvre(c.cx - dw, c.cx - 0.01, y0, y0 + dh, -d + 0.05, w.trim); if (R(2) < 0.5) this.louvre(c.cx + 0.01, c.cx + dw, y0, y0 + dh, -d + 0.05, w.trim); else { m.mat(M.PAINT, 0xD9A86A, { win: wr, e: 0.6 }); m.q(c.cx, c.cx + dw, y0, y0 + dh, -d + 0.02, [0.8, 0.5]); } } else { m.mat(M.PAINT, 0x5E7484, { win: wr, e: 0.55, r: 0.4 }); m.q(c.cx + dx - dw, c.cx + dx + dw, y0, y0 + dh, -d + 0.03, [0.9, 0.6]); m.mat(M.PAINT, 0xD9D4C6); for (const x of [-dw, 0, dw]) m.q(c.cx + dx + x - 0.03, c.cx + dx + x + 0.03, y0, y0 + dh, -d + 0.05); m.q(c.cx + dx - dw, c.cx + dx + dw, y0 + dh, y0 + dh + 0.06, -d + 0.05); }
    if (!D) { m.mat(M.STEEL, 0x59625F); m.q(a, b, y0 + 1.0, y0 + 1.06, 0); return; }
    const out = w.fc > 0 && w.room > 0.4 && c.j < 7 ? (w.old ? 0.55 : 0.4) : 0.1; m.mat(M.PAINT, w.old ? 0xA9493A : 0xC9C2B4); m.box(c.cx, c.y + 0.04, (out - d) / 2, 2 * hw + (out > 0.2 ? 0.24 : 0), 0.13, out + d, { skip: 'n', aoLow: 0.45 }); if (w.old && out > 0.3) { m.mat(M.CARBON, 0x4C5A56); for (const s of [-1, 1]) { m.beam([c.cx + s * (hw - 0.15), c.y - 0.42, 0.02], [c.cx + s * (hw - 0.15), c.y + 0.02, out - 0.08], 0.05); } }
    const z = out - 0.05, X0 = out > 0.2 ? a - 0.08 : a, X1 = out > 0.2 ? b + 0.08 : b, y = c.y + 0.17, solid = st === 2 && role === 7; const rail = w.old ? (role === 6 ? 0x2F4A43 : w.trim) : st === 2 ? 0xEFE8D8 : 0x5A6468; m.mat(solid ? M.PLASTER : M.STEEL, solid ? c.hex : rail);
    if (solid) { m.box((X0 + X1) / 2, y, z, X1 - X0, 0.9, 0.08, { aoLow: 0.7 }); m.mat(M.PAINT, 0x55504A); for (let k = 0; k < 3; k++) m.q(X0 + 0.3, X1 - 0.3, y + 0.22 + k * 0.19, y + 0.27 + k * 0.19, z + 0.043); if (out > 0.2) { m.mat(M.PLASTER, c.hex); for (const x of [X0, X1]) m.box(x, y, z / 2, 0.07, 0.9, z); } }
    else { m.box((X0 + X1) / 2, y + 0.92, z, X1 - X0, 0.05, 0.05); m.box((X0 + X1) / 2, y + 0.05, z, X1 - X0, 0.03, 0.03); const n = Math.round((X1 - X0) / (w.lite || c.j > 2 ? 0.26 : 0.15)); for (let k = 0; k <= n; k++) { const x = X0 + (X1 - X0) * k / n; m.q(x - 0.009, x + 0.009, y, y + 0.92, z); } if (w.old) { m.box((X0 + X1) / 2, y + 0.68, z, X1 - X0, 0.025, 0.025); if (c.j < 3 && !w.lite) for (let k = 0; k < n; k += 2) { const x = X0 + (X1 - X0) * (k + 1) / n, r = 0.1; for (let i = 0; i < 4; i++) { const t = i * 1.571, u = t + 1.571; m.poly([[x + Math.cos(t) * r, y + 0.37 + Math.sin(t) * r, z + 0.004], [x + Math.cos(t) * (r + .02), y + 0.37 + Math.sin(t) * (r + .02), z + 0.004], [x + Math.cos(u) * (r + .02), y + 0.37 + Math.sin(u) * (r + .02), z + 0.004], [x + Math.cos(u) * r, y + 0.37 + Math.sin(u) * r, z + 0.004]]); } } } if (out > 0.2) for (const x of [X0, X1]) { m.box(x, y + 0.92, z / 2, 0.05, 0.05, z); for (let k = 1; k < 4; k++) m.box(x, y, z * k / 4, 0.018, 0.92, 0.018, { skip: 'tb' }); } }
    if (c.j < 7 && R(3) < 0.5) { let x = X0 + 0.15; const n = 3 + Math.floor(R(4) * 4); m.mat(M.RUBBER, 0xBDB6A8); m.beam([X0, y + 1.72, z - 0.06], [X1, y + 1.72, z - 0.06], 0.012); for (let k = 0; k < n && x < X1 - 0.4; k++) { const cw = 0.26 + this.rs() * 0.42, l = 0.5 + this.rs() * 0.6; m.mat(M.FABRIC, pick(CLOTH, this.rs()), { pat: this.rs() < 0.25 ? PAT.CHECK : 0 }); m.q(x, x + cw, y + 1.72 - l, y + 1.72, z - 0.05, [0.95, 1]); x += cw + 0.05 + this.rs() * 0.14; } } else if (c.j < 6 && R(5) < 0.7) for (let k = 0; k < 4; k++) if (this.rs() < 0.75) pot(m, X0 + 0.25 + k * (X1 - X0 - 0.5) / 3, y, z - 0.17, 0.1, this.rs);
  }
  blank(w, c, D) { const m = this.m, sx = w.bw / 3.2, sy = w.fh / 3.2, R = c.R; this.wall(w, c.hex); m.q(c.x, c.x + w.bw, c.y, c.y + w.fh, 0); m.s = [0, 0, 0, 0]; if (w.st > 4 && w.st !== 9) return; const X = (p) => c.cx + c.mir * p * sx, p = w.old ? [.45, .62] : [-.3, -.12]; m.mat(M.STEEL, w.old ? 0x7D6A58 : 0xC9C4B8); m.box(X(p[0]), c.y, 0.07, 0.1, w.fh, 0.1, { skip: 'tb' }); if (!D) return; m.box(X(p[1]), c.y, 0.05, 0.06, w.fh, 0.06, { skip: 'tb' }); m.box(X(p[0]), c.y + 0.4, 0.07, 0.14, 0.09, 0.14);
    if (w.st === 0 && R(1) < (c.j < 2 ? 0.24 : 0.07)) { m.mat(M.BRICK, 0xCDB3A2); const ox = X(-.55), oy = c.y + w.fh * 0.5, q = []; for (let k = 0; k < 9; k++) { const t = k * 0.698, r = 0.3 + R(20 + k) * 0.42; q.push([ox + Math.cos(t) * r, oy + Math.sin(t) * r * 1.2, 0.008]); } m.poly(q); } else { const x = X(w.old ? -.6 : .7), y = c.y + 2.15 * sy; m.mat(M.PAINT, 0x49525A); m.q(x - 0.22, x + 0.22, y, y + 0.34, 0.006, [0.7, 0.5]); m.mat(M.PAINT, w.trim); for (let k = 0; k < 4; k++) m.q(x - 0.22, x + 0.22, y + 0.03 + k * 0.085, y + 0.07 + k * 0.085, 0.02); }
    if (w.old && R(2) < 0.18) leaves(m, X(p[0]) + 0.1, c.y + w.fh * 0.86, 0.06, 0.55, 14, this.rs, 0x5E9E4A); }

  cell(w, ib, jf) { const [role, mir, hc] = roleOf(w.st, w.fc, jf, ib, w.sa, w.sb), id = w.bi * 31 + ib * 7 + jf; const c = { x: w.L - (ib + 1) * w.bw, y: jf * w.fh, j: jf, ib, mir, hc, R: (k) => rnd(id, k + 500), hex: w.st === 3 ? wallColour(w.st, w.sa, w.sb, ib, jf) : w.base }; c.cx = c.x + w.bw / 2; this.rs = () => rnd(id, this.rk++); this.rk = 900; const m = this.m, D = w.open && jf < (w.lite ? 3 : 7) ? 1 : 0; m.s = [w.sa, w.sb, Math.min(255, w.nf), w.st]; const st = w.st;
    if (jf === 0 && role <= 1 && st !== 8) return st === 7 ? this.shed(w, c) : this.shop(w, c, hc);
    if (st === 5 || st === 6) { const ground = jf === 0, y0 = c.y + (st === 5 ? .62 : ground ? .4 : .95) * w.fh / 3.2, y1 = c.y + (st === 5 ? 3.12 : 2.45) * w.fh / 3.2, dep = st === 5 ? .06 : .3; if (role === 8) { this.wall(w, c.hex); m.q(c.x, c.x + w.bw, c.y, c.y + w.fh, 0); m.s = [0, 0, 0, 0]; return; } this.wall(w, st === 5 ? 0x46565E : c.hex, st === 5 ? { r: 0.3 } : 0); m.q(c.x, c.x + w.bw, c.y, y0, 0); m.q(c.x, c.x + w.bw, y1, c.y + w.fh, 0); m.s = [0, 0, 0, 0]; const wr = 1 + Math.floor(c.R(1) * 254); m.mat(M.GLASS, st === 5 ? 0xA9D3DE : 0xB9CDD6, { win: wr, e: 0.45, r: 0.8 }); m.q(c.x, c.x + w.bw, y0, y1, -dep, [1, 0.75]); m.mat(M.PLASTER, shade(c.hex, 0.8)); m.poly([[c.x, y1, 0], [c.x, y1, -dep], [c.x + w.bw, y1, -dep], [c.x + w.bw, y1, 0]], 0.5); m.poly([[c.x, y0, -dep], [c.x, y0, 0], [c.x + w.bw, y0, 0], [c.x + w.bw, y0, -dep]]); if (!D) return; m.mat(M.BRUSHED, 0xB9BEC2); for (const f of [0, .25, .75]) m.box(c.x + w.bw * f, y0, -dep + 0.04, 0.06, y1 - y0, 0.07, { skip: 'ntb' }); if (st === 6 && (w.sa / 255 < .25 || ib === 0)) { m.mat(M.PLASTER, blend(c.hex, 0xFFFFFF, 0.4)); m.box(c.x, c.y, 0.09, 0.28, w.fh, 0.18, { skip: 'ntb' }); } if (role === 9) this.ac(c.cx, c.y + 0.35); return; }
    if (st === 7) { this.wall(w, c.hex); m.q(c.x, c.x + w.bw, c.y, c.y + w.fh, 0); m.s = [0, 0, 0, 0]; if (role >= 3 && role <= 5) { m.mat(M.GLASS, 0xBFD4DA, { r: 1 }); m.q(c.cx - 1.2, c.cx + 1.2, c.y + 2.6, c.y + 3.4, 0.01); m.mat(M.STEEL, 0x6E767A); for (let k = 0; k <= 6; k++) m.q(c.cx - 1.22 + k * 0.4, c.cx - 1.18 + k * 0.4, c.y + 2.6, c.y + 3.4, 0.02); } else if (role === 2 && D) this.door(w, c, 0); return; }
    if (jf === 0 && role === 2) this.door(w, c, st === 3 ? .8 : 0); else if (role === 6 || role === 7) this.balcony(w, c, role, D); else if (role === 8) this.blank(w, c, D); else this.window(w, c, role, D);
    m.s = [0, 0, 0, 0]; if (jf === 0 && w.fc > 0 && role !== 2) this.rowak(w, c, c.x, c.x + w.bw); }
  // the "rock": a red cement bench along the front of old houses where the lane sits and talks
  rowak(w, c, a, b) { if (w.st > 2 || w.fc !== 1 || w.room < 0.5 || rnd(w.bi, 300) > 0.62 || b - a < 0.5) return; const m = this.m, d = Math.min(0.55, w.room * 0.5); m.mat(M.PLASTER, blend(c.hex, 0xB86A55, 0.35)); m.box((a + b) / 2, 0, d / 2, b - a, 0.46, d, { skip: 'nb', aoLow: 0.65 }); m.mat(M.PAINT, 0xAF4A3A, { r: 0.75 }); m.box((a + b) / 2, 0.46, d / 2 + 0.015, b - a, 0.06, d + 0.05, { skip: 'nb' }); this.solid((a + b) / 2, 0, d / 2, b - a, 0.52, d); if (c.R(40) < 0.4) this.post((a + b) / 2, 0.52, d * 0.6, 0, 'sitter', c.R(41) < 0.5 ? 'sit_talk' : 'sit', 'local'); }
  door(w, c, off) { const m = this.m, sx = w.bw / 3.2, sy = w.fh / 3.2, X = c.cx + off * sx, hw = 0.55, h = Math.min(2.3, w.fh * 0.72), y0 = 0.32, R = c.R, D = w.open; this.hole(w, c, X - hw, X + hw, y0, y0 + h, 0.2); const col = R(1) < 0.65 ? w.trim : pick([0x6B4A32, 0x2F6FA8, 0x8A3A2C], R(2)), open = D && R(3) < 0.3;
    if (open) { m.mat(M.PAINT, 0xC98F5A, { win: 40, e: 0.5 }); m.q(X - hw, X + hw, y0, y0 + h, -0.19, [0.6, 0.35]); } for (const s of [-1, 1]) { m.push(); if (open) m.move(X + s * hw, 0, -0.08).rotY(-s * 1.25); else m.move(X + s * hw, 0, -0.14); const x0 = s < 0 ? 0.005 : -hw + 0.005, x1 = s < 0 ? hw - 0.005 : -0.005; m.mat(M.WOOD, col); m.box((x0 + x1) / 2, y0, 0, x1 - x0, h, 0.04); m.mat(M.WOOD, shade(col, 0.72)); if (D) for (let k = 0; k < 3; k++) m.q(x0 + 0.08, x1 - 0.08, y0 + 0.12 + k * h * 0.32, y0 + (k + 1) * h * 0.32, 0.024, [1, 0.7]); m.mat(M.BRUSHED, 0xE3C160); if (D) m.box(s < 0 ? x1 - 0.05 : x0 + 0.05, y0 + 1.0, 0.035, 0.03, 0.1, 0.03); m.pop(); }
    if (!D) return; this.doors.push([w.px - w.dx * X + w.nx, w.pz - w.dz * X + w.nz]); const lt = blend(c.hex, 0xFFFFFF, 0.5); m.mat(M.PLASTER, lt); for (const s of [-1, 1]) m.box(X + s * (hw + 0.09), 0, 0.04, 0.16, y0 + h, 0.08, { skip: 'n' }); m.box(X, y0 + h, 0.06, 2 * hw + 0.42, 0.16, 0.12, { skip: 'n' }); m.box(X, y0 + h + 0.16, 0.14, 2 * hw + 0.6, 0.07, 0.28, { skip: 'n', aoLow: 0.5 }); m.mat(M.PAINT, 0xAF4A3A, { r: 0.75 }); for (let k = 0; k < 2; k++) m.box(X, 0, 0.18 - k * 0.09 + 0.06, 1.35 - k * 0.12, 0.16 * (k + 1), 0.48 - k * 0.2, { skip: 'nb' }); this.solid(X, 0, 0.17, 1.3, 0.3, 0.4);
    m.mat(M.MARBLE, 0xFFFDF4); m.box(X + hw + 0.42, 1.75, 0.012, 0.34, 0.22, 0.02, { skip: 'n' }); m.mat(M.PAINT, 0x2B3550); for (let k = 0; k < 2; k++) m.q(X + hw + 0.3, X + hw + 0.54, 1.81 + k * 0.07, 1.84 + k * 0.07, 0.024); m.mat(M.PAINT, 0xFFE0A0, { e: 0.9, night: true }); m.sphere(X, y0 + h + 0.36, 0.14, 0.055, 6, 4); this.lamp(X, y0 + h + 0.3, 0.35, [1, 0.7, 0.38], 4.5);
    if (R(5) < 0.6) { const mx = X - hw - 0.5; m.mat(M.PAINT, 0x5E6468); m.box(mx, 1.3, 0.07, 0.42, 0.55, 0.13, { skip: 'n' }); m.mat(M.PAINT, 0xEDE8DA); for (let k = 0; k < 4; k++) m.q(mx - 0.17 + (k % 2) * 0.19, mx - 0.03 + (k % 2) * 0.19, 1.36 + (k >> 1) * 0.25, 1.55 + (k >> 1) * 0.25, 0.139); m.mat(M.RUBBER, 0x4A4A4A); m.beam([mx, 1.85, 0.03], [mx + 0.05, w.fh, 0.03], 0.03); } this.rowak(w, c, c.x, X - 0.72); this.rowak(w, c, X + 0.72, c.x + w.bw); }
  shed(w, c) { const m = this.m; this.wall(w, c.hex); m.q(c.x, c.x + w.bw, c.y, c.y + w.fh, 0); m.s = [0, 0, 0, 0]; m.mat(M.PAINT, 0x6F8FA3, { pat: PAT.ROLL, rand: 80 }); m.q(c.cx - 1.4, c.cx + 1.4, 0, 2.8, 0.03); m.mat(M.STEEL, 0x59656C); m.box(c.cx, 2.8, 0.12, 3.0, 0.3, 0.24, { skip: 'n' }); }

  shop(w, c, hc) { const m = this.m, sx = w.bw / 3.2, sy = w.fh / 3.2, X = c.cx, hw = 1.36 * sx, top = Math.min(3.1, 2.54 * sy), R = c.R, a = X - hw, b = X + hw, y0 = 0.28; let t = pickW(this.area.mix, R(1)); const shut = t === 'shut' || (w.st === 5 && 0); if (shut) t = 'grocer'; if (w.st === 5 || w.st === 6) t = R(2) < 0.6 ? 'bank' : 'cafe'; const T = TRADES[t], late = R(3) < 0.4, kind = shut ? 'none' : T.hours, go = groupOf(kind, late, 0), gc = groupOf(kind, late, 1);
    const wx = w.px - w.dx * X, wz = w.pz - w.dz * X, dep = Math.max(0.9, Math.min(2.7, this.depth(w.bi, wx - w.nx * 0.05, wz - w.nz * 0.05, w.nx, w.nz) * 0.6)); this.hole(w, c, a, b, y0, top, 0.16); const rs = this.rs;
    const wc = pick([0xF3E6C8, 0xCFE3DC, 0xF1D3BE, 0xDCE6EE, 0xF6EDDA], R(4)); m.mat(M.PAINT, wc, { e: 0.24 }); m.q(a, b, y0, top, -dep, [0.9, 1]); m.poly([[a, y0, -0.16], [a, y0, -dep], [a, top, -dep], [a, top, -0.16]], 0.85); m.poly([[b, y0, -dep], [b, y0, -0.16], [b, top, -0.16], [b, top, -dep]], 0.85); m.poly([[a, top, -0.16], [a, top, -dep], [b, top, -dep], [b, top, -0.16]], 0.8); m.mat(M.PAINT, pick([0xA9493A, 0xB9AFA0, 0x8FA39A], R(5)), { e: 0.12, r: 0.7 }); m.top(a, b, -dep, 0, y0); m.box(X, 0, 0.13, 2 * hw + 0.1, y0, 0.26, { skip: 'nb' }); this.solid(X, 0, 0.13, 2 * hw, y0, 0.26);
    m.mat(M.PAINT, 0xFBFAF2, { e: 0.95 }); m.box(X, top - 0.07, -dep * 0.45, Math.min(1.25, hw * 1.2), 0.04, 0.06);
    const self = this, ctx = { x0: a + 0.03, x1: b - 0.03, h: top - y0, d: dep, R: rs, out: (fn) => { m.grp = go; fn(); m.grp = 0; }, steam: (x, y, z) => { m.grp = go; self.steam.push({ p: self.W(m.world(x, y, z)), g: go }); m.grp = 0; } };
    if (!shut) { m.push().move(0, y0, 0); stock(T.stock, m, ctx); m.pop(); m.grp = go; this.lamp(X, top - 0.35, 0.35, t === 'tea' || t === 'eatery' ? [1, .74, .42] : t === 'jewel' ? [1, .85, .6] : [.98, .95, .86], 7); if (R(6) < 0.6 || t === 'sweets' || t === 'tea' || t === 'eatery' || t === 'roll' || t === 'grocer' || t === 'pharmacy' || t === 'phone' || t === 'print') this.post(X + (R(7) - 0.5) * hw, y0, -Math.min(1.1, dep * 0.55), 0, 'seller', pick(['idle', 'idle2', 'write', 'phone'], R(8)), undefined, 's_' + t); if (R(9) < 0.3) this.post(X + (R(10) - 0.5) * hw, 0.15, 0.75, Math.PI, 'customer', pick(['idle', 'talk1', 'give', 'think'], R(11)));
      if (R(12) < 0.55 && w.room > 0.9) { const cloth = R(13) < 0.6, col = pick([0x2F7A57, 0xD8A04A, 0x2A78C8, 0xB5483A, 0xE9DFC8], R(14)); awning(m, a - 0.05, b + 0.05, top - 0.02, 0.02, Math.min(1.15, w.room * 0.8), 0.42, col, { pat: cloth ? PAT.STRIPE : 0, sag: cloth ? 0.05 : 0.02 }); m.mat(M.WOOD, 0xC9B084); for (const x of [a + 0.03, b - 0.03]) m.beam([x, top - 0.75, 0.02], [x, top - 0.42, Math.min(1.1, w.room * 0.78)], 0.028); } }
    m.grp = gc; const sc = pick([0x6F8FA3, 0x8FA39A, 0x4F7F6A, 0xA9A59A, 0x7C8FB5, 0xB9785A], R(15)); m.mat(M.PAINT, sc, { pat: PAT.ROLL, rand: Math.round(top * 25), r: 0.9 }); { const n = 5; for (let k = 0; k < n; k++) m.q(a, b, y0 + (top - y0) * k / n, y0 + (top - y0) * (k + 1) / n, -0.1, [k ? 1 : 0.75, k === n - 1 ? 0.7 : 1]); } m.grp = 0;
    m.mat(M.STEEL, shade(sc, 0.8)); m.box(X, top - 0.02, 0.03, 2 * hw + 0.1, 0.1, 0.12, { skip: 'n' }); // roller housing
    // signboard
    const sw = w.bw * 0.95, sh = Math.min(0.6, 0.5 * sy), sy0 = Math.max(top + 0.09, 2.8 * sy - sh / 2), style = T.style || pickW(this.area.signs, R(16)), th = style === 'fascia' || style === 'gold' ? 0.16 : 0.07; m.mat(M.WOOD, 0x5A4A3E); m.box(X, sy0 - 0.02, th / 2, sw + 0.05, sh + 0.04, th, { skip: 'n', aoLow: 0.6 }); this.board(X, sy0 + sh / 2, th + 0.012, sw, sh, `${t}|${Math.floor(R(17) * T.n.length)}|${style}`, { n: style === 'tin' || style === 'enamel' ? 0.12 : 0.55 }); if (style === 'tin' && R(18) < 0.5) { m.mat(M.STEEL, 0x4A4E52); for (const s of [-0.3, 0.3]) { m.beam([X + s * sw, sy0 + sh, 0.05], [X + s * sw, sy0 + sh + 0.18, 0.5], 0.02); m.mat(M.PAINT, 0xFFF0C8, { e: 0.95, night: true }); m.box(X + s * sw, sy0 + sh + 0.1, 0.5, 0.14, 0.07, 0.1); m.mat(M.STEEL, 0x4A4E52); } }
    if (R(19) < 0.14 && w.nf > 1) { m.mat(M.STEEL, 0x59656C); m.beam([c.x + 0.05, w.fh + 0.95, 0], [c.x + 0.05, w.fh + 0.95, 0.95], 0.04); this.board(c.x + 0.05, w.fh + 0.55, 0.52, 0.8, 0.7, `${t}|${Math.floor(R(17) * T.n.length)}|flex`, { a: Math.PI / 2, back: true, n: 0.4 }); this.board(c.x + 0.045, w.fh + 0.55, 0.52, 0.8, 0.7, `${t}|${Math.floor(R(17) * T.n.length)}|flex`, { a: -Math.PI / 2, n: 0.4 }); } }

  // what runs along a whole wall: courses, cornice, pilasters, cables, posters, plinth
  dress(w) { const m = this.m, { L, H, nf, st, fh } = w; m.s = [0, 0, 0, 0]; const lt = st === 9 ? 0xF1E6CC : blend(w.base, 0xFFFFFF, 0.42), R = (k) => rnd(w.bi * 7 + Math.round(L * 8), k), course = (y, h, d, c = lt) => { m.mat(M.PLASTER, c); m.box(L / 2, y, d / 2, L + 0.02, h, d, { skip: 'n', aoLow: 0.55 }); };
    if (w.old && nf < 9) { for (let j = 1; j < nf; j++) { course(j * fh - 0.13, 0.11, 0.09); course(j * fh - 0.2, 0.05, 0.05); } course(H - 0.18, 0.16, 0.32); course(H - 0.34, 0.14, 0.2); course(H - 0.46, 0.1, 0.1); if (!w.lite) { m.mat(M.PLASTER, lt); for (let x = 0.2; x < L; x += 0.5) m.box(x, H - 0.32, 0.17, 0.11, 0.14, 0.24, { skip: 'ntb' }); } if (!w.lite) if (st === 1 || (st === 0 && rnd(w.bi, 301) < 0.4)) for (let k = 0; k <= w.nb; k++) { const x = Math.max(0.13, Math.min(L - 0.13, k * w.bw)); m.mat(M.PLASTER, lt); m.box(x, fh, 0.045, 0.26, H - fh - 0.4, 0.09, { skip: 'nt' }); m.box(x, H - 0.62, 0.07, 0.36, 0.14, 0.14, { skip: 'n' }); m.box(x, fh, 0.07, 0.34, 0.2, 0.14, { skip: 'n' }); } }
    else if (st < 5 && nf < 14) { for (let j = 1; j < nf; j++) course(j * fh - 0.06, 0.12, 0.035, st === 3 ? blend(w.trim, w.base, 0.5) : lt); course(H - 0.1, 0.12, 0.45); }
    if (st < 5 || st === 9) { m.mat(M.PLASTER, shade(blend(w.base, 0x8A6A5A, 0.5), 0.9)); if (w.fc === 1) for (let ib = 0; ib < w.nb; ib++) { const r = roleOf(st, 1, 0, ib, w.sa, w.sb)[0]; if (r > 2) { const x = L - (ib + 0.5) * w.bw; m.q(x - w.bw / 2, x + w.bw / 2, 0, 0.55, 0.02, [0.8, 1]); } } }
    if (st < 4 && !w.lite && R(1) < 0.75) { m.mat(M.RUBBER, 0x5A5A5E); for (let k = 0; k < 3; k++) { let p = null; const y = fh - 0.32 - k * 0.09, n = Math.max(2, Math.round(L / 1.6)); for (let i = 0; i <= n; i++) { const q = [L * i / n, y - (i % 2 ? 0.08 + 0.1 * R(10 + k) : 0), 0.13 + k * 0.03]; if (p) m.beam(p, q, 0.02, 0.02); p = q; } } }
    for (let ib = 0; ib < w.nb; ib++) { const [r] = roleOf(st, w.fc, 0, ib, w.sa, w.sb); if ((r === 9 || r === 2) && st < 5 && R(30 + ib) < 0.4) { const x = L - (ib + (R(60 + ib) < 0.5 ? 0.1 : 0.9)) * w.bw; if (x > 0.4 && x < L - 0.4) { const n = 1 + Math.floor(R(40 + ib) * 2); for (let k = 0; k < n; k++) this.board(x, 1.5 + k * 0.72, 0.018, 0.5, 0.68, 'poster|' + Math.floor(R(50 + ib + k) * POSTERS), { r: 40, n: 0 }); } } } }

  // pavement life, set out along each road of the tile whose spot falls in this block
  pavement() { const C = this.C, sg = C.segs[this.ti], A = this.area, m = this.m; m.s = [0, 0, 0, 0]; const north = A.rick;
    for (let q = 0; q < sg.length; q += 3) { const li = sg[q], l = C.L[li]; if (l.c > 5 || l.br) continue; const g = lineGeo(l), a = g.map[sg[q + 1]], b = g.map[sg[q + 2]], nm = C.names[l.name] || '', bookRow = nm === 'College Street' || nm === 'Bankim Chatterjee Street', lane = l.c >= 4; const mix = lane ? { cycle: 5, scooter: 5, rickshaw: north * 3, crates: 2.5, tap: 1.6, shrine: 1.2, veg: 2.2, tea: A.stalls } : { tea: 5, roll: 3, phuchka: 2.4, fruit: 4, veg: 2, flower: A.id === 'kalighat' ? 8 : 1.8, news: 1.6, paan: 3, cobbler: 1.6, hawker: 5 * A.stalls * A.stalls, cycle: 2.4, scooter: 3, rickshaw: north * 1.6, crates: 1.4, tap: 0.6, letter: 0.7, shrine: 0.6 };
      const step = bookRow ? 2.75 : lane ? 6.5 : 3.6, dens = bookRow ? 0.8 : lane ? (l.c === 5 ? 0.2 : 0.36) : Math.min(0.8, [0.2, 0.42, 0.42, 0.36][l.c] * A.stalls);
      for (const sgn of [-1, 1]) { let free = -1e9; for (let t = Math.ceil(g.v[a] / step); t * step < g.v[b]; t++) { const d = t * step, h = ihash(li * 17 + t, sgn + 77), r = (k) => rnd(h & 0xffffff, k); let k = a; while (k < b - 1 && g.v[k + 1] < d) k++; const f = (d - g.v[k]) / Math.max(0.01, g.v[k + 1] - g.v[k]), L = (u) => u[k] + (u[k + 1] - u[k]) * f, cx = L(g.x), cz = L(g.z); const lx0 = cx - this.X0 - this.cx, lz0 = cz - this.Z0 - this.cz; if (Math.abs(lx0) > 32 || Math.abs(lz0) > 32) continue; if (r(1) > dens || d < free) continue; if (Math.min(g.jd[k], g.jd[k + 1]) < 8 || L(g.jd) < 9) continue;
        const kind = bookRow && r(2) < 0.86 ? 'books' : pickW(mix, r(3)), S = STALLS[kind]; if (d - S.w / 2 < free) continue; const cl = Math.min(g.c[k], g.c[k + 1]), lim = Math.min(l.w / 2, cl - 0.15), o = lane ? Math.max(lim - 0.1, lim + 0.12 - S.d / 2) : lim + (bookRow ? 0.1 : 0.2) + S.d / 2; if (cl - o - S.d / 2 < (lane ? 0.35 : 1.2) || (lane && cl + lim < S.d + 2.6)) continue; const nx = L(g.nx) * sgn, nz = L(g.nz) * sgn, x = cx + nx * o, z = cz + nz * o; if (sdfAt(x, z) > -3 || this.road(x - this.X0, z - this.Z0, li, 1.2) < S.w / 2 * 0.7) continue; if (this.doors.some((p) => Math.hypot(p[0] + this.X0 - x, p[1] + this.Z0 - z) < (lane ? 1.9 : 1.2))) continue;
        free = d + S.w / 2 + (kind === 'books' ? 0.2 : 0.25); const y = L(g.y) + (lane && o < lim ? 0.0 : 0.15), nl = Math.hypot(nx, nz) || 1, ux = nx / nl, uz = nz / nl; m.push().move(x - this.X, y, z - this.Z).basis([uz, 0, -ux, 0, 1, 0, ux, 0, uz]); const go = S.hours ? groupOf(S.hours, r(4) < 0.4, 0) : 0, gc = go ? go + 1 : 0; let n = 100; const kk = { R: () => r(n++), area: A.id, open: (fn) => { m.grp = go; fn(); m.grp = 0; }, shut: (fn) => { m.grp = gc; fn(); m.grp = 0; }, post: (px, pz, yaw, role, anim, py = 0) => this.post(px, py, pz, yaw, role, anim, kind), lamp: (px, py, pz, c) => this.lamp(px, py, pz, c, 6), steam: (px, py, pz) => this.steam.push({ p: this.W(m.world(px, py, pz)), g: m.grp }), solid: (px, pz, w, dd, hh) => this.solid(px, 0, pz, w, hh, dd) }; if (kind === 'books') m.scale(1, 1, 0.8); S.make(m, kk); m.grp = 0; m.pop(); } } } }
  done() { const vis = this.m.count ? this.m.pack() : null; let col = null; if (this.col.count) { const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], p = new Float32Array(this.col.p); for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < mn[k]) mn[k] = p[i]; if (p[i] > mx[k]) mx[k] = p[i]; } col = { bvh: buildBVH(p, new Uint32Array(this.col.i)), min: mn, max: mx }; } return { vis, col, x: this.X, z: this.Z, boards: this.boards, lamps: this.lamps, posts: this.posts, steam: this.steam }; }
}
function buildBlock(C, a) { const B = new Block(C, a.tile, a.block), t0 = performance.now(); B.walls(); B.pavement(); const r = B.done(); r.ms = performance.now() - t0; return r; }

$20 = { roleOf: roleOf, Block: Block, buildBlock: buildBlock }; __reg["src/street/block.js"] = $20;
}
// ---- src/ui/mapjob.js
{
const PLANS = $12.PLANS;
// Jobs for the city worker (city.job('../ui/mapjob.js', name, args)): what the paper map needs, as plain number lists.

const HALF = 16384;

// The water's edge as closed rings, by marching squares over the river distance field. -> { p: Float32Array [x, z, ...], n: Uint32Array points per ring }
function river(C) {
  const n = C.sn, d = C.sdf, k = (2 * HALF) / n, V = (i, j) => (i < 0 || j < 0 || i >= n || j >= n ? 0 : d[j * n + i]), T = 128; const W = n + 1, next = new Map(); // edge -> [edge, x, z]; edge ids: 2 * cell + 0 (top) or 1 (left)
  const row = new Uint8Array(n + 2), last = new Uint8Array(n + 2); const X = (i) => (i + 0.5) * k - HALF; const lerp = (a, b) => (T - a) / (b - a);
  for (let j = 0; j <= n; j++) { // cell (i, j) has corners (i-1, j-1) (i, j-1) (i-1, j) (i, j)
    if (j < n) { const o = j * n; let any = 0; for (let i = 0; i < n; i++) { const w = d[o + i] > T ? 1 : 0; row[i + 1] = w; any |= w; } row[0] = row[n + 1] = 0; } else row.fill(0);
    for (let i = 0; i <= n; i++) {
      const a = last[i], b = last[i + 1], c = row[i], e = row[i + 1], m = a | (b << 1) | (e << 2) | (c << 3); if (m === 0 || m === 15) continue; const id = j * W + i, top = id * 2, left = id * 2 + 1, bottom = (id + W) * 2, right = (id + 1) * 2 + 1; const va = V(i - 1, j - 1), vb = V(i, j - 1), vc = V(i - 1, j), ve = V(i, j);
      const P = (q) => (q === top ? [X(i - 1) + lerp(va, vb) * k, X(j - 1)] : q === left ? [X(i - 1), X(j - 1) + lerp(va, vc) * k] : q === bottom ? [X(i - 1) + lerp(vc, ve) * k, X(j)] : [X(i), X(j - 1) + lerp(vb, ve) * k]); const S = (p, q) => next.set(p, [q, ...P(p)]);
      // water keeps to the right of the direction of travel
      switch (m) { case 1: S(top, left); break; case 2: S(right, top); break; case 3: S(right, left); break; case 4: S(bottom, right); break; case 5: S(top, left); S(bottom, right); break; case 6: S(bottom, top); break; case 7: S(bottom, left); break; case 8: S(left, bottom); break; case 9: S(top, bottom); break; case 10: S(right, top); S(left, bottom); break; case 11: S(right, bottom); break; case 12: S(left, right); break; case 13: S(top, right); break; case 14: S(left, top); break; }
    }
    last.set(row);
  }
  const p = [], N = []; for (const s of next.keys()) { if (!next.has(s)) continue; let e = s, c = 0; const at = p.length; while (next.has(e)) { const q = next.get(e); next.delete(e); p.push(q[1], q[2]); c++; e = q[0]; } if (c < 5) { p.length = at; continue; } // straight runs lose their inner points
    let w = at + 2; for (let r = at + 2; r < p.length - 2; r += 2) { const ax = p[r] - p[w - 2], az = p[r + 1] - p[w - 1], bx = p[r + 2] - p[r], bz = p[r + 3] - p[r + 1]; if (Math.abs(ax * bz - az * bx) > 1.6 * Math.hypot(ax, az) || Math.hypot(ax, az) > 64) { p[w] = p[r]; p[w + 1] = p[r + 1]; w += 2; } } p[w] = p[p.length - 2]; p[w + 1] = p[p.length - 1]; w += 2; p.length = w; if (w - at < 8) { p.length = at; continue; } N.push((w - at) / 2); }
  return { p: new Float32Array(p), n: new Uint32Array(N) };
}
// Parks, ponds and grounds. -> { t: type per polygon, r: rings per polygon, n: points per ring, p: points }
function lands(C) { const t = [], r = [], n = [], p = []; for (const q of C.P) { t.push(q.type); r.push(q.rs.length); for (const g of q.rs) { n.push(g.length); for (const [x, z] of g) p.push(x, z); } } return { t: new Uint8Array(t), r: new Uint16Array(r), n: new Uint32Array(n), p: new Float32Array(p) }; }
// Houses of one 512 m tile: how tall, how many corners, the corners in metres of the map.
function houses(C, { ti }) {
  const a = C.bStart[ti], b = C.bStart[ti + 1], X0 = (ti % 64) * 512 - HALF, Z0 = Math.floor(ti / 64) * 512 - HALF, n = new Uint8Array(b - a), hq = new Uint8Array(b - a), p = new Float32Array((C.vs[b] - C.vs[a]) * 2); let o = 0; for (let i = a; i < b; i++) { n[i - a] = C.nv[i]; hq[i - a] = C.hq[i]; for (let k = C.vs[i]; k < C.vs[i + 1]; k++) { p[o++] = C.vx[k] + X0; p[o++] = C.vz[k] + Z0; } } 
  for (const k in PLANS) PLANS[k].b.forEach((b0, j) => { if (b0 < a || b0 >= b) return; const L = PLANS[k], s = C.vs[b0] - C.vs[a]; L.p[j].forEach((q, i) => { p[(s + i) * 2] = q[0] + L.x; p[(s + i) * 2 + 1] = q[1] + L.z; }); }); // the landmarks that stand on these plans
  
  return { n, hq, p };
}

$21 = { river: river, lands: lands, houses: houses }; __reg["src/ui/mapjob.js"] = $21;
}
// ---- src/world/build.js
{
const ihash = $13.ihash; const rnd = $13.rnd; const FLOOR_H = $13.FLOOR_H; const heightOf = $13.heightOf; const inPoly = $13.inPoly; const BAY_W = $13.BAY_W; const triangulate = $0.triangulate;
// Building masses seen from the street outwards to the horizon: walls, ledges, parapets, roof rooms.
// Vertex, 16 bytes: i16 x,y,z (1/32 m, tile-centred), i16 tag (64 m block 0..63, +64 for street walls that src/street may replace) | u8 bay, floor, floors, style|facing<<4|kind<<6 | u8 seedA, seedB, i8 nx, nz



function bv(B, x, y, z, bay, fl, nf, sb, sa, sbb, nx, nz) { B.room(1); const k = B.n++, o = k * 8, b = k * 16; B.i16[o] = Math.round(x * 32); B.i16[o + 1] = Math.round(y * 32); B.i16[o + 2] = Math.round(z * 32); B.i16[o + 3] = B.tag || 0; B.u8[b + 8] = bay; B.u8[b + 9] = fl; B.u8[b + 10] = nf; B.u8[b + 11] = sb; B.u8[b + 12] = sa; B.u8[b + 13] = sbb; B.i8[b + 14] = Math.round(nx * 127); B.i8[b + 15] = Math.round(nz * 127); return k; }
function wallQ(B, x0, z0, x1, z1, y0, y1, nb, f0, f1, nf, sb, sa, s2, flip) { const L = Math.hypot(x1 - x0, z1 - z0) || 1; let nx = (z1 - z0) / L, nz = -(x1 - x0) / L; if (flip) { nx = -nx; nz = -nz; } const a = bv(B, x0, y0, z0, 0, f0, nf, sb, sa, s2, nx, nz), b = bv(B, x1, y0, z1, nb, f0, nf, sb, sa, s2, nx, nz), c = bv(B, x1, y1, z1, nb, f1, nf, sb, sa, s2, nx, nz), d = bv(B, x0, y1, z0, 0, f1, nf, sb, sa, s2, nx, nz); if (flip) { B.tri(a, b, c); B.tri(a, c, d); } else { B.tri(b, a, d); B.tri(b, d, c); } }

// lod 0 near (parapets, roof rooms, props), 1 mid, 2 far (caller limits count)

function slabQ(B, o, d, n, u0, u1, y0, y1, w, sb, sa, s2, ends = true) { // box standing off a wall: along d from u0 to u1, out along n by w
  const P = (u, k, y) => [o[0] + d[0] * u + n[0] * k, y, o[1] + d[1] * u + n[1] * k]; const q = (a, b, c, e, nx, nz) => { const i = [a, b, c, e].map((p) => bv(B, p[0], p[1], p[2], 0, 1, 1, sb, sa, s2, nx, nz)); B.tri(i[0], i[1], i[2]); B.tri(i[0], i[2], i[3]); };
  q(P(u1, w, y0), P(u0, w, y0), P(u0, w, y1), P(u1, w, y1), n[0], n[1]); q(P(u1, 0, y1), P(u1, w, y1), P(u0, w, y1), P(u0, 0, y1), 0, 0); q(P(u1, w, y0), P(u1, 0, y0), P(u0, 0, y0), P(u0, w, y0), 0, 0); if (!ends) return; q(P(u0, w, y0), P(u0, 0, y0), P(u0, 0, y1), P(u0, w, y1), -d[0], -d[1]); q(P(u1, 0, y0), P(u1, w, y0), P(u1, w, y1), P(u1, 0, y1), d[0], d[1]); }

function ledges(B, x0, z0, x1, z1, L, nb, nf, Hr, style, face, sa, s2) { if (style > 4 || style === 1 || nf < 2 || nf > 14) return; const d = [(x1 - x0) / L, (z1 - z0) / L], n = [d[1], -d[0]], o = [x0, z0], bw = L / nb, fh = Hr / nf, sd = sa * 256 + s2, sb = style | (2 << 6); for (let ib = 0; ib < nb; ib++) { const hc = ihash(sd, ib * 7 + 3), r = (hc & 255) / 255; let role; if (style === 4) { const k = (ib + sa) % 5; role = [6, 3, 4, 9, 7][k]; if (face === 0 && r < 0.18) role = 8; } else { const bp = face > 0 ? 0.30 : 0.12; role = r < bp ? 6 : r < bp + (face > 0 ? 0.10 : 0.34) ? 8 : 3; } if (role === 8) continue; const u = ib * bw; for (let f = 1; f < nf; f++) { const y = f * fh, k = fh / 3.2; if (role === 6 || role === 7) { const dp = style === 0 ? 0.8 : 0.95; slabQ(B, o, d, n, u + bw * 0.03, u + bw * 0.97, y - 0.02, y + 0.12, dp, sb, sa, s2); for (const h of [0.52, 1.0]) slabQ(B, [o[0] + n[0] * (dp - 0.06), o[1] + n[1] * (dp - 0.06)], d, n, u + bw * 0.03, u + bw * 0.97, y + h, y + h + 0.05, 0.05, sb, sa, s2, false); } else if (style === 2 || style === 3) { const w = (style === 2 ? 0.86 : 1.0) * (bw / 3.2); slabQ(B, o, d, n, u + bw / 2 - w, u + bw / 2 + w, y + 2.40 * k, y + 2.47 * k, 0.46, sb, sa, s2); } } } }

function building(B, bi, ox, oz, lod, props) {
  const xd = lod === 3; if (xd) lod = 0;
  const s = $13.C.vs[bi], n = $13.C.nv[bi], st = $13.C.st[bi], style = st & 15, H = heightOf($13.C.hq[bi]); const sa = ihash(bi, 1) & 255, s2 = ihash(bi, 2) & 255; const fh = FLOOR_H[style], bw = BAY_W[style]; const nf = Math.max(1, Math.min(200, Math.round((H - 0.4) / fh))); const vx = $13.C.vx, vz = $13.C.vz; const par = style === 7 || style === 8 ? 0 : style === 5 ? 1.2 : 0.9; const Hr = H;
  let area = 0, cx = 0, cz = 0, lb = 0, li = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += vx[s + i] * vz[s + j] - vx[s + j] * vz[s + i]; cx += vx[s + i]; cz += vz[s + i]; const l = Math.hypot(vx[s + j] - vx[s + i], vz[s + j] - vz[s + i]); if (l > lb) { lb = l; li = i; } } area /= 2; cx /= n; cz /= n; const ch = Math.max(0, Math.min(7, Math.floor(cx / 64))) + 8 * Math.max(0, Math.min(7, Math.floor(cz / 64))), near = lod === 0; B.tag = near ? ch | 64 : 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, x0 = vx[s + i] - ox, z0 = vz[s + i] - oz, x1 = vx[s + j] - ox, z1 = vz[s + j] - oz; const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.05) continue; const q = s + i, face = ($13.C.bits[q >> 2] >> ((q & 3) * 2)) & 3; const nb = Math.max(1, Math.min(255, Math.round(L / bw))); const kind = L < 1.3 ? 2 : 0; wallQ(B, x0, z0, x1, z1, 0, Hr, nb, 0, nf, nf, style | (face << 4) | (kind << 6), sa, s2); if (xd && kind === 0 && face > 0 && L > 2.2) ledges(B, x0, z0, x1, z1, L, nb, nf, Hr, style, face, sa, s2); if (par && lod < 2) { B.tag = near ? ch : 0; wallQ(B, x0, z0, x1, z1, Hr, Hr + par, nb, 0, 1, nf, style | (2 << 6), sa, s2); B.tag = near ? ch | 64 : 0; } }
  // roof surface
  B.tag = near ? ch : 0;
  const rk = style === 7 ? 1 : style === 8 ? 2 : 0, ang = Math.round((((Math.atan2(vz[s + (li + 1) % n] - vz[s + li], vx[s + (li + 1) % n] - vx[s + li]) + Math.PI) % (Math.PI / 2)) / (Math.PI / 2)) * 255); const pts = []; for (let i = 0; i < n; i++) pts.push([vx[s + i] - ox, vz[s + i] - oz]);
  const roofV = (x, y, z, nx = 0, nz = 0) => bv(B, x, y, z, ang, rk, nf, style | (1 << 6), sa, s2, nx, nz);
  if (rk === 1 && n === 4 && lod < 2 && area > 60) { // pitched shed roof
    const a = pts[li], b = pts[(li + 1) % 4], c = pts[(li + 2) % 4], d = pts[(li + 3) % 4], m0 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], m1 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], w = Math.hypot(a[0] - d[0], a[1] - d[1]) / 2, rh = Math.min(5, w * 0.38), k = rh / Math.hypot(w, rh); const nl = [((a[0] - d[0]) / (2 * w)) * k, ((a[1] - d[1]) / (2 * w)) * k]; const q = [roofV(a[0], Hr, a[1], ...nl), roofV(b[0], Hr, b[1], ...nl), roofV(m1[0], Hr + rh, m1[1], ...nl), roofV(m0[0], Hr + rh, m0[1], ...nl)], r = [roofV(c[0], Hr, c[1], -nl[0], -nl[1]), roofV(d[0], Hr, d[1], -nl[0], -nl[1]), roofV(m0[0], Hr + rh, m0[1], -nl[0], -nl[1]), roofV(m1[0], Hr + rh, m1[1], -nl[0], -nl[1])]; for (const t of [q, r]) { B.tri(t[0], t[2], t[1]); B.tri(t[0], t[3], t[2]); }
    const g = (p, q2, t) => { const L = Math.hypot(q2[0] - p[0], q2[1] - p[1]) || 1, nx = (q2[1] - p[1]) / L, nz = -(q2[0] - p[0]) / L, sb = style | (2 << 6); const i0 = bv(B, p[0], Hr, p[1], 0, 0, nf, sb, sa, s2, nx, nz), i1 = bv(B, q2[0], Hr, q2[1], 2, 0, nf, sb, sa, s2, nx, nz), i2 = bv(B, t[0], Hr + rh, t[1], 1, 1, nf, sb, sa, s2, nx, nz); B.tri(i1, i0, i2); }; g(b, c, m1); g(d, a, m0); return H + rh;
  }
  if (n === 4) { const q = pts.map((p) => roofV(p[0], Hr, p[1])); B.tri(q[0], q[2], q[1]); B.tri(q[0], q[3], q[2]); } else { const { v, t } = triangulate(pts); const q = v.map((p) => roofV(p[0], Hr, p[1])); for (let k = 0; k < t.length; k += 3) B.tri(q[t[k]], q[t[k + 2]], q[t[k + 1]]); }
  if (lod === 0 && par) { // parapet inner face and coping
    const th = 0.2, inn = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]; let d0 = [b[0] - a[0], b[1] - a[1]], d1 = [c[0] - b[0], c[1] - b[1]]; const l0 = Math.hypot(...d0) || 1, l1 = Math.hypot(...d1) || 1; const n0 = [-d0[1] / l0, d0[0] / l0], n1 = [-d1[1] / l1, d1[0] / l1]; const k = 1 + n0[0] * n1[0] + n0[1] * n1[1], m = th / Math.max(0.35, k); inn.push([b[0] + (n0[0] + n1[0]) * m, b[1] + (n0[1] + n1[1]) * m]); }
    const sb = style | (2 << 6), Hp = Hr + par; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = pts[i], b = pts[j], c = inn[j], d = inn[i]; wallQ(B, d[0], d[1], c[0], c[1], Hr, Hp, 1, 0, 1, nf, sb, sa, s2, true); const q = [a, b, c, d].map((p) => bv(B, p[0], Hp, p[1], 0, 1, nf, sb, sa, s2, 0, 0)); B.tri(q[0], q[2], q[1]); B.tri(q[0], q[3], q[2]); }
  }
  if (lod < 2 && par && area > 48 && nf > 1) { // stair-head room and tanks, set by the longest wall
    const dx = (pts[(li + 1) % n][0] - pts[li][0]) / lb, dz = (pts[(li + 1) % n][1] - pts[li][1]) / lb; const r1 = rnd(bi, 3), r2 = rnd(bi, 4), big = nf > 8; const w = big ? 5.5 : 2.5 + r1 * 0.9, d = big ? 6.5 : 3.1 + r2 * 1.2, h = big ? 3.6 : 2.4; const Lp = (u, v) => [pts[li][0] + dx * u - dz * v, pts[li][1] + dz * u + dx * v];
    for (let t = 0; t < 5; t++) { const u = 0.6 + w / 2 + rnd(bi, 10 + t) * Math.max(0, lb - w - 1.2), v = 0.6 + d / 2 + rnd(bi, 20 + t) * Math.max(0, area / lb - d - 1.2); const c = Lp(u, v); const cs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => Lp(u + (a * w) / 2, v + (b * d) / 2)); if (!cs.every((p) => inPoly(vx, vz, s, n, p[0] + ox, p[1] + oz))) continue; const sb = style | (2 << 6); for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4]; wallQ(B, a[0], a[1], b[0], b[1], Hr, Hr + h, 1, 0, 1, nf, sb, sa, s2); } const q = cs.map((p) => roofV(p[0], Hr + h, p[1])); B.tri(q[0], q[2], q[1]); B.tri(q[0], q[3], q[2]);
      if (props && rnd(bi, 6) < 0.78) { const k = 1 + Math.floor(rnd(bi, 7) * (big ? 4 : 2.2)); for (let i = 0; i < k; i++) props.tank.push(c[0] + ox - 0.0 + (i - (k - 1) / 2) * 1.35 * dx, Hr + h, c[1] + oz + (i - (k - 1) / 2) * 1.35 * dz, rnd(bi, 40 + i)); } break; }
    if (props && lod === 0) { const k = Math.min(5, Math.floor(area / 70)); for (let i = 0; i < k; i++) { const u = rnd(bi, 50 + i) * lb, v = 0.8 + rnd(bi, 60 + i) * Math.max(0.5, area / lb - 1.6), c = Lp(u, v); if (inPoly(vx, vz, s, n, c[0] + ox, c[1] + oz) && inPoly(vx, vz, s, n, c[0] + ox + 0.8, c[1] + oz + 0.8)) props.roof.push(c[0] + ox, Hr, c[1] + oz, Math.atan2(dz, dx), rnd(bi, 70 + i)); } }
  }
  return H + par;
}

$22 = { bv: bv, wallQ: wallQ, slabQ: slabQ, ledges: ledges, building: building }; __reg["src/world/build.js"] = $22;
}
// ---- src/world/greens.js
{
const PLANS = $12.PLANS; const HALF = $13.HALF; const ihash = $13.ihash; const sdfAt = $13.sdfAt; const heightOf = $13.heightOf; const lineGeo = $13.lineGeo; const TS = $13.TS; const NT = $13.NT; const M = $3.MAT_IDS;
// Where trees stand: road verges, parks, gaps between houses.




// What ground() settled for the fine tile it has just built: trees() of the same tile picks it up so that pits, pots and plants agree.
let last = null; const noGreens = () => { last = null; };

// verge trees along the kerb: calls add(x, z, type, scale, yaw of the street)
function verge(ti, ok, add) {
  const sg = $13.C.segs[ti]; for (let q = 0; q < sg.length; q += 3) { const l = $13.C.L[sg[q]]; if (l.c > 5 || l.br) continue; const g = lineGeo(l), a = g.map[sg[q + 1]], b = g.map[sg[q + 2]], sp = [13, 12, 13, 14, 18, 26][l.c], pr = [0.55, 0.62, 0.6, 0.52, 0.38, 0.2][l.c];
    for (let t = Math.ceil(g.v[a] / sp); t * sp < g.v[b]; t++) for (const sgn of [-1, 1]) {
      const h = ihash(sg[q] * 31 + t, sgn + 5); if ((h & 1023) / 1023 > pr) continue; let k = a; const d = t * sp + ((h >> 10) & 7); while (k < b - 1 && g.v[k + 1] < d) k++; if (g.jd[k] < 5) continue;
      const f = Math.min(1, (d - g.v[k]) / Math.max(0.1, g.v[k + 1] - g.v[k])), cl = Math.min(g.c[k], g.c[k + 1]), o = Math.min(l.w / 2 + 1.05, cl - 0.9); if (o < l.w / 2 + 0.5) continue; const x = g.x[k] + (g.x[k + 1] - g.x[k]) * f + g.nx[k] * o * sgn, z = g.z[k] + (g.z[k + 1] - g.z[k]) * f + g.nz[k] * o * sgn; if (sdfAt(x, z) > -3 || !ok(x, z)) continue;
      // avenues: big spreading crowns and neem; lanes: smaller round crowns, debdaru and a few palms
      const r = ((h >> 13) & 255) / 255, ty = l.c <= 2 ? (r < 0.44 ? 0 : r < 0.54 ? 2 : r < 0.86 ? 1 : 4) : r < 0.42 ? 1 : r < 0.66 ? 4 : r < 0.78 ? 0 : r < 0.92 ? 2 : 3; add(x, z, ty, (l.c <= 2 ? 0.68 : 0.55) + 0.5 * (((h >> 21) & 255) / 255), Math.atan2(g.nx[k], g.nz[k])); } }
}

const LEAF = [0x3f6b34, 0x57853a, 0x7aa347, 0x9dbb55], POT = [0xb5603c, 0xa9512f, 0xc97a50, 0x5f7f9c, 0xd9d2c2], TRUNK = [0.46, 0.28, 0.26, 0.2, 0.17];

// a fan of pointed leaves, facing away from the wall (nx, nz)
function leaves(F, x, y, z, nx, nz, S, h, n, thin) {
  const tx = nz, tz = -nx;
  for (let e = 0; e < n; e++) { const g = ihash(h, e + 9), a = ((e + 0.5) / n - 0.5) * (thin ? 1.7 : 3.4) + ((g & 255) / 255 - 0.5) * 0.4, L = S * (0.8 + 0.7 * (((g >> 8) & 255) / 255)), w = L * (thin ? 0.12 : 0.3), c = Math.cos(a), s = Math.sin(a), o = 0.05 + 0.14 * (((g >> 16) & 255) / 255), py = Math.max(0, c);
    const f = (u, v, d) => [x + tx * (s * u + c * v) + nx * d, y + py * u - s * v * 0.6 + (thin ? 0 : 0.04), z + tz * (s * u + c * v) + nz * d]; F.mat(M.PAINT, thin ? LEAF[(g >>> 24) % 3] : LEAF[1 + ((g >>> 24) % 3)], { r: 1.6 }); F.poly([f(0, 0, 0), f(L * 0.55, w, o * 0.6), f(L * 1.25, 0, o), f(L * 0.55, -w, o * 0.6)]); }
}

// Everything green that leans on the houses of a fine tile, built into the static mesh F: tree pits and lime bands, weeds, pots, climbers.
// w is the road field of ground.js: D distance to the road, P <= 0 on pavements, IN inside a house.
function wallGreens(ti, x0, z0, F, w, nearBuildings) {
  const N = 513, H = TS / 2, at = (x, z) => Math.max(0, Math.min(N - 1, Math.round(z))) * N + Math.max(0, Math.min(N - 1, Math.round(x))); const L = (last = { ti, verge: [], shrubs: [] });
  verge(ti, (x, z) => w.D[at(x - x0, z - z0)] > 0.35 && !w.IN[at(x - x0, z - z0)], (x, z, ty, s, yaw) => {
    L.verge.push(x, z, ty, s); const pv = w.P[at(x - x0, z - z0)] <= 0; if (ty === 3) return;
    F.at(x - x0 - H, pv ? 0.15 : 0, z - z0 - H, (m) => { m.rotY(yaw);
      if (pv) { m.mat(M.DIRT, 0xb9a898); m.box(0, 0, 0, 1.0, 0.045, 1.0, { skip: 'b' }); m.mat(M.PAINT, s > 0.9 ? 0xb4654a : 0xb9b3a8, { r: 1.7 }); for (const e of [-0.55, 0.55]) { m.box(e, 0, 0, 0.1, 0.13, 1.2); m.box(0, 0, e, 1.0, 0.13, 0.1); } }
      if (ty !== 4 || s > 0.8) { const r = TRUNK[ty] * s; m.mat(M.PAINT, 0xe9e3d5, { r: 1.8 }); m.cyl(0, 0.02, 0, r * 1.52, r * 1.36, 1.0, 9, { open: true }); m.mat(M.PAINT, 0x9c4a36, { r: 1.8 }); m.cyl(0, 1.0, 0, r * 1.38, r * 1.34, 0.14, 9, { open: true }); } }); });
  let nS = 0, nP = 0, nC = 0, nW = 0;
  nearBuildings(ti, x0, z0, (s, n, X, Z, b, own) => {
    if (!own) return; let ar = 0; for (let k = 0; k < n; k++) { const q = (k + 1) % n; ar += $13.C.vx[s + k] * $13.C.vz[s + q] - $13.C.vx[s + q] * $13.C.vz[s + k]; } const sg = ar > 0 ? 1 : -1, hB = heightOf($13.C.hq[b]);
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n, ax = $13.C.vx[s + k], az = $13.C.vz[s + k], dx = $13.C.vx[s + q] - ax, dz = $13.C.vz[s + q] - az, len = Math.hypot(dx, dz); if (len < 2.6) continue; const ux = dx / len, uz = dz / len, nx = uz * sg, nz = -ux * sg, h = ihash(b * 13 + k, 211), r = (h & 1023) / 1023, r2 = ((h >> 10) & 1023) / 1023, r3 = ((h >> 20) & 1023) / 1023;
      const P = (t, o, y) => [ax + ux * t + nx * o - H, y, az + uz * t + nz * o - H], tm = 0.8 + r2 * (len - 1.6), px = ax + ux * tm + nx * 0.9, pz = az + uz * tm + nz * 0.9; if (px < 1 || pz < 1 || px > TS - 1 || pz > TS - 1) continue; const m = at(px, pz); if (w.IN[m] || w.D[m] < 0.4) continue; const pave = w.P[m] <= 0, y0 = pave ? 0.16 : 0;
      if (!pave && r < 0.2 && nS < 80 && w.D[m] > 1) { nS++; L.shrubs.push(x0 + px, z0 + pz, 5, 0.32 + 0.42 * r3); if (r < 0.07) L.shrubs.push(x0 + px + ux * 1.3, z0 + pz + uz * 1.3, 5, 0.26 + 0.2 * r2); }
      // a row of pots beside a door
      if (r > 0.5 && r < 0.62 && nP < 60 && len > 4) { const c = 2 + ((h >>> 28) & 1); for (let e = 0; e < c; e++) { const p = P(tm + (e - c / 2) * 0.46, 0.32, y0), R = 0.13 + 0.05 * (((h >> (e * 4)) & 3) / 3); nP++; F.mat(M.PAINT, POT[(h >>> (e * 3 + 5)) % 5], { r: 1.7 }); F.at(p[0], p[1], p[2], (o) => o.lathe([[R * 0.72, 0], [R, R * 1.7], [R * 1.12, R * 1.7], [R * 1.12, R * 1.95], [R * 0.9, R * 1.95]], { seg: 7 })); leaves(F, p[0], p[1] + R * 1.8, p[2], nx, nz, 0.24 + 0.1 * e, h + e * 77, 9); } }
      // creeper: a dark painted mass with brighter leaf dabs along its edge, now and then bougainvillea
      if (r > 0.9 && r < 0.925 && nC < 14 && hB > 5 && len > 4) {
        nC++; const top = Math.min(hB - 0.3, 2.6 + r3 * 5), wd = Math.min(len * 0.42, 1.3 + r2 * 1.8), pink = ((h >> 7) & 3) === 0, pts = []; for (let e = 0; e < 13; e++) { const a = (e / 13) * 6.2832, jj = 0.78 + 0.32 * ((ihash(h, e) & 255) / 255), up = Math.sin(a); pts.push([len / 2 + Math.cos(a) * wd * jj * (up < 0 ? 0.45 : 1), top * (0.52 + 0.46 * up * jj)]); } if (sg < 0) pts.reverse();
        F.mat(M.GRASS, 0x9fc79a, { r: 1.6 }); F.poly(pts.map(([t, y]) => P(t, 0.06, Math.max(0, y))));
        for (let e = 0; e < 46; e++) { const g = ihash(h, e + 40), a = ((g & 255) / 255) * 6.2832, rr = 0.55 + 0.5 * (((g >> 8) & 255) / 255), up = Math.sin(a), t = len / 2 + Math.cos(a) * wd * rr * (up < 0 ? 0.45 : 1), y = Math.max(0.1, top * (0.52 + 0.46 * up * rr)), z = 0.13 + 0.12 * ((g >> 17) & 1), S = 0.13 + 0.12 * (((g >> 18) & 255) / 255); F.mat(M.PAINT, pink && up > -0.1 && g & 512 ? 0xd0457f : LEAF[(up > 0.2 ? 1 : 0) + ((g >>> 26) % 3)], { r: 1.6 }); const Q = [P(t - S, z, y), P(t, z - 0.05, y - S * 0.9), P(t + S, z, y + 0.03), P(t, z + 0.05, y + S)]; F.poly(sg > 0 ? Q : Q.reverse()); } }
      // tufts where wall meets ground
      if (r3 < (pave ? 0.1 : 0.42) && nW < 260) for (let e = 0; e < 2; e++) { nW++; const p = P(0.4 + (((h >> (e * 7 + 3)) & 127) / 127) * (len - 0.8), 0.1 + 0.12 * e, y0); leaves(F, p[0], p[1], p[2], nx, nz, 0.16 + 0.12 * r2, h + e * 31, 5, true); } } });
}

function trees(ti, lod, coll) {
  const i = ti % NT, j = Math.floor(ti / NT), x0 = i * TS - HALF, z0 = j * TS - HALF; const N = 128, cs = TS / N; const occ = new Uint8Array(N * N), zone = new Uint8Array(N * N);
  const mark = (x, z, v) => { const a = Math.floor((x - x0) / cs), b = Math.floor((z - z0) / cs); if (a >= 0 && b >= 0 && a < N && b < N) occ[b * N + a] |= v; };
  const fillPoly = (r, fn) => { for (let b = 0; b < N; b++) { const z = z0 + (b + 0.5) * cs, xs = []; for (let q = 0, k = r.length - 1; q < r.length; k = q++) { const p = r[q], w = r[k]; if (p[1] > z !== w[1] > z) xs.push(((w[0] - p[0]) * (z - p[1])) / (w[1] - p[1]) + p[0]); } xs.sort((a, c) => a - c); for (let q = 0; q + 1 < xs.length; q += 2) { const a0 = Math.max(0, Math.ceil((xs[q] - x0) / cs - 0.5)), a1 = Math.min(N - 1, Math.floor((xs[q + 1] - x0) / cs - 0.5)); for (let a = a0; a <= a1; a++) fn(b * N + a); } } };
  for (const pi of $13.C.polyT[ti]) { const p = $13.C.P[pi]; const w = { 0: 1, 4: 2, 5: 3, 7: 1, 1: 9, 2: 9, 3: 4, 6: 9, 8: 9, 9: 5, 10: 9, 11: 9 }[p.type] || 0; fillPoly(p.rs[0], (k) => { if (zone[k] !== 9 || w === 9) zone[k] = w; }); }
  for (let bi = $13.C.bStart[ti]; bi < $13.C.bStart[ti + 1]; bi++) { const s = $13.C.vs[bi], n = $13.C.nv[bi], r = []; for (let k = 0; k < n; k++) { r.push([$13.C.vx[s + k] + x0, $13.C.vz[s + k] + z0]); const q = (k + 1) % n, L = Math.hypot($13.C.vx[s + q] - $13.C.vx[s + k], $13.C.vz[s + q] - $13.C.vz[s + k]); for (let t = 0; t < L; t += 2) mark($13.C.vx[s + k] + x0 + (($13.C.vx[s + q] - $13.C.vx[s + k]) * t) / L, $13.C.vz[s + k] + z0 + (($13.C.vz[s + q] - $13.C.vz[s + k]) * t) / L, 1); } fillPoly(r, (k) => { occ[k] |= 1; }); }
  for (const [cx, cz, cr] of $13.C.clear) if (Math.abs(cx - x0 - 256) < 256 + cr && Math.abs(cz - z0 - 256) < 256 + cr) for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) if (Math.hypot(x0 + (a + 0.5) * cs - cx, z0 + (b + 0.5) * cs - cz) < cr) { occ[b * N + a] |= 1; zone[b * N + a] = 9; }
  for (const k in PLANS) { const A = PLANS[k]; if (Math.abs(A.x - x0 - 256) > 370 || Math.abs(A.z - z0 - 256) > 370) continue; for (const p of A.p) { const r = p.map((q) => [q[0] + A.x, q[1] + A.z]); r.forEach((a, q) => { const b = r[(q + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < L; t += 2) mark(a[0] + ((b[0] - a[0]) * t) / L, a[1] + ((b[1] - a[1]) * t) / L, 1); }); fillPoly(r, (q) => { occ[q] |= 1; }); } }
  for (const d of [0, -1, 1, -NT, NT]) { const sg = $13.C.segs[ti + d]; if (!sg) continue; for (let q = 0; q < sg.length; q += 3) { const l = $13.C.L[sg[q]]; if (l.c === 6) continue; for (let k = sg[q + 1]; k < sg[q + 2]; k++) { const a = l.s + k; const L = Math.hypot($13.C.PX[a + 1] - $13.C.PX[a], $13.C.PZ[a + 1] - $13.C.PZ[a]) || 1, ux = ($13.C.PX[a + 1] - $13.C.PX[a]) / L, uz = ($13.C.PZ[a + 1] - $13.C.PZ[a]) / L; for (let t = 0; t <= L; t += 3) for (let u = -l.w / 2 - 0.4; u <= l.w / 2 + 0.41; u += 2.5) mark($13.C.PX[a] + ux * t - uz * u, $13.C.PZ[a] + uz * t + ux * u, 2); } } }
  const out = []; const free = (x, z, r) => { const a0 = Math.floor((x - r - x0) / cs), a1 = Math.floor((x + r - x0) / cs), b0 = Math.floor((z - r - z0) / cs), b1 = Math.floor((z + r - z0) / cs); for (let b = Math.max(0, b0); b <= Math.min(N - 1, b1); b++) for (let a = Math.max(0, a0); a <= Math.min(N - 1, a1); a++) if (occ[b * N + a]) return false; return true; };
  const lat = 22.5626 - (z0 + 256) / 110744; const add = (x, z, t, s) => out.push(x, z, t, s); const taken = new Set();
  // verge trees
  const mine = last && last.ti === ti ? last : null;
  if (mine) { for (const A of [mine.verge, mine.shrubs]) for (let q = 0; q < A.length; q += 4) add(A[q], A[q + 1], A[q + 2], A[q + 3]); }
  else verge(ti, (x, z) => { const a = Math.floor((x - x0) / cs), b = Math.floor((z - z0) / cs); return !(a >= 0 && b >= 0 && a < N && b < N && occ[b * N + a] & 2); }, add);
  // interior trees on a jittered lattice
  const G = 32, gs = TS / G; for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) for (let rep = 0; rep < 2; rep++) { const h = ihash(ti * 4096 + b * G + a, 77 + rep), x = x0 + (a + ((h & 255) / 255)) * gs, z = z0 + (b + (((h >> 8) & 255) / 255)) * gs, ia = Math.min(N - 1, Math.floor((x - x0) / cs)), ib = Math.min(N - 1, Math.floor((z - z0) / cs)), zn = zone[ib * N + ia]; if (zn === 9 || sdfAt(x, z) > -4) continue; const pr = [0.36, 0.40, 0.95, 0.30, 0.16, 0.03][zn] ?? 0.3; const r = ((h >> 16) & 255) / 255; if (r > pr) continue; const r2 = ((h >> 24) & 255) / 255; const s = 0.55 + 0.65 * r2; if (!free(x, z, zn ? 2.2 : 1.9)) continue; const ty = zn === 0 ? (r2 < 0.24 ? 3 : r2 < 0.62 ? 1 : r2 < 0.80 ? 4 : 0) : zn === 5 ? 5 : r2 < 0.40 ? 0 : r2 < 0.64 ? 1 : r2 < 0.70 ? 2 : r2 < 0.86 ? 4 : 3; add(x, z, ty, s * (zn === 1 ? 1.12 : 1)); }
  return new Float32Array(out);
}

$23 = { noGreens: noGreens, wallGreens: wallGreens, trees: trees }; __reg["src/world/greens.js"] = $23;
}
// ---- src/world/ground.js
{
const HALF = $13.HALF; const ihash = $13.ihash; const sdfAt = $13.sdfAt; const Buf = $13.Buf; const clip = $13.clip; const lineGeo = $13.lineGeo; const TS = $13.TS; const NT = $13.NT; const Mesh = $0.Mesh; const triangulate = $0.triangulate; const M = $3.MAT_IDS; const wallGreens = $23.wallGreens; const noGreens = $23.noGreens;
// Streets, pavements, parks, banks, tracks and flyovers as one layered ground mesh per tile.
// Vertex, 20 bytes: i16 x,y,z (1/32 m, tile-centred), i16 u (1/64 m) | f32 v | u8 class, half width (1/8 m), junction distance (1/4 m), flags | u8 seed, paving angle, clear half width (1/8 m), spare
// Layers share one height here; the ground shader separates them by class so distant views stay stable.
// Classes: 0-5 roads, 6 path, 7 rail, 8 tram, 9 viaduct, 10-11 airfield, 12 canal, 13 asphalt between rounded corners, 14 raised pavement, 15 kerb face,
//          16 weedy skirt along house walls, 20 land, 21 river bank, 22-23 kerb and pavement of the distant tiles, 32+ parks and ponds.
// Road flags: 1 one-way, 2 bridge, 4 lane with side drains, 8 near a main junction, 16 stone or concrete lane.





function gv(G, x, y, z, u, v, c, hw, jd, fl, sd, an = 0, lm = 0) { G.room(1); const k = G.n++, o = k * 10, b = k * 20; G.i16[o] = Math.round(x * 32); G.i16[o + 1] = Math.round(y * 32); G.i16[o + 2] = Math.round(z * 32); G.i16[o + 3] = Math.max(-32767, Math.min(32767, Math.round(u * 64))); G.f32[k * 5 + 2] = v; G.u8[b + 12] = c; G.u8[b + 13] = Math.min(255, Math.round(hw * 8)); G.u8[b + 14] = Math.max(0, Math.min(255, Math.round(jd * 4))); G.u8[b + 15] = fl; G.u8[b + 16] = sd; G.u8[b + 17] = an; G.u8[b + 18] = Math.min(255, Math.round((lm || hw) * 8)); G.u8[b + 19] = 0; return k; }

// one band along a line; u0, u1 and fl may depend on the point. Flat values come from the far end of each piece, so fl(k) describes the piece k-1..k
function strip(G, g, a, b, ox, oz, u0, u1, lift, cls, hw, fl, sd, yAdd, skipJ, lm) {
  let p0 = -1, p1 = -1; const f0 = typeof u0 === 'function', f1 = typeof u1 === 'function', ff = typeof fl === 'function';
  for (let k = a; k <= b; k++) {
    if (skipJ && g.j[k] > 0) { p0 = -1; continue; }
    const U0 = f0 ? u0(k) : u0, U1 = f1 ? u1(k) : u1, F = ff ? fl(k) : fl, y = g.y[k] + lift + (yAdd || 0), L = lm ? lm(k) : hw;
    const q0 = gv(G, g.x[k] + g.nx[k] * U0 - ox, y, g.z[k] + g.nz[k] * U0 - oz, U0, g.v[k], cls, hw, g.jd[k], F, sd, 0, L), q1 = gv(G, g.x[k] + g.nx[k] * U1 - ox, y, g.z[k] + g.nz[k] * U1 - oz, U1, g.v[k], cls, hw, g.jd[k], F, sd, 0, L);
    if (p0 >= 0) { G.tri(p0, q0, q1); G.tri(p1, p0, q1); } p0 = q0; p1 = q1;
  }
}

// ------------------------------------------------------------------ what kind of street is this
const SW = [2.6, 3.2, 2.8, 2.2, 1.3], REACH = [5.4, 5.4, 5.4, 4.8, 2.9]; // pavement width, and how far it may stretch to meet a wall
const oldTown = (x, z) => x > -2600 && x < 1900 && z > -5600 && z < 900;
const planned = (x, z) => (z > 1200 && z < 8200 && Math.abs(x) < 3600) || (x > 2200 && x < 7200 && z > -4600 && z < 700);
function street(l) { // {pv: has a pavement, ln: lane surface flags, kb: kerb paint 0 bare 1 blue-white 2 yellow-white 3 yellow-black}
  if (l.sty) return l.sty; const g = lineGeo(l), hw = l.w / 2, x = g.x[0], z = g.z[0], h = ihash(l.name || l.s, 91), r = (h & 1023) / 1023, r2 = ((h >> 10) & 1023) / 1023; let cl = 0; for (let k = 0; k < g.m; k++) cl += Math.min(12, g.c[k]); cl /= g.m;
  const old = oldTown(x, z); let pv = l.c <= 3; if (l.c === 4) pv = cl > hw + 1.1 && r < (old ? 0.25 : planned(x, z) ? 0.62 : 0.16); if (l.br) pv = false;
  const ln = pv || l.c < 4 ? 0 : 4 | (r2 < (old ? 0.8 : l.c === 5 ? 0.6 : 0.3) ? 16 : 0); const centre = Math.hypot(x + 1300, z + 200) < 900;
  const kb = /College/.test(($13.C.names && $13.C.names[l.name]) || '') ? 1 : l.c <= 2 ? (r < (centre ? 0.6 : 0.2) ? 2 : r > 0.94 ? 3 : 1) : l.c === 3 ? (r < 0.72 ? 1 : r < 0.84 ? 2 : 0) : r < 0.3 ? 1 : 0; return (l.sty = { pv, ln, kb, h });
}
// half width of the surface at point k: narrowed where houses crowd the street, and old lanes paved right up to the walls
function limOf(l, g, k, st) { const hw = l.w / 2; if (l.br || l.c >= 7) return hw; const c = g.c[k] - 0.15; return Math.max(1.1, st.ln & 16 && c > hw && c < hw + 1.7 ? c : Math.min(hw, c)); }
// junctions where at least three arms of real streets (class 0-3) meet: these get crossings, stop lines and dropped kerbs
let arms = null, armsOf = null;
const key = (x, z) => Math.round((x + HALF) * 4) * 140000 + Math.round((z + HALF) * 4);
function mainJ(x, z) { if (armsOf !== $13.C) { armsOf = $13.C; arms = new Map(); for (const l of $13.C.L) if (l.c <= 3 && !l.br) for (let k = 0; k < l.n; k++) if ($13.C.lj[l.s + k] > 0) { const q = key($13.C.PX[l.s + k], $13.C.PZ[l.s + k]); arms.set(q, (arms.get(q) || 0) + (k && k < l.n - 1 ? 2 : 1)); } } return (arms.get(key(x, z)) || 0) >= 3; }

// ------------------------------------------------------------------ road distance field, 1 m grid, near tiles only
const GN = 513, GG = GN * GN; let W = null;
const scratch = () => W || (W = { D: new Float32Array(GG), GX: new Float32Array(GG), GZ: new Float32Array(GG), T: new Float32Array(GG).fill(1e3), TX: new Float32Array(GG), TZ: new Float32Array(GG), D4: new Float32Array(GG), LI: new Int32Array(GG), AN: new Uint8Array(GG), FL: new Uint8Array(GG), B: new Float32Array(GG), IN: new Uint8Array(GG), K: new Float32Array(GG), P: new Float32Array(GG), nv: new Int32Array(GG), ev: new Int32Array(GG * 2), from: new Int32Array(GG * 2), list: new Int32Array(GG) });

// buildings of this tile and those just over its border: fn(first vertex, count, dx, dz) with world = local + dx
function nearBuildings(ti, x0, z0, fn) { const i = ti % NT, j = Math.floor(ti / NT); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (i + di < 0 || j + dj < 0 || i + di >= NT || j + dj >= NT) continue; const t = ti + dj * NT + di, X = di * TS, Z = dj * TS; for (let b = $13.C.bStart[t]; b < $13.C.bStart[t + 1]; b++) { const s = $13.C.vs[b]; if (di || dj) { const x = $13.C.vx[s] + X, z = $13.C.vz[s] + Z; if (x < -45 || z < -45 || x > TS + 45 || z > TS + 45) continue; } fn(s, $13.C.nv[b], X, Z, b, t === ti); } } }

function roadField(ti, x0, z0, shore) {
  const w = scratch(), { D, GX, GZ, T, TX, TZ, D4, LI, AN, FL, B, IN, K, P, list } = w; D.fill(99); D4.fill(99); K.fill(99); B.fill(9); IN.fill(0); FL.fill(0); LI.fill(-1);
  const runs = new Map(), i = ti % NT, j = Math.floor(ti / NT);
  for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (i + di < 0 || j + dj < 0 || i + di >= NT || j + dj >= NT) continue; const sg = $13.C.segs[ti + dj * NT + di]; for (let q = 0; q < sg.length; q += 3) { const c = $13.C.L[sg[q]].c; if (c > 5 && c !== 7 && c !== 8) continue; let r = runs.get(sg[q]); if (!r) runs.set(sg[q], (r = [])); r.push(sg[q + 1], sg[q + 2]); } }
  const drops = [];
  for (const [li, r] of runs) { const l = $13.C.L[li]; if (l.br) continue; const g = lineGeo(l), hw = l.w / 2, st = street(l), rail = l.c >= 7; let nt = 0; const lim = (k) => (rail ? hw + 0.35 : limOf(l, g, k, st)), chord = Math.atan2(g.z[g.m - 1] - g.z[0], g.x[g.m - 1] - g.x[0]); // paving follows the street as a whole unless it really bends
    for (let q = 0; q < r.length; q += 2) for (let k = g.map[r[q]], ke = g.map[r[q + 1]]; k < ke; k++) {
      if (g.y[k] > 0.3 || g.y[k + 1] > 0.3) continue; const ax = g.x[k] - x0, az = g.z[k] - z0, bx = g.x[k + 1] - x0, bz = g.z[k + 1] - z0, h0 = lim(k), h1 = lim(k + 1), R = Math.max(h0, h1) + 7.6;
      if (Math.max(ax, bx) < -R || Math.max(az, bz) < -R || Math.min(ax, bx) > TS + R || Math.min(az, bz) > TS + R) continue; const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, e0 = k === 0, e1 = k + 1 === g.m - 1, pc = Math.ceil(L / 14);
      const own = Math.atan2(uz, ux), an = rail ? 0 : Math.round((((Math.cos(own - chord) > 0.994 ? chord : own) / (Math.PI / 2)) % 1 + 1) * 256) & 255;
      if (l.c <= 3) for (const [on, s, q0] of [[g.j[k], 1, k], [g.j[k + 1], -1, k + 1]]) if (on > 0 && L > on + 5 && mainJ(g.x[q0], g.z[q0])) { const t = s > 0 ? on + 3 : L - on - 3, hh = h0 + (h1 - h0) * (t / L); for (const e of [-1, 1]) drops.push(ax + ux * t - uz * hh * e, az + uz * t + ux * hh * e); }
      for (let c = 0; c < pc; c++) { const t0 = (c / pc) * L, t1 = ((c + 1) / pc) * L, X0 = ax + ux * t0, X1 = ax + ux * t1, Z0 = az + uz * t0, Z1 = az + uz * t1; const i0 = Math.max(0, Math.ceil(Math.min(X0, X1) - R)), i1 = Math.min(GN - 1, Math.floor(Math.max(X0, X1) + R)), j0 = Math.max(0, Math.ceil(Math.min(Z0, Z1) - R)), j1 = Math.min(GN - 1, Math.floor(Math.max(Z0, Z1) + R));
        for (let b = j0; b <= j1; b++) for (let a = i0; a <= i1; a++) { const dx = a - ax, dz = b - az; let t = dx * ux + dz * uz; const out = (t < 0 && e0) || (t > L && e1); t = t < t0 ? t0 : t > t1 ? t1 : t; const ex = dx - ux * t, ez = dz - uz * t, d = Math.sqrt(ex * ex + ez * ez), v = d - h0 - (h1 - h0) * (t / L); if (v > 7.6) continue; const n = b * GN + a; if (out && v < 0.6 && !rail) FL[n] |= 1; if (v >= T[n]) continue; if (T[n] === 1e3) list[nt++] = n; T[n] = v; const m = d > 0.01 ? 1 / d : 0; TX[n] = ex * m; TZ[n] = ez * m; if (st.pv && v < D4[n]) { D4[n] = v; LI[n] = li; AN[n] = an; } } } }
    // smooth minimum with the streets already drawn: only where they meet at an angle, so that corners become round and straight joints stay straight
    for (let q = 0; q < nt; q++) { const n = list[q], b = T[n]; T[n] = 1e3; if (rail) { if (b < K[n]) K[n] = b; continue; } const a = D[n]; let m = a < b ? a : b; if (a < 90) { const dt = GX[n] * TX[n] + GZ[n] * TZ[n], kk = 4.2 * (1 - dt * dt), df = Math.abs(a - b); if (kk > df) { const h = kk - df; m -= (h * h) / (4 * kk); if (h * h > 0.12 * kk && (a < b ? a : b) > -0.9) FL[n] |= 1; } } if (b < a) { GX[n] = TX[n]; GZ[n] = TZ[n]; FL[n] = (FL[n] & 1) | (st.ln ? 2 : 0) | (st.ln & 16 ? 4 : 0); } D[n] = m; }
  }
  // distance to walls (negative inside), only where a pavement may lie
  const xs = []; nearBuildings(ti, x0, z0, (s, n, X, Z) => { let mx = -1e9, mn = 1e9; for (let k = 0; k < n; k++) { const az = $13.C.vz[s + k] + Z, ax = $13.C.vx[s + k] + X, q = k + 1 < n ? k + 1 : 0, bx = $13.C.vx[s + q] + X, bz = $13.C.vz[s + q] + Z; if (az > mx) mx = az; if (az < mn) mn = az; const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, R = 5; const i0 = Math.max(0, Math.ceil(Math.min(ax, bx) - R)), i1 = Math.min(GN - 1, Math.floor(Math.max(ax, bx) + R)), j0 = Math.max(0, Math.ceil(Math.min(az, bz) - R)), j1 = Math.min(GN - 1, Math.floor(Math.max(az, bz) + R)); for (let b = j0; b <= j1; b++) for (let a = i0, m = b * GN + i0; a <= i1; a++, m++) { if (D4[m] > 7.6) continue; let t = ((a - ax) * dx + (b - az) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = a - ax - dx * t, ez = b - az - dz * t, d = ex * ex + ez * ez; if (d < B[m] * B[m]) B[m] = Math.sqrt(d); } }
    for (let b = Math.max(0, Math.ceil(mn)); b <= Math.min(GN - 1, mx); b++) { xs.length = 0; for (let k = 0, q = n - 1; k < n; q = k++) { const az = $13.C.vz[s + k] + Z, bz = $13.C.vz[s + q] + Z; if (az > b !== bz > b) xs.push((($13.C.vx[s + q] - $13.C.vx[s + k]) * (b - az)) / (bz - az) + $13.C.vx[s + k] + X); } xs.sort((a, c) => a - c); for (let q = 0; q + 1 < xs.length; q += 2) for (let a = Math.max(0, Math.ceil(xs[q])), e = Math.min(GN - 1, Math.floor(xs[q + 1])); a <= e; a++) IN[b * GN + a] = 1; } });
  // pavement function: inside where P <= 0
  for (let n = 0; n < GG; n++) { const d4 = D4[n]; if (d4 > 7.6) { P[n] = 9; continue; } if (IN[n]) B[n] = -B[n]; const c = $13.C.L[LI[n]].c, b = B[n]; let f = Math.min(d4 - SW[c], d4 + b - REACH[c]); if (b < 0) f = Math.max(f, -b - 1.3); f = Math.max(f, -D[n], -K[n]); if (shore) f = Math.max(f, sdfAt(x0 + (n % GN), z0 + Math.floor(n / GN)) + 1.5); P[n] = f; }
  return { w, drops };
}

// marching squares over the field: pavement top, kerb faces with a running length for the painted stones, asphalt behind rounded corners
function pavements(G, w, drops, out) {
  const { D, D4, LI, AN, FL, B, P, nv, ev, from } = w, H = TS / 2; nv.fill(-1); ev.fill(-1); from.fill(-1); const Y = 0.15; const sA = [], sB = [], eD = [];
  const low = (x, z) => { let m = 9; for (let q = 0; q < drops.length; q += 2) { const a = drops[q] - x, b = drops[q + 1] - z, d = a * a + b * b; if (d < m) m = d; } return m >= 6.5 ? 1 : Math.max(0, Math.min(1, (Math.sqrt(m) - 1.35) / 0.9)); };
  const sty = (n) => { const l = $13.C.L[LI[n] < 0 ? 0 : LI[n]], s = street(l); return [l.c, s.kb, s.h & 255]; };
  const node = (n) => { if (nv[n] >= 0) return nv[n]; const i = n % GN, j = (n - i) / GN, s = sty(n); return (nv[n] = gv(G, i - H, Y, j - H, Math.max(0, D[n]), B[n], 14, s[0], 0, s[1], s[2], AN[n])); };
  const edge = (n0, n1) => { const vert = n1 - n0 === GN || n0 - n1 === GN, a = Math.min(n0, n1), b = Math.max(n0, n1), k = vert ? GG + a : a; if (ev[k] >= 0) return k; let t = P[a] / (P[a] - P[b]); const da = D[a], db = D[b]; let kerb = Math.abs(da + (db - da) * t) < 0.3; if (kerb && da <= 0 !== db <= 0) t = da / (da - db); t = Math.max(0.02, Math.min(0.98, t)); const i = a % GN, j = (a - i) / GN, x = i + (vert ? 0 : t), z = j + (vert ? t : 0), s = sty(P[a] < P[b] ? a : b); ev[k] = gv(G, x - H, kerb ? 0.03 + (Y - 0.03) * low(x, z) : Y, z - H, Math.max(0, da + (db - da) * t), B[a] + (B[b] - B[a]) * t, 14, s[0], 0, s[1], s[2], AN[a]); eD[k] = kerb ? 1 : 0; return k; };
  const N4 = [0, 0, 0, 0], id = [], cut = [];
  for (let j = 0; j < GN - 1; j++) for (let i = 0; i < GN - 1; i++) { const n = j * GN + i; if (D4[n] < 9 || D4[n + GN + 1] < 9) { N4[0] = n; N4[1] = n + 1; N4[2] = n + GN + 1; N4[3] = n + GN; const m = (P[n] <= 0 ? 1 : 0) + (P[n + 1] <= 0 ? 1 : 0) + (P[n + GN + 1] <= 0 ? 1 : 0) + (P[n + GN] <= 0 ? 1 : 0); if (m === 4) { const a = node(n), b = node(n + 1), c = node(n + GN + 1), d = node(n + GN); G.tri(a, c, b); G.tri(a, d, c); } else if (m) { id.length = 0; cut.length = 0; for (let k = 0; k < 4; k++) { const p = N4[k], q = N4[(k + 1) & 3]; if (P[p] <= 0) { id.push(node(p)); cut.push(-1); } if (P[p] <= 0 !== P[q] <= 0) { const e = edge(p, q); id.push(ev[e]); cut.push(e); } } for (let k = 2; k < id.length; k++) G.tri(id[0], id[k], id[k - 1]); for (let k = 0; k < id.length; k++) { const a = cut[k], b = cut[(k + 1) % id.length]; if (a >= 0 && b >= 0 && a !== b) { from[a] = sA.length; sA.push(a); sB.push(b); } } } }
    if (FL[n] & 1 || FL[n + 1] & 1 || FL[n + GN] & 1 || FL[n + GN + 1] & 1) { const q = [n, n + 1, n + GN + 1, n + GN], f = 1 | (FL[n] & 2 ? 4 : 0) | (FL[n] & 4 ? 16 : 0), pv = []; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) & 3], ia = a % GN, ja = (a - ia) / GN, ib = b % GN, jb = (b - ib) / GN; if (D[a] <= 0.05) pv.push(gv(G, ia - H, 0, ja - H, 0, 0, 13, 4, 0, f, 90)); if (D[a] <= 0.05 !== D[b] <= 0.05) { const t = (D[a] - 0.05) / (D[a] - D[b]); pv.push(gv(G, ia + (ib - ia) * t - H, 0, ja + (jb - ja) * t - H, 0, 0, 13, 4, 0, f, 90)); } } for (let k = 2; k < pv.length; k++) G.tri(pv[0], pv[k], pv[k - 1]); } }
  // kerb faces, walked end to end so that the painted blocks run on without a break
  const done = new Uint8Array(sA.length), into = new Set(sB); const pos = (e, o) => { const k = ev[e] * 10; return G.i16[k + o] / 32; };
  const walk = (s0) => { let s = s0, L = 0, pb = -1, pt = -1; while (s >= 0 && !done[s]) { done[s] = 1; const a = sA[s], b = sB[s], va = ev[a] * 20, kerb = eD[a] && eD[b]; const hw = kerb ? G.u8[va + 15] / 8 : 0, sd = G.u8[va + 16], mk = (e, v) => { const x = pos(e, 0), y = pos(e, 1), z = pos(e, 2); pb = gv(G, x, -0.06, z, 0, v, 15, hw, 0, 0, sd); pt = gv(G, x, y, z, y, v, 15, hw, 0, 0, sd); }; if (pb < 0) mk(a, L); const ab = pb, at = pt; L += Math.hypot(pos(b, 0) - pos(a, 0), pos(b, 2) - pos(a, 2)); mk(b, L); G.tri(ab, pt, pb); G.tri(ab, at, pt); s = from[b]; } };
  for (let s = 0; s < sA.length; s++) if (!into.has(sA[s])) walk(s); for (let s = 0; s < sA.length; s++) if (!done[s]) walk(s);
  // walkable heights in centimetres for the collision world
  const d = new Uint8Array(GG); for (let n = 0; n < GG; n++) if (P[n] <= 0) d[n] = D[n] < 1.3 && drops.length ? Math.round(5 + 10 * low(n % GN, Math.floor(n / GN))) : 15; out.gh = { n: GN, d };
}

// a 1.3 m band along every house wall that stands on open land: damp plaster dust, weeds and moss in the shader
function skirts(G, ti, w) { const { P, D } = w, H = TS / 2, R = 1.3; nearBuildings(ti, 0, 0, (s, n, X, Z, b, own) => { if (!own) return; let ar = 0; for (let k = 0; k < n; k++) { const q = (k + 1) % n; ar += $13.C.vx[s + k] * $13.C.vz[s + q] - $13.C.vx[s + q] * $13.C.vz[s + k]; } const sg = ar > 0 ? 1 : -1; const nr = (k) => { const q = (k + 1) % n, dx = $13.C.vx[s + q] - $13.C.vx[s + k], dz = $13.C.vz[s + q] - $13.C.vz[s + k], L = Math.hypot(dx, dz) || 1; return [(dz / L) * sg, (-dx / L) * sg, L]; }; let v = 0, a = nr(n - 1), sd = ihash(b, 7) & 255, p0 = -1, p1 = -1, open = false;
  for (let k = 0; k <= n; k++) { const q = k % n, c = nr(q), kk = Math.max(0.45, 1 + a[0] * c[0] + a[1] * c[1]), mx = ((a[0] + c[0]) / kk) * R, mz = ((a[1] + c[1]) / kk) * R, x = $13.C.vx[s + q], z = $13.C.vz[s + q]; if (k) { const xm = (x + $13.C.vx[s + k - 1]) / 2 + a[0], zm = (z + $13.C.vz[s + k - 1]) / 2 + a[1], m = Math.round(zm) * GN + Math.round(xm); open = xm > 0 && zm > 0 && xm < TS && zm < TS && P[m] > 0 && D[m] > 0; } const q0 = gv(G, x - H, 0, z - H, 0, v, 16, 0, 0, 0, sd), q1 = gv(G, x + mx - H, 0, z + mz - H, R, v, 16, 0, 0, 0, sd); if (k && open) { G.tri(p0, q0, q1); G.tri(p1, p0, q1); } p0 = q0; p1 = q1; v += c[2]; a = c; } }); }


// ------------------------------------------------------------------ one tile. lod 3 is the fine one: raised pavements, wires, greenery at the walls
function ground(ti, lod) {
  const xd = lod === 3; if (xd) lod = 0;
  const G = new Buf(20, xd ? 65536 : 8192), i = ti % NT, j = Math.floor(ti / NT), x0 = i * TS - HALF, z0 = j * TS - HALF, ox = x0 + TS / 2, oz = z0 + TS / 2; const out = { ranges: {} };
  // base land, cut at the river bank
  let mn = 1e9, mx = -1e9; const N = 64, st = TS / N; const S = new Float32Array((N + 1) * (N + 1)); for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) { const s = sdfAt(x0 + a * st, z0 + b * st); S[b * (N + 1) + a] = s; if (s < mn) mn = s; if (s > mx) mx = s; }
  const base = (x, z, y = 0, c = 20) => gv(G, x - ox, y, z - oz, 0, 0, c, 0, 255, 0, 0); out.shore = 0;
  if (mx <= 0) { const q = [base(x0, z0), base(x0 + TS, z0), base(x0 + TS, z0 + TS), base(x0, z0 + TS)]; G.tri(q[0], q[2], q[1]); G.tri(q[0], q[3], q[2]); }
  else if (mn < 0) { out.shore = 1; for (let b = 0; b < N; b++) { let run = -1; for (let a = 0; a <= N; a++) { const c = a < N ? [S[b * (N + 1) + a], S[b * (N + 1) + a + 1], S[(b + 1) * (N + 1) + a + 1], S[(b + 1) * (N + 1) + a]] : null; const all = c && c.every((q) => q <= 0); if (all) { if (run < 0) run = a; continue; } if (run >= 0) { const xa = x0 + run * st, xb = x0 + a * st, za = z0 + b * st, zb = za + st; const q = [base(xa, za), base(xb, za), base(xb, zb), base(xa, zb)]; G.tri(q[0], q[2], q[1]); G.tri(q[0], q[3], q[2]); run = -1; } if (!c || c.every((q) => q > 0)) continue;
    const P = [[x0 + a * st, z0 + b * st], [x0 + (a + 1) * st, z0 + b * st], [x0 + (a + 1) * st, z0 + (b + 1) * st], [x0 + a * st, z0 + (b + 1) * st]], pg = [], cut = []; for (let k = 0; k < 4; k++) { const p = P[k], q = P[(k + 1) % 4], u = c[k], w = c[(k + 1) % 4]; if (u <= 0) pg.push(p); if (u <= 0 !== w <= 0) { const t = u / (u - w); const e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; pg.push(e); cut.push(e); e.c = 1; } }
    const id = pg.map((p) => base(p[0], p[1])); for (let k = 2; k < id.length; k++) G.tri(id[0], id[k], id[k - 1]);
    for (let k = 0; k < pg.length; k++) { const e = pg[k], f = pg[(k + 1) % pg.length]; if (e.c && f.c) { let nx = f[1] - e[1], nz = -(f[0] - e[0]); const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const q = [gv(G, e[0] - ox, 0, e[1] - oz, 0, 0, 21, 0, 255, 0, 0), gv(G, f[0] - ox, 0, f[1] - oz, 0, 0, 21, 0, 255, 0, 0), gv(G, f[0] + nx * 5.5 - ox, -5.2, f[1] + nz * 5.5 - oz, 0, 5.2, 21, 0, 255, 0, 0), gv(G, e[0] + nx * 5.5 - ox, -5.2, e[1] + nz * 5.5 - oz, 0, 5.2, 21, 0, 255, 0, 0)]; G.tri(q[0], q[1], q[2]); G.tri(q[0], q[2], q[3]); } } } } }
  out.water = mx > 0 ? 1 : 0;
  // park, pond, field polygons clipped to the tile
  const ORD = [5, 9, 8, 4, 0, 7, 3, 11, 10, 6, 1, 2]; const pl = $13.C.polyT[ti].map((q) => $13.C.P[q]).filter((p) => lod < 2 || (p.bb[2] - p.bb[0]) * (p.bb[3] - p.bb[1]) > 9000).sort((a, b) => ORD.indexOf(a.type) - ORD.indexOf(b.type));
  for (const p of pl) { let r = p.rs[0]; if (p.bb[0] < x0) r = clip(r, 0, x0, 1); if (p.bb[2] > x0 + TS) r = clip(r, 0, x0 + TS, -1); if (p.bb[1] < z0) r = clip(r, 1, z0, 1); if (p.bb[3] > z0 + TS) r = clip(r, 1, z0 + TS, -1); if (r.length < 3) continue; const inn = p.rs.slice(1).filter((h) => h.every((q) => q[0] > x0 && q[0] < x0 + TS && q[1] > z0 && q[1] < z0 + TS)); const { v, t } = triangulate(r, inn.length ? inn : null); const id = v.map((q) => gv(G, q[0] - ox, 0, q[1] - oz, 0, 0, 32 + p.type, 0, 255, 0, 0)); for (let k = 0; k < t.length; k += 3) G.tri(id[t[k]], id[t[k + 2]], id[t[k + 1]]); }
  // roads and rails
  const sg = $13.C.segs[ti], F = new Mesh(); out.lamps = []; out.kerb = 0;
  const onRoad = (x, z, self, m) => { for (let q = 0; q < sg.length; q += 3) { if (sg[q] === self) continue; const l = $13.C.L[sg[q]]; if (l.c > 4 && l.c !== 7 && l.c !== 8) continue; const h = l.w / 2 + m; for (let k = sg[q + 1]; k < sg[q + 2]; k++) { const a = l.s + k, ax = $13.C.PX[a], az = $13.C.PZ[a], dx = $13.C.PX[a + 1] - ax, dz = $13.C.PZ[a + 1] - az; if (Math.min(ax, ax + dx) - h > x || Math.max(ax, ax + dx) + h < x || Math.min(az, az + dz) - h > z || Math.max(az, az + dz) + h < z) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < h) return true; } } return false; };
  for (let q = 0; q < sg.length; q += 3) { const l = $13.C.L[sg[q]]; if (lod === 2 && !(l.c <= 3 || l.c === 7 || l.c === 9 || l.c === 10 || l.c === 11 || (l.c === 12 && l.w > 6))) continue; if (lod === 1 && l.c === 6) continue; if ((l.c === 12 && l.w < 0.5) || l.c === 9) continue;
    const g = lineGeo(l), a = g.map[sg[q + 1]], b = g.map[sg[q + 2]], hw = l.w / 2, sd = ihash(sg[q], 5) & 255, fl = (l.one ? 1 : 0) | (l.br ? 2 : 0) | (l.c >= 4 && l.c <= 5 ? street(l).ln : 0);
    const st = l.c <= 5 ? street(l) : { ln: 0 }, lim = (k) => limOf(l, g, k, st), main = (k) => l.c <= 3 && g.j[k] > 0 && mainJ(g.x[k], g.z[k]);
    if (!xd && l.c <= 4 && !l.br && lod < 2 && street(l).pv) { // pavements with kerbs, narrowed where buildings crowd the street
      const sw = [2.6, 3.2, 2.8, 2.2, 1.25][l.c]; for (const sgn of [-1, 1]) { if (l.one && l.c <= 1 && sgn > 0) { /* median side */ } const ow = (k) => Math.min(lim(k) + sw, Math.max(lim(k) + 0.05, g.c[k] + 0.4)); if (lod === 0) { const Y = 0.15; const i0 = (k) => sgn * lim(k), i1 = (k) => sgn * ow(k); let pr = null; for (let k = a; k <= b; k++) { if (g.jd[k] <= 0.01) { pr = null; continue; } const u0 = i0(k), u1 = i1(k), y = g.y[k]; const X0 = g.x[k] + g.nx[k] * u0 - ox, Z0 = g.z[k] + g.nz[k] * u0 - oz, X1 = g.x[k] + g.nx[k] * u1 - ox, Z1 = g.z[k] + g.nz[k] * u1 - oz; const cur = [gv(G, X0, y, Z0, 0, g.v[k], 22, hw, g.jd[k], fl, sd), gv(G, X0, y + Y, Z0, 0.15, g.v[k], 22, hw, g.jd[k], fl, sd), gv(G, X0, y + Y, Z0, 0, g.v[k], 23, sw, g.jd[k], fl, sd), gv(G, X1, y + Y, Z1, Math.abs(u1 - u0), g.v[k], 23, sw, g.jd[k], fl, sd)]; if (pr) { if (sgn > 0) { G.tri(pr[0], cur[1], cur[0]); G.tri(pr[0], pr[1], cur[1]); G.tri(pr[2], cur[3], cur[2]); G.tri(pr[2], pr[3], cur[3]); } else { G.tri(pr[0], cur[0], cur[1]); G.tri(pr[0], cur[1], pr[1]); G.tri(pr[2], cur[2], cur[3]); G.tri(pr[2], cur[3], pr[3]); } } pr = cur; } } else strip(G, g, a, b, ox, oz, sgn > 0 ? (k) => lim(k) : (k) => -ow(k), sgn > 0 ? ow : (k) => -lim(k), 0, 23, sw, fl, sd, 0, true); } }
    strip(G, g, a, b, ox, oz, (k) => -lim(k), lim, 0, l.c, hw, l.c <= 3 ? (k) => fl | (main(k) || (k > 0 && main(k - 1)) ? 8 : 0) : fl, sd, 0, false, lim);
    if (l.br && l.c < 6) flyover(F, g, a, b, ox, oz, hw, lod, l); if (l.c === 7) { if (l.br) flyover(F, g, a, b, ox, oz, hw + 0.4, lod, l); else embank(F, g, a, b, ox, oz, hw + 0.7); }
    // round caps where roads meet keep junction corners closed (the fine tiles fill them from the distance field)
    if (!xd && lod < 2 && l.c <= 5 && !l.br) for (const k of [a, b]) if (g.j[k] > 0) { const r = Math.min(lim(k), 9), y = g.y[k]; const c0 = gv(G, g.x[k] - ox, y, g.z[k] - oz, 0, g.v[k], l.c, hw, 0, fl, sd); let pv = -1; for (let t = 0; t <= 10; t++) { const an = (t / 10) * 6.28318, id = gv(G, g.x[k] + Math.cos(an) * r - ox, y, g.z[k] + Math.sin(an) * r - oz, 0, g.v[k], l.c, hw, 0, fl, sd); if (pv >= 0) G.tri(c0, id, pv); pv = id; } }
    if (l.c <= 5 && lod < 2) { const sp = [32, 30, 30, 30, 34, 38][l.c]; const s0 = Math.ceil(g.v[a] / sp), s1 = Math.floor(g.v[b] / sp); for (let t = s0; t <= s1; t++) { const d = t * sp; if (d >= g.v[b]) break; let k = a; while (k < b - 1 && g.v[k + 1] < d) k++; const f = (d - g.v[k]) / Math.max(0.01, g.v[k + 1] - g.v[k]); const side = l.c <= 2 && !l.one ? [-1, 1] : [t & 1 ? 1 : -1]; for (const sgn of side) { const cl = Math.min(g.c[k], g.c[k + 1]); const o = sgn * (l.br ? hw + 0.25 : Math.min(lim(k) + 0.45, cl + 0.2)); const nx = g.nx[k] + (g.nx[k + 1] - g.nx[k]) * f, nz = g.nz[k] + (g.nz[k + 1] - g.nz[k]) * f; const X = g.x[k] + (g.x[k + 1] - g.x[k]) * f + nx * o, Z = g.z[k] + (g.z[k + 1] - g.z[k]) * f + nz * o; if (!l.br && (sdfAt(X, Z) > -2 || onRoad(X, Z, sg[q], 0.3))) continue; out.lamps.push(X, g.y[k] + (g.y[k + 1] - g.y[k]) * f, Z, Math.atan2(-nz * sgn, -nx * sgn), l.c, l.w); } } } }
  noGreens();
  if (xd) {
    const { w, drops } = roadField(ti, x0, z0, mx > -6); pavements(G, w, drops, out); skirts(G, ti, w); wallGreens(ti, x0, z0, F, w, nearBuildings);
    wires(F, out.lamps, sg, ti, ox, oz, x0, z0);
  }
  out.stalls = []; // stalls, shelters and hoardings now belong to street/
  if (F.count) out.fly = F.build(); const o = G.out(); out.vb = o.vb; out.ib = o.ib; out.n = o.n; out.lamps = new Float32Array(out.lamps); return out;
}

// cables: one heavy bundle and a few thin lines from pole to pole, a service drop from each pole to the nearest wall, and the tram's contact wire
function wires(F, La, sg, ti, ox, oz, x0, z0) {
  const wire = (a, b, sag, n = 6, th = 0.014) => { let p = null; for (let i = 0; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t - ox, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t - oz]; if (p) F.beam(p, q, th, th); p = q; } };
  F.mat(M.PAINT, 0x23222e, { r: 1.6 }); const poles = []; for (let i = 0; i < La.length; i += 6) if (La[i + 4] >= 4 && La[i + 1] < 0.1) poles.push([La[i], La[i + 2], 1e9, 0, 0, 0]);
  for (let i = 0; i + 11 < La.length; i += 6) { if (La[i + 4] < 4 || La[i + 10] < 4 || La[i + 1] > 0.1) continue; const d = Math.hypot(La[i + 6] - La[i], La[i + 8] - La[i + 2]); if (d > 52 || d < 8) continue; const h = ihash(Math.round(La[i] * 4), Math.round(La[i + 2] * 4)); wire([La[i], 6.35, La[i + 2]], [La[i + 6], 6.35, La[i + 8]], 0.55 + (h & 3) * 0.12, 7, 0.045); for (let w = 0; w < 1 + ((h >> 3) & 1) + ((h >> 6) & 1); w++) wire([La[i] + (w - 0.7) * 0.4, 6.95, La[i + 2]], [La[i + 6] + (w - 0.7) * 0.4, 6.95, La[i + 8]], 0.3 + ((h >> (w * 3 + 8)) & 7) * 0.05); }
  nearBuildings(ti, x0, z0, (s, n, X, Z, b) => { const vx = $13.C.vx[s] + X + x0, vz = $13.C.vz[s] + Z + z0; for (const p of poles) { if (Math.abs(vx - p[0]) > 30 || Math.abs(vz - p[1]) > 30) continue; for (let k = 0; k < n; k++) { const q = (k + 1) % n, ax = $13.C.vx[s + k] + X + x0, az = $13.C.vz[s + k] + Z + z0, dx = $13.C.vx[s + q] + X + x0 - ax, dz = $13.C.vz[s + q] + Z + z0 - az, t = Math.max(0.1, Math.min(0.9, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - p[0], az + dz * t - p[1]); if (d < p[2] && d > 1.5) { p[2] = d; p[3] = ax + dx * t; p[4] = az + dz * t; p[5] = $13.C.hq[b] < 200 ? $13.C.hq[b] / 2 : 100; } } } });
  for (const p of poles) if (p[2] < 11) wire([p[0], 6.5, p[1]], [p[3], Math.min(p[5] - 0.4, 5.2), p[4]], 0.25, 4);
  for (let q = 0; q < sg.length; q += 3) { const l = $13.C.L[sg[q]]; if (l.c !== 8) continue; const g = lineGeo(l), a = g.map[sg[q + 1]], b = g.map[sg[q + 2]]; for (let k = a; k < b; k++) wire([g.x[k], 5.35, g.z[k]], [g.x[k + 1], 5.35, g.z[k + 1]], 0.05, 2, 0.02); }
}

const inCorr = (x, z) => $13.C.corr.some(([ax, az, bx, bz, w]) => { const dx = bx - ax, dz = bz - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz); return t > -0.01 && t < 1.01 && Math.hypot(x - ax - dx * t, z - az - dz * t) < w; });
function flyover(F, g, a, b, ox, oz, hw, lod, l) {
  for (let k = a; k < b; k++) { const y0 = g.y[k], y1 = g.y[k + 1]; if (y0 < 0.35 && y1 < 0.35) continue; const P = (q, u, dy) => [g.x[q] + g.nx[q] * u - ox, g.y[q] + dy, g.z[q] + g.nz[q] * u - oz]; const th = 1.35; F.mat(M.CONCRETE, 0xb9b4a8); const hb = 0.95;
    for (const s of [-1, 1]) { const o = s * (hw + 0.28), i = s * hw; const f = (A) => F.poly(s > 0 ? A.slice().reverse() : A); f([P(k, o, -th), P(k + 1, o, -th), P(k + 1, o, 0.05), P(k, o, 0.05)]); F.mat(M.PAINT, 0xe8e4d6, { r: 1.5 }); f([P(k, o, 0.05), P(k + 1, o, 0.05), P(k + 1, o, hb), P(k, o, hb)]); f([P(k, i, hb), P(k + 1, i, hb), P(k + 1, i, 0.02), P(k, i, 0.02)].map((p) => p)); f([P(k, o, hb), P(k + 1, o, hb), P(k + 1, i, hb), P(k, i, hb)]); F.mat(M.CONCRETE, 0xb9b4a8); }
    F.poly([P(k, -hw - 0.28, -th), P(k + 1, -hw - 0.28, -th), P(k + 1, hw + 0.28, -th), P(k, hw + 0.28, -th)], 0.55);
    if (lod < 2) { const sp = 28; const t = Math.ceil(g.v[k] / sp) * sp; if (t < g.v[k + 1]) { const f = (t - g.v[k]) / (g.v[k + 1] - g.v[k]), x = g.x[k] + (g.x[k + 1] - g.x[k]) * f, z = g.z[k] + (g.z[k + 1] - g.z[k]) * f, y = y0 + (y1 - y0) * f - th; if (y > 1.8 && !inCorr(x, z)) { const an = Math.atan2(g.nz[k], g.nx[k]); const base = sdfAt(x, z) > 0 ? -5 : 0; F.at(x - ox, 0, z - oz, (m) => { m.rotY(-an); m.mat(M.CONCRETE, 0xaaa598); const cw = Math.min(hw * 1.75, 12); m.poly([[-cw / 2, y, 0.9], [cw / 2, y, 0.9], [cw / 2, y - 0.7, 0.9], [1.0, y - 1.5, 0.9], [-1.0, y - 1.5, 0.9], [-cw / 2, y - 0.7, 0.9]].reverse()); m.poly([[-cw / 2, y, -0.9], [cw / 2, y, -0.9], [cw / 2, y - 0.7, -0.9], [1.0, y - 1.5, -0.9], [-1.0, y - 1.5, -0.9], [-cw / 2, y - 0.7, -0.9]]); m.box(0, y - 0.72, 0, cw, 0.72, 1.8, { skip: 'sn' }); m.cyl(0, base, 0, 0.95, 0.95, y - 1.3 - base, 14, { open: true }); m.mat(M.PAINT, 0x2f6fb0, { r: 1.4 }); m.cyl(0, 0.05, 0, 0.99, 0.99, 1.3, 14, { open: true }); }); } } }
  }
}
// earth bank under raised railway: grass slope where there is room, brick wall where houses crowd it
function embank(F, g, a, b, ox, oz, hw) {
  for (let k = a; k < b; k++) { const y0 = g.y[k], y1 = g.y[k + 1]; if (y0 < 0.25 && y1 < 0.25) continue;
    for (const s of [-1, 1]) { const run = (q) => Math.max(0.25, Math.min(g.y[q] * 1.5, g.c[q] - hw - 0.4)), P = (q, u, y) => [g.x[q] + g.nx[q] * u * s - ox, y, g.z[q] + g.nz[q] * u * s - oz]; const wall = run(k) < y0 * 0.7 || run(k + 1) < y1 * 0.7; F.mat(wall ? M.BRICK : M.GRASS, wall ? 0xc9b8a4 : 0xe6ecd2); const q = [P(k, hw, y0 + 0.02), P(k + 1, hw, y1 + 0.02), P(k + 1, hw + run(k + 1), -0.05), P(k, hw + run(k), -0.05)]; F.poly(s > 0 ? q : q.reverse()); F.mat(M.BALLAST, 0xd8d2c8); const t = [P(k, hw - 0.9, y0 + 0.03), P(k + 1, hw - 0.9, y1 + 0.03), P(k + 1, hw, y1 + 0.02), P(k, hw, y0 + 0.02)]; F.poly(s > 0 ? t : t.reverse()); } } }
function viaduct(F, g, a, b, ox, oz, lod) { for (let k = a; k < b; k++) { const P = (q, u, dy) => [g.x[q] + g.nx[q] * u - ox, g.y[q] + dy, g.z[q] + g.nz[q] * u - oz]; F.mat(M.CONCRETE, 0xc4c0b4); const pr = [[-2.6, 1.1], [-2.6, -0.2], [-1.3, -1.7], [1.3, -1.7], [2.6, -0.2], [2.6, 1.1], [2.4, 1.1], [2.4, 0], [-2.4, 0], [-2.4, 1.1]]; for (let q = 0; q < pr.length; q++) { const [u0, h0] = pr[q], [u1, h1] = pr[(q + 1) % pr.length]; F.poly([P(k, u0, h0), P(k + 1, u0, h0), P(k + 1, u1, h1), P(k, u1, h1)]); } if (lod < 2) { const sp = 27; for (let t = Math.ceil(g.v[k] / sp) * sp; t < g.v[k + 1]; t += sp) { const f = (t - g.v[k]) / (g.v[k + 1] - g.v[k]), x = g.x[k] + (g.x[k + 1] - g.x[k]) * f, z = g.z[k] + (g.z[k + 1] - g.z[k]) * f; F.cyl(x - ox, 0, z - oz, 0.9, 0.9, g.y[k] - 1.6, 14, { open: true }); } } } }

$24 = { gv: gv, strip: strip, SW: SW, REACH: REACH, street: street, limOf: limOf, ground: ground, inCorr: inCorr, flyover: flyover, embank: embank, viaduct: viaduct }; __reg["src/world/ground.js"] = $24;
}
// ---- src/world/landmarks/kit.js
{
const Mesh = $0.Mesh; const M = $3.MAT_IDS;
// Architectural vocabulary shared by the landmark models.



const TAU = Math.PI * 2, D2R = Math.PI / 180;

// Runs fn(width) on the four sides of a w x d block with the wall plane at z = 0 facing out
function sides(m, w, d, fn) { const T = [[0, d / 2, 0, w], [w / 2, 0, Math.PI / 2, d], [0, -d / 2, Math.PI, w], [-w / 2, 0, -Math.PI / 2, d]]; T.forEach(([x, z, a, L], i) => { m.push().move(x, 0, z).rotY(a); fn(L, i); m.pop(); }); }
function cornice(m, w, d, y, h = 0.9, out = 0.7) { m.box(0, y, 0, w + out * 0.7, h * 0.35, d + out * 0.7); m.box(0, y + h * 0.35, 0, w + out * 1.5, h * 0.3, d + out * 1.5); m.box(0, y + h * 0.65, 0, w + out * 2, h * 0.35, d + out * 2); }
function column(m, x, y, z, r, h, seg = 12, plain) { const b = r * 1.35; m.lathe(plain ? [[b, 0], [b, r * 0.5], [r, r * 0.8], [r * 0.86, h - r * 1.2], [b, h - r * 0.7], [b, h]] : [[b, 0], [b, r * 0.45], [r * 1.2, r * 0.6], [r * 1.18, r * 0.85], [r, r * 1.05], [r * 0.97, h * 0.4], [r * 0.84, h - r * 2.1], [r * 0.95, h - r * 1.95], [r * 0.95, h - r * 1.75], [r * 1.35, h - r * 0.7], [r * 1.35, h - r * 0.45]], { x, y, z, seg, crease: 50 }); m.box(x, y + h - r * 0.5, z, r * 2.9, r * 0.5, r * 2.9); }
function balustrade(m, a, b, y, h = 1.05, sp = 0.62) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.4) return; const ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); m.push().move(a[0], y, a[1]).rotY(ang); m.box(L / 2, h - 0.16, 0, L, 0.16, 0.34); m.box(L / 2, 0, 0, L, 0.14, 0.36); const n = Math.max(1, Math.floor(L / sp)); for (let i = 0; i < n; i++) m.box(((i + 0.5) * L) / n, 0.14, 0, 0.16, h - 0.3, 0.16, { skip: 'tb' }); const p = Math.max(1, Math.round(L / 6)); for (let i = 0; i <= p; i++) m.box((i * L) / p, 0, 0, 0.42, h + 0.08, 0.44); m.pop(); }
const balRect = (m, w, d, y, h) => { const c = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]; for (let i = 0; i < 4; i++) balustrade(m, c[i], c[(i + 1) % 4], y, h); };
function finial(m, x, y, z, s) { m.lathe([[s * 0.5, 0], [s * 0.28, s * 0.25], [s * 0.42, s * 0.6], [s * 0.12, s * 1.0], [s * 0.2, s * 1.3], [0.01, s * 2.6]], { x, y, z, seg: 8, crease: 60 }); }
function onion(m, x, y, z, r, h, seg = 20, ribs) { const P = [[1, 0], [1.05, 0.08], [1.09, 0.2], [1.06, 0.34], [0.94, 0.5], [0.74, 0.65], [0.5, 0.78], [0.27, 0.89], [0.1, 0.97], [0.02, 1]]; m.lathe(P.map(([a, b]) => [a * r, b * h]), { x, y, z, seg, crease: 80 }); finial(m, x, y + h * 0.97, z, r * 0.16); }
function dome(m, x, y, z, r, h, seg = 32, fin = 1) { m.dome(x, y, z, r, h, seg, 10, { crease: 80 }); if (fin) finial(m, x, y + h, z, r * 0.12 * fin); }
function chhatri(m, x, y, z, r, h, n = 8, seg = 14) { m.cyl(x, y, z, r * 1.18, r * 1.18, h * 0.08, seg); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.cyl(x + Math.cos(a) * r * 0.92, y + h * 0.08, z - Math.sin(a) * r * 0.92, r * 0.1, r * 0.09, h * 0.46, 6, { open: true }); } m.lathe([[0.01, 0], [r * 1.0, 0], [r * 1.32, h * 0.04], [r * 1.32, h * 0.075], [r * 1.0, h * 0.10]], { x, y: y + h * 0.53, z, seg, crease: 30 }); dome(m, x, y + h * 0.63, z, r * 0.98, h * 0.27, seg); }
function pediment(m, w, h, d, y, z) { m.push().move(0, y, z); m.poly([[-w / 2, 0, d / 2], [w / 2, 0, d / 2], [0, h, d / 2]]); m.poly([[w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [0, h, -d / 2]]); m.poly([[w / 2, 0, d / 2], [w / 2, 0, -d / 2], [0, h, -d / 2], [0, h, d / 2]]); m.poly([[-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [0, h, d / 2], [0, h, -d / 2]]); const L = Math.hypot(w / 2, h); for (const s of [-1, 1]) m.beam([s * (w / 2 + 0.5), 0.1, d / 2 + 0.05], [0, h + 0.35, d / 2 + 0.05], 0.7, 0.55, { up: [0, 1, 0] }); m.box(0, -0.3, d / 2 + 0.05, w + 1.2, 0.5, 0.8); m.pop(); }
const steps = (m, w, n, rise, run, z) => { for (let i = 0; i < n; i++) m.box(0, 0, z + (n - i - 0.5) * run, w + (n - i) * 0.5, rise * (i + 1) - 0.0, run, { skip: 'nb' }); };
// block with arched or square openings on all sides
function arcBlock(m, w, d, y0, y1, o) { const back = o.back || [M.GLASS, 0x30383c, { r: 1 }]; sides(m, w, d, (L, i) => { if (o.only && !o.only.includes(i)) { m.poly([[-L / 2, y0, 0], [L / 2, y0, 0], [L / 2, y1, 0], [-L / 2, y1, 0]]); return; } const n = Math.max(1, Math.round(L / o.bay)); m.arcade(-L / 2, L / 2, y0, y1, { n, w: o.w, h: o.h, sill: o.sill || 0, arch: o.arch !== false, depth: o.depth || 0.5, back, seg: o.seg || 7 }); }); if (o.top !== false) m.box(0, y1 - 0.02, 0, w, 0.02, d, { skip: 'bnsew' }); }
const figure = (m, x, y, z, s) => { m.lathe([[0.34 * s, 0], [0.30 * s, 0.35 * s], [0.20 * s, 0.85 * s], [0.24 * s, 1.15 * s], [0.20 * s, 1.35 * s], [0.07 * s, 1.45 * s]], { x, y, z, seg: 8, crease: 80 }); m.sphere(x, y + 1.60 * s, z, 0.13 * s, 8, 6); m.beam([x - 0.2 * s, y + 1.3 * s, z], [x - 0.42 * s, y + 0.85 * s, z + 0.1 * s], 0.1 * s); m.beam([x + 0.2 * s, y + 1.3 * s, z], [x + 0.45 * s, y + 1.62 * s, z + 0.1 * s], 0.1 * s); };

$25 = { Mesh: $0.Mesh, M: $3.MAT_IDS, TAU: TAU, D2R: D2R, sides: sides, cornice: cornice, column: column, balustrade: balustrade, balRect: balRect, finial: finial, onion: onion, dome: dome, chhatri: chhatri, pediment: pediment, steps: steps, arcBlock: arcBlock, figure: figure }; __reg["src/world/landmarks/kit.js"] = $25;
}
// ---- src/world/landmarks/monuments.js
{
const Mesh = $0.Mesh; const M = $3.MAT_IDS; const TAU = $25.TAU; const D2R = $25.D2R; const sides = $25.sides; const cornice = $25.cornice; const column = $25.column; const balustrade = $25.balustrade; const balRect = $25.balRect; const finial = $25.finial; const onion = $25.onion; const dome = $25.dome; const chhatri = $25.chhatri; const pediment = $25.pediment; const steps = $25.steps; const arcBlock = $25.arcBlock; const figure = $25.figure;
// Monuments and public buildings, modelled from their real plans and proportions.

const GL = [M.GLASS, 0x3a4348, { r: 1 }], DARK = [M.PAINT, 0x1c1a18, { r: 1.8 }];

function victoriaMemorial() {
  const m = new Mesh(), mar = (c = 0xf5f1e8) => m.mat(M.MARBLE, c); mar(0xe9e4d8); m.box(0, 0, 0, 114, 1.7, 82); mar(); balRect(m, 113, 81, 1.7, 1.0); for (const s of [0, Math.PI]) { m.push().rotY(s); steps(m, 26, 10, 0.17, 0.42, 41); m.pop(); }
  const y0 = 1.7; // central block with tall arched halls
  mar(); arcBlock(m, 47, 45, y0, y0 + 9.5, { bay: 5.8, w: 2.9, h: 6.8, sill: 0.6, depth: 0.7, back: GL }); arcBlock(m, 47, 45, y0 + 9.5, y0 + 16.5, { bay: 5.8, w: 2.3, h: 4.2, sill: 1.3, depth: 0.6, back: GL }); cornice(m, 47, 45, y0 + 9.3, 0.9, 0.55); cornice(m, 47, 45, y0 + 16.5, 1.3, 1.0); balRect(m, 48.4, 46.4, y0 + 17.8, 1.2);
  // side wings out to the corner towers
  for (const s of [-1, 1]) { m.push().move(s * 34, 0, 0); arcBlock(m, 23, 38, y0, y0 + 12.4, { bay: 4.6, w: 2.4, h: 7.4, sill: 0.7, depth: 0.7, back: GL }); cornice(m, 23, 38, y0 + 12.4, 1.1, 0.8); balRect(m, 24, 39, y0 + 13.5, 1.1); m.pop(); for (const zz of [-1, 1]) { for (let i = 0; i < 6; i++) column(m, s * (25.5 + i * 3.5), y0, zz * 23.2, 0.55, 8.6, 14); m.box(s * 34.2, y0 + 8.6, zz * 21.6, 22, 1.3, 5.4); balustrade(m, [s * 23.6, zz * 24.0], [s * 45, zz * 24.0], y0 + 9.9, 1.0); } }
  // corner towers with domed lanterns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.push().move(sx * 46.5, 0, sz * 28); arcBlock(m, 13.4, 13.4, y0, y0 + 9.6, { bay: 13.4, w: 4.2, h: 7.6, sill: 0.2, depth: 1.1, back: GL }); arcBlock(m, 12.6, 12.6, y0 + 9.6, y0 + 17.4, { bay: 4.2, w: 1.7, h: 4.6, sill: 1.4, depth: 0.5, back: GL }); cornice(m, 13.4, 13.4, y0 + 9.3, 0.9, 0.5); cornice(m, 12.6, 12.6, y0 + 17.4, 1.2, 0.9); balRect(m, 13.6, 13.6, y0 + 18.6, 1.0); for (const a of [-1, 1]) for (const b of [-1, 1]) { chhatri(m, a * 5.2, y0 + 18.6, b * 5.2, 1.05, 4.4, 6, 10); for (const q of [0, 1]) m.box(a * 6.9, y0, b * (q ? 5.4 : 3.0), 0.7, 9, 0.9); } m.lathe([[4.9, 0], [4.9, 0.8], [4.3, 1.0], [4.3, 5.4], [5.0, 5.7], [5.0, 6.3], [4.5, 6.5]], { y: y0 + 18.6, seg: 16, crease: 25 }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; column(m, Math.cos(a) * 4.7, y0 + 19.4, -Math.sin(a) * 4.7, 0.3, 4.9, 8, 1); } dome(m, 0, y0 + 25.0, 0, 4.6, 4.9, 24, 1.6); m.pop(); }
  // north and south portals: great arch beneath a half dome
  for (const s of [0, Math.PI]) { m.push().rotY(s).move(0, 0, 23); mar(); m.arcade(-9.6, 9.6, y0, y0 + 19.6, { n: 1, w: 9.4, h: 14.6, arch: 1, depth: 4.2, z: 5.4, seg: 16, back: [M.MARBLE, 0xd8d2c4] }); for (const q of [-1, 1]) m.poly(q > 0 ? [[9.6, y0, 5.4], [9.6, y0, -1], [9.6, y0 + 19.6, -1], [9.6, y0 + 19.6, 5.4]] : [[-9.6, y0, -1], [-9.6, y0, 5.4], [-9.6, y0 + 19.6, 5.4], [-9.6, y0 + 19.6, -1]]); m.box(0, y0 + 19.6, 2.2, 20.6, 1.4, 7.8); m.box(0, y0 + 21, 2.2, 19.4, 1.2, 6.6); m.mat(...DARK); m.box(0, y0, 1.35, 4.2, 7.6, 0.3); mar(0xeee8da); m.torus(0, y0 + 9.9, 5.5, 5.15, 0.4, 20, 6, { from: 0, sweep: 0 }); for (const q of [-1, 1]) { for (const u of [6.3, 8.4]) column(m, q * u, y0, 6.3, 0.62, 13.2, 14); m.box(q * 7.35, y0 + 13.2, 6.2, 4.6, 1.2, 1.9); chhatri(m, q * 7.6, y0 + 22.2, 2.4, 1.9, 7.0, 8, 14); } figure(m, 0, y0 + 22.2, 3.4, 1.9); for (const q of [-1, 1]) figure(m, q * 2.6, y0 + 22.2, 3.4, 1.4); m.pop(); }
  // four satellite domes and the great central dome
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { mar(); chhatri(m, sx * 17.2, y0 + 17.8, sz * 16.2, 3.0, 10.4, 8, 18); }
  mar(); m.box(0, y0 + 16.5, 0, 30, 5.0, 30); cornice(m, 30, 30, y0 + 21.5, 1.0, 0.7); const yb = y0 + 22.5; m.lathe([[14.2, 0], [14.2, 1.3], [12.4, 1.5], [12.4, 10.2], [14.0, 10.6], [14.3, 11.3], [14.3, 12.0], [13.0, 12.2], [13.0, 13.6]], { y: yb, seg: 48, crease: 25 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; column(m, Math.cos(a) * 13.35, yb + 1.3, -Math.sin(a) * 13.35, 0.46, 9.0, 10); } for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * TAU; m.push().rotY(a); m.mat(...GL); m.box(12.42, yb + 3.0, 0, 0.12, 5.2, 1.5); mar(); m.box(12.5, yb + 8.2, 0, 0.3, 0.4, 1.9); m.pop(); }
  mar(0xf8f5ee); const dy = yb + 13.6; m.dome(0, dy, 0, 12.8, 13.2, 64, 16, { crease: 80, top: 0.14 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, P = []; for (let k = 0; k <= 10; k++) { const t = (k / 10) * 1.43; P.push([Math.cos(a) * 12.95 * Math.cos(t), dy + 13.35 * Math.sin(t), -Math.sin(a) * 12.95 * Math.cos(t)]); } m.tube(P, 0.17, 5); }
  mar(); m.lathe([[3.0, 0], [3.0, 0.7], [2.2, 0.9], [2.2, 4.4], [2.9, 4.7], [2.9, 5.2], [2.0, 5.4], [1.7, 6.4], [0.9, 7.2], [0.7, 8.0]], { y: dy + 12.9, seg: 20, crease: 30 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; m.cyl(Math.cos(a) * 2.5, dy + 13.7, -Math.sin(a) * 2.5, 0.2, 0.18, 3.6, 7, { open: true }); } m.mat(M.STEEL, 0x3c4038, { r: 0.8, metal: 0.5 }); m.sphere(0, dy + 21.3, 0, 0.75, 12, 8); figure(m, 0, dy + 21.9, 0, 2.3); for (const s of [-1, 1]) m.poly([[s * 0.2, dy + 24.8, -0.3], [s * 2.6, dy + 26.4, -0.8], [s * 2.2, dy + 24.0, -0.7]]);
  // bronze statue group on its pedestal, north approach
  m.at(0, 0, -62, (q) => { q.mat(M.MARBLE, 0xe4dfd2); q.box(0, 0, 0, 9, 1, 9); q.box(0, 1, 0, 5, 4, 5); q.mat(M.STEEL, 0x35382f, { r: 0.8, metal: 0.4 }); q.box(0, 5, 0, 2.6, 1.6, 2.6); q.lathe([[1.5, 0], [1.2, 1.4], [0.7, 2.6], [0.3, 3.0]], { y: 6.2, seg: 12, crease: 80 }); q.sphere(0, 9.5, 0, 0.42, 10, 8); }); return m;
}

function howrahStation() { // river front of the terminus: red brick, eight square towers
  const m = new Mesh(), W = 232, br = () => m.mat(M.BRICK, 0xffe2d2), st = () => m.mat(M.PLASTER, 0xe9ddc2); br(); m.push(); arcBlock(m, W, 20, 0, 7.6, { bay: 5.6, w: 3.0, h: 5.6, sill: 0.1, depth: 1.0, back: DARK }); arcBlock(m, W, 20, 7.6, 14.2, { bay: 5.6, w: 1.9, h: 3.7, sill: 1.2, depth: 0.5, back: GL }); st(); cornice(m, W, 20, 7.3, 0.7, 0.5); cornice(m, W, 20, 14.2, 1.1, 0.9); m.pop(); m.mat(M.CLAYTILE, 0xffffff); m.push().move(0, 15.3, 0); m.poly([[-W / 2, 0, 9.6], [W / 2, 0, 9.6], [W / 2, 4.6, 0], [-W / 2, 4.6, 0]]); m.poly([[W / 2, 0, -9.6], [-W / 2, 0, -9.6], [-W / 2, 4.6, 0], [W / 2, 4.6, 0]]); m.pop();
  const X = [-112, -70, -40, -14, 14, 40, 70, 112]; X.forEach((x, i) => { const big = i > 1 && i < 6; const h = big ? 27 : 23, w = big ? 9 : 8; m.push().move(x, 0, 6.5); br(); arcBlock(m, w, w + 3, 0, 14, { bay: w, w: 2.6, h: 4.4, sill: 8, depth: 0.5, back: GL }); arcBlock(m, w, w, 14, h, { bay: w / 2, w: 1.35, h: h - 14 - 3.4, sill: 1.4, depth: 0.7, back: DARK }); st(); for (const y of [7.4, 14, h]) cornice(m, w, y < 14.1 && y > 13 ? w + 3 : w, y, 0.8, 0.55); for (const a of [-1, 1]) for (const b of [-1, 1]) { m.box(a * (w / 2 - 0.35), h + 0.8, b * (w / 2 - 0.35), 0.9, 2.0, 0.9); finial(m, a * (w / 2 - 0.35), h + 2.8, b * (w / 2 - 0.35), 0.5); } m.mat(M.CLAYTILE, 0xffffff); const k = w / 2 + 0.2, H = h + 0.8, T = H + (big ? 6 : 4.6); for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2); m.poly([[-k, H, k], [k, H, k], [0, T, 0]]); m.pop(); } st(); finial(m, 0, T - 0.2, 0, 0.7); m.pop(); });
  br(); m.push().move(0, 0, 11.5); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { m.mat(M.STEEL, 0x7a4038); m.cyl(q * (18 + i * 9), 0, 6, 0.22, 0.18, 5, 8, { open: true }); } m.mat(M.TIN, 0xb9c4c8); for (const q of [-1, 1]) m.box(q * 36, 5, 3.4, 46, 0.18, 8); m.pop(); st(); m.at(0, 15.2, 11.6, (q) => { q.box(0, 0, 0, 9.5, 5.2, 0.9); q.lathe([[1.75, 0], [1.75, 0.35]], { y: 0, seg: 28 }); q.push().move(0, 2.7, 0.5).rotX(Math.PI / 2); q.mat(M.PAINT, 0xf7f4ea, { e: 0.22, night: 1 }); q.cyl(0, 0, 0, 1.7, 1.7, 0.12, 28); q.mat(M.PAINT, 0x151515); q.box(0.32, 0.12, -0.35, 0.12, 0.05, 1.0); q.box(-0.45, 0.12, -0.1, 1.1, 0.05, 0.1); q.pop(); }); return m;
}

function writersBuilding() { const m = new Mesh(), W = 218, red = () => m.mat(M.PLASTER, 0xa8402f), cr = () => m.mat(M.PLASTER, 0xeadfc4); const seg = (x, w, d, h) => { m.push().move(x, 0, 0); red(); arcBlock(m, w, d, 0, 5.4, { bay: 4.6, w: 2.4, h: 4.0, sill: 0.3, depth: 0.8, back: DARK }); arcBlock(m, w, d, 5.4, 10.8, { bay: 4.6, w: 1.9, h: 3.6, sill: 0.8, depth: 0.7, back: [M.WOOD, 0x587a5c] }); arcBlock(m, w, d, 10.8, h, { bay: 4.6, w: 1.8, h: h - 10.8 - 1.9, sill: 0.8, arch: false, depth: 0.6, back: [M.WOOD, 0x587a5c] }); cr(); cornice(m, w, d, 5.2, 0.5, 0.3); cornice(m, w, d, 10.6, 0.5, 0.3); cornice(m, w, d, h, 1.2, 0.8); balRect(m, w + 0.8, d + 0.8, h + 1.2, 1.1); const n = Math.round(w / 4.6); for (let i = 0; i <= n; i++) m.box(-w / 2 + (i * w) / n, 0, d / 2 + 0.12, 0.55, h, 0.3); m.pop(); };
  seg(-59, 100, 16, 15.6); seg(59, 100, 16, 15.6); for (const x of [-104, 104]) { m.push().move(0, 0, 1.6); seg(x, 14, 20, 17.4); m.pop(); m.push().move(x, 18.6, 11); cr(); pediment(m, 13, 3.2, 1.2, 0, 0); m.pop(); figure(m, x, 22.6, 11, 1.5); } m.push().move(0, 0, 2.2); seg(0, 26, 22, 18); cr(); m.box(0, 0, 14.4, 24, 5.4, 6.4); for (let i = 0; i < 6; i++) column(m, -10 + i * 4, 5.4, 16.2, 0.62, 11.4, 14); m.box(0, 16.8, 14.6, 23.6, 1.5, 6.0); pediment(m, 23.6, 4.6, 5.4, 18.3, 14.4); m.pop(); figure(m, 0, 23.2, 18.6, 2.1); for (const q of [-1, 1]) figure(m, q * 11, 19.8, 18.6, 1.5); for (let i = 0; i < 6; i++) for (const q of [-1, 1]) if (i % 2) figure(m, q * (22 + i * 14), 18, 8.2, 1.1); for (const z of [-22, -42]) { m.push().move(0, 0, z); for (const x of [-60, 60]) { m.push().move(x, 0, 0); red(); arcBlock(m, 74, 12, 0, 15, { bay: 4.2, w: 1.7, h: 3, sill: 1, arch: false, depth: 0.4, back: [M.WOOD, 0x587a5c] }); cr(); cornice(m, 74, 12, 15, 0.9, 0.6); m.pop(); } m.pop(); } return m; }

function gpo() { const m = new Mesh(), w = () => m.mat(M.PLASTER, 0xf1ece0); w(); arcBlock(m, 62, 34, 0, 13.5, { bay: 5.4, w: 2.3, h: 8.2, sill: 1.2, depth: 0.8, back: GL }); cornice(m, 62, 34, 13.5, 1.6, 1.1); balRect(m, 63, 35, 15.1, 1.2); for (let i = 0; i < 12; i++) column(m, -30 + i * 5.45, 0.8, 19.6, 0.72, 12.4, 14); m.box(0, 13.2, 18.6, 64, 1.7, 4.2); m.box(0, 0, 18.6, 64, 0.8, 4.4); m.push().move(27, 0, 13); m.lathe([[10, 0], [10, 14.6], [10.9, 15.0], [10.9, 16.4], [9.4, 16.6], [9.4, 24.4], [10.4, 24.8], [10.4, 25.8], [9.2, 26.0], [9.2, 27.4]], { seg: 40, crease: 25 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; column(m, Math.cos(a) * 9.9, 16.4, -Math.sin(a) * 9.9, 0.42, 8.2, 10); m.push().rotY(a + 0.196); m.mat(...GL); m.box(9.42, 18.2, 0, 0.12, 4.6, 1.5); w(); m.pop(); } for (let i = 0; i < 10; i++) { const a = -0.5 + i * 0.28; column(m, Math.cos(a) * 10.9, 0.6, -Math.sin(a) * 10.9, 0.7, 13.4, 12); } m.dome(0, 27.4, 0, 9.3, 9.8, 48, 14, { crease: 80 }); m.lathe([[2, 0], [2, 0.5], [1.4, 0.7], [1.4, 3.4], [1.9, 3.7], [1.2, 4.2], [0.5, 5.6], [0.1, 8.4]], { y: 36.8, seg: 16, crease: 30 }); m.pop(); return m; }

function highCourtTower() { const m = new Mesh(), b = () => m.mat(M.BRICK, 0xffdccb), s = () => m.mat(M.SANDSTONE, 0xeadcbc); b(); arcBlock(m, 11, 11, 0, 26, { bay: 11, w: 3.4, h: 7, sill: 14, depth: 0.7, back: GL }); arcBlock(m, 10.4, 10.4, 26, 43, { bay: 5.2, w: 1.7, h: 9.5, sill: 3, depth: 0.9, back: DARK }); s(); cornice(m, 11, 11, 25.6, 0.9, 0.5); cornice(m, 10.4, 10.4, 43, 1.2, 0.8); balRect(m, 11.4, 11.4, 44.2, 1.3); for (const x of [-1, 1]) for (const z of [-1, 1]) { m.lathe([[1.15, 0], [1.15, 44], [1.5, 44.6], [1.5, 45.4], [0.95, 45.6], [0.95, 48.6], [1.25, 48.9], [0.1, 56]], { x: x * 5.4, z: z * 5.4, seg: 8, crease: 20 }); } m.push().move(0, 0, 7); b(); m.arcade(-26, 26, 0, 9, { n: 9, w: 3.6, h: 6.4, arch: 1, depth: 3, z: 3, back: DARK }); s(); m.box(0, 9, 1.4, 53, 1.1, 4); m.pop(); return m; }

function stPauls() { const m = new Mesh(), s = (c = 0xf0eadb) => m.mat(M.PLASTER, c); s(); const nave = (w, d, h, bay) => { arcBlock(m, w, d, 0, h, { bay, w: 1.9, h: h * 0.66, sill: h * 0.16, depth: 0.6, back: GL }); cornice(m, w, d, h, 0.8, 0.5); sides(m, w, d, (L) => { const n = Math.round(L / bay); for (let i = 0; i <= n; i++) { const x = -L / 2 + (i * L) / n; m.box(x, 0, 0.55, 0.85, h + 1.4, 1.1); m.lathe([[0.42, 0], [0.36, 0.5], [0.02, 2.4]], { x, y: h + 1.4, z: 0.55, seg: 6 }); } }); }; nave(72, 24, 13.5, 6); m.mat(M.ROOFGREY, 0xb8b4ac); m.push().move(0, 14.3, 0); m.poly([[-35, 0, 11], [35, 0, 11], [35, 5, 0], [-35, 5, 0]]); m.poly([[35, 0, -11], [-35, 0, -11], [-35, 5, 0], [35, 5, 0]]); m.poly([[35, 0, 11], [35, 0, -11], [35, 5, 0]]); m.poly([[-35, 0, -11], [-35, 0, 11], [-35, 5, 0]]); m.pop(); m.push().move(4, 0, 0); s(); nave(20, 38, 13.5, 6.4); m.push().move(0, 13.5, 0); arcBlock(m, 13, 13, 0, 11, { bay: 6.5, w: 1.8, h: 7, sill: 2, depth: 0.8, back: DARK }); cornice(m, 13, 13, 11, 0.9, 0.6); arcBlock(m, 12, 12, 11.9, 32, { bay: 4, w: 1.35, h: 14, sill: 3, depth: 0.9, back: DARK }); cornice(m, 12, 12, 32, 1.0, 0.7); balRect(m, 12.6, 12.6, 33, 1.4); for (const x of [-1, 1]) for (const z of [-1, 1]) m.lathe([[1.3, 0], [1.3, 33], [1.55, 33.4], [1.0, 34], [1.0, 38], [1.25, 38.4], [0.06, 47.5]], { x: x * 6, z: z * 6, seg: 8, crease: 20 }); for (const [x, z] of [[0, 6.2], [0, -6.2], [6.2, 0], [-6.2, 0]]) m.lathe([[0.6, 0], [0.5, 3], [0.03, 8]], { x, y: 33, z, seg: 6 }); m.pop(); m.pop(); return m; }

function shaheedMinar() { const m = new Mesh(); m.mat(M.SANDSTONE, 0xf2e8d2); m.box(0, 0, 0, 13, 1.2, 13); m.box(0, 1.2, 0, 9.4, 6.4, 9.4); cornice(m, 9.4, 9.4, 7.6, 1.2, 0.7); m.mat(M.PAINT, 0x17130f); m.box(0, 1.2, 4.72, 1.5, 3, 0.1); m.mat(M.PLASTER, 0xf5eede); const pr = [[3.5, 8.8], [3.3, 9.6], [2.85, 10.2], [2.35, 36.6], [2.9, 37.2], [3.7, 38.0], [3.7, 38.4], [2.15, 38.6], [2.05, 43.0], [2.6, 43.5], [3.1, 44.1], [3.1, 44.4], [1.9, 44.6], [1.85, 45.8]]; const seg = 48; for (let k = 0; k < 1; k++) m.lathe(pr, { seg, crease: 25 }); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; m.beam([Math.cos(a) * 2.82, 10.4, -Math.sin(a) * 2.82], [Math.cos(a) * 2.36, 36.4, -Math.sin(a) * 2.36], 0.34, 0.34); } m.mat(M.STEEL, 0x2c2c2a); for (const [y, r] of [[38.4, 3.55], [44.4, 2.95]]) { m.torus(0, y + 1.05, 0, r, 0.05, 32, 5); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; m.cyl(Math.cos(a) * r, y, -Math.sin(a) * r, 0.03, 0.03, 1.05, 4, { open: true }); } } m.mat(M.STEEL, 0x4b5a48, { r: 0.8, metal: 0.3 }); onion(m, 0, 45.8, 0, 1.95, 2.9, 24); return m; }

function planetarium() { const m = new Mesh(); m.mat(M.PLASTER, 0xf3efe4); m.lathe([[25.5, 0], [25.5, 1.0], [23.4, 1.1], [23.4, 6.2], [24.8, 6.5], [24.8, 7.4], [22.6, 7.6], [22.6, 9.4]], { seg: 64, crease: 25 }); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; m.push().rotY(a); m.mat(...GL); m.box(23.45, 1.8, 0, 0.12, 3.2, 1.9); m.mat(M.PLASTER, 0xf3efe4); m.box(23.9, 1.1, 1.85, 1.0, 5.2, 0.5); m.pop(); } m.dome(0, 9.4, 0, 21.6, 17.2, 64, 18, { crease: 80 }); m.mat(M.PLASTER, 0xe6dcc4); for (const y of [10.4, 12.6]) m.torus(0, y, 0, 21.7 * Math.sqrt(1 - ((y - 9.4) / 17.2) ** 2) + 0.12, 0.28, 64, 6); m.box(0, 26.2, 0, 4.4, 1.7, 4.4); m.box(0, 27.9, 0, 5.2, 0.5, 5.2); for (let k = 0; k < 3; k++) m.lathe([[0.2, 0], [1.9 - k * 0.45, 0.15], [1.9 - k * 0.45, 0.4], [0.2, 0.7]], { y: 29 + k * 1.1, seg: 20 }); m.cyl(0, 28.3, 0, 0.18, 0.1, 5.4, 8); m.push().move(0, 0, 24); m.mat(M.SANDSTONE, 0xe6d6b4); for (const x of [-3.2, 3.2]) m.bbox(x, 0, 2.4, 1.1, 8.6, 1.1, 0.1); for (const y of [6.4, 7.6, 8.8]) m.bbox(0, y, 2.4, 10.4, 0.6, 0.8, 0.15); m.pop(); return m; }

// curved-cornice Bengal temple forms
function chala(m, w, y, h, over, seg = 8) { const N = seg, k = w / 2 + over; for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2); const eave = (t) => y + 0.55 * w * 0.16 * (1 - (2 * t - 1) ** 2); let pr = null; for (let j = 0; j <= 5; j++) { const s = j / 5, row = []; for (let i = 0; i <= N; i++) { const t = i / N, x = (2 * t - 1) * k * (1 - s * 0.97), z = k * (1 - s * 0.97); const yy = eave(t) * (1 - s) + (y + h) * s + Math.sin(s * Math.PI) * h * 0.22; row.push([x, yy, z]); } if (pr) for (let i = 0; i < N; i++) m.poly([pr[i], pr[i + 1], row[i + 1], row[i]]); pr = row; } m.pop(); } }
function ratna(m, x, y, z, w, h) { m.push().move(x, y, z); arcBlock(m, w, w, 0, h * 0.42, { bay: w, w: w * 0.42, h: h * 0.32, sill: 0.02, depth: w * 0.12, back: DARK, seg: 6 }); cornice(m, w, w, h * 0.42, h * 0.05, w * 0.06); m.lathe([[w * 0.62, 0], [w * 0.60, h * 0.10], [w * 0.50, h * 0.24], [w * 0.32, h * 0.38], [w * 0.14, h * 0.47], [w * 0.16, h * 0.50], [0.03, h * 0.62]], { y: h * 0.46, seg: 12, crease: 24 }); m.pop(); }
function dakshineswar() { const m = new Mesh(), w = () => m.mat(M.PLASTER, 0xf6f0de), r = () => m.mat(M.PLASTER, 0xb5553a); m.mat(M.GHAT, 0xd8d0c4); m.box(0, 0, 0, 74, 0.7, 118); m.push().move(12, 0.7, -14); w(); m.box(0, 0, 0, 19, 2.6, 19); r(); m.box(0, 2.5, 0, 19.3, 0.22, 19.3); steps(m, 7, 8, 0.32, 0.4, 9.5); w(); arcBlock(m, 14.4, 14.4, 2.6, 10.4, { bay: 4.8, w: 2.6, h: 5.2, sill: 0.1, depth: 1.2, back: DARK }); r(); m.box(0, 9.0, 0, 14.8, 0.28, 14.8); w(); chala(m, 14.4, 10.4, 2.6, 0.7); for (const a of [-1, 1]) for (const b of [-1, 1]) ratna(m, a * 5.6, 11.4, b * 5.6, 2.5, 9.2); arcBlock(m, 9.2, 9.2, 11.2, 16.6, { bay: 3.1, w: 1.5, h: 3.6, sill: 0.2, depth: 0.7, back: DARK }); r(); m.box(0, 15.7, 0, 9.5, 0.22, 9.5); w(); chala(m, 9.2, 16.6, 1.8, 0.5); for (const a of [-1, 1]) for (const b of [-1, 1]) ratna(m, a * 3.5, 17.2, b * 3.5, 2.0, 7.6); ratna(m, 0, 17.4, 0, 4.4, 14.2); m.pop(); // twelve river-side shrines
  for (let i = 0; i < 12; i++) { m.push().move(-30, 0.7, -52 + i * 9.2 + (i > 5 ? 5 : 0)); w(); m.box(0, 0, 0, 6.8, 1.0, 6.8); arcBlock(m, 5.4, 5.4, 1.0, 5.0, { bay: 5.4, w: 1.5, h: 2.7, sill: 0, depth: 0.5, back: DARK }); r(); m.box(0, 4.4, 0, 5.6, 0.18, 5.6); w(); chala(m, 5.4, 5.0, 2.2, 0.5); m.box(0, 6.2, 0, 3.0, 1.2, 3.0); chala(m, 3.0, 7.4, 1.7, 0.35); finial(m, 0, 9.0, 0, 0.5); m.pop(); } w(); m.push().move(12, 0.7, 24); arcBlock(m, 16, 24, 0, 6.6, { bay: 4, w: 2.5, h: 4.8, sill: 0, depth: 0.9, back: DARK }); cornice(m, 16, 24, 6.6, 0.8, 0.5); balRect(m, 16.4, 24.4, 7.4, 0.9); m.pop(); m.push().move(12, 0.7, -44); arcBlock(m, 14, 14, 0, 7, { bay: 3.5, w: 2, h: 5, sill: 0, depth: 0.7, back: DARK }); chala(m, 14, 7, 2, 0.5); for (const a of [-1, 1]) for (const b of [-1, 1]) ratna(m, a * 5, 7.4, b * 5, 1.7, 5.4); ratna(m, 0, 8.6, 0, 2.4, 7.6); m.pop(); return m; }
function kalighat() { const m = new Mesh(); m.mat(M.PLASTER, 0xe9e2cd); m.box(0, 0, 0, 26, 1.0, 26); arcBlock(m, 16.5, 16.5, 1.0, 13, { bay: 5.5, w: 2.0, h: 5, sill: 0.4, depth: 0.6, back: DARK }); m.mat(M.PLASTER, 0x8e3a30); m.box(0, 11.8, 0, 16.9, 0.5, 16.9); m.mat(M.STEEL, 0x9fb0a6, { r: 0.9 }); chala(m, 16.5, 13, 6.4, 1.1, 12); m.mat(M.PLASTER, 0xe9e2cd); m.box(0, 16.4, 0, 9.4, 3.6, 9.4); m.mat(M.STEEL, 0x9fb0a6, { r: 0.9 }); chala(m, 9.4, 20, 5.0, 0.8, 12); m.mat(M.STEEL, 0xd8b040, { r: 0.5, metal: 0.8 }); for (const x of [-1.2, 0, 1.2]) finial(m, x, 24.4 - Math.abs(x) * 0.3, 0, 0.8); m.push().move(0, 0, 19); m.mat(M.PLASTER, 0xe9e2cd); arcBlock(m, 12, 9, 0, 6, { bay: 4, w: 2.6, h: 4.4, sill: 0, depth: 0.7, back: DARK }); cornice(m, 12, 9, 6, 0.7, 0.5); m.pop(); return m; }
function belurMath() { const m = new Mesh(), s = () => m.mat(M.SANDSTONE, 0xf0cfa4), g = () => m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.8 }); s(); m.box(0, 0, 0, 30, 1.6, 72); steps(m, 14, 8, 0.2, 0.42, 36); m.push().move(0, 1.6, 8); arcBlock(m, 21, 46, 0, 12, { bay: 4.6, w: 2.1, h: 7.4, sill: 0.8, depth: 0.9, back: GL }); cornice(m, 21, 46, 12, 1.2, 0.9); balRect(m, 21.8, 46.8, 13.2, 1.1); m.mat(M.SANDSTONE, 0xe8c090); m.dome(0, 13.2, -4, 7.4, 4.6, 32, 8, { crease: 80 }); s(); m.pop(); m.push().move(0, 1.6, -22); arcBlock(m, 25, 25, 0, 16, { bay: 5, w: 2.4, h: 9.4, sill: 1, depth: 1, back: GL }); cornice(m, 25, 25, 16, 1.4, 1.0); for (const a of [-1, 1]) for (const b of [-1, 1]) { chhatri(m, a * 10, 17.4, b * 10, 2.2, 8.2, 8, 14); g(); finial(m, a * 10, 25.4, b * 10, 0.8); s(); } m.lathe([[8.6, 0], [8.6, 5.6], [9.4, 6.0], [9.4, 6.8]], { y: 17.4, seg: 32, crease: 25 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; column(m, Math.cos(a) * 9, 17.4, -Math.sin(a) * 9, 0.4, 5.6, 8, 1); } onion(m, 0, 24.2, 0, 8.2, 9.6, 36); g(); finial(m, 0, 33.4, 0, 1.5); m.pop(); m.push().move(0, 1.6, 33.5); s(); m.arcade(-11, 11, 0, 15.5, { n: 1, w: 5.6, h: 10.6, arch: 1, depth: 2.4, z: 2.6, seg: 14, back: DARK }); m.box(0, 0, -0.4, 22, 15.5, 5.6, { skip: 's' }); cornice(m, 22, 6.4, 15.5, 1.2, 0.8); for (let k = 0; k < 3; k++) { m.box(0, 16.7 + k * 2.5, 0, 13 - k * 3.4, 2.5, 5.2 - k * 0.9); } for (const x of [-8.4, 8.4]) { chhatri(m, x, 16.7, 0, 1.7, 6.4, 8, 12); } g(); finial(m, 0, 24.0, 0, 1.2); m.pop(); return m; }
function nakhoda() { const m = new Mesh(), r = () => m.mat(M.SANDSTONE, 0xd98a68), g = () => m.mat(M.PAINT, 0x4f8f6a, { r: 0.9 }), w = () => m.mat(M.MARBLE, 0xf3eee2); r(); for (let k = 0; k < 4; k++) { arcBlock(m, 44 - k * 0.6, 30 - k * 0.6, k * 5.2, k * 5.2 + 5.2, { bay: 4.0, w: 2.0, h: 3.7, sill: 0.4, depth: 0.7, back: DARK }); w(); m.box(0, k * 5.2 + 5.0, 0, 44.6 - k * 0.6, 0.3, 30.6 - k * 0.6); r(); } cornice(m, 42, 28, 20.8, 1, 0.7); balRect(m, 43, 29, 21.8, 1.2); for (const s of [-1, 1]) { m.push().move(s * 15, 0, 14.4); r(); m.lathe([[2.4, 0], [2.3, 22], [3.1, 22.7], [3.1, 23.3], [2.1, 23.5], [1.95, 33], [2.7, 33.6], [2.7, 34.2], [1.7, 34.4], [1.6, 40], [2.2, 40.4], [2.2, 40.8]], { seg: 16, crease: 20 }); g(); onion(m, 0, 40.8, 0, 1.75, 3.6, 16); m.pop(); } for (let i = 0; i < 9; i++) for (const z of [-1, 1]) { const x = -20 + i * 5; if (z > 0 && Math.abs(Math.abs(x) - 15) < 2) continue; r(); m.cyl(x, 21.8, z * 13.8, 0.6, 0.5, 4.6, 8); g(); onion(m, x, 26.4, z * 13.8, 0.7, 1.4, 10); } r(); m.lathe([[7.4, 0], [7.4, 5.2], [8.0, 5.6], [8.0, 6.2]], { y: 21.8, seg: 24, crease: 25 }); g(); onion(m, 0, 28, 0, 7.4, 8.4, 32); for (const s of [-1, 1]) { r(); m.cyl(s * 12, 21.8, -2, 3.6, 3.6, 3, 16); g(); onion(m, s * 12, 24.8, -2, 3.8, 4.4, 20); } r(); m.arcade(-6.5, 6.5, 0, 19, { n: 1, w: 6, h: 13.4, arch: 1, depth: 2.4, z: 16.6, seg: 14, back: DARK }); m.box(0, 0, 15.2, 13, 19, 2.6, { skip: 's' }); w(); cornice(m, 13, 5, 0, 0.01, 0.01); return m; }

function edenGardens() { const m = new Mesh(); const N = 56; const ring = (r0, y0, r1, y1, mt, seats) => { for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU; if (seats) { const T = 11; m.mat(...(i % 7 < 1 ? [M.CONCRETE, 0xc9c5ba] : mt)); for (let k = 0; k < T; k++) { const u0 = k / T, u1 = (k + 1) / T, ra = r0 + (r1 - r0) * u0, rb = r0 + (r1 - r0) * u1, yb = y0 + (y1 - y0) * u1, ya = y0 + (y1 - y0) * u0; const P = (r, y, a) => [Math.cos(a) * r * 1.02, y, -Math.sin(a) * r]; m.poly([P(ra, ya, a1), P(ra, ya, a0), P(ra, yb, a0), P(ra, yb, a1)], 0.8); m.poly([P(ra, yb, a1), P(ra, yb, a0), P(rb, yb, a0), P(rb, yb, a1)]); } } else { m.mat(...mt); const P = (r, y, a) => [Math.cos(a) * r * 1.02, y, -Math.sin(a) * r]; m.poly([P(r0, y0, a1), P(r0, y0, a0), P(r1, y1, a0), P(r1, y1, a1)]); m.poly([P(r1, y1, a1), P(r1, y1, a0), P(r0, y0, a0), P(r0, y0, a1)]); } } };
  m.mat(M.GRASS, 0xd8ffd0); m.push().scale(1.02, 1, 1); m.lathe([[0.01, 0.14], [74, 0.12]], { seg: 64 }); m.pop(); m.mat(M.SAND, 0xffffff); m.box(0, 0.13, 0, 3.6, 0.06, 24); m.mat(M.PAINT, 0xf5f5f5); m.torus(0, 0.2, 0, 70, 0.14, 72, 5); ring(76, 1.2, 97, 11.5, [M.PAINT, 0x3d6fa8, { r: 1.4 }], 1); ring(75.4, 0, 75.6, 2.2, [M.PAINT, 0x20407a]); ring(97, 11.5, 97, 14.6, [M.CONCRETE, 0xb5b0a4]); ring(95, 15.2, 118, 30, [M.PAINT, 0xc9a23c, { r: 1.4 }], 1); ring(95, 14.2, 95, 16.4, [M.PAINT, 0xe8e4da]); ring(120, 0, 120, 31.5, [M.CONCRETE, 0xc9c3b4]); ring(97, 14.2, 120, 14.2, [M.CONCRETE, 0xa8a398]); m.mat(M.CONCRETE, 0xd0cabb); for (let i = 0; i < N; i++) { const a = (i / N) * TAU, c = Math.cos(a) * 1.02, s = -Math.sin(a); m.beam([c * 121.5, 0, s * 121.5], [c * 119.5, 33, s * 119.5], 0.9, 1.6); if (i % 14 > 1) { m.beam([c * 120, 32.6, s * 120], [c * 92, 37.5, s * 92], 0.4, 0.9); } } for (let i = 0; i < N; i++) if (i % 14 > 1 && (i + 1) % 14 !== 0 && (i + 1) % 14 !== 1) { const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU, P = (r, y, a) => [Math.cos(a) * r * 1.02, y, -Math.sin(a) * r]; m.mat(M.TIN, 0xf4f4f0, { r: 0.9 }); m.poly([P(121, 33.4, a0), P(121, 33.4, a1), P(91, 38.3, a1), P(91, 38.3, a0)]); m.poly([P(121, 33.3, a1), P(121, 33.3, a0), P(91, 38.2, a0), P(91, 38.2, a1)], 0.7); }
  floodlights(m, 134, 4, 66); return m; }
function floodlights(m, R, n, H) { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, x = Math.cos(a) * R, z = -Math.sin(a) * R; m.mat(M.STEEL, 0xd4d8da); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.beam([x + u * 2.6, 0, z + v * 2.6], [x + u * 0.9, H, z + v * 0.9], 0.36); for (let y = 0; y < H; y += 6) { const k = 2.6 - (1.7 * y) / H, k1 = 2.6 - (1.7 * (y + 6)) / H; for (let q = 0; q < 4; q++) { const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = s[q], r = s[(q + 1) % 4]; m.beam([x + p[0] * k, y, z + p[1] * k], [x + r[0] * k1, y + 6, z + r[1] * k1], 0.16); m.beam([x + p[0] * k, y, z + p[1] * k], [x + r[0] * k, y, z + r[1] * k], 0.16); } } m.push().move(x, H, z).rotY(a - Math.PI / 2 + Math.PI).rotX(-0.35); m.mat(M.STEEL, 0x8b9196); m.box(0, 0, 0, 13, 8, 0.5); m.mat(M.PAINT, 0xfff6e2, { e: 0.95, night: 1 }); for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) m.box(-5.6 + c * 1.4, 0.5 + r * 1.5, 0.35, 1.05, 1.05, 0.22); m.pop(); } }
function saltLakeStadium() { const m = new Mesh(), N = 64, ax = 116, az = 150; const P = (k, y, a) => [Math.cos(a) * ax * k, y, -Math.sin(a) * az * k]; m.mat(M.GRASS, 0xc8f5c0); m.box(0, 0.05, 0, 72, 0.08, 110); for (let i = 0; i < N; i++) { const a0 = (i / N) * TAU, a1 = ((i + 1) / N) * TAU; const T = [[0.58, 0.72, 1, 9, 0x2f6f9f], [0.71, 0.86, 11, 20, 0xc7c2b4], [0.85, 0.99, 22, 33, 0x3f8a5c]]; m.mat(M.DIRT, 0xc06a50); m.poly([P(0.42, 0.1, a0), P(0.58, 0.1, a0), P(0.58, 0.1, a1), P(0.42, 0.1, a1)]); for (const [k0, k1, y0, y1, c] of T) for (let q = 0; q < 8; q++) { const u = q / 8, v = (q + 1) / 8, ka = k0 + (k1 - k0) * u, kb = k0 + (k1 - k0) * v, ya = y0 + (y1 - y0) * u, yb = y0 + (y1 - y0) * v; m.mat(M.PAINT, i % 8 ? c : 0xb0aca0, { r: 1.5 }); m.poly([P(ka, ya, a1), P(ka, ya, a0), P(ka, yb, a0), P(ka, yb, a1)], 0.8); m.poly([P(ka, yb, a1), P(ka, yb, a0), P(kb, yb, a0), P(kb, yb, a1)]); } m.mat(M.CONCRETE, 0xcfc9bb); m.poly([P(1.0, 0, a0), P(1.0, 0, a1), P(1.0, 34, a1), P(1.0, 34, a0)]); m.beam(P(1.06, 0, a0), P(1.02, 38, a0), 1.0, 2.2); m.beam(P(1.02, 37, a0), P(0.70, 43, a0), 0.5, 1.1); m.mat(M.TIN, 0xe6ecee, { r: 0.8 }); const R = [P(1.04, 37.8, a0), P(1.04, 37.8, a1), P(0.69, 43.8, a1), P(0.69, 43.8, a0)]; m.poly(R); m.poly(R.slice().reverse().map(([x, y, z]) => [x, y - 0.15, z]), 0.7); } floodlights(m, 165, 4, 72); return m; }

function biswaBanglaGate() { const m = new Mesh(), st = () => m.mat(M.STEEL, 0xe8ecee, { r: 0.7, metal: 0.25 }); const H = 55, R = 44; for (const a of [Math.PI / 4, -Math.PI / 4]) for (const o of [-2.4, 2.4]) { const P = []; for (let k = 0; k <= 40; k++) { const t = (k / 40) * 2 - 1, r = R * Math.sin((t * Math.PI) / 2) , y = H * Math.cos((t * Math.PI) / 2); P.push([Math.cos(a) * r - Math.sin(a) * o, y, Math.sin(a) * r + Math.cos(a) * o]); } st(); m.tube(P, 1.05, 12); } for (const a of [Math.PI / 4, -Math.PI / 4]) for (let k = 2; k < 39; k += 1) { const t = (k / 40) * 2 - 1, r = R * Math.sin((t * Math.PI) / 2), y = H * Math.cos((t * Math.PI) / 2); st(); m.beam([Math.cos(a) * r + Math.sin(a) * 2.4, y, Math.sin(a) * r - Math.cos(a) * 2.4], [Math.cos(a) * r - Math.sin(a) * 2.4, y, Math.sin(a) * r + Math.cos(a) * 2.4], 0.4, 0.4); } const y0 = 24; st(); for (const [r0, r1, ya, yb] of [[25.5, 32, y0, y0 + 0.9], [25.5, 32, y0 + 5.2, y0 + 6.0]]) { m.lathe([[r0, ya], [r1, ya], [r1 + 0.5, (ya + yb) / 2], [r1, yb], [r0, yb], [r0, ya]], { seg: 64, crease: 30 }); } m.mat(M.GLASS, 0x9fd8e8, { r: 0.7 }); m.lathe([[31.9, y0 + 0.9], [31.9, y0 + 5.2]], { seg: 64 }); m.lathe([[25.6, y0 + 5.2], [25.6, y0 + 0.9]], { seg: 64 }); m.mat(M.PAINT, 0x5fd0ff, { e: 0.42, night: 1 }); m.torus(0, y0 + 0.4, 0, 32.6, 0.2, 64, 6); m.torus(0, y0 + 5.7, 0, 32.6, 0.2, 64, 6); st(); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; m.box(Math.cos(a) * 31.95, y0 + 0.9, -Math.sin(a) * 31.95, 0.16, 4.3, 0.16); } for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; m.mat(M.CONCRETE, 0xd9d5ca); m.cyl(Math.cos(a) * R, -0.2, -Math.sin(a) * R, 4.4, 3.4, 2.6, 20); st(); m.cyl(Math.cos(a) * 34.5, 0, -Math.sin(a) * 34.5, 1.3, 1.3, y0 + 3, 14); } return m; }

function tower42() { const m = new Mesh(), F = 64, fh = 4.02, W = 29, D = 22; m.mat(M.SANDSTONE, 0xd8cdb8); m.box(0, 0, 0, W + 8, 14, D + 8); m.mat(...GL); m.box(0, 1, 0, W + 8.3, 11, D + 3); for (let f = 0; f < F; f++) { const y = 14 + f * fh * 0.98, k = f > 58 ? 0.86 : f > 52 ? 0.93 : 1; const w = W * k, d = D * k; m.mat(M.GLASS, 0x4d6672, { r: 0.8 }); m.box(0, y, 0, w - 1.6, fh, d - 1.6, { skip: 'tb' }); m.mat(M.PAINT, 0xe9e3d4, { r: 1.2 }); m.box(0, y, 0, w, 0.45, d); if (f % 2 === 0 || f > 52) { for (const s of [-1, 1]) { m.mat(M.GLASS, 0x8fb4c0, { r: 0.7 }); m.box(s * (w / 2 - 0.05), y + 0.45, 0, 0.08, 1.1, d * 0.6); m.box(0, y + 0.45, s * (d / 2 - 0.05), w * 0.5, 1.1, 0.08); } } } m.mat(M.PAINT, 0xcfc3ab, { r: 1.2 }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.box(a * (W / 2 - 1.5), 0, b * (D / 2 - 1.5), 3.2, 250, 3.2); for (const b of [-1, 1]) m.box(0, 0, b * (D / 2 - 0.4), 4.2, 256, 1.6); m.box(0, 14 + F * fh * 0.98, 0, W * 0.7, 6, D * 0.7); m.mat(M.STEEL, 0xd8dcde); for (const a of [-1, 1]) m.box(a * 8, 262, 0, 0.6, 6, D * 0.72); m.mat(M.PAINT, 0xff2a1a, { e: 0.6 }); m.sphere(0, 269, 0, 0.5, 8, 6); m.mat(M.PAINT, 0xffe2b0, { e: 0.35, night: 1 }); for (const y of [205, 262]) m.box(0, y, 0, W * 0.94, 0.5, D * 0.94); return m; }

function clockTower() { const m = new Mesh(); m.mat(M.BRICK, 0xffd8c4); arcBlock(m, 6, 6, 0, 20, { bay: 6, w: 1.9, h: 5, sill: 9, depth: 0.5, back: GL }); m.mat(M.SANDSTONE, 0xeadcc0); cornice(m, 6, 6, 20, 0.8, 0.5); m.mat(M.BRICK, 0xffd8c4); m.box(0, 20.8, 0, 5.6, 6, 5.6); sides(m, 5.6, 5.6, () => { m.push().move(0, 23.8, 0.05).rotX(Math.PI / 2); m.mat(M.PAINT, 0xf6f2e6, { e: 0.24, night: 1 }); m.cyl(0, 0, 0, 1.9, 1.9, 0.12, 28); m.mat(M.PAINT, 0x111111); m.box(0.5, 0.12, 0, 1.1, 0.04, 0.12); m.box(0, 0.12, -0.7, 0.1, 0.04, 1.5); m.pop(); }); m.mat(M.SANDSTONE, 0xeadcc0); cornice(m, 5.6, 5.6, 26.8, 0.8, 0.6); m.mat(M.CLAYTILE, 0xffffff); for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2); m.poly([[-3.2, 27.6, 3.2], [3.2, 27.6, 3.2], [0, 36.5, 0]]); m.pop(); } finial(m, 0, 36.2, 0, 0.8); return m; }
function prinsepGhat() { const m = new Mesh(); m.mat(M.PLASTER, 0xf3eddf); m.box(0, 0, 0, 27, 1.1, 15); steps(m, 20, 5, 0.22, 0.4, 7.5); for (const x of [-10.5, -6.3, -2.1, 2.1, 6.3, 10.5]) for (const z of [-5, 5]) column(m, x, 1.1, z, 0.55, 7.6, 14); for (const x of [-10.5, 10.5]) column(m, x, 1.1, 0, 0.55, 7.6, 14); m.box(0, 8.7, 0, 24.4, 1.5, 12.8); m.box(0, 10.2, 0, 25.4, 0.5, 13.8); m.box(0, 10.7, 0, 15, 1.7, 11); m.box(0, 1.1, 0, 7.6, 7.6, 3.4); m.mat(...DARK); m.box(0, 1.1, 0, 2.6, 5, 3.6); return m; }
function scienceDome() { const m = new Mesh(); m.mat(M.CONCRETE, 0xd8d4c8); m.cyl(0, 0, 0, 24, 24, 6, 48); m.mat(M.PAINT, 0xe9eef0, { r: 0.9 }); m.dome(0, 6, 0, 22, 20, 48, 14, { crease: 12 }); m.mat(M.PAINT, 0x2f78b8, { r: 0.9 }); m.torus(0, 6.6, 0, 22.4, 0.7, 48, 8); m.torus(0, 15, 0, 19.7, 0.35, 48, 6); m.mat(...GL); for (let i = 0; i < 24; i++) { m.push().rotY((i / 24) * TAU); m.box(24.02, 1.2, 0, 0.1, 3.6, 3.4); m.pop(); } return m; }
function talaTank() { const m = new Mesh(); m.mat(M.STEEL, 0x7d8f86, { r: 1.2 }); m.box(0, 28, 0, 97, 5.5, 97); m.mat(M.STEEL, 0x6d7f76); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { m.box(-47 + i * 4.1, 28, s * 48.7, 0.25, 5.5, 0.35); m.box(s * 48.7, 28, -47 + i * 4.1, 0.35, 5.5, 0.25); } for (let i = 0; i < 13; i++) for (let j = 0; j < 13; j++) { const x = -46 + i * 7.67, z = -46 + j * 7.67; m.cyl(x, 0, z, 0.32, 0.32, 28, 6, { open: true }); if (i < 12 && (j === 0 || j === 12)) { m.beam([x, 1, z], [x + 7.67, 27, z], 0.16); m.beam([x + 7.67, 1, z], [x, 27, z], 0.16); } if (j < 12 && (i === 0 || i === 12)) { m.beam([x, 1, z], [x, 27, z + 7.67], 0.16); m.beam([x, 1, z + 7.67], [x, 27, z], 0.16); } } return m; }
function rajBhavanDome() { const m = new Mesh(); m.mat(M.PLASTER, 0xf4efe2); m.lathe([[9, 0], [9, 5], [9.8, 5.4], [9.8, 6.2], [8.6, 6.4]], { seg: 32, crease: 25 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; column(m, Math.cos(a) * 9.3, 0, -Math.sin(a) * 9.3, 0.38, 5.2, 8, 1); } m.mat(M.STEEL, 0x9aa49c, { r: 0.8 }); m.dome(0, 6.4, 0, 8.7, 6.2, 36, 10, { crease: 80 }); figure(m, 0, 12.5, 0, 1.6); return m; }

$26 = { victoriaMemorial: victoriaMemorial, howrahStation: howrahStation, writersBuilding: writersBuilding, gpo: gpo, highCourtTower: highCourtTower, stPauls: stPauls, shaheedMinar: shaheedMinar, planetarium: planetarium, dakshineswar: dakshineswar, kalighat: kalighat, belurMath: belurMath, nakhoda: nakhoda, edenGardens: edenGardens, saltLakeStadium: saltLakeStadium, biswaBanglaGate: biswaBanglaGate, tower42: tower42, clockTower: clockTower, prinsepGhat: prinsepGhat, scienceDome: scienceDome, talaTank: talaTank, rajBhavanDome: rajBhavanDome }; __reg["src/world/landmarks/monuments.js"] = $26;
}
// ---- src/world/landmarks/bridges.js
{
const Mesh = $0.Mesh; const M = $3.MAT_IDS; const TAU = $25.TAU;
// The four great river crossings, modelled along their surveyed axes.

const lerp = (a, b, t) => a + (b - a) * t;

// Riveted cantilever truss bridge, 457 m between the towers
function howrahBridge() {
  const m = new Mesh(), L = 330, TW = 228.5, H = 9, Z = 11.6; const S = 0xb4bcc2, steel = (c = S, r = 1.0) => m.mat(M.STEEL, c, { r }); const LED = (x) => [0xff4fb0, 0x6a5bff, 0x3fd0ff, 0xffb347][Math.abs(Math.round(x / 33)) % 4];
  const top = (x) => { const s = Math.abs(x); if (s <= TW) return H + 41 + 36 * Math.pow(s / TW, 2.4); const t = (s - TW) / (L - TW); return H + 77 - 64 * Math.pow(t, 0.86); }, bot = (x) => { const s = Math.abs(x); if (s <= TW) return H + 25 - 20.5 * Math.pow(s / TW, 2.0); const t = (s - TW) / (L - TW); return H + 4.5 + 3.5 * Math.sin(t * Math.PI); };
  const X = []; for (let i = 0; i <= 40; i++) X.push(-TW + (i * 2 * TW) / 40); const side = []; for (let i = 1; i <= 9; i++) side.push(TW + ((L - TW) * i) / 9); const A = [...side.map((s) => -s).reverse(), ...X, ...side]; const n = A.length;
  for (const z of [-Z, Z]) for (let i = 0; i < n; i++) {
    const x = A[i], t = top(x), b = bot(x), mid = (t + b) / 2, tower = Math.abs(Math.abs(x) - TW) < 0.1; steel();
    if (i < n - 1) { const x1 = A[i + 1]; for (const o of [-0.55, 0.55]) { m.beam([x, t, z + o], [x1, top(x1), z + o], 0.42, 1.5); m.beam([x, b, z + o], [x1, bot(x1), z + o], 0.42, 1.35); } m.beam([x, t + 0.7, z], [x1, top(x1) + 0.7, z], 1.5, 0.12); m.beam([x, b - 0.65, z], [x1, bot(x1) - 0.65, z], 1.5, 0.12); }
    if (!tower) { m.beam([x, b, z], [x, t, z], 0.8, 0.95); const toward = Math.abs(x) < TW ? Math.sign(x) || 1 : -Math.sign(x); const j = i + toward; if (A[j] !== undefined && t - b > 9) { m.beam([x, mid, z], [A[j], top(A[j]), z], 0.62, 0.7); m.beam([x, mid, z], [A[j], bot(A[j]), z], 0.62, 0.7); } else if (A[j] !== undefined) m.beam([x, b, z], [A[j], top(A[j]), z], 0.6, 0.6); }
    if (Math.abs(x) < L - 1 && !tower) { steel(0x9aa3aa); m.beam([x, H - 0.6, z], [x, b, z], 0.28, 0.42); }
  }
  // cross members between the two trusses
  for (let i = 0; i < n; i++) { const x = A[i], t = top(x), b = bot(x); steel(0xa8b0b7); m.beam([x, t, -Z], [x, t, Z], 0.6, 1.0); if (b > H + 7.5) m.beam([x, b, -Z], [x, b, Z], 0.5, 0.9); if (i < n - 1) { const x1 = A[i + 1], t1 = top(x1); m.beam([x, t, -Z], [x1, t1, Z], 0.36, 0.42); m.beam([x, t, Z], [x1, t1, -Z], 0.36, 0.42); if (b > H + 7.5 && bot(x1) > H + 7.5) { m.beam([x, b, -Z], [x1, bot(x1), 0], 0.3, 0.36); m.beam([x, b, Z], [x1, bot(x1), 0], 0.3, 0.36); } } }
  // main towers with portal bracing, stone piers in the river
  for (const s of [-1, 1]) { const x = s * TW; for (const z of [-Z, Z]) { steel(0xb9c1c7); for (const [a, b] of [[-1.6, -0.9], [-1.6, 0.9], [1.6, -0.9], [1.6, 0.9]]) m.beam([x + a * 1.35, -1, z + b * 1.25], [x + a * 0.55, H + 78, z + b * 0.8], 0.85, 0.85); for (let y = 2; y < H + 74; y += 6.4) { const k = lerp(2.1, 0.95, y / 88); m.box(x, y, z, k * 2, 0.5, 2.2); m.beam([x - k, y, z + 1.05], [x + k, y + 6.2, z + 1.05], 0.24, 0.28); m.beam([x + k, y, z + 1.05], [x - k, y + 6.2, z + 1.05], 0.24, 0.28); m.beam([x - k, y, z - 1.05], [x + k, y + 6.2, z - 1.05], 0.24, 0.28); m.beam([x + k, y, z - 1.05], [x - k, y + 6.2, z - 1.05], 0.24, 0.28); } }
    for (const y of [H + 14, H + 32, H + 50, H + 68]) { m.beam([x, y, -Z], [x, y, Z], 1.5, 2.2); m.beam([x, y, -Z], [x, y + 16, Z], 0.7, 0.8); m.beam([x, y, Z], [x, y + 16, -Z], 0.7, 0.8); } steel(0xc6ccd0); m.box(x, H + 77, 0, 5, 1.6, Z * 2 + 5); for (const z of [-Z, Z]) { m.lathe([[1.6, 0], [1.3, 1.2], [0.7, 2.0], [0.2, 4.6]], { x, y: H + 78.6, z, seg: 8 }); m.mat(M.PAINT, 0xff2a1a, { e: 0.55 }); m.sphere(x, H + 83.4, z, 0.35, 8, 6); steel(0xc6ccd0); }
    m.mat(M.SANDSTONE, 0xb8ac98); for (const z of [-Z, Z]) { m.lathe([[7.2, -9], [7.0, 0], [6.2, 1.2], [6.2, 2.6]], { x, y: 0, z, seg: 24 }); m.box(x, 2.4, z, 7, 0.8, 7); } m.box(x, -9, 0, 10, 11, Z * 2); }
  // deck: stringers, road bed, footpaths, railings, lamps
  steel(0x8b949b); for (const z of [-10.6, -5.3, 0, 5.3, 10.6]) m.beam([-L, H - 1.4, z], [L, H - 1.4, z], 0.5, 1.5); for (let x = -L; x <= L; x += 11.4) m.beam([x, H - 1.0, -16.2], [x, H - 1.0, 16.2], 0.55, 1.3); m.mat(M.CONCRETE, 0x9c978c); m.box(0, H - 0.42, 0, L * 2, 0.36, 21.2); for (const s of [-1, 1]) { m.mat(M.PAVER, 0xc9c0b0); m.box(0, H - 0.3, s * 14, L * 2, 0.42, 4.6); steel(0xd8dde0, 0.9); for (const zz of [11.75, 16.2]) { for (const y of [0.55, 0.95, 1.3]) m.beam([-L, H + y, s * zz], [L, H + y, s * zz], 0.08, 0.08); for (let x = -L; x <= L; x += 3.0) m.box(x, H, s * zz, 0.12, 1.32, 0.12, { skip: 'b' }); } }
  for (let x = -L + 16; x < L; x += 33) for (const s of [-1, 1]) { steel(0x59636b); m.cyl(x, H, s * 11.4, 0.13, 0.09, 8.6, 8, { open: true }); m.beam([x, H + 8.5, s * 11.4], [x, H + 9.0, s * 9.4], 0.12); m.mat(M.PAINT, 0xffd9a0, { e: 0.62, night: 1 }); m.box(x, H + 8.85, s * 9.2, 0.35, 0.14, 0.9); }
  // evening colour wash along the lower chord and towers
  for (let i = 0; i < n - 1; i++) for (const z of [-Z, Z]) { m.mat(M.PAINT, LED(A[i]), { e: 0.36, night: 1 }); const x = A[i], x1 = A[i + 1], o = Math.sign(z) * 0.95; m.beam([x, bot(x) + 0.75, z + o], [x1, bot(x1) + 0.75, z + o], 0.12, 0.2); m.beam([x, top(x) - 0.75, z + o], [x1, top(x1) - 0.75, z + o], 0.12, 0.2); }
  // abutments
  for (const s of [-1, 1]) { m.mat(M.BRICK, 0xd8c8b8); m.box(s * (L + 4), -6, 0, 12, H + 5.4, 30); m.mat(M.SANDSTONE, 0xd9cfba); m.box(s * (L + 4), H - 0.6, 14.2, 12, 1.6, 1.6); m.box(s * (L + 4), H - 0.6, -14.2, 12, 1.6, 1.6); }
  return m;
}

// Fan cable-stayed bridge: 457 m main span, twin steel pylons
function vidyasagarSetu() {
  const m = new Mesh(), T = 228.5, S = 183, H = 24, Zp = 17.6; const L = T + S; m.mat(M.CONCRETE, 0xd3cfc4); m.box(0, H - 2.4, 0, L * 2, 0.6, 34); for (const z of [-15.5, -5, 5, 15.5]) m.box(0, H - 3.4, z, L * 2, 1.4, 0.7); for (let x = -L; x <= L; x += 8.2) m.box(x, H - 3.0, 0, 0.5, 0.9, 34); m.mat(M.ASPHALT, 0xffffff); m.box(0, H - 1.8, 0, L * 2, 1.72, 35, { skip: 'b' }); m.mat(M.PAINT, 0xe9e6da); for (const s of [-1, 1]) { m.box(0, H - 1.9, s * 17.6, L * 2, 2.8, 0.45); for (let x = -L; x < L; x += 2.6) m.box(x, H + 0.9, s * 17.6, 0.1, 0.8, 0.1, { skip: 'b' }); m.box(0, H + 1.68, s * 17.6, L * 2, 0.1, 0.16); } m.box(0, H - 0.1, 0, L * 2, 0.9, 0.8);
  for (const s of [-1, 1]) { const x = s * T; m.mat(M.CONCRETE, 0xc2bdb0); m.box(x, -9, 0, 14, 12.5, 48); for (const z of [-Zp, Zp]) m.cyl(x, -9, z, 7, 6.4, 13, 24); m.mat(M.PAINT, 0xe8e3d2, { r: 1.2 });
    for (const z of [-Zp, Zp]) { const zt = z * 0.93; const pr = [[3.3, 3], [3.1, H - 3], [2.9, H + 30], [2.6, H + 70], [2.25, H + 98]]; for (let k = 0; k < pr.length - 1; k++) { const [a, y0] = pr[k], [b, y1] = pr[k + 1], z0 = lerp(z, zt, (y0 - 3) / (H + 95)), z1 = lerp(z, zt, (y1 - 3) / (H + 95)); const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let i = 0; i < 4; i++) { const [u0, v0] = q[i], [u1, v1] = q[(i + 1) % 4]; m.poly([[x + u0 * a * 0.62, y0, z0 + v0 * a * 0.62], [x + u1 * a * 0.62, y0, z0 + v1 * a * 0.62], [x + u1 * b * 0.62, y1, z1 + v1 * b * 0.62], [x + u0 * b * 0.62, y1, z1 + v0 * b * 0.62]]); } } m.box(x, H + 97.5, zt, 4.2, 1.2, 4.2); m.mat(M.PAINT, 0xff2a1a, { e: 0.55 }); m.sphere(x, H + 99.5, zt, 0.4, 8, 6); m.mat(M.PAINT, 0xe8e3d2, { r: 1.2 }); }
    for (const y of [H - 6, H + 44, H + 90]) m.box(x, y, 0, 3.0, y > H + 80 ? 5 : 3.4, Zp * 1.95);
    m.mat(M.PAINT, 0xf2efe2, { r: 0.8 }); for (const z of [-Zp, Zp]) { const zt = z * 0.93; for (const dir of [-1, 1]) { const n = dir === -s ? 18 : 15, span = dir === -s ? T : S; for (let k = 1; k <= n; k++) { const dx = (k / n) * (span - (dir === -s ? 5 : 2)), y = H + 66 + 28 * Math.pow(k / n, 0.75); m.tube([[x + dir * 1.2, y, zt], [x + dir * dx, H - 0.2, z]], 0.115, 6); } } }
    m.mat(M.PAINT, 0x5fc4ff, { e: 0.4, night: 1 }); for (const z of [-Zp, Zp]) for (const q of [-1, 1]) m.beam([x + q * 2.05, H + 2, z], [x + q * 1.5, H + 96, z * 0.93], 0.16, 0.16); }
  for (const s of [-1, 1]) for (const x of [T + S * 0.55, L]) { m.mat(M.CONCRETE, 0xb8b3a6); for (const z of [-10, 10]) m.cyl(s * x, -6, z, 1.6, 1.6, H + 2.6, 14, { open: true }); m.box(s * x, H - 5.2, 0, 3.4, 1.9, 30); }
  for (let x = -L + 15; x < L; x += 30) { m.mat(M.STEEL, 0x8a949c); m.cyl(x, H, 0, 0.14, 0.1, 9.5, 8, { open: true }); for (const s of [-1, 1]) { m.mat(M.STEEL, 0x8a949c); m.beam([x, H + 9.3, 0], [x, H + 9.8, s * 2.6], 0.1); m.mat(M.PAINT, 0xffd9a0, { e: 0.62, night: 1 }); m.box(x, H + 9.65, s * 2.9, 0.35, 0.14, 0.9); } }
  return m;
}

// Older rail-road bridge at Bally: seven steel through trusses on masonry piers
function ballyBridge() {
  const m = new Mesh(), L = 414, H = 12, n = 7, sp = (2 * L) / n, Z = 8.6; m.mat(M.CONCRETE, 0x9c978c); m.box(0, H - 1.0, 0, L * 2, 0.9, 30); for (let k = 0; k <= n; k++) { const x = -L + k * sp; m.mat(M.BRICK, 0xc9b6a4); m.box(x, -9, 0, 6.5, H + 6.5, 22); m.cyl(x, -9, 11, 3.25, 3.25, H + 6.5, 16); m.cyl(x, -9, -11, 3.25, 3.25, H + 6.5, 16); m.mat(M.SANDSTONE, 0xd0c4ae); m.box(x, H - 2.8, 0, 7.6, 0.9, 30); }
  for (let k = 0; k < n; k++) { const x0 = -L + k * sp + 1, x1 = x0 + sp - 2, N = 10; const yt = (i) => H + 9 + 6.5 * Math.sin((Math.PI * i) / N); m.mat(M.STEEL, 0x8d5a48, { r: 1.1 }); for (const z of [-Z, Z]) { m.beam([x0, H, z], [x1, H, z], 0.8, 1.1); for (let i = 1; i < N; i++) { const x = lerp(x0, x1, i / N); m.beam([x, H, z], [x, yt(i), z], 0.5, 0.6); if (i < N - 1) m.beam([x, yt(i), z], [lerp(x0, x1, (i + 1) / N), yt(i + 1), z], 0.85, 0.95); if (i < N / 2) m.beam([x, yt(i), z], [lerp(x0, x1, (i + 1) / N), H, z], 0.4, 0.5); if (i > N / 2) m.beam([x, yt(i), z], [lerp(x0, x1, (i - 1) / N), H, z], 0.4, 0.5); } m.beam([x0, H, z], [lerp(x0, x1, 1 / N), yt(1), z], 0.85, 0.95); m.beam([x1, H, z], [lerp(x0, x1, 1 - 1 / N), yt(N - 1), z], 0.85, 0.95); } for (let i = 1; i < N; i++) { const x = lerp(x0, x1, i / N), xn = lerp(x0, x1, (i + 1) / N); m.beam([x, yt(i), -Z], [x, yt(i), Z], 0.4, 0.6); if (i < N - 1) { m.beam([x, yt(i), -Z], [xn, yt(i + 1), Z], 0.25, 0.3); m.beam([x, yt(i), Z], [xn, yt(i + 1), -Z], 0.25, 0.3); } } }
  for (const s of [-1, 1]) { m.mat(M.STEEL, 0xc9d0d4); for (const y of [0.5, 1.0]) m.beam([-L, H + y, s * 14.7], [L, H + y, s * 14.7], 0.07, 0.07); for (let x = -L; x <= L; x += 3) m.box(x, H - 0.1, s * 14.7, 0.1, 1.15, 0.1); } return m;
}

// Modern multi-span bridge with short central masts
function niveditaSetu() {
  const m = new Mesh(), L = 392, H = 14, n = 7, sp = (2 * L) / n; m.mat(M.CONCRETE, 0xd6d3ca); const P = [[-14.6, 0], [14.6, 0], [14.6, -0.5], [5.2, -3.3], [-5.2, -3.3], [-14.6, -0.5]]; const f = (x) => P.map(([z, y]) => [x, H + y, z]); const a = f(-L), b = f(L); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; m.poly([a[i], b[i], b[j], a[j]].reverse()); } for (const s of [-1, 1]) { m.mat(M.PAINT, 0xe8e6dc); m.box(0, H, s * 14.3, L * 2, 0.95, 0.35); }
  m.mat(M.PAINT, 0xe8e6dc); m.box(0, H, 0, L * 2, 0.7, 1.4); for (let k = 0; k <= n; k++) { const x = -L + k * sp; m.mat(M.CONCRETE, 0xc4c0b5); for (const z of [-4.2, 4.2]) m.bbox(x, -9, z, 4.4, H + 5.8, 3.4, 0.5); m.box(x, -9, 0, 9, 7.4, 18); if (k && k < n) { m.mat(M.CONCRETE, 0xe6e2d6); m.bbox(x, H, 0, 3.0, 14.5, 1.3, 0.3); m.mat(M.PAINT, 0xf0ede0, { r: 0.7 }); for (const d of [-1, 1]) for (let c = 1; c <= 8; c++) m.tube([[x + d * 0.8, H + 6.0 + c * 1.0, 0], [x + d * (12 + c * 5), H + 0.7, 0]], 0.12, 6); m.mat(M.PAINT, 0xffd28a, { e: 0.4, night: 1 }); m.box(x, H + 14.5, 0, 0.5, 0.4, 0.5); } } return m;
}

$27 = { howrahBridge: howrahBridge, vidyasagarSetu: vidyasagarSetu, ballyBridge: ballyBridge, niveditaSetu: niveditaSetu }; __reg["src/world/landmarks/bridges.js"] = $27;
}
// ---- src/world/landmarks/civic.js
{
const Mesh = $0.Mesh; const M = $3.MAT_IDS; const TAU = $25.TAU; const balustrade = $25.balustrade; const column = $25.column; const finial = $25.finial; const onion = $25.onion; const dome = $25.dome; const chhatri = $25.chhatri; const pediment = $25.pediment; const figure = $25.figure; const PLANS = $12.PLANS;
// Public buildings raised on their true ground plans: every wall stands where the real one stands, in the storeys, orders and colours the real ones have.


const GL = [M.GLASS, 0x30383c, { r: 1 }], DARK = [M.WOOD, 0x6f523a], GREEN = [M.WOOD, 0x649c70], BROWN = [M.WOOD, 0x86613f], WHITE = 0xf5f1e6, CREAM = 0xf0e2bd;

// walks round a plan; inside fn the wall runs along x from 0 to L and faces +z
function ring(m, p, fn) { const n = p.length; for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.2) continue; m.push().move(a[0], 0, a[1]).rotY(Math.atan2(-dz, dx)); fn(L, i, (Math.atan2(-dz, -dx) * 180) / Math.PI); m.pop(); } }
// floors: { h, bay, w, o (opening height), sill, arch, back, d (depth), col: radius of a column before every pier }
function block(m, p, o) {
  const wall = () => m.mat(...(o.wall || [M.PLASTER, WHITE])), trim = () => m.mat(...(o.trim || o.wall || [M.PLASTER, WHITE])), only = (f, i) => !f.on || f.on.includes(i); let H = o.y || 0; const top = H + o.floors.reduce((s, f) => s + f.h, 0);
  ring(m, p, (L, i) => {
    let y = o.y || 0; if (o.plinth) { m.mat(M.PLASTER, 0xc9beaa); m.box(L / 2, y, 0.05, L + 0.1, o.plinth, 0.5); }
    for (const f0 of o.floors) {
      const f = f0.else && !only(f0, i) ? { ...f0, ...f0.else, col: 0 } : f0, n = Math.max(1, Math.round((L - 0.6) / f.bay)); wall();
      if (L < f.w + 1) m.poly([[0, y, 0], [L, y, 0], [L, y + f.h, 0], [0, y + f.h, 0]]); else m.arcade(0, L, y, y + f.h, { n, w: Math.min(f.w, (L / n) * 0.82), h: f.o, sill: f.sill || 0, arch: !!f.arch, depth: f.d || 0.45, back: f.back || GL, seg: 7 });
      if (f.col && L > 5) { trim(); for (let k = 0; k <= n; k++) column(m, Math.min(L - f.col, Math.max(f.col, (k * L) / n)), y + (f.cy || 0), f.col * 0.7, f.col, f.h - 0.35 - (f.cy || 0), 10); }
      if (f.rail && L > 4) { trim(); for (let k = 0; k < n; k++) m.box(((k + 0.5) * L) / n, y + 0.05, -0.12, L / n - 0.5, 1, 0.16); }
      if (f.hood && L > 3) { trim(); for (let k = 0; k < n; k++) m.box(((k + 0.5) * L) / n, y + (f.sill || 0) + f.o + 0.25, 0.14, f.w + 0.7, 0.24, 0.42); }
      y += f.h; trim(); if (y < top - 0.1) { m.box(L / 2, y - 0.32, 0.16, L + 0.3, 0.42, 0.42); }
    }
    trim(); const c = o.cornice ?? 1; m.box(L / 2, y - 0.1, 0.2 * c, L + 0.4 * c, 0.5 * c, 0.6 * c); m.box(L / 2, y + 0.4 * c, 0.38 * c, L + 0.9 * c, 0.35 * c, 1.05 * c); if (o.par === 'bal') balustrade(m, [0, 0.1], [L, 0.1], y + 0.7 * c, 1.05, 0.7); else if (o.par) m.box(L / 2, y + 0.7 * c, 0, L, o.par, 0.35);
  });
  H = top; m.mat(M.CONCRETE, 0xcfc6b6); m.flat(p.map((q) => [q[0], q[1]]), H + 0.3); return H;
}
const mid = (p, i) => { const a = p[i], b = p[(i + 1) % p.length]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, L: Math.hypot(b[0] - a[0], b[1] - a[1]), a: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }; };
// a columned porch standing before wall i: n columns, w wide, d deep, y0 floor, h column height, ped = pediment height
function porch(m, p, i, o) {
  const e = mid(p, i), w = o.w || e.L * 0.8, d = o.d || 5; m.push().move(e.x, 0, e.z).rotY(e.a).move(o.dx || 0, 0, 0); m.mat(...(o.mat || [M.PLASTER, WHITE])); const y0 = o.y0 || 0;
  if (o.steps) { m.mat(M.PLASTER, 0xd6ccba); const n = o.steps, r = y0 / n; m.box(0, 0, d / 2, w + 1, y0, d); for (let k = 0; k < n; k++) m.box(0, 0, d + (n - k - 0.5) * 0.36, w + 1.4 + (n - k) * 0.3, r * (k + 1), 0.36); m.mat(...(o.mat || [M.PLASTER, WHITE])); }
  if (o.base) { m.arcade(-w / 2, w / 2, 0, o.base, { n: o.n - 1, w: (w / (o.n - 1)) * 0.62, h: o.base * 0.82, arch: 1, depth: 1, z: d, back: null }); for (const s of [-1, 1]) m.box(s * (w / 2 - 0.3), 0, d / 2, 0.6, o.base, d); m.box(0, o.base, d / 2, w + 0.8, 0.5, d + 0.8); }
  const y = o.base ? o.base + 0.5 : y0; for (let k = 0; k < o.n; k++) { const x = -w / 2 + o.r + (k * (w - 2 * o.r)) / (o.n - 1); column(m, x, y, d - o.r - 0.1, o.r, o.h, 14, o.plain); if (o.two && (k === 0 || k === o.n - 1)) column(m, x, y, d * 0.42, o.r, o.h, 14, o.plain); }
  m.box(0, y + o.h, d / 2, w + 0.6, 1.3, d + 0.4); m.box(0, y + o.h + 1.3, d / 2, w + 1.5, 0.45, d + 1.2); if (o.ped) pediment(m, w + 0.6, o.ped, d, y + o.h + 1.75, d / 2 + 0.1); else if (o.bal) { const Y = y + o.h + 1.75; balustrade(m, [-w / 2, d], [w / 2, d], Y); } if (o.fn) o.fn(m, w, d, y + o.h + 1.75); m.pop();
}
// where the plan already takes in the porch: the wall behind it stands k metres further in
const pull = (p, i, k) => { const j = (i + 1) % p.length, a = p[i], b = p[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / L) * k, z = ((a[0] - b[0]) / L) * k, q = p.slice(); q[i] = [a[0] + x, a[1] + z]; q[j] = [b[0] + x, b[1] + z]; return q; };
const clock = (m, x, y, z, r) => { m.push().move(x, y, z).rotX(Math.PI / 2); m.mat(M.PAINT, 0xf7f4ea, { e: 0.2, night: 1 }); m.cyl(0, 0, 0, r, r, 0.12, 24); m.mat(M.PAINT, 0x181614); m.box(0, 0.12, -r * 0.33, r * 0.1, 0.05, r * 0.66); m.box(r * 0.22, 0.12, 0, r * 0.45, 0.05, r * 0.1); m.pop(); };

// The museum of 1875 on Chowringhee: two tall white storeys, arches below and an open columned gallery above, round a great court
function indianMuseum() {
  const m = new Mesh(), p = PLANS.museum.p[0], W = [M.PLASTER, 0xf4ecda], west = [0, 2, 4, 6, 8]; block(m, p, { wall: W, plinth: 1.1, cornice: 1.35, par: 'bal', floors: [{ h: 8.3, bay: 5.2, w: 2.7, o: 6, sill: 1.1, arch: 1, d: 1.1, back: GREEN }, { h: 8.2, bay: 5.2, w: 4.1, o: 7, arch: 0, d: 2.6, col: 0.42, rail: 1, back: [M.PLASTER, 0xd9c9a4], on: west, else: { w: 1.9, o: 4.4, sill: 1.4, arch: 1, d: 0.5, back: GREEN, rail: 0 } }] });
  m.mat(...W); porch(m, p, 2, { mat: W, w: 15.6, d: 5.6, n: 6, r: 0.52, h: 7, base: 8.1, bal: 1 }); const e = mid(p, 2); m.push().move(e.x, 0, e.z).rotY(e.a); m.mat(...W); m.box(0, 17.4, 0.6, 15, 2.6, 1.2); m.box(0, 20, 0.6, 8, 1.5, 1.2); for (const s of [-1, 1]) finial(m, s * 7, 20, 0.6, 0.9); m.pop();
  // the court: four walls let into the roof, so that it is seen from high windows
  const C = [[-12, -62], [28, -62], [28, 2], [-12, 2]]; m.mat(M.GRASS || M.PLASTER, 0xb8c88a); m.box(8, 16.9, -30, 39, 0.05, 63); m.mat(...W); for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4]; balustrade(m, a, b, 16.9); } return m;
}
// The Grand of Chowringhee: white, four storeys, and an arcade over the pavement that generations have waited under for the rain to stop
function grandHotel() {
  const m = new Mesh(), p = PLANS.grand.p[0], W = [M.PLASTER, 0xf8f5ec]; block(m, p, { wall: W, cornice: 1.2, par: 'bal', floors: [{ h: 5.6, bay: 4.9, w: 3.2, o: 4.3, d: 0.8, back: DARK }, { h: 5, bay: 4.9, w: 1.7, o: 3.3, sill: 0.7, arch: 1, back: GREEN, hood: 1 }, { h: 4.7, bay: 4.9, w: 1.6, o: 2.9, sill: 0.8, back: GREEN, hood: 1 }, { h: 4.3, bay: 4.9, w: 1.5, o: 2.4, sill: 0.9, back: GREEN }] });
  const e = mid(p, 15), L = e.L, n = 21; m.push().move(e.x, 0, e.z).rotY(e.a); m.mat(...W); for (let k = 0; k <= n; k++) for (const s of k % 7 ? [0] : [-0.55, 0.55]) column(m, -L / 2 + 0.6 + (k * (L - 1.2)) / n + s, 0, 4.1, 0.34, 5.2, 10); m.box(0, 5.2, 2.2, L, 0.9, 4.6); m.box(0, 6.1, 2.2, L + 0.6, 0.25, 5.2); balustrade(m, [-L / 2, 4.4], [L / 2, 4.4], 6.35, 1);
  for (const x of [-L * 0.36, 0, L * 0.36]) { m.mat(...W); m.box(x, 6.3, 0.5, 13, 15.6, 1); for (const s of [-1, 1]) for (const q of [6, 2.2]) column(m, x + s * q, 6.4, 1.5, 0.42, 13.2, 12); m.box(x, 19.6, 1.1, 13.6, 1.1, 2.2); pediment(m, 13.6, 3, 2, 20.9, 1.1); for (const yy of [8, 12.6, 16.8]) { m.mat(...GREEN); m.box(x, yy, 1.02, 2, 2.8, 0.08); m.mat(...W); m.box(x, yy + 2.95, 1.1, 2.7, 0.25, 0.4); } } m.pop(); return m;
}
// The corner shop-palace of 1905 where S. N. Banerjee Road meets Chowringhee: cream and gilt, and a dome over the corner
const METRO = [[-1296.5, -76], [-1304.5, -16], [-1276.7, -12], [-1268.5, -75], [-1288.5, -82]];
function metropolitan() {
  const m = new Mesh(), cx = -1287, cz = -46; let p = METRO.map((q) => [q[0] - cx, q[1] - cz]); let A = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; A += q[0] * r[1] - r[0] * q[1]; }); if (A > 0) p = p.reverse(); const W = [M.PLASTER, 0xf6eed6], G = () => m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.7 });
  const H = block(m, p, { wall: W, cornice: 1.3, par: 'bal', floors: [{ h: 6, bay: 5, w: 3.4, o: 4.8, d: 0.9, arch: 1, back: DARK }, { h: 5.2, bay: 5, w: 2.6, o: 4, sill: 0.5, arch: 1, back: GL, hood: 1 }, { h: 5, bay: 2.5, w: 1.3, o: 3.2, sill: 0.8, back: GL, hood: 1 }, { h: 4.4, bay: 2.5, w: 1.3, o: 2.8, sill: 0.7, arch: 1, back: GL }] });
  ring(m, p, (L) => { if (L < 12) return; const n = Math.round(L / 10); m.mat(...W); for (let k = 0; k <= n; k++) { const x = Math.min(L - 0.7, Math.max(0.7, (k * L) / n)); m.box(x, 6, 0.3, 1.1, H - 6, 0.6); } G(); for (let k = 0; k < n; k++) { m.push().move(((k + 0.5) * L) / n, H - 0.6, 0.55); m.sphere(0, 0, 0, 0.42, 8, 6); m.pop(); } });
  const t = [(-1292.5 - cx), (-78 - cz)]; m.push().move(t[0] + 2.4, 0, t[1] + 3.2); m.mat(...W); m.lathe([[6.4, 5.8], [6.4, H], [7, H + 0.5], [7, H + 1.4], [5.6, H + 1.6], [5.6, H + 7.4], [6.4, H + 7.8], [6.4, H + 8.6], [5.3, H + 8.8], [5.3, H + 9.6]], { seg: 32, crease: 25 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; column(m, Math.cos(a) * 6, H + 1.6, -Math.sin(a) * 6, 0.34, 6, 8); m.push().rotY(a + TAU / 24); m.mat(...GL); m.box(5.6, H + 2.6, 0, 0.14, 4, 1.5); for (const y of [7.4, 12.6, 17.4]) m.box(6.42, y, 0, 0.14, 2.9, 1.3); m.mat(...W); m.pop(); } dome(m, 0, H + 9.6, 0, 5.3, 5.8, 32, 0); G(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, P = []; for (let k = 0; k <= 7; k++) { const q = (k / 7) * 1.4; P.push([Math.cos(a) * 5.38 * Math.cos(q), H + 9.6 + 5.9 * Math.sin(q), -Math.sin(a) * 5.38 * Math.cos(q)]); } m.tube(P, 0.11, 4); } m.mat(...W); chhatri(m, 0, H + 15, 0, 1.3, 4.2, 6, 12); G(); finial(m, 0, H + 19, 0, 0.7); m.pop(); return m;
}
// The mosque Tipu Sultan's youngest son built in 1842: arches all round, many domes, four slender corner towers
function tipuMosque() {
  const m = new Mesh(), p = PLANS.tipu.p[0], W = [M.PLASTER, 0xf3efdd], G = () => m.mat(M.PAINT, 0x5d9a76, { r: 0.9 }); block(m, p, { wall: W, trim: [M.PLASTER, 0x9cc4a6], cornice: 1, par: 0.9, plinth: 0.8, floors: [{ h: 6.4, bay: 5, w: 3, o: 5.2, arch: 1, d: 1.1, back: GREEN }, { h: 3.6, bay: 2.5, w: 1.2, o: 2.1, sill: 0.7, arch: 1, back: DARK }] });
  const e = mid(p, 3), ax = [(p[0][0] - p[3][0]) / e.L, (p[0][1] - p[3][1]) / e.L], az = [-ax[1], ax[0]]; const at = (u, v) => [ax[0] * u + az[0] * v, ax[1] * u + az[1] * v];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const [x, z] = at(-13.2 + i * 6.6, -7 + j * 7), big = i === 2 && j === 1; m.mat(...W); m.cyl(x, 10.4, z, big ? 3.6 : 2.3, big ? 3.6 : 2.3, big ? 2.6 : 1.3, 20); onion(m, x, (big ? 13 : 11.7), z, big ? 3.5 : 2.2, big ? 5.4 : 3.3, 20); }
  for (const [x, z] of p) { const X = x * 0.955, Z = z * 0.955; m.mat(...W); m.lathe([[1.7, 0], [1.7, 9.8], [2.1, 10.2], [2.1, 10.7], [1.25, 11], [1.15, 17], [1.9, 17.5], [1.9, 18.1]], { x: X, z: Z, seg: 12, crease: 30 }); G(); for (const y of [13, 15.6]) m.cyl(X, y, Z, 1.32, 1.32, 0.3, 12); m.mat(...W); chhatri(m, X, 18.1, Z, 1.15, 5, 8, 12); } return m;
}
// Medical College, 1852: six giant Corinthian columns at the head of a broad flight of steps
function medicalCollege() {
  const m = new Mesh(), p = pull(PLANS.medical.p[0], 5, 11), W = [M.PLASTER, 0xf3ead2]; block(m, p, { wall: W, plinth: 1.6, cornice: 1.5, par: 'bal', floors: [{ h: 6.6, bay: 4.8, w: 2, o: 3.8, sill: 1.6, back: GREEN, hood: 1 }, { h: 6, bay: 4.8, w: 2, o: 4, sill: 1, back: GREEN, hood: 1 }, { h: 5.4, bay: 4.8, w: 1.8, o: 2.9, sill: 1.1, back: GREEN }] }); porch(m, p, 5, { mat: W, w: 19, d: 7.5, n: 6, r: 0.95, h: 13.4, y0: 3.2, steps: 16, ped: 4.6 }); return m;
}
// Presidency, 1874: long arcaded wings in pale yellow, a clock over the porch to the lawn and College Street
function presidency() {
  const m = new Mesh(), p = PLANS.presidency.p[0], W = [M.PLASTER, 0xf1dfa8], T = [M.PLASTER, 0xf7f1e0]; block(m, p, { wall: W, trim: T, plinth: 0.9, cornice: 1.2, par: 'bal', floors: [{ h: 6.4, bay: 4.2, w: 2.3, o: 5, sill: 0.5, arch: 1, d: 1.3, back: GREEN }, { h: 6, bay: 4.2, w: 2.2, o: 4.7, sill: 0.4, arch: 1, d: 1.3, back: GREEN, rail: 1 }, { h: 5, bay: 4.2, w: 1.7, o: 3, sill: 1, back: GREEN, hood: 1 }] });
  porch(m, p, 30, { mat: T, w: 12.4, d: 5.4, n: 4, r: 0.55, h: 10.6, y0: 1.1, steps: 6, two: 1, ped: 0, bal: 1, fn: (q, w, d, y) => { q.mat(...W); q.box(0, y, 0.6, 9, 7.4, 3.2); q.mat(...T); q.box(0, y + 7.4, 0.6, 10, 0.6, 4.2); pediment(q, 9.4, 2.6, 3.4, y + 8, 0.6); clock(q, 0, y + 4, 2.25, 1.45); } }); return m;
}
// Sanskrit College, 1824: a cream Ionic front looking over the water of College Square
function sanskritCollege() { const m = new Mesh(), p = PLANS.sanskrit.p[0], W = [M.PLASTER, CREAM], T = [M.PLASTER, 0xf8f2e2]; block(m, p, { wall: W, trim: T, plinth: 0.8, cornice: 1.2, par: 1, floors: [{ h: 6, bay: 4.6, w: 1.9, o: 4, sill: 0.9, back: GREEN, hood: 1 }, { h: 5.6, bay: 4.6, w: 1.9, o: 3.7, sill: 0.8, back: GREEN, hood: 1 }] }); porch(m, p, 1, { mat: T, w: 24, d: 4.6, n: 8, r: 0.6, h: 10.4, y0: 1, steps: 5, two: 1, ped: 3.8 }); return m; }
// The Marble Palace of 1835: a rich man's Palladian house full of statues, behind tall fluted columns
function marblePalace() {
  const m = new Mesh(), p = PLANS.marble.p[0], W = [M.MARBLE, 0xf6f2e8]; block(m, p, { wall: W, plinth: 1.2, cornice: 1.3, par: 'bal', floors: [{ h: 5.4, bay: 4.4, w: 1.9, o: 3.6, sill: 1.2, arch: 1, back: BROWN, hood: 1 }, { h: 5, bay: 4.4, w: 1.8, o: 3.6, sill: 0.7, back: BROWN, hood: 1 }, { h: 3.8, bay: 4.4, w: 1.6, o: 2.2, sill: 0.8, back: BROWN }] }); porch(m, p, 1, { mat: W, w: 21, d: 5.6, n: 6, r: 0.62, h: 11.6, y0: 1.2, steps: 6, two: 1, ped: 4.2 });
  const e = mid(p, 1); m.push().move(e.x, 0, e.z).rotY(e.a); for (const s of [-1, 1]) for (const z of [9, 14, 19]) { m.mat(M.MARBLE, 0xe9e4d8); m.box(s * 7, 0, z, 1, 1.2, 1); figure(m, s * 7, 1.2, z, 1.1); } m.push().move(0, 0, 24); m.mat(M.MARBLE, 0xe9e4d8); m.lathe([[3.6, 0], [3.6, 0.7], [3.3, 0.7], [3.3, 0.4], [0.5, 0.4], [0.4, 1.8], [1.5, 2.2], [1.4, 2.3], [0.25, 2.2], [0.2, 3], [0.7, 3.2], [0.1, 3.5]], { seg: 24, crease: 40 }); m.pop(); m.pop(); return m;
}
// Jorasanko, the Tagores' house: Indian red, white lines, green louvres
function jorasanko() { const m = new Mesh(); PLANS.jorasanko.p.forEach((p, i) => block(m, p, { wall: [M.PLASTER, 0xb04a35], trim: [M.PLASTER, 0xf1e9d6], plinth: 0.7, cornice: 1, par: i ? 'bal' : 1, floors: [{ h: 4.8, bay: 3.4, w: 1.5, o: 3.2, sill: 0.6, arch: 1, back: GREEN }, { h: 4.6, bay: 3.4, w: 1.5, o: 3.2, sill: 0.5, arch: 1, back: GREEN, hood: 1 }, ...(i === 0 ? [{ h: 4.2, bay: 3.4, w: 1.4, o: 2.6, sill: 0.7, back: GREEN }] : [])] })); porch(m, PLANS.jorasanko.p[2], 1, { mat: [M.PLASTER, 0xf1e9d6], w: 12, d: 3.6, n: 6, r: 0.34, h: 7.4, y0: 0.7, steps: 3, bal: 1 }); return m; }
// St Andrew's Kirk, 1818: a Doric porch, a square tower with a clock, and a weathercock higher than any bishop liked
function stAndrews() {
  const m = new Mesh(), p = pull(PLANS.andrew.p[0], 4, 5), W = [M.PLASTER, 0xf5efdf]; const H = block(m, p, { wall: W, plinth: 1, cornice: 1.3, par: 1, floors: [{ h: 12.6, bay: 6, w: 2.4, o: 7.4, sill: 2.4, arch: 1, back: GREEN }] }); porch(m, p, 4, { mat: W, w: 14.4, d: 5.6, n: 6, r: 0.72, h: 10.4, y0: 1.2, steps: 6, ped: 3.6, plain: 1 });
  const e = mid(p, 4); m.push().move(e.x, 0, e.z).rotY(e.a).move(0, H - 0.4, -5); steeple(m, W, 6.6, 38); m.pop(); return m;
}
function steeple(m, W, w, h, stone) { // square stages, an open lantern, a spire
  m.mat(...W); let y = 0; const st = (s, k, open) => { const back = open ? DARK : GL; for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2).move(-s / 2, 0, s / 2); m.mat(...W); m.arcade(0, s, y, y + k, { n: 1, w: s * 0.36, h: k * 0.62, sill: k * 0.18, arch: 1, depth: 0.6, back }); m.pop(); } m.mat(...W); for (const a of [-1, 1]) for (const b of [-1, 1]) column(m, a * (s / 2 - 0.2), y, b * (s / 2 - 0.2), 0.3, k, 8); m.box(0, y + k, 0, s + 1, 0.6, s + 1); y += k + 0.6; };
  st(w, h * 0.2); for (let q = 0; q < 4; q++) { m.push().rotY((q * Math.PI) / 2); clock(m, 0, y - h * 0.045 - 0.3, w / 2 + 0.08, w * 0.13); m.pop(); } st(w * 0.82, h * 0.18, 1); st(w * 0.62, h * 0.13, 1); m.mat(...(stone || W)); const s = w * 0.56, k = h - y; m.lathe([[s * 0.72, 0], [s * 0.56, 0.6], [0.12, k * 0.9], [0.1, k]], { y, seg: 8, crease: 10 }); m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.8 }); m.sphere(0, y + k, 0, 0.34, 10, 6); m.box(0, y + k + 0.3, 0, 0.1, 1.2, 0.1); m.box(0.1, y + k + 1.1, 0, 1.3, 0.5, 0.08);
}
// St John's, 1787: tall columns on every side and a stone spire of 174 feet
function stJohns() {
  const m = new Mesh(), p = PLANS.john.p[0], W = [M.PLASTER, 0xf3ecd8]; const H = block(m, p, { wall: W, plinth: 0.9, cornice: 1.3, par: 'bal', floors: [{ h: 11.6, bay: 6, w: 2.2, o: 7, sill: 2, arch: 1, back: GREEN }] }); for (const i of [4, 10]) porch(m, p, i, { mat: W, w: mid(p, i).L * 0.9, d: 4, n: 8, r: 0.55, h: 9.8, y0: 0.9, steps: 4 }); porch(m, p, 7, { mat: W, w: 18, d: 4.6, n: 6, r: 0.6, h: 9.8, y0: 0.9, steps: 4, ped: 3.4 });
  const e = mid(p, 15); m.push().move(e.x, 0, e.z).rotY(e.a).move(0, H - 0.4, -6); steeple(m, [M.SANDSTONE, 0xe6d8bb], 7.4, 53 - H, [M.SANDSTONE, 0xd8c8a6]); m.pop(); return m;
}
// The Town Hall of 1813: Roman Doric, white, and steps wide enough for a procession
function townHall() { const m = new Mesh(), p = pull(PLANS.townhall.p[0], 7, 7.5), W = [M.PLASTER, 0xf8f5ea]; block(m, p, { wall: W, plinth: 1.4, cornice: 1.5, par: 'bal', floors: [{ h: 8, bay: 5.4, w: 2.1, o: 4.6, sill: 2, back: GREEN, hood: 1 }, { h: 8, bay: 5.4, w: 2.1, o: 5, sill: 1.2, back: GREEN, hood: 1 }] }); porch(m, p, 7, { mat: W, w: 25, d: 7, n: 8, r: 0.9, h: 13, y0: 2.8, steps: 14, two: 1, ped: 5, plain: 1 }); porch(m, p, 15, { mat: W, w: 20, d: 6, n: 6, r: 0.8, h: 13, y0: 0.4, two: 1, bal: 1, plain: 1 }); return m; }
// Belvedere, once the Lieutenant Governor's house, then the nation's books: long white arcades and a great outer stair
function nationalLibrary() {
  const m = new Mesh(), p = PLANS.library.p[0], W = [M.PLASTER, 0xf8f4e8]; block(m, p, { wall: W, plinth: 1, cornice: 1.2, par: 'bal', floors: [{ h: 5.6, bay: 4.8, w: 2.6, o: 4.4, sill: 0.3, arch: 1, d: 1.4, back: DARK }, { h: 7, bay: 4.8, w: 2.6, o: 5.6, sill: 0.2, arch: 1, d: 2.2, back: GREEN, rail: 1 }, { h: 4.4, bay: 4.8, w: 1.5, o: 2.4, sill: 1, back: GREEN }] }); porch(m, p, 9, { mat: W, w: 24, d: 6, n: 8, r: 0.55, h: 10.6, y0: 5.4, steps: 30, two: 1, bal: 1 }); return m;
}
// The temple of Lakshmi and Narayan at Ballygunge: three carved towers of cream stone and marble
function birlaMandir() {
  const m = new Mesh(), S = () => m.mat(M.MARBLE, 0xf0dfc0), Mb = () => m.mat(M.MARBLE, 0xf8f4ec), G = () => m.mat(M.STEEL, 0xd9b24a, { r: 0.5, metal: 0.8 }); Mb(); m.box(0, 0, 0, 46, 1.6, 40); for (let i = 0; i < 9; i++) m.box(0, 0, 20 + (8.5 - i) * 0.4, 24, (1.6 / 9) * (i + 1), 0.4); S(); m.box(0, 1.6, 0, 40, 0.8, 34);
  const shikhar = (x, z, w, h) => { m.push().move(x, 2.4, z); S(); m.box(0, 0, 0, w, h * 0.26, w); m.box(0, h * 0.26, 0, w + 1, 0.6, w + 1); const N = 18, prof = (t) => (w / 2) * (0.98 - 0.72 * Math.pow(t, 1.9)); for (let k = 0; k < N; k++) { const t = k / N, y = h * 0.26 + 0.6 + t * h * 0.6, a = prof(t) * 2, d = (h * 0.6) / N; m.box(0, y, 0, a, d * 0.72, a * 0.82); m.box(0, y, 0, a * 0.82, d * 0.72, a); m.box(0, y, 0, a * 0.62, d, a * 1.08); m.box(0, y, 0, a * 1.08, d, a * 0.62); } const y = h * 0.86 + 0.6, r = prof(1) * 1.25; m.lathe([[r * 0.7, 0], [r * 1.15, r * 0.3], [r * 1.25, r * 0.6], [r * 1.1, r * 0.95], [r * 0.6, r * 1.2], [r * 0.4, r * 1.3]], { y, seg: 20, crease: 60 }); G(); finial(m, 0, y + r * 1.3, 0, r * 0.5); m.mat(M.PAINT, 0xe05a2a); m.box(0.9, y + r * 1.3 + r * 1.1, 0, 1.6, 0.7, 0.05); m.pop(); };
  shikhar(0, -7, 13, 44); shikhar(-14.5, -6, 9, 29); shikhar(14.5, -6, 9, 29); S(); for (let q = 0; q < 1; q++) { m.push().move(0, 0, 0); m.box(0, 9.6, 8, 38, 1.1, 14); for (let i = 0; i < 8; i++) for (const z of [2.4, 14.2]) column(m, -17.5 + i * 5, 2.4, z, 0.5, 7.2, 10); m.pop(); } for (const x of [-13, 0, 13]) { Mb(); m.push().move(x, 10.7, 8); m.box(0, 0, 0, x ? 8 : 11, 0.6, x ? 8 : 11); dome(m, 0, 0.6, 0, x ? 3.6 : 5, x ? 3.2 : 4.6, 24, 1); m.pop(); S(); } m.mat(...DARK); for (const x of [-14.5, 0, 14.5]) m.box(x, 2.4, x ? -1.45 : -0.45, 2.6, 5, 0.1); return m;
}

$28 = { indianMuseum: indianMuseum, grandHotel: grandHotel, METRO: METRO, metropolitan: metropolitan, tipuMosque: tipuMosque, medicalCollege: medicalCollege, presidency: presidency, sanskritCollege: sanskritCollege, marblePalace: marblePalace, jorasanko: jorasanko, stAndrews: stAndrews, stJohns: stJohns, townHall: townHall, nationalLibrary: nationalLibrary, birlaMandir: birlaMandir }; __reg["src/world/landmarks/civic.js"] = $28;
}
// ---- src/world/landmarks/index.js
{
const A = $26; const B = $27; const C = $28; const PLANS = $12.PLANS;
// Where each landmark stands (metres from the origin, degrees clockwise from east) and what the suit's scanner says.




const on = (k, f, n, h, t) => ({ f, x: PLANS[k].x, z: PLANS[k].z, a: 0, n, h, t, plan: k });
const PLACES = [
  { f: 'howrahBridge', x: -1758, z: -2490.5, a: 14.75, n: 'Howrah Bridge', h: 95, big: 1, t: 'Rabindra Setu, opened 1943. A cantilever truss with no nuts or bolts in the main span, only rivets.' },
  { f: 'vidyasagarSetu', x: -3732.5, z: 584, a: 40.42, n: 'Vidyasagar Setu', h: 130, big: 1, t: 'Opened 1992. India\'s longest cable-stayed bridge when built, 457 metres between pylons.' },
  { f: 'victoriaMemorial', x: -2195, z: 1954, a: 11, n: 'Victoria Memorial', h: 66, big: 1, t: 'White Makrana marble, finished 1921. The bronze Angel on the dome turns with the wind.' },
  { f: 'howrahStation', x: -2137, z: -2238.6, a: -64.9, n: 'Howrah Station', h: 40, t: 'Red brick terminus with eight square towers, opened 1905. One of the busiest stations in the world.' },
  { f: 'writersBuilding', x: -1470, z: -1202.5, a: 21, n: 'Writers\' Building', h: 32, t: 'Built in 1777 for the clerks of the East India Company. Minerva stands over the portico.' },
  { f: 'gpo', x: -1700, z: -925, a: 21, n: 'General Post Office', h: 50, t: 'White dome of 1868, on part of the site of the first Fort William.' },
  { f: 'highCourtTower', x: -2103, z: -619, a: 21, n: 'High Court', h: 60, t: 'India\'s oldest High Court. Its 1872 building follows the Cloth Hall at Ypres.' },
  { f: 'rajBhavanDome', x: -1693, z: -520, y: 18.9, a: 20, n: 'Raj Bhavan', h: 40, t: 'Governor\'s residence, completed 1803 and modelled on Kedleston Hall.' },
  { f: 'stPauls', x: -1781, z: 2034, a: 190, n: 'St Paul\'s Cathedral', h: 66, t: 'Indo-Gothic cathedral of 1847. The tower was rebuilt after the 1934 earthquake.' },
  { f: 'shaheedMinar', x: -1500, z: -23, a: 0, n: 'Shaheed Minar', h: 54, t: '48 metres tall. Egyptian base, Syrian shaft, Turkish dome.' },
  { f: 'planetarium', x: -1704, z: 1891, a: 7, n: 'Birla Planetarium', h: 38, t: 'Opened 1963 and shaped like the Buddhist stupa at Sanchi.' },
  { f: 'edenGardens', x: -2116, z: -222, a: 0, n: 'Eden Gardens', h: 78, big: 1, t: 'Cricket has been played here since 1864.' },
  { f: 'tower42', x: -1454, z: 1575, a: 16, n: 'The 42', h: 276, big: 1, t: 'The tallest building in Kolkata, about 260 metres and 65 floors.' },
  { f: 'clockTower', x: -1192, z: 330, a: 8, n: 'New Market', h: 42, t: 'The covered market of 1874. If you can name it, someone here sells it.' },
  { f: 'prinsepGhat', x: -3369, z: 680, a: 128, n: 'Prinsep Ghat', h: 18, t: 'Palladian porch of 1843, in memory of the scholar James Prinsep.' },
  { f: 'nakhoda', x: -801, z: -1663, a: 7, n: 'Nakhoda Mosque', h: 50, t: 'Red sandstone, 1926. The principal mosque of the city.' },
  { f: 'kalighat', x: -2249, z: 4688, a: -4, n: 'Kalighat Temple', h: 34, t: 'The present temple dates from 1809. The city may take its name from here.' },
  { f: 'saltLakeStadium', x: 4639, z: -714, a: 0, n: 'Salt Lake Stadium', h: 84, big: 1, t: 'Vivekananda Yuba Bharati Krirangan, home of the Kolkata derby.' },
  { f: 'scienceDome', x: 3294, z: 2619, a: 6, n: 'Science City', h: 32, t: 'Science centre by the Eastern Bypass, opened 1997.' },
  { f: 'biswaBanglaGate', x: 11093, z: -1776, a: 27, n: 'Biswa Bangla Gate', h: 62, big: 1, t: 'A ring gallery hung from two crossing arches at the entrance to New Town.' },
  { f: 'talaTank', x: 1529, z: -5248, a: 14, n: 'Tala Tank', h: 40, t: 'Riveted steel, 1911. One of the largest overhead water tanks in the world.' },
  { f: 'dakshineswar', x: -648, z: -10217, a: -6, n: 'Dakshineswar', h: 42, big: 1, t: 'Nine-spired temple founded by Rani Rashmoni in 1855, with twelve Shiva shrines on the river.' },
  { f: 'belurMath', x: -769, z: -7728, a: -17, s: 0.86, n: 'Belur Math', h: 44, t: 'Headquarters of the Ramakrishna Mission. Its temple of 1938 blends several faiths\' forms.' },
  { f: 'ballyBridge', x: -1030, z: -10007, a: -5.33, n: 'Vivekananda Setu', h: 34, big: 1, t: 'Road and rail bridge at Bally, opened 1931.' },
  { f: 'niveditaSetu', x: -1002, z: -9960, a: -5.26, n: 'Nivedita Setu', h: 36, big: 1, t: 'Opened 2007 beside its older neighbour.' },
  on('museum', 'indianMuseum', 'Indian Museum', 24, 'Built round a great court in 1875. The oldest museum in the country.'),
  on('grand', 'grandHotel', 'The Grand', 26, 'The white hotel of Chowringhee, with an arcade over the pavement.'),
  { f: 'metropolitan', x: -1287, z: -46, a: 0, n: 'Metropolitan Building', h: 42, t: 'Once the grandest department store east of Suez, 1905.' },
  on('tipu', 'tipuMosque', 'Tipu Sultan Mosque', 24, 'Built in 1842 by the youngest son of Tipu Sultan.'),
  on('medical', 'medicalCollege', 'Medical College', 25, 'The hospital of 1852 behind its giant columns.'),
  on('presidency', 'presidency', 'Presidency', 30, 'The main building opened in 1874.'),
  on('sanskrit', 'sanskritCollege', 'Sanskrit College', 18, 'Founded in 1824, looking over College Square.'),
  on('marble', 'marblePalace', 'Marble Palace', 22, 'A private palace of 1835, named after its many marbles.'),
  on('jorasanko', 'jorasanko', 'Jorasanko Thakurbari', 17, 'The house of the Tagores.'),
  on('andrew', 'stAndrews', 'St Andrew\'s Church', 52, 'The Scottish kirk of 1818.'),
  on('john', 'stJohns', 'St John\'s Church', 54, 'The city\'s first cathedral, 1787.'),
  on('townhall', 'townHall', 'Town Hall', 25, 'Roman Doric, 1813.'),
  on('library', 'nationalLibrary', 'National Library', 20, 'Belvedere House, home of the largest library in the country.'),
  { f: 'birlaMandir', x: 108, z: 3556, a: -75, n: 'Birla Mandir', h: 50, t: 'Temple of Lakshmi and Narayan at Ballygunge.' },
];
function buildLandmark(k) { const p = PLACES[k], m = (A[p.f] || B[p.f] || C[p.f])(); if (p.s) { for (let i = 0; i < m.p.length; i++) m.p[i] *= p.s; } return m.build(); }
const placeRot = (p) => { const a = (-p.a * Math.PI) / 180; return [0, Math.sin(a / 2), 0, Math.cos(a / 2)]; };

$29 = { PLACES: PLACES, buildLandmark: buildLandmark, placeRot: placeRot }; __reg["src/world/landmarks/index.js"] = $29;
}
// ---- src/world/worker.js
{
const HALF = $13.HALF; const ihash = $13.ihash; const rnd = $13.rnd; const decode = $13.decode; const sdfAt = $13.sdfAt; const Buf = $13.Buf; const FLOOR_H = $13.FLOOR_H; const heightOf = $13.heightOf; const lineGeo = $13.lineGeo; const TS = $13.TS; const NT = $13.NT; const BAY_W = $13.BAY_W; const building = $22.building; const ground = $24.ground; const trees = $23.trees; const Mesh = $0.Mesh; const triangulate = $0.triangulate; const STRIDE = $0.STRIDE; const M = $3.MAT_IDS; const buildLandmark = $29.buildLandmark; const buildBVH = $1.buildBVH;
// City geometry worker: receives requests, builds tiles from build.js, ground.js and greens.js, runs jobs for other modules.









function tile(ti, lod) {
  const i = ti % NT, j = Math.floor(ti / NT), hx = TS / 2; const B = new Buf(16, 16384), props = { tank: [], roof: [] }; const X0 = i * TS - HALF, Z0 = j * TS - HALF; let top = 0; const b0 = $13.C.bStart[ti], b1 = $13.C.bStart[ti + 1];
  for (let bi = b0; bi < b1; bi++) top = Math.max(top, building(B, bi, hx, hx, lod, props)); // vertices are tile-local (0..512) so subtract half
  const g = ground(ti, lod), tr = trees(ti, lod === 3 ? 0 : lod); const o = B.out(); for (const k of ['tank', 'roof']) { const a = props[k], st = k === 'tank' ? 4 : 5; for (let q = 0; q < a.length; q += st) { a[q] += X0; a[q + 2] += Z0; } props[k] = new Float32Array(a); }
  const nb = b1 - b0, s0 = $13.C.vs[b0], s1 = $13.C.vs[b1]; const cs = new Uint32Array(nb + 1), ch = new Float32Array(nb), cv = new Float32Array((s1 - s0) * 2), cst = new Uint8Array(nb); for (let k = 0; k < nb; k++) { cs[k] = $13.C.vs[b0 + k] - s0; ch[k] = heightOf($13.C.hq[b0 + k]); cst[k] = $13.C.st[b0 + k]; } cs[nb] = s1 - s0; for (let k = s0; k < s1; k++) { cv[(k - s0) * 2] = $13.C.vx[k] + X0; cv[(k - s0) * 2 + 1] = $13.C.vz[k] + Z0; }
  return { t: 'tile', id: ti, lod, b: o, g, trees: tr, props, top, coll: { s: cs, h: ch, v: cv, st: cst } };
}
// whole-city silhouette: larger buildings only, grouped in 4x4 tiles
function region(ri, rj) { const B = new Buf(16, 16384), cx = (ri * 4 + 2) * TS - HALF, cz = (rj * 4 + 2) * TS - HALF; let top = 0; const gs = []; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const ti = (rj * 4 + b) * NT + ri * 4 + a, n = $13.C.bStart[ti + 1] - $13.C.bStart[ti]; const X0 = (ri * 4 + a) * TS - HALF, Z0 = (rj * 4 + b) * TS - HALF; const keep = Math.max(Math.ceil(n * 0.34), Math.min(n, 60)); let c = 0; for (let bi = $13.C.bStart[ti]; bi < $13.C.bStart[ti + 1] && c < keep; bi++, c++) top = Math.max(top, building(B, bi, cx - X0, cz - Z0, 2, null)); gs.push(ti); } return { t: 'region', id: rj * (NT / 4) + ri, b: B.out(), top }; }
// far ground: one coarse mesh per region
function regionGround(ri, rj) { const parts = []; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const ti = (rj * 4 + b) * NT + ri * 4 + a; parts.push(ground(ti, 2)); } let nv = 0, ni = 0, fv = 0, fi = 0; for (const p of parts) { nv += p.vb.byteLength / 20; ni += p.n; if (p.fly) { fv += p.fly.verts; fi += p.fly.n; } } const vb = new Uint8Array(nv * 20), i16 = new Int16Array(vb.buffer), ib = new Uint32Array(ni), fb = new Uint8Array(fv * STRIDE), ff = new Float32Array(fb.buffer), fx = new Uint32Array(fi); let o = 0, q = 0, fo = 0, fq = 0, wt = 0; parts.forEach((p, k) => { const a = k % 4, b = k >> 2, dx = (a - 1.5) * TS, dz = (b - 1.5) * TS; const src = new Uint8Array(p.vb); vb.set(src, o * 20); const n = src.length / 20; for (let v = 0; v < n; v++) { const w = (o + v) * 10; i16[w] = Math.round((i16[w] / 32 + dx) * 16); i16[w + 1] = Math.round(i16[w + 1] / 2); i16[w + 2] = Math.round((i16[w + 2] / 32 + dz) * 16); } for (let v = 0; v < p.n; v++) ib[q++] = p.ib[v] + o; o += n; wt |= p.water; if (p.fly) { fb.set(new Uint8Array(p.fly.vb), fo * STRIDE); for (let v = 0; v < p.fly.verts; v++) { ff[(fo + v) * 6] += dx; ff[(fo + v) * 6 + 2] += dz; } for (let v = 0; v < p.fly.n; v++) fx[fq++] = p.fly.ib[v] + fo; fo += p.fly.verts; } }); return { vb: vb.buffer, ib, n: ni, water: wt, fly: fv ? { vb: fb.buffer, ib: fx, n: fi } : null }; }

// coarse land-cover map for distant ground: r built density, g greenery, b water, a mean height
function landcover() { const N = 1024, s = N / (2 * HALF), d = new Float32Array(N * N * 4); const n = $13.C.nv.length; let ti = 0; for (let bi = 0; bi < n; bi++) { while ($13.C.bStart[ti + 1] <= bi) ti++; const X0 = (ti % NT) * TS - HALF, Z0 = Math.floor(ti / NT) * TS - HALF, o = $13.C.vs[bi], m = $13.C.nv[bi]; let a = 0, cx = 0, cz = 0; for (let k = 0; k < m; k++) { const q = (k + 1) % m; a += $13.C.vx[o + k] * $13.C.vz[o + q] - $13.C.vx[o + q] * $13.C.vz[o + k]; cx += $13.C.vx[o + k]; cz += $13.C.vz[o + k]; } const x = Math.floor((X0 + cx / m + HALF) * s), z = Math.floor((Z0 + cz / m + HALF) * s); if (x < 0 || z < 0 || x >= N || z >= N) continue; const k = (z * N + x) * 4; d[k] += a / 2; d[k + 3] = Math.max(d[k + 3], heightOf($13.C.hq[bi])); }
  const o = new Uint8Array(N * N * 4), cell = (1 / s) ** 2; for (let k = 0; k < N * N; k++) { o[k * 4] = Math.min(255, (d[k * 4] / cell) * 330); o[k * 4 + 3] = Math.min(255, d[k * 4 + 3] * 4); const x = ((k % N) + 0.5) / s - HALF, z = (Math.floor(k / N) + 0.5) / s - HALF; const w = sdfAt(x, z); if (w > 0) o[k * 4 + 2] = 255; o[k * 4 + 1] = 70; }
  for (const p of $13.C.P) { const g = { 0: 235, 1: 200, 3: 160, 4: 255, 5: 190, 7: 210, 9: 205 }[p.type], w = p.type === 2; if (g === undefined && !w) continue; const r = p.rs[0]; for (let b = Math.max(0, Math.floor((p.bb[1] + HALF) * s)); b <= Math.min(N - 1, Math.floor((p.bb[3] + HALF) * s)); b++) { const z = (b + 0.5) / s - HALF, xs = []; for (let q = 0, k = r.length - 1; q < r.length; k = q++) if (r[q][1] > z !== r[k][1] > z) xs.push(((r[k][0] - r[q][0]) * (z - r[q][1])) / (r[k][1] - r[q][1]) + r[q][0]); xs.sort((a, c) => a - c); for (let q = 0; q + 1 < xs.length; q += 2) for (let a = Math.max(0, Math.ceil((xs[q] + HALF) * s - 0.5)); a <= Math.min(N - 1, Math.floor((xs[q + 1] + HALF) * s - 0.5)); a++) { const k = (b * N + a) * 4; if (w) o[k + 2] = 200; else o[k + 1] = g; } } }
  // unbuilt fringe land is green
  for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) { const k = (z * N + x) * 4; if (o[k] < 12 && o[k + 1] === 70 && o[k + 2] === 0) { let s2 = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) s2 += o[k + (b * N + a) * 4]; if (s2 < 90) o[k + 1] = 205; } } return { N, d: o }; }

// helpers handed to job functions: job(C, args, TOOLS) -> plain object with typed arrays
const TOOLS = { Mesh, triangulate, buildBVH, ihash, rnd, sdfAt, heightOf, lineGeo, building, Buf, M, FLOOR_H, BAY_W, TS, NT, HALF };
const xfer = (o, a = []) => { if (!o || typeof o !== 'object') return a; if (o instanceof ArrayBuffer) a.push(o); else if (ArrayBuffer.isView(o)) a.push(o.buffer); else for (const k in o) xfer(o[k], a); return [...new Set(a)]; };
const send = (m) => postMessage(m, xfer(m));
onmessage = async (e) => {
  const m = e.data; try {
    if (m.t === 'init') { await decode(m.buf); const L = $13.C.L; const lh = new Float32Array(L.length * 7); L.forEach((l, i) => lh.set([l.c, l.one, l.br, l.w, l.name, l.s, l.n], i * 7)); send({ t: 'ready', names: $13.C.names, bn: $13.C.meta.bn || {}, pois: $13.C.meta.pois, buildings: $13.C.meta.buildings, sdf: $13.C.sdf.slice(), sn: $13.C.sn, land: landcover(), lines: { lh, x: $13.C.PX.slice(), z: $13.C.PZ.slice(), y: $13.C.ly.slice(), j: $13.C.lj.slice(), c: $13.C.lc.slice() }, counts: $13.C.bStart.slice() }); }
    else if (m.t === 'tile') { const r = tile(m.id, m.lod); r.ver = m.ver; send(r); }
    else if (m.t === 'landmark') { const r = buildLandmark(m.k); r.t = 'landmark'; r.k = m.k; const f = new Float32Array(r.vb), pos = new Float32Array(r.verts * 3); for (let i = 0; i < r.verts; i++) { pos[i * 3] = f[i * 6]; pos[i * 3 + 1] = f[i * 6 + 1]; pos[i * 3 + 2] = f[i * 6 + 2]; } r.bvh = buildBVH(pos, r.ib); send(r); }
    else if (m.t === 'job') { const mod = await __imp(m.url, "src/world/worker.js"); const r = await mod[m.fn]($13.C, m.args, TOOLS); const out = { t: 'job', id: m.id, r }; send(out); }
    else if (m.t === 'region') { const r = region(m.i, m.j); r.g = regionGround(m.i, m.j); send(r); }
  } catch (err) { postMessage({ t: 'error', msg: String(err.stack || err), id: m.id, job: m.t === 'job' }); }
};

$30 = {  }; __reg["src/world/worker.js"] = $30;
}
