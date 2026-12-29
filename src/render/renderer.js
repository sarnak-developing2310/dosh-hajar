// Frame pipeline: shadows -> G-buffer -> AO -> reflections -> clouds -> lighting -> lamps -> effects -> TAA -> post.
import { gl, caps, initGL, Program, texture, target, framebuffer, bindTarget, fullscreen, FS_VS, genMips, state, UBO, bindBlocks, buffer, vao, rawDepth } from '../core/gl.js';
import { FRAME_FIELDS } from '../glsl/common.js';
import * as P from '../glsl/passes.js';
import { Sky } from './sky.js';
import { Palette } from './palette.js';
import { Post } from './post.js';
import { FX } from './fx.js';
import { m4Mul, m4Invert, viewFromBasis, cross, norm, dot, clamp, DEG, sat, smooth } from '../core/math.js';

export const QUALITY = {
  low: { scale: 0.62, px: 0.48, out: 1.1, dpr: 1.0, sh: 1024, taps: 6, ssr: 14, paint: 0, far: 0.6, detail: 0.55, trees: 0.5, traffic: 0.5, sl: 1, st: 3, sn: 8, gi: 0 },
  medium: { scale: 0.72, px: 0.85, out: 1.7, dpr: 1.25, sh: 2048, taps: 8, ssr: 20, paint: 2.6, far: 0.85, detail: 0.8, trees: 0.8, traffic: 0.8, sl: 2, st: 3, sn: 14, gi: 1 },
  high: { scale: 0.82, px: 1.25, out: 2.3, dpr: 1.5, sh: 2048, taps: 10, ssr: 28, paint: 3, far: 1, detail: 1.0, trees: 1.0, traffic: 1.0, sl: 2, st: 4, sn: 18, gi: 1 },
  ultra: { scale: 1.0, px: 2.6, out: 5, dpr: 2.0, sh: 2048, taps: 12, ssr: 44, paint: 3.4, far: 1, detail: 1.25, trees: 1.2, traffic: 1.2, sl: 3, st: 5, sn: 26, gi: 1 },
};
const P_deck = (w) => w.deck < 0.8; // under a closed sky there is no sun to throw cloud shadows
const HALTON = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

// Direct sunlight colour through hazy air. Kept for older callers; the light itself now comes from render/palette.js.
export function sunTransmittance(sinEl, haze, alt = 0) {
  const Rg = 6360, Rt = 6460; const p = [0, Rg + 0.05 + alt / 1000], d = [Math.sqrt(Math.max(0, 1 - sinEl * sinEl)), sinEl]; const b = p[1] * d[1];
  const ground = b * b - (p[1] * p[1] - Rg * Rg); if (d[1] < 0 && ground > 0) return [0, 0, 0]; const t = -b + Math.sqrt(b * b - (p[1] * p[1] - Rt * Rt)); const od = [0, 0, 0]; const n = 48; let pt = 0; const hz = haze * 1000;
  for (let i = 0; i < n; i++) { const f = (i + 1) / n, nt = t * f * f, dt = nt - pt, m = pt + dt / 2; pt = nt; const x = d[0] * m, y = p[1] + d[1] * m; const h = Math.hypot(x, y) - Rg; const R = Math.exp(-h / 8), M = Math.exp(-h / 0.95), oz = Math.max(0, 1 - Math.abs(h - 25) / 15), bg = 1.1e-3 * Math.exp(-h / 1.8); const s = [5.802e-3, 13.558e-3, 33.1e-3], o = [0.65e-3, 1.881e-3, 0.085e-3], sc = [0.93, 0.97, 1], ab = [0.045, 0.075, 0.135]; for (let k = 0; k < 3; k++) od[k] += dt * (s[k] * R + o[k] * oz + bg + hz * M * (sc[k] + ab[k]) * 0.62); }
  return od.map((q) => Math.exp(-q));
}

const SLICES = 16; // parts of the outermost shadow map
export class Renderer {
  constructor(canvas, quality = 'high') {
    this.canvas = canvas; initGL(canvas); bindBlocks({ Frame: 0 }); this.ubo = new UBO(0, FRAME_FIELDS); this.q = { ...QUALITY[quality] }; this.qName = quality; this.scale = this.q.scale;
    this.sky = new Sky(); this.palette = new Palette(); this.pal = new Float32Array(144); this.sh = new Float32Array(36); this.cloudOff = [0, 0]; this.cloudT = 0; const T = { SHTAPS: this.q.taps };
    this.makeAir(); this.pAOB = new Program('aoblur', FS_VS, P.AOBLUR_FS); this.pSSR = new Program('ssr', FS_VS, P.SSR_FS); this.pRB = new Program('refblur', FS_VS, P.REFBLUR_FS); this.pLight = new Program('light', FS_VS, P.LIGHT_FS, T);
    this.pLamp = new Program('lamp', P.LAMP_VS, P.LAMP_FS); this.pTAA = new Program('taa', FS_VS, P.TAA_FS); this.post = new Post(); this.air = new FX(); // rain, dust, steam, petals, kites: see fx.js
   
    this.black = texture({ w: 1, h: 1, data: new Uint8Array([0, 0, 0, 0]) }); this.white = texture({ w: 1, h: 1, data: new Uint8Array([255, 255, 255, 255]) });
    this.height = target(512, 512, ['r16f'], { mips: true, depth: true }); this.hgt = { x: 1e9, z: 1e9, half: 1024, on: 0, stale: true };
    this.makeShadows(); this.casc = [0, 1, 2, 3].map(() => null); this.frameNo = 0; this.first = true; this.prev = null; this.t = {}; this.queries = []; this.profile = false; this.gpu = {};
    this.rooms = []; this.cuts = []; this.under = 0; this.maxLamps = 420; this.lampData = new Float32Array(this.maxLamps * 12); this.lampBuf = buffer(this.lampData, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW); this.lampVAO = vao([0, 1, 2].map((l) => ({ b: this.lampBuf, loc: l, n: 4, stride: 48, off: l * 16, div: 1 }))); this.lampN = 0;
    // picture settings others may change: fade 0..1 (to black), paint 0..1.5 (brush filter), grain, mblur, vignette, bias (exposure factor)
    this.fx = { vignette: 0.16, aberr: 0.003, sharpen: 1.1, damage: 0, boost: 0, grain: 1, fade: 0, mblur: 0.4, bias: 1, paint: 1 }; this.resize();
  }
  makeAir() { const q = this.q; this.pAO = new Program('ao', FS_VS, P.AO_FS, { SL: q.sl, ST: q.st }); this.pShaft = new Program('shaft', FS_VS, P.SHAFT_FS, { SN: q.sn }); }
  makeShadows() { const s = this.q.sh; this.shadow = texture({ kind: 'array', w: s, h: s, d: 5, fmt: 'd16', compare: true }); this.shadowZ = rawDepth(this.shadow); this.far = null; this.farL = 3; this.shFB = [0, 1, 2, 3, 4].map((l) => framebuffer([], { t: this.shadow, layer: l })); }
  setQuality(name) { if (name === this.qName) return; const o = this.q; this.q = { ...QUALITY[name] }; this.qName = name; this.top = 0; if (o.sh !== this.q.sh) { gl.deleteTexture(this.shadow.tex); this.makeShadows(); this.casc = [null, null, null, null]; } if (o.sl !== this.q.sl || o.st !== this.q.st || o.sn !== this.q.sn) this.makeAir(); if (o.taps !== this.q.taps) this.pLight = new Program('light', FS_VS, P.LIGHT_FS, { SHTAPS: this.q.taps }); this.w = 0; this.resize(); }
  setScale(s) { s = clamp(s, 0.38, 1); if (Math.abs(s - this.scale) < 0.02) return; this.scale = s; this.allocRender(); }
  resize() {
    const c = this.canvas, dpr = Math.min(window.devicePixelRatio || 1, this.q.dpr, Math.sqrt((this.q.out * 1e6) / Math.max(1, c.clientWidth * c.clientHeight))), w = Math.max(320, Math.round(c.clientWidth * dpr)), h = Math.max(200, Math.round(c.clientHeight * dpr)); if (w === this.w && h === this.h) return false;
    this.w = c.width = w; this.h = c.height = h; const was = this.top; this.top = Math.min(this.q.scale, Math.sqrt((this.q.px * 1e6) / (w * h))); /* q.out and q.px: millions of dots on the screen and in the picture behind it, whatever the size of the window */ this.scale = was && this.scale < was - 0.01 ? Math.max(0.4, (this.scale / was) * this.top) : this.top; [this.hist0, this.hist1].forEach((t) => t && t.free()); this.hist0 = target(w, h, ['rgba16f']); this.hist1 = target(w, h, ['rgba16f']); this.hi = 0; this.post.resize(w, h);
    this.allocRender(); return true;
  }
  allocRender() {
    const w = Math.max(160, Math.round(this.w * this.scale)), h = Math.max(100, Math.round(this.h * this.scale)); [this.g, this.hdr, this.ssr, this.ao0, this.ao1].forEach((t) => t && t.free());
    this.g = target(w, h, ['rgba8', 'rgb10a2', 'rgba8', 'rg16f'], { depth: true, filter: 'nearest' }); this.hdr = target(w, h, ['rgba16f']); if (this.hdrZ) gl.deleteFramebuffer(this.hdrZ.fb); this.hdrZ = framebuffer([{ t: this.hdr.t }], { t: this.g.depth }); const aw = Math.ceil(w / 2), ah = Math.ceil(h / 2); this.ssr = target(aw, ah, ['rgba16f']); this.ssr1 && this.ssr1.free(); this.ssr1 = target(aw, ah, ['rgba16f']); this.shaft && this.shaft.free(); this.shaft = target(Math.ceil(w / 4), Math.ceil(h / 4), ['rgba16f']); this.ao0 = target(aw, ah, ['rgba16f', 'r11g11b10']); this.ao1 = target(aw, ah, ['rgba16f', 'r11g11b10']);
    this.dist && this.dist.free(); this.dist = target(aw, ah, ['rg16f']); this.rw = w; this.rh = h; this.first = true;
  }
  warm(list) { list.forEach((p) => p.finish()); }
  mark(name) { if (!this.profile || !caps.timer) return; const T = caps.timer; if (this.curQ) { gl.endQuery(T.TIME_ELAPSED_EXT); this.queries.push(this.curQ); this.curQ = null; } if (name) { const q = gl.createQuery(); gl.beginQuery(T.TIME_ELAPSED_EXT, q); this.curQ = { q, name }; } this.queries = this.queries.filter((e) => { if (!gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) return true; const ms = gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6; this.gpu[e.name] = (this.gpu[e.name] ?? ms) * 0.9 + ms * 0.1; gl.deleteQuery(e.q); return false; }); }
  // room: value returned by addRoom, keeps the light inside that box (0 = open air)
  addLamp(x, y, z, r, cr, cg, cb, dx = 0, dy = 0, dz = 0, cone = 0, room = 0) { if (this.lampN >= this.maxLamps) return; const d = this.lampData, o = this.lampN++ * 12; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = r; d[o + 4] = cr; d[o + 5] = cg; d[o + 6] = cb; d[o + 7] = room; d[o + 8] = dx; d[o + 9] = dy; d[o + 10] = dz; d[o + 11] = cone; }
  // Interior box for this frame; call from begin(). Returns its number for addLamp, 0 when full.
  addRoom(o) { if (this.rooms.length >= 24) return 0; this.rooms.push(o); return this.rooms.length; }
  // Hole in the street mesh for this frame (stairs down); call from begin().
  addCut(o) { if (this.cuts.length < 12) this.cuts.push(o); }
  setBoxes(cam) {
    const U = this.ubo, p = cam.p; U.set('uMisc2', [this.rooms.length, this.cuts.length, this.under, this.farL]);
    this.rooms.forEach((o, i) => { const a = o.amb || [0.3, 0.26, 0.22], y = o.yaw || 0; U.set('uRoom', [o.x - p[0], o.y - p[1], o.z - p[2], Math.cos(y), o.hx, o.hy, o.hz, Math.sin(y), a[0], a[1], a[2], o.sky || 0], i * 12); });
    this.cuts.forEach((o, i) => { const y = o.yaw || 0; U.set('uCut', [o.x - p[0], o.z - p[2], o.hx, o.hz, Math.cos(y), Math.sin(y), 0, 0], i * 8); });
  }

  // Turns the colour script into this frame's light. Reads env.day, hour, sun, moonTrue, moonLit, the weather numbers, clouds or kind.
  setLight(env, dt) {
    const L = this.palette.update(env, dt), U = this.ubo, ev = (this.ev = L.ev), P = this.pal, el = L.el, w = L.w; const put = (i, n, k = 1, a = 0) => { const c = L.scene(n, k), o = i * 4; P[o] = c[0]; P[o + 1] = c[1]; P[o + 2] = c[2]; P[o + 3] = a; };
    // the sky is a function of the game's clock: the same moment always shows the same clouds, and a time-lapse streams them
    const T = ((env.day ?? 0) * 24 + env.hour) * 3600, dT = T - this.cloudT; this.lapse = clamp(dT > 0 && dT < 4000 ? dT / Math.max(dt, 1e-3) : 1, 1, 400); this.cloudT = T; this.cloudOff[0] = -7.2 * T; this.cloudOff[1] = -4.1 * T; // a steady breeze from the south-east, 8 m/s
    for (let i = 0; i < 5; i++) { put(i, 'a' + i); put(5 + i, 's' + i); } put(10, 'gT', L.num('gTs')); put(11, 'gW', L.num('gWs')); put(12, 'gA', L.num('gAs')); put(13, 'gB', 1, L.num('gBs')); put(14, 'dk0', 1, w.deck); put(15, 'dk1', 1, 0.55 + 0.45 * w.cool); put(16, 'dk2', 1, w.cool); put(17, 'lit', 1.12); put(18, 'body'); put(19, 'shade'); put(20, 'base'); put(21, 'rim', 1.5); put(22, 'high', L.num('highS'), w.cir * (1 - w.deck * 0.9)); put(23, 'fogN', 1, L.day > 0.5 ? 0.35 : 0.5); put(24, 'fogF', 1, w.mac * (1 - w.deck * 0.9)); put(25, 'edge', 1, L.num('edgeS')); put(26, 'watD', 1, L.moonlit); put(27, 'watS', 1, L.shaft);
    const day = env.day ?? 0, sm = env.sun; const lst = ((280.46062 + 360.98564737 * (9752.5 + day + (env.hour - 5.5) / 24) + 88.3639) % 360) * DEG; const nite = smooth(2.5, -7, el);
    P.set([ev, L.num('stars') * (1 - w.deck * 0.97) * (1 - 0.6 * w.dust), L.num('side'), el * DEG], 112); P.set([sm[0], sm[1], sm[2], smooth(-1.6, -0.5, el) * (1 - smooth(0.25, 0.85, w.deck))], 116); P.set([lst, w.cum, w.tow, this.cloudT], 120); { const c = L.col('key'); P.set([c[0], c[1], c[2], L.keyS], 124); } { const k = (1 / ev) * 0.075; P.set([1.0 * k, 0.6 * k, 0.4 * k, nite * (env.lamps ?? nite) * (1 + w.deck * 0.35)], 128); } P.set([L.day, 1150, 0.70 * (1 - smooth(0.3, 0.8, w.deck)), 0.0017 * L.num('mist') * (1 - 0.8 * smooth(0.3, 1.2, env.wind ?? 0.3)) * (1 - 0.8 * w.rain) * (env.mist ?? 1)], 132); P.set(this.meteor || [0, 1, 0, 0], 136);
    // key light: the sun, a soft glow from its side at twilight, then the moon or the open sky
    let dir, k = L.keyS; const md = env.moonTrue || env.moon || [0.3, 0.8, 0.5]; const byMoon = el < -10.5; if (!byMoon) { const e = (5.5 + 3 * Math.log(1 + Math.exp((el - 5.5) / 3))) * DEG, h = Math.hypot(sm[0], sm[2]) || 1; dir = el > 14 ? sm : [(sm[0] / h) * Math.cos(e), Math.sin(e), (sm[2] / h) * Math.cos(e)]; k *= smooth(-10.5, -8.5, el); } else { const u = L.moonlit; dir = md[1] > 0.12 && u > 0.05 ? md : norm([0.25, 0.93, 0.28]); k *= smooth(-10.5, -12.5, el); }
    this.keyDir = dir; this.isSun = !byMoon; const kc = L.col('key'), E = (k * Math.PI) / ev; this.keyCol = [kc[0] * E, kc[1] * E, kc[2] * E]; env.key = dir; env.isSun = !byMoon; env.keyCol = this.keyCol; env.night = nite; if (env.lamps === undefined) env.lamps = L.num('lamp');
    // shade light from six sides; the sun's side is warmer than the other
    const A = (Math.PI / ev) * L.ambK, up = L.col('ambU'), si = L.col('ambS'), aw = L.col('ambA'), dn = L.col('ambD'), hh = Math.hypot(sm[0], sm[2]) || 1, sx = sm[0] / hh, sz = sm[2] / hh, S = this.sh; const side = (o, d) => { const t = Math.pow(0.5 + 0.5 * d, 1.3); for (let j = 0; j < 3; j++) S[o + j] = (aw[j] + (si[j] - aw[j]) * t) * A; }; side(0, sx); side(4, -sx); side(16, sz); side(20, -sz); for (let j = 0; j < 3; j++) { S[8 + j] = up[j] * A; S[12 + j] = dn[j] * A; } U.set('uSH', S).set('uPal', P);
    this.haze = env.haze * L.hz; this.glow = nite; return L;
  }

  shadowMats(cam, sun, alt) {
    const L = sun, up = Math.abs(L[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]; const r = norm(cross(up, L)), u = cross(L, r); const radii = this.radii = [cam.near3 || 9, clamp(alt * 0.5, 60, 260), clamp(alt * 2.2, 380, 1500), clamp(alt * 7, 2600, 7000)];
    const fl = Math.hypot(cam.f[0], cam.f[2]) || 1; const n = this.frameNo;
    for (let i = 0; i < 4; i++) {
      const c = this.casc[i]; if (i === 3 && this.farther(cam, L, r, u, radii[3], fl)) continue;
      const due = !c || i === 0 || i === 3 || (i === 1 ? n % 2 === 1 : n % 4 === 0) || Math.abs(dot(c.L, L) - 1) > 2e-6 * (i + 1) || Math.abs(c.R - radii[i]) > radii[i] * 0.06;
      if (c && i > 0 && !due) { c.dirty = false; continue; }
      const R = c && Math.abs(c.R - radii[i]) < radii[i] * 0.06 ? c.R : radii[i]; let C;
      if (i === 0) C = cam.focus || cam.p; else { const k = R * 0.72; C = [cam.p[0] + (cam.f[0] / fl) * k * Math.min(1, fl * 1.4), i === 1 ? cam.p[1] + cam.f[1] * k * 0.9 : Math.min(cam.p[1], 60), cam.p[2] + (cam.f[2] / fl) * k * Math.min(1, fl * 1.4)]; if (i === 1 && cam.p[1] > R * 1.6) { const t = cam.f[1] < -0.12 ? Math.min((cam.p[1] - 8) / -cam.f[1], R * 7) : R; C = [cam.p[0] + cam.f[0] * t, cam.p[1] + cam.f[1] * t, cam.p[2] + cam.f[2] * t]; } }
      const tx = (2 * R) / this.q.sh; const cx = Math.floor(dot(C, r) / tx) * tx, cy = Math.floor(dot(C, u) / tx) * tx, D = Math.max(R * 2.2, i === 0 ? 420 : 1300), cz = Math.floor(dot(C, L) / 8) * 8;
      this.casc[i] = { r, u, L, R, D, cx, cy, cz, dirty: true };
    }
    for (let i = 0; i < 5; i++) {
      const c = i < 4 ? this.casc[i] : this.far, p = cam.p; if (!c) continue; const s = 0.5 / c.R, q = -0.5 / c.D; const m = new Float32Array(16);
      m[0] = c.r[0] * s; m[4] = c.r[1] * s; m[8] = c.r[2] * s; m[12] = (dot(p, c.r) - c.cx) * s + 0.5; m[1] = c.u[0] * s; m[5] = c.u[1] * s; m[9] = c.u[2] * s; m[13] = (dot(p, c.u) - c.cy) * s + 0.5; m[2] = c.L[0] * q; m[6] = c.L[1] * q; m[10] = c.L[2] * q; m[14] = (dot(p, c.L) - c.cz) * q + 0.5; m[15] = 1; c.uv = m;
      const v = new Float32Array(m); for (let k = 0; k < 4; k++) { v[k * 4] = m[k * 4] * 2; v[k * 4 + 1] = m[k * 4 + 1] * 2; if (!caps.clip) v[k * 4 + 2] = m[k * 4 + 2] * 2; } v[12] -= 1; v[13] -= 1; if (!caps.clip) v[14] -= 1; c.vp = v; if (i < 4) this.ubo.set('uShadowMat', m, i * 16);
    }
    this.ubo.set('uCascade', this.casc.map((c) => c.R));
  }
  // The outermost shadow map holds the whole city as far as the eye reaches. Drawn in one go it cost as much as the rest of the frame, so it is drawn in SLICES
  // parts, one a frame, into a spare layer, and only when the camera, the sun or the clock have moved on; then the two layers change places.
  farther(cam, L, r, u, R, fl) {
    const c = this.casc[3], k = R * 0.72, C = [cam.p[0] + (cam.f[0] / fl) * k * Math.min(1, fl * 1.4), Math.min(cam.p[1], 60), cam.p[2] + (cam.f[2] / fl) * k * Math.min(1, fl * 1.4)], a = dot(C, r), b = dot(C, u);
    const off = (q) => Math.max(Math.abs(a - q.cx), Math.abs(b - q.cy)) / R, bad = (q) => Math.abs(dot(q.L, L) - 1) > 4e-4 || Math.abs(q.R - R) > R * 0.3 || off(q) > 0.9; if (!c || bad(c)) { this.far = null; return false; } c.dirty = false; if (this.far && bad(this.far)) this.far = null;
    if (!this.far && (off(c) > 0.05 || Math.abs(dot(c.L, L) - 1) > 8e-6 || Math.abs(c.R - R) > R * 0.06 || this.frameNo - (c.at || 0) > 420)) { const tx = (2 * R) / this.q.sh; this.far = { r, u, L, R, D: Math.max(R * 2.2, 1300), cx: Math.floor(a / tx) * tx, cy: Math.floor(b / tx) * tx, cz: Math.floor(dot(C, L) / 8) * 8, dirty: false, k: 0 }; } return true;
  }
  swapFar() { const f = this.far; if (!f || f.k < SLICES) return; f.at = this.frameNo; this.casc[3] = f; this.farL = 7 - this.farL; this.far = null; }
  frustum(m) { const row = (i) => [m[i], m[4 + i], m[8 + i], m[12 + i]]; const w = row(3), pl = []; for (const i of [0, 1]) { const r = row(i); pl.push([w[0] + r[0], w[1] + r[1], w[2] + r[2], w[3] + r[3]], [w[0] - r[0], w[1] - r[1], w[2] - r[2], w[3] - r[3]]); } return pl.map((p) => { const l = Math.hypot(p[0], p[1], p[2]); return p.map((q) => q / l); }); }

  // cam: {p, r, u, f, fov (deg), near, focus}; env: see game/environment.js; scene: {draw(ctx), forward(ctx), lamps(r)}
  render(cam, env, scene, dt) {
    this.resize(); this.camP = cam.p; this.air.r = this; this.air.update(dt, env, cam); this.rooms.length = this.cuts.length = 0; this.under = 0; scene.begin && scene.begin(cam); const n = this.frameNo, U = this.ubo; const near = cam.near || 0.25, ty = Math.tan((cam.fov * DEG) / 2), tx = (ty * this.w) / this.h; const ji = (n % 16) + 1; const J = [((HALTON(ji, 2) - 0.5) * 2) / this.rw, ((HALTON(ji, 3) - 0.5) * 2) / this.rh]; if (this.noJitter) J[0] = J[1] = 0;
    const view = viewFromBasis(cam.r, cam.u, cam.f); const proj = (jx, jy) => { const m = new Float32Array(16); m[0] = 1 / tx; m[5] = 1 / ty; m[8] = -jx; m[9] = -jy; m[11] = -1; if (caps.clip) m[14] = near; else { m[10] = 1; m[14] = 2 * near; } return m; };
    const vp = m4Mul(proj(J[0], J[1]), view), vpn = m4Mul(proj(0, 0), view); const pv = this.prev || { vpn, p: cam.p }; const del = [cam.p[0] - pv.p[0], cam.p[1] - pv.p[1], cam.p[2] - pv.p[2]]; const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...del, 1]); const cut = Math.hypot(...del) > 400 || this.first; const prevVP = cut ? vpn : m4Mul(pv.vpn, T);
    U.set('uViewProj', vp).set('uInvViewProj', m4Invert(vp)).set('uViewProjNJ', vpn).set('uPrevViewProj', prevVP).set('uView', view); const Lk = this.setLight(env, dt); U.set('uCam', [...cam.p, env.time]).set('uCamDelta', [...del, Math.max(dt, 1e-4)]).set('uSun', [...this.keyDir, this.isSun ? 1 : 0]).set('uSunCol', [...this.keyCol, env.night]).set('uMoon', [...(env.moonTrue || env.moon), smooth(3, -9, Lk.el) * (1 - Lk.w.deck * 0.95) * (0.25 + 0.75 * (env.moonLit ?? 0.8))]);
    U.set('uRes', [this.rw, this.rh, 1 / this.rw, 1 / this.rh]).set('uProjInfo', [near, tx, ty, n % 64]).set('uJitter', [J[0], J[1], ...(this.pj || J)]).set('uWeather', [env.wet, env.cloud, this.haze, env.rain]).set('uWind', [this.cloudOff[0], this.cloudOff[1], env.wind, env.storm]).set('uMisc', [env.exposure || 1, env.flash, env.hour, env.lamps]); const hp = cam.focus || cam.p; U.set('uHero', [hp[0] - cam.p[0], hp[1] - cam.p[1], hp[2] - cam.p[2], 1.4]);
    this.swapFar(); this.setBoxes(cam); this.shadowMats(cam, env.key, Math.max(4, cam.p[1])); U.upload(); this.pj = J; const planes = this.frustum(vpn); this.planes = planes;
    const ctx = { r: this, cam, env, dt, frame: n, time: env.time, planes, q: this.q };
    // sky first so everything can read it
    this.mark('sky'); const K = this.sky.clouds, w = Lk.w, lut = this.sky.lut.tex[0]; K.place(cam, this.cloudT, this.cloudOff, w, { far: this.q.far, anvil: w.storm, flick: env.clouds && env.clouds.ltg !== undefined ? env.clouds.ltg : w.storm * 0.8, time: env.time }); const boil = this.boil = [this.cloudT / 95, 0.85 + 0.5 * smooth(20, 90, this.lapse), 0, 0];
    this.sky.update((fvp) => K.draw(fvp, lut, boil)); if (this.first || n % (this.lapse > 20 ? 2 : 6) === 0) K.shade(P_deck(w) && this.keyDir[1] > 0.02); // cloud shadows drift slowly
    // city height map, refreshed when the camera moves on
    const H = this.hgt; if (H.stale || Math.abs(cam.p[0] - H.x) > 160 || Math.abs(cam.p[2] - H.z) > 160) { H.x = Math.round(cam.p[0] / 64) * 64; H.z = Math.round(cam.p[2] / 64) * 64; this.mark('height'); this.renderHeight(cam, scene, ctx); H.stale = false; H.on = 1; }
    // shadow cascades
    this.mark('shadow'); state.blend(null); state.depth(true, true, gl.LEQUAL); state.cull(null); gl.enable(gl.POLYGON_OFFSET_FILL); gl.clearDepth(1);
    if (env.key[1] > -0.02) for (let q = 0; q < 5; q++) { const c = q < 4 ? this.casc[q] : this.far, i = Math.min(q, 3); if (!c || (q < 4 ? !c.dirty : c.k && n % 4 !== 2)) continue; this.mark('shadow' + q); bindTarget(this.shFB[q < 3 ? q : q === 3 ? this.farL : 7 - this.farL]); gl.polygonOffset(i < 2 ? 1.1 : 1.6, i < 2 ? 1 : 2); if (q < 4 || !c.k) gl.clear(gl.DEPTH_BUFFER_BIT); const part = q === 4 ? c.k++ : -1, X0 = cam.p[0], Z0 = cam.p[2], mine = (x, z) => part < 0 || ((Math.imul(Math.round((x + X0) / 16 + 0.31), 73856093) ^ Math.imul(Math.round((z + Z0) / 16 + 0.31), 19349663)) >>> 4) % SLICES === part; const vis = (x, y, z, rad) => { const a = x * c.r[0] + y * c.r[1] + z * c.r[2] + dot(cam.p, c.r) - c.cx, b = x * c.u[0] + y * c.u[1] + z * c.u[2] + dot(cam.p, c.u) - c.cy; const w = x * c.L[0] + y * c.L[1] + z * c.L[2] + dot(cam.p, c.L) - c.cz; return Math.abs(a) < c.R + rad && Math.abs(b) < c.R + rad && w > -c.D - rad; }; scene.draw({ ...ctx, pass: 'shadow', cascade: i, vp: c.vp, R: c.R, slope: Math.max(0.02, c.L[1]) / Math.max(0.05, Math.hypot(c.L[0], c.L[2])), sphere: part < 0 ? vis : (x, y, z, rad) => mine(x, z) && vis(x, y, z, rad), box: (x0, y0, z0, x1, y1, z1) => { const x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2; if (!mine(x, z)) return false; const a = x * c.r[0] + y * c.r[1] + z * c.r[2] + dot(cam.p, c.r) - c.cx, b = x * c.u[0] + y * c.u[1] + z * c.u[2] + dot(cam.p, c.u) - c.cy; return Math.abs(a) < c.R + hx * Math.abs(c.r[0]) + hy * Math.abs(c.r[1]) + hz * Math.abs(c.r[2]) && Math.abs(b) < c.R + hx * Math.abs(c.u[0]) + hy * Math.abs(c.u[1]) + hz * Math.abs(c.u[2]) && vis(x, y, z, Math.hypot(hx, hy, hz)); } }); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // G-buffer
    this.mark('gbuffer'); bindTarget(this.g); state.depth(true, true, gl.GREATER); state.cull('back'); gl.clearDepth(0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const sph = (x, y, z, rad) => { for (const p of planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -rad) return false; return true; }; const box = (x0, y0, z0, x1, y1, z1) => { for (const p of planes) if (p[0] * (p[0] > 0 ? x1 : x0) + p[1] * (p[1] > 0 ? y1 : y0) + p[2] * (p[2] > 0 ? z1 : z0) + p[3] < 0) return false; return true; };
    scene.draw({ ...ctx, pass: 'g', vp, sphere: sph, box, planes }); state.depth(false, false); state.cull(null); state.blend(null);
    const [g0, g1, g2, gv] = this.g.tex, dp = this.g.depth; const hist = this.hi ? this.hist1 : this.hist0, out = this.hi ? this.hist0 : this.hist1;
    this.mark('ao'); bindTarget(this.ao0); this.pAO.use({ tDepth: dp, tG1: g1, tHist: hist.t, tShadow: this.shadow, tShadowZ: this.shadowZ, uGi: this.q.gi && !this.first && !cut ? 1 : 0 }); fullscreen(); bindTarget(this.ao1); this.pAOB.use({ tA: this.ao0.tex[0], tB: this.ao0.tex[1], uDir: [1 / this.ao0.w, 0] }); fullscreen(); bindTarget(this.ao0); this.pAOB.use({ tA: this.ao1.tex[0], tB: this.ao1.tex[1], uDir: [0, 1 / this.ao0.h] }); fullscreen();
    this.mark('ssr'); bindTarget(this.ssr); if (this.first) { gl.clear(gl.COLOR_BUFFER_BIT); } else { this.pSSR.use({ tDepth: dp, tG1: g1, tHist: hist.t, uSteps: this.q.ssr }); fullscreen(); bindTarget(this.ssr1); this.pRB.use({ tA: this.ssr.t, tDepth: dp, tG1: g1 }); fullscreen(); }
    this.mark('shaft'); bindTarget(this.shaft); this.pShaft.use({ tDepth: dp, tGI: this.ao0.tex[1], tShadow: this.shadow, tCloudMap: K.map.t }); fullscreen();
    this.mark('light'); bindTarget(this.hdr); this.pLight.use({ tG0: g0, tG1: g1, tG2: g2, tDepth: dp, tAO: this.ao0.t, tSSR: this.first ? this.black : this.ssr1.t, tShaft: this.shaft.t, tEnv: this.sky.env, tEnvS: this.sky.envRaw, ...this.sky.tex, tCloudMap: this.sky.clouds.map.t, tShadow: this.shadow, tHeight: this.height.t, uHgt: [H.x, H.z, H.half, H.on] }); fullscreen();
    if (!this.under) { this.mark('clouds'); bindTarget(this.hdrZ); state.depth(true, false, gl.GEQUAL); K.draw(vp, lut, boil); state.depth(false, false); bindTarget(this.hdr); }
    this.mark('lamps'); this.lampN = 0; scene.lamps && scene.lamps(this, { ...ctx, pass: 'lamp', sphere: sph, box }); this.air.lamps(this); if (this.lampN) { gl.bindBuffer(gl.ARRAY_BUFFER, this.lampBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lampData.subarray(0, this.lampN * 12)); state.blend('add'); this.pLamp.use({ tG0: g0, tG1: g1, tG2: g2, tDepth: dp }); gl.bindVertexArray(this.lampVAO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.lampN); state.blend(null); }
    this.mark('fx'); scene.forward && scene.forward({ ...ctx, pass: 'fwd', vp, sphere: sph, box, depth: dp, hdr: this.hdr });
    this.air.distort(this, { ...ctx, depth: dp }, this.dist); if (scene.distort) scene.distort({ ...ctx, depth: dp }, this.dist); this.mark('taa'); bindTarget(out); this.pTAA.use({ tCur: this.hdr.t, tHist: hist.t, tDepth: dp, tVel: gv, tExpo: this.post.exposure, uOut: [this.w, this.h], uReset: cut ? 1 : 0 }); fullscreen(); this.hi ^= 1;
    this.mark('post'); this.post.run(this, { src: out.t, depth: dp, g1, g2, vel: gv, dist: this.dist.t, cut, first: this.first, sun: this.sunScreen(vpn, env), over: () => this.air.draw(this, { cam, env, depth: dp, g1, shadow: this.shadow, height: this.height.t, hgt: [H.x, H.z, H.half, H.on], out: [this.w, this.h], ground: env.ground || 0 }) }); this.mark(null);
    this.prev = { vpn, p: cam.p.slice() }; this.frameNo++; this.first = false;
  }
  // where the sun stands on the screen: x, y, and 1 in the middle falling to 0 at the edge and beyond the horizon
  sunScreen(vp, env) { const s = env.sun, el = this.palette.el; if (el < -1.2) return [0, 0, 0]; const w = vp[3] * s[0] + vp[7] * s[1] + vp[11] * s[2]; if (w <= 0) return [0, 0, 0]; const x = (vp[0] * s[0] + vp[4] * s[1] + vp[8] * s[2]) / w / 2 + 0.5, y = (vp[1] * s[0] + vp[5] * s[1] + vp[9] * s[2]) / w / 2 + 0.5; return [x, y, smooth(0.68, 0.40, Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5))) * (1 - smooth(0.2, 0.8, this.palette.w.deck)) * smooth(-1.2, 0, el) * (env.sunVis ?? 1)]; }
  renderHeight(cam, scene, ctx) {
    const H = this.hgt, h = H.half, m = new Float32Array(16); const dx = cam.p[0] - H.x, dz = cam.p[2] - H.z; m[0] = 1 / h; m[12] = dx / h; m[9] = 1 / h; m[13] = dz / h; const top = 400; m[6] = -1 / top; m[14] = 1 - cam.p[1] / top; m[15] = 1; if (!caps.clip) { m[6] *= 2; m[14] = m[14] * 2 - 1; }
    bindTarget(this.height); state.blend(null); state.cull(null); state.depth(true, true, gl.LEQUAL); gl.clearDepth(1); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const vis = (x, y, z, r) => Math.abs(x + dx) < h + r && Math.abs(z + dz) < h + r;
    scene.draw({ ...ctx, pass: 'height', vp: m, sphere: vis, box: (x0, y0, z0, x1, y1, z1) => vis((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2) }); genMips(this.height.t);
  }
}
