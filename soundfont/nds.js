// Reads instruments from the SDAT sound archives used by most DS games.
import { Sample } from './sf2.js?v=2';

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
  if (!tag(info, 'INFO') || !tag(fat, 'FAT ')) return [];

  const file = id => {
    if (id >= u32(fat + 8)) return null;
    const o = u32(fat + 12 + id * 16), n = u32(fat + 16 + id * 16);
    return n && o + n <= end ? { o, n } : null;
  };
  // Record lists: 0 songs, 2 banks, 3 wave archives.
  const records = i => {
    const l = info + u32(info + 8 + i * 4), n = u32(l);
    return Array.from({ length: Math.min(n, 65536) }, (_, k) => { const r = u32(l + 4 + k * 4); return r ? info + r : 0; });
  };
  const names = i => {
    if (!symb || !tag(symb, 'SYMB') || !u32(symb + 8 + i * 4)) return [];
    const l = symb + u32(symb + 8 + i * 4), n = u32(l);
    return Array.from({ length: Math.min(n, 65536) }, (_, k) => {
      const r = u32(l + 4 + k * 4); if (!r) return '';
      let s = ''; for (let p = symb + r; p < end && u8[p] && s.length < 60; p++) s += String.fromCharCode(u8[p]);
      return s;
    });
  };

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
              : adpcm(o, bytes));
      }
    }
    samples.set(key, s);
    return s;
  }
  function adpcm(o, bytes) {
    const out = new Int16Array((bytes - 4) * 2);
    let v = dv.getInt16(o, true), idx = Math.min(88, u8[o + 2] & 127);
    for (let i = 0; i < out.length; i++) {
      const b = u8[o + 4 + (i >> 1)], c = i & 1 ? b >> 4 : b & 15, st = STEPS[idx];
      let d = st >> 3; if (c & 1) d += st >> 2; if (c & 2) d += st >> 1; if (c & 4) d += st;
      v = c & 8 ? Math.max(-32767, v - d) : Math.min(32767, v + d);
      idx = Math.min(88, Math.max(0, idx + INDEX[c & 7]));
      out[i] = v;
    }
    return out;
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

  const uses = new Map();
  for (const r of records(0)) if (r) uses.set(u16(r + 4), (uses.get(u16(r + 4)) || 0) + 1);

  const banks = [], bankNames = names(2);
  const readBank = (r, n) => {
    const f = r && file(u16(r)); if (!f || !tag(f.o, 'SBNK')) return;
    const wars = [0, 1, 2, 3].map(i => u16(r + 4 + i * 2)), list = [];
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
    if (list.length) banks.push({ name: bankNames[n] || `Bank ${n}`, songs: uses.get(n) || 0, instruments: list });
  };
  // One damaged bank should not lose the rest.
  records(2).forEach((r, n) => { try { readBank(r, n); } catch (e) { if (!(e instanceof RangeError)) throw e; } });
  return banks;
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

// DS games are large, so look for archives a piece at a time. Yields progress through onProgress(0..1).
export async function findSDATs(blob, onProgress = () => {}) {
  const found = [], CHUNK = 8 << 20;
  for (let base = 0; base < blob.size; base += CHUNK) {
    const u8 = new Uint8Array(await blob.slice(base, base + CHUNK + 16).arrayBuffer());
    const dv = new DataView(u8.buffer);
    for (let i = u8.indexOf(0x53); i >= 0 && i < CHUNK && i + 16 <= u8.length; i = u8.indexOf(0x53, i + 1)) {
      if (dv.getUint32(i, true) !== 0x54414453 || dv.getUint16(i + 4, true) !== 0xfeff || dv.getUint16(i + 12, true) !== 0x40) continue;
      const size = dv.getUint32(i + 8, true), at = base + i;
      if (size < 0x40 || at + 0x40 > blob.size || found.some(f => at < f.at + f.size)) continue;
      found.push({ at, size: Math.min(size, blob.size - at) });
    }
    onProgress(Math.min(1, (base + CHUNK) / blob.size));
  }
  return found;
}
