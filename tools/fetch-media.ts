// Fetches the photographs chosen for Encykleokadia at a good size, with who made each one and its licence.
//   node tools/fetch-media.ts <folder that holds p1, p2 … with candidates.json> <folder for the originals>
// Then: python tools/encyk_photos.py <originals folder>  makes the app's own copies in public/encyk/ and media.json.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allowed, type Found } from './commons.ts';

const [, , from, out] = process.argv; mkdirSync(out, { recursive: true });
const headers = { 'User-Agent': 'PictureEncyclopediaBuilder/1.0 (offline educational app)' }, pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const lists: Record<string, Record<string, Found[]>> = {}, file = join(out, 'credits.json');
const credits: Record<string, object[]> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
for (const line of readFileSync(new URL('../art/picks/encyk-photos.txt', import.meta.url), 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [id, nums, where = 'p1'] = line.split('|').map(s => s.trim()); lists[where] ||= JSON.parse(readFileSync(join(from, where, 'candidates.json'), 'utf8'));
  const mine: object[] = [];
  for (const [k, n] of nums.split(/\s+/).map(Number).entries()) {
    const f = lists[where][id]?.[n - 1]; if (!f || !allowed(f.licence)) { console.log(`${id} ${n}: not usable`); continue; }
    const to = join(out, `${id}-${k + 1}.jpg`), old = (credits[id]?.[k] as { page?: string } | undefined)?.page;
    if (!existsSync(to) || old !== f.page) {
      // Commons makes this size on request; a picture smaller than that is taken as it is.
      const width = f.width > 1280 ? 1280 : 0, url = width ? f.thumb.replace(/\/\d+px-/, '/1280px-') : f.url;
      for (let i = 1; i < 8; i++) { const r = await fetch(url, { headers }).catch(() => null); if (r?.ok) { writeFileSync(to, Buffer.from(await r.arrayBuffer())); break; } if (i === 7) console.log(`${id} ${n}: ${r?.status}`); await pause(Math.max((Number(r?.headers.get('retry-after')) || 0) * 1000, 5000 * i)); }
      await pause(700);
    }
    mine.push({ title: f.title.replace(/^File:/, '').replace(/\.\w+$/, ''), author: f.author || 'Unknown', licence: f.licence, licenceUrl: f.licenceUrl, page: f.page });
  }
  credits[id] = mine; writeFileSync(file, JSON.stringify(credits, null, 1));
}
console.log(Object.keys(credits).length, 'things have photographs');
