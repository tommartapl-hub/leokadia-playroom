// PWA checks: manifest and icons are valid; the service worker precaches everything; the app then starts and plays
// with the network switched off (every voice clip and picture available offline); a new version waits for a grown-up.
// Usage: node tests/pwa-offline.ts      (needs a build in dist/)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SHOTS, TAP_JS, launch, serve, watchErrors } from './lib.ts';

const fails: string[] = [];
const ok = (cond: unknown, what: string) => { if (!cond) fails.push(what); else console.log('  ok', what); };

// 1. Manifest
const dist = join(ROOT, 'dist');
const m = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'));
ok(m.name === "Leokadia's Playroom", 'manifest name');
ok(m.display === 'fullscreen' && m.orientation === 'any', 'manifest display fullscreen, any orientation');
ok(m.theme_color && m.background_color, 'manifest theme and background colours');
for (const [size, purpose] of [['192x192', 'any'], ['512x512', 'any'], ['192x192', 'maskable'], ['512x512', 'maskable']]) {
  const ic = m.icons.find((i: any) => i.sizes === size && i.purpose === purpose);
  ok(ic && statSync(join(dist, ic.src)).size > 1000, `icon ${size} ${purpose} present`);
}
const html = readFileSync(join(dist, 'index.html'), 'utf8');
ok(/rel="manifest"/.test(html), 'index.html links the manifest');
ok(!/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'no external URLs in index.html (no links out, nothing fetched from elsewhere)');

// 2. Precache list covers every clip and asset
const sw = readFileSync(join(dist, 'sw.js'), 'utf8');
const clips = (['en', 'pl'] as const).flatMap(l => readdirSync(join(dist, 'audio', 'piper', l)).map(f => `audio/piper/${l}/${f}`));
const missing = clips.filter(c => !sw.includes(`"${c}"`));
ok(!missing.length, `service worker precaches all ${clips.length} voice clips` + (missing.length ? ` (missing ${missing.slice(0, 3)})` : ''));
const assets = readdirSync(join(dist, 'assets')).filter(f => !f.endsWith('.map') && !f.endsWith('.woff'));
ok(assets.every(a => sw.includes(`assets/${a}`)), `service worker precaches all ${assets.length} built assets`);

// 3. Install, go offline, play
const { url, server } = await serve(4176);
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'allow' });
const p = await ctx.newPage(); const errs = watchErrors(p);
await p.goto(url);
// (waitForFunction treats a returned promise as truthy, so wait inside the page instead.)
await p.evaluate(() => new Promise<void>(async (done, fail) => {
  setTimeout(() => fail(new Error('service worker did not activate in 120 s')), 120000);
  const r = await navigator.serviceWorker.ready;
  const w = r.active!; if (w.state === 'activated') return done();
  w.addEventListener('statechange', () => { if (w.state === 'activated') done(); });
}));
const cached = await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).length; return n; });
ok(cached >= clips.length + assets.length, `precache filled (${cached} entries)`);
await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000, polling: 250 });
ok(true, 'service worker controls the page');

await ctx.setOffline(true);
await p.reload();
await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 30000 });
await p.evaluate(() => { (window as any).__app.hooks.skipIntro = true; });
ok(true, 'app starts with the network off');
await p.evaluate(TAP_JS);
await p.waitForFunction(() => /Voices ready/.test(document.getElementById('loadNote')!.textContent || ''), null, { timeout: 30000 }).catch(() => {});
ok(/Voices ready/.test(await p.textContent('#loadNote') || ''), 'voices load offline');
const fetched = await p.evaluate(async () => {
  const bad: string[] = [];
  for (const l of ['pl', 'en']) for (const k of ['hello', 'n17', 'where_owl', 'pop_yellow', 'countto20', 'fam_me']) {
    try { const r = await fetch(`audio/piper/${l}/${k}.mp3`); if (!r.ok || (await r.arrayBuffer()).byteLength < 500) bad.push(`${l}:${k}`); } catch { bad.push(`${l}:${k}`); }
  }
  return bad;
});
ok(!fetched.length, 'sample voice clips play from the offline cache' + (fetched.length ? ` (failed ${fetched})` : ''));
await p.evaluate(() => (window as any).__tap('#goBtn'));
await p.waitForFunction(() => (window as any).__app.current === 'home', null, { timeout: 20000 });
await p.evaluate(() => (window as any).__app.go('animals'));
await p.waitForTimeout(1500);
ok(await p.evaluate(() => (window as any).__app.current === 'animals' && document.querySelectorAll('#animals .card img').length > 0), 'an activity opens offline with its pictures');
const brokenImgs = await p.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.src).length);
ok(!brokenImgs, 'no broken pictures offline');
await p.screenshot({ path: join(SHOTS, 'offline-animals.png') });
await p.evaluate(() => { (window as any).__app.openSheet(); });
await p.waitForTimeout(500);
ok(/Ready to play offline/.test(await p.textContent('#appState') || ''), 'grown-ups’ corner says it is ready offline');
ok(await p.evaluate(() => document.getElementById('updateBanner')!.hidden), 'no update banner when there is no update');
await ctx.setOffline(false);

// 4. Update flow: a waiting worker must not take over by itself.
const waiting = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.waiting); });
ok(!waiting, 'no worker waiting');
ok(/skipWaiting/.test(sw) && !/self\.skipWaiting\(\)\s*[,;]?\s*self\.addEventListener\("activate"/.test(sw), 'new versions wait for "Update now" (no automatic skipWaiting)');

ok(!errs.filter(e => !/net::ERR_INTERNET_DISCONNECTED/.test(e)).length, 'no errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await ctx.close(); await b.close(); await server.close();
console.log(fails.length ? `FAIL\n${fails.join('\n')}` : 'PASS: installable, precached, works offline');
if (fails.length) process.exit(1);
