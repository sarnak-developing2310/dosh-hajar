// Title screen over the live city, with settings and credits in a paper panel.
import { h, play, enter, leave, sleep, still, inr, hm, dateOf } from './dom.js';
import { icon } from './icons.js';
import { logo, drawLogo } from './logo.js';
import { settingsPanel, helpPanel } from './settings.js';

export const saveLine = (s) => { if (!s) return ''; const d = Math.floor((s.t || 0) / 86400); return [`Day ${d + 1}, ${dateOf(d).short}, ${hm(s.t || 0)}`, s.place, inr((s.cash || 0) + (s.bank || 0)), s.found && s.found + (s.found === 1 ? ' thing' : ' things') + ' found'].filter(Boolean).join(' · '); };

export function about() {
  const P = (...t) => h('p', ...t);
  return h('div.about',
    h('p.lead', 'You arrive in Kolkata with one bag and ten thousand rupees. In a second-hand notebook someone has begun a list: ten thousand things this city gives you for nothing.'),
    h('h3', 'What is measured'), P('Streets, the outlines of buildings, parks, water, tram tracks, railway lines, metro lines, stations and their gates are where OpenStreetMap contributors mapped them. The heights of buildings come from satellite measurements. Fares, first and last trains, opening hours, holidays, sunrise and the weather of these weeks in autumn 2026 were looked up.'),
    h('h3', 'What is imagined'), P('Everyone you meet, every shop, landlord and employer, and everything that happens. The painted faces of the houses, the signs, the rooms, the phone in your pocket. Where no timetable or price was published, we made a careful guess.'),
    h('h3', 'Credits'), P('Map data © OpenStreetMap contributors, available under the Open Database License (ODbL). openstreetmap.org/copyright'), P('Building heights: Google Research, Open Buildings 2.5D Temporal Dataset, licensed CC BY 4.0.'), P('Type: Tiro Bangla by Tiro Typeworks, Anek Bangla by Ek Type, Alkatra by Suman Bhandary, under the SIL Open Font License, served by Google Fonts. The name of the game and both handwritings are our own pen strokes.'), P('Pictures, models, music and sound are made by the game’s own code. Dosh Hajar is an original story. It is not connected with any film, studio, company or public service, and any likeness to a living person is chance.'));
}

// a sheet of paper from the right: used by the title and by the pause screen
function pages(ui, el) {
  let panel = null, off = null; const shut = () => { if (!panel) return; const p = panel; panel = null; off(); el.classList.remove('open'); ui.sfx('close'); leave(p, { x: 24, y: 0 }); };
  const open = (title, bn, body) => { if (panel) { panel.remove(); off(); } ui.sfx('open'); panel = h('section.t-panel', { role: 'dialog', 'aria-label': title }, h('header', h('h2', title, h('span', { lang: 'bn' }, bn)), h('button.cls', { 'aria-label': 'Close', onclick: shut }, icon('x'))), h('div.body.scroll', body)); el.append(panel); el.classList.add('open'); enter(panel, { x: 36, y: 0, ms: 420 }); off = ui.layers.push({ el: panel, back: shut }); };
  return { open, shut, end() { if (panel) { off(); panel.remove(); panel = null; } } };
}
const item = (t, bn, fn, sub) => h('button', { onclick: fn }, h('span', t), h('span', { lang: 'bn' }, bn), sub && h('small', sub));

// Esc in the street: the world waits, dimmed; the same words hang at the left.
export function pauseScreen(ui, first) {
  const free = ui.hold('menu'); const el = h('div.title.pause', h('div.p-shade')); const P = pages(ui, el), c = ui.g.clock; let done; const end = new Promise((r) => (done = r)); const close = () => { P.end(); drop(); free(); ui.sfx('resume', 0.7); leave(el, { y: 0, ms: 260 }); done(); };
  const keep = async () => { const L = await ui.saves.list(); P.open('Save', 'রেখে দিন', h('div.slots', [1, 2, 3].map((k) => { const s = L.find((x) => String(x.slot) === String(k)); return h('button.slot', { onclick: async () => { const ok = await ui.saves.save(k); P.shut(); ui.toast(ok === false ? 'It could not be saved' : ok === 'visit' ? 'Saved, but only until you close this page' : 'Saved', { sub: ok === true ? 'Place ' + k : 'The browser does not let this page store things', icon: ok === true ? 'check' : 'info', kind: ok === true ? 'good' : 'bad' }); if (ok !== false) ui.sfx('save'); } }, h('b', 'Place ' + k), h('small', s ? saveLine(s) : 'Empty')); }), h('p', { style: { marginTop: '.8em', color: 'var(--ink-2)' } }, 'Your last moment is also kept by itself, whenever you sleep.'))); };
  const menu = h('nav.t-menu', { 'aria-label': 'Paused' }, item('Carry on', 'চলো', close), item('Save', 'রেখে দিন', keep), item('Settings', 'সেটিংস', () => P.open('Settings', 'সেটিংস', settingsPanel(ui))), item('Controls', 'কী দিয়ে কী হয়', () => P.open('Controls', 'কী দিয়ে কী হয়', helpPanel(ui))), item('About and credits', 'এই খেলা', () => P.open('About', 'এই খেলা', about())), item('Leave for the title', 'শুরুর পাতা', () => { P.open('Leave this life for now?', 'আজ এ পর্যন্ত', h('div.about', h('p.lead', 'What you have not saved since you last slept will be lost.'), h('div', { style: { display: 'flex', gap: '.6rem', marginTop: '1.2rem', flexWrap: 'wrap' } }, h('button.btn.go', { onclick: async () => { await ui.saves.save('auto'); location.reload(); } }, 'Save and leave'), h('button.btn.quiet', { onclick: () => location.reload() }, 'Leave without saving')))); }));
  el.append(h('div.p-now', h('b.num', c ? hm(c.t) : ''), h('span', { lang: 'bn' }, c ? dateOf(c.day).bn : ''), h('span', c ? dateOf(c.day).short : '')), menu); ui.at.stage.append(el); play(el.firstChild, [{ opacity: 0 }, { opacity: 1 }], { ms: 260 }); [...menu.children].forEach((q, i) => enter(q, { x: -12, y: 0, ms: 340, delay: i * 40 })); ui.sfx('pause', 0.7); const drop = ui.layers.push({ el: menu, first: 'button', back: close });
  if (first === 'help') P.open('Controls', 'কী দিয়ে কী হয়', helpPanel(ui)); return end;
}

export async function titleScreen(ui, { saves } = {}) {
  const box = ui.at.title; box.textContent = ''; const last = saves && saves.length ? saves.slice().sort((a, b) => (b.when || 0) - (a.when || 0))[0] : null; let pick; const picked = new Promise((r) => (pick = r));
  const tall = innerHeight > innerWidth; const mark = h('div.t-logo', logo({ layout: tall ? 'stack' : 'wide' })); const el = h('div.title', mark, h('p.t-sub', 'Ten thousand rupees. Ten thousand things that cost nothing.'));
  const P = pages(ui, el), open = P.open, shut = P.shut;
  const go = (a) => { ui.sfx('tap'); pick(a); };
  const fresh = () => { if (!last) return go({ action: 'new', slot: 0 }); open('Begin again?', 'আবার শুরু', h('div.about', h('p.lead', 'A new life starts at Sealdah, 06:38 on Monday 14 September, with ₹10,000.'), h('p', 'Your present life stays where it is. It is only written over when you save into the same place.'), h('div.row', { style: { display: 'flex', gap: '.6rem', marginTop: '1.2rem' } }, h('button.btn.go', { onclick: () => go({ action: 'new', slot: 0 }) }, 'Begin'), h('button.btn.quiet', { onclick: shut }, 'Not now')))); };
  const lives = () => open('Lives', 'জীবন', h('div.slots', saves.map((s) => h('button.slot', { onclick: () => go({ action: 'continue', slot: s.slot }) }, h('b', s.label || (s.slot === 'auto' ? 'Last moment' : 'Place ' + s.slot)), h('small', saveLine(s))))));
  const menu = h('nav.t-menu', { 'aria-label': 'Main menu' }, last && item('Continue', 'আবার চলো', () => go({ action: 'continue', slot: last.slot }), saveLine(last)), item('New game', 'নতুন শুরু', fresh), saves && saves.length > 1 && item('Other lives', 'অন্য জীবন', lives), item('Settings', 'সেটিংস', () => open('Settings', 'সেটিংস', settingsPanel(ui))), item('Controls', 'কী দিয়ে কী হয়', () => open('Controls', 'কী দিয়ে কী হয়', helpPanel(ui))), item('About and credits', 'এই খেলা', () => open('About', 'এই খেলা', about())));
  el.append(menu, h('p.t-foot', 'Kolkata, autumn 2026. Map © OpenStreetMap contributors.')); box.append(el); const drop = ui.layers.push({ el: menu, first: 'button', back: () => {} });
  const slow = still() ? 0 : 1; menu.style.opacity = 0; el.querySelector('.t-sub').style.opacity = 0; el.querySelector('.t-foot').style.opacity = 0; ui.sfx('card', 0.6);
  drawLogo(mark.firstChild); const hurry = () => el.classList.add('hurry'); el.addEventListener('pointerdown', hurry, { once: true });
  await sleep(slow * 2300); play(el.querySelector('.t-sub'), [{ opacity: 0 }, { opacity: 1 }], { ms: 1400, ease: 'soft' }); await sleep(slow * 700); menu.style.opacity = 1;[...menu.children].forEach((c, i) => play(c, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { ms: 700, delay: i * 110, fill: 'backwards' })); play(el.querySelector('.t-foot'), [{ opacity: 0 }, { opacity: 1 }], { ms: 1200, delay: 700 });
  const r = await picked; P.end(); drop(); // the birds leave first, then the letters
  el.querySelectorAll('.crow .hop').forEach((c, i) => play(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate(20px,-90px) rotate(-14deg)', opacity: 1, offset: 0.25 }, { transform: `translate(${i ? -900 : 900}px,-1500px) rotate(-8deg)`, opacity: 0 }], { ms: 1500, ease: 'in' })); await sleep(slow * 420); await play(el, [{ opacity: 1 }, { opacity: 0 }], { ms: 1200, ease: 'soft' }); el.remove(); return r;
}
