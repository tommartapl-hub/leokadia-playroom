// How quick and smooth is every screen? Runs the built app with the processor slowed four times, like an older tablet.
// For each screen: how long from the tap until it is showing, the longest freeze while it opens, how busy it keeps the
// processor once open, how soon a touch is answered, and how much memory is left over after going round everything twice.
//   node tests/speed.ts [WxH] [only,these,screens]
import { launch, openApp, serve } from './lib.ts';

const size = process.argv.find(a => /^\d+x\d+$/.test(a)) || '1180x820', [w, h] = size.split('x').map(Number);
const only = process.argv.slice(2).find(a => !/^\d+x\d+$/.test(a))?.split(',');
const OPEN = 1000, FREEZE = 400, BUSY = 50, TOUCH = 100;
const { url, server } = await serve(4290), b = await launch();
const { ctx, p, errs } = await openApp(b, url, w, h);
const cdp = await ctx.newCDPSession(p);
await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const metric = async (name: string) => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === name)!.value;
await p.evaluate(() => { const w = window as any; w.__long = []; new PerformanceObserver(l => l.getEntries().forEach(e => w.__long.push(e.duration))).observe({ type: 'longtask', buffered: false }); });
const ids: string[] = await p.evaluate(() => Object.keys((window as any).__app.ACTS)), want = only ? ids.filter(i => only.includes(i)) : ids;
let slow = 0; const rows: string[] = [];
for (const id of want) {
  const r = await p.evaluate(async i => {
    const w = window as any; w.__long.length = 0; const t = performance.now(); await w.__app.go(i);
    await new Promise<void>(done => requestAnimationFrame(() => setTimeout(done))); return { open: performance.now() - t, freeze: Math.max(0, ...w.__long) };
  }, id);
  await p.waitForTimeout(id === 'findscene' ? 2800 : 700);     // a search scene opens with a slow glide: measure from where it lands and is drawn sharp
  // Painting is left out: a test browser has no graphics chip, so it does by hand what an iPad does for nothing.
  const work = async () => await metric('ScriptDuration') + await metric('LayoutDuration') + await metric('RecalcStyleDuration');
  const a = await work(), t0 = Date.now(); await p.waitForTimeout(1200); const busy = (await work() - a) / ((Date.now() - t0) / 1000) * 100;
  // From a touch on empty screen to the next finished frame: the time she would wait before anything could change.
  const touch = await p.evaluate(async () => { const s = document.querySelector('.screen.on') || document.body, t = performance.now(); s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 3, isPrimary: true, pointerType: 'touch', clientX: 2, clientY: 2 })); s.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 3, isPrimary: true, pointerType: 'touch', clientX: 2, clientY: 2 })); await new Promise<void>(d => requestAnimationFrame(() => setTimeout(d))); return performance.now() - t; });
  const bad = [r.open > OPEN && 'slow to open', r.freeze > FREEZE && 'freezes', busy > BUSY && 'busy', touch > TOUCH && 'slow touch'].filter(Boolean);
  if (bad.length) slow++;
  rows.push(`${bad.length ? 'SLOW' : 'ok  '} ${id.padEnd(14)} open ${String(Math.round(r.open)).padStart(5)} ms  freeze ${String(Math.round(r.freeze)).padStart(4)} ms  busy ${String(Math.round(busy)).padStart(3)}%  touch ${String(Math.round(touch)).padStart(3)} ms  ${bad.join(', ')}`);
  console.log(rows.at(-1));
}
await p.evaluate(() => (window as any).__app.go('home')); await p.waitForTimeout(400);
await cdp.send('HeapProfiler.collectGarbage'); const nodes1 = await metric('Nodes'), heap1 = await metric('JSHeapUsedSize');
for (const id of want) { await p.evaluate(i => (window as any).__app.go(i), id); await p.waitForTimeout(120); }
await p.evaluate(() => (window as any).__app.go('home')); await p.waitForTimeout(400);
await cdp.send('HeapProfiler.collectGarbage'); const nodes2 = await metric('Nodes'), heap2 = await metric('JSHeapUsedSize');
console.log(`left over after a second round: ${nodes2 - nodes1} page parts, ${((heap2 - heap1) / 1e6).toFixed(1)} MB`);
if (heap2 - heap1 > 6e6 || nodes2 - nodes1 > 1500) { slow++; console.log('SLOW: something is not tidied away when a screen closes'); }
errs.forEach(e => console.log('ERROR', e));
console.log(slow || errs.length ? `FAIL ${size}: ${slow} slow, ${errs.length} errors` : `PASS ${size}: ${want.length} screens`);
await b.close(); await server.close(); process.exit(slow || errs.length ? 1 : 0);
