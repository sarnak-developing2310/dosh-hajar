// Ma rings every evening when her kitchen is done, some time after half past eight. One call for every day until she comes,
// and a few that jump the queue (a first job, a first bed, no money, too many missed calls). `on ring:ma` is when he rings her.
// She works in the kitchen of a primary school: a hundred and eighty children, eighteen kilos of rice, six handfuls of salt.
// She never says that she misses him. She reports the cat.
export default `
== call_0 | A Small Family
: on call:ma
: if day=0
: prio 60
@hero phone
ma/phone: Have you reached?
arko: I reached at half past six in the morning, Ma.
ma: I know. I’m asking whether you are still there.
ma: Did Subir’s cousin come?
? There is no cousin. There never was. You made him up on Thursday, over the dal
- “Yes. He was on the platform.”
  @flag lied_cousin
  ma: Good. What is his name?
  arko.worried: His … Subir.
  ma: Subir’s cousin is also Subir.
  arko: It’s a small family.
  ma: Hm. Give him my blessings.
- “There isn’t a cousin, Ma.”
  @flag truth_cousin
  @rel ma +6
  ma: I know. Subir’s mother buys fish where I buy fish.
  arko.surprised: You knew? And you let me go?
  ma: You had already packed the bag.
- “Ma? The line is bad.”
  @flag dodged
  ma: The line is very good. I can hear you thinking.
ma: Have you eaten?
arko: Yes.
ma: What?
if hunger>60
  arko: Rice, dal, and something fried. I didn’t ask it its name.
  ma: Good. Never ask.
else
  arko: Tea. And a biscuit.
  ma: That is not a food.
ma: Sleep. Put the money under your head, and your head on top of it.

== call_1 | Somebody Is Taking Photographs
: on call:ma
: if day=1
: prio 50
@hero phone
ma/phone: Is there lightning where you are?
arko: Yes. It isn’t making any noise.
ma: Here also. Somebody is taking photographs.
arko: Have you eaten?
ma: Don’t you start.
ma: I cooked for two. I stood there with the big spoon, and I had cooked for two. The cat had your fish.
arko: Which piece?
ma: The good piece. He didn’t even say thank you. He is just like you.

== call_2 | Don’t Tell Me the Number
: on call:ma
: if day=2
: prio 50
@hero phone
ma/phone: Don’t tell me how much is left. Tell me if you have eaten.
?
- “I’ve eaten.”
  ma: Who saw you?
  arko: What do you mean, who saw me?
  ma: If nobody saw you it was not a meal. It was a snack.
- “There is {cash} left.”
  > There was a silence, with a tap in it.
  ma: I told you not to tell me. … Is that with the fifties?
  arko: With the fifties.
  ma: Then it’s all right. Now I didn’t hear it.
ma: Rekha’s nephew went to Bangalore. He writes to her every week what he has spent. She has got blood pressure from it.
ma: You need not write. Only don’t skip lunch to impress me. I can’t see you.

== call_3 | The Big Ladle
: on call:ma
: if day=3
: prio 50
@hero phone
ma/phone: We did the puja in the kitchen today. For the tools. I put vermilion on the big ladle.
arko: What did it look like?
ma: Like a ladle at a wedding. The headmaster touched his forehead to the rice boiler.
if job
  ma: And your tools? What do they give you to work with?
  arko: My hands, mostly.
  ma: Then wash them, put a flower on them, and don’t do anything with them till tomorrow.
else
  ma: Has the god of tools found you any work yet?
  arko: He’s looking, Ma.
  ma: Remind him. He is a craftsman, they never come when they say.
ma: I’ve oiled your father’s bicycle. Nobody rides it. But it should not have to go through today without oil.

== call_4 | Glass on the Thread
: on call:ma
: if day=4
: prio 50
@hero phone
if flew
  ma/phone: Did you go up on a roof?
  arko: Yes.
  ma: Did you cut anybody?
  arko: {?kite_won:One. A black one with a moon on it. He was sixty-four.~No. He cut us.}
else
  ma/phone: Were there kites?
  arko: On every wire. Like washing that has given up.
ma: Your father cut his hand on the thread every year. Every year! He never cut one other kite. Eleven years I bandaged that finger.
arko: Which finger?
ma: This one.
> She was holding it up, in the kitchen, in Krishnanagar. I could tell.

== call_5 | Nobody Famous
: on call:ma
: if day=5
: prio 50
@hero phone
ma/phone: Rekha wants to know if you have seen anybody famous.
arko: I saw a man asleep on a heap of roses.
ma: Who is he?
arko: Nobody. He’s from the flower market.
ma: Then why are you telling me?
arko: He was asleep, Ma. On roses. With his mouth open.
> There was a pause. I could hear her not hanging up.
ma: What colour?

== call_6 | Sunday
: on call:ma
: if day=6
: prio 50
@hero phone
ma/phone: Have you washed your shirts?
arko: Which one?
ma: He says, which one. You have two! Wear one and wash one, how can a person get lost in that?
if home | stay
  ma: Where do you dry them?
  arko: On the roof. There’s a queue.
  ma: Hang them by the bottom. If you hang them by the shoulders you’ll look as if somebody is carrying you.
else
  ma: Where do you dry them?
  arko: On me.
  ma: … Find a room, Arko.
ma: It rained here with the sun out. Two times. I said to the cat, somebody is getting married, and nobody has told us.

== call_7 | A Ring, Close In
: on call:ma
: if day=7
: prio 50
@hero phone
ma/phone: Did you see the ring round the sun?
arko: Somebody showed me. An umbrella man.
ma: Was it far out, or close in?
arko: Is there a difference?
ma: Far out, a little rain. Close in, tie the goat to the bed. My grandmother used to say it.
arko: Close in, I think.
ma: Then buy puffed rice, and candles. Don’t laugh. She was never wrong. She was wrong about people, but not about water.
@flag ma_rain

== call_8 | Is There a Chair?
: on call:ma
: if day=8
: prio 50
@hero phone
if job
  ma/phone: At this work. Is there a fan?
  arko: There’s a fan.
  ma: Is there a chair?
  arko: … There’s a fan, Ma.
  ma: Hm. Ask about the chair after one month. Not before. Before one month it’s cheek.
  if job.tea | job.rider
    arko: It’s mostly outdoors.
    ma: Then ask about the month.
else
  ma/phone: Did anybody give you work today?
  arko: Somebody gave me a form.
  ma: Did he want money for it?
  arko: How did you know?
  ma: Nobody who has work to give sells the paper.
ma: Rekha has got a chair now. She got it for her knees. She never sits on it. She puts the onions on it.

== call_9 | A Minute of Rain
: on call:ma
: if day=9
: prio 50
@hero phone
ma/phone: Listen.
@sound rain_tin 0.8
> She had gone out into the yard, and was holding the telephone up to the tin roof.
> We listened to it. I don’t know how long. It was a hundred and two kilometres away, and I could have told you which sheet it was falling on.
ma: Did you hear?
arko: The loose one is still loose.
ma: I know. I’ll have it done. Your father always said, on Sunday.
ma: Is it raining on you?
arko: Not on me. Next to me.

== call_10 | The Thin One
: on call:ma
: if day=10
: prio 60
@hero phone
ma/phone: They are showing College Street on the television. There’s a man in the water with books on his head. Is that you?
arko: Which one?
ma: The thin one.
arko: Ma, there are about four hundred thin ones.
ma: Are you dry?
arko: Nearly.
if awning='lent'
  ma: What do you mean, nearly? Where is your father’s umbrella?
  ?
  - “I lent it to somebody.”
    ma: To whom?
    arko: I don’t know. She had a crown.
    > I heard her put something down.
    ma: Is it a wedding?
    arko: No, Ma. It was in newspaper.
    ma: … It opens late, that third rib. Did you tell her?
    arko: I told her.
    @rel ma +5
  - “It’s safe.”
    ma: Safe is not a place.
elif awning='shared'
  ma: But you had the umbrella.
  arko: I had half of it.
  ma: And who had the other half?
  arko: Somebody’s crown.
  ma: … Have you got a fever?
else
  ma: But you had your father’s umbrella.
  arko: Yes.
  ma: Then why do you say it like that?
ma: Dry between your toes. Between each one, not only the big ones. And don’t sleep in the wet shirt to save the dry one.

== call_11 | Nine Days in Bed
: on call:ma
: if day=11
: prio 50
@hero phone
ma/phone: Has it gone down?
arko: It’s gone. It’s left a line on all the walls, like somebody underlining.
ma: In the big flood we had it for nine days. Four years before you. It came up to the second shelf.
ma: Your father put the bed on bricks, and sat on it, and fished.
arko: Inside the house?
ma: Out of the bed! With a line, and a bit of dough. Nine days.
arko: Did he catch anything?
ma: A slipper. It was ours.

== call_12 | The Moon, by Halves
: on call:ma
: if day=12
: prio 50
@hero phone
ma/phone: There’s a moon. Go and look.
arko: There’s a house in front of it.
ma: What, all of it?
arko: I can see the left side.
ma: I’ve got all of it, here. It’s stuck on the coconut tree. … How much is a coconut there?
arko: Forty-five.
ma: For ONE? Come home. We’ll open a bank.

== call_13 | Give Me That
: on call:ma
: if day=13
: prio 50
@hero phone
rekha/phone: Arko? This is your Rekha-mashi. Have you got thin? Is there a girl? Are the lifts free?
arko: Yes. No. Mostly.
rekha: “No,” he says. Malati, he says no. He said it too quickly.
ma/phone: Give me that.
rekha: Your mother was counting out the notes for the …
ma.angry: Rekha!
rekha: … for the milk. She was counting out the milk.
ma: It’s nothing. She has eaten something. Have you?
arko: Counting what, Ma?
ma: Milk. Go to sleep.

== call_14 | Whom Have They Asked?
: on call:ma
: if day=14
: prio 50
@hero phone
ma/phone: The radio says they’ve asked some company to find out whether anybody needs the trams.
arko: They’ve got ten weeks to think about it.
ma: Why don’t they ask the people in them? They’ve already sat down.
if seen.tram5
  arko: There’s a conductor, Shibu-da. He says that a tram is the only thing in the city which has never overtaken anybody.
  ma: He’s married?
  arko: Ma.
  ma: I’m only asking. Someone must iron that shirt.
else
  arko: I’ll tell them.
  ma: Tell them politely. They will have a file.

== call_15 | Seven Out of Ten
: on call:ma
: if day=15
: prio 50
@hero phone
ma/phone: A boy in class three has written an essay on my dal.
arko.smile: What does it say?
ma: “It is yellow. It comes every day.”
arko: That’s all?
ma: That’s all. The headmaster has put it up in the corridor. He got seven out of ten.
arko: Seven! What’s wrong with the dal?
ma: It wasn’t for the dal. It was for the spelling.
> She read it out to me again before she rang off. She did both lines.

== call_16 | The Same Onion
: on call:ma
: if day=16
: prio 50
@hero phone
ma/phone: How much is an onion?
arko: Forty a kilo. Thirty-five at Kole Market, if you’re there before the sun.
ma: Here it’s thirty-eight. How do you know what they are at Kole Market before the sun?
arko: I was there.
ma: For onions?
arko: No. Just to … no. Not for onions.
ma: Hm. … What was it like?
> She had never asked me that before, about anything. So I told her about the coriander.

== call_17 | That Blue
: on call:ma
: if day=17
: prio 50
@hero phone
ma/phone: Did you see it today?
arko: See what?
ma: He says, see what. The sky! I was hanging out the kitchen cloths. I had to put the bucket down.
if found.90
  arko: I saw it. Somebody has taken the lid off.
  > There was a small silence.
  ma: That’s it. That’s what it is.
else
  arko: I was indoors, Ma.
  ma: Then look tomorrow. It’ll be there. It’s only the first day that nobody tells you.
ma: They’ve started on the bamboo, in the Barowari field. Every year I think that it’s too early. Every year they finish at the last minute.

== call_18 | A Holiday
: on call:ma
: if day=18
: prio 50
@hero phone
ma/phone: The school was shut. I didn’t know what to do with my hands.
arko: Did you rest?
ma: I washed the lamps, and the shelf the lamps stand on, and the wall behind the shelf.
ma: There’s a tin of yours behind there. Marbles, one tooth, and a railway ticket. Whose tooth is it?
arko: Mine.
ma: Are you sure? It’s very big.
arko: Where’s the ticket to?
ma: Sealdah. It’s not been used. … He must have bought two that day.
> Neither of us said anything for a bit. Then she told me what cauliflower cost.

== call_19 | Eleven Men with Tea
: on call:ma
: if day=19
: prio 50
@hero phone
ma/phone: That hospital. Do you ever go past it?
arko: Every day. The tram stops nearly in front.
ma: Is there still a man outside, with a kettle?
arko: There are about eleven men, Ma. Each of them has a kettle.
ma: This one had a moustache.
arko: They all have a moustache.
ma: … Yes. I expect they do.
arko: Why?
ma: Nothing. I only thought of it. I was scrubbing the big kettle.
@flag ma_kettle

== call_20 | A Return Ticket
: on call:ma
: if day=20
: prio 62
@hero phone
ma/phone: The school shuts on the fifteenth, till the end of the Puja.
arko: You can rest, then.
ma: I’ve rested. It was on Friday.
> She breathed in. I knew that breath. It was the one before the cold water.
ma: I have bought a ticket. Friday the sixteenth. It gets in at ten to six in the evening.
arko.surprised: Here? You? To Sealdah?
ma: Twenty-five rupees. It wasn’t dear. … I can also not come.
?
- “Come. I’ll be on the platform.”
  @rel ma +8
  ma: Which platform?
  arko: Whichever one it is.
  ma: Good. Then I needn’t write it down.
- “It’ll be very crowded, Ma.”
  ma: I cook for a hundred and eighty. Don’t tell me about crowded.
- “I thought you were afraid of Kolkata.”
  @rel ma +4
  ma: I’m not afraid of it. I only don’t like how it goes on when you’re not looking.
ma: I’ll stay five days. I will bring rice. Do they have salt there?
@flag ma_coming
@need mood +8

== call_21 | Things That Are There Already
: on call:ma
: if day=21
: prio 50
@hero phone
ma/phone: I’m making a list. What shall I bring?
arko: Nothing, Ma. Everything is here.
ma: Mustard oil.
arko: It’s here.
ma: Salt.
arko: Ma, there is salt in Kolkata.
ma: I’ve not seen it. … Gobindobhog rice, two kilos. A coconut. Your grey sweater.
arko: It’s thirty-three degrees!
ma: It isn’t for wearing. It’s only so that you’ll have it.

== call_22 | Tomorrow Is the Seventh
: on call:ma
: if day=22
: prio 50
@hero phone
ma/phone: Tomorrow is the seventh.
if job
  arko: I know what day it is, Ma. Everybody at work knows what day it is.
  ma: When your father got his first one he bought me an iron.
  arko: You were married already?
  ma: No! He left it at our gate, and ran away. My mother thought that somebody had forgotten an iron.
  ma: Buy something. It needn’t be useful. That was the last useful thing he ever bought.
else
  arko: Yes. … It isn’t mine, this time.
  ma: Then it’s the next one. There’s one every month. That is the good thing about sevenths.

== call_23 | Thin Paper
: on call:ma
: if day=23
: prio 50
@hero phone
if paid
  ma/phone: Well? How did it feel?
  arko: Thin. You’d think it would be thicker.
  ma: It’s only paper. The thick part is that you went every day.
else
  ma/phone: What did you eat?
  arko: You didn’t ask me about the seventh.
  ma: I’m asking what you ate. It’s the same question.
ma: Rekha’s daughter-in-law has bought a machine that chops. It chopped a wooden spoon. We’ve had it in the dal, I think.

== call_24 | It Has My Name on It
: on call:ma
: if day in 23..25 & sent_home & ago.sent_home>14
: prio 58
@hero phone
ma/phone: Somebody put {?sent_home>1000:two thousand~five hundred} rupees in my account. I went to the bank to give it back.
arko.laugh: Ma!
ma: I stood in the line. The boy said, “But it has got your name on it.” I said, look again.
arko: It was me. You know it was me.
ma: I know it was you. I wanted to hear him say it to the lady behind me.
> She’d put it in the rice tin, she said. I asked her if the tin was empty, then. She said, “What a question.”

== call_24b | A Cat’s Opinion
: on call:ma
: if day=24
: prio 48
@hero phone
ma/phone: I told the cat that I’m going to Kolkata.
arko: What did he say?
ma: He went and lay in my bag.
arko: Then he wants to come.
ma: Or he doesn’t want ME to go. With him you never know. He has a face like the headmaster.

== call_25 | Ten to Four
: on call:ma
: if day=25
: prio 60
@hero phone
ma/phone: Have you got a radio for tomorrow?
if home.mess_amherst
  arko: Mashima has one. It’s older than you.
  ma: Then it will work.
else
  arko: There’ll be one in every window, Ma.
  ma: That’s true. You could walk to the river and not miss one word.
ma: I’ll have ours on at ten to four. We’ll both be listening.
?
- “I’ll go to the river, for Baba.”
  @rel ma +6
  > I had not known that I was going to say it. It was quiet at the other end for as long as it takes to dry two hands.
  ma: Not above the waist. He went in to the neck once. He came home in somebody else’s slippers.
- “I’ll try and wake up.”
  ma: You needn’t try. At four o’clock tomorrow the whole of Bengal will wake you.

== call_26 | On the Left
: on call:ma
: if day=26
: prio 50
@hero phone
ma/phone: I’ve been thinking about that boat.
arko: Kshetramohan’s?
ma: It was green. Your father told me the first winter. It leaked on the left side, so he always sat on the right.
ma: That’s why nobody in that family can sit straight. You do it too.
> I was leaning against a wall at the time. I looked. It was the right shoulder.

== call_27 | Does She Eat Mustard?
: on call:ma
: if day=27
: prio 50
@hero phone
if home.mess_amherst
  ma/phone: This Mashima. Does she eat mustard fish?
  arko: She’s a widow, Ma. She eats at one, by herself, off a brass plate.
  ma: Then I’ll bring poppy seed. Brass plate. … Good. I’ll have somebody to sit with.
else
  ma/phone: Where shall I sleep?
  arko: In my bed. I’ll go on the floor.
  ma: I’ll go on the floor. Your bed will be full of books.
ma: I have told the class three boy that I’m going. He says, will there be dal? I said, there will be dal. Rekha can do yellow.

== call_28 | From the North
: on call:ma
: if day=28
: prio 50
@hero phone
ma/phone: The wind has turned round. Did you feel it, at noon?
arko: It’s nice.
ma: It’s nice today. Have you got a sheet to put over you?
arko: It’s October, Ma.
ma: It’s October NOW. By four in the morning it’ll be something else.
ma: Put your vest inside your trousers.
arko: Nobody does that here.
ma: Nobody will tell you. They’ll only cough.

== call_29 | Not on Speaking Terms
: on call:ma
: if day=29
: prio 50
@hero phone
ma/phone: The cat has gone to Rekha’s for a week. He won’t look at me.
arko: He’ll get over it.
ma: I gave him a fish’s head to take with him. He left it on her step, like a man returning a ring.
arko: And you? Are you ready?
ma: I’ve been ready since Sunday. It’s only that there’s still so much of the week.

== call_30 | So That You’ll Know Me
: on call:ma
: if day=30
: prio 55
@hero phone
ma/phone: How many people are there, at that station?
arko: On a working day? Twelve lakhs.
ma: … At the same time?
arko: No, Ma. They take turns.
ma: I’ll wear the blue one. With the white. So that you’ll know me.
arko: I know what you look like, Ma.
ma: It’s only so that you’ll know.
?
- “I’ll be under the big clock.”
  ma: There’s a clock? Good. If I can’t see you I’ll look at the time.
- “Stand still, and I’ll come to you.”
  @rel ma +5
  ma: That I can do. I have a talent for it.

== call_31 | By Whose Watch?
: on call:ma
: if day=31
: prio 60
@hero phone
ma/phone: I’ve packed. I have unpacked. I’ve packed.
arko: What was wrong with it the first time?
ma: Nothing. I only wanted to see.
ma: What time will you be there?
arko: Ten to six.
ma: By whose watch?
arko: By Baba’s.
ma: Then you’ll be early.
arko: That was always the idea, Ma.
> She laughed. It was quite short, and it went up at the end. I had forgotten that it went up at the end.

== call_job | Is It Decent Work?
: on call:ma
: if job & !seen.call_job & day in 1..30 & jobdays<9
: prio 58
@hero phone
arko: Ma, I’ve got work.
> I heard the tap stop.
ma/phone: What is it?
if job.tea
  arko: It’s a tea stall, Ma. By the big red offices.
  ma: Do they drink it?
  arko: All of it. He says ninety-five percent.
  ma: Then what are you ashamed of? I boil water for a living.
elif job.dtp
  arko: Xerox. Typing. People’s papers.
  ma: Do you read them?
  arko: We’re not supposed to.
  ma: So you do. … Don’t tell me. Is anybody in there from Krishnanagar?
elif job.pice
  arko: In a rice hotel. I carry the plates.
  > There was quite a long silence.
  ma: Put it down gently. In front of them. A person can hear how you put it down.
elif job.clay
  arko: In Kumartuli. I carry clay for a man who makes gods.
  ma: Mud?
  arko: Mud.
  ma: You used to eat it. You ate the whole edge of the courtyard, when you were two. And now they pay you.
elif job.sweets
  arko: In a sweet shop.
  ma: Don’t eat the stock.
  arko: She gave me one.
  ma: One is how it starts. Your father knew every sweet shop from here to Shantipur by its first name.
elif job.calls
  arko: In an office, Ma. On the telephone. At night.
  ma: Whom do you telephone at night?
  arko: They ring us. It’s daytime there.
  ma: Have they nobody of their own, that they have to ring Kolkata? Poor things. Be nice to them.
elif job.cloth
  arko: In a sari shop. In Gariahat.
  ma: Don’t sell anybody a thing that she’ll be sorry for on the bus.
  arko: That’s more or less what we do, Ma.
  ma: Then do it less.
elif job.godown
  arko: In Burrabazar. I check bales. And carry them.
  ma: How heavy?
  arko: Fifty kilos.
  ma: You are fifty-three.
  arko: That’s why there are two of us.
elif job.tutor
  arko: I’m teaching. A boy in class five.
  ma: Teaching him what?
  arko: Fractions.
  ma.laugh: You! You hid under the bed from fractions! I had to pass them in to you on a plate!
elif job.rider
  arko: I take people their food. On a bicycle.
  ma: In that traffic? Do they stop for you, at the crossings?
  arko: No.
  ma: Then you stop for them. I’ll not say it twice. … I’ll say it every day.
else
  arko: It’s {job}. It’s decent. They pay by the month.
  ma: By the month! … Then we’ll have to live by the month.
ma: Did they give you anything to eat?
@rel ma +6
@need mood +6

== call_bed | Which Way Is the Head?
: on call:ma
: if (home | stay) & !seen.call_bed & day in 1..12
: prio 56
@hero phone
arko: I’ve got a bed, Ma. {?home:By the month.~For now.}
ma/phone: Has the door got a lock?
arko: It’s got two.
ma: Which way does the head of the bed point?
arko: Which … I don’t know. North, I think.
ma.worried: North! Turn it round.
arko: Now?
ma: Now. I’ll wait.
> I turned it round. {?home.mess_amherst:Raja held the telephone, and told her which leg was stuck.~The man in the next bed held the telephone. He asked her what else was wrong with it.}
@sound put_down
ma: Good. Nobody should lie there pointing like a compass. What can you see from the window?
arko: Half a window. A bit of tree. Somebody’s vest.
ma: That’s enough to be going on with.
@rel ma +4

== call_nowhere | Where Is the Echo From?
: on call:ma
: if !roof & day in 1..14
: prio 54
: again 2
@hero phone
ma/phone: Why is there an echo?
arko: It’s a big room, Ma.
ma: How big?
> The announcer told her. She has a very clear voice. She said that the 21:10 for Ranaghat was on platform six.
ma: … That’s a nice room. It has trains.
?
- “It’s only for tonight.”
  ma: Sit near a family. If a family is asleep, sit where they would see you.
- “I’m looking for a better one.”
  ma: Of course you are. Nobody gets one at the first door. They do a whole play about it at our church, every Christmas.
ma: Have you eaten?

== call_broke | In the Consonants
: on call:ma
: if money<350 & day in 4..30 & !seen.call_broke
: prio 59
@hero phone
ma/phone: You’ve got no money.
arko: What? Who told you?
ma: You said “hello” very carefully.
?
- “It’s only till Monday, Ma.”
  ma: Which Monday?
  > I had no answer to that. It was the right question.
- “I made a mistake, Ma.”
  @rel ma +6
  ma: One mistake, or the same one several times?
  arko: One.
  ma: Then it’s cheap. Your father made his in instalments.
ma: Rekha has owed me three hundred since her niece’s wedding. She’ll send it on the telephone. Don’t say no. It’s HER I am annoying.
@earn 300 "Rekha-mashi, what she owed Ma" bank
ma: Now go and eat rice. Not biscuits. I’ll know.
@need mood +4

== call_missed | The Cat Was Asking
: on call:ma
: if missed>2 & !seen.call_missed & day<32
: prio 57
@hero phone
ma/phone: Oh. It’s you.
arko: I’m sorry, Ma. I was working. I was …
ma: I’m not complaining. The cat was asking.
arko: What did you tell him?
ma: I said, a person who doesn’t answer has something to do. It’s the ones who always answer that you have to worry about.
> Then she told me about her day, all of it, quite fast, as if there might be a queue behind me.
@unflag missed
@rel ma +5

== call_smile | Who Are You Smiling At?
: on call:ma
: if letters>3 & !seen.call_smile & day in 7..30
: prio 53
@hero phone
ma/phone: Who are you smiling at?
arko: Nobody. How do you … I’m not.
ma: I can hear it. It’s flattening your words.
?
- “Somebody who writes in a book.”
  @flag told_ma_book
  ma: What does she write?
  arko: Numbers, Ma. And places. How do you know it’s “she”?
  ma: You said “somebody” as if you had to put it down gently.
- “It’s a joke I read.”
  ma: Is it a clean joke?
  arko: It’s about a crow.
  ma: Then it’s a sad joke. Eat something.
@rel ma +3

== call_38 | Reached
: on call:ma
: if ma_gone & !seen.call_38 & day<41
: prio 60
@hero phone
ma/phone: I’ve reached.
arko: How was it?
ma: I had a window. I got down at my own station by myself. I told a lady which side was the exit.
arko: Which lady?
ma: She only had one bag. She looked at me as if I lived there.
arko: You do live there, Ma.
ma: That’s what I told her.
> Behind her somebody was shouting at a pressure cooker. She let it go on for a bit, before she said it.
ma: It’s very quiet here.

== call_39 | He Has Forgiven Me
: on call:ma
: if ma_gone & day in 39..41
: prio 40
: again 1
~ ma/phone: The cat has forgiven me. He’s sleeping on the green sari. I told him what it cost, and he moved up.
~ ma/phone: I told the class three boy about the moving stairs. He has written it down. “They are grey. They go up every day.”
~ ma/phone: Eleven people have been in to touch my feet. I have run out of naru. The last one got a biscuit.
arko: Have you eaten?
ma: Listen to him. … Yes. Have you?
arko: Yes.
ma: Who saw you?

== call_42 | A Hundred and Eighty
: on call:ma
: if ma_gone & day in 43..45 & !seen.call_42
: prio 40
@hero phone
ma/phone: School opened today. Eighteen kilos. Nine of dal. I didn’t have to think.
arko: Did they miss you?
ma: They said, “Mashi, you’ve got a new voice.” I said, it’s only been outside.

== ring_school | Eighteen Kilos
: on ring:ma
: if h in 9.5..13.5 & dow in 1..6 & day<31 & day!=18
: again 1
: prio 30
@hero phone
~ ma/phone: I’m at the rice. Is anybody dead? Then ring at three.
~ ma/phone: Say it fast, it’s boiling. … You only rang? You rang, for nothing? … Hm. Good. Now go away.
~ ma/phone: Rekha, hold the spoon! It’s Arko! … No, he’s well! … He says he’s well! … She says, how much is a lift.
@rel ma +1
@need mood +2

== ring_early | Something Has Happened
: on ring:ma
: if h in 5.5..8.5
: again 1
: prio 31
@hero phone
ma/phone: What’s happened?
arko: Nothing, Ma. I’m only up early.
ma: Nobody is “only up early”. Have you been to bed?
~ ma: Go and look at something. Morning is the cheap time.
~ ma: I’ve just put out rice for the crows. Listen. … That one is always complaining.
~ ma: Then drink some water. A big glass. Standing still.
@rel ma +1
@need mood +2

== ring_rain | Is It Raining on You?
: on ring:ma
: if rain>0.15
: again 1.5
: prio 32
@hero phone
ma/phone: Are you standing in it?
arko: Next to it.
~ ma: It’s coming to us. I’ll bring in the chillies. Ring off, I need both my hands.
~ ma: Rain is all right. It is feet that are the trouble. Look after the feet, and the rest of you will follow.
~ ma: Then stay where you are. Nobody ever got anywhere faster by being wet.
@rel ma +1

== ring_any | You Rang
: on ring:ma
: again 0.35
: prio 10
@hero phone
~ ma/phone: You rang. … No, I’m not saying anything. I’m only saying that you rang.
~ ma/phone: Wait. I’ll sit down. … Now. What?
~ ma/phone: Is this costing you anything? Then talk slowly.
~ ma/phone: I was just going to ring YOU. I had the telephone in my hand. Ask the cat.
?
- “What are you doing?”
  ~ ma: Picking stones out of dal. There are fewer than there used to be. I miss them, a bit.
  ~ ma: Sewing on a button. It’s for nobody. It was only lying there.
  ~ ma: Listening to Rekha. She’s next door. I don’t need to go there for it.
  ~ ma: Nothing. I’d forgotten what it’s like. It goes on for a long time, doesn’t it?
- “I saw something today.”
  ~ ma: Was it dangerous? … Then tell me.
  ~ ma: Start from the beginning. Not the clever way. The way it happened.
  > I told her. She said “Hm” in four different places. It was like being listened to by a very good carpenter.
  @need mood +4
- “I only wanted to hear you.”
  > There was a silence. I had done it now.
  ~ ma: Have you got a fever?
  ~ ma: … Well. You’ve heard me. Now eat something.
  @need mood +5
  @rel ma +1
@rel ma +1
`;
