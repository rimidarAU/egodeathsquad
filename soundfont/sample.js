// Turning one recording into an instrument: decoding, pitch detection, loop finding.
import { Sample } from './sf2.js?v=11';

export async function decode(file) {
  const buf = await file.arrayBuffer(), wav = readWav(buf);
  let rate = wav && wav.rate >= 8000 && wav.rate <= 96000 ? wav.rate : 44100, ctx;
  try { ctx = new OfflineAudioContext(1, 1, rate); } catch { rate = 44100; ctx = new OfflineAudioContext(1, 1, rate); }   // not every browser allows every rate
  const audio = await ctx.decodeAudioData(buf);
  const x = new Float32Array(audio.length);
  for (let c = 0; c < audio.numberOfChannels; c++) { const d = audio.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] += d[i] / audio.numberOfChannels; }
  const loop = wav && wav.rate === rate && wav.loop && wav.loop[0] < wav.loop[1] && wav.loop[1] <= x.length ? wav.loop : null;
  return { x, rate, loop };
}

// Browsers ignore the loop points some WAV files carry, so read those directly.
function readWav(buf) {
  const dv = new DataView(buf);
  if (buf.byteLength < 44 || dv.getUint32(0) !== 0x52494646 || dv.getUint32(8) !== 0x57415645) return null;
  const out = { rate: 0, loop: null };
  for (let o = 12; o + 8 <= buf.byteLength;) {
    const tag = dv.getUint32(o), n = dv.getUint32(o + 4, true);
    if (tag === 0x666d7420 && o + 16 <= buf.byteLength) out.rate = dv.getUint32(o + 12, true);
    if (tag === 0x736d706c && o + 60 <= buf.byteLength && dv.getUint32(o + 36, true) > 0) out.loop = [dv.getUint32(o + 52, true), dv.getUint32(o + 56, true) + 1];
    o += 8 + n + (n & 1);
  }
  return out;
}

// Skips silence at each end, and keeps at most the first 10 seconds.
export function trim(x, rate) {
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v));
  if (top < 1e-4) return null;
  let a = 0, b = x.length; const gate = top * 0.01;
  while (a < b && Math.abs(x[a]) < gate) a++;
  while (b > a && Math.abs(x[b - 1]) < gate) b--;
  a = Math.max(0, a - Math.round(rate * 0.002));
  return [a, Math.min(b, a + rate * 10)];
}

// YIN pitch detection. Returns { key, cents } or null when there is no clear note.
export function detect(x, rate, a, b) {
  // Low-rate recordings leave too few points in each wave of a high note, so fill in between them first.
  const up = Math.ceil(40000 / rate);
  if (up > 1) {
    const end = Math.min(b, a + rate * 4), y = new Float32Array((end - a) * up), H = 12;
    for (let f = 0; f < up; f++) {
      const t = f / up, taps = [];
      for (let k = 1 - H; k <= H; k++) { const d = Math.PI * (t - k); taps.push(d ? Math.sin(d) / d * Math.cos(d / 2 / (H + 1)) ** 2 : 1); }
      for (let i = 0; i < end - a; i++) { let v = 0; for (let k = 0; k < 2 * H; k++) v += (x[a + i + k + 1 - H] || 0) * taps[k]; y[i * up + f] = v; }
    }
    return detect(y, rate * up, 0, y.length);
  }
  const hits = [], lags = Math.floor(rate / 40), W = Math.min(2048, lags);
  if (b - a < 256) return null;
  for (let w = 0; w < 8; w++) {
    const at = a + Math.floor((b - a) * (0.08 + w * 0.09)), most = Math.min(lags, Math.floor((b - at) / 2)), win = Math.min(W, b - at - most);
    if (most < 32 || win < 64) continue;
    let power = 0; for (let i = 0; i < win; i++) power += x[at + i] ** 2;
    if (power / win < 1e-6) continue;
    const d = new Float32Array(most); let sum = 0, best = 0;
    for (let t = 1; t < most; t++) {
      let s = 0; for (let i = 0; i < win; i++) { const v = x[at + i] - x[at + i + t]; s += v * v; }
      sum += s; d[t] = sum ? s * t / sum : 1;
    }
    for (let t = Math.max(2, Math.floor(rate / 4500)); t < most - 1; t++) if (d[t] < 0.15) { while (t < most - 2 && d[t + 1] < d[t]) t++; best = t; break; }
    if (!best) continue;
    const p = d[best - 1], q = d[best], r = d[best + 1], bend = p - 2 * q + r;
    hits.push(69 + 12 * Math.log2(rate / (best + (bend ? (p - r) / 2 / bend : 0)) / 440));
  }
  if (hits.length < 2) return null;
  hits.sort((p, q) => p - q);
  const mid = hits[hits.length >> 1];
  if (hits.filter(h => Math.abs(h - mid) < 0.6).length < hits.length / 2) return null;
  const key = Math.round(mid);
  return key < 0 || key > 127 ? null : { key, cents: Math.round((mid - key) * 100) };
}

// Finds two similar points, so the join between them is hard to hear.
export function findLoop(x, a, b) {
  const len = b - a;
  if (len < 4096) return [a + (len >> 2), b];
  const end = a + Math.floor(len * 0.9), W = 1024, from = a + Math.max(W, Math.floor(len * 0.35)), to = Math.min(from + 20000, a + Math.floor(len * 0.65));
  let best = from, score = Infinity;
  for (let s = from; s < to; s++) {
    let e = 0; for (let i = 1; i <= W && e < score; i += 4) { const v = x[s - i] - x[end - i]; e += v * v; }
    if (e < score) { score = e; best = s; }
  }
  return [best, end];
}

// s: { x, rate, a, b, ls, le, loop, ownLoop, name }
export function render(s) {
  const end = s.loop ? Math.max(s.le, s.ls + 32) : s.b, out = s.x.slice(s.a, Math.min(end, s.x.length));
  const ls = s.ls - s.a, le = out.length;
  if (s.loop && !s.ownLoop) {
    const n = Math.min(ls, (le - ls) >> 1, Math.round(s.rate * 0.03));
    for (let i = 0; i < n; i++) { const t = (i + 1) / n; out[le - n + i] = out[le - n + i] * (1 - t) + out[ls - n + i] * t; }
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v));
  const gain = top ? 31000 / top : 0, pcm = Int16Array.from(out, v => v * gain);
  return new Sample({ name: s.name, rate: s.rate, loop: s.loop, ls, le }, () => pcm);
}

// The sound the page opens with: a plucked string on A3.
export function testTone() {
  const rate = 44100, x = new Float32Array(rate * 1.6);
  for (let h = 1; h < 14; h++) for (let i = 0, w = 2 * Math.PI * 220 * h / rate; i < x.length; i++)
    x[i] += Math.sin(w * i) * Math.sin(h * 0.9) / h * Math.exp(-i / rate * (1.4 + h * 0.8)) * Math.min(1, i / 90);
  return { x, rate, loop: null };
}
