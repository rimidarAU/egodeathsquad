// Keeps your own SoundFonts between visits, in this browser and as files.
//
// A workspace is plain data: { format, version, id, name, fill, slots, samples, names }. Sample data is kept beside it, by mark.
import { Sample } from './sf2.js?v=14';
import { writeWAV, writeZIP } from './files.js?v=14';
import { zipList, zipRead } from './open.js?v=14';

const FORMAT = 'egodeathsquad-soundfont-workspace', VERSION = 1;

// soundfont: { id, name, fill, slots: [{ bank, program, name, was, pick, sounds }] }
export function pack(soundfont, names) {
  const samples = [], at = new Map(), pcm = new Map();
  const add = s => { if (!at.has(s)) { pcm.set(s.mark, s.data); at.set(s, samples.length); samples.push({ mark: s.mark, name: s.name, rate: s.rate, loop: s.loop, ls: s.ls, le: s.le }); } return at.get(s); };
  const slots = soundfont.slots.map(({ bank, program, name, was, pick, sounds }) => ({ bank, program, name, was, pick,
    sounds: sounds.map(s => ({ game: s.game, title: s.title, id: s.id, mark: s.mark, name: s.name, kind: s.kind, shift: s.shift, key: s.key, every: s.every,
      zones: s.zones.map(({ lo, hi, sample, root, cents, scale, pan, env }) => ({ lo, hi, sample: add(sample), root, cents, scale, pan, env })) })) }));
  return { data: { format: FORMAT, version: VERSION, id: soundfont.id, name: soundfont.name, fill: soundfont.fill, slots, samples, names }, pcm };
}

// Workspaces saved before the spelling changed can have the old usual name.
const renamed = name => name.replace(/^My soundfont(?= \d+$|$)/, 'My SoundFont');

// Files can come from anywhere, so every value is checked.
const num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const int = (...a) => Math.round(num(...a)), str = (v, n = 200) => typeof v === 'string' ? v.slice(0, n) : '';
export function unpack(data, pcmOf) {
  if (data?.format !== FORMAT || !Array.isArray(data.slots) || !Array.isArray(data.samples)) throw new Error('That isn’t a workspace this page can read.');
  if (data.version > VERSION) throw new Error('That workspace was made by a newer version of this page. Reload the page and try again.');
  const samples = data.samples.map(s => {
    const pcm = s && pcmOf(s); if (!(pcm instanceof Int16Array) || !pcm.length) return null;
    const le = int(s.le, 1, pcm.length, pcm.length), ls = int(s.ls, 0, le - 1, 0), out = new Sample({ name: str(s.name, 60) || 'Sample', rate: num(s.rate, 100, 1e6, 22050), loop: s.loop === true, ls, le }, null);
    out.pcm = pcm; return out;
  });
  const seen = new Set(), slots = [];
  for (const s of data.slots) {
    const bank = int(s?.bank, 0, 128, 0), program = int(s?.program, 0, 127, 0); if (seen.has(bank * 128 + program)) continue;
    const sounds = (Array.isArray(s?.sounds) ? s.sounds : []).filter(Boolean).map(o => ({ game: str(o.game, 300), title: str(o.title), id: str(o.id), mark: str(o.mark), name: str(o.name, 60) || 'Sound', kind: str(o.kind, 40) || 'Sample',
      shift: int(o.shift, -60, 60, 0), key: o.key === undefined ? undefined : int(o.key, 0, 127, 60), every: o.every === true,
      zones: (Array.isArray(o.zones) ? o.zones : []).filter(Boolean).map(z => ({ lo: int(z.lo, 0, 127, 0), hi: int(z.hi, 0, 127, 127), sample: samples[z.sample], root: int(z.root, 0, 127, 60), cents: num(z.cents, -24000, 24000, 0), scale: num(z.scale, 0, 1200, 100), pan: num(z.pan, -1, 1, 0),
        env: { a: num(z.env?.a, 0, 200, 0), d: num(z.env?.d, 0, 1e4, 0), s: num(z.env?.s, 0, 144, 0), r: num(z.env?.r, 0, 1e4, 0.1) } })).filter(z => z.sample && z.lo <= z.hi) })).filter(o => o.zones.length);
    if (!sounds.length) continue; seen.add(bank * 128 + program);
    slots.push({ bank, program, name: str(s.name, 60), was: str(s.was, 60), pick: int(s.pick, 0, sounds.length - 1, 0), sounds });
  }
  const names = {};
  if (data.names && typeof data.names === 'object') for (const [k, v] of Object.entries(data.names)) if (k.startsWith('soundfont:') && v && typeof v === 'object') names[k] = Object.fromEntries(Object.entries(v).filter(([, n]) => typeof n === 'string').map(([i, n]) => [i, n.slice(0, 60)]));
  return { id: str(data.id), name: renamed(str(data.name, 60)) || 'My SoundFont', fill: data.fill === true, slots, names };
}

/* ---------- Files ---------- */

export function toFile({ data, pcm }) {
  const number = new Map([...pcm.keys()].map((m, i) => [m, `sounds/${i}.wav`])), rate = new Map(data.samples.map(s => [s.mark, s.rate]));
  const json = new TextEncoder().encode(JSON.stringify({ ...data, samples: data.samples.map(s => ({ ...s, file: number.get(s.mark) })) }));
  return writeZIP([{ name: 'workspace.json', parts: [json] }, ...[...pcm].map(([m, d]) => ({ name: number.get(m), parts: writeWAV([d], rate.get(m)) }))]);
}
// Returns null if the file is not a workspace.
export async function fromFile(blob) {
  const list = await zipList(blob).catch(() => null), main = list?.find(e => /(^|\/)workspace\.json$/.test(e.name) && !e.name.startsWith('__MACOSX')); if (!main) return null;
  const folder = main.name.slice(0, -'workspace.json'.length); let data;
  try { data = JSON.parse(await (await zipRead(blob, main)).text()); } catch { throw new Error('That workspace file is damaged.'); }
  const files = new Map(list.map(e => [e.name, e])), pcm = new Map();
  for (const file of Array.isArray(data?.samples) ? data.samples.map(s => s?.file) : []) {
    const e = files.get(folder + file); if (!e || pcm.has(file)) continue;
    const wav = await (await zipRead(blob, e)).arrayBuffer(); if (wav.byteLength > 46) pcm.set(file, new Int16Array(wav.slice(44, 44 + (wav.byteLength - 44 & ~1))));
  }
  return unpack(data, s => pcm.get(s.file));
}

/* ---------- This browser ---------- */

let db;
const ask = r => new Promise((yes, no) => { r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
function open() {
  return db ??= new Promise((yes, no) => {
    const r = indexedDB.open('soundfont', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('work', { keyPath: 'id' }); r.result.createObjectStore('pcm'); };
    r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
  });
}
const finish = t => new Promise((yes, no) => { t.oncomplete = () => yes(); t.onerror = t.onabort = () => no(t.error || new Error('not saved')); });

// since is when this copy was last saved. Returns the new time, or 0 without saving if another tab has saved a newer one.
export async function store({ data, pcm }, since = 0) {
  const d = await open(), t = d.transaction(['work', 'pcm'], 'readwrite'), done = finish(t), p = t.objectStore('pcm');
  const was = await ask(t.objectStore('work').get(data.id)), when = Math.max(Date.now(), (was?.when || 0) + 1);
  if (was && was.when !== since) { await done; return 0; }
  // Sounds never change, so each is written only once.
  const have = new Set(await ask(p.getAllKeys())); for (const [m, x] of pcm) if (!have.has(m)) p.put(x, m);
  t.objectStore('work').put({ ...data, when }); await done; return when;
}
export async function stored() { return (await ask((await open()).transaction('work').objectStore('work').getAll())).map(({ id, name, when }) => ({ id, name: renamed(name), when })).sort((a, b) => b.when - a.when); }
export async function fetchStored(id) {
  const t = (await open()).transaction(['work', 'pcm']), data = await ask(t.objectStore('work').get(id)); if (!data) return null;
  const p = t.objectStore('pcm'), pcm = new Map(), marks = [...new Set(data.samples.map(s => s.mark))];
  await Promise.all(marks.map(async m => pcm.set(m, await ask(p.get(m)))));
  return { ...unpack(data, s => pcm.get(s.mark)), when: data.when };
}
export async function forget(id) {
  const t = (await open()).transaction(['work', 'pcm'], 'readwrite'), done = finish(t), w = t.objectStore('work'), p = t.objectStore('pcm');
  w.delete(id); const used = new Set((await ask(w.getAll())).flatMap(d => d.samples.map(s => s.mark)));
  for (const m of await ask(p.getAllKeys())) if (!used.has(m)) p.delete(m);
  await done;
}
