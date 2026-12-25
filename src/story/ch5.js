// Chapter 5: Two Hands. 28 September to 4 October. The sky goes up a mile, a tram is studied, and a proofreader reads a notebook.
export default `
== tram_news | The Consultancy
: on talk:shibu
: if day in 14..30 & seen.tram5
: ride
: ch 5
: prio 46
shibu: They have appointed a consultancy.
arko: For what?
shibu: To find out whether trams run.
shibu: Two and a half months, and a report. I told them: stand here. Forty minutes. She will come. Write that down.
arko: What did they say?
shibu: That it was not in the scope.
> He gave me my ticket and did not let go of his end of it.
shibu: I have a letter also. From October I may choose a desk, or a bus depot. I have not shown it to her.
?
- “She’s made of iron and wood, Shibu-da.”
  shibu: And you are made of water and salt, they say. Somebody still packs your tiffin.
  @rel shibu +4
- “What will you choose?”
  shibu: I will choose to misplace the letter.
  @flag shibu_letter
  @rel shibu +8
- Pat the rail, twice
  @flag patted
  @rel shibu +10
  shibu.smile: You see, she liked that. Did you feel? She took the points like butter.
@need mood +3

== kash | The Sky Goes Up
: if day in 16..19 & h in 6..11.5 & walking & !inside
: quiet
: ch 5
: prio 12
> Nobody announces it. You come out one morning, and the sky has gone up by about a mile.
> I wrote to Ma that there was kash in flower along the railway line. She wrote back: “Here also. Same line.”
@me ma There is kash along the railway line.
@later ma 3m Here also. Same line.

== chanda | Emptiness
: if day in 14..21 & h in 18..21.5 & (near(mess,120) | home.mess & near(amherst,150)) & walking
: ch 5
: prio 32
@cast boy me 1.4 0.3
"Club secretary": Brother! New in the lane? Puja subscription. We are putting you down for five hundred and one.
arko: Five hundred and one what?
"Club secretary": This year it is a theme. Last year we had a temple of biscuits. This year the theme is Emptiness.
arko: What will there be in it?
"Club secretary": Nothing. It is costing eleven lakhs.
? The receipt book is open
- Fifty-one | cost 51
  @flag chanda
  "Club secretary": Fifty-one! Very good. That is one corner of Nothing. You must come and see it.
  @need mood +3
- A hundred and one | cost 101
  @flag chanda
  @need mood +5
  "Club secretary": Now you may complain about the loudspeaker. It is a paying member’s right.
- “I’ve only just got here. After my salary?”
  @flag chanda_later
  "Club secretary": Everybody has only just got here. That house, 1911, also only just. After the salary, then! It is written down.
@off boy

== two_hands | Two Hands
: if in.coffee & h in 13..20 & seen.coffee_house & book & day in 12..27 & letters>0
: goal Show the photographs to somebody who can read | Haradhan-babu, the Coffee House, after one | coffee
: open day in 13..27 & seen.coffee_house & book & letters>0 & h in 12..20
: main
: ch 5
: prio 54
@cast haradhan me 1.5 0.2 anim write
@shot two haradhan
@loop cafe 0.6
haradhan: You have been looking at that telephone as if it owed you money.
> I showed him the first page. He put on his other glasses. Then he took them off, and put on the third pair.
haradhan: Two people.
arko: Yes.
haradhan: Do not say yes. I have not begun.
@music book 3
haradhan: The black hand learned to write before 1955. Look at that khanda-ta. They stopped teaching it. It takes too long, and it is beautiful.
haradhan: Convent? No. A father, at a table, with a ruler. She does not press. She has never in her life had to write a thing twice.
haradhan: The blue one lifts the pencil before the word has ended. She is already looking at the next thing.
haradhan: Also, she spells “wind” correctly in English and wrongly in Bengali, so she has read more than she has been taught.
arko: Who are they?
haradhan: I am a proofreader, not a policeman.
> He went to the last page I had, and stayed there. 108. “Not yet.” No place, no hour.
haradhan.sad: The first lady is dead.
arko.surprised: How can you know that?
haradhan: It says ten thousand on the cover. She stops at a hundred and eight. A hand like this does not stop because it is bored.
haradhan: And nobody has corrected the blue one’s spelling since. She would have. In the margin. Very small.
> At the next table somebody laughed at the end of a long story. We waited for them to finish, although it was nothing to do with us.
@need mood +2
?
- “Should I stop writing in it?”
  haradhan: Is it badly spelled?
  arko: Probably.
  haradhan: Then go on. Somebody ought to be giving her something to correct.
- “What is the last page? It’s stuck. Two pages, glued.”
  haradhan: Tamarind-seed paste. Paperhangers use it. It is not an accident, look how straight. Leave it.
  haradhan: One does not open the last page of anything.
  @flag glue
@rel haradhan +8
haradhan: And tell her there is no such word as “definately”.
@shot free

== ferry_wave | The Other Boat
: if day in 18..20 & h in 16.6..18.1 & (ride.ferry | near(howrah_gh,45) | near(babughat,60) | near(fairlie,45) | near(prinsep,80)) & book
: goal Go and stand in number 1 | The Howrah ferry, the front, a little before sunset | howrah_gh
: open day in 18..20 & h in 14..18 & book
: main
: ch 5
: ride
: prio 58
@music river 3
> 2, 3 and 4 October were three holidays in a row, and the city had put on a clean shirt.
if riding
  > I stood at the front. You have to push a little. Then there is nobody in front of you, and it arrives.
else
  > I stood at the very end of the jetty. The wind came up the river as if it had an appointment.
> I put my arms out. I would not have done it on land.
> Another ferry was coming the other way, low in the water, with the whole sunset behind it. At the front somebody small had both arms out.
@shot up 4
> We passed at about forty metres. I could not see a face, only the shape, and something sticking up out of the hair, like a feather.
? Both boats sound their horns
- Wave
  @hero wave
  @sound ferry_horn
  @flag waved
  > She waved back. Or he did. Or they were only shaking the hair out of their eyes. Then the wake reached us and everybody had to hold on.
- Keep your arms out
  @sound ferry_horn
  @flag scarecrow
  > Neither of us moved. We went past each other like two scarecrows who have been put in different fields.
@found 1
@need mood +10
@flag wave
@shot free 1.6

== wave_letter | The 5:10 the Other Way
: if wave & ago.wave>14 & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day<27
: main
: ch 5
: prio 60
@cast farhad farhad 0 0
@sound sting_reply
@sheet wave_letter
> I looked at that for a long time. The hour beside it was the hour beside mine, with ten minutes taken off.
? Under it
- “It was me.”
  @flag told_wave
  @rel titir +10
- “Some people should not be allowed on boats.”
  @flag teased_wave
  @rel titir +12
- Only the hour
  @rel titir +5
@add letters
@need mood +8

== shyam_miss | Wet Paint
: if day in 14..25 & h in 19.6..22.5 & near(shyam_tram,16) & book & walking
: quiet
: ch 5
: prio 14
> On the iron post at the tram stop there was a blue thumbprint. I put my thumb on it, for no reason, and it came away blue.

== nafisa_fish | Nineteen Minutes
: if dow=0 & day in 6..28 & h in 6.5..11.5 & near(fish,28) & seen.save_books & walking
: goal Meet Nafisa | Sunday, Kole Market, by the fish. She would not say why | fish
: open dow=0 & day in 6..28 & h in 6..11 & seen.save_books & !seen.nafisa_fish
: main
: ch 5
: prio 48
@cast nafisa fish 0.9 0.5 anim stand_hold
@cast fishman fish 2.4 -0.4 anim squat
@shot two nafisa
arko: You want to buy a fish?
nafisa: No. Stand there. If I start to go sideways, talk to me about something dry.
> The man had the big blade upright between his feet. He drew a katla the size of a child down it, and the whole fish opened like a book.
nafisa.closed: Tell me when it’s over.
arko: He has forty more.
nafisa: Last Sunday I did fourteen minutes.
> She opened her eyes again. She had a small second-hand book open against her chest: Anatomy, for nurses, third edition.
nafisa: There’s an entrance test in January. I know the whole hand. Twenty-seven bones. I can do the hand in the dark.
nafisa: The only thing I can’t do is the red.
fishman: Didi, today you are green, not white. Green is better.
?
- Talk about something dry
  arko: Depreciation. There are two methods. In the straight-line method …
  nafisa.laugh: Oh God. That works. That’s incredible. Go on.
  @flag dry_talk
- Count the minutes for her
  arko: Fifteen. … Sixteen. … Seventeen.
  > At seventeen she took hold of my sleeve. At eighteen she let go of it.
- “Why customer support, then?”
  nafisa: Because it pays thirteen thousand five hundred, and the school wants fifty. And because nobody bleeds on a router.
nafisa.smile: Nineteen. That’s nineteen!
fishman: And not one fish bought in four weeks.
@rel nafisa +14
@need mood +6
?
- Buy a small one, for his patience | cost 80
  @rel nafisa +4
  fishman: From him! The one who only came to hold her up!
- “Next Sunday, then.”
  fishman: I will keep her the big one.
@shot free
@off all

== thakuma_letter | Who Is Asking
: if letters>2 & rel.titir>18 & near(farhad,8) & h in 10.5..19.4 & dow!=0 & day in 13..27 & (seen.two_hands | day>17)
: goal There is a long one in the book | Farhad’s stall | farhad
: open letters>2 & rel.titir>18 & day in 15..27 & dow!=0 & h in 10.5..19.4 & (seen.two_hands | day>17)
: main
: ch 5
: prio 59
@cast farhad farhad 0 0
farhad: Today take the stool.
@music book 3
@sound sting_reply
@sheet thakuma_1
@sheet thakuma_2
> The tram went by behind me. I did not hear it. I only saw the shadow go over the page.
> I had thought it was a game. It was a sort of tiffin box.
? What do you write?
- “What would she have said about 32?”
  @flag asked_her
  @rel titir +14
- “My mother asks me every night whether I have eaten. It is the same question.”
  @flag same_question
  @rel titir +16
- “I am sorry.” And then, because that is not enough: the hour
  @rel titir +10
farhad: She used to come here herself. On her own feet, till she was seventy-nine. She bargained upwards.
arko.surprised: Upwards?
farhad: She said I was robbing myself.
@add letters
@flag knows_thakuma
@need mood +6

== mashima_notice | Behind the Calendar
: if home.mess_amherst & in.mess & day in 15..26 & h in 17..22.5 & rel.mashima>12
: main
: ch 5
: prio 41
@cast mashima me 1.4 0.3 anim sit
> The calendar at the foot of the stairs had come down in the damp. There was a paper behind it, pinned at all four corners.
@sheet notice_house
arko: Mashima. What is this?
mashima: An old one.
arko: It’s from August.
mashima: That is what I said.
> She took it out of my hand, and looked for somewhere to put it, and there was nowhere, so she sat on it.
mashima: My father-in-law built these stairs. He tested every one with a full pot of water on his head. They have been dangerous since 1931.
?
- “Do the boys know?”
  mashima.worried: They know the third stair is my friend. They do not know that she is ill.
  @rel mashima +4
- “You have to answer it. There’s a date.”
  mashima: In English? To an Executive Engineer?
  arko: I know a man who would enjoy it very much.
  @flag notice_help
  @rel mashima +10
- “I won’t say anything.”
  mashima: I did not ask you to. … Did you eat? There is some posto kept back. It is not for you. It is only kept back.
  @flag notice_secret
  @rel mashima +8
  @need hunger +14
@off mashima

== notice_answer | Sir, With Reference To
: if notice_help & in.coffee & h in 13..20 & day<37
: ch 5
: prio 47
@cast haradhan me 1.5 0.2 anim write
arko: Haradhan-babu, I need a letter to the Corporation.
haradhan.smile: At last. A form with a future.
> He wrote for forty minutes. He used “notwithstanding” twice, and “the said staircase” as if it had been knighted.
haradhan: “The said staircase has complained of its own accord since 1931, and has at no time been known to act upon it.”
haradhan: They will send a man. He will be young. She must give him tea, and she must not be brave.
@flag notice_sent
@rel haradhan +8
@need mood +5

== work_settled | The Same Clerk
: on work
: if allshifts in 7..14 & job
: ch 5
: prio 40
if job.tea
  > A clerk held out his hand without looking up, and I put a glass in it, without looking up. It was the right one. Less sugar.
  > It was the first time anybody in the city had taken me for granted. I went about with it all day like a medal.
elif job.dtp
  > A man asked for the boy who sees things. He meant me. He had a gravestone to check.
elif job.pice
  > I sang out table nine without opening my mouth to think. Jagu-babu stopped writing, and then went on writing.
elif job.clay
  @cast kartik me 1.4 0.2 anim paint
  kartik: That finger.
  arko: Which?
  kartik: Nobody will know which. … That is all I wanted to say.
elif job.sweets
  > An old gentleman asked for me by name, to choose his sandesh. He said I looked at them as if they were going on a journey.
elif job.calls
  > A woman in Leeds told me that her router had never worked, not really, not since her husband. We were on the line for nineteen minutes.
  > Sohini had been listening. She did not mark it. She took off her headset and went and stood by the window.
elif job.cloth
  > A bride’s aunt said, “Not him. The tall one, who doesn’t talk.” I had only been trying to remember the prices.
elif job.godown
  @cast munim me 1.4 0.2 anim write
  munim: Write today’s. I will rest my eyes.
  > He had never let anybody write in it. I drew the first line. My hand did not shake till afterwards.
elif job.tutor
  > He got eleven out of twenty. He has asked me not to mention the other nine, and I have given my word.
elif job.rider
  > I knew which bell to press, and which one shouts. A dog in Beniatola had stopped getting up for me.
else
  > I had stopped looking for the kettle, the switch, the third key. My hands went there by themselves.
@need mood +5

== late_boss | Ten Minutes
: on work
: if lates>1 & job & !seen.late_boss
: ch 5
: prio 45
> I was late again. By my father’s watch I had been exactly on time, which shows you what comes of relying on it.
arko: I’m sorry. The road …
> “The road is where it was yesterday,” said {boss}. “So are we.”
?
- “It won’t happen again.”
  > We both knew that it was a thing one says. But I set the alarm across the room, on the tin trunk, where it would hurt.
- Say nothing, and start
  > I did the worst job first, without being told which it was. By noon nobody was angry. They were only keeping the receipt.
  @need energy -3
`;
