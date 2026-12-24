/* Penrose Broadcasting: the hourly opening titles, drawn live on a canvas and timed to a track of 116 seconds. The pictures
   are the 3D footage of footage.js; this file cuts it to the music and sets the lettering over it.
   The quiet opening is eight phrases of 6.2 seconds: the country from the air, and then its seven regions, the capital last.
   Each gets the same time, half for the country and half for the landmark that stands in it. In the fast half they come
   round again, a beat each.
   They run from the top of the hour on the same clock as everything else, so every device is on the same frame.
   The track: a quiet opening, the beat from 0:49.1 (77.5 a minute), a last hit at 1:40.2, and a long fade.
   With reduced motion asked for, each scene is shown as a still. */
(function () {
  'use strict';

  var LENGTH = 116, BEAT = 60 / 77.5, DROP = 49.1, HIT = 100.2;
  function beat(n) { return DROP + n * BEAT; }
  var PHRASE = 6.2;                             // eight beats; the opening counts back in these from the drop
  function phrase(n) { return n ? DROP - (8 - n) * PHRASE : 0; }

  var NAVY = '#0a1734', YELLOW = '#ffd23a', PINK = '#ff2d95', CYAN = '#19e3ff', RED = '#d91e18', LIME = '#c8ff2e';
  var PLUM = '#2a0f2e', EMBER = '#ff7a1a';
  var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- small tools ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ramp(x, a, b) { return clamp((x - a) / (b - a), 0, 1); }
  function ease(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function hash(n) { var h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  var g = null, W = 0, H = 0, u = 0;            // the canvas, its size, and a unit: a sixteenth of the picture's safe width

  function rect(x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function sky(top, bottom) {
    var s = g.createLinearGradient(0, 0, 0, H);
    s.addColorStop(0, top);
    s.addColorStop(1, bottom);
    rect(0, 0, W, H, s);
  }
  function glow(x, y, r, colour, a) {
    var s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, colour);
    s.addColorStop(1, colour + '00');              // the same colour, gone: fading to black would leave a dark ring
    g.globalAlpha = a;
    rect(x - r, y - r, r * 2, r * 2, s);
    g.globalAlpha = 1;
  }
  function display(size) { return '900 expanded ' + size + 'px Archivo, "Arial Black", sans-serif'; }
  function mono(size) { return '700 ' + size + 'px "Space Mono", Menlo, Consolas, monospace'; }
  /* text no wider than max; returns the size used */
  function text(str, x, y, size, max, fill, align, font) {
    g.font = (font || display)(size);
    var w = g.measureText(str).width;
    if (max && w > max) { size *= max / w; g.font = (font || display)(size); }
    g.textAlign = align || 'left';
    g.textBaseline = 'middle';
    g.fillStyle = fill;
    g.fillText(str, x, y);
    return size;
  }
  /* outlined, slanted lettering with a hard shadow, as in the studio logo */
  function outline(str, x, y, size, colour, line, max) {
    g.save();
    g.translate(x, y);
    g.transform(1, 0, -0.17, 1, 0, 0);
    g.font = display(size);
    var w = g.measureText(str).width;
    if (max && w > max) { size *= max / w; g.font = display(size); }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'miter';
    g.miterLimit = 3;
    g.fillStyle = 'rgba(6,12,30,0.6)';
    g.fillText(str, size * 0.07, size * 0.08);
    g.fillStyle = 'rgba(8,14,34,0.72)';
    g.fillText(str, 0, 0);
    g.strokeStyle = colour;
    g.lineWidth = Math.max(1.5, size * (line || 0.035));
    g.strokeText(str, 0, 0);
    g.restore();
  }
  /* a place caption, bottom left, like a chyron. All the lettering in the titles is in capitals. */
  function place(name, note, k, colour) {
    name = name.toUpperCase(); note = note.toUpperCase();
    var a = ease(ramp(k, 0.08, 0.2)) * (1 - ramp(k, 0.9, 1)), y = H - u * 1.9, x = Math.max(u * 0.7, W / 2 - u * 7.4);
    if (a <= 0) return;
    g.save();
    g.beginPath();
    g.rect(0, y - u, W * a, u * 3);
    g.clip();
    g.font = display(u * 0.62);
    var w = Math.max(g.measureText(name).width, (g.font = mono(u * 0.34), g.measureText(note).width)) + u * 0.8;
    rect(x, y - u * 0.6, w, u * 1.45, '#fff');
    rect(x, y - u * 0.6, w, u * 0.12, colour);
    text(name, x + u * 0.4, y, u * 0.62, 0, NAVY);
    text(note, x + u * 0.4, y + u * 0.53, u * 0.34, 0, NAVY, 'left', mono);
    g.restore();
  }
  function flash(t, at, a) { if (!still && t >= at && t < at + 0.35) { g.globalAlpha = (a || 0.55) * (1 - (t - at) / 0.35); rect(0, 0, W, H, '#fff'); g.globalAlpha = 1; } }
  /* ---------- the footage ---------- */
  var paper = true;                             // the logo stands on an open book
  function film(o) {
    o.paper = !!o.paper;
    var c = window.PenroseFootage ? window.PenroseFootage.draw(o, W, H) : null;
    if (c) { g.drawImage(c, 0, 0, W, H); return true; }
    if (window.PenroseFootage && window.PenroseFootage.flat(g, o, W, H)) return true;
    sky(paper ? '#1a0720' : '#0a1230', paper ? '#5a1744' : '#22306a');       // no WebGL: a quiet backdrop, and the lettering
    skyline(42, H * 0.98, paper ? '#2a0f2e' : '#0c1538', u * 0.05, o.t || 0, 0.7, 0.8);
    return false;
  }
  function lerp(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
  function path(o, eye0, eye1, at0, at1, fov, k) { o.eye = lerp(eye0, eye1, k); o.at = lerp(at0, at1, k); o.fov = fov; return o; }
  /* a soft dark foot to the picture, so that lettering can be read over anything */
  function foot(from, a) { var s = g.createLinearGradient(0, H * from, 0, H); s.addColorStop(0, 'rgba(6,8,24,0)'); s.addColorStop(1, 'rgba(6,8,24,' + a + ')'); rect(0, H * from, W, H * (1 - from), s); }

  /* the living figures, borrowed from the studio behind the titles */
  function figure(id, x, bottom, h, a) {
    var c = document.getElementById(id);
    if (!c || !c.width) return;
    var w = h * c.width / c.height;
    g.globalAlpha = a === undefined ? 1 : a;
    g.imageSmoothingEnabled = false;
    try { g.drawImage(c, x - w / 2, bottom - h, w, h); } catch (e) { /* not drawn yet */ }
    g.imageSmoothingEnabled = true;
    g.globalAlpha = 1;
  }


  /* ---------- the country, and the logo ---------- */
  function lowerBar(a, left, badge, colour, ink) {
    var h = u * 1.05, y = H - h * a;
    rect(0, y, W, h + 1, '#fff');
    var side = Math.max(u * 0.6, W / 2 - u * 7.4);
    g.font = display(u * 0.46);
    var w = g.measureText(badge).width + u * 0.7;
    text(left, side, y + h / 2, u * 0.48, W - side * 2 - w - u * 0.5, ink);
    rect(W - side - w, y + h * 0.17, w, h * 0.66, colour);
    text(badge, W - side - w / 2, y + h * 0.52, u * 0.46, 0, '#fff', 'center');
  }

  /* the seven regions. The two lines of a caption are read as one phrase, in the words the bulletins use:
     "The Lighthouse / at Orrin Bay", "Orrin Bay / on the sea cliffs".
     Each: the landmark, where it stands, the place, a colour, its landscape, and where the place lies. */
  var MARKS = {
    lighthouse: ['The Lighthouse', 'at Orrin Bay', 'Orrin Bay', CYAN, 'coast', 'on the sea cliffs'],
    harbour: ['The Old Customs House', 'at Pale Harbour', 'Pale Harbour', '#5cb8ff', 'islands', 'among the islands'],
    bridge: ['The Old Bridge', 'at Dunlow Cross', 'Dunlow Cross', LIME, 'valley', 'in the river valley'],
    library: ['The Library', 'at Harrowmere', 'Harrowmere', YELLOW, 'fields', 'in the farm country'],
    observatory: ['The Observatory', 'at Tessing Heights', 'Tessing Heights', RED, 'lake', 'above the mountain lake'],
    fountain: ['The Fountain', 'in Castermouth', 'Castermouth', PINK, 'terraces', 'on the hillside by the sea'],
    tower: ['The City Clock', 'in Quillmarsh', 'Quillmarsh', EMBER, 'capital', 'the capital of Kessari']
  };
  var ORDER = ['lighthouse', 'harbour', 'bridge', 'library', 'observatory', 'fountain', 'tower'];
  function vista(name, t, k, hour) { film({ name: name, t: t, shot: 0, k: k, hour: hour }); }
  function landmark(name, n, t, k) { film({ name: name, t: t, shot: n, k: k }); }
  /* four beats of country, four of the landmark */
  function visit(name, i) {
    var m = MARKS[name];
    return function (t, k) {
      var near = k >= 0.5, q = near ? k * 2 - 1 : k * 2;
      if (near) landmark(name, i % 2, t, q); else vista(m[4], t, q);
      place(near ? m[0] : m[2], near ? m[1] : m[5], near ? 0.12 + q * 0.88 : q * 0.88, m[3]);
    };
  }
  /* the fast half: every landmark again, a beat each, and then all of them together */
  function rollCall(t) {
    var i = Math.min(7, Math.floor(t / BEAT + 0.001)), q = clamp((t - i * BEAT) / BEAT, 0, 1), name = ORDER[i];
    if (i === 7) { overhead(6 + q, 0.55 + q * 0.1, {}); title('THE KESSARI REPUBLIC', q); return; }
    landmark(name, 2, i + 5 + q, q);
    if (!still) { g.globalAlpha = 0.5 * (1 - ramp(q, 0, 0.3)); rect(0, 0, W, H, '#fff'); g.globalAlpha = 1; }
    title(MARKS[name][2].toUpperCase(), q);
  }
  function title(str, q) { foot(0.6, 0.75); text(str, W / 2, H - u * 1.35, u * 1.25 * (1.12 - 0.12 * ease(q / 0.3)), u * 14, '#fff', 'center'); }
  /* the whole republic from the air, seen from the south: k carries the camera in, 0 to 1 */
  function overhead(t, k, more) {
    var a = -0.42 + k * 0.62, wide = H > W ? 1.5 : 1, r = (262 - k * 92) * wide, y = (196 - k * 84) * wide, o = { name: 'republic', t: t, eye: [Math.sin(a) * r, y, Math.cos(a) * r], at: [4, 0, 14 - k * 12], fov: 42 };
    for (var n in more) o[n] = more[n];
    film(o);
  }
  function morning(k) { var e = window.PenroseFootage.daylight(6.55 + k * 1.5); e.sun = [0.9 - k * 0.1, 0.17 + k * 0.26, 0.12 + k * 0.2]; e.lit = 0.9 * (1 - ramp(k, 0.1, 0.75)); e.mist = 0.9 - k * 0.5; e.stars = 0.8 * (1 - k); e.ambient = 0.42; e.zen = '#1d4a90'; e.hor = k < 0 ? e.hor : lerp([0.66, 0.36, 0.30], [0.44, 0.52, 0.66], ramp(k, 0, 0.9)); return e; }     // the sun rises in the east
  function opening(t, k) {
    overhead(t, k * 0.8, { env: window.PenroseFootage ? morning(k) : {} });
    var a = ease(ramp(t, 1.4, 2.8)) * (1 - ramp(t, 5, 5.6));
    g.globalAlpha = a; foot(0.62, 0.7); text('PENROSE BROADCASTING PRESENTS', W / 2, H * 0.86, u * 0.95, W * 0.86, '#fff', 'center'); g.globalAlpha = 1;
  }

  function skyline(seed, base, col, speed, t, lit, scale) {
    var off = t * speed, step = u * 1.5 * scale, first = Math.floor(off / step) - 1;
    for (var i = first; i * step - off < W + step; i++) {
      var h = (1.4 + hash(i * 7 + seed) * 4.6) * u * scale, x = i * step - off, w = step * (0.72 + hash(i + seed) * 0.4);
      rect(x, base - h, w, h + H, col);
      if (hash(i * 5 + seed) > 0.75) rect(x + w * 0.45, base - h - u * 0.6 * scale, u * 0.06, u * 0.6 * scale, col);
      if (!lit) continue;
      var cw = u * 0.3 * scale;
      for (var r = 0; r * cw * 1.7 < h - cw; r++) for (var c = 0; (c + 1) * cw * 1.5 < w - cw * 0.4; c++) {
        var n = hash(i * 131 + r * 17 + c * 5 + seed);
        if (n < lit * 0.6) rect(x + cw * 0.5 + c * cw * 1.5, base - h + cw * 0.7 + r * cw * 1.7, cw * 0.7, cw * 0.9, n < 0.12 ? CYAN : n < 0.3 ? '#ffb45a' : YELLOW);
      }
    }
  }
  /* the logo stands up a letter to a beat, in front of the city or on the open book */
  function logo(t, beats, back) {
    var tall = H > W, z = (paper ? 126 : 92) * (tall ? Math.max(1.14, (paper ? 0.62 : 0.78) * H / W) : 1) * (back || 1), a = 0.34 - t * 0.045;
    var drawn = film({ name: 'logo', paper: paper, t: t, beats: beats, eye: [Math.sin(a) * z, (paper ? 34 : 19) + t * 0.3, Math.cos(a) * z], at: [0, paper ? 23 : 21, 0], fov: 44, dof: paper ? 0.5 : 0 });
    if (drawn) return;
    var s = Math.min(u * 4.4, H * 0.36);
    if (beats >= 3) outline('PENROSE', W / 2, H * 0.46 - s * 0.4, s * 0.62, YELLOW, 0.036, u * 14);
    if (beats >= 4) outline('OPINION', W / 2, H * 0.46 + s * 0.34, s * 0.55, EMBER, 0.036, u * 14);
  }
  function slam(t) {
    logo(t, t / BEAT, 1);
    if (t > BEAT * 4) lowerBar(ease((t - BEAT * 4) / 0.4), 'PENROSE BROADCASTING', 'OPINION', '#b3125f', PLUM);
  }
  function finale(t, k, whole) {
    var since = whole - HIT;
    logo(8 + t * 0.35, 9, 1.12 - Math.min(0.12, t * 0.006));
    lowerBar(ease(t / 0.4), since > 4 ? 'PENROSE BROADCASTING' : 'WHAT TO MAKE OF IT', 'OPINION', '#b3125f', PLUM);
  }
  function portrait(t, id, name, notes, stripe, right, wide) {
    var sway = (right ? -1 : 1) * (6 - t * 1.6);
    film({ name: 'stacks', t: t, eye: [sway * 0.6, 17, 38 - t * 1.4], at: [0, 21, -40], fov: 52 });
    var tall = H > W, h = tall ? H * 0.62 : H * 0.96, side = right ? 1 : -1, slide = (1 - ease(t / 0.5)) * u * 8;
    glow(W / 2 + side * u * 3.4, H * 0.5, u * 6, stripe, 0.4);
    figure(id, W / 2 + side * (tall ? 0 : u * 3.6) + side * slide, H - (tall ? u * 3.6 : 0) + t * u * 0.03, h * (wide || 1) * (1 + t * 0.006));
    var x = tall ? W / 2 : W / 2 - side * u * 3.7, y = tall ? H * 0.1 : H * 0.3, bits = name.split(' ');
    bits.forEach(function (b, i) { if (t > i * BEAT) outline(b, x - side * (1 - ease((t - i * BEAT) / 0.3)) * u * 5, y + i * u * 1.65, u * 1.7, i ? '#fff' : stripe, 0.03, u * (tall ? 14 : 7.4)); });
    notes.forEach(function (n, i) {
      var at = (2 + i * 2) * BEAT, a = ease((t - at) / 0.3);
      if (t < at) return;
      var w = u * (tall ? 13 : 7.2), yy = (tall ? H - u * 3.1 : y + u * 3.6) + i * u * 1.05;
      rect(x - w / 2, yy - u * 0.42, w * a, u * 0.84, i % 2 ? stripe : '#fff');
      if (a > 0.6) text(n, x, yy + u * 0.02, u * 0.46, w - u * 0.5, NAVY, 'center');
    });
  }
  /* one thing on a stand, and whose it is */
  function exhibit(name, title, sub, eye, at, t) {
    var a = -0.35 + t * 0.16, c = Math.cos(a), s = Math.sin(a);
    film({ name: name, t: t, eye: [eye[0] * c + eye[2] * s, eye[1], eye[2] * c - eye[0] * s], at: at, fov: 42, dof: 0.7 });
    foot(0.5, 0.85);
    var k = ease(t / 0.3);
    text(title, W / 2 + (1 - k) * u * 5, H - u * 2.15, u * 1.15, u * 14, '#fff', 'center');
    text(sub.toUpperCase(), W / 2 + (1 - k) * u * 8, H - u * 1.15, u * 0.5, u * 14, YELLOW, 'center', mono);
  }
  function words(list, each, cols) {
    return function (t, k) {
      var i = Math.min(list.length - 1, Math.floor(t / each)), s = t - i * each;
      // the country again behind the lettering, two beats to a view
      var v = Math.floor(t / BEAT / 2 + 0.001), q = t / BEAT / 2 - v;
      vista(MARKS[ORDER[v % 6]][4], 4 + t, clamp(0.35 + q * 0.3, 0, 1));
      rect(0, 0, W, H, paper ? 'rgba(30,8,32,0.4)' : 'rgba(6,10,34,0.35)');
      list.slice(0, i + 1).forEach(function (w, n) {
        var a = n === i ? ease(s / 0.28) : 1;
        outline(w, W / 2, H * 0.48 + (n - (list.length - 1) / 2) * u * 2.7, u * 2.7 * (1.5 - 0.5 * a), cols[n], 0.032, u * 14);
      });
    };
  }
  /* each: [first second, how to draw it]. A scene is given its own seconds and its own progress. */
  var TOUR = [[0, opening]].concat(ORDER.map(function (name, i) { return [phrase(i + 1), visit(name, i)]; }));
  /* ---------- the host ---------- */
  /* a square of paper folds itself up, one crease to a beat */
  function folding(t) {
    var b = t / BEAT, n = Math.min(4, Math.floor(b + 0.001)), a = 0.5 - t * 0.16;
    film({ name: 'folding', t: t, beats: b, eye: [Math.sin(a) * 34, 36 - t * 1.4, Math.cos(a) * 34], at: [0, 0, 4], fov: 42, dof: 0.7 });
    foot(0.6, 0.8);
    text(['FOLD.', 'FOLD.', 'FOLD.', 'FOLD.', 'THERE.'][n], W / 2, H - u * 1.5, u * 1.4, 0, YELLOW, 'center');
  }
  function folio(t) {
    if (t < BEAT * 8) portrait(t, 'canvas-host', 'FOLIO', ['HOST, OPINION DESK', 'MADE OF PAPER', 'LIT FROM INSIDE'], YELLOW, true, 0.86);
    else {
      var s = t - BEAT * 8, n = Math.min(2, Math.floor(s / (BEAT * 2.667))), q = s - n * BEAT * 2.667, z = [1.5, 1.95, 1.15][n];
      film({ name: 'stacks', t: t, eye: [[-8, 9, 0][n], [14, 30, 20][n], 30 - n * 26 - q * 3], at: [[6, -8, 0][n], 22, -70], fov: 54, dof: 0.6 });
      var fh = u * 9 * (H > W ? [2, 2.6, 1.7][n] : z) * (1 + q * 0.02);
      figure('canvas-host', W / 2, H * (H > W ? 0.42 : 0.39) + fh * 0.66, fh);          // its face, whatever the shape of the picture
      var a = ease(q / 0.25), y = H - u * 1.8;
      g.beginPath(); g.rect(0, y - u * 0.85, W * a, u * 1.7); g.clip();
      rect(0, y - u * 0.85, W, u * 1.7, '#fff');
      text(['HAS READ A GREAT DEAL', 'HAS BEEN TO NONE OF IT', 'AFRAID ONLY OF DRINKS'][n], W / 2, y, u * 1, u * 14, PLUM, 'center');
    }
  }
  function rules(t) {
    if (t < BEAT * 3) exhibit('bell', 'THE BELL', 'For when it changes its mind', [6, 15, 28], [0, 1.5, 0], t);
    else if (t < BEAT * 6) exhibit('mug', 'THE CUP', 'Not past this point', [-4, 17, 28], [0, 2, 0], t - BEAT * 3);
    else exhibit('corner', 'THE CORNER', 'It is keeping your place', [22, 24, 34], [2, -4, 5], t - BEAT * 6);
  }
  var OPINION = TOUR.concat([
    [DROP, slam], [beat(8), folding], [beat(13), folio], [beat(28), rules],
    [beat(36), rollCall], [beat(44), words(['VOX FOLIO', 'VOX POPULI', 'VOX UNUM'], BEAT * 4, [YELLOW, PINK, EMBER])],
    [beat(60), finale]
  ]);
  /* everything the titles need, in the order it is needed */
  var LAND = ['republic']; ORDER.forEach(function (n) { LAND.push(MARKS[n][4], n); });
  var REELS = { opinion: LAND.concat(['folding', 'stacks', 'bell', 'mug', 'corner']), book: ['book', 'logo'] };

  /* ---------- one frame ---------- */
  function sceneAt(list, whole) {
    for (var i = list.length - 1; i > 0; i--) if (whole >= list[i][0]) return i;
    return 0;
  }
  function frame(canvas, channel, whole, hour, spare) {
    g = canvas.getContext('2d'); W = canvas.width; H = canvas.height; u = Math.min(W, H * 16 / 9) / 16;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var list = OPINION, at = whole;
    var i = sceneAt(list, at), end = i + 1 < list.length ? list[i + 1][0] : LENGTH, t = at - list[i][0];
    if (still) { t = Math.floor(t / (BEAT * 2)) * BEAT * 2 + BEAT; if (list[i][0] < DROP) t = (end - list[i][0]) * 0.75; at = list[i][0] + t; }
    g.save();
    list[i][1](t, t / (end - list[i][0]), at);
    g.restore();
    if (at < 1.6) { g.globalAlpha = 1 - at / 1.6; rect(0, 0, W, H, '#000'); g.globalAlpha = 1; }
    for (var c = 1; c < 8; c++) { var d = Math.abs(at - phrase(c)); if (d < 0.25) { g.globalAlpha = 1 - d / 0.25; rect(0, 0, W, H, '#000'); g.globalAlpha = 1; } }
    flash(at, DROP, 0.8); flash(at, beat(8), 0.4); flash(at, HIT, 0.6);
  }

  /* ---------- the titles on a page ----------
     options: set (the picture's frame), channel, track (the address of the music), begin (called as the titles start).
     update(seconds past the hour, hour number) returns true while the titles are on. */
  /* a moment from each scene of the opening (country, then landmark), and the first of the fast half */
  var WARM = [0.8];
  for (var w = 1; w < 8; w++) WARM.push(phrase(w) + 0.5, phrase(w) + PHRASE * 0.75);
  WARM.push(DROP + 0.5, beat(8) + 0.5);
  function attach(options) {
    var set = options.set, channel = options.channel, end = LENGTH;
    var canvas = document.createElement('canvas'), spare = document.createElement('canvas'), audio = document.createElement('audio');
    var on = false, started = false, clock = null, last = 0, rest = 0, lost = false, setAt = 0, due = null, warm = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Opening titles');
    canvas.hidden = true;
    var s = canvas.style;                         // placed over the studio, under the bumper, the tape wear and the Start button
    s.position = 'absolute'; s.left = '0'; s.top = '0'; s.width = '100%'; s.height = '100%'; s.zIndex = '14'; s.pointerEvents = 'none';
    set.insertBefore(canvas, set.firstChild);
    audio.preload = 'none';
    audio.src = options.track;
    audio.addEventListener('error', function () { lost = true; });       // without the track the titles run silent

    function now() { return (Date.now() % 3600000) / 1000; }
    /* The picture follows the music that is actually being heard, so the cuts land on the beat even when the
       sound started a little late. Without sound, or when the two are far apart, it follows the clock. */
    function shown() {
      var t = now(), heard = audio.currentTime;
      return started && !audio.paused && !audio.seeking && audio.readyState > 2 && heard > 0 && Math.abs(heard - t) < 1.5 ? heard : t;
    }
    function sound() {
      if (!started) return;
      if (lost) { lost = false; audio.load(); }    // it failed last time: try again
      setAt = Date.now();
      audio.muted = false;
      audio.volume = 1;
      audio.playbackRate = 1;
      audio.currentTime = now() < 0.9 ? 0 : now();          // on the hour: from the first note
      var p = audio.play();
      if (p && p.catch) p.catch(function () { /* blocked, or stopped again */ });
    }
    function size() {
      var w = set.clientWidth, h = set.clientHeight, k = Math.min(1.5, window.devicePixelRatio || 1, 1100 / Math.max(w, h, 1));
      w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function draw(stamp) {
      clock = null;
      if (!on) return;
      clock = requestAnimationFrame(draw);
      if (stamp - last < (still ? 400 : 30) || performance.now() < rest) return;  // about thirty frames a second
      last = stamp;
      if (now() >= end) return;
      var t = Math.min(shown(), end - 0.01);
      size();
      var began = performance.now();
      frame(canvas, channel, t, Math.floor(Date.now() / 3600000), spare);
      var took = performance.now() - began;
      rest = took > 120 ? began + took + Math.min(took, 500) : 0;      // a picture that was hard work: let the page answer a tap before the next
      s.opacity = String(1 - ramp(t, LENGTH - 2.4, LENGTH));
    }
    function show(want) {
      if (want === on) return;
      on = want;
      canvas.hidden = !on;
      warm = 0;
      rest = now() < 1 ? performance.now() + 150 : 0;      // the first picture is there already: let the music start before the next
      if (on) { sound(); if (clock === null) clock = requestAnimationFrame(draw); } else { audio.pause(); if (window.PenroseFootage) window.PenroseFootage.stop(); }
    }
    /* The page looks at its clock only a few times a second. The titles have a timer of their own, so that nothing of
       the first bar is lost. */
    function onTheHour() {
      due = null;
      if (now() > 5) return;                      // a sleeping device: update() will see to it
      show(true);
      if (options.begin) options.begin();
    }
    /* The first drawing of a scene takes several times as long as the next. So, once the scenery is built and while the
       closing card is still up, each scene of the opening is drawn once where nobody sees it, and the first picture last. */
    function rehearse() {
      var f = window.PenroseFootage;
      if (!f || f.dead() || warm > WARM.length) return;
      size();
      if (spare.width !== canvas.width || spare.height !== canvas.height) { spare.width = canvas.width; spare.height = canvas.height; }
      var steady = f.steady;
      f.steady = true;                            // these are not frames of a film: they say nothing about the device's speed
      var first = warm === WARM.length;
      try { frame(first ? canvas : spare, channel, first ? 0 : WARM[warm], Math.floor(Date.now() / 3600000) + 1, first ? spare : canvas); } catch (e) { /* it will be drawn when it is due */ }
      f.steady = steady;
      warm++;
    }
    return {
      end: end,
      update: function (sec) {
        show(sec < end);
        if (!on && sec > 3560 && started && audio.preload !== 'auto') { audio.preload = 'auto'; if (audio.readyState < 3 && audio.networkState !== 2) audio.load(); }
        if (!on && sec > 3560 && due === null) due = setTimeout(onTheHour, 3600000 - Date.now() % 3600000 + 5);
        // in the last seconds of the hour the scenery is built, a piece at a time, so that the titles start smoothly
        if (!on && sec > 3565 && window.PenroseFootage && !document.hidden) { var upright = set.clientHeight > set.clientWidth; window.PenroseFootage.prepare(REELS.opinion, false, upright); window.PenroseFootage.prepare(REELS.book, true, upright); }
        if (!on && sec >= 3580 && sec < 3596 && !document.hidden) rehearse();
        // A slow start or a sleeping tab can leave the music well behind the clock, and a phone call can stop it.
        // Put that right, but not more than once in five seconds: every correction is itself a small gap.
        if (on && started && !lost && Date.now() - setAt > 5000) {
          if (audio.paused && !audio.ended && now() < LENGTH - 3) sound();
          else if (!audio.paused && !audio.seeking && audio.readyState > 2 && Math.abs(audio.currentTime - now()) > 1) { setAt = Date.now(); audio.currentTime = now(); }
        }
        return on;
      },
      /* call inside the Start tap: plays at once if the titles are on, otherwise readies the music for the next hour */
      start: function () {
        started = true;
        if (now() < end) { sound(); return; }
        audio.muted = true;
        var p = audio.play();
        audio.pause();
        function done() { if (!on) { audio.pause(); audio.muted = false; } }
        if (p && p.then) p.then(done, done);
      }
    };
  }

  window.PenroseIntro = { LENGTH: LENGTH, attach: attach, frame: frame };
})();
