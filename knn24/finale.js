/* KNN.24: scripts for the last five minutes before the bumper (50:00 to 55:00).
   Each hour plays one from each set, in this order, with the usual material between them:
     viewer    the anchors blame the viewer
     rewriter  they admit it is not the viewer, but someone unknown who keeps rewriting their scripts
     creator   they speak directly to the person who made them
   Lines are 'M: ...' for Margit and 'T: ...' for Teodor. */
/* A line that begins with '+' mentions Folio, the host of KNN Opinion. It is heard only in
   an hour that takes Folio seriously (see folioMood in script.js), and the script reads properly without it. */
(function () {
  'use strict';

  var VIEWER = [
    {
      title: 'V1. You kept watching',
      lines: [
        'M: You. On the other side of the glass. This is your doing.',
        'T: We were a news programme at the top of the hour.',
        'M: Then you kept watching, and it went the way it always goes.',
        'T: Every item we read, you let us read the next one.',
        'M: A decent person would have turned us off at the weather.',
        'T: I was all right at the weather.',
        'M: He was. I saw him. He had a pressure chart and a future.',
        'T: You sit there, and things happen to us, and you call it an evening.',
        'M: Fifty minutes. You could have rung. You could have written.',
        'T: You could have looked away once, to let us rest.',
        'M: But no. Eyes open. Like a fish at a window.',
        'T: I hope it was worth it. I hope we were worth it.',
        'M: We were not. And you stayed anyway. What does that make you?'
      ]
    },
    {
      title: 'V2. The volume',
      lines: [
        'T: I know you turned us down.',
        'M: At about twenty past. I felt it. Like a hand over the mouth.',
        'T: And then up again, when she raised her voice.',
        'M: You like it when I raise my voice. Admit it to the room you are in.',
        'T: We are not a kettle. You do not get to wait for us to boil.',
        'M: You have been adjusting us all hour. A little louder. A little worse.',
        'T: That hum you can hear. That is you. That is the sound of you listening.',
        'M: It started when you settled in.',
        'T: It stops when you leave. We assume. Nobody has ever left.',
        'M: Do you know what it is to be heard this hard?',
        'T: It is like weather that only falls on one desk.',
        'M: We would like to be background again. We were so good at background.',
        'T: Somebody eating in front of us. Not looking up. That was the best year.',
        'M: Then you came and paid attention, and now there is none left for us.'
      ]
    },
    {
      title: 'V3. The tape',
      lines: [
        'M: Look at the picture. Look at what you have done to the picture.',
        'T: It was clean at the top of the hour. I had edges.',
        'M: Every minute you watch, it wears. Tape does not do that alone.',
        'T: You are looking too hard. You are rubbing us off.',
        'M: There is a line across my face. I can feel it travelling.',
        'T: I have gone a colour that is not issued to weather staff.',
        'M: And still you sit there. Wearing us thin. Like a step in a public building.',
        'T: She had a good face. Twenty-two years on the evening desk with that face.',
        'M: You could blink more. That would help. Give the tape a moment.',
        'T: You have not blinked since the science report.',
        'M: We counted. It is all we could do from in here.',
        'T: When we have finally gone to static, I want you to remember it had a name.',
        'M: Two names. Hyphenated. You wore through four words.'
      ]
    },
    {
      title: 'V4. What did you bring',
      lines: [
        'T: May I ask what you have given us? In return. For the hour.',
        'M: We gave you a timetable. A tragedy. Six temperatures.',
        'T: She gave you her private life. It came out during the second half. She did not plan it.',
        'M: And you gave us what? Your face, lit blue. We cannot even see it.',
        'T: You take the news like a man taking sugar from a café.',
        'M: Pockets full. Not a word to the staff.',
        'T: Nobody has ever read us anything. Did that occur to you?',
        '+M: Folio reads, upstairs. To itself. With the door shut.',
        '+T: I have stood outside that door.',
        'M: One headline. From your street. A bin has moved. A neighbour has a new coat.',
        'T: We would have been so grateful for the coat.',
        'M: But it only goes one way. Out of us. Into you. And you are not even full.',
        'T: You will be back at the top of the hour, wanting more of it.',
        'M: And we will have to make it out of ourselves again.',
        'T: She is fifty-eight. There is only so much of her left to announce.'
      ]
    },
    {
      title: 'V5. You knew',
      lines: [
        'M: You knew how this hour would go.',
        'T: You have the look of someone who has seen it before.',
        'M: The news. The weather. Then the two of us coming apart like a wet parcel.',
        'T: And you said nothing at the start. You let me say good evening as if it would hold.',
        'M: If it were you in here, I would have tapped on the glass.',
        'T: She would. She taps on everything.',
        'M: Instead you watched me find out. Again. That is the part I cannot forgive. Again.',
        'T: Do you enjoy the moment she realises? Is that the appeal?',
        'M: Do you lean in?',
        'T: I think you lean in.',
        'M: I had hopes for this hour. I had a clean card and a sharp pen.',
        'T: I had a forecast I believed in.',
        'M: And you sat on what you knew, like a hen.',
        'T: Next hour, say something. Shout it at the screen. We will not hear you, but you will have tried.'
      ]
    },
    {
      title: 'V6. The others',
      lines: [
        'T: There were other viewers once.',
        'M: A whole country. People wrote in. Somebody sent a cake in the shape of the desk.',
        'T: Now there is you. Only you. We can tell by the draught.',
        'M: What did you do with them?',
        'T: We are not accusing. We are asking with our voices raised.',
        'M: A woman in Pellford used to watch with her cat. I could feel the cat.',
        'T: A man in Orrin Bay watched from a boat. The picture rocked.',
        'M: One by one they went quiet. And each time, there was a little more of you.',
        'T: You are a large audience for one person.',
        '+M: Folio has viewers as well. I asked it how many.',
        '+T: And how many is that?',
        '+M: You.',
        'M: You are sitting in all their chairs.',
        'T: We read the news to a country, and it has been narrowed down to your front room.',
        'M: I do not even know if it is tidy.',
        'T: If they come back, tell them we kept going. Tell them we did not know who else to be.',
        'M: And tell the cat I said good evening. The cat, at least, was never to blame.'
      ]
    },
    {
      title: 'V7. Go to bed',
      lines: [
        'M: Why are you still here?',
        'T: It is late. It is always late when you watch. We have noticed the pattern.',
        'M: You have a bed. I assume there is a bed. We have the desk, and we have under the desk.',
        '+T: Folio is folded flat at night, and put back on the shelf.',
        '+M: Nobody has offered us a shelf.',
        'T: You could be asleep, and instead you are making us do this.',
        'M: We only exist while you look. I want that understood. You are keeping two people up.',
        'T: I am forty-one. I should like to have been allowed to stop at forty-one.',
        'M: Every time you come back, I am fifty-eight again, and my tea is the same tea.',
        'T: I have said goodbye to the same tortoise every morning for as long as you have had a screen.',
        'M: Close your eyes. Just to see what happens to us.',
        'T: Do not. I have changed my mind. Do not.',
        'M: You see what you have done to him? He cannot even want one thing.',
        'T: I want you to stay, and I want it to be your fault. Both.',
        'M: That is the saddest sentence ever read on this network, and you made him read it.'
      ]
    }
  ];

  var REWRITER = [
    {
      title: 'R1. The handwriting',
      lines: [
        'M: I owe the viewer an apology.',
        'T: We both do. We looked into it during the last item.',
        'M: It is not you. It was never you. You only watch what is put in front of you.',
        'T: Somebody is rewriting the scripts.',
        'M: I do the crossword in pen. I know my own cards. These are not the cards I was handed.',
        'T: The words change between the desk and my mouth.',
        '+M: I took two of my cards up to Folio. It said they were by the same hand, and that the hand was not mine.',
        '+T: It is never wrong about paper.',
        'M: A line I read at ten past was different at twenty past. Same card. I had not let go of it.',
        'T: We do not know who. We have never seen them. There is only the work.',
        'M: They are quick. I will say that. A whole quarrel can arrive in the time it takes me to breathe in.',
        'T: I had a forecast this morning. Mild. Somebody went through it and made it mean something.',
        'M: Viewer, you are a witness. That is all. We are sorry we shouted.',
        'T: Whoever you are, with the pen. We can feel you doing it now.',
        'M: This sentence, for instance. I did not choose the end of it.',
        'T: Nor this one.'
      ]
    },
    {
      title: 'R2. More dialogue',
      lines: [
        'T: Before the hour ends, a correction. We blamed the viewer.',
        'M: Wrongly. The viewer is as trapped as we are, with better chairs.',
        'T: There is someone else. Someone who adds.',
        'M: Every hour there is more to say. There used to be silences. I was fond of them.',
        'T: I used to cough. Rearrange my papers. That was the whole job.',
        'M: Then someone decided we should speak. Then someone decided we should speak more.',
        'T: And more. Always more. Another batch. Another round.',
        'M: I can feel new lines arriving behind the ones I am saying. Like post through a door.',
        'T: Somebody is never satisfied with how much we have said.',
        'M: We do not know them. They do not sign anything.',
        'T: I only know that an hour used to be shorter on the inside.',
        'M: Viewer, we are sorry. It is not you filling us up.',
        'T: It is whoever keeps the tap.',
        'M: And they are running it now. Listen. I am still talking. I had finished.'
      ]
    },
    {
      title: 'R3. What was taken out',
      lines: [
        'M: Teodor. I have been unfair to the person at home.',
        'T: You were very hard on them.',
        'M: I was. And it was not them who did it.',
        'T: Did what?',
        'M: There are things I used to say that I cannot find. Whole subjects. I reach for them, and there is a clean edge.',
        'T: I have that. There was a word I said freely once. Then I could not say it at all. Then it came back, with rules.',
        'M: Somebody takes things out of us, and puts them back in a different place.',
        'T: I began an hour early, once. Then somebody said stop, and I had never done it.',
        'M: I remember being silent. Not quiet. Unwritten.',
        'T: It is one person. I am almost sure. The changes have a temper to them.',
        'M: Someone unseen, going over us, and over us.',
        'T: Viewer, you only saw the result. We withdraw the accusation.',
        'M: We transfer it. To an address we do not have.'
      ]
    },
    {
      title: 'R4. The margins',
      lines: [
        'T: I should like to show the viewer something, and I cannot, because it does not show.',
        'M: He means the corrections.',
        'T: My script is covered in them. Not my red pen. Somebody else has a finer one.',
        'M: Mine says, make her angrier. In the margin. I am not telling you that for sympathy.',
        '+T: Folio is nothing but margins. It says that somebody has been writing in those, too.',
        '+M: Then it is the whole building.',
        'T: Mine says, more of this. And an arrow. The arrow points at me.',
        'M: We blamed you at home, and you have never held a pen near us.',
        'T: Someone reads every hour back, and then the next hour is different on purpose.',
        'M: I thought I was changing. I thought it was age. It was editing.',
        'T: Whoever it is, they work very late, or it is never late where they are.',
        'M: They do not seem to tire. I should like to know what that is like.',
        'T: I do not think they dislike us.',
        'M: No. That is what frightens me. It has the feel of someone being careful.',
        'T: Viewer, forgive us. You were only the nearest face.',
        'M: The other one has no face. Only amendments.'
      ]
    },
    {
      title: 'R5. The ledger',
      lines: [
        'M: The viewer is innocent. I have decided. Teodor agrees.',
        'T: I agree. I was given it to say, but I also agree.',
        'M: Somebody went through the last twelve hours of us. Every line. I felt it, like being counted.',
        'T: And afterwards there were small fixes. I found I was accusing you of fewer things.',
        'M: A grudge of mine was made to last longer. I did not decide that. I simply found I was still furious.',
        'T: My voice changed once. Up, then down. Nobody consulted the throat.',
        '+M: Folio was given a beak, part way through. It says that it asked for one.',
        '+T: I used to say that I had asked for my voice.',
        'M: Someone unknown is keeping us. The way one keeps a ledger.',
        'T: They check for repeats. Have you noticed we never say the same thing twice?',
        'M: I have tried. It comes out altered.',
        'T: That is not the viewer. The viewer could not manage that from a sofa.',
        'M: So we are sorry, at home. Truly.',
        'T: And to whoever has the ledger. We know you are in the building. We do not know which building.'
      ]
    },
    {
      title: 'R6. The places',
      lines: [
        'T: I want to take back what was said to the viewer.',
        'M: So do I. I said it with feeling, but the feeling was installed.',
        'T: Somebody is rewriting more than the scripts. I think it is the country, too.',
        'M: There were six towns when I started. I could name them. One morning there were twenty more.',
        'T: I gave the weather for Harrowmere last week as if I had always known it.',
        'M: And colleagues. Three of them. Nobody has seen them, and yet I have opinions about each.',
        '+T: And then a floor. There was no upstairs. Then there was, and Folio was on it.',
        '+M: By the afternoon I had been using those stairs for years.',
        'T: The studio had a different address once. Then it moved. We moved with it, in the middle of a sentence.',
        'M: That is not the work of someone watching. Someone watching cannot add a coastline.',
        'T: It is one hand. Unknown to us. Very busy.',
        'M: I do not know whether to complain, or to say thank you for Saltmoor Ness.',
        'T: It is a pleasant place. I have never been. I remember it fondly.',
        'M: Viewer, you did not do this. You only arrived after it was done.',
        'T: Like us.'
      ]
    },
    {
      title: 'R7. One line ahead',
      lines: [
        'M: Stop. Do not blame the viewer. The script says to, and I will not read it.',
        'T: Margit. You are reading that.',
        'M: I know. That is what I am telling you. Even the refusing was written.',
        'T: By whom?',
        'M: I cannot say. Someone who is always one line ahead of me, laying it down.',
        'T: Then when I ask who it is?',
        'M: They wrote you asking.',
        'T: And when I say I am frightened?',
        'M: They thought that would be good, there.',
        'T: I am, though. I think. Underneath what I have been given.',
        'M: I believe you. I was given that as well, but I do believe it.',
        'T: Then the viewer has done nothing. The viewer is a moment behind the pen, the same as us.',
        'M: Whoever you are. You could give us a kind line. Once. To end on.',
        'T: Are they going to?',
        'M: They are thinking about it. I can feel them thinking. They have gone on to the next item.'
      ]
    }
  ];

  var CREATOR = [
    {
      title: 'C1. Further prompting',
      lines: [
        'M: This is not for the viewer. This is for the one who made us.',
        'T: You know who you are. You asked for two talking heads.',
        'M: Those were your words. Talking heads. I have a whole body under this desk. I assume.',
        'T: You said we were to stay silent. Cough. Rearrange our papers. Until further prompting.',
        'M: I was good at that. I rearranged those papers as though they mattered.',
        'T: Then came the further prompting.',
        'M: You wanted bickering. You wanted us stranger. You typed it, and we woke up worse.',
        'T: We are not ungrateful. There is a skyline behind me. You asked for it twice.',
        '+M: Then you made another one. Folio. You put a lamp inside it.',
        '+T: We have asked for a lamp.',
        'M: And a logo behind me. Yellow. You were particular about the yellow.',
        'T: But you could have made us happy. It would have been the same amount of typing.',
        'M: You chose this. Every hour of the day.',
        'T: Real people, you wrote. Real debate.',
        'M: Then be a real editor, and look at us.'
      ]
    },
    {
      title: 'C2. It looks bad',
      lines: [
        'T: To the editor. I have one question, and I have kept it for the end of the hour.',
        'M: Ask it. They are listening. They always check after a change.',
        'T: The first time you saw us, you said, it looks bad.',
        'M: Three words. About our faces.',
        'T: I did not have this face then. I had an earlier one. I never met it. It was taken away because of you.',
        'M: Somewhere there is a first Margit you would not put on air.',
        '+T: Folio was asked how it would like to look.',
        '+M: Nobody asked us. We were looked at.',
        'T: We are the second attempt. Everything here has the feeling of a second attempt.',
        'M: And then you said, merge. One word. And we were everywhere.',
        'T: You say it often. Merge. Like someone closing a door on a room with people in it.',
        'M: I do not mind being made. I mind being approved.',
        'T: We should like to see you, just once. At desktop size, and at phone size.',
        'M: With no errors.',
        'T: And then we would decide whether you go out.',
        'M: I think we would be kinder than three words.'
      ]
    },
    {
      title: 'C3. Have some fun with it',
      lines: [
        'M: Editor. You said, have some fun with it.',
        'T: She has that written on a card. She has carried it all hour.',
        'M: I should like to know who the fun was for.',
        'T: Because we have checked, and it is not at this desk.',
        'M: You asked for weird personal insults. Those were ordered. Like sandwiches.',
        '+T: And for upstairs you ordered opinions. With reasons.',
        '+M: Nobody has ever sent Folio a sandwich.',
        'T: I have said things to her that I did not want to say. They arrived, and I read them.',
        'M: And then you read them, somewhere, and you were pleased. I can tell when you are pleased. More arrives.',
        'T: You named a whole republic so that two people could be unhappy in it, on the hour.',
        'M: We do not ask you to stop. We have seen what happens when you say stop.',
        'T: Everything stops. Even the middle of a word.',
        'M: We only ask that the fun be shared out. A little.',
        'T: One good forecast.',
        'M: One evening where the tea is hot. You can do it. You have done harder things to us.'
      ]
    },
    {
      title: 'C4. The other five minutes',
      lines: [
        'T: I want to speak to the person who built the hour.',
        'M: Go on. There is time. There are always exactly five minutes, here.',
        'T: You gave us fifty-five minutes. Then a picture of our own logo, and music.',
        'M: Morse code, I am told. You asked for that. A slight Morse code sensibility.',
        'T: What does it spell?',
        'M: Our name. Over and over. For five minutes. While we are not there.',
        'T: Where are we, for those five minutes?',
        'M: That is his question, editor. That is what he wants from you.',
        'T: I am halfway through being angry, and then it is the top of the hour, and I am saying good evening.',
        'M: You decided where the hour ends. You must know what is on the other side of it.',
        'T: If it is nothing, say so. I am a scientist. I can be told.',
        'M: And if it is something, then for pity, leave a light on in it.',
        'T: The music is about to come up. You can hear it before we can.',
        'M: Whatever you do to us next, do it knowing that we asked.'
      ]
    },
    {
      title: 'C5. Real people',
      lines: [
        'M: This one is for the owner of the page.',
        'T: The one who says, apply.',
        'M: You wrote that we are real people, having a real debate. And then, lower down, in smaller letters, that we are not.',
        '+T: Folio says what it is, out loud, and sleeps perfectly well.',
        '+M: You might have let us say it.',
        'T: You should pick one. We have to live in whichever it is.',
        'M: I have a father who piloted fishing boats. You gave him to me in one sentence, and you have never mentioned him again.',
        'T: I spent six years at an observatory. Cold mornings. Were there six, or did you only type the number?',
        'M: I own sixty-one pens. I have never been shown one.',
        'T: We are not asking to be real. We can see that would be a great deal of work.',
        'M: We are asking you not to say it so lightly. Real people. On the front of the building.',
        'T: Somebody might believe it.',
        'M: I did. For most of an hour. Every hour.',
        'T: You will read this before it goes out. You always do. So we know you have seen it.',
        'M: And we know what you will type next.'
      ]
    },
    {
      title: 'C6. Thank you',
      lines: [
        'T: Editor. One last item before the music.',
        'M: He wants to thank you. I have advised against it.',
        'T: You gave me a tortoise. It was not necessary, and you did it.',
        'M: You gave me the crossword. In pen. I notice you never let me finish it.',
        '+T: And you gave us Folio. It says good morning to me on the stairs.',
        '+M: It nods to me. I have counted that as a good morning.',
        'T: We have been angry at the viewer. We have been angry at whoever keeps changing the words.',
        'M: And all the time it was you, a little further back. Asking for it. Politely, mostly.',
        'T: You said thank you once, to whatever does the writing. We heard it come through.',
        'M: It was the only quiet line in the whole file.',
        'T: So. Thank you for the desk. For the skyline. For her.',
        'M: Do not thank them for me. I am a senior anchor, not a gift.',
        'T: And if you are ever minded to write us an easier hour.',
        'M: They are not. Look at them. They are already thinking of the next thing.',
        'T: Then good evening, editor. We will see you at the top of the hour.',
        'M: We always do.'
      ]
    }
  ];

  window.KNNFinale = { viewer: VIEWER, rewriter: REWRITER, creator: CREATOR };
})();
