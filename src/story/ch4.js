// Chapter 4: Water. 24 to 27 September. Seventy-four millimetres, a father's umbrella, and a chain of hands.
export default `
== flood_eve | The High Shelf
: if day=9 & h in 19..23.5 & walking
: quiet
: ch 4
> By nine the gutters had stopped swallowing. The umbrella men had gone home early, which is never a good sign.

== flood_morning | Water
: if day=10 & h in 5.4..12.5 & walking
: main
: ch 4
: prio 72
@music rain 3
if home.mess | near(amherst,400)
  > The street had gone. In its place was a long brown mirror, with half a bus in it.
  if home.mess_amherst
    @cast mashima me 1.4 0.3 anim sit
    mashima: Slippers. Eleven pairs. One is in Potuatola by now. I know that pair, it was always going to leave.
    mashima: The third stair is under. She will be impossible for a week.
else
  > The street had gone. Where it used to be people were walking slowly, feeling for the kerb with their toes, as if the city were asleep.
@card Seventy-four Millimetres | চুয়াত্তর মিলিমিটার | Thursday, 24 September
> The trams had stopped, and the autos. The hand-pulled rickshaws were out. It was their day, they stood a foot above everybody.
if job
  @msg {?job.calls:sohini~bablu} {?job.calls:Cabs are not running. Log in if you can swim. If you can’t, sleep.~Whoever can come, come. Whoever can’t, don’t drown for ten rupees.}
> College Street is the lowest street I know. And there was one shelf on it that I was thinking about.
@flag flood_seen
@goal See if the books are dry | Farhad’s stall, College Street. The water is deepest there | farhad

== awning | The Same Awning
: if day=10 & h in 9..16.6 & near(awning,26) & walking & flood_seen
: goal See if the books are dry | Farhad’s stall, College Street | awning
: open day=10 & h in 9..16 & flood_seen & !seen.awning
: main
: cut
: ch 4
: prio 78
@fade 1 0.4
@place awning 0
@cast girl awning 1.1 0.15 yaw 0 anim stand_hold hold parcel
@loop rain_tin 0.8
@fade 0 0.8
@shot from awning 3.5 1.5 4.5 to awning 2.9 1.45 4.0 look awning 0.5 1.35 0 sec 14 fov 34 go
> There was one dry square metre at the crossing, under a sweet shop’s awning. Somebody already had half of it.
> She was holding a parcel of newspaper against her chest with both arms, the way you hold a child who is too old to be carried.
@shot two girl
girl: Is it going to stop?
arko: The paper said by five.
girl: The paper said that yesterday.
> There was blue paint on her elbow. The rain had been trying to get it off for some time and was losing.
girl: What time is it?
arko: {baba}.
girl: No, it isn’t.
> She was looking at the clock over the jeweller’s. It was ten minutes behind me, as everything is.
arko.shy: It’s my father’s. It’s fast.
girl: On purpose?
arko: He didn’t like to be late.
> The newspaper was going dark along one fold. She turned her back to the street and curled round it. The water ran down her neck instead.
girl.worried: Forty hours. It’s shola. Pith. If you breathe on it, it sulks. If you wet it, it’s porridge.
arko: What is it?
girl: A crown.
@hero stand_hold
> I had my father’s umbrella in my hand. Black, wooden handle, the third rib mended with thread.
? The rain comes in sideways
- “Take this.”
  @flag awning lent
  @rel titir +15
  @sound umbrella_open
  arko: Hold it a little to the left. The third rib is mended, it opens late.
  girl.surprised: And you?
  arko: I’m not porridge.
  girl: How do I give it back?
  arko: The bookstall, over there. Farhad-chacha’s. People leave things with him.
  > She looked at me properly then, for the first time. It took about as long as reading a line.
  girl: Do they.
  @take umbrella
  @anim girl walk
  @go girl awning 14 3 speed 1.3
  > She went off north through the water with the umbrella held a little to the left. The crown was dry. She was not, and neither was I.
- “Come under. Which way?”
  @flag awning shared
  @rel titir +12
  @sound umbrella_open
  girl: North. As far as there is a north.
  > We walked in the middle of the road, where it was only up to the shins. The parcel had the middle of the umbrella. We had the edges.
  girl: You are walking on the wrong side. You’re getting all of it.
  arko: So are you.
  girl: I’m washable.
  > At Thanthania a rickshaw man put down his shafts for her. She sat up there, like a clerk on a throne, with the crown in her lap.
  girl: Your watch is ten minutes fast.
  arko: I know.
  girl.smile: I’m only making a note of it.
- “It’s the only one I have.”
  @flag awning kept
  > I said it as if she had asked. She hadn’t. She nodded, quite politely, and looked back at the rain.
  > After some time she put the parcel inside her kurta, and put her head down, and ran.
  > I had the whole awning to myself. It was very dry.
  @need mood -7
- Say nothing, and look at the rain
  @flag awning silent
  > It is easy to say nothing. You only have to begin, and it goes on by itself.
  > After some time she put the parcel inside her kurta, and put her head down, and ran.
  @need mood -7
@off girl
@shot free 1
@flag awning_at

== save_books | A Chain of Hands
: if day=10 & h in 9.5..18.9 & near(farhad,16) & walking & flood_seen & (seen.awning | h>14)
: goal Help Farhad-chacha | The water is at the second shelf | farhad
: open day=10 & h in 9.5..18.8 & flood_seen & seen.awning & !seen.save_books
: main
: ch 4
: prio 74
@cast farhad farhad 0 0 anim lean
@cast nafisa farhad 0.8 1.6 anim give
@shot two farhad
farhad.worried: Not the poets! The poets float. The dictionaries first, they drink!
> There was a staircase across the lane, and between the staircase and the stall there were already nine people in a line.
nafisa: You, tall one. Between me and the man in the tie. Take, turn, give. Don’t read them.
> Take, turn, give. I read them. You can’t help it. A geography of a country that has changed its name.
> A cookery book. A dictionary of the sea. Somebody’s prize for Good Conduct, 1958.
> Eleven seconds each. A whole century went through my hands before lunch, and none of it was dropped.
@need energy -8
if !book
  > Then a red cloth account book, with a number on the label. ১০,০০০.
  farhad: That one, you take. It has been in the way for a year and now it is in the water. Take it! It is not for sale.
  @sheet book_cover
  @sheet book_first
  > I photographed it on the stairs, page after page, with the rain going down the wall. Then I put it on the top shelf, where it said it lived.
  > Beside number 32 there was a white space. I had a pencil. I wrote: “This notebook,” and the hour by my father’s watch.
  @flag book
  @flag w32 1
  @flag rain32
  @flag late_book
  @found 32
else
  > The red khata came through too. I held it for longer than eleven seconds. The man in the tie coughed.
@sound cup_break
"Boy in the line": Ah! It’s only … it’s nothing. The tin sheet.
> It was not nothing. He was looking at his own palm as though somebody had handed it to him.
nafisa: Sit. Hand up, higher than your heart. You, press here. Harder. Don’t look at him, he’ll faint.
> She tore the end off her dupatta with her teeth, and had it folded, wound and knotted before he had finished turning white.
"Boy in the line": Are you a nurse?
nafisa: I’m in customer support.
> Then she looked at her own fingers, said very clearly “That’s quite red,” and sat down in the water.
?
- Hold her head
  arko: You just did that as if you’d done it a hundred times.
  nafisa.tired: I have. On a pillow. A pillow doesn’t …
  @rel nafisa +12
- Fetch her tea | cost 10
  @sound tea_pour
  nafisa.tired: Sugar. Good. That’s correct. That’s in chapter two.
  @rel nafisa +12
nafisa: If you tell anyone at work, I’ll put you on hold for the rest of your life.
farhad: My niece. Eleven hours on the telephone, no bus, so she walked home by way of my books. This is the sort of family it is.
> By four there was nothing left in the stall but the plank. He stood behind it in water up to his knees, out of habit.
farhad: Anybody who comes now can have a very good price on the plank.
@rel farhad +16
@need mood +10
@flag saved_books
@goal off
@off all
@shot free

== flood_dusk | Evening Edition
: if day=10 & h in 17.6..19.5 & walking
: quiet
: ch 4
> At twenty to six the sky opened a hand’s width in the west, and all that dirty water turned gold. Nobody had asked it to.

== drying_books | Washing Day
: if day in 11..12 & near(farhad,12) & h in 12.5..19.4 & walking
: goal See what is left of the stall | Farhad’s stall | farhad
: open day in 11..12 & h in 12..19 & seen.save_books
: main
: ch 4
: prio 64
@cast farhad farhad 0 0
> He had strung a washing line along the railings, and hung the books on it, open, by the spine. Forty or fifty, all the way to the gate.
> When the wind came they turned their pages by themselves. People slowed down and read a line here and there as they went past.
farhad: I have sold eleven. Nobody has bought eleven books from me in one day since the examination was abolished.
arko: What’s that paper?
farhad.calm: That? That is also being dried.
@sheet notice_stall
arko: “Paused until after the festival.”
farhad: They have given me until the goddess leaves. That is what they give everybody.
arko: How long have you had the stall?
farhad: My father had the railing. I have added the plank.
?
- “Somebody should write to them.”
  farhad: Somebody has. Every five years somebody writes, and every five years they pause. I have been about to leave since 1986.
  @flag write_notice
- “Which book is worst?”
  farhad.sad: Volume two of a set of three. It has gone like a biscuit. And volume three I have not had since 1994, so now it is a set of one.
  @flag vol3
- Turn the pages for him
  > We went along the line, he from one end and I from the other, turning, like two men looking for the same word.
  @need energy -2
  @rel farhad +6
farhad: Your red one is up there, dry. It has been answered.
@shot free
@need mood +4

== flood_letter | Number 44
: if (seen.awning | day>12) & book & near(farhad,8) & day in 11..20 & h in 12.5..19.4 & dow!=0 & !run44 & (seen.drying_books | day>12)
: goal Read what she wrote | Farhad’s stall | farhad
: open day in 11..20 & book & !seen.flood_letter & dow!=0 & h in 11..19.4 & (seen.drying_books | day>12)
: main
: ch 4
: prio 63
@flag run44
@music book 3
@sound sting_reply
if awning='lent'
  @sheet flood_lent
  > I read it four times. I had not told her about the third rib. I mean I had told somebody.
  > No. It was a big city. There must be other umbrellas.
  ? Under it
  - “I hope he gets it back.”
    @rel titir +5
  - “What colour was the crown?”
    @flag asked_crown
    @rel titir +8
  - “I was in the rain as well. I had no umbrella. It is number 44 for me too.”
    @flag nearly_told
    @rel titir +7
elif awning='shared'
  @sheet flood_shared
  > I thought: how funny. I also walked up College Street on Thursday, with half an umbrella.
  > I am told I am good at accounts.
  ? Under it
  - “Was he polite, at least?”
    @rel titir +6
  - “The edges are underrated.”
    @rel titir +9
elif awning='kept' | awning='silent'
  @sheet flood_kept
  > The pencil had gone through the paper at the full stop.
  > I knew that awning. I had had it all to myself.
  ? There is a white space under it
  - “The man was me.”
    @flag confessed
    @rel titir -4
    @sound pencil_line
    > It is four words. It took most of an afternoon.
  - “Perhaps he was afraid of being wet.”
    @flag excused
    @rel titir -8
    > It was true, and I knew what it was worth while I was writing it.
  - Close the book
    @flag closed_book
    @rel titir -6
else
  @sheet flood_none
  ? Under it
  - “I was carrying books. They are heavier than they look and so is water.”
    @rel titir +5
  - “I stayed in. I am sorry I missed it.”
    @rel titir +2
if awning_at
  @found 44
else
  @inked 44
@add letters
@need mood +3

== confession | It Was a Good Umbrella
: if confessed & ago.confessed>66 & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day<26
: ch 4
: prio 62
@music book 3
@cast farhad farhad 0 0
farhad: Three days nobody has moved it. This morning, two centimetres.
@sound sting_reply
@sheet flood_confess
> Three days is a long time to think about an umbrella. I think she used all of it.
@rel titir +18
@need mood +9
@add letters

== excused_reply | A Reason Is Not a Reply
: if (excused | closed_book) & near(farhad,8) & ago.run44>40 & h in 10.5..19.4 & dow!=0 & day<26
: ch 4
: prio 61
@cast farhad farhad 0 0
if excused
  @sheet flood_excused
else
  @sheet flood_closed
?
- Write: “The man was me.”
  @flag confessed2
  @rel titir +14
  @sound pencil_line
- Write the hour, and nothing else
  @rel titir +3
@add letters

== raja_lanyard | Head Office
: if home.mess_amherst & in.mess & h in 20..23.8 & day in 11..16 & seen.raja_meets & rel.raja>5
: main
: ch 4
: prio 44
@cast raja me 1.4 0.2 anim phone
raja/phone: Yes, Ma, the AC is very strong. No, I have a sweater. In the drawer. Of the desk.
> He was sitting on a paint tin on the roof stairs with a bedsheet pinned up behind him, and the blue lanyard round his neck.
> He saw me. He did not stop smiling, but his eyes asked me something, very fast.
raja: Ma, here is … here is my manager. He is working late also. Sir, one minute, Sir.
?
- “Good evening, Mashima. Raja is our best man.”
  @flag raja_manager
  @rel raja +16
  "Raja’s mother": Is he eating? He looks thin on the telephone.
  arko: It’s the camera, Mashima. In the canteen they are afraid of him.
  "Raja’s mother": You are very young for a manager.
  arko: I … joined early.
- Hold the bedsheet up, where it has come off the nail
  @rel raja +14
  > I held up the corner of Head Office for eleven minutes. My arm went to sleep. I have had worse jobs since.
- Go back down
  @rel raja -3
  > I went down again. On the third stair I heard him say, “No, no, only the electrician.”
> Afterwards he took the lanyard off, and wound it round two fingers till it was a neat blue coin.
raja: My father sold a goat for the bus ticket. A good goat. She had opinions.
raja: How do I say it? “Baba, I bring people their dinner”? He’ll say, for this the goat …
?
- “You could tell him.”
  raja: I could also fly to Digha.
- “It’s work. You’re good at it.”
  raja: I know I’m good at it! I have four point nine! That is exactly what I can’t tell him.
@flag raja_secret
@off raja
@need mood +3
`;
