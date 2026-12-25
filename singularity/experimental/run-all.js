/* Runs all ten thousand falls and merges them.  node run-all.js > merged.js  (about 10 seconds)
   It uses inner.js, the same file the page uses. It stops with an error if any fall breaks a rule it must obey. */
'use strict';
require('./inner.js');
var I = globalThis.Inner, CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
var C1 = 91, C2 = 81, ROWS = 60, count = [0, 0, 0], bright = [0, 0, 0], maps = [], forks = [], cross = [], days = [], still = [], shift = [], planck = [], mass = [], n, i, k;
for (k = 0; k < 4; k++) { maps.push(new Float64Array(C1 * ROWS)); forks.push(new Float64Array(C2 * ROWS)); cross.push([]); }
function must(ok, why) { if (!ok) throw new Error('fall ' + n + ': ' + why); }
function pc(a) { a.sort(function (x, y) { return x - y; }); return [0, 0.05, 0.5, 0.95, 1].map(function (p) { return +a[Math.round(p * (a.length - 1))].toPrecision(5); }); }
for (n = 0; n < I.TOTAL; n++) {
  var f = I.make(n), last = Infinity, e;
  must(f.tries < 400, 'no path found'); must(f.cross > 0 && f.cross < I.SLOW, 'horizon crossing out of range');
  count[f.kind]++; if (f.bright) bright[f.kind]++; cross[3].push(f.cross); cross[f.kind].push(f.cross); mass.push(f.mass);
  for (i = 0; i < C1; i++) {
    e = I.state(f, i * 30); must(e.s < last && e.s > 0, 'not falling at ' + i * 30); last = e.s;
    var b = Math.min(ROWS - 1, Math.floor(e.s / f.D / 1.5 * ROWS)); maps[3][i * ROWS + b]++; maps[f.kind][i * ROWS + b]++;
  }
  must(Math.abs(I.state(f, f.cross).s / f.D - 1) < 1e-6, 'crossing time wrong');
  for (i = 0; i < C2; i++) {
    e = I.state(f, I.SLOW + (I.STOP - I.SLOW) * i / (C2 - 1)); must(e.s <= last && e.w0 > 0 && isFinite(e.w0), 'bad light shift'); last = e.s;
    b = Math.max(0, Math.min(ROWS - 1, Math.floor((Math.log10(e.w0) + 2) / 50 * ROWS))); forks[3][i * ROWS + b]++; forks[f.kind][i * ROWS + b]++;
  }
  if (f.bright) { days.push(I.outside(f, e) / 86400); shift.push(Math.log10(e.w0)); var lo = I.SLOW, hi = I.STOP; while (hi - lo > 0.01) { var m = (lo + hi) / 2; if (I.state(f, m).w0 * 6.34e-4 < 1.22e28) lo = m; else hi = m; } planck.push(lo); }
  else still.push(e.w0);
}
function pack(g, cols) { var s = ''; for (var c = 0; c < cols; c++) { var t = 0, j; for (j = 0; j < ROWS; j++) t += g[c * ROWS + j]; for (j = 0; j < ROWS; j++) s += CODE[Math.min(63, Math.round(63 * Math.sqrt(Math.min(1, 6 * g[c * ROWS + j] / (t || 1)))))]; } return s; }
console.log('/* Made by run-all.js: ' + I.TOTAL + ' falls, merged. Lists of five are lowest, 5%, middle, 95%, highest.\n   maps: every 30 s to minute 45, by height above the inner horizon. forks: minute 45 to the end, by outside light shift, 10^-2 to 10^48. */\nwindow.MERGED = ' + JSON.stringify({
  total: I.TOTAL, rows: ROWS, c1: C1, c2: C2, count: count, bright: bright, cross: cross.map(pc), mass: pc(mass), brightDays: pc(days), brightShift: pc(shift), planck: pc(planck), stillShift: pc(still),
  maps: maps.map(function (g) { return pack(g, C1); }), forks: forks.map(function (g) { return pack(g, C2); })
}, null, 1) + ';');
