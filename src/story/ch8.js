// Chapter 8: Ma. 16 to 18 October. She comes at 5:50 on Friday. He was lost here a month ago; now he walks in front.
// The evening of the 17th is rain, a kitchen, and nothing else. Nothing outside the house is shown or spoken of. Keep it so.
export default `
== ma_arrives | 5:50
: if day=32 & h in 17.2..21.5 & near(sealdah,45) & walking
: goal Meet Ma at Sealdah | The 5:50, this evening | sealdah
: open day=32 & h in 12..21.5 & !seen.ma_arrives
: main
: cut
: ch 8
: prio 95
@flag ma_here
@fade 1 0.4
@place sealdah
@music ma 3
@loop station_hall 0.4
@fade 0 1.2
if h>18.4
  > I was late. The 5:50 had been the 5:46, for once, and I had been waiting in the wrong place, looking the wrong way, with great attention.
  @cast ma sealdah 1.6 0.5 anim sit
  > She was sitting on her bag, below the clock, exactly where I had stood on the fourteenth of September, with her feet together.
else
  > Everybody had come home for the Puja, or was going home for it. I stood on the third step, looking for a person who comes up to my shoulder.
  @cast ma sealdah 1.6 0.5
  > The crowd went round something, the way water goes round a stone. It was my mother, standing still, holding her bag with both hands.
@shot two ma
ma: You have become thin.
arko.smile: It’s the light. Have you eaten?
> She had opened her mouth to say it. She found that I had already used it.
ma.surprised: … I had puffed rice at Ranaghat.
arko: That’s not food.
ma.laugh: Listen to him!
if helped_ramdin
  @cast ramdin sealdah 2.2 1.4
  ramdin.smile/namaskar: Two-one-four. No charge. Your son has carried half a wedding with me, Mataji.
  ma: Whose wedding?
  arko: I’ll tell you. It’s a long … it’s about thirty steps.
  @off ramdin
ma: Is it always so loud?
arko: No. Usually there are people.
> She took hold of my sleeve. Two fingers, just at the hem. The way you hold the thread, when the kite is very far up.
ma.worried: When I came before, it was mostly a corridor.
arko: I know. Come. This way. No, Ma. This is out.
@flag with_ma
@follow ma on
@need mood +12
@shot free
@goal Take Ma home | {?ma_at='own':To {home}~To Mashima’s, Sitaram Ghosh Street}. Walk, or choose a ride. You know the way | mess

== guide_walk | On the Left
: if with_ma & ago.with_ma>0.02 & walking & !near(sealdah,60)
: quiet
: ch 8
: prio 20
arko: Keep to the left, Ma. The right belongs to the buses.
ma: And the middle?
arko: To the cows and the Members of Parliament.

== guide_lost | The Same Cat
: if with_ma & ago.with_ma>0.35 & walking & !near(mess,250)
: quiet
: ch 8
: prio 12
ma: We have passed that sweet shop.
arko: It’s another one.
ma: It has the same cat.

== guide_metro | It Does the Rest
: on board:metro
: if with_ma
: quiet
: ch 8
: prio 20
ma: The stairs were moving.
arko: You did it very well.
ma: I stood still, and it did the rest. It is the first thing in this city that has.

== guide_tram | Like a School
: on board:tram
: if with_ma
: quiet
: ch 8
: prio 20
ma: It has a bell like a school.
arko: Six rupees each.
ma: And it goes slowly! Dilip would have liked this. He could have missed it, and caught it at the next stop.

== guide_taxi | The Meter
: on board:taxi board:auto board:rickshaw
: if with_ma
: quiet
: ch 8
: prio 20
ma.worried: Arko. It’s going up. The number. While we are standing still.
arko: It does that.
ma: Tell him we have seen it.

== guide_bus | To the Back
: on board:bus
: if with_ma
: quiet
: ch 8
: prio 20
ma: Why is he hitting the bus?
arko: Twice means go.
ma: And if it doesn’t want to?

== guide_how | How Do You Know
: if with_ma & ago.with_ma>0.15 & walking & near(mess,420) & !near(mess,60)
: quiet
: ch 8
: prio 16
ma: How do you know all this? Which side, which gate, which one will cheat you?
arko: I was lost in all of it, once each.

== ma_mashima | Two Kitchens
: if with_ma & near(mess,16) & h<24
: main
: cut
: ch 8
: prio 93
@unflag with_ma
@follow ma off
@fade 1 0.4
@place mess
@cast mashima mess 0.8 0.9 anim idle
@cast ma mess -0.9 0.8 anim idle
@fade 0 1
@shot from mess 2.6 1.6 -3.4 to mess 2.2 1.6 -3.0 look mess 0 1.3 0.8 sec 14 fov 36 go
mashima: You are the mother.
ma: I am his mother.
> They looked at each other for some time, like two people who have each brought the same dish.
mashima: Shoes there.
ma: I know where shoes go.
mashima: … He eats very little.
ma: He eats like a horse. What do you put in the posto?
mashima: Posto.
ma: Nothing else?
mashima.angry: What else?
ma: A little of the green chilli, broken, not cut. At the end. After you’ve switched it off.
> I had seen Mashima face the Corporation, the lizard, and a boy with a trumpet. I had never before seen her put something down.
mashima: Come inside. Raja! The good stool!
@fade 1 0.8
@off all
@skip 2h cut
@fade 0 0.8
> At eleven I heard the bolt go across, and then, through two walls, the two of them laughing. It went on and on.
> I think that it was about my father.
if ma_at='own'
  > At midnight I took her back to {home}.
  > She looked at the mattress, the window, the things on the sill, and touched them one after another.
elif home.mess
  > The third stair didn’t say a word when I went up. Nobody would have heard it.
else
  > I went back to {home} by myself. The seat beside me on the way had a dent in it.
@need mood +10
@need hunger +40
@goal Show Ma what she asked for | The Medical College gate, tomorrow morning | medical
@shot free

== ma_medical | Sixty-two Steps
: if day=33 & h in 6..14.6 & near(medical,30) & ma_here & walking
: goal Show Ma what she asked for | The Medical College gate, this morning | medical
: open day=33 & h in 5..14.4 & ma_here & !seen.ma_medical
: main
: cut
: ch 8
: prio 88
@fade 1 0.4
@place medical
@cast ma medical 1.2 0.6
@fade 0 0.9
@shot two ma
> Of the whole city, this was the one place she had asked to see. She had put on her good sari for it.
ma: It’s smaller.
arko: The gate?
ma: The gate, the road, the trees. I had it down as very big. I think I was looking up.
> She went in, and up, holding the rail. Her lips were moving.
ma: Sixty, sixty-one. Sixty-two. There. I told you. He said I had made it up.
> The landing had a yellow wall. She put her palm flat on it.
ma: It was green.
> There was a place by the switch where the yellow had come off, no bigger than a stamp. Under it, it was green.
@hold ma none
ma.smile: So.
> That was all she said about it. She stood there until somebody asked us if we were lost. “No,” said my mother. “We are visiting.”
@need mood +8
@rel ma +12
> At the gate she looked up and down the pavement.
ma: There was a man here. With a kettle. I had no change, it was four in the morning, and he gave me tea.
ma: I said, how will I pay you? He said, “Ninety percent of people come back.” I never came back.
?
- “I know where he might be.”
  @flag bablu_hunch
  arko: He pours it from a long way up?
  ma.surprised: As if he were trying to lose it.
  @goal Take Ma for tea | By Mahakaran. Saptami or not, he is there till noon | bablu
- “He’ll have forgotten, Ma.”
  ma: I expect so. I haven’t.
@flag seen_medical
@off ma
@shot free

== ma_bablu | From the Same Height
: if ma_here & day in 33..36 & near(bablu,14) & h in 6..16 & walking & (h<14.6 | day!=33)
: main
: cut
: ch 8
: prio 86
@cast ma bablu -1.4 0.7
@cast bablu bablu 0 0 anim pour
@shot two bablu
bablu.grin: Aha! No, don’t tell me. The forehead. Mother. A hundred percent.
bablu: One moment, Mashima. For you, a new cup.
@sound tea_high
> He lifted the kettle over his head, as he always does, and let it go. It fell a metre, and arrived.
> My mother didn’t look at the tea. She was looking at his arm.
ma: Have you been here long?
bablu: Six years, here. Before this, eleven, at a hospital gate. Nobody there can taste what he is drinking. I came for the criticism.
ma.calm: What do I owe you?
bablu: Ten rupees. But today …
ma: Two cups. This one, and one other.
> She put down a twenty. It was an old one, very soft, and it smelled of rice. She had kept it back from the tin.
> He looked at the note, and at her, and his mouth moved, once. For the first time since I have known him, he did not give a number.
bablu: … Come back any time, Mashima.
ma: Ninety percent, I said to myself. Somebody should bring it up to ninety-one.
@need mood +14
@rel bablu +14
@rel ma +6
@flag bablu_paid_ma
> On the way back she said only, “He pours from the same height.” I didn’t ask, and she didn’t say. I know my mother.
@off all
@shot free

== ma_book | The Girl Who Presses
: if ma_here & day in 33..36 & near(farhad,12) & h in 9..16.5 & walking & book & (h<15 | day!=33)
: main
: ch 8
: prio 84
@cast ma farhad -1.2 1
@cast farhad farhad 0 0
farhad/namaskar: So you are the mother of the pencil.
ma: Of the what?
farhad: This week I am open for exactly one customer. Sit, please. Not on Law. Law is damp.
> She read it slowly, with a finger, the way she reads the gas bill. I pretended to look for something among the timetables.
ma: This one had good handwriting. And opinions.
arko: That was the grandmother.
ma: And this one? The girl.
arko: How do you know that it’s a girl?
ma: She presses harder when she is pleased. Look. Here, she has nearly gone through.
> It was the page with my kite on it.
if letters<3
  > Or it was the page after. I have never been able to find it again.
ma: And the old lady asked her every day what she had seen?
arko: Every morning.
ma: Hm. … I only ever asked you about rice.
arko: It’s the same question, Ma.
ma: Is it?
> She shut the book, and wiped the cover with the end of her sari, though there was nothing on it.
@rel ma +10
@need mood +8
@flag ma_read
@off all

== rain_starts | Bring In the Washing
: if day=33 & h in 15.4..17.9 & walking & !seen.khichuri
: quiet
: main
: ch 8
: prio 89
> At half past four the sky over the tanks went the colour of slate. Every woman on every roof put out one hand, palm up, at the same time.
@goal Go home before the rain | Ma has asked what is in the kitchen | mess

== khichuri | Seven Ninetieths
: if day=33 & h in 16.4..23.6 & (walking | inside)
: goal Go home before the rain | Ma has asked what is in the kitchen | mess
: open day=33 & h in 15..23.5 & !seen.khichuri
: main
: cut
: ch 8
: prio 96
@fade 1 0.6
@place mess
@music home 3
@loop rain_window 0.8
@cast ma me 1.6 0.5 anim lean
@cast mashima me 2.1 -0.7 anim sit
@cast bubai me 1.2 -1.4 anim squat
@cast raja me 2.8 0.4 anim lean
@fade 0 1.4
> It came down at a quarter past five and did not stop. By six there was only the kitchen, one bulb, and the sound of it on the roof.
ma: Rice, dal, potatoes, one cauliflower. How many are we?
raja: Fourteen, Mashima. Fifteen, if the lizard is eating.
> She looked at the pot. She looked at the tin of rice. She stood there with a cup in her hand, and did not move.
arko: What is it, Ma?
ma.worried: I don’t know how to cook for fourteen.
mashima: What do you mean? You cook every day.
ma: For a hundred and eighty! Eighteen kilos of rice, nine of dal, six handfuls of salt. That I know. For fourteen, I have no idea.
> Nobody could think of anything to say. And then a voice came from under the table.
bubai: Fourteen over a hundred and eighty.
raja: What?
bubai.surprised: Seven ninetieths! It’s seven ninetieths! … Somebody needs a seventh!
> He came out with flour in his hair and a face like Archimedes.
bubai: Rice, eighteen kilos. Into ninety parts is two hundred grams. Seven of them. One kilo four hundred!
ma: And the dal?
bubai: Half! Seven hundred! And salt … six handfuls … seven-fifteenths of a handful.
ma: Of whose hand?
> He thought about that with his whole forehead.
bubai: Yours. But closed a little.
@sound stir
? There is a knife, and there is the cauliflower
- Cut the cauliflower
  ma: Not like that. Like flowers, not like firewood. … Who taught you to hold a knife?
  arko: You did.
  ma: I must have been busy.
- Hold the lid while she does the spices
  @sound fry
  > Cumin, bay leaf, two dry chillies. When the ghee went in the whole house turned round, floor by floor, and came downstairs.
- Lay the leaves on the floor with Raja
  raja: At home, in Murshidabad, this rain … my mother makes it with new potatoes, so small you eat them like peanuts.
  raja: I should ring her. Not for the office. Just like that.
@fade 1 0.6
@skip 1h cut
@fade 0 0.8
@sound ladle
> We sat along the wall on the floor. It was yellow, and it steamed, and there was a fried egg on each one, like a small sun with bad edges.
mashima: … Hm.
ma.worried: Is it salt?
mashima: It’s a seventh short of nothing.
@need hunger +70
@need mood +18
> There was rain on the roof, and rain in the drain, and rain on the bucket somebody had left in the yard, which had a note of its own.
@off raja
@off bubai
> Later, when the others had gone up, she sat with her back against the warm side of the stove.
ma: That cousin of Subir’s. He was so helpful, on the telephone. Every day something new.
if truth_cousin
  arko: I told you there wasn’t one, the first night.
  ma: I know. I only miss him.
else
  arko: … Ma.
  ma: Nobody is that helpful. I knew at “It’s a small family.”
if lied_job
  ma: And the interview with the company that did interviews. Kanaklata-di told me that one. We laughed till she had to sit on the floor.
if knows_puri
  ? You have the slip in your shirt pocket
  - Put it on the floor between you
    > “Puri, sleeper, two lower berths.” The rain had got at one corner.
    ma: Oh, that. That’s an old shopping list.
    arko: Rekha-mashi rang me.
    ma: That woman. Chillies, tomorrow, in both compartments.
    > She folded it up again along its folds.
    ma: The sea is not going anywhere. You were.
    @flag slip_out
    @rel ma +15
  - Leave it where it is
    > I left it there. I think she could see it through the cloth. She looked at that pocket once, and then very carefully at the stove.
    @flag slip_kept
    @rel ma +6
> I waited for it. It was past ten, and she always asks at about ten.
ma: So. … What did you see today?
> She said it carefully, like a word out of somebody else’s language.
?
- “A green wall, no bigger than a stamp.” | if seen_medical
  ma: I saw that too.
  arko: Then it counts double.
- “Seven ninetieths.”
  ma.laugh: That boy will be a great nuisance to somebody.
- “You, not knowing what to do with a cup of rice.”
  ma: Don’t tell them at the school.
arko: And you? Have you eaten?
ma: Go to bed.
@rel ma +10
@found 88
@fade 1 1
@off all
@until 23.4
@fade 0 1
@goal off
@shot free

== saptami_river | It’s Not the Sea
: if ma_here & day in 34..36 & h in 5.2..18.2 & (ride.ferry | near(ahiritola,45) | near(howrah_gh,45) | near(babughat,60) | near(bagbazar_gh,55) | near(ghat,50) | near(prinsep,80) | near(fairlie,45))
: goal Take Ma to the river | Any ferry, any ghat. Stand at the front | ahiritola
: open ma_here & day in 34..36 & h in 5..18 & !seen.saptami_river
: main
: cut
: ride
: ch 8
: prio 87
@cast ma me 1.0 0.7
@music river 3
> The rain had washed the whole sky, and hung it out. You could see each window on the other bank.
if day=34 & h<9
  > A priest and two drummers were bathing a young banana tree. They had wound a red-bordered sari on it, and it looked shy.
  ma: That’s the new bride. Every year she is new. Imagine.
ma: So this is it.
> I had found her a place with nobody in front. The wind came straight up the middle of the river, and took hold of her sari and her hair.
@shot from me -2.6 1.9 1.8 to me -3.2 2.2 2.2 look me 24 1 0 sec 14 fov 46 go
> She had it all over her face. She did not put up her hand.
if sea_plan
  arko: It comes from the sea. All this water. Twice a day it turns round and comes back up here to have a look.
  arko: Somebody told me. A hundred and thirty kilometres. It’s salt, for the first part, and then it forgets.
else
  arko: It goes to the sea. A hundred and thirty kilometres. And twice a day it changes its mind.
if knows_puri
  ma: It’s not the sea.
  arko: No.
  > A long brown ship was going down with the tide, washing on a line at the back. She turned her head to watch it, all the way to the bend.
  ma: It’s big enough to be going on with.
else
  ma: Your father always meant to bring me. He had the day all worked out. He had the bus.
  > A long brown ship was going down with the tide, washing on a line at the back. She turned her head to watch it, all the way to the bend.
  ma: Hm. … It’s big enough.
> After a while she took her sandals off, and stood there barefoot on the boards, holding them in her hand, like somebody on a beach.
@need mood +20
@rel ma +15
@flag ma_river
@found 1
@off ma
@shot free 1.6
`;
