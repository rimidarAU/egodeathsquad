/* KNN 24 studio: the two anchors, drawn on canvas as flat-shaded low-poly figures (painter's sort, no
   textures). Their mouths, heads, eyes and hands follow whoever is speaking; the voices are in broadcast.js. */
(function () {
  'use strict';

  var RW = 180, RH = 220;          // raster size, scaled up with pixelated rendering
  var FOCAL = 270, CAM_Z = 4.5;    // camera sits at the origin looking down +z
  var CX = 90, CY = 78;
  var LIGHT = norm([-0.5, 0.7, -0.5]);
  var FILL = norm([0.7, 0.1, -0.6]);
  var SCALE = 2;                   // the picture is drawn at twice the raster size, for finer detail
  var HEAD_DROP = 0.17;            // the head sits this much lower on the shoulders: a shorter neck
  var PIVOT_NECK = [0, -0.4 - HEAD_DROP, 0];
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
    iris: [92, 122, 150], brow: [150, 150, 158], lip: [176, 84, 92],
    long: true, glasses: true, pen: false, scarf: true, lines: true
  };
  var CFG_B = {
    skin: [168, 118, 88], hair: [26, 22, 20], suit: [78, 80, 58],
    shirt: [238, 238, 232], tie: [230, 176, 40], lapel: [60, 62, 44],
    iris: [70, 44, 30], brow: [26, 22, 20], lip: [128, 72, 66],
    long: false, glasses: false, pen: true, scarf: false, lines: false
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

  /* An ellipsoid of flat facets. keep(centre) drops facets; shape(point) reshapes it (a jaw, a taper). */
  function ellipsoid(c, r, nLat, nLon, col, grp, keep, shape) {
    var out = [];
    function P(t, p) {
      var q = [c[0] + r[0] * Math.sin(t) * Math.cos(p),
               c[1] + r[1] * Math.cos(t),
               c[2] + r[2] * Math.sin(t) * Math.sin(p)];
      return shape ? shape(q) : q;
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

  /* one flat polygon; ctr is any point behind it, so its lit side faces away from that point */
  function poly(pts, col, grp, ctr) { return [{ pts: pts, col: col, grp: grp, ctr: ctr }]; }

  function darker(c, f) { return [c[0] * f, c[1] * f, c[2] * f]; }
  function mix(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }

  /* ---------- the head, in head-local coordinates (front is -z) ---------- */
  var HEAD_C = [0, 0.1, 0], HEAD_R = [0.335, 0.44, 0.37];
  /* below the cheekbones the skull narrows to a jaw and chin */
  function jawTaper(y) {
    var d = (HEAD_C[1] - y) / HEAD_R[1];
    return d <= 0 ? 1 : 1 - 0.3 * Math.pow(Math.min(1, d), 1.6);
  }
  function headShape(q) {
    var f = jawTaper(q[1]);
    var d = Math.max(0, (HEAD_C[1] - q[1]) / HEAD_R[1]);
    return [q[0] * f, q[1], q[2] * (q[2] > 0 ? 1 - 0.18 * d : 1 - 0.05 * d)];
  }
  /* depth of the face surface at (x, y), so that features sit on it */
  function faceZ(x, y) {
    var f = jawTaper(y), dy = (y - HEAD_C[1]) / HEAD_R[1], dx = x / (HEAD_R[0] * f);
    var d = Math.max(0, (HEAD_C[1] - y) / HEAD_R[1]);
    return -HEAD_R[2] * Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy)) * (1 - 0.05 * d);
  }
  /* a small flat patch lying on the face: centre (x, y), width, height, lifted off the skin by `lift` */
  function patch(x, y, w, h, lift, col) {
    var x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
    return poly([[x0, y0, faceZ(x0, y0) - lift], [x1, y0, faceZ(x1, y0) - lift],
                 [x1, y1, faceZ(x1, y1) - lift], [x0, y1, faceZ(x0, y1) - lift]], col, 'head', HEAD_C);
  }

  /* ---------- the chest ---------- */
  var CHEST_C = [0, -1.04, 0.02], CHEST_R = [0.5, 0.56, 0.3];
  function chestZ(x, y) {
    var dx = x / CHEST_R[0], dy = (y - CHEST_C[1]) / CHEST_R[1];
    return CHEST_C[2] - CHEST_R[2] * Math.sqrt(Math.max(0.02, 1 - dx * dx - dy * dy));
  }
  /* a strip of cloth lying on the chest between two heights; xa and xb give its left and right edge at a height */
  function cloth(L, yTop, yBot, rows, xa, xb, lift, col) {
    for (var k = 0; k < rows; k++) {
      var y0 = yTop + (yBot - yTop) * k / rows, y1 = yTop + (yBot - yTop) * (k + 1) / rows;
      var a0 = xa(y0), b0 = xb(y0), a1 = xa(y1), b1 = xb(y1);
      L.push({ pts: [[a0, y0, chestZ(a0, y0) - lift], [b0, y0, chestZ(b0, y0) - lift],
                     [b1, y1, chestZ(b1, y1) - lift], [a1, y1, chestZ(a1, y1) - lift]], col: col, grp: 'body', ctr: CHEST_C });
    }
  }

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

    /* chest, shoulders and upper arms: rounded, in the suit; the chest rises a little with each breath */
    var swell = 1 + pose.chest;
    add(ellipsoid(CHEST_C, [CHEST_R[0], CHEST_R[1], CHEST_R[2] * swell], 9, 14, cfg.suit, 'body', function (c) { return c[1] > -1.42; }));
    add(ellipsoid([-0.44, -0.74, 0.03], [0.2, 0.15, 0.22], 5, 8, cfg.suit, 'body', null));
    add(ellipsoid([0.44, -0.74, 0.03], [0.2, 0.15, 0.22], 5, 8, cfg.suit, 'body', null));
    add(ellipsoid([-0.57, -1.02, -0.04], [0.125, 0.34, 0.15], 6, 8, cfg.suit, 'body', null));
    add(ellipsoid([0.57, -1.02, -0.04], [0.125, 0.34, 0.15], 6, 8, cfg.suit, 'body', null));
    /* neck */
    add(ellipsoid([0, -0.43, 0.03], [0.12, 0.2, 0.125], 5, 8, darker(sk, 0.94), 'body', null));

    /* shirt front, lapels and tie (or scarf) lying on the chest */
    function vEdge(y) { return 0.135 * Math.max(0, (y + 1.02) / 0.5); }       // the V of the jacket
    cloth(L, -0.52, -1.02, 6, function (y) { return -vEdge(y); }, vEdge, 0.012, cfg.shirt);
    cloth(L, -0.5, -1.04, 6, function (y) { return -vEdge(y) - 0.1; }, function (y) { return -vEdge(y); }, 0.022, cfg.lapel);
    cloth(L, -0.5, -1.04, 6, vEdge, function (y) { return vEdge(y) + 0.1; }, 0.022, cfg.lapel);
    /* shirt collar points */
    add(poly([[-0.13, -0.5, chestZ(-0.13, -0.5) - 0.03], [-0.01, -0.54, chestZ(0, -0.54) - 0.035], [-0.07, -0.63, chestZ(-0.07, -0.63) - 0.03]], cfg.shirt, 'body', CHEST_C));
    add(poly([[0.13, -0.5, chestZ(0.13, -0.5) - 0.03], [0.07, -0.63, chestZ(0.07, -0.63) - 0.03], [0.01, -0.54, chestZ(0, -0.54) - 0.035]], cfg.shirt, 'body', CHEST_C));
    if (cfg.scarf) {
      /* a knotted scarf at the throat */
      cloth(L, -0.53, -0.66, 2, function (y) { return -0.075 + (y + 0.53) * 0.2; }, function (y) { return 0.075 - (y + 0.53) * 0.2; }, 0.04, cfg.tie);
      cloth(L, -0.64, -0.86, 3, function (y) { return -0.03 - (-0.64 - y) * 0.22; }, function (y) { return 0.03 + (-0.64 - y) * 0.22; }, 0.03, darker(cfg.tie, 0.85));
    } else {
      cloth(L, -0.53, -0.61, 1, function () { return -0.045; }, function () { return 0.045; }, 0.04, cfg.tie);   // the knot
      cloth(L, -0.61, -1.0, 5, function (y) { return -0.03 - (-0.61 - y) * 0.05; }, function (y) { return 0.03 + (-0.61 - y) * 0.05; }, 0.03, darker(cfg.tie, 0.92));
    }
    if (cfg.pen) cloth(L, -0.78, -0.96, 1, function () { return 0.2; }, function () { return 0.228; }, 0.035, [230, 70, 70]);

    /* forearms and hands: left hand does the coughing, right hand gestures; both rest on the desk */
    [['handL', -1], ['handR', 1]].forEach(function (h) {
      var g = h[0], sx = h[1];
      add(ellipsoid([sx * 0.49, -1.12, -0.36], [0.1, 0.1, 0.27], 5, 8, cfg.suit, g, null));
      add(ellipsoid([sx * 0.44, -1.185, -0.58], [0.075, 0.03, 0.03], 3, 6, cfg.shirt, g, null));          // cuff
      add(ellipsoid([sx * 0.43, -1.215, -0.66], [0.085, 0.042, 0.105], 4, 8, sk, g, null));               // hand
      add(ellipsoid([sx * 0.37, -1.222, -0.63], [0.03, 0.028, 0.06], 3, 5, darker(sk, 0.96), g, null));   // thumb
    });

    /* ---- head ---- */
    add(ellipsoid(HEAD_C, HEAD_R, 11, 16, sk, 'head', null, headShape));
    /* ears */
    add(ellipsoid([-0.335, 0.085, 0.03], [0.04, 0.085, 0.06], 4, 6, darker(sk, 0.95), 'head', null));
    add(ellipsoid([0.335, 0.085, 0.03], [0.04, 0.085, 0.06], 4, 6, darker(sk, 0.95), 'head', null));
    /* hair */
    if (cfg.long) {
      /* a silver bob: full on top, swept across the brow, falling to the jaw at the sides */
      add(ellipsoid([0, 0.15, 0.03], [0.375, 0.47, 0.41], 9, 14, hr, 'head', function (c) {
        return c[1] > 0.3 + 0.5 * c[0] * c[0] + (c[2] < 0 ? 0.06 * (c[0] + 0.3) : 0) || (c[2] > 0.08 && c[1] > -0.2);
      }));
      add(ellipsoid([-0.3, 0.03, 0.06], [0.09, 0.3, 0.27], 6, 8, darker(hr, 0.95), 'head', null));
      add(ellipsoid([0.3, 0.03, 0.06], [0.09, 0.3, 0.27], 6, 8, darker(hr, 0.95), 'head', null));
    } else {
      /* short dark hair, close at the sides */
      add(ellipsoid([0, 0.14, 0.02], [0.355, 0.465, 0.395], 9, 14, hr, 'head', function (c) {
        return c[1] > 0.34 + 0.35 * c[0] * c[0] || (c[2] > 0.06 && c[1] > 0.0) || (c[2] > -0.12 && c[1] > 0.2);
      }));
    }

    /* eyes: white, coloured iris, pupil, a lid that closes, a lash line, and brows that move */
    var eyeY = 0.135;
    [-0.125, 0.125].forEach(function (ex) {
      var sgn = ex < 0 ? -1 : 1;
      add(patch(ex, eyeY, 0.105, 0.05, 0.004, EYE_WHITE));
      add(patch(ex + pose.pupilX, eyeY + pose.pupilY, 0.046, 0.046, 0.008, cfg.iris));
      add(patch(ex + pose.pupilX, eyeY + pose.pupilY, 0.022, 0.022, 0.011, PUPIL));
      var h = Math.max(0.006, pose.blink);                       // upper lid, grows down when blinking
      add(patch(ex, eyeY + 0.029 - h / 2, 0.115, h, 0.014, darker(sk, 0.93)));
      add(patch(ex, eyeY + 0.027 - Math.max(0, h - 0.006), 0.112, 0.007, 0.016, darker(sk, 0.45)));   // lash line
      add(patch(ex, eyeY - 0.033, 0.1, 0.012, 0.006, darker(sk, 0.9)));                             // lower lid
      /* brow: lifts with emphasis, and its inner end drops as tempers rise */
      var bx0 = ex - sgn * 0.065, bx1 = ex + sgn * 0.07;         // inner end, outer end
      var by0 = eyeY + 0.075 + pose.brow - pose.browTilt, by1 = eyeY + 0.07 + pose.brow + pose.browTilt * 0.3;
      add(poly([[bx0, by0 - 0.013, faceZ(bx0, by0) - 0.018], [bx1, by1 - 0.01, faceZ(bx1, by1) - 0.018],
                [bx1, by1 + 0.01, faceZ(bx1, by1) - 0.018], [bx0, by0 + 0.013, faceZ(bx0, by0) - 0.018]], cfg.brow, 'head', HEAD_C));
      if (cfg.glasses) {
        var gz = faceZ(ex, eyeY) - 0.045;
        add(box([ex, eyeY + 0.05, gz], [0.17, 0.012, 0.012], GLASS, 'head'));
        add(box([ex, eyeY - 0.05, gz], [0.17, 0.012, 0.012], GLASS, 'head'));
        add(box([ex + sgn * 0.085, eyeY, gz], [0.012, 0.1, 0.012], GLASS, 'head'));
        add(box([ex - sgn * 0.085, eyeY, gz], [0.012, 0.1, 0.012], GLASS, 'head'));
        add(box([ex + sgn * 0.15, eyeY + 0.03, gz + 0.17], [0.012, 0.012, 0.34], GLASS, 'head'));     // arm to the ear
      }
    });
    if (cfg.glasses) add(box([0, eyeY + 0.03, faceZ(0, eyeY) - 0.04], [0.085, 0.012, 0.012], GLASS, 'head'));

    /* nose: a wedge with a lit bridge, two sides and an underside */
    var nTop = [0, 0.12, faceZ(0, 0.12) - 0.012], nTip = [0, -0.035, faceZ(0, -0.035) - 0.075];
    var nL = [-0.052, -0.05, faceZ(-0.052, -0.05) - 0.006], nR = [0.052, -0.05, faceZ(0.052, -0.05) - 0.006];
    var nIn = [0, 0, -0.2];
    add(poly([nTop, nTip, nL], darker(sk, 0.93), 'head', nIn));
    add(poly([nTop, nR, nTip], mix(sk, [255, 255, 255], 0.06), 'head', nIn));
    add(poly([nL, nTip, nR], darker(sk, 0.78), 'head', nIn));

    /* mouth: upper lip, lower lip that drops with the jaw, and the dark between them */
    var open = Math.max(0, pose.mouth - 0.012), mw = 0.135 - open * 0.5, my = -0.165;
    if (open > 0.004) add(patch(0, my - open / 2, mw * 0.86, open + 0.006, 0.006, MOUTH_IN));
    add(patch(0, my + 0.011, mw, 0.02, 0.009, cfg.lip));
    add(patch(0, my - 0.012 - open, mw * 0.9, 0.024, 0.01, mix(cfg.lip, sk, 0.25)));
    /* a shadow under the lower lip and the line from nose to mouth give the face some age */
    add(patch(0, my - 0.045 - open, 0.07, 0.01, 0.004, darker(sk, 0.88)));
    if (cfg.lines) {
      add(patch(-0.1, -0.1, 0.012, 0.08, 0.004, darker(sk, 0.86)));
      add(patch(0.1, -0.1, 0.012, 0.08, 0.004, darker(sk, 0.86)));
    }

    return L;
  }

  /* pose offset applied per group, then the body as a whole */
  function xform(p, grp, pose) {
    var q = p;
    if (grp === 'head') {
      q = [q[0], q[1] - HEAD_DROP, q[2]];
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
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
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
      var br = 0.4 + 0.5 * lam + 0.14 * Math.max(0, dot(n, FILL));   // key light, and a soft fill from the other side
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
      ctx.lineWidth = 0.4;
      ctx.fill();
      ctx.stroke();
    }
  }

  /* ---------- per-anchor state and idle behaviour ---------- */
  function makeAnchor(id, cfg, phase) {
    var canvas = document.getElementById(id);
    if (!canvas || !canvas.getContext) return null;
    canvas.width = RW * SCALE;
    canvas.height = RH * SCALE;
    var ctx = canvas.getContext('2d');
    var key = id === 'canvas-a' ? 'a' : 'b';
    return {
      ctx: ctx, cfg: cfg, phase: phase,
      key: key, other: key === 'a' ? 'b' : 'a',
      toOther: key === 'a' ? -1 : 1,          // which way to turn the head to face the other desk
      talk: 0, listen: 0, yaw: 0, pitch: 0, gesture: 0, brow: 0,
      gazeX: 0, gazeY: 0, gazeToX: 0, gazeToY: 0, nextGaze: 0,
      nextNod: 4, nodStart: -10,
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
  function ease(cur, to, rate) { return cur + (to - cur) * rate; }

  /* How frayed the hour is: 0 until 20:00, rising to 1 by 50:00, calm again for the bumper. */
  function strain() {
    var sec = (Date.now() % 3600000) / 1000;
    if (sec >= 3300 || sec < 1200) return 0;
    return Math.min(1, (sec - 1200) / 1800);
  }

  function step(a, t) {
    var ph = a.phase;
    var speaking = !!(window.KNNSpeaking && window.KNNSpeaking[a.key]);
    var otherSpeaking = !!(window.KNNSpeaking && window.KNNSpeaking[a.other]);
    var heat = strain();
    var live = 1 + heat * 0.9;                 // everything moves more as tempers rise

    a.talk = ease(a.talk, speaking ? 1 : 0, 0.2);
    a.listen = ease(a.listen, otherSpeaking && !speaking ? 1 : 0, 0.06);

    /* where the head points: to camera while reading, toward the other desk while listening,
       with glances across while speaking, and squarely at the other when both talk at once */
    var glance = Math.sin(t * 0.31 + ph * 1.7) > 0.72 ? 1 : 0;
    var yawTo = Math.sin(t * 0.37 + ph) * 0.05
      + a.toOther * (0.3 * a.listen + 0.2 * a.talk * glance + (speaking && otherSpeaking ? 0.3 : 0));
    var pitchTo = Math.sin(t * 0.5 + ph) * 0.015 - (speaking && otherSpeaking ? 0.07 : 0) - 0.03 * a.listen * heat;
    a.yaw = ease(a.yaw, yawTo, 0.09);
    a.pitch = ease(a.pitch, pitchTo, 0.12);

    /* speech rhythm: syllables of uneven weight, with the odd beat held shut */
    var syll = Math.max(0, 0.62 * Math.sin(t * 11.3 + ph) + 0.38 * Math.sin(t * 17.9 + ph * 2.3));
    var phrase = 0.65 + 0.35 * Math.sin(t * 2.3 + ph);
    var stress = Math.pow(Math.max(0, Math.sin(t * 3.4 + ph * 1.3)), 6);     // a stressed word, now and then

    var pose = {
      sway: Math.sin(t * 0.45 + ph) * 0.025 + a.toOther * 0.05 * a.listen,
      breath: Math.sin(t * 1.7 + ph) * 0.005,
      chest: Math.sin(t * 1.7 + ph) * 0.02 * live,
      pitch: a.pitch - a.talk * (0.012 * Math.sin(t * 5.6 + ph) + 0.06 * stress) * live,
      yaw: a.yaw + a.talk * 0.02 * Math.sin(t * 4.1 + ph),
      pupilX: 0, pupilY: 0,
      mouth: 0.012,
      blink: 0,
      brow: 0, browTilt: 0.004 + 0.016 * heat,
      handR: [0, 0, 0],
      handL: [0, 0, 0],
      sheetYaw: 0,
      sheetPos: [SIDE_X[a.sheetSide], REST_Y, -0.6]
    };

    /* a listener nods now and then */
    if (a.listen > 0.6 && t >= a.nextNod) { a.nodStart = t; a.nextNod = t + 2.5 + Math.random() * 4; }
    var nd = t - a.nodStart;
    if (nd >= 0 && nd < 0.7) pose.pitch -= Math.sin(Math.PI * nd / 0.7) * 0.07;

    /* eyes: they rest, then jump; a listener watches the speaker */
    if (t >= a.nextGaze) {
      a.nextGaze = t + 0.7 + Math.random() * 2.2;
      a.gazeToX = (a.listen > 0.5 ? a.toOther * -0.012 : 0) + (Math.random() - 0.5) * 0.02;
      a.gazeToY = (Math.random() - 0.6) * 0.008;
    }
    a.gazeX = ease(a.gazeX, a.gazeToX, 0.4);
    a.gazeY = ease(a.gazeY, a.gazeToY, 0.4);
    pose.pupilX = a.gazeX;
    pose.pupilY = a.gazeY;

    /* brows lift on a stressed word */
    a.brow = ease(a.brow, a.talk * stress * 0.03, 0.3);
    pose.brow = a.brow;

    /* blink: more often under strain */
    if (t >= a.nextBlink) {
      a.blinkStart = t;
      a.nextBlink = t + (2.2 + Math.random() * 3.4) / live;
    }
    var bd = t - a.blinkStart;
    if (bd >= 0 && bd < 0.16) pose.blink = Math.sin(Math.PI * bd / 0.16) * 0.058;

    /* cough: head dips, left hand rises to the mouth, shoulders jolt. Never in the middle of a line. */
    if (t >= a.nextCough && !rustling(a, t)) {
      if (speaking) { a.nextCough = t + 3; } else {
        a.coughStart = t;
        a.nextCough = t + COUGH_DUR + 25 + Math.random() * 35;
      }
    }
    if (coughing(a, t)) {
      var cp = (t - a.coughStart) / COUGH_DUR;
      var env = Math.sin(Math.PI * cp);
      var jolt = Math.sin(cp * Math.PI * 6);
      pose.pitch -= 0.2 * env;
      pose.mouth = 0.012 + env * 0.06 * (0.5 + 0.5 * jolt);
      pose.sway += jolt * 0.03 * env;
      pose.handL = [0.42 * env, 0.85 * env, 0.25 * env];
    }

    /* talking: the mouth follows the rhythm, and the right hand comes off the desk to make the point */
    if (a.talk > 0.02 && !coughing(a, t)) {
      pose.mouth = 0.012 + a.talk * (0.012 + 0.06 * syll * phrase) * (1 + 0.25 * heat);
    }
    var gestureOn = speaking && Math.sin(t * 0.55 + ph * 3.1) > (0.25 - 0.5 * heat);
    a.gesture = ease(a.gesture, gestureOn ? 1 : 0, 0.1);
    if (a.gesture > 0.01) {
      var beat = Math.sin(t * 6.8 + ph) * 0.5 + 0.5;
      pose.handR = [-0.05 * a.gesture, a.gesture * (0.13 + 0.05 * beat * live), -0.03 * a.gesture];
    }

    /* paper rustle: one sheet is lifted and moved to the other side of the desk */
    if (t >= a.nextRustle && !coughing(a, t)) {
      if (speaking && a.gesture > 0.2) { a.nextRustle = t + 2; } else {
        a.rustleStart = t;
        a.rustleFrom = a.sheetSide;
        a.rustleTo = a.sheetSide === 'L' ? 'R' : 'L';
        a.nextRustle = t + RUSTLE_DUR + 14 + Math.random() * 16;
      }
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
      var hx = a.rustleFrom === 'L' ? -0.43 : 0.43;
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
