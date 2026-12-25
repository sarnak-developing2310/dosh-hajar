// The wallet: what is in the pocket, what is in the bank, where it went. Two small graphs share one row of days, each on its own scale.
import { h, fill, node, inr, hm, dateOf, clamp } from '../dom.js';
import { icon } from '../icons.js';
import { qrLook } from '../qr.js';

const DAY = 86400, ROOM = /\brent\b|deposit|broker|first month|\bnights?$|twelve hours/i;
const nice = (m) => { if (m <= 0) return 10; const e = Math.pow(10, Math.floor(Math.log10(m))), q = m / e; return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => q <= k + 1e-9) * e; };
// what each of the last n days cost, and what was left at the end of it, worked back from today
export function byDay(s, today, n = 10) {
  const D = Array.from({ length: n }, (_, i) => ({ day: today - n + 1 + i, out: 0, room: 0, in: 0, left: 0 })); let first = 1e9; for (const [t, a, w] of s.ledger || []) { const d = Math.floor(t / DAY); first = Math.min(first, d); const q = D[d - D[0].day]; if (!q) continue; if (a > 0) q.in += a; else if (ROOM.test(w || '')) q.room -= a; else q.out -= a; }
  let b = (s.cash || 0) + (s.bank || 0); for (let i = n - 1; i >= 0; i--) { D[i].left = b; b -= D[i].in - D[i].out - D[i].room; } return D.filter((d) => d.day >= Math.max(0, Math.min(first, today)));
}
function graphs(D, today) {
  const say = h('p.wl-say', { 'aria-live': 'polite' }), wrap = h('div.wl-gr'); const W = 320, n = Math.max(D.length, 5), cw = (W - 34) / n, X = (i) => 34 + cw * (i + 0.5), bw = Math.min(22, cw - 5); const mo = nice(Math.max(...D.map((d) => d.out), 40)), ml = nice(Math.max(...D.map((d) => d.left), 100)); const Yo = (v) => 74 - (v / mo) * 56, Yl = (v) => 150 - (v / ml) * 46;
  const bar = (d, i) => { const y = Yo(d.out), hh = 74 - y, r = Math.min(4, hh); return d.out > 0 ? `<path class="b" data-i="${i}" d="M${X(i) - bw / 2} 74V${y + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V74z"/>` : ''; };
  const tick = (y, v) => `<path d="M34 ${y}H${W}" class="g"/><text x="29" y="${y + 3.5}" text-anchor="end">${ml >= 10000 && y > 80 ? v / 1000 + (v ? 'K' : '') : v.toLocaleString('en-IN')}</text>`; const L = D.map((d, i) => `${X(i).toFixed(1)} ${Yl(d.left).toFixed(1)}`), e = D.length - 1;
  const svg = node(`<svg class="wl-g" viewBox="0 0 ${W} 170" aria-hidden="true">${tick(Yo(mo), mo)}${tick(74, 0)}${D.map(bar).join('')}${tick(Yl(ml), ml)}${tick(150, 0)}${D.length > 1 ? `<path class="a" d="M${X(0)} 150L${L.join('L')}L${X(e)} 150z"/><path class="l" d="M${L.join('L')}"/>` : ''}<path class="x" d="M0 14V150" visibility="hidden"/>${D.length ? `<circle class="e" cx="${X(e)}" cy="${Yl(D[e].left)}" r="4.5"/>` : ''}${D.map((d, i) => `<text x="${X(i)}" y="166" text-anchor="middle"${d.day === today ? ' class="t"' : ''}>${d.day === today ? 'Today' : n > 8 && (e - i) % 2 ? '' : dateOf(d.day).en[0] + dateOf(d.day).en[1]}</text>`).join('')}</svg>`);
  const show = (i) => { const d = D[i], q = dateOf(d.day); fill(say, h('b', d.day === today ? 'Today' : q.en + ' ' + q.d), h('span', 'spent ', h('b.num', inr(d.out)), d.room ? [' and ', h('b.num', inr(d.room)), ' for the room'] : null, d.in ? [', earned ', h('b.num', inr(d.in))] : null), h('span', h('b.num', inr(d.left)), ' left')); svg.querySelectorAll('.b').forEach((b) => b.classList.toggle('on', +b.dataset.i === i)); const x = svg.querySelector('.x'), c = svg.querySelector('.e'); x.setAttribute('visibility', 'visible'); x.setAttribute('transform', `translate(${X(i)} 0)`); c.setAttribute('cx', X(i)); c.setAttribute('cy', Yl(d.left)); };
  const hit = h('div.wl-hit', { style: { left: (34 / W) * 100 + '%', width: ((cw * D.length) / W) * 100 + '%' } }, D.map((d, i) => h('button', { 'aria-label': `${dateOf(d.day).en} ${dateOf(d.day).d}: spent ${inr(d.out)}, ${inr(d.left)} left`, onpointerenter: () => show(i), onfocus: () => show(i), onclick: () => show(i) }))); wrap.append(h('small.wl-t', { style: { top: '0' } }, 'Spent each day, without the room'), h('small.wl-t', { style: { top: '49.5%' } }, 'What was left'), svg, hit); if (D.length) show(e); return h('div.cardy.wl-card', say, wrap);
}
function code(ctx) { const s = ctx.g.s, me = 'arko.biswas@jonaki'; ctx.page({ title: 'My code', bn: 'আমার কোড', cls: 'wl-code', body: h('div', h('div.wl-qr', qrLook(me), h('b', 'Arko Biswas'), h('small', me)), h('p.mute', 'Hold this out and the money comes to the bank, not to the pocket. Buses, trams and most pavements want the pocket.'), h('p.mute', 'In the bank now: ', h('b.num', inr(s.bank || 0)))) }); }

export const wallet = {
  id: 'wallet', name: 'Wallet', bn: 'টাকা', icon: 'wallet', order: 7,
  mount(el, ctx) {
    const g = ctx.g, draw = () => {
      const s = g.s, today = g.clock.day, eco = g.sim && g.sim.eco, L = (s.ledger || []).slice(-120).reverse(); let out = null; try { out = eco && eco.outlook && eco.outlook(); } catch { out = null; } const days = []; for (const q of L) { const d = Math.floor(q[0] / DAY); if (!days.length || days[days.length - 1][0] !== d) days.push([d, []]); days[days.length - 1][1].push(q); }
      fill(el, h('div.wl-top', h('div.wl-hero', h('small', 'All you have'), h('b.num', inr((s.cash || 0) + (s.bank || 0))), out && h('p', out.line.replace(/^₹[\d,]+\. /, ''))), h('div.wl-two', h('div.wl-cash', icon('note'), h('span', h('small', 'Pocket'), h('b.num', inr(s.cash || 0)))), h('button.wl-bank', { onclick: () => code(ctx) }, icon('qr'), h('span', h('small', 'Bank and phone'), h('b.num', inr(s.bank || 0)))))), out && out.due ? h('p.wl-due' + (out.due.amount > out.money && out.due.days < 6 ? '.warn' : ''), icon('key'), h('span', h('b', inr(out.due.amount)), ' to ' + out.due.name + ', ' + out.due.in)) : null,
        graphs(byDay(s, today), today), h('h3.sec', 'The account'), days.length ? days.slice(0, 14).map(([d, Q]) => { const o = Q.reduce((n, q) => n + (q[1] < 0 ? -q[1] : 0), 0); return h('div.wl-day', h('h4', d === today ? 'Today' : d === today - 1 ? 'Yesterday' : dateOf(d).en + ' ' + dateOf(d).d + ' ' + dateOf(d).short.slice(-3), o ? h('span.num', inr(o)) : null), Q.map(([t, a, w]) => h('div.wl-row' + (a > 0 ? '.in' : ''), h('time.num', hm(t)), h('span', w || (a > 0 ? 'Received' : 'Spent')), h('b.num', (a > 0 ? '+' : '') + inr(a))))); }) : h('p.empty', 'Nothing spent yet. That will not last.'));
    }; draw(); ctx.root.again = draw; ctx.on('money', () => { if (ctx.phone.stack.length === 1) draw(); });
  },
};
void clamp;
