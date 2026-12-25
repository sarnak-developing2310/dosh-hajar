// Chapter 7: The Eyes. 10 to 15 October. A radio at four, water for a father, three strokes of a brush, and the goddesses leave by truck.
export default `
== mahalaya_radio | Four O’Clock
: if day=26 & h in 3.4..5.2 & walking
: goal Go down to the river before sunrise | Any ghat. The boys are going to Ahiritola and Bagbazar | ghat
: open day=26 & h in 3..6.4 & !seen.ghat_dawn
: main
: cut
: ch 7
: prio 90
@fade 1 0.3
@card Mahalaya | মহালয়া | Saturday, 10 October. Four in the morning
@music mahalaya 3
@fade 0 2
@loop radio 0.4
if in.mess
  @cast mashima me 1.5 0.2 anim sit
  @cast raja me 1.9 -0.9 anim sit
  > It came out of the brown wood exactly at four. Then the window opposite had it, and the one below, and the whole lane, half a second apart.
  > The same voice, every year, since before my mother was born. It went down Sitaram Ghosh Street like water finding its level.
  > Mashima had her eyes shut. Her lips were moving, half a second before the radio.
  > Raja had sworn he would not sleep. He lasted eight minutes, sitting up, with his mouth open, like somebody about to object.
  mashima: You have a father to give water to.
  arko: I’ve never done it. I don’t know the words.
  mashima: There is a man there for the words. You only have to bring the father.
else
  > I woke before it began. Then somebody’s radio had it, and the next house, and the next, half a second apart, all the way down the road.
  > The same voice, every year, since before my mother was born. There was not a light on anywhere, and everybody was awake.
  > A man was locking his gate very quietly, a small brass pot in his hand. He saw me at the kerb, and moved his head towards the river.
@off all
@fade 0 0.5

== ghat_dawn | Kshetramohan
: if day=26 & h in 4.4..7 & (near(ghat,55) | near(ahiritola,55) | near(babughat,60) | near(bagbazar_gh,60) | near(prinsep,60) | near(fairlie,40) | near(howrah_gh,50)) & walking
: main
: cut
: ch 7
: prio 92
@music mahalaya 2
@shot up 5
> Some hundreds of men stood in the river, up to the waist, with their backs to us, looking at the place where the sun was going to be.
@cast priest me 1.6 0.4 anim stand_hold
priest: Come in, come in. It’s warmer inside than out. For whom?
arko: My father.
priest: His name?
arko: Dilip Biswas.
priest: His father.
arko: Haripada.
priest: And his father?
> I did not know. I had come all this way into a river to find out that I did not know it.
priest: No name, no water. Ring somebody. They’re all awake.
@sound phone_call
> She picked it up before it rang.
ma/phone: Kshetramohan.
arko.surprised: I haven’t asked you yet.
ma: You are in the river, and it’s ten past five. What else would you ask me? He had a boat.
arko: What kind of a boat?
ma: How should I know what kind! The kind with water under it. He used to sing to it. Your father told me. Is it cold?
arko: No.
ma: … Tell him the tin roof is mended. He was worrying about the roof.
@sound phone_end
> So I said the three names. I put my hands together, and took up some of the river, and let it go again, three times.
if knows_puri
  > It runs through your fingers, however tight you hold them. That seemed to be the idea.
> I had put his watch in my shoe. When the edge of the sun came up, I went and looked. 5:41.
@shot from me -3 1.8 1.5 to me -3.4 1.7 1.8 look me 30 2 0 sec 9 fov 44 go
> It was 5:31. By his time the sun was ten minutes late. I could hear him say so.
@found 63
@need mood +14
@need clean +18
@rel ma +8
@flag tarpan
@off priest
@shot free 1.5
@goal See the eyes being painted | Kumartuli, the workshop of Nibaran Pal | workshop

== eyes | Three Strokes
: if day=26 & h in 5.8..21.5 & near(workshop,16) & (walking | inside)
: goal See the eyes being painted | Kumartuli, the workshop of Nibaran Pal | workshop
: open day=26 & h in 6..21 & !seen.eyes
: main
: cut
: ch 7
: prio 94
@fade 1 0.5
@bars
@music none
@fade 0 1.6
@cast kartik workshop 1.4 0.6 yaw -1.57 anim sit
@cast girl workshop 1.9 1.1 yaw -1.57 anim sit
@shot from workshop 4.6 1.6 3.4 to workshop 4.2 1.55 3.0 look workshop 0.6 1.9 0.4 sec 20 fov 36 go
> The lane was full to the walls. They had put a rope across. I was in the third row, behind a man with a child on his neck.
> She stood eleven feet high, finished in every fold, each finger, each hair. And where the eyes should be there was only smooth white clay.
> It is odd how much a face can do without them. It can do everything except notice you.
if job.clay | did.clay
  > I had carried that clay. I had made one of those fingers. I knew her as you know somebody you have only seen from the back.
> The old man climbed on to the stool. He dipped the brush, and drew the hairs to a point against the rim. Nobody had to ask us to be quiet.
> His hand went up, and stopped in front of her. And there it began to shake. Not much. As a leaf does, when you can’t feel any wind.
> Everybody in the workshop found something else to look at. They did it so politely that I understood they had all known, for a long time.
kartik.closed: …
> He looked at the hand for a while, as you look at a dog that has always been good. Then he got down off the stool.
> He turned the brush round, and held it out behind him, handle first, without looking. As if there could be no question who was there.
@shot from workshop 3.2 1.7 2.4 to workshop 2.9 1.7 2.1 look workshop 0.8 2.0 0.4 sec 16 fov 30 go
> A hand took it. There was blue on the elbow.
> I could see her back, and a knot of hair with another brush pushed through it. She did not dip. She waited until she had breathed out.
@sound brush
> One.
> Two.
> Then the third, the one in the middle, that goes upwards.
@music meeting 6
> I don’t know how to put it in accounts. There had been a very good statue in the room. And then there was somebody looking at us.
> Nobody clapped. The man in front of me took his child down off his neck, as you would if a person had come in.
> I found I had not been breathing. I began again, rather loudly.
@fade 1 0.8
@off girl
@fade 0 1
> By the time they let down the rope, the stool was empty. The brush was in its jar. The water in the jar was still going round.
> I went behind, where the straw shows. Nobody goes there. Low down, on the back of the goddess, in blue, as big as a coin, there was a bird.
if knows_name
  > A partridge. It had been standing in the long grass all this time.
  > The tail was still wrong.
else
  > Small. Fat. A hen, I thought. And then I thought: I know that hen.
@shot two kartik
kartik: You have dropped something?
arko: Who painted the eyes?
> He looked at me, through two lenses and a piece of thread.
kartik: Ask her. She is the only one who saw.
@rel kartik +12
@flag saw_eyes
@need mood +20
@found 70
@bars off
@shot free 1.5
@off all
@goal off

== eyes_job | For the Clay
: on work
: if job.clay & day in 18..25 & !seen.eyes_job
: ch 7
: prio 41
@cast kartik me 1.4 0.2 anim paint
@cast gour me 2.2 -0.8 anim lean
gour: On Mahalaya, keep the rope yourself. Third row and back. And when he goes up on the stool, look at the floor.
arko: Why?
gour: Because we do.
kartik: I am old, Gour, I am not deaf.
> He was cleaning a brush that was already clean.

== eyes_letter | Row Three
: if saw_eyes & book & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 28..33
: goal See what the book says | Farhad’s stall | farhad
: open saw_eyes & book & day in 28..33 & dow!=0 & h in 10..19.4
: main
: ch 7
: prio 67
@cast farhad farhad 0 0
@sound sting_reply
@music book 3
if awning='lent' | awning='shared' | confessed | confessed2
  @sheet eyes_knows
  > I read the first line again. Then I sat down on the kerb, among people’s feet.
  > She knew which one I was. She had known for some time.
  @flag she_knows
else
  @sheet eyes_guess
? There is only a little room at the bottom
- “I was not breathing before that. It had to go somewhere.”
  @rel titir +14
- “Your grandfather held it out without looking. I saw that also.”
  @rel titir +18
- “The tail is still wrong. H.M., proofreader, asks me to say so.” | if knows_name
  @flag tail
  @rel titir +16
@add letters
@need mood +10
@shot free

== eyes_missed | What They Said at the Stall
: if day in 28..31 & !saw_eyes & book & near(farhad,8) & h in 10.5..19.4 & dow!=0
: ch 7
: prio 58
@cast farhad farhad 0 0
farhad: You were not there on Saturday. My niece was. She does not cry, she says. It was the onions. In Kumartuli.
arko: What happened?
farhad: An old man gave somebody his brush.
@sheet eyes_missed
@add letters
@rel titir +4

== ferry_strike | Only Sitting Down
: if (day=30 & h>14 | day=31 & h<12.6) & (near(babughat,80) | near(ahiritola,70) | near(howrah_gh,80) | near(fairlie,60) | near(bagbazar_gh,70)) & walking
: ch 7
: prio 43
@cast driver me 1.5 0.3 anim squat
> Nine launches were tied up side by side, knocking together like cups. The crews were on the steps, playing twenty-nine.
"Launch man": No boat, brother. We are not angry. We are only sitting down.
arko: Since when?
"Launch man": Two o’clock. But really since August. That is the last time anybody was paid.
?
- “I came for the wind.”
  "Launch man": Wind is running normally. Wind does not belong to the cooperative.
  @need mood +3
- Sit down with them for a while
  > Somebody gave me a hand of cards to hold while he went for tea. It was a terrible hand. When he came back I was sorry to give it up.
  @need mood +5
  @need energy +3
- “The river will miss you.”
  "Launch man": The river has not noticed. The clerks have noticed. They are walking over the bridge now. They have seen it for the first time.
@off driver

== idols_leave | By Handcart, by Truck
: if day in 27..31 & (h>20 | h<3.2) & (near(workshop,40) | near(kt_lane,45)) & walking & !seen.idols_leave
: goal See the goddesses off | Kumartuli, after nine at night, until the fifteenth | kt_lane
: open day in 27..31 & (h>18 | h<3) & !seen.idols_leave
: main
: cut
: ch 7
: prio 76
@fade 1 0.4
@music dashami 3
@fade 0 1
@card The Goddesses Leave | কুমারটুলি | By handcart to Rabindra Sarani, then by truck
@shot from kt_lane 7 3.6 8 to kt_lane 6 3.2 5 look kt_lane 0 1.8 -4 sec 14 fov 46 go
> Twenty-two men and one word, which was “Ho”. They brought her out sideways, as you would carry a wardrobe that you were in love with.
> The lane is nine feet wide. She has ten arms. She came out like somebody getting off a full bus, a little at a time, apologising to nobody.
"Man with a bamboo": Wire! Wire! Mind her crown! Who is on the left? Nobody is on the left! You! Thin one!
?
- Take the bamboo on the left
  @hero carry
  @need energy -10
  @need mood +8
  @flag carried
  @rel kartik +10
  > It is not the weight. It is that all twenty-two of you have to be the same height.
  > I had her elbow against my ear the whole way to the big road. It smelled of river and glue.
- Hold up the electric wire with a stick
  @need mood +6
  @flag held_wire
  > My job was to stand on a drum and lift the whole lane’s television out of the way. She passed underneath with a hand’s breadth over.
- Stay by the wall
  > An old woman next to me had brought a chair down into the lane. She had seen them off every year since she was married.
  > “And not one of them has ever written,” she said.
> On Rabindra Sarani the trucks were waiting, with straw on the floor and their engines talking.
@cast girl kt_lane 6 -7 anim sit
> When the ropes were tied somebody climbed up beside her, sat down in the straw, and took hold of one clay hand, so that it should not knock.
> The truck began to move. There was a street lamp, and then a dark place, and then a street lamp. Blue elbow.
? One street lamp, perhaps two
- Shout: “The tail is still wrong!” | if knows_name
  @flag tail_shout
  @sound dhak_roll
  > The drums had started, but a truck is only a truck. Her head came round. I think that she laughed. It may have been the road.
  @rel titir +16
- Shout: “Titir!” | if knows_name
  @flag name_shout
  > Three people looked round. It is quite a common name, it turns out, among people who are not her.
  > She had sat up very straight. She did not look back. But she lifted the clay hand, a little, by the wrist, and waved with it.
  @rel titir +10
- Lift one hand
  @hero wave
  > She lifted hers. I mean she lifted the goddess’s. It waved to me once, from the wrist, and the truck turned into the lights.
  @rel titir +8
- Do nothing. Watch till it turns the corner
  > I counted eleven trucks that week, I was told afterwards. That night I counted one.
@flag trucks
@need mood +10
@off all
@shot free 1.5

== empty_workshop | Eleven Rectangles
: if day in 31..33 & h in 8.5..20 & (near(workshop,12) | in.kumartuli) & walking | day in 31..33 & h in 8.5..20 & in.kumartuli
: main
: ch 7
: prio 64
@cast kartik me 1.5 0.2 anim sit
@shot two kartik
> The workshop was as big as a railway station. I had never seen the floor. There were eleven clean rectangles on it, where they had stood.
kartik: Sit. Not there. That one is still drying in my head.
@sound tea_pour
kartik: Every year I think I shall sleep now. Every year I sit here and count.
?
- “How many have you made?”
  kartik: My wife knew. I make. She counted.
- “Does it hurt, when they go into the river?”
  kartik: They come from the river. Seventy-eight years I have been borrowing the same mud.
- “Where is …”
  kartik: Asleep. Eleven pairs of eyes. She sleeps like a sack of plaster. You may lower your voice, or you may not. It makes no difference.
> He was holding his cup with both hands. There were marks on the wall behind him, in black ink, small and upright: streets, and hours.
kartik: My wife. From that bed. I know this lane. She knew where everything was in the whole city, and what time it was there.
kartik: There was a book.
arko: It’s in a dry place.
kartik.surprised: You know it?
arko: Between “Boiler Inspection” and a timetable. It’s the driest place in College Street.
> He nodded for some time. It was the nod of a man checking a column that he had been afraid to add up.
kartik: She’ll go to Ghurni in the winter, that girl. To learn the small dolls. She has not told me. I have not told her that I know.
@flag ghurni
@rel kartik +14
@need mood +7
@shot free

== prepare_for_ma | A Guest in Two Days
: if day in 30..32 & h in 7..22.8 & roof & !ma_here & (in.mess | near(mess,14) | !home.mess)
: main
: ch 7
: prio 52
if home.mess
  @cast mashima me 1.4 0.2 anim sit
  mashima: And where were you going to put her? On the water tank?
  arko: I thought a hotel, near the station. For the six nights.
  mashima.angry: A hotel. With a mother.
  mashima: She will be in my room. The bed is a double bed. The other half has been free since 2004.
  ?
  - “I can’t let you do that.”
    mashima: Let? Whose house is it?
  - “She talks in her sleep. About quantities.”
    mashima.smile: Then at last there will be some conversation.
  @flag ma_at mashima
  @rel mashima +6
  @off mashima
elif home.room | home.flat
  > I had a room. I had a door, and a key to it, and one mattress. I decided that I had always preferred the floor.
  @flag ma_at own
else
  > No guests, said the notice over my bed. I rang the only number I had for a proper house.
  mashima/phone: Six nights? She will be in my room. Bring her here from the station. Do not let anybody carry her bag but you.
  @flag ma_at mashima
  @rel mashima +6
> I washed the window. I washed the other shirt. I found that I owned four things that needed hiding, and that there was nowhere to hide them.
if cup
  > On the sill stood a clay cup, from the fourteenth of September. I put two marigolds in it. I took them out again. Then I put them back.
@goal Meet Ma at Sealdah | Friday the sixteenth, 5:50 in the evening | sealdah
`;
