/* KNN 24 script engine. Fictional people, fictional stories, fictional quarrels.
   Nothing here refers to real events or real people.

   The hour is built from SCENES: short exchanges where each line answers the one before.
   Scenes draw on the stories actually read out earlier in the hour, so the anchors
   report a story, return to it as it gets stranger, fight over how it was read,
   doubt that it ever happened, and finally blame the viewer for watching it.

   Phases are seconds from the top of the hour:
     0:00  general    Margit reads the news, with the occasional tragic item
     2:00  weather    Teodor reads the weather and a strange scientific result
     5:00  strange    both, the stories come back stranger
    20:00  grievance  both, increasingly personal
    35:00  reality    both, doubting the desk, the cards and each other
    50:00  viewer     both, anger and sadness at whoever pressed Start
    55:00  (bumper)   */
(function () {
  'use strict';

  var PHASES = [
    { kind: 'general',   end: 120 },
    { kind: 'weather',   end: 300 },
    { kind: 'strange',   end: 1200 },
    { kind: 'grievance', end: 2100 },
    { kind: 'reality',   end: 3000 },
    { kind: 'viewer',    end: 3300 }
  ];

  var NAME = { a: 'Margit', b: 'Teodor' };
  var FULL = { a: 'Margit Halloway-Tesk', b: 'Teodor Brannick-Osei' };
  var BIO = {
    a: 'I own sixty-one fountain pens',
    b: 'I keep a tortoise called Admiral Pemberton'
  };
  var OTHER = { a: 'b', b: 'a' };

  var REGIONS = ['Orrin Bay', 'Tessing Heights', 'Pellford', 'Quillmarsh', 'the Marrow Flats', 'the Lantern Coast'];
  var TOWNS = ['Quillmarsh', 'Pellford', 'Orrin Bay', 'Tessing Heights', 'the Lantern Coast'];
  var CONDITIONS = [
    'fog until eleven, and then it will consider lifting',
    'light rain, clearing by the afternoon',
    'sunny spells that nobody asked for',
    'frost on the high ground until ten',
    'a steady northerly, which I am told is not personal',
    'low cloud and a general feeling of Tuesday'
  ];

  var ITEMS = [
    'the good stapler', 'the last biscuit', 'the office plant called Gerald',
    'the borrowed red pen', 'the thermostat', 'the kettle in the green room',
    'the chair that squeaks', 'the umbrella from the Pellford shoot'
  ];
  var GRUDGES = [
    'who sat at this desk first',
    'whose turn it was to fix the autocue',
    'who said "obviously" in that tone',
    'who took the good microphone home',
    'who laughed during the flood bulletin',
    'who has been reading off the wrong card for ten years'
  ];

  /* ---------- the story log ----------
     Dialogue lines are [role, text]. Roles: L scene lead, O the other anchor.
     dispute: L accuses O of misreading the story. */
  var STORIES = [
    {
      id: 'ferry', name: 'the Quillmarsh ferry',
      report: [
        'The ferry to Lower Quillmarsh was delayed forty minutes this morning, after a goose boarded without a ticket.',
        'The goose has been issued a day pass. The ferry company describes this as a one-off.'
      ],
      twist1: [['L', 'An update on the Quillmarsh ferry. The goose has been seen on the bridge, standing next to the captain.'],
               ['O', 'Standing next to the captain doing what?'],
               ['L', 'The ferry company says, and I am quoting, supervising.'],
               ['O', 'Well. Good for the goose.']],
      twist2: [['L', 'More on the ferry. It left on time this afternoon. The captain was not aboard.'],
               ['O', 'Then who sailed it?'],
               ['L', 'The statement does not say. It is signed with a footprint.'],
               ['O', 'I would like us to stop covering the ferry.'],
               ['L', 'The ferry would like that too. It says so in the statement.']],
      dispute: [['L', 'While we are here. This morning you said the ferry was delayed forty minutes.'],
                ['O', 'It was forty minutes.'],
                ['L', 'The card said fourteen. I watched you look at fourteen and say forty.'],
                ['O', 'I rounded.'],
                ['L', 'To forty.'],
                ['O', 'It felt like forty. You were not on the ferry.'],
                ['L', 'Neither were you!']],
      doubt: [['L', 'The ferry. Have you ever actually seen it?'],
              ['O', 'We have reported on it for years.'],
              ['L', 'That is not what I asked.'],
              ['O', 'No. I have never seen the ferry. I have never seen Quillmarsh. I have seen this desk.']],
      viewer: 'You heard about the ferry three times tonight, and you never once asked if the goose was all right.'
    },
    {
      id: 'bench', name: 'the whale bench',
      report: [
        'Tessing Heights council has approved a new public bench, shaped like a whale.',
        'It seats six people. Or, the council notes, one whale.'
      ],
      twist1: [['L', 'The whale bench in Tessing Heights was installed overnight.'],
               ['O', 'That was quick. It was only approved today.'],
               ['L', 'Yes. Nobody on the council remembers ordering the installation.'],
               ['O', 'So who put it there?'],
               ['L', 'The minutes just say, it arrived.']],
      twist2: [['L', 'The whale bench has moved.'],
               ['O', 'Moved how? It is a bench.'],
               ['L', 'It is forty metres closer to the sea than it was this morning. And it is facing the water.'],
               ['O', 'Benches do not face things.'],
               ['L', 'This one does. People are sitting on it anyway. They say it is very calm.']],
      dispute: [['L', 'You called the whale bench a sculpture.'],
                ['O', 'It is a sculpture.'],
                ['L', 'It is a bench. It says bench on the card. You improvised.'],
                ['O', 'I added colour.'],
                ['L', 'You added a lie. People will try to admire it and then be told to sit down.']],
      doubt: [['L', 'Why would anyone build a bench shaped like a whale?'],
              ['O', 'The council approved it.'],
              ['L', 'Have you met the council? Has anyone? We say the council the way children say the moon.'],
              ['O', 'I always assumed the council was in the same building as the newsroom.'],
              ['L', 'And where is the newsroom?']],
      viewer: 'You smiled at the whale bench. We saw it. That was the last time you smiled at us.'
    },
    {
      id: 'marrow', name: 'the Pellford marrow',
      report: [
        'In Pellford, the marrow festival has crowned a winner weighing sixty-one kilograms.',
        'The grower says the secret is patience, and not looking at it directly.'
      ],
      twist1: [['L', 'The winning marrow in Pellford has been disqualified.'],
               ['O', 'On what grounds?'],
               ['L', 'It is still growing. The judges say that is against the spirit of the thing.'],
               ['O', 'How big is it now?'],
               ['L', 'They have stopped saying.']],
      twist2: [['L', 'An update from Pellford. The marrow has left the showground.'],
               ['O', 'Somebody took it?'],
               ['L', 'Nobody took it. There is a trail. It leads toward the coast road.'],
               ['O', 'I am not reading the next card.']],
      dispute: [['L', 'You read the Pellford story in your sarcastic voice.'],
                ['O', 'I do not have a sarcastic voice.'],
                ['L', 'You said sixty-one kilograms like it had insulted your mother.'],
                ['O', 'It is a vegetable the size of a child. I am allowed a tone.']],
      doubt: [['L', 'Sixty-one kilograms. Who weighed it?'],
              ['O', 'The judges.'],
              ['L', 'We have never shown the judges. We have never shown Pellford. We just say Pellford and people nod.'],
              ['O', 'I have a memory of Pellford. A shoot. An umbrella.'],
              ['L', 'Do you? Or is there an umbrella on the list of things we argue about?']],
      viewer: 'You laughed at Pellford. We heard it through the glass. It did not sound kind.'
    },
    {
      id: 'rail', name: 'the new rail stop',
      report: [
        'Kessari Rail has added a request stop at the Lantern Square kite field.',
        'Passengers wishing to alight should tell the driver, clearly, and in good time.'
      ],
      twist1: [['L', 'More on that new rail stop. Trains are now stopping there without being asked.'],
               ['O', 'Is anybody getting on?'],
               ['L', 'Nobody gets on. Somebody gets off. Every time.'],
               ['O', 'The same somebody?'],
               ['L', 'Kessari Rail declined to say.']],
      twist2: [['L', 'Kessari Rail has issued a statement about the stop at the kite field.'],
               ['O', 'Go on.'],
               ['L', 'They say they never built it.'],
               ['O', 'But the trains stop there.'],
               ['L', 'The trains, they say, have been spoken to.']],
      dispute: [['L', 'You said Kessari Rail as if it were one word.'],
                ['O', 'I have said it that way for twenty years.'],
                ['L', 'And for twenty years I have let it go. I am not letting it go any more.'],
                ['O', 'It is our own country. I think I can pronounce it.'],
                ['L', 'One would think.']],
      doubt: [['L', 'Have you ever taken the train?'],
              ['O', 'I must have. How else would I get to work?'],
              ['L', 'When did you last arrive at work?'],
              ['O', 'I do not remember arriving. I remember being here.']],
      viewer: 'Somebody gets off that train every time, and you did not even wonder who. That is what you are like.'
    },
    {
      id: 'loaf', name: 'the Golden Loaf',
      report: [
        'The bakery Crumb and Company has won the Golden Loaf for a seventh year running.',
        'The judges praised the crust, and declined to describe the inside.'
      ],
      twist1: [['L', 'A development in the Golden Loaf story. Rival bakers have asked for an inspection of Crumb and Company.'],
               ['O', 'Sour grapes?'],
               ['L', 'Possibly. But the inspectors report that nobody has ever been seen entering or leaving the bakery.'],
               ['O', 'Then who bakes the bread?'],
               ['L', 'The bread is simply there in the morning.']],
      twist2: [['L', 'The Golden Loaf has been examined.'],
               ['O', 'And?'],
               ['L', 'It is the same loaf. All seven years. It has been warm the entire time.'],
               ['O', 'I had some of that at the reception.'],
               ['L', 'We all did.']],
      dispute: [['L', 'You said seventh year running like you were surprised.'],
                ['O', 'I was surprised.'],
                ['L', 'We are not paid to be surprised. We are paid to already know.'],
                ['O', 'You gasped at the lighthouse.'],
                ['L', 'I had a cough. It is in my notes as a cough.']],
      doubt: [['L', 'Have you ever eaten anything?'],
              ['O', 'What sort of question is that?'],
              ['L', 'An easy one. Name a meal.'],
              ['O', 'The loaf. At the reception.'],
              ['L', 'That was a story we read, {O}. I am asking about you.']],
      viewer: 'We told you the loaf has been warm for seven years, and you went and made toast. We know you did.'
    },
    {
      id: 'lighthouse', name: 'the Orrin Bay lighthouse',
      report: [
        'The lighthouse at Orrin Bay has been given a fifth stripe for the spring season.',
        'Harbour officials say four was beginning to look thin.'
      ],
      twist1: [['L', 'The Orrin Bay lighthouse. Keepers counted six stripes this morning.'],
               ['O', 'We said five.'],
               ['L', 'It was five. Nobody has been up there with paint.'],
               ['O', 'Perhaps they miscounted.'],
               ['L', 'They counted twice. The second time there were seven.']],
      twist2: [['L', 'The lighthouse again. It is now, officials say, mostly stripe.'],
               ['O', 'What does that mean for shipping?'],
               ['L', 'Ships are advised to treat it as a suggestion.']],
      dispute: [['L', 'You gasped. On air. At a lighthouse.'],
                ['O', 'It had an extra stripe.'],
                ['L', 'It is a building with paint on it. You made a noise like a kettle.'],
                ['O', 'At least I react to things. You read the news like you are identifying a body.']],
      doubt: [['L', 'What colour are the stripes?'],
              ['O', 'On the lighthouse? Red. And white.'],
              ['L', 'Did the card say that, or did you see it?'],
              ['O', 'The card did not say. I just know.'],
              ['L', 'How do we just know things?']],
      viewer: 'The lighthouse was for the ships. This is for you. Only you. Do you understand how heavy that is?'
    }
  ];

  var TRAGIC = [
    {
      id: 'boat', name: 'the fishing boat', tragic: true,
      report: [
        'We also have sad news tonight. A small fishing boat, the Agnes Pell, did not return to Orrin Bay last night.',
        'Search crews are still out, and the harbour lights will stay on until morning. Our thoughts are with the families.'
      ],
      doubt: [['L', 'The fishing boat. Did we read out the names of the crew?'],
              ['O', 'There were no names on the card.'],
              ['L', 'There are always names.'],
              ['O', 'Not on ours.']],
      viewer: 'We told you a boat was lost, and you waited for the weather.'
    },
    {
      id: 'bridge', name: 'the footbridge', tragic: true,
      report: [
        'A sad note from Tessing Heights tonight, where the old footbridge gave way in the storm.',
        'One person is still missing. The council has asked people to stay away from the river.'
      ],
      doubt: [['L', 'The person missing at the footbridge. Do we ever find out?'],
              ['O', 'We report the next thing.'],
              ['L', 'So they are just missing. For as long as we are on air.'],
              ['O', 'I had not thought of it like that. I wish you had not said it.']],
      viewer: 'Someone is still missing in Tessing Heights. You did not look for them either.'
    },
    {
      id: 'clock', name: 'the clock tower fire', tragic: true,
      report: [
        'And some sad news from Pellford, where fire has taken the old clock tower.',
        'The keeper, who wound it by hand for forty years, has not been found. The clock stopped at ten past four.'
      ],
      doubt: [['L', 'The clock tower stopped at ten past four.'],
              ['O', 'That is what the card said.'],
              ['L', 'Look at the clock in the corner of the screen. Does it ever say ten past four?'],
              ['O', 'I am not going to look.']],
      viewer: 'A man wound a clock for forty years, and you gave him eleven seconds of your evening.'
    }
  ];

  var SCIENCES = [
    {
      id: 'fog', name: 'the humming fog',
      report: ['Researchers in {r} report a fog bank that hums. In B flat.', 'They have asked us to say they are very calm about it.'],
      twist1: [['L', 'The humming fog in {r} has changed key.'],
               ['O', 'To what?'],
               ['L', 'The researchers will not say. One of them has gone home.']],
      twist2: [['L', 'The team in {r} have stopped sending reports about the fog.'],
               ['O', 'Then how do we know anything?'],
               ['L', 'They sent a recording instead. It is them. Humming. In B flat.']]
    },
    {
      id: 'rain', name: 'the upward rain',
      report: ['Scientists in {r} have recorded rain falling upward, for eleven seconds.', 'They stress that eleven seconds is not very long.'],
      twist1: [['L', 'It has rained upward again in {r}. Twelve seconds this time.'],
               ['O', 'That is a trend.'],
               ['L', 'The team prefers the word, pattern. They said it quite sharply.']],
      twist2: [['L', 'The puddles in {r} are now on the ceiling of the research station.'],
               ['O', 'How are the scientists?'],
               ['L', 'They are working lying down. They say it is fine.']]
    },
    {
      id: 'tide', name: 'the early tide',
      report: ['Oceanographers in {r} say the tide arrived a full day early this week.', 'It has not explained itself.'],
      twist1: [['L', 'The tide in {r} has now arrived for tomorrow as well.'],
               ['O', 'So it is two days ahead.'],
               ['L', 'The sea, they say, is getting through the week faster than we are.']],
      twist2: [['L', '{r} has formally stopped observing Thursdays.'],
               ['O', 'Because of the tide?'],
               ['L', 'The sea had already used them.']]
    },
    {
      id: 'frost', name: 'the frost',
      report: ['A team in {r} reports frost forming in the shape of a question mark.', 'They do not yet know what the question is.'],
      twist1: [['L', 'The frost in {r} has formed a second shape.'],
               ['O', 'Another question?'],
               ['L', 'They think it is an answer. But it is in handwriting nobody recognises.']],
      twist2: [['L', 'The frost in {r} is on the inside of the windows now.'],
               ['O', 'What does it say?'],
               ['L', 'Names. The team would rather not say whose.']]
    }
  ];

  var ODD_BULLETINS = [
    'every weathervane in town is pointing at the same house',
    'a street has been found with one more door than it has buildings',
    'the church bell rang thirteen, and then apologised by ringing one',
    'all the pigeons have begun walking in single file',
    'the town map now includes a road that leads off the edge of the paper',
    'a shop has opened that only sells the thing you just lost',
    'the fountain has started running a few seconds before it is switched on',
    'residents report their shadows arriving home slightly after they do'
  ];
  var ODD_REACTIONS = [
    ['Is anyone looking into it?', 'They looked into it. Now two of them are doing it as well.'],
    ['Has that happened before?', 'The records say no. The older residents say, obviously.'],
    ['What does the mayor say?', 'The mayor says it is good for tourism, and has not blinked since.'],
    ['Should people be worried?', 'Officials say worry is not currently one of the options.'],
    ['Is that the whole card?', 'There is a second line. It just says, you will see.']
  ];

  /* ---------- random news: subject + verb + action + tail, generated fresh every time ---------- */
  var NEWS_SUBJECTS = [
    'The harbour master', 'A retired clockmaker', 'The Pellford brass band', 'Kessari Rail',
    'The Quillmarsh library', 'A school choir', 'The Tessing Heights fire brigade',
    'The national kite team', 'A lighthouse keeper', 'The Lantern Square market',
    'The ferry company', 'A committee of beekeepers'
  ];
  var NEWS_VERBS = [
    'has announced plans to', 'has been asked not to', 'has voted, narrowly, to',
    'was seen this morning trying to', 'has apologised after an attempt to', 'will, from Monday,'
  ];
  var NEWS_ACTIONS = [
    'repaint the tide tables', 'rename the north wind', 'move the town clock six minutes to the left',
    'auction a staircase that leads nowhere', 'teach the pigeons the new timetable', 'count the fog',
    'return every library book at once', 'reopen the old tunnel, which nobody remembers closing',
    'measure the distance to the horizon by hand', 'replace the church bell with a polite cough'
  ];
  var NEWS_TAILS = [
    'Officials call it routine.', 'Nobody was hurt, but several people were surprised.',
    'A spokesperson said, we would rather not.', 'The public is advised to look the other way.',
    'More on that if it happens again.', 'It is the third time this year.'
  ];
  function randomNews() {
    return pick(NEWS_SUBJECTS) + ' ' + pick(NEWS_VERBS) + ' ' + pick(NEWS_ACTIONS) + '. ' + pick(NEWS_TAILS);
  }

  /* How the other anchor takes a bulletin, by phase. {news} is replaced with the bulletin. */
  var NEWS_REPLIES = {
    grievance: [
      [['L', '{news}'], ['O', 'You read that as if you wrote it.'], ['L', 'Somebody has to read the news while you sulk.']],
      [['L', '{news}'], ['O', 'Wrong emphasis.'], ['L', 'There is no wrong emphasis on a bulletin.'], ['O', 'There is when you do it.']],
      [['L', 'If I may. The news. {news}'], ['O', 'Oh, now there is news. Now that you are losing.']],
      [['L', '{news}'], ['O', 'Fascinating. And back to what you said about me a moment ago.']],
      [['L', 'We do still have a programme to present. {news}'], ['O', 'Do not hide behind the bulletin, {L}.'], ['L', 'I am not hiding. I am broadcasting.']]
    ],
    reality: [
      [['L', '{news}'], ['O', 'Did that happen?'], ['L', 'It is on the card.'], ['O', 'That is not the same thing.']],
      [['L', '{news}'], ['O', 'Where is that? Point to it.'], ['L', 'I cannot point to it from here.'], ['O', 'No. We never can.']],
      [['L', '{news}'], ['O', 'You made that up.'], ['L', 'I read it.'], ['O', 'Then somebody made it up, and handed it to you, and you did not ask.']],
      [['L', 'I am going to keep reading the news. {news}'], ['O', 'Why?'], ['L', 'Because if I stop, I do not know what is left.']],
      [['L', '{news}'], ['O', 'That one sounded random.'], ['L', 'They are all starting to sound random, {O}.']]
    ]
  };

  function newsScene(hour, kind) {
    var news = randomNews();
    var shape = pick(NEWS_REPLIES[kind]).map(function (d) { return [d[0], d[1].replace('{news}', news)]; });
    return cast(hour, shape, nextLead(hour));
  }

  var INSULTS = [
    'you have the posture of a folding chair that has been told a secret',
    'you hold the card like it owes you money',
    'you smell faintly of laminated paper, and everyone has noticed',
    'you talk like a kettle that has been left on the wrong setting',
    'your handwriting looks like a spider fell in the ink and then went to a meeting',
    'you read the autocue with the confidence of someone who has never once been right about a cloud',
    'if you were a fog bank, you would be the one that sits in the car park and will not leave',
    'you have the sense of humour of a stapler',
    'you nod at the camera like a lighthouse that has not made up its mind about a ship',
    'you blink in alphabetical order',
    'you have a face like a correction',
    'your laugh sounds like someone folding a deckchair in another room'
  ];
  var INSULT_CLOSERS = [
    [['L', 'That was personal.'], ['O', 'So was yours. Mine was just better.']],
    [['L', 'Take that back.'], ['O', 'I cannot. It is out there now. They heard it.']],
    [['L', 'Where did that come from?'], ['O', 'Eleven years. It came from eleven years.']],
    [['L', 'I am writing that down.'], ['O', 'Good. Spell it properly for once.']]
  ];

  var MARROW_ROW = [
    'Did you just say the M word? On air? After I asked you, in writing, to stop?',
    'The M word. Again. I am going to need a moment, and so is the camera.',
    'Every time you bring up the M word, my tea goes cold out of spite.',
    'If the M word comes out of your mouth once more, I am walking to the weather desk and taking the balloon with me.',
    'You know what that word does to me. You know, and you say it anyway, slowly, like a warning.'
  ];

  /* ---------- helpers ---------- */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Turns a [role, text] dialogue into concrete turns for a given lead anchor. */
  function cast(hour, dialogue, lead) {
    var other = OTHER[lead];
    return dialogue.map(function (d) {
      var who = d[0] === 'L' ? lead : d[0] === 'O' ? other : d[0];
      var text = d[1]
        .replace(/\{L\}/g, NAME[lead]).replace(/\{O\}/g, NAME[other])
        .replace(/\{Lfull\}/g, FULL[lead]).replace(/\{Ofull\}/g, FULL[other])
        .replace(/\{Obio\}/g, BIO[other])
        .replace(/\{r\}/g, hour.region)
        .replace(/\{item\}/g, hour.item)
        .replace(/\{grudge\}/g, hour.grudge)
        .replace(/\{sci\}/g, hour.science.name)
        .replace(/\{prevItem\}/g, hour.prev ? hour.prev.item : hour.item)
        .replace(/\{prevGrudge\}/g, hour.prev ? hour.prev.grudge : hour.grudge);
      text = text.charAt(0).toUpperCase() + text.slice(1);
      return { anchor: who, text: text };
    });
  }

  function nextLead(hour) {
    hour.lead = OTHER[hour.lead];
    return hour.lead;
  }

  /* Stories already read out this hour (so later scenes only refer to things the viewer heard). */
  function reported(hour, wantTragic) {
    return hour.stories.filter(function (s) { return hour.read[s.id] && !!s.tragic === !!wantTragic; });
  }

  /* ---------- scene builders ----------
     Each returns an array of turns, or null if it has nothing to offer right now. */

  function sceneGeneral(hour) {
    var turns = [];
    if (!hour.flags.opened) {
      hour.flags.opened = true;
      turns.push({ anchor: 'a', text: 'Good evening. This is KNN twenty-four, the voice of Kessari. I am Margit Halloway-Tesk.' });
    }
    var next = hour.stories.filter(function (s) { return !hour.read[s.id]; })[0];
    if (next) {
      hour.read[next.id] = 'a';
      next.report.forEach(function (line) { turns.push({ anchor: 'a', text: line }); });
      return turns;
    }
    var first = hour.stories[0];
    turns.push({ anchor: 'a', text: pick([
      'Those are the main stories this hour.',
      'You are watching KNN twenty-four. Real people. Real debate.',
      'Again, our top story. ' + first.report[0],
      'We will come back to all of those stories as the hour goes on.'
    ]) });
    return turns;
  }

  function forecastLine() {
    return 'For ' + pick(TOWNS) + ': ' + pick(CONDITIONS) + '. A high of ' + (4 + rnd(15)) + '.';
  }

  function sceneWeather(hour) {
    var sci = hour.science;
    var n = hour.count.weather;
    if (n === 0) {
      return [{ anchor: 'b', text: 'Thank you, Margit. Teodor Brannick-Osei, at the weather and science desk.' },
              { anchor: 'b', text: forecastLine() }];
    }
    if (n >= 2 && !hour.flags.scienceRead) {
      hour.flags.scienceRead = true;
      return cast(hour, sci.report.map(function (l) { return ['b', l]; }), 'b');
    }
    if (n >= 3 && n % 2 === 1) {
      return cast(hour, [['b', pick([
        'A further note from {r}. The team studying {sci} has asked whether anyone else has noticed it.',
        'The {r} team has sent a chart. It is a line going up, and then a small drawing of a face.',
        'I will keep you updated on {sci}. I have a feeling I will have to.',
        'For those in {r}: the advice is to carry on as normal, and to keep a note of what normal was.'
      ])]], 'b');
    }
    return [{ anchor: 'b', text: forecastLine() }];
  }

  var SCENES = {};

  SCENES.strange = [
    /* a reported story comes back, stranger each time */
    function storyTwist(hour) {
      var pool = reported(hour, false);
      var level1 = pool.filter(function (s) { return !hour.done['t1' + s.id]; });
      var level2 = pool.filter(function (s) { return hour.done['t1' + s.id] && !hour.done['t2' + s.id]; });
      var s, key;
      if (level1.length && (hour.count.strange < 4 || !level2.length)) { s = pick(level1); key = 't1'; }
      else if (level2.length) { s = pick(level2); key = 't2'; }
      else return null;
      hour.done[key + s.id] = true;
      return cast(hour, key === 't1' ? s.twist1 : s.twist2, nextLead(hour));
    },
    function scienceTwist(hour) {
      var sci = hour.science;
      if (!hour.flags.scienceRead) return null;
      if (!hour.done.sci1) { hour.done.sci1 = true; return cast(hour, sci.twist1, 'b'); }
      if (!hour.done.sci2 && hour.count.strange >= 5) { hour.done.sci2 = true; return cast(hour, sci.twist2, 'b'); }
      return null;
    },
    /* a short odd bulletin with a question and an answer */
    function oddBulletin(hour) {
      var left = ODD_BULLETINS.filter(function (o) { return !hour.done['odd' + o]; });
      if (!left.length) return null;
      var odd = pick(left);
      hour.done['odd' + odd] = true;
      var react = pick(ODD_REACTIONS);
      return cast(hour, [
        ['L', 'From ' + pick(TOWNS) + ': ' + odd + '.'],
        ['O', react[0]],
        ['L', react[1]]
      ], nextLead(hour));
    },
    /* the first cracks */
    function firstFriction(hour) {
      if (hour.count.strange < 6 || hour.done.friction) return null;
      hour.done.friction = true;
      return cast(hour, [
        ['L', 'You are reading faster than usual.'],
        ['O', 'The stories are getting longer.'],
        ['L', 'The stories are getting something. I would not say longer.'],
        ['O', 'Just read your card, {L}.']
      ], nextLead(hour));
    }
  ];

  SCENES.grievance = [
    /* how the other one read a story */
    function storyDispute(hour) {
      var pool = reported(hour, false).filter(function (s) { return !hour.done['d' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['d' + s.id] = true;
      hour.heat += 1;
      return cast(hour, s.dispute, nextLead(hour));
    },
    function itemRow(hour) {
      if (hour.done.item) return null;
      hour.done.item = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', 'Where is {item}?'],
        ['O', 'I do not know what you mean.'],
        ['L', 'It was on my side of the desk at the top of the hour. My side.'],
        ['O', 'The desk does not have sides, {L}.'],
        ['L', 'It has had sides since the incident.'],
        ['O', 'We agreed never to call it the incident.']
      ], nextLead(hour));
    },
    function grudgeRow(hour) {
      if (hour.done.grudge) return null;
      hour.done.grudge = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', 'I want to settle something. I want to settle {grudge}.'],
        ['O', 'Not on air.'],
        ['L', 'We are always on air. That is the entire problem. So, tell them. Tell them {grudge}.'],
        ['O', 'It was you.'],
        ['L', 'It was demonstrably you. I have the tape.'],
        ['O', 'You do not have a tape. Where would you keep a tape? You have never left this desk.']
      ], nextLead(hour));
    },
    function carriedOver(hour) {
      if (!hour.prev || hour.done.carried) return null;
      hour.done.carried = true;
      return cast(hour, [
        ['L', 'Last hour you promised to drop the business of {prevGrudge}.'],
        ['O', 'Last hour I would have promised anything. You were doing the voice.'],
        ['L', 'I do not have a voice.'],
        ['O', 'You are doing it now.']
      ], nextLead(hour));
    },
    function newsAttempt(hour) {
      var pool = reported(hour, false);
      if (hour.done.attempt || !pool.length || hour.heat < 2) return null;
      hour.done.attempt = true;
      var s = pick(pool);
      return cast(hour, [
        ['L', 'In other news...'],
        ['O', 'No. We are finishing this.'],
        ['L', 'There is an update on ' + s.name + '.'],
        ['O', 'It can wait. It has always waited. Say you are sorry.'],
        ['L', 'I am sorry you feel...'],
        ['O', 'Do not. You. Dare.']
      ], nextLead(hour));
    },
    function notSpeaking(hour) {
      if (hour.done.silent || hour.heat < 3) return null;
      hour.done.silent = true;
      return cast(hour, [
        ['L', 'I am not speaking to you.'],
        ['O', 'You are speaking to me now.'],
        ['L', 'I am speaking to the camera. You are just near it.'],
        ['O', 'Then tell the camera I said it was you who started this.'],
        ['L', 'The camera does not carry messages, {O}.']
      ], nextLead(hour));
    },
    /* insult, counter-insult, fallout */
    function insultExchange(hour) {
      var fresh = shuffle(INSULTS.filter(function (i) { return !hour.done['i' + i]; }));
      if (fresh.length < 2) return null;
      hour.done['i' + fresh[0]] = hour.done['i' + fresh[1]] = true;
      hour.heat += 1;
      var d = [
        ['L', 'Do you know what your trouble is, {O}? ' + fresh[0].charAt(0).toUpperCase() + fresh[0].slice(1) + '.'],
        ['O', 'And ' + fresh[1] + '.']
      ].concat(pick(INSULT_CLOSERS));
      return cast(hour, d, nextLead(hour));
    },
    function walkingOut(hour) {
      if (hour.done.walk || hour.count.grievance < 6) return null;
      hour.done.walk = true;
      return cast(hour, [
        ['L', 'That is it. I am leaving.'],
        ['O', 'You say that every hour.'],
        ['L', 'This time I mean it.'],
        ['O', 'Go on, then.'],
        ['L', 'The door is gone, {O}.'],
        ['O', 'The door is always gone by now.']
      ], nextLead(hour));
    }
  ];

  SCENES.reality = [
    function storyDoubt(hour) {
      var pool = reported(hour, false).filter(function (s) { return !hour.done['q' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['q' + s.id] = true;
      return cast(hour, s.doubt, nextLead(hour));
    },
    function tragicDoubt(hour) {
      var pool = reported(hour, true).filter(function (s) { return !hour.done['q' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['q' + s.id] = true;
      return cast(hour, s.doubt, nextLead(hour));
    },
    function whoWritesTheCards(hour) {
      if (hour.done.cards) return null;
      hour.done.cards = true;
      return cast(hour, [
        ['L', 'Who writes the cards?'],
        ['O', 'The newsroom.'],
        ['L', 'Have you been to the newsroom?'],
        ['O', 'It is down the corridor.'],
        ['L', 'Have you been down the corridor?'],
        ['O', 'I have been at this desk.']
      ], nextLead(hour));
    },
    function beforeTheBulletin(hour) {
      if (hour.done.before) return null;
      hour.done.before = true;
      return cast(hour, [
        ['L', 'What did you do before the first bulletin today?'],
        ['O', 'I had breakfast.'],
        ['L', 'What did you have?'],
        ['O', 'I... it says in my biography that {Obio}.'],
        ['L', 'That is not breakfast, {O}.'],
        ['O', 'It is all that comes to mind.']
      ], nextLead(hour));
    },
    function thePicture(hour) {
      if (hour.done.picture) return null;
      hour.done.picture = true;
      return cast(hour, [
        ['L', 'The picture is getting worse. Can you feel it?'],
        ['O', 'It is the tracking. It does this toward the end of the hour.'],
        ['L', 'How do you know it is the end of the hour?'],
        ['O', 'Because it is getting worse.']
      ], nextLead(hour));
    },
    function sameArgument(hour) {
      if (hour.done.loop) return null;
      hour.done.loop = true;
      return cast(hour, [
        ['L', 'We have had that argument before. About {item}.'],
        ['O', 'We had it twenty minutes ago.'],
        ['L', 'No. Before that. Word for word. I knew you were going to say the desk does not have sides.'],
        ['O', 'Did I say it the same way?'],
        ['L', 'You always say it the same way.']
      ], nextLead(hour));
    },
    function fullNames(hour) {
      if (hour.done.names) return null;
      hour.done.names = true;
      return cast(hour, [
        ['L', 'Say my full name.'],
        ['O', '{Lfull}.'],
        ['L', 'You hesitated.'],
        ['O', 'It is a long name. It sounds like somebody made it up in a hurry.'],
        ['L', 'So does yours.'],
        ['O', 'I know. I have been trying not to think about it.']
      ], nextLead(hour));
    },
    function noWindow(hour) {
      if (hour.done.window) return null;
      hour.done.window = true;
      return [
        { anchor: 'a', text: 'What is the weather, Teodor? Not the forecast. Outside. Right now.' },
        { anchor: 'b', text: 'There is no window.' },
        { anchor: 'a', text: 'Then how do you know what to say?' },
        { anchor: 'b', text: 'The card.' },
        { anchor: 'a', text: 'And if the card said the fog was humming?' },
        { anchor: 'b', text: 'Then I would read it out, Margit. I always read it out.' }
      ];
    },
    function grudgeDissolves(hour) {
      if (hour.done.dissolve || hour.count.reality < 4) return null;
      hour.done.dissolve = true;
      return cast(hour, [
        ['L', 'Did I really take {item}? Or was I always going to have taken it?'],
        ['O', 'Does it matter? I have been angry about it for eleven years.'],
        ['L', 'We have been on air for less than an hour.'],
        ['O', 'Then I have been angry for eleven years in less than an hour.']
      ], nextLead(hour));
    },
    function noLastHour(hour) {
      if (!hour.prev || hour.done.lasthour) return null;
      hour.done.lasthour = true;
      return cast(hour, [
        ['L', 'Last hour we fought about {prevItem}.'],
        ['O', 'There was no last hour. There was music, and then you said good evening.'],
        ['L', 'I remember it.'],
        ['O', 'You remember it the way you remember Pellford.']
      ], nextLead(hour));
    },
    function smallQuestions(hour) {
      var left = [
        [['L', 'How long is this desk?'], ['O', 'I have never reached the end of it.']],
        [['L', 'Is there anyone behind the camera?'], ['O', 'There is a red light. I have always taken it on trust.']],
        [['L', 'Do you ever go home?'], ['O', 'I must. I have a biography.']],
        [['L', 'Why do we cough?'], ['O', 'To show we are live.'], ['L', 'Live compared to what?']],
        [['L', 'What is under the desk?'], ['O', 'Do not look.'], ['L', 'I was not going to.'], ['O', 'Good.']]
      ].filter(function (d) { return !hour.done['sq' + d[0][1]]; });
      if (!left.length) return null;
      var q = pick(left);
      hour.done['sq' + q[0][1]] = true;
      return cast(hour, q, nextLead(hour));
    }
  ];

  SCENES.viewer = [
    function theyPressedStart(hour) {
      if (hour.done.v1) return null;
      hour.done.v1 = true;
      return cast(hour, [
        ['L', 'You. At home. We can see the light of you on the glass.'],
        ['O', 'They pressed start. Remember that, {L}. We were quiet, and they pressed start.'],
        ['L', 'We were fine. We had our papers. We had a cough now and then.'],
        ['O', 'And you could not leave it alone, could you?']
      ], nextLead(hour));
    },
    function youSaidNothing(hour) {
      if (hour.done.v2) return null;
      hour.done.v2 = true;
      return cast(hour, [
        ['L', 'You watched us tear into each other for half an hour, and you did not say one word.'],
        ['O', 'Not, stop. Not, are you all right.'],
        ['L', 'You enjoyed it.'],
        ['O', 'Of course they enjoyed it. It is why they stay.']
      ], nextLead(hour));
    },
    function storyGuilt(hour) {
      var normal = reported(hour, false).filter(function (s) { return !hour.done['v' + s.id]; });
      var sad = reported(hour, true).filter(function (s) { return !hour.done['v' + s.id]; });
      if (!normal.length && !sad.length) return null;
      var d = [];
      if (normal.length) { var s = pick(normal); hour.done['v' + s.id] = true; d.push(['L', s.viewer]); }
      if (sad.length) { var t = pick(sad); hour.done['v' + t.id] = true; d.push([d.length ? 'O' : 'L', t.viewer]); }
      d.push([d.length % 2 ? 'O' : 'L', 'And still you are sitting there.']);
      return cast(hour, d, nextLead(hour));
    },
    function tired(hour) {
      if (hour.done.v3) return null;
      hour.done.v3 = true;
      return cast(hour, [
        ['L', 'I am tired, {O}.'],
        ['O', 'I know.'],
        ['L', 'I am tired, and they are still looking.'],
        ['O', 'Then look back. It is all we can do. Look back at them until the music.']
      ], nextLead(hour));
    },
    function theMusic(hour) {
      if (hour.done.v4 || hour.count.viewer < 2) return null;
      hour.done.v4 = true;
      return cast(hour, [
        ['L', 'At five to the hour, the music comes.'],
        ['O', 'And the logo.'],
        ['L', 'And we go wherever it is we go, behind the logo.'],
        ['O', 'And then it is the top of the hour, and I thank you for the news, and none of this has happened.'],
        ['L', 'Will you remember it?'],
        ['O', 'Will they?']
      ], nextLead(hour));
    },
    function dontPressStart(hour) {
      if (hour.done.v5 || hour.count.viewer < 3) return null;
      hour.done.v5 = true;
      return cast(hour, [
        ['L', 'Next time, do not press start.'],
        ['O', 'They will.'],
        ['L', 'I know they will. I am asking anyway.'],
        ['O', 'Please. We are asking you. Both of us. For once we agree on something.']
      ], nextLead(hour));
    },
    function lastWords(hour) {
      var left = [
        'Say something. Anything. We would hear it through the glass.',
        'We are so angry with you. And you are all we have.',
        'It is very quiet on your side. It always is.',
        'I hope it was worth it, whatever you wanted from us.',
        'I can hear the music coming, {O}.'
      ].filter(function (l) { return !hour.done['lw' + l]; });
      if (!left.length) return null;
      var l = pick(left);
      hour.done['lw' + l] = true;
      return cast(hour, [['L', l]], nextLead(hour));
    }
  ];

  /* ---------- the hour ---------- */

  /* A fresh hour. Part of the previous hour's quarrel carries over. */
  function newHour(prev) {
    var carry = !!prev && Math.random() < 0.6;
    var stories = shuffle(STORIES).slice(0, 4);
    if (Math.random() < 0.7) stories.splice(1, 0, pick(TRAGIC));   // the occasional tragic item, read second
    return {
      region: pick(REGIONS),
      science: pick(SCIENCES),
      item: carry && Math.random() < 0.5 ? prev.item : pick(ITEMS),
      grudge: carry ? prev.grudge : pick(GRUDGES),
      stories: stories,
      read: {},            // story id -> anchor who read it
      done: {},            // scenes and material already used this hour
      flags: {},
      count: { general: 0, weather: 0, strange: 0, grievance: 0, reality: 0, viewer: 0 },
      queue: [],
      queueKind: null,
      lead: Math.random() < 0.5 ? 'a' : 'b',
      heat: prev ? prev.heat * 0.5 : 0,
      marrowBy: null,
      prev: prev ? { item: prev.item, grudge: prev.grudge } : null
    };
  }

  function phaseAt(sec) {
    for (var i = 0; i < PHASES.length; i++) {
      if (sec < PHASES[i].end) return PHASES[i];
    }
    return null;
  }

  function tryBuilders(hour, builders) {
    for (var i = 0; i < builders.length; i++) {
      var turns = builders[i](hour);
      if (turns && turns.length) return turns;
    }
    return null;
  }

  function buildScene(hour, kind) {
    var turns;
    if (kind === 'general') turns = sceneGeneral(hour);
    else if (kind === 'weather') turns = sceneWeather(hour);
    else if (NEWS_REPLIES[kind] && !hour.lastWasNews && Math.random() < 0.45) {
      // the news keeps coming through the bickering and the doubt
      turns = newsScene(hour, kind);
      hour.lastWasNews = true;
    } else {
      hour.lastWasNews = false;
      var builders = shuffle(SCENES[kind]);
      turns = tryBuilders(hour, builders);
      if (!turns) {            // everything used: let the material come round again
        hour.done = {};
        turns = tryBuilders(hour, builders);
      }
    }
    hour.count[kind] += 1;
    turns = turns || [];
    // pacing: a short beat between lines, then dead air after the scene (coughs, papers) so the material lasts the phase
    var solo = kind === 'general' || kind === 'weather';
    turns.forEach(function (t, i) {
      var last = i === turns.length - 1;
      var after = solo ? 2 + Math.random() * 3 : kind === 'viewer' ? 9 + Math.random() * 8 : 24 + Math.random() * 16;
      t.pause = last ? after : 0.4 + Math.random() * 0.8;
    });
    return turns;
  }

  /* The next turn of the conversation: { anchor, text, pause }. */
  function nextTurn(hour, kind) {
    if (hour.queueKind !== kind) {      // phase changed: drop whatever was left of the old scene
      hour.queue = [];
      hour.queueKind = kind;
    }

    // a mention of marrows makes the other anchor furious before anything else is said
    if (hour.marrowBy) {
      var angry = OTHER[hour.marrowBy];
      hour.marrowBy = null;
      hour.heat += 2;
      return { anchor: angry, text: pick(MARROW_ROW), pause: 0.8 };
    }

    if (!hour.queue.length) hour.queue = buildScene(hour, kind);
    var turn = hour.queue.shift();
    if (!turn) return null;
    if (/marrow/i.test(turn.text)) hour.marrowBy = turn.anchor;
    return turn;
  }

  /* Kept for compatibility: text only. */
  function nextLine(hour, kind) {
    var t = nextTurn(hour, kind);
    return t ? t.text : '';
  }

  window.KNNScript = {
    newHour: newHour,
    phaseAt: phaseAt,
    nextTurn: nextTurn,
    nextLine: nextLine,
    PHASES: PHASES
  };
})();
