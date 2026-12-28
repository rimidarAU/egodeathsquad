// WAV and ZIP writers. Both return lists of parts for a Blob.
// root: the key that plays the sound at its own speed. Samplers read it, and the loop, from the smpl chunk.
export function writeWAV(channels, rate, loop, root) {
  rate = Math.max(1, Math.round(rate));
  const n = channels[0].length, c = channels.length, bytes = n * c * 2, extra = loop ? 68 : root === undefined ? 0 : 44;
  const h = new DataView(new ArrayBuffer(44)), pcm = new Int16Array(n * c);
  channels.forEach((d, k) => { for (let i = 0; i < n; i++) pcm[i * c + k] = d[i]; });
  const tag = (v, o, s) => { for (let i = 0; i < 4; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  tag(h, 0, 'RIFF'); h.setUint32(4, 36 + bytes + extra, true); tag(h, 8, 'WAVE'); tag(h, 12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true);
  h.setUint16(22, c, true); h.setUint32(24, rate, true); h.setUint32(28, rate * c * 2, true); h.setUint16(32, c * 2, true); h.setUint16(34, 16, true); tag(h, 36, 'data'); h.setUint32(40, bytes, true);
  if (!extra) return [h, pcm];
  const s = new DataView(new ArrayBuffer(extra)); tag(s, 0, 'smpl'); s.setUint32(4, extra - 8, true); s.setUint32(16, Math.round(1e9 / rate), true); s.setUint32(20, root ?? 60, true);
  if (!loop) return [h, pcm, s];
  s.setUint32(36, 1, true); s.setUint32(52, loop[0], true); s.setUint32(56, loop[1] - 1, true);
  return [h, pcm, s];
}

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; });
// files: [{ name, parts: [typed array or DataView] }]
export function writeZIP(files) {
  const out = [], dir = []; let at = 0, size = 0;
  for (const { name, parts } of files) {
    let c = -1, length = 0;
    for (const p of parts) { const u = new Uint8Array(p.buffer, p.byteOffset, p.byteLength); length += u.length; for (let i = 0; i < u.length; i++) c = c >>> 8 ^ TABLE[(c ^ u[i]) & 255]; }
    const n = new TextEncoder().encode(name), h = new DataView(new ArrayBuffer(30)), d = new DataView(new ArrayBuffer(46));
    h.setUint32(0, 0x04034b50, true); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint32(42, at, true);
    for (const [v, o] of [[h, 4], [d, 6]]) {
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, ~c >>> 0, true);
      v.setUint32(o + 14, length, true); v.setUint32(o + 18, length, true); v.setUint16(o + 22, n.length, true);
    }
    out.push(h, n, ...parts); dir.push(d, n); at += 30 + n.length + length; size += 46 + n.length;
  }
  if (at + size > 4e9 || files.length > 65535) throw new RangeError('too big for one zip');
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  return [...out, ...dir, e];
}
