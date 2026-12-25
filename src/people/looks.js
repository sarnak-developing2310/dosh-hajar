// Who wears what. A look = recipe for the mesh (body, face, hair, wear) + colours + face style.
//   slots: a, b, c, d = the four cloths [colour, second colour, print, fold strength]; own = colour of small own things
import { PRINT } from './prints.js';
import { BODIES } from './rig.js';
import { rgb } from './faces.js';
import { LOOK_N } from './shade.js';
import { CAST } from './cast.js';

export const LOOKS = { ...CAST };
// Writes the look row of one person. faceRow: row in the face texture, or -1 for a plain far head
export function lookRow(L, out, at, face) {
  const k = at * LOOK_N * 4, put = (t, c, w = 0) => { const q = rgb(c); out[k + t * 4] = q[0]; out[k + t * 4 + 1] = q[1]; out[k + t * 4 + 2] = q[2]; out[k + t * 4 + 3] = w; }; const pr = (s) => (s && s[2] ? (typeof s[2] === 'number' ? s[2] : PRINT[s[2]] || 0) : 0);
  put(0, L.skin ?? 0xb98058, face); { const l = 0.3 * out[k] + 0.6 * out[k + 1] + 0.1 * out[k + 2]; for (let i = 0; i < 3; i++) out[k + i] = (l + (out[k + i] - l) * 0.8) * 1.06; } /* sunlight is warm enough already: calmer skin keeps faces from turning orange */ put(1, L.hairc ?? 0x2b2230, 0); for (const [i, s] of [[2, L.a], [4, L.b], [6, L.c]]) { put(i, (s && s[0]) ?? 0xdddddd, pr(s)); put(i + 1, (s && s[1]) ?? 0xffffff, (s && s[3]) ?? 1); } put(8, (L.d && L.d[0]) ?? L.own ?? 0x8a5a36, pr(L.d)); put(10, (L.d && L.d[1]) ?? 0xffffff, 1);
  { const h = L.held || [0x23262e]; put(11, h[0]); put(12, h[1] ?? h[0]); }
  const b = BODIES[L.body || 'man']; out[k + 36] = b.chin; out[k + 37] = b.headZ; out[k + 38] = b.hd; out[k + 39] = 0;
}
