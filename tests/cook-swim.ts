// Cooking and swimming: every dish cooked and every pool game played, with real pointer input, in the built app.
// Usage: node tests/cook-swim.ts [cook|swim]     (needs a build in dist/ that contains their pictures)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { RECIPES } from '../src/content/cook-words.ts';
import { SWIM_GAMES } from '../src/content/swim-words.ts';

const only = process.argv[2];
const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4187);
const b = await launch();
const errsOf = (e: string[]) => e.filter(x => !/Failed to load resource.*404/.test(x));
const open = async (w: number, h: number, id: string) => {
  const o = await openApp(b, url, w, h, { touch: true }); await o.p.evaluate(TAP_JS);
  await o.p.evaluate(() => { const w = window as any, A = w.__app; w.__said = []; A.hooks.say = async (k: string[]) => { w.__said.push([k].flat().join('+')); await new Promise(r => setTimeout(r, 120)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => { w.__cheers = (w.__cheers || 0) + 1; return true; }; });
  await o.p.evaluate(`__app.go('${id}')`); await o.p.waitForTimeout(800); return o;
};
const T = (p: Page, id: string) => p.evaluate(`(()=>{const t=__app.ACTS.${id}.test||{};return JSON.parse(JSON.stringify(t))})()`) as Promise<any>;
const until = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
/** Off the screen, or under the header. */
const outside = (p: Page, sels: string[]) => p.evaluate(list => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom;
  for (const s of list) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).opacity === '0') continue;
    if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] in ${innerWidth}x${innerHeight}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < Math.min(innerWidth, innerHeight) * 0.089) out.push(`${s} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  return out;
}, sels);
const note = async (p: Page, tag: string, sels: string[]) => { checks++; fails.push(...(await outside(p, sels)).map(x => `${tag}: ${x}`)); };

async function dishes(w: number, h: number, ids: string[], shots: boolean) {
  const { ctx, p, errs } = await open(w, h, 'cook'), shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `cook-${w}-${n}.png`) }) : null;
  await note(p, 'menu', ['.dish']); await shot('menu');
  let eggs = 0;
  for (const [k, id] of ids.entries()) {
    const tag = `${w}x${h} ${id}`, r = RECIPES.find(x => x.id === id)!; if (k === 2) await p.evaluate(`__app.S.cook.total=6`);   // two things that don't belong
    await p.evaluate(`__tap('[data-dish="${id}"]')`); if (!await until(p, `__app.ACTS.cook.test.recipe==='${id}'`)) { fails.push(tag + ' did not start'); break; }
    let n = 0;
    for (const st of r.steps) {
      if (!await until(p, `['add','stir','roll','hot'].includes(__app.ACTS.cook.test.step)&&__app.ACTS.cook.test.step==='${st.do}'`)) { fails.push(`${tag}: step ${st.do} never came (${JSON.stringify(await T(p, 'cook'))})`); return; }
      if (st.do === 'add') {
        await p.waitForTimeout(500); await note(p, `${tag} add`, ['.kfood', '.kpot', '.kcard']); await shot(`${id}-${n}-add`);
        for (const [food, count] of st.items) for (let c = 0; c < count; c++) {
          await until(p, `__app.ACTS.cook.test.want==='${food}'`);
          if (c === 0 && k === 2) { const before = (await T(p, 'cook')).left; await p.evaluate(`__tap([...document.querySelectorAll('.kfood')].find(e=>e.dataset.food!=='${food}'&&!e.disabled))`); ok((await T(p, 'cook')).left === before, `${tag}: a wrong food is not taken`); }
          const f = (await p.locator(`.kfood[data-food="${food}"]`).boundingBox())!, pot = (await p.locator('.kpot').boundingBox())!;
          if (c % 2) await p.evaluate(`__tap('.kfood[data-food="${food}"]')`);
          else { await p.mouse.move(f.x + f.width / 2, f.y + f.height / 2); await p.mouse.down(); await p.mouse.move(pot.x + pot.width / 2, pot.y + pot.height / 2, { steps: 5 }); await p.mouse.up(); }
          await p.waitForTimeout(230);
        }
        await shot(`${id}-${n}-added`);
      } else if (st.do === 'hot') { await p.waitForTimeout(150); await note(p, `${tag} hot`, ['.kbabcia']); await shot(`${id}-${n}-hot`); await p.evaluate(`__tap('.kbabcia')`); }
      else {
        const q = (await p.locator('.kpot').boundingBox())!, x = q.x + q.width / 2, y = q.y + q.height / 2; await p.mouse.move(x, y); await p.mouse.down();
        for (let i = 0; i < 70; i++) { await p.mouse.move(x + Math.cos(i / 3) * q.width * 0.35, y + Math.sin(i / 3) * q.height * 0.3); if (i === 25) await shot(`${id}-${n}-${st.do}`); } await p.mouse.up();
        for (let i = 0; i < 14 && (await T(p, 'cook')).step === st.do; i++) { await p.mouse.click(x, y); await p.waitForTimeout(40); }
      }
      n++; await p.waitForTimeout(420);
    }
    if (!await until(p, `__app.ACTS.cook.test.step==='eat'`)) { fails.push(`${tag}: never reached the table (${JSON.stringify(await T(p, 'cook'))})`); break; }
    await note(p, `${tag} eat`, ['.kdone']); await shot(`${id}-eat`);
    const d = (await p.locator('.kdone').boundingBox())!;
    for (let i = 0; i < 5; i++) { await p.mouse.click(d.x + d.width * [0.3, 0.7, 0.5, 0.25, 0.8][i], d.y + d.height * [0.4, 0.5, 0.7, 0.7, 0.3][i]); await p.waitForTimeout(220); if (i === 2) await shot(`${id}-bites`); }
    eggs++; await p.waitForTimeout(900);
    const s = await p.evaluate(`JSON.parse(localStorage.getItem('leokadia'))`) as any;
    ok(s.cook.made.includes(id) && s.eggs.waiting === eggs, `${tag}: saved, with one egg each time (${JSON.stringify([s.cook, s.eggs])})`);
    if (await p.evaluate(`__app.current`) !== 'cook') await p.evaluate(`__app.go('cook')`);
    if (!await until(p, `__app.ACTS.cook.test.step==='menu'`)) { fails.push(tag + ': no menu afterwards'); break; } await p.waitForTimeout(500);
  }
  fails.push(...errsOf(errs)); await ctx.close();
}

async function pool(w: number, h: number, shots: boolean) {
  const { ctx, p, errs } = await open(w, h, 'swim'), shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `swim-${w}-${n}.png`) }) : null;
  await note(p, 'pool menu', ['.poolcard']); await shot('menu');
  const vm = Math.min(w, h) / 100, cx = w / 2, cy = h * 0.6;
  for (const g of SWIM_GAMES) {
    const tag = `${w}x${h} ${g.id}`; await p.evaluate(`__tap('.poolcard[data-game="${g.id}"]')`);
    if (!await until(p, `__app.ACTS.swim.test.game==='${g.id}'&&__app.ACTS.swim.test.ready`)) { fails.push(tag + ' did not start'); break; } await p.waitForTimeout(500);
    await shot(g.id); await note(p, tag, g.id === 'ring' ? ['.swleo', '.swring'] : ['.swleo']);
    const over = async () => (await T(p, 'swim')).game !== g.id;
    if (g.id === 'jump') for (let i = 0; i < 8 && !await over(); i++) { await p.mouse.click(cx, cy); await p.waitForTimeout(260); if (i === 4) await shot('jump-air'); }
    if (g.id === 'kick') for (let i = 0; i < 60 && !await over(); i++) { await p.mouse.click(cx, cy); await p.waitForTimeout(150); if (i === 6) await shot('kick-mid'); }
    if (g.id === 'bubbles') { await p.mouse.click(cx, cy); await p.waitForTimeout(250); ok((await T(p, 'swim')).done === 0, `${tag}: a quick tap is only a tiny bubble`); for (let i = 0; i < 3; i++) { await p.mouse.down(); await p.waitForTimeout(700); if (i === 1) await shot('bubbles-big'); await p.mouse.up(); await p.waitForTimeout(250); } }
    if (g.id === 'star') { await p.mouse.move(cx, cy); await p.mouse.down(); await p.waitForTimeout(1300); await p.mouse.up(); const held = (await T(p, 'swim')).done; await p.waitForTimeout(700); ok((await T(p, 'swim')).done === held && held === 1, `${tag}: letting go only pauses (${held})`); await p.mouse.down(); await p.waitForTimeout(2300); await p.mouse.up(); }
    if (g.id === 'ring') for (let i = 0; i < 2; i++) { await until(p, `__app.ACTS.swim.test.ready&&__app.ACTS.swim.test.done===${i}`); await p.waitForTimeout(500); const want = (await T(p, 'swim')).want; await p.evaluate(`__tap([...document.querySelectorAll('.swring')].find(e=>e.dataset.ring!=='${want}'))`); await p.waitForTimeout(400); ok((await T(p, 'swim')).done === i, `${tag}: a wrong ring stays`); await p.evaluate(`__tap('.swring[data-ring="${want}"]')`); await p.waitForTimeout(300); }
    if (!await until(p, `['award','menu'].includes(__app.ACTS.swim.test.game)`)) { fails.push(`${tag}: never finished (${JSON.stringify(await T(p, 'swim'))})`); break; }
    await p.waitForTimeout(400); await shot(g.id + '-badge'); await p.waitForTimeout(900);
    ok(await p.evaluate(`JSON.parse(localStorage.getItem('leokadia')).swim['${g.id}']`) === 1, `${tag}: the badge is saved`);
    if (await p.evaluate(`__app.current`) !== 'swim') await p.evaluate(`__app.go('swim')`);
    await until(p, `__app.ACTS.swim.test.game==='menu'`); await p.waitForTimeout(500);
  }
  await p.evaluate(`__tap('.poolcard[data-game="kick"]')`); await p.waitForTimeout(900); await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900);
  ok(await p.evaluate(`__app.current`) === 'home' && !await p.evaluate(() => !!document.querySelector('.pool')), 'she can leave in the middle, and the pool is let go');
  fails.push(...errsOf(errs)); await ctx.close(); void vm;
}
const all = RECIPES.map(r => r.id), jobs: Promise<void>[] = [];
if (only !== 'swim') jobs.push(dishes(1180, 820, all.slice(0, 4), true), dishes(820, 1180, all.slice(4), true), dishes(844, 390, ['sandwich', 'pizza'], false));
if (only !== 'cook') jobs.push(pool(1180, 820, true), pool(820, 1180, true), pool(390, 844, false));
const r = await Promise.allSettled(jobs); for (const x of r) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 400));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS cooking and swimming: ${checks} checks`);
