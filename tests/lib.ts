// Shared test helpers: serve the built app (dist/) over http, open pages, and the 10 viewports every check runs at.
import { preview, type PreviewServer } from 'vite';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..');
export const SHOTS = join(ROOT, 'screenshots'); mkdirSync(SHOTS, { recursive: true });

/** TV landscape/portrait (StanbyME 1920×1080), TV at 150 % scaling, laptops, tablets both ways, phones both ways, small phone. */
export const VIEWPORTS: [number, number][] = [
  [1920, 1080], [1080, 1920], [1280, 720], [720, 1280], [1366, 768],
  [1024, 768], [768, 1024], [915, 412], [412, 915], [375, 667],
];
export function viewportsFromArgs(): [number, number][] {
  const a = process.argv.slice(2).filter(s => /^\d+x\d+$/.test(s));
  return a.length ? a.map(s => s.split('x').map(Number) as [number, number]) : VIEWPORTS;
}

export async function serve(port = 4173): Promise<{ url: string; server: PreviewServer }> {
  const server = await preview({ root: ROOT, build: { outDir: process.env.DIST || 'dist' }, preview: { port, strictPort: false, host: '127.0.0.1' }, logLevel: 'silent' });
  const addr = server.resolvedUrls!.local[0];
  return { url: addr, server };
}

export async function launch(): Promise<Browser> {
  // --mute-audio: tests run on Tom's laptop, so nothing should come out of its speakers.
  return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
}

/** Collects page errors and console errors (ignoring the audio-autoplay notice). */
export function watchErrors(p: Page): string[] {
  const errs: string[] = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/AudioContext was not allowed/.test(m.text())) errs.push('console: ' + m.text()); });
  return errs;
}

/** Open the app with no service worker (tests see the build itself), wait for the start screen, tap play. */
export async function openApp(b: Browser, url: string, w: number, h: number, opts: { touch?: boolean; start?: boolean; sw?: boolean; intro?: boolean } = {}): Promise<{ ctx: BrowserContext; p: Page; errs: string[] }> {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!opts.touch, isMobile: false, serviceWorkers: opts.sw ? 'allow' : 'block' });
  const p = await ctx.newPage();
  const errs = watchErrors(p);
  await p.goto(url);
  await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 20000 });
  if (!opts.intro) await p.evaluate(() => { (window as any).__app.hooks.skipIntro = true; });
  if (opts.start !== false) {
    await p.locator('#goBtn').dispatchEvent('pointerdown', { pointerId: 1, isPrimary: true, pointerType: 'mouse', clientX: 5, clientY: 5 });
    await p.locator('#goBtn').dispatchEvent('pointerup', { pointerId: 1, isPrimary: true, pointerType: 'mouse', clientX: 5, clientY: 5 });
    await p.waitForFunction(() => (window as any).__app.current === 'home', null, { timeout: 20000 });
  }
  return { ctx, p, errs };
}

/** In-page tap that goes through the real onTap path: pointerdown then pointerup at the element's centre. */
export const TAP_JS = `window.__tap = (e, opts = {}) => {
  if (typeof e === 'string') e = document.querySelector(e);
  if (!e) return false;
  const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const id = opts.id || 7, base = { bubbles: true, cancelable: true, pointerId: id, isPrimary: true, pointerType: opts.type || 'touch', clientX: x, clientY: y, width: opts.size || 20, height: opts.size || 20 };
  e.dispatchEvent(new PointerEvent('pointerdown', base));
  e.dispatchEvent(new PointerEvent('pointerup', base));
  return true;
};`;
