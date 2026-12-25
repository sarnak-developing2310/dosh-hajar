// Chapter 2: The Third Stair. 15 to 18 September. A door that shuts at eleven, an answer in blue pencil, and kites.
export default `
== shelf_first | The First Answer
: if near(farhad,7) & h in 10.5..19.4 & dow!=0 & book & day in 1..20 & ago.book>12 & walking
: goal See if anybody has answered | Farhad’s stall | farhad
: open book & ago.book>12 & h in 10..19.4 & dow!=0 & day<20
: main
: ch 2
: prio 66
@cast farhad farhad 0 0
@shot two farhad
farhad: You are the boy who puts things back.
arko: Has anybody …
farhad: I sell books. I do not read other people’s letters.
farhad: It has been moved four centimetres to the left.
@music book 2
@sound sting_reply
@sheet reply_32
> I read it standing up. Then I read it again, in case it had got longer.
farhad: Good news?
if w32=2
  arko: She says you are not to be trusted with your own stock.
  farhad.laugh: That is true. That is extremely true.
else
  arko.smile: She says it doesn’t count.
  farhad: And you are smiling.
? What do you write under it?
- “Then I will find one that does.”
  @flag tone bold
- “You wrote the hour as well. So we are both strict.”
  @flag tone strict
- “I am new here. Which way is 33?”
  @flag tone plain
@sound pencil_line
@letter one
@add letters
@rel titir +5
farhad: Pencil, five rupees.
arko: I bought one yesterday.
if stole_pencil
  farhad: No. You did not.
  ?
  - Pay for it | cost 5
    @unflag stole_pencil
    arko.shy: I’m sorry, Chacha.
    farhad: For what? You wrote one line. One line is about five rupees.
    @rel farhad +6
  - Say nothing
    > He did not say anything either. He has a shelf for that sort of silence.
    @rel farhad -4
else
  farhad: And I am proud of you. I say it to every student. Every day somebody has lost it.
@need mood +5
@shot free 1.2
@goal off

== mashima_interview | The Gas Bill
: on talk:mashima
: if !home & !mess_ok
: goal Ask about a bed | Dutta Mess, Sitaram Ghosh Street. By the month | mess
: open begun & !home & h in 7..22.5 & day>0
: main
: ch 2
: prio 50
@shot two mashima
mashima: You are standing on the mat.
arko: Sorry.
mashima: Stand on it. That is what it is for. You have come about the room.
arko: I have come about the …
mashima: It is not a room. It is a bed, a shelf and half a window. Two thousand three hundred a month, five hundred to hold.
mashima: Name. Home. Father.
arko: Arko Biswas. Krishnanagar. My father isn’t living.
mashima.calm: Mother?
arko: She cooks for a school. A hundred and eighty children.
mashima: Then you know what a meal costs. Good. Half my boys think rice is a kind of weather.
mashima: And the work?
?
- “I have an interview tomorrow.” | if !job
  @flag lied_job
  mashima: With whom?
  arko: A company.
  mashima: And what does this company do?
  arko: … Interviews.
  mashima: Hm.
- “Not yet.” | if !job
  @rel mashima +8
  mashima: “Not yet” is an answer. The last four all had an interview tomorrow. It must be a very tired company.
- “I have work. {job}.” | if job
  @rel mashima +10
  mashima: Already? And they pay, or they only say thank you?
  arko: They pay.
  mashima: Then you are ahead of my nephew.
mashima: Rules. One. The door shuts at eleven. Not “around” eleven. It is a door. It has two positions.
mashima: Two. Meals are counted the night before. If you say yes and do not eat, you pay, and I am insulted.
mashima: Three. No cooking in the room, no guests on the stairs, and no trumpet.
arko.surprised: Trumpet?
mashima: There was a boy. In 1998.
mashima: And do not try to come in quietly. The third stair is a friend of mine.
@sheet mess_rules
if money<2800
  mashima: You are counting. I can hear it.
  ?
  - “Can I give it in two parts?”
    mashima: Half now, and the other half with the first salary. I will write it down, and I will also remember it. The second is worse.
    @flag mess_half
  - “I’ll come back when I have it.”
    mashima: The bed will wait till Sunday. The roof is empty tonight. One night. Stars extra.
    @flag mess_roof
@flag mess_ok
@rel mashima +10
@emit story:mess_ok mess_amherst
? A bed, a shelf and half a window
- “I’ll take it.” | Two thousand eight hundred, with the deposit | if !mess_half & !mess_roof
  @rent mess_amherst
- “I’ll take it.” | Fourteen hundred now | if mess_half
  @rent mess_amherst
- “Can I think about it?”
  mashima: Think. The bed will not run after you.
if rented
  mashima: Shoes there. Umbrella there. Not on the shoes.
  @goal off
else
  @goal Take the bed at Dutta Mess, or keep looking | Mess, PG or hostel: it only has to have a door | mess
@shot free

== mess_take | Still There
: on talk:mashima
: if mess_ok & !home & h in 7..22.5
: again 0.05
: ch 2
: prio 49
~ mashima: It is still there. It has been dusted. I do not know why I dusted it.
~ mashima: One boy came. He asked where he could plug in his “set-up”. The bed is still there.
~ mashima: You have come back. They do, or they don’t. Well?
? The bed by the half of the window
- “I’ll take it.” | Two thousand eight hundred, with the deposit | if money>=2800 & !mess_half
  @rent mess_amherst
- “In two parts, Mashima?” | Fourteen hundred now, the rest with the first salary | if money>=1400
  @flag mess_half
  mashima: Two parts. I will write it down, and I will also remember it. The second is worse.
  @rent mess_amherst
- “Not yet.”
  mashima: Then stand there and get wet, or go somewhere and get dry. The stairs are not a waiting room.
if rented
  mashima: Shoes there. Umbrella there. Not on the shoes.
  @goal off

== raja_meets | Half a Window
: if home.mess_amherst & in.mess & (h>19.5 | h<1)
: main
: ch 2
: prio 45
@cast raja me 1.6 0.3 anim lean
@shot two raja
raja.grin/wave: You are the new half of the window.
arko: Arko.
raja: Raja. Murshidabad. I sleep there, my socks sleep there, and that corner is under discussion with a lizard.
raja: What do you do?
?
- “I’m looking.” | if !job
  raja: Good. So you still think there is something to find.
- “{job}.” | if job
  raja: From when? Yesterday? And you say it like that already. “{job}.” Very good.
- “What do you do?”
  raja: I asked first. … I move other people’s dinners from where they are cooked to where they are cold.
raja: Forty minutes from the kitchen to the door, or it comes out of my stars. Do you know how many flights there are in Kasba?
arko: No.
raja: All of them.
> There was a blue office lanyard round his neck, with no card in the holder. He saw me see it and put it in his pocket.
raja: That is for the breeze. Eat something? I have half a cold biryani. Somebody in Beleghata moved house during the forty minutes.
?
- Eat it with him
  @need hunger +34
  @need mood +4
  @rel raja +12
  > It was the best thing I had eaten since I left home. I have not told Ma this, and I would like it to stay that way.
- “I’ve eaten.”
  raja: Nobody who says it that fast has eaten. I’ll leave it on the sill. If it is gone in the morning, it was the lizard.
  @rel raja +5
raja: Listen. Friday. Do you fly?
arko: Fly what?
raja.surprised: Kites! Friday is Vishwakarma. That roof, there, with the two water tanks: those are the Bhaduris.
raja: Eleven years this house has not cut a Bhaduri kite. I have been here for four of them. I take it personally.
@flag raja_kite
@off raja

== mess_first_night | Eleven O’Clock
: if home.mess_amherst & in.mess & seen.raja_meets & h>22.9
: quiet
: ch 2
> At eleven I heard the bolt go across. Then the third stair, twice, then a voice in the dark saying, “Bikash. Two minutes past.”

== bablu_first | Ninety Percent
: on talk:bablu
: if begun
: goal Ask at the tea stall about work | Bablu-da, by Mahakaran. Everybody passes there | bablu
: open !job & day in 1..12 & h in 6..19.4 & dow!=0 & roof
: main
: ch 2
: prio 50
@shot two bablu
bablu/pour: Clean shoes, no bag from an office, and you read my price board twice. You are looking for work. Ninety percent.
arko: What is the other ten?
bablu: Police.
bablu.grin: Ten rupees.
?
- Tea | cost 10
  @sound tea_high
  @hold arko cup
  @need hunger +4
  @need mood +3
  @flag had_bablu_tea
  > He poured it from as high as his arm would go. It fell a full metre and landed without a sound, like a cat.
- “Nothing, thank you.”
  bablu: Nothing is also ten rupees. No, no. Stand. A stall with a customer gets customers. You are working for me already.
arko: Is it always this crowded?
bablu: Nine to eleven, the clerks. Eleven to one, the clerks who have finished with the clerks. After five, everybody, and their football.
bablu: Will it rain at four? Seventy percent. Will the metro reach before the elections? I do not say percentages about God.
arko: And work? What percentage?
bablu.calm: In one week, sixty. In two weeks, eighty-five. In a month, everybody has something. It may not be what they came for.
bablu: Read the papers pinned behind you. And if a man asks you for money to give you work, what is he?
?
- “A businessman.”
  bablu: Exactly. And whose business are you?
- “A thief.”
  bablu: No. A thief is in a hurry. This one will give you a receipt.
@rel bablu +10
if !job
  bablu: If you can wash glasses without counting them, come at half past six one morning and we will see.
> There was a plank over the stall, planed smooth and quite blank. Everything else on that wall had a name on it.
arko: Your board is empty.
bablu: Not empty. Waiting. Six years I have had the paint.
@flag bablu_board
if !job
  @goal Find work | Ask Bablu-da for a morning, or look for a paper on a wall: লোক চাই, hands wanted | bablu
@shot free

== kite_eve | Thread
: if day in 2..3 & home.mess & h in 18.5..22 & (near(mess,60) | in.mess)
: ch 2
: prio 30
@cast raja me 1.5 0.2
raja.worried: Emergency. We have nineteen kites and no thread. The Bhaduris have bought all the thread in Hatibagan. I am telling you this calmly.
arko: How much is thread?
raja: Cotton, a hundred and twenty the reel. Not the glass one. The glass one cuts birds, and Mashima’s nephew.
?
- Put in sixty | cost 60
  @flag kite_share
  @rel raja +8
  raja.grin: Partner! I will put your name on one. No. On two.
- “I’ll carry the reel. I can’t pay for it.”
  @rel raja +4
  raja: The reel man is half the kite. Nobody claps for him, that’s all.
- “I may have work on Friday.”
  raja.sad: On Friday? Who works on Friday? Even the lathes have the day off.
raja: Friday. From two o’clock. If the wind is from the south, we are over Thanthania in a minute.
@off raja

== kites | Friday, From the Roof
: if day=4 & h in 13.5..17.6 & (in.mess | near(mess,40))
: goal Go up to the roof | Vishwakarma Puja. Kites from two till the light goes | mess
: open day=4 & h in 12..17.5
: main
: cut
: ch 2
: prio 80
@fade 1 0.5
@music walk 2
@fade 0 1
@card Vishwakarma Puja | বিশ্বকর্মা পুজো | Friday, 18 September. The tools rest
@shot from mess 6 14 4 to mess 9 17 -8 look mess 30 34 -60 sec 8 fov 52 go
> On the day of the god of tools, nobody touches a tool. So the whole city goes up on the roof and touches the sky instead.
@cast raja me 1.4 -0.6 anim look_up
@cast bubai me 1.8 0.9 anim look_up
@shot two raja
raja.grin/look_up: South wind! What did I say? Bubai, count.
bubai: I am counting. You are losing four–nil.
bubai: Thamma says I may be on the roof if I stay away from the edge, the tank, and Raja-da’s language.
arko: Who is Thamma?
bubai: You pay her rent. I am Bubai. I am from Lake Gardens. I have been sent to the ancestral home.
?
- Take the thread
  @need energy -4
  > It pulled. I had forgotten that. You think you are holding a kite, and then you understand which way round it is.
  raja: Loose, loose! Don’t fight him, invite him!
- Hold the reel for Raja
  > The reel ran in my hands like something small and alive. It smelled of glue and pencils.
- Sit with Bubai and count
  bubai: That is forty-one red ones, and one with a face. I am not counting the ones in trees. They have retired.
raja.worried: That is theirs. The black one with the white moon. That is Bhaduri Mejo-babu himself. He is sixty-four. He has no pity.
bubai.surprised: He is coming down on us!
? The black kite drops out of the sun
- “Give him thread. All of it.”
  @flag kite_won
  > We let go of everything.
  > Our kite fell backwards like a man off a chair. His went over the top of it, and stopped being attached to anything.
  @sound kids
  raja.laugh/clap: BHO-KATTA!  || ভো-কাট্টা!
  bubai: Bho-katta! Bho-katta! That is one–nil in eleven years!
  > On the far roof an old man in a vest put his hand to his forehead and looked at us for some time. Then he bowed.
- “Pull!”
  > It was the wrong word. There was a small dry tick, no louder than a pencil breaking, and the thread came down on us out of the empty air.
  raja.sad: Bho-katta.  || ভো-কাট্টা।
  bubai: They are shouting it at us, Raja-da. You don’t have to say it as well.
  raja: Eleven years and one afternoon.
> There was one kite left, a white one. I had a pencil in my pocket.
? What do you write on it?
- “33?” | It is the next one with nothing beside it
  @flag kite33
  bubai: Thirty-three what?
  arko: I don’t know yet.
  bubai: Then it is a bad sum.
- “Arko was here”
  @flag kitename
  raja: Where? You are here. The kite will be in Baranagar.
- Nothing. Just let it go
  @flag kiteblank
> There is one more thing you can do with a kite, when the light is going and you have finished with winning.
@shot from mess 4 13 3 to mess 2 15 -6 look mess -40 60 -160 sec 9 fov 46 go
> You bite through the thread.
if kite33
  > It went north, towards the river, very steady, as though it had been given an address.
else
  > It went north, towards the river, and got smaller, and I have no idea at what moment I stopped seeing it.
@sound conch
raja.calm: Every year I think, this time I’ll watch it till it lands. Nobody has ever seen one land.
@need mood +12
@rel raja +10
@rel bubai +12
@flag flew
@shot free 1.5
@fade 1 0.6
@off all
@fade 0 0.8

== kites_missed | Bho-katta
: if day=4 & h in 17.8..19.5 & !seen.kites & walking
: quiet
: ch 2
> There had been shouting on the roofs since two. A cut kite hung on the tram wires, and three boys were discussing it like surgeons.

== kite_letter | It Landed
: if kite33 & near(farhad,8) & day in 5..12 & dow!=0 & h in 10.5..19.4 & seen.shelf_first
: ch 2
: prio 58
@music book 2
@cast farhad farhad 0 0
farhad: There is something in the boiler inspection for you. It is wet. I have put blotting paper under it.
@sheet reply_kite
@found 33
> Nobody has ever seen one land. I stood there with the blotting paper in my hand.
? Under it you write
- “Then 33 is yours. I only posted it.”
  @rel titir +6
- “What did it look like, coming down?”
  @flag asked_kite
  @rel titir +8
@letter kite
@add letters
@need mood +8
`;
