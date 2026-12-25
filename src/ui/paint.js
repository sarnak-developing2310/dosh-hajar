// Painted skies and silhouettes on a 2D canvas: phone wallpaper, loading journey, weather page, test backgrounds.
// paint(canvas, { hour, kind:'roofs'|'bridge'|'fields'|'sky', seed, cloud:0..1, rain:0..1, horizon })
import { rng, clamp, lerp } from './dom.js';

// hour, sky top, upper, lower, horizon, cloud lit, cloud shade, far shapes, near shapes, lamps 0..1
const SKY = [
  [0, '#0a1136', '#141B45', '#22306a', '#364683', '#46568f', '#1f2a5c', '#18235a', '#0a0f2c', 1],
  [4.4, '#0d1542', '#1c2760', '#3b4584', '#6d679c', '#5b6399', '#2a3468', '#1c2760', '#0b1131', 1],
  [5.1, '#26397f', '#5c69b0', '#c493b4', '#f7bda0', '#f0b9b0', '#6f6aa8', '#54568f', '#1d2450', .75],
  [5.8, '#3f6dbd', '#8fa6da', '#f4c0b4', '#ffe1a6', '#ffe7cf', '#b096c6', '#8a86b4', '#38406f', .25],
  [7, '#2f7bd0', '#79b9e8', '#d3e4e2', '#fff0c8', '#fffaf0', '#a7b6e0', '#8fa6c8', '#33476f', 0],
  [10, '#1767cc', '#3f9ee6', '#93d3ef', '#def3ec', '#ffffff', '#9db8e6', '#7fb0cf', '#2b4c74', 0],
  [13.5, '#1059c4', '#3596e6', '#86cdef', '#d6f1ec', '#ffffff', '#97b3e6', '#78accd', '#27486f', 0],
  [15.8, '#2163c4', '#58a3e2', '#bcdcdc', '#ffedc0', '#fff4dd', '#9aa5d6', '#8aa5c0', '#304468', 0],
  [16.9, '#3a5cb4', '#8d90cc', '#ffbe8a', '#ffe08e', '#ffdfae', '#927fbb', '#a07f9c', '#37355f', .1],
  [17.6, '#2c3d92', '#8a5fae', '#f2766a', '#ffc468', '#ffb588', '#74519a', '#7d4a7c', '#28234e', .55],
  [18.15, '#1b2768', '#4c4795', '#a9588f', '#f5916c', '#e08ba0', '#443c7e', '#4a3568', '#161640', .9],
  [19, '#111a4e', '#222f72', '#444c90', '#7a6b98', '#5f659c', '#2a3369', '#222d63', '#0c1234', 1],
  [21, '#0b133c', '#16204f', '#26346e', '#3e4d88', '#4a5a94', '#212d60', '#1a2660', '#0a0f2c', 1],
  [24, '#0a1136', '#141B45', '#22306a', '#364683', '#46568f', '#1f2a5c', '#18235a', '#0a0f2c', 1],
];
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const hex = (c) => '#' + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => lerp(v, q[i], t))); };
export const alpha = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };
export function skyAt(hour) {
  const H = ((hour % 24) + 24) % 24; let i = 0; while (SKY[i + 1][0] < H) i++; const a = SKY[i], b = SKY[i + 1], t = (H - a[0]) / (b[0] - a[0]); const c = (k) => mix(a[k], b[k], t);
  const day = clamp((H - 5.3) / 12.4, -0.2, 1.2), isDay = H > 5.1 && H < 17.95;
  return { hour: H, top: c(1), mid: c(2), low: c(3), hor: c(4), lit: c(5), shade: c(6), far: c(7), near: c(8), lamps: lerp(a[9], b[9], t), sun: isDay ? [day, Math.sin(Math.PI * clamp(day, 0, 1))] : null, night: H < 4.9 || H > 18.5, dark: H < 5 || H > 17.9 };
}

// A heaped cloud: many small puffs give the cauliflower edge, a few wide soft lights give the volume, and only the true outline gets a bright rim.
function cloud(ctx, x, y, w, S, r, light, soft) {
  const c = document.createElement('canvas'), W = Math.ceil(w * 1.5), H = Math.ceil(w * 0.95); if (W < 8) return; c.width = W; c.height = H; const g = c.getContext('2d'), base = H * 0.84, cx = W / 2, [lx, ly] = light;
  const T = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [(r() - 0.5) * 0.9, 0.35 + r() * 0.65, 0.16 + r() * 0.16]); const top = (u) => { let v = 0.10 * (1 - Math.pow(Math.abs(u), 2.2)); for (const [tx, th, tw] of T) v = Math.max(v, th * 0.56 * Math.exp(-Math.pow((u - tx) / tw, 2) * 0.8)); return v * (1 - Math.pow(Math.abs(u), 5)); };
  const B = []; for (let i = 0; i < 95; i++) { const u = (r() - 0.5) * 1.96, H0 = top(u), v = Math.pow(r(), 0.55) * 0.9, q = w * (0.030 + 0.075 * H0 * (1.25 - v) + 0.016 * r()); B.push([cx + u * w * 0.5, base - w * 0.02 - v * Math.max(0, H0 * w - q * 0.6), q]); }
  g.fillStyle = S.shade; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = (i / 60 - 0.5) * 1.9; g.lineTo(cx + u * w * 0.5, base - top(u) * w * 0.86); } g.lineTo(cx, base + w * 0.02); g.closePath(); g.fill(); g.beginPath(); for (const [a, b, q] of B) { g.moveTo(a + q, b); g.arc(a, b, q, 0, 7); } g.fill();
  g.globalCompositeOperation = 'source-atop'; const v = g.createLinearGradient(cx - lx * w * 0.35, base, cx + lx * w * 0.35, base - w * 0.5); v.addColorStop(0, alpha(S.shade, 0)); v.addColorStop(0.35, alpha(S.lit, 0.22)); v.addColorStop(1, alpha(S.lit, 0.95)); g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (const [tx, th, tw] of T) for (let k = 0; k < 3; k++) { const q = w * tw * (0.62 - k * 0.12), a = cx + tx * w * 0.5 + (r() - 0.5) * q, b = base - th * 0.56 * w * (0.86 - k * 0.3) + q * 0.5; const G = g.createRadialGradient(a + lx * q * 0.5, b + ly * q * 0.5, 0, a, b, q * 1.25); G.addColorStop(0, alpha(S.lit, 0.85)); G.addColorStop(0.55, alpha(S.lit, 0.36)); G.addColorStop(1, alpha(S.lit, 0)); g.fillStyle = G; g.fillRect(0, 0, W, H); const D = g.createRadialGradient(a - lx * q * 1.0, b - ly * q * 0.95, 0, a - lx * q, b - ly * q, q * 0.95); D.addColorStop(0, alpha(S.shade, 0.42)); D.addColorStop(1, alpha(S.shade, 0)); g.fillStyle = D; g.fillRect(0, 0, W, H); }
  B.sort((p, q) => q[2] - p[2]); for (const [a, b, q] of B.slice(0, 46)) { const k = clamp((base - b) / (w * 0.34), 0, 1); if (k < 0.12) continue; const G = g.createRadialGradient(a + lx * q * 0.5, b + ly * q * 0.5, q * 0.05, a, b, q); G.addColorStop(0, alpha(S.lit, 0.42 * k)); G.addColorStop(0.7, alpha(S.lit, 0.12 * k)); G.addColorStop(1, alpha(S.lit, 0)); g.fillStyle = G; g.beginPath(); g.arc(a, b, q, 0, 7); g.fill(); }
  g.strokeStyle = alpha(mix(S.lit, '#ffffff', 0.6), 0.85); g.lineWidth = Math.max(1, w * 0.008); g.lineCap = 'round'; const la = Math.atan2(ly, lx), out = (px, py, me) => { const u = (px - cx) / (w * 0.5); if (Math.abs(u) < 0.95 && py > base - top(u) * w * 0.86 + 1) return false; for (const o of B) if (o !== me && Math.hypot(px - o[0], py - o[1]) < o[2] - 0.6) return false; return true; };
  g.beginPath(); for (const o of B) { const [a, b, q] = o; if (b > base - w * 0.05) continue; let on = false; for (let i = -9; i <= 9; i++) { const t = la + i * 0.14, px = a + Math.cos(t) * (q - g.lineWidth * 0.4), py = b + Math.sin(t) * (q - g.lineWidth * 0.4), ok = out(a + Math.cos(t) * q, b + Math.sin(t) * q, o); if (ok) on ? g.lineTo(px, py) : g.moveTo(px, py); on = ok; } } g.stroke();
  g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, base - w * 0.10, 0, base + w * 0.02); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = f; g.fillRect(0, base - w * 0.10, W, H);
  ctx.globalAlpha = soft; ctx.drawImage(c, x - W / 2, y - base); ctx.globalAlpha = 1;
}

// A coconut palm: a leaning tapered trunk and fronds that rise, arch over and hang their leaflets.
export function palm(g, x, y, s, r) {
  const lean = (r() - 0.5) * s * 0.34, tx = x + lean, ty = y - s, w = s * 0.022; g.beginPath(); g.moveTo(x - w * 1.5, y); g.quadraticCurveTo(x + lean * 0.12 - w, y - s * 0.5, tx - w * 0.6, ty); g.lineTo(tx + w * 0.6, ty); g.quadraticCurveTo(x + lean * 0.12 + w, y - s * 0.5, x + w * 1.5, y); g.fill(); g.beginPath(); g.arc(tx, ty + w, w * 1.5, 0, 7); g.fill(); g.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = (-204 + i * 22.8 + (r() - 0.5) * 14) * Math.PI / 180, L = s * (0.33 + r() * 0.11), c = Math.cos(a), q = Math.sin(a), sg = c < 0 ? -1 : 1, mx = tx + c * L * 0.58, my = ty + q * L * 0.62 - L * 0.05, ex = tx + (c * 0.86 + sg * 0.16) * L, ey = ty + q * L * 0.7 + L * (0.10 + 0.2 * Math.abs(c));
    g.lineWidth = Math.max(0.8, s * 0.0105); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(mx, my, ex, ey); g.stroke(); g.lineWidth = Math.max(0.5, s * 0.0068); g.beginPath();
    for (let k = 2; k < 17; k++) { const t = k / 17, u = 1 - t, px = u * u * tx + 2 * u * t * mx + t * t * ex, py = u * u * ty + 2 * u * t * my + t * t * ey; let dx = 2 * u * (mx - tx) + 2 * t * (ex - mx), dy = 2 * u * (my - ty) + 2 * t * (ey - my); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const l = L * 0.21 * Math.sin(Math.PI * (0.18 + t * 0.7)) * (0.8 + r() * 0.4); for (const v of [1, -1]) { const nx = -dy * v, ny = dx * v, hang = 0.28; let lx = dx * 0.72 + nx * 0.62, ly = dy * 0.72 + ny * 0.62 + hang; g.moveTo(px, py); g.lineTo(px + lx * l, py + ly * l); } } g.stroke();
  }
}
// A round city or village tree: big masses first, then a ring of small leaf clumps so the edge is leafy, not ballooned.
export function leafy(g, x, y, s, r) {
  g.beginPath(); const M = []; for (let i = 0; i < 5; i++) M.push([x + (r() - 0.5) * s * 0.72, y - s * (0.42 + r() * 0.3), s * (0.19 + r() * 0.12)]); for (const [a, b, q] of M) { g.moveTo(a + q, b); g.ellipse(a, b, q * 1.12, q * 0.86, 0, 0, 7); for (let k = 0; k < 22; k++) { const t = r() * 7, z = q * (0.10 + r() * 0.13), px = a + Math.cos(t) * q * 1.12, py = b + Math.sin(t) * q * 0.86; g.moveTo(px + z, py); g.arc(px, py, z, 0, 7); } } g.fill(); g.beginPath(); g.moveTo(x - s * 0.045, y); g.quadraticCurveTo(x - s * 0.02, y - s * 0.3, x - s * 0.07, y - s * 0.5); g.lineTo(x + s * 0.08, y - s * 0.5); g.quadraticCurveTo(x + s * 0.02, y - s * 0.3, x + s * 0.045, y); g.fill();
}

function roofs(g, w, y, s, r, lamps, near) { // one row of old-city roofs: parapets, tanks, aerials, stair heads, clothes lines
  let x = -s; const lit = []; while (x < w + s) {
    const bw = s * (0.7 + r() * 1.5), bh = s * (0.5 + r() * 1.25), t = y - bh; g.fillRect(x, t, bw + 1, bh + s * 3); g.fillRect(x - s * 0.03, t, bw + s * 0.06, s * 0.05);
    const k = r(); if (k < 0.34) { const tx = x + bw * (0.15 + r() * 0.5); g.fillRect(tx, t - s * 0.16, s * 0.035, s * 0.18); g.fillRect(tx + s * 0.2, t - s * 0.16, s * 0.035, s * 0.18); g.beginPath(); g.roundRect(tx - s * 0.03, t - s * 0.42, s * 0.30, s * 0.27, s * 0.04); g.fill(); } else if (k < 0.55) { g.fillRect(x + bw * 0.55, t - s * 0.34, s * 0.42, s * 0.36); g.fillRect(x + bw * 0.55 - s * 0.04, t - s * 0.37, s * 0.5, s * 0.045); } else if (k < 0.72) { g.lineWidth = Math.max(0.8, s * 0.014); g.strokeStyle = g.fillStyle; const ax = x + bw * r(); g.beginPath(); g.moveTo(ax, t); g.lineTo(ax, t - s * 0.6); for (let i = 0; i < 4; i++) { g.moveTo(ax - s * (0.13 - i * 0.02), t - s * (0.58 - i * 0.07)); g.lineTo(ax + s * (0.13 - i * 0.02), t - s * (0.58 - i * 0.07)); } g.stroke(); } else if (near && k < 0.9) { g.lineWidth = Math.max(0.8, s * 0.012); g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x + bw * 0.1, t); g.lineTo(x + bw * 0.1, t - s * 0.26); g.moveTo(x + bw * 0.9, t); g.lineTo(x + bw * 0.9, t - s * 0.26); g.moveTo(x + bw * 0.1, t - s * 0.25); g.quadraticCurveTo(x + bw * 0.5, t - s * 0.17, x + bw * 0.9, t - s * 0.25); g.stroke(); for (let i = 0; i < 5; i++) if (r() > 0.25) g.fillRect(x + bw * (0.18 + i * 0.13), t - s * (0.205 + r() * 0.01), s * 0.10, s * (0.09 + r() * 0.08)); }
    const wx = Math.max(2, s * 0.085), wy = wx * 1.5; for (let a = x + s * 0.14; a < x + bw - s * 0.12; a += s * 0.25) for (let b = t + s * 0.18; b < y + s; b += s * 0.34) if (r() < 0.36) lit.push([a, b, wx, wy, r()]); x += bw + (r() < 0.14 ? s * 0.3 : 0);
  }
  if (lamps > 0.05) { const f = g.fillStyle; for (const [a, b, c, d, e] of lit) { if (e > lamps) continue; g.fillStyle = e < 0.12 ? '#d6f0ff' : e < 0.5 ? '#ffd58a' : '#ffb85c'; g.globalAlpha = 0.55 + e * 0.4; g.fillRect(a, b, c, d); } g.globalAlpha = 1; g.fillStyle = f; }
}
function bridge(g, w, y, s) { // the cantilever outline of the Howrah bridge: anchor arm, tower, falling chord, level middle span
  const x0 = w * 0.04, x1 = w * 0.96, a = w * 0.27, b = w * 0.73, deck = y - s * 0.17, top = y - s, rise = deck - top; const K = [[0, 0.10], [0.25, 0.27], [0.55, 0.52], [0.8, 0.8], [1, 1]], M = [[0, 1], [0.12, 0.86], [0.3, 0.62], [0.5, 0.45], [0.66, 0.36], [0.82, 0.335], [1, 0.33]];
  const L = (P, t) => { let i = 0; while (i < P.length - 2 && P[i + 1][0] < t) i++; return lerp(P[i][1], P[i + 1][1], clamp((t - P[i][0]) / (P[i + 1][0] - P[i][0]), 0, 1)); }; const Y = (x) => deck - rise * (x < a ? L(K, (x - x0) / (a - x0)) : x > b ? L(K, (x1 - x) / (x1 - b)) : L(M, 1 - Math.abs((x - (a + b) / 2) / ((b - a) / 2)) < 0 ? 0 : 1 - Math.abs((x - (a + b) / 2) / ((b - a) / 2))));
  g.strokeStyle = g.fillStyle; g.lineJoin = 'round'; g.lineCap = 'butt'; g.lineWidth = Math.max(1.6, s * 0.030); g.beginPath(); for (let i = 0; i <= 88; i++) { const x = lerp(x0, x1, i / 88); i ? g.lineTo(x, Y(x)) : g.moveTo(x, Y(x)); } g.stroke(); g.fillRect(-2, deck - s * 0.012, w + 4, Math.max(1.6, s * 0.026)); g.fillRect(-2, deck + s * 0.045, w + 4, Math.max(1.4, s * 0.020));
  const side = (p, q, n) => { for (let i = 0; i < n; i++) { const u = lerp(p, q, i / n), v = lerp(p, q, (i + 1) / n), m = (Y(u) + deck) / 2; g.lineWidth = Math.max(0.9, s * 0.012); g.beginPath(); g.moveTo(u, Y(u)); g.lineTo(u, deck + s * 0.05); g.stroke(); g.lineWidth = Math.max(0.7, s * 0.009); g.beginPath(); g.moveTo(u, m); g.lineTo(v, Y(v)); g.moveTo(u, m); g.lineTo(v, deck); g.stroke(); } }; side(a, x0, 8); side(b, x1, 8); side(a, (a + b) / 2, 11); side(b, (a + b) / 2, 11);
  for (const t of [a, b]) { g.beginPath(); g.moveTo(t - s * 0.026, top - s * 0.02); g.lineTo(t + s * 0.026, top - s * 0.02); g.lineTo(t + s * 0.046, y + s * 0.06); g.lineTo(t - s * 0.046, y + s * 0.06); g.fill(); g.fillRect(t - s * 0.085, y - s * 0.04, s * 0.17, s * 0.12); } }
export function stars(g, w, h, r, a) { for (let i = 0; i < 170; i++) { const y = Math.pow(r(), 1.5) * h; g.globalAlpha = a * (0.25 + 0.75 * r()) * (1 - y / h); g.fillStyle = r() < 0.2 ? '#ffe3b8' : '#dfe8ff'; const q = r() < 0.08 ? 1.5 : 0.8; g.beginPath(); g.arc(r() * w, y, q * Math.max(0.7, w / 1300), 0, 7); g.fill(); } g.globalAlpha = 1; }

export function paint(cv, { hour = 7, kind = 'roofs', seed = 7, cloud: cl = 0.5, rain = 0, horizon = 0.74, wires = false, skyOnly = false } = {}) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height, S = skyAt(hour), r = rng(seed), u = Math.min(w, h * 1.5), hz = h * horizon; if (rain) for (const k of ['top', 'mid', 'low', 'hor', 'lit', 'shade']) S[k] = mix(S[k], S.dark ? '#1a2348' : k === 'lit' ? '#aab4c9' : '#75839f', rain * 0.72);
  const sky = g.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, S.top); sky.addColorStop(0.42, S.mid); sky.addColorStop(0.8, S.low); sky.addColorStop(1, S.hor); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (S.dark) stars(g, w, hz, r, clamp((S.hour > 12 ? S.hour - 17.9 : 5 - S.hour) * 1.6, 0, 1) * (1 - rain)); let light = [-0.45, -0.89];
  if (S.sun && rain < 0.6) { const sx = w * lerp(0.86, 0.14, clamp(S.sun[0], 0, 1)), sy = lerp(hz * 0.985, h * 0.12, Math.pow(S.sun[1], 0.75)), low = 1 - clamp(S.sun[1] * 2.4, 0, 1); const G = g.createRadialGradient(sx, sy, 0, sx, sy, u * (0.42 + low * 0.35)); G.addColorStop(0, alpha(mix('#fff6dc', S.hor, low * 0.35), 0.95)); G.addColorStop(0.06, alpha(mix('#fff3cf', S.hor, 0.35), 0.62)); G.addColorStop(0.3, alpha(S.hor, 0.26)); G.addColorStop(1, alpha(S.hor, 0)); g.fillStyle = G; g.fillRect(0, 0, w, h); if (low > 0.35) { g.fillStyle = mix('#fffbe8', '#ffb23e', low * 0.7); g.beginPath(); g.arc(sx, sy, u * 0.032, 0, 7); g.fill(); } light = [sx > w / 2 ? 0.6 : -0.6, -0.8]; }
  else if (S.night && rain < 0.5) { const mx = w * 0.74, my = h * 0.2, q = u * 0.026, G = g.createRadialGradient(mx, my, 0, mx, my, q * 9); G.addColorStop(0, 'rgba(214,226,255,.34)'); G.addColorStop(1, 'rgba(214,226,255,0)'); g.fillStyle = G; g.fillRect(0, 0, w, h); g.fillStyle = '#f3f1e2'; g.beginPath(); g.arc(mx, my, q, 0, 7); g.fill(); g.fillStyle = alpha(S.mid, 0.94); g.beginPath(); g.arc(mx + q * 0.55, my - q * 0.18, q * 0.92, 0, 7); g.fill(); light = [0.5, -0.86]; }
  // thin high cloud, then heaped cloud from far to near
  g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = r() * w, y = h * (0.06 + r() * 0.24), L = u * (0.12 + r() * 0.34); const G = g.createLinearGradient(x, 0, x + L, 0); G.addColorStop(0, alpha(S.lit, 0)); G.addColorStop(0.5, alpha(S.lit, 0.30)); G.addColorStop(1, alpha(S.lit, 0)); g.strokeStyle = G; g.lineWidth = u * (0.002 + r() * 0.005); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L * 0.5, y - u * 0.02 * r(), x + L, y + u * 0.012 * (r() - 0.5)); g.stroke(); }
  const N = Math.round(3 + cl * 9); for (let i = 0; i < N; i++) { const t = i / Math.max(1, N - 1), cw = u * lerp(0.13, 0.52, t * t) * (0.75 + r() * 0.5), y = lerp(hz * 0.93, hz * 0.52, t) + (r() - 0.5) * h * 0.05; const D = { ...S, lit: mix(S.hor, S.lit, 0.45 + 0.55 * t), shade: mix(S.low, S.shade, 0.35 + 0.65 * t) }; cloud(g, w * (((i * 0.618 + r() * 0.16) % 1) * 1.1 - 0.05), y, cw, D, r, light, 0.72 + 0.28 * t); }
  if (rain) { const G = g.createLinearGradient(0, 0, 0, hz); G.addColorStop(0, alpha(S.shade, 0.75 * rain)); G.addColorStop(1, alpha(S.mid, 0.25 * rain)); g.fillStyle = G; g.fillRect(0, 0, w, hz); }
  if (skyOnly || kind === 'sky') return S;
  const haze = g.createLinearGradient(0, hz * 0.8, 0, hz); haze.addColorStop(0, alpha(S.hor, 0)); haze.addColorStop(1, alpha(S.hor, 0.55)); g.fillStyle = haze; g.fillRect(0, hz * 0.8, w, hz * 0.2);
  const s = u * 0.075; if (kind === 'fields') { for (let k = 0; k < 3; k++) { const y = hz + k * h * 0.045; g.fillStyle = g.strokeStyle = mix(S.far, S.near, k / 2); for (let i = 0; i < 16; i++) { const x = r() * w; (r() < 0.35 ? palm : leafy)(g, x, y + 2, s * (0.5 + k * 0.4) * (0.7 + r() * 0.6), r); } g.fillRect(0, y, w, h); } return S; }
  g.fillStyle = mix(S.far, S.hor, 0.35); roofs(g, w, hz + s * 0.2, s * 0.62, r, S.lamps * 0.4);
  if (kind === 'bridge') { g.fillStyle = mix(S.far, S.near, 0.45); bridge(g, w, hz + s * 0.35, u * 0.21); const W = g.createLinearGradient(0, hz, 0, h); W.addColorStop(0, mix(S.hor, S.far, 0.35)); W.addColorStop(0.35, mix(S.low, S.near, 0.3)); W.addColorStop(1, mix(S.mid, S.near, 0.55)); g.fillStyle = W; g.fillRect(0, hz + s * 0.35, w, h); for (let i = 0; i < 150; i++) { const t = Math.pow(r(), 0.7), y = lerp(hz + s * 0.42, h, t), L = u * (0.01 + 0.06 * t * r()); g.fillStyle = alpha(r() < 0.6 ? S.hor : S.near, 0.10 + 0.2 * r()); g.fillRect(r() * w - L / 2, y, L, Math.max(1, u * 0.0022 * (0.5 + t))); } if (S.lamps > 0.3) for (let i = 0; i < 22; i++) { const x = w * (i + 0.5) / 22, y = hz + s * 0.45; const G = g.createLinearGradient(0, y, 0, y + h * 0.12); G.addColorStop(0, alpha('#ffc873', 0.5 * S.lamps)); G.addColorStop(1, alpha('#ffc873', 0)); g.fillStyle = G; g.fillRect(x, y, u * 0.004, h * 0.12); g.fillStyle = '#ffe3ac'; g.beginPath(); g.arc(x, hz - s * 0.22, u * 0.0024, 0, 7); g.fill(); } return S; }
  const mist = (y, a) => { const G = g.createLinearGradient(0, y - s * 1.4, 0, y + s * 0.9); G.addColorStop(0, alpha(S.hor, 0)); G.addColorStop(1, alpha(mix(S.hor, S.low, 0.4), a)); g.fillStyle = G; g.fillRect(0, y - s * 1.4, w, s * 3); }; mist(hz, 0.5);
  g.fillStyle = mix(S.far, S.near, 0.45); g.strokeStyle = g.fillStyle; roofs(g, w, hz + s * 0.55, s, r, S.lamps * 0.6); for (let i = 0; i < 5; i++) palm(g, r() * w, hz + s * 0.3, s * (1.3 + r() * 0.6), r);
  mist(hz + s * 1.1, 0.42); g.fillStyle = S.near; g.strokeStyle = S.near; roofs(g, w, hz + s * 1.9, s * 1.55, r, S.lamps * 0.8, true); g.fillRect(0, hz + s * 2.4, w, h);
  if (wires) { g.strokeStyle = alpha(S.near, 0.9); g.lineWidth = Math.max(1, u * 0.0014); for (let i = 0; i < 5; i++) { const y = h * (0.20 + i * 0.03) + r() * 9; g.beginPath(); g.moveTo(-5, y); g.quadraticCurveTo(w * (0.3 + r() * 0.3), y + h * (0.05 + r() * 0.06), w + 5, y - h * 0.05 * r()); g.stroke(); } }
  return S;
}
export const wallpaper = (w, h, hour, o = {}) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); paint(c, { hour, ...o }); return c; };
