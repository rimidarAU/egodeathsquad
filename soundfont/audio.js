// Plays zones in the browser, close to how a soundfont player would.
import { speed } from './sf2.js?v=1';

let ctx, out;
const buffers = new WeakMap(), voices = new Map();

export function wake() {
  if (!ctx) {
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
