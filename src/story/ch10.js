// Chapter 10: Nine Thousand Eight Hundred and Ninety-One. 22 to 28 October. Everybody gives something back.
// kettle ends the game on its own first line. "Whoever is holding the other edge of this" is why there are three endings.
export default `
== ma_leaves | Rice
: if day=38 & h in 7.5..12.8 & near(sealdah,60) & walking & ma_here
: goal See Ma off | Sealdah. The 10:40, platform four | sealdah
: open day=38 & h in 6..12.6 & ma_here
: main
: cut
: ch 10
: prio 96
@fade 1 0.4
if h<10.2
  @until 10.2
@place sealdah
@music ma 3
@loop station_hall 0.4
@cast ma sealdah 1.5 0.5 hold parcel
@fade 0 1
if sari='green'
  > She was wearing the green. A porter had already called her Didi.
elif sari='river'
  > She was wearing the river. It was half past ten in the morning, on a suburban platform, and she did not care who knew it.
elif sari='white'
  > She was wearing the white one, with a clean cheek, and her old sandals, and she had washed her cloth bag.
elif sari='bangles'
  > I could hear her before I could see her. A dozen, sky blue.
ma: Which platform?
arko: Four, Ma.
ma: I know. I was testing.
@shot two ma
> She had not let me carry the bag. She had not let me buy the ticket. She had let me stand on the side the wind was coming from.
ma: Mashima will give you posto on Sundays. Don’t say it’s good. Say, “It’s all right today.”
ma: And ring me at ten, not at eleven. At eleven I start to think.
arko: You start to think at nine.
ma.smile: At nine I’m only getting ready.
> She put the steel tiffin box into my hands. It was heavy. It had been heavy the last time, too.
arko.worried: Ma. What’s in it?
ma: Rice.
@sound train_horn
> She got in on the ladies’ side, and found a window, and told a girl to move her elbow. She didn’t wave. She pointed at my collar.
> Then the platform began to go backwards, with me on it.
@off ma
@unflag ma_here
@flag ma_gone
@wait 1
> I opened the box on the steps. I looked under the lid, and under the leaf.
> It was rice. I don’t know when I have been so pleased with a lunch.
@need hunger +45
@need mood +10
@loop off
if knows_puri & !slip_kept
  ? The slip is still in your shirt pocket: Puri, sleeper, two lower berths
  - Go in and buy them. The second week of December | cost 780
    @flag puri_tickets
    @sound printer
    > “Two lower,” I told the man. “Lower and lower.” He looked at me as if I had said a password.
    @rel ma +20
    @need mood +18
    @later ma 5h What is this. It has come on Rekha’s phone. It says two.
    @later ma 5h It says LOWER.
    @later ma 6h Rekha has had to sit down. She is all right. I am also sitting down.
  - Put it in a tin, with a ten | cost 10
    @flag puri_tin
    > I bought a steel tin with a tight lid, and put in the slip, and one ten-rupee note. It makes hardly any noise, the first one.
    @need mood +8
  - Leave it where it is
    > It had got used to being there. So had I.
elif slip_kept
  ? The slip is in your shirt pocket: Puri, sleeper, two lower berths
  - Go in and buy them. The second week of December | cost 780
    @flag puri_tickets
    @sound printer
    > “Two lower,” I told the man. “Lower and lower.” He looked at me as if I had said a password.
    @rel ma +20
    @need mood +18
    @later ma 5h So Rekha told you.
    @later ma 5h It says LOWER.
    @later ma 6h She is going to have such a tiffin tomorrow. Chillies in all three compartments.
  - Put it in a tin, with a ten | cost 10
    @flag puri_tin
    > I bought a steel tin with a tight lid, and put in the slip, and one ten-rupee note. It makes hardly any noise, the first one.
  - Leave it where it is
    > It had got used to being there. So had I.
@shot free

== ma_left_alone | On the Left
: if day=38 & h>12.8 & ma_here & walking
: main
: ch 10
: prio 97
@unflag ma_here
@flag ma_gone
@sound phone_msg
> I looked at the clock over the crossing. It was not ten to anything. She had gone.
@msg ma I am on the train. I did not ask anybody. I kept to the left.
@msg ma Mashima has a tiffin box for you. It is only rice.
@need hunger +20
@rel ma +4

== vol3_home | Volume Three
: if day in 38..44 & h in 13..20 & in.coffee & seen.two_hands
: goal Bijoya at the Coffee House | Haradhan-babu has a parcel on his table | coffee
: open day in 38..43 & h in 12..20 & seen.two_hands & !seen.vol3_home
: main
: ch 10
: prio 72
@cast haradhan me 1.5 0.2 anim sit
@shot two haradhan
@hero namaskar
> I touched his feet. He looked down at the top of my head as if there might be a misprint on it.
haradhan: Shubho Bijoya. May you be spared the passive voice. Sit.
> On the table was a parcel in brown paper. It had been tied for a long time. The string had made its own valley.
haradhan: You will oblige me by delivering this. It is volume three.
arko.surprised: Farhad-chacha’s volume three? He’s been without it since …
haradhan: 1994. I borrowed it to check one date. Then there was a comma. You know how it is.
haradhan: I enclose a list of its errors. There are forty-one. I have taken some trouble.
arko: Thirty-two years of trouble.
haradhan: One does not hurry.
> He drank the last of his infusion, and turned the cup over in the saucer, which I had never seen him do.
haradhan: I live beyond Garia, you know. One hour and fifty minutes, each way. My daughter-in-law has discovered the word “unnecessary”.
haradhan: I shall come on Tuesdays only. The other days … you will keep my chair warm. It has a short leg.
@give book_vol3
@flag chair
@rel haradhan +14
?
- “Which leg?”
  haradhan.smile: That you must find out by yourself. It is not in the errata.
- “I’m not a proofreader.”
  haradhan: No. You put in commas when you are nervous. But you have learned to write down the hour.
> He took the red pencil from behind his ear, and looked at it, and put it behind mine.
@need mood +12
@goal Take volume three home | Farhad’s stall | farhad
@shot free

== vol3_back | Thirty-two Years
: if chair & !vol3_back & near(farhad,9) & h in 10.5..19.4 & dow!=0 & walking
: main
: ch 10
: prio 74
@cast farhad farhad 0 0
arko: Shubho Bijoya, Chacha. Somebody has sent you this.
> He undid the string. He did not cut it. He took out the book, and smelled it, before he had looked at the spine.
farhad: … He used to sit there, on that stool. In 1994 he had hair.
arko: You knew who had it?
farhad: Of course I knew. If I had asked for it, he would have had to give it back. And then why would he come?
> Volume one was on the shelf, and next to it volume two, which had drunk half a monsoon and would never shut again.
> Beside that there was a gap, exactly wide enough. It had been dusted.
@sound page
farhad: There. A complete set. Do you know what that is worth?
arko: How much?
farhad: Nothing at all. Now that it is complete, how can I sell it?
@take book_vol3
@flag vol3_back
@rel farhad +16
@need mood +10
@goal off

== bablu_sign | The Sign
: if day in 38..44 & h in 6.5..19 & near(bablu,14) & dow!=0 & walking & rel.bablu>8
: main
: ch 10
: prio 70
@cast bablu bablu 0 0 anim pour
if met & !end_b
  @cast titir bablu 1.5 1.2 anim paint
  > There was a ladder against the stall, and somebody on it, with blue on her elbow.
  titir: Is it Bablu with a long u or a short u?
  bablu: Eighty percent of people don’t mind.
  titir: And you?
  bablu.shy: … Short.
  > For seventeen years he had not had a sign. He had said that people found him by the noise.
else
  > There was a new sign over the stall. For seventeen years there hadn’t been one. He used to say that people found him by the noise.
@sheet bablu_sign
bablu: It’s the B. Look at that B. You could sit down inside it.
if bablu_credit & !bablu_paid
  bablu: And you, come here.
  > He opened the notebook at my page: a hundred and ten rupees. He tore it out, quite carefully, along the fold, and lit the stove with it.
  bablu: Bijoya. Sixty percent of people pay. Today the other forty also have paid.
  @flag bablu_paid
if bablu_flask
  > He poured one for me from over his head, and then, from somewhere behind the biscuit jar, one for himself, black, from the flask. He winked.
@sound tea_high
@rel bablu +8
@need mood +9
@off titir

== frames | The Frames Come Back
: if day in 39..43 & h in 9..18 & (near(workshop,14) | in.kumartuli) & seen.empty_workshop & walking | day in 39..43 & h in 9..18 & in.kumartuli
: goal The frames are back | Kumartuli, Nibaran-babu’s workshop | workshop
: open day in 39..43 & h in 8..18 & (met | rel.kartik>8) & !seen.frames
: main
: ch 10
: prio 73
@cast kartik me 1.6 0.2 anim stand_hold
if met & !end_b
  @cast titir me 2.4 -0.8 anim lean
@shot two kartik
> There were eleven wet skeletons in the yard, bamboo and straw, with their arms out, drying. River weed on one shoulder, and a marigold.
kartik: That is Saraswati’s left side. In two weeks she will be Kali.
arko: Doesn’t she mind?
kartik: Straw has no memory. That’s why we use it.
> He was standing below the board over the door. The old one had said “Nibaran Pal, Clay Modeller”, very straight, since before I was born.
> This one was new. It was in his own hand. Every letter in it shook, from the first to the last, like a line of washing.
@sheet pal_sign
kartik: Nobody would hold the ladder. Gour went to drink tea.
if met & !end_b
  titir.sad: It’s crooked, Dadu.
  kartik: It’s wet.
  > She went and stood under it. She was there for some time, with her back to us, checking the paint.
elif met
  > He had sent a photograph of it to Ghurni. He said there had been no answer yet. He said it as though that were the answer.
kartik: Her grandmother would have straightened it.
arko: It’s all right today, Nibaran-babu.
> He looked at me through two lenses and a piece of thread, and grunted. Gour-da tells me he was there nine years before he got one of those.
@rel kartik +16
@need mood +16
@off titir
@shot free

== lakshmi | Who Is Awake?
: if day=41 & h in 17.6..23.9 & (in.mess | near(mess,40)) & walking
: goal The full moon after the Puja | Mashima has mixed the rice paste | mess
: open day=41 & h in 17..23.8 & seen.mess_first_night & !seen.lakshmi
: main
: ch 10
: prio 71
@cast mashima me 1.5 0.2 anim squat
@cast bubai me 2.0 -0.9 anim squat
@music home 3
> There was a moon like a dustbin lid at the end of the lane, and Mashima was on her knees on the stairs, with a bowl of rice paste and a rag.
mashima: Not like a duck’s! Like a lady’s. She is coming IN. Which way do your feet point, when you are coming in?
bubai: It depends who is calling me.
> Small white footprints, two to a stair, all the way up. Tonight she goes round the houses, and asks one thing at each of them: who is awake?
? They have come to the third stair
- Do the third stair yourself
  @rel mashima +8
  > I knelt down, and it groaned. “She’s heard that you are a friend,” said Mashima. I gave it the best pair of the lot.
- Write it down | if book
  @flag awake
  > “Rice paste, moonlight, third stair. 19:10.” I took off ten.
  @need mood +4
if notice_sent
  mashima: The young man came. From the Corporation. I gave him tea. I was not brave.
  arko: And?
  mashima: He put his whole weight on her, and she told him what she thought. He laughed! He’s given us a prop, and a year.
  mashima: He asked who had written the letter. He has pinned it up in his office.
  @rel haradhan +4
elif notice_help | notice_secret
  mashima: There will be somebody from the Corporation in November. … I have told the boys. Raja has offered to hold up the staircase in person.
@sound phone_ring
ma/phone: I’m awake.
arko: How did you know that we …
ma: It’s the full moon. What else would you be doing? Rekha has done her feet pointing outwards. We’ve told her that she’ll be poor.
@need mood +14
@found 97
@off all

== subir | Subir’s Cousin
: if day in 42..43 & h in 19.5..22.9 & walking & ma_gone
: main
: ch 10
: prio 76
@sound phone_ring
ma/phone: Are you free on Wednesday morning? Early.
arko: How early?
ma: The 4:20. There’s a girl from Rekha’s sister’s lane. Jhumpa. She’s got a place in a tailoring shop. She’s never been past Ranaghat.
ma: Her mother cried in our kitchen for an hour, into the rice. I told her: don’t be silly, somebody will meet her.
arko: Who?
ma: I said, Subir’s cousin.
> I had a wall to lean on, luckily.
arko: Ma. There isn’t any …
ma: There is now.
@flag cousin
@goal Meet the 4:20 | Sealdah, platform four, Wednesday. It is booked for 6:46 | sealdah
@rel ma +6

== subir_msg | Subir’s Cousin (a message)
: if day=43 & h>22.9 & !cousin
: quiet
: ch 10
: prio 30
@msg ma A girl from Rekha’s sister’s lane is coming tomorrow on the 4:20. Jhumpa. Tin trunk. Never been anywhere.
@msg ma I have told her mother that Subir’s cousin will meet her.
@msg ma That is you.
@flag cousin
@goal Meet the 4:20 | Sealdah, platform four, tomorrow. It is booked for 6:46 | sealdah

== again_0638 | 06:38
: if day=44 & h in 5..9.5 & near(sealdah,60) & walking & (cousin | day=44)
: goal Meet the 4:20 | Sealdah, platform four. It is booked for 6:46 | sealdah
: open day=44 & h<9.4 & !seen.again_0638
: main
: cut
: ch 10
: prio 98
@fade 1 0.5
if h<6.6
  @until 6.6333
@place sealdah
@music morning 3
@loop station_hall 0.45
@cast newcomer sealdah 1.6 0.5 anim stand_hold
@fade 0 1.8
@shot from sealdah 15 6.5 -7 to sealdah 10 3.2 -3 look sealdah 0 1.2 0 sec 9 fov 40 go
if h<6.8
  > I had meant to be there ten minutes before it. It was in already. It had come in early.
else
  > I was late. The train had not been.
> It had rained since before dawn. Twelve coaches emptied in a minute. Everybody knew where they were going. You could tell by the elbows.
> In the middle of it was a tin trunk, and on the tin trunk a girl with two plaits and new sandals, holding on to nothing, very tightly.
@shot two newcomer
newcomer: Sorry. Which way is out?
arko: This is out.
arko.smile: You’ve been out for some time.
newcomer.worried: I’m waiting for somebody. He’s … are you Subir’s cousin?
?
- “Yes.”
  newcomer: You don’t look like Subir.
  arko: No. It’s a small family.
- “It’s a small family.”
  newcomer.surprised: That’s what my mother said that you would say!
@cast ramdin sealdah 2.4 1.3 anim carry
ramdin: Babu. Move, or be … Oh. It’s you.
ramdin.smile: You are in the way of somebody’s trunk.
arko: You take that end. Lift with the legs.
newcomer: What do I pay him?
ramdin: First time in Kolkata? The first is free. It is a rule. I have just made it.
> We had tea in the forecourt, all three of us, in the steam. She held hers with both hands. When she had finished she looked at the cup.
teaseller: Down. Hard. It was mud on Friday.
newcomer: I can’t. It’s … it’s the first one.
if cup
  > The tea man looked at me. I have one like that on my sill. I said nothing about it. I had something in my eye. It was steam.
else
  > The tea man looked at me. I told her that she had better keep it, then. I told her that I wished I had.
newcomer: Is it far, everything?
arko: No. It’s only ten minutes. It’s always ten minutes.
arko: One thing, free. Keep your money in two places.
newcomer: I have.
arko: Not those two places.
> She put her hand to her blouse, and then to her sandal, and went red to the ears.
if end_c
  newcomer: And I’ve got two books to sell. On hygiene.
  arko: College Street. Ask for Farhad. He buys anything. It’s a kind of illness.
  @flag jhumpa_books
if umbrella_sky
  > It was still raining. I put up my father’s umbrella for her. She was half across the road before she looked up.
  > There she stopped, and the bus had to wait.
elif has.umbrella
  > It was still raining. I put up my father’s umbrella, and held it a little to the left.
@found 109
@rel newcomer +20
@need mood +18
@loop off
@off all
@goal off
@shot free

== wet_book | Two Days of Rain
: if day in 43..44 & h in 11..19.4 & near(farhad,9) & (end_a | end_b | (!end_c & !end_a & !end_b)) & walking & dow!=0
: goal Farhad-chacha is asking for you | The stall, before he shuts | farhad
: open day in 43..44 & h in 10.5..19.4 & !book_home & (end_a | end_b)
: main
: ch 10
: prio 77
@cast farhad farhad 0 0
farhad: They say on the radio, two days. Everything is going under the plastic. This, I do not put under plastic.
> He put it into my hands: two hundred and eighty pages, tied up in a gas bill.
farhad: Take it home. Keep it dry. And tell whoever wants to know that tamarind paste does not like steam.
arko: Steam?
farhad: I have said nothing. I am a man covering up some dictionaries.
@flag book_home
@goal Put the kettle on | At home, tonight, while it rains | mess

== third_hand | 109
: if day=44 & h in 11.5..19.4 & near(farhad,9) & end_c & walking
: goal Look in at the stall | Farhad’s. He is covering the shelves | farhad
: open day=44 & h in 11..19.4 & end_c
: main
: cut
: ch 10
: prio 94
@fade 1 0.4
@bars
@cast farhad farhad 0 0
if met & !late_start
  @cast titir farhad 0.8 -1.5 anim stand_hold
@loop rain_tin 0.6
@music book 3
@fade 0 1
farhad: Somebody has been writing in your book.
if met & !late_start
  titir: I didn’t. I thought it was you.
> It lay open on Law. Black ink, and blue pencil, and mine. And under them, in green ball-point, big round letters, sitting up very straight.
@sheet page_109
> I read it. I read it again. I was obliged to look at the tram for a while.
@found 109
if met & !late_start
  titir.smile: A man who said he was somebody’s cousin.
  arko: It’s a small family.
  titir: … Under there is some space.
  > She wrote it, in blue, quickly, lifting the pencil before the end of the word: “109 counts. You wrote the hour. Fine.”
else
  farhad: She sold me two books on hygiene. Then she saw it. She stood there till her tea was cold.
  > There was a space under it. I sharpened the pencil that I’d been given at the ghat. “109 counts,” I wrote. “You wrote the hour. Fine.”
arko: What about the last page?
farhad: Stuck.
if met & !late_start
  titir: Do you want to know?
  > The rain was coming down on the plastic. I thought about it. She is somebody who lets you think.
  arko: … Let them find it. There has to be something at the end.
> Farhad-chacha put it back, between “Elements of Boiler Inspection” and the timetable for 1987.
> He pushed it in with one finger, till it was level with the rest.
@sound put_down
@music credits 5
> Then he pulled down the shutter, all but the height of a book, and sat on his stool, and pushed his spectacles up on his forehead.
farhad: So. What did you see today?
? 
- “Nothing much. A train came in early.”
  @flag ended c
@fade 1 2.5
@card দশ হাজার | Dosh Hajar | {left} to go
@off all
@bars off
@emit story:end c
@fade 0 2
@loop off
@shot free

== kettle | The Other Edge
: if day in 43..60 & h in 17.5..23.9 & roof & (in.mess | near(mess,30) | seen.wet_book) & book_home & (day>43 | seen.again_0638) & walking & !ended
: goal Put the kettle on | At home, tonight, while it rains | mess
: open day in 44..60 & h in 17..23.8 & book_home & !ended
: main
: cut
: ch 10
: prio 98
@fade 1 0.8
@bars
@music book 4
@loop rain_window 0.8
if end_a
  @cast titir me 1.3 0.3 anim sit
@fade 0 1.6
if umbrella_sky
  > My father’s umbrella was open on the stairs, drying, upside down, with an evening in it.
> The rain had been coming in off the sea for two days. I put the kettle on. There were two cups on the shelf, and one clay one on the sill.
if end_b
  @goto apart
if home.mess
  > Mashima had put out three plates, and gone to bed at nine o’clock, very loudly.
titir: You hold it. My hands are … You hold it.
> We held the last two pages over the spout, she one edge and I the other. For a while nothing happened. Then it let go, all at once.
> It was like somebody who has only been waiting to be asked.
@sheet last_page
> Black ink. The small upright hand, with the khanda-ta that takes too long.
> Neither of us said anything. I looked at my thumb, on my side of the paper. I looked at hers.
titir: That’s cheating. She’s cheating! It’s not a thing. It’s not even a place!
arko: It’s got no hour, either.
> She looked round for the pencil. It was in her hair.
titir: What have you got?
arko: {baba}.
titir.smile: Take off ten.
> She wrote it in. There was nothing else left to write on that page. The kettle had boiled dry. We went on holding the paper by its edges.
> Rain on the roof, rain in the drain. Somewhere below us the bucket had begun again, on its one note.
@music credits 5
titir: So.
arko: So?
titir: What did you see today?
?
- “Nothing much. A train came in early.”
  @flag ended a
@goto close
@label apart
> The phone stood against the sugar tin. In it was my mother’s kitchen, sideways, and somebody with blue on her elbow, eating.
titir/phone: She has given me rice three times. When I say no, she says “no” is not a food. … Is it open?
> I held the last two pages over the spout. For a while nothing happened. Then it let go, like somebody who has only been waiting to be asked.
@sheet last_page
titir/phone: Read it. Do the voice.
arko: I never heard the voice.
titir/phone: Short. As if she’s paying by the word.
arko: “Whoever is holding the other edge of this.”
arko: “If nobody is, stick it down again, and go out.”
> There was a noise on the line. It may have been the rain. It was the same rain, at her end, an hour older.
titir.sad/phone: … And is anybody?
arko: Mashima’s asleep. There’s the lizard.
titir.smile/phone: Then you know what to do. With tamarind. Not with that white stuff.
arko: Till when?
titir/phone: Saraswati Puja. February. How many Saturdays is that? … Ask the little boy.
> I stirred the paste in the clay cup. I stuck it down, quite straight, as it had been. It is not an accident. Anyone can see that.
"Ma, a long way from the phone": Has he eaten?
titir/phone: Your mother wants to know if … No. I’ll ask it myself.
@music credits 5
titir/phone: So. What did you see today?
?
- “Nothing much. A train came in early.”
  @flag ended b
@label close
@fade 1 2.5
@card দশ হাজার | Dosh Hajar | {left} to go
@off all
@bars off
@emit story:end kettle
@fade 0 2
@loop off
@shot free

== wet_book_raja | One More Delivery
: if day in 44..60 & (h>19.4 | dow=0 | day>44) & h in 8..23.5 & (end_a | end_b) & !book_home & walking & !ended
: main
: ch 10
: prio 76
@cast raja me 1.5 0.2 anim give
raja: From the man who covers up dictionaries. He says it’s to be kept dry, and that he has said nothing about steam.
> Two hundred and eighty pages, tied up in a gas bill. Raja had put it inside his own shirt.
raja: Four point eight or not, brother. That is how you carry a thing.
@flag book_home
@goal Put the kettle on | At home, tonight | mess
@off raja

== quiet_end | What Did You See
: if day>43 & h in 19.8..23.6 & !ended & !met & walking & (seen.again_0638 | day>44 | h>21)
: main
: cut
: ch 10
: prio 97
@fade 1 0.8
@music ma 3
@loop rain_window 0.7
@fade 0 1.5
> It had rained for two days. I was sitting by the window. I had put a bucket under the place, and the bucket had a note of its own.
@sound phone_ring
ma/phone: Have you eaten?
arko: Yes, Ma.
ma: What?
arko: Rice.
ma: … Good.
if !seen.khichuri
  > Usually she stops there. I could hear her not stopping.
ma: And what did you see today?
> It is not an easy question. You have to go right back to the beginning, and even then you don’t know where to start.
?
- “Nothing much. A train came in early.”
  @flag ended d
@music credits 5
@fade 1 2.5
@card দশ হাজার | Dosh Hajar | {?book:9,891 to go~Ten thousand to go}
@emit story:end d
@fade 0 2
@loop off
@shot free
`;
