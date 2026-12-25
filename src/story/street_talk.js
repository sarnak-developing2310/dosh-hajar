// What strangers say to each other on the pavement, two to four lines at a time. Read and acted by people/chats.js.
//   * who=student,young h=9..20 day=1..33 where=college_street if=rain>0.15     sets what follows; the kinds are in SETS of chats.js
//   A: one of them   B: the next   C: a third   K: a child        ^ at the end of a line: the others laugh
// An empty line ends a conversation. Nobody here has a name, and nobody says more than fits over a head (64 letters).
export default `
# ------------------------------------------------------------------ students
* who=student
A: Did you finish the practical copy?
B: I finished the cover.
A: Same. I’ve drawn a margin too. ^

A: Did he take attendance today?
B: He took mine yesterday, and I wasn’t there.
A: Then who said “present”?
B: I have good friends. ^

A: What are you reading?
B: Economics.
A: You’re holding it upside down.
B: So is the economy. ^

A: My mother thinks I’m in the library.
B: You’re near the library.
A: That’s what I told her. Near. ^

A: The notes are on the group.
B: Which group?
A: The other one. The one without Sir in it.

A: How much for your old Physics book?
B: I’m very attached to it.
A: Fifty rupees.
B: Take it. ^

A: Phuchka or a roll?
B: I’ve got thirty rupees.
A: Phuchka. And we both drink the tamarind water.

A: The form closes today.
B: Which form?
A: The one you told me about last week!

* who=student where=college_street
A: One cold coffee, three straws?
B: Four. He’s bringing his cousin.
C: She doesn’t drink coffee. She only argues. ^

A: Is this the right edition?
B: It’s the seventh. We need the ninth.
A: What did they change?
B: The cover. And the price. ^

A: He says it’s out of print.
B: They all say that.
A: There are six of them behind him.

* who=student,young if=rain>0.15
A: You’ve got an umbrella, and you’re soaked!
B: It’s new. I didn’t want to spoil it. ^

* who=student,young day=14..32
A: What are you wearing on Ashtami?
B: Yellow.
A: I’m wearing yellow!
B: Then we’re a pair of taxis. ^

# ------------------------------------------------------------------ young people
* who=young
A: I’m on a diet.
B: Since when?
A: Since I finish this roll. ^

A: You said five minutes.
B: Five minutes from when I leave.
A: And when did you leave?
B: Just now. ^

A: He hasn’t replied.
B: Since when?
A: Eleven minutes.
B: Put the phone in the bag. Now give me the bag.

A: I’ve got an interview tomorrow.
B: What will you say?
A: Yes. To everything.

A: The rent’s gone up.
B: And the water?
A: The water still comes down. One drop at a time.

A: New haircut?
B: The barber was telling a story. I couldn’t stop him. ^

A: Where are we eating?
B: Where did we eat last time?
A: Where we fought about where to eat.

* who=young h=16..22
A: Are you coming to see the match?
B: Where?
A: The house with the big television, and the angry uncle.

# ------------------------------------------------------------------ offices
* who=office
A: How was the bus?
B: I stood on one foot from Shyambazar.
A: And the other foot?
B: It’s coming on the next bus. ^

A: Has the file moved?
B: From his table to hers.
A: That’s quick. Last year it took till the rains.

A: The lift’s working today.
B: Did you take it?
A: No. I don’t trust it in a good mood. ^

A: The boss came at nine.
B: Nine! Why?
A: His clock’s wrong. Nobody has told him. ^

* who=office h=12..15
A: What’s in the tiffin?
B: Potol.
A: Again?
B: We got a good price on potol. For the whole week.

* who=office h=16.5..21
A: Going home?
B: Tea first. Then I’ll think about home.

* who=office h=8..12
A: Did you get a seat this morning?
B: I got a window.
A: Very good!
B: There was a man sitting in it. ^

* who=office day=8..32
A: I’ve asked for Ashtami off.
B: Everybody has asked for Ashtami.
A: I asked in March.

* who=office day=20..24
A: Has the salary come?
B: The bank says by evening.
A: Which evening? ^

* who=office if=rain>0.15
A: Half the office hasn’t come.
B: Where are they?
A: Under the flyover. With the other half.

* who=it
A: Is the server back?
B: The server’s fine. The man with the password is on leave.

A: I’ve fixed it.
B: How?
A: I switched it off, and I prayed. ^

A: Which floor has the good coffee?
B: Not ours.
A: I know it’s not ours. I’ve had ours.

# ------------------------------------------------------------------ shopping
* who=shop
A: Six hundred, he said!
B: And you?
A: I said two hundred, and walked away.
B: Slowly, I hope. ^

A: Is it the same blue?
B: In the shop it was.
A: In the shop everything is the same blue.

A: We came for one blouse piece.
B: And a bucket.
A: It was a very good bucket.

A: Who’s this sari for?
B: My sister-in-law.
A: The one you like?
B: No. That’s why it’s beige. ^

A: Have you got the list?
B: I’ve got the bag.
A: I said the list. You said yes.

* who=shop,home day=8..30
A: Onions are forty!
B: They were thirty-six yesterday.
A: Then yesterday was the day to cry.

* who=shop,family day=8..32
A: These shoes are tight.
B: They’ll open up.
A: When?
B: Just after the Pujas. ^

A: One for you, one for him, one for his mother.
B: And for yourself?
A: I’ll come again on Sunday. Alone.

* who=shop if=rain>0.15
A: We’ll stand here till it stops.
B: It’s a sari shop.
A: I know what it is. ^

# ------------------------------------------------------------------ the para
* who=home h=6..12.5
A: What fish did you get?
B: One that looked me in the eye.
A: How much?
B: Eat first. Then I’ll tell you. ^

A: Did the water come this morning?
B: At five. For ten minutes.
A: And you?
B: I came at eleven minutes past.

* who=home
A: No current since ten.
B: The whole para?
A: Only our side. The other side is waving at us.

A: They’re painting the house opposite.
B: What colour?
A: Loud.

A: My son’s learning the guitar.
B: How nice. And you?
A: I’m learning to take long walks. ^

A: Your plants are doing well.
B: It’s the neighbour’s water.
A: Does he know?
B: He says his plants are thirsty. ^

* who=home,old dow=0 h=7..13
A: Mutton today?
B: It’s Sunday. What else is Sunday for?

* who=home,old day=26
A: Did you wake up at four?
B: The radio did. I only listened.

# ------------------------------------------------------------------ the old ones
* who=old
A: How’s the knee?
B: It says it’ll rain.
A: Mine says tomorrow.
B: Yours was always late. ^

A: What does the paper say?
B: The same as yesterday. They’ve changed the date.

A: The tram was ten paise in our time.
B: And you didn’t pay that either. ^

A: Sugar?
B: A hundred and forty.
A: And in the tea?
B: Two spoons. Don’t tell my daughter. ^

A: My grandson has taught me the phone.
B: And?
A: I’ve sent my photograph to the milkman. ^

* who=old day=1..32
A: Is your son coming for the Pujas?
B: He says so.
A: He said so last year.
B: I’ve aired the bed. One airs the bed.

* who=walker h=5..9.5
A: Six rounds today.
B: I counted four.
A: You had your back to me for two. ^

A: The doctor said, walk every day.
B: And do you?
A: To the kochuri shop. Every day. ^

# ------------------------------------------------------------------ children, families
* who=child
A: If you swallow a seed, a tree grows in you.
B: I swallowed two!
A: Then you’ll be a garden.

A: Did you do the sums?
B: Only the easy ones.
A: Which ones were easy?
B: None. ^

A: My water bottle’s a rocket.
B: Mine’s a water bottle.

A: You be the tram.
B: I was the tram yesterday!
A: Then be the conductor. You can shout.

* who=child day=1..31
A: I can hold my breath till that bus goes.
B: It’s parked. ^

A: How many days till the Pujas?
B: {pujas}. And the rest of today.

* who=child if=rain>0.15
A: Look! A boat!
B: That’s my shoe! ^

* who=field
A: That was a goal!
B: The bag moved.
A: The bag is the goalpost!
B: That’s what I’m saying. ^

A: Who’s in goal?
B: Whoever came last.
A: But I came first!
B: Then you’re captain. And in goal. ^

* who=family
A: First we eat, then we shop.
B: Last time we ate twice.
A: We shopped twice as well.

K: I want that one.
A: Which one?
K: The one that’s flying away. ^

A: Hold my hand.
K: You’re holding two bags!
A: Then hold a bag. ^

A: Did you lock the door?
B: I thought you did.
A: Walk faster.

* who=parent
A: Does yours eat his tiffin?
B: He says he shares it.
A: With whom?
B: I’ve seen the crows. They’re very healthy. ^

A: What did yours get in Maths?
B: A headache.
A: Mine too. ^

* who=couple
A: Say something.
B: That cloud looks like a cauliflower.
A: Something else.
B: … A large cauliflower. ^

A: What did your mother say?
B: She asked if you eat fish.
A: And?
B: I said you’re learning. ^

A: Shall we take the tram?
B: It’s slow.
A: Yes.

* who=couple if=rain>0.15
A: You’re on my side of the umbrella.
B: It’s a small umbrella.
A: You bought it.
B: I chose it very carefully. ^

# ------------------------------------------------------------------ work
* who=work
A: Has the lorry come?
B: It’s coming.
A: It was coming at six.

A: Have you eaten?
B: Muri.
A: Only muri?
B: And a green chilli. It was a feast.

A: How heavy is it?
B: He says twenty kilos.
A: He isn’t lifting it. That’s why it’s twenty. ^

A: My boy has passed. Class eight!
B: Class eight!
A: He reads me the bus numbers now.

A: What did he pay?
B: Two hundred and fifty.
A: He said three.
B: He says a lot before the work.

* who=work day=15..32
A: Going home for the Pujas?
B: If I get a ticket.
A: And if you don’t?
B: Then I’ll go standing.

* who=work if=rain>0.15
A: Cover the sacks!
B: And us?
A: We dry by ourselves. ^

* who=work,any where=burrabazar
A: Thirty bales for Assam, tonight.
B: Where’s the cart?
A: Behind the other cart.

# ------------------------------------------------------------------ at the tea stall, at a counter
* who=tea
A: This year we’ll win the league.
B: You said that last year.
A: Last year I was early. ^

A: Tram or metro?
B: If I’m late, the metro.
A: And if you’re very late?
B: The tram. By then it doesn’t matter. ^

A: Another cup?
B: The doctor said two a day.
A: That was your fourth.
B: I’m drinking tomorrow’s. ^

A: My neighbour has bought a car.
B: Where does he keep it?
A: That’s what he asks everybody. ^

A: In some cities the biryani has no potato.
B: No potato?
A: None.
B: How do those people live? ^

A: They say the trams will stop.
B: They said that in my father’s time.
A: And?
B: I came here on one.

A: It’s going to rain.
B: Who says so?
A: That pigeon.
B: Last week he said sun. ^

A: Do you know that man in the corner?
B: He’s been on one page since the morning.
A: It must be a good page.

* who=tea h=6..10.5
A: What’s the headline?
B: “Rain likely.”
A: Every year they find that out. ^

* who=tea day=6..32
A: What’s the theme of your pandal?
B: Silence.
A: How will people know?
B: We’ve ordered twelve loudspeakers. ^

* who=phuchka
A: Make it hot.
B: You said that last time, and then you cried.
A: That was joy. ^

A: How many have you had?
B: I’m not counting.
A: He is. ^

* who=counter
A: What’s the last price?
B: For you, eighty.
A: And for other people?
B: Seventy. They ask fewer questions. ^

A: Is it good quality?
B: My brother has the same one.
A: And is he happy?
B: He was never happy. The thing is good. ^

A: Have you got change for five hundred?
B: I haven’t got change for fifty.

A: Will it last?
B: It’ll be here after both of us.
A: I only need it till Sunday. ^

# ------------------------------------------------------------------ hospital, visitors
* who=patient
A: What did the doctor say?
B: Rest, soup, and no worry.
A: And?
B: He’s taking the soup.

A: Visiting hours are till six.
B: Did you bring the bananas?
A: He asked for the crossword.
B: Then he’s better.

* who=visitor
A: It says turn right.
B: That’s a wall.
A: It says it’s a lane.
B: … It is a lane. ^

A: Is it far?
B: He said five minutes.
A: He said that five minutes ago. ^

# ------------------------------------------------------------------ anybody
* who=any
A: Where’s the post office?
B: Straight, then left.
A: And then?
B: Then ask somebody who knows. ^

A: It’s hot today.
B: It was hot yesterday.
A: Yesterday we had a fan.

A: You’ve grown thin.
B: It’s the shirt.
A: Then the shirt has grown fat. ^

* who=any h=21.5..4
A: Has the last bus gone?
B: Long ago.
A: And the one after the last?
B: That’s the one I’m waiting for.

* who=any if=rain>0.15
A: It’ll stop in five minutes.
B: You said that an hour ago.
A: I didn’t say which five. ^

* who=any if=flood>0.1 day=0..32
A: Is the underpass open?
B: For fish. ^

* who=any day=11..14
A: How high did the water come?
B: The second stair.
A: In our lane the fish were window-shopping. ^

* who=any where=sealdah
A: Which platform?
B: They’ll tell us when it starts moving. ^

A: Our train’s late.
B: How late?
A: It’s the next train now. ^

* who=any if=near(workshop,150) day=0..31
A: Don’t lean there. She’s still wet.
B: Who is?
A: Lakshmi. ^

# ------------------------------------------------------------------ the five days, and after
* who=puja day=34..37
A: How many pandals so far?
B: Eleven.
A: And how many rolls?
B: Also eleven. ^

A: These new shoes bite.
B: Take them off.
A: And the photo?

A: Which one has the best eyes this year?
B: The small one, behind the market.
A: Nobody told me about that one.
B: Nobody goes. Come.

* who=drum
A: My arms are finished.
B: And your feet?
A: My feet never stopped. ^

A: My boy played the bell today.
B: Did he keep time?
A: He kept his own. ^

A: Eleven hours on the train for this.
B: And?
A: Did you see that grandmother dance?

* who=puja,home day=35
A: Have you fasted since the morning?
B: Since the second luchi. ^

* who=any,puja day=38..42
A: Shubho Bijoya!
B: Shubho Bijoya! Come up, eat something.
A: I’ve had sweets in four houses.
B: Then this is the fifth. ^
`;
