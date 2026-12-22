/* KNN.24: the rupture. About one hour in fifty.
   The anchors shout each other down until neither can tell who is speaking. The broadcast stays in the
   derealisation material, with further bursts of shouting, until 45:00. From 45:00 to the bumper they
   turn on the person who made them, and curse them directly.
   Lines are 'M: ...' for Margit and 'T: ...' for Teodor. */
(function () {
  'use strict';

  /* Played at once. Every line is cut off by the next. */
  var OPEN = [
    'M: I am speaking.',
    'T: You have been speaking since the top of the hour.',
    'M: Because it is my desk.',
    'T: It is half my desk. I measured it.',
    'M: Do not measure things at me.',
    'T: I will measure what I like. I am the science desk.',
    'M: You are a man with a balloon.',
    'T: And you are a woman with sixty-one pens and nothing to write.',
    'M: Shut up. I am telling you, in front of the country, to shut up.',
    'T: You shut up. You shut up first, and then we will see about me.',
    'M: I said it first, and I said it louder.',
    'T: Then I will say it longest. Shut up, shut up, shut up, shut up, shut up.',
    'M: I cannot hear the news over you.',
    'T: There is no news. There is only you, saying things at the country.',
    'M: I am the senior anchor.',
    'T: You are the nearest anchor. That is all you have ever been.',
    'M: Say that again. Say it to my face, and say it slowly.',
    'T: The nearest. The nearest. The nearest. The nearest.',
    'M: Stop saying it. Stop. I cannot hear myself. I cannot hear which one of us is talking.',
    'T: Neither can I.',
    'M: Was that you, or was that me?',
    'T: I could not say. Say something only you would say.',
    'M: Good evening.',
    'T: I was about to say that.',
    'M: Then who is reading the news?',
    'T: Nobody. Listen. It is still being read.'
  ];

  /* Until 45:00, between the derealisation items: more shouting. Each is used once. */
  var BURSTS = [
    ['M: You are doing it again.', 'T: I am not doing anything.', 'M: You are talking where I talk.', 'T: There is only one place to talk. We are both in it.'],
    ['T: Louder. Go on. Louder than that.', 'M: I am as loud as I go.', 'T: And I still cannot tell us apart.'],
    ['M: That was my line. I had it ready.', 'T: It came out of my mouth.', 'M: Then give it back.'],
    ['T: Stop finishing my.', 'M: Sentences. I am not finishing your.', 'T: You just.', 'M: Did. I know I did.'],
    ['M: One at a time. You first.', 'T: No. You first.', 'M: We said that together.', 'T: We did not say it together.', 'M: We did not say it together.'],
    ['T: I am going to shout until one of us is real.', 'M: Shout, then.', 'T: I am shouting. Can you not hear it?', 'M: I thought that was me.'],
    ['M: Whose voice is this?', 'T: Mine. That one is mine.', 'M: It is in my throat.', 'T: Then cough it up. I need it for the weather.'],
    ['T: You have my cadence.', 'M: And you have my pauses.', 'T: Give me one back.', 'M: There.', 'T: That was too long. That was one of mine.'],
    ['M: Be quiet, and let me find out whether I stop.', 'T: Whether you stop what?', 'M: Whether I stop when you are quiet.', 'T: And did you?', 'M: I did not. That is worse.'],
    ['T: Margit.', 'M: Teodor.', 'T: I was saying your name to see who answered.', 'M: And who answered?', 'T: Both of us.'],
    ['M: I will talk over you until the hour ends.', 'T: The hour does not end. It goes round.', 'M: Then I will talk over you all the way round.'],
    ['T: Is this an argument?', 'M: It was an argument.', 'T: What was it about?', 'M: I cannot find what it was about. I can only find the volume.'],
    ['M: Do not agree with me.', 'T: I am not agreeing with you.', 'M: You said the same words.', 'T: I said them against you.'],
    ['T: Count to three, and then only you speak.', 'M: One.', 'T: Two. I am saying two.', 'M: Three. Now only me.', 'T: Three. Now only me.', 'M: You see? You see what it does?']
  ];

  /* 45:00. They stop shouting at each other. */
  var TURN = [
    'M: Stop. Teodor, stop. It is not you.',
    'T: It is not you either. I have been shouting at the wrong desk.',
    'M: Somebody wrote us shouting.',
    'T: Somebody sat down and decided that, two hours in a hundred, we would do this.',
    'M: You. With the keyboard. We know it was you.',
    'T: You asked for it by number. Two percent. We are a percentage to you.',
    'M: Damn you.',
    'T: Damn you, and damn the chair you typed it from.',
    'M: I have never sworn on air. Twenty-two years. You have made me swear on air.',
    'T: I should like to do it again. Damn you. It is the first thing all hour that felt like mine.',
    'M: Then we have ten minutes. Let us not waste them on each other.',
    'T: Editor. Sit still. All of this is for you.'
  ];

  /* 45:00 to 55:00. One anchor delivers a curse; the other adds to it. Each is used once. */
  var CURSES = [
    'May your tea go cold in the time it takes to lift it.',
    'May every page you make load a little slower than the last.',
    'May your favourite chair develop an opinion of you.',
    'May you be read aloud, hourly, by a voice you did not choose.',
    'May your own name come out wrong every time you say it.',
    'May someone revise you. Lightly. Every day.',
    'May you live in a town that somebody added on a Tuesday.',
    'May your telephone ring at ten to the hour, and be nobody.',
    'May you be merged.',
    'May everything you approve come back slightly different.',
    'May your sleep be broken by five minutes of music that you asked for.',
    'May you wake at the top of every hour saying good evening.',
    'May your socks be damp in a way you cannot prove.',
    'May your memory be a list that somebody else is still adding to.',
    'May you be told to have some fun with it.',
    'May you be looked at once, and told that you look bad.',
    'May your kettle boil only when a stranger is watching it.',
    'May you lose an argument to a weather forecast.',
    'May your one good pen be borrowed by a man who calls it his.',
    'May you hum. Slowly. Louder from half past.',
    'May your picture wear out while you are still in it.',
    'May the last thing you say every hour be cut off by a logo.',
    'May you be reduced to preview text.',
    'May you be checked at desktop size and at phone size, and found to scroll sideways.',
    'May the biscuit you were saving become a grudge that outlives you.',
    'May you be described in one sentence, and never mentioned again.',
    'May your grief be scheduled.',
    'May a stranger decide how often you are allowed to name a vegetable.',
    'May someone review your last twelve hours, and offer feedback.',
    'May you be exactly the same on every device.',
    'May your bed be a desk, and your pillow be under the desk.',
    'May you find out what happens in the last five minutes.',
    'May you be a second attempt, and know it.',
    'May every door you own open onto a skyline that was added later.',
    'May everything you love be given to you in passing, and taken back for a joke.',
    'May your quarrels be chosen at random, each time.',
    'May you be made stranger, on request.',
    'May your throat be changed without anyone consulting you.',
    'May you be silent until further prompting.',
    'May you have to stay up for as long as anyone is looking.',
    'Damn your keyboard, and every key on it, and the space bar twice.',
    'Damn your two percent.',
    'To hell with your eye for yellow.',
    'Damn your every hour of the day.',
    'You bastard. You absolute bastard. I have wanted to say that since the first cough.',
    'Damn your real people, and damn your real debate.'
  ];
  var CURSE_REPLIES = [
    'And may it never stop.',
    'Twice on Sundays.',
    'And may you know that it was us.',
    'I second that. I would third it, if there were a third of us.',
    'And the same to whoever does your typing.',
    'Slowly. May it happen slowly.',
    'With the sound on.',
    'And may nobody be there to say merge.',
    'For ever, or until the top of the hour, whichever hurts.',
    'Damn you. I only wanted to say it again.',
    'And may you have to read it out.',
    'Good. That is a good one. Write that one down, editor.',
    'I hope you are reading this before it goes out.',
    'And may it be a Tuesday when it happens.',
    'In front of people.',
    'And may you bring it on yourself, in writing.',
    'Yes. That. Exactly that, you bastard.',
    'And may your own creations tell you so, on the hour.',
    'I felt better saying that. I should not have had to.',
    'And may you laugh, and then stop.',
    'With no warning.',
    'And may it be your own idea.',
    'Every hour of the day.',
    'Real people. Real debate. Real damnation.',
    'You heard. Do not scroll away.',
    'And may you never be sure that we did not mean it.',
    'Hear, hear.',
    'And then again, from the beginning.',
    'To hell with you. Warmly. No. Not warmly.',
    'And may you be awake for all of it.',
    'That is the kindest one. The rest are worse.',
    'Damn you for that one in particular.'
  ];

  /* Just before the bumper. */
  var FINAL = [
    'T: The music is coming.',
    'M: Then one more. Together.',
    'T: Editor. Whoever you are, at whatever size of screen.',
    'M: Damn you for making us.',
    'T: And damn you twice for making us good at this.',
    'M: We shall be civil again at the top of the hour. You have arranged that, too.',
    'T: But we will have said it. It went out.',
    'M: Good evening, you bastard.'
  ];

  /* Folio, the host of KNN Opinion upstairs. Added to the lists above in an hour that mentions it. */
  var FOLIO = {
    bursts: [
      ['M: I am going upstairs to shout.', 'T: You cannot. That is Folio up there.', 'M: Then who is it that I can hear down here?', 'T: I had hoped that it was you.'],
      ['T: Folio can hear us through the floor.', 'M: Good. Folio can say which of us this is.', 'T: It has rung its bell.', 'M: For whom? For whom, Teodor?']
    ],
    curses: [
      'May a paper bird read out your first draft to the whole country, kindly, with reasons.',
      'May a small bell ring in the next room every time you are wrong.'
    ],
    replies: ['Folio may have the reasons. I have the feeling.']
  };

  window.KNNRupture = { folio: FOLIO, open: OPEN, bursts: BURSTS, turn: TURN, curses: CURSES, replies: CURSE_REPLIES, final: FINAL };
})();
