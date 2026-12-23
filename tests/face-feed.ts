// My face and Feeding time: every part of the face can be reached by a finger, answers in its own way and settles again;
// every guest gets its food, is glad in its own way, and shakes its head at the wrong one.
// Usage: node tests/face-feed.ts   (needs a build in dist/)
import { join } from 'node:path';
import { SHOTS, launch, openApp, serve } from './lib.ts';

const fails: string[] = []; let checks = 0; const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4311), b = await launch();
await Promise.all([[1180, 820], [820, 1180], [844, 390], [375, 667]].map(async ([w, h]) => {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`;
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 900)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  await p.evaluate(`__app.go('body')`); await p.waitForTimeout(900);
  if (w === 1180) await p.screenshot({ path: join(SHOTS, 'face-happy.png') });
  const vm = Math.min(w, h) / 100, look = () => p.evaluate(() => document.querySelector<HTMLElement>('#body .mirror img.on')?.dataset.look);
  ok(await p.evaluate(() => { const m = document.querySelector('#body .mirror')!.getBoundingClientRect(), bar = document.querySelector('#body .bar')!.getBoundingClientRect(); return m.top >= bar.bottom - 2 && m.bottom <= innerHeight && m.left >= 0 && m.right <= innerWidth; }), at + ': the mirror is on the screen');
  for (const part of ['hair', 'ears', 'eyes', 'nose', 'mouth']) {
    const spots = await p.evaluate(id => [...document.querySelectorAll(`#body [data-part=${id}] i`)].map(i => { const r = i.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, w: r.width, h: r.height, hit: (document.elementFromPoint(x, y)?.parentElement as HTMLElement | null)?.dataset.part }; }), part);
    for (const s of spots) { ok(s.hit === part, `${at} ${part}: another part lies over it (${s.hit})`); ok(Math.min(s.w, s.h) >= 8.5 * vm, `${at} ${part}: too small (${Math.round(s.w)}x${Math.round(s.h)})`); }
    await p.evaluate(id => { const a = (window as any).__app.ACTS.body; a.locked = false; a.target = { id: id === 'nose' ? 'hair' : 'nose' }; a.misses = 0; }, part);     // a wrong part must be funny too
    await p.mouse.click(spots[0].x, spots[0].y); await p.waitForTimeout(part === 'nose' ? 800 : 160); ok(await look() !== 'happy', `${at} ${part}: she does not answer`);
    if (w === 1180) await p.screenshot({ path: join(SHOTS, `face-${part}.png`) });
    await p.waitForTimeout(1900); ok(await look() === 'happy', `${at} ${part}: she does not settle again`);
  }
  await p.evaluate(`__app.go('food')`); await p.waitForTimeout(700); const met = new Set<string>();
  for (let i = 0; i < 26 && met.size < (w === 1180 ? 5 : 2); i++) {
    const who = await p.evaluate(`__app.ACTS.food.target.id`) as string, right = await p.evaluate(`__app.ACTS.food.target.food`), press = async (sel: string) => { const q = (await p.locator(sel).first().boundingBox())!; await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); };
    if (!i) { await press(`#food .food:not([aria-label="${right}"])`); await p.waitForTimeout(150); ok(await p.locator('#food .diner.noway').count() === 1, `${at} ${who}: does not shake its head`); await p.waitForTimeout(700); }
    await press(`#food .food[aria-label="${right}"]`); const glad = await p.waitForSelector(`#food .diner.glad-${who}`, { timeout: 4000 }).then(() => true, () => false); ok(glad, `${at} ${who}: is not glad`);
    if (w === 1180 && !met.has(who)) { await p.waitForTimeout(170); await p.screenshot({ path: join(SHOTS, `feed-${who}.png`) }); }
    met.add(who); await p.waitForFunction(o => (window as any).__app.ACTS.food.target.id !== o, who, { timeout: 7000 }).catch(() => fails.push(`${at}: stuck after ${who}`)); await p.waitForTimeout(500);
  }
  fails.push(...errs.map(e => `${at}: ${e}`)); await ctx.close();
})).catch(e => fails.push('stopped: ' + String(e).slice(0, 300)));
await b.close(); server.close();
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ${fails.slice(0, 30).join('\n  ')}` : `PASS face and feeding: ${checks} checks`); process.exit(fails.length ? 1 : 0);
