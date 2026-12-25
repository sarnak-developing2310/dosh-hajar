// Entry point. URL options are listed in DESIGN.md section 11.
import { Hub } from './hub.js';
import { debugApi } from './debug.js';
const Q = new URLSearchParams(location.search), num = (k, d) => (Q.has(k) ? +Q.get(k) : d), el = (id, tag) => document.getElementById(id) || document.body.appendChild(Object.assign(document.createElement(tag), { id }));
const view = el('view', 'canvas'), root = el('ui', 'div'), skip = Q.has('skip') || Q.has('x');
const g = new Hub({ view, root, test: skip, mods: Q.has('mods') ? Q.get('mods').split(',') : null, settings: Q.has('q') ? { quality: Q.get('q'), auto: false } : {}, start: Q.has('x') ? { p: [num('x', 0), num('y', 3), num('z', 0)], yaw: num('yaw', Math.PI), pitch: num('pitch', 0) } : null, progress: (f, t) => { document.title = 'Dosh Hajar ' + Math.round(f * 100) + '%'; window.dhProgress = [f, t]; } });
window.dh = debugApi(g);
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); g.lost = true; g.input.on(false); g.emit('lost'); if (g.ui && g.ui.lost) g.ui.lost(); });
g.boot().then(async () => {
  document.title = 'Dosh Hajar'; if (Q.has('h')) window.dh.time(num('d', 0), num('h', 12)); if (Q.has('w')) window.dh.weather(Q.get('w'));
  const loop = (t) => { requestAnimationFrame(loop); if (g.lost || g.stopped) return; try { g.frame(t); } catch (e) { g.errs = (g.errs || 0) + 1; if (g.errs < 5) console.error(e); } }; requestAnimationFrame(loop);
  if (skip) await window.dh.tp(num('x', -1120), num('z', -260), num('yaw', Math.PI), Q.has('y') ? num('y', 0) : undefined); else if (g.ui && g.ui.title) g.ui.title(); else g.setMode('title'); window.dhReady = true;
}).catch((e) => { console.error(e); const m = /WebGL|graphics|float/i.test(e.message) ? e.message : 'Something went wrong while loading: ' + e.message; if (g.ui && g.ui.error) g.ui.error(m); else root.textContent = m; window.dhError = String(e.stack || e); });
