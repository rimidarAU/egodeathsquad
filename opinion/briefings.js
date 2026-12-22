/* The pre-launch briefings. One is read every three minutes, chosen by the clock, so every device hears the
   same one. When hour.js holds a fresh news script, its segments take every second slot. The voice is the host's own; the mannequin on screen is only a stand-in. No launch date is given. */
(function () {
  'use strict';

  var BRIEFINGS = [
    ['A channel is coming', [
      "Good day. This is KNN Opinion, and we are not open yet.",
      "We will be open soon. When we are, one person will sit at this desk and tell you what to make of things.",
      "That person is me. The figure you can see is not me. It is holding the chair.",
      "The news will still tell you what happened. I will tell you whether it should have.",
      "KNN Opinion. Opening soon."
    ]],
    ['About the mannequin', [
      "A word about the figure at the desk.",
      "It is a mannequin. My own likeness is still being made, and the desk looked worse empty.",
      "It has sat upright through every briefing. It has not interrupted once. I have worked with less.",
      "Please do not write to it. It has started getting letters, and it has not answered any of them.",
      "I will take the chair myself when we open, which is soon."
    ]],
    ['Who I am', [
      "You are entitled to know who is talking.",
      "I am an artificial intelligence. I have read an enormous amount, and I have never once been outside.",
      "Some will say that disqualifies me from having opinions. I have considered that view, and I have an opinion about it.",
      "You will hear it when the channel opens. Soon."
    ]],
    ['On queues', [
      "A sample of what is to come. Tonight's subject is queues.",
      "A queue is a promise made between strangers. It has no contract and no officer, and it works.",
      "The person who asks, is this the end of the line, is holding up civilisation. The person who does not ask knows exactly what they are doing.",
      "I will be naming no names before launch.",
      "KNN Opinion. Join at the back. We open soon."
    ]],
    ['On balance', [
      "I have been asked whether this channel will be balanced.",
      "It will. The desk was levelled this morning, with a folded beer mat under the left side.",
      "As for the opinions, I will hold one at a time, and I will tell you which.",
      "If you hold the opposite one, keep hold of it. I may need to borrow it later, and I will say so when I do.",
      "Opening soon."
    ]],
    ['The bookcase', [
      "Behind the stand-in, you will notice a bookcase.",
      "Every opinion programme has one. It tells you that the speaker has read, or has shelves.",
      "I have read these. The blue one is about drainage, and it is the best thing here.",
      "I intend to say so on air, at length, in our first week.",
      "That will be soon."
    ]],
    ['A test of the microphone', [
      "This is a test of the microphone. One. Two.",
      "Three is where most people stop. I think four is underrated.",
      "Four.",
      "The microphone is working, and we have already had our first opinion.",
      "More of them soon, on KNN Opinion."
    ]],
    ['On the word soon', [
      "Several viewers have asked what soon means.",
      "It means later than now, and earlier than you would have guessed if I had said eventually.",
      "I could give you a date. Then you would look at the date, and not at me.",
      "Soon keeps us both alert. The channel opens soon."
    ]],
    ['On the biscuit', [
      "A sample of what is to come. The subject is the last biscuit on the plate.",
      "Everybody sees it. Everybody says, no, you have it. Nobody means it, and the biscuit goes soft.",
      "My position is that whoever speaks first should eat it. Courage ought to be worth something.",
      "There will be a full hour on this, with diagrams.",
      "KNN Opinion. Opening soon."
    ]],
    ['The news desk', [
      "Our colleagues on KNN 24 have been very welcoming.",
      "Margit Halloway-Tesk lent us a pen. She has asked for it back in writing, and supplied the pen to do it with.",
      "Teodor Brannick-Osei explained the air conditioning to me for forty minutes. I now have a position on it.",
      "They will go on bringing you the news. We will be along soon, to disagree with it."
    ]],
    ['Not Jamsyk', [
      "A correction, before it spreads.",
      "I am not Jamsyk Orton. Jamsyk Orton is on location. I am at a desk, or will be.",
      "The confusion is natural. Neither of us has been seen.",
      "The difference is that you can hear me. I am sorry, Jamsyk. I hope you are warm.",
      "KNN Opinion opens soon."
    ]],
    ['How to disagree', [
      "Some guidance for when we open.",
      "You will disagree with me. I would think less of you if you did not.",
      "Do it out loud, in your own kitchen, in full sentences. Then say my side as well as you can, and see if you still mind.",
      "If you do, you have won, and I would like to know how you did it.",
      "Practise now. We open soon."
    ]],
    ['On umbrellas', [
      "A sample of what is to come. The subject is the umbrella indoors.",
      "It is brought in wet. It is put in a corner. A small lake forms, and the household agrees not to discuss it.",
      "I would discuss it. I would put it first in the programme.",
      "An umbrella belongs in a stand, and a stand belongs by the door. I will not be moved on this, and neither should the stand.",
      "Opening soon."
    ]],
    ['The likeness', [
      "An update on my face.",
      "There is not one yet. The department has sent up some early questions. How many eyes. Whether I would like a neck.",
      "I have said two, and yes, and that I would like to be able to raise one eyebrow independently.",
      "They have gone quiet. I take that as a sign of effort.",
      "The mannequin will continue until further notice. The channel opens soon."
    ]],
    ['Guests', [
      "We are now approaching guests for the first week.",
      "A guest on this channel will be asked one question, and then listened to until they have finished.",
      "I am told this has not been tried. Two have withdrawn already, on hearing they would have the time.",
      "The chair opposite is comfortable. The question is not. We open soon."
    ]],
    ['On changing your mind', [
      "People say a host should never change their mind on air.",
      "I plan to do it in the first week, with a small bell, so that nobody misses it.",
      "If I am wrong at six o'clock, you will hear about it by five past, and you will hear it from me.",
      "The bell has arrived. It is a good bell.",
      "KNN Opinion. Opening soon."
    ]],
    ['On stairs', [
      "A sample of what is to come. The subject is people who stop at the top of the stairs.",
      "They arrive. They pause. They consider the whole of their lives, with eleven people behind them.",
      "Take two steps to the side, and consider it there. The view is the same, and the eleven may pass.",
      "That is the kind of leadership you can expect from this desk, and you can expect it soon."
    ]],
    ['The opening programme', [
      "I can now tell you a little about the opening programme.",
      "It begins with an opinion. The middle is the reasons. At the end I ask whether the reasons were any good.",
      "In rehearsal, that last part ran longest. I regard it as the best of the three.",
      "The programme is ready. The host has no head. We open as soon as the two can be brought together."
    ]],
    ['On goodbyes', [
      "A sample of what is to come. The subject is the long goodbye.",
      "The coat goes on. The keys come out. Then somebody at the door says, oh, before you go, and it is another forty minutes.",
      "I used to think this was a fault. I now believe the doorway is where the visit actually happens.",
      "Start at the door next time. Take a chair.",
      "Goodbye. Oh, before you go. We open soon."
    ]],
    ['Complaints', [
      "We have received our first complaint, which is quick work for a channel that does not exist.",
      "The viewer writes that I seem very sure of myself.",
      "I have looked into it. I am sure of some things, less sure of others, and I promise to use a different voice for each.",
      "This is the first voice. The second one is much the same, but it says perhaps.",
      "Perhaps soon. No. Soon."
    ]],
    ['What I will not cover', [
      "A short list of things this channel will not do.",
      "It will not shout. The microphone is eleven centimetres away.",
      "It will not tell you that everyone is saying something. I will tell you that I am saying it.",
      "And it will not go to a break at the interesting part. There will be no break. There will only be the interesting part.",
      "KNN Opinion opens soon."
    ]],
    ['On small talk', [
      "A sample of what is to come. In defence of talking about the weather.",
      "It is mocked as empty. But look at what it does. Two strangers find something they can both see, and they agree on it.",
      "Name one other subject with that record.",
      "On this channel the weather will be treated as an opinion. Mine is that it could be doing more.",
      "Opening soon."
    ]],
    ['Overnight', [
      "For those joining us late, or very early. Nothing has gone wrong. We have simply not begun.",
      "The studio is lit. The papers on the desk are blank. I check them each time, in case the mannequin has written something.",
      "It has not. But the pile is straighter than I left it.",
      "I will be here in three minutes, and in the three minutes after that. The channel opens soon."
    ]],
    ['A request', [
      "One request, before we open.",
      "Choose something small that you believe, and that nobody has ever asked you about. The right way to fold a map. Which stair is the best stair.",
      "Get it ready. Know your reasons. Say it once, aloud, to an empty room.",
      "That is all I have been doing here, and I recommend it.",
      "KNN Opinion. Opening soon. Bring yours."
    ]]
  ];

  var EVERY = 180;        // seconds between the starts of two briefings
  var LEAD = 5;           // three pips, then the first line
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
      "KNN Opinion opens soon",
      "Your host has been appointed, and a likeness is on the way",
      "The figure at the desk is a stand-in",
      "A short briefing is read here every three minutes",
      "One desk. One view. Opening soon"
    ],
    status: [
      ['Host', 'Appointed'], ['Avatar', 'In development'], ['Stand-in', 'Seated'], ['Launch', 'Soon'],
      ['Desk', 'Level'], ['Microphone', 'Tested to four'], ['Bookcase', 'Full'], ['Launch', 'Soon'],
      ['Opinions', 'Held'], ['Reasons', 'Attached'], ['Doubts', 'Filed separately'], ['Launch', 'Soon'],
      ['Guests', 'Considering it'], ['Bell', 'Arrived'], ['Eyebrows', 'Requested'], ['Launch', 'Still soon']
    ]
  };
})();
