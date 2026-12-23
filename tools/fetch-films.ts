// Fetches the films listed in art/picks/encyk-films.txt at 720p (or the nearest smaller size Commons has made).
//   node tools/fetch-films.ts <folder that holds f1, f2 … with candidates.json> <folder for the films>
// Then: python tools/encyk_films.py <films folder> sheet   lays out frames from the whole of every film, to be looked at,
//   and python tools/encyk_films.py <films folder> make    cuts the chosen part into public/encyk/<id>.mp4 (silent).
// Each line of the list:  id | number | start second | how many seconds [| folder]      start and length may be left out until it has been watched.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allowed, type Found } from './commons.ts';

const [, , from, out] = process.argv; mkdirSync(out, { recursive: true });
const headers = { 'User-Agent': 'PictureEncyclopediaBuilder/1.0 (offline educational app)' }, pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const file = join(out, 'credits.json'), credits: Record<string, object> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
for (const line of readFileSync(new URL('../art/picks/encyk-films.txt', import.meta.url), 'utf8').split(/\r?\n/)) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [id, n, , , where = 'f1'] = line.split('|').map(s => s.trim()), f: Found | undefined = JSON.parse(readFileSync(join(from, where, 'candidates.json'), 'utf8'))[id]?.[Number(n) - 1];
  if (!f || !allowed(f.licence)) { console.log(`${id} ${n}: not usable`); continue; }
  const to = join(out, `${id}--${n}.webm`), base = f.url.split('?')[0], name = base.split('/').pop()!, made = (h: number) => `${base.replace('/commons/', '/commons/transcoded/')}/${name}.${h}p.vp9.webm`;
  if (!existsSync(to)) {
    let ok = false;
    for (const url of [...[720, 480, 360].filter(h => h < f.height).map(made), ...(f.bytes < 60e6 ? [base] : [])]) {
      for (let i = 1; i < 5 && !ok; i++) {
        const r = await fetch(url, { headers }).catch(() => null);
        if (r?.ok) { writeFileSync(to, Buffer.from(await r.arrayBuffer())); ok = true; }
        else if (r && r.status !== 429 && r.status < 500) break;
        else await pause(Math.max((Number(r?.headers.get('retry-after')) || 0) * 1000, 8000 * i));
      }
      if (ok) break;
    }
    console.log(id, n, ok ? 'fetched' : 'COULD NOT BE FETCHED'); await pause(1500); if (!ok) continue;
  }
  credits[`${id}--${n}`] = { title: f.title.replace(/^File:/, '').replace(/\.\w+$/, ''), author: f.author || 'Unknown', licence: f.licence, licenceUrl: f.licenceUrl, page: f.page };
  writeFileSync(file, JSON.stringify(credits, null, 1));
}
