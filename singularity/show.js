/* Runs the hour: 55 minutes of falling, then the five-minute break. The clock is UTC, so every viewer is at the same second. */
(function () {
  'use strict';
  var F = window.Fall, M = window.MERGED;
  function el(id) { return document.getElementById(id); }
  var stage = el('stage'), sky = el('sky'), bump = el('bump'), map = el('map'), scrub = el('scrub');
  var NAMES = ['Simple black hole', 'Pulsar-style black hole', 'Magnetar-style black hole'];
  var INK = '#1b0c05', ORANGE = '#f4701f', FONT = '"Sofia Sans", sans-serif';
  var SPAN = Math.log2(24) + 4;                     // the charts run from 1/16 to 24 horizon widths
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- which fall, and when ---------- */
  var made = {}, skip = null;                       // skip: {n, at, from} when the viewer has left the live hour
  function fall(n) { if (!made[n]) { if (Object.keys(made).length > 40) made = {}; made[n] = F.make(n); } return made[n]; }
  function where() {
    var now = Date.now() / 1000, hour = Math.floor(now / 3600);
    if (!skip) return { n: F.forHour(hour), next: F.forHour(hour + 1), sec: now % 3600 };
    var s = skip.at + now - skip.from;
    if (s >= 3600) { skip = null; return where(); }
    return { n: skip.n, next: F.forHour(hour + 1), sec: s };
  }
  function go(n, sec) { skip = { n: n, at: Math.max(0, Math.min(3599, sec)), from: Date.now() / 1000 }; look.yaw = look.pitch = 0; words = ''; tick(); }

  /* ---------- words and numbers ---------- */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(s) { s = Math.max(0, Math.floor(s)); return two(Math.floor(s / 60)) + ':' + two(s % 60); }
  function whole(n) { return Math.round(n).toLocaleString('en-AU'); }
  function km(v) { return v >= 1e6 ? whole(v / 1e6) + ' million km' : v >= 1e4 ? whole(Math.round(v / 1e3) * 1e3) + ' km' : whole(v) + ' km'; }
  function pull(f, r) {                             // difference in pull between the head and feet of someone 2 m tall, in g
    var z = f.a * f.a * f.c * f.c, S = r * r + z, q = f.q * f.q, L = f.mass * F.KM * 1000;
    return Math.abs((2 * r * (r * r - 3 * z) - 2 * q * (r * r - z)) / (S * S * S) - q / (S * S)) * 2 * 8.98755e16 / (L * L) / 9.80665;
  }
  function pullWords(g) { return g < 1e-6 ? 'Under a millionth of 1 g' : g < 0.001 ? whole(g * 1e6) + (g < 1.5e-6 ? ' millionth' : ' millionths') + ' of 1 g' : g < 1 ? g.toFixed(3) + ' g' : whole(g) + ' g'; }
  function say(f, r, sec) {
    var to = f.cross - sec, end = F.FALL - sec, ergo = 1 + Math.sqrt(Math.max(0, 1 - f.q * f.q - f.a * f.a * f.c * f.c));
    if (end < 12) return f.kind ? 'The inner horizon. Past here, the equations can’t be trusted' : 'In the last tenth of a second, the stretch goes from bearable to fatal';
    if (end < 60) return 'Less than a minute left';
    if (to < -40) return Math.floor(sec / 40) % 3 === 0 ? 'Every direction you can move now leads further in' : Math.floor(sec / 40) % 3 === 1 ? 'Light from the stars still reaches you. Yours will never reach them' : 'Firing a rocket would not get you out';
    if (to < 0) return 'You have crossed the event horizon. You felt nothing';
    if (to < 60) return 'Less than a minute to the event horizon';
    if (f.kind && r < ergo) return 'Space is being dragged around here. Nothing can stand still';
    if (r < (f.kind ? f.rh * 1.35 : 3)) return 'Close in, light itself can circle the hole';
    if (r < (f.kind ? Math.max(f.rh * 1.35, 6 - 4.2 * f.a) : 6)) return 'Gas this close can’t hold a steady orbit. It spirals in';
    if (sec < 90) return 'You are already falling, and picking up speed';
    var idle = ['You are weightless. Nothing pushes on you as you fall', 'The hole bends light, so you can see over and behind it', f.kind === 1 ? 'The beams sweep around as the hole spins' : f.kind === 2 ? 'The glowing arcs follow the hole’s magnetic field' : 'The dark circle is wider than the hole itself'];
    return idle[Math.floor(sec / 45) % 3];
  }
  var words = '', shown = '';
  function text(id, s) { var e = el(id); if (e.textContent !== s) e.textContent = s; }
  function facts(list) {
    var key = list.map(function (x) { return x[0]; }).join('|'), box = el('facts');
    if (box.dataset.key !== key) {
      box.dataset.key = key; box.textContent = '';
      list.forEach(function (x) { var d = document.createElement('div'), t = document.createElement('dt'); t.textContent = x[0]; d.append(t, document.createElement('dd')); box.append(d); });
    }
    list.forEach(function (x, i) { var d = box.children[i].lastChild; if (d.textContent !== x[1]) d.textContent = x[1]; });
  }
  var dragging = false;
  function tick() {
    var w = where(), f = fall(w.n), sec = w.sec, inBreak = sec >= F.FALL, g = inBreak ? fall(w.next) : f, r = F.radius(f, sec);
    stage.classList.toggle('bumper', inBreak); sky.hidden = inBreak; bump.hidden = !inBreak;
    var s = inBreak ? 'The next fall begins in ' + mmss(3600 - sec) : say(f, r, sec);
    if (inBreak) { text('line', s); el('line').setAttribute('aria-live', 'off'); } else if (s !== words) { el('line').setAttribute('aria-live', 'polite'); text('line', s); }
    words = s;
    text('kind', (inBreak ? 'Next: ' : '') + NAMES[g.kind] + ', ' + whole(g.mass / 1e6) + ' million Suns');
    if (inBreak) facts([['Simulation', 'No. ' + whole(g.n + 1) + ' of 10,000,000'], ['Starts from', km(g.start * g.mass * F.KM)], ['Reaches the horizon after', mmss(g.cross)]]);
    else facts([['Distance to the centre', km(r * f.mass * F.KM)], sec < f.cross ? ['Event horizon in', mmss(f.cross - sec)] : ['Past the event horizon for', mmss(sec - f.cross)], ['Time left', mmss(F.FALL - sec)], ['Stretch, head to feet', pullWords(pull(f, r))]]);
    if (!dragging) scrub.value = sec;
    scrub.setAttribute('aria-valuetext', mmss(sec) + (inBreak ? ', break' : ', falling'));
    el('mark').style.left = 'calc(8px + (100% - 16px) * ' + (f.cross / 3599).toFixed(4) + ')';
    text('clock', mmss(sec)); text('mode', skip ? 'Not live. Simulation no. ' + whole(f.n + 1) : 'Live. Simulation no. ' + whole(f.n + 1));
    el('live').hidden = !skip;
    window.Sound.set(inBreak ? 0 : Math.pow(Math.min(1, 2.2 / (r + 0.4)), 0.8), inBreak, sec);
    if (shown !== f.n + ':' + Math.floor(sec / 20)) { shown = f.n + ':' + Math.floor(sec / 20); chart(); }
  }

  /* ---------- the view ---------- */
  var view = null, scale = 0.62, slow = 0, fast = 0, before = 0, seen = true, look = { yaw: 0, pitch: 0 };
  try { view = window.View && new View(sky); if (view && !view.gl) view = null; } catch (e) { view = null; if (window.console) console.error(e); }
  if (!view) { sky.classList.add('blank'); el('noview').hidden = false; }
  /* phones sometimes stop and restart their 3D graphics: carry on when they come back */
  sky.addEventListener('webglcontextlost', function (e) { e.preventDefault(); view = null; });
  sky.addEventListener('webglcontextrestored', function () { try { view = new View(sky); if (!view.gl) view = null; } catch (x) { view = null; } });
  function camera(f, sec, r) {
    var near = Math.max(0, Math.min(1, (9 - r) / 7)), p = f.look * 6.28, side = f.look > 0.5 ? 1 : -1, t = calm ? 0 : sec;
    var yaw = side * (0.12 + 0.72 * near) + 0.22 * Math.sin(t / 47 + p), turn = 0;
    /* now and then, turn right round to see where you came from */
    var c = (sec + f.look * 200) % 420; if (sec > 200 && Math.abs(sec - f.cross) > 45 && F.FALL - sec > 40 && c < 70) turn = smooth(0, 22, c) * (1 - smooth(48, 70, c));
    return { yaw: yaw + side * turn * 1.75 + look.yaw, pitch: 0.1 * Math.sin(t / 61 + p * 2) - 0.06 + look.pitch, zoom: 0.95 + 0.4 * near };
  }
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function size(c, k) { var w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || now - before < 38) return;
    var gap = now - before; before = now;
    var w = where(), f = fall(w.n);
    if (w.sec >= F.FALL) { if (!bump.hidden) breakPicture(w); return; }
    if (!view || sky.hidden) return;
    /* draw as finely as this device manages at about 20 pictures a second */
    if (gap < 500) { slow = gap > 75 ? slow + 1 : Math.max(0, slow - 0.5); fast = gap < 52 ? fast + 1 : 0; }
    if (slow > 6 && scale > 0.22) { scale = Math.max(0.22, scale * 0.8); slow = 0; fast = -400; } else if (fast > 60 && scale < 1) { scale = Math.min(1, scale * 1.15); fast = 0; }
    size(sky, scale);
    var r = F.radius(f, w.sec), c = camera(f, w.sec, r), left = F.FALL - w.sec, end = f.kind ? smooth(1.6, 0, left) : -smooth(0.35, 0, left);
    if (w.sec < 3) end = -1 + smooth(0, 3, w.sec);
    view.draw(f, r, c.yaw, c.pitch, w.sec, end, c.zoom, scale < 0.4 ? 100 : 130);
  }

  /* ---------- the merged falls ---------- */
  var CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', cloud = {}, pick = 3;
  function cloudOf(k) {
    if (cloud[k]) return cloud[k];
    var c = document.createElement('canvas'), x, d, s = M.grid[k]; c.width = M.cols; c.height = M.rows; x = c.getContext('2d'); d = x.createImageData(M.cols, M.rows);
    for (var m = 0; m < M.cols; m++) for (var b = 0; b < M.rows; b++) { var i = ((M.rows - 1 - b) * M.cols + m) * 4; d.data[i] = 27; d.data[i + 1] = 12; d.data[i + 2] = 5; d.data[i + 3] = CODE.indexOf(s[m * M.rows + b]) * 3.6; }
    x.putImageData(d, 0, 0); return cloud[k] = c;
  }
  /* minutes across; distance up, in horizon widths, each step double the last */
  function yOf(f, sec, y, h) { return y + h - h * Math.max(0, Math.min(1, (Math.log2(F.radius(f, sec) / f.rh) + 4) / SPAN)); }
  function trace(x, f, to, X, Y, W, H) { x.beginPath(); for (var s = 0; s <= to; s += s < 3000 ? 60 : 10) x.lineTo(X + W * s / F.FALL, yOf(f, s, Y, H)); x.lineTo(X + W * to / F.FALL, yOf(f, to, Y, H)); x.stroke(); }
  function chart() {
    if (!map.clientWidth) return;
    var k = Math.min(2, window.devicePixelRatio || 1); size(map, k);
    var x = map.getContext('2d'), w = map.clientWidth, h = map.clientHeight, L = 0, T = 26, W = w, H = h - T - 34, f = fall(where().n), sec = Math.min(F.FALL, where().sec), small = w < 600;
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(cloudOf(pick), 0.5, 0, M.cols - 1, M.rows, L, T, W, H);
    x.fillStyle = INK; x.strokeStyle = INK; x.font = '600 15px ' + FONT; x.lineWidth = 2;
    var hz = T + H * (1 - 4 / SPAN); x.setLineDash([8, 6]); x.beginPath(); x.moveTo(0, hz); x.lineTo(w, hz); x.stroke(); x.setLineDash([]);
    x.textAlign = 'left'; x.fillText('Event horizon', 0, hz - 9); x.fillText(small ? '24 times as far out' : '24 times as far out as the horizon', 0, T - 9);
    (small ? [0, 15, 30, 45, 55] : [0, 10, 20, 30, 40, 50, 55]).forEach(function (m) { x.textAlign = m === 0 ? 'left' : m === 55 ? 'right' : 'center'; x.fillText(m === 0 ? 'Start' : m === 55 ? '55 min' : String(m), W * m / 55, h - 8); });
    x.strokeStyle = ORANGE; x.lineWidth = 5; x.lineJoin = 'round'; trace(x, f, F.FALL, L, T, W, H);
    if (sec < F.FALL) { x.beginPath(); x.arc(W * sec / F.FALL, yOf(f, sec, T, H), 10, 0, 7); x.fillStyle = ORANGE; x.fill(); x.lineWidth = 3; x.strokeStyle = INK; x.stroke(); }
  }
  /* the break: the ten million as a cloud, with single falls dropping through it */
  function breakPicture(w) {
    var k = Math.min(1.5, window.devicePixelRatio || 1); size(bump, k);
    var x = bump.getContext('2d'), W = bump.clientWidth, H = bump.clientHeight, t = w.sec - F.FALL, top = 80, h = H * (W < 820 ? 0.42 : 0.52), i;
    x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#ffc845'; x.fillRect(0, 0, W, H);
    x.imageSmoothingEnabled = true; x.globalAlpha = 0.6; x.drawImage(cloudOf([3, 0, 1, 2][Math.floor(t / 20) % 4]), 0.5, 0, M.cols - 1, M.rows, 0, top, W, h); x.globalAlpha = 1;
    x.lineJoin = 'round'; x.lineCap = 'round';
    for (i = 0; i < 9; i++) {
      var life = 12, born = Math.floor((t - i * life / 9) / life), p = (t - i * life / 9) / life - born, f = fall(Math.floor(F.hash(born * 9 + i, Math.floor(Date.now() / 36e5) & 1023) * F.TOTAL)), sec = F.FALL * (calm ? 1 : Math.min(1, p * 1.12));
      x.globalAlpha = calm ? 1 : 1 - smooth(0.86, 1, p); x.strokeStyle = i % 3 ? ORANGE : '#fff3df'; x.lineWidth = i % 3 ? 4 : 5; trace(x, f, sec, 0, top, W, h);
      x.beginPath(); x.arc(W * sec / F.FALL, yOf(f, sec, top, h), 9, 0, 7); x.fillStyle = INK; x.fill();
    }
    x.globalAlpha = 1; x.fillStyle = INK; x.font = '700 18px ' + FONT; x.textAlign = 'left'; x.fillText(['All 10,000,000 falls, merged', 'The simple holes', 'The pulsar-style holes', 'The magnetar-style holes'][Math.floor(t / 20) % 4], Math.max(18, W * 0.05), top + h * (H < 500 ? 0.62 : 0.72));
    x.fillRect(0, H - 8, W * t / 300, 8);
  }

  /* ---------- controls ---------- */
  function press(box, b) { box.querySelectorAll('button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); }
  function numbers() {
    var c = M.cross[pick], box = el('big'); box.textContent = '';
    [['Earliest horizon crossing', c[0]], ['Half have crossed by', c[2]], ['Latest horizon crossing', c[4]]].forEach(function (v) { var d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = v[0] + ' (minutes and seconds)'; n.textContent = mmss(v[1]); d.append(t, n); box.append(d); });
  }
  document.querySelector('.pick').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; pick = Number(b.dataset.k); press(this, b); chart(); numbers(); });
  M.count.forEach(function (n, i) { text('n' + i, whole(n) + ' of the ten million'); });
  document.querySelectorAll('.see').forEach(function (b) {
    b.addEventListener('click', function () {
      var n; do n = Math.floor(Math.random() * F.TOTAL); while (fall(n).kind !== Number(b.dataset.k));
      go(n, fall(n).cross - 60); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    });
  });
  scrub.addEventListener('pointerdown', function () { dragging = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { scrub.addEventListener(n, function () { dragging = false; }); });
  scrub.addEventListener('input', function () { go(where().n, Number(scrub.value)); });
  el('live').addEventListener('click', function () { skip = null; look.yaw = look.pitch = 0; words = ''; tick(); });
  el('sound').addEventListener('click', function () { var on = window.Sound.toggle(); this.setAttribute('aria-pressed', String(on)); this.textContent = on ? 'Sound off' : 'Sound on'; tick(); });
  var full = el('full'); if (!stage.requestFullscreen) full.hidden = true;
  full.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else stage.requestFullscreen().catch(function () { /* not allowed here */ }); });
  document.addEventListener('fullscreenchange', function () { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });
  var hold = null;
  sky.addEventListener('pointerdown', function (e) { hold = [e.clientX, e.clientY]; sky.setPointerCapture(e.pointerId); });
  sky.addEventListener('pointermove', function (e) { if (!hold) return; look.yaw -= (e.clientX - hold[0]) / sky.clientWidth * 2.4; look.pitch = Math.max(-1.3, Math.min(1.3, look.pitch + (e.clientY - hold[1]) / sky.clientHeight * 1.6)); hold = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { sky.addEventListener(n, function () { hold = null; }); });
  if (window.IntersectionObserver) new IntersectionObserver(function (v) { seen = v[v.length - 1].isIntersecting; }).observe(stage);
  window.addEventListener('resize', chart);
  if (document.fonts) document.fonts.ready.then(chart);

  window.Show = { go: go };                        // handy for testing from the console: Show.go(number, second)
  numbers(); tick(); setInterval(tick, 250); requestAnimationFrame(frame);
})();
