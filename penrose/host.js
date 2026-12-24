/* The host: a bird folded from written pages, with a light inside. Drawn as flat-shaded polygons like the figures
   anchors. It looks down when it is not speaking, and brightens as it speaks. The folded corner of
   its head is its crest, and lifts when it has a point to make. channel.js tells it what is happening through window.PenroseHost.
   Left alone it reads: it turns the pages, gets caught up, looks to see if you are still there, and now and then stretches. */
(function () {
  'use strict';

  var state = { talking: false, live: false, soon: false, mood: null };
  var rungAt = -9999;                               // when the bell was last rung, in ms
  var beat = 0, point = 0;                          // set by a spoken word, and by the start of a line
  window.PenroseHost = {
    set: function (talking, live, soon) { state.talking = talking; state.live = live; state.soon = soon; },
    word: function () { beat = 1; },
    line: function () { point = 1; },
    mood: function (name) { state.mood = name; },    // glad, unsure, sad, wings, cross, or null
    bell: function () { rungAt = Date.now(); }
  };

  var canvas = document.getElementById('canvas-host');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var RW = 240, RH = 220, SCALE = 3, FOCAL = 270, CAM_Z = 4.5, CX = 120, CY = 84;
  canvas.width = RW * SCALE;
  canvas.height = RH * SCALE;

  var PAGE = [236, 228, 208], PAGE2 = [214, 204, 184], LINING = [178, 74, 84], INKED = [158, 134, 114], GLOW = [255, 168, 74], CARD = [232, 160, 58], CARD2 = [204, 126, 44];
  var DESK_TOP = [104, 58, 44], DESK_FRONT = [70, 34, 34], BRASS = [236, 184, 84], TRIM = [220, 160, 60], METAL = [70, 70, 78];
  var DESK_Y = -1.27, NECK = [0, -0.45, 0.02];

  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function lerp(a, b, t) { return add(a, mul(sub(b, a), t)); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return mul(v, 1 / l); }
  function centre(pts) { return mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length); }
  function turn(p, o, a, i, j) {                    // rotate about o in the plane of axes i and j
    var c = Math.cos(a), s = Math.sin(a), q = p.slice(), u = p[i] - o[i], v = p[j] - o[j];
    q[i] = o[i] + u * c - v * s;
    q[j] = o[j] + u * s + v * c;
    return q;
  }
  function spin(p, o, axis, a) {                    // rotate about the line through o along axis
    var v = sub(p, o), c = Math.cos(a), k = dot(axis, v) * (1 - c);
    return add(o, add(add(mul(v, c), mul(cross(axis, v), Math.sin(a))), mul(axis, k)));
  }
  function mirror(p) { return [-p[0], p[1], p[2]]; }
  var LIGHT = norm([-0.5, 0.7, -0.5]), FILL = norm([0.7, 0.1, -0.6]);

  /* ---------- shapes: { pts, col, ctr, lit, text }; ctr is a point behind the face, or null for a loose sheet ---------- */
  function tube(a, b, r0, r1, n, col, lit) {
    var out = [], d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u);
    function ring(o, r, k) { var t = 2 * Math.PI * (k + 0.5) / n; return add(o, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t)))); }
    for (var k = 0; k < n; k++) out.push({ pts: [ring(a, r0, k), ring(a, r0, k + 1), ring(b, r1, k + 1), ring(b, r1, k)], col: col, ctr: lerp(a, b, 0.5), lit: lit || 0 });
    return out;
  }
  function box(x0, x1, y0, y1, z0, z1, col, topCol) {
    var c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    return [[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]],
      [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]]
      .map(function (pts, i) { return { pts: pts, col: i === 1 && topCol ? topCol : col, ctr: c, lit: 0, plain: true }; });
  }

  /* ---------- the head: one sheet's worth of folds, given for the right side and mirrored ---------- */
  var H = {
    T: [0, 0.56, 0.02], A: [0, 0.36, -0.29], B: [0.25, 0.37, -0.19], C: [0.38, 0.14, -0.05], P: [0, 0.16, -0.36],
    Q: [0.28, 0.1, -0.23], N: [0, 0, -0.45], S: [0.2, -0.05, -0.3], D: [0.31, -0.1, -0.14], U: [0, -0.165, -0.38],
    M: [0.14, -0.135, -0.31], E: [0, -0.32, -0.24], F: [0.19, -0.27, -0.08],
    G: [0.3, 0.34, 0.2], K: [0, 0.4, 0.34], I: [0.27, -0.12, 0.22], J: [0, -0.22, 0.28]
  };
  var FOLDS = ['TAB', 'TBG', 'TGK', 'BCG', 'APB', 'BPQ', 'BQC', 'PNQ', 'NSQ', 'QSD', 'QDC', 'NUS', 'UMS', 'SMD',
    'UEM', 'MEF', 'MFD', 'CDI', 'CIG', 'DFI', 'GIJ', 'GJK', 'FIJ', 'EFJ'];
  var WRITTEN = { BCG: 1, TBG: 1, QDC: 1, CDI: 1, MFD: 1 };
  var HEAD_C = [0, 0.05, 0];

  function headPolys(corner) {
    var out = [];
    function at(name, side) { return side < 0 ? mirror(H[name]) : H[name]; }
    [1, -1].forEach(function (side) {
      FOLDS.forEach(function (f) {
        out.push({ pts: f.split('').map(function (n) { return at(n, side); }), col: PAGE, ctr: HEAD_C, lit: 0.5, text: WRITTEN[f] ? 5 : 0 });
      });
    });
    // the turned-down corner: one stiff sheet, hinged along the crease from the crown to the brow
    var a = [0.004, 0.565, 0.005], b = [0.245, 0.375, -0.2], hinge = norm(sub(b, a));
    out.push({ pts: [a, b, spin([0.055, 0.3, -0.335], a, hinge, 2.2 * corner)], col: LINING, ctr: null, lit: 0.12, lift: 0.3, floor: 0.62 });
    return out;
  }
  /* crest feathers: three, fanned behind the crown. They stand up when it is pleased and lie back when it is unsure. */
  function crest(back) { return feathersUp.map(function (f) { return { pts: f.pts.map(function (p) { return turn(p, [0, 0.4, 0.14], back, 1, 2); }), col: f.col, ctr: null, lit: 0.4, floor: 0.55, lift: f.lift }; }); }
  var feathersUp = [0, 0.62, -0.62].map(function (lean, i) {
    var o = [0, 0.4, 0.14], len = i ? 0.33 : 0.42;
    function at(along, wide) { return add(o, add(mul([Math.sin(lean), Math.cos(lean), 0.35], along * len), mul([Math.cos(lean), -Math.sin(lean), 0], wide))); }
    return { pts: [at(0, -0.04), at(0.62, -0.075), at(1, 0.01), at(0.62, 0.075), at(0, 0.04)], col: i ? PAGE2 : PAGE, ctr: null, lit: 0.4, floor: 0.55, lift: i ? 0 : 0.1 };
  });
  /* a ruff of short feathers round the back of the head, lying down the neck */
  var ruff = [];
  [1, -1].forEach(function (side) {
    [[0.3, 0.2, 0.17, 0.36, 0.05], [0.29, 0.04, 0.17, 0.42, -0.17], [0.23, -0.1, 0.17, 0.36, -0.36], [0.12, -0.18, 0.2, 0.21, -0.47]].forEach(function (f, i) {
      var a = [f[0], f[1], f[2]], tip = [f[3], f[4], 0.24], d = norm(sub(tip, a)), across = mul(norm(cross(d, [0, 0, 1])), 0.075), mid = lerp(a, tip, 0.45);
      var pts = [sub(a, mul(across, 0.7)), add(mid, mul(across, -1)), tip, add(mid, across), add(a, mul(across, 0.7))];
      ruff.push({ pts: side < 0 ? pts.map(mirror) : pts, col: i % 2 ? PAGE : PAGE2, ctr: null, lit: 0.35, floor: 0.5 });
    });
  });
  /* the beak: stiff card in two halves. The lower one is hinged where it meets the face. */
  var UPPER = { r: [0, 0.07, -0.41], w: [0.135, -0.07, -0.35], b: [0, 0.02, -0.68], x: [0, -0.2, -0.84] };
  var LOWER = { w: [0.105, -0.095, -0.35], v: [0, -0.2, -0.32], y: [0, -0.19, -0.72] };
  [UPPER, LOWER].forEach(function (half) {           // sized about the point where the beak meets the face
    Object.keys(half).forEach(function (k) { half[k] = lerp([0, -0.05, -0.38], half[k], 0.8); });
  });
  function beakHalf(shape, folds, move) {
    var out = [], c = centre(Object.keys(shape).map(function (k) { return move([0, shape[k][1], shape[k][2]]); }));
    folds.forEach(function (f) {
      [1, -1].forEach(function (side) {
        out.push({ pts: f[0].split('').map(function (n) { return move(side < 0 ? mirror(shape[n]) : shape[n]); }), col: f[1], ctr: c, lit: 0.25, floor: 0.45 });
      });
    });
    return out;
  }
  function beakUpper() { return beakHalf(UPPER, [['rwb', CARD], ['wxb', CARD2]], function (p) { return p; }); }
  function gape(open) { return function (p) { return turn(p, [0, LOWER.w[1], LOWER.w[2]], -open * 0.62, 1, 2); }; }
  function beakLower(open) { return beakHalf(LOWER, [['wyv', CARD2]], gape(open)); }
  /* rounded openings, a little lower at the outside; the upper lid comes down to read or to blink */
  function eye(side, lids, glad) {
    var pts = [];
    if (glad) {                                      // closed, and curved upwards
      for (var j = 0; j < 16; j++) {
        var outer = j < 8, u = (outer ? j : 15 - j) / 7, gx = 0.17 + (u * 2 - 1) * (outer ? 0.07 : 0.05);
        pts.push([side * gx, 0.075 + Math.sin(Math.PI * u) * (outer ? 0.078 : 0.043) - (outer ? 0 : 0.004), -0.4 + (gx - 0.075) * 0.68]);
      }
      return pts;
    }
    for (var k = 0; k < 8; k++) {
      var a = 2 * Math.PI * (k + 0.5) / 8, x = 0.17 + 0.066 * Math.cos(a), up = Math.sin(a);
      var y = 0.11 - 0.05 * (x - 0.17) + 0.066 * (up > 0 ? up * lids : up * Math.max(0.15, 0.4 + 0.6 * lids));
      if (up > 0) y -= pose.cross * 0.6 * (0.236 - x) * up;      // cross: the lids come down towards the beak
      pts.push([side * x, y, -0.4 + (x - 0.075) * 0.68]);
    }
    return pts;
  }

  /* ---------- the coat: a few large pages, pleated down the front. Pear-shaped: narrow at the shoulders, fuller
     below. Sized about the neck, to suit the head ---------- */
  var coat = [];
  (function () {
    var c = { k: [0, -0.68, -0.18], t: [0.2, -0.38, -0.05], w: [0.14, -0.9, -0.28], v: [0, -1.2, -0.295], x: [0.245, -1.2, -0.225],
      s: [0.375, -0.77, 0.01], e: [0.44, -1.2, 0.1], b: [0.18, -0.5, 0.16], n: [0, -0.48, -0.05] };
    Object.keys(c).forEach(function (k) { c[k] = lerp(NECK, c[k], 1.19); });
    [['ktw', PAGE2, 7], ['kwv', PAGE, 6], ['tsw', PAGE, 9], ['wsx', PAGE2, 9], ['wxv', PAGE2, 6], ['sex', PAGE, 7], ['tbs', PAGE2, 0], ['ntk', LINING, 0]].forEach(function (f) {
      [1, -1].forEach(function (side) {
        coat.push({ pts: f[0].split('').map(function (n) { return side < 0 ? mirror(c[n]) : c[n]; }), col: f[1],
          ctr: f[1] === LINING ? null : [0, -1.1, 0.1], lit: 0.3, text: f[2] });
      });
    });
    coat = coat.concat(tube([0, -0.62, 0.02], [0, -0.2, 0.02], 0.1, 0.113, 6, PAGE2, 0.8));
  })();

  var desk = box(-1.3, 1.3, -2.6, DESK_Y - 0.06, -0.78, 0.2, DESK_FRONT).concat(box(-1.36, 1.36, DESK_Y - 0.06, DESK_Y, -0.86, 0.24, TRIM, DESK_TOP));
  var book = [1, -1].map(function (s) {               // an open book
    return { pts: [[0, DESK_Y + 0.02, -0.8], [s * 0.3, DESK_Y + 0.05, -0.8], [s * 0.3, DESK_Y + 0.05, -0.5], [0, DESK_Y + 0.02, -0.5]], col: PAGE, ctr: null, lit: 0.2, sheet: true };
  });
  /* a page on its way across, bending a little behind itself */
  function leaf(k) {
    var a = Math.PI * k, b = a - 0.75 * Math.sin(a), y = DESK_Y + 0.03, m = [0.15 * Math.cos(a), 0.15 * Math.sin(a)], e = [m[0] + 0.15 * Math.cos(b), m[1] + 0.15 * Math.sin(b)];
    function half(p, q) { return { pts: [[p[0], y + p[1], -0.8], [q[0], y + q[1], -0.8], [q[0], y + q[1], -0.5], [p[0], y + p[1], -0.5]], col: PAGE, ctr: null, lit: 0.3, floor: 0.6, sheet: true }; }
    return [half([0, 0], m), half(m, e)];
  }
  /* the bell, for changes of mind */
  var BELL = [-0.8, DESK_Y, -0.7];
  function bell(shake) {
    var o = add(BELL, [0, 0.035, 0]), b = add(BELL, [0, 0.085, 0]), c = add(BELL, [0, 0.12, 0]);
    var dome = tube(o, b, 0.088, 0.066, 10, BRASS).concat(tube(b, c, 0.066, 0.02, 10, BRASS), tube(c, add(c, [0, 0.03, 0]), 0.016, 0.016, 6, METAL));
    dome.forEach(function (f) { f.floor = 0.5; f.pts = f.pts.map(function (p) { return turn(p, o, shake, 0, 1); }); f.ctr = turn(f.ctr, o, shake, 0, 1); });
    return tube(BELL, o, 0.1, 0.1, 10, METAL).concat(dome).map(function (f) { f.plain = true; return f; });
  }
  var stand = tube([0.98, DESK_Y, -0.5], [0.98, DESK_Y + 0.05, -0.5], 0.13, 0.12, 12, METAL);
  stand.push({ pts: stand.map(function (f) { return f.pts[3]; }), col: METAL, ctr: [0.98, DESK_Y, -0.5], lit: 0 });
  stand = stand.concat(
    tube([0.98, DESK_Y + 0.05, -0.5], [0.68, DESK_Y + 0.5, -0.56], 0.02, 0.02, 6, METAL),
    tube([0.7, DESK_Y + 0.46, -0.555], [0.62, DESK_Y + 0.62, -0.57], 0.07, 0.06, 8, METAL)
  );
  stand.forEach(function (p) { p.plain = true; });

  /* An arm in stiff pieces: shoulder to elbow, elbow to cuff, and a wing-tip. Every movement is a turn at a
     joint, so nothing stretches. The long feathers lie folded back along the forearm, and fan out as the wing opens. */
  function arm(side, lift, spread, tap) {
    function flip(p) { return [side * p[0], p[1], p[2]]; }
    var fan = Math.max(0, (spread - 0.4) / 0.6);     // once the arm is clear of the desk
    var shoulder = [0.38, -0.78, 0.04], rest = sub([0.67, DESK_Y + 0.17, -0.1], shoulder);
    var elbow = add(shoulder, mul(norm(lerp(rest, lerp([0.4, 0.02, 0.06], [0.24, 0.3, 0.06], steep), spread)), Math.hypot(rest[0], rest[1], rest[2])));
    function aim(low, high, press, open) { return lerp(lerp(lerp(low, high, lift), press, tap), open, spread); }
    var fore = norm(aim([-0.52, -0.07, -0.85], [0.12, 0.86, -0.5], [0.17, 0.16, -0.95], lerp([0.68, 0.72, -0.12], [0.12, 0.98, -0.12], steep))), wrist = add(elbow, mul(fore, 0.47));
    var d = norm(aim([-0.8, -0.2, -0.5], [-0.05, 1, -0.12], [0.1, -0.3, -0.9], lerp([0.62, 0.8, -0.05], [0.1, 0.99, -0.05], steep)));             // where the feathers point
    var n = aim([0.15, 0.8, -0.75], [0, 0.1, 1], [0, 0.9, -0.3], [0, 0.1, -1]);                                   // the back of the wing-tip
    n = norm(sub(n, mul(d, dot(n, d))));
    var across = cross(d, n);
    function hand(along, wide, high) { return add(wrist, add(mul(d, along), add(mul(across, wide), mul(n, high)))); }
    // three long feathers, the middle one on top
    var feathers = [[-0.14, 0.31, 0.015], [0.13, 0.33, 0.015], [-0.005, 0.44, 0.03]].map(function (f, i) {
      f = [f[0], f[1] * (1 - 0.35 * fan), f[2]];
      var w = f[0], q = [hand(-0.03, w * 0.35 - 0.055, f[2]), hand(-0.03, w * 0.35 + 0.055, f[2]), hand(f[1] * 0.6, w * 0.8 + 0.088, f[2] + 0.03),
        hand(f[1], w, f[2] - 0.03), hand(f[1] * 0.6, w * 0.8 - 0.088, f[2] + 0.03)];
      return { pts: q, col: i === 2 ? PAGE : PAGE2, ctr: null, lit: 0.3, lift: i === 2 ? 0.16 : 0.12, floor: 0.6 };
    });
    var down = [0, -1, 0.12], trail = norm(sub(down, mul(fore, dot(down, fore))));
    /* Open, it is an eagle's wing: broad feathers along the forearm, a shorter row laid over them, and at the end long
       separate fingers. Folded, only the first row shows, tucked in along the arm. */
    function plume(from, len, half, a, finger, col, lift) {
      var out = add(mul(fore, Math.cos(a)), mul(trail, Math.sin(a))), wide = mul(norm(cross(out, [0, 0, 1])), half);
      function at(k, w) { return add(add(from, mul(out, len * k)), mul(wide, w)); }
      function page(pts, c, l) { return { pts: pts, col: c, ctr: null, lit: 0.35, lift: l, floor: 0.5 }; }
      if (!finger) return [page([at(0, -0.6), at(0.72, -1), at(0.95, -0.55), at(1, 0.1), at(0.9, 0.75), at(0.7, 1), at(0, 0.6)], col, lift)];
      return [page([at(0, -0.5), at(0.36, -1), at(0.5, -0.56), at(0.5, 0.56), at(0.36, 1), at(0, 0.5)], col, lift),      // broad, then notched to a finger
        page([at(0.5, -0.56), at(0.86, -0.5), at(1, 0.12), at(0.86, 0.5), at(0.5, 0.56)], INKED, lift)];
    }
    var long = [];
    [0.98, 0.84, 0.7, 0.55, 0.4, 0.25, 0.1].forEach(function (k, i) {
      var root = add(add(elbow, mul(fore, 0.47 * k)), [0, 0, 0.06 + i * 0.008]), a = Math.PI * 0.97 + (1.12 + i * 0.1 - Math.PI * 0.97) * fan;
      long = long.concat(plume(root, 0.3 + (0.36 - i * 0.012) * fan, 0.06 + 0.04 * fan, a, false, i % 2 ? PAGE2 : PAGE, -0.25));
      if (fan > 0.05) long = long.concat(plume(add(root, [0, 0, -0.05]), 0.34 * fan, 0.075, a - 0.08, false, i % 2 ? PAGE : PAGE2, -0.12));
    });
    if (fan > 0.05) [[-0.36, 0.68], [-0.12, 0.8], [0.12, 0.87], [0.35, 0.87], [0.58, 0.82], [0.8, 0.75], [1, 0.68]].forEach(function (f, i) {
      var root = add(add(wrist, mul(fore, 0.05 - i * 0.012)), [0, 0, 0.03 + i * 0.006]);
      long = long.concat(plume(root, f[1] * (0.33 + 0.59 * fan) * (1 - 0.06 * steep), 0.07, (f[0] * (1 - 0.35 * steep) - 0.3 * steep) * fan + (1 - fan) * 0.4, true, i % 2 ? PAGE2 : PAGE, -0.18));
    });
    var upper = tube(shoulder, elbow, 0.064, 0.112, 6, PAGE2, 0.25), lower = tube(elbow, wrist, 0.112, 0.088, 6, PAGE, 0.25);
    var cuff = { pts: lower.map(function (f) { return f.pts[3]; }), col: LINING, ctr: elbow, lit: 0.1 };
    return long.concat(upper, lower, [cuff], feathers).map(function (f) { f.pts = f.pts.map(flip); if (f.ctr) f.ctr = flip(f.ctr); return f; });
  }

  /* the rest of the wing: long feathers folded behind the shoulder, reaching past the elbow. They swing up as the wing opens. */
  function folded(side, spread) {
    return [0, 1, 2, 3, 4, 5].map(function (i) {
      var a = 0.16 + i * 0.155 + spread * (0.12 + i * 0.05), len = 0.98 - i * 0.045, root = [0.27 + i * 0.012, -0.72 + i * 0.022, 0.2 - i * 0.015];
      var out = [Math.sin(a), -Math.cos(a), 0.06], wide = [Math.cos(a) * 0.105, Math.sin(a) * 0.105, 0];
      function at(k, w) { var p = add(add(root, mul(out, len * k)), mul(wide, w)); return [side * p[0], p[1], p[2]]; }
      return { pts: [at(0, -0.5), at(0.68, -1), at(1, 0), at(0.68, 1), at(0, 0.5)], col: i % 2 ? PAGE : PAGE2, ctr: null, lit: 0.3, floor: 0.42 + i * 0.03 };
    });
  }

  /* pages drifting behind the desk, waiting to be used */
  function leaves(t) {
    var out = [];
    for (var i = 0; i < 6; i++) {
      var a = t * 0.12 + i * 2 * Math.PI / 6, x = Math.cos(a) * 1.12, z = 0.75 + Math.sin(a) * 0.35, y = 0.12 + 0.3 * Math.sin(i * 2.3) + 0.06 * Math.sin(t * 0.5 + i);
      var flap = 0.5 * Math.sin(t * 0.4 + i * 1.7), o = [x, y, z];
      out.push({ pts: [[-0.11, -0.15, 0], [0.11, -0.15, 0], [0.11, 0.15, 0], [-0.11, 0.15, 0]].map(function (p) {
        return add(o, turn(turn(p, [0, 0, 0], flap, 0, 2), [0, 0, 0], 0.3 * Math.sin(i + t * 0.3), 0, 1));
      }), col: PAGE2, ctr: null, lit: 0.1, sheet: true });
    }
    return out;
  }

  /* ---------- drawing ---------- */
  var camera = 0, light = 0.3, steep = 0;             // steep: 1 where the picture is cut narrow, so that open wings go up and not out
  function view(p) { p = turn(p, [0, 0, 0], camera, 0, 2); return [p[0], p[1], p[2] + CAM_Z]; }
  function project(p) { var k = FOCAL / p[2]; return [CX + p[0] * k, CY - p[1] * k]; }
  function trace(pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
  }
  function mix2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  function paint(polys, place) {
    var list = [];
    polys.forEach(function (P) {
      function put(p) { return view(place ? place(p) : p); }
      var pts = P.pts.map(put), c = centre(pts), n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
      if (P.ctr ? dot(n, sub(c, put(P.ctr))) < 0 : dot(n, c) > 0) n = mul(n, -1);
      if (dot(n, c) >= 0) return;
      var br = 0.34 + 0.52 * Math.max(0, dot(n, LIGHT)) + 0.16 * Math.max(0, dot(n, FILL));
      br = Math.max(br, P.floor || 0);
      var warm = P.lit * light * 0.42;               // light coming through the paper
      list.push({ P: P, pts: pts.map(project), z: c[2] - (P.lift || 0),
        col: P.col.map(function (v, i) { return Math.min(255, v * br + GLOW[i] * warm) | 0; }) });
    });
    list.sort(function (a, b) { return b.z - a.z; });
    list.forEach(function (e) {
      var p = e.pts, fill = 'rgb(' + e.col.join(',') + ')';
      trace(p);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = 0.5;
      ctx.strokeStyle = e.P.plain ? fill : 'rgba(94, 62, 48, 0.55)';     // creases
      ctx.stroke();
      var rows = e.P.sheet ? 5 : e.P.text || 0, a, b;
      if (!rows) return;
      ctx.strokeStyle = 'rgba(38, 40, 78, 0.5)';     // handwriting, too small to read
      ctx.lineWidth = 0.55;
      for (var i = 1; i <= rows; i++) {
        var t = i / (rows + 1);
        if (e.P.sheet) { a = mix2(p[0], p[3], t); b = mix2(p[1], p[2], t); } else { a = mix2(p[0], p[1], t); b = mix2(p[0], p[2], t); }
        ctx.setLineDash([3 + i % 3, 1.1, 1.6 + i % 2, 1]);
        ctx.beginPath();
        ctx.moveTo.apply(ctx, mix2(a, b, 0.14));
        ctx.lineTo.apply(ctx, mix2(a, b, i % 4 === 3 ? 0.6 : 0.86));
        ctx.stroke();
      }
      ctx.setLineDash([]);
    });
  }
  function hole(pts) {                               // the cut edge of an opening, dark against the paper
    trace(pts.map(function (p) { return project(view(p)); }));
    ctx.fillStyle = ctx.strokeStyle = '#4a2430';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.fill();
    ctx.stroke();
  }
  function shine(pts, strength) {
    hole(pts);
    trace(pts.map(function (p) { return project(view(p)); }));
    ctx.fillStyle = 'rgb(255,' + Math.round(170 + 70 * strength) + ',' + Math.round(80 + 110 * strength) + ')';
    ctx.shadowColor = 'rgba(255, 160, 60, 0.95)';
    ctx.shadowBlur = 5 * SCALE * strength;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  /* ---------- behaviour ---------- */
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pose = { page: 0, turn: 0, wings: 0, tap: 0, crest: 0, lean: 0, open: 0, corner: 0, down: 0, yaw: still ? 0.24 : 0, tilt: 0, hand: 0, look: 0, cross: 0 };
  var blinkAt = 3;
  function ease(name, to, rate) { pose[name] += (to - pose[name]) * rate; }
  var READ = 32;                                     // seconds in one round of reading
  /* What it does while nobody is asking it anything, by the clock, so every screen shows the same. */
  function idle() {
    var s = Date.now() / 1000, round = Math.floor(s / READ), at = s % READ;
    function during(a, b) { return at >= a && at < b; }
    function sweep(a) { return during(a, a + 1.3) ? (1 - Math.cos(Math.PI * (at - a) / 1.3)) / 2 : 0; }
    return { page: sweep(7) || sweep(19), caught: during(12, 18.5), glance: during(24, 26.6), smile: round % 3 === 0 && during(25, 26.4), stretch: round % 4 === 2 && during(28.5, 31) };
  }
  function step(t) {
    var up = state.live || state.soon || state.talking, mood = state.mood, me = up ? {} : idle(), since = (Date.now() - rungAt) / 1000;
    pose.page = me.page || 0;
    pose.glad = mood === 'glad' || !!me.smile;
    ease('turn', me.page ? 1 : 0, 0.2);
    ease('wings', mood === 'wings' || me.stretch ? 1 : 0, 0.13);
    ease('tap', since < 0.55 ? 1 : 0, since < 0.55 ? 0.42 : 0.16);
    ease('crest', mood === 'unsure' || mood === 'sad' ? 0.72 : mood === 'glad' || me.caught ? -0.3 : mood === 'cross' ? -0.42 : 0, 0.14);
    ease('cross', mood === 'cross' ? 1 : 0, 0.3);
    ease('lean', me.caught ? 1 : 0, 0.06);
    beat *= 0.8;
    point *= 0.985;
    var chatter = state.talking ? Math.max(beat, 0.5 + 0.5 * Math.sin(t * 17) * Math.sin(t * 7.3 + 1)) : 0;
    ease('open', chatter, 0.45);
    ease('corner', state.talking && point > 0.45 && mood !== 'sad' && mood !== 'unsure' ? 1 : 0, 0.13);
    ease('down', mood === 'sad' ? 0.35 : up ? 0 : me.glance ? 0.05 : 1, me.glance ? 0.2 : 0.07);
    // a bird holds its head still, then turns it all at once
    var k = Math.floor(t / 1.7 + 0.3 * Math.sin(t * 0.6)), a = Math.sin(k * 12.9), b = Math.sin(k * 7.7 + 2);
    ease('yaw', (a < 0 ? -1 : 1) * (up ? 0.14 + 0.2 * Math.abs(a) : 0.1), up ? 0.24 : 0.12);
    ease('tilt', up ? 0.15 * b : 0.05 * b, up ? 0.24 : 0.12);
    ease('hand', state.talking && since > 1.5 && mood !== 'sad' && point > 0.3 ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0, 0.08);
    ease('look', up ? -0.08 * pose.yaw + 0.008 * Math.sin(t * 0.7) : -0.016 + 0.032 * (t * (me.caught ? 0.8 : 0.35) % 1), 0.2);
    light += ((mood === 'sad' ? 0.16 + 0.1 * pose.open : mood === 'glad' ? 1 : state.talking ? 0.72 + 0.28 * pose.open : up ? 0.55 : 0.28 + 0.06 * Math.sin(t * 0.9)) - light) * 0.12;
    if (t > blinkAt + 0.2) blinkAt = t + 2.5 + 3 * Math.random();
  }

  function draw(t, still) {
    var frame = canvas.parentElement.getBoundingClientRect();
    steep = frame.width && frame.width < frame.height * 0.85 ? 1 : 0;
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, RW, RH);
    function place(p) {
      p = turn(p, NECK, -pose.down * 0.3 - pose.lean * 0.09, 1, 2);     // nods towards the book
      p = turn(p, NECK, pose.yaw, 0, 2);
      return turn(p, NECK, pose.tilt, 0, 1);
    }
    paint(leaves(still ? 2 : t));
    paint(folded(1, pose.wings));
    paint(folded(-1, pose.wings));
    paint(coat);
    paint(ruff, place);
    paint(crest(pose.crest), place);
    // the eyes are gaps in the paper, so the light shows through them
    paint(headPolys(pose.corner), place);
    var blink = !still && t > blinkAt && t < blinkAt + 0.2 ? 0.1 : 1;
    var lids = blink * (1 - 0.45 * pose.down + 0.35 * pose.lean), glad = still ? state.mood === 'glad' : pose.glad;
    shine(eye(1, lids, glad).map(place), 0.3 + 0.7 * light);
    shine(eye(-1, lids, glad).map(place), 0.3 + 0.7 * light);

    if (blink === 1 && !glad) {                               // pupils of ink: along the lines of the book, or out at the viewer
      [1, -1].forEach(function (side) {
        var x = side * 0.163 + pose.look, c = project(view(place([x, 0.11 - 0.012 * pose.down, -0.4 + (Math.abs(x) - 0.075) * 0.68])));
        ctx.save();
        trace(eye(side, lids).map(place).map(function (p) { return project(view(p)); }));
        ctx.clip();                                  // never outside the eye
        ctx.beginPath();
        ctx.arc(c[0], c[1], 2.1, 0, 2 * Math.PI);
        ctx.fillStyle = '#2a1430';
        ctx.fill();
        ctx.restore();
      });
    }

    // the light shows down the throat when the beak opens
    paint(beakLower(pose.open), place);
    var hinge = gape(pose.open), root = [0, LOWER.w[1], LOWER.w[2]], tip = lerp(LOWER.y, root, 0.42), edge = lerp(LOWER.w, root, 0.3);
    if (pose.open > 0.04) {
      paint([{ pts: [LOWER.w, LOWER.y, mirror(LOWER.w)].map(hinge), col: CARD, ctr: null, lit: 0.4, floor: 0.7 }], place);
      shine([edge, tip, mirror(edge)].map(hinge).map(place), light);
    }
    paint(beakUpper(), place);

    paint(desk);
    // the nameplate, laid on the front of the desk so that it turns with it
    var o = project(view([0, -1.62, -0.8])), px = project(view([0.1, -1.62, -0.8])), py = project(view([0, -1.72, -0.8])), k = 0.1 * FOCAL / (CAM_Z - 0.8);
    ctx.save();
    ctx.transform((px[0] - o[0]) / k, (px[1] - o[1]) / k, (py[0] - o[0]) / k, (py[1] - o[1]) / k, o[0], o[1]);
    ctx.fillStyle = 'rgb(220,160,60)';
    ctx.fillRect(-27, -7.5, 54, 15);
    ctx.fillStyle = '#2a0f2e';
    ctx.font = "900 10px Archivo, 'Arial Black', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOLIO', 0, 0.5);
    ctx.restore();
    paint(book);
    if (pose.page > 0 && pose.page < 1) paint(leaf(pose.page));
    var ago = still ? 9 : (Date.now() - rungAt) / 1000 - 0.25;
    paint(bell(ago > 0 && ago < 1.2 ? 0.13 * Math.sin(ago * 42) * (1 - ago / 1.2) : 0));
    paint(arm(1, 0.16 * pose.turn, pose.wings, 0));
    paint(arm(-1, pose.hand, pose.wings, pose.tap));
    paint(stand);                                    // the microphone is nearer than the arm beside it
    var lamp = project(view([0.605, DESK_Y + 0.66, -0.57]));
    ctx.beginPath();
    ctx.arc(lamp[0], lamp[1], 2.4, 0, 2 * Math.PI);
    ctx.fillStyle = state.talking ? '#ff2a2a' : '#4a1216';
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = state.talking ? 14 : 0;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  var last = -1000;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - last < (still ? 500 : 40)) return;
    last = ts;
    var t = ts / 1000;
    if (still) {                                     // no movement: only the light and the lamp change
      light = state.talking ? 0.85 : 0.45;
    } else {
      step(t);
      camera = 0.1 * Math.sin(t * 0.2);
    }
    draw(t, still);
  }
  requestAnimationFrame(loop);
})();
