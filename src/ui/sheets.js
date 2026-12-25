// Everything read as one piece of paper: letters, notebook pages, forms, notices, receipts, painted boards.
//   await sheet(ui, { title, bn, body, lines, kind, n, actions: [{ id, t }] }) -> action id     Escape takes the last action, which should be the safe one
//   kind  'page' (the notebook)  'slip'  'note' (by hand)   'notice' (typed, pinned)   'receipt' (till paper)   'sign' (painted tin)   else a printed form
import { h, play, enter, leave, still } from './dom.js';
import { Ink } from './hand.js';
import { sketch, hasSketch } from './sketch.js';
import { leaf, flow, sheetCanvas } from './leaf.js';

const HAND = { page: 1, slip: 1, note: 1 };
// Handwritten papers: measured once on a dry run, then painted, then written out in front of the reader.
function written(ui, p, kind) {
  const lines = p.lines || String(p.body || '').split('\n').map((text) => ({ who: '', text })), page = kind === 'page', slip = kind === 'slip', W = page ? 520 : slip ? 236 : 400, M = page ? 74 : 34, PI = page ? 27 : 25, top = page ? 64 : 48, k = page ? 1.16 : 1.1, m = (lines[0]?.text || '').match(/^(\d{1,3})\./), n = p.n || (m && +m[1]) || (/^\d+$/.test(p.title || '') ? +p.title : 0);
  const pic = page && n && hasSketch(n) && lines.length > 1, o = { pitch: PI, k, plain: 'K' }, end = flow(new Ink(n || 9), lines, M, top, W - M - 28, o), H = Math.max(slip ? 150 : page ? 330 : 190, end + (pic ? 96 : 0) + (page ? 18 : 2));
  const s = Math.min((innerHeight * 0.86 - ui.rem * 5) / H, (innerWidth * 0.9) / W, ui.rem / 15), [c, g] = sheetCanvas(W, H, s * Math.min(2, devicePixelRatio || 1)); c.style.width = W * s + 'px'; c.style.height = H * s + 'px';
  leaf(g, W, H, page ? { seed: p.id || n, rule: PI, top, margin: M - 9, spine: 1 } : { seed: p.id || p.title, spine: 0, tone: slip ? '#F6E3B4' : '#FCF6E6' }); const ink = new Ink(n || 9); flow(ink, lines, M, top, W - M - 28, o); if (pic) sketch(ink, n, W - 28 - 118, end - PI * 0.4, 112, lines.some((l) => l.who === 'T') ? 'T' : 'A');
  let to = 0, on = true; const quick = still() || ink.len < 60; if (quick) { ink.draw(g); on = false; } else { const speed = Math.max(1.5, ink.len / 5200); let last = 0; const go = (t) => { if (!on || !c.isConnected) return; const dt = last ? Math.min(60, t - last) : 0; last = t; const a = to; to += dt * speed; if (to > a) ink.draw(g, to, Math.max(0, a - 1)); if (to >= ink.len) on = false; else requestAnimationFrame(go); }; setTimeout(() => { ui.sfx('penline', 0.6); requestAnimationFrame(go); }, 420); }
  return { el: h('div.sh-hand', c, h('div.sr', p.title, '. ', lines.map((l) => l.text).join(' '))), get busy() { return on; }, finish() { if (!on) return; on = false; ink.draw(g, Infinity, Math.max(0, to - 1)); } };
}
// "Rent: ₹2,800" becomes a row with leaders; [in brackets] is a rubber stamp; ~~this~~ is struck out; * starts the small print
const line = (t) => { t = t.trim(); if (!t) return h('div.gap'); const st = t.match(/\[(?!Across)[^\]]+\]/g); if (st && t.replace(/\[[^\]]+\]/g, '').trim() === '') return h('div.stamps', st.map((q, i) => h('span.stamp', { style: { transform: `rotate(${i % 2 ? 4 : -6}deg)` } }, /^\[stamp\]$/i.test(q) ? 'PAID' : q.slice(1, -1)))); if (/^\[Across/.test(t)) return null; if (/^[A-Z][A-Z ]{9,}$/.test(t)) return h('div.stamps', h('span.stamp.big', t)); if (t[0] === '*') return h('p.fine', t); const s = t.match(/^~~(.*)~~$/); if (s) return h('p', h('s', s[1])); const q = t.match(/^([^:.]{2,46}):\s+((?:about )?₹.{1,40})$/); if (q) return h('div.row', h('span', q[1]), h('i'), h('b.num', q[2])); const l = t.match(/^(\d+)\.\s+(.*)$/); if (l) return h('p.li', h('b.num', l[1]), h('span', l[2])); return h('p', t); };
const printed = (p, kind) => ({ el: h('div.sh-paper.' + kind, kind === 'notice' && [h('i.pinn'), h('i.pinn.r')], h('header', p.bn && h('span.b', { lang: 'bn' }, p.bn), h('h2', p.title || '')), h('div.body.scroll', p.body && p.body.nodeType ? p.body : String(p.body || '').split('\n').map(line))), busy: false, finish() {} });

export function sheet(ui, p = {}) {
  const kind = HAND[p.kind] ? p.kind : /^(notice|receipt|sign)$/.test(p.kind) ? p.kind : /^(job|room)$/.test(p.kind) ? 'notice' : 'form', S = HAND[kind] ? written(ui, p, kind) : printed(p, kind), acts = p.actions && p.actions.length ? p.actions : [{ id: 'ok', t: 'Put it away' }], born = performance.now();
  return new Promise((ok) => {
    let off, free, open = true; const shut = (id) => { if (!open || performance.now() - born < 260) return; open = false; ui.sfx(kind === 'page' ? 'book_close' : 'paper', 0.8); off(); free(); el.style.pointerEvents = 'none'; el.firstChild.style.pointerEvents = 'none'; leave(el, { y: 20, ms: 220 }); ok(id); }, back = () => shut(acts[acts.length - 1].id);
    const press = (a) => () => (S.busy ? S.finish() : shut(a.id)), B = acts.map((a, i) => h('button.btn', { class: i === 0 ? 'go' : 'pale', disabled: !!a.disabled, onclick: press(a) }, a.t)), el = h('section.sh', { role: 'dialog', 'aria-label': p.title || 'A piece of paper', class: 'k-' + kind }, h('div.veil', { onclick: () => (S.busy ? S.finish() : acts.length === 1 && back()) }), h('div.sh-hold', { onclick: () => S.finish() }, S.el), h('div.sh-acts', B));
    ui.at.stage.append(el); free = ui.hold('menu'); off = ui.layers.push({ el, first: '.btn:not(:disabled)', back, key: (e) => { if (!/^(KeyE|Enter|Space)$/.test(e.code)) return false; if (e.repeat) return true; const a = document.activeElement, b = B.includes(a) ? a : B.find((q) => !q.disabled); if (b) { b.focus({ preventScroll: true }); b.click(); } return true; } });
    ui.sfx(kind === 'page' ? 'book_open' : 'paper'); play(el.firstChild, [{ opacity: 0 }, { opacity: 1 }], { ms: 280 }); play(S.el, [{ opacity: 0, transform: 'translateY(60px) rotate(-3deg)' }, { opacity: 1, transform: 'none' }], { ms: 480 }); enter(el.lastChild, { y: 12, delay: 200 });
  });
}
