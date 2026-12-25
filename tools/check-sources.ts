// Checks that every fact in Encykleokadia names a real source article, and saves the articles' text for reading against.
//   node tools/check-sources.ts <folder for the texts>
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { EUROPE } from '../src/content/encyk/europe.ts';
import { WORLD } from '../src/content/encyk/world.ts';
import { WORLD2 } from '../src/content/encyk/world2.ts';
import { TOPICS } from '../src/content/encyk/topics.ts';

const out = process.argv[2]; mkdirSync(out, { recursive: true });
const headers = { 'User-Agent': 'PictureEncyclopediaBuilder/1.0 (offline educational app)' }, pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const entries = [...[...EUROPE, ...WORLD, ...WORLD2].flatMap(l => [...l.places, ...l.animals, ...l.food, ...l.music, ...l.fun, ...l.kids].map(e => [`${l.id}-${e[0]}`, e] as const)), ...TOPICS.flatMap(t => t.items.map(e => [`${t.id}-${e[0]}`, e] as const))];
const titles = [...new Set(entries.map(([, e]) => e[1]))], file = join(out, 'articles.json');
const have: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, missing: string[] = [];
for (const t of titles) {
  if (have[t]) continue;
  for (let i = 1; i < 7; i++) {
    const r = await fetch('https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', titles: t, redirects: '1', prop: 'extracts', explaintext: '1' }), { headers }).catch(() => null), text = r?.ok ? await r.text() : '';
    if (!text.startsWith('{"batch') && !text.startsWith('{"query')) { await pause(Math.max(6000 * i, (Number(r?.headers.get('retry-after')) || 0) * 1000)); continue; }
    const p = JSON.parse(text).query.pages[0]; if (p.missing || !p.extract) missing.push(t); else have[t] = p.extract; break;
  }
  writeFileSync(file, JSON.stringify(have)); await pause(900);
}
console.log(`${entries.length} entries, ${titles.length} source articles, ${Object.keys(have).length} read`); if (missing.length) console.log('No such article: ' + missing.join(' | '));
