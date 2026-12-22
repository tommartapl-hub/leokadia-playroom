// One-off: turn the old single audio.json pack (Piper clips, base64 MP3) into one file per clip,
// so the service worker can precache them and the app can load only what a screen needs.
// Usage: node scripts/split-audio.ts <path-to-old-audio.json>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const src = process.argv[2];
if (!src) { console.error('usage: node scripts/split-audio.ts <audio.json>'); process.exit(1); }
const pack: Record<string, string> = JSON.parse(readFileSync(src, 'utf8'));
const out = join(import.meta.dirname, '..', 'public', 'audio');
let n = 0, bytes = 0;
for (const [id, b64] of Object.entries(pack)) {
  const [lang, key] = id.split(':');
  if (!/^[a-z]{2}$/.test(lang) || !/^[a-z0-9_]+$/.test(key)) throw new Error('bad id ' + id);
  mkdirSync(join(out, lang), { recursive: true });
  const buf = Buffer.from(b64, 'base64');
  writeFileSync(join(out, lang, key + '.mp3'), buf);
  n++; bytes += buf.length;
}
console.log(`${n} clips, ${Math.round(bytes / 1024)} KB`);
