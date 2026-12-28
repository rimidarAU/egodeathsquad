// Reads instruments from GBA games that use Nintendo's standard sound driver (MusicPlayer2000, or "Sappy").
import { Sample } from './sf2.js?v=4';
import { assemble, Walk, isMusic } from './seq.js?v=4';

const FRAME = 59.7275;            // envelope steps each second
const MIX_RATE = 13379;           // the driver's usual output rate, used by fixed-pitch voices
const DELTA = [0, 1, 4, 9, 16, 25, 36, 49, -64, -49, -36, -25, -16, -9, -4, -1];
const ROM = 0x08000000;
const LENGTHS = [...Array(25).keys(), 28, 30, 32, 36, 40, 42, 44, 48, 52, 54, 56, 60, 64, 66, 68, 72, 76, 78, 80, 84, 88, 90, 92, 96];

export function readGBA(buffer) {
  const u8 = new Uint8Array(buffer), dv = new DataView(buffer), size = u8.length;
  const words = new Uint32Array(buffer, 0, size >> 2);
  const at = p => { const o = p - ROM; return o >= 0x100 && o < size ? o : -1; };
  const u32 = o => dv.getUint32(o, true);

  // A song header: track count, block count, priority, reverb, voice group, then one pointer for each track.
  const songs = new Map();
  function song(o) {
    if (songs.has(o)) return songs.get(o);
    let s = null;
    if (o > 0 && !(o & 3) && o + 8 <= size) {
      const n = u8[o], voices = at(u32(o + 4));
      if (n <= 16 && u8[o + 1] <= 16 && voices > 0 && !(voices & 3) && o + 8 + n * 4 <= size) {
        const tracks = [];
        for (let i = 0; i < n; i++) tracks.push(at(u32(o + 8 + i * 4)));
        if (tracks.every(t => t > 0)) s = { voices, tracks };
      }
    }
    songs.set(o, s);
    return s;
  }
  const entry = o => {
    if (o + 8 > size) return null;
    const p = words[o >> 2];
    return p >= ROM && p < ROM + size && u8[o + 5] === 0 && u8[o + 7] === 0 && u8[o + 4] < 32 && u8[o + 6] < 32 ? song(p - ROM) : null;
  };

  // The song table is a long run of { song pointer, player, player } entries.
  const found = [];
  for (let o = 0; o + 8 <= size; o += 4) {
    if (!entry(o)) continue;
    const run = [];
    let p = o, s;
    while ((s = entry(p))) { s.number ??= run.length; run.push(s); p += 8; }
    const real = run.filter(s => s.tracks.length);
    if (real.length >= 3) { found.push(...real); o = p - 4; }
  }

  // Which voices each group's songs ask for.
  const groups = new Map(), played = [], done = new Set();
  for (const s of found) {
    if (done.has(s)) continue; done.add(s);
    const seq = assemble(s.tracks, walk, 24);
    if (!groups.has(s.voices)) groups.set(s.voices, { songs: 0, used: new Set() });
    const g = groups.get(s.voices); g.songs++;
    for (const p of seq.programs) g.used.add(p);
    if (seq.notes) played.push({ seq, voices: s.voices, number: s.number });
  }

  // Reads one track's commands.
  function walk(start, stopAtLoop, end) {
    const w = new Walk(start, 0), held = new Map(), loops = new Map();
    let status = 0, key = 60, vel = 127, gate = 0, shift = 0, bend = 0, range = 2, tune = 0, vibrato = true, depth = 0;
    const pitch = () => w.add('bend', (bend * range + tune) / 64);
    const arg = () => w.o < size && u8[w.o] < 0x80 ? u8[w.o++] : -1;
    const loud = v => 127 * Math.sqrt(v / 127);      // this driver's volumes are linear; MIDI's are not
    const release = k => { const n = held.get(k); if (n) { n.dur = Math.max(1, w.t - n.t); w.tail = Math.max(w.tail, w.t); held.delete(k); } };
    while (w.o < size && w.step(end)) {
      let b = u8[w.o];
      if (b < 0x80) { if (!status) { w.o++; continue; } b = status; } else { w.o++; if (b >= 0xbd) status = b; }
      if (b <= 0xb0) { w.t += LENGTHS[b - 0x80]; continue; }
      if (b >= 0xcf) {
        const k = arg(); if (k >= 0) { key = k; const v = arg(); if (v >= 0) { vel = v; gate = Math.max(0, arg()); } else gate = 0; } else gate = 0;
        const at = key + shift;
        if (b === 0xcf) { release(at); held.set(at, w.note(at, loud(vel), 1)); } else w.note(at, loud(vel), LENGTHS[b - 0xcf] + gate);
        continue;
      }
      if (b === 0xb1) break;
      if (b === 0xb2 || b === 0xb3 || b === 0xb5) {
        const from = w.o, count = b === 0xb5 ? u8[w.o++] : 0;
        if (w.o + 4 > size) break;
        const to = at(u32(w.o)); w.o += 4; if (to <= 0) break;
        if (b === 0xb3) { if (w.calls.length > 8) break; w.calls.push(w.o); w.o = to; }
        else if (b === 0xb5 && count) { const n = (loops.get(from) || 0) + 1; if (n < count) { loops.set(from, n); w.o = to; } else loops.delete(from); }
        else if (w.jump(to) && stopAtLoop) break;
      } else if (b === 0xb4) { if (w.calls.length) w.o = w.calls.pop(); }
      else if (b === 0xb9) { const op = u8[w.o]; w.o += 3; if (op >= 6) w.o += 4; }
      else if (b === 0xba) w.o++;
      else if (b === 0xbb) w.add('tempo', u8[w.o++] * 2);
      else if (b === 0xbc) shift = u8[w.o++] << 24 >> 24;
      else if (b === 0xce) { const k = arg(); if (k >= 0) key = k; release(key + shift); }
      else if (b === 0xcd) { const x = arg(); w.o += x === 1 || x === 13 ? 4 : x === 12 ? 2 : x === 0 || x === 3 ? 0 : 1; }
      else {
        const v = arg(); if (v < 0) continue;
        if (b === 0xbd) w.add('prog', v); else if (b === 0xbe) w.add('vol', loud(v)); else if (b === 0xbf) w.add('pan', v);
        else if (b === 0xc0) { bend = v - 64; pitch(); } else if (b === 0xc1) { range = v; if (bend) pitch(); } else if (b === 0xc8) { tune = v - 64; pitch(); }
        else if (b === 0xc4) { depth = v; if (vibrato) w.add('mod', v); } else if (b === 0xc5) { vibrato = v === 0; w.add('mod', vibrato ? depth : 0); }
      }
    }
    for (const k of [...held.keys()]) release(k);
    return w.done();
  }

  const samples = new Map();
  function wave(p, compressed) {
    const o = at(p);
    if (o < 0 || o & 3 || o + 16 > size) return null;
    if (samples.has(o)) return samples.get(o);
    const n = u32(o + 12), freq = u32(o + 4), ls = u32(o + 8);
    const packed = compressed || dv.getUint16(o, true) === 1;
    const bytes = packed ? Math.ceil(n / 64) * 33 : n;
    let s = null;
    if (n > 15 && n < 0x1000000 && freq >= 1024 * 500 && freq < 1024 * 100000 && o + 16 + bytes <= size && dv.getUint16(o, true) <= 1)
      s = new Sample({ name: 'Sample ' + o.toString(16).toUpperCase().padStart(6, '0'), rate: freq / 1024, loop: (u8[o + 3] & 0xc0) !== 0 && ls < n, ls, le: n },
        () => packed ? unpack(o + 16, n) : Int16Array.from(new Int8Array(buffer, o + 16, n), v => v * 256));
    samples.set(o, s);
    return s;
  }
  function unpack(o, n) {
    const out = new Int16Array(n);
    let i = 0;
    while (i < n) {
      let v = u8[o] << 24 >> 24;
      out[i++] = v * 256;
      for (let k = 1; k < 64 && i < n; k++) {
        const b = u8[o + 1 + (k >> 1)];
        v = (v + DELTA[k & 1 ? b & 15 : b >> 4]) << 24 >> 24;
        out[i++] = v * 256;
      }
      o += 33;
    }
    return out;
  }
  const reversed = new Map();
  function reverse(s) {
    if (!reversed.has(s)) reversed.set(s, new Sample({ name: s.name + ' rev', rate: s.rate }, () => s.data.slice().reverse()));
    return reversed.get(s);
  }

  const cache = new Map();
  const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

  const pcmEnv = o => {
    const [a, d, s, r] = u8.subarray(o + 8, o + 12);
    const fall = v => v === 0 ? 0 : v === 255 ? 100 / (-20 * Math.log10(255 / 256)) / FRAME : 100 / (-20 * Math.log10(v / 256)) / FRAME;
    return { a: a === 0 ? 0 : a >= 255 ? 0 : 255 / a / FRAME, d: s === 255 ? 0 : fall(d), s: s ? -20 * Math.log10(s / 255) : 100, r: fall(r) };
  };
  const psgEnv = o => {
    const [a, d, s, r] = u8.subarray(o + 8, o + 12).map((v, i) => i === 2 ? Math.min(v, 15) : v & 7);
    // These chips fade in a straight line, which reaches silence sooner than the same time in decibels suggests.
    return { a: a * 15 / FRAME, d: d * 15 / FRAME * 2, s: s ? -20 * Math.log10(s / 15) : 100, r: r * 15 / FRAME * 2 };
  };

  // One 12-byte voice, as a zone centred on middle C, or null.
  function voice(o) {
    const type = u8[o], base = { lo: 0, hi: 127, root: 60, cents: 0, scale: 100, pan: 0 };
    if (type & 0xc0) return null;
    const psg = type & 7, p = u32(o + 4);
    if (psg === 0) {
      let s = wave(p, (type & 0x20) !== 0);
      if (!s) return null;
      if (type & 0x10) s = reverse(s);
      const z = { ...base, sample: s, env: pcmEnv(o) };
      if (type & 0x08) { z.scale = 0; z.cents = Math.round(1200 * Math.log2(MIX_RATE / s.rate)); }
      return z;
    }
    if (type > 0x0f) return null;
    if (psg === 1 || psg === 2) return p > 3 ? null : { ...base, sample: once('sq' + p, () => square(p)), env: psgEnv(o) };
    if (psg === 3) {
      const w = at(p);
      return w < 0 || w + 16 > size ? null : { ...base, sample: once('wave' + w, () => wavetable(w)), env: psgEnv(o) };
    }
    if (psg === 4) return p > 1 ? null : { ...base, sample: once('noise' + p, () => noise(p)), scale: 300, env: psgEnv(o) };
    return null;
  }
  function wavetable(w) {
    return new Sample({ name: 'Wave ' + w.toString(16).toUpperCase(), rate: 32 * 8 * 130.8128, loop: true }, () => {
      const out = new Int16Array(256);
      for (let i = 0; i < 256; i++) { const s = i >> 3, b = u8[w + (s >> 1)]; out[i] = ((s & 1 ? b & 15 : b >> 4) - 7.5) * 1600; }
      return out;
    });
  }

  const kindOf = z => z.sample.name.startsWith('Square') ? 'Square wave' : z.sample.name.startsWith('Wave ') ? 'Wavetable'
    : z.sample.name.startsWith('Noise') ? 'Noise' : 'Sample';
  const panOf = o => u8[o + 3] & 0x80 ? ((u8[o + 3] & 0x7f) - 64) / 64 : 0;

  function instrument(o) {
    if (o + 12 > size) return null;
    const type = u8[o];
    if (type === 0x80) {                       // drum kit: one voice for each key
      const g = at(u32(o + 4)); if (g < 0 || g & 3) return null;
      const zones = [];
      for (let k = 0; k < 128 && g + k * 12 + 12 <= size; k++) {
        const z = voice(g + k * 12); if (!z) continue;
        const key = u8[g + k * 12 + 1], shift = z.scale ? (key - 60) * z.scale : 0;
        zones.push({ ...z, lo: k, hi: k, root: k, cents: z.cents + shift, pan: panOf(g + k * 12) });
      }
      return zones.length ? { kind: 'Drum kit', zones } : null;
    }
    if (type === 0x40) {                       // key split: a table says which voice each key uses
      const g = at(u32(o + 4)), t = at(u32(o + 8)); if (g < 0 || t < 0 || g & 3 || t + 128 > size) return null;
      const zones = [];
      for (let k = 0; k < 128; k++) {
        const v = u8[t + k], last = zones[zones.length - 1];
        if (last && last.v === v && last.hi === k - 1) { last.hi = k; continue; }
        const z = v < 128 && g + v * 12 + 12 <= size ? voice(g + v * 12) : null;
        if (z) zones.push({ ...z, lo: k, hi: k, v });
      }
      return zones.length ? { kind: 'Key split', zones } : null;
    }
    const z = voice(o);
    return z && { kind: kindOf(z), zones: [z] };
  }

  const banks = [], bankAt = new Map();
  for (const [o, g] of [...groups].sort((a, b) => a[0] - b[0])) {
    const list = [];
    for (let i = 0; i < 128; i++) {
      const v = instrument(o + i * 12);
      if (!v) continue;
      const name = v.kind === 'Drum kit' || v.kind === 'Key split' ? `${v.kind} ${i}` : v.zones[0].sample.name;
      list.push({ program: i, name, ...v, used: g.used.has(i) });
    }
    if (list.length) banks.push({ name: `Bank ${banks.length + 1}`, instruments: list }), bankAt.set(o, banks.at(-1));
  }
  const tunes = played.sort((a, b) => a.number - b.number).map(({ seq, voices, number }) => {
    const name = 'Song ' + String(number).padStart(3, '0');
    return { name, seq, bank: bankAt.get(voices) || null, music: isMusic('', seq) };
  });
  if (banks.length) return { banks, songs: tunes, streams: [], archives: [], loose: false };

  // No song table: collect anything that looks like a sample, without instrument settings.
  const list = [];
  for (let o = 0x100; o + 32 < size; o += 4) {
    const w = words[o >> 2];
    if (w !== 0 && w !== 0x40000000) continue;
    const freq = words[(o >> 2) + 1], ls = words[(o >> 2) + 2], n = words[(o >> 2) + 3];
    if (freq < 1024 * 2000 || freq > 1024 * 48000 || n < 256 || n > 0x200000 || o + 16 + n > size || ls >= n) continue;
    if (!soundsReal(o + 16, n)) continue;
    const s = wave(ROM + o, false);
    if (!s) continue;
    list.push({ program: list.length, name: s.name, kind: 'Sample', used: true,
      zones: [{ lo: 0, hi: 127, sample: s, root: 60, cents: 0, scale: 100, pan: 0, env: { a: 0, d: 0, s: 0, r: 0.1 } }] });
    o += 12 + (n & ~3);
  }
  return { banks: list.length ? [{ name: 'Loose samples', instruments: list }] : [], songs: [], streams: [], archives: [], loose: true };

  // Audio moves smoothly from point to point; code and graphics do not.
  function soundsReal(o, n) {
    const m = Math.min(n, 4096);
    let step = 0, level = 0, prev = 0;
    for (let i = 0; i < m; i++) { const v = u8[o + i] << 24 >> 24; step += Math.abs(v - prev); level += Math.abs(v); prev = v; }
    return level / m > 1.5 && step < level * 0.7;
  }
}

export function square(duty) {
  const high = [1, 2, 4, 6][duty];
  return new Sample({ name: `Square ${['12.5', '25', '50', '75'][duty]}%`, rate: 128 * 261.6256, loop: true },
    () => Int16Array.from({ length: 128 }, (_, i) => (i >> 4) < high ? 11000 : -11000));
}
function noise(short) {
  return new Sample({ name: short ? 'Noise, metallic' : 'Noise', rate: 4096 * 8, loop: true }, () => {
    const steps = short ? 127 : 8192, out = new Int16Array(steps * 8);
    let r = short ? 0x40 : 0x4000;
    for (let i = 0; i < steps; i++) {
      const bit = r & 1; r >>= 1; if (bit) r ^= short ? 0x60 : 0x6000;
      out.fill(bit ? 8000 : -8000, i * 8, i * 8 + 8);
    }
    return out;
  });
}
