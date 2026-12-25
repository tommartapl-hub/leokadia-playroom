// PWA checks: manifest and icons are valid; the service worker precaches everything; the app then starts and plays
// with the network switched off (every voice clip and picture available offline); a new version waits for a grown-up.
// Usage: node tests/pwa-offline.ts      (needs a build in dist/)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SHOTS, TAP_JS, launch, serve, watchErrors } from './lib.ts';

const fails: string[] = [];
const ok = (cond: unknown, what: string) => { if (!cond) fails.push(what); else console.log('  ok', what); };

// 1. Manifest
const dist = process.env.DIST || join(ROOT, 'dist');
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
  setTimeout(() => fail(new Error('service worker did not activate in 240 s')), 240000);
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
// 3b. The big sections: not saved with the app, no broken pictures without internet; a grown-up saves one and then it opens offline.
ok(!/"url":"(find|encyk)\/[^"]+\.(webp|mp4|svg|m4a)"/.test(sw), 'the big sections are not fetched with the app');
const kept = () => p.evaluate(async () => (await (await caches.open('leokadia-packs')).keys()).length);
await p.evaluate(() => { document.getElementById('sheet')!.hidden = true; (window as any).__app.go('findscene'); }); await p.waitForTimeout(1500);
ok(await p.evaluate(() => (window as any).__app.current === 'findmap'), 'a scene that is not saved goes back to the scenes');
for (let i = errs.length - 1; i >= 0; i--) if (/net::ERR_FAILED/.test(errs[i])) errs.splice(i, 1);      // the unsaved scene just asked for above, with the network off
await ctx.setOffline(false); await p.waitForTimeout(4500); await p.evaluate(() => (window as any).__app.openSheet());
const row = p.locator('#packList [data-pack=find]'); await row.waitFor({ timeout: 8000 });
ok(/not saved|of .* saved/.test(await row.locator('small').innerText()), 'the scenes say they are not saved yet: ' + await row.locator('small').innerText());
await row.locator('button').click(); await p.waitForFunction(() => /Saved on this device/.test(document.querySelector('[data-pack=find] small')!.textContent!), null, { timeout: 60000 });
const list = JSON.parse(readFileSync(join(dist, 'packs.json'), 'utf8')); ok(await kept() >= list.find.length, `all ${list.find.length} scene files are kept`);
await row.scrollIntoViewIfNeeded(); await p.screenshot({ path: join(SHOTS, 'packs.png') });
// A new version changed one file and dropped another: both are thrown away at the next start, and the changed one is fetched again.
await p.evaluate(async path => { const m = JSON.parse(localStorage.getItem('leokadia-packs-v1')!); m.prints[path] = 'older'; m.prints['find/gone.webp'] = 'x'; localStorage.setItem('leokadia-packs-v1', JSON.stringify(m)); const c = await caches.open('leokadia-packs'); await c.put(new URL(path, location.href).href, new Response('old')); await c.put(new URL('find/gone.webp', location.href).href, new Response('old')); }, list.find[0][0]);
await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready')); await p.waitForTimeout(7000);
ok(await p.evaluate(async ([path, bytes]) => { const c = await caches.open('leokadia-packs'), r = await c.match(new URL(path as string, location.href).href); return !!r && (await r.arrayBuffer()).byteLength === bytes && !await c.match(new URL('find/gone.webp', location.href).href); }, list.find[0] as [string, number]), 'after an update the changed file is fetched again and the dropped one is gone');
await ctx.setOffline(true); await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 30000 });
await p.evaluate(() => { (window as any).__app.hooks.skipIntro = true; }); await p.evaluate(TAP_JS); await p.evaluate(() => (window as any).__tap('#goBtn')); await p.waitForFunction(() => (window as any).__app.current === 'home', null, { timeout: 20000 });
await p.evaluate(() => (window as any).__app.go('findscene')); await p.waitForTimeout(2500);
ok(await p.evaluate(() => (window as any).__app.current === 'findscene' && !!document.querySelector('#findscene .fl-world img')), 'the saved scene opens with the network off');
await ctx.setOffline(false); await p.evaluate(() => (window as any).__app.openSheet()); await p.locator('#photoCredits summary').click(); await p.waitForTimeout(800);
const files = readdirSync(join(dist, 'encyk')).filter(f => /-\d+\.webp$|\.mp4$|\.m4a$/.test(f)).length, credited = await p.locator('#photoCreditList li').count();
ok(credited === files, `every photograph, film and sound is credited: ${credited} of ${files}`);
await row.waitFor({ timeout: 9000 }).catch(() => fails.push('the list of sections is missing after a restart'));
await row.locator('button').click(); await row.locator('button').click(); await p.waitForFunction(() => /not saved/.test(document.querySelector('[data-pack=find] small')!.textContent!), null, { timeout: 8000 }).then(() => ok(true, 'a section can be removed again'), () => ok(false, 'a section can be removed again'));
await ctx.setOffline(false);

// 4. Update flow: a waiting worker must not take over by itself.
const waiting = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!(r && r.waiting); });
ok(!waiting, 'no worker waiting');
ok(/skipWaiting/.test(sw) && !/self\.skipWaiting\(\)\s*[,;]?\s*self\.addEventListener\("activate"/.test(sw), 'new versions wait for "Update now" (no automatic skipWaiting)');

ok(!errs.filter(e => !/net::ERR_INTERNET_DISCONNECTED/.test(e)).length, 'no errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await ctx.close(); await b.close(); await server.close();
console.log(fails.length ? `FAIL\n${fails.join('\n')}` : 'PASS: installable, precached, works offline');
if (fails.length) process.exit(1);
