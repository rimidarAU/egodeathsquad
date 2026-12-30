/* Runs the hour: 52 minutes in real time until the astronaut sees the stars touch, 80 seconds replaying the last 40 ms, 30 seconds of collapse,
   64 seconds of falling into the hole, then the five-minute break. The clock is UTC, so every viewer is at the same second. */
(function () {
  'use strict';
  var I = window.Pair, A = window.Plunge, M = window.FALLEN, C = I.C, REAL = 3120, TOUCH = 3200, DROP = 3230, GONE = 3294, BREAK = 3300, LAST = 0.04;
  function el(id) { return document.getElementById(id); }
  var stage = el('stage'), sky = el('sky'), bump = el('bump'), map = el('map'), dist = el('ends'), scrub = el('scrub');
  var KIND = ['simple', 'rotating', 'charged', 'rotating and charged'], INK = '#1b0c05', ORANGE = '#f4701f', CREAM = '#fff3df', FONT = '"Sofia Sans", sans-serif';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  /* ---------- which run, and when ---------- */
  var made = {}, skip = null;
  function run(n) {
    if (!made[n]) {
      if (Object.keys(made).length > 30) made = {};
      var s = made[n] = A.make(n), d = s.dir, k = d[2], u = [-k * d[0], -k * d[1], 1 - k * k], z = Math.hypot(u[0], u[1], u[2]) || 1;
      s.up = u.map(function (v) { return v / z; }); s.right = View.cross(d.map(function (v) { return -v; }), s.up); s.own0 = A.watch(s.pair.M, s.start, s.rTouch); s.own1 = A.watch(s.pair.M, s.start, s.rHole);
    }
    return made[n];
  }
  function where() {
    var now = Date.now() / 1000, hour = Math.floor(now / 3600);
    if (!skip) return { n: I.forHour(hour), next: I.forHour(hour + 1), sec: now % 3600 };
    var s = skip.at + now - skip.from;
    if (s >= 3600) { skip = null; return where(); }
    return { n: skip.n, next: I.forHour(hour), sec: s };           // after a replay, the live fall comes back
  }
  function go(n, sec) { skip = { n: n, at: Math.max(0, Math.min(3599, sec)), from: Date.now() / 1000 }; look.x = look.y = 0; words = ''; tick(); }
  /* everything about one moment. r: km from the middle. own: seconds on the astronaut's watch since contact came into view. x: how deep into the plunge, in units of the hole's mass */
  function moment(s, sec) {
    var f = s.pair, m = { sec: sec }, t, z, lo, hi, i, mid;
    if (sec < DROP) {
      t = sec < REAL ? s.tTouch + (sec - REAL) * C : sec < TOUCH ? s.tTouch - LAST * C * (TOUCH - sec) / (TOUCH - REAL) : s.tTouch + (s.tHole - s.tTouch) * (sec - TOUCH) / (DROP - TOUCH);
      m.r = A.where(s, t); m.own = (A.watch(f.M, s.start, m.r) - s.own0) / C; m.ago = (t - s.lag(m.r)) / C; m.speed = A.speed(s, m.r);     // ago: when the light now arriving set out, seconds from contact
    } else {
      z = Math.min(1, (sec - DROP) / (GONE - DROP)); lo = s.path[0].r; hi = s.end; m.x = Math.exp(Math.log(lo) + (Math.log(hi) - Math.log(lo)) * Math.pow(z, 1.5) * (1.12 - 0.12 * z));
      m.r = m.x * s.unit; m.tau = A.tauAt(s, m.x); m.own = (s.own1 - s.own0 + m.tau * s.unit) / C; m.ago = f.wait * 1e-3; m.speed = m.x > 2.2 ? A.speed(s, m.r) : 1;
    }
    m.left = Math.max(0, -m.ago); m.e = I.state(f, m.left); return m;
  }
  function slowed(s, sec) { return sec < REAL ? 1 : 1 / Math.max(1e-12, moment(s, Math.min(GONE, sec + 0.05)).own - moment(s, Math.min(GONE - 0.1, sec - 0.05)).own) * 0.1; }

  /* ---------- words and numbers ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function whole(n) { return Math.round(n).toLocaleString('en-AU'); }
  function near(n, k) { return whole(Math.round(n / k) * k); }
  function sig(n, d) { var k = Math.pow(10, Math.floor(Math.log10(Math.max(n, 1e-9))) - d + 1); return n < 10 ? n.toFixed(n < 1 ? 2 : 1) : near(n, Math.max(1, k)); }
  function ms(s) { return (s * 1e3).toFixed(s < 0.01 ? 1 : 0) + ' ms'; }
  function us(s) { return s > 1e-3 ? (s * 1e3).toFixed(2) + ' ms' : (s * 1e6).toFixed(s < 1e-5 ? 1 : 0) + ' millionths of a second'; }
  function suns(s) { return s.toFixed(2) + ' Suns'; }
  function km(r) { return (r < 100 ? r.toFixed(1) : r < 2e4 ? whole(r) : near(r, 100)) + ' km'; }
  function tonnes(n) { return sig(n / 9806.65, 2) + ' tonnes'; }

  function say(s, m) {
    var f = s.pair, sec = m.sec, left = REAL - sec, r = m.r;
    if (sec >= GONE) return 'Nobody knows what is down here';
    if (sec >= DROP) {
      if (m.x < s.rp) return m.x > s.rp * 0.75 ? 'You have crossed the horizon. There is no way back' : 'Still falling. Every way forward leads deeper in';
      if (m.x < 6) return 'Space itself is being dragged round, and you with it';
      if (m.x < 16) return 'The dark disc looks bigger than the hole. Light that passes too close never gets out';
      return sec < DROP + 10 ? 'Two stars were there. Now nothing is, and it’s pulling you in' : 'Your end nearest the hole is pulled harder. The stretch is worth ' + tonnes(A.stretch(f.M, r));
    }
    if (sec >= TOUCH) return sec < TOUCH + 10 ? 'Contact. This light is ' + ms(r / C) + ' old' : sec < DROP - 9 ? 'Together they’re too heavy to be a star' : 'It falls into itself, and the light goes with it';
    if (sec >= REAL) {
      if (sec < REAL + 12) return 'That was it. Here it is again, 2,000 times slower';
      if (sec < REAL + 38) return 'They circle more than ' + near(Math.floor(m.e.turns / 50) * 50, 1) + ' times a second';
      if (sec < TOUCH - 14) return 'Each lap shakes space, and the shaking passes through you';
      return 'One star is about to merge into the other';
    }
    if (left < 3) return 'Now';
    if (left < 20) return 'Watch closely. The end is faster than a blink';
    if (left < 60) return 'Less than a minute until they touch';
    if (sec < 25) return 'You are the astronaut. Those rings are two neutron stars';
    var lines = ['They circle ' + m.e.turns.toFixed(1) + ' times a second, too fast to see, so each star is a ring',
      'You are falling towards them. You were let go almost at rest',
      'Gravity pulls you as hard as ' + tonnes(A.MASS * f.M * C * C * 1000 / (r * r)) + ' would weigh on Earth. Falling, you feel none of it',
      'This light left the stars ' + (r / C).toFixed(1) + ' seconds ago',
      'Without your visor’s zoom, that orbit would look as wide as a 10-cent coin ' + whole(0.0236 * r / m.e.r) + ' metres away',
      'You weigh 300 kg, suit included. They weigh ' + suns(f.a.ms + f.b.ms),
      'The stars behind the pair are in the wrong places. Gravity has bent their light',
      'You’re drifting sideways, too. It won’t be enough to miss'];
    if (f.a.q || f.b.q) lines.push(f.a.q && f.b.q ? f.a.q * f.b.q > 0 ? 'Their charges match, so they push each other apart. Gravity pulls harder' : 'Their charges are opposite, so they pull each other together' : 'One star is charged. You aren’t, so it can’t push you away');
    if (f.a.spin && f.b.spin) lines.push('The orange star rotates ' + whole(Math.abs(f.a.spin)) + ' times a second, the blue one ' + whole(Math.abs(f.b.spin)));
    if (!f.a.type && !f.b.type) lines.push('No rotation and no charge. Gravity does all of this');
    return lines[Math.floor(sec / 40) % lines.length];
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
  function who(f) { return 'Orange star: ' + KIND[f.a.type] + ', ' + suns(f.a.ms) + '. Blue star: ' + KIND[f.b.type] + ', ' + suns(f.b.ms); }
  var dragging = false;
  function tick() {
    var w = where(), s = run(w.n), sec = w.sec, inBreak = sec >= BREAK, m = moment(s, Math.min(sec, GONE)), g = inBreak ? run(w.next) : s, line;
    m.sec = sec; stage.classList.toggle('bumper', inBreak); sky.hidden = inBreak; bump.hidden = !inBreak;
    line = inBreak ? (skip ? 'This replay ends in ' : 'The next fall begins in ') + mmss(I.HOUR - sec) : say(s, m);
    if (line !== words) { el('line').setAttribute('aria-live', inBreak || line.replace(/[\d.,]/g, '') === words.replace(/[\d.,]/g, '') ? 'off' : 'polite'); text('line', line); }      // a number ticking over is not read out
    words = line;
    text('kind', (inBreak ? skip ? 'Live this hour. ' : 'Next. ' : '') + who(g.pair));
    var v = whole(m.speed * C) + ' km/s', d = km(m.r);
    if (inBreak) facts([['Simulation', 'No. ' + whole(g.n + 1) + ' of 10,000,000'], ['Distance at the start', near(g.start, 1000) + ' km'], ['Black hole’s mass (estimate)', suns(g.pair.hole.m)]]);
    else if (sec >= DROP && m.x < s.rp) facts([['Since the horizon', us((m.tau - s.cross) * s.unit / C)], ['Until the equations stop', us((s.last - m.tau) * s.unit / C)], ['Mass added to the hole', '300 kg']]);
    else if (sec >= DROP && m.x < 12) facts([['You to its middle', d], ['Horizon to its middle', km(s.rp * s.unit)], ['You cross in', us((s.cross - m.tau) * s.unit / C)]]);
    else if (sec >= TOUCH) facts([['You to its middle', d], ['You’re falling at', v], ['Stretching your 300 kg', tonnes(A.stretch(s.pair.M, m.r))]]);
    else facts([['You to the stars', d], ['You’re falling at', v], ['Star to star', km(m.e.r)], sec < REAL ? ['They touch in', mmss(Math.ceil(REAL - sec))] : ['Time left', ms(m.left)]]);
    if (!dragging) scrub.value = sec;
    scrub.setAttribute('aria-valuetext', mmss(sec) + (inBreak ? ', break' : sec < REAL ? ', real time' : ', slow motion'));
    var slow = inBreak || sec < REAL || sec >= GONE ? 0 : slowed(s, sec);
    text('clock', mmss(sec) + (slow ? ', time slowed ' + sig(slow, 2) + ' times' : !inBreak && sec >= GONE ? ', time stopped' : '')); text('mode', (skip ? 'Not live' : 'Live') + '. Simulation no. ' + whole(s.n + 1)); el('live').hidden = !skip;
    hear(s, m, inBreak);
    if (shown !== s.n + ':' + Math.floor(sec / 5)) { shown = s.n + ':' + Math.floor(sec / 5); charts(); }
  }
  function hear(s, m, inBreak) {
    if (!window.Wave || !Wave.on) return;
    var sec = m.sec, loud = sec < REAL ? 0.35 + 0.65 * smooth(REAL - 200, REAL, sec) : sec < TOUCH ? smooth(REAL, REAL + 2, sec) : 1 - smooth(DROP - 10, DROP + 4, sec);
    Wave.set(2 * m.e.turns * Math.sqrt((1 + m.speed) / (1.0001 - Math.min(m.speed, 0.5))) * (1 + 0.25 * smooth(TOUCH, DROP, sec)), loud, inBreak, sec);
  }

  /* ---------- the view ---------- */
  var view = null, scale = 0.6, slow = 0, fast = 0, before = 0, seen = true, look = { x: 0, y: 0 };
  try { view = window.View && new View(sky); if (view && !view.gl) view = null; } catch (x) { view = null; if (window.console) console.error(x); }
  if (!view) { sky.classList.add('blank'); el('noview').hidden = false; }
  /* phones sometimes stop and restart their 3D graphics: carry on when they come back */
  sky.addEventListener('webglcontextlost', function (e) { e.preventDefault(); view = null; });
  sky.addEventListener('webglcontextrestored', function () { try { view = new View(sky); if (!view.gl) view = null; } catch (x) { view = null; } });
  function draw(s, sec) {
    var f = s.pair, m = moment(s, Math.min(sec, GONE)), t = calm ? 0 : sec, gap = m.e.r, tall = sky.clientWidth < sky.clientHeight, p = f.look * 6.28, sink = smooth(TOUCH, DROP, sec), deep = smooth(DROP, GONE, sec), k, z;
    k = 40 * Math.pow(Math.max(1, gap / 25), 0.75); if (sec >= DROP) k = 40 * Math.pow(m.r / s.rHole, 0.3); z = k / m.r; z = z / Math.sqrt(1 + z * z / 1.1);
    var o = { zoom: z, D: m.r, gap: gap, beta: m.speed, sink: sink, blur: sec < REAL || calm, time: sec % 1000, seed: Math.floor(f.look * 97), roll: 0.16 * Math.sin(t / 53 + p) + (calm ? 0 : 0.9 * deep * deep), look: [look.x * z, look.y * z],
      mid: tall ? [0, sky.clientHeight < 600 ? 0.42 : 0.62] : [0, 0.2], spd: 2 * Math.PI * m.e.turns * gap / C,
      crack: smooth(TOUCH - 6, TOUCH + 6, sec), heat: 0.3 * smooth(TOUCH - 5, TOUCH + 3, sec) + 0.8 * sink, dim: 1 - smooth(DROP - 13, DROP - 1, sec), rot: [0, 0], phase: 0, white: 0, glow: 40 * Math.pow(gap / 1165, 0.6) };
    if (sec >= REAL && !calm) { var gone = Math.max(0, m.ago), own = m.left - gone; o.phase = (-m.e.phase + 2 * Math.PI * m.e.turns * gone) % (2 * Math.PI); o.rot = [(-2 * Math.PI * f.a.spin * own) % (2 * Math.PI), (-2 * Math.PI * f.b.spin * own) % (2 * Math.PI)]; }
    if (calm && sec >= REAL) { o.blur = sec < TOUCH - 8; }
    var on = o.dim; o.lamp = [0.95 + 0.15 * sink, 0.80 - 0.1 * sink, 0.86 - 0.3 * sink]; o.shine = on * (0.95 + 0.35 * smooth(TOUCH - 5, TOUCH + 3, sec)) + 0.16 * deep;
    o.white = sec < 3 ? 1 - smooth(0, 3, sec) : sec < REAL ? smooth(REAL - 1.2, REAL - 0.1, sec) : sec < REAL + 2.5 ? 1 - smooth(REAL, REAL + 2.5, sec) : smooth(GONE - 5, GONE, sec);
    view.start(); view.common(o);
    if (sec < DROP + 3) view.pair(s, o);
    if (sec >= DROP) view.hole(s, A.plunge(s, m.x), o, smooth(DROP, DROP + 3, sec));
  }
  function size(c, k) { var w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || now - before < 38) return;
    var gap = now - before; before = now;
    var w = where();
    if (w.sec >= BREAK) { if (!bump.hidden) breakPicture(w); return; }
    if (!view || sky.hidden) return;
    /* draw as finely as this device manages at about 20 pictures a second */
    if (gap < 500) { slow = gap > 75 ? slow + 1 : Math.max(0, slow - 0.5); fast = gap < 52 ? fast + 1 : 0; }
    if (slow > 6 && scale > 0.2) { scale = Math.max(0.2, scale * 0.8); slow = 0; fast = -400; } else if (fast > 60 && scale < 1.4) { scale = Math.min(1.4, scale * 1.15); fast = 0; }
    size(sky, scale); draw(run(w.n), w.sec);
  }

  /* ---------- the merged runs ---------- */
  var CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', clouds = {}, pick = 4;
  function cloudOf(set, k, ink) {
    var id = set + k + ink; if (clouds[id]) return clouds[id];
    var s = M[set][k], R = set === 'plan' ? M.high : M.rows, n = s.length / R, c = document.createElement('canvas'), x, d; c.width = n; c.height = R; x = c.getContext('2d'); d = x.createImageData(n, R);
    for (var m = 0; m < n; m++) for (var b = 0; b < R; b++) { var i = ((R - 1 - b) * n + m) * 4; d.data[i] = ink[0]; d.data[i + 1] = ink[1]; d.data[i + 2] = ink[2]; d.data[i + 3] = CODE.indexOf(s[m * R + b]) * 4; }
    x.putImageData(d, 0, 0); return clouds[id] = c;
  }
  var DARK = [27, 12, 5], GOLD = [255, 200, 69];
  /* one plunge from above the hole, turned to come in from the left, in km */
  function track(s) { if (s.track) return s.track; var c = -Math.cos(s.lon), d = -Math.sin(s.lon), a = [], p = s.path, i, j, q; for (i = 0; i < p.length - 1; i++) for (j = 0; j < 4; j++) { q = A.plunge(s, p[i].r * Math.pow(p[i + 1].r / p[i].r, j / 4)); a.push([(c * q.x[0] + d * q.x[1]) * s.unit, (c * q.x[1] - d * q.x[0]) * s.unit, q.r]); } return s.track = a; }
  /* the plan, drawn so that top to bottom is 60 km and the right edge is 30 km past the middle */
  function plan(x, k, ink, X, Y, W, H) {
    var c = cloudOf('plan', k, ink), z = H / (M.high * M.cell), px = Math.min(c.width - 1, W / z / M.cell);
    var x0 = Math.max(0, Math.floor(W - px * M.cell * z)), from = X + x0;
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, c.width - (W - x0) / (M.cell * z), 0, (W - x0) / (M.cell * z), c.height, from, Y, W - x0, H);
    if (x0) x.drawImage(c, 1, 0, 1, c.height, X, Y, x0, H);                        // very wide pictures: carry the cloud on to the left edge
    return function (a) { return [X + W - 30 * z + a[0] * z, Y + H / 2 - a[1] * z]; };
  }
  function trace(x, s, at, upTo) { var a = track(s), i, p = null, n = a.length; x.beginPath(); for (i = 0; i < n && a[i][2] >= upTo; i++) { p = at(a[i]); x.lineTo(p[0], p[1]); } x.stroke(); return p; }
  function planChart() {
    if (!map.clientWidth) return;
    var k = Math.min(2, window.devicePixelRatio || 1); size(map, k);
    var x = map.getContext('2d'), w = map.clientWidth, h = map.clientHeight, W = where(), s = run(W.n), m = moment(s, Math.min(W.sec, GONE)), z = h / 60, at, o, e, hole = s.unit * z * Math.sqrt(s.rp * s.rp + s.pair.hole.a * s.pair.hole.a), above; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);      // hole: the horizon as the paths measure it, seen from above
    at = plan(x, pick, DARK, 0, 0, w, h); o = at([0, 0]);
    x.strokeStyle = INK; x.lineWidth = 2; x.setLineDash([8, 6]); x.beginPath(); x.arc(o[0], o[1], hole, 0, 7); x.stroke(); x.setLineDash([]);
    x.strokeStyle = ORANGE; x.lineWidth = 5; x.lineJoin = 'round'; trace(x, s, at, 0);
    if (W.sec >= DROP && W.sec < BREAK) { x.save(); x.globalAlpha = 0; e = trace(x, s, at, m.x); x.restore(); if (e && e[0] > 0) { x.beginPath(); x.arc(e[0], e[1], 10, 0, 7); x.fillStyle = ORANGE; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); } }
    x.fillStyle = INK; x.font = '600 15px ' + FONT; x.textAlign = 'right'; above = Math.max(20, o[1] - hole - 14); x.fillText('The edge of this run’s hole', w - 4, above); x.textAlign = 'left'; x.fillText('Falling in', 0, 18);
    x.lineWidth = 2; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, h - 12); x.lineTo(20 * z, h - 12); x.stroke(); x.fillText('20 km', 0, h - 20);
  }
  /* one fall against time, drawn up to the fraction `to` of the 52 minutes; gives back where it ends */
  function fallLine(x, s, to, X, Y, W, H) {
    var i, y, p, q, z, end; if (!s.line) { s.line = []; for (i = 0; i <= 160; i++) { y = 1 - Math.pow(1 - i / 160, 3); s.line.push([y, A.where(s, s.tTouch - (1 - y) * REAL * C) / M.far]); } }
    x.beginPath(); for (i = 0; i <= 160 && s.line[i][0] <= to; i++) x.lineTo(X + W * s.line[i][0], Y + H * (1 - s.line[i][1]));
    p = s.line[Math.max(0, i - 1)]; q = s.line[Math.min(160, i)]; z = q[0] > p[0] ? (to - p[0]) / (q[0] - p[0]) : 0; end = [X + W * (p[0] + z * (q[0] - p[0])), Y + H * (1 - p[1] - z * (q[1] - p[1]))];
    x.lineTo(end[0], end[1]); x.stroke(); return end;
  }
  function distChart() {
    if (!dist.clientWidth) return;
    var k = Math.min(2, window.devicePixelRatio || 1); size(dist, k);
    var x = dist.getContext('2d'), w = dist.clientWidth, h = dist.clientHeight, T = 26, H = h - T - 34, W = where(), s = run(W.n), c = cloudOf('dist', 0, GOLD), i, y; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    x.imageSmoothingEnabled = true; x.drawImage(c, 0.5, 0, c.width - 1, c.height, 0, T, w, H); x.fillStyle = CREAM; x.strokeStyle = CREAM; x.font = '600 15px ' + FONT; x.lineWidth = 2;
    [[1391000, 'The width of the Sun, 1,391,000 km', 1], [384400, 'From Earth to the Moon, 384,400 km', 0], [0, '', 0]].forEach(function (v) { y = T + H * (1 - v[0] / M.far); x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); x.textAlign = v[2] ? 'right' : 'left'; x.fillText(v[1], v[2] ? w : 0, y - 9); });
    [0, 15, 30, 45, 52].forEach(function (m, i) { if (m === 45 && w < 520) return; x.textAlign = i ? m === 52 ? 'right' : 'center' : 'left'; x.fillText(i ? m + ' min' : 'Start', w * m / 52, h - 8); });
    x.strokeStyle = ORANGE; x.lineWidth = 5; x.lineJoin = 'round'; fallLine(x, s, 1, 0, T, w, H);
    if (W.sec <= REAL) { x.beginPath(); x.arc(Math.max(11, Math.min(w - 11, w * W.sec / REAL)), T + H * (1 - moment(s, W.sec).r / M.far), 10, 0, 7); x.fillStyle = ORANGE; x.fill(); x.lineWidth = 3; x.stroke(); }
  }
  function charts() { planChart(); distChart(); }
  /* the break, as on the other pages: the ten million as a cloud, with single falls drawn through it. The two charts take turns, 20 seconds each */
  var slots = []; function chosen(k) { return Math.floor(I.hash(k, Math.floor(Date.now() / 36e5) & 1023) * I.TOTAL); }
  /* wide: km. Falls that come in from nearly straight above the hole would start in the middle of the picture, so the last-stretch chart swaps them for the next run that does not */
  function slot(n, i, wide) {
    var id = n + ':' + Math.round(wide), j; if (slots[i] && slots[i].id === id) return slots[i].s;
    var s = A.make(n); for (j = 1; j < 12 && Math.cos(s.lat) * s.rHole < wide; j++) s = A.make((n + j) % I.TOTAL);
    slots[i] = { id: id, s: s }; return s;
  }
  function breakPicture(w) {
    var k = Math.min(1.5, window.devicePixelRatio || 1); size(bump, k);
    var x = bump.getContext('2d'), W = bump.clientWidth, H = bump.clientHeight, t = w.sec - BREAK, low = H < 500 || W < 380, top = low ? 62 : 80, h = Math.max(40, Math.min(H * (W < 820 ? 0.36 : 0.42), document.querySelector('.now').offsetTop - top - 40)), i,      // the chart and its caption end above the words
       part = Math.floor(t / 20) % 2, c, at, end;
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#ffc845'; x.fillRect(0, 0, W, H); x.imageSmoothingEnabled = true; x.globalAlpha = 0.6;
    if (part) { at = plan(x, 4, DARK, 0, top, W, h); x.globalAlpha = 1; [[top, 1], [top + h, -1]].forEach(function (e) { var g = x.createLinearGradient(0, e[0], 0, e[0] + e[1] * h * 0.3); g.addColorStop(0, 'rgba(255,200,69,1)'); g.addColorStop(1, 'rgba(255,200,69,0)'); x.fillStyle = g; x.fillRect(0, e[1] > 0 ? top - 1 : top + h * 0.7, W, h * 0.3 + 1); }); } else { c = cloudOf('dist', 0, DARK); x.drawImage(c, 0.5, 0, c.width - 1, c.height, 0, top, W, h); }
    x.globalAlpha = 1; x.lineJoin = 'round'; x.lineCap = 'round'; x.save(); x.beginPath(); x.rect(0, 0, W, top + h + 9); x.clip();
    for (i = 0; i < 9; i++) {
      var life = 12, q = (t - i * life / 9) / life, born = Math.floor(q), p = q - born, s = slot(chosen(born * 9 + i + 99), i, part ? 60 * W / h : 0), go_ = calm ? 1 : Math.min(1, p * 1.12);
      x.globalAlpha = calm ? 1 : 1 - smooth(0.86, 1, p); x.strokeStyle = i % 3 ? ORANGE : CREAM; x.lineWidth = i % 3 ? 4 : 5;
      end = part ? trace(x, s, at, 26 * Math.pow(s.end / 26, go_)) : fallLine(x, s, go_, 0, top, W, h);
      if (end) { x.beginPath(); x.arc(end[0], end[1], low ? 6 : 9, 0, 7); x.fillStyle = INK; x.fill(); }
    }
    x.restore(); x.globalAlpha = 1; x.fillStyle = INK; x.font = '700 ' + (low ? 15 : 18) + 'px ' + FONT; x.textAlign = 'left'; x.fillText(part ? 'All 10,000,000 falls: into the hole' : 'All 10,000,000 falls: the 52 minutes', Math.max(18, W * 0.05), top + h + 28);
    x.fillRect(0, H - 8, W * t / 300, 8);
  }

  /* ---------- controls ---------- */
  function list(box, rows) { box.textContent = ''; rows.forEach(function (v) { var d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = v[0]; n.textContent = v[1]; d.append(t, n); box.append(d); }); }
  function numbers() { list(el('big'), [['Astronauts that missed the hole', whole(M.failed)], ['Typical distance when they see contact', near(M.see[pick][2], 10) + ' km'], ['Typical time from that sight to the horizon', M.left[pick][2].toFixed(1) + ' ms']]); }
  text('learn1', 'The stars’ rotation and charge hardly change your fall. The typical starting distance is ' + near(M.start[0][2], 1000) + ' km when both stars are simple and ' + near(M.start[3][2], 1000) + ' km when both are rotating and charged. You carry no charge, so only their weight matters until the last few dozen kilometres.');
  text('learn2', 'Your 300 kg doesn’t change it either, because everything falls alike. It only sets the forces. When contact comes into view, the stretch across your suit is typically ' + near(M.pull[4][2] / 9806.65, 1) + ' tonnes’ weight, and the passing wave lengthens you by up to about ' + M.wave[4][2].toFixed(1) + ' mm.');
  var pickBox = document.querySelector('.pick');
  pickBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; pick = Number(b.dataset.k); pickBox.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); charts(); numbers(); });
  document.querySelectorAll('.see').forEach(function (b) {
    b.addEventListener('click', function () {
      var n; do n = Math.floor(Math.random() * I.TOTAL); while (I.groupOf(n) !== Number(b.dataset.k));
      go(n, REAL - 20); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
  });
  scrub.addEventListener('pointerdown', function () { dragging = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { scrub.addEventListener(n, function () { dragging = false; }); });
  scrub.addEventListener('input', function () { go(where().n, Number(scrub.value)); });
  el('live').addEventListener('click', function () { skip = null; look.x = look.y = 0; words = ''; tick(); });
  if (!window.Wave) el('sound').hidden = true;                                     // the sound file didn't load
  el('sound').addEventListener('click', function () { var on = Wave.toggle(); this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'Sound off' : 'Sound on'; tick(); });
  var full = el('full'); if (!stage.requestFullscreen) full.hidden = true;
  full.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().catch(function () { /* not allowed here */ }); });
  document.addEventListener('fullscreenchange', function () { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
  var hold = null;
  sky.addEventListener('pointerdown', function (e) { hold = [e.clientX, e.clientY]; sky.setPointerCapture(e.pointerId); });
  sky.addEventListener('pointermove', function (e) { if (!hold) return; var c = function (v) { return Math.max(-1.5, Math.min(1.5, v)); }, k = 2 / Math.min(sky.clientWidth, sky.clientHeight * 1.25); look.x = c(look.x - (e.clientX - hold[0]) * k); look.y = c(look.y + (e.clientY - hold[1]) * k); hold = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { sky.addEventListener(n, function () { hold = null; }); });
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { seen = v[v.length - 1].isIntersecting; }).observe(stage);
  window.addEventListener('resize', charts);
  if (document.fonts) document.fonts.ready.then(charts);

  numbers(); tick(); setInterval(tick, 100); requestAnimationFrame(frame);
  window.Show = { go: go, view: function () { return view; }, draw: draw, run: run, moment: moment, quiet: function () { seen = false; } };      // last, because late.js takes it to mean that everything worked
})();
