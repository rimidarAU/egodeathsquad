import { writeSF2, noteName, speed } from './sf2.js?v=2';
import { decode, trim, detect, findLoop, render, testTone } from './sample.js?v=2';
import { openGame } from './open.js?v=2';
import * as audio from './audio.js?v=2';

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

async function openROM(file) {
  show('game'); info('game-info', '', 'Looking for sounds…');
  try {
    const g = await openGame(file, p => info('game-info', '', `Looking for sounds… ${Math.round(p * 100)}%`));
    game = g;
    for (const b of g.banks) if (!b.instruments.some(i => i.used)) b.instruments.forEach(i => { i.used = true; });
    const n = g.banks.reduce((s, b) => s + b.instruments.filter(i => i.used).length, 0), pl = (c, w) => `${c} ${w}${c === 1 ? '' : 's'}`;
    info('game-info', g.title, g.loose ? `${g.system}. No instrument list found, but these ${pl(n, 'loose sample')} look like sound. Some may be noise.`
      : `${g.system}. Found ${pl(n, 'instrument')} in ${pl(g.banks.length, 'bank')}.`);
    $('bank').replaceChildren(...g.banks.map((b, i) => new Option(b.name + (b.songs ? `, used by ${pl(b.songs, 'song')}` : ''), i)));
    $('unused').checked = false;
    $('unused-box').hidden = !g.banks.some(b => b.instruments.some(i => !i.used));
    $('game').hidden = false; $('status').textContent = '';
    parts = null; chooseBank(0);
  } catch (e) {
    info('game-info', '', (e instanceof Error && e.name === 'Error' ? e.message : 'Something went wrong while reading that file.') + (game ? ` ${game.title} is still open.` : ''), true);
    if (e.name !== 'Error') console.error(e);
  }
  buttons();
}
const visible = b => b.instruments.filter(i => i.used || $('unused').checked);

function chooseBank(i) {
  bank = game.banks[i]; $('bank').value = i;
  const list = visible(bank);
  $('instruments').replaceChildren(...list.map(v => {
    const el = document.createElement('button'), n = document.createElement('b'), k = document.createElement('small');
    el.setAttribute('role', 'option'); n.textContent = v.name;
    const c = new Set(v.zones.map(z => z.sample)).size;
    k.textContent = `${v.program + 1}. ${v.kind}${v.zones.length > 1 ? `, ${c} sound${c === 1 ? '' : 's'}` : ''}`;
    el.append(n, k); el.onclick = () => { pick(v); }; v.el = el; return el;
  }));
  $('instruments').scrollTop = 0;
  pick(list.find(v => v.kind === 'Sample') || list[0]);
}
function pick(v) {
  picked = v; zones = v.zones; lastZone = zones[0];
  for (const i of visible(bank)) i.el.setAttribute('aria-selected', i === v);
  const drums = v.kind === 'Drum kit';
  centre(drums ? (v.zones.some(z => z.lo >= 36 && z.lo < 60) ? 36 : v.zones[0].lo) : 60, drums); drawKeys(); buttons();
}
$('bank').onchange = () => chooseBank(+$('bank').value);
$('unused').onchange = () => { parts = null; chooseBank(+$('bank').value); };

$('send').onclick = () => {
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
  audio.stopAll(); tab = t;
  for (const k of ['sample', 'game']) {
    const on = k === t; $('tab-' + k).setAttribute('aria-selected', on); $('tab-' + k).tabIndex = on ? 0 : -1; $('view-' + k).hidden = !on;
  }
  zones = t === 'sample' ? buildSample() : picked ? picked.zones : [];
  $('status').textContent = ''; drawWave(); drawKeys(); buttons();
}
for (const k of ['sample', 'game']) {
  $('tab-' + k).onclick = () => show(k);
  $('tab-' + k).onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const o = k === 'game' ? 'sample' : 'game'; show(o); $('tab-' + o).focus(); } };
}
function buttons() {
  const g = tab === 'game';
  $('name-box').hidden = g; $('send').hidden = !g || !lastZone; $('save-all').hidden = !g || !game || game.banks.length < 2;
  $('save').textContent = g ? 'Download this bank' : 'Download .sf2'; $('save').disabled = g && !game;
}
const take = (id, fn) => { $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fn(f); }; };
take('sample-file', openSound); take('game-file', openROM);

let over = 0;
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drop'); clearTimeout(over); over = setTimeout(() => document.body.classList.remove('drop'), 200); });
addEventListener('drop', e => {
  e.preventDefault(); document.body.classList.remove('drop');
  const f = e.dataTransfer.files[0]; if (!f) return;
  /\.(nds|gba|srl|sdat|zip|7z|rar)$/i.test(f.name) || (tab === 'game' && !f.type.startsWith('audio/')) ? openROM(f) : openSound(f);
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

function on(k) { const z = zonesAt(k); if (z.length) { lastZone = z[0]; audio.start(k, z); drawKeys(); } }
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
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('select, #name')) return;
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
const safe = s => s.replace(/[^\p{L}\p{N} _-]+/gu, '_').trim() || 'soundfont';
const size = n => n < 1e6 ? Math.max(1, Math.round(n / 1e3)) + ' KB' : (n / 1e6).toFixed(1) + ' MB';

async function save(title, presets, file) {
  const s = $('status'); s.textContent = 'Building…';
  await new Promise(r => setTimeout(r, 30));
  try {
    const blob = new Blob(writeSF2(title, presets), { type: 'application/octet-stream' });
    await saveFile(blob, safe(file) + '.sf2');
    s.textContent = `Made ${safe(file)}.sf2 (${size(blob.size)}).`;
  } catch (e) {
    console.error(e);
    s.textContent = /too big/.test(e.message) ? 'That’s more than one soundfont can hold. Try a single bank, or hide the unused sounds.' : 'The file couldn’t be made. Your device may be short of memory, so try a single bank.';
  }
}
const presetsOf = (b, at) => visible(b).map(i => ({ bank: at + (i.program >> 7), program: i.program & 127, name: i.name, zones: i.zones }));

$('save').onclick = () => {
  if (tab === 'sample') { const n = $('name').value.trim() || 'My sound'; zones = buildSample(); return save(n, [{ bank: 0, program: 0, name: n, zones }], n); }
  save(`${game.title} ${bank.name}`, presetsOf(bank, 0), `${game.title} ${bank.name}`);
};

// A soundfont holds 128 banks and about 5,800 zones, so a large game is split into parts.
let parts = null, next = 0;
$('save-all').onclick = async () => {
  if (!parts) {
    parts = [[]]; next = 0; let slot = 0, count = 0;
    for (const b of game.banks) {
      const list = visible(b); if (!list.length) continue;
      const slots = (Math.max(...list.map(i => i.program)) >> 7) + 1, n = list.reduce((s, i) => s + i.zones.length, 0);
      if (parts.at(-1).length && (slot + slots > 128 || count + n > 5800)) { parts.push([]); slot = count = 0; }
      parts.at(-1).push(...presetsOf(b, slot)); slot += slots; count += n;
    }
  }
  const total = parts.length, i = next, label = total > 1 ? ` part ${i + 1} of ${total}` : '';
  next = (next + 1) % total;
  await save(game.title + label, parts[i], game.title + label);
  if (total > 1 && next) $('status').textContent += ` This game needs ${total} files. Press “Download whole game” again for part ${next + 1}.`;
};

/* ---------- Start ---------- */

const ro = new ResizeObserver(() => { drawWave(); drawKeys(); }); ro.observe(wave); ro.observe(kc);
document.fonts?.ready.then(drawKeys);
loadSound(testTone(), 'Test pluck');
info('sample-info', 'Test pluck', 'is loaded so you can try the keys. Open or drop in your own sound to replace it.');
drawKeys(); buttons();
