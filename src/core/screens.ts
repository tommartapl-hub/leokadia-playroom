/* ======================================================================
   Screens and the shared activity scaffold.
   Every activity gets the same four rows: header (home · prompt · repeat) / progress / play area / footer.
   Navigation bumps a token so anything still waiting from the old screen quietly stops.
   A screen is shown once its picture, its own name and any data it needs are ready: the rest of its voice clips get a
   quarter of a second's head start and then load behind it, so a big game opens as quickly as a small one.
   ====================================================================== */
import { $, el, esc, sleep } from './dom';
import { art, img } from './art';
import { prepareLook, showLook } from './skin';
import { hooks } from './hooks';
import { onHold, onTap } from './input';
import { burst, shower } from './fx';
import { sfx } from './sfx';
import { S, T, save, wordsHTML } from './settings';
import { hush, preload, say, setScreenNamer, warm } from './voice';
import { PRAISE, STICKERS } from '../content/content';

/* Activities keep their own round state on the object, so the shape is open-ended. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Act { [k: string]: any;
  id: string; key: string; art?: string; digits?: string; a: string; b: string; s: string;
  goal: number; score: number; locked: boolean; noStars?: boolean; promptKey?: string;
  keys?: () => string[]; prepare?: () => Promise<void>; start: (tok: number) => void; next?: () => void; leave?: () => void; repeat?: () => void;
  root: HTMLElement; pillBox: HTMLElement; pill: HTMLElement; prog: HTMLElement; play: HTMLElement; foot: HTMLElement;
}
export type ActDef = Omit<Act, 'goal' | 'score' | 'locked' | 'root' | 'pillBox' | 'pill' | 'prog' | 'play' | 'foot'> & { goal?: number };

export const ACTS: Record<string, Act> = {};
export let screenToken = 0;
export let current = 'start';
export let currentAct: Act | null = null;
export const alive = (tok: number) => tok === screenToken;
setScreenNamer(() => current);

export const PRAISE_KEYS = PRAISE.map((_, i) => 'praise' + i);
export const praise = () => 'praise' + Math.floor(Math.random() * PRAISE.length);

/* Screens that aren't activities (home, stickers, pause) register how to draw themselves. */
interface Plain { keys?: () => string[]; prepare?: () => Promise<void>; draw: () => void }
const screens: Record<string, Plain> = {};
export function registerScreen(id: string, s: Plain) { screens[id] = s; }

export function activity(def: ActDef & ThisType<Act>) {
  const a = def as Act;
  a.goal = def.goal || 5; a.score = 0; a.locked = false;
  ACTS[a.id] = a;
  return a;
}

/** Press-and-hold Home button (no accidental exits). A quick tap just shows the ring so a grown-up knows to hold. */
export const HOLD_HOME_MS = 900;
export function homeButtonHTML() {
  return `<button class="round holdable" data-home aria-label="Home: press and hold">${img('1f3e0')}<svg class="hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/></svg></button>`;
}
export function wireHome(scope: HTMLElement) {
  const b = scope.querySelector<HTMLElement>('[data-home]')!;
  onHold(b, HOLD_HOME_MS, () => { sfx.tap(); go('home').then(() => say('home')); });
  onTap(b, () => { b.classList.remove('hint'); void b.offsetWidth; b.classList.add('hint'); });
}

export function scaffold(a: Act) {
  const s = el('section', 'stage'); s.id = a.id; s.setAttribute('aria-label', T[a.key][0]);
  s.innerHTML = `<div class="bar">${homeButtonHTML()}
    <div class="pill"><span class="badge">${a.digits ? `<b>${esc(a.digits)}</b>` : img(a.art!)}</span><div class="words"></div></div>
    <button class="round" data-repeat aria-label="Say it again">${img('1f50a')}</button></div>
    <div class="progress"></div><div class="play"></div><div class="foot"></div>`;
  $('stages').appendChild(s);
  a.root = s; a.pillBox = s.querySelector('.pill')!; a.pill = s.querySelector('.pill .words')!; a.prog = s.querySelector('.progress')!;
  a.play = s.querySelector('.play')!; a.foot = s.querySelector('.foot')!;
  wireHome(s);
  onTap(s.querySelector('[data-repeat]')!, () => { sfx.tap(); if (a.repeat) a.repeat(); else prompt(a, a.promptKey || a.key); });
}

export function prompt(a: Act, key: string) { a.promptKey = key; a.pill.innerHTML = wordsHTML(key); return say(key, { hl: a.pill }); }
export function stars(a: Act) {
  if (a.noStars) { a.prog.innerHTML = ''; return; }
  a.prog.innerHTML = Array.from({ length: a.goal }, (_, i) => `<img alt="" draggable="false" class="${i < a.score ? 'got' : ''}" src="${art('2b50')}">`).join('');
}

/* ---------- Stickers and celebrations ---------- */
export const stickerState = { fresh: -1 };
/** The banner arrives with the fanfare, the voice cheers, and the banner leaves once the voice has finished. */
export async function celebrate(key: string): Promise<boolean> {
  if (hooks.celebrate) return hooks.celebrate(key);
  const tok = screenToken;
  const idx = S.stickers % STICKERS.length;
  S.stickers++; save(); stickerState.fresh = idx;
  const box = $('cheerBox');
  box.innerHTML = `<div class="words">${wordsHTML(key)}</div><div class="stk">${img(STICKERS[idx])}</div>`;
  const c = $('cheer'); c.classList.remove('out'); c.hidden = false;
  shower(); sfx.fanfare();
  await sleep(450);
  if (alive(tok)) await say([key, 'sticker'], { hl: box.querySelector('.words') });
  if (alive(tok)) await sleep(700);
  c.classList.add('out'); await sleep(350); c.hidden = true; c.classList.remove('out');
  return alive(tok);
}

/** A right answer: feedback now, the full voice line, a breath, then the next round or a celebration. */
export async function win(a: Act, keys: string[], at: [number, number] | null, celebrateKey = 'fivestars') {
  const tok = screenToken; a.locked = true;
  sfx.chime(); if (at) burst(at[0], at[1], 40);
  a.score++; stars(a);
  await say(keys, { hl: a.pill });
  if (!alive(tok)) return;
  await sleep(550); if (!alive(tok)) return;
  if (a.score >= a.goal) { if (!await celebrate(celebrateKey)) return; a.score = 0; stars(a); }
  if (!alive(tok)) return;
  a.locked = false; a.next!();
}
export function miss(a: Act, e: Element | null, keys: string[]) {
  if (e) { e.classList.remove('no'); void (e as HTMLElement).offsetWidth; e.classList.add('no'); }
  sfx.boing(); return say(keys, { hl: a.pill });
}

/* ---------- Navigation ---------- */
const COMMON = ['home', 'tryagain', 'sticker', 'fivestars', ...PRAISE_KEYS];
export async function go(id: string): Promise<void> {
  screenToken++; const tok = screenToken; hush();
  if (currentAct && currentAct.leave) currentAct.leave();
  const a = ACTS[id] || null;
  // Get everything ready while the old screen is still showing (but no longer playable).
  document.body.classList.add('switching');
  try {
    const keys = a ? [a.key, ...(a.keys ? a.keys() : []), ...COMMON] : screens[id] && screens[id].keys ? screens[id].keys!() : [];
    await Promise.all([keys.length ? preload(keys.slice(0, 1)) : null, keys.length ? warm([...new Set(keys)], 250) : null, a && a.prepare ? a.prepare() : null, screens[id]?.prepare?.(), prepareLook(id)]);
  } finally { if (alive(tok)) document.body.classList.remove('switching'); }
  if (!alive(tok)) return;
  current = id; currentAct = a; showLook(id);
  new Image().src = art(STICKERS[S.stickers % STICKERS.length]);   // the next sticker, ready for a celebration
  document.querySelectorAll('.stage').forEach(s => s.classList.toggle('on', s.id === id));
  $('spot').hidden = true; $('cheer').hidden = true;
  if (screens[id]) { screens[id].draw(); return; }
  if (!a) return;
  a.score = 0; a.locked = false; stars(a);
  a.pill.innerHTML = wordsHTML(a.key); a.play.innerHTML = ''; a.foot.innerHTML = '';
  a.start(tok);   // same task as showing the stage, so the first frame she sees is already complete
}
