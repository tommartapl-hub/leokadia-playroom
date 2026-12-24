// Find Leokadia: opens every scene that is built (or only --scene=poland,london), takes screenshots zoomed out and zoomed in, and plays it through
// (pan, pinch-free zoom, a drag that must NOT count as a tap, every item tapped, Leokadia, the list, the hint).
// Run: node tests/find.ts [WxH ...]   (default: tablet landscape, tablet portrait, phone)
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { FIND_PAGES } from '../src/content/find-words.ts';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';

const sizes = process.argv.slice(2).filter(s => /^\d+x\d+$/.test(s)).map(s => s.split('x').map(Number) as [number, number]);
const VIEWS = sizes.length ? sizes : [[1024, 768], [768, 1024], [412, 915], [1920, 1080]] as [number, number][];
const { url, server } = await serve();
const b = await launch();
let fails = 0;
const fail = (m: string) => { fails++; console.log('  FAIL ' + m); };

// The play area never scrolls, so everything must be on screen, below the header, not overlapping, with no cut-off words.
const FIT_JS = `window.__fit = (sel, extra) => {
  const out = [], bar = document.querySelector('.screen.on .pill, .on .pill'), top = bar ? bar.getBoundingClientRect().bottom : 0;
  const es = [...document.querySelectorAll(sel)], rs = es.map(e => e.getBoundingClientRect());
  es.forEach((e, i) => { const r = rs[i], n = (e.textContent || '').trim().slice(0, 24);
    if (r.top < top - 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) out.push('off screen: ' + n);
    for (const c of e.querySelectorAll('span,small,svg,.st')) { const q = c.getBoundingClientRect(); if (q.width && !c.closest('.lock,.stamp') && (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.top < r.top - 1 || (c.childElementCount === 0 && c.scrollWidth > c.clientWidth + 1 && c.clientWidth))) { out.push('spills: ' + n); break; } }
    for (let j = 0; j < i; j++) if (r.left < rs[j].right - 1 && rs[j].left < r.right - 1 && r.top < rs[j].bottom - 1 && rs[j].top < r.bottom - 1) out.push('overlap: ' + n); });
  if (!es.length) out.push('nothing matches ' + sel);
  return out;
}`;

const only = process.argv.find(s => s.startsWith('--scene='))?.slice(8).split(','), built = readdirSync(join(import.meta.dirname, '../src/content/find')).map(f => f.replace('.json', ''));
for (const scene of FIND_PAGES.map(q => q.id).filter(id => built.includes(id) && (!only || only.includes(id)))) for (const [w, h] of VIEWS) {
  const tag = scene === 'poland' ? '' : scene + '-';
  const { ctx, p, errs } = await openApp(b, url, w, h, { touch: true });
  // Keep the test silent: no device voice, no clips out of the laptop speakers.
  await p.evaluate(() => { try { speechSynthesis.cancel(); (speechSynthesis as any).speak = () => {}; } catch { /* none */ } HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; });
  await p.addScriptTag({ content: TAP_JS }); await p.addScriptTag({ content: FIT_JS });
  await p.evaluate(() => { const a = (window as any).__app; a.hooks.celebrate = async () => true; });
  // Home → Explore tab → Find Leokadia → Poland
  await p.waitForTimeout(1200);
  await p.evaluate(() => (window as any).__app.walk(3));
  await p.waitForTimeout(400);
  await p.waitForSelector('[data-game="findmap"]', { timeout: 5000 });
  await p.waitForTimeout(900);
  await p.evaluate(() => (window as any).__tap('[data-game="findmap"]'));
  await p.waitForFunction(() => (window as any).__app.current === 'findmap', null, { timeout: 10000 });
  await p.waitForTimeout(900);
  await p.screenshot({ path: join(SHOTS, `find-pages-${w}x${h}.png`) });
  for (const m of await p.evaluate(() => (window as any).__fit('.fl-page'))) fail(`${scene} ${w}x${h}: pages ${m}`);
  await p.evaluate(i => (window as any).__tap(document.querySelectorAll('.fl-page')[i]), FIND_PAGES.findIndex(q => q.id === scene));
  await p.waitForFunction(() => (window as any).__app.current === 'findscene', null, { timeout: 20000 });
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(SHOTS, `find-${tag}out-${w}x${h}.png`) });
  await p.waitForTimeout(1800);
  await p.screenshot({ path: join(SHOTS, `find-${tag}start-${w}x${h}.png`) });

  const view = p.locator('.fl-view');
  const box = (await view.boundingBox())!;
  const cam = () => p.evaluate(() => { const m = /translate\(([-\d.e+]+)px, ?([-\d.e+]+)px\) scale\(([-\d.e+]+)\)/.exec((document.querySelector('.fl-world') as HTMLElement).style.transform)!; return { x: +m[1], y: +m[2], s: +m[3] }; });
  // A drag over an item must move the scene and must NOT find the item.
  const before = await cam();
  const found0 = await p.evaluate(id => JSON.parse(localStorage.getItem('leokadia-find') || '{}')[id]?.f?.length || 0, scene);
  await p.evaluate(([x, y]) => {
    const v = document.querySelector('.fl-view')!, base = { bubbles: true, pointerId: 3, isPrimary: true, pointerType: 'touch' } as PointerEventInit;
    v.dispatchEvent(new PointerEvent('pointerdown', { ...base, clientX: x, clientY: y }));
    for (let i = 1; i <= 10; i++) v.dispatchEvent(new PointerEvent('pointermove', { ...base, clientX: x - i * 14, clientY: y - i * 6 }));
    v.dispatchEvent(new PointerEvent('pointerup', { ...base, clientX: x - 140, clientY: y - 60 }));
  }, [box.x + box.width / 2, box.y + box.height / 2]);
  const after = await cam();
  if (Math.abs(after.x - before.x) < 20 && Math.abs(after.y - before.y) < 20) fail(`${scene} ${w}x${h}: drag did not pan`);
  const found1 = await p.evaluate(id => JSON.parse(localStorage.getItem('leokadia-find') || '{}')[id]?.f?.length || 0, scene);
  if (found1 !== found0) fail(`${scene} ${w}x${h}: a drag counted as a tap`);

  // The buttons: closer, further, and a hint that flies to something still hidden and makes it sparkle.
  const s0 = (await cam()).s; await p.evaluate(() => (window as any).__tap('.fl-plus')); await p.waitForTimeout(600); const s1 = (await cam()).s; await p.evaluate(() => (window as any).__tap('.fl-minus')); await p.waitForTimeout(600); const s2 = (await cam()).s;
  if (!(s1 > s0 * 1.05 && s2 < s1 * 0.95)) fail(`${scene} ${w}x${h}: the zoom buttons (${[s0, s1, s2].map(n => n.toFixed(2))})`);
  await p.evaluate(() => (window as any).__tap('.fl-hint')); await p.waitForSelector('.fl-sparkle', { state: 'attached', timeout: 4000 }).catch(() => fail(`${scene} ${w}x${h}: the hint showed nothing`));
  if (!await p.evaluate(() => { const e = document.querySelector('.fl-sparkle'); if (!e) return true; const q = e.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; return x > 0 && x < innerWidth && y > 0 && y < innerHeight; })) fail(`${scene} ${w}x${h}: the hint is off the screen`);

  // Close-ups: fly the camera to a spot at a comfortable zoom (as a child would after pinching in).
  const leo = (await p.evaluate(() => (window as any).__findThings())).find((t: any) => t.k === 'leokadia');
  for (const [wx, wy, name] of [[leo.x, leo.y, 'leokadia'], [2700, 1900, 'park'], [1500, 1450, 'middle']] as [number, number, string][]) {
    await p.evaluate(([x, y]) => (window as any).__findFly(x, y, 1.1), [wx, wy]);
    await p.waitForTimeout(600);
    await p.waitForFunction(x => { const s = (window as any).__findSharp(); return s && Math.abs(s.x + s.w / 2 - x) <= s.w / 2 && s.k >= 1.05; }, wx, { timeout: 2000 }).catch(() => {});     // it is sharpened a few pieces at a time
    const sharp = await p.evaluate(() => (window as any).__findSharp());
    if (!sharp || Math.abs(sharp.x + sharp.w / 2 - wx) > sharp.w / 2 || sharp.k < 1.05) fail(`${scene} ${w}x${h}: ${name} was not drawn sharp (${JSON.stringify(sharp)})`);
    await p.screenshot({ path: join(SHOTS, `find-${tag}zoom-${name}-${w}x${h}.png`) });
  }
  // Somebody in the crowd does something funny when tapped, and it stops again by itself.
  const crowd = await p.evaluate(() => { const c = (window as any).__findThings().filter((t: any) => t.k === 'crowd'); return { n: c.length, one: c[Math.floor(c.length / 2)] }; });
  if (crowd.n < 200) fail(`${scene} ${w}x${h}: only ${crowd.n} in the crowd`);
  await p.evaluate(t => (window as any).__findFly(t.x, t.y, 1.1), crowd.one); await p.waitForTimeout(500);
  const foundB = await p.evaluate(who => {      // where that person really is: near an edge the camera can't put them in the middle
    const m = /translate\(([-\d.e+]+)px, ?([-\d.e+]+)px\) scale\(([-\d.e+]+)\)/.exec((document.querySelector('.fl-world') as HTMLElement).style.transform)!; document.querySelectorAll('.fl-puff').forEach(e => e.remove());
    const r = document.querySelector('.fl-view')!.getBoundingClientRect(), v = document.querySelector('.fl-view')!, o = { bubbles: true, pointerId: 5, isPrimary: true, pointerType: 'touch', clientX: r.left + +m[1] + who.x * +m[3], clientY: r.top + +m[2] + who.y * +m[3] } as PointerEventInit; v.dispatchEvent(new PointerEvent('pointerdown', o)); v.dispatchEvent(new PointerEvent('pointerup', o)); return (window as any).__findMoving() > 0 && !document.querySelector('.fl-puff'); }, crowd.one);
  if (!foundB) fail(`${scene} ${w}x${h}: nobody moved when tapped`);
  await p.evaluate(() => (window as any).__findFly(1800, 1250, 0.01));
  await p.waitForTimeout(200);
  await p.screenshot({ path: join(SHOTS, `find-${tag}out-${w}x${h}.png`) });
  // Tap every item where it is drawn (zoomed out, so this also checks the minimum tap size), then Leokadia.
  const things = await p.evaluate(() => (window as any).__findThings());
  for (const t of things.filter((t: any) => t.k.startsWith('item:') || t.k === 'leokadia')) {
    const ok = await p.evaluate(async (t: any) => {
      const at = () => { const m = /translate\(([-\d.e+]+)px, ?([-\d.e+]+)px\) scale\(([-\d.e+]+)\)/.exec((document.querySelector('.fl-world') as HTMLElement).style.transform)!; return +m[1] + t.x * +m[3]; };
      if (at() < 20 || at() > innerWidth - 20) { await (window as any).__findFly(t.x, t.y, 0.01); }   // off the side of an upright screen: move there first
      const v = document.querySelector('.fl-view') as HTMLElement, r = v.getBoundingClientRect();
      const world = document.querySelector('.fl-world') as HTMLElement;
      const m = /translate\(([-\d.e+]+)px, ?([-\d.e+]+)px\) scale\(([-\d.e+]+)\)/.exec(world.style.transform)!;
      const x = r.left + +m[1] + t.x * +m[3], y = r.top + +m[2] + t.y * +m[3];
      const base = { bubbles: true, pointerId: 9, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y } as PointerEventInit;
      v.dispatchEvent(new PointerEvent('pointerdown', base)); v.dispatchEvent(new PointerEvent('pointerup', base));
      return true;
    }, t);
    void ok;
    await p.waitForTimeout(120);
  }
  await p.waitForTimeout(500);
  const prog = await p.evaluate(id => JSON.parse(localStorage.getItem('leokadia-find') || '{}')[id], scene);
  if (!prog || prog.f.length !== 15) fail(`${scene} ${w}x${h}: found ${prog ? prog.f.length : 0}/15 by tapping (missing: ${(await p.evaluate(() => (window as any).__findThings())).filter((t: any) => t.k.startsWith('item:') && !prog?.f.includes(t.k.slice(5))).map((t: any) => t.k).join(', ')})`);
  if (!prog || !prog.leo) fail(`${scene} ${w}x${h}: Leokadia not found by tapping`);
  // Everything is still found after closing the app and opening it again, and the list opens and closes.
  await p.waitForTimeout(400); await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 20000 });
  await p.evaluate(() => { const a = (window as any).__app; a.hooks.skipIntro = true; a.hooks.celebrate = async () => true; HTMLMediaElement.prototype.play = function () { return Promise.resolve(); }; try { (speechSynthesis as any).speak = () => {}; } catch { /* none */ } });
  await p.addScriptTag({ content: TAP_JS }); await p.addScriptTag({ content: FIT_JS });
  await p.evaluate(() => (window as any).__app.go('findmap')); await p.waitForTimeout(1300);
  await p.evaluate(i => (window as any).__tap(document.querySelectorAll('.fl-page')[i]), FIND_PAGES.findIndex(q => q.id === scene));
  await p.waitForFunction(() => (window as any).__app.current === 'findscene', null, { timeout: 20000 }); await p.waitForTimeout(1500);
  const listOpen = () => p.evaluate(() => !(document.querySelector('.fl-list') as HTMLElement).hidden);
  await p.evaluate(() => (window as any).__tap('.fl-tab')); await p.waitForTimeout(500); if (!await listOpen()) fail(`${scene} ${w}x${h}: the list did not open`);
  await p.evaluate(() => (window as any).__tap('.fl-tab')); await p.waitForTimeout(500); if (await listOpen()) fail(`${scene} ${w}x${h}: the list did not close`);
  // Open the list and photograph it
  await p.evaluate(() => (window as any).__tap('.fl-tab'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: join(SHOTS, `find-${tag}list-${w}x${h}.png`) });
  for (const m of await p.evaluate(() => (window as any).__fit('.fl-card, .fl-reset, .fl-tab'))) fail(`${scene} ${w}x${h}: list ${m}`);
  const tabTxt = await p.locator('.fl-count').textContent();
  if (tabTxt !== '15/15') fail(`${scene} ${w}x${h}: tab says ${tabTxt}`);
  // Tap targets at least 48 px on screen: hint, zoom, tab, cards
  const small = await p.evaluate(() => [...document.querySelectorAll<HTMLElement>('.fl-zoom .round, .fl-hint, .fl-tab, .fl-card, .fl-reset, [data-home]')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.width < 48 || r.height < 48); }).map(e => e.className));
  if (small.length) fail(`${scene} ${w}x${h}: small buttons ${small.join(', ')}`);
  await p.waitForTimeout(3500);
  if (errs.length) fail(`${scene} ${w}x${h}: ${errs.join(' | ')}`);
  console.log(`${scene} ${w}x${h}: ${prog ? prog.f.length : 0}/15 + Leokadia ${prog?.leo ? 'yes' : 'no'}, done ${prog?.done ? 'yes' : 'no'}`);
  await ctx.close();
}
await b.close(); await server.close();
console.log(fails ? `FAIL: ${fails}` : 'PASS: Find Leokadia');
process.exit(fails ? 1 : 0);
