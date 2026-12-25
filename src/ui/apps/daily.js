// Weather, calendar, music and settings.
import { h, fill, node, hm, dateOf, banglaDate, bnNum, clamp, MONTHS } from '../dom.js';
import { icon } from '../icons.js';
import { paint } from '../paint.js';
import { settingsPanel, helpPanel } from '../settings.js';
import { about, saveLine } from '../title.js';

let W = null, K = null, T = null, Q = null; const need = async () => { if (W) return; const get = (u) => import(u).catch(() => ({})); [W, K, T, Q] = await Promise.all([get('../../sim/weather.js'), get('../../sim/calendar.js'), get('../../sim/tide.js'), get('../../sim/water.js')]); };
const WI = { sun: 'sun', partly: 'suncloud', cloud: 'cloud', haze: 'haze', shower: 'rain', rain: 'rain', storm: 'storm' };
const hhmm = (x) => hm(x * 3600);

// The next 24 hours in two rows that share the hours: warmth as a line, rain as bars. Each row has its own scale.
const wet = (r) => (r < 0.03 ? 'dry' : r < 0.16 ? 'a drizzle' : r < 0.42 ? 'rain' : r < 0.72 ? 'heavy rain' : 'a downpour');
function dayGraph(t0) {
  const w = 320, P = [], R = [], N = 48; let lo = 99, hi = -99, a = 0, b = 0; for (let i = 0; i <= N; i++) { const o = W.weatherAt(t0 + i * 1800); P.push(o.tempC); R.push(W.rainAt(t0 + i * 1800)); if (o.tempC < lo) { lo = o.tempC; b = i; } if (o.tempC > hi) { hi = o.tempC; a = i; } }
  const X = (i) => 4 + (i / N) * (w - 8), Y = (v) => 24 + (1 - (v - lo) / Math.max(3, hi - lo)) * 30, base = 98, at = (i) => clamp(X(i), 14, w - 14), h0 = (t0 % 86400) / 3600; const bars = []; for (let i = 0; i < N; i += 2) { const r = Math.max(R[i], R[i + 1]), y = Math.pow(r, 0.7) * 36; if (r > 0.02) { const q = Math.min(4, y); bars.push(`<path class="rb" d="M${X(i) + 1.2} ${base}v${-(y - q)}q0 ${-q} ${q} ${-q}h${10.6 - 2 * q}q${q} 0 ${q} ${q}v${y - q}z"/>`); } }
  const svg = node(`<svg class="wx-g" viewBox="0 0 ${w} 116" aria-hidden="true"><path class="tl" d="M${P.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}"/><text class="s" x="${at(a)}" y="${Y(hi) - 7}" text-anchor="middle">${Math.round(hi)}°</text><text class="s" x="${at(b)}" y="${Y(lo) + 15}" text-anchor="middle">${Math.round(lo)}°</text><path class="g" d="M4 ${base}H${w - 4}"/>${bars.join('')}${bars.length ? '' : `<text x="${w / 2}" y="${base - 12}" text-anchor="middle">No rain in the next day</text>`}${[0, 12, 24, 36, 48].map((i) => `<text x="${at(i)}" y="113" text-anchor="middle">${i ? String(Math.floor(h0 + i / 2) % 24).padStart(2, '0') : 'Now'}</text>`).join('')}<path class="x" d="M0 8V${base}" visibility="hidden"/></svg>`);
  const say = h('p.wx-say', { 'aria-live': 'polite' }), show = (k) => { const i = k * 6 + 3; fill(say, h('b.num', hm(t0 + i * 1800)), h('b.num', Math.round(P[i]) + '°'), h('span', wet(Math.max(...R.slice(k * 6, k * 6 + 7))))); const x = svg.querySelector('.x'); x.setAttribute('transform', `translate(${X(i)} 0)`); x.setAttribute('visibility', 'visible'); };
  fill(say, h('span', 'The next 24 hours')); return h('div', say, h('div.wl-gr', svg, h('div.wl-hit', { style: { left: 0, width: '100%' } }, Array.from({ length: 8 }, (_, k) => h('button', { 'aria-label': `${hm(t0 + (k * 6 + 3) * 1800)}: ${Math.round(P[k * 6 + 3])} degrees, ${wet(Math.max(...R.slice(k * 6, k * 6 + 7)))}`, onpointerenter: () => show(k), onfocus: () => show(k), onclick: () => show(k) })))));
}
export const weather = {
  id: 'weather', name: 'Weather', bn: 'আবহাওয়া', icon: 'weather', order: 8,
  async mount(el, ctx) {
    await need(); if (!W.weatherAt) return fill(el, h('p.empty', 'The weather office is not answering.')); const g = ctx.g, t = g.clock.t, o = W.weatherAt(t), day = Math.floor(t / 86400), cv = h('canvas', { width: 700, height: 420 }); paint(cv, { hour: g.clock.h, kind: 'roofs', seed: 9, cloud: clamp(o.cloud, 0.1, 0.95), rain: o.rain, horizon: 0.86 }); const S = K.sunOf ? K.sunOf(day) : null;
    const nr = W.nextRain && W.nextRain(t, 14 * 3600), nd = o.rain0 > 0.08 && W.nextDry && W.nextDry(t); const qt = (x) => hm(Math.round(x / 900) * 900); const line = o.rain0 > 0.08 ? (nd ? 'Should ease around ' + qt(nd) : 'No end in sight today') : nr ? 'Rain about ' + qt(nr) + (nr - t < 3600 ? ', so walk quickly' : '') : 'No rain before tomorrow'; let moon = ''; try { moon = T.moonName ? T.moonName(t) : ''; } catch { moon = ''; } let F = []; try { F = Q.floodSpots ? Q.floodSpots(t).sort((a, b) => b.depth - a.depth).slice(0, 5) : []; } catch { F = []; }
    fill(el, h('div.wx-now', cv, h('div', h('b.num', Math.round(o.tempC) + '°'), h('span', W.nowLine ? W.nowLine(o) : o.kind), h('small', 'Feels like ' + Math.round(o.feels) + '°, ' + o.humid + '% damp'))), h('p.wx-line', icon(nr || nd ? 'rain' : 'sun'), line), h('div.cardy', dayGraph(t)),
      F.length ? h('div.cardy.wx-water', h('b', 'Water on the road'), F.map((s) => h('div', h('span', s.name || s.en || s.id), h('small', Q.depthWord ? Q.depthWord(s.depth) : '')))) : null,
      h('h3.sec', 'The days ahead'), h('div.wx-days', [0, 1, 2, 3, 4, 5].map((i) => { const f = W.forecast(day + i), D = dateOf(day + i); return h('div', h('b', i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : D.en), icon(WI[f.icon] || 'cloud'), h('span.num', f.max + '°', h('i', f.min + '°')), h('small', [].concat(f.say)[0])); })),
      h('div.wx-bits', S && [h('div', icon('sun'), h('b.num', hhmm(S.rise)), h('small', 'Sunrise')), h('div', icon('moon'), h('b.num', hhmm(S.set)), h('small', 'Sunset'))], h('div', icon('wind'), h('b.num', (o.windKmh || 0) + ' km/h'), h('small', 'From the ' + (W.windName ? W.windName(o.windFrom) : ''))), moon && h('div', icon('moon'), h('b', moon), h('small', 'Tonight'))));
  },
};

export const calendar = {
  id: 'calendar', name: 'Calendar', bn: 'ক্যালেন্ডার', icon: 'calendar', order: 9,
  async mount(el, ctx) {
    await need(); const today = ctx.g.clock.day; let sel = today; const cal = (d) => (K.calDay ? K.calDay(d) : { title: null, note: '', shut: [] });
    const draw = () => {
      const D = dateOf(sel), B = banglaDate(sel), c = cal(sel), red = D.dow === 0 || c.state; const first = sel - (D.d - 1), dow = dateOf(first).dow, n = new Date(Date.UTC(D.y, D.m + 1, 0)).getUTCDate(); const cells = []; for (let i = 0; i < dow; i++) cells.push(h('span')); for (let i = 0; i < n; i++) { const d = first + i, q = cal(d), dd = dateOf(d); cells.push(h('button.num', { class: [(dd.dow === 0 || (q.public || (q.fest && q.state))) && 'red', d === today && 'now', q.title && 'fest'].filter(Boolean).join(' '), 'aria-label': dd.en + ' ' + dd.d + (q.title ? ', ' + q.title : ''), 'aria-pressed': String(d === sel), onclick: () => { sel = d; draw(); const b = el.querySelector('[aria-pressed=true]'); b && b.focus({ preventScroll: true }); ctx.ui.sfx('tap', 0.6); } }, String(dd.d))); }
      const next = K.upcoming ? K.upcoming(Math.max(today, sel + 1), 4) : [];
      fill(el, h('div.cal-pad' + (red ? '.red' : ''), h('div.top', h('i'), h('i')), h('div.mid', h('div', h('small', { lang: 'bn' }, D.bn), h('b', { lang: 'bn' }, bnNum(D.d)), h('small', D.en)), h('div.r', h('span', { lang: 'bn' }, B.bn), h('span', B.en), h('strong', c.title || (sel === today ? 'Today' : '')), c.bn && h('em', { lang: 'bn' }, c.bn))), c.note && h('p', c.note), c.shut && c.shut.length ? h('p.shut', 'Shut: ' + c.shut.map((s) => ({ state_office: 'state offices', bank: 'banks', school: 'schools', private_office: 'most offices', liquor: 'liquor shops' })[s] || s).join(', ')) : null),
        h('div.cal-m', h('button', { 'aria-label': 'Month before', onclick: () => { sel = first - 1; draw(); } }, icon('back')), h('b', MONTHS[D.m] + ' ' + D.y), h('button', { 'aria-label': 'Next month', onclick: () => { sel = first + n; draw(); } }, icon('fwd'))), h('div.cal-g', ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => h('small', x)), cells),
        next.length ? [h('h3.sec', 'Coming'), next.map((q) => h('div.rowb.quietrow', h('span.cal-d.num', String(q.d), h('small', MONTHS[q.m - 1].slice(0, 3))), h('span.m', h('b', q.title, q.bn && h('span', { lang: 'bn' }, q.bn)), h('small', q.note || (K.inDays ? K.inDays(q.day - today) : '')))))] : null);
    }; draw();
  },
};

// Bengali and English names for the cues in notes/audio.md: his small collection
const SONGS = [['walk', 'One Bag', 'একটা ব্যাগ'], ['morning', 'Platform Nine', 'ন’নম্বর প্ল্যাটফর্ম'], ['tram', 'Dadra on Rails', 'ট্রামের দাদরা'], ['river', 'Ferry, Upper Deck', 'ফেরির ছাদে'], ['rain', 'Tin Roof', 'টিনের চাল'], ['evening', 'The Hour of Dust', 'গোধূলি'], ['night', 'Lane With One Lamp', 'একটা আলোর গলি'], ['home', 'The Fan at Two', 'দুটোর পাখা'], ['metro', 'Mind the Doors', 'দরজা থেকে সরে'], ['ma', 'Have You Eaten', 'খেয়েছিস?'], ['book', 'In the Margin', 'মার্জিনে'], ['title', 'Ten Thousand', 'দশ হাজার']];
export const music = {
  id: 'music', name: 'Music', bn: 'গান', icon: 'music', order: 11,
  mount(el, ctx) {
    const a = ctx.g.audio, st = ctx.ui.phone; const play = (k) => { st.song = k; try { a && a.music && a.music(k || 'auto', { fade: 1.6 }); } catch { /* silent */ } draw(); const b = el.querySelector('[aria-pressed=true]'); b && b.focus({ preventScroll: true }); };
    const draw = () => { const i = SONGS.findIndex((s) => s[0] === st.song), s = SONGS[i]; fill(el, h('div.mu-now' + (s ? '.on' : ''), h('div.mu-reel', h('i'), h('i')), h('b', s ? s[1] : 'The city chooses'), h('span', { lang: s ? 'bn' : 'en' }, s ? s[2] : 'Music comes and goes with the hour and the place'), h('div.mu-c', h('button', { 'aria-label': 'Previous', onclick: () => play(SONGS[(i < 0 ? 0 : i - 1 + SONGS.length) % SONGS.length][0]) }, icon('prev')), h('button.big', { 'aria-label': s ? 'Stop' : 'Play', onclick: () => play(s ? null : SONGS[0][0]) }, icon(s ? 'pause' : 'play')), h('button', { 'aria-label': 'Next', onclick: () => play(SONGS[(i + 1) % SONGS.length][0]) }, icon('next')))), h('div', SONGS.map((q, j) => h('button.rowb', { 'aria-pressed': String(j === i), onclick: () => play(j === i ? null : q[0]) }, h('span.mu-n.num', String(j + 1)), h('span.m', h('b', q[1]), h('small', { lang: 'bn' }, q[2])), j === i ? icon('vol') : null)))); }; draw();
  },
};

export const settings = {
  id: 'settings', name: 'Settings', bn: 'সেটিংস', icon: 'settings', order: 12,
  mount(el, ctx) {
    const ui = ctx.ui; const lives = async () => { const p = ctx.page({ title: 'Save', bn: 'রেখে দিন', body: h('p.mute', 'Looking…') }); const draw = async () => { const L = await ui.saves.list(); fill(p.body, h('div.slots', ['auto', 1, 2, 3].map((k) => { const s = L.find((x) => String(x.slot) === String(k)); return h('button.slot', { disabled: k === 'auto', onclick: async () => { const ok = await ui.saves.save(k); ui.sfx(ok === true ? 'save' : 'no'); ui.toast(ok === true ? 'Saved' : ok === 'visit' ? 'Saved, but only until you close this page' : 'It could not be saved', { icon: ok === true ? 'check' : 'info', kind: ok === true ? 'good' : 'bad' }); draw(); } }, h('b', k === 'auto' ? 'Last sleep' : 'Place ' + k), h('small', s ? saveLine(s) : 'Empty')); })), h('p.mute', { style: { marginTop: '1em' } }, 'Choose a place to keep this moment. The first one is kept by itself.')); }; draw(); };
    const go = (ic, t, s, f) => h('button.rowb', { onclick: f }, icon(ic), h('span.m', h('b', t), h('small', s)), icon('fwd'));
    fill(el, go('stamp', 'Save this life', 'Three places, and the last sleep', lives), go('gear', 'Reading, picture, sound, controls', 'How the game looks, sounds and answers', () => ctx.page({ title: 'Settings', bn: 'সেটিংস', body: settingsPanel(ui) })), go('help', 'Help', 'Keys, touch, gamepad, and a few good habits', () => ctx.page({ title: 'Help', bn: 'কী দিয়ে কী হয়', body: helpPanel(ui) })), go('info', 'About and credits', 'What is measured, what is imagined', () => ctx.page({ title: 'About', bn: 'এই খেলা', body: about() })));
  },
};
