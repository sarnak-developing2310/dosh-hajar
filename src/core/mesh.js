// Procedural mesh builder. Pure JavaScript (no GL calls) so it also runs inside the worker.
// Packed vertex, 24 bytes: position f32x3, normal 10-10-10-2, colour u8x4 (rgb tint, ambient occlusion), material u8x4.
// Material bytes: [layer | 128 = tint A | 64 = tint B, roughness (128 = as texture), emissive (>=128 = night only), metalness]
export const STRIDE = 24;
const packN = (x, y, z) => { const q = (v) => (Math.max(-511, Math.min(511, Math.round(v * 511))) & 1023); return (q(x) | (q(y) << 10) | (q(z) << 20)) >>> 0; };
export const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

export class Mesh {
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

export const area2 = (p) => { let a = 0; for (let k = 0, n = p.length; k < n; k++) { const q = p[(k + 1) % n]; a += p[k][0] * q[1] - q[0] * p[k][1]; } return a; };

// Ear-clipping triangulation with optional holes (bridged into the outline).
export function triangulate(outer, holes) {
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
