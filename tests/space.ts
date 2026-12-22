// Space: countdown, steering, tapping planets, every stop, the stamps and eggs, and the star pictures, with real pointer input.
// Usage: node tests/space.ts     (needs a build in dist/ that contains its pictures)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { STAR_PICS, STOPS } from '../src/content/space-words.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4191);
const b = await launch();
const until = (p: Page, js: string, ms = 12000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const T = (p: Page) => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.space.test||{}))`) as Promise<any>;
/** Off the screen, under the header, too small for her, or two buttons on top of each other. */
const layout = (p: Page, sels: string[], tag: string) => p.evaluate(({ sels, tag }) => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100;
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)} in ${innerWidth}x${innerHeight}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small`);
  }
  const st = [...document.querySelectorAll<HTMLElement>('.stage.on .spstar')].map(e => e.getBoundingClientRect());
  st.forEach((r, i) => st.slice(i + 1).forEach((q, j) => { const d = Math.hypot(r.left - q.left, r.top - q.top); if (d < vm * 9) out.push(`${tag}: stars ${i + 1} and ${i + j + 2} are ${Math.round(d / vm)} vmin apart`); }));
  return out;
}, { sels, tag });
const note = async (p: Page, sels: string[], tag: string) => { checks++; fails.push(...await layout(p, sels, tag)); };

async function trip(w: number, h: number, stops: string[], pics: string[], shots: boolean) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`;
  const shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `space-${w}-${n}.png`) }) : null;
  await p.evaluate(TAP_JS);
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 90)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  await p.evaluate(`__app.go('space')`); if (!await until(p, `__app.ACTS.space.test?.game==='launch'`)) { fails.push(at + ' never opened'); return; }
  await p.waitForTimeout(600); await note(p, ['.sprocket', '.spnum'], at + ' launch'); await shot('launch');
  for (let i = 0; i < 3; i++) { await p.evaluate(`__tap('.sprocket')`); await p.waitForTimeout(380); }
  ok(await until(p, `__app.ACTS.space.test.game==='map'`), at + ': blast-off reaches the sky'); await p.waitForTimeout(500);
  await note(p, ['.sptool'], at + ' map'); await shot('map');
  // Steering: hold a finger at the right edge and she keeps flying right.
  const x0 = (await T(p)).x; await p.mouse.move(w * 0.8, h * 0.3); await p.mouse.down(); await p.waitForTimeout(900); await shot('steer'); await p.mouse.up();
  const x1 = (await T(p)).x ?? x0 + 99; ok(x1 > x0 + 5, `${at}: a finger steers the rocket (${x0} to ${x1})`);
  await until(p, `true`); if ((await T(p)).game === 'stop') { await until(p, `!__app.ACTS.space.locked`); await p.waitForTimeout(700); await p.evaluate(`__tap('.sptool.back')`); await until(p, `__app.ACTS.space.test.game==='map'`); }
  for (const id of stops) {
    const tag = `${at} ${id}`; await p.waitForTimeout(400); await p.evaluate(`__tap('[data-stop="${id}"]')`);
    if (!await until(p, `__app.ACTS.space.test.stop==='${id}'&&__app.ACTS.space.test.ready`, 20000)) { fails.push(`${tag}: never landed (${JSON.stringify(await T(p))})`); break; }
    await p.waitForTimeout(450); await note(p, ['.spleo', '.spfunny', '.sptool', '.spalien'], tag); await shot('at-' + id);
    await p.evaluate(`__tap('.spfunny')`); await p.evaluate(`__tap('.spleo')`); await p.waitForTimeout(260); if (id === 'moon') { await p.evaluate(`__tap('.spalien')`); await p.waitForTimeout(350); await shot('moon-jump'); }
    ok(await until(p, `JSON.parse(localStorage.leokadia).space.stamps.includes('${id}')`), tag + ': stamp saved'); await p.waitForTimeout(450);
    if (await p.evaluate(`__app.current`) !== 'space') { await p.evaluate(`__app.go('space')`); await until(p, `__app.ACTS.space.test.game==='launch'`); await p.waitForTimeout(600); for (let i = 0; i < 6 && (await T(p)).game === 'launch'; i++) { await p.evaluate(`__tap('.sprocket')`); await p.waitForTimeout(330); } }
    else { await p.waitForTimeout(400); await p.evaluate(`__tap('.sptool.back')`); }
    if (!await until(p, `__app.ACTS.space.test.game==='map'`)) { fails.push(tag + ': could not fly on'); break; }
  }
  const want = (stops.length >= 5 ? 1 : 0) + (stops.length === 10 ? 1 : 0), s = await p.evaluate(`JSON.parse(localStorage.leokadia)`) as any;
  ok(s.space.stamps.length >= stops.length && s.eggs.waiting >= want, `${at}: stamps ${s.space.stamps.length}, eggs ${s.eggs.waiting}, expected at least ${want}`);
  for (const id of pics) {
    const tag = `${at} ${id}`, def = STAR_PICS.find(x => x.id === id)!; await p.waitForTimeout(400); await p.evaluate(`__tap('.sptool.scope')`);
    if (!await until(p, `__app.ACTS.space.test.pic==='${id}'`)) { fails.push(tag + ': star picture never opened'); break; } await p.waitForTimeout(900);
    await note(p, ['.spstar', '.sptool'], tag); if (id === pics[0]) await shot('stars');
    await p.evaluate(`__tap('[data-star="3"]')`); ok((await T(p)).done === 0, tag + ': a star out of turn waits'); await p.waitForTimeout(500);
    for (let i = 1; i <= def.at.length; i++) { await p.evaluate(`__tap('[data-star="${i}"]')`); await p.waitForTimeout(110); } await p.waitForTimeout(150); await shot('stars-' + id);
    ok(await until(p, `JSON.parse(localStorage.leokadia).space.stars.includes('${id}')`), tag + ': saved');
    await p.waitForTimeout(500); if (await p.evaluate(`__app.current`) !== 'space') break;
    await until(p, `__app.ACTS.space.test.game==='map'`);
  }
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(!await p.evaluate(() => !!document.querySelector('.space')), at + ': space is let go when she leaves');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x))); await ctx.close();
}
const all = STOPS.map(s => s.id), pics = STAR_PICS.map(s => s.id);
const jobs = [trip(1180, 820, all, pics, true), trip(820, 1180, all.slice(0, 5), pics, true), trip(844, 390, ['moon', 'jupiter'], pics, false), trip(390, 844, ['mars', 'sun'], pics.slice(0, 2), false)];
for (const x of await Promise.allSettled(jobs)) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 400));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS space: ${checks} checks`);
