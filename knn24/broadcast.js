/* KNN 24 broadcast clock. Speaks the scripted hour with the browser's voices,
   shows the bumper and plays the track for the last five minutes of each hour.
   Nothing plays until the viewer presses Start (browsers block audio before a click). */
(function () {
  'use strict';

  var BUMPER_AT = 3300;             // 55:00 past the hour
  var PITCH = { a: 0.8, b: 1.3 };   // two distinct voices even on one system voice
  var RATE = 0.95;

  var state = { started: false, hourKey: null, hour: null, turn: 0, nextAt: 0, talking: false, current: null, bumperOn: false };
  window.KNNSpeaking = { a: false, b: false };

  var startBtn = document.getElementById('start');
  var bumper = document.getElementById('bumper');
  var track = document.getElementById('track');
  var hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var AudioCtor = window.AudioContext || window.webkitAudioContext;
  // the page's own synthesiser (voice.js) is used when it can be; the browser's voices are the fallback
  var hasSynth = !!(window.KNNVoice && AudioCtor);
  var canSpeak = hasSynth || hasSpeech;
  var audio = null;
  function getAudio() {
    if (!audio && AudioCtor) audio = new AudioCtor();
    if (audio && audio.state === 'suspended' && audio.resume) audio.resume();
    return audio;
  }

  /* Speaks a line with the built-in synthesiser. Returns false if it could not, so the caller can fall back. */
  function speakSynth(anchor, text, gap) {
    try {
      var ctx = getAudio();
      var samples = window.KNNVoice.render(text, anchor);
      var buffer = ctx.createBuffer(1, samples.length, window.KNNVoice.SR);
      buffer.getChannelData(0).set(samples);
      var src = ctx.createBufferSource();
      var level = ctx.createGain();
      level.gain.value = 0.9;
      src.buffer = buffer;
      src.connect(level);
      level.connect(ctx.destination);
      state.talking = true;
      state.current = src;
      window.KNNSpeaking[anchor] = true;
      src.onended = function () {
        window.KNNSpeaking[anchor] = false;
        if (state.current === src) { state.current = null; state.talking = false; }
        state.nextAt = Date.now() + gap;
      };
      src.start();
      return true;
    } catch (e) {
      state.talking = false;
      state.current = null;
      window.KNNSpeaking[anchor] = false;
      hasSynth = false;                 // do not keep trying a synthesiser that cannot run here
      return false;
    }
  }

  function voiceFor(anchor) {
    if (!hasSpeech) return null;
    var voices = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    if (!voices.length) return null;
    return anchor === 'a' ? voices[0] : voices[voices.length > 1 ? 1 : 0];
  }

  function speak(anchor, text, pause) {
    var gap = (pause || 0.6) * 1000;
    if (hasSynth && speakSynth(anchor, text, gap)) return;
    if (!hasSpeech) return;
    var u = new SpeechSynthesisUtterance(text);
    var v = voiceFor(anchor);
    if (v) u.voice = v;
    u.pitch = PITCH[anchor];
    u.rate = RATE;
    u.onstart = function () { window.KNNSpeaking[anchor] = true; };
    u.onend = u.onerror = function () {
      window.KNNSpeaking[anchor] = false;
      state.nextAt = Date.now() + gap;   // the beat before the next line, or the silence after a scene
    };
    speechSynthesis.speak(u);
  }

  function stopSpeech() {
    if (state.current) {
      var src = state.current;
      state.current = null;
      state.talking = false;
      try { src.stop(); } catch (e) { /* already stopped */ }
    }
    if (!hasSpeech) return;
    speechSynthesis.cancel();
    window.KNNSpeaking.a = false;
    window.KNNSpeaking.b = false;
  }

  function setBumper(on) {
    if (on === state.bumperOn) return;
    state.bumperOn = on;
    if (bumper) bumper.classList.toggle('show', on);
    if (track) {
      if (on && state.started) {
        track.currentTime = 0;
        var p = track.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        track.pause();
      }
    }
  }

  /* VHS wear for the hour: 0 at the top, about 0.6 by 50:00, climbing to 1 by 55:00.
     The bumper keeps the standard look (0), so wear does not apply to it. */
  function vhsLevel(sec) {
    if (sec >= 3300) return 0;
    if (sec < 3000) return (sec / 3000) * 0.6;
    return 0.6 + ((sec - 3000) / 300) * 0.4;
  }

  function applyVhs(sec) {
    var v = vhsLevel(sec);
    document.documentElement.style.setProperty('--vhs', v.toFixed(3));
    var set = document.querySelector('.set');
    if (set) {
      set.classList.toggle('unstable', v >= 0.85);
      set.classList.toggle('rolling', v >= 0.93);
      // sideways warp of the picture: off at first, strong by the end. Desktop only; it is heavy on phones.
      var warpOn = v >= 0.2 && wideScreen();
      set.classList.toggle('warp', warpOn);
      warp.level = warpOn ? (v - 0.2) / 0.8 : 0;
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
    var ms = (60 - d.getMinutes()) * 60000 - d.getSeconds() * 1000 - d.getMilliseconds();
    setTimeout(function () {
      forceEndOfBumper();
      scheduleTopOfHour();
    }, ms + 20);   // a moment past the hour, so the time has rolled over
  }

  /* Ominous hum: silent until 20:00, then it swells, sours and wobbles until the bumper.
     Synthesised in the browser; created on Start because audio needs a click. */
  var HUM_FROM = 1200;
  var hum = null;

  function initHum() {
    if (!AudioCtor || hum) return;
    var ctx = getAudio();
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
    hum.master.gain.setTargetAtTime(Math.pow(level, 1.5) * 0.18, now, 0.8);           // from nothing, slowly louder
    hum.filter.frequency.setTargetAtTime(160 + level * 520, now, 1);                  // rougher
    hum.lfo.frequency.setTargetAtTime(0.15 + level * 3, now, 1);                      // faster wobble
    hum.lfoGain.gain.setTargetAtTime(level * 0.05, now, 1);
    hum.oscs[1].frequency.setTargetAtTime(55.6 + level * 2.5, now, 1);                // wider beating
    hum.oscs[3].frequency.setTargetAtTime(82.9 - level * 4, now, 1);                  // sours
  }

  function hourKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate() + '-' + d.getHours(); }

  function tick() {
    var d = new Date();
    var sec = d.getMinutes() * 60 + d.getSeconds();

    var key = hourKey(d);
    if (key !== state.hourKey) {
      state.hourKey = key;
      state.hour = window.KNNScript.newHour(state.hour);
      state.turn = 0;
    }

    applyVhs(sec);
    applyHum(sec);

    var inBumper = sec >= BUMPER_AT;
    setBumper(inBumper);
    // safety: the track may only play inside the bumper window
    if (!inBumper && track && !track.paused) forceEndOfBumper();
    if (inBumper) { stopSpeech(); return; }
    if (!state.started || !canSpeak) return;
    if (state.talking) return;
    if (hasSpeech && (speechSynthesis.speaking || speechSynthesis.pending)) return;

    var phase = window.KNNScript.phaseAt(sec);
    if (!phase) return;

    if (Date.now() < state.nextAt) return;

    var turn = window.KNNScript.nextTurn(state.hour, phase.kind);
    if (turn && turn.text) speak(turn.anchor, turn.text, turn.pause);
  }

  if (startBtn) {
    startBtn.addEventListener('click', function () {
      state.started = true;
      initHum();
      var d = new Date();
      var sec = d.getMinutes() * 60 + d.getSeconds();
      if (track && sec >= BUMPER_AT) {
        // pressed during the bumper: start the track at the matching point
        state.bumperOn = true;
        if (bumper) bumper.classList.add('show');
        track.currentTime = sec - BUMPER_AT;
        var p2 = track.play();
        if (p2 && p2.catch) p2.catch(function () {});
      } else if (track) {
        // unlock audio for later: play and immediately pause
        var p = track.play();
        if (p && p.then) p.then(function () { track.pause(); track.currentTime = 0; }, function () {});
      }
      if (hasSpeech) speechSynthesis.getVoices();
      startBtn.classList.add('done');
    });
  }

  tick();
  setInterval(tick, 500);
  setInterval(stirWarp, 140);
  scheduleTopOfHour();
})();
