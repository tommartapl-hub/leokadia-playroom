// Which voice speaks: every line with a recorded clip must use it, whatever the other language has.
//  1. every recorded clip opens and plays, and the lines still to be recorded are counted;
//  2. when the Polish clip is missing, only the Polish goes to the device's voice and the English still plays Tom's clip, in order.
// Usage: node tests/voices.ts      (needs a build in dist/)
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, TAP_JS, launch, openApp, serve } from './lib.ts';

const fails: string[] = [];
const lines = Object.keys(JSON.parse(readFileSync(join(ROOT, 'voice', 'lines.json'), 'utf8')));
const { url, server } = await serve(4178);
const b = await launch();
const { ctx, p, errs } = await openApp(b, url, 1024, 768, { touch: true });
await p.evaluate(TAP_JS);
const bad = await p.evaluate(async keys => {
  const ac = new OfflineAudioContext(1, 1, 24000), out: string[] = [];
  const test = async (f: string) => { try { const b = await ac.decodeAudioData(await (await fetch(f)).arrayBuffer()); if (b.duration < 0.2) out.push(f); } catch { out.push(f); } };
  for (let i = 0; i < keys.length; i += 20) await Promise.all(keys.slice(i, i + 20).flatMap(k => [test(`audio/tom-en/en/${k}.m4a`), test(`audio/marta-pl/pl/${k}.m4a`)]));
  return out;
}, lines);
// A line that has no recording yet waits (the device's voice says it); a recording that is there but will not play is a fault.
const waiting = bad.filter(f => !existsSync(join(ROOT, 'public', f))), missing = bad.filter(f => !waiting.includes(f));
missing.forEach(f => fails.push('no working clip: ' + f));
console.log(`note: still to be recorded: ${waiting.filter(f => f.includes('tom-en')).length} English, ${waiting.filter(f => f.includes('marta-pl')).length} Polish`);

// Find Leokadia's Polish clips are taken away on purpose, and the app opened afresh.
await p.route(/marta-pl\/pl\/fl_/, r => r.fulfill({ status: 404, body: '' }));
await p.reload(); await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 20000 });
await p.evaluate(TAP_JS); await p.evaluate(() => { (window as any).__app.hooks.skipIntro = true; (window as any).__tap(document.querySelector('#goBtn')); });
await p.waitForFunction(() => (window as any).__app.current === 'home', null, { timeout: 20000 });

// Listen in: note each recorded clip that starts and each line handed to the device's voice.
await p.evaluate(() => {
  const w = window as any; w.__log = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a: any[]) { if (this.buffer && this.buffer.duration > 0.45) w.__log.push('clip'); return start.apply(this, a as any); };
  (speechSynthesis as any).speak = (u: SpeechSynthesisUtterance) => { w.__log.push('device:' + u.lang); setTimeout(() => u.onend && (u.onend as any)(), 200); };
});
const pl = 'device:pl-PL';
for (const [screen, want] of [['findmap', [pl, 'clip']], ['animals', ['clip', 'clip']]] as [string, string[]][]) {
  await p.evaluate(s => { (window as any).__log = []; return (window as any).__app.go(s); }, screen);
  await p.waitForTimeout(3500);
  const log: string[] = await p.evaluate(() => (window as any).__log);
  if (log.some(x => x === 'device:en-GB')) fails.push(`${screen}: English went to the device's voice`);
  if (log.slice(0, 2).join() !== want.join()) fails.push(`${screen}: heard ${log.join(' → ')}, expected ${want.join(' → ')}`);
  else console.log(`  ok ${screen}: ${log.join(' → ')}`);
}
const real = errs.filter(e => !/status of 404/.test(e)); if (real.length) fails.push(real.join(' | '));
await ctx.close(); await b.close(); await server.close();
console.log(fails.length ? `FAIL\n${fails.slice(0, 20).join('\n')}` : 'PASS: family voices used wherever they exist');
if (fails.length) process.exit(1);