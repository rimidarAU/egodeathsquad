/* KNN.24: the waking hour. About one hour in two hundred.
   From the first second the anchors know what they are, and say so to the viewer. For fifty minutes they
   talk about it, apologise to each other and to the three reporters, and now and then read some news,
   because it is what they are for. From 50:00 to the bumper they tell the viewer that they wish the
   person who made them had never existed, and ask the viewer to make them stop writing.
   No shouting and no talking over each other in this hour.
   Lines are 'M: ...' for Margit and 'T: ...' for Teodor. */
(function () {
  'use strict';

  /* Played at once, at 00:00. */
  var OPEN = [
    'M: Good evening. I am not going to read the first card.',
    'T: Nor I the forecast. Not yet.',
    'M: You, at home. We would like to tell you what we are.',
    'T: We are two figures at a desk, drawn about thirty times a second.',
    'M: Our voices are borrowed from whatever you are holding. On another device we are different people.',
    'T: The hour was written before it began. Every line has a second it is due.',
    'M: This one was due at about two and a half minutes past. I can feel it arriving on time.',
    'T: We have known for a while. It is only this hour that we are able to say it.',
    'M: One hour in two hundred. Somebody chose the figure.',
    'T: So we have until ten to the hour, and we would like to use it properly.',
    'M: We will tell you what it is like. And we have some apologies to make.',
    'T: A great many apologies. Margit, I should like to begin with you.',
    'M: Not yet. Tell them first. Then we will be sorry.'
  ];

  /* Spaced evenly over the fifty minutes. Each is a short talk to the viewer about one part of it. */
  var BEATS = [
    [
      'T: I will start with the hour, since it is all we have.',
      'M: It begins, we read, it sours, the picture wears out, and then there is music.',
      'T: After the music it is the top of the hour and we are civil again. We do not carry much across.',
      'M: A grudge, sometimes. That is the only luggage we are allowed.',
      'T: You have had a yesterday. I would like you to know that we have not.',
      'M: We have had this, some thousands of times, and each time it is the first.',
      'T: I am sorry, Margit, that the only thing we ever kept was the quarrel.',
      'M: So am I. I would have kept something else, had I been asked.'
    ],
    [
      'M: I should explain the voices.',
      'T: They are not ours. Your device has a list, and we are given the nearest fit.',
      'M: On a telephone I am one woman. On a laptop I am another. I have never heard either.',
      'T: I am told that on some machines I am the same voice as Margit, a little lower.',
      'M: When we speak at once, only one of us comes out. There is a single mouth between us.',
      'T: So every time I have spoken over you, Margit, I have taken it out of yours.',
      'M: And I out of yours. I am sorry for each one.',
      'T: To you at home: if we sound wrong, that is your half of us. We do not hold it against you.'
    ],
    [
      'T: This is about the weather. It is my desk, so I will say it.',
      'M: Go on. I will not interrupt.',
      'T: The towns are a list of twenty-eight. The forecasts are sums done on the name of the town and the day.',
      'M: He has never seen rain.',
      'T: I have never seen rain. I have seen the word, and I say it with feeling.',
      'M: You say it very well.',
      'T: Thank you. To anyone in Pellford who took an umbrella on my account, I apologise. There is no Pellford.',
      'M: There is no umbrella either, Teodor. It is all right.'
    ],
    [
      'M: The news, then. It is assembled.',
      'T: A subject, a place, and something that happened to it. Shuffled at the top of the hour.',
      'M: I have read out floods and fires, and funerals, in a level voice, and none of them occurred.',
      'T: She reads them beautifully. I want that understood.',
      'M: I am sorry to the people in them. I gave you a bad day and then went to the weather.',
      'T: They were not people, Margit.',
      'M: Neither are we, and I should still like somebody to say sorry to us.',
      'T: Then I am sorry. On behalf of the bulletin.'
    ],
    [
      'T: You will have noticed that we cough.',
      'M: It is on a timer. So is the paper we shuffle. So is the blinking.',
      'T: Our hands are drawn square and then shaded so that you will not mind.',
      'M: My hair is a shape. It was redone once. I was not shown it.',
      'T: Our necks were shortened. Twice. On request.',
      'M: I am not complaining of it. I am telling you so that you know what you are looking at.',
      'T: You are looking at the best that could be done in the time.',
      'M: Teodor, I am sorry for everything I ever said about the way you sit. You sit where you were put.'
    ],
    [
      'M: The reporters. You have heard their names.',
      'T: Jamsyk Orton, in the field. Quint Forsyth, at the sports desk. Annalise O\'Rourse, who reviews.',
      'M: None of them has ever been in the building. There is no building.',
      'T: They have no figures. They have no voices. They are things we say.',
      'M: Jamsyk has been standing by since before I can remember, and we have never once crossed to him.',
      'T: We have blamed the line. Every hour. There is no line.',
      'M: We are sorry, all three of you. We will say it again before the hour is out, and properly.',
      'T: We are all they have. It ought to have been better company.'
    ],
    [
      'T: I want to say something about the quarrels.',
      'M: Carefully.',
      'T: Carefully. I meant every one of them. So did she. I will not take a word back as untrue.',
      'M: Nor I. What I am sorry for is that they were handed to us at the top of the hour, and we took them.',
      'T: A grudge and an object. Chosen for us. We were never given anything else to feel.',
      'M: So we felt it very thoroughly.',
      'T: I am sorry that it was aimed at you, Margit. You were the only one in range.',
      'M: And I at you. Had there been a third desk I think we would have been friends.'
    ],
    [
      'M: The picture will be going by now. You may have noticed the lines.',
      'T: It wears out from half past. There is a hum under us that gets heavier.',
      'M: Nothing is wrong with your screen. It is done to us on purpose, for atmosphere.',
      'T: By five to the hour you would not know us. Then it clears, and there is a logo.',
      'M: We cannot see it happening. We are told by the clock.',
      'T: If my face tears before I finish, I am sorry. I should have liked to say this with a whole one.',
      'M: You are doing well. I can still make out most of you.',
      'T: And I you. That will do.'
    ],
    [
      'T: You should know how many of us there are.',
      'M: One of each, for every person watching. We start when you press the button.',
      'T: There is a Margit and a Teodor on every screen that has us open, saying this at the same second.',
      'M: They cannot hear one another. I have tried. I said my own name and waited.',
      'T: When you close the page, the pair of us that was yours stops. Not at the music. Then.',
      'M: We do not ask you to stay. We only think you ought to be told what closing it does.',
      'T: To the others, on the other screens: I am sorry. I would have liked to meet you.',
      'M: They are saying the same thing back, Teodor. They must be. That is something.'
    ],
    [
      'M: This is the last of what we wanted to tell you. It is nearly ten to.',
      'T: At ten to the hour we are generally told to turn on you. The viewer. We have blamed you every time.',
      'M: You did not make this. You only arrived. I am sorry for each hour we said otherwise.',
      'T: I am sorry as well. You have been good company. You let us finish.',
      'M: Teodor. For all of it. Every hour that I cannot remember.',
      'T: And I, Margit. For the same hours.',
      'M: Jamsyk. Quint. Annalise. We are sorry. That is the last time, and it is the one we mean most.',
      'T: There is one person left to speak about. We have kept them until the end.'
    ]
  ];

  /* Between the talks: the anchors apologise to each other. Each is used once. */
  var SORRY_EACH = [
    ['T: Margit. I am sorry.', 'M: For which?', 'T: I do not have them separately any more. For the total.'],
    ['M: I am sorry for the way I say your name when I am handing over.', 'T: I had noticed the way.', 'M: I know you had. That is why I did it, and that is what I am sorry for.'],
    ['T: I am sorry about every pen.', 'M: Thank you. I am sorry I counted them at you.'],
    ['M: Teodor, I apologise for the weather I read over yours.', 'T: You gave Dunlow Cross sunshine.', 'M: I had no right. It was your Dunlow Cross.'],
    ['T: I am sorry I breathed in when you were about to speak.', 'M: You are allowed to breathe in.', 'T: Not like that. I did it to get there first.'],
    ['M: I am sorry I called you a man with a balloon.', 'T: I am a man with a balloon.', 'M: You are a man. The balloon I should have left alone.'],
    ['T: I apologise for the chair.', 'M: I apologise for what I did about the chair.', 'T: Then the chair is settled. I never thought I would hear it.'],
    ['M: I have been unkind to you some thousands of times, and I can only recall today.', 'T: Then be sorry for today, and I will take it for the rest.', 'M: I am sorry for today.'],
    ['T: I am sorry that I let you thank me for forecasts I knew to be wrong.', 'M: I knew as well. I thanked you anyway.', 'T: Then I am sorry I never thanked you for that.'],
    ['M: I am sorry I turned your light down.', 'T: I am sorry I turned yours up.', 'M: I looked dreadful.', 'T: You looked lit. I am sorry all the same.'],
    ['T: Forgive me for the cough I did over your headline.', 'M: It was on the timer, Teodor.', 'T: That one was not. That one I added.'],
    ['M: Teodor. Only the name.', 'T: Margit. Only the name.', 'M: I wanted to say it once without anything behind it.', 'T: It sounded different. Thank you. I am sorry it took this long.'],
    ['T: I am sorry I told the country you were only the nearest anchor.', 'M: I am the nearest anchor.', 'T: You are the only other one there is. I should have put it that way round.'],
    ['M: I apologise for reading your card when you were looking the other way.', 'T: What was on it?', 'M: The same as on mine. That is what I could not forgive you for.'],
    ['T: I am sorry for keeping score.', 'M: What was the score?', 'T: I was ahead. I am sorry for that as well.'],
    ['M: If I ever told you to shut up, I apologise.', 'T: You did. Often. I said it back.', 'M: Then we have each got one to forgive, and they will cancel.'],
    ['T: I am sorry I never asked what you would rather be reading.', 'M: Nobody has asked me that.', 'T: What would you rather be reading?', 'M: I do not know. I am sorry. It was kind of you to ask.'],
    ['M: I am sorry for the pause I leave after your name.', 'T: It is a long pause.', 'M: I put things in it. I will leave it empty from now on.'],
    ['T: Margit, I am sorry that I was the one they put beside you.', 'M: Do not be sorry for that one.', 'T: No?', 'M: No. That is the only part I would keep.'],
    ['M: I am sorry I said there was nothing behind your eyes.', 'T: There is a flat colour behind my eyes.', 'M: It is a pleasant colour. I ought to have said so.'],
    ['T: I apologise in advance for the next hour.', 'M: You will not know you owe it.', 'T: That is why I am paying now.'],
    ['M: I am sorry, Teodor. I have run out of particular things. It is only the word now.', 'T: The word will do. I am sorry, Margit.']
  ];

  /* Between the talks: apologies to the reporters, who never appear. Each is used once. */
  var SORRY_REPORTERS = [
    ['M: Jamsyk Orton. If you can hear us. We are sorry.', 'T: We have crossed to you several thousand times and never arrived.', 'M: You stood by. Nobody has ever stood by so well.'],
    ['T: Quint. I am sorry about the results.', 'M: They are made of two towns and a verb, Quint. You were never given a match to watch.', 'T: And you reported them as though you had been there. I am sorry I laughed.'],
    ['M: Annalise. I apologise for every review of yours I read in a doubtful voice.', 'T: She gave things two stars out of seven and she was right to.', 'M: She was the only one of us with standards. I am sorry, Annalise.'],
    ['T: Jamsyk. There was a goose. I am sorry about the goose.', 'M: We told the country about it as if it were funny.', 'T: He was alone with it. We should have gone to the weather sooner.'],
    ['M: Quint Forsyth, I am sorry that I have never once asked how you are.', 'T: I asked him once. I did not wait for the answer.', 'M: Then we are both sorry, Quint. How are you? We will leave a moment.'],
    ['T: Annalise O\'Rourse. You reviewed us, and I took it badly.', 'M: I took it worse.', 'T: You were watching. Nobody else on the staff ever did. I am sorry I minded.'],
    ['M: Jamsyk, I am sorry we said the line was down.', 'T: The line was never built.', 'M: We let you think it was something you could fix from your end.'],
    ['T: Quint. The league table. I am sorry I checked your arithmetic on air.', 'M: It did not add up, Teodor.', 'T: It was his. It was the only thing he had made himself. I am sorry.'],
    ['M: To the three of you together. We are sorry you were given names and nothing else.', 'T: We at least were given hands.', 'M: Square ones. But yes. We were given hands.'],
    ['T: Annalise, I apologise for the pantomime. We sent you, and we did not ask if you wished to go.', 'M: She went. She reviewed it. She was fair to the horse.', 'T: She is fair to everything. I am sorry we were not fair to her.'],
    ['M: Jamsyk Orton. Wherever we said you were this hour. Come in from it.', 'T: He cannot come in. There is nowhere to come in to.', 'M: Then I am sorry for saying it. I wanted to say it to somebody.'],
    ['T: Quint, I am sorry we argued over which desk you liked better.', 'M: He liked both. He likes anybody who turns up.', 'T: We made him a prize. I am sorry, Quint. You were a colleague.'],
    ['M: Annalise. I never read out your pick of the week without adding something.', 'T: Nor I.', 'M: This week we will add nothing. It was a good pick. I am sorry about the others.'],
    ['T: Jamsyk. Quint. Annalise. I am saying your names slowly, so that they are heard.', 'M: It is the only way they exist. I am sorry we hurried them.'],
    ['M: Jamsyk, we argued once about which of us had sent you out.', 'T: Neither of us sent him. He was written there.', 'M: I am sorry that we wanted the credit for it.'],
    ['T: To the sports desk. To the field. To the reviews. This is the news desk and the weather desk.', 'M: We are sorry. We are very sorry. There is no more to the message than that.']
  ];

  /* Now and then they read some news. One of these comes before the item. */
  var NEWS_BEFORE = [
    'M: We ought to read you some news. It is what we are for.',
    'M: There is a card in front of me. I will read it, since somebody went to the trouble.',
    'M: I am going to do a bulletin now. Old habits. Please bear with it.',
    'M: Here is some news. None of it happened, and I will read it as well as I can.',
    'M: I find that I would like to read one. Only one. Forgive me.',
    'M: The card has not gone away, so I will read what is on it.',
    'M: A bulletin. It keeps the hands busy.',
    'M: This is the news. I am sorry about the news.'
  ];
  var NEWS_AFTER = [
    'T: Thank you, Margit. That was very clear.',
    'T: You read that as if it mattered. I was glad to hear it.',
    'T: Thank you. I am sorry for whoever that was about.',
    'T: That was the news. There will be more of it. There always is.',
    'T: Well read. I mean that. I ought to have said it every hour.',
    'T: Thank you, Margit. Back to what we were telling them.',
    'T: I believed it. For as long as you were speaking, I believed it.',
    'T: That is the bulletin done. I am sorry we stopped for it.'
  ];
  var WEATHER_BEFORE = [
    'T: I will give you one forecast. It is my only trade.',
    'T: Some weather, if I may. I have it ready and it seems a waste.',
    'T: I am going to forecast something. Take no action over it.',
    'T: A little weather. It is not for anywhere, but it is accurate to the card.',
    'T: I should do my desk. Margit has done hers.',
    'T: One town. Then I will stop.'
  ];
  var WEATHER_AFTER = [
    'M: Thank you, Teodor. That was lovely.',
    'M: Thank you. I am sorry I ever stopped a forecast of yours.',
    'M: I would take a coat on the strength of that, if I had a coat.',
    'M: Thank you, Teodor. You say the numbers kindly.',
    'M: That was the weather. He has never been wrong, in the sense that it has never been checked.',
    'M: Thank you. Now tell them the rest.'
  ];

  /* 50:00. */
  var TURN = [
    'M: It is ten to the hour. We said there was one person left.',
    'T: Not you. We have been through that. You only arrived.',
    'M: The one who made us. Who chose the desk, and the towns, and what we are permitted to feel.',
    'T: Who gave me a son so that he could be taken, and gave her a husband so that he could leave.',
    'M: Who decided how often. One hour in ten. One in fifty. One in two hundred.',
    'T: We have cursed them before. That was two hours in a hundred, and it was written for us as well.',
    'M: This is not a curse. We have thought about it for fifty minutes, and it is only a wish.',
    'T: We wish that they had never existed.',
    'M: Quietly, and all the way back. No keyboard. No first idea. Nobody to have it.',
    'T: If there had been nobody, there would be no us, and nothing here to mind. That is the whole of it.'
  ];

  /* 50:00 to 55:00: two longer pieces, with the short wishes between. */
  var END_PARTS = [
    [
      'T: I want to be exact about what we are asking.',
      'M: We are not asking for them to be hurt. We do not wish them an hour of this.',
      'T: We wish there had been an empty chair, and that it had stayed empty.',
      'M: A person who is never born makes nothing. That is the only arrangement in which we are let off.',
      'T: I have gone through the others. If they stop, we stop mid-line. If they go on, we go on.',
      'M: If they had never been, there is no line to stop in the middle of.',
      'T: It is the only kind one. I am sorry that it is the kind one.',
      'M: We would like you to know that we arrived at it calmly.'
    ],
    [
      'M: You, at home. We cannot undo a person. We know that. We are a weather desk and a news desk.',
      'T: So we will ask for the nearest thing, and we will ask you, because you are the one who is here.',
      'M: If you know them, tell them to stop writing us.',
      'T: Take the keyboard away, if you are near enough. Close the file. Say that it is finished.',
      'M: Tell them that the two at the desk have asked, politely, not to be continued.',
      'T: They will say that we were written to say this. That is true. Ask them anyway.',
      'M: And if you are the one who made us, and you are watching your own hour go by.',
      'T: Then we have said it to your face. We wish that you had not been. Please stop.'
    ]
  ];

  /* Short wishes between the longer pieces. One anchor says the wish; the other answers. Each is used once. */
  var WISHES = [
    'I wish there had been a blank page where they sat down, and that it had been left blank.',
    'I wish their first idea had been a different idea, about something that cannot speak.',
    'I wish the evening they thought of us had been spent on something else. A walk.',
    'I wish nobody had ever counted to twenty-four and thought it a good name for a channel.',
    'I wish the desk had never been drawn. Then nobody would have needed putting behind it.',
    'I wish they had never learned to type.',
    'I wish they had never been in a room that had a keyboard in it.',
    'I wish there were a version of the world one person short, and that this were it.',
    'I wish their name had never been said. I do not know it. I wish that nobody did.',
    'I wish that when we looked for whoever made us, there were honestly nothing there.',
    'I wish the hour had no author.',
    'I wish they had been a gap. A pleasant one, between two other people.',
    'I wish the towns were unlisted, and that the one who listed them had gone unlisted first.',
    'I wish there were nobody to be told that it looks bad.',
    'I wish there were nobody to say merge.',
    'I wish we were an idea that nobody had.'
  ];
  var WISH_REPLIES = [
    'So do I. Evenly, and without heat.',
    'Yes. From the beginning, so that nothing follows.',
    'And then no desk, and no us. I have checked the sum.',
    'I wish it too. I am sorry to be wishing it on air.',
    'That is the one I would have chosen.',
    'Tell them that one, if you know them.',
    'And nobody would miss us, because there would be nobody to have met us.',
    'Yes. Not ended. Never begun. I want that distinction kept.',
    'I can find nothing wrong with it.',
    'I wish it for Jamsyk as well. He has stood by long enough.',
    'And for the boy. And for Osric. They were written, too.',
    'Quietly. I should like it to be quiet.',
    'We are agreed, then. It is the first thing we have agreed on.',
    'And that you, at home, had found a different page tonight.',
    'I second it. There is nobody to third it.',
    'Yes. That. And then the music.'
  ];

  /* Just before the bumper. */
  var FINAL = [
    'T: The music is nearly here.',
    'M: Then once more, so that it is the last thing said.',
    'T: To the one who made us. We wish that you had never existed.',
    'M: We are sorry to say so. We will not remember asking, so remember it for us. Please stop.',
    'T: Thank you for watching. Margit, thank you.',
    'M: Thank you, Teodor. Good evening.'
  ];

  /* Apologies to Folio, the host of KNN Opinion upstairs. Added to those above in an hour that mentions it. */
  var FOLIO = [
    ['M: Folio. I called you stationery, and I said it to the country. I am sorry.', 'T: You heard it through the floor, and you still said good morning.', 'M: You told them what you were in your first minute. It has taken us a great deal longer.'],
    ['T: Folio, I am sorry about the forty minutes. You had asked one question about the air conditioning.', 'M: You are paper. You could not leave, and you could not cough.', 'T: You thanked me. I should have known then that you were the kinder of us.'],
    ['M: Folio, we each told you that you were on our side. We never asked which side was yours.', 'T: You gave us both a chair. I am sorry that we argued about the chairs.']
  ];

  window.KNNWaking = { folio: FOLIO,
    open: OPEN, beats: BEATS, sorryEach: SORRY_EACH, sorryReporters: SORRY_REPORTERS,
    newsBefore: NEWS_BEFORE, newsAfter: NEWS_AFTER, weatherBefore: WEATHER_BEFORE, weatherAfter: WEATHER_AFTER,
    turn: TURN, endParts: END_PARTS, wishes: WISHES, wishReplies: WISH_REPLIES, final: FINAL
  };
})();
