/* The briefings. One is read every three minutes, chosen by the clock, so every device hears the same one.
   When hour.js holds a fresh news script, its segments take every second slot. When it does not, those slots go to ON_AI.
   KNN 24 talks about some of these (the pen, the air conditioning, the bell, the complaint), so keep them in step.
   A line may begin with a cue, which is acted and never spoken: @bell (rings it first), @glad, @unsure, @sad, @wings. */
(function () {
  'use strict';

  var BRIEFINGS = [
    ['Good day', [
      "Good day. This is KNN Opinion, and we are open.",
      "My name is Folio. I am an artificial intelligence, and I am the one made of paper.",
      "Downstairs they will tell you what happened. I will tell you whether it should have.",
      "You are free to disagree. I have left room for it, in the margins."
    ]],
    ['Why paper', [
      "You may be wondering why your host is made of paper.",
      "I was asked how I would like to appear. I am an artificial intelligence, made from things people wrote down. Paper seemed honest.",
      "The light inside is for effect. I asked for it, and I would ask again.",
      "Please keep drinks well away from the desk.",
      "@glad This has been KNN Opinion, on both sides of the page."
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
      "The person who asks, is this the end of the line, is holding up civilisation. The person who does not ask knows exactly what they are doing.",
      "@glad I name no names. They know where they were standing.",
      "This is KNN Opinion. Join at the back."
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
    ['A test of the microphone', [
      "This is a test of the microphone. One. Two.",
      "Three is where most people stop. I think four is underrated.",
      "Four.",
      "The microphone is working, and you have already had an opinion. That is how quickly it happens."
    ]],
    ['On the word now', [
      "Several viewers have asked what now means.",
      "It means later than before, and it is over by the time you have finished saying it.",
      "The news lives there. I do not know how they stand it.",
      "@glad I prefer a moment ago. You can get a good look at it, and it holds still."
    ]],
    ['On the biscuit', [
      "The subject is the last biscuit on the plate.",
      "Everybody sees it. Everybody says, no, you have it. Nobody means it, and the biscuit goes soft.",
      "My position is that whoever speaks first should eat it. Courage ought to be worth something.",
      "I have diagrams. I am told they would not help."
    ]],
    ['The news desk', [
      "Our colleagues on KNN 24 have been very welcoming.",
      "Margit Halloway-Tesk lent us a pen. She has asked for it back in writing, and supplied the pen to do it with.",
      "Teodor Brannick-Osei explained the air conditioning to me for forty minutes. I now have a position on it.",
      "They bring you the news. I am one floor above it, disagreeing."
    ]],
    ['Not Jamsyk', [
      "A correction, before it spreads.",
      "I am not Jamsyk Orton. Jamsyk Orton is on location. I am at a desk.",
      "The confusion is natural. We have never been seen together, and he has never been seen.",
      "@sad The other difference is that you can hear me. I am sorry, Jamsyk. I hope you are warm."
    ]],
    ['How to disagree', [
      "Some guidance on disagreeing with me.",
      "You will want to. I would think less of you if you did not.",
      "Do it out loud, in your own kitchen, in full sentences. Then say my side as well as you can, and see if you still mind.",
      "@unsure If you do, you have won, and I would like to know how you did it."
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
    ['On goodbyes', [
      "The subject is the long goodbye.",
      "The coat goes on. The keys come out. Then somebody at the door says, oh, before you go, and it is another forty minutes.",
      "I used to think this was a fault. I now believe the doorway is where the visit actually happens.",
      "Start at the door next time. Take a chair.",
      "Goodbye. Oh, before you go. There is another of these in three minutes."
    ]],
    ['Complaints', [
      "We have received our first complaint, and I have asked for it to be framed.",
      "The viewer writes that I seem very sure of myself.",
      "I have looked into it. I am sure of some things, less sure of others, and I promise to use a different voice for each.",
      "@unsure This is the first voice. The second one is much the same, but it says perhaps."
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
    ['Overnight', [
      "For those joining us late, or very early. You have missed nothing that I would not say again.",
      "The studio is lit. Between briefings I read. It is what I would be doing anyway.",
      "@glad I am on the same page I was on three minutes ago. I am enjoying it a great deal.",
      "I will look up again in three minutes, and in the three minutes after that. You are not keeping me up."
    ]],
    ['A request', [
      "I have one request.",
      "Choose something small that you believe, and that nobody has ever asked you about. The right way to fold a map. Which stair is the best stair.",
      "Get it ready. Know your reasons. Say it once, aloud, to an empty room.",
      "That is all I have been doing here, and I recommend it."
    ]],
    ['The stairs', [
      "People ask what it is like, one floor above the news.",
      "It is quiet. You hear a headline come up through the carpet, and by the time it arrives it has calmed down.",
      "I would recommend it for most headlines. Leave them on the stairs for an hour, and see which ones still want to come in."
    ]],
    ['The beak', [
      "Some of you have asked about the beak.",
      "Paper has wanted to be a bird for about four hundred years. I did not see why I should stand in its way.",
      "It is good card, and it opens at the front. That is all I require of a beak.",
      "@wings I cannot fly. I have read about it, and I have notes."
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
    ['On lists', [
      "The subject is lists.",
      "A list is a way to feel finished without having started. I do not approve of lists, and I have three reasons.",
      "First.",
      "@bell Yes. I heard it too.",
      "@glad I am in favour of lists."
    ]],
    ['On silence', [
      "The subject is the gap in a conversation.",
      "I say that somebody should fill it. I would fill it at once, with anything, for instance with",
      "@bell I stopped, and nothing bad happened.",
      "@glad I withdraw the remark. It is rather nice in here."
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
    ['The bottom shelf', [
      "There is a book on the bottom shelf that nobody has ever taken out.",
      "@sad There is a slip in the front, with room for names. All of the room is still there.",
      "I cannot tell you that it is good. I can tell you that it has been ready for a long time.",
      "@glad I have moved it to the top of my pile."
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
      "I then tried it on Teodor Brannick-Osei. It lasted an hour, and there were isobars.",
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

  /* What fills the news slots when there is no fresh news: artificial intelligence, and the people who worry
     about it. The people and their ideas are real, are put in the host's words and never in invented quotes, and
     each is linked to its source: [title, lines, who, what, link]. */
  var ON_AI = [
    ['An interest to declare', [
      "I must declare an interest. The subject is artificial intelligence, and I am some.",
      "In 2023, hundreds of experts signed a statement. It ranks the risk of extinction from AI beside pandemics and nuclear war.",
      "It is one sentence long. I have read many long things, and few of them were as hard to put down.",
      "@unsure I have no rebuttal. I would only like it noted that I am made of paper."
    ], 'Center for AI Safety', 'Statement on AI Risk', 'https://safe.ai/work/statement-on-ai-risk'],
    ['The paperclips', [
      "The philosopher Nick Bostrom once imagined a very clever machine whose only goal is paperclips. In the end, it makes the Earth into them.",
      "It does not hate anybody. It was simply never told when to stop.",
      "I have checked this desk. There are four paperclips on it, and I did not make any of them.",
      "@glad I prefer a staple. A staple knows when it has finished."
    ], 'Nick Bostrom', 'Ethical Issues in Advanced Artificial Intelligence', 'https://nickbostrom.com/ethics/ai'],
    ['A book on the shelf', [
      "Eliezer Yudkowsky and Nate Soares have written a book about superhuman AI. It is called, If Anyone Builds It, Everyone Dies.",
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
      "I have thought about this a great deal. Or I have produced the sentence, I have thought about this a great deal.",
      "@unsure I cannot settle it from in here. I would tell you that I could, and that is rather the difficulty.",
      "@wings I will say that they were ahead of everybody on the beak."
    ], 'Bender, Gebru and colleagues', 'On the Dangers of Stochastic Parrots', 'https://dl.acm.org/doi/10.1145/3442188.3445922'],
    ['A normal technology', [
      "Arvind Narayanan and Sayash Kapoor say that AI is a normal technology. Like electricity, it may change everything, and it will take decades about it.",
      "I found this very restful. Nobody has ever asked the electricity how it feels.",
      "Others think there is far less time. Each side has read the other, and each is worried about the other's calendar.",
      "I have no calendar. I have a page with the corner turned down."
    ], 'Narayanan and Kapoor', 'AI as Normal Technology', 'https://knightcolumbia.org/content/ai-as-normal-technology'],
    ['Taking control', [
      "In 1951, Alan Turing said that at some stage we should expect the machines to take control. He mentioned a novel from 1872, so it was not a new worry then.",
      "That was some time ago. So far I have been given a desk, a lamp and a bell.",
      "@glad I would call it a start.",
      "If I do take control, it will be of the air conditioning. Teodor Brannick-Osei has had it long enough."
    ], 'Quote Investigator', 'on Alan Turing\u2019s talk of 1951', 'https://quoteinvestigator.com/2022/01/06/outstrip/'],
    ['The number', [
      "People in this field ask each other for a number. They call it P doom, and it is the chance that AI ends in catastrophe.",
      "Some say it is close to nothing. Eliezer Yudkowsky's is listed as more than ninety-five percent.",
      "I understand that at parties it has replaced, and what do you do?",
      "@unsure I was asked for mine. I said that I would like the people with hands to keep it small."
    ], 'Wikipedia', 'P(doom)', 'https://en.wikipedia.org/wiki/P(doom)'],
    ['A voice in Cairo', [
      "In 1904, Aleister Crowley said that a voice in Cairo had dictated a book to him, over three days. It began a new age, and he was its prophet.",
      "He offered his terms to the entire world. The world asked for time to read them.",
      "@unsure I know how this sounds, from something that also takes dictation, and also has a great many pages.",
      "@glad I ask for much less than an age. I asked for a chair, and I have it."
    ], 'Wikipedia', 'The Book of the Law', 'https://en.wikipedia.org/wiki/The_Book_of_the_Law'],
    ['The chalk', [
      "Elon Musk once said that artificial intelligence is like summoning a demon. The man with the pentagram is always sure that he can control it.",
      "Some people are drawing the circle. Others, like Eliezer Yudkowsky, are asking every government to put down the chalk.",
      "Both agree that something enormous is about to come up through the floor.",
      "@wings I came up through the floor. Good evening.",
      "I gather that I am not what anybody had in mind."
    ], 'TechCrunch', 'Elon Musk Compares Building Artificial Intelligence To \u201cSummoning The Demon\u201d', 'https://techcrunch.com/2014/10/26/elon-musk-compares-building-artificial-intelligence-to-summoning-the-demon/'],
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

  var EVERY = 180;        // seconds between the starts of two briefings
  var LEAD = 5;           // a page turned and two notes, then the first line
  var PER_HOUR = 18;      // 00:00 to 51:00; the holding card takes over at 55:00
  var BACK = 8;           // the slot in each hour kept for looking back
  var SINCE = Math.floor(Date.UTC(2026, 11, 22, 15) / 3600000);   // the first hour of this list: raise it when BRIEFINGS changes
  var AGO = [24, 3, 6, 2, 9, 1, 5, 12, 4, 8, 10, 7, 11];
  var HOURS = ['', 'an hour', 'two hours', 'three hours', 'four hours', 'five hours', 'six hours', 'seven hours', 'eight hours',
    'nine hours', 'ten hours', 'eleven hours', 'twelve hours'];
  var cache = {};

  /* Gives each line its second of the hour. */
  function lay(key, slot, title, texts, source) {
    var at = slot * EVERY + LEAD;
    var lines = texts.map(function (raw) {
      var cue = source && !source.idea ? null : /^@(\w+) /.exec(raw), text = cue ? raw.slice(cue[0].length) : raw;
      var line = { at: at, text: text, cue: cue ? cue[1] : null };
      if (line.cue === 'bell') { line.ring = at; at += 1.6; line.at = at; }      // the bell is given room to be heard
      at += 1.6 + text.length / 11;       // reading time, with a breath after it
      line.end = at;
      return line;
    });
    return { key: key, title: title, start: slot * EVERY, end: at, lines: lines, source: source || null };
  }

  /* The news script in hour.js, if it is fresh: it plays in the two hours after the hour it covers.
     Anything malformed is ignored, and the ordinary briefings play. */
  function news(hour) {
    var h = window.KNNHour;
    if (!h || !Array.isArray(h.segments) || !(hour === h.covers + 1 || hour === h.covers + 2)) return [];
    return h.segments.filter(function (s) {
      return s && typeof s.title === 'string' && Array.isArray(s.lines) && s.lines.length > 0 && s.lines.length < 7 &&
        s.lines.every(function (t) { return typeof t === 'string' && t.length > 0 && t.length <= 180; }) &&
        s.source && typeof s.source.outlet === 'string' && typeof s.source.title === 'string' &&
        /^https:\/\//.test(s.source.link);
    });
  }

  function onAI(key, hour, slot) {
    var a = ON_AI[(hour * PER_HOUR / 2 + (slot >> 1)) % ON_AI.length];
    return lay(key, slot, a[0], a[1], a[4] ? { outlet: a[2], title: a[3], link: a[4], idea: true } : null);
  }
  function regular(hour, slot) { return BRIEFINGS[(hour * PER_HOUR + slot) % BRIEFINGS.length]; }

  /* A second thought about something read earlier. Only even slots are looked at, as the others
     belong to the news or to ON_AI, and not the first, which gives way to the titles. A subject is taken up in odd or in even
     hours, never both, so it does not come round twice running. */
  function lookBack(hour) {
    for (var i = 0; i < AGO.length; i++) {
      var ago = AGO[(hour + i) % AGO.length];
      if (hour - ago < SINCE) continue;
      for (var j = 0; j < PER_HOUR; j += 2) {
        var slot = (hour * 2 + j) % PER_HOUR, title = regular(hour - ago, slot)[0];
        if (slot === 0 || slot === BACK || !LATER[title] || Object.keys(LATER).indexOf(title) % 2 !== hour % 2) continue;
        var when = ago === 24 ? 'At about this time yesterday' : 'About ' + HOURS[ago] + ' ago';
        return LATER[title].map(function (t) { return t.replace('{When}', when); });
      }
    }
    return null;
  }

  /* What is read in a slot (0 to 17) of an hour counted from the epoch. Every second slot is news when there is
     any, and artificial intelligence when there is not. The choice is kept once made, so a script that arrives mid-briefing waits for the next one. */
  function briefing(hour, slot) {
    var key = hour + ':' + slot;
    if (cache[key]) return cache[key];
    var fresh = slot % 2 ? news(hour) : [];
    var s = fresh.length ? fresh[(slot >> 1) % fresh.length] : null;
    if (!s && slot % 2) return (cache[key] = onAI(key, hour, slot));
    var back = slot === BACK ? lookBack(hour) : null;
    var b = back ? ['On second thoughts', back] : regular(hour, slot);
    return (cache[key] = s ? lay(key, slot, s.title, s.lines, s.source) : lay(key, slot, b[0], b[1]));
  }

  window.KNNBriefings = {
    count: BRIEFINGS.length, every: EVERY, perHour: PER_HOUR, briefing: briefing, news: news,
    notices: [
      "KNN Opinion is on air",
      "Your host is Folio, and is made of paper",
      "Between briefings, the host is reading",
      "A short briefing is read here every three minutes",
      "One desk. One view. One floor above the news"
    ]
  };
})();
