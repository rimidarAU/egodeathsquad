/* One fall from just outside the outer horizon to the inner horizon, worked out from its number (0 to 9,999,999).
   simulate.c does the same sums for all ten million; the two must stay in step.

   Units: the hole's mass is 1. Lengths are GM/c^2, times GM/c^3.
   Holes: Kerr (spin a), Reissner-Nordstrom (charge q), Kerr-Newman (both). D(r) = r^2 - 2r + a^2 + q^2 = (r - rp)(r - rm).
   The faller is neutral and fell from rest a very long way off (energy 1 per unit mass), aimed at random.
     P = r^2 + a^2 - aL     Rr = P^2 - D (r^2 + K)     K = Q + (L - a)^2     S = r^2 + a^2 u^2,  u = cos(angle from the axis)
     dr/dm = -sqrt(Rr),  dtau/dm = S,  u = um sin(J m + phase)   (exact for energy 1),  J^2 = Q + L^2
   The fork: at the inner horizon P can have either sign.
     P > 0  the still side: light falling straight in arrives with an ordinary shift
     P < 0  the bright side: outside light is blueshifted without limit, w0 = (P - sqrt(Rr))/D -> infinity */
(function (root) {
  'use strict';
  var TOTAL = 10000000, FALL = 3300, HOUR = 3600, SUN = 4.925490947e-6, KM = 1.476625038, PLANCK = 5.391e-44, N = 1500;
  /* The clock: real time until SLOW, when C seconds are left. Then the time left shrinks by a factor of e every C seconds. */
  var SLOW = 2700, C = 5.5, STOP = SLOW + C * Math.log(C / PLANCK);

  function hash(n, k) {
    var h = Math.imul((n ^ Math.imul(k + 1, 0x9e3779b9)) | 0, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  function P(f, r) { return r * r + f.a * f.a - f.a * f.L; }
  function RR(f, r) { var p = P(f, r); return p * p - (r - f.rp) * (r - f.rm) * (r * r + f.K); }

  /* the same, from the height s above the inner horizon: keeps its digits however small s is */
  function RS(f, s) { var r = f.rm + s, p = P(f, r); return p * p - s * (s - f.D) * (r * r + f.K); }

  /* nothing turns the faller back on the way in. Rr is the cubic 2r^3 + Br^2 + Cr + G, so its lowest point outside the hole is known exactly */
  function getsIn(f) {
    var g = f.a * f.a - f.a * f.L, e = f.a * f.a + f.q * f.q, B = 2 * g - f.K - e, C1 = 2 * f.K, G = g * g - e * f.K, d = B * B - 6 * C1;
    if (f.rp * f.rp + g <= 0) return false;
    var r = d > 0 ? (Math.sqrt(d) - B) / 6 : 0;
    return r <= f.rp || ((2 * r + B) * r + C1) * r + G > 0;
  }

  function make(n) {
    var u = hash(n, 0), f = { n: n, kind: u < 0.5 ? 0 : u < 0.7 ? 1 : 2, a: 0, q: 0 }, i, k;
    if (f.kind === 0) f.a = 0.3 + 0.67 * hash(n, 1);
    if (f.kind === 1) f.q = 0.3 + 0.67 * hash(n, 1);
    if (f.kind === 2) { f.a = 0.3 + 0.6 * hash(n, 1); f.q = Math.sqrt(0.94 - f.a * f.a) * (0.3 + 0.7 * hash(n, 2)); }
    var d = Math.sqrt(1 - f.a * f.a - f.q * f.q);
    f.rp = 1 + d; f.rm = (f.a * f.a + f.q * f.q) / (1 + d); f.D = 2 * d;
    /* aim: an even spread over the target disc, seen from a random direction; misses are thrown again */
    for (k = 0; k < 400; k++) {
      var J = 5 * Math.sqrt(hash(n, 10 + 3 * k)), chi = 2 * Math.PI * hash(n, 11 + 3 * k), c0 = 2 * hash(n, 12 + 3 * k) - 1;
      f.L = J * Math.sqrt(1 - c0 * c0) * Math.cos(chi); f.J = J; f.Q = J * J - f.L * f.L; f.K = f.Q + (f.L - f.a) * (f.L - f.a);
      if (getsIn(f)) break;
    }
    f.tries = k + 1; f.um = Math.sqrt(f.Q) / f.J; f.phase = 2 * Math.PI * hash(n, 3);
    f.look = hash(n, 4); f.guess = Math.floor(hash(n, 5) * 3);
    f.top = f.rp + (0.1 + 0.4 * hash(n, 6)) * f.D;
    f.Pm = P(f, f.rm); f.bright = f.Pm < 0;
    /* tables outward from the inner horizon, in x where s = r - rm = span x^7, so they are finest where the fork is decided:
       m, proper time, advanced time v and angle phi, each with its slope. All count what is still to come.
       On the bright side v and phi grow like a logarithm; that part is taken out and added back exactly. */
    var span = f.span = f.top - f.rm, y = [0, 0, 0, 0], h = 1 / N;
    f.lv = f.bright ? 2 * (f.rm * f.rm + f.a * f.a) / f.D : 0; f.lp = f.bright ? 2 * f.a / f.D : 0;
    f.y = [0, 1, 2, 3].map(function () { return new Float64Array(N + 1); }); f.d = [0, 1, 2, 3].map(function () { return new Float64Array(N + 1); });
    function slope(x, m) {
      var s = span * Math.pow(x, 7), j = 7 * span * Math.pow(x, 6), r = f.rm + s, g = 1 / Math.sqrt(RS(f, s)), uu = f.um * Math.sin(f.phase - f.J * m), s2 = 1 - uu * uu;
      if (!x) return [0, 0, 0, 0];
      var z = w0(f, s);
      return [g * j, g * (r * r + f.a * f.a * uu * uu) * j, g * (f.a * f.L - f.a * f.a * s2 + (r * r + f.a * f.a) * z) * j - 7 * f.lv / x, g * (-f.a + f.a * z) * j - 7 * f.lp / x];
    }
    var A = slope(0, 0);
    for (i = 0; i < N; i++) {
      var x0 = i * h, gm = slope(x0 + h / 2, 0)[0], g1 = slope(x0 + h, 0)[0];
      var B = slope(x0 + h / 2, y[0] + h / 24 * (5 * A[0] + 8 * gm - g1)), E = slope(x0 + h, y[0] + h / 6 * (A[0] + 4 * gm + g1));
      for (k = 0; k < 4; k++) { y[k] += h / 6 * (A[k] + 4 * B[k] + E[k]); f.y[k][i + 1] = y[k]; f.d[k][i + 1] = E[k]; }
      A = E;
    }
    var t = y[1];
    f.unit = (SLOW + C) / t; f.mass = f.unit / SUN;                         // the mass that makes this fall last exactly this long
    f.cross = SLOW + C - at(f, f.D).t * f.unit;                      // second of the hour when the outer horizon is crossed
    f.kappa = f.D / (2 * (f.rm * f.rm + f.a * f.a));
    return f;
  }
  /* shift of light falling straight in: energy the faller measures over energy far away */
  function w0(f, s) {
    var r = f.rm + s, p = P(f, r), R = Math.sqrt(RS(f, s));
    return p > 0 ? (r * r + f.K) / (p + R) : (p - R) / (s * (s - f.D));
  }
  /* angle swept around the axis by a point on a tilted great circle: exact, and safe close to the axis */
  function sweep(f, x) { var k = f.L / f.J, w = Math.round(x / Math.PI); return (k < 0 ? -1 : 1) * Math.PI * w + Math.atan(k * Math.tan(x - Math.PI * w)); }
  function at(f, s) {
    var X = Math.pow(s / f.span, 1 / 7) * N, i = Math.min(N - 1, Math.floor(X)), x = X - i, l = Math.log(Math.max(s, 1e-300) / f.span);
    /* cubic through the ends with the known slopes */
    function g(k) { var y = f.y[k], d = f.d[k], c = y[i + 1] - y[i], a = d[i] / N, b = d[i + 1] / N; return y[i] + x * (a + x * (3 * c - 2 * a - b + x * (a + b - 2 * c))); }
    return { m: g(0), t: g(1), v: g(2) + f.lv * l, p: g(3) + f.lp * l };
  }
  function leftAt(sec) { return sec < SLOW ? SLOW + C - sec : C * Math.exp(-(Math.min(sec, STOP) - SLOW) / C); }
  function state(f, sec) {
    var left = leftAt(sec), T = left / f.unit, R0 = Math.sqrt(RS(f, 0)), u0 = f.um * Math.sin(f.phase), s, lo = 0, hi = N;
    if (T < f.y[1][10]) {                                                  // so close that the sum has a closed form
      var w = T / (f.rm * f.rm + f.a * f.a * u0 * u0), beta = 4 * f.rm * f.Pm + f.D * (f.rm * f.rm + f.K); s = w * (R0 + beta * w / 4);
    }
    else {
      while (hi - lo > 1) { var k = (lo + hi) >> 1; if (f.y[1][k] <= T) lo = k; else hi = k; }
      var a = lo / N, b = hi / N, x; for (k = 0; k < 44; k++) { x = (a + b) / 2; s = f.span * Math.pow(x, 7); if (at(f, s).t < T) a = x; else b = x; }
    }
    var q = at(f, s), r = f.rm + s, u = f.um * Math.sin(f.phase - f.J * q.m);
    return { s: s, r: r, u: u, pu: f.um * f.J * Math.cos(f.phase - f.J * q.m), left: left, v: q.v, phi: q.p - sweep(f, f.phase - f.J * q.m) + sweep(f, f.phase), w0: w0(f, s), root: Math.sqrt(RS(f, s)), P: P(f, r) };
  }
  /* seconds of outside time that light falling straight in has carried past the faller since the start */
  function outside(f, e) { return (at(f, f.span).v - e.v) * f.unit; }
  /* Outside light also splits at the fork, by the sign of its own P. Whichever side the faller is on, the light on the other
     side is met head on. For an even glow of density rho from the whole sky, the density the faller meets, t before the end, is
       rho * I / (pi D^2 t^2),   I = sum of |P| over the head-on light that gets in, in the plane (X, Y) = (sqrt(Q'), L/sin - a sin)
     so the heat that has landed is rho c I / (pi D^2 t). rho c for the afterglow of the Big Bang is 1.2509e-5 W/m^2.
     The light that gets in fills a shape whose edge is set by the paths that circle the hole for ever, one for each radius r:
       a L = r^2 + a^2 - 2 r D(r)/(r - 1),   X^2 + Y^2 = 4 r^2 D(r)/(r - 1)^2
     Returns the time left, in seconds, when the heat reaches SCORCH, enough for a deep burn; 0 if no such light gets in. */
  var GLOW = 1.2509e-5, SCORCH = 3.5e5;
  function burn(f) {
    if (f.burn !== undefined) return f.burn;
    if (!f.a) return f.burn = 0;
    var u = f.um * Math.sin(f.phase), sn = Math.sqrt(1 - u * u), i, best = 0, mid = 0, A = f.rp * (1 + 1e-12), B = 4.2, n = 200, sum = 0;
    function dd(r) { return (r - f.rp) * (r - f.rm); }
    function L(r) { return (r * r + f.a * f.a - 2 * r * dd(r) / (r - 1)) / f.a; }
    function X2(r) { var Y = L(r) / sn - f.a * sn; return 4 * r * r * dd(r) / ((r - 1) * (r - 1)) - Y * Y; }
    function edge(a, b, test) { for (var k = 0; k < 60; k++) { var m = (a + b) / 2; if (test(m)) a = m; else b = m; } return a; }   // test holds at a, not at b
    for (i = 1; i < 400; i++) { var r = A + (B - A) * i / 400, x = X2(r); if (x > best) { best = x; mid = r; } }
    if (!best) return f.burn = 0;
    function inside(r) { return X2(r) > 0; }
    function up(r) { return f.rm * f.rm + f.a * f.a - f.a * L(r) < 0; }                                 // this light leans to the bright side; L falls as r grows
    var lo = edge(mid, A, inside), hi = edge(mid, B, inside), cut = !up(lo) ? lo : up(hi) ? hi : edge(lo, hi, up), from = f.bright ? cut : lo, to = f.bright ? hi : cut;
    if (to - from < 1e-14) return f.burn = 0;
    for (i = 0; i < n; i++) {
      var t = Math.PI * (i + 0.5) / n, q = (from + to) / 2 - (to - from) / 2 * Math.cos(t), z = X2(q);
      if (z > 0) sum += Math.sqrt(z) * Math.abs(f.rm * f.rm + f.a * f.a - f.a * L(q)) * Math.abs(dd(q) / ((q - 1) * (q - 1)) - q) * Math.sin(t);
    }
    sum *= 2 * Math.PI / n * (to - from) / (f.a * sn);
    return f.burn = GLOW * sum / (Math.PI * f.D * f.D) * f.unit * f.unit / SCORCH;
  }
  /* the page alternates the two sides of the fork, so odd and even hours differ */
  function forHour(h) { var n = ((h * 6180339 + 1234567) % TOTAL + TOTAL) % TOTAL; while (make(n).bright !== (((h % 2) + 2) % 2 === 1)) n = (n + 1) % TOTAL; return n; }

  root.Inner = { TOTAL: TOTAL, FALL: FALL, HOUR: HOUR, SLOW: SLOW, C: C, STOP: STOP, PLANCK: PLANCK, SUN: SUN, KM: KM, make: make, state: state, outside: outside, burn: burn, forHour: forHour, hash: hash, leftAt: leftAt, P: P, RR: RR, w0: w0 };
})(typeof window === 'undefined' ? globalThis : window);
