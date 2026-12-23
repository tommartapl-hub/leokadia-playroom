// What keeps one screen busy, second by second from the moment it opens, on a processor slowed four times, and its longest freezes.
//   node tests/busy.ts findscene
import { launch, openApp, serve } from './lib.ts';
const [id] = process.argv.slice(2), { url, server } = await serve(4293), b = await launch(), { ctx, p } = await openApp(b, url, 1180, 820), cdp = await ctx.newCDPSession(p);
await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
for (let round = 1; round <= 2; round++) {
  const r = await p.evaluate(async i => {
    const w = window as any, tasks: [number, number][] = [], t0 = performance.now(), frames: number[] = [], spent: Record<string, [number, number]> = {}, C = CanvasRenderingContext2D.prototype as any, undo: (() => void)[] = [];
    for (const n of ['drawImage', 'save', 'restore', 'fill']) { const o = C[n]; C[n] = function (...a: unknown[]) { const s = performance.now(), v = o.apply(this, a), e = spent[n] ||= [0, 0]; e[0] += performance.now() - s; e[1]++; return v; }; undo.push(() => { C[n] = o; }); }
    const ob = new PerformanceObserver(l => l.getEntries().forEach(e => tasks.push([Math.round(e.startTime - t0), Math.round(e.duration)]))); ob.observe({ type: 'longtask', buffered: false });
    let last = t0, on = true; const f = () => { const n = performance.now(); if (n - last > 120) frames.push(Math.round(last - t0), Math.round(n - last)); last = n; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
    await w.__app.go(i); await new Promise(d => setTimeout(d, 7000)); on = false; ob.disconnect(); undo.forEach(u => u());
    return { tasks, gaps: frames, spent };
  }, id);
  console.log(`round ${round}\n long tasks [start, ms]: ${JSON.stringify(r.tasks)}\n gaps between frames start,ms: ${JSON.stringify(r.gaps)}\n canvas [ms, calls]: ${JSON.stringify(r.spent)}`);
  await p.evaluate(() => (window as any).__app.go('home')); await p.waitForTimeout(1500);
}
await b.close(); await server.close(); process.exit(0);