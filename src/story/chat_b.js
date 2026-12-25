// Small talk at the mess, in the Coffee House, at the stall and in the workshop: Mashima, Haradhan-babu, Farhad-chacha, Bubai, Nibaran-babu.
export const SCENES_B = `
== t_mashima_onion | Forty
: on talk:mashima
: if home.mess_amherst & day in 8..30 & h in 8..12
: again 11
: prio 7
mashima: Onions are forty. Forty! I said to him, are they from abroad? Have they got a passport?
arko: What did he say?
mashima: He said, “Mashima, you’ve been telling me that since they were four.”
mashima: So today there’s dal, and there’s affection. There is no onion.
?
- “I didn’t notice any difference.”
  mashima: Then you have no tongue, or you have manners. I’ll find out which.
- “I could bring some from Kole Market.”
  mashima.surprised: At what time?
  arko: Before the sun.
  mashima: … Two kilos. Small ones. Not the ones that he tells you are the good ones.
@rel mashima +2

== t_mashima_stairs | What the Third Stair Said
: on talk:mashima
: if home.mess_amherst & h in 16..22.8 & rel.mashima>12
: again 9
: prio 7
mashima: Somebody came in last night at ten to eleven, and stood on the third stair for a whole minute.
?
- “That was me. I was thinking.”
  mashima: What about?
  arko: Whether to go up quietly or quickly.
  mashima.smile: And in all that time she never stopped complaining. You can’t do either. You can only go up.
- “It was Raja.”
  mashima: Raja takes her two at a time. This was somebody who’d been standing on things all day.
- “How do you know it wasn’t a cat?”
  mashima: A cat would have apologised.
@rel mashima +2
@need mood +2

== t_mashima_radio | The Levels
: on talk:mashima
: if home.mess_amherst & radio_fixed & h in 18..22.8
: again 12
: prio 8
mashima: Shh. It’s the rivers.
> The old set was reading out the river levels, station by station, in a voice like a clean tablecloth. She nodded at each of them.
arko: Do you know all these places?
mashima: Not one. He used to listen to it. I used to say, what are the rivers to you?
mashima: He said, “I only like to know how they are.”
@rel mashima +3
@need mood +2

== t_haradhan_bus | A Man Reading a Bus
: on talk:haradhan
: if seen.coffee_house
: again 9
: prio 7
haradhan: They tell me that nobody reads any more. I saw a man this morning reading a bus.
haradhan: From one end to the other. He moved his lips. When he had finished, he did not get on.
?
- “Perhaps it wasn’t his bus.”
  haradhan: That did not prevent him from finishing it. There are professors who could learn from that man.
- “What did it say?”
  haradhan: It said “Garia to Bagbazar, via everything”. I would have cut it. But I would have been wrong.
@rel haradhan +3

== t_haradhan_semicolon | Two People at One Table
: on talk:haradhan
: if seen.coffee_house & rel.haradhan>18
: again 14
: prio 8
haradhan: Do you see those two? He has been looking at the sugar, and she at the window, for forty minutes.
haradhan: That is a semicolon.
arko: What’s the difference between that and a full stop?
haradhan: With a full stop, one of them pays.
> He watched them a little longer. When she laughed at last, he crossed something out in the air with the red pencil.
haradhan.smile: Ah. A comma. I withdraw it.
@rel haradhan +3
@need mood +3

== t_haradhan_tram | On Reading in Vehicles
: on talk:haradhan
: if seen.coffee_house & day in 14..33
: prio 8
haradhan: The great merit of the tram is that one can finish a chapter in it.
haradhan: I have never got beyond page nine in the metro. One is always arriving.
arko: They’re deciding now whether to keep them.
haradhan: I have read the notice. It says “rationalisation”. Whenever I see that word I count the furniture.
@rel haradhan +3

== t_farhad_bouni | The First Sale of the Day
: on talk:farhad
: if h in 10.4..11.6 & dow!=0 & book
: again 6
: prio 7
farhad: Wait! You’re the first. Don’t say anything. Buy something for ten rupees, and the whole day will follow you in.
?
- Buy the first thing you touch | cost 10
  > It was “Poultry, and Its Enemies”.
  farhad.smile: You see? Already a specialist.
  @rel farhad +4
  @need mood +3
- “And if I have an unlucky hand?”
  farhad: Then I’ll know by one o’clock whom to blame. That is also useful.
@rel farhad +1

== t_farhad_price | A Hundred
: on talk:farhad
: if book & dow!=0
: again 8
: prio 6
farhad: That one? A hundred.
arko: You sold the same one to that boy for thirty.
farhad: He needed it. You only want it.
?
- “How can you tell?”
  farhad: He looked at the last page, to see if the answers were in. You looked at the first, to see who it belonged to.
- “I’ll give you forty.”
  farhad.worried: Forty is what it’s worth! Don’t give me what it’s worth. Where will that end?
@rel farhad +2
@need mood +2

== t_bubai_lakhs | The Price of a Bulb
: on talk:bubai
: if seen.kites & day in 12..33
: again 14
: prio 7
bubai: The club has eleven lakhs. If I had eleven lakhs, I could buy fifty-five thousand sweets. At twenty rupees.
arko: What would you do with them?
bubai: I’d eat four. Then I would have a problem of storage.
bubai: The secretary-uncle says that it is not “spending”, it is “light”. I asked how much each bulb was. He went to look for somebody.
@rel bubai +3
@need mood +2

== t_bubai_tooth | Negotiations
: on talk:bubai
: if seen.kites & day in 6..34
: again 20
: prio 8
bubai: My tooth is loose. I’m not pulling it. We are negotiating.
?
- “What does it want?”
  bubai: More time. I’ve given it till the Puja. On Navami there’s mutton, and I’ll need all of them.
- “I had one like that. It’s in a tin.”
  bubai: Do you visit it?
  arko: My mother does.
@rel bubai +3
@need mood +2

== t_kartik_light | Don’t Stand in the Light
: on talk:kartik
: if day<31
: again 5
: prio 7
kartik: You’re in the light.
arko: Sorry.
kartik: It isn’t I who mind.
> He was doing an ear. It took him forty minutes. Nobody would ever see it. It was going to be behind the hair.
?
- Hold the lamp for him
  > I held the lamp. After a time he moved my wrist two inches to the left, with his own, because his fingers were busy.
  kartik: Hm.
  @rel kartik +4
- “Who will see it there?”
  kartik: She’ll know it’s there. You’d walk differently too, if you had only one.
  @rel kartik +3
@need mood +3

== t_kartik_slim | From the Front
: on talk:kartik
: if day in 5..30 & rel.kartik>4
: prio 8
kartik: Every year they come and tell me, make her slimmer.
arko: And do you?
kartik: From the front.
> He turned back to the clay. She had her back to us. It was my grandmother’s back exactly, when she was bending for a bucket.
@rel kartik +3
@need mood +2

== t_kartik_after | Half the Straw
: on talk:kartik
: if day>38
: again 5
: prio 8
kartik: Quiet, isn’t it?
kartik: Next is Kali. Kali only takes half the straw. She does the rest herself.
~ kartik: Sit. You may take the good stool. The one who sat on it has gone to Behala, with four arms.
~ kartik: A little boy asked me today, “Did you make God?” I said, “Only the outside.”
~ kartik: They’ve put her frame there, by the wall. Take a look. It’s only grass and string. You would never think it.
@rel kartik +3
`;

export const LINES_B = `
# ------------------------------------------------------------------ Mashima. She knows already.
* who=mashima
Shoes.
Somebody has used my hot water. I am not asking. I’m only looking at you while I say it.
That pencil line on the bathroom door is Bikash. From here to there is how long he sang.
A person who says “perhaps” to fish gets the tail.
In my day a mess boy wrote home on Sundays. I posted them. I never read one. You can tell from the envelope.
Don’t lean on that wall. That wall is leaning on us.
Third stair. She groans for strangers and for liars. For the rest she only sighs.
I don’t remind anybody about the rent. I sit here. It’s the same thing.
Somebody has put a trumpet under his bed. He thinks it’s a secret. It is a TRUMPET.
You’ve got one button missing. Leave it on the step. I’m not doing it for you, I am doing it for the shirt.
* who=mashima h=20..22.9
The door shuts at eleven. If you’re clever about it, the stairs will tell me.
Have you eaten? There’s a plate with a plate on top of it. I don’t know whose. It’s got your name on it.
* who=mashima if=rain>0.2
The roof leaks in three places. I know all three of them by name.
Umbrella THERE. Not on the shoes. Shoes there. Not under the umbrella. How did you people grow up?
* who=mashima day=11..14
It came up to the second stair. I sat on the fourth, and we looked at each other. It went down first.
* who=mashima day=12..32
The club came for the money. I gave them a hundred and one, and a piece of my mind. They wrote me a receipt for both.
* who=mashima day=33..37
Five days nobody sleeps, nobody pays, and everybody eats. If it lasted six we’d all be ruined.
* who=mashima day=38..41
Eat the naru. It’s not a request. It’s coconut, it has a date on it.
* who=mashima if=ma_gone
That mother of yours. She has moved my salt. … Don’t move it back.

# ------------------------------------------------------------------ Haradhan-babu. Every comma can be heard.
* who=haradhan
You may sit, or you may stand; but do not hover. Hovering is for commas.
An infusion is coffee with nothing to hide behind.
The poets are at the window. They have ordered one coffee and eleven glasses of water. It is a movement.
I have known six people who were called geniuses at this table. Four of them owe me money.
“Literally on fire,” says the newspaper, of a goalkeeper. I have written to them.
At seventy-four one does not have friends. One has witnesses.
That gentleman has been writing the same letter since 1996. It has become very short.
There is a hair in my infusion, and I believe it to be mine. We shall say no more about it.
I do not correct people. I merely repeat what they said, more slowly.
Nobody has ever been ruined by a semicolon; but I have known one or two who were improved.
* who=haradhan h=18.5..20
They are putting the chairs up. When they put mine up, I shall take it as a review.
* who=haradhan if=rain>0.2
In weather like this there used to be eleven of us. We had two umbrellas, and one opinion.
* who=haradhan day=11..14
I hear that Farhad’s dictionaries were wet. Then for once they will agree with one another; everything from “m” to “p” is now one word.
* who=haradhan day=16..33
The Puja numbers are out. Four hundred pages, nine novels, and one editor, who has gone to the hills.
* who=haradhan if=seen.sea_answer
That bird of hers has improved. The tail remains a matter for discussion.
* who=haradhan day=38..42
Shubho Bijoya. You may touch my feet, but quickly; one of the poets is looking.

# ------------------------------------------------------------------ Farhad-chacha. A title, or a price that is too low.
* who=farhad
“Everyday Repairs to the Umbrella.” Ten rupees. You have the face for it.
A man wanted a book on how to be happy. I gave him a railway timetable. He came back for the next year’s.
Don’t put your cup on Shakespeare. Put it on Commerce.
A book gets cheaper, and cheaper, and then it gets dearer. In the middle is when you should buy it.
You are looking for my spectacles? So am I.
“Law of Contract”, two volumes. The second is new. Nobody has ever reached the second.
He has asked me the price of everything, and now he’s asking me the time. That is a man with nowhere to go. Give him the stool.
They want to know what I have on “motivation”. I have a chair. I said, stand on it.
That shelf is in the order in which people gave up.
Somebody has pressed a flower at page 211. I can’t sell it now. What if he comes back?
* who=farhad h=10.4..12
First sale of the day. You’ve a lucky face. Touch something.
* who=farhad h=18.5..19.6
Help me with the tin sheet. … Left. My left. … Thank you. That’s Literature gone to bed.
* who=farhad if=rain>0.2
“Principles of Drainage”, 1911. Never opened. You can see why. You’re standing in it.
* who=farhad day=13..22
Everything I own has a wave in it now. I tell people it’s the binding.
* who=farhad day=16..33
The Puja numbers have come. They’re so thick that people buy them to reach the fan.
* who=farhad if=book
Two centimetres to the left. I’m only telling you what the dust says.
I don’t know who comes for it. I don’t know at half past eleven, usually, on Tuesdays and Fridays.
There’s been a lot of writing in my shop, for a place where people are supposed to read.
Some people come for a book, and some come to see if it has been moved.
* who=farhad if=vol3_back
All three! In a row! I’ve priced them so high that nobody will ever take them away.

# ------------------------------------------------------------------ Bubai. A small lawyer.
* who=bubai
I’ve got eleven minutes, and after that it’s Geography.
Did you know that Raja-da has never been to Digha? He told me in confidence. So I’m telling you in confidence.
Thamma says that I ask too many questions. I asked her how many would be enough.
If a tram leaves at twelve and a bus leaves at twelve, which one is late? Both. It’s a trick question. It’s also just true.
My mother says, “We’ll see.” I have collected forty-one of those. I’m going to present them all at once.
I know seven times thirteen. I’m not going to say it. I only want people to know that I know.
Did you have to pass an exam to be allowed up here?
* who=bubai day=24..33
A pandal is ninety percent bamboo. Bablu-da told Raja-da, and Raja-da told me. So it’s third-hand, but it’s a good number.
* who=bubai day=33..37
I have been allowed three rolls. One a day. I had them all on Shashthi, so now I’m allowed to look.
* who=bubai if=seen.sandhi
A hundred and seven. I counted by two methods. I wish it had been in the exam.

# ------------------------------------------------------------------ Nibaran-babu. Mostly to the clay.
* who=kartik day=0..31
Mm.
… No. Not you. The left one.
When it cracks it is telling you something. Wet cloth. Then listen.
They ring me up. “Is she ready?” I say, ask her.
Clay from the river, straw from the field, string from the shop. Whatever else there is, I didn’t put in.
There’s nothing wrong with my hands. Who said there was?
The lion always comes out looking like my brother-in-law. I’ve stopped fighting it.
Ten hands. People always ask about the eyes. Nobody asks about the ten hands.
* who=kartik day=0..31 if=rain>0.1
In this weather she sweats, and I sweat. Only one of us gets a fan.
* who=kartik day=25..31
Eleven of them to go out. I don’t go to the corner. I say it’s my knees.
* who=kartik day=38..99 if=met
You may hold the small brush. I haven’t said that you may use it.
She has put herself on the signboard. In the same size as me! … I measured.
`;
