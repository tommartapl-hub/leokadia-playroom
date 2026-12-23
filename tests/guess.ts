// Guess the egg, with a real finger. Usage: node tests/guess.ts   (needs a build in dist/)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4196), b = await launch();
const until = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const T = (p: Page) => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.guess.test||{}))`) as Promise<any>;
const fits = async (p: Page, sels: string[], tag: string) => { checks++; fails.push(...await p.evaluate(({ sels, tag }) => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100, boxes: [string, DOMRect][] = [];
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue; boxes.push([s, r]);
    if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 9) out.push(`${tag}: ${s} too small`);
  }
  boxes.forEach(([s, r], i) => boxes.slice(i + 1).forEach(([q, o]) => { if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 4 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 4) out.push(`${tag}: ${s} and ${q} overlap`); }));
  return [...new Set(out)].slice(0, 4);
}, { sels, tag })); };

async function run(w: number, h: number) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`, shot = (n: string) => p.screenshot({ path: join(SHOTS, `guess-${w}-${n}.png`) });
  const mid = async (sel: string): Promise<[number, number]> => { const q = (await p.locator(sel).first().boundingBox())!; return [q.x + q.width / 2, q.y + q.height / 2]; };
  await p.evaluate(TAP_JS); await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  for (const lvl of [1, 3, 5]) {
    await p.evaluate(`__app.go('home')`); await p.waitForTimeout(300); await p.evaluate(`__app.S.guess.level=${lvl}`); await p.evaluate(`__app.go('guess')`);
    if (!await until(p, `__app.current==='guess'&&!!__app.ACTS.guess.test?.game`)) { fails.push(at + ' never opened'); break; }
    for (let r = 0; r < 5; r++) {
      const kind = r < 3 ? 'torch' : 'where', tag = `${at} level ${lvl} ${kind}`;
      if (!await until(p, `__app.ACTS.guess.test.game==='${kind}'&&!__app.ACTS.guess.locked&&(${kind === 'torch'}||__app.ACTS.guess.test.ready)`, 14000)) { fails.push(tag + ': stuck in round ' + r); return void await ctx.close(); }
      await p.waitForTimeout(r ? 420 : 750); const t = await T(p); if (r === 0 || r === 3) { await fits(p, kind === 'torch' ? ['.gegg', '.gspick'] : ['.gegg'], tag); await shot(`${kind}-${lvl}`); }
      if (kind === 'torch') {
        if (r === 1) { // The torch follows her finger.
          const q = (await p.locator('.gegg').boundingBox())!; await p.mouse.move(q.x + q.width * 0.3, q.y + q.height * 0.3); await p.mouse.down(); await p.mouse.move(q.x + q.width * 0.7, q.y + q.height * 0.7, { steps: 4 }); await p.mouse.up();
          const x = parseFloat(await p.evaluate(() => document.querySelector<HTMLElement>('.gegg')!.style.getPropertyValue('--x'))); ok(Math.abs(x - 70) < 4, `${tag}: the torch follows (${x})`);
          await p.evaluate(`__tap([...document.querySelectorAll('.gspick')].find(e=>e.dataset.what!=='${t.want}'))`); await p.waitForTimeout(120); ok(!await p.evaluate(`!!document.querySelector('.gegg.open')`), tag + ': a wrong toy opens nothing'); await p.waitForTimeout(350);
        }
        await p.mouse.click(...await mid(`.gspick[data-what="${t.want}"]`));
      } else {
        // The egg she must find is the one the toy went into, wherever it slid to.
        const places = await p.evaluate(() => [...document.querySelectorAll('.where .gegg')].map(e => Math.round(e.getBoundingClientRect().left))); ok(new Set(places).size === t.n, `${tag}: every egg has its own place`);
        await p.locator('.where .gegg').nth(t.want).click({ force: true });
      }
      await p.waitForTimeout(90); ok(await p.evaluate(`!!document.querySelector('.gegg.open .toyout')`), `${tag} ${r}: the egg opens`); if (r === 0 || r === 3) { await p.waitForTimeout(750); await shot(`${kind}-${lvl}-open`); }
    }
  }
  ok(await p.evaluate(`JSON.parse(localStorage.leokadia).guess.level`) as number >= 1, at + ': level is kept');
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(!await p.evaluate(() => !!document.querySelector('.gs')), at + ': let go when she leaves');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
}
for (const x of await Promise.allSettled([run(1180, 820), run(820, 1180), run(844, 390), run(375, 667)])) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 400));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS guess: ${checks} checks`);
