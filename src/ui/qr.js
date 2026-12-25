// A square that looks like a QR code and says nothing: rounded dots, three eyes, a firefly in the middle. Same text, same picture.
import { rng, hash, node } from './dom.js';
export function qrLook(text = '', { size = 29, ink = '#1B2340', paper = '#FFFFFF', mark = true } = {}) {
  const r = rng(hash(text || 'jonaki')), N = size, eye = (x, y) => (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9), mid = (x, y) => mark && Math.hypot(x - (N - 1) / 2, y - (N - 1) / 2) < 3.9; let d = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (eye(x, y) || mid(x, y)) continue; const t = x === 6 || y === 6 ? (x + y) % 2 === 0 : r() < 0.485; if (t) { let w = 1; while (x + w < N && !eye(x + w, y) && !mid(x + w, y) && y !== 6 && r() < 0.42) w++; d += `<rect x="${x + 0.08}" y="${y + 0.08}" width="${w - 0.16}" height=".84" rx=".42"/>`; x += w - 1; } }
  const E = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="${ink}" stroke-width="1"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="1"/>`;
  const c = N / 2, F = mark ? `<g transform="translate(${c} ${c})"><circle r="3.1" fill="#F7B718"/><circle r="1.15" cy=".7" fill="#FFF7D1"/><path d="M0-1.9C-1.7-3-2.6-1.6-1.5-.4M0-1.9C1.7-3 2.6-1.6 1.5-.4" fill="none" stroke="${ink}" stroke-width=".5" stroke-linecap="round"/></g>` : '';
  return node(`<svg class="qr" viewBox="-2 -2 ${N + 4} ${N + 4}" role="img" aria-label="Code to scan"><rect x="-2" y="-2" width="${N + 4}" height="${N + 4}" rx="2" fill="${paper}"/><g fill="${ink}">${d}${E(0, 0)}${E(N - 7, 0)}${E(0, N - 7)}</g>${F}</svg>`);
}
