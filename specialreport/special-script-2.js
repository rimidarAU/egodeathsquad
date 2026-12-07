/* KNN 24 Special Report: a second set of scripted lines. Satire.
   Extends window.KNN_SPECIAL (from special-script.js). Loaded after it and before report.js.
   Event lines still quote the DEFCON feed; these are the anchors' own words around them. */
(function () {
  'use strict';
  var S = window.KNN_SPECIAL;
  if (!S) return;

  /* more regular programme, per urgency tier, appended to the existing tiers */
  var MORE = [
    [['a', 'The Quillmarsh lighthouse has been repainted. It is now a fifth stripe, a sixth, and a seventh, which the council says is the same stripe.'],
     ['b', 'The seventh stripe is a rumour. I have seen the lighthouse. It is the same colour as the fog.'],
     ['a', 'Lower Quillmarsh harbour has asked, politely, for the goose to be returned to the ferry.']],
    [['b', 'A reminder that the Lantern Square kite field is open. The kites are not. The wind has been asked to explain itself.'],
     ['a', 'Please keep your children indoors, and your kites, and your opinions about the wind.'],
     ['b', 'The barometer has been steady for three days. I am starting to find it suspicious.']],
    [['a', 'The Dunlow Cross bell tower is ringing on time. Sixty seconds on the hour, every hour. It has not been asked to stop, and it has not stopped.'],
     ['b', 'I would like to add that the bell is the only thing in the country that is working to schedule.']],
    [['b', 'The regular programme has been extended. The regular programme has no end. It is a very long weather report.'],
     ['a', 'Please keep the telephone line open. We are not going to answer it, but we want you to know that we would.']],
    [['a', 'Still here. Still the weather. Still seated.'],
     ['b', 'If you are watching this on a phone, please hold it still. We can see you moving.']]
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
    [['a', 'We now return you to the regular programme. We have not been told to return you. We are returning you anyway.']],
    [['b', 'Back to the weather. The weather has not changed. I checked, because I was asked to, and I was not asked to check the weather.']],
    [['a', 'That was the feed. This is us. We have been reading the feed, and we would like it on record that we are reading it as fast as we can.']]
  ];

  /* the anchors' lines when a match ends, in case the first set has been used already */
  S.overAlt = [
    [['b', 'The match is over, and the scoreboard is closed. Please do not ask the scoreboard how it feels.'], ['a', 'The next match is in the schedule. The schedule is in the basement with the barometer.']]
  ];

  S.extra = true;
})();
