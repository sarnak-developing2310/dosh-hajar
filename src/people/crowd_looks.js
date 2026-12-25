// The people of the street: recipes that share meshes, and the colours that make each person different.
//   dress(look, r) -> a full look with colours drawn from r()       looksFor(type, r) -> name of a recipe for a kind from sim/street_types.js
import { CAST, SKINS as S } from './cast.js';
const chappal = ['feet', { kind: 'chappal', col: 'brown', strap: 'brown' }], shoe = ['feet', { kind: 'shoe', col: 'black' }], sneak = ['feet', { kind: 'sneaker' }], half = ['arms', { from: 0.12 }], full = ['arms', { from: 0.42 }], shin = ['legs', { from: 0.09, to: 0.6 }], calf = ['legs', { from: 0.09, to: 0.4 }], tash = ['moustache', { w: 0.09, h: 0.04 }];
const sari = (o, x = []) => [['skin'], ['blouse'], ['sari', o], ...x, ['feet', { kind: 'chappal', col: 'brown', strap: 'tan' }]];
const M = (o) => ({ body: 'man', face: 'man', hair: 'neat', style: 'man', gait: 'man', ...o }), F = (o) => ({ body: 'woman', face: 'woman', hair: 'bun', style: 'woman', gait: 'sari', ...o });
// ---- cloth colours seen in the streets: [colour, second colour, print]
const q = (...a) => a;
const SHIRT = [q(0xf3f1ea), q(0xcfe0ee), q(0xf3f1ea, 0x6f8fb8, 'stripe'), q(0xe9d8b8), q(0xb8d4c0), q(0xd9c4dc), q(0x9fc0dc, 0xffffff, 'check'), q(0xf0d9c8, 0xb0584a, 'check'), q(0x8fa8c8), q(0xe4e0cc, 0x7a8a5a, 'check'), q(0xf2c9b0), q(0xc9b48a, 0x7a5a3a, 'pin')];
const TROU = [q(0x3a3f50), q(0x5a5248), q(0x2f3a52), q(0x6b6558), q(0x4a3f3a), q(0x7a6a50)], JEAN = [q(0x3a5078), q(0x2c3a58), q(0x54709a), q(0x35353f)];
const TEE = [q(0xd9483b), q(0xf2b632), q(0x2f7f7a), q(0x3b5ea8), q(0xf3f1ea), q(0x6c3a6e), q(0x6c7a3a), q(0xe58a3c), q(0x2b3040), q(0x8cc3d8), q(0xf3f1ea, 0xc8443c, 'hoop'), q(0x2f6b4f)];
const LUNGI = [q(0x3f6fa0, 0xe8ecf0, 'lungi'), q(0x4f7a5a, 0x2f4a38, 'check'), q(0x8a4a5a, 0xf0dcc0, 'lungi'), q(0x5a6b9a, 0x2f3a62, 'check'), q(0xb87a3a, 0x5a3a2a, 'lungi')], GAM = [q(0xc9302c, 0xf2e6c9, 'gamchha'), q(0xf2e6c9, 0xc9302c, 'gamchha'), q(0x2f7a5a, 0xf2e6c9, 'gamchha'), q(0xe58a2c, 0xf2e6c9, 'gamchha')];
const VEST = [q(0xf3efe6), q(0xe6dfcf), q(0xd9d2c2)], KURTA = [q(0xf6f1e4), q(0xefd9a8), q(0xc8dcec), q(0xe8b48c, 0x9c4a2e, 'pin'), q(0xa8c4a0), q(0xb84a3a), q(0xf0e6d0, 0x9c6a3a, 'khadi')], WHITE = [q(0xf6f2e8), q(0xefe8d8)];
const KURTI = [q(0xe0507a, 0xffe0e8, 'floral'), q(0xf0a62c, 0xc9402c, 'block'), q(0x2f8f8a, 0xf2e2b8, 'buti'), q(0xb8325a, 0xf0c050, 'bandhani'), q(0x5a72b8, 0xe8ecf8, 'block'), q(0x8a4a9a, 0xf0d0e8, 'floral'), q(0x4f9a5a, 0xf6eebc, 'ikat'), q(0xf2d25a, 0x3a7a5a, 'kolka'), q(0xf0e6d8, 0xc84a3a, 'block'), q(0x2f3a6e, 0xf0a62c, 'ikat')];
const PLAIN = [q(0xf3ead8), q(0x3a3f58), q(0xc9402c), q(0xf0b63c), q(0x2f6b5a), q(0x8a3a5a), q(0xe8d8e0)];
// sari: field, border and end, blouse
const SARI = [
  [q(0xc2185b, 0xf6c9d8, 'buti'), q(0x2f6b4f, 0xe8b923, 'temple'), 0x2f6b4f], [q(0xf2a93b, 0xfbe3b0, 'buti'), q(0xb0282e, 0xf2c94c, 'temple'), 0xb0282e], [q(0x2a8a86, 0xc8ece0, 'tangail'), q(0xe0a030, 0x7a2a3a, 'border'), 0x7a2a3a], [q(0xf4efe2, 0xd8c8a8, 'jamdani'), q(0xc9302c, 0xf6efe0, 'border'), 0xc9302c],
  [q(0x3a62b0, 0xcfe0ff, 'jamdani'), q(0xe8c060, 0x7a3a2a, 'temple'), 0xe8c060], [q(0x7e3f8e, 0xf0d0f0, 'bandhani'), q(0xe88a3a, 0x5a2a4a, 'border'), 0x5a2a4a], [q(0x5f9e4a, 0xeaf4c0, 'buti'), q(0xc2305a, 0xf2d060, 'temple'), 0xc2305a], [q(0xe87f98, 0xfff0f0, 'floral'), q(0x8a3a6a, 0xf6d8e0, 'border'), 0x8a3a6a],
  [q(0x9cc9dd, 0xf4fafc, 'stripe'), q(0x2f5a9a, 0xf0f4fa, 'temple'), 0x2f5a9a], [q(0xb5432e, 0xf0c08a, 'ikat'), q(0x2b3a5a, 0xe8b45a, 'border'), 0x2b3a5a], [q(0xe8c8a0, 0xa85a3a, 'batik'), q(0x7a3a2a, 0xe8c070, 'temple'), 0x7a3a2a], [q(0x2f6b4f, 0xd8e8b0, 'tangail'), q(0xe0b030, 0x9a2a2a, 'temple'), 0x9a2a2a], [q(0xd9d0e8, 0x8a70b0, 'floral'), q(0x5a4a9a, 0xe8e0f8, 'border'), 0x5a4a9a],
];
const SKINM = [S.wheat, S.mid, S.mid, S.brown, S.brown, S.dark, S.dark, 0x9a6440], SKINF = [S.fair, S.wheat, S.wheat, S.mid, S.mid, S.brown, 0xb87a50], HAIR = [0x2b2228, 0x33282e, 0x2c2428, 0x3a2e30], GREY = [0xd9d3cf, 0xb0a8a6, 0x8f8886, 0xe6e0da], SALT = [0x5a5254, 0x4a4246, 0x3a3236];
const SCH = [[q(0xf6f4ec), q(0x1f3a6e)], [q(0xf6f4ec), q(0x7a1f2b)], [q(0xcfe0f2), q(0x2f3a52)], [q(0xf6f4ec), q(0x2f6b4f)]];
// ---- recipes. pal: which colour list feeds which cloth
export const CROWD = {
  office1: M({ wear: [['trousers'], ['shirt', { len: 'full', tuck: 1, pen: 1 }], ['belt', { col: 'black' }], full, shoe, ['satchel', { col: 'black' }]], pal: { a: SHIRT, b: TROU } }),
  office2: M({ body: 'stout', face: 'stout', style: 'man2', gait: 'heavy', hair: 'receding', wear: [['trousers'], ['shirt', { len: 'half', tuck: 1, pen: 1 }], ['belt', { col: 'brown' }], half, shoe, ['glasses', { shape: 'square', col: 'dark' }], tash], pal: { a: SHIRT, b: TROU, h: SALT } }),
  office3: M({ body: 'thin', style: 'man2', gait: 'brisk', wear: [['trousers'], ['shirt', { len: 'half' }], half, chappal, tash], pal: { a: SHIRT, b: TROU } }),
  office4: M({ face: 'oldman', style: 'elder', hair: 'receding', wear: [['trousers'], ['shirt', { len: 'full', tuck: 1 }], ['belt', { col: 'black' }], full, shoe, ['glasses', { shape: 'big' }]], pal: { a: SHIRT, b: TROU, h: GREY } }),
  it: M({ face: 'lad', style: 'lad', hair: 'neat', gait: 'brisk', wear: [['jeans', { slot: 'c' }], ['shirt', { len: 'half' }], half, sneak, ['cord', { col: 'blue', end: 'card', len: 0.27 }], ['backpack', { col: 'dark' }]], pal: { a: SHIRT, c: JEAN } }),
  lad1: M({ face: 'lad', style: 'lad', hair: 'wiry', gait: 'brisk', wear: [['tee', { slot: 'a' }], ['jeans', { slot: 'c' }], ['arms', { from: 0.1 }], sneak, ['backpack', { col: 'dark' }]], pal: { a: TEE, c: JEAN } }),
  lad2: M({ face: 'youth', style: 'lad2', hair: 'neat', wear: [['tee', { slot: 'a' }], ['jeans', { slot: 'c' }], ['arms', { from: 0.1 }], chappal, ['jhola', {}]], pal: { a: TEE, c: JEAN, d: GAM } }),
  lad3: M({ body: 'thin', face: 'lad', style: 'lad2', hair: 'arko', gait: 'lazy', wear: [['openShirt'], ['tee', { slot: 'b', under: 1 }], ['jeans', { slot: 'c' }], half, sneak], pal: { a: SHIRT, b: TEE, c: JEAN } }),
  lungi1: M({ face: 'man', style: 'man2', hair: 'crop', gait: 'man', wear: [['lungi', { hem: 0.2 }], ['shirt', { len: 'half' }], half, calf, ['feet', { kind: 'chappal' }], tash, ['scarf', { mode: 'one', side: 1, slot: 'd' }]], pal: { a: SHIRT, c: LUNGI, d: GAM } }),
  labour: M({ body: 'strong', style: 'man2', hair: 'crop', gait: 'brisk', skins: [S.dark, S.brown, S.deep], wear: [['skin'], ['vest'], ['lungi', { hem: 0.42 }], shin, ['feet', { kind: 'chappal' }], tash, ['turban', { mat: [12, 0] }]], pal: { a: VEST, c: LUNGI, d: GAM } }),
  porter: M({ body: 'strong', style: 'man2', hair: 'crop', gait: 'load', skins: [S.dark, S.brown, S.deep], wear: [['skin'], ['vest'], ['lungi', { hem: 0.46 }], shin, ['feet', { kind: 'chappal' }], tash, ['headpad']], pal: { a: VEST, c: LUNGI, d: GAM } }),
  redporter: M({ body: 'strong', style: 'man2', hair: 'crop', gait: 'load', skins: [S.dark, S.brown], wear: CAST.ramdin.wear.filter((w) => w[0] !== 'badge'), pal: { a: [q(0xc0282a), q(0xb0302a)], c: WHITE, d: GAM } }),
  kurta1: M({ style: 'man', gait: 'lazy', wear: [['trousers'], ['kurta'], full, chappal], pal: { a: KURTA, b: WHITE } }),
  kurta2: M({ body: 'thin', face: 'oldman', style: 'elder', hair: 'crop', gait: 'old', wear: [['lungi', { hem: 0.12 }], ['kurta'], full, ['feet', { kind: 'chappal' }], ['beard', {}]], pal: { a: KURTA, c: LUNGI, h: GREY } }),
  old1: M({ body: 'thin', face: 'oldman', style: 'elder', hair: 'bald', gait: 'old', wear: [['dhuti'], ['kurta'], full, calf, chappal, ['glasses', { shape: 'big' }]], pal: { a: WHITE, c: WHITE, h: GREY } }),
  old2: M({ face: 'oldman', style: 'elder', hair: 'receding', gait: 'old', wear: [['trousers'], ['shirt', { len: 'half' }], half, chappal, ['glasses', { shape: 'square', col: 'dark' }]], pal: { a: SHIRT, b: TROU, h: GREY } }),
  house1: M({ body: 'stout', face: 'stout', style: 'man2', hair: 'bald', gait: 'lazy', wear: [['lungi', { hem: 0.12 }], ['shirt', { len: 'half' }], half, ['feet', { kind: 'chappal' }], tash], pal: { a: SHIRT, c: LUNGI, h: SALT } }),
  sari1: F({ wear: sari({ drape: 'nivi' }, [['bangles'], ['handbag', { side: -1, col: 'brown' }]]), sari: 1 }),
  sari2: F({ body: 'slim', hair: 'plait', style: 'girl2', wear: sari({ drape: 'pinned' }, [['handbag', { side: -1, col: 'black' }], ['bangles', { list: ['gold'] }]]), sari: 1 }),
  sari3: F({ body: 'matron', face: 'matron', style: 'matron', wear: sari({ drape: 'nivi' }, [['sindoor'], ['bangles']]), sari: 1, pal: { h: SALT } }),
  sari4: F({ body: 'slim', style: 'woman', skins: [S.brown, S.dark, S.mid], wear: sari({ drape: 'work' }, [['bangles']]), sari: 1 }),
  sari5: F({ body: 'matron', face: 'matron', style: 'matron', wear: sari({ drape: 'bengali' }, [['sindoor'], ['bangles', { list: ['shell', 'crimson', 'gold'] }]]), sari: 1, pal: { h: SALT } }),
  granny: F({ body: 'matron', face: 'oldwoman', style: 'granny', gait: 'old', wear: sari({ drape: 'bengali' }, [['glasses', { shape: 'big', col: 'brown' }]]), pal: { a: WHITE, b: [q(0x3c5fa8, 0xf7f5ee), q(0x2f6b4f, 0xf7f5ee), q(0x5a4a3a, 0xf7f5ee)], c: WHITE, h: GREY } }),
  kurti1: F({ body: 'slim', face: 'girl', hair: 'long', style: 'girl', gait: 'woman', wear: [['leggings', { slot: 'b' }], ['kurta', { slot: 'a' }], full, chappal, ['handbag', { side: -1, col: 'tan' }]], pal: { a: KURTI, b: PLAIN } }),
  kurti2: F({ body: 'slim', face: 'girl', hair: 'pony', style: 'girl2', gait: 'woman', wear: [['jeans', { slot: 'c' }], ['kurta', { slot: 'a', len: 'half', hem: 0.62 }], half, sneak, ['backpack', { col: 'dark' }]], pal: { a: KURTI, c: JEAN } }),
  salwar: F({ face: 'girl', hair: 'plait', style: 'girl', gait: 'woman', wear: [['salwar', { slot: 'b' }], ['kurta', { len: 'half', hem: 0.5 }], half, chappal, ['scarf', { mode: 'both', slot: 'c' }]], pal: { a: KURTI, b: PLAIN, c: PLAIN } }),
  hijab: F({ face: 'girl', hair: 'bun', style: 'girl2', gait: 'woman', wear: [['salwar', { slot: 'b' }], ['kurta', { slot: 'a', len: 'full' }], full, chappal, ['hijab', { slot: 'c' }], ['handbag', { side: -1, col: 'brown' }]], pal: { a: KURTI, b: PLAIN, c: PLAIN } }),
  girl3: F({ body: 'slim', face: 'girl', hair: 'bob', style: 'girl', gait: 'woman', wear: [['tee', { slot: 'a' }], ['jeans', { slot: 'c' }], ['arms', { from: 0.1 }], sneak, ['jhola', {}]], pal: { a: TEE, c: JEAN, d: KURTI } }),
  boy: M({ body: 'child', face: 'child', hair: 'boy', style: 'kid', gait: 'child', school: 1, wear: [['shorts', { slot: 'b' }], ['shirt', { len: 'half', tuck: 1 }], half, ['legs', { from: 0.12, to: 0.6 }], ['feet', { kind: 'shoe', col: 'black', socks: 1 }], ['backpack', { col: 'blue' }]] }),
  girl: M({ body: 'child', face: 'child', hair: 'plaits', style: 'kidf', gait: 'child', school: 1, wear: [['frock', { slot: 'b' }], half, ['legs', { from: 0.12, to: 0.6 }], ['feet', { kind: 'shoe', col: 'black', socks: 1 }], ['backpack', { col: 'red' }]] }),
  kid: M({ body: 'child', face: 'child', hair: 'boy', style: 'kid', gait: 'child', wear: [['shorts', { slot: 'b' }], ['tee', { slot: 'a' }], ['arms', { from: 0.1 }], ['legs', { from: 0.12, to: 0.6 }], ['feet', { kind: 'chappal' }]], pal: { a: TEE, b: TROU } }),
  police: { ...CAST.guard, a: q(0xf4f4f0), b: q(0xf0efe8) },
};
// kinds from sim/street_types.js -> recipes, and what may be in their hands: [prop, share]
const T = (looks, hold = []) => ({ looks, hold }), PH = ['phone', 0.16];
export const KIND = {
  office_man: T(['office1', 'office2', 'office3', 'office1', 'office4'], [['tiffin', 0.12], ['briefcase', 0.12], PH]), office_woman: T(['sari2', 'sari1', 'salwar', 'kurti1'], [['tiffin', 0.08], PH]), it_staff: T(['it', 'lad1'], [PH]), it_staff_f: T(['kurti2', 'kurti1', 'girl3'], [PH]), student: T(['lad1', 'lad2', 'lad3', 'lad1'], [['book', 0.1], PH]), student_f: T(['kurti2', 'kurti1', 'salwar', 'girl3', 'hijab'], [['book', 0.12], PH]),
  school_boy: T(['boy']), school_girl: T(['girl']), parent: T(['sari1', 'salwar', 'office3']), householder: T(['house1', 'lungi1', 'kurta1', 'old2'], [['jute_bag', 0.4], ['fish', 0.06], ['newspaper', 0.05]]), housewife: T(['sari3', 'sari1', 'sari5'], [['bag', 0.4]]), grandfather: T(['old1', 'old2', 'kurta2'], [['stick', 0.35], ['umbrella_closed', 0.3], ['newspaper', 0.06]]), grandmother: T(['granny'], [['stick', 0.4]]),
  domestic_worker: T(['sari4'], [['plastic_bag', 0.5]]), porter: T(['porter', 'redporter', 'porter', 'labour'], [['sack_head', 0.34], ['basket_head', 0.3], ['bundle_head', 0.18], ['trunk_head', 0.08]]), handcart: T(['labour', 'porter']), labourer: T(['labour', 'lungi1'], [['tiffin', 0.2]]), vendor: T(['lungi1', 'labour', 'office3'], [['tray', 0.12], ['basket_head', 0.2], ['balloons', 0.05]]), vendor_f: T(['sari4'], [['basket_head', 0.35]]),
  shopkeeper: T(['kurta1', 'house1', 'office3']), shopper: T(['sari1', 'salwar', 'kurti1', 'sari3', 'hijab'], [['shopping', 0.45]]), shopper_m: T(['office3', 'lad3', 'kurta1'], [['shopping', 0.4], PH]), young_man: T(['lad3', 'lad2', 'lad1', 'it'], [PH]), young_woman: T(['kurti1', 'girl3', 'kurti2', 'salwar'], [PH]), couple: T(['lad3', 'kurti1']), family: T(['sari1', 'office3', 'kid', 'sari3']), child: T(['kid']),
  walker: T(['old2', 'house1'], [['stick', 0.3]]), walker_f: T(['salwar', 'sari3'], [['bottle', 0.3]]), footballer: T(['lad3', 'kid'], [['ball', 0.2]]), worshipper: T(['sari5', 'granny'], [['thali', 0.4], ['flowers', 0.2]]), priest: T(['=priest']), traffic_police: T(['police']), delivery_rider: T(['lad1'], [PH]), sweeper: T(['sari4', 'labour'], [['broom', 0.8]]), patient_family: T(['lungi1', 'sari4', 'hijab'], [['plastic_bag', 0.5]]),
  puja_girl: T(['sari2', 'kurti1', 'sari1'], [PH]), puja_boy: T(['kurta1', 'lad3'], [PH]), puja_family: T(['sari1', 'kurta1', 'kid', 'sari5']), puja_child: T(['kid', 'girl'], [['balloons', 0.3]]), dhaki: T(['=dhaki'], [['dhak', 1]]), volunteer: T(['lad2']), visitor: T(['salwar', 'office3', 'lad2'], [['bag', 0.2]]), nurse: T(['sari2']),
};
const ANY = T(['office3', 'lungi1', 'sari1', 'lad2', 'kurta1']); export const kindOf = (id) => KIND[id] || ANY;
const pickOf = (A, r) => A[Math.min(A.length - 1, Math.floor(r() * A.length))];
export const known = (name) => !!(CROWD[name] || CAST[name]);
// one person: the recipe with colours of their own. Cast members keep theirs
export function dress(name, r) {
  if (name[0] === '=') name = name.slice(1); const R = CROWD[name]; if (!R) return CAST[name]; const L = { ...R, name }, p = R.pal || {}, f = R.body === 'woman' || R.body === 'slim' || R.body === 'matron'; L.skin = pickOf(R.skins || (f ? SKINF : SKINM), r); L.hairc = pickOf(p.h || HAIR, r);
  for (const s of ['a', 'b', 'c', 'd']) if (p[s]) L[s] = pickOf(p[s], r); if (R.sari) { const s = pickOf(SARI, r); L.a = s[0]; L.b = s[1]; L.c = [s[2]]; } if (R.school) { const s = pickOf(SCH, r); L.a = s[0]; L.b = s[1]; }
  L.scale = (R.scale || 1) * (R.body === 'child' ? 0.92 + 0.24 * r() : 0.95 + 0.09 * r()); L.own = pickOf([0x7a4a2c, 0x2f3340, 0xb0413e, 0x3a6a8a, 0xc99a4a, 0x4a6a4a], r); L.held = r() < 0.62 ? [0x23262e, 0x3a3e48] : pickOf([[0xc2305a, 0xf6d8e0], [0x2f5a9a, 0xdfe8f4], [0x2f7a5a, 0xe8f0c8], [0xe0a030, 0xfbeec0], [0x7a3a8a, 0xe8d0f0], [0xd9483b, 0xf6e2c8]], r); return L;
}
