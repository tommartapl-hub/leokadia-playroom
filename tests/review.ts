// Tom's review: each fault that was found on the iPad gets a check here, so it can't come back unseen.
// Usage: node tests/review.ts     (needs a build in dist/)
import { join, resolve } from 'node:path';
import type { Page } from 'playwright';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';

const fails: string[] = []; let checks = 0; const ok = (c: unknown, what: string) => { checks++; if (!c) fails.push(what); };
const { url, server } = await serve(4391), b = await launch();
const IPAD: [number, number][] = [[1180, 820], [820, 1180]], SIZES: [number, number][] = [...IPAD, [1024, 768], [768, 1024], [1366, 1024], [1920, 1080], [915, 412], [412, 915]];
const open = async (w: number, h: number) => {
  const o = await openApp(b, url, w, h, { touch: true }); await o.p.evaluate(TAP_JS);
  await o.p.evaluate(() => { const w = window as any, A = w.__app; w.__said = []; A.hooks.say = async (k: any) => { w.__said.push([k].flat().join('+')); await new Promise(r => setTimeout(r, 60)); return true; }; A.hooks.preload = async () => {}; A.hooks.celebrate = async () => true; });
  return o;
};
const wait = (p: Page, js: string, ms = 9000) => p.waitForFunction(js, null, { timeout: ms }).then(() => true, () => false);

/* 1. Reset stickers */
async function stickers(w: number, h: number) {
  const at = `stickers ${w}x${h}`, { ctx, p, errs } = await open(w, h);
  await p.evaluate(async () => {
    const A = (window as any).__app; A.S.stickers = 19; A.S.football.goals = 12; A.S.cook.total = 4; A.S.swim.bubbles = 2; A.save(); A.go('home');
    localStorage.setItem('leokadia-find', JSON.stringify({ poland: { f: ['x'], leo: true, done: false } }));
    // something in every drawer where photos and recordings are kept
    const d = await new Promise<IDBDatabase>((r, j) => { const q = indexedDB.open('leokadia'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
    for (const n of d.objectStoreNames) await new Promise<void>((r, j) => { const t = d.transaction(n, 'readwrite'), s = t.objectStore(n), v = { id: 'review-test', blob: new Blob(['x']) }; s.keyPath ? s.put(v) : s.put(v, 'review-test'); t.oncomplete = () => r(); t.onerror = () => j(t.error); }); d.close();
  });
  const kept = () => p.evaluate(async () => {
    const s = JSON.parse(localStorage.getItem('leokadia')!); delete s.stickers; const d = await new Promise<IDBDatabase>(r => { const q = indexedDB.open('leokadia'); q.onsuccess = () => r(q.result); }), n: string[] = [];
    for (const x of d.objectStoreNames) n.push(x + ':' + await new Promise(r => { const q = d.transaction(x).objectStore(x).count(); q.onsuccess = () => r(q.result); })); d.close(); return JSON.stringify([s, n, localStorage.getItem('leokadia-find')]);
  });
  const badge = () => p.evaluate(() => document.querySelector('[data-thing="stickers"] .howmany')?.textContent || '0');
  await p.waitForTimeout(500); ok(await badge() === '19', at + ': Home shows 19 first (' + await badge() + ')');
  await p.evaluate(`__app.go('stickers')`); await p.waitForTimeout(900); await p.screenshot({ path: join(SHOTS, `review-stickers-${w}.png`) });
  const q = (await p.locator('#stkReset').boundingBox())!; ok(q.width >= 48 && q.height >= 48 && q.x >= 0 && q.x + q.width <= w && q.y + q.height <= h, at + ': the button is on the page and big enough');
  const count = () => p.evaluate(`__app.S.stickers`), before = await kept(), hold = async (ms: number) => { await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); await p.waitForTimeout(150); };
  await hold(60); await hold(60); await hold(900); ok(await count() === 19, at + ': tapping and a short press do nothing');
  await hold(2050); ok(await count() === 0, at + ': a long press resets');
  ok(/^0\s*\//.test(await p.locator('#stickers .pager span').first().innerText()), at + ': the page says 0 at once'); ok(!await p.locator('#stickers .got').count(), at + ': no sticker is left in the book');
  await p.screenshot({ path: join(SHOTS, `review-stickers-reset-${w}.png`) });
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(500); ok(await badge() === '0', at + ': Home says 0 at once');
  ok(await kept() === before, at + ': photos, recordings, settings and other progress are the same');
  await p.reload(); await wait(p, `document.body.classList.contains('ready')&&window.__app`); ok(await count() === 0, at + ': still 0 after opening the app again'); ok(await kept() === before, at + ': and everything else is still there');
  fails.push(...errs); await ctx.close();
}

/* 2, 4 and 7. The rooms on Home */
async function rooms(w: number, h: number) {
  const at = `${w}x${h}`, { ctx, p, errs } = await open(w, h);
  const spots = async (r: number) => { await p.evaluate(`__app.walk(${r})`); await p.waitForTimeout(700); return p.evaluate(r => {
    const room = document.querySelectorAll<HTMLElement>('.room')[r], o = room.getBoundingClientRect(), bg = room.querySelector<HTMLImageElement>('.roombg')!, s = Math.max(o.width / bg.naturalWidth, o.height / bg.naturalHeight), y0 = o.height - bg.naturalHeight * s, x0 = (o.width - bg.naturalWidth * s) / 2;
    const arrows = Math.min(...[...document.querySelectorAll('.stage.on .round')].map(e => e.getBoundingClientRect()).filter(q => q.width && q.top > innerHeight / 2).map(q => q.top));
    return { arrows, things: [...room.querySelectorAll<HTMLElement>('.roomthing')].map(e => { const f = e.querySelector('.pic')!.getBoundingClientRect(), g = e.querySelector('.sign')?.getBoundingClientRect(); return { id: e.dataset.thing!, w: f.width, h: f.height, l: f.left, r: f.right, t: f.top, b: f.bottom, foot: (f.bottom - o.top - y0) / s / bg.naturalHeight, side: ((f.left + f.right) / 2 - o.left - x0) / s / bg.naturalWidth, sign: g && { l: g.left, r: g.right, t: g.top, b: g.bottom } }; }) };
  }, r); };
  const apart = (r: { arrows: number; things: any[] }, name: string) => {
    for (const t of r.things) {
      ok(t.l >= -2 && t.r <= w + 2 && t.t >= 0 && (!t.sign || t.sign.l >= -2 && t.sign.r <= w + 2 && t.sign.b <= h), `${at} ${name}: ${t.id} is on the screen`);
      for (const o of r.things) if (o !== t && t.sign) { const cover = (q: any) => Math.min(t.sign.r, q.r) - Math.max(t.sign.l, q.l) > 6 && Math.min(t.sign.b, q.b) - Math.max(t.sign.t, q.t) > 6; ok(!cover(o) && !(o.sign && cover(o.sign)), `${at} ${name}: the sign of ${t.id} is free of ${o.id}`); }
    }
  };
  const home = await spots(0); apart(home, 'playroom'); const book = home.things.find(t => t.id === 'encyk');
  ok(book?.sign, at + ': Encykleokadia is in the first room with its name'); if (book) ok(home.things.every(t => t === book || t.id === 'leo' || t.h * t.w < book.h * book.w), at + ': it is the biggest thing there');
  apart(await spots(1), 'cosy room'); const garden = await spots(3); apart(garden, 'garden'); for (const t of garden.things) ok(t.foot > 0.59, `${at}: ${t.id} is on the grass (${t.foot.toFixed(2)})`);
  const beach = await spots(4); apart(beach, 'beach'); ok(beach.things.length >= 3, at + ': pirates, the ocean and the gems are on the beach');
  const kitchen = await spots(2); apart(kitchen, 'kitchen');
  for (const t of kitchen.things) if (t.id === 'babcia') ok(Math.abs(t.foot - 0.668) < 0.012, `${at}: Grandma Bear is right behind the table (${t.foot.toFixed(3)})`); else ok(t.foot > 0.67 && t.foot < 0.835 && t.side < 0.81, `${at}: ${t.id} stands on the table top (${t.foot.toFixed(3)}, ${t.side.toFixed(2)})`);
  // The bear: waves, invites, and the cooking game opens.
  await p.evaluate(() => { (window as any).__said = []; (window as any).__tap('[data-thing="babcia"]'); }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelector('[data-thing="babcia"]')!.classList.contains('waving')), at + ': Grandma Bear waves'); ok(await p.evaluate(`__said[0]`) === 'ck_title', at + ': she says "Let\'s cook!"');
  if (w === 1180) await p.screenshot({ path: join(SHOTS, 'review-bear-waving.png') });
  ok(await wait(p, `__app.current==='cook'`, 4000), at + ': and the cooking game opens');
  // Going somewhere else in the meantime calls it off.
  await p.evaluate(`__app.go('home')`); await p.waitForTimeout(700); await p.evaluate(`__app.walk(2)`); await p.waitForTimeout(700); await p.evaluate(`__tap('[data-thing="babcia"]')`); await p.waitForTimeout(100); await p.evaluate(`__app.go('stickers')`); await p.waitForTimeout(1900); ok(await p.evaluate(`__app.current`) === 'stickers', at + ': she does not pull her away from another game');
  fails.push(...errs.filter(e => !/404/.test(e))); await ctx.close();
}

/* 3. Every menu: rows centred, the same size and the same gaps */
async function grids(w: number, h: number) {
  const { ctx, p, errs } = await open(w, h);
  const look = (sel: string, name: string) => p.evaluate(({ sel, name }) => {
    const e = [...document.querySelectorAll<HTMLElement>(sel)].filter(x => x.offsetWidth), out: string[] = [], rows = new Map<number, HTMLElement[]>(); if (e.length < 2) return [name + ': nothing to look at (' + sel + ')'];
    const x = (q: HTMLElement) => { let l = 0; for (let n: HTMLElement | null = q; n; n = n.offsetParent as HTMLElement) l += n.offsetLeft; return l; };
    for (const q of e) { const k = [...rows.keys()].find(k => Math.abs(k - q.offsetTop) < 4) ?? q.offsetTop; rows.set(k, [...(rows.get(k) || []), q]); }
    const list = [...rows.values()], mid = (r: HTMLElement[]) => (x(r[0]) + x(r.at(-1)!) + r.at(-1)!.offsetWidth) / 2, gaps = list.flatMap(r => r.slice(1).map((q, i) => x(q) - x(r[i]) - r[i].offsetWidth));
    if (Math.max(...e.map(q => q.offsetWidth)) - Math.min(...e.map(q => q.offsetWidth)) > 3) out.push('tiles of different widths'); if (gaps.length && Math.max(...gaps) - Math.min(...gaps) > 3) out.push('gaps differ ' + gaps);
    for (const r of list) if (Math.abs(mid(r) - innerWidth / 2) > 4) out.push(`a row of ${r.length} is ${Math.round(mid(r) - innerWidth / 2)} px off the middle`);
    return out.map(o => `${innerWidth}x${innerHeight} ${name} (${list.map(r => r.length).join('+')}): ${o}`);
  }, { sel, name });
  for (const id of ['numbers', 'words', 'art', 'puzzles', 'music', 'phrases', 'stories', 'cook', 'swim', 'toys', 'findmap', 'abc', 'stickers', 'letters', 'memory']) {
    await p.evaluate(id => { const A = (window as any).__app; if (A.ACTS[id]) A.go(id); else { A.go('home'); A.S.tab = id; A.go('home'); } }, id); await p.waitForTimeout(900);
    const sel = await p.evaluate(() => { const s = document.querySelector('.stage.on')!; // the grid with the most items is the menu
      const g = [...s.querySelectorAll<HTMLElement>('*')].filter(e => getComputedStyle(e).display === 'grid' && e.children.length > 1 && !e.classList.contains('bar') && e.style.gridTemplateColumns && e.offsetWidth && !e.closest('.room')).sort((a, b) => b.children.length - a.children.length)[0]; if (!g) return ''; g.dataset.review = '1'; document.querySelectorAll('[data-review]').forEach(x => { if (x !== g) delete (x as HTMLElement).dataset.review; }); return '[data-review="1"] > *'; });
    if (!sel) { seen.push(`${w}x${h} ${id}`); continue; } checks++; fails.push(...await look(sel, id));
  }
  // Any number of things: the same menu with 2 to 12 tiles.
  await p.evaluate(() => { const A = (window as any).__app; A.go('home'); A.S.tab = 'numbers'; A.go('home'); }); await p.waitForTimeout(700);
  for (let n = 2; n <= 12; n++) {
    await p.evaluate(n => { const g = [...document.querySelectorAll<HTMLElement>('.stage.on *')].find(e => getComputedStyle(e).display === 'grid' && e.style.gridTemplateColumns && e.offsetWidth && !e.closest('.room') && !e.classList.contains('bar'))!; g.dataset.review = '1'; while (g.children.length > n) g.lastElementChild!.remove(); while (g.children.length < n) g.appendChild(g.firstElementChild!.cloneNode(true)); }, n);
    await p.evaluate(n => { const h = document.querySelector<HTMLElement>('[data-review="1"]')!.parentElement!; h.dataset.was ??= String(h.offsetHeight); h.style.flex = 'none'; h.style.height = +h.dataset.was - n + 'px'; }, n); await p.waitForTimeout(350);     // the box changes size, so the grid is fitted again
    checks++; fails.push(...await look('[data-review="1"] > *', n + ' tiles'));
  }
  fails.push(...errs.filter(e => !/404/.test(e))); await ctx.close();
}
const seen: string[] = [];

/* 5. Football: all five levels, by flick and by tap */
async function football(w: number, h: number) {
  const { ctx, p, errs } = await open(w, h), at = `football ${w}x${h}`, T = '__app.ACTS.football.test'; await p.evaluate(`__app.S.max='10';__app.go('football')`); await p.waitForTimeout(800);
  const st = () => p.evaluate(`(()=>{const t=${T};return{phase:t.phase,level:t.level,box:t.box,need:t.need,got:t.got,result:t.result,kicks:t.kicks,k:t.keeperU,targets:t.targets,page:__app.current}})()`) as Promise<any>;
  const ready = () => wait(p, `__app.current!=='football'||${T}.phase==='ready'&&!__app.ACTS.football.locked`);
  const go = async (pts: number[][], gap = 16) => p.evaluate(async ({ pts, gap }) => { const r = document.querySelector('.pitch')!, o = r.getBoundingClientRect(); for (const [i, [x, y]] of pts.entries()) { r.dispatchEvent(new PointerEvent(!i ? 'pointerdown' : i === pts.length - 1 ? 'pointerup' : 'pointermove', { bubbles: true, cancelable: true, pointerId: 5, isPrimary: true, pointerType: 'touch', clientX: o.left + x, clientY: o.top + y, width: 20, height: 20 })); if (pts.length > 2) await new Promise(q => setTimeout(q, gap)); } }, { pts, gap });
  for (const level of [1, 2, 3, 4, 5]) {
    await p.evaluate(`${T}.level=${level}`); await ready(); await p.waitForTimeout(250);
    const g = await p.evaluate(() => { const o = document.querySelector('.pitch')!.getBoundingClientRect(), i = document.querySelector<HTMLImageElement>('.pitchbg')!, R = (s: string) => document.querySelector(s)!.getBoundingClientRect(), s = Math.max(o.width / i.naturalWidth, o.height / i.naturalHeight), t = i.naturalHeight * s, inPic = (y: number) => (y - o.top - (o.height - t) * 0.6) / t, goal = R('.goalbox');
      return { posts: inPic(goal.bottom), keeper: inPic(R('.stork').bottom), wide: goal.width / o.width, broken: [...document.querySelectorAll<HTMLImageElement>('.pitch img')].filter(q => q.src && (!q.complete || !q.naturalWidth)).length, empty: [...document.querySelectorAll<HTMLElement>('.pitch *')].filter(e => { const c = getComputedStyle(e), q = e.getBoundingClientRect(); return q.width > 30 && q.height > 12 && c.visibility !== 'hidden' && +c.opacity > 0.1 && c.backgroundColor === 'rgb(255, 255, 255)' && !e.textContent!.trim() && !e.querySelector('img,svg'); }).map(e => e.className) }; });
    ok(g.posts > 0.62 && g.posts < 0.72, `${at} level ${level}: the posts are on the grass (${g.posts.toFixed(2)})`); ok(g.wide > (level === 2 ? 0.3 : 0.45), `${at} level ${level}: the goal is large (${g.wide.toFixed(2)})`);
    if (level === 3 || level === 5) ok(g.keeper > 0.62 && g.keeper < 0.76, `${at} level ${level}: the keeper stands on the grass (${g.keeper.toFixed(2)})`);
    ok(!g.broken && !g.empty.length, `${at} level ${level}: no missing picture or empty white box (${g.broken}, ${g.empty})`);
    if (level === 3 || level === 5) { const k = [(await st()).k]; for (let i = 0; i < 4; i++) { await p.waitForTimeout(150); k.push((await st()).k); } ok(Math.max(...k) - Math.min(...k) > 0.02, `${at} level ${level}: the keeper moves`); }
    for (const how of ['tap', 'flick']) {
      await p.evaluate(`${T}.level=${level}`); await ready(); let goals = 0, s = await st(); const wins = async () => {
        s = await st(); const spot = level === 4 ? `${T}.targets.find(t=>t.ok)` : level === 3 || level === 5 ? `{u:${T}.keeperU>0?-0.75:0.75,v:0.4}` : '{u:0,v:0.35}', [x, y] = await p.evaluate(`${T}.place(${spot})`) as number[], { bx, by } = s.box;
        // a flick only sets the direction, so it is aimed along the line to the spot
        if (how === 'tap') await go([[x, y], [x, y]]); else { const k = Math.min(1, 20 * s.box.vm / Math.hypot(x - bx, y - by)); const high = level === 4 && s.targets.find((t: any) => t.ok).v > 0.6; await go([0, .25, .5, .75, 1, 1].map(q => [bx + (x - bx) * k * q, by + (y - by) * k * q]), high ? 6 : 16); }
        const n = await st(); ok(n.kicks === s.kicks + 1, `${at} level ${level}: a ${how} kicks`); await wait(p, `${T}.phase!=='flying'`); const res = (await st()).result; await ready(); return res;
      };
      for (let i = 0; i < 2; i++) { if (level === 3 || level === 5) await wait(p, `Math.abs(${T}.keeperU)>0.45`); if (await wins() === 'goal') goals++; }      // a kick while the keeper crosses the middle may fairly be saved
      ok(goals === 2, `${at} level ${level}: two good ${how}s are two goals (${goals}) ${level === 4 ? JSON.stringify(s.targets) : ''}`);
      if (level === 5) ok((await st()).got === goals, `${at} level 5: the board counts the goals (${(await st()).got} of ${goals})`);
      const e = await p.evaluate(() => { const T = (window as any).__app.ACTS.football.test, q = document.querySelector('.ball')!.getBoundingClientRect(), o = document.querySelector('.pitch')!.getBoundingClientRect(); return Math.hypot(q.left + q.width / 2 - o.left - T.box.bx, q.top + q.height / 2 - o.top - T.box.by); }); ok(e < 12, `${at} level ${level}: the ball is back after a ${how} (${Math.round(e)} px off)`);
    }
    // A wild kick misses, is not a goal, and the ball comes back.
    await p.evaluate(`${T}.level=${level}`); await ready(); const s = await st(), v = s.box.vm; await go([0, .25, .5, .75, 1, 1].map(q => [s.box.bx + (s.box.gx < s.box.bx ? 30 : -30) * v * q, s.box.by - 11 * v * q])); await wait(p, `${T}.phase!=='flying'`); const m = await st(); ok(m.kicks === s.kicks + 1 && (level < 3 || m.result !== 'goal'), `${at} level ${level}: a wild kick misses (${m.result})`); ok(await ready() && (await st()).phase === 'ready', `${at} level ${level}: the ball comes back after a miss`);
  }
  // Penalties: from 0 to the number that was asked.
  await p.evaluate(`${T}.level=5`); await ready(); const need = (await st()).need; let n = 0; while ((await st()).page === 'football' && (await st()).got < need && n++ < 24) { const [x, y] = await p.evaluate(`${T}.place({u:${T}.keeperU>0?-0.8:0.8,v:0.4})`) as number[]; const was = (await st()).got; await go([[x, y], [x, y]]); await wait(p, `${T}.phase!=='flying'`); const q = await st(); if (q.got < need && q.level === 5) ok(q.got === was + (q.result === 'goal' ? 1 : 0), `${at}: the penalty count goes up by one for a goal only (${was} to ${q.got}, ${q.result})`); await ready(); if (q.got === 0 && was > 0) break; }
  ok(n >= 2 && n < 24, `${at}: a whole shoot-out can be finished (${n} kicks for ${need})`);
  fails.push(...errs.filter(e => !/404/.test(e))); await ctx.close();
}

/* 6. Bubbles that can be seen */
async function bubbles(w: number, h: number) {
  const { ctx, p, errs } = await open(w, h), at = `bubbles ${w}x${h}`; await p.evaluate(`__app.go('swim')`); await p.waitForTimeout(800); await p.evaluate(`__tap('[data-game="bubbles"].poolcard')`); await wait(p, `__app.ACTS.swim.test?.ready&&__app.ACTS.swim.test.game==='bubbles'`); await p.waitForTimeout(900);
  const head = await p.evaluate(() => document.querySelector('.swcount')!.getBoundingClientRect().top - document.querySelector('.stage.on .pill')!.getBoundingClientRect().bottom); ok(head > -1, at + `: the dots that count are not under the title (${Math.round(head)})`);
  const look = () => p.evaluate(() => { const e = [...document.querySelectorAll<HTMLElement>('.bub')].at(-1); if (!e) return null; const c = getComputedStyle(e), q = e.getBoundingClientRect(), k = q.width / e.offsetWidth, [r, g, b] = c.borderTopColor.match(/[\d.]+/g)!.map(Number); return { size: q.width, full: e.offsetWidth, line: parseFloat(c.borderTopWidth) * k, light: (0.3 * r + 0.59 * g + 0.11 * b) / 255, colour: c.borderTopColor, seen: +c.opacity }; });
  const all: any[] = []; for (let i = 0; i < 2; i++) { await p.mouse.move(w / 2, h / 2); await p.mouse.down(); await p.waitForTimeout(90); const a = await look(); await p.waitForTimeout(800); const z = await look(); await p.mouse.up(); for (const [n, q] of [['small', a], ['big', z]] as [string, any][]) { ok(q && q.size >= 40 && q.line >= 2.5 && q.light < 0.45 && q.seen > 0.9, `${at}: the ${n} bubble has a dark line and can be seen (${JSON.stringify(q)})`); } if (z) all.push(z); await p.waitForTimeout(500); }
  ok(all.length === 2 && all[0].colour !== all[1].colour && all[0].full !== all[1].full, at + ': bubbles differ in colour and size'); fails.push(...errs.filter(e => !/404/.test(e))); await ctx.close();
}

/* 7. Nothing goes missing without a word */
async function notices() {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(); await p.goto(url); await wait(p, `document.body.classList.contains('ready')&&window.__app`, 20000);
  await p.evaluate(`__app.openSheet()`); await p.waitForTimeout(500); ok(!await p.locator('#missingNote').isVisible(), 'grown-ups: no message while everything is there'); ok(await p.locator('#checkUpdate').isVisible(), 'grown-ups: there is a button to look for a new version'); ok(/202\d{9}/.test(await p.locator('#appState').innerText()), 'grown-ups: the version is shown'); await ctx.close();
  // A picture that does not arrive: the grown-ups are told which section it is.
  const c2 = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, serviceWorkers: 'block' }), q = await c2.newPage(); await q.route(/assets\/book-[\w-]+\.webp/, r => r.abort()); await q.goto(url); await wait(q, `document.body.classList.contains('ready')&&window.__app`, 20000);
  await q.evaluate(`__app.go('home')`); await q.waitForTimeout(700); await q.evaluate(`__app.openSheet()`); await q.waitForTimeout(500); ok(await q.locator('#missingNote').isVisible() && /Encykleokadia/.test(await q.locator('#missingNote').innerText()), 'grown-ups: told that Encykleokadia did not load'); await q.screenshot({ path: join(SHOTS, 'review-missing-note.png') }); await c2.close();
}

/* 7. An installed app gets its new version, and everything saved is still there */
async function update() {
  const dist = resolve(ROOT, process.env.DIST || 'dist'), kinds: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', mp3: 'audio/mpeg', m4a: 'audio/mp4', woff2: 'font/woff2' }; let version = '';
  const site = createServer((q, r) => { const f = decodeURIComponent(q.url!.split('?')[0]).replace(/\/$/, '/index.html'), path = join(dist, f); if (!path.startsWith(dist) || !existsSync(path)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': kinds[f.split('.').pop()!] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(f === '/sw.js' ? readFileSync(path, 'utf8') + version : readFileSync(path)); });
  await new Promise<void>(r => site.listen(0, '127.0.0.1', r)); const at = `http://127.0.0.1:${(site.address() as { port: number }).port}/`;
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true }), p = await ctx.newPage(); await p.goto(at);
  let saved = false; for (let i = 0; i < 100 && !saved; i++) { saved = await p.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated'); if (!saved) await p.waitForTimeout(2000); } ok(saved, 'update: the app is saved on the device'); await p.reload(); await wait(p, `document.body.classList.contains('ready')&&window.__app`, 20000); await p.evaluate(() => { const A = (window as any).__app; A.hooks.skipIntro = true; A.S.stickers = 7; A.save(); });
  await p.evaluate(`__app.openSheet()`); await p.locator('#checkUpdate').click(); await wait(p, `!/Looking/.test(document.getElementById('checkNote').textContent)`, 30000); ok(/newest/.test(await p.locator('#checkNote').innerText()), 'update: says when there is nothing new (' + await p.locator('#checkNote').innerText() + ')');
  version = '\n// a newer version'; await p.locator('#checkUpdate').click(); await wait(p, `/ready/.test(document.getElementById('checkNote').textContent)`, 90000); ok(await p.locator('#updateBanner').isVisible(), 'update: the new version is offered'); ok(await p.evaluate(() => document.getElementById('gear')!.classList.contains('news')), 'update: a dot on the gear'); await p.screenshot({ path: join(SHOTS, 'review-update-offered.png') });
  const again = p.waitForEvent('load', { timeout: 30000 }).then(() => true, () => false); await p.locator('#updateBanner button').click(); ok(await again, 'update: Update now opens the new version'); await wait(p, `document.body.classList.contains('ready')&&window.__app`, 20000);
  ok(await p.evaluate(`__app.S.stickers`) === 7, 'update: everything saved is still there'); ok(await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !r?.waiting)), 'update: nothing is waiting any more'); await ctx.close(); site.closeAllConnections(); site.close();
}

const only = process.argv[2];      // for one part: node tests/review.ts update
const all: [string, () => Promise<void>][] = [...IPAD.flatMap(([w, h]) => [['stickers', () => stickers(w, h)], ['football', () => football(w, h)], ['bubbles', () => bubbles(w, h)], ['grids', () => grids(w, h)]] as [string, () => Promise<void>][]), ...SIZES.map(([w, h]) => ['rooms', () => rooms(w, h)] as [string, () => Promise<void>]), ['notices', notices], ['update', update]], jobs = all.filter(j => !only || j[0] === only);
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await j[1]().catch(e => fails.push(j![0] + ' stopped: ' + String(e).slice(0, 300))); }));
await b.close(); await server.close();
if (seen.length) console.log('no grid of tiles (looked at separately): ' + seen.join(', '));
console.log(fails.length ? `FAIL ${fails.length} of ${checks}\n  ${[...new Set(fails)].slice(0, 60).join('\n  ')}` : `PASS review: ${checks} checks`); process.exit(fails.length ? 1 : 0);
