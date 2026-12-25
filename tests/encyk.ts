// Encykleokadia, with a real finger: the map, every country, the pictures, and the other ways in.
// Usage: node tests/encyk.ts [1180x820 ...]   (needs a build in dist/)
import { join } from 'node:path';
import type { Page } from 'playwright';
import { SHOTS, launch, openApp, serve } from './lib.ts';
import media from '../src/content/encyk/media.json' with { type: 'json' };

const views = process.argv.slice(2).filter(s => /^\d+x\d+$/.test(s)).map(s => s.split('x').map(Number)); if (!views.length) views.push([1180, 820], [820, 1180], [844, 390], [375, 667]);
const fails: string[] = []; let checks = 0; const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4260 + (views[0][0] % 37)), b = await launch();
const fits = async (p: Page, sels: string[], tag: string) => { checks++; fails.push(...await p.evaluate(({ sels, tag }) => {
  const out: string[] = [], vm = Math.min(innerWidth, innerHeight) / 100, boxes: [string, DOMRect][] = [], head = document.querySelector('.stage.on .bar')!.getBoundingClientRect().bottom, foot = document.querySelector('.stage.on .foot')!.getBoundingClientRect().top;
  for (const s of sels) for (const e of document.querySelectorAll<HTMLElement>('#encyk ' + s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue; boxes.push([s, r]);
    if (r.left < -2 || r.right > innerWidth + 2 || r.bottom > innerHeight + 2 || r.top < 0 || (!e.closest('.foot,.ektools') && (r.top < head - 3 || r.bottom > foot + 6))) out.push(`${tag}: ${s} is outside [${[r.left, r.top, r.right, r.bottom].map(Math.round)}] between ${Math.round(head)} and ${Math.round(foot)}`);
    if (e.tagName === 'BUTTON' && Math.min(r.width, r.height) < Math.max(44, vm * 8.5)) out.push(`${tag}: ${s} too small ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (e.scrollWidth > e.clientWidth + 2 && s === '.ekcap') out.push(`${tag}: ${s} words run over`);
  }
  boxes.forEach(([s, r], i) => boxes.slice(i + 1).forEach(([q, o]) => { if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 4 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 4) out.push(`${tag}: ${s} and ${q} overlap`); }));
  // The zoom buttons sit in the corner of the bottom row: when the map opens on a tablet or a television they may not cover a country.
  if (Math.min(innerWidth, innerHeight) > 500) for (const l of document.querySelectorAll<HTMLElement>('#encyk .ekland')) for (const z of document.querySelectorAll('#encyk .ektools button')) { const r = l.getBoundingClientRect(), o = z.getBoundingClientRect(); if (Math.min(r.right, o.right) - Math.max(r.left, o.left) > 4 && Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top) > 4) out.push(`${tag}: a zoom button covers ${l.dataset.land}`); }
  document.querySelectorAll<HTMLElement>('#encyk .ekcard .nm').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) out.push(`${tag}: "${e.textContent}" is cut off`); });
  document.querySelectorAll<HTMLImageElement>('#encyk .ekpage img').forEach(i => { if (!i.complete || !i.naturalWidth) out.push(`${tag}: a picture is missing (${i.src.split('/').pop()})`); });
  return [...new Set(out)].slice(0, 5);
}, { sels, tag })); };

await Promise.all(views.map(async ([w, h]) => {
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true }), at = `${w}x${h}`, wait = (ms: number) => p.waitForTimeout(ms), shot = (n: string) => p.screenshot({ path: join(SHOTS, `encyk-${w}-${n}.png`) });
  // Every real recording opens and is long and loud enough to hear (once is enough).
  if (w === views[0][0]) { const ids = Object.entries(media as Record<string, { s?: number }>).filter(([, m]) => m.s).map(([id]) => id), bad = await p.evaluate(async ids => { const c = new OfflineAudioContext(1, 48000, 48000), out: string[] = []; for (const id of ids) { try { const r = await fetch('encyk/' + id + '.m4a'), d = (await c.decodeAudioData(await r.arrayBuffer())), a = d.getChannelData(0); let top = 0; for (let k = 0; k < a.length; k += 7) top = Math.max(top, Math.abs(a[k])); if (d.duration < 1.5 || d.duration > 11 || top < 0.15) out.push(`${id} ${d.duration.toFixed(1)} s, ${top.toFixed(2)}`); } catch { out.push(id + ' will not open'); } } return out; }, ids); ok(ids.length > 30 && !bad.length, `real sounds (${ids.length}): ${bad.join('; ')}`); }
  await p.evaluate(() => { const A = (window as any).__app; A.hooks.say = async () => { await new Promise(r => setTimeout(r, 40)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  const at0 = async (js: string, ms = 7000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false), on = (id: string) => at0(`document.querySelector('#encyk').dataset.page==='${id}'`);
  const click = async (sel: string) => { const q = await p.locator('#encyk ' + sel).first().boundingBox(); if (!q) { fails.push(`${at}: nothing to tap for ${sel}`); return; } await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await wait(420); };
  const data = async () => p.evaluate(`JSON.parse(localStorage.leokadia||'{}').encyk`) as Promise<any>, quietly = () => p.evaluate(() => Promise.all([...document.querySelectorAll<HTMLImageElement>('#encyk .ekpage img')].map(i => i.decode().catch(() => {}))));
  await p.evaluate(`__app.go('encyk')`); ok(await on('map'), at + ': the book opens on the map'); await wait(2600); await fits(p, ['.ekbtn'], at + ' map'); await shot('map');
  // The map: drag, closer, further, and a friend in the sea.
  const where = () => p.evaluate(() => { const m = new DOMMatrix(getComputedStyle(document.querySelector('.ekworld')!).transform); return [m.e, m.f, m.a]; }) as Promise<number[]>, before = await where();
  await click('.ekplus'); await wait(400); const close = await where(); ok(close[2] > before[2] * 1.3, at + ': + comes closer');
  await p.mouse.move(w * 0.5, h * 0.55); await p.mouse.down(); await p.mouse.move(w * 0.5 - 90, h * 0.55 - 30, { steps: 6 }); await p.mouse.up(); await wait(150); const moved = await where(); ok(Math.abs(moved[0] - close[0] + 90) < 4, at + ': the map follows the finger'); ok(await on('map'), at + ': a drag is not a tap');
  await click('.ekminus'); await wait(400);
  const lands = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('i.ekland')].map(e => e.dataset.land!)); ok(lands.length > 0, at + ': countries stand on the map'); lands.sort((x, y) => +(x === 'pl') - +(y === 'pl'));      // Poland last: the long look below needs animals with a real sound, and not every country has one
  // Markers may not cover one another at the widest view.
  ok(await p.evaluate(() => { const r = [...document.querySelectorAll<HTMLElement>('i.ekland b')].map(e => e.getBoundingClientRect()); return r.every((a, i) => r.slice(i + 1).every(o => Math.min(a.right, o.right) - Math.max(a.left, o.left) < 3 || Math.min(a.bottom, o.bottom) - Math.max(a.top, o.top) < 3)); }), at + ': country names do not cover one another');
  for (const [n, id] of lands.entries()) {
    if (n) { await click('.ekback'); ok(await on('map'), `${at} ${id}: back on the map`); await wait(300); }
    // Go there the way she would: bring the country to the middle, then tap it.
    for (let i = 0; i < 8; i++) { const q = (await p.locator(`i.ekland[data-land="${id}"]`).boundingBox())!, x = q.x + q.width / 2, y = q.y + q.height / 2, dx = Math.max(-w * 0.35, Math.min(w * 0.35, w / 2 - x)), dy = Math.max(-h * 0.25, Math.min(h * 0.25, h / 2 - y)); if (x > 70 && x < w - 130 && y > h * 0.17 && y < h * 0.8) break; await p.mouse.move(w / 2 - dx * 0.5, h / 2 - dy * 0.5); await p.mouse.down(); await p.mouse.move(w / 2 + dx * 0.5, h / 2 + dy * 0.5, { steps: 4 }); await p.mouse.up(); await wait(80); }
    const q = (await p.locator(`i.ekland[data-land="${id}"]`).boundingBox())!; await p.mouse.click(q.x + q.width / 2, q.y + q.height * 0.4); ok(await on('country'), `${at} ${id}: opens`); await wait(n ? 700 : 2900); await quietly();
    ok(await p.evaluate(`__app.currentAct.test.land`) === id, `${at}: the right country (${id})`); await fits(p, ['.ekcard', '.ekbtn', '.ekhero'], `${at} ${id}`); if (n < 2) await shot('country-' + id);
  }
  ok((await data()).stamps.length === lands.length, at + ': a stamp for every country visited');
  // One country from end to end: hello, every tile, every picture, and the gold stamp.
  const tiles = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('#encyk .ekcard')].map(e => e.dataset.tile!)), land = lands[lands.length - 1];
  for (const t of tiles) {
    await click(`.ekcard[data-tile="${t}"]`);
    if (t === 'hello') { ok(await on('hello'), at + ': hello'); await wait(500); await fits(p, ['.ekword', '.ekflag', '.ekbtn'], at + ' hello'); await shot('hello'); }
    else if (t === 'watch') ok(await on('film'), at + ': films');
    else { ok(await on('viewer'), `${at} ${t}: pictures`); const of = await p.evaluate(`__app.currentAct.test.of`) as number; for (let i = 0; i < of; i++) { await quietly(); await wait(250); await fits(p, ['.ekphoto', '.ekcap', '.ekbtn'], `${at} ${t} ${i}`); if (i === 0 && t === 'places') await shot('viewer'); if (i < of - 1) await click('.eknext'); } await wait(200); }
    await click('.ekback'); if (!await on('country')) { fails.push(`${at} ${t}: did not come back`); break; } await wait(450);
  }
  ok((await data()).gold.includes(land), at + ': everything seen gives a gold stamp');
  await click('.ekcard[data-tile="animals"]'); await on('viewer'); const words = () => p.locator('.ekcap').innerText(), first = await words(); await click('.ekmore'); ok(await words() !== first, at + ': tell me more says something new');
  for (let i = 0; i < 6 && !await p.locator('#encyk .ekhear').count(); i++) { await click('.eknext'); await on('viewer'); await wait(700); }
  { ok(await p.locator('#encyk .ekhear').count(), at + ': something here has a real sound'); await quietly(); const talking = (yes: boolean) => at0(`__app.isSpeaking()===${yes}`, 4000);
    await p.evaluate(`window.stub=__app.hooks.say;__app.hooks.say=undefined`); await click('.ekhear'); ok(await talking(true), at + ': the real sound plays');      // the real player, just here
    await p.evaluate(`__app.hooks.say=window.stub`); await click('.ekback'); ok(await talking(false), at + ': the sound stops when she leaves'); await on('country'); await wait(450); await click('.ekcard[data-tile="animals"]'); await on('viewer'); }
  await click('.ekfav'); ok((await data()).favs.length === 1, at + ': a heart keeps it'); const mute = () => p.evaluate(`document.querySelector('#encyk .ekmute').innerHTML`), loud = await mute(); await click('.ekmute'); ok(await mute() !== loud, at + ': mute'); await click('.ekmute'); await click('.ekback');
  // The picture game: the wrong one first, then three right.
  await wait(400); await click('.ekquiz'); ok(await on('quiz'), at + ': the picture game'); for (let i = 0; i < 3; i++) { await wait(500); await quietly(); const right = await p.evaluate(`__app.currentAct.test.right`); if (!i) { await fits(p, ['.ekcard', '.ekbtn'], at + ' quiz'); await shot('quiz'); await click(`.ekcard:not([data-item="${right}"])`); ok(await p.evaluate(`__app.currentAct.test.n`) === 0, at + ': another picture is only named'); await wait(400); } await click(`.ekcard[data-item="${right}"]`); }
  ok(await on('country'), at + ': the game ends back in the country'); await wait(400); await click('.ekback'); await on('map'); await wait(500);
  for (const [button, id, card] of [['.ek-t', 'topics', '.ekcard'], ['.ek-a', 'letters', '.ekletter'], ['.ek-p', 'passport', '.ekvisa'], ['.ek-f', 'favs', '.ekcard']]) { await click(button); ok(await on(id), `${at}: ${id}`); await wait(700); await quietly(); await fits(p, [card, '.ekbtn'], `${at} ${id}`); await shot(id);
    if (id === 'topics' || id === 'letters') { await click(card); const inside = id === 'topics' ? 'topic' : 'letter'; ok(await on(inside), `${at}: ${inside}`); await wait(700); await quietly(); await fits(p, ['.ekcard', '.ekbtn'], `${at} ${inside}`); await shot(inside); await click('.ekback'); await wait(350); } await click('.ekback'); ok(await on('map'), `${at}: back from ${id}`); await wait(400); }
  await click('.ek-s'); ok(await on('viewer'), at + ': a surprise'); await wait(300); await p.evaluate(`__app.go('home')`); await wait(1900); ok(await p.evaluate(`document.querySelector('#encyk .play').childElementCount`) === 0, at + ': nothing is left behind');
  fails.push(...errs.map(e => `${at}: ${e}`)); await ctx.close();
})).catch(e => fails.push('stopped: ' + String(e).slice(0, 300)));
await b.close(); server.close();
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ${fails.slice(0, 40).join('\n  ')}` : `PASS encyk: ${checks} checks`); process.exit(fails.length ? 1 : 0);
