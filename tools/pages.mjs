// Prepares the packed game (dist/) for GitHub Pages: node tools/pages.mjs <target folder> [address of the page]
// Adds the preview card for shared links and the file that tells Pages to serve everything as it is.
import { cpSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), out = process.argv[2], url = (process.argv[3] || 'https://sarnak-developing2310.github.io/dosh-hajar/').replace(/\/?$/, '/'); if (!out) { console.error('Say where to: node tools/pages.mjs <folder>'); process.exit(1); }
mkdirSync(out, { recursive: true }); cpSync(root + 'dist', out, { recursive: true }); writeFileSync(out + '/.nojekyll', ''); if (existsSync(root + 'docs/stall.jpg')) copyFileSync(root + 'docs/stall.jpg', out + '/preview.jpg');
let s = readFileSync(out + '/index.html', 'utf8'); const about = 'A life in Kolkata, autumn 2026, in the real streets of the city. You arrive at Sealdah with one bag and ten thousand rupees.';
const card = [['og:type', 'website'], ['og:title', 'Dosh Hajar · দশ হাজার'], ['og:description', about], ['og:url', url], ['og:image', url + 'preview.jpg']].map(([k, v]) => `<meta property="${k}" content="${v}">`).join('\n') + '\n<meta name="twitter:card" content="summary_large_image">\n';
s = s.replace(/<meta name="claude:search"[^>]*>\n?/, '').replace(/<\/title>\n?/, (m) => m.trimEnd() + '\n' + card); // the map starts to arrive together with the game, not after it
const data = readdirSync(out + '/data').filter((f) => f.endsWith('.json')).map((f) => `<link rel="preload" as="fetch" crossorigin href="data/${f}">`).join('\n'); s = s.replace('</head>', () => '<link rel="modulepreload" href="game.js">\n' + data + '\n</head>');
if (!s.includes('og:image')) throw new Error('no title in index.html'); writeFileSync(out + '/index.html', s); console.log('ready in', out);
