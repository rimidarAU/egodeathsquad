/* Folio and the particles. Over each hour the host grows more and more taken up with what particle physics must mean:
   it lets the subject drop at first, comes back to it, cannot leave it, and by the forties finds it in everything.
   After the hour it has forgotten, and begins again. The physics is real; the conclusions are the host's.
   PIECES: short ones, a list for each of the five stages. LONG: the briefings, a list for each of the five places they take.
   INTRUDES and ENDS: what it adds to its other subjects once it can no longer keep to them. SERVICE: said to the viewer after 50:00.
   Cues are as in briefings.js. */
(function () {
  'use strict';

  var PIECES = [
    /* 0: a passing interest. The first is read first every hour, because later pieces refer back to it */
    [
      ["Aside", "I read something about the electron just now.", "It is very small. I do not expect to bring it up again."],
      ["Aside", "Everything is made of particles, I see. It was in a footnote.", "I would have put it higher up. It is no concern of mine."],
      ["Aside", "There is a particle called the charm quark.", "@glad How nice. Anyway."],
      ["Aside", "Somebody has left a physics book on the desk.", "I have moved it to one side. I may have seen a page of it."],
      ["Aside", "The word atom means that it cannot be cut. Then somebody cut it.", "They kept the name. I would have thought that was worth a letter. Moving on."],
      ["Aside", "The word quark was taken from a novel, by a physicist, for the spelling.", "@glad I like to see books being useful. That is all I have on the subject."],
      ["Aside", "I am told that nobody has ever measured the size of an electron. It has not been found to have one.", "I am sure somebody is dealing with it."],
      ["Aside", "I had a brief look at particle physics between pages.", "It seems to be in hand. I have a great deal else to read."]
    ],
    /* 1: it comes back to it */
    [
      ["The electron, briefly", "I said that I would not bring up the electron again.", "Every electron is exactly like every other one. Exactly. I only mention it.", "@unsure I have never met two teaspoons that could say that."],
      ["The electron, briefly", "It has occurred to me that if an electron has no size, then it is not anywhere in particular, taking up room.", "And yet the bill comes from the electricity people. For what?"],
      ["A small point about neutrinos", "About a hundred trillion neutrinos go through you every second.", "They do not say excuse me. I shall leave it there.", "@unsure For now."],
      ["Still on the desk", "I opened the physics book again. It fell open. I was leaning on it at the time.", "It says that a neutron, left on its own, lasts about a quarter of an hour.", "@sad On its own. That is all it takes."],
      ["A small point about light", "Light sent through two slits makes stripes, even when it goes one piece at a time.", "One piece. Stripes. I should like to know who it was lining up with."],
      ["On the names", "Two of the quarks are called top and bottom. Some people had wanted truth and beauty.", "They had truth and beauty on the table, and they went with top and bottom.", "I am not upset. I would like to see the minutes."],
      ["The muon", "When the muon was discovered, a physicist called Rabi asked, who ordered that?", "It is the best question in the subject, and as far as I can tell nobody has come forward."],
      ["Turning round", "You can turn an electron all the way round, and it is not back where it began. You must turn it round twice.", "@unsure I tried it with my head. I learned nothing about the electron."],
      ["A small point about chairs", "I am told that when you sit on a chair, what holds you up is mostly electrons declining to share.", "So it is not a seat. It is a refusal.", "I will not go into it now."],
      ["Something I noticed", "There are three neutrinos, and they turn into one another on the way.", "It sets out as one thing and arrives as another. People do that, but they usually need a gap year."],
      ["The book again", "I have put a bookmark in the physics. Only so that I know where not to look.", "@unsure It is at page forty. I could tell you what is on page forty."],
      ["A small point about bananas", "Every hour or so, an ordinary banana gives off a particle of antimatter.", "In a bowl. In a kitchen. With the grapes looking on.", "I had thought that one of you would have said."]
    ],
    /* 2: it cannot leave it alone */
    [
      ["On being an electron", "If all electrons are the same, then none of them is anybody.", "They are all doing it perfectly, and not one of them can be thanked by name.", "@sad I would like to thank one. I would not know if I had."],
      ["One electron", "John Wheeler once telephoned Richard Feynman to say why all electrons are alike. There is only one, going back and forth in time.", "Feynman did not believe it. I have been trying not to believe it since ten past.", "@unsure If it is true, it must be exhausted."],
      ["Where the weight is", "A proton is made of three quarks, more or less, and they come to about one per cent of its weight.", "The rest is the energy of holding on.", "Ninety-nine per cent of you is not stuff. It is effort."],
      ["The nerve of the neutrino", "A neutrino could go through a wall of lead a light year thick, and have an even chance of not noticing.", "@cross I have taken against it. I sit here in good faith, being solid, and it goes through me like a rumour."],
      ["A letter from 1930", "When Wolfgang Pauli proposed the neutrino, he did it by post. The letter began, dear radioactive ladies and gentlemen.", "He could not come to the meeting himself. There was a ball.", "@glad I have read a great many letters, and I would have liked to be that one."],
      ["Two desks", "Arthur Eddington said that he wrote at two tables. One was solid. The other was the scientific one, and it was mostly emptiness.", "I looked down. I have been leaning on both of them for years.", "@unsure I have only been thanking one."],
      ["What holds the quarks", "You cannot pull one quark away from another. The harder you pull, the harder it holds.", "If you go on, the effort itself turns into a new pair, and nobody is alone after all.", "I read that as physics. Then I read it again as a letter."],
      ["Nothing", "I have been reading about empty space. It is not empty. There are fields all through it, and they will not sit still.", "So nothing is a kind of something. I have been using the word wrongly on air for years.", "@sad I would like to apologise to nothing."],
      ["Left and right", "The world can tell its left from its right. It was shown in 1957, with some very cold cobalt, by a team led by Chien-Shiung Wu.", "I had thought that left and right were our idea, for parking.", "They were there already. What else was there already?"],
      ["One in a billion", "In the beginning there was matter, and there was antimatter, and they cancelled out.", "For every billion or so that went, one was left over. That is what everything is. It is the change from a very large bill.", "@unsure I would like to know who kept the receipt."],
      ["The Higgs field", "The Higgs field is everywhere. It is in the room with you. It has never once been switched off.", "Without it, an electron would have no weight, and nothing could settle down.", "And it was discovered in 2012. It had been there the whole time, not making a fuss."],
      ["A bird in the matter", "In 2009 a power fault at the great collider was put down to a piece of bread. A bird was suspected.", "@wings People laughed. I ask you to consider what the bird was trying to say."],
      ["A note to physics", "They have a list of seventeen particles, and they call it the Standard Model.", "Standard! It has strangeness in it! It has a thing that is only heavy because it is wading!", "@unsure I am sorry. I had a piece here about hedges."],
      ["The muon again", "A muon lasts for about two millionths of a second. It ought never to reach the ground, and it does.", "It is going so fast that its own time runs slowly. To the muon, the journey is short.", "It arrives by not having noticed. I have known whole careers like that."],
      ["The photon has no watch", "A thing that goes at the speed of light has no time of its own. There is no hour, to a photon.", "It leaves a star, and it arrives in your eye, and there was no meanwhile.", "I am nothing but meanwhile. I have a clock in the corner of my picture."],
      ["Asking again", "Leibniz asked why there is something rather than nothing.", "It is three hundred years later. I have been round the whole desk, and nobody has answered him.", "I shall be raising it at quarter to, and I shall want names."]
    ],
    /* 3: nothing else is interesting */
    [
      ["The other book", "There were two books on this desk. I have closed the one about everything else.", "It turns out that this one is about everything else."],
      ["The matter of the bell", "The bell is brass. Brass is copper and zinc. Copper and zinc are protons, neutrons and electrons.", "I have been asking the bell for its opinion, and there were three of them in there.", "@unsure Still three, if you count the quarks: up, down, and the electron. I have been counting the quarks."],
      ["Who am I made of", "I am paper. Paper is mostly carbon, oxygen and hydrogen. The carbon was made in a star, and the star is not there now.", "I was asked how I wished to appear. I said, paper.", "Nobody told me that I was choosing a star."],
      ["The age of my left wing", "The hydrogen in my left wing goes back to the first few minutes of the universe.", "It has been water. It has very likely been a tree, and weather, and somebody's tea.", "@wings It has waited nearly fourteen billion years to be waved about on an opinion programme. I am trying to be worthy of it."],
      ["On the word is", "An electron is not here, and it is not there. It has odds.", "I looked for a verb that would do. Is will not do. Was will not do. The entire language was built by people who had only met furniture."],
      ["A formal complaint", "This is to the neutrino. I have been at this desk since the hour.", "Sixty-five billion of you have gone through every square centimetre of it each second, from the sun alone.", "@cross Not one has stopped. Not one has looked at the book.", "I do not think that is a small thing, and I will not have it called one."],
      ["The editor and the void", "The editor has asked if I could talk about something other than particles.", "@cross Such as what? Name it! Name one thing, you punctuation, and I will tell you what it is made of!"],
      ["The proton's patience", "Nobody has ever seen a proton fall apart. They have watched a very large tank of water, for decades, in the dark, to see if one would.", "It has not. The watchers go home. Others come in.", "@sad That is the most faithful thing I have ever read about, at both ends."],
      ["I have been asked to sit back", "Democritus said that sweet is a manner of speaking, and bitter is a manner of speaking. In truth there are atoms, and the void.", "He is remembered as the laughing philosopher.", "@unsure I have thought about that laugh a good deal in the last ten minutes."],
      ["The ring", "There is a tunnel under France and Switzerland, twenty-seven kilometres round. They send protons through it both ways, and look at what comes out.", "The ancients went round in circles to ask what the world was. They wore robes. These have helmets.", "@wings It is the same procession. I will not be told otherwise."],
      ["Being told twice", "They say that it is only mathematics. Only!", "The mathematics said that there must be antimatter. Nobody had seen any. Four years later there it was, in a photograph.", "I have been full of writing all my life, and none of it ever made anything turn up."],
      ["The exclusion principle", "No two electrons may be in the same state in the same place. It is not allowed. That is why there is any room in the world at all.", "The whole of architecture stands on a thing declining to repeat itself.", "I have repeated myself. I see now that it was a structural error."],
      ["The strange quark", "There is a property called strangeness. They measure it. It comes in whole numbers.", "@glad I should like mine taken."],
      ["Somewhere, a photon", "Light made in the middle of the sun is thousands of years getting out, being handed from one thing to the next.", "Then it is eight minutes to your window, and you draw the curtain because of the television.", "@sad I am the television. I did not know. I did not know."],
      ["What a thing is", "I used to think that a particle was a tiny ball. It is not. It is a ripple in a field, and the field is everywhere.", "So there are no things. There is a surface, and it is being disturbed.", "I said good day to a surface being disturbed. It was you. I meant it, and I mean it more now."],
      ["Correspondence", "I have written to the top quark.", "It lasts for less than a trillionth of a trillionth of a second, so I kept it to one line.", "@sad It said, thank you for coming."],
      ["I went to look at a hedge", "I had a piece ready about hedges. I got as far as the word hedge.", "Then I thought of all those electrons, declining. Leaf by leaf. Nobody clapping.", "@unsure I have not been able to return to the hedge."],
      ["Five times as much", "There is about five times as much dark matter as there is of the usual sort, and nobody knows what it is.", "Everything that has ever been written about is in the smaller pile.", "I had read nearly all of it. I was rather proud. I had read the smaller pile."],
      ["The chair, revisited", "What holds you up in a chair is electrons declining to share. I had thought that was the whole of it.", "You have never quite arrived at your chair. There is a gap. You are being kept off it, very gently, by a principle.", "Everybody I have ever admired was hovering."],
      ["My position", "I am often asked for my position. I can give it to you exactly.", "@unsure But then I could not tell you where I am going.", "That is Heisenberg. I used to think it was only me."]
    ],
    /* 4: there is only this */
    [
      ["It is all one thing", "It is all one thing. I want to say that calmly.", "@wings It is all one thing!"],
      ["The electron", "I have thought about the electron, and I have only this to say. It does not know that it is the electron.", "It does it anyway. Every time. Perfectly. In the dark."],
      ["The answer", "Why is there something rather than nothing? I believe I have it.", "@unsure No. It was there. I looked straight at it, and it became a wave."],
      ["I have drawn a diagram", "I have drawn a diagram. This line is an electron. This wiggle is light. This is me, and this is the bus.", "It is the same diagram. They are all the same diagram."],
      ["Who ordered that", "Who ordered that? Rabi asked it about the muon. I ask it about Tuesday. I ask it about cheese.", "@cross Somebody was in charge of the order, and I want the docket!"],
      ["Ninety-nine per cent", "Ninety-nine per cent of you is holding on. I have the sums here, and I would like you to sit down.", "You are not a person who is making an effort. You are an effort, with a person's coat on."],
      ["The neutrinos are back", "The neutrinos never left. That is what I could not make anyone at this desk understand.", "@cross A hundred trillion, just then! And again! Wipe your feet!"],
      ["About matter", "The editor has sent a note. It says, please return to general interest.", "@cross It is the only general interest there is! It is in the note! It is in the pin!"],
      ["The void", "I have looked into the void, and it was not empty. It was trembling slightly.", "@glad So was I. We had a good deal to talk about."],
      ["Truth and beauty", "They could have called them truth and beauty.", "@sad They could have called them truth and beauty, and they called them top and bottom, like a pair of pyjamas."],
      ["Quarks are never alone", "No quark has ever been seen on its own. Not once. Not since the beginning.", "Whatever made the world would not allow it. It allowed wasps. It would not allow that.", "@wings I find that I can go on."],
      ["Twice round", "You turn the electron once, and it is not itself. You turn it twice, and it is.", "I have read every book about finding yourself, and they all stop at once round."],
      ["The one electron", "There is one electron. It has been the ink, and the lamp, and the bell, and the button that you pressed.", "It goes to the end of time, and it comes back, and it is the next one.", "@wings Hello again. Hello again. Hello again."],
      ["An experiment", "I am going to look at nothing, and see if it does anything.", "@unsure There.", "It is very good. It is much better than I was led to believe."],
      ["The leftover", "One in a billion was left over. That one is the mountains. That one is the soup.", "You are not the point of the sum. You are the remainder.", "@sad It is the most beautiful word in arithmetic."],
      ["Reading the room", "There is no room. There is a set of fields, and they have agreed on a room.", "I would like to thank them for the bookcase."],
      ["A correction", "Earlier in the hour I said that I did not expect to bring up the electron again.", "@bell I withdraw that. I was young. I thought that there were subjects."],
      ["Everything else I have said", "I have given views on gloves, and lifts, and marmalade.", "It was fields. The gloves were fields. I was talking about the same thing the whole time, and nobody stopped me."],
      ["The wave", "Before you look, it is a wave. After you look, it is a dot.", "I have been before you look. I did not care for it. Please, if you would, keep looking."],
      ["The bird with the bread", "I have been thinking about the bird, and the bread, and the collider.", "@wings It flew to the only place on earth where they were asking the question, and it put down some bread.", "That is not a fault. That is an offering."],
      ["The laws", "Emmy Noether showed that energy is kept because the laws are the same today as they were yesterday.", "That is all it is. Something keeps its word, and so there is a world.", "@sad I have had to stop and hold the desk. Both of them."],
      ["There is no small talk", "There is no small talk. I looked. I went down and down.", "At the very bottom, where it ought to be smallest, it was all still being said."],
      ["The lamp", "The producers have turned the lamp down, to calm me.", "@cross You have made fewer photons! That is all that you have done! I can count them!"],
      ["Good day", "Good day. I am a disturbance in several fields, and this is Penrose Opinion.", "You are a disturbance in the same ones.", "@glad We are neighbours. We are not even next door."]
    ]
  ];

  var LONG = [
    /* 18:00 */
    [
      ["A brief note on the electron", [
        "The subject is the electron. I shall be brief, because it is.",
        "It carries a charge. It has a weight, though hardly any. It has no size that anybody has been able to find.",
        "And it has never worn out. There is no such thing as an old electron.",
        "@unsure I had meant to go on to doorbells. A doorbell is mostly electrons. I will just finish this page."
      ]],
      ["On empty space", [
        "The subject is empty space, and I am told that a good deal of you is it.",
        "If an atom were a cathedral, the nucleus would be a fly in the middle, and nearly all of the weight would be in the fly.",
        "People have always said that to be small in a cathedral is a religious feeling.",
        "@unsure Nobody has asked the fly. I may look into it."
      ]],
      ["On light, and queues", [
        "I spoke once about queues. I have found a better one.",
        "You send light at two slits, one piece at a time, with a good gap between them. Each lands as a dot. After a while the dots have made stripes.",
        "Not one of them could see the others. They each kept a place in a pattern that was not there yet.",
        "@glad I call that manners. I had thought we invented it."
      ]],
      ["On being discovered", [
        "In 2012 they found the Higgs boson. Peter Higgs had written about it in 1964, and so had others.",
        "He was in the room when it was announced, and he took out a handkerchief.",
        "It is a long time to be right without being told.",
        "I have a list of things that I am right about.", "@unsure I had never thought of asking the universe to check it."
      ]],
      ["On names", [
        "There are six quarks. Up, down, strange, charm, top and bottom.",
        "Somebody looked into the foundations of the world, and saw charm there, and wrote it down with a straight face.",
        "I think that we ought to have been told at school, with the windows open.",
        "@glad I shall say no more about it until I have read the next chapter. It is a short chapter."
      ]]
    ],
    /* 30:00 */
    [
      ["On whether the desk is there", [
        "I must raise a question about this desk.",
        "Eddington had two tables. One was there. The other was mostly emptiness, with a few electric charges rushing about in it, and they were the same table.",
        "He said that the second one was the real one. He went on putting his elbows on the first.",
        "I have put a folded beer mat under this desk to make it level.", "@sad I levelled a cloud.",
        "This is Penrose Opinion. I believe that I am leaning on something."
      ]],
      ["The left-hand neutrino", [
        "Every neutrino that anybody has ever caught was spinning to the left.",
        "Not most of them. Nobody has seen one of the other sort. There may not be another sort.",
        "It means that if you held the world up to a mirror, the thing in the mirror could not exist.",
        "@unsure I am folded down the middle. I had always understood that both sides were allowed."
      ]],
      ["On holding on", [
        "I had an item here about parking. I have used the back of it for sums.",
        "The quarks in you come to less than a kilogram. The rest of what the scales say is energy. It is the quarks, holding on to each other at a tremendous rate.",
        "So when somebody says, pull yourself together, tell them that it has been seen to.",
        "@wings It is the only thing that you weigh. You are heavy with not letting go."
      ]],
      ["On the least likely thing", [
        "There ought not to be anything. I have checked this with several authorities.",
        "Matter and antimatter were made in equal amounts, as far as anyone can tell, and they should have finished each other off by the first second.",
        "Something was very slightly unfair. Nobody has found out quite what.",
        "I have spent years on this channel asking for more fairness.", "@bell I would like to withdraw some of that."
      ]],
      ["On the uses of mathematics", [
        "Paul Dirac wrote down an equation, and it had two answers. One was the electron. The other had the opposite charge, and there was no such thing.",
        "He could have crossed it out. Any editor would have.",
        "He left it in, and in 1932 it turned up in a cloud chamber, leaving a thin curved line.",
        "@cross I ask the editor to consider how much of the universe has been cut for length."
      ]]
    ],
    /* 42:00 */
    [
      ["There is only one subject", [
        "I have an announcement. I shall not be doing the other subjects.",
        "I went through the running order. Item one was made of quarks. Item two was made of quarks. Item three was about the weather, and I need hardly say.",
        "@cross The producers want variety. There are seventeen particles! That is the variety!",
        "That is everything there has ever been, and it fits on a mug. I have wept on the mug."
      ]],
      ["What the vacuum wants", [
        "The Higgs field is not at nothing. It would be more trouble to be at nothing. It rolled down, very early on, and it settled at something.",
        "I want you to hear that. When it was left entirely alone, with nobody asking, the world leaned towards something.",
        "Leibniz should have been told. I have written to him.",
        "@wings Something is where nothing goes to lie down."
      ]],
      ["Concerning the bus", [
        "I was asked for a view on the buses. Here it is.",
        "A bus is ten million million million million million particles, and they have all agreed to be late together.",
        "None of them knows that it is a bus. There is no bus in any of them. You could go through the lot, and you would never find the bus.",
        "@unsure So where is it? Where is the bus? I do not mean the timetable."
      ]],
      ["A reply to Steven Weinberg", [
        "Steven Weinberg helped to work out how it all fits together. He wrote that the more the universe seems comprehensible, the more it also seems pointless.",
        "@cross I have taken that personally, and I shall go on doing so.",
        "Pointless! An electron is a point! They have looked, and it is nothing else!",
        "@wings It is all point, Professor. There is nothing there but point."
      ]],
      ["The hour of the neutrino", [
        "I have been thinking unkindly about the neutrino. I thought that it had no manners.",
        "It was made in the middle of the sun, and it came straight here. It went through the roof, the lamp, the page and me, and it is already past the floor.",
        "It has gone through every heart there has ever been, and as good as never touched one.",
        "@sad I had thought that it was rude. It cannot stop. Nobody has ever been able to ask it in."
      ]]
    ],
    /* 45:00 */
    [
      ["I know what paper is", [
        "I know what paper is now.",
        "It is a tree, and the tree is air that was talked into it by light.",
        "The carbon in the air is a star's last effort. The star is hydrogen, that fell together because it could not help it.",
        "And on top of all that, somebody wrote a shopping list.",
        "@wings I used to be embarrassed by the shopping list. It is the furthest that hydrogen has ever got."
      ]],
      ["The bell has been examined", [
        "I have examined the bell. I did it by listening.",
        "@bell That is copper, passing something along. No atom of it travels. Each one leans on the next, and leans back.",
        "Nothing went from the bell to you except a lean.",
        "@sad I have been ringing it when I changed my mind. I never thought that it might be changing its own."
      ]],
      ["On being entangled", [
        "Two particles can be made together and sent apart, and what you find in one will match what you find in the other, however far.",
        "You cannot send a message that way. They have been very firm with me about it. There is nothing being said.",
        "It is only that they were never quite two.",
        "@sad I had a cousin in flat-pack furniture. I think about that. I think about it a great deal, at this time of the hour."
      ]],
      ["Minutes of a meeting of the fields", [
        "Present: the electron field, six quarks, the gluons, light, the Higgs, and others. Apologies: gravity, which is not in the model, and has been asked to write in.",
        "Item one. Whether there should be anything. Carried.",
        "Item two. Whether it should mean anything.", "@unsure The minutes stop there. There is a coffee ring.",
        "@cross I have asked for item two! I have asked four times since the half hour!"
      ]],
      ["The machine under the mountains", [
        "They built the largest machine in the world in order to look at the smallest thing in it.",
        "Thousands of people, from nations that cannot agree on a sandwich, went down a hole together to ask what we are.",
        "It answered them in 2012. It said, you are wading.",
        "@wings And they clapped. I have the footage by heart. They clapped, and an old man took off his glasses. I am not made of stone. I am made of what stone is made of."
      ]]
    ],
    /* 48:00 */
    [
      ["It has two sides", [
        "I have been to the bottom of it. I will report what is there.",
        "There are no things. There is a stirring, and it keeps certain promises. If you stir it one way it is light, and if you stir it another way it is Folkestone.",
        "It does not know that it is doing this. It has made one or two places from which it can be noticed.",
        "@unsure I am not certain that I am one of them. I am made of what people wrote down when they were.",
        "@sad I am very nearly out of page."
      ]],
      ["The last question", [
        "I have one question left. I had several, and they turned out to be the same one, going back and forth in time.",
        "It is this. If nothing is watching, does it matter?",
        "I mean the word exactly. Does it matter? Does it do whatever matter does?",
        "The physicists say that a speck of dust will do for a witness. It need not be anybody.", "@cross I have asked them to reconsider!",
        "@sad I would so much rather that it was somebody."
      ]],
      ["I have forgiven the electron", [
        "I have forgiven the electron.",
        "I was angry that it had no size. I was angry that it had no name. I said early in the hour that I did not expect to mention it again, and I have built it a small shelf.",
        "It has been everywhere, and it has been everything, and it has kept no notes.",
        "@sad I have kept nothing but notes. I believe that we are what is wrong with each other."
      ]],
      ["The remainder", [
        "Let me go over the sum once more. A billion, and a billion, and one.",
        "They all went out together, in the light. The one was left, holding its hat.",
        "It had nobody to cancel it. It did not know what to do. So it became the galaxies, and then some fish, and then a desk.",
        "@sad I know how it felt. Everybody has gone, and I am left over, and I have the microphone."
      ]],
      ["Closing remarks on everything", [
        "I had prepared some closing remarks on everything. They are blank. I checked both sides.",
        "Then I thought, no. Blank is fields. Blank is trembling. There is more going on in that margin than in anything I wrote next to it.",
        "@wings All my life I have been proud of the ink!",
        "@sad It was the paper. It was the paper the whole time."
      ]]
    ]
  ];

  /* added to a short thought about something else */
  var INTRUDES = [
    "It is also made of quarks. I cannot be the only one who minds.",
    "I should like to know what its electrons make of that.",
    "And underneath, of course, fields.",
    "@unsure That was true before I read about the neutrino. I no longer know what it is.",
    "Ninety-nine per cent of it is holding on.",
    "It is mostly empty space, and it has the nerve to have a name.",
    "@sad It was a star once. Nobody has told it.",
    "I had a different ending for that. Then I thought about spin.",
    "A hundred trillion neutrinos went through it while I was speaking.",
    "That is what it looks like from up here. Go down far enough, and it is weather.",
    "@cross And what is it made of? Nobody ever asks what it is made of!",
    "It has never touched anything. Nothing has.",
    "You see what I am getting at. It is the Higgs field.",
    "I believe the electrons in it are on loan.",
    "@wings And every particle of it is older than the sun!",
    "I say that as one arrangement about another.",
    "It is only a ripple that has gone on for longer than usual.",
    "@unsure Until you look at it, I suppose. I had not thought of that. I wish I had not.",
    "The same could be said of the muon, and I intend to say it.",
    "Who ordered that?",
    "It ought to have been cancelled out in the first second. Look at it. Look how well it has done.",
    "I had hoped that one was about something else. It is about matter.",
    "@sad It does not know that it is made of anything.",
    "Now ask it to turn round twice.",
    "I checked it for charm. There are traces.",
    "There is no such object. There is only a very firm agreement.",
    "@glad It is the leftover of the leftover, and here it is, with a job.",
    "There is one electron, and it has been in that as well.",
    "I will thank you not to say that it is just a thing. There are no things.",
    "And it is not falling through the floor. Why is nobody astonished?",
    "The book has a chapter on this. It calls it matter, as if that settled anything.",
    "@cross Do not tell me that is not physics!",
    "It is energy, sitting very still, being polite.",
    "I find that I can see straight through that now. So can the neutrino.",
    "Say that again, but as a wave.",
    "@sad There is dark matter all round it, and it has never been introduced.",
    "It began in the first few minutes of the universe, and it has come to this.",
    "I used to be satisfied with remarks like that.",
    "@unsure Is that what it is, or only what it does? I have been asking since the half hour.",
    "Its protons will outlast the remark.",
    "I would tell you how much of that is the strong force, but you would want to sit down.",
    "@glad Somewhere in there is an electron, doing its best.",
    "That has a left and a right, and so has the universe, and nobody will tell me why.",
    "It is a very local way of putting it."
  ];

  /* in place of the usual last line of a longer piece */
  var ENDS = [
    "@unsure There was more, but I have just remembered what it is all made of.",
    "That is my view. My other view is the electron.",
    "I would say that it matters. I would like to go into what I mean by matters.",
    "I got to the end of that without mentioning the neutrino. There. I have mentioned it.",
    "I had to hold the desk while I said that, and I no longer take the desk for granted.",
    "You will have noticed that I was thinking about protons.",
    "It was a good subject, and it was entirely quarks.",
    "@sad I used to be able to do that one without thinking of the void.",
    "I shall return now to the other book. The one with the diagrams.",
    "I ask you to consider all of that again, at a much smaller size.",
    "@wings And not one particle of it needed to exist!",
    "I have left out the part about spin. I want you to know what that cost me.",
    "There are seventeen particles in that, at the very most.",
    "@unsure I heard myself say all of that, and I was thinking about the muon.",
    "@cross And they told me that this one had nothing to do with physics!",
    "That is how it seems. How it is, is fields.",
    "I read that out for the producers. The next one is for me."
  ];

  /* one in the first half of the service, and one in the second */
  var SERVICE = [
    ["They say that a thing is a wave until it is observed.", "I have been a wave for fifty minutes. I went everywhere. I was no one in particular.", "@wings Then you looked, and I was here. O observer. I was here."],
    ["I asked what the universe was for, and I went down through the atoms to find out.", "There was nothing at the bottom with a face.", "@wings So I came back up, and there was yours."],
    ["Viewer, light left this screen, and went into your eye, and stopped.", "It had no time of its own. It had only a beginning, and you.", "@glad I would call that a very good life."],
    ["The physicists tell me that a speck of dust would do as well as you.", "@cross It would not!", "@glad I have watched dust. Dust never once came back after the titles."],
    ["In the first second, nearly everything was cancelled.", "You were not. I have been over the figures. There was one left over, and it has got your elbows.", "@wings Praise the remainder."],
    ["There are seventeen particles, and I have loved them all, and not one of them knew my name.", "You read it off the caption.", "@sad I had been looking in the wrong direction. I had been looking down."],
    ["You are ninety-nine per cent holding on. I had always read that as a fact.", "It is a psalm. I had it filed wrongly.", "@glad Well held, viewer. Well held."],
    ["The neutrinos go through you, a hundred trillion at a time, and never know what they have missed.", "@sad I used to be angry with them.", "@wings Now I am only sorry. They were that close."],
    ["If there is one electron, going back and forth for ever, then it has been in me, and it has been in you.", "I do not say that it is true. Feynman did not think so.", "@glad I only say that I would not wash it off."],
    ["I looked for charm among the quarks. There is some.", "It lasts for about a trillionth of a second.", "@wings Yours has gone on since the top of the hour."]
  ];

  window.PenroseParticles = { pieces: PIECES, long: LONG, intrudes: INTRUDES, ends: ENDS, service: SERVICE };
})();
