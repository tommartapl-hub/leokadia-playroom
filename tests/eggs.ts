// Surprise eggs: earning, opening, the toy shelf, and that an egg or a toy is never lost.
// Usage: node tests/eggs.ts     (needs a build in dist/ that contains the egg and toy pictures)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, VIEWPORTS, launch, openApp, serve } from './lib.ts';
import { TOYS } from '../src/content/egg-words.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4183);
const b = await launch();
const errsOf = (e: string[]) => e.filter(x => !/Failed to load resource.*404/.test(x));   // lines not voiced yet

const open = async (w: number, h: number, eggs: object) => {
  const o = await openApp(b, url, w, h, { touch: true });
  await o.p.evaluate(TAP_JS);
  await o.p.evaluate(e => { const w = window as any, A = w.__app; w.__said = []; A.hooks.say = async (k: string[]) => { w.__said.push(k.join('+')); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; Object.assign(A.S.eggs, e); A.save(); }, eggs);
  return o;
};
const step = (p: Page) => p.evaluate(`__app.ACTS.egg.test?.step`);
const poke = async (p: Page, n: number) => { for (let i = 0; i < n; i++) { await p.evaluate(`__tap('.eggbtn')`); await p.waitForTimeout(200); } };
const saved = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('leokadia')!).eggs) as Promise<{ waiting: number; opened: number; toys: string[] }>;
/** Nothing important off the screen or under the header. */
const inside = (p: Page, sels: string[]) => p.evaluate(list => {
  const out: string[] = [], head = document.querySelector('.stage.on .bar')!.getBoundingClientRect().bottom;
  for (const s of list) for (const e of document.querySelectorAll('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.left < -2 || r.right > innerWidth + 2 || r.top < head - 2 || r.bottom > innerHeight + 2) out.push(`${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)}`);
  }
  return out;
}, sels);
/** Where each jigsaw piece can really be touched: the middle of its visible part. */
const pieceSpots = (p: Page) => p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.toypiece')].map((e, i) => {
  const at = [[50, 25], [22, 75], [78, 75]][i], n = document.querySelector('.toynest')!.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(e).transform);
  const q = new DOMPoint((at[0] / 100 - 0.5) * n.width, (at[1] / 100 - 0.5) * n.height).matrixTransform(m), x = n.left + n.width / 2 + q.x, y = n.top + n.height / 2 + q.y;
  return { x, y, hit: document.elementFromPoint(x, y)?.closest('.toypiece') === e, on: x > 0 && y > 0 && x < innerWidth && y < innerHeight };
}));

async function whole(w: number, h: number, drag: boolean, shots: boolean) {
  const { ctx, p, errs } = await open(w, h, { waiting: 2, opened: 0, toys: [] });
  const tag = `${w}x${h}`, look = async (what: string, sels: string[]) => { const bad = await inside(p, sels); checks++; fails.push(...bad.map(x => `${tag} ${what}: ${x}`)); if (shots) await p.screenshot({ path: join(SHOTS, `egg-${tag}-${what}.png`) }); };
  await p.evaluate(`__app.ACTS.egg.from='football';__app.go('egg')`); await p.waitForTimeout(900);
  ok(await step(p) === 'foil', `${tag} starts wrapped`); await look('1-foil', ['.eggbtn']);
  await poke(p, 2); await look('2-peeling', ['.eggbtn']); await poke(p, 2);
  ok(await step(p) === 'chocolate', `${tag} four peels reach the chocolate`);
  await poke(p, 2); await p.waitForTimeout(500); await look('3-cracked', ['.eggbtn']); await poke(p, 1);
  ok(await step(p) === 'capsule', `${tag} three taps reach the capsule`); await p.waitForTimeout(950); await look('4-capsule', ['.eggbtn']);
  await poke(p, 2); ok(await step(p) === 'build', `${tag} the capsule opens`);
  await p.waitForTimeout(1000); await look('5-pieces', []);
  const spots = await pieceSpots(p);
  ok(spots.length === 3 && spots.every(s => s.on && s.hit), `${tag} all three pieces can be reached: ${JSON.stringify(spots)}`);
  for (const [i, s] of spots.entries()) {
    await p.mouse.move(s.x, s.y); await p.mouse.down(); if (drag) await p.mouse.move(s.x + 30, s.y - 20, { steps: 4 }); await p.mouse.up();
    await p.waitForTimeout(380); if (i === 1) ok((await saved(p)).waiting === 2, `${tag} not taken from the basket before it is finished`);
  }
  await p.waitForTimeout(700); ok(await step(p) === 'done', `${tag} the toy is finished`);
  const s = await saved(p); ok(s.waiting === 1 && s.toys.length === 1 && s.opened === 1, `${tag} the toy is saved and one egg is left: ${JSON.stringify(s)}`);
  await p.waitForTimeout(700); await look('6-toy', ['.toydone', '.eggnav']);
  ok(await p.evaluate(() => document.querySelectorAll('.eggfoot .eggnav').length) === 3, `${tag} shelf, another egg and play again`);
  const small = await p.evaluate(() => [...document.querySelectorAll('.stage.on .eggnav')].filter(e => e.getBoundingClientRect().width < Math.min(innerWidth, innerHeight) * 0.09).length); ok(!small, `${tag} buttons are big enough`);
  await p.evaluate(`__tap('.toshelf')`); await p.waitForFunction(`__app.current==='toys'`, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(700);
  ok(await p.evaluate(`__app.current`) === 'toys', `${tag} the shelf opens`); await look('7-shelf', ['.toyslot', '.toyshelf', '.pager', '.eggwait']);
  ok(await p.evaluate(() => document.querySelectorAll('.toyslot.got').length) === 1, `${tag} the new toy is on the page shown`);
  await p.evaluate(`__tap('.toyslot.got')`); await p.waitForTimeout(80); ok(/^eg_t_/.test(await p.evaluate(`window.__said.at(-1)`) as string), `${tag} the toy says its name`);
  fails.push(...errsOf(errs)); await ctx.close();
}

async function neverLost() {
  const { ctx, p, errs } = await open(1180, 820, { waiting: 1, opened: 3, toys: ['cow'] });
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(500);
  ok(await p.evaluate(() => { const c = document.querySelector<HTMLElement>('.roomthing.t-toys'); return !!c && c.getBoundingClientRect().width > 0; }), 'Home shows the toy shelf once she has an egg');
  await p.evaluate(`__app.go('egg')`); await p.waitForTimeout(700); await poke(p, 5);
  await p.evaluate(`__app.go('pause')`); await p.waitForTimeout(500);                       // break time in the middle of an egg
  ok((await saved(p)).waiting === 1, 'an egg interrupted by break time is still waiting');
  // A palm and three fingers do nothing to the egg.
  await p.evaluate(`__app.go('egg')`); await p.waitForTimeout(700);
  await p.evaluate(`__tap('.eggbtn',{size:400})`); await p.waitForTimeout(250);
  ok(await p.evaluate(() => document.querySelectorAll('.foil:not(.off)').length) === 4, 'a palm does nothing');
  // A long swipe scrubs the foil off.
  const r = (await p.locator('.eggbtn').boundingBox())!;
  await p.mouse.move(r.x + 5, r.y + 40); await p.mouse.down(); for (let i = 1; i <= 24; i++) { await p.mouse.move(r.x + 5 + (i % 8) * 45, r.y + 40 + i * 12); await p.waitForTimeout(30); } await p.mouse.up();
  ok(await p.evaluate(() => document.querySelectorAll('.foil:not(.off)').length) < 3, 'a swipe peels the foil');
  // All 24 toys: always a new one until the set is complete.
  await p.evaluate(ids => { const A = (window as any).__app; A.S.eggs = { waiting: 3, opened: 23, toys: ids.slice(1) }; }, TOYS.map(t => t.id));
  await p.evaluate(`__app.go('egg')`); await p.waitForTimeout(500);
  ok(await p.evaluate(`__app.ACTS.egg.test.toy.id`) === TOYS[0].id, 'the last missing toy is the one inside');
  await p.evaluate(ids => { (window as any).__app.S.eggs = { waiting: 0, opened: 24, toys: ids }; }, TOYS.map(t => t.id));
  await p.evaluate(`__app.go('egg')`); await p.waitForTimeout(900); ok(await p.evaluate(`__app.current`) === 'home', 'no egg waiting: back to Home');
  await p.evaluate(`__app.go('toys')`); await p.waitForTimeout(500);
  for (let i = 0; i < 4; i++) { ok(await p.evaluate(() => [...document.querySelectorAll<HTMLImageElement>('.toyslot.got img')].filter(x => x.naturalWidth > 0).length) === 6, `full shelf, page ${i + 1}: six painted toys`); await p.screenshot({ path: join(SHOTS, `toys-${i + 1}.png`) }); await p.evaluate(`__tap('[data-p="1"]')`); await p.waitForTimeout(450); }
  fails.push(...errsOf(errs)); await ctx.close();
}
async function oldDevice() {
  // A tablet that has never heard of eggs keeps everything it had.
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'block' }), p = await ctx.newPage();
  await p.addInitScript(() => { if (!localStorage.getItem('leokadia')) localStorage.setItem('leokadia', JSON.stringify({ stickers: 17, max: '15', football: { level: 3, goals: 12, cups: 2 }, v: 2 })); });
  await p.goto(url); await p.waitForFunction(() => (window as any).__app);
  const s = await p.evaluate(() => { const A = (window as any).__app; A.save(); return JSON.parse(localStorage.getItem('leokadia')!); });
  ok(s.stickers === 17 && s.max === '15' && s.football.goals === 12 && s.eggs.waiting === 0, 'stickers, settings and goals survive the update');
  await ctx.close();
}
const sizes = async (v: [number, number][]) => { for (const [w, h] of v) await whole(w, h, w % 4 === 0, w === 915 || w === 1080); };
await Promise.all([whole(1180, 820, true, true), neverLost(), oldDevice(), sizes(VIEWPORTS.slice(0, 3)), sizes(VIEWPORTS.slice(3, 6)), sizes([...VIEWPORTS.slice(6), [820, 1180]])]);
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS eggs: ${checks} checks`);
