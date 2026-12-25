// Things that are not eaten. Prices from research/living.json; ours = our estimate.
// kind: wear, kit (for the room), care, phone, paper, gift, medicine, tool, service (used at once, nothing to carry)
import { catalog } from './catalog.js';
const G = (id, name, bn, kind, where, price, line, x = {}) => ({ id, name, bn, kind, where: [].concat(where), price, line, ...x });
export const GOODS = catalog([
  // ---- clothes. smart: how you look at an interview, 0..3. fest: fit for anjali.
  G('shirt1', 'The blue check shirt', 'নীল চেক শার্ট', 'wear', 'none', 0, 'Ma ironed it on Sunday night. It still has her crease.', { smart: 1 }),
  G('shirt2', 'The other shirt', 'অন্য শার্টটা', 'wear', 'none', 0, 'For when the first one is on the line.', { smart: 0 }),
  G('shirt_formal', 'Formal shirt', 'ফর্মাল শার্ট', 'wear', ['hawker', 'cloth_shop'], 350, 'White, or it was when you bought it.', { smart: 2, range: [250, 500], haggle: true }),
  G('trousers_formal', 'Formal trousers', 'ফর্মাল প্যান্ট', 'wear', ['hawker', 'cloth_shop'], 450, 'The tailor two stalls down will take up the legs while you wait.', { smart: 1, range: [350, 650], haggle: true, slot: 'legs' }),
  G('shoes_formal', 'Black shoes', 'কালো জুতো', 'wear', ['hawker', 'shoe_shop'], 600, 'They pinch for a week and then belong to you.', { smart: 1, range: [450, 900], haggle: true, slot: 'feet' }),
  G('panjabi', 'Cotton panjabi', 'পাঞ্জাবি', 'wear', ['hawker', 'cloth_shop'], 550, 'For Ashtami morning. Mustard, white or a brave green.', { smart: 1, fest: 3, ours: true, haggle: true }),
  G('tshirt', 'T-shirt', 'টি-শার্ট', 'wear', 'hawker', 180, 'Says something in English that nobody has read.', { smart: 0, fest: 1, ours: true, haggle: true }),
  G('gamchha', 'Gamchha', 'গামছা', 'wear', ['hawker', 'grocer'], 90, 'Towel, headband, belt, pillow, curtain.', { ours: true, slot: 'neck' }),
  G('sandals', 'Rubber sandals', 'হাওয়াই চটি', 'wear', ['hawker', 'shoe_shop'], 120, 'The only sensible shoe for the third week of September.', { ours: true, slot: 'feet' }),
  G('trousers1', 'The brown trousers', 'বাদামি প্যান্ট', 'wear', 'none', 0, 'Baba’s, taken in at the waist. They have been to more interviews than you have.', { smart: 0, slot: 'legs' }),
  G('sandals1', 'Leather sandals', 'চামড়ার চটি', 'wear', 'none', 0, 'One strap has been sewn twice. The other is waiting its turn.', { smart: 0, slot: 'feet' }),
  G('pickle', 'Ma’s mango pickle', 'মায়ের আমের আচার', 'care', 'none', 0, 'A Horlicks jar, sealed with cloth and string. Half a slice makes plain rice into dinner.', { uses: 14 }),
  // ---- rain
  G('umbrella', 'Folding umbrella', 'ছাতা', 'tool', ['hawker', 'grocer'], 220, 'Black, three folds, one opinion about wind.', { range: [150, 350] }),
  G('umbrella_repair', 'Umbrella repair', 'ছাতা সারানো', 'service', 'cobbler', 40, 'Two ribs and a stitch, done on the pavement.', { ours: true }),
  // ---- for the room
  G('mattress', 'Thin cotton mattress', 'তোশক', 'kit', ['bedding', 'hawker'], 600, 'Two inches thick. You will learn to love both of them.'),
  G('pillow', 'Pillow', 'বালিশ', 'kit', ['bedding', 'hawker'], 120, 'Stuffed with shimul cotton, or so the man says.'),
  G('bedsheet', 'Bedsheet', 'চাদর', 'kit', ['bedding', 'hawker'], 200, 'Flowers on both sides.'),
  G('mosquito_net', 'Mosquito net', 'মশারি', 'kit', ['bedding', 'hawker'], 250, 'Four corners, four nails, and a quiet night.'),
  G('bucket', 'Bucket and mug', 'বালতি ও মগ', 'kit', ['bedding', 'grocer'], 180, 'Red or blue. Write your name on it at once.'),
  G('padlock', 'Padlock', 'তালা', 'kit', ['bedding', 'grocer'], 100, 'With two keys. Lose one now and get it over with.'),
  G('mat', 'Reed mat', 'মাদুর', 'kit', ['bedding', 'grocer'], 150, 'Cool in September, hard in every month.', { ours: true }),
  G('table_fan', 'Second-hand table fan', 'টেবিল ফ্যান', 'kit', 'secondhand', 650, 'It turns its head like someone following an argument.', { ours: true }),
  G('kit_full', 'The whole room: mattress, pillow, sheet, net, bucket, lock', 'ঘরের সব জিনিস', 'kit', 'bedding', 1450, 'The shopkeeper ties it all into one bundle with coir rope and puts it on your head.', { bundle: ['mattress', 'pillow', 'bedsheet', 'mosquito_net', 'bucket', 'padlock'] }),
  G('kit_basic', 'Just enough: mat, sheet, net, bucket', 'চালিয়ে নেওয়ার মতো', 'kit', 'bedding', 750, 'Your back will write to you about this.', { bundle: ['mat', 'bedsheet', 'mosquito_net', 'bucket'], ours: true }),
  // ---- keeping clean
  G('soap', 'Bath soap', 'সাবান', 'care', 'grocer', 35, 'Sandalwood, or near it.', { uses: 28, range: [10, 45] }),
  G('detergent', 'Detergent, small pack', 'গুঁড়ো সাবান', 'care', 'grocer', 10, 'Enough for one bucket and one Sunday morning.', { uses: 2, range: [10, 20] }),
  G('toothpaste', 'Toothpaste, small', 'টুথপেস্ট', 'care', 'grocer', 20, 'Roll it up from the bottom, like your father did.', { uses: 30, range: [10, 30] }),
  G('ironing', 'One shirt ironed', 'ইস্ত্রি', 'service', 'laundry', 15, 'A coal iron as heavy as a small dog.', { range: [8, 20] }),
  G('laundry', 'One shirt washed and ironed', 'কাচা ও ইস্ত্রি', 'service', 'laundry', 30, 'Comes back folded in newspaper.', { range: [25, 30] }),
  G('laundry_bag', 'The whole bag, by the kilo', 'কেজি দরে কাচা', 'service', 'laundry', 65, 'Three kilos if you are honest about it.', { range: [59, 85], qty: 3 }),
  G('haircut', 'Haircut on the pavement', 'ফুটপাথের সেলুন', 'service', 'barber', 60, 'A mirror on a wall, a chair with a history, and the news.', { range: [40, 80] }),
  G('haircut_salon', 'Haircut in a salon', 'সেলুনে চুল কাটা', 'service', 'salon', 100, 'With a spray of water and a head massage you did not ask for.', { range: [100, 149] }),
  // ---- phone and paper
  G('recharge_calls', 'Recharge: calls, 28 days', 'রিচার্জ, শুধু কল', 'phone', 'recharge', 199, 'Unlimited talk. Ma approves.', { days: 28, data: false, range: [177, 199] }),
  G('recharge_entry', 'Recharge: some data, 22 days', 'রিচার্জ, অল্প ডেটা', 'phone', 'recharge', 239, 'Enough to find a job and miss one video call.', { days: 22, data: true, ours: true }),
  G('recharge_data', 'Recharge: data, 28 days', 'রিচার্জ, ডেটা', 'phone', 'recharge', 349, 'Maps, job apps, and Ma’s face, slightly late.', { days: 28, data: true, range: [349, 349] }),
  G('photos', 'Passport photos, one set', 'পাসপোর্ট ছবি', 'paper', 'photo_studio', 60, 'Eight of you, all equally surprised.', { doc: 'photos', n: 8, range: [30, 80] }),
  G('cv_print', 'CV, one page printed', 'সিভি প্রিন্ট', 'paper', 'print_shop', 3, 'One side of one page. There is a lot of white on it.', { doc: 'cv', n: 1, range: [1.5, 5] }),
  G('photocopy', 'Photocopy, one page', 'জেরক্স', 'paper', 'print_shop', 2, 'Write the purpose and the date across it before you hand it over.', { doc: 'photocopies', n: 1, range: [1, 3] }),
  G('newspaper', 'Bengali daily', 'খবরের কাগজ', 'paper', 'newsstand', 6, 'Jobs on page seven, football on the back.', { range: [5, 8] }),
  G('notebook_plain', 'Exercise book', 'খাতা', 'paper', ['print_shop', 'bookshop'], 30, 'Ruled. For accounts, or for something better.', { ours: true }),
  G('metro_card', 'Metro smart card', 'মেট্রো স্মার্ট কার্ড', 'tool', 'metro', 100, 'Fifty is a deposit; the rest is five per cent kinder than cash.', { card: 52 }),
  // ---- getting about
  G('bicycle', 'Second-hand bicycle', 'পুরনো সাইকেল', 'tool', 'cycle_shop', 2200, 'Black, heavy, one careful owner and several others.', { ours: true, haggle: true }),
  G('bicycle_day', 'Bicycle for a day', 'সাইকেল ভাড়া, এক দিন', 'service', 'cycle_shop', 50, 'Leave your voter card and take the one with the working brake.', { ours: true }),
  G('puncture', 'Puncture mended', 'পাংচার সারানো', 'service', 'cycle_shop', 20, 'A bowl of water, a bubble, a patch.', { ours: true }),
  G('cobbler', 'Shoe mended', 'জুতো সেলাই', 'service', 'cobbler', 20, 'He looks at the shoe, then at you, and says nothing.', { ours: true }),
  // ---- medicine
  G('paracetamol', 'Paracetamol, one strip', 'প্যারাসিটামল', 'medicine', 'pharmacy', 20, 'Ten white tablets, one long afternoon.', { ours: true, cures: 'fever', uses: 5 }),
  G('ors', 'ORS, two packets', 'ওআরএস', 'medicine', 'pharmacy', 40, 'Orange flavour, in the sense that it is orange.', { ours: true, cures: 'stomach', uses: 1 }),
  G('ointment', 'Balm', 'মলম', 'medicine', 'pharmacy', 45, 'For shoulders that have met a bale of cloth.', { ours: true, uses: 6 }),
  // ---- gifts
  G('sari_cotton', 'Printed cotton sari', 'সুতির ছাপা শাড়ি', 'gift', ['hawker', 'cloth_shop'], 450, 'For every day. She will wear it on every day.', { ours: true, haggle: true, forMa: 2 }),
  G('sari_tant', 'Tant sari', 'তাঁতের শাড়ি', 'gift', 'cloth_shop', 750, 'Crisp as paper, with a red border. From Shantipur, half an hour from home.', { ours: true, forMa: 3 }),
  G('sari_dhakai', 'Dhakai sari', 'ঢাকাই শাড়ি', 'gift', 'cloth_shop', 1900, 'She will say it is too much, and stroke the border while she says it.', { ours: true, forMa: 4 }),
  G('sweets_box', 'Box of sandesh, a dozen', 'এক বাক্স সন্দেশ', 'gift', 'sweet_shop', 240, 'Tied with thread. Opens every door on the stairs.', { ours: true, puja: 330 }),
  G('book_old', 'Second-hand paperback', 'পুরনো বই', 'gift', ['bookstall', 'bookshop'], 60, 'Somebody has written “Best wishes, 1986” in it, and meant it.', { ours: true, haggle: true }),
  G('puja_magazine', 'Puja magazine', 'পুজোসংখ্যা', 'gift', ['bookstall', 'bookshop', 'newsstand'], 180, 'Four novels, twelve stories and a smell that means October.', { ours: true, from: 8, to: 37 }),
  G('bangles', 'Glass bangles', 'কাচের চুড়ি', 'gift', 'hawker', 60, 'A dozen, wrapped in newspaper, singing.', { ours: true, haggle: true }),
  G('garland', 'Marigold garland', 'গাঁদার মালা', 'gift', ['flower_market', 'flower_stall'], 20, 'Still wet from the bucket.', { ours: true }),
  G('kite', 'Kite', 'ঘুড়ি', 'tool', 'kite_shop', 15, 'Two colours of tissue and two sticks. It wants to be somewhere else.', { ours: true, to: 8 }),
  G('kite_reel', 'Reel and thread', 'লাটাই ও সুতো', 'tool', 'kite_shop', 120, 'Cotton thread. The glass kind cuts birds and boys.', { ours: true, to: 8 }),
], { sari: 'sari_tant', shirt: 'shirt_formal', shoes: 'shoes_formal', trousers: 'trousers_formal', data_pack: 'recharge_data', recharge: 'recharge_data', medicine: 'paracetamol', sweets: 'sweets_box', cycle: 'bicycle', net: 'mosquito_net', kit: 'kit_full' });

export const goodsAt = (seller) => GOODS.filter((g) => g.where.includes(seller));
export const goodsPrice = (g, day = 0) => (g.puja && day >= 30 ? g.puja : g.price);
export const inSeason = (g, day) => (g.from === undefined || day >= g.from) && (g.to === undefined || day <= g.to);
