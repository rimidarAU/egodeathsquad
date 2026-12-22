/* KNN 24 Special Report: a second set of scripted lines. Satire.
   Extends window.KNN_SPECIAL (from special-script.js). Loaded after it and before report.js.
   Event lines still quote the DEFCON feed; these are the anchors' own words around them. */
(function () {
  'use strict';
  var S = window.KNN_SPECIAL;
  if (!S) return;

  /* more regular programme, per urgency tier, appended to the existing tiers */
  var MORE = [
    [['a', 'The harbour remains closed. We will tell you when it reopens, and not before.'],
     ['b', 'We have been asked whether the lighthouse is working. It is. We have checked it.'],
     ['a', 'Please keep your children indoors, and keep to the feed.']],
    [['b', 'The Lantern Square field is closed for the evening. We have no further information, and we will not guess.'],
     ['a', 'Please stay where you are. We will report anything that changes.'],
     ['b', 'The barometer has been steady for three days. We are grateful for that, and we will say so when there is something to say.']],
    [['a', 'The Dunlow Cross bell is silent. We will report when it rings again.'],
     ['b', 'I would like to say that the country has been patient tonight, and that patience is noticed.']],
    [['b', 'The regular programme is extended until the feed says otherwise. We will keep the same tone throughout.'],
     ['a', 'Please keep the telephone line clear. We will answer it when there is something to answer.']],
    [['a', 'We are still on the air. We are still seated. We are still here.'],
     ['b', 'If you are watching on a phone, please keep the screen steady. We want you to see us clearly.']]
  ];
  for (var u = 0; u < MORE.length; u++) S.regular[u] = S.regular[u].concat(MORE[u]);

  /* alternate lines for each raised level, so a repeat does not sound the same */
  var ALT = {
    4: [['b', 'Four again. We are going to take it as a warning, and then we are going to take the tea.'], ['a', 'It is still the country. It is still our country. Please do not hold it to the window.']],
    3: [['a', 'DEFCON 3 again. We have been asked by the council to read this in a calm voice. This is the calm voice.'], ['b', 'It is not calm. It is the voice I use for the ferry.']],
    2: [['b', 'Two. The weather desk has been moved to the basement. We have taken the barometer with us.'], ['a', 'Please remain where you are. Where you are is not a bad place to be.']],
    1: [['a', 'DEFCON 1. I am not going to say weather. I am going to say the name of the lighthouse, very slowly, and hope for the best.'], ['b', 'Quillmarsh Light. Quillmarsh Light. Quillmarsh Light.']]
  };
  Object.keys(ALT).forEach(function (k) {
    var lvl = Number(k), r = S.raised[lvl];
    if (r) r.alt = ALT[k];
  });

  /* between breaks: the anchors pick the programme back up, badly */
  S.interstitial = [
    [['a', 'We now return to the regular programme. We will keep to the feed, and we will report it as it comes.']],
    [['b', 'Back to the weather. The weather has not changed, and we will report it accurately.']],
    [['a', 'That was the feed. We have read it as it stands, and we will continue to do so.']]
  ];

  /* the anchors' lines when a match ends, in case the first set has been used already */
  S.overAlt = [
    [['b', 'The match is over, and the scoreboard is closed. Please do not ask the scoreboard how it feels.'], ['a', 'The next match is in the schedule. The schedule is in the basement with the barometer.']]
  ];

  S.extra = true;
})();
