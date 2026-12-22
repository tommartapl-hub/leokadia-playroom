/* Confetti, flying words and the "no" wiggle. Confetti is skipped when the device asks for reduced motion. */
import { $, el, rnd, reducedMotion } from './dom';

type Bit = { x: number; y: number; vx: number; vy: number; r: number; c: string; rot: number; vr: number; life: number; sq: boolean };
let cv: HTMLCanvasElement, cx: CanvasRenderingContext2D;
let bits: Bit[] = [], raf = 0;
export const DPR = Math.min(window.devicePixelRatio || 1, 2);
const PARTY = ['#ff3b6b', '#ffc53d', '#2f7bff', '#38c25a', '#9b4dff', '#ff8a1f', '#ff6fcf'];

export function initFx() {
  cv = $<HTMLCanvasElement>('confetti'); cx = cv.getContext('2d')!;
  const size = () => { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; };
  addEventListener('resize', size); size();
}
export function burst(x: number, y: number, n = 36, power = 1) {
  if (reducedMotion()) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = (4 + Math.random() * 9) * power * DPR;
    bits.push({ x: x * DPR, y: y * DPR, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6 * DPR, r: (6 + Math.random() * 8) * DPR, c: rnd(PARTY), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, life: 1, sq: Math.random() < 0.5 });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
export function shower() {
  if (reducedMotion()) return;
  for (let i = 0; i < 160; i++) bits.push({ x: Math.random() * cv.width, y: -Math.random() * cv.height * 0.6, vx: (Math.random() - 0.5) * 3 * DPR, vy: (3 + Math.random() * 5) * DPR, r: (7 + Math.random() * 9) * DPR, c: rnd(PARTY), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, life: 1.7, sq: Math.random() < 0.5 });
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  cx.clearRect(0, 0, cv.width, cv.height);
  for (const p of bits) {
    p.x += p.vx; p.y += p.vy; p.vy += 0.22 * DPR; p.vx *= 0.99; p.rot += p.vr; p.life -= 0.006;
    cx.save(); cx.globalAlpha = Math.max(0, Math.min(1, p.life)); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillStyle = p.c;
    if (p.sq) cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); else { cx.beginPath(); cx.arc(0, 0, p.r / 2, 0, 7); cx.fill(); }
    cx.restore();
  }
  bits = bits.filter(p => p.life > 0 && p.y < cv.height + 60);
  raf = bits.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), 0);
}
export function flyWord(text: string, x: number, y: number, color: string) {
  const w = el('div', 'flyword'); w.textContent = text;
  w.style.left = x + 'px'; w.style.top = y + 'px'; w.style.color = color;
  document.body.appendChild(w); setTimeout(() => w.remove(), 1300);
}
export function shake(e: Element) { e.classList.remove('no'); void (e as HTMLElement).offsetWidth; e.classList.add('no'); }
