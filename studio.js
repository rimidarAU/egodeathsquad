/* KNN 24 studio: two silent, low-poly anchors drawn on canvas.
   Flat-shaded triangles, painter's sort, no textures. Nothing here speaks. */
(function () {
  'use strict';

  var RW = 180, RH = 220;          // raster size, scaled up with pixelated rendering
  var FOCAL = 270, CAM_Z = 4.5;    // camera sits at the origin looking down +z
  var CX = 90, CY = 78;
  var LIGHT = norm([-0.5, 0.7, -0.5]);
  var PIVOT_NECK = [0, -0.4, 0];
  var SIDE_X = { L: -0.6, R: 0.62 };
  var REST_Y = -1.238;
  var REST_HAND_Y = -1.22;
  var FPS_MS = 1000 / 30;

  var DESK_TOP = [92, 60, 46];
  var DESK_SIDE = [54, 36, 28];
  var PAPER = [236, 236, 226];
  var PAPER2 = [206, 206, 196];
  var EYE_WHITE = [236, 234, 226];
  var PUPIL = [28, 22, 30];
  var GLASS = [18, 18, 22];
  var MOUTH = [150, 60, 70];
  var MOUTH_IN = [50, 10, 16];

  var CFG_A = {
    skin: [226, 180, 146], hair: [196, 196, 204], suit: [40, 48, 74],
    shirt: [238, 238, 232], tie: [24, 140, 140], lapel: [30, 36, 58],
    long: true, glasses: true, pen: false
  };
  var CFG_B = {
    skin: [168, 118, 88], hair: [26, 22, 20], suit: [78, 80, 58],
    shirt: [238, 238, 232], tie: [230, 176, 40], lapel: [60, 62, 44],
    long: false, glasses: false, pen: true
  };

  /* ---------- vector helpers ---------- */
  function v3(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function norm(v) {
    var l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  /* rotations about a pivot point */
  function rotX(p, o, a) {
    var c = Math.cos(a), s = Math.sin(a);
    var y = p[1] - o[1], z = p[2] - o[2];
    return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c];
  }
  function rotY(p, o, a) {
    var c = Math.cos(a), s = Math.sin(a);
    var x = p[0] - o[0], z = p[2] - o[2];
    return [o[0] + x * c + z * s, p[1], o[2] - x * s + z * c];
  }
  function rotZ(p, o, a) {
    var c = Math.cos(a), s = Math.sin(a);
    var x = p[0] - o[0], y = p[1] - o[1];
    return [o[0] + x * c - y * s, o[1] + x * s + y * c, p[2]];
  }

  /* ---------- geometry ---------- */
  function box(c, s, col, grp) {
    var x0 = c[0] - s[0] / 2, x1 = c[0] + s[0] / 2;
    var y0 = c[1] - s[1] / 2, y1 = c[1] + s[1] / 2;
    var z0 = c[2] - s[2] / 2, z1 = c[2] + s[2] / 2;
    function P(x, y, z) { return [x, y, z]; }
    var faces = [
      [P(x0, y0, z0), P(x1, y0, z0), P(x1, y1, z0), P(x0, y1, z0)],
      [P(x0, y0, z1), P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)],
      [P(x0, y0, z0), P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0)],
      [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)],
      [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)],
      [P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0)]
    ];
    return faces.map(function (pts) { return { pts: pts, col: col, grp: grp, ctr: c }; });
  }

  function ellipsoid(c, r, nLat, nLon, col, grp, keep) {
    var out = [];
    function P(t, p) {
      return [c[0] + r[0] * Math.sin(t) * Math.cos(p),
              c[1] + r[1] * Math.cos(t),
              c[2] + r[2] * Math.sin(t) * Math.sin(p)];
    }
    for (var i = 0; i < nLat; i++) {
      for (var j = 0; j < nLon; j++) {
        var t0 = Math.PI * i / nLat, t1 = Math.PI * (i + 1) / nLat;
        var p0 = 2 * Math.PI * j / nLon, p1 = 2 * Math.PI * (j + 1) / nLon;
        var pts = [P(t0, p0), P(t0, p1), P(t1, p1), P(t1, p0)];
        var cen = [0, 0, 0];
        for (var k = 0; k < 4; k++) cen = v3(cen, [pts[k][0] / 4, pts[k][1] / 4, pts[k][2] / 4]);
        if (keep && !keep(cen)) continue;
        out.push({ pts: pts, col: col, grp: grp, ctr: c });
      }
    }
    return out;
  }

  function darker(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }

  /* Builds the polygon list for one frame. Geometry is in body space. */
  function model(cfg, pose) {
    var L = [];
    function add(arr) { for (var i = 0; i < arr.length; i++) L.push(arr[i]); }
    var sk = cfg.skin, hr = cfg.hair;

    /* desk and papers: static, they do not sway with the body */
    add(box([0, -1.3, -0.65], [2.1, 0.06, 0.95], DESK_TOP, 'desk'));
    add(box([0, -1.5, -0.65], [2.1, 0.34, 0.95], DESK_SIDE, 'desk'));
    add(box([SIDE_X.L, -1.264, -0.6], [0.36, 0.012, 0.46], PAPER, 'desk'));
    add(box([SIDE_X.L, -1.252, -0.6], [0.36, 0.012, 0.46], PAPER2, 'desk'));
    add(box([SIDE_X.R, -1.264, -0.6], [0.36, 0.012, 0.46], PAPER, 'desk'));
    add(box([SIDE_X.R, -1.252, -0.6], [0.36, 0.012, 0.46], PAPER2, 'desk'));
    /* the sheet being shuffled, built at the origin and moved by pose */
    add(box([0, 0, 0], [0.36, 0.012, 0.46], PAPER, 'sheet'));

    /* torso and collar */
    add(box([0, -1.0, 0], [0.95, 0.9, 0.5], cfg.suit, 'body'));
    add(box([0, -0.45, 0], [0.2, 0.22, 0.2], sk, 'body'));
    add(box([0, -0.72, -0.26], [0.3, 0.5, 0.02], cfg.shirt, 'body'));
    add(box([0, -0.8, -0.28], [0.08, 0.42, 0.02], cfg.tie, 'body'));
    add(box([-0.2, -0.7, -0.27], [0.14, 0.5, 0.02], cfg.lapel, 'body'));
    add(box([0.2, -0.7, -0.27], [0.14, 0.5, 0.02], cfg.lapel, 'body'));
    add(box([-0.5, -0.95, -0.2], [0.24, 0.6, 0.24], cfg.suit, 'body'));
    add(box([0.5, -0.95, -0.2], [0.24, 0.6, 0.24], cfg.suit, 'body'));
    if (cfg.pen) add(box([0.22, -0.82, -0.28], [0.03, 0.22, 0.02], [230, 70, 70], 'body'));

    /* arms: left hand does the coughing, right hand stays on the desk */
    add(box([0.46, -1.08, -0.45], [0.18, 0.3, 0.2], cfg.suit, 'handR'));
    add(box([0.42, -1.22, -0.6], [0.16, 0.1, 0.14], sk, 'handR'));
    add(box([-0.46, -1.08, -0.45], [0.18, 0.3, 0.2], cfg.suit, 'handL'));
    add(box([-0.42, -1.22, -0.6], [0.16, 0.1, 0.14], sk, 'handL'));

    /* head: skin, hair, ears, features. Head-local coords, front is -z. */
    add(ellipsoid([0, 0.1, 0], [0.38, 0.46, 0.38], 8, 10, sk, 'head', null));
    add(ellipsoid([0, 0.14, 0.02], [0.41, 0.5, 0.41], 8, 10, hr, 'head', function (c) {
      return c[1] > 0.2 || c[2] > 0.2;
    }));
    if (cfg.long) {
      add(box([-0.4, -0.02, 0.04], [0.1, 0.34, 0.26], hr, 'head'));
      add(box([0.4, -0.02, 0.04], [0.1, 0.34, 0.26], hr, 'head'));
    }
    add(box([-0.39, 0.06, 0], [0.07, 0.16, 0.13], sk, 'head'));
    add(box([0.39, 0.06, 0], [0.07, 0.16, 0.13], sk, 'head'));

    var eyeY = 0.12;
    [-0.14, 0.14].forEach(function (ex) {
      var sgn = ex < 0 ? -1 : 1;
      add(box([ex, eyeY, -0.372], [0.12, 0.06, 0.01], EYE_WHITE, 'head'));
      add(box([ex + pose.pupilX, eyeY - 0.004, -0.38], [0.05, 0.05, 0.01], PUPIL, 'head'));
      /* eyelid, grows down from the top of the eye when blinking */
      var h = Math.max(0.002, pose.blink);
      add(box([ex, eyeY + 0.03 - h / 2, -0.388], [0.13, h, 0.01], sk, 'head'));
      add(box([ex, eyeY + 0.085, -0.355], [0.13, 0.022, 0.02], hr, 'head'));
      if (cfg.glasses) {
        add(box([ex, eyeY + 0.05, -0.398], [0.17, 0.012, 0.012], GLASS, 'head'));
        add(box([ex, eyeY - 0.05, -0.398], [0.17, 0.012, 0.012], GLASS, 'head'));
        add(box([ex + sgn * 0.085, eyeY, -0.398], [0.012, 0.1, 0.012], GLASS, 'head'));
        add(box([ex - sgn * 0.085, eyeY, -0.398], [0.012, 0.1, 0.012], GLASS, 'head'));
      }
    });
    if (cfg.glasses) {
      add(box([0, eyeY + 0.03, -0.398], [0.04, 0.012, 0.012], GLASS, 'head'));
    }
    add(box([0, -0.02, -0.4], [0.06, 0.14, 0.05], darker(sk, 0.88), 'head'));
    var mouthH = Math.max(0.012, pose.mouth);
    add(box([0, -0.14, -0.34], [0.13, mouthH, 0.02], mouthH > 0.03 ? MOUTH_IN : MOUTH, 'head'));

    return L;
  }

  /* pose offset applied per group, then the body as a whole */
  function xform(p, grp, pose) {
    var q = p;
    if (grp === 'head') {
      q = rotX(q, PIVOT_NECK, pose.pitch);
      q = rotY(q, PIVOT_NECK, pose.yaw);
    } else if (grp === 'handR' || grp === 'handL') {
      q = v3(q, grp === 'handR' ? pose.handR : pose.handL);
    } else if (grp === 'sheet') {
      q = rotY(q, [0, 0, 0], pose.sheetYaw);
      q = v3(q, pose.sheetPos);
    }
    if (grp !== 'desk') {
      q = rotY(q, [0, 0, 0], pose.sway);
      q = [q[0], q[1] + pose.breath, q[2]];
    }
    return [q[0], q[1], q[2] + CAM_Z];
  }

  function project(p) {
    var k = FOCAL / p[2];
    return [CX + p[0] * k, CY - p[1] * k];
  }

  function render(a, pose) {
    var ctx = a.ctx;
    ctx.clearRect(0, 0, RW, RH);
    var polys = model(a.cfg, pose);
    var list = [];

    for (var i = 0; i < polys.length; i++) {
      var P = polys[i];
      var pts = [];
      for (var k = 0; k < P.pts.length; k++) pts.push(xform(P.pts[k], P.grp, pose));
      var c = [0, 0, 0];
      for (k = 0; k < pts.length; k++) c = v3(c, [pts[k][0] / pts.length, pts[k][1] / pts.length, pts[k][2] / pts.length]);
      var ctr = xform(P.ctr, P.grp, pose);

      var n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
      var nl = Math.hypot(n[0], n[1], n[2]);
      if (nl < 1e-9) continue;
      n = [n[0] / nl, n[1] / nl, n[2] / nl];
      if (dot(n, sub(c, ctr)) < 0) n = [-n[0], -n[1], -n[2]];   // make it point outward
      if (dot(n, c) >= 0) continue;                              // facing away from the camera

      var lam = Math.max(0, dot(n, LIGHT));
      var br = 0.42 + 0.58 * lam;
      list.push({
        pts: pts.map(project),
        z: c[2],
        col: [Math.min(255, P.col[0] * br), Math.min(255, P.col[1] * br), Math.min(255, P.col[2] * br)]
      });
    }

    list.sort(function (x, y) { return y.z - x.z; });   // far first

    for (var j = 0; j < list.length; j++) {
      var e = list[j];
      ctx.beginPath();
      ctx.moveTo(e.pts[0][0], e.pts[0][1]);
      for (var m = 1; m < e.pts.length; m++) ctx.lineTo(e.pts[m][0], e.pts[m][1]);
      ctx.closePath();
      var fill = 'rgb(' + (e.col[0] | 0) + ',' + (e.col[1] | 0) + ',' + (e.col[2] | 0) + ')';
      ctx.fillStyle = fill;
      ctx.strokeStyle = fill;
      ctx.lineWidth = 0.6;
      ctx.fill();
      ctx.stroke();
    }
  }

  /* ---------- per-anchor state and idle behaviour ---------- */
  function makeAnchor(id, cfg, phase) {
    var canvas = document.getElementById(id);
    if (!canvas || !canvas.getContext) return null;
    var ctx = canvas.getContext('2d');
    return {
      ctx: ctx, cfg: cfg, phase: phase,
      key: id === 'canvas-a' ? 'a' : 'b',
      nextBlink: 2 + Math.random() * 3,
      blinkStart: -10,
      nextCough: 6 + Math.random() * 6,
      coughStart: -10,
      nextRustle: 10 + Math.random() * 6,
      rustleStart: -10,
      rustleFrom: 'L', rustleTo: 'R',
      sheetSide: 'L'
    };
  }

  var COUGH_DUR = 1.6, RUSTLE_DUR = 1.9;

  function coughing(a, t) { var d = t - a.coughStart; return d >= 0 && d < COUGH_DUR; }
  function rustling(a, t) { var d = t - a.rustleStart; return d >= 0 && d < RUSTLE_DUR; }

  function step(a, t) {
    var ph = a.phase;
    var pose = {
      sway: Math.sin(t * 0.45 + ph) * 0.03,
      breath: Math.sin(t * 2.1 + ph) * 0.006,
      pitch: Math.sin(t * 0.5 + ph) * 0.02,
      yaw: Math.sin(t * 0.37 + ph) * 0.07,
      pupilX: Math.sin(t * 0.7 + ph) * 0.015,
      mouth: 0.012,
      blink: 0,
      handR: [0, 0, 0],
      handL: [0, 0, 0],
      sheetYaw: 0,
      sheetPos: [SIDE_X[a.sheetSide], REST_Y, -0.6]
    };

    /* blink */
    if (t >= a.nextBlink) {
      a.blinkStart = t;
      a.nextBlink = t + 2.2 + Math.random() * 3.4;
    }
    var bd = t - a.blinkStart;
    if (bd >= 0 && bd < 0.16) pose.blink = Math.sin(Math.PI * bd / 0.16) * 0.065;

    /* cough: head dips, left hand rises to the mouth, shoulders jolt */
    if (t >= a.nextCough && !rustling(a, t)) {
      a.coughStart = t;
      a.nextCough = t + COUGH_DUR + 25 + Math.random() * 35;
    }
    if (coughing(a, t)) {
      var cp = (t - a.coughStart) / COUGH_DUR;
      var env = Math.sin(Math.PI * cp);
      var jolt = Math.sin(cp * Math.PI * 6);
      pose.pitch -= 0.2 * env;
      pose.mouth = 0.012 + env * 0.06 * (0.5 + 0.5 * jolt);
      pose.sway += jolt * 0.03 * env;
      pose.handL = [0.42 * env, 1.0 * env, 0.25 * env];
    }

    /* talking: mouth moves while the broadcast voice is speaking for this anchor */
    if (window.KNNSpeaking && window.KNNSpeaking[a.key] && !coughing(a, t)) {
      pose.mouth = 0.018 + 0.045 * Math.abs(Math.sin(t * 16 + ph));
    }

    /* paper rustle: one sheet is lifted and moved to the other side of the desk */
    if (t >= a.nextRustle && !coughing(a, t)) {
      a.rustleStart = t;
      a.rustleFrom = a.sheetSide;
      a.rustleTo = a.sheetSide === 'L' ? 'R' : 'L';
      a.nextRustle = t + RUSTLE_DUR + 14 + Math.random() * 16;
    }
    if (rustling(a, t)) {
      var rp = (t - a.rustleStart) / RUSTLE_DUR;
      var e = rp * rp * (3 - 2 * rp);
      var x0 = SIDE_X[a.rustleFrom], x1 = SIDE_X[a.rustleTo];
      var sx = x0 + (x1 - x0) * e;
      var arc = Math.sin(Math.PI * e);
      var sy = REST_Y + arc * 0.25;
      pose.sheetPos = [sx, sy, -0.6];
      pose.sheetYaw = arc * 0.5;
      var hx = a.rustleFrom === 'L' ? -0.42 : 0.42;
      var offset = [(sx - hx) * arc, (sy + 0.05 - REST_HAND_Y) * arc, 0];
      if (a.rustleFrom === 'L') pose.handL = offset; else pose.handR = offset;
    } else if (t - a.rustleStart >= RUSTLE_DUR && a.sheetSide !== a.rustleTo && a.rustleStart >= 0) {
      a.sheetSide = a.rustleTo;
      pose.sheetPos = [SIDE_X[a.sheetSide], REST_Y, -0.6];
    }

    return pose;
  }

  /* ---------- main loop: 30 fps, like a low-budget console ---------- */
  var anchors = [
    makeAnchor('canvas-a', CFG_A, 0.0),
    makeAnchor('canvas-b', CFG_B, 2.1)
  ].filter(Boolean);

  var last = -1000;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - last < FPS_MS) return;
    last = ts;
    var t = ts / 1000;
    for (var i = 0; i < anchors.length; i++) {
      render(anchors[i], step(anchors[i], t));
    }
  }
  if (anchors.length && window.requestAnimationFrame) requestAnimationFrame(loop);

  /* ---------- clock and breaking banner ---------- */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  var clock = document.getElementById('clock');
  function tickClock() {
    if (!clock) return;
    var d = new Date();
    clock.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------- weather panel: rotates through the towns of Kessari, four at a time ----------
     The page shown follows the clock and the forecasts follow the date, so every device shows the same. */
  var WX_TOWNS = [
    'Quillmarsh', 'Pellford', 'Orrin Bay', 'Tessing Hts',
    'Lantern Coast', 'Harrowmere', 'Saltmoor Ness', 'Dunlow Cross',
    'Venn Hollow', 'Castermouth', 'Ivel Sands', 'Brackenholt',
    'Mistral Quay', 'Thornaway Rch', 'Ostrel Point', 'Kettle Fen',
    'Garrowby Snd', 'Wethercombe', 'Luthen Mire', 'Pale Harbour',
    'Sorrel Gate', 'Quoin Island', 'Amberwell', 'Tolling Cross',
    'Nethercoil', 'Hobb\u2019s Landing', 'Greywater Weir', 'Lower Quillmarsh'
  ];
  var WX_ICONS = ['i-sun', 'i-cloud', 'i-rain', 'i-fog', 'i-frost', 'i-cloud', 'i-rain'];
  var WX_EVERY = 10000;   // ten seconds a page
  function wxHash(a, b) {
    var h = (Math.imul(a + 1, 2654435761) ^ Math.imul(b + 7, 40503)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }
  function wxFor(town, day) {
    var h = wxHash(town, day);
    var icon = WX_ICONS[h % WX_ICONS.length];
    var hi = icon === 'i-frost' ? 1 + ((h >>> 4) % 7) : 8 + ((h >>> 4) % 13);
    var lo = hi - 4 - ((h >>> 9) % 6);
    return { icon: icon, text: hi + '\u00B0 / ' + (lo < 0 ? '\u2212' + (-lo) : lo) + '\u00B0' };
  }
  var wxRows = document.querySelectorAll('.wx tbody tr');
  var wxPage = -1;
  function tickWeather() {
    if (wxRows.length < 4) return;
    var now = Date.now();
    var page = Math.floor(now / WX_EVERY) % (WX_TOWNS.length / 4);
    if (page === wxPage) return;
    wxPage = page;
    var day = Math.floor(now / 86400000);
    for (var i = 0; i < 4; i++) {
      var town = page * 4 + i, f = wxFor(town, day), row = wxRows[i];
      var use = row.querySelector('use');
      row.querySelector('th').textContent = WX_TOWNS[town];
      if (use) use.setAttribute('href', '#' + f.icon);
      row.querySelector('td:last-child').textContent = f.text;
    }
  }
  tickWeather();
  setInterval(tickWeather, 500);

  var breaking = document.getElementById('breaking-text');
  var stories = [
    'Orrin Bay lighthouse adds a fifth stripe for the spring season',
    'Tessing Heights council approves a bench shaped like a whale',
    'Pellford kite festival postponed as the wind takes a holiday',
    'Quillmarsh ferry crew asks passengers to stop feeding the goose'
  ];
  var storyIndex = 0;
  if (breaking) {
    setInterval(function () {
      storyIndex = (storyIndex + 1) % stories.length;
      breaking.textContent = stories[storyIndex];
    }, 9000);
  }
})();
