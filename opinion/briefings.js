/* The briefings. One is read every three minutes, chosen by the clock, so every device hears the same one.
   When hour.js holds a fresh news script, its segments take every second slot.
   KNN 24 talks about some of these (the pen, the air conditioning, the bell, the complaint), so keep them in step. */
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
      "This has been KNN Opinion, on both sides of the page."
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
      "I name no names. They know where they were standing.",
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
      "I have now said so on air. The author has waited a long time for that, and so has the drain."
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
      "I prefer a moment ago. You can get a good look at it, and it holds still."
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
      "The other difference is that you can hear me. I am sorry, Jamsyk. I hope you are warm."
    ]],
    ['How to disagree', [
      "Some guidance on disagreeing with me.",
      "You will want to. I would think less of you if you did not.",
      "Do it out loud, in your own kitchen, in full sentences. Then say my side as well as you can, and see if you still mind.",
      "If you do, you have won, and I would like to know how you did it."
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
      "It is a good bell. I try not to change my mind only to hear it."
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
      "This is the first voice. The second one is much the same, but it says perhaps."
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
      "I am on the same page I was on three minutes ago. I am enjoying it a great deal.",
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
      "I cannot fly. I have read about it, and I have notes."
    ]],
    ['On being open', [
      "This channel used to be about to open. Now it is open.",
      "I was asked if I feel any different. The door is the same. The sign has been turned round.",
      "But a shut door is a promise, and an open one is a job. I prefer the job.",
      "Come in. Mind the pages."
    ]]
  ];

  var EVERY = 180;        // seconds between the starts of two briefings
  var LEAD = 5;           // a page turned and two notes, then the first line
  var PER_HOUR = 18;      // 00:00 to 51:00; the holding card takes over at 55:00
  var cache = {};

  /* Gives each line its second of the hour. */
  function lay(key, slot, title, texts, source) {
    var at = slot * EVERY + LEAD;
    var lines = texts.map(function (text) {
      var line = { at: at, text: text };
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

  /* What is read in a slot (0 to 17) of an hour counted from the epoch. Every second slot is news when there is
     any. The choice is kept once made, so a script that arrives mid-briefing waits for the next one. */
  function briefing(hour, slot) {
    var key = hour + ':' + slot;
    if (cache[key]) return cache[key];
    var fresh = slot % 2 ? news(hour) : [];
    var s = fresh.length ? fresh[(slot >> 1) % fresh.length] : null;
    var b = BRIEFINGS[(hour * PER_HOUR + slot) % BRIEFINGS.length];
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
