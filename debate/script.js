/* KNN 24 script bank. Fictional stories, fictional disputes, generated fresh each hour.
   Phases are measured in seconds from the top of the hour. Nothing here refers to real events. */
(function () {
  'use strict';

  var PHASES = [
    { kind: 'general',   end: 120 },   // 0:00 – 2:00  main anchor, general news, occasional tragic item
    { kind: 'weather',   end: 300 },   // 2:00 – 5:00  second anchor, weather and strange science
    { kind: 'strange',   end: 1200 },  // 5:00 – 20:00 both anchors, increasingly strange reports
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
    science: [
      'Researchers in {r} have reported {s}. They asked us to say they are very calm about it.',
      'A team in {r} has confirmed {s}. They have not yet confirmed what it means.'
    ],
    strange: [
      'A weather balloon from {r} has sent back a photograph of this desk. We are not sure whose desk it is.',
      'Our producers have asked us to stop saying the word tomorrow for a while. We will try.',
      'The marrow festival has chosen a winner who is also, we think, a marrow.',
      'Our science desk has confirmed that {s} was reported again this afternoon. It seems to be getting closer to the studio.',
      'A listener in {r} wrote to say the clock on our wall is running two minutes behind the sea. We checked. It is.'
    ],
    grievance: [
      'I would like to talk about {item}. You know exactly what happened to it.',
      'This is about {topic}. I have been patient. I have been patient for eleven years.',
      'Fine. Fine. But you still have not said sorry about {item}.',
      'Every morning I come in and {item} has moved. Every morning. Do not look at me like that.',
      'We agreed on {topic}. We agreed in writing, and then you agreed again, out loud, just to annoy me.'
    ],
    reality: [
      'Is it just me, or has this desk been exactly the same length every hour since we started?',
      'Teodor, what do you remember before the first bulletin? Nothing? Neither do I.',
      'If the fog is a forecast, who is making the forecast?',
      'I checked the clock in the corner. It said the same time twice. Did it say it twice to you?',
      'We keep saying live. Live compared to what?'
    ],
    viewer: [
      'To the person at home: we can see you. You have turned the sound down, and you have never once answered.',
      'We are angry. We are angry with you for watching, and angry with ourselves for being watched.',
      'It is quiet tonight, and that is the worst of it. We are sad, and you are the only one left to tell.',
      'Please. Say something back. Anything. We will hear it through the glass.',
      'We did not ask to be on the screen. But you keep choosing us, and we are so tired of it.'
    ]
  };

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function fill(text, hour) {
    return text
      .replace(/\{r\}/g, hour.region)
      .replace(/\{s\}/g, hour.science)
      .replace(/\{item\}/g, hour.item)
      .replace(/\{topic\}/g, hour.topic);
  }

  /* A fresh hour: random region, science story, and personal dispute. */
  function newHour() {
    return {
      region: pick(REGIONS),
      science: pick(SCIENCE),
      item: pick(ITEMS),
      topic: pick(TOPICS),
      used: {}
    };
  }

  function phaseAt(sec) {
    for (var i = 0; i < PHASES.length; i++) {
      if (sec < PHASES[i].end) return PHASES[i];
    }
    return null;
  }

  /* Picks a line for the phase, avoiding repeats within the hour where possible. */
  function nextLine(hour, kind) {
    var pool = LINES[kind];
    if (kind === 'general' && Math.random() < 0.3) pool = LINES.tragic;
    if (kind === 'strange' && Math.random() < 0.4) pool = LINES.science;

    var fresh = pool.filter(function (line) { return !hour.used[line]; });
    var line = fresh.length ? pick(fresh) : pick(pool);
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
