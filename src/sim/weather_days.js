// The weather as a film script. Each day is a line of moods with the hour at which each is in full force;
// weather.js blends smoothly from one to the next. The days that were observed in 2026 (research/rhythm.json) are kept:
// showers through mid September, a depression and 74 mm on the 24th, dry heat on the 30th, showers from the 7th to the 10th,
// the monsoon leaving on 12 October, heavy rain on the evening of the 17th, the edge of a cyclone from the 27th to the 29th.

// mood: [cumulus, towers, cirrus, overcast, rain, haze, wind, lightning], each 0..1
export const MOOD = {
  clear:     [0.06, 0.00, 0.08, 0.00, 0.00, 0.18, 0.14, 0.00],
  blue:      [0.20, 0.00, 0.06, 0.00, 0.00, 0.05, 0.26, 0.00],     // the autumn sky, a few crisp clouds
  cotton:    [0.50, 0.04, 0.06, 0.00, 0.00, 0.08, 0.28, 0.00],     // sharat: white, fat, unhurried
  fair:      [0.38, 0.08, 0.12, 0.00, 0.00, 0.20, 0.22, 0.00],
  build:     [0.52, 0.42, 0.14, 0.04, 0.00, 0.24, 0.24, 0.00],     // towers going up
  towers:    [0.44, 0.88, 0.20, 0.08, 0.00, 0.22, 0.30, 0.08],
  anvil:     [0.22, 1.00, 0.34, 0.44, 0.00, 0.30, 0.50, 0.45],     // the slate quarter hour before the rain
  gust:      [0.18, 0.85, 0.20, 0.62, 0.06, 0.42, 0.86, 0.40],     // the wind that comes first
  shower:    [0.12, 0.74, 0.05, 0.66, 0.55, 0.36, 0.42, 0.34],
  burst:     [0.00, 0.90, 0.00, 0.95, 0.90, 0.60, 0.70, 0.85],
  steady:    [0.00, 0.14, 0.00, 0.96, 0.42, 0.46, 0.32, 0.06],
  drizzle:   [0.02, 0.00, 0.00, 0.88, 0.16, 0.36, 0.18, 0.00],
  sunshower: [0.42, 0.36, 0.05, 0.04, 0.30, 0.08, 0.20, 0.00],     // rain with the sun out: the fox's wedding
  overcast:  [0.05, 0.00, 0.08, 0.88, 0.00, 0.30, 0.24, 0.00],
  racing:    [0.16, 0.00, 0.00, 0.80, 0.00, 0.16, 0.60, 0.00],     // low scud on a sea wind
  broken:    [0.46, 0.12, 0.18, 0.30, 0.00, 0.16, 0.28, 0.00],
  washed:    [0.30, 0.30, 0.32, 0.02, 0.00, 0.03, 0.18, 0.00],     // after rain: glass air, far towers lit from the side
  veil:      [0.05, 0.00, 0.95, 0.16, 0.00, 0.28, 0.12, 0.00],     // a ring round the sun
  tails:     [0.10, 0.00, 0.70, 0.00, 0.00, 0.12, 0.20, 0.00],     // mare's tails
  glare:     [0.16, 0.00, 0.30, 0.00, 0.00, 0.62, 0.08, 0.00],
  haze:      [0.10, 0.00, 0.15, 0.00, 0.00, 0.74, 0.06, 0.00],
  mist:      [0.02, 0.00, 0.06, 0.00, 0.00, 0.92, 0.03, 0.00],
  night:     [0.10, 0.02, 0.10, 0.00, 0.00, 0.22, 0.10, 0.00],
  stars:     [0.02, 0.00, 0.02, 0.00, 0.00, 0.06, 0.12, 0.00],
  moon:      [0.10, 0.00, 0.30, 0.00, 0.00, 0.08, 0.10, 0.00],
  flicker:   [0.14, 0.50, 0.20, 0.00, 0.00, 0.20, 0.14, 0.35],     // silent lightning beyond the river
};
export const CHANNELS = ['cu', 'tw', 'ci', 'ov', 'rain', 'haze', 'wind', 'ltg'];

// Script: "hour mood option option; ..." with options r rain, w wind, h haze, l lightning, c cirrus, o overcast, d wind from (degrees).
// max/min in degrees C, from = where the wind comes from in degrees, hum = driest hour of the day in per cent.
export const BEFORE = { s: '0 steady r.3; 8 overcast; 16 shower r.45; 18.5 steady r.35; 22 steady r.38; 23.5 steady r.34', max: 30.2, min: 25.8, from: 160, hum: 76 };
export const DAYS = [
  { s: '1.5 steady r.36; 3.4 drizzle; 4.7 broken; 5.7 washed; 8.6 fair; 11.6 build; 14.2 towers; 15.1 anvil; 15.45 burst; 15.95 shower r.36; 16.5 washed; 17.9 washed; 19.6 moon c.16; 23 night', max: 32.4, min: 26.0, from: 165, hum: 68, say: 'Washed and bright early. Cloud towers by two, a hard shower about half past three, and gold after it.' },
  { s: '5.5 clear; 9 fair; 12 build; 15 towers; 17.4 towers h.14; 19.6 flicker; 22.4 flicker l.2', max: 33.2, min: 26.6, from: 170, hum: 66, say: 'Hot. Great white towers will stand about in the south and not come in. After dark, lightning without a sound.' },
  { s: '1 night; 4 overcast; 7 drizzle; 8.7 drizzle; 10 overcast; 11.1 steady r.38; 12.1 steady r.3; 13.4 overcast; 16.3 shower r.42 l.08; 17.2 drizzle; 18.6 broken; 21 night', max: 30.8, min: 26.3, from: 150, hum: 76, say: 'Grey from end to end, with rain about eleven and again after four. A day for indoor work and tea.' },
  { s: '1 night; 5.3 broken; 8 cotton w.42; 12.6 build w.45; 13.8 towers; 14.1 shower r.5 l.1; 14.7 washed w.4; 17.6 washed; 19 tails; 22 stars', max: 32.6, min: 26.0, from: 175, hum: 66, say: 'Wind, white clouds in a hurry, a quick wetting just after two. Be somewhere high at sunset.' },
  { s: '1 stars; 5.4 clear h.24; 8 blue w.34; 12 cotton w.46; 16.5 cotton w.42; 18 tails; 22 night', max: 33.2, min: 26.2, from: 172, hum: 62, say: 'Dry and blue, with a steady breeze out of the south. The kite men could not have ordered better.' },
  { s: '1 night; 5.5 haze; 9 glare; 12.5 build; 15 towers; 15.9 anvil; 16.25 burst; 17 shower r.4; 17.8 washed; 19.6 broken; 22 night', max: 33.6, min: 26.6, from: 165, hum: 66, say: 'A sticky morning. The four o’clock shower will be a real one, and half of Gariahat will be under your awning.' },
  { s: '1 night; 5.5 fair; 9.5 cotton; 13.2 build; 14.6 sunshower; 15.4 fair; 16.6 sunshower r.26; 17.3 washed; 20 moon; 23.5 veil', max: 32.4, min: 26.2, from: 160, hum: 68, say: 'Rain and sun together in the afternoon, twice. Any child will tell you the fox is getting married.' },
  { s: '6 veil; 10 veil h.4; 14 veil; 16 overcast w.3; 17.5 broken w.45; 19.5 overcast w.5; 22 racing w.55; 23.6 drizzle w.5', max: 33.0, min: 26.8, from: 110, hum: 70, say: 'A ring round the sun, no breeze, and your shirt stuck to your back. The depression is coming up the Bay.' },
  { s: '1.5 drizzle w.5; 3.5 racing; 7 racing; 10.2 shower r.38 l.05 w.6; 11.4 racing; 14.6 shower r.45 l.1 w.65; 15.8 racing; 18.4 drizzle w.5; 20.6 steady r.3 w.5; 22 steady r.26 w.5; 23.5 racing', max: 31.2, min: 26.7, from: 125, hum: 72, say: 'Low cloud racing in from the south-east, with a shower in every second hour.' },
  { s: '3 racing; 5 drizzle w.5; 8 overcast w.5; 11.4 steady r.34 w.55; 13 racing w.65; 15.6 steady r.36 w.6; 17.6 steady r.36 w.65; 19.4 shower r.46 w.6; 21 steady r.3 w.55; 23 steady r.34 w.55', max: 29.8, min: 26.2, from: 120, hum: 82, say: 'Rain on and off by day, and on, not off, after dark. Keep your papers high and your shoes higher.' },
  { s: '2.5 steady r.36 w.55; 4.4 burst r.5 l.3; 6.4 steady r.32 w.5; 8.4 steady r.42 w.6; 9.5 burst r.74 w.75; 11.6 burst r.7 w.7 l.5; 13 steady r.46 w.6; 15 steady r.3 w.5; 16.8 drizzle w.4; 17.7 broken; 18.5 broken; 20 overcast; 22.3 drizzle', max: 28.4, min: 25.4, from: 135, hum: 90, say: 'Deep depression. Heavy rain until the afternoon and water over the kerbs. Go by metro if you must go, and keep away from lamp posts.' },
  { s: '1 drizzle; 3 steady r.32; 5 drizzle; 7 drizzle; 9 racing; 11.1 shower r.36 l0; 12.2 broken; 14.6 washed w.35; 17.6 washed; 21 broken', max: 30.4, min: 25.6, from: 170, hum: 72, say: 'The last of it goes by noon. Blue gaps after lunch, and the whole city hung out to dry.' },
  { s: '1 night; 5.4 washed; 9 cotton; 13 cotton; 16 fair; 17.6 tails; 20 moon', max: 32.0, min: 25.8, from: 178, hum: 66, say: 'Clean air and cotton clouds. A full moon at night, with plenty of puddles for it to look into.' },
  { s: '2 moon; 5.4 blue; 10 cotton; 15 fair; 18 tails; 22 night', max: 32.6, min: 26.0, from: 180, hum: 64, say: 'Bright and dry with a light breeze. Good for shopping, or for watching other people shop.' },
  { s: '1 night; 5.4 fair; 11 cotton; 15.5 build; 17.2 towers; 18.3 anvil; 18.65 shower r.55; 19.4 drizzle r.12; 20.3 washed', max: 32.8, min: 26.2, from: 165, hum: 68, say: 'White clouds all day. A short shower a little before seven, exactly when everybody is on the way home.' },
  { s: '1 night; 5.5 haze; 9 glare; 14 glare; 17 haze; 19 haze; 23 night h.4', max: 34.0, min: 27.0, from: 190, hum: 60, say: 'Hot, white and still. Walk on the shady side.' },
  { s: '5.5 haze; 9.5 fair; 13 build; 16 fair; 17.5 tails; 22 stars', max: 34.2, min: 27.4, from: 200, hum: 58, say: 'Dry and hot, thirty-four or so. It cools down after midnight, for anyone still awake.' },
  { s: '1 stars; 5.2 blue; 9 cotton; 14 cotton; 17.4 blue; 19 stars', max: 33.0, min: 26.4, from: 200, hum: 60, say: 'The first true autumn day: deep blue, cotton clouds, and dry until night.' },
  { s: '1 stars; 5 mist h.5; 6.6 blue; 10 cotton; 15 cotton; 17.3 tails; 20 stars', max: 32.8, min: 25.9, from: 210, hum: 60, say: 'Autumn blue again. If you have a friend with a terrace, this is the day to visit.' },
  { s: '1 stars; 5.4 clear; 10 fair; 13.5 build; 15.7 towers; 16.45 sunshower r.44 l.08; 17.0 sunshower r.24; 17.6 washed; 21 night', max: 33.0, min: 26.0, from: 170, hum: 64, say: 'Fine until about four, then half an hour of golden rain with the sun behind it.' },
  { s: '1 night; 5.4 fair; 10 build; 14 towers; 16.5 anvil l.4; 18.2 towers; 19.6 flicker l.5; 22.4 flicker', max: 33.4, min: 26.4, from: 160, hum: 66, say: 'Thunder will walk round the edge of the city all evening and not come in.' },
  { s: '1.5 night; 4 overcast; 8 overcast; 12 broken; 14.6 fair; 17.6 broken; 18.9 drizzle r.24; 19.8 drizzle; 21.4 night', max: 32.1, min: 26.1, from: 155, hum: 69, say: 'Cloud in the morning, some sun after lunch, light rain at about seven.' },
  { s: '1 night; 5 overcast; 10 overcast; 12.5 broken; 15 build; 17.1 towers; 17.9 shower r.46; 19 drizzle r.2; 20.6 broken', max: 32.0, min: 26.0, from: 150, hum: 72, say: 'A dull start. Rain from about six; the office crowd will be wet and short of patience.' },
  { s: '1 night; 5.5 broken; 9 fair; 12.5 build; 15.5 towers; 17.8 anvil; 18.15 burst r.82; 19 shower r.36; 20 washed; 23 night', max: 32.4, min: 26.0, from: 155, hum: 68, say: 'Dry until six, then a proper downpour. Keep your salary in an inside pocket.' },
  { s: '1 night; 5.5 overcast; 9.2 shower r.4 l0; 10.4 broken; 13 build; 15.5 anvil; 15.85 shower r.6; 16.5 sunshower r.34; 17.2 washed; 19.5 broken; 23 night', max: 31.6, min: 25.8, from: 150, hum: 72, say: 'A shower after breakfast and another near four. When the second one ends, look east.' },
  { s: '1 night; 5 overcast; 7.6 drizzle; 9.6 drizzle; 11 overcast; 14.2 drizzle r.22; 15.2 drizzle; 16.8 overcast; 18.6 broken; 21 stars', max: 30.6, min: 25.6, from: 140, hum: 76, say: 'Grey with drizzle, clearing after dark. The sky will be clean in time for Mahalaya.' },
  { s: '3.5 stars h.16; 5.2 mist h.5 c.34; 6.6 tails; 9.5 cotton; 12.6 build; 13.8 shower r.42 l0; 14.8 broken; 16.6 washed; 18 washed; 19.6 stars', max: 32.2, min: 25.4, from: 170, hum: 68, say: 'Stars until the river turns pink. A shower at about two, then clear for the evening.' },
  { s: '1 stars; 5.4 clear; 10 cotton; 14 fair; 16.5 build; 18 tails; 21 night', max: 32.8, min: 25.5, from: 185, hum: 64, say: 'Bright and warm, with the last fat clouds of the monsoon. Dry all night for the idols.' },
  { s: '1 night; 5.4 broken d200; 8.5 fair d230; 11 cotton w.36 d300; 14 blue w.34 d340; 17.3 blue d350; 19 stars d0', max: 32.6, min: 25.2, from: 350, hum: 56, say: 'The wind goes round to the north about noon. The air dries, the shadows get edges, and that is the end of the monsoon.' },
  { s: '1 stars; 5.5 blue; 12 tails; 16 tails; 18 clear h.06; 22 stars', max: 32.4, min: 24.8, from: 345, hum: 54, say: 'Sharp, dry light, and a few mare’s tails very high up.' },
  { s: '1 stars; 5.5 clear; 10 fair; 15 cotton; 18 broken; 20.7 overcast; 21.4 drizzle r.24; 22.6 drizzle r.16; 23.7 broken', max: 32.2, min: 25.0, from: 130, hum: 62, say: 'Fair by day. A little rain after nine, hardly worth opening an umbrella for.' },
  { s: '5.5 clear; 9 blue; 13 cotton; 17 tails c.6; 21 night', max: 32.4, min: 24.8, from: 350, hum: 58, say: 'Warm and fair. Thin high cloud at sunset, so expect a red one.' },
  { s: '1 night; 5.4 mist h.42; 7 clear; 11 cotton; 15 fair; 17.2 tails; 20 night h.32', max: 32.6, min: 24.9, from: 160, hum: 60, say: 'Gold all afternoon and dry all evening. Walk while you can.' },
  { s: '1 broken; 5.4 clear h.28; 9 fair; 12 build; 14.4 towers; 16.4 anvil; 17.2 gust; 17.6 burst r.86; 19.0 burst r.68; 20.4 steady r.46; 22.2 steady r.34; 23.6 drizzle', max: 32.4, min: 25.0, from: 150, hum: 66, say: 'Bright until three, dark by five, then heavy rain until late. Shop early, cook early, stay in.' },
  { s: '1 drizzle r.1; 3.5 broken; 5.2 washed; 9 blue; 13 cotton; 17 washed; 19 stars', max: 31.6, min: 24.2, from: 340, hum: 58, say: 'Washed clean. Blue, dry and a little cooler, from the first conch to the last drum.' },
  { s: '1 night; 5.4 clear h.2; 9 blue; 14 cotton; 17 tails; 19 night h.34; 23 night h.4', max: 32.2, min: 24.3, from: 350, hum: 56, say: 'Clear. New clothes may be worn without fear.' },
  { s: '5.4 haze h.5; 8.5 clear; 13 fair; 16.5 tails; 18 clear h.34; 22 night h.46', max: 32.4, min: 24.4, from: 0, hum: 56, say: 'Warm and golden by day. At night the smoke and incense will hang in the lights; there is no wind to move them.' },
  { s: '1 mist h.6; 5.5 mist h.5; 8 clear; 12 tails; 16 tails c.84; 17.3 veil c.86 o.05 h.2; 19 moon; 22 stars', max: 32.0, min: 24.3, from: 340, hum: 56, say: 'High thin cloud all afternoon. The sunset will be long and very red, and the river will have a second one.' },
  { s: '1 stars; 5.5 clear; 10 blue; 16 clear; 18 clear h.2; 22 stars', max: 31.9, min: 24.2, from: 350, hum: 58, say: 'Clear and dry, thirty-two at most. A quiet sky for a quiet day.' },
  { s: '1 stars; 5.4 mist h.5; 8 haze h.4; 13 clear h.34; 17 haze h.5; 21 night', max: 31.8, min: 23.8, from: 355, hum: 56, say: 'Soft gold light with a little haze in it. No rain.' },
  { s: '1 stars; 4.8 mist h.7; 7 mist h.46; 9 blue; 15 clear; 17.3 tails; 21 stars', max: 31.6, min: 23.1, from: 0, hum: 54, say: 'Twenty-three degrees before dawn. People will say winter is here. It is not, but let them.' },
  { s: '1 stars; 5.4 mist h.4; 8 blue; 14 blue; 17.5 clear; 20 moon c.12', max: 31.6, min: 23.4, from: 10, hum: 54, say: 'Cloudless. The full moon will be up before the lamps are lit.' },
  { s: '1 moon c.12; 5.5 clear; 10 tails; 14 veil; 17 veil; 20 moon c.75', max: 31.4, min: 23.6, from: 45, hum: 60, say: 'High cloud spreading in from the Bay, and a ring round the moon. There is something out there.' },
  { s: '1 veil; 6 veil o.3; 10 overcast; 14 overcast w.4; 16.7 racing w.5; 17.6 drizzle r.24 w.5; 20 steady r.34 w.55 l0; 23 steady r.36 w.58 l0', max: 30.2, min: 24.4, from: 80, hum: 68, say: 'Cloud thickening all day and rain from the evening. The cyclone is going ashore far to the south.' },
  { s: '3 steady r.36 w.6 l0; 6 steady r.33 w.55 l0; 8 drizzle w.5; 10.5 racing; 14 shower r.36 w.65 l0; 15.3 racing; 18 drizzle w.55; 20 drizzle w.5; 22 racing', max: 28.2, min: 24.0, from: 100, hum: 80, say: 'The hem of the cyclone: grey, gusty, wet in patches. Hold the umbrella with both hands.' },
  { s: '1 racing; 4 drizzle w.6; 8 shower r.38 w.7 l0; 9.6 racing w.72; 12.6 steady r.34 w.7 l0; 13.8 steady r.28 w.7 l0; 15.4 racing w.7; 18.4 drizzle w.6; 19.8 drizzle w.5; 23 overcast w.4', max: 28.0, min: 23.8, from: 130, hum: 82, say: 'Rain, with gusts of thirty or forty kilometres an hour. A poor day for umbrellas and their owners.' },
  { s: '6 overcast w.35; 10 broken; 13 broken; 16.5 broken; 17.3 washed; 20 broken', max: 29.6, min: 23.4, from: 300, hum: 66, say: 'The cloud breaks up by noon. Long shafts of light through the afternoon.' },
  { s: '1 stars; 5.5 mist h.36; 8 blue; 13 clear; 17 clear h.2; 20 stars', max: 30.6, min: 22.6, from: 350, hum: 50, say: 'Clear, dry and light. The rains are over, and the sweaters are still in the trunk.' },
];

// ---------------------------------------------------------------- after the story: a year that goes on by itself
// month (1..12): usual max, min, driest-hour humidity, wind, and how often each sort of day comes
export const MONTH = {
  1: [25.8, 13.8, 46, 350, { winter: 6, fog: 3, winterRain: 0.4 }], 2: [29.2, 16.9, 42, 340, { winter: 5, spring: 3, winterRain: 0.6 }], 3: [33.5, 21.7, 40, 200, { spring: 6, glare: 3, norwester: 0.8 }],
  4: [35.5, 25.1, 50, 180, { glare: 6, norwester: 2.6, spring: 1 }], 5: [35.4, 26.5, 58, 170, { glare: 5, norwester: 3, build: 2 }], 6: [34.0, 26.8, 70, 165, { monsoon: 5, grey: 2, build: 3 }],
  7: [32.4, 26.4, 78, 160, { monsoon: 5, grey: 4, soak: 1.4 }], 8: [32.2, 26.3, 78, 155, { monsoon: 5, grey: 4, soak: 1.2 }], 9: [32.6, 26.3, 72, 160, { monsoon: 6, build: 2, grey: 2, soak: 0.7 }],
  10: [32.3, 24.4, 60, 10, { autumn: 6, monsoon: 1.5, haze: 1 }], 11: [30.2, 20.1, 50, 355, { hemanta: 7, haze: 2, winterRain: 0.3 }], 12: [26.8, 15.2, 48, 350, { winter: 7, fog: 2, winterRain: 0.2 }],
};
// {A} in a script is a shower time that is drawn for the day.
export const TEMPLATE = {
  winter: { s: ['1 stars h.4; 5.6 mist h.72; 8.5 haze h.42; 11 blue h.14; 16 clear h.3; 18 haze h.56; 22 night h.5', '1 night h.5; 5.8 mist h.6; 9 clear h.3; 13 blue h.12; 17 tails h.3; 20 night h.5'], say: ['Mist first, then clean sun. Sit in it.', 'Cool and dry. Monkey caps are out, and so are the oranges.', 'Clear, with a nip in it by nightfall.'] },
  fog: { s: ['1 mist h.8; 6 mist h1; 9.6 mist h.72; 12 haze h.4; 16 haze h.44; 19 mist h.6; 23 mist h.78'], say: ['Fog till ten. Trains will be late and nobody will hurry.', 'A white morning. The bridge will be there, but you will have to take it on trust.'], dt: -1.5 },
  winterRain: { s: ['4 veil; 8 overcast; 12.6 drizzle; 16 drizzle r.2; 18 drizzle; 21 overcast'], say: ['Cloud and a cold drizzle. Khichuri weather.'], dt: -3 },
  spring: { s: ['1 stars h.2; 6 clear h.24; 10 blue w.34 h.14; 15 clear w.4; 18 clear h.2; 21 night w.3'], say: ['A south wind in the evening. People will find reasons to be on the roof.', 'Bright, dry and restless. The kokil has started.'] },
  glare: { s: ['1 night h.3; 5.5 haze h.4; 9 glare; 14 glare h.7; 17.5 haze h.5; 21 night w.24 h.3'], say: ['White heat. Do outdoor things before nine or after five.', 'Very hot. Drink water you did not ask for.'], dt: 1.2 },
  norwester: { s: ['1 night h.3; 5.5 haze h.4; 10 glare; 14.5 build; {A-1} towers; {A-.4} anvil w.6; {A-.15} gust w1; {A} burst r.85 w.95 l1; {A+.8} shower r.4; {A+1.6} washed; 23.6 stars'], say: ['Hot until evening, then a nor’wester. Bring the clothes in when the crows go quiet.', 'Kalboishakhi likely. The wind comes first, then the dust, then everything else.'], a: [16.6, 18.8], dt: 0.6 },
  build: { s: ['1 night; 5.5 fair; 11 build; 15 towers; 17.8 towers; 20 flicker; 23 night'], say: ['Clouds that promise and do not pay.', 'Hot, with towers of cloud and no rain in them for us.'] },
  monsoon: { s: ['1 night; 5.5 broken; 9 fair; 12 build; {A-.8} towers; {A-.3} anvil; {A} burst r.84; {A+.7} shower r.38; {A+1.4} washed; 22.6 night', '1 night; 5.5 fair; 9.5 cotton; 12.4 build; {A} sunshower; {A+.8} broken; {A+2.4} shower r.45; {A+3.4} washed; 23 night'], say: ['Sun, then towers, then a shower in the afternoon. The usual arrangement.', 'Umbrella weather after lunch.', 'One hard shower, somewhere between three and five.'], a: [14, 16.6] },
  grey: { s: ['1 overcast; 6 drizzle; 8 drizzle; 10 overcast; {A} steady r.36; {A+1.6} steady r.3; {A+3} overcast; 20 drizzle; 22 overcast'], say: ['Grey, with rain that keeps changing its mind.', 'Dull and damp. Nothing will dry.'], a: [11, 14.5], dt: -1.8 },
  soak: { s: ['1 drizzle w.4; 4 steady r.42 w.5; 8 burst r.6 w.6 l.3; 11 steady r.48 w.55; 14 burst r.62 w.6 l.3; 17 steady r.4 w.5; 21 drizzle w.4'], say: ['Rain all day. The low streets will be under water by noon.'], dt: -4 },
  autumn: { s: ['1 stars; 5.4 mist h.36; 7.5 blue; 11 cotton; 15 cotton; 17.4 tails; 20 stars'], say: ['Autumn blue, cotton clouds.', 'Dry and bright, and cooler by the time you come home.'] },
  hemanta: { s: ['1 stars; 5.6 mist h.5; 8 clear h.24; 13 blue; 17 clear h.3; 19 haze h.42; 22 night h.34', '1 stars; 5.6 mist h.6; 9 haze h.36; 13 clear h.24; 17 tails h.3; 21 night h.36'], say: ['Clear, dry days and a chill at the edges.', 'Thin gold light. The nights are getting longer and nobody minds.', 'Dew on the cycle seats, blue by nine.'] },
  haze: { s: ['1 night h.4; 6 haze h.7; 11 haze h.5; 16 haze h.56; 20 night h.5'], say: ['Still and hazy. The far bank will be only a line.'] },
};

// What the sky is doing now, for the phone. By kind; picked by the hour so it does not flicker.
export const NOW = {
  clear: ['Clear', 'Not a cloud'], fair: ['White clouds', 'Fair'], cloudy: ['Broken cloud', 'More cloud than sky'], overcast: ['Overcast', 'A flat grey lid'], towers: ['Towers of cloud', 'Cloud building'],
  haze: ['Haze', 'White haze'], mist: ['Mist'], drizzle: ['Drizzle', 'Fine rain'], rain: ['Rain'], downpour: ['Heavy rain'], storm: ['Thunderstorm'], washed: ['Clear after rain'], sunshower: ['Sun and rain together'],
};
