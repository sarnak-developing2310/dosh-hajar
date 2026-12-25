// Cues for the city by foot and by hour. Each function writes one performance ("take") of a cue; the seed chooses between equally good ways of playing it.
// mix: per channel { inst, lv: loudness it should have in LUFS (levels.js holds the gains that achieve it), pan, rev: hall send, ped: let notes ring to the next chord, rel: release seconds }.
// layers: which situation brings a layer in: on, move, run, still (see music.js).
import { Score } from './score.js'; import { ARKO, HARM, TITIR, WALK, MA } from './themes.js';

export function title(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.435, seed, breath: 0.07, phrase: 4, tail: 6, rest: 7, trim: 0, mix: { piano: { lv: -24.5, rev: 0.34, ped: 1, rel: 0.5 }, left: { inst: 'piano', lv: -30, rev: 0.30, ped: 1, rel: 0.5 }, strings: { lv: -27, rev: 0.42 }, pad: { lv: -33, rev: 0.30 }, flute: { lv: -27, pan: 0.22, rev: 0.55 }, esraj: { lv: -25.5, pan: -0.12, rev: 0.45 }, harp: { lv: -33, pan: -0.38, rev: 0.45, ped: 1 }, celesta: { lv: -32, pan: 0.35, rev: 0.6, ped: 1 } } });
  S.harm(0, 'Dadd9 | Gmaj7/D | Dadd9 | Gmaj7/D').harm(4, HARM.a).harm(8, HARM.b).harm(12, HARM.dusk).harm(16, HARM.c).harm(20, HARM.bridge).harm(28, HARM.a).harm(32, HARM.c).harm(36, 'Gmaj7/D | Dadd9 | Gmaj7/D | Dadd9');
  S.pads('pad', 0, 20, { v: 0.62, lo: 57, hi: 78, shimmer: 0.8, breath: 0.4 }).pads('pad', 20, 40, { v: 0.5, lo: 57, hi: 78, shimmer: 0.6 });
  S.comp('harp', 0, 4, '0 9 1 2 3 4 | 0 9 1 2 4 3', { v: 0.36, lo: 57, hi: 81, n: 4 });
  S.line('flute', 1, "_:3 5:1 6:1 1':1 | -:5 _:1 | _:3 1':1 2':1 3':1 | -:6", { v: 0.42, layer: 'lead' }); // her tune is already in the air
  S.line('piano', 4, ARKO.a, { v: 0.52 }).line('piano', 8, ARKO.b, { v: 0.58 });
  S.comp('left', 4, 12, '0 . 1 2 . 1 | 0 . 2 1 . 2', { v: 0.36, lo: 50, hi: 66, n: 3, blo: 38, bhi: 50 });
  S.line('piano', 12, ARKO.a, { v: 0.62, dbl: -12 }).sect('strings', 12, 20, { v: [[12, 0.30], [16, 0.55], [19, 0.42]], sord: 0.75, lo: 55, hi: 76 });
  S.line('piano', 16, ARKO.c, { v: 0.62, dbl: -12 }).comp('left', 12, 20, '0 9 1 2 1 9 | 0 9 2 1 2 9', { v: 0.40, lo: 50, hi: 64, n: 3, blo: 36, bhi: 48 });
  S.line('esraj', 20, ARKO.bridge.replace("1':3 7:2 6:1", "1':3 7:2~ 6:1").replace("6:2 7:1 1':3", "6:2 7:1~ 1':3~"), { v: 0.60, oct: -1 }).comp('left', 20, 28, '0 9 1 2 3 2 | 0 9 2 3 2 1', { v: 0.40, lo: 54, hi: 71, n: 3, blo: 36, bhi: 48 });
  S.sect('strings', 20, 28, { v: [[20, 0.38], [25, 0.62], [28, 0.72]], sord: 0.6, lo: 55, hi: 76 }).comp('harp', 24, 28, '0 1 2 3 4 3', { v: 0.36, lo: 57, hi: 81 });
  S.sect('strings', 28, 36, { v: [[28, 0.74], [32, 0.70], [35, 0.45]], sord: 0.35, top: ARKO.a + ' | ' + ARKO.c, topOct: 0, lo: 54, hi: 71, n: 2 }).line('piano', 28, ARKO.a, { v: 0.60, oct: 1, layer: 'glint' }).comp('left', 28, 36, '0 9 1 2 3 2', { v: 0.46, lo: 52, hi: 69, n: 3, blo: 36, bhi: 48 }).comp('harp', 28, 34, '0 9 1 2 3 4', { v: 0.42, lo: 57, hi: 81 });
  S.line('flute', 32, "_:3 6:1 5:1 3:1 | -:3 5:1 6:1 1':1 | -:3 2':1 1':1 6:1 | -:3 6:1 7:1 1':1", { v: 0.5 });
  S.line('piano', 36, "1':2 7:1 5:3 | _:6 | 1':2 7:1 5:3 | _:6", { v: 0.40 }).comp('left', 36, 40, '0 . 1 2 . .', { v: 0.32, lo: 50, hi: 64, n: 3 }).line('celesta', 37, "_:3 1:1 2:1 3:1 | _:6 | _:3 2:1 3:1 5:1", { v: 0.42, oct: 1 }).sect('strings', 36, 40, { v: [[36, 0.4], [40, 0.18]], sord: 0.85, lo: 55, hi: 76 });
  S.tempo(4, 1).tempo(11, 1.0).tempo(12, 0.96).tempo(20, 1.04).tempo(26, 1.05).tempo(27.8, 0.86).tempo(28.2, 1.0).tempo(34, 1.0).tempo(36, 0.86).tempo(40, 0.66); return S.out('title');
}

export function morning(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.283, seed, breath: 0.018, tail: 4, rest: 40, mix: { guitar: { lv: -28.5, pan: -0.3, rev: 0.16, ped: 1, rel: 0.12 }, steel: { lv: -34, pan: 0.34, rev: 0.18, ped: 1, rel: 0.12 }, piano: { lv: -28, rev: 0.22, ped: 1, rel: 0.25 }, flute: { lv: -24.5, pan: 0.12, rev: 0.34 }, strings: { lv: -29, rev: 0.34 }, bass: { lv: -29, rev: 0.06, rel: 0.08 }, tabla: { lv: -29, pan: 0.05, rev: 0.12 }, perc: { lv: -40, pan: 0.3, rev: 0.12 }, pizz: { lv: -33, pan: -0.1, rev: 0.28 }, celesta: { lv: -34, pan: 0.4, rev: 0.4 } }, layers: { beat: 'on', lead: 'on' } });
  const go = 'D | Dsus2 | G/D | A7sus4', a = 'D | Bm7 | Gmaj7 | A7sus4:4 A:4', b = 'D/F# | Gmaj7 | Em7:4 A7:4 | Dadd9', c = 'D/F# | Bm7 | Em7:4 A7:4 | D', br = 'Bm7 | F#m7 | Gmaj7 | A | Bm7 | D/F# | Gmaj7:4 Em7:4 | A7sus4:4 A7:4';
  S.harm(0, go).harm(4, a).harm(8, b).harm(12, go).harm(16, br).harm(24, a).harm(28, c).harm(32, go);
  S.comp('guitar', 0, 36, "0' 2 3 2 9 2 4 3 | 0' 3 2 4 9 3 2 3", { v: 0.50, lo: 55, hi: 74, n: 4, blo: 38, bhi: 50 }).comp('steel', 4, 12, '. . 23 . . 24 . 3', { v: 0.36, lo: 62, hi: 79 }).comp('steel', 24, 34, '. 1 23 . . 24 . 3', { v: 0.40, lo: 62, hi: 79 });
  S.line('piano', 0, "_:4 5:1 _:1 5:1 _:1 | _:2 6:1 _:1 5:2 _:2 | _:4 1':1 _:1 7:1 _:1 | _:2 5:1 _:3 5:1 7:1", { v: 0.46, len: 0.8 });
  S.line('flute', 4, ARKO.a4run, { v: 0.62 }).line('flute', 8, ARKO.b4.replace("5:8", "5:6 _:2"), { v: 0.68 }).line('piano', 12, "_:2 3':1 2':1 1':2 5:2 | 6:4 _:4 | _:2 3':1 2':1 1':2 7:2 | 5:4 _:4", { v: 0.52 });
  S.line('piano', 16, "3':3 2':1 2':2 1':2 | 2':4 7:4 | 1':3 7:1 7:2 6:2 | 7:2 5:2 2':4 | 6:2 7:2 1':4 | 2':2 3':2 5':4 | 4':3 3':1 2':2 1':2 | 2':4 7:4", { v: 0.60 });
  S.line('flute', 24, ARKO.a4run, { v: 0.70 }).line('flute', 28, ARKO.c4.replace('1:8', "1:4 5:1 6:1 1':2"), { v: 0.70 }).line('piano', 24, ARKO.a4, { v: 0.48, oct: 1, layer: 'glint' }).line('flute', 32, "2':8 | _:8", { v: 0.55 });
  S.comp('bass', 4, 32, "0 . . 0, . . 9 . | 0 . . 9 . . 0, .", { v: 0.60, len: 1.6, blo: 33, bhi: 45 });
  S.beat('tabla', 2, 4, '. . . . . . na:.6 na:.7 | dha ge:.6 na tin:.7 na:.7 ke:.6 dhin na', { v: 0.55 }).beat('tabla', 4, 32, "dha' ge:.55 na tin:.7 na:.75 ke:.6 dhin na:.8 | dha ge:.5 na:.8 tin:.7 na:.7 ke:.6 dhin' na:.6 | dha' ge:.55 na tin:.7 na:.75 ke:.6 dhin na:.8 | dha te:.6 ti:.5 na ge:.7 na:.8 dhin' na:.8", { v: 0.60 });
  S.beat('perc', 4, 32, 'shaker:.6 shaker2:.4 shaker:.8 shaker2:.4 shaker:.6 shaker2:.4 shaker:.8 shaker2:.5', { v: 0.55 }).beat('perc', 16, 17, 'manjira:.7 . . . . . . .').beat('perc', 24, 25, 'manjira:.8 . . . . . . .');
  S.sect('strings', 16, 24, { v: [[16, 0.35], [22, 0.62], [24, 0.70]], sord: 0.55, lo: 55, hi: 76 }).sect('strings', 24, 34, { v: [[24, 0.55], [31, 0.6], [34, 0.25]], sord: 0.5, lo: 55, hi: 78 }).comp('pizz', 8, 16, '0 . . 2 . . 3 .', { v: 0.5, lo: 57, hi: 72, len: 1 }).line('celesta', 32, "_:4 1:1 2:1 3:2 | _:8 | _:4 2:1 3:1 5:2", { v: 0.45, oct: 1 });
  S.tempo(0, 0.97).tempo(4, 1).tempo(31, 1).tempo(33, 0.96).tempo(36, 0.8); return S.out('morning');
}

export function walk(seed) {
  const S = new Score({ key: 67, bar: 8, u: 0.322, seed, breath: 0.022, tail: 5, rest: 50, mix: { guitar: { lv: -25, pan: -0.24, rev: 0.16, ped: 1, rel: 0.14 }, steel: { lv: -33, pan: 0.36, rev: 0.2, ped: 1 }, piano: { lv: -25, pan: 0.05, rev: 0.26, ped: 1, rel: 0.3 }, flute: { lv: -24.5, pan: 0.18, rev: 0.36 }, esraj: { lv: -25, pan: -0.05, rev: 0.36 }, strings: { lv: -30, rev: 0.36 }, pad: { lv: -36, rev: 0.3 }, bass: { lv: -28, rev: 0.05, rel: 0.1 }, brush: { lv: -36, pan: 0.08, rev: 0.14 }, tabla: { lv: -33, pan: -0.12, rev: 0.14 }, celesta: { lv: -34, pan: 0.42, rev: 0.42 } }, layers: { beat: 'move', run: 'run', lead: 'on', strings: 'on' } });
  const r = S.r, l1 = r() < 0.5 ? 'flute' : 'piano', l2 = l1 === 'flute' ? 'piano' : 'flute', ga = 'G | Em7 | Cmaj7 | D7sus4:4 D:4', gb = 'G/B | Cmaj7 | Am7:4 D7:4 | Gadd9', gd = 'Cmaj7 | Bm7 | Am7 | D9sus4', gc = 'G/B | Em7 | Am7:4 D7:4 | G';
  S.harm(0, 'G | Cmaj7/G | G | Cmaj7/G').harm(4, WALK.ha).harm(8, WALK.hb).harm(12, WALK.ha).harm(16, WALK.hb).harm(20, ga).harm(24, gb).harm(28, gd).harm(32, gc).harm(36, WALK.ha).harm(40, WALK.hb).harm(44, 'Cmaj7/G | G | Cmaj7/G | Gadd9');
  S.comp('guitar', 0, 48, "03' 2 9 4 0 3 92 4 | 0 3 92 4 0 2 9 3", { v: 0.54, lo: 55, hi: 74, n: 4, blo: 40, bhi: 52 }).comp('steel', 12, 44, '. 3 . 4 . 2 . 3 | . 4 . 3 . 3 . 2', { v: 0.34, lo: 64, hi: 81, layer: 'run' });
  const lead = (ch, bar, s, v) => S.line(ch, bar, s, { v, oct: ch === 'piano' ? 0 : 0 }); lead(l1, 4, WALK.a, 0.60); lead(l1, 8, WALK.b, 0.62); lead(l2, 12, WALK.a, 0.58); lead(l2, 16, WALK.b, 0.62);
  S.line('esraj', 20, ARKO.a4.replace("5:4 |", "5:4 |"), { v: 0.60, oct: -1 }).line('esraj', 24, ARKO.b4, { v: 0.64, oct: -1 }).line('piano', 28, ARKO.a4, { v: 0.56 }).line('flute', 32, ARKO.c4, { v: 0.60, oct: 0 }).line('celesta', 20, "_:6 1:1 2:1 | 3:4 _:2 2:1 3:1 | 5:4 _:4 | _:8", { v: 0.42, oct: 1 });
  lead(l1, 36, WALK.a, 0.62); lead(l1, 40, WALK.b, 0.62); S.line(l2, 40, "3:8 | 5:4 3:4 | 1:4 7,:4 | 3:8", { v: 0.44, oct: l2 === 'flute' ? 0 : 0 });
  S.comp('bass', 4, 47, "0 . . . 9 . 0, . | 0 . . 0, 9 . . .", { v: 0.60, len: 2, layer: 'beat', blo: 31, bhi: 43 }).sect('strings', 20, 36, { v: [[20, 0.34], [27, 0.52], [32, 0.58], [36, 0.36]], sord: 0.65, lo: 55, hi: 76 }).pads('pad', 0, 20, { v: 0.42, bass: 0 }).pads('pad', 36, 48, { v: 0.42, bass: 0 });
  S.beat('brush', 4, 46, "kick:.8 . brush:.7 . kick:.5 kick:.6 brush:.8 . | kick:.8 . brush:.7 . . kick:.6 brush:.8 brush:.3", { v: 0.60 }).beat('brush', 4, 46, 'swirl:.45 . . . swirl:.45 . . .', { v: 0.55 }).beat('tabla', 12, 44, "dha ge:.5 na:.8 tin:.6 na:.6 ke:.5 dhin na:.7 | dha te:.5 ti:.4 na:.8 ge:.6 na:.6 dhin na:.7", { v: 0.52, layer: 'run' });
  S.tempo(0, 0.96).tempo(4, 1).tempo(20, 1.01).tempo(44, 1).tempo(48, 0.8); return S.out('walk');
}

export function evening(seed) {
  // the raga of early evening has a raised fourth; the harmony leans on it like low sun on a wall
  const S = new Score({ key: 62, bar: 8, u: 0.435, seed, breath: 0.05, tail: 6, rest: 45, mix: { esraj: { lv: -24, pan: -0.06, rev: 0.42 }, flute: { lv: -26, pan: 0.24, rev: 0.5 }, strings: { lv: -26, rev: 0.4 }, pad: { lv: -33, rev: 0.3 }, harp: { lv: -30, pan: 0.3, rev: 0.4, ped: 1 }, piano: { lv: -28, rev: 0.34, ped: 1, rel: 0.5 }, bass: { lv: -30, rev: 0.08, rel: 0.2 }, tabla: { lv: -34, rev: 0.2 }, manj: { lv: -44, pan: 0.4, rev: 0.5 } }, layers: { beat: 'move' } });
  const h = 'Dmaj7 | E/D | F#m7 | E/G# | Bm9 | Dmaj7/A | A/C# | D69', g = 'Bm9 | A/C# | D69 | E/D | F#m7 | Bm7 | Dmaj7/A:4 E/G#:4 | Asus4';
  S.harm(0, 'D69 | E/D | D69 | E/D').harm(4, h).harm(12, g).harm(20, h).harm(28, 'E/D | D69 | E/D | D69');
  S.pads('pad', 0, 32, { v: 0.55, lo: 57, hi: 76, shimmer: 0.7 }).comp('harp', 0, 32, "0 9 1 2 3 4 3 2 | 0 9 1 3 2 4 3 1", { v: 0.38, lo: 57, hi: 78, n: 4 }).comp('bass', 4, 31, '0 . . . 9, . . . ', { v: 0.5, len: 3.6, blo: 33, bhi: 45 });
  S.line('esraj', 4, "7,:2 2:2~ 3:4 | #4:2 3:2~ 2:4 | 3:1 #4:1 6:2~ 5:4 | #4:2 3:1~ 2:1 3:4 | 7:2^ 1':2~ 7:2 6:2 | 5:2 #4:1~ 3:1 2:4 | 7,:2 2:2 3:2~ 2:2 | 1:6 _:2", { v: 0.60 });
  S.line('flute', 12, "_:2 3':1 2':1 1':2 7:2 | 7:2 6:2 5:4 | 6:2 5:1 #4:1 3:4 | #4:2 6:2 7:4 | 1':2~ 7:2 6:2 5:2 | 6:4~ 3:4 | #4:2 5:1 6:1 7:2 #4:2 | 2':4 1':4", { v: 0.56 });
  S.sect('strings', 12, 20, { v: [[12, 0.34], [18, 0.60], [20, 0.70]], sord: 0.55, lo: 54, hi: 74 }).sect('strings', 20, 28, { v: [[20, 0.72], [24, 0.70], [28, 0.42]], sord: 0.35, top: "7,:2 2:2 3:4 | #4:2 3:2 2:4 | 3:1 #4:1 6:2 5:4 | #4:2 3:1 2:1 3:4 | 7:2 1':2 7:2 6:2 | 5:2 #4:1 3:1 2:4 | 7,:2 2:2 3:2 2:2 | 1:8", topOct: 1, lo: 54, hi: 72, n: 2 }).line('esraj', 20, "7,:2 2:2~ 3:4 | #4:2 3:2~ 2:4 | 3:1 #4:1 6:2~ 5:4 | #4:2 3:1~ 2:1 3:4 | 7:2^ 1':2~ 7:2 6:2 | 5:2 #4:1~ 3:1 2:4 | 7,:2 2:2 3:2~ 2:2 | 1:8", { v: 0.66 });
  S.line('piano', 28, "_:4 1':3 7:1 | 5:8 | _:4 6:3 5:1 | 3:8", { v: 0.42 }).sect('strings', 28, 32, { v: [[28, 0.4], [32, 0.15]], sord: 0.8 }).beat('tabla', 12, 28, "dha . . te:.5 . . na:.7 . | dhin:.8 . . na:.6 . . ke:.5 .", { v: 0.46 }).beat('manj', 4, 28, 'manjira:.5 . . . . . . . | . . . . . . . .', { v: 0.4 });
  S.tempo(4, 0.98).tempo(12, 1.02).tempo(19, 1.03).tempo(20, 0.94).tempo(26, 0.98).tempo(32, 0.7); return S.out('evening');
}

export function work(seed) {
  const S = new Score({ key: 67, bar: 8, u: 0.256, seed, breath: 0.012, tail: 2, rest: 18, mix: { pizz: { lv: -29, pan: -0.15, rev: 0.22 }, low: { inst: 'pizz', lv: -26, pan: 0.1, rev: 0.18 }, marimba: { lv: -32, pan: 0.35, rev: 0.2 }, dotara: { lv: -24.5, pan: -0.05, rev: 0.18, rel: 0.1 }, kalimba: { lv: -25, pan: 0.2, rev: 0.26 }, flute: { lv: -26, pan: -0.25, rev: 0.3 }, perc: { lv: -39, pan: -0.3, rev: 0.12 }, brush: { lv: -37, rev: 0.1 }, strings: { lv: -32, rev: 0.3 } }, layers: { lead: 'on' } });
  const h1 = 'G | D7/F# | G/B | C6 | Am7 | G/B | D7 | G', h2 = 'C6 | G/B | Am7 | D7 | C6 | C#dim7 | G/D:4 E7:4 | Am7:4 D7:4';
  S.harm(0, 'G | D7/F# | G | D7').harm(4, h1).harm(12, h2).harm(20, h1).harm(28, h2).harm(36, h1);
  S.comp('low', 0, 44, '0 . . . 9 . . . | 0 . . 0, 9 . . 9,', { v: 0.62, len: 1, blo: 36, bhi: 48 }).comp('pizz', 0, 44, '. . 12 . . . 13 . | . . 12 . . 2 13 .', { v: 0.44, lo: 55, hi: 70, n: 3, len: 1 }).comp('marimba', 4, 44, ". 1 . 3 . 2 . 3 | . 2 . 3 . 1 . 2", { v: 0.34, lo: 62, hi: 77, n: 3, len: 1, layer: 'glint' });
  const K = "5:1 3:1 5:1 6:1 5:2 3:1 1:1 | 2:1 1:1 2:1 3:1 5,:4 | 5:1 3:1 5:1 6:1 1':2 6:1 5:1 | 3:1 5:1 2:4 _:2 | 4:1 2:1 4:1 5:1 6:2 5:1 4:1 | 3:1 1:1 3:1 5:1 6:2 5:2 | 4:1 3:1 2:1 1:1 7,:1 2:1 5,:2 | 1:4 _:4", M = "_:2 1':1 6:1 5:2 3:2 | 5:3 3:1 1:4 | _:2 6:1 5:1 4:2 2:2 | 4:3 2:1 7,:4 | _:2 1':1 6:1 5:2 3:2 | 5:2 #4:1 5:1 b7:4 | 5:1 3:1 1:1 5:1 7:2 5:2 | 6:1 4:1 2:1 6:1 5:2 2:2";
  const one = S.r() < 0.5 ? 'dotara' : 'kalimba', two = one === 'dotara' ? 'kalimba' : 'dotara'; S.line(one, 4, K, { v: 0.62, oct: one === 'dotara' ? 0 : 0 }).line(two, 12, M, { v: 0.60 }).line(one, 20, K, { v: 0.62 }).line('flute', 28, M, { v: 0.52 }).line('dotara', 36, K, { v: 0.62 }).line('kalimba', 36, K, { v: 0.45, oct: 1, layer: 'glint' });
  S.beat('perc', 0, 44, 'block:.7 . . block:.4 . . block:.6 . | block:.7 . . block:.4 . stick:.5 . .', { v: 0.5 }).beat('brush', 4, 44, "kick:.7 . brush:.6 . kick:.5 . brush:.7 . | kick:.7 . brush:.6 . kick:.5 kick:.4 brush:.7 brush:.3", { v: 0.5 }).sect('strings', 28, 36, { v: 0.4, sord: 0.7 }); S.tempo(0, 1).tempo(43, 1).tempo(44, 0.86); return S.out('work');
}

export function night(seed) {
  const S = new Score({ key: 62, bar: 8, u: 0.40, seed, breath: 0.035, swing: 0.16, tail: 5, rest: 60, mix: { rhodes: { lv: -26, pan: 0, rev: 0.26, ped: 1, rel: 0.35 }, vibes: { lv: -27, pan: 0.32, rev: 0.4, ped: 1 }, flute: { lv: -26.5, pan: -0.28, rev: 0.6 }, guitar: { lv: -32, pan: -0.34, rev: 0.24, ped: 1 }, bass: { lv: -27, rev: 0.06, rel: 0.12 }, brush: { lv: -38, pan: 0.1, rev: 0.16 }, pad: { lv: -35, rev: 0.3 } }, layers: { beat: 'on' } });
  const a = 'Em9 | A13 | Dmaj9 | Bm11 | Gmaj9 | F#m7 | Em9:4 A7:4 | Dmaj9', b = 'Gmaj9 | Gm6 | F#m7 | B7 | Em9 | A9sus4:4 A7:4 | Dmaj9 | Dmaj9:4 F#m7:4';
  S.harm(0, 'Dmaj9 | Gmaj9/D | Dmaj9 | Gmaj9/D').harm(4, a).harm(12, b).harm(20, a).harm(28, 'Gmaj9/D | Dmaj9 | Gmaj9/D | Dmaj9');
  S.comp('rhodes', 0, 32, '0123 . . . . 24 . 3 | 0123 . . 3 . . 2 .', { v: 0.44, lo: 54, hi: 71, n: 4, blo: 38, bhi: 50, sw: 0 }).comp('guitar', 12, 20, '. . 3 2 1 . 2 3', { v: 0.36, lo: 59, hi: 76 }).pads('pad', 0, 32, { v: 0.4, bass: 0, shimmer: 0.9 });
  const N = "_:2 6:1 7:1 2':3 7:1 | 6:4 _:2 4:1 5:1 | 6:3 5:1 3:2 2:2 | 3:6 _:2 | _:2 2:1 3:1 5:3 6:1 | 7:3 6:1 5:4 | 4:2 3:1 2:1 3:2 7,:2 | 2:6 _:2"; S.line('vibes', 4, N, { v: 0.50 }).line('flute', 20, N, { v: 0.52 });
  S.line('flute', 12, "_:4 2':2 1':2 | 7:3 b7:1 b6:4 | 5:4 3:4 | #2:4~ 7,:2 2:2 | 5:2 4:1 3:1 2:4 | _:2 2:1 4:1 6:2~ 7:2 | 6:6 _:2 | _:8", { v: 0.50 }); S.line('rhodes', 28, "_:4 1':3 7:1 | 5:8 | _:4 6:3 5:1 | 3:8", { v: 0.42 });
  S.comp('bass', 4, 31, '0 . . . . . 9, . | 0 . . . 9 . . 0,', { v: 0.58, len: 3, blo: 31, bhi: 43 }).beat('brush', 4, 30, "swirl:.7 . . . swirl:.6 . . . ", { v: 0.6 }).beat('brush', 4, 30, "kick:.6 . . . brush:.6 . . brush:.3 | kick:.6 . . kick:.4 brush:.6 . . .", { v: 0.46 }); S.tempo(0, 0.96).tempo(4, 1).tempo(28, 0.98).tempo(32, 0.74); return S.out('night');
}

export function home(seed) {
  const S = new Score({ key: 67, bar: 6, u: 0.372, seed, breath: 0.05, tail: 5, rest: 50, mix: { guitar: { lv: -25, pan: -0.15, rev: 0.12, ped: 1, rel: 0.2 }, celesta: { lv: -27, pan: 0.3, rev: 0.3, ped: 1 }, kalimba: { lv: -28, pan: 0.25, rev: 0.24 }, pad: { lv: -36, rev: 0.25 }, hum: { lv: -29, pan: -0.05, rev: 0.3 }, bass: { lv: -31, rev: 0.05 } } });
  const h = 'G | Em7 | Cmaj7 | D7sus4:3 D:3', hc = 'G/B | Em7 | Am7:3 D7:3 | Gadd9'; S.harm(0, 'Gadd9 | Cmaj7/G').harm(2, h).harm(6, hc).harm(10, MA.hb).harm(18, 'Cmaj7 | Bm7 | Am7 | D9sus4').harm(22, hc).harm(26, 'Cmaj7/G | Gadd9');
  S.comp('guitar', 0, 28, "0' 2 3 4 3 2 | 0 2 4 3 2 3", { v: 0.52, lo: 55, hi: 72, n: 4, blo: 40, bhi: 52 }).pads('pad', 2, 28, { v: 0.4, bass: 0 }).line('celesta', 2, ARKO.a, { v: 0.50 }).line('celesta', 6, ARKO.c, { v: 0.50 }).line('hum', 10, MA.b, { v: 0.5, oct: -1 }).line('kalimba', 18, ARKO.a, { v: 0.52 }).line('celesta', 22, ARKO.c, { v: 0.48 }).line('kalimba', 22, "_:3 6,:1 5,:1 3,:1 | -:3 5,:1 6,:1 1:1 | -:3 2:1 1:1 6,:1 | -:3 6,:1 7,:1 1:1", { v: 0.36, oct: 1 }).comp('bass', 10, 18, '0 . . . . .', { v: 0.5, len: 5 });
  S.tempo(0, 0.94).tempo(2, 1).tempo(24, 0.98).tempo(28, 0.7); return S.out('home');
}

export function low(seed) {
  const S = new Score({ key: 62, bar: 6, u: 0.47, seed, breath: 0.10, tail: 6, rest: 70, mix: { piano: { lv: -24, rev: 0.36, ped: 1, rel: 0.6 }, left: { inst: 'piano', lv: -29, rev: 0.32, ped: 1, rel: 0.6 }, esraj: { lv: -33, rev: 0.6, pan: 0.2 } } });
  S.harm(0, 'Bm | Bm/A | Gmaj7 | F#m7').harm(4, 'Em7 | Bm/D | C#m7b5 | F#7sus4:3 F#7:3').harm(8, 'Bm | Bm/A | Gmaj7 | D/F#').harm(12, 'Em7 | A7sus4 | Dadd9 | Dadd9');
  S.line('piano', 0, "6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 1:1 6,:3 | 1:6 | 2:2 1:1 7,:3 | 1:2 7,:1 6,:3 | 7,:2 2:1 5:3 | 7,:3 #6,:3", { v: 0.48 }).line('piano', 8, "6:2 5:1 3:3 | 4:2 3:1 1:3 | 2:2 1:1 6,:3 | 2:3 3:3 | 5:2 4:1 2:3 | 2:3 1:2 2:1 | 3:6 | _:6", { v: 0.44 }).comp('left', 0, 15, '0 . . 1 . . | 0 . 2 . . .', { v: 0.32, lo: 47, hi: 61, n: 2, blo: 35, bhi: 47 }).line('esraj', 12, "7:6 | 6:3 5:3 | 3:6 | -:6", { v: 0.4, oct: -1 });
  S.tempo(7, 0.92).tempo(8, 1).tempo(14, 0.9).tempo(16, 0.7); return S.out('low');
}
