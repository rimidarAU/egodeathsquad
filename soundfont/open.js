// Works out what a file is, unzips it if needed, and returns { title, size, system, banks, songs, streams, archives, loose }.
import { readGBA } from './gba.js?v=14';
import { readSDAT, readSTRM, findSDATs } from './nds.js?v=14';

const LOGO = [0x24, 0xff, 0xae, 0x51];

export async function openGame(file, onProgress) {
  let blob = file, name = file.name || 'game';
  let head = await bytes(blob, 0, 0x200);
  if (starts(head, [0x50, 0x4b, 3, 4])) { ({ blob, name } = await unzip(blob)); head = await bytes(blob, 0, 0x200); }
  if (starts(head, [0x37, 0x7a, 0xbc, 0xaf])) throw new Error('That’s a 7z archive, which this page can’t open. Extract it first, then open the .gba or .nds file inside.');
  if (starts(head, [0x52, 0x61, 0x72, 0x21])) throw new Error('That’s a RAR archive, which this page can’t open. Extract it first, then open the .gba or .nds file inside.');
  const base = name.replace(/^.*[\\/]/, '').replace(/\.[^.]*$/, '');
  const ext = (name.match(/\.([^.]+)$/) || [])[1]?.toLowerCase();

  if (LOGO.every((v, i) => head[4 + i] === v) || (ext === 'gba' && head.length > 0xc0)) {
    if (blob.size > 64 << 20) throw new Error('That file is too big to be a GBA game.');
    onProgress(0.5);
    const buf = await blob.arrayBuffer();
    await new Promise(r => setTimeout(r));
    const game = readGBA(buf);
    if (!game.banks.length) throw new Error('No sounds found. This game probably uses its own sound system instead of Nintendo’s standard one.');
    return { title: text(head, 0xa0) || base, size: blob.size, system: 'GBA', ...game };
  }
  const nds = LOGO.every((v, i) => head[0xc0 + i] === v) || ext === 'nds' || ext === 'srl';
  if (nds || starts(head, [0x53, 0x44, 0x41, 0x54])) {
    const found = await findSDATs(blob, onProgress), all = { banks: [], songs: [], streams: [], archives: [] };
    let set = 0, spare = 0;
    for (const f of found) {
      const buf = await blob.slice(f.at, f.at + f.size).arrayBuffer();
      if (f.kind === 'STRM') { const s = readSTRM(buf, 0, buf.byteLength); if (s) all.streams.push({ name: `Recording ${++spare}`, ...s }); continue; }
      let part = null;
      try { part = readSDAT(buf); } catch (e) { if (!(e instanceof RangeError)) throw e; }
      if (!part || !Object.values(part).some(l => l.length)) continue;
      set++;
      for (const k in all) for (const item of part[k]) { if (set > 1) item.name += ` (set ${set})`; all[k].push(item); }
    }
    if (!Object.values(all).some(l => l.length)) throw new Error(found.length ? 'This game has a sound archive, but nothing could be read from it.'
      : 'No sound archive found. This game probably uses its own sound system instead of Nintendo’s standard one.');
    return { title: nds ? text(head, 0) || base : base, size: blob.size, system: 'DS', ...all, loose: false };
  }
  throw new Error('That doesn’t look like a DS or GBA game. Open a .nds, .gba or .sdat file, or a zip that contains one.');
}

const bytes = async (b, a, z) => new Uint8Array(await b.slice(a, z).arrayBuffer());
const starts = (u, sig) => sig.every((v, i) => u[i] === v);
const text = (u, o) => { let s = ''; for (let i = o; i < o + 12 && u[i] >= 32 && u[i] < 127; i++) s += String.fromCharCode(u[i]); return s.trim(); };

// Lists what is in a zip file.
export async function zipList(blob) {
  const tail = await bytes(blob, Math.max(0, blob.size - 65557), blob.size), tv = new DataView(tail.buffer);
  let e = tail.length - 22;
  while (e >= 0 && tv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That zip file is damaged.');
  const n = tv.getUint16(e + 10, true), size = tv.getUint32(e + 12, true), at = tv.getUint32(e + 16, true), list = [];
  const dir = await bytes(blob, at, at + size), dv = new DataView(dir.buffer);
  for (let i = 0, o = 0; i < n && o + 46 <= dir.length; i++) {
    const nl = dv.getUint16(o + 28, true);
    list.push({ name: new TextDecoder().decode(dir.subarray(o + 46, o + 46 + nl)), locked: !!(dv.getUint16(o + 8, true) & 1), method: dv.getUint16(o + 10, true), packed: dv.getUint32(o + 20, true), local: dv.getUint32(o + 42, true) });
    o += 46 + nl + dv.getUint16(o + 30, true) + dv.getUint16(o + 32, true);
  }
  return list;
}
export async function zipRead(blob, { locked, method, packed, local }) {
  if (locked) throw new Error('That zip file has a password. Extract it first.');
  const lh = new DataView((await bytes(blob, local, local + 30)).buffer); if (lh.byteLength < 30) throw new Error('That zip file is damaged.');
  const start = local + 30 + lh.getUint16(26, true) + lh.getUint16(28, true), body = blob.slice(start, start + packed);
  if (method === 0) return body;
  if (method !== 8) throw new Error('That zip file uses a compression method this page can’t open. Extract it first.');
  try { return await new Response(body.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); }
  catch { throw new Error('That zip file couldn’t be unpacked. It may be damaged. Try extracting it first.'); }
}
async function unzip(blob) {
  const e = (await zipList(blob)).find(e => /\.(gba|nds|srl|sdat)$/i.test(e.name) && !e.name.startsWith('__MACOSX'));
  if (!e) throw new Error('That zip file has no .gba or .nds game in it.');
  return { blob: await zipRead(blob, e), name: e.name };
}
