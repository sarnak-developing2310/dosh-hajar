// Chapter 3: Arithmetic. 19 to 23 September. Fees, first mistakes, a chair that is taken, and a tram called Buri.
export default `
== fee_office | Bright Future
: if near(bright,9) & h in 10..18.5 & dow!=0 & day in 1..8 & !job & walking
: ch 3
: prio 55
@cast roy bright 0.6 0.4
@shot two roy
roy.smile/namaskar: Come, come, come. You have come for the airport post. Very good timing. We are closing the list today.
arko: Which list?
roy: Ground staff. Twenty-two thousand, uniform, one meal. There were fourteen posts. Thirteen have gone.
> On the wall there was a picture of an aeroplane. It was a calendar, from another company, from last year.
> Six new plastic chairs with the wrapping still on the legs. A stamp, a stamp pad, a fan. No dustbin. No kettle.
roy: Only the registration to do. Fifteen hundred. Fully refundable, by policy.
?
- “Whose policy?”
  roy: The company’s policy.
  arko: Which company?
  roy.smile: The company is confidential until joining.
- “What would I do there, exactly?”
  roy: Ground … staffing. On the ground. You will be trained.
- “Can you take it out of my first salary?”
  > His face did not change at all. That was how I noticed it. Everybody else’s had moved a little all week, whenever I spoke.
  roy: That is not the system.
roy: There are three boys coming at four. I am telling you as a brother.
? Fifteen hundred rupees
- Pay the registration | He already has the receipt book open | cost 1500
  @flag scammed
  @sound stamp
  > He stamped it twice. It was a beautiful receipt. I have never had a better one for anything that was real.
  @sheet fee_receipt
  roy: Monday, ten o’clock. Bring two photographs and a positive attitude.
  @need mood +3
- “I’ll ask at home, and come back.”
  roy: By then it will be gone.
  arko: Then somebody will be very happy.
  @flag dodged_fee
- “There’s no dustbin.”
  roy.surprised: Sorry?
  arko: In an office. By eleven in the morning there is always something in the dustbin.
  > We both looked at the place where it would have been. Then he looked at his watch, and I went down the stairs quite quickly.
  @flag dodged_fee
  @need mood +4
@off roy

== fee_shutter | The Same Number
: if near(bright,14) & scammed & ago.scammed>40 & h in 8..20 & walking
: ch 3
: prio 56
> The shutter was down. Through the gap at the side I could see the aeroplane.
@cast boy bright 1.4 0.3 anim lean
boy: It says Monday, ten o’clock. Is it the right building? I have come from Canning. I took the 5:10.
> He was holding a receipt. It had been stamped twice. I took mine out and we put them side by side on the wall.
> They had the same number.
boy.worried: That’s the registration number, no? For everybody?
?
- Tell him
  arko: There’s no post. There’s no airport either. I mean there is, but it doesn’t know about us.
  boy.sad: My brother gave me that. He sold his …
  > He did not say what. He folded the receipt along its folds, very exactly, as if it might still be needed.
  @flag told_boy
- “Let’s go to the thana.”
  arko: They’ll have heard of him.
  > The officer on duty wrote down our two names under seven others. “He has a nice stamp,” he said. “They all say so.”
  @flag told_boy
  @flag thana
  @need energy -4
- Say you are not sure, and leave him there
  > I said perhaps it was a holiday. I have thought about that sentence more often than about the fifteen hundred.
  @need mood -8
if told_boy
  ?
  - Buy him breakfast. He has a train to catch | cost 40
    @need mood +6
    boy: You lost the same as me and you are buying the kochuri.
    arko: I had a head start. I’ve been stupid here since the fourteenth.
  - Tell him about the tea stall by Mahakaran
    arko: Ask for Bablu-da. He’ll give you a percentage. It helps.
@need mood -4
@off boy

== fee_warn | A Businessman
: if dodged_fee & ago.dodged_fee>30 & near(bablu,8) & h in 6..19 & dow!=0 & !scammed
: ch 3
: prio 35
@cast bablu bablu 0 0
@cast boy bablu -1.1 1.2
boy: Dada, which way is Bright Future Placement? They are closing the list today.
> Bablu-da looked at the sky, the way he does before a big number.
?
- “They have been closing it since last week. Do they have a dustbin yet?”
  boy: A what?
  bablu: Sit down, brother. Ten rupees’ worth of tea, and this gentleman will save you fifteen hundred. That is fifteen thousand percent.
  @flag warned_boy
  @need mood +7
  @rel bablu +6
- Say nothing. It’s his money
  bablu: Straight on, second left, up the stairs.
  bablu: … You have been there?
  arko: Yes.
  bablu: Hm. Forty percent.
  arko: Of what?
  bablu: Of what I thought of you.
  @rel bablu -6
@off all

== first_shift | The First Mistake
: on work
: if allshifts<3 & job
: main
: ch 3
: prio 60
@goal off
if job.tea
  @cast bablu me 1.2 0.2
  > A clerk had left a hundred-rupee note under his glass. I ran after him as far as the post office with it.
  bablu: You left the stall. Eleven people waited. One of them was from Audit.
  arko: He’d left a hundred rupees.
  bablu: I know. I saw. … Good. Don’t do it again.
  bablu: Do it again. But run faster.
elif job.dtp
  @cast montu me 1.2 0.2
  montu: Two hundred wedding cards. “Shubhro.” You have made it “Shubhra.”
  arko: The first one looked like a spelling mistake.
  montu: That is the groom. You have married the girl to her own sister-in-law.
  > We did two hundred again. He showed me how to hold the magnifier so that you read letters, and not what you expect.
elif job.pice
  @cast jagu me 1.2 0.2
  jagu: Table six had two pieces of rui. You sang one.
  arko: He only told me one.
  jagu: The gentleman has forgotten. The rui has not. Look at the bones, always look at the bones. The bones are the bill.
elif job.clay
  @cast gour me 1.2 0.2
  gour: Who leaned on Kartik?
  arko: … Has he fallen?
  gour: He has lost a finger. Tell Dadu yourself.
  @cast kartik me 1.6 -0.9
  kartik: Which hand?
  arko: The left. I’m sorry.
  kartik: He holds the bow in the right. Wet a piece this size. No. This size. Now make a finger. You have ten to look at.
elif job.sweets
  @cast bina me 1.2 0.2
  bina: That box had thirteen in it.
  arko: One was a little broken, so I put in …
  bina: Generosity is my department. Yours is twelve.
  bina: Eat the broken one. Go on. How do you expect to sell what you have not understood?
  @need hunger +4
elif job.calls
  @cast sohini me 1.2 0.2
  sohini: You said sorry eleven times in four minutes.
  arko: He was very angry.
  sohini: One at the beginning, one at the end. The middle belongs to the router.
  sohini: And on the phone you are Aaron.
  arko: Why?
  sohini: Because Arko takes forty seconds, and we are measured on two hundred.
elif job.cloth
  @cast poltu me 1.2 0.2
  arko: Forty-one saris, Poltu-da. She looked at forty-one and said she’d come back with her sister.
  poltu: There is no sister. She had an hour, and she wanted to see something beautiful. So she came to us and not to a doctor.
  poltu: Fold.
elif job.godown
  @cast munim me 1.2 0.2
  munim: You sent bale 412 to Asansol. It wanted to go to Dhanbad.
  arko: Shall I rub it out?
  munim.surprised: Rub? In this book? Forty-one years, and there is no rubbing in it.
  munim: One line through. Thin. So that tomorrow you can still read what sort of fool you were. I look at mine every New Year.
elif job.tutor
  @cast sharmistha me 1.2 0.2
  sharmistha: He says you told him nobody needs seven-eighths.
  arko: I said nobody has ever asked me for seven-eighths.
  sharmistha: He has now informed his school.
elif job.rider
  > Third floor, left-hand door. An old lady took the bag, said “At last,” and shut it. Four flights down, I looked at the name.
  > I went back up. She was on the second kebab. She said nobody had sent her anything since the Pujas.
  ?
  - Pay for the order yourself | cost 180
    @need mood +7
    > I told the app I had dropped it. The app was very disappointed in me. She had asked me my name and written it on the wall by the phone.
    @flag kebab_lady
  - Explain
    > She paid me in coins from a powder tin and gave me back the tin lid by mistake. I still have it.
elif job.books
  @cast farhad me 1.2 0.2
  > I had put the poets with the poets. He could not find anything for a week.
  farhad: Poets do not go with poets. They fight. Poets go next to law. Lawyers buy them by accident and it does them good.
else
  > The first day I did everything twice, once wrongly. Nobody shouted. They only sighed, all of them, on the same note.
@need mood +2

== coffee_house | The Possibility of My Friends
: if in.coffee & h in 13..20 & begun
: goal Ask somebody to look at the CV | The Coffee House, upstairs by the pillar, after one | coffee
: open day in 5..20 & !seen.coffee_house & h in 12..20 & roof
: main
: ch 3
: prio 52
@cast haradhan me 1.5 0.2 anim write
@shot two haradhan
@loop cafe 0.6
haradhan: That chair is taken.
arko: Sorry. By whom?
haradhan: By the possibility of my friends.
haradhan: They have been a possibility since 2009. Sit.
haradhan: And what is that in your hand, which you are holding as if it were a result?
arko: My CV.
> He held out his palm without looking up. There was a red pencil behind his ear. I had not seen it move, and then it was in his fingers.
haradhan: “Hardworking and dynamic.” Which?
arko: Both?
haradhan: They are different men. I have worked with each of them.
haradhan: “Proffesional.” Two f’s and one s. You have the right number of letters, young man. They are only badly distributed.
haradhan.sad: Like everything.
haradhan: “Reference available on request.” I request it.
?
- “I don’t have one yet.”
  haradhan: Then do not offer it. Never put in a letter what you would have to act in a room.
- “My mother.”
  haradhan: She is prejudiced. Although in my experience they are the only ones who have read the whole of you.
- “I was hoping you.”
  haradhan.surprised: You have known me for four minutes!
  haradhan: … I shall write that you are punctual. Are you punctual?
  arko: I’m ten minutes early, by my watch.
haradhan: Forty years I read proofs. Railway timetables, novels, one national constitution, abridged.
haradhan: Nobody ever wrote in to thank me for a mistake that was not there.
> When he gave it back there was more red on it than black. It was half the length. It sounded like somebody I would hire.
@flag cv_fixed
@rel haradhan +15
haradhan: You may bring me an infusion on the day you are employed. Until then you may bring me the menu. There is an error in it.
?
- Order him one now | cost 25
  @rel haradhan +6
  haradhan: That was unnecessary, and I notice that I am pleased.
- Read the menu
  arko: “Omlet.”
  haradhan.smile: He has the eye. Since 1983. I have shown it to four managers. They say people like it.
@need mood +5
@shot free

== bubai_fractions | Seven People, One Cake
: if (dow=0 | day=4 | day=18) & day in 5..20 & home.mess & h in 8..19 & (in.mess | near(mess,25))
: ch 3
: prio 34
@cast bubai me 1.3 0.2 anim sit
bubai.sad: Why would anybody cut a thing into seven?
arko: Perhaps there are seven people.
bubai: Then you should cut it into eight and somebody gets two.
arko: Who?
bubai: The person with the knife.
> He had written this down as his answer. The teacher had put a question mark, and he had put a full stop after it.
?
- Explain it with the stairs
  arko: How many stairs to your Thamma’s landing?
  bubai: Fourteen. You can jump the third one.
  arko: So when you have done seven, how much is left?
  bubai: Half. … And if I have done two, it’s a seventh. … Oh, that is a dirty trick.
  @rel bubai +8
- Explain it with your salary
  arko: I have {cash}. A third of it is rent.
  bubai: That is not a fraction. That is a tragedy. Thamma says so.
  @rel bubai +5
- “Honestly? I’ve never needed a seventh.”
  bubai: You have a degree, and you say this?
  arko: In commerce.
  bubai: I am telling my school.
  @rel bubai +6
@off bubai

== tram5 | Buri
: on talk:shibu
: if day in 1..37
: goal Ride the old tram | Route 5, College Street to Shyambazar. Six rupees | tram_cs
: open book & letters>0 & day in 2..14 & !seen.tram5 & h in 6..20
: ride
: main
: ch 3
: prio 50
shibu: Six rupees. You are the only one, so you get the whole tram for it.
arko: Is it always this empty?
shibu: She was full in 1978. Ask her.
arko: Ask whom?
> He patted the wooden rail over the window, twice, the way you would pat a cow.
shibu: Buri. The old lady. She doesn’t like Nirmal Chandra Street, and she sulks on wet Tuesdays. Otherwise she is no trouble.
shibu: They have built twenty flyovers to go faster. Have you ever been on one at six o’clock?
> We overtook a whole line of cars at the crossing, windows open, bell going, at the speed of a man who is not worried.
@sound tram_bell
shibu: Not that seat.
arko.surprised: It’s wet?
shibu: It’s occupied. A girl. She got down as you got on, by the other door. She draws. The seat remembers.
> There was a smear of blue on the arm of it, still wet.
?
- Sit somewhere else
  @rel shibu +6
  shibu: Good. You have manners towards furniture.
- “What does she draw?”
  shibu: Whatever does not sit still. Me, once. She gave me three ears. She said the tram was moving.
  @rel shibu +4
@found 2
shibu: Fourteen months I have left. The question is only which of us goes first.
@flag shibu14
@need mood +6

== stall_rules | How It Works
: if letters>0 & pending>0 & near(farhad,8) & h in 10.5..19.4 & dow!=0 & walking & !seen.stall_rules
: ch 3
: prio 57
@cast farhad farhad 0 0
farhad: What is all this paper?
arko: Tram tickets. I write it down when I see it, and copy it in here.
farhad: So now I have a lending library, an address office and a clerk.
> I borrowed the end of the plank, and copied. It takes longer than you think to write one true line about a thing.
@copy
farhad: It will be read tonight?
arko: I don’t know. When does she come?
farhad.smile: I sell books.
@rel farhad +3

== broke_first | Under Two Hundred
: if money<200 & day in 1..36 & begun & walking & !seen.broke_first
: ch 3
: prio 33
: quiet
> {cash}. I had started thinking of things by what they were in cups of tea.

== broke_bablu | On the Page
: on talk:bablu
: if money<90 & day<37 & !bablu_credit
: ch 3
: prio 54
bablu: You read the board three times. Sit.
arko: I’m not thirsty.
bablu: Ninety percent of people who say that are holding their stomach.
@sound tea_high
@need hunger +16
@need mood +4
> Tea, two biscuits, and an egg that he said was cracked. It was not cracked. I watched him crack it.
bablu: It is written down. Name, amount, date. I do not give anything free. Free makes people angry.
@flag bablu_credit
@rel bablu +8

== broke_jagu | Ordered by Mistake
: on talk:jagu
: if money<150 & hunger<45 & !job.pice
: again 6
: ch 3
: prio 40
jagu: You. Can you eat rice?
arko: … Yes?
jagu: Table four has ordered and gone. One vegetable meal, paid. I am not going to throw it at a crow.
> There was nobody at table four. There was no plate on it, no water ring, no bones. It had been wiped since morning.
?
- Eat
  @need hunger +48
  @need mood +5
  @rel jagu +8
  > He did not look at me the whole time. He was adding up something that was already added up.
- “I can wash the plates after.”
  @need hunger +48
  @need mood +7
  @need energy -4
  @rel jagu +14
  jagu: Did I ask? … The big ones first.

== broke_raja | In the Shoe
: on wake
: if money<120 & home.mess & day in 8..36
: ch 3
: prio 42
> There were two hundred rupees in my left shoe. I am quite careful about what I keep in my left shoe.
@earn 200 "Found in a shoe"
@cast raja me 1.6 0.4 anim sit
raja: What? No. Must be the lizard. He gets a bonus this month.
@flag raja_200
@rel raja +10
@off raja
`;
