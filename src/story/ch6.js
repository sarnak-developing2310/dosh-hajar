// Chapter 6: The Seventh. 5 to 9 October. Wages, a colour for Ma, what the slip of paper was, and a bird that is not a hen.
export default `
== night_ride | Happy 71
: if day in 20..22 & h in 21.8..23.6 & home.mess & (in.mess | near(mess,80)) & seen.raja_meets & rain<0.2
: main
: cut
: ch 6
: prio 47
@cast raja me 1.4 0.2 anim lean
@shot two raja
raja: Get up. One delivery. It’s a cake. I can’t hold a cake and ride, it’s against physics.
arko: It’s eleven o’clock. Mashima’s door …
raja: Mashima’s door is open. She is standing behind it pretending it’s shut. I told her it’s a birthday.
@fade 1 0.7
@music night 2
@place sealdah_met
@fade 0 1
@shot from sealdah_met -60 13 -40 to sealdah_met -40 11 40 look sealdah_met -70 6 160 sec 16 fov 50 go
> I sat on the carrier with the box on my knees, facing backwards, and the whole city went away from me.
> The flyover was empty. Raja took both hands off, and put them out, and shouted at the river, which was three kilometres away.
raja.laugh: By day this is mine for forty seconds! By night, look! All of it!
> All round the edge of the sky there was lightning, without a sound. It never came nearer. It was like people moving about in another room.
@fade 1 0.6
@skip 25m ride
@fade 0 0.8
> Fourth floor, Salt Lake, a door with a brass plate. The daughter had ordered it from Toronto.
> The old man had on an ironed shirt. There was one plate on the table. The cake said: HAPPY 71 BABA.
"Old man in an ironed shirt": Ah. They have sent two of you. It must be a heavy one.
> He signed for it. Then he stood there. He had a candle, but he could not find any matches.
?
- Find the matches
  > They were on top of the gas cylinder. They always are.
  @flag cake_matches
- Look at Raja
  raja: Dadu, by company policy, we have to see one slice cut. For quality.
  @flag cake_policy
> We sang. Raja sings like a bus reversing. The old man conducted us, with the cake knife, very correctly.
"Old man in an ironed shirt": She will ring at one. It is afternoon there. I shall tell her that there were guests.
@need hunger +14
@need mood +12
> On the way back neither of us said anything till the flyover.
raja.calm: They took it out of my stars. Fifty-one minutes.
raja: Four point eight.
> He did not sound sorry about it at all.
@rel raja +18
@fade 1 0.7
@place mess_lane
@fade 0 0.8
@shot free

== payday | Notes That Smell of Nothing
: if day in 23..26 & job & h in 11..22.5 & walking & allshifts>1
: main
: ch 6
: prio 57
@music walk 3
if job.tea | job.clay | job.rider
  > It had come in every night, in tens and fifties, and I had never once seen it all together. On the seventh I put it in one heap.
else
  > {boss} gave it to me in an envelope with somebody else’s address crossed out. “Count it,” they all say, “then say thank you.”
> I counted it in the doorway, and on the stairs, and then once more for the pleasure of it.
> They were the first notes in my life that had never been in the rice tin. They smelled of nothing at all.
? What goes first?
- Two thousand, home | cost 2000
  @flag sent_home 2000
  @rel ma +12
  @need mood +8
  @later ma 9m What is this.
  @later ma 11m I know what it is. I am asking what it is FOR.
- Five hundred, home | cost 500
  @flag sent_home 500
  @rel ma +10
  @need mood +7
  @later ma 9m You have sent money. I have shown it to Rekha. She held it up to the light.
- Nothing this month. Ring her and say so
  @rel ma +6
  @later ma 14m Good. Keep it. A pocket that is full on the seventh and empty on the eighth is only a pipe.
if bablu_credit
  > And there was a page in a notebook, by Mahakaran, with my name at the top.
@flag paid
@goal Buy something for Ma | A sari, from Gariahat. Before the sixteenth | gariahat

== bablu_page | Settling Up
: on talk:bablu
: if bablu_credit & paid & !bablu_paid & money>250 & day<37
: ch 6
: prio 53
arko: Bablu-da. My page.
bablu: What page?
arko: The credit. I’ve been paid.
bablu: Hm. A hundred and ten.
? 
- Pay it | cost 110
  @flag bablu_paid
  @rel bablu +12
  > He drew one line through my name, slowly. He looked as if I had taken something away from him.
  bablu: Sixty percent of people pay. You know what I like? I like the forty. They come every day, and say good morning so nicely.
- “Next week?”
  bablu.grin: There! That is a customer.

== sari | Six Thousand Sons
: if (near(gariahat,12) | in.cloth_shop) & day in 19..32 & h in 11..20.9 & !job.cloth & walking & (paid | day>24)
: goal Buy something for Ma | Saha Brothers, Gariahat, eleven to nine | gariahat
: open day in 23..32 & (paid | day>24) & !job.cloth
: main
: ch 6
: prio 60
@cast poltu me 1.5 0.2 anim reach
@shot two poltu
poltu: Shoes off, come up on the sheet. For whom?
arko: My mother.
poltu: Height?
arko: Up to here.
poltu: Complexion?
arko: She stands next to a very big stove.
poltu.smile: And your father, he is parking?
arko: He isn’t living.
> He had been reaching for the top shelf, where the reds were. His hand stopped, and came down, quite smoothly, to the white.
poltu: Then this. White, narrow border. Very decent. Everybody takes this.
arko: Does she have to?
> It was the wrong thing to say in a shop. The boy with the ladder looked round.
poltu.sad: In forty years I have sold perhaps six thousand of these to sons. It’s a good cloth. It washes well.
poltu: I have never seen anyone stroke one.
> He took down three, and opened them on top of one another. It sounded like a flock of something landing.
@sound cloth
?
- The white one, with the thin blue line | It is decent. It washes well | cost 450
  @flag sari white
  poltu: Good. She will not be able to scold you. She will find that difficult.
- The green of a young mango leaf | Tant, from Shantipur. Crisp as paper | cost 750
  @flag sari green
  poltu: Shantipur. That is your side. She will know the loom by looking at the wrong side of it.
- The colour of the river at six o’clock | Dhakai. She will say it is too much | cost 1900
  @flag sari river
  poltu.surprised: You are sure? She will say, “Where would I wear it?”
  arko: On a boat.
- “I can’t, today.”
  poltu: Then feel the cloth. It is free. Come before the sixteenth. After the sixteenth even I have to queue.
  @flag sari_wait
if sari
  @sound cloth_fold
  poltu: Not the box. Newspaper. From a box she will know the price.
  @need mood +8
  @flag gift
@rel poltu +6
@off poltu
@shot free

== sari_staff | Staff Price
: on work
: if job.cloth & day in 19..32 & !gift
: main
: ch 6
: prio 60
@cast poltu me 1.5 0.2 anim lean
> After closing, Poltu-da left one light on. He said it was for the accounts.
poltu: Your mother is coming on the sixteenth. You have told the ladder, the cat and the water-man. You have not told me.
arko: I was going to ask about the staff discount.
poltu: There is no staff discount. There is a stain on one or two, that only I can see.
> He opened three. I looked for the stains. There was nothing there at all.
?
- The white one, with the thin blue line | cost 300
  @flag sari white
- The green of a young mango leaf | cost 500
  @flag sari green
- The colour of the river at six o’clock | cost 1100
  @flag sari river
  poltu: That one I have been refusing to sell since Poila Boishakh. Good.
- “After the salary, Poltu-da.”
  @flag sari_wait
if sari
  @flag gift
  @need mood +9
poltu: Six thousand of the white ones, I have sold to sons. I tell every one of them it washes well.
@off poltu

== bangles | Something That Sings
: if (near(gariahat_x,30) | near(hatibagan,30) | near(gariahat,30)) & day in 27..32 & !gift & h in 11..21.5 & walking
: ch 6
: prio 38
> A man was selling glass bangles off a bamboo pole. When he turned round, the whole pole said something.
?
- A dozen, sky blue | cost 60
  @flag sari bangles
  @flag gift
  @sound glasses
  > He wrapped them in the football page. All the way back I could hear them, very quietly, talking it over.
  @need mood +6
- Go on looking
  > I had five days. I had had five days for some time now.

== puri_call | Two Lower Berths
: if day in 24..29 & h in 20..22.6 & walking & slip & !riding
: main
: ch 6
: prio 68
@sound phone_ring
> A number I did not know, with the Krishnanagar code.
@sound phone_pick
@music ma 3
rekha/phone: Arko? This is Rekha, from the school kitchen. Don’t speak loudly. She’s at the tap.
arko.worried: Is she all right?
rekha: She’s all right. That’s the trouble with her. {?paid:She says you’ve been paid.~She says you’re still looking.}
rekha: Today she asked me what a lower berth costs now.
arko: A lower berth to where?
> There was a silence. Behind it I could hear a bucket filling, and the note of the water going up and up.
rekha.sad: She didn’t tell you.
rekha: Puri. Eleven years she’s been putting it by. In the rice tin. Tens, mostly. She wanted to see the sea.
rekha: We were going together, two lower berths, because of my knees. This winter. She had all of it.
rekha: And then you said Kolkata.
@hero sad
> It was in my shirt pocket. I had been carrying it about for a month. I had taken it for a shopping list.
@sheet puri_slip
> The fare was crossed out twice. That was not because she had changed her mind. It was because it had gone up.
rekha: Are you there?
?
- “How much is it now?”
  rekha: Don’t you dare. If you send it back she’ll never forgive me. She’ll put chillies in my tiffin.
- “Why didn’t she say?”
  rekha: She did say. She said, “The sea is not going anywhere.”
- Say nothing
  > I tried to say something. It is surprising how little there is in the throat, when you go and look.
rekha: You don’t have to do anything. I only thought that somebody should know what it was. It wasn’t just money.
rekha: She’s coming. Eat something. Bye.
@sound phone_end
> Ten thousand rupees. I had been so careful with it. I had written down every single tea.
@flag knows_puri
@need mood -5
@rel ma +10
@goal Ask the book about the sea | Farhad’s stall | farhad

== sea_question | A Question for the Margin
: if knows_puri & book & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 24..31
: main
: ch 6
: prio 61
@music book 3
> There was no number for it, so I wrote it across the bottom of the page.
> “Is there anywhere in this city from which you can see the sea? It is for my mother. It has to be free, or nearly.”
@sound pencil_line
@add letters
@rel titir +8
@flag asked_sea
@goal off

== sea_answer | A Hundred and Thirty Kilometres
: if asked_sea & ago.asked_sea>15 & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 25..32
: goal See if the book knows about the sea | Farhad’s stall | farhad
: open asked_sea & ago.asked_sea>15 & day in 25..32 & dow!=0 & h in 10..19.4
: main
: ch 6
: prio 62
@sound sting_reply
@music book 3
@sheet sea_answer
> I read it out to Farhad-chacha. He took off his spectacles and looked for some time at the traffic.
farhad: My father came to this city by that water. He never once said so. He said, “The bus was late.”
@flag sea_plan
@need mood +8
@add letters

== bird | That Is No Hen
: if in.coffee & h in 13..20 & seen.two_hands & day in 21..31 & letters>1
: main
: ch 6
: prio 56
@cast haradhan me 1.5 0.2 anim write
@shot two haradhan
haradhan: She has begun to spell “definitely” with an i. I take no credit.
> He had asked to see the new pages. He read them the way other people eat a mango, and then he stopped at the corner of one.
haradhan: And what do you suppose that is?
arko: It’s how she signs. After the T. It’s a hen.
haradhan.surprised: A hen.
arko: A small fat one.
haradhan: Young man. It has a speckled breast, and no comb. It is standing in long grass, as if it had just said something and regretted it.
haradhan: That is no hen. That is a partridge. And what do we call a partridge?
arko: … Titir.  || তিতির
@music nearmiss 3
> It is a strange thing to be told a name by somebody who does not know that he has said it.
haradhan: The tail is quite wrong, however. You may tell her so from me.
@flag knows_name
@rel haradhan +8
@need mood +10
@emit story:name titir
?
- Order him an infusion | cost 25
  haradhan: Ah. You are employed, or you are happy. It is the same infusion.
  @rel haradhan +4
- Go and look at the river
  > I went down all those stairs, past the painted walls, saying it. It has three small claps in it. Ti. Ti. R.
@shot free

== umbrella_back | Eight Panels
: if awning='lent' & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 22..31 & letters>1
: main
: ch 6
: prio 65
@cast farhad farhad 0 0
farhad: Somebody has left an umbrella. I told her, this is not a railway office.
arko.surprised: You saw her?
farhad: I was looking for a book for her. When I looked up there was only an umbrella.
@give umbrella
> The third rib had been mended again, properly, with wire. The handle had been oiled. I went out into the street to try it.
@sound umbrella_open
@music nearmiss 2
@shot up 6
> From outside it was black, as it had always been. From inside, it was a sky.
> All eight panels. Not blue. It was the sky at twenty to six on the day of the flood, that dirty, wonderful gold.
if kite33
  > And in the seventh panel, very high up, about as big as a grain of rice, there was a white kite.
> On the inside of the handle, where nobody would see it unless they were holding it: a small fat bird.
@sheet umbrella_tag
@flag umbrella_sky
@need mood +16
@rel titir +10
@shot free 1.4

== shola_bird | For Half an Umbrella
: if awning='shared' & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 22..31 & letters>1
: main
: ch 6
: prio 65
@cast farhad farhad 0 0
farhad: This is for you. Don’t breathe.
> It was a matchbox. In it, on cotton wool, there was a bird no longer than my thumbnail, made of something whiter than paper.
@music nearmiss 2
@sheet shola_tag
> It weighed nothing. I mean that I put it on my palm and shut my eyes, and there was nothing there.
@flag shola
@need mood +14
@rel titir +10

== mashima_radio | Three Valves
: if day=25 & h in 17.5..23 & (in.mess | near(mess,40)) & home.mess
: goal Be at the mess tonight | Mashima has brought down the radio | mess
: open day=25 & h in 17..23 & home.mess
: main
: ch 6
: prio 58
@cast mashima me 1.5 0.2 anim sit
@cast raja me 1.9 -0.9 anim squat
mashima: Put it there. Not on that side. It likes to see the door.
> It was the size of a small temple, in brown wood, with a cloth front, and a needle, and the names of cities. Berlin. Rangoon. Dacca.
raja: Mashima, I have it on my phone. Everybody has it on their phone.
mashima: Then listen to it on your phone, in the lane.
mashima: He bought it in 1971, for the war. Afterwards it was only for this. One morning in the year. The rest of the time it was furniture.
arko: When did you last switch it on?
mashima: He switched it on.
> Nobody said anything. I counted the years on the calendar behind her, the one with nothing behind it any more.
@sound switch
> Raja turned the knob. The needle lit up, yellow, and there was a hum, and that was all there was.
?
- Open the back and look
  > Dust, and three glass valves like small sleeping bats. One of them was only loose. I pushed it in with my thumb.
  @sound radio
  @flag radio_fixed me
- Fetch the xerox shop’s Montu-da
  > He came in his slippers with the magnifier round his neck, and looked into it for some time as if it might look back.
  montu: She is not broken. Nobody has spoken to her.
  @flag radio_fixed montu
- “It only needs to warm up, Mashima.”
  mashima: Everything does.
  > We sat there. After six or seven minutes, from a long way down, it began to clear its throat.
  @flag radio_fixed wait
> And then there was a voice in the room, reading out the price of jute.
mashima.closed: … Leave it a little.
> So the whole of Dutta Mess, eleven men and a lizard, sat on the stairs and listened to the price of jute.
mashima: Four o’clock. Whoever is late will hear it from the third stair.
@rel mashima +14
@rel raja +4
@need mood +9
@off all
`;
