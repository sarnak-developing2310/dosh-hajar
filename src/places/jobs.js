// Runs inside the city worker. Building there keeps the picture smooth.
import { buildSealdah, buildPlatforms } from './sealdah.js';
import { buildTrain } from './train.js';
import { buildMess } from './mess.js';
import { buildBablu, buildFarhad } from './stalls.js';
import { buildHostel } from './hostel.js';
export const build = (C, { k, o }) => ({ sealdah: buildSealdah, sealdah_platforms: buildPlatforms, mess_amherst: buildMess, bablu: buildBablu, farhad: buildFarhad, youth_moulali: buildHostel }[k] || (() => buildTrain(o).data()))();

// The map holds Sealdah's roofs as solid blocks (station, sheds, two forecourt canopies). We shrink those four footprints
// to a brick inside our own end wall, in every worker, before the first street tile is built.
const GONE = [[760, -517.8], [751.4, -534.3], [651.1, -587.5], [642.6, -580.9]], INTO = [655.8, -659.4];
export function clear(C) {
  let n = 0; for (let t = 0; t < C.bStart.length - 1; t++) { const ox = (t % 64) * 512 - 16384, oz = Math.floor(t / 64) * 512 - 16384; if (Math.abs(ox + 256 - 700) > 700 || Math.abs(oz + 256 + 560) > 700) continue;
    for (let b = C.bStart[t]; b < C.bStart[t + 1]; b++) { const s = C.vs[b], x = ox + C.vx[s], z = oz + C.vz[s]; if (!GONE.some((g) => Math.hypot(g[0] - x, g[1] - z) < 0.6)) continue; n++; for (let k = s, e = s + C.nv[b], i = 0; k < e; k++, i++) { C.vx[k] = INTO[0] - ox + [0, 0.4, 0.4, 0][i & 3]; C.vz[k] = INTO[1] - oz + [0, 0, 0.4, 0.4][i & 3]; } C.nv[b] = 4; C.hq[b] = 2; } }
  // and keep trees out of the station, its forecourt and the pavement in front of the stalls
  if (!C.clear.some((q) => q[3] === 'places')) for (const [x, z] of [[8, -24], [45, -24], [-32, -24], [80, -24], [-14, 18], [14, 18], [44, 18], [66, 22], [2, 44], [28, 46], [54, 46]]) { const a = -1.1756, s = Math.sin(a), c = Math.cos(a); C.clear.push([673.9 + x * c + z * s, -616.3 - x * s + z * c, 27, 'places']); C.clear.push([357, -1313, 13, 'places'], [-1367, -1046, 5, 'places'], [630, 178, 8, 'places']); }
  return { n };
}
