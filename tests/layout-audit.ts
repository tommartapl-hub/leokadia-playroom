// Layout audit (ported from the original): every screen and state at the 10 viewports.
// Checks off-screen, clipping, text overflow, overlap, child tap-target size (≥ 9 vmin) and any scrolling.
// Usage: node tests/layout-audit.ts [1920x1080 ...] [--part=1/3]      (needs a build in dist/; the parts can run side by side)
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHOTS, TAP_JS, launch, openApp, serve, viewportsFromArgs } from './lib.ts';

const PHOTO = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#ffb3c1"/><circle cx="200" cy="170" r="90" fill="#f7c3a3"/><rect x="90" y="270" width="220" height="130" rx="60" fill="#6a4dff"/></svg>').toString('base64');
const A = 'const A=window.__app;';
const tapAll = (sel: string) => `document.querySelectorAll('${sel}').forEach(e=>__tap(e))`;
const goto = (id: string, pre = '') => `(async()=>{${A}${pre};await A.go('${id}')})()`;

// [state id, js to reach it, wait ms, keep overlays from previous state]
export const STATES: [string, string | null, number?, boolean?][] = [
  ['start', null, 400],
  ['home-numbers', goto('home', `A.S.tab='numbers'`)], ['home-words', goto('home', `A.S.tab='words'`)], ['home-art', goto('home', `A.S.tab='art'`)], ['home-room', goto('home', `A.S.tab=''`)], ['home-cosy', `${A}A.walk(1)`, 900, true], ['home-kitchen', `${A}A.walk(2)`, 900, true], ['home-garden', `${A}A.walk(3)`, 900, true], ['home-beach', `${A}A.walk(4)`, 900, true], ['findmap', goto('findmap'), 1600],
  ['count', goto('count', `A.S.max='20'`), 1600],
  ['count-mid', `[...document.querySelectorAll('#count .cell')].slice(0,13).forEach(e=>__tap(e))`, 900, true],
  ['count-10', goto('count', `A.S.max='10'`), 1600],
  ['find', goto('find', `A.S.max='20'`), 1600],
  ['howmany', goto('howmany'), 1600],
  ['howmany-tapped', tapAll('#howmany .thing'), 900, true],
  ['train-3', goto('train', `A.trainTest.force=3`), 2200],
  ['train-12', goto('train', `A.trainTest.force=12`), 2200],
  ['train-20', goto('train', `A.trainTest.force=20`), 2200],
  ['train-20-full', `(async()=>{for(let i=0;i<20;i++){__tap('#train .queue button');await new Promise(r=>setTimeout(r,200))}})()`, 5000, true],
  ...[0, 1, 2, 3, 4].map(r => [`bubbles-${[5, 8, 10, 12, 15][r]}`, goto('bubbles', `A.S.max='20';A.ACTS.bubbles.forceRound=${r}`), 1800] as [string, string, number]),
  ['animals-listen', goto('animals', `A.ACTS.animals.mode='listen'`), 1600],
  ['animals-spot', `__tap('#animals .card')`, 900, true],
  ['animals-find', goto('animals', `document.getElementById('spot').hidden=true;A.ACTS.animals.mode='find'`), 1600],
  ['vehicles-listen', goto('vehicles', `A.ACTS.vehicles.mode='listen'`), 1600],
  ['vehicles-find', goto('vehicles', `A.ACTS.vehicles.mode='find'`), 1600],
  ['body', goto('body'), 1600],
  ['food', goto('food'), 1600],
  ['opposites', goto('opposites'), 1600],
  ['colours', goto('colours'), 3200],
  ['shapes', goto('shapes'), 1600],
  ['paint', goto('paint'), 1600],
  ['memory-4', goto('memory', `A.ACTS.memory.forceRound=0`), 1700],
  ['memory-6', goto('memory', `A.ACTS.memory.forceRound=1`), 1700],
  ['memory-6-up', `document.querySelectorAll('#memory .mcard').forEach(c=>c.classList.add('up'))`, 700, true],
  ['family-empty', goto('family'), 1600],
  ['family-4', `(async()=>{${A}for(let i=0;i<4;i++)await A.Photos.put({id:'t'+i,role:['mama','tata','babcia','other'][i],name:i==3?'Ciocia Ania':'',data:'${PHOTO}'});await A.go('family')})()`, 1800],
  ['family-9', `(async()=>{${A}for(let i=4;i<9;i++)await A.Photos.put({id:'t'+i,role:'dziadek',name:'',data:'${PHOTO}'});await A.go('family')})()`, 1800],
  ['family-spot', `__tap('#family .card')`, 900, true],
  ['stickers-p1', `(async()=>{${A}document.getElementById('spot').hidden=true;A.S.stickers=40;A.book.page=0;await A.go('stickers')})()`, 900],
  ['stickers-p2', `${A}A.book.page=1;A.drawStickers()`, 700, true],
  ['abc', goto('abc'), 1600], ['abc-draw', `__tap('[data-letter]')`, 1500, true],
  ['puzzles', goto('puzzles'), 1600], ['puzzles-play', `__tap('[data-puzzle]')`, 1700, true],
  ['guess', goto('guess'), 2200],
  ['music', goto('music'), 1600], ...['band', 'xylo', 'ear'].map(m => ['music-' + m, `(async()=>{${A}await A.go('music');await new Promise(r=>setTimeout(r,700));__tap('[data-music="${m}"]')})()`, 2400] as [string, string, number]),
  ['stories', goto('stories'), 1600], ['stories-page', `__tap('[data-story]')`, 1600, true],
  ['calm', goto('calm'), 1600], ['calm-cloud', `__tap('[data-calm]')`, 1600, true],
  ['phrases', goto('phrases'), 1600], ...['book', 'find', 'put'].map(m => ['phrases-' + m, `(async()=>{${A}await A.go('phrases');await new Promise(r=>setTimeout(r,700));__tap('[data-talk="${m}"]')})()`, 2400] as [string, string, number]),
  ['dino', goto('dino', `A.S.dino.woken=[]`), 1800], ['dino-dig', `__tap('.dnspot.next')`, 1200, true],
  ['dino-valley-8', goto('dino', `A.S.dino.woken=['tricer','trex','stego','giraffa','ankylo','para','spino','raptor'];A.S.dino.level=4`), 1800], ['dino-meet', `__tap('.dnspot.up')`, 3500, true],
  ['dino-ask', `(async()=>{${A}await A.go('dino');await new Promise(r=>setTimeout(r,700));__tap('.dntool.ask')})()`, 2200],
  ['pirate', goto('pirate', `A.S.pirate.isles=['palm','rock']`), 1800], ['pirate-steps', `__tap('.prisle.next')`, 3200, true], ['pirate-coins', `(async()=>{${A}A.S.pirate.level=4;await A.go('home');await A.go('pirate');await new Promise(r=>setTimeout(r,700));__tap('.dntool.ask')})()`, 2200],
  ['ocean', goto('ocean', `A.S.ocean.met=['clown','turtle','seahorse','sword']`), 1800], ['ocean-clean', `__tap('.dntool.clean')`, 1500, true], ['ocean-ask', `(async()=>{${A}A.S.ocean.level=3;await A.go('home');await A.go('ocean');await new Promise(r=>setTimeout(r,700));__tap('.dntool.ask')})()`, 2200],
  ['gems', goto('gems', `A.S.gems.found=['amber','amethyst','gold','emerald','ruby']`), 1800], ['gems-dig', `__tap('.dntool.dig')`, 1500, true], ['gems-ask', `(async()=>{${A}A.S.gems.level=4;await A.go('home');await A.go('gems');await new Promise(r=>setTimeout(r,700));__tap('.dntool.ask')})()`, 2200],
  ['kind', goto('kind', `A.S.kind=['hello','please','thanks','sorry','share','turn','different']`), 1800], ['kind-story', `__tap('.khplant.next')`, 1700, true], ['kind-deed', `__tap('[data-pick="kind"]')`, 1700, true],
  ...[['dice', 4], ['more', 4], ['trail', 5], ['bonds', 4], ['mix', 3], ['hide', 4]].flatMap(([g, top]) => [1, top].map(l => [`${g}-${l}`, goto(String(g), `A.S.think.${g}={level:${l},run:0}`), 1700] as [string, string, number])),
  ['treasures', goto('treasures', `A.S.gems.found=['amber'];A.S.dino.woken=['tricer','trex','stego','giraffa','ankylo','para','spino','raptor']`), 1700],
  ['cheer', `(async()=>{${A}await A.go('home');A.celebrate('count20')})()`, 1400],
  ['pause', goto('pause'), 900],
  ['settings', `(async()=>{${A}await A.go('home');A.openSheet()})()`, 900],
  ['settings-bottom', `document.querySelector('.panel').scrollTop=1e5`, 500, true],
];

const CHECK = () => {
  const $ = (id: string) => document.getElementById(id)!;
  const W = innerWidth, H = innerHeight, vmin = Math.min(W, H) / 100, fails: string[] = [];
  const name = (e: Element) => (e.id ? '#' + e.id : '') + (typeof (e as HTMLElement).className === 'string' && (e as HTMLElement).className ? '.' + (e as HTMLElement).className.trim().split(/\s+/).join('.') : '') + `<${e.tagName.toLowerCase()}>` + (e.textContent && e.textContent.trim().length < 30 ? ` "${e.textContent.trim()}"` : '');
  const sheetOpen = !$('sheet').hidden, spotOpen = !$('spot').hidden, cheerOpen = !$('cheer').hidden;
  const root = sheetOpen ? $('sheet') : spotOpen ? $('spot') : cheerOpen ? $('cheer') : document.querySelector('.stage.on');
  if (!root) return ['no active stage'];
  const visible = (e: Element) => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const skip = (e: Element) => e.closest('.skyfield,.twinkle,.floatup,.shard,.flyword,.train.away,.hole,.yes,.mirror .head,.dnbit img,.dnbg,.seworld');      // (the sea is three screens deep)      // (the mirror shows only part of the painting, on purpose; the mirror itself is checked. So does a piece of a skeleton, and the valley behind the dinosaurs)
  const els = [...root.querySelectorAll('button,img,.words>span,.t1,.t2,.lbl,.hint,.loadnote,.track,.tray,.frame,.board,.easel,.wagon,.engine,.queue,.diner,.sizecard,.piece,.food,.soap,.bubble,.numbtn,.card,.mcard,.book,.pill,.progress,.roomthing,.sign,.tile,.name,.face,.pager,.modeswitch,.crayon,.rec-cell,.fam-item,.empty-note,.panel,.box,.spotcard,.s3,.readout,.banner,.goal,.tag,.dnbit')].filter(e => visible(e) && !skip(e));
  // A jigsaw piece has a wide see-through edge for its knobs, so the boxes of two pieces may cross while the pieces don't.
  for (const e of els) {
    const r = e.getBoundingClientRect();
    if (e.closest('.panel') && sheetOpen) continue;
    if (r.left < -2 || r.top < -2 || r.right > W + 2 || r.bottom > H + 2) fails.push(`off-screen ${name(e)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
  }
  for (const e of els) {
    const r = e.getBoundingClientRect();
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        if (p.classList.contains('panel') || p.classList.contains('skyfield') || p.classList.contains('mcard') || p.classList.contains('card') || (p.classList.contains('spotcard') && e.tagName === 'IMG') || (e.tagName === 'IMG' && p.matches('.roomthing.behind > .pic'))) break;      // Grandma Bear stands behind her table
        const q = p.getBoundingClientRect();
        if (r.left < q.left - 2 || r.top < q.top - 2 || r.right > q.right + 2 || r.bottom > q.bottom + 2) fails.push(`clipped ${name(e)} inside ${name(p).slice(0, 40)}`);
        break;
      }
    }
  }
  for (const e of root.querySelectorAll<HTMLElement>('.words>span,.t1,.t2,.lbl,.tab,.hint,.s3,.rec-cell .txt,.fam-item span,.btn,.seg button,.stkchip,.pager span')) {
    if (!visible(e)) continue;
    if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') fails.push(`text-overflow ${name(e)} ${e.scrollWidth}>${e.clientWidth}`);
  }
  const solid = els.filter(e => e.matches('button,.words>span,.t1,.hint,.lbl,.pill,.tabs,.progress img,.track,.queue,.board,.diner,.sizecard,.book,.pager,.modeswitch,.easel,.name,.face,.tray,.frame,.readout .big,.readout .say,.box,.spotcard') && !e.closest('.panel,.pzpiece'));
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = solid[i], b = solid[j];
    if (a.contains(b) || b.contains(a)) continue;
    if (a.closest('.mcard') && a.closest('.mcard') === b.closest('.mcard')) continue;
    const r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    const ox = Math.min(r.right, q.right) - Math.max(r.left, q.left), oy = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
    if (ox > 3 && oy > 3) fails.push(`overlap ${name(a).slice(0, 50)} × ${name(b).slice(0, 50)} (${Math.round(ox)}×${Math.round(oy)})`);
  }
  if (!sheetOpen) for (const e of root.querySelectorAll('button')) {
    if (!visible(e) || skip(e) || e.closest('.modeswitch,.homefoot,.pager,.holdbtn') || e.classList.contains('clearbtn') || e.classList.contains('holdbtn')) continue;
    const r = e.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 9 * vmin) fails.push(`small-target ${name(e).slice(0, 50)} ${Math.round(r.width)}×${Math.round(r.height)} (<9vmin=${Math.round(9 * vmin)})`);
  }
  const st = document.querySelector('.stage.on');
  if (st && st.scrollHeight > st.clientHeight + 2) fails.push(`stage scrolls vertically ${st.scrollHeight}>${st.clientHeight}`);
  if (st && st.scrollWidth > st.clientWidth + 2) fails.push(`stage scrolls sideways ${st.scrollWidth}>${st.clientWidth}`);
  const tabs = document.querySelector('.stage.on .tabs'); if (tabs && tabs.scrollWidth > tabs.clientWidth + 2) fails.push('tabs need sideways scrolling');
  if (document.scrollingElement && (document.scrollingElement.scrollTop || document.scrollingElement.scrollLeft)) fails.push('page scrolled');
  return [...new Set(fails)];
};

// A part is a run of neighbouring states: a state that needs the one before it always stays with it.
const [part, parts] = (process.argv.find(a => a.startsWith('--part='))?.slice(7) || '1/1').split('/').map(Number);
const groups: (typeof STATES)[] = [];
for (const s of STATES) { const g = groups.at(-1), base = (x: string) => x.split('-')[0]; if (g && (s[3] || base(g[0][0]) === base(s[0]))) g.push(s); else groups.push([s]); }
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7);      // --only=dice|hide: just the screens whose name matches
const mine: typeof STATES = []; let count = 0;
for (const g of groups) { if (Math.min(parts, Math.floor(count / STATES.length * parts) + 1) === part) mine.push(...(only ? g.filter(s => new RegExp(only).test(s[0])) : g)); count += g.length; }
const { url, server } = await serve();
const b = await launch();
const report: Record<string, string[]> = {};
const views = viewportsFromArgs();
for (const [w, h] of views) {
  const vp = `${w}x${h}`;
  const { ctx, p, errs } = await openApp(b, url, w, h, { start: false });
  await p.evaluate(TAP_JS);
  // Silent voice and a celebration that stays on screen, as in the original audit.
  await p.evaluate(() => {
    const A = (window as any).__app;
    A.hooks.say = async () => true; A.hooks.preload = async () => {};
    A.hooks.celebrate = (k: string) => { const c = document.getElementById('cheer')!; document.getElementById('cheerBox')!.innerHTML = `<div class="words">${A.wordsHTML(k)}</div><div class="stk">${A.img('1f31f')}</div>`; c.hidden = false; return new Promise(() => {}); };
  });
  for (const [id, js, wait = 1200, keep] of mine) {
    if (id === 'start') await p.evaluate(() => document.querySelectorAll('.stage').forEach(s => s.classList.toggle('on', s.id === 'start')));
    else {
      if (!keep) await p.evaluate(() => { ['sheet', 'cheer', 'spot'].forEach(i => { document.getElementById(i)!.hidden = true; }); });
      await p.evaluate(js!);
    }
    await p.waitForTimeout(wait);
    await p.evaluate(() => document.getAnimations().forEach(an => { try { const t = an.effect && an.effect.getTiming(); if (t && t.iterations !== Infinity) an.finish(); } catch { /* ignore */ } }));
    await p.waitForTimeout(150);
    const fails = await p.evaluate(CHECK);
    if (fails.length) report[`${vp} ${id}`] = fails;
    await p.screenshot({ path: join(SHOTS, `${vp}-${id}.png`) });
  }
  if (errs.length) report[`${vp} errors`] = errs;
  await ctx.close();
  console.log(vp, mine.length + ' of ' + STATES.length + ' states', Object.keys(report).filter(k => k.startsWith(vp)).length ? 'FAIL' : 'ok');
}
await b.close(); await server.close();
writeFileSync(join(SHOTS, process.argv.length > 2 ? `layout-report-${views.map(v => v.join('x')).join('_')}${parts > 1 ? '-' + part : ''}.json` : 'layout-report.json'), JSON.stringify(report, null, 1));
const n = Object.values(report).reduce((s, f) => s + f.length, 0);
console.log(`${Object.keys(report).length} failing states; ${n} failures`);
if (n) { for (const [k, v] of Object.entries(report).slice(0, 20)) console.log(k, '\n  ' + v.slice(0, 4).join('\n  ')); process.exit(1); }
