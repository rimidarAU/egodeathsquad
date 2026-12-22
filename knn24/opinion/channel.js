/* KNN 24 Opinion: the channel clock. Reads a briefing every three minutes with the browser's voice, and the host
   goes back to its book in between, looking up now and then to remark on something. Like KNN 24 it runs on one clock for everybody (seconds of the UTC hour), and shows a holding
   card with the track for the last five minutes. The hour opens with the titles (../intro.js), in place of the
   first briefing, so the first is read at three minutes past. Nothing sounds until the viewer presses Start. */
(function () {
  'use strict';

  var CHANNEL = window.KNNChannel || { name: 'KNN 24 Opinion', base: '' };
  var B = window.KNNBriefings, BUMPER_AT = 3300, RATE = 0.95;
  function el(id) { return document.getElementById(id); }
  var set = el('set'), track = el('track'), bumper = el('bumper'), startBtn = el('start');
  var hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var intro = window.KNNIntro ? window.KNNIntro.attach({ set: set, channel: 'opinion', track: '../titles.mp3' }) : null;
  var started = false;
  var utter = null, spokeAt = 0, spokeFor = 0;     // the line being spoken, and when to give up on it
  var spoken = null, from = null;                  // the last line handed to the voice, and what it belongs to
  var shown = null;                                // the last line captioned
  var rung = null, rungAt = 0;                      // the last line the bell was rung for
  var gladUntil = 0, spoke = null;                 // pleased for a moment after certain lines
  var bumperOn = false, chimeFor = null, transcriptFor = null, warpUntil = 0, wasBriefing = null, warpStyle = 'warp-soft';

  function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- voice ----------
     The browser's voices are all there is, so the host asks for one the news desk is unlikely to be using, and the
     rest is delivery: news is read level, opinions a little lighter, and the last line is given room.
     The host speaks a little low: a man's voice where there is a choice within an accent, and any other voice deepened. */
  var NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred\b|grandma|grandpa|eddy|flo\b|reed\b|rocko|sandy|shelley/i;
  var LANGS = ['en-IE', 'en-NZ', 'en-ZA', 'en-AU', 'en-GB', 'en-CA', 'en-US'];
  var NEWS_DESK = /karen|daniel|google uk english/i;      // the voices Margit and Teodor most often get
  var LOW = /\b(male|connor|mitchell|luke|william|lee|gordon|ryan|thomas|oliver|arthur|liam|david|mark|guy|aaron|tom|evan|nathan|james)\b/i;
  function pickVoice() {
    var best = null, top = -Infinity;
    speechSynthesis.getVoices().forEach(function (v) {
      if (!/^en/i.test(v.lang || '')) return;
      var i = LANGS.indexOf(v.lang.replace('_', '-'));
      var score = (i >= 0 ? 7 - i : 0) - (NEWS_DESK.test(v.name) ? 4 : 0) + (/natural|enhanced|premium|neural/i.test(v.name) ? 6 : 0) +
        (v.localService ? 0.3 : 0) + (LOW.test(v.name) ? 0.6 : 0) - (NOVELTY.test(v.name) ? 50 : 0);
      if (score > top) { best = v; top = score; }
    });
    return best;
  }

  function delivery(line, b) {
    if (!b) return { rate: RATE, pitch: 1 };
    var i = b.lines.indexOf(line);
    if (line.cue === 'cross') return { rate: 1.04, pitch: 1.12 };                // out of patience
    if (b.devotion) return { rate: 0.86, pitch: b.devotion === 'fall' && i < 2 ? 0.92 : 0.98 };   // hushed
    if (b.source && i === 0) return { rate: 0.98, pitch: 0.98 };                 // the report, straight
    if (i === b.lines.length - 1) return { rate: 0.89, pitch: 0.97 };            // the last word, unhurried
    return { rate: line.text.length < 45 ? 0.9 : RATE, pitch: i % 2 ? 1.04 : 1.01 };
  }

  function speak(text, how) {
    var u = new SpeechSynthesisUtterance(text), v = pickVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang.replace('_', '-') : 'en-AU';
    u.rate = how.rate;
    u.pitch = how.pitch * (v && LOW.test(v.name) ? 0.95 : 0.84);
    u.onboundary = function () { if (window.KNNHost) window.KNNHost.word(); };
    u.onend = u.onerror = function () { if (utter === u) utter = null; };
    utter = u;                                     // keep hold of it: some browsers drop the end event otherwise
    spokeAt = Date.now();
    spokeFor = 6000 + text.length * 130;
    try { speechSynthesis.resume(); } catch (e) { /* not paused */ }
    speechSynthesis.speak(u);
  }
  function hush() { utter = null; if (hasSpeech) speechSynthesis.cancel(); }

  /* ---------- a page turned, then two soft notes, before each briefing ---------- */
  var audio = null;
  function note(delay, freq, len) {
    var t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  function pageTurn() {
    var len = 0.45, rate = audio.sampleRate, buf = audio.createBuffer(1, Math.floor(rate * len), rate), d = buf.getChannelData(0);
    for (var i = 0; i < d.length; i++) {
      var x = i / d.length;                        // a swish with a flick at the end
      d[i] = (Math.random() * 2 - 1) * (Math.pow(Math.sin(Math.PI * x), 2) * 0.6 + (x > 0.8 ? Math.exp(-(x - 0.8) * 40) : 0));
    }
    var src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    src.buffer = buf;
    f.type = 'bandpass';
    f.frequency.value = 2600;
    f.Q.value = 0.7;
    g.gain.value = 0.12;
    src.connect(f);
    f.connect(g);
    g.connect(audio.destination);
    src.start();
  }
  function chime(b) {
    if (!audio) return;
    if (audio.resume) audio.resume();
    if (b.devotion) {                               // a low chord to open the service, and another to close it
      if (b.devotion === 'fall' || b.devotion === 'amen') [147, 220, 293.7].forEach(function (f, i) { note(i * 0.12, f, 3); });
      return;
    }
    pageTurn();
    note(1.2, 392, 1.6);
    note(2.1, 523.25, 2);
  }

  /* ---------- the bell on the desk: rung once, by hand, on a change of mind ---------- */
  function ringBell(line) {
    rung = line;
    rungAt = Date.now();
    gladUntil = rungAt + 1500;
    if (window.KNNHost) window.KNNHost.bell();
    if (!started || !audio) return;
    if (audio.resume) audio.resume();
    note(0.25, 2093, 1.8);
    note(0.25, 4310, 0.9);
    note(0.25, 6270, 0.4);
  }
  function bellDue(b, sec) {
    return b.lines.filter(function (l) { return l.ring !== undefined && sec >= l.ring && sec < l.ring + 6; })[0] || null;
  }

  /* ---------- holding card ---------- */
  function showBumper(on, sec) {
    if (on === bumperOn) return;
    bumperOn = on;
    bumper.classList.toggle('show', on);
    bumper.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on && started) playTrack(sec); else track.pause();
  }
  function playTrack(sec) {
    track.muted = false;
    track.currentTime = Math.max(0, sec - BUMPER_AT);
    var p = track.play();
    if (p && p.catch) p.catch(function () { /* blocked until a tap */ });
  }

  /* ---------- the picture ---------- */
  function wear(sec) { return sec >= BUMPER_AT ? 0 : 0.08 + sec / BUMPER_AT * 0.34; }   // lighter than the news tape
  function stir() {
    var on = !reduced && Date.now() < warpUntil && window.matchMedia('(min-width: 881px)').matches;
    set.classList.toggle('warp', on);
    set.classList.toggle('warp-hard', on && warpStyle === 'warp-hard');
    set.classList.toggle('warp-soft', on && warpStyle === 'warp-soft');
    if (!on) return;
    el('vhs-disp').setAttribute('scale', 20 + Math.random() * 60);
    el('vhs-turb').setAttribute('seed', Math.floor(Math.random() * 999));
  }

  function showTranscript(b) {
    if (transcriptFor === b.key) return;
    transcriptFor = b.key;
    setText(el('brief-title'), b.title);
    var box = el('brief-text');
    box.textContent = '';
    b.lines.forEach(function (line) {
      var p = document.createElement('p');
      p.textContent = line.text;
      box.appendChild(p);
    });
    if (b.source) {
      var note = document.createElement('p');
      note.className = 'source';
      note.append(b.source.idea ? 'Satire. The idea is real; the opinion is the host\u2019s. Source: ' : 'Satire. The story is real; the opinion is the host\u2019s. Source: ', sourceLink(b.source));
      box.appendChild(note);
    }
  }
  function sourceLink(source) {
    var a = document.createElement('a');
    a.href = source.link;
    a.rel = 'noopener noreferrer';
    a.textContent = source.outlet + ', ' + source.title;
    return a;
  }

  /* the stories in this hour's programme, listed under the briefing */
  var listed = null;
  function showStories(hour) {
    var fresh = B.news(hour), key = fresh.map(function (s) { return s.source.link; }).join(' ');
    if (key === listed) return;
    listed = key;
    el('stories').hidden = !fresh.length;
    el('story-list').textContent = '';
    fresh.forEach(function (s) {
      var li = document.createElement('li');
      li.appendChild(sourceLink(s.source));
      el('story-list').appendChild(li);
    });
  }

  /* looks for a new hour's script every five minutes, so a page left open keeps up */
  function refreshNews() {
    var s = document.createElement('script');
    s.src = CHANNEL.base + 'hour.js?t=' + Math.floor(Date.now() / 300000);
    s.onload = s.onerror = function () { s.remove(); };
    document.body.appendChild(s);
  }
  function markTranscript(b, line) {
    var ps = el('brief-text').children;
    for (var i = 0; i < b.lines.length; i++) ps[i].classList.toggle('now', !!line && b.lines[i] === line);
  }

  function lineAt(b, sec) {
    for (var i = b.lines.length - 1; i >= 0; i--) if (sec >= b.lines[i].at) return b.lines[i];
    return null;
  }

  /* ---------- the clock ---------- */
  function now() {
    var ms = Date.now(), sec = (ms % 3600000) / 1000, hour = Math.floor(ms / 3600000);
    var slot = Math.floor(sec / B.every), b = sec >= B.devoted ? B.devotion(hour, sec) : (slot > 0 || !intro) && slot < B.perHour ? B.briefing(hour, slot) : null;
    var live = !!b && sec < b.end;
    return { sec: sec, hour: hour, slot: slot, b: b, live: live, on: live ? b : B.remark(hour, sec) };   // on: whatever is being said
  }
  function untilNext(n) { return n.slot + 1 < B.perHour ? (n.slot + 1) * B.every - n.sec : 3600 + (intro ? B.every : 0) - n.sec; }

  function tick() {
    var n = now(), d = new Date();
    setText(el('clock'), pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()));
    document.documentElement.style.setProperty('--vhs', wear(n.sec).toFixed(3));

    var holding = n.sec >= BUMPER_AT;
    if (holding && !bumperOn) hush();
    showBumper(holding, n.sec);
    if (intro) intro.update(n.sec);

    // a voice that never reports finishing would silence the channel
    if (utter && Date.now() - spokeAt > spokeFor) hush();

    var on = n.on, line = on ? lineAt(on, n.sec) : null;
    if (n.live && chimeFor !== n.b.start + n.hour * 3600) {
      chimeFor = n.b.start + n.hour * 3600;
      if (started && n.sec - n.b.start < 1.5) chime(n.b);
    }
    // the bell waits for the sentence it interrupts, and the next line waits for the bell
    var due = on ? bellDue(on, n.sec) : null;
    if (due && due !== rung && !utter) ringBell(due);
    if (line && line === due && line !== spoken && (rung !== line || Date.now() - rungAt < 1400)) line = on.lines[on.lines.indexOf(line) - 1];
    // a line is only begun near its own moment, so every device stays together
    if (started && hasSpeech && line && line !== spoken && !utter && n.sec - line.at < 8) {
      spoken = line;
      from = on;
      speak(line.text, delivery(line, on));
    }
    // a slow voice may still be reading the previous line: caption what is being heard
    if (utter && spoken && from) { line = spoken; on = from; }

    var service = n.sec >= B.devoted && !holding;
    set.classList.toggle('service', service);
    set.classList.toggle('cross', service && !!line && line.cue === 'cross');
    var briefing = service || (!!on && on === n.b);     // one unbroken piece, so the picture does not tear between verses
    if (wasBriefing !== null && wasBriefing !== briefing) { warpUntil = Date.now() + 900; warpStyle = Math.random() < 0.5 ? 'warp-hard' : 'warp-soft'; }
    wasBriefing = briefing;

    showStories(n.hour);
    var source = briefing && n.b ? n.b.source : null;
    el('satire').hidden = !source;
    if (source) setText(el('satire'), source.idea ? 'Satire \u00b7 Real idea' : 'Satire \u00b7 Real story: ' + source.outlet);
    if (n.b) { showTranscript(n.b); markTranscript(n.b, line); }
    var next = Math.ceil(untilNext(n));
    setText(el('tag'), on ? on.title : CHANNEL.name);
    setText(el('next-label'), briefing ? 'On now' : 'Next briefing');
    setText(el('next-time'), briefing ? 'LIVE' : pad(Math.floor(next / 60)) + ':' + pad(next % 60));
    setText(el('caption'), line ? line.text : service ? 'The host is looking at you' : briefing ? 'Stand by for a briefing' :
      B.notices[Math.floor(Date.now() / 12000) % B.notices.length]);
    var ringing = Date.now() - rungAt < 1400;         // nobody talks over the bell
    var talking = !!utter || (!!line && !ringing && (!started || !hasSpeech));
    set.classList.toggle('speaking', talking);
    if (window.KNNHost) {
      if (line && line !== shown) window.KNNHost.line();
      if (talking) spoke = line;
      else if (spoke) {                              // a line has just finished
        if (spoke.cue === 'glad') gladUntil = Date.now() + 2600;
        spoke = null;
      }
      window.KNNHost.mood(!talking && Date.now() < gladUntil ? 'glad' : line && line.cue !== 'glad' ? line.cue : null);
      window.KNNHost.set(talking, briefing, untilNext(n) < 4);
    }
    shown = line;
  }

  function welcome(n) {
    var s = untilNext(n), when = s < 20 ? 'in a moment' : s < 90 ? 'in about a minute' : s < 150 ? 'in about two minutes' :
      s < 210 ? 'in about three minutes' : 'just after the hour';
    return 'You are through to ' + CHANNEL.name + '. The next briefing is ' + when + '.';
  }

  startBtn.addEventListener('click', function () {
    started = true;
    startBtn.classList.add('done');
    if (intro) intro.start();
    var AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { audio = new AC(); if (audio.resume) audio.resume(); }
    var n = now();
    if (n.sec >= BUMPER_AT) {
      playTrack(n.sec);
      if (hasSpeech) speechSynthesis.speak(new SpeechSynthesisUtterance(''));   // unlocks the voice for later
    } else {
      // unlock the track for later: start it muted and stop at once
      track.muted = true;
      var p = track.play();
      track.pause();
      if (p && p.catch) p.catch(function () { /* expected: it was stopped */ });
      if (hasSpeech && intro && n.sec < intro.end) speechSynthesis.speak(new SpeechSynthesisUtterance(''));   // the titles are playing: nothing is said, but the voice is unlocked
      else if (hasSpeech) {
        // phones only allow speech that begins inside a tap, so something is always said here
        spoken = n.on ? lineAt(n.on, n.sec) : null;
        from = spoken && n.on;
        rung = spoken;
        speak(spoken ? spoken.text : n.live ? 'You are through to ' + CHANNEL.name + '.' : welcome(n), delivery(spoken, from));
      }
    }
    tick();
  });

  if (hasSpeech) speechSynthesis.getVoices();      // asks the browser to load them
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && hasSpeech) { try { speechSynthesis.resume(); } catch (e) { /* ignore */ } }
  });

  // the ticker needs a second copy of its items to loop without a gap
  var group = el('ticker').firstElementChild, copy = group.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  el('ticker').appendChild(copy);

  tick();
  setInterval(tick, 250);
  setInterval(stir, 140);
  setInterval(refreshNews, 300000);
})();
