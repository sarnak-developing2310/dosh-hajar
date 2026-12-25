// Who is in the story, how they talk, and where their day puts them. All invented; no real persons.
//
// A note for whoever writes the next line. Nobody here explains their feelings; they talk about tea, fares and spelling.
//   ma         short, practical sentences. Asks "Have you eaten?" when she means everything else. Never says she is afraid.
//   titir      exact about colour and hour, rude when moved. In the margins she is quicker than she is in the street.
//   kartik     (shown as Nibaran Pal) says little, to the clay rather than to you. Praise from him is a grunt.
//   bablu      gives percentages for everything. Nobody has ever checked them.
//   raja       talks fast, in distances and minutes. Lies cheerfully about small things, is silent about the big one.
//   nafisa     two voices: the call-centre one, and her own, which is drier and faster.
//   shibu      speaks to the tram first and to passengers second.
//   mashima    knows already. Rules are her way of being fond of you.
//   haradhan   full sentences, every comma audible. Corrects first, helps second, denies having helped.
//   farhad     answers a question with a book title, or a price that is too low.
//   bubai      a small lawyer.
const s = (name, call, bn, does, look) => ({ name, call, bn, does, look });
export const CAST = {
  arko:       s('Arko', '', 'অর্ক', ''),
  ma:         s('Ma', 'Ma', 'মা', ''),
  titir:      s('Titir', 'Titir', 'তিতির', 'Painter'),
  girl:       s('Girl with paint on her elbow', 'her', '', '', 'titir'),
  kartik:     s('Nibaran Pal', 'Nibaran-babu', 'নিবারণ পাল', 'Idol maker'),
  bablu:      s('Bablu-da', 'Bablu-da', 'বাবলুদা', 'Tea, ₹10'),
  raja:       s('Raja', 'Raja', 'রাজা', 'Roommate'),
  nafisa:     s('Nafisa', 'Nafisa', 'নাফিসা', ''),
  shibu:      s('Shibu-da', 'Shibu-da', 'শিবুদা', 'Conductor, route 5'),
  mashima:    s('Mashima', 'Mashima', 'মাসিমা', 'Landlady'),
  haradhan:   s('Haradhan-babu', 'Haradhan-babu', 'হারাধনবাবু', 'Retired proofreader'),
  bubai:      s('Bubai', 'Bubai', 'বুবাই', 'Class five'),
  farhad:     s('Farhad-chacha', 'Farhad-chacha', 'ফরহাদ চাচা', 'Old books'),
  ramdin:     s('Ramdin', 'Ramdin', 'রামদিন', 'Porter'),
  newcomer:   s('Jhumpa', 'the girl with the trunk', 'ঝুম্পা', ''),
  // the second circle
  montu:      s('Montu-da', 'Montu-da', 'মন্টুদা', 'Gyanada DTP & Xerox'),
  jagu:       s('Jagu-babu', 'Jagu-babu', 'জগুবাবু', 'Annapurna Pice Hotel'),
  bina:       s('Bina-di', 'Bina-di', 'বীণাদি', 'Nirupama Mistanna'),
  sohini:     s('Sohini', 'Sohini', 'সোহিনী', 'Team lead'),
  poltu:      s('Poltu-da', 'Poltu-da', 'পল্টুদা', 'Saha Brothers'),
  munim:      s('Munim-ji', 'Munim-ji', 'মুনিমজি', 'Lokenath Traders'),
  sharmistha: s('Sharmistha-di', 'Sharmistha-di', 'শর্মিষ্ঠাদি', 'Bubai’s mother'),
  gour:       s('Gour-da', 'Gour-da', 'গৌরদা', 'Foreman'),
  rekha:      s('Rekha-mashi', 'Rekha-mashi', 'রেখামাসি', ''),
  roy:        s('Mr Roy', 'Mr Roy', '', 'Bright Future Placement'),
  hostel:     s('Desk clerk', 'the clerk', '', 'Youth hostel'),
  teaseller:  s('Tea seller', 'the tea seller', 'চা', 'Tea, ₹10'),
  rajababa:   s('Raja’s father', 'Raja’s father', '', ''),
  // people who pass through once
  boy:        s('Boy with a receipt', 'the boy', '', '', 'student_m'),
  aunt:       s('Woman with a list', 'her', '', '', 'aunty'),
  priest:     s('Priest', 'the priest', 'পুরোহিত', '', 'priest'),
  fishman:    s('Fish seller', 'the fish seller', '', '', 'fishseller'),
  checker:    s('Ticket checker', 'the checker', '', '', 'guard'),
  oldman:     s('Old man with a radio', 'him', '', '', 'old_m'),
  dhaki:      s('Drummer', 'the drummer', 'ঢাকি', '', 'dhaki'),
  driver:     s('Driver', 'the driver', '', '', 'driver'),
};

// Where people are found without any scene. `anchor` is a named point inside the place, if the interior has one; otherwise they
// stand at its door. Hours may run past midnight. off: weekdays (0 Sunday). days: first and last day of the story they are there.
export const RESIDENTS = [
  { id: 'bablu', at: 'bablu', h: [6, 19.5], off: [0], anim: 'pour', yaw: -1.57 },
  { id: 'farhad', at: 'farhad', h: [10.5, 19.5], off: [0], anim: 'idle', yaw: 1.57 },
  { id: 'mashima', at: 'mess', anchor: 'stool', h: [6, 12], anim: 'sit' }, { id: 'mashima', at: 'mess', anchor: 'stool', h: [16, 22.8], anim: 'sit' },
  { id: 'haradhan', at: 'coffee', anchor: 'pillar', h: [13, 20], anim: 'write' },
  { id: 'raja', at: 'mess', anchor: 'roof', h: [22, 23.9], anim: 'lean' }, { id: 'raja', at: 'mess_lane', h: [6.8, 7.6], anim: 'lean', dx: -3 }, { id: 'raja', at: 'amherst', h: [15.2, 16.4], anim: 'phone' },
  { id: 'nafisa', at: 'farhad', dx: 0.4, dz: 1.6, h: [11.5, 15], off: [0, 1, 2, 3, 4, 5], anim: 'stand_hold' }, { id: 'nafisa', at: 'calls', h: [18.9, 19.45], off: [0, 6], anim: 'phone' },
  { id: 'kartik', at: 'workshop', anchor: 'idol', h: [8, 13], days: [0, 31], anim: 'paint' }, { id: 'kartik', at: 'workshop', anchor: 'idol', h: [15, 20], days: [0, 31], anim: 'paint' }, { id: 'kartik', at: 'workshop', anchor: 'idol', h: [9, 18], days: [38, 99], anim: 'sit' },
  { id: 'gour', at: 'workshop', dx: 1, dz: 3, h: [8.2, 19.8], days: [0, 31], anim: 'carry' },
  { id: 'ramdin', at: 'sealdah_por', h: [5, 12], anim: 'squat' }, { id: 'ramdin', at: 'sealdah_por', h: [16, 20.5], anim: 'lean' },
  { id: 'teaseller', at: 'sealdah_tea', h: [4.5, 11.5], anim: 'pour' }, { id: 'teaseller', at: 'sealdah_tea', h: [15, 21.5], anim: 'pour' },
  { id: 'hostel', at: 'moulali', anchor: 'desk', h: [8, 21], anim: 'write' },
  { id: 'montu', at: 'dtp', anchor: 'counter', h: [10, 20], off: [0], anim: 'type' }, { id: 'jagu', at: 'pice', anchor: 'counter', h: [9, 22.4], anim: 'write' },
  { id: 'bina', at: 'sweets', anchor: 'counter', h: [7, 13], anim: 'idle' }, { id: 'bina', at: 'sweets', anchor: 'counter', h: [16, 21.4], anim: 'idle' },
  { id: 'sohini', at: 'calls', anchor: 'desk', h: [19.4, 4.4], off: [0, 6], anim: 'type', only: true }, { id: 'poltu', at: 'gariahat', anchor: 'counter', h: [11, 21], anim: 'reach' },
  { id: 'munim', at: 'godown', anchor: 'desk', h: [10, 19.5], off: [0], anim: 'write' }, { id: 'bubai', at: 'tutor', anchor: 'desk', h: [16.8, 20.8], off: [0], anim: 'sit' }, { id: 'sharmistha', at: 'tutor', anchor: 'door_in', h: [19.2, 21], off: [0], anim: 'idle' },
  // after Dashami she can be found; before it, only missed
  { id: 'titir', at: 'workshop', dx: 1.2, dz: -1.4, h: [15, 21], days: [39, 99], anim: 'paint', if: 'met & !end_b' }, { id: 'titir', at: 'farhad', dx: 0.6, dz: -1.7, h: [11, 14], days: [39, 99], off: [0], anim: 'stand_hold', if: 'met & !end_b' },
];
