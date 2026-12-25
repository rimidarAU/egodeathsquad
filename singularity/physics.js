/* One fall into a black hole, worked out from its number (0 to 9,999,999).
   simulate.c does the same sums for all ten million; the two must stay in step.

   Units: the hole's mass is 1, so lengths are GM/c^2 and times are GM/c^3.
   Holes: Schwarzschild (simple), Kerr (spinning), Kerr-Newman (spinning and charged).
   The faller is neutral and starts at rest a very long way off, which keeps them at a fixed angle from the axis:
     dr/dtau = -s R / S,   s^2 = 2r - q^2,   R^2 = r^2 + a^2,   S = r^2 + a^2 cos^2(angle)
   The fall ends at r = 0 in a simple hole, and at the inner horizon in the others.
   The start is the height from which that end is exactly 3300 seconds away on the faller's own watch. */
(function (root) {
  'use strict';
  var TOTAL = 10000000, FALL = 3300, HOUR = 3600, SUN = 4.925490947e-6, KM = 1.476625038, STEPS = 96;

  function hash(n, k) {                       // the same 32-bit scramble as simulate.c
    var h = Math.imul((n ^ Math.imul(k + 1, 0x9e3779b9)) | 0, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  function rate(f, r) {                       // dtau/dr, going outward
    var s = Math.sqrt(2 * r - f.q * f.q), R = Math.sqrt(r * r + f.a * f.a);
    return (r * r + f.a * f.a * f.c * f.c) / (s * R);
  }
  function make(n) {
    var u = hash(n, 0), f = { n: n, kind: u < 0.7 ? 0 : u < 0.9 ? 1 : 2, a: 0, q: 0 };
    f.mass = 1e7 * Math.pow(15, hash(n, 1));                                  // in Suns
    if (f.kind === 1) f.a = 0.3 + 0.65 * hash(n, 2);
    if (f.kind === 2) { f.a = 0.3 + 0.5 * hash(n, 2); f.q = 0.2 + 0.3 * hash(n, 3); }
    f.c = (0.12 + 0.6 * hash(n, 4)) * (hash(n, 5) < 0.5 ? -1 : 1);            // cosine of the angle from the axis
    f.look = hash(n, 6);
    var d = Math.sqrt(1 - f.a * f.a - f.q * f.q);
    f.rh = 1 + d; f.end = f.kind ? 1 - d : 0; f.unit = f.mass * SUN; f.T = FALL / f.unit;
    /* add up the time from the end outward, with r = end + x^2 so that the sum is smooth, by Simpson's rule */
    var top = 2 * Math.pow(0.75 * f.T, 2 / 3) + 3, dx = Math.sqrt(top - f.end) / STEPS, i, t = 0;
    f.r = [f.end]; f.t = [0];
    var g0 = 0;
    for (i = 1; i <= STEPS; i++) {
      var x1 = i * dx, xm = x1 - dx / 2, g1 = 2 * x1 * rate(f, f.end + x1 * x1), gm = 2 * xm * rate(f, f.end + xm * xm);
      t += dx / 6 * (g0 + 4 * gm + g1); g0 = g1;
      f.r.push(f.end + x1 * x1); f.t.push(t);
    }
    f.dx = dx;
    f.start = radius(f, 0);
    f.cross = FALL - left(f, f.rh) * f.unit;                                  // seconds after the hour
    return f;
  }
  /* time left on the watch, in units of mass, from radius r */
  function left(f, r) {
    var x = Math.sqrt(Math.max(0, r - f.end)), i = Math.min(STEPS - 1, Math.floor(x / f.dx)), x0 = i * f.dx, h = x - x0;
    function g(y) { return y ? 2 * y * rate(f, f.end + y * y) : 0; }
    return f.t[i] + h / 6 * (g(x0) + 4 * g(x0 + h / 2) + g(x));
  }
  /* radius at a given second of the hour */
  function radius(f, sec) {
    var want = Math.max(0, FALL - sec) / f.unit, lo = 0, hi = STEPS;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (f.t[m] <= want) lo = m; else hi = m; }
    var x = (lo + (want - f.t[lo]) / (f.t[hi] - f.t[lo])) * f.dx;
    for (var k = 0; k < 3 && x > 1e-9; k++) {
      var r = f.end + x * x; x = Math.max(1e-9, x - (left(f, r) - want) / (2 * x * rate(f, r)));
    }
    return f.end + x * x;
  }
  /* Each hour plays a different fall: this steps through all ten million before any repeats. */
  function forHour(h) { return ((h * 6180339 + 1234567) % TOTAL + TOTAL) % TOTAL; }

  root.Fall = { TOTAL: TOTAL, FALL: FALL, HOUR: HOUR, KM: KM, make: make, radius: radius, left: left, forHour: forHour, hash: hash };
})(typeof window === 'undefined' ? globalThis : window);
