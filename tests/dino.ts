// Dinosaurs: digging, building, waking, feeding, the valley, the eggs and "Where is...?", with real pointer input.
// Usage: node tests/dino.ts     (needs a build that contains its pictures; DIST=<folder> to test another build)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { DINOS } from '../src/content/dino-words.ts';

const all = DINOS.map(d => d.id), fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4197), b = await launch();
const until = (p: Page, js: string, ms = 12000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const T = (p: Page) => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.dino.test||{}))`) as Promise<any>;
const saved = (p: Page) => p.evaluate(`JSON.parse(localStorage.leokadia)`) as Promise<any>;
/** Off the screen, under the header, too small for her, or two buttons on top of each other. */
const note = async (p: Page, tag: string, sels: string[]) => {
  checks++; fails.push(...await p.evaluate(({ sels, tag }) => {
    const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100, seen: [string, DOMRect][] = [];
    for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
      const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue;
      if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)} in ${innerWidth}x${innerHeight}`);
      if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
      for (const [t, q] of seen) if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 4 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 4) out.push(`${tag}: ${s} overlaps ${t}`);
      seen.push([s, r]);
    }
    return out;
  }, { sels, tag }));
};
const box = (p: Page, sel: string) => p.evaluate(s => { const r = document.querySelector('.stage.on ' + s)!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);

/** Plays from dinosaur number `from` up to `to`; the ones before it are already awake. */
async function play(w: number, h: number, from: number, to: number) {
  const ids = all.slice(0, to), shots = true;
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`, shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `dino-${w}-${n}.png`) }) : null;
  await p.evaluate(TAP_JS);
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 90)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  ok(await p.evaluate(`!!document.querySelector('.t-dino')`), at + ': dinosaurs are on Home');
  await p.evaluate(ids => { const A = (window as any).__app; A.S.dino.woken = ids; A.save(); }, all.slice(0, from));
  await p.evaluate(`__app.go('dino')`); if (!await until(p, `__app.ACTS.dino.test?.game==='valley'`)) { fails.push(at + ' never opened'); return; }
  for (let i = from; i < ids.length; i++) {
    const id = ids[i], tag = `${at} ${id}`, d = DINOS.find(x => x.id === id)!;
    await p.waitForTimeout(550); await note(p, tag + ' valley', ['.dnspot', '.dntool']); if (!i || i === 4) await shot('valley-' + i);
    await p.evaluate(`__tap('[data-dino="${id}"]')`); if (!await until(p, `__app.ACTS.dino.test.game==='dig'`)) { fails.push(tag + ': digging never opened'); break; }
    await p.waitForTimeout(500); await note(p, tag + ' dig', ['.dnpit', '.dntray', '.dntool']); if (!i || i === 3 || i === 6) await shot('dig-' + i);
    const n = (await T(p)).of, r = await box(p, '.dnsand');
    if (i === 1 || i === 3) {      // small taps only: a child who does not rub must get there too
      for (let y = 0.08; y < 1 && (await T(p)).game === 'dig'; y += 0.13) for (let x = 0.05; x < 1; x += Math.min(0.12, 9 * Math.min(w, h) / 100 / r.w)) await p.mouse.click(r.x + r.w * x, r.y + r.h * y);
    } else {
      await p.mouse.move(r.x + r.w * 0.12, r.y + r.h * 0.12); await p.mouse.down();      // the corners are round: not from there
      const gap = 12 * Math.min(w, h) / 100, rows = Math.ceil(r.h / gap);      // level sweeps, closer together than her brush is wide
      for (let k = 0; k < rows && (await T(p)).game === 'dig'; k++) { const y = r.y + (k + 0.5) * r.h / rows; await p.mouse.move(r.x + r.w * (k % 2 ? 0.96 : 0.04), y); await p.mouse.move(r.x + r.w * (k % 2 ? 0.04 : 0.96), y, { steps: 10 }); if (k === 1 && (!i || i === 6)) await shot('digging-' + i); }
      await p.mouse.up();
    }
    if (!await until(p, `__app.ACTS.dino.test.game==='build'`)) { fails.push(`${tag}: bones not all found (${JSON.stringify(await T(p))})`); break; }
    await p.waitForTimeout(550); await note(p, tag + ' build', ['.dnframe', '.dnpiece', '.dntool']); if (!i || i === 3 || i === 6) await shot('build-' + i);
    const bare = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.dnpiece .dnbit')].filter(e => {      // a piece with no bone on it
      const im = e.querySelector('img')!, a = e.getBoundingClientRect(), q = im.getBoundingClientRect(), k = im.naturalWidth / q.width, c = document.createElement('canvas'); c.width = 40; c.height = 40; const g = c.getContext('2d')!;
      g.drawImage(im, (a.left - q.left) * k, (a.top - q.top) * k, a.width * k, a.height * k, 0, 0, 40, 40); const px = g.getImageData(0, 0, 40, 40).data; let on = 0; for (let j = 3; j < px.length; j += 4) if (px[j] > 60) on++; return on < 80;
    }).length); ok(!bare, `${tag}: ${bare} empty pieces`);
    for (let k = 0; k < n; k++) {
      const q = await box(p, `[data-piece="${k}"]`), cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      if (k === 0) { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy + Math.min(q.h * 0.6, h - cy - 4), { steps: 5 }); await p.mouse.up(); ok((await T(p)).done === 0, tag + ': a bone dropped the wrong way floats back'); await p.waitForTimeout(150); }
      if (k % 2) await p.mouse.click(cx, cy); else { const s = await box(p, `.dnslot:nth-of-type(${k + 1})`); await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(s.x + s.w / 2, s.y + s.h / 2, { steps: 6 }); await p.mouse.up(); }
      await p.waitForTimeout(120);
    }
    if (!await until(p, `__app.ACTS.dino.test.game==='meet'&&__app.ACTS.dino.test.hungry`)) { fails.push(`${tag}: never woke (${JSON.stringify(await T(p))})`); break; }
    await p.waitForTimeout(500); await note(p, tag + ' meet', ['.dnbig', '.dnfood', '.dntool']); await shot('meet-' + id);
    const foods = await p.evaluate(`[...document.querySelectorAll('.dnfood')].map(e=>e.dataset.food)`) as string[];
    ok(foods.includes(d.eats) && foods.length === (i >= 3 ? 3 : 2) && !(foods.includes('fish') && foods.includes('meat')), `${tag}: food offered ${foods}`);
    const no = await box(p, `.dnfood:not([data-food="${d.eats}"])`); await p.mouse.click(no.x + no.w / 2, no.y + no.h / 2); await p.waitForTimeout(250);
    ok(!((await saved(p)).dino?.woken || []).includes(id), tag + ': the wrong food changes nothing');
    const yes = await box(p, `[data-food="${d.eats}"]`); await p.mouse.click(yes.x + yes.w / 2, yes.y + yes.h / 2);
    ok(await until(p, `(JSON.parse(localStorage.leokadia).dino.woken||[]).includes('${id}')`), tag + ': saved');
    if (i === 3 || i === 7) ok(await until(p, `__app.current!=='dino'`), tag + ': the surprise egg opens'); await p.waitForTimeout(1600); if (await p.evaluate(`__app.current`) !== 'dino') await p.evaluate(`__app.go('dino')`);
    if (!await until(p, `__app.ACTS.dino.test.game==='valley'&&document.querySelector('[data-dino="${id}"].up')`)) { fails.push(tag + ': not back in the valley'); break; }
  }
  const s = await saved(p); ok(s.dino.woken.length === ids.length, `${at}: woke ${s.dino.woken.length} of ${ids.length}`);
  ok(s.eggs.waiting === (from < 4 && ids.length >= 4 ? 1 : 0) + (ids.length === 8 ? 1 : 0), `${at}: eggs ${s.eggs.waiting}`);
  await p.waitForTimeout(550); await shot('valley-end');
  ok(await p.evaluate(`!!document.querySelector('.dntool.ask')`) === ids.length >= 3, at + ': the question button comes with the third dinosaur');
  if (ids.length >= 3) {
    // One game with every answer right, one with mistakes.
    for (const wrong of [false, true]) {
      await p.waitForTimeout(500); await p.evaluate(`__tap('.dntool.ask')`); if (!await until(p, `__app.ACTS.dino.test.game==='ask'`)) { fails.push(at + ': the question never opened'); break; }
      for (let r = 0; r < 4; r++) {
        if (!await until(p, `__app.ACTS.dino.test.round===${r}&&!__app.ACTS.dino.locked`)) { fails.push(`${at}: round ${r + 1} never came`); break; }
        await p.waitForTimeout(480); const t = await T(p); await note(p, `${at} question ${t.choices}`, ['.dnpick', '.dntool']); if (r === 0 || r === 3) await shot(`ask-${wrong ? 'b' : 'a'}${r}`);
        if (wrong) { await p.evaluate(`__tap('.dnpick:not([data-pick="${t.want}"])')`); await p.waitForTimeout(500); ok((await T(p)).round === r && (await T(p)).game === 'ask', at + ': a wrong answer waits'); }
        await p.evaluate(`__tap('[data-pick="${t.want}"]')`); await p.waitForTimeout(300);
      }
      ok(await until(p, `__app.ACTS.dino.test.game==='valley'`), at + ': back to the valley after four'); const lv = (await saved(p)).dino.level; ok(wrong ? lv === 1 : lv === 2, `${at}: level ${lv} after ${wrong ? 'mistakes' : 'four right'}`);
    }
    // Saying hello again to one that is awake; the button takes her back.
    await p.waitForTimeout(500); await p.evaluate(`__tap('[data-dino="${ids[0]}"]')`); ok(await until(p, `__app.ACTS.dino.test.game==='meet'`), at + ': a woken dinosaur can be visited'); await p.waitForTimeout(500);
    await p.evaluate(`__tap('.dntool.back')`); ok(await until(p, `__app.ACTS.dino.test.game==='valley'`), at + ': the button goes back to the valley');
    await p.waitForTimeout(1500); ok((await T(p)).game === 'valley', at + ': the visit does not come back by itself');
  }
  // Turning the screen while digging keeps the hole.
  if (ids.length < 8) {
    await p.waitForTimeout(500); await p.evaluate(`__tap('.dnspot.next')`); await until(p, `__app.ACTS.dino.test.game==='dig'`); await p.waitForTimeout(480);
    const r = await box(p, '.dnsand'), see = () => p.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('.dnsand')!; return c.getContext('2d')!.getImageData(Math.round(c.width / 2), Math.round(c.height * 0.45), 1, 1).data[3]; });
    await p.mouse.click(r.x + r.w / 2, r.y + r.h * 0.45); await p.waitForTimeout(200); const hole = await see(); await (await ctx.newCDPSession(p)).send('Emulation.setDeviceMetricsOverride', { width: h, height: w, deviceScaleFactor: 1, mobile: false }); await p.waitForTimeout(500);
    ok(hole === 0 && await see() === 0, at + ': the hole is still there after turning the screen'); await note(p, at + ' turned', ['.dnpit', '.dntray', '.dntool']); await shot('turned');
  }
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(!await p.evaluate(() => !!document.querySelector('.dino')), at + ': the valley is let go when she leaves');
  await p.evaluate(`__app.walk&&__app.walk(3)`); await p.waitForTimeout(550); await shot('home');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x))); await ctx.close();
}
const jobs = [[1180, 820, 0, 4], [1180, 820, 4, 8], [820, 1180, 0, 4], [820, 1180, 4, 7], [844, 390, 2, 4], [390, 844, 1, 3]] as [number, number, number, number][], queue = [...jobs];
// All six share one browser; most of the time is spent waiting for animations.
await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { for (let j = queue.shift(); j; j = queue.shift()) await play(...j).catch(e => fails.push(`${j}: ${String(e).slice(0, 400)}`)); }));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS dino: ${checks} checks`);
