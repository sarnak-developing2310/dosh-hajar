// Chapter 9: A Hundred and Eight. 18 to 21 October. A new address, one lotus short, two plates put down, and the second
// between the drum and the conch. Ma asks Titir the other question here (ghat); it is the hinge of the whole story.
export default `
== gift_ma | From Under the Newspaper
: if ma_here & gift & day in 33..38 & h in 7..22.5 & (day!=33 | h<16) & (in.mess | near(mess,25) | (ma_at='own' & roof & near(mess,400))) & walking & (seen.ma_medical | day>33)
: goal Give Ma what is in the newspaper | At the mess | mess
: open ma_here & gift & day in 34..38 & h in 7..22 & !seen.gift_ma
: main
: ch 9
: prio 83
@cast ma me 1.4 0.2 anim sit
@cast mashima me 2.1 -0.8 anim sit
@shot two ma
@sound paper
ma: What’s this? It’s the football page.
if sari='white'
  > She folded back Mohun Bagan, and there it was. White, with a thin blue line.
  ma.calm: It’s decent. It’ll wash well.
  > She said it exactly as Poltu-da had. She stroked it once, and then she looked at me.
  ma: What did you want to buy?
  arko: … The green.
  ma: Hm.
  mashima: I would have bought the green.
  ma.smile: Next year, then. This one I’ll wear to scold him in.
  @rel ma +8
elif sari='green'
  > She turned it over at once, and looked at the wrong side.
  ma: Shantipur. Somebody there knows what he is doing. How much?
  arko: It was wrapped in the football page.
  ma.worried: Green. At my age. What will people say?
  mashima: They will say, “Where did you get it?”
  > She wore it next morning. She walked differently in it, as if there were more of the road than there had been.
  @rel ma +16
elif sari='river'
  > It came out of the football like a piece of evening. Nobody in the room said anything, and somebody on the stairs stopped.
  ma.surprised: Have you gone mad? Where would I wear it?
  arko: On a boat.
  > She held it, and did not unfold it any more, as if it might run out.
  mashima: Malati. If you put that in a trunk, I will come to Krishnanagar on my bad knee and take it out again.
  @rel ma +20
else
  ma.laugh: Glass! At my age! Has he no sense?
  > She had them on before she had finished saying it. Blue, a dozen, six on each side of the steel one.
  > For the rest of that week everybody on the stairs knew exactly where my mother was.
  @sound glasses
  @rel ma +14
@need mood +12
@flag gift_given
@off all
@shot free

== shirt | One Size Too Large
: if ma_here & !gift & day in 34..38 & h in 7..22 & (in.mess | near(mess,25)) & walking
: ch 9
: prio 57
@cast ma me 1.4 0.2 anim sit
ma: Here. It’s only a shirt.
> Sky blue, one size too large, because I might still be growing. I had nothing at all in my hands to give her.
arko: Ma, I meant to …
ma: You gave me a lift on a moving staircase. Put it on. Turn round.
@give shirt_blue
@rel ma +6
@need mood +6
@off ma

== emptiness | The Theme Is Emptiness
: if day in 34..36 & h in 17..23.8 & near(mess,140) & walking & (seen.chanda | home.mess)
: goal See what eleven lakhs of nothing looks like | The club’s pandal, in the lane, after dark | amherst
: open day in 34..36 & seen.chanda & h in 17..23.5 & !seen.emptiness
: main
: ch 9
: prio 55
if ma_here
  @cast ma me 1.2 0.6
> The pandal was a long black box between two houses. There was a queue. A small board said: EMPTINESS, and under that, an arrow.
> Inside there was a cloth passage, and every time it turned there was less. First there was no music. Then there were no colours.
> Then there was nobody selling anything.
> At the end was a bare room, with one oil lamp and a small plain goddess, the kind people used to have at home. You could hear the flame.
if ma_here
  ma: Eleven lakhs?
  arko: Eleven.
  ma: For a bit of quiet.
  > She thought it over.
  ma: In this city? That’s cheap.
@cast boy me 1.6 -0.6
"Club secretary": Well? Did you see anything?
arko: No.
"Club secretary": Thank you, brother. People have been so kind.
if chanda
  > He took me aside, and showed me my corner. It was very dark, and beautifully made.
@need mood +8
@off all

== anjali | The New Address
: if day=35 & h in 6.5..11 & near(mess,140) & walking
: goal Ashtami. Wash, and do not eat anything yet | The club’s pandal by the mess, before eleven | amherst
: open day=35 & h in 5..10.9 & !seen.anjali
: main
: cut
: ch 9
: prio 82
@fade 1 0.4
@music puja 3
@cast ma me 1.3 0.4 anim namaskar
@cast raja me -1.4 0.5 anim namaskar
@cast mashima me 2.0 -0.7 anim namaskar
@fade 0 0.9
> You may not eat first. By nine the whole lane had been awake for three hours on nothing. It was dressed in silk, and very short-tempered.
if wear.panjabi
  > My mother pulled the back of my panjabi straight. It had been straight.
  ma: Your father had one like that. He looked like a lamp-post in it. … A nice lamp-post.
else
  ma: No panjabi? You look like the man who has come to read the meter.
raja: I had an egg roll at seven. Does it count, if it was only half?
mashima: Raja.
raja: The other half was the lizard’s.
@sound conch
> The priest said it into a loudspeaker, two words at a time. Three hundred people said it back to him, each of them wrong in his own way.
> Then you throw your flowers. She is a long way off. Mostly you hit a dentist.
arko: What did you ask for, Ma?
ma: I never ask. I only give her your address.
arko: My address?
ma: Every year. Arko Biswas, Paramanik Para, second lane, the blue door. Please look in.
ma.calm: This year I had to give directions.
@need mood +12
@need clean +4
@fade 1 0.5
@off all
@fade 0 0.6
@shot free
@goal Stay for the lamps | 10:28, when the eighth day touches the ninth | amherst

== sandhi | One Short
: if day=35 & h in 8..11.25 & near(mess,140) & walking & seen.anjali & since.anjali>0.02
: main
: cut
: ch 9
: prio 81
@fade 1 0.5
if h<10.45
  @until 10.45
@music puja 2
@cast bubai me 1.2 0.8 anim squat
@cast priest me 1.8 -0.4 anim stand_hold
@fade 0 1
> At 10:28 the eighth day touches the ninth, and for forty-eight minutes it is neither.
> For those forty-eight minutes you need a hundred and eight lamps, and a hundred and eight lotuses.
bubai: There are a hundred and seven.
"Club secretary": There are a hundred and eight! I paid for a hundred and eight! It’s on the bill!
bubai: I counted twice. By different methods.
> Three grown men counted them. A hundred and seven. Somebody’s brother-in-law went off to Mullick Ghat on a scooter, saying things.
priest: Let him go. It was the same the first time.
arko: What was?
priest: Rama counted out a hundred and eight for her, blue ones. And there were a hundred and seven. She had hidden one, to see what he would do.
bubai: What did he do?
priest: People had always told him that his eyes were like blue lotuses. So he picked up an arrow.
bubai.surprised: For his EYE?
priest: She caught his hand.
priest.smile: She only wanted to know whether he had been counting.
if book
  > I thought of a page with a number at the top of it, and two words. 108. Not yet.
  > So there was always one short. It was not a mistake. It was how you could tell that somebody was counting.
@sound dhak
> Then the women lit the lamps, each from the one before, and the drums began, so loud that you could have leaned on them.
? There is one lamp left
- Light it
  > Mashima put the taper in my hand without looking, as if I had always been there to pass things to.
  @rel mashima +5
- Let Bubai do it
  > He did it with his tongue out. “A hundred and eight,” he told the priest, severely.
  @rel bubai +5
- Look at Ma
  > By the light of a hundred and seven lamps, my mother was about nineteen. She was counting too.
  @rel ma +5
@found 82
@need mood +12
@fade 1 0.6
@off all
@fade 0 0.7
@goal off
@shot free

== maddox | Out of What?
: if day in 34..36 & h in 16.8..23.8 & near(maddox,95) & walking
: goal Everybody is at Maddox Square | Any evening of the Puja, after five. Bring a newspaper to sit on | maddox
: open day in 34..36 & h in 15..23.5 & seen.raja_meets & !seen.maddox
: main
: ch 9
: prio 80
@cast raja me 1.5 0.3 anim sit
@cast rajababa me 2.2 -0.3 anim sit
@cast nafisa me 1.0 -1.3 anim sit
if ma_here
  @cast ma me -1.3 0.7 anim sit
@loop adda 0.6
@shot two raja
> It is a field, with a goddess at one end, and the whole of the south sitting on it, on newspapers, talking.
> Nobody there has ever heard the end of a story.
raja: This is my father. He came on Thursday, by three buses, with a pumpkin.
> His father had on his best shirt, buttoned to the neck. He looked at the lights the way you look at somebody else’s bill.
raja.worried: Baba, he’s … this is …
rajababa: From the office?
?
- “I’m his manager. We met on the telephone.” | if raja_manager
  rajababa: You are very young.
  arko: I joined early.
  rajababa: Yes. He told me you’d say so.
- “From the roof. We share a water tank.”
  @rel raja +4
- Look at Raja
  > Raja was looking at his own knees with great attention.
rajababa: He wears a blue ribbon round his neck, and tells me that the AC is strong.
raja: Baba …
rajababa: I’ve known since the first month.
raja.surprised: Known what?
rajababa: Nobody in an office has that sunburn.
> He drew one finger under his own chin, slowly, just where the strap goes.
raja.sad: The goat …
rajababa: That goat bit me twice. I’d have paid them to take her.
rajababa: How far do you go, in one day?
raja: Ninety. A hundred, if it’s raining. People order more.
> The old man worked it out. You could see him do it in fields.
rajababa: Every day? That is our house to Berhampore, and back, and then again.
rajababa: And they give you marks for it.
raja: Four point eight.
rajababa: Out of what?
raja: Five.
rajababa: Who has the rest?
> Raja laughed so much that he had to lie down on the sports page. After that he lay there for some time with his arm over his face.
nafisa.smile: I’ve sent the form. For January. … Thirty-one minutes, last Sunday. In the end he gave me the fish.
arko: What did you do with it?
nafisa: Named the bones.
if ma_here
  ma: Has anybody here eaten?
  > She had brought luchi, for fourteen, by the new method. There were six of us. So the next newspaper had some, and the one after that.
@rel raja +16
@rel nafisa +10
@need mood +16
@need hunger +14
@off all
@shot free

== page_107 | One Shutter
: if day in 35..36 & book & near(farhad,9) & h in 9.5..18.6 & walking
: goal Look in the book once more | Farhad’s stall. He has left one shutter open | farhad
: open day in 35..36 & book & !note107 & h in 9..18.5
: main
: ch 9
: prio 85
@cast farhad farhad 0 0
farhad: We are shut. I only came to dust.
> The whole street was shut, a mile of it, painted green and padlocked. He had lifted one shutter, by exactly the height of a book.
@music nearmiss 3
@sheet note_107
> I read it standing up. Behind me there was a loudspeaker telling somebody called Tubai that his grandmother was at the police booth.
farhad: She put it in at eight this morning. She was not sure of the comma.
@flag note107
@filled
@found 107
@goal Be at the ghat where the frames come back | Kumartuli. Tomorrow, Dashami, when the light goes | ghat
@need mood +8

== page_107_raja | A Delivery, No Charge
: if ((day=36 & h>18.6) | (day=37 & h in 6..16)) & book & !note107 & walking & !in.workshop
: main
: ch 9
: prio 84
@cast raja me 1.5 0.2 anim give
raja: Delivery. Don’t get up. No charge, for once in my life.
arko: From whom?
raja: A man with his spectacles on his forehead, looking for his spectacles. He says, some people do not come and collect.
@music nearmiss 3
@sheet note_107
raja: Well? Is it good news? You’ve gone the colour of curd.
@flag note107
@filled
@found 107
@goal Be at the ghat where the frames come back | Kumartuli. Dashami, when the light goes | ghat
@need mood +6
@off raja

== navami | The One Request
: if (day=36 & h>18.8 | day=37 & h<2.5) & near(mess,140) & walking
: goal The last night | The club’s pandal, after seven | amherst
: open (day=36 & h>18) & !seen.navami
: main
: cut
: ch 9
: prio 79
@fade 1 0.4
@music puja 2
@loop dhak 0.6
@cast raja me 1.7 0.5 anim dance_dhunuchi
@cast ma me 2.4 -1.2 anim clap
@cast mashima me 3.0 -0.6 anim clap
@fade 0 1
> On the last night everybody asks for the same thing, which is that it should not get to be morning.
> It is the one request that the whole city makes. It has never once been granted.
> They had lit the dhunuchis: clay cups on stems, with coconut husk and resin burning. The lane looked like an old photograph of itself.
raja: Take one! Take one in each hand!
arko: It’s HOT!
raja: That’s how you know which end!
?
- Dance
  @hero dance_dhunuchi
  @need energy -8
  @need mood +12
  > There is a way of dancing with a fire in each hand. Raja has it. I was more like a man trying politely to give back two cups.
  > “Exactly like your father!” my mother shouted. “Exactly! Terrible!” There were tears running down her face. It may have been the smoke.
  @rel ma +8
- Feed the fires with husk
  @need mood +8
  > Somebody has to. You put on a handful, and blow, and the whole lane turns gold, and coughs, and thanks you.
- Hold out a hand to Mashima
  @rel mashima +12
  @need mood +12
  mashima: I have a knee.
  > She did have a knee. She also had, it turned out, another one.
@music nearmiss 2
@cast girl me 6.5 -3.5 anim stand_hold
> The smoke opened once, like a curtain with a cat behind it.
> Across the fire somebody was standing quite still, hands behind her back, looking, the way you look at a thing you mean to write down.
@off girl
> It shut again. When it opened there was only a boy there, with a balloon.
@music puja 3
mashima: It is a quarter to one. It is tomorrow already.
"Drummer": Ten more minutes, Mashima.
> He gave us twenty-five.
@fade 1 1
@off all
@loop off
@until 0.9
@fade 0 0.8
@shot free

== plates | The Plates
: if day=37 & h in 9..14.8 & near(mess,140) & walking & ma_here
: goal Say goodbye to her | The club’s pandal, late in the morning. Ma has been given something to hold | amherst
: open day=37 & h in 8..14.6 & ma_here & !seen.plates
: main
: cut
: ch 9
: prio 88
@fade 1 0.4
@music dashami 3
@cast ma me 1.6 0.3 anim stand_hold
@cast mashima me 2.3 -0.4 anim stand_hold
@fade 0 1
> On the last morning the married women give her a sweet, and wipe her face with a betel leaf, as you would for anybody before a long journey.
> Then they paint each other red. It begins with a dot, and it ends like a battle.
> My mother and Mashima stood at the side, by the electricity meter. They had been given the plates to hold.
arko: Aren’t you going in?
mashima: It is for wives.
ma: Eleven years, I’ve held the plates.
mashima: Twenty-two.
ma: You’re ahead.
mashima.calm: The first year is the heaviest. After that you know where to keep your elbows.
> I have a degree in commerce. I could not think of one thing to say.
@cast sharmistha me 1.2 1.6 anim stand_hold
> Sharmistha-di came out of the crowd with a fistful of red. Her glasses were red. She saw whom she had come to, and she stopped.
> You could see it all going past, behind the glasses. A few hundred years of it, quite quickly.
ma: Well? My hands are tired.
> And my mother put her plate down on a plastic chair.
sharmistha.shy: On the cheek, Mashima. Only … the cheek.
ma: I know where my cheek is.
> Mashima was looking all round her for something.
mashima: Is there a second chair?
@sound dhak
> The drum missed one beat. Then he went on, a little faster than before. Nothing else happened. There is nothing else to tell.
> All that day my mother went about with one red cheek, like somebody who has been slapped by a festival. She didn’t wash it.
@rel ma +12
@rel mashima +12
@need mood +14
@off all
@fade 1 0.5
@fade 0 0.6
@shot free
@goal Be at the ghat when the light goes | Kumartuli. Ma wants to see it too. No trams today, and the river roads shut at three | ghat

== ghat | A Hundred and Eight
: if day=37 & h in 15.8..23.95 & near(ghat,60) & walking
: goal Be at the ghat when the light goes | Kumartuli, where the frames come back | ghat
: open day=37 & h in 14.6..23.9 & !seen.ghat
: main
: cut
: ch 9
: prio 99
@fade 1 0.8
@bars
if h<17.55
  @until 17.55
@music dashami 4
@place ghat
if ma_here
  @cast ma ghat -3.2 -1.4 anim sit
@cast kartik ghat -4.0 -0.8 anim sit
@loop dhak 0.7
@fade 0 2
@shot from ghat 9 4.5 9 to ghat 6 3.2 7 look ghat 0 1 -3 sec 20 fov 44 go
> They had left that lane one at a time, sideways, in the middle of the night. Now they came back, with half the city walking behind.
if umbrella_sky
  > The light was going, behind Howrah. It was the colour of the inside of an umbrella.
else
  > The light was going, behind Howrah, very red, and in no hurry.
if ma_here
  > My mother had found the old man, or he had found her. They were on the top step, discussing straw.
  ma: Go down. You can’t see anything from here.
if note107
  > I went down. I was not looking for anybody. I had been told not to. I went on not looking, in every direction.
else
  > I went down as far as the last dry step.
> Eight men carried her to the edge, and turned her round, slowly, seven times, so that she could see it all once more.
> Each time, her eyes went over us.
if saw_eyes
  > I knew those eyes. I had been there when they opened.
"Everybody": Again! Next year, again!  || আসছে বছর আবার হবে!
> The drums had got so loud that they weren’t a sound any more. You stood in them, like weather.
> She went in backwards, with her face to us. The hair floated, and then the hands. The eyes went last. They had come last, too.
@loop off
@music none
> And the drum stopped.
@wait 1.6
@sound conch
if !book
  @goto nobook
> I had the pencil out already. I wrote it down, on the back of a tram ticket. It was not much.
@cast girl ghat 1.2 0.7 anim write
> On the step just below me somebody was writing on the inside of her own wrist. In blue.
@shot two girl
girl: What have you got, for the hour?
arko: {baba}.
> She looked at the wrist, and then at my watch, and then, for the first time, at me.
girl: Take off ten.
@music meeting 6
if letters>0
  arko.surprised: How did you know that?
  girl: All your hours are wrong. Every single one, by exactly ten minutes. For two weeks I thought you had your own sun.
if awning='lent'
  arko: You knew who I was.
  girl: Since the umbrella. The third rib. You wrote to me about the third rib, and then you stood in the street and told me about it.
  arko: Why didn’t you say so?
  girl.smile: You’d have stopped writing, and started talking.
elif awning='shared'
  arko: You knew who I was.
  girl: Since half an umbrella. “It’s my father’s. It’s fast.” How many of you can there be?
  arko: Why didn’t you say so?
  girl.smile: You’d have stopped writing, and started talking.
elif confessed | confessed2
  arko: You knew who I was.
  girl: “The man was me.” It is quite a strong clue.
  arko: Why didn’t you say so?
  girl.smile: You’d have stopped writing, and started talking.
elif awning
  girl: … You’re the man with the good umbrella.
  > I had known since the twenty-fourth of September that somebody was going to say that.
  arko.sad: Yes.
  girl: I ruined a crown.
  arko: Yes. I watched you.
  > She thought about it. She is somebody who really does think about it.
  girl: It was a good umbrella, I suppose. I’d have thought about it too. … Not for so long.
  @rel titir +12
else
  girl: I have been to every one of your numbers. You had always just left.
if knows_name
  arko: Titir.  || তিতির
  titir.surprised: Who told you?
  arko: A proofreader. He says the tail is wrong.
  titir: The tail is NOT … It was wet. I did it in the wet.
else
  titir: Titir.  || তিতির
  arko: Like the bird? … Oh. It isn’t a hen.
  titir.surprised: A HEN?
@flag met
> Then neither of us could think of anything. We had written each other a whole book.
> And there we stood, like two people who have got into the wrong train.
titir: Say something.
arko.shy: I can’t. There’s no margin.
> She laughed. I had read that laugh, several times. It was lower than I had thought, and there was more of it.
?
- Show her the ticket
  > “108. After the drum.” She held her wrist next to it, under the lamp. “108. Before the conch.”
  titir: Yours is shorter.
  arko: Yours is nearer.
- “What did you put?”
  > She turned her wrist to the lamp. “108. After the drum. Before the conch.” I showed her the ticket. It said the same, but worse.
  titir: You copied.
  arko: You had your back to me!
titir.calm: I asked her once what it was going to be. She wouldn’t say. She said, “That one you can’t bring home to me.”
titir: “For that one, you’ll need somebody who was there.”
> The next one was already coming down the steps. We stood closer together to let her pass, and afterwards nobody remembered to move back.
@found 108
@need mood +25
@rel titir +20
if ma_here
  @cast ma ghat 0.2 1.9
  @shot two ma
  > My mother had come down all those steps, holding her sandals. She looked at the girl, at the wrist, and the elbow.
  ma: You’re the one who presses hard.
  @anim titir namaskar
  > Titir bent down and touched her feet. She left a blue fingerprint on each.
  ma: What did you see today?
  > Nobody had asked her that since the winter. I watched it arrive.
  > She opened her mouth, and closed it. On the top step the old man had become very busy with his spectacles.
  titir.sad: … A hundred and eight.
  ma: Good. Now come and eat something.
@start walk_home
@goto over
@label nobook
@cast girl ghat 1.2 0.7 anim write
> On the step just below me somebody was writing on the inside of her own wrist, with a blue pencil. She stopped, and looked up.
@shot two girl
girl: What time is it?
arko: {baba}.
if awning
  girl.smile: No, it isn’t. … It’s you. You’re still ten minutes fast.
else
  girl: No, it isn’t. That’s ten minutes fast.
@music meeting 5
arko: What are you writing?
girl: The end of something. It’s a list. There was somebody who used to ask.
arko: Is it a long list?
girl: A hundred and eight. It says ten thousand on the cover. I’ve worked it out. By myself it would be twenty-seven years.
arko: And for two people?
> She didn’t need to work that one out. She plainly had.
girl: Thirteen and a half.
girl: There’s a man on College Street with his spectacles on his forehead. It’s on his shelf, between a boiler and a timetable. Not for sale.
girl.smile: It only wants a pencil.
> She held out hers. It was very short, and warm. By the time I had thought of something to say there was a drum between us, and forty men.
@flag late_start
@flag met
@flag end_c
@rel titir +20
@need mood +18
@goal Look for a book that is not for sale | Farhad’s stall, College Street. He opens again on Friday | farhad
@label over
@fade 1 1
@off all
@bars off
@fade 0 1
@shot free

== walk_home | The Lamp They Leave
: on ghat_over
: main
: cut
: ch 9
: prio 99
@fade 1 0.2
@bars
@place kt_lane
@music meeting 3
@cast titir me 1.2 0.6 anim walk
@fade 0 1.6
> Kumartuli was dark. There is one night in the year when there is no work in it at all, and that is the night.
> At the corner the pandal was empty. There was only the brick step, some straw, and one clay lamp. They leave it burning where she stood.
titir: So that the place won’t get a fright.
if ma_here
  > The old people walked in front. They went slowly, so that we should have to. Neither of them had ever been so slow in their lives.
titir: I’m going to Ghurni for the winter. It’s dolls. Small ones. A fish seller as long as your finger, and he has fingernails.
arko: Ghurni’s my side. It’s eleven minutes from our door, on a cycle.
if letters>0
  titir: I know. “The 4:20 from Krishnanagar.” I can read.
titir: The man who’ll teach me is eighty-one. He says, this winter, or not. … I haven’t told Dadu.
if ghurni
  arko: He knows.
  titir.surprised: He KNOWS?
  arko: He hasn’t told you that he knows.
  titir: That old … He’s been asking me for a week if I own a sweater!
> She had the book under her arm. She had fetched it that afternoon.
> There were nine thousand, eight hundred and ninety-one left.
? She is looking at the cover, not at you
- “Go. Somebody has to do my town. I’ll write you the numbers.”
  @flag end_b
  titir: Numbers for Krishnanagar?
  arko: One. The smell at the level crossing, just after the rain, when the gate goes …
  titir.surprised: Don’t TELL me! … Write it down. With the hour.
  titir.smile: The right hour.
- “Thirteen and a half years, for two. It came out with a fraction.”
  @flag end_a
  titir: Who worked that out?
  arko: Bubai. He says he did not do it on purpose.
  > She walked on for the length of three workshops.
  titir: I could come back on Saturdays. … It’s the same line.
- “Put it back on the shelf. See who picks it up.”
  @flag end_c
  > She stopped walking.
  titir: You mean, it isn’t ours.
  arko: I only found it because you’d let go of it.
  titir: … I had, hadn’t I.
  titir.smile: She’d have charged them rent.
> At the mouth of the lane she stopped, and looked back over the elbow with the paint on it.
titir: Margin.
arko: What?
titir: Have you eaten?
> She had gone in before I could think of the answer. It’s much harder than it sounds.
@off titir
@fade 1 1
@skip 40m cut
if home.mess | !roof
  @place mess
@fade 0 1
if ma_here
  > There were no trams. We walked, my mother and I, down the middle of Rabindra Sarani, where there is never any room, and there was room.
  ma: So. What did you see today?
  > I told her. It took as far as Girish Park.
@need energy -8
@need mood +10
@bars off
@goal off
@shot free

== late_meeting | Two Days
: if !met & book & day in 38..44 & near(farhad,10) & h in 10.5..19.4 & dow!=0 & walking
: goal See who has been at the book | Farhad’s stall | farhad
: open !met & book & day in 38..44 & dow!=0 & h in 10..19.4
: main
: cut
: ch 9
: prio 90
@music meeting 4
@cast titir farhad 0.7 -1.6 anim stand_hold
@cast farhad farhad 0 0
> Somebody was standing at the shelf, with her back to me and a brush through her hair, holding a book that was not for sale.
> She was looking at a page with a number on it, 108, and an hour, and one line in blue.
> “You were not there. It’s all right. I described you to the river.”
@shot two titir
titir: You’re late.
arko: … Ten minutes?
titir: {?day=38:A night~Some days}. Take off ten.
> I had thought that I should have a great deal to say. I had said it all already, in pencil.
if knows_name
  arko: Titir.
  titir.surprised: Who told you?
  arko: A proofreader. He says that the tail is wrong.
else
  titir: Titir. Like the bird.
  arko: It’s … not a hen.
  titir.surprised: A HEN?
@flag met
@rel titir +14
titir: What did you do, on the last evening?
arko: Nothing. I was somewhere else.
titir: Then you’ll have to go next year. It’s the only one on the list that I can’t explain to you.
farhad: You are both standing on Law.
titir: I’m going to Ghurni, for the winter. To learn the small dolls. That leaves nine thousand, eight hundred and ninety-one.
? She is looking at the cover, not at you
- “Go. It’s my town. I’ll write you the numbers.”
  @flag end_b
  titir.smile: With the hour. The right hour.
- “For two people it’s thirteen and a half years.”
  @flag end_a
  titir: I could come back on Saturdays. … It’s the same line.
- “Leave it on the shelf. See who picks it up.”
  @flag end_c
  titir: … She’d have charged them rent.
titir: Have you eaten?
> I hadn’t. I found that I could not remember when I had last been asked by somebody I could see.
@need mood +18
@off titir
@shot free
`;
