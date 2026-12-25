// Checks that every line in content.ts has a clip for both languages, that the clip was made from the
// same words (voice manifest), and that every picture code used exists. Exits non-zero on any problem.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as C from '../src/content/content.ts';
import { ABC, BUILDS } from '../src/content/abc-words.ts';

const root = join(import.meta.dirname, '..');
const manifest: Record<string, string> = JSON.parse(readFileSync(join(root, 'voice', 'manifest-piper.json'), 'utf8'));
const clips = C.allClips();
const problems: string[] = [], waiting: string[] = [];
for (const [key, [en, pl]] of Object.entries(clips)) {
  for (const [lang, text] of [['en', en], ['pl', pl]] as const) {
    const id = `${lang}:${key}`;
    // Every line needs a recording: the family's own (public/audio/<voice>/<language>), or the older backup voice.
    const family = existsSync(join(root, 'public', 'audio', lang === 'pl' ? 'marta-pl' : 'tom-en', lang, key + '.m4a')), backup = existsSync(join(root, 'public', 'audio', 'piper', lang, key + '.mp3'));
    if (!family && !manifest[id]) { problems.push(`no clip ${id}`); continue; }
    if (!backup) { waiting.push(id); continue; }
    else if (manifest[id] !== text) problems.push(`clip ${id} was made from "${manifest[id]}", content says "${text}"`);
  }
}
const art = new Set(readdirSync(join(root, 'src', 'art', 'fluent')).map(f => f.replace('.webp', '')));
// Picture codes written straight into the code (img('1f3e0'), art: '1f425', data-art="…") must exist too.
const codeFiles = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? codeFiles(join(dir, d.name)) : /\.ts$/.test(d.name) ? [join(dir, d.name)] : []);
for (const f of [...codeFiles(join(root, 'src')), join(root, 'index.html')]) {
  for (const m of readFileSync(f, 'utf8').matchAll(/(?:img\(|art\(|art: |data-art=)['"]([0-9a-f]{4,5})['"]/g)) if (!art.has(m[1])) problems.push(`missing picture ${m[1]} (${f.slice(root.length + 1)})`);
}
// Painted pictures are named 'folder/name'. A stand-in (never in git) counts here, but is reported.
const standIns: string[] = [];
const has = (code: string) => {
  if (!code.includes('/')) return art.has(code);
  if (existsSync(join(root, 'src', 'art', 'painted', code + '.webp'))) return true;
  if (existsSync(join(root, 'src', 'art', 'preview', code + '.webp'))) { standIns.push(code); return true; }
  return false;
};
const used = [...C.STICKERS, ...C.BIGSMALL, ...C.CRITTERS.map(c => c[1]), ...C.ANIMALS.map(a => a.art), ...C.VEHICLES.map(v => v.art),
  ...C.FEED.flatMap(f => [f.art, f.foodArt]), ...ABC.en.map(l => l.pic), ...ABC.pl.map(l => l.pic), ...BUILDS.map(b => b.pic)];
for (const code of used) if (!has(code)) problems.push(`missing picture ${code}`);
const extra = Object.keys(manifest).filter(id => !clips[id.split(':')[1]]);
console.log(`${Object.keys(clips).length} lines × 2 languages; ${extra.length} unused clips in manifest`);
if (waiting.length) console.log(`${waiting.length} lines have the family recording and no older backup voice (fine)`);
if (standIns.length) console.log(`${standIns.length} pictures are still stand-ins: do not publish yet`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('content OK');
