/* KNN: the 3D footage behind the opening titles, drawn live with WebGL.
   The seven regions of the Kessari Republic, each as a landscape and as the landmark that stands in it, the republic
   itself, and the logos, props and rooms, all built here from simple solids. A scene can also be drawn as printed paper
   on an open book, which is where the Opinion logo stands. intro.js asks for one picture at a time and puts the
   lettering on top.
   Everything is worked out from the time alone, so every device shows the same frame.
   Without WebGL 2, draw() returns null and intro.js uses a plain backdrop. Letter shapes: Archivo (SIL Open Font License). */
(function () {
  'use strict';

  /* ---------- numbers and matrices (column by column, as WebGL has them) ---------- */
  function hash(n) { var h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function hash2(x, y) { return hash(Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663)); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function noise(x, y) {
    var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    return mix(mix(hash2(i, j), hash2(i + 1, j), f), mix(hash2(i, j + 1), hash2(i + 1, j + 1), f), g);
  }
  function fbm(x, y) { return noise(x, y) * 0.53 + noise(x * 2.1 + 7, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3) * 0.14 + noise(x * 9, y * 9) * 0.06; }
  function ridge(x, y) { var t = 0, a = 0.55, w = 1; for (var i = 0; i < 5; i++) { var n = 1 - Math.abs(2 * noise(x + i * 17, y - i * 9) - 1); n *= n; t += n * a * w; w = clamp(n * 1.6, 0, 1); a *= 0.5; x *= 2.07; y *= 2.07; } return t; }
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  var ID = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  function move(x, y, z) { var m = new Float32Array(ID); m[12] = x; m[13] = y; m[14] = z; return m; }
  function size(x, y, z) { var m = new Float32Array(ID); m[0] = x; m[5] = y === undefined ? x : y; m[10] = z === undefined ? x : z; return m; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function rotZ(a) { var c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function unit(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function view(eye, at) {
    var f = unit(sub(at, eye)), r = unit(cross(f, Math.abs(f[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0])), u = cross(r, f);
    return { m: new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]), r: r, u: u, f: f };
  }
  var NEAR = 1, FAR = 1400;
  function lens(tv, asp) { return new Float32Array([1 / (tv * asp), 0, 0, 0, 0, 1 / tv, 0, 0, 0, 0, -(FAR + NEAR) / (FAR - NEAR), -1, 0, 0, -2 * FAR * NEAR / (FAR - NEAR), 0]); }
  function flatLens(r, d) { return new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / d, 0, 0, 0, 0, 1]); }
  function hex(c) { return typeof c === 'string' ? [1, 3, 5].map(function (i) { return Math.pow(parseInt(c.substr(i, 2), 16) / 255, 2.2); }) : c; }

  /* ---------- a model under construction ----------
     Materials: 0 matt, 1 shining by itself, 2 a wall with windows, 3 grass and rock, 4 metal, 5 masonry, 6 water, 7 wood, 8 printed page, 9 paving, 10 lettering, 11 open country, 12 leaves, 13 ploughed fields */
  var STRIDE = 12;
  function Model(limit) { this.v = []; this.m = ID; this.stack = []; this.limit = limit || null; this.seed = 1; this.trees = []; this.snow = 9999; this.grain = 1; }
  Model.prototype = {
    push: function (m) { this.stack.push(this.m); this.m = mul(this.m, m); return this; },
    pop: function () { this.m = this.stack.pop(); return this; },
    pt: function (p) { var m = this.m; return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; },
    // on the page of a book, nothing is built that would hang over the edge
    fits: function (x, z, r) { if (!this.limit) return true; var p = this.pt([x, 0, z]); return Math.abs(p[0]) + r < this.limit[0] && Math.abs(p[2]) + r < this.limit[1]; },
    tri: function (a, b, c, col, mat, ua, ub, uc, na, nb, nc) {
      a = this.pt(a); b = this.pt(b); c = this.pt(c); col = hex(col);
      var n = unit(cross(sub(b, a), sub(c, a))), z = [0, 0], v = this.v, m = this.m;
      [[a, ua, na], [b, ub, nb], [c, uc, nc]].forEach(function (q) {
        var t = q[1] || z, w = q[2] ? unit([m[0] * q[2][0] + m[4] * q[2][1] + m[8] * q[2][2], m[1] * q[2][0] + m[5] * q[2][1] + m[9] * q[2][2], m[2] * q[2][0] + m[6] * q[2][1] + m[10] * q[2][2]]) : n;
        v.push(q[0][0], q[0][1], q[0][2], w[0], w[1], w[2], col[0], col[1], col[2], mat || 0, t[0], t[1]);
      });
    },
    quad: function (a, b, c, d, col, mat, u) { u = u || [[0, 0], [1, 0], [1, 1], [0, 1]]; this.tri(a, b, c, col, mat, u[0], u[1], u[2]); this.tri(a, c, d, col, mat, u[0], u[2], u[3]); },
    // a box standing on y; cw and ch: how big one window bay is
    box: function (x, y, z, w, h, d, col, mat, top, cw, ch) {
      var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h, o = Math.floor(hash(this.seed++) * 900), s = this;
      function uv(l) { var n = Math.max(1, Math.round(l / (cw || 2.6))), r = Math.max(1, Math.round(h / (ch || 3.2))); return [[o, o], [o + n, o], [o + n, o + r], [o, o + r]]; }
      s.quad([a, y, f], [b, y, f], [b, t, f], [a, t, f], col, mat, uv(w)); s.quad([b, y, e], [a, y, e], [a, t, e], [b, t, e], col, mat, uv(w));
      s.quad([b, y, f], [b, y, e], [b, t, e], [b, t, f], col, mat, uv(d)); s.quad([a, y, e], [a, y, f], [a, t, f], [a, t, e], col, mat, uv(d));
      s.quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], top || col, mat === 2 ? 0 : mat); s.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f], col, 0);
    },
    // rings one above another: [radius, height] pairs, from the bottom up
    turn: function (x, y, z, prof, n, col, mat, start) {
      for (var j = 0; j + 1 < prof.length; j++) for (var i = 0; i < n; i++) {
        var a = (i + (start || 0)) / n * Math.PI * 2, b = (i + 1 + (start || 0)) / n * Math.PI * 2, p = prof[j], q = prof[j + 1], c = typeof col === 'function' ? col(j, i) : col;
        var A = [x + Math.cos(a) * p[0], y + p[1], z + Math.sin(a) * p[0]], B = [x + Math.cos(b) * p[0], y + p[1], z + Math.sin(b) * p[0]], C = [x + Math.cos(b) * q[0], y + q[1], z + Math.sin(b) * q[0]], D = [x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0]];
        if (p[0] > 0.001) this.tri(A, B, C, c, mat, [i, j], [i + 1, j], [i + 1, j + 1]);
        if (q[0] > 0.001) this.tri(A, C, D, c, mat, [i, j], [i + 1, j + 1], [i, j + 1]);
      }
    },
    drum: function (x, y, z, r0, r1, h, n, col, mat, top) { this.turn(x, y, z, [[r0, 0], [r1, h]], n, col, mat); this.turn(x, y, z, [[r1, h], [0, h]], n, top || col, mat === 2 ? 0 : mat); },
    dome: function (x, y, z, r, n, col, mat, tall) { var p = []; for (var i = 0; i <= 6; i++) p.push([r * Math.cos(i / 6 * Math.PI / 2), r * (tall || 1) * Math.sin(i / 6 * Math.PI / 2)]); this.turn(x, y, z, p, n, col, mat); },
    spire: function (x, y, z, w, h, col, mat) { this.turn(x, y, z, [[w * 0.7071, 0], [0, h]], 4, col, mat, 0.5); },
    // a pitched roof, its ridge along x
    gable: function (x, y, z, w, h, d, col, end) {
      var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
      this.quad([a, y, f], [b, y, f], [b, t, z], [a, t, z], col, 0); this.quad([b, y, e], [a, y, e], [a, t, z], [b, t, z], col, 0);
      this.tri([a, y, e], [a, y, f], [a, t, z], end || col, 0); this.tri([b, y, f], [b, y, e], [b, t, z], end || col, 0);
    },
    // land: height f(x, z), colour c(x, height, z, how level it is), with rounded slopes
    land: function (x0, z0, x1, z1, nx, nz, f, c, mat) {
      var h = [], N = [], C = [], s = this, i, j, w = nx + 1, u = [this.snow, this.grain];
      for (j = 0; j <= nz; j++) for (i = 0; i <= nx; i++) {
        var x = mix(x0, x1, i / nx), z = mix(z0, z1, j / nz);
        if (i && i < nx) x += (hash2(i, j) - 0.5) * 0.5 * (x1 - x0) / nx;
        if (j && j < nz) z += (hash2(j, i + 50) - 0.5) * 0.5 * (z1 - z0) / nz;
        h.push([x, f(x, z), z]); N.push([0, 0, 0]);
      }
      function each(go) { for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { var o = j * w + i; go(o, o + w, o + 1); go(o + 1, o + w, o + w + 1); } }
      each(function (a, b, d) { var n = cross(sub(h[b], h[a]), sub(h[d], h[a])); [a, b, d].forEach(function (q) { N[q][0] += n[0]; N[q][1] += n[1]; N[q][2] += n[2]; }); });
      N = N.map(unit); h.forEach(function (p, q) { C.push(hex(c(p[0], p[1], p[2], N[q][1]))); });
      each(function (a, b, d) {
        if (h[a][1] < -9 && h[b][1] < -9 && h[d][1] < -9) return;
        s.tri(h[a], h[b], h[d], C[a], mat === undefined ? 11 : mat, u, u, u, N[a], N[b], N[d]);
        var v = s.v, e = v.length - STRIDE * 2 + 6; [b, d].forEach(function (q, k) { v[e + k * STRIDE] = C[q][0]; v[e + k * STRIDE + 1] = C[q][1]; v[e + k * STRIDE + 2] = C[q][2]; });
      });
    },
    // a soft round mass of leaves
    blob: function (x, y, z, r, tall, col, n, k) {
      var s = this, P = function (i, j) { var a = i / n * 6.2832 + k, b = (j / 5 - 0.5) * 3.1416, q = 0.86 + 0.28 * hash2(i % n + Math.floor(k * 90), j), d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; return [[x + d[0] * r * q, y + d[1] * r * tall * q, z + d[2] * r * q], d]; };
      for (var j = 0; j < 5; j++) for (var i = 0; i < n; i++) { var A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1); if (j) s.tri(A[0], B[0], C[0], col, 12, 0, 0, 0, A[1], B[1], C[1]); if (j < 4) s.tri(A[0], C[0], D[0], col, 12, 0, 0, 0, A[1], C[1], D[1]); }
    },
    // trees are planted by the thousand, so only where they stand is kept: one drawing of each kind serves them all
    tree: function (x, y, z, h, kind) {
      if (!this.fits(x, z, h * 0.3)) return;
      var p = this.pt([x, y - h * 0.02, z]), k = hash2(x * 10, z * 10), q = hash2(z * 13, x * 7), aut = this.autumn && kind !== true && kind !== 2 ? this.autumn * q : 0;
      this.trees.push([kind === 2 ? 2 : kind ? 1 : 0, p[0], p[1], p[2], h * (0.85 + k * 0.3), k * 6.28, (k - 0.5) * 0.5 + aut * 4.6, (q - 0.5) * 0.3 + aut * (0.75 - k * 1.1), (k - 0.5) * 0.3 - aut * 0.4]);
    },
    lamp: function (x, y, z, h) { if (!this.fits(x, z, 1)) return; this.drum(x, y, z, h * 0.03, h * 0.02, h, 5, '#20242e', 4); this.turn(x, y + h, z, [[h * 0.05, 0], [h * 0.09, h * 0.09], [0, h * 0.18]], 6, '#ffcf80', 1); },
    // lettering with depth: a dark face, coloured sides and a neon outline
    word: function (str, x, y, z, cap, deep, face, line, wide) {
      var s = this, w = 0, gap = 0.05, i;
      for (i = 0; i < str.length; i++) w += GLYPHS[str[i]][0] + gap;
      var at = -(w - gap) / 2, col = hex(line), side = col.map(function (c) { return c * 0.5; });
      function P(px, py, pz) { return [x + (at + px + (py - 0.5) * 0.17) * cap, y + py * cap, z + pz]; }
      for (i = 0; i < str.length; i++) {
        var gl = GLYPHS[str[i]], pts = []; gl[1].forEach(function (c) { for (var n = 0; n < c.length; n += 2) pts.push([c[n], c[n + 1]]); });
        for (var t = 0; t < gl[2].length; t += 3) { var a = pts[gl[2][t]], b = pts[gl[2][t + 1]], c = pts[gl[2][t + 2]]; s.tri(P(a[0], a[1], deep / 2), P(b[0], b[1], deep / 2), P(c[0], c[1], deep / 2), face, 10); s.tri(P(a[0], a[1], -deep / 2), P(b[0], b[1], -deep / 2), P(c[0], c[1], -deep / 2), face, 10); }
        gl[1].forEach(function (k) {
          var n = k.length / 2, q = [], inn = [], e, f;
          for (e = 0; e < n; e++) q.push([k[e * 2], k[e * 2 + 1]]);
          for (e = 0; e < n; e++) {                  // each corner moved inwards by the width of the tube
            var A = q[(e + n - 1) % n], B = q[e], C = q[(e + 1) % n], d1 = unit([B[0] - A[0], B[1] - A[1], 0]), d2 = unit([C[0] - B[0], C[1] - B[1], 0]), m = unit([-d1[1] - d2[1], d1[0] + d2[0], 0]), l = (wide || 0.035) / Math.max(0.5, m[0] * -d1[1] + m[1] * d1[0]);
            inn.push([B[0] + m[0] * l, B[1] + m[1] * l]);
          }
          for (e = 0; e < n; e++) { f = (e + 1) % n; s.quad(P(q[e][0], q[e][1], deep / 2), P(q[f][0], q[f][1], deep / 2), P(q[f][0], q[f][1], -deep / 2), P(q[e][0], q[e][1], -deep / 2), side, 10); s.quad(P(q[e][0], q[e][1], deep / 2 + cap * 0.012), P(q[f][0], q[f][1], deep / 2 + cap * 0.012), P(inn[f][0], inn[f][1], deep / 2 + cap * 0.012), P(inn[e][0], inn[e][1], deep / 2 + cap * 0.012), col, 1); }
        });
        at += gl[0] + gap;
      }
    }
  };

  var GLYPHS = {"2":[1.179,[[1.109,0,1.109,0.258,0.536,0.258,0.548,0.264,0.561,0.271,0.576,0.278,0.592,0.285,0.608,0.293,0.624,0.3,0.64,0.308,0.655,0.315,0.669,0.321,0.717,0.344,0.766,0.368,0.815,0.394,0.863,0.422,0.909,0.452,0.953,0.483,0.993,0.517,1.028,0.553,1.057,0.59,1.079,0.631,1.092,0.673,1.096,0.719,1.092,0.766,1.081,0.81,1.063,0.85,1.037,0.886,1.005,0.917,0.966,0.945,0.921,0.968,0.87,0.987,0.813,1.001,0.752,1.012,0.684,1.018,0.612,1.02,0.499,1.016,0.4,1.002,0.313,0.978,0.24,0.946,0.181,0.907,0.134,0.86,0.101,0.806,0.081,0.747,0.074,0.681,0.074,0.676,0.074,0.671,0.074,0.665,0.075,0.66,0.075,0.654,0.076,0.649,0.398,0.649,0.398,0.678,0.4,0.702,0.407,0.725,0.419,0.746,0.435,0.764,0.456,0.78,0.48,0.793,0.509,0.803,0.541,0.809,0.577,0.81,0.617,0.809,0.651,0.805,0.679,0.797,0.702,0.787,0.721,0.775,0.735,0.761,0.744,0.745,0.75,0.727,0.752,0.708,0.748,0.684,0.735,0.66,0.714,0.636,0.685,0.613,0.652,0.59,0.613,0.567,0.571,0.543,0.527,0.517,0.481,0.488,0.434,0.459,0.387,0.43,0.34,0.401,0.293,0.371,0.249,0.34,0.207,0.308,0.169,0.275,0.136,0.239,0.109,0.201,0.088,0.161,0.076,0.118,0.071,0.071,0.071,0]],[91,92,0,91,0,1,91,1,2,91,2,3,91,3,4,91,4,5,91,5,6,91,6,7,91,7,8,91,8,9,91,9,10,91,10,11,91,11,12,91,12,13,91,13,14,91,14,15,91,15,16,91,16,17,91,17,18,91,18,19,91,19,20,91,20,21,91,21,22,91,22,23,91,23,24,91,24,25,91,25,26,91,26,27,27,28,29,27,29,30,27,30,31,27,31,32,27,32,33,27,33,34,27,34,35,27,35,36,27,36,37,27,37,38,27,38,39,27,39,40,27,40,41,27,41,42,27,42,43,43,44,45,43,45,46,43,46,47,43,47,48,43,48,49,43,49,50,43,50,51,43,51,52,43,52,53,43,53,54,43,54,55,43,55,56,43,56,57,43,57,58,43,58,59,43,59,60,76,77,78,76,78,79,76,79,80,76,80,81,76,81,82,76,82,83,76,83,84,76,84,85,76,85,86,76,86,87,76,87,88,76,88,89,76,89,90,76,90,91,27,43,60,27,60,61,27,61,62,27,62,63,27,63,64,27,64,65,27,65,66,27,66,67,27,67,68,27,68,69,27,69,70,27,70,71,27,71,72,27,72,73,27,73,74,75,76,91,91,27,74,91,74,75]],"4":[1.194,[[0.977,0,0.977,0.2,1.16,0.2,1.16,0.426,0.977,0.426,0.977,0.924,0.832,0.924,0.824,0.903,0.813,0.879,0.8,0.853,0.785,0.827,0.769,0.799,0.752,0.771,0.735,0.743,0.717,0.717,0.698,0.691,0.68,0.667,0.663,0.646,0.647,0.627,0.647,0.426,0.3,0.426,0.334,0.456,0.369,0.489,0.405,0.526,0.442,0.565,0.479,0.606,0.515,0.649,0.551,0.694,0.585,0.739,0.617,0.784,0.646,0.828,0.672,0.871,0.695,0.913,0.713,0.952,0.726,0.988,0.733,1.02,0.383,1.02,0.354,0.947,0.321,0.873,0.284,0.8,0.243,0.729,0.202,0.661,0.159,0.597,0.116,0.537,0.074,0.483,0.034,0.434,0.034,0.2,0.647,0.2,0.647,0]],[47,48,0,47,0,1,1,2,3,1,3,4,4,5,6,4,6,7,4,7,8,4,8,9,4,9,10,4,10,11,4,11,12,4,12,13,4,13,14,4,14,15,4,15,16,4,16,17,4,17,18,4,18,19,20,21,22,20,22,23,20,23,24,20,24,25,20,25,26,20,26,27,20,27,28,20,28,29,20,29,30,20,30,31,20,31,32,20,32,33,20,33,34,20,34,35,20,35,36,20,36,37,20,37,38,20,38,39,20,39,40,20,40,41,20,41,42,20,42,43,20,43,44,20,44,45,20,45,46,20,46,47,20,47,1,1,4,19,1,19,20]],"K":[1.44,[[0.468,0,0.468,0.197,0.691,0.378,0.972,0,1.411,0,0.956,0.593,1.399,1.003,0.953,1.003,0.468,0.56,0.468,1.003,0.108,1.003,0.108,0]],[10,11,0,10,0,1,2,3,4,2,4,5,2,5,6,2,6,7,2,7,8,8,9,10,8,10,1,8,1,2]],"N":[1.468,[[0.446,0,0.446,0.367,0.446,0.393,0.446,0.418,0.446,0.442,0.446,0.465,0.446,0.485,0.446,0.5,0.459,0.5,0.474,0.486,0.493,0.47,0.514,0.45,0.536,0.431,0.558,0.412,0.579,0.395,1.05,0,1.36,0,1.36,1.003,1.022,1.003,1.022,0.624,1.022,0.602,1.022,0.58,1.022,0.558,1.022,0.536,1.022,0.518,1.022,0.503,1.007,0.503,0.997,0.512,0.987,0.522,0.975,0.532,0.964,0.543,0.953,0.553,0.942,0.563,0.932,0.572,0.924,0.579,0.917,0.585,0.421,1.003,0.108,1.003,0.108,0]],[37,38,0,37,0,1,37,1,2,37,2,3,37,3,4,37,4,5,37,5,6,37,6,7,37,7,8,37,8,9,37,9,10,37,10,11,37,11,12,37,12,13,37,13,14,37,14,15,37,15,16,16,17,18,16,18,19,16,19,20,16,20,21,16,21,22,16,22,23,16,23,24,16,24,25,16,25,26,16,26,27,16,27,28,16,28,29,16,29,30,16,30,31,16,31,32,16,32,33,16,33,34,16,34,35,16,35,36,16,36,37]],"O":[1.469,[[0.866,-0.011,0.985,0.01,1.091,0.045,1.183,0.093,1.26,0.152,1.322,0.224,1.368,0.306,1.395,0.399,1.404,0.501,1.395,0.604,1.368,0.697,1.322,0.78,1.26,0.852,1.183,0.911,1.091,0.958,0.985,0.993,0.866,1.014,0.735,1.02,0.604,1.014,0.485,0.993,0.379,0.958,0.287,0.911,0.209,0.852,0.147,0.78,0.102,0.697,0.075,0.604,0.066,0.501,0.075,0.399,0.102,0.306,0.147,0.224,0.209,0.152,0.287,0.093,0.379,0.045,0.485,0.01,0.604,-0.011,0.735,-0.017],[0.69,0.234,0.649,0.24,0.611,0.25,0.576,0.264,0.544,0.281,0.516,0.302,0.492,0.327,0.472,0.354,0.456,0.383,0.445,0.415,0.438,0.449,0.436,0.485,0.436,0.52,0.438,0.556,0.445,0.59,0.456,0.622,0.472,0.651,0.492,0.677,0.516,0.701,0.544,0.722,0.576,0.739,0.611,0.753,0.649,0.763,0.69,0.769,0.735,0.771,0.779,0.769,0.82,0.763,0.859,0.753,0.894,0.739,0.925,0.722,0.953,0.701,0.977,0.677,0.997,0.651,1.013,0.622,1.024,0.59,1.031,0.556,1.034,0.52,1.034,0.485,1.031,0.449,1.024,0.415,1.013,0.383,0.997,0.354,0.977,0.327,0.953,0.302,0.925,0.281,0.894,0.264,0.859,0.25,0.82,0.24,0.779,0.234,0.735,0.232]],[26,47,48,26,48,49,26,49,50,26,50,51,26,51,52,26,52,53,26,53,54,26,54,55,26,55,56,46,47,26,46,26,27,46,27,28,46,28,29,46,29,30,46,30,31,46,31,32,46,32,33,33,34,35,33,35,0,33,0,1,33,1,2,33,2,3,33,3,4,33,4,5,33,5,6,33,6,7,33,7,8,8,9,10,8,10,11,8,11,12,8,12,13,8,13,14,8,14,15,8,15,16,8,16,17,8,17,18,8,18,19,19,20,21,19,21,22,19,22,23,19,23,24,19,24,25,19,25,26,19,26,56,19,56,57,19,57,58,19,58,59,19,59,60,19,60,61,19,61,62,19,62,63,19,63,64,19,64,65,45,46,33,8,19,65,8,65,66,8,66,67,8,67,68,8,68,69,8,69,70,8,70,71,8,71,72,8,72,73,8,73,74,8,74,75,8,75,76,8,76,77,8,77,78,8,78,79,8,79,80,8,80,81,44,45,33,33,8,81,33,81,82,33,82,83,33,83,84,33,84,85,33,85,36,33,36,37,33,37,38,33,38,39,33,39,40,33,40,41,33,41,42,33,42,43,33,43,44]],"P":[1.261,[[0.468,0,0.468,0.297,0.914,0.297,0.977,0.302,1.034,0.317,1.087,0.341,1.134,0.374,1.174,0.416,1.206,0.465,1.23,0.521,1.244,0.584,1.249,0.652,1.245,0.718,1.23,0.779,1.207,0.835,1.175,0.884,1.136,0.925,1.089,0.958,1.036,0.983,0.977,0.998,0.914,1.003,0.108,1.003,0.108,0],[0.468,0.754,0.813,0.754,0.836,0.752,0.856,0.748,0.874,0.742,0.889,0.733,0.901,0.722,0.91,0.708,0.917,0.691,0.921,0.672,0.923,0.65,0.92,0.619,0.911,0.593,0.896,0.573,0.875,0.558,0.847,0.55,0.813,0.547,0.468,0.547]],[22,40,23,22,0,1,1,2,3,1,3,4,1,4,5,1,5,6,1,6,7,1,7,8,1,8,9,1,9,10,1,10,11,1,11,12,1,12,13,13,14,15,13,15,16,13,16,17,13,17,18,13,18,19,13,19,20,13,20,21,21,22,23,21,23,24,21,24,25,21,25,26,21,26,27,40,22,1,13,21,27,13,27,28,13,28,29,13,29,30,13,30,31,13,31,32,13,32,33,13,33,34,13,34,35,13,35,36,13,36,37,39,40,1,1,13,37,1,37,38,1,38,39]],"I":[0.576,[[0.468,0,0.468,1.003,0.108,1.003,0.108,0]],[2,3,0,2,0,1]]};

  var TREES = [function (m) {                      // a broad tree, a pine, a cypress; each one unit tall
    m.drum(0, 0, 0, 0.035, 0.022, 0.45, 6, '#4a3524', 0); m.blob(0, 0.62, 0, 0.27, 1.05, '#4f7a2c', 8, 0.2); m.blob(0.15, 0.5, 0.08, 0.2, 0.9, '#456f2a', 7, 1.4); m.blob(-0.14, 0.52, -0.08, 0.2, 0.95, '#5a8632', 7, 2.6);
  }, function (m) {
    m.drum(0, 0, 0, 0.025, 0.015, 0.3, 5, '#46301f', 0);
    for (var j = 0; j < 7; j++) for (var i = 0; i < 9; i++) { var y = 0.13 + j * 0.115, r = 0.205 - j * 0.026, P = function (n) { var a = (n + j * 0.37) / 9 * 6.2832, q = r * (0.78 + 0.44 * hash2(n % 9, j)); return [[Math.cos(a) * q, y - q * 0.18, Math.sin(a) * q], unit([Math.cos(a), 0.55, Math.sin(a)])]; }, A = P(i), B = P(i + 1); m.tri(A[0], B[0], [0, y + 0.21, 0], j % 2 ? '#1f4a30' : '#255538', 12, 0, 0, 0, A[1], B[1], [0, 1, 0]); }
  }, function (m) { m.blob(0, 0.52, 0, 0.1, 4.8, '#24482a', 7, 0.5); m.blob(0.01, 0.4, 0.01, 0.12, 3, '#2a5230', 7, 1.5); },
  // the same three for the distance, where nobody can count the leaves
  function (m) { m.drum(0, 0, 0, 0.035, 0.03, 0.4, 3, '#4a3524', 0); m.blob(0, 0.6, 0, 0.3, 1.05, '#4f7a2c', 5, 0.4); },
  function (m) { for (var j = 0; j < 3; j++) for (var i = 0; i < 5; i++) { var P = function (n) { var a = (n + j * 0.4) / 5 * 6.2832; return [Math.cos(a) * (0.21 - j * 0.055), 0.1 + j * 0.27, Math.sin(a) * (0.21 - j * 0.055)]; }, A = P(i), B = P(i + 1); m.tri(A, B, [0, 0.48 + j * 0.27, 0], '#225034', 12, 0, 0, 0, [A[0], 0.12, A[2]], [B[0], 0.12, B[2]], [0, 1, 0]); } },
  function (m) { m.blob(0, 0.5, 0, 0.12, 4.2, '#265030', 4, 0.5); }];

  /* ---------- the light ---------- */
  var DAY = { zen: '#2f62b5', hor: '#c4d8ea', sun: [0.55, 0.5, 0.45], sunC: '#fff0d2', power: 2.6, amb: '#9dbbe6', ground: '#6d6350', ambient: 0.85, fog: 0.0016, lit: 0.05, stars: 0, clouds: 0.75, water: '#0c4a5e', wave: 0.55, mist: 0, rays: 0.5 };
  var PAPER_LIGHT = { zen: '#120615', hor: '#5b2336', sun: [-0.5, 0.75, 0.42], sunC: '#ffd9a0', power: 1.75, amb: '#b08ab8', ground: '#5a3040', ambient: 0.5, fog: 0, lit: 0.45, stars: 0, clouds: 0 };
  var PAGE = [77, 49];
  var CREAM = '#e9e1cf', STONE = '#b9ab94', PALE = '#d8cfbd', SLATE = '#3d4658', RED = '#c8261d', TILE = '#a8492f', BRONZE = '#4f8a78', GOLD = '#d9a441', GRASS = '#5f8440';

  /* ---------- the seven landmarks: each stands on the ground at the middle of its own model ---------- */
  function lighthouse(m) {
    m.drum(0, 0, 0, 7.2, 6.6, 3, 12, STONE, 5);
    var r = function (y) { return 5.2 - y * 0.075; };
    for (var i = 0; i < 9; i++) m.turn(0, 3, 0, [[r(i * 3.3), i * 3.3], [r(i * 3.3 + 3.3), i * 3.3 + 3.3]], 16, i % 2 ? RED : '#efe9dc', 0);
    for (i = 0; i < 4; i++) m.box(0, 8 + i * 6.6, r(5 + i * 6.6) + 0.02, 1, 1.8, 0.5, '#ffc870', 1);
    m.box(0, 3, 5, 2.4, 4, 1.4, '#5a2a22', 0);
    m.turn(0, 32.7, 0, [[2.9, 0], [4.5, 1.2], [4.5, 1.8], [0, 1.8]], 16, '#2a3040', 0);
    for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; m.box(Math.cos(a) * 4.2, 34.5, Math.sin(a) * 4.2, 0.16, 1.5, 0.16, '#e6e2d8', 0); }
    m.turn(0, 36, 0, [[4.3, 0], [4.3, 0.2]], 16, '#e6e2d8', 0);
    m.drum(0, 34.5, 0, 2.3, 2.3, 1, 10, '#efe9dc', 0);
    m.turn(0, 35.5, 0, [[1.5, 0], [1.9, 1.7], [1.5, 3.4]], 10, '#ffe9ae', 1);
    for (i = 0; i < 8; i++) { a = i / 8 * Math.PI * 2; m.box(Math.cos(a) * 2.2, 35.5, Math.sin(a) * 2.2, 0.22, 3.4, 0.22, '#2a3040', 0); }
    m.turn(0, 38.9, 0, [[3, 0], [2.6, 0.8], [1.3, 2.3], [0.4, 2.8], [0.3, 4], [0, 4.4]], 12, RED, 4);
  }
  function cottage(m, x, y, z, r) { m.push(chain(move(x, y, z), rotY(r))); m.box(0, 0, 0, 9, 4, 6, '#ece5d6', 2, 0, 3, 4); m.gable(0, 4, 0, 10, 3.4, 7, '#7d3b2c', '#ece5d6'); m.box(3, 5, 0, 1.2, 4, 1.2, '#8a6a58', 0); m.pop(); }

  function bellTower(m) {
    var b = '#a9805f', d = '#8d6748', i, j;
    m.box(0, 0, 0, 17, 3, 17, STONE, 5); m.box(0, 3, 0, 12, 40, 12, b, 5);
    for (i = 0; i < 4; i++) {
      m.push(rotY(i * Math.PI / 2));
      for (j = -1; j < 2; j += 2) { m.box(j * 6, 3, 6, 2.4, 41, 2.4, d, 5); m.spire(j * 6, 44, 6, 2.6, 6, SLATE); }
      for (j = 0; j < 4; j++) { m.box(0, 9 + j * 5.4, 6.05, 1.5, 3.6, 0.3, '#2a2430', 0); m.box(0, 9 + j * 5.4, 6.1, 0.9, 3, 0.3, j % 2 ? '#ffb45a' : '#241f30', j % 2 ? 1 : 0); }
      m.push(move(0, 37, 6.2)); m.push(rotX(Math.PI / 2)); m.drum(0, 0, 0, 4.6, 4.6, 0.5, 24, GOLD, 4); m.drum(0, 0.5, 0, 4, 4, 0.12, 24, '#fff0c0', 1, '#fff0c0'); m.pop();
      for (j = 0; j < 12; j++) { m.push(rotZ(j * Math.PI / 6)); m.box(0, 3, 0.7, j % 3 ? 0.22 : 0.45, 0.75, 0.12, '#2a2430', 0); m.pop(); }
      m.pop();
      m.box(-4.7, 45, 4.7, 2.2, 9, 2.2, b, 5); m.box(0, 45, 5, 0.8, 7, 0.8, PALE, 5);
      m.push(move(0, 51.5, 5)); for (j = 0; j < 6; j++) { var a0 = j / 6 * Math.PI, a1 = (j + 1) / 6 * Math.PI, R = 3.7; m.quad([Math.cos(a0) * R, Math.sin(a0) * 2, 0.6], [Math.cos(a1) * R, Math.sin(a1) * 2, 0.6], [Math.cos(a1) * R, 2.6, 0.6], [Math.cos(a0) * R, 2.6, 0.6], b, 5); } m.pop();
      m.pop();
    }
    m.box(0, 43, 0, 14, 2, 14, STONE, 5); m.box(0, 54, 0, 13.4, 1.6, 13.4, STONE, 5);
    m.turn(0, 55.6, 0, [[8.4, 0], [6.4, 3], [2.4, 14], [0, 24]], 4, SLATE, 0, 0.5); m.turn(0, 78, 0, [[0.2, 0], [0.9, 1], [0, 2]], 6, GOLD, 4); m.box(0, 79, 0, 0.2, 4, 0.2, GOLD, 4); m.box(0, 81, 0, 1.8, 0.25, 0.25, GOLD, 4);
  }
  function bell() { var m = new Model(); m.turn(0, 0, 0, [[0.3, 0], [1.2, -0.4], [1.7, -1.8], [2, -3.6], [2.9, -5], [2.7, -5.2], [0, -4]], 16, '#c08a2e', 4); m.turn(0, -5, 0, [[0.2, 1], [0.6, -0.6], [0, -1.2]], 8, '#5a3d14', 4); m.box(0, 0, 0, 7, 0.6, 0.6, '#3a2618', 0); return m; }
  function hand(l, w) { var m = new Model(); m.box(0, -0.5, 0, w, l, 0.12, '#1b1a26', 0); return m; }
  function clockHands() {
    var parts = [];
    [[3.2, 0.32, 1], [2.2, 0.5, 1 / 12]].forEach(function (h) { for (var i = 0; i < 4; i++) (function (i) { parts.push([hand(h[0], h[1]), function (t) { return chain(rotY(i * Math.PI / 2), move(0, 37, 7), rotZ(-(t * 0.5 + 11 * Math.PI * 2 - 0.4) * h[2])); }]); })(i); });
    return parts;
  }

  function observatory(m) {
    var i, a;
    m.drum(0, -4, 0, 17, 16, 5, 20, STONE, 5); m.drum(0, 1, 0, 11, 11, 11, 20, CREAM, 5); m.turn(0, 12, 0, [[11.8, 0], [11.8, 1.2], [10.6, 1.2]], 20, PALE, 0);
    for (i = 0; i < 20; i++) { a = i / 20 * Math.PI * 2; m.drum(Math.cos(a) * 12.4, 1, Math.sin(a) * 12.4, 0.65, 0.5, 9.4, 6, '#f1ebdd', 0); }
    m.turn(0, 10.4, 0, [[13.4, 0], [13.4, 1.3], [11, 2]], 20, PALE, 0);
    for (i = 0; i < 10; i++) { a = (i + 0.5) / 10 * Math.PI * 2; m.push(rotY(a)); m.box(0, 3.6, 11, 1.8, 4.6, 0.3, '#ffbe68', 1); m.pop(); }
    m.push(move(-22, -3, 6)); m.box(6, 0, -2, 14, 7, 7, CREAM, 2, PALE, 3, 3.5); m.drum(0, 0, 0, 6, 6, 8, 14, CREAM, 5); m.dome(0, 8, 0, 6, 14, '#8fb0a4', 4); m.pop();
    m.push(move(23, -3, -3)); m.drum(0, 0, 0, 1.6, 1.1, 8, 8, '#cfd4da', 0); m.push(chain(move(0, 9.5, 0), rotZ(-0.6), rotX(0.5))); m.turn(0, 0, 0, [[0.6, 0], [4.5, 1.2], [7.4, 3.6]], 18, '#eef0ee', 0); m.drum(0, 0, 0, 0.18, 0.18, 6, 5, '#cfd4da', 0); m.drum(0, 6, 0, 0.7, 0.7, 0.8, 6, RED, 0); m.pop(); m.pop();
    for (i = 0; i < 6; i++) m.box(0, -4 + i * 0.8, 21 - i * 0.9, 8, 0.8, 1.4, PALE, 0);
  }
  function observatoryDome() {
    var m = new Model(), n = 24, k = 8, i, j;
    for (i = 0; i < n; i++) if (i !== 0 && i !== n - 1) for (j = 0; j < k; j++) {
      var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = j / k * 1.5708, q = (j + 1) / k * 1.5708, R = 10.8, c = i % 2 ? '#6f9c90' : '#7eaa9c';
      m.quad([Math.cos(a) * Math.cos(p) * R, Math.sin(p) * R, Math.sin(a) * Math.cos(p) * R], [Math.cos(b) * Math.cos(p) * R, Math.sin(p) * R, Math.sin(b) * Math.cos(p) * R], [Math.cos(b) * Math.cos(q) * R, Math.sin(q) * R, Math.sin(b) * Math.cos(q) * R], [Math.cos(a) * Math.cos(q) * R, Math.sin(q) * R, Math.sin(a) * Math.cos(q) * R], c, 4);
    }
    m.drum(0, 0, 0, 10, 10, 0.3, 20, '#ffb866', 1); m.drum(0, 0.3, 0, 9.8, 9.8, 0.2, 20, '#3a2a22', 0);
    m.push(chain(move(0, 3, 0), rotZ(-0.95))); m.drum(0, -3, 0, 1.5, 1.7, 9, 12, '#e8e2d2', 4); m.drum(0, 6, 0, 2, 2, 6.2, 12, '#33405e', 4); m.drum(0, 12.2, 0, 1.8, 1.8, 0.1, 12, '#8fd0ff', 1); m.pop();
    return m;
  }
  function balloon() {
    var m = new Model(); m.turn(0, 0, 0, [[0.8, 0], [3.8, 5], [5.6, 10], [5.2, 14.5], [3, 17.6], [0, 18.6]], 12, function (j, i) { return i % 2 ? '#f4efe2' : j > 1 && j < 4 ? RED : '#e2dbc9'; }, 0);
    m.box(0, -5, 0, 2, 1.6, 2, '#8a5a34', 0); for (var i = 0; i < 4; i++) m.box(i % 2 ? 0.8 : -0.8, -3.4, i > 1 ? 0.8 : -0.8, 0.12, 3.6, 0.12, '#3a2a22', 0); return m;
  }

  var DECK = 26, SPAN = 21;
  function arch(x) { var f = Math.abs(((x + 1050) % SPAN) - SPAN / 2) / (SPAN / 2 - 2.6); return f >= 1 ? 0 : 6 + Math.sqrt(1 - f * f) * 14; }
  function viaduct(m, from, to, floor) {
    var step = 1.3125, W = 4.6;
    for (var x = from; x < to - 0.01; x += step) {
      var a = arch(x + 0.001), b = arch(x + step - 0.001); a = a || floor(x); b = b || floor(x + step);
      m.quad([x, a, W], [x + step, b, W], [x + step, DECK, W], [x, DECK, W], '#b8a588', 5); m.quad([x + step, b, -W], [x, a, -W], [x, DECK, -W], [x + step, DECK, -W], '#b8a588', 5);
      if (arch(x + step / 2)) m.quad([x, a, W], [x + step, b, W], [x + step, b, -W], [x, a, -W], '#8f7d66', 5);
      else if (arch(x - step / 2) || arch(x + step * 1.5)) { var e = arch(x - step / 2) ? x : x + step; m.quad([e, floor(e), W], [e, floor(e), -W], [e, 8, -W], [e, 8, W], '#a39078', 5); }
    }
    for (x = Math.ceil(from / SPAN) * SPAN; x <= to; x += SPAN) { m.box(x, -3, 0, 6.4, 8, 12, '#9d8b72', 5); m.box(x, 5, W + 0.4, 3, DECK - 4, 1.2, '#c4b295', 5); m.box(x, 5, -W - 0.4, 3, DECK - 4, 1.2, '#c4b295', 5); }
    var L = to - from, c = (from + to) / 2;
    m.box(c, DECK, 0, L, 0.8, 10.6, '#c4b295', 5); m.box(c, DECK + 0.8, 5, L, 1.7, 0.6, '#c4b295', 5); m.box(c, DECK + 0.8, -5, L, 1.7, 0.6, '#c4b295', 5);
    m.box(c, DECK + 0.8, 1, L, 0.25, 0.2, '#5a5a60', 4); m.box(c, DECK + 0.8, -1, L, 0.25, 0.2, '#5a5a60', 4);
  }
  function train() {
    var m = new Model();
    for (var i = 0; i < 5; i++) { var x = -i * 11.6; m.box(x, 1, 0, 11, 1.2, 3.4, '#1c2436', 0); m.box(x, 2.2, 0, 11, 3, 3.6, i ? '#1f5a4a' : '#8c1f22', i ? 2 : 0, '#e6dfcc', 1.8, 3); m.box(x, 5.2, 0, 10.6, 0.7, 2.8, '#e6dfcc', 0); }
    m.drum(4.2, 5, 0, 0.6, 0.8, 2, 8, '#1c2436', 0); m.box(5.6, 2.8, 0, 0.3, 1, 1.2, '#fff0c0', 1); m.box(-1, 5, 0, 5, 1.6, 3.2, '#8c1f22', 0); return m;
  }

  function customsHouse(m) {
    m.box(0, 0, 0, 34, 14, 14, '#d9b98c', 2, SLATE, 3.2, 4.4); m.box(0, 14, 0, 36, 1.2, 16, CREAM, 0); m.turn(0, 15.2, 0, [[1, 0], [1, 0]], 4, SLATE); m.push(size(1, 1, 0.42)); m.turn(0, 15.2, 0, [[24, 0], [16, 5], [0, 5]], 4, SLATE, 0, 0.5); m.pop();
    for (var i = 0; i < 6; i++) m.drum(-6.5 + i * 2.6, 2, 9, 0.6, 0.5, 8.4, 8, CREAM, 0);
    m.box(0, 0, 9, 17, 2, 4, STONE, 5); m.box(0, 10.4, 8.6, 17, 1.4, 4, CREAM, 0); m.gable(0, 11.8, 8.6, 3.4, 4, 17.4, CREAM); m.push(rotY(Math.PI / 2)); m.gable(-8.7, 11.8, 0, 4, 4, 17, SLATE, CREAM); m.pop();
    m.box(0, 19, 0, 7, 6, 7, '#d9b98c', 2, 0, 2.4, 6); m.turn(0, 25, 0, [[4.6, 0], [4.2, 2], [1, 4], [0.9, 6], [0, 9]], 8, BRONZE, 4);
  }
  function ferry() {
    var m = new Model(), n = 16, L = 17, i;
    function half(x, y) { var f = Math.max(0, x / L); return (4.6 - y * -0.12) * (1 - Math.pow(f, 3)) * (x < -L * 0.8 ? 0.94 : 1) * (y < 0.5 ? 0.86 : 1); }
    for (i = 0; i < n; i++) { var a = -L + i * 2 * L / n, b = a + 2 * L / n; [1, -1].forEach(function (s) { m.quad([a, -0.6, half(a, 0) * s], [b, -0.6, half(b, 0) * s], [b, 1.6, half(b, 1.6) * s], [a, 1.6, half(a, 1.6) * s], RED, 0); m.quad([a, 1.6, half(a, 1.6) * s], [b, 1.6, half(b, 1.6) * s], [b, 4.2 + Math.max(0, b - 9) * 0.16, half(b, 4) * s], [a, 4.2 + Math.max(0, a - 9) * 0.16, half(a, 4) * s], '#16264e', 0); }); m.quad([a, 4, half(a, 4)], [b, 4, half(b, 4)], [b, 4, -half(b, 4)], [a, 4, -half(a, 4)], '#b08a5a', 0); }
    m.quad([-L, -0.6, 4], [-L, -0.6, -4], [-L, 4.2, -4.6], [-L, 4.2, 4.6], '#16264e', 0);
    m.box(-2, 4, 0, 24, 3, 7.4, '#f4f0e6', 2, '#e8e2d4', 1.7, 3); m.box(-3, 7, 0, 19, 2.8, 6, '#f4f0e6', 2, '#e8e2d4', 1.7, 2.8); m.box(4.4, 9.8, 0, 4, 2.6, 6.8, '#f4f0e6', 2, RED, 1.3, 2.6);
    m.drum(-4, 9.8, 0, 1.6, 1.4, 5, 12, RED, 0, '#1a1a22'); m.turn(-4, 13.4, 0, [[1.52, 0], [1.45, 1.4]], 12, '#16264e', 0); m.box(6.5, 12.4, 0, 0.2, 5, 0.2, '#e6e2d8', 0); m.box(-10, 9.8, 2.4, 3.4, 0.9, 1.2, '#e8762c', 0); m.box(-10, 9.8, -2.4, 3.4, 0.9, 1.2, '#e8762c', 0); return m;
  }
  function boat(m, x, z, r, c) { m.push(chain(move(x, 0, z), rotY(r))); m.turn(0, 0, 0, [[1, 0]], 3, c); m.quad([-3, 0, 1], [2, 0, 1], [2.2, 1.2, 1.3], [-3, 1.2, 1.3], c, 0); m.quad([2, 0, -1], [-3, 0, -1], [-3, 1.2, -1.3], [2.2, 1.2, -1.3], c, 0); m.tri([2, 0, 1], [4.6, 1.5, 0], [2.2, 1.2, 1.3], c, 0); m.tri([2, 0, -1], [2.2, 1.2, -1.3], [4.6, 1.5, 0], c, 0); m.tri([2.2, 1.2, 1.3], [4.6, 1.5, 0], [2.2, 1.2, -1.3], '#a07c50', 0); m.quad([-3, 1.2, 1.3], [2.2, 1.2, 1.3], [2.2, 1.2, -1.3], [-3, 1.2, -1.3], '#a07c50', 0); m.box(0.4, 1, 0, 0.2, 8, 0.2, '#6d5236', 0); m.tri([0.3, 2, 0], [-2.8, 2.2, 0.3], [0.3, 8.6, 0], '#f0e6d0', 0); m.box(-1.6, 1.2, 0, 1.6, 1.4, 1.5, '#f0ece2', 0); m.pop(); }

  function library(m) {
    var i, a;
    for (i = 0; i < 6; i++) m.box(0, i * 0.7, 0, 64 - i * 0.6, 0.7, 34 - i * 1.6, PALE, 0);
    for (i = 0; i < 6; i++) m.box(0, i * 0.7, 18 - i, 26, 0.7, 7 - i * 0.4, '#e2dac8', 0);
    [-1, 1].forEach(function (s) { m.box(s * 21, 4.2, -2, 18, 13, 18, CREAM, 2, PALE, 3.6, 6.5); m.box(s * 21, 17.2, -2, 19.4, 1.4, 19.4, '#efe8d8', 0); for (var j = 0; j < 5; j++) m.box(s * (14 + j * 3.6), 4.2, 7.4, 0.9, 13, 0.7, '#efe8d8', 0); m.box(s * 21, 18.6, -2, 15, 1.2, 15, SLATE, 0); });
    m.box(0, 4.2, -3, 25, 17, 20, CREAM, 5); m.box(0, 4.4, 7.2, 4, 9, 0.4, '#5a3420', 0); [-1, 1].forEach(function (s) { m.box(s * 7.4, 5, 7.2, 2.4, 7, 0.4, '#ffbf6a', 1); });
    for (i = 0; i < 8; i++) { m.drum(-11.2 + i * 3.2, 4.2, 12, 1.15, 1.15, 0.7, 10, '#efe8d8', 0); m.drum(-11.2 + i * 3.2, 4.9, 12, 0.92, 0.76, 11.6, 10, '#f3ecdd', 0); m.drum(-11.2 + i * 3.2, 16.5, 12, 0.8, 1.25, 0.8, 10, '#efe8d8', 0); }
    m.box(0, 17.3, 9.5, 26, 2.2, 7.6, '#efe8d8', 0); m.push(rotY(Math.PI / 2)); m.gable(-3.6, 19.5, 0, 20, 5.4, 26.6, '#8d8474', '#efe8d8'); m.pop(); m.turn(0, 21.6, 13.5, [[1.5, -0.2], [1.5, 0.2]], 12, GOLD, 4);
    m.drum(0, 21, -4, 10.6, 10.6, 3, 20, PALE, 5); m.drum(0, 24, -4, 8.4, 8.4, 7, 20, CREAM, 0);
    for (i = 0; i < 20; i++) { a = i / 20 * Math.PI * 2; m.drum(Math.cos(a) * 9.4, 24, -4 + Math.sin(a) * 9.4, 0.5, 0.42, 6.2, 6, '#f3ecdd', 0); if (i % 2) { m.push(chain(move(0, 0, -4), rotY(a + 0.157))); m.box(0, 25.4, 8.3, 1.2, 3.8, 0.4, '#ffbf6a', 1); m.pop(); } }
    m.turn(0, 30.2, -4, [[10.4, 0], [10.4, 1.2], [9, 1.4]], 20, '#efe8d8', 0); m.dome(0, 31.6, -4, 9, 20, BRONZE, 4, 1.05);
    for (i = 0; i < 10; i++) { a = i / 10 * Math.PI * 2; for (var j = 0; j < 5; j++) { var p = j / 6 * 1.57, q = (j + 1) / 6 * 1.57, w = 0.05, R = 9.25; m.quad([Math.cos(a - w) * Math.cos(p) * R, 31.6 + Math.sin(p) * R * 1.05, -4 + Math.sin(a - w) * Math.cos(p) * R], [Math.cos(a + w) * Math.cos(p) * R, 31.6 + Math.sin(p) * R * 1.05, -4 + Math.sin(a + w) * Math.cos(p) * R], [Math.cos(a + w) * Math.cos(q) * R, 31.6 + Math.sin(q) * R * 1.05, -4 + Math.sin(a + w) * Math.cos(q) * R], [Math.cos(a - w) * Math.cos(q) * R, 31.6 + Math.sin(q) * R * 1.05, -4 + Math.sin(a - w) * Math.cos(q) * R], '#6da894', 4); } }
    m.drum(0, 40.6, -4, 2, 1.8, 3.4, 10, CREAM, 0); m.turn(0, 44, -4, [[2.3, 0], [1.6, 1.4], [0.3, 2.6], [0.2, 5], [0, 5.4]], 10, GOLD, 4);
  }

  function fountain(m) {
    m.turn(0, 0, 0, [[17.5, 0], [17.5, 0.8], [16.4, 0.8], [16.4, 2.6], [17, 3], [15.6, 3], [15.4, 1.4]], 32, '#cfc3ae', 5);
    m.turn(0, 0, 0, [[3.8, 1], [3.4, 5], [2.2, 6], [2, 9], [2.6, 10], [9.4, 12.4], [9.8, 13.2], [9, 13.2], [8.2, 12.6], [0, 12.4]], 20, '#d6cab4', 0);
    m.turn(0, 12, 0, [[1.9, 0], [1.4, 3], [1.2, 6], [1.8, 7], [5.2, 8.6], [5.5, 9.2], [4.9, 9.2], [0, 8.8]], 18, '#d6cab4', 0);
    m.turn(0, 20.6, 0, [[1.1, 0], [0.7, 2.6], [1.6, 3.6], [0.6, 4.4]], 10, GOLD, 4);
    // the figure on top: a woman holding up a lantern
    m.push(move(0, 24.6, 0)); m.turn(0, 0, 0, [[1.8, 0], [1.3, 2], [0.75, 4.2], [1.05, 5.8], [0.35, 6.4], [0.6, 7.1], [0, 7.9]], 9, BRONZE, 4); m.push(chain(move(0.8, 5.6, 0), rotZ(-0.55))); m.box(0, 0, 0, 0.5, 4, 0.5, BRONZE, 4); m.pop(); m.turn(3, 8.6, 0, [[0, 0], [0.8, 0.6], [0.8, 1.5], [0, 2.1]], 6, '#ffd98a', 1); m.push(chain(move(-0.8, 5.6, 0), rotZ(2.6))); m.box(0, 0, 0, 0.5, 3, 0.5, BRONZE, 4); m.pop(); m.pop();
    for (var i = 0; i < 6; i++) {                    // six leaping fish
      m.push(chain(rotY(i * Math.PI / 3), move(10.8, 1, 0))); m.drum(0, 0, 0, 1.7, 1.4, 2, 8, '#cfc3ae', 5);
      for (var j = 0; j < 6; j++) { var a = j / 6 * 1.9, b = (j + 1) / 6 * 1.9, r = [0.35, 1, 1.15, 1, 0.8, 0.5, 0.25][j], r2 = [0.35, 1, 1.15, 1, 0.8, 0.5, 0.25][j + 1], R = 3; for (var k = 0; k < 6; k++) { var u = k / 6 * 6.2832, w = (k + 1) / 6 * 6.2832; var P = function (g, rr, h) { return [Math.cos(g) * (R + Math.cos(h) * rr) - R, 2 + Math.sin(g) * (R + Math.cos(h) * rr), Math.sin(h) * rr]; }; m.quad(P(a, r, u), P(b, r2, u), P(b, r2, w), P(a, r, w), BRONZE, 4); } }
      m.pop();
    }
  }
  function jets(list, cols) {                        // [height, radius, outward, upward, how many streams, drops in each]
    var out = [], g = -26;
    list.forEach(function (j, n) { for (var i = 0; i < j[4]; i++) for (var d = 0; d < j[5]; d++) {
      var a = (i + (n % 2) * 0.5) / j[4] * 6.2832 + (hash(i * 97 + d) - 0.5) * 0.05, s = 0.95 + hash(d * 7 + i) * 0.1, life = (j[3] + Math.sqrt(j[3] * j[3] + 2 * -g * (j[0] - 1.6))) / -g;
      out.push(Math.cos(a) * j[1], j[0], Math.sin(a) * j[1], d / j[5] + hash(i * 31 + d) * 0.03, Math.cos(a) * j[2] * s, j[3] * s, Math.sin(a) * j[2] * s, life, cols[0], cols[1], cols[2], g);
    } });
    return out;
  }
  function motes(n, box, vel, life, col, seed) { var o = []; for (var i = 0; i < n; i++) o.push((hash(i * 3 + seed) - 0.5) * box[0] * 2, hash(i * 3 + 1 + seed) * box[1], (hash(i * 3 + 2 + seed) - 0.5) * box[2] * 2, hash(i + 900 + seed), vel[0] * (0.6 + hash(i) * 0.8), vel[1] * (0.6 + hash(i + 5) * 0.8), vel[2] * (hash(i + 9) - 0.5) * 2, life, col[0], col[1], col[2], 0); return o; }
  function halo(x, y, z, r, c, a) { c = hex(c); return [x, y, z, r, 0, 0, 0, 0, c[0] * a, c[1] * a, c[2] * a, 0]; }

  function studios(m) {
    m.box(0, 0, 0, 46, 9, 30, '#c9c4ba', 2, SLATE, 3, 4.5); m.box(-6, 9, -2, 26, 30, 20, '#30466e', 2, SLATE, 2.6, 3); m.box(-6, 39, -2, 28, 1.5, 22, '#d8d2c4', 0); m.box(12, 9, 2, 12, 16, 16, '#c9c4ba', 2, SLATE, 3, 3.2);
    m.box(0, 0, 16, 16, 5.4, 3, '#ffce86', 1); m.box(0, 5.4, 18, 20, 0.8, 8, RED, 0); for (var i = 0; i < 4; i++) m.box(-8 + i * 5.33, 0, 21, 0.5, 5.4, 0.5, '#d8d2c4', 0);
    m.word('KNN', -6, 41.6, 8, 9, 2, '#0a1536', '#ffd23a', 0.05); m.word('24', 12, 26.6, 9, 7, 1.6, '#0a1536', '#ff2d95', 0.05);
    for (i = 0; i < 9; i++) { var w = 5 - i * 0.5, y = 40 + i * 5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { m.box(-6 + c[0] * w / 2, y, -6 + c[1] * w / 2, 0.4, 5, 0.4, i % 2 ? '#e8e4da' : RED, 0); }); m.box(-6, y + 4.8, -6, w, 0.3, w, i % 2 ? '#e8e4da' : RED, 0); }
    m.turn(-6, 85, -6, [[0, 0], [0.9, 0.9], [0, 1.8]], 8, '#ff4030', 1);
    [[14, 25, 0, 0.4], [20, 9, -9, -0.5], [-20, 9, 8, 0.7]].forEach(function (d) { m.push(chain(move(d[0], d[1], d[2]), rotY(d[3]), rotX(0.9))); m.turn(0, 1, 0, [[0.4, 0], [2.6, 0.7], [4, 2]], 14, '#eef0ee', 0); m.drum(0, 0, 0, 0.2, 0.2, 4, 5, '#9aa0aa', 0); m.pop(); });
  }

  /* ---------- surroundings ---------- */
  function near(x, z, list) { for (var i = 0; i < list.length; i++) if (Math.abs(x - list[i][0]) < list[i][2] && Math.abs(z - list[i][1]) < list[i][3]) return true; return false; }
  // blocks of an old city around an open middle, taller further out
  function city(m, seed, clear, reach, step, tall, skip) {
    var cols = ['#b98f6c', '#c7a27a', '#a87a64', '#cdb698', '#8f8494', '#b5a48e', '#9c6f58'], roofs = [TILE, '#8c3f2c', SLATE, '#4d5a70', '#6b4a3c'];
    for (var i = -reach; i <= reach; i++) for (var j = -reach; j <= reach; j++) {
      var x = i * step + (hash2(i + seed, j) - 0.5) * 3, z = j * step + (hash2(i, j + seed) - 0.5) * 3, r = Math.sqrt(x * x + z * z), q = hash2(i * 7 + seed, j * 5);
      if (near(x, z, clear) || skip && skip(x, z)) continue;
      var w = step * (0.6 + q * 0.2), d = step * (0.6 + hash2(j, i + seed) * 0.2), h = (7 + hash2(i + 3, j * 3 + seed) * 11 + smooth(60, 260, r) * 26 * hash2(i, j)) * (tall || 1), c = cols[Math.floor(q * 997) % 7], f = roofs[Math.floor(q * 613) % 5];
      if (!m.fits(x, z, Math.max(w, d) * 0.55)) continue;
      m.box(x, 0, z, w, h, d, c, 2, '#6d6a70');
      if (h < 24) { if (q > 0.5) m.gable(x, h, z, w * 1.04, w * 0.34, d * 1.04, f, c); else { m.push(chain(move(x, h, z), rotY(Math.PI / 2))); m.gable(0, 0, 0, d * 1.04, w * 0.34, w * 1.04, f, c); m.pop(); } if (q > 0.3) m.box(x + w * 0.25, h, z + d * 0.1, 1.2, w * 0.42, 1.2, '#7c5a4a', 0); }
      else { m.box(x, h, z, w * 0.6, 3, d * 0.6, '#7d7a80', 0); if (q > 0.6) m.box(x, h + 3, z, 0.4, 8, 0.4, '#c8c8c8', 0); }
    }
  }
  function plain(m, r, col, mat) { var a = m.limit ? m.limit[0] : r, b = m.limit ? m.limit[1] : r; m.quad([-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], col, mat || 0); }
  function sheetOfWater(m, y) { var a = m.limit ? m.limit[0] : 900, b = m.limit ? m.limit[1] : 900; m.quad([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], '#12506a', 6); }
  function edge(m, f) { if (!m.limit) return f; var L = m.limit; return function (x, z) { var y = f(x, z); return y < -4 ? -0.4 : Math.max(0.05, y) * smooth(0, 9, L[0] + 0.5 - Math.abs(x)) * smooth(0, 7, L[1] + 0.5 - Math.abs(z)); }; }
  function gulls(n, x, y, z, r) {
    var parts = [];
    for (var i = 0; i < n; i++) [1, -1].forEach(function (s) { var m = new Model(); m.tri([0.5, 0, 0], [-0.5, 0, 0], [0, 0.1, 1.9 * s], '#f2f2ee', 0); m.tri([1, 0, 0], [-1.1, 0.1, 0], [0, 0.25, 0.2 * s], '#ffffff', 0); (function (i) { parts.push([m, function (t) { var a = t * (0.28 + hash(i) * 0.12) + i * 2.1, R = r * (0.6 + hash(i + 4) * 0.7); return chain(move(x + Math.cos(a) * R, y + hash(i + 8) * r * 0.5 + Math.sin(t + i) * 1.4, z + Math.sin(a) * R), rotY(-a - 1.57), rotX(s * Math.sin(t * 6 + i * 1.7) * 0.5)); }]); })(i); });
    return parts;
  }

  var SCENES = {
    lighthouse: function (paper) {
      var m = new Model(paper ? PAGE : null), beam = new Model(), i;
      sheetOfWater(m, 0);
      var f = edge(m, function (x, z) { var r = Math.sqrt(x * x + z * z * 1.4), c = fbm(x * 0.07 + 3, z * 0.07), up = 7.6 * smooth(34 + c * 14, 11, r) + (c - 0.45) * 9 * smooth(8, 20, r) * smooth(46, 24, r); return r > 46 ? -6 : up - smooth(30, 46, r) * 5; });
      m.land(-48, -48, 48, 48, 44, 44, f, function (x, y, z, s) { return y > 4.4 && s > 0.8 ? '#6d8a48' : y > 1.2 ? (s > 0.75 ? '#8d8272' : '#6b6259') : '#4b4642'; });
      if (!paper) m.land(-420, -330, 420, -190, 70, 16, function (x, z) { return fbm(x * 0.011 + 5, z * 0.02) * 64 * smooth(-190, -250, z) - 6; }, function (x, y, z, s) { return y > 20 ? '#5b6a58' : '#6f7a52'; });
      m.push(move(0, 6.4, 0)); lighthouse(m); m.pop();
      cottage(m, -14, 6.2, 5, 0.5); m.box(12, 0, 24, 3, 1.8, 22, '#6d5236', 7); for (i = 0; i < 5; i++) { m.drum(10.6, -3, 15 + i * 4.6, 0.35, 0.35, 6, 6, '#4a3626', 0); m.drum(13.4, -3, 15 + i * 4.6, 0.35, 0.35, 6, 6, '#4a3626', 0); }
      for (i = 0; i < 12; i++) m.box(4 + i * 0.75, 7 - i * 0.48, 9 + i * 0.6, 2.4, 0.4, 1, PALE, 0);
      boat(m, 19, 27, 0.6, '#2c6a8a'); boat(m, 24, 14, 2.4, RED);
      for (i = 0; i < 24; i++) { var a = hash(i) * 6.28, r = 32 + hash(i + 50) * 14, s = 0.8 + hash(i + 80) * 2.4; m.turn(Math.cos(a) * r, -1, Math.sin(a) * r * 0.85, [[s * 1.2, 0], [s, s * 0.8], [0, s * 1.3]], 6, '#544d48', 0, hash(i)); }
      for (i = 0; i < 2; i++) { beam.push(rotY(i * Math.PI)); for (var j = 0; j < 14; j++) { var A = j / 14 * 6.2832, B = (j + 1) / 14 * 6.2832; for (var k = 0; k < 6; k++) { var x0 = 2 + k * k * 7, x1 = 2 + (k + 1) * (k + 1) * 7, c0 = [0.62, 0.42, 0.24, 0.12, 0.05, 0.015][k], r0 = 1 + x0 * 0.06, r1 = 1 + x1 * 0.06, col = [c0, c0 * 0.86, c0 * 0.55]; beam.quad([x0, Math.cos(A) * r0, Math.sin(A) * r0], [x1, Math.cos(A) * r1, Math.sin(A) * r1], [x1, Math.cos(B) * r1, Math.sin(B) * r1], [x0, Math.cos(B) * r0, Math.sin(B) * r0], col, 0); } } beam.pop(); }
      return { model: m, water: true, reach: 70, parts: gulls(paper ? 3 : 7, 0, 34, 0, 26), beam: [beam, function (t) { return chain(move(0, 43.6, 0), rotY(t * 0.8)); }], points: halo(0, 43.6, 0, 13, '#ffdf9a', 1.1),
        lights: function (t) { return [[0, 44, 0, 26, '#ffd890', 1.6], [-14, 10, 10, 9, '#ffa850', 1.4]]; },
        env: { zen: '#101c4a', hor: '#f08a5a', sun: [-0.97, 0.15, -0.34], sunC: '#ff8a4a', power: 2.3, amb: '#6d7cc0', ground: '#4a3a50', ambient: 0.62, fog: 0.0013, lit: 0.9, stars: 0.35, clouds: 0.7, water: '#12395c', wave: 0.6 } };
    },
    tower: function (paper) {
      var m = new Model(paper ? PAGE : null), i, a;
      plain(m, 620, '#4a4650'); m.turn(0, 0.06, 0, [[31, 0], [0, 0.02]], 36, '#a08f7c', 9);
      bellTower(m);
      city(m, 11, [[0, 0, 35, 35], [0, 130, 9, 130], [130, 0, 130, 7]], paper ? 5 : 15, 17, 1);
      for (i = 0; i < 14; i++) { a = i / 14 * 6.2832; m.lamp(Math.cos(a) * 25, 0, Math.sin(a) * 25, 5); if (i % 2) m.tree(Math.cos(a + 0.2) * 28, 0, Math.sin(a + 0.2) * 28, 8); }
      for (i = 2; i < 14; i++) { m.lamp(-7, 0, 24 + i * 12, 5); m.lamp(7, 0, 24 + i * 12, 5); }
      return { model: m, reach: paper ? 90 : 120, parts: clockHands().concat([[bell(), function (t) { return chain(move(0, 53, 0), rotX(Math.sin(t * 2.9) * 0.55)); }]]),
        points: [].concat(halo(0, 37, 8.5, 9, '#ffd58a', 0.35), halo(8.5, 37, 0, 9, '#ffd58a', 0.35), halo(0, 50, 0, 10, '#ff9a40', 0.5), motes(120, [40, 30, 40], [0.5, 0.4, 0.6], 7, [0.10, 0.07, 0.04], 3)),
        lights: function () { return [[0, 7, 14, 17, '#ffa04a', 3], [14, 7, 0, 17, '#ffa04a', 2.4], [0, 49, 0, 9, '#ffb050', 5], [0, 37, 13, 9, '#ffdca0', 1.5]]; },
        env: { zen: '#070d2a', hor: '#33406f', sun: [-0.5, 0.55, 0.5], sunC: '#8fa8e8', power: 0.85, amb: '#5a6cb8', ground: '#4a3850', ambient: 0.42, fog: 0.0022, lit: 0.55, stars: 1, clouds: 0.45 } };
    },
    observatory: function (paper) {
      var m = new Model(paper ? PAGE : null), i, TOP = paper ? 14 : 40;
      var f = edge(m, paper ? function (x, z) { var r = Math.sqrt(x * x * 0.7 + z * z); return TOP * smooth(58, 25, r) + (fbm(x * 0.06, z * 0.06) - 0.4) * 22 * smooth(26, 40, r); } :
        function (x, z) { var r = Math.sqrt(x * x * 0.8 + z * z); return TOP * smooth(150, 27, r) + (ridge(x * 0.0062 + 2, z * 0.0062 + 9) * 210 - 34) * smooth(80, 270, r) + (fbm(x * 0.05, z * 0.05) - 0.45) * 20 * smooth(26, 60, r); });
      var sz = paper ? [77, 49, 44, 30] : [460, 460, 150, 150]; m.snow = paper ? 9999 : 88;
      m.land(-sz[0], -sz[1], sz[0], sz[1], sz[2], sz[3], f, function (x, y, z, s) { return y > 50 ? '#6f7f4c' : GRASS; });
      m.push(move(0, TOP + 3.4, 0)); observatory(m); m.pop();
      for (i = 0; i < (paper ? 90 : 2600); i++) { var x = (hash(i) - 0.5) * (paper ? 150 : 700), z = (hash(i + 1000) - 0.5) * (paper ? 96 : 700), r = Math.sqrt(x * x + z * z); if (r < 31 || r < 95 && hash(i + 77) > 0.3) continue; var y = f(x, z), e = f(x + 2, z) - y, g = f(x, z + 2) - y; if (y < 74 && y > -40 && e * e + g * g < 5) m.tree(x, y, z, 6 + hash(i + 7) * 7, true); }
      return { model: m, reach: paper ? 90 : 130, mid: [0, TOP, 0], parts: [[observatoryDome(), function (t) { return chain(move(0, TOP + 16.4, 0), rotY(-1.1 + t * 0.16)); }], [balloon(), function (t) { return move((paper ? 40 : 46) + Math.sin(t * 0.4) * 3, TOP + (paper ? 14 : 12) + t * (paper ? 1.4 : 2.6), paper ? -14 : -20); }]].concat(paper ? [] : gulls(6, 0, 70, 0, 34)),
        points: motes(160, [80, 60, 80], [1.2, -1, 1], 9, [0.10, 0.11, 0.13], 5).map(function (v, i) { return i % 12 === 1 ? v + TOP : v; }),
        lights: function () { return [[0, TOP + 18, 0, 10, '#ffb060', 2]]; },
        env: { zen: '#3566b8', hor: '#f3c7a2', sun: [0.75, 0.27, 0.5], sunC: '#ffc890', power: 3, amb: '#8fa8e0', ground: '#6a6058', ambient: 0.75, fog: 0.0017, lit: 0.2, clouds: 0.85 } };
    },
    bridge: function (paper) {
      var m = new Model(paper ? PAGE : null), i, wide = paper ? 74 : 189;
      sheetOfWater(m, 0);
      var bank = function (x, z) { var c = x - Math.sin(z * 0.018) * (paper ? 6 : 22), d = Math.abs(c) - 30; return (paper ? 22 : 33) * smooth(0, paper ? 42 : 125, d) + (fbm(x * 0.035, z * 0.035) - 0.42) * (paper ? 7 : 24) * smooth(-2, 50, d) + (d > -4 ? 1.2 : -7) * 1; };
      var f = edge(m, bank), sz = paper ? [77, 49, 50, 32] : [420, 420, 100, 100];
      m.land(-sz[0], -sz[1], sz[0], sz[1], sz[2], sz[3], function (x, z) { var y = f(x, z); return Math.abs(z) < 9 && y > 21 ? Math.min(y, 25.5) : paper && Math.abs(x) < 26 ? -0.4 : y; }, function (x, y, z, s) { return y < 1.8 ? '#b5a27c' : s < 0.72 ? '#8a7a66' : hash2(x * 0.03, z * 0.03) > 0.6 ? '#8fa04a' : hash2(x * 0.03, z * 0.03) > 0.3 ? GRASS : '#a8a552'; });
      viaduct(m, -wide, wide, function (x) { return Math.min(-1, bank(x, 0) - 6); });
      for (i = 0; i < (paper ? 110 : 2600); i++) { var x = (hash(i + 20) - 0.5) * (paper ? 150 : 720), z = (hash(i + 2000) - 0.5) * (paper ? 94 : 720); if (Math.abs(z) < 13 || bank(x, z) < 2.5 || near(x, z, [[-56, 30, 9, 8], [50, 32, 9, 8], [-80, 60, 9, 9], [78, 58, 9, 9]])) continue; if (!paper && fbm(x * 0.02, z * 0.02) < 0.47 && hash(i + 9) > 0.06) continue; m.tree(x, f(x, z), z, 5 + hash(i) * 6, hash(i + 5) > 0.72); }
      if (m.fits(50, 32, 9)) cottage(m, 50, f(50, 32), 32, -0.6); cottage(m, -56, f(-56, 30), 30, 0.7); if (!paper) { cottage(m, -80, f(-80, 60), 60, 1.7); cottage(m, 78, f(78, 58), 58, 0.3); }
      boat(m, 4, paper ? 32 : 52, 1.5, '#8c2f28');
      return { model: m, water: true, reach: paper ? 90 : 130, mid: [0, 10, 0], parts: [[train(), function (t) { var x = paper ? -74 + ((t * 13) % 148) : -104 + ((t * 21) % 420); return paper && (x > 70 || x < -26) ? (x > 70 ? null : null) : move(x, DECK + 0.6, 0); }]].concat(gulls(4, 10, 40, 30, 24)),
        points: motes(140, [90, 24, 60], [1.4, 0.3, 1], 8, [0.12, 0.10, 0.06], 8),
        env: { zen: '#3f74bd', hor: '#dfd6c0', sun: [0.5, 0.36, 0.66], sunC: '#ffd8a0', power: 3.1, amb: '#93b0dc', ground: '#6f6a48', ambient: 0.75, fog: 0.0016, lit: 0.3, clouds: 0.8, water: '#1a4f4c', wave: 0.35 } };
    },
    harbour: function (paper) {
      var m = new Model(paper ? PAGE : null), i, q = paper ? -8 : -14, cols = ['#d98a6a', '#e3c078', '#7fb0a8', '#d9d2c0', '#c86a5a', '#8fa6c8', '#e0a890'];
      sheetOfWater(m, 0);
      var wide = paper ? 77 : 260, back = paper ? 49 : 330; m.box(0, paper ? 0 : -4, (q - back) / 2, wide * 2, paper ? 2.6 : 6.6, back + q, '#9d9080', 5, '#8d8474');
      m.push(move(0, 2.6, q - 13)); customsHouse(m); m.pop();
      for (i = -14; i <= 14; i++) { if (Math.abs(i) < 3) continue; var x = i * 9.6 + (i > 0 ? -6 : 6), h = 10 + hash(i + 30) * 8; if (!m.fits(x, q - 13, 5)) continue; m.box(x, 2.6, q - 13, 8.8, h, 11, cols[(i + 21) % 7], 2, 0, 2.8, 3.6); m.push(chain(move(x, 2.6 + h, q - 13), rotY(Math.PI / 2))); m.gable(0, 0, 0, 11.6, 5, 9.2, i % 2 ? TILE : SLATE, cols[(i + 21) % 7]); m.pop(); }
      if (!paper) { m.push(move(0, 2.6, q - 130)); city(m, 5, [[0, 115, 400, 26], [0, 200, 400, 60]], 13, 17, 1.1); m.pop(); m.land(-420, -420, 420, -170, 70, 24, function (x, z) { return fbm(x * 0.009 + 1, z * 0.012) * 120 * smooth(-170, -330, z) - 2; }, function () { return '#6f8a58'; }); }
      for (i = -8; i <= 8; i++) { m.lamp(i * 14 + 7, 2.6, q - 2, 5.5); m.fits(i * 14, q, 2) && m.drum(i * 14, 2.6, q - 1, 0.6, 0.5, 1.3, 7, '#2a2c34', 0); }
      [[-34, 0], [34, 0.2]].forEach(function (c) { if (paper) c[0] *= 1.05; m.push(chain(move(c[0], 2.6, q - 4), rotY(c[1]))); [[-3, -2], [3, -2], [3, 2], [-3, 2]].forEach(function (l) { m.box(l[0], 0, l[1], 0.7, 11, 0.7, '#3d6a8a', 0); }); m.box(0, 11, 0, 8, 1, 6, '#3d6a8a', 0); m.box(0, 12, 0, 4, 4, 4, '#e3c078', 2, 0, 2, 4); m.push(chain(move(0, 14, 0), rotX(0.85))); m.box(0, 0, 0, 0.8, 20, 0.8, '#e8762c', 0); m.pop(); m.box(0, 12, 13, 0.12, 15, 0.12, '#20242e', 0); m.box(0, 9.5, 13, 3.4, 2.6, 2.6, RED, 0); m.pop(); });
      // the breakwater and its small green light
      var bz = paper ? 34 : 58; m.box(paper ? 54 : 70, -3, bz, paper ? 30 : 84, 5.4, 6, '#8f8474', 5); m.push(move(paper ? 42 : 30, 2.4, bz)); m.drum(0, 0, 0, 2, 1.4, 9, 10, '#f0ece2', 0); m.drum(0, 9, 0, 1.1, 1.1, 1.8, 8, '#58ffa0', 1); m.turn(0, 10.8, 0, [[1.8, 0], [0, 1.4]], 10, BRONZE, 4); m.pop();
      var b = paper ? [[-30, 4, 1], [-44, 12, 0.6], [30, 3, 2], [-58, 22, 1.2]] : [[-30, 0, 1], [-42, 6, 0.6], [-55, 2, 1.4], [38, -2, 2], [50, 6, 2.6], [62, 0, 1.8], [-68, 16, 0.4]]; b.forEach(function (v, i) { boat(m, v[0], v[1], v[2], cols[(i * 3) % 7]); });
      return { model: m, water: true, reach: paper ? 90 : 115, mid: [0, 0, paper ? 0 : 10], parts: [[ferry(), function (t) { return paper ? chain(move(-30 + (t % 14) * 3.4, 0.4 + Math.sin(t * 1.3) * 0.15, 21), rotZ(Math.sin(t * 1.1) * 0.012)) : chain(move(-46 + t * 6, Math.sin(t * 1.3) * 0.25, 30 - t * 0.7), rotY(0.12), rotZ(Math.sin(t * 1.1) * 0.014)); }]].concat(gulls(paper ? 4 : 9, 0, 26, 18, 24)), points: halo(paper ? 42 : 30, 12.3, bz, 5, '#40ff90', 0.6),
        env: { zen: '#2d69bd', hor: '#cfe2ee', sun: [0.42, 0.62, 0.55], sunC: '#fff2da', power: 2.9, amb: '#a4c2ec', ground: '#6f7a78', ambient: 0.85, fog: 0.0021, lit: 0.04, clouds: 0.8, water: '#0d5468', wave: 0.5 } };
    },
    library: function (paper) {
      var m = new Model(paper ? PAGE : null), i, s;
      plain(m, 600, '#76984c', 3); m.box(0, 0, 34, 16, 0.2, paper ? 28 : 92, '#d0c2a4', 9); m.box(0, 0, 22, 74, 0.15, 11, '#d0c2a4', 9);
      m.push(move(0, 0, paper ? -14 : -8)); library(m); m.pop();
      var pool = paper ? [27, 12, 34] : [22, 40, 58]; if (!paper) { m.box(0, 0, 58, 15, 0.8, 44, '#dcd3c0', 0); m.quad([-6.4, 0.95, 79], [6.4, 0.95, 79], [6.4, 0.95, 37], [-6.4, 0.95, 37], '#2f6a78', 4); }
      for (i = 0; i < (paper ? 5 : 10); i++) for (s = -1; s < 2; s += 2) { m.tree(s * (paper ? 14 : 16), 0, (paper ? 24 : 32) + i * 8.6, 9); m.lamp(s * 10, 0, 26 + i * 8.6, 4.6); if (!paper) m.tree(s * 26, 0, 32 + i * 8.6, 10); }
      for (i = 0; i < (paper ? 70 : 380); i++) { var x = (hash(i + 60) - 0.5) * (paper ? 148 : 520), z = (hash(i + 700) - 0.5) * (paper ? 92 : 520); if (Math.abs(x) < 42 && z > -34 || Math.abs(x) < 46 && Math.abs(z) < 34) continue; m.tree(x, 0, z, 8 + hash(i) * 6, hash(i + 3) > 0.8); }
      if (!paper) { m.push(move(0, 0, -190)); city(m, 21, [[0, 160, 500, 110]], 14, 19, 1); m.pop(); m.land(-500, -520, 500, -330, 60, 16, function (x, z) { return fbm(x * 0.008 + 4, z * 0.01) * 110 * smooth(-330, -420, z) - 2; }, function () { return '#7a8f68'; }); }
      m.push(move(0, 0, paper ? 21 : 24)); m.box(0, 0.2, 0, 4, 3.6, 4, STONE, 5); m.turn(0, 3.8, 0, [[1.5, 0], [1.1, 2.4], [0.7, 4], [1, 5.4], [0.3, 6], [0.6, 6.8], [0, 7.5]], 9, BRONZE, 4); m.box(0, 7.6, 1, 2.2, 0.25, 1.4, '#e9e1cf', 0); m.pop();
      return { model: m, reach: paper ? 90 : 110, mid: [0, 0, 10], parts: gulls(5, 0, 42, 0, 26), points: motes(120, [50, 26, 60], [0.8, 0.5, 0.8], 8, [0.14, 0.10, 0.05], 13),
        env: { zen: '#4a72b8', hor: '#ecd2ae', sun: [-0.62, 0.34, 0.55], sunC: '#ffc690', power: 2.5, amb: '#98a6d4', ground: '#7a6f4a', ambient: 0.72, fog: 0.0016, lit: 0.18, clouds: 0.75 } };
    },
    fountain: function (paper) {
      var m = new Model(paper ? PAGE : null), i, a, R = paper ? 38 : 56;
      plain(m, 600, '#54505a'); m.turn(0, 0.05, 0, [[R - 3, 0], [0, 0.02]], 48, '#b8a78f', 9); fountain(m); m.turn(0, 1.9, 0, [[15.6, 0], [0, 0]], 32, '#2a7f94', paper ? 6 : 4); m.turn(0, 12.9, 0, [[8.9, 0], [0, 0]], 20, '#2a7f94', 4);
      // a crescent of arcades around the square
      var n = paper ? 13 : 22; for (i = 0; i < n; i++) { a = Math.PI + (i + 0.5) / n * Math.PI * 1 * (paper ? 1 : 1.24) - (paper ? 0 : 0.12 * Math.PI); var x = Math.cos(a) * (paper ? 62 : R + 9), z = Math.sin(a) * (paper ? 36 : R + 9), c = ['#d8b48a', '#cfa27c', '#dcc39c'][i % 3]; m.push(chain(move(x, 0, z), rotY(-a - Math.PI / 2))); var w = paper ? 9.4 : 12.4; m.box(0, 5.5, -3, w, 12, 9, c, 2, 0, 3, 4); m.box(0, 0, -5, w, 5.5, 5, '#6d5a50', 0); for (var j = -1; j < 2; j++) m.box(j * w / 2.2, 0, 1.2, 1, 5.5, 1, '#e6dcc6', 0); m.box(0, 5, 1, w, 0.9, 1.4, '#e6dcc6', 0); m.gable(0, 17.5, -3, w + 0.2, 4.4, 10, TILE, c); m.pop(); }
      for (i = 0; i < 12; i++) { a = i / 12 * 6.2832; m.lamp(Math.cos(a) * (paper ? 26 : 30), 0, Math.sin(a) * (paper ? 26 : 30), 5.5); if (i % 2) m.tree(Math.cos(a + 0.26) * (paper ? 30 : 38), 0, Math.sin(a + 0.26) * (paper ? 30 : 38), 9); }
      if (!paper) city(m, 33, [[0, 0, 86, 86], [0, 150, 26, 140]], 13, 18, 1);
      return { model: m, reach: paper ? 90 : 95, parts: gulls(4, 0, 34, 0, 22), points: jets([[25, 0.4, 1.6, 9, 8, 30], [21, 5.4, 2.6, 2, 24, 12], [13.2, 9.6, 2.4, 2, 36, 12], [5, 11, -5, 13, 6, 60], [3, 14.6, -6.4, 15, 18, 26]], paper ? [0.10, 0.15, 0.17] : [0.17, 0.24, 0.29]).concat(halo(3, 34.3, 0, 7, '#ffc870', 0.6)),
        lights: function () { return [[0, 4, 13, 13, '#5ac8ff', 2], [0, 15, 7, 11, '#ffb860', 3], [-24, 7, -34, 18, '#ff9a48', 2.6], [26, 7, -30, 18, '#ff9a48', 2.6]]; },
        env: { zen: '#1a2a68', hor: '#c98aa0', sun: [0.7, 0.3, 0.42], sunC: '#ffa878', power: 1.5, amb: '#7484d0', ground: '#6a4a58', ambient: 0.62, fog: 0.0022, lit: 0.55, stars: 0.25, clouds: 0.7 } };
    },
    studios: function (paper) {
      var m = new Model(), i; plain(m, 620, '#494753'); m.box(0, 0, 34, 60, 0.15, 36, '#8f8a88', 9); studios(m); city(m, 77, [[0, 6, 40, 40], [0, 130, 62, 124]], 14, 18, 1.1);
      for (i = 0; i < 10; i++) { m.lamp(-11, 0, 24 + i * 11, 5.5); m.lamp(11, 0, 24 + i * 11, 5.5); if (i < 3) { m.tree(-20, 0, 26 + i * 9, 8); m.tree(20, 0, 26 + i * 9, 8); } }
      return { model: m, reach: 100, points: [].concat(halo(-6, 86, -6, 8, '#ff3a2a', 0.9), halo(-6, 46, 10, 24, '#ffc23a', 0.14), halo(12, 30, 11, 15, '#ff2d95', 0.16)), lights: function () { return [[0, 5, 22, 18, '#ffb060', 3], [-6, 44, 14, 14, '#ffd23a', 1.4], [12, 28, 14, 10, '#ff2d95', 1.8]]; }, env: { zen: '#070d2a', hor: '#4a3f78', sun: [0.6, 0.5, 0.5], sunC: '#8fa0e8', power: 0.9, amb: '#5a6cb8', ground: '#4a3850', ambient: 0.45, fog: 0.0022, lit: 0.6, stars: 1, clouds: 0.45 } };
    },
    /* ---------- the country itself: one landscape for each region ---------- */
    /* Orrin Bay: chalk cliffs and sea stacks at first light */
    coast: function () {
      var m = new Model(), i, stacks = [[34, -30, 11, 40], [52, -74, 8, 30], [22, 36, 7, 22], [70, -150, 13, 46], [46, 6, 4.5, 13]];
      sheetOfWater(m, 0);
      var line = function (z) { return -22 + 24 * Math.sin(z * 0.017 + 1) + (fbm(z * 0.03, 4) - 0.5) * 46; };
      var f = function (x, z) { var d = line(z) - x, h = (34 + (fbm(x * 0.014, z * 0.014) - 0.4) * 34) * smooth(-3, 8, d + (fbm(x * 0.12, z * 0.12) - 0.5) * 9) + smooth(20, 200, d) * 26, y = d > -4 ? h - 3 : -3 - Math.min(9, -d * 0.14); stacks.forEach(function (s) { var q = Math.hypot(x - s[0], (z - s[1]) * 0.8) + (fbm(x * 0.21, z * 0.21) - 0.5) * s[2] * 1.5; y = Math.max(y, s[3] * (0.72 + 0.5 * fbm(x * 0.16 + 5, z * 0.16)) * smooth(s[2], s[2] * 0.7, q) - 4); }); return y; };
      m.land(-300, -400, 110, 150, 190, 220, f, function (x, y) { return y > 20 ? '#6f9440' : '#7a8a50'; });
      m.push(move(line(-172) - 26, f(line(-172) - 26, -172) - 1, -172)); m.push(size(0.85)); lighthouse(m); m.pop(); m.pop(); cottage(m, line(-150) - 34, f(line(-150) - 34, -150) - 0.4, -150, 0.5);
      for (i = 0; i < 700; i++) { var z = -400 + hash(i) * 560, x = line(z) - 24 - hash(i + 900) * 240; if (fbm(x * 0.03, z * 0.03) > 0.52) m.tree(x, f(x, z), z, 6 + hash(i + 3) * 6, hash(i + 5) > 0.7); }
      boat(m, 78, 20, 1.9, RED); boat(m, 92, -40, 1.4, '#2c6a8a');
      return { model: m, water: true, reach: 130, mid: [20, 10, -40], parts: gulls(9, 34, 44, -20, 34), env: { zen: '#33569c', hor: '#ffc9a0', sun: [0.62, 0.2, -0.7], sunC: '#ffb27a', power: 3, amb: '#8f9fd8', ground: '#5a5560', ambient: 0.68, fog: 0.0013, clouds: 0.8, water: '#0f5066', wave: 0.6, mist: 0.1, rays: 1 } };
    },
    /* Pale Harbour: the islands off the west coast */
    islands: function () {
      var m = new Model(), i; sheetOfWater(m, 0);
      var f = function (x, z) { var n = ridge(x * 0.0052 + 1.7, z * 0.0052 + 4.2) * 0.6 + fbm(x * 0.012, z * 0.012) * 0.5, c = smooth(26, 92, Math.abs(x - Math.sin(z * 0.012) * 24)); return (n * c - 0.33) * (84 + 34 * smooth(-60, -260, z)) * (0.7 + smooth(0, -300, z)); };
      m.land(-420, -560, 420, 130, 190, 160, f, function (x, y) { return y > 40 ? '#7c9a50' : '#5f8c3e'; });
      for (i = 0; i < 3600; i++) { var x = (hash(i) - 0.5) * 800, z = -540 + hash(i + 4000) * 650, y = f(x, z); if (y > 3 && y < 62 && fbm(x * 0.03, z * 0.03) > 0.4) m.tree(x, y, z, 5 + hash(i + 8) * 6, hash(i + 2) > 0.45); }
      [[-14, 40, 1.2], [12, 6, 1.7], [-22, -34, 1.4], [20, -70, 1.9], [-6, -110, 1.5], [26, 62, 2]].forEach(function (b, i) { m.push(size(1.25)); boat(m, b[0], b[1], b[2], ['#c8261d', '#1f5a8a', '#e3c078', '#2f7a5a'][i % 4]); m.pop(); });
      return { model: m, water: true, reach: 130, mid: [0, 0, -20], parts: [[ferry(), function (t) { return chain(move(16 - t * 1.4, Math.sin(t * 1.3) * 0.2, -30 + t * 5), rotY(-1.45), rotZ(Math.sin(t) * 0.012)); }]].concat(gulls(9, 0, 22, 40, 26)), env: { zen: '#1f5fb8', hor: '#cfe4f2', sun: [-0.5, 0.5, -0.45], sunC: '#fff0d4', power: 3, amb: '#9fc0ee', ground: '#5a7060', ambient: 0.82, fog: 0.0015, clouds: 0.85, water: '#0b5a74', wave: 0.45, rays: 0.7 } };
    },
    /* Dunlow Cross: the river country, in autumn, with the mist still down */
    valley: function () {
      var m = new Model(), i; m.autumn = 1; sheetOfWater(m, 0);
      var mid = function (z) { return Math.sin(z * 0.016) * 46 + Math.sin(z * 0.007 + 2) * 40; };
      var f = function (x, z) { var d = Math.abs(x - mid(z)); return -5 + 7 * smooth(10, 24, d) + 74 * Math.pow(smooth(24, 230, d), 1.3) * (0.55 + 0.9 * fbm(x * 0.009 + 3, z * 0.009)) + (fbm(x * 0.04, z * 0.04) - 0.5) * 9 * smooth(18, 50, d); };
      m.land(-360, -520, 360, 170, 180, 170, f, function (x, y, z) { return fbm(x * 0.02, z * 0.02) > 0.5 ? '#8a9040' : '#a08c46'; });
      for (i = 0; i < 5200; i++) { var x = (hash(i) - 0.5) * 700, z = -500 + hash(i + 6000) * 650, y = f(x, z); if (y > 2.6 && fbm(x * 0.022 + 5, z * 0.022) > 0.43 && Math.abs(x - mid(z)) > 27) m.tree(x, y, z, 7 + hash(i + 8) * 7, hash(i + 2) > 0.72); }
      m.push(chain(move(mid(-250), 0, -250), rotY(0.25))); viaduct(m, -126, 126, function () { return -6; }); m.pop();
      cottage(m, mid(20) + 32, f(mid(20) + 32, 20), 20, -0.8); cottage(m, mid(-60) - 34, f(mid(-60) - 34, -60), -60, 0.9);
      return { model: m, water: true, reach: 140, mid: [0, 10, -30], parts: gulls(5, 0, 46, 0, 34), points: motes(120, [90, 40, 60], [1.4, 0.3, 1], 8, [0.12, 0.10, 0.06], 8), env: { zen: '#4a78bc', hor: '#ffe0b0', sun: [-0.78, 0.36, -0.5], sunC: '#ffc98e', power: 2.7, amb: '#93a8d8', ground: '#6f6248', ambient: 0.66, fog: 0.0013, clouds: 0.7, water: '#245a5c', wave: 0.26, mist: 0.26, rays: 0.5 } };
    },
    /* Harrowmere: farmland, lavender and corn */
    fields: function () {
      var m = new Model(), i; m.autumn = 0.25;
      var f = function (x, z) { return (fbm(x * 0.006 + 8, z * 0.006 + 1) - 0.42) * 74 + 6 * Math.sin(x * 0.012) + smooth(-240, -560, z) * 50 * fbm(x * 0.008, z * 0.01); };
      m.land(-420, -600, 420, 170, 130, 130, f, function () { return '#8a9a4a'; }, 13);
      function plant(x, z, h, kind) { m.tree(x, f(x, z), z, h, kind); }
      for (i = 0; i < 44; i++) { plant(-74 + Math.sin(i * 0.16) * 14 + i * 2.2, 90 - i * 11, 15, 2); plant(-62 + Math.sin(i * 0.16) * 14 + i * 2.2, 90 - i * 11, 15, 2); }
      for (i = 0; i < 1500; i++) { var x = (hash(i) - 0.5) * 820, z = -580 + hash(i + 3000) * 720; if (fbm(x * 0.013 + 9, z * 0.013) > 0.58) plant(x, z, 7 + hash(i + 5) * 6, 0); }
      for (i = 0; i < 40; i++) { x = 14 + hash(i) * 90; z = 70 - hash(i + 50) * 110; m.push(chain(move(x, f(x, z) + 1.3, z), rotY(hash(i + 9) * 3), rotX(1.5708))); m.drum(0, -1, 0, 1.5, 1.5, 2.2, 12, '#c9a24a', 0, '#d9b868'); m.pop(); }
      [[62, -50, 0.4], [-86, -20, -0.5], [20, -190, 0.2], [-120, -170, 1]].forEach(function (c) { m.push(move(c[0], f(c[0], c[1]) - 0.4, c[1])); cottage(m, 0, 0, 0, c[2]); cottage(m, 13, 0, 5, c[2] + 1.5); m.pop(); });
      m.push(move(18, f(18, -300) - 1, -300)); library(m); m.pop();
      m.push(move(92, f(92, -110) - 0.5, -110)); m.drum(0, 0, 0, 4.6, 3.2, 14, 12, '#efe6d2', 0); m.turn(0, 14, 0, [[3.8, 0], [2.6, 2.6], [0, 4]], 12, '#7d3b2c', 0); m.pop();
      var sail = new Model(); for (i = 0; i < 4; i++) { sail.push(rotZ(i * Math.PI / 2)); sail.box(0, 0, 0, 0.35, 12, 0.3, '#5a4030', 0); sail.box(0.9, 2.6, 0, 1.7, 9, 0.12, '#f2ead6', 0); sail.pop(); }
      return { model: m, reach: 130, mid: [10, 0, -10], parts: gulls(5, 0, 44, 0, 30).concat([[sail, function (t) { return chain(move(92, f(92, -110) + 14, -105.4), rotZ(t * 0.9)); }]]), points: motes(160, [90, 30, 70], [1.2, 0.5, 1], 8, [0.16, 0.12, 0.05], 13), env: { zen: '#3f78c4', hor: '#ffdca4', sun: [0.86, 0.44, -0.1], sunC: '#ffd49a', power: 3.2, amb: '#a4b4e0', ground: '#7a6a44', ambient: 0.85, fog: 0.0011, lit: 0.1, clouds: 0.85, mist: 0.12, rays: 1.1 } };
    },
    /* Tessing Heights: the high lake */
    lake: function () {
      var m = new Model(), i; m.snow = 84; sheetOfWater(m, 0);
      var f = function (x, z) { var a = Math.hypot(x * 0.72, (z + 70) * (z > -70 ? 0.34 : 0.62)), e = a + (fbm(x * 0.02, z * 0.02) - 0.5) * 50; return -8 + 14 * smooth(66, 112, e) + (ridge(x * 0.0046 + 3.3, z * 0.0046 + 6.1) * 250 - 12) * smooth(104, 330, e); };
      m.land(-520, -640, 520, 190, 210, 170, f, function (x, y) { return y > 46 ? '#76834e' : '#5d8440'; });
      for (i = 0; i < 6500; i++) { var x = (hash(i) - 0.5) * 760, z = -500 + hash(i + 7000) * 670, y = f(x, z), e = f(x + 2, z) - y, g = f(x, z + 2) - y; if (y > 2.6 && y < 66 && e * e + g * g < 5 && fbm(x * 0.025, z * 0.025) > 0.4) m.tree(x, y, z, 9 + hash(i + 8) * 9, true); }
      var sx = -50; while (f(sx, -30) < 2.4 && sx > -200) sx -= 1; cottage(m, sx - 5, f(sx - 5, -30) - 0.3, -30, 1.2); m.box(sx + 10, 0.9, -30, 24, 0.5, 2.6, '#6d5236', 7); boat(m, 14, 20, 0.7, '#8c2f28'); boat(m, sx + 26, -22, 1.2, '#2c6a8a');
      return { model: m, water: true, reach: 140, mid: [0, 0, 0], parts: gulls(4, 0, 40, -20, 40), env: { zen: '#2a62b8', hor: '#dfe6f0', sun: [0.72, 0.42, 0.35], sunC: '#ffe6c0', power: 3.1, amb: '#94b2ea', ground: '#55685a', ambient: 0.72, fog: 0.0011, clouds: 0.75, water: '#0c4c5c', wave: 0.27, mist: 0.16, rays: 0.6 } };
    },
    /* Castermouth: a white town above a warm sea */
    terraces: function () {
      var m = new Model(), i, j; m.autumn = 0.15; sheetOfWater(m, 0);
      var f = function (x, z) { var e = -z + 26 * Math.sin(x * 0.016) - Math.pow(Math.abs(x) / 150, 3) * -46 + (fbm(x * 0.03, z * 0.03) - 0.5) * 16, d = e - 6; return d < 0 ? Math.max(-9, d * 0.3 - 1) : 3 + d * 0.42 * smooth(0, 60, d) + (ridge(x * 0.007, z * 0.007) - 0.35) * 70 * smooth(110, 300, d); };
      m.land(-420, -480, 420, 120, 170, 130, f, function (x, y) { return y > 46 ? '#8a8c4c' : '#8f9450'; });
      for (j = 0; j < 9; j++) for (i = -13; i <= 13; i++) { var x = i * 12 + (j % 2) * 6 + (hash2(i, j) - 0.5) * 5, z = -18 - j * 13 + 26 * Math.sin(x * 0.016) + Math.pow(Math.abs(x) / 150, 3) * 46, y = f(x, z), k = hash2(i * 3, j * 7); if (y < 3 || k > 0.86 || Math.abs(x) > 128 - j * 8) continue; var h = 6 + k * 6, w = 8 + hash2(j, i) * 3; m.push(chain(move(x, y - 3, z), rotY(-0.3 * Math.cos(x * 0.016)))); m.box(0, 0, 0, w, h + 3, 8, ['#f4ece0', '#f7efe4', '#efdccb', '#f3e3d0', '#e9cdb8'][Math.floor(k * 41) % 5], 2, '#d8b898', 2.6, 3.4); if (k > 0.3) m.gable(0, h + 3, 0, w + 0.6, 2.4, 8.8, '#b5563a', '#f4ece0'); else m.box(1, h + 3, 0, 3.4, 2.4, 3.4, '#f4ece0', 0); m.pop(); }
      m.push(move(0, f(0, -64) + 1, -64)); m.box(0, -6, 0, 13, 20, 18, '#f7efe4', 0); m.gable(0, 14, 0, 14, 4, 19, '#b5563a', '#f7efe4'); m.box(-9.4, -6, 6, 5.4, 32, 5.4, '#f7efe4', 0); m.dome(-9.4, 26, 6, 3, 12, BRONZE, 4, 1.2); m.pop();
      for (i = 0; i < 1500; i++) { var x = (hash(i) - 0.5) * 760, z = -10 - hash(i + 3000) * 420, y = f(x, z); if (y < 4 || y > 110) continue; if (Math.abs(x) < 120 && z > -150 && hash(i + 6) > 0.24) continue; if (fbm(x * 0.02 + 2, z * 0.02) > 0.44) m.tree(x, y, z, 8 + hash(i + 8) * 7, hash(i + 2) > 0.5 ? 2 : 0); }
      m.box(-16, -3, 24, 4, 5, 60, '#b3a48c', 5); for (i = 0; i < 6; i++) boat(m, -5 + (i % 2) * 11, 14 + i * 7, 0.3 + i * 0.5, ['#1f5a8a', '#c8261d', '#e3c078'][i % 3]); boat(m, 50, 56, 2.2, '#c8261d'); boat(m, -52, 62, 0.8, '#1f5a8a');
      return { model: m, water: true, reach: 140, mid: [0, 14, -30], parts: gulls(8, 0, 40, 10, 36), env: { zen: '#33428c', hor: '#ffab84', sun: [-0.5, 0.36, 0.72], sunC: '#ffa468', power: 2.9, amb: '#8a86cc', ground: '#7a5a58', ambient: 0.68, fog: 0.0012, lit: 0.5, stars: 0.1, clouds: 0.85, water: '#174a72', wave: 0.42, rays: 0.8 } };
    },
    /* Quillmarsh, the capital: the old town around the bell tower, the river and the new city beyond it */
    capital: function () {
      var m = new Model(), i, j, bends = function (z) { return 74 + Math.sin(z * 0.011) * 34; };
      m.quad([-700, -3, 500], [700, -3, 500], [700, -3, -800], [-700, -3, -800], '#2a2c30', 0); sheetOfWater(m, -1.2);
      for (i = -40; i < 24; i++) { var z0 = i * 14, z1 = z0 + 14, a = bends(z0), b = bends(z1); [[-700, a - 22, b - 22, -700], [a + 22, 700, 700, b + 22]].forEach(function (q, n) { m.quad([q[0], 0.4, z0], [q[1], 0.4, z0], [q[2], 0.4, z1], [q[3], 0.4, z1], '#4c4a52', 0); }); m.quad([a - 22, -4, z0], [b - 22, -4, z1], [b - 22, 1.6, z1], [a - 22, 1.6, z0], '#9a8c78', 5); m.quad([a + 22, -4, z0], [b + 22, -4, z1], [b + 22, 1.6, z1], [a + 22, 1.6, z0], '#9a8c78', 5); m.lamp(a - 24, 0.4, z0, 5.5); m.lamp(a + 24, 0.4, z0, 5.5); if (i % 2) { m.tree(a - 27, 0.4, z0 + 5, 8); m.tree(a + 27, 0.4, z0 + 5, 8); } }
      m.turn(0, 0.5, 0, [[31, 0], [0, 0.02]], 36, '#a08f7c', 9); m.push(move(0, 0.4, 0)); bellTower(m); m.pop();
      for (i = 0; i < 14; i++) { a = i / 14 * 6.2832; m.lamp(Math.cos(a) * 25, 0.4, Math.sin(a) * 25, 5); }
      var road = [[0, 0, 36, 36], [0, 0, 8, 900], [0, -4, 900, 7], [0, 118, 900, 7], [0, -132, 900, 7], [-150, 0, 7, 900]], wet = function (x, z) { return Math.abs(x - bends(z)) < 36; };
      city(m, 11, road, 24, 16.5, 0.86, function (x, z) { return wet(x, z) || x > 100 && z < 60 && z > -330 || Math.abs(x) > 390; });
      // the new city, across the water
      for (i = 0; i < 13; i++) for (j = 0; j < 18; j++) { var x = 126 + i * 21, z = 48 - j * 21, q = hash2(i + 5, j + 9); if (near(x, z, road) || wet(x, z)) continue; var peak = Math.exp(-(Math.pow((x - 210) / 80, 2) + Math.pow((z + 120) / 90, 2))), q2 = hash2(i * 3 + 1, j * 5 + 2), h = 10 + q * 20 + peak * (q2 > 0.6 ? 46 + q * 105 : 16 + q * 18), w = 11 + hash2(j, i) * 5; m.box(x, 0, z, w, h, w, ['#3a4c74', '#51607e', '#6a6f82', '#2f4468', '#7c7686'][Math.floor(q * 91) % 5], 2, '#555b6b', 2.4, 3.2); if (h > 60) { m.box(x, h, z, w * 0.6, h * 0.12, w * 0.6, '#4a5876', 2, 0, 2.4, 3.2); if (q > 0.45) { m.box(x, h * 1.12, z, 0.6, 16, 0.6, '#aab0bc', 0); m.turn(x, h * 1.12 + 16, z, [[0, 0], [0.7, 0.7], [0, 1.4]], 6, '#ff4030', 1); } } }
      m.push(move(-92, 0.4, 62)); m.push(size(0.8)); studios(m); m.pop(); m.pop();
      [118, -4, -132].forEach(function (z) { var c = bends(z); m.box(c, 2.4, z, 52, 1.6, 10, '#c2b49a', 5); m.box(c, 4, z + 4.7, 52, 1.2, 0.6, '#d8ccb4', 0); m.box(c, 4, z - 4.7, 52, 1.2, 0.6, '#d8ccb4', 0); for (var i = -1; i < 2; i++) m.box(c + i * 13, -4, z, 3, 6.6, 11, '#a89a82', 5); for (i = -2; i < 3; i++) { m.lamp(c + i * 11, 4, z + 4.7, 4.4); m.lamp(c + i * 11, 4, z - 4.7, 4.4); } });
      boat(m, bends(60) + 4, 60, 1.6, '#c8261d'); boat(m, bends(-50) - 6, -50, 1.4, '#1f5a8a');
      // traffic: white one way, red the other
      var cars = [], n = function (x, y, z, vx, vz, life, c) { for (var k = 0; k < 20; k++) cars.push(x, y, z, k / 20 + hash(k + x) * 0.03, vx, 0, vz, life, c[0], c[1], c[2], 0); };
      n(-3, 1.6, 330, 0, -13, 46, [1, 0.8, 0.5]); n(3, 1.6, -270, 0, 13, 46, [1, 0.12, 0.06]); n(-300, 1.6, -1, 13, 0, 46, [1, 0.8, 0.5]); n(300, 1.6, -7, -13, 0, 46, [1, 0.12, 0.06]); n(-300, 1.6, 121, 13, 0, 46, [1, 0.8, 0.5]); n(300, 1.6, 115, -13, 0, 46, [1, 0.12, 0.06]);
      return { model: m, water: true, reach: 170, mid: [30, 10, 0], parts: [[bell(), function (t) { return chain(move(0, 53.4, 0), rotX(Math.sin(t * 2.9) * 0.55)); }]].concat(gulls(5, 70, 40, 50, 30)), points: cars.concat(halo(0, 50, 0, 10, '#ff9a40', 0.5), halo(0, 37, 8.5, 9, '#ffd58a', 0.35)),
        lights: function () { return [[0, 7, 14, 17, '#ffa04a', 3], [14, 7, 0, 17, '#ffa04a', 2.4], [0, 49, 0, 9, '#ffb050', 5], [-97, 40, 72, 16, '#ffd23a', 1.4]]; },
        env: { zen: '#1c2f74', hor: '#e79a80', sun: [0.62, 0.2, 0.5], sunC: '#ffa06c', power: 2.1, amb: '#7288d4', ground: '#4c4a64', ambient: 0.78, fog: 0.0008, lit: 0.6, stars: 0.4, clouds: 0.75, water: '#122a50', wave: 0.32, rays: 0.7 } };
    },
    /* the whole republic, every landmark at the same size in its own town */
    republic: function (paper) {
      var m = new Model(paper ? PAGE : null), k = paper ? 11.4 : 24, i;
      sheetOfWater(m, 0);
      function inland(x, z) { x /= k; z /= k; var d = 99, inside = false, n = LAND.length; for (var a = 0, b = n - 2; a < n; b = a, a += 2) { var x1 = LAND[a], z1 = LAND[a + 1], x2 = LAND[b], z2 = LAND[b + 1], dx = x2 - x1, dz = z2 - z1, q = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - x1 - dx * q, z - z1 - dz * q)); if ((z1 > z) !== (z2 > z) && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1) inside = !inside; } return (inside ? d : -d) * k; }
      var hills = function (x, z) { var l = inland(x, z) + (fbm(x * 0.09, z * 0.09) - 0.45) * k * 0.35, flat = 1; for (var i = 0; i < SITES.length; i++) flat = Math.min(flat, smooth(0.45 * k, 1.05 * k, Math.hypot(x - SITES[i][1] * k, z - SITES[i][2] * k))); if (l < 0) return Math.max(-5, l * 0.6 - 0.4); var up = smooth(0, k * 0.24, l) * k * 0.075, peak = Math.pow(fbm(x * 1.7 / k + 3, z * 1.7 / k + 1), 2) * k * (0.35 + 1.25 * smooth(-0.6 * k, -2.4 * k, z)) * smooth(0.2 * k, 1.3 * k, l); return up + peak * flat; };
      var f = edge(m, hills), X = paper ? 77 : 7 * k, Z = paper ? 49 : 4.4 * k;
      m.land(-X, -Z, X, Z, paper ? 84 : 130, paper ? 54 : 84, paper ? function (x, z) { return hills(x, z) < 0 ? -0.3 : f(x, z); } : f, function (x, y, z, s) { var q = y / k; return y < k * 0.045 ? '#cbb588' : q > 0.52 && s > 0.4 ? '#eef2f6' : s < 0.66 ? '#83796c' : fbm(x * 2 / k, z * 2 / k) > 0.5 ? '#6b8b44' : '#8a9c4e'; });
      var g = k * 0.03;
      SITES.forEach(function (s, n) { var x = s[1] * k, z = s[2] * k, y = Math.max(f(x, z) - 0.1, 0.2); m.push(chain(move(x, y, z), size(g * s[4]))); s[3](m); m.pop();
        for (var i = 0; i < 26; i++) { var a = hash(i + n * 40) * 6.2832, r = k * (0.24 + hash(i * 3 + n) * 0.36) , px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * 0.8, h = k * (0.03 + hash(i + n) * 0.05); if (inland(px, pz) < k * 0.12 || !m.fits(px, pz, 1)) continue; m.box(px, f(px, pz) - 0.2, pz, k * 0.055, h, k * 0.05, ['#d8b48a', '#cfa27c', '#e2d2b4', '#b98f6c'][i % 4], 2, 0, k * 0.018, k * 0.024); m.gable(px, f(px, pz) - 0.2 + h, pz, k * 0.058, k * 0.026, k * 0.054, i % 3 ? TILE : SLATE); } });
      // roads of light from every town to the capital
      SITES.slice(1).forEach(function (s) { var n = 40, px, py, pz; for (var i = 0; i <= n; i++) { var q = i / n, w = Math.sin(q * 3.1416) * Math.sin(q * 7 + s[1]) * 0.12, x = s[1] * k * (1 - q) + w * k * 0.6, z = s[2] * k * (1 - q) + w * k, y = Math.max(f(x, z), 0.4) + k * 0.012; if (i) { var d = unit([x - px, 0, z - pz]), a = k * 0.008; m.quad([px - d[2] * a, py, pz + d[0] * a], [x - d[2] * a, y, z + d[0] * a], [x + d[2] * a, y, z - d[0] * a], [px + d[2] * a, py, pz - d[0] * a], '#ffc84a', 1); } px = x; py = y; pz = z; } });
      for (i = 0; i < (paper ? 500 : 1500); i++) { var x = (hash(i + 5) - 0.5) * 12.6 * k, z = (hash(i + 5000) - 0.5) * 7.6 * k, y = f(x, z); if (y < k * 0.06 || y > k * 0.45 || inland(x, z) < 0.2 * k || fbm(x * 3 / k, z * 3 / k) < 0.44) continue; var skip = false; SITES.forEach(function (s) { if (Math.hypot(x - s[1] * k, z - s[2] * k) < k * 0.5) skip = true; }); if (!skip) m.tree(x, y, z, k * (0.06 + hash(i) * 0.05), y > k * 0.2); }
      return { model: m, water: true, reach: paper ? 95 : 175, lights: function (t, e) { var n = clamp(e.lit * 1.6, 0, 1); return [[0, k * 0.5, 0, k * 0.8, '#ffb050', 2 * n]]; }, points: SITES.reduce(function (o, s) { return o.concat(halo(s[1] * k, k * 0.55, s[2] * k, k * 0.8, '#ffb050', 0.10)); }, []),
        env: { zen: '#2f6fc4', hor: '#d5e3ee', sun: [0.7, 0.36, 0.4], sunC: '#ffd0a0', power: 2.9, amb: '#93aee0', ground: '#5f6a58', ambient: 0.72, fog: 0.0009, lit: 0.35, clouds: 0.7, water: '#1c7490', wave: 0.35 } };
    },
    /* the logos, standing on black water, or on the open book */
    logo: function (paper) {
      var m = new Model(paper ? PAGE : null), parts = [], i, W = paper ? [['KNN', 21, 29, 0, '#ffd23a'], ['OPINION', 13, 11, 6, '#ff7a1a']] : [['KNN', 20, 25, 0, '#ffd23a'], ['24', 20, 2, 3, '#ff2d95']];
      if (paper) plain(m, 0, '#d9c9a6', 0); else { sheetOfWater(m, 0); for (i = 0; i < 90; i++) { var a = -Math.PI * hash(i), r = 210 + hash(i + 9) * 130, h = 14 + Math.pow(hash(i + 70), 2) * 74, w = 13 + hash(i + 8) * 14; m.push(chain(move(Math.cos(a) * r, 0, Math.sin(a) * r), rotY(-a - Math.PI / 2))); m.box(0, -2, 0, w, h, w, '#27365f', 2, 0, 2.6, 3.4); if (hash(i + 4) > 0.7) m.box(0, h - 2, 0, 0.6, 12, 0.6, '#5a6a90', 0); m.pop(); } }
      // one part for each beat: K, N, N, then the second line
      var x = -(GLYPHS.K[0] + GLYPHS.N[0] * 2 + 0.1) / 2, L = W[0]; ['K', 'N', 'N'].forEach(function (c, n) { var g = new Model(); g.word(c, 0, 0, 0, L[1], 6, '#0c1430', L[4], 0.05); parts.push({ g: g, x: (x + GLYPHS[c][0] / 2) * L[1], y: L[2], z: L[3], n: n }); x += GLYPHS[c][0] + 0.05; });
      var g2 = new Model(); g2.word(W[1][0], 0, 0, 0, W[1][1], 6, '#0c1430', W[1][4], 0.05); parts.push({ g: g2, x: 0, y: W[1][2], z: W[1][3], n: 3 });
      return { model: m, water: true, reach: 70, mid: [0, 20, 0], points: motes(200, [70, 60, 40], [1, 1.6, 1], 6, paper ? [0.3, 0.16, 0.05] : [0.08, 0.13, 0.32], 21),
        parts: parts.map(function (p) { return [p.g, function (t, o) { var since = (o.beats === undefined ? 9 : o.beats) - p.n; if (since < 0) return null; var a = 1 - Math.pow(1 - clamp(since / 0.55, 0, 1), 3); return chain(move(p.x, p.y + (1 - a) * 10, p.z + (1 - a) * 75), rotY((1 - a) * (p.n % 2 ? -1.3 : 1.3)), rotX((1 - a) * 0.8)); }, 0]; }).concat(paper ? loose(12, 60) : []),
        lights: function (t) { return [[-30, 40, 30, 40, '#ffd23a', 1.6], [30, 14, 30, 34, paper ? '#ff7a1a' : '#ff2d95', 1.8], [Math.sin(t * 0.9) * 60, 30, 50, 34, '#9fc0ff', 1.6]]; },
        env: { zen: '#050a20', hor: '#33306e', sun: [0.35, 0.45, 0.8], sunC: '#b0c4ff', power: 1.2, amb: '#6478d0', ground: '#30285a', ambient: 0.5, fog: 0.0016, lit: 0.5, stars: 0.9, clouds: 0.5, water: '#050a1e', wave: 0.22 } };
    },
    /* rooms: the newsroom behind the anchors, and the stacks behind the host */
    room: function () {
      var m = new Model(), i, j; m.quad([-90, 0, 40], [90, 0, 40], [90, 0, -70], [-90, 0, -70], '#1a2a5c', 6); m.quad([-90, 0, -60], [90, 0, -60], [90, 60, -60], [-90, 60, -60], '#14224e', 0);
      for (i = 0; i < 9; i++) { var x = -72 + i * 18; m.box(x, 0, -52, 2, 46, 3, '#22356e', 4); m.box(x + 1.4, 0, -50.6, 0.5, 46, 0.5, i % 2 ? '#19e3ff' : '#4a78ff', 1); }
      for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { var c = hash(i * 5 + j); m.box(-63 + i * 18, 6 + j * 13, -51, 13.4, 9.4, 1, '#080e22', 4); m.box(-63 + i * 18, 6.8 + j * 13, -50.4, 12, 7.8, 0.2, c > 0.6 ? '#1a4a8c' : c > 0.3 ? '#143a74' : '#8c2a3a', 1); for (var q = 0; q < 3; q++) m.box(-65 + i * 18 + q * 2.6, 7.6 + j * 13, -50.2, 1.4, 1 + hash(i + q * 7 + j) * 5, 0.2, '#7fd0ff', 1); }
      for (i = 0; i < 3; i++) m.turn(0, 44 + i * 1.6, -14, [[30 + i * 5, 0], [30 + i * 5, 0.5], [29.2 + i * 5, 0.5]], 40, i % 2 ? '#ffd23a' : '#9fd8ff', 1);
      return { model: m, water: true, reach: 80, lights: function (t) { return [[-30, 26, -30, 30, '#3a78ff', 2.4], [34, 26, -30, 30, '#19c8ff', 2], [0, 40, 6, 34, '#ffe0b0', 1.4]]; }, env: { zen: '#0a1236', hor: '#0a1236', sun: [0.2, 0.9, 0.5], sunC: '#c8d8ff', power: 0.7, amb: '#6478d0', ground: '#30406a', ambient: 0.55, fog: 0, clouds: 0, water: '#0a1540', wave: 0.05 } };
    },
    stacks: function () {
      var m = new Model(), cols = ['#7a2b3f', '#a5532f', '#3f2a52', '#8a6a2c', '#5b2140', '#2f4a4a', '#b58a4a', '#38507a'], i, j, s;
      m.quad([-60, 0, 60], [60, 0, 60], [60, 0, -160], [-60, 0, -160], '#5a3018', 7); m.box(0, 0.02, -40, 13, 0.1, 190, '#7a1f38', 0);
      for (s = -1; s < 2; s += 2) for (j = 0; j < 6; j++) for (var u = 0; u < 7; u++) { var z = 28 - u * 26, y = j * 9; m.box(s * 31, y, z, 12, 0.8, 24, '#4a2614', 7); m.box(s * 31, y, z - 12.4, 12.4, 9, 1, '#3a1c10', 7); for (i = 0; i < 11; i++) { var h = 5.4 + hash(i + j * 13 + u * 41 + s) * 2.2; m.box(s * (28 + hash(i) * 0.8), y + 0.8, z - 11 + i * 2.1, 5, h, 1.7, cols[Math.floor(hash(i * 7 + j * 3 + u * 11 + s) * 8)], 0); m.box(s * (25.4 + hash(i) * 0.8), y + 0.8 + h * 0.7, z - 11 + i * 2.1, 0.12, 0.5, 1.5, GOLD, 4); } }
      m.quad([-60, 0, -152], [60, 0, -152], [60, 70, -152], [-60, 70, -152], '#4a2030', 0); m.drum(0, 0, 0, 0, 0, 0, 3, '#000000');
      m.push(chain(move(0, 34, -150), rotX(Math.PI / 2))); m.drum(0, 0, 0, 13, 13, 0.6, 24, '#ffb45a', 1); m.pop(); for (i = 0; i < 4; i++) { m.push(chain(move(0, 34, -148.6), rotZ(i * Math.PI / 4))); m.box(0, -13, 0, 0.8, 26, 0.8, '#3a1c10', 0); m.pop(); }
      for (i = 0; i < 5; i++) { m.box(0, 40, 10 - i * 34, 0.2, 14, 0.2, '#2a1810', 0); m.turn(0, 37, 10 - i * 34, [[0, 0], [2, 1], [1.4, 3], [0, 3.4]], 10, '#ffd090', 1); }
      return { model: m, reach: 100, mid: [0, 0, -40], parts: loose(7, 26), points: motes(160, [24, 46, 50], [0.5, 0.6, 0.6], 8, [0.26, 0.15, 0.06], 31).concat(halo(0, 34, -147, 40, '#ff9a40', 0.35), halo(0, 38, 10, 12, '#ffb860', 0.4), halo(0, 38, -24, 12, '#ffb860', 0.4)), lights: function () { return [[0, 36, 10, 24, '#ffb060', 3.4], [0, 36, -24, 24, '#ffb060', 3.4], [0, 36, -58, 24, '#ffa050', 3], [0, 36, -120, 30, '#ff9a40', 3]]; }, env: { zen: '#1a0818', hor: '#3a1424', sun: [0.1, 0.7, 0.6], sunC: '#ffc890', power: 0.5, amb: '#9a6480', ground: '#5a3028', ambient: 0.45, fog: 0.004, clouds: 0 } };
    },
    /* props on a lit stage */
    mic: prop(function (m) { m.land(-60, -60, 60, 60, 30, 30, function (x, z) { var r = Math.hypot(x, z); return 5 * smooth(40, 4, r) + (fbm(x * 0.06, z * 0.06) - 0.4) * 5; }, function () { return '#5f7a66'; }); m.push(move(0, 5, 0)); m.drum(0, 0, 0, 4, 3.6, 0.8, 16, '#20262e', 4); m.drum(0, 0.8, 0, 0.45, 0.45, 15, 8, '#8a929c', 4); m.drum(0, 15, 0, 1, 1.3, 4, 12, '#20262e', 4); m.dome(0, 20.6, 0, 2.3, 14, '#9aa4b0', 4, 1.1); m.turn(0, 18.6, 0, [[1.3, 0], [2.3, 2]], 14, '#9aa4b0', 4); m.box(0, 13.6, 0, 5, 3.4, 5, RED, 0); m.word('24', 0, 14.4, 2.6, 1.9, 0.3, '#ffffff', '#ffffff', 0.06); m.pop(); }, { zen: '#8fa2b0', hor: '#b9c6cc', sun: [0.4, 0.6, 0.5], sunC: '#ffffff', power: 1.3, amb: '#c4d2dc', ground: '#7a8a88', ambient: 0.8, fog: 0.011, clouds: 0 }),
    cup: prop(function (m) {
      m.box(0, 0, 0, 80, 0.4, 80, '#2f8a48', 3); for (var i = -4; i < 5; i++) if (i % 2) m.box(i * 9, 0.4, 0, 9, 0.06, 80, '#3a9a54', 3); m.box(0, 0.4, 0, 0.6, 0.12, 80, '#ffffff', 0); m.turn(0, 0.5, 0, [[13, 0], [13.6, 0.02]], 40, '#ffffff', 0);
      [[-9.5, 5, '#c0c6ce', '2'], [0, 8, '#ffcf4a', '4'], [9.5, 3.4, '#c98a4a', '2']].forEach(function (p) { m.box(p[0], 0.4, 0, 9, p[1], 9, '#1c3a78', 0, '#efe8d8'); });
      m.push(move(0, 8.4, 0)); m.box(0, 0, 0, 4.4, 1.6, 4.4, '#2a1c14', 7); m.turn(0, 1.6, 0, [[1.8, 0], [0.6, 1.2], [0.6, 2.8], [1.6, 3.8], [3.2, 6], [3.6, 9], [3.9, 10], [3.3, 10], [0, 7]], 20, GOLD, 4); [-1, 1].forEach(function (s) { for (var i = 0; i < 6; i++) { var a = -1.4 + i * 0.47, b = a + 0.47; m.quad([s * (3 + Math.cos(a) * 2.2), 8.2 + Math.sin(a) * 2.4, 0.35], [s * (3 + Math.cos(b) * 2.2), 8.2 + Math.sin(b) * 2.4, 0.35], [s * (3 + Math.cos(b) * 2.2), 8.2 + Math.sin(b) * 2.4, -0.35], [s * (3 + Math.cos(a) * 2.2), 8.2 + Math.sin(a) * 2.4, -0.35], GOLD, 4); m.quad([s * (3 + Math.cos(a) * 2.6), 8.2 + Math.sin(a) * 2.8, 0.35], [s * (3 + Math.cos(b) * 2.6), 8.2 + Math.sin(b) * 2.8, 0.35], [s * (3 + Math.cos(b) * 2.2), 8.2 + Math.sin(b) * 2.4, 0.35], [s * (3 + Math.cos(a) * 2.2), 8.2 + Math.sin(a) * 2.4, 0.35], GOLD, 4); } }); m.pop();
      for (i = 0; i < 46; i++) m.box(-46 + (i % 23) * 4.2, 0, -30 - Math.floor(i / 23) * 5, 3.4, 9 + hash(i) * 3 + Math.floor(i / 23) * 5, 3, ['#c8261d', '#ffd23a', '#e9e1cf', '#2a5aa8'][Math.floor(hash(i + 7) * 4)], 0);
    }, { zen: '#123a5a', hor: '#5aa06a', sun: [0.5, 0.6, 0.6], sunC: '#fff4dc', power: 2.6, amb: '#a0c8d8', ground: '#4a7a50', ambient: 0.7, fog: 0.002, clouds: 0 }),
    stage: prop(function (m) {
      m.quad([-60, 0, 26], [60, 0, 26], [60, 0, -40], [-60, 0, -40], '#7a4422', 7); m.box(0, -6, 27, 120, 6, 2, '#3a1420', 0); m.quad([-60, 0, -18], [60, 0, -18], [60, 44, -18], [-60, 44, -18], '#3a1440', 0);
      for (var s = -1; s < 2; s += 2) for (var i = 0; i < 9; i++) m.turn(s * (15 + i * 2.7), 0, -6 + (i % 2) * 1.2, [[1.9 + i * 0.03, 0], [1.4, 14], [1.8, 40]], 8, i % 2 ? '#a01c30' : '#7f1426', 0);
      for (i = 0; i < 13; i++) m.turn(-30 + i * 5, 30, -3, [[2.6, 6 + 0], [2.4, 2], [0.6, 0]], 8, i % 2 ? '#b8243a' : '#8f182c', 0); m.box(0, 35.6, -2.6, 74, 1, 1, GOLD, 4);
      for (i = 0; i < 9; i++) m.turn(-20 + i * 5, 0, 22, [[1, 0], [1.1, 0.9], [0, 1.2]], 8, '#ffd890', 1);
      [[-4.6, 13, 0.2, 1, '#f4ecd8'], [5, 11, -0.2, -1, '#d8b04a']].forEach(function (k) { m.push(chain(move(k[0], k[1], 2), rotZ(k[2]), rotY(k[2] * 1.6))); var n = 14; for (var i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, P = function (g, r, z) { return [Math.cos(g) * 4.6 * r, Math.sin(g) * (Math.sin(g) < 0 ? 6.4 : 5) * r, z]; }; m.quad(P(a, 1, 0), P(b, 1, 0), P(b, 0.72, 1.7), P(a, 0.72, 1.7), k[4], 0); m.tri(P(a, 0.72, 1.7), P(b, 0.72, 1.7), [0, 0, 2.3], k[4], 0); }
        for (var e = -1; e < 2; e += 2) { m.push(chain(move(e * 1.7, 1.3, 2.2), rotZ(e * k[3] * -0.3))); m.box(0, -0.45, 0, 1.9, 0.9, 0.5, '#1a0a14', 0); m.pop(); } for (i = 0; i < 6; i++) { a = (i + 0.5) / 6 * 2 - 1; m.push(chain(move(a * 2.1, -2.2 + k[3] * a * a * 1.2, 1.9), rotZ(k[3] * a * 0.95))); m.box(0, -0.35, 0, 0.95, 0.7, 0.8, '#1a0a14', 0); m.pop(); } m.pop(); });
    }, { zen: '#1a0818', hor: '#3a1030', sun: [0.15, 0.6, 0.8], sunC: '#ffe2b8', power: 2.4, amb: '#a070a0', ground: '#6a3038', ambient: 0.4, fog: 0, clouds: 0 }, function () { return [[0, 3, 20, 14, '#ffc060', 2.4], [-26, 26, 14, 20, '#ff4a90', 1.6], [26, 26, 14, 20, '#ffa040', 1.6]]; }),
    bell: desk(function (m) { m.turn(0, 0.3, 0, [[8.6, 0], [8.8, 1], [7.8, 1.6], [0, 1.6]], 28, '#4a2614', 0); m.turn(0, 2, 0, [[7.2, 0], [7, 2.6], [5.8, 5.2], [3.6, 7], [1, 7.7], [0.8, 8.4]], 28, '#d9a030', 4); }, function () { var b = new Model(); b.drum(0, 0, 0, 0.7, 0.7, 1.6, 12, '#f0d080', 4); b.turn(0, 1.6, 0, [[0.7, 0], [1.6, 0.3], [1.4, 1], [0, 1.3]], 14, '#f0d080', 4); return [[b, function (t) { return move(0, 9.9 - Math.max(0, Math.sin(t * 8.1)) * (t < 1.6 ? 1 : 0), 0); }]]; }),
    mug: desk(function (m) { m.turn(0, 0.3, 0, [[8, 0], [9.4, 0.8], [9.2, 1], [5, 0.7], [0, 0.7]], 28, '#7a8fc0', 0); m.turn(0, 1, 0, [[3.6, 0], [4.6, 1], [5.4, 9], [5.7, 9.4], [5.2, 9.4], [4.9, 8.2], [0, 8.2]], 24, function (j) { return j === 5 ? '#4a2412' : j === 1 ? '#8aa0d4' : '#7a8fc0'; }, 0); for (var i = 0; i < 9; i++) { var a = -1.5 + i / 9 * 3, b = a + 1 / 3; [[2.4, 3.3]].forEach(function (r) { var P = function (g, q, z) { return [4.7 + Math.cos(g) * q, 6 + Math.sin(g) * q, z]; }; m.quad(P(a, r[1], 0.6), P(b, r[1], 0.6), P(b, r[0], 0.6), P(a, r[0], 0.6), '#7a8fc0', 0); m.quad(P(a, r[1], -0.6), P(b, r[1], -0.6), P(b, r[0], -0.6), P(a, r[0], -0.6), '#7a8fc0', 0); m.quad(P(a, r[1], 0.6), P(b, r[1], 0.6), P(b, r[1], -0.6), P(a, r[1], -0.6), '#8aa0d4', 0); m.quad(P(a, r[0], 0.6), P(b, r[0], 0.6), P(b, r[0], -0.6), P(a, r[0], -0.6), '#6a7eae', 0); }); } }, null, function () { var o = []; for (var i = 0; i < 40; i++) o.push((hash(i) - 0.5) * 5, 9, (hash(i + 9) - 0.5) * 5, hash(i + 40), (hash(i + 5) - 0.5) * 1, 4, 0, 3, 0.035, 0.03, 0.028, -0.9); return o; }),
    corner: desk(function (m) { var n = 14; for (var s = 0; s < 6; s++) m.box(0, 0.3 + s * 0.35, 0, 26, 0.33, 34, s % 2 ? '#e4d6b8' : '#f1e6cc', 0); m.push(move(0, 2.45, 0)); m.quad([-13, 0, 17], [5, 0, 17], [5, 0, -17], [-13, 0, -17], '#f6eed8', 0); m.quad([5, 0, 17], [13, 0, 9], [13, 0, -17], [5, 0, -17], '#f6eed8', 0); for (var i = 0; i < n; i++) m.box(-1 - hash(i) * 2, 0, -13 + i * 1.9, 18 - hash(i) * 5, 0.06, 0.6, '#4a3440', 0); m.pop(); }, function () { var c = new Model(); c.tri([0, 0, 0], [11.31, 0, 0], [5.66, 0, 5.66], '#ff7a1a', 0); return [[c, function (t) { return chain(move(5, 2.55, 17), rotY(Math.PI / 4), rotX(-2.1 - 0.4 * Math.sin(t * 2.6))); }]]; }),
    /* a square of paper that folds itself, one corner to a beat */
    folding: function () {
      var m = new Model(), s = 15, parts = []; desktop(m);
      m.quad([0, 1.6, s], [s, 1.6, 0], [0, 1.6, -s], [-s, 1.6, 0], '#f3e7cc', 0);
      for (var i = 0; i < 4; i++) (function (i) { var f = new Model(), l = s * Math.SQRT1_2; f.tri([0, 0, l], [0, 0, -l], [l, 0, 0], ['#efe1c2', '#e6d5b2', '#f3e7cc', '#dfcda8'][i], 0); parts.push([f, function (t, o) { var b = o.beats || 0, k = clamp((b - i) / 0.62, 0, 1); k = 1 - Math.pow(1 - k, 3); return chain(rotY(Math.PI / 4 + i * Math.PI / 2), move(l, 1.62 + 0.05 * i * k, 0), rotZ(k * (Math.PI - 0.1))); }]); })(i);
      return { model: m, reach: 50, parts: parts, points: motes(90, [30, 24, 30], [0.5, 0.8, 0.5], 7, [0.24, 0.13, 0.05], 41), lights: LAMPS, env: DESK };
    },
    /* the open book that the Opinion channel's landmarks stand on, with its turning page */
    book: function () {
      var m = new Model(); desktop(m, -7.5); m.box(0, -7.4, 0, 170, 1.4, 110, '#7a1f38', 0);
      for (var i = 0; i < 6; i++) m.box(0, -6 + i, 0, 161 - i * 0.5, 0.96, 102 - i * 0.5, i % 2 ? '#dccba6' : '#f0e4c8', 0); m.quad([-80, -0.02, 50.6], [80, -0.02, 50.6], [80, -0.02, -50.6], [-80, -0.02, -50.6], '#efe3c6', 8);
      var parts = [], n = 10;
      for (i = 0; i < n; i++) (function (i) { var p = new Model(), w = 80 / n; p.quad([0, 0, 50], [w, 0, 50], [w, 0, -50], [0, 0, -50], '#f3e8ce', 8); parts.push([p, function (t, o) { var k = o.turn; if (!(k > 0 && k < 1)) return null; var a = Math.PI * smooth(0, 1, k), bend = Math.sin(k * Math.PI) * 1.1, x = 0, y = 0.3, q = a + bend * 0.5; for (var j = 0; j < i; j++) { x += Math.cos(q) * w; y += Math.sin(q) * w; q -= bend / n * 1.6; } return chain(move(x, Math.max(y, 0.3), 0), rotZ(q)); }]); })(i);
      return { model: m, parts: parts };
    }
  };
  var LAND = [-6.2, -1.2, -4.6, -3.1, -2.2, -2.6, -0.4, -3.6, 2.2, -3.2, 3.6, -1.9, 5.9, -1.6, 6.3, 0.6, 4.7, 1.4, 4.2, 3.1, 1.6, 2.6, 0.2, 3.7, -2.4, 3.1, -3.4, 1.7, -5.4, 1.5];
  var SITES = [['tower', 0, 0.1, bellTower, 0.72], ['lighthouse', 5.5, -0.7, lighthouse, 1.15], ['observatory', -0.7, -2.3, function (m) { m.push(move(0, 4, 0)); observatory(m); m.dome(0, 13, 0, 10.8, 20, '#7eaa9c', 4); m.pop(); }, 1],
    ['bridge', 2.7, -1.5, function (m) { viaduct(m, -52.5, 52.5, function () { return -4; }); }, 0.62], ['harbour', -5, -0.4, customsHouse, 1.05], ['library', -1.9, 2, library, 0.72], ['fountain', 3, 1.7, function (m) { m.drum(0, 0, 0, 26, 26, 0.5, 24, '#b8a78f', 9); fountain(m); }, 0.95]];
  var DESK = { zen: '#120615', hor: '#6a2a3a', sun: [-0.45, 0.8, 0.4], sunC: '#ffdca8', power: 2, amb: '#c090a8', ground: '#5a3040', ambient: 0.5, fog: 0, clouds: 0 };
  function LAMPS() { return [[-34, 30, 10, 40, '#ffb060', 1.6]]; }
  function desktop(m, y) { y = y || 0; m.quad([-420, y, 300], [420, y, 300], [420, y, -420], [-420, y, -420], '#3d2a22', 7); }
  function prop(build, env, lights) { return function () { var m = new Model(); build(m); return { model: m, reach: 45, mid: [0, 8, 0], env: env, lights: lights, points: motes(110, [40, 30, 30], [1.4, 0.4, 0.8], 7, [0.10, 0.09, 0.08], 17) }; }; }
  function desk(build, parts, points) { return function () { var m = new Model(); desktop(m); build(m); return { model: m, reach: 36, parts: parts ? parts() : [], points: (points ? points() : []).concat(motes(70, [26, 22, 22], [0.5, 0.5, 0.5], 7, [0.24, 0.14, 0.06], 51)), lights: LAMPS, env: DESK }; }; }
  function loose(n, r) { var parts = []; for (var i = 0; i < n; i++) (function (i) { var p = new Model(); p.quad([-2.4, 0, 3.2], [0, 0.35, 3.2], [0, 0.35, -3.2], [-2.4, 0, -3.2], '#f0e4c8', 0); p.quad([0, 0.35, 3.2], [2.4, 0, 3.2], [2.4, 0, -3.2], [0, 0.35, -3.2], '#e6d8b6', 0); parts.push([p, function (t) { var a = hash(i) * 6.28 + t * (0.1 + hash(i + 3) * 0.14), q = r * (0.45 + hash(i + 6) * 0.55); return chain(move(Math.cos(a) * q, 8 + ((hash(i + 9) * 50 + t * 1.6) % 50), Math.sin(a) * q * 0.6 - 10), rotY(a * 2), rotX(t * 0.7 + i), rotZ(t * 0.5 + i * 2)); }, 0]); })(i); return parts; }

  /* ---------- the cameras: two shots to a landmark, and a third, closer, for the fast half ----------
     each: eye from, eye to, looking from, looking to, how wide */
  var SHOTS = {
    lighthouse: [[[96, 5, 92], [66, 13, 84], [0, 25, 0], [0, 27, 0], 40], [[-34, 60, 34], [-12, 54, 44], [0, 38, 0], [0, 39, 0], 42], [[24, 14, 46], [18, 20, 40], [0, 30, 0], [0, 32, 0], 50]],
    tower: [[[-22, 78, 158], [-6, 58, 112], [0, 34, 0], [0, 38, 0], 42], [[27, 9, 38], [30, 52, 32], [0, 36, 0], [0, 47, 0], 48], [[-16, 32, 34], [-10, 38, 28], [0, 38, 0], [0, 39, 0], 48]],
    observatory: [[[-120, 66, 118], [-74, 70, 98], [4, 50, 0], [2, 53, 0], 42], [[44, 50, 46], [26, 60, 50], [0, 56, 0], [0, 58, 0], 44], [[-34, 54, 40], [-28, 58, 38], [0, 55, 0], [0, 56, 0], 46]],
    bridge: [[[-88, 58, 124], [-46, 36, 98], [6, 16, 0], [4, 18, 0], 42], [[34, 5, 58], [14, 8, 46], [-6, 18, 0], [2, 21, 0], 50], [[-30, 34, 34], [-24, 33, 30], [10, 26, 0], [12, 26, 0], 48]],
    harbour: [[[-74, 34, 108], [-38, 20, 88], [0, 11, 0], [2, 11, 0], 42], [[48, 9, 48], [26, 13, 38], [-6, 10, -8], [-2, 12, -16], 46], [[16, 8, 18], [11, 10, 14], [1, 13, -22], [0, 14, -22], 50]],
    library: [[[0, 74, 168], [0, 34, 116], [0, 14, 0], [0, 18, 0], 40], [[-46, 6, 29], [-26, 9, 28], [0, 17, 0], [0, 23, -4], 52], [[26, 26, 44], [22, 32, 38], [0, 22, -6], [0, 24, -8], 48]],
    fountain: [[[-62, 46, 84], [-28, 30, 72], [0, 14, 0], [0, 15, 0], 44], [[24, 6, 34], [34, 15, 20], [0, 16, 0], [0, 21, 0], 54], [[-20, 12, 32], [-15, 16, 29], [0, 17, 0], [0, 19, 0], 50]]
  };
  /* each region: the shot that finds the landscape */
  var VISTAS = {
    coast: [[104, 13, 116], [82, 22, 52], [-4, 18, -90], [4, 18, -110], 48], islands: [[4, 5, 116], [-2, 13, 78], [0, 13, 0], [0, 12, -60], 52], valley: [[26, 34, 146], [4, 44, 92], [-14, 14, -60], [-8, 16, -110], 50],
    fields: [[34, 34, 156], [24, 42, 104], [-8, 4, -10], [-2, 6, -80], 50], lake: [[-22, 7, 112], [6, 12, 84], [0, 30, -100], [4, 34, -120], 52], terraces: [[86, 12, 116], [44, 24, 92], [-6, 20, -40], [-4, 24, -50], 46],
    capital: [[-128, 92, 232], [-60, 74, 168], [34, 14, -10], [44, 20, -40], 50]
  };
  /* the light over the republic at any hour, 0 to 24 */
  function daylight(h) {
    var up = Math.sin((h - 6) / 12 * Math.PI), d = smooth(-0.12, 0.4, up), low = smooth(-0.3, 0.05, up) * smooth(0.6, 0.1, up), a = (h - 12) / 12 * Math.PI;
    function c(night, day, edge) { night = hex(night); day = hex(day); edge = hex(edge); return night.map(function (v, i) { return mix(mix(v, day[i], d), edge[i], low * 0.75); }); }
    return { zen: c('#060b26', '#2f6fc4', '#3a4a90'), hor: c('#27366a', '#d5e3ee', '#f0986a'), sun: up > -0.08 ? [Math.sin(a) * 0.9, Math.max(0.1, up * 0.8), 0.4] : [-0.4, 0.6, 0.5], sunC: c('#8fa8e8', '#fff2d8', '#ff9a58'), power: mix(0.8, 2.9, Math.max(d, low * 0.6)), amb: c('#5468b8', '#9dbbe6', '#8f88c8'), ambient: mix(0.5, 0.8, d), lit: mix(0.85, 0.05, d), stars: 1 - smooth(-0.3, 0.1, up), water: c('#081a3c', '#1c7490', '#2a4a78') };
  }

  /* ---------- shaders ---------- */
  var HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  var ENV = 'uniform vec3 uZen,uHor,uSun,uSunC,uAmb,uEye;uniform float uT,uPaper,uMist;' +
    'float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}' +
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}' +
    'float fb(vec2 p){return n2(p)*.5+n2(p*2.1+7.)*.26+n2(p*4.3)*.15+n2(p*8.7+3.)*.09;}' +
    'vec3 sky(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*5.));float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,8.)*.1+pow(s,90.)*.3);}' +
    'vec3 tone(vec3 c){c*=1.05;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}';
  var PLANT = 'layout(location=5)in vec4 aI;layout(location=6)in vec4 aJ;vec3 spin(vec3 p){float c=cos(aJ.x),s=sin(aJ.x);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}vec3 plant(vec3 p){return spin(p*aI.w)+aI.xyz;}';
  var POP = 'uniform float uPop;vec3 lift(vec3 p){if(uPop<.999&&p.y>0.){float k=clamp(uPop*1.5-.5*length(p.xz)/90.,0.,1.);float a=(1.-k)*1.5708;p.z-=p.y*sin(a);p.y=p.y*cos(a)+.05;}return p;}';
  var VS = HEAD + 'layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in float aM;layout(location=4)in vec2 aU;uniform mat4 uVP,uM,uSh;' + PLANT + POP +
    'out vec3 vP,vN,vC,vL;out vec2 vU;out vec4 vS;flat out float vM;void main(){vec3 q=plant(aP);vec4 w=uM*vec4(q,1.);w.xyz=lift(w.xyz);vP=w.xyz;vL=q;vN=mat3(uM)*spin(aN);vC=max(aC*(1.+aJ.yzw),0.);vM=aM;vU=aU;vS=uSh*w;gl_Position=uVP*w;}';
  var VSD = HEAD + 'layout(location=0)in vec3 aP;layout(location=3)in float aM;flat out float vM;uniform mat4 uVP,uM;' + PLANT + POP + 'void main(){vM=aM;vec4 w=uM*vec4(plant(aP),1.);w.xyz=lift(w.xyz);gl_Position=uVP*w;}';
  var FSD = HEAD + 'flat in float vM;void main(){if(abs(vM-6.)<.5)discard;}';      // the sea bed counts, not the surface
  var FS = HEAD + ENV + 'in vec3 vP,vN,vC,vL;in vec2 vU;in vec4 vS;flat in float vM;out vec4 o;' +
    'uniform highp sampler2DShadow uShT;uniform highp sampler2D uDep;uniform sampler2D uRef;uniform vec2 uRes,uLens;uniform float uAO,uMir,uLit,uFog,uWave,uShOn;uniform vec3 uWat,uGl;uniform vec4 uLp[4];uniform vec3 uLc[4];' +
    'float lin(float z){return ' + (2 * NEAR * FAR).toFixed(1) + '/(' + (FAR + NEAR).toFixed(1) + '-(2.*z-1.)*' + (FAR - NEAR).toFixed(1) + ');}' +
    'float shade(vec3 n){if(uShOn<.5)return 1.;vec3 p=vS.xyz/vS.w*.5+.5;if(any(lessThan(p,vec3(.001)))||any(greaterThan(p,vec3(.999))))return 1.;p.z-=.0012+.003*(1.-abs(dot(n,uSun)));float s=0.;for(int i=0;i<9;i++)s+=texture(uShT,p+vec3(vec2(i%3-1,i/3-1)*' + (1.1 / 2048).toFixed(6) + ',0.));return s/9.;}' +
    'float occ(){if(uAO<.5)return 1.;vec2 uv=gl_FragCoord.xy/uRes;float d=lin(gl_FragCoord.z),r=clamp(3.2/(d*uLens.y),.004,.07),a=h1(gl_FragCoord.xy)*6.28,s=0.;for(int i=0;i<9;i++){a+=2.4;float q=r*(float(i)+.7)/9.;float e=lin(texture(uDep,uv+vec2(cos(a)*uRes.y/uRes.x,sin(a))*q).r);float g=d-e;s+=step(.012*d*.25+.05,g)*(1.-smoothstep(2.5,9.,g));}return 1.-s/9.*.85;}' +
    'void main(){if(uMir>.5&&(vP.y<-.05||abs(vM-6.)<.5))discard;vec3 V=uEye-vP;float D=length(V);V/=D;vec3 N=normalize(vN);if(vM<10.5&&dot(N,V)<0.)N=-N;vec3 c=vC,em=vec3(0.);float gl=0.,sp=0.,m=vM;int k=int(m+.5);bool cut=false;' +
    // water
    'if(k==6){if(uPaper>.5){float w=sin(vP.x*.22+uT*.5)*1.1+vP.z*.42;c=mix(vec3(.05,.17,.3),vec3(.1,.3,.44),step(.5,fract(w*.5)));k=0;cut=true;}else{' +
    'vec2 q=vP.xz*.16;float t=uT*.5,e=.14,a0=fb(q+vec2(t*.5,t*.3))+fb(q*1.9-vec2(t*.4,t*.2))*.5,ax=fb(q+vec2(e,0)+vec2(t*.5,t*.3))+fb((q+vec2(e,0))*1.9-vec2(t*.4,t*.2))*.5,az=fb(q+vec2(0,e)+vec2(t*.5,t*.3))+fb((q+vec2(0,e))*1.9-vec2(t*.4,t*.2))*.5;' +
    'float fl=uWave/(1.+D*.007);vec3 n=normalize(vec3((a0-ax)*fl*1.8,1.,(a0-az)*fl*1.8));float fr=.03+.97*pow(1.-max(dot(n,V),0.),5.);fr=min(uWave<.25?max(fr,.42):fr,.88);vec2 ru=gl_FragCoord.xy/uRes+n.xz*vec2(.16,.22);vec3 r=texture(uRef,clamp(ru,.002,.998)).rgb;r=pow(r,vec3(2.2))*1.1;' +
    'float sh=shade(vec3(0,1,0));vec3 H=normalize(uSun+V);float s=pow(max(dot(n,H),0.),260.)*3.*sh;float vd=lin(gl_FragCoord.z),dv=max(lin(texture(uDep,gl_FragCoord.xy/uRes).r)-vd,0.)*V.y*D/vd,sw=exp(-dv*.2)*smoothstep(uWave>.25?5.5:40.,1.2,dv);vec3 li=uAmb+uSunC*max(uSun.y,.05)*.5;c=mix(mix(uWat,uWat*1.5+vec3(.05,.17,.15),sw*.8)*(.45+.55*sh)*li,r,fr*(1.-sw*.35))+uSunC*s*.5;if(uWave>.25){float fz=fb(q*3.2+vec2(t*.4,-t*.3)),fo=smoothstep(1.5,.1,dv+(fz-.5)*3.2)+smoothstep(.72,1.,sin(dv*2.1+uT*1.3+fz*5.))*smoothstep(4.5,.6,dv)*.45;c=mix(c,(uAmb*.8+uSunC*.32*(.4+.6*sh)),clamp(fo,0.,1.)*.8*smoothstep(600.,200.,D));}for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vP;float d2=dot(l,l),R=uLp[i].w;c+=uLc[i]*.05*exp(-d2/(R*R));}' +
    'float f=1.-exp(-pow(D*uFog,1.6));f=1.-(1.-f)*(1.-uMist*(1.-exp(-D*.005)));c=mix(c,sky(vec3(-V.x,.02,-V.z)),f);o=vec4(tone(c),min(s*.3,.6));return;}}' +
    // surfaces
    'if(k==1){em=c*1.7;gl=1.;}' +
    'else if(k==2){vec2 g=floor(vU),f=fract(vU);float fw=max(fwidth(vU.x),fwidth(vU.y)),w=smoothstep(.2,.2+fw,f.x)*smoothstep(.8,.8-fw,f.x)*smoothstep(.2,.2+fw,f.y)*smoothstep(.78,.78-fw,f.y);w=mix(w,.34,smoothstep(.5,1.4,fw));float r=h1(g+.5),on=step(r,uLit);c*=1.-.16*step(.93,f.y);c=mix(c,vec3(.03,.045,.07),w*.86);sp=w*.6;vec3 wc=mix(vec3(1.,.6,.22),vec3(.55,.8,1.),step(.86,h1(g+9.)));em=wc*w*on*(.45+.75*h1(g+3.))*min(uLit*3.,1.);gl=w*on*.5*min(uLit*2.,1.);}' +
    'else if(k==3){float q=fb(vL.xz*.9);c*=.78+.44*q;}' +
    'else if(k==4||k==10){sp=1.;}' +
    'else if(k==5){vec3 an=abs(N);vec2 q=an.y>.6?vL.xz:vec2(an.x>an.z?vL.z:vL.x,vL.y);q*=vec2(.55,1.05);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q);float fw=fwidth(q.y)*1.2;float j=max(step(f.y,.07),step(f.x,.045));c*=(.88+.22*h1(vec2(floor(q.x),row)))*(1.-.3*j*smoothstep(.6,.15,fw));}' +
    'else if(k==7){float q=fb(vec2(vL.x*.035,vL.z*.5));c*=.55+.9*q;c*=1.-.5*step(.985,fract(vL.z*.045));sp=.35;}' +
    'else if(k==8){vec2 q=vec2(vL.x,vL.z*.5);float x=abs(vL.x);float row=floor(q.y),wd=step(.17,h1(vec2(floor(x*.62+row*3.7),row)));float t=step(.36,fract(q.y))*step(fract(q.y),.62)*wd*step(7.,x)*step(x,75.)*step(abs(vL.z),47.);c=mix(c,vec3(.16,.09,.12),t*.42);}' +
    'else if(k==9){vec2 q=vL.xz*.38;float rr=length(vL.xz),an=atan(vL.z,vL.x);vec2 f=vec2(rr*.3,an*floor(rr*.3+1.)*1.9);vec2 z=fract(f);c*=(.86+.24*h1(floor(f)))*(1.-.28*max(step(z.x,.06),step(z.y,.06))*smoothstep(260.,60.,D));}' +
    // open country: grass, bare rock where it is steep, sand by the water, snow on the heights
    'else if(k==11){vec2 q=vL.xz*vU.y;float a=fb(q*.09),b=fb(q*.55+3.);if(D<420.){float e=.35;vec2 g=vec2(fb((q+vec2(e,0))*.55+3.),fb((q+vec2(0,e))*.55+3.))-b;N=normalize(N-vec3(g.x,0.,g.y)*1.5*smoothstep(420.,60.,D));}float st=normalize(vN).y,yy=vP.y*vU.y;float rk=smoothstep(.84,.7,st+(a-.5)*.3+(b-.5)*.16);' +
      'vec3 g=c*(.6+.8*b)*mix(vec3(1.12,1.,.72),vec3(.82,1.02,.92),a);float la=fb(vec2(yy*.5+a*3.,a*4.));vec3 ro=mix(vec3(.13,.115,.105),vec3(.36,.31,.26),la*.75+b*.4);c=mix(g,ro,rk);c=mix(c,vec3(.52,.42,.27)*(.75+.5*b),smoothstep(2.4,.9,yy+(b-.5)*2.)*(1.-rk*.6));c*=mix(.5,1.,smoothstep(-.2,.7,yy));float sn=smoothstep(0.,7.,yy-vU.x+(a-.5)*26.)*smoothstep(.42,.62,st+(b-.5)*.2);c=mix(c,vec3(.86,.9,.97),sn);sp=sn*.12;}' +
    'else if(k==12){float q=n2(vP.xz*2.6+vP.y*3.1),w=n2(vP.xy*1.3+vP.z);if(D<260.&&uPaper<.5&&dot(N,V)<.42-(1.-q)*.5+.0)discard;if(dot(N,V)<0.)N=-N;c*=.62+.5*q+.35*w;c*=.72+.5*clamp(N.y,-.4,1.);}' +
    'else if(k==13){vec2 p=vL.xz*.0125+(vec2(fb(vL.xz*.006),fb(vL.zx*.006+9.))-.5)*1.3;vec2 id=floor(p),z=fract(p);float h=h1(id+4.),an=h*3.1;vec3 a=h<.24?vec3(.56,.38,.10):h<.42?vec3(.27,.13,.42):h<.62?vec3(.17,.27,.06):h<.8?vec3(.34,.36,.08):vec3(.46,.30,.14);float ro=dot(vL.xz,vec2(cos(an),sin(an)))*2.1,fw=fwidth(ro);c=a*(1.-.42*smoothstep(-.2,.5,sin(ro))*smoothstep(2.6,.7,fw))*(.72+.56*fb(vL.xz*.35));float ed=min(min(z.x,1.-z.x),min(z.y,1.-z.y));c=mix(vec3(.07,.12,.035)*(.7+.6*h1(floor(vL.xz))),c,smoothstep(.012,.03,ed));}' +
    // printed paper
    'if(uPaper>.5&&k!=7&&k!=8&&k!=10&&!cut){float l=dot(c,vec3(.3,.6,.1));vec3 cream=vec3(.80,.70,.53);c=mix(cream*(.55+.75*sqrt(l)),c*1.2,k==1?1.:k==4?.85:.66);if(k!=1&&k!=4){vec3 an=abs(N);vec2 q=an.y>.8?vL.xz:vec2(an.x>an.z?vL.z:vL.x,vL.y);float row=floor(q.y*1.15),wd=step(.25,h1(vec2(floor(q.x*.75+row*2.3),row)));c=mix(c,vec3(.13,.07,.1),.24*wd*step(.4,fract(q.y*1.15))*step(fract(q.y*1.15),.66)*smoothstep(330.,90.,D));}c*=.95+.1*h1(floor(vL.xz*9.+vL.y*7.));sp*=.15;}' +
    'float ndl=k==12?max(dot(N,uSun)*.75+.25,0.):max(dot(N,uSun),0.),sh=ndl>0.?shade(N):0.,ao=occ();vec3 amb=mix(uGl,uAmb,N.y*.5+.5)*ao;vec3 L=amb+uSunC*ndl*sh;for(int i=0;i<4;i++){vec3 l=uLp[i].xyz-vP;float d2=dot(l,l),R=uLp[i].w;L+=uLc[i]*(max(dot(N,normalize(l)),0.)*.8+.2)/(1.+d2/(R*R)*6.)*mix(ao,1.,.4);}' +
    'c*=L;if(sp>0.){vec3 r=reflect(-V,N),H=normalize(uSun+V);float fr=.08+.6*pow(1.-max(dot(N,V),0.),4.);c+=sp*(sky(vec3(r.x,abs(r.y),r.z))*fr+uSunC*pow(max(dot(N,H),0.),50.)*sh*.8);}' +
    'if(k<11)c+=vC*uSunC*pow(1.-max(dot(N,V),0.),3.)*.12*sh;if(k==12)c+=vC*uSunC*pow(max(dot(-V,uSun),0.),5.)*.6*(.35+.65*sh);c+=em;float f=uFog>0.?(1.-exp(-pow(D*uFog,1.6)))*exp(-max(vP.y,0.)*.004):0.;f=1.-(1.-f)*(1.-uMist*exp(-max(vP.y,0.)*.07)*(1.-exp(-D*.005)));c=mix(c,sky(vec3(-V.x,max(-V.y,.02),-V.z)),f);o=vec4(tone(c),gl*(1.-f));}';
  var VSQ = HEAD + 'out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,.99999,1.);}';
  var FSS = HEAD + ENV + 'in vec2 v;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uLens;uniform float uStar,uCloud;void main(){vec2 q=v*2.-1.;vec3 d=normalize(uF+uR*q.x*uLens.x+uU*q.y*uLens.y);vec3 c=sky(d);float g=0.;' +
    'if(uPaper>.5){c=mix(uHor,uZen,smoothstep(0.,1.1,length(q-vec2(-.25,.1))));o=vec4(tone(c),0.);return;}' +
    'float s=dot(d,uSun);vec3 disc=uSunC*smoothstep(.99935,.9995,s)*2.5;c+=disc;g+=smoothstep(.9993,.9996,s)*.8+pow(max(s,0.),50.)*.3;' +
    'if(uStar>0.&&d.y>0.){vec2 p=vec2(atan(d.z,d.x)*60.,asin(d.y)*60.);vec2 i=floor(p);float r=h1(i);vec2 f=fract(p)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.7;c+=uStar*step(.8,r)*smoothstep(.09,.0,length(f))*(.4+r*.6)*(.75+.25*sin(uT*3.+r*90.))*smoothstep(0.,.25,d.y);}' +
    'if(uCloud>0.&&d.y>.0){vec2 p=d.xz/(d.y+.13)*.95+vec2(uT*.014,uT*.007);vec2 wp=vec2(fb(p*2.3),fb(p*2.3+5.))-.5;float w=fb(p+wp*.5)*.8+fb(p*4.+wp)*.2,b=fb(p+wp*.5+uSun.xz*.2)*.8+fb(p*4.+wp+uSun.xz*.2)*.2;float a=smoothstep(.98-uCloud*.6,1.02-uCloud*.38,w)*smoothstep(0.,.14,d.y);float ed=1.-smoothstep(.0,.9,a);vec3 lit=uAmb*.62+uHor*.42+uSunC*(.12+clamp((w-b)*2.6,0.,.62)+ed*pow(max(s,0.),6.)*.9);float hi=smoothstep(.5,.85,fb(vec2(p.x*.5+p.y*.3,p.y*2.6)+7.))*.3*smoothstep(.04,.3,d.y);c=mix(c,uHor*.6+uSunC*.22,hi);c=mix(c,lit,a*.92);g*=1.-a*.9;}o=vec4(tone(c),g);}';
  var FSB = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uTex;uniform vec2 uDir;void main(){vec4 s=vec4(0.);s+=texture(uTex,v)*.2;for(int i=1;i<6;i++){float w=.16*(1.-float(i)*.145)/.98;s+=(texture(uTex,v+uDir*(float(i)*1.6-.5))+texture(uTex,v-uDir*(float(i)*1.6-.5)))*w*.82;}o=s;}';
  var FSH = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uTex;uniform float uGlow;void main(){vec4 c=texture(uTex,v);o=uGlow>.5?vec4(c.rgb*c.a,1.):vec4(c.rgb,1.);}';
  var FSC = HEAD + 'in vec2 v;out vec4 o;uniform sampler2D uTex,uBl,uSoft;uniform highp sampler2D uDep;uniform float uFocus,uDof,uGlow;uniform vec3 uRay;float lin(float z){return ' + (2 * NEAR * FAR).toFixed(1) + '/(' + (FAR + NEAR).toFixed(1) + '-(2.*z-1.)*' + (FAR - NEAR).toFixed(1) + ');}' +
    'void main(){vec3 c=texture(uTex,v).rgb;if(uDof>0.){float d=lin(texture(uDep,v).r),k=clamp((abs(d-uFocus)/uFocus-.1)*uDof,0.,1.);c=mix(c,texture(uSoft,v).rgb,k);}c+=texture(uBl,v).rgb*uGlow;if(uRay.z>0.){vec2 st=(uRay.xy-v)/18.,p=v+st*fract(sin(dot(v,vec2(12.9,78.2)))*43758.5);vec3 r=vec3(0.);float w=1.;for(int i=0;i<18;i++){r+=texture(uBl,clamp(p,0.,1.)).rgb*w;p+=st;w*=.95;}c+=r/18.*uRay.z*1.5;}vec2 q=v-.5;c*=1.-dot(q,q)*.55;c=mix(c,c*c*(3.-2.*c),.28);o=vec4(c,1.);}';
  // spray, embers, snow and halos: points that fly and fall by the formula below
  var VSP = HEAD + 'layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;layout(location=2)in vec4 aC;uniform mat4 uVP;uniform vec3 uEye;uniform vec2 uRes,uLens;uniform float uT,uPop,uMir;out vec4 v;void main(){float life=aB.w,tau=life>0.?fract(aA.w+uT/life)*life:0.;vec3 p=aA.xyz+aB.xyz*tau+vec3(0.,aC.w*.5*tau*tau,0.);float a=life>0.?smoothstep(0.,.12,tau/life)*smoothstep(1.,.7,tau/life):1.;gl_Position=uVP*vec4(p,1.);float s=life>0.?.25:aA.w;s*=aC.w<-.5?1.+tau*.5:1.;gl_PointSize=clamp(s*uRes.y/(gl_Position.w*uLens.y),1.,900.);v=vec4(aC.rgb,a*uPop*(uMir>.5&&p.y<0.?0.:1.));}';
  var FSP = HEAD + 'in vec4 v;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-r,0.),1.7)*v.a;o=vec4(v.rgb*a,a*.25);}';
  var FSG = HEAD + 'in vec3 vP,vN,vC,vL;in vec2 vU;in vec4 vS;flat in float vM;uniform vec3 uEye;out vec4 o;void main(){vec3 V=normalize(uEye-vP);float a=pow(abs(dot(normalize(vN),V)),1.6);o=vec4(vC*a,0.);}';

  /* ---------- the machine ---------- */
  var gl = null, canvas = null, dead = false, progs = {}, models = {}, targets = {}, shadow = null, shSize = 2048, scale = 1, late = 0, tired = 0, lastAt = 0, slow = 0, vaoQ = null;
  function program(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o); gl.attachShader(p, o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('titles: ' + gl.getShaderInfoLog(o));
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('titles: ' + gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (var i = 0; i < n; i++) { var a = gl.getActiveUniform(p, i), name = a.name.replace('[0]', ''); u[name] = [gl.getUniformLocation(p, a.name), a.type, a.size]; }
    return { p: p, u: u };
  }
  var unitOf = { uShT: 0, uDep: 1, uRef: 2, uTex: 3, uBl: 4, uSoft: 5 };
  function set(pr, vals) {
    for (var k in vals) {
      var u = pr.u[k], v = vals[k];
      if (!u) continue;
      if (u[1] === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u[0], false, v);
      else if (u[1] === gl.FLOAT) gl.uniform1f(u[0], v);
      else if (u[1] === gl.FLOAT_VEC2) gl.uniform2fv(u[0], v);
      else if (u[1] === gl.FLOAT_VEC3) gl.uniform3fv(u[0], v);
      else if (u[1] === gl.FLOAT_VEC4) gl.uniform4fv(u[0], v);
    }
  }
  function use(name) { var pr = progs[name]; gl.useProgram(pr.p); for (var k in unitOf) if (pr.u[k]) gl.uniform1i(pr.u[k][0], unitOf[k]); return pr; }
  function bind(slot, tex) { gl.activeTexture(gl.TEXTURE0 + unitOf[slot]); gl.bindTexture(gl.TEXTURE_2D, tex); }
  function texture(w, h, depth, compare) {
    var t = gl.createTexture(), f = depth && !compare ? gl.NEAREST : gl.LINEAR;
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
    if (depth) gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (compare) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    return t;
  }
  function target(w, h, kind) {                      // kind: 'depth', 'colour', 'both'
    var o = { w: w, h: h, f: gl.createFramebuffer() };
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
    if (kind === 'colour' || kind === 'both') { o.c = texture(w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.c, 0); }
    if (kind !== 'colour') { o.d = texture(w, h, true, kind === 'shadow'); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.d, 0); }
    if (!o.c) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    return o;
  }
  function drop(o) { if (!o) return; if (o.c) gl.deleteTexture(o.c); if (o.d) gl.deleteTexture(o.d); (o.rb || []).forEach(function (r) { gl.deleteRenderbuffer(r); }); gl.deleteFramebuffer(o.f); }
  function sizeTo(w, h) {
    if (targets.w === w && targets.h === h) return;
    ['depth', 'mirror', 'flat', 'msaa', 'b1', 'b2', 's1', 's2'].forEach(function (k) { drop(targets[k]); });
    canvas.width = w; canvas.height = h;
    var h2 = [Math.max(2, w >> 1), Math.max(2, h >> 1)], q = [Math.max(2, w >> 2), Math.max(2, h >> 2)], m = { f: gl.createFramebuffer(), rb: [gl.createRenderbuffer(), gl.createRenderbuffer()] };
    targets = { w: w, h: h, depth: target(w, h, 'depth'), mirror: target(h2[0], h2[1], 'both'), flat: target(w, h, 'colour'), b1: target(q[0], q[1], 'colour'), b2: target(q[0], q[1], 'colour'), s1: target(h2[0], h2[1], 'colour'), s2: target(h2[0], h2[1], 'colour'), msaa: m };
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.f);
    var n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(function (a, i) { gl.bindRenderbuffer(gl.RENDERBUFFER, m.rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, a[0], w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a[1], gl.RENDERBUFFER, m.rb[i]); });
  }
  function upload(model) {
    var v = new Float32Array(model.v), a = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [3, 6], [1, 9], [2, 10]].forEach(function (s, i) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s[0], gl.FLOAT, false, STRIDE * 4, s[1] * 4); });
    gl.bindVertexArray(null);
    return { a: a, n: v.length / STRIDE };
  }
  function uploadTrees(trees, view, shots) {
    if (shots) trees = trees.filter(function (t) { return shots.every(function (s) { for (var k = 0; k < 1.1; k += 0.25) if (Math.hypot(t[1] - mix(s[0][0], s[1][0], k), t[3] - mix(s[0][2], s[1][2], k)) < 9) return false; return true; }); });
    if (shots) trees.forEach(function (t) { if (shots.every(function (s) { return Math.hypot(t[1] - s[0][0], t[3] - s[0][2]) > 70 && Math.hypot(t[1] - s[1][0], t[3] - s[1][2]) > 70; })) t[0] += 3; });
    if (view) {
      var a = view[0], b = view[1], dir = unit([b[0] - a[0] + (view[3][0] - b[0]) * 0.4, 0, b[2] - a[2] + (view[3][2] - b[2]) * 0.4]);
      trees = trees.filter(function (t) {
        var vx = b[0] - a[0], vz = b[2] - a[2], k = clamp(((t[1] - a[0]) * vx + (t[3] - a[2]) * vz) / (vx * vx + vz * vz), 0, 1), dx = t[1] - a[0] - vx * k, dz = t[3] - a[2] - vz * k, d = Math.hypot(dx, dz);
        if (d > 70) t[0] += 3;
        return d > 15 && dx * dir[0] + dz * dir[2] > -45;
      });
    }
    return TREES.map(function (build, kind) {
      var list = []; trees.forEach(function (t) { if (t[0] === kind) list.push(t[1], t[2], t[3], t[4], t[5], t[6], t[7], t[8]); });
      if (!list.length) return null;
      var m = new Model(); build(m);
      var g = upload(m), b = gl.createBuffer(); g.many = list.length / 8;
      gl.bindVertexArray(g.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
      for (var i = 0; i < 2; i++) { gl.enableVertexAttribArray(5 + i); gl.vertexAttribPointer(5 + i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(5 + i, 1); }
      gl.bindVertexArray(null);
      return g;
    }).filter(Boolean);
  }
  function uploadPoints(list) {
    var a = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); }
    gl.bindVertexArray(null);
    return { a: a, n: list.length / 12 };
  }
  function start() {
    if (gl || dead) return !!gl;
    try {
      canvas = document.createElement('canvas');
      gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
      if (!gl) { dead = true; return false; }
      progs = { main: program(VS, FS), depth: program(VSD, FSD), sky: program(VSQ, FSS), blur: program(VSQ, FSB), half: program(VSQ, FSH), post: program(VSQ, FSC), points: program(VSP, FSP), glow: program(VS, FSG) };
      shSize = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); shadow = target(shSize, shSize, 'shadow'); vaoQ = gl.createVertexArray(); models = {}; targets = {};
    } catch (e) { dead = true; gl = null; if (window.console) console.warn(e.message); return false; }
    return true;
  }
  function stop() {                                  // between the titles nothing is kept: a phone has other uses for the memory
    if (!gl) return;
    var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    gl = null; canvas = null; models = {}; targets = {}; progs = {};
  }
  function scene(name, paper) {
    var key = name + (paper ? '*' : '');
    if (models[key]) return models[key];
    var s = SCENES[name](paper);
    s.parts = (s.parts || []).map(function (p) { return { g: upload(p[0]), at: p[1], pop: p[2] }; });
    s.woods = uploadTrees(s.model.trees, VISTAS[name], !paper && SHOTS[name]); s.main = upload(s.model); s.model = null;
    if (s.points) s.points = uploadPoints(s.points);
    if (s.beam) s.beam = { g: upload(s.beam[0]), at: s.beam[1] };
    return (models[key] = s);
  }

  /* one picture. o: name, paper, t (seconds, for things that move), eye, at, fov (degrees, for a wide picture), pop (0 flat to 1 standing), env (changes to the light), dof */
  function draw(o, w, h) {
    if (gl && gl.isContextLost()) { gl = null; models = {}; targets = {}; }
    if (!start()) return null;
    var now = performance.now(), gap = now - lastAt; lastAt = now;      // a device that cannot keep up gets a smaller picture
    if (gap < 3000 && !api.steady) {
      late = gap > 150 ? late + 1 : 0;                                   // one late picture is a hiccup; several in a row are not
      var share = late > 1 ? 0.25 : 0.05; slow = slow * (1 - share) + Math.min(gap, 250) * share;
      if (slow > 52 && scale > 0.45) { scale *= late > 1 ? 0.6 : 0.8; slow = 34; }
      else if (slow > 130) { dead = true; tired++; stop(); return null; }        // still far too slow: the plain backdrop, so that the page stays usable
    }
    sizeTo(Math.max(16, Math.round(w * scale)), Math.max(16, Math.round(h * scale)));
    w = targets.w; h = targets.h;
    var paper = !!o.paper, s = scene(o.name, paper), t = o.t || 0, e = {}, k, base = paper ? PAPER_LIGHT : {};
    [DAY, s.env || {}, base, o.env || {}].forEach(function (x) { for (k in x) e[k] = x[k]; });
    if (paper && s.paperEnv) for (k in s.paperEnv) e[k] = s.paperEnv[k];
    var asp = w / h, tv = Math.tan((o.fov || 40) * Math.PI / 360) * clamp(1.6 / asp, 1, 1.9), lensV = [tv * asp, tv], V = view(o.eye, o.at), P = lens(tv, asp), VP = mul(P, V.m);
    var sun = unit(e.sun), R = s.reach || 90, mid = s.mid || [0, 0, 0], SV = view([mid[0] + sun[0] * 200, mid[1] + sun[1] * 200, mid[2] + sun[2] * 200], mid), SP = flatLens(R, 420); SP[14] = 0; SP[10] = -1 / 210; SP[14] = -1;
    var sh = mul(SP, SV.m), pop = o.pop === undefined ? 1 : o.pop, lights = (s.lights ? s.lights(t, e) : []), lp = new Float32Array(16), lc = new Float32Array(12);
    lights.slice(0, 4).forEach(function (l, i) { lp.set(l.slice(0, 4), i * 4); lc.set(hex(l[4]).map(function (c) { return c * l[5]; }), i * 3); });
    var env = { uZen: hex(e.zen), uHor: hex(e.hor), uSun: sun, uSunC: hex(e.sunC).map(function (c) { return c * e.power; }), uAmb: hex(e.amb).map(function (c) { return c * e.ambient; }), uGl: hex(e.ground).map(function (c) { return c * e.ambient; }), uEye: o.eye, uT: t, uPaper: paper ? 1 : 0, uLit: e.lit, uFog: e.fog, uWave: e.wave, uMist: e.mist, uWat: hex(e.water), uLp: lp, uLc: lc, uSh: sh, uLens: lensV, uStar: e.stars, uCloud: e.clouds, uShOn: 1 };
    var list = [[s.main, ID, 1]].concat(s.woods.map(function (w) { return [w, ID, 1]; }), s.parts.map(function (p) { return [p.g, p.at(t, o), p.pop === undefined ? 1 : p.pop]; }));
    if (paper) { var b = scene('book'); list.push([b.main, ID, 0]); b.parts.forEach(function (p) { list.push([p.g, p.at(t, o), 0]); }); }
    function solids(pr, vp) {
      set(pr, { uVP: vp });
      list.forEach(function (l) { if (!l[1]) return; set(pr, { uM: l[1], uPop: l[2] ? pop : 1 }); gl.bindVertexArray(l[0].a); if (l[0].many) gl.drawArraysInstanced(gl.TRIANGLES, 0, l[0].n, l[0].many); else gl.drawArrays(gl.TRIANGLES, 0, l[0].n); });
    }
    function full(f, tw, th) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, tw, th); }
    function quad() { gl.bindVertexArray(vaoQ); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.vertexAttrib4f(5, 0, 0, 0, 1); gl.vertexAttrib4f(6, 0, 0, 0, 0);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL);
    for (var i = 0; i < 6; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
    // what the sun sees
    var pr = use('depth');
    full(shadow.f, shSize, shSize); gl.clear(gl.DEPTH_BUFFER_BIT); solids(pr, sh);
    // how far away everything is
    full(targets.depth.f, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); solids(pr, VP);
    bind('uShT', shadow.d);
    function world(vp, eye, u, mirror, tw, th) {
      pr = use('sky'); set(pr, env); set(pr, { uR: V.r, uU: u, uF: mirror ? [V.f[0], -V.f[1], V.f[2]] : V.f, uEye: eye, uR2: 0 });
      if (mirror) set(pr, { uR: [V.r[0], -V.r[1], V.r[2]] });
      gl.depthMask(false); quad(); gl.depthMask(true);
      pr = use('main'); set(pr, env); set(pr, { uEye: eye, uRes: [tw, th], uMir: mirror ? 1 : 0, uAO: mirror ? 0 : 1 }); solids(pr, vp);
      if (!s.points && !s.beam) return;
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      if (s.beam) { pr = use('glow'); set(pr, { uVP: vp, uEye: eye, uM: s.beam.at(t, e), uPop: 1, uSh: sh }); if (s.beam.at(t, e)) { gl.bindVertexArray(s.beam.g.a); gl.drawArrays(gl.TRIANGLES, 0, s.beam.g.n); } }
      if (s.points) { pr = use('points'); set(pr, { uVP: vp, uEye: eye, uRes: [tw, th], uLens: lensV, uT: t, uPop: pop > 0.95 ? 1 : 0, uMir: mirror ? 1 : 0 }); gl.bindVertexArray(s.points.a); gl.drawArrays(gl.POINTS, 0, s.points.n); }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (s.water && !paper) {
      var F = size(1, -1, 1); full(targets.mirror.f, targets.mirror.w, targets.mirror.h); gl.clear(gl.DEPTH_BUFFER_BIT);
      world(chain(P, V.m, F), [o.eye[0], -o.eye[1], o.eye[2]], [V.u[0], -V.u[1], V.u[2]], true, targets.mirror.w, targets.mirror.h);
      bind('uRef', targets.mirror.c);
    }
    bind('uDep', targets.depth.d);
    full(targets.msaa.f, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); world(VP, o.eye, V.u, false, w, h);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, targets.msaa.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, targets.flat.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    // glow, soft focus and the final grade
    gl.disable(gl.DEPTH_TEST);
    function soften(a, b, glow, spread) {
      full(a.f, a.w, a.h); bind('uTex', targets.flat.c); pr = use('half'); set(pr, { uGlow: glow }); quad();
      pr = use('blur');
      for (var n = 0; n < 2; n++) { full(b.f, b.w, b.h); bind('uTex', a.c); set(pr, { uDir: [spread * (n + 1) / a.w, 0] }); quad(); full(a.f, a.w, a.h); bind('uTex', b.c); set(pr, { uDir: [0, spread * (n + 1) / a.h] }); quad(); }
    }
    soften(targets.b1, targets.b2, 1, 1.1);
    var dof = o.dof === undefined ? (paper ? 1.5 : 0) : o.dof;
    if (dof) soften(targets.s1, targets.s2, 0, 0.55);
    full(null, w, h); bind('uTex', targets.flat.c); bind('uBl', targets.b1.c); bind('uSoft', targets.s1.c);
    var toSun = dot(sun, V.f), ray = [0.5 + dot(sun, V.r) / Math.max(0.01, toSun) / lensV[0] / 2, 0.5 + dot(sun, V.u) / Math.max(0.01, toSun) / lensV[1] / 2, paper ? 0 : e.rays * smooth(0.45, 0.85, toSun)];
    pr = use('post'); set(pr, { uRay: ray, uFocus: Math.sqrt(dot(sub(o.eye, o.at), sub(o.eye, o.at))), uDof: dof, uGlow: paper ? 0.45 : 0.8 }); quad();
    gl.bindVertexArray(null);
    return canvas;
  }

  /* builds one thing that has not been built yet; called in quiet moments so that no cut has to wait for its scene */
  function prepare(names, paper) {
    if (!start() || gl.isContextLost()) return;
    for (var i = 0; i < names.length; i++) if (!models[names[i] + (paper ? '*' : '')]) { scene(names[i], paper); return; }
  }
  /* the titles are over. A device that was only busy this hour gets another try at the next; after a second failure it is left in peace */
  function finish() { stop(); if (tired === 1) dead = false; slow = 34; late = 0; }
  var api = window.KNNFootage = { draw: draw, prepare: prepare, stop: finish, steady: false, shots: SHOTS, vistas: VISTAS, daylight: daylight, dead: function () { return dead; } };
})();
