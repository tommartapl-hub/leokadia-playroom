// The small thinking games, My treasures, and the visitors on Home: every level played with real pointer input, on four screens.
// Usage: node tests/think.ts [dice|more|trail|bonds|mix|hide|treasures|home]     (DIST=<folder> to test another build)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, launch, openApp, serve } from './lib.ts';
import { MIXES, SPOTS } from '../src/content/think-words.ts';

const only = process.argv[2], fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); return !!c; };
const { url, server } = await serve(), b = await launch(), VIEWS: [number, number][] = [[1180, 820], [768, 1024], [412, 915], [844, 390]];
const TOP: Record<string, number> = { dice: 4, more: 4, trail: 5, bonds: 4, mix: 3, hide: 4 };

async function game(id: string, w: number, h: number) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${id} ${w}x${h}`, A = `__app.ACTS.${id}`;
  await p.evaluate(() => { const X = (window as any).__app; X.said = []; X.hooks.say = async (k: any) => { X.said.push(...[k].flat()); await new Promise(r => setTimeout(r, 30)); return true; }; X.hooks.preload = async () => {}; X.hooks.celebrate = async () => true; });
  const press = async (sel: string) => { const q = await p.locator(`#${id} ${sel}`).first().boundingBox(); if (!q) { fails.push(`${at}: nothing for ${sel}`); return; } await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(90); };
  const level = () => p.evaluate(`__app.S.think.${id}?.level||1`) as Promise<number>, get = <T,>(js: string) => p.evaluate(`(()=>{const a=${A};return ${js}})()`) as Promise<T>;
  const rightOne = async () => id === 'more' ? `.mrtray[data-n="${await get<number>('a.want')}"]` : id === 'hide' ? `[data-pick="${await get<string>('a.want')}"]` : id === 'mix' ? `[data-pick="${await get<string>('a.made')}"]` : `[data-n="${await get<number>('a.answer')}"]`;
  const wrongOne = async () => id === 'more' ? `.mrtray:not([data-n="${await get<number>('a.want')}"])` : id === 'hide' ? `[data-pick]:not([data-pick="${await get<string>('a.want')}"])` : id === 'mix' ? `[data-pick]:not([data-pick="${await get<string>('a.made')}"])` : `.numbtn:not([data-n="${await get<number>('a.answer')}"])`;
  for (let L = 1; L <= TOP[id]; L++) {
    await p.evaluate(`__app.S.think.${id}={level:${L},run:0};__app.go('home')`); await p.waitForTimeout(150); await p.evaluate(`__app.go('${id}')`); await p.waitForFunction(`document.querySelector('#${id}').classList.contains('on')`); await p.waitForTimeout(750);
    await look(p, id, `${at} level ${L}`); await p.screenshot({ path: join(SHOTS, `think-${id}-${w}-${L}.png`) });
    for (let round = 0; round < 3; round++) {
      const mark = await p.evaluate(`__app.said.length`) as number, score = await get<number>('a.score');
      if (id === 'mix' && await level() === 1) { await press('.mxdrop.left'); ok(await get('a.score') === score, `${at}: one paint is not enough`); await p.waitForTimeout(120); await press('.mxdrop.right'); }
      else {
        if (round === 0 && L === 2) { const was = await level(); await press(await wrongOne()); ok(await get('a.score') === score && !await get('a.locked'), `${at} ${L}: a wrong one does not count, and she can try again`); ok(await level() === was, `${at} ${L}: one mistake does not take her down`); await p.waitForTimeout(500); if (id === 'bonds') ok(await p.locator('.bdtray.look').count(), at + ': the empty places light up'); }
        await truth(p, id, `${at} ${L}`, ok); await press(await rightOne());
      }
      if (!ok(await p.waitForFunction(`${A}.score===${(score + 1) % 5}&&!${A}.locked`, null, { timeout: 6000 }).then(() => true, () => false), `${at} level ${L}: a right one counts`)) break; await p.waitForTimeout(950);
      ok((await p.evaluate(`__app.said.slice(${mark})`) as string[]).every(k => k), at + ': something is said');
    }
    if (L !== 2 && L < TOP[id]) ok(await level() === L + 1, `${at}: three right in a row go up from ${L} (now ${await level()})`);
  }
  await p.evaluate(`__app.S.think.${id}={level:3,run:-1}`); if (id !== 'mix' || await level() > 1) { await p.evaluate(`__app.go('home')`); await p.waitForTimeout(150); await p.evaluate(`__app.go('${id}')`); await p.waitForTimeout(750); await press(await wrongOne()); ok(await level() === 2, `${at}: two rounds with a mistake go down a level`); }
  ok(!errs.length, `${at}: ${errs.join(' | ')}`); await ctx.close();
}
/** The question and its answer really agree, worked out again from what is on the screen. */
async function truth(p: Page, id: string, at: string, ok: (c: unknown, w: string) => unknown) {
  const bad = await p.evaluate(id => {
    const a = (window as any).__app.ACTS[id], all = (s: string) => [...document.querySelectorAll<HTMLElement>(`#${id} ${s}`)], max = +(window as any).__app.S.max;
    if (id === 'dice') { const n = all('.dcdie i.on').length; return n === a.answer ? '' : `${n} dots, answer ${a.answer}`; }
    if (id === 'bonds') { const n = all('.bdcell.empty').length; return n === a.answer ? '' : `${n} empty, answer ${a.answer}`; }
    if (id === 'more') { const n = all('.mrtray').map(t => t.querySelectorAll('.mrgrid img').length), want = a.promptKey === 'mr_less' ? Math.min(...n) : Math.max(...n); return n[0] !== n[1] && want === a.want ? '' : `${n} want ${a.want}`; }
    if (id === 'trail') { const n = all('.nxcard').map(c => c.textContent === '?' ? a.answer : +c.textContent!), d = n[1] - n[0]; return n.every((v, i) => v >= 1 && v <= max && (!i || v - n[i - 1] === d)) && [1, -1, 2].includes(d) ? '' : `trail ${n}`; }
    return '';
  }, id);
  ok(!bad, `${at}: ${bad}`);
}
/** Everything on the screen, below the header, big enough for her, nothing on top of anything else, no page that scrolls. */
async function look(p: Page, id: string, at: string) {
  checks++; fails.push(...await p.evaluate(({ id, at }) => {
    const out: string[] = [], head = document.querySelector(`#${id} .pill`)!.getBoundingClientRect().bottom, bs = [...document.querySelectorAll<HTMLElement>(`#${id} .play button,#${id} .foot button,#${id} .tray`)].map(e => ({ e, r: e.getBoundingClientRect() })), vm = Math.min(innerWidth, innerHeight) / 100;
    if (!bs.length) out.push(at + ': empty');
    for (const { e, r } of bs) { const n = e.className.slice(0, 26); if (r.left < 0 || r.right > innerWidth + 1 || r.top < head - 2 || r.bottom > innerHeight + 1) out.push(`${at}: ${n} off the screen [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]`); if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < 9 * vm) out.push(`${at}: ${n} too small`); }
    for (let i = 0; i < bs.length; i++) for (let j = 0; j < i; j++) { const r = bs[i].r, q = bs[j].r; if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3) out.push(`${at}: ${bs[i].e.className.slice(0, 20)} on ${bs[j].e.className.slice(0, 20)}`); }
    for (const i of document.querySelectorAll<HTMLImageElement>(`#${id} .play img`)) if (!i.complete || !i.naturalWidth) out.push(`${at}: a picture is missing`);
    return [...new Set(out)].slice(0, 5);
  }, { id, at }));
}
async function treasures(w: number, h: number) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `treasures ${w}x${h}`; await p.evaluate(() => { const X = (window as any).__app; X.hooks.say = async () => true; X.hooks.preload = async () => {}; });
  const open = async () => { await p.evaluate(`__app.go('home')`); await p.waitForTimeout(150); await p.evaluate(`__app.go('treasures')`); await p.waitForTimeout(900); }, card = (g: string) => p.evaluate(g => { const c = document.querySelector(`[data-chest="${g}"]`)!; return { stars: c.querySelectorAll('.got').length, text: c.querySelector('.trcount')!.textContent, crown: !!c.querySelector('.crown') }; }, g);
  await open(); ok(await p.locator('.trcard').count() === 12, at + ': twelve collections'); await look(p, 'treasures', at); ok((await card('gems')).stars === 0, at + ': nothing yet, no stars'); await p.screenshot({ path: join(SHOTS, `think-treasures-${w}-new.png`) });
  await p.evaluate(`{const S=__app.S;S.gems.found=['amber','ruby'];S.kind=['hello','please','thanks','sorry','share','turn'];S.dino.woken=['tricer','trex','stego','giraffa','ankylo','para','spino','raptor'];S.swim={kick:3,dive:2};__app.save()}`); await open();
  const g = await card('gems'), k = await card('kind'), d = await card('dino'); ok(g.stars === 1 && g.text === '2 / 12', at + ': two gems ' + JSON.stringify(g)); ok(k.stars === 2, at + ': half the flowers'); ok(d.stars === 3 && d.crown && d.text === '8 / 8', at + ': all the dinosaurs wear a crown ' + JSON.stringify(d)); await look(p, 'treasures', at + ' some'); await p.screenshot({ path: join(SHOTS, `think-treasures-${w}-some.png`) });
  const q = (await p.locator('[data-chest="dino"]').boundingBox())!; await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); ok(await p.waitForFunction(`__app.current==='dino'`, null, { timeout: 5000 }).then(() => true, () => false), at + ': a tap opens the game'); ok(!errs.length, `${at}: ${errs.join(' | ')}`); await ctx.close();
}
async function home(w: number, h: number) {
  for (const [time, night] of [['2026-12-25T11:00:00', false], ['2026-12-25T19:30:00', true]] as const) {
    const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `home ${w}x${h} ${night ? 'evening' : 'day'}`;
    await p.clock.setFixedTime(new Date(time)); await p.evaluate(() => { const X = (window as any).__app; X.hooks.say = async () => true; X.hooks.preload = async () => {}; X.times.first = 900; X.times.between = 900; X.S.limit = '0'; }); await p.evaluate(`__app.go('home')`); await p.waitForTimeout(500);
    ok(await p.locator('.t-treasures').count() === 1, at + ': the medal hangs in the sitting room');
    for (const [i, r] of [[1, 'cosy'], [3, 'garden'], [4, 'beach']] as const) {
      await p.evaluate(`__app.walk(${i})`); await p.waitForTimeout(700); ok(await p.locator(`.r-${r}.eve`).count() === (night && r !== 'cosy' ? 1 : 0), `${at} ${r}: ${night ? 'evening' : 'daylight'}`);
      if (!ok(await p.waitForSelector(`.r-${r} .guest`, { state: 'attached', timeout: 6000 }).then(() => true, () => false), `${at} ${r}: a visitor comes`)) continue; await p.waitForTimeout(4200); await p.screenshot({ path: join(SHOTS, `think-home-${w}-${r}-${night ? 'eve' : 'day'}.png`) });
      ok(await p.locator('.guest').count() <= 1, `${at} ${r}: one at a time`);
      const s = await p.evaluate(r => [...document.querySelectorAll<HTMLElement>(`.r-${r} .roomthing`)].filter(t => { const q = t.querySelector('.pic')!.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !e || !t.contains(e); }).map(t => t.dataset.thing), r); ok(!s.length, `${at} ${r}: covered ${s}`);
    }
    await p.evaluate(`__app.go('gems')`); await p.waitForTimeout(1800); ok(await p.evaluate(`!document.querySelector('.stage.on .guest')`), at + ': no visitors in a game'); ok(!errs.length, `${at}: ${errs.join(' | ')}`); await ctx.close();
  }
}
ok(MIXES.length === 5 && SPOTS.length === 5, 'words');
const jobs = [...Object.keys(TOP), 'treasures', 'home'].filter(j => !only || j === only);
for (const j of jobs) await Promise.all(VIEWS.map(([w, h]) => (j === 'treasures' ? treasures(w, h) : j === 'home' ? home(w, h) : game(j, w, h)).catch(e => { fails.push(`${j} ${w}x${h} stopped: ${String(e).slice(0, 200)}`); })));
await b.close(); server.close();
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ` + fails.slice(0, 25).join('\n  ') : `PASS think: ${checks} checks`); process.exit(fails.length ? 1 : 0);