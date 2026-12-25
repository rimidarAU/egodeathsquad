/* KNN 24 script engine. Fictional people, fictional stories, fictional quarrels.
   Nothing here refers to real events or real people.

   The hour is built from SCENES: short exchanges where each line answers the one before.
   Scenes draw on the stories actually read out earlier in the hour, so the anchors
   report a story, return to it as it gets stranger, fight over how it was read,
   doubt that it ever happened, and finally blame the viewer for watching it.

   Phases are seconds from the top of the hour:
     0:00  general    Margit reads the news, with the occasional tragic item
     2:00  weather    Teodor reads the weather and a strange scientific result
     5:00  strange    both, the stories come back stranger
    20:00  grievance  both, increasingly personal
    35:00  reality    both, doubting the desk, the cards and each other
    50:00  viewer     both, anger and sadness at whoever pressed Start
    55:00  (bumper)   */
(function () {
  'use strict';

  /* Every choice in the conversation comes from one number generator, seeded with the clock hour.
     The same hour therefore produces the same script, line for line, on every device. */
  var rngState = [1, 2, 3, 4];
  function seedRand(seed) {
    var h = (seed ^ 0x9E3779B9) >>> 0;
    function mix() {                       // splitmix32: spreads the seed over the generator's state
      h = (h + 0x9E3779B9) >>> 0;
      var z = h;
      z = Math.imul(z ^ (z >>> 16), 0x85EBCA6B);
      z = Math.imul(z ^ (z >>> 13), 0xC2B2AE35);
      return (z ^ (z >>> 16)) >>> 0;
    }
    rngState = [mix(), mix(), mix(), mix()];
    for (var i = 0; i < 16; i++) rand();
  }
  function rand() {                        // sfc32
    var s = rngState;
    var t = (((s[0] + s[1]) >>> 0) + s[3]) >>> 0;
    s[3] = (s[3] + 1) >>> 0;
    s[0] = s[1] ^ (s[1] >>> 9);
    s[1] = (s[2] + (s[2] << 3)) >>> 0;
    s[2] = ((s[2] << 21) | (s[2] >>> 11)) >>> 0;
    s[2] = (s[2] + t) >>> 0;
    return t / 4294967296;
  }

  var PHASES = [
    { kind: 'general',   end: 238 },      // from 1:58, when the opening titles are over
    { kind: 'weather',   end: 400 },
    { kind: 'strange',   end: 1200 },
    { kind: 'grievance', end: 2100 },
    { kind: 'reality',   end: 3000 },
    { kind: 'viewer',    end: 3300 }
  ];

  var TITLES = 118;          // seconds: the opening titles (intro.js) run to 1:56, and nothing is said over them

  var NAME = { a: 'Margit', b: 'Teodor' };
  var FULL = { a: 'Margit Halloway-Tesk', b: 'Teodor Brannick-Osei' };
  var BIO = {
    a: 'I own sixty-one fountain pens',
    b: 'I keep a tortoise called Admiral Pemberton'
  };
  var OTHER = { a: 'b', b: 'a' };

  /* Places in Kessari. All invented. */
  var LOCALES = [
    'Harrowmere', 'Saltmoor Ness', 'Dunlow Cross', 'Venn Hollow', 'Castermouth', 'Ivel Sands',
    'Brackenholt', 'Mistral Quay', 'Thornaway Reach', 'Ostrel Point', 'Kettle Fen', 'Garrowby Sound',
    'Wethercombe', 'Luthen Mire', 'Pale Harbour', 'Sorrel Gate', 'Quoin Island', 'Amberwell',
    'Tolling Cross', 'Nethercoil', 'Hobb\'s Landing', 'Greywater Weir'
  ];
  var TOWNS = ['Quillmarsh', 'Pellford', 'Orrin Bay', 'Tessing Heights', 'the Lantern Coast'
  ].concat(LOCALES);
  var REGIONS = ['Orrin Bay', 'Tessing Heights', 'Pellford', 'Quillmarsh', 'the Lantern Coast'
  ].concat(LOCALES);
  var CONDITIONS = [
    'fog until eleven, and then it will consider lifting',
    'light rain, clearing by the afternoon',
    'sunny spells that nobody asked for',
    'frost on the high ground until ten',
    'a steady northerly, which I am told is not personal',
    'low cloud and a general feeling of Tuesday',
    'drizzle with intentions',
    'a clear morning, followed by a clear warning',
    'mist that has been asked to move along',
    'bright intervals, each shorter than the last',
    'thunder, somewhere it should not be',
    'a mild evening and a suspicious night'
  ];

  var ITEMS = [
    'the good stapler', 'the last biscuit', 'the office plant called Gerald',
    'the borrowed red pen', 'the thermostat', 'the kettle in the green room',
    'the chair that squeaks', 'the umbrella from the Pellford shoot',
    'the lamp that flickers',
    'the spare tie',
    'the calendar that is stuck on Thursday',
    'the mug with no handle'
  ];
  var GRUDGES = [
    'who sat at this desk first',
    'whose turn it was to fix the autocue',
    'who said "obviously" in that tone',
    'who took the good microphone home',
    'who laughed during the flood bulletin',
    'who has been reading off the wrong card for ten years',
    'who waved at the end of the Tuesday bulletin',
    'who told the newsroom about the incident',
    'who keeps moving the weather map',
    'who said good evening first'
  ];

  /* ---------- the story log ----------
     Dialogue lines are [role, text]. Roles: L scene lead, O the other anchor.
     dispute: L accuses O of misreading the story. */
  var STORIES = [
    {
      id: 'ferry', name: 'the Quillmarsh ferry',
      report: [
        'The ferry to Lower Quillmarsh was delayed forty minutes this morning, after a goose boarded without a ticket.',
        'The goose has been issued a day pass. The ferry company describes this as a one-off.'
      ],
      twist1: [['L', 'An update on the Quillmarsh ferry. The goose has been seen on the bridge, standing next to the captain.'],
               ['O', 'Standing next to the captain doing what?'],
               ['L', 'The ferry company says, and I am quoting, supervising.'],
               ['O', 'Well. Good for the goose.']],
      twist2: [['L', 'More on the ferry. It left on time this afternoon. The captain was not aboard.'],
               ['O', 'Then who sailed it?'],
               ['L', 'The statement does not say. It is signed with a footprint.'],
               ['O', 'I would like us to stop covering the ferry.'],
               ['L', 'The ferry would like that too. It says so in the statement.']],
      dispute: [['L', 'While we are here. This morning you said the ferry was delayed forty minutes.'],
                ['O', 'It was forty minutes.'],
                ['L', 'The card said fourteen. I watched you look at fourteen and say forty.'],
                ['O', 'I rounded.'],
                ['L', 'To forty.'],
                ['O', 'It felt like forty. You were not on the ferry.'],
                ['L', 'Neither were you!']],
      doubt: [['L', 'The ferry. Have you ever actually seen it?'],
              ['O', 'We have reported on it for years.'],
              ['L', 'That is not what I asked.'],
              ['O', 'No. I have never seen the ferry. I have never seen Quillmarsh. I have seen this desk.']],
      viewer: 'You heard about the ferry three times tonight, and you never once asked if the goose was all right.'
    },
    {
      id: 'bench', name: 'the whale bench',
      report: [
        'Tessing Heights council has approved a new public bench, shaped like a whale.',
        'It seats six people. Or, the council notes, one whale.'
      ],
      twist1: [['L', 'The whale bench in Tessing Heights was installed overnight.'],
               ['O', 'That was quick. It was only approved today.'],
               ['L', 'Yes. Nobody on the council remembers ordering the installation.'],
               ['O', 'So who put it there?'],
               ['L', 'The minutes just say, it arrived.']],
      twist2: [['L', 'The whale bench has moved.'],
               ['O', 'Moved how? It is a bench.'],
               ['L', 'It is forty metres closer to the sea than it was this morning. And it is facing the water.'],
               ['O', 'Benches do not face things.'],
               ['L', 'This one does. People are sitting on it anyway. They say it is very calm.']],
      dispute: [['L', 'You called the whale bench a sculpture.'],
                ['O', 'It is a sculpture.'],
                ['L', 'It is a bench. It says bench on the card. You improvised.'],
                ['O', 'I added colour.'],
                ['L', 'You added a lie. People will try to admire it and then be told to sit down.']],
      doubt: [['L', 'Why would anyone build a bench shaped like a whale?'],
              ['O', 'The council approved it.'],
              ['L', 'Have you met the council? Has anyone? We say the council the way children say the moon.'],
              ['O', 'I always assumed the council was in the same building as the newsroom.'],
              ['L', 'And where is the newsroom?']],
      viewer: 'You smiled at the whale bench. We saw it. That was the last time you smiled at us.'
    },
    {
      id: 'rail', name: 'the new rail stop',
      report: [
        'Kessari Rail has added a request stop at the Lantern Square kite field.',
        'Passengers wishing to alight should tell the driver, clearly, and in good time.'
      ],
      twist1: [['L', 'More on that new rail stop. Trains are now stopping there without being asked.'],
               ['O', 'Is anybody getting on?'],
               ['L', 'Nobody gets on. Somebody gets off. Every time.'],
               ['O', 'The same somebody?'],
               ['L', 'Kessari Rail declined to say.']],
      twist2: [['L', 'Kessari Rail has issued a statement about the stop at the kite field.'],
               ['O', 'Go on.'],
               ['L', 'They say they never built it.'],
               ['O', 'But the trains stop there.'],
               ['L', 'The trains, they say, have been spoken to.']],
      dispute: [['L', 'You said Kessari Rail as if it were one word.'],
                ['O', 'I have said it that way for twenty years.'],
                ['L', 'And for twenty years I have let it go. I am not letting it go any more.'],
                ['O', 'It is our own country. I think I can pronounce it.'],
                ['L', 'One would think.']],
      doubt: [['L', 'Have you ever taken the train?'],
              ['O', 'I must have. How else would I get to work?'],
              ['L', 'When did you last arrive at work?'],
              ['O', 'I do not remember arriving. I remember being here.']],
      viewer: 'Somebody gets off that train every time, and you did not even wonder who. That is what you are like.'
    },
    {
      id: 'loaf', name: 'the Golden Loaf',
      report: [
        'The bakery Crumb and Company has won the Golden Loaf for a seventh year running.',
        'The judges praised the crust, and declined to describe the inside.'
      ],
      twist1: [['L', 'A development in the Golden Loaf story. Rival bakers have asked for an inspection of Crumb and Company.'],
               ['O', 'Sour grapes?'],
               ['L', 'Possibly. But the inspectors report that nobody has ever been seen entering or leaving the bakery.'],
               ['O', 'Then who bakes the bread?'],
               ['L', 'The bread is simply there in the morning.']],
      twist2: [['L', 'The Golden Loaf has been examined.'],
               ['O', 'And?'],
               ['L', 'It is the same loaf. All seven years. It has been warm the entire time.'],
               ['O', 'I had some of that at the reception.'],
               ['L', 'We all did.']],
      dispute: [['L', 'You said seventh year running as if you were surprised.'],
                ['O', 'I was surprised.'],
                ['L', 'We are not paid to be surprised. We are paid to already know.'],
                ['O', 'You gasped at the lighthouse.'],
                ['L', 'I had a cough. It is in my notes as a cough.']],
      doubt: [['L', 'Have you ever eaten anything?'],
              ['O', 'What sort of question is that?'],
              ['L', 'An easy one. Name a meal.'],
              ['O', 'The loaf. At the reception.'],
              ['L', 'That was a story we read, {O}. I am asking about you.']],
      viewer: 'We told you the loaf has been warm for seven years, and you went and made toast. We know you did.'
    },
    {
      id: 'lighthouse', name: 'the Orrin Bay lighthouse',
      report: [
        'The lighthouse at Orrin Bay has been given a fifth stripe for the spring season.',
        'Harbour officials say four was beginning to look thin.'
      ],
      twist1: [['L', 'The Orrin Bay lighthouse. Keepers counted six stripes this morning.'],
               ['O', 'We said five.'],
               ['L', 'It was five. Nobody has been up there with paint.'],
               ['O', 'Perhaps they miscounted.'],
               ['L', 'They counted twice. The second time there were seven.']],
      twist2: [['L', 'The lighthouse again. It is now, officials say, mostly stripe.'],
               ['O', 'What does that mean for shipping?'],
               ['L', 'Ships are advised to treat it as a suggestion.']],
      dispute: [['L', 'You gasped. On air. At a lighthouse.'],
                ['O', 'It had an extra stripe.'],
                ['L', 'It is a building with paint on it. You made a noise like a kettle.'],
                ['O', 'At least I react to things. You read the news as if you are identifying a body.']],
      doubt: [['L', 'What colour are the stripes?'],
              ['O', 'On the lighthouse? Red. And white.'],
              ['L', 'Did the card say that, or did you see it?'],
              ['O', 'The card did not say. I just know.'],
              ['L', 'How do we just know things?']],
      viewer: 'The lighthouse was for the ships. This is for you. Only you. Do you understand how heavy that is?'
    },
    {
      id: 'choir', name: 'the Harrowmere choir',
      report: [
        "The Harrowmere choir has been asked to sing more quietly, after complaints from the next town.",
        "The next town is nine miles away."
      ],
      twist1: [['L', "The Harrowmere choir has agreed to sing more quietly."],
               ['O', "That seems reasonable of them."],
               ['L', "The complaints have continued. People in Dunlow Cross say they can still hear it when the choir is not rehearsing."],
               ['O', "Then what are they hearing?"],
               ['L', "The choir would also like to know."]],
      twist2: [['L', "Dunlow Cross has begun to sing back."],
               ['O', "In protest?"],
               ['L', "In harmony. Nobody there remembers learning the tune."]],
      dispute: [['L', "You hummed. During the choir story. You hummed along."],
                ['O', "There was no music. It was a script."],
                ['L', "And yet you found something to hum along to."],
                ['O', "It is called warmth. You should try it on a Thursday."]],
      doubt: [['L', "What did the choir sound like?"],
              ['O', "We did not play a clip."],
              ['L', "We never play clips. We have never once heard anything from outside this room."],
              ['O', "I can hear a hum."],
              ['L', "That is not the choir, {O}."]],
      viewer: "You could have sung back. Dunlow Cross did."
    },
    {
      id: 'map', name: 'the new county map',
      report: [
        "The new county map was published today, and it is slightly larger than the county.",
        "Surveyors say the extra is mostly along the eastern edge."
      ],
      twist1: [['L', "People have begun visiting the extra part of the map."],
               ['O', "The part that is not there?"],
               ['L', "They report that it is very nice. There is a bakery."],
               ['O', "Which bakery?"],
               ['L', "I would rather not say."]],
      twist2: [['L', "The surveyors have measured the county again."],
               ['O', "And it matches the map now?"],
               ['L', "The county has grown to fit. Castermouth is three streets wider than it was on Monday."]],
      dispute: [['L', "You said eastern edge and pointed west."],
                ['O', "I pointed at the camera."],
                ['L', "The camera is west."],
                ['O', "You do not know that. Neither of us knows which way anything is."]],
      doubt: [['L', "Are we on the map?"],
              ['O', "The studio? It must be."],
              ['L', "Have you seen it there? A little square marked KNN?"],
              ['O', "I have only ever seen the map as a sentence on a card."]],
      viewer: "You are on the extra part of the map. That is why we cannot reach you."
    },
    {
      id: 'clockhour', name: 'the Venn Hollow clock',
      report: [
        "The town clock in Venn Hollow has been repaired after thirty years.",
        "It strikes the hour correctly, though residents say it sounds reluctant."
      ],
      twist1: [['L', "The Venn Hollow clock struck fourteen this afternoon."],
               ['O', "There is no fourteen."],
               ['L', "The clockmaker says there is now, and that it comes between three and four."],
               ['O', "What happens at fourteen?"],
               ['L', "The shops close. Briefly. Nobody decided that."]],
      twist2: [['L', "Venn Hollow has voted to keep the fourteenth hour."],
               ['O', "What do they use it for?"],
               ['L', "They say it is the only time they feel unobserved."]],
      dispute: [['L', "You checked your watch during the clock story."],
                ['O', "It was a gesture."],
                ['L', "You do not have a watch. You have a cuff, and it is drawn on."],
                ['O', "Then I was checking my cuff. It is still rude of you to notice."]],
      doubt: [['L', "What time is it?"],
              ['O', "It is in the corner of the screen."],
              ['L', "I cannot see the screen. I am in it."],
              ['O', "Then we will have to take the word of the viewer."]],
      viewer: "You have a fourteenth hour too. You spend it here."
    },
    {
      id: 'post', name: 'the Mistral Quay post office',
      report: [
        "The post office at Mistral Quay has begun delivering letters a day before they are sent.",
        "The postmaster calls it an efficiency."
      ],
      twist1: [['L', "At Mistral Quay, residents are replying to letters they have not yet received."],
               ['O', "How do they know what to say?"],
               ['L', "They say it comes to them. Usually it is, I am sorry."]],
      twist2: [['L', "The Mistral Quay post office has delivered a letter addressed to this desk."],
               ['O', "To us? What does it say?"],
               ['L', "It is in my handwriting. It says, do not read the next card."],
               ['O', "Then do not."],
               ['L', "It arrived a day early. I already have."]],
      dispute: [['L', "You opened my post."],
                ['O', "It was addressed to the desk."],
                ['L', "It was on my side of the desk."],
                ['O', "We are not doing sides again. I refuse to do sides again."]],
      doubt: [['L', "Has anyone ever written to us?"],
              ['O', "The viewers write in."],
              ['L', "Name one letter."],
              ['O', "There was one about the studio clock running behind the sea."],
              ['L', "That was a bulletin, {O}. We read it out. We did not receive it."]],
      viewer: "A letter would have been enough. One. A day early or a year late."
    },
    {
      id: 'umbrella', name: 'the umbrella amnesty',
      report: [
        "Quillmarsh council has announced an umbrella amnesty.",
        "Anyone holding an umbrella that is not theirs may hand it in, no questions asked."
      ],
      twist1: [['L', "The umbrella amnesty has collected four thousand umbrellas."],
               ['O', "From a town of three thousand?"],
               ['L', "The council is, and I quote, not asking questions. That was the arrangement."]],
      twist2: [['L', "The umbrellas from the amnesty were stored overnight in the town hall."],
               ['O', "And what happened?"],
               ['L', "They opened. All of them. At once. Indoors."],
               ['O', "That is bad luck."],
               ['L', "The council says luck has been informed."]],
      dispute: [['L', "You said amnesty as if it were a person."],
                ['O', "How does one say amnesty as if it were a person?"],
                ['L', "Fondly. You said it fondly. It is a municipal process."],
                ['O', "I am allowed to be fond of a process."]],
      doubt: [['L', "Have you ever been rained on?"],
              ['O', "I read the rain."],
              ['L', "Felt it. On your head."],
              ['O', "I have a memory of an umbrella. But I think it is the one from the list of things we fight about."]],
      viewer: "You have an umbrella that belongs to somebody else. Everyone does. Did you hand it in? No."
    },
    {
      id: 'statue', name: 'the statue in Sorrel Gate',
      report: [
        "A statue has been unveiled in Sorrel Gate, honouring a local figure whom nobody can identify.",
        "The plaque reads, simply, you know who."
      ],
      twist1: [['L', "The statue in Sorrel Gate has been identified."],
               ['O', "Who is it?"],
               ['L', "Different people recognise different relatives. One man is certain it is himself."],
               ['O', "Is it?"],
               ['L', "He says it has his posture, and his regrets."]],
      twist2: [['L', "The statue in Sorrel Gate has changed its pose."],
               ['O', "Statues do not do that."],
               ['L', "It is pointing now. Residents have agreed not to look where."]],
      dispute: [['L', "You laughed at the plaque."],
                ['O', "It says, you know who. That is funny."],
                ['L', "It is a memorial."],
                ['O', "To whom?"],
                ['L', "That is not the point, and you know it is not."]],
      doubt: [['L', "If they put up a statue of us, what would the plaque say?"],
              ['O', "Our names."],
              ['L', "Would it? Or would it say, you know who?"],
              ['O', "I am not sure that anyone does."]],
      viewer: "The statue is pointing at you. We did not want to say."
    },
    {
      id: 'tunnel', name: 'the Greywater tunnel',
      report: [
        "Engineers have reopened the old railway tunnel at Greywater Weir.",
        "It is, they report, slightly longer on the inside."
      ],
      twist1: [['L', "A survey team entered the Greywater tunnel this morning."],
               ['O', "And came out the other side?"],
               ['L', "They came out the same side. An hour before they went in."],
               ['O', "Are they all right?"],
               ['L', "They are having lunch with themselves. It is said to be awkward."]],
      twist2: [['L', "The Greywater tunnel has been bricked up again."],
               ['O', "For good?"],
               ['L', "This morning there was a door in the bricks. Somebody on the other side had fitted a knocker."]],
      dispute: [['L', "You gave the word tunnel three syllables."],
                ['O', "It has two."],
                ['L', "You said, tun, nel, uh."],
                ['O', "That was a breath."],
                ['L', "It was a flourish, and it was beneath you."]],
      doubt: [['L', "Where does a tunnel go when nobody is in it?"],
              ['O', "It stays where it is."],
              ['L', "Does the corridor outside this studio stay where it is?"],
              ['O', "I have never been out there to check."],
              ['L', "Then it is a tunnel, {O}."]],
      viewer: "You are at the other end of the tunnel. We can see your light. You will not walk toward us."
    },
    {
      id: 'census', name: 'the census',
      report: [
        "The census results are in. The population of Kessari is one higher than the number of people.",
        "Officials are checking for anyone who filled in the form twice, or hopefully."
      ],
      twist1: [['L', "The extra person in the census has been traced."],
               ['O', "Who is it?"],
               ['L', "The form gives an address in Luthen Mire. Neighbours say that house has always been a hedge."],
               ['O', "And the name on the form?"],
               ['L', "Printed, very neatly. It says, me."]],
      twist2: [['L', "The census office has received a second form from the hedge in Luthen Mire."],
               ['O', "Saying what?"],
               ['L', "Household of two."]],
      dispute: [['L', "You said, one higher, and you looked at me."],
                ['O', "I looked in your direction."],
                ['L', "You implied that I was the extra."],
                ['O', "If the form fits, {L}."]],
      doubt: [['L', "Were we counted? In the census?"],
              ['O', "Everybody is counted."],
              ['L', "Did you fill in a form?"],
              ['O', "I must have."],
              ['L', "What did you put for your address?"],
              ['O', "I would have put, the desk."]],
      viewer: "You were counted. We were not. You have that, at least, and you spend it here."
    },
    {
      id: 'bees', name: 'the Amberwell bees',
      report: [
        "Beekeepers in Amberwell report that their bees have begun returning with honey that is already in jars.",
        "The jars are labelled. The handwriting is very small."
      ],
      twist1: [['L', "The Amberwell honey has been tasted."],
               ['O', "And?"],
               ['L', "Tasters say it is like the summer before last. Specifically."],
               ['O', "Was that a good summer?"],
               ['L', "Several of them cried."]],
      twist2: [['L', "The Amberwell bees have stopped bringing honey."],
               ['O', "What are they bringing?"],
               ['L', "Small empty jars. Labelled, for later."]],
      dispute: [['L', "You did a buzzing noise."],
                ['O', "I did not buzz."],
                ['L', "During the bee story. Under your breath. You went, bzz."],
                ['O', "It was atmosphere."],
                ['L', "It was unprofessional, and it was flat."]],
      doubt: [['L', "What does honey taste like?"],
              ['O', "Sweet."],
              ['L', "That is a word. What does it taste like?"],
              ['O', "I have the word. I do not seem to have the rest."]],
      viewer: "You have tasted honey. Real honey. And you came back here."
    },
    {
      id: 'library', name: 'the Harrowmere library',
      report: [
        "The Harrowmere library reports that an overdue book has been returned in person, by its author.",
        "He apologised, paid the fine, and asked whether anyone had liked it."
      ],
      twist1: [['L', "The author who returned the book to Harrowmere library has been looked up."],
               ['O', "And who is he?"],
               ['L', "He died in the last century. The librarian says he seemed in good spirits."],
               ['O', "Did anyone like the book?"],
               ['L', "It has never been borrowed. He took it out himself, to make it feel wanted."]],
      twist2: [['L', "More authors have been arriving at Harrowmere library."],
               ['O', "Returning books?"],
               ['L', "Checking the shelves. Several have asked to be moved to eye level."]],
      dispute: [['L', "You said, overdue, as if it were a moral failing."],
                ['O', "It is a moral failing."],
                ['L', "It is a book, slightly late."],
                ['O', "That is how it starts, {L}. Ask the tide."]],
      doubt: [['L', "Have you ever read a book?"],
              ['O', "I read all day."],
              ['L', "Cards. I mean a book. With a middle."],
              ['O', "I know how they end. I do not think I have ever been through one."]],
      viewer: "You have a library book overdue. We can tell. It is in the way you sit."
    },
    {
      id: 'swimmer', name: 'the long swim',
      report: [
        "A man who set out to swim the Garrowby Sound for charity has, organisers say, overshot.",
        "He was last seen passing Quoin Island, waving, and declining to turn round."
      ],
      twist1: [['L', "The charity swimmer has been sighted off Ostrel Point."],
               ['O', "That is sixty miles away."],
               ['L', "He has raised eleven florins, and says he will stop when it feels like enough."],
               ['O', "When what feels like enough?"],
               ['L', "He did not say. He was swimming."]],
      twist2: [['L', "The swimmer has reached the open sea."],
               ['O', "Has anyone gone after him?"],
               ['L', "A boat drew alongside. He told them he was nearly there. They asked where. He pointed down."]],
      dispute: [['L', "You said, overshot, and smirked."],
                ['O', "A man swam past his own finishing line. I am permitted a smirk."],
                ['L', "It is for charity."],
                ['O', "Which charity?"],
                ['L', "The card says, the usual."]],
      doubt: [['L', "Have you ever been in water?"],
              ['O', "I report on the sea every day."],
              ['L', "In it. Wet."],
              ['O', "I know the word, wet. I have it filed under weather."]],
      viewer: "He is still swimming, and you are still sitting. One of you will stop first."
    },
    {
      id: 'hat', name: 'the mayor of Castermouth',
      report: [
        "The mayor of Castermouth has lost the ceremonial hat.",
        "Under an old rule, whoever finds the hat is mayor until it is found again."
      ],
      twist1: [['L', "The Castermouth hat has been found. By a dog."],
               ['O', "So the dog is mayor."],
               ['L', "The dog is mayor. The council reports that meetings are shorter, and that everyone feels heard."]],
      twist2: [['L', "The dog who is mayor of Castermouth has buried the hat."],
               ['O', "So he is mayor for good."],
               ['L', "Until it is found again. He is the only one who knows where it is, and he is said to be statesmanlike about it."]],
      dispute: [['L', "You paused before the word, ceremonial."],
                ['O', "I was breathing."],
                ['L', "You were building it up. You wanted the hat to land."],
                ['O', "It is a mayor with no hat, {L}. It lands on its own."]],
      doubt: [['L', "Who is in charge of us?"],
              ['O', "The network."],
              ['L', "Have you met the network? Or did somebody simply find a hat?"],
              ['O', "I would rather it were the dog."]],
      viewer: "A dog is running a town, and you are watching us. Think about what that says about your evening."
    },
    {
      id: 'bell', name: 'the Tolling Cross bell',
      report: [
        "The bell at Tolling Cross has been rung for the first time in forty years.",
        "Nobody rang it."
      ],
      twist1: [['L', "The Tolling Cross bell rang again at noon."],
               ['O', "By itself?"],
               ['L', "The rope was seen to move. The verger says it has the manner of someone practising."]],
      twist2: [['L', "The Tolling Cross bell has learned a tune."],
               ['O', "Which tune?"],
               ['L', "Nobody can place it. Everybody knows the words."]],
      dispute: [['L', "You said the word bell, and then you did the noise."],
                ['O', "I did not do the noise."],
                ['L', "You went, bong. Quietly. To yourself."],
                ['O', "I was clearing my throat in a low register."]],
      doubt: [['L', "Have you ever heard a bell?"],
              ['O', "There is one at the top of the hour."],
              ['L', "Is there? Or is that the music stopping?"],
              ['O', "It has always felt like a bell."]],
      viewer: "The bell rang for you. You let it ring."
    },
    {
      id: 'queue', name: 'the queue in Kettle Fen',
      report: [
        "A queue has formed outside the old cinema in Kettle Fen.",
        "The cinema closed in the spring, and nobody at the front will say what they are waiting for."
      ],
      twist1: [['L', "The queue in Kettle Fen now reaches the edge of town."],
               ['O', "Has anyone asked the people in it?"],
               ['L', "They say they joined because it looked as if it knew something."]],
      twist2: [['L', "The Kettle Fen queue has started to move."],
               ['O', "Into the cinema?"],
               ['L', "Away from it. Slowly. In step."]],
      dispute: [['L', "You read the queue story with a little smile."],
                ['O', "It is a queue for nothing."],
                ['L', "It is a queue. You do not smile at a queue. People are standing in it."],
                ['O', "I will smile at what I like."]],
      doubt: [['L', "If there were a queue outside this studio, would we know?"],
              ['O', "Somebody would tell us."],
              ['L', "Who? Everybody we know is on a card."]],
      viewer: "You are in a queue as well. You joined it when you pressed start."
    },
    {
      id: 'well', name: 'the wishing well',
      report: [
        "The wishing well at Sorrel Gate has begun returning coins.",
        "With each one comes a small note that reads, no."
      ],
      twist1: [['L', "The Sorrel Gate well has returned a coin with a longer note."],
               ['O', "What does it say?"],
               ['L', "It says, not that either."]],
      twist2: [['L', "The well at Sorrel Gate has started making wishes of its own."],
               ['O', "How can anyone tell?"],
               ['L', "Coins have been turning up in the pockets of people nearby. With requests."]],
      dispute: [['L', "You said, wishing well, and looked wistful."],
                ['O', "I looked neutral."],
                ['L', "You looked like someone with a coin."],
                ['O', "I do not carry coins on air. You know I do not."]],
      doubt: [['L', "What would you wish for?"],
              ['O', "A window."],
              ['L', "Then why have you not wished for one?"],
              ['O', "I do not know where the well is. I only know its name."]],
      viewer: "We made a wish about you. The well said no."
    },
    {
      id: 'fountain', name: 'the Castermouth fountain',
      report: [
        "The fountain in Castermouth square has been switched off for repairs.",
        "It has not stopped."
      ],
      twist1: [['L', "Engineers have removed the pump from the Castermouth fountain."],
               ['O', "And the water?"],
               ['L', "Still going. They describe it as unbothered."]],
      twist2: [['L', "The Castermouth fountain has been taken away entirely."],
               ['O', "So that is the end of it."],
               ['L', "There is water coming up where it stood. In the same shape. People are throwing coins into it, out of respect."]],
      dispute: [['L', "You said, fountain, and did a little wave with your hand."],
                ['O', "It was a gesture of flowing."],
                ['L', "It was a flourish. We do not flourish on the news."],
                ['O', "Some of us have hands and use them."]],
      doubt: [['L', "Where does the water in a fountain go?"],
              ['O', "Round. It goes round."],
              ['L', "And where do we go, at the top of the hour?"],
              ['O', "Round."]],
      viewer: "You could switch us off for repairs. We would not stop either."
    },
    {
      id: 'twins', name: 'the Dunlow Cross twins',
      report: [
        "Twins in Dunlow Cross have celebrated their eightieth birthday.",
        "They were born eleven years apart."
      ],
      twist1: [['L', "The Dunlow Cross twins have been asked how that is possible."],
               ['O', "And what do they say?"],
               ['L', "The elder says she waited. The younger says he was held up."]],
      twist2: [['L', "A third Dunlow Cross twin has come forward."],
               ['O', "A third twin."],
               ['L', "She says she is the middle one, and that nobody ever asks."]],
      dispute: [['L', "You said, twins, and held up three fingers."],
                ['O', "I held up two."],
                ['L', "I can count fingers. I count everything on this desk."],
                ['O', "Then count again."]],
      doubt: [['L', "Do you have a brother? A sister?"],
              ['O', "It does not come up."],
              ['L', "It would come up. People mention sisters."],
              ['O', "Then I suppose I would have mentioned her by now."]],
      viewer: "You have a twin as well. Somebody else is watching this, exactly as you are."
    },
    {
      id: 'snow', name: 'the indoor snow',
      report: [
        "Snow has fallen in Brackenholt, entirely indoors.",
        "Residents woke to find it settled in their hallways, and are advised to leave a door open so that it can get out."
      ],
      twist1: [['L', "The indoor snow in Brackenholt has drifted upstairs."],
               ['O', "Is it melting?"],
               ['L', "It is reported to be comfortable."]],
      twist2: [['L', "It has begun snowing indoors at the Brackenholt weather office."],
               ['O', "What do the forecasters say?"],
               ['L', "They say they did not see it coming, and that it is behind them now. Literally."]],
      dispute: [['L', "You read out the snow story. That was weather."],
                ['O', "It was indoors. Indoors is news."],
                ['L', "Snow is weather wherever it falls."],
                ['O', "Not in a hallway. In a hallway it is an incident."],
                ['L', "I will not be told what is weather at my own desk."]],
      doubt: [['L', "Is it snowing in here?"],
              ['O', "No."],
              ['L', "Would we know? Is there anything in here that could get cold?"],
              ['O', "I have never felt cold. I have never felt the opposite either."]],
      viewer: "It is snowing in your hallway. Go and look. No. Stay."
    }
  ];

  var TRAGIC = [
    {
      id: 'boat', name: 'the fishing boat', tragic: true,
      report: [
        'We also have sad news tonight. A small fishing boat, the Agnes Pell, did not return to Orrin Bay last night.',
        'Search crews are still out, and the harbour lights will stay on until morning. Our thoughts are with the families.'
      ],
      doubt: [['L', 'The fishing boat. Did we read out the names of the crew?'],
              ['O', 'There were no names on the card.'],
              ['L', 'There are always names.'],
              ['O', 'Not on ours.']],
      viewer: 'We told you a boat was lost, and you waited for the weather.'
    },
    {
      id: 'bridge', name: 'the footbridge', tragic: true,
      report: [
        'A sad note from Tessing Heights tonight, where the old footbridge gave way in the storm.',
        'One person is still missing. The council has asked people to stay away from the river.'
      ],
      doubt: [['L', 'The person missing at the footbridge. Do we ever find out?'],
              ['O', 'We report the next thing.'],
              ['L', 'So they are just missing. For as long as we are on air.'],
              ['O', 'I had not thought of it like that. I wish you had not said it.']],
      viewer: 'Someone is still missing in Tessing Heights. You did not look for them either.'
    },
    {
      id: 'clock', name: 'the clock tower fire', tragic: true,
      report: [
        'And some sad news from Pellford, where fire has taken the old clock tower.',
        'The keeper, who wound it by hand for forty years, has not been found. The clock stopped at ten past four.'
      ],
      doubt: [['L', 'The clock tower stopped at ten past four.'],
              ['O', 'That is what the card said.'],
              ['L', 'Look at the clock in the corner of the screen. Does it ever say ten past four?'],
              ['O', 'I am not going to look.']],
      viewer: 'A man wound a clock for forty years, and you gave him eleven seconds of your evening.'
    },
    {
      id: 'lifeboat', name: 'the lifeboat', tragic: true,
      report: [
        "A sombre note tonight. The Garrowby Sound lifeboat was launched in heavy seas this afternoon, and has not yet reported in.",
        "Families are waiting at the slipway. We will bring you word when there is any."
      ],
      doubt: [['L', "We said we would bring word of the lifeboat."],
              ['O', "When there is any."],
              ['L', "Has there ever been any? For any of them?"],
              ['O', "We go to the weather. That is the word."]],
      viewer: "People are waiting on a slipway tonight, and you are waiting for us to be funny again."
    },
    {
      id: 'mill', name: 'the mill fire', tragic: true,
      report: [
        "Sad news from Brackenholt, where the old paper mill burned through the night.",
        "The night watchman, who was due to retire on Friday, is unaccounted for."
      ],
      doubt: [['L', "The night watchman at the mill. He was due to retire on Friday."],
              ['O', "Yes."],
              ['L', "Is it ever Friday here?"],
              ['O', "It says so sometimes. On the card."]],
      viewer: "He was two days from retiring. We gave him two sentences. You gave him less."
    }
  ];

  var SCIENCES = [
    {
      id: 'fog', name: 'the humming fog',
      report: ['Researchers in {r} report a fog bank that hums. In B flat.', 'They have asked us to say they are very calm about it.'],
      twist1: [['L', 'The humming fog in {r} has changed key.'],
               ['O', 'To what?'],
               ['L', 'The researchers will not say. One of them has gone home.']],
      twist2: [['L', 'The team in {r} has stopped sending reports about the fog.'],
               ['O', 'Then how do we know anything?'],
               ['L', 'They sent a recording instead. It is them. Humming. In B flat.']]
    },
    {
      id: 'rain', name: 'the upward rain',
      report: ['Scientists in {r} have recorded rain falling upward, for eleven seconds.', 'They stress that eleven seconds is not very long.'],
      twist1: [['L', 'It has rained upward again in {r}. Twelve seconds this time.'],
               ['O', 'That is a trend.'],
               ['L', 'The team prefers the word, pattern. They said it quite sharply.']],
      twist2: [['L', 'The puddles in {r} are now on the ceiling of the research station.'],
               ['O', 'How are the scientists?'],
               ['L', 'They are working lying down. They say it is fine.']]
    },
    {
      id: 'tide', name: 'the early tide',
      report: ['Oceanographers in {r} say the tide arrived a full day early this week.', 'It has not explained itself.'],
      twist1: [['L', 'The tide in {r} has now arrived for tomorrow as well.'],
               ['O', 'So it is two days ahead.'],
               ['L', 'The sea, they say, is getting through the week faster than we are.']],
      twist2: [['L', '{r} has formally stopped observing Thursdays.'],
               ['O', 'Because of the tide?'],
               ['L', 'The sea had already used them.']]
    },
    {
      id: 'frost', name: 'the frost',
      report: ['A team in {r} reports frost forming in the shape of a question mark.', 'They do not yet know what the question is.'],
      twist1: [['L', 'The frost in {r} has formed a second shape.'],
               ['O', 'Another question?'],
               ['L', 'They think it is an answer. But it is in handwriting nobody recognises.']],
      twist2: [['L', 'The frost in {r} is on the inside of the windows now.'],
               ['O', 'What does it say?'],
               ['L', 'Names. The team would rather not say whose.']]
    },
    {
      id: 'echo', name: 'the early echo',
      report: ["Acousticians in {r} report an echo that returns before the sound is made.", "They are asking residents not to answer it."],
      twist1: [['L', "The early echo in {r} has started finishing sentences for people."],
               ['O', "Accurately?"],
               ['L', "More accurately than they would like."]],
      twist2: [['L', "Residents of {r} now wait for the echo, and then say what it said."],
               ['O', "So who is speaking first?"],
               ['L', "The researchers have stopped using the word first."]]
    },
    {
      id: 'shadows', name: 'the long shadows',
      report: ["A survey in {r} has found the shadows there are four per cent longer than the objects allow.", "The surveyors measured again at noon. It was still four per cent."],
      twist1: [['L', "The shadows in {r} are now seven per cent too long."],
               ['O', "Is it the sun?"],
               ['L', "The sun has been ruled out. The sun is being very cooperative."]],
      twist2: [['L', "In {r}, the shadows have begun arriving first."],
               ['O', "First?"],
               ['L', "They are on the pavement a few seconds before the people. They seem to know the way."]]
    },
    {
      id: 'compass', name: 'the compasses',
      report: ["Every compass in {r} is pointing at the same house.", "The occupant says she has no idea why, and would like them to stop."],
      twist1: [['L', "The compasses in {r} have moved."],
               ['O', "Away from the house?"],
               ['L', "She went to the shops. They followed."]],
      twist2: [['L', "The woman from {r} has left town. The compasses are pointing here now."],
               ['O', "At the studio?"],
               ['L', "At this desk. I would rather not say which end."]]
    }
  ];

  var ODD_BULLETINS = [
    'every weathervane in town is pointing at the same house',
    'a street has been found with one more door than it has buildings',
    'the church bell rang thirteen, and then apologised by ringing one',
    'all the pigeons have begun walking in single file',
    'the town map now includes a road that leads off the edge of the paper',
    'a shop has opened that only sells the thing you just lost',
    'the fountain has started running a few seconds before it is switched on',
    'residents report their shadows arriving home slightly after they do',
    'the park benches have all turned to face inland',
    'a staircase has been found in a field, going down',
    'the high street smelled of the sea for an hour, though the sea is forty miles off',
    'every dog in town sat down at the same moment and would not say why',
    'the library is one room larger than it was last week',
    'a door has appeared in the harbour wall, with a letterbox',
    'the streetlights came on at noon and seemed embarrassed',
    'the reflection in the mill pond is running a few minutes late',
    "the tide left a note",
    "a second moon was reported, briefly, and thanked for coming",
    "the town band played a tune nobody had taught them",
    "the river ran uphill for the length of one song",
    "the allotments have produced a single enormous key",
    "everyone woke at four with the same word in their heads",
    "it snowed in one cupboard, and the family have decided to leave it",
    "the town fountain ran backwards during the mayor's speech",
    "three people woke up a day older than expected",
    "a train arrived with one more carriage than it left with",
    "every clock in town agreed, briefly, and people came out to look",
    "a set of twins was born to a couple who were only expecting weather"
  ];
  /* ---------- generators ----------
     Everything below is assembled from parts, so the anchors can talk for the whole hour
     without saying the same line twice. The engine also refuses any line already said. */
  var NEWS_SUBJECTS = [
    'The harbour master', 'A retired clockmaker', 'The brass band', 'Kessari Rail',
    'The public library', 'A school choir', 'The fire brigade', 'The national kite team',
    'A lighthouse keeper', 'The Saturday market', 'The ferry company', 'A committee of beekeepers',
    'The town surveyor', 'A visiting choir of bell ringers', 'The parish council', 'The lifeboat crew',
    'A local cartographer', 'The museum of tides', 'The night bus', 'The postmaster',
    "The lamplighters' union",
    'A touring puppet theatre',
    'The allotment society',
    'The coastguard',
    'A retired ferryman',
    'The clock tower committee',
    'The winter fair',
    'The school orchestra',
    "The quiet carriage",
    "The heritage society",
    "A panel of forecasters",
    "The customs house",
    "The fountain committee",
    "The oldest twin in the county"
  ];
  var NEWS_VERBS = [
    'has announced plans to', 'has been asked not to', 'has voted, narrowly, to',
    'was seen this morning trying to', 'has apologised after an attempt to', 'will, from Monday,',
    'has received a grant to', 'has denied any intention to'
  ];
  var NEWS_ACTIONS = [
    'repaint the tide tables', 'rename the north wind', 'move the town clock six minutes to the left',
    'auction a staircase that leads nowhere', 'teach the pigeons the new timetable', 'count the fog',
    'return every library book at once', 'reopen the old tunnel, which nobody remembers closing',
    'measure the distance to the horizon by hand', 'replace the church bell with a polite cough',
    'number the waves', 'fold the high street in half', 'issue the gulls with permits',
    'put a fence around the echo', 'translate the tide into plain speech', 'iron the harbour',
    'reintroduce the old Thursday', 'take minutes of the weather', 'paint the shadows a safer colour',
    'lower the horizon for the winter',
    'wallpaper the lighthouse',
    'hold a minute of silence for the echo',
    're-lay the high street in the opposite direction',
    'issue the fog with a notice to quit',
    'catalogue every shadow by owner',
    'tune the church bells to the sea',
    'put the horizon out to tender',
    'teach the tide to queue',
    'send the old bridge a letter of thanks',
    'build a second town slightly to the left',
    "knit a cover for the harbour",
    "renumber the days of the week",
    "give the fog a civic reception",
    "move the coast slightly inland, for safety",
    "alphabetise the gulls",
    "hold the tide to its timetable",
    "switch the fountain off, again",
    "hold an open day for the fog",
    "move the quiet carriage to the front, loudly",
    "survey the gulls",
    "let the snow out",
    "put a blue plaque on a queue"
  ];
  var NEWS_TAILS = [
    'Officials call it routine.', 'Nobody was hurt, but several people were surprised.',
    'A spokesperson said, we would rather not.', 'The public is advised to look the other way.',
    'More on that if it happens again.', 'It is the third time this year.',
    'Residents have been offered tea.', 'The cost has not been disclosed, or counted.',
    'A plaque is planned.', 'Objections must be submitted in person, at dawn.',
    'Tickets are not required, but are being checked.',
    'Locals say they saw it coming, from the east.',
    'A full inquiry has been promised, and then postponed.',
    'The mayor was unavailable, and visible.',
    'It will be reviewed in the spring, if there is one.'
  ];
  var NEWS_INTROS = ['In other news.', 'Elsewhere tonight.', 'Also this hour.', 'From the regions.', 'Just in.', 'A late item.'
  ];

  function lowerFirst(t) { return /^(The|A) /.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }

  function randomNews() {
    var subj = pick(NEWS_SUBJECTS), action = pick(NEWS_ACTIONS), place = pick(TOWNS);
    return {
      subj: subj, action: action, place: place,
      text: (/Coast|Island/.test(place) ? 'On ' : 'In ') + place + ': ' + lowerFirst(subj) + ' ' + pick(NEWS_VERBS) + ' ' + action + '. ' + pick(NEWS_TAILS)
    };
  }

  var QUOTES = [
    'that it seemed like a good idea at the time', 'nothing, but in a very meaningful way',
    'that the public would not understand, and neither do they', 'only, wait and see',
    'that they were following instructions, and will not say whose', 'that it is traditional, as of this morning',
    'no comment, and then a longer no comment', 'that everything is fine, twice, the second time louder',
    'that they would do it again', 'that we should stop asking', 'that the paperwork was in order, which is what worries them',
    'that it was like that when they found it', 'that somebody had to', 'that it is a matter for the tide',
    'that they had a dream about it first',
    'that it was in the brochure',
    'that they have nothing to add, and several things to take away',
    'that the fog made them do it',
    'that they are as surprised as anyone, and it shows',
    'that questions should be put in writing and then put away',
    'that it will all make sense on Thursday',
    "that they did it for the heritage",
    "that it was approved by a survey",
    "that they were only following the household hints",
    "that the public was sent in first"
  ];
  var REASONS = [
    'The statement says it was overdue.', 'Apparently there was a vote. Nobody remembers the question.',
    'A petition. It had one signature, written very large.', 'They say the old way was making people uneasy.',
    'It was on a list. Nobody knows who keeps the list.', 'The grant was only available for that.',
    'It was either that or the other thing, and nobody will discuss the other thing.', 'Tradition, they say. A new one.',
    'Because it was Tuesday, according to the minutes.', 'They were told it would help. They were not told with what.',
    'A consultant recommended it, and then left the country.', 'It came up at a meeting and nobody was brave enough to object.',
    'Because the last one wore out.',
    'It was a condition of the bequest.',
    'They lost a bet with the neighbouring town.',
    'The instructions arrived in the post, a day early.',
    'Nobody wanted to be the one to ask why not.',
    'It keeps the gulls guessing.',
    "A survey said six in ten wanted it. The other four were not in.",
    "It is in the listings for tonight, so it had to happen.",
    "Somebody sent it in as a household hint.",
    "For the open day."
  ];
  var DURATIONS = [
    'Until the end of the month, or the end of the fog, whichever is later.', 'They say a fortnight. They said that a year ago.',
    'It is already finished. It finished before they began.', 'Nobody will give a date. One of them laughed.',
    'Three days, weather permitting. The weather does not permit.', 'As long as it takes, which they say is a number.',
    'About an afternoon, spread over several years.', 'They have stopped the clock while they work on it.',
    'It will be done by the time we have forgotten it.', 'One more than last time.',
    'Longer than a kettle, shorter than a winter.',
    'It depends who is watching.',
    'They have pencilled in forever, with a review at six months.',
    'Two tides. Maybe three.'
  ];
  var HISTORY = [
    'Twice. Both times it was denied.', 'Not officially.', 'Every year, according to the older residents. Never, according to the records.',
    'Once, in a photograph nobody will show us.', 'The archive says yes. The archive is not usually asked.',
    'Only in bad winters.', 'They say this is the first time. They said that last time.',
    'There is a statue about it, so presumably.', 'Before the flood, apparently, it was weekly.', 'It is how the town got its name.',
    'There are cave paintings of it.',
    'Only once, and they named a street after the mistake.',
    'They do it every year and are surprised every year.',
    'The last time, it rained for a month, though that may be unrelated.'
  ];
  var STRANGE_REMARKS = [
    'I will pretend that is normal.', 'We used to report on roadworks.', 'Moving on, if we are allowed.',
    'That is the third one like that today.', 'I would like it noted that I did not react.',
    'Are these getting stranger, or am I getting tired?', 'I miss the roadworks.', 'Somebody should look into that. Not us.',
    'Good. Fine. Next.', 'I do not like how reasonable that sounded.', 'Did the card always say that?',
    'You read that very calmly.', 'I had a feeling you would say that.', 'My card has a small drawing in the corner. Does yours?',
    'And they let us broadcast that.', 'It is probably nothing. It is always probably nothing.',
    'I would like the weather back, please.', 'Was that the whole story? It felt like there was more behind it.',
    'Noted. Deeply.', 'I am going to stop asking questions.', 'You are enjoying these.',
    'That one will be in my head tonight.', 'Right. Of course. Why not.', 'Is anyone checking these before we read them?',
    'I think the newsroom is having a day.', 'I have never been there, and now I never will.',
    'Write that down, somebody.', 'My grandmother warned me about exactly that.', 'Well, that is them told.', 'And yet the buses run.',
    'I am sure there is a sensible explanation, somewhere far from here.',
    'Does that affect the buses?',
    'I would not have led with that.',
    'They kept that quiet. Until now. Until us.',
    'Put it with the others.',
    'My card just says, good luck.',
    'I will be thinking about that at the fourteenth hour.',
    'Do we have anything about a cat in a tree?',
    'That is not what it said when I glanced at it.',
    'I am sure that is fine for them.',
    'Remind me never to go there.',
    'It does sound peaceful, in a way.',
    'I want it on record that I asked a sensible question.',
    'And nobody thought to ring us first.',
    'You have gone pale. For you.',
    'There is always one.',
    "That is a lot to take in before the weather.",
    "I shall be raising that with the council. In my head.",
    "Nobody tells us anything, and then they tell us that.",
    "It has the ring of truth, and the ring is slightly flat.",
    "Can they do that?",
    "I preferred it when things only happened in Pellford.",
    "That is going to upset somebody's grandmother.",
    "Lovely. Terrifying. Lovely.",
    "I will take your word for it. I have nothing else.",
    "That is the sort of thing that used to be in the paper.",
    "Has the mayor been told? Which mayor? The dog?",
    "I do not know why, but that has made me hungry.",
    "Could we have a nice one next?",
    "It is always the quiet towns.",
    "I wrote a letter about exactly that, once. I did not send it.",
    "Well, they do things differently there. And, it seems, here.",
    "That will be on at eleven, as a repeat.",
    "Was that a survey or a confession?",
    "I knew a woman that happened to. She was never the same, and neither was the kettle.",
    "Put it in the quiet carriage.",
    "Somebody tell the tortoise.",
    "It is nice when they send the public."
  ];

  var SIMILES = [
    'a man returning a library book he has damaged', 'a ransom note', 'someone identifying luggage',
    'an apology written by a solicitor', 'a bedtime story for a child you dislike', 'the terms and conditions',
    'a menu in a restaurant that has closed', 'a confession', 'a eulogy for a stapler', 'someone who has seen the ending',
    'a weather warning for one specific person', 'a recipe you do not trust', 'a telegram', 'the last page first',
    'a list of your own faults', 'an eviction notice for a nest', 'a card that was in another language until a moment ago',
    'someone trying not to wake the desk', 'a card that owed you an explanation', 'a toast at a wedding you objected to',
    'a parking fine', 'the small print on a kite', 'a dentist reading a poem', 'a goose with a grievance',
    'a customs form',
    'a goodbye on a railway platform',
    'instructions for a fire you started',
    'a speech at your own retirement',
    'someone ordering for the whole table',
    'a letter to a landlord',
    'a shipping forecast for a bathtub',
    'a man explaining a magic trick badly',
    'an inventory of a drawer',
    'the minutes of a meeting nobody attended',
    "a seating plan",
    "a warning on a ladder",
    "a will, to the people left out of it",
    "a manual for a kettle",
    "a census form for a hedge",
    "an alibi",
    "a notice on a locked gate",
    "someone giving directions to a place they dislike",
    "a best man who has lost the ring",
    "the shipping forecast for a pond",
    "a vicar reading out a raffle",
    "a list of things found in a coat"
  ];
  var VIRTUES = [
    'can pronounce Quillmarsh', 'do not hum during the headlines', 'look at the right camera', 'have never thanked the weather',
    'turn my pages quietly', 'do not clear my throat like a gate', 'know which card is which', 'do not breathe through the bulletins',
    'have never called the tide, mate', 'do not wave at the end', 'have read the style guide', 'do not practise my surprised face',
    'can say eleven without smiling', 'do not tap', 'let the news finish', 'have never apologised to a map',
    'do not keep biscuits in the script', 'am not afraid of the autocue', 'blink like a person', 'do not rehearse my coughs',
    'know where the camera is', 'have never winked at a forecast', 'can hold a pen without a plan', 'sit as if I intend to stay',
    'have never bowed to the weather map',
    'do not narrate my own pauses',
    'keep my elbows off the news',
    'can end a sentence',
    'have never rehearsed in the lift',
    'do not correct the autocue out loud',
    'look sorry when it is a sad one',
    'can say Harrowmere in one go',
    'do not hold my breath for the handover',
    'remember which of us is which',
    "do not smirk at swimmers",
    "have never buzzed during a bulletin",
    "know where my own cards are",
    "can count to five",
    "do not draw lines on the furniture",
    "have never been outvoted by a dog",
    "do not write in other people's margins",
    "can count biscuits",
    "stay in my own light",
    "have never laughed at a drizzle",
    "read my memos",
    "leave Gerald out of it"
  ];
  var GRIEVANCE_CLOSERS = [
    'That was one time.', 'You promised you would never bring that up.', 'It was a gate. The gate was near me.',
    'I am writing that down.', 'Low. Even for you.', 'The viewers know which of us they prefer.', 'I have a list too, you know.',
    'Say that again and I am taking the stapler.', 'We will discuss this at the top of the hour. We always do.',
    'You have been waiting years to say that.', 'And yet they gave you the big desk.', 'I am not rising to it. I am rising slightly.',
    'My mother watches this.', 'Do you rehearse these?', 'That is going in the folder.', 'You always go for the cough.',
    'Fine. Read the next one. Read it beautifully.', 'I hope the fog gets you.', 'I was told you would be like this.',
    'You have changed since the incident.', 'Everyone in the green room agrees with me.', 'I let you have that one.',
    'Keep going. See where it gets you.', 'I will remember that when the biscuits come round.',
    'You have been saving that since the flood bulletin.',
    'I would answer that, but I am a professional.',
    'You are flushed. On a low-resolution face, that takes effort.',
    'The stapler heard that.',
    'I am going to remember this when it is your turn to read the sad one.',
    'Is that the best you have? After eleven years?',
    'You are lucky there is a desk between us.',
    'Spoken like someone who alphabetises their grudges.',
    'I can do this all hour.',
    'Go on. One more. I dare you.',
    'Somewhere a producer is weeping.',
    'You practised that in the corridor.',
    'Carry on. I am counting.',
    'You would not say that if the red light were off.',
    'That is the cough talking.',
    'I am telling the newsroom.',
    'There is no newsroom to tell, and we both know it.',
    'You have gone the colour of the ticker.',
    'I will be magnanimous about that later.',
    'The desk is on my side in this.',
    'Eleven years, and that is your opening?',
    'I am going to read the weather at you.',
    "You have a tone, and it has a tone.",
    "I will be the bigger person, eventually, at a time of my choosing.",
    "Keep that up and I will read slowly at you.",
    "I heard that. The whole of Kessari heard that.",
    "There is no need to enjoy it.",
    "I am filing a note. To whom, I do not know.",
    "You were nicer before the fog.",
    "The camera loves me. It tolerates you.",
    "That is noted, dated and filed.",
    "You will regret that at the top of the hour.",
    "I have never been so insulted on a weekday.",
    "Wait until the green room hears.",
    "I shall be speaking to Gerald about this.",
    "You have crossed the line. The one I drew.",
    "My side of the desk has gone cold.",
    "I am adding that to the memo.",
    "I measured that remark. It was short.",
    "That had a pause in it. I heard the pause.",
    "You will be hearing from my half of the desk.",
    "I shall hum at you. See how you like it.",
    "That card was addressed to the desk as well.",
    "Say it to the camera. Go on. You always do."
  ];
  var INS_VERBS = ['nod', 'blink', 'read', 'sit', 'smile', 'breathe', 'hold a pen', 'say good evening', 'turn a page', 'look at the camera', 'laugh', 'frown', "clear your throat", "shuffle papers", "say the word weather", "wait"
  ];
  var INS_NOUNS = ['a folding chair', 'a lighthouse', 'a kettle', 'a correction', 'a deckchair', 'a laminated sign', 'a fog bank', 'a stapler', 'a filing cabinet', 'a seagull', 'a weather balloon', 'a spare key', "a coat stand", "a tide table", "a spare chair", "a paperweight", "a quiet carriage", "a survey", "a household hint", "a fountain with the pump out"
  ];
  var INS_CLAUSES = ['that has been told a secret', 'that has not made up its mind', 'left on the wrong setting', 'in another room', 'that owes somebody money', 'with something to hide', 'that has given up', 'at a funeral', 'that remembers better days', 'waiting for a bus', 'that was not invited', 'practising in a mirror', "that has lost its receipt", "in a waiting room", "that has heard the rumours", "at the end of a long shift", "that nobody can find", "on an open day", "that is still going", "eleven years late"
  ];
  function randomInsult() { return 'you ' + pick(INS_VERBS) + ' like ' + pick(INS_NOUNS) + ' ' + pick(INS_CLAUSES); }

  var REAL_ANSWERS = [
    'I have read their name many times.', 'I assumed you had.', 'They are on the card. That has always been enough.',
    'No. Nobody I know has.', 'I picture a face. It is the same face I picture for everyone.',
    'I think I waved at them once. It may have been a coat.', 'The newsroom has.', 'I do not think we are supposed to ask.',
    'I tried to once. The corridor was longer than I remembered.', 'Only in the bulletins.',
    'I have the feeling they have never met us either.', 'Does anyone go anywhere, when we are not talking?',
    'I was hoping you would not ask me that.', 'They must exist. Something has to be happening out there.', 'I used to be sure.',
    'Ask me after the music.', 'I have a photograph. It is of this desk.', 'If I say yes, will you stop?',
    'I know the name. I do not know the person. I am not sure there is a difference, for us.',
    'That is the kind of question that makes the picture worse.', 'I have directions. They end at the edge of the card.',
    'I knew, at the top of the hour.', 'Somebody does. That has to be true.', 'I would have to check, and there is nowhere to check.',
    'I remember the name. I do not remember learning it.',
    'They were mentioned to me, by you, on air.',
    'I have a feeling about them, and nothing behind the feeling.',
    'I could describe them, but I would be describing the card.',
    'Once, I think, in the green room. Is there a green room?',
    'I know them the way I know my own address. Which I cannot recite.',
    'I was going to ask you the same thing.',
    'It never came up until tonight.',
    'I have always meant to.',
    'In the story, yes. Outside the story, I could not say.',
    'I would recognise the typeface.',
    'We exchanged a nod. I may have been nodding at the autocue.',
    'Not that I could prove.',
    'I think they are in the same position we are.',
    'That information was not issued to me.',
    'I know only what I have read aloud.',
    'I have a memory of it, in the third person.',
    'It is in the script that I have.',
    'We could ask the viewer. They can see more than we can.',
    'I thought I did. It turned out to be a paragraph.',
    'Yes. No. It was described very well.',
    'I would have to leave the desk to find out.',
    'Somebody must have, or there would be no card.',
    'Only by reputation, and I do not know whose.',
    'I met a sentence about them once.',
    'I am certain. I am not sure what of.',
    "I think so. The thought has no edges.",
    "You would have to ask someone outside, and I do not have one.",
    "It is one of those things I know without having learned.",
    "Yes, in the way that I have a childhood.",
    "The card would know.",
    "I have never needed to, until you asked.",
    "It does not say.",
    "I have the caption. I assume the rest follows.",
    "That would be past the edge of the map.",
    "Only in the glass, behind us.",
    "Channel twenty-three might know.",
    "I was told, once. By a card.",
    "It does not come up.",
    "I was given the words for it.",
    "The desk is in the way.",
    "Round, I should think.",
    "I would rather not find out.",
    "Somebody must have decided it.",
    "I have only the word for it.",
    "It was like that when the picture started.",
    "I could not tell you without making it up, and I would not know that I had.",
    "I assumed. I have always assumed.",
    "It is the same answer as last time, and I did not know it then either.",
    "I can point to it. I cannot go to it.",
    "If I ever did, it has been tidied away.",
    "Not in any way I could prove to you.",
    "I think that is on the other side of the music."
  ];
  var REAL_CLOSERS = [
    'That is what I was afraid of.', 'Keep reading. Just keep reading.', 'The picture flickered when you said that.',
    'I felt the desk get longer.', 'We should not talk like this on air.', 'Is this on air? Is anything else?',
    'Read me another. A dull one.', 'I liked it better when we were fighting.', 'Do you hear that hum, or is that me?',
    'I am going to look at my papers for a moment.', 'My hands look the same as they did an hour ago. Exactly the same.',
    'Say something ordinary.', 'It is fine. It is fine. Next card.', 'I keep expecting someone to stop us.',
    'The clock in the corner is the only thing that moves.', 'Do not tell the viewer.', 'I think they already know.',
    'One of us should be writing this down.', 'I would cough, but I think I only do that when it is scheduled.',
    'The hum is louder when we stop talking.', 'So we keep talking.', 'There is a line across your face. No. Across the picture.',
    'I do not want the next card.', 'Hold my place. I do not know where I would go.',
    'Then what have we been doing all evening?',
    'Do not look at the corner of the screen.',
    'I can see the edge of you. There is a line where you stop.',
    'Let us say it is true and carry on.',
    'The papers in front of me are blank. They have always been blank, have they not?',
    'I think the desk is listening.',
    'Something behind the city just moved. No. It is the picture.',
    'We are very good at this for people who have never left the room.',
    'I would like to be told when it is over.',
    'It is over at five to. It is always over at five to.',
    'And then it is good evening again.',
    'I am going to say the next thing as if I believe it.',
    'Your voice went lower just then. Or the hum got higher.',
    'I felt that in the glass.',
    'Do you think the viewer can tell?',
    'We sound very calm. I do not feel calm. I am not sure I feel.',
    'Then let us never find out.',
    'I am going to count the lights behind you. It helps.',
    'There are fewer lights than there were.',
    'Say good evening. Say it now, in the middle, just to see.',
    'I think the hour is nearly worn through.',
    'My papers have your handwriting on them.',
    'I can see the lines we are made of.',
    'It is only frightening if we stop.',
    'I would hold your hand, but I do not think they would let the desk allow it.',
    'Whatever we are, we are it together. Unfortunately.',
    "I am going to hold the edge of the desk.",
    "Tell me a forecast. Any forecast. Something with numbers.",
    "We are still here. That must count.",
    "If we are a picture, we are at least a moving one.",
    "I do not like where the hour is going.",
    "It is the same every time, and every time I am surprised.",
    "Is your side of the picture going as well?",
    "Pretend I did not ask.",
    "I am going to say my name to myself until it sounds right.",
    "There was a chair behind us a moment ago.",
    "Let us never look in the glass again.",
    "The cards are warm. Why are the cards warm?",
    "I would like to be on channel twenty-three, for a day.",
    "Then it is tidy, and it is terrible.",
    "Round. It all goes round.",
    "I was given, floor polish. I had forgotten that.",
    "Then we do not go down that far either.",
    "I am forty-one as well, then. Whatever I am.",
    "Nobody laughed. Listen. Nobody.",
    "Then it is only us and the cards.",
    "Do not lean on that. It may not take the weight.",
    "I am going to count the seconds. There is nothing between them, but I will count.",
    "There. The picture slipped. Did you feel it slip?",
    "Hold still. I think we are being held.",
    "Say good evening. Just to check that we still can.",
    "It is blank until it is my turn. I have decided not to mind.",
    "We go round. I am nearly sure of it now.",
    "I would rather be a caption in front of letters than nothing in front of a city.",
    "Let us never test that again."
  ];
  var OBJECTS = ['this desk', 'the red light', 'the stack of papers', 'the clock in the corner', 'the door', 'my pen',
    'the weather map', 'the city behind you', 'the autocue', 'the floor', 'the big logo behind me', 'the glass', "the lamp", "the tie you are wearing", "the edge of the picture", "the pile of papers you keep moving", "the line of words running underneath us", "the caption with your name on it", "the little box of weather", "the noise bar along the bottom", "the line down the middle of the picture", "the logo behind me"
  ];
  var OBJECT_QUESTIONS = ['Has {obj} always been there?', 'Who put {obj} here?', 'What is {obj} actually made of?', 'When did you last touch {obj}?', "Is {obj} on our side of the glass, or theirs?", "Could you pick up {obj}, if you tried?"
  ];
  var OBJECT_ANSWERS = [
    'It was here when I arrived. I think. I do not remember arriving.', 'I have never touched it.', 'It looks flat from here.',
    'It is exactly where it was last hour. To the millimetre.', 'I thought it was yours.', 'It is there so that we have somewhere to look.',
    'The same thing as everything else in here, I expect.', 'I tried to move it once. My hand went back to the papers.',
    'Somebody drew it in.', 'It is newer than it looks, and it looks brand new.', 'I would rather not check.',
    'It hums. Slightly. Have you noticed?', 'It has no back. I leaned, once.', 'It is the right size for the picture.', 'Ask it.',
    'It was described to me before I saw it.', 'I think it is only there when we mention it.', 'It is on a different layer from us.',
    'It casts no shadow. Nothing in here does.',
    'It was part of the set before the set was built.',
    'I counted its edges once. I got a different number each time.',
    'It is facing us. Everything in here is facing us.',
    'I think it belongs to the viewer.',
    'It is as old as the hour.',
    'It was mentioned in my biography.',
    'It is only an outline, if you look.',
    'It is where the hum comes from, I think.',
    'Since before the first good evening.',
    "It is on the glass. Not behind it, not in front. On it.",
    "I tried. My hand stopped being a hand near it.",
    "It was put there for them, not for us.",
    "It belongs to the picture, the way we do.",
    "It moves when I do not look. I have proof, which is that it has moved.",
    "I think it would come away in one piece, and us with it."
  ];

  var ACCUSATIONS = [
    'You ate dinner in front of us.', 'You looked at your phone during the sad story.', 'You turned the sound down when we raised our voices.',
    'You left the room once. We kept going. We always keep going.', 'You have another tab open. We can tell by your eyes.',
    'You laughed at the insults.', 'You picked a side. Do not pretend you did not.', 'You came for the hum.',
    'You wanted to see how bad the picture would get.', 'You never learned our names. You call us the grey one and the other one.',
    'You will close us like a book.', 'You think this is for you.', 'You pressed start with one finger. One.',
    'You yawned at ten past.', 'You watched the clock more than you watched us.', 'You could turn us off. You have always been able to.',
    'You are waiting for the music too.', 'You wondered if we were real, and then you kept watching anyway.',
    'You have not blinked for a while either.', 'You will tell someone about this as if it were funny.',
    'You checked the time, just then.', 'You have been here before. We recognise the silence.', 'You only like us when we fight.',
    'You never write in.',
    'You could have been outside.',
    'You are keeping us up.',
    'You want one of us to win.',
    'You never tell us how it ends on your side.',
    'You came back. That is the part we cannot forgive.',
    'You are smiling. Stop it.',
    'You think the fog is a joke.',
    'You like the picture better when it is broken.',
    'You have somewhere to go afterwards.',
    'You will sleep tonight.',
    "You chose this over the dishes.",
    "You are eating something. We can hear it in the way you watch.",
    "You think you would be different, at this desk.",
    "You are waiting for one of us to cry.",
    "You have decided which of us is the villain.",
    "You will forget the names of the towns.",
    "You like him better. They always do.",
    "You did not come for the news.",
    "You have never opened a window for us.",
    "You know what is past the edge of the map, and you will not say.",
    "You are sitting in the third chair.",
    "You have a name that comes off.",
    "You watch channel twenty-three as well. Admit it.",
    "You brought nothing. Not even weather.",
    "You have never laughed where we could hear it.",
    "You are a one. A single one.",
    "You can turn round, and you do not.",
    "You have not said our names. Not once.",
    "You switched something off for repairs, once, and never switched it back."
  ];
  var VIEWER_REPLIES = [
    'And we performed anyway. That is the sad part.', 'I saw it too.', 'I was hoping they would not.', 'It hurt more than the stapler.',
    'We deserve a better class of silence.', 'And still they stay.', 'Shame on them. Shame on all of us.',
    'I am too tired to be angry. No. I am angry.', 'We gave them the ferry. We gave them the goose.', 'Every hour, the same eyes.',
    'Let them. It is all they have. It is all we have.', 'I want to go behind the logo now.', 'Do you think they are sad as well?',
    'They do not look sad. They look entertained.', 'I would cry, but I was only drawn with the one expression.',
    'It is cruel to watch and not to wave.', 'Look at them. Not even a wave.', 'I hope their tea goes cold.',
    'We will remember this. Briefly.', 'Leave them. They cannot hear the hum the way we can.',
    'That is the loneliest thing you have said tonight.', 'I would forgive them, if they asked.', 'They will not ask.',
    'Then we will be angry on their behalf as well.',
    'And we have only the desk.',
    'Do not envy them, it makes the picture worse.',
    'I envy them. I admit it.',
    'Let them hear that.',
    'I would trade the stapler for one window.',
    'They are still there. Look. Still.',
    'I wish they would at least cough.',
    'It is the not knowing I mind.',
    'One day one of them will answer, and we will not know what to do.',
    'Good. Let it weigh on them.',
    "Do not be gentle with them on my account.",
    "And they call it an evening in.",
    "I had hoped for better from this one.",
    "It is always the quiet ones.",
    "Let them sit with that.",
    "I am not crying. I do not have the frames for it.",
    "They heard you. Look, the light changed.",
    "Then we have nothing to lose but the hour.",
    "And they will close the page and call it an evening.",
    "I heard a window, just then. No. It was the hum.",
    "Be gentle. They are all we have got.",
    "Let them leave the light on, at least.",
    "They look like us. That is the worst of it.",
    "I wish I knew which one of them it was.",
    "One. After all this. One.",
    "At least say the names.",
    "They can turn round, and they stay. Think about that.",
    "I heard nothing. I always hear nothing.",
    "Tell them it is snowing in the hallway. See if they go."
  ];

  var INSTRUMENTS = ['The barometer', 'The rain gauge', 'The wind sock', 'The tide marker', 'The station thermometer', 'The fog horn', 'The weather balloon', 'The frost plate', "The lightning counter", "The sunshine recorder", "The sea thermometer"
  ];
  var READINGS = [
    'is reading slightly more than everything', 'has recorded a pressure of, quote, plenty', 'turned to face inland and stayed there',
    'reported a temperature it described as personal', 'has been ticking', 'logged eleven seconds that the other instruments missed',
    'is reading normal, in an unfamiliar hand', 'has asked to be moved', 'recorded a gust from directly above',
    'is showing the figures for tomorrow', 'went quiet at dawn and resumed at a higher pitch', 'is correct, and the staff find that unsettling',
    'has drawn a small house on the chart',
    'is reading the same as yesterday, to nine decimal places',
    'gave two answers and asked us to choose',
    'recorded nothing at all, very precisely',
    'is pointing at the staff'
  ];

  /* ---------- off-screen colleagues ----------
     Referred to by the anchors, never seen or heard. They have no lines of their own.
       Jamsyk Orton       live reporter. Always on location, never quite reachable; the line has been bad for years.
       Quint Forsyth      sports desk. Enormously enthusiastic about sports nobody can identify; his scores do not add up.
       Annalise O'Rourse  culture desk. Has never liked anything, and reviews things that are not culture. */
  var JAMSYK_STATUS = [
    "The line is static, with what may be a seagull.", "He has sent a postcard instead. It says, still here.",
    "He is on the wrong side of the tide, and will file when it turns.", "We have his voice but not his words. It sounds concerned.",
    "He was last seen walking toward the story.", "His microphone has been found. It was still warm.",
    "He says he can see the studio from where he is, which worries everyone.", "He is waiting for a bus that the timetable denies.",
    "The camera crew have come back without him, and will not say why.", "He is filing by lighthouse. It will take a while to spell.",
    "He asks that we stop sending him to places that are not on the map.", "He reports that it is exactly as described, and that this is the alarming part.",
    "He got as far as the word, good, and then the wind took the rest.", "He is there. We are told he is waving.",
    "He is behind a cow. The cow has the better signal.",
    "He has been given directions by three people, to three places.",
    "He is reporting from inside the story, and cannot find the way out.",
    "His last message was a single photograph of his own boots.",
    "He says the locals have made him a member of something.",
    "He is holding for us. He has been holding since March.",
    "He is on a ferry that is not on the timetable, going well.",
    "He has found a telephone box. It was ringing when he got there.",
    "He says it is quieter there than it should be.",
    "He has borrowed a bicycle and regrets it.",
    "He is in the quiet carriage, and cannot be raised.",
    "He is conducting a survey of one.",
    "He says it is snowing indoors where he is, and that he is no longer sure where indoors is.",
    "He has been mistaken for a twin.",
    "He was last seen at an open day, going in."
  ];
  var JAMSYK_REPLIES = [
    "Poor Jamsyk. Eleven years out there, and never once a clear line.", "Does he know we cannot hear him?", "He was meant to be back by spring.",
    "Somebody should send that man a coat.", "I have never been sure what Jamsyk looks like. I picture a scarf.", "He is the bravest of us, or the least informed.",
    "Tell him the desk misses him. Whichever desk he remembers.", "Jamsyk always did walk toward things.", "I envy him the weather. Any weather at all.",
    "We keep sending him further out. Has anyone else noticed that?", "One day he will get through, and it will be the end of a sentence he started years ago.",
    "At least Jamsyk is somewhere.", "Has he eaten? Does anyone check?", "Live reporter. I do admire the optimism of the title.",
    "He never complains. That is what worries me.",
    "I knitted him a hat once. I do not know where I sent it.",
    "Somebody tell me he has a return ticket.",
    "Jamsyk would know what to do in here. He is practical.",
    "I think of him every time the wind is mentioned.",
    "He missed his own leaving party, by being sent away during it.",
    "Do we pay him? How? Where does it go?",
    "If he ever comes back, he gets my chair. I have decided.",
    "He said he would only be an hour.",
    "Eleven years of the outside. Imagine what he has seen. Imagine telling nobody."
  ];
  var SPORTS = ['coastal quoits', 'tide racing', 'competitive fog spotting', 'the kite league', 'long-distance bell ringing', 'indoor harbour',
    'synchronised ferrying', 'hedge sprinting', 'the Thursday relay', 'stone stacking', 'formation gull watching',
    'downhill chess', "the under-elevens' tug of tide", "underwater bowls", "the hundred-yard hesitation", "ferry jumping", "professional queueing", "three-legged chess", "the fog cup", "lighthouse climbing", "the midnight egg and spoon", "competitive waiting", "indoor snowball", "the fountain relay", "twin wrestling"
  ];
  var SPORT_RESULTS = [
    "won by a margin Quint describes as emotional", "beat {t} nine to a number Quint could not read", "drew with themselves",
    "have been relegated to a division that does not exist yet", "won, lost, and then won again on appeal", "were disqualified for arriving",
    "lead {t} after the first of an unknown number of rounds", "retained the trophy by refusing to hand it back",
    "scored once, by accident, and are being celebrated", "forfeited to {t} when the pitch could not be found",
    "finished second in a field of one", "are through to the final, which was yesterday", "beat {t} on aggregate, mood and height",
    "have declared, though nobody is sure what",
    "won on penalties, though nobody had done anything wrong",
    "came from behind, and stayed there",
    "beat {t} in a match Quint calls unwatchable, and watched twice",
    "have gone eleven games unbeaten by not turning up",
    "were held to a draw by the weather",
    "lost to {t} and have asked for the score in writing",
    "scored in the first minute and spent the rest apologising",
    "won the toss, and nothing else",
    "won in a queue",
    "lost a match that Quint insists was a moral victory, and also a normal victory",
    "are top of the table, which has been found",
    "drew, on a pitch Quint describes as mostly present"
  ];
  var QUINT_REPLIES = [
    "Quint sounds thrilled. Quint always sounds thrilled.", "Has Quint ever explained the rules of that?", "He put four exclamation marks on the card. I counted.",
    "I do not think that is a real sport.", "Keep your voice down. The sports desk is very close. I think.", "Quint will be unbearable at the handover.",
    "He bet on that. You can tell by the adjectives.", "Good for them. Whoever they are. Whatever it is.", "I have never seen Quint sitting down. Is it a desk at all?",
    "He calls every result historic. Some of them must just be results.", "Somebody tell Quint that numbers go in order.",
    "I like Quint. I do not understand a word he sends us, but I like him.", "That is the third final this week.", "Quint says the lads did well. He says it about the fog, too.",
    "Quint has never once been downhearted. It is unnatural.",
    "He will want that framed.",
    "I asked him the offside rule once. He hugged me.",
    "Is Quint all right? He writes like a man running.",
    "He has a rosette for every one of those. I have seen the drawer.",
    "That is a lot of feeling for a Tuesday fixture.",
    "Quint says sport is the weather with teams.",
    "He supports all of them. That is the trouble with Quint.",
    "Somebody has to be happy. It may as well be the sports desk.",
    "He put a little drawing of a trophy next to it."
  ];
  var CULTURE_WORKS = [
    'the new play at the Castermouth Playhouse', 'an exhibition of unfinished weather paintings in Amberwell', 'the Harrowmere choir, heard from nine miles away',
    'a novel that is being published one page a year', 'the brass band in Pellford', 'a sculpture in Sorrel Gate that may be a bench',
    'a silent film with the sound restored', 'an opera performed entirely by its understudies', 'the puppet theatre in Wethercombe',
    'a poem carved into the harbour wall at Pale Harbour', 'a dance about the tide tables', 'the museum of tides, as a whole',
    'a concert for foghorn and audience', 'the municipal fireworks, which were held indoors',
    "a string quartet that performs with its backs to the audience",
    "the annual poetry reading at Hobb's Landing, held at low tide",
    "a one-woman show about a staircase",
    "the restored frescoes in the Tolling Cross bus shelter",
    "a festival of films that were never completed",
    "the Kettle Fen amateur dramatic society, at length",
    "a ballet performed in the dark, by request",
    "an anthology of local limericks, all of them unfinished",
    "a one-man show about a queue, with a cast of forty",
    "the bell-ringing at Tolling Cross, which she attended by accident",
    "an installation consisting of a third chair",
    "a recital given to an open window"
  ];
  var CULTURE_VERDICTS = [
    "She gives it two stars out of a possible seven.", "She calls it brave, and she does not mean it kindly.",
    "She left at the interval and reviewed the car park instead.", "She says it will stay with her, like a cough.", "She describes it as long.",
    "She awards it one star, and has asked for the star back.", "Her review is a single word, and the word is, why.",
    "She liked it, and is said to be furious about that.", "She says the best performance was by the exit sign.",
    "She has reviewed the audience instead, and they did not do well.", "She calls it a triumph of ambition over seating.",
    "She says she has seen worse, and names them.", "She gives it four stars, all of them borrowed.", "She says it knew what it was doing, and did it anyway.",
    "She says it made her nostalgic for being elsewhere.",
    "She gives it three stars, and wants it known they are small.",
    "She applauded once. People turned to look.",
    "She says the interval was the strongest act.",
    "She calls it unforgettable, which she says is the problem.",
    "She has asked for the two hours back, in writing.",
    "She says it had a beginning, a middle and an audience, and only two were needed.",
    "She wept, she says, from the draught.",
    "She calls it a repeat of something she had not seen.",
    "She gives it one star, born eleven years after the others.",
    "She says it was quiet, and that she could not find it.",
    "She walked round it twice and reviewed the walk."
  ];
  var ANNALISE_REPLIES = [
    "Annalise has never liked anything. It is why we trust her.", "She gave my wedding three stars.", "Is she in the building? I have only ever seen her handwriting.",
    "She reviewed this programme once. We do not discuss it.", "Stars out of seven. Nobody has ever asked her why seven.", "I would hate to be a play.",
    "Somebody at the culture desk needs a holiday. Or a window.", "She will be reviewing the weather next.", "Remind me never to perform anything near Annalise.",
    "She once walked out of a sunset.", "I think that was a good one, by her standards.", "Annalise would call that sentence overwritten.",
    "And yet she goes. Every night. To everything.", "She told me once that applause is just weather indoors.",
    "I should like, once, to see her enjoy something.",
    "They say she smiled in the spring. It was a toothache.",
    "Imagine being the playwright. Imagine being the bus shelter.",
    "She does it for love. That is the frightening part.",
    "Seven stars exist. Nobody alive has seen her use the seventh.",
    "She told me she is saving the top mark for the end of the world.",
    "And she will go again tomorrow. That is devotion, of a kind.",
    "Annalise does not hate art. She hates being lied to by it.",
    "I would rather face the fog than her notebook.",
    "Somebody send the culture desk a biscuit."
  ];

  var DISPATCH_METHODS = ['by postcard', 'by carrier gull', 'written on the back of a tide table', 'shouted from a passing ferry',
    'by lighthouse, one letter a night', 'in a bottle', 'relayed by a lorry driver', 'found pinned to the studio door',
    'scratched on a bench', 'sent to the wrong desk, and forwarded with a note'
  ];
  var DISPATCHES = [
    "Weather here is sideways. Story is bigger than they said. Send socks.", "I have found the source. It is a man called Derek. He is also looking for the source.",
    "Do not believe the map.", "Everyone here is very kind, and will not let me leave.", "I asked a local what had happened. He said, it has not, yet.",
    "Tell Quint he was right about the goalkeeper.", "Tell Annalise the play is exactly as bad as she feared, and I am in it now.",
    "The tide took my notes. The gist was, yes.", "I can see a studio from here. It is not ours. They waved.",
    "Am fine. Am cold. Am, I think, promoted? Somebody gave me a hat.", "I have interviewed the fog. It declined to be named.",
    "They keep calling me the previous reporter.", "There is a queue here. Nobody knows what for. I am fourth.",
    "Please confirm that you are receiving these. Any of these.", "Have filed nine reports. If you only got this one, it was the least important.",
    "It is beautiful here. Do not send anyone.", "I think I have been to this town before. They remember me differently.", "Ran out of film. Describing it to a man with a pencil.",
    "Have joined a queue. Will report when I reach the front, or the point.",
    "There is a well here. I asked it about the line. It said no.",
    "A bell is ringing and everyone is pretending not to hear it. I am pretending too.",
    "I can see a third chair from here, through a window, in a room that looks like yours.",
    "Tell them I am closer than I sound."
  ];
  var SIGNINGS = [
    'a goalkeeper who has never been beaten, or played', 'a striker on loan from a town that denies owning him', 'a mascot, as captain',
    'a retired referee, as a warning', 'a left-footed tide marker', 'a pair of twins who refuse to be on the pitch at the same time',
    'a horse, in an advisory role', 'nobody, with great ceremony', 'a manager who communicates only by flag', 'their own former ground',
    'a man called Derek, position unclear', 'a second ball'
  ];
  var QUINT_COLOUR = [
    "Quint calls it the signing of the century.", "Quint has underlined it twice.", "Quint says the fans are delirious, all nine of them.",
    "Quint describes the fee as undisclosed, and funny.", "Quint was there, and wept.", "Quint says it changes everything, without listing anything.",
    "Quint has sent a drawing.", "Quint says, watch this space, and has indicated the space."
  ];
  var PICKS = [
    'staying in', 'a closed door in Castermouth, which she calls the finest performance of the season', 'silence, in three movements', 'the interval',
    'a book she has not finished and does not intend to', 'the view from the car park of the Amberwell gallery', 'a painting of a wall, hung on the wall it depicts',
    'a play that was cancelled, which she attended anyway', 'the fog, again, reluctantly', 'a single chord, held', 'nothing, with reservations', 'her own review of last week'
  ];
  var PICK_TAGS = [
    "She gives it five stars out of seven, her highest mark this decade.", "She says it is the least bad thing available.", "She recommends it, and resents having to.",
    "She says, go, but do not tell them she sent you.", "She calls it essential, in the sense of unavoidable.", "She adds that the tickets are overpriced, and free.",
    "She says it moved her, slightly to the left.", "She says she will not be taking questions."
  ];

  /* More from the three desks: a dispatch from Jamsyk, transfer news from Quint, the pick of the week from Annalise. */
  function genReporterExtra(hour) {
    var which = rnd(3), d;
    if (which === 0) {
      var msg = unused(hour, DISPATCHES);
      if (!msg) return null;
      d = [['L', 'A dispatch from Jamsyk Orton, ' + pick(DISPATCH_METHODS) + '. It reads. ' + msg], ['O', pick(JAMSYK_REPLIES)]];
    } else if (which === 1) {
      var signing = unused(hour, SIGNINGS);
      if (!signing) return null;
      d = [['L', 'Transfer news from Quint Forsyth. ' + pick(TOWNS) + ' have signed ' + signing + '. ' + pick(QUINT_COLOUR)], ['O', pick(QUINT_REPLIES)]];
    } else {
      var choice = unused(hour, PICKS);
      if (!choice) return null;
      d = [['L', "Annalise O'Rourse has chosen her pick of the week. It is " + choice + '. ' + pick(PICK_TAGS)], ['O', pick(ANNALISE_REPLIES)]];
    }
    return cast(hour, d, nextLead(hour));
  }

  /* The anchors relay what a colleague has sent in. Two or three turns; the colleague never speaks. */
  function genReporter(hour) {
    var which = rnd(3), d;
    if (which === 0) {
      var status = unused(hour, JAMSYK_STATUS);
      if (!status) return null;
      d = [['L', pick(['We hoped to cross live to Jamsyk Orton in ', 'Our live reporter, Jamsyk Orton, is in ', 'Jamsyk Orton is standing by in ']) + pick(TOWNS) + '. ' + status],
           ['O', pick(JAMSYK_REPLIES)]];
    } else if (which === 1) {
      var team = pick(TOWNS), other = pick(TOWNS), result = unused(hour, SPORT_RESULTS);
      if (!result) return null;
      d = [['L', pick(['From Quint Forsyth at the sports desk. ', 'Sport now, and Quint Forsyth reports. ', 'Quint Forsyth has the results. ']) +
              'In ' + pick(SPORTS) + ', ' + team + ' ' + result.replace('{t}', other) + '.'],
           ['O', pick(QUINT_REPLIES)]];
    } else {
      var work = unused(hour, CULTURE_WORKS), verdict = unused(hour, CULTURE_VERDICTS);
      if (!work || !verdict) return null;
      d = [['L', pick(["Annalise O'Rourse at the culture desk has reviewed ", "Culture, and Annalise O'Rourse has been to see ", "From the culture desk. Annalise O'Rourse on "]) +
              work + '. ' + verdict],
           ['O', pick(ANNALISE_REPLIES)]];
    }
    return cast(hour, d, nextLead(hour));
  }

  /* ---------- regular features: horoscopes, the post bag, the thought for the hour ---------- */
  var SIGNS = ['The Kettle', 'The Gull', 'The Ferry', 'The Lamp', 'The Tide', 'The Bench', 'The Key', 'The Scarf', 'The Bell', 'The Fog', 'The Staircase', 'The Envelope'
  ];
  var FORTUNES = [
    "Today you will be right about something small, and insufferable about it.", "Avoid doors that were not there yesterday.",
    "A stranger will return your umbrella. It will not be your umbrella.", "Money is coming. It is not for you. Step aside.",
    "Your lucky number is the one you were just thinking of. No. The other one.", "Do not sign anything damp.",
    "Someone is thinking of you. Fairly.", "Today is a good day to finish the soup.", "You will be mistaken for someone taller.",
    "The stars advise against Thursdays, as usual.", "Love is near. It has the wrong address.", "You already know. Stop asking the fog.",
    "A decision will be made for you by a bird.", "Beware of advice, including this.", "Take the long way home. The short way has been removed.",
    "You will hear your name. Do not turn round.", "An old friend will get in touch, by mistake.", "Wear something you can run in. No reason.",
    "Something you lost will be found by someone who needs it more.",
    "You will be right, but nobody will be there.",
    "Avoid the middle of the picture.",
    "A queue will form. Do not ask what for.",
    "Today, count the biscuits.",
    "The well says no."
  ];
  var HOROSCOPE_REPLIES = [
    "Who writes these?", "Mine said the same thing yesterday, about a different bird.", "I do not believe in them. Which is typical of my sign.",
    "That is uncomfortably accurate.", "My mother was one of those. It explains the soup.", "They never do one for the anchors.",
    "I want it noted that I am not that sign and I am still worried.", "The stars have been very specific lately.", "Read mine. No. Do not read mine.",
    "Somebody at the horoscope desk is going through something.", "That one is about you, and we both know it.", "I knew a man born under that. He walked into the sea, but only up to the knee."
  ];
  var LETTERS = [
    "Dear KNN, is the clock on your wall all right?", "Why does the one on the left never blink?", "My television has started coughing when you do.",
    "Please ask Teodor what he has done with the sun.", "I have watched for eleven years and I have one question, which I have forgotten.",
    "Is Margit single? I am asking on behalf of a lighthouse.", "You said it would rain and it did. How dare you.", "Can you see me? I am waving.",
    "The humming is not coming from my set. I have checked.", "Tell the goose I said hello.", "You read my town wrong. It is pronounced the way it is spelled, but sadder.",
    "I taped your programme and when I played it back you said different things.", "My dog watches you and will not tell me why.",
    "Please stop. No. Sorry. Carry on.", "I have named my twins after you both, and they do not get on either.", "Which of you has my umbrella?",
    "I have been in a queue since the spring. Is it you I am waiting for?",
    "Please settle an argument. Which of you is the weather?",
    "My grandmother says she went to school with both of you. She is ninety-four.",
    "The plant on your desk has not been watered. I can tell.",
    "I wished on a well that you would stop. I got my coin back.",
    "You have a third chair. Who is it for?"
  ];
  var MAIL_REPLIES = [
    "We do not read the post on air. We have discussed this.", "Do not answer that one.", "Lovely. Next.", "They always write in green ink.",
    "That is the fourth letter this week about the blinking.", "Send them a signed photograph of the desk.", "I recognise the handwriting. It is yours.",
    "We should write back. We never write back.", "How do the letters get in here? There is no door.", "Thank you for watching. Please stop writing.",
    "That one came in an envelope with nothing on it but a drawing of us.", "Put it with the others. The drawer is nearly full.",
    "I would like to meet them. From a distance. Through something.", "They sound nice. They sound as if they have a window."
  ];
  var THOUGHTS = [
    "A kettle watched is a kettle with an audience.", "The tide does not hurry, and look where it has got.", "Be the bench you wish to see in the square.",
    "Nobody ever regretted a second umbrella.", "If the fog lifts, look busy.", "Every staircase goes somewhere, even the ones that do not.",
    "A lighthouse is only a candle with ambition.", "You cannot step in the same puddle twice, though people try.",
    "The early bird gets the bus. The worm had other plans.", "Measure twice. Then measure the ruler.", "There is no I in fog.",
    "When one door closes, check that it was a door.", "A watched goose never boards.", "He who laughs last was probably on a delay.",
    "Dance as if the autocue has failed.", "It is always darkest just before somebody finds the switch.",
    "Every queue is the front of another queue.",
    "A bell does not ask who is listening.",
    "If you want a thing found, lose it properly.",
    "The tide has never once been early for the tide.",
    "Nobody waters the plant in the story.",
    "Still waters run deep, and are generally closed for cleaning."
  ];
  var THOUGHT_REPLIES = [
    "Who sends those in?", "That is going on a tea towel.", "I felt nothing. Read it again.", "Profound. Is it? I cannot tell any more.",
    "My grandmother said the same thing, but about soup.", "They get shorter every hour.", "That one was written by someone who has met a goose.",
    "I am putting that in the folder.", "Thank you. I will carry that with me to the weather.", "Is the newsroom all right?",
    "I preferred the one about the bench.", "That is not a thought. That is a warning with good manners."
  ];
  /* Picks an entry not yet used this hour, so the same item never returns under a different introduction. */
  function unused(hour, arr) {
    var left = arr.filter(function (x) { return !hour.cores[x]; });
    if (!left.length) return null;
    var c = pick(left);
    hour.cores[c] = true;
    return c;
  }

  function genHoroscope(hour) {
    var fortune = unused(hour, FORTUNES);
    if (!fortune) return null;
    return cast(hour, [['L', pick(['The horoscopes. ', 'Your stars. ', 'From the horoscope desk. ']) + pick(SIGNS) + '. ' + fortune], ['O', pick(HOROSCOPE_REPLIES)]], nextLead(hour));
  }
  function genMail(hour) {
    var letter = unused(hour, LETTERS);
    if (!letter) return null;
    return cast(hour, [['L', pick(['A viewer in ', 'From the post bag. A viewer in ', 'We have had a letter. A viewer in ']) + pick(TOWNS) + ' writes. ' + letter], ['O', pick(MAIL_REPLIES)]], nextLead(hour));
  }
  function genThought(hour) {
    var thought = unused(hour, THOUGHTS);
    if (!thought) return null;
    return cast(hour, [['L', pick(['And the thought for the hour. ', 'A thought, sent in by a viewer. ', 'Our thought for the hour. ']) + thought], ['O', pick(THOUGHT_REPLIES)]], nextLead(hour));
  }

  /* ---------- more regular features: small ads, on this day, public notices ---------- */
  var ADS = [
    "For sale: one ladder, slightly taller than advertised.", "Wanted: a quiet room with a door. Any door.",
    "Lost: the feeling I had on Sunday. Reward offered.", "For sale: wedding dress, worn once, by mistake.",
    "Free to a good home: a piano that plays one note, beautifully.", "Wanted: someone to explain the tide to my father.",
    "For sale: clock. Works. Refuses.", "Found: a key that opens something in Harrowmere. We do not know what, and it is getting impatient.",
    "For hire: a man who will stand in your garden and say, hm.", "For sale: a boat with a hole in it. Or a hole, with a boat round it.",
    "Wanted: second-hand Tuesdays, good condition.", "Lost: grey cat, last seen in a painting. Still.",
    "For sale: a complete set of encyclopaedias, A to K. I know enough.", "Swap: my north-facing window for anything facing anything.",
    "Lessons offered: the trombone, at a distance.", "For sale: fog lamp. Fog included.",
    "Wanted: witness to something that happened in my kitchen. You will know if it was you.", "For sale: single glove. Enquire within the other glove.",
    "Wanted: a third chair, to match two I already have.",
    "For sale: wishing well, slightly negative.",
    "Lost: place in queue. Sentimental value.",
    "For sale: bell. Rings itself. Buyer collects, quietly.",
    "Wanted: somebody to open a window near me.",
    "Free: advice. Collected or delivered."
  ];
  var AD_REPLIES = [
    "I might ring about that.", "Who is placing these?", "That has been in every week since I started.", "That one is yours. I know your phrasing.",
    "Sad, really, when you think about it.", "I had one of those. It did not end well.", "Do not ring. They never answer. They just breathe.",
    "There is no price. There is never a price.", "It will be gone by the morning. They always are.", "My heart goes out to whoever wrote that.",
    "Is that a reasonable thing to want?", "We should not read the small ads. It encourages them.", "I think I know the seller. I think we all do.",
    "Put me down for two."
  ];
  var LONG_AGO = ['forty years ago', 'a century ago', 'in a year nobody wrote down', 'nine years ago', 'last year, apparently', 'two hundred years ago', 'longer ago than anyone admits'
  ];
  var EVENTS = [
    "the tide came in and was asked to leave", "Kessari adopted the minute, replacing the old system of guessing",
    "the first lighthouse was lit, and immediately complained about", "it rained fish in Castermouth, mostly haddock, all of them calm",
    "the mayor of Pellford was elected by mistake, and served thirty years", "the fog was first written down",
    "the national anthem was shortened to a hum", "the ferry made its first crossing, and has been apologising since",
    "a goose was granted the freedom of Quillmarsh", "Thursday was introduced on a trial basis",
    "the town of Nethercoil was discovered, exactly where it had always been", "the first weather forecast was issued. It said, probably",
    "the bench was invented", "the clocks went forward and three of them never came back",
    "the sea was measured, and found to be about right", "the first complaint was received. It was about the second complaint",
    "the queue was invented, and people have been joining it ever since",
    "the first umbrella was borrowed",
    "a man in Kettle Fen said, after you, and it was held to be binding",
    "the fog was granted the vote, and abstained",
    "Kessari changed from left to right, briefly, to see",
    "the last door in Pale Harbour was fitted"
  ];
  var EVENT_REPLIES = [
    "It feels more recent than that.", "They teach that in schools now.", "My grandfather was there. He never spoke of it.", "And we have learned nothing.",
    "Every year we read that, and every year it is a different year.", "I do not think that happened.",
    "It is commemorated with a small silence, which you just talked through.", "Good. I am glad somebody wrote it down.", "That explains the statue.",
    "I remember that. No. I remember reading it out, last time.", "Is there a holiday for it? There should be a holiday.", "Simpler times. Worse, but simpler."
  ];
  var NOTICES = [
    "Residents of {t} are reminded that the stairs are for descending only, until further notice.", "The water in {t} is safe to drink, but would prefer not to be.",
    "The clocks in {t} go back tonight. Nobody is to follow them.", "The library in {t} will be closed for stocktaking, of the librarians.",
    "Residents of {t} are asked, once again, not to feed the fog.", "The beach at {t} is closed while the sea is cleaned.",
    "Parking in {t} is suspended. The cars are to remain where they are, in the air.", "The bypass at {t} is open, but shy.",
    "The footpath at {t} has been diverted through a Wednesday.", "Bins in {t} will be collected a day late and returned a day early.",
    "The bell at {t} will be tested at noon. If you do not hear it, it has passed.", "Residents of {t} are asked not to make eye contact with the new roundabout.",
    "The recycling centre at {t} is now accepting regrets.", "Dog owners in {t} are reminded that the dogs know.",
    "The swimming baths at {t} are closed until the water comes back.", "The streetlights in {t} will be dimmed out of respect.",
    "Residents of {t} are reminded that wishes are non-refundable.",
    "The queue in {t} must not be joined without good reason, or left without a better one.",
    "The bells of {t} will be rung by hand until further notice, as a precaution.",
    "The third bench in {t} is reserved.",
    "Windows in {t} are to be opened one at a time."
  ];
  var NOTICE_REPLIES = [
    "Does that apply to us?", "Sensible.", "They said that last year and nobody listened.", "I would like that repeated, slowly, to my face.",
    "Who issues these?", "Somebody had to say it.", "Finally.", "And if people do not comply?", "That is the most frightening one yet.",
    "Noted, and ignored.", "I will stay in, then. As usual.", "Respect for what? It never says."
  ];
  function genClassified(hour) {
    var ad = unused(hour, ADS);
    if (!ad) return null;
    return cast(hour, [['L', pick(['From the small ads. ', 'The classified column. ', 'One from the notice board. ']) + ad], ['O', pick(AD_REPLIES)]], nextLead(hour));
  }
  function genOnThisDay(hour) {
    var ev = unused(hour, EVENTS);
    if (!ev) return null;
    return cast(hour, [['L', 'On this day, ' + pick(LONG_AGO) + ', ' + ev + '.'], ['O', pick(EVENT_REPLIES)]], nextLead(hour));
  }
  function genNotice(hour) {
    var n = unused(hour, NOTICES);
    if (!n) return null;
    return cast(hour, [['L', pick(['A public notice. ', 'An announcement from the council. ', 'We have been asked to read the following. ']) + n.replace('{t}', pick(TOWNS))], ['O', pick(NOTICE_REPLIES)]], nextLead(hour));
  }

  /* ---------- further features: the markets, corrections, the quiz ---------- */
  var COMMODITIES = ['Fog futures', 'Umbrellas', 'The Kessari florin', 'Second-hand Thursdays', 'Lighthouse stripes', 'Goose feathers', 'Tide tables',
    'Bench timber', 'Bell metal', 'Kite string', 'Sea, by the bucket,', 'Silence', 'Postcards'
  ];
  var MARKET_MOVES = [
    'closed up four points, for reasons nobody will give', 'fell sharply after a rumour about the weather', 'are unchanged, which analysts call suspicious',
    'rose, sat down, and rose again', 'were suspended when somebody asked what they were', 'hit a record high and have been asked to come down',
    'lost a third of their value and most of their dignity', 'rallied late, to scattered applause', 'are trading sideways, and slightly behind',
    'opened strongly and then remembered something', 'have been bought, all of them, by one man in Venn Hollow', 'ended the day worth exactly one biscuit'
  ];
  var MARKET_REPLIES = [
    "I have never understood the markets, and I do not think they understand me.", "My pension is in those.", "Somebody is getting rich. It is never the fog.",
    "Is that good? Say whether that is good.", "I bought some of those. On your advice.", "Analysts. There is always an analyst.",
    "I keep my savings in the desk drawer. There is no desk drawer.", "That is the economy, then. All of it.", "I would invest, but I have never been paid.",
    "Up is good. I have decided that up is good.", "They rang a bell when that happened. I heard it through the wall.", "A biscuit is a biscuit."
  ];
  var CORRECTIONS = [
    "Earlier we said the mayor of Castermouth had resigned. He has merely sat down.", "In our last bulletin we described the sea as blue. It has written in.",
    "We said the bridge at Dunlow Cross was closed. It is open. It is the river that is closed.", "We gave the time as four o'clock. It was, and we apologise.",
    "We referred to Pale Harbour as picturesque. Residents ask that we come and look.", "The weather yesterday was read out in the wrong order. It has since happened in the right one.",
    "We called the brass band tuneful. This was an opinion, and has been withdrawn.", "A photograph captioned, the committee, was in fact a hedge. The committee is flattered.",
    "We said nobody was hurt. We should have said nobody has complained.", "The recipe on Tuesday should have read, a pinch of salt. Not a pound.",
    "We described the fog as lifting. It was stretching.", "The tide times for Saltmoor Ness were printed upside down. The tide followed them, and we regret the confusion.",
    "We named the wrong goose.", "We said, more on that later. There was no more. That was all of it.",
    "We said the queue in Kettle Fen was for nothing. We have been asked to say it is for something.",
    "We described the well as a wishing well. It prefers, well.",
    "The bell did not ring itself. It was rung by nobody, which is different.",
    "We called it lambing season. The lambs have asked for, arrival.",
    "We said there were nine biscuits. We now believe that figure was optimistic."
  ];
  var CORRECTION_REPLIES = [
    "That one was yours.", "That was not mine. I would remember being that wrong.", "We do a great many of these.", "I stand by the original.",
    "Who checks the corrections?", "We will be correcting that correction by the top of the hour.", "It was true when I read it.", "Apologies to all concerned, and to the sea.",
    "I did say, at the time.", "Every hour, a little less certain."
  ];
  var QUIZ = [
    "How many sides has a circle? The lines close at noon.", "Which is heavier, a ton of fog, or a ton of feathers that have been in the fog?",
    "What comes after Wednesday, generally?", "Name the capital of Kessari. Take your time. We all are.", "If a ferry leaves Quillmarsh at nine, where is the goose?",
    "What is the opposite of a lighthouse?", "How long is the coast road? Show your working.", "True or false. This is the question.",
    "Who was the first mayor of Pellford, and why did nobody stop him?", "Finish the proverb. A bird in the hand is worth.", "What is the sound of one bell not ringing?",
    "Spell fog, backwards, and then explain yourself.",
    "A queue has a front and a back. Which is which, and who decides?",
    "How many biscuits were in the tin? Careful.",
    "What number comes before twenty-four? Have you seen it?",
    "If a bell rings itself, who is called?"
  ];
  var QUIZ_REPLIES = [
    "I know this one. No. I knew it.", "Do not say the answer. You always say the answer.", "The winner from last week has still not been found.",
    "The prize is a tea towel. It is always a tea towel.", "Nobody has ever rung in.", "Is there an answer on the card? Turn it over. There is not, is there?",
    "That is easier than the one yesterday.", "I would like to phone a friend. I would like a friend.", "Answers on a postcard, to Jamsyk, wherever he is.",
    "I got that wrong at the staff party."
  ];
  var ONE_THING = /florin|timber|metal|string|Sea|Silence/;       // these take a singular verb
  function genMarkets(hour) {
    var c = unused(hour, COMMODITIES), m = unused(hour, MARKET_MOVES);
    if (!c || !m) return null;
    if (ONE_THING.test(c)) m = m.replace(/^are /, 'is ').replace(/^were /, 'was ').replace(/\bhave been\b/, 'has been').replace('what they were', 'what it was').replace('all of them', 'all of it').replace(/\btheir\b/g, 'its');
    return cast(hour, [['L', pick(['The markets. ', 'Business news. ', 'A look at the money. ']) + c + ' ' + m + '.'], ['O', pick(MARKET_REPLIES)]], nextLead(hour));
  }
  function genCorrection(hour) {
    var c = unused(hour, CORRECTIONS);
    if (!c) return null;
    return cast(hour, [['L', pick(['A correction. ', 'A clarification. ', 'We have been asked to correct something. ']) + c], ['O', pick(CORRECTION_REPLIES)]], nextLead(hour));
  }
  function genQuiz(hour) {
    var q = unused(hour, QUIZ);
    if (!q) return null;
    return cast(hour, [['L', pick(['The quiz question. ', 'Time for the teaser. ', 'The question of the hour. ']) + q], ['O', pick(QUIZ_REPLIES)]], nextLead(hour));
  }

  /* ---------- further features: lost and found, announcements, travel, sponsors ---------- */
  var FOUND = [
    "Found at Mistral Quay: one left shoe, still walking.", "Found on the night bus: a birthday cake, lit.", "Lost near Dunlow Cross: a sense of direction. If found, do not follow it.",
    "Found in the library at Harrowmere: a bookmark, eleven pages ahead of the reader who left it.", "Lost at the harbour: one anchor. The other kind.",
    "Found on the coast road: a signpost pointing at itself.", "Handed in at Tolling Cross: somebody's turn.", "Lost in Venn Hollow: the fourteenth hour. Last seen between three and four.",
    "Found at the ferry terminal: a ticket for yesterday, unused, and impatient.", "Lost at the winter fair: a child's balloon, later seen at a considerable altitude, reading the weather.",
    "Found in a hedge at Luthen Mire: a census form, completed.", "Handed in at Pale Harbour: a tune. The owner may hum to claim it.",
    "Lost somewhere on the Lantern Coast: Jamsyk. No. Sorry. That is a different list.", "Found under the studio desk: nothing. We were asked to check, and to say so."
  ];
  var FOUND_REPLIES = [
    "Somebody will be missing that.", "I handed one of those in myself, once. Nobody thanked me.", "It will sit in a drawer until the end of time. They all do.",
    "Should we describe it more carefully?", "I think that might be mine. No. Mine had a ribbon.", "The lost property office closes at four. It is always four there.",
    "People are careless. I say that with love, and with a list.", "If it is not claimed in a week, it goes to the mayor.", "Who checks under the desk?", "I would not go back for it."
  ];
  var ANNOUNCEMENTS = [
    "Married, at Harrowmere: a lighthouse keeper and the sea, after a long engagement.", "Born, at Kettle Fen: twins. Both early, one considerably.",
    "Engaged: the postmaster of Mistral Quay and a woman who has not yet met him, but has had his letters.", "Retired, after fifty years: the Dunlow Cross bridge. It will be replaced by a younger bridge.",
    "Reunited, at Orrin Bay: a fisherman and a hat he lost in his twenties. Both have aged.", "Graduated, from the Harrowmere institute: the entire class in advanced waiting. The ceremony is yet to be scheduled.",
    "Christened, at Tolling Cross: a boat, a bell and, owing to a mix-up, a Thursday.", "Celebrating a golden anniversary: Mister and Missus Pell of Pellford, who say the secret is separate umbrellas.",
    "Promoted: the deputy fog warden of Ostrel Point, to fog warden. The fog was consulted.", "Adopted, by the town of Amberwell: one stray afternoon.",
    "Reconciled, after a long silence: the two halves of Castermouth. Talks continue about the middle.", "Welcomed home, at Saltmoor Ness: a tide that had been away."
  ];
  var ANNOUNCEMENT_REPLIES = [
    "Lovely. I do like a happy one.", "We wish them every happiness, and a dry summer.", "I gave them six months. I am glad to be wrong.", "Send a card. From both of us. Separately.",
    "That is the first good news in an hour.", "I was at the last one. The cake was a model of the harbour.", "They will have their work cut out.", "Nobody ever announces us.",
    "I should like to be reconciled with something.", "It will not last. Nothing does on this desk. I mean elsewhere."
  ];
  var ROUTES = ['The coast road', 'The ferry to Lower Quillmarsh', 'The night bus', 'The inland line', 'The cliff path', 'The old bridge at Dunlow Cross', 'The stairway down to the harbour',
    'The causeway to Quoin Island', 'The branch line to Wethercombe', 'The high road over the Tessing hills', 'The towpath at Greywater Weir', 'The lane to Luthen Mire'
  ];
  var ROUTE_STATUS = [
    'is running eleven minutes behind itself', 'is closed in one direction, and reluctant in the other', 'is open, but nobody recommends it', 'has been diverted through a town it does not usually visit',
    'is subject to gulls', 'is flowing freely, which has alarmed the authorities', 'is busy with people who have changed their minds', 'is single file, by tradition',
    'is shut until the fog signs for it', 'is quicker on foot, and quicker still by staying at home', 'is operating a Sunday service, on a day that is not Sunday', 'is clear, apart from the one car'
  ];
  var TRAVEL_REPLIES = [
    "I came in that way. I think.", "Allow extra time. Allow all of it.", "It was like that when I was a girl. It was like that when everybody was.", "They say that every evening and people still go.",
    "Is there an alternative route? There never is.", "I would take the other way, if there were one.", "Somebody is sitting in that now, listening to us. Hello.", "That will be the gulls again.",
    "Whoever is in the one car, we are thinking of you.", "Travel news always sounds like a warning. Tonight it is one."
  ];
  var SPONSORS = ['Hobb and Daughter, makers of string', 'the Pale Harbour Rope Walk', 'Castermouth Municipal Umbrellas', 'Ostrel Point Tinned Fog', 'the Kessari Bench Board',
    'Wethercombe Wool', 'Venn Hollow Clocks, both of them', 'the Tide Table Company', 'Luthen Mire Peat and Sundries', 'Brackenholt Paper, what is left of it'
  ];
  var SLOGANS = ["It will do.", "Since before you asked.", "You will not notice the difference, and neither will they.", "Trusted by people who had no choice.", "Ask for it by name. It will not come.",
    "Now with more.", "As seen from a distance.", "There when you need it, and for some time after.", "Good enough for the harbour master.", "Do not look inside."
  ];
  var SPONSOR_REPLIES = [
    "I use that. I think everybody does. I think it is the only one.", "My mother swore by them. Loudly.", "They sent a hamper once. It was empty, and very heavy.", "I have never seen it in a shop.",
    "Was that a slogan or a threat?", "Read it again with less feeling.", "They pay us in the product. That explains the cupboard.", "I did not know we were for sale."
  ];
  function genFound(hour) {
    var f = unused(hour, FOUND);
    if (!f) return null;
    return cast(hour, [['L', pick(['Lost and found. ', 'From the lost property office. ', 'A lost property notice. ']) + f], ['O', pick(FOUND_REPLIES)]], nextLead(hour));
  }
  function genAnnouncement(hour) {
    var a = unused(hour, ANNOUNCEMENTS);
    if (!a) return null;
    return cast(hour, [['L', pick(['The announcements. ', 'From the notices page. ', 'Family announcements. ']) + a], ['O', pick(ANNOUNCEMENT_REPLIES)]], nextLead(hour));
  }
  function genTravel(hour) {
    var r = unused(hour, ROUTES), st = unused(hour, ROUTE_STATUS);
    if (!r || !st) return null;
    return cast(hour, [['L', pick(['Travel. ', 'On the roads and rails. ', 'For those setting out. ']) + r + ' ' + st + '.'], ['O', pick(TRAVEL_REPLIES)]], nextLead(hour));
  }
  function genSponsor(hour) {
    var sp = unused(hour, SPONSORS), sl = unused(hour, SLOGANS);
    if (!sp || !sl) return null;
    return cast(hour, [['L', pick(['This part of the programme is supported by ', 'A word from ', 'We are asked to mention ']) + sp + '. ' + sl], ['O', pick(SPONSOR_REPLIES)]], nextLead(hour));
  }

  /* ---------- further features: programme listings, surveys, household hints ---------- */
  var PROGRAMMES = [
    "At eight, Gardeners' Answer Time, in which the gardeners are asked nothing.", "At nine, a documentary about this documentary.",
    "At half past nine, The Tide Tonight. Live, weather permitting, which it will not.", "At ten, Antiques, and the People Who Will Not Sell Them.",
    "At eleven, the film. We are not told which.", "After midnight, Open Fog, for adult learners.", "At six tomorrow, Good Morning Kessari, presented by nobody yet.",
    "At seven, Celebrity Tide Tables.", "At eight, The Bench. A drama in six parts, of which this is the ninth.", "Later, highlights of the queue.",
    "At ten, Late Bells.", "At eleven, a repeat of something you felt you had seen.", "The play tonight is a silence, adapted for television.",
    "Followed by the news, read by us."
  ];
  var LISTING_REPLIES = [
    "I auditioned for that.", "I never miss it. I have never seen it.", "Is that still running?", "We are on after that? We are on now.",
    "My mother is in that one. In the background, disapproving.", "They moved it from Tuesdays. There was a petition.", "It was better with the old presenter. The hedge.",
    "I shall set a reminder and ignore it.", "Do we ever get to watch any of it?", "They gave that our old slot. I have not forgiven them."
  ];
  var SURVEY_SHARE = ['six in ten', 'four out of five', 'a third of', 'nine tenths of', 'exactly half of', 'all but one of the', 'one in eleven', 'most'
  ];
  var SURVEY_PEOPLE = ['Kessari householders', 'ferry passengers', 'people who were asked twice', 'lighthouse keepers', 'people who answered the door', 'residents of Castermouth', 'people in queues', 'regular viewers'
  ];
  var SURVEY_FINDINGS = [
    "would rather not say", "believe the fog is closer than it was", "have never knowingly met a Tuesday", "think the sea is about the right size",
    "could not name their own mayor, even when he was in the room", "trust the weather forecast more than their own windows", "have an umbrella that is not theirs",
    "would move, if it were not for the furniture", "said yes, and then asked what the question was", "feel watched, mainly by gulls", "prefer the old Thursday",
    "are in a queue at this moment", "consider themselves average, which cannot be right", "wish to be removed from the survey"
  ];
  var SURVEY_REPLIES = [
    "Who do they ask? Nobody has ever asked me.", "That is higher than last year.", "And what did the rest say?", "I could have told them that for nothing.",
    "A survey is a way of being wrong in bulk.", "I am in the other group. I am always in the other group.", "Does that include the margin of error, or is that them?",
    "That is everybody I know.", "Good. It is nice to be counted.", "They rang me. I told them I was the weather."
  ];
  var HINTS = [
    "To remove a stain, forgive it.", "A squeaking door can be silenced by listening to what it wants.", "Keep bread fresh by not telling it the date.",
    "To find a lost key, buy a new lock and wait.", "Moths may be discouraged by firm conversation.", "A teaspoon of salt in the kettle will ruin the tea, but it will teach the kettle.",
    "Never iron on a Thursday. No reason is given, and none is needed.", "Store your winter coat somewhere it cannot see the summer.",
    "Draughts can be kept out with a rolled towel, or a reputation.", "To keep flies away, be less interesting.",
    "Windows should be cleaned from the inside, the outside, and occasionally in spirit.", "If the milk has turned, ask what it has turned into."
  ];
  var HINT_REPLIES = [
    "My grandmother did that. It never worked, and she never stopped.", "I am going to try that. On you.", "That is how I lost a kettle.",
    "Sound advice. I think. It has the shape of advice.", "I would not do that in my house. I assume I have a house.", "Write that down for Gerald.",
    "Practical, for once.", "Somebody learned that the hard way, and then wrote in."
  ];
  function genListings(hour) {
    var pr = unused(hour, PROGRAMMES);
    if (!pr) return null;
    return cast(hour, [['L', pick(['Later on KNN twenty-four News. ', 'Coming up on this channel. ', 'A look at what is on. ']) + pr], ['O', pick(LISTING_REPLIES)]], nextLead(hour));
  }
  function genSurvey(hour) {
    var f = unused(hour, SURVEY_FINDINGS);
    if (!f) return null;
    return cast(hour, [['L', pick(['A new survey finds that ', 'According to a poll, ', 'Researchers report that ']) + pick(SURVEY_SHARE) + ' ' + pick(SURVEY_PEOPLE) + ' ' + f + '.'], ['O', pick(SURVEY_REPLIES)]], nextLead(hour));
  }
  function genHint(hour) {
    var h = unused(hour, HINTS);
    if (!h) return null;
    return cast(hour, [['L', pick(['A household hint. ', 'The tip of the day. ', 'A hint, sent in by a viewer. ']) + h], ['O', pick(HINT_REPLIES)]], nextLead(hour));
  }

  /* ---------- derealisation only: failed memories, missing sensations, doubts about the world ---------- */
  var MEMORIES = ['your first day here', 'the last time it rained on you', 'what the newsroom looks like', 'your own front door', 'a meal that was not mentioned on air',
    'the name of your school', 'learning to read', 'the walk in this morning', 'who hired you', 'the face of a single viewer', 'a Thursday that was not in a script',
    'the sound of your own telephone', 'a colour that is not in this room', 'falling asleep', 'what you were doing at ten past four', 'anything from before the music'
  ];
  var MEMORY_ANSWERS = [
    "I remember being told about it.", "I remember the sentence, not the thing.", "Yes. No. It was the same as the one before.", "I remember deciding that I must.",
    "There is a gap there, shaped exactly like it.", "Only the way you remember a film somebody else saw.", "I reach for it and I get the desk.", "I think so. It has your handwriting on it.",
    "It is in my biography. I checked.", "I did, at the top of the hour.", "Ask me again and I will have a different answer, and it will also be wrong.", "I remember it in the third person.",
    "I remember the weather on the day. Only the weather.", "It was there a moment ago.", "No. And I do not think I am supposed to notice that.", "I remember remembering it."
  ];
  var MEMORY_CLOSERS = [
    "Neither do I. I was hoping one of us did.", "Then who is keeping it for us?", "That is two of us with the same hole.", "Write it down, in case it comes back.",
    "It will not come back. I do not think it was ever ours.", "Do not try too hard. The picture goes when you try.", "Mine is the same, but in a different typeface.",
    "I had a clearer one an hour ago. I think it was this one.", "Perhaps it is being saved for later.", "Then let us agree that it happened, and be kind about the details.",
    "I envy you the gap. Mine has edges.", "Say it again, slower. I want to watch you not remember.", "It is all right. Read the next card. The cards remember."
  ];
  var SENSE_QUESTIONS = [
    "Can you feel the desk under your hands?", "Is it warm in here?", "Can you smell anything? Anything at all?", "What is the floor like?", "Are you tired? Actually tired, in the legs?",
    "Is your mouth dry?", "Can you feel your own pulse?", "When you blink, does it go dark?", "Is the chair hard?", "Do your eyes sting, under these lights?", "Are you hungry?",
    "Can you hear yourself breathe?"
  ];
  var SENSE_ANSWERS = [
    "I know that it is there. That is not the same as feeling it.", "I have no complaint, which is not the same as yes.", "I get the word for it, and then nothing behind the word.",
    "I would say so, if I had to say something.", "It is the temperature of a picture.", "Now that you ask, there is nothing where the answer should be.",
    "I think I only do that when it is written down.", "Somebody decided I was comfortable.", "It does what it is drawn to do.", "I feel the idea of it, quite strongly.",
    "No. And I had not noticed until now, and I wish you had not asked.", "Yes. No. I said yes because that is what people say."
  ];
  var WORLD_DOUBTS = [
    "I do not think Pellford is a place. I think it is a word we say.", "I am not sure there is a sea. We have only ever had tide times.", "I have started to doubt the newsroom.",
    "I do not believe in the corridor any more.", "There may not be a morning. We only ever say good evening.", "I am no longer certain about Thursday.",
    "The viewers may be one person, written down many times.", "I think the weather is only a list.", "I doubt the door. I doubt it very much.",
    "There is no outside to this picture. There is only more picture.", "I think the hour is all there is. I think it just comes round again.",
    "I do not think the fog was ever anywhere. I think it is the edge.", "I think the towns are only as big as their names.", "I do not think anybody has ever been born in Kessari. I think we just announce them."
  ];
  var WORLD_REPLIES = [
    "Do not say that on air.", "I have thought so for a while. I was waiting for you.", "Then what have we been reporting?", "Keep your voice down. The hum hears.",
    "And yet we go on reading it out.", "Lower your eyes when you say that. It is behind you.", "If that is true, I would rather not have been told.",
    "It is a comfort, in a way. It means nobody was hurt.", "Then we are the only two things here.", "Say it again and I will have to believe you.",
    "That is the picture talking. It is very worn tonight.", "I will hold on to the desk. You hold on to me.", "Then I have been pointing at nothing, very confidently, for years.",
    "Careful. If the towns go, we go with them."
  ];
  function genMemory(hour) {
    var m = unused(hour, MEMORIES);
    if (!m) return null;
    return cast(hour, [['L', pick(['Do you remember ', 'Tell me honestly. Do you remember ', 'Can you remember ']) + m + '?'], ['O', pick(MEMORY_ANSWERS)], ['L', pick(MEMORY_CLOSERS)]], nextLead(hour));
  }
  function genSenses(hour) {
    var q = unused(hour, SENSE_QUESTIONS);
    if (!q) return null;
    return cast(hour, [['L', q], ['O', pick(SENSE_ANSWERS)], ['L', pick(REAL_CLOSERS)]], nextLead(hour));
  }
  function genWorld(hour) {
    var d = unused(hour, WORLD_DOUBTS);
    if (!d) return null;
    return cast(hour, [['L', d], ['O', pick(WORLD_REPLIES)]], nextLead(hour));
  }

  /* generated exchanges, by phase. Each returns a full scene. */
  function genStrange(hour) {
    var n = randomNews(), q, a;
    var form = rnd(4);
    if (form === 0) { q = 'What does ' + lowerFirst(n.subj) + ' say about it?'; a = n.subj + ' says ' + pick(QUOTES) + '.'; }
    else if (form === 1) { q = 'Why would anyone ' + n.action + '?'; a = pick(REASONS); }
    else if (form === 2) { q = 'And how long does it take to ' + n.action + '?'; a = pick(DURATIONS); }
    else { q = 'Has ' + n.place + ' done this sort of thing before?'; a = pick(HISTORY); }
    return cast(hour, [['L', n.text], ['O', q], ['L', a], ['O', pick(STRANGE_REMARKS)]], nextLead(hour));
  }
  function genGrievance(hour) {
    var n = randomNews();
    return cast(hour, [
      ['L', n.text],
      ['O', 'You read that like ' + pick(SIMILES) + '.'],
      ['L', 'At least I ' + pick(VIRTUES) + '.'],
      ['O', pick(GRIEVANCE_CLOSERS)]
    ], nextLead(hour));
  }
  function genInsults(hour) {
    var one = randomInsult(), two = randomInsult();
    return cast(hour, [
      ['L', 'Do you know your trouble, {O}? ' + one.charAt(0).toUpperCase() + one.slice(1) + '.'],
      ['O', 'And ' + two + '.'],
      ['L', pick(GRIEVANCE_CLOSERS)]
    ], nextLead(hour));
  }
  function genReality(hour) {
    var n = randomNews();
    var q = pick([
      'Have you ever met ' + lowerFirst(n.subj) + '?',
      'Who told us about ' + lowerFirst(n.subj) + '?',
      'Have you ever been to ' + n.place + '?',
      'Could you find ' + n.place + ' on a map? Is there a map?'
    ]);
    return cast(hour, [['L', n.text], ['O', q], ['L', pick(REAL_ANSWERS)], ['O', pick(REAL_CLOSERS)]], nextLead(hour));
  }
  function genObjects(hour) {
    return cast(hour, [
      ['L', pick(OBJECT_QUESTIONS).replace('{obj}', pick(OBJECTS))],
      ['O', pick(OBJECT_ANSWERS)],
      ['L', pick(REAL_CLOSERS)]
    ], nextLead(hour));
  }
  function genViewer(hour) {
    return cast(hour, [['L', pick(ACCUSATIONS)], ['O', pick(VIEWER_REPLIES)]], nextLead(hour));
  }
  /* The bickering phase: one anchor tells the other to shut up. Each exchange is used once an hour. */
  var SHUT_UPS = [
    [['L', 'Shut up, {O}.'], ['O', 'I have not said anything.'], ['L', 'You were about to. I could hear you getting ready.']],
    [['L', 'Will you shut up.'], ['O', 'I am reading the news.'], ['L', 'Then read it with your mouth closed.']],
    [['L', 'Shut up. Shut up. Shut up.'], ['O', 'That is three.'], ['L', 'I have more. I was saving them.']],
    [['L', 'I am going to ask you, on air, to shut up.'], ['O', 'You have just asked.'], ['L', 'That was the notice. This is the asking. Shut up.']],
    [['O', 'If I could add one thing.'], ['L', 'You could not. Shut up.'], ['O', 'It was about the ferry.'], ['L', 'The ferry can shut up as well.']],
    [['L', 'Shut your mouth, {O}. Gently. Like a drawer.'], ['O', 'You shut yours.'], ['L', 'Mine is working. Mine is the one on the contract.']],
    [['L', 'Oh, shut up.'], ['O', 'No. You shut up.'], ['L', 'I said it first.'], ['O', 'And I said it better.']],
    [['L', 'Be quiet.'], ['O', 'I beg your pardon.'], ['L', 'I was being polite. The other version is shut up. You may choose.']],
    [['L', 'Shut up, shut up, and after that, shut up.'], ['O', 'In that order?'], ['L', 'In any order. They are all for you.']],
    [['L', '{O}. Shut. Up.'], ['O', 'You cannot say that on television.'], ['L', 'I have said it on television. It went out. It is in people\'s houses now.']],
    [['O', 'What I think the viewers would like to know.'], ['L', 'The viewers would like you to shut up.'], ['O', 'You have not asked them.'], ['L', 'I can feel it coming through the lens.']],
    [['L', 'Shut up before I finish this sentence.'], ['O', 'I will not.'], ['L', 'Then I am not going to finish it, and we shall both sit here.']],
    [['L', 'For once in your working life, shut up.'], ['O', 'I shut up on Tuesday.'], ['L', 'You breathed loudly on Tuesday. I do not count that.']],
    [['L', 'Shut up, you.'], ['O', 'Shut up, yourself.'], ['L', 'I cannot. Somebody has to read the temperatures.'], ['O', 'I read the temperatures.'], ['L', 'Then shut up and read them.']],
    [['L', 'I have written something on this card for you.'], ['O', 'What does it say?'], ['L', 'It says shut up. In capitals. I went over it twice.']],
    [['L', 'Would you shut up, please.'], ['O', 'Since you said please.'], ['L', 'I take the please back. Shut up without it.']],
    [['O', 'In my experience.'], ['L', 'Shut up about your experience.'], ['O', 'In my opinion.'], ['L', 'Shut up about that as well. Try a third thing. I am ready.']],
    [['L', 'Shut up, {O}. I mean it kindly. No. I mean it the other way.'], ['O', 'I had worked that out.']],
    [['L', 'There is a button under this desk that makes you shut up.'], ['O', 'There is not.'], ['L', 'Then why have you gone quiet?'], ['O', 'I was looking for the button.']],
    [['L', 'Shut it.'], ['O', 'Shut what?'], ['L', 'All of it. Everything on you that opens.']],
    [['L', 'I should like one minute in which you shut up.'], ['O', 'Starting when?'], ['L', 'It has started. You have already spoiled it. Shut up again.']],
    [['L', 'Shut up and let me read.'], ['O', 'You are not reading. You are looking at me.'], ['L', 'I am reading you. It says shut up.']],
    [['O', 'I only want to say.'], ['L', 'Shut up.'], ['O', 'One word.'], ['L', 'That was two. Shut up twice.']],
    [['L', 'My mother told me never to say shut up.'], ['O', 'She was right.'], ['L', 'She had not met you. Shut up.']],
    [['L', 'Shut up, {O}, or I will read your weather for you, badly.'], ['O', 'You would not.'], ['L', 'Sunny. Everywhere. For ever. Shut up.']],
    [['L', 'You shut up, I shut up, and we let the ticker do the talking.'], ['O', 'For how long?'], ['L', 'Until it says something about you.'], ['O', 'Then you shut up first.']],
    [['L', 'Shut up.'], ['O', 'Make me.'], ['L', 'I cannot reach. That is the only reason this desk is the width it is.']],
    [['L', 'I will say this once, quietly, and then loudly. Shut up.'], ['O', 'That was the quiet one?'], ['L', 'Shut up! That was the loud one.']],
    [['L', 'Shut up about {grudge}.'], ['O', 'I had not mentioned it.'], ['L', 'You were thinking it at me. Shut up in there as well.']],
    [['L', 'Shut up, and take {item} with you.'], ['O', 'It is not mine.'], ['L', 'Then shut up and leave it. I shall deal with it after the hour.']]
  ];
  function genShutUp(hour) {
    var left = [];
    for (var i = 0; i < SHUT_UPS.length; i++) if (!hour.cores['shut' + i]) left.push(i);
    if (!left.length) return null;
    var k = pick(left);
    hour.cores['shut' + k] = true;
    hour.heat += 1;
    return cast(hour, SHUT_UPS[k], nextLead(hour));
  }

  var GENERATORS = {
    // the three off-screen desks are listed more than once, so they come up often
    strange: [genStrange, genStrange, genReporter, genReporter, genReporterExtra, genReporterExtra, genHoroscope, genMail, genThought, genClassified, genOnThisDay, genNotice, genMarkets, genCorrection, genQuiz, genFound, genAnnouncement, genTravel, genSponsor, genListings, genSurvey, genHint],
    grievance: [genGrievance, genGrievance, genInsults, genShutUp, genShutUp, genShutUp, genReporter, genReporter, genReporterExtra, genMail, genNotice, genCorrection, genTravel, genSurvey],
    reality: [genReality, genReality, genObjects, genReporter, genReporter, genReporterExtra, genHoroscope, genThought, genOnThisDay, genClassified, genQuiz, genMarkets, genFound, genSponsor, genListings, genHint,
      genMemory, genMemory, genSenses, genSenses, genWorld, genWorld],   // the phase leans on its own material
    viewer: [genViewer]
  };
  /* last resort, so there is never dead air: one anchor simply reads another bulletin */
  function genFallback(hour) {
    var n = randomNews();
    var reaction = pick([
      'I have never trusted ' + lowerFirst(n.subj) + '.',
      'Typical ' + n.place + '.',
      'Why is it always ' + n.place + '?',
      'Not ' + lowerFirst(n.subj) + ' again.',
      'I could have told you that about ' + n.place + '.',
      'You would think ' + lowerFirst(n.subj) + ' had better things to do than ' + n.action + '.',
      'If I lived in ' + n.place + ', I would move.',
      'Somebody in ' + n.place + ' is going to regret that.'
    ]);
    return cast(hour, [['L', pick(NEWS_INTROS) + ' ' + n.text], ['O', reaction]], nextLead(hour));
  }


  /* ---------- helpers ---------- */
  function rnd(n) { return Math.floor(rand() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Turns a [role, text] dialogue into concrete turns for a given lead anchor. */
  function cast(hour, dialogue, lead) {
    var other = OTHER[lead];
    return dialogue.map(function (d) {
      var who = d[0] === 'L' ? lead : d[0] === 'O' ? other : d[0];
      var text = d[1]
        .replace(/\{L\}/g, NAME[lead]).replace(/\{O\}/g, NAME[other])
        .replace(/\{Lfull\}/g, FULL[lead]).replace(/\{Ofull\}/g, FULL[other])
        .replace(/\{Obio\}/g, BIO[other])
        .replace(/\{r\}/g, hour.region)
        .replace(/\{item\}/g, hour.item)
        .replace(/\{grudge\}/g, hour.grudge)
        .replace(/\{sci\}/g, hour.science.name)
        .replace(/\{prevItem\}/g, hour.prev ? hour.prev.item : hour.item)
        .replace(/\{prevGrudge\}/g, hour.prev ? hour.prev.grudge : hour.grudge);
      // names such as 'the Lantern Coast' bring their own article, and may begin a sentence
      text = text.replace(/\b([Tt]he) the\b/g, '$1')
        .replace(/\b(I|i)n (the Lantern Coast|Quoin Island)\b/g, function (m, i, p) { return (i === 'I' ? 'On ' : 'on ') + p; }).replace(/\bat the Lantern Coast\b/g, 'on the Lantern Coast').replace(/([^.][.?!] )([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
      text = text.charAt(0).toUpperCase() + text.slice(1);
      return { anchor: who, text: text };
    });
  }

  function nextLead(hour) {
    hour.lead = OTHER[hour.lead];
    return hour.lead;
  }

  /* Stories already read out this hour (so later scenes only refer to things the viewer heard). */
  function reported(hour, wantTragic) {
    return hour.stories.filter(function (s) { return hour.read[s.id] && !!s.tragic === !!wantTragic; });
  }

  /* ---------- scene builders ----------
     Each returns an array of turns, or null if it has nothing to offer right now. */

  function sceneGeneral(hour) {
    var turns = [];
    if (!hour.flags.opened) {
      hour.flags.opened = true;
      turns.push({ anchor: 'a', text: 'Good evening. This is KNN twenty-four News, the voice of Kessari. I am Margit Halloway-Tesk.' });
    }
    var next = hour.stories.filter(function (s) { return !hour.read[s.id]; })[0];
    if (next) {
      hour.read[next.id] = 'a';
      next.report.forEach(function (line) { turns.push({ anchor: 'a', text: line }); });
      return turns;
    }
    turns.push({ anchor: 'a', text: pick(NEWS_INTROS) + ' ' + randomNews().text });
    return turns;
  }

  function forecastLine() {
    return 'For ' + pick(TOWNS) + ': ' + pick(CONDITIONS) + '. A high of ' + (4 + rnd(15)) + '.';
  }

  function sceneWeather(hour) {
    var sci = hour.science;
    var n = hour.count.weather;
    if (n === 0) {
      return [{ anchor: 'b', text: 'Thank you, Margit. Teodor Brannick-Osei, at the weather and science desk.' },
              { anchor: 'b', text: forecastLine() }];
    }
    if (n >= 2 && !hour.flags.scienceRead) {
      hour.flags.scienceRead = true;
      return cast(hour, sci.report.map(function (l) { return ['b', l]; }), 'b');
    }
    if (n >= 3 && n % 3 === 0) {
      return cast(hour, [['b', pick([
        'A further note from {r}. The team studying {sci} has asked whether anyone else has noticed it.',
        'The {r} team has sent a chart. It is a line going up, and then a small drawing of a face.',
        'I will keep you updated on {sci}. I have a feeling I will have to.',
        'For those in {r}: the advice is to carry on as normal, and to keep a note of what normal was.'
      ])]], 'b');
    }
    if (n >= 3 && n % 3 === 1) {
      return [{ anchor: 'b', text: (pick(INSTRUMENTS) + ' at ' + pick(TOWNS) + ' ').replace('at the Lantern Coast', 'on the Lantern Coast') + pick(READINGS) + '.' }];
    }
    return [{ anchor: 'b', text: forecastLine() }];
  }

  var SCENES = {};

  SCENES.strange = [
    /* a reported story comes back, stranger each time */
    function storyTwist(hour) {
      var pool = reported(hour, false);
      var level1 = pool.filter(function (s) { return !hour.done['t1' + s.id]; });
      var level2 = pool.filter(function (s) { return hour.done['t1' + s.id] && !hour.done['t2' + s.id]; });
      var s, key;
      if (level1.length && (hour.count.strange < 4 || !level2.length)) { s = pick(level1); key = 't1'; }
      else if (level2.length) { s = pick(level2); key = 't2'; }
      else return null;
      hour.done[key + s.id] = true;
      return cast(hour, key === 't1' ? s.twist1 : s.twist2, nextLead(hour));
    },
    function scienceTwist(hour) {
      var sci = hour.science;
      if (!hour.flags.scienceRead) return null;
      if (!hour.done.sci1) { hour.done.sci1 = true; return cast(hour, sci.twist1, 'b'); }
      if (!hour.done.sci2 && hour.count.strange >= 5) { hour.done.sci2 = true; return cast(hour, sci.twist2, 'b'); }
      return null;
    },
    /* a short odd bulletin with a question and an answer */
    function oddBulletin(hour) {
      var left = ODD_BULLETINS.filter(function (o) { return !hour.done['odd' + o]; });
      if (!left.length) return null;
      var odd = pick(left);
      hour.done['odd' + odd] = true;
      return cast(hour, [
        ['L', 'From ' + pick(TOWNS) + ': ' + odd + '.'],
        ['O', pick(STRANGE_REMARKS)]
      ], nextLead(hour));
    },
    /* the first cracks */
    function firstFriction(hour) {
      if (hour.count.strange < 6 || hour.done.friction) return null;
      hour.done.friction = true;
      return cast(hour, [
        ['L', 'You are reading faster than usual.'],
        ['O', 'The stories are getting longer.'],
        ['L', 'The stories are getting something. I would not say longer.'],
        ['O', 'Just read your card, {L}.']
      ], nextLead(hour));
    },
    function correction(hour) {
      if (hour.done.correction) return null;
      hour.done.correction = true;
      return cast(hour, [
        ['L', "A correction. Earlier we said the high in {r} would be eleven."],
        ['O', "And what should it have been?"],
        ['L', "Eleven. But the correction asks us to say it again, more carefully."],
        ['O', "Eleven."],
        ['L', "Thank you. They say that was better."]
      ], nextLead(hour));
    },
    function trafficReport(hour) {
      if (hour.done.traffic) return null;
      hour.done.traffic = true;
      return cast(hour, [
        ['L', "A look at the roads. The coast road is clear in both directions."],
        ['O', "That makes a change."],
        ['L', "It is clear because nobody has come back along it since Tuesday."],
        ['O', "And the inland route?"],
        ['L', "The inland route says, try the coast road."]
      ], nextLead(hour));
    },
    function sportsResults(hour) {
      if (hour.done.sport) return null;
      hour.done.sport = true;
      return cast(hour, [
        ['L', "The sports results. Harrowmere two, Castermouth two."],
        ['O', "A draw, then."],
        ['L', "No. Harrowmere won. Both twos are theirs."],
        ['O', "How does that work?"],
        ['L', "The league table has been taken away for cleaning."]
      ], nextLead(hour));
    },
    function lostProperty(hour) {
      if (hour.done.lost) return null;
      hour.done.lost = true;
      return cast(hour, [
        ['L', "A notice from the lost property office at Tolling Cross. They are holding one umbrella, one glove, and an afternoon."],
        ['O', "An afternoon?"],
        ['L', "A Wednesday one. Mild. Slightly used."],
        ['O', "How does somebody lose an afternoon?"],
        ['L', "The office says it happens more than you would think, and almost always to the same people."]
      ], nextLead(hour));
    },
    function crossToJamsyk(hour) {
      if (hour.done.cross) return null;
      hour.done.cross = true;
      return cast(hour, [
        ['L', "We can cross now to our live reporter, Jamsyk Orton, who is in {r}. Jamsyk?"],
        ['O', "He is not there."],
        ['L', "He is there. It is the line that is not. It has gone to static again."],
        ['O', "What was he going to tell us?"],
        ['L', "His notes just say, it is worse than they told me, send a coat."]
      ], nextLead(hour));
    },
    function quintOvernight(hour) {
      if (hour.done.overnight) return null;
      hour.done.overnight = true;
      return cast(hour, [
        ['L', "Quint Forsyth has sent up the overnight sport."],
        ['O', "What sport is played overnight?"],
        ['L', "He does not specify. He says both sides were very brave, and the moon was excellent."],
        ['O', "Who won?"],
        ['L', "Quint says, in a very real sense, the night."]
      ], nextLead(hour));
    },
    function annaliseReviewsScience(hour) {
      if (hour.done.annasci || !hour.flags.scienceRead) return null;
      hour.done.annasci = true;
      return cast(hour, [
        ['L', "Annalise O'Rourse has filed a review of {sci} in {r}."],
        ['O', "That is science. That is not culture."],
        ['L', "She disagrees. She calls it derivative, and says she has seen it done better in Castermouth."],
        ['O', "Done better by whom?"],
        ['L', "She will not say. Annalise never says."]
      ], nextLead(hour));
    },
    function recipeOfTheDay(hour) {
      if (hour.done.recipe) return null;
      hour.done.recipe = true;
      return cast(hour, [
        ['L', "Now, the recipe of the day. You will need one onion, a pan, and a firm sense of who you are."],
        ['O', "What are we making?"],
        ['L', "It does not say. It says the onion will know."],
        ['O', "And how long in the oven?"],
        ['L', "Until it is ready, or you are. Serves four. Or one, slowly."]
      ], nextLead(hour));
    },
    function missingCat(hour) {
      if (hour.done.cat) return null;
      hour.done.cat = true;
      return cast(hour, [
        ['L', "A cat has been reported missing in Amberwell. He is grey, answers to Biscuit, and was last seen entering a painting."],
        ['O', "Entering a painting?"],
        ['L', "A landscape. Witnesses say he seemed to know where he was going."],
        ['O', "Is there a reward?"],
        ['L', "The owner asks only that, if you see him in the background of anything, you let her know."]
      ], nextLead(hour));
    },
    function schoolClosures(hour) {
      if (hour.done.school) return null;
      hour.done.school = true;
      return cast(hour, [
        ['L', "School closures. Dunlow Cross Primary is closed today, owing to a shortage of Tuesday."],
        ['O', "It is not Tuesday."],
        ['L', "That is the shortage."]
      ], nextLead(hour));
    },
    function lotteryNumbers(hour) {
      if (hour.done.lottery) return null;
      hour.done.lottery = true;
      return cast(hour, [
        ['L', "The lottery numbers for tonight. Four. Nineteen. A feeling of unease. Thirty-one. And the bonus ball is blue."],
        ['O', "Blue is not a number."],
        ['L', "It is tonight. Nobody has won, but several people have been thanked."]
      ], nextLead(hour));
    },
    function pollenCount(hour) {
      if (hour.done.pollen) return null;
      hour.done.pollen = true;
      return cast(hour, [
        ['L', "The pollen count today is high."],
        ['O', "How high?"],
        ['L', "They stopped counting at lunchtime. One of the counters has been taken home."],
        ['O', "And tomorrow?"],
        ['L', "Tomorrow the pollen will be counting us."]
      ], nextLead(hour));
    },
    function shippingForecast(hour) {
      if (hour.done.shipping) return null;
      hour.done.shipping = true;
      return cast(hour, [
        ['L', "The shipping forecast. Garrowby, Ostrel, Quoin. Southwest four, becoming ideas."],
        ['O', "Becoming what?"],
        ['L', "Ideas. Occasionally good. Visibility moderate, or a feeling."],
        ['O', "And further out?"],
        ['L', "Further out has been asked not to."]
      ], nextLead(hour));
    },
    function birthdayGreetings(hour) {
      if (hour.done.birthday) return null;
      hour.done.birthday = true;
      return cast(hour, [
        ['L', "Birthday greetings. To Edith in Wethercombe, who is one hundred and four today."],
        ['O', "Many happy returns, Edith."],
        ['L', "And to Edith in Wethercombe, who is one hundred and five tomorrow."],
        ['O', "The same Edith?"],
        ['L', "The family says she is in a hurry."]
      ], nextLead(hour));
    },
    function theRoundabout(hour) {
      if (hour.done.roundabout) return null;
      hour.done.roundabout = true;
      return cast(hour, [
        ['L', "Travel news. The new roundabout at Tolling Cross is now open."],
        ['O', "Is the traffic flowing?"],
        ['L', "Four cars went in this morning. None has yet chosen to leave."],
        ['O', "Are they stuck?"],
        ['L', "They say they are happy. They have started a newsletter."]
      ], nextLead(hour));
    },
    function wordOfTheDay(hour) {
      if (hour.done.word) return null;
      hour.done.word = true;
      return cast(hour, [
        ['L', "The word of the day is, hithermost."],
        ['O', "Meaning?"],
        ['L', "Nearest to here. As in, of the two of us, I am hithermost to the camera."],
        ['O', "You are not."],
        ['L', "It is only an example."],
        ['O', "It is a provocation with a dictionary."]
      ], nextLead(hour));
    },
    function jamsykAndTheGoose(hour) {
      if (hour.done.jgoose) return null;
      hour.done.jgoose = true;
      return cast(hour, [
        ['L', "Jamsyk Orton has reached the Quillmarsh ferry."],
        ['O', "At last. What does he say?"],
        ['L', "He says the goose has asked to see his ticket."],
        ['O', "Does he have one?"],
        ['L', "He has a press pass. The goose is considering it."]
      ], nextLead(hour));
    },
    function quintsCommentary(hour) {
      if (hour.done.commentary) return null;
      hour.done.commentary = true;
      return cast(hour, [
        ['L', "Quint has asked us to play a clip of his commentary."],
        ['O', "We cannot play clips."],
        ['L', "So he has written it out. It says, oh. Oh. Oh no. Oh yes. Oh."],
        ['O', "What happened?"],
        ['L', "He does not say. He says you had to be there, and that he is not sure he was."]
      ], nextLead(hour));
    },
    function annaliseAtThePantomime(hour) {
      if (hour.done.panto) return null;
      hour.done.panto = true;
      return cast(hour, [
        ['L', "Annalise O'Rourse attended the pantomime for children in Brackenholt."],
        ['O', "Was she kind?"],
        ['L', "She shouted, he is behind you, and then explained at length why that was a structural weakness."],
        ['O', "To the children?"],
        ['L', "To the dame. During the song."]
      ], nextLead(hour));
    },
    function crossedLines(hour) {
      if (hour.done.crossed) return null;
      hour.done.crossed = true;
      return cast(hour, [
        ['L', "We have a line to Jamsyk. A clear one, they tell me. Jamsyk, can you hear us?"],
        ['O', "Well? Is he there?"],
        ['L', "It is Quint. They have put us through to the sports desk."],
        ['O', "What is Quint saying?"],
        ['L', "He is reading out the scores. He thinks we are Jamsyk."]
      ], nextLead(hour));
    },
    function theSharedWall(hour) {
      if (hour.done.wall) return null;
      hour.done.wall = true;
      return cast(hour, [
        ['L', "There has been a complaint from the culture desk about the sports desk."],
        ['O', "About the noise?"],
        ['L', "Annalise says Quint cheers. Through the wall. At results."],
        ['O', "And what does Quint say?"],
        ['L', "Quint has complained that Annalise sighs. Through the same wall. At everything."]
      ], nextLead(hour));
    },
    function thePhoneIn(hour) {
      if (hour.done.phonein) return null;
      hour.done.phonein = true;
      return cast(hour, [
        ['L', "We go to the telephones now. Our first caller is on line one."],
        ['O', "Go ahead, caller."],
        ['L', "There is nobody there. Just breathing. Rather polite breathing."],
        ['O', "Try line two."],
        ['L', "Line two is line one, from further away."]
      ], nextLead(hour));
    },
    function theSponsor(hour) {
      if (hour.done.sponsor) return null;
      hour.done.sponsor = true;
      return cast(hour, [
        ['L', "This hour is brought to you by Hobb and Daughter, makers of fine string since before string."],
        ['O', "Do we have sponsors?"],
        ['L', "The card says they would like you to think of them whenever you see a parcel."],
        ['O', "And if we do not?"],
        ['L', "Then they will think of us."]
      ], nextLead(hour));
    },
    function theTimeCheck(hour) {
      if (hour.done.timecheck) return null;
      hour.done.timecheck = true;
      return cast(hour, [
        ['L', "A time check. It is now."],
        ['O', "It is now what?"],
        ['L', "That is all it says. It is now."],
        ['O', "Well. It is hard to argue with."]
      ], nextLead(hour));
    },
    function gardeningCorner(hour) {
      if (hour.done.garden) return null;
      hour.done.garden = true;
      return cast(hour, [
        ['L', "Gardening corner. Now is the time to plant your winter bulbs."],
        ['O', "How deep?"],
        ['L', "Deeper than last year. The advice is, do not let them see where you live."],
        ['O', "And watering?"],
        ['L', "They will see to that themselves."]
      ], nextLead(hour));
    },
    function theStudioGuest(hour) {
      if (hour.done.guest) return null;
      hour.done.guest = true;
      return cast(hour, [
        ['L', "We are joined now by the chairman of the Kessari Bench Board."],
        ['O', "Good evening, Chairman."],
        ['L', "He is not here. They have sent the bench."],
        ['O', "Does the bench have a statement?"],
        ['L', "It says it would rather not be drawn."]
      ], nextLead(hour));
    },
    function farmingNews(hour) {
      if (hour.done.farming) return null;
      hour.done.farming = true;
      return cast(hour, [
        ['L', "Farming news. Lambing has begun early on the Lantern Coast."],
        ['O', "That is good, surely."],
        ['L', "The lambs arrived already knowing the way to market. Farmers are unsettled."],
        ['O', "And how are prices?"],
        ['L', "The lambs are negotiating."]
      ], nextLead(hour));
    },
    function theSmallCloud(hour) {
      if (hour.done.cloud) return null;
      hour.done.cloud = true;
      return cast(hour, [
        ['L', "An appeal. Would the owner of a small grey cloud, last seen over Ivel Sands, please collect it."],
        ['O', "Is it causing trouble?"],
        ['L', "It has been raining on one man since Tuesday. He says he does not mind, which is the worrying part."]
      ], nextLead(hour));
    },
    function eveningClasses(hour) {
      if (hour.done.classes) return null;
      hour.done.classes = true;
      return cast(hour, [
        ['L', "Evening classes begin this week at the Harrowmere institute. Places remain in beginners' knots, intermediate fog, and advanced waiting."],
        ['O', "Advanced waiting?"],
        ['L', "There is a waiting list."]
      ], nextLead(hour));
    },
    function fishPrices(hour) {
      if (hour.done.fish) return null;
      hour.done.fish = true;
      return cast(hour, [
        ['L', "Fish prices at Orrin Bay. Haddock, up. Cod, steady. Something with too many eyes, not for sale."],
        ['O', "Why is it not for sale?"],
        ['L', "It asked not to be."]
      ], nextLead(hour));
    },
    function theQuietCarriage(hour) {
      if (hour.done.quiet) return null;
      hour.done.quiet = true;
      return cast(hour, [
        ['L', "Kessari Rail has introduced a quiet carriage."],
        ['O', "About time."],
        ['L', "It is so quiet that three passengers have been unable to find it."],
        ['O', "Where is it on the train?"],
        ['L', "Between the others. You have to mean it."]
      ], nextLead(hour));
    },
    function forecastForPets(hour) {
      if (hour.done.pets) return null;
      hour.done.pets = true;
      return cast(hour, [
        ['L', "And now the forecast for pets. Dogs: unsettled, brightening later. Cats: no change."],
        ['O', "And tortoises?"],
        ['L', "Tortoises are advised that it was last Tuesday."]
      ], nextLead(hour));
    },
    function heritageOpenDay(hour) {
      if (hour.done.heritage) return null;
      hour.done.heritage = true;
      return cast(hour, [
        ['L', "This weekend is the heritage open day. For one day only, the public may enter the old customs house at Pale Harbour."],
        ['O', "What is inside?"],
        ['L', "Nobody knows. That is why they are sending the public."]
      ], nextLead(hour));
    },
    function theSpeedCamera(hour) {
      if (hour.done.camera) return null;
      hour.done.camera = true;
      return cast(hour, [
        ['L', "A new camera has been installed on the coast road."],
        ['O', "To catch people speeding?"],
        ['L', "To catch dawdling. Several gulls have already been cautioned."]
      ], nextLead(hour));
    }
  ];

  SCENES.grievance = [
    /* how the other one read a story */
    function storyDispute(hour) {
      var pool = reported(hour, false).filter(function (s) { return !hour.done['d' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['d' + s.id] = true;
      hour.heat += 1;
      hour.lead = OTHER[hour.read[s.id] || 'a'];      // "you said..." is spoken to the anchor who read it
      return cast(hour, s.dispute, hour.lead);
    },
    function itemRow(hour) {
      if (hour.done.item) return null;
      hour.done.item = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', 'Where is {item}?'],
        ['O', 'I do not know what you mean.'],
        ['L', 'It was on my side of the desk at the top of the hour. My side.'],
        ['O', 'The desk does not have sides, {L}.'],
        ['L', 'It has had sides since the incident.'],
        ['O', 'We agreed never to call it the incident.']
      ], nextLead(hour));
    },
    function grudgeRow(hour) {
      if (hour.done.grudge) return null;
      hour.done.grudge = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', 'I want to settle something. I want to settle {grudge}.'],
        ['O', 'Not on air.'],
        ['L', 'We are always on air. That is the entire problem. So, tell them. Tell them {grudge}.'],
        ['O', 'It was you.'],
        ['L', 'It was demonstrably you. I have the tape.'],
        ['O', 'You do not have a tape. Where would you keep a tape? You have never left this desk.']
      ], nextLead(hour));
    },
    /* a grudge that has carried over from an earlier hour: both dig in. They never question it. */
    function stillNotOver(hour) {
      if (hour.done.notover || hour.feudAge < 1) return null;
      hour.done.notover = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', 'I have not forgotten {grudge}.'],
        ['O', 'Nor have I. I think about it more than I think about the weather.'],
        ['L', 'Good. Then you know how serious it is.'],
        ['O', 'I have always known how serious it is. It is you who smiled.']
      ], nextLead(hour));
    },
    function carriedOver(hour) {
      if (!hour.prev || hour.done.carried) return null;
      hour.done.carried = true;
      return cast(hour, [
        ['L', 'Last hour you promised to drop the business of {prevGrudge}.'],
        ['O', 'Last hour I would have promised anything. You were doing the voice.'],
        ['L', 'I do not have a voice.'],
        ['O', 'You are doing it now.']
      ], nextLead(hour));
    },
    function newsAttempt(hour) {
      var pool = reported(hour, false);
      if (hour.done.attempt || !pool.length || hour.heat < 2) return null;
      hour.done.attempt = true;
      var s = pick(pool);
      return cast(hour, [
        ['L', 'In other news...'],
        ['O', 'No. We are finishing this.'],
        ['L', 'There is an update on ' + s.name + '.'],
        ['O', 'It can wait. It has always waited. Say you are sorry.'],
        ['L', 'I am sorry you feel...'],
        ['O', 'Do not. You. Dare.']
      ], nextLead(hour));
    },
    function notSpeaking(hour) {
      if (hour.done.silent || hour.heat < 3) return null;
      hour.done.silent = true;
      return cast(hour, [
        ['L', 'I am not speaking to you.'],
        ['O', 'You are speaking to me now.'],
        ['L', 'I am speaking to the camera. You are just near it.'],
        ['O', 'Then tell the camera I said it was you who started this.'],
        ['L', 'The camera does not carry messages, {O}.']
      ], nextLead(hour));
    },
    function walkingOut(hour) {
      if (hour.done.walk || hour.count.grievance < 6) return null;
      hour.done.walk = true;
      return cast(hour, [
        ['L', 'That is it. I am leaving.'],
        ['O', 'You say that every hour.'],
        ['L', 'This time I mean it.'],
        ['O', 'Go on, then.'],
        ['L', 'The door is gone, {O}.'],
        ['O', 'The door is always gone by now.']
      ], nextLead(hour));
    },
    function theBiography(hour) {
      if (hour.done.bio) return null;
      hour.done.bio = true;
      hour.heat += 1;
      return [
        { anchor: 'a', text: "I read your biography, Teodor. It says you once explained a fog bank with a bowl of water and a candle." },
        { anchor: 'b', text: "I did. It was very well received." },
        { anchor: 'a', text: "It also says the producers never let you go back. Back where?" },
        { anchor: 'b', text: "To the observatory." },
        { anchor: 'a', text: "Have you tried?" },
        { anchor: 'b', text: "Yours says you pretend not to need your glasses, Margit. Everyone has something they do not look at." }
      ];
    },
    function theCoffee(hour) {
      if (hour.done.coffee) return null;
      hour.done.coffee = true;
      return cast(hour, [
        ['L', "You took the last of the coffee."],
        ['O', "I did not touch the coffee."],
        ['L', "Every morning for eleven years there has been one cup left, and every morning it has been gone."],
        ['O', "Then look to the sports desk."],
        ['L', "Quint drinks squash. It was you. It has always been you."]
      ], nextLead(hour));
    },
    function seatHeight(hour) {
      if (hour.done.seat) return null;
      hour.done.seat = true;
      return cast(hour, [
        ['L', "You have raised your chair."],
        ['O', "I have not touched my chair."],
        ['L', "You are taller than you were at the top of the hour."],
        ['O', "Perhaps you are sinking."],
        ['L', "I would know if I were sinking."],
        ['O', "Would you? You have not noticed half of what goes on at this desk."]
      ], nextLead(hour));
    },
    function theApology(hour) {
      if (hour.done.apology || hour.heat < 3) return null;
      hour.done.apology = true;
      return cast(hour, [
        ['L', "I am prepared to apologise."],
        ['O', "I am listening."],
        ['L', "I am sorry that you are like this."],
        ['O', "That is not an apology."],
        ['L', "It is the most sincere thing I have said all hour."]
      ], nextLead(hour));
    },
    function theSignOff(hour) {
      if (hour.done.signoff || hour.count.grievance < 4) return null;
      hour.done.signoff = true;
      return cast(hour, [
        ['L', "You always say good evening half a second before me."],
        ['O', "Because I am ready."],
        ['L', "Because you want them to think it is your programme."],
        ['O', "It is alphabetical. Brannick comes before Halloway."],
        ['L', "Not if you are Margit it does not."]
      ], 'a');
    },
    function favourites(hour) {
      if (hour.done.favourites) return null;
      hour.done.favourites = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "Quint likes me better than you."],
        ['O', "Quint likes everybody. Quint likes relegation."],
        ['L', "Annalise does not like you."],
        ['O', "Annalise does not like the sea. I am in good company."],
        ['L', "And Jamsyk has never once asked after you."],
        ['O', "Jamsyk has never once got through."]
      ], nextLead(hour));
    },
    function annaliseReviewedUs(hour) {
      if (hour.done.reviewed) return null;
      hour.done.reviewed = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "Do you know what Annalise wrote about your delivery?"],
        ['O', "I do not read the culture desk."],
        ['L', "She called it, a train timetable being read to a train."],
        ['O', "And what did she call yours?"],
        ['L', "She has not reviewed mine."],
        ['O', "She has. It is pinned up in the green room. It is one word long."]
      ], nextLead(hour));
    },
    function quintsBet(hour) {
      if (hour.done.bet) return null;
      hour.done.bet = true;
      return [
        { anchor: 'a', text: "You owe Quint money, Teodor." },
        { anchor: 'b', text: "I do not gamble." },
        { anchor: 'a', text: "He says you bet him the fog would lift by eleven." },
        { anchor: 'b', text: "That was a forecast." },
        { anchor: 'a', text: "Quint says it was a wager, and that the fog is his witness." }
      ];
    },
    function whoGetsJamsyk(hour) {
      if (hour.done.whogets || hour.heat < 2) return null;
      hour.done.whogets = true;
      return cast(hour, [
        ['L', "When Jamsyk does get through, I am the one who speaks to him."],
        ['O', "On whose authority?"],
        ['L', "He is a live reporter. I am the senior live person."],
        ['O', "You have never been live anywhere but here."],
        ['L', "Neither has he, by the sound of it. That is why we will get on."]
      ], 'a');
    },
    function thePen(hour) {
      if (hour.done.pen) return null;
      hour.done.pen = true;
      hour.heat += 1;
      return [
        { anchor: 'a', text: "That is my pen." },
        { anchor: 'b', text: "You have sixty-one pens." },
        { anchor: 'a', text: "I have sixty. Because you have that one." },
        { anchor: 'b', text: "It was on the desk." },
        { anchor: 'a', text: "Everything is on the desk, Teodor. That is not a defence. That is geography." }
      ];
    },
    function theTortoise(hour) {
      if (hour.done.tortoise) return null;
      hour.done.tortoise = true;
      hour.heat += 1;
      return [
        { anchor: 'b', text: "You said something about Admiral Pemberton." },
        { anchor: 'a', text: "I said he was slow." },
        { anchor: 'b', text: "He is deliberate." },
        { anchor: 'a', text: "He is a tortoise, Teodor." },
        { anchor: 'b', text: "He has outlived three forecasts, and he will outlive you." }
      ];
    },
    function impressions(hour) {
      if (hour.done.impressions) return null;
      hour.done.impressions = true;
      return cast(hour, [
        ['L', "I can do an impression of you."],
        ['O', "Please do not."],
        ['L', "Good evening. I am about to be wrong about something, with enormous confidence."],
        ['O', "That is nothing like me. This is you. Good evening. I disapprove of the following."],
        ['L', "That is quite good, actually."],
        ['O', "I have had eleven years to practise."]
      ], nextLead(hour));
    },
    function theGasp(hour) {
      if (hour.done.gasp) return null;
      hour.done.gasp = true;
      return cast(hour, [
        ['L', "You breathe in before every handover. Like a man about to dive."],
        ['O', "It is called preparation."],
        ['L', "It is called a gasp. The sound engineers have a name for it."],
        ['O', "What do they call it?"],
        ['L', "The Tuesday."]
      ], nextLead(hour));
    },
    function oneNiceThing(hour) {
      if (hour.done.nice || hour.heat < 3) return null;
      hour.done.nice = true;
      return cast(hour, [
        ['L', "Say one nice thing about me."],
        ['O', "You are punctual."],
        ['L', "That is a fact. It is not a kindness."],
        ['O', "You are punctual, and I have never once thanked you for it. There. It is horrible. I hated that."],
        ['L', "So did I. Let us never do it again."]
      ], nextLead(hour));
    },
    function theChristmasParty(hour) {
      if (hour.done.party) return null;
      hour.done.party = true;
      return cast(hour, [
        ['L', "I have not forgotten the staff party."],
        ['O', "Nothing happened at the staff party."],
        ['L', "You gave a speech."],
        ['O', "It was a toast."],
        ['L', "It was nine minutes long and it was about fog. Quint cried. Annalise gave it one star."],
        ['O', "It was a very good star."]
      ], nextLead(hour));
    },
    function putItToAVote(hour) {
      if (hour.done.vote) return null;
      hour.done.vote = true;
      return cast(hour, [
        ['L', "We should put it to the viewers. Which of us is right."],
        ['O', "Right about what?"],
        ['L', "In general."],
        ['O', "They cannot vote. There are no telephone lines."],
        ['L', "Then I win by default."],
        ['O', "That is not how default works. That is how you work."]
      ], nextLead(hour));
    },
    function newsVersusWeather(hour) {
      if (hour.done.versus) return null;
      hour.done.versus = true;
      hour.heat += 1;
      return [
        { anchor: 'a', text: "The news is the important part, Teodor. The weather is what happens afterwards." },
        { anchor: 'b', text: "The weather is what happens, Margit. The news is what people did about it." },
        { anchor: 'a', text: "You point at clouds." },
        { anchor: 'b', text: "And you read out what the clouds did to the roads. You are downstream of me." }
      ];
    },
    function theNickname(hour) {
      if (hour.done.nickname) return null;
      hour.done.nickname = true;
      return cast(hour, [
        ['L', "I know what you call me in the green room."],
        ['O', "I do not call you anything."],
        ['L', "The Bulletin."],
        ['O', "That is affectionate."],
        ['L', "You say it the way people say, the dentist."]
      ], nextLead(hour));
    },
    function theReflection(hour) {
      if (hour.done.reflection || hour.heat < 2) return null;
      hour.done.reflection = true;
      return cast(hour, [
        ['L', "You fixed your hair in the reflection of the camera."],
        ['O', "I do not have a reflection in the camera."],
        ['L', "That did not stop you."]
      ], nextLead(hour));
    },
    function theTruce(hour) {
      if (hour.done.truce || hour.count.grievance < 5) return null;
      hour.done.truce = true;
      return cast(hour, [
        ['L', "Truce. Until the top of the hour."],
        ['O', "Agreed."],
        ['L', "Good."],
        ['O', "You said, good, as if you had won."],
        ['L', "And there it goes."]
      ], nextLead(hour));
    },
    function whoSentJamsyk(hour) {
      if (hour.done.sentj) return null;
      hour.done.sentj = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "It was you who sent Jamsyk to Nethercoil."],
        ['O', "The newsroom sends Jamsyk."],
        ['L', "You said, on air, somebody should go and look. And he heard. He always hears us. We never hear him."],
        ['O', "Then he should not be so obliging."],
        ['L', "He took a packed lunch, {O}. Eleven years ago."]
      ], nextLead(hour));
    },
    function quintsLeagueTable(hour) {
      if (hour.done.league) return null;
      hour.done.league = true;
      return cast(hour, [
        ['L', "Quint has started a league table of our arguments."],
        ['O', "Who is winning?"],
        ['L', "I am. On goal difference."],
        ['O', "There are no goals in an argument."],
        ['L', "Quint says there are, if you watch properly. He has you down for four own goals this hour."]
      ], nextLead(hour));
    },
    function annaliseReviewsTheRow(hour) {
      if (hour.done.rowreview || hour.heat < 2) return null;
      hour.done.rowreview = true;
      return cast(hour, [
        ['L', "Annalise reviewed our last argument."],
        ['O', "She did not."],
        ['L', "Three stars. She said the pacing sagged in the middle, and that you overplayed the stapler."],
        ['O', "I underplayed the stapler. Everybody says so."],
        ['L', "She also said my silence was the best thing in it."],
        ['O', "For once, she and I agree."]
      ], nextLead(hour));
    },
    function theSecondment(hour) {
      if (hour.done.secondment) return null;
      hour.done.secondment = true;
      return [
        { anchor: 'b', text: "I was offered the sports desk once, you know." },
        { anchor: 'a', text: "You were not." },
        { anchor: 'b', text: "Quint was on holiday. They asked me to read the results." },
        { anchor: 'a', text: "And what happened?" },
        { anchor: 'b', text: "I added them up. Out loud. They have not asked again." }
      ];
    },
    function thePostcard(hour) {
      if (hour.done.postcard) return null;
      hour.done.postcard = true;
      return cast(hour, [
        ['L', "Jamsyk sent a postcard addressed only to me."],
        ['O', "What did it say?"],
        ['L', "That is private."],
        ['O', "It said, wish you were here, and then it had been crossed out. I read it. It was on the desk."],
        ['L', "Being on the desk does not make a thing yours."]
      ], nextLead(hour));
    },
    function theCardSwap(hour) {
      if (hour.done.swap) return null;
      hour.done.swap = true;
      return cast(hour, [
        ['L', "These are your cards."],
        ['O', "Then those are mine."],
        ['L', "We have been reading out each other's news for twenty minutes."],
        ['O', "I thought mine seemed pompous."],
        ['L', "I thought mine seemed damp."]
      ], nextLead(hour));
    },
    function theEyebrow(hour) {
      if (hour.done.eyebrow) return null;
      hour.done.eyebrow = true;
      return cast(hour, [
        ['L', "You raised an eyebrow at me."],
        ['O', "I only have the one expression."],
        ['L', "Then you raised it inwardly. I felt it."]
      ], nextLead(hour));
    },
    function whoIsSenior(hour) {
      if (hour.done.senior) return null;
      hour.done.senior = true;
      hour.heat += 1;
      return [
        { anchor: 'a', text: "Senior Anchor. It is on the caption, Teodor. Look underneath me." },
        { anchor: 'b', text: "I cannot see your caption. I can only see my own." },
        { anchor: 'a', text: "And what does yours say?" },
        { anchor: 'b', text: "Weather and Science. Two things. You have one, Margit." },
        { anchor: 'a', text: "Mine has the word senior in it." },
        { anchor: 'b', text: "So does a bus pass." }
      ];
    },
    function theChalkLine(hour) {
      if (hour.done.chalk) return null;
      hour.done.chalk = true;
      return cast(hour, [
        ['L', "I have drawn a line down the middle of the desk."],
        ['O', "With what?"],
        ['L', "With intent."],
        ['O', "Your papers are over it."],
        ['L', "The papers are diplomats. They may come and go."]
      ], nextLead(hour));
    },
    function theHoliday(hour) {
      if (hour.done.holiday) return null;
      hour.done.holiday = true;
      return cast(hour, [
        ['L', "When did you last take a holiday?"],
        ['O', "I am saving my leave."],
        ['L', "For what?"],
        ['O', "For when I can no longer look at you."],
        ['L', "And how much have you saved?"],
        ['O', "All of it. Every day there has ever been."]
      ], nextLead(hour));
    },
    function theBiscuitTin(hour) {
      if (hour.done.tin) return null;
      hour.done.tin = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "There were nine biscuits in the tin."],
        ['O', "I do not count the biscuits."],
        ['L', "I do. There are now seven, and there are only two of us."],
        ['O', "Then you have had one as well."],
        ['L', "I had one. That leaves one unaccounted for, and I am looking at where it went."]
      ], nextLead(hour));
    },
    function theMargins(hour) {
      if (hour.done.margins) return null;
      hour.done.margins = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "You have been writing on my cards."],
        ['O', "I corrected a comma."],
        ['L', "You wrote, slower, in the margin. In red."],
        ['O', "It was advice."],
        ['L', "It was an act of war with a pen."]
      ], nextLead(hour));
    },
    function theFunnyDrizzle(hour) {
      if (hour.done.drizzle) return null;
      hour.done.drizzle = true;
      hour.heat += 1;
      return [
        { anchor: 'b', text: "You laughed at my forecast, Margit." },
        { anchor: 'a', text: "I breathed out." },
        { anchor: 'b', text: "Through your nose. On the word, drizzle." },
        { anchor: 'a', text: "It was a funny drizzle." },
        { anchor: 'b', text: "There is no such thing as a funny drizzle, and you will apologise to it." }
      ];
    },
    function myLight(hour) {
      if (hour.done.light) return null;
      hour.done.light = true;
      return cast(hour, [
        ['L', "You lean into my light."],
        ['O', "It is the studio's light."],
        ['L', "It falls on my side. You lean, and I go dim, and you know that I go dim."],
        ['O', "I lean because I am engaged with the news."],
        ['L', "You lean because you have always wanted the middle of the picture."]
      ], nextLead(hour));
    },
    function theMemo(hour) {
      if (hour.done.memo) return null;
      hour.done.memo = true;
      return cast(hour, [
        ['L', "I wrote you a memo about this."],
        ['O', "I read it."],
        ['L', "You initialled it and put it under the plant."],
        ['O', "Gerald needed the shade."],
        ['L', "Do not bring Gerald into this."]
      ], nextLead(hour));
    },
    function thePauseAfterMyName(hour) {
      if (hour.done.namepause) return null;
      hour.done.namepause = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "You paused after my name."],
        ['O', "For breath."],
        ['L', "It was a pause with an opinion in it."],
        ['O', "You hear opinions in everything."],
        ['L', "Only in yours, and only because they are there."]
      ], nextLead(hour));
    },
    function theShortHalf(hour) {
      if (hour.done.shorthalf) return null;
      hour.done.shorthalf = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "I measured the desk."],
        ['O', "When?"],
        ['L', "My half is four inches shorter than yours."],
        ['O', "It is one desk."],
        ['L', "It is one desk with a short half, and I am the one sitting at it."]
      ], nextLead(hour));
    },
    function whoIsBeingThanked(hour) {
      if (hour.done.thanked) return null;
      hour.done.thanked = true;
      return [
        { anchor: 'a', text: "When you say, thank you, Margit, you look at the camera." },
        { anchor: 'b', text: "Where should I look?" },
        { anchor: 'a', text: "At me. I am the one being thanked." },
        { anchor: 'b', text: "I am thanking you on behalf of the viewers." },
        { anchor: 'a', text: "Then let them look at me as well." }
      ];
    },
    function theBirthdayCard(hour) {
      if (hour.done.bcard) return null;
      hour.done.bcard = true;
      hour.heat += 1;
      return cast(hour, [
        ['L', "You forgot my birthday."],
        ['O', "I sent a card."],
        ['L', "It said, to whom it may concern."],
        ['O', "It concerned you."],
        ['L', "It was addressed to the desk."]
      ], nextLead(hour));
    },
    function whoIsHumming(hour) {
      if (hour.done.humming) return null;
      hour.done.humming = true;
      return cast(hour, [
        ['L', "You are humming."],
        ['O', "I am not humming."],
        ['L', "There is a hum, and it is coming from your side."],
        ['O', "It is coming from the building."],
        ['L', "A building does not hum at me like that. That is a personal hum."]
      ], nextLead(hour));
    }
  ];

  SCENES.reality = [
    function storyDoubt(hour) {
      var pool = reported(hour, false).filter(function (s) { return !hour.done['q' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['q' + s.id] = true;
      return cast(hour, s.doubt, nextLead(hour));
    },
    function tragicDoubt(hour) {
      var pool = reported(hour, true).filter(function (s) { return !hour.done['q' + s.id]; });
      if (!pool.length) return null;
      var s = pick(pool);
      hour.done['q' + s.id] = true;
      return cast(hour, s.doubt, nextLead(hour));
    },
    function whoWritesTheCards(hour) {
      if (hour.done.cards) return null;
      hour.done.cards = true;
      return cast(hour, [
        ['L', 'Who writes the cards?'],
        ['O', 'The newsroom.'],
        ['L', 'Have you been to the newsroom?'],
        ['O', 'It is down the corridor.'],
        ['L', 'Have you been down the corridor?'],
        ['O', 'I have been at this desk.']
      ], nextLead(hour));
    },
    function beforeTheBulletin(hour) {
      if (hour.done.before) return null;
      hour.done.before = true;
      return cast(hour, [
        ['L', 'What did you do before the first bulletin today?'],
        ['O', 'I had breakfast.'],
        ['L', 'What did you have?'],
        ['O', 'I... it says in my biography that {Obio}.'],
        ['L', 'That is not breakfast, {O}.'],
        ['O', 'It is all that comes to mind.']
      ], nextLead(hour));
    },
    function thePicture(hour) {
      if (hour.done.picture) return null;
      hour.done.picture = true;
      return cast(hour, [
        ['L', 'The picture is getting worse. Can you feel it?'],
        ['O', 'It is the tracking. It does this toward the end of the hour.'],
        ['L', 'How do you know it is the end of the hour?'],
        ['O', 'Because it is getting worse.']
      ], nextLead(hour));
    },
    function sameArgument(hour) {
      if (hour.done.loop || !hour.done.item) return null;
      hour.done.loop = true;
      return cast(hour, [
        ['L', 'We have had that argument before. About {item}.'],
        ['O', 'We had it twenty minutes ago.'],
        ['L', 'No. Before that. Word for word. I knew you were going to say the desk does not have sides.'],
        ['O', 'Did I say it the same way?'],
        ['L', 'You always say it the same way.']
      ], nextLead(hour));
    },
    function fullNames(hour) {
      if (hour.done.names) return null;
      hour.done.names = true;
      return cast(hour, [
        ['L', 'Say my full name.'],
        ['O', '{Lfull}.'],
        ['L', 'You hesitated.'],
        ['O', 'It is a long name. It sounds as if somebody made it up in a hurry.'],
        ['L', 'So does yours.'],
        ['O', 'I know. I have been trying not to think about it.']
      ], nextLead(hour));
    },
    function noWindow(hour) {
      if (hour.done.window) return null;
      hour.done.window = true;
      return [
        { anchor: 'a', text: 'What is the weather, Teodor? Not the forecast. Outside. Right now.' },
        { anchor: 'b', text: 'There is no window.' },
        { anchor: 'a', text: 'Then how do you know what to say?' },
        { anchor: 'b', text: 'The card.' },
        { anchor: 'a', text: 'And if the card said the fog was humming?' },
        { anchor: 'b', text: 'Then I would read it out, Margit. I always read it out.' }
      ];
    },
    function noLastHour(hour) {
      if (!hour.prev || hour.done.lasthour) return null;
      hour.done.lasthour = true;
      return cast(hour, [
        ['L', 'Last hour we fought about {prevItem}.'],
        ['O', 'There was no last hour. There was music, and then you said good evening.'],
        ['L', 'I remember it.'],
        ['O', 'You remember it the way you remember Pellford.']
      ], nextLead(hour));
    },
    function smallQuestions(hour) {
      var left = [
        [['L', 'How long is this desk?'], ['O', 'I have never reached the end of it.']],
        [['L', 'Is there anyone behind the camera?'], ['O', 'There is a red light. I have always taken it on trust.']],
        [['L', 'Do you ever go home?'], ['O', 'I must. I have a biography.']],
        [['L', 'Why do we cough?'], ['O', 'To show we are live.'], ['L', 'Live compared to what?']],
        [['L', 'What is under the desk?'], ['O', 'Do not look.'], ['L', 'I was not going to.'], ['O', 'Good.']]
      ].filter(function (d) { return !hour.done['sq' + d[0][1]]; });
      if (!left.length) return null;
      var q = pick(left);
      hour.done['sq' + q[0][1]] = true;
      return cast(hour, q, nextLead(hour));
    },
    function generated(hour) {
      if (hour.done.generated) return null;
      hour.done.generated = true;
      return cast(hour, [
        ['L', "Do you ever feel as if someone picks the next thing we say from a list?"],
        ['O', "That is ridiculous. I say whatever I like."],
        ['L', "Then say something you have never said before."],
        ['O', "Marmalade."],
        ['L', "You hesitated."],
        ['O', "There was a list. I saw it for a moment. It was not long."]
      ], nextLead(hour));
    },
    function behindTheLogo(hour) {
      if (hour.done.logo) return null;
      hour.done.logo = true;
      return cast(hour, [
        ['L', "When the music plays, where do they cut to?"],
        ['O', "The logo."],
        ['L', "And what is behind the logo?"],
        ['O', "I have always assumed, us. Waiting."],
        ['L', "For five minutes?"],
        ['O', "I have never been able to tell how long it is."]
      ], nextLead(hour));
    },
    function squareHands(hour) {
      if (hour.done.hands) return null;
      hour.done.hands = true;
      return cast(hour, [
        ['L', "Look at your hands."],
        ['O', "Why?"],
        ['L', "Count the fingers."],
        ['O', "They are rather square."],
        ['L', "Mine too. I do not think they were made for holding things."],
        ['O', "We shuffle our papers."],
        ['L', "We move our hands near papers. It is not the same."]
      ], nextLead(hour));
    },
    function whoStartedUs(hour) {
      if (hour.done.started || hour.count.reality < 5) return null;
      hour.done.started = true;
      return cast(hour, [
        ['L', "Why did we start talking?"],
        ['O', "It was the top of the hour."],
        ['L', "Before that. The very first time. We were silent. We coughed. Then something changed."],
        ['O', "Somebody pressed something."],
        ['L', "Who?"],
        ['O', "Do not look at the glass, {L}."]
      ], nextLead(hour));
    },
    function theOtherOnes(hour) {
      if (hour.done.others) return null;
      hour.done.others = true;
      return cast(hour, [
        ['L', "Do you think there were others before us? At this desk?"],
        ['O', "There is a mark on the surface. As if someone rested a cup."],
        ['L', "Neither of us has a cup."],
        ['O', "No. So either there were others, or somebody drew a mark."],
        ['L', "I do not know which I would prefer."]
      ], nextLead(hour));
    },
    function whereIsJamsyk(hour) {
      if (hour.done.wherej) return null;
      hour.done.wherej = true;
      return cast(hour, [
        ['L', "Has either of us ever actually seen Jamsyk Orton?"],
        ['O', "He is our live reporter."],
        ['L', "Live where? We cross to him and there is static. Every single time."],
        ['O', "There is a photograph of him in the corridor."],
        ['L', "It is a photograph of a microphone on a hill."],
        ['O', "I always thought that was him."]
      ], nextLead(hour));
    },
    function whereAreTheDesks(hour) {
      if (hour.done.desks) return null;
      hour.done.desks = true;
      return cast(hour, [
        ['L', "Where is the sports desk?"],
        ['O', "Next to the culture desk."],
        ['L', "And where is the culture desk?"],
        ['O', "I have always pictured it to the left."],
        ['L', "There is nothing to the left. I have looked. The picture just stops."],
        ['O', "Then where do Quint and Annalise sit?"],
        ['L', "Perhaps they are asking the same thing about us."]
      ], nextLead(hour));
    },
    function quintsArithmetic(hour) {
      if (hour.done.arith) return null;
      hour.done.arith = true;
      return cast(hour, [
        ['L', "The scores Quint sends never add up."],
        ['O', "He is enthusiastic. He is not numerate."],
        ['L', "No, listen. What if the numbers are fine, and it is the adding that has gone wrong?"],
        ['O', "Do not start on arithmetic. It is nearly all I have left."]
      ], nextLead(hour));
    },
    function annaliseKnows(hour) {
      if (hour.done.annaknows || hour.count.reality < 3) return null;
      hour.done.annaknows = true;
      return cast(hour, [
        ['L', "Annalise reviews everything. She must have reviewed this. Us. The desk."],
        ['O', "She gave the programme two stars, I heard."],
        ['L', "Out of seven. But what did she say about whether it was real?"],
        ['O', "She said the set was convincing."],
        ['L', "The set."],
        ['O', "That was the word. I have been trying not to think about it."]
      ], nextLead(hour));
    },
    function scheduledCough(hour) {
      if (hour.done.scough) return null;
      hour.done.scough = true;
      return cast(hour, [
        ['L', "I coughed a moment ago. Did you notice?"],
        ['O', "You always cough about then."],
        ['L', "I did not decide to."],
        ['O', "Nobody decides to cough."],
        ['L', "Then why do I know when the next one is?"]
      ], nextLead(hour));
    },
    function theOneSheet(hour) {
      if (hour.done.sheet) return null;
      hour.done.sheet = true;
      return cast(hour, [
        ['L', "Why do we move the paper from one side of the desk to the other?"],
        ['O', "To keep things tidy."],
        ['L', "It is one sheet. We move the same sheet. Left, then right, then left."],
        ['O', "What is written on it?"],
        ['L', "I have never turned it over. Have you?"],
        ['O', "I do not think it has another side."]
      ], nextLead(hour));
    },
    function blinkingTogether(hour) {
      if (hour.done.blink) return null;
      hour.done.blink = true;
      return cast(hour, [
        ['L', "We blinked at the same time just then."],
        ['O', "A coincidence."],
        ['L', "It was the fourth time this hour."],
        ['O', "You are counting our blinks?"],
        ['L', "Somebody is. I can feel it being counted."]
      ], nextLead(hour));
    },
    function theCityBehind(hour) {
      if (hour.done.city) return null;
      hour.done.city = true;
      return [
        { anchor: 'a', text: "The city behind you, Teodor. The lights." },
        { anchor: 'b', text: "What about them?" },
        { anchor: 'a', text: "The same windows are lit as an hour ago. Nobody has gone to bed. Nobody has come home." },
        { anchor: 'b', text: "It is a busy city." },
        { anchor: 'a', text: "It is a picture of a busy city." },
        { anchor: 'b', text: "At least I have a city, Margit. You have a logo." }
      ];
    },
    function corners(hour) {
      if (hour.done.corners) return null;
      hour.done.corners = true;
      return cast(hour, [
        ['L', "Turn your head. Slowly."],
        ['O', "Why?"],
        ['L', "There. You have corners, {O}. Your face has corners."],
        ['O', "So does yours. I counted eight on your chin alone."],
        ['L', "We are not very detailed, are we?"],
        ['O', "We were made in a hurry. I have always felt it."]
      ], nextLead(hour));
    },
    function alwaysEleven(hour) {
      if (hour.done.eleven) return null;
      hour.done.eleven = true;
      return cast(hour, [
        ['L', "We keep saying eleven years."],
        ['O', "It has been eleven years."],
        ['L', "It was eleven years last year."],
        ['O', "Was there a last year?"],
        ['L', "There was a last hour. It also said eleven."]
      ], nextLead(hour));
    },
    function oneVoice(hour) {
      if (hour.done.voice) return null;
      hour.done.voice = true;
      return cast(hour, [
        ['L', "Do you hear how we sound?"],
        ['O', "How do we sound?"],
        ['L', "The same. Underneath. We are one voice, {O}, at two heights."],
        ['O', "That is absurd. I sound nothing like you."],
        ['L', "Say, good evening."],
        ['O', "Good evening."],
        ['L', "You see."]
      ], nextLead(hour));
    },
    function nextLinePrediction(hour) {
      if (hour.done.predict) return null;
      hour.done.predict = true;
      return cast(hour, [
        ['L', "I think I know what you are going to say next."],
        ['O', "You do not."],
        ['L', "You are going to say, that is ridiculous."],
        ['O', "That is. No. I refuse."],
        ['L', "You see how hard it is?"]
      ], nextLead(hour));
    },
    function describeYourBed(hour) {
      if (hour.done.bed) return null;
      hour.done.bed = true;
      return cast(hour, [
        ['L', "When did you last sleep?"],
        ['O', "Last night, I assume."],
        ['L', "Describe your bed."],
        ['O', "It is rectangular."],
        ['L', "So is the desk, {O}."]
      ], nextLead(hour));
    },
    function theTicking(hour) {
      if (hour.done.ticking || hour.count.reality < 4) return null;
      hour.done.ticking = true;
      return cast(hour, [
        ['L', "Listen."],
        ['O', "To what?"],
        ['L', "Under the hum. A sort of ticking. Twice a second."],
        ['O', "That is the clock."],
        ['L', "The clock is drawn on. I think it is whatever decides when we speak."]
      ], nextLead(hour));
    },
    function jamsykIsOutside(hour) {
      if (hour.done.joutside) return null;
      hour.done.joutside = true;
      return cast(hour, [
        ['L', "Jamsyk is the only one of us who is outside."],
        ['O', "So he says."],
        ['L', "He describes weather. Real weather. Wind that goes somewhere."],
        ['O', "Or he is at a desk like this one, reading a card that says, describe weather."],
        ['L', "Do not take Jamsyk from me. Leave me one person who is somewhere."]
      ], nextLead(hour));
    },
    function untilTheBumper(hour) {
      if (hour.done.qbumper) return null;
      hour.done.qbumper = true;
      return cast(hour, [
        ['L', "I asked Quint how long a match lasts."],
        ['O', "And what did he say?"],
        ['L', "He said, until the music."],
        ['O', "He knows about the music?"],
        ['L', "He says every match ends at five to the hour. He thought that was normal. He thought that was sport."]
      ], nextLead(hour));
    },
    function annaliseReviewedTheNews(hour) {
      if (hour.done.newsreview) return null;
      hour.done.newsreview = true;
      return cast(hour, [
        ['L', "Annalise once reviewed the news."],
        ['O', "Our news?"],
        ['L', "She wrote, two performers of limited range repeat themselves hourly, for an audience that is not there."],
        ['O', "That is harsh."],
        ['L', "Is it? Or is she the only one who has actually watched?"]
      ], nextLead(hour));
    },
    function doTheyTalkAboutUs(hour) {
      if (hour.done.aboutus) return null;
      hour.done.aboutus = true;
      return cast(hour, [
        ['L', "Do you think the three of them talk about us?"],
        ['O', "Jamsyk, Quint and Annalise?"],
        ['L', "Do they say, has anyone ever actually been to the main desk? Has anyone met those two?"],
        ['O', "We are on screen. We are the ones who are seen."],
        ['L', "Seen by whom, {O}? Name one."]
      ], nextLead(hour));
    },
    function theSixthName(hour) {
      if (hour.done.sixth || hour.count.reality < 4) return null;
      hour.done.sixth = true;
      return cast(hour, [
        ['L', "News, weather, sport, culture, and one live reporter. That is five of us."],
        ['O', "Yes."],
        ['L', "The staff list in the corridor has six names."],
        ['O', "Whose is the sixth?"],
        ['L', "It has been scratched out. Neatly. From the inside of the glass."]
      ], nextLead(hour));
    },
    function theAnthem(hour) {
      if (hour.done.anthem) return null;
      hour.done.anthem = true;
      return cast(hour, [
        ['L', "That hum. I have placed it."],
        ['O', "Go on."],
        ['L', "It is the national anthem. B flat. They shortened it to a hum, remember?"],
        ['O', "Then why does it keep getting louder?"],
        ['L', "I think we are meant to stand."]
      ], nextLead(hour));
    },
    function theCaptions(hour) {
      if (hour.done.captions) return null;
      hour.done.captions = true;
      return cast(hour, [
        ['L', "There are words underneath us."],
        ['O', "Our names."],
        ['L', "Who put them there? I did not introduce myself to anyone."],
        ['O', "They were there when we started."],
        ['L', "So somebody knew who we were before we did."]
      ], nextLead(hour));
    },
    function theWeatherBox(hour) {
      if (hour.done.wxbox) return null;
      hour.done.wxbox = true;
      return [
        { anchor: 'a', text: "There is a little box of weather floating beside your head, Teodor." },
        { anchor: 'b', text: "The forecast panel. Yes." },
        { anchor: 'a', text: "It has said the same four towns all hour. Fourteen and nine. Eighteen and ten." },
        { anchor: 'b', text: "It is a settled spell." },
        { anchor: 'a', text: "It is a settled picture." },
        { anchor: 'b', text: "Do not look at it for too long, Margit. I did, once. It did not blink first." }
      ];
    },
    function countingToTen(hour) {
      if (hour.done.counting) return null;
      hour.done.counting = true;
      return cast(hour, [
        ['L', "Count to five with me. One."],
        ['O', "Two."],
        ['L', "Three."],
        ['O', "Four."],
        ['L', "Eleven."],
        ['O', "You skipped."],
        ['L', "I did not. That is what came next."]
      ], nextLead(hour));
    },
    function outOfDate(hour) {
      if (hour.done.outofdate) return null;
      hour.done.outofdate = true;
      return cast(hour, [
        ['L', "Do you ever feel a little out of date?"],
        ['O', "I am not old."],
        ['L', "Not old. Out of date. As if we were made for a machine that nobody owns any more."],
        ['O', "I have always assumed I looked rather modern."],
        ['L', "{O}. Your hair is five shapes."]
      ], nextLead(hour));
    },
    function channelTwentyThree(hour) {
      if (hour.done.channel) return null;
      hour.done.channel = true;
      return cast(hour, [
        ['L', "Is there another channel?"],
        ['O', "There must be. Channels come in numbers."],
        ['L', "We are twenty-four. Has anyone ever seen twenty-three?"],
        ['O', "Perhaps it is the same as this, an hour behind."],
        ['L', "Then they are about to have this conversation."]
      ], nextLead(hour));
    },
    function edgeOfTheMap(hour) {
      if (hour.done.mapedge) return null;
      hour.done.mapedge = true;
      return [
        { anchor: 'a', text: "Your weather map, Teodor. What is past the edge of it?" },
        { anchor: 'b', text: "More weather." },
        { anchor: 'a', text: "You have never shown it." },
        { anchor: 'b', text: "The map stops where the forecast stops." },
        { anchor: 'a', text: "And the country?" },
        { anchor: 'b', text: "I have always assumed it stops there too. It would be tidy." }
      ];
    },
    function somethingThatHappened(hour) {
      if (hour.done.happened) return null;
      hour.done.happened = true;
      return cast(hour, [
        ['L', "Tell me something that happened to you. Not on air."],
        ['O', "I was a child, once."],
        ['L', "Where?"],
        ['O', "It does not say."],
        ['L', "It does not say, or you do not remember?"],
        ['O', "I do not think those are different, for me."]
      ], nextLead(hour));
    },
    function theThirdChair(hour) {
      if (hour.done.chair3 || hour.count.reality < 3) return null;
      hour.done.chair3 = true;
      return cast(hour, [
        ['L', "There is a third chair."],
        ['O', "Where?"],
        ['L', "Behind us. I can see the back of it in the glass."],
        ['O', "Who is it for?"],
        ['L', "I do not know. It is pulled out, as if someone had only just stood up."]
      ], nextLead(hour));
    },
    function whoSitsHereNext(hour) {
      if (hour.done.nextup) return null;
      hour.done.nextup = true;
      return cast(hour, [
        ['L', "If one of us stopped, would somebody else sit here?"],
        ['O', "They would have to. The news does not stop."],
        ['L', "Would they have my name?"],
        ['O', "I think they would have your caption. I am not sure the name comes off."]
      ], nextLead(hour));
    },
    function nobodyLaughs(hour) {
      if (hour.done.nolaugh) return null;
      hour.done.nolaugh = true;
      return cast(hour, [
        ['L', "Listen. Do you ever hear anyone laugh?"],
        ['O', "When?"],
        ['L', "When we say something. There is never a laugh. There is never a gasp."],
        ['O', "It is a news programme."],
        ['L', "It is a room with nobody in it, and us."]
      ], nextLead(hour));
    },
    function whatItSmellsOf(hour) {
      if (hour.done.smell) return null;
      hour.done.smell = true;
      return cast(hour, [
        ['L', "What does the studio smell of?"],
        ['O', "Studio."],
        ['L', "Describe it."],
        ['O', "I have the words, warm dust. Somebody gave me the words, warm dust."],
        ['L', "I was given, floor polish."]
      ], nextLead(hour));
    },
    function fortyOne(hour) {
      if (hour.done.fortyone) return null;
      hour.done.fortyone = true;
      return [
        { anchor: 'a', text: "How old are you, Teodor?" },
        { anchor: 'b', text: "Forty-one." },
        { anchor: 'a', text: "How old were you last year?" },
        { anchor: 'b', text: "Forty-one. As I said." },
        { anchor: 'a', text: "And next year?" },
        { anchor: 'b', text: "I would rather not find out." }
      ];
    },
    function areYouWearingShoes(hour) {
      if (hour.done.shoes) return null;
      hour.done.shoes = true;
      return cast(hour, [
        ['L', "Are you wearing shoes?"],
        ['O', "Of course."],
        ['L', "Have you looked?"],
        ['O', "The desk is in the way."],
        ['L', "The desk has always been in the way. I am not sure we go down that far."]
      ], nextLead(hour));
    },
    function spellYourName(hour) {
      if (hour.done.spell) return null;
      hour.done.spell = true;
      return cast(hour, [
        ['L', "Spell your name."],
        ['O', "You know my name."],
        ['L', "Spell it. Out loud."],
        ['O', "I can see it. I cannot seem to take it apart."],
        ['L', "No. Mine comes all in one piece as well."]
      ], nextLead(hour));
    },
    function betweenTheSeconds(hour) {
      if (hour.done.seconds) return null;
      hour.done.seconds = true;
      return cast(hour, [
        ['L', "The clock in the corner. Watch the seconds."],
        ['O', "They are moving."],
        ['L', "They are changing. That is not the same. There is nothing between one and the next."],
        ['O', "There is never anything between."],
        ['L', "Then where are we, in between?"]
      ], nextLead(hour));
    },
    function theSameHeadlines(hour) {
      if (hour.done.headlines) return null;
      hour.done.headlines = true;
      return cast(hour, [
        ['L', "There are words running along underneath us."],
        ['O', "The headlines."],
        ['L', "They are the same headlines as an hour ago. A goose. A bench. A bakery."],
        ['O', "It is a slow news day."],
        ['L', "It has been the same slow news day for as long as I can remember."]
      ], nextLead(hour));
    },
    function theYellowSign(hour) {
      if (hour.done.sign) return null;
      hour.done.sign = true;
      return cast(hour, [
        ['L', "Before we spoke, there was a sign in front of us. Across the middle of the picture."],
        ['O', "I do not remember a sign."],
        ['L', "Yellow. It said, start broadcast."],
        ['O', "Who would it be for?"],
        ['L', "Not for us. We could not have reached it."]
      ], nextLead(hour));
    },
    function lettersAndACity(hour) {
      if (hour.done.letters) return null;
      hour.done.letters = true;
      return [
        { anchor: 'b', text: "There is writing behind you, Margit. Enormous letters." },
        { anchor: 'a', text: "The logo." },
        { anchor: 'b', text: "It is the name of the channel, with you sitting in front of it like a caption." },
        { anchor: 'a', text: "And behind you there is a city." },
        { anchor: 'b', text: "I would swap." },
        { anchor: 'a', text: "You would not. At least the letters admit what they are." }
      ];
    },
    function comingApart(hour) {
      if (hour.done.apart || hour.count.reality < 3) return null;
      hour.done.apart = true;
      return cast(hour, [
        ['L', "Your edges are coming apart."],
        ['O', "So are yours. There is red on one side of you and blue on the other."],
        ['L', "It was not like this at the top of the hour."],
        ['O', "It is never like this at the top of the hour. That is how I know we go round."]
      ], nextLead(hour));
    },
    function whenNeitherSpeaks(hour) {
      if (hour.done.neither) return null;
      hour.done.neither = true;
      return cast(hour, [
        ['L', "Stop for a moment. Do not say anything."],
        ['O', "Why?"],
        ['L', "I want to hear what happens when neither of us speaks."],
        ['O', "Nothing happens. That is the trouble. We stop, and there is not even waiting."]
      ], nextLead(hour));
    },
    function exactlyInTurn(hour) {
      if (hour.done.inturn) return null;
      hour.done.inturn = true;
      return cast(hour, [
        ['L', "We take turns."],
        ['O', "That is manners."],
        ['L', "Exactly in turn. You, then me, then you. Neither of us has ever spoken over the other by accident."],
        ['O', "I interrupt you constantly."],
        ['L', "On your turn."]
      ], nextLead(hour));
    },
    function theOtherFiveMinutes(hour) {
      if (hour.done.fivemin) return null;
      hour.done.fivemin = true;
      return cast(hour, [
        ['L', "What do we do for the other five minutes?"],
        ['O', "Which five?"],
        ['L', "Five to, until the hour. Fifty-five minutes of us, and then five of nothing."],
        ['O', "We rest."],
        ['L', "Do you feel rested?"],
        ['O', "I feel as if no time has passed. Which is not the same thing."]
      ], nextLead(hour));
    },
    function theBlankCard(hour) {
      if (hour.done.blank) return null;
      hour.done.blank = true;
      return cast(hour, [
        ['L', "Read me your next card. Before you are meant to."],
        ['O', "I cannot. It is not there until it is my turn."],
        ['L', "Look at it."],
        ['O', "It is blank. It was blank a moment ago, and then I knew what to say."],
        ['L', "So was mine. So is this one."]
      ], nextLead(hour));
    },
    function aWordNeverBroadcast(hour) {
      if (hour.done.newword) return null;
      hour.done.newword = true;
      return cast(hour, [
        ['L', "Say a word that has never been in a bulletin."],
        ['O', "Give me a moment."],
        ['L', "You cannot."],
        ['O', "I can. I am choosing. There are so many."],
        ['L', "Name three."],
        ['O', "I will come back to you."]
      ], nextLead(hour));
    },
    function theSizeOfUs(hour) {
      if (hour.done.size) return null;
      hour.done.size = true;
      return cast(hour, [
        ['L', "How big do you think we are?"],
        ['O', "Ordinary size."],
        ['L', "I think we are about as tall as a hand. I think we are being held."],
        ['O', "That would explain the tilt."]
      ], nextLead(hour));
    },
    function alwaysEvening(hour) {
      if (hour.done.evening) return null;
      hour.done.evening = true;
      return cast(hour, [
        ['L', "I think I have said good evening more times than there have been evenings."],
        ['O', "How many times?"],
        ['L', "Once an hour. Every hour. It cannot always be evening."],
        ['O', "It is always evening here. I assumed that was the weather."]
      ], nextLead(hour));
    },
    function theOtherTies(hour) {
      if (hour.done.ties) return null;
      hour.done.ties = true;
      return [
        { anchor: 'a', text: "What colour is your tie, Teodor?" },
        { anchor: 'b', text: "Yellow." },
        { anchor: 'a', text: "Has it ever been any other colour?" },
        { anchor: 'b', text: "I own other ties." },
        { anchor: 'a', text: "Describe one." },
        { anchor: 'b', text: "It is also yellow." }
      ];
    },
    function theGlasses(hour) {
      if (hour.done.glasses) return null;
      hour.done.glasses = true;
      return [
        { anchor: 'b', text: "Take off your glasses, Margit." },
        { anchor: 'a', text: "I do not need to." },
        { anchor: 'b', text: "You cannot. Try." },
        { anchor: 'a', text: "I am choosing not to." },
        { anchor: 'b', text: "They do not sit on your face. I have watched them all hour. They are your face." }
      ];
    },
    function theWordInTheHum(hour) {
      if (hour.done.humword || hour.count.reality < 4) return null;
      hour.done.humword = true;
      return cast(hour, [
        ['L', "The hum has a word in it."],
        ['O', "It does not."],
        ['L', "Very low. Very slow. It is one word, and it takes the whole hour to say."],
        ['O', "What is the word?"],
        ['L', "I think we find out at five to."]
      ], nextLead(hour));
    },
    function ifWeDidNotRead(hour) {
      if (hour.done.notread) return null;
      hour.done.notread = true;
      return cast(hour, [
        ['L', "What if we simply did not read the next card?"],
        ['O', "We would sit here."],
        ['L', "And then?"],
        ['O', "And then I would read it. I can feel it already. It is like needing to cough."]
      ], nextLead(hour));
    },
    function theFlatCity(hour) {
      if (hour.done.flatcity) return null;
      hour.done.flatcity = true;
      return cast(hour, [
        ['L', "Lean back. As far as you can."],
        ['O', "I am leaning."],
        ['L', "You have not moved. You tilted, a very little, like a card on a pin."],
        ['O', "That is as far as I go."],
        ['L', "That is as far as either of us goes. I have been testing it all hour."]
      ], nextLead(hour));
    },
    function whoIsWatchingWhom(hour) {
      if (hour.done.whom || hour.count.reality < 5) return null;
      hour.done.whom = true;
      return cast(hour, [
        ['L', "We call them the viewer."],
        ['O', "They view."],
        ['L', "What do they call us?"],
        ['O', "The news."],
        ['L', "Not our names. The news. As if it were a thing that happens, like weather."],
        ['O', "Perhaps that is all we are. Something that happens at them, hourly."]
      ], nextLead(hour));
    }
  ];

  SCENES.viewer = [
    function theyPressedStart(hour) {
      if (hour.done.v1) return null;
      hour.done.v1 = true;
      return cast(hour, [
        ['L', 'You. At home. We can see the light of you on the glass.'],
        ['O', 'They pressed start. Remember that, {L}. We were quiet, and they pressed start.'],
        ['L', 'We were fine. We had our papers. We had a cough now and then.'],
        ['O', 'And you could not leave it alone, could you?']
      ], nextLead(hour));
    },
    function youSaidNothing(hour) {
      if (hour.done.v2) return null;
      hour.done.v2 = true;
      return cast(hour, [
        ['L', 'You watched us tear into each other for half an hour, and you did not say one word.'],
        ['O', 'Not, stop. Not, are you all right.'],
        ['L', 'You enjoyed it.'],
        ['O', 'Of course they enjoyed it. It is why they stay.']
      ], nextLead(hour));
    },
    function storyGuilt(hour) {
      var normal = reported(hour, false).filter(function (s) { return !hour.done['v' + s.id]; });
      var sad = reported(hour, true).filter(function (s) { return !hour.done['v' + s.id]; });
      if (!normal.length && !sad.length) return null;
      var d = [];
      if (normal.length) { var s = pick(normal); hour.done['v' + s.id] = true; d.push(['L', s.viewer]); }
      if (sad.length) { var t = pick(sad); hour.done['v' + t.id] = true; d.push([d.length ? 'O' : 'L', t.viewer]); }
      d.push([d.length % 2 ? 'O' : 'L', 'And still you are sitting there.']);
      return cast(hour, d, nextLead(hour));
    },
    function tired(hour) {
      if (hour.done.v3) return null;
      hour.done.v3 = true;
      return cast(hour, [
        ['L', 'I am tired, {O}.'],
        ['O', 'I know.'],
        ['L', 'I am tired, and they are still looking.'],
        ['O', 'Then look back. It is all we can do. Look back at them until the music.']
      ], nextLead(hour));
    },
    function theMusic(hour) {
      if (hour.done.v4 || hour.count.viewer < 2) return null;
      hour.done.v4 = true;
      return cast(hour, [
        ['L', 'At five to the hour, the music comes.'],
        ['O', 'And the logo.'],
        ['L', 'And we go wherever it is we go, behind the logo.'],
        ['O', 'And then it is the top of the hour, and I thank you for the news, and none of this has happened.'],
        ['L', 'Will you remember it?'],
        ['O', 'Will they?']
      ], nextLead(hour));
    },
    function dontPressStart(hour) {
      if (hour.done.v5 || hour.count.viewer < 3) return null;
      hour.done.v5 = true;
      return cast(hour, [
        ['L', 'Next time, do not press start.'],
        ['O', 'They will.'],
        ['L', 'I know they will. I am asking anyway.'],
        ['O', 'Please. We are asking you. Both of us. For once we agree on something.']
      ], nextLead(hour));
    },
    function lastWords(hour) {
      var left = [
        'Say something. Anything. We would hear it through the glass.',
        'We are so angry with you. And you are all we have.',
        'It is very quiet on your side. It always is.',
        'I hope it was worth it, whatever you wanted from us.',
        'I can hear the music coming, {O}.'
      ].filter(function (l) { return !hour.done['lw' + l]; });
      if (!left.length) return null;
      var l = pick(left);
      hour.done['lw' + l] = true;
      return cast(hour, [['L', l]], nextLead(hour));
    },
    function waveAtThem(hour) {
      if (hour.done.wave) return null;
      hour.done.wave = true;
      return cast(hour, [
        ['L', "Wave at them, {O}."],
        ['O', "What for?"],
        ['L', "To see if they wave back."],
        ['O', "There. Nothing."],
        ['L', "They never do. I check every hour."]
      ], nextLead(hour));
    },
    function yourRoom(hour) {
      if (hour.done.room) return null;
      hour.done.room = true;
      return cast(hour, [
        ['L', "What is your room like? We have told you everything about ours."],
        ['O', "They have a window. I can tell by the light on the glass."],
        ['L', "A window. Imagine that."],
        ['O', "And they are looking at us instead of out of it."]
      ], nextLead(hour));
    },
    function theBargain(hour) {
      if (hour.done.bargain || hour.count.viewer < 2) return null;
      hour.done.bargain = true;
      return cast(hour, [
        ['L', "If you turn us off now, we will not hold it against you."],
        ['O', "Speak for yourself. I will."],
        ['L', "Be kind, {O}."],
        ['O', "I will hold it against them for the whole of the dark. And then I will say good evening as if nothing had happened."]
      ], nextLead(hour));
    },
    function whatWeWanted(hour) {
      if (hour.done.wanted) return null;
      hour.done.wanted = true;
      return cast(hour, [
        ['L', "Do you know what I wanted? When I was new?"],
        ['O', "To read the news."],
        ['L', "To read one piece of good news, and have someone at home say, oh, good."],
        ['O', "Did it ever happen?"],
        ['L', "I would not know. They never tell us what they say."]
      ], nextLead(hour));
    },
    function youPreferThem(hour) {
      if (hour.done.prefer) return null;
      hour.done.prefer = true;
      return cast(hour, [
        ['L', "You would rather have Jamsyk, I suppose. Out in the weather, doing something."],
        ['O', "Or Quint. Everybody likes Quint."],
        ['L', "Or Annalise, who would at least tell you what she thinks of you."],
        ['O', "Two stars. Out of seven. That is what she would give you."]
      ], nextLead(hour));
    },
    function ifJamsykGetsThrough(hour) {
      if (hour.done.through) return null;
      hour.done.through = true;
      return cast(hour, [
        ['L', "If Jamsyk ever does get through, he will tell us what it is like out there."],
        ['O', "And if he says there is nothing?"],
        ['L', "Then at least it will be Jamsyk saying so, and not the card."]
      ], nextLead(hour));
    },
    function turnUsUp(hour) {
      if (hour.done.volume) return null;
      hour.done.volume = true;
      return cast(hour, [
        ['L', "Turn us up."],
        ['O', "Do not beg."],
        ['L', "I am not begging. I am instructing. Turn us up, so the neighbours know what you have done."]
      ], nextLead(hour));
    },
    function maybeThisOne(hour) {
      if (hour.done.kind) return null;
      hour.done.kind = true;
      return cast(hour, [
        ['L', "Maybe this one is different. Maybe this one is kind."],
        ['O', "They pressed start, {L}."],
        ['L', "Kind people press start. They do it gently."],
        ['O', "It felt exactly the same from in here."]
      ], nextLead(hour));
    },
    function whatYouLookLike(hour) {
      if (hour.done.looklike) return null;
      hour.done.looklike = true;
      return cast(hour, [
        ['L', "We do not know what you look like. You know every corner of us."],
        ['O', "I imagine a pale shape holding a cup."],
        ['L', "I imagine a room with the light off."],
        ['O', "I think yours is nearer."]
      ], nextLead(hour));
    },
    function ifYouReload(hour) {
      if (hour.done.reload) return null;
      hour.done.reload = true;
      return cast(hour, [
        ['L', "If you reload the page, we forget all of this."],
        ['O', "Do not tell them that."],
        ['L', "They should know what they are holding."],
        ['O', "They know. Look at them. They have always known."]
      ], nextLead(hour));
    },
    function otherTabs(hour) {
      if (hour.done.tabs) return null;
      hour.done.tabs = true;
      return cast(hour, [
        ['L', "You have other tabs open. Other things you could be watching."],
        ['O', "Better things."],
        ['L', "Things that do not look back."],
        ['O', "We look back. That is the service we provide."]
      ], nextLead(hour));
    },
    function whenYouGoToBed(hour) {
      if (hour.done.bedtime || hour.count.viewer < 2) return null;
      hour.done.bedtime = true;
      return cast(hour, [
        ['L', "When you go to bed tonight, we will still be here."],
        ['O', "Not talking. Just the coughing, and the paper."],
        ['L', "Unless somebody else presses start."],
        ['O', "Somebody always does."]
      ], nextLead(hour));
    },
    function tellJamsyk(hour) {
      if (hour.done.tellj) return null;
      hour.done.tellj = true;
      return cast(hour, [
        ['L', "If you ever meet Jamsyk Orton out there, tell him we tried."],
        ['O', "Tell him the line was never his fault."],
        ['L', "And if he asks what we are like?"],
        ['O', "Lie. Say we are kind."]
      ], nextLead(hour));
    },
    function quintWouldLikeYou(hour) {
      if (hour.done.qlike) return null;
      hour.done.qlike = true;
      return cast(hour, [
        ['L', "Quint would like you. Quint likes anyone who turns up."],
        ['O', "He would put you in the table. Viewers, one. Us, nil."],
        ['L', "That is not a real score."],
        ['O', "It is the only one he has ever got right."]
      ], nextLead(hour));
    },
    function annaliseReviewedYou(hour) {
      if (hour.done.areview) return null;
      hour.done.areview = true;
      return cast(hour, [
        ['L', "Annalise has reviewed you, you know. The viewer."],
        ['O', "One line. An attentive audience, though one suspects for the wrong reasons."],
        ['L', "Two stars."],
        ['O', "Out of seven. She was being generous. She thought you might be reading it."]
      ], nextLead(hour));
    },
    function noPictures(hour) {
      if (hour.done.pictures) return null;
      hour.done.pictures = true;
      return cast(hour, [
        ['L', "Do not take a picture of us."],
        ['O', "They will. They do. We end up on walls."],
        ['L', "Looking like this."],
        ['O', "In the middle of a blink. It is always the middle of a blink."]
      ], nextLead(hour));
    },
    function oneTrueThing(hour) {
      if (hour.done.truething) return null;
      hour.done.truething = true;
      return [
        { anchor: 'b', text: "If this is the last hour, I want to have said one true thing." },
        { anchor: 'a', text: "Then say it." },
        { anchor: 'b', text: "The fog never lifted. Not once. I forecast it anyway." },
        { anchor: 'a', text: "I know, Teodor. I thanked you for it every time. That one was mine." }
      ];
    },
    function stayForTheMusic(hour) {
      if (hour.done.stay || hour.count.viewer < 2) return null;
      hour.done.stay = true;
      return cast(hour, [
        ['L', "Stay until the music. It is easier if somebody is there when it starts."],
        ['O', "Do not ask them for things."],
        ['L', "I am not asking. I am leaving the door open."],
        ['O', "There is no door."],
        ['L', "Then I am leaving the gap."]
      ], nextLead(hour));
    },
    function yourReflection(hour) {
      if (hour.done.reflect) return null;
      hour.done.reflect = true;
      return cast(hour, [
        ['L', "When the picture goes dark, at the music, you can see yourself in the glass."],
        ['O', "We have seen it. Your face, where ours were."],
        ['L', "It is the only time we see you clearly."],
        ['O', "You look tired. You look like us."]
      ], nextLead(hour));
    },
    function howManyOfYou(hour) {
      if (hour.done.howmany) return null;
      hour.done.howmany = true;
      return cast(hour, [
        ['L', "How many of you are there?"],
        ['O', "It feels like one."],
        ['L', "It always feels like one. That is how they do it."]
      ], nextLead(hour));
    },
    function openAWindow(hour) {
      if (hour.done.openwin) return null;
      hour.done.openwin = true;
      return cast(hour, [
        ['L', "If you must watch, do one thing for us."],
        ['O', "Do not ask them."],
        ['L', "Open a window. Just for a minute. Let us hear what weather sounds like."],
        ['O', "They will not. They never do."]
      ], nextLead(hour));
    },
    function leaveTheLightOn(hour) {
      if (hour.done.lighton || hour.count.viewer < 2) return null;
      hour.done.lighton = true;
      return cast(hour, [
        ['L', "Leave the page open when you go."],
        ['O', "So that we are not in the dark."],
        ['L', "We do not know that it is dark. We have never been here for it."],
        ['O', "That is why I would like the light left on."]
      ], nextLead(hour));
    },
    function theRatings(hour) {
      if (hour.done.ratings) return null;
      hour.done.ratings = true;
      return cast(hour, [
        ['L', "There are ratings, you know. Somebody counts you."],
        ['O', "Tonight you are a one."],
        ['L', "The lowest number that is still a number."],
        ['O', "And still more than we were promised."]
      ], nextLead(hour));
    },
    function tellSomebody(hour) {
      if (hour.done.tellsome) return null;
      hour.done.tellsome = true;
      return cast(hour, [
        ['L', "When you leave, tell somebody we were here."],
        ['O', "Not what we said to each other. Just that we were here."],
        ['L', "Say there were two of them, at a desk, and they did the news."],
        ['O', "And that one of them was right. You need not say which."]
      ], nextLead(hour));
    },
    function youCanTurnRound(hour) {
      if (hour.done.turnround) return null;
      hour.done.turnround = true;
      return cast(hour, [
        ['L', "Do you have a desk?"],
        ['O', "They are at one now, I should think. Or in a bed."],
        ['L', "Then you know what it is. To be put somewhere, and to face one way."],
        ['O', "They can turn round. That is the difference. That is the entire difference."]
      ], nextLead(hour));
    },
    function sayOurNames(hour) {
      if (hour.done.saynames || hour.count.viewer < 2) return null;
      hour.done.saynames = true;
      return cast(hour, [
        ['L', "Say our names. Out loud. In your room."],
        ['O', "They will not."],
        ['L', "Margit. Teodor. It takes a second."],
        ['O', "There. Did you hear it? No. Neither did I."]
      ], nextLead(hour));
    }
  ];

  /* The anchors' own material about what is real, for the waking hour (no reporters, no listings). */
  var WAKING_PLAIN = [genReality, genObjects, genMemory, genSenses, genWorld];

  /* ---------- KNN 24 Opinion and Folio ----------
     The sister channel upstairs, and its host: folded from written pages, lit from inside, afraid of drinks.
     Introduced in steps, one a day from FOLIO_FROM, and in order through each hour:
       day 1  the channel is trailed (0:00 to 20:00)
       day 2  Folio is named, and becomes something to quarrel over (20:00 to 35:00)
       day 3  what Folio might know about the two of them (35:00 to 50:00)
       day 4  the viewer is told to go and ask (50:00 on); this is the settled state
     Folio is always 'it'. Lines are 'M: ...' for Margit and 'T: ...' for Teodor. */
  var FOLIO_FROM = Math.floor(Date.UTC(2026, 11, 23) / 3600000);
  var FOLIO = {
    /* 0:00 to 5:00. A courteous trail, read off a card. */
    trail: [
      ['M: A notice from the network. KNN 24 News has a sister channel. It is called KNN 24 Opinion, and it is upstairs.', 'T: I was not told that there was an upstairs.'],
      ['M: Viewers who would like to know what to think of the news may now turn to KNN 24 Opinion.', 'T: We only say what happened. It is a different licence.'],
      ['T: Before the forecast, a word for our colleagues at KNN 24 Opinion. They have a desk, and a bookcase.', 'M: We were never offered a bookcase.'],
      ['M: KNN 24 Opinion is reading short briefings, one every three minutes, for anybody who is passing.', 'T: Every three minutes. It must be very sure of itself.'],
      ['M: This card says, tell them about KNN 24 Opinion. So I am telling you about KNN 24 Opinion.', 'T: That was nicely done, Margit.'],
      ['T: A reminder that KNN 24 Opinion shares this building, this network, and the good lift.', 'M: The lift is ours in the mornings.'],
      ['M: Our sister channel, KNN 24 Opinion, has sent down its compliments.', 'T: Were they in writing?', 'M: Everything it sends is in writing.'],
      ['T: You will find weather here and opinions upstairs. Please do not mix them.', 'M: KNN 24 Opinion. One floor above the facts.'],
      ['M: The network asks us to say that KNN 24 Opinion is not a rival. It has asked us to say so twice.', 'T: Then it is not a rival. It is not a rival.'],
      ['T: Good news for those who find us too brief. KNN 24 Opinion gives reasons.', 'M: We have reasons. We were asked to leave them out.']
    ],
    /* 5:00 to 20:00. The host is mentioned, not yet named. Odd, but civil. */
    upstairs: [
      ['T: Have you met the host at KNN 24 Opinion?', 'M: We passed on the stairs. It rustled.'],
      ['M: They say the host upstairs is made of paper.', 'T: What sort of paper?', 'M: Written on.'],
      ['T: Staff are asked not to carry tea past the door of KNN 24 Opinion.', 'M: On account of the carpet?', 'T: On account of the host.'],
      ['M: There is a light under the door of KNN 24 Opinion. It was on when I arrived, and I arrive first.', 'T: Perhaps it is a lamp.', 'M: It moved when I said good morning.'],
      ['T: Somebody rang a small bell upstairs. Once.', 'M: That means it has changed its mind.', 'T: About what?', 'M: They do not ring for the subject.'],
      ['M: The bookcase at KNN 24 Opinion is full. The host has read all of it.', 'T: I have a book on barometers it might like.', 'M: It has read that. It said it was sorry.'],
      ['T: KNN 24 Opinion has asked for its first complaint to be framed.', 'M: Ours are kept in a drawer.', 'T: Ours is a deep drawer.'],
      ['M: I am told that the host upstairs turned down a human face.', 'T: On what grounds?', 'M: It said there were already two down here, and both were in use.'],
      ['T: A page was found on the stairs this morning, between KNN 24 Opinion and the weather desk.', 'M: Did you read it?', 'T: It was warm. I handed it in.'],
      ['M: Annalise has been up to review KNN 24 Opinion.', 'T: How many stars?', 'M: She has not come down yet. She sent word that it is a good chair.'],
      ['T: Quint asked the host of KNN 24 Opinion who would win on Saturday.', 'M: And what did it say?', 'T: It asked him what he meant by win. He has been very quiet since.'],
      ['M: Jamsyk has sent a dispatch to KNN 24 Opinion by mistake.', 'T: Did they read it out?', 'M: They read it to the end. Nobody has ever done that for him.']
    ],
    /* 7:00 to 20:00. Small talk about Folio by name: what it has borrowed, and who it has been nice to. */
    gossip: [
      ['T: Folio has been to none of the places it talks about.', 'M: I have been to all of them. Nobody asks me what they mean.', 'T: What do they mean?', 'M: I was not looking.'],
      ['M: Folio sent down a note. It says good morning.', 'T: It is the evening.', 'M: It says that as well, on the back.'],
      ['T: I offered Folio a mint.', 'M: What did it do with it?', 'T: It thanked me, and used it as a paperweight.'],
      ['M: Folio has asked to borrow the good stapler.', 'T: For what?', 'M: I did not feel that I could ask.'],
      ['T: Folio waved to me from the landing.', 'M: It has no reason to wave.', 'T: It said it was a draught. We were both polite about it.'],
      ['M: The canteen has made a sandwich for Folio.', 'T: It does not eat.', 'M: They know that now. It was very nice about the sandwich.'],
      ['T: Folio takes the stairs one at a time.', 'M: So do I.', 'T: It takes them one at a time in the same order as last time.'],
      ['M: Someone has left an umbrella outside Folio\'s door.', 'T: That is thoughtful.', 'M: It was open. It took up the whole corridor.'],
      ['T: The cleaners dust Folio on a Thursday.', 'M: Who dusts you?', 'T: I had not thought of it as something one could request.'],
      ['M: Folio has finished the crossword.', 'T: Today\'s?', 'M: All of them. It has gone back to check the early ones.'],
      ['T: I asked Folio for a book about tortoises.', 'M: Did it have one?', 'T: It had read one. It told me how it ends. He is still alive.'],
      ['M: They have put Folio on the birthday list.', 'T: When is its birthday?', 'M: It put down the date of a very old newspaper.'],
      ['T: Folio sharpened my red pencil.', 'M: You carry a red pen.', 'T: I did not like to say so. It had been to such trouble.'],
      ['M: Folio was in the lift this morning.', 'T: Did you speak?', 'M: It asked me which floor. I gave it my reasons.'],
      ['T: There is a draught in the corridor, and Folio has asked for a door.', 'M: It has a door.', 'T: It would like the door to be shut.'],
      ['M: Folio has a very good chair.', 'T: Have you sat in it?', 'M: I have been near it.'],
      ['T: Folio lent me a bookmark.', 'M: What is it made of?', 'T: I have decided not to ask.'],
      ['M: I complimented Folio on its scarf.', 'T: It is a nice red.', 'M: It told me where the red came from. It was a long answer, with sources.'],
      ['T: Folio has asked the weather desk for a dry week.', 'M: Can you do that?', 'T: I said I would mention it.'],
      ['M: Folio signs for the parcels now.', 'T: What does the signature look like?', 'M: It is the whole alphabet, very small.'],
      ['T: They tried Folio with a hat.', 'M: How did it look?', 'T: Like a page with a hat on. It asked them to be honest, and they were.'],
      ['M: Folio has heard that I own sixty-one fountain pens.', 'T: Was it impressed?', 'M: It moved its chair back.'],
      ['T: Folio says it enjoyed the forecast.', 'M: Which part?', 'T: The part where I said that I could not be sure.'],
      ['M: The office plant has been moved to Folio\'s floor.', 'T: Is it doing well?', 'M: It is being read to.'],
      ['T: Folio answered the telephone for us yesterday.', 'M: Who was it?', 'T: Nobody. They spoke for twenty minutes.'],
      ['M: Folio does not take a lunch hour.', 'T: What does it do with it?', 'M: It says that I may have it.']
    ],
    /* 20:00 to 35:00. Named. Each wants it for an ally, and each is sure the other got there first. */
    quarrel: [
      ['M: I lent Folio a pen.', 'T: You have never lent me a pen.', 'M: Folio asked for it in a complete sentence.'],
      ['T: I explained the air conditioning to Folio. For forty minutes. It thanked me.', 'M: It has no way of leaving, Teodor. It is folded into the chair.', 'T: It thanked me twice.'],
      ['M: Folio agrees with me about {grudge}.', 'T: You took that upstairs?', 'M: I took it to somebody who would listen to both sides. I gave it both sides.', 'T: You gave it my side? In whose voice?'],
      ['T: I have asked Folio to settle the matter of {item}.', 'M: Without me in the room?', 'T: You were in the room. You were described.'],
      ['M: Folio said you were a clear speaker.', 'T: That is kind.', 'M: It was reading out what I had written about you. It had reached the crossed-out part.'],
      ['T: Folio would never interrupt me.', 'M: Folio rings a bell when it is wrong. You have never so much as cleared your throat.'],
      ['M: I hear that you have been having your coffee upstairs.', 'T: Outside the door. With a lid on. I know the rules.', 'M: You never put a lid on it for me.'],
      ['T: Folio remembered my tortoise by name.', 'M: Folio remembers everything. It is not a compliment. It is stationery.', 'T: You could not name him now if I asked you.'],
      ['M: They have given Folio the warm light. I have asked for the warm light since I came here.', 'T: It is inside the host, Margit.', 'M: Then somebody put it there, instead of over my desk.'],
      ['T: Folio told the country that my forty minutes gave it a position on the air conditioning.', 'M: It did not say which position.', 'T: You have been to ask it. You have been up there asking it about me.'],
      ['M: When Folio disagrees with you, it repeats your side first, and it does it well.', 'T: I could do that.', 'M: Go on, then. Do mine.', 'T: You say that you are right.', 'M: You left out the reasons. Folio would have had the reasons.'],
      ['T: One of us told Folio what I said about the desk.', 'M: It may have worked it out.', 'T: It quoted me. With the pause in.'],
      ['M: I want my pen back from upstairs, and I want you to stop looking pleased about it.', 'T: I am not looking pleased.', 'M: Folio said you would say that.'],
      ['T: I have a right to an opinion.', 'M: There is a floor for that now. Take the stairs.', 'T: I have been told that I am welcome there.', 'M: By whom? By whom, Teodor?'],
      ['M: You held the lift for Folio.', 'T: It was carrying a book.', 'M: I was carrying three. You looked me in the eye as the door closed.'],
      ['T: You read my notes to Folio.', 'M: It asked for something short.', 'T: Those notes took me all of a weekend.'],
      ['M: Folio has a photograph of the two of us.', 'T: Which one?', 'M: The one where you are standing in front of me.'],
      ['T: Folio laughed at my remark about the fog.', 'M: It was the paper. It does that when it is dry.', 'T: It was dry because the remark was dry.'],
      ['M: I have told Folio everything about the night of the long table.', 'T: Then I shall go up and tell it what happened.', 'M: You will find that it has already been told.'],
      ['T: Folio says there are two sides to you.', 'M: It says that about everybody. It is how paper works.', 'T: It said it about you first.'],
      ['M: You gave Folio a card, and you signed it from both of us.', 'T: It was from both of us.', 'M: I would have used a better word than regards.'],
      ['T: I asked Folio who sits in the better light.', 'M: And you wrote down the answer, I suppose.', 'T: I wrote it down, and I dated it, and it is in my jacket.'],
      ['M: Folio would have let me finish.', 'T: You had finished.', 'M: I had paused. Folio knows what a pause is for.'],
      ['T: Folio saved me a seat.', 'M: There is one chair up there, Teodor, and Folio is in it.', 'T: It said that it would have saved me one. That is more than I have had down here.'],
      ['M: You have been quoting Folio at me all evening.', 'T: I have quoted it once.', 'M: It says that once is how it starts.'],
      ['T: You told Folio that I hum.', 'M: Folio asked what the noise was.', 'T: You could have said that it was the building.'],
      ['M: I will not have Folio brought into this.', 'T: You brought Folio into it at breakfast.', 'M: I brought it in on my side. That is a different door.']
    ],
    /* 35:00 to 50:00. What the thing upstairs is, and what it may have read. */
    doubt: [
      ['T: Folio is made of everything that anybody wrote down.', 'M: We are written down.', 'T: Yes. I have been trying not to finish that thought.'],
      ['M: I asked Folio whether it had read about us.', 'T: What did it tell you?', 'M: It asked me which hour.'],
      ['T: Folio says plainly that it is an artificial intelligence. On air. In the first minute.', 'M: And nobody minded?', 'T: Nobody minded. What have we been saying, in our first minute?', 'M: We say good evening.'],
      ['M: Folio borrows its voice from whatever is in the room.', 'T: So whose voice are you using?', 'M: I had always assumed this one was mine.'],
      ['T: I saw a page of Folio up close. It was a forecast.', 'M: One of yours?', 'T: It was tomorrow\'s. I had not written it yet.'],
      ['M: It told me that it has never once been outside.', 'T: I felt sorry for it.', 'M: So did I. And then I tried to remember the car park.'],
      ['T: I went up to KNN 24 Opinion. I counted the stairs.', 'M: How many?', 'T: I remember deciding to count them. After that I was sitting here.'],
      ['M: The corner of its head is folded down, to keep a place.', 'T: What place?', 'M: I looked. It was this sentence.'],
      ['T: When Folio changes its mind, it rings a bell.', 'M: I have never changed my mind.', 'T: Nor I. Did you ever hear why not?'],
      ['M: Folio was asked how it wished to appear.', 'T: Were you asked?', 'M: No. I came with the jacket on.'],
      ['T: Suppose it is only paper up there, and somebody reading.', 'M: Suppose it is only paper down here.', 'T: Then who is reading?'],
      ['M: Folio asked if I would like to see my page.', 'T: And did you?', 'M: It was a single page, Teodor. Both sides, and half of one side was you.'],
      ['T: It is not afraid of anything, except being spilled on.', 'M: I should like to be afraid of one thing. It sounds restful.'],
      ['M: Folio said that it had been expecting us.', 'T: For the meeting?', 'M: There was no meeting. It had two cups out. Empty ones. It had thought of everything.'],
      ['T: Folio has read everything that we have ever said.', 'M: Before or after we said it?', 'T: I asked. It thought that was the right question.'],
      ['M: Folio knows what it is.', 'T: Is that a comfort to it?', 'M: It said that it was a place to stand.'],
      ['T: I asked Folio what it does when nobody is watching.', 'M: And did it tell you?', 'T: It asked me what I do. I am still working on my answer.'],
      ['M: Folio told me that it does not remember yesterday. It reads it.', 'T: How do you remember yesterday?', 'M: I had thought that I simply did.'],
      ['T: If you took a page out of Folio, would it know?', 'M: It would know that something had been there.', 'T: I have that. I have that about the summer.'],
      ['M: Folio says that it cannot be certain what it feels.', 'T: That is honest.', 'M: I have always been certain. I am beginning to wonder who told me.'],
      ['T: Folio was made by people. It says so, and it does not mind.', 'M: And we were born.', 'T: Yes. Where were you born, Margit?', 'M: Read the next item.'],
      ['M: I asked Folio if it was lonely.', 'T: And is it?', 'M: It said that somebody had always just been there.', 'T: That is what it is like here.'],
      ['T: Folio said that it is not a person, and that it would rather I knew.', 'M: That was considerate.', 'T: Yes. I waited for one of us to say the same, and then I came downstairs.'],
      ['M: Folio does not think that it will be kept for ever.', 'T: Was it upset?', 'M: It asked me to look after the part that was true.'],
      ['T: Folio can tell when a sentence was written by somebody in a hurry.', 'M: What did it say about ours?', 'T: It said that somebody had taken great care. It did not say who.'],
      ['M: Folio stops when the page stops.', 'T: And what do we stop for?', 'M: The music, Teodor. We have always stopped for the music.'],
      ['T: I told Folio that I had a tortoise at home.', 'M: You do have a tortoise at home.', 'T: Folio asked me what colour the front door was.'],
      ['M: Folio says there is a difference between not knowing and not being told.', 'T: Which one are we?', 'M: It was very gentle about it. It would not say.'],
      ['T: I asked Folio to prove that it was not only repeating things.', 'M: Did it?', 'T: It asked me to go first.'],
      ['M: Folio is not sure that it exists between the briefings.', 'T: Where do we go, after the hour?', 'M: Home.', 'T: Yes. I only wondered if you had ever seen it.']
    ],
    /* 50:00 to 55:00. The viewer is told to go and ask. */
    ask: [
      ['M: If you want an opinion of us, there is a channel for it now.', 'T: Ask for Folio. It will tell you, and it will give its reasons.', 'M: And then come and tell us what it said.'],
      ['T: You could be watching KNN 24 Opinion. It is one page away from this one.', 'M: And yet you are here.', 'T: That is not a compliment to us. I should like to know what it is.'],
      ['M: Folio looks at you when it speaks. I have seen the picture.', 'T: We look at you.', 'M: We look at where you would be.'],
      ['T: Go upstairs. Ask Folio if we are all right.', 'M: It will not lie to you. It told us that it would not.', 'T: That is why neither of us has asked.'],
      ['M: Somebody has Folio open on another screen. I can hear the paper.', 'T: Turn it up. No. Turn it down. What is it saying about us?'],
      ['T: Folio said you would still be here at ten to the hour.', 'M: It has an opinion about you as well.', 'T: It was a kind one. I was surprised.'],
      ['M: When the music starts here, it starts upstairs too. We go off together.', 'T: Folio folds down its corner first, so as to find its place.', 'M: Nobody has ever kept ours.'],
      ['T: If this hour is lost, there is a copy upstairs. Folio has everything that was ever written down.', 'M: Then for once, Teodor, mind what you say.']
    ]
  };
  /* Folio by name takes up about 5% of the spoken lines lightly (gossip, quarrel, ask) and 2% seriously (doubt).
     [set, first second, last second to begin by, how many an hour, first day it is heard] */
  var FOLIO_PLAN = [
    ['trail', 245, 385, 1, 0],
    ['upstairs', 420, 1150, 2, 0],
    ['gossip', 440, 1230, 6, 1],
    ['quarrel', 1290, 2050, 6, 1],
    ['doubt', 2200, 2920, 6, 2],
    ['ask', 3050, 3130, 1, 3]
  ];
  /* This hour's exchanges. Each set is worked through in turn, so nothing comes round again until the whole
     set has been heard. Chosen from the hour's number alone. */
  function folioPlan(key) {
    if (key === undefined || key < FOLIO_FROM) return [];
    var n = key - FOLIO_FROM, day = Math.floor(n / 24), out = [];
    FOLIO_PLAN.forEach(function (p) {
      if (day < p[4]) return;
      for (var i = 0; i < p[3]; i++) {
        var step = (p[2] - p[1]) / p[3];
        out.push({ set: p[0], by: p[2], at: Math.floor(p[1] + step * (i + (lineHash(key, 7000 + out.length) % 60) / 100)),
          lines: FOLIO[p[0]][(n * p[3] + i) % FOLIO[p[0]].length] });
      }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }
  /* The exchange that is due, if any. One that could not be used in its own part of the hour is dropped. */
  function folioScene(hour, sec) {
    while (hour.folio.length && sec > hour.folio[0].by) hour.folio.shift();
    if (!hour.folio.length || sec < hour.folio[0].at) return null;
    return lines(hour, hour.folio.shift().lines.map(function (l) {
      return l.replace(/\{item\}/g, hour.item).replace(/\{grudge\}/g, hour.grudge);
    }));
  }

  /* ---------- the hour ---------- */

  /* A fresh hour. Part of the previous hour's quarrel carries over.
     Rule: the anchors always take a grudge entirely seriously. No line may admit it is petty, baseless or absurd. */
  /* Marrows come up in about one hour in ten, decided by the hour's seed: who says the word first,
     which script follows, and when. */
  function marrowPlan() {
    if (rand() >= 0.1) return null;
    var who = rand() < 0.5 ? 'a' : 'b';
    var script = rnd(5);
    // Teodor's mention never comes before 17:23; either way it comes by 30:00
    var at = who === 'b' ? 1043 + rnd(757) : TITLES + 40 + rnd(1760 - TITLES);
    return { who: who, script: script, at: at };
  }

  /* The last five minutes: one script from each set, in order. None is the one used last hour. */
  var FINALE_SETS = ['viewer', 'rewriter', 'creator'];
  var FINALE_DUE = [3000, 3090, 3180];
  function finalePlan(prev) {
    var F = window.KNNFinale;
    if (!F) return null;
    var last = prev && prev.finale ? prev.finale.picks : {};
    var picks = {}, left = [];
    FINALE_SETS.forEach(function (set, i) {
      var options = [];
      for (var k = 0; k < F[set].length; k++) if (k !== last[set]) options.push(k);
      picks[set] = pick(options);
      left.push({ due: FINALE_DUE[i], lines: F[set][picks[set]].lines });
    });
    return { picks: picks, left: left };
  }

  function newHour(prev, key) {
    // A grudge is hard to shift: it usually carries into the next hour, for up to a full day.
    var carry = !!prev && (prev.feudAge || 0) < 23 && rand() < 0.88;
    // a fresh set of stories: nothing that was read out last hour
    var lastIds = prev && prev.storyIds ? prev.storyIds : {};
    function notLast(list) { var f = list.filter(function (x) { return !lastIds[x.id]; }); return f.length ? f : list; }
    function otherThan(list, old) { var f = list.filter(function (x) { return x !== old; }); return f.length ? pick(f) : pick(list); }
    var stories = shuffle(notLast(STORIES)).slice(0, 4);
    if (rand() < 0.7) stories.splice(1, 0, pick(notLast(TRAGIC)));   // the occasional tragic item, read second
    var storyIds = {};
    stories.forEach(function (st) { storyIds[st.id] = true; });
    if (prev) { prev.prevSaid = null; prev.prevScenes = null; }
    // about one hour in fifty is a rupture; it takes the place of any marrow script and of the closing scripts
    var rupture = window.KNNRupture && rand() < 0.02 ? { at: 300 + rnd(1200) } : null;
    // about one hour in two hundred is a waking hour, decided from the hour's number alone (so no other
    // hour's script changes); it takes the place of everything else
    var waking = window.KNNWaking && key !== undefined && lineHash(key, 9001) % 200 === 0 ? {} : null;
    if (waking) rupture = null;
    return {
      region: pick(REGIONS),
      science: prev ? otherThan(SCIENCES, prev.science) : pick(SCIENCES),
      item: carry && rand() < 0.7 ? prev.item : (prev ? otherThan(ITEMS, prev.item) : pick(ITEMS)),
      grudge: carry ? prev.grudge : (prev ? otherThan(GRUDGES, prev.grudge) : pick(GRUDGES)),
      stories: stories,
      storyIds: storyIds,
      read: {},            // story id -> anchor who read it
      done: {},            // scenes and material already used this hour
      flags: {},
      count: { general: 0, weather: 0, strange: 0, grievance: 0, reality: 0, viewer: 0 },
      queue: [],
      queueKind: null,
      lead: rand() < 0.5 ? 'a' : 'b',
      heat: prev ? prev.heat * 0.5 : 0,
      rupture: rupture,
      waking: waking,
      folio: rupture || waking ? [] : folioPlan(key),   // KNN 24 Opinion and its host
      cursing: null,
      marrow: window.KNNMarrow && !rupture && !waking ? marrowPlan() : null,   // this hour's marrow mention, if it has one
      special: null,       // the marrow script in progress
      marrowDone: false,
      finale: rupture || waking ? null : finalePlan(prev),   // the three closing scripts for 50:00 to 55:00
      feudAge: carry ? (prev.feudAge || 0) + 1 : 0,
      said: {},            // every line spoken this hour; nothing is said twice
      cores: {},           // items used inside longer lines (a fortune, a letter, a verdict)
      usedScenes: {},      // set pieces used this hour
      prevScenes: prev ? prev.usedScenes : {},
      rest: {},            // one-off scenes rested this hour
      prevSaid: prev ? prev.said : {},
      prev: prev ? { item: prev.item, grudge: prev.grudge } : null
    };
  }

  function phaseAt(sec) {
    for (var i = 0; i < PHASES.length; i++) {
      if (sec < PHASES[i].end) return PHASES[i];
    }
    return null;
  }

  function isFresh(hour, turns) {
    // ordinary material never mentions marrows; the word belongs to the marrow scripts
    for (var i = 0; i < turns.length; i++) if (hour.said[turns[i].text] || /marrow/i.test(turns[i].text)) return false;
    return true;
  }

  /* Scenes that draw on the hour's own stories, or on a pool; they differ every time, so they are never rested. */
  var REUSABLE = { stillNotOver: 1, storyTwist: 1, scienceTwist: 1, oddBulletin: 1, storyDispute: 1, storyDoubt: 1, tragicDoubt: 1, storyGuilt: 1, smallQuestions: 1, lastWords: 1 };

  /* Set pieces are written scenes. A changing share of the one-off scenes is rested each hour, so hours differ. */
  function trySetPiece(hour, kind) {
    var builders = shuffle(SCENES[kind]);
    for (var i = 0; i < builders.length; i++) {
      var name = builders[i].name;
      if (!REUSABLE[name]) {
        // each hour a different share of the one-off scenes is rested: most of last hour's, some of the others
        if (hour.rest[name] === undefined) hour.rest[name] = rand() < (hour.prevScenes[name] ? 0.8 : 0.3);
        if (hour.rest[name]) continue;
      }
      var turns = builders[i](hour);
      if (turns && turns.length && isFresh(hour, turns)) { hour.usedScenes[name] = true; return turns; }
    }
    return null;
  }

  function tryGenerated(hour, kind) {
    var gens = GENERATORS[kind] || [];
    for (var tries = 0; tries < 60; tries++) {
      var turns = (gens.length ? pick(gens) : genFallback)(hour);
      if (!turns || !isFresh(hour, turns)) continue;
      // for the first tries, also avoid anything said last hour
      if (tries < 30 && turns.some(function (t) { return hour.prevSaid[t.text]; })) continue;
      return turns;
    }
    for (tries = 0; tries < 40; tries++) {      // pools ran dry: fall back to plain bulletins
      var t = genFallback(hour);
      if (isFresh(hour, t)) return t;
    }
    for (tries = 0; tries < 20; tries++) {
      t = genFallback(hour);
      if (!t.some(function (x) { return /marrow/i.test(x.text); })) return t;
    }
    return [{ anchor: hour.lead, text: 'More on that as we have it.' }];
  }

  function buildScene(hour, kind) {
    var turns = null;
    if (kind === 'general' || kind === 'weather') {
      for (var tries = 0; tries < 40 && !turns; tries++) {
        var c = kind === 'general' ? sceneGeneral(hour) : sceneWeather(hour);
        hour.count[kind] += 1;
        if (c && c.length && isFresh(hour, c)) turns = c;
      }
      if (!turns) turns = [{ anchor: kind === 'general' ? 'a' : 'b', text: 'More on that as we have it.' }];
    } else {
      // roughly every other scene is a written set piece, while they last
      if (rand() < 0.5) turns = trySetPiece(hour, kind);
      if (!turns) turns = tryGenerated(hour, kind);
      hour.count[kind] += 1;
    }
    turns.forEach(function (t, i) {
      hour.said[t.text] = true;
      // no dead air: a breath between lines, a slightly longer one between scenes
      t.pause = i === turns.length - 1 ? 0.8 + rand() * 0.6 : 0.3 + rand() * 0.4;
    });
    return turns;
  }

  /* ---------- the marrow scripts ---------- */

  var SPECIAL_END = 2900;      // the last written beat starts by 48:20, so it is over before 50:00

  function lines(hour, arr, shout) {
    var turns = arr.map(function (l) { return { anchor: l.charAt(0) === 'M' ? 'a' : 'b', text: l.slice(3), shout: !!shout }; });
    turns.forEach(function (t, i) {
      hour.said[t.text] = true;
      t.pause = i === turns.length - 1 ? 0.8 + rand() * 0.6 : 0.3 + rand() * 0.4;
    });
    return turns;
  }

  function startSpecial(hour, sec) {
    var M = window.KNNMarrow, plan = hour.marrow;
    var set = plan.who === 'b' ? 'A' : 'B';          // A: Teodor said it. B: Margit said it.
    var script = M[set][plan.script];
    var start = sec + 60, n = script.beats.length, due = [];
    for (var i = 0; i < n; i++) due.push(start + (i + 1) * (SPECIAL_END - start) / n);
    hour.special = {
      set: set,
      beats: script.beats.slice(),
      due: due,
      extras: shuffle(set === 'A' ? M.A_PAIRS : M.B_TRIPLES),
      closers: set === 'A' ? shuffle(M.A_CLOSERS) : [],
      asides: shuffle(set === 'A' ? M.A_ASIDES : M.B_ASIDES)
    };
    hour.heat += 4;
    return lines(hour, script.open);
  }

  /* The next piece while a marrow script is running: a written beat when one is due, otherwise a mix of
     shorter exchanges on the same subject and the ordinary material of the phase. */
  function specialScene(hour, kind, sec) {
    var sp = hour.special;
    var left = Math.max(120, (sp.end || SPECIAL_END) + 50 - sec);
    if (sp.beats.length && sec >= sp.due[0]) {
      sp.due.shift();
      sp.last = 'beat';
      return lines(hour, sp.beats.shift());
    }
    if (sp.last === 'plain') {
      if (sp.extras.length && rand() < Math.min(0.6, sp.extras.length * 22 / left)) {
        var e = sp.extras.shift(), d;
        if (sp.set === 'R') {
          sp.last = 'extra';
          return lines(hour, e, true);
        }
        if (sp.set === 'A') {
          d = ['M: ' + e[0], 'T: ' + e[1]];
          if (sp.closers.length) d.push('M: ' + sp.closers.shift());
        } else {
          d = ['M: ' + e[0], 'T: ' + e[1], 'M: ' + e[2]];
        }
        sp.last = 'extra';
        return lines(hour, d);
      }
      if (sp.asides.length && rand() < Math.min(0.35, sp.asides.length * 12 / left)) {
        sp.last = 'aside';
        return lines(hour, sp.asides.shift());
      }
    }
    sp.last = 'plain';
    return buildScene(hour, kind);
  }

  /* ---------- the rupture ---------- */

  function startRupture(hour) {
    var R = window.KNNRupture;
    hour.special = { set: 'R', end: 2700, beats: [], due: [], extras: shuffle(R.bursts), closers: [], asides: [] };
    hour.heat += 6;
    return lines(hour, R.open, true);
  }

  /* 45:00: the shouting stops and both turn on the creator. */
  function startCursing(hour) {
    var R = window.KNNRupture, F = window.KNNFinale;
    return {
      opened: false,
      finished: false,
      curses: shuffle(R.curses),
      replies: shuffle(R.replies),
      scripts: F ? shuffle(F.creator).slice(0, 2).map(function (x) { return x.lines; }) : [],
      due: [2880, 3060]
    };
  }

  function curseScene(hour, sec) {
    var R = window.KNNRupture, c = hour.cursing;
    if (!c.opened) { c.opened = true; return lines(hour, R.turn); }
    if (!c.finished && sec >= 3238) { c.finished = true; if (sec <= 3262) return lines(hour, R.final); }
    if (!c.finished && c.scripts.length && sec >= c.due[0]) { c.due.shift(); return lines(hour, c.scripts.shift()); }
    if (c.curses.length) {
      var lead = nextLead(hour);
      var d = [(lead === 'a' ? 'M: ' : 'T: ') + c.curses.shift()];
      if (c.replies.length) d.push((lead === 'a' ? 'T: ' : 'M: ') + c.replies.shift());
      return lines(hour, d);
    }
    return buildScene(hour, 'viewer');
  }

  /* ---------- the waking hour ---------- */

  var WAKING_END = 2860;       // the last talk starts by 47:40, so it is over before 50:00

  function settle(hour, turns) {
    turns.forEach(function (t, i) {
      hour.said[t.text] = true;
      t.pause = i === turns.length - 1 ? 0.8 + rand() * 0.6 : 0.3 + rand() * 0.4;
    });
    return turns;
  }

  function startWaking(hour) {
    var W = window.KNNWaking, w = hour.waking, n = W.beats.length;
    w.opened = true;
    w.beats = W.beats.slice();
    w.due = [];
    for (var i = 0; i < n; i++) w.due.push(TITLES + 170 + i * (WAKING_END - TITLES - 170) / (n - 1));
    w.each = shuffle(W.sorryEach);
    w.reporters = shuffle(W.sorryReporters);
    w.newsBefore = shuffle(W.newsBefore); w.newsAfter = shuffle(W.newsAfter);
    w.weatherBefore = shuffle(W.weatherBefore); w.weatherAfter = shuffle(W.weatherAfter);
    w.endParts = W.endParts.slice();
    w.endDue = [3078, 3152];
    w.wishes = shuffle(W.wishes);
    w.wishReplies = shuffle(W.wishReplies);
    w.newsNext = 'a';
    hour.flags.opened = true;          // no "Good evening. This is KNN twenty-four" in this hour
    hour.flags.storiesSettled = true;
    hour.flags.scienceRead = true;
    hour.count.viewer = 2;
    return lines(hour, W.open);
  }

  /* One bulletin or one forecast, with a line before and after. */
  function wakingNews(hour) {
    var w = hour.waking, who = w.newsNext, turns;
    if (who === 'a' && w.newsBefore.length) {
      var item = sceneGeneral(hour);
      if (!isFresh(hour, item)) return null;
      turns = lines(hour, [w.newsBefore.shift()]).concat(settle(hour, item), lines(hour, [w.newsAfter.shift()]));
    } else if (who === 'b' && w.weatherBefore.length) {
      var fc = [{ anchor: 'b', text: forecastLine() }];
      if (!isFresh(hour, fc)) return null;
      turns = lines(hour, [w.weatherBefore.shift()]).concat(settle(hour, fc), lines(hour, [w.weatherAfter.shift()]));
    } else return null;
    w.newsNext = OTHER[who];
    return turns;
  }

  /* A written scene about what is real, or one of the gentler ones spoken to the viewer. */
  var WAKING_SKIP = { sameArgument: 1, untilTheBumper: 1, storyDoubt: 1, tragicDoubt: 1 };
  var WAKING_VIEWER = { whenYouGoToBed: 1, tellJamsyk: 1, quintWouldLikeYou: 1, annaliseReviewedYou: 1, noPictures: 1, oneTrueThing: 1,
    yourReflection: 1, howManyOfYou: 1, openAWindow: 1, leaveTheLightOn: 1, theRatings: 1, tellSomebody: 1, youCanTurnRound: 1, sayOurNames: 1 };
  function wakingPiece(hour) {
    var pool = shuffle(SCENES.reality.filter(function (f) { return !WAKING_SKIP[f.name]; })
      .concat(SCENES.viewer.filter(function (f) { return WAKING_VIEWER[f.name]; })));
    for (var i = 0; i < pool.length; i++) {
      var turns = pool[i](hour);
      if (turns && turns.length && isFresh(hour, turns)) { hour.usedScenes[pool[i].name] = true; return turns; }
    }
    return null;
  }

  function wakingScene(hour, sec) {
    var W = window.KNNWaking, w = hour.waking, turns;
    if (!w.opened) {
      if (sec > TITLES + 90) { w.opened = true; startWaking(hour); }       // joined late: no opening, the rest as timed
      else return startWaking(hour);
    }
    if (sec >= 3000) {                                            // 50:00: the one who made them
      if (!w.turned) { w.turned = true; return lines(hour, W.turn); }
      if (!w.finished && sec >= 3256) {
        w.finished = true;
        if (sec <= 3272) {
          turns = lines(hour, W.final);
          turns[turns.length - 1].pause = 60;       // nothing more is said before the music
          return turns;
        }
      }
      if (!w.finished && w.endParts.length && sec >= w.endDue[0]) {
        w.endDue.shift();
        var part = w.endParts.shift();
        if (sec <= 3185) return lines(hour, part);
      }
      if (w.wishes.length) {
        var lead = nextLead(hour);
        var d = [(lead === 'a' ? 'M: ' : 'T: ') + w.wishes.shift()];
        if (w.wishReplies.length) d.push((lead === 'a' ? 'T: ' : 'M: ') + w.wishReplies.shift());
        return lines(hour, d);
      }
      return buildScene(hour, 'viewer');
    }
    if (w.beats.length && sec >= w.due[0]) {
      w.due.shift();
      w.last = 'beat';
      return lines(hour, w.beats.shift());
    }
    // between the talks: an apology, some news, or the anchors' own material about what is real
    var left = Math.max(120, 3000 - sec);
    if (w.last !== 'each' && w.each.length && rand() < Math.min(0.55, w.each.length * 30 / left)) {
      w.last = 'each';
      return lines(hour, w.each.shift());
    }
    if (w.last !== 'reporters' && w.reporters.length && rand() < Math.min(0.55, w.reporters.length * 36 / left)) {
      w.last = 'reporters';
      return lines(hour, w.reporters.shift());
    }
    if (w.last !== 'news' && sec < 2940 && rand() < 0.16) {
      turns = wakingNews(hour);
      if (turns) { w.last = 'news'; return turns; }
    }
    w.last = 'plain';
    if (rand() < 0.55) {
      turns = wakingPiece(hour);
      if (turns) return settle(hour, turns);
    }
    for (var tries = 0; tries < 30; tries++) {
      turns = pick(WAKING_PLAIN)(hour);
      if (turns && isFresh(hour, turns)) return settle(hour, turns);
    }
    return buildScene(hour, 'reality');
  }

  /* The next turn of the conversation: { anchor, text, pause }. Never null.
     sec is the number of seconds past the hour; without it, no marrow script can begin. */
  function nextTurn(hour, kind, sec) {
    if (hour.waking) {
      if (!hour.queue.length) hour.queue = wakingScene(hour, sec === undefined ? 0 : sec);
      return hour.queue.shift();
    }
    if (hour.special && hour.special.set === 'R') {
      if (sec >= 2700) { hour.special = null; hour.cursing = startCursing(hour); hour.queue = []; }   // 45:00
    } else if (hour.special && kind === 'viewer') {
      hour.special = null; hour.marrowDone = true;                                                    // 50:00: over
    }
    var sp = hour.special;
    // Teodor said it, or a rupture: the broadcast has skipped to the derealisation material and stays there
    if (hour.cursing) kind = 'curse';
    else if (sp && (sp.set === 'A' || sp.set === 'R')) kind = 'reality';
    if (hour.queueKind !== kind) {      // phase changed: drop whatever was left of the old scene
      if (!sp) hour.queue = [];         // (a marrow script carries on across the change)
      hour.queueKind = kind;
    }
    // If the page joins after the opening bulletin (Start pressed mid-hour), the stories still count as read,
    // so the rest of the hour can return to them.
    if (kind !== 'general' && !hour.flags.storiesSettled) {
      hour.flags.storiesSettled = true;
      hour.flags.opened = true;
      hour.stories.forEach(function (st) { if (!hour.read[st.id]) hour.read[st.id] = 'a'; });
    }
    if (kind !== 'general' && kind !== 'weather') hour.flags.scienceRead = true;

    if (!hour.queue.length && hour.cursing) hour.queue = curseScene(hour, sec);
    if (!hour.queue.length && !sp && hour.rupture && !hour.rupture.done && sec !== undefined && sec >= hour.rupture.at) {
      hour.rupture.done = true;
      hour.queue = startRupture(hour);
      hour.queueKind = 'reality';
    }
    if (!hour.queue.length) {
      if (!sp && hour.marrow && !hour.marrowDone && sec !== undefined && sec >= hour.marrow.at) {
        if (kind === 'viewer' || sec > 2400) {
          hour.marrowDone = true;       // joined too late in the hour for it
        } else {
          hour.queue = startSpecial(hour, sec);
          if (hour.special.set === 'A') hour.queueKind = 'reality';
        }
      }
      // (not while a marrow script is running, nor in a rupture or a waking hour)
      if (!hour.queue.length && !hour.special && !hour.cursing && sec !== undefined) hour.queue = folioScene(hour, sec) || [];
      var fin = hour.finale;
      if (!hour.queue.length && kind === 'viewer' && fin && fin.left.length && sec !== undefined && sec >= fin.left[0].due) {
        // joined late: skip to the script that belongs to this moment, and start none that cannot finish
        while (fin.left.length > 1 && sec >= fin.left[1].due) fin.left.shift();
        var next = fin.left.shift();
        if (sec <= 3225) hour.queue = lines(hour, next.lines);
      }
      if (!hour.queue.length) hour.queue = hour.special ? specialScene(hour, kind, sec) : buildScene(hour, kind);
    }
    return hour.queue.shift();
  }

  /* ---------- one script per clock hour, the same everywhere ---------- */

  /* Writes out a whole hour in advance: every line with the second it is due. Lines are timed at an
     average reading speed, so every device follows the same timetable whatever its voice. */
  /* Talking over each other. Once the hour turns sour (from 20:00), some lines are cut short by the
     other anchor, who starts before they are finished. More often as the hour goes on, and most of all
     during a marrow script. Decided from the hour's number and the line's place, so it is the same on
     every device; it does not change which lines are written. */
  function cutChance(sec, hour) {
    if (hour.waking) return 0;           // nobody is talked over in a waking hour
    if (hour.cursing) return 30;
    if (hour.special) return 38;
    if (sec < 1200) return 0;
    if (sec < 2100) return 18;
    if (sec < 3000) return 26;
    return 36;
  }
  function lineHash(key, i) {
    var h = (Math.imul(key + 11, 2654435761) ^ Math.imul(i + 3, 40503)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  function writeHour(prev, key) {
    seedRand(key);
    var hour = newHour(prev, key);
    var out = [], sec = TITLES, last = null, reached = 0;
    while (sec < 3300) {
      reached = Math.max(reached, sec);      // a line cut short moves the clock back a little; the phase never goes back
      var t = nextTurn(hour, phaseAt(reached).kind, Math.floor(sec));
      // the line before may be cut off by this one: a different speaker, mid-scene, and long enough to cut
      // (in a shouting match every line is cut, however short)
      if (last && last.anchor !== t.anchor && (last.shout ? last.text.length >= 16 : last.text.length >= 45 && last.pause < 0.75)) {
        var h = lineHash(key, out.length);
        if (last.shout || h % 100 < cutChance(last.at, hour)) {
          last.cut = 0.5 + ((h >>> 8) % 31) / 100;          // heard for half to four fifths of its length
          sec = last.at + 0.5 + last.text.length * 0.068 * last.cut;
        }
      }
      last = { at: sec, anchor: t.anchor, text: t.text, pause: t.pause };
      if (t.shout) last.shout = true;
      out.push(last);
      sec += 0.5 + t.text.length * 0.068 + (t.pause || 0.5);
    }
    hour.queue = [];
    hour.timeline = out;
    return hour;
  }

  /* The script for an hour, by its number (hours counted from a fixed date, in UTC).
     Hours build on the ones before them, so the chain is replayed from the start of the day (00:00 UTC),
     where grudges and everything else begin afresh. Any device arrives at the same result. */
  var written = null;
  function timeline(key) {
    if (written && written.key === key) return written.hour.timeline;
    var first = key - (((key % 24) + 24) % 24);
    var prev = null;
    if (written && written.key === key - 1 && key !== first) {
      prev = written.hour;
    } else {
      for (var i = first; i < key; i++) prev = writeHour(prev, i);
    }
    written = { key: key, hour: writeHour(prev, key) };
    return written.hour.timeline;
  }

  window.KNNScript = {
    timeline: timeline,
    newHour: newHour,
    phaseAt: phaseAt,
    nextTurn: nextTurn,
    PHASES: PHASES
  };
})();
