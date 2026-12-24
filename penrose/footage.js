/* Penrose Broadcasting: the 3D footage behind the opening titles, drawn live with WebGL: the seven regions of the country,
   each as a landscape and as the landmark that stands in it, the country from the air, the logo, and the host's stacks. */
(function () {
  'use strict';
  var HERE = document.currentScript ? document.currentScript.src.replace(/[^\/]*$/, '') : '/penrose/';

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

  var GLYPHS = {"P":[1.261,[[0.468,0,0.468,0.297,0.914,0.297,0.977,0.302,1.034,0.317,1.087,0.341,1.134,0.374,1.174,0.416,1.206,0.465,1.23,0.521,1.244,0.584,1.249,0.652,1.245,0.718,1.23,0.779,1.207,0.835,1.175,0.884,1.136,0.925,1.089,0.958,1.036,0.983,0.977,0.998,0.914,1.003,0.108,1.003,0.108,0],[0.468,0.754,0.813,0.754,0.836,0.752,0.856,0.748,0.874,0.742,0.889,0.733,0.901,0.722,0.91,0.708,0.917,0.691,0.921,0.672,0.923,0.65,0.92,0.619,0.911,0.593,0.896,0.573,0.875,0.558,0.847,0.55,0.813,0.547,0.468,0.547]],[22,40,23,22,0,1,1,2,3,1,3,4,1,4,5,1,5,6,1,6,7,1,7,8,1,8,9,1,9,10,1,10,11,1,11,12,1,12,13,13,14,15,13,15,16,13,16,17,13,17,18,13,18,19,13,19,20,13,20,21,21,22,23,21,23,24,21,24,25,21,25,26,21,26,27,40,22,1,13,21,27,13,27,28,13,28,29,13,29,30,13,30,31,13,31,32,13,32,33,13,33,34,13,34,35,13,35,36,13,36,37,39,40,1,1,13,37,1,37,38,1,38,39]],"E":[1.254,[[1.191,0,1.191,0.249,0.469,0.249,0.469,0.388,1.082,0.388,1.082,0.624,0.469,0.624,0.469,0.754,1.179,0.754,1.179,1.003,0.108,1.003,0.108,0]],[11,0,1,11,1,2,11,2,3,3,4,5,3,5,6,7,8,9,7,9,10,7,10,11,11,3,6,11,6,7]],"N":[1.468,[[0.446,0,0.446,0.367,0.446,0.393,0.446,0.418,0.446,0.442,0.446,0.465,0.446,0.485,0.446,0.5,0.459,0.5,0.474,0.486,0.493,0.47,0.514,0.45,0.536,0.431,0.558,0.412,0.579,0.395,1.05,0,1.36,0,1.36,1.003,1.022,1.003,1.022,0.624,1.022,0.602,1.022,0.58,1.022,0.558,1.022,0.536,1.022,0.518,1.022,0.503,1.007,0.503,0.997,0.512,0.987,0.522,0.975,0.532,0.964,0.543,0.953,0.553,0.942,0.563,0.932,0.572,0.924,0.579,0.917,0.585,0.421,1.003,0.108,1.003,0.108,0]],[37,38,0,37,0,1,37,1,2,37,2,3,37,3,4,37,4,5,37,5,6,37,6,7,37,7,8,37,8,9,37,9,10,37,10,11,37,11,12,37,12,13,37,13,14,37,14,15,37,15,16,16,17,18,16,18,19,16,19,20,16,20,21,16,21,22,16,22,23,16,23,24,16,24,25,16,25,26,16,26,27,16,27,28,16,28,29,16,29,30,16,30,31,16,31,32,16,32,33,16,33,34,16,34,35,16,35,36,16,36,37]],"R":[1.375,[[0.468,0.0,0.468,0.313,0.78,0.313,0.931,0.0,1.338,0.0,1.14,0.367,1.18,0.393,1.216,0.422,1.246,0.455,1.27,0.492,1.29,0.532,1.304,0.576,1.312,0.622,1.315,0.671,1.312,0.714,1.305,0.755,1.294,0.795,1.277,0.834,1.256,0.87,1.23,0.902,1.199,0.931,1.164,0.956,1.124,0.977,1.08,0.991,1.03,1.0,0.977,1.003,0.108,1.003,0.108,0.0],[0.468,0.754,0.85,0.754,0.863,0.753,0.876,0.751,0.888,0.747,0.899,0.743,0.909,0.737,0.918,0.729,0.926,0.721,0.933,0.711,0.939,0.699,0.943,0.687,0.945,0.674,0.946,0.659,0.944,0.638,0.939,0.619,0.93,0.602,0.918,0.588,0.904,0.577,0.887,0.569,0.869,0.564,0.85,0.563,0.468,0.563]],[27,50,28,27,0,1,2,3,4,5,6,7,7,8,9,9,10,11,11,12,13,13,14,15,15,16,17,17,18,19,19,20,21,21,22,23,23,24,25,26,27,28,50,27,1,2,4,5,5,7,9,9,11,13,13,15,17,17,19,21,21,23,25,25,26,28,49,50,1,1,2,5,5,9,13,13,17,21,21,25,28,48,49,1,1,5,13,21,28,29,47,48,1,21,29,30,46,47,1,21,30,31,46,1,13,13,21,31,45,46,13,13,31,32,44,45,13,13,32,33,43,44,13,13,33,34,42,43,13,13,34,35,41,42,13,13,35,36,40,41,13,13,36,37,39,40,13,13,37,38,38,39,13]],"O":[1.469,[[0.866,-0.011,0.985,0.01,1.091,0.045,1.183,0.093,1.26,0.152,1.322,0.224,1.368,0.306,1.395,0.399,1.404,0.501,1.395,0.604,1.368,0.697,1.322,0.78,1.26,0.852,1.183,0.911,1.091,0.958,0.985,0.993,0.866,1.014,0.735,1.02,0.604,1.014,0.485,0.993,0.379,0.958,0.287,0.911,0.209,0.852,0.147,0.78,0.102,0.697,0.075,0.604,0.066,0.501,0.075,0.399,0.102,0.306,0.147,0.224,0.209,0.152,0.287,0.093,0.379,0.045,0.485,0.01,0.604,-0.011,0.735,-0.017],[0.69,0.234,0.649,0.24,0.611,0.25,0.576,0.264,0.544,0.281,0.516,0.302,0.492,0.327,0.472,0.354,0.456,0.383,0.445,0.415,0.438,0.449,0.436,0.485,0.436,0.52,0.438,0.556,0.445,0.59,0.456,0.622,0.472,0.651,0.492,0.677,0.516,0.701,0.544,0.722,0.576,0.739,0.611,0.753,0.649,0.763,0.69,0.769,0.735,0.771,0.779,0.769,0.82,0.763,0.859,0.753,0.894,0.739,0.925,0.722,0.953,0.701,0.977,0.677,0.997,0.651,1.013,0.622,1.024,0.59,1.031,0.556,1.034,0.52,1.034,0.485,1.031,0.449,1.024,0.415,1.013,0.383,0.997,0.354,0.977,0.327,0.953,0.302,0.925,0.281,0.894,0.264,0.859,0.25,0.82,0.24,0.779,0.234,0.735,0.232]],[26,47,48,26,48,49,26,49,50,26,50,51,26,51,52,26,52,53,26,53,54,26,54,55,26,55,56,46,47,26,46,26,27,46,27,28,46,28,29,46,29,30,46,30,31,46,31,32,46,32,33,33,34,35,33,35,0,33,0,1,33,1,2,33,2,3,33,3,4,33,4,5,33,5,6,33,6,7,33,7,8,8,9,10,8,10,11,8,11,12,8,12,13,8,13,14,8,14,15,8,15,16,8,16,17,8,17,18,8,18,19,19,20,21,19,21,22,19,22,23,19,23,24,19,24,25,19,25,26,19,26,56,19,56,57,19,57,58,19,58,59,19,59,60,19,60,61,19,61,62,19,62,63,19,63,64,19,64,65,45,46,33,8,19,65,8,65,66,8,66,67,8,67,68,8,68,69,8,69,70,8,70,71,8,71,72,8,72,73,8,73,74,8,74,75,8,75,76,8,76,77,8,77,78,8,78,79,8,79,80,8,80,81,44,45,33,33,8,81,33,81,82,33,82,83,33,83,84,33,84,85,33,85,36,33,36,37,33,37,38,33,38,39,33,39,40,33,40,41,33,41,42,33,42,43,33,43,44]],"S":[1.286,[[0.784,-0.014,0.878,-0.002,0.964,0.018,1.042,0.047,1.107,0.084,1.161,0.131,1.201,0.188,1.225,0.255,1.233,0.332,1.23,0.382,1.219,0.426,1.2,0.465,1.176,0.499,1.146,0.529,1.112,0.554,1.073,0.576,1.031,0.594,0.986,0.609,0.939,0.621,0.892,0.631,0.843,0.639,0.794,0.646,0.746,0.652,0.699,0.657,0.654,0.662,0.612,0.667,0.574,0.673,0.539,0.679,0.509,0.686,0.485,0.695,0.466,0.706,0.456,0.72,0.452,0.736,0.454,0.748,0.462,0.759,0.474,0.769,0.492,0.778,0.515,0.786,0.544,0.793,0.577,0.798,0.616,0.801,0.66,0.802,0.703,0.8,0.74,0.796,0.771,0.788,0.797,0.778,0.817,0.766,0.832,0.751,0.843,0.736,0.849,0.718,0.851,0.7,0.851,0.694,1.2,0.694,1.2,0.711,1.195,0.765,1.18,0.813,1.156,0.855,1.123,0.892,1.083,0.924,1.036,0.95,0.982,0.973,0.923,0.99,0.859,1.004,0.791,1.013,0.72,1.019,0.646,1.02,0.573,1.018,0.502,1.013,0.433,1.003,0.368,0.989,0.307,0.971,0.252,0.948,0.203,0.92,0.162,0.887,0.128,0.848,0.102,0.805,0.087,0.755,0.082,0.7,0.085,0.648,0.096,0.602,0.114,0.561,0.139,0.526,0.169,0.494,0.203,0.468,0.242,0.445,0.284,0.426,0.329,0.41,0.375,0.397,0.423,0.386,0.472,0.378,0.521,0.37,0.569,0.364,0.616,0.359,0.661,0.354,0.702,0.349,0.741,0.343,0.776,0.337,0.806,0.33,0.83,0.321,0.848,0.31,0.859,0.296,0.863,0.28,0.861,0.268,0.857,0.258,0.849,0.249,0.839,0.241,0.827,0.234,0.813,0.229,0.797,0.224,0.78,0.221,0.762,0.218,0.743,0.216,0.723,0.214,0.703,0.214,0.684,0.213,0.664,0.213,0.646,0.213,0.602,0.214,0.562,0.216,0.525,0.221,0.492,0.228,0.465,0.238,0.443,0.252,0.427,0.27,0.417,0.292,0.414,0.319,0.414,0.325,0.414,0.332,0.415,0.336,0.415,0.34,0.064,0.34,0.063,0.336,0.063,0.332,0.063,0.326,0.063,0.321,0.068,0.257,0.084,0.202,0.111,0.154,0.147,0.113,0.191,0.078,0.243,0.05,0.303,0.028,0.368,0.01,0.44,-0.002,0.517,-0.011,0.598,-0.016,0.682,-0.017]],[145,146,0,145,0,1,145,1,2,145,2,3,145,3,4,145,4,5,145,5,6,145,6,7,145,7,8,145,8,9,145,9,10,145,10,11,145,11,12,145,12,13,13,14,15,13,15,16,13,16,17,13,17,18,13,18,19,13,19,20,13,20,21,13,21,22,13,22,23,13,23,24,13,24,25,13,25,26,13,26,27,13,27,28,50,51,52,50,52,53,50,53,54,50,54,55,50,55,56,50,56,57,50,57,58,50,58,59,50,59,60,50,60,61,50,61,62,62,63,64,62,64,65,62,65,66,62,66,67,62,67,68,62,68,69,62,69,70,62,70,71,62,71,72,62,72,73,62,73,74,62,74,75,62,75,76,62,76,77,62,77,78,62,78,79,62,79,80,80,81,82,80,82,83,80,83,84,80,84,85,80,85,86,80,86,87,80,87,88,80,88,89,80,89,90,80,90,91,80,91,92,80,92,93,80,93,94,80,94,95,80,95,96,80,96,97,112,113,114,127,128,129,127,129,130,127,130,131,127,131,132,127,132,133,127,133,134,127,134,135,127,135,136,127,136,137,127,137,138,127,138,139,127,139,140,127,140,141,127,141,142,142,143,144,142,144,145,49,50,62,126,127,142,48,49,62,125,126,142,47,48,62,124,125,142,46,47,62,123,124,142,123,142,145,45,46,62,122,123,145,44,45,62,121,122,145,43,44,62,120,121,145,42,43,62,119,120,145,41,42,62,118,119,145,40,41,62,117,118,145,39,40,62,116,117,145,38,39,62,115,116,145,37,38,62,114,115,145,36,37,62,112,114,145,35,36,62,35,62,80,111,112,145,34,35,80,110,111,145,33,34,80,109,110,145,32,33,80,108,109,145,31,32,80,107,108,145,30,31,80,30,80,97,30,97,98,30,98,99,106,107,145,29,30,99,105,106,145,28,29,99,104,105,145,104,145,13,13,28,99,13,99,100,13,100,101,13,101,102,13,102,103,13,103,104]],"I":[0.576,[[0.468,0,0.468,1.003,0.108,1.003,0.108,0]],[2,3,0,2,0,1]]};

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

  function bell() { var m = new Model(); m.turn(0, 0, 0, [[0.3, 0], [1.2, -0.4], [1.7, -1.8], [2, -3.6], [2.9, -5], [2.7, -5.2], [0, -4]], 16, '#c08a2e', 4); m.turn(0, -5, 0, [[0.2, 1], [0.6, -0.6], [0, -1.2]], 8, '#5a3d14', 4); m.box(0, 0, 0, 7, 0.6, 0.6, '#3a2618', 0); return m; }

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

  var DECK = 26, SPAN = 21;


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
  function motes(n, box, vel, life, col, seed) { var o = []; for (var i = 0; i < n; i++) o.push((hash(i * 3 + seed) - 0.5) * box[0] * 2, hash(i * 3 + 1 + seed) * box[1], (hash(i * 3 + 2 + seed) - 0.5) * box[2] * 2, hash(i + 900 + seed), vel[0] * (0.6 + hash(i) * 0.8), vel[1] * (0.6 + hash(i + 5) * 0.8), vel[2] * (hash(i + 9) - 0.5) * 2, life, col[0], col[1], col[2], 0); return o; }
  function halo(x, y, z, r, c, a) { c = hex(c); return [x, y, z, r, 0, 0, 0, 0, c[0] * a, c[1] * a, c[2] * a, 0]; }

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

  var SCENES = {
    /* ---------- the country itself: one landscape for each region ---------- */
    republic: function () { return { chart: true, env: { zen: '#1d4f9a', hor: '#a9c8e6', sun: [0.66, 0.4, 0.3], sunC: '#fff0d8', power: 2.6, amb: '#7fa6dc', ambient: 0.5, fog: 0.0016, lit: 0, clouds: 0, rays: 0 } }; },
    /* the logos, standing on black water, or on the open book */
    logo: function (paper) {
      var m = new Model(paper ? PAGE : null), parts = [], i, W = ['OPINION', 10.8, 10, 6, '#ff7a1a', 25.5];
      if (paper) plain(m, 0, '#d9c9a6', 0); else { sheetOfWater(m, 0); for (i = 0; i < 90; i++) { var a = -Math.PI * hash(i), r = 210 + hash(i + 9) * 130, h = 14 + Math.pow(hash(i + 70), 2) * 74, w = 13 + hash(i + 8) * 14; m.push(chain(move(Math.cos(a) * r, 0, Math.sin(a) * r), rotY(-a - Math.PI / 2))); m.box(0, -2, 0, w, h, w, '#27365f', 2, 0, 2.6, 3.4); if (hash(i + 4) > 0.7) m.box(0, h - 2, 0, 0.6, 12, 0.6, '#5a6a90', 0); m.pop(); } }
      // one part for each beat, and then the programme's name, as wide as the line above it
      var NAME = ['PE', 'NR', 'OS', 'E'], cap = 10.2, gap = 0.05, x = 0;
      function wide(str) { return str.split('').reduce(function (n, c) { return n + GLYPHS[c][0] + gap; }, -gap); }
      x = -wide(NAME.join('')) / 2;
      NAME.forEach(function (c, n) { var g = new Model(), w = wide(c); g.word(c, 0, 0, 0, cap, 5, '#0c1430', '#ffd23a', 0.055); parts.push({ g: g, x: (x + w / 2) * cap, y: W[5], z: 0, n: n }); x += w + gap; });
      var g2 = new Model(); g2.word(W[0], 0, 0, 0, W[1], 6, '#0c1430', W[4], 0.05); parts.push({ g: g2, x: 0, y: W[2], z: W[3], n: 4 });
      return { model: m, water: true, reach: 70, mid: [0, 20, 0], points: motes(200, [70, 60, 40], [1, 1.6, 1], 6, paper ? [0.3, 0.16, 0.05] : [0.08, 0.13, 0.32], 21),
        parts: parts.map(function (p) { return [p.g, function (t, o) { var since = (o.beats === undefined ? 9 : o.beats) - p.n; if (since < 0) return null; var a = 1 - Math.pow(1 - clamp(since / 0.55, 0, 1), 3); return chain(move(p.x, p.y + (1 - a) * 10, p.z + (1 - a) * 75), rotY((1 - a) * (p.n % 2 ? -1.3 : 1.3)), rotX((1 - a) * 0.8)); }, 0]; }).concat(paper ? loose(12, 60) : []),
        lights: function (t) { return [[-30, 40, 30, 40, '#ffd23a', 1.6], [30, 14, 30, 34, paper ? '#ff7a1a' : '#ff2d95', 1.8], [Math.sin(t * 0.9) * 60, 30, 50, 34, '#9fc0ff', 1.6]]; },
        env: { zen: '#050a20', hor: '#33306e', sun: [0.35, 0.45, 0.8], sunC: '#b0c4ff', power: 1.2, amb: '#6478d0', ground: '#30285a', ambient: 0.5, fog: 0.0016, lit: 0.5, stars: 0.9, clouds: 0.5, water: '#050a1e', wave: 0.22 } };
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
  var DESK = { zen: '#120615', hor: '#6a2a3a', sun: [-0.45, 0.8, 0.4], sunC: '#ffdca8', power: 2, amb: '#c090a8', ground: '#5a3040', ambient: 0.5, fog: 0, clouds: 0 };
  function LAMPS() { return [[-34, 30, 10, 40, '#ffb060', 1.6]]; }
  function desktop(m, y) { y = y || 0; m.quad([-420, y, 300], [420, y, 300], [420, y, -420], [-420, y, -420], '#3d2a22', 7); }
  function prop(build, env, lights) { return function () { var m = new Model(); build(m); return { model: m, reach: 45, mid: [0, 8, 0], env: env, lights: lights, points: motes(110, [40, 30, 30], [1.4, 0.4, 0.8], 7, [0.10, 0.09, 0.08], 17) }; }; }
  function desk(build, parts, points) { return function () { var m = new Model(); desktop(m); build(m); return { model: m, reach: 36, parts: parts ? parts() : [], points: (points ? points() : []).concat(motes(70, [26, 22, 22], [0.5, 0.5, 0.5], 7, [0.24, 0.14, 0.06], 51)), lights: LAMPS, env: DESK }; }; }
  function loose(n, r) { var parts = []; for (var i = 0; i < n; i++) (function (i) { var p = new Model(); p.quad([-2.4, 0, 3.2], [0, 0.35, 3.2], [0, 0.35, -3.2], [-2.4, 0, -3.2], '#f0e4c8', 0); p.quad([0, 0.35, 3.2], [2.4, 0, 3.2], [2.4, 0, -3.2], [0, 0.35, -3.2], '#e6d8b6', 0); parts.push([p, function (t) { var a = hash(i) * 6.28 + t * (0.1 + hash(i + 3) * 0.14), q = r * (0.45 + hash(i + 6) * 0.55); return chain(move(Math.cos(a) * q, 8 + ((hash(i + 9) * 50 + t * 1.6) % 50), Math.sin(a) * q * 0.6 - 10), rotY(a * 2), rotX(t * 0.7 + i), rotZ(t * 0.5 + i * 2)); }, 0]); })(i); return parts; }

  /* ---------- the country and its landmarks: pictures rendered beforehand, each with a small map of how near everything is ----------
     The camera moves through them for real: what is near slides past what is far. Each place has a wide picture and an
     upright one for a telephone. lens: how much each takes in (the tangent of half its width). moves, one to a shot:
     from and to, each [across, up, forward] in units of the nearest thing in the picture; how close in; and what to
     close in on ([0, 0] is the middle, [1, 1] the top right corner), wide and upright. The third is for the fast half. */
  var LEFT = [[-0.026, 0, 0], [0.026, 0.008, 0.08], [1.02, 1.09]], RIGHT = [[0.026, 0.01, 0], [-0.026, 0, 0.08], [1.02, 1.09]], RISE = [[-0.012, -0.018, 0], [0.016, 0.018, 0.07], [1.02, 1.1]];
  var CALM = [[-0.012, 0, 0], [0.012, 0.006, 0.07], [1.02, 1.11]];
  function shot(move, wide, tall) { return [move[0], move[1], move[2], wide || [0, 0], tall || [0, 0]]; }
  function closer(x, y, close, tx, ty) { return [[-0.018, 0, 0], [0.018, 0.006, 0.05], [close, close * 1.07], [x, y], [tx || 0, ty || 0]]; }
  var PLACES = {
    coast: { lens: [0.4877, 0.3057], moves: [shot(RIGHT)] }, lighthouse: { lens: [0.4245, 0.2309], moves: [shot(LEFT), shot(RISE), closer(0.2, 0.25, 1.35, 0, 0.1)] },
    islands: { lens: [0.5095, 0.3057], moves: [shot(LEFT)] }, harbour: { lens: [0.5095, 0.2867], moves: [shot(RIGHT), shot(LEFT), closer(0.05, 0.1, 1.3, 0, 0)] },
    valley: { lens: [0.5095, 0.3057], moves: [shot(RISE)] }, bridge: { lens: [0.5317, 0.3249], moves: [shot(LEFT), shot(RIGHT), closer(0.1, 0.2, 1.35, 0, 0.1)] },
    fields: { lens: [0.5095, 0.3249], moves: [shot(RISE)] }, library: { lens: [0.5543, 0.3839], moves: [shot(RIGHT, [0, 0.2]), shot(LEFT, [0, 0.2]), closer(0, 0.3, 1.25, 0, 0.1)] },
    lake: { lens: [0.4663, 0.2867], moves: [shot(LEFT)] }, observatory: { lens: [0.5095, 0.3443], moves: [shot(RISE), shot(RIGHT), closer(-0.1, 0, 1.3, 0, 0)] },
    terraces: { lens: [0.5317, 0.3640], moves: [shot(RIGHT)] }, fountain: { lens: [0.5317, 0.3249], moves: [shot(RISE, [0, 0.6]), shot(LEFT, [0, 0.6]), closer(-0.1, 0.3, 1.35, 0, 0.1)] },
    capital: { lens: [0.5317, 0.3443], moves: [shot(CALM)] }, tower: { lens: [0.5317, 0.3443], moves: [shot(CALM), shot(RISE), closer(-0.2, 0, 1.3, 0, 0)] }
  };
  var DAYS = ['capitalday', 'capitalnight'];      // the capital again at noon and at midnight, for the turning of the day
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
  // the air seen from above it: a bright rim along the bent horizon, and dark blue over that
  var RIM = 'vec3 rim(vec3 d,float dip){float h=max(d.y+dip,0.);float s=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uSun.x,0.,uSun.z))),0.);vec3 c=mix(uHor*(.55+.75*pow(s,3.)),uZen,1.-exp(-h*11.));return mix(c,uZen*.16,1.-exp(-h*h*22.));}';
  var FSS = HEAD + ENV + RIM + 'uniform float uDip;in vec2 v;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uLens;uniform float uStar,uCloud;void main(){vec2 q=v*2.-1.;vec3 d=normalize(uF+uR*q.x*uLens.x+uU*q.y*uLens.y);vec3 c=sky(d);float g=0.;if(uDip>0.){c=rim(d,uDip);vec2 p=vec2(atan(d.z,d.x)*70.,asin(d.y)*70.),i=floor(p);float r=h1(i);c+=vec3(.7,.8,1.)*uStar*step(.86,r)*smoothstep(.10,.0,length(fract(p)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.7))*smoothstep(.12,.4,d.y+uDip);o=vec4(tone(c),0.);return;}' +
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

  /* the map: 450 by 300 units of country, seen from a great height. Colour and relief come from two pictures drawn
     beforehand by .github/knn-map/make_map.py; here are the sun and its shadows, the sea, the haze, the cloud and the
     curve of the earth. In uRelief: height, shelter, water, towns. */
  var MAP = 'const vec2 SPAN=vec2(450.,300.);const float TALL=11.,EARTH=1900.;uniform sampler2D uRelief,uLand;';
  var VSM = HEAD + MAP + 'layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uEye;out vec3 vP;void main(){vec2 u=aP/SPAN+.5;float h=0.;if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.))))h=max(textureLod(uRelief,u,0.).r,0.)*TALL;vP=vec3(aP.x,h,aP.y);vec2 d=aP-uEye.xz;gl_Position=uVP*vec4(aP.x,h-dot(d,d)/(2.*EARTH),aP.y,1.);}';
  var FSM = HEAD + ENV + MAP + RIM + 'in vec3 vP;out vec4 o;uniform float uLit,uFog,uShow;' +
    'float ht(vec2 u){return max(texture(uRelief,u).r,0.)*TALL;}' +
    'float puff(vec2 p){vec2 q=p*.0125+vec2(uT*.006,uT*.002);float m=smoothstep(.42,.72,fb(q*.55+3.7));return fb(q*1.9+vec2(fb(q*3.1),fb(q*3.1+9.))*.55)*.75+n2(p*.21+uT*.02)*.09+n2(p*.47)*.05-.655+.31*m;}' +
    'void main(){vec2 u=vP.xz/SPAN+.5;vec2 ed=min(u,1.-u);bool on=min(ed.x,ed.y)>.001;float inl=smoothstep(.001,.03,min(ed.x,ed.y))*uShow;vec3 V=uEye-vP;float D=length(V);V/=D;' +
    'vec3 c=vec3(.0048,.0365,.080);vec4 r=vec4(0.,1.,1.,0.);vec3 N=vec3(0.,1.,0.);float sh=1.;' +
    'if(on){vec4 k=texture(uRelief,u);c=mix(c,pow(texture(uLand,u).rgb,vec3(2.2)),inl);r=mix(r,k,inl);vec2 e=vec2(1./960.,0.),f=vec2(0.,1./640.);float hx=ht(u-e)-ht(u+e),hz=ht(u-f)-ht(u+f);N=normalize(vec3(hx,.9375/1.25,hz));' +
      'float w=1.-clamp(r.z,0.,1.);float rough=smoothstep(330.,120.,D)*w*(1.-r.w);N=normalize(N+vec3(n2(vP.xz*2.7)-.5,0.,n2(vP.zx*2.7+5.)-.5)*.55*rough);' +
      'float y=vP.y+.12,q=1.;vec2 su=uSun.xz/SPAN;for(int i=1;i<17;i++){float s=float(i*i)*.17+.5;float b=ht(u+su*s)-(y+uSun.y*s);q=min(q,1.-smoothstep(-.10,.35+s*.012,b));}sh=mix(1.,q,uShow);}' +
    'float wat=smoothstep(.35,.8,r.z);if(wat>.0){vec2 q=vP.xz;vec3 n=normalize(vec3((n2(q*1.7+uT*.25)-.5)*.10+(fb(q*.11)-.5)*.05,1.,(n2(q*1.7+31.-uT*.2)-.5)*.10+(fb(q*.11+7.)-.5)*.05));N=normalize(mix(N,n,wat));}' +
    // cloud shadow on the ground
    'float cs=1.;if(uSun.y>.02){vec2 q=vP.xz+uSun.xz/max(uSun.y,.22)*(24.-vP.y);cs=1.-.62*smoothstep(.0,.16,puff(q));}' +
    'float nl=max(dot(N,uSun),0.);vec3 L=uAmb*(.25+.5*N.y)*r.y*r.y+uSunC*nl*sh*cs;c*=1.12;c*=L;' +
    'if(wat>0.){vec3 H=normalize(uSun+V);float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);c+=wat*(sky(vec3(R.x,abs(R.y),R.z))*min(fr,.6)*.7+uSunC*(pow(max(dot(N,H),0.),420.)*1.3+pow(max(dot(N,H),0.),60.)*.10)*sh*cs);}' +
    'vec2 g=floor(vP.xz*3.2);float tw=step(.52,h1(g))*(.5+.9*h1(g+7.));float gl=r.w*uLit*smoothstep(.12,.5,r.w)*tw;c+=vec3(1.,.42,.10)*gl*.85+vec3(1.,.40,.10)*r.w*uLit*.14;' +
    // mist lying in the valleys early in the day
    'float mi=on?uMist*(1.-wat)*(1.-smoothstep(.4,3.4,vP.y+(fb(vP.xz*.05)-.5)*4.))*smoothstep(.42,.66,fb(vP.xz*.021+uT*.004)):0.;c=mix(c,uAmb*.45+uSunC*.20*(.3+.7*sh),mi*.42);' +
    'vec3 far=rim(vec3(-V.x,0.,-V.z),0.);float f=1.-exp(-pow(D*uFog,1.9));' +
    // cloud: four slices one above another, so that it has a side and a top
    'float a=0.;vec3 cc=vec3(0.);if(V.y>.04&&uEye.y>40.){for(int i=0;i<4;i++){float y=27.-float(i)*1.5;vec2 q=vP.xz+V.xz/V.y*(y-vP.y);float d=puff(q)-float(3-i)*.034;float b=smoothstep(.0,.15,d)*.62;if(b>.004){float s=puff(q+uSun.xz*3.2)-float(3-i)*.034;vec3 k=uAmb*(.62+.10*float(3-i))+uSunC*(.12+.50*clamp(.55+(d-s)*4.2,0.,1.));cc+=(1.-a)*b*k;a+=(1.-a)*b;}}}' +
    'c=mix(c,far,f);c=c*(1.-a)+mix(cc,far*a,f*.8);o=vec4(tone(c),clamp(gl*.35,0.,.5)*(1.-f)*(1.-a));}';

  /* ---------- a picture with depth ---------- */
  var VSV = HEAD + 'layout(location=0)in vec2 aP;uniform sampler2D uAux;uniform vec2 uLens,uTan,uAim;uniform vec3 uMove;uniform float uZoom;out vec2 vU;' +
    'void main(){vec2 u=clamp(aP,0.,1.);float d=texture(uAux,vec2(u.x,1.-u.y)).r;vec2 q=(aP*2.-1.)*uTan;float w=max(1.-uMove.z*d,.2);q=(q-uMove.xy*d)/w+uMove.xy*.22-uAim;vU=u;gl_Position=vec4(q*uZoom/uLens,.98-d*1.9,1.);}';
  var FSV = HEAD + 'in vec2 vU;out vec4 o;uniform sampler2D uPic,uPic2,uAux;uniform float uT,uMix;' +
    'float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}' +
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}' +
    'void main(){vec2 u=vec2(vU.x,1.-vU.y);vec3 a=texture(uAux,u).rgb;vec2 m=vec2(0.);' +
    // water: ripples that are long and flat far off, and larger close by
    'if(a.g>.02){float n=clamp(a.r,.02,1.);vec2 q=vec2(u.x*26.,u.y*150.)/(.35+n*2.2);m=(vec2(n2(q+uT*vec2(.5,1.1)),n2(q+vec2(9.,4.)-uT*vec2(.4,.9)))-.5)*vec2(.0045,.0060)*(.35+n*1.6)*a.g;}' +
    // the sky drifts, but never over a roof or a ridge
    'if(a.b>.5){vec2 d=vec2(uT*.0011,0.);m+=d*smoothstep(.9,1.,texture(uAux,u+d).b)*smoothstep(.9,1.,a.b);}' +
    'vec3 c=texture(uPic,u+m).rgb;if(uMix>0.)c=mix(c,texture(uPic2,u+m).rgb,uMix);o=vec4(c,1.);}';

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
  var unitOf = { uShT: 0, uDep: 1, uRef: 2, uTex: 3, uBl: 4, uSoft: 5, uRelief: 6, uLand: 8, uPic: 9, uPic2: 10, uAux: 11 };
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
  function uploadTrees(trees) {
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
  /* the two pictures of the map are fetched shortly before the titles, or as soon as they are on */
  var chart = null;
  function fetchChart() {
    if (chart) return chart;
    var c = chart = { ready: false, at: 0 }, left = 2;
    function one(name) { var i = new Image(); i.onload = function () { if (--left === 0) { c.ready = true; c.at = performance.now(); } }; i.onerror = function () { if (chart === c) setTimeout(function () { if (chart === c) chart = null; }, 4000); }; i.src = HERE + name; return i; }
    c.land = one('kessari.jpg?v=1'); c.relief = one('kessari.png?v=1');
    return c;
  }
  function chartTextures(s) {
    var c = fetchChart(), W = 960, H = 640, n = W * H, k = document.createElement('canvas'), x, d, f = new Float32Array(n * 4), i, tex;
    if (!c.ready || s.relief) return;
    k.width = W; k.height = H * 2; x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(c.relief, 0, 0); d = x.getImageData(0, 0, W, H * 2).data;
    for (i = 0; i < n; i++) { f[i * 4] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * 1.8 - 0.5; f[i * 4 + 1] = d[i * 4 + 2] / 255; f[i * 4 + 2] = d[(i + n) * 4] / 255; f[i * 4 + 3] = d[(i + n) * 4 + 1] / 255; }
    function fresh() { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
    s.relief = fresh(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.FLOAT, f);
    s.land = fresh(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c.land); gl.generateMipmap(gl.TEXTURE_2D);
    var ext = gl.getExtension('EXT_texture_filter_anisotropic'); if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  /* a fine net over the country, and coarse sea from there to the horizon */
  function chartNet() {
    var p = [], q = [], nx = 420, nz = 280, i, j, o;
    function net(xs, zs, skip) {
      o = p.length / 2; zs.forEach(function (z) { xs.forEach(function (x) { p.push(x, z); }); });
      for (j = 0; j + 1 < zs.length; j++) for (i = 0; i + 1 < xs.length; i++) { if (skip && skip((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) continue; var a = o + j * xs.length + i, b = a + xs.length; q.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    function even(a, b, n) { var l = []; for (var k = 0; k <= n; k++) l.push(a + (b - a) * k / n); return l; }
    net(even(-225, 225, nx), even(-150, 150, nz));
    net(even(-1425, -225, 24).concat(even(-225, 225, 9).slice(1), even(225, 1425, 24).slice(1)), even(-1350, -150, 24).concat(even(-150, 150, 6).slice(1), even(150, 1350, 24).slice(1)), function (x, z) { return Math.abs(x) < 160 && Math.abs(z) < 90; });     // laps under the edge of the net
    var a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(q), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { a: a, n: q.length };
  }
  /* the places. Pictures are fetched shortly before the titles, or as soon as they are on, the one wanted now first */
  var pics = {}, net = null;
  function picture(name, tall) {
    var key = name + (tall ? '-t' : '-w'), p = pics[key], left = 2;
    if (p) return p;
    p = pics[key] = { ready: false };
    function one(ext) { var i = new Image(); i.onload = function () { if (--left === 0) p.ready = true; }; i.onerror = function () { setTimeout(function () { if (pics[key] === p) delete pics[key]; }, 4000); }; i.src = HERE + 'places/' + key + ext + '?v=1'; return i; }
    p.look = one('.webp'); p.depth = one('.png');
    return p;
  }
  function pictures(tall, days) { var all = true; Object.keys(PLACES).concat(days ? DAYS : []).forEach(function (n) { if (!picture(n, tall).ready) all = false; }); return all; }
  /* puts a picture on the graphics card, if it has arrived */
  function hang(p) {
    if (!p.ready) return false;
    if (p.tex && p.tex.gl === gl) return true;
    function fresh(img, mip) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; }
    p.tex = { gl: gl, look: fresh(p.look, true), depth: fresh(p.depth, false) };
    return true;
  }
  /* a net over the picture, with a hem beyond its edges so that a moving camera never finds the end of it */
  function viewNet() {
    if (net) return net;
    var c = 320, p = [], q = [], i, j;
    function at(k) { return k === 0 ? -0.15 : k === c ? 1.15 : (k - 1) / (c - 2); }
    for (j = 0; j <= c; j++) for (i = 0; i <= c; i++) p.push(at(i), at(j));
    for (j = 0; j < c; j++) for (i = 0; i < c; i++) { var a = j * (c + 1) + i, b = a + c + 1; q.push(a, b, a + 1, a + 1, b, b + 1); }
    var v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(q), gl.STATIC_DRAW); gl.bindVertexArray(null);
    return (net = { a: v, n: q.length });
  }
  /* where the camera is: k runs 0 to 1 over the shot. The picture always fills the frame, whatever its shape */
  function framing(o, w, h) {
    var tall = h > w, P = PLACES[o.name], m = P.moves[(o.shot || 0) % P.moves.length], T = P.lens[tall ? 1 : 0], A = tall ? 9 / 16 : 16 / 9, a = w / h, k = o.k || 0, c = o.hour !== undefined ? [0, -0.6] : m[tall ? 4 : 3];      // through the day the camera looks lower, which keeps the sign on the roof clear of the words
    var z = (m[2][0] + (m[2][1] - m[2][0]) * k) * 1.04, U = T / A, half = a > A ? [T, T / a] : [U * a, U];
    function hold(v, room) { return Math.max(-room, Math.min(room, v)); }
    return { move: m[0].map(function (v, i) { return v + (m[1][i] - v) * k; }), tan: [T, U], lens: half, zoom: z, aim: [hold(T * c[0], T - half[0] / z), hold(U * c[1], U - half[1] / z)], tall: tall };
  }
  function drawPlace(o, w, h) {
    var f = framing(o, w, h), p = picture(o.name, f.tall), other = null, blend = 0;
    if (o.hour !== undefined) {                       // midnight, dawn, noon, dusk and midnight again
      var up = Math.sin((o.hour - 6) / 12 * Math.PI), q = picture(up > 0 ? 'capitalday' : 'capitalnight', f.tall);
      if (hang(q)) { other = q; blend = up > 0 ? smooth(0.12, 0.6, up) : smooth(-0.05, -0.5, up); }
    }
    if (!hang(p)) { pictures(f.tall, true); return false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    var g = viewNet(), pr = use('view'); bind('uPic', p.tex.look); bind('uPic2', (other || p).tex.look); bind('uAux', p.tex.depth);
    set(pr, { uLens: f.lens, uTan: f.tan, uAim: f.aim, uMove: f.move, uZoom: f.zoom, uT: o.t || 0, uMix: blend });
    gl.bindVertexArray(g.a); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null);
    return true;
  }
  /* for a device that cannot do any of that: the same picture, flat, with the camera closing in */
  function flat(g, o, w, h) {
    if (!PLACES[o.name]) return false;
    var f = framing(o, w, h), p = picture(o.name, f.tall); if (!p.ready) { pictures(f.tall, false); return false; }
    var iw = p.look.naturalWidth, ih = p.look.naturalHeight, sw = iw * f.lens[0] / f.tan[0] / f.zoom, sh = ih * f.lens[1] / f.tan[1] / f.zoom;
    g.drawImage(p.look, iw / 2 * (1 + f.aim[0] / f.tan[0]) - sw / 2, ih / 2 * (1 - f.aim[1] / f.tan[1]) - sh / 2, sw, sh, 0, 0, w, h); return true;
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
      progs = { main: program(VS, FS), depth: program(VSD, FSD), sky: program(VSQ, FSS), blur: program(VSQ, FSB), half: program(VSQ, FSH), post: program(VSQ, FSC), points: program(VSP, FSP), glow: program(VS, FSG), map: program(VSM, FSM), view: program(VSV, FSV) };
      shSize = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)); shadow = target(shSize, shSize, 'shadow'); vaoQ = gl.createVertexArray(); models = {}; targets = {};
    } catch (e) { dead = true; gl = null; if (window.console) console.warn(e.message); return false; }
    return true;
  }
  function stop() {                                  // between the titles nothing is kept: a phone has other uses for the memory
    if (!gl) return;
    var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
    gl = null; canvas = null; models = {}; targets = {}; progs = {}; net = null;
  }
  function scene(name, paper) {
    var key = name + (paper ? '*' : '');
    if (models[key]) return models[key];
    var s = SCENES[name](paper);
    if (s.chart) { s.net = chartNet(); return (models[key] = s); }
    s.parts = (s.parts || []).map(function (p) { return { g: upload(p[0]), at: p[1], pop: p[2] }; });
    s.woods = uploadTrees(s.model.trees); s.main = upload(s.model); s.model = null;
    if (s.points) s.points = uploadPoints(s.points);
    if (s.beam) s.beam = { g: upload(s.beam[0]), at: s.beam[1] };
    return (models[key] = s);
  }

  /* one picture. o: name, paper, t (seconds, for things that move), eye, at, fov (degrees, for a wide picture), pop (0 flat to 1 standing), env (changes to the light), dof */
  function draw(o, w, h) {
    if (gl && gl.isContextLost()) { gl = null; models = {}; targets = {}; net = null; }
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
    if (PLACES[o.name]) { if (drawPlace(o, w, h)) return canvas; o = { name: 'republic', t: o.t, eye: [40, 120, 190], at: [4, 0, 6], fov: 42 }; }      // the map stands in for a picture still on its way
    var paper = !!o.paper, s = scene(o.name, paper), t = o.t || 0; if (s.chart) chartTextures(s);
    var  e = {}, k, base = paper ? PAPER_LIGHT : {};
    [DAY, s.env || {}, base, o.env || {}].forEach(function (x) { for (k in x) e[k] = x[k]; });
    if (paper && s.paperEnv) for (k in s.paperEnv) e[k] = s.paperEnv[k];
    var asp = w / h, tv = Math.tan((o.fov || 40) * Math.PI / 360) * clamp(1.6 / asp, 1, 1.9), lensV = [tv * asp, tv], V = view(o.eye, o.at), P = lens(tv, asp), VP = mul(P, V.m);
    var sun = unit(e.sun), R = s.reach || 90, mid = s.mid || [0, 0, 0], SV = view([mid[0] + sun[0] * 200, mid[1] + sun[1] * 200, mid[2] + sun[2] * 200], mid), SP = flatLens(R, 420); SP[14] = 0; SP[10] = -1 / 210; SP[14] = -1;
    var sh = mul(SP, SV.m), pop = o.pop === undefined ? 1 : o.pop, lights = (s.lights ? s.lights(t, e) : []), lp = new Float32Array(16), lc = new Float32Array(12);
    lights.slice(0, 4).forEach(function (l, i) { lp.set(l.slice(0, 4), i * 4); lc.set(hex(l[4]).map(function (c) { return c * l[5]; }), i * 3); });
    var env = { uZen: hex(e.zen), uHor: hex(e.hor), uSun: sun, uSunC: hex(e.sunC).map(function (c) { return c * e.power; }), uAmb: hex(e.amb).map(function (c) { return c * e.ambient; }), uGl: hex(e.ground).map(function (c) { return c * e.ambient; }), uEye: o.eye, uT: t, uPaper: paper ? 1 : 0, uLit: e.lit, uFog: e.fog, uWave: e.wave, uMist: e.mist, uWat: hex(e.water), uLp: lp, uLc: lc, uSh: sh, uLens: lensV, uStar: e.stars, uCloud: e.clouds, uShOn: 1, uDip: 0 };
    var list = s.chart ? [] : [[s.main, ID, 1]].concat(s.woods.map(function (w) { return [w, ID, 1]; }), s.parts.map(function (p) { return [p.g, p.at(t, o), p.pop === undefined ? 1 : p.pop]; }));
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
    if (s.chart) {
      full(targets.msaa.f, w, h); gl.clear(gl.DEPTH_BUFFER_BIT); var pm = use('sky'); set(pm, env); set(pm, { uDip: Math.sqrt(2 * o.eye[1] / 1900), uR: V.r, uU: V.u, uF: V.f }); gl.depthMask(false); quad(); gl.depthMask(true);
      if (s.relief) { bind('uRelief', s.relief); bind('uLand', s.land); }
      pm = use('map'); set(pm, env); set(pm, { uVP: VP, uShow: !s.relief ? 0 : api.steady ? 1 : smooth(0, 900, performance.now() - chart.at) }); gl.bindVertexArray(s.net.a); gl.drawElements(gl.TRIANGLES, s.net.n, gl.UNSIGNED_INT, 0);
    } else {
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
    }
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
  function prepare(names, paper, upright) {          // upright: the frame is taller than it is wide, whatever the window is
    if (!start() || gl.isContextLost()) return;
    if (names.indexOf('republic') >= 0) { var c = fetchChart(), m = models.republic; if (c.ready && m && !m.relief) { chartTextures(m); return; } }
    var tall = upright === undefined ? window.innerHeight > window.innerWidth : upright, mine = names.filter(function (n) { return PLACES[n]; }); if (mine.length) { pictures(tall, true); mine = mine.concat(DAYS); }
    for (var j = 0; j < mine.length; j++) { var p = picture(mine[j], tall); if (p.ready && !(p.tex && p.tex.gl === gl)) { hang(p); return; } }
    for (var i = 0; i < names.length; i++) if (!PLACES[names[i]] && !models[names[i] + (paper ? '*' : '')]) { scene(names[i], paper); return; }
  }
  /* the titles are over. A device that was only busy this hour gets another try at the next; after a second failure it is left in peace */
  function finish() { stop(); pics = {}; if (tired === 1) dead = false; slow = 34; late = 0; }
  var api = window.PenroseFootage = { draw: draw, prepare: prepare, stop: finish, steady: false, flat: flat, pictures: pictures, daylight: daylight, dead: function () { return dead; }, chart: function () { return fetchChart().ready; } };
})();
