/* KNN 24 Special Report: the scripted lines. Satire.
   Event lines quote the DEFCON feed verbatim; only the anchors' reactions are written here.
   Each regular tier is the programme as it strains: calm at the top, less calm at each step. */
(function () {
  'use strict';

  var TICKER = [
    ['Ferry to Lower Quillmarsh delayed 40 minutes after a goose boards without a ticket',
     'Dunlow Cross bell tower rings on time for the first time since spring',
     'Kessarine Rail adds a request stop at the Lantern Square kite field',
     'Local bakery Crumb & Co. wins the Golden Loaf for a seventh year',
     'Tessing Heights council approves a bench shaped like a whale',
     'Pellford kite festival postponed as the wind takes a holiday'],
    ['Orrin Bay lighthouse keeps its fifth stripe through the spring fog',
     'Quillmarsh harbour asks the goose to please leave the ferry',
     'Kessarine Met says the barometer is steady, and checks it again'],
    ['The regular programme continues, as it has always continued',
     'Crumb & Co. asks residents to stay indoors and bake'],
    ['Please remain seated', 'Please do not go to the window'],
    ['Please remain seated', 'The weather is still the weather']
  ];

  /* the regular programme, by urgency 0 (calm) to 4 (DEFCON 1). [who, line] */
  var REGULAR = [
    [['a', 'Good evening. This is the Kessarine News Network, and this is a special report. Please ignore the word special. It is a formality.'],
     ['b', 'The weather first. Quillmarsh fourteen, Pellford eighteen. Orrin Bay is in fog, as it always is, and the fog is unbothered.'],
     ['a', 'The ferry to Lower Quillmarsh is delayed forty minutes. A goose boarded without a ticket. Nobody has found the goose.'],
     ['b', 'Tessing Heights has approved a bench shaped like a whale. The whale was not consulted.']],
    [['a', 'We are staying with the regular programme. The regular programme is calm. We are calm, and we have a bell.'],
     ['b', 'The barometer is steady. I checked it twice. Please do not ask me why twice.'],
     ['a', 'The Pellford kite festival is postponed, as the wind has taken a holiday. We have been advised to stay indoors, and we have.']],
    [['a', 'We are, as ever, on the regular programme. Teodor, the telephone is ringing.'],
     ['b', 'It is not the telephone. It is the other telephone. Give me a moment.'],
     ['a', 'Crumb & Co. have won the Golden Loaf for a seventh year. The seventh year is a relief to everyone, except possibly the loaf.']],
    [['b', 'Still the weather, Margit. Still the weather. I promise you.'],
     ['a', 'I would like to read you a weather update, and I would like you to listen to it without looking up.'],
     ['b', 'Fog is over Orrin Bay. Fog is good. Fog hides things, and we will talk about what it hides, later.']],
    [['a', 'We are still on the weather. We have been on the weather for some time.'],
     ['b', 'The weather is the weather. There is no other weather.'],
     ['a', 'Please remain seated. Please do not go to the window.']]
  ];

  var REGULAR_TAG = ['Regular programme', 'Regular programme', 'Still the regular programme', 'Stay with us', 'Please remain seated'];

  /* the break when the level goes up. Index is the DEFCON number. */
  var RAISED = {
    5: { head: 'A new match, and a fresh forecast', lines: [['a', 'A new match has begun. We apologise for the last one.'], ['b', 'It was not our fault. According to the scoreboard, it was never anyone’s fault.']] },
    4: { head: 'The weather is now secondary', lines: [['a', 'We are interrupting the weather. The country is now at DEFCON 4.'], ['b', 'Four. That is one step from the fog, and the fog was never a step at all.']] },
    3: { head: 'Please finish your tea', lines: [['a', 'DEFCON 3. I would ask viewers to put down the tea, and pick up the nearest thing that is not a tea.'], ['b', 'Three. I am checking the barometer. It has nothing to say about this.']] },
    2: { head: 'The barometer is no longer the story', lines: [['a', 'DEFCON 2. Teodor, the barometer is not the story any more.'], ['b', 'I was going to say something about pressure. I will say it later, if there is a later.']] },
    1: { head: 'The last weather report', lines: [['a', 'DEFCON 1. This is the last thing we will say about the weather.'], ['b', 'Then I will say it. There is no weather. There is only this.']] }
  };

  function standDown(n) {
    return { head: 'Stand-down to DEFCON ' + n, lines: [['a', 'DEFCON ' + n + '. The country has stood down. Please do not unpack the bunting.'], ['b', 'Stand-down is a word the weather desk understands. It means the fog can come back.']] };
  }

  var FIRST = [['a', 'Breaking. We have just been told, and I will read it exactly as written.'], ['b', 'Please keep the sound low. I am reading it now.']];
  var ESCALATE = [['a', 'Escalation. Here is the line, as the feed gives it.'], ['b', 'I have been asked to say that again. I will not.']];
  var STATEMENT = [['a', 'A statement, and we have been asked to read it as it stands.'], ['b', 'Read it slowly, Margit. Slowly enough that the viewers can count the words.']];

  function overLines(over) {
    return [['a', 'The match is over. ' + over.side + '. ' + over.mvp + '.'],
            ['b', 'The country is asked to remain seated until the next match, which begins in ' + over.next + '.']];
  }

  window.KNN_SPECIAL = {
    ticker: TICKER,
    regular: REGULAR,
    regularTag: REGULAR_TAG,
    raised: RAISED,
    standDown: standDown,
    first: FIRST,
    escalate: ESCALATE,
    statement: STATEMENT,
    overLines: overLines,
    intro: [['a', 'Good evening. This is the Kessarine News Network, and this is a special report.']]
  };
})();
