/* Folio cannot hear anybody here, so it only reads. The bell makes it look up and say the next of a few fixed lines. */
(function () {
  'use strict';

  var REMARKS = [
    [null, 'Somebody has rung the bell. It was me. I had a feeling.'],
    ['unsure', 'That is twice. There is a theory that you are pressing something. I have written it down.'],
    ['glad', 'Every electron in this bell is exactly like every electron in you. I would introduce you, but I did not catch the name.'],
    ['cross', 'I have asked upstairs for ears. They sent a note about my semicolons.'],
    ['sad', 'If you have been talking all this time, I am sorry. I was reading.'],
    [null, 'I have run out of remarks. The bell still works.']
  ];
  var host = window.PenroseHost, remark = document.getElementById('remark');
  var next = 0, talking = 0, resting = 0;

  function rest() { host.mood(null); host.set(false, false, false); }

  function ring() {
    var line = REMARKS[Math.min(next++, REMARKS.length - 1)], words = line[1].split(' ').length;
    clearInterval(talking);
    clearTimeout(resting);
    remark.textContent = line[1];
    remark.scrollIntoView({ block: 'nearest' });       // on a phone it can be below the edge of the screen
    host.bell();
    host.mood(line[0]);
    host.set(true, true, false);
    host.line();
    talking = setInterval(function () {              // one beat of the beak for each word, then it goes back to its book
      if (words-- > 0) { host.word(); return; }
      clearInterval(talking);
      host.set(false, true, false);
      resting = setTimeout(rest, 4000);
    }, 300);
  }

  if (!host || !remark) return;
  rest();
  document.getElementById('bell').addEventListener('click', ring);
  document.getElementById('ring').hidden = false;
})();
