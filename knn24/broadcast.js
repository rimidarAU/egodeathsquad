/* KNN 24 broadcast clock. Speaks the scripted hour with the browser's voices,
   shows the bumper and plays the track for the last five minutes of each hour.
   Nothing plays until the viewer presses Start (browsers block audio before a click). */
(function () {
  'use strict';

  var BUMPER_AT = 3300;             // 55:00 past the hour
  var RATE = 0.95;

  /* Voices come from the browser, which does not say whether a voice is male or female.
     These lists recognise the common ones by name. */
  var FEMALE_NAMES = /female|samantha|karen|moira|tessa|victoria|fiona|serena|kate|martha|susan|hazel|zira|aria|jenny|sonia|natasha|libby|catherine|allison|ava|nicky|michelle|emma|amy|salli|joanna|google us english/i;
  var MALE_NAMES = /(^|[^e])male|daniel|alex\b|oliver|arthur|gordon|aaron|rishi|david|mark\b|george|guy\b|ryan|william|james|thomas|brian|russell|lee\b|tom\b/i;
  // Margit: a female voice, British or Australian for preference. Teodor: a male voice, American for preference.
  var WANT = {
    a: { names: FEMALE_NAMES, others: MALE_NAMES, langs: ['en-GB', 'en-AU', 'en-IE', 'en-ZA'] },
    b: { names: MALE_NAMES, others: FEMALE_NAMES, langs: ['en-US', 'en-CA'] }
  };
  var NOVELTY_NAMES = /albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|junior|organ|princess|ralph|superstar|trinoids|whisper|wobble|zarvox|fred\b|grandma|grandpa|eddy|flo\b|reed\b|rocko|sandy|shelley/i;   // includes Apple's retro robot voices
  var chosen = null;   // { a: {voice, pitch}, b: {voice, pitch} }, worked out once the voices have loaded

  var state = { started: false, hourKey: null, lines: null, idx: -1, cur: null, nextAt: 0, bumperOn: false, utter: null, spokeAt: 0, spokeFor: 0 };
  window.KNNSpeaking = { a: false, b: false };

  var startBtn = document.getElementById('start');
  var bumper = document.getElementById('bumper');
  var track = document.getElementById('track');
  var hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  function scoreVoice(v, want) {
    var lang = (v.lang || '').replace('_', '-');
    var score = 0;
    if (want.names.test(v.name)) score += 10;                 // sounds like the right sex
    else if (want.others.test(v.name)) score -= 10;           // sounds like the wrong one
    var idx = want.langs.indexOf(lang);
    if (idx >= 0) score += 4 - idx * 0.5;                     // preferred accent
    if (/natural|enhanced|premium|neural/i.test(v.name)) score += 2;   // the better-quality voices
    if (NOVELTY_NAMES.test(v.name)) score -= 25;                        // joke and robot voices
    if (v.localService) score += 0.5;                         // works without the network
    return score;
  }

  /* Picks a voice for each anchor. If the browser has nothing recognisably female or male,
     or only one usable voice, the two are told apart by pitch instead. */
  function chooseVoices() {
    var voices = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang || ''); });
    if (!voices.length) return { a: { voice: null, pitch: 1.25 }, b: { voice: null, pitch: 0.75 } };
    function best(who, avoid) {
      var top = null, topScore = -Infinity;
      voices.forEach(function (v) {
        if (v === avoid && voices.length > 1) return;
        var sc = scoreVoice(v, WANT[who]);
        if (sc > topScore) { top = v; topScore = sc; }
      });
      return { voice: top, matched: topScore >= 10 };
    }
    var a = best('a', null), b = best('b', a.voice);
    return {
      a: { voice: a.voice, pitch: a.matched ? 1.0 : 1.25 },
      b: { voice: b.voice, pitch: b.matched ? (b.voice === a.voice ? 0.75 : 0.95) : 0.75 }
    };
  }

  function voiceFor(anchor) {
    if (!hasSpeech) return { voice: null, pitch: 1 };
    if (!chosen || !chosen[anchor].voice) chosen = chooseVoices();   // voices can arrive late; keep trying until there are some
    return chosen[anchor];
  }

  function speak(anchor, text, pause) {
    if (!hasSpeech) return;
    // the names are written in capitals, but some voices would spell them out
    var u = new SpeechSynthesisUtterance(text.replace(/KNN 24 (N|O)([A-Z]+)/g, function (m, a, b) { return 'KNN 24 ' + a + b.toLowerCase(); }));
    var gap = (pause || 0.6) * 1000;
    var v = voiceFor(anchor);
    if (v.voice) u.voice = v.voice;
    // say which language this is; some phones otherwise read English with a non-English voice, or stay silent
    u.lang = v.voice && v.voice.lang ? v.voice.lang.replace('_', '-') : 'en-US';
    u.pitch = v.pitch;
    u.rate = RATE;
    u.volume = 1;
    u.onstart = function () { window.KNNSpeaking[anchor] = true; };
    u.onend = u.onerror = function () {
      if (u.cutOff) return;              // talked over: the other anchor already has the floor
      window.KNNSpeaking[anchor] = false;
      if (state.utter === u) { state.utter = null; state.spokeAt = 0; }
      state.nextAt = Date.now() + gap;   // the beat before the next line, or the silence after a scene
    };
    state.utter = u;                     // keep hold of it: some browsers drop the end event otherwise
    state.spokeAt = Date.now();
    state.spokeFor = 6000 + text.length * 130;   // generous allowance for this line, for the watchdog
    try { speechSynthesis.resume(); } catch (e) { /* not paused */ }
    speechSynthesis.speak(u);
  }

  /* Speaks the next line if it is time. Called from the clock, and directly from the Start tap:
     phones only allow speech that begins from a tap, and that first tap unlocks the rest. */
  function trySpeak(sec, fromTap) {
    if (!state.started || !hasSpeech) return;
    var busy = speechSynthesis.speaking || speechSynthesis.pending;
    // Talking over: when the line being spoken is marked to be cut off and the next line's moment has come,
    // the other anchor starts at once. The first keeps mouthing for a moment, so both are seen talking.
    var over = state.cur && state.cur.cut && state.lines && state.lines[state.idx];
    if (busy && over && (Date.now() % 3600000) / 1000 >= over.at - 0.1) {
      var cutAnchor = state.cur.anchor;
      if (state.utter) state.utter.cutOff = true;
      state.utter = null;
      state.spokeAt = 0;
      state.nextAt = 0;
      state.cur = null;
      speechSynthesis.cancel();
      setTimeout(function () { if (!state.cur || state.cur.anchor !== cutAnchor) window.KNNSpeaking[cutAnchor] = false; }, 900);
      busy = false;
    }
    if (busy) {
      // watchdog: phones sometimes leave the engine "speaking" for ever, which would silence the hour
      if (state.spokeAt && Date.now() - state.spokeAt > state.spokeFor) {
        speechSynthesis.cancel();
        state.spokeAt = 0;
        state.utter = null;
        window.KNNSpeaking.a = false;
        window.KNNSpeaking.b = false;
        state.nextAt = Date.now() + 300;
      }
      return;
    }
    if (!window.KNNScript.phaseAt(sec)) return;
    if (Date.now() < state.nextAt) return;
    // The hour's script is fixed in advance, each line with its second. Follow that timetable, so that
    // every device is on the same line at the same moment, however fast its voice reads.
    var lines = state.lines, now = (Date.now() % 3600000) / 1000, i = state.idx;
    if (!lines) return;
    if (i < 0 || (lines[i] && lines[i].at < now - 8)) {
      // just joined, or this voice has fallen behind: pick up at the line that is due now
      for (i = Math.max(i, 0); i < lines.length && lines[i].at < now - 1; i++) { /* skip */ }
    }
    state.idx = i;
    var turn = lines[i];
    // ahead of the timetable: wait for the line's moment (but a tap must start speech at once, or phones stay silent)
    if (!turn || (turn.at > now + 1.5 && !fromTap)) return;
    state.idx = i + 1;
    state.cur = turn;
    speak(turn.anchor, turn.text, turn.pause);
  }

  function stopSpeech() {
    if (!hasSpeech) return;
    speechSynthesis.cancel();
    window.KNNSpeaking.a = false;
    window.KNNSpeaking.b = false;
  }

  /* The closing theme, from wherever the clock has got to: a device that wakes up part way through joins it there. */
  var themeAt = 0;
  function playTheme() {
    themeAt = Date.now();
    track.muted = false;
    track.currentTime = Math.max(0, (Date.now() % 3600000) / 1000 - BUMPER_AT);
    var p = track.play();
    if (p && p.catch) p.catch(function () { /* blocked until a tap */ });
  }

  function setBumper(on) {
    if (on === state.bumperOn) return;
    state.bumperOn = on;
    if (bumper) bumper.classList.toggle('show', on);
    if (track) {
      if (on && state.started) {
        playTheme();
      } else {
        track.pause();
      }
    }
  }

  /* VHS wear for the hour: light until 30:00 (about a third), then it climbs steeply, well past what the
     tape could once take, all the way to 55:00. The bumper clears it: standard look (0). */
  function vhsLevel(sec) {
    if (sec >= 3300) return 0;
    if (sec < 1800) return (sec / 1800) * 0.36;
    return 0.36 + Math.pow((sec - 1800) / 1500, 0.85) * 1.44;      // 1.0 by about 40:00, 1.8 at the end
  }

  function applyVhs(sec) {
    var v = vhsLevel(sec);
    document.documentElement.style.setProperty('--vhs', v.toFixed(3));
    var set = document.querySelector('.set');
    if (set) {
      set.classList.toggle('unstable', v >= 0.85);
      set.classList.toggle('rolling', v >= 1.1);
      set.classList.toggle('wrecked', v >= 1.4);     // the last minutes: the whole picture tears
      // sideways warp of the picture: off at first, strong by the end. Desktop only; it is heavy on phones.
      var warpOn = v >= 0.2 && wideScreen();
      set.classList.toggle('warp', warpOn);
      warp.level = warpOn ? Math.min(1.4, (v - 0.2) / 0.8) : 0;
    }
  }

  /* The warp filter is re-seeded several times a second so the tearing moves. */
  var warp = { level: 0 };
  function wideScreen() { return !window.matchMedia || window.matchMedia('(min-width: 881px)').matches; }
  function stirWarp() {
    var disp = document.getElementById('vhs-disp');
    var turb = document.getElementById('vhs-turb');
    if (!disp || !turb) return;
    if (warp.level <= 0) { disp.setAttribute('scale', '0'); return; }
    var spike = Math.random() < 0.12 ? 2.2 : 1;                       // the odd violent tear
    disp.setAttribute('scale', (4 + warp.level * warp.level * 72) * spike);   // gentle at first, violent late
    turb.setAttribute('seed', Math.floor(Math.random() * 999));
    turb.setAttribute('baseFrequency', '0.0015 ' + (0.2 + Math.random() * 0.5 + warp.level * 0.4).toFixed(3));
  }

  /* Hard stop at the top of the hour, on its own timer, so the track never runs past :59:59. */
  function forceEndOfBumper() {
    state.bumperOn = false;
    if (bumper) bumper.classList.remove('show');
    if (track) {
      track.pause();
      track.currentTime = 0;
    }
  }

  function scheduleTopOfHour() {
    var d = new Date();
    var ms = 3600000 - (d.getTime() % 3600000);
    setTimeout(function () {
      forceEndOfBumper();
      scheduleTopOfHour();
    }, ms + 20);   // a moment past the hour, so the time has rolled over
  }

  /* Ominous hum: silent until 30:00, then it swells, sours and wobbles until the bumper.
     Synthesised in the browser; created on Start because audio needs a click. */
  var HUM_FROM = 1800;
  var HUM_WEIGHT = 2;               // twice the weight it first had
  var hum = null;

  function initHum() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || hum) return;
    var ctx = new AC();
    var master = ctx.createGain();
    master.gain.value = 0;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 160;
    var voices = [['sine', 55], ['sine', 55.6], ['triangle', 110.9], ['sawtooth', 82.9]];
    var oscs = voices.map(function (v) {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = v[0];
      o.frequency.value = v[1];
      g.gain.value = v[0] === 'sawtooth' ? 0.18 : 0.4;
      o.connect(g);
      g.connect(filter);
      o.start();
      return o;
    });
    var lfo = ctx.createOscillator();
    var lfoGain = ctx.createGain();
    lfo.frequency.value = 0.15;
    lfoGain.gain.value = 0;
    lfo.connect(lfoGain);
    lfoGain.connect(master.gain);
    lfo.start();
    filter.connect(master);
    master.connect(ctx.destination);
    hum = { ctx: ctx, master: master, filter: filter, oscs: oscs, lfo: lfo, lfoGain: lfoGain, level: 0 };
  }

  function humLevel(sec) {
    return sec >= HUM_FROM && sec < BUMPER_AT ? (sec - HUM_FROM) / (BUMPER_AT - HUM_FROM) : 0;
  }

  function applyHum(sec) {
    if (!hum) return;
    var level = state.started ? humLevel(sec) : 0;
    var now = hum.ctx.currentTime;
    hum.level = level;
    hum.master.gain.setTargetAtTime(Math.pow(level, 1.5) * 0.18 * HUM_WEIGHT, now, 0.8);           // from nothing, slowly louder
    hum.filter.frequency.setTargetAtTime(160 + level * 520, now, 1);                  // rougher
    hum.lfo.frequency.setTargetAtTime(0.15 + level * 3, now, 1);                      // faster wobble
    hum.lfoGain.gain.setTargetAtTime(level * 0.05 * HUM_WEIGHT, now, 1);
    hum.oscs[1].frequency.setTargetAtTime(55.6 + level * 2.5, now, 1);                // wider beating
    hum.oscs[3].frequency.setTargetAtTime(82.9 - level * 4, now, 1);                  // sours
  }

  /* The broadcast runs on one clock for everybody: minutes and seconds of the hour in UTC, and the
     number of the hour counted from a fixed date. Every device, in any time zone, is therefore in the
     same hour, at the same second of it, and gets the same script. */
  function hourKey(d) { return Math.floor(d.getTime() / 3600000); }
  function secOfHour(d) { return Math.floor((d.getTime() % 3600000) / 1000); }

  /* the opening titles: the first 1:56 of every hour. A page that loads this file without intro.js gets it from here. */
  var intro = null, home = document.currentScript ? document.currentScript.src.replace(/[^/]*$/, '') : '';
  function addIntro() {
    var picture = document.querySelector('.set');
    if (!intro && window.KNNIntro && picture) intro = window.KNNIntro.attach({ set: picture, channel: 'news', track: home + 'titles.mp3', begin: tick });
  }
  addIntro();
  if (!intro) {
    var more = document.createElement('script');
    more.src = home + 'intro.js';
    more.onload = function () { addIntro(); if (intro && state.started) intro.start(); };
    document.body.appendChild(more);
  }

  function tick() {
    var d = new Date();
    var sec = secOfHour(d);

    var key = hourKey(d);
    if (key !== state.hourKey) {
      state.hourKey = key;
      state.lines = window.KNNScript.timeline ? window.KNNScript.timeline(key) : null;
      state.idx = -1;
    }

    applyVhs(sec);
    applyHum(sec);

    var inBumper = sec >= BUMPER_AT;
    setBumper(inBumper);
    // safety: the track may only play inside the bumper window
    if (!inBumper && track && !track.paused) forceEndOfBumper();
    if (inBumper) {
      stopSpeech();
      // stopped by a phone call or the like: take it up again (but not in the last seconds, where it may have finished)
      if (state.started && track && track.paused && !track.ended && sec < 3595 && Date.now() - themeAt > 5000) playTheme();
      if (intro) intro.update(sec);               // the titles are made ready behind the closing card
      return;
    }
    if (intro && intro.update(sec)) return;       // the script begins when the titles are over
    trySpeak(sec);
  }

  if (startBtn) {
    startBtn.addEventListener('click', function () {
      state.started = true;
      initHum();
      if (intro) intro.start();
      var d = new Date();
      var sec = secOfHour(d);
      if (track && sec >= BUMPER_AT) {
        // pressed during the bumper: start the track at the matching point
        state.bumperOn = true;
        if (bumper) bumper.classList.add('show');
        playTheme();
      } else if (track) {
        // unlock audio for later: play it silenced and pause at once, so the music is never heard on Start
        track.muted = true;
        var p = track.play();
        track.pause();
        if (p && p.then) p.then(function () { if (!state.bumperOn) { track.pause(); track.currentTime = 0; track.muted = false; } }, function () { if (!state.bumperOn) track.muted = false; });   // unless the bumper has begun meanwhile
      }
      if (hasSpeech) {
        speechSynthesis.getVoices();
        chosen = null;
        if (sec >= BUMPER_AT || (intro && sec < intro.end)) {
          // nothing to say during the bumper or the titles, but speech must still be unlocked by this tap for later
          try { speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) { /* ignore */ }
        } else {
          trySpeak(sec, true);         // the first line starts inside the tap itself
        }
      }
      startBtn.classList.add('done');
    });
  }

  if (hasSpeech && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', function () { chosen = null; });

  // phones pause speech when the page is hidden; pick it up again when it comes back
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    if (hasSpeech) { try { speechSynthesis.resume(); } catch (e) { /* ignore */ } }
    if (hum && hum.ctx.state !== 'running' && hum.ctx.resume) hum.ctx.resume();      // the hum stops with the page on some phones
  });

  tick();
  setInterval(tick, 500);
  setInterval(stirWarp, 140);
  scheduleTopOfHour();
})();
