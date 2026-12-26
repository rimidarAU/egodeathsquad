/* The sound of the merger is the wave itself: its true pitch is twice the turns per second, from Pair.state.
   Most of the hour that is below hearing (under about 20 Hz), so there it is played as a throb in a low hum, at the true rate.
   In the slow replay the pitch stays true and only its rise is slowed. The break tune is the parent page's, from ../sound.js. */
(function (root) {
  'use strict';
  var ctx = null, out, tone, second, toneGain, hum, humGain, throb, depth, tune = root.Sound;
  function osc(type, f) { var o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }
  function gain(v, to) { var g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }
  function build() {
    ctx = new (root.AudioContext || root.webkitAudioContext)(); var squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination); out = gain(0, squash);
    toneGain = gain(0, out); tone = osc('sine', 40); tone.connect(toneGain); second = osc('triangle', 40); second.connect(gain(0.22, toneGain));
    humGain = gain(0, out); var beat = gain(0.5, humGain); hum = osc('sine', 62); hum.connect(beat); osc('sine', 93.4).connect(gain(0.3, beat)); throb = osc('sine', 5); depth = gain(0.45, beat.gain); throb.connect(depth);
  }
  root.Wave = {
    on: false,
    toggle: function () { if (!ctx) build(); this.on = !this.on; if (this.on) ctx.resume(); out.gain.setTargetAtTime(this.on ? 0.5 : 0, ctx.currentTime, 0.15); if (tune) tune.toggle(); return this.on; },
    /* pitch in Hz, loud from 0 to 1 */
    set: function (pitch, loud, inBreak, sec) {
      if (!ctx || !this.on) return; if (ctx.state !== 'running') { ctx.resume(); return; }
      var t = ctx.currentTime, k = Math.max(0, Math.min(1, (pitch - 16) / 24));
      if (inBreak) { toneGain.gain.setTargetAtTime(0, t, 0.2); humGain.gain.setTargetAtTime(0, t, 0.2); if (tune) tune.set(0, true, sec); return; }
      tone.frequency.setTargetAtTime(pitch, t, 0.06); second.frequency.setTargetAtTime(pitch * 2, t, 0.06); throb.frequency.setTargetAtTime(Math.min(pitch, 30), t, 0.1);
      /* the ear is much keener at high pitch, so the level comes down as the pitch goes up */
      toneGain.gain.setTargetAtTime(k * loud * 0.6 * Math.min(1, Math.sqrt(150 / Math.max(pitch, 1))), t, 0.08); humGain.gain.setTargetAtTime((1 - k) * loud * 0.5, t, 0.3);
    }
  };
})(window);
