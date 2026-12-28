// Reads instruments from the SDAT sound archives used by most DS games.
import { Sample } from './sf2.js?v=4';
import { assemble, Walk, isMusic } from './seq.js?v=4';

const TICK = 192;                 // envelope steps each second
const FLOOR = 723 * 128;          // silence, in the driver's units (72.3 dB)
const STEPS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118,
  130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411,
  1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487,
  12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const INDEX = [-1, -1, -1, -1, 2, 4, 6, 8];
const FAST_ATTACK = [0, 1, 5, 14, 26, 38, 51, 63, 73, 84, 92, 100, 109, 116, 123, 127, 132, 137, 143];

function attack(v) {
  if (v > 127) return 0;
  const k = v >= 109 ? FAST_ATTACK[127 - v] : 255 - v;
  let level = FLOOR, n = 0;
  while (level > 256 && n < 20000) { level = level * k >> 8; n++; }   // to within 2 dB of full
  return n <= 1 ? 0 : n / TICK;
}
function fall(v) {
  if (v > 127) return 0;
  const step = v === 127 ? 65535 : v === 126 ? 15360 : v < 50 ? v * 2 + 1 : Math.floor(7680 / (126 - v));
  return FLOOR / step / TICK * 100 / 72.3;
}

export function readSDAT(buffer) {
  const u8 = new Uint8Array(buffer), dv = new DataView(buffer), end = u8.length;
  const u16 = o => dv.getUint16(o, true), u32 = o => dv.getUint32(o, true);
  const tag = (o, t) => o + 4 <= end && [...t].every((c, i) => u8[o + i] === c.charCodeAt(0));
  const symb = u32(0x10), info = u32(0x18), fat = u32(0x20);
  if (!tag(info, 'INFO') || !tag(fat, 'FAT ')) return null;

  const file = id => {
    if (id >= u32(fat + 8)) return null;
    const o = u32(fat + 12 + id * 16), n = u32(fat + 16 + id * 16);
    return n && o + n <= end ? { o, n } : null;
  };
  // Record lists: 0 songs, 1 sound effect archives, 2 banks, 3 wave archives, 7 recorded streams.
  const records = i => {
    const l = info + u32(info + 8 + i * 4), n = u32(l);
    return Array.from({ length: Math.min(n, 65536) }, (_, k) => { const r = u32(l + 4 + k * 4); return r ? info + r : 0; });
  };
  const names = i => {
    if (!symb || !tag(symb, 'SYMB') || !u32(symb + 8 + i * 4)) return [];
    const l = symb + u32(symb + 8 + i * 4), n = u32(l);
    return Array.from({ length: Math.min(n, 65536) }, (_, k) => {
      return text(u32(l + 4 + k * 4));
    });
  };
  const text = r => { let s = ''; if (r) for (let p = symb + r; p < end && u8[p] && s.length < 60; p++) s += String.fromCharCode(u8[p]); return s; };

  const archives = records(3), archiveNames = names(3), samples = new Map();
  function wave(war, i) {
    const key = war * 65536 + i;
    if (samples.has(key)) return samples.get(key);
    let s = null;
    const f = archives[war] ? file(u32(archives[war]) & 0xffffff) : null;
    if (f && tag(f.o, 'SWAR') && i < u32(f.o + 0x38)) {
      const h = f.o + u32(f.o + 0x3c + i * 4), type = u8[h];
      const ls = u16(h + 6) * 4, bytes = ls + u32(h + 8) * 4, o = h + 12;
      if (type < 3 && bytes >= 8 && o + bytes <= end) {
        const points = b => type === 0 ? b : type === 1 ? b >> 1 : Math.max(0, (b - 4) * 2);
        const war4 = (archiveNames[war] || 'WAVE' + war).replace(/^(SWAR|WAVE_ARC|WAVE)_/i, '').slice(0, 14);
        s = new Sample({ name: `${war4} ${i}`, rate: u16(h + 2) || 22050, loop: u8[h + 1] !== 0, ls: points(ls), le: points(bytes) },
          () => type === 0 ? Int16Array.from(new Int8Array(buffer, o, bytes), v => v * 256)
            : type === 1 ? Int16Array.from({ length: bytes >> 1 }, (_, k) => dv.getInt16(o + k * 2, true))
              : adpcm(dv, o, bytes));
      }
    }
    samples.set(key, s);
    return s;
  }
  const chip = new Map();
  const once = (k, f) => { if (!chip.has(k)) chip.set(k, f()); return chip.get(k); };

  function zone(type, o, wars, lo, hi) {
    if (o + 10 > end) return null;
    const id = u16(o), [note, a, d, s, r, pan] = u8.subarray(o + 4, o + 10);
    const sample = type === 1 || type === 4 ? wave(wars[u16(o + 2) & 3], id)
      : type === 2 ? once('p' + (id & 7), () => pulse(id & 7)) : type === 3 ? once('n', hiss) : null;
    if (!sample) return null;
    return { lo, hi, sample, root: Math.min(note, 127), cents: 0, scale: 100, pan: pan > 127 ? 0 : (pan - 64) / 64,
      env: { a: attack(a), d: s >= 127 ? 0 : fall(d), s: s ? Math.min(72.3, -40 * Math.log10(Math.min(s, 127) / 127)) : 100, r: fall(r) } };
  }

  const banks = [], bankAt = new Map(), heard = new Set(), bankNames = names(2);
  const readBank = (r, n) => {
    const f = r && file(u16(r)); if (!f || !tag(f.o, 'SBNK')) return;
    const wars = [0, 1, 2, 3].map(i => u16(r + 4 + i * 2)), list = [];
    wars.forEach(w => heard.add(w));
    const count = Math.min(u32(f.o + 0x38), 16384);
    for (let i = 0; i < count && f.o + 0x40 + i * 4 <= end; i++) {
      const e = f.o + 0x3c + i * 4, type = u8[e], o = f.o + u16(e + 1);
      let zones = [], kind = '';
      if (type >= 1 && type <= 4) { zones = [zone(type, o, wars, 0, 127)]; kind = ['', 'Sample', 'Square wave', 'Noise', 'Sample'][type]; }
      else if (type === 16) {
        const lo = u8[o], hi = Math.min(127, u8[o + 1]); kind = 'Drum kit';
        for (let k = lo; k <= hi; k++) zones.push(zone(u16(o + 2 + (k - lo) * 12), o + 4 + (k - lo) * 12, wars, k, k));
      } else if (type === 17) {
        kind = 'Key split';
        for (let k = 0, lo = 0; k < 8 && lo < 128; k++) {
          const hi = Math.min(127, u8[o + k]); if (hi < lo) break;
          zones.push(zone(u16(o + 8 + k * 12), o + 10 + k * 12, wars, lo, hi)); lo = hi + 1;
        }
      }
      zones = zones.filter(Boolean);
      if (zones.length) list.push({ program: i, kind, zones, used: true, name: zones.length > 1 || type > 4 ? `${kind} ${i}` : zones[0].sample.name });
    }
    if (list.length) banks.push({ name: bankNames[n] || `Bank ${n}`, instruments: list }), bankAt.set(n, banks.at(-1));
  };
  // One damaged item should not lose the rest.
  const each = (list, read) => list.forEach((r, n) => { if (r) try { read(r, n); } catch (e) { if (!(e instanceof RangeError)) throw e; } });
  each(records(2), readBank);

  const songs = [], addSong = (name, base, start, stop, bank, volume, effect) => {
    const seq = readSequence(dv, base, start, stop, volume);
    if (seq.notes) songs.push({ name, seq, bank: bankAt.get(bank) || null, music: !effect && isMusic(name, seq) });
  };
  const songNames = names(0);
  each(records(0), (r, n) => {
    const f = file(u16(r)); if (!f || !tag(f.o, 'SSEQ')) return;
    const base = f.o + u32(f.o + 0x18); addSong(songNames[n] || `Song ${n}`, base, base, f.o + f.n, u16(r + 4), u8[r + 6], false);
  });
  // Sound effect archives hold many short sequences each. Their name list has two offsets for each entry.
  const arcList = symb && tag(symb, 'SYMB') && u32(symb + 12) ? symb + u32(symb + 12) : 0;
  each(records(1), (r, n) => {
    const f = file(u16(r)); if (!f || !tag(f.o, 'SSAR')) return;
    const base = f.o + u32(f.o + 0x18), count = Math.min(u32(f.o + 0x1c), 8192), known = arcList && n < u32(arcList);
    const arc = known && text(u32(arcList + 4 + n * 8)) || `Effects ${n}`, sub = known ? u32(arcList + 8 + n * 8) : 0;
    each(Array.from({ length: count }, (_, i) => f.o + 0x20 + i * 12), (e, i) => {
      const start = u32(e); if (start === 0xffffffff) return;
      addSong(sub && i < u32(symb + sub) && text(u32(symb + sub + 4 + i * 4)) || `${arc} ${i}`, base, base + start, f.o + f.n, u16(e + 4), u8[e + 6], true);
    });
  });

  const streams = [], streamNames = names(7);
  each(records(7), (r, n) => { const f = file(u32(r) & 0xffffff), s = f && readSTRM(buffer, f.o, f.n); if (s) streams.push({ name: streamNames[n] || `Recording ${n}`, ...s }); });

  // Wave archives that no instrument uses, such as voices.
  const loose = [];
  each(archives, (r, n) => {
    const f = file(u32(r) & 0xffffff); if (heard.has(n) || !f || !tag(f.o, 'SWAR')) return;
    const list = [], count = Math.min(u32(f.o + 0x38), 16384);
    for (let i = 0; i < count; i++) {
      const s = wave(n, i); if (!s) continue;
      list.push({ program: i, kind: 'Sample', name: s.name, used: true, zones: [{ lo: 0, hi: 127, sample: s, root: 60, cents: 0, scale: 100, pan: 0, env: { a: 0, d: 0, s: 0, r: 0.1 } }] });
    }
    if (list.length) loose.push({ name: archiveNames[n] || `Samples ${n}`, instruments: list });
  });
  return { banks, songs, streams, archives: loose };
}

/* ---------- Note sequences ---------- */

function readSequence(dv, base, start, stop, volume) {
  const vars = new Int16Array(256).fill(-1), starts = [{ at: start, t: 0 }], opened = new Set();
  const walk = ({ at, t }, stopAtLoop, end) => {
    if (at === start) vars.fill(-1);                    // the main track comes first, so each pass begins the same way
    const w = new Walk(at, t), loops = [];
    let shift = 0, bend = 0, range = 2, wait = true, truth = true, depth = 0, pitchMod = true;
    const u8 = () => { if (w.o >= stop) throw new RangeError(); return dv.getUint8(w.o++); };
    const s16 = () => { const v = dv.getInt16(w.o, true); w.o += 2; return v; }, u24 = () => u8() | u8() << 8 | u8() << 16;
    const vlq = () => { let v = 0, b, n = 0; do { b = u8(); v = v * 128 + (b & 127); } while (b & 128 && ++n < 4); return v; };
    try {
      while (w.step(end)) {
        let c = u8(), skip = false, from = 0;
        if (c === 0xa2) { skip = !truth; c = u8(); }
        if (c === 0xa0 || c === 0xa1) { from = c; c = u8(); }
        // The last value of a command can come from a random range or a variable. Use the middle of a range.
        const last = read => { if (from === 0xa0) { const a = s16(), b = s16(); return a + b >> 1; } return from === 0xa1 ? vars[u8()] : read(); };
        if (c < 0x80) {
          const vel = u8(), n = Math.max(0, last(vlq)); if (skip) continue;
          w.note(c + shift, vel, n || 48); if (wait) w.t += n || 48;
        } else if (c === 0x80) { const n = Math.max(0, last(vlq)); if (!skip) w.t += n; }
        else if (c === 0x81) { const v = last(vlq); if (!skip) w.add('prog', v & 0x3fff); }
        else if (c === 0x93) { const id = u8(), to = base + u24(); if (!skip && !opened.has(id) && starts.length < 16) { opened.add(id); starts.push({ at: to, t: w.t }); } }
        else if (c === 0x94) { const to = base + u24(); if (!skip && w.jump(to) && stopAtLoop) break; }
        else if (c === 0x95) { const to = base + u24(); if (!skip && w.calls.length < 8) { w.calls.push(w.o); w.o = to; } }
        else if (c === 0xfd) { if (!skip && w.calls.length) w.o = w.calls.pop(); }
        else if (c === 0xfe) s16();
        else if (c === 0xff) { if (!skip) break; }
        else if (c === 0xd4) { const n = last(u8); if (!skip) loops.push({ at: w.o, n }); }
        else if (c === 0xfc) {
          const l = loops.at(-1); if (skip || !l) continue;
          if (l.n === 0) { if (w.jump(l.at) && stopAtLoop) break; } else if (--l.n > 0) w.o = l.at; else loops.pop();
        } else if (c >= 0xb0 && c <= 0xbd) {
          const i = u8(), v = last(s16); if (skip) continue; const x = vars[i];
          if (c === 0xb0) vars[i] = v; else if (c === 0xb1) vars[i] += v; else if (c === 0xb2) vars[i] -= v; else if (c === 0xb3) vars[i] *= v; else if (c === 0xb4) { if (v) vars[i] /= v; }
          else if (c === 0xb5) vars[i] = v < 0 ? x >> -v : x << v; else if (c === 0xb6) vars[i] = v >> 1;
          else truth = [x === v, x >= v, x > v, x <= v, x < v, x !== v][c - 0xb8] ?? truth;
        } else if (c >= 0xe0 && c <= 0xef) { const v = last(s16); if (!skip && c === 0xe1) w.add('tempo', v); }
        else if (c >= 0xc0 && c <= 0xdf) {
          const v = last(u8) & 255, s = v << 24 >> 24; if (skip) continue;
          if (c === 0xc0) w.add('pan', Math.min(v, 127)); else if (c === 0xc1) w.add('vol', Math.min(v, 127)); else if (c === 0xc2) w.add('master', Math.min(v, 127)); else if (c === 0xd5) w.add('expr', Math.min(v, 127));
          else if (c === 0xc3) shift = s; else if (c === 0xc4) { bend = s; w.add('bend', bend / 128 * range); } else if (c === 0xc5) { range = v; if (bend) w.add('bend', bend / 128 * range); }
          else if (c === 0xc7) wait = v !== 0; else if (c === 0xca) { depth = Math.min(v, 127); if (pitchMod) w.add('mod', depth); } else if (c === 0xcc) { pitchMod = v === 0; w.add('mod', pitchMod ? depth : 0); }
        } else break;                                   // unknown command
      }
    } catch (e) { if (!(e instanceof RangeError)) throw e; }
    return w.done();
  };
  // Tracks are opened by other tracks, so walk through once to find them all.
  for (let i = 0; i < starts.length; i++) walk(starts[i], true, 48 * 1200);
  return assemble(starts, walk, 48, Math.min(volume, 127));
}

/* ---------- Recorded audio ---------- */

export function readSTRM(buffer, o, size) {
  const dv = new DataView(buffer, o, Math.min(size, buffer.byteLength - o));
  if (dv.byteLength < 0x68 || dv.getUint32(0) !== 0x5354524d) return null;
  const u32 = p => dv.getUint32(p, true), type = dv.getUint8(0x18), chans = dv.getUint8(0x1a), rate = dv.getUint16(0x1c, true), total = u32(0x24);
  const at = u32(0x28), blocks = u32(0x2c), len = u32(0x30), per = u32(0x34), lastLen = u32(0x38), lastPer = u32(0x3c);
  if (type > 2 || chans < 1 || chans > 16 || rate < 1000 || !total || total > 1e8 || !blocks || blocks > 1e6 || at + ((blocks - 1) * len + lastLen) * chans > dv.byteLength + 64) return null;
  // Recordings made of one long compressed block leave its 4-byte header out of the length.
  const single = blocks === 1 && type === 2 && at + (lastLen + 4) * chans <= dv.byteLength;
  const loop = dv.getUint8(0x19) && u32(0x20) < total ? [u32(0x20), total] : null;
  return { rate, loop, seconds: total / rate, decode() {
    const out = Array.from({ length: chans }, () => new Int16Array(total));
    for (let b = 0, p = at, t = 0; b < blocks && t < total; b++) {
      const end = b === blocks - 1, bytes = (end ? lastLen : len) + (single ? 4 : 0), points = end ? lastPer : per;
      for (const ch of out) {
        const n = Math.min(bytes, dv.byteLength - p); if (n < 5) break;
        const d = type === 2 ? adpcm(dv, p, n) : Int16Array.from({ length: type ? n >> 1 : n }, (_, i) => type ? dv.getInt16(p + i * 2, true) : dv.getInt8(p + i) * 256);
        ch.set(d.subarray(0, Math.max(0, Math.min(points, total - t))), t); p += bytes;
      }
      t += points; p = at + (p - at + 3 & ~3);
    }
    if (chans < 3) return out;
    // More than two channels are usually left and right pairs, so mix them down to one pair.
    return [0, 1].map(side => Int16Array.from({ length: total }, (_, i) => { let v = 0; for (let c = side; c < chans; c += 2) v += out[c][i]; return Math.max(-32768, Math.min(32767, v)); }));
  } };
}

function adpcm(dv, o, bytes) {
  const out = new Int16Array((bytes - 4) * 2);
  let v = dv.getInt16(o, true), idx = Math.min(88, dv.getUint8(o + 2) & 127);
  for (let i = 0; i < out.length; i++) {
    const b = dv.getUint8(o + 4 + (i >> 1)), c = i & 1 ? b >> 4 : b & 15, st = STEPS[idx];
    let d = st >> 3; if (c & 1) d += st >> 2; if (c & 2) d += st >> 1; if (c & 4) d += st;
    v = c & 8 ? Math.max(-32767, v - d) : Math.min(32767, v + d);
    idx = Math.min(88, Math.max(0, idx + INDEX[c & 7]));
    out[i] = v;
  }
  return out;
}


function pulse(duty) {
  return new Sample({ name: duty === 7 ? 'Square, silent' : `Square ${(duty + 1) * 12.5}%`, rate: 128 * 261.6256, loop: true },
    () => Int16Array.from({ length: 128 }, (_, i) => (i >> 4) >= 7 - duty ? 11000 : -11000));
}
function hiss() {
  return new Sample({ name: 'Noise', rate: 8 * 2093, loop: true }, () => {
    const out = new Int16Array(8192 * 8); let r = 0x7fff;
    for (let i = 0; i < 8192; i++) { const bit = r & 1; r >>= 1; if (bit) r ^= 0x6000; out.fill(bit ? -8000 : 8000, i * 8, i * 8 + 8); }
    return out;
  });
}

// DS games are large, so look for sound archives, and recordings outside them, a piece at a time.
export async function findSDATs(blob, onProgress = () => {}) {
  const found = [], CHUNK = 8 << 20;
  for (let base = 0; base < blob.size; base += CHUNK) {
    const u8 = new Uint8Array(await blob.slice(base, base + CHUNK + 16).arrayBuffer());
    const dv = new DataView(u8.buffer);
    for (let i = u8.indexOf(0x53); i >= 0 && i < CHUNK && i + 16 <= u8.length; i = u8.indexOf(0x53, i + 1)) {
      const kind = { 0x54414453: 'SDAT', 0x4d525453: 'STRM' }[dv.getUint32(i, true)];
      if (!kind || dv.getUint16(i + 4, true) !== 0xfeff || dv.getUint16(i + 12, true) !== (kind === 'SDAT' ? 0x40 : 0x10)) continue;
      const size = dv.getUint32(i + 8, true), at = base + i;
      if (size < 0x40 || at + 0x40 > blob.size || found.some(f => at < f.at + f.size)) continue;
      found.push({ kind, at, size: Math.min(size, blob.size - at) });
    }
    onProgress(Math.min(1, (base + CHUNK) / blob.size));
  }
  return found;
}
