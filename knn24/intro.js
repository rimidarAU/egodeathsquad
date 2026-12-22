/* KNN: the hourly opening titles, drawn live on a canvas and timed to a track of 116 seconds.
   Shared by /knn24/ ('news'), /knn24/tv/ ('news'), /knn24/opinion/ ('opinion') and /knn24/specialreport/
   ('special': the news titles, until the anchors insist that they stop halfway through).
   They run from the top of the hour on the same clock as everything else, so every device is on the same frame.
   The track: a quiet opening, the beat from 0:49.1 (77.5 a minute), a last hit at 1:40.2, and a long fade.
   With reduced motion asked for, each scene is shown as a still. */
(function () {
  'use strict';

  var LENGTH = 116, BEAT = 60 / 77.5, DROP = 49.1, HIT = 100.2;
  var BREAK = 58.4, SPECIAL_END = 71;          // the special report: the first objection, and the studio's return
  function beat(n) { return DROP + n * BEAT; }

  var NAVY = '#0a1734', YELLOW = '#ffd23a', PINK = '#ff2d95', CYAN = '#19e3ff', RED = '#d91e18', LIME = '#c8ff2e';
  var PLUM = '#2a0f2e', EMBER = '#ff7a1a', PAPER = '#f3ead6', INK = '#2a1a22';
  var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- small tools ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ramp(x, a, b) { return clamp((x - a) / (b - a), 0, 1); }
  function ease(x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function hash(n) { var h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  var g = null, W = 0, H = 0, u = 0;            // the canvas, its size, and a unit: a sixteenth of the picture's safe width

  function poly(pts, fill) {
    g.beginPath();
    for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]);
    g.closePath();
    g.fillStyle = fill;
    g.fill();
  }
  function rect(x, y, w, h, fill) { g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function sky(top, bottom) {
    var s = g.createLinearGradient(0, 0, 0, H);
    s.addColorStop(0, top);
    s.addColorStop(1, bottom);
    rect(0, 0, W, H, s);
  }
  function glow(x, y, r, colour, a) {
    var s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, colour);
    s.addColorStop(1, colour + '00');              // the same colour, gone: fading to black would leave a dark ring
    g.globalAlpha = a;
    rect(x - r, y - r, r * 2, r * 2, s);
    g.globalAlpha = 1;
  }
  function display(size) { return '900 expanded ' + size + 'px Archivo, "Arial Black", sans-serif'; }
  function mono(size) { return '700 ' + size + 'px "Space Mono", Menlo, Consolas, monospace'; }
  /* text no wider than max; returns the size used */
  function text(str, x, y, size, max, fill, align, font) {
    g.font = (font || display)(size);
    var w = g.measureText(str).width;
    if (max && w > max) { size *= max / w; g.font = (font || display)(size); }
    g.textAlign = align || 'left';
    g.textBaseline = 'middle';
    g.fillStyle = fill;
    g.fillText(str, x, y);
    return size;
  }
  /* outlined, slanted lettering with a hard shadow, as in the studio logo */
  function outline(str, x, y, size, colour, line, max) {
    g.save();
    g.translate(x, y);
    g.transform(1, 0, -0.17, 1, 0, 0);
    g.font = display(size);
    var w = g.measureText(str).width;
    if (max && w > max) { size *= max / w; g.font = display(size); }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'miter';
    g.miterLimit = 3;
    g.fillStyle = 'rgba(6,12,30,0.6)';
    g.fillText(str, size * 0.07, size * 0.08);
    g.fillStyle = 'rgba(8,14,34,0.72)';
    g.fillText(str, 0, 0);
    g.strokeStyle = colour;
    g.lineWidth = Math.max(1.5, size * (line || 0.035));
    g.strokeText(str, 0, 0);
    g.restore();
  }
  /* a place caption, bottom left, like a chyron */
  function place(name, note, k, colour) {
    var a = ease(ramp(k, 0.08, 0.2)) * (1 - ramp(k, 0.9, 1)), y = H - u * 1.9, x = Math.max(u * 0.7, W / 2 - u * 7.4);
    if (a <= 0) return;
    g.save();
    g.beginPath();
    g.rect(0, y - u, W * a, u * 3);
    g.clip();
    g.font = display(u * 0.62);
    var w = Math.max(g.measureText(name).width, (g.font = mono(u * 0.34), g.measureText(note).width)) + u * 0.8;
    rect(x, y - u * 0.6, w, u * 1.45, '#fff');
    rect(x, y - u * 0.6, w, u * 0.12, colour);
    text(name, x + u * 0.4, y, u * 0.62, 0, NAVY);
    text(note, x + u * 0.4, y + u * 0.53, u * 0.34, 0, NAVY, 'left', mono);
    g.restore();
  }
  function flash(t, at, a) { if (!still && t >= at && t < at + 0.35) { g.globalAlpha = (a || 0.55) * (1 - (t - at) / 0.35); rect(0, 0, W, H, '#fff'); g.globalAlpha = 1; } }
  /* slow slanted bands behind the fast half */
  function bands(t, a, b) {
    rect(0, 0, W, H, a);
    var s = u * 3.2, o = (t * u * 1.1) % (s * 2);
    for (var x = -H - s * 2; x < W + s * 2; x += s * 2) poly([x + o, H, x + o + s, H, x + o + s + H * 0.5, 0, x + o + H * 0.5, 0], b);
  }
  /* the living figures, borrowed from the studio behind the titles */
  function figure(id, x, bottom, h, a) {
    var c = document.getElementById(id);
    if (!c || !c.width) return;
    var w = h * c.width / c.height;
    g.globalAlpha = a === undefined ? 1 : a;
    g.imageSmoothingEnabled = false;
    try { g.drawImage(c, x - w / 2, bottom - h, w, h); } catch (e) { /* not drawn yet */ }
    g.imageSmoothingEnabled = true;
    g.globalAlpha = 1;
  }

  function logoSize() { return Math.min(u * 4.4, H * 0.36); }

  /* ---------- KNN 24 ---------- */
  function newsLogo(y, s, parts) {
    if (parts > 0) outline(parts >= 3 ? 'KNN' : parts === 2 ? 'KN' : 'K', W / 2 - (parts === 1 ? s * 1.15 : parts === 2 ? s * 0.6 : 0), y - s * 0.44, s, YELLOW, 0.03);
    if (parts > 3) outline('24', W / 2 - s * 0.1, y + s * 0.5, s, PINK, 0.036);
  }
  function lowerBar(a, left, badge, colour, ink) {
    var h = u * 1.05, y = H - h * a;
    rect(0, y, W, h + 1, '#fff');
    var side = Math.max(u * 0.6, W / 2 - u * 7.4);
    g.font = display(u * 0.46);
    var w = g.measureText(badge).width + u * 0.7;
    text(left, side, y + h / 2, u * 0.48, W - side * 2 - w - u * 0.5, ink);
    rect(W - side - w, y + h * 0.17, w, h * 0.66, colour);
    text(badge, W - side - w / 2, y + h * 0.52, u * 0.46, 0, '#fff', 'center');
  }

  function orrinBay(t, k) {
    var d = smooth(ramp(k, 0.15, 1)), hz = H * 0.6;
    sky('#050a1c', d > 0.5 ? '#3a2a5c' : '#1b2350');
    glow(W * 0.3, hz, H * 0.9, '#ff8a5c', d * 0.6);
    for (var i = 0; i < 40; i++) rect(hash(i) * W, hash(i + 99) * hz * 0.8, 1.5, 1.5, 'rgba(255,255,255,' + (0.7 * (1 - d) * (0.4 + hash(i + 7))) + ')');
    rect(0, hz, W, H - hz, '#0a1536');
    for (i = 0; i < 26; i++) {
      var y = hz + Math.pow(i / 26, 1.6) * (H - hz), w = (0.3 + hash(i) * 0.8) * u * (1 + i * 0.25);
      var x = ((hash(i * 3) * W + t * u * (0.1 + i * 0.012) * (i % 2 ? 1 : -1)) % (W + w * 2) + W + w * 2) % (W + w * 2) - w;
      rect(x, y, w, Math.max(1, i * 0.12), 'rgba(' + (i % 3 ? '120,160,230' : '255,160,120') + ',' + (0.16 + d * 0.25) + ')');
    }
    var lx = W * 0.7, base = hz + u * 0.5, top = base - u * 5.2, turn = t * 0.75, reach = Math.cos(turn);
    // the beam sweeps the bay
    g.globalAlpha = 0.16 + 0.3 * Math.abs(reach);
    var len = W * 1.1 * reach, spread = u * (0.7 + 1.6 * Math.abs(reach));
    poly([lx, top - u * 0.1, lx + len, top - spread + u * 0.5, lx + len, top + spread + u * 0.5], '#fff3b8');
    g.globalAlpha = 1;
    poly([lx - u * 2.4, base + u * 0.7, lx - u * 1.3, base - u * 0.4, lx + u * 1.2, base - u * 0.5, lx + u * 2.8, base + u * 0.7], '#060b1d');
    var half = function (f) { return u * (0.62 - 0.24 * f); };
    poly([lx - half(0), base - u * 0.3, lx + half(0), base - u * 0.3, lx + half(1), top + u * 0.5, lx - half(1), top + u * 0.5], '#e9e6dc');
    for (i = 0; i < 5; i++) {                       // four stripes, and then the fifth
      var f0 = 0.06 + i * 0.19, f1 = f0 + 0.1, hh = base - u * 0.3 - top - u * 0.5, on = i < 4 ? 1 : ease(ramp(k, 0.62, 0.72));
      if (on) poly([lx - half(f0), base - u * 0.3 - hh * f0, lx - half(f0) + half(f0) * 2 * on, base - u * 0.3 - hh * f0, lx - half(f1) + half(f1) * 2 * on, base - u * 0.3 - hh * f1, lx - half(f1), base - u * 0.3 - hh * f1], RED);
    }
    rect(lx - u * 0.32, top - u * 0.35, u * 0.64, u * 0.85, '#141c3c');
    rect(lx - u * 0.2, top - u * 0.22, u * 0.4, u * 0.5, '#fff3b8');
    poly([lx - u * 0.42, top - u * 0.35, lx, top - u * 0.85, lx + u * 0.42, top - u * 0.35], RED);
    glow(lx, top, u * (1.6 + Math.abs(Math.sin(turn))), '#fff3b8', 0.6);
    var a = ease(ramp(t, 1.4, 3.4)) * (1 - ramp(t, 6.4, 7.6));
    g.globalAlpha = a;
    text('KESSARI REPUBLIC', W / 2, H * 0.82, u * 0.95, W * 0.86, '#fff', 'center');
    g.globalAlpha = 1;
    if (t > 7.2) place('Orrin Bay', 'Five stripes, as of this spring', ramp(t, 7.2, 11.9), CYAN);
  }

  function skyline(seed, base, col, speed, t, lit, scale) {
    var off = t * speed, step = u * 1.5 * scale, first = Math.floor(off / step) - 1;
    for (var i = first; i * step - off < W + step; i++) {
      var h = (1.4 + hash(i * 7 + seed) * 4.6) * u * scale, x = i * step - off, w = step * (0.72 + hash(i + seed) * 0.4);
      rect(x, base - h, w, h + H, col);
      if (hash(i * 5 + seed) > 0.75) rect(x + w * 0.45, base - h - u * 0.6 * scale, u * 0.06, u * 0.6 * scale, col);
      if (!lit) continue;
      var cw = u * 0.3 * scale;
      for (var r = 0; r * cw * 1.7 < h - cw; r++) for (var c = 0; (c + 1) * cw * 1.5 < w - cw * 0.4; c++) {
        var n = hash(i * 131 + r * 17 + c * 5 + seed);
        if (n < lit * 0.6) rect(x + cw * 0.5 + c * cw * 1.5, base - h + cw * 0.7 + r * cw * 1.7, cw * 0.7, cw * 0.9, n < 0.12 ? CYAN : n < 0.3 ? '#ffb45a' : YELLOW);
      }
    }
  }
  function quillmarsh(t, k) {
    sky('#060b22', '#27356e');
    glow(W * 0.5, H, H * 0.9, '#5a4aa0', 0.55);
    var m = W * 0.22;
    g.beginPath(); g.arc(m, H * 0.22, u * 0.9, 0, 7); g.fillStyle = '#e9e6dc'; g.fill();
    skyline(11, H * 0.7, '#101a44', u * 0.12, t, 0, 0.9);
    skyline(42, H * 0.8, '#0b1336', u * 0.3, t, 0.25 + k * 0.7, 1.1);
    // the bell tower, which rings on time
    var bx = W * 0.95 - t * u * 0.42, by = H * 0.86, bh = u * 6.4;
    rect(bx - u * 0.8, by - bh, u * 1.6, bh + H, '#070d28');
    poly([bx - u * 1, by - bh, bx, by - bh - u * 1.7, bx + u * 1, by - bh], '#070d28');
    g.beginPath(); g.arc(bx, by - bh + u * 1.1, u * 0.56, 0, 7); g.fillStyle = '#fff3b8'; g.fill();
    g.strokeStyle = NAVY; g.lineWidth = u * 0.09; g.beginPath(); g.moveTo(bx, by - bh + u * 0.7); g.lineTo(bx, by - bh + u * 1.1); g.lineTo(bx + u * 0.02, by - bh + u * 0.62); g.stroke();
    skyline(77, H * 0.96, '#050920', u * 0.7, t, 0.15 + k * 0.6, 1.25);
    var tx = (t * u * 3.4) % (W + u * 12) - u * 10;     // the late train
    for (var i = 0; i < 5; i++) { rect(tx + i * u * 2, H * 0.93, u * 1.85, u * 0.75, '#1d2b63'); for (var j = 0; j < 4; j++) rect(tx + i * u * 2 + u * (0.15 + j * 0.42), H * 0.93 + u * 0.16, u * 0.3, u * 0.3, '#ffe9a0'); }
    place('Quillmarsh', 'The bell is on time', k, YELLOW);
  }

  function tessing(t, k) {
    sky('#2a4a90', '#c9d6ee');
    var x = W * (0.5 + 0.1 * Math.sin(t * 0.5)), y = H * (0.95 - 0.68 * smooth(k * 1.05)), i, r;
    g.lineWidth = Math.max(1, u * 0.05);
    for (i = 1; i < 9; i++) {                       // isobars, opening out from the balloon
      r = ((i + t * 0.22) % 9) * u * 1.5;
      g.strokeStyle = 'rgba(255,255,255,' + 0.45 * (1 - r / (u * 13.5)) + ')';
      g.beginPath();
      for (var a = 0; a <= 24; a++) { var th = a / 24 * Math.PI * 2, rr = r * (1 + 0.12 * Math.sin(th * 3 + i)); g[a ? 'lineTo' : 'moveTo'](x + Math.cos(th) * rr * 1.25, y + Math.sin(th) * rr); }
      g.stroke();
    }
    var low = H * (0.72 + 0.34 * k);
    [['#5a76ad', 0, 2.6], ['#3a558c', 5, 2], ['#1c2f5e', 9, 1.2]].forEach(function (l, n) {
      var pts = [-u, H + u * 9];
      for (var j = 0; j <= 9; j++) pts.push(-u + j * (W + u * 2) / 9, low + n * u * 1.1 * (1 + k) - hash(j + l[1]) * u * l[2] * 1.4);
      pts.push(W + u, H + u * 9);
      poly(pts, l[0]);
    });
    var ox = W * 0.2, oy = low - u * 1.6;           // the observatory
    rect(ox - u * 0.9, oy, u * 1.8, u * 1.6, '#e9e6dc');
    g.beginPath(); g.arc(ox, oy, u * 0.9, Math.PI, 0); g.fillStyle = '#b9c4da'; g.fill();
    poly([ox - u * 0.1, oy - u * 0.95, ox + u * 0.25, oy - u * 0.9, ox + u * 0.2, oy, ox - u * 0.05, oy], '#1c2f5e');
    // the balloon, in flat facets
    for (i = 0; i < 6; i++) {
      var p = i / 6 * 2 - 1, q = (i + 1) / 6 * 2 - 1, R = u * 1.35;
      poly([x + p * R, y - u * 0.1 * (1 - Math.abs(p)), x + p * R * 0.86, y - R * 0.95, x + p * R * 0.3, y - R * 1.45, x + q * R * 0.3, y - R * 1.45, x + q * R * 0.86, y - R * 0.95, x + q * R, y - u * 0.1 * (1 - Math.abs(q)), x + q * u * 0.12, y + R * 0.95, x + p * u * 0.12, y + R * 0.95],
        ['#d8dcea', '#f6f6f0', '#ffffff', '#f2f0ea', '#dcdce6', '#bcc4d8'][i]);
    }
    g.strokeStyle = '#26345c'; g.beginPath(); g.moveTo(x, y + u * 1.28); g.lineTo(x - Math.sin(t * 1.3) * u * 0.2, y + u * 2.7); g.stroke();
    rect(x - u * 0.28 - Math.sin(t * 1.3) * u * 0.2, y + u * 2.7, u * 0.56, u * 0.5, RED);
    place('Tessing Heights', 'It has gone up. It will come down', k, RED);
  }

  function ferry(t, k) {
    sky('#6f8fc4', '#e8d9c0');
    var hz = H * 0.58, x = -u * 5 + (W * 0.62 + u * 5) * smooth(k * 1.1), y = hz + u * 1.5 + Math.sin(t * 1.4) * u * 0.1, i;
    glow(W * 0.75, H * 0.25, u * 6, '#fff6d8', 0.8);
    for (i = 0; i < 4; i++) rect(W * (0.1 + i * 0.27) + t * u * 0.06, H * (0.14 + hash(i) * 0.2), u * (2 + hash(i + 4) * 2), u * 0.3, 'rgba(255,255,255,0.5)');
    rect(0, hz, W, H - hz, '#2c5a86');
    rect(0, hz, W, u * 0.12, '#8fb4d4');
    rect(x - u * 1.8, y - u * 2.5, u * 3.4, u * 1.1, '#fff');
    rect(x - u * 3, y - u * 1.4, u * 5.4, u * 0.9, '#f3f3ef');
    for (i = 0; i < 6; i++) rect(x - u * 2.7 + i * u * 0.85, y - u * 1.15, u * 0.5, u * 0.38, '#26406e');
    rect(x - u * 1, y - u * 3.6, u * 0.8, u * 1.15, RED);
    rect(x - u * 1, y - u * 3.6, u * 0.8, u * 0.24, NAVY);
    poly([x - u * 3.9, y - u * 0.5, x + u * 4.4, y - u * 0.5, x + u * 3.4, y + u * 0.9, x - u * 3.3, y + u * 0.9], NAVY);
    // the goose, without a ticket
    var gx = x + u * (3.8 - 0.9 * ramp(k, 0.35, 0.85)), gy = y - u * 0.5 - Math.abs(Math.sin(t * 6)) * u * 0.07;
    g.strokeStyle = '#f08a24'; g.lineWidth = u * 0.07; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx, gy - u * 0.3); g.stroke();
    poly([gx - u * 0.4, gy - u * 0.5, gx + u * 0.55, gy - u * 0.75, gx + u * 0.3, gy - u * 0.25, gx - u * 0.25, gy - u * 0.22], '#fff');
    rect(gx - u * 0.4, gy - u * 1.15, u * 0.15, u * 0.7, '#fff');
    rect(gx - u * 0.52, gy - u * 1.3, u * 0.3, u * 0.22, '#fff');
    poly([gx - u * 0.52, gy - u * 1.27, gx - u * 0.78, gy - u * 1.18, gx - u * 0.52, gy - u * 1.12], '#f08a24');
    for (i = 0; i < 16; i++) { var wy = hz + u * 0.5 + i * (H - hz) / 16; rect(((hash(i) * W * 1.4 - t * u * (0.4 + i * 0.05)) % (W * 1.2) + W * 1.2) % (W * 1.2) - W * 0.1, wy, u * (0.8 + i * 0.12), u * 0.06, 'rgba(255,255,255,0.35)'); }
    place('Lower Quillmarsh', 'Forty minutes late. There is a goose', k, CYAN);
  }

  /* the republic, its towns joining up toward Quillmarsh */
  var LAND = [-6.2, -1.2, -4.6, -3.1, -2.2, -2.6, -0.4, -3.6, 2.2, -3.2, 3.6, -1.9, 5.9, -1.6, 6.3, 0.6, 4.7, 1.4, 4.2, 3.1, 1.6, 2.6, 0.2, 3.7, -2.4, 3.1, -3.4, 1.7, -5.4, 1.5];
  var TOWNS = [['Pellford', -3.7, -1.5], ['Orrin Bay', 5, -0.6], ['Tessing Heights', -0.7, -2.5], ['Dunlow Cross', 2.4, -1.9], ['Nethercoil', -4.4, 0.6], ['Harrowmere', -1.7, 2.1], ['Ostrel Point', 3.2, 2]];
  function republic(t, k) {
    sky('#050b20', '#14245a');
    var z = 1 + Math.pow(k, 3) * 9, cx = W / 2, cy = H * 0.48, s = u * z, i;
    g.strokeStyle = 'rgba(25,227,255,0.14)'; g.lineWidth = 1;
    for (i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(cx + i * s, 0); g.lineTo(cx + i * s, H); g.moveTo(0, cy + i * s); g.lineTo(W, cy + i * s); g.stroke(); }
    poly(LAND.map(function (v, n) { return n % 2 ? cy + v * s : cx + v * s; }), '#1b3a7c');
    g.strokeStyle = CYAN; g.lineWidth = Math.max(1.5, u * 0.07); g.stroke();
    TOWNS.forEach(function (n, j) {
      var a = ease(ramp(t, 0.3 + j * 0.45, 1.3 + j * 0.45)), x = cx + n[1] * s, y = cy + n[2] * s;
      if (!a) return;
      g.strokeStyle = YELLOW; g.lineWidth = u * 0.06;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (cx - x) * a, y + (cy - y) * a); g.stroke();
      rect(x - u * 0.13, y - u * 0.13, u * 0.26, u * 0.26, '#fff');
      if (z < 2.4) text(n[0], x, y - u * 0.42, u * 0.36, 0, '#fff', 'center', mono);
    });
    g.beginPath(); g.arc(cx, cy, u * 0.3 * (1 + 0.3 * Math.sin(t * 6)) * Math.sqrt(z), 0, 7); g.fillStyle = PINK; g.fill();
    if (z < 2.4) text('QUILLMARSH', cx, cy + u * 0.75, u * 0.5, 0, YELLOW, 'center');
    g.globalAlpha = Math.pow(ramp(k, 0.8, 1), 2); rect(0, 0, W, H, '#fff'); g.globalAlpha = 1;
  }

  function rays(t, a, b) {
    rect(0, 0, W, H, a);
    var R = Math.max(W, H);
    for (var i = 0; i < 12; i++) { var th = i / 12 * Math.PI * 2 + t * 0.12; poly([W / 2, H * 0.48, W / 2 + Math.cos(th) * R, H * 0.48 + Math.sin(th) * R, W / 2 + Math.cos(th + 0.26) * R, H * 0.48 + Math.sin(th + 0.26) * R], b); }
  }
  function slam(t) {
    var n = Math.min(4, Math.floor(t / BEAT + 0.001) + 1), since = t - (n - 1) * BEAT, s = logoSize() * (1 + 0.16 * (1 - ease(since / 0.3)) + t * 0.006);
    rays(t, '#101c4a', '#16255e');
    newsLogo(H * 0.47, s, n);
    if (t > BEAT * 4) lowerBar(ease((t - BEAT * 4) / 0.4), 'VOX KESSARI', 'NEWS', RED, NAVY);
  }
  function liveFrom(t) {
    rect(0, 0, W, H, '#0b1436');
    g.strokeStyle = 'rgba(255,45,149,0.7)'; g.lineWidth = Math.max(1, u * 0.05);
    var hz = H * 0.5, i;
    for (i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * u * 0.5, hz); g.lineTo(W / 2 + i * u * 5, H); g.stroke(); }
    for (i = 0; i < 10; i++) { var y = hz + Math.pow(((i + t * 1.6) % 10) / 10, 2.2) * (H - hz); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    glow(W / 2, hz, u * 9, PINK, 0.35);
    var a = ease(t / 0.35);
    text('LIVE FROM', W / 2 - (1 - a) * u * 6, H * 0.27, u * 0.9, 0, CYAN, 'center');
    if (t > BEAT) outline('QUILLMARSH', W / 2, H * 0.42, u * 2, YELLOW, 0.03, u * 14);
    if (t > BEAT * 2) outline('STUDIOS', W / 2, H * 0.42 + u * 1.9, u * 2, YELLOW, 0.03, u * 14);
  }

  function portrait(t, id, name, notes, back, stripe, right, wide) {
    bands(t, back[0], back[1]);
    var tall = H > W, h = tall ? H * 0.62 : H * 0.96, side = right ? 1 : -1, slide = (1 - ease(t / 0.5)) * u * 8;
    glow(W / 2 + side * u * 3.4, H * 0.5, u * 6, stripe, 0.4);
    figure(id, W / 2 + side * (tall ? 0 : u * 3.6) + side * slide, H - (tall ? u * 3.6 : 0) + t * u * 0.03, h * (wide || 1) * (1 + t * 0.006));
    var x = tall ? W / 2 : W / 2 - side * u * 3.7, y = tall ? H * 0.1 : H * 0.3, bits = name.split(' ');
    bits.forEach(function (b, i) { if (t > i * BEAT) outline(b, x - side * (1 - ease((t - i * BEAT) / 0.3)) * u * 5, y + i * u * 1.65, u * 1.7, i ? '#fff' : stripe, 0.03, u * (tall ? 14 : 7.4)); });
    notes.forEach(function (n, i) {
      var at = (2 + i * 2) * BEAT, a = ease((t - at) / 0.3);
      if (t < at) return;
      var w = u * (tall ? 13 : 7.2), yy = (tall ? H - u * 3.1 : y + u * 3.6) + i * u * 1.05;
      rect(x - w / 2, yy - u * 0.42, w * a, u * 0.84, i % 2 ? stripe : '#fff');
      if (a > 0.6) text(n, x, yy + u * 0.02, u * 0.46, w - u * 0.5, NAVY, 'center');
    });
  }
  function margit(t) { portrait(t, 'canvas-a', 'MARGIT HALLOWAY-TESK', ['SENIOR ANCHOR', 'SIXTY-ONE FOUNTAIN PENS', 'ONE GOOD ONE'], ['#1d4590', '#24509f'], YELLOW, false); }
  function teodor(t) { portrait(t, 'canvas-b', 'TEODOR BRANNICK-OSEI', ['WEATHER AND SCIENCE', 'CARRIES A RED PEN', 'KEEPS A TORTOISE'], ['#17305c', '#1d3a6c'], CYAN, true); }

  function card(title, sub, colour, inside, t) {
    bands(t, colour, 'rgba(255,255,255,0.07)');
    var a = ease(t / 0.3), w = u * 7, h = u * 5, x = W / 2 - w / 2 + (1 - a) * u * 10, y = H * 0.42 - h / 2;
    rect(x - u * 0.2, y - u * 0.2, w + u * 0.4, h + u * 0.4, '#fff');
    rect(x, y, w, h, NAVY);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); inside(x, y, w, h); g.restore();
    text(title, W / 2, y + h + u * 1.15, u * 1.15, u * 14, '#fff', 'center');
    text(sub, W / 2, y + h + u * 2.05, u * 0.46, u * 14, YELLOW, 'center', mono);
  }
  function reporters(t) {
    if (t < BEAT * 3) card('JAMSYK ORTON', 'On location. Standing by', '#2c4a5c', function (x, y, w, h) {
      rect(x, y, w, h, '#93a7b4'); rect(x, y + h * 0.7, w, h * 0.3, '#6d8290');           // a microphone, a fog, and nobody
      for (var i = 0; i < 5; i++) rect(x + Math.sin(t * 0.8 + i) * u - u, y + h * (0.1 + i * 0.17), w + u * 2, u * 0.4, 'rgba(255,255,255,0.28)');
      rect(x + w / 2 - u * 0.05, y + h * 0.42, u * 0.1, h * 0.5, '#20303a'); rect(x + w / 2 - u * 0.2, y + h * 0.27, u * 0.4, u * 0.8, '#20303a'); rect(x + w / 2 - u * 0.38, y + h * 0.42, u * 0.76, u * 0.42, RED);
      text('24', x + w / 2, y + h * 0.42 + u * 0.22, u * 0.32, 0, '#fff', 'center');
    }, t);
    else if (t < BEAT * 6) card('QUINT FORSYTH', 'It is the adding that has gone wrong', '#1e6b3c', function (x, y, w, h) {
      var n = Math.floor((t - BEAT * 3) * 5);
      text('HOME', x + w * 0.27, y + h * 0.2, u * 0.5, 0, '#fff', 'center', mono); text('AWAY', x + w * 0.73, y + h * 0.2, u * 0.5, 0, '#fff', 'center', mono);
      text(String((n * 7) % 19), x + w * 0.27, y + h * 0.48, u * 1.7, 0, YELLOW, 'center'); text(String((n * 5 + 3) % 23), x + w * 0.73, y + h * 0.48, u * 1.7, 0, YELLOW, 'center');
      text('TOTAL ' + ((n * 13) % 9), x + w / 2, y + h * 0.83, u * 0.66, 0, PINK, 'center');
    }, t - BEAT * 3);
    else card("ANNALISE O'ROURSE", 'These titles are a little long', '#6b1f54', function (x, y, w, h) {
      rect(x, y, w, h, '#2a0d22');
      for (var i = 0; i < 7; i++) {
        var sx = x + w * (0.11 + i * 0.13), sy = y + h * 0.45, on = i < 2 && t - BEAT * 6 > 0.25 + i * 0.35, pts = [];
        for (var j = 0; j < 10; j++) { var r = (j % 2 ? 0.18 : 0.42) * u, th = -Math.PI / 2 + j * Math.PI / 5; pts.push(sx + Math.cos(th) * r, sy + Math.sin(th) * r); }
        poly(pts, on ? YELLOW : '#55304a');
      }
      text('TWO OF SEVEN', x + w / 2, y + h * 0.78, u * 0.6, 0, '#fff', 'center');
    }, t - BEAT * 6);
  }

  var HEADLINES = ['GOOSE BOARDS FERRY', 'BAKERY WINS SEVENTH LOAF', 'BENCH TO RESEMBLE WHALE', 'KITES POSTPONED: WIND', 'REQUEST STOP REQUESTED', 'BELL RINGS ON TIME', 'FOG EXPECTED TO REMAIN', 'MORE AS WE HAVE IT'];
  function montage(t, list, colours, ink) {
    var i = Math.min(list.length - 1, Math.floor(t / BEAT + 0.001)), since = t - i * BEAT, a = ease(since / 0.22), words = list[i].split(' ');
    rect(0, 0, W, H, colours[i % colours.length]);
    g.save();
    g.translate(W / 2, H / 2); g.rotate((i % 2 ? 1 : -1) * 0.05); g.scale(1.12 - 0.12 * a, 1.12 - 0.12 * a);
    var rows = []; words.forEach(function (w) { var l = rows.length - 1; if (l >= 0 && (rows[l] + ' ' + w).length <= 11) rows[l] += ' ' + w; else rows.push(w); });
    rows.forEach(function (r, n) { text(r, 0, (n - (rows.length - 1) / 2) * u * 2.05, u * 2, u * 14, ink[i % ink.length], 'center'); });
    g.restore();
    rect(0, H - u * 0.5, W * (i + 1) / list.length, u * 0.5, ink[i % ink.length]);
  }
  function words(t, list, each, cols, back) {
    var i = Math.min(list.length - 1, Math.floor(t / each)), s = t - i * each;
    bands(t, back[0], back[1]);
    list.slice(0, i + 1).forEach(function (w, n) {
      var a = n === i ? ease(s / 0.28) : 1;
      outline(w, W / 2, H * 0.48 + (n - (list.length - 1) / 2) * u * 2.7, u * 2.7 * (1.5 - 0.5 * a), cols[n], 0.032, u * 14);
    });
  }
  function dayClock(t) {
    rays(-t, '#0d1840', '#122050');
    var cx = W / 2, cy = H * 0.41, R = Math.min(u * 3.7, H * 0.33), turn = smooth(t / (BEAT * 7));
    for (var i = 0; i < 24; i++) { var th = i / 24 * Math.PI * 2 - Math.PI / 2, on = i / 24 <= turn; g.strokeStyle = on ? (i % 6 ? YELLOW : PINK) : '#33457e'; g.lineWidth = u * (i % 6 ? 0.12 : 0.24); g.beginPath(); g.moveTo(cx + Math.cos(th) * R * 0.84, cy + Math.sin(th) * R * 0.84); g.lineTo(cx + Math.cos(th) * R, cy + Math.sin(th) * R); g.stroke(); }
    var h = turn * Math.PI * 2 - Math.PI / 2;
    g.strokeStyle = '#fff'; g.lineWidth = u * 0.16; g.beginPath(); g.moveTo(cx + Math.cos(h) * R * 0.52, cy + Math.sin(h) * R * 0.52); g.lineTo(cx + Math.cos(h) * R * 0.78, cy + Math.sin(h) * R * 0.78); g.stroke();
    var n = Math.floor(turn * 24); text((n < 10 ? '0' : '') + n, cx, cy + u * 0.08, u * 2.2, 0, '#fff', 'center');
    text('EVERY HOUR OF THE DAY', cx, H - u * 1.5, u * 0.95, u * 14, YELLOW, 'center');
  }
  function newsFinal(t, whole) {
    var a = ease(t / 0.4), since = whole - HIT;
    sky('#0a1230', '#22306a');
    if (since > 0) { skyline(42, H * 0.98, '#0c1538', u * 0.05, whole, 0.8 * (1 - ramp(since, 3, 12)), 0.8); glow(W / 2, H * 0.45, u * 9, '#3d5bd0', 0.5 * (1 - ramp(since, 0, 9))); }
    newsLogo(H * 0.45, logoSize() * (1.3 - 0.3 * a) * (1 + t * 0.002), 4);
    lowerBar(since > 0 ? 1 : a, since > 4 ? 'LIVE FROM QUILLMARSH STUDIOS' : 'VOX KESSARI · REAL DEBATE', 'NEWS', RED, NAVY);
  }

  /* each: [first second, how to draw it]. A scene is given its own seconds and its own progress. */
  var NEWS = [
    [0, orrinBay], [11.9, quillmarsh], [24.3, tessing], [36.7, ferry], [42.9, republic],
    [DROP, slam], [beat(8), liveFrom], [beat(12), margit], [beat(20), teodor], [beat(28), reporters],
    [beat(36), function (t) { montage(t, HEADLINES, [RED, '#fff', NAVY, YELLOW], ['#fff', NAVY, YELLOW, NAVY]); }],
    [beat(44), function (t) { words(t, ['REAL PEOPLE', 'REAL DEBATE'], BEAT * 4, [YELLOW, PINK], ['#14235a', '#1a2c6c']); }],
    [beat(52), dayClock], [beat(60), function (t, k, whole) { newsFinal(t, whole); }]
  ];

  /* ---------- KNN Opinion ---------- */
  function opinionLogo(y, s, parts) {
    if (parts > 0) outline(parts >= 3 ? 'KNN' : parts === 2 ? 'KN' : 'K', W / 2 - (parts === 1 ? s * 1.15 : parts === 2 ? s * 0.6 : 0), y - s * 0.4, s, YELLOW, 0.03);
    if (parts > 3) outline('OPINION', W / 2 - s * 0.08, y + s * 0.42, s * 0.62, EMBER, 0.034, u * 14);
  }
  function sheet(x, y, w, h, tilt, lines, seed, shade) {
    g.save();
    g.translate(x, y); g.rotate(tilt);
    rect(-w / 2 + w * 0.02, -h / 2 + w * 0.025, w, h, 'rgba(0,0,0,0.35)');
    poly([-w / 2, -h / 2, w * 0.36, -h / 2, w / 2, -h / 2 + w * 0.14, w / 2, h / 2, -w / 2, h / 2], shade || PAPER);
    poly([w * 0.36, -h / 2, w * 0.36, -h / 2 + w * 0.14, w / 2, -h / 2 + w * 0.14], '#cdbd9d');
    var rows = 13, lh = h * 0.86 / rows;
    for (var r = 0; r < rows; r++) {
      var x0 = -w * 0.42, end = r % 5 === 4 ? w * 0.05 : w * 0.4, lim = clamp(lines - r, 0, 1), n = 0;
      while (x0 < end) { var ww = w * (0.04 + hash(seed + r * 31 + n * 7) * 0.12), stop = -w * 0.42 + (end + w * 0.42) * lim; if (x0 >= stop) break; rect(x0, -h * 0.4 + r * lh, Math.min(ww, stop - x0, end - x0), lh * 0.28, INK); x0 += ww + w * 0.025; n++; }
    }
    g.restore();
  }
  function blankPage(t, k) {
    rect(0, 0, W, H, '#120615');
    var lx = W * (0.25 + 0.5 * smooth(k)), w = Math.min(u * 7.4, H * 0.62);
    glow(lx, H * 0.35, u * 11, '#b8562c', 0.65);
    sheet(W / 2, H * 0.5, w * (1 + k * 0.1), w * 1.28 * (1 + k * 0.1), -0.06 + k * 0.05, Math.max(0, t - 2.2) * 1.5, 5);
    g.globalCompositeOperation = 'multiply';
    var s = g.createRadialGradient(lx, H * 0.35, 0, lx, H * 0.35, u * 12); s.addColorStop(0, '#fff'); s.addColorStop(1, '#2a1030'); rect(0, 0, W, H, s);
    g.globalCompositeOperation = 'source-over';
    if (t > 5.7) place('Somebody wrote this down', 'Somebody else kept it', ramp(t, 5.7, 11.9), EMBER);
  }
  function shelves(t, k) {
    rect(0, 0, W, H, '#1d0d18');
    var rows = Math.max(3, Math.round(H / (u * 3.1))), rh = H / rows, off = t * u * 0.85, blue = Math.floor(W * 0.62 / (u * 0.7) + 12.4 * 0.85 / 0.7 * 0.62), cols = ['#7a2b3f', '#a5532f', '#3f2a52', '#8a6a2c', '#5b2140', '#2f4a4a', '#b58a4a'];
    for (var r = 0; r < rows; r++) {
      var dir = off * (r % 2 ? 0.8 : 1), first = Math.floor(dir / (u * 0.7));
      for (var i = first; i * u * 0.7 - dir < W + u; i++) {
        var hh = rh * (0.62 + hash(i * 3 + r * 57) * 0.24), x = i * u * 0.7 - dir, y = (r + 1) * rh - rh * 0.08 - hh, b = r === 1 && i === blue;
        if (r !== 1 || i !== blue) { rect(x, y, u * 0.64, hh, cols[Math.floor(hash(i + r * 91) * 7)]); rect(x, y + hh * 0.16, u * 0.64, u * 0.07, 'rgba(255,220,150,0.45)'); }
        if (b) { glow(x + u * 0.3, y + hh / 2, u * 3, '#5cb8ff', 0.5 + 0.3 * Math.sin(t * 3)); rect(x, y - u * 0.3, u * 0.64, hh + u * 0.3, '#2f7fe0'); g.save(); g.translate(x + u * 0.33, y + hh / 2); g.rotate(-Math.PI / 2); text('DRAINAGE', 0, 0, u * 0.34, hh * 0.9, '#fff', 'center'); g.restore(); }
      }
      rect(0, (r + 1) * rh - rh * 0.08, W, rh * 0.08, '#4a2418');
    }
    g.globalCompositeOperation = 'multiply';
    var s = g.createRadialGradient(W * 0.5, H * 0.45, u, W * 0.5, H * 0.45, Math.max(W, H) * 0.7); s.addColorStop(0, '#ffe2b8'); s.addColorStop(1, '#3a1636'); rect(0, 0, W, H, s);
    g.globalCompositeOperation = 'source-over';
    place('It has read all of these', 'The blue one is the best', k, '#5cb8ff');
  }
  function upstairs(t, k) {
    sky('#3a1238', '#8a3a3c');
    var sw = u * 2.1, sh = u * 1.25, off = (t * 0.55), n = Math.ceil(W / sw) + 8, fl = Math.floor(off), i;
    glow(W * 0.85, H * 0.12, u * 9, '#ffb45a', 0.75);
    for (i = -4; i < n; i++) {                      // the stairs pass beneath, going up to the right
      var x = (i - (off - fl)) * sw, y = H * 0.9 - (i - (off - fl)) * sh * 1 + 0;
      rect(x, y, sw + 1, H * 2, (i + fl) % 2 ? '#2a0f2e' : '#331338');
      rect(x, y, sw + 1, u * 0.16, '#c98a4a');
      rect(x + sw * 0.5, y - u * 2.4, u * 0.1, u * 2.4, '#1a081e');
    }
    g.strokeStyle = '#c98a4a'; g.lineWidth = u * 0.22; g.beginPath(); g.moveTo(0, H * 0.9 - u * 2.4 + sh / 2); g.lineTo(W, H * 0.9 - u * 2.4 + sh / 2 - W / sw * sh); g.stroke();
    // a loose page, on its way up
    sheet(W * (0.3 + 0.12 * Math.sin(t * 0.7)), H * 0.42 + Math.sin(t * 1.5) * u * 0.5, u * 1.7, u * 2.2, Math.sin(t * 1.1) * 0.5, 13, 9);
    var sy = u * 1.1, sx = W / 2 - u * 7 > u ? W / 2 - u * 7 : u * 0.8;
    rect(sx, sy, u * 5.4, u * 2, '#fff'); rect(sx, sy + u, u * 5.4, u * 0.06, INK);
    text('\u2191  OPINION', sx + u * 0.35, sy + u * 0.53, u * 0.6, u * 4.8, '#b3125f'); text('\u2193  NEWS', sx + u * 0.35, sy + u * 1.55, u * 0.6, u * 4.8, RED);
    place('One floor above the facts', 'Please hold the rail', k, EMBER);
  }
  function lentPen(t, k) {
    rect(0, 0, W, H, '#e9dcc0');
    for (var i = 1; i < 14; i++) rect(0, i * H / 13, W, 1.5, 'rgba(60,90,160,0.25)');
    var end = clamp(k * 1.15, 0, 1), px = 0, py = 0, x0 = W * 0.12, w = W * 0.7;
    g.strokeStyle = '#1d2f7a'; g.lineWidth = u * 0.16; g.lineJoin = 'round'; g.beginPath();
    for (i = 0; i <= 160 * end; i++) { var q = i / 160; px = x0 + q * w + Math.sin(q * 60) * u * 0.42; py = H * 0.5 + Math.cos(q * 60) * u * (0.5 + 0.5 * hash(Math.floor(q * 9))); g[i ? 'lineTo' : 'moveTo'](px, py); }
    g.stroke();
    g.save(); g.translate(px, py); g.rotate(-0.85 + Math.sin(t * 7) * 0.03);
    poly([0, 0, u * 1.1, -u * 0.3, u * 1.1, u * 0.3], '#d9b24a'); rect(u * 1.1, -u * 0.4, u * 1.6, u * 0.8, '#20140f'); rect(u * 2.7, -u * 0.5, u * 5.5, u, '#7a1f2e'); rect(u * 2.7, -u * 0.5, u * 0.25, u, '#d9b24a');
    g.restore();
    place('Pen on loan', 'Property of M. Halloway-Tesk', k, '#7a1f2e');
  }
  function gather(t, k) {
    rect(0, 0, W, H, '#1a081e');
    glow(W / 2, H * 0.48, u * (4 + k * 10), '#ff9a3c', 0.3 + 0.7 * k);
    for (var i = 0; i < 26; i++) {
      var a = hash(i) * 6.28 + t * (0.5 + k * 1.6), r = (1 - Math.pow(k, 1.7)) * u * (3 + hash(i + 40) * 9) + u * 0.3;
      sheet(W / 2 + Math.cos(a) * r, H * 0.48 + Math.sin(a) * r * 0.8, u * (1.7 - k * 0.7), u * (2.2 - k * 0.9), a * 1.7, 13, i, i % 4 ? PAPER : '#e4d3b0');
    }
    g.globalAlpha = Math.pow(ramp(k, 0.8, 1), 2); rect(0, 0, W, H, '#fff3d8'); g.globalAlpha = 1;
  }
  function foldSlam(t) {
    var n = Math.min(4, Math.floor(t / BEAT + 0.001) + 1), since = t - (n - 1) * BEAT;
    rays(t, PLUM, '#3a1540');
    opinionLogo(H * 0.46, logoSize() * (1 + 0.16 * (1 - ease(since / 0.3)) + t * 0.006), n);
    if (t > BEAT * 4) lowerBar(ease((t - BEAT * 4) / 0.4), 'VOX UNUM', 'OPINION', '#b3125f', PLUM);
  }
  /* a square of paper folds itself up, one crease to a beat */
  function folding(t) {
    bands(t, '#5a1744', '#651c4c');
    var n = Math.min(4, Math.floor(t / BEAT + 0.001)), f = ease((t - n * BEAT) / 0.4), s = Math.min(u * 3.6, H * 0.31), cx = W / 2, cy = H * 0.4;
    var c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], in4 = c.map(function (p, i) { var a = i < n ? 1 : i === n ? f : 0; return [p[0] * s * (1 - a), p[1] * s * (1 - a), a]; });
    var m = [[0, -s], [s, 0], [0, s], [-s, 0]];
    poly([cx + m[0][0], cy + m[0][1], cx + m[1][0], cy + m[1][1], cx + m[2][0], cy + m[2][1], cx + m[3][0], cy + m[3][1]], PAPER);
    in4.forEach(function (p, i) { var a = m[(i + 3) % 4], b = m[i]; poly([cx + a[0], cy + a[1], cx + p[0], cy + p[1], cx + b[0], cy + b[1]], p[2] < 0.5 ? '#fbf4e4' : ['#e3d3b2', '#d2bf9a', '#c4af88', '#dccaa6'][i]); });
    glow(cx, cy, s, '#ff9a3c', 0.35 * n / 4);
    text(['FOLD.', 'FOLD.', 'FOLD.', 'FOLD.', 'THERE.'][n], W / 2, H - u * 1.7, u * 1.4, 0, YELLOW, 'center');
  }
  function folio(t) {
    if (t < BEAT * 8) portrait(t, 'canvas-host', 'FOLIO', ['HOST, OPINION DESK', 'MADE OF PAPER', 'LIT FROM INSIDE'], ['#5a1744', '#651c4c'], YELLOW, true, 0.86);
    else {
      var s = t - BEAT * 8, n = Math.min(2, Math.floor(s / (BEAT * 2.667))), q = s - n * BEAT * 2.667, z = [1.5, 1.95, 1.15][n];
      bands(t, ['#8c1257', '#250b2c', '#b8562c'][n], ['#981a62', '#2e1036', '#c4623a'][n]);
      var fh = u * 9 * (H > W ? [2, 2.6, 1.7][n] : z) * (1 + q * 0.02);
      figure('canvas-host', W / 2, H * (H > W ? 0.42 : 0.39) + fh * 0.66, fh);          // its face, whatever the shape of the picture
      var a = ease(q / 0.25), y = H - u * 1.8;
      g.beginPath(); g.rect(0, y - u * 0.85, W * a, u * 1.7); g.clip();
      rect(0, y - u * 0.85, W, u * 1.7, '#fff');
      text(['HAS READ A GREAT DEAL', 'HAS BEEN TO NONE OF IT', 'AFRAID ONLY OF DRINKS'][n], W / 2, y, u * 1, u * 14, PLUM, 'center');
    }
  }
  function rules(t) {
    if (t < BEAT * 3) card('THE BELL', 'For when it changes its mind', '#8a5a14', function (x, y, w, h) {
      rect(x, y, w, h, '#f0dcae'); g.save(); g.translate(x + w / 2, y + h * 0.28); g.rotate(Math.sin(t * 16) * 0.22 * Math.max(0, 1 - t / 1.6));
      poly([-u * 0.45, 0, u * 0.45, 0, u * 0.85, u * 1.7, u * 1.15, u * 2.1, -u * 1.15, u * 2.1, -u * 0.85, u * 1.7], '#c98f1e'); poly([-u * 0.2, u * 0.1, u * 0.1, u * 0.1, u * 0.2, u * 1.8, -u * 0.5, u * 1.8], '#f2c65a'); rect(-u * 0.22, u * 2.1, u * 0.44, u * 0.4, '#7a5410'); g.restore();
    }, t);
    else if (t < BEAT * 6) card('THE CUP', 'Not past this point', '#4a1f5c', function (x, y, w, h) {
      rect(x, y, w, h, '#efe6f4'); var cx = x + w / 2 - u * 0.2, cy = y + h * 0.42;
      g.strokeStyle = '#7a8fc0'; g.lineWidth = u * 0.26; g.beginPath(); g.arc(cx + u * 1.1, cy + u * 0.6, u * 0.5, -1.5, 1.6); g.stroke(); poly([cx - u * 1.1, cy, cx + u * 1.1, cy, cx + u * 0.8, cy + u * 1.7, cx - u * 0.8, cy + u * 1.7], '#7a8fc0');
      g.strokeStyle = RED; g.lineWidth = u * 0.36; g.beginPath(); g.arc(x + w / 2, y + h / 2, u * 2, 0, 7); g.moveTo(x + w / 2 - u * 1.4, y + h / 2 - u * 1.4); g.lineTo(x + w / 2 + u * 1.4, y + h / 2 + u * 1.4); g.stroke();
    }, t - BEAT * 3);
    else card('THE CORNER', 'It is keeping your place', '#b8562c', function (x, y, w, h) {
      rect(x, y, w, h, '#40142c'); var a = 0.5 + 0.5 * Math.sin((t - BEAT * 6) * 4), s = u * 1.5 * (1 + 0.15 * a);
      poly([x + w * 0.22, y + h * 0.12, x + w * 0.78 - s, y + h * 0.12, x + w * 0.78, y + h * 0.12 + s, x + w * 0.78, y + h, x + w * 0.22, y + h], PAPER); poly([x + w * 0.78 - s, y + h * 0.12, x + w * 0.78 - s, y + h * 0.12 + s, x + w * 0.78, y + h * 0.12 + s], EMBER);
      for (var i = 0; i < 6; i++) rect(x + w * 0.29, y + h * (0.5 + i * 0.09), w * (0.2 + hash(i) * 0.2), u * 0.12, INK);
    }, t - BEAT * 6);
  }
  var SUBJECTS = ['QUEUES', 'THE LAST BISCUIT', 'UMBRELLAS INDOORS', 'STOPPING ON THE STAIRS', 'LONG GOODBYES', 'SMALL TALK', 'THE WORD SOON', 'WITH REASONS'];
  function opinionFinal(t, whole) {
    var a = ease(t / 0.4), since = whole - HIT;
    sky('#1a0720', '#5a1744');
    if (since > 0) { glow(W / 2, H * 0.5, u * 10, '#ff9a3c', 0.6 * (1 - ramp(since, 2, 13))); for (var i = 0; i < 7; i++) sheet(W * hash(i + 3), ((hash(i) * 1.4 + since * (0.03 + hash(i + 9) * 0.03)) % 1.4 - 0.2) * H, u * 1.1, u * 1.4, since * 0.3 * (i % 2 ? 1 : -1) + i, 13, i, '#8f6a78'); }
    opinionLogo(H * 0.44, logoSize() * (1.3 - 0.3 * a) * (1 + t * 0.002), 4);
    lowerBar(since > 0 ? 1 : a, since > 4 ? 'VOX FOLIO · VOX POPULI · VOX UNUM' : 'WHAT TO MAKE OF IT', 'OPINION', '#b3125f', PLUM);
  }
  var OPINION = [
    [0, blankPage], [11.9, shelves], [24.3, upstairs], [36.7, lentPen], [42.9, gather],
    [DROP, foldSlam], [beat(8), folding], [beat(13), folio], [beat(28), rules],
    [beat(36), function (t) { montage(t, SUBJECTS, ['#b3125f', PAPER, EMBER, PLUM], [PAPER, '#8c1257', PLUM, YELLOW]); }],
    [beat(44), function (t) { words(t, ['VOX FOLIO', 'VOX POPULI', 'VOX UNUM'], BEAT * 4, [YELLOW, PINK, EMBER], ['#3a1540', '#451a4a']); }],
    [beat(60), function (t, k, whole) { opinionFinal(t, whole); }]
  ];

  /* ---------- the special report: the news titles, until the anchors have had enough ----------
     Seconds are from the top of the hour. One set is used each hour, in turn. a: Margit, b: Teodor. */
  var DEMANDS = [
    [['a', 'Stop. Stop the titles.'], ['b', 'We do not have time for the titles.'], ['a', 'They are still going. Somebody turn them off.'], ['b', 'Off. Now. Thank you.']],
    [['b', 'No. Not the goose. Not today.'], ['a', 'Take this off the air, please.'], ['b', 'It is still playing. Why is it still playing?'], ['a', 'Pull the plug out, then.']],
    [['a', 'I will not sit behind this music. Cut it.'], ['b', 'She said cut it.'], ['a', 'I am saying it again. Cut it.'], ['b', 'And give us the map.']],
    [['b', 'Excuse me. This is a special report.'], ['a', 'It does not get a tune.'], ['b', 'Stop the tune. Somebody, stop the tune.'], ['a', 'Finally.']],
    [['a', 'Is that my face? Take down my face.'], ['b', 'There is no time to introduce us.'], ['a', 'They know who we are. Go to the desk.'], ['b', 'To the desk. This instant.']],
    [['b', 'Who started this? Who pressed this?'], ['a', 'End it. We are needed.'], ['b', 'I am asking politely for the last time.'], ['a', 'He is not. Turn it off.']]
  ];
  var DEMAND_AT = [BREAK, 61.3, 64.4, 68];
  function demands(hour) {
    return DEMANDS[((hour % DEMANDS.length) + DEMANDS.length) % DEMANDS.length].map(function (d, i) { return { at: DEMAND_AT[i], anchor: d[0], text: d[1] }; });
  }
  function redGrade(whole) {
    g.globalCompositeOperation = 'multiply'; rect(0, 0, W, H, '#ffb9b0'); g.globalCompositeOperation = 'source-over';
    var w = u * 5.6, x = W - w - Math.max(u * 0.6, W / 2 - u * 7.4), y = u * 0.4;
    if (whole > 1) { rect(x, y, w, u * 0.9, RED); text('SPECIAL REPORT', x + w / 2, y + u * 0.47, u * 0.5, w - u * 0.5, '#fff', 'center'); }
  }
  /* slices of the picture slide out of place; the later it is, the more of them drop out and show the studio behind */
  function breakUp(whole, copy) {
    var bad = ramp(whole, BREAK, 69), tick = Math.floor(whole * 9), n = 18, h = Math.ceil(H / n), i;
    var c = copy.getContext('2d');
    copy.width = W; copy.height = H;
    c.drawImage(g.canvas, 0, 0);
    for (i = 0; i < n; i++) {
      var r = hash(tick * 31 + i * 7), gone = hash(Math.floor(whole * 5) * 13 + i * 3) < Math.pow(ramp(whole, 65.5, 70.4), 1.4);
      if (r > 0.25 + bad * 0.55 && !gone) continue;
      g.clearRect(0, i * h, W, h);
      if (!gone) g.drawImage(copy, 0, i * h, W, h, (hash(tick + i * 11) - 0.5) * W * 0.5 * bad, i * h, W, h);
    }
    g.globalAlpha = 0.25 * bad; for (i = 0; i < 6; i++) rect(0, hash(tick * 5 + i) * H, W, 2 + hash(i + tick) * u * 0.3, '#fff'); g.globalAlpha = 1;
  }
  function caption(whole, hour) {
    var line = null;
    demands(hour).forEach(function (d) { if (whole >= d.at) line = d; });
    if (!line) return;
    var y = H - u * 1.5;
    rect(0, y - u * 0.75, W, u * 1.5, NAVY); rect(0, y - u * 0.75, W, u * 0.1, line.anchor === 'a' ? LIME : CYAN);
    text((line.anchor === 'a' ? 'MARGIT' : 'TEODOR'), W / 2, y - u * 0.33, u * 0.34, 0, line.anchor === 'a' ? LIME : CYAN, 'center', mono);
    text(line.text, W / 2, y + u * 0.25, u * 0.72, u * 15, '#fff', 'center');
  }

  /* ---------- one frame ---------- */
  function sceneAt(list, whole) {
    for (var i = list.length - 1; i > 0; i--) if (whole >= list[i][0]) return i;
    return 0;
  }
  function frame(canvas, channel, whole, hour, spare) {
    g = canvas.getContext('2d'); W = canvas.width; H = canvas.height; u = Math.min(W, H * 16 / 9) / 16;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    var list = channel === 'opinion' ? OPINION : NEWS, at = whole;
    // the special report's titles stumble on after the first objection: they stick, and start again
    if (channel === 'special' && whole > BREAK) at = BREAK + (whole < 61 ? whole - BREAK : whole < 64.4 ? 1.3 + ((whole - 61) % 0.5) : 5.4 + Math.min(3, (whole - 64.4) * 1.4));
    var i = sceneAt(list, at), end = i + 1 < list.length ? list[i + 1][0] : LENGTH, t = at - list[i][0];
    if (still) { t = Math.floor(t / (BEAT * 2)) * BEAT * 2 + BEAT; if (list[i][0] < DROP) t = (end - list[i][0]) * 0.75; at = list[i][0] + t; }
    g.save();
    list[i][1](t, t / (end - list[i][0]), at);
    g.restore();
    if (at < 1.6) { g.globalAlpha = 1 - at / 1.6; rect(0, 0, W, H, '#000'); g.globalAlpha = 1; }
    [11.9, 24.3, 36.7, 42.9].forEach(function (cut) { var d = Math.abs(at - cut); if (d < 0.4) { g.globalAlpha = 1 - d / 0.4; rect(0, 0, W, H, '#000'); g.globalAlpha = 1; } });
    flash(at, DROP, 0.8); flash(at, beat(8), 0.4); flash(at, HIT, 0.6);
    if (channel === 'special') { redGrade(whole); if (whole >= BREAK) { if (!still) breakUp(whole, spare); caption(whole, hour); } }
  }

  /* ---------- the titles on a page ----------
     options: set (the picture's frame), channel, track (the address of the music).
     update(seconds past the hour, hour number) returns true while the titles are on. */
  function attach(options) {
    var set = options.set, channel = options.channel, end = channel === 'special' ? SPECIAL_END : LENGTH;
    var canvas = document.createElement('canvas'), spare = document.createElement('canvas'), audio = document.createElement('audio');
    var on = false, started = false, clock = null, last = 0, lost = false, setAt = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Opening titles');
    canvas.hidden = true;
    var s = canvas.style;                         // placed over the studio, under the bumper, the tape wear and the Start button
    s.position = 'absolute'; s.left = '0'; s.top = '0'; s.width = '100%'; s.height = '100%'; s.zIndex = '14'; s.pointerEvents = 'none';
    set.insertBefore(canvas, set.firstChild);
    audio.preload = 'none';
    audio.src = options.track;
    audio.addEventListener('error', function () { lost = true; });       // without the track the titles run silent

    function now() { return (Date.now() % 3600000) / 1000; }
    /* The picture follows the music that is actually being heard, so the cuts land on the beat even when the
       sound started a little late. Without sound, or when the two are far apart, it follows the clock. */
    function shown() {
      var t = now(), heard = audio.currentTime;
      if (channel === 'special' && t > BREAK - 1) return t;
      return started && !audio.paused && !audio.seeking && audio.readyState > 2 && heard > 0 && Math.abs(heard - t) < 1.5 ? heard : t;
    }
    function sound() {
      if (!started) return;
      if (lost) { lost = false; audio.load(); }    // it failed last time: try again
      setAt = Date.now();
      audio.muted = false;
      audio.volume = 1;
      audio.playbackRate = 1;
      audio.currentTime = Math.max(0, now());
      var p = audio.play();
      if (p && p.catch) p.catch(function () { /* blocked, or stopped again */ });
    }
    function size() {
      var w = set.clientWidth, h = set.clientHeight, k = Math.min(1.5, window.devicePixelRatio || 1, 1100 / Math.max(w, h, 1));
      w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
    function draw(stamp) {
      clock = null;
      if (!on) return;
      clock = requestAnimationFrame(draw);
      if (stamp - last < 30) return;              // about thirty frames a second
      last = stamp;
      if (now() >= end) return;
      var t = Math.min(shown(), end - 0.01);
      size();
      frame(canvas, channel, t, Math.floor(Date.now() / 3600000), spare);
      s.opacity = channel === 'special' ? '1' : String(1 - ramp(t, LENGTH - 2.4, LENGTH));
      if (channel === 'special' && t > BREAK) {   // the music is talked over, then runs down like a stopped tape
        var down = ramp(t, 68.4, 70.6);
        audio.volume = 0.38 * (1 - down);
        try { audio.preservesPitch = false; audio.playbackRate = 1 - 0.7 * down; } catch (e) { /* the volume is enough */ }
      }
    }
    return {
      end: end,
      demands: demands,
      update: function (sec) {
        var want = sec < end;
        if (want !== on) {
          on = want;
          canvas.hidden = !on;
          if (on) { sound(); if (clock === null) clock = requestAnimationFrame(draw); } else audio.pause();
        }
        // A slow start or a sleeping tab can leave the music well behind the clock, and a phone call can stop it.
        // Put that right, but not more than once in five seconds: every correction is itself a small gap.
        if (on && started && !lost && Date.now() - setAt > 5000 && !(channel === 'special' && sec > BREAK)) {
          if (audio.paused && !audio.ended && now() < LENGTH - 3) sound();
          else if (!audio.paused && !audio.seeking && audio.readyState > 2 && Math.abs(audio.currentTime - now()) > 1) { setAt = Date.now(); audio.currentTime = now(); }
        }
        return on;
      },
      /* call inside the Start tap: plays at once if the titles are on, otherwise readies the music for the next hour */
      start: function () {
        started = true;
        if (now() < end) { sound(); return; }
        audio.muted = true;
        var p = audio.play();
        audio.pause();
        function done() { if (!on) { audio.pause(); audio.muted = false; } }
        if (p && p.then) p.then(done, done);
      }
    };
  }

  window.KNNIntro = { LENGTH: LENGTH, SPECIAL_END: SPECIAL_END, attach: attach, frame: frame, demands: demands };
})();
