// Loads landmark models from the workers and draws those worth drawing.
import { StaticMesh } from '../meshes.js';
import { PLACES, placeRot } from './index.js';
export class Landmarks {
  constructor(city) { this.city = city; this.items = []; this.want = PLACES.map((_, i) => i); this.raw = new Map(); this.onMesh = null; }
  pump() { while (this.want.length && this.city.post({ t: 'landmark', k: this.want[0] })) this.want.shift(); return this.want.length + PLACES.length - this.items.length; }
  got(m) { const p = PLACES[m.k]; const s = new StaticMesh(m, [p.x, p.y || 0, p.z], placeRot(p)); s.place = p; this.items.push(s); this.raw.set(m.k, m); this.onMesh && this.onMesh(p, m); this.city.dirtyHeight = true; }
  draw(ctx) { const c = ctx.cam.p; for (const s of this.items) { const d = Math.hypot(s.pos[0] - c[0], s.pos[2] - c[2]) - s.r; if (d > (s.place.big ? 15000 : 5200)) continue; if (ctx.pass === 'shadow' && d > ctx.R * 2.2) continue; if (!s.visible(ctx)) continue; if (ctx.pass === 'g' && c[1] < 80 && this.city.hidden.hid(s, c, s.pos[0] - s.r, s.pos[1] + s.y0 - 0.5, s.pos[2] - s.r, s.pos[0] + s.r, s.pos[1] + s.y1, s.pos[2] + s.r)) continue; s.draw(ctx); } }
}
