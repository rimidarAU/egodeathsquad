// Songs: turning a game's note sequences into one common form, and that form into a MIDI file.
//
// Track event: { t, k, ... } with t in ticks and k one of
//   on { key, vel, dur }   prog { v }   vol, expr, pan, mod { v: 0-127 }   bend { v: semitones }   tempo { v: BPM }   master { v }
// Song: { division, end, loop, tracks: [{ events }], tempos, seconds, notes, programs }

const LIMIT = 1200, STEPS = 300000;      // stop runaway tracks after 20 minutes at 60 BPM, or this many commands

// run(track, stopAtLoop, end) walks one track and returns { events, end, loop }.
export function assemble(starts, run, division, volume = 127) {
  const cap = division * LIMIT;
  let first = starts.map(s => run(s, true, cap));
  const looped = first.filter(t => t.loop).sort((a, b) => b.loop.end - a.loop.end)[0];
  const end = Math.min(cap, Math.max(0, ...first.map(t => t.loop ? t.loop.end : t.end)));
  // Shorter loops keep repeating until the longest one has played through once.
  const all = looped ? starts.map(s => run(s, false, end)) : first;
  const masters = [{ t: 0, v: volume }], tempos = [];
  for (const { events } of all) for (const e of events) if (e.k === 'master') masters.push({ t: e.t, v: e.v * volume / 127 }); else if (e.k === 'tempo') tempos.push(e);
  masters.sort((a, b) => a.t - b.t); tempos.sort((a, b) => a.t - b.t);
  if (!tempos.length || tempos[0].t > 0) tempos.unshift({ t: 0, k: 'tempo', v: 120 });

  const programs = new Set(), tracks = []; let notes = 0;
  for (const { events } of all) {
    let prog = 0, level = 127;
    const list = [];
    const mix = events.filter(e => e.k === 'vol').concat(masters.map(m => ({ t: m.t, k: 'master', v: m.v })));
    let master = volume;
    for (const e of mix.sort((a, b) => a.t - b.t || (a.k === 'master' ? -1 : 1))) {
      if (e.k === 'vol') level = e.v; else master = e.v;
      list.push({ t: e.t, k: 'vol', v: level * master / 127 });
    }
    let count = 0;
    for (const e of events) {
      if (e.t >= end && e.k === 'on') continue;
      if (e.k === 'prog') prog = e.v;
      if (e.k === 'on') { programs.add(prog); count++; e.dur = Math.max(1, Math.min(e.dur, end - e.t)); }
      if (!['vol', 'master', 'tempo'].includes(e.k)) list.push(e);
    }
    const order = { on: 1 };
    list.sort((a, b) => a.t - b.t || (order[a.k] || 0) - (order[b.k] || 0));
    if (count) { tracks.push({ events: list }); notes += count; }
  }
  const song = { division, end, loop: looped ? looped.loop : null, tracks, tempos, notes, programs };
  song.seconds = clock(song)(end);
  return song;
}

// A track walker's shared bookkeeping: position, time, loops and calls.
export class Walk {
  constructor(at, t) { this.o = at; this.t = t; this.seen = new Map(); this.calls = []; this.events = []; this.steps = 0; this.idle = 0; this.last = t; this.tail = t; this.loop = null; }
  add(k, v) { this.events.push({ t: this.t, k, v }); }
  note(key, vel, dur) { const e = { t: this.t, k: 'on', key: Math.max(0, Math.min(127, key)), vel: Math.max(1, Math.min(127, vel)), dur }; this.events.push(e); this.tail = Math.max(this.tail, this.t + dur); return e; }
  // Call before each command. False means stop.
  step(end) {
    if (this.t > this.last) { this.last = this.t; this.idle = 0; }
    if (!this.seen.has(this.o)) this.seen.set(this.o, this.t);
    return this.t < end && ++this.steps < STEPS && ++this.idle < 5000;
  }
  // Goes to an offset. Returns true if that completes a loop.
  jump(to) {
    const was = this.seen.get(to); this.o = to;
    if (was === undefined || was >= this.t || this.loop) return false;
    this.loop = { start: was, end: this.t }; return true;
  }
  done() { return { events: this.events, end: Math.max(this.t, this.tail), loop: this.loop }; }
}

// Returns a function from ticks to seconds.
export function clock({ tempos, division }) {
  const points = []; let s = 0, at = 0, per = 0;
  for (const e of tempos) { s += (e.t - at) * per; at = e.t; per = 60 / Math.max(1, e.v) / division; points.push({ at, s, per }); }
  return t => { let p = points[0]; for (const q of points) { if (q.at > t) break; p = q; } return p.s + (t - p.at) * p.per; };
}

// Channel 10 means drums in most players, so leave it until last.
export const channelOf = i => i < 9 ? i : i < 15 ? i + 1 : 9;

// labels: Map from program number to instrument name, for naming tracks. renumber: Map from old to new program numbers.
// Some programs, such as LMMS, give each track only one instrument. So a part that changes instrument becomes
// one track for each, as far as there are channels. Channel 10 is left out, because it's for drums.
export function separate(song) {
  const tracks = song.tracks.map(({ events, drum }) => {
    if (drum) return { events, drum, parts: [] };
    const notes = new Map(); let now = 0;
    for (const e of events) if (e.k === 'prog') now = e.v; else if (e.k === 'on') notes.set(now, (notes.get(now) || 0) + 1);
    return { events, parts: [...notes].map(([prog, n]) => ({ prog, n })) };
  });
  let room = 15 - tracks.filter(t => !t.drum).length;
  for (const p of tracks.flatMap(t => t.parts.map(p => Object.assign(p, { t }))).sort((a, b) => b.n - a.n)) if (room > 0 && p.t.parts.filter(q => !q.own).length > 1) { p.own = true; room--; }
  const only = ({ events }, own) => {
    const out = own.size === 1 ? [{ t: 0, k: 'prog', v: [...own][0] }] : []; let now = 0;
    for (const e of events) { if (e.k === 'prog') { now = e.v; if (own.size > 1 && own.has(now)) out.push(e); } else if (e.k !== 'on' || own.has(now)) out.push(e); }
    return out;
  };
  return { ...song, tracks: tracks.flatMap(t => {
    if (t.parts.length < 2) return [{ events: t.events, drum: t.drum }];
    const rest = t.parts.filter(p => !p.own), sets = [...(rest.length ? [rest] : []), ...t.parts.filter(p => p.own).map(p => [p])];
    return sets.map(l => ({ events: only(t, new Set(l.map(p => p.prog))), mixed: l.length > 1 }));
  }) };
}
// How many tracks still change instrument, because there were no channels left.
export const mixed = song => separate(song).tracks.filter(t => t.mixed).length;
export function writeMIDI(song, name, labels = new Map(), renumber = null) {
  song = separate(song);
  const chunks = [], text = new TextEncoder().encode(name);
  const track = list => {
    // Notes end before anything else at the same moment, and start after it.
    list.sort((a, b) => a.t - b.t || a.o - b.o);
    const out = []; let at = 0;
    const vlq = n => { const b = [n & 127]; while (n >>= 7) b.unshift(n & 127 | 128); out.push(...b); };
    for (const e of list) { vlq(e.t - at); at = e.t; for (const b of e.b) out.push(b); }
    vlq(Math.max(0, song.end - at)); out.push(0xff, 0x2f, 0);
    chunks.push(new Uint8Array(out));
  };
  const meta = (type, bytes) => [0xff, type, bytes.length, ...bytes], label = s => [...s].map(c => c.charCodeAt(0));
  const head = [{ t: 0, o: 0, b: meta(3, text.slice(0, 120)) }];
  for (const e of song.tempos) { const us = Math.min(0xffffff, Math.round(6e7 / Math.max(4, e.v))); head.push({ t: Math.min(e.t, song.end), o: 1, b: meta(0x51, [us >> 16, us >> 8 & 255, us & 255]) }); }
  if (song.loop) head.push({ t: song.loop.start, o: 2, b: meta(6, label('loopStart')) }, { t: song.loop.end, o: 2, b: meta(6, label('loopEnd')) });
  track(head);

  // In a song made for a shared soundfont, channel 10 is only ever the drum kit.
  let tune = 0;
  song.tracks.slice(0, 16).forEach(({ events, drum }, i) => {
    const c = !song.shared ? channelOf(i) : drum ? 9 : tune++ < 9 ? tune - 1 : tune, list = [], cc = (t, n, v) => list.push({ t, o: 1, b: [0xb0 | c, n, Math.max(0, Math.min(127, Math.round(v)))] });
    const range = Math.min(48, Math.max(2, Math.ceil(Math.max(0, ...events.map(e => e.k === 'bend' ? Math.abs(e.v) : 0)))));
    cc(0, 101, 0); cc(0, 100, 0); cc(0, 6, range); cc(0, 38, 0); cc(0, 10, 64); cc(0, 11, 127);
    const lead = events.find((e, j) => e.k === 'prog' && events.slice(j).find(f => f.k === 'on' || f.k === 'prog' && f !== e)?.k === 'on') || { v: 0 };
    if (drum) list.push({ t: 0, o: 0, b: meta(3, label('Drum kit')) });
    else if (labels.get(lead.v)) list.push({ t: 0, o: 0, b: meta(3, new TextEncoder().encode(labels.get(lead.v)).slice(0, 120)) });
    let bank = 0;
    if (renumber?.get(0) && song.programs.has(0)) list.push({ t: 0, o: 1, b: [0xc0 | c, renumber.get(0)] });
    for (const e of events) {
      if (e.t > song.end) break;
      if (e.k === 'vol') cc(e.t, 7, e.v); else if (e.k === 'expr') cc(e.t, 11, e.v); else if (e.k === 'pan') cc(e.t, 10, e.v); else if (e.k === 'mod') cc(e.t, 1, e.v);
      else if (e.k === 'prog') { const v = renumber ? renumber.get(e.v) ?? 0 : e.v, b = v >> 7 & 127; if (b !== bank) { cc(e.t, 0, b); bank = b; } list.push({ t: e.t, o: 1, b: [0xc0 | c, v & 127] }); }
      else if (e.k === 'bend') { const v = Math.max(0, Math.min(16383, Math.round(8192 + e.v / range * 8192))); list.push({ t: e.t, o: 1, b: [0xe0 | c, v & 127, v >> 7] }); }
      else if (e.k === 'on') list.push({ t: e.t, o: 2, b: [0x90 | c, e.key, Math.round(e.vel)] }, { t: e.t + e.dur, o: 0, b: [0x80 | c, e.key, 0] });
    }
    track(list);
  });

  const out = new Uint8Array(14 + chunks.reduce((n, c) => n + 8 + c.length, 0)), dv = new DataView(out.buffer);
  dv.setUint32(0, 0x4d546864); dv.setUint32(4, 6); dv.setUint16(8, 1); dv.setUint16(10, chunks.length); dv.setUint16(12, song.division);
  let o = 14; for (const c of chunks) { dv.setUint32(o, 0x4d54726b); dv.setUint32(o + 4, c.length); out.set(c, o + 8); o += 8 + c.length; }
  return out;
}

// Music, or a sound effect? Games don't say, so go by the name, then by length and number of notes.
export function isMusic(name, song) {
  if (/(^|[^a-z])(bgm|music|mus|song|theme|jingle|me)([^a-z]|$)/i.test(name)) return song.notes > 4;
  if (/(^|[^a-z])(se|sfx|sys|voice|vo|seq_se)([^a-z]|$)/i.test(name)) return false;
  return song.notes >= 16 && (song.seconds >= 8 || (!!song.loop && song.tracks.length >= 3));
}
