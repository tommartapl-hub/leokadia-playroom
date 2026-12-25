/* Home: a little house with five rooms side by side (playroom, sitting room, kitchen, garden, beach). Everything in a room is a button.
   Drag the room, or use the arrows, to walk to the next one. Numbers, Words and Colours open a shelf with their games.
   Things are ordinary taps; the gear is press-and-hold. */
import { img } from '../core/art';
import { $, centre, el, esc, reducedMotion, sleep, vmin } from '../core/dom';
import { burst } from '../core/fx';
import { isRejected, onTap } from '../core/input';
import { fitGrid } from '../core/layout';
import { PLACES, arrange, arrangePlayroom } from './rooms';
import { hasPics, holdPics, pic } from '../core/pictures';
import { ACTS, alive, current, go, registerScreen, screenToken } from '../core/screens';
import { S, T, label, save } from '../core/settings';
import { sfx } from '../core/sfx';
import { say } from '../core/voice';
import { eggsReady, nextFoil } from '../activities/eggs/basket';
import { GUEST_PICS, dusk, visitors } from './visitors';

export const TABS = [
  { id: 'numbers', key: 'tab_numbers', games: ['count', 'find', 'howmany', 'train', 'bubbles', 'dice', 'more', 'trail', 'bonds'] },
  { id: 'words', key: 'tab_words', games: ['animals', 'vehicles', 'body', 'food', 'opposites', 'hide'] },
  { id: 'art', key: 'tab_art', games: ['colours', 'mix', 'shapes', 'paint', 'memory'] },
];
interface Thing { id: string; pic: string; key?: string; tab?: string; game?: string; says?: string; over?: string; then?: string; more?: string[] }
/** Leokadia's four walking steps (tools/leo_moves.py): one canvas, a little taller than her other pictures. */
const STEPS = [1, 2, 3, 4].map(n => 'leokadia/step-' + n), STEP_MS = 520;
const THINGS: Record<string, Thing> = {
  numbers: { id: 'numbers', pic: 'home/numbers', key: 'tab_numbers', tab: 'numbers' },
  words: { id: 'words', pic: 'home/words', key: 'tab_words', tab: 'words' },
  art: { id: 'art', pic: 'home/art', key: 'tab_art', tab: 'art' },
  family: { id: 'family', pic: 'home/family', key: 'tab_family', game: 'family' },
  stickers: { id: 'stickers', pic: 'home/stickers', key: 't_stickers', game: 'stickers' },
  letters: { id: 'letters', pic: 'home/letters', key: 'ab_title', game: 'abc' },
  puzzles: { id: 'puzzles', pic: 'home/puzzles', key: 'pz_title', game: 'puzzles' },
  encyk: { id: 'encyk', pic: 'encyk/book', key: 'ek_title', game: 'encyk' },
  treasures: { id: 'treasures', pic: 'football/medal-gold', key: 'tr_title', game: 'treasures' },
  leo: { id: 'leo', pic: 'leokadia/front', says: 'hello', more: ['leokadia/blink', 'leokadia/jumping', ...STEPS] },
  cook: { id: 'cook', pic: 'cook/pot', key: 'ck_title', game: 'cook' },
  babcia: { id: 'babcia', pic: 'cook/babcia-wave', over: 'cook/babcia-arm', says: 'ck_title', then: 'cook' },
  toys: { id: 'toys', pic: 'egg/foil-flowers', key: 'eg_toys', game: 'toys' },
  guess: { id: 'guess', pic: 'egg/foil-stars', key: 'eq_title', game: 'guess' },
  music: { id: 'music', pic: 'home/music', key: 'mu_title', game: 'music' },
  stories: { id: 'stories', pic: 'home/stories', key: 'st_title', game: 'stories' },
  calm: { id: 'calm', pic: 'home/calm', key: 'cc_title', game: 'calm' },
  phrases: { id: 'phrases', pic: 'home/phrases', key: 'ph_title', game: 'phrases' },
  football: { id: 'football', pic: 'football/tile', key: 'fb_title', game: 'football' },
  findmap: { id: 'findmap', pic: 'home/find', key: 'fl_title', game: 'findmap' },
  space: { id: 'space', pic: 'home/rocket', key: 'sp_title', game: 'space' },
  dino: { id: 'dino', pic: 'dino/tile', key: 'dn_title', game: 'dino' },
  swim: { id: 'swim', pic: 'swim/duck', key: 'sw_title', game: 'swim' },
  pirate: { id: 'pirate', pic: 'pirate/tile', key: 'pr_title', game: 'pirate' },
  ocean: { id: 'ocean', pic: 'ocean/tile', key: 'se_title', game: 'ocean' },
  gems: { id: 'gems', pic: 'gem/tile', key: 'gm_title', game: 'gems' },
  kind: { id: 'kind', pic: 'kind/tile', key: 'kh_title', game: 'kind' },
};
const ROOMS = [
  { id: 'playroom', scene: 'screens/home-room', things: ['encyk', 'leo', 'words', 'stickers', 'letters', 'numbers', 'art', 'puzzles'] },
  { id: 'cosy', scene: 'home/cosy', things: ['stories', 'music', 'family', 'treasures', 'phrases', 'calm'] },
  { id: 'kitchen', scene: 'cook/kitchen', things: ['cook', 'babcia', 'toys', 'guess'] },
  { id: 'garden', scene: 'screens/words-meadow', things: ['football', 'findmap', 'space', 'dino', 'kind'] },
  { id: 'beach', scene: 'pirate/beach', things: ['pirate', 'ocean', 'gems', 'swim'] },
];
/** A thing is in the room only once it works: its pictures are there and its game is ready. */
const picsOf = (t: Thing) => [t.pic, ...(t.over ? [t.over] : []), ...(t.more || [])];
const works = (t: Thing): boolean => hasPics(picsOf(t)) && (t.id !== 'toys' || eggsReady()) && (t.id !== 'babcia' || works(THINGS.cook))
  && (!t.game || !ACTS[t.game]?.ready || ACTS[t.game].ready());
const rooms = () => ROOMS.filter(r => hasPics([r.scene]) && r.things.some(t => works(THINGS[t]) && !THINGS[t].says));

/** Things whose picture did not arrive (a poor connection, a half-saved app). */
const broken = new Set<string>();
/** Sections that should be on Home but cannot open, for the message in the grown-ups' corner. Nothing goes missing without a word. */
export const missingSections = () => ROOMS.flatMap(r => r.things.map(id => THINGS[id]).filter(t => t.key && (broken.has(t.id) || !works(t) || !hasPics([r.scene])))).map(t => T[t.key!][0].replace(/[!?]$/, ''));

let room = 0, settle = 0, track: HTMLElement;

export function initHome() {
  'Leokadia'.split('').forEach((ch, i) => {
    const s = el('span'); s.textContent = ch; s.style.animationDelay = (i * 0.12) + 's';
    s.style.setProperty('--c', ['#f2594b', '#f08a2c', '#e3a600', '#5fae4e', '#3f9bd1', '#7b5ea7', '#d9608f', '#f2594b'][i]);
    $('name').appendChild(s);
  });
  track = el('div', 'track3'); $('rooms').appendChild(track);
  $('home').querySelectorAll<HTMLElement>('[data-room]').forEach(b => onTap(b, () => { sfx.whoosh(); walk(room + +b.dataset.room!); }));
  onTap($('shelfBack'), () => { sfx.tap(); S.tab = ''; save(); drawHome(); });
  dragRooms($('rooms')); new ResizeObserver(settleRooms).observe($('rooms'));
  registerScreen('home', {
    keys: () => ['hello', 'home', ...Object.values(THINGS).filter(t => t.key).map(t => t.key!)],
    prepare: () => holdPics('home', [...ROOMS.map(r => r.scene), ...Object.values(THINGS).flatMap(picsOf), ...GUEST_PICS]),
    draw: drawHome,
  });
}

export function drawHome() {
  const tab = TABS.find(t => t.id === S.tab);
  $('home').classList.toggle('shelf', !!tab);
  drawRooms();
  const tiles = $('tiles'); tiles.innerHTML = ''; tiles.removeAttribute('style');
  if (!tab) return;
  const [l1, l2] = label(tab.key);
  $('shelfName').innerHTML = `<span class="w1">${esc(l1)}</span>${l2 ? `<span class="w2">${esc(l2)}</span>` : ''}`;
  tab.games.forEach((gid, i) => {
    const g = ACTS[gid], b = el('button', 'tile grow');
    b.style.cssText = `--a:${g.a};--b:${g.b};--s:${g.s};--d:${i * 0.35}s;--g:${i * 0.06}s`; b.dataset.game = gid;
    const [t1, t2] = label(g.key);
    b.innerHTML = `<span class="art ${g.digits ? 'digits' : ''}">${g.digits || img(g.art!)}</span><span class="txt"><span class="t1">${esc(t1)}</span>${t2 ? `<span class="t2">${esc(t2)}</span>` : ''}</span>`;
    onTap(b, () => { sfx.chime(); const [x, y] = centre(b); burst(x, y, 24); go(gid); });
    tiles.appendChild(b);
  });
  fitGrid(tiles, [{ cls: 'lay-row', aspect: 0.5, max: 60 }, { cls: 'lay-col', aspect: 1.05, max: 44, weight: 0.95 }]);
}

function drawRooms() {
  const list = rooms(); room = Math.max(0, Math.min(room, list.length - 1)); track.innerHTML = '';
  list.forEach(r => {
    const box = el('div', 'room r-' + r.id, `<img class="roombg" alt="" draggable="false" src="${pic(r.scene)}"><div class="roomplay"><div class="roomgrid"></div></div>`);
    const grid = box.querySelector<HTMLElement>('.roomgrid')!;
    r.things.map(t => THINGS[t]).filter(works).forEach((t, i) => grid.appendChild(drawThing(t, i)));
    track.appendChild(box); box.classList.toggle('placed', !!PLACES[r.id]); box.dataset.id = r.id; dusk(box, r.id);
  });
  settleRooms();
  place(0, false); if (!S.tab) walkIn(-1);
}

/** Things stand on their spots in the painting; worked out again when the screen turns. */
function settleRooms() { for (const r of track.children as HTMLCollectionOf<HTMLElement>) if (PLACES[r.dataset.id!]) arrange(r, PLACES[r.dataset.id!]); else arrangePlayroom(r.querySelector('.roomgrid')!); }

function drawThing(t: Thing, i: number) {
  const b = el('button', 'roomthing t-' + t.id), [l1, l2] = t.key ? label(t.key) : ['', ''];
  const src = t.id === 'toys' ? 'egg/foil-' + nextFoil() : t.pic, n = t.id === 'stickers' ? S.stickers : t.id === 'toys' ? S.eggs.waiting : 0;
  b.innerHTML = `<span class="pic"><i class="shade"></i>${t.over ? `<img class="over" alt="" draggable="false" src="${pic(t.over)}">` : ''}<img class="main" alt="" draggable="false" src="${pic(src)}">${t.id === 'leo' ? `<img class="blink" alt="" draggable="false" src="${pic('leokadia/blink')}"><img class="up" alt="" draggable="false" src="${pic('leokadia/jumping')}">${steps()}` : ''}</span>`
    + (t.key ? `<span class="sign"><span class="t1">${esc(l1)}</span>${l2 && l2 !== l1 ? `<span class="t2">${esc(l2)}</span>` : ''}</span>` : '')
    + (n ? `<b class="howmany">${n}</b>` : '');
  b.style.setProperty('--d', (i * 0.7 % 3) + 's'); b.dataset.thing = t.id;
  const main = b.querySelector<HTMLImageElement>('.main')!; main.onerror = () => broken.add(t.id); main.onload = () => { broken.delete(t.id); };
  if (t.tab) b.dataset.tab = t.tab; else if (t.game) b.dataset.game = t.game;
  b.setAttribute('aria-label', l1 || (t.id === 'leo' ? 'Leokadia' : 'Grandma Bear: let’s cook'));
  onTap(b, () => {
    const [x, y] = centre(b); burst(x, y, 20); b.classList.remove('hop3'); void b.offsetWidth; b.classList.add('hop3');
    if (t.then) { void invite(b, t); return; }
    if (t.says) { sfx.boing(); say(t.says); if (t.id === 'leo') jump(b); return; }
    sfx.chime();
    if (t.tab) { S.tab = t.tab; save(); drawHome(); say(t.key!); return; }
    if (t.game === 'stickers') go('stickers').then(() => { if (current === 'stickers') say('t_stickers'); }); else go(t.game!);
  });
  return b;
}

/* ---------- Leokadia moves ---------- */
const steps = () => STEPS.map((s, i) => `<img class="step" style="--n:${i}" alt="" draggable="false" src="${pic(s)}">`).join('');
const strides = (b: HTMLElement) => { for (const i of b.querySelectorAll<HTMLElement>('.step')) i.style.setProperty('--step', STEP_MS + 'ms'); };

/** She walks to her place in the playroom, then stands there and blinks. from: -1 from the left, 1 from the right. wait: until the room has
    stopped sliding. Taps work all the while. */
let walkNo = 0;
function walkIn(from: number, wait = 0) {
  const b = track.children[room]?.querySelector<HTMLElement>('.t-leo'); if (!b || reducedMotion() || !hasPics(STEPS)) return;
  const no = ++walkNo; b.classList.remove('walks', 'jumps');
  if (wait) { b.classList.add('away'); window.setTimeout(() => { if (no === walkNo && b.classList.contains('away')) walkIn(from); }, wait); return; }
  b.classList.remove('away'); if (!b.offsetParent) return;      // Home has been left meanwhile
  const me = b.getBoundingClientRect(), host = $('rooms').getBoundingClientRect(), x = b.offsetLeft + (b.offsetParent as HTMLElement).getBoundingClientRect().left - track.children[room].getBoundingClientRect().left;
  const far = from < 0 ? -(x + me.width * 1.3) : host.width - x + me.width * 0.3, ms = Math.max(900, Math.min(2100, Math.abs(far) / me.width * 420));
  strides(b); b.style.setProperty('--turn', String(-from)); b.classList.add('walks');
  b.querySelectorAll<HTMLElement>('.step').forEach(i => i.animate([{ translate: far + 'px' }, { translate: '0px' }], { duration: ms, easing: 'linear' }));
  window.setTimeout(() => { if (no === walkNo) b.classList.remove('walks'); }, ms);
}

/** The opening calls this as Home comes into view, so that she is seen walking in. */
export const arriveHome = () => { if (!S.tab) walkIn(-1); };

function jump(b: HTMLElement) {
  walkNo++; b.classList.remove('walks', 'away'); b.classList.add('jumps'); clearTimeout(+b.dataset.down!);
  b.dataset.down = String(window.setTimeout(() => b.classList.remove('jumps'), 1300));
}

/** She goes along to the next room, across the front of the screen. Only a picture: it never catches a tap. */
function walkAlong(way: number) {
  $('rooms').querySelector('.along')?.remove(); if (reducedMotion() || !hasPics(STEPS)) return;
  const w = el('div', 'along', steps()); strides(w); w.style.setProperty('--turn', String(way)); $('rooms').appendChild(w); if (!w.offsetWidth) { w.remove(); return; }      // Home is not on the screen
  const from = -w.offsetWidth, to = $('rooms').clientWidth, a = way > 0 ? [from, to] : [to, from];
  w.animate(a.map(x => ({ transform: `translateX(${x}px)` })), { duration: Math.max(1500, Math.min(2600, (to - from) / w.offsetWidth * 420)), easing: 'linear', fill: 'both' }).finished.catch(() => {}).then(() => w.remove());
}

/** Grandma Bear waves, says "Let's cook!" and takes her to the cooking game. Leaving Home in the meantime calls it off. */
async function invite(b: HTMLElement, t: Thing) {
  if (b.classList.contains('waving')) return;
  b.classList.add('waving'); sfx.chime(); const tok = screenToken;
  await Promise.all([say(t.says!), sleep(1300)]);
  b.classList.remove('waving'); if (alive(tok) && b.isConnected && !S.tab) go(t.then!);
}

/* ---------- Walking between rooms ---------- */
function place(dx: number, slide: boolean) {
  track.style.transition = slide ? 'transform .55s cubic-bezier(.3,1.15,.4,1)' : 'none';
  track.style.transform = `translate3d(${-room * 100}%,0,0) translate3d(${dx}px,0,0)`;
  const all = [...track.children];
  all.forEach((r, i) => r.classList.toggle('here', i === room));
  if (dx === 0) visitors(() => track.children[room] as HTMLElement | undefined);
  clearTimeout(settle); track.classList.toggle('moving', slide || dx !== 0);
  if (slide) settle = window.setTimeout(() => track.classList.remove('moving'), 600);
  $('dots').innerHTML = all.map((_, i) => `<i class="${i === room ? 'on' : ''}"></i>`).join('');
  $('home').querySelectorAll<HTMLElement>('[data-room]').forEach(b => { const to = room + +b.dataset.room!; b.classList.toggle('off', to < 0 || to >= all.length); });
}
export function walk(to: number) {
  const was = room; room = Math.max(0, Math.min(track.children.length - 1, to)); place(0, true); if (room === was || S.tab) return;
  if (track.children[room].querySelector('.t-leo')) { $('rooms').querySelector('.along')?.remove(); walkIn(room < was ? 1 : -1, 580); } else walkAlong(room > was ? 1 : -1);
}

function dragRooms(host: HTMLElement) {
  let id = -1, x0 = 0, moved = false, t0 = 0;
  host.addEventListener('pointerdown', e => {
    if (id !== -1 || isRejected(e) || S.tab) return;
    id = e.pointerId; x0 = e.clientX; t0 = performance.now(); moved = false;
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, wall = (room === 0 && dx > 0) || (room === track.children.length - 1 && dx < 0);
    if (Math.abs(dx) > Math.max(14, 3 * vmin())) moved = true;
    if (moved) place(wall ? dx * 0.25 : dx, false);
  });
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1; if (!moved) return;
    const dx = e.clientX - x0, quick = performance.now() - t0 < 350, far = Math.abs(dx) > innerWidth * (quick ? 0.08 : 0.28);
    walk(room + (e.type === 'pointerup' && far ? (dx < 0 ? 1 : -1) : 0));
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
