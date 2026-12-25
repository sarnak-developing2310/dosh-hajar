// Shop trades: invented names in Bengali and English, how their boards are painted, and which trades each area has.
// Plain data with no GL or DOM at import time, so the worker (block.js) and the page (index.js, render/signs.js) both use it.

// hours = kind in sim/hours.js, stock = how the inside is dressed (goods.js), n = names
export const TRADES = {
  books: { hours: 'bookshop', stock: 'books', n: [['বিদ্যাসাথী বুক ডিপো', 'BIDYASATHI BOOK DEPOT'], ['অক্ষরমালা প্রকাশনী', 'AKSHARMALA PRAKASHANI'], ['বাণী গ্রন্থালয়', 'BANI GRANTHALAY'], ['ছাত্রবন্ধু বই ঘর', 'CHHATRABANDHU BOI GHAR'], ['কিশলয় পুস্তকালয়', 'KISHALAY PUSTAKALAY'], ['নবজ্ঞান বুক হাউস', 'NABAGYAN BOOK HOUSE'], ['পাঠ্যপুস্তক ভাণ্ডার', 'TEXTBOOKS & GUIDES'], ['পুরোনো বইয়ের দোকান', 'OLD BOOKS BOUGHT & SOLD']] },
  stationery: { hours: 'bookshop', stock: 'packs', n: [['খাতাঘর', 'KHATA GHAR STATIONERS'], ['কালি ও কলম', 'PENS · INK · PAPER'], ['লেখনী স্টেশনার্স', 'LEKHANI STATIONERS'], ['রূপালি পেপার হাউস', 'RUPALI PAPER HOUSE'], ['বর্ণমালা', 'BARNAMALA SCHOOL GOODS']] },
  print: { hours: 'print_shop', stock: 'print', n: [['সোনালি ফটোকপি', 'PHOTOCOPY · SCAN · BINDING'], ['মুদ্রণী প্রেস', 'MUDRANI PRESS'], ['অক্ষর ডিটিপি', 'AKSHAR DTP CENTRE'], ['কুইক প্রিন্ট', 'QUICK PRINT'], ['নিউ ছাপাখানা', 'WEDDING CARDS PRINTED']] },
  tea: { hours: 'tea_stall', stock: 'cabin', n: [['চুমুক', 'CHUMUK TEA'], ['মিতালি কেবিন', 'MITALI CABIN'], ['ভোরের চা', 'TEA · TOAST · OMELETTE'], ['আড্ডা টি স্টল', 'ADDA TEA STALL'], ['বন্ধু কেবিন', 'BANDHU CABIN']] },
  sweets: { hours: 'sweet_shop', stock: 'sweets', n: [['রসময় মিষ্টান্ন ভাণ্ডার', 'RASAMAY SWEETS'], ['ক্ষীরসাগর', 'KHIRSAGAR SWEETS & CURD'], ['মধুমিতা সুইটস', 'MADHUMITA SWEETS'], ['জয়গুরু মিষ্টান্ন ভাণ্ডার', 'JOYGURU SWEETS'], ['নলিনী মিষ্টান্ন', 'NALINI MISHTANNA'], ['মিষ্টিমুখ', 'MISHTIMUKH']] },
  cloth: { hours: 'cloth_shop', stock: 'cloth', n: [['লক্ষ্মী বস্ত্রালয়', 'LAKSHMI BASTRALAY'], ['তাঁতঘর', 'TANT GHAR SAREES'], ['আঁচল', 'ANCHAL SAREE CENTRE'], ['নববধূ শাড়ি', 'NABABADHU SAREES'], ['মীনাক্ষী টেক্সটাইল', 'MINAKSHI TEXTILES'], ['শাড়ি মহল', 'SAREE MAHAL'], ['রাঙামাটি বস্ত্রালয়', 'RANGAMATI GARMENTS'], ['নিউ ফ্যাশন', 'NEW FASHION']] },
  tailor: { hours: 'cloth_shop', stock: 'cloth', n: [['মডার্ন টেলার্স', 'MODERN TAILORS'], ['পরিধান টেলার্স', 'PARIDHAN TAILORS'], ['সূচিশিল্প', 'SUCHISHILPA BLOUSE & FALL'], ['ফিটওয়েল টেলার্স', 'FITWELL TAILORS']] },
  shoes: { hours: 'shoe_shop', stock: 'packs', n: [['পদক্ষেপ', 'PADAKSHEP SHOES'], ['চরণ শু হাউস', 'CHARAN SHOE HOUSE'], ['পাদুকালয়', 'PADUKALAY'], ['আরাম শুজ', 'ARAM SHOES'], ['নিউ ফুটওয়্যার', 'NEW FOOTWEAR']] },
  bags: { hours: 'shoe_shop', stock: 'bags', n: [['ব্যাগ বাজার', 'BAG BAZAAR'], ['সফর ব্যাগ হাউস', 'SAFAR BAG HOUSE'], ['ছুটি লাগেজ', 'CHHUTI LUGGAGE'], ['থলে ঘর', 'THOLE GHAR']] },
  jewel: { hours: 'cloth_shop', stock: 'jewel', style: 'gold', n: [['কনকলতা জুয়েলার্স', 'KANAKLATA JEWELLERS'], ['স্বর্ণকমল', 'SWARNAKAMAL'], ['অলংকার জুয়েলার্স', 'ALANKAR JEWELLERS'], ['নূপুর জুয়েলার্স', 'NUPUR JEWELLERS'], ['মণিদীপা জুয়েলার্স', 'MANIDIPA JEWELLERS'], ['শ্রী স্বর্ণালয়', 'SHREE SWARNALAY']] },
  pharmacy: { hours: 'pharmacy', stock: 'pharmacy', n: [['সেবা মেডিকেল হল', 'SEBA MEDICAL HALL'], ['আরোগ্য ফার্মেসি', 'AROGYA PHARMACY'], ['নিরাময় মেডিকেল', 'NIRAMAY MEDICAL'], ['জীবন ফার্মেসি', 'JIBAN PHARMACY'], ['সঞ্জীবনী ঔষধালয়', 'SANJIBANI AUSHADHALAY']] },
  grocer: { hours: 'grocer', stock: 'grocer', n: [['অন্নপূর্ণা ভাণ্ডার', 'ANNAPURNA BHANDAR'], ['শ্যামা স্টোর্স', 'SHYAMA STORES'], ['দাস গ্রসারি', 'DAS GROCERY'], ['গৃহলক্ষ্মী স্টোর্স', 'GRIHALAKSHMI STORES'], ['জয় মা স্টোর্স', 'JOY MA STORES'], ['চাল ডাল তেল', 'RICE · DAL · OIL']] },
  spice: { hours: 'wholesale', stock: 'grocer', n: [['মশলা ভাণ্ডার', 'SPICE MERCHANTS'], ['এলাচ দারুচিনি', 'CARDAMOM & CINNAMON'], ['শুকনো ফল ভাণ্ডার', 'DRY FRUIT STORES'], ['কেশর ট্রেডার্স', 'KESAR TRADERS']] },
  hardware: { hours: 'wholesale', stock: 'hardware', n: [['বিশ্বকর্মা হার্ডওয়্যার', 'BISWAKARMA HARDWARE'], ['লোহাঘর', 'LOHA GHAR'], ['যন্ত্রপাতি ভাণ্ডার', 'TOOLS & SPARES'], ['নাট বল্টু হাউস', 'NUT BOLT HOUSE'], ['ভারত আয়রন স্টোর্স', 'BHARAT IRON STORES']] },
  electric: { hours: 'recharge', stock: 'electric', n: [['আলোছায়া ইলেকট্রিক', 'ALOCHHAYA ELECTRIC'], ['বিজলি ইলেকট্রিক', 'BIJLI ELECTRIC'], ['জ্যোতি লাইট হাউস', 'JYOTI LIGHT HOUSE'], ['দীপশিখা ইলেকট্রিক', 'DIPSHIKHA ELECTRIC'], ['পাখা ঘর', 'FANS & LAMPS']] },
  phone: { hours: 'recharge', stock: 'electric', n: [['হ্যালো মোবাইল', 'HELLO MOBILE'], ['নিউ টেলিকম', 'NEW TELECOM'], ['সিগন্যাল মোবাইল', 'SIGNAL MOBILE'], ['রিচার্জ ও রিপেয়ার', 'RECHARGE & REPAIR']] },
  salon: { hours: 'salon', stock: 'salon', n: [['নিউ স্টাইল সেলুন', 'NEW STYLE SALOON'], ['আধুনিক সেলুন', 'ADHUNIK SALOON'], ['রূপসী পার্লার', 'RUPASI BEAUTY PARLOUR'], ['রাজা হেয়ার কাটিং', 'RAJA HAIR CUTTING']] },
  eatery: { hours: 'pice_hotel', stock: 'cabin', n: [['অন্নদা পাইস হোটেল', 'ANNADA PICE HOTEL'], ['মায়ের রান্না', 'MAYER RANNA'], ['তৃপ্তি হোটেল', 'TRIPTI HOTEL · RICE & FISH'], ['পেট ভরে', 'PET BHORE EATING HOUSE'], ['ভাত ঘর', 'BHAT GHAR'], ['দুই বেলা হোটেল', 'DUI BELA HOTEL']] },
  biryani: { hours: 'biryani_shop', stock: 'cabin', style: 'fascia', n: [['বিরিয়ানি মহল', 'BIRYANI MAHAL'], ['নবাবি রান্নাঘর', 'NAWABI KITCHEN'], ['সুগন্ধা বিরিয়ানি', 'SUGANDHA BIRYANI'], ['দাওয়াত', 'DAWAT RESTAURANT']] },
  roll: { hours: 'roll_counter', stock: 'roll', n: [['রোল কর্নার', 'ROLL CORNER'], ['কাঠি রোল ঘর', 'KATHI ROLL GHAR'], ['জিভে জল', 'ROLL · CHOP · CUTLET'], ['এগ রোল সেন্টার', 'EGG ROLL CENTRE']] },
  cafe: { hours: 'salon', stock: 'sweets', style: 'fascia', n: [['কেক ও কফি', 'CAKE & COFFEE'], ['দার্জিলিং টি রুম', 'DARJEELING TEA ROOM'], ['সাঁঝবাতি ক্যাফে', 'SANJHBATI CAFE'], ['বেকারি নম্বর নয়', 'BAKERY No. 9']] },
  furniture: { hours: 'secondhand', stock: 'furniture', n: [['সেগুন ফার্নিচার', 'SEGUN FURNITURE'], ['কাঠগোলা', 'TIMBER MERCHANTS'], ['আরামকেদারা', 'ARAMKEDARA FURNITURE'], ['গৃহসজ্জা', 'GRIHASAJJA FURNITURE']] },
  music: { hours: 'photo_studio', stock: 'music', n: [['সুরমন্দির', 'SUR MANDIR INSTRUMENTS'], ['তানপুরা ঘর', 'SITAR · TANPURA · TABLA'], ['স্বরলিপি', 'SWARALIPI MUSIC HOUSE'], ['সুর ও ছন্দ', 'HARMONIUM MAKERS']] },
  utensils: { hours: 'wholesale', stock: 'utensils', n: [['কাঁসা পিতল ভাণ্ডার', 'BRASS & BELL METAL'], ['বাসনালয়', 'BASANALAY UTENSILS'], ['স্টিল বাসন ঘর', 'STEEL UTENSILS'], ['গৃহস্থালি', 'GRIHASTHALI']] },
  puja: { hours: 'grocer', stock: 'puja', n: [['দশকর্মা ভাণ্ডার', 'DASHAKARMA BHANDAR'], ['পূজা সামগ্রী', 'PUJA SAMAGRI'], ['মঙ্গলঘট', 'MANGALGHAT PUJA GOODS'], ['প্রদীপ দশকর্মা', 'PRADIP DASHAKARMA'], ['শাঁখা সিঁদুর', 'CONCH BANGLES']] },
  idol: { hours: 'kumartuli', stock: 'idol', n: [['শ্রীমা মৃৎশিল্পালয়', 'SHREEMA CLAY STUDIO'], ['মৃন্ময়ী শিল্পালয়', 'MRINMOYEE SHILPALAY'], ['রূপকার শিল্পালয়', 'RUPKAR SHILPALAY'], ['প্রতিমা ঘর', 'PRATIMA GHAR']] },
  optical: { hours: 'photo_studio', stock: 'electric', n: [['দৃষ্টি অপটিক্যাল', 'DRISHTI OPTICAL'], ['নয়ন চশমা ঘর', 'NAYAN OPTICIANS'], ['ছায়াছবি স্টুডিও', 'CHHAYACHHABI PHOTO STUDIO']] },
  paan: { hours: 'street_cart', stock: 'paan', n: [['পান বিলাস', 'PAN BILAS'], ['মিঠা পান', 'MITHA PAN · COLD DRINKS'], ['পান সুপারি', 'PAN SUPARI']] },
  lodge: { hours: 'home', stock: 'lobby', style: 'flex', n: [['শান্তি নিবাস লজ', 'SHANTI NIBAS LODGE'], ['যাত্রী নিবাস', 'JATRI NIBAS · ROOMS'], ['পান্থনিবাস', 'PANTHANIBAS GUEST HOUSE']] },
  bank: { hours: 'bank', stock: 'lobby', style: 'fascia', n: [['জনসেবা সমবায় ব্যাঙ্ক', 'JANASEBA CO-OPERATIVE BANK'], ['নগর সঞ্চয় সমিতি', 'NAGAR SAVINGS SOCIETY'], ['বীমা ও ভ্রমণ', 'INSURANCE · TRAVEL · TICKETS']] },
};
export const TRADE_LIST = Object.keys(TRADES);

// hour kinds that move shutters and stalls. A vertex carries 1 + (kind*2 + late)*2 + closed (shader.js)
export const KINDS = ['none', 'bookshop', 'bookstall', 'print_shop', 'tea_stall', 'sweet_shop', 'cloth_shop', 'shoe_shop', 'pharmacy', 'grocer', 'wholesale', 'recharge', 'salon', 'pice_hotel', 'biryani_shop', 'roll_counter', 'secondhand', 'photo_studio', 'kumartuli', 'street_cart', 'home', 'bank', 'hawker', 'fruit_cart', 'flower_stall', 'newsstand', 'cobbler', 'fish_market'];
export const groupOf = (kind, late, closed) => 1 + (Math.max(0, KINDS.indexOf(kind)) * 2 + (late ? 1 : 0)) * 2 + (closed ? 1 : 0);

// Areas from research/look.json: centre, radius, trade weights (shut = always down), sign styles, pavement trade level.
// signs: tin = hand-painted board, flex = printed banner, fascia = back-lit box, enamel = plate
const A = (id, la, lo, r, mix, signs, stalls, rick = 0) => ({ id, x: (lo - 88.3639) * 102798, z: -(la - 22.5626) * 110744, r, mix, signs, stalls, rick });
export const AREAS = [
  A('sealdah', 22.56797, 88.3711, 700, { tea: 9, eatery: 9, sweets: 5, lodge: 12, pharmacy: 10, print: 9, stationery: 4, cloth: 8, bags: 7, shoes: 6, phone: 5, electric: 5, shut: 10 }, { flex: 6, tin: 3, fascia: 1 }, 1.25, 1),
  A('college_street', 22.57729, 88.36418, 600, { books: 52, stationery: 8, print: 8, tea: 4, sweets: 6, cloth: 6, tailor: 3, pharmacy: 6, optical: 3, shut: 4 }, { tin: 6, flex: 4 }, 1.2, 1),
  A('burrabazar', 22.58139, 88.35284, 600, { cloth: 30, spice: 12, hardware: 10, electric: 8, puja: 10, jewel: 5, utensils: 10, tea: 4, eatery: 3, shut: 8 }, { tin: 6, fascia: 2, flex: 2 }, 1.4, 1),
  A('bbd_bagh', 22.5716, 88.35026, 600, { bank: 40, eatery: 14, tea: 8, stationery: 12, print: 12, shut: 14 }, { enamel: 5, fascia: 3, flex: 2 }, 1.3),
  A('esplanade_new_market', 22.5625, 88.3522, 650, { cloth: 20, shoes: 14, bags: 11, cafe: 7, biryani: 6, roll: 3, phone: 9, electric: 6, lodge: 9, optical: 5, jewel: 4, bank: 6 }, { fascia: 7, flex: 2, enamel: 1 }, 1.5, 1),
  A('park_street', 22.5535, 88.3525, 650, { cafe: 22, biryani: 13, bank: 27, cloth: 8, shoes: 6, books: 5, roll: 6, music: 3, shut: 6 }, { fascia: 9, enamel: 1 }, 0.6, 1),
  A('kumartuli_shobhabazar', 22.5985, 88.3635, 650, { idol: 44, puja: 18, grocer: 12, tea: 9, sweets: 5, hardware: 8, shut: 4 }, { tin: 9, flex: 1 }, 0.7, 1),
  A('shyambazar', 22.60133, 88.3725, 700, { cloth: 28, tailor: 6, sweets: 14, tea: 6, eatery: 5, jewel: 9, grocer: 11, pharmacy: 9, salon: 4, music: 3, shut: 4 }, { tin: 5, flex: 3, fascia: 2 }, 1.3, 1),
  A('bowbazar', 22.56914, 88.35961, 600, { jewel: 35, furniture: 20, music: 7, optical: 5, electric: 4, tea: 5, sweets: 5, eatery: 4, hardware: 8, shut: 7 }, { tin: 6, fascia: 3, flex: 1 }, 1, 1),
  A('bhowanipore', 22.53318, 88.34593, 700, { grocer: 14, sweets: 11, tea: 6, cloth: 14, tailor: 9, hardware: 12, pharmacy: 12, eatery: 8, salon: 6, shut: 6 }, { flex: 5, fascia: 4, tin: 1 }, 0.9),
  A('kalighat', 22.52, 88.343, 650, { puja: 32, sweets: 14, utensils: 12, eatery: 10, tea: 6, grocer: 12, idol: 5, cloth: 6, shut: 3 }, { tin: 7, flex: 3 }, 1.4),
  A('gariahat_ballygunge', 22.51944, 88.36515, 750, { cloth: 38, bags: 7, shoes: 8, jewel: 7, roll: 4, sweets: 7, cafe: 4, bank: 5, electric: 4, grocer: 6, salon: 4, shut: 3 }, { fascia: 7, flex: 3 }, 1.6),
  A('jadavpur', 22.49508, 88.37501, 700, { tea: 9, roll: 7, cafe: 6, print: 13, stationery: 6, grocer: 14, pharmacy: 11, cloth: 7, phone: 8, salon: 6, shut: 6 }, { flex: 9, fascia: 1 }, 1),
  A('tollygunge', 22.49477, 88.34509, 700, { eatery: 10, tea: 12, sweets: 8, grocer: 18, cloth: 10, phone: 10, pharmacy: 10, electric: 8, salon: 6, shut: 6 }, { flex: 8, tin: 2 }, 0.9),
  A('behala', 22.4932, 88.3154, 750, { cloth: 20, shoes: 8, grocer: 22, sweets: 12, tea: 8, pharmacy: 8, phone: 8, hardware: 8, shut: 6 }, { flex: 8, tin: 2 }, 1),
  A('salt_lake', 22.58638, 88.41553, 1500, { grocer: 24, pharmacy: 16, sweets: 12, salon: 10, tea: 10, print: 8, bank: 14, shut: 6 }, { fascia: 5, flex: 4, enamel: 1 }, 0.4),
  A('sector_v', 22.5752, 88.4315, 900, { cafe: 28, bank: 26, eatery: 20, tea: 12, print: 6, shut: 8 }, { fascia: 8, flex: 2 }, 0.8),
  A('howrah', 22.58387, 88.33403, 900, { hardware: 25, eatery: 10, tea: 8, sweets: 5, cloth: 12, shoes: 7, lodge: 11, grocer: 9, pharmacy: 6, shut: 7 }, { tin: 5, flex: 4, fascia: 1 }, 1.1),
];
const PLAIN = A('plain', 22.5, 88.36, 1, { grocer: 18, sweets: 10, tea: 9, cloth: 12, pharmacy: 9, phone: 8, salon: 7, hardware: 7, tailor: 5, print: 5, roll: 3, electric: 5, shut: 6 }, { flex: 7, tin: 3 }, 0.85);
export function areaOf(x, z) { let b = PLAIN, bd = 1.35; for (const a of AREAS) { const d = Math.hypot(x - a.x, z - a.z) / a.r; if (d < bd) { bd = d; b = a; } } return b; }
export function pickW(o, r) { let s = 0; for (const k in o) s += o[k]; r *= s; let last; for (const k in o) { last = k; if ((r -= o[k]) <= 0) return k; } return last; }

// ---- boards. Same key = same painting, so a busy street shares its paintings.
const TIN = [['#1F4E9C', '#F9D23C'], ['#F5C518', '#1F4E9C'], ['#C9302C', '#FFF6E0'], ['#1E6B45', '#F9D34A'], ['#F6EFDC', '#C2261F'], ['#0F6D78', '#FFF3D0'], ['#F2B632', '#8E1B16'], ['#8C2130', '#FFE28A']];
const FLEX = [['#D9251D', '#FFFFFF'], ['#FFD21F', '#B3121A'], ['#1356A8', '#FFFFFF'], ['#0E8A4A', '#FFF7C8'], ['#F47B20', '#FFFFFF'], ['#FFFFFF', '#C4161C'], ['#6A1B7A', '#FFE066']];
const FASC = [['#B5121B', '#FFF4E0'], ['#17315E', '#FFFFFF'], ['#0B5D4B', '#FFE9B0'], ['#FFF3DC', '#9A1420'], ['#2B2B33', '#FFD98A'], ['#D8447A', '#FFFFFF']];
const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export function boardArt(key) { // 'trade|index|style'
  const [t, i, st] = key.split('|'), T = TRADES[t], [bn, en] = T.n[i % T.n.length], h = h32(key), gold = st === 'gold';
  const [bg, fg] = gold ? [h & 1 ? '#5A0F1C' : '#17131A', '#F2C75C'] : st === 'enamel' ? ['#F4F0E2', '#1D3C78'] : (st === 'tin' ? TIN : st === 'fascia' ? FASC : FLEX)[h % (st === 'tin' ? 8 : st === 'fascia' ? 6 : 7)];
  const long = bn.length > 15;
  return { key: 'st|' + key, px: 128, bg, fg, border: st === 'flex' ? null : fg, bw: st === 'tin' ? 3 : 2, style: st === 'tin' ? 'paint' : st === 'enamel' ? 'enamel' : 'flex', f: st === 'tin' && (h >> 4) % 3 === 0 ? 'serif' : 'sans',
    lines: [{ t: bn, s: long ? 0.46 : 0.56, w: 800, c: fg, y: 0.4, max: 0.86 }, { t: en, s: 0.19, w: 700, c: fg, y: 0.82, max: 0.84, f: 'sans' }],
    draw: st === 'tin' || st === 'flex' ? (x, W, H) => { x.globalAlpha = 0.9; x.fillStyle = fg; const r = H * 0.09; for (const s of [0.035, 0.965]) { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; x.moveTo(W * s, H * 0.42); x.ellipse(W * s + Math.cos(a) * r, H * 0.42 + Math.sin(a) * r, r * 0.8, r * 0.38, a, 0, 7); } x.fill(); } } : null };
}
// posters pasted on walls: invented plays, tutors, rooms to let
const POST = [['যাত্রাপালা', 'রাজা ও রাখাল', '#D8261E', '#FFE04A'], ['নাটক', 'শেষ ট্রামের যাত্রী', '#20386E', '#F6EBD0'], ['ঘর ভাড়া', 'মেস · ছাত্রদের জন্য', '#F7F1DE', '#1E2A4A'], ['কোচিং সেন্টার', 'অঙ্ক · ইংরেজি', '#FFD21F', '#B01217'], ['সার্কাস', 'এলো শহরে', '#E8742A', '#FFF7D8'], ['শারদ সংখ্যা', 'গল্প · কবিতা · ভ্রমণ', '#8E2A55', '#FFE9C0'], ['গানের ক্লাস', 'রবিবার সকালে', '#1E7A5C', '#FFF2C4'], ['রক্তদান শিবির', 'সবাই আসুন', '#FBF7EC', '#C4161C']];
export const POSTERS = POST.length;
export const posterArt = (i) => { const [a, b, bg, fg] = POST[i % POST.length]; return { key: 'poster|' + i, px: 128, bg, fg, style: 'paint', lines: [{ t: a, s: 0.17, w: 800, c: fg, y: 0.16, max: 0.86 }, { t: b, s: 0.085, w: 700, c: fg, y: 0.88, max: 0.86 }],
  draw: (x, W, H) => { const c = W / 2, y = H * 0.52; x.fillStyle = fg; x.globalAlpha = 0.92; x.beginPath(); if (i % 4 === 0) { x.arc(c, y, H * 0.17, 0, 7); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(c, y + H * 0.05, H * 0.09, 0, 7); } else if (i % 4 === 1) { x.roundRect(c - W * 0.3, y - H * 0.12, W * 0.6, H * 0.2, 8); x.fill(); x.fillStyle = bg; x.beginPath(); for (let k = 0; k < 4; k++) x.rect(c - W * 0.25 + k * W * 0.13, y - H * 0.08, W * 0.1, H * 0.07); } else if (i % 4 === 2) { x.moveTo(c - W * 0.32, y); x.lineTo(c, y - H * 0.18); x.lineTo(c + W * 0.32, y); x.lineTo(c + W * 0.24, y); x.lineTo(c + W * 0.24, y + H * 0.17); x.lineTo(c - W * 0.24, y + H * 0.17); x.lineTo(c - W * 0.24, y); } else for (let k = 0; k < 10; k++) { const a = k * 0.6283; x.moveTo(c, y); x.arc(c, y, H * 0.19, a, a + 0.32); } x.fill(); x.globalAlpha = 1; } }; };
