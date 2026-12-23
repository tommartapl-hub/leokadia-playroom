/* Picking something up with one finger. Small children tap, drag and half-drag, so all three count:
   a tap, or letting go anywhere nearer the target than where it started, is a drop. Otherwise it floats back. */
import { centre } from './dom';
import { isQuiet, isRejected, when } from './input';

export interface CarryOpts {
  /** Where it should go. */
  target: () => Element | null;
  /** Dropped on (or tapped towards) the target. */
  drop: () => void;
  pick?: () => void;
  enabled?: () => boolean;
}
export function carry(e: HTMLElement, o: CarryOpts) {
  let g: { id: number; x: number; y: number; t: number; far: number; home: [number, number] } | null = null;
  const put = (x: number, y: number) => { e.style.transform = x || y ? `translate(${x}px,${y}px) scale(1.12)` : ''; };
  e.style.touchAction = 'none';
  e.addEventListener('pointerdown', ev => {
    if (g || isRejected(ev) || (o.enabled && !o.enabled())) return;
    g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: when(ev), far: 0, home: centre(e) };
    e.classList.add('held'); o.pick?.();
    try { e.setPointerCapture(ev.pointerId); } catch { /* no such pointer */ }
  });
  e.addEventListener('pointermove', ev => {
    if (!g || ev.pointerId !== g.id) return;
    const dx = ev.clientX - g.x, dy = ev.clientY - g.y; g.far = Math.max(g.far, Math.hypot(dx, dy)); put(dx, dy);
  });
  const end = (ev: PointerEvent) => {
    if (!g || ev.pointerId !== g.id) return;
    const { x, y, t, far, home } = g; g = null; e.classList.remove('held'); put(0, 0);
    if (ev.type === 'pointercancel' || isRejected(ev) || isQuiet(t, when(ev))) return;
    const goal = o.target(); if (!goal) return;
    const [tx, ty] = centre(goal), left = Math.hypot(tx - home[0] - (ev.clientX - x), ty - home[1] - (ev.clientY - y)), all = Math.hypot(tx - home[0], ty - home[1]);
    if (far < 24 || left < all * 0.62) o.drop();
  };
  e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
  e.addEventListener('click', ev => { if (ev.detail === 0 && (!o.enabled || o.enabled())) o.drop(); });   // keyboard
}

/** Rubbing, stirring, rolling: calls move with how far the finger has travelled. A tap counts as a short rub, so tapping works too. */
export function rub(e: HTMLElement, move: (px: number, x: number, y: number) => void, tap: number) {
  let g: { id: number; x: number; y: number; moved: boolean } | null = null;
  e.style.touchAction = 'none';
  e.addEventListener('pointerdown', ev => { if (!g && !isRejected(ev)) g = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: false }; });
  const on = (ev: PointerEvent) => {
    if (!g || ev.pointerId !== g.id) return;
    const d = Math.hypot(ev.clientX - g.x, ev.clientY - g.y); if (d < 3) return;
    g.x = ev.clientX; g.y = ev.clientY; if (d > 6) g.moved = true; move(Math.min(d, tap), ev.clientX, ev.clientY);
  };
  const end = (ev: PointerEvent) => { if (!g || ev.pointerId !== g.id) return; if (!g.moved && ev.type === 'pointerup') move(tap, ev.clientX, ev.clientY); g = null; };
  addEventListener('pointermove', on); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  return () => { removeEventListener('pointermove', on); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); };
}
