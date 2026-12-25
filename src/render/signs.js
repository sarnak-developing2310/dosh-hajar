// Far shop signs: forty of the same invented shops that src/street letters up close, in one 4 x 10 picture for the painted walls.
import { texture } from '../core/gl.js';
import { TRADES, TRADE_LIST, boardArt } from '../street/names.js';
export function signTexture() {
  const W = 512, H = 102, c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#555'; x.fillRect(0, 0, 2048, 1024); x.textBaseline = 'middle'; x.textAlign = 'center';
  for (let i = 0; i < 40; i++) {
    const t = TRADE_LIST[(i * 7) % TRADE_LIST.length], a = boardArt(`${t}|${i}|${TRADES[t].style || ['tin', 'flex', 'tin', 'fascia'][i % 4]}`), X = (i % 4) * W, Y = Math.floor(i / 4) * 102.4;
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); x.translate(X, Y); x.fillStyle = a.bg; x.fillRect(0, 0, W, H + 1); if (a.border) { x.strokeStyle = a.border; x.lineWidth = 3; x.strokeRect(5, 5, W - 10, H - 10); }
    for (const l of a.lines) { let s = l.s * H; do { x.font = `${l.w} ${s}px "Baloo Da 2","Hind Siliguri","Noto Sans Bengali","Bangla Sangam MN",sans-serif`; } while (x.measureText(l.t).width > l.max * W && (s *= 0.92) > 8); x.fillStyle = l.c; x.fillText(l.t, W / 2, l.y * H); }
    if (a.draw) a.draw(x, W, H); x.restore();
  }
  return texture({ w: 2048, h: 1024, fmt: 'srgb8', data: c, mips: true, aniso: 8 });
}
