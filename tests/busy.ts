// What keeps one screen busy once it is open: script, layout and style time per second on a processor slowed four times.
//   node tests/busy.ts findscene
import { launch, openApp, serve } from './lib.ts';
const [id] = process.argv.slice(2), { url, server } = await serve(4293), b = await launch(), { ctx, p } = await openApp(b, url, 1180, 820), cdp = await ctx.newCDPSession(p);
await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const all = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
await p.evaluate(i => (window as any).__app.go(i), id); await p.waitForTimeout(700);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
for (let i = 0; i < 6; i++) { const a = await all(), t = Date.now(); await p.waitForTimeout(1200); const z = await all(), s = (Date.now() - t) / 10; console.log(['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].map(k => `${k} ${Math.round((z[k] - a[k]) * 1000 / s)}%`).join('  ')); }
const { profile } = await cdp.send('Profiler.stop'), self: Record<string, number> = {}, name = new Map(profile.nodes.map(n => [n.id, `${n.callFrame.functionName || '(no name)'} ${n.callFrame.lineNumber}:${n.callFrame.columnNumber}`]));
profile.samples!.forEach((s, i) => { const n = name.get(s)!; self[n] = (self[n] || 0) + profile.timeDeltas![i] / 1000; });
Object.entries(self).sort((a, z) => z[1] - a[1]).slice(0, 12).forEach(([n, ms]) => console.log(`${Math.round(ms)} ms ${n}`));
await b.close(); await server.close(); process.exit(0);