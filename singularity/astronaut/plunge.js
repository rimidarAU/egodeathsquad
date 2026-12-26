/* One astronaut, 300 kg, falling towards one pair of neutron stars, worked out from the number of the run (0 to 9,999,999).
   The pair itself is run number n of The Neutron Lens (../neutron/merge.js). simulate.c does the same sums for all ten million; the two must stay in step.

   Units inside: km, with G = c = 1. Time 0 is the moment the stars touch.
   Before the collapse  the astronaut is let go at rest 52 minutes before contact and falls freely towards the pair's whole mass M (exact fall in Schwarzschild's space).
                        A tiny sideways drift turns the path a little; its effect on the timing (a fifth of a millisecond or so) is left out here.
   News                 light and gravity both take time to arrive: lag = r + 2M ln((r - 2M)/(2R - 2M)), slowed by gravity outside the touching pair (2R). Everything the astronaut sees happened that long ago.
   After the news       free fall in the space of the finished hole (Kerr-Newman, Kerr-Schild coordinates, hole's mass = 1), stepped with Runge-Kutta to a little above its inner horizon.
   The astronaut carries no charge, so the stars' charges act only through the pair's timing and the hole they leave. */
(function (root) {
  'use strict';
  var P = root.Pair, MASS = 300, TALL = 1.9, C = P.C, FALL = P.REAL * C, STEP = 0.04;

  /* time to fall from rest at r0 to r: far-away clock, then the astronaut's own watch */
  function clock(M, r0, r) { var k = Math.sqrt(r0 / (2 * M) - 1), g = Math.sqrt(Math.max(0, r0 / r - 1)), n = 2 * Math.atan(g); return 2 * M * (Math.log((k + g) / (k - g)) + k * (n + r0 / (4 * M) * (n + Math.sin(n)))); }
  function watch(M, r0, r) { var n = 2 * Math.atan(Math.sqrt(Math.max(0, r0 / r - 1))); return Math.sqrt(r0 * r0 * r0 / (8 * M)) * (n + Math.sin(n)); }
  function lag(M, R, r) { return r + 2 * M * Math.log((r - 2 * M) / (2 * R - 2 * M)); }

  /* Kerr-Newman, mass 1. x: place. k: momentum, k0 its time part. o: dx, dk, dt, r */
  function slope(a, q, x, k, k0, o) {
    var w = x[0] * x[0] + x[1] * x[1] + x[2] * x[2] - a * a, r2 = 0.5 * (w + Math.sqrt(w * w + 4 * a * a * x[2] * x[2])), r = Math.sqrt(r2), A = r2 + a * a, D = r2 * r2 + a * a * x[2] * x[2];
    var l0 = (r * x[0] + a * x[1]) / A, l1 = (r * x[1] - a * x[0]) / A, l2 = x[2] / r, nu = r2 * (2 * r - q * q), f = nu / D, S = -k0 + l0 * k[0] + l1 * k[1] + l2 * k[2];
    var g0 = x[0] * r * r2 / D, g1 = x[1] * r * r2 / D, g2 = x[2] * r * A / D, p = x[0] * k[0] + x[1] * k[1], Q = x[1] * k[0] - x[0] * k[1];
    var Sr = p / A - 2 * r * (r * p + a * Q) / (A * A) - x[2] * k[2] / r2, fr = (6 * r2 - 2 * q * q * r) / D - nu * 4 * r * r2 / (D * D), h = 0.5 * S * S, e = f * S;
    o[0] = k[0] - e * l0; o[1] = k[1] - e * l1; o[2] = k[2] - e * l2;
    o[3] = h * fr * g0 + e * ((r * k[0] - a * k[1]) / A + Sr * g0); o[4] = h * fr * g1 + e * ((r * k[1] + a * k[0]) / A + Sr * g1); o[5] = h * (fr * g2 - nu * 2 * a * a * x[2] / (D * D)) + e * (k[2] / r + Sr * g2);
    o[6] = -k0 + e; o[7] = r;
  }

  /* the hole the stars leave, worked out here from the published formula (Barausse & Rezzolla 2009, stars turning along or against the orbit; made for merging black holes, so an estimate).
     The charge is compared with the hole's own mass, which is a little less than the stars' */
  function mend(f) {
    var a = f.a, b = f.b, big = a.m >= b.m ? a : b, small = big === a ? b : a, q = small.m / big.m, e = f.eta, c = (big.chi + small.chi * q * q) / (1 + q * q);
    f.hole = { m: f.hole.m, a: c + c * e * (-0.1229 * c + 0.4537 * e - 2.8904) + e * (2 * Math.sqrt(3) - 3.5171 * e + 2.5763 * e * e), q: (a.q * a.m + b.q * b.m) / (f.hole.m * P.SUN) }; return f;
  }
  function make(n) {
    var f = mend(P.make(n)), M = f.M, R = f.R, u = function (k) { return P.hash(n, 900 + k); }, s = { n: n, pair: f }, i, m, lo, hi;
    s.at = 500 + 700 * u(0);                                                      // km from the middle when the stars touch
    s.lat = Math.asin(2 * u(1) - 1); s.lon = 2 * Math.PI * u(2);                  // any direction, all equally likely
    s.spin = 2.4 * M * Math.sqrt(u(3)); s.way = 2 * Math.PI * u(4);               // sideways drift, as angular momentum per kg; up to 2.4 M is always caught
    lo = 1e5; hi = 1e7; for (i = 0; i < 60; i++) { m = (lo + hi) / 2; if (clock(M, m, s.at) > FALL) hi = m; else lo = m; } s.start = (lo + hi) / 2;
    s.base = clock(M, s.start, s.at);
    s.time = function (r) { return clock(M, s.start, r) - s.base; };
    s.lag = function (r) { return lag(M, R, r); };
    function news(when) { var a = 60, b = 1400, j, c; for (j = 0; j < 50; j++) { c = (a + b) / 2; if (s.time(c) - lag(M, R, c) > when) a = c; else b = c; } return (a + b) / 2; }
    s.rTouch = news(0); s.rHole = news(f.wait * 1e-3 * C);                        // where the astronaut is when contact, and then the collapse, come into view
    s.tTouch = s.time(s.rTouch); s.tHole = s.time(s.rHole);
    s.drift = s.spin / s.start * C * 1000;                                        // m/s at the start
    var cl = Math.cos(s.lat), sl = Math.sin(s.lat), co = Math.cos(s.lon), so = Math.sin(s.lon);
    s.dir = [cl * co, cl * so, sl]; s.north = [-sl * co, -sl * so, cl]; s.east = [-so, co, 0];
    s.side = [0, 1, 2].map(function (j) { return Math.cos(s.way) * s.east[j] + Math.sin(s.way) * s.north[j]; });
    /* the plunge */
    var h = f.hole.m * P.SUN, a = f.hole.a, q = f.hole.q, r = s.rHole, E2 = 1 - 2 * M / s.start, vr = -Math.sqrt(E2 - (1 - 2 * M / r) * (1 + s.spin * s.spin / (r * r))), vt = s.spin / r;
    s.unit = h; s.rp = 1 + Math.sqrt(1 - a * a - q * q); s.end = Math.max(0.34, (2 - s.rp) * 1.2);
    var x = s.dir.map(function (d) { return d * r / h; }), v = s.dir.map(function (d, j) { return d * vr + s.side[j] * vt; }), o = [], y, rr = r / h;
    slope(a, q, x, [0, 0, 0], -1, o); rr = o[7];
    var A = rr * rr + a * a, l = [(rr * x[0] + a * x[1]) / A, (rr * x[1] - a * x[0]) / A, x[2] / rr], F = rr * rr * (2 * rr - q * q) / (rr * rr * rr * rr + a * a * x[2] * x[2]);
    var ls = l[0] * v[0] + l[1] * v[1] + l[2] * v[2], G = 1 + v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + F * ls * ls, B = F * ls, ut = (B + Math.sqrt(B * B + (1 - F) * G)) / (1 - F);
    var k = v.map(function (z, j) { return z + F * (ut + ls) * l[j]; }), k0 = -ut + F * (ut + ls), tau = 0, t = 0;
    var path = [], o1 = [], o2 = [], o3 = [], o4 = [], X = [0, 0, 0], K = [0, 0, 0], d, j;
    function shift(o, z) { for (j = 0; j < 3; j++) { X[j] = x[j] + z * o[j]; K[j] = k[j] + z * o[j + 3]; } }
    for (i = 0; i < 600; i++) {
      slope(a, q, x, k, k0, o1); path.push({ r: o1[7], x: x.slice(), k: k.slice(), v: [o1[6], o1[0], o1[1], o1[2]], tau: tau, t: t });
      if (o1[7] < s.end) break;
      d = STEP * o1[7] / Math.sqrt(Math.max(2 / o1[7], o1[0] * o1[0] + o1[1] * o1[1] + o1[2] * o1[2])); shift(o1, d / 2); slope(a, q, X, K, k0, o2); shift(o2, d / 2); slope(a, q, X, K, k0, o3); shift(o3, d); slope(a, q, X, K, k0, o4);
      for (j = 0; j < 3; j++) { x[j] += d / 6 * (o1[j] + 2 * o2[j] + 2 * o3[j] + o4[j]); k[j] += d / 6 * (o1[j + 3] + 2 * o2[j + 3] + 2 * o3[j + 3] + o4[j + 3]); }
      t += d / 6 * (o1[6] + 2 * o2[6] + 2 * o3[6] + o4[6]); tau += d;
    }
    s.path = path; s.k0 = k0; s.caught = path[path.length - 1].r < s.end;
    s.cross = tauAt(s, s.rp); s.last = tauAt(s, s.end);                           // on the astronaut's watch since the news, in units of the hole's mass
    s.toEdge = (watch(M, s.start, s.rHole) - watch(M, s.start, s.rTouch) + s.cross * h) / C * 1e3;  // ms, from seeing contact to crossing the horizon
    s.lost = (clock(M, s.start, s.rTouch) - watch(M, s.start, s.rTouch)) / C * 1e3;                 // ms the astronaut's watch falls behind by then
    s.speedTouch = speed(s, s.rTouch); s.pullTouch = stretch(M, s.rTouch); s.wave = ripple(s, 0, s.rTouch);
    return s;
  }
  function index(s, r) { var p = s.path, i = 0; while (i < p.length - 2 && p[i + 1].r > r) i++; return i; }
  function tauAt(s, r) { var p = s.path, i = index(s, r), a = p[i], b = p[i + 1], z = (Math.log(a.r) - Math.log(r)) / (Math.log(a.r) - Math.log(b.r)); return a.tau + z * (b.tau - a.tau); }
  /* during the plunge, at r in units of the hole's mass: place and four-velocity */
  function plunge(s, r) {
    var p = s.path, i = index(s, r), a = p[i], b = p[i + 1], z = Math.max(0, Math.min(1, (Math.log(a.r) - Math.log(r)) / (Math.log(a.r) - Math.log(b.r)))), h = b.tau - a.tau, x = [0, 1, 2].map(function (j) {
      var c = b.x[j] - a.x[j], d = a.v[j + 1] * h, e = b.v[j + 1] * h; return a.x[j] + z * (d + z * (3 * c - 2 * d - e + z * (d + e - 2 * c))); }), k = a.k.map(function (g, j) { return g + z * (b.k[j] - g); }), o = [];
    slope(s.pair.hole.a, s.pair.hole.q, x, k, s.k0, o); return { x: x, v: [o[6], o[0], o[1], o[2]], r: o[7], tau: a.tau + z * h };
  }
  /* before the news: distance at time t (km of light travel) after contact */
  function where(s, t) { var lo = 20, hi = s.start, i, m; for (i = 0; i < 60; i++) { m = (lo + hi) / 2; if (s.time(m) > t) lo = m; else hi = m; } return (lo + hi) / 2; }
  function speed(s, r) { var M = s.pair.M; return Math.sqrt(Math.max(0, 1 - (1 - 2 * M / r) / (1 - 2 * M / s.start))); }      // against someone hovering there, 1 = light
  function stretch(M, r) { return MASS * 2 * M * C * C / (r * r * r) * TALL / 8; }                                     // newtons at the waist, for an even 300 kg, 1.9 m, pointing at the stars
  /* the gravitational wave: the most it lengthens 1.9 m, in mm. left: seconds before contact when it set out */
  function ripple(s, left, r) { var f = s.pair, v = P.state(f, left).v, z = Math.sin(s.lat); return (1 + z * z) * f.eta * f.g13 * f.g13 * f.M * v * v / r * TALL * 1000; }
  root.Plunge = { MASS: MASS, TALL: TALL, make: make, where: where, speed: speed, stretch: stretch, ripple: ripple, plunge: plunge, clock: clock, watch: watch, tauAt: tauAt };
})(typeof window === 'undefined' ? globalThis : window);
