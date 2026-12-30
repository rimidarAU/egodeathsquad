import { writeSF2, noteName, speed, describe } from './sf2.js?v=8';
import { decode, trim, detect, findLoop, render, testTone } from './sample.js?v=8';
import { openGame } from './open.js?v=8';
import { writeMIDI, clock } from './seq.js?v=8';
import { writeWAV, writeZIP } from './files.js?v=8';
import * as audio from './audio.js?v=8';

const $ = id => document.getElementById(id);
const INK = '#1D1233', KEY = '#FBF9F6', SIGNAL = '#7FE7DC', SHELL = '#FF6A3D', DIM = '#B9B0CC';

let tab = 'sample';
let snd = null;         // { x, rate, a, b, ls, le, loop, ownLoop, cents }
let game = null, bank = null, picked = null, lastZone = null;
let zones = [];         // what the keyboard plays now

/* ---------- One sample ---------- */

for (let k = 0; k < 128; k++) $('root').add(new Option(k === 60 ? 'C4 (middle C)' : noteName(k), k));

function loadSound({ x, rate, loop }, name, preset) {
  const ends = trim(x, rate);
  if (!ends) throw new Error('That file is silent.');
  let [a, b] = ends;
  if (loop) b = Math.max(b, loop[1]), a = Math.min(a, loop[0]);
  if (b - a < 32) throw new Error('That sound is too short to use.');
  const [ls, le] = loop || findLoop(x, a, b);
  const found = preset || detect(x, rate, a, b);
  snd = { x, rate, a, b, ls, le, loop: !!loop, ownLoop: !!loop, cents: found ? found.cents : 0 };
  $('loop').checked = snd.loop;
  $('root').value = found ? found.key : 60;
  const tuned = found && Math.abs(found.cents) > 2 ? ` Tuned ${Math.abs(found.cents)} cents ${found.cents > 0 ? 'down' : 'up'} to match.` : '';
  $('root-info').textContent = preset ? 'Taken from the game.' : found ? `Detected ${noteName(found.key)}.${tuned}` : 'No clear note found, so this is a guess. Change it if keys sound out of tune.';
  $('name').value = name.slice(0, 19).trim() || 'My sound';
  const secs = n => (n / rate).toFixed(2);
  info('sample-info', name, `${secs(x.length)} seconds${b < x.length - rate && b - a >= rate * 10 ? ', using the first 10. Drag the white markers to choose another part.' : ''}`);
  changed();
}

function info(id, strong, rest, bad) {
  const b = document.createElement('b'); b.textContent = strong;
  $(id).replaceChildren(...(strong ? [b, ' '] : []), rest);
  $(id).classList.toggle('bad', !!bad);
}

function span() {
  const v = document.querySelector('[name=span]:checked').value, c = Math.floor($('root').value / 12) * 12;
  return v === 'all' ? [0, 127] : v === '1' ? [c, Math.min(127, c + 11)] : [Math.max(0, c - 12), Math.min(127, c + 23)];
}

function buildSample() {
  if (!snd) return [];
  const [lo, hi] = span(), root = +$('root').value;
  $('span-info').textContent = `${noteName(lo)} to ${noteName(hi)}`;
  return [{ lo, hi, root, cents: -snd.cents, scale: 100, pan: 0, sample: render({ ...snd, name: $('name').value || 'Sample' }),
    env: { a: +$('attack').value, d: 0, s: 0, r: +$('release').value } }];
}

const secsText = v => (+v).toFixed(2) + ' s';
let redo = 0;
function changed() {               // the sound or its settings changed
  $('attack-out').textContent = secsText($('attack').value); $('release-out').textContent = secsText($('release').value);
  drawWave();
  cancelAnimationFrame(redo);
  redo = requestAnimationFrame(() => { if (tab === 'sample') { zones = buildSample(); drawKeys(); } });
}
$('root').onchange = () => { snd.cents = 0; $('root-info').textContent = `${noteName(+$('root').value)} plays the sound at its own speed.`; centre(+$('root').value); changed(); };
document.querySelectorAll('[name=span]').forEach(e => e.onchange = changed);
$('loop').onchange = () => { snd.loop = $('loop').checked; changed(); };
$('attack').oninput = $('release').oninput = changed;

/* Waveform and its markers */
const wave = $('wave'), wc = wave.querySelector('canvas'), grips = [...wave.querySelectorAll('.grip')];

function fit(c) {
  const r = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w, h];
}

function drawWave() {
  if (!snd || !wc.clientWidth) return;
  const [g, w, h] = fit(wc), { x, a, b, ls, le } = snd, px = i => i / x.length * w;
  if (snd.loop) { g.fillStyle = '#5B2B47'; g.fillRect(px(ls), 0, px(le) - px(ls), h); }
  if (!snd.peaks || snd.peaks.w !== w) {
    let top = 1e-4; const p = [];
    for (let i = 0; i < w; i++) {
      let lo = 0, hi = 0; const s = Math.floor(i / w * x.length), e = Math.max(s + 1, Math.floor((i + 1) / w * x.length));
      for (let j = s, st = Math.max(1, (e - s) >> 9); j < e; j += st) { if (x[j] < lo) lo = x[j]; if (x[j] > hi) hi = x[j]; }
      p.push([lo, hi]); top = Math.max(top, -lo, hi);
    }
    snd.peaks = { w, p, top };
  }
  const { p, top } = snd.peaks, end = snd.loop ? le : b;
  p.forEach(([lo, hi], i) => {
    const at = i / w * x.length;
    g.fillStyle = at >= a && at <= end ? SIGNAL : '#5D4F85';
    const y = h / 2 - hi / top * h * 0.45, z = h / 2 - lo / top * h * 0.45; g.fillRect(i, y, 1, Math.max(1, z - y));
  });
  for (const el of grips) {
    const k = el.dataset.at;
    el.hidden = k === 'b' ? snd.loop : k[0] === 'l' && !snd.loop;
    el.style.left = px(snd[k]) + 'px';
    el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', (x.length / snd.rate).toFixed(2));
    el.setAttribute('aria-valuenow', (snd[k] / snd.rate).toFixed(3)); el.setAttribute('aria-valuetext', (snd[k] / snd.rate).toFixed(3) + ' seconds');
  }
}
function move(k, i) {
  const n = snd.x.length, gap = 64, s = snd; i = Math.round(i);
  if (k === 'a') s.a = Math.max(0, Math.min(i, (s.loop ? s.ls : s.b) - (s.loop ? 0 : gap)));
  if (k === 'b') s.b = Math.min(n, Math.max(i, s.a + gap));
  if (k === 'ls') s.ls = Math.max(s.a, Math.min(i, s.le - gap));
  if (k === 'le') s.le = Math.min(n, Math.max(i, s.ls + gap));
  if (k[0] === 'l') s.ownLoop = false;
  // Keep the hidden markers in a sensible place for when looping is switched.
  if (s.loop) s.b = Math.max(s.b, s.le); else if (s.ls < s.a || s.le > s.b) { [s.ls, s.le] = findLoop(s.x, s.a, s.b); s.ownLoop = false; }
  changed();
}
for (const el of grips) {
  const k = el.dataset.at;
  el.onpointerdown = e => {
    el.setPointerCapture(e.pointerId); const box = wave.getBoundingClientRect(), off = e.clientX - box.left - parseFloat(el.style.left);
    el.onpointermove = m => move(k, (m.clientX - box.left - off) / box.width * snd.x.length);
    el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; };
  };
  el.onkeydown = e => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d) return;
    e.preventDefault(); move(k, snd[k] + d * snd.rate * (e.shiftKey ? 0.05 : 0.002));
  };
}

async function openSound(file) {
  show('sample'); info('sample-info', '', 'Opening…');
  try {
    let d;
    try { d = await decode(file); } catch { throw new Error('This browser can’t read that file as sound. Try a WAV or MP3 file.'); }
    loadSound(d, file.name.replace(/\.[^.]*$/, '')); centre(+$('root').value);
  } catch (e) { info('sample-info', '', `${e.message} The last sound is still loaded.`, true); }
}

/* ---------- A game ---------- */

const plural = (c, w) => `${c.toLocaleString('en-AU')} ${w}${c === 1 ? '' : 's'}`;
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0];

let opening = 0;
async function openROM(file) {
  const turn = ++opening;                             // if another game is opened meanwhile, the last one wins
  show('game'); info('game-info', '', 'Looking for sounds…');
  try {
    const g = await openGame(file, p => { if (turn === opening) info('game-info', '', `Looking for sounds… ${Math.round(p * 100)}%`); });
    if (turn !== opening) return;
    audio.stopSong(); game = g; recall(g, `soundfont:${g.title}:`, g.size, file.size);
    for (const b of g.banks) if (!b.instruments.some(i => i.used)) b.instruments.forEach(i => { i.used = true; });
    for (const s of g.songs) if (s.bank) (s.bank.songs ||= []).push(s);
    const music = g.songs.filter(s => s.music), row = (kind, about) => item => ({ kind, item, about: about(item) });
    const ofBank = b => plural(b.instruments.filter(i => i.used).length, 'instrument'), song = row('song', s => time(s.seq.seconds));
    g.folders = [
      ['Music', music.map(song)],
      ['Recorded audio', g.streams.map(row('stream', s => time(s.seconds)))],
      ['Music instruments', g.banks.filter(b => b.songs?.some(s => s.music)).map(row('bank', ofBank))],
      ['Other instruments', g.banks.filter(b => !b.songs?.some(s => s.music)).map(row('bank', ofBank))],
      ['Sound effects', g.songs.filter(s => !s.music).map(song)],
      [g.loose ? 'Loose samples' : 'All samples', g.archives.map(row('bank', b => plural(b.instruments.length, 'sample')))],
    ].filter(f => f[1].length).map(([name, rows]) => ({ name, rows }));
    const n = g.banks.reduce((s, b) => s + b.instruments.filter(i => i.used).length, 0);
    const found = [music.length && plural(music.length, 'song'), g.streams.length && plural(g.streams.length, 'recording'), n && `${plural(n, 'instrument')} in ${plural(g.banks.length, 'bank')}`].filter(Boolean);
    info('game-info', g.title, g.loose ? `${g.system}. No songs or instrument list found, but these loose samples look like sound. Some may be noise.`
      : `${g.system}. ${found.length ? `Found ${and(found)}.` : 'Found only samples.'}${!music.length && g.streams.length ? ' Its music is probably recorded audio, which has no notes to turn into MIDI.' : ''}`);
    $('search').value = ''; $('unused').checked = false; $('game').hidden = false; $('status').textContent = '';
    bank = picked = lastZone = null; g.folders[0].open = true; tree(); choose(g.folders[0].rows[0]);
  } catch (e) {
    if (turn !== opening) return;
    info('game-info', '', (e instanceof Error && e.name === 'Error' ? e.message : 'Something went wrong while reading that file.') + (game ? ` ${game.title} is still open.` : ''), true);
    if (e.name !== 'Error') console.error(e);
  }
  buttons();
}

/* Names */
// Each thing that can be renamed has an id, so that new names can be found again when the same game is opened.
function recall(g, key, size, fileSize) {
  if (g.loose) { g.archives = g.banks; g.banks = []; }
  // The size is the game's own, so a zip and its contents share names. Names were once kept under the zip's size.
  g.key = key + size; try { g.names = JSON.parse(localStorage.getItem(g.key) || localStorage.getItem(key + fileSize)) || {}; } catch { g.names = {}; }
  const known = (x, id) => { x.id = id; x.was = x.name; };
  g.songs.forEach((s, i) => known(s, `song ${i}`)); g.streams.forEach((s, i) => known(s, `stream ${i}`));
  for (const [kind, list] of [['bank', g.banks], ['archive', g.archives]]) list.forEach((b, i) => { known(b, `${kind} ${i}`); for (const v of b.instruments) known(v, `${kind} ${i} ${v.program}`); });
  // Samples go first, because instruments take their names from them.
  const all = [...g.archives.flatMap(b => b.instruments), ...g.songs, ...g.streams, ...g.banks, ...g.archives, ...g.banks.flatMap(b => b.instruments)];
  for (const x of all) if (typeof g.names[x.id] === 'string') setName(x, g.names[x.id], g);
}
// An empty name brings back the original.
function setName(x, name, g = game) {
  name = name.trim();
  if (mine === x || mine.instruments.includes(x)) { x.name = name || x.was; mine.unsaved = mine.instruments.length > 0; return; }
  const sample = x.id.startsWith('archive ') && x.zones?.[0].sample, bank = x.zones && !sample;
  const usual = bank ? describe(x.kind, x.zones, x.program).name : x.was;
  x.name = name || usual;
  if (x.name === usual) delete g.names[x.id]; else g.names[x.id] = x.name;
  if (sample) {
    sample.name = x.name;
    for (const b of g.banks) for (const v of b.instruments) if (!(v.id in g.names) && v.zones.some(z => z.sample === sample)) v.name = describe(v.kind, v.zones, v.program).name;
  }
}
function rename(x, name) {
  if (name.trim() === x.name) return;
  setName(x, name);
  try { if (Object.keys(game.names).length) localStorage.setItem(game.key, JSON.stringify(game.names)); else localStorage.removeItem(game.key); } catch { /* Private windows may not keep names. */ }
  // Labels are changed in place, so a click that ends the typing still lands.
  for (const r of drawn) r.el.firstChild.textContent = nameOf(r);
  $('mine').firstChild.textContent = mine.name; $('item-name').textContent = chosen.item.name;
  for (const v of listed) v.el.firstChild.textContent = v.name;
  if (picked) $('inst-name').value = picked.name;
}
const nameOf = r => (r.open || r.item).name;
function edit(on) { $('item-edit').hidden = !on; $('item-name').hidden = $('rename').hidden = on; if (on) { $('item-edit').value = chosen.item.name; $('item-edit').select(); } }
$('rename').onclick = () => { edit(true); $('item-edit').focus(); };
$('item-edit').onblur = () => { if (!$('item-edit').hidden) { edit(false); rename(chosen.item, $('item-edit').value); } };
$('item-edit').onkeydown = e => {
  if (e.isComposing) return;                          // Enter is still choosing a character
  if (e.key === 'Escape') $('item-edit').value = chosen.item.name;
  if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); $('item-edit').blur(); $('rename').focus(); }
};
$('inst-name').onchange = () => rename(picked, $('inst-name').value);
$('inst-name').onkeydown = e => { if (e.isComposing) return; if (e.key === 'Escape') $('inst-name').value = picked.name; if (e.key === 'Escape' || e.key === 'Enter') $('inst-name').blur(); };
const renameSound = () => { $('inst-name').focus(); $('inst-name').select(); };
const renameRow = r => { if (r.open) renameSound(); else $('rename').onclick(); };
addEventListener('keydown', e => {
  if (e.key !== 'F2' || tab !== 'game' || !chosen) return;
  if (e.target.closest('#instruments') && picked) renameSound(); else if (e.target.closest('nav')) renameRow(chosen); else return;
  e.preventDefault();
});

/* Your own soundfont, which can mix instruments from several games */
const mine = { name: 'My soundfont', was: 'My soundfont', instruments: [], unsaved: false }, mineRow = { kind: 'bank', item: mine, el: $('mine') };
$('mine').append(make('span', mine.name), make('small', 'Empty')); $('mine').onclick = () => choose(mineRow); $('mine').ondblclick = () => renameRow(mineRow);
function mineChanged() { mine.unsaved = mine.instruments.length > 0; $('mine').lastChild.textContent = mine.instruments.length ? plural(mine.instruments.length, 'instrument') : 'Empty'; }
$('add').onclick = () => {
  const say = t => { $('added').textContent = t; }, v = picked, there = mine.instruments.find(i => i.zones === v.zones);
  if (there) return say(`${v.name} is already in ${mine.name}, as patch ${there.program}.`);
  const taken = new Set(mine.instruments.map(i => i.program)), program = [...Array(128).keys()].find(n => !taken.has(n));
  if (program === undefined) return say(`${mine.name} is full. It holds 128 instruments.`);
  // Decoded now, so the whole game doesn't have to stay in memory.
  for (const z of v.zones) if (z.sample.data) z.sample.decode = null;
  mine.instruments.push({ program, name: v.name, was: v.name, kind: v.kind, zones: v.zones, used: true }); sortMine(); mineChanged();
  say(`Added ${v.name} to ${mine.name} as patch ${program}.`);
};
const sortMine = () => mine.instruments.sort((a, b) => a.program - b.program);
$('remove').onclick = () => {
  const at = mine.instruments.indexOf(picked), [gone] = mine.instruments.splice(at, 1); mineChanged();
  choose(mineRow, mine.instruments[Math.min(at, mine.instruments.length - 1)]); $('added').textContent = `Removed ${gone.name}.`;
};
$('patch').onchange = () => {
  const v = picked, to = +$('patch').value, other = mine.instruments.find(i => i.program === to);
  if (other) other.program = v.program; v.program = to; sortMine(); mineChanged(); choose(mineRow, v);
};
addEventListener('beforeunload', e => { if (mine.unsaved) { e.preventDefault(); e.returnValue = true; } });       // older browsers need both

/* Extracting sounds */
// One WAV for each sample, with its loop and the key it was recorded at. Drum pads sit on any key, so they get middle C.
function wavOf({ sample: s, scale, root, cents, lo, hi }) {
  const x = s.data; return writeWAV([x], s.rate, s.loop ? [s.ls, s.le] : null, scale === 100 && lo !== hi ? Math.max(0, Math.min(127, root - Math.round(cents / 100))) : 60);
}
async function wavFiles(list) {
  const name = unique(), seen = new Set(), files = [], all = list.flatMap(v => v.zones.map(z => [v, z]));
  for (const [i, [v, z]] of all.entries()) {
    if (seen.has(z.sample)) continue; seen.add(z.sample);
    // A sound with one sample is saved under its own name.
    const one = v.zones.every(o => o.sample === z.sample);
    files.push({ name: name(one ? v.name : z.sample.name) + '.wav', parts: wavOf(z) });
    if (files.length % 100 === 0) { $('status').textContent = `Building… ${Math.round(i / all.length * 100)}%`; await new Promise(r => setTimeout(r)); }
  }
  return files;
}
const from = name => safe(chosen.item === mine ? name : `${game.title} ${name}`);
$('wav').onclick = () => {
  const v = picked;
  if (samplesIn(v) > 1) keep(async () => writeZIP(await wavFiles([v])), from(v.name) + ' samples.zip'); else keep(() => wavOf(v.zones[0]), from(v.name) + '.wav');
};
$('wavs').onclick = () => { const list = visible(bank); keep(async () => writeZIP(await wavFiles(list)), from(bank.name) + ' samples.zip'); };
const samplesIn = v => new Set(v.zones.map(z => z.sample)).size;

const visible = b => b.instruments.filter(i => i.used || $('unused').checked);

/* The file browser */
let chosen = null, drawn = [], listed = [];
function tree() {
  drawn = [];
  const find = $('search').value.trim().toLowerCase(); let hits = 0;
  // A search also looks inside banks and archives for instruments and samples.
  const has = x => x.name.toLowerCase().includes(find) || !!x.was?.toLowerCase().includes(find);      // new or original name
  const inside = find.length < 2 ? [] : game.archives.concat(game.banks).flatMap(b => visible(b).filter(i => has(i) || i.zones.some(z => z.sample.name.toLowerCase().includes(find)))
    .map(i => ({ kind: 'bank', item: b, open: i, about: b.name })));
  // Exact names first, then names that start or end with the search.
  const rank = n => n === find ? 0 : n.startsWith(find) || n.endsWith(find) ? 1 : 2;
  inside.sort((a, b) => rank(nameOf(a).toLowerCase()) - rank(nameOf(b).toLowerCase()));
  const extra = inside.length ? [{ name: 'Instruments and samples', rows: inside.slice(0, 200), all: inside.length, found: true }] : [];
  $('files').replaceChildren(...extra.concat(game.folders).flatMap((f, i) => {
    const rows = find && !f.found ? f.rows.filter(r => has(r.item)) : f.rows;
    if (!rows.length) return [];
    hits += rows.length;
    const d = make('details'), head = make('summary', f.name), list = make('ul'); const all = f.all || rows.length;
    head.append(make('small', (all > rows.length ? `${rows.length} of ` : '') + all.toLocaleString('en-AU')));
    // Long folders are only filled in when they are opened.
    const fill = () => { if (d.open && !list.firstChild) list.append(...rows.map(r => {
      const li = make('li'), b = make('button', '', 'file'); b.append(make('span', nameOf(r)), make('small', r.about)); b.onclick = () => choose(r); b.ondblclick = () => renameRow(r); r.el = b; drawn.push(r); mark(r); li.append(b); return li;
    }), ...(all > rows.length ? [make('li', 'Type more of the name to narrow this down.', 'more')] : [])); };
    d.append(head, list); d.ontoggle = () => { if (!find) f.open = d.open; fill(); }; d.open = find ? true : !!f.open; fill();
    return [d];
  }), ...(hits ? [] : [make('p', 'Nothing by that name.')]));
}
const mark = r => { if (r.el) { if (r === chosen || chosen && r.item === chosen.item && r.open === chosen.open) r.el.setAttribute('aria-current', 'true'); else r.el.removeAttribute('aria-current'); } };
$('search').oninput = tree;

function choose(r, open = r.open) {
  audio.stopSong(); edit(false); const was = chosen; chosen = r; if (was) mark(was); mark(r);
  if (was && was !== r) was.item.pcm = null;          // decoded recordings are large, so keep only one
  const { kind, item } = r, song = kind === 'song', stream = kind === 'stream';
  $('status').textContent = $('added').textContent = ''; $('item-name').textContent = item.name;
  bank = song ? item.bank : stream ? null : item;
  let list = bank ? visible(bank) : [], about;
  if (song) {
    const { seq } = item; if (bank) list = bank.instruments.filter(i => seq.programs.has(i.program));
    about = `${time(seq.seconds)}, ${plural(seq.tracks.length, 'track')}, ${plural(seq.notes, 'note')}${seq.loop ? ', loops' : ''}. ${bank ? `Uses the bank ${bank.name}.` : 'Its instruments are missing from the game file.'}`;
  } else if (stream) about = `${time(item.seconds)}, recorded audio. There are no separate notes or instruments in it.`;
  else if (bank === mine) about = list.length ? 'Choose a patch number, a new name or Remove for each instrument, then download it below.' : 'Nothing here yet. Choose an instrument from any song or bank, then “Add to my soundfont”. You can mix instruments from different games.';
  else about = bank.songs?.length ? `${plural(list.length, 'instrument')}, used by ${bank.songs.length === 1 ? '1 song or effect' : `${bank.songs.length} songs or effects`}:` : game.archives.includes(bank) ? `${plural(list.length, 'sample')}, including any that no instrument uses.` : 'No song in the game uses this bank.';
  $('item-about').textContent = (item !== mine && item.name !== item.was ? `Called ${item.was} in the game. ` : '') + about;
  // Links from a bank to the songs that use it.
  const uses = kind === 'bank' && bank.songs ? bank.songs.slice().sort((a, b) => b.music - a.music) : [];
  $('item-uses').replaceChildren(...uses.slice(0, 8).map(s => { const b = make('button', s.name); b.onclick = () => reveal(s); return b; }), ...(uses.length > 8 ? [make('span', `and ${uses.length - 8} more`)] : []));
  $('item-uses').hidden = !uses.length;
  $('player').hidden = kind === 'bank'; $('take').textContent = stream ? 'Download WAV' : bank ? 'Download song .zip' : 'Download MIDI';
  $('take-all').hidden = !song || game.folders[0].name !== 'Music'; $('midi-tip').hidden = !song || !bank;
  $('unused-box').hidden = kind !== 'bank' || !bank.instruments.some(i => !i.used);
  $('list-name').textContent = song && list.length ? 'Instruments in this song' : ''; progress();
  $('instruments').hidden = !list.length;
  listed = list;
  $('instruments').replaceChildren(...list.map(v => {
    const el = make('button'), c = samplesIn(v);
    el.setAttribute('role', 'option');
    el.append(make('b', v.name), make('small', `Patch ${v.program}, ${v.kind.toLowerCase()}${c > 1 ? ` of ${c}` : ''}`));
    el.onclick = () => pick(v); el.ondblclick = renameSound; v.el = el; return el;
  }));
  $('instruments').scrollTop = 0;
  pick(open || list.find(v => v.kind === 'Sample') || list.find(v => v.kind === 'Multi-sample') || list[0] || null);
  if (open) $('instruments').scrollTop = open.el.offsetTop - $('instruments').offsetTop;
}
function reveal(s) {
  const f = game.folders.find(f => f.rows.some(r => r.item === s)), r = f.rows.find(r => r.item === s);
  $('search').value = ''; f.open = true; tree(); choose(r); r.el?.scrollIntoView({ block: 'nearest' });
}
function pick(v) {
  audio.stopAll(); picked = v; zones = v ? v.zones : []; lastZone = zones[0] || null;
  for (const el of $('instruments').children) el.setAttribute('aria-selected', !!v && el === v.el);
  if (v) { const drums = v.kind === 'Drum kit'; centre(drums ? (v.zones.some(z => z.lo >= 36 && z.lo < 60) ? 36 : v.zones[0].lo) : 60, drums); }
  $('tool').hidden = !v;
  if (v) {
    const own = bank === mine; $('inst-name').value = v.name; $('wav').textContent = samplesIn(v) > 1 ? 'Download .wav files' : 'Download .wav';
    $('add').hidden = own; $('remove').hidden = $('patch-box').hidden = !own; $('added').textContent = '';
    if (own) {
      const used = new Map(mine.instruments.map(i => [i.program, i.name]));
      $('patch').replaceChildren(...Array.from({ length: 128 }, (_, n) => new Option(n === v.program || !used.has(n) ? n : `${n}, swap with ${used.get(n)}`, n))); $('patch').value = v.program;
    }
  }
  drawKeys(); buttons(); hint();
}
$('unused').onchange = () => { choose(chosen); };

// Explains the chosen instrument, or names the sample behind the last key played.
function hint(k) {
  const v = tab === 'game' && picked, c = v ? samplesIn(v) : 0;
  $('hint').textContent = c > 1 && k !== undefined ? `${noteName(k)} plays ${lastZone.sample.name}.`
    : c > 1 ? (v.kind === 'Drum kit' ? 'A drum kit: each key plays its own sound.' : `A multi-sample instrument: ${c} samples share the keyboard, each covering its own range of keys.`) + ' Play a key to see its sample.'
      : 'Each key shows the sound as it will play: low notes run longer, high notes shorter.';
}

/* The player */
let clockTick = 0;
function progress() {
  cancelAnimationFrame(clockTick);
  const now = audio.songTime(), total = chosen.kind === 'song' ? chosen.item.seq.seconds : chosen.item.seconds || 0;
  $('play').textContent = now ? 'Stop' : 'Play';
  $('bar').value = now ? now.at / now.total : 0; $('time').textContent = `${time(now ? now.at : 0)} / ${time(total)}`;
  if (now) clockTick = requestAnimationFrame(progress);
}
$('play').onclick = () => {
  if (audio.songTime()) return audio.stopSong();
  const { kind, item } = chosen;
  if (kind === 'stream') audio.playRecording(item.pcm ||= item.decode(), item.rate, progress);
  else audio.playSong(item.seq, new Map((item.bank?.instruments || []).map(i => [i.program, i])), clock(item.seq), progress);
  progress();
};
const labels = b => new Map((b?.instruments || []).map(i => [i.program, i.name]));
// A song with only the instruments it uses. All of them go in bank 0, because some programs ignore other banks.
function songFiles({ seq, name, bank: b }) {
  const used = b ? b.instruments.filter(i => seq.programs.has(i.program)) : [], file = safe(name);
  const free = new Set(Array(128).keys()), map = new Map();
  for (const i of used) if (i.program < 128) { map.set(i.program, i.program); free.delete(i.program); }
  for (const i of used) if (i.program > 127) { const n = Math.min(...free); map.set(i.program, n); free.delete(n); }
  // A part whose instrument is missing gets an empty patch, so it stays silent.
  for (const p of seq.programs) if (!map.has(p) && free.size) { const n = Math.max(...free); map.set(p, n); free.delete(n); }
  const out = [{ name: file + '.mid', parts: [writeMIDI(seq, name, labels(b), used.length ? map : null)] }];
  if (used.length) out.push({ name: file + '.sf2', parts: writeSF2(name, used.map(i => ({ bank: 0, program: map.get(i.program), name: i.name, zones: i.zones }))) });
  return out;
}
$('take').onclick = () => {
  const { kind, item } = chosen, name = safe(`${game.title} ${item.name}`);
  if (kind === 'stream') return keep(() => writeWAV(item.pcm ||= item.decode(), item.rate, item.loop), name + '.wav');
  if (!item.bank) return keep(() => [writeMIDI(item.seq, item.name)], name + '.mid');
  keep(() => writeZIP(songFiles(item)), name + '.zip');
};
// Names that are safe to use side by side in one folder.
function unique() { const taken = new Set(); return s => { let n = safe(s), i = 2; while (taken.has(n.toLowerCase())) n = `${safe(s)} ${i++}`; taken.add(n.toLowerCase()); return n; }; }
// Large sets are built one file at a time, so the page stays responsive.
async function* bankFiles(banks, folder) {
  const name = unique(); let n = 0;
  for (const b of banks) {
    const label = name(b.name); $('status').textContent = `Building… ${++n} of ${banks.length}`;
    await new Promise(r => setTimeout(r));
    yield { bank: b, label, name: (folder ? label + '/' : '') + label + '.sf2', parts: writeSF2(b.name, presetsOf(b, 0)) };
  }
}
// All the music, with a folder for each bank that holds its soundfont and its songs.
$('take-all').onclick = () => keep(async () => {
  const songs = game.folders[0].rows.map(r => r.item), files = [], names = new Map();
  for await (const f of bankFiles([...new Set(songs.map(s => s.bank).filter(Boolean))], true)) { names.set(f.bank, [f.label, unique()]); files.push(f); }
  names.set(null, ['No instruments', unique()]);
  for (const s of songs) { const [folder, name] = names.get(s.bank); files.push({ name: `${folder}/${name(s.name)}.mid`, parts: [writeMIDI(s.seq, s.name, labels(s.bank))] }); }
  return writeZIP(files);
}, safe(`${game.title} music`) + '.zip');

$('send').onclick = () => {
  if (chosen.kind === 'stream') {
    const c = chosen.item.pcm ||= chosen.item.decode(), x = Float32Array.from(c[0], (v, i) => c.reduce((s, d) => s + d[i], 0) / c.length / 32768);
    try { loadSound({ x, rate: chosen.item.rate, loop: null }, chosen.item.name); show('sample'); centre(+$('root').value); scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { $('status').textContent = e.message; }
    return;
  }
  const s = lastZone.sample, x = Float32Array.from(s.data, v => v / 32768), root = lastZone.scale === 100 ? lastZone.root : 60;
  // A little of the loop is repeated, so very short chip waves are long enough to edit.
  let loop = s.loop ? [s.ls, s.le] : null, y = x;
  if (loop && x.length < 4096) {
    const n = loop[1] - loop[0], times = Math.ceil(4096 / n); y = new Float32Array(loop[0] + n * times);
    for (let i = 0; i < y.length; i++) y[i] = x[i < loop[0] ? i : loop[0] + (i - loop[0]) % n];
    loop = [loop[0], y.length];
  }
  // Drum pads use very low or high keys; bring those back to the middle.
  const cents = lastZone.scale === 100 ? Math.round(lastZone.cents) : 0, key = lastZone.lo === lastZone.hi ? 60 : Math.max(0, Math.min(127, root - Math.round(cents / 100)));
  try {
    loadSound({ x: y, rate: s.rate, loop }, s.name, { key, cents: 0 });
    show('sample'); centre(key); scrollTo({ top: 0, behavior: 'smooth' });
  } catch (e) { $('status').textContent = e.message; }
};

/* ---------- Tabs, files ---------- */

function show(t) {
  audio.stopAll(); audio.stopSong(); tab = t;
  for (const k of ['sample', 'game']) {
    const on = k === t; $('tab-' + k).setAttribute('aria-selected', on); $('tab-' + k).tabIndex = on ? 0 : -1; $('view-' + k).hidden = !on;
  }
  zones = t === 'sample' ? buildSample() : picked ? picked.zones : [];
  lastZone = zones[0] || null;             // a key played on the other tab doesn't count here
  $('status').textContent = ''; drawWave(); drawKeys(); buttons(); hint();
}
for (const k of ['sample', 'game']) {
  $('tab-' + k).onclick = () => show(k);
  $('tab-' + k).onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = k === 'game' ? 'sample' : 'game'; show(o); $('tab-' + o).focus(); } };
}
function buttons() {
  const g = tab === 'game';
  const stream = g && chosen?.kind === 'stream';
  $('name-box').hidden = g; $('send').hidden = !g || !(lastZone || stream); $('save-all').hidden = !g || !game || game.banks.length < 2;
  $('wavs').hidden = !g || chosen?.kind !== 'bank' || !visible(bank).length;
  $('save').textContent = !g || bank === mine ? 'Download .sf2' : 'Download this bank .sf2'; $('save').disabled = g && (!bank || !visible(bank).length);
}
const take = (id, fn) => { $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fn(f); }; };
take('sample-file', openSound); take('game-file', openROM);

let over = 0;
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop'); clearTimeout(over); over = setTimeout(() => document.body.classList.remove('drop'), 200); });
addEventListener('drop', e => {
  e.preventDefault(); document.body.classList.remove('drop');
  const f = e.dataTransfer.files[0]; if (!f) return;
  /\.(nds|gba|srl|sdat|zip|7z|rar)$/i.test(f.name) || (tab === 'game' && !f.type.startsWith('audio/') && !/\.(wav|mp3|ogg|opus|flac|m4a|aac|aiff?)$/i.test(f.name)) ? openROM(f) : openSound(f);
});

/* ---------- Keyboard ---------- */

const kc = $('keys'), WHITE = [0, 2, 4, 5, 7, 9, 11], shapes = new WeakMap();
let octaves = 2, base = 48, layout = [];

function centre(key, atLeft) {
  base = Math.floor(key / 12) * 12 - (atLeft ? 0 : Math.floor((octaves - 1) / 2) * 12); limit();
}
function limit() { base = Math.max(0, Math.min(base, 120 - (octaves - 1) * 12)); }
const zonesAt = k => zones.filter(z => k >= z.lo && k <= z.hi);

function shape(s) {                       // outline of a sample in 120 steps
  if (!shapes.has(s)) {
    const d = s.data, n = Math.min(120, d.length), p = new Float32Array(n); let top = 1;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i / n * d.length), b = Math.max(a + 1, Math.floor((i + 1) / n * d.length)), st = Math.max(1, (b - a) >> 7);
      for (let j = a; j < b; j += st) p[i] = Math.max(p[i], Math.abs(d[j])); top = Math.max(top, p[i]);
    }
    shapes.set(s, p.map(v => v / top));
  }
  return shapes.get(s);
}
const length = z => z.sample.data.length / z.sample.rate;

function drawKeys() {
  const w0 = kc.clientWidth; if (!w0) return;
  const want = Math.max(1, Math.min(5, Math.floor(w0 / 44 / 7)));
  if (want !== octaves) { const mid = base + Math.floor((octaves - 1) / 2) * 12; octaves = want; base = mid - Math.floor((octaves - 1) / 2) * 12; limit(); }
  const [g, w, h] = fit(kc), count = octaves * 7 + 1, kw = w / count;
  layout = [];
  for (let i = 0; i < count; i++) { const k = base + Math.floor(i / 7) * 12 + WHITE[i % 7]; if (k < 128) layout.push({ k, x: i * kw, w: kw, h, black: false }); }
  for (const wkey of layout.slice()) if (![4, 11].includes(wkey.k % 12) && wkey.k + 1 < 128 && wkey.x + kw < w - 1)
    layout.push({ k: wkey.k + 1, x: wkey.x + kw * 0.68, w: kw * 0.64, h: h * 0.6, black: true });

  const shown = layout.flatMap(({ k }) => zonesAt(k)), longest = Math.max(1e-6, ...shown.map(length)), single = tab === 'sample';
  let busy = false;
  for (const key of layout) {
    const { k, x, w: kwid, h: kh, black } = key, mine = zonesAt(k), z = mine[0], t = audio.held(k), down = t >= 0;
    busy ||= down;
    g.fillStyle = down ? SIGNAL : black ? INK : z ? KEY : DIM; g.fillRect(x, 0, kwid, kh);
    if (!black) { g.fillStyle = INK; g.fillRect(x, 0, 1.5, kh); }
    if (!z) { if (black) { g.fillStyle = '#6E6388'; g.fillRect(x + 3, 0, kwid - 6, kh - 3); } continue; }
    const p = shape(z.sample), len = Math.max(6, h * 0.42 * length(z) / longest / speed(z, k)), mid = x + kwid / 2, half = kwid * 0.36, foot = black ? kh - 6 : kh - 34;
    g.save(); g.beginPath(); g.rect(x, 0, kwid, foot); g.clip();
    g.fillStyle = down ? INK : black ? SIGNAL : single && k === z.root ? INK : SHELL;
    // The sound starts at the front of the key and runs back.
    g.beginPath(); g.moveTo(mid, foot);
    p.forEach((v, i) => g.lineTo(mid + Math.max(0.8, v * half), foot - i / p.length * len)); g.lineTo(mid, foot - len);
    for (let i = p.length - 1; i >= 0; i--) g.lineTo(mid - Math.max(0.8, p[i] * half), foot - i / p.length * len);
    g.fill();
    if (down && !calm.matches) {                    // playhead
      const s = z.sample, total = length(z); let at = t * speed(z, k);
      if (s.loop && at > s.le / s.rate) at = s.ls / s.rate + (at - s.ls / s.rate) % ((s.le - s.ls) / s.rate);
      if (at < total) { g.fillStyle = SHELL; g.fillRect(x, foot - at / total * len - 3, kwid, 3); }
    }
    g.restore();
    if (!black && (k % 12 === 0 || (single && k === z.root))) {
      g.fillStyle = INK; g.font = '700 13px "Atkinson Hyperlegible Next", sans-serif'; g.textAlign = 'center'; g.fillText(noteName(k), mid, kh - 11);
    }
  }
  const last = layout.filter(l => !l.black).pop();
  $('range').textContent = `${noteName(base)} to ${noteName(last.k)}`;
  $('down').disabled = base <= 0; $('up').disabled = base >= 120 - (octaves - 1) * 12;
  cancelAnimationFrame(tick); if (busy && !calm.matches) tick = requestAnimationFrame(drawKeys);
}
let tick = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)');

function on(k) { const z = zonesAt(k); if (z.length) { lastZone = z[0]; audio.start(k, z); drawKeys(); hint(k); } }
function off(k) { audio.stop(k); drawKeys(); }
const touch = new Map();
const hit = e => {
  const r = kc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  return layout.findLast(l => x >= l.x && x < l.x + l.w && y >= 0 && y <= l.h)?.k;
};
kc.onpointerdown = e => { if (e.button) return; e.preventDefault(); kc.focus({ preventScroll: true }); kc.setPointerCapture(e.pointerId); const k = hit(e); touch.set(e.pointerId, k); if (k !== undefined) on(k); };
kc.onpointermove = e => {
  if (!touch.has(e.pointerId)) return;
  const was = touch.get(e.pointerId), k = hit(e); if (k === was) return;
  touch.set(e.pointerId, k); if (was !== undefined) off(was); if (k !== undefined) on(k);
};
kc.onpointerup = kc.onpointercancel = e => { const k = touch.get(e.pointerId); touch.delete(e.pointerId); if (k !== undefined) off(k); };
kc.oncontextmenu = e => e.preventDefault();

const CODES = ['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL'], typed = new Map();
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('select, #name, #search, #item-edit, #inst-name')) return;
  const i = CODES.indexOf(e.code); if (i < 0) return;
  const k = base + Math.floor((octaves - 1) / 2) * 12 + i; if (k < 128) { typed.set(e.code, k); on(k); }
});
addEventListener('keyup', e => { if (typed.has(e.code)) { off(typed.get(e.code)); typed.delete(e.code); } });
addEventListener('blur', () => { audio.stopAll(); typed.clear(); touch.clear(); drawKeys(); });
$('down').onclick = () => { audio.stopAll(); base -= 12; limit(); drawKeys(); };
$('up').onclick = () => { audio.stopAll(); base += 12; limit(); drawKeys(); };

/* ---------- Saving ---------- */

async function saveFile(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const safe = s => s.replace(/[^\p{L}\p{N} _()+&%,'-]+/gu, '_').trim() || 'soundfont';
const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB';

// Builds a file, saves it and reports how that went. build returns the parts of a Blob.
async function keep(build, file) {
  const s = $('status'); s.textContent = 'Building…';
  await new Promise(r => setTimeout(r, 30));
  try {
    const blob = new Blob(await build(), { type: 'application/octet-stream' });
    await saveFile(blob, file);
    s.textContent = `Made ${file} (${size(blob.size)}).`;
    return true;
  } catch (e) {
    console.error(e);
    s.textContent = /too big/.test(e.message) ? 'That’s more than one file can hold. Try a single bank, or hide the unused sounds.' : 'The file couldn’t be made. Your device may be short of memory, so try a smaller item.';
  }
}
const save = (title, presets, file) => keep(() => writeSF2(title, presets), safe(file) + '.sf2');
const presetsOf = (b, at) => visible(b).map(i => ({ bank: at + (i.program >> 7), program: i.program & 127, name: i.name, zones: i.zones }));

$('save').onclick = () => {
  if (tab === 'sample') { const n = $('name').value.trim() || 'My sound'; zones = buildSample(); return save(n, [{ bank: 0, program: 0, name: n, zones }], n); }
  if (bank === mine) return save(mine.name, presetsOf(mine, 0), mine.name).then(ok => { if (ok) mine.unsaved = false; });
  save(`${game.title} ${bank.name}`, presetsOf(bank, 0), `${game.title} ${bank.name}`);
};

// One soundfont for each bank, because a MIDI file can't tell banks apart when they share a soundfont.
$('save-all').onclick = () => keep(async () => {
  const files = []; for await (const f of bankFiles(game.banks.filter(b => visible(b).length), false)) files.push(f);
  return writeZIP(files);
}, safe(`${game.title} banks`) + '.zip');

/* ---------- Start ---------- */

const ro = new ResizeObserver(() => { drawWave(); drawKeys(); }); ro.observe(wave); ro.observe(kc);
document.fonts?.ready.then(drawKeys);
loadSound(testTone(), 'Test pluck');
info('sample-info', 'Test pluck', 'is loaded so you can try the keys. Open or drop in your own sound to replace it.');
drawKeys(); buttons();
