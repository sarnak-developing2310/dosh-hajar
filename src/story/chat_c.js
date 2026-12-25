// Small talk with everybody else he can walk up to: the station, the hostel, the bosses in their own shops, and Titir, once they have met.
export const SCENES_C = `
== t_ramdin_heavy | The Heaviest Thing
: on talk:ramdin
: if rel.ramdin>9
: again 9
: prio 7
arko: What’s the heaviest thing you’ve ever carried?
~ ramdin: A harmonium. It wasn’t the weight. It complained, the whole way.
~ ramdin: A bridegroom. His knee gave way at platform nine. He was no trouble. It was the turban.
~ ramdin: A box as big as this, and there was nothing in it. An old man. He said, “Slowly.” So I went slowly.
~ ramdin: My own bag, when I came. Nineteen eighty-eight. Two shirts. I have never carried anything as heavy as that.
@rel ramdin +2
@need mood +2

== t_ramdin_early | Has It Ever Been Early?
: on talk:ramdin
: if day>1 & begun
: prio 8
arko: The 4:20. From Krishnanagar. Is it ever early?
ramdin: One time.
arko: When?
ramdin: The day you were on it.
> He said it as one would mention the weather. Then a wedding came out of the main gate, and he went to stand under it.
@rel ramdin +3
@need mood +3

== t_teaseller_cup | Have You Still Got It?
: on talk:teaseller
: if cup & day>2
: prio 8
teaseller: You! The first cup! Have you still got it?
arko: It’s on my window sill.
teaseller: What do you keep in it?
arko: A pencil.
teaseller: Twenty-six years I’ve been selling these. Lakhs of them, and all under the wheels. And there is ONE on a window sill.
> He gave me the next tea in two cups, one inside the other. “A spare,” he said.
@rel teaseller +5
@need mood +5

== t_teaseller_small | Small or Big?
: on talk:teaseller
: if day>2
: again 1.5
: prio 5
~ teaseller: Small or big?  || ছোট না বড়?
~ teaseller: Yes, brother? Small, big?  || ছোট, না বড়?
? 
- A small one | cost 10
  @sound tea_pour
  @need hunger +4
  @need mood +3
- A big one | cost 15
  @sound tea_pour
  @need hunger +6
  @need mood +4
- “I’m only passing.”
  ~ teaseller: Everybody is only passing. It’s a station.
  ~ teaseller: Then pass, pass. You’re standing in my queue.

== t_poltu_white | Six Thousand
: on talk:poltu
: if in.gariahat | near(gariahat,10)
: again 9
: prio 6
poltu: Sit, sit. Who is it for? Mother, wife, mother-in-law? For a mother-in-law we have a separate shelf.
?
- “I’m only looking.”
  poltu.smile: Nobody is only looking. Some people haven’t yet been told what they are looking at.
- “How do you know which one people want?”
  poltu: I bring down eleven. They push ten away. I look at what the other hand’s doing. The other hand hasn’t let go of the fourth one.
- “How much is that one?”
  poltu: Six thousand.
  arko: And really?
  poltu.laugh: “And really!” Where did you learn that? It took my nephew three years!
@rel poltu +3

== t_jagu_song | The Bill, Sung
: on talk:jagu
: if (in.pice | near(pice,9)) & h in 11..15.5
: again 6
: prio 6
jagu: Rice ONE, dal ONE, parshe ONE, lemon is LOVE, forty-five and eighty is one-two-five, and mind the step!
arko: Have you ever got one wrong?
jagu: In 1991. I sang it flat. The man paid four rupees too much, and he has come back every day since, to see if I’ll do it again.
@rel jagu +2
@need mood +3

== t_titir_first | You’re in the Light
: on talk:titir
: if met & !end_b
: prio 20
titir: You’re in the light.
arko: Everybody in your family says that.
titir: Everybody who comes in here stands there.
> I moved. She went on with the ear of an owl. After some time she held out the other brush, behind her, handle first, without looking.
> I took it. I had no idea what to do with it. I think that it was the best afternoon of the year.
@rel titir +3
@need mood +8

== t_titir_109 | One Each
: on talk:titir
: if met & !end_b & seen.t_titir_first
: again 1
: prio 12
~ titir: A man carrying a ladder. He was saying “excuse me” to the lamp posts. 11:40.
~ titir: Two nuns on one scooter. The one at the back was holding the shopping, and the other one’s veil. 9:15.
~ titir: Somebody has put a chair out for the postman. It says so on it. POSTMAN. 12:05.
~ titir: Blue. … No, that’s all. Just blue. On the side of a bus. 8:50.
? Yours
- “A cobbler asleep with his own shoe under his head.”
  titir: Whose shoe was it, if not his own?
  arko: He’d mended it for somebody.
  titir.smile: Then that’s two things. Write it properly.
- “A schoolgirl teaching her grandmother to use the zebra crossing.”
  titir: Did it work?
  arko: The grandmother stopped a bus with one finger.
- “Nothing much.”
  titir: Liar. Your ears have gone red.
@rel titir +2
@need mood +5
`;

export const LINES_C = `
* who=ramdin
Two-one-four. What? No trunk? Then why are you standing like that?
People pack as if the other end had no shops.
My son says there’s a machine now that does this. I said, can it say, “Move, or be moved”?
Hands. Knees. And then the back, but only on Sundays.
That one has got a cycle in it. He says it’s “clothes”.
I’ve walked to Delhi and back, on this platform. More than once.
If it rattles it’s kitchen. If it doesn’t, it’s books. Books are worse.
* who=ramdin h=5..9
Four long-distance ones before breakfast. My back is thanking the railway.
* who=ramdin if=rain>0.2
Rain. Now they all have two bags and one umbrella, and they look at me as if I’d brought it.
* who=ramdin day=20..33
Everyone’s got new shoes. They get off the train walking like ducks.
* who=ramdin if=ma_here
That was your mother? She thanked my trolley.
* who=ramdin day=38..45
Now they all go home, and everything’s heavier. It’s the sweets.

* who=teaseller
In May they moved us off the platforms. So I stand here, and the tea has to walk.
Hot, hot. Hold it by the rim. By the rim! … Everybody does that once.
He takes seven sugars. I have stopped saying anything. I only stir more loudly.
The 6:46 is my favourite. They come off it not knowing anything.
* who=teaseller h=4..7
Four in the morning is my best customer.
* who=teaseller if=rain>0.2
Come in, come under. A wet man drinks two.
* who=teaseller day=28..33
Drummers from tonight. They don’t buy much. They tap on everything.

* who=hostel
Sign here. And here. That one’s only so that I know what your signature looks like when it’s tired.
Bed eleven is free. Bed eleven is always free. You’ll see. … It’s the tap.
People leave behind their chargers, and one sock. Never two.
The gentleman in bed four has been “leaving tomorrow” since August.
There is a rule about singing. It’s been put up because of one person.
Mr Bagchi would like it known that the fan is not to be adjusted. Mr Bagchi would like many things known.
* who=hostel if=rain>0.2
No umbrellas in the dormitory. Last time one of them opened.

* who=montu
Front and back, or only front? It’s life’s great question.
A thesis has come in. Two hundred and twelve pages, on silence. He’d like it bolder.
If the machine eats it, don’t pull. Talk to it. Then pull.
“Attested copy.” Nobody knows what it means. They all want three.
There’s a man who comes every Friday, and photocopies his own hand. I’ve never asked.
Everybody’s in a hurry at a xerox shop. It’s the last place before the office shuts.
* who=montu day=10..13
The machine’s dry. I had it on the table, and I had the table on me.
* who=montu day=16..30
Puja donation books. Pink. They said “happy pink”. I’ve got three pinks. All of them look worried.

* who=jagu
No menu! It’s on the board! If it’s been rubbed out, it’s been EATEN!
Sit, sit, brother, there’s room. He’s finishing. … He’s been finishing for ten minutes. Look at him till he does.
We charge for the banana leaf, we charge for the lemon. The advice is on the house.
Same table since 1974, that one. He doesn’t order. We only bring it.
* who=jagu h=15.5..18
Shut the front. Now we eat. Nobody has seen anything till they’ve seen cooks eat.
* who=jagu day=12..30
At forty rupees the onion doesn’t go into the dal. It goes PAST the dal.

* who=bina
Don’t lean on the glass. It’s for looking through.
First the old ones, then the children, and then the ones who say “sugar-free”.
That sandesh has been here since this morning. So have I. Take the other one.
A box for a visit is twelve. A box for an apology is sixteen.
He wants a hundred, for a wedding, by four o’clock. Did the wedding not know?
* who=bina day=36..40
On Dashami I sell in five hours what I sell in five weeks. Everyone forgives everybody, and they do it with sugar.

* who=sohini
Smile when you speak. They can hear it. … Not that one. That one sounds like a robbery.
You’re allowed eleven minutes for lunch. I didn’t make the rule. I only cry about it in the lift.
If they shout, write down the first word, and the last. The middle is never about us.

* who=poltu
Six thousand. … For you, six thousand. But did you hear how I said it?
Never say that it’s “cheap”. Say, “It doesn’t show what it cost.”
Tant is for the morning. Dhakai is for being seen. Silk is for people you don’t like.
Fold it along the old line. A sari remembers.
* who=poltu day=18..33
Two days to go, or twenty, they all say the same thing. “I need it today.”
Forty saris out, and she’s taken the first one. She knew. She only wanted to be sure that the others were worse.

* who=munim
The ledger doesn’t have a mood. I have a mood. Be careful of both.
Thirty-one bales. It says thirty. Somebody has been generous. Find him.
In this lane a man’s word is worth more than his signature. That’s why nobody will give you his word.
I have written one “7” wrongly in my life. It cost us a truck of umbrellas.
* who=munim h=13..15
From one till two we sleep. The market falls a little. It’s used to it.

* who=sharmistha
Has he done his sums? All of them? On paper, or in theory?
He tells me that you’re strict. He sounded very pleased about it.
I work in a bank all day. I’d rather count money than his excuses. The money’s more consistent.
* who=sharmistha day=24..33
No tuition from Chaturthi. He has made me sign something. It had clauses.

* who=gour
Take the other end. Not that end. The end that’s heavier.
Straw first. People think that it’s clay. It’s nearly all straw. Same as people.
Don’t step there. That’s Ganesh.
Two in the morning she comes in and does the borders. Nobody asks her to. In the morning they’re only … done.
* who=gour day=20..26
Don’t talk to the old man today. Don’t talk to me either.

* who=titir if="met & !end_b"
That isn’t blue. That is what people SAY is blue.
Dadu says that you may stay if you’re quiet. I told him that you’re quiet. It’s only your shoes.
Pass me the thing. … The other thing. … You’re good at this.
Your seven still looks like a one. I’ve decided to like it.
Have you eaten? I’m only asking because she told me to.
Go away and look at something. Then come back and tell me.
I’ve written the hour. You write what it was. I want to see if we were in the same place.
Yes, all right. I looked for you too. On the Navami. I looked at everybody’s sleeves.
`;
