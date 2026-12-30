// Plays zones in the browser, close to how a soundfont player would.
import { speed } from './sf2.js?v=10';

let ctx, out;
const buffers = new WeakMap(), voices = new Map();

export function wake() {
  if (!ctx) {
    // Asks iPhones to play sound even when the phone is set to silent.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
    ctx = new AudioContext({ latencyHint: 'interactive' });
    const limit = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.5;
    out.connect(limit).connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume();
}
function bufferOf(s) {
  if (!buffers.has(s)) {
    const d = s.data, rate = Math.min(96000, Math.max(8000, Math.round(s.rate)));
    const b = ctx.createBuffer(1, Math.max(1, d.length), rate), c = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) c[i] = d[i] / 32768;
    buffers.set(s, { b, ratio: s.rate / rate });
  }
  return buffers.get(s);
}
const level = dB => Math.max(1e-4, 10 ** (-dB / 20));

export function start(key, zones) {
  stop(key); wake();
  const now = ctx.currentTime, notes = zones.map(z => {
    const { b, ratio } = bufferOf(z.sample), src = ctx.createBufferSource(), g = ctx.createGain(), e = z.env;
    src.buffer = b; src.playbackRate.value = speed(z, key) * ratio;
    if (z.sample.loop) { src.loop = true; src.loopStart = z.sample.ls / b.sampleRate; src.loopEnd = z.sample.le / b.sampleRate; }
    const a = Math.max(0.002, e.a), fall = e.d * Math.min(e.s, 80) / 100, low = e.s > 0 ? level(e.s) : 1;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + a);
    if (e.s > 0) g.gain.exponentialRampToValueAtTime(low, now + a + Math.max(0.005, fall));
    let tail = g;
    if (z.pan && ctx.createStereoPanner) { tail = ctx.createStereoPanner(); tail.pan.value = z.pan; g.connect(tail); }
    src.connect(g); tail.connect(out); src.start(now);
    const at = t => t < a ? t / a : e.s <= 0 ? 1 : t < a + fall ? low ** ((t - a) / fall) : low;
    return { src, g, at, r: Math.min(8, Math.max(0.01, e.r * 0.8)) };
  });
  voices.set(key, { now, notes });
}
export function stop(key) {
  const v = voices.get(key); if (!v) return;
  voices.delete(key);
  const t = ctx.currentTime;
  for (const n of v.notes) {
    const from = Math.max(1e-4, n.at(t - v.now));
    n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(from, t);
    n.g.gain.exponentialRampToValueAtTime(1e-4, t + n.r);
    n.src.stop(t + n.r + 0.02);
  }
}
export const stopAll = () => [...voices.keys()].forEach(stop);
export const held = key => { const v = voices.get(key); return v ? ctx.currentTime - v.now : -1; };

/* ---------- Songs and recordings ---------- */

let playing = null;
export function stopSong() {
  if (!playing) return;
  const p = playing; playing = null; clearInterval(p.timer);
  p.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
  setTimeout(() => { for (const s of p.sources) try { s.stop(); } catch { /* already ended */ } p.bus.disconnect(); }, 150);
  p.done?.();
}
function begin(total, done) {
  stopSong(); wake();
  const bus = ctx.createGain(); bus.connect(out);
  return playing = { bus, sources: new Set(), from: ctx.currentTime + 0.1, total, done };
}
export const songTime = () => playing ? { at: Math.max(0, Math.min(playing.total, ctx.currentTime - playing.from)), total: playing.total } : null;

export function playRecording(channels, rate, done) {
  const p = begin(channels[0].length / rate, done), b = ctx.createBuffer(channels.length, channels[0].length, Math.max(8000, rate));
  channels.forEach((d, k) => { const c = b.getChannelData(k); for (let i = 0; i < d.length; i++) c[i] = d[i] / 32768; });
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate / b.sampleRate; s.connect(p.bus); s.start(p.from); p.sources.add(s);
  s.onended = () => { if (playing === p) stopSong(); };
}

// instruments: Map from program number to instrument. seconds: ticks to seconds.
export function playSong(song, instruments, seconds, done) {
  const p = begin(song.seconds, done), loud = v => (v / 127) ** 2;
  const channels = song.tracks.map(() => {
    const gain = ctx.createGain(), pan = ctx.createStereoPanner(); gain.connect(pan).connect(p.bus);
    return { gain, pan, prog: 0, vol: 127, expr: 127, bend: 1, notes: [] };
  });
  const events = song.tracks.flatMap(({ events }, c) => events.map(e => ({ e, c, at: seconds(e.t) }))).sort((a, b) => a.at - b.at);   // stable, so each track keeps its order
  let next = 0;
  const pump = () => {
    // Look further ahead than a background tab's timer can lag.
    const ahead = ctx.currentTime + 1.5;
    while (next < events.length && p.from + events[next].at < ahead) {
      const { e, c, at } = events[next++], ch = channels[c], t = Math.max(ctx.currentTime, p.from + at);
      if (e.k === 'prog') ch.prog = e.v;
      else if (e.k === 'pan') ch.pan.pan.setValueAtTime(Math.max(-1, Math.min(1, (e.v - 64) / 63)), t);
      else if (e.k === 'vol' || e.k === 'expr') { ch[e.k] = e.v; ch.gain.gain.setValueAtTime(loud(ch.vol) * loud(ch.expr), t); }
      else if (e.k === 'bend') { ch.bend = 2 ** (e.v / 12); ch.notes = ch.notes.filter(n => n.end > t); for (const n of ch.notes) n.src.playbackRate.setValueAtTime(n.rate * ch.bend, t); }
      else if (e.k === 'on') {
        const stopAt = p.from + seconds(e.t + e.dur);
        for (const z of instruments.get(ch.prog)?.zones || []) if (e.key >= z.lo && e.key <= z.hi) note(p, ch, z, e, t, Math.max(t + 0.01, stopAt));
      }
    }
    if (ctx.currentTime > p.from + p.total + 1) stopSong();
  };
  p.timer = setInterval(pump, 100); pump();
}
function note(p, ch, z, { key, vel }, t, off) {
  const { b, ratio } = bufferOf(z.sample), src = ctx.createBufferSource(), g = ctx.createGain(), e = z.env, top = (vel / 127) ** 2;
  const rate = speed(z, key) * ratio; src.buffer = b; src.playbackRate.setValueAtTime(rate * ch.bend, t);
  if (z.sample.loop) { src.loop = true; src.loopStart = z.sample.ls / b.sampleRate; src.loopEnd = z.sample.le / b.sampleRate; }
  const a = Math.max(0.002, e.a), fall = Math.max(0.005, e.d * Math.min(e.s, 80) / 100), low = e.s > 0 ? level(e.s) : 1, held = off - t;
  const at = s => s < a ? s / a : e.s <= 0 ? 1 : s < a + fall ? low ** ((s - a) / fall) : low;
  const end = off + Math.min(4, Math.max(0.01, e.r * 0.8)), now = Math.max(1e-4, at(held));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top * Math.min(1, held / a), t + Math.min(a, held));
  if (e.s > 0 && held > a) g.gain.exponentialRampToValueAtTime(top * (held < a + fall ? now : low), t + Math.min(held, a + fall));
  g.gain.setValueAtTime(top * now, off); g.gain.exponentialRampToValueAtTime(1e-5, end);
  src.connect(g);
  if (z.pan) { const s = ctx.createStereoPanner(); s.pan.value = z.pan; g.connect(s).connect(ch.gain); } else g.connect(ch.gain);
  src.start(t); src.stop(end + 0.02); p.sources.add(src); if (ch.notes.length > 64) ch.notes = ch.notes.filter(n => n.end > t);
  ch.notes.push({ src, rate, end });
  src.onended = () => { p.sources.delete(src); g.disconnect(); };
}
