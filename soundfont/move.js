// The page has moved. Goes straight there, unless this browser has workspaces, or names for a game's sounds, saved at the old address.
import { stored, fetchStored, pack, toFile } from './workspace.js?v=14';

const $ = id => document.getElementById(id), go = () => location.replace('https://soundfont.egodeathsquad.au/');
const safe = s => s.replace(/[^\p{L}\p{N} _()+&%,'-]+/gu, '_').trim() || 'SoundFont';

// Every name given to a game's sounds, whether or not a workspace uses that game.
function allNames() {
  const out = {};
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('soundfont:')) try { const v = JSON.parse(localStorage.getItem(k)); if (v && Object.keys(v).length) out[k] = v; } catch { /* damaged, so skipped */ } } catch { /* no names kept */ }
  return out;
}

// Without an id, saves only the names, as a workspace with no sounds in it.
async function save(id) {
  try {
    const w = id ? await fetchStored(id) : { id: '', name: 'My SoundFont', fill: false, slots: [], names: {} }, names = { ...w.names, ...allNames() };
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob(toFile(pack(w, names)), { type: 'application/zip' }));
    a.href = url; a.download = id ? `${safe(w.name)} workspace.zip` : 'Game sound names.zip'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    $('state').textContent = `Made ${a.download}.`;
  } catch (e) { console.warn(e); $('state').textContent = 'That couldn’t be saved. Reload the page and try again.'; }
}

try {
  const works = [];
  for (const { id, name } of await stored().catch(() => [])) {
    const w = await fetchStored(id).catch(() => ({ slots: [0] }));      // still listed if it can't be read
    if (w?.slots.length) works.push({ id, name });
  }
  if (!works.length && Object.keys(allNames()).length) works.push({ id: '', name: 'Names you gave to game sounds' });
  if (!works.length) go();
  else {
    $('list').replaceChildren(...works.map(({ id, name }) => {
      const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
      s.textContent = name; b.textContent = 'Save to a file'; b.setAttribute('aria-label', `Save to a file: ${name}`); b.onclick = () => save(id); li.append(s, b); return li;
    }));
    $('kept').hidden = false;
  }
} catch { go(); }
