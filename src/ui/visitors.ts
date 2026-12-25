/* Home comes alive: now and then somebody small wanders through a room, and the garden and the beach turn to evening when it is evening.
   One visitor at a time, and behind every button, so it can never take a tap that was meant for a game. Off with Reduce Motion. */
import { centre, el, reducedMotion } from '../core/dom';
import { burst } from '../core/fx';
import { onTap } from '../core/input';
import { hasPics, pic } from '../core/pictures';
import { current } from '../core/screens';
import { S } from '../core/settings';
import { sfx } from '../core/sfx';

const GUESTS: Record<string, string[]> = { cosy: ['count/ladybird', 'count/butterfly'], kitchen: ['count/bee', 'count/butterfly'], garden: ['count/butterfly', 'count/bee', 'count/ladybird'], beach: ['count/butterfly', 'vehicles/plane'] };
const NIGHT = ['calm/firefly'];
export const GUEST_PICS = [...new Set([...Object.values(GUESTS).flat(), ...NIGHT, 'toy/moon'])];
export const times = { first: 7000, between: 13000 };      // the tests make these shorter
let timer = 0;

/** Between half past six in the evening and six in the morning. */
export const isEvening = (d = new Date()) => { const h = d.getHours() + d.getMinutes() / 60; return h >= 18.5 || h < 6; };
export function dusk(room: HTMLElement, id: string) {
  if (!['garden', 'beach'].includes(id) || !isEvening()) return;
  room.classList.add('eve'); const d = el('i', 'dusk'); room.querySelector('.roombg')!.after(d); if (hasPics(['toy/moon'])) d.after(el('i', 'moon3', `<img alt="" draggable="false" src="${pic('toy/moon')}">`));
}

/** Called whenever a room comes to the front: whoever was about leaves, and somebody new comes after a while. */
export function visitors(room: () => HTMLElement | undefined) {
  clearTimeout(timer); document.querySelectorAll('.guest').forEach(g => g.remove()); if (!reducedMotion()) timer = window.setTimeout(() => call(room), times.first);
}
function call(room: () => HTMLElement | undefined) {
  const r = room(), who = r && (r.classList.contains('eve') ? NIGHT : GUESTS[r.dataset.id!]); if (!r || !who || current !== 'home' || S.tab) return;
  if (!document.hidden && !document.querySelector('.guest') && hasPics(who)) come(r, who[Math.floor(Math.random() * who.length)]);
  timer = window.setTimeout(() => call(room), times.between);
}
function come(r: HTMLElement, name: string) {
  const g = el('button', 'guest', `<img alt="" draggable="false" src="${pic(name)}">`), way = name === 'vehicles/plane' ? 1 : Math.random() < 0.5 ? 1 : -1, W = r.clientWidth, H = r.clientHeight, vm = Math.min(W, H) / 100; g.tabIndex = -1; g.setAttribute('aria-hidden', 'true');
  g.classList.toggle('glow', NIGHT.includes(name)); const left = ['count/bee', 'calm/firefly'].includes(name); g.style.setProperty('--turn', String(left ? -way : way)); r.querySelector('.roomplay')!.before(g);
  const y0 = 19 * vm, high = Math.min(H * 0.2, 16 * vm), size = 13 * vm, path = Array.from({ length: 13 }, (_, i) => { const k = i / 12, x = way > 0 ? -size + k * (W + size) : W - k * (W + size), y = y0 + high / 2 * (1 + Math.sin(k * 9.4)); return { transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` }; });
  const fly = g.animate(path, { duration: 11000, easing: 'linear', fill: 'both' }); fly.finished.then(() => g.remove(), () => {});
  onTap(g, () => { if (g.classList.contains('hi')) return; g.classList.add('hi'); sfx.chime(); const [x, y] = centre(g); burst(x, y, 18); setTimeout(() => g.classList.remove('hi'), 900); });
}