// Prepares the packed game (dist/) for GitHub Pages: node tools/pages.mjs <target folder> [address of the page]
// Adds the preview card for shared links and the file that tells Pages to serve everything as it is.
import { cpSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2], url = (process.argv[3] || 'https://sarnak-developing2310.github.io/dosh-hajar/').replace(/\/?$/, '/'); if (!out) { console.error('Say where to: node tools/pages.mjs <folder>'); process.exit(1); }
mkdirSync(out, { recursive: true }); cpSync(root + 'dist', out, { recursive: true }); writeFileSync(out + '/.nojekyll', ''); if (existsSync(root + 'docs/stall.jpg')) copyFileSync(root + 'docs/stall.jpg', out + '/preview.jpg');
let s = readFileSync(out + '/index.html', 'utf8'); const about = 'A life in Kolkata, autumn 2026, in the real streets of the city. You arrive at Sealdah with one bag and ten thousand rupees.';
const card = [['og:type', 'website'], ['og:title', 'Dosh Hajar · দশ হাজার'], ['og:description', about], ['og:url', url], ['og:image', url + 'preview.jpg']].map(([k, v]) => `<meta property="${k}" content="${v}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n';
s = s.replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<\/title>\n?/, (m) => m.trimEnd() + '\n' + card); // The loader. One line to GitHub Pages is sometimes very slow, so a file that is late is also asked for at GitHub's second address,
// and the first complete copy is used. Game and map start together; the start picture shows how much has arrived.
const FAR = process.argv[4] || 'https://raw.githubusercontent.com/sarnak-developing2310/dosh-hajar/gh-pages/', size = { 'game.js': 0 }; const g = readFileSync(out + '/game.js', 'utf8'); if (g.split('import.meta.url').length !== 2) throw new Error('game.js: import.meta.url expected once'); writeFileSync(out + '/game.js', g.replace('import.meta.url', 'document.baseURI'));
for (const f of readdirSync(out + '/data').filter((q) => q.endsWith('.json') && q !== 'raw_transit.json')) size['data/' + f] = 0; for (const f in size) size[f] = statSync(out + '/' + f).size;
const loader = `<script type="module">
const FAR = ${JSON.stringify(FAR)}, SIZE = ${JSON.stringify(size)};
const line = document.querySelector('#wait p'), all = Object.values(SIZE).reduce((a, b) => a + b, 0), have = new Map(); let got = 0;
const show = () => { if (line && line.isConnected) line.textContent = 'Loading the city: ' + Math.min(99, Math.round((got / all) * 100)) + ' %'; };
async function pull(url, n, signal, see) { const r = await fetch(url, { signal }); if (!r.ok) throw new Error(url + ' ' + r.status); const rd = r.body.getReader(), L = []; let k = 0; for (;;) { const q = await rd.read(); if (q.done) break; L.push(q.value); k += q.value.length; see(k); } if (k !== n) throw new Error(url + ': ' + k + ' bytes, not ' + n); return new Blob(L); }
const bring = (path, late) => new Promise((ok, no) => {
  const n = SIZE[path], stop = [new AbortController(), new AbortController()]; let best = 0, bad = 0, asked = false, timer = 0; const see = (k) => { if (k > best) { got += k - best; best = k; show(); } };
  const good = (i, b) => { clearTimeout(timer); stop[1 - i].abort(); see(n); ok(b); }, fail = (e) => { if (++bad > 1) no(e); }, far = () => { if (asked) return; asked = true; pull(FAR + path, n, stop[1].signal, see).then((b) => good(1, b), fail); };
  pull(path, n, stop[0].signal, see).then((b) => good(0, b), (e) => { fail(e); clearTimeout(timer); far(); }); timer = setTimeout(far, late);
});
window.dhFetch = async (url) => { const p = have.get(url) || (SIZE[url] ? bring(url, 1500) : null); have.delete(url); return p ? new Response(await p) : fetch(url); };
const main = bring('game.js', 1200); let i = 0; for (const f in SIZE) if (f !== 'game.js') { const p = bring(f, 2200 + 40 * i++); p.catch(() => {}); have.set(f, p); }
try { await import(URL.createObjectURL(new Blob([await main], { type: 'text/javascript' }))); } catch (e) { console.error(e); if (line && line.isConnected) line.textContent = 'The game did not arrive completely. Please reload the page.'; }
</script>`;
const tag = /<script type="module" src="game\.js"[^>]*><\/script>/; if (!tag.test(s)) throw new Error('no game.js in index.html'); s = s.replace(tag, () => loader);
if (!s.includes('og:image')) throw new Error('no title in index.html'); writeFileSync(out + '/index.html', s); console.log('ready in', out);
