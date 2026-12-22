/* KNN Opinion: the channel clock. Reads a briefing every three minutes with the browser's voice and stands by
   in between. Like KNN 24 it runs on one clock for everybody (seconds of the UTC hour), and shows a holding
   card with the track for the last five minutes. Nothing sounds until the viewer presses Start. */
(function () {
  'use strict';

  var B = window.KNNBriefings, BUMPER_AT = 3300, RATE = 0.95;
  function el(id) { return document.getElementById(id); }
  var set = el('set'), track = el('track'), bumper = el('bumper'), startBtn = el('start');
  var hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var started = false;
  var utter = null, spokeAt = 0, spokeFor = 0;     // the line being spoken, and when to give up on it
  var spoken = null;                               // the last line handed to the voice
  var bumperOn = false, pipsFor = null, transcriptFor = null, warpUntil = 0, wasBriefing = null;

  function setText(node, text) { if (node && node.textContent !== text) node.textContent = text; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- voice: a natural English one, Australian or British for preference ---------- */
  var NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred\b|grandma|grandpa|eddy|flo\b|reed\b|rocko|sandy|shelley/i;
  var LANGS = ['en-AU', 'en-GB', 'en-NZ', 'en-IE', 'en-US'];
  function pickVoice() {
    var best = null, top = -Infinity;
    speechSynthesis.getVoices().forEach(function (v) {
      if (!/^en/i.test(v.lang || '')) return;
      var i = LANGS.indexOf(v.lang.replace('_', '-'));
      var score = (i >= 0 ? 5 - i : 0) + (/natural|enhanced|premium|neural/i.test(v.name) ? 6 : 0) +
        (v.localService ? 0.5 : 0) - (NOVELTY.test(v.name) ? 50 : 0);
      if (score > top) { best = v; top = score; }
    });
    return best;
  }

  function speak(text) {
    var u = new SpeechSynthesisUtterance(text), v = pickVoice();
    if (v) u.voice = v;
    u.lang = v ? v.lang.replace('_', '-') : 'en-AU';
    u.rate = RATE;
    u.onend = u.onerror = function () { if (utter === u) utter = null; };
    utter = u;                                     // keep hold of it: some browsers drop the end event otherwise
    spokeAt = Date.now();
    spokeFor = 6000 + text.length * 130;
    try { speechSynthesis.resume(); } catch (e) { /* not paused */ }
    speechSynthesis.speak(u);
  }
  function hush() { utter = null; if (hasSpeech) speechSynthesis.cancel(); }

  /* ---------- three pips before each briefing ---------- */
  var audio = null;
  function pip(delay, freq, len) {
    var t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.01);
    g.gain.setValueAtTime(0.06, t + len);
    g.gain.linearRampToValueAtTime(0, t + len + 0.03);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  function pips() {
    if (!audio) return;
    if (audio.resume) audio.resume();
    pip(0, 880, 0.1); pip(1, 880, 0.1); pip(2, 1175, 0.35);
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
      note.append('Satire. The story is real; the opinion is the host\u2019s. Source: ', sourceLink(b.source));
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
    s.src = 'hour.js?t=' + Math.floor(Date.now() / 300000);
    s.onload = s.onerror = function () { s.remove(); };
    document.body.appendChild(s);
  }
  function markTranscript(b, line) {
    var ps = el('brief-text').children;
    for (var i = 0; i < b.lines.length; i++) ps[i].classList.toggle('now', !!line && b.lines[i] === line);
  }

  var rows = el('status-rows').rows, page = -1;
  function showStatus() {
    var p = Math.floor(Date.now() / 10000) % (B.status.length / 4);
    if (p === page) return;
    page = p;
    for (var i = 0; i < 4; i++) {
      rows[i].cells[0].textContent = B.status[p * 4 + i][0];
      rows[i].cells[1].textContent = B.status[p * 4 + i][1];
    }
  }

  function lineAt(b, sec) {
    for (var i = b.lines.length - 1; i >= 0; i--) if (sec >= b.lines[i].at) return b.lines[i];
    return null;
  }

  /* ---------- the clock ---------- */
  function now() {
    var ms = Date.now(), sec = (ms % 3600000) / 1000, hour = Math.floor(ms / 3600000);
    var slot = Math.floor(sec / B.every), b = slot < B.perHour ? B.briefing(hour, slot) : null;
    return { sec: sec, hour: hour, slot: slot, b: b, live: !!b && sec < b.end };
  }
  function untilNext(n) { return n.slot + 1 < B.perHour ? (n.slot + 1) * B.every - n.sec : 3600 - n.sec; }

  function tick() {
    var n = now(), d = new Date();
    setText(el('clock'), pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()));
    document.documentElement.style.setProperty('--vhs', wear(n.sec).toFixed(3));
    showStatus();

    var holding = n.sec >= BUMPER_AT;
    if (holding && !bumperOn) hush();
    showBumper(holding, n.sec);

    // a voice that never reports finishing would silence the channel
    if (utter && Date.now() - spokeAt > spokeFor) hush();

    var line = n.live ? lineAt(n.b, n.sec) : null;
    if (n.live && pipsFor !== n.b.start + n.hour * 3600) {
      pipsFor = n.b.start + n.hour * 3600;
      if (started && n.sec - n.b.start < 1.5) pips();
    }
    // a line is only begun near its own moment, so every device stays together
    if (started && hasSpeech && line && line !== spoken && !utter && n.sec - line.at < 8) {
      spoken = line;
      speak(line.text);
    }
    // a slow voice may still be reading the previous line: caption what is being heard
    if (utter && spoken && n.b && n.b.lines.indexOf(spoken) >= 0) line = spoken;

    var briefing = n.live || (!!utter && !!line);
    if (wasBriefing !== null && wasBriefing !== briefing) warpUntil = Date.now() + 900;
    wasBriefing = briefing;

    showStories(n.hour);
    var source = briefing && n.b ? n.b.source : null;
    el('satire').hidden = !source;
    if (source) setText(el('satire'), 'Satire \u00b7 Real story: ' + source.outlet);
    if (n.b) { showTranscript(n.b); markTranscript(n.b, line); }
    var next = Math.ceil(untilNext(n));
    setText(el('air'), briefing ? 'Briefing' : 'Standing by');
    setText(el('osd'), briefing ? '▶ PLAY' : '■ STANDBY');
    setText(el('tag'), briefing ? n.b.title : 'Opening soon');
    setText(el('next-label'), briefing ? 'Briefing' : 'Next briefing');
    setText(el('next-time'), briefing ? 'NOW' : pad(Math.floor(next / 60)) + ':' + pad(next % 60));
    setText(el('caption'), line ? line.text : briefing ? 'Stand by for a briefing' :
      B.notices[Math.floor(Date.now() / 12000) % B.notices.length]);
    var talking = !!utter || (!!line && (!started || !hasSpeech));
    set.classList.toggle('speaking', talking);
    if (window.KNNStandIn) window.KNNStandIn.lamp(talking);
  }

  function welcome(n) {
    var s = untilNext(n), when = s < 20 ? 'in a moment' : s < 90 ? 'in about a minute' : s < 150 ? 'in about two minutes' :
      s < 210 ? 'in about three minutes' : 'at the top of the hour';
    return 'You are through to KNN Opinion. We are not open yet. The next briefing is ' + when + '.';
  }

  startBtn.addEventListener('click', function () {
    started = true;
    startBtn.classList.add('done');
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
      if (hasSpeech) {
        // phones only allow speech that begins inside a tap, so something is always said here
        spoken = n.live ? lineAt(n.b, n.sec) : null;
        speak(spoken ? spoken.text : n.live ? 'You are through to KNN Opinion.' : welcome(n));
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
