/* KNN 24 Special Report: the broadcast engine.
   The DEFCON simulation (/defcon/sim.js) runs unchanged into the hidden replica of its HUD. This
   script reads that HUD each tick, turns new events into breaks, and runs the regular programme
   between them. Breaks come faster as the level rises. Nothing plays until Start is pressed. */
(function () {
  'use strict';

  var S = window.KNN_SPECIAL;
  if (!S) return;
  var $ = function (id) { return document.getElementById(id); };

  var ui = {
    set: $('set'), lvl: $('bc-lvl'), match: $('bc-match'),
    tag: $('bc-tag'), head: $('bc-headline'), sub: $('bc-sub'), tickA: $('bc-ticker-a'), tickTrack: $('bc-ticker'), tickB: $('bc-ticker-b'),
    tickLabel: $('bc-ticker-label'), start: $('start'), bumper: $('bumper'), test: $('testcard'), vhsTurb: $('vhs-turb'), vhsDisp: $('vhs-disp'), osd: $('bc-osd'), meter: document.querySelectorAll('.meter i'),
  };
  var sim = { lvl: $('lvl'), clock: $('clock'), toll: $('toll'), match: $('match'), next: $('next'), log: $('log'), over: $('over') };
  var hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

  var state = {
    started: false, ac: null, first: true, lastLvl: null, lastMatch: null, lastOver: false,
    seen: {}, seenCount: 0, queue: [], mode: 'regular', holdUntil: 0, nextBreakAt: 0,
    regIdx: 0, regAt: 0, ticker: [], tickerKey: '', pendingTicker: null, tickerBuilt: false, urg: 0, tickUrg: -1, raisedUses: {}, interIdx: 0, bumperOn: false
  };
  var mouth = { a: false, b: false };
  var hourNo = null, testOn = false, testTone = null;
  var speechGen = 0;
  var voices = { a: null, b: null };

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function urgency(lvl) { return clamp(5 - lvl, 0, 4); }
  function txt(node, sel) { var n = node && node.querySelector(sel); return n ? n.textContent : ''; }

  /* the DEFCON HUD, read as the simulation draws it */
  function readSim() {
    if (!sim.lvl || !sim.log) return null;
    var rows = [], kids = sim.log.children;
    for (var i = 0; i < kids.length; i++) rows.push({ c: kids[i].className || '', t: kids[i].textContent });
    var over = sim.over && !sim.over.hidden ? { side: txt(sim.over, 'i'), mvp: txt(sim.over, 'em'), totals: txt(sim.over, 'small'), toll: txt(sim.over, 'b') } : null;
    return {
      lvl: parseInt(sim.lvl.textContent, 10) || 5, match: sim.match.textContent, next: sim.next.textContent,
      toll: sim.toll.textContent, rows: rows, over: over
    };
  }

  /* turns what changed since the last tick into events */
  function observe(s) {
    var events = [];
    if (state.first) {   /* the page opened mid-match: note what is already there, announce nothing */
      s.rows.forEach(function (r) { state.seen[r.t] = 1; });
      state.lastLvl = s.lvl; state.lastMatch = s.match; state.lastOver = !!s.over; state.first = false;
      return events;
    }
    if (s.match !== state.lastMatch) {
      state.lastMatch = s.match; state.seen = {}; state.seenCount = 0;
      events.push({ kind: 'match', lvl: s.lvl });
    } else if (s.lvl !== state.lastLvl) {
      events.push({ kind: 'level', lvl: s.lvl, from: state.lastLvl });
    }
    state.lastLvl = s.lvl;
    s.rows.forEach(function (r) {
      if (!r.c || state.seen[r.t]) return;
      state.seen[r.t] = 1; state.seenCount++;
      var text = r.t.replace(/^\d{2}:\d{2}\s+/, '');             /* the feed's own timestamp is not part of the story */
      if (r.c === 'l' || r.c === 'd') state.ticker.push(text);      /* launches and impacts: ticker only */
      else if (r.c === 'f' || r.c === 'e' || r.c === 'q') events.push({ kind: r.c, text: text, lvl: s.lvl });
    });
    if (state.ticker.length > 14) state.ticker = state.ticker.slice(-14);
    if (s.over && !state.lastOver) events.push({ kind: 'over', over: s.over, next: s.next });
    state.lastOver = !!s.over;
    if (state.seenCount > 3000) { state.seen = {}; state.seenCount = 0; }
    return events;
  }

  /* the break queue: a backlog is trimmed to the newest few, so the desk is never behind the feed */
  function enqueue(events) {
    events.forEach(function (e) { state.queue.push(e); });
    while (state.queue.length > 4) {
      var i = state.queue.findIndex(function (q) { return q.kind !== 'level' && q.kind !== 'over'; });
      state.queue.splice(i >= 0 ? i : 0, 1);
    }
  }

  function gapFor(u) { return [40000, 28000, 18000, 11000, 7000][u]; }

  /* ---------- on air ---------- */
  function setUrgency(u) {
    if (state.tickUrg === u) return;
    state.tickUrg = u;
    ui.set.classList.remove('u0', 'u1', 'u2', 'u3', 'u4');
    ui.set.classList.add('u' + u);
    for (var i = 0; i < ui.meter.length; i++) ui.meter[i].className = i <= u ? 'on' : '';
  }

  function breakCopy(e) {
    var u = urgency(e.lvl || 5);
    if (e.kind === 'match') return { tag: 'New match', head: S.raised[5].head, lines: S.raised[5].lines, sub: 'DEFCON 5 · placement' };
    if (e.kind === 'level') {
      if (e.lvl < (e.from || 5)) { var r = S.raised[e.lvl], uses = state.raisedUses[e.lvl] = (state.raisedUses[e.lvl] || 0) + 1; var alt = r && r.alt && uses % 2 === 0; return { tag: 'DEFCON ' + e.lvl + ' · raised', head: r ? r.head : 'DEFCON ' + e.lvl, lines: alt ? r.alt : (r ? r.lines : []), sub: 'Raised from DEFCON ' + e.from }; }
      var d = S.standDown(e.lvl); return { tag: 'DEFCON ' + e.lvl + ' · stand-down', head: d.head, lines: d.lines, sub: 'Stood down from DEFCON ' + e.from };
    }
    if (e.kind === 'f') return { tag: 'Breaking · first strike', head: e.text, lines: S.first.concat([['a', e.text]]), sub: 'DEFCON ' + e.lvl };
    if (e.kind === 'e') return { tag: 'Escalation', head: e.text, lines: S.escalate.concat([['a', e.text]]), sub: 'DEFCON ' + e.lvl };
    if (e.kind === 'q') return { tag: 'Statement', head: e.text.replace(/“|”/g, ''), lines: S.statement.concat([['a', e.text]]), sub: 'As read from the feed' };
    if (e.kind === 'over') return { tag: 'Game over', head: e.over.side, lines: S.overLines({ side: e.over.side, mvp: e.over.mvp, next: e.next }).concat(S.overAlt ? S.overAlt[0] : []), sub: e.over.totals + ' · ' + e.over.toll + ' · ' + e.over.mvp };
    return { tag: 'Breaking', head: '', lines: [], sub: '' };
  }

  function showBreak(e) {
    var c = breakCopy(e), u = urgency(e.lvl || 5);
    state.mode = 'break';
    ui.tag.textContent = c.tag;
    ui.tag.className = 'tag ' + (u >= 3 ? 'dire' : 'breaking');
    ui.head.textContent = c.head;
    ui.sub.textContent = c.sub;
    var chars = 0;
    c.lines.forEach(function (l) { chars += l[1].length; });
    state.holdUntil = Date.now() + Math.max(9000 + u * 1500, chars * 70);
    if (u >= 3) setUrgency(u);
    sting(u, e.kind);
    say(c.lines);
  }

  function nextRegular() {
    var u = state.urg, set = S.regular[u], pair = set[state.regIdx % set.length];
    state.regIdx++;
    if (S.interstitial && state.regIdx % 5 === 0) {   /* every fifth segment, a link back to the programme */
      var inter = S.interstitial[state.interIdx++ % S.interstitial.length];
      ui.tag.textContent = 'Back to the programme';
      ui.tag.className = 'tag' + (u >= 3 ? ' dire' : '');
      ui.head.textContent = inter[0][1];
      say(inter);
      state.regAt = Date.now() + 9000 + u * 1500;
      return;
    }
    ui.tag.textContent = S.regularTag[u];
    ui.tag.className = 'tag' + (u >= 3 ? ' dire' : '');
    ui.head.textContent = pair[1];
    ui.sub.textContent = 'Kessarine Met · Quillmarsh 14° / 9° · Pellford 18° / 10°';
    say([pair]);
    state.regAt = Date.now() + 9000 + u * 1500;
  }

  /* new items wait for the scroll to finish a loop, so the ticker is not restarted mid-scroll */
  function applyTicker() {
    var items = state.pendingTicker; if (!items) return;
    state.pendingTicker = null;
    ui.tickLabel.textContent = state.urg >= 2 ? 'Feed' : 'Daily Report';
    [ui.tickA, ui.tickB].forEach(function (g) {
      g.textContent = '';
      items.forEach(function (t) { var s = document.createElement('span'); s.textContent = t; g.appendChild(s); });
    });
    state.tickerBuilt = true;
  }
  function updateTicker() {
    var items = state.urg >= 2 && state.ticker.length ? state.ticker.slice(-6) : S.ticker[state.urg];
    var key = items.join('|');
    if (key === state.tickerKey) return;
    state.tickerKey = key;
    state.pendingTicker = items;
    if (!state.tickerBuilt) applyTicker();
  }
  if (ui.tickTrack) ui.tickTrack.addEventListener('animationiteration', applyTicker);

  function hud(s) {
    ui.lvl.textContent = 'DEFCON ' + s.lvl;
    ui.lvl.className = 'lvl-badge lv' + s.lvl;
    ui.match.textContent = s.match;
  }

  /* VHS wear, as on /knn24/: light until 30:00, climbing to 1.8 by 55:00. In the bumper it keeps climbing,
     so the last five minutes get heavier, not cleaner. */
  function vhsLevel(sec) {
    if (sec < 1800) return (sec / 1800) * 0.36;
    if (sec < 2700) return 0.36 + ((sec - 1800) / 900) * 0.44;     /* 0.8 by 45:00 */
    if (sec < 3300) return 0.8 + ((sec - 2700) / 600) * 0.2;       /* somewhat distorted, 1.0 by 55:00 */
    var t = Math.min(1, (sec - 3300) / 270);                       /* 55:00 to 59:30: rapidly heavier */
    return 1.0 + 3.0 * Math.pow(t, 2.2);
  }
  var warp = { level: 0 };
  function wideScreen() { return !window.matchMedia || window.matchMedia('(min-width: 881px)').matches; }
  function applyVhs(sec) {
    var v = vhsLevel(sec);
    document.documentElement.style.setProperty('--vhs', v.toFixed(3));
    ui.set.classList.toggle('unstable', v >= 0.85);
    ui.set.classList.toggle('rolling', v >= 1.1);
    ui.set.classList.toggle('wrecked', v >= 1.4);
    var warpOn = v >= 0.2 && wideScreen();          /* sideways warp: desktop only, as on /knn24/ */
    ui.set.classList.toggle('warp', warpOn);
    warp.level = warpOn ? Math.min(sec >= 3300 ? 4 : 1.4, (v - 0.2) / 0.8) : 0;
  }
  /* the warp filter is re-seeded several times a second so the tearing moves */
  function stirWarp() {
    if (!ui.vhsTurb || !ui.vhsDisp) return;
    if (warp.level <= 0) { ui.vhsDisp.setAttribute('scale', '0'); return; }
    var spike = Math.random() < 0.12 ? 2.2 : 1;
    ui.vhsDisp.setAttribute('scale', (4 + warp.level * warp.level * 72) * spike);
    ui.vhsTurb.setAttribute('seed', Math.floor(Math.random() * 999));
    ui.vhsTurb.setAttribute('baseFrequency', '0.0015 ' + (0.2 + Math.random() * 0.5 + warp.level * 0.4).toFixed(3));
  }

  /* 59:30 to the top of the hour: a test card and a high-pitched tone, which stops on the hour */
  function startTone(now) {
    if (testTone || !state.ac) return;
    try {
      var ac = state.ac, o = ac.createOscillator(), g = ac.createGain();
      var end = ac.currentTime + (3600000 - (now % 3600000)) / 1000;
      o.type = 'sine'; o.frequency.value = 2000;
      g.gain.setValueAtTime(0.06, ac.currentTime);
      g.gain.setValueAtTime(0.06, Math.max(ac.currentTime, end - 0.03));
      g.gain.linearRampToValueAtTime(0, end);
      o.connect(g); g.connect(ac.destination);
      o.start(ac.currentTime); o.stop(end + 0.02);
      testTone = o;
    } catch (e) { testTone = null; }
  }
  function stopTone() { if (testTone) { try { testTone.stop(); } catch (e) { /* already ended */ } testTone = null; } }
  function setTest(on, now) {
    if (on === testOn) return;
    testOn = on;
    if (ui.test) ui.test.classList.toggle('show', on);
    ui.set.classList.toggle('test-on', on);   /* a clean test card: no colour shift from the picture's filter */
    if (on) startTone(now); else stopTone();
  }
  /* a new hour: nothing from the hour before is kept, so nothing from it is read out */
  function resetHour() {
    state.queue = []; state.ticker = []; state.tickerKey = ''; state.seen = {}; state.seenCount = 0;
    state.mode = 'regular'; state.holdUntil = 0; state.nextBreakAt = 0; state.regAt = 0;
  }

  /* the last five minutes: the bumper, as on /knn24/. Anchor speech stops and the regular programme waits. */
  function setBumper(on) {
    if (on === state.bumperOn) return;
    state.bumperOn = on;
    if (ui.bumper) ui.bumper.classList.toggle('show', on);
    ui.set.classList.toggle('bumper-on', on);   /* lifts the picture's own filters, so Start stays clickable above the bumper */
    if (on) {
      speechGen++;
      mouth.a = mouth.b = false;
      if (hasSpeech) { try { speechSynthesis.cancel(); } catch (e) { /* nothing to cancel */ } }
      if (state.mode === 'break') { state.mode = 'regular'; state.holdUntil = 0; }
    } else {
      state.mode = 'regular'; state.regAt = 0; state.nextBreakAt = 0;
    }
  }

  /* ---------- speech and mouths ---------- */
  function pickVoices() {
    if (!hasSpeech) return;
    var all = speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang || ''); });
    if (!all.length) return;
    var fem = /female|samantha|karen|serena|kate|hazel|libby|sonia|aria|jenny|catherine|moira|tessa/i;
    var male = /(^|[^e])male|daniel|alex\b|oliver|arthur|gordon|david|george|ryan|james|thomas|tom\b/i;
    voices.a = all.filter(function (v) { return fem.test(v.name); })[0] || all[0];
    voices.b = all.filter(function (v) { return male.test(v.name) && v !== voices.a; })[0] || null;
  }

  function say(lines) {
    var gen = ++speechGen;
    var i = 0;
    function next() {
      if (gen !== speechGen) return;
      if (i >= lines.length) { mouth.a = mouth.b = false; return; }
      var who = lines[i][0], text = lines[i][1]; i++;
      mouth.a = who === 'a'; mouth.b = who === 'b';
      var done = false;
      function finish() { if (done || gen !== speechGen) return; done = true; mouth[who] = false; setTimeout(next, 350); }
      if (state.started && hasSpeech) {
        var u = new SpeechSynthesisUtterance(text);
        var v = voices[who];
        if (v) u.voice = v;
        u.lang = v && v.lang ? v.lang.replace('_', '-') : 'en-AU';
        u.pitch = who === 'a' ? (v ? 1.0 : 1.2) : (v ? 0.95 : 0.8);
        u.rate = 0.98;
        u.onend = finish; u.onerror = finish;
        speechSynthesis.speak(u);
        setTimeout(finish, text.length * 130 + 5000);   /* watchdog: some browsers drop the end event */
      } else {
        setTimeout(finish, Math.max(1600, text.length * 55));
      }
    }
    if (hasSpeech) { try { speechSynthesis.cancel(); } catch (e) { /* nothing to cancel */ } }
    next();
  }

  /* ---------- sound (synthesised here, not recorded) ---------- */
  function tone(f, t0, dur, type, vol) {
    var ac = state.ac; if (!ac) return;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sting(u, kind) {
    if (!state.ac) return;
    var t = state.ac.currentTime, base = [660, 550, 440, 330, 220][u];
    if (kind === 'over') { [0, 0.25, 0.5].forEach(function (d, i) { tone(660 - i * 110, t + d, 0.3, 'triangle', 0.12); }); return; }
    [0, 0.16, 0.32].forEach(function (d, i) { tone(base * (1 + i * 0.25), t + d, 0.14, 'square', 0.05 + u * 0.012); });
    if (u >= 3) for (var k = 0; k < 8; k++) tone(k % 2 ? 880 : 660, t + 0.6 + k * 0.5, 0.42, 'sawtooth', 0.035);
  }

  /* ---------- the opening titles ----------
     The hour opens with the KNN 24 titles, which Margit and Teodor will not sit through: from 0:58 they demand
     that they stop, and by 1:11 the studio is back. Returns true while the titles are on. */
  var intro = window.KNNIntro && ui.set ? window.KNNIntro.attach({ set: ui.set, channel: 'special', track: '../titles.mp3' }) : null;
  var titlesOn = false, demanded = null;
  function titles(sec, hour, now) {
    var on = !!intro && intro.update(sec);
    if (window.KNNDrone) window.KNNDrone.hold(on && sec < 68);      /* the drone returns as the music runs down */
    if (on) {
      intro.demands(hour).forEach(function (d) {
        var id = hour + ':' + d.at;
        if (now % 3600000 / 1000 >= d.at && now % 3600000 / 1000 < d.at + 2 && demanded !== id) { demanded = id; say([[d.anchor, d.text]]); }
      });
    } else if (titlesOn) {
      state.regAt = state.nextBreakAt = now + 6500;                 /* they introduce the report, and it begins */
      say(S.intro);
    }
    titlesOn = on;
    return on;
  }

  /* ---------- the loop ---------- */
  function tick() {
    var now = Date.now();
    var sec = Math.floor((now % 3600000) / 1000);      /* seconds into the UTC hour, the same for every viewer */
    var hour = Math.floor(now / 3600000);
    if (hour !== hourNo) { hourNo = hour; resetHour(); }
    var s = readSim();
    if (s) {
      hud(s);
      state.urg = urgency(s.lvl);
      var events = observe(s);
      if (sec < 3300) enqueue(events);      /* nothing is queued from the bumper on: the result box and the rest wait for the next hour */
    }
    applyVhs(sec);
    setBumper(sec >= 3300);
    setTest(sec >= 3570, now);
    window.KNNSpeaking = { a: mouth.a, b: mouth.b };   /* the anchors' mouths, read by studio.js (../studio.js) */
    if (titles(sec, hour, now) || state.bumperOn) { setUrgency(state.urg); updateTicker(); return; }

    if (state.mode === 'break' && now >= state.holdUntil) { state.mode = 'regular'; state.nextBreakAt = now + gapFor(state.urg); state.regAt = 0; }
    if (state.mode === 'regular' && state.queue.length && now >= state.nextBreakAt) {
      showBreak(state.queue.shift());
    }
    if (state.mode === 'regular' && now >= state.regAt) nextRegular();
    setUrgency(state.urg);
    updateTicker();
  }


  function begin() {
    if (state.started) return;
    state.started = true;
    try { state.ac = new (window.AudioContext || window.webkitAudioContext)(); if (state.ac.state === 'suspended') state.ac.resume(); } catch (e) { state.ac = null; }
    if (ui.start) ui.start.classList.add('done');
    ui.osd.textContent = '● LIVE';
    if (window.KNNDrone) window.KNNDrone.start(state.ac);   /* the DEFCON drone, on the same audio context */
    pickVoices();
    if (intro) intro.start();
    if (titlesOn || state.bumperOn) { if (hasSpeech) speechSynthesis.speak(new SpeechSynthesisUtterance('')); }   /* unlocks the voices for later */
    else say(S.intro);
  }

  if (hasSpeech) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
  if (ui.start) ui.start.addEventListener('click', begin);
  ui.set.classList.add('u0');
  tick();
  setInterval(tick, 400);
  setInterval(stirWarp, 140);
})();
