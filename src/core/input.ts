/* ======================================================================
   Toddler-proof touch.
   - A tap counts on RELEASE, only if the finger stayed close to where it went down,
     the press wasn't extremely long, and the same control didn't fire a moment ago.
   - Palms (large contact area) are ignored. While 3 or more fingers are down,
     every touch is ignored, until all fingers have lifted.
   - Grown-up and exit controls use onHold() instead of onTap().
   - The page itself can't zoom, scroll, select, open menus, drag pictures or
     navigate back (installGuards).
   ====================================================================== */
import { hooks } from './hooks';
import { vmin } from './dom';

const active = new Map<number, { palm: boolean }>();
let lockGen = 0;          // bumps every time a multi-finger lock starts
let locked = false;       // true while 3+ fingers have been down and not all have lifted

const palmSize = () => Math.max(110, 14 * vmin());
const slop = () => Math.max(14, 3 * vmin());
const isPalm = (e: PointerEvent) => e.pointerType === 'touch' && Math.max(e.width || 0, e.height || 0) > palmSize();
const MAX_PRESS_MS = 2500;
/** When the finger really touched. While a big picture is being drawn, touches wait in a queue: judged by the clock when their turn comes,
    an old tap would look like a new one. (A browser with an odd clock gets the time now.) */
export const when = (e: Event) => { const n = performance.now(), t = e.timeStamp; return t > 0 && t <= n && n - t < 10000 ? t : n; };

function track() {
  addEventListener('pointerdown', e => {
    // Still drumming during a quiet moment? Keep it quiet until she pauses.
    const t = when(e); if (t < quietUntil) quietUntil = Math.max(quietUntil, t + QUIET_MS);
    active.set(e.pointerId, { palm: isPalm(e) });
    const touches = [...active.keys()].length;
    if (e.pointerType === 'touch' && touches >= 3 && !locked) { locked = true; lockGen++; }
  }, true);
  const lift = (e: PointerEvent) => { active.delete(e.pointerId); if (active.size === 0) locked = false; };
  addEventListener('pointerup', lift, true);
  addEventListener('pointercancel', lift, true);
}

/** True if this pointer event should be ignored (palm, many fingers, secondary mouse button). */
export function isRejected(e: PointerEvent): boolean {
  if (locked) return true;
  if (e.pointerType === 'mouse' && e.button > 0) return true;
  const a = active.get(e.pointerId);
  return isPalm(e) || !!(a && a.palm);
}

/* Quiet moment: when a new screen or an overlay appears (or goes), taps are ignored for a moment, and so is any
   touch that began before the change. Touches during the quiet moment extend it, so drumming stays ignored until a pause. Otherwise a toddler drumming on one spot taps a home tile, then the card
   that appears under her finger, then the picture that opens, and so on. */
const QUIET_MS = 350;
let quietUntil = 0, changedAt = 0;
export function quiet(ms = QUIET_MS) {
  const more = () => { quietUntil = Math.max(quietUntil, performance.now() + ms); }; changedAt = performance.now(); more();
  requestAnimationFrame(() => setTimeout(more));     // counted from when she can see the new screen: a big picture takes a moment to draw
}
/** Sections that change pages inside themselves say so here. A different kind of page gets the same quiet moment as a new screen;
    the next page of the same kind (next letter, next animal) does not, so turning pages quickly still works. */
let lastPage = '';
export function turned(name: string) { if (name !== lastPage) quiet(); lastPage = name; }
export const isQuiet = (downAt: number, at = performance.now()) => at < quietUntil || downAt < changedAt;
const OVERLAYS = new Set(['spot', 'cheer', 'sheet']);
function watchScreens() {
  new MutationObserver(list => {
    for (const m of list) {
      const t = m.target as HTMLElement;
      if (m.attributeName === 'hidden' && OVERLAYS.has(t.id)) { quiet(); return; }
      if (m.attributeName === 'class' && t.classList.contains('stage') && /\bon\b/.test(m.oldValue || '') !== t.classList.contains('on')) { quiet(); return; }
    }
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'hidden'], attributeOldValue: true });
}

export interface TapOpts { debounce?: number }
/** Call fn when the element is tapped (on release). Also fires on keyboard Enter/Space for accessibility. */
export function onTap(el: Element, fn: (e: Event) => void, opts: TapOpts = {}) {
  const debounce = opts.debounce ?? 320;
  let down: { id: number; x: number; y: number; t: number; gen: number; far: boolean } | null = null;
  let last = -1e9;
  (el as HTMLElement).dataset.tap = String(debounce);   // marks tappable controls (the touch tests use this)
  const fire = (e: Event, downAt = when(e)) => {
    const now = when(e);
    if (isQuiet(downAt, now)) return;
    if (now - last < debounce) return;
    last = now;
    if (hooks.onTap) hooks.onTap(el);
    fn(e);
  };
  el.addEventListener('pointerdown', ev => {
    const e = ev as PointerEvent;
    if (isRejected(e) || (!e.isPrimary && e.pointerType !== 'touch')) { down = null; return; }
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: when(e), gen: lockGen, far: false };
  });
  el.addEventListener('pointermove', ev => {
    const e = ev as PointerEvent;
    if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > slop()) down.far = true;
  });
  el.addEventListener('pointerup', ev => {
    const e = ev as PointerEvent, d = down; down = null;
    if (!d || e.pointerId !== d.id) return;
    if (d.far || d.gen !== lockGen || locked || isRejected(e)) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > slop()) return;
    if (when(e) - d.t > MAX_PRESS_MS) return;
    fire(e, d.t);
  });
  el.addEventListener('pointercancel', () => { down = null; });
  // Keyboard activation (detail 0). Real mouse/touch clicks are ignored here: pointerup already handled them.
  el.addEventListener('click', ev => { if ((ev as MouseEvent).detail === 0) fire(ev); });
}

/** Press and hold for ms to activate (grown-up and exit controls). Adds .holding while held, for a progress ring. */
export function onHold(el: HTMLElement, ms: number, fn: () => void) {
  let t = 0, start: { id: number; x: number; y: number; gen: number } | null = null;
  const stop = () => { clearTimeout(t); t = 0; start = null; el.classList.remove('holding'); };
  el.addEventListener('pointerdown', ev => {
    const e = ev as PointerEvent;
    e.preventDefault();
    if (isRejected(e) || start) return;
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, gen: lockGen };
    el.classList.add('holding');
    t = window.setTimeout(() => {
      const ok = start && start.gen === lockGen && !locked;
      stop();
      if (ok) { if (hooks.onTap) hooks.onTap(el); fn(); }
    }, ms);
  });
  el.addEventListener('pointermove', ev => {
    const e = ev as PointerEvent;
    if (start && e.pointerId === start.id && Math.hypot(e.clientX - start.x, e.clientY - start.y) > slop()) stop();
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => el.addEventListener(n, stop));
  el.addEventListener('keydown', ev => { const k = (ev as KeyboardEvent).key; if (k === 'Enter' || k === ' ') { ev.preventDefault(); fn(); } });
}

/* Places where grown-ups need normal behaviour: the settings panel scrolls, and its form fields can be typed in and selected. */
const grownUpArea = (t: EventTarget | null) => t instanceof Element && !!t.closest('.panel');

export function installGuards() {
  track();
  watchScreens();
  const no = (e: Event) => { if (e.cancelable) e.preventDefault(); };
  // Pinch and pan: only the grown-ups' panel may scroll, and only with one finger.
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !grownUpArea(e.target)) no(e); }, { passive: false });
  document.addEventListener('touchstart', e => { if (e.touches.length > 1) no(e); }, { passive: false });
  // iOS double-tap zoom and its magnifier: cancel the touchend's default outside the panel (taps are pointer events, so nothing is lost).
  document.addEventListener('touchend', e => { if (!grownUpArea(e.target)) no(e); }, { passive: false });
  // Safari's own pinch gesture events.
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(n => document.addEventListener(n, no, { passive: false } as AddEventListenerOptions));
  // Ctrl/trackpad zoom and any wheel scrolling of the play area.
  addEventListener('wheel', e => { if (e.ctrlKey || !grownUpArea(e.target)) no(e); }, { passive: false });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0', '_'].includes(e.key)) no(e);
    if (e.key === 'Backspace' && !(e.target instanceof HTMLInputElement)) no(e);
  });
  // Menus, selection, picture dragging, double-click.
  document.addEventListener('contextmenu', no);
  document.addEventListener('selectstart', e => { if (!grownUpArea(e.target)) no(e); });
  document.addEventListener('dragstart', no);
  document.addEventListener('dblclick', no);
  // Back / swipe-back stays in the app: keep one extra history entry and put it back whenever it is used.
  try {
    history.replaceState({ playroom: 'base' }, '');
    history.pushState({ playroom: 'trap' }, '');
    addEventListener('popstate', () => { history.pushState({ playroom: 'trap' }, ''); });
  } catch { /* file:// or sandboxed */ }
}

/** Fullscreen (where allowed) and keep the screen awake. Called from the first tap. */
export function goFullscreen() {
  const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
  const d = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (!standalone && !document.fullscreenElement) {
    try { const p = d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen && d.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch { /* not allowed */ }
  }
  keepAwake();
}
let wake: { release: () => Promise<void> } | null = null;
async function keepAwake() {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (nav.wakeLock && !wake) { wake = await nav.wakeLock.request('screen'); (wake as unknown as EventTarget).addEventListener?.('release', () => { wake = null; }); }
  } catch { /* not allowed */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !wake) keepAwake(); });
