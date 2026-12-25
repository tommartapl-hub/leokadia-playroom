// The opening sequence: takes screenshots at key moments, checks it ends on Home with no errors,
// that one tap skips it, and that a second start the same day plays the short version.
// Usage: node tests/intro.ts [WxH ...]      (needs a build in dist/)
import { join } from 'node:path';
import { SHOTS, TAP_JS, launch, openApp, serve, viewportsFromArgs } from './lib.ts';

const vps = process.argv.slice(2).some(s => /^\d+x\d+$/.test(s)) ? viewportsFromArgs() : [[1920, 1080], [1024, 768], [412, 915]] as [number, number][];
const { url, server } = await serve();
const b = await launch();
let fails = 0;
const ok = (c: boolean, m: string) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

for (const [w, h] of vps) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { start: false, intro: true });
  await p.evaluate(TAP_JS);
  const t0 = Date.now();
  await p.evaluate(() => (window as any).__tap('#goBtn'));
  for (const [at, name] of [[1600, 'walk'], [2900, 'toys'], [4500, 'name'], [6350, 'jump'], [7700, 'hold'], [9000, 'door'], [9700, 'open']] as [number, string][]) {
    await p.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
    await p.screenshot({ path: join(SHOTS, `${w}x${h}-intro-${name}.png`) });
  }
  await p.waitForFunction(() => !document.querySelector('.intro') && (window as any).__app.current === 'home', null, { timeout: 16000 });
  const took = Date.now() - t0;
  ok(took > 9000 && took < 13000, `${w}x${h} full intro ends on Home (${(took / 1000).toFixed(1)} s)`);
  await p.screenshot({ path: join(SHOTS, `${w}x${h}-intro-end.png`) });

  // Same day again: the short version, and a tap skips it.
  await p.evaluate(() => { const A = (window as any).__app; document.querySelectorAll('.stage').forEach(s => s.classList.toggle('on', s.id === 'start')); A.S.introDay = new Date().toDateString(); });
  const t1 = Date.now();
  await p.evaluate(() => (window as any).__tap('#goBtn'));
  await p.waitForTimeout(700);
  await p.evaluate(() => (window as any).__tap('.intro'));
  await p.waitForFunction(() => !document.querySelector('.intro'), null, { timeout: 5000 });
  ok(Date.now() - t1 < 2600, `${w}x${h} short intro + tap to skip (${((Date.now() - t1) / 1000).toFixed(1)} s)`);
  ok(errs.length === 0, `${w}x${h} no errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await ctx.close();
}
await b.close(); await server.close();
process.exit(fails ? 1 : 0);
