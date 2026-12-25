/* The painted look: which painting stands behind each screen, which pictures each game needs ready,
   and the hand-drawn control icons. One scene is held at a time, so Safari never keeps the whole app's paintings in memory. */
import { $, el } from './dom';
import { dropPics, holdPics, pic, picsIn } from './pictures';

export const SCENES: Record<string, string> = {
  start: 'screens/home-door', pause: 'screens/break-night', stickers: 'screens/stickers-desk', treasures: 'screens/stickers-desk',
  dice: 'screens/memory-rug', more: 'screens/howmany-market', trail: 'screens/find-funfair', bonds: 'screens/count-farm', mix: 'screens/paint-table', hide: 'screens/words-meadow',
  count: 'screens/count-farm', find: 'screens/find-funfair', howmany: 'screens/howmany-market', train: 'screens/train-valley', bubbles: 'screens/bubbles-sea',
  animals: 'screens/words-meadow', vehicles: 'screens/words-road', body: 'screens/family-wall', food: 'screens/food-picnic', opposites: 'screens/size-hill',
  colours: 'screens/colours-town', shapes: 'screens/shapes-workshop', paint: 'screens/paint-table', memory: 'screens/memory-rug', family: 'screens/family-wall',
  findmap: 'screens/stickers-desk', egg: 'screens/home-room', toys: 'screens/home-room', cook: 'cook/kitchen', swim: 'swim/pool', football: 'football/pitch', space: 'space/sky', dino: 'dino/valley', pirate: 'pirate/sea', ocean: 'ocean/sunny', gems: 'gem/cave', kind: 'kind/garden', abc: 'abc/desk', puzzles: 'screens/memory-rug', guess: 'screens/home-room', music: 'music/stage', stories: 'home/cosy', calm: 'calm/night', phrases: 'phrase/street', encyk: 'encyk/library',
};
/** Folders of small pictures each screen draws from. */
const SETS: Record<string, string[]> = {
  count: ['count'], howmany: ['count'], more: ['count'], bonds: ['count'], train: ['count', 'train'], animals: ['animals'], memory: ['animals'], vehicles: ['vehicles'], food: ['food'], opposites: ['size'], stickers: ['stickers'],
  findmap: ['poland', 'london', 'egypt', 'aztecs', 'moon', 'safari', 'japan', 'brazil', 'arctic', 'sea'].map(p => 'find-' + p),
};

const ready: Record<string, HTMLImageElement> = {};
/** Load what a screen needs while the old one is still showing. */
export async function prepareLook(id: string) {
  const name = SCENES[id], url = name && pic(name);
  const jobs: Promise<unknown>[] = [];
  if (SETS[id]) jobs.push(holdPics('look-' + id, SETS[id].flatMap(picsIn)));
  if (url && !ready[name]) { const i = new Image(); i.src = url; jobs.push(i.decode().then(() => { ready[name] = i; }, () => { ready[name] = i; })); }
  await Promise.all(jobs);
}
let shown = '';
export function showLook(id: string) {
  const name = SCENES[id] || '', old = shown;
  if (id !== old) {
    shown = id;
    if (SETS[old]) setTimeout(() => { if (shown !== old) dropPics('look-' + old); }, 1500);
    for (const k of Object.keys(ready)) if (k !== name) delete ready[k];
  }
  let box = document.getElementById('scenery');
  if (!box) { box = el('div'); box.id = 'scenery'; box.setAttribute('aria-hidden', 'true'); document.querySelector('.sky')!.after(box); }
  const url = name && pic(name);
  document.body.dataset.scene = url ? name : '';
  if (!url) { box.innerHTML = ''; return; }
  if ((box.firstElementChild as HTMLImageElement | null)?.dataset.name === name) return;
  const i = ready[name] || new Image(); if (!i.src) i.src = url; i.alt = ''; i.dataset.name = name; i.draggable = false;
  box.innerHTML = ''; box.appendChild(i);
}
export const refreshLook = () => { if ($('start').classList.contains('on')) showLook('start'); };

/* Icons drawn with the same dark brown line as the paintings. */
const K = 'stroke="#3b2a25" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"';
const svg = (body: string) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96">${body}</svg>`);
export const ICONS: Record<string, string> = {
  '1f3e0': svg(`<path d="M5.5 11v9.5h13V11" fill="#ffd98a" ${K}/><path d="M2.5 12.5 12 4l9.500 8.500" fill="#f2594b" ${K}/><path d="M10 20.500V15h4v5.500" fill="#a86a3a" ${K}/>`),
  '1f50a': svg(`<path d="M3 9v6h4l6 5V4L7 9z" fill="#5bb8e8" ${K}/><path d="M16 8.500q2.500 3.500 0 7M18.800 6q4.500 6 0 12" fill="none" ${K}/>`),
  '1f442': svg(`<path d="M7 10a5.500 5.500 0 0 1 11 0c0 4-3.500 4.500-3.500 7.500a3 3 0 0 1-5.600 1.500" fill="#f7c9a5" ${K}/><path d="M9.800 10.200a2.700 2.700 0 0 1 5.400 0c0 1.800-2 2-2 3.600" fill="none" ${K}/>`),
  '1f50d': svg(`<path d="m14.500 14.500 6 6" stroke="#3b2a25" stroke-width="4.600" stroke-linecap="round"/><path d="m15 15 5.400 5.400" stroke="#c98a4b" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="10" r="6.800" fill="#d8f1fb" ${K}/><path d="M6.500 9.500a3.600 3.600 0 0 1 2.800-3" fill="none" stroke="#fff" stroke-width="1.500" stroke-linecap="round"/>`),
  '1f446': svg(`<path d="M9.500 12.500V4.800a1.700 1.700 0 0 1 3.400 0v5.700l4.600 1.100c1.500.4 2.200 1.500 1.900 3l-.9 4c-.4 1.700-1.600 2.900-3.400 2.900h-3.400c-1.300 0-2.300-.6-3-1.700l-3.500-5.200c-1-1.700 1-3.100 2.300-1.900z" fill="#ffd9b8" ${K}/>`),
  '1f5d1': svg(`<path d="M6 8h12l-1.200 12.500H7.200z" fill="#8fd0c0" ${K}/><path d="M4.500 7.500h15M9.500 7V4.500h5V7M10 11.500v5.500M14 11.500v5.500" fill="none" ${K}/>`),
  '1f512': svg(`<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" ${K}/><rect x="5" y="11" width="14" height="9.500" rx="2" fill="#ffc83d" ${K}/><path d="M12 14.500v2.500" ${K}/>`),
  '2728': svg(`<path d="M10 3.500 12 9l5.500 2-5.500 2-2 5.500L8 13l-5.500-2L8 9z" fill="#ffc83d" ${K}/><path d="m18 15 .9 2.300 2.300.9-2.300.9L18 21.400l-.9-2.300-2.300-.9 2.300-.9z" fill="#ffc83d" ${K}/>`),
  '2b50': svg(`<path d="m12 2.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z" fill="#ffc83d" ${K}/>`),
};
