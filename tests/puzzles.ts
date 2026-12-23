// Puzzles: jigsaws at every size, shadows and patterns, with a real finger. Usage: node tests/puzzles.ts   (needs a build in dist/)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { CUTS, PATTERNS, nextIn } from '../src/content/puzzle-words.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const want: Record<string, string> = { ABAB: 'A', ABABA: 'B', AABBAA: 'B', ABCABC: 'A', AABAA: 'B', ABBABB: 'A', ABCABCA: 'B', AABAAB: 'A' };
for (const p of PATTERNS.flat()) ok(nextIn(p) === want[p], `${p} goes on with ${want[p]}, not ${nextIn(p)}`);

const { url, server } = await serve(4195), b = await launch();
const until = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const T = (p: Page) => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.puzzles.test||{}))`) as Promise<any>;
const note = async (p: Page, sels: string[], tag: string) => { checks++; fails.push(...await p.evaluate(({ sels, tag }) => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100;
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue; const slack = s.includes('piece') ? r.width * 0.16 : 3;
    if (r.left < -slack || r.right > innerWidth + slack || r.top < head - slack || r.bottom > innerHeight + slack) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)} in ${innerWidth}x${innerHeight}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  const f = document.querySelector('.stage.on .pzframe')?.getBoundingClientRect();
  if (f) for (const e of document.querySelectorAll('.pztray .pzpiece')) { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < f.right && x > f.left && y < f.bottom && y > f.top) { out.push(`${tag}: a piece lies on the frame`); break; } }
  return [...new Set(out)].slice(0, 4);
}, { sels, tag })); };

async function run(w: number, h: number, shots: boolean) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`, shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `puz-${w}-${n}.png`) }) : null;
  const mid = async (sel: string, k = 0): Promise<[number, number]> => { const q = (await p.locator(sel).nth(k).boundingBox())!; return [q.x + q.width / 2, q.y + q.height / 2]; };
  const drag = async (f: [number, number], t: [number, number]) => { await p.mouse.move(...f); await p.mouse.down(); await p.mouse.move((f[0] + t[0]) / 2, (f[1] + t[1]) / 2, { steps: 3 }); await p.mouse.move(...t, { steps: 3 }); await p.mouse.up(); };
  await p.evaluate(TAP_JS); await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  const open = async () => { await p.evaluate(`__app.go('puzzles')`); if (!await until(p, `__app.current==='puzzles'&&__app.ACTS.puzzles.test?.game==='menu'`)) throw new Error(at + ' never opened'); await p.waitForTimeout(650); };
  await open(); await note(p, ['.pzcard'], at + ' menu'); await shot('menu');
  for (let k = 0; k < CUTS.length; k++) {
    if (await p.evaluate(`__app.current`) !== 'puzzles') await open(); if ((await T(p)).game !== 'menu') { await p.evaluate(`__tap('.pzback')`); await until(p, `__app.ACTS.puzzles.test.game==='menu'`); await p.waitForTimeout(450); }
    await p.evaluate(`__app.S.puzzles.jigsaw=${k}`); await p.evaluate(`__tap('[data-puzzle="jigsaw"]')`);
    const [c, r] = CUTS[k], n = c * r, tag = `${at} ${n} pieces`; if (!await until(p, `__app.ACTS.puzzles.test.ready&&__app.ACTS.puzzles.test.pieces===${n}`)) { fails.push(tag + ': never came'); return; }
    await p.waitForTimeout(700); await note(p, ['.pzpiece', '.pzframe', '.pzback'], tag); await shot('jig-' + n);
    const q = await mid('.pztray .pzpiece'), away: [number, number] = [Math.max(4, Math.min(w - 4, q[0] + (q[0] > w / 2 ? 60 : -60))), Math.min(h - 6, q[1] + 60)]; await drag(q, away); await p.waitForTimeout(60);
    ok((await T(p)).left === n || n < 5, tag + ': dropping it nowhere leaves it');
    for (let i = 0; i < n; i++) { const sel = `.pztray [data-piece="${i}"]`; if (!await p.locator(sel).count()) continue; if (i % 2) { const e = await mid('.pzhole', i); await drag(await mid(sel), [e[0] + 8, e[1] - 8]); } else await p.mouse.click(...await mid(sel)); await p.waitForTimeout(40); if (i === Math.floor(n / 2) && n > 4) await shot('jig-half-' + n); }
    ok((await T(p)).left === 0 || (await T(p)).left === undefined || await until(p, `__app.S.puzzles.pictures===${k + 1}`, 1500), tag + ': can be finished'); await p.waitForTimeout(500); await shot('jig-done-' + n);
    // Each piece must sit exactly in its place, or the picture shows gaps.
    const off = await p.evaluate(() => Math.max(0, ...[...document.querySelectorAll('.pzhole')].map(e => { const a = e.getBoundingClientRect(), q = e.querySelector('.pzpiece')?.getBoundingClientRect(); return q ? Math.hypot(a.left + a.width / 2 - q.left - q.width / 2, a.top + a.height / 2 - q.top - q.height / 2) : 0; }))); ok(off < 2, `${tag}: pieces sit ${off.toFixed(1)} px off`);
    await until(p, `!__app.ACTS.puzzles.locked`); await p.waitForTimeout(700);
  }
  const s = await p.evaluate(`JSON.parse(localStorage.leokadia)`) as any; ok(s.puzzles.pictures === CUTS.length && s.eggs.waiting >= 1, `${at}: ${s.puzzles.pictures} pictures, ${s.eggs.waiting} eggs`);
  for (const game of ['shadow', 'next'] as const) {
    if (await p.evaluate(`__app.current`) !== 'puzzles' || (await T(p)).game !== 'menu') await open(); await p.evaluate(`__tap('[data-puzzle="${game}"]')`);
    for (let r = 0; r < 26; r++) {
      if (!await until(p, `__app.ACTS.puzzles.test.game==='${game}'&&!__app.ACTS.puzzles.locked`)) { fails.push(`${at} ${game}: stuck at ${r}`); break; } if (r % 5 === 0) await p.waitForTimeout(650); else await p.waitForTimeout(520);
      const t = await T(p); if (r % 5 === 0) { await note(p, ['.pzthing', '.pzbig', '.pzline', '.pzback'], `${at} ${game} level ${t.level}`); await shot(`${game}-${t.level}`); }
      if (r === 0) { await p.evaluate(`__tap([...document.querySelectorAll('.pzthing')].find(e=>e.dataset.what!=='${t.want}'))`); await p.waitForTimeout(120); ok((await p.evaluate(`__app.ACTS.puzzles.score`)) === 0, `${at} ${game}: a wrong one is not taken`); await p.waitForTimeout(250); await p.evaluate(`__app.S.puzzles.${game}=1`); }
      const sel = `.pzthing[data-what="${t.want}"]`; if (!await p.locator(sel).count()) { fails.push(`${at} ${game}: the answer is missing`); break; }
      if (r % 2) await drag(await mid(sel), await mid(game === 'shadow' ? '.pzbig' : '.pzbead.what')); else await p.mouse.click(...await mid(sel)); await p.waitForTimeout(80); ok(await p.evaluate(`__app.ACTS.puzzles.locked`), `${at} ${game} ${r}: the right one is taken`);
    }
    ok((await T(p)).level >= 4, `${at} ${game}: grows with her (level ${(await T(p)).level})`); await until(p, `!__app.ACTS.puzzles.locked`);
  }
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(!await p.evaluate(() => !!document.querySelector('.pz')), at + ': let go when she leaves');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
}
for (const x of await Promise.allSettled([run(1180, 820, true), run(820, 1180, true), run(844, 390, true), run(375, 667, true)])) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 400));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS puzzles: ${checks} checks`);
