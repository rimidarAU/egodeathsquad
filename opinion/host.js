/* The host: a figure folded from written pages, with a light inside. Drawn as flat-shaded polygons like the news
   anchors. It reads between briefings, looks up just before one, and brightens as it speaks. The folded corner of
   its head lifts when it has a point to make. channel.js tells it what is happening through window.KNNHost. */
(function () {
  'use strict';

  var state = { talking: false, live: false, soon: false };
  var beat = 0, point = 0;                          // set by a spoken word, and by the start of a line
  window.KNNHost = {
    set: function (talking, live, soon) { state.talking = talking; state.live = live; state.soon = soon; },
    word: function () { beat = 1; },
    line: function () { point = 1; }
  };

  var canvas = document.getElementById('canvas-host');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var RW = 240, RH = 220, SCALE = 3, FOCAL = 270, CAM_Z = 4.5, CX = 120, CY = 84;
  canvas.width = RW * SCALE;
  canvas.height = RH * SCALE;

  var PAGE = [236, 228, 208], PAGE2 = [214, 204, 184], LINING = [178, 74, 84], GLOW = [255, 168, 74];
  var DESK_TOP = [104, 58, 44], DESK_FRONT = [70, 34, 34], TRIM = [220, 160, 60], METAL = [70, 70, 78];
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
    M: [0.14, -0.135, -0.31], L: [0, -0.185, -0.37], E: [0, -0.38, -0.25], F: [0.2, -0.29, -0.08],
    G: [0.3, 0.34, 0.2], K: [0, 0.4, 0.34], I: [0.27, -0.12, 0.22], J: [0, -0.22, 0.28]
  };
  var FOLDS = ['TAB', 'TBG', 'TGK', 'BCG', 'APB', 'BPQ', 'BQC', 'PNQ', 'NSQ', 'QSD', 'QDC', 'NUS', 'UMS', 'SMD',
    'LEM', 'MEF', 'MFD', 'CDI', 'CIG', 'DFI', 'GIJ', 'GJK', 'FIJ', 'EFJ'];
  var WRITTEN = { BCG: 1, TBG: 1, QDC: 1, CDI: 1, MFD: 1 };
  var HEAD_C = [0, 0.05, 0];

  function headPolys(open, corner) {
    var out = [];
    function at(name, side) {
      var p = H[name];
      if (name === 'L' || name === 'E' || name === 'F') p = [p[0], p[1] - open * (name === 'F' ? 0.03 : 0.085), p[2]];
      return side < 0 ? mirror(p) : p;
    }
    [1, -1].forEach(function (side) {
      FOLDS.forEach(function (f) {
        out.push({ pts: f.split('').map(function (n) { return at(n, side); }), col: PAGE, ctr: HEAD_C, lit: 0.5, text: WRITTEN[f] ? 5 : 0 });
      });
    });
    // the turned-down corner: it lies on the forehead, and swings out and up when lifted
    var tip = lerp([0.05, 0.27, -0.36], [0.4, 0.66, -0.16], corner);
    tip[2] -= 0.22 * Math.sin(Math.PI * corner);
    out.push({ pts: [[0.03, 0.545, -0.05], [0.29, 0.31, -0.215], tip], col: LINING, ctr: null, lit: 0.12, lift: 0.3 });
    return out;
  }
  /* rounded openings, a little lower at the outside; the upper lid comes down to read or to blink */
  function eye(side, lids) {
    var pts = [];
    for (var k = 0; k < 8; k++) {
      var a = 2 * Math.PI * (k + 0.5) / 8, x = 0.165 + 0.064 * Math.cos(a), up = Math.sin(a);
      var y = 0.1 - 0.12 * (x - 0.165) + 0.056 * (up > 0 ? up * lids : up * Math.max(0.15, 0.4 + 0.6 * lids));
      pts.push([side * x, y, -0.4 + (x - 0.075) * 0.68]);
    }
    return pts;
  }

  /* ---------- the coat: a few large pages, pleated down the front ---------- */
  var coat = [];
  (function () {
    var c = { k: [0, -0.66, -0.2], t: [0.27, -0.36, -0.05], w: [0.2, -0.95, -0.31], v: [0, -1.36, -0.36], x: [0.4, -1.36, -0.32],
      s: [0.6, -0.76, 0], e: [0.72, -1.36, -0.08], b: [0.24, -0.5, 0.2], n: [0, -0.46, -0.06] };
    [['ktw', PAGE2, 7], ['kwv', PAGE, 6], ['tsw', PAGE, 9], ['wsx', PAGE2, 9], ['wxv', PAGE2, 6], ['sex', PAGE, 7], ['tbs', PAGE2, 0], ['ntk', LINING, 0]].forEach(function (f) {
      [1, -1].forEach(function (side) {
        coat.push({ pts: f[0].split('').map(function (n) { return side < 0 ? mirror(c[n]) : c[n]; }), col: f[1],
          ctr: f[1] === LINING ? null : [0, -1.1, 0.1], lit: 0.3, text: f[2] });
      });
    });
    coat = coat.concat(tube([0, -0.62, 0.02], [0, -0.2, 0.02], 0.12, 0.13, 6, PAGE2, 0.8));
  })();

  var desk = box(-1.3, 1.3, -2.6, DESK_Y - 0.06, -0.78, 0.2, DESK_FRONT).concat(box(-1.36, 1.36, DESK_Y - 0.06, DESK_Y, -0.86, 0.24, TRIM, DESK_TOP));
  var props = [].concat(
    [1, -1].map(function (s) {                      // an open book
      return { pts: [[0, DESK_Y + 0.02, -0.8], [s * 0.3, DESK_Y + 0.05, -0.8], [s * 0.3, DESK_Y + 0.05, -0.5], [0, DESK_Y + 0.02, -0.5]], col: PAGE, ctr: null, lit: 0.2 };
    }),
    tube([0.98, DESK_Y, -0.5], [0.98, DESK_Y + 0.05, -0.5], 0.13, 0.12, 12, METAL),
    tube([0.98, DESK_Y + 0.05, -0.5], [0.68, DESK_Y + 0.5, -0.56], 0.02, 0.02, 6, METAL),
    tube([0.7, DESK_Y + 0.46, -0.555], [0.62, DESK_Y + 0.62, -0.57], 0.07, 0.06, 8, METAL)
  );
  props.forEach(function (p) { p.plain = true; });

  function arm(side, lift) {
    var elbow = [side * 0.74, DESK_Y + 0.13, -0.08], wrist = lerp([side * 0.46, DESK_Y + 0.12, -0.52], [side * 0.86, DESK_Y + 0.5, -0.5], lift);
    // each point of the hand, flat on the desk and raised
    function hand(rest, raised) { var p = lerp(rest, raised, lift); return add(wrist, [side * p[0], p[1], p[2]]); }
    var knuckle = hand([-0.1, 0.075, -0.06], [-0.07, 0.14, -0.04]), tip = hand([-0.27, -0.05, -0.14], [0.03, 0.34, -0.02]);
    var heel = hand([0, -0.08, -0.05], [0.09, 0, -0.04]), top = hand([0, 0.075, 0], [-0.07, -0.01, -0.02]), thumb = hand([-0.13, 0.15, 0.02], [-0.2, 0.13, -0.03]);
    return tube(elbow, wrist, 0.14, 0.1, 5, PAGE2, 0.25).concat([
      { pts: [top, knuckle, heel], col: PAGE, ctr: null, lit: 0.25, lift: 0.1 },
      { pts: [knuckle, tip, heel], col: PAGE2, ctr: null, lit: 0.25, lift: 0.1 },
      { pts: [top, thumb, knuckle], col: PAGE, ctr: null, lit: 0.25, lift: 0.08 }
    ]);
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
  var camera = 0, light = 0.3;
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
  var pose = { open: 0, corner: 0, down: 0, yaw: 0, tilt: 0, hand: 0, look: 0 };
  var blinkAt = 3;
  function ease(name, to, rate) { pose[name] += (to - pose[name]) * rate; }
  function step(t) {
    var up = state.live || state.soon || state.talking;
    beat *= 0.8;
    point *= 0.985;
    var chatter = state.talking ? Math.max(beat, 0.5 + 0.5 * Math.sin(t * 17) * Math.sin(t * 7.3 + 1)) : 0;
    ease('open', chatter, 0.45);
    ease('corner', state.talking && point > 0.45 ? 1 : 0, 0.13);
    ease('down', up ? 0 : 1, 0.07);
    ease('yaw', up ? 0.13 * Math.sin(t * 0.55) : 0.1 * Math.sin(t * 0.35), 0.06);
    ease('tilt', state.talking ? 0.06 * Math.sin(t * 0.8 + 1) : 0, 0.06);
    ease('hand', state.talking && point > 0.3 ? 0.75 + 0.25 * Math.sin(t * 2.2) : 0, 0.08);
    ease('look', up ? -0.08 * pose.yaw + 0.008 * Math.sin(t * 0.7) : -0.016 + 0.032 * (t * 0.35 % 1), 0.2);
    light += ((state.talking ? 0.72 + 0.28 * pose.open : up ? 0.55 : 0.28 + 0.06 * Math.sin(t * 0.9)) - light) * 0.12;
    if (t > blinkAt + 0.2) blinkAt = t + 2.5 + 3 * Math.random();
  }

  function draw(t, still) {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, RW, RH);
    function place(p) {
      p = turn(p, NECK, -pose.down * 0.3, 1, 2);     // nods towards the book
      p = turn(p, NECK, pose.yaw, 0, 2);
      return turn(p, NECK, pose.tilt, 0, 1);
    }
    paint(leaves(still ? 2 : t));
    paint(coat);
    // the open mouth and the eyes are gaps in the paper, so the light shows through them
    paint(headPolys(pose.open, pose.corner), place);
    var L = [0, H.L[1] - pose.open * 0.085, H.L[2]];
    if (pose.open > 0.04) shine([H.U, H.M, L, mirror(H.M)].map(place), light);
    var blink = !still && t > blinkAt && t < blinkAt + 0.2 ? 0.1 : 1;
    var lids = blink * (1 - 0.45 * pose.down);
    shine(eye(1, lids).map(place), 0.3 + 0.7 * light);
    shine(eye(-1, lids).map(place), 0.3 + 0.7 * light);

    if (blink === 1) {                               // pupils of ink: along the lines of the book, or out at the viewer
      [1, -1].forEach(function (side) {
        var x = side * 0.158 + pose.look, c = project(view(place([x, 0.1 - 0.022 * pose.down, -0.4 + (Math.abs(x) - 0.075) * 0.68])));
        ctx.beginPath();
        ctx.arc(c[0], c[1], 1.75, 0, 2 * Math.PI);
        ctx.fillStyle = '#2a1430';
        ctx.fill();
      });
    }

    paint(desk);
    var plate = project(view([0, -1.62, -0.8]));
    ctx.fillStyle = 'rgb(220,160,60)';
    ctx.fillRect(plate[0] - 27, plate[1] - 7.5, 54, 15);
    ctx.fillStyle = '#2a0f2e';
    ctx.font = "900 10px Archivo, 'Arial Black', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FOLIO', plate[0], plate[1] + 0.5);
    paint(props);
    paint(arm(1, 0));
    paint(arm(-1, pose.hand));
    var lamp = project(view([0.605, DESK_Y + 0.66, -0.57]));
    ctx.beginPath();
    ctx.arc(lamp[0], lamp[1], 2.4, 0, 2 * Math.PI);
    ctx.fillStyle = state.talking ? '#ff2a2a' : '#4a1216';
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = state.talking ? 14 : 0;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
