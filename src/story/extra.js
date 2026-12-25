// What holds the chapters together: the stall between letters, a late start, small debts of the plot, and the first time
// he sees each far corner of the city. The quiet scenes never stop the player; they are said while he walks.
export default `
== stall_visit | At the Stall
: on talk:farhad
: if book & (pending>0 | replies>0) & h in 10.4..19.6
: again 0.02
: prio 40
if replies>0
  ~ farhad: Somebody has been sharpening. There are shavings all over Law.
  ~ farhad: You have just missed somebody. Or somebody has just missed you. It is always the same ten minutes.
  ~ farhad: It has been laughed at. I could hear it through a dictionary.
  ~ farhad: I have sold two atlases today to people who only wanted to know what was so funny.
  ~ farhad: It was open at your page, and face down. That is how people leave a book when they are coming back.
  @replies
if pending>0
  ~ farhad: Write small. There are nine thousand to go.
  ~ farhad: My father said, never lend a man your plank. He did not say anything about a corner of it.
  ~ farhad: You could have become a clerk. In a good century.
  ~ farhad: Tickets, tickets. If the inspector comes, he will think that you live on Route 5.
  @copy
  > It would be read. I never knew when. That was the best part of the day, and it wasn’t in the list, because it was mine.
@rel farhad +1

== notebook_late | Ten Thousand, Rather Late
: if near(farhad,7) & h in 10.5..19.4 & dow!=0 & !book & begun & day in 11..37 & walking
: goal Look through the old books | Farhad’s stall, College Street. After half past ten | farhad
: open begun & !book & day in 11..33 & dow!=0 & h in 10..19.4 & roof
: main
: ch 1
: prio 70
@cast farhad farhad 0 0
@shot two farhad
farhad: You have walked past this shelf several times. I notice feet.
arko: I’m not looking for anything.
farhad: That is the correct way to look. Hold this.
@music book 3
> A long red cloth-bound khata, the kind a grocer opens on New Year’s day. On the label, in a small upright hand: ১০,০০০.
@sheet book_cover
@sheet book_first
> Two people had written in it. A black one, who knew where everything was. And a blue one, who had gone there.
> Thirty-one were done, and more of them since, in blue. But some had only a place and an hour, and a clean white space.
arko: Whose is it?
farhad: It is not for sale. That is all I can tell you about it. It is quite a rare thing on this street.
> Beside number 32 there was one. “College Street, Farhad Ali’s stall. Ask for nothing, and see what you are given.”
? What goes beside number 32?
- “This notebook.” | cost 5
  @flag w32 1
- “An old man who will not sell you a thing.” | cost 5
  @flag w32 2
- Write only the hour, with his pencil
  @flag w32 1
@sound pencil_line
@flag book
@flag late_book
@found 32
@rel farhad +10
@need mood +6
farhad: Put it back between the boiler and the timetable. She likes to find it where she left it.
arko: She?
farhad: … I sell books.
@shot free

== late_shelf | Between a Boiler and a Timetable
: if late_start & !book & near(farhad,8) & h in 10.5..19.4 & dow!=0 & walking
: main
: ch 10
: prio 75
@cast farhad farhad 0 0
arko: I’m looking for a book that is not for sale.
farhad: Who sent you?
arko: Somebody with a very short pencil.
> He looked at the pencil in my hand for some time. Then he moved the 1987 timetable two centimetres to the right.
@music book 4
@sheet book_cover
@sheet thakuma_1
@sheet thakuma_2
> I read it standing up, all hundred and eight, with the trams going past behind me. It took till the lamps came on.
> She had filled every one. I had walked by most of them. I had been standing on some of them.
farhad: Well?
arko: There’s nothing after 108.
farhad: No. That is the interesting part.
@flag book
@flag late_book
@need mood +10
@rel farhad +10

== bablu_flask | Forty Percent
: if near(bablu,7) & h in 13.4..15.8 & dow!=0 & day in 8..32 & rel.bablu>17 & walking & rain<0.3
: ch 5
: prio 36
@cast bablu bablu 0.6 1.2 anim squat
> At half past two the offices are asleep. I came round the back of the stall for the bucket, and there he was, sitting on it.
> He had a steel flask between his knees, and he was drinking something black out of the lid. The smell was quite wrong.
arko.surprised: Bablu-da. Is that …
bablu.worried: Shut the curtain.
arko: There isn’t a curtain.
bablu: Then stand there and be the curtain!
> I stood there and was the curtain.
bablu.tired: Coffee. Twenty-eight years. My wife makes it. I cannot stand tea. The smell of it! In my clothes, my hair, my son.
arko: But you … ninety-five percent of people say that it’s the best in …
bablu: I have to believe them! I have never been able to finish a cup!
bablu.worried: If this gets out, I am finished. Forty percent will go to Ganesh across the road. The other sixty will want to taste the coffee.
?
- “I didn’t see anything.”
  bablu.grin: What didn’t you see?
  arko: Black, no sugar.
- “Can I taste the coffee?”
  > He looked to the left and the right, and gave me the lid. It was wonderful.
  bablu: You see? You see my life?
  @need energy +5
@flag bablu_flask
@rel bablu +14
@need mood +5
@off bablu

== mess_pickle | The Third Shelf
: if home.mess_amherst & in.mess & h in 19..22.8 & day in 6..12 & has.pickle & seen.raja_meets
: ch 2
: prio 28
@cast raja me 1.4 0.3 anim lean
raja: There is a jar here. It says “DRY SPOON” on it. Twice.
arko: That’s my mother.
raja: Is it mango?
arko: It’s from April.
raja.sad: I have not had anybody’s mother’s pickle since Id. That is not a request. I am only saying it to the wall.
?
- Give him the jar and a dry spoon
  @rel raja +10
  @need mood +3
  > He ate one piece, very slowly, with his eyes shut. Then he put the lid on, and dried the spoon again, and handed it back to me like a sword.
  raja: Your mother is a serious person.
- “One piece.”
  @rel raja +5
  raja: One piece is a legal term. I’ll take a long one.
- “She counts them.”
  @rel raja -2
  raja: From Krishnanagar?
  arko: You don’t know her.
@off raja

== salary_none | The Seventh, From Outside
: if day=23 & h in 17.5..22 & !job & walking
: quiet
: ch 6
: prio 15
> It was the seventh. You could tell from the sweet shops. Everybody was carrying a box by its string, and walking a little on their toes.
> I had nothing to carry. I walked on my toes a bit, to see what it was like.

== lights_on | Panchami
: if day=32 & h in 18.2..23.9 & walking & !with_ma & rain<0.1
: quiet
: ch 8
: prio 9
> They switched on the lights. All over the city, all the crossings, at about the same moment, as if somebody had said, “Smile.”

== q_kumar | Our Own Lane
: if near(kt_lane,70) & walking & book & day<26 & h in 8..20
: quiet
: prio 6
> Number 24 only says “our own lane”. There were two hundred workshops, and in all of them somebody with blue on her elbow, or his.
> I had counted as far as sixty when I felt ashamed of myself, and went home.

== q_bridge2 | Under the Other Bridge
: if near(secondb,60) & walking
: quiet
: prio 5
> From underneath, the second bridge sounds like somebody moving furniture, a long way up, very carefully, all day.

== q_park | Park Street
: if near(parkst,60) & walking & h in 17..24
: quiet
: prio 5
> A man in a tie sat on a restaurant’s back step, eating out of his own tiffin box, before going in to serve other people their dinner.

== q_newmarket | The Hat Man
: if near(newmarket,60) & walking & h in 10..21
: quiet
: prio 5
> “What do you want, brother?” “Nothing.” “I have that. Which size?”

== q_nandan | Rehearsal
: if near(nandan,70) & walking & h in 15..21
: quiet
: prio 5
> On the grass six people were having a terrible quarrel. At the end of it they all said, “Once more, from the letter.”

== q_maidan | Goats
: if near(midmaidan,150) & walking & h in 5.5..18
: quiet
: prio 5
> The whole city stands round the edge of the Maidan, looking in. In the middle there are some goats. They have never once looked back.

== q_kidder | The Dock
: if near(kidderpore,90) & walking
: quiet
: prio 5
> Behind the wall there was a ship, taller than the houses. It had come from the far end of the world. Somebody had hung out his vest to dry.

== q_chitpur | Tonight at Eight
: if near(chitpur,60) & walking & h in 10..21
: quiet
: prio 5
> Every door here is a theatre company. The posters say “My Husband Is Somebody Else’s Son”. The actors were asleep on the costumes.

== q_harmonium | Next Door to Each Other
: if near(harmonium,45) & walking & h in 10.5..19 & dow!=0
: quiet
: prio 5
> Eleven harmonium shops in a row, and in each of them somebody tuning. If you walk at the right speed it is nearly a song.

== q_burra | Mind Your Back
: if near(burrabazar,70) & walking & h in 9..20 & dow!=0
: quiet
: prio 5
> I stopped to read a sign, and four men with a cupboard went round me on both sides, without a word, like water that has somewhere to be.

== q_zakaria | Three Smells
: if near(zakaria,60) & walking & h in 11..23
: quiet
: prio 5
> Bread, then attar, then leather, always in that order. A blind man could deliver letters here.

== q_bowbazar | Gold and Wood
: if near(bowbazar,60) & walking & h in 10..20
: quiet
: prio 5
> One side of the road sells gold, and the other sells wardrobes. People come out of the first and look thoughtfully at the second.

== q_dakshin | The Red Flowers
: if near(dakshin,120) & walking
: quiet
: prio 5
> There were hibiscus flowers going down the river, one at a time, quite far apart, as if somebody upstream were thinking of something.

== q_airport | Three Hundred People
: if near(airport,90) & walking
: quiet
: prio 5
> It went over so low that I could read the writing on it. All the boys on the wall waved. Somebody in one of the little windows waved back.

== q_salt | Forty Trees
: if near(fdpark,120) & walking
: quiet
: prio 5
> In Salt Lake the houses stand apart, and look at each other over their gates. There is an old man in every park, walking round it, winning.

== q_bheri | Water, Then Glass
: if near(bheri,200) & walking
: quiet
: prio 5
> There were towers of glass, and in front of them a lake.
> In the lake was a man up to his neck, feeling for something with his feet. A fish, I suppose.

== q_kalighat | Hibiscus, Goat, Tourist
: if near(kalighat,80) & walking & h in 5..22
: quiet
: prio 5
> A priest asked me for my family’s name, and began to tell me about my ancestors. They had been much more generous than I was.

== q_chess | Under the Flyover
: if near(chess,40) & walking & h in 16..22
: quiet
: prio 5
> Forty men playing chess below a road. When a lorry crosses, all the pieces tremble. Nobody complains, because both sides tremble.

== q_jadavpur | The 8B Stand
: if near(jadavpur,60) & walking & h in 16.5..22
: quiet
: prio 5
> One cup of tea was going round five students. They were deciding what to do about the world. The tea was the more urgent matter.

== q_garia | The End of the Line
: if near(garia,90) & walking
: quiet
: prio 5
> I had thought that the city would have an edge, like a table. It just gets a little quieter, and then somebody has planted some pumpkins.

== q_howrah_dawn | The Other Side of the River
: if near(howrah_gh,70) & walking & h in 5..8
: quiet
: prio 5
> They come over the bridge in the morning like something being poured. I have never seen anybody actually arrive. They are simply there.

== q_lakes | Laughing by Appointment
: if near(lakes,160) & walking & h in 5.4..8
: quiet
: prio 5
> Nineteen elderly people were standing in a ring under a tree, laughing. On the count of three they stopped. Then a small one couldn’t.

== q_college_sq | Thirty Lengths
: if near(college_sq,70) & walking & h in 16..19.6
: quiet
: prio 5
> A man was teaching his grandson to swim, from the side, in a dhuti, with very great confidence. I asked. He couldn’t swim.

== q_hedua | The Clock at Hedua
: if near(hedua,70) & walking & h in 15..20
: quiet
: prio 5
> There is a board with the rules of the swimming bath. Rule nine: “No sadness in the deep end.” Somebody had painted out a word.

== q_esplanade | Where the Trams Go Round
: if near(esplanade,50) & walking & h in 7..21
: quiet
: prio 5
> The trams come in, go round, and stand there. They look like old ladies in a doctor’s waiting room, comparing knees.

== q_prinsep | Boatmen’s English
: if near(prinsep,80) & walking & h in 15..19.5
: quiet
: prio 5
> “Boat, sir? Romantic, sir?” I was by myself. He looked at me again. “Educational, sir?”

== q_flower | Twenty Tons
: if near(flowers,60) & walking & h in 4..11
: quiet
: prio 5
> Marigolds by the arm’s length. A man was asleep on a heap of roses, with his mouth open. He looked as if he would have preferred a mattress.
`;
