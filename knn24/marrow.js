/* KNN.24: the marrow scripts.
   Marrows are mentioned in about one hour in ten. When they are, one of these scripts takes over
   from the first mention until 50:00.

   Set A: Teodor says the word first. Margit turns on him at once, the broadcast skips straight to
          the derealisation material, and she accuses him, without grounds, over her former husband, Osric.
   Set B: Margit says the word first. Teodor objects that she may not say it if he may not. She does not
          argue the point. She makes strange remarks about the death of his son, Emil, and he breaks down.

   Each script: an opening (played at once), then beats (spread over the time left before 50:00).
   Lines are 'M: ...' for Margit and 'T: ...' for Teodor.
   Rule: neither anchor ever admits a grudge is petty, baseless or absurd. */
(function () {
  'use strict';

  var A = [
    {
      title: 'A1. Plot nineteen',
      open: [
        'T: Ground frost tonight across Pellford. Growers are advised to bring in their marrows.',
        'M: Stop the forecast.',
        'T: I am halfway through Pellford.',
        'M: You said marrows. You looked at me, and you said marrows.',
        'T: I looked at the card.',
        'M: Osric said it the same way. Slowly. From the side of his mouth.',
        'T: I have never met your husband, Margit.',
        'M: Former husband. And you met him at the allotments, the morning he left.',
        'T: I have never been to the allotments.',
        'M: Plot nineteen. Two men, one wheelbarrow. I have a witness.',
        'T: Who is the witness?',
        'M: The wheelbarrow was returned. That is all I am prepared to say on air.',
        'T: Eleven years ago I was at the observatory, launching balloons.',
        'M: A man can launch a balloon and still stand on plot nineteen. I have checked.',
        'T: May I finish Pellford?',
        'M: Pellford is finished. Tell me what was in the wheelbarrow.'
      ],
      beats: [
        [
          'M: Is this the studio, Teodor?',
          'T: It is the studio.',
          'M: Then why does it smell of turned earth?',
          'T: It does not smell of anything.',
          'M: Plot nineteen smelled exactly like this. The morning the marrows were taken up.',
          'T: I was not there.',
          'M: Neither is the studio, some mornings. And yet here you both are.'
        ],
        [
          'M: He took the largest marrow with him. Did he tell you that?',
          'T: Nobody has told me anything.',
          'M: Forty kilograms. A man cannot carry that alone.',
          'T: Then he had help. It was not mine.',
          'M: You have the shoulders for one end of it.',
          'T: These are my ordinary shoulders.',
          'M: That is what makes them suitable.'
        ],
        [
          'T: A brief look at the pressure chart.',
          'M: Read me the chart for the day he left.',
          'T: I do not have a chart for eleven years ago.',
          'M: You have a chart for every day. You told the viewers so.',
          'T: Not on the desk.',
          'M: Then it is at home. With the gloves. With the twine. With whatever else he gave you to keep.',
          'T: I have my own gloves, Margit.',
          'M: You see? Gloves.'
        ],
        [
          'M: I walked past plot nineteen last week. There is a marrow growing on it.',
          'T: Somebody must have planted it.',
          'M: Nobody rents plot nineteen. I asked. The book says there is no plot nineteen.',
          'T: Then how did you walk past it?',
          'M: That is my question for you, Teodor. How did I?',
          'T: I do not know.',
          'M: You said that very quickly.'
        ],
        [
          'M: Say his name.',
          'T: Osric.',
          'M: You said it correctly. Most people say Oswald.',
          'T: You have been saying it all hour.',
          'M: Have I? Or did you already have it, from the wheelbarrow?',
          'T: Wheelbarrows do not have names on them.',
          'M: His did. Which you would know.'
        ],
        [
          'M: Are we still on air?',
          'T: The light is on.',
          'M: The light was on in his shed, too. Somebody was in there with him.',
          'T: I was at Tessing Heights. There is a logbook.',
          'M: A logbook is only paper that somebody was near.',
          'T: It has my signature.',
          'M: So does the weather, and that is never where you say it is.'
        ],
        [
          'M: I am going to ask once more, and then I am going to ask again.',
          'T: Ask.',
          'M: What did you and Osric bury under the marrows?',
          'T: Nothing. I buried nothing. I have never buried anything in Pellford.',
          'M: I did not say Pellford.',
          'T: The frost warning was for Pellford. I assumed.',
          'M: Osric assumed. Look where he is.',
          'T: Where is he?',
          'M: You tell me. You tell the camera.'
        ]
      ]
    },
    {
      title: 'A2. Fine and dry',
      open: [
        'T: A fine dry spell for the Lantern Coast. Ideal, the growers tell me, for marrows.',
        'M: Ideal.',
        'T: For marrows. Yes.',
        'M: You said fine and dry the day Osric left, too.',
        'T: I was not on air eleven years ago.',
        'M: Somebody told him it would be fine. He took no coat.',
        'T: I was a technician. I told nobody anything.',
        'M: He looked at the sky, and he looked pleased, and he went. Who pleases a man with a sky?',
        'T: The sky does that without me.',
        'M: You are the weather desk. If it was not you, then it was the desk.',
        'T: The desk is furniture.',
        'M: Osric said that about our marriage. Where did he hear it?',
        'T: Not from me.',
        'M: Fine and dry. And now marrows. You are reading me the same morning, Teodor.'
      ],
      beats: [
        [
          'M: What is the forecast for the day he comes back?',
          'T: I cannot forecast a person.',
          'M: You forecast a marrow. I heard you. Ideal, you said.',
          'T: That was soil temperature.',
          'M: Then give me the soil temperature for the day he comes back.',
          'T: Fourteen degrees.',
          'M: You had that ready.'
        ],
        [
          'M: Is it raining outside?',
          'T: It is dry.',
          'M: It has been dry since he left. Eleven years of your fine dry spell.',
          'T: It rained on Tuesday.',
          'M: I did not see Tuesday. Did you send it to me, or to him?',
          'T: Tuesday went to everybody.',
          'M: Not to this desk.'
        ],
        [
          'M: He owned one coat. It is still on the hook.',
          'T: Then he left without it.',
          'M: Because a voice on the wireless said he would not need it.',
          'T: Which voice?',
          'M: A man. Calm. Fond of marrows. Does that sound like anyone in this building?',
          'T: It sounds like the gardening programme.',
          'M: You have never once denied being the gardening programme.',
          'T: I deny it now.',
          'M: Now. With the coat still on the hook.'
        ],
        [
          'T: Winds light, from the west.',
          'M: He went west.',
          'T: The wind does not take people, Margit.',
          'M: It took the washing the same morning. You are telling me that was two separate winds.',
          'T: It was one wind, and it took no husband.',
          'M: One wind. So you know how many there were.'
        ],
        [
          'M: I rang the observatory. I asked for the record of that morning.',
          'T: And what did they send?',
          'M: The page is missing. The pages on either side say marrows.',
          'T: Weather records do not say marrows.',
          'M: These did. In pencil. In the margin. In a hand that slopes the way yours does.',
          'T: Every hand slopes.',
          'M: Not toward Pellford.'
        ],
        [
          'M: Look at the window behind you.',
          'T: There is no window behind me. It is a picture of the city.',
          'M: Then where do you get the weather from?',
          'T: From the instruments.',
          'M: And where did Osric get it from, that morning? He had no instruments. He had a marrow and a wireless.',
          'T: I do not know where he got it.',
          'M: Then for eleven years, nobody has been responsible for the sky. Is that your report?',
          'T: My report is light winds.',
          'M: He would have taken a coat for light winds. You know he would.'
        ]
      ]
    },
    {
      title: 'A3. The red pen',
      open: [
        'T: Overnight lows of two degrees. A hard night for anything left on the vine. Marrows especially.',
        'M: Especially.',
        'T: They are mostly water.',
        'M: The note Osric left said the same thing.',
        'T: What note?',
        'M: The note on the kitchen table. Four words, in red ink. Marrows are mostly water.',
        'T: That is a common fact.',
        'M: It was not common in my kitchen. And you carry a red pen.',
        'T: For correcting the charts.',
        'M: What did you correct in my marriage?',
        'T: I have not written to your husband. I have not written to anyone about a marrow.',
        'M: Former husband. Show the camera the pen.',
        'T: It is an ordinary pen.',
        'M: I own sixty-one pens, Teodor. Not one of them is red. Somebody saw to that.'
      ],
      beats: [
        [
          'M: Write the word. On your card. Now.',
          'T: Which word?',
          'M: You know the word. You said it to the whole country.',
          'T: There. Marrows.',
          'M: The same M. The same little roof on it.',
          'T: Every M has a roof.',
          'M: Not his. He could not make an M at all. Somebody made them for him.'
        ],
        [
          'M: I have the note in my bag. I carry it every day.',
          'T: May I see it?',
          'M: You have seen it. You saw it before I did.',
          'T: I was in Tessing Heights.',
          'M: Ink travels. You put it in a pen, and the pen in a pocket, and the pocket goes where it likes.',
          'T: My pocket has never been to your kitchen.',
          'M: Then how does it know there is a table?'
        ],
        [
          'M: Am I reading this, or is it being read to me?',
          'T: You are reading. The autocue is running.',
          'M: The autocue is in red tonight.',
          'T: It is white. It is always white.',
          'M: It says marrows are mostly water. Over and over. All the way down.',
          'T: It says the shipping forecast.',
          'M: Then somebody has corrected it.'
        ],
        [
          'M: Why red?',
          'T: The observatory issued red. For errors.',
          'M: So you looked at Osric and me, and you saw an error.',
          'T: I never looked at either of you.',
          'M: You have sat one metre from me for years, and you never looked?',
          'T: I meant before.',
          'M: There is no before, Teodor. I have checked. There is only the note, and then you.'
        ],
        [
          'M: The pen is nearly empty.',
          'T: It is an old pen.',
          'M: Where did the ink go?',
          'T: Onto charts.',
          'M: Four words on my table. That leaves a great deal of ink. What else did you tell him?',
          'T: I told him nothing. I have said so eleven times.',
          'M: Eleven. One for each year. So you have been counting too.'
        ],
        [
          'M: Give me the pen.',
          'T: You may not have it.',
          'M: Then it is the pen.',
          'T: It is my pen, and I need it for the next chart.',
          'M: There is no next chart. The clock in here has said the same thing since he left.',
          'T: The clock is working.',
          'M: It says marrows, Teodor. Look at it. Tell me it does not.',
          'T: It says the time.',
          'M: You always were on his side.'
        ]
      ]
    },
    {
      title: 'A4. The long tent',
      open: [
        'T: And a warm weekend ahead for the Pellford show, where the marrows are judged on Saturday.',
        'M: Judged.',
        'T: At eleven. In the long tent.',
        'M: You know a great deal about the long tent.',
        'T: It is in the programme.',
        'M: Osric walked into that tent with my marrow under his arm, and he did not walk out of it.',
        'T: I am sorry to hear that.',
        'M: You are not hearing it. You were there. You were the man with the tape measure.',
        'T: I have never judged a vegetable.',
        'M: Somebody measured it. Somebody wrote first prize. And somebody held the flap of the tent open at the back.',
        'T: I was a balloon technician.',
        'M: There were balloons at the show, Teodor. There are always balloons.',
        'T: Not that kind.',
        'M: Then tell me the kinds. Start with the kind a husband leaves under.'
      ],
      beats: [
        [
          'M: Fifty-three kilograms. What does that number mean to you?',
          'T: Nothing.',
          'M: It was written on the card. In the tent. Under my name.',
          'T: Then you won.',
          'M: The card said Mrs Tesk. There has not been a Mrs Tesk since that afternoon. Who told the card?',
          'T: Cards are written beforehand.',
          'M: Beforehand. So it was planned.'
        ],
        [
          'M: Is this a tent?',
          'T: It is the studio, Margit.',
          'M: The lights are the same. The smell of canvas is the same. There is a man beside me with a measuring look.',
          'T: I am looking at the weather.',
          'M: You measured the marrow, and then you measured Osric, and you found one of them wanting.',
          'T: I measure rainfall.',
          'M: In a tent. I know. I was there.'
        ],
        [
          'M: The rosette was blue.',
          'T: First prize is usually red.',
          'M: How would a balloon technician know that?',
          'T: Everybody knows that.',
          'M: Osric did not. He stood there holding a blue one, and he said, Margit, they have given us the wrong colour. And he went to find the judge.',
          'T: And did he find one?',
          'M: And here you are, eleven years later, telling me it should have been red.'
        ],
        [
          'M: Who holds a tent flap open, Teodor?',
          'T: The wind. A steward.',
          'M: A steward. You had the word ready.',
          'T: It is an ordinary word.',
          'M: So is marrows, and look what you did with that.',
          'T: I read it off the card. It was printed there.',
          'M: A steward reads from a card. A steward holds a flap. I am only laying the things side by side.'
        ],
        [
          'M: I went back the next year. The tent was in a different field.',
          'T: Shows move.',
          'M: The field was not there the year before. I asked a farmer. He said there has only ever been the one field.',
          'T: Then it was the same field.',
          'M: Then where is the tent he went into? Where do you keep it?',
          'T: I do not keep tents.',
          'M: You keep balloons. It is the same cloth.'
        ],
        [
          'M: When they cut my marrow open, what was inside?',
          'T: I do not know. I was not there. Seeds. It would have been seeds.',
          'M: You answered three ways.',
          'T: I answered once.',
          'M: Not there. Do not know. Seeds. A man who was not there does not get as far as seeds.',
          'T: Every marrow has seeds.',
          'M: Mine had a train ticket in it. One way. Now who do you suppose was the judge?'
        ]
      ]
    },
    {
      title: 'A5. The Captain',
      open: [
        'T: Mild and damp. Good weather for tortoises, and for marrows. Admiral Pemberton will be pleased.',
        'M: What do you feed him?',
        'T: I beg your pardon?',
        'M: The tortoise. You said marrows, and then you said his name. What do you feed him?',
        'T: Leaves. A little marrow, in season.',
        'M: Osric had a tortoise.',
        'T: Many people do.',
        'M: He left with it in a hatbox, eleven years ago. And then you arrived at this network, with a tortoise.',
        'T: I have had the Admiral since I was a boy.',
        'M: Then show me a photograph of the boy.',
        'T: I do not carry one.',
        'M: No. Nobody has ever seen you smaller than this.',
        'T: The Admiral is my tortoise, Margit.',
        'M: The one Osric took was called the Captain. Somebody has promoted him.',
        'T: They are different animals.',
        'M: Then you have seen both. Thank you. That is all I needed.'
      ],
      beats: [
        [
          'M: How old is he?',
          'T: Sixty. Perhaps seventy.',
          'M: Osric would be sixty-three.',
          'T: I was speaking of the tortoise.',
          'M: So was I. Then I was not. It moved while I was saying it.',
          'T: Nothing moved.',
          'M: That is how a tortoise does it. That is how a husband does it. You look away at a marrow, and the lawn is empty.'
        ],
        [
          'M: Does he ever say my name?',
          'T: He is a tortoise.',
          'M: Osric did not say it either, toward the end.',
          'T: The Admiral does not say anything.',
          'M: He has outlived three forecasts. You put that on your form. What happened to the forecasts?',
          'T: They expired.',
          'M: While he watched. With his mouth full of my marrows.'
        ],
        [
          'M: Where is the hatbox?',
          'T: I do not own a hatbox.',
          'M: Then what does he sleep in?',
          'T: A crate. A wooden crate, with straw.',
          'M: A marrow crate.',
          'T: A crate.',
          'M: Stencilled on the side. Pellford. Class four. Handle with care. I can see it from here, and I have never been to your house.'
        ],
        [
          'M: Is that a real tortoise?',
          'T: He is real.',
          'M: I have only ever heard you describe him. The way I have only ever heard anyone describe Osric, lately.',
          'T: You were married to Osric.',
          'M: Was I there? I have the ring. I do not have the afternoons.',
          'T: I cannot help you with that.',
          'M: You could bring the tortoise in. He was there for the afternoons.'
        ],
        [
          'M: Who feeds him while you are on air?',
          'T: A neighbour.',
          'M: A man?',
          'T: A man. He is retired.',
          'M: From what?',
          'T: I have never asked.',
          'M: Sixty-three, fond of marrows, good with a tortoise, and you have never asked. Then I am asking the camera. Osric, is it you?'
        ],
        [
          'M: I want him weighed.',
          'T: The tortoise?',
          'M: Before and after a marrow. On air.',
          'T: Why on air?',
          'M: Because something has been eating my marriage for eleven years, and it is not putting on weight.',
          'T: He weighs four kilograms. He has always weighed four kilograms.',
          'M: Always. That word again. Nothing in this studio has a beginning, and you are the one who brought the animal.'
        ]
      ]
    }
  ];

  /* Set A, between the written beats: an accusation and its denial, then a closing remark from Margit. */
  var A_PAIRS = [
    ['Osric hummed when he watered. You hum when you read the pressure. It is the same tune.', 'I do not hum. That is the air conditioning.'],
    ['You hold your cards the way he held a seed packet.', 'It is the only way to hold a card.'],
    ['He went out for twine. You came in with weather. I have never seen the two of you in one room.', 'I was forty kilometres away, holding a balloon.'],
    ['There was a second cup on the draining board the morning he left. It was still warm.', 'I have never been in your kitchen.'],
    ['Somebody taught him the word horticulture. He did not have it when I married him.', 'It is in the dictionary. Anyone may have it.'],
    ['You part your hair on his side.', 'My mother parted it. She has never met him either.'],
    ['He left one boot. It is your size. I measured it against the weather map.', 'I cannot answer for a boot.'],
    ['My marrows stopped winning the year you arrived. Explain that to the viewers.', 'I do not judge them. I only say whether it will rain on them.'],
    ['I found a barometer in his shed. A husband does not buy his own barometer.', 'It is a standard model. There are thousands.'],
    ['You have never once asked me where he went. A stranger would ask.', 'I did not ask because it is not my business.'],
    ['He used to say, rain before seven. You said it on Tuesday. Word for word.', 'It is a proverb, Margit. It is older than both of us.'],
    ['Somebody sends me marrow seed every spring. No note. A Tessing Heights postmark.', 'A postmark proves only that there is a post office.'],
    ['You flinch when I say greenhouse.', 'There is a draught on this side of the desk.'],
    ['Osric could not whistle. Then one week he could. Who was giving lessons?', 'I cannot whistle. I have never been able to whistle.'],
    ['The night before he went, he said a name in his sleep. It had your number of syllables.', 'Most names have that number of syllables.'],
    ['You knew which drawer the scissors were in. On your first day.', 'It was the top drawer. It is always the top drawer.'],
    ['He cut his marrows on the slant. You cut the ribbon at the staff party on the slant.', 'That is how ribbon is cut.'],
    ['There is soil in the weather office. I had it looked at. It is allotment soil.', 'I walk in from the car park. There are flower beds.'],
    ['He took the good trowel. And you have never needed to borrow one.', 'I own a trowel. I have the receipt.'],
    ['When the wind is from Pellford, you read faster.', 'I read at one speed.'],
    ['You signed my birthday card with a T. So did he. For Tesk, he said.', 'T is for Teodor.'],
    ['I asked who sat in your chair before you. They said nobody. They said it very kindly.', 'The post was new. That is why.'],
    ['He always knew when I was about to speak. So do you.', 'There is a light on the camera. It tells us both.'],
    ['You take your tea the way he took his. I watched you do it this morning.', 'With milk. Half the country takes it with milk.'],
    ['He kept a marrow on the windowsill to ripen. There is one on yours. I drove past.', 'That is a lamp, Margit. It is a green lamp.'],
    ['The week he left, the observatory launched an extra balloon. I have the bulletin.', 'We launch an extra balloon whenever there is fog.'],
    ['You have his cough.', 'It is the studio air. Everybody in the building has it.'],
    ['He said he was going to see a man about the marrows. You are a man.', 'I am one of a great many.'],
    ['You never eat marrow in the canteen. Not once. What are you afraid it will say?', 'I do not care for the texture.'],
    ['There is a key on your ring that fits nothing in this building. I have tried them all.', 'It is for my bicycle.']
  ];
  var A_CLOSERS = [
    'That is exactly what he would have told you to say.',
    'You answered before I had finished. He did that.',
    'Noted. In ink.',
    'And yet the marrows know you.',
    'The camera heard it. That will do for now.',
    'Eleven years, and that is the best the two of you could prepare.',
    'Then why is your voice doing that?',
    'I shall ask the tortoise.',
    'A guilty man says less. A guilty man says exactly that much.',
    'We will come back to it. We always come back to it.',
    'Say it again, facing Pellford.',
    'I did not marry a liar, Teodor. So he must have met one.',
    'Thank you. The viewers can weigh that for themselves.',
    'You have gone the colour of the inside of a marrow.',
    'He blinked like that, too.',
    'I believe you. I want that understood. I believe you a little less each time.',
    'Then where is he? No. Do not look at the weather map.',
    'I am adding that to the others.',
    'He would have said it with more feeling.',
    'Good. Now say it as though I were not in the room.',
    'That is word for word what the wheelbarrow man said.',
    'You have had eleven years to think of that.'
  ];
  /* Set A, short reminders between other items. */
  var A_ASIDES = [
    ['M: I have not finished about Osric.', 'T: I know.'],
    ['M: Do not think the news has saved you.', 'T: I do not think that.'],
    ['M: Marrows. I am only seeing whether you flinch.', 'T: I blinked. People blink.'],
    ['M: He is watching this, wherever you have put him.', 'T: I have not put him anywhere.'],
    ['M: I can still hear it. The way you said it. Marrows.', 'T: It was written down for me.'],
    ['M: Eleven years, Teodor.', 'T: I can count, Margit.'],
    ['M: Was that item about Osric?', 'T: It was not about anyone.'],
    ['M: You relaxed just then. He used to relax at exactly that point.', 'T: I breathed out. That is all.'],
    ['M: Write down that I asked again.', 'T: There is nobody here to write it down.'],
    ['M: Is he in the gallery? Is that who keeps cueing you?', 'T: There is nobody in the gallery.'],
    ['M: I will have the truth before the hour. There is always an hour.', 'T: Then there is time for the weather.'],
    ['M: Your marrows will not protect you.', 'T: I do not have any marrows.'],
    ['M: Did you hear a wheelbarrow?', 'T: I heard the air conditioning.'],
    ['M: You looked at the door.', 'T: It is where the door is.']
  ];

  var B = [
    {
      title: 'B1. The paper cup',
      open: [
        'M: In Pellford, growers report the best season for marrows in a decade.',
        'T: No.',
        'M: I beg your pardon?',
        'T: You do not get to say it. If I may not say that word at this desk, you may not say it at this desk.',
        'M: I am reading the news, Teodor.',
        'T: I had it taken off my cards. I say gourd. I said crop, four times, on Tuesday. And you sit there and say it with your whole mouth.',
        'M: Emil liked them.',
        'T: What did you say?',
        'M: Your boy. He liked marrows. He planted one seed in a paper cup, the spring before he died.',
        'T: Do not.',
        'M: I only mention it because it came up. The seed, I mean. It came up afterwards.',
        'T: Margit. We are on air.',
        'M: Eleven centimetres by the day of the service. I asked your sister. I like to know how things are getting on.',
        'T: I would like to go to the weather.',
        'M: Of course. It is dry in Pellford. He would have needed to water it.'
      ],
      beats: [
        [
          'M: Do you still have the cup?',
          'T: I am not discussing the cup.',
          'M: Paper does not last. I would have suggested terracotta, if anyone had asked me at the time.',
          'T: Nobody was asking about pots, Margit. It was a funeral.',
          'M: It was a Thursday. Good planting weather. You said so yourself, on air, that morning.',
          'T: I was not on air that morning.',
          'M: Somebody was. He had your voice. He seemed perfectly well.'
        ],
        [
          'T: Pressure is steady at one thousand and. I am sorry.',
          'M: Take your time.',
          'T: One thousand and twelve.',
          'M: He could count to twelve. I remember being told.',
          'T: He could count to a hundred.',
          'M: That is a great many marrows.',
          'T: Please stop saying it. I may not say it, and you keep saying it, and he is the one who. I cannot.'
        ],
        [
          'M: How tall would he be now?',
          'T: I do not know.',
          'M: You are the science desk. Estimate.',
          'T: I will not estimate him.',
          'M: A marrow puts on two centimetres a day in a warm week. I find that a comfort. I thought you might.',
          'T: He was not a marrow.',
          'M: No. He stopped.'
        ],
        [
          'T: I am going to read the outlook, and nobody is going to speak. Tonight, cloud. Tomorrow. Tomorrow he would have been.',
          'M: Eleven. He would have been eleven.',
          'T: How do you know that?',
          'M: I keep a list of things that are still growing, and a list of things that are not. He is on both. It is the only entry of its kind.',
          'T: I cannot see the card.',
          'M: It says tomorrow. I will hold it for you.'
        ],
        [
          'T: Is the seed still in the cup?',
          'M: You tell me. It is your windowsill.',
          'T: I look every morning. Some mornings there is a cup. Some mornings there is a marrow as long as he was. Some mornings there is no window.',
          'M: And which was it today?',
          'T: I did not look. I came straight here. I think I have always come straight here.',
          'M: Then nobody has watered it.'
        ],
        [
          'T: I want to say it. Once. Marrows. There. He grew marrows. One. He grew one.',
          'M: You are not allowed that word, Teodor.',
          'T: He was my son.',
          'M: And it is my word. I have the balcony for it.',
          'T: I am not well. I do not think I should be reading the weather.',
          'M: Nobody else knows where it is kept.'
        ]
      ]
    },
    {
      title: 'B2. The card',
      open: [
        'M: The price of marrows has risen for the third week running.',
        'T: Stop there.',
        'M: It is the markets, Teodor.',
        'T: I was told, in this building, by you, that I am never to say that word. I have kept to it. Then you may not say it either. That is what a rule is.',
        'M: I sent a card, you know.',
        'T: A card for what?',
        'M: When your boy died. I have been meaning to ask whether it arrived.',
        'T: This is not the time.',
        'M: It had a marrow on the front. A watercolour. It was that or a sailing boat, and I did not know whether he sailed.',
        'T: He was seven.',
        'M: Then I chose correctly.',
        'T: It said congratulations, Margit. Inside. It said congratulations.',
        'M: It was the last one in the shop. I crossed some of it out.',
        'T: You crossed out nothing. I have it in a drawer.',
        'M: Then it did arrive. Thank you. That has been on my mind for four years.'
      ],
      beats: [
        [
          'M: Was it a good service? I have never asked.',
          'T: You were there.',
          'M: I was near it. I had the wrong church for the first half.',
          'T: You stood up during the reading.',
          'M: To see the flowers. There was a marrow among the lilies. I thought, somebody here has taste.',
          'T: He grew it. It was his. I put it there.',
          'M: It was a little under-watered. I did not say so on the day.'
        ],
        [
          'M: Did people bring food?',
          'T: I do not remember.',
          'M: I brought a stuffed marrow. In a dish with a blue lid.',
          'T: I remember the dish.',
          'M: I never had it back.',
          'T: My son had died, Margit.',
          'M: I know. I am only saying it was a good dish, and it has been four years.'
        ],
        [
          'T: Rain is moving in from. Rain is. Forgive me. I have lost the west.',
          'M: It is on your left.',
          'T: He used to stand on my left. To see the chart.',
          'M: Then he is in the way of the rain. Move him.',
          'T: I cannot move him. He is not there.',
          'M: Then read it, Teodor. The marrows need to know.'
        ],
        [
          'M: I have always wondered what you did with the cards afterwards.',
          'T: They are in a drawer.',
          'M: All of them, or only the good ones?',
          'T: I cannot open the drawer.',
          'M: Is it stuck? A little candle wax on the runners.',
          'T: It is not stuck. I cannot open it.',
          'M: Mine will be on top. It is larger than a standard card. You can see the marrow from the side.'
        ],
        [
          'T: Was there a service?',
          'M: You were there. You said so.',
          'T: I remember the chairs. I remember your dish. I do not remember him in the room.',
          'M: He was at the front.',
          'T: Everyone says that. I look at the front, and it is this desk. It is always this desk, and you, saying that word.',
          'M: Marrows.',
          'T: Yes. That one. Thank you. I needed to hear where I was.'
        ],
        [
          'T: I cannot do the forecast. I am sorry. To the viewers. I am sorry. I had a little boy, and now I have a pressure chart.',
          'M: It is a good chart.',
          'T: It does not come when I call it.',
          'M: Did he?',
          'T: Every time.',
          'M: Then that is the difference. I shall make a note. Shall I do the temperatures?'
        ]
      ]
    },
    {
      title: 'B3. The balloon',
      open: [
        'M: A reminder that Saturday is the Pellford show. Marrows are to be on the bench by nine.',
        'T: You said it.',
        'M: I read it out. It is the news.',
        'T: When I said it, you stopped the bulletin. You had the word cut from my cards. So the rule runs one way. I see. I will have that in writing.',
        'M: Emil was at the show once.',
        'T: Leave him out of this.',
        'M: You brought a weather balloon for the children. He held the string.',
        'T: I know what he held.',
        'M: I have often thought he let go at just the right moment. For the balloon, I mean. They do not like to be kept.',
        'T: He was five.',
        'M: And it went straight up. Over the marrow tent. I thought, that boy has a feel for it.',
        'T: Margit, I am asking you.',
        'M: You launched one for him, afterwards. After he died. I saw it from my balcony. I waved. I did not know the form.'
      ],
      beats: [
        [
          'M: How high do they go?',
          'T: Thirty kilometres. Then they burst.',
          'M: And then?',
          'T: They come down. Somewhere.',
          'M: You never found his.',
          'T: It was not his. It was for him.',
          'M: I only ask because something came down on my marrows that week. I put it in the shed. I did not like to say.'
        ],
        [
          'T: Upper winds are. The upper winds. I am sorry. I have the sounding here, and I cannot.',
          'M: And what does the sounding say?',
          'T: It says what is up there.',
          'M: And is he?',
          'T: It measures temperature, Margit. Humidity. It does not measure boys.',
          'M: That seems an oversight. You should raise it with the observatory.'
        ],
        [
          'M: Did he want to do the weather?',
          'T: He wanted to be a balloon.',
          'M: That is a short career.',
          'T: He was five when he said it.',
          'M: My nephew wanted to be a marrow. We talked him round. Nobody talked yours round, I suppose.',
          'T: There was not time.',
          'M: No. Well. There it is.'
        ],
        [
          'T: I send one up every year. On the day. I write to him on the label.',
          'M: What do you write?',
          'T: The pressure. The date. That I am still at the desk.',
          'M: You might mention the marrows. He would want to know how the season went.',
          'T: I cannot write that word. You told me I may not say it.',
          'M: Writing it is also saying it, Teodor. I am glad you asked.'
        ],
        [
          'T: There is a balloon over the studio.',
          'M: There is a ceiling over the studio.',
          'T: I can see the string. It comes down through the lights, and it stops just there. At the height of a small hand.',
          'M: I see a microphone cable.',
          'T: Is anyone holding it?',
          'M: Nobody is holding it.',
          'T: Then it is going to go. Margit. It is going to go, and I shall have to read the weather it goes into.'
        ],
        [
          'T: I would like the cameras turned off.',
          'M: They do not turn off. I asked, in my first year.',
          'T: Then I would like to stop.',
          'M: You may stop when the balloon comes down. That was the arrangement, as I understood it.',
          'T: They burst, Margit. They do not come down. They burst.',
          'M: Then you have been waiting four years for something that has already happened. I am sorry. I thought somebody had told you.'
        ]
      ]
    },
    {
      title: 'B4. The birthday',
      open: [
        'M: And congratulations to the Dunlow Cross gardening circle, whose marrows have taken all three ribbons.',
        'T: Excuse me.',
        'M: Yes?',
        'T: Is the word allowed now? Because I was told it is not allowed. I was told by you, across this desk, with your finger out. If it is forbidden to me, it is forbidden to you.',
        'M: It is allowed today.',
        'T: Why today?',
        'M: It is the birthday of your late son.',
        'T: It is not.',
        'M: I have it in my diary. Emil Brannick-Osei. Would be eleven. Send nothing.',
        'T: His birthday is in the spring.',
        'M: Then I have been thinking of him on the wrong day for four years. That is rather sweet, I think. He has had extra.',
        'T: Take him out of your diary.',
        'M: He is in ink, Teodor. I do everything in ink.'
      ],
      beats: [
        [
          'M: What did he have, the last one?',
          'T: The last what?',
          'M: Birthday. What cake?',
          'T: I am not doing this.',
          'M: I heard marrow cake. I thought, that is brave, for a child.',
          'T: It was chocolate.',
          'M: Then I have been telling people the wrong cake. Never mind. They enjoyed it.'
        ],
        [
          'M: Seven candles, was it?',
          'T: Seven.',
          'M: You would need eleven now. Or you would keep it at seven. I do not know the rule.',
          'T: There is no rule.',
          'M: There should be. People like me are left guessing. I bought seven, to be safe. They are in my bag.',
          'T: Why are they in your bag?',
          'M: In case it came up.'
        ],
        [
          'T: Temperatures. Quillmarsh, nine. Pellford, seven. Seven. I am sorry. Pellford. Seven.',
          'M: You have said seven three times.',
          'T: I know how many times I have said it.',
          'M: It is a good age. Most marrows never see it.',
          'T: Margit, please.',
          'M: I am agreeing with you. Seven. Lovely. Go on to Orrin Bay.'
        ],
        [
          'M: What would he have wanted this year?',
          'T: I do not know. I do not know what eleven wants.',
          'M: A bicycle. A penknife. A marrow bed of his own.',
          'T: Stop choosing things for him.',
          'M: Somebody has to. You have just told the country you do not know.',
          'T: I would have known. If he were here, I would have known.',
          'M: Well. That is easily said.'
        ],
        [
          'T: What is the date?',
          'M: It is on your card.',
          'T: The card says his birthday. Every card. I turn them over, and it is his birthday again.',
          'M: Then it is his birthday.',
          'T: It cannot be his birthday every day.',
          'M: Why not? It is always this broadcast. I do not see why a boy cannot have the same arrangement as a news programme.',
          'T: Because then he is always about to be eight.',
          'M: And never is. Yes. I had got that far.'
        ],
        [
          'T: I want to sing to him.',
          'M: This is a news programme.',
          'T: Happy birthday. I want to. I cannot remember how it starts.',
          'M: It starts with happy.',
          'T: I am not. I am not happy, Margit. I have not been happy since the spring he.',
          'M: Then you cannot sing it. It would be inaccurate. We shall have the marrow prices instead.'
        ]
      ]
    },
    {
      title: 'B5. The telephone',
      open: [
        'M: Frost is expected, and the advice from the growers is simple. Cover your marrows.',
        'T: That is my line.',
        'M: I beg your pardon?',
        'T: Frost is mine. The advice is mine. And that word is forbidden to me, by you, and you have just said it in my weather. Either we may both say it, or neither.',
        'M: It was not my line either. It was a message.',
        'T: From whom?',
        'M: A boy rang the studio before we came on. He said, tell my father to cover the marrows.',
        'T: That is not kind.',
        'M: I wrote it down. A small voice. Polite. He spelled Brannick for me.',
        'T: My son is dead, Margit.',
        'M: I mentioned that to him. He said he knew, and was there frost.',
        'T: Stop it.',
        'M: I am only passing it on. I should not like it on my conscience if they were left uncovered.'
      ],
      beats: [
        [
          'M: He asked after the tortoise.',
          'T: Nobody rang.',
          'M: He called him the Admiral. He wanted to know who cuts up the marrow for him, now.',
          'T: I cut it. I cut it small. The way he did.',
          'M: I shall tell him, if he rings again. He rings at ten to the hour, as a rule.',
          'T: As a rule?',
          'M: I assumed you knew. I assumed that was why you never answer the studio telephone.'
        ],
        [
          'T: Tonight. Tonight will be. What did he sound like?',
          'M: Like a child on a telephone.',
          'T: Did he sound cold?',
          'M: He asked about frost. I drew my own conclusions.',
          'T: I have to cover them. I do not have any. I do not grow them. I have nothing to cover.',
          'M: Then it is my balcony he means. That is thoughtful. He always was.',
          'T: You never met him.',
          'M: Not in person.'
        ],
        [
          'M: May I ask what his last words were?',
          'T: You may not.',
          'M: Only I should like to compare them with the message.',
          'T: He said goodnight.',
          'M: That is very like the caller. He said goodnight too. Then, marrows. Then the line went.',
          'T: He did not say marrows.',
          'M: Not to you.'
        ],
        [
          'T: I am going to ring the number back.',
          'M: There was no number.',
          'T: There is always a number.',
          'M: The display said seven. Only seven.',
          'T: He was seven.',
          'M: Then it was his number. I did not realise they gave them out by age. That is tidy.'
        ],
        [
          'T: Is the telephone ringing?',
          'M: It is not ringing.',
          'T: I can hear it. Under the hum. It has been ringing since I sat down.',
          'M: Then answer it.',
          'T: If I answer it and it is him, then I am not here. And if I answer it and it is not him.',
          'M: Then you are here. With me. And the marrows.',
          'T: I do not know which is worse.',
          'M: I do. But I was asked not to say.'
        ],
        [
          'T: Emil. If you are listening. They are covered. I have covered everything. There is cloud from Orrin Bay to the Lantern Coast, and none of it is going to move.',
          'M: That is not the forecast.',
          'T: It is now.',
          'M: You cannot promise a child cloud, Teodor. They remember.',
          'T: Then let him ring and complain. Let him ring. Please.',
          'M: I will keep the line clear. Marrows permitting.'
        ]
      ]
    }
  ];

  /* Set B, between the written beats: a remark from Margit, Teodor's answer, and her reply. */
  var B_TRIPLES = [
    ['Did he take sugar in his tea?', 'He was seven. He had milk.', 'Then I have been leaving the wrong thing out for him.'],
    ['I saw a boy on the tram who looked nothing like him. I thought of you.', 'Please do not think of me.', 'It was no trouble. It was only two stops.'],
    ['What became of his shoes?', 'They are by the door. They are still by the door.', 'You will want to turn them. The sun fades one side.'],
    ['He would have been good with marrows. He was low to the ground.', 'Do not put him in a sentence with that word.', 'I have just done it. It held.'],
    ['I have him on a list of people who cannot come to my retirement.', 'Take him off the list.', 'Then it looks as though he might.'],
    ['Was he a tidy child? I picture him tidy.', 'He left everything everywhere. I have not moved any of it.', 'So he is still untidy. Good. I like to be accurate.'],
    ['I dreamed he read the weather. He was very clear.', 'What did he say?', 'Showers. I did not like to wake you.'],
    ['Do you set a place for him?', 'Sometimes. On Sundays.', 'I only ask because I never know how much marrow to bring.'],
    ['I have a photograph of him. He is at the edge of it. I was photographing a marrow.', 'May I have it?', 'I would have to cut the marrow in half.'],
    ['Which of you was taller, at the end?', 'I was. I was his father.', 'I only wondered whether it had been close.'],
    ['Does the tortoise look for him?', 'Every morning. He goes to the door of the room.', 'They are not clever animals. I am sorry. That was meant kindly.'],
    ['Seven is a prime number. I looked it up for you.', 'Why would you look that up?', 'I wanted to bring something.'],
    ['I told the marrows about him. I talk to them. It helps the skins.', 'What did you tell them?', 'That it can happen to anything under a certain size.'],
    ['Do you still buy the small socks?', 'No. Yes. Once. I did not mean to.', 'Keep the receipt. They are very good about it.'],
    ['I think of him whenever I thin the seedlings.', 'I cannot hear this. I cannot.', 'It is the kindest thing for the row.'],
    ['He had your chin. I say had. Do you still have it?', 'I am touching it now. I do not know.', 'It looks smaller on television.'],
    ['Would he have liked me?', 'He liked everybody.', 'That is not the same thing, but I will take it home.'],
    ['I count the children at the show every year. It always comes out one short.', 'He is not coming to the show, Margit.', 'I know. I only like the number to be honest.'],
    ['When you say low pressure, is that him?', 'It is air. It is only air.', 'That is what I meant.'],
    ['You never talk about him. So I have had to imagine a great deal.', 'Then stop imagining him.', 'I have him growing marrows. He is quite content.'],
    ['I named one after him this year. The big one at the back.', 'You named a marrow after my son.', 'It took second. I felt you should hear it from me.'],
    ['What was his favourite cloud?', 'Cumulus. He called them the fat ones.', 'There are none today. I looked, for you.'],
    ['Did he have a middle name? I should like it for the label.', 'What label?', 'On the marrow. They do better with a full name.'],
    ['How long is a boy of seven? Lying down, I mean. I am planning a bed.', 'Margit.', 'A marrow bed. I want it to mean something.'],
    ['I kept the order of service. I use it as a seed envelope.', 'Please give it back.', 'In the autumn. It is in use.'],
    ['Was he frightened of the dark? Only it is dark, I should think.', 'He had a lamp. I leave it on.', 'That will be the electricity bill I have heard you mention.'],
    ['I waved at his school photograph in your wallet once. You were paying for lunch.', 'I remember.', 'He did not wave back. I have not held it against him.'],
    ['Did he know the word marrow? At seven?', 'He knew it. He was allowed to say it.', 'Then he had more freedom than you have. Children do.'],
    ['I lit a candle for him. Then I needed it for the greenhouse.', 'You lit a candle.', 'For about a minute. It is the gesture.'],
    ['Does it get easier?', 'It gets no easier.', 'Marrows do. After the third year you hardly have to think.']
  ];
  /* Set B, short moments between other items: Teodor is not managing. */
  var B_ASIDES = [
    ['T: I am sorry. I have lost my place. I keep losing my place.', 'M: It is the third card. The one with the thumbprint.'],
    ['T: Could we have the lights lower?', 'M: They are as low as news goes.'],
    ['T: I can read this. I can. Give me a moment.', 'M: You have had four years.'],
    ['T: My hands are not doing the cards properly.', 'M: Put them down. I will tell you what they say.'],
    ['T: I should like a glass of water.', 'M: So would the marrows. I do not answer them either.'],
    ['T: Did I do the weather? I do not remember doing the weather.', 'M: You did some of it. The dry part.'],
    ['T: He would be watching this. He always watched.', 'M: Then sit up.'],
    ['T: I am crying on television.', 'M: It reads as rain. Carry on.'],
    ['T: I cannot feel the desk.', 'M: It is where it was.'],
    ['T: I am all right. Tell them I am all right.', 'M: He says he is all right. I am only passing it on.'],
    ['T: How long is left?', 'M: For you, or for the hour?'],
    ['T: I keep hearing the word. You are not even saying it, and I hear it.', 'M: Marrows. There. Now it is outside you again.'],
    ['T: I said his name on air. I have never said his name on air.', 'M: It is a short name. It did not take long.'],
    ['T: I do not know what the next item is.', 'M: Nor does it. Begin.'],
    ['T: Is my voice shaking?', 'M: A little. It suits the wind speeds.'],
    ['T: I want to go home.', 'M: The shoes are still by the door, you said. Stay here.']
  ];

  /* Folio, the host of KNN Opinion upstairs, in both sets. Added to those above in an hour that mentions it. */
  var FOLIO = {
    A_PAIRS: [
      ['I described Osric to Folio. The walk. The hands. It asked me whether I meant you.', 'It asks that about everybody. It likes to be certain.'],
      ['Folio has read every letter that anybody ever kept. When I said allotment, it turned a page.', 'It is always turning a page. That is how it breathes.']
    ],
    B_TRIPLES: [
      ['I told Folio about your boy. I thought it ought to have him on file.', 'You had no right to tell it.', 'It closed its book, and put out the lamp. I took that as a no.']
    ],
    B_ASIDES: [
      ['T: Folio has sent down a note. It says, you need not read the next one.', 'M: That is not for a bird to decide. Read the next one.']
    ]
  };

  window.KNNMarrow = { folio: FOLIO,
    A: A, A_PAIRS: A_PAIRS, A_CLOSERS: A_CLOSERS, A_ASIDES: A_ASIDES,
    B: B, B_TRIPLES: B_TRIPLES, B_ASIDES: B_ASIDES
  };
})();
