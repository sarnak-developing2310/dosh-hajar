// The telephone, 14 September to 28 October. One block is one arrival; each line in it is a message of its own.
//   * d=day h=hour who=cast id, or "A Name" for people who only exist on the telephone. keep=days it may still come late.
//   < an answer he can tap | orders ; orders | what comes back some minutes later
// Ma writes the way she talks, with full stops. Raja writes without them. Nafisa writes correctly and hates it.
// Titir has no telephone number in this story. That is the point.
export default `
# ------------------------------------------------------------------ Ma
* d=0 h=6.95 who=ma
Reached? Is Subir’s cousin there?
< Reached. Yes. He’s here. | flag lied_cousin | Good. Which platform?
< Reached! It’s very big. | rel ma 1 | Keep to the left.
< Train came in early. | rel ma 1 | It never came early for your father.

* d=0 h=13.2 who=ma
There is a boiled egg in the side pocket. I forgot to say.

* d=1 h=7.4 who=ma
Did you find the egg

* d=2 h=16.6 who=ma
Is it raining there. It’s raining here. I have brought in the chillies.

* d=3 h=8.1 who=ma
Today don’t cut anything. No scissors no knife no blade. It’s the tools’ holiday.
< I shaved. | need mood 1 | With what?
< All right Ma. | rel ma 1

* d=4 h=10.3 who=ma
There is a south wind. If you go up on a roof stand in the middle of it.

* d=5 h=9.2 who=ma
Rekha’s nephew has sent a photo of a building. I have nothing against the building. You are not in it.
< I’ll send one with me in it. | need mood 2 | Comb your hair first.
< I don’t photograph well, Ma. | | Your father also. He looked like somebody’s luggage.

* d=6 h=8.4 who=ma
It’s Sunday. Wash the collar with soap by hand first. Then the rest.

* d=8 h=12.4 who=ma
A crow came today three times. Somebody is thinking about somebody.

* d=9 h=17.5 who=ma
They say big rain tomorrow. Buy puffed rice. Candles. One rope.
< One rope, Ma? | | You never know what for. That’s why you have to have it.
< Bought. | rel ma 1 | Good. How much was the rope?

* d=10 h=8.2 who=ma
Is there water
* d=10 h=9.1 who=ma
Arko is there water
* d=10 h=11.4 who=ma
I can see it on the television. It’s brown. Don’t drink any.
< I’m all right, Ma. I’m on the stairs. | rel ma 3 | Which stair?

* d=11 h=7.2 who=ma
Dry everything. Also the money.

* d=12 h=11 who=ma
The bank is shut today. I had forgotten. So was everybody. We had a nice time on the steps.

* d=14 h=15.4 who=ma
The class three boy wants to know if there are trams that go under the ground.
< Those are metros. Tell him one of them goes under the river. | rel ma 2 | He says you are making it up.
< Tell him to come and see. | rel ma 1 | He says who will pay.

* d=16 h=19.1 who=ma
Someone is selling me insurance on the telephone. She is very polite. I have told her about your cough.

* d=17 h=7.7 who=ma
Look up.

* d=18 h=12.2 who=ma
Holiday. The house is very clean. It’s looking at me.

* d=20 h=22.85 who=ma if=!ma_coming
I rang. I have bought a ticket. Friday the sixteenth. It reaches at ten to six in the evening.
Don’t tell me it will be crowded.
< Come! I’ll be there. | flag ma_coming ; rel ma 5 | Bring a thick shirt. For you, I mean.
< Ma, are you sure? | flag ma_coming | No. That’s why I bought it.

* d=22 h=13.1 who=ma
Rekha says in Kolkata you have to stand on the right side of the moving stairs. Is it her right or my right.

* d=24 h=18.4 who=ma
How many eggs can a person carry on a train.
< None, Ma. | | I see. So more than six.
< Six. | rel ma 1 | I’ve got twenty-four.

* d=25 h=21.4 who=ma if=!seen.call_25
Tomorrow at four. The radio. I will be listening from this side.

* d=27 h=11.5 who=ma
I have practised with the bag. I walked round the pond. A lady asked me where I was travelling to. I said round the pond.

* d=29 h=16.2 who=ma
Rekha’s cat and our cat have come to an agreement. One has the kitchen. One has the opinion.

* d=30 h=20.2 who=ma
Is it true there is a strike of the boats.
< Only till tomorrow noon. | rel ma 1 | Good. They must be tired.

* d=31 h=19.2 who=ma
I am taking the blue bag. If I am lost look for the bag.

* d=32 h=15.35 who=ma if=!ma_here
The train has started. I am in it.
* d=32 h=16.6 who=ma if=!ma_here
Ranaghat. A man is selling pens. I’ve bought one. It works.
* d=32 h=17.5 who=ma if=!ma_here
There are houses now on both sides and they don’t stop.

* d=39 h=9.4 who=ma if=ma_gone
Your bed. Did you turn the mattress.
* d=40 h=17.1 who=ma if=ma_gone
The headmaster asked me what I saw. I said a green wall and a boy who can divide. He gave me a chair.
< What did you do with the chair? | need mood 3 ; rel ma 2 | I am sitting on it. I’m not like Rekha.
< You should have said the river. | rel ma 1 | That I’m keeping.
* d=43 h=12.3 who=ma if=ma_gone
Wind from the sea they say. Have you still got the rope.

# ------------------------------------------------------------------ Raja
* d=6 h=9.6 who=raja if=seen.raja_meets & home.mess_amherst
bro mashima is asking who finished the pickle
< Not me | | she says she never asked if it was you. she says that is interesting
< You did! | rel raja 1 | yes but quietly

* d=8 h=14.8 who=raja if=seen.raja_meets
rain. i am under a bridge with 4 biryanis. nobody has ever been so tested
< Be strong | rel raja 2 | one of them has a potato bro. a whole potato
< Eat one. Say it fell. | rel raja 1 | 4.9 bro. 4.9

* d=12 h=23.1 who=raja if=seen.raja_meets
customer on 11th floor. lift closed for cleaning. LIFT CLOSED FOR CLEANING
* d=12 h=23.4 who=raja if=seen.raja_meets
it was one ice cream

* d=16 h=13.3 who=raja if=seen.raja_meets
92 km and it’s only friday
< It’s Wednesday | rel raja 1 | don’t say that to me

* d=19 h=21.2 who=raja if=seen.raja_meets & book
your book friend. is she nice
< She’s a page. | rel raja 2 | many people are married to less
< What book friend? | | bro you laughed at a tram ticket

* d=24 h=20.3 who=raja if=seen.raja_meets
Two lakh people buying shoes in one street and i have a pizza for the other side of it

* d=28 h=12.7 who=raja if=seen.raja_meets & raja_secret
my father is asking what i’ll wear for puja at head office
< Tell him a tie. | rel raja 1 | I HAVE NO TIE
< Tell him the truth. | rel raja 1 | after puja
< You can borrow my formal shirt. | rel raja 4 | the one that looks like a bank? yes. thank you

* d=31 h=22.6 who=raja if=seen.raja_meets
he is COMING. my father. by bus. with a PUMPKIN
< When? | rel raja 1 | today!! he left yesterday!! he only told me now, from Dankuni
< Then you had better tell him. | rel raja 2 | i’ll tell him on the way from the bus stop. it’s a long road. it’s got two hundred metres in it

* d=40 h=8.7 who=raja if=seen.maddox
he has got home. he rang. he said “ride slowly, office-babu”
* d=43 h=18.2 who=raja if=seen.raja_meets
rain again. somebody has ordered ONE SPOON

# ------------------------------------------------------------------ Nafisa
* d=11 h=10.4 who=nafisa if=seen.save_books
This is Nafisa. My uncle gave me your number. I did not faint. I sat down.
< Of course. | rel nafisa 3 | Good. Then we have the same version.
< Into the water? | rel nafisa 1 | It was the nearest chair.

* d=15 h=4.6 who=nafisa if=seen.save_books
A man has just rung from Leeds to ask me what the weather is in Leeds.
< What did you say? | rel nafisa 3 | Rain. He was so impressed.

* d=20 h=13.6 who=nafisa if=seen.save_books
Nineteen minutes. I held on to a counter. He was only cutting a hilsa.
< That’s five more than last week! | rel nafisa 4 | Six. I’m counting the one where I looked at the ceiling.

* d=26 h=16.1 who=nafisa if=seen.save_books
Name the eight bones of the wrist.
< The first one is a boat. | rel nafisa 5 | SCAPHOID. How do you know that?
< I have to work, Nafisa. | | So do they.

* d=34 h=11.2 who=nafisa if=seen.save_books
We are all at Maddox Square after five. Bring a newspaper. Not to read.

* d=41 h=3.9 who=nafisa if=seen.maddox
A caller has asked me if I’m a real person. I said I would check, and put him on hold.

# ------------------------------------------------------------------ Mashima, Haradhan-babu, and Bubai on his mother’s telephone
* d=7 h=20.4 who=mashima if=home.mess_amherst
Tomorrow yes or no. Meal.
< Yes | rel mashima 1
< No, thank you | |  I see. And whose food are you eating?

* d=13 h=20.4 who=mashima if=home.mess_amherst
Tomorrow yes or no. Also who has moved the stool.
< Yes. Not me. | rel mashima 1 | I know who. I only want to hear him say it.

* d=21 h=20.5 who=mashima if=home.mess_amherst
Your mother is coming on 16 October. I have been told by the man who delivers water. When were you going to tell ME.
< I was just coming down. | rel mashima 1 | Then come down.

* d=17 h=15.2 who=haradhan if=seen.coffee_house
Dear Arko, I am informed that this telephone has a facility for messages. I am therefore sending one. Yours sincerely, Haradhan Mitra.
< Received, Sir. | rel haradhan 3 | Dear Arko, Thank you for your letter of today. There was no need for the comma. Yours sincerely, Haradhan Mitra.
< ok | rel haradhan 1 | Dear Arko, I do not know what this is.

* d=29 h=19.6 who=sharmistha if=seen.kites
hallo this is bubai. ma is in the bath. what is 7 x 13
< 91 | rel bubai 3 | i know i was testing. ma is coming out
< Work it out. | rel bubai 4 | i did it is 91. you are strict. ma is

* d=42 h=17.3 who=sharmistha if=seen.kites
bubai here. ma says thank you for the marks. she cried in the kitchen but said onion. there was no onion

# ------------------------------------------------------------------ work
* d=5 h=9.8 who=bablu if=job.tea
Bring lemons
* d=8 h=5.7 who=bablu if=job.tea
Rain = 40% more tea. Come early. Bring the sheet. Not a bed sheet
* d=15 h=20.2 who=bablu if=job.tea
Man from 3rd floor paid his whole month. I am sitting down
* d=6 h=19.4 who=montu if=job.dtp
Tomorrow 200 thesis. Ring binding. Eat before you come. Montu
* d=20 h=20.6 who=montu if=job.dtp
Puja committee wants 1000 donation books by Wednesday. The colour is “happy”. Montu
* d=7 h=21.5 who=jagu if=job.pice
Tomorrow parshe if god is willing. Fish man also. Be there by nine.
* d=19 h=8.2 who=bina if=job.sweets
You gave a customer 11 for 10 yesterday. I saw. Do it again when it’s a child.
* d=9 h=17.8 who=sohini if=job.calls
Hi team! Weather advisory for tomorrow. Please plan your commute proactively! (Bring dry socks. S.)
* d=22 h=19 who=sohini if=job.calls
Hi team! Salary will reflect by EOD tomorrow! (EOD means midnight. I also hate it. S.)
* d=17 h=10.2 who=poltu if=job.cloth
Tomorrow holiday crowd. Wear soft shoes. Agree with everybody.
* d=13 h=21 who=munim if=job.godown
Kindly note tomorrow 40 bales, not 30. Kindly do not note who made the error.
* d=10 h=6.6 who=sharmistha if=job.tutor
School is closed for the rain. Bubai says that this means tuition also. I have told him that this is not how it works. Please come if you can float.
* d=24 h=17.2 who=gour if=job.clay
come early. eyes are getting done 10th. everybody has gone mad

# ------------------------------------------------------------------ rooms and landlords: as they really write
* d=1 h=11.4 who="PG Jadavpur (Mrs Sen)" if=!home
Room available. Sharing 2. Veg/non veg both. No visitor. No late. No early also. Kindly tell your good name native place and purpose.
< Arko Biswas, Krishnanagar. Looking for work. | | Looking for work, or got work? Kindly tell which.
< Is there a window? | | Window is there. Kindly do not open.

* d=2 h=10.1 who="Room, 2 min from metro" if=!home & !rented
hi saw u r looking for room. single bed AC wifi 3500 only. owner is army officer posted out of station. pay token 2000 keys will come by courier
< Can I see it first? | | dear many people r asking. token is refundable. 2 people already paid
< An army officer who sends keys by courier? | need mood 2 ; flag dodged_room | ok bro. all the best

* d=5 h=16.7 who="Broker Tapan" if=!home
Boss, 1 room Belgharia. 3000. Very airy (no window glass). Station 7 min if you know the way. My fees 1 month.
< Your fee is a month’s rent? | | Boss without me u would not know abt the window

* d=9 h=12.1 who=hostel if=home.youth_moulali
Dear guest, the maximum stay at the Youth Hostel is subject to availability. The bed by the fan is subject to Mr Bagchi.

# ------------------------------------------------------------------ jobs that are not jobs
* d=1 h=9.3 who="+91 HR TEAM (Priya)"
Hello Dear! Your CV is shortlisted. Work from home. Like videos, earn 2000 to 5000 DAILY. No experience. Reply YES
< YES | flag scam_yes | Congratulations dear! First task FREE. For VIP task only deposit 500. You will get 750 same day!!
< Who shortlisted it? I have one copy and it’s in my bag. | need mood 2 | Dear it is AI system

* d=1 h=13.4 who="+91 HR TEAM (Priya)" if=scam_yes
Dear only 2 VIP seats left today. Deposit 500 fast fast
< Send 500 | sim pay 500 "A “VIP task”" ; flag scam_paid ; need mood -4 | Great dear!! You have 750 in your wallet. To withdraw kindly deposit 2000
< If it’s my money, take the 500 out of it. | need mood 3 | …

* d=2 h=18.6 who="+91 HR TEAM (Priya)" if=scam_paid
Dear your wallet will be frozen tonight. Deposit 2000 to release 2750!!!
< No. | flag scam_out ; need mood 2 | This number is no longer available.
< Release it. | flag scam_out ; need mood -2 | This number is no longer available.

* d=3 h=9.6 who=raja if=scam_paid & seen.raja_meets
bro you too? how much
< 500 | rel raja 3 | cheap. i did 2200. ring 1930. they are very polite and they never find anybody
< What? No. | | your face is saying 500

* d=7 h=10.5 who="METRO RLY RECRUTMENT"
CONGRATULATION! You are select for METRO RAILWAY Group D. Salery 32,500. Pay joining kit charge Rs 1,850. Dont tell anybody
< Recruitment has an “i” in it. | need mood 3 ; rel haradhan 1 | sir u can pay 900 also
< The metro doesn’t recruit by message. | need mood 2 |

* d=20 h=11.1 who="+91 HR TEAM (Neha)"
Hello Dear! Your CV is shortlisted. Work from home
< Hello Priya. | need mood 4 | who is priya

# ------------------------------------------------------------------ the city, writing to everybody
* d=0 h=18.3 who="AD-TELCO"
Your plan expires in 28 days. Your plan always expires in 28 days.
* d=9 h=19 who="KMC"
Citizens are advised to avoid waterlogged streets on 24 September. A list of waterlogged streets follows. [It is quite a long list.]
* d=18 h=9.1 who="Metro"
Sunday service begins at 9 am. Today is not Sunday, but we are using Sunday’s timetable. Happy holiday.
* d=30 h=9.4 who="River Transport"
14 ghats will have no launches from 2 pm today till 12.30 pm tomorrow. The river will be open as usual.
* d=32 h=10.3 who="Metro"
Puja special: from tomorrow trains run till 4 in the morning. Hold the child’s hand. Hold the child’s other hand.
* d=37 h=9.2 who="Kolkata Police"
River roads are regulated from 3 pm for the immersions. Walk. Everybody will be walking.
* d=43 h=9.5 who="Weather"
Rain and gusty wind from this evening. Fishermen are advised not to go out. Others are advised to envy them.

# ------------------------------------------------------------------ Bijoya
* d=38 h=9.3 who=raja if=seen.raja_meets
SHUBHO BIJOYA BRO. i have eaten 14 naru. i can see through time
* d=38 h=10 who=nafisa if=seen.save_books
Shubho Bijoya. My uncle has sent you a sweet. I have eaten it. It was a good sweet.
* d=38 h=11.3 who=haradhan if=seen.coffee_house
Dear Arko, Shubho Bijoya. Please accept my blessings in place of a visit; I am on the wrong side of the city, and so are my knees. Yours sincerely, Haradhan Mitra.
< Shubho Bijoya, Sir. My respects. | rel haradhan 4 | Dear Arko, Received. The full stop is in the right place.
* d=38 h=12.1 who=poltu if=sari
Shubho Bijoya. Did it fit? A sari always fits. I only like to ask
`;
