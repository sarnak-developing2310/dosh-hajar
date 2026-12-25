// What the people with the keys ask, and what your answers do. Each answer has v (-1..2). The sum becomes `warm`, how well you
// stand with them: it softens gates, late rent and deposits. No answer closes a door for ever.
// q: the question. a: [ [what you say, v, what they answer] ].
const Q = (q, ...a) => ({ q, a: a.map(([t, v, r]) => ({ t, v, r })) });

export const COMMON = {
  work: Q('“And what do you do?”', ['“I came this morning. I am looking for work, and I will take what I find.”', 2, '“Good. The ones who say they are managers never pay on time.”'], ['“I have a job. I start tomorrow.”', 1, '“Tomorrow. Everybody starts tomorrow.” But the pen moves.'], ['“I would rather not say.”', 0, '“Then I would rather not either,” and there is a silence, with a clock in it.']),
  workNow: Q('“You have work?”', ['“Yes. {job}.”', 2, '“Then you will be tired at night and quiet in the morning. Good.”'], ['“For now, yes.”', 1, '“Everything is for now.”']),
  paper: Q('“Identity? Photograph?”', ['Give the card and the photograph, with the purpose and the date written across the copy.', 2, 'The copy is read twice. “Somebody taught you well.”'], ['Give the card and the photograph.', 1, 'Both go into a tin that once held biscuits.'], ['“Is that necessary?”', -1, '“The police think so. So I think so.”']),
  money: Q('“One month in advance. And the deposit.”', ['“May I have a receipt with the date and the amount?”', 2, 'A pause, then respect. A receipt book is found, under the almanac.'], ['Count it out, note by note.', 1, 'It is counted again, faster, by a professional.'], ['“Could the deposit be a little less?”', 0, '“It could be a little more.”']),
  late: Q('“The gate shuts at {gate}. You understand?”', ['“I understand. If I am ever late, I will tell you before.”', 2, '“Before! Did you hear that?” This is said to someone upstairs.'], ['“And if a train is late?”', 1, '“Then the train may sleep outside with you.”'], ['“I am usually back by one.”', -1, 'The eyebrows go up and stay there.']),
};
export const TALK = {
  mess_amherst: { open: 'A large lady on a low stool looks at your shoes, then at your face, in that order.', set: [
    Q('“How did you find the house?”', ['“I asked at the tea stall. They said to ask for Mashima.”', 2, '“They sent you or they warned you?”'], ['“There was a paper on the lamp post.”', 1, '“Still there? I put that up in June.”'], ['“On the internet.”', 0, '“This house is not in the internet. This house is in Sitaram Ghosh Street.”']), 'work',
    Q('“You eat fish?”', ['“If there is any left when I come home, Mashima.”', 2, '“There will be. I count the pieces.”'], ['“I eat everything.”', 1, '“That is what they all say, until the bitter gourd.”'], ['“I shall eat outside.”', 0, '“Outside.” She says it the way other people say “prison”.']), 'late', 'paper'],
    yes: '“Second floor, left. The other bed is Raja’s. He is thin, but he takes up room.”' },
  mess_muktaram: { open: 'Gopal-babu looks up from a register as if you had interrupted a century.', set: ['workNow', Q('“You write poetry?”', ['“No, sir.”', 1, '“Thank God.”'], ['“A little.”', 0, '“The last one who wrote a little left without paying a lot.”'], ['“Accounts, sir. I keep accounts.”', 2, '“Accounts!” He takes off his glasses to see you better.']), 'late', 'money'], yes: '“Third cot. The trunk under it belongs to nobody. Do not open it.”' },
  pg_jadavpur: { open: 'A gate, a guava tree, and Kakima with a colander of peas. You are given a chair and some of the peas.', set: ['work', Q('“Your mother knows you are here?”', ['“She rings every night. You may speak to her if you like.”', 2, 'You have never seen anyone so pleased. “Number?”'], ['“Yes, Kakima.”', 1, '“Good. Mine never tell theirs.”'], ['“I am twenty-two.”', -1, '“And I am fifty-nine. What of it?”']), Q('“No friends at night. No smoking. No cooking in the room. You have a question?”', ['“What time is breakfast?”', 2, '“Half past eight. You will do.”'], ['“What about Puja nights?”', 1, 'She almost smiles. “At Puja even I am out.”'], ['“Is there anything one may do?”', 0, '“One may study.”']), 'late'], yes: '“The bed by the window. If the guavas fall on you, eat them.”' },
  pg_dumdum: { open: 'Mr Nandy shows you the water tank first. He is proud of the water tank.', set: ['work', Q('“You mind aeroplanes?”', ['“I like them, sir.”', 2, '“Ha! So do I. That one is late.” He has not looked at a clock.'], ['“I shall get used to them.”', 1, '“In a week you will wake up when they do not come.”'], ['“How often do they pass?”', 0, 'One passes. He waits for it to finish. “Often.”']), 'paper', 'money'], yes: '“Breakfast eight to nine. The tank is filled at six. Do not touch the tank.”' },
  pg_nagerbazar: { open: 'Mr Bhowmick is on the phone. He is on the phone the whole time.', set: ['work', 'late', 'money'], yes: 'He nods at bed number three, covers the phone, and says, “Welcome.” It is the only word you get this week.' },
  pg_bowbazar: { open: 'Three locks, a chain, and Mr Sil’s eye.', set: ['workNow', 'paper', 'money'], yes: '“Four keys. This, this, this, and this one we do not discuss.”' },
  pg_sector5: { open: 'Madhu-di has a register, two phones and a baby on her hip.', set: [Q('“Day shift, night shift?”', ['“Night, most likely.”', 2, '“Then you will never meet your room-mate. Everybody likes their room-mate that way.”'], ['“Day.”', 1, '“Lucky. You will see the sun.”'], ['“I have not found work yet.”', 0, '“Then you are paying seven thousand to look for it. Think, bhai.” She means it kindly.']), 'paper', 'money'], yes: '“Second floor. Food is kept covered till two. If the lift works, tell someone; it will make their day.”' },
  room_belgharia: { open: 'The broker walks ahead, naming things: “Wall. Window. Another wall.” The landlord comes up behind, coughing.', set: ['workNow', Q('Ghosh-jethu says, “I sleep early. You play music?”', ['“Only with earphones, Jethu.”', 2, '“What a wonderful invention,” he says, with real feeling.'], ['“Sometimes. Quietly.”', 1, '“What sort?” You tell him. He asks you to play it on Sunday.'], ['“It is a free country.”', -1, '“The country, yes.”']), 'money'], yes: 'He gives you one key, on a string, with a cork in case you drop it in the pond.' },
  flat_garia: { open: 'Mrs Lahiri has the agreement ready, eleven months, on green paper.', set: ['workNow', 'paper', Q('“Is anybody else going to live here?”', ['“My mother will visit at Puja.”', 2, '“Bring her to me. I shall give her tea and hear everything.”'], ['“No, just me.”', 1, '“It is a large flat for just me.” It is four metres by three.'], ['“Why do you ask?”', 0, '“Because it is on the form.”']), 'money'], yes: '“Sign here, here and here. The light on the stairs is everybody’s, so it is nobody’s. Buy a torch.”' },
  youth_moulali: { open: 'A desk, a bell nobody rings, a ledger as wide as a door.', set: [], yes: '“Bed seven. The locker needs your own lock. Gate shuts at eleven.” He turns the ledger round. “Name, father’s name, village.”' }, lodge_sealdah: { open: 'Haripada-babu is asleep with his eyes open. A cough brings him back.', set: [], yes: '“Two-oh-four. Hot water is a bucket, ten rupees. Checkout at noon. Noon is twelve.”' },
};
// Late with the rent: what they say as the days go by. 0: due today, 1: a few days, 2: serious, 3: the end of the road.
export const LATE = [
  ['It is the day the rent is due. Nobody says so. Everybody knows.', '“The first of your month, no?” That is all, and the tea is poured as usual.'],
  ['“I am not asking,” says {owner}. “I am only mentioning.”', 'There is a slip under your door with a sum on it, in pencil, so that it can be rubbed out.'],
  ['“My own bills do not wait, you know.” It is said to the wall beside you.', '{owner} asks whether you have eaten, and then about the rent, in the same voice. It would have been easier the other way round.'],
  ['“Take three days. Then I must give the bed to somebody.” {owner} looks as unhappy as you do.', 'Your bag has been put by the door. It has been packed neatly. That is the worst part.'],
];
// A bed by the night: on the last morning, and at noon.
export const STAY = [
  'Your bed is paid until noon. After that it belongs to somebody else’s back.',
  'Checkout is at noon. The boy with the broom has already looked in twice, to see whether there is still a person in the bed.',
  '“Until noon,” says the slip under your door. Another night means another note at the desk.',
];
export const STAY_OVER = [
  'Noon. Your time at {home} is up. The bag is lighter than when you came, or you are stronger.',
  'Noon. There are clean sheets on your bed at {home}, and they are not for you. The desk would not mind another night.',
  'You hand in the key at {home} and are wished a good journey, though you are only going as far as lunch.',
];
export const PUJA_GRACE = '“Rent, in Puja week? What do you take me for? After Lakshmi Puja, then. Go and see the lights.”';
// Knocking after the gate is shut. warm decides which list, late how often.
export const KNOCK = {
  kind: ['A light on the stairs, slippers, the bolt. “You have eaten?” is all you are asked.', 'The bolt is not even shot. Someone has left it for you, and a saucer over a glass of water.', '“Next time bring your own moon,” says the dark, and lets you in.'],
  cross: ['It takes eleven minutes. When the door opens there is a torch in your eyes and a sigh behind it.', '“Is this a house or a station?” You say sorry to the torch.', 'You are let in by a man in a vest who will bring it up at breakfast.'],
  shut: ['You knock. You ring. A dog in the lane takes your side. Nobody comes.', 'A window opens, somebody looks, the window closes. Tomorrow you will both pretend it did not happen.'],
};
// Your things, tied up
export const MOVE = ['One bag, one bundle, one bucket, one auto. The driver charges for the bucket.', 'You carry the mattress on your head like everyone else who has ever moved in this city. It is easier than it looks, and it looks very funny.', 'Everything you own takes four minutes to pack. It is a good feeling, and then it is not, and then it is again.'];
