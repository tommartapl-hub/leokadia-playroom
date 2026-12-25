/* A full-screen scene inside a game, and sand that can be brushed away. Used by the dinosaurs, the pirates and the ocean. */
import { rub } from './carry';
import { el, vmin } from './dom';
import { turned } from './input';
import type { Act } from './screens';
import { sfx } from './sfx';

/** A new scene in place of the last one. Everything put in `off` is stopped when the next one opens. --top is the bottom of the header, however many lines its words take. */
export function scene(a: Act, name: string, cls: string, bg: string | undefined) {
  a.stop?.(); const off: (() => void)[] = []; a.stop = () => off.splice(0).forEach(f => f()); a.locked = false; a.repeat = undefined; turned(name + '-' + cls);
  const root = el('div', `dino ${name} ${cls}`, `<img class="dnbg" alt="" src="${bg}">`); a.play.innerHTML = ''; a.play.appendChild(root);
  const top = () => root.style.setProperty('--top', a.pillBox.getBoundingClientRect().bottom - a.root.getBoundingClientRect().top + 1.5 * vmin() + 'px');
  const see = new ResizeObserver(top); see.observe(a.pillBox); see.observe(root); top(); off.push(() => see.disconnect());
  return { root, off };
}
/** Play a one-off movement again from its beginning. */
export const act = (e: Element, cls: string) => { e.classList.remove(cls); void (e as HTMLElement).offsetWidth; e.classList.add(cls); };

/** Covers the pit with sand. brushed(x, y, r) is called for every place she has cleaned, in the pit's own pixels; it may stop the digging by making live() false. */
export function sandpit(pit: HTMLElement, live: () => boolean, brushed: (x: number, y: number, r: number) => void): () => void {
  const sand = el('canvas', 'dnsand'), ctx = sand.getContext('2d')!; let W = 0, H = 0; pit.appendChild(sand);
  const cover = () => {
    const w = pit.clientWidth, h = pit.clientHeight; if (!w || !h || (w === W && h === H)) return;
    const k = Math.min(devicePixelRatio || 1, 1.5), old = W ? el('canvas') : null;
    if (old) { old.width = sand.width; old.height = sand.height; old.getContext('2d')!.drawImage(sand, 0, 0); }
    W = w; H = h; sand.width = Math.round(w * k); sand.height = Math.round(h * k); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalCompositeOperation = 'source-over';
    if (old) { ctx.drawImage(old, 0, 0, w, h); return; }        // the screen turned: what she has dug stays dug
    ctx.fillStyle = '#e6c48c'; ctx.fillRect(0, 0, w, h);
    const v = vmin();
    for (let i = 0; i < 26; i++) { ctx.strokeStyle = i % 2 ? '#d3aa6c70' : '#f6deb080'; ctx.lineWidth = 0.6 * v; const x = Math.random() * w, y = Math.random() * h, l = (8 + Math.random() * 14) * v; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 2.4 * v, x + l, y); ctx.stroke(); }
    for (let i = 0; i < 420; i++) { ctx.fillStyle = ['#c99a5a90', '#fff0cc90', '#b9874c80'][i % 3]; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, (0.15 + Math.random() * 0.35) * v, 0, 7); ctx.fill(); }
  };
  const see = new ResizeObserver(cover); see.observe(pit); cover();
  const brush = (x: number, y: number) => {
    const r = 8.5 * vmin(); ctx.globalCompositeOperation = 'destination-out';
    for (const [k, alpha] of [[1, 0.45], [0.82, 1]] as const) { ctx.fillStyle = `rgba(0,0,0,${alpha})`; ctx.beginPath(); ctx.arc(x, y, r * k, 0, 7); ctx.fill(); }
    brushed(x, y, r);
  };
  let last: { x: number; y: number; t: number } | null = null, heard = 0;
  const stop = rub(sand, (_px, cx, cy) => {
    if (!live()) return; const r = sand.getBoundingClientRect(), x = (cx - r.left) * W / r.width, y = (cy - r.top) * H / r.height, t = performance.now();
    const from = last && t - last.t < 90 ? last : { x, y }, steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (4 * vmin())));
    for (let i = 1; i <= steps && live(); i++) brush(from.x + (x - from.x) * i / steps, from.y + (y - from.y) * i / steps);
    last = { x, y, t }; if (t - heard > 170) { heard = t; sfx.swish(); }
  }, 12);
  return () => { see.disconnect(); stop(); };
}
/** Marks which of 15 spots on a buried thing have been cleaned. */
export function dug(e: HTMLElement, seen: Set<number>, x: number, y: number, r: number) {
  const cx = e.offsetLeft, cy = e.offsetTop, w = e.offsetWidth, h = e.offsetHeight;
  for (let i = 0; i < 15; i++) if (Math.hypot(cx + ((i % 3) / 2 - 0.5) * w * 0.8 - x, cy + (Math.floor(i / 3) / 4 - 0.5) * h * 0.8 - y) < r * 0.9) seen.add(i);
  return seen.size >= 9;
}