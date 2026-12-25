// Small helpers every screen uses: elements, numbers, motion, and the stack of open layers with keyboard focus.

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const frame = () => new Promise((r) => requestAnimationFrame(r));

// h('div.card#id', {onclick, style:{}, data:{}, html}, ...children). Children may be nodes, text, arrays or falsy.
export function h(tag, props, ...kids) {
  const m = tag.split(/(?=[.#])/), el = document.createElement(/^[.#]/.test(m[0]) ? 'div' : m.shift());
  for (const s of m) { if (s[0] === '#') el.id = s.slice(1); else el.classList.add(s.slice(1)); }
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) {
    const v = props[k]; if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') { for (const p in v) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]); }
    else if (k === 'data') Object.assign(el.dataset, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  put(el, kids); return el;
}
export function put(el, kids) { for (const c of [kids].flat(9)) if (c || c === 0) el.append(c.nodeType ? c : String(c)); return el; }
export const fill = (el, ...kids) => { el.textContent = ''; return put(el, kids); };
const T = document.createElement('template');
export const node = (html) => { T.innerHTML = html.trim(); return T.content.firstChild; };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const bn = (t) => h('span', { lang: 'bn' }, t);

// ------------------------------------------------------------------ numbers and words
const BD = '০১২৩৪৫৬৭৮৯';
export const bnNum = (s) => String(s).replace(/\d/g, (d) => BD[d]);
export const group = (n) => { const s = String(Math.abs(Math.round(n))); return s.length < 4 ? s : s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + s.slice(-3); };
export const inr = (n, sign) => (n < 0 ? '−' : sign ? '+' : '') + '₹' + group(n);
export const pad2 = (n) => String(n).padStart(2, '0');
export const hm = (sec) => { const d = ((sec % 86400) + 86400) % 86400; return pad2(Math.floor(d / 3600)) + ':' + pad2(Math.floor((d % 3600) / 60)); };
export const mins = (sec) => { const m = Math.max(0, Math.round(sec / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); };
export const dist = (m) => (m < 95 ? Math.max(5, Math.round(m / 5) * 5) + ' m' : m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km');
export const DAYS = [['রবিবার', 'Sunday'], ['সোমবার', 'Monday'], ['মঙ্গলবার', 'Tuesday'], ['বুধবার', 'Wednesday'], ['বৃহস্পতিবার', 'Thursday'], ['শুক্রবার', 'Friday'], ['শনিবার', 'Saturday']];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Game day 0 is Monday 14 September 2026.
export function dateOf(day) { const d = new Date(Date.UTC(2026, 8, 14 + day)); const m = d.getUTCMonth(); return { d: d.getUTCDate(), m, y: d.getUTCFullYear(), dow: d.getUTCDay(), en: DAYS[d.getUTCDay()][1], bn: DAYS[d.getUTCDay()][0], short: DAYS[d.getUTCDay()][1].slice(0, 3) + ' ' + d.getUTCDate() + ' ' + MONTHS[m].slice(0, 3) }; }
// West Bengal calendar: 19 September 2026 is taken as 1 Ashwin 1433 (local almanacs in research/rhythm.json end Bhadra on the 18th).
export function banglaDate(day) { const M = [['ভাদ্র', 'Bhadra', -27, 31], ['আশ্বিন', 'Ashwin', 5, 31], ['কার্তিক', 'Kartik', 36, 30], ['অগ্রহায়ণ', 'Agrahayan', 66, 30], ['পৌষ', 'Poush', 96, 29]]; let q = M[0]; for (const m of M) if (day >= m[2]) q = m; const d = day - q[2] + 1; return { bn: bnNum(d) + ' ' + q[0] + ' ১৪৩৩', en: d + ' ' + q[1] + ' 1433' }; }

// Repeatable randomness, so the same thing always looks the same.
export const hash = (s) => { let x = 2166136261; for (const c of String(s)) x = Math.imul(x ^ c.codePointAt(0), 16777619); return x >>> 0; };
export const rng = (seed) => { let a = (typeof seed === 'number' ? seed : hash(seed)) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------ motion
export const still = () => document.documentElement.classList.contains('still');
export const EASE = { out: 'cubic-bezier(.2,.8,.2,1)', soft: 'cubic-bezier(.45,.05,.25,1)', in: 'cubic-bezier(.6,0,.9,.5)', spring: 'cubic-bezier(.3,1.45,.5,1)', line: 'linear' };
// Plays keyframes and resolves when they end. Never leaves a promise hanging if the element goes away or the page is hidden.
export function play(el, frames, { ms = 320, ease = 'out', delay = 0, fill: f = 'both', iter = 1 } = {}) {
  if (!el || !el.animate) return Promise.resolve(); if (still()) { ms = 1; delay = 0; }
  const a = el.animate(frames, { duration: ms, delay, easing: EASE[ease] || ease, fill: f, iterations: iter });
  const done = new Promise((r) => { a.onfinish = a.oncancel = r; setTimeout(r, ms * iter + delay + 250); }); done.anim = a; return done;
}
export const enter = (el, { y = 14, x = 0, s = 1, ms = 320, delay = 0, ease = 'out' } = {}) => play(el, [{ opacity: 0, transform: `translate(${x}px,${y}px) scale(${s})` }, { opacity: 1, transform: 'none' }], { ms, delay, ease, fill: 'backwards' });
export const leave = async (el, { y = 10, x = 0, s = 1, ms = 220 } = {}) => { if (!el || !el.isConnected) return; el.style.pointerEvents = 'none'; await play(el, [{ opacity: getComputedStyle(el).opacity, transform: 'none' }, { opacity: 0, transform: `translate(${x}px,${y}px) scale(${s})` }], { ms, ease: 'soft', fill: 'forwards' }); el.remove(); };

// ------------------------------------------------------------------ the wire
// Finds where the headline (matra) of Bengali text runs, for whatever font is really in use, and threads a line exactly through it.
let mctx; const matras = new Map();
export function matra(el) { const c = getComputedStyle(el), fs = parseFloat(c.fontSize), lh = c.lineHeight === 'normal' ? fs * 1.3 : parseFloat(c.lineHeight), key = c.fontFamily + '|' + c.fontStyle; let m = matras.get(key); if (!m || !m.ok) { mctx = mctx || document.createElement('canvas').getContext('2d'); mctx.font = `${c.fontStyle} ${c.fontWeight} 200px ${c.fontFamily}`; const q = mctx.measureText('দ'), l = mctx.measureText('া'); m = { up: q.actualBoundingBoxAscent / 200, a: q.fontBoundingBoxAscent / 200, d: q.fontBoundingBoxDescent / 200, w: 0.066, ok: document.fonts ? document.fonts.check(`20px ${c.fontFamily.split(',')[0]}`, 'দ') : true, l }; matras.set(key, m); } const base = (lh - (m.a + m.d) * fs) / 2 + m.a * fs; return { y: base - m.up * fs + (m.w * fs) / 2, w: m.w * fs }; }
// Adds the line to a positioned box around the text. a, b: how far it runs past the words on each side (css lengths).
export function wire(textEl, a = '2em', b = '4em', cls = '') { const box = textEl.parentElement, m = matra(textEl); const l = h('i.thread', { class: cls, style: { top: textEl.offsetTop + m.y + 'px', left: `calc(${textEl.offsetLeft}px - ${a})`, width: `calc(${textEl.offsetWidth}px + ${a} + ${b})` } }); box.prepend(l); return l; }

// ------------------------------------------------------------------ open layers and focus
const FOCUS = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]';
const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
export class Layers {
  constructor(ui) {
    this.ui = ui; this.s = [];
    addEventListener('keydown', (e) => this.key(e), true);
    addEventListener('pointerdown', () => this.how('pointer'), true);
  }
  how(k) { const c = document.documentElement.classList; c.toggle('pointer', k === 'pointer'); c.toggle('keys', k === 'keys'); }
  get top() { return this.s[this.s.length - 1] || null; }
  get modal() { return this.s.some((l) => l.modal); }
  // {el, key(e) -> true if used, back(), modal, first: element or selector to focus}
  push(l) {
    l.modal = l.modal !== false; l.was = document.activeElement; this.s.push(l); this.ui.layerChange && this.ui.layerChange();
    if (l.modal && l.el) requestAnimationFrame(() => { if (this.top !== l) return; const f = typeof l.first === 'string' ? l.el.querySelector(l.first) : l.first || l.el.querySelector(FOCUS); if (f) f.focus({ preventScroll: true }); else { l.el.tabIndex = -1; l.el.focus({ preventScroll: true }); } });
    return () => this.drop(l);
  }
  drop(l) { const i = this.s.indexOf(l); if (i < 0) return; const top = i === this.s.length - 1; this.s.splice(i, 1); if (top) try { if (l.was && l.was.isConnected && l.was !== document.body) l.was.focus({ preventScroll: true }); else if (document.activeElement && l.el && l.el.contains(document.activeElement)) document.activeElement.blur(); } catch { /* gone */ } this.ui.layerChange && this.ui.layerChange(); }
  key(e) {
    const l = this.top; if (e.metaKey || e.altKey || (e.ctrlKey && e.code !== 'ControlLeft')) return;
    if (!l || !l.modal) { if (this.ui.freeKey && this.ui.freeKey(e)) this.eat(e); return; }
    const typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(range|checkbox|radio|button)$/.test(e.target.type || '');
    if (e.code === 'Escape') { this.eat(e); if (!e.repeat && l.back) l.back(); return; }
    if (l.pass) { if (l.key && l.key(e, typing)) this.eat(e); return; } // the game goes on listening (photo mode)
    if (l.key && l.key(e, typing)) return this.eat(e);
    if (typing) { e.stopImmediatePropagation(); return; }
    if (e.code === 'Tab') { this.how('keys'); this.cycle(l, e.shiftKey ? -1 : 1); return this.eat(e); }
    const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code];
    if (D) { this.how('keys'); const a = document.activeElement; if (a && a.type === 'range' && D[0]) { if (e.code.startsWith('Key')) { a.stepUp(D[0]); a.dispatchEvent(new Event('input', { bubbles: true })); return this.eat(e); } e.stopImmediatePropagation(); return; } this.move(l, D); return this.eat(e); }
    if (e.code === 'KeyE' && !e.repeat && document.activeElement && l.el.contains(document.activeElement)) { this.how('keys'); document.activeElement.click(); return this.eat(e); }
    e.stopImmediatePropagation(); if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') e.preventDefault();
  }
  eat(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  list(l) { return [...l.el.querySelectorAll(FOCUS)].filter((e) => shown(e) && !e.closest('[inert]')); }
  cycle(l, d) { const L = this.list(l); if (!L.length) return; const i = L.indexOf(document.activeElement); this.go(L[(i + d + L.length) % L.length]); }
  go(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still() ? 'auto' : 'smooth' }); this.ui.sfx('tick'); }
  // Moves focus to the nearest thing in a direction, judged by where things sit on the screen.
  move(l, [dx, dy]) {
    const L = this.list(l), a = document.activeElement; if (!L.length) return; if (!a || !L.includes(a)) return this.go(L[0]);
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let best = null, bs = 1e9;
    for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(); const ox = Math.max(q.left - cx, 0, cx - q.right), oy = Math.max(q.top - cy, 0, cy - q.bottom); const mx = q.left + q.width / 2 - cx, my = q.top + q.height / 2 - cy; const ahead = dx ? mx * dx : my * dy; if (ahead < 4 || (dx ? (q.left - r.left) * dx : (q.top - r.top) * dy) < 1) continue; const side = dx ? oy + Math.abs(my) * 0.12 : ox + Math.abs(mx) * 0.12; const s = ahead + side * 3.2; if (s < bs) { bs = s; best = e; } }
    if (best) this.go(best); else if (l.edge) l.edge([dx, dy]);
  }
  // Gamepad in menus: left stick or cross moves, A chooses, B steps back. Input.begin() reads the pad each frame.
  pad(I, dt) {
    const p = I && I.pad, l = this.top; if (!p) { this.pb = null; return; } const b = p.buttons.map((q) => q.pressed), was = this.pb || b; this.pb = b; if (!l || !l.modal) return; const hit = (i) => b[i] && !was[i]; if (l.pass) { if (hit(0) && l.key) l.key({ code: 'Enter', target: null }, false); if (hit(1) && l.back) l.back(); return; } const x = Math.abs(p.axes[0]) > 0.55 ? Math.sign(p.axes[0]) : (b[15] ? 1 : 0) - (b[14] ? 1 : 0), y = Math.abs(p.axes[1]) > 0.55 ? Math.sign(p.axes[1]) : (b[13] ? 1 : 0) - (b[12] ? 1 : 0);
    if (x || y) { this.rep = (this.rep ?? 0) - dt; if (this.rep <= 0) { this.rep = this.held ? 0.13 : 0.34; this.held = true; this.how('keys'); const k = y ? (y > 0 ? 'ArrowDown' : 'ArrowUp') : x > 0 ? 'ArrowRight' : 'ArrowLeft'; if (!(l.key && l.key({ code: k, target: null }, false))) this.move(l, y ? [0, y] : [x, 0]); } } else { this.rep = 0; this.held = false; }
    if (hit(0)) { if (!(l.key && l.key({ code: 'Enter', target: null }, false))) document.activeElement && l.el.contains(document.activeElement) && document.activeElement.click(); } if (hit(1) && l.back) l.back(); if (this.pb && !b[0] && was[0] && this.ui.talk) this.ui.talk.held = false;
  }
}
