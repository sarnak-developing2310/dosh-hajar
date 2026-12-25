// Chapter 1: 06:38. Monday 14 September. A bed, a bag, a book that is not for sale.
// The first line of the game answers the last one (see ch10, kettle). Do not change one without the other.
export default `
== arrival | 06:38
: on start
: if !begun
: main
: cut
: ch 1
: prio 100
@flag begun
@give umbrella
@bars
@fade 1 0
@music morning 3
@loop station_hall 0.45
> Nothing much. A train came in early.
@fade 0 2.2
@shot from sealdah -6.4 4.2 15.6 to sealdah -4.8 1.9 8.1 look sealdah 36.6 8.2 -42.2 sec 12 fov 42 go
> The 4:20 from Krishnanagar is booked into Sealdah at 6:46. That Monday it came in at 6:38.
> It had been early once in my whole life, and it chose the day nobody was waiting for me.
@card 06:38 | ছ’টা আটত্রিশ | Monday, 14 September 2026. Sealdah
> My father’s watch said 6:48. He kept it ten minutes fast, so as never to miss this train.
> He missed it anyway. But he always knew by how much.
@cast ramdin sealdah 1.5 0.7 anim carry
@shot two ramdin
ramdin: Babu. Move, or be moved.  || বাবু, সরুন।
arko.surprised: Sorry. Which way is out?
ramdin: This is out. You have been out for some time.
> Twelve coaches had emptied in under a minute. Everybody knew where they were going. You could tell by the elbows.
ramdin.calm: First time here?
arko: Second. The first time I only saw a hospital.
ramdin: Then it is the first. A hospital is the same everywhere.
ramdin.tired: My other man has not come, and there is a whole wedding in this trunk. You have two hands?
?
- Put the bag down and take the other end
  @flag helped_ramdin
  @rel ramdin +25
  @hero lean
  arko.tired: What is in this?
  ramdin: Pots. The bride’s. Lift with the legs. The back is for later in life.
  @sound put_down
  > We carried somebody’s marriage thirty steps, as far as a yellow taxi. The driver looked at the springs and said a prayer.
  ramdin.smile/nod: Ramdin. Two-one-four. If you are ever stuck, ask any red shirt for two-one-four.
  @need energy -2
- “I’m sorry, I have to find a room.”
  ramdin: At a quarter to seven? The rooms are asleep.
  ramdin: Go, go. Everybody has to find something.
  > He got it on to his head alone. I watched him do it, which is not the same as helping.
ramdin: One thing, free. Keep your money in two places. Not the two places you are thinking of.
@off ramdin
> I had been thinking of exactly those two places.
> One bag. Two shirts, a jar of Ma’s mango pickle, two books on accountancy, my father’s umbrella.
> And ten thousand rupees, which she had given me on Sunday in a steel tiffin box, as if it were lunch.
@shot free 1.5
@need mood +2

== first_tea | The First Ten Rupees
: on talk:teaseller
: if day<3 & begun
: goal Drink something hot | The tea man in the forecourt. Think of a plan while it lasts | sealdah_tea
: open begun & day<1 & h<13 & !seen.notebook
: main
: ch 1
: prio 60
@shot two teaseller
teaseller: Small or big?  || ছোট না বড়?
arko: What is the difference?
teaseller: Five rupees and three minutes.
?
- A small one | cost 10
  @sound tea_pour
  @hold arko cup
  @need hunger +4
  @need mood +2
- A big one | cost 15
  @sound tea_pour
  @hold arko cup
  @need hunger +6
  @need mood +3
- I was only asking
  teaseller: Asking is also free. Stand in the steam, then. People do.
> I turned to the wall and opened the tiffin box. Five-hundreds on top, for courage. Then hundreds, fifties, and a brick of tens.
> They smelled of rice. She kept them in the rice tin. It had never occurred to me to ask since when.
if cash<10000
  > {cash}. It had been mine for fourteen hours and it was already a smaller number.
else
  > {cash}. I decided to keep it exactly like that. It was a good decision and it lasted till breakfast.
@sheet puri_slip
> Between two tens there was a slip in her writing. An old shopping list, I thought, and put it back where it was.
@flag slip
if cash<10000
  teaseller: Finished? Throw it.
  arko: Throw it where?
  teaseller: Down. Hard. It was mud on Friday and it will be mud again by Wednesday.
  ?
  - Throw it
    @hold arko none
    @sound cup_break
    @need mood +2
    > It made a small, exact, expensive sound. I looked round to see who would shout at me. Nobody did.
  - Put it in the bag
    @hold arko none
    @flag cup
    teaseller.surprised: You are keeping it?
    arko.shy: It’s the first one.
    teaseller.smile: Men keep the first anything. Mind it doesn’t get on your shirts.
arko: Where does a person sleep here, for not much?
teaseller: How much is not much?
arko: As not as possible.
teaseller: Youth hostel, Moulali, ten minutes south. Two hundred and thirty-six a night. Take your voter card.
teaseller: Or a mess, by the month. Dutta’s, off Amherst Street. The lady will look at you as if you were the gas bill. It is only her face.
teaseller: And those two bricks in your bag? You are going to read them?
arko: Sell them.
teaseller: College Street. Ask for Farhad. He buys anything. It is a kind of illness. After half past ten.
@rel teaseller +5
@goal Sell the accountancy books | Farhad’s stall, College Street, after half past ten | farhad

== ch1_walk | A Free Morning
: if day=0 & seen.first_tea & h in 7..10.2 & !near(sealdah,130) & walking & !book
: quiet
: ch 1
> Nobody rents a room before ten. Before ten, I had a city and three hours, and it did not cost anything to look.
> A man was washing a taxi with a mug, very gently, behind the ears.

== ch1_kole | Kole Market
: if day<6 & near(kole_market,70) & h in 4..10
: quiet
: ch 1
> More pumpkins than I had thought there were people for.
> A porter ran past with a basket of coriander on his head, and the whole lane smelled green for as long as it takes to say so.

== notebook | Ten Thousand
: if near(farhad,7) & h in 10.5..19.4 & dow!=0 & !book & begun & day<10 & walking
: goal Sell the accountancy books | Farhad’s stall, College Street, half past ten to half past seven | farhad
: open begun & !book & day<10 & dow!=0 & (seen.first_tea | h>10)
: main
: ch 1
: prio 70
@cast farhad farhad 0 0
@shot two farhad
if rain>0.15
  farhad: Under, under! Not you, the books. … All right. You also.
  > The tarpaulin was holding up half the sky. He poked it with a stick, and the other half came down behind me.
  @loop rain_tin 0.5
else
  farhad: Mind the dictionary. It has a bad hinge and it bites.
arko: Farhad-chacha? I have two books to sell.
farhad: Everybody has two books to sell. Nobody ever has one. Show me.
farhad.sad: “Advanced Cost Accounting.” “Principles of Auditing.” Who did this to you?
arko: I did a degree.
farhad: Fifth edition. They are on the eighth. The law has changed its mind three times since your examination.
arko: How much?
farhad: I can buy by weight or by sentiment. Weight pays better.
?
- “By weight, then.”
  farhad: Three kilos and a little. A hundred and sixty.
- “They cost me eleven hundred.”
  farhad: Then keep them. They are worth eleven hundred, to you. On this side of the plank they are a hundred and sixty.
@earn 160 "Two accountancy books"
> Eleven hundred, less a hundred and sixty. It was the first time the degree had been of any use.
@sound book_thud
> He pushed a gap in the shelf for them, and something fell out of it on to my foot.
@music book 3
> A long red cloth-bound khata, the kind a grocer opens on New Year’s day. On the label, in a small upright hand, a number.
@card ১০,০০০ | দশ হাজার | Ten Thousand
> The same as in my tiffin box, more or less. I took it for somebody’s accounts.
arko: What is this?
farhad: Not mine. It came with an old lady’s library. I sold the library.
arko: And this?
farhad: This keeps on being here.
@sound page
@sheet book_cover
> Two people had written in it. One had done the left side: a number, a place, an hour. Black ink, no crossings-out.
@sheet book_first
> The other had gone there, and come back, and written down what she found. Blue pencil. I decided it was a she. I had no evidence.
arko: How much is it?
farhad: It has been written in. Who buys a book that has been written in?
arko: I would.
farhad: You see, now I can’t sell it to you. If you had not wanted it, it was ten rupees.
farhad.smile: Take it. For nothing. Quickly, before I look at your face again.
> Thirty-one had something written beside them. From thirty-two on, there was only a place and an hour, and a clean white space.
> 32. “College Street, Farhad Ali’s stall. Ask for nothing, and see what you are given.”
> I read that twice. Then I read what was pencilled inside the cover: “If you have found this, I have not lost it. Put it back. T.”
arko.shy: Chacha. Do you have a pencil?
farhad: Five rupees.
arko: You are giving me the book for nothing.
farhad: The book is the book. A pencil is business.
? What goes beside number 32?
- “This notebook.” | cost 5
  @flag w32 1
- “An old man who will not sell you a thing because you want it.” | cost 5
  @flag w32 2
- “Somebody else’s handwriting.” | cost 5
  @flag w32 3
- Borrow it. He is looking the other way | It is only one line
  @flag w32 1
  @flag stole_pencil
  > I wrote: “This notebook.” He went on looking the other way for exactly as long as it took.
@sound pencil_line
> Under it I put the hour, the way she did. {baba} by my father’s watch.
if rain>0.15
  @flag rain32
> Then I photographed every page, and put it back in the gap.
farhad.surprised: I gave it to you.
arko: She isn’t finished with it.
farhad: She?
arko: … Somebody isn’t.
farhad.smile: Between “Elements of Boiler Inspection, 1961” and the 1987 railway timetable. Nobody has asked for either since my wedding.
farhad: It is the safest shelf in Kolkata.
@flag book
@rel farhad +12
@found 32
@book
@shot free 1.2
@need mood +6
@goal Find a bed before dark | The youth hostel at Moulali, or a mess off Amherst Street | moulali

== hostel_desk | Bed Number Eleven
: on talk:hostel
: if day<4 & !home
: ch 1
: prio 20
@shot two hostel
hostel: Name, father’s name, purpose of visit.
arko: Arko Biswas. Late Dilip Biswas. Purpose…
hostel: Tourism, education, medical, or marriage.
?
- “Tourism.”
  hostel: With that bag? … Tourism.
- “Education.”
  hostel: What are you studying?
  arko: I’ll know in a month.
- “Is there one for looking for work?”
  hostel: No. The form is from 1983. In 1983 people came with work.
hostel: Dormitory. Two hundred and thirty-six, photo identity, out by ten. The fan has one speed, and it is not that one.
@rel hostel +5
@shot free

== dusk_nobed | Before Dark
: if day=0 & !roof & h in 17.6..18.6 & walking & begun
: quiet
: ch 1
> The street lights came on all at once, like people deciding to be polite. I still had nowhere to put my shoes.

== no_bed | Under the Clock
: if !roof & (h>22.8 | h<3) & begun & walking & day<37
: again 1
: prio 40
: ch 1
> Every door I had not knocked on was shut by now.
?
- Go back to Sealdah and sit under the clock | A platform ticket is ten rupees | cost 10
  @fade 1 0.6
  @place sealdah
  @cast ramdin sealdah 1.2 0.4 anim squat
  @fade 0 0.8
  if helped_ramdin
    ramdin.smile: Two-one-four has room. Put your bag here, between me and the wall.
  else
    ramdin: You found something, then.
    arko.shy: Not yet.
    ramdin: Sit. Not there. Here, below the clock. Nobody steals under a clock.
  ramdin: Shoes off, and under your head. In the morning they are still yours and they are a pillow.
  @rel ramdin +6
  @fade 1 1
  @until 5.2
  @need energy +22
  @need mood -6
  @need clean -10
  @fade 0 1.2
  > I have slept worse. It was in a bed, before an examination.
- Go back to Sealdah and sit outside, for nothing
  @fade 1 0.6
  @place sealdah
  @until 5.2
  @need energy +14
  @need mood -9
  @need clean -12
  @fade 0 1.2
  > At four the vegetable trucks came in and somebody gave me tea without asking who I was. Then he asked.
- Keep walking
  > The city at night is not empty. It is only that everybody in it is working.

== first_bed | One Day
: on wake
: if day=1 & h<11
: quiet
: ch 1
> One day. I had ridden nothing, broken nothing, signed nothing. I was {spent} down and I had written one line in a book.

== ch1_howrah | The Bridge
: if near(howrah_gh,160) & day<37
: quiet
: ch 1
> The bridge has no nuts and bolts in it. A man told me so within one minute of my looking at it. It is all rivets.
> I think they station him there.

== ch1_metro | Five Rupees
: on board:metro
: quiet
: ch 1
> Five rupees, and for five rupees they give you winter.

== ch1_tram | The Bell
: on board:tram
: quiet
: ch 1
: prio 5
> It started so gently that for a moment I thought the street had left without us.

== ch1_ferry | Six Rupees
: on board:ferry
: quiet
: ch 1
> Everybody on the ferry stood facing the front, not talking, like people about to be photographed.
`;
