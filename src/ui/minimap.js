// The small round map in the corner: it turns with the look, draws the way to follow, stands and stations, and on wheels the speed.
import { h, dist, clamp } from './dom.js';
import { MapDraw } from './mapdraw.js';
import { mapKit } from './apps/map.js';
import { road } from './ways.js';
const TAU = 6.2832;
export class MiniMap {
  constructor(ui) {
    this.ui = ui; this.cv = h('canvas'); this.sp = h('b.num'); this.br = h('i'); this.spd = h('div.mm-s', { hidden: true }, this.sp, h('small', 'km/h'), h('span.mm-b', this.br)); this.far = h('div.mm-d.num', { hidden: true }); this.el = h('div.mm', { hidden: true, 'aria-hidden': 'true' }, this.cv, this.spd, this.far); ui.hud.el.append(this.el); this.t = 0; this.wait = 5; this.s = 0.62;
  }
  rails(g) { const a = g.traffic && g.traffic.trams && g.traffic.trams.hand, b = g.rail && g.rail.driver; return a && a.q ? a : b && b.q ? b : null; } // a tram or train he drives
  want() { const k = this.ui.settings.get('mini'), P = this.ui.g.player, G = this.ui.guide.plan; if (!P || P.frame && P.frame.closed && !G || this.ui.g.s.in || this.ui.g.under) return false; if (k === 'off') return false; return k === 'on' && !(this.ui.touch && this.ui.touch.on) ? true : !!(P.bike || G || this.rails(this.ui.g)); }
  async load() {
    if (this.up) return; this.up = true; const K = await mapKit(this.ui), D = K.data, was = D.onHouses; this.m = new MapDraw(D); const mine = D.onHouses; D.onHouses = () => { if (was) was(); mine(); }; this.k = K; // the big map keeps its own painter
    const T = (this.ui.g.data && this.ui.g.data.transit) || {}; this.stands = (T.stands || []).filter((q) => q.k !== 'prepaid'); this.metro = D.stops.filter((q) => q.kind === 'metro' || q.kind === 'rail'); this.ready = true;
  }
  update(dt) {
    if (!this.up) { const m = this.ui.g.mode; if (m === 'walk' && this.ui.settings.get('mini') !== 'off' && (this.wait -= dt) < 0) this.load().catch((e) => console.warn('small map', e)); return; } if (!this.ready) return; const on = this.ui.hudOn() && this.want(); if (on !== this.on) { this.on = on; this.el.hidden = !on; } if (!on) return;
    const g = this.ui.g, P = g.player, V = P.bike || this.rails(g), m = this.m, R = 72 * (this.ui.rem / 16), dpr = Math.min(2, devicePixelRatio || 1), v = V ? Math.abs(V.v || 0) : 0; const step = V ? (V.K ? (v > 9 || (this.zs === 0.3 && v > 6) ? 0.3 : 0.42) : 0.5) : 0.62; this.zs = step; this.s += (step - this.s) * Math.min(1, dt * 2.4); if (Math.abs(this.s - step) < 0.004) this.s = step;
    if (this.R !== R || this.dpr !== dpr) { this.R = R; this.dpr = dpr; this.cv.width = this.cv.height = Math.ceil(R * 2 * dpr); m.size(R * 2.9, R * 2.9, dpr); }
    const kmh = Math.round(v * 3.6); if (!!V !== this.hv) { this.hv = !!V; this.spd.hidden = !V; } if (V && kmh !== this.lk) { this.lk = kmh; this.sp.textContent = kmh; } if (V && V.breath !== undefined) { const b = Math.round(V.breath * 20); if (b !== this.lb) { this.lb = b; this.br.style.transform = `scaleX(${b / 20})`; this.br.parentNode.style.opacity = b < 20 ? 1 : 0; } } else if (this.lb !== -1) { this.lb = -1; this.br.parentNode.style.opacity = 0; }
    m.theme(g.clock.h > 18.4 || g.clock.h < 5.4); const s0 = m.v.s; m.v.x = P.p[0]; m.v.z = P.p[2]; m.v.s = this.s; if (s0 !== this.s && this.s !== step) m.zoomed = performance.now(); m.work(1.6); if ((this.t -= dt) > 0) return; this.t = 0.03; this.paint(g, P);
  }
  paint(g, P) {
    const m = this.m, c = this.cv.getContext('2d'), R = this.R, D = this.dpr, s = this.s, yaw = g.cam.yaw, rot = -Math.PI / 2 - Math.atan2(Math.cos(yaw), Math.sin(yaw)), T = m.th, night = m.night; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, 2 * R, 2 * R); c.save(); c.beginPath(); c.arc(R, R, R - 1.5, 0, TAU); c.clip(); c.fillStyle = T.land; c.fillRect(0, 0, 2 * R, 2 * R);
    c.translate(R, R); c.rotate(rot); const F = m.front, x0 = P.p[0], z0 = P.p[2]; if (F) { const k = s / F.s; c.drawImage(F.c, (F.x - x0) * s - (F.w / 2) * k, (F.z - z0) * s - (F.h / 2) * k, F.w * k, F.h * k); }
    const X = (x) => (x - x0) * s, Y = (z) => (z - z0) * s, cr = Math.cos(rot), sr = Math.sin(rot); c.lineJoin = c.lineCap = 'round'; const G = this.ui.guide, L = G.plan && G.L; this.end = null;
    if (L && L.pts.length > 1) { c.beginPath(); let on = false; const Q = L.pts, f = Math.max(0, (G.k || 0) - 2), lim = (R + 40) / s; c.moveTo(X(Q[f][0]), Y(Q[f][1])); for (let i = f + 1; i < Q.length; i++) { c.lineTo(X(Q[i][0]), Y(Q[i][1])); if (Math.hypot(Q[i][0] - x0, Q[i][1] - z0) > lim * 6 && on) break; on = true; } c.strokeStyle = night ? 'rgba(14,18,50,.75)' : 'rgba(255,255,255,.95)'; c.lineWidth = 8.5; c.stroke(); c.strokeStyle = road(L) ? (night ? '#FFB347' : '#E2572B') : L.col || '#1f55d6'; c.lineWidth = 5; c.stroke(); }
    const dot = (x, z, col, t, r = 6.5) => { const a = X(x), b = Y(z); if (a * a + b * b > R * R) return; c.save(); c.translate(a, b); c.rotate(-rot); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.stroke(); if (t) { c.fillStyle = '#fff'; c.font = "700 9px 'Anek Bangla',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0.6); } c.restore(); };
    for (const q of this.stands) if (Math.abs(q.x - x0) < 400 && Math.abs(q.z - z0) < 400) dot(q.x, q.z, q.k === 'taxi' ? '#D99A0B' : '#2F8F55', q.k === 'taxi' ? 'T' : 'A', 6); for (const q of this.metro) if (Math.abs(q.x - x0) < 500 && Math.abs(q.z - z0) < 500) dot(q.x, q.z, q.kind === 'metro' ? '#1f55d6' : '#4A5074', q.kind === 'metro' ? 'M' : 'R', 7); const bk = g.bike; if (bk && bk.here && !bk.on) dot(bk.p[0], bk.p[2], '#3E7C8C', '', 4); const w = g.traffic && g.traffic.wheel; if (w && w.car && !w.on) dot(w.car.x, w.car.z, '#D99A0B', '', 5);
    c.restore(); c.setTransform(D, 0, 0, D, 0, 0); const goal = (G.plan && G.to && { x: G.to.x, z: G.to.z }) || (this.ui.hud.goal && this.ui.hud.goal.p && { x: this.ui.hud.goal.p[0], z: this.ui.hud.goal.p[2] }); let dd = 0;
    if (goal) { const a = X(goal.x), b = Y(goal.z); let px = a * cr - b * sr, py = a * sr + b * cr; const l = Math.hypot(px, py), M = R - 10; dd = l / s; if (l > M) { px *= M / l; py *= M / l; } c.save(); c.translate(R + px, R + py); c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fillStyle = '#F59A1B'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.restore(); }
    // him: an arrow that shows where he faces while the map shows where he looks
    c.save(); c.translate(R, R); c.rotate(yaw - P.yaw); c.beginPath(); c.moveTo(0, -9.5); c.lineTo(6.6, 7); c.lineTo(0, 3.6); c.lineTo(-6.6, 7); c.closePath(); c.fillStyle = '#2350C8'; c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.stroke(); c.fill(); c.restore();
    c.beginPath(); c.arc(R, R, R - 2, 0, TAU); c.strokeStyle = 'rgba(20,27,69,.72)'; c.lineWidth = 3; c.stroke(); c.beginPath(); c.arc(R, R, R - 4, 0, TAU); c.strokeStyle = 'rgba(255,246,222,.55)'; c.lineWidth = 1; c.stroke(); const nx = R + Math.sin(rot) * (R - 11), ny = R - Math.cos(rot) * (R - 11); c.beginPath(); c.arc(nx, ny, 7, 0, TAU); c.fillStyle = 'rgba(20,27,69,.82)'; c.fill(); c.fillStyle = '#FFF6DE'; c.font = "700 9.5px 'Anek Bangla',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('N', nx, ny + 0.6);
    const t = G.plan && G.left > 0 && road(G.L) && !G.plan.legs[G.leg + 1] ? dist(G.left) : goal && dd > 25 ? dist(Math.round(dd / 10) * 10) : ''; if (t !== this.lt) { this.lt = t; this.far.hidden = !t; this.far.textContent = t; } void clamp;
  }
}
