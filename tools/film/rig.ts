/* Films the real app, one frame at a time. The page's clock is ours: it moves on a sixtieth of a second, everything in the app
   (timers, animation, confetti) follows it, and only then is the picture taken. So the film never stutters, however slow this PC is.
   The app's own sound engine plays into a recorder that keeps the same clock, so every sound is exactly where it belongs. */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CDPSession, Page } from 'playwright';
import { ROOT, launch, serve } from '../../tests/lib.ts';

/** BOTH=1 films with English first and Polish after it. */
export const BOTH = process.env.BOTH === '1';
export const FPS = +(process.env.FPS || 30), TICKS = 60 / FPS;

/** Runs in the page before the app does. */
function clock() {
  const w = window as any, realTimeout = window.setTimeout.bind(window), start = Date.now(); let now = 1000, id = 1e6, busy = 0;
  const timers = new Map<number, { at: number; fn: (...a: any[]) => void; every: number; args: any[] }>(); let frames = new Map<number, (t: number) => void>();
  performance.now = () => now; Date.now = () => Math.round(start + now);
  Object.defineProperty(Event.prototype, 'timeStamp', { get: () => now });
  w.setTimeout = (fn: any, ms = 0, ...args: any[]) => { timers.set(++id, { at: now + Math.max(0, +ms || 0), fn, every: 0, args }); return id; };
  w.setInterval = (fn: any, ms = 0, ...args: any[]) => { timers.set(++id, { at: now + Math.max(4, +ms || 0), fn, every: Math.max(4, +ms || 0), args }); return id; };
  w.clearTimeout = w.clearInterval = (i: number) => { timers.delete(i); };
  w.requestAnimationFrame = (fn: any) => { frames.set(++id, fn); return id; }; w.cancelAnimationFrame = (i: number) => { frames.delete(i); };
  // Things that really take time (files, pictures, unpacking sound) hold the clock still until they are done.
  const hold = <F extends (...a: any[]) => Promise<any>>(f: F) => function (this: any, ...a: any[]) { busy++; const p = f.apply(this, a); p.then(() => busy--, () => busy--); return p; };
  w.fetch = hold(window.fetch.bind(window)); w.createImageBitmap = hold(window.createImageBitmap.bind(window) as any);
  HTMLImageElement.prototype.decode = hold(HTMLImageElement.prototype.decode);
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };      // the same film every time
  // Sound: a recorder as long as the longest scene, which believes our clock.
  const rec = new OfflineAudioContext(2, 48000 * 60, 48000), decode = rec.decodeAudioData.bind(rec);
  Object.defineProperty(rec, 'currentTime', { get: () => now / 1000 }); Object.defineProperty(rec, 'state', { get: () => 'running' }); rec.resume = async () => {};
  (rec as any).decodeAudioData = (b: ArrayBuffer, yes?: any, no?: any) => { busy++; const p = decode(b); p.then(() => busy--, () => busy--); if (yes) p.then(yes, no); return p; };
  w.AudioContext = function () { return rec; };
  const P = AudioScheduledSourceNode.prototype as any, S = AudioBufferSourceNode.prototype as any;
  for (const proto of [P, S]) { const s = proto.start; proto.start = function (at = 0, ...r: any[]) { return s.call(this, Math.max(at, now / 1000), ...r); }; }
  const stop = P.stop; P.stop = function (at = 0) { return stop.call(this, Math.max(at, now / 1000)); };
  w.__sound = async () => { const b = await rec.startRendering(), a = b.getChannelData(0), z = b.getChannelData(1), out = new Int16Array(a.length * 2); for (let i = 0; i < a.length; i++) { out[i * 2] = Math.max(-1, Math.min(1, a[i])) * 32767; out[i * 2 + 1] = Math.max(-1, Math.min(1, z[i])) * 32767; } const u = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  w.__now = () => now;
  Element.prototype.requestFullscreen = async () => {};
  // Style-sheet animations follow the same clock.
  const born = new WeakMap<Animation, number>(), over = new WeakSet<Animation>();
  const styles = () => { for (const a of document.getAnimations()) { if (over.has(a)) continue; if (!born.has(a)) { if (a.playState === 'paused') continue; born.set(a, now); a.pause(); } const t = now - born.get(a)!, end = Number(a.effect!.getComputedTiming().endTime); if (t >= end) { over.add(a); a.finish(); } else a.currentTime = t; } };
  const quiet = async () => { for (let n = 0; n < 3; n++) { await new Promise(r => realTimeout(r)); for (let i = 0; busy > 0 && i < 2000; i++) await new Promise(r => realTimeout(r, 5)); } };
  w.__tick = async (n: number) => {
    for (let i = 0; i < n; i++) {
      const to = now + 1000 / 60;
      for (;;) { let next: [number, any] | null = null; for (const t of timers) if (t[1].at <= to && (!next || t[1].at < next[1].at)) next = t; if (!next) break; now = Math.max(now, next[1].at); if (next[1].every) next[1].at += next[1].every; else timers.delete(next[0]); next[1].fn(...next[1].args); await Promise.resolve(); }
      now = to; styles(); const f = frames; frames = new Map(); for (const fn of f.values()) fn(now); await quiet(); styles();
    }
  };
}

/** A soft round fingertip, so whoever watches can see what is being touched. */
const FINGER = `(()=>{const f=document.createElement('div');f.id='filmfinger';f.style.cssText='position:fixed;left:0;top:0;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.95),rgba(255,236,214,.72) 60%,rgba(255,214,178,.55));border:4px solid rgba(59,42,37,.55);box-shadow:0 10px 22px rgba(40,20,10,.35);z-index:2147483647;pointer-events:none;opacity:0;box-sizing:border-box';document.documentElement.appendChild(f);
window.__finger=(x,y,press,show)=>{f.style.transform='translate('+x+'px,'+y+'px) scale('+(1-.24*press)+')';f.style.opacity=show};})()`;

export interface Film { p: Page; run: (seconds: number, each?: (k: number) => Promise<unknown> | unknown) => Promise<void>; skip: (seconds: number) => Promise<void>; roll: () => Promise<void>; to: (x: number, y: number, seconds?: number) => Promise<void>; tap: (at: string | [number, number], seconds?: number) => Promise<void>; drag: (from: string, to: string, seconds?: number) => Promise<void>; hide: () => void; middle: (sel: string) => Promise<[number, number]>; until: (js: string, max?: number) => Promise<void> }

export async function film(name: string, out: string, ffmpeg: string, port: number, scene: (f: Film) => Promise<void>, opts: { saved?: object; look?: boolean } = {}) {
  const W = 1920, H = 1080, { url, server } = await serve(port), b = await launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), missing: string[] = [], errs: string[] = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) missing.push(r.url().replace(url, '')); });
  await p.addInitScript(s => localStorage.setItem('leokadia', JSON.stringify(s)), { mode: BOTH ? 'both' : 'en', first: 'en', v: 2, limit: '0', introDay: new Date().toDateString(), ...opts.saved });
  await p.route('**/film-art/**', r => r.fulfill({ path: join(ROOT, 'src/art/painted', decodeURIComponent(r.request().url().split('/film-art/')[1])) }));
  await p.addInitScript(clock); await p.goto(url); await p.evaluate(FINGER); await p.addStyleTag({ content: '#loadNote{visibility:hidden}' });
  const cdp: CDPSession = await ctx.newCDPSession(p); let enc: ChildProcess | null = null, t0 = 0, frames = 0, fx = W * 0.8, fy = H + 120, press = 0, show = 0, want = 0, real = Date.now();
  const tick = (n: number) => p.evaluate(([n, x, y, a, o]) => { const w = window as any; w.__finger(x, y, a, o); return w.__tick(n); }, [n, fx, fy, press, show]);
  const shot = async () => { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true }); if (!enc!.stdin!.write(Buffer.from(data, 'base64'))) await new Promise(r => enc!.stdin!.once('drain', r)); frames++; };
  const F: Film = {
    p,
    async run(s, each) { const n = Math.round(s * FPS); for (let i = 1; i <= n; i++) { show += (want - show) * 0.3; if (each) await each(i / n); await tick(TICKS); if (enc) await shot(); } },
    async skip(s) { for (let i = 0; i < Math.round(s * 10); i++) await tick(6); },
    async roll() { enc = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', `${out}/${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] }); t0 = await p.evaluate(() => (window as any).__now()); real = Date.now(); },
    async to(x, y, s = 0.55) { const ax = fx, ay = fy; want = 1; await F.run(s, k => { const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; fx = ax + (x - ax) * e; fy = ay + (y - ay) * e - Math.sin(k * Math.PI) * 26; }); },
    async middle(sel) { const r = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(e => e.getBoundingClientRect().width > 0); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); if (!r) throw new Error(`${name}: nothing matches ${sel}`); return r as [number, number]; },
    async tap(at, s = 0.55) { const [x, y] = typeof at === 'string' ? await F.middle(at) : at; await F.to(x, y, s); await F.run(0.07, k => { press = k; }); await touch('pointerdown', x, y); await F.run(0.07); await touch('pointerup', x, y); await F.run(0.1, k => { press = 1 - k; }); },
    async drag(from, to, s = 0.6) { const a = await F.middle(from), z = await F.middle(to); await F.to(...a, 0.4); await F.run(0.07, k => { press = k; }); await touch('pointerdown', ...a); await F.run(s, async k => { const e = k * k * (3 - 2 * k); fx = a[0] + (z[0] - a[0]) * e; fy = a[1] + (z[1] - a[1]) * e; await touch('pointermove', fx, fy); }); await touch('pointerup', ...z); await F.run(0.1, k => { press = 1 - k; }); },
    hide() { want = 0; },
    async until(js, max = 12) { for (let i = 0; i < max * FPS; i++) { if (await p.evaluate(js)) return; await F.run(1 / FPS); } throw new Error(`${name}: never happened: ${js}`); },
  };
  const touch = (type: string, x: number, y: number) => p.evaluate(([type, x, y]) => { const w = window as any; const e = type === 'pointerdown' ? (w.__on = document.elementFromPoint(x as number, y as number) || document.body) : w.__on || document.body; e.dispatchEvent(new PointerEvent(type as string, { bubbles: true, cancelable: true, composed: true, pointerId: 7, isPrimary: true, pointerType: 'touch', button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x as number, clientY: y as number, width: 24, height: 24 })); }, [type, x, y] as const);
  try {
    for (let i = 0; i < 400 && !await p.evaluate(() => document.body.classList.contains('ready') && !!(window as any).__app); i++) await tick(3);
    await F.skip(1); await p.evaluate(() => { const w = window as any; w.__said = []; w.__app.hooks.onSay = (_: string, k: string[]) => { w.__said.push(...k); }; }); await scene(F);
    const dumb = (await p.evaluate(() => [...new Set((window as any).__said as string[])])).flatMap(k => [['tom-en/en', ''], ...(BOTH ? [['marta-pl/pl', ' (Polish)']] : [])].filter(([d]) => !existsSync(join(ROOT, 'dist/audio', d, k + '.m4a'))).map(([, n]) => k + n));
    console.log(dumb.length ? `${name}: NO VOICE FOR ${dumb.join(', ')}` : `${name}: every spoken line has a voice`);
    if (enc) {
      const t1 = await p.evaluate(() => (window as any).__now()), wav = Buffer.from(await p.evaluate(() => (window as any).__sound()), 'base64').subarray(Math.round(t0 * 48) * 4, Math.round(t1 * 48) * 4), h = Buffer.alloc(44);
      h.write('RIFF', 0); h.writeUInt32LE(36 + wav.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(wav.length, 40);
      writeFileSync(`${out}/${name}.wav`, Buffer.concat([h, wav]));
      (enc as ChildProcess).stdin!.end(); await new Promise(r => (enc as ChildProcess).once('close', r));
      console.log(`${name}: ${(frames / FPS).toFixed(1)} s film, ${frames} pictures at ${Math.round((Date.now() - real) / frames)} ms each`);
    }
  } finally { const m = [...new Set(missing)]; if (m.length) console.log(`${name}: ${m.length} files not there: ${m.filter(x => /audio/.test(x)).slice(0, 60).join(' ')}`); if (errs.length) console.log(`${name} ERRORS: ${errs.join(' | ')}`); await b.close(); await server.close(); }
}
