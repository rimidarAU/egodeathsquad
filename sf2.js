// Shared sound model, and the SoundFont 2 writer.
//
// Instrument: { program, name, kind, zones: [zone] }
// Zone: { lo, hi, sample, root, cents, scale, pan, env }
//   root   key at which the sample plays at its own rate
//   cents  fine or coarse tuning on top of that
//   scale  cents per key (100 is normal, 0 is fixed pitch)
//   pan    -1 to 1
//   env    { a, d, s, r }: attack s, decay s per 100 dB, sustain dB below full, release s per 100 dB

export class Sample {
  constructor(meta, decode) {
    Object.assign(this, { name: 'Sample', rate: 44100, loop: false, ls: 0, le: 0 }, meta);
    this.decode = decode;
    this.shape = this.le && `${this.ls} ${this.le} ${this.loop}`;      // known without decoding, except for generated sounds
  }
  get data() {
    if (!this.pcm) {
      this.pcm = this.decode();
      const n = this.pcm.length;
      this.le = Math.min(this.le || n, n);
      if (!(this.ls >= 0 && this.ls < this.le)) this.loop = false;
    }
    return this.pcm;
  }
  // A mark that is the same for any two samples with the same sound in them.
  get mark() {
    if (!this.known) {
      const d = this.pcm || this.decode(); let a = 0x811c9dc5, b = 0x1b873593;
      for (let i = 0; i < d.length; i++) { a = Math.imul(a ^ d[i], 0x01000193); b = Math.imul(b + d[i] ^ b >>> 15, 0x85ebca6b); }
      this.known = `${d.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
    }
    return this.known;
  }
}

// A playable instrument made of one plain sample.
export const plain = (sample, program) => ({ program, kind: 'Sample', name: sample.name, used: true,
  zones: [{ lo: 0, hi: 127, sample, root: 60, cents: 0, scale: 100, pan: 0, env: { a: 0, d: 0, s: 0, r: 0.1 } }] });

// Names an instrument after its samples, so they can be found: "SEQ 34", "SEQ 34-37", or "SEQ 34 (+2)" for 34 and two others.
export function describe(kind, zones, program) {
  const names = [...new Set(zones.map(z => z.sample.name))];
  if (kind === 'Drum kit') return { kind, name: `Drum kit ${program}` };
  if (names.length === 1) return { kind: kind === 'Multi-sample' ? 'Sample' : kind, name: names[0] };
  const split = names.map(n => /^(.*) (\d+)$/.exec(n)), ids = split.map(m => m ? +m[2] : NaN), lo = Math.min(...ids), hi = Math.max(...ids);
  if (split.every(m => m && m[1] === split[0][1]) && hi - lo === names.length - 1) return { kind, name: `${split[0][1]} ${lo}-${hi}` };
  return { kind, name: `${names[0]} (+${names.length - 1})` };
}

// Playback speed of a zone at a key, relative to the sample's own rate.
export const speed = (z, key) => 2 ** (((key - z.root) * z.scale + z.cents) / 1200);

const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteName = k => NOTES[k % 12] + (Math.floor(k / 12) - 1);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const timecents = s => s <= 0.001 ? -12000 : clamp(Math.round(1200 * Math.log2(s)), -12000, 8000);

// Players need a loop of at least 32 points with 8 valid points on each side of it.
function prepare(s) {
  const src = s.data;
  if (!s.loop) return { pcm: src.length >= 48 ? src : pad(src, 48), ls: 0, le: 0, loop: false };
  const len = s.le - s.ls;
  const before = s.ls < 8 ? Math.ceil((8 - s.ls) / len) : 0;
  const times = Math.max(1, Math.ceil(48 / len));
  const ls = s.ls + before * len, le = ls + times * len;
  const pcm = new Int16Array(le + 8);
  pcm.set(src.subarray(0, s.ls));
  for (let i = s.ls; i < pcm.length; i++) pcm[i] = src[s.ls + (i - s.ls) % len];
  return { pcm, ls, le, loop: true };
}
function pad(a, n) { const b = new Int16Array(n); b.set(a); return b; }

// Fits a name into n characters. Long names lose their middle, because the number at the end tells them apart.
function short(s, n) {
  if (s.length <= n) return s;
  const end = /(?: \(\+\d+\)|[ _]?\d+(?:-\d+)?)$/.exec(s)?.[0] || '';
  return end.length < n - 3 ? s.slice(0, n - end.length).trim() + end : s.slice(0, n);
}

class Bytes {
  constructor(n) { this.u8 = new Uint8Array(n); this.dv = new DataView(this.u8.buffer); this.p = 0; }
  u8_(v) { this.dv.setUint8(this.p, v); this.p += 1; return this; }
  i8(v) { this.dv.setInt8(this.p, v); this.p += 1; return this; }
  u16(v) { this.dv.setUint16(this.p, v, true); this.p += 2; return this; }
  i16(v) { this.dv.setInt16(this.p, v, true); this.p += 2; return this; }
  u32(v) { this.dv.setUint32(this.p, v, true); this.p += 4; return this; }
  str(s, n) {
    const plainText = s.replace(/♯/g, '#').normalize('NFKD').replace(/[^\x20-\x7e]/g, '').trim(), t = short(plainText || 'Unnamed', n - 1);
    for (let i = 0; i < t.length; i++) this.u8[this.p + i] = t.charCodeAt(i);
    this.p += n; return this;
  }
  tag(s) { for (const c of s) this.u8_(c.charCodeAt(0)); return this; }
}

function chunk(tag, body) {
  const size = body.reduce((n, b) => n + b.byteLength, 0);
  const head = new Bytes(8).tag(tag).u32(size + (size & 1));
  return [head.u8, ...body, ...(size & 1 ? [new Uint8Array(1)] : [])];
}
const list = (kind, body) => chunk('LIST', [new Bytes(4).tag(kind).u8, ...body]);

const G = { pan: 17, attack: 34, decay: 36, sustain: 37, release: 38, instrument: 41, keyRange: 43,
  coarse: 51, fine: 52, sampleID: 53, modes: 54, scale: 56, root: 58 };

function zoneGens(z, id, looped) {
  // Sample rates are whole numbers in the file, so the rounding error goes into the tuning.
  const exact = z.sample.rate, whole = clamp(Math.round(exact), 1, 0xffffffff);
  const tune = Math.round(z.cents + 1200 * Math.log2(exact / whole));
  let coarse = Math.round(tune / 100), root = z.root;
  // Large shifts move the root key where that gives the same pitch.
  while (z.scale === 100 && coarse > 0 && root > 0) { root--; coarse--; }
  while (z.scale === 100 && coarse < 0 && root < 127) { root++; coarse++; }
  const fine = tune - Math.round(tune / 100) * 100;
  const g = [[G.keyRange, z.lo | z.hi << 8]];
  const add = (op, v, normal) => { if (v !== normal) g.push([op, v & 0xffff]); };
  add(G.pan, Math.round(clamp(z.pan, -1, 1) * 500), 0);
  add(G.attack, timecents(z.env.a), -12000);
  add(G.decay, timecents(z.env.d), -12000);
  add(G.sustain, Math.round(clamp(z.env.s, 0, 144) * 10), 0);
  add(G.release, timecents(z.env.r), -12000);
  add(G.coarse, clamp(coarse, -120, 120), 0);
  add(G.fine, fine, 0);
  add(G.modes, looped ? 1 : 0, 0);
  add(G.scale, z.scale, 100);
  g.push([G.root, root], [G.sampleID, id]);
  return g;
}

// presets: [{ bank, program, name, zones }]. Returns an array of byte arrays, for a Blob.
export function writeSF2(title, presets) {
  presets = presets.filter(p => p.zones.length).sort((a, b) => a.bank - b.bank || a.program - b.program);
  const samples = [...new Set(presets.flatMap(p => p.zones.map(z => z.sample)))];
  const ids = new Map(samples.map((s, i) => [s, i]));
  const ready = samples.map(prepare);
  // Zone lists shared between banks are written once.
  const insts = [], instOf = new Map(), presetInst = presets.map(p => {
    if (!instOf.has(p.zones)) { instOf.set(p.zones, insts.length); insts.push(p); }
    return instOf.get(p.zones);
  });

  const smpl = [], gap = new Uint8Array(92);
  let at = 0;
  const shdr = new Bytes((samples.length + 1) * 46);
  ready.forEach((r, i) => {
    const s = samples[i], n = r.pcm.length;
    smpl.push(new Uint8Array(r.pcm.buffer, r.pcm.byteOffset, r.pcm.byteLength), gap);
    shdr.str(s.name, 20).u32(at).u32(at + n).u32(at + r.ls).u32(at + r.le)
      .u32(clamp(Math.round(s.rate), 1, 0xffffffff)).u8_(60).i8(0).u16(0).u16(1);
    at += n + 46;
  });
  shdr.str('EOS', 20);

  const gens = insts.map(p => p.zones.map(z => zoneGens(z, ids.get(z.sample), ready[ids.get(z.sample)].loop)));
  const zoneCount = gens.reduce((n, g) => n + g.length, 0);
  const genCount = gens.flat().reduce((n, g) => n + g.length, 0);
  if (zoneCount > 65534 || genCount > 65534 || samples.length > 65534) throw new RangeError('too big for one SoundFont');

  const inst = new Bytes((insts.length + 1) * 22), ibag = new Bytes((zoneCount + 1) * 4), igen = new Bytes((genCount + 1) * 4);
  let zi = 0, gi = 0;
  gens.forEach((zones, i) => {
    inst.str(insts[i].name, 20).u16(zi);
    for (const g of zones) { ibag.u16(gi).u16(0); for (const [op, v] of g) igen.u16(op).u16(v); gi += g.length; zi++; }
  });
  inst.str('EOI', 20).u16(zi); ibag.u16(gi);

  const P = presets.length;
  const phdr = new Bytes((P + 1) * 38), pbag = new Bytes((P + 1) * 4), pgen = new Bytes((P + 1) * 4);
  presets.forEach((p, i) => {
    phdr.str(p.name, 20).u16(p.program).u16(p.bank).u16(i).u32(0).u32(0).u32(0);
    pbag.u16(i).u16(0); pgen.u16(G.instrument).u16(presetInst[i]);
  });
  phdr.str('EOP', 20).u16(0).u16(0).u16(P); pbag.u16(P);

  const text = s => { const n = s.length + 1; return new Bytes(n + (n & 1)).str(s, n).u8; };
  const body = [
    ...list('INFO', [
      ...chunk('ifil', [new Bytes(4).u16(2).u16(1).u8]), ...chunk('isng', [text('EMU8000')]),
      ...chunk('INAM', [text(title.slice(0, 200) || 'SoundFont')]), ...chunk('ISFT', [text('soundfont.egodeathsquad.au')])]),
    ...list('sdta', chunk('smpl', smpl)),
    ...list('pdta', [
      ...chunk('phdr', [phdr.u8]), ...chunk('pbag', [pbag.u8]), ...chunk('pmod', [new Uint8Array(10)]), ...chunk('pgen', [pgen.u8]),
      ...chunk('inst', [inst.u8]), ...chunk('ibag', [ibag.u8]), ...chunk('imod', [new Uint8Array(10)]), ...chunk('igen', [igen.u8]),
      ...chunk('shdr', [shdr.u8])]),
  ];
  return chunk('RIFF', [new Bytes(4).tag('sfbk').u8, ...body]);
}
