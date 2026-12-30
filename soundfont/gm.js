// General MIDI: patch and drum names, and fitting a game's instruments and songs to one shared soundfont.
import { speed } from './sf2.js?v=13';

export const FAMILIES = ['Piano', 'Chromatic percussion', 'Organ', 'Guitar', 'Bass', 'Strings', 'Ensemble', 'Brass', 'Reed', 'Pipe', 'Synth lead', 'Synth pad', 'Synth effects', 'Ethnic', 'Percussive', 'Sound effects'];
export const PATCHES = `Acoustic Grand Piano,Bright Acoustic Piano,Electric Grand Piano,Honky-tonk Piano,Electric Piano 1,Electric Piano 2,Harpsichord,Clavinet
Celesta,Glockenspiel,Music Box,Vibraphone,Marimba,Xylophone,Tubular Bells,Dulcimer
Drawbar Organ,Percussive Organ,Rock Organ,Church Organ,Reed Organ,Accordion,Harmonica,Tango Accordion
Nylon Guitar,Steel Guitar,Jazz Guitar,Clean Guitar,Muted Guitar,Overdriven Guitar,Distortion Guitar,Guitar Harmonics
Acoustic Bass,Fingered Bass,Picked Bass,Fretless Bass,Slap Bass 1,Slap Bass 2,Synth Bass 1,Synth Bass 2
Violin,Viola,Cello,Contrabass,Tremolo Strings,Pizzicato Strings,Orchestral Harp,Timpani
String Ensemble 1,String Ensemble 2,Synth Strings 1,Synth Strings 2,Choir Aahs,Voice Oohs,Synth Voice,Orchestra Hit
Trumpet,Trombone,Tuba,Muted Trumpet,French Horn,Brass Section,Synth Brass 1,Synth Brass 2
Soprano Sax,Alto Sax,Tenor Sax,Baritone Sax,Oboe,English Horn,Bassoon,Clarinet
Piccolo,Flute,Recorder,Pan Flute,Blown Bottle,Shakuhachi,Whistle,Ocarina
Square Lead,Saw Lead,Calliope Lead,Chiff Lead,Charang Lead,Voice Lead,Fifths Lead,Bass and Lead
New Age Pad,Warm Pad,Polysynth Pad,Choir Pad,Bowed Pad,Metallic Pad,Halo Pad,Sweep Pad
Rain,Soundtrack,Crystal,Atmosphere,Brightness,Goblins,Echoes,Sci-fi
Sitar,Banjo,Shamisen,Koto,Kalimba,Bagpipe,Fiddle,Shanai
Tinkle Bell,Agogo,Steel Drums,Woodblock,Taiko Drum,Melodic Tom,Synth Drum,Reverse Cymbal
Guitar Fret Noise,Breath Noise,Seashore,Bird Tweet,Telephone Ring,Helicopter,Applause,Gunshot`.split(/[,\n]/);
const DRUMS = `Acoustic Bass Drum,Bass Drum 1,Side Stick,Acoustic Snare,Hand Clap,Electric Snare,Low Floor Tom,Closed Hi-Hat,High Floor Tom,Pedal Hi-Hat,Low Tom,Open Hi-Hat,Low-Mid Tom,Hi-Mid Tom,Crash Cymbal 1,High Tom,Ride Cymbal 1,Chinese Cymbal,Ride Bell,Tambourine,Splash Cymbal,Cowbell,Crash Cymbal 2,Vibraslap,Ride Cymbal 2,Hi Bongo,Low Bongo,Mute Hi Conga,Open Hi Conga,Low Conga,High Timbale,Low Timbale,High Agogo,Low Agogo,Cabasa,Maracas,Short Whistle,Long Whistle,Short Guiro,Long Guiro,Claves,Hi Woodblock,Low Woodblock,Mute Cuica,Open Cuica,Mute Triangle,Open Triangle`.split(',');
export const drumName = key => DRUMS[key - 35] || `Extra drum ${key}`;
export const isDrum = key => key >= 35 && key <= 81;

export const KIT = 128;           // soundfonts keep the drum kit in bank 128
export const BANKS = [[0, 'General MIDI'], [KIT, 'Drum kit'], [1, 'Drum patches'], [2, 'Unique sounds'], [3, 'Loops']];

// How high a zone must be played to sound the same, in cents. A faster recording needs a lower key.
const tuning = z => z.root * 100 - z.cents - 1200 * Math.log2(Math.max(1, z.sample.rate));
const single = v => new Set(v.zones.map(z => z.sample.mark)).size === 1 && v.zones[0].scale === 100;

// Two marks for an instrument: one that is the same only for identical instruments, and one that is the same whenever they use the same samples.
const digest = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = Math.imul(a, 33) ^ s.charCodeAt(i); b = Math.imul(b, 31) + s.charCodeAt(i) | 0; } return `${s.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`; };
export const exactMark = v => digest(v.zones.map(z => [z.lo, z.hi, z.sample.mark, tuning(z), z.scale, z.pan, z.env.a, z.env.d, z.env.s, z.env.r].map(n => typeof n === 'number' ? +n.toFixed(3) : n).join(' ')).join('/'));
export const looseMark = v => (v.kind === 'Drum kit' ? 'kit ' : '') + [...new Set(v.zones.map(z => z.sample.mark))].sort().join('/');
// A quick test for sounds that can't match, so most of a large game never has to be decoded just to compare it.
const outline = v => v.outline ??= [...new Set(v.zones.map(z => z.sample.shape ||= `0 ${z.sample.data.length} ${z.sample.loop}`))].sort().join('/');
const loose = v => v.loose ??= looseMark(v);
export const alike = (a, b) => outline(a) === outline(b) && loose(a) === loose(b);
// How many keys higher b must play to match a, when they share one sample but are tuned differently.
export const offset = (a, b) => single(a) && single(b) ? Math.round((tuning(b.zones[0]) - tuning(a.zones[0])) / 100) : 0;

// Moves an instrument so that a key plays what the key `shift` above it used to.
export function shiftZones(zones, shift) {
  if (!shift) return zones;
  return zones.map(z => ({ ...z, lo: z.lo === 0 ? 0 : Math.max(0, z.lo - shift), hi: z.hi === 127 ? 127 : Math.min(127, z.hi - shift), cents: z.cents + shift * z.scale })).filter(z => z.lo <= z.hi);
}
// One key of an instrument, as a drum. Drums play to their end, because MIDI files give them very short notes.
export function padZones(zones, from, to) {
  return zones.filter(z => from >= z.lo && from <= z.hi).map(z => ({ ...z, lo: to, hi: to, root: to, scale: 100, cents: (from - z.root) * z.scale + z.cents,
    env: z.sample.loop ? z.env : { ...z.env, r: Math.max(z.env.r, 10 * z.sample.data.length / z.sample.rate / speed(z, from)) } }));
}

// Empty General MIDI patches borrow the closest filled one, from the same family if there is one.
export function fillGaps(presets) {
  const have = presets.filter(p => p.bank === 0); if (!have.length) return presets;
  const taken = new Set(have.map(p => p.program)), extra = [];
  for (let n = 0; n < 128; n++) if (!taken.has(n)) {
    const far = p => (p.program >> 3 === n >> 3 ? 0 : 1000) + Math.abs(p.program - n);
    const near = have.reduce((a, b) => far(b) < far(a) ? b : a); extra.push({ ...near, program: n });
  }
  return presets.concat(extra);
}

// Rewrites a song for the shared soundfont. find(instrument, key) gives { drum } or { bank, program, shift }, or nothing if it has no place yet.
// Returns { song, missing: Map from instrument to number of notes, crowded: notes lost because a MIDI file has only 15 channels for tunes }.
export function refit(song, bank, find) {
  const by = new Map((bank?.instruments || []).map(v => [v.program, v])), missing = new Map(), drums = [], tracks = [];
  for (const { events } of song.tracks) {
    let prog = 0, vol = 127, expr = 127, now = -1, notes = 0; const out = [];
    for (const e of events) {
      if (e.k === 'prog') { prog = e.v; continue; }
      if (e.k === 'vol') vol = e.v; if (e.k === 'expr') expr = e.v;
      if (e.k !== 'on') { out.push(e); continue; }
      const v = by.get(prog), to = v && find(v, e.key);
      if (!to) { missing.set(v || null, (missing.get(v || null) || 0) + 1); continue; }
      // Every part's drums share one channel, so each part's volume goes into the strength of the note.
      if (to.drum !== undefined) { drums.push({ ...e, key: to.drum, vel: Math.max(1, e.vel * vol / 127 * expr / 127) }); continue; }
      const next = to.bank << 7 | to.program; if (next !== now) { out.push({ t: e.t, k: 'prog', v: next }); now = next; }
      let key = e.key - to.shift; while (key < 0) key += 12; while (key > 127) key -= 12;
      out.push({ ...e, key }); notes++;
    }
    if (notes) tracks.push({ events: out, notes });
  }
  let crowded = 0;
  while (tracks.length > 15) { const least = tracks.reduce((a, b) => b.notes < a.notes ? b : a); crowded += least.notes; tracks.splice(tracks.indexOf(least), 1); }
  if (drums.length) {
    // Two parts can hit the same drum at once. Keep the louder, and end each hit before the next.
    drums.sort((a, b) => a.t - b.t || b.vel - a.vel); const last = new Map(), hits = [];
    for (const d of drums) { const p = last.get(d.key); if (p && p.t === d.t) continue; if (p) p.dur = Math.min(p.dur, d.t - p.t); last.set(d.key, d); hits.push(d); }
    tracks.push({ drum: true, notes: hits.length, events: [{ t: 0, k: 'vol', v: 127 }, { t: 0, k: 'prog', v: 0 }, ...hits] });
  }
  return { song: { ...song, tracks, shared: true }, missing, crowded };
}
