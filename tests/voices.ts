// Which voice speaks: every line with a recorded clip must use it, whatever the other language has.
//  1. every English line has a working tom-en clip (and Polish a marta-pl one, except Find Leokadia until Marta has checked it);
//  2. when the Polish clip is missing, only the Polish goes to the device's voice and the English still plays Tom's clip, in order.
// Usage: node tests/voices.ts      (needs a build in dist/)
import { readFileSync } from 'node:fs';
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
const waiting = bad.filter(f => f.includes('/marta-pl/pl/fl_')), missing = bad.filter(f => !waiting.includes(f));
missing.forEach(f => fails.push('no working clip: ' + f));
if (waiting.length) console.log(`note: ${waiting.length} Polish Find Leokadia lines wait for Marta's check`);

// Listen in: note each recorded clip that starts and each line handed to the device's voice.
await p.evaluate(() => {
  const w = window as any; w.__log = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a: any[]) { if (this.buffer && this.buffer.duration > 0.45) w.__log.push('clip'); return start.apply(this, a as any); };
  (speechSynthesis as any).speak = (u: SpeechSynthesisUtterance) => { w.__log.push('device:' + u.lang); setTimeout(() => u.onend && (u.onend as any)(), 200); };
});
const pl = waiting.length ? 'device:pl-PL' : 'clip';
for (const [screen, want] of [['findmap', [pl, 'clip']], ['animals', ['clip', 'clip']]] as [string, string[]][]) {
  await p.evaluate(s => { (window as any).__log = []; return (window as any).__app.go(s); }, screen);
  await p.waitForTimeout(3500);
  const log: string[] = await p.evaluate(() => (window as any).__log);
  if (log.some(x => x === 'device:en-GB')) fails.push(`${screen}: English went to the device's voice`);
  if (log.slice(0, 2).join() !== want.join()) fails.push(`${screen}: heard ${log.join(' → ')}, expected ${want.join(' → ')}`);
  else console.log(`  ok ${screen}: ${log.join(' → ')}`);
}
if (errs.length) fails.push(errs.join(' | '));
await ctx.close(); await b.close(); await server.close();
console.log(fails.length ? `FAIL\n${fails.slice(0, 20).join('\n')}` : 'PASS: family voices used wherever they exist');
if (fails.length) process.exit(1);