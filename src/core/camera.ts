/* A picture bigger than the screen: one finger drags it, two fingers or the wheel zoom it, and a short still press is a tap.
   A drag never counts as a tap. The browser's own zoom stays off: this moves only the picture. */
import { gsap } from 'gsap';
import { reducedMotion } from './dom';
import { hooks } from './hooks';
import { isQuiet, isRejected } from './input';

export interface Camera { fly: (x: number, y: number, s: number, seconds?: number) => Promise<void>; zoom: (by: number) => void; at: () => { x: number; y: number; s: number }; min: () => number; stop: () => void }
export function camera(view: HTMLElement, world: HTMLElement, W: number, H: number, onTap: (x: number, y: number) => void, more: { max?: number; moved?: () => void } = {}): Camera {
  const cam = { s: 1, x: 0, y: 0 }; let vw = 1, vh = 1, min = 0.1, max = 3, sharp = 0, glide: gsap.core.Tween | null = null;
  // the laid-out size, not the size on the glass: a screen is still growing into place when its game starts
  const measure = () => { vw = view.clientWidth || 1; vh = view.clientHeight || 1; min = Math.max(vw / W, vh / H); max = Math.max(more.max || 2, min * 2.6); };
  const apply = () => {
    cam.s = Math.min(max, Math.max(min, cam.s)); cam.x = Math.min(0, Math.max(vw - W * cam.s, cam.x)); cam.y = Math.min(0, Math.max(vh - H * cam.s, cam.y));
    world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`; world.style.willChange = 'transform'; clearTimeout(sharp); sharp = window.setTimeout(() => { world.style.willChange = 'auto'; }, 200); more.moved?.();
  };
  const halt = () => { glide?.kill(); glide = null; };
  const fly = (x: number, y: number, s: number, seconds = 0.9) => {
    halt(); const ts = Math.min(max, Math.max(min, s)), from = { ...cam };
    return new Promise<void>(res => { glide = gsap.to(from, { s: ts, x: vw / 2 - x * ts, y: vh / 2 - y * ts, duration: reducedMotion() ? 0.01 : seconds, ease: 'power2.inOut', onUpdate: () => { cam.s = from.s; cam.x = from.x; cam.y = from.y; apply(); }, onComplete: () => { glide = null; res(); }, onInterrupt: () => res() }); });
  };
  const middle = () => ({ x: (vw / 2 - cam.x) / cam.s, y: (vh / 2 - cam.y) / cam.s, s: cam.s });
  const pts = new Map<number, { x: number; y: number }>(); let pan: { x: number; y: number; cx: number; cy: number } | null = null, pinch: { d: number; wx: number; wy: number; s: number } | null = null, down: { id: number; x: number; y: number; t: number; many: boolean } | null = null;
  const local = (e: { clientX: number; clientY: number }) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const begin = () => {
    const [a, b] = [...pts.values()]; pan = null; pinch = null;
    if (pts.size === 1) pan = { x: a.x, y: a.y, cx: cam.x, cy: cam.y };
    if (pts.size === 2) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, wx: (mx - cam.x) / cam.s, wy: (my - cam.y) / cam.s, s: cam.s }; }
  };
  view.addEventListener('pointerdown', e => {
    if (isRejected(e)) return; halt(); try { view.setPointerCapture(e.pointerId); } catch { /* fine */ }
    pts.set(e.pointerId, local(e)); if (pts.size === 1) down = { id: e.pointerId, ...local(e), t: performance.now(), many: false }; else if (down) down.many = true; begin();
  });
  view.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, local(e)); const [a, b] = [...pts.values()];
    if (pinch && b) { cam.s = Math.min(max, Math.max(min, pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); cam.x = (a.x + b.x) / 2 - pinch.wx * cam.s; cam.y = (a.y + b.y) / 2 - pinch.wy * cam.s; apply(); }
    else if (pan) { cam.x = pan.cx + a.x - pan.x; cam.y = pan.cy + a.y - pan.y; apply(); }
  });
  const up = (e: PointerEvent, off: boolean) => {
    if (!pts.has(e.pointerId)) return; const q = pts.get(e.pointerId)!, d = down; pts.delete(e.pointerId); if (pts.size) { begin(); return; } down = pan = pinch = null;
    if (!off && d && d.id === e.pointerId && !d.many && Math.hypot(q.x - d.x, q.y - d.y) < Math.max(12, Math.min(vw, vh) * 0.025) && performance.now() - d.t < 2500 && !isRejected(e) && !isQuiet(d.t)) { hooks.onTap?.(view); onTap(e.clientX, e.clientY); }
  };
  view.addEventListener('pointerup', e => up(e, false)); view.addEventListener('pointercancel', e => up(e, true));
  view.addEventListener('wheel', e => { const q = local(e), wx = (q.x - cam.x) / cam.s, wy = (q.y - cam.y) / cam.s; cam.s = Math.min(max, Math.max(min, cam.s * Math.exp(-e.deltaY * 0.0016))); cam.x = q.x - wx * cam.s; cam.y = q.y - wy * cam.s; apply(); }, { passive: true });
  const again = () => { const m = middle(); measure(); cam.s = Math.max(min, m.s); cam.x = vw / 2 - m.x * cam.s; cam.y = vh / 2 - m.y * cam.s; apply(); };
  addEventListener('resize', again); measure(); apply();
  return { fly, zoom: by => { const m = middle(); void fly(m.x, m.y, m.s * by, 0.35); }, at: middle, min: () => min, stop: () => { halt(); clearTimeout(sharp); removeEventListener('resize', again); } };
}
