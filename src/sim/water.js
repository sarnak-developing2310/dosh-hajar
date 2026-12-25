// Where the water stands. The spots are the ones the city itself lists or that were reported under water in 2025 and 2026
// (research/rhythm.json, waterlogging_spots); positions of named streets come from the map. cls 3 floods first and drains last.
import { waterAt, depthOf } from './weather.js';
export const SPOTS = [
  { id: 'thanthania', name: 'Thanthania', bn: 'ঠনঠনিয়া', x: 247, z: -1816, r: 190, cls: 3 },
  { id: 'amherst', name: 'Amherst Street', bn: 'আমহার্স্ট স্ট্রিট', x: 350, z: -1250, r: 230, cls: 3 },
  { id: 'sukia', name: 'Sukia Street', bn: 'সুকিয়া স্ট্রিট', x: 521, z: -2289, r: 190, cls: 3 },
  { id: 'sector5', name: 'Sector V', bn: 'সেক্টর ফাইভ', x: 6692, z: -2027, r: 420, cls: 2 },
  { id: 'college_more', name: 'College More, Sector V', bn: 'কলেজ মোড়', x: 6960, z: -1200, r: 260, cls: 2 },
  { id: 'minto', name: 'Minto Park, AJC Bose Road', bn: 'মিন্টো পার্ক', x: -915, z: 2348, r: 260, cls: 2 },
  { id: 'park_circus', name: 'Park Circus', bn: 'পার্ক সার্কাস', x: 298, z: 2104, r: 260, cls: 2 },
  { id: 'amir_ali', name: 'Syed Amir Ali Avenue', bn: 'সৈয়দ আমির আলি অ্যাভিনিউ', x: 138, z: 2848, r: 260, cls: 2 },
  { id: 'loudon', name: 'Loudon Street and Theatre Road', bn: 'লাউডন স্ট্রিট', x: -700, z: 1985, r: 240, cls: 2 },
  { id: 'elgin', name: 'Elgin Road', bn: 'এলগিন রোড', x: -1406, z: 2736, r: 200, cls: 2 },
  { id: 'bhowanipore', name: 'Justice Chandra Madhab Road, Bhowanipore', bn: 'ভবানীপুর', x: -1430, z: 3100, r: 300, cls: 2 },
  { id: 'gariahat', name: 'Gariahat', bn: 'গড়িয়াহাট', x: 123, z: 4784, r: 220, cls: 2 },
  { id: 'jadavpur', name: 'Jadavpur', bn: 'যাদবপুর', x: 689, z: 7409, r: 280, cls: 2 },
  { id: 'bijoygarh', name: 'Bijoygarh', bn: 'বিজয়গড়', x: 0, z: 7916, r: 260, cls: 2 },
  { id: 'garia', name: 'Garia', bn: 'গড়িয়া', x: 1706, z: 10886, r: 300, cls: 2 },
  { id: 'bansdroni', name: 'Bansdroni', bn: 'বাঁশদ্রোণী', x: -1239, z: 10052, r: 240, cls: 2 },
  { id: 'behala', name: 'Taratala, Diamond Harbour Road', bn: 'তারাতলা', x: -4400, z: 5900, r: 320, cls: 2 },
  { id: 'kidderpore', name: 'Kidderpore', bn: 'খিদিরপুর', x: -4050, z: 2560, r: 260, cls: 2 },
  { id: 'camac', name: 'Camac Street', bn: 'ক্যামাক স্ট্রিট', x: -1117, z: 1762, r: 200, cls: 1 },
  { id: 'bowbazar', name: 'Bowbazar', bn: 'বউবাজার', x: -247, z: -746, r: 220, cls: 1 },
  { id: 'mg_road', name: 'MG Road', bn: 'মহাত্মা গান্ধী রোড', x: -520, z: -1880, r: 220, cls: 1 },
  { id: 'central_avenue', name: 'Chittaranjan Avenue', bn: 'চিত্তরঞ্জন অ্যাভিনিউ', x: -489, z: -1515, r: 200, cls: 1 },
  { id: 'beliaghata', name: 'Beliaghata', bn: 'বেলেঘাটা', x: 3152, z: -69, r: 260, cls: 1 },
  { id: 'rashbehari', name: 'Rashbehari Avenue', bn: 'রাসবিহারী অ্যাভিনিউ', x: -654, z: 4870, r: 260, cls: 1 },
];
const w = {};
const fall = (q) => (q >= 1 ? 0 : q < 0.3 ? 1 : (1 - ((q - 0.3) / 0.7) ** 2) ** 1.5);
// Metres of standing water at a point of the street. Zero nearly everywhere, nearly always.
export function floodAt(x, z, t) {
  waterAt(t, w); let d = Math.max(0, (w.w2 - 22) * 0.0012);                    // on the worst day every kerb has a hand of water
  for (const s of SPOTS) { const q = ((x - s.x) ** 2 + (z - s.z) ** 2) / (s.r * s.r); if (q < 1) d = Math.max(d, Math.min(0.62, depthOf(w, s.cls)) * fall(Math.sqrt(q))); }
  return d;
}
export const floodSpots = (t) => { waterAt(t, w); return SPOTS.map((s) => ({ ...s, depth: Math.min(0.62, depthOf(w, s.cls)) })).filter((s) => s.depth > 0.02); };
export const depthWord = (d) => (d < 0.02 ? '' : d < 0.07 ? 'over the soles' : d < 0.16 ? 'ankle deep' : d < 0.3 ? 'half way up the shin' : d < 0.5 ? 'knee deep' : 'over the knee');
