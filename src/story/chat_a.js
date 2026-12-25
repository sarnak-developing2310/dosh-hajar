// Small talk with the four he meets out in the city: Bablu-da, Raja, Nafisa, Shibu-da. Short scenes first, then single lines.
// Scenes come round again after some days; single lines come round only when all the others have been said.
export const SCENES_A = `
== t_bablu_match | Hilsa or Prawn?
: on talk:bablu
: if dow in 5..6 & rel.bablu>3 & seen.bablu_first
: again 12
: prio 8
bablu: Quickly. Hilsa or prawn?
> Half of the bench wore red and gold, and half of it green and maroon. Everybody had stopped chewing.
?
- “Hilsa.”
  bablu.grin: Fifty percent of these people have just adopted you. The other fifty will now give you wrong directions.
- “Prawn.”
  bablu.grin: Then you sit on the left. Don’t lean back. Behind you is enemy country.
- “I’m from Krishnanagar. We have sweets.”
  > There was a silence. An old clerk moved up, and made room for me, as one does for the sick.
@rel bablu +2
@need mood +3

== t_bablu_shoes | The Science of Shoes
: on talk:bablu
: if rel.bablu>6 & h in 8.5..18 & dow in 1..5
: again 8
: prio 7
bablu: Don’t look up. Brown sandals, left one mended. What is he?
?
- “A clerk?”
  bablu: Which floor?
  arko: Second?
  bablu.grin: Third! But he walks like second. You are improving. Forty percent.
- “A teacher.”
  bablu.surprised: … Eighty percent! How?
  arko: There’s chalk on the strap.
  bablu: Seventeen years I’ve been doing this, and nobody ever told me to look at the STRAP.
- “A man with one mended sandal.”
  bablu: You’ll never be rich. But you’ll never be sued.
@rel bablu +2
@need mood +2

== t_bablu_tram | What Will I Set My Watch By?
: on talk:bablu
: if day in 14..30 & rel.bablu>8
: prio 9
bablu: They’ve given some company ten weeks to find out if anybody uses the trams.
arko: Do you?
bablu: Me? Never. Ninety percent of Kolkata loves the tram, and takes the bus.
bablu: But the 6:12 goes down there every morning, ting, ting, and I put on the second kettle. If it stops, what do I do? Boil by guesswork?
> He looked across at the rails for some time, with the pan in his hand.
bablu: You can’t love a thing only when it’s going past. … That’s two teas, brother, twenty.
@rel bablu +2

== t_raja_map | The Shortest Way
: on talk:raja
: if seen.raja_meets & rel.raja>5
: again 7
: prio 7
raja: Test me. Any two places.
?
- “Hatibagan to Park Circus.”
  raja: Nineteen minutes. Behind the cinema, through a wedding, left at the man who sells keys. If there’s no wedding, twenty-four.
- “Here to Sector V.”
  raja: In the morning, thirty-five. At six in the evening nobody has ever arrived. They’ve all just stopped, and started families.
- “Kolkata to Krishnanagar.”
  raja: … Two and a half hours by train. Longer, if you are going back with nothing to say.
  > He looked at his tyre while he said it.
@rel raja +2
@need mood +2

== t_raja_onion | Economics
: on talk:raja
: if seen.raja_meets & day in 14..30
: prio 8
raja: You know what an onion costs?
arko: Forty.
raja: You know what the biryani shop has done? They’ve put it in SMALLER. The same onion! They only cut it smaller!
raja: I’ve seen it, bro. I’ve looked into those boxes. A man’s whole evening, and somebody has taken out the onion.
arko: You look into the boxes?
raja: Only with love.
@rel raja +2
@need mood +2

== t_raja_roof | The Small Tank
: on talk:raja
: if home.mess_amherst & h in 21.5..24 & rel.raja>12
: again 9
: prio 9
raja: From here you can see three pandals, eleven water tanks, and my whole future.
arko: Which one is the future?
raja: The small tank.
> We looked at the small tank. After some time somebody’s pump came on, and it began to fill.
raja.smile: See? See?
@rel raja +3
@need mood +4

== t_nafisa_bones | Twenty-Seven
: on talk:nafisa
: if seen.save_books & rel.nafisa>8
: again 7
: prio 7
nafisa: Give me your hand. No, I’m not being friendly. It’s chapter nine.
> She went along the fingers with the end of a pen, under her breath, like somebody counting stairs in the dark.
nafisa: Twenty-seven. And people use it to scroll.
?
- “Which one is this?”
  nafisa: That’s ink.
- “What’s this one for?”
  nafisa.smile: That one is so that you can turn a key. Monkeys can’t. That is why they come in at the window.
- “Can I have it back?”
  nafisa: In a moment. I’ve lost my place.
@rel nafisa +3
@need mood +2

== t_nafisa_voice | How May I Help You
: on talk:nafisa
: if seen.save_books & h in 18.8..19.5
: again 6
: prio 8
nafisa/phone: Good morning, thank you for calling, this is Nancy, how may I make your day better?
arko: It’s seven in the evening, and you’re Nafisa.
nafisa: I’m warming up. Nancy starts at half past seven. She’s nicer than I am. She’s never tired. I can’t stand her.
?
- “Does Nancy eat?”
  nafisa: Nancy has “a quick bite”. I have two egg rolls.
- “What’s her surname?”
  nafisa.surprised: Nobody has ever asked! … Biswas. There. You’re related.
@rel nafisa +3
@need mood +2

== t_shibu_feasible | Feasible
: on talk:shibu
: if day in 14..33 & rel.shibu>4
: prio 9
shibu: They have given a company ten weeks to find out if she is feasible.
arko: What does it mean, exactly?
shibu: I looked it up. “Capable of being done.”
> He pulled the cord, twice, gently, and sixteen tonnes of tram went round the corner at Hatibagan.
shibu: Since 1902.
@rel shibu +3
@need mood +2

== t_shibu_sundays | Practising
: on talk:shibu
: if rel.shibu>10
: again 10
: prio 7
shibu: On my day off I ride in her. As a passenger. I’m practising.
arko: Is it difficult?
shibu.sad: It’s the hands. I never know what to do with my hands.
?
- “You could read.”
  shibu: I tried. I got to the end of the line, and I’d been reading the same stop for an hour.
- “You could give up your seat to somebody.”
  > He thought about it all the way from Hedua to the college.
  shibu.smile: Yes. That would do it.
@rel shibu +3
`;

export const LINES_A = `
# ------------------------------------------------------------------ Bablu-da. Percentages. Nobody has ever checked them.
* who=bablu h=6..19.5
Small, big, or black? Seventy percent say small, and then look at the big one.
Tea is four minutes. If a man has only got two, I give him three.
Ninety percent of shoes will tell you the department. Yours say: waiting room.
The one who stirs the longest takes the least sugar. It’s psychology.
That is Accounts. They come down one at a time, so nobody can say they came together.
There’s a man opposite who puts lemon grass in it. I have nothing against him. Nobody has.
Six years here. I’ve seen forty people promoted off this bench. They still come back and sit on the same nail.
You’re looking at my signboard. It isn’t empty. It’s thinking.
Sixty percent come for the tea. The rest come because they’ve just been shouted at.
Drink, then talk. Hot tea and a cold sentence don’t go together.
* who=bablu h=6..9
First kettle. The first kettle is for the drivers. They don’t talk till the second.
Bouni is done. First customer was a bald man with exact change. It’ll be a good day, eighty percent.
* who=bablu h=16.5..19.5
Five o’clock. In four minutes that door will open, and two hundred men will come out and discuss the other fifty.
After six the milk gets tired. So do I. Take it black.
* who=bablu h=6..19.5 if=rain>0.2
Rain! Forty percent more tea. One hundred percent more philosophy.
Come under, come under. There’s room for six, and we are nine, so it’s warm.
Hold your umbrella OUTSIDE, brother! You’re making my tea bigger!
* who=bablu h=6..19.5 day=11..13
The water came up to here. I served standing on a crate. It was the best day’s conversation since the World Cup.
* who=bablu h=9..18 day=20..23
On the seventh everyone pays. On the eighth everybody says “write it down”. In between there is one beautiful evening.
* who=bablu h=6..19.5 day=8..30
Onions are forty, so the toast has gone quiet.
Our para’s Puja has a committee of forty. Thirty-eight are vice-presidents.
* who=bablu h=6..19.5 day=24..26
On Saturday I open at four. People who have been crying need sugar.
* who=bablu h=6..19.5 day=28..32
From tomorrow the big offices are empty. You can hear the files breathing.
* who=bablu h=6..14 day=38..41
Shubho Bijoya! Sit! Today it’s free, for a hundred percent of people. Till ten o’clock.
* who=bablu h=6..19.5 if=bablu_flask
What, that? That’s water. It’s black water. It’s for the plants.
If anybody asks what’s in the flask, it’s medicine. Which it is.
* who=bablu h=6..19.5 if=seen.bablu_sign day=38..99
You see it? You can read it from the other side of the road! I’ve been over there eleven times to check.
Ninety percent look at the kettle. Ten percent look at the bird. Those are the ones I give a biscuit.

# ------------------------------------------------------------------ Raja. Distances and minutes.
* who=raja
Eleven lifts today, bro. Four of them worked.
Ask me the shortest way to anywhere. Go on. … It’s through a hospital. It’s always through a hospital.
In Salt Lake the houses are numbered like a phone book that has been dropped.
There’s a dog in Beliaghata who knows my bell. He waits, he runs, he wins. We both need it.
In the rain they order fritters. In the sun they order ice cream. In love they order two spoons.
A lady gave me a glass of water today. On the seventh floor. I’d have carried the whole building up for her.
Nobody’s from Kolkata, bro. They’ve only been here longer.
My cycle has a new noise. I’m calling it “Friday”.
I don’t follow a team. I support whoever’s losing. It’s a full-time job.
He wrote, “Leave it with the guard.” The guard wrote, “Leave it with the other guard.”
* who=raja h=21.5..24
Listen. … That’s the last tram going to bed.
My legs are still going. Lie down, legs. We’re home.
Down there it’s all horns, and up here it’s all pressure cookers. Same people.
* who=raja h=6.5..8
Bath queue. I’m third. Bikash is in there, singing. That’s nine minutes, he does all the verses.
* who=raja if=rain>0.2
Bro, I’m not wet. This is just what I look like now.
* who=raja day=20..33
Ninety kilometres, and eighty-nine of them were shoes. The whole city is buying SHOES.
On Ashtami I’ll do seventy deliveries. She’s got ten hands, and she’s never had to find Block HB.
* who=raja day=11..13
I did College Street on foot, with the cycle on my head. A policeman saluted. I think that he was only shading his eyes.
* who=raja if=seen.maddox
He rings me now and asks, “How many today?” I tell him. He says, “Hm.” Bro, it’s the best “Hm” I’ve ever had.
Who has the rest? I say it to myself at every signal. Who has the REST!

# ------------------------------------------------------------------ Nafisa. Two voices.
* who=nafisa
Thank you for holding. … Sorry. I’ve been awake since yesterday.
Ask me where the spleen is. … No, don’t.
My uncle thinks the headset is for music. He asked me to find him an old song.
In Leeds it’s raining. In Beliaghata it’s raining. We are one people.
People are very polite to a voice. It’s when you’ve got a face that it starts.
I’ve been called Nancy, Natasha, and “darling, can I speak to a man”.
He sells books and doesn’t want anybody to buy them. It’s not a shop, it’s an orphanage.
I like the dead ones best. In the book, I mean. They keep still.
* who=nafisa h=18.5..20
Half past seven to half past four. The driver of the cab sings. We’ve given him four stars, out of mercy.
If you ring tonight about a broken kettle, be kind. It might be me.
* who=nafisa h=11..15.5
Saturday. My uncle sleeps on Law, I sit on Medicine, and nobody buys Poetry.
* who=nafisa if=seen.nafisa_fish
I went past a butcher’s today with both eyes open. He waved. We’re making progress.
* who=nafisa if=seen.maddox
I’ve sent the form. Now I have a stomach ache in the correct quadrant.
* who=nafisa day=22..33
Everybody at work has asked for Ashtami off. In Leeds they’ve no idea what’s about to happen to them.

# ------------------------------------------------------------------ Shibu-da. To the tram first, then to you.
* who=shibu
Slowly, slowly, old lady. … Not you. Her.
Left hand on the bar. She doesn’t throw people. But she does shrug.
Six rupees. It’s been more or less six rupees since I had hair.
At that bend she sings. They came to oil it once. I gave them tea, and they went away.
Twice on the cord is go, once is stop. Three times is when I see somebody I know.
She has never been late. It’s the city that’s early.
Sit on the left. On the left you see people. On the right you only see shops.
Fourteen months. Then I hand in the bag. It’s left a mark on this shoulder, like a strap on a bullock.
A motorcycle has parked on her rail. We’ll wait. She’s very good at it.
People get down while she’s moving. I say, I too would like to, but I’ve got the change.
* who=shibu h=5.5..8
First car. Newspapers, milk, and one lady with a clarinet. Every day the clarinet.
* who=shibu h=18..21.5
In the evening nobody tells you where they’re going. They hold out the money, and look out of the window.
* who=shibu if=rain>0.2
Windows down, please, windows down! … Leave that one. That one has not shut since 1990.
* who=shibu if=flood>0.1
When the water comes over the rail she stops. She isn’t frightened. She’s only polite.
* who=shibu day=8..32
Onions, shoes, onions, shoes. That’s all they’re carrying. One day somebody will put a shoe in the dal.
* who=shibu day=33..36
At night we’re standing still, from the crowds. A child asked me if I was part of the pandal. I said yes.
* who=shibu day=35..37
On Dashami we stop in the afternoon. The goddess has right of way. She’s the only one who ever asked for it.
* who=shibu if=seen.tram5
You wrote something on that ticket, once. I saw you. I didn’t punch it.
`;
