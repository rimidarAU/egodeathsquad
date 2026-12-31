// The page has moved. Goes straight there, unless this browser has workspaces saved at the old address.
import { stored, fetchStored, pack, toFile } from './workspace.js?v=14';

const $ = id => document.getElementById(id), go = () => location.replace('https://soundfont.egodeathsquad.au/');
const safe = s => s.replace(/[^\p{L}\p{N} _()+&%,'-]+/gu, '_').trim() || 'SoundFont';

async function save(id) {
  try {
    const w = await fetchStored(id), names = { ...w.names };
    // Names given to a game's sounds after the workspace was last saved.
    for (const k of new Set(w.slots.flatMap(s => s.sounds.map(o => o.game)))) try { const v = JSON.parse(localStorage.getItem(k)); if (v) names[k] = v; } catch { /* keep the saved names */ }
    const a = document.createElement('a'), url = URL.createObjectURL(new Blob(toFile(pack(w, names)), { type: 'application/zip' }));
    a.href = url; a.download = `${safe(w.name)} workspace.zip`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    $('state').textContent = `Made ${a.download}.`;
  } catch (e) { console.warn(e); $('state').textContent = 'That workspace couldn’t be saved. Reload the page and try again.'; }
}

try {
  const works = [];
  for (const { id, name } of await stored()) {
    const w = await fetchStored(id).catch(() => ({ slots: [0] }));      // still listed if it can't be read
    if (w?.slots.length) works.push({ id, name });
  }
  if (!works.length) go();
  else {
    $('list').replaceChildren(...works.map(({ id, name }) => {
      const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
      s.textContent = name; b.textContent = 'Save to a file'; b.setAttribute('aria-label', `Save to a file: ${name}`); b.onclick = () => save(id); li.append(s, b); return li;
    }));
    $('kept').hidden = false;
  }
} catch { go(); }
