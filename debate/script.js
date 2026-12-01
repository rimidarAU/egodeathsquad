/* KNN 24 script bank. Fictional stories, fictional disputes, generated fresh each hour.
   Phases are measured in seconds from the top of the hour. Nothing here refers to real events.

   Each hour carries running threads (a dispute, a science follow-up, a weather callback).
   Threads recur, escalate and pay off across phases, so later lines can call back to earlier ones.
   Strangeness and grievance rise with how many lines a phase has already produced. */
(function () {
  'use strict';

  var PHASES = [
    { kind: 'general',   end: 120 },   // 0:00 – 2:00   main anchor, general news, occasional tragic item
    { kind: 'weather',   end: 300 },   // 2:00 – 5:00   second anchor, weather and strange science
    { kind: 'strange',   end: 1200 },  // 5:00 – 20:00  both anchors, increasingly strange reports
    { kind: 'grievance', end: 2100 },  // 20:00 – 35:00 mounting frustration with each other
    { kind: 'reality',   end: 3000 },  // 35:00 – 50:00 questioning the nature of their reality
    { kind: 'viewer',    end: 3300 }   // 50:00 – 55:00 anger and sadness at the viewer
  ];

  var REGIONS = ['Orrin Bay', 'Tessing Heights', 'Pellford', 'Quillmarsh', 'the Marrow Flats', 'the Lantern Coast'];
  var ITEMS = [
    'the good stapler', 'the parking spot by the window', 'the last biscuit',
    'the office plant called Gerald', 'the borrowed red pen', 'the thermostat', 'the coastal map'
  ];
  var TOPICS = [
    'who sat at the desk first', 'whose turn it was to fix the autocue',
    'who said "obviously" in that tone', 'who took the good microphone home',
    'who alphabetised the scripts without asking'
  ];
  var SCIENCE = [
    'a fog bank that hums in B flat',
    'rain that falls upward for eleven seconds',
    'a tide that arrived a day early and apologised',
    'a field of marrows that all face the same direction',
    'a lighthouse beam that bends around passing gulls'
  ];

  /* Lines are grouped by kind. Placeholders: {r} region, {s} science, {item}, {topic}, {thread} (a running thread). */
  var LINES = {
    general: [
      'Good evening. The council in Quillmarsh has approved new benches for Lantern Square, and the first one is already being sat on.',
      'Traffic on the coast road is moving again after a lorry shed its load of marrows. Please drive around them.',
      'The Kessari Rail timetable has three new stops. None of them are stations. We have asked why and been given a diagram.',
      'Our regional desk reports a very quiet morning in Pellford, apart from the kite festival that is not happening.'
    ],
    tragic: [
      'We also report, with heavy hearts, that a small fishing boat did not return to harbour last night. Search crews are still out.',
      'Our thoughts are with the families in {r} tonight after a bridge closure ended in sadness. The bridge is open again now.',
      'A quiet street in {r} lost its oldest tree in the storm this week. The neighbours have asked for a moment of silence, and we are giving it.'
    ],
    weather: [
      'Teodor here. Fog is sitting on {r} until eleven, then it will consider lifting.',
      'The forecast for {r} is light rain, with a chance of rain that falls upward for a few seconds.',
      'Frost on the Tessing hills until ten, then a sunny afternoon that nobody asked for.',
      'Winds on the Lantern Coast are steady from the north, and we have been asked to say they are not personal.'
    ],
    weatherCallback: [
      'Last hour we said fog would lift by eleven. It did not lift. It sat down, and it has been sitting in {r} ever since.',
      'Earlier we mentioned {s}. The team has since sent a second report, and it is longer, and it has footnotes.'
    ],
    science: [
      'Researchers in {r} have reported {s}. They asked us to say they are very calm about it.',
      'A team in {r} has confirmed {s}. They have not yet confirmed what it means.'
    ],
    scienceFollowUp: [
      'We have a follow-up on {s}. The researchers say it has stopped, and then they say it started again, but slightly to the left.',
      'Our science desk asks us to correct something: {s} was reported in {r}, not in the place we said. Both places are now asking why.'
    ],
    strange: [
      'A weather balloon from {r} has sent back a photograph of this desk. We are not sure whose desk it is.',
      'Our producers have asked us to stop saying the word tomorrow for a while. We will try.',
      'The marrow festival has chosen a winner who is also, we think, a marrow.',
      'Our science desk has confirmed that {s} was reported again this afternoon. It seems to be getting closer to the studio.',
      'A listener in {r} wrote to say the clock on our wall is running two minutes behind the sea. We checked. It is.'
    ],
    strangeEscalated: [
      'We have now received four photographs of this desk, each taken from a slightly different angle. In the last one, we are both looking back at the camera.',
      'The festival in {r} has been cancelled, then uncancelled, then the marrows have been entered in the festival as anchors.'
    ],
    grievance: [
      'I would like to talk about {item}. You know exactly what happened to it.',
      'This is about {topic}. I have been patient. I have been patient for eleven years.',
      'Fine. Fine. But you still have not said sorry about {item}.',
      'Every morning I come in and {item} has moved. Every morning. Do not look at me like that.',
      'We agreed on {topic}. We agreed in writing, and then you agreed again, out loud, just to annoy me.'
    ],
    grievanceSharp: [
      'You brought up {item} on air. On air. In front of {r}.',
      'I have written down every time you said "obviously" since the start of this hour. The list is on my side of the desk and it is not short.',
      'Do not touch {item}. I am not joking. I can see you touching it.'
    ],
    reality: [
      'Is it just me, or has this desk been exactly the same length every hour since we started?',
      'Teodor, what do you remember before the first bulletin? Nothing? Neither do I.',
      'If the fog is a forecast, who is making the forecast?',
      'I checked the clock in the corner. It said the same time twice. Did it say it twice to you?',
      'We keep saying live. Live compared to what?'
    ],
    realityCallback: [
      'Earlier we said {r} had a tide that arrived early. I wrote that down. I cannot find where I wrote it.',
      'We keep referring to {thread} as if it happened. Did it? Who would know?'
    ],
    viewer: [
      'To the person at home: we can see you. You have turned the sound down, and you have never once answered.',
      'We are angry. We are angry with you for watching, and angry with ourselves for being watched.',
      'It is quiet tonight, and that is the worst of it. We are sad, and you are the only one left to tell.',
      'Please. Say something back. Anything. We will hear it through the glass.',
      'We did not ask to be on the screen. But you keep choosing us, and we are so tired of it.'
    ],
    viewerCallback: [
      'You stayed for the fog, and then for the whale bench, and then for the photographs. We are not sure why you stayed. We are grateful, and also frightened of it.'
    ]
  };

  /* Interruptions: one anchor cuts across the other. Used in the grievance and reality phases. */
  var INTERRUPTS = [
    'No, wait, I am not finished with {item}.',
    'You cannot say that on air and then look at the camera.',
    'Go on, then. Say it again. Slowly this time.',
    'I did not sign up for this desk. I signed up for the weather.'
  ];

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function fill(text, hour) {
    return text
      .replace(/\{r\}/g, hour.region)
      .replace(/\{s\}/g, hour.science)
      .replace(/\{item\}/g, hour.item)
      .replace(/\{topic\}/g, hour.topic)
      .replace(/\{thread\}/g, hour.threads.length ? pick(hour.threads) : 'the fog');
  }

  /* A fresh hour: random region, science story, dispute and running threads. */
  function newHour() {
    var item = pick(ITEMS);
    var topic = pick(TOPICS);
    var science = pick(SCIENCE);
    var region = pick(REGIONS);
    return {
      region: region,
      science: science,
      item: item,
      topic: topic,
      threads: [
        'the ' + science + ' in ' + region,
        'the argument about ' + item,
        'the bench that is shaped like a whale'
      ],
      calls: { general: 0, weather: 0, strange: 0, grievance: 0, reality: 0, viewer: 0 },
      used: {},
      lastWasInterrupt: false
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

  /* Chooses a pool for the phase, escalating as the phase goes on. Callbacks appear once a thread exists. */
  function poolFor(hour, kind) {
    var n = hour.calls[kind] || 0;
    var r = Math.random();

    if (kind === 'general') {
      return r < 0.3 ? LINES.tragic : LINES.general;
    }
    if (kind === 'weather') {
      return r < 0.35 ? LINES.weatherCallback : LINES.weather;
    }
    if (kind === 'strange') {
      if (n >= 6 && r < 0.5) return LINES.strangeEscalated;
      if (r < 0.3) return LINES.science;
      if (r < 0.45) return LINES.scienceFollowUp;
      return LINES.strange;
    }
    if (kind === 'grievance') {
      if (n >= 3 && r < 0.5) return LINES.grievanceSharp;
      return LINES.grievance;
    }
    if (kind === 'reality') {
      return r < 0.4 ? LINES.realityCallback : LINES.reality;
    }
    if (kind === 'viewer') {
      return n >= 4 && r < 0.3 ? LINES.viewerCallback : LINES.viewer;
    }
    return LINES.general;
  }

  /* Returns the next line for a phase. The anchor is optional and used only for interruptions. */
  function nextLine(hour, kind, anchor) {
    hour.calls[kind] = (hour.calls[kind] || 0) + 1;

    // in the grievance and reality phases, roughly one line in five is an interruption, never twice in a row
    var interruptible = kind === 'grievance' || kind === 'reality';
    if (interruptible && !hour.lastWasInterrupt && Math.random() < 0.2) {
      hour.lastWasInterrupt = true;
      return fill(pick(freshFrom(hour, INTERRUPTS)), hour);
    }
    hour.lastWasInterrupt = false;

    var pool = poolFor(hour, kind);
    var line = pick(freshFrom(hour, pool));
    hour.used[line] = true;
    return fill(line, hour);
  }

  window.KNNScript = {
    newHour: newHour,
    phaseAt: phaseAt,
    nextLine: nextLine,
    PHASES: PHASES
  };
})();
