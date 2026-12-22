/* The stand-in: a plain, faceless mannequin at the opinion desk, drawn in the same flat-shaded low-poly
   manner as the news anchors. It never moves. Only the camera drifts, and the lamp on the microphone
   lights while the host is speaking. Between briefings its head is found at a slightly different angle. */
(function () {
  'use strict';

  var canvas = document.getElementById('canvas-host');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');

  var RW = 240, RH = 220, SCALE = 2, FOCAL = 270, CAM_Z = 4.5, CX = 120, CY = 80;
  canvas.width = RW * SCALE;
  canvas.height = RH * SCALE;

  var SHELL = [214, 202, 184], JOINT = [128, 116, 104], SEAM = [150, 138, 122];
  var DESK_TOP = [104, 58, 44], DESK_FRONT = [70, 34, 34], TRIM = [220, 160, 60];
  var PAPER = [238, 236, 226], METAL = [70, 70, 78], CARD = [250, 250, 244], CORD = [179, 18, 95];
  var DESK_Y = -1.27, NECK = [0, -0.5, 0];

  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function centre(pts) {
    var c = [0, 0, 0];
    for (var i = 0; i < pts.length; i++) c = add(c, pts[i]);
    return mul(c, 1 / pts.length);
  }
  function turnY(p, o, a) {
    var c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], z = p[2] - o[2];
    return [o[0] + x * c + z * s, p[1], o[2] - x * s + z * c];
  }
  function tiltZ(p, o, a) {
    var c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1];
    return [o[0] + x * c - y * s, o[1] + x * s + y * c, p[2]];
  }
  var LIGHT = norm([-0.5, 0.7, -0.5]), FILL = norm([0.7, 0.1, -0.6]);

  /* ---------- shapes: lists of { pts, col, ctr }, where ctr is any point behind the face ---------- */
  function ellipsoid(c, r, nLat, nLon, col, shape) {
    var out = [];
    function P(i, j) {
      var t = Math.PI * i / nLat, p = 2 * Math.PI * j / nLon;
      var u = [Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)];
      if (shape) u = shape(u);
      return [c[0] + r[0] * u[0], c[1] + r[1] * u[1], c[2] + r[2] * u[2]];
    }
    for (var i = 0; i < nLat; i++) {
      for (var j = 0; j < nLon; j++) out.push({ pts: [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], col: col, ctr: c });
    }
    return out;
  }
  function tube(a, b, r0, r1, n, col) {
    var out = [], d = norm(sub(b, a)), u = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u);
    var mid = mul(add(a, b), 0.5), ends = [[], []];
    function ring(o, r, k) {
      var t = 2 * Math.PI * k / n;
      return add(o, add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t))));
    }
    for (var k = 0; k < n; k++) {
      out.push({ pts: [ring(a, r0, k), ring(a, r0, k + 1), ring(b, r1, k + 1), ring(b, r1, k)], col: col, ctr: mid });
      ends[0].push(ring(a, r0, k));
      ends[1].push(ring(b, r1, k));
    }
    out.push({ pts: ends[0], col: col, ctr: mid }, { pts: ends[1], col: col, ctr: mid });
    return out;
  }
  function box(x0, x1, y0, y1, z0, z1, col, topCol) {
    var c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    return [
      { pts: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], col: col, ctr: c },
      { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], col: topCol || col, ctr: c },
      { pts: [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], col: col, ctr: c },
      { pts: [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], col: col, ctr: c }
    ];
  }

  /* ---------- the parts, in three layers drawn back to front ---------- */
  var HEAD_C = [0, 0.1, -0.02], HEAD_R = [0.33, 0.46, 0.37];
  var CHEST_C = [0, -1.08, 0.04], CHEST_R = [0.52, 0.52, 0.3];
  function egg(u) {                                  // narrower towards the chin
    var f = u[1] < 0 ? 1 - 0.3 * Math.pow(-u[1], 1.5) : 1;
    return [u[0] * f, u[1], u[2] * f];
  }
  function surfaceZ(C, R, x, y, tapered) {
    var dy = (y - C[1]) / R[1], f = tapered && dy < 0 ? 1 - 0.3 * Math.pow(-dy, 1.5) : 1, dx = x / (R[0] * f);
    return C[2] - R[2] * f * Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy)) - 0.012;
  }
  /* a moulding line lying on a rounded surface, from one point to another */
  function seam(C, R, x0, y0, x1, y1, w, col, tapered) {
    var out = [], n = 10, vertical = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    for (var i = 0; i < n; i++) {
      var ax = x0 + (x1 - x0) * i / n, ay = y0 + (y1 - y0) * i / n, bx = x0 + (x1 - x0) * (i + 1) / n, by = y0 + (y1 - y0) * (i + 1) / n;
      var ox = vertical ? w / 2 : 0, oy = vertical ? 0 : w / 2;
      out.push({ pts: [[ax - ox, ay - oy], [ax + ox, ay + oy], [bx + ox, by + oy], [bx - ox, by - oy]].map(function (p) {
        return [p[0], p[1], surfaceZ(C, R, p[0], p[1], tapered)];
      }), col: col, ctr: C, lift: 0.05 });
    }
    return out;
  }

  var head = [].concat(
    ellipsoid(HEAD_C, HEAD_R, 12, 18, SHELL, egg),
    seam(HEAD_C, HEAD_R, 0, 0.5, 0, -0.3, 0.012, SEAM, true),
    seam(HEAD_C, HEAD_R, -0.29, 0.1, 0.29, 0.1, 0.012, SEAM, true)
  );
  var body = [].concat(
    tube([0, -0.62, 0], [0, -0.2, 0], 0.13, 0.12, 10, JOINT),
    ellipsoid(CHEST_C, CHEST_R, 10, 18, SHELL),
    tube([0, -0.68, 0.02], [0, -0.56, 0.02], 0.27, 0.15, 12, SHELL),
    seam(CHEST_C, CHEST_R, -0.13, -0.64, -0.05, -0.92, 0.03, CORD),
    seam(CHEST_C, CHEST_R, 0.13, -0.64, 0.05, -0.92, 0.03, CORD)
  );
  [-1, 1].forEach(function (s) {
    body = body.concat(
      ellipsoid([s * 0.53, -0.82, 0.04], [0.15, 0.15, 0.15], 6, 10, JOINT),
      tube([s * 0.56, -0.9, 0.03], [s * 0.7, -1.22, -0.05], 0.125, 0.1, 10, SHELL)
    );
  });
  var desk = [].concat(
    box(-1.3, 1.3, -2.6, DESK_Y - 0.06, -0.78, 0.2, DESK_FRONT),
    box(-1.36, 1.36, DESK_Y - 0.06, DESK_Y, -0.86, 0.24, TRIM, DESK_TOP)
  );
  var onDesk = [].concat(
    box(-0.27, 0.27, DESK_Y, DESK_Y + 0.02, -0.82, -0.5, PAPER),
    tube([0.86, DESK_Y, -0.5], [0.86, DESK_Y + 0.05, -0.5], 0.13, 0.12, 12, METAL),
    tube([0.86, DESK_Y + 0.05, -0.5], [0.56, DESK_Y + 0.5, -0.52], 0.02, 0.02, 6, METAL),
    ellipsoid([0.53, DESK_Y + 0.55, -0.53], [0.075, 0.1, 0.075], 6, 10, METAL)
  );
  [-1, 1].forEach(function (s) {
    onDesk = onDesk.concat(
      ellipsoid([s * 0.72, DESK_Y + 0.1, -0.08], [0.11, 0.11, 0.11], 6, 8, JOINT),
      tube([s * 0.7, DESK_Y + 0.1, -0.12], [s * 0.38, DESK_Y + 0.085, -0.48], 0.09, 0.065, 9, SHELL),
      ellipsoid([s * 0.36, DESK_Y + 0.08, -0.5], [0.07, 0.07, 0.07], 5, 8, JOINT),
      ellipsoid([s * 0.25, DESK_Y + 0.075, -0.6], [0.13, 0.05, 0.1], 5, 10, SHELL)
    );
  });

  var lampOn = false, camera = 0;
  function view(p) { p = turnY(p, [0, 0, 0], camera); return [p[0], p[1], p[2] + CAM_Z]; }
  function project(p) { var k = FOCAL / p[2]; return [CX + p[0] * k, CY - p[1] * k]; }

  function paint(polys, place) {
    var list = [];
    polys.forEach(function (P) {
      function put(p) { return view(place ? place(p) : p); }
      var pts = P.pts.map(put), c = centre(pts), n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
      if (Math.hypot(n[0], n[1], n[2]) < 1e-9) n = cross(sub(pts[2], pts[0]), sub(pts[3], pts[0]));   // a pole of a ball
      n = norm(n);
      if (dot(n, sub(c, put(P.ctr))) < 0) n = mul(n, -1);
      if (dot(n, c) >= 0) return;
      var br = 0.36 + 0.55 * Math.max(0, dot(n, LIGHT)) + 0.16 * Math.max(0, dot(n, FILL));
      list.push({ pts: pts.map(project), z: c[2] - (P.lift || 0), col: P.col.map(function (v) { return Math.min(255, v * br) | 0; }) });
    });
    list.sort(function (a, b) { return b.z - a.z; });
    list.forEach(function (e) {
      ctx.beginPath();
      e.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.closePath();
      ctx.fillStyle = ctx.strokeStyle = 'rgb(' + e.col.join(',') + ')';
      ctx.lineWidth = 0.4;
      ctx.fill();
      ctx.stroke();
    });
  }

  /* a small printed card facing the camera, centred on a point of the scene */
  function label(at, w, h, text, size, bg, fg) {
    var p = project(view(at));
    ctx.fillStyle = 'rgb(' + bg.join(',') + ')';
    ctx.fillRect(p[0] - w / 2, p[1] - h / 2, w, h);
    ctx.fillStyle = fg;
    ctx.font = '900 ' + size + "px Archivo, 'Arial Black', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, p[0], p[1] + 0.5);
  }

  /* where the head was left: a new angle for each briefing, the same on every device */
  function headAngle() {
    var h = Math.imul(Math.floor((Date.now() + 60000) / 180000) + 11, 2654435761) >>> 0;
    return { yaw: ((h >>> 8) % 100 - 50) / 50 * 0.3, tilt: ((h >>> 18) % 100 - 50) / 50 * 0.07 };
  }

  function draw() {
    var h = headAngle();
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.clearRect(0, 0, RW, RH);
    paint(body);
    paint(head, function (p) { return tiltZ(turnY(p, NECK, h.yaw), NECK, h.tilt); });
    label([0, -1.0, -0.32], 27, 12, 'STAND-IN', 5, CARD, '#8c1257');
    paint(desk);
    label([0, -1.62, -0.8], 50, 15, 'HOST', 10, [220, 160, 60], '#2a0f2e');
    paint(onDesk);
    var lamp = project(view([0.53, DESK_Y + 0.68, -0.53]));
    ctx.beginPath();
    ctx.arc(lamp[0], lamp[1], 2.6, 0, 2 * Math.PI);
    ctx.fillStyle = lampOn ? '#ff2a2a' : '#4a1216';
    ctx.shadowColor = '#ff2a2a';
    ctx.shadowBlur = lampOn ? 16 : 0;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  window.KNNStandIn = { lamp: function (on) { if (on !== lampOn) { lampOn = on; draw(); } } };

  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var last = -1000;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (ts - last < (still ? 1000 : 50)) return;
    last = ts;
    camera = still ? 0.05 : Math.sin(Date.now() / 1000 * 0.21) * 0.13;
    draw();
  }
  draw();
  requestAnimationFrame(loop);
})();
