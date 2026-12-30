/* Runs the hour: 52 minutes in real time until the stars touch, two minutes replaying the last 40 ms, one minute of collapse, then the five-minute break.
   The clock is UTC, so every viewer is at the same second. */
(function () {
  'use strict';
  var I = window.Pair, M = window.MERGED, REAL = I.REAL, TOUCH = I.TOUCH, FALL = I.FALL, SINK = 3270, GONE = 3294;   // SINK: the final collapse starts. GONE: the picture runs out
  function el(id) { return document.getElementById(id); }
  var stage = el('stage'), sky = el('sky'), bump = el('bump'), map = el('map'), ends = el('ends'), scrub = el('scrub');
  var KIND = ['simple', 'rotating', 'charged', 'rotating, charged'];
  var INK = '#1b0c05', ORANGE = '#f4701f', CREAM = '#fff3df', FONT = '"Sofia Sans", sans-serif';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- which pair, and when ---------- */
  var made = {}, skip = null;
  function pair(n) { if (!made[n]) { if (Object.keys(made).length > 30) made = {}; made[n] = I.make(n); } return made[n]; }
  function where() {
    var now = Date.now() / 1000, hour = Math.floor(now / 3600);
    if (!skip) return { n: I.forHour(hour), next: I.forHour(hour + 1), sec: now % 3600 };
    var s = skip.at + now - skip.from;
    if (s >= 3600) { skip = null; return where(); }
    return { n: skip.n, next: I.forHour(hour), sec: s };           // after a replay, the live pair comes back
  }
  function go(n, sec) { skip = { n: n, at: Math.max(0, Math.min(3599, sec)), from: Date.now() / 1000 }; look.yaw = look.pitch = 0; words = ''; tick(); }
  /* milliseconds since contact */
  function after(f, sec) { return sec < SINK ? f.wait * Math.max(0, sec - TOUCH) / (SINK - TOUCH) : f.wait + 1e3 * View.fall(f).seconds * Math.min(1, (sec - SINK) / (GONE - SINK)); }
  function rate(f, sec) { return sec < REAL ? 1 : sec < TOUCH ? (TOUCH - REAL) / I.LAST : sec < SINK ? (SINK - TOUCH) / f.wait * 1e3 : (GONE - SINK) / View.fall(f).seconds; }

  /* ---------- words and numbers ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function whole(n) { return Math.round(n).toLocaleString('en-AU'); }
  function near(n, k) { return whole(Math.round(n / k) * k); }
  function ms(s) { return (s * 1e3).toFixed(s < 0.01 ? 1 : 0) + ' thousandths of a second'; }
  function suns(s) { return s.toFixed(2) + ' Suns'; }

  function say(f, e, sec) {
    var i = Math.floor(sec / 40), a = f.a, b = f.b, left = REAL - sec, h, own;
    if (sec >= GONE) return 'Nobody knows what is down here';
    if (sec >= SINK) { h = View.fall(f); return (sec - SINK) / (GONE - SINK) < h.cross ? 'Nothing can hold you up now. You are falling into yourself' : 'You have crossed the horizon. You are the black hole'; }
    if (sec >= TOUCH) return sec < TOUCH + 12 ? 'Contact. You are one object now' : 'Together you are too heavy to be a star';
    if (sec >= REAL) {
      if (sec < REAL + 14) return 'That was it. Here it is again, 3,000 times slower';
      if (sec < REAL + 50) return 'You are circling each other more than ' + near(Math.floor(e.turns / 50) * 50, 1) + ' times a second';
      if (sec < TOUCH - 25) return 'Its gravity is stretching you, and yours is stretching it';
      return 'Your crust should crack about now, if it hasn’t already';
    }
    if (left < 3) return 'Now';
    if (left < 20) return 'Watch closely. The end is faster than a blink';
    if (left < 60) return 'Less than a minute until you touch';
    if (2 * e.turns >= 20) return 'If space could carry this to your ears, you’d start to hear it now';
    if (sec < 25) return 'You are a neutron star. That bright dot is another one';
    own = Math.sqrt(1 - 2 * a.m / a.R);
    var lines = ['It circles you ' + e.turns.toFixed(1) + ' times a second. The sky is a blur',
      'You both shed energy as ripples in space, so you both sink closer',
      'Your gravity slows time. These 52 minutes are only ' + whole(52 * own) + ' on your surface',
      'One teaspoon of you weighs more than a billion tonnes',
      'The rings are ordinary stars, whirling too fast to see',
      'Your gravity bends light, so you can see stars that are below your horizon'];
    if (a.spin) lines.push('You rotate ' + whole(Math.abs(a.spin)) + ' times a second, ' + (a.spin > 0 ? 'the same way as' : 'against') + ' the orbit');
    if (b.spin) lines.push('The other star rotates ' + whole(Math.abs(b.spin)) + ' times a second');
    if (a.q && b.q) lines.push(a.q * b.q > 0 ? 'Your charges match, so they push you apart. Gravity pulls harder' : 'Your charges are opposite, so they pull you together');
    else if (a.q || b.q) lines.push('Only ' + (a.q ? 'you carry' : 'the other star carries') + ' a charge. Circling, it sheds electromagnetic waves too');
    if (!a.spin && !a.q && !b.spin && !b.q) lines.push('No rotation and no charge. Gravity does all of this');
    return lines[i % lines.length];
  }
  var words = '', shown = '';
  function text(id, s) { var x = el(id); if (x.textContent !== s) x.textContent = s; }
  function facts(list) {
    var key = list.map(function (x) { return x[0]; }).join('|'), box = el('facts');
    if (box.dataset.key !== key) {
      box.dataset.key = key; box.textContent = '';
      list.forEach(function (x) { var d = document.createElement('div'), t = document.createElement('dt'); t.textContent = x[0]; d.append(t, document.createElement('dd')); box.append(d); });
    }
    list.forEach(function (x, i) { var d = box.children[i].lastChild; if (d.textContent !== x[1]) d.textContent = x[1]; });
  }
  function who(f) { return 'You: ' + KIND[f.a.type] + ', ' + suns(f.a.ms) + '. The other star: ' + KIND[f.b.type] + ', ' + suns(f.b.ms); }
  var dragging = false;
  function tick() {
    var w = where(), f = pair(w.n), sec = w.sec, inBreak = sec >= FALL, g = inBreak ? pair(w.next) : f, left = I.leftAt(sec), e = I.state(f, left);
    stage.classList.toggle('bumper', inBreak); sky.hidden = inBreak; bump.hidden = !inBreak;
    var s = inBreak ? (skip ? 'This replay ends in ' : 'The next pair begins in ') + mmss(I.HOUR - sec) : say(f, e, sec);
    if (s !== words) { el('line').setAttribute('aria-live', inBreak ? 'off' : 'polite'); text('line', s); }
    words = s;
    text('kind', (inBreak ? skip ? 'Live this hour. ' : 'Next. ' : '') + who(g));
    if (inBreak) facts([['Simulation', 'No. ' + whole(g.n + 1) + ' of 10,000,000'], ['Distance at the start', near(I.state(g, REAL).r, 10) + ' km'], ['Turns until they touch', near(I.state(g, REAL).phase / 2 / Math.PI, 100)]]);
    else if (sec >= TOUCH) facts([['Since you touched', after(f, sec).toFixed(2) + ' thousandths of a second'], ['Black hole’s mass (estimate)', suns(f.hole.m)], ['Black hole’s spin (estimate)', whole(f.hole.a * 100) + '% of the limit']]);
    else facts([['Centre to centre', e.r < 100 ? e.r.toFixed(1) + ' km' : whole(e.r) + ' km'], ['Round each other', (e.turns < 100 ? e.turns.toFixed(1) : whole(e.turns)) + ' times a second'], ['Turns left', e.phase < 200 ? (e.phase / 2 / Math.PI).toFixed(1) : whole(e.phase / 2 / Math.PI)], sec < REAL ? ['You touch in', mmss(Math.ceil(left))] : ['Time left', ms(left)]]);
    if (!dragging) scrub.value = sec;
    scrub.setAttribute('aria-valuetext', mmss(sec) + (inBreak ? ', break' : sec < REAL ? ', real time' : ', slow motion'));
    text('clock', mmss(sec) + (inBreak || sec < REAL ? '' : sec >= GONE ? ', time stopped' : ', time slowed ' + near(rate(f, sec), sec < TOUCH ? 1 : 1000) + ' times'));
    text('mode', (skip ? 'Not live' : 'Live') + '. Simulation no. ' + whole(f.n + 1)); el('live').hidden = !skip;
    hear(f, e, sec, inBreak);
    if (shown !== f.n + ':' + Math.floor(sec / 10)) { shown = f.n + ':' + Math.floor(sec / 10); charts(); }
  }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function hear(f, e, sec, inBreak) {
    if (!window.Wave || !Wave.on) return;
    var loud = sec < REAL ? 0.35 + 0.65 * smooth(REAL - 200, REAL, sec) : sec < TOUCH ? smooth(REAL, REAL + 2, sec) : 1 - smooth(SINK - 6, SINK + 8, sec);
    Wave.set(2 * e.turns * (sec > TOUCH ? 1 + 0.25 * smooth(TOUCH, SINK, sec) : 1), loud, inBreak, sec);
  }

  /* ---------- the view ---------- */
  var view = null, scale = 0.6, slow = 0, fast = 0, before = 0, seen = true, look = { yaw: 0, pitch: 0 };
  try { view = window.View && new View(sky); if (view && !view.gl) view = null; } catch (x) { view = null; if (window.console) console.error(x); }
  if (!view) { sky.classList.add('blank'); el('noview').hidden = false; }
  /* phones sometimes stop and restart their 3D graphics: carry on when they come back */
  sky.addEventListener('webglcontextlost', function (e) { e.preventDefault(); view = null; });
  sky.addEventListener('webglcontextrestored', function () { try { view = new View(sky); if (!view.gl) view = null; } catch (x) { view = null; } });
  function draw(f, sec) {
    var left = I.leftAt(sec), e = I.state(f, left), p = f.look * 6.28, t = calm ? 0 : sec, sink = smooth(TOUCH, SINK, sec), s = View.scene(f, e.r, sink), aim = View.aim(s), late = smooth(1500, 40, e.r) * 0.5 + smooth(120, 26, e.r) * 0.5;
    /* now and then, turn right round to see the middle of the rings */
    var c = (sec + f.look * 200) % 420, turn = sec > 120 && sec < REAL - 120 && c < 100 ? smooth(0, 26, c) * (1 - smooth(74, 100, c)) : 0;
    var o = { aim: aim, time: sec % 1000, white: 0, zoom: 0.62 + 0.5 * late + 0.35 * turn,
      yaw: (-0.24 + 0.1 * Math.sin(t / 47 + p)) * (1 - turn) + turn * Math.PI + look.yaw, pitch: aim * (1 - turn) - 0.16 * (1 - late * 0.6) + 0.05 * Math.sin(t / 61 + p) + turn * 0.62 + look.pitch };
    var gone = sec > TOUCH ? after(f, Math.min(sec, GONE)) / 1e3 : 0, orbit = -e.phase + 2 * Math.PI * e.turns * gone, own = left - gone, replay = sec >= REAL, turning = replay && !calm;      // for people who ask for less motion, the replay holds the sky and the skins still
    o.sky = turning ? orbit % (2 * Math.PI) : 0; o.blur = replay ? 0 : 1; o.rot1 = turning ? (-2 * Math.PI * f.a.spin * own - orbit) % (2 * Math.PI) : 0; o.rot2 = turning ? (-2 * Math.PI * f.b.spin * own - orbit) % (2 * Math.PI) : 0;
    o.speed = Math.min(0.4, 2 * Math.PI * e.turns * e.r * f.b.m / f.M / I.C); o.crack = smooth(0.035, 0.12, s.t1); o.heat = 0.35 * smooth(TOUCH - 4, TOUCH + 3, sec) + 1.1 * sink;
    o.white = sec < 3 ? 1 - smooth(0, 3, sec) : sec < REAL ? smooth(REAL - 1.2, REAL - 0.1, sec) : sec < REAL + 2.5 ? 1 - smooth(REAL, REAL + 2.5, sec) : smooth(GONE - 5, GONE, sec);
    view.start();
    if (sec < SINK + 3) view.pair(f, s, o);
    if (sec >= SINK) {
      var D = View.fall(f), q = Math.min(1, (sec - SINK) / (GONE - SINK)), r = D.at(q);
      o.alpha = smooth(SINK, SINK + 3, sec); o.pitch = 0.3 + 0.25 * q + look.pitch; o.yaw = -0.2 + look.yaw; o.zoom = 1.35; o.own = 0.8 * (1 - 0.6 * q); o.dark = 1 - smooth(0, 0.7, q); view.hole(f, r, o);
    }
  }
  function size(c, k) { var w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || now - before < 38) return;
    var gap = now - before; before = now;
    var w = where();
    if (w.sec >= FALL) { if (!bump.hidden) breakPicture(w); return; }
    if (!view || sky.hidden) return;
    /* draw as finely as this device manages at about 20 pictures a second */
    if (gap < 500) { slow = gap > 75 ? slow + 1 : Math.max(0, slow - 0.5); fast = gap < 52 ? fast + 1 : 0; }
    if (slow > 6 && scale > 0.2) { scale = Math.max(0.2, scale * 0.8); slow = 0; fast = -400; } else if (fast > 60 && scale < 1) { scale = Math.min(1, scale * 1.15); fast = 0; }
    size(sky, scale); draw(pair(w.n), w.sec);
  }

  /* ---------- the merged pairs ---------- */
  var CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', clouds = {}, pick = 4;
  function cloudOf(set, k, ink) {
    var id = set + k + ink; if (clouds[id]) return clouds[id];
    var s = M[set][k], R = M.rows, C = s.length / R, c = document.createElement('canvas'), x, d; c.width = C; c.height = R; x = c.getContext('2d'); d = x.createImageData(C, R);
    for (var m = 0; m < C; m++) for (var b = 0; b < R; b++) { var i = ((R - 1 - b) * C + m) * 4; d.data[i] = ink[0]; d.data[i + 1] = ink[1]; d.data[i + 2] = ink[2]; d.data[i + 3] = CODE.indexOf(s[m * R + b]) * 3.6; }
    x.putImageData(d, 0, 0); return clouds[id] = c;
  }
  var DARK = [27, 12, 5], GOLD = [255, 200, 69];
  /* one pair as a line: distance to minute 52, then pitch over the last 40 ms. Points crowd towards contact, where it bends hardest */
  function path(f, set) {
    var id = 'line' + set; if (f[id]) return f[id];
    var a = [], i, u, n = 120;
    for (i = 0; i <= n; i++) { u = 1 - Math.pow(1 - i / n, 4); a.push([u, set === 'maps' ? I.state(f, REAL * (1 - u)).r / M.far : 2 * I.state(f, I.LAST * (1 - u)).turns / M.high]); }
    return f[id] = a;
  }
  function trace(x, a, to, X, Y, W, H, still) {
    var i, p, q, k; x.beginPath();
    for (i = 0; i < a.length && a[i][0] <= to; i++) x.lineTo(X + W * a[i][0], Y + H * (1 - a[i][1]));
    p = a[Math.max(0, i - 1)]; q = a[Math.min(i, a.length - 1)]; k = q[0] > p[0] ? (to - p[0]) / (q[0] - p[0]) : 0; var end = [X + W * (p[0] + (q[0] - p[0]) * k), Y + H * (1 - p[1] - (q[1] - p[1]) * k)];
    x.lineTo(end[0], end[1]); if (!still) x.stroke(); return end;
  }
  function plot(c, set) {
    if (!c.clientWidth) return;
    var k = Math.min(2, window.devicePixelRatio || 1); size(c, k);
    var first = set === 'maps', x = c.getContext('2d'), w = c.clientWidth, h = c.clientHeight, T = 26, H = h - T - 34, W = where(), f = pair(W.n), sec = W.sec, cols = M[set][4].length / M.rows, ink = first ? INK : CREAM;
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cloudOf(set, first ? pick : 4, first ? DARK : GOLD), 0.5, 0, cols - 1, M.rows, 0, T, w, H);
    x.fillStyle = ink; x.strokeStyle = ink; x.font = '600 15px ' + FONT; x.lineWidth = 2;
    function level(v, name) { var y = T + H * (1 - v); x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); x.textAlign = 'left'; x.fillText(name, 0, y - 9); }
    if (first) { level(2000 / M.far, '2,000 km apart'); level(713 / M.far, 'Sydney to Melbourne, 713 km'); level(0, 'Touching'); } else { level(1760 / M.high, '1,760 Hz, a very high A'); level(440 / M.high, '440 Hz, the note orchestras tune to'); level(0, ''); }
    (first ? [0, 15, 30, 45, 52] : [40, 30, 20, 10, 0]).forEach(function (m, i) { var at = first ? m / 52 : 1 - m / 40; if (first && m === 45 && w < 520) return; x.textAlign = i ? at > 0.95 ? 'right' : 'center' : 'left'; x.fillText(first ? i ? m + ' min' : 'Start' : m ? m + (i ? '' : w < 520 ? ' ms left' : ' thousandths of a second left') : 'Contact', w * at, h - 8); });
    x.strokeStyle = ORANGE; x.lineWidth = 5; x.lineJoin = 'round'; trace(x, path(f, set), 1, 0, T, w, H);
    var at = first ? sec / REAL : (sec - REAL) / (TOUCH - REAL);
    if (at >= 0 && at <= 1) { var p = trace(x, path(f, set), at, 0, T, w, H, true); x.beginPath(); x.arc(Math.max(11, Math.min(w - 11, p[0])), p[1], 10, 0, 7); x.fillStyle = ORANGE; x.fill(); x.lineWidth = 3; x.strokeStyle = ink; x.stroke(); }
  }
  function charts() { plot(map, 'maps'); plot(ends, 'ends'); }
  /* the break: the ten million as a cloud, with single pairs dropping through it */
  function breakPicture(w) {
    var k = Math.min(1.5, window.devicePixelRatio || 1); size(bump, k);
    var x = bump.getContext('2d'), W = bump.clientWidth, H = bump.clientHeight, t = w.sec - FALL, low = H < 500 || W < 380, top = low ? 62 : 80, h = Math.max(40, Math.min(H * (W < 820 ? 0.36 : 0.42), document.querySelector('.now').offsetTop - top - 40)), i,      // the chart and its caption end above the words
       part = Math.floor(t / 20) % 2, set = part ? 'ends' : 'maps', c = cloudOf(set, 4, DARK);
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#ffc845'; x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true; x.globalAlpha = 0.6; x.drawImage(c, 0.5, 0, c.width - 1, c.height, 0, top, W, h); x.globalAlpha = 1; x.lineJoin = 'round'; x.lineCap = 'round';
    for (i = 0; i < 9; i++) {
      var life = 12, q = (t - i * life / 9) / life, born = Math.floor(q), p = q - born, f = slot(Math.floor(I.hash(born * 9 + i + 99, Math.floor(Date.now() / 36e5) & 1023) * I.TOTAL), i);
      x.globalAlpha = calm ? 1 : 1 - smooth(0.86, 1, p); x.strokeStyle = i % 3 ? ORANGE : CREAM; x.lineWidth = i % 3 ? 4 : 5;
      var end = trace(x, path(f, set), calm ? 1 : Math.min(1, p * 1.12), 0, top, W, h); x.beginPath(); x.arc(end[0], end[1], low ? 6 : 9, 0, 7); x.fillStyle = INK; x.fill();
    }
    x.globalAlpha = 1; x.fillStyle = INK; x.font = '700 ' + (low ? 15 : 18) + 'px ' + FONT; x.textAlign = 'left'; x.fillText(part ? 'All 10,000,000 pairs: the last pitch they make' : 'All 10,000,000 pairs: how far apart', Math.max(18, W * 0.05), low || W < 820 ? top + h + 28 : top + 12);
    x.fillRect(0, H - 8, W * t / 300, 8);
  }
  var slots = []; function slot(n, i) { if (!slots[i] || slots[i].n !== n) slots[i] = I.make(n); return slots[i]; }

  /* ---------- controls ---------- */
  function list(box, rows) { box.textContent = ''; rows.forEach(function (v) { var d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = v[0]; n.textContent = v[1]; d.append(t, n); box.append(d); }); }
  function numbers() { list(el('big'), [['Typical distance apart at the start', near(M.start[pick][2], 10) + ' km'], ['Farthest apart at the start', near(M.start[pick][4], 10) + ' km'], ['Typical number of turns before they touch', near(M.turns[pick][2], 100)]]); }
  /* sets 5 to 7: neither spin nor charge, spin alone, any charge */
  text('learn1', 'Pairs with no charge typically start about ' + near(M.start[5][2], 10) + ' km apart, rotating or not. The farthest is ' + near(Math.max(M.start[5][4], M.start[6][4]), 10) + ' km. Circling charges give off electromagnetic waves as well as gravitational ones, so charged pairs can start up to ' + near(M.start[7][4], 10) + ' km apart and still collide on time.');
  text('learn2', 'Every hole ends up spinning, even when neither star did. The circling itself does it. Two stars with no rotation leave a hole with an estimated ' + whole(M.spin[5][0] * 100) + ' to ' + whole(M.spin[5][4] * 100) + '% of the most spin a hole can have.');
  var pickBox = document.querySelector('.pick');
  pickBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; pick = Number(b.dataset.k); pickBox.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); charts(); numbers(); });
  document.querySelectorAll('.see').forEach(function (b) {
    b.addEventListener('click', function () {
      var n; do n = Math.floor(Math.random() * I.TOTAL); while (I.groupOf(n) !== Number(b.dataset.k));
      go(n, REAL - 30); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
  });
  scrub.addEventListener('pointerdown', function () { dragging = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { scrub.addEventListener(n, function () { dragging = false; }); });
  scrub.addEventListener('input', function () { go(where().n, Number(scrub.value)); });
  el('live').addEventListener('click', function () { skip = null; look.yaw = look.pitch = 0; words = ''; tick(); });
  el('sound').addEventListener('click', function () { var on = Wave.toggle(); this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'Sound off' : 'Sound on'; tick(); });
  var full = el('full'); if (!stage.requestFullscreen) full.hidden = true;
  full.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().catch(function () { /* not allowed here */ }); });
  document.addEventListener('fullscreenchange', function () { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
  var hold = null;
  sky.addEventListener('pointerdown', function (e) { hold = [e.clientX, e.clientY]; sky.setPointerCapture(e.pointerId); });
  sky.addEventListener('pointermove', function (e) { if (!hold) return; look.yaw -= (e.clientX - hold[0]) / sky.clientWidth * 2.4; look.pitch = Math.max(-1.3, Math.min(1.3, look.pitch + (e.clientY - hold[1]) / sky.clientHeight * 1.6)); hold = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { sky.addEventListener(n, function () { hold = null; }); });
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { seen = v[v.length - 1].isIntersecting; }).observe(stage);
  window.addEventListener('resize', charts);
  if (document.fonts) document.fonts.ready.then(charts);

  window.Show = { go: go, view: function () { return view; }, draw: draw };        // handy for testing from the console: Show.go(number, second)
  numbers(); tick(); setInterval(tick, 100); requestAnimationFrame(frame);
})();
