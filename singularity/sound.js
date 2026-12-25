/* All sound is made here, live. During the fall: a drone that sinks and thickens as the hole gets closer.
   During the break: a slow tune that follows the clock, so it is at the same bar for everyone. */
(function (root) {
  'use strict';
  var ctx = null, out, drone = [], cut, air, airGain, dGain, tune, next = -1;
  var CHORDS = [[45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [48, 55, 60, 64, 67], [43, 50, 59, 62, 67]], ORDER = [1, 3, 2, 4, 3, 2, 4, 3], BEAT = 0.375;
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function build() {
    ctx = new (root.AudioContext || root.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0;
    var squash = ctx.createDynamicsCompressor(); out.connect(squash); squash.connect(ctx.destination);
    dGain = ctx.createGain(); dGain.gain.value = 0; cut = ctx.createBiquadFilter(); cut.type = 'lowpass'; cut.connect(dGain); dGain.connect(out);
    [1, 1.004, 1.5, 2.01, 3.02].forEach(function (m, i) {
      var o = ctx.createOscillator(), g = ctx.createGain(); o.type = i < 2 ? 'sawtooth' : 'sine'; g.gain.value = [0.16, 0.16, 0.2, 0.12, 0.06][i];
      o.connect(g); g.connect(cut); o.start(); drone.push([o, m]);
    });
    var b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = b.getChannelData(0), l = 0;
    for (var i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = l * 6; }
    var n = ctx.createBufferSource(); n.buffer = b; n.loop = true; air = ctx.createBiquadFilter(); air.type = 'bandpass'; air.Q.value = 0.8; airGain = ctx.createGain(); airGain.gain.value = 0;
    n.connect(air); air.connect(airGain); airGain.connect(out); n.start();
    tune = ctx.createGain(); tune.gain.value = 0; tune.connect(out);
    var echo = ctx.createDelay(1), fb = ctx.createGain(); echo.delayTime.value = BEAT * 1.5; fb.gain.value = 0.42; tune.connect(echo); echo.connect(fb); fb.connect(echo); fb.connect(out);
  }
  function note(f, at, long, loud, type) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(tune);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + Math.min(0.02 + long * 0.2, 0.7)); g.gain.exponentialRampToValueAtTime(0.0004, at + long); o.start(at); o.stop(at + long + 0.05);
  }
  root.Sound = {
    on: false,
    toggle: function () {
      if (!ctx) build();
      this.on = !this.on; next = -1;
      if (this.on) ctx.resume();
      out.gain.setTargetAtTime(this.on ? 0.55 : 0, ctx.currentTime, 0.2);
      return this.on;
    },
    /* called often: how close (0 far, 1 at the end), whether this is the break, and the second of the hour */
    set: function (close, inBreak, sec) {
      if (!ctx || !this.on) return;
      if (ctx.state !== 'running') { ctx.resume(); return; }
      var t = ctx.currentTime, base = 62 - 27 * close;
      drone.forEach(function (d) { d[0].frequency.setTargetAtTime(base * d[1] * (d[1] > 1 && d[1] < 1.1 ? 1 + close * 0.02 : 1), t, 0.4); });
      cut.frequency.setTargetAtTime(170 + 620 * close * close, t, 0.4); dGain.gain.setTargetAtTime(inBreak ? 0 : 0.4 + 0.3 * close, t, inBreak ? 0.15 : 1);
      air.frequency.setTargetAtTime(240 + 900 * close, t, 0.4); airGain.gain.setTargetAtTime(inBreak ? 0 : 0.05 + 0.3 * close * close, t, inBreak ? 0.1 : 1);
      tune.gain.setTargetAtTime(inBreak ? Math.min(1, (3600 - sec) / 6) : 0, t, 0.3);
      if (!inBreak) { next = -1; return; }
      var into = sec - 3300, step = Math.ceil(into / BEAT); if (next < step || next > step + 8) next = step;
      while (next * BEAT < into + 0.6 && next * BEAT < 298) {
        var at = t + next * BEAT - into, bar = Math.floor(next / 16), c = CHORDS[bar % 4], k = next % 16, lift = Math.floor(bar / 8) % 3;
        if (k === 0) { note(hz(c[0] - 12), at, 5.6, 0.2, 'triangle'); c.slice(1).forEach(function (m) { note(hz(m), at, 6, 0.045, 'sine'); }); }
        if (bar > 0 && (k % 2 === 0 || lift)) note(hz(c[ORDER[(k + bar) % 8]] + 12), at, 0.9, k % 4 ? 0.05 : 0.085, 'triangle');
        if (lift === 2 && k % 8 === 4) note(hz(c[2 + (bar % 3)] + 24), at, 1.6, 0.04, 'sine');
        next++;
      }
    }
  };
})(window);
