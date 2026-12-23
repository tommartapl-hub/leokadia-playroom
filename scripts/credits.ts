// Writes CREDITS.md: every source and licence. The app itself shows the same list in the grown-ups' corner.
// Usage: node scripts/credits.ts        (run it again whenever photographs, films or sounds change)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

interface Credit { title: string; author: string; licence: string; licenceUrl: string; page: string; changes?: string }
const all = JSON.parse(readFileSync('public/encyk/credits.json', 'utf8')) as Record<string, Credit[]>;
const films = JSON.parse(readFileSync('public/encyk/film-credits.json', 'utf8')) as Record<string, Credit | Credit[]>;
for (const [id, c] of Object.entries(films)) all[id + ' (film)'] = [c].flat();
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/\|/g, '/').trim(), bad: string[] = [];
const rows = Object.entries(all).sort(([a], [b]) => a.localeCompare(b)).flatMap(([id, list]) => list.map(c => {
  if (!c.licence || !c.page || (/BY/.test(c.licence) && !c.author)) bad.push(id);
  return `| ${id} | [${clean(c.title)}](${c.page}) | ${clean(c.author || 'not named')} | ${c.licenceUrl ? `[${c.licence}](${c.licenceUrl})` : c.licence} |`;
}));
const kinds: Record<string, number> = {}; for (const c of Object.values(all).flat()) kinds[c.licence] = (kinds[c.licence] || 0) + 1;
// Every file in the app must have its own credit.
for (const f of readdirSync('public/encyk')) {
  const photo = /^(.+)-(\d+)\.webp$/.exec(f), film = /^(.+)\.mp4$/.exec(f);
  if ((photo && !all[photo[1]]?.[+photo[2] - 1]) || (film && !all[film[1] + ' (film)'])) bad.push(f);
}
writeFileSync('CREDITS.md', `# Credits

Everything in Leokadia's Playroom that somebody else made, with its licence. Made by \`node scripts/credits.ts\`; do not edit by hand.

## The app

- **Paintings**: made for Leokadia with FLUX.2 [klein] 4B by Black Forest Labs (Apache-2.0), then cut out, checked and placed for this app. Cut-outs: BiRefNet (MIT).
- **Main voices**: Marta (Polish) and Tom (English), made from their own recordings with Chatterbox Multilingual (MIT) on the family's own computer.
- **Backup voices**: "Jenny (Dioco)" (attribution licence, dataset by Dioco) and "Gosia" (CC0), Piper voices (MIT) through sherpa-onnx (Apache-2.0).
- **Small symbols**: Fluent Emoji 3D by Microsoft (MIT).
- **Flags**: OpenMoji (CC BY-SA 4.0).
- **Map shapes**: Natural Earth (public domain).
- **Motion**: GSAP by GreenSock/Webflow (standard no-charge licence).
- **Fonts**: Fredoka and Nunito (SIL Open Font License 1.1) through Fontsource.
- **Offline**: Workbox by Google (MIT) through vite-plugin-pwa (MIT).
- **Music, sound effects, stories, puzzles and games**: made for this app.

## Photographs and films in Encykleokadia

Changes made to all of them: cut to fit the screen, made smaller and saved again as WebP (photographs) or MP4 (films). Films were also shortened and their sound was taken off. Pictures under a ShareAlike licence stay under that licence in the changed form used here.

How many of each: ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join('; ')}.

| Where | Title and source | Maker | Licence |
|---|---|---|---|
${rows.join('\n')}
`);
console.log(`${rows.length} credits written`, bad.length ? 'INCOMPLETE: ' + [...new Set(bad)].join(' ') : 'nothing missing', kinds);
if (bad.length) process.exit(1);