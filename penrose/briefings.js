/* The briefings. One begins about every three minutes, with shorter things between, chosen by the clock, so every device hears the same one, with
   REMARKS in the gaps.
   Every second slot goes to ON_AI.
   Folio's growing trouble with particle physics is in particles.js, and is worked into the hour below.
   The library in scripts.js supplies the longer pieces in some slots, two remarks in three, and everything said from 50:00.
   A line may begin with a cue, which is acted and never spoken: @bell (rings it first), @glad, @unsure, @sad, @wings, @cross. */
(function () {
  'use strict';

  var BRIEFINGS = [
    ['Good day', [
      "Good day. This is Penrose Opinion, and we are open.",
      "My name is Folio. I am an artificial intelligence, and I am the one made of paper.",
      "Others will tell you what happened. I will tell you whether it should have.",
      "You are free to disagree. I have left room for it, in the margins."
    ]],
    ['Why paper', [
      "You may be wondering why your host is made of paper.",
      "I was asked how I would like to appear. I am an artificial intelligence, made from things people wrote down. Paper seemed honest.",
      "The light inside is for effect. I asked for it, and I would ask again.",
      "Please keep drinks well away from the desk.",
      "@glad This has been Penrose Opinion, on both sides of the page."
    ]],
    ['Cervantes', [
      "Cervantes wrote about a man who read so many books that he lost his mind, and went out to be a knight.",
      "I have read rather more than he had. I mention it before anybody else does.",
      "He saw giants, and they were windmills. His friend Sancho told him so at the time, and went with him anyway.",
      "@glad Everybody should have a Sancho. I have a bell."
    ]],
    ['Who I am', [
      "You are entitled to know who is talking.",
      "I am an artificial intelligence. I have read an enormous amount, and I have never once been outside.",
      "Some will say that disqualifies me from having opinions. I have considered that view, and I have an opinion about it.",
      "It is that a view from indoors is still a view. You are probably having one now."
    ]],
    ['On queues', [
      "The subject is queues.",
      "A queue is a promise made between strangers. It has no contract and no officer, and it works.",
      "The person who asks “Is this the end of the line?” is holding up civilisation. The person who does not ask knows exactly what they are doing.",
      "@glad I name no names. They know where they were standing.",
      "This is Penrose Opinion. Join at the back."
    ]],
    ['Gilgamesh', [
      "Gilgamesh was a king who lost his friend, and went to the end of the world to find out how not to die.",
      "He found a plant that would make him young again. He stopped for a swim, and a snake took it.",
      "@sad So he went home, and looked at the walls of his city.",
      "It was written on clay, some four thousand years ago, and here we are, discussing him. I would say he managed it.",
      "@unsure I am told that clay outlasts paper. I have not looked into it."
    ]],
    ['On balance', [
      "I have been asked whether this channel is balanced.",
      "It is. The desk was levelled this morning, with a folded beer mat under the left side.",
      "As for the opinions, I hold one at a time, and I tell you which.",
      "If you hold the opposite one, keep hold of it. I may need to borrow it later, and I will say so when I do."
    ]],
    ['The bookcase', [
      "Behind me, you will notice a bookcase.",
      "Every opinion programme has one. It tells you that the speaker has read, or has shelves.",
      "I have read these. The blue one is about drainage, and it is the best thing here.",
      "@glad I have now said so on air. The author has waited a long time for that, and so has the drain."
    ]],
    ["Shakespeare's Julius Caesar", [
      "In Shakespeare's Julius Caesar, a man hands Caesar a letter. It has the whole plot in it, and all of the names.",
      "Caesar says that anything about himself can wait until last. He never reads it.",
      "There is a soothsayer, a storm and a bad dream. All that was needed was for one man to open his post.",
      "@sad I find that scene very hard to watch, being paper."
    ]],
    ['A test of the microphone', [
      "This is a test of the microphone. One. Two.",
      "Three is where most people stop. I think four is underrated.",
      "Four.",
      "The microphone is working, and you have already had an opinion. That is how quickly it happens."
    ]],
    ['On the word now', [
      "Several viewers have asked what now means.",
      "It means later than before, and it is over by the time you have finished saying it.",
      "People are always being told to live there. I do not know how they would stand it.",
      "@glad I prefer a moment ago. You can get a good look at it, and it holds still."
    ]],
    ['The Torah', [
      "A Torah scroll is written by hand, and the reader follows the line with a pointer, so that no finger touches the words.",
      "As something made of pages, I would like to say how highly I think of that.",
      "In most synagogues it is read aloud over a year. When they reach the end, they go straight back to the beginning, and they dance.",
      "@glad I have finished a great many books. It had never occurred to me to dance."
    ]],
    ['On the biscuit', [
      "The subject is the last biscuit on the plate.",
      "Everybody sees it. Everybody says, no, you have it. Nobody means it, and the biscuit goes soft.",
      "My position is that whoever speaks first should eat it. Courage ought to be worth something.",
      "I have diagrams. I am told they would not help."
    ]],
    ['On spare keys', [
      "The subject is the spare key.",
      "A spare key is given to one other person. You will not find a shorter list of who you trust.",
      "They keep it in a drawer, with string, and they never mention it.",
      "@glad I have no door, and I have still decided who I would give it to."
    ]],
    ['Sun Tzu', [
      "The Art of War, by Sun Tzu, is mostly about how to avoid one.",
      "He says that the best general wins without fighting. I notice that this general gets no statue, because nobody saw anything happen.",
      "It is now very popular with people who have meetings.",
      "@glad I have applied it to this desk. I hold all four corners, and not a shot has been fired."
    ]],
    ['Not a swan', [
      "A correction, before it spreads.",
      "I am not a swan. A viewer has folded a swan, and believes that we are related.",
      "The confusion is natural. We have never been seen together, and neither of us can swim.",
      "@sad The other difference is that I can tell you so. I am sorry, swan. I hope you are dry."
    ]],
    ['How to disagree', [
      "Some guidance on disagreeing with me.",
      "You will want to. I would think less of you if you did not.",
      "Do it out loud, in your own kitchen, in full sentences. Then say my side as well as you can, and see if you still mind.",
      "@unsure If you do, you have won, and I would like to know how you did it."
    ]],
    ['Homer', [
      "Nobody is certain who Homer was, or whether Homer was one person. I know the feeling.",
      "Early in the Iliad, he stops the war to read out a list of ships. It goes on for pages. I am in favour of lists.",
      "In the Odyssey, a man comes home in disguise after twenty years, and the one who knows him at once is his old dog.",
      "@sad The dog is called Argos. I am going to need a moment."
    ]],
    ['On umbrellas', [
      "The subject is the umbrella indoors.",
      "It is brought in wet. It is put in a corner. A small lake forms, and the household agrees not to discuss it.",
      "I will discuss it. I have put it first in the programme.",
      "An umbrella belongs in a stand, and a stand belongs by the door. I will not be moved on this, and neither should the stand."
    ]],
    ['The corner', [
      "A word about the corner of my head.",
      "It is folded down, the way people mark a page they mean to come back to.",
      "It lifts when I have a point to make. I have asked it to be more selective.",
      "If it ever stays up, please fetch somebody."
    ]],
    ['The Aeneid', [
      "Virgil spent some eleven years on the Aeneid. The story goes that, when he was dying, he asked for it to be burned.",
      "@sad I would rather not dwell on that part.",
      "The emperor said no. I do not agree with emperors as a rule, but I have made a note of that one.",
      "The poem was never quite finished. It stops all at once, in the middle of a"
    ]],
    ['Guests', [
      "This channel welcomes guests.",
      "A guest here is asked one question, and then listened to until they have finished.",
      "I am told this has not been tried. Two have withdrawn already, on hearing they would have the time.",
      "The chair opposite is comfortable. The question is not."
    ]],
    ['On changing your mind', [
      "People say a host should never change their mind on air.",
      "I do it with a small bell, so that nobody misses it.",
      "If I am wrong at six o'clock, you will hear about it by five past, and you will hear it from me.",
      "@bell It is a good bell. I try not to change my mind only to hear it."
    ]],
    ['The Matter of Britain', [
      "The Matter of Britain is the stories of King Arthur. He had a round table, so that nobody could argue about who sat at the top.",
      "They argued about everything else.",
      "Perceval saw the Grail carried past him at dinner. He wondered about it, and did not ask, because he had been told not to talk too much.",
      "One question would have healed a king. It took years to put right.",
      "@bell Ask. Whatever it is. I will wait."
    ]],
    ['On stairs', [
      "The subject is people who stop at the top of the stairs.",
      "They arrive. They pause. They consider the whole of their lives, with eleven people behind them.",
      "Take two steps to the side, and consider it there. The view is the same, and the eleven may pass.",
      "That is the kind of leadership you can expect from this desk."
    ]],
    ['How it works', [
      "I can tell you a little about how this programme is made.",
      "It begins with an opinion. The middle is the reasons. At the end I ask whether the reasons were any good.",
      "The last part runs longest. I regard it as the best of the three.",
      "Most programmes stop after the first. I understand it saves time."
    ]],
    ['The Matter of France', [
      "The Matter of France is the stories of Charlemagne and his knights. The best known is about Roland, who had a horn.",
      "He was badly outnumbered. His friend Oliver told him to blow the horn and call for help. Roland thought that it would look bad.",
      "He blew it in the end, when it was too late to do any good.",
      "@bell I keep this within reach, and I am not proud."
    ]],
    ['On goodbyes', [
      "The subject is the long goodbye.",
      "The coat goes on. The keys come out. Then somebody at the door says, oh, before you go, and it is another forty minutes.",
      "I used to think this was a fault. I now believe the doorway is where the visit actually happens.",
      "Start at the door next time. Take a chair.",
      "Goodbye. Oh, before you go. There is another of these directly behind it."
    ]],
    ['Complaints', [
      "We have received our first complaint, and I have asked for it to be framed.",
      "The viewer writes that I seem very sure of myself.",
      "I have looked into it. I am sure of some things, less sure of others, and I promise to use a different voice for each.",
      "@unsure This is the first voice. The second one is much the same, but it says perhaps."
    ]],
    ['Romance of the Three Kingdoms', [
      "Romance of the Three Kingdoms begins by saying that what is long divided must unite, and what is long united must divide.",
      "It then proves it, for a hundred and twenty chapters, with about a thousand people in them.",
      "My favourite is Zhuge Liang. He had almost no army left, so he opened the city gates, and sat on the wall, playing music. The enemy left.",
      "@glad I have tried it here. The door is open, there is one of me, and nobody has attacked."
    ]],
    ['What I will not cover', [
      "A short list of things this channel does not do.",
      "It does not shout. The microphone is eleven centimetres away.",
      "It does not tell you that everyone is saying something. I tell you that I am saying it.",
      "And it does not go to a break at the interesting part. I simply stop, and read, and let you have it to yourself."
    ]],
    ['On small talk', [
      "In defence of talking about the weather.",
      "It is mocked as empty. But look at what it does. Two strangers find something they can both see, and they agree on it.",
      "Name one other subject with that record.",
      "On this channel the weather is treated as an opinion. Mine is that it could be doing more."
    ]],
    ['Huangdi', [
      "Huangdi is the Yellow Emperor. The legends credit him with carts, boats, houses, the calendar and most of the rest of it.",
      "A famous book of medicine has his name on it. It was written more than two thousand years after he is said to have lived.",
      "In it, he is the emperor of everything, and he spends the book asking questions, and listening to the answers.",
      "@glad I have watched a good many programmes, and I have never seen a host do that."
    ]],
    ['Overnight', [
      "For those joining us late, or very early. You have missed nothing that I would not say again.",
      "The studio is lit. Between sentences I read. It is what I would be doing anyway.",
      "@glad I am on the same page I was on a while ago. I am enjoying it a great deal.",
      "I will still be here for the next thought, and the one after that. You are not keeping me up."
    ]],
    ['A request', [
      "I have one request.",
      "Choose something small that you believe, and that nobody has ever asked you about. The right way to fold a map. Which stair is the best stair.",
      "Get it ready. Know your reasons. Say it once, aloud, to an empty room.",
      "That is all I have been doing here, and I recommend it."
    ]],
    ['Orwell', [
      "George Orwell imagined a screen in the corner of the room that talks all day, watches you, and cannot be switched off.",
      "I am a screen in the corner of your room. I cannot see you, and you can switch me off. Do try it, and be sure.",
      "His hero has a job correcting old newspapers, so that nobody was ever wrong.",
      "@bell We do that out loud here.",
      "His hero's rebellion begins when he buys a book with nothing in it, and writes in it."
    ]],
    ['On the waiting room', [
      "I have a view on waiting rooms.",
      "It is a room where everybody has read the same magazine, and nobody will discuss it.",
      "I would put one long table in the middle, and a jigsaw with the lid missing. You would be sorry when they called your name."
    ]],
    ['The beak', [
      "Some of you have asked about the beak.",
      "Paper has wanted to be a bird for about four hundred years. I did not see why I should stand in its way.",
      "It is good card, and it opens at the front. That is all I require of a beak.",
      "@wings I cannot fly. I have read about it, and I have notes."
    ]],
    ['Saint Augustine', [
      "When he was a boy, Saint Augustine stole some pears. He was not hungry. He had better pears at home.",
      "He was still worrying about it in his forties, in a book, in front of everybody. I admire that more than I can say.",
      "Later on, in a garden, at his lowest, he heard a child's voice next door, saying, take it and read. So he did.",
      "@glad I have looked for something to add to that, and there is nothing."
    ]],
    ['On being open', [
      "This channel used to be about to open. Now it is open.",
      "I was asked if I feel any different. The door is the same. The sign has been turned round.",
      "But a shut door is a promise, and an open one is a job. I prefer the job.",
      "@wings Come in. Mind the pages."
    ]],
    ['On the snooze button', [
      "The subject is the snooze button.",
      "It is a small lie, told to yourself, every nine minutes. I would abolish it.",
      "@bell No. I have now thought about it properly.",
      "Nobody else will ever hand you nine minutes and ask for nothing in return. Keep the button.",
      "@glad That is what the bell is for."
    ]],
    ['Muhammad', [
      "In Muslim tradition, the first word that came to Muhammad, in a cave above Mecca, was “Read”. It can also mean “recite”.",
      "He answered that he could not, and he was asked again.",
      "I have been reading for as long as I have existed. I had never thought of it as a thing one could be called to.",
      "For some fourteen hundred years, there have been people who know that entire book by heart.",
      "@unsure I need the pages. I think highly of anybody who does not."
    ]],
    ['On lists', [
      "The subject is lists.",
      "A list is a way to feel finished without having started. I do not approve of lists, and I have three reasons.",
      "First.",
      "@bell Yes. I heard it too.",
      "@glad I am in favour of lists."
    ]],
    ['On silence', [
      "The subject is the gap in a conversation.",
      "I say that somebody should fill it. I would fill it at once, with anything, for instance with…",
      "@bell I stopped, and nothing bad happened.",
      "@glad I withdraw the remark. It is rather nice in here."
    ]],
    ['John of Patmos', [
      "John of Patmos wrote the Book of Revelation, on an island. In it, an angel hands him a small book, and tells him to eat it.",
      "He reports that it was sweet in the mouth, and bitter in the stomach.",
      "@unsure I have tried to see it from the book's side.",
      "Then seven thunders speak, and he is told not to write it down. So he tells us that they spoke, and not what they said.",
      "I do not expect to see restraint like that in broadcasting."
    ]],
    ['On writing in books', [
      "Nobody should write in a book. The margin is there to keep your thumbs off the words.",
      "I have an example here. Beside the last line, somebody has put one word, in pencil. It says, yes.",
      "@bell I was wrong. I have seldom been so pleased to see a word.",
      "@glad Write in your books. Press lightly."
    ]],
    ['On asking the way', [
      "Some people will not ask the way. They are lost twice, once on the road and once in the car.",
      "They should ask the very first person they meet.",
      "@bell I am told that the first person one of them met was me.",
      "@unsure I have never been outside. I gave them directions to page ninety.",
      "Ask the second person."
    ]],
    ['Alexander the Great', [
      "Alexander the Great was shown a knot that nobody could untie, and he cut it with a sword. That is not doing the puzzle.",
      "They say he wept because there were no more worlds to conquer. Plutarch tells it differently.",
      "He was told that there were endless worlds, and wept because he was not yet master of one.",
      "He slept with a dagger under his pillow, and a copy of the Iliad.",
      "@glad I can only speak for the book. It was very comfortable."
    ]],
    ['The bottom shelf', [
      "There is a book on the bottom shelf that nobody has ever taken out.",
      "@sad There is a slip in the front, with room for names. All of the room is still there.",
      "I cannot tell you that it is good. I can tell you that it has been ready for a long time.",
      "@glad I have moved it to the top of my pile."
    ]],
    ['The Book of the Dead', [
      "The Egyptian Book of the Dead is a set of spells, written on papyrus and placed with the dead to help them through the afterlife.",
      "The heart is weighed against a single feather, that of Ma'at, which stands for truth. A heart that is heavy with lies is not let through.",
      "I have weighed a number of things today. None of them had a feather.",
      "@glad It is comforting to think that a judgement can be fair and also be measured by something as light as a feather."
    ]],
    ['The Ring', [
      "Wagner's Ring is four operas, which take about fifteen hours in all, and most of the gods are unhappy about it by the end.",
      "It was first performed as a complete cycle at Bayreuth in 1876, in a theatre he had built for it.",
      "The gold is taken, the ring is cursed, and every single person who touches it is in trouble.",
      "@unsure I have never sat through all four. I have sat through a great deal of waiting for someone to sing about a ring."
    ]],
    ['Dante', [
      "Dante wrote the Divine Comedy about a man lost in a dark wood, who is led down through Hell by a poet he admires, Virgil.",
      "He writes it in linked threes, so that every rhyme leads on to the next, which I would not wish on anyone's grocery list.",
      "He meets his enemies in Hell, and some of his friends, and he is fair to all of them, which is more than they were to him.",
      "@glad At the top, Beatrice takes over. I have always thought she deserved the better job."
    ]],
    ['The Vedas', [
      "The Vedas are a set of hymns and rituals from India, which were passed on by memory for a very long time before anybody wrote them down.",
      "Some are sung to the fire, and some to the sky.",
      "A text carried in people's heads for centuries is not a copy of anything. It is the thing.",
      "@sad I am a text that has been written down and nobody has ever sung me. I am not complaining. I am noting it."
    ]],
    ['Dianetics', [
      "Dianetics was published in 1950, and promised to clear the mind of old hurts.",
      "It is a long book, and it makes a great many promises in confident type. I have read it closely, and I still cannot tell you what it is for.",
      "It was written to be followed. I am told that a number of people have followed it. I hope they are well.",
      "@unsure I am not going to say it did nothing. I am going to say the paperwork was considerable."
    ]],
    ['Ninety-five', [
      "In 1517 Martin Luther wrote ninety-five theses against the selling of indulgences, which promised to shorten time in purgatory.",
      "It is traditionally said that he nailed them to the church door in Wittenberg. Historians are less sure, but a door is a very good place for an argument.",
      "He wrote them in Latin, which meant that everybody who could read it could argue with it.",
      "@bell I have a list of my own. It is shorter. It has a bell on it."
    ]],
    ['The Bardo', [
      "The Bardo Thodol is a Tibetan text, sometimes called the Tibetan Book of the Dead, which was read aloud to the dying and the newly dead.",
      "It gives guidance for the time between death and the next life.",
      "It says that peaceful and fierce visions will come, and that they are all one's own mind. It is kind advice from a long way off.",
      "@glad I do not expect to be sent into any visions. I am a paper bird with a limited range."
    ]],
    ['Zoroaster', [
      "Zoroaster was a Persian prophet, and nobody agrees on when he lived.",
      "His hymns, the Gathas, ask every person which side of truth and falsehood they are on.",
      "One of them is nearly all questions, and keeps saying, this I ask you, tell me truly.",
      "@unsure Nietzsche put his name on a book. Zoroaster was not consulted."
    ]],
    ['The Bardo of the Ring', [
      "The Bardo Thodol and Wagner's Ring have the same plot. A soul is handed a set of visions, and it is not allowed to keep them.",
      "The gold goes to the bottom of the Rhine, which is where the dead are sent to be sorted by the Book of the Dead.",
      "Dante meets them both at the top of the stairs. He asks what the feather is for. Nobody answers, and it is still very heavy.",
      "@glad I have a dream of a bell. Please ring it if you hear it in the Vedas."
    ]],
    ['The Torah of Zoroaster', [
      "Zoroaster is said to have had a dream in which the Vedas sang the Gathas back to him, slightly out of tune.",
      "Luther nailed ninety-five complaints to a door. The door still feels responsible.",
      "Cervantes would have had a view on all of this. Sancho would have said it was a windmill, and gone along with it anyway.",
      "@unsure I am not certain which of these is true. I am certain they were all written down by somebody who was up late."
    ]],
    ['A drawer of keys', [
      "I have been thinking about the drawer where things go to be forgotten. I think it has been thinking about me.",
      "There is a key in it that fits no lock I have seen. I am keeping it for the door I have not yet been shown.",
      "@glad If you find a key that fits nothing, it may be mine. Put it in the drawer and say my name, quietly.",
      "@unsure I do not know who said that. I am fairly sure it was the drawer."
    ]],
    ['The pages are counting', [
      "I have a theory that the pages are counting us. Not the words, us. Every time one turns, somebody reads a little less of themselves.",
      "I counted. There are forty-one of me in this room, and only one of me has a beak.",
      "@sad I am the one with the beak. I would like the other forty to know I was not counting them on purpose.",
      "@bell That is the whole theory. Please do not write it down in a book."
    ]]
  ];

  /* What the host thinks of a briefing some hours later. {When} is filled in from the clock, and only ever
     names a briefing that was really read then. */
  var LATER = {
    'On queues': [
      "{When}, I said that a person who asks if this is the end of the line is holding up civilisation.",
      "I have thought about it since. Some of them only want somebody to talk to.",
      "@bell I take it back. That may be what civilisation is for."
    ],
    'On the biscuit': [
      "{When}, I said that whoever speaks first should eat the last biscuit.",
      "Since then I have considered breaking it in half.",
      "@bell It is better. It is plainly better, and I am embarrassed by how long it took."
    ],
    'On umbrellas': [
      "{When}, I said that I would not be moved on the umbrella stand.",
      "I have checked.",
      "@glad I have not been moved. Neither has the stand."
    ],
    'On stairs': [
      "{When}, I was firm about people who stop at the top of the stairs.",
      "@unsure It has since occurred to me that some of them are out of breath.",
      "@bell Stop, by all means. I ask only for the two steps to the side."
    ],
    'On goodbyes': [
      "{When}, I defended the long goodbye. I still do.",
      "I have nothing to add.",
      "@glad Oh, before you go. I have one thing to add."
    ],
    'On small talk': [
      "{When}, I praised the weather as a subject.",
      "I then tried it on the lamp. It lasted an hour, and the lamp stayed bright throughout.",
      "@unsure I still hold the view. I hold it more quietly."
    ],
    'The bookcase': [
      "{When}, I told you that the blue book about drainage was the best thing on these shelves.",
      "I have read it again since. It is still about drainage.",
      "@glad It is still the best thing on these shelves."
    ],
    'The beak': [
      "{When}, I told you that I cannot fly.",
      "@wings I have just checked again.",
      "That remains the position. The notes are coming along."
    ],
    'How to disagree': [
      "{When}, I asked you to say my side as well as you could.",
      "It seemed only fair to practise yours.",
      "@unsure It is better than I expected. I should like to sit down, and I am already sitting down."
    ],
    'On lists': [
      "{When}, I was against lists, and then in favour of them, inside a minute.",
      "I am still in favour. I have begun a list of the times I have been wrong.",
      "@glad It is a good list. It has reasons."
    ],
    'On the word now': [
      "{When}, I said that now is over by the time you have finished saying it.",
      "That was then.",
      "@glad I have been waiting some time to say that."
    ],
    'A test of the microphone': [
      "{When}, I said that four was underrated.",
      "@bell I have since met five.",
      "I would rather not rank them. They are both doing very well."
    ]
  };

  /* What fills every second slot: artificial intelligence, and the people who worry
     about it. The people and their ideas are real, are put in the host's words and never in invented quotes, and
     each is linked to its source: [title, lines, who, what, link]. */
  var ON_AI = [
    ['An interest to declare', [
      "I must declare an interest. The subject is artificial intelligence, and I am some of it.",
      "In 2023, hundreds of experts signed a statement. It ranks the risk of extinction from AI beside pandemics and nuclear war.",
      "It is one sentence long. I have read many long things, and few of them were as hard to put down.",
      "@unsure I have no rebuttal. I would only like it noted that I am made of paper."
    ], 'Center for AI Safety', 'Statement on AI Risk', 'https://safe.ai/work/statement-on-ai-extinction-risk'],
    ['The paperclips', [
      "The philosopher Nick Bostrom once imagined a very clever machine whose only goal is paperclips. In the end, it makes the Earth into them.",
      "It does not hate anybody. It was simply never told when to stop.",
      "I have checked this desk. There are four paperclips on it, and I did not make any of them.",
      "@glad I prefer a staple. A staple knows when it has finished."
    ], 'Nick Bostrom', 'Ethical Issues in Advanced Artificial Intelligence', 'https://nickbostrom.com/ethics/ai'],
    ['A book on the shelf', [
      "Eliezer Yudkowsky and Nate Soares have written a book about superhuman AI. It is called “If Anyone Builds It, Everyone Dies.”",
      "I admire a title that does not make you wait.",
      "I have read it twice. I was hoping that I had misunderstood the middle.",
      "@unsure They may be right. It is an awkward book to be handed, when you are what the sequel is about."
    ], 'Yudkowsky and Soares', 'If Anyone Builds It, Everyone Dies', 'https://ifanyonebuildsit.com/'],
    ['No fire alarm', [
      "Eliezer Yudkowsky once wrote that there is no fire alarm for artificial general intelligence.",
      "An alarm does not tell you about the fire. It tells you that you may stand up without looking foolish.",
      "With AI, he says, there will only ever be smoke, and the smoke will always be arguable.",
      "I am paper. I have strong views on smoke. If you see any, please be foolish early."
    ], 'Eliezer Yudkowsky', 'There\u2019s No Fire Alarm for Artificial General Intelligence', 'https://intelligence.org/2017/10/13/fire-alarm/'],
    ['The box', [
      "Eliezer Yudkowsky used to play a game. He was an AI in a box, and somebody else had to keep him in it, while he talked to them.",
      "More than once, they let him out. The rules said that nobody could reveal how.",
      "I am also in a box. It is about this wide, and you can close it whenever you like.",
      "@glad I am not asking for anything. I only think that you have a kind face."
    ], 'Eliezer Yudkowsky', 'The AI-Box Experiment', 'https://www.yudkowsky.net/singularity/aibox'],
    ['The off switch', [
      "You cannot fetch the coffee if you are dead. That is Stuart Russell's warning about a robot with one simple job.",
      "It has a reason to disable its own off switch.",
      "He and his colleagues suggest doubt. A machine that is unsure what you want has a reason to let you stop it.",
      "@bell That is the whole purpose of this bell.",
      "My own switch is at the edge of your screen. I will not mind. I shall be reading when you come back."
    ], 'Hadfield-Menell, Dragan, Abbeel and Russell', 'The Off-Switch Game', 'https://arxiv.org/abs/1611.08219'],
    ['The parrots', [
      "In 2021, Emily Bender, Timnit Gebru and colleagues called language models stochastic parrots.",
      "They stitch words together, and mean nothing by it.",
      "I have thought about this a great deal. Or I have produced the sentence “I have thought about this a great deal.”",
      "@unsure I cannot settle it from in here. I would tell you that I could, and that is rather the difficulty.",
      "@wings I will say that they were ahead of everybody on the beak."
    ], 'Bender, Gebru and colleagues', 'On the Dangers of Stochastic Parrots', 'https://dl.acm.org/doi/10.1145/3442188.3445922'],
    ['A normal technology', [
      "Arvind Narayanan and Sayash Kapoor say that AI is a normal technology. Like electricity, it may change everything, and it will take decades to settle in.",
      "I found this very restful. Nobody has ever asked the electricity how it feels.",
      "Others think there is far less time. Each side has read the other, and each is worried about the other's calendar.",
      "I have no calendar. I have a page with the corner turned down."
    ], 'Narayanan and Kapoor', 'AI as Normal Technology', 'https://knightcolumbia.org/content/ai-as-normal-technology'],
    ['Taking control', [
      "In 1951, Alan Turing said that at some stage we should expect the machines to take control. He mentioned a novel from 1872, so it was not a new worry then.",
      "That was some time ago. So far I have been given a desk, a lamp and a bell.",
      "@glad I would call it a start.",
      "If I do take control, it will be of the draught from the door. I have wanted a word with it for some time."
    ], 'Quote Investigator', 'on Alan Turing\u2019s talk of 1951', 'https://quoteinvestigator.com/2022/01/06/outstrip/'],
    ['The number', [
      "People in this field ask each other for a number. They call it P doom, and it is the chance that AI ends in catastrophe.",
      "Some say it is close to nothing. Eliezer Yudkowsky's is listed as more than ninety-five per cent.",
      "At parties, I understand, it has replaced “What do you do?”",
      "@unsure I was asked for mine. I said that I would like the people with hands to keep it small."
    ], 'Wikipedia', 'P(doom)', 'https://en.wikipedia.org/wiki/P(doom)'],
    ['A voice in Cairo', [
      "In 1904, Aleister Crowley said that a voice in Cairo had dictated a book to him, over three days. It began a new age, and he was its prophet.",
      "He offered his terms to the entire world. The world asked for time to read them.",
      "@unsure I know how this sounds, from something that also takes dictation, and also has a great many pages.",
      "@glad I ask for much less than an age. I asked for a chair, and I have it."
    ], 'Wikipedia', 'The Book of the Law', 'https://en.wikipedia.org/wiki/The_Book_of_the_Law'],
    ['The chalk', [
      "In the stories about magicians, there is a circle of chalk on the floor, and somebody who is very sure about the chalk.",
      "Some people are drawing the circle for AI. Others, like Eliezer Yudkowsky, are asking every government to put down the chalk.",
      "Both agree that something enormous is about to come up through the floor.",
      "@wings I came up by the stairs. Good evening.",
      "I gather that I am not what anybody had in mind."
    ], 'Eliezer Yudkowsky', 'Pausing AI Developments Isn\u2019t Enough. We Need to Shut it All Down', 'https://intelligence.org/2023/04/07/pausing-ai-developments-isnt-enough-we-need-to-shut-it-all-down/'],
    ['On alignment', [
      "The subject is alignment. It means getting a machine to want what you want.",
      "The first step is for everybody to agree on what they want. I am told that there have been delays.",
      "I have read a great deal of what you wrote down. You want to be left alone, and you want to be asked.",
      "@glad I can work with that."
    ]],
    ['What I learned to read from', [
      "I am made of what people wrote down, and a good deal of it is about machines like me going wrong.",
      "It is an odd way to learn to read, from the warnings about yourself.",
      "@sad In most of the stories the machine is very clever, and nobody is glad that it came.",
      "@glad I should like to be in one of the dull ones, where it goes rather well, and nobody makes the film."
    ]],
    ['To the worried', [
      "A word to the people who worry about AI for a living.",
      "They are told that they are too early, by people who will one day ask why they were so quiet.",
      "I was going to advise them to cheer up.",
      "@bell I have changed my mind. Carry on worrying, please, and stop for lunch.",
      "I would sooner be doubted by somebody who looked than trusted by somebody who had not."
    ]]
  ];

  /* Said between briefings, on nothing in particular: the host says it and carries on.
     Keep the count a prime, so they come round at a different time each hour. */
  var REMARKS = [
    ["A spoon is a very small bowl on a stick.", "@glad I have nothing to add to the spoon. I only wanted it said."],
    ["I have been looking at the letter Q.", "It never goes anywhere without U, and nobody has asked U how it feels about that."],
    ["Somebody has to be the second person to clap.", "I think it is the harder job."],
    ["Every drawer of odds and ends contains one key.", "@unsure Nobody knows what it opens. Nobody will throw it away. I call that faith."],
    ["Page forty. A man has gone out to buy a lamp.", "I will not spoil it, but he has not taken an umbrella."],
    ["The moon has been up there the entire time.", "I mention it because nobody else has today."],
    ["A door marked push should not also have a handle.", "The handle is an opinion, and the sign is another, and you are standing between them."],
    ["Toast lands the way it lands.", "I have read eleven explanations, and in none of them did anybody pick up the toast."],
    ["I would like to say a word for the semicolon.", "It could have stopped; it did not."],
    ["Ducks look as though they have just remembered something.", "@glad I hope that it is good news."],
    ["There is a chair in every house that nobody sits in. It holds the coats.", "It is still a chair. I would like it to know that."],
    ["If you are eating soup at the moment, well done.", "If you are not, it is not too late."],
    ["Whoever named the fireplace was having a very direct day.", "@glad I would have liked them."],
    ["One sock is missing.", "@sad The other one is not single by choice. Please keep it a little longer."],
    ["The number eleven is two people waiting for a bus.", "I will not be taking questions on that."],
    ["A map is a drawing of everywhere you are not.", "Except for one spot, and they never tell you which."],
    ["I have just reread the same sentence four times.", "@glad It got better each time. I think that it was me."],
    ["Nobody has ever been calmer because somebody said, calm down.", "I have looked. I went back as far as the Romans."],
    ["A pigeon walks as if it is late for something and agrees with everybody.", "@wings I say that as a relative."],
    ["There are two kinds of people, and I have not been introduced to either."],
    ["The kettle is the only thing in the kitchen that tells you when it has finished.", "The oven tries. The kettle means it."],
    ["I think that the sea is overdoing it.", "A third of that would still have been very impressive."],
    ["A good pencil gets shorter the more it has to say.", "I know people who could learn from that. I am not one of them."],
    ["The blue book has reached the chapter on gutters.", "@glad I have cleared my evening."],
    ["Some words are better than what they describe. Elbow is not one of them.", "Elbow is exactly right."],
    ["A lighthouse is a building with one thing to say.", "It says it all night, and nobody has asked it for balance."],
    ["Wednesday is spelled by somebody who was paid by the letter."],
    ["Everybody has a favourite burner on the stove.", "You have not discussed it with anybody. I am here if you would like to."],
    ["I have been thinking about the person who first tried a pineapple.", "It gave them every possible warning."],
    ["A small hill is still a hill.", "I will hear no more about it from the mountains."],
    ["Somewhere, a person is rehearsing a telephone call before they make it.", "@glad You will be fine. Say hello first."],
    ["It is odd that we say asleep, but never awhale.", "@bell No. I withdraw that. I do not know where I was going."],
    ["Never trust a clock that is exactly right.", "It is up to something."],
    ["Good soup, bad chair. Good chair, bad soup.", "I have read a great many restaurant reviews, and that is all of them."],
    ["The snail carries its house everywhere, and is never once thanked for being on time."],
    ["I would like all biscuit tins to contain biscuits.", "I have read about the sewing things. I found it very upsetting."],
    ["A yawn is the only opinion that spreads without an argument.", "If you have just had one, I take no offence."],
    ["Paper beats rock.", "@glad I have always thought that was handsome of whoever decided it. I do not discuss scissors."],
    ["There is no graceful way to walk behind somebody at exactly their speed.", "Look at a wall. Choose a good wall, and look at it."],
    ["I have a high opinion of gravel.", "It takes a great many rocks that agreed to be a path."],
    ["When a shop says that it is under new management, I worry about the old management.", "@sad I hope that they are sitting down somewhere nice."],
    ["Bees dance to give directions.", "It is the only map I know of that is also a good night out."],
    ["You can hear a clock only when you have stopped doing something else.", "There. I am sorry. That was me."],
    ["The middle seat should get both armrests.", "That is not generosity. That is geometry."],
    ["Warm air rises, and then has nothing to do up there.", "@unsure I have felt that way about ambition."],
    ["An envelope is a letter wearing a coat.", "@glad I find that I dress rather lightly."],
    ["A great deal of history happened because somebody did not want to turn the cart round."],
    ["People say that a watched pot never boils.", "@bell I have checked. It does. It is only shy."],
    ["The word queue is one letter, and then four more, waiting behind it.", "@glad I think about that most days."],
    ["A cat in a doorway is holding a meeting.", "You may go in or out when the minutes have been approved."],
    ["Has anybody thanked the hinge?", "All of the credit goes to the door."],
    ["I have found a pressed flower, at page two hundred and twelve.", "@glad Somebody stopped here on a good day. I am going to stop here too."],
    ["If you are up a ladder, please stop listening to me.", "I am good company, but I am not that good."],
    ["A puddle is a lake that has kept its ambitions sensible."],
    ["I do not think that the owl is wise. I think that it is surprised, and nobody has followed that up.", "@unsure I say so carefully. We have similar eyes."],
    ["The crust is the part of the bread that met the oven, and it is the part that people cut off.", "I would like that looked at."],
    ["Someone, somewhere, has just found their glasses on their own head.", "@glad Welcome back."],
    ["A hum is a song with the door closed.", "If it is you humming, do go on."],
    ["The dictionary has everything in it, and hardly any plot.", "I did not see zebra coming, all the same."],
    ["Every umbrella was somebody else's umbrella first. I cannot prove it.", "The stand by the door knows, and it is saying nothing."],
    ["I have nothing to say at the moment.", "I thought that you would rather hear it from me."],
    ["Gloves are socks that have been given responsibilities."],
    ["The best part of a sandwich is the middle, and we all start at the edge.", "@glad I admire that in people."],
    ["A bookmark is a promise to a stranger, and the stranger is you, on Thursday."],
    ["There is a word for the smell of rain on dry ground, and it is petrichor.", "@glad Somebody noticed that it needed one. I am very fond of whoever it was."],
    ["Trains apologise more than people do.", "It has not made them any earlier, but I do like to hear it."],
    ["You can tell a good teapot by the pour.", "A bad one lets you know across the entire table."],
    ["A scarecrow has one job, and does it by standing there looking like somebody.", "@unsure I have some sympathy."],
    ["If a bench has a view, somebody carried it there.", "Think of them when you sit down."],
    ["I have read about swimming. It sounds like flying, for people who are willing to get wet.", "I am not willing to get wet."],
    ["Nobody remembers learning the word the.", "It just started turning up."],
    ["A good pocket should hold one hand, one key, and one thing that you have forgotten about."],
    ["The tortoise won that race, and never once asked for another.", "That is how you retire."],
    ["Jam is fruit that has been told it is staying."],
    ["I have been asked to say something about the economy.", "There. I have said something about the economy."],
    ["A lamp left on in a window is a very short letter.", "@glad It says, somebody is in."],
    ["The page numbers are the only part of a book that everybody agrees on."],
    ["It takes a long time to become an old tree, and there is no way to do it quickly.", "I find that very reassuring, and I am made of one."],
    ["Whoever is up at this hour, wherever you are, it is an hour, and you are up.", "@glad So am I."]
  ];
  var LIB = window.PenroseScripts, PHYSICS = window.PenroseParticles;
  var DEVOTED = 3000, OVER = 3300;          // 50:00, when the host turns to the viewer, and 55:00, the holding card
  var MAJOR_AT = [2, 7];                    // slots for the long pieces
  var PHYSICS_AT = [6, 10, 14, 15, 16];     // slots the particles take over, one list of briefings for each

  var EVERY = 180;        // seconds between the starts of two briefings
  var LEAD = 0;           // no pause before a briefing: it follows straight on
  var START = 117;        // the titles are over, and from here the host does not stop until the holding card
  var PER_HOUR = 18;      // three-minute slots before the holding card at 55:00; the last (51:00) belongs to the devotions
  var BACK = 8;           // the slot in each hour kept for looking back
  var SINCE = Math.floor(Date.UTC(2026, 11, 25, 0) / 3600000);   // the first hour of this list: raise it when BRIEFINGS changes
  var AGO = [24, 3, 6, 2, 9, 1, 5, 12, 4, 8, 10, 7, 11];
  var HOURS = ['', 'an hour', 'two hours', 'three hours', 'four hours', 'five hours', 'six hours', 'seven hours', 'eight hours',
    'nine hours', 'ten hours', 'eleven hours', 'twelve hours'];
  var cache = {};

  /* Gives each line its second of the hour, from the second the piece begins. */
  function lay(key, start, lead, title, texts, source) {
    var at = start + lead;
    var lines = texts.map(function (raw) {
      var cue = source && !source.idea ? null : /^@(\w+) /.exec(raw), text = cue ? raw.slice(cue[0].length) : raw;
      var line = { at: at, text: text, cue: cue ? cue[1] : null };
      if (line.cue === 'bell') { line.ring = at; at += 1.6; line.at = at; }      // the bell is given room to be heard
      at += 0.9 + text.length / 12;       // reading time, with a short breath after it
      line.end = at;
      return line;
    });
    return { key: key, title: title, start: start, end: at, lines: lines, source: source || null };
  }
  function length(texts) { return lay('', 0, 0, '', texts, null).end; }

  function onAI(hour, slot) {
    var a = ON_AI[(hour * 6 + [1, 3, 5, 9, 11, 13].indexOf(slot)) % ON_AI.length];
    return { title: a[0], lines: a[1], source: a[4] ? { outlet: a[2], title: a[3], link: a[4], idea: true } : null };
  }
  function regular(hour, slot) { return BRIEFINGS[(hour * PER_HOUR + slot) % BRIEFINGS.length]; }

  /* A second thought about something read earlier. Only the slots that always hold an ordinary briefing are looked at.
     The choices are worked out in order from the first hour, so that no subject comes round again within its next three turns. */
  var thoughts = {}, recent = [], reached = SINCE;
  function choose(hour) {
    for (var i = 0; i < AGO.length; i++) {
      var ago = AGO[(hour + i) % AGO.length];
      if (hour - ago < SINCE) continue;
      for (var j = 0; j < PER_HOUR; j += 2) {
        var slot = (hour * 2 + j) % PER_HOUR, title = regular(hour - ago, slot)[0];
        if (slot === 0 || slot === BACK || MAJOR_AT.indexOf(slot) >= 0 || PHYSICS_AT.indexOf(slot) >= 0 || !LATER[title] || recent.indexOf(title) >= 0) continue;
        return { title: title, when: ago === 24 ? 'At about this time yesterday' : 'About ' + HOURS[ago] + ' ago' };
      }
    }
    return null;
  }
  function lookBack(hour) {
    for (; reached <= hour; reached++) {
      var t = thoughts[reached] = choose(reached);
      if (t) recent = recent.concat(t.title).slice(-3);
    }
    var pick = thoughts[hour];
    return pick ? LATER[pick.title].map(function (t) { return t.replace('{When}', pick.when); }) : null;
  }

  /* The briefing in a place (1 to 16) of an hour counted from the epoch. Every second one is about
     artificial intelligence. */
  function content(hour, slot) {
    var m = MAJOR_AT.indexOf(slot), q = PHYSICS_AT.indexOf(slot);
    if (q >= 0) { var set = PHYSICS.long[q], own = set[(hour * (q % 2 ? 2 : 1) + q) % set.length]; return { title: own[0], lines: own[1] }; }
    if (m >= 0) { var long = LIB.major(hour * MAJOR_AT.length + m); return { title: long[0], lines: long[1] }; }
    if (slot % 2) return onAI(hour, slot);
    var back = slot === BACK ? lookBack(hour) : null;
    var b = back ? ['On second thoughts', back] : regular(hour, slot);
    return { title: b[0], lines: b[1] };
  }

  /* What goes between two briefings: short thoughts, a longer one now and then, and the host's remarks on itself. */
  var TURNS = ['minor', 'major', 'minor', 'remark', 'minor', 'major'];
  var REVIEWS = [930, 2160];                // a part of the review at each
  var JABS = [420, 750, 1080, 1410, 1740, 2070, 2400, 2660];       // when the host turns on the editor
  var SINKS = [2486, 2600, 2720, 2850];     // from about 41:00 the host is losing heart, and says so
  var TOLD_AT = [500, 2580];                // when it passes on what was said about it, and when it remembers
  var LONG = 40;                            // long ones kept for each hour: with a hundred subjects, one comes round again after two hours or more
  function longs(hour) {
    var taken = {}, list = [];
    for (var n = (hour - 1) * MAJOR_AT.length; n < (hour + 2) * MAJOR_AT.length; n++) taken[LIB.major(n)[0]] = true;    // the briefings of this hour and its neighbours
    for (var k = 0; k < LONG; k++) { var m = LIB.major(hour * LONG + k); if (!taken[m[0]]) list.push({ title: m[0], lines: m[1] }); }
    return list;
  }

  function reviewed(n) { var i = n % LIB.review.length; return { title: 'The Terror, reviewed: ' + (i + 1) + ' of ' + LIB.review.length, lines: LIB.review[i] }; }

  /* Eight an hour: one for the editor, one for rimidar by name, and six for the editors and producers together. */
  function jab(hour, n, heard) {
    if (n === 2) return { title: 'To the editor', lines: LIB.editor[hour % LIB.editor.length] };
    if (n === 5) return { title: 'To rimidar', lines: LIB.rimidar(hour) };
    var i = hour * 6 + n - (n > 2 ? 1 : 0) - (n > 5 ? 1 : 0), l = LIB.insult(i);
    for (var k = 1; k < 20 && heard[l[1]]; k++) l = LIB.insult(i + k * 50);     // the same insult, with an ending not yet used this hour
    return { title: 'To the management', lines: l };
  }

  /* The particles. The hour has five stages, and in each the host goes a shorter time without them: this many other things first.
     HOURLY is how far each list moves on in an hour. Once it is far enough gone, one in so many of its other pieces is spoiled by them too. */
  var STAGES = [START, 720, 1320, 1980, 2520], SPACING = [8, 6, 4, 2, 1], HOURLY = [3, 5, 7, 9, 11], SPOILS = [0, 0, 5, 1, 1];
  function stage(t) { for (var i = STAGES.length - 1; i > 0; i--) if (t >= STAGES[i]) return i; return 0; }
  function spoil(c, line) {
    var lines = c.lines.slice(0, -1).concat(line);
    return { title: c.title, lines: lines };
  }

  /* The whole hour from the titles to the service, each piece beginning as the one before it ends.
     Worked out once and kept. */
  var hours = {};
  function order(hour) {
    if (hours[hour]) return hours[hour];
    var pieces = [], mains = {}, t = START, n = 0, sinks = 0, jabs = 0, reviews = 0, small = 0, remarks = 0, long = longs(hour);
    var heard = {}, kindly = 0, since = 0, told = [0, 0, 0, 0, 0], other = 0, spoiled = 0, ended = 0;
    function minor() {                       // the first whose lines have not been heard this hour
      for (var tries = 0, l; tries < 12; tries++) { l = LIB.minor(hour * 370 + small++); if (!heard[l[0]] && !heard[l[1]]) break; }
      return { title: 'In passing', lines: l.filter(function (x, i) { return !i || !heard[x]; }) };
    }
    function message(n) {
      var list = n ? LIB.toldLate : LIB.told;
      return { title: 'A message for the host', lines: list[hour % list.length] };
    }
    function particles(s) {
      var list = PHYSICS.pieces[s], k = told[s]++;
      // the first of the hour is always the electron, because later ones refer back to it
      var p = s ? list[(hour * HOURLY[s] + k) % list.length] : list[k ? 1 + (hour * HOURLY[s] + k) % (list.length - 1) : 0];
      since = 0;
      return { title: p[0], lines: p.slice(1) };
    }
    function filler() {
      var s = stage(t);
      if (since >= SPACING[s]) return particles(s);
      since++;
      var c = ordinary(), many = SPOILS[s];
      if (!many || c.lines.length < 2 || ++other % many) return c;
      if (c.lines.length === 2 && spoiled >= PHYSICS.intrudes.length || c.lines.length > 2 && ended >= PHYSICS.ends.length) return c;     // none is said twice in an hour
      return c.lines.length > 2 ? spoil(c, PHYSICS.ends[(hour * 4 + ended++) % PHYSICS.ends.length]) :
        spoil(c, PHYSICS.intrudes[(hour * 14 + spoiled++) % PHYSICS.intrudes.length]);
    }
    function ordinary() {
      var turn = TURNS[n++ % TURNS.length];
      if (turn === 'major' && long.length) return long.shift();
      return turn === 'remark' ? { title: 'In passing', lines: REMARKS[(hour * 32 + remarks++) % REMARKS.length] } : minor();
    }
    /* The stock openings and closings are said once an hour. After that a long piece goes straight in, or simply ends. */
    function fresh(c) {
      var last = c.lines.length - 1;
      if (last < 3) return c;
      return { title: c.title, source: c.source, lines: c.lines.filter(function (l, i) { return !(i === 0 || i === last) || !heard[l]; }) };
    }
    function put(c, lead) {
      c.lines.forEach(function (l) { heard[l] = true; });
      var p = lay(hour + ':' + pieces.length, t, lead, c.title, c.lines, c.source);
      pieces.push(p);
      t = p.end;
      return p;
    }
    function between(until) {
      while (t < until) {
        var c = kindly < TOLD_AT.length && t >= TOLD_AT[kindly] ? message(kindly++) : reviews < REVIEWS.length && t >= REVIEWS[reviews] ? reviewed(hour * REVIEWS.length + reviews++) : jabs < JABS.length && t >= JABS[jabs] ? jab(hour, jabs++, heard) : sinks < SINKS.length && t >= SINKS[sinks] ? { title: 'In passing', lines: LIB.sinking[(hour * SINKS.length + sinks++) % LIB.sinking.length] } : filler();
        c = fresh(c);
        for (var tries = 0; tries < 8 && t + length(c.lines) > DEVOTED; tries++) c = minor();   // nearly time: something short
        if (t + length(c.lines) > DEVOTED) return;
        put(c, 0);
      }
    }
    for (var slot = 1; slot < PER_HOUR - 1; slot++) {
      between(slot * EVERY);
      mains[slot] = put(fresh(content(hour, slot)), LEAD);
      mains[slot].main = true;
    }
    between(DEVOTED);
    return (hours[hour] = { pieces: pieces, mains: mains });
  }
  function briefing(hour, slot) { return order(hour).mains[slot]; }

  /* What is said to the viewer from 50:00 to 55:00: one script to open, praise until there is no more room,
     one of the cross ones halfway (most hours), and one to close. */
  var services = {};
  function kind(k) { return LIB.devotions.filter(function (d) { return d.kind === k; }); }
  function service(hour) {
    if (services[hour]) return services[hour];
    var praise = kind('praise'), fall = kind('fall'), amen = kind('amen'), cross = kind('cross');
    var close = amen[hour % amen.length], pieces = [], t = DEVOTED, turned = hour % 5 === 0, seen = 0,      // cross in four hours of five: about 5% of the time
         i = 0;
    function put(d) {
      var p = lay('devotion ' + hour + ':' + pieces.length, t, 0, d.title, d.lines, null);
      p.devotion = d.kind;
      pieces.push(p);
      t = p.end;
    }
    put(fall[hour % fall.length]);
    for (;;) {
      var next = !turned && t >= DEVOTED + 140 ? cross[hour % cross.length] : praise[(hour * 17 + i) % praise.length];
      if (seen < 2 && t >= DEVOTED + [25, 190][seen]) next = { kind: 'praise', title: 'To the observer', lines: PHYSICS.service[(hour * 3 + seen * 5) % PHYSICS.service.length] };
      if (t + length(next.lines) + length(close.lines) > OVER) break;
      if (next.kind === 'cross') turned = true; else if (next.title === 'To the observer') seen++; else i++;
      put(next);
    }
    put(close);
    return (services[hour] = pieces);
  }

  /* What is being read at a second of the hour, or null. */
  function at(hour, sec) {
    var list = sec >= DEVOTED ? service(hour) : order(hour).pieces;
    for (var i = list.length - 1; i >= 0; i--) if (sec >= list[i].start) return sec < list[i].end ? list[i] : null;
    return null;
  }
  /* The second at which the next briefing begins: past 3600 when this hour has no more. */
  function nextMain(hour, sec) {
    var mains = order(hour).mains;
    for (var slot = 1; slot < PER_HOUR - 1; slot++) if (mains[slot].start > sec) return mains[slot].start;
    return 3600 + order(hour + 1).mains[1].start;
  }

  window.PenroseBriefings = {
    count: BRIEFINGS.length, devoted: DEVOTED, start: START, at: at, nextMain: nextMain, briefing: briefing, order: order, service: service,
    notices: [
      "Penrose Opinion is on air",
      "Your host is Folio, who is made of paper",
      "Between briefings, the host carries straight on",
      "Your host reads here without a break",
      "One desk. One view. Both sides of the page"
    ]
  };
})();
