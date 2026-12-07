/* KNN 24 Special Report: the scripted lines. Satire.
   Event lines quote the DEFCON feed verbatim; only the anchors' reactions are written here.
   Each regular tier is the programme as it strains: calm at the top, less calm at each step. */
(function () {
  'use strict';

  var TICKER = [
    ['Quillmarsh harbour is closed to all traffic until further notice',
     'Kessarine Met has issued its forecast without comment',
     'Tolling bells in Dunlow Cross have been silenced for the evening',
     'Residents are asked to remain indoors and to keep radios on'],
    ['The regular programme continues at a reduced pace',
     'Kessarine Met reports that the barometer is steady',
     'Please keep the telephone lines clear'],
    ['The regular programme continues, under review',
     'Residents are asked to stay indoors'],
    ['Please remain seated', 'Please keep to the feed'],
    ['Please remain seated', 'We are still here']
  ];

  /* the regular programme, by urgency 0 (calm) to 4 (DEFCON 1). [who, line] */
  var REGULAR = [
    [['a', 'Good evening. This is the Kessarine News Network, and this is a special report. We will keep the tone of the programme level, and we will report only what the feed gives us.'],
     ['b', 'The forecast for the coast is unchanged. Quillmarsh is cloudy, and the harbour is closed until further notice.'],
     ['a', 'The Dunlow Cross bells have been silenced for the evening. We will not speculate on why.']],
    [['a', 'We are staying with the regular programme. It is quiet, and we intend to keep it so.'],
     ['b', 'The barometer is steady. I have checked it twice, and I will check it again before the next report.'],
     ['a', 'Please keep the lines clear and stay indoors. We will tell you as soon as there is anything more to say.']],
    [['a', 'We are on the regular programme, and I am going to keep my voice steady.'],
     ['b', 'Margit, the telephone is ringing. I am going to let it ring, and then I am going to answer it properly.'],
     ['a', 'Please do so. The country needs an exact answer, and we will give one.']],
    [['b', 'We are still on the weather, and I want you to know that we are taking it seriously.'],
     ['a', 'Yes. Teodor, thank you. I want the viewers to hear that we are not going to look away from the feed.'],
     ['b', 'Fog is over Orrin Bay. We will report it accurately, and we will report nothing we cannot check.']],
    [['a', 'We are still here. We will keep reading the feed, and we will keep the desk.'],
     ['b', 'Stay where you are, and stay close to the screen. We will tell you what we know.'],
     ['a', 'Thank you for watching with us. We are glad you are still with us.']]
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
