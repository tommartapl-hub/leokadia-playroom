// Letters: both walls, every letter drawn with a real finger path, big and little letters, and word building.
// Usage: node tests/abc.ts     (needs a build in dist/ that contains its pictures)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { ABC, BUILDS, type AbcLang } from '../src/content/abc-words.ts';
import { STROKES } from '../src/activities/abc/strokes.ts';

const fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const up = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], plAll = [...'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ'];
ok(ABC.en.map(l => l.up).join('') === up.join(''), 'English has its 26 letters in order'); ok(ABC.pl.map(l => l.up).join('') === plAll.join('') && plAll.length === 32, 'Polish has its 32 letters in order');
for (const l of [...ABC.en, ...ABC.pl]) { ok(l.up.toLocaleLowerCase('pl') === l.low, `${l.up} goes with ${l.low}`); ok(l.word.includes(l.low) && l.word.startsWith(l.low) !== !!l.inside, `${l.word} has ${l.low} in the right place`); ok(STROKES[l.up]?.length, `${l.up} can be drawn`); }
const own = [...'LEOKADIA']; ok([...'KOALA'].every(c => { const i = own.indexOf(c); if (i < 0) return false; own.splice(i, 1); return true; }), 'KOALA uses only letters from LEOKADIA');

const { url, server } = await serve(4192), b = await launch();
const until = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const T = (p: Page) => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.abc.test||{}))`) as Promise<any>;
/** Sizes are measured once everything has finished popping up (on a busy PC that can take longer than the usual pause). */
const grown = "!document.getAnimations().some(a=>a.playState==='running'&&a.effect?.target?.closest?.('.stage.on .grow')&&a.effect.getComputedTiming().endTime!==Infinity)";
const note = async (p: Page, sels: string[], tag: string) => { checks++; await until(p, grown, 4000); fails.push(...await p.evaluate(({ sels, tag }) => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100, box: [string, DOMRect][] = [];
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).visibility === 'hidden') continue; if (e.tagName === 'BUTTON') box.push([s + (e.textContent || ''), r]);
    if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)} in ${innerWidth}x${innerHeight}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small (${Math.round(r.width)}x${Math.round(r.height)})`);
  }
  box.forEach(([n, r], i) => box.slice(i + 1).forEach(([m, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 3 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3) out.push(`${tag}: ${n} overlaps ${m}`); }));
  return [...new Set(out)].slice(0, 4);
}, { sels, tag })); };
async function open(w: number, h: number) {
  const o = await openApp(b, url, w, h, { touch: true }); await o.p.evaluate(TAP_JS);
  await o.p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  await o.p.evaluate(`__app.go('abc')`); ok(await until(o.p, `__app.ACTS.abc.test?.game==='wall'`), `${w}x${h}: opens`); await o.p.waitForTimeout(500); return o;
}
/** Finger path along a letter's strokes, in screen pixels: a little off the line, as a child's would be. */
const path = (p: Page, n: number, off: number) => p.evaluate(({ n, off }) => {
  const e = document.querySelectorAll<SVGPathElement>('.abboard .ab-track')[n], len = e.getTotalLength(), m = e.getScreenCTM()!, k = Math.max(2, Math.ceil(len / 7)), out: [number, number][] = [];
  for (let i = 0; i <= k; i++) { const q = e.getPointAtLength(len * i / k), w = Math.sin(i) * off; out.push([(q.x + w) * m.a + m.e, (q.y + w) * m.d + m.f]); } return out;
}, { n, off });
async function drag(p: Page, pts: [number, number][]) { await p.mouse.move(...pts[0]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...q); await p.mouse.up(); }

async function letters(w: number, h: number, lang: AbcLang, ids: string[] | null, shots: boolean) {
  const { ctx, p, errs } = await open(w, h), at = `${w}x${h} ${lang}`, shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `abc-${w}-${lang}-${n}.png`) }) : null;
  if (await p.evaluate(`__app.ACTS.abc.test.lang`) !== lang) { await p.evaluate(`__tap('[data-lang="${lang}"]')`); await p.waitForTimeout(500); }
  ok((await T(p)).lang === lang && await p.locator('.abgrid .abblock').count() === ABC[lang].length, at + ': its own alphabet'); await note(p, ['.abgrid .abblock', '.abtool'], at + ' wall'); await shot('wall');
  let drawn = 0;
  for (const l of ABC[lang].filter(x => !ids || ids.includes(x.id))) {
    const tag = `${at} ${l.up}`; await p.evaluate(`__tap('[data-letter="${l.id}"]')`); if (!await until(p, `__app.ACTS.abc.test.letter==='${l.id}'`)) { fails.push(tag + ' did not open'); break; }
    await p.waitForTimeout(160); if (drawn < 2) await note(p, ['.abpic', '.abboard', '.abtool'], tag);
    const n = await p.locator('.abboard .ab-track').count(); ok(n === STROKES[l.up].length, tag + ' strokes');
    if (drawn === 0) {
      const last = await path(p, n - 1, 0); await drag(p, last.slice().reverse().slice(0, 3)); ok((await T(p)).strokes === 0, tag + ': scribbling elsewhere does nothing');
      const half = await path(p, 0, 0); await drag(p, half.slice(0, Math.ceil(half.length / 2))); ok((await T(p)).strokes === 0, tag + ': half a line is kept'); await shot('drawing'); await drag(p, half.slice(Math.floor(half.length / 2) - 1)); ok((await T(p)).strokes === 1, tag + ': and she can lift her finger and go on');
    }
    for (let i = drawn === 0 ? 1 : 0; i < n; i++) { await drag(p, await path(p, i, 5)); if ((await T(p)).strokes !== i + 1) { fails.push(`${tag}: stroke ${i + 1} of ${n} was not followed (on screen: ${await p.evaluate(`__app.current`)})`); break; } }
    ok(await until(p, `__app.ACTS.abc.test.done`, 800) && await until(p, `JSON.parse(localStorage.leokadia).abc.${lang}.includes('${l.id}')`, 800), tag + ': drawn and saved'); drawn++;
    if (shots && ['A', 'Ą', 'S', 'Ż', 'Q'].includes(l.up)) { await p.waitForTimeout(700); await shot('done-' + l.id); } await p.waitForTimeout(shots ? 150 : 90);
    // Every tenth letter, and the last, brings an egg. Wait for it: tapping by script would otherwise carry on in the page it is leaving, which a finger can't.
    if (!ids && (drawn % 10 === 0 || drawn === ABC[lang].length)) ok(await until(p, `__app.current==='egg'`, 8000), tag + ': the egg comes');
    if (await p.evaluate(`__app.current`) !== 'abc') { await p.evaluate(`__app.go('abc')`); await until(p, `__app.current==='abc'&&__app.ACTS.abc.test.game==='wall'`); await p.waitForTimeout(450); }
    else { await p.waitForTimeout(200); await p.evaluate(`__tap('.abtool.back')`); if (!await until(p, `__app.ACTS.abc.test.game==='wall'`, 2500)) { if (await p.evaluate(`__app.current`) !== 'abc') { await p.evaluate(`__app.go('abc')`); await until(p, `__app.current==='abc'&&__app.ACTS.abc.test.game==='wall'`); } else { fails.push(tag + ': no way back'); break; } } await p.waitForTimeout(520); }   // a new kind of page ignores left-over taps for 0.35 s
  }
  const s = await p.evaluate(`JSON.parse(localStorage.leokadia)`) as any; ok(s.abc[lang].length === drawn, `${at}: ${s.abc[lang].length} letters saved of ${drawn}`); if (!ids) ok(s.eggs.waiting === Math.floor(drawn / 10) + (drawn % 10 ? 1 : 0), `${at}: eggs ${s.eggs.waiting}`);
  await shot('wall-done'); fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
}
async function games(w: number, h: number, lang: AbcLang, words: number, shots: boolean) {
  const { ctx, p, errs } = await open(w, h), at = `${w}x${h} ${lang}`, shot = (n: string) => shots ? p.screenshot({ path: join(SHOTS, `abc-${w}-${lang}-${n}.png`) }) : null;
  if ((await T(p)).lang !== lang) { await p.evaluate(`__tap('[data-lang="${lang}"]')`); await p.waitForTimeout(500); }
  await p.evaluate(`__tap('.abtool.pairs')`); ok(await until(p, `__app.ACTS.abc.test.game==='pairs'`), at + ': big and little opens');
  for (let r = 0; r < 11; r++) {
    await p.waitForTimeout(420); const t = await T(p); if (r === 0 || r === 6 || r === 10) { await note(p, ['.abbig .abblock', '.abbig img', '.ablittle .abblock', '.abtool'], `${at} pairs ${t.level}`); await shot('pairs-' + r); }
    if (r === 0) { await p.evaluate(`__tap([...document.querySelectorAll('[data-low]')].find(e=>e.dataset.low!=='${t.letter}'))`); await p.waitForTimeout(150); ok((await T(p)).letter === t.letter, at + ': a wrong little letter waits'); }
    await p.evaluate(`__tap('[data-low="${t.letter}"]')`); if (!await until(p, `__app.ACTS.abc.test.letter!=='${t.letter}'||__app.ACTS.abc.score===0`)) { fails.push(`${at}: pairs stuck at round ${r}`); break; }
  }
  ok((await T(p)).level > 1, at + ': it gets harder when she does well');
  await p.waitForTimeout(500); await until(p, `!__app.ACTS.abc.locked`); await p.evaluate(`__tap('.abtool.back')`); ok(await until(p, `__app.ACTS.abc.test.game==='wall'`), at + ': back to the wall'); await p.waitForTimeout(450);
  await p.evaluate(`__tap('.abtool.build')`);
  for (let r = 0; r < words; r++) {
    if (!await until(p, `__app.ACTS.abc.test.game==='build'&&__app.ACTS.abc.test.at===0&&!__app.ACTS.abc.locked`)) { fails.push(`${at}: word ${r} never came`); break; }
    await p.waitForTimeout(r < 3 ? 1000 : 450); const word = [...(await T(p)).word as string]; if (r === 0) ok(word.join('') === 'LEOKADIA', at + ': her own name first'); if (r === 1) ok(word.join('') === 'KOALA', at + ': then KOALA');
    ok(BUILDS.some(x => x[lang] === word.join('')), `${at}: ${word.join('')} is one of ours`);
    if (r < 3) { await note(p, ['.abthing img', '.abslot', '.abpile .abblock', '.abtool'], `${at} ${word.join('')}`); await shot('build-' + r); }
    if (r === 0) { const wrong = `[data-piece]:not([data-piece="${word[0]}"])`, q = (await p.locator(wrong).first().boundingBox())!; await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); ok((await T(p)).at === 0, at + ': a wrong block goes back'); await p.waitForTimeout(350); }
    for (let i = 0; i < word.length; i++) {
      const q = (await p.locator(`.piece:not(.used)[data-piece="${word[i]}"]`).first().boundingBox())!, from: [number, number] = [q.x + q.width / 2, q.y + q.height / 2];
      if (i % 2) { const s = (await p.locator('.abslot').nth(i).boundingBox())!; await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move((from[0] + s.x + s.width / 2) / 2, (from[1] + s.y) / 2, { steps: 3 }); await p.mouse.move(s.x + s.width / 2, s.y + s.height / 2, { steps: 3 }); await p.mouse.up(); } else await p.mouse.click(...from);
      if (!await until(p, `__app.ACTS.abc.test.at>=${i + 1}`, 1500)) { fails.push(`${at}: ${word.join('')} letter ${i + 1} would not go in`); break; } if (i === 3 && r === 0) { await p.waitForTimeout(300); await shot('building'); }
    }
    await p.waitForTimeout(300); if (r === 0) { await p.waitForTimeout(700); await shot('built'); } await until(p, `__app.ACTS.abc.test.at===0`);
  }
  const s = await p.evaluate(`JSON.parse(localStorage.leokadia)`) as any; ok(s.abc.words === words && s.eggs.waiting >= 1, `${at}: words ${s.abc.words}, eggs ${s.eggs.waiting}`);
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(1900); ok(!await p.evaluate(() => !!document.querySelector('.abc')), at + ': let go when she leaves');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
}
const jobs = [letters(1180, 820, 'pl', null, true), letters(820, 1180, 'en', null, true), letters(844, 390, 'pl', ['a1', 'g'], true), letters(375, 667, 'pl', ['a', 'z2'], true), games(1180, 820, 'pl', 5, true), games(390, 844, 'en', 3, true)];
for (const x of await Promise.allSettled(jobs)) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 400));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS letters: ${checks} checks`);
