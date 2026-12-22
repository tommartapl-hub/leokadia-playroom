// Playthrough (ported): plays every activity with the real voice clips and checks
//  1. no speech is ever cut short unless a tap or navigation happened in the 200 ms before (a "sync fault"),
//  2. no page or console errors,
//  3. answering correctly three rounds in a row works in the question games, and a celebration finishes on its own.
// Usage: node tests/playthrough.ts [WxH]     (default 1920x1080; needs a build in dist/)
import { join } from 'node:path';
import { SHOTS, TAP_JS, launch, openApp, serve } from './lib.ts';

const [W, H] = (process.argv[2] || '1920x1080').split('x').map(Number);
const tag = `${W}x${H}`;
const { url, server } = await serve(4174);
const b = await launch();
const { ctx, p, errs } = await openApp(b, url, W, H, { touch: true, start: false });
await p.evaluate(TAP_JS);
await p.evaluate(() => {
  const w = window as any, A = w.__app;
  w.__last = 0; w.__faults = []; w.__said = [];
  addEventListener('pointerdown', () => { w.__last = performance.now(); }, true);
  w.__go = (id: string) => { w.__last = performance.now(); return A.go(id); };
  A.hooks.onHush = (speaking: boolean) => { if (speaking && performance.now() - w.__last > 200) w.__faults.push({ at: Math.round(performance.now()), screen: A.current }); };
  A.hooks.onSay = (screen: string, keys: string[]) => { w.__said.push([screen, keys.join('+')]); };
});
await p.evaluate(() => (window as any).__tap('#goBtn'));
await p.waitForTimeout(2500);
const tap = (js: string) => p.evaluate(`(()=>{const e=${js};return e?__tap(e):false})()`);
const settle = () => p.waitForFunction(() => { const A = (window as any).__app; return !A.isSpeaking() && (!A.currentAct || !A.currentAct.locked); }, null, { timeout: 20000 }).catch(() => {}).then(() => p.waitForTimeout(300));
const go = (id: string) => p.evaluate(i => (window as any).__go(i), id);

const acts = ['count', 'find', 'howmany', 'train', 'bubbles', 'animals', 'vehicles', 'body', 'food', 'opposites', 'colours', 'shapes', 'paint', 'memory', 'family'];
for (const id of acts) {
  await go(id); await p.waitForTimeout(1500);
  if (id === 'count') { for (let i = 0; i < 7; i++) { await tap(`document.querySelectorAll('#count .cell')[${i}]`); await p.waitForTimeout(120); } await p.waitForTimeout(900); }
  if (id === 'find') { await settle(); await tap(`[...document.querySelectorAll('#find .bubble')].find(b=>+b.textContent===__app.ACTS.find.target)`); await p.waitForTimeout(400); }
  if (id === 'howmany') { await settle(); await tap(`document.querySelectorAll('#howmany .thing')[0]`); await p.waitForTimeout(600); }
  if (id === 'train') { await p.waitForTimeout(800); for (let i = 0; i < 3; i++) { await tap(`document.querySelector('#train .queue button')`); await p.waitForTimeout(500); } }
  if (id === 'bubbles') { await settle(); await tap(`[...document.querySelectorAll('#bubbles .soap')].find(b=>b.textContent==='1')`); await p.waitForTimeout(500); }
  if (id === 'animals') { await tap(`document.querySelector('#animals [data-m="find"]')`); await p.waitForTimeout(1200); }
  if (id === 'colours') await p.waitForTimeout(3500);
  if (id === 'paint') await p.evaluate(() => {
    const c = document.querySelector('#paint canvas')!, r = c.getBoundingClientRect();
    const ev = (t: string, x: number, y: number) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, clientX: r.left + x, clientY: r.top + y, pointerId: 1, isPrimary: true, pointerType: 'touch', width: 20, height: 20 }));
    ev('pointerdown', 100, 100); for (let i = 0; i < 40; i++) ev('pointermove', 100 + i * 18, 100 + Math.sin(i / 4) * 80 + i * 4); ev('pointerup', 0, 0);
  });
  if (id === 'memory') { await settle(); await tap(`document.querySelectorAll('#memory .mcard')[0]`); await p.waitForTimeout(700); }
  await p.screenshot({ path: join(SHOTS, `play-${tag}-${id}.png`) });
}

// Sync run: answer 3 rounds correctly in several games, never tapping during speech, and check nothing got cut off.
const correct: Record<string, string> = {
  find: `[...document.querySelectorAll('#find .bubble')].find(b=>+b.textContent===__app.ACTS.find.target)`,
  shapes: `[...document.querySelectorAll('#shapes .piece')].find(b=>b.getAttribute('aria-label')===__app.ACTS.shapes.target.en)`,
  opposites: `[...document.querySelectorAll('#opposites .sizecard')].find(b=>(b.dataset.big==='true')===__app.ACTS.opposites.askBig)`,
  food: `[...document.querySelectorAll('#food .food')].find(b=>b.getAttribute('aria-label')===__app.ACTS.food.target.food)`,
  body: `document.querySelector('#body [data-part="'+__app.ACTS.body.target.id+'"]')`,
  vehicles: `(()=>{const a=__app.ACTS.vehicles;return a.mode!=='find'?null:document.querySelector('#vehicles .card[data-id="'+a.target.id+'"]')})()`,
};
const wins: Record<string, number> = {};
for (const id of Object.keys(correct)) {
  await go(id);
  if (id === 'vehicles') { await p.waitForTimeout(1500); await settle(); await tap(`document.querySelector('#vehicles [data-m="find"]')`); }
  wins[id] = 0;
  for (let r = 0; r < 3; r++) {
    await settle();
    const before = await p.evaluate(i => (window as any).__app.ACTS[i].score, id);
    if (!await tap(correct[id])) console.log('no target', id);
    await p.waitForTimeout(200); await settle();
    const after = await p.evaluate(i => (window as any).__app.ACTS[i].score, id);
    if (after === before + 1) wins[id]++;
  }
  await settle();
}

// Celebration: count to 10 quickly and let it finish on its own.
await p.evaluate(() => { (window as any).__app.S.max = '10'; }); await go('count'); await p.waitForTimeout(1500);
for (let i = 0; i < 10; i++) { await tap(`document.querySelectorAll('#count .cell')[${i}]`); await p.waitForTimeout(90); }
await p.waitForTimeout(5200); await p.screenshot({ path: join(SHOTS, `play-${tag}-cheer.png`) });
await p.waitForTimeout(6000);
const celebrated = await p.evaluate(() => (window as any).__app.S.stickers);
const res = await p.evaluate(() => { const w = window as any; return { faults: w.__faults, said: w.__said.length, sample: w.__said.slice(-8) }; });
await ctx.close(); await b.close(); await server.close();

const badWins = Object.entries(wins).filter(([, n]) => n !== 3);
console.log(JSON.stringify({ ...res, wins, stickers: celebrated }));
console.log('errors', JSON.stringify(errs));
const ok = !res.faults.length && !errs.length && !badWins.length && celebrated >= 1 && res.said > 50;
console.log(ok ? `PASS ${tag}: ${res.said} lines spoken, 0 cut off, 0 errors` : `FAIL ${tag}`);
if (!ok) process.exit(1);
