/* Runs the hour: 55 minutes from the outer horizon to the inner one, then the five-minute break. The clock is UTC, so every viewer is at the same second.
   Minutes 0 to 45 are in real time. After that, time is slowed without limit, as inner.js explains, down to the Planck time. Then come the guesses. */
(function () {
  'use strict';
  var I = window.Inner, M = window.MERGED;
  function el(id) { return document.getElementById(id); }
  var stage = el('stage'), sky = el('sky'), bump = el('bump'), map = el('map'), fork = el('fork'), scrub = el('scrub');
  var NAMES = ['Spinning black hole', 'Charged black hole', 'Spinning, charged black hole'];
  var GUESS = ['Guess 1 of 3: nothing happens here, and you pass through', 'Guess 2 of 3: one last infinite jolt, perhaps over too fast to hurt you', 'Guess 3 of 3: space stretches and squeezes in turn until it ends'];
  var INK = '#1b0c05', ORANGE = '#f4701f', CREAM = '#fff3df', FONT = '"Sofia Sans", sans-serif';
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- which fall, and when ---------- */
  var made = {}, hours = {}, skip = null;
  function fall(n) { if (!made[n]) { if (Object.keys(made).length > 30) made = {}; made[n] = I.make(n); } return made[n]; }
  function hourly(h) { if (hours[h] === undefined) hours[h] = I.forHour(h); return hours[h]; }
  function where() {
    var now = Date.now() / 1000, hour = Math.floor(now / 3600);
    if (!skip) return { n: hourly(hour), next: hourly(hour + 1), sec: now % 3600 };
    var s = skip.at + now - skip.from;
    if (s >= 3600) { skip = null; return where(); }
    return { n: skip.n, next: hourly(hour + 1), sec: s };
  }
  function go(n, sec) { skip = { n: n, at: Math.max(0, Math.min(3599, sec)), from: Date.now() / 1000 }; look.yaw = look.pitch = 0; words = ''; tick(); }

  /* ---------- words and numbers ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function whole(n) { return Math.round(n).toLocaleString('en-AU'); }
  function sup(n) { return String(n).replace(/[-0-9]/g, function (c) { return c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]; }); }
  function sci(v) { var e = Math.floor(Math.log10(v)), m = v / Math.pow(10, e); if (m >= 9.95) { m = 1; e++; } return m.toFixed(1) + ' × 10' + sup(e); }
  function km(v) { return v >= 1e6 ? whole(v / 1e6) + ' million km' : v >= 1e4 ? whole(Math.round(v / 1e3) * 1e3) + ' km' : whole(v) + ' km'; }
  function shift(w) { return Math.abs(w - 1) < 0.05 ? 'Unchanged' : w < 1 ? (1 / w).toFixed(1) + ' times redder' : (w < 100 ? w.toFixed(1) : w < 1e6 ? whole(w) : sci(w)) + ' times bluer'; }
  function little(s) { return s >= 60 ? mmss(s) : s >= 1 ? s.toFixed(1) + ' seconds' : s >= 1e-3 ? (s < 0.01 ? (s * 1e3).toFixed(1) : whole(s * 1e3)) + ' thousandths of a second' : sci(s) + ' seconds'; }
  /* measured by the light reaching you, which for a few falls against the spin left slightly earlier than at the start */
  function past(s) { return s < 60 ? 'Hardly any' : s < 5400 ? whole(s / 60) + ' minutes' : s < 172800 ? (s / 3600).toFixed(1) + ' hours' : (s / 86400).toFixed(1) + ' days'; }

  function say(f, e, sec) {
    var to = f.cross - sec, i = Math.floor(sec / 40), w = e.w0;
    if (sec >= I.STOP) return sec < I.STOP + 6 ? 'Nobody knows what happens now' : GUESS[f.guess];
    if (sec >= I.SLOW) {
      if (sec < I.SLOW + 14) return 'Five seconds left. From here, time slows so you can see them';
      var burn = I.burn(f), over = e.left < burn, since = over ? I.C * Math.log(burn / e.left) : 0;
      if (over && since < 24) return since < 12 ? 'The faint afterglow of the Big Bang alone would have killed you by now' : 'No body could last to here. The view carries on without you';
      if (f.bright) {
        if (w < 400) return 'Most of the light from outside is squeezing into one spot';
        if (w < 1e4) return 'The afterglow of the Big Bang, too cold to see, is lighting up';
        if (w < 1e9) return 'The outside sky is brighter and bluer with every heartbeat';
        if (w * 6.34e-4 > 1.22e28) return 'One speck of light now carries more energy than a lightning bolt';
        if (w * 6.34e-4 > 3.2e20) return 'Each speck of light now beats the strongest cosmic ray ever caught';
        if (w * 6.34e-4 > 1.36e13) return 'Each speck of light now outdoes our biggest particle collider';
        return w > 1e12 && i % 2 ? 'No body or machine could survive this light' : 'Even the coldest light in the universe is now gamma rays';
      }
      if (!over && burn) return 'Some starlight was swung right round by the spin. It meets you from below';
      return ['The stars overhead have stopped changing. The danger is below you', burn ? 'Light from below meets you head on, bluer without limit' : 'Light from inside the hole meets you head on, bluer without limit', 'Each step closer takes less time. The horizon is still ahead', burn && e.left < 4e-29 ? 'By about now, the light’s own gravity outweighs the hole’s pull' : 'Every second here now holds less time than the one before'][i % 4];
    }
    if (to > 0) {
      if (to < 60) return 'Less than a minute to the outer horizon';
      if (sec < 60) return 'You start just above the outer horizon, already falling fast';
      return ['Everything ahead is black. No light gets out of there', f.a ? 'The hole’s spin is dragging you around with it' : 'Your body carries no charge, so the hole’s charge can’t push you away', 'You are weightless. Nothing pushes on you as you fall'][i % 3];
    }
    if (to > -40) return 'You have crossed the outer horizon. You felt nothing';
    if (sec > I.SLOW - 300) return f.bright ? 'You are swinging towards the bright side of the inner horizon' : 'You are heading for the still side of the inner horizon';
    return ['Between the horizons, inward is no longer a direction. It is the future', 'Light from the stars still reaches you. Yours will never reach them', f.a ? 'Space itself is falling, and turning as it falls' : 'Space itself is falling, and carrying you with it', 'Deeper in, the pull begins to push back. That is what makes a second horizon'][i % 4];
  }
  var words = '', shown = '';
  /* the font draws some raised digits in another style, so powers of ten are ordinary digits made small and raised */
  function put(x, s) {
    if (x.dataset.s === s) return; x.dataset.s = s; x.textContent = '';
    s.split(/([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/).forEach(function (p, i) {
      if (!(i % 2)) return x.append(p);
      var u = document.createElement('sup'); u.textContent = p.replace(/./g, function (c) { return c === '⁻' ? '−' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c); }); x.append(u);
    });
  }
  function text(id, s) { put(el(id), s); }
  function facts(list) {
    var key = list.map(function (x) { return x[0]; }).join('|'), box = el('facts');
    if (box.dataset.key !== key) {
      box.dataset.key = key; box.textContent = '';
      list.forEach(function (x) { var d = document.createElement('div'), t = document.createElement('dt'); t.textContent = x[0]; d.append(t, document.createElement('dd')); box.append(d); });
    }
    list.forEach(function (x, i) { put(box.children[i].lastChild, x[1]); });
  }
  var dragging = false;
  function tick() {
    var w = where(), f = fall(w.n), sec = w.sec, inBreak = sec >= I.FALL, g = inBreak ? fall(w.next) : f, e = I.state(f, Math.min(sec, I.STOP)), over = sec >= I.STOP;
    var V = window.View && View.eye(f, e), big = V ? Math.exp(V.h - View.drawn(f, V)) : 1, lens = big > 1.05 ? [['Outside sky magnified', (big < 10 ? big.toFixed(1) : big < 1e4 ? whole(big) : sci(big)) + ' times']] : [];
    stage.classList.toggle('bumper', inBreak); sky.hidden = inBreak; bump.hidden = !inBreak;
    var s = inBreak ? 'The next fall begins in ' + mmss(I.HOUR - sec) : say(f, e, sec);
    if (s !== words) { el('line').setAttribute('aria-live', inBreak ? 'off' : 'polite'); text('line', s); }
    words = s;
    text('kind', (inBreak ? 'Next: ' : '') + NAMES[g.kind] + ', ' + whole(g.mass / 1e6) + ' million Suns');
    if (inBreak) facts([['Simulation', 'No. ' + whole(g.n + 1) + ' of 10,000,000'], ['Outer horizon at', mmss(g.cross)], ['Arrives on', g.bright ? 'The bright side' : 'The still side']]);
    else if (over) facts([['Known physics', 'Has run out'], ['Time left', 'Less than any clock could measure'], ['Passed outside since the start', past(I.outside(f, e))]].concat(lens));
    else if (sec >= I.SLOW) {
      facts([['To the inner horizon', little(e.left)], ['Light from straight above', shift(e.w0)], ['Light from below', V ? shift(V.below) : ''], ['Passed outside since the start', past(I.outside(f, e))]].concat(I.burn(f) > I.PLANCK ? [['Light turns deadly at', mmss(I.SLOW + I.C * Math.log(I.C / I.burn(f)))]] : [], lens));
    } else facts([['Above the inner horizon', km(e.s * f.mass * I.KM)], sec < f.cross ? ['Outer horizon in', mmss(f.cross - sec)] : ['Past the outer horizon for', mmss(sec - f.cross)], ['Inner horizon in', mmss(e.left)], ['Light from straight above', shift(e.w0)]].concat(lens));
    if (!dragging) scrub.value = sec;
    scrub.setAttribute('aria-valuetext', mmss(sec) + (inBreak ? ', break' : ', falling'));
    el('mark').style.left = 'calc(8px + (100% - 16px) * ' + (f.cross / 3599).toFixed(4) + ')';
    text('clock', mmss(sec) + (inBreak || sec < I.SLOW ? '' : I.C / e.left < 2 ? ', time slowing' : over ? ', time stopped' : ', time slowed ' + (function (k) { return k < 1e4 ? whole(k) : sci(k); })(Math.max(1, I.C / e.left)) + ' times'));
    text('mode', (skip ? 'Not live' : 'Live') + '. Simulation no. ' + whole(f.n + 1)); el('live').hidden = !skip;
    if (window.Sound) Sound.set(inBreak ? 0 : over ? 1 : sec < I.SLOW ? 0.25 + 0.5 * sec / I.SLOW : 0.75 + 0.25 * (sec - I.SLOW) / (I.STOP - I.SLOW), inBreak, sec);
    if (shown !== f.n + ':' + Math.floor(sec / 10)) { shown = f.n + ':' + Math.floor(sec / 10); charts(); }
  }

  /* ---------- the view ---------- */
  var view = null, scale = 0.6, slow = 0, fast = 0, before = 0, seen = true, look = { yaw: 0, pitch: 0 };
  try { view = window.View && new View(sky); if (view && !view.gl) view = null; } catch (x) { view = null; if (window.console) console.error(x); }
  if (!view) { sky.classList.add('blank'); el('noview').hidden = false; }
  /* phones sometimes stop and restart their 3D graphics: carry on when they come back */
  sky.addEventListener('webglcontextlost', function (e) { e.preventDefault(); view = null; });
  sky.addEventListener('webglcontextrestored', function () { try { view = new View(sky); if (!view.gl) view = null; } catch (x) { view = null; } });
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function camera(f, e, sec) {
    var side = f.look > 0.5 ? 1 : -1, p = f.look * 6.28, t = calm ? 0 : Math.min(sec, I.STOP), turn = 0, c = (sec + f.look * 200) % 420, end = smooth(I.SLOW - 420, I.SLOW - 120, sec);
    /* now and then, turn right round to see where you came from; at the end, face the light that matters */
    if (sec > 120 && sec < I.SLOW - 480 && c < 110) turn = smooth(0, 24, c) * (1 - smooth(86, 110, c));
    var yaw = side * (0.5 + 0.12 * Math.sin(t / 47 + p)) * (1 - turn) + side * turn * (Math.PI - 0.12 * Math.sin(t / 47 + p));
    var pitch = 0.07 * Math.sin(t / 61 + p * 2) - 0.1 * (1 - turn);
    if (end > 0) {
      var d = View.glare(f, View.eye(f, e)), to = Math.atan2(d[2], d[0]); to += 2 * Math.PI * Math.round((yaw - to) / (2 * Math.PI));
      yaw += (to + 0.12 * Math.sin(t / 47 + p) - yaw) * end; pitch += (Math.asin(Math.max(-1, Math.min(1, d[1]))) - 0.22 - pitch) * end;
    }
    return { yaw: yaw + look.yaw, pitch: pitch + look.pitch };
  }
  /* the three guesses, as a white level and a stretch of the picture; p runs from 0 to 1 */
  function guess(f, sec) {
    var p = (sec - I.STOP - 6) / (I.FALL - I.STOP - 6);
    if (p < 0) return { white: 0, squash: [1, 1] };
    if (calm || f.guess === 0) return { white: calm || p > 0.55 ? -smooth(0.55, 1, p) : 0.4 * smooth(0, 0.3, p) * (1 - smooth(0.3, 0.55, p)), squash: [1, 1] };
    if (f.guess === 1) { var j = 2.6 * smooth(0, 0.08, p) * (1 - smooth(0.08, 0.5, p)); return { white: p > 0.5 ? -smooth(0.5, 1, p) : 0, squash: [Math.exp(-j), Math.exp(j * 0.5)] }; }
    /* each swing is quicker and stronger than the last, with the volume always shrinking */
    var u = -Math.log(1 - 0.985 * Math.min(1, p)), k = 0.8 * u * Math.sin(u * 7);
    return { white: -smooth(0.8, 1, p), squash: [Math.exp(0.35 * u + k), Math.exp(0.35 * u - k)] };
  }
  function size(c, k) { var w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || now - before < 38) return;
    var gap = now - before; before = now;
    var w = where(), f = fall(w.n);
    if (w.sec >= I.FALL) { if (!bump.hidden) breakPicture(w); return; }
    if (!view || sky.hidden) return;
    /* draw as finely as this device manages at about 20 pictures a second */
    if (gap < 500) { slow = gap > 75 ? slow + 1 : Math.max(0, slow - 0.5); fast = gap < 52 ? fast + 1 : 0; }
    if (slow > 6 && scale > 0.2) { scale = Math.max(0.2, scale * 0.8); slow = 0; fast = -400; } else if (fast > 60 && scale < 1) { scale = Math.min(1, scale * 1.15); fast = 0; }
    size(sky, scale);
    var e = I.state(f, Math.min(w.sec, I.STOP)), c = camera(f, e, w.sec), g = guess(f, w.sec);
    view.draw(f, e, { yaw: c.yaw, pitch: c.pitch, zoom: 1.05, time: I.outside(f, e) / f.unit, spin: f.phi0 === undefined ? (f.phi0 = I.state(f, 0).phi) - e.phi : f.phi0 - e.phi, white: w.sec < 3 ? -1 + smooth(0, 3, w.sec) : g.white, squash: g.squash });
  }

  /* ---------- the merged falls ---------- */
  var CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', clouds = {}, pick = 3;
  function cloudOf(set, k) {
    var id = set + k; if (clouds[id]) return clouds[id];
    var s = M[set][k], R = M.rows, C = s.length / R, c = document.createElement('canvas'), x, d; c.width = C; c.height = R; x = c.getContext('2d'); d = x.createImageData(C, R);
    for (var m = 0; m < C; m++) for (var b = 0; b < R; b++) { var i = ((R - 1 - b) * C + m) * 4; d.data[i] = 27; d.data[i + 1] = 12; d.data[i + 2] = 5; d.data[i + 3] = CODE.indexOf(s[m * R + b]) * 3.6; }
    x.putImageData(d, 0, 0); return clouds[id] = c;
  }
  /* one fall as a line: height above the inner horizon to minute 45, then the outside light shift */
  function path(f, set) {
    var id = 'line' + set; if (f[id]) return f[id];
    var a = [], i, e, n = set === 'maps' ? 60 : 40;
    for (i = 0; i <= n; i++) {
      if (set === 'maps') { e = I.state(f, I.SLOW * i / n); a.push([i / n, e.s / f.D / 1.5]); } else { e = I.state(f, I.SLOW + (I.STOP - I.SLOW) * i / n); a.push([i / n, (Math.log10(e.w0) + 2) / 50]); }
    }
    return f[id] = a;
  }
  function trace(x, a, to, X, Y, W, H) {
    var i, p, q, k; x.beginPath();
    for (i = 0; i < a.length && a[i][0] <= to; i++) x.lineTo(X + W * a[i][0], Y + H * (1 - a[i][1]));
    p = a[Math.max(0, i - 1)]; q = a[Math.min(i, a.length - 1)]; k = q[0] > p[0] ? (to - p[0]) / (q[0] - p[0]) : 0; var end = [X + W * (p[0] + (q[0] - p[0]) * k), Y + H * (1 - p[1] - (q[1] - p[1]) * k)];
    x.lineTo(end[0], end[1]); x.stroke(); return end;
  }
  function plot(c, set, line) {
    if (!c.clientWidth) return;
    var k = Math.min(2, window.devicePixelRatio || 1); size(c, k);
    var x = c.getContext('2d'), w = c.clientWidth, h = c.clientHeight, T = 30, H = h - T - 34, f = fall(where().n), sec = where().sec, s = M[set][pick], cols = s.length / M.rows, first = set === 'maps';
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cloudOf(set, pick), 0.5, 0, cols - 1, M.rows, 0, T, w, H);
    x.fillStyle = INK; x.strokeStyle = INK; x.font = '600 15px ' + FONT; x.lineWidth = 2; x.textAlign = 'left';
    function level(v, name, right) { var y = T + H * (1 - v); x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); x.setLineDash([]); x.textAlign = right ? 'right' : 'left'; write(name, right ? w : 0, y - (v === 0.04 ? Math.max(26, H * 0.08) : 9)); }
    /* [n] is a power of ten: drawn small and raised, since the font lacks some raised digits */
    function write(name, X, Y) { var p = name.split(/[\[\]]/); if (p.length < 3) return x.fillText(name, X, Y); x.fillText(p[0], X, Y); X += x.measureText(p[0]).width + 1; x.font = '600 11px ' + FONT; x.fillText(p[1], X, Y - 6); X += x.measureText(p[1]).width; x.font = '600 15px ' + FONT; x.fillText(p[2], X, Y); }
    if (first) { level(1 / 1.5, 'Outer horizon', true); level(0, 'Inner horizon'); } else { level(2 / 50, 'Ordinary light', true); level(22 / 50, '10[20] times bluer'); level(42 / 50, '10[40] times bluer'); }
    (first ? [0, 15, 30, 45] : [45, 48, 51, 54]).forEach(function (m, i) { var at = first ? m / 45 : (m * 60 - I.SLOW) / (I.STOP - I.SLOW); x.textAlign = i ? at > 0.95 ? 'right' : 'center' : 'left'; x.fillText(i ? m + ' min' : first ? 'Start' : '45 min', w * at, h - 8); });
    x.strokeStyle = line; x.lineWidth = 5; x.lineJoin = 'round'; trace(x, path(f, set), 1, 0, T, w, H);
    var at = first ? sec / I.SLOW : (sec - I.SLOW) / (I.STOP - I.SLOW);
    if (at >= 0 && at <= 1) { x.lineWidth = 0.01; var p = trace(x, path(f, set), at, 0, T, w, H); x.beginPath(); x.arc(p[0], p[1], 10, 0, 7); x.fillStyle = line; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  }
  function charts() { plot(map, 'maps', ORANGE); plot(fork, 'forks', CREAM); }
  /* the break: the ten million as a cloud, with single falls dropping through it */
  function breakPicture(w) {
    var k = Math.min(1.5, window.devicePixelRatio || 1); size(bump, k);
    var x = bump.getContext('2d'), W = bump.clientWidth, H = bump.clientHeight, t = w.sec - I.FALL, bar = document.querySelector('.top'), top = Math.max(80, bar.offsetTop + bar.offsetHeight + 10), h = Math.max(50, Math.min(H * (W < 820 ? 0.36 : 0.42), document.querySelector('.now').offsetTop - top - (W < 820 ? 40 : 14))), i, part = Math.floor(t / 20) % 2, set = part ? 'forks' : 'maps', c = cloudOf(set, 3);
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#ffc845'; x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true; x.globalAlpha = 0.6; x.drawImage(c, 0.5, 0, c.width - 1, c.height, 0, top, W, h); x.globalAlpha = 1; x.lineJoin = 'round'; x.lineCap = 'round';
    for (i = 0; i < 9; i++) {
      var life = 12, q = (t - i * life / 9) / life, born = Math.floor(q), p = q - born, f = fall9(Math.floor(I.hash(born * 9 + i + 99, Math.floor(Date.now() / 36e5) & 1023) * I.TOTAL), i);
      x.globalAlpha = calm ? 1 : 1 - smooth(0.86, 1, p); x.strokeStyle = i % 3 ? ORANGE : CREAM; x.lineWidth = i % 3 ? 4 : 5;
      var end = trace(x, path(f, set), calm ? 1 : Math.min(1, p * 1.12), 0, top, W, h); x.beginPath(); x.arc(end[0], end[1], 9, 0, 7); x.fillStyle = INK; x.fill();
    }
    x.globalAlpha = 1; x.fillStyle = INK; x.font = (W < 380 ? '700 15px ' : '700 18px ') + FONT; x.textAlign = 'left'; x.fillText(part ? 'All 10,000,000 falls: how blue light gets' : 'All 10,000,000 falls: outer horizon to inner', Math.max(18, W * 0.05), W < 820 ? top + h + 28 : top + 12);
    x.fillRect(0, H - 8, W * t / 300, 8);
  }
  var slots = []; function fall9(n, i) { if (!slots[i] || slots[i].n !== n) slots[i] = I.make(n); return slots[i]; }

  /* ---------- controls ---------- */
  function list(box, rows) { box.textContent = ''; rows.forEach(function (v) { var d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = v[0]; n.textContent = v[1]; d.append(t, n); box.append(d); }); }
  function numbers() { var c = M.cross[pick]; list(el('big'), [['Earliest outer horizon crossing (minutes and seconds)', mmss(c[0])], ['Half have crossed by', mmss(c[2])], ['Latest crossing', mmss(c[4])]]); }
  var pickBox = document.querySelector('.pick');
  pickBox.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; pick = Number(b.dataset.k); pickBox.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); charts(); numbers(); });
  document.querySelectorAll('.see').forEach(function (b) {
    b.addEventListener('click', function () {
      var n; do n = Math.floor(Math.random() * I.TOTAL); while (fall(n).bright !== (b.dataset.side === 'bright'));
      go(n, I.SLOW - 20); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
  });
  scrub.addEventListener('pointerdown', function () { dragging = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { scrub.addEventListener(n, function () { dragging = false; }); });
  scrub.addEventListener('input', function () { go(where().n, Number(scrub.value)); });
  el('live').addEventListener('click', function () { skip = null; look.yaw = look.pitch = 0; words = ''; tick(); });
  el('sound').addEventListener('click', function () { var on = Sound.toggle(); this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'Sound off' : 'Sound on'; tick(); });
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

  window.Show = { go: go };                        // handy for testing from the console: Show.go(number, second)
  numbers(); tick(); setInterval(tick, 250); requestAnimationFrame(frame);
})();
