// Every Encykleokadia film: opened from its own picture, it must load, move, pause under a finger and start again.
// Usage: node tests/films.ts   (needs a build in dist/)
import { readFileSync } from 'node:fs';
import { launch, openApp, serve } from './lib.ts';

const media = JSON.parse(readFileSync(new URL('../src/content/encyk/media.json', import.meta.url), 'utf8')) as Record<string, { n: number; f?: number }>;
const films = Object.keys(media).filter(i => media[i].f), fails: string[] = []; let checks = 0; const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4299), b = await launch(); let can = true, played = 0;
// Three small windows share the films, so the test stays under a minute.
await Promise.all([0, 1, 2].map(async part => {
  const { ctx, p, errs } = await openApp(b, url, 1180, 820, { touch: true });
  if (!await p.evaluate(() => document.createElement('video').canPlayType('video/mp4; codecs="avc1.64001f"'))) { can = false; await ctx.close(); return; }
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => true; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  const click = async (sel: string) => { await p.waitForFunction(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && (e.contains(at) || at.contains(e)); }, '#encyk ' + sel, { timeout: 3000 }).catch(() => null); const q = await p.locator('#encyk ' + sel).first().boundingBox({ timeout: 5000 }).catch(() => null); if (!q) { ok(false, 'nothing to tap: ' + sel); return; } await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(450); };
  const video = () => p.evaluate(() => { const e = document.querySelector<HTMLVideoElement>('#encyk video'); return e && { t: e.currentTime, w: e.videoWidth, d: e.duration, paused: e.paused, silent: e.muted, err: e.error?.message || '' }; });
  for (const id of films.filter((_, i) => i % 3 === part)) {
    await p.evaluate(`__app.go('encyk')`); await p.waitForTimeout(900); await click('.ek-t'); await click('.ekcard[data-topic="watch"]');
    for (let i = 0; i < 4 && !await p.locator(`#encyk .ekcard[data-item="${id}"]`).count(); i++) await click('.ekpager');
    await click(`.ekcard[data-item="${id}"]`); await click('.ekwatch');
    const moves = await p.waitForFunction(() => { const e = document.querySelector<HTMLVideoElement>('#encyk video'); return e && e.currentTime > 0.4; }, null, { timeout: 6000 }).then(() => true, () => false), s = await video();
    ok(moves && s && s.w >= 320 && s.d > 4 && s.d < 17 && s.silent, `${id}: does not play as it should (${JSON.stringify(s)})`); if (!s) continue; if (moves) played++;
    await click('.ekphoto'); ok((await video())!.paused, id + ': a tap pauses'); await click('.ekphoto'); ok(!(await video())!.paused, id + ': another tap goes on');
  }
  ok(!errs.length, 'errors: ' + errs.join(' | ')); await ctx.close();
})).catch(e => fails.push('stopped: ' + String(e).slice(0, 300)));
await b.close(); server.close();
if (!can) { console.log('SKIP films: this browser cannot play this kind of film, so nothing was tested'); process.exit(2); }
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ${fails.join('\n  ')}` : `PASS films: ${checks} checks, ${played} of ${films.length} films played`); process.exit(fails.length ? 1 : 0);