// Toddler-proof touch test. On every screen it fires real touch input through Chromium's input pipeline (CDP):
// palm (large contact), many fingers at once, long-press, pinch, swipe in from each edge, pull-down, rapid taps
// and double-tap; plus ctrl+wheel, ctrl+plus, Back, and right-click. After each gesture it proves that the page
// didn't zoom, scroll, select text, open a menu, reload or navigate, and that no control fired more than it may.
// Usage: node tests/touch-guard.ts [1920x1080 ...]   (default: TV landscape, TV portrait, phone)
import { type CDPSession, type Page } from 'playwright';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHOTS, TAP_JS, launch, serve, watchErrors } from './lib.ts';

const views: [number, number][] = process.argv.slice(2).filter(s => /^\d+x\d+$/.test(s)).map(s => s.split('x').map(Number) as [number, number]);
if (!views.length) views.push([1920, 1080], [1080, 1920], [412, 915]);

// --shard=1/3 runs every third screen, so parts can run side by side; all the shards together cover every screen.
const shard = /^--shard=(\d+)\/(\d+)$/.exec(process.argv.find(a => a.startsWith('--shard=')) || '');
const ALL_SCREENS = ['home:', 'home:cosy', 'home:kitchen', 'home:garden', 'home:beach', 'home:numbers', 'home:words', 'home:art', 'findmap', 'findscene', 'count', 'find', 'howmany', 'train', 'bubbles', 'animals', 'vehicles', 'body',
  'food', 'opposites', 'colours', 'shapes', 'paint', 'memory', 'family', 'stickers', 'football', 'cook', 'swim', 'space', 'dino', 'pirate', 'ocean', 'gems', 'kind', 'egg', 'toys', 'abc', 'puzzles', 'guess', 'music', 'stories', 'calm', 'phrases', 'encyk', 'dice', 'more', 'trail', 'bonds', 'mix', 'hide', 'treasures', 'pause', 'start', 'sheet'];
const SCREENS = shard ? ALL_SCREENS.filter((_, i) => i % +shard[2] === +shard[1] - 1) : ALL_SCREENS;
if (!SCREENS.length) throw new Error('empty shard');

type Pt = { x: number; y: number; id?: number; r?: number };
const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', pts: Pt[]) =>
  cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : pts.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i, radiusX: p.r ?? 8, radiusY: p.r ?? 8, force: 1 })) });

async function state(p: Page) {
  return p.evaluate(() => {
    const w = window as any, A = w.__app, vv = window.visualViewport!;
    const stages = [...document.querySelectorAll('.stage')].map(s => s.scrollTop + s.scrollLeft).reduce((a, b) => a + b, 0);
    return {
      marker: w.__marker === 42, href: location.href, screen: A.current, sheet: !document.getElementById('sheet')!.hidden,
      scale: Math.round(vv.scale * 1000) / 1000, vvx: Math.round(vv.offsetLeft), vvy: Math.round(vv.offsetTop),
      scroll: Math.round((document.scrollingElement!.scrollTop || 0) + (document.scrollingElement!.scrollLeft || 0) + stages),
      selection: (getSelection() || '').toString(), menus: w.__menus, taps: w.__taps.length,
    };
  });
}
/** Where to aim: an ordinary tappable control on the current screen (not a hold control), else the middle of the screen. */
async function aim(p: Page): Promise<{ x: number; y: number; debounce: number }> {
  return p.evaluate(() => {
    const root = !document.getElementById('sheet')!.hidden ? document.getElementById('sheet')! : document.querySelector('.stage.on')!;
    const ok = [...root.querySelectorAll<HTMLElement>('[data-tap]')].filter(e => {
      if (e.closest('[data-home],#gear,.holdbtn,.clearbtn,.panel') || e.matches('[data-home]')) return false;
      const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth;
    });
    const e = ok[Math.floor(ok.length / 2)];
    if (!e) {   // nothing to tap here: use the middle, but never a grown-ups' hold button (holding that is meant to work)
      for (const y of [0.5, 0.3, 0.2, 0.12]) { const near = [...root.querySelectorAll('.holdbtn')].some(h => { const r = h.getBoundingClientRect(); return innerHeight * y > r.top - 60 && innerHeight * y < r.bottom + 60; });   // a touch close to a button counts as on it
        if (!near) return { x: innerWidth / 2, y: innerHeight * y, debounce: 320 }; }
      throw new Error('no free spot');
    }
    const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, debounce: +(e.dataset.tap || 320) };
  });
}

async function reach(p: Page, s: string) {
  await p.evaluate(async s => {
    const A = (window as any).__app;
    document.getElementById('sheet')!.hidden = true; document.getElementById('spot')!.hidden = true; document.getElementById('cheer')!.hidden = true;
    if (s.startsWith('home:')) { const at = ['', 'cosy', 'kitchen', 'garden', 'beach'].indexOf(s.slice(5)); A.S.tab = at < 0 ? s.slice(5) : ''; await A.go('home'); if (at >= 0) A.walk(at); }
    else if (s === 'start') document.querySelectorAll('.stage').forEach(x => x.classList.toggle('on', x.id === 'start'));
    else if (s === 'sheet') { await A.go('home'); A.openSheet(); }
    else await A.go(s);
  }, s);
  await p.waitForTimeout(700);
}

const { url, server } = await serve(4175);
const b = await launch();
const failures: string[] = [];
let checks = 0, pinchFallback = false;
for (const [W, H] of views) {
  const vp = `${W}x${H}`;
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = watchErrors(p);
  await p.goto(url);
  await p.waitForFunction(() => document.body.classList.contains('ready') && (window as any).__app, null, { timeout: 20000 });
  await p.evaluate(() => { (window as any).__app.hooks.skipIntro = true; });
  await p.evaluate(TAP_JS);
  await p.evaluate(() => {
    const w = window as any, A = w.__app;
    w.__marker = 42; w.__taps = []; w.__menus = 0;
    A.hooks.say = async () => true; A.hooks.preload = async () => {};
    A.hooks.celebrate = async () => true;
    // Each fire records which control (a stable number per element) and the screen it happened on.
    const ids = new WeakMap<Element, number>(); let n = 0;
    A.hooks.onTap = (e: Element) => { if (!ids.has(e)) ids.set(e, ++n); w.__taps.push({ el: ids.get(e), screen: A.current + (document.getElementById('spot')!.hidden ? '' : '+spot') }); };
    // Registered after the app's own listeners: sees whether the app cancelled the browser's default.
    document.addEventListener('contextmenu', e => { if (!e.defaultPrevented) w.__menus++; });
    // (Under phone emulation Chromium sends ctrl+wheel as its own pinch, non-cancelable; the zoom check covers that case.)
    addEventListener('wheel', e => { if (e.ctrlKey && e.cancelable && !e.defaultPrevented) w.__menus++; }, { passive: true });
    addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '0'].includes(e.key) && !e.defaultPrevented) w.__menus++; });
  });
  await p.evaluate(() => (window as any).__tap('#goBtn'));
  await p.waitForFunction(() => (window as any).__app.current === 'home');
  const cdp = await ctx.newCDPSession(p);

  for (const s of SCREENS) {
    await reach(p, s);
    const base = await state(p);
    const fail = (what: string) => failures.push(`${vp} ${s}: ${what}`);
    // Each gesture: run it, wait, compare. allowTaps: how many control fires are acceptable. mayChangeScreen: a legitimate tap may navigate in-app.
    const gesture = async (name: string, run: () => Promise<void>, allowTaps: number | (() => number) = 0, mayChangeScreen = false) => {
      const before = await state(p);
      await run(); await p.waitForTimeout(450);
      const after = await state(p); checks++;
      if (!after.marker) fail(`${name}: page reloaded`);
      if (after.href !== base.href) fail(`${name}: navigated to ${after.href}`);
      if (after.scale !== 1 || after.vvx || after.vvy) fail(`${name}: zoomed (scale ${after.scale}, offset ${after.vvx},${after.vvy})`);
      if (after.scroll && s !== 'sheet') fail(`${name}: scrolled ${after.scroll}px`);
      if (after.selection) fail(`${name}: selected text "${after.selection.slice(0, 20)}"`);
      if (after.menus > before.menus) fail(`${name}: browser menu/zoom default not blocked`);
      // A double trigger is the same control firing more often than allowed, or one burst of taps carrying through
      // onto a new screen or overlay. Different controls each firing once (two balloons drifting under one finger) is fine.
      const fires: { el: number; screen: string }[] = await p.evaluate(n => (window as any).__taps.slice(n), before.taps);
      const allow = typeof allowTaps === 'function' ? allowTaps() : allowTaps;
      const perEl = new Map<number, number>(); fires.forEach(f => perEl.set(f.el, (perEl.get(f.el) || 0) + 1));
      const most = Math.max(0, ...perEl.values()), screens = new Set(fires.map(f => f.screen));
      if (allow === 0 && fires.length) fail(`${name}: ${fires.length} taps fired (none allowed)`);
      else if (most > Math.max(1, allow)) fail(`${name}: one control fired ${most} times (allowed ${Math.max(1, allow)})`);
      if (screens.size > 1) fail(`${name}: taps carried through to the next screen (${[...screens].join(' → ')})`);
      if (!mayChangeScreen && (after.screen !== before.screen || after.sheet !== before.sheet)) fail(`${name}: screen changed ${before.screen} → ${after.screen}`);
      // The start screen is only shown again by the test, so the app still calls it home: wait for home to settle, then show start again.
      if (s === 'start' && (after.screen !== before.screen || fires.length)) { await p.waitForFunction(() => document.getElementById('home')!.classList.contains('on') && !document.body.classList.contains('switching')); await p.waitForTimeout(600); await reach(p, s); }
      else if (after.screen !== before.screen || after.sheet !== before.sheet) await reach(p, s);
      await p.evaluate(() => getSelection()?.removeAllRanges());
    };
    let t = await aim(p);
    const vmin = Math.min(W, H) / 100, palmR = Math.max(110, 14 * vmin) / 2 + 20;

    await gesture('palm', async () => { await touch(cdp, 'touchStart', [{ x: t.x, y: t.y, r: palmR }]); await p.waitForTimeout(120); await touch(cdp, 'touchEnd', []); });
    await gesture('resting hand (5 fingers)', async () => {
      const pts = [0, 1, 2, 3, 4].map(i => ({ x: Math.min(W - 5, t.x + (i - 2) * 30), y: Math.min(H - 5, t.y + (i % 2) * 25), id: i }));
      await touch(cdp, 'touchStart', pts.slice(0, 1)); await touch(cdp, 'touchStart', pts.slice(0, 3)); await touch(cdp, 'touchStart', pts);
      await p.waitForTimeout(300); await touch(cdp, 'touchEnd', []);
    });
    await gesture('long-press 3 s', async () => { await touch(cdp, 'touchStart', [{ x: t.x, y: t.y }]); await p.waitForTimeout(3000); await touch(cdp, 'touchEnd', []); });
    // Chromium's own pinch gesture (goes through the compositor, like a real pinch). Its fingers must stay inside
    // the window, so the scale is kept modest; the manual two-finger spread below covers big spreads.
    await gesture('pinch zoom', async () => {
      for (const scaleFactor of [1.8, 1.4]) {
        try { await cdp.send('Input.synthesizePinchGesture', { x: W / 2, y: H / 2, scaleFactor, relativeSpeed: 800, gestureSourceType: 'touch' }); return; }
        catch (e) { if (!/out of bounds/.test(String(e))) throw e; }
      }
      // Chromium refuses its synthetic pinch under mobile emulation ("Position out of bounds"): pinch with two raw
      // touch points instead, which go through the same input pipeline as a real hand.
      pinchFallback = true;
      const c = { x: W / 2, y: H / 2 }, d = Math.min(W, H) * 0.35;
      await touch(cdp, 'touchStart', [{ x: c.x - 30, y: c.y - 30, id: 0 }, { x: c.x + 30, y: c.y + 30, id: 1 }]);
      for (let i = 1; i <= 10; i++) { const k = 30 + (d - 30) * i / 10; await touch(cdp, 'touchMove', [{ x: c.x - k, y: c.y - k, id: 0 }, { x: c.x + k, y: c.y + k, id: 1 }]); }
      await touch(cdp, 'touchEnd', []);
    });
    await gesture('two-finger spread', async () => {
      await touch(cdp, 'touchStart', [{ x: W / 2 - 20, y: H / 2, id: 0 }, { x: W / 2 + 20, y: H / 2, id: 1 }]);
      for (let i = 1; i <= 8; i++) await touch(cdp, 'touchMove', [{ x: W / 2 - 20 - i * 25, y: H / 2, id: 0 }, { x: W / 2 + 20 + i * 25, y: H / 2, id: 1 }]);
      await touch(cdp, 'touchEnd', []);
    });
    for (const [edge, from, to] of [['left', [2, H / 2], [W * 0.7, H / 2]], ['right', [W - 2, H / 2], [W * 0.3, H / 2]], ['top (pull to refresh)', [W / 2, 2], [W / 2, H * 0.8]], ['bottom', [W / 2, H - 2], [W / 2, H * 0.2]]] as [string, number[], number[]][]) {
      await gesture(`swipe from ${edge}`, async () => {
        await touch(cdp, 'touchStart', [{ x: from[0], y: from[1] }]);
        for (let i = 1; i <= 12; i++) await touch(cdp, 'touchMove', [{ x: from[0] + (to[0] - from[0]) * i / 12, y: from[1] + (to[1] - from[1]) * i / 12 }]);
        await touch(cdp, 'touchEnd', []);
      });
    }
    await gesture('drag across a control', async () => {
      await touch(cdp, 'touchStart', [{ x: t.x, y: t.y }]);
      for (let i = 1; i <= 6; i++) await touch(cdp, 'touchMove', [{ x: t.x + i * 12, y: t.y + i * 8 }]);
      await touch(cdp, 'touchEnd', []);
    });
    t = await aim(p);
    // Rapid taps: 5 taps 50 ms apart on one control. Allowed: one fire per debounce window.
    // The span is measured: CDP round trips make 5 taps take longer than 5 × 50 ms.
    let span = 0;
    await gesture('rapid taps ×5', async () => {
      const t0 = Date.now();
      for (let i = 0; i < 5; i++) { await touch(cdp, 'touchStart', [{ x: t.x, y: t.y }]); await touch(cdp, 'touchEnd', []); if (i < 4) await p.waitForTimeout(50); }
      span = Date.now() - t0;
    }, () => 1 + Math.floor(span / t.debounce), true);
    t = await aim(p);
    // Double-tap as two raw taps 100 ms apart (Chromium's synthesizeTapGesture is bounded by the real headless window,
    // not the emulated viewport, so it refuses big viewports). The browser's own gesture detector sees these as a double-tap.
    let gap = 0;
    const dbl = async (x: number, y: number) => { let t0 = 0; for (let i = 0; i < 2; i++) { await touch(cdp, 'touchStart', [{ x, y }]); await p.waitForTimeout(40); await touch(cdp, 'touchEnd', []); if (i) gap = Date.now() - t0; else t0 = Date.now(); await p.waitForTimeout(100); } };
    // One fire, unless the control is a deliberately quick one (the train's passenger button) and the gap exceeded its debounce.
    await gesture('double-tap', () => dbl(t.x, t.y), () => (gap >= t.debounce ? 2 : 1), true);
    // Truly empty: a near miss beside a button counts as a tap on it, on purpose, so the spot must be a finger's width from any.
    const empty = await p.evaluate(() => { const clear = (x: number, y: number) => [[0, 0], [28, 0], [-28, 0], [0, 28], [0, -28], [20, 20], [-20, 20], [20, -20], [-20, -20]].every(([a, b]) => { const e = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, x + a)), Math.min(innerHeight - 1, Math.max(0, y + b))); return !!e && !e.closest('[data-tap],button,.panel,.fl-view'); }); for (let y = 0.15; y < 0.95; y += 0.05) for (let x = 0.02; x < 0.98; x += 0.04) { if (clear(x * innerWidth, y * innerHeight)) return { x: x * innerWidth, y: y * innerHeight }; } return null; });
    if (empty) await gesture('double-tap on empty space', () => dbl(empty.x, empty.y));
    await gesture('ctrl + wheel (trackpad zoom)', async () => { await p.mouse.move(W / 2, H / 2); await p.keyboard.down('Control'); await p.mouse.wheel(0, -400); await p.keyboard.up('Control'); });
    await gesture('ctrl + plus', async () => { await p.keyboard.press('Control+Equal'); await p.keyboard.press('Control+Minus'); });
    await gesture('right-click / menu', async () => { await p.mouse.click(t.x, t.y, { button: 'right' }); }, 0);
    await gesture('Back', async () => { await p.evaluate(() => history.back()); await p.waitForTimeout(300); });
    if (s === 'home:numbers') await p.screenshot({ path: join(SHOTS, `touch-${vp}-home-after-gestures.png`) });
  }
  if (errs.length) failures.push(`${vp} errors: ${errs.join(' | ')}`);
  await ctx.close();
  console.log(vp, 'done');
}
await b.close(); await server.close();
writeFileSync(join(SHOTS, shard ? `touch-report-${views.map(v => v.join('x')).join('_')}-${shard[1]}of${shard[2]}.json` : 'touch-report.json'), JSON.stringify(failures, null, 1));
if (pinchFallback) console.log('note: Chromium refused its synthetic pinch here; pinch was tested with two raw touch points');
console.log(`${checks} gesture checks on ${SCREENS.length} screens × ${views.length} viewports; ${failures.length} failures`);
if (failures.length) { console.log(failures.slice(0, 40).join('\n')); process.exit(1); }
