// Where each landmark stands (metres from the origin, degrees clockwise from east) and what the suit's scanner says.
import * as A from './monuments.js';
import * as B from './bridges.js';
import * as C from './civic.js';
import * as D from './sacred.js';
import { PLANS } from './plans.js';
const on = (k, f, n, h, t) => ({ f, x: PLANS[k].x, z: PLANS[k].z, a: 0, n, h, t, plan: k });
export const PLACES = [
  { f: 'howrahBridge', x: -1758, z: -2490.5, a: 14.75, n: 'Howrah Bridge', h: 95, big: 1, t: 'Rabindra Setu, opened 1943. A cantilever truss with no nuts or bolts in the main span, only rivets.' },
  { f: 'vidyasagarSetu', x: -3732.5, z: 584, a: 40.42, n: 'Vidyasagar Setu', h: 130, big: 1, t: 'Opened 1992. India\'s longest cable-stayed bridge when built, 457 metres between pylons.' },
  { f: 'victoriaMemorial', x: -2195, z: 1954, a: 11, n: 'Victoria Memorial', h: 66, big: 1, t: 'White Makrana marble, finished 1921. The bronze Angel on the dome turns with the wind.' },
  { f: 'howrahStation', x: -2137, z: -2238.6, a: -64.9, n: 'Howrah Station', h: 40, t: 'Red brick terminus with eight square towers, opened 1905. One of the busiest stations in the world.' },
  { f: 'writersBuilding', x: -1470, z: -1202.5, a: 21, n: 'Writers\' Building', h: 32, t: 'Built in 1777 for the clerks of the East India Company. Minerva stands over the portico.' },
  { f: 'gpo', x: -1700, z: -925, a: 21, n: 'General Post Office', h: 50, t: 'White dome of 1868, on part of the site of the first Fort William.' },
  { f: 'highCourtTower', x: -2103, z: -619, a: 21, n: 'High Court', h: 60, t: 'India\'s oldest High Court. Its 1872 building follows the Cloth Hall at Ypres.' },
  { f: 'rajBhavanDome', x: -1693, z: -520, y: 18.9, a: 20, n: 'Raj Bhavan', h: 40, t: 'Governor\'s residence, completed 1803 and modelled on Kedleston Hall.' },
  { f: 'stPauls', x: -1781, z: 2034, a: 190, n: 'St Paul\'s Cathedral', h: 66, t: 'Indo-Gothic cathedral of 1847. The tower was rebuilt after the 1934 earthquake.' },
  { f: 'shaheedMinar', x: -1500, z: -23, a: 0, n: 'Shaheed Minar', h: 54, t: '48 metres tall. Egyptian base, Syrian shaft, Turkish dome.' },
  { f: 'planetarium', x: -1704, z: 1891, a: 7, n: 'Birla Planetarium', h: 38, t: 'Opened 1963 and shaped like the Buddhist stupa at Sanchi.' },
  { f: 'edenGardens', x: -2116, z: -222, a: 0, n: 'Eden Gardens', h: 78, big: 1, t: 'Cricket has been played here since 1864.' },
  { f: 'tower42', x: -1454, z: 1575, a: 16, n: 'The 42', h: 276, big: 1, t: 'The tallest building in Kolkata, about 260 metres and 65 floors.' },
  { f: 'clockTower', x: -1192, z: 330, a: 8, n: 'New Market', h: 42, t: 'The covered market of 1874. If you can name it, someone here sells it.' },
  { f: 'prinsepGhat', x: -3369, z: 680, a: 128, n: 'Prinsep Ghat', h: 18, t: 'Palladian porch of 1843, in memory of the scholar James Prinsep.' },
  { f: 'nakhoda', x: -801, z: -1663, a: 7, n: 'Nakhoda Mosque', h: 50, t: 'Red sandstone, 1926. The principal mosque of the city.' },
  { f: 'kalighat', x: -2249, z: 4688, a: -4, n: 'Kalighat Temple', h: 34, t: 'The present temple dates from 1809. The city may take its name from here.' },
  { f: 'saltLakeStadium', x: 4639, z: -714, a: 0, n: 'Salt Lake Stadium', h: 84, big: 1, t: 'Vivekananda Yuba Bharati Krirangan, home of the Kolkata derby.' },
  { f: 'scienceDome', x: 3294, z: 2619, a: 6, n: 'Science City', h: 32, t: 'Science centre by the Eastern Bypass, opened 1997.' },
  { f: 'biswaBanglaGate', x: 11093, z: -1776, a: 27, n: 'Biswa Bangla Gate', h: 62, big: 1, t: 'A ring gallery hung from two crossing arches at the entrance to New Town.' },
  { f: 'talaTank', x: 1529, z: -5248, a: 14, n: 'Tala Tank', h: 40, t: 'Riveted steel, 1911. One of the largest overhead water tanks in the world.' },
  { f: 'dakshineswar', x: -648, z: -10217, a: -6, n: 'Dakshineswar', h: 42, big: 1, t: 'Nine-spired temple founded by Rani Rashmoni in 1855, with twelve Shiva shrines on the river.' },
  { f: 'belurMath', x: -769, z: -7728, a: -17, n: 'Belur Math', h: 44, t: 'Headquarters of the Ramakrishna Mission. Its temple of 1938 blends several faiths\' forms.' },
  { f: 'ballyBridge', x: -1030, z: -10007, a: -5.33, n: 'Vivekananda Setu', h: 34, big: 1, t: 'Road and rail bridge at Bally, opened 1931.' },
  { f: 'niveditaSetu', x: -1002, z: -9960, a: -5.26, n: 'Nivedita Setu', h: 36, big: 1, t: 'Opened 2007 beside its older neighbour.' },
  on('museum', 'indianMuseum', 'Indian Museum', 24, 'Built round a great court in 1875. The oldest museum in the country.'),
  on('grand', 'grandHotel', 'The Grand', 26, 'The white hotel of Chowringhee, with an arcade over the pavement.'),
  { f: 'metropolitan', x: -1287, z: -46, a: 0, n: 'Metropolitan Building', h: 42, t: 'Once the grandest department store east of Suez, 1905.' },
  on('tipu', 'tipuMosque', 'Tipu Sultan Mosque', 24, 'Built in 1842 by the youngest son of Tipu Sultan.'),
  on('medical', 'medicalCollege', 'Medical College', 25, 'The hospital of 1852 behind its giant columns.'),
  on('presidency', 'presidency', 'Presidency', 30, 'The main building opened in 1874.'),
  on('sanskrit', 'sanskritCollege', 'Sanskrit College', 18, 'Founded in 1824, looking over College Square.'),
  on('marble', 'marblePalace', 'Marble Palace', 22, 'A private palace of 1835, named after its many marbles.'),
  on('jorasanko', 'jorasanko', 'Jorasanko Thakurbari', 17, 'The house of the Tagores.'),
  on('andrew', 'stAndrews', 'St Andrew\'s Church', 52, 'The Scottish kirk of 1818.'),
  on('john', 'stJohns', 'St John\'s Church', 54, 'The city\'s first cathedral, 1787.'),
  on('townhall', 'townHall', 'Town Hall', 25, 'Roman Doric, 1813.'),
  on('library', 'nationalLibrary', 'National Library', 20, 'Belvedere House, home of the largest library in the country.'),
  { f: 'birlaMandir', x: 98, z: 3555.3, a: -101.6, n: 'Birla Mandir', h: 52, t: 'Temple of Lakshmi and Narayan at Ballygunge.' },
  { f: 'parasnath', x: 1421, z: -3214, a: 17, n: 'Parasnath Temple', h: 28, t: 'Jain garden temple of 1867, set with mirrors and coloured glass.' },
  { f: 'skywalk', x: -2000, z: 4655, a: 0, n: 'Kalighat Skywalk', h: 12, t: 'The covered way to the temple, over Kali Temple Road.' },
];
export function buildLandmark(k) { const p = PLACES[k], m = (A[p.f] || B[p.f] || C[p.f] || D[p.f])(); if (p.s) { for (let i = 0; i < m.p.length; i++) m.p[i] *= p.s; } return m.build(); }
export const placeRot = (p) => { const a = (-p.a * Math.PI) / 180; return [0, Math.sin(a / 2), 0, Math.cos(a / 2)]; };
