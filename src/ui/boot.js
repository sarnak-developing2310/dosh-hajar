// The first thing on screen. While the city loads you ride the morning local from Krishnanagar to Sealdah and the day breaks.
// Runs before the game and does not need it: window.dhBoot = { progress(p, label), fail(kind, detail), done() }.
import { h, play, sleep, rng, clamp, still, frame } from './dom.js';
import { paint, palm as tree, leafy, skyAt, mix } from './paint.js';
import { logo } from './logo.js';

export const STOPS = [['কৃষ্ণনগর', 'Krishnanagar'], ['রানাঘাট', 'Ranaghat'], ['নৈহাটি', 'Naihati'], ['ব্যারাকপুর', 'Barrackpore'], ['দমদম', 'Dum Dum'], ['শিয়ালদহ', 'Sealdah']];
// Each of these is checked in research/*.json.
export const FACTS = [
  'Kolkata has the only trams still running in India. The first horse tram left Sealdah on 24 February 1873.',
  'India’s first underground trains ran here, on 24 October 1984, from Esplanade to Bhowanipore.',
  'A tram ride costs ₹6 up to four kilometres and ₹7 beyond that.',
  'Tram route 5 is the book-lover’s tram. It passes Hatibagan, Hedua, the College Street stalls, the university and the Medical College.',
  'At a pice hotel every bowl has its own price. The waiter keeps your sum in his head and sings it out when you stand up.',
  'The first sale of the day is called bouni. It is thought lucky, so early buyers get a better price.',
  'A bus conductor slaps the side of the bus twice to go and once to stop.',
  'Flowers are sold at Mullick Ghat at nearly every hour. The best of it is over by eight in the morning.',
  'Kash grass flowers on rail banks and empty plots once the rain thins. People read it as a sign that Puja is near.',
  'At Kumartuli the eyes of the goddess are painted on Mahalaya morning.',
  'On the day you arrive the sun sets at 17:41. By Ashtami it sets at 17:08.',
  'The Green Line metro runs under the Hooghly between Howrah and Mahakaran.',
  'The ferry from Howrah to Fairlie Place costs ₹6 and takes six to ten minutes.',
  'Call a man a little older than you dada, and a woman a little older didi. It opens most doors.',
];

// A strip of land that repeats: anything drawn near an edge is drawn again on the other side.
function strip(w, H, seed, col, draw) { const c = document.createElement('canvas'); c.width = w; c.height = H; const g = c.getContext('2d'), r = rng(seed); g.fillStyle = g.strokeStyle = col; draw(g, w, H, r, (x, m, fn) => { for (const o of [0, w, -w]) if (x + o > -m && x + o < w + m) { g.save(); g.translate(x + o, 0); fn(); g.restore(); } }); return c; }
const blob = (g, y, s, r) => leafy(g, 0, y, s, r);
const palm = (g, y, s, r) => tree(g, 0, y, s, r);
const far = (g, w, H, r, at) => { g.fillRect(0, H * 0.5, w, H); for (let i = 0; i < 52; i++) { const s = H * (0.14 + r() * 0.2), q = r(); at(r() * w, s, () => (q < 0.17 ? palm(g, H * 0.6, s * 1.5, r) : blob(g, H * 0.62, s * 1.15, r))); } };
const mid = (g, w, H, r, at) => { g.fillRect(0, H * 0.74, w, H); for (let i = 0; i < 9; i++) { const s = H * (0.34 + r() * 0.2), q = r(), x = (i + 0.2 + r() * 0.6) * (w / 9); at(x, s, () => { if (q < 0.42) { palm(g, H * 0.76, s * 1.25, r); if (r() < 0.6) { g.translate(s * 0.32, 0); palm(g, H * 0.76, s * 0.98, r); } } else if (q < 0.62) { const a = s * 0.5; g.fillRect(-a * 0.5, H * 0.75 - a * 0.42, a, a * 0.44); g.beginPath(); g.moveTo(-a * 0.72, H * 0.75 - a * 0.36); g.quadraticCurveTo(0, H * 0.75 - a * 1.15, a * 0.72, H * 0.75 - a * 0.36); g.fill(); g.translate(a * 1.1, 0); blob(g, H * 0.76, s * 0.7, r); } else blob(g, H * 0.76, s * 1.05, r); }); } };
const pools = (g, w, H, r, at, S) => { for (let i = 0; i < 8; i++) { const x = r() * w, y = H * (0.80 + r() * 0.12), l = H * (0.3 + r() * 0.6); at(x, l, () => { const G = g.createLinearGradient(0, y - 8, 0, y + 12); G.addColorStop(0, S.hor); G.addColorStop(1, S.low); g.fillStyle = G; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(0, y, l * 0.5, H * 0.012 + l * 0.018, 0, 0, 7); g.fill(); g.globalAlpha = 1; }); } };
// Kash grass by the line: thin stalks, each with a silver feather that leans with the wind of the train.
const kash = (g, w, H, r, at, S) => {
  const pale = mix(S.lit, S.hor, 0.3), dim = mix(S.lit, S.mid, 0.45); for (let i = 0; i < 210; i++) { const cl = Math.sin(i * 0.23) * 0.5 + Math.sin(i * 0.071 + 1) * 0.5; if (r() > 0.42 + cl * 0.55) continue; const x = (i / 210) * w + r() * 18, s = H * (0.13 + r() * 0.17 + Math.max(0, cl) * 0.05), b = s * (0.16 + r() * 0.2), front = r() < 0.6;
    at(x, s + 20, () => { g.strokeStyle = S.near; g.lineWidth = Math.max(0.8, H * 0.0026); g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(0, H - s * 0.65, b, H - s); g.stroke(); g.lineCap = 'round'; g.strokeStyle = front ? pale : dim; const L = s * 0.4, tilt = Math.atan2(-s * 0.45, b); g.globalAlpha = front ? 0.5 : 0.34; g.lineWidth = Math.max(0.5, H * 0.0021); g.beginPath(); for (let k = 0; k < 54; k++) { const t = k / 54, px = b + Math.cos(tilt) * L * (t - 0.12) + t * t * L * 0.22, py = H - s + Math.sin(tilt) * L * (t - 0.12), q = L * 0.2 * Math.sin(Math.PI * Math.pow(t, 0.7)) * (0.6 + r() * 0.6), sd = k % 2 ? 1 : -1; g.moveTo(px, py); g.lineTo(px + q * (0.34 + 0.4 * sd) + q * 0.3, py - q * 0.9 + (sd > 0 ? q * 0.5 : 0)); } g.stroke(); g.globalAlpha = 1; }); }
  g.fillStyle = S.near; g.fillRect(0, H * 0.965, w, H);
};

class Boot {
  constructor() { this.p = 0; this.goal = 0.02; this.el = null; this.label = ''; }
  show(root) {
    if (this.el) return; const cv = () => { const c = document.createElement('canvas'); return c; }; const H = 400, W = 1500; const layer = (cls, fn, seed) => { const box = h('div.b-strip.' + cls); for (const [k, hr] of [['n', 4.5], ['d', 5.75]]) { const S = skyAt(hr), near = cls === 'far' ? mix(S.far, S.hor, 0.25) : cls === 'mid' ? mix(S.far, S.near, 0.6) : S.near; const c = strip(W, H, seed, near, (g, w, q, r, at) => { if (cls === 'mid') { fn(g, w, q, r, at); pools(g, w, q, r, at, S); } else fn(g, w, q, r, at, S); }); const d = cv(); d.width = W * 2; d.height = H; const g = d.getContext('2d'); g.drawImage(c, 0, 0); g.drawImage(c, W, 0); d.className = k; box.append(d); } return box; };
    const sky = h('div.b-sky'); this.skies = [[4.55, 11], [5.35, 11], [5.95, 11]].map(([hr, seed]) => { const c = cv(); c.width = 1120; c.height = 630; paint(c, { hour: hr, kind: 'sky', cloud: 0.42, seed, horizon: 0.8 }); sky.append(c); return c; });
    this.train = h('div.b-train', { html: '<svg viewBox="0 0 84 16"><path d="M2 3.500a2 2 0 0 1 2-2h23v11H2zM29 1.500h26v11H29zM57 1.500h19a5 5 0 0 1 4.500 3l1.500 5v3H57z" fill="#FBF6EA"/><path d="M5 4h4v4H5zM11 4h4v4h-4zM17 4h4v4h-4zM32 4h4v4h-4zM38 4h4v4h-4zM44 4h4v4h-4zM50 4h3v4h-3zM60 4h4v4h-4zM66 4h4v4h-4zM74 4h3.200l1.300 4H74z" fill="#F5A742"/><path d="M2 10h80" stroke="#9C3B2E" stroke-width="1.400"/><path d="M6 14h4M20 14h4M33 14h4M47 14h4M61 14h4M74 14h4" stroke="#FBF6EA" stroke-width="2" stroke-linecap="round"/></svg>' });
    this.stops = h('div.b-stops', STOPS.map(([b, e], i) => h('div', { style: { left: (i / (STOPS.length - 1)) * 100 + '%' } }, h('i'), h('span', { lang: 'bn' }, b), h('small', e)))); this.fact = h('p.b-fact', { 'aria-live': 'polite' }); this.what = h('span.b-what'); this.bar = h('div.b-line', h('div.b-done'), this.stops, this.train);
    this.el = h('div.boot', { role: 'progressbar', 'aria-label': 'Loading the city', 'aria-valuemin': 0, 'aria-valuemax': 100 }, sky, layer('far', far, 5), layer('mid', mid, 9), h('div.b-mast'), layer('near', kash, 3), h('div.b-shade'), h('div.b-logo', logo({ latin: true, crows: false, wire: 1400 })), this.fact, this.bar, this.what);
    (root || document.getElementById('ui') || document.body).append(this.el); { const w = document.getElementById('wait'); if (w) w.remove(); } // the still picture from index.html, shown until this file had arrived
    this.t0 = performance.now(); this.order = FACTS.map((_, i) => i).sort((a, b) => ((a * 7 + Date.now() / 6e4) % 13) - ((b * 7 + Date.now() / 6e4) % 13)); this.nextFact(); this.draw(0); const loop = () => { if (!this.el) return; const now = performance.now(), dt = Math.min(0.1, (now - (this.l || now)) / 1000); this.l = now; this.p += (this.goal - this.p) * Math.min(1, dt * 2.4); this.draw(this.p); this.raf = requestAnimationFrame(loop); }; this.raf = requestAnimationFrame(loop);
  }
  draw(p) { const q = clamp(p, 0, 1); this.el.style.setProperty('--p', q.toFixed(4)); this.skies[1].style.opacity = clamp(q * 2.2, 0, 1); this.skies[2].style.opacity = clamp(q * 2.2 - 1.1, 0, 1); const n = Math.floor(q * (STOPS.length - 1) + 0.04); if (n !== this.at) { this.at = n;[...this.stops.children].forEach((c, i) => c.classList.toggle('on', i <= n)); } const v = Math.round(q * 100); if (v !== this.v) { this.v = v; this.el.setAttribute('aria-valuenow', v); } }
  async nextFact() { let i = 0; while (this.el && !this.failed) { const t = FACTS[this.order[i++ % FACTS.length]]; this.fact.textContent = t; play(this.fact, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { ms: 900 }); await sleep(3200 + t.length * 52); if (!this.el || this.failed) return; await play(this.fact, [{ opacity: 1 }, { opacity: 0 }], { ms: 500 }); } }
  progress(p, label) { if (!this.el) this.show(); this.goal = Math.max(this.goal, clamp(p, 0, 1)); if (label !== undefined && label !== this.label) { this.label = label; this.what.textContent = label; } }
  // asked for by the hub and by the title: whoever comes second waits for the same farewell. Test pages (?skip, ?x) want the city at once.
  done() { return this.ending || (this.ending = this.bye()); }
  async bye() { if (!this.el) return; if (/[?&](skip|x)=/.test(location.search)) { const e = this.el; this.el = null; cancelAnimationFrame(this.raf); e.remove(); return; } this.goal = 1; const t0 = performance.now(); while (this.p < 0.985 && performance.now() - t0 < 2500) { this.p += (1 - this.p) * 0.06; await Promise.race([frame(), sleep(40)]); } this.draw(1); await sleep(still() ? 50 : 500); const e = this.el; this.el = null; cancelAnimationFrame(this.raf); await play(e, [{ opacity: 1 }, { opacity: 0 }], { ms: 1300, ease: 'soft' }); e.remove(); }
  // Something the game cannot work without is missing. Plain words, and a way on when there is one.
  fail(kind, detail) {
    const M = { webgl: ['This browser cannot draw the city', 'The game needs WebGL2, the part of the browser that talks to the graphics card. Open it in a recent Chrome, Edge, Firefox or Safari. If hardware acceleration is switched off in the browser’s settings, switch it on and reload the page.'], memory: ['There is not enough memory for the whole city', 'Close other tabs and heavy programs, then try again. You can also start with a simpler picture. The game itself stays the same.'], load: ['A part of the city did not arrive', 'The connection may have dropped. Nothing is broken; reload the page to try again.'], lost: ['The graphics card let go of the picture', 'This can happen after the computer sleeps or when memory runs short. Reload the page. Your last save is safe.'] }[kind] || ['Something went wrong', 'Reload the page to try again.'];
    if (!this.el) this.show(); this.failed = true; const act = (t, q, c) => h('button.btn', { class: c || '', onclick: () => { try { const u = new URL(location.href); if (q) u.searchParams.set('q', q); location.href = u.href; } catch { location.reload(); } } }, t);
    const box = h('div.b-fail', { role: 'alert' }, h('h2', M[0]), h('p', M[1]), detail && h('p.det', String(detail).slice(0, 300)), h('div.row', kind === 'webgl' ? null : act('Reload', null, 'go'), kind === 'memory' || kind === 'lost' ? act('Start with a simpler picture', 'low', 'quiet') : null)); this.el.classList.add('failed'); this.el.append(box); const b = box.querySelector('button'); if (b) b.focus();
  }
}
// What this machine can take: 'none' means no WebGL2, 'small' means start simple.
export function machine() { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return 'none'; const e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); const m = navigator.deviceMemory; return m && m < 4 ? 'small' : 'fine'; } catch { return 'none'; } }

const boot = window.dhBoot || (window.dhBoot = new Boot());
if (document.documentElement.dataset.boot === 'auto' && !boot.el) { boot.show(); if (machine() === 'none') boot.fail('webgl'); const s = document.querySelector('script[data-main]'); if (s) s.addEventListener('error', () => boot.fail('load')); }
export default boot;
