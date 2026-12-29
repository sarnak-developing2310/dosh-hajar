// Soft arrows on the ground along the way being followed. They drift forward, and they are part of the picture: people and cars stand in front of them.
import { Mesh } from '../core/mesh.js';
import { MAT_IDS as M } from '../glsl/bake.js';
import { Batch } from '../world/meshes.js';
import { qEuler, clamp } from '../core/math.js';
import { road } from './ways.js';
function arrow() { const m = new Mesh(); m.mat(M.PAINT, 0xffffff, { tint: 'A', r: 1, e: 0.2 }); for (const s of [1, -1]) { const a = [0, 0, 0.42], b = [s * 0.46, 0, -0.04], c = [s * 0.46, 0, -0.42], d = [0, 0, 0.02]; const Q = s > 0 ? [a, b, c, d] : [a, d, c, b]; m.poly(Q); } return m; }
export class Trail {
  constructor(ui) { this.ui = ui; this.t = 0; }
  draw(ctx) {
    const G = this.ui.guide, g = this.ui.g, P = g.player; if (ctx.pass === 'shadow' || ctx.pass === 'height' || !G || !G.plan || !road(G.L) || !P || P.frame || g.under) return; if (!this.b) { this.b = new Batch(arrow().build(), 28, { move: 1 }); this.b.noShadow = true; } const now = performance.now(); if (now - this.t > 14) { this.fill(G, g, P, now); this.t = now; } this.b.draw(ctx);
  }
  fill(G, g, P, now) {
    const B = this.b, car = P.bike && P.bike.K, by = !!P.bike, gap = car ? 9 : by ? 6 : 4, n = car ? 13 : by ? 12 : 10, size = car ? 2.3 : by ? 1.6 : 1.2, L = G.L.pts, d = G.d; B.clear(); if (G.bu === undefined || !d) return; const sp = car ? 4 : by ? 2.4 : 1.4, run = ((now / 1000) * sp) % gap; const night = g.env ? g.env.dark || 0 : 0; let k = G.k || 0; void night;
    for (let i = 0; i < n; i++) { const u = G.bu + (car ? 7 : 2.4) + i * gap + run; if (u > d[d.length - 1]) break; while (k < d.length - 2 && d[k + 1] < u) k++; const a = L[k], b = L[k + 1], f = clamp((u - d[k]) / (d[k + 1] - d[k] || 1), 0, 1), x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y0 = a[2] !== undefined && b[2] !== undefined ? a[2] + (b[2] - a[2]) * f : P.p[1]; const y = g.world.floor(x, z, Math.max(y0, 0) + 0.9), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), e = clamp((u - G.bu - (car ? 6 : 2)) / gap, 0, 1) * clamp((n - i - run / gap) / 2.5, 0, 1); if (!(y > y0 - 1.6)) continue; B.add(x, y + 0.07 + 0.002 * (u - G.bu), z, size * e, qEuler(yaw, 0, 0), Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp, 0, 1, 0.66, 0.12, 0); }
  }
}
