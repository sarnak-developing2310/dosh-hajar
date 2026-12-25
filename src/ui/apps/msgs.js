// Messages and calls. Threads are the story's: g.s.phone.threads[id] = { name, bn, msgs:[{ t, me, text, bn }], unread, ask:{ opts:[...] } }
import { h, fill, play, enter, hm, dateOf, sleep, esc } from '../dom.js';
import { icon } from '../icons.js';

export const face = (ui, id, name, expr = 'calm') => { const c = ui.portrait(id, expr, { w: 120, h: 144 }); return h('span.fc', c || (name || id || '?').trim()[0].toUpperCase()); };
const threads = (g) => ((g.s || {}).phone || {}).threads || {};
export const nameOf = (g, id) => { const T = threads(g)[id], c = g.story && g.story.cast && g.story.cast[id]; return { name: (T && T.name) || (c && c.name) || id, bn: (T && T.bn) || (c && c.bn) || '' }; };
const story = (g) => (g.story && g.story.phone) || null;
const when = (t, now) => { const d = Math.floor(t / 86400), n = Math.floor(now / 86400); return d === n ? hm(t) : d === n - 1 ? 'Yesterday' : dateOf(d).short.slice(0, n - d < 6 ? 3 : undefined); };

function openThread(ctx, id) {
  const g = ctx.g, T = threads(g)[id] || { msgs: [] }, N = nameOf(g, id); const list = h('div.ms-list'), foot = h('div.ms-foot'); let shown = 0, lastDay = -1;
  const p = ctx.page({ title: N.name, bn: N.bn, cls: 'msgs', body: list, foot, actions: [{ icon: 'call', label: 'Call ' + N.name, fn: () => dial(ctx, id) }] }); p.id = id;
  const read = () => { const S = story(g); if (S && S.read) S.read(id); else { const P = g.s.phone; P.unread = Math.max(0, (P.unread || 0) - (T.unread || 0)); T.unread = 0; } };
  const down = (soft) => p.body.scrollTo({ top: 1e6, behavior: soft ? 'smooth' : 'auto' });
  const draw = (soft) => {
    const M = T.msgs || []; if (shown > M.length) { fill(list); shown = 0; lastDay = -1; }
    for (; shown < M.length; shown++) { const m = M[shown], d = Math.floor(m.t / 86400), prev = M[shown - 1]; if (d !== lastDay) { list.append(h('p.ms-day', dateOf(d).en + ' ' + dateOf(d).d + ' ' + dateOf(d).short.slice(-3))); lastDay = d; } const same = prev && prev.me === m.me && m.t - prev.t < 600 && Math.floor(prev.t / 86400) === d; const b = h('div.ms' + (m.me ? '.me' : ''), { class: same ? 'same' : '' }, h('p', m.text), m.bn && h('p.bn', { lang: 'bn' }, m.bn), h('time', hm(m.t))); list.append(b); if (soft) enter(b, { y: 12, x: m.me ? 12 : -12, ms: 300 }); }
    const S = story(g), O = (S && S.opts ? S.opts(id) : T.ask && T.ask.opts) || []; fill(foot, O.length ? h('div.ms-opts', O.map((t, i) => h('button', { onclick: () => { if (S && S.reply) S.reply(id, i); else { T.msgs.push({ t: g.clock.t, me: true, text: t }); T.ask = null; } ctx.ui.sfx('send'); draw(true); p.head.querySelector('.bk').focus({ preventScroll: true }); } }, t))) : h('p.ms-none', 'Nothing to say to that just now.')); down(soft);
  };
  read(); draw(false); requestAnimationFrame(() => down(false)); p.refresh = () => { read(); draw(true); }; ctx.every(() => { if ((T.msgs || []).length !== shown) p.refresh(); }); return p;
}

export const messages = {
  id: 'messages', name: 'Messages', bn: 'বার্তা', icon: 'messages', order: 2, badge: (g) => ((g.s || {}).phone || {}).unread || 0,
  mount(el, ctx) {
    const g = ctx.g, draw = () => { const T = threads(g), L = Object.keys(T).filter((k) => T[k].msgs && T[k].msgs.length).sort((a, b) => T[b].msgs[T[b].msgs.length - 1].t - T[a].msgs[T[a].msgs.length - 1].t); fill(el, L.length ? L.map((k) => { const m = T[k].msgs[T[k].msgs.length - 1], n = nameOf(g, k); return h('button.rowb.ms-row', { class: T[k].unread ? 'new' : '', onclick: () => openThread(ctx, k) }, face(ctx.ui, k, n.name), h('span.m', h('b', n.name, n.bn && h('span', { lang: 'bn' }, n.bn)), h('small', (m.me ? 'You: ' : '') + m.text)), h('span.e', h('small', when(m.t, g.clock.t)), T[k].unread ? h('i.cnt.num', String(T[k].unread)) : null)); }) : h('p.empty', 'No messages yet. Ma types slowly, but she types.')); };
    draw(); ctx.root.again = draw; ctx.draw = draw; if (ctx.arg && ctx.arg.thread) openThread(ctx, ctx.arg.thread);
  },
  ping(d, ctx) { const top = ctx.phone.stack[ctx.phone.stack.length - 1]; if (top && top.id === d.from) { top.refresh(); return true; } if (top === ctx.root) { ctx.draw(); return true; } return false; },
};

// ---------------------------------------------------------------- calls
const log = (g, id, kind) => { const P = g.s.phone; (P.calls = P.calls || []).push([Math.round(g.clock.t), id, kind]); if (P.calls.length > 40) P.calls.shift(); };
function callPage(ui, id, line) { const N = nameOf(ui.g, id), pic = h('div.cl-pic', h('i'), h('i'), h('i'), face(ui, id, N.name, 'calm')); return h('div.cl', h('div.cl-top', pic, N.bn && h('span', { lang: 'bn' }, N.bn), h('b', N.name), h('small', line))); }
async function dial(ctx, id) {
  const ui = ctx.ui, g = ui.g, N = nameOf(g, id), scr = callPage(ui, id, 'Calling…'); let on = true; const note = scr.querySelector('small'); const end = () => { if (!on) return; on = false; off(); play(scr, [{ opacity: 1 }, { opacity: 0 }], { ms: 220 }).then(() => scr.remove()); };
  const stop = h('button.cl-no', { 'aria-label': 'Hang up', onclick: () => { ui.sfx('phone_end'); end(); } }, icon('call')); scr.append(h('div.cl-act', h('div', stop, h('small', 'Hang up')))); ctx.phone.screen.append(scr); play(scr, [{ opacity: 0 }, { opacity: 1 }], { ms: 260 }); const off = ui.layers.push({ el: scr, first: stop, back: () => stop.click() });
  ui.sfx('phone_call', 0.8); await sleep(1900); if (!on) return; const can = id === 'ma' ? g.story && g.story.callMa : g.story && g.story.call; if (can) { ui.sfx('phone_pick'); log(g, id, 'out'); end(); ctx.phone.close(); try { await can.call(g.story, id); } finally { ui.sfx('phone_end'); } return; }
  ui.sfx('phone_call', 0.8); await sleep(2400); if (!on) return; log(g, id, 'none'); note.textContent = N.name + ' does not pick up.'; await sleep(1500); end();
}
export const calls = {
  id: 'calls', name: 'Calls', bn: 'ফোন', icon: 'calls', order: 3,
  mount(el, ctx) {
    const g = ctx.g, P = g.s.phone, draw = () => { const ids = [...new Set(['ma', ...Object.keys(threads(g))])], C = (P.calls || []).slice(-8).reverse(); fill(el, h('button.cardy.cl-ma', { onclick: () => dial(ctx, 'ma') }, face(ctx.ui, 'ma', 'Ma', 'smile'), h('span.m', h('b', { lang: 'bn' }, 'মা'), h('small', g.clock.h >= 20 && g.clock.h < 22 ? 'She is free now. She has been free since eight.' : g.clock.h < 6 || g.clock.h >= 22 ? 'Asleep by now, with the phone under the pillow' : 'Evenings are best, after eight')), icon('call')), h('h3.sec', 'People'), ids.filter((k) => k !== 'ma').map((k) => { const n = nameOf(g, k); return h('button.rowb', { onclick: () => dial(ctx, k) }, face(ctx.ui, k, n.name), h('span.m', h('b', n.name), n.bn && h('small', { lang: 'bn' }, n.bn)), icon('call')); }), C.length ? [h('h3.sec', 'Lately'), C.map(([t, id, k]) => h('div.rowb.quietrow', h('span.m', h('b', nameOf(g, id).name), h('small', { in: 'Rang you', out: 'You rang', miss: 'You did not pick up', none: 'No answer' }[k] || '')), h('small.e', when(t, g.clock.t))))] : null); };
    draw(); ctx.root.again = draw;
  },
};
// Somebody rings: the phone comes up by itself. -> 'answer' | 'later'
export async function ring(ui, id) {
  const ph = ui.phone, was = ph.isOpen; if (!was) await ph.open(); return new Promise((ok) => {
    const scr = callPage(ui, id, 'is ringing'); scr.classList.add('in'); let on = true, n = 0; const end = (a) => { if (!on) return; on = false; off(); clearInterval(k); log(ui.g, id, a === 'answer' ? 'in' : 'miss'); if (!was) ph.close(); play(scr, [{ opacity: 1 }, { opacity: 0 }], { ms: 240 }).then(() => scr.remove()); ok(a); };
    const yes = h('button.cl-yes', { 'aria-label': 'Pick up', onclick: () => end('answer') }, icon('call')), no = h('button.cl-no', { 'aria-label': 'Let it ring', onclick: () => end('later') }, icon('call')); scr.append(h('div.cl-act', h('div', no, h('small', 'Let it ring')), h('div', yes, h('small', 'Pick up')))); ph.screen.append(scr); play(scr, [{ opacity: 0 }, { opacity: 1 }], { ms: 320 });
    const off = ui.layers.push({ el: scr, first: yes, back: () => end('later') }); const go = () => { if (n++ > 5) return end('later'); ui.sfx('ring', 0.9); }; go(); const k = setInterval(go, 3200);
  });
}
void esc;
