/* KNN 24 script bank. Fictional people, fictional stories, fictional quarrels. Regenerated each hour.
   Phases are seconds from the top of the hour. Nothing here refers to real events or real people.

   The anchors address each other by name. Each line is a reply to the one before it when possible,
   so the quarrels build: a jab, a counter-jab, a grievance dug up from earlier in the hour,
   then a third party (the weather, the viewer, the marrows) pulled in to take a side. */
(function () {
  'use strict';

  var PHASES = [
    { kind: 'general',   end: 120 },   // 0:00 – 2:00   Margit, general news, occasional tragic item
    { kind: 'weather',   end: 300 },   // 2:00 – 5:00   Teodor, weather and strange science
    { kind: 'strange',   end: 1200 },  // 5:00 – 20:00  both, strange reports, first quarrels
    { kind: 'grievance', end: 2100 },  // 20:00 – 35:00 open bickering, interruptions, grudges
    { kind: 'reality',   end: 3000 },  // 35:00 – 50:00 they stop agreeing on what is happening
    { kind: 'viewer',    end: 3300 }   // 50:00 – 55:00 they turn on the viewer, then on each other
  ];

  var NAME = { a: 'Margit', b: 'Teodor' };
  var OTHER = { a: 'b', b: 'a' };

  var REGIONS = ['Orrin Bay', 'Tessing Heights', 'Pellford', 'Quillmarsh', 'the Marrow Flats', 'the Lantern Coast'];

  var ITEMS = [
    'the good stapler', 'the parking spot by the window', 'the last biscuit',
    'the office plant called Gerald', 'the borrowed red pen', 'the thermostat',
    'the coastal map', 'the kettle in the green room', 'the chair that squeaks',
    'the seat nearest the camera', 'the umbrella from the Pellford shoot'
  ];

  var GRUDGES = [
    'who sat at the desk first',
    'whose turn it was to fix the autocue',
    'who said "obviously" in that tone',
    'who took the good microphone home',
    'who alphabetised the scripts without asking',
    'who laughed during the flood bulletin',
    'who called the bench in Lantern Square "a sculpture" on air',
    'who has been reading the weather off the wrong card for a decade'
  ];

  var SCIENCE = [
    'a fog bank that hums in B flat',
    'rain that falls upward for eleven seconds',
    'a tide that arrived a day early and apologised',
    'a field of marrows that all face the same direction',
    'a lighthouse beam that bends around passing gulls',
    'a frost that forms in the shape of a question'
  ];

  /* Tokens: {r} region, {s} science, {item}, {grudge}, {me} speaker, {you} other anchor, {thread} running thread. */
  var LINES = {
    general: [
      'Good evening. The council in Quillmarsh has approved new benches for Lantern Square, and the first one is already being sat on.',
      'Traffic on the coast road is moving again after a lorry shed its load of marrows. Please drive around them.',
      'The Kessari Rail timetable has three new stops. None of them are stations. We have asked why and been given a diagram.'
    ],
    tragic: [
      'We also report, with heavy hearts, that a small fishing boat did not return to harbour last night. Search crews are still out.',
      'Our thoughts are with the families in {r} tonight after a bridge closure ended in sadness. The bridge is open again now.',
      'A quiet street in {r} lost its oldest tree in the storm this week. The neighbours have asked for a moment of silence.'
    ],
    weather: [
      'Teodor here. Fog is sitting on {r} until eleven, then it will consider lifting.',
      'The forecast for {r} is light rain, with a chance of rain that falls upward for a few seconds.',
      'Frost on the Tessing hills until ten, then a sunny afternoon that nobody asked for.',
      'Winds on the Lantern Coast are steady from the north. We have been asked to say they are not personal.'
    ],
    weatherJab: [
      '{you} wants me to say the fog is "a bit of a mood". It is not a mood. It is water in the wrong place.',
      'I have checked the forecast against {you}\'s version, and {you}\'s version has a cloud in it that I did not authorise.',
      'Before we go on, {you} is going to read the sunshine bulletin. {you} has never once read it on time.'
    ],
    science: [
      'Researchers in {r} have reported {s}. They asked us to say they are very calm about it.',
      'A team in {r} has confirmed {s}. They have not yet confirmed what it means.'
    ],
    scienceFollowUp: [
      'We have a follow-up on {s}. The researchers say it has stopped, and then they say it started again, slightly to the left.',
      'Our science desk asks us to correct something: {s} was reported in {r}, not where we said. Both places are asking why.'
    ],
    strange: [
      'A weather balloon from {r} has sent back a photograph of this desk. We are not sure whose desk it is.',
      'The marrow festival has chosen a winner who is also, we think, a marrow.',
      'A listener in {r} wrote to say the clock on our wall runs two minutes behind the sea. We checked. It does.'
    ],
    strangeEscalated: [
      'We have now received four photographs of this desk, each from a slightly different angle. In the last one we are both looking back at the camera.',
      'The festival in {r} has been cancelled, uncancelled, and then the marrows were entered as anchors. {you} voted for them.'
    ],
    /* directed lines: the speaker is {me}, the target is {you} */
    jab: [
      '{you}, you said {item} was yours. It was in your drawer, {you}. I saw it.',
      'I am not going to argue about {grudge} on air, {you}. I am going to argue about it at the coffee machine.',
      '{you} has been reading the wrong card again. Look at it, {you}. Look at the card.',
      'Every time {you} speaks I hear a little click, and I know it is {you} setting up another point.',
      'Go on then, {you}. Tell the viewers about {grudge}. Tell them who was wrong.'
    ],
    counterJab: [
      'I was not wrong about {grudge}, {me}. You were wrong, and you had a biscuit while you were wrong.',
      'That is rich, coming from the person who keeps {item} in a drawer labelled MINE.',
      'Do not look at the camera when you say that, {you}. Look at me.',
      'I have a list, {you}. It is in my folder. It is in alphabetical order, which you would know if you had ever once read a script.'
    ],
    grievance: [
      'I would like to talk about {item}. You know exactly what happened to it, {you}.',
      'This is about {grudge}. I have been patient, {you}. I have been patient for eleven years.',
      'Fine. Fine. But you still have not said sorry about {item}, {you}.'
    ],
    grievanceSharp: [
      'You brought up {item} on air, {you}. On air. In front of {r}.',
      'I have written down every time you said "obviously" since the start of this hour. The list is on my side of the desk.',
      'Do not touch {item}, {you}. I can see you touching it.'
    ],
    insult: [
      '{you}, you have the posture of a folding chair that has been told a secret.',
      'I have watched you read the weather for ten years, {you}, and you still hold the card like it owes you money.',
      '{you} smells faintly of laminated paper. The whole studio has noticed. Nobody has said anything, because we are very polite about it.',
      'You talk like a kettle that has been left on the wrong setting, {you}.',
      'Your handwriting looks like a spider fell into the ink, {you}, and then the spider went to a meeting.',
      '{you} reads the autocue with the confidence of someone who has never once been right about a cloud.',
      'If you were a fog bank, {you}, you would be the one that sits in the car park and will not leave.',
      'You have the sense of humour of a stapler, {you}, and about as much warmth at this hour.',
      '{you}, you nod at the camera the way a lighthouse nods at a ship it has not decided about.',
      'Your voice has a hum in B flat, {you}. The researchers in {r} asked us to mention it.'
    ],
    insultSharp: [
      'You are the kind of anchor a weather balloon would avoid, {you}, and it does not even have eyes.',
      'Every time you lean in, {you}, the desk tilts slightly toward you. It is not the desk\'s fault. It is yours.',
      'I would say something kind, {you}, but I was told to keep the sincerity budget for the viewer.'
    ],
    /* the other anchor's reaction when the marrows come up. Written without the word itself. */
    marrowRow: [
      'Did you just say the M word, {you}? On air? After I asked you, in writing, to stop?',
      'The M word again, {you}. I am going to need a moment, and so is the camera.',
      'Every time you bring up the M word, {you}, my tea goes cold out of spite.',
      'If the M word comes out of your mouth one more time, {you}, I am walking to the weather desk and taking the balloon with me.',
      'You know what that word does to me, {you}. You know, and you say it anyway, slowly, like a warning.'
    ],
    callback: [
      'We are still on {grudge} from last hour, {you}. You did not win that one. You did not even get the grudge right.',
      'Last hour I said {item} was finished. It is not finished, {you}. It has come back, like the fog.',
      'Last hour you promised to let {grudge} go, {you}. Look at you now.',
      'Some of the viewers wrote in after last hour to ask whether we are still arguing. We are, {you}. We are.'
    ],
    interrupt: [
      'No, wait, {me} is not finished with {item}.',
      'You cannot say that on air and then look at the camera, {you}.',
      'Go on, then, {you}. Say it again. Slowly this time.',
      'I did not sign up for this desk, {you}. I signed up for the weather.'
    ],
    reality: [
      'Is it just me, {you}, or has this desk been exactly the same length every hour since we started?',
      '{you}, what do you remember before the first bulletin? Nothing? Neither do I.',
      'If the fog is a forecast, {you}, who is making the forecast?',
      'I checked the clock in the corner. It said the same time twice. Did it say it twice to you, {you}?'
    ],
    realityDisagree: [
      '{you} thinks we did the fog bulletin yesterday. We did not. I was here, {you}. I was in this chair.',
      'We keep referring to {thread} as if it happened. {you} says it happened. I do not remember it, and I was in the room.'
    ],
    viewer: [
      'To the person at home: we can see you. You have turned the sound down, and you have never once answered.',
      'We are angry. We are angry with you for watching, and angry with ourselves, {you}, for being watched.',
      'It is quiet tonight, and that is the worst of it. We are sad, and you are the only one left to tell.',
      'Please. Say something back. Anything. We will hear it through the glass.'
    ],
    viewerTurn: [
      '{you} keeps saying the viewer is our friend. The viewer has not called in. The viewer is not our friend, {you}.',
      'Tell them, {you}. Tell them why we are like this. You are the one who started the grudge about {grudge}.'
    ]
  };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function fill(text, hour, speaker) {
    var me = NAME[speaker] || NAME.a;
    var you = NAME[OTHER[speaker] || 'b'];
    return text
      .replace(/\{r\}/g, hour.region)
      .replace(/\{s\}/g, hour.science)
      .replace(/\{item\}/g, hour.item)
      .replace(/\{grudge\}/g, hour.grudge)
      .replace(/\{me\}/g, me)
      .replace(/\{you\}/g, you)
      .replace(/\{thread\}/g, pick(hour.threads));
  }

  /* A fresh hour. If the previous hour is given, part of its quarrel carries over:
     the grudge and item may return, and some of the heat remains. */
  function newHour(prev) {
    var carry = !!prev && Math.random() < 0.6;
    var item = carry && Math.random() < 0.5 ? prev.item : pick(ITEMS);
    var grudge = carry ? prev.grudge : pick(GRUDGES);
    var science = pick(SCIENCE);
    var region = pick(REGIONS);
    return {
      region: region,
      science: science,
      item: item,
      grudge: grudge,
      threads: [
        'the ' + science + ' in ' + region,
        'the argument about ' + item,
        'the bench that is shaped like a whale'
      ],
      calls: {},
      used: {},
      lastKind: null,
      lastWasInterrupt: false,
      heat: prev ? prev.heat * 0.5 : 0,   // rises each time they snap at each other; half of it carries over
      feudAge: prev ? (prev.feudAge || 0) + 1 : 0
    };
  }

  function phaseAt(sec) {
    for (var i = 0; i < PHASES.length; i++) {
      if (sec < PHASES[i].end) return PHASES[i];
    }
    return null;
  }

  function freshFrom(hour, pool) {
    var fresh = pool.filter(function (line) { return !hour.used[line]; });
    return fresh.length ? fresh : pool;
  }

  /* Picks the pool for a phase. The heat and the per-phase count decide how sharp the lines get. */
  function poolFor(hour, kind, speaker) {
    var n = hour.calls[kind] || 0;
    var r = Math.random();
    var sharp = hour.heat >= 3 || n >= 4;

    if (kind === 'general') return r < 0.3 ? LINES.tragic : LINES.general;

    if (kind === 'weather') {
      if (speaker === 'b' && r < 0.4) return LINES.weatherJab;
      return LINES.weather;
    }

    if (kind === 'strange') {
      if (n >= 6 && r < 0.5) return LINES.strangeEscalated;
      if (r < 0.3) return LINES.science;
      if (r < 0.45) return LINES.scienceFollowUp;
      if (r < 0.6) return LINES.jab;
      if (r < 0.75) return LINES.insult;
      return LINES.strange;
    }

    if (kind === 'grievance') {
      if (hour.feudAge > 0 && r < 0.2) return LINES.callback;
      if (r < 0.2) return LINES.interrupt;
      if (r < 0.4) return sharp ? LINES.insultSharp : LINES.insult;
      if (r < 0.6) return sharp ? LINES.grievanceSharp : LINES.grievance;
      if (r < 0.8) return LINES.counterJab;
      return LINES.jab;
    }

    if (kind === 'reality') {
      if (r < 0.25) return LINES.realityDisagree;
      if (r < 0.45) return LINES.insult;
      if (r < 0.6) return LINES.counterJab;
      return LINES.reality;
    }

    if (kind === 'viewer') {
      if (n >= 3 && r < 0.4) return LINES.viewerTurn;
      return LINES.viewer;
    }

    return LINES.general;
  }

  /* Returns the next line. The speaker is optional; without one, the line is spoken by the first anchor. */
  function nextLine(hour, kind, speaker) {
    speaker = speaker === 'b' ? 'b' : 'a';
    hour.calls[kind] = (hour.calls[kind] || 0) + 1;

    // interruptions in the grievance and reality phases: roughly one line in four, never twice running
    // a mention of marrows makes the other anchor furious: their next line is a row about it
    if (hour.marrowBy) {
      speaker = OTHER[hour.marrowBy];
      var row = fill(pick(freshFrom(hour, LINES.marrowRow)), hour, speaker);
      hour.marrowBy = null;
      hour.heat += 2;
      return row;
    }

    var interruptible = kind === 'grievance' || kind === 'reality';
    if (interruptible && !hour.lastWasInterrupt && Math.random() < 0.25) {
      hour.lastWasInterrupt = true;
      hour.heat += 1;
      return fill(pick(freshFrom(hour, LINES.interrupt)), hour, speaker);
    }
    hour.lastWasInterrupt = false;

    var pool = poolFor(hour, kind, speaker);
    var line = pick(freshFrom(hour, pool));
    hour.used[line] = true;
    if (/\{you\}|\{me\}/.test(line)) hour.heat += 0.5;   // directed snipes push the heat up
    hour.lastKind = kind;
    var out = fill(line, hour, speaker);
    if (/marrow/i.test(out)) hour.marrowBy = speaker;        // the other anchor will hit the roof
    return out;
  }

  window.KNNScript = {
    newHour: newHour,
    phaseAt: phaseAt,
    nextLine: nextLine,
    PHASES: PHASES
  };
})();
