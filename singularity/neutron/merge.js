/* One pair of neutron stars, from 52 minutes before they touch to the black hole, worked out from its number (0 to 9,999,999).
   simulate.c does the same sums for all ten million; the two must stay in step.

   Units inside: km, with G = c = 1 (one Sun = 1.4766 km). You are star 1.
   Path: circular orbits that shrink as waves carry energy away. With v = (M x orbital rate)^(1/3), and x = v^2,
     dv/dt = (32/5)(eta/M) v^9 g^(2/3) [ B(v) + Lq^2/4 ]  +  (2/3)(eta/M) (l1 - l2)^2 v^7
   B      TaylorT4 to order 3.5 (Boyle et al. 2007), plus spin-orbit and spin-spin terms, plus the leading tidal term (Vines et al. 2011).
   l1,l2  electric charge per unit mass, 1 being the most a black hole could hold. Leading order only: g = 1 - l1 l2 weakens or strengthens the pull,
          Lq = (l1 m2 + l2 m1)/M gives the electric quadrupole waves, and the last term is the electric dipole waves.
   Separation r = M g^(1/3) / v^2. The stars touch when r = R1 + R2. The sums run backwards from there, so contact always lands on minute 52.
   Star structure: moment of inertia, Lattimer & Schutz 2005; tidal response and spin flattening, Yagi & Yunes 2017.
   Only pairs heavy enough to collapse at once are used: Bauswein et al. 2013, with a small allowance for spin. */
(function (root) {
  'use strict';
  var TOTAL = 10000000, REAL = 3120, TOUCH = 3240, FALL = 3300, HOUR = 3600, LAST = 0.04, SUN = 1.476625038, C = 299792.458, H = 0.02, PI = Math.PI;

  function hash(n, k) {
    var h = Math.imul((n ^ Math.imul(k + 1, 0x9e3779b9)) | 0, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h = Math.imul(h ^ (h >>> 16), 0x27d4eb2f);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }
  /* 0 simple, 1 rotating, 2 charged, 3 both. Groups: 40% both simple, 40% anything, 10% neither simple, 10% both of everything */
  function groupOf(n) { var u = hash(n, 0); return u < 0.4 ? 0 : u < 0.8 ? 1 : u < 0.9 ? 2 : 3; }
  function typeOf(g, u) { return g === 0 ? 0 : g === 1 ? Math.floor(4 * u) : g === 2 ? 1 + Math.floor(3 * u) : 3; }

  function star(n, k, type, ms, R) {
    var m = ms * SUN, c = m / R, s = ms / R, I = 0.237 * m * R * R * (1 + 4.2 * s + 90 * s * s * s * s);      // km^3
    var spin = type & 1 ? (30 + 686 * hash(n, k)) * (hash(n, k + 1) < 0.5 ? -1 : 1) : 0;                       // turns a second; minus is against the orbit
    var ln = (0.0355 - Math.sqrt(0.0355 * 0.0355 - 4 * 0.000705 * (0.36 - c))) / (2 * 0.000705);
    return { type: type, ms: ms, m: m, R: R, spin: spin, chi: I * 2 * PI * spin / C / (m * m), tide: Math.exp(ln),
      quad: Math.exp(0.194 + ln * (0.0936 + ln * (0.0474 + ln * (-0.00421 + ln * 0.000123)))),
      q: type & 2 ? (0.05 + 0.25 * hash(n, k + 2)) * (hash(n, k + 3) < 0.5 ? -1 : 1) : 0 };
  }
  function make(n) {
    var g = groupOf(n), t1 = typeOf(g, hash(n, 1)), t2 = typeOf(g, hash(n, 2)), top = 2.05 + 0.3 * hash(n, 3), R = 11.2 + 1.8 * hash(n, 4), k, a, b, need;
    var limit = (2.38 - 3.606 * top * SUN / R) * top;
    for (k = 0; k < 400; k++) {
      a = star(n, 5, t1, 1.2 + (0.95 * top - 1.2) * hash(n, 20 + 2 * k), R); b = star(n, 9, t2, 1.2 + (0.95 * top - 1.2) * hash(n, 21 + 2 * k), R);
      need = limit * (1 + 0.1 * Math.max(0, (a.ms * a.chi + b.ms * b.chi) / (a.ms + b.ms)));
      if (a.ms + b.ms > need) break;
    }
    var M = a.m + b.m, X = a.m / M, Y = b.m / M, e = X * Y, ge = 1 - a.q * b.q, g13 = Math.cbrt(ge), L = a.q * Y + b.q * X, D = a.q - b.q;
    var f = { n: n, group: g, a: a, b: b, M: M, eta: e, limit: need, tries: k + 1, R: R, top: top, g13: g13, look: hash(n, 13) };
    f.k = [-743 / 336 - 11 / 4 * e,
      4 * PI - ((113 / 12 * X * X + 25 / 4 * e) * a.chi + (113 / 12 * Y * Y + 25 / 4 * e) * b.chi),
      34103 / 18144 + 13661 / 2016 * e + 59 / 18 * e * e + 79 / 8 * e * a.chi * b.chi + (5 * a.quad + 1 / 16) * X * X * a.chi * a.chi + (5 * b.quad + 1 / 16) * Y * Y * b.chi * b.chi,
      -(4159 / 672 + 189 / 8 * e) * PI,
      16447322263 / 139708800 - 1712 / 105 * 0.5772156649015329 + 16 / 3 * PI * PI + (451 / 48 * PI * PI - 56198689 / 217728) * e + 541 / 896 * e * e - 5605 / 2592 * e * e * e - 856 / 105 * Math.log(16),
      (-4415 / 4032 + 358675 / 6048 * e + 91495 / 1512 * e * e) * PI,
      6 * ((12 - 11 * X) * X * X * X * X * a.tide + (12 - 11 * Y) * Y * Y * Y * Y * b.tide)];
    f.w = 32 / 5 * e / M * g13 * g13; f.em = L * L / 4; f.dip = 2 / 3 * e / M * D * D;
    f.vc = Math.sqrt(M * g13 / (2 * R));
    /* tables of time and angle left, at equal steps of ln v going back from contact */
    var T = REAL * C, u = Math.log(f.vc), i, p0 = slope(f, u), p1, p2, t = 0, ph = 0, tt = [0], pp = [0], dt = [p0[0]], dp = [p0[1]];
    for (i = 0; t < T && i < 400; i++) {
      p1 = slope(f, u - H / 2); p2 = slope(f, u - H); t += H / 6 * (p0[0] + 4 * p1[0] + p2[0]); ph += H / 6 * (p0[1] + 4 * p1[1] + p2[1]);
      u -= H; p0 = p2; tt.push(t); pp.push(ph); dt.push(p0[0]); dp.push(p0[1]);
    }
    f.t = tt; f.p = pp; f.dt = dt; f.dp = dp; f.N = i;
    /* the hole: spin from a formula made for merging black holes (Barausse & Rezzolla 2009), mass less the energy lost by contact. Estimates */
    var q = Math.min(a.m, b.m) / Math.max(a.m, b.m), c1 = a.m >= b.m ? a.chi : b.chi, c2 = a.m >= b.m ? b.chi : a.chi, s = (c1 + c2 * q * q) / (1 + q * q), x = f.vc * f.vc;
    var hm = (a.ms + b.ms) * (1 - 0.5 * e * g13 * g13 * x * (1 - (9 + e) / 12 * x));                       // the charge is compared with the hole's own mass
    f.hole = { m: hm, a: s + s * e * (-0.1229 * s + 0.4537 * e - 2.8904) + e * (2 * Math.sqrt(3) - 3.5171 * e + 2.5763 * e * e), q: (a.q * a.m + b.q * b.m) / (hm * SUN) };
    /* a guess: heavier pairs go under sooner. Milliseconds from touching to the start of the final collapse */
    f.wait = 0.5 + 1.2 * Math.exp(-((a.ms + b.ms) / need - 1) / 0.08);
    return f;
  }
  function slope(f, u) {
    var v = Math.exp(u), x = v * v, x2 = x * x, k = f.k, B = 1 + x * k[0] + x * v * k[1] + x2 * k[2] + x2 * v * k[3] + x2 * x * (k[4] - 856 / 105 * 2 * u) + x2 * x * v * k[5] + x2 * x2 * x * k[6];
    var g = 1 / (x2 * x * (f.w * x * (B + f.em) + f.dip));                  // v / (dv/dt), in km
    return [g, g * v * x / f.M];
  }
  function cub(y, d, i, x) { var c = y[i + 1] - y[i], a = d[i] * H, b = d[i + 1] * H; return y[i] + x * (a + x * (3 * c - 2 * a - b + x * (a + b - 2 * c))); }
  /* everything about the orbit, left seconds before contact */
  function state(f, left) {
    var T = left * C, lo = 0, hi = f.N, m, k, a = 0, b = 1, v;
    while (hi - lo > 1) { m = (lo + hi) >> 1; if (f.t[m] <= T) lo = m; else hi = m; }
    for (k = 0; k < 45; k++) { m = (a + b) / 2; if (cub(f.t, f.dt, lo, m) <= T) a = m; else b = m; }
    v = f.vc * Math.exp(-(lo + a) * H);
    return { left: left, v: v, r: f.M * f.g13 / (v * v), turns: C * v * v * v / f.M / (2 * PI), phase: cub(f.p, f.dp, lo, a) };   // km, turns a second, radians still to go
  }
  function leftAt(sec) { return sec < REAL ? REAL - sec : sec < TOUCH ? LAST * (TOUCH - sec) / (TOUCH - REAL) : 0; }
  function forHour(h) { return ((h * 6180339 + 7654321) % TOTAL + TOTAL) % TOTAL; }
  root.Pair = { TOTAL: TOTAL, REAL: REAL, TOUCH: TOUCH, FALL: FALL, HOUR: HOUR, LAST: LAST, SUN: SUN, C: C, make: make, state: state, leftAt: leftAt, forHour: forHour, hash: hash, groupOf: groupOf };
})(typeof window === 'undefined' ? globalThis : window);
