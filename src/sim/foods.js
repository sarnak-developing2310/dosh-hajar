// What there is to eat, what it costs and what it does for you. Prices, ranges and meal values: research/living.json.
// meal = how much of an empty stomach it fills (hunger is 0..100). mood, energy: small and honest.
// puja = price from Puja week on (sweets go up, as they did in 2026). ours = price not in the research, our estimate.
import { catalog } from './catalog.js';

const F = (id, name, bn, where, price, meal, mood, line, x = {}) => ({ id, name, bn, where: [].concat(where), price, meal, mood, energy: 0, line, kind: 'food', ...x });
export const FOODS = catalog([
  // ---- tea stall
  F('tea', 'Tea in a clay cup', 'ভাঁড়ের চা', 'tea_stall', 10, 4, 2, 'Four sips. Then the cup goes back to being earth.', { energy: 3, drink: true, range: [10, 12] }),
  F('tea_large', 'Tea, the big cup', 'বড় ভাঁড়ের চা', 'tea_stall', 15, 6, 3, 'For days that need eight sips.', { energy: 4, drink: true, range: [15, 20] }),
  F('tea_black', 'Liquor tea', 'লিকার চা', 'tea_stall', 7, 1, 1, 'No milk, a little ginger, a squeeze of lime. The cheapest thinking time in the city.', { energy: 3, drink: true, range: [6, 10] }),
  F('biscuits', 'Two lero biscuits', 'লেড়ো বিস্কুট', 'tea_stall', 10, 8, 1, 'Hard as a doorstep, which is why they are dipped.', { range: [6, 10] }),
  F('toast_butter', 'Butter toast', 'বাটার টোস্ট', 'tea_stall', 25, 18, 2, 'Charcoal at the edges, butter in the middle, sugar if you are honest.', { range: [20, 30] }),
  F('toast_egg', 'Egg toast', 'ডিম টোস্ট', 'tea_stall', 40, 32, 3, 'Egg, onion, green chilli, two slices, one minute.', { range: [35, 50] }),
  F('water', 'Water, one litre', 'জলের বোতল', ['tea_stall', 'grocer'], 20, 0, 0, 'Or drink at the tube-well and keep the twenty.', { drink: true, range: [15, 20] }),
  // ---- sweet shop
  F('kochuri', 'Four kochuri with potato curry', 'কচুরি ও আলুর তরকারি', 'sweet_shop', 40, 38, 5, 'Straight from the oil, in a leaf bowl. Eat standing, like everybody.', { hours: [[7, 10.5]], range: [32, 50] }),
  F('luchi', 'Luchi with cholar dal', 'লুচি ও ছোলার ডাল', 'sweet_shop', 50, 42, 7, 'White, round and gone too soon. There is coconut in the dal.', { hours: [[7, 11]], range: [40, 70] }),
  F('jilipi', 'Jilipi', 'জিলিপি', 'sweet_shop', 10, 8, 3, 'Hot and sticky, signed by the hand that poured it.', { hours: [[7, 10.5]], range: [8, 15] }),
  F('shingara', 'Shingara', 'শিঙাড়া', 'sweet_shop', 12, 14, 3, 'They come out at four. Be there at four.', { hours: [[16, 20.5]], range: [10, 15] }),
  F('rosogolla', 'Rosogolla', 'রসগোল্লা', 'sweet_shop', 15, 9, 4, 'Press it a little against the bowl first. Purists will look away.', { puja: 22, range: [15, 30] }),
  F('sandesh', 'Sandesh', 'সন্দেশ', 'sweet_shop', 20, 8, 4, 'Fresh chhana, a little sugar, a great deal of patience.', { puja: 28, range: [20, 60] }),
  F('mishti_doi', 'Mishti doi, small pot', 'মিষ্টি দই', 'sweet_shop', 35, 14, 5, 'Set in clay overnight. The spoon should stand up.', { puja: 40, range: [30, 60] }),
  // ---- street carts
  F('egg_boiled', 'Boiled egg', 'সেদ্ধ ডিম', 'street_cart', 12, 12, 1, 'Cut in half with a thread. Black salt, pepper, gone.', { hours: [[7, 10], [17, 22.5]], range: [10, 15] }),
  F('banana', 'Banana', 'কলা', ['street_cart', 'fruit_cart'], 6, 8, 1, 'Breakfast that comes with its own wrapper.', { hours: [[6, 21.5]], range: [5, 8] }),
  F('jhalmuri', 'Jhalmuri', 'ঝালমুড়ি', 'street_cart', 20, 14, 4, 'Shaken in a tin, tipped into a paper cone, one slice of coconut on top.', { hours: [[11, 21.5]], range: [15, 30] }),
  F('phuchka', 'Phuchka, six', 'ফুচকা', 'street_cart', 30, 14, 7, 'One after another, tamarind water down your wrist. Ask for a dry one at the end. It is free. It has always been free.', { hours: [[15.5, 22]], range: [20, 40] }),
  F('ghugni', 'Ghugni', 'ঘুগনি', 'street_cart', 25, 24, 3, 'Yellow peas, slivers of coconut, lime.', { hours: [[8, 11], [16, 21.5]], range: [20, 35] }),
  F('beguni', 'Beguni', 'বেগুনি', 'street_cart', 20, 14, 4, 'Aubergine in batter, in a paper bag gone clear with oil.', { hours: [[16.5, 21]], range: [20, 30] }),
  F('fish_fry', 'Fish fry', 'ফিশ ফ্রাই', 'street_cart', 90, 32, 8, 'Crumbs, kasundi, raw onion. The whole evening improves.', { hours: [[16, 22]], range: [80, 150] }),
  F('ruti_torkari', 'Three ruti and a vegetable', 'রুটি তরকারি', 'street_cart', 35, 50, 2, 'Ruti off the coals, and whatever vegetable the day had.', { hours: [[7, 9.5], [18.5, 23]], range: [30, 50] }),
  F('stew_toast', 'Chicken stew and toast', 'চিকেন স্টু ও টোস্ট', 'office_cart', 100, 58, 5, 'One carrot, one potato, a cube of papaya, one piece of chicken, two of toast. The office quarter runs on it.', { hours: [[11.5, 16]], range: [80, 150] }),
  // ---- roll counter
  F('egg_roll', 'Egg roll', 'এগ রোল', 'roll_counter', 50, 44, 6, 'Paratha, egg, onion, lime, and paper you will also eat a little of.', { range: [40, 70] }),
  F('egg_chicken_roll', 'Egg chicken roll', 'এগ চিকেন রোল', 'roll_counter', 90, 56, 9, 'The same thing, after a good day.', { range: [60, 150] }),
  F('chowmein', 'Egg chowmein', 'এগ চাউমিন', 'roll_counter', 60, 58, 4, 'Flung about in a black pan by a man who never looks down.', { range: [50, 80] }),
  // ---- rice
  F('maa_ahar', 'Maa Ahar, the public meal', 'মা আহার', 'canteen_public', 5, 62, 1, 'Rice, dal and a vegetable for five rupees, and no questions. Tokens from eleven.', { hours: [[12, 15]], range: [5, 5], extra: 'On Tuesdays and Fridays there is egg or fish.' }),
  F('veg_rice', 'Rice, dal, fry, curry', 'নিরামিষ ভাত', 'pice_hotel', 80, 74, 4, 'On a washed leaf with salt and lime. Everything a plate needs, except fish.', { range: [60, 100] }),
  F('egg_rice', 'Rice with egg curry', 'ডিম ভাত', 'pice_hotel', 100, 80, 5, 'An egg in red gravy and a potato that came along for the ride.', { range: [80, 120] }),
  F('fish_rice', 'Rice with fish curry', 'মাছ ভাত', 'pice_hotel', 160, 88, 9, 'Rui or katla. Ask for the belly piece if the server likes you.', { range: [120, 220] }),
  F('chicken_rice', 'Rice with chicken curry', 'মুরগির মাংস ভাত', 'pice_hotel', 160, 90, 8, 'Thin gravy, large potato, a Sunday feeling on any day.', { range: [140, 220] }),
  F('mutton_rice', 'Rice with mutton curry', 'পাঁঠার মাংস ভাত', 'pice_hotel', 325, 94, 13, 'You will remember the bill, and forgive it.', { range: [270, 400] }),
  F('extra_rice', 'More rice', 'বাড়তি ভাত', 'pice_hotel', 20, 24, 1, 'The server is already on his way with it.', { range: [10, 20] }),
  F('mess_meal', 'Mess meal', 'মেসের মিল', 'mess', 60, 76, 3, 'Rice, dal, a vegetable, fish or egg. Everybody complains and nobody leaves any.', { hours: [[7.5, 10], [13, 15], [20, 22.5]], range: [45, 75] }),
  F('muri', 'Muri and chanachur', 'মুড়ি চানাচুর', ['mess', 'grocer', 'home'], 15, 20, 2, 'Puffed rice, onion, mustard oil, and a newspaper for a plate.', { range: [10, 20] }),
  F('canteen_plate', 'Canteen plate', 'অফিস ক্যান্টিনের থালি', 'canteen', 60, 70, 2, 'A steel plate with five dents. Quick, hot, enough.', { hours: [[12, 15.5], [20, 23.5]], range: [40, 90] }),
  F('biryani_chicken', 'Chicken biryani', 'চিকেন বিরিয়ানি', 'biryani_shop', 150, 90, 11, 'With the potato. Without the potato it is only somebody else’s biryani.', { range: [110, 200] }),
  F('biryani_mutton', 'Mutton biryani, sitting down', 'মাটন বিরিয়ানি', 'biryani_shop', 350, 95, 14, 'A tablecloth, a finger bowl, and the good potato.', { range: [200, 575] }),
  // ---- the Coffee House (menu and prices are ours; the room is real)
  F('infusion', 'Infusion', 'ইনফিউশন', 'coffee_house', 25, 1, 3, 'Black coffee under its old name. Buys a chair for two hours.', { energy: 5, drink: true, ours: true }),
  F('coffee', 'Coffee with milk', 'কফি', 'coffee_house', 35, 5, 3, 'In a white cup that has heard everything.', { energy: 4, drink: true, ours: true }),
  F('cold_coffee', 'Cold coffee', 'কোল্ড কফি', 'coffee_house', 80, 14, 6, 'Tall glass, a straw, a small moustache.', { energy: 4, drink: true, ours: true }),
  F('pakora', 'Onion pakora', 'পেঁয়াজ পকোড়া', 'coffee_house', 70, 28, 5, 'One plate, one table, one argument.', { ours: true }),
  F('kabiraji', 'Chicken kabiraji', 'চিকেন কবিরাজি', 'coffee_house', 160, 52, 10, 'A cutlet asleep under a lace of fried egg.', { ours: true }),
  // ---- not for sale
  F('khichuri', 'Khichuri and a fried egg', 'খিচুড়ি ও ডিমভাজা', 'home', 45, 82, 9, 'Rice and dal in one pot, ghee if there is any, rain if you can get it.', { ours: true }),
  F('bhog', 'Bhog', 'ভোগ', 'pandal', 0, 70, 8, 'Khichuri, labra, chutney and payesh, on a leaf, in a row of strangers.', { ours: true, hours: [[12, 15.5]], days: [34, 36] }),
  F('naru', 'Coconut naru', 'নারকেল নাড়ু', 'visit', 0, 12, 5, 'Somebody’s grandmother made two hundred. You are expected to take four.', { ours: true, days: [37, 47] }),
  F('tubewell', 'Water from the tube-well', 'টিউবওয়েলের জল', 'tubewell', 0, 0, 1, 'Cold, tasting slightly of iron, and free.', { drink: true, ours: true }),
], { tea_small: 'tea', cha: 'tea', roll: 'egg_roll', biryani: 'biryani_chicken', pice_veg: 'veg_rice', pice_fish: 'fish_rice', public_meal: 'maa_ahar', chow: 'chowmein', singara: 'shingara', kachuri: 'kochuri' });

// The board of a pice hotel, item by item, for the serving game. The base prices follow the research (rice 20, fish 60 to 120,
// mutton 250); the small dishes are our estimates.
export const PICE_BOARD = [
  ['rice', 'ভাত', 'Rice', 20], ['dal', 'ডাল', 'Dal', 15], ['bhaja', 'আলুভাজা', 'Potato fry', 15], ['shukto', 'শুক্তো', 'Shukto', 30], ['posto', 'আলু পোস্ত', 'Aloo posto', 50], ['egg', 'ডিমের ডালনা', 'Egg curry', 30],
  ['rui', 'রুই মাছ', 'Rui', 80], ['katla', 'কাতলা', 'Katla', 90], ['parshe', 'পার্শে', 'Parshe', 100], ['chingri', 'চিংড়ি', 'Prawn', 120], ['chicken', 'মুরগি', 'Chicken', 110], ['mutton', 'পাঁঠার মাংস', 'Mutton', 250],
  ['chutney', 'চাটনি', 'Chutney', 15], ['papad', 'পাঁপড়', 'Papad', 5], ['lebu', 'লেবু', 'Extra lime', 0],
].map(([id, bn, name, price]) => ({ id, bn, name, price }));

export const PUJA_PRICE_FROM = 30;                                                   // 14 October
export const foodPrice = (f, day = 0) => (f.puja && day >= PUJA_PRICE_FROM ? f.puja : f.price);
export const foodsAt = (seller) => FOODS.filter((f) => f.where.includes(seller));
export const inHours = (rec, h) => !rec.hours || rec.hours.some(([a, b]) => h >= a && h < b);
// Is it being made at this hour? (Whether the shop is open is another question: hours.js.)
export const servedAt = (f, day, h) => inHours(f, h) && (!f.days || (day >= f.days[0] && day <= f.days[1]));
