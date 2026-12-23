// Finds reusable photos, sounds and films on Wikimedia Commons for Encykleokadia, with their licence and author.
//   node tools/commons.ts find <wanted.txt> <out folder> [photo|sound|film]
// Each line of wanted.txt:  id | words to search for [| words for a second search]
// It saves small previews (photos and films) and candidates.json. Nothing goes into the app from here: the chosen
// files are fetched by tools/fetch-media.ts, after each one has been looked at.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [, , , list, out, kind = 'photo'] = process.argv;
const API = 'https://commons.wikimedia.org/w/api.php', headers = { 'User-Agent': 'PictureEncyclopediaBuilder/1.0 (offline educational app)' };
const TYPE: Record<string, string> = { photo: 'filetype:bitmap', sound: 'filetype:audio', film: 'filetype:video' };
/** Only licences that allow reuse and changes: public domain, CC0, CC BY and CC BY-SA. */
export const allowed = (name: string) => /^(public domain|pd\b|cc0|cc[ -]by([ -]sa)?[ -]\d)/i.test(name.trim()) && !/\b(nc|nd)\b/i.test(name);
const plain = (html = '') => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));

/** One request at a time, never hurried. When the site asks for a pause it gets it: a refusal is never read as "nothing found". */
let last = 0;
async function get(url: string, tries = 5): Promise<Response> {
  const api = url.includes('/w/api.php'), gap = api ? 6000 : 700;
  for (let i = 1; ; i++) {
    let busy = false;
    await pause(Math.max(0, last + gap - Date.now())); last = Date.now();
    const r = await fetch(url, { headers }).catch(() => null);
    if (r?.ok) {
      if (!api) return r;
      const text = await r.text();
      if (text.startsWith('{') && !text.startsWith('{"error"')) return new Response(text);
      busy = text.includes('too-busy');
    }
    if (i >= (busy ? 2 : tries)) throw new Error(`${r?.status ?? 'no answer'} ${url.slice(0, 120)}`);
    const asked = Number(r?.headers.get('retry-after')) || 0;
    console.log(`  waiting (${r?.status ?? 'no answer'}, asked for ${asked}s)`);
    await pause(Math.max(asked * 1000 + 2000, 20000 * i));
  }
}
export interface Found { title: string; page: string; url: string; thumb: string; width: number; height: number; seconds?: number; bytes: number; licence: string; licenceUrl: string; author: string; about: string }
const INFO = { action: 'query', format: 'json', formatversion: '2', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '330', iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist|ImageDescription' };
/** The files used in one Wikipedia article: people have already chosen these to show the thing well. */
const article = async (title: string) => read(await (await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ ...INFO, titles: title, redirects: '1', generator: 'images', gimlimit: '60' })}`)).json(), title);
const search = async (words: string, n: number) => read(await (await get(`${API}?${new URLSearchParams({ ...INFO, generator: 'search', gsrnamespace: '6', gsrlimit: String(n), gsrsearch: `${words} ${TYPE[kind]}` })}`)).json(), '');
function read(j: any, near: string): Found[] {
  const words = near.toLowerCase().split(/\W+/).filter(w => w.length > 3), close = (t: string) => words.filter(w => t.toLowerCase().includes(w)).length;
  const KIND: Record<string, RegExp> = { photo: /^image\/(jpeg|webp|tiff)/, sound: /^(audio|application\/ogg)/, film: /^video/ };
  return ((j.query?.pages || []) as any[]).filter(p => p.imageinfo?.[0]).filter(p => KIND[kind].test(p.imageinfo[0].mime)).sort((a, b) => near ? close(b.title) - close(a.title) : a.index - b.index).map(p => {
    const i = p.imageinfo[0], m = i.extmetadata || {};
    return { title: p.title, page: i.descriptionurl, url: i.url, thumb: i.thumburl, width: i.width, height: i.height, seconds: i.duration, bytes: i.size, licence: plain(m.LicenseShortName?.value), licenceUrl: m.LicenseUrl?.value || '', author: plain(m.Artist?.value).slice(0, 120), about: plain(m.ImageDescription?.value).slice(0, 300) };
  }).filter(f => allowed(f.licence));
}

if (process.argv[1]?.endsWith('commons.ts')) await main();

async function main() {
mkdirSync(out, { recursive: true });
const wanted = readFileSync(list, 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).map(l => l.split('|').map(s => s.trim()));
const file = join(out, 'candidates.json'), found: Record<string, Found[]> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const EACH = 8;
wanted.sort((a, b) => Number(!!found[a[0]]) - Number(!!found[b[0]]));      // things never looked for come before thin ones
for (const [id, ...searches] of wanted) {
  if ((found[id]?.length || 0) > 2) continue;
  const all: Found[] = []; let refused = false;
  const fit = () => all.filter(f => kind === 'photo' ? Math.min(f.width, f.height) >= 700 && f.width / f.height > 0.6 && f.width / f.height < 2.4 : (f.seconds || 0) >= 1);
  // Wikipedia articles first: that needs no search. The search machine is asked only when the articles hold too little, and left alone when it says it is too busy.
  const add = (list: Found[]) => { for (const f of list) if (!all.some(a => a.title === f.title)) all.push(f); };
  for (const s of searches) { if (fit().length >= 5) break; add(await article(s).catch(() => { refused = true; return []; })); }
  for (const s of searches) { if (fit().length >= 4) break; add(await search(s, 20).catch(() => { refused = true; return []; })); }
  if (refused && fit().length < 3) { console.log(id, 'NOT SEARCHED: the site asked for a rest'); continue; }     // never written down as 'nothing found'
  found[id] = fit().slice(0, EACH);
  if (kind !== 'sound') for (const [n, f] of found[id].entries()) {
    try { writeFileSync(join(out, `${id}--${n + 1}.jpg`), Buffer.from(await (await get(f.thumb)).arrayBuffer())); } catch (e) { console.log(id, n + 1, 'no preview', String(e).slice(0, 90)); }
  }
  writeFileSync(file, JSON.stringify(found, null, 1));
  console.log(id, found[id].length, kind === 'photo' ? '' : found[id].map(f => `${f.title.slice(5, 60)} ${Math.round(f.seconds || 0)}s`).join(' ; '));
}
}
