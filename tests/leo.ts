// Leokadia on Home: walks in, stands, blinks, jumps when tapped, and goes along from room to room without getting in the way.
// Usage: node tests/leo.ts     (needs a build in dist/)
import { join } from 'node:path';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';

const fails: string[] = []; let checks = 0; const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4397), b = await launch();
// Which of her pictures can be seen now, and where.
const LOOK = `(sel)=>{const h=document.querySelector(sel);if(!h)return null;const on=[...h.querySelectorAll('img')].filter(i=>{const c=getComputedStyle(i);return c.visibility!=='hidden'&&+c.opacity>0.5}).map(i=>({n:i.src.match(/([a-z]+(?:-\\d)?)-[\\w-]+\\.webp/)?.[1]||i.src,x:i.getBoundingClientRect().left,b:i.getBoundingClientRect().bottom,ok:i.complete&&i.naturalWidth>0}));return on}`;
await Promise.all(([[1180, 820], [820, 1180], [844, 390], [390, 844]] as [number, number][]).map(async ([w, h]) => {
  const at = `${w}x${h}`, { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }); await p.evaluate(TAP_JS);
  const watch = (sel: string, ms: number) => p.evaluate(async ({ sel, ms, LOOK }) => { const look = eval(LOOK), out: any[] = [], t0 = performance.now(); while (performance.now() - t0 < ms) { out.push(look(sel)); await new Promise(r => setTimeout(r, 30)); } return out; }, { sel, ms, LOOK }) as Promise<any[]>;
  const shot = (n: string) => p.screenshot({ path: join(SHOTS, `leo-${at}-${n}.png`) });
  await p.evaluate(`__app.go('stickers')`); await p.waitForTimeout(700); await p.evaluate(`__app.go('home')`); await p.waitForFunction(`document.querySelector('.t-leo.walks')`, null, { timeout: 4000 }).catch(() => {});
  const walk = await watch('.t-leo', 700); await shot('in');
  const steps = new Set(walk.flat().filter(Boolean).map((q: any) => q.n)), xs = walk.filter(q => q?.length).map(q => q[0].x);
  ok(walk.length > 5 && walk.every(q => q?.length === 1), `${at}: exactly one picture of her at a time while she walks in`); ok([...steps].filter(n => /step/.test(n)).length >= 3, `${at}: her legs move (${[...steps]})`); ok(xs.at(-1)! > xs[0] + 10, `${at}: she comes in from the left (${xs[0]?.toFixed(0)} to ${xs.at(-1)?.toFixed(0)})`);
  await p.waitForFunction(`!document.querySelector('.t-leo.walks')`, null, { timeout: 4000 }).catch(() => {}); await p.waitForTimeout(100); await shot('stands');
  const still = await watch('.t-leo', 6000), shut = still.filter(q => q.some((i: any) => i.n === 'blink')).length;
  ok(still.every(q => q.some((i: any) => i.n === 'front') && q.every((i: any) => /front|blink/.test(i.n) && i.ok)), `${at}: she stands still afterwards`); ok(shut > 0 && shut < still.length * 0.2, `${at}: she blinks, briefly (${shut} of ${still.length} looks)`);
  await p.evaluate(`__tap('.t-leo')`); await p.waitForTimeout(250); const up = await p.evaluate(`(${LOOK})('.t-leo')`) as any[]; ok(up.length === 1 && up[0].n === 'jumping', `${at}: she jumps when she is tapped (${up.map(q => q.n)})`); await shot('jumps');
  await p.waitForTimeout(1300); ok((await p.evaluate(`(${LOOK})('.t-leo')`) as any[]).some(q => q.n === 'front'), `${at}: and stands again`);
  // Along to the next rooms, and back
  await p.evaluate(`__app.walk(1)`); await p.waitForTimeout(500); const there = await watch('.along', 500); await shot('along');
  ok(there.length > 4 && there.every(q => q?.length === 1) && there.at(-1)[0].x > there[0][0].x, `${at}: she walks along to the next room`);
  ok(await p.evaluate(() => { const r = document.querySelector('.along')!.getBoundingClientRect(); return !document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).some(e => e.closest('.along')); }), `${at}: she never catches a tap`);
  await p.waitForFunction(`!document.querySelector('.along')`, null, { timeout: 5000 }).catch(() => {}); ok(!await p.locator('.along').count(), `${at}: and is gone afterwards`);
  await p.evaluate(`__app.walk(0)`); await p.waitForFunction(`document.querySelector('.t-leo.walks')`, null, { timeout: 2000 }).catch(() => {}); const back = await watch('.t-leo', 400); ok(back.at(-1)?.[0]?.x < back[0]?.[0]?.x, `${at}: coming back, she walks the other way`);
  await p.evaluate(`__tap('.t-leo')`); await p.waitForTimeout(120); ok(((await p.evaluate(`(${LOOK})('.t-leo')`)) as any[]).map(q => q.n).join() === 'jumping', `${at}: a tap works while she walks`);
  for (const r of [1, 2, 3, 2, 1, 0]) { await p.evaluate(`__app.walk(${r})`); await p.waitForTimeout(90); } ok(await p.locator('.along').count() <= 1, `${at}: quick taps on the arrow never leave two of her`);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${at}: nothing can scroll sideways`);
  fails.push(...errs.filter(e => !/404/.test(e))); await ctx.close();
}));
// Device set to reduced motion: she just stands there.
{ const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await ctx.newPage(); await p.goto(url); await p.waitForFunction(`document.body.classList.contains('ready')&&window.__app`); await p.evaluate(`__app.hooks.skipIntro=true;__app.go('home')`); await p.waitForTimeout(700); await p.evaluate(`__app.walk(1)`); await p.waitForTimeout(200);
  ok(await p.evaluate(`!document.querySelector('.along')&&!document.querySelector('.t-leo.walks')`), 'reduced motion: no walking'); await ctx.close(); }
await b.close(); await server.close();
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ${[...new Set(fails)].join('\n  ')}` : `PASS leo: ${checks} checks`); process.exit(fails.length ? 1 : 0);
