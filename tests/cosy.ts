// Music, stories, the quiet corner and phrases, with a real finger. Usage: node tests/cosy.ts [music|stories|calm|phrases]   (needs a build in dist/)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';
import { TUNES } from '../src/content/music-words.ts';
import { STORIES } from '../src/content/story-words.ts';
import { PHRASES } from '../src/content/phrase-words.ts';

const which = process.argv[2], games = which ? [which] : ['music', 'stories', 'calm', 'phrases'], fails: string[] = []; let checks = 0;
const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4197 + ['music', 'stories', 'calm', 'phrases'].indexOf(which || 'music')), b = await launch();
const until = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);
const fits = async (p: Page, sels: string[], tag: string, apart = true) => { checks++; fails.push(...await p.evaluate(({ sels, tag, apart }) => {
  const out: string[] = [], head = document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom, vm = Math.min(innerWidth, innerHeight) / 100, boxes: [string, DOMRect][] = [];
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('.stage.on ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue; boxes.push([s, r]);
    if (r.left < -3 || r.right > innerWidth + 3 || r.top < head - 3 || r.bottom > innerHeight + 3) out.push(`${tag}: ${s} [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] header ${Math.round(head)}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < vm * 8.9) out.push(`${tag}: ${s} too small ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  if (apart) boxes.forEach(([s, r], i) => boxes.slice(i + 1).forEach(([q, o]) => { if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 4 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 4) out.push(`${tag}: ${s} and ${q} overlap`); }));
  return [...new Set(out)].slice(0, 4);
}, { sels, tag, apart })); };

async function run(w: number, h: number, game: string) {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h} ${game}`, shot = (n: string) => p.screenshot({ path: join(SHOTS, `cosy-${game}-${w}-${n}.png`) });
  const mid = async (sel: string): Promise<[number, number]> => { const q = (await p.locator(sel).first().boundingBox())!; return [q.x + q.width / 2, q.y + q.height / 2]; }, click = async (sel: string) => p.mouse.click(...await mid(sel));
  const T = () => p.evaluate(`JSON.parse(JSON.stringify(__app.ACTS.${game}.test||{}))`) as Promise<any>, wait = (ms: number) => p.waitForTimeout(ms);
  await p.evaluate(TAP_JS); await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  const open = async () => { await p.evaluate(`__app.go('home')`); await wait(350); await p.evaluate(`__app.go('${game}')`); if (!await until(p, `__app.current==='${game}'&&!!__app.ACTS.${game}.test`)) throw new Error(at + ' never opened'); await wait(700); };
  await open();
  if (game === 'music') {
    await fits(p, ['.muscard'], at + ' menu'); await shot('menu'); await click('[data-music="band"]'); await wait(500); await fits(p, ['.player', '.muscorner'], at + ' band');
    for (const id of ['bear', 'fox', 'stork', 'hedgehog']) { await click(`[data-player="${id}"]`); await wait(260); } ok((await T()).on.length === 4, at + ': the whole band plays'); await wait(700); await shot('band'); const n = (await T()).beats; await wait(900); const m = (await T()).beats; ok(m - n >= 3 && m - n <= 7, `${at}: the beat is steady (${m - n} steps in 0.9 s)`);
    for (const id of ['bear', 'fox', 'stork', 'hedgehog']) { await click(`[data-player="${id}"]`); await wait(60); } const q = (await T()).beats; await wait(500); ok((await T()).beats === q, at + ': silence when everyone rests');
    await click('.muscorner.back'); await wait(600); await click('[data-music="xylo"]'); await wait(700); await fits(p, ['.xbar', '.song', '.muscorner'], at + ' xylophone'); await shot('xylo'); const t = TUNES[0]; ok((await T()).tune === t.id, at + ': the first tune is ready');
    await p.locator('.xbar').nth(7).click(); ok((await T()).at === 0, at + ': another bar is only music');
    for (const [bar] of t.notes) { ok(await p.evaluate(b => document.querySelectorAll('.xbar')[b - 1].classList.contains('lit'), bar), `${at}: bar ${bar} shines`); await p.locator('.xbar').nth(bar - 1).click({ force: true }); await wait(100); }   // about eight taps a second, quicker than small fingers
    ok(await until(p, `!__app.ACTS.music.locked&&__app.ACTS.music.test.tune===''`, 12000), at + ': the tune is played back and finished'); ok(await p.evaluate(`JSON.parse(localStorage.leokadia).music.tunes.length`) === 1, at + ': the tune is remembered');
    await click('.muscorner.back'); await wait(600); await click('[data-music="ear"]'); for (let r = 0; r < 6; r++) { await wait(600); if (!await until(p, `!__app.ACTS.music.locked`)) { fails.push(at + ' ear: stuck'); break; } await wait(750); const e = await T();   /* the pictures have grown in */ if (r === 0 || r === 5) { await fits(p, ['.earbtn', '.earpick', '.muscorner'], `${at} ear ${r}`); await shot('ear-' + r); } if (r === 0) { await p.evaluate(`__tap([...document.querySelectorAll('.earpick')].find(e=>e.dataset.what!=='${e.want}'))`); await wait(120); ok(await p.evaluate(`__app.ACTS.music.score`) === 0, at + ' ear: a wrong one is not taken'); await wait(450); } await click(`.earpick[data-what="${e.want}"]`); await wait(80); ok(await p.evaluate(`__app.ACTS.music.locked`), `${at} ear ${r}: right`); }
  }
  if (game === 'stories') {
    await fits(p, ['.storybook'], at + ' shelf'); await shot('shelf');
    for (const s of STORIES) {
      await click(`[data-story="${s.id}"]`); if (!await until(p, `__app.ACTS.stories.test.story==='${s.id}'`)) { fails.push(`${at} ${s.id}: never opened`); break; }
      for (let n = 0; n < s.pages.length; n++) {
        await wait(560); await fits(p, ['.book3', '.caption', '.turn'], `${at} ${s.id} ${n}`); if (w === 1180 || n === 0) await shot(`${s.id}-${n}`);
        const r = await p.evaluate(() => { const pg = document.querySelector('.page')!.getBoundingClientRect(), bad: string[] = []; for (const f of document.querySelectorAll('.friend img')) { const q = f.getBoundingClientRect(); if (q.width < 5) bad.push('no picture'); if (q.left < pg.left - q.width * 0.12 || q.right > pg.right + q.width * 0.12 || q.top < pg.top - q.height * 0.08) bad.push('cut off ' + (f as HTMLImageElement).src.split('/').pop()); } return bad; }); if (r.length) fails.push(`${at} ${s.id} ${n}: ${r.join(', ')}`); checks++;
        await click('.friend.star img'); await wait(100); ok((await T()).done, `${at} ${s.id} ${n}: the friend answers`); if (n === 2) { await click('.turn.prev'); await wait(300); ok((await T()).page === 1, `${at} ${s.id}: can go back`); await click('.turn.next'); await wait(450); } await click('.turn.next'); await wait(120);
      }
      ok(await until(p, `__app.ACTS.stories.test.page==='shelf'`), `${at} ${s.id}: ends on the shelf`); await wait(700);
    }
    ok(await p.evaluate(`JSON.parse(localStorage.leokadia).stories.length`) === STORIES.length, at + ': the stories are remembered');
  }
  if (game === 'calm') {
    await fits(p, ['.calmcard'], at + ' menu'); await shot('menu'); await click('[data-calm="cloud"]'); await wait(1400); ok(await p.evaluate(`document.querySelector('.breathe').classList.contains('in')`), at + ': breathing in'); await wait(4000); await fits(p, ['.puff', '.muscorner'], at + ' cloud', false); await shot('cloud'); ok(!await p.evaluate(`document.querySelector('.breathe').classList.contains('in')`), at + ': breathing out');
    await click('.muscorner.back'); await wait(700); await click('[data-calm="jar"]'); await wait(700); await fits(p, ['.jar', '.muscorner'], at + ' jar'); const still = (await T()).height; await click('.jar'); await wait(900); const up = (await T()).height; await shot('jar'); ok(up > still + 25, `${at}: the glitter swirls (${still} to ${up})`); await wait(5000); ok((await T()).height < up, at + ': and settles');
    await click('.muscorner.back'); await wait(700); await click('[data-calm="firefly"]'); await wait(700); await fits(p, ['.glowfly', '.muscorner'], at + ' fireflies', false); for (let i = 0; i < 4; i++) { await p.locator('.glowfly').nth(i).click({ force: true }); await wait(120); } await shot('fireflies'); ok((await T()).lit === 4, `${at}: fireflies answer (${(await T()).lit})`);
  }
  if (game === 'phrases') {
    await fits(p, ['.muscard'], at + ' menu'); await shot('menu'); await click('[data-talk="book"]'); await wait(500); for (let i = 0; i < PHRASES.length; i++) { await fits(p, ['.pcard', '.turn', '.muscorner'], `${at} book ${i}`); if (i === 2) { await click('.pcard'); await wait(800); await shot('book'); } await click('.turn.next'); await wait(420); } ok((await T()).id === PHRASES[0].id, at + ': goes round');
    await click('.muscorner.back'); await wait(600);
    for (const lvl of [1, 5]) { await p.evaluate(`__app.S.talk.level=${lvl}`); await click('[data-talk="find"]'); for (let r = 0; r < 3; r++) { await wait(620); await until(p, `!__app.ACTS.phrases.locked`); const t = await T(); if (!r) { await fits(p, ['.earpick', '.muscorner'], `${at} find ${lvl}`); await shot('find-' + lvl); } await click(`.earpick[data-what="${t.want}"]`); await wait(80); ok(await p.evaluate(`__app.ACTS.phrases.locked`), `${at} find: right`); await until(p, `!__app.ACTS.phrases.locked`); } await click('.muscorner.back'); await wait(600); }
    await click('[data-talk="put"]'); await wait(500); await fits(p, ['.place', '.petslot', '.muscorner'], at + ' sentences'); const drag = async (pet: string, place: string) => { const f = await mid(`[data-pet="${pet}"]`), t = await mid(`[data-place="${place}"]`); await p.mouse.move(...f); await p.mouse.down(); await p.mouse.move((f[0] + t[0]) / 2, (f[1] + t[1]) / 2, { steps: 3 }); await p.mouse.move(...t, { steps: 3 }); await p.mouse.up(); await wait(120); };
    for (const [a, q] of [['cat', 'basket'], ['dog', 'umbrella'], ['frog', 'drum'], ['pig', 'tractor']]) { await drag(a, q); ok((await T()).last === `ph_s_${a}_${q}`, `${at}: ${a} goes to the ${q} (${(await T()).last})`); await wait(350); if (q === 'tractor') await shot('put'); }
    if (!await until(p, `__app.ACTS.phrases.test.free===false&&!__app.ACTS.phrases.locked`)) fails.push(at + ': the tasks never came'); else for (let r = 0; r < 4; r++) { await until(p, `!__app.ACTS.phrases.locked`); await wait(500); const [a, q] = (await T()).want; if (r === 0) { await drag(a === 'cat' ? 'dog' : 'cat', q); ok(!await p.evaluate(`__app.ACTS.phrases.locked`), at + ': the wrong animal is not taken'); await wait(500); } if (r % 2) await click(`[data-pet="${a}"]`); else await drag(a, q); await wait(400); ok(await p.evaluate(`__app.ACTS.phrases.locked||__app.ACTS.phrases.score>${r}`), `${at}: ${a} to ${q} is right`); }
  }
  await p.evaluate(`__app.go('home')`); await wait(1900); ok(await p.evaluate(g => !document.querySelector(`#${g} .play > *`), game), at + ': let go when she leaves');
  fails.push(...errs.filter(x => !/Failed to load resource.*404/.test(x)).map(x => at + ' ' + x)); await ctx.close();
}
for (const g of games) for (const x of await Promise.allSettled([run(1180, 820, g), run(820, 1180, g), run(844, 390, g), run(375, 667, g)])) if (x.status === 'rejected') fails.push(String(x.reason).slice(0, 300));
await b.close(); await server.close();
if (fails.length) { console.log(`FAIL ${fails.length} of ${checks} ${games}\n  ` + fails.join('\n  ')); process.exit(1); }
console.log(`PASS ${games}: ${checks} checks`);
