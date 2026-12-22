/* ======================================================================
   Find Leokadia: the scene engine (shared by every page).
   - The scene is far bigger than the screen: drag to move, pinch / wheel / big + and − to zoom.
   - A drag or a pinch never counts as a tap. Every tap target is at least 48 px across on screen,
     however far out she has zoomed (hit radius = max(item radius, 24 px)).
   - Right item: it wiggles, gets a ring, a happy sound and its name. Wrong: a small puff, never a
     failure sound. Silly things do something funny. Hint flies to an item and makes it sparkle.
   - The find list pops up from a tab at the bottom (closed at first). Progress saves on the device.
   ====================================================================== */
import { gsap } from 'gsap';
import { $, el, esc, reducedMotion } from '../../core/dom';
import { burst, shower } from '../../core/fx';
import { hooks } from '../../core/hooks';
import { isQuiet, isRejected, onHold, onTap } from '../../core/input';
import { activity, celebrate, prompt, type Act } from '../../core/screens';
import { langs, pick2, wordsHTML } from '../../core/settings';
import { sfx } from '../../core/sfx';
import { say } from '../../core/voice';
import { img } from '../../core/art';
import { FIND_PAGES } from '../../content/find-words';
import type { FindPage, Thing } from './types';
import { buildPoland } from './pages/poland';

/* ---------------------------------------------------------------- pages and saved progress */
const BUILDERS: Record<string, () => FindPage> = { poland: buildPoland };
export const isBuilt = (id: string) => id in BUILDERS;
const built: Record<string, FindPage> = {};
export interface Progress { f: string[]; leo: boolean; done: boolean }
const KEY = 'leokadia-find';
export function loadProgress(): Record<string, Progress> { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
function saveProgress(all: Record<string, Progress>) { try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* full or private */ } }
export function progressOf(id: string): Progress { return loadProgress()[id] || { f: [], leo: false, done: false }; }
export function starsFor(p: Progress, total = 15) { const n = p.f.length + (p.leo ? 1 : 0); return n >= total + 1 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0; }
export const sceneState = { page: 'poland' };

/* ---------------------------------------------------------------- drawing the scene */
interface Hit { k: string; x: number; y: number; r: number; el: SVGGElement; anim?: string }
function sceneSVG(p: FindPage): string {
  const sorted = p.things.map((t, i) => ({ t, i })).sort((a, b) => (a.t.y + (a.t.z || 0)) - (b.t.y + (b.t.z || 0)) || a.i - b.i);
  let body = '';
  for (const { t, i } of sorted) {
    const tr = `translate(${Math.round(t.x * 10) / 10} ${Math.round(t.y * 10) / 10})`;
    body += t.k ? `<g transform="${tr}" class="fl-k" data-i="${i}"><g class="fl-a">${t.svg}</g></g>` : `<g transform="${tr}">${t.svg}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${p.W} ${p.H}" width="${p.W}" height="${p.H}"><defs>${p.defs}</defs>${p.back}${body}${p.front}<g class="fl-over"></g></svg>`;
}
const iconSVG = (svg: string, box: [number, number, number, number]) => `<svg viewBox="${box.join(' ')}" aria-hidden="true">${svg}</svg>`;

/* ---------------------------------------------------------------- the activity */
const nameKey = (page: string, id: string) => `fl_${page}_${id}`;
activity({
  id: 'findscene', key: 'fl_title', art: 'home/find', a: '#ffd166', b: '#ff9f1c', s: '#d37a00', noStars: true,
  keys() { const p = FIND_PAGES.find(x => x.id === sceneState.page)!; return ['fl_title', 'fl_leo', 'fl_notleo', 'fl_keep', 'fl_done', 'fl_look', `fl_p_${p.id}`, ...p.items.map(i => nameKey(p.id, i.id))]; },
  async prepare() {
    const id = sceneState.page;
    if (!built[id]) built[id] = BUILDERS[id]();
  },
  start(tok: number) { startScene(this as Act, built[sceneState.page], tok); },
  leave() { const a = this as Act; if (a.cleanup) a.cleanup(); },
  repeat() { const a = this as Act; prompt(a, 'fl_title'); },
});

function startScene(a: Act, p: FindPage, tok: number) {
  const all = loadProgress(); const prog: Progress = all[p.id] || { f: [], leo: false, done: false }; all[p.id] = prog;
  const store = () => { all[p.id] = prog; saveProgress(all); };
  a.root.classList.add('fl-on');
  a.play.innerHTML = `<div class="fl-view"><div class="fl-world">${sceneSVG(p)}</div></div>
    <div class="fl-zoom"><button class="round fl-plus" aria-label="Zoom in"><b>+</b></button><button class="round fl-minus" aria-label="Zoom out"><b>−</b></button></div>
    <button class="round fl-hint" aria-label="Hint">${img('2728')}</button>
    <div class="fl-list" hidden><div class="fl-cards"></div><button class="fl-reset holdable" aria-label="Start this page again: press and hold"><span>↺</span><svg class="hold" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/></svg></button></div>`;
  a.foot.innerHTML = `<button class="fl-tab" aria-label="Find list"><span class="fl-leo">${iconSVG(p.leokadiaIcon, [-12, -38, 24, 40])}<i></i></span><span class="fl-count"></span><span class="fl-arrow">▲</span></button>`;
  const view = a.play.querySelector<HTMLElement>('.fl-view')!, world = a.play.querySelector<HTMLElement>('.fl-world')!;
  const svg = world.querySelector('svg')!, over = svg.querySelector<SVGGElement>('.fl-over')!;
  const list = a.play.querySelector<HTMLElement>('.fl-list')!, cards = list.querySelector<HTMLElement>('.fl-cards')!, tab = a.foot.querySelector<HTMLElement>('.fl-tab')!;

  /* Tap targets */
  const hits: Hit[] = [];
  svg.querySelectorAll<SVGGElement>('.fl-k').forEach(g => {
    const t: Thing = p.things[+g.dataset.i!];
    hits.push({ k: t.k!, x: t.x, y: t.y + (t.cy || 0), r: t.r || 20, el: g.firstElementChild as SVGGElement, anim: t.anim });
  });
  // for the automated test (tests/find.ts): where every tap target is
  (window as unknown as { __findThings: unknown }).__findThings = () => hits.map(h => ({ k: h.k, x: h.x, y: h.y, r: h.r }));
  const itemHit = (id: string) => hits.find(h => h.k === 'item:' + id)!;
  const leoHit = hits.find(h => h.k === 'leokadia')!;

  /* Camera */
  const cam = { s: 1, x: 0, y: 0 };
  let vw = 1, vh = 1, minS = 0.1, maxS = 3;
  const measure = () => { const r = view.getBoundingClientRect(); vw = r.width || 1; vh = r.height || 1; minS = Math.min(vw / p.W, vh / p.H); maxS = Math.max(2.4, minS * 9); };
  const clamp = () => {
    cam.s = Math.min(maxS, Math.max(minS, cam.s));
    const w = p.W * cam.s, h = p.H * cam.s;
    cam.x = w <= vw ? (vw - w) / 2 : Math.min(0, Math.max(vw - w, cam.x));
    cam.y = h <= vh ? (vh - h) / 2 : Math.min(0, Math.max(vh - h, cam.y));
  };
  // While moving, the scene is one composited layer (fast); once still, it is redrawn sharp at the new zoom.
  let sharpT = 0;
  const apply = () => {
    clamp(); world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
    world.style.willChange = 'transform'; clearTimeout(sharpT); sharpT = window.setTimeout(() => { world.style.willChange = 'auto'; }, 180);
  };
  const zoomAt = (s: number, sx: number, sy: number) => { const wx = (sx - cam.x) / cam.s, wy = (sy - cam.y) / cam.s; cam.s = Math.min(maxS, Math.max(minS, s)); cam.x = sx - wx * cam.s; cam.y = sy - wy * cam.s; apply(); };
  let glide: gsap.core.Tween | null = null;
  const stopGlide = () => { if (glide) { glide.kill(); glide = null; } };
  const flyTo = (wx: number, wy: number, s: number, dur = 0.9) => {
    stopGlide();
    const ts = Math.min(maxS, Math.max(minS, s)), from = { ...cam };
    const tx = vw / 2 - wx * ts, ty = vh * 0.45 - wy * ts;
    return new Promise<void>(res => { glide = gsap.to(from, { s: ts, x: tx, y: ty, duration: reducedMotion() ? 0.01 : dur, ease: 'power2.inOut', onUpdate: () => { cam.s = from.s; cam.x = from.x; cam.y = from.y; apply(); }, onComplete: () => { glide = null; res(); }, onInterrupt: () => res() }); });
  };
  measure(); cam.s = minS; apply();
  (window as unknown as { __findFly: unknown }).__findFly = (x: number, y: number, s: number) => flyTo(x, y, s, 0.01);
  // Opening move: from the whole square, glide in to a comfortable size.
  setTimeout(() => { measure(); flyTo(p.W * 0.5, p.H * 0.55, Math.max(minS * 2.2, Math.min(1, vw / 900)), 1.4); }, 250);
  const onResize = () => { measure(); apply(); };
  addEventListener('resize', onResize);

  /* Gestures: one finger pans, two pinch; a tap is a short press that hardly moved, with no second finger. */
  const pts = new Map<number, { x: number; y: number }>();
  let pan: { x: number; y: number; cx: number; cy: number } | null = null;
  let pinch: { d: number; mx: number; my: number; s: number; cx: number; cy: number } | null = null;
  let down: { id: number; x: number; y: number; t: number; multi: boolean } | null = null;
  const local = (e: PointerEvent) => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const startPan = () => { const [q] = [...pts.values()]; pan = q ? { x: q.x, y: q.y, cx: cam.x, cy: cam.y } : null; pinch = null; };
  const startPinch = () => {
    const [p1, p2] = [...pts.values()]; pan = null;
    pinch = { d: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, mx: (p1.x + p2.x) / 2, my: (p1.y + p2.y) / 2, s: cam.s, cx: cam.x, cy: cam.y };
  };
  view.addEventListener('pointerdown', e => {
    if (isRejected(e)) return;
    stopGlide();
    try { view.setPointerCapture(e.pointerId); } catch { /* fine */ }
    pts.set(e.pointerId, local(e));
    if (pts.size === 1) { down = { id: e.pointerId, ...local(e), t: performance.now(), multi: false }; startPan(); }
    else { if (down) down.multi = true; if (pts.size === 2) startPinch(); else { pan = null; pinch = null; } }
  });
  view.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, local(e));
    if (pinch && pts.size === 2) {
      const [p1, p2] = [...pts.values()], d = Math.hypot(p1.x - p2.x, p1.y - p2.y), mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
      const s = Math.min(maxS, Math.max(minS, pinch.s * d / pinch.d)), wx = (pinch.mx - pinch.cx) / pinch.s, wy = (pinch.my - pinch.cy) / pinch.s;
      cam.s = s; cam.x = mx - wx * s; cam.y = my - wy * s; apply();
    } else if (pan && pts.size === 1) {
      const q = pts.get(e.pointerId)!; cam.x = pan.cx + q.x - pan.x; cam.y = pan.cy + q.y - pan.y; apply();
    }
  });
  const lift = (e: PointerEvent, cancelled: boolean) => {
    if (!pts.has(e.pointerId)) return;
    const q = pts.get(e.pointerId)!; pts.delete(e.pointerId);
    const d = down;
    if (pts.size === 0) {
      down = null; pan = null; pinch = null;
      if (!cancelled && d && d.id === e.pointerId && !d.multi && Math.hypot(q.x - d.x, q.y - d.y) < Math.max(12, Math.min(vw, vh) * 0.025)
        && performance.now() - d.t < 2500 && !isRejected(e) && !isQuiet(d.t)) { if (hooks.onTap) hooks.onTap(view); tapAt(q.x, q.y); }
    } else if (pts.size === 1) startPan(); else if (pts.size === 2) startPinch();
  };
  view.addEventListener('pointerup', e => lift(e, false));
  view.addEventListener('pointercancel', e => lift(e, true));
  view.addEventListener('wheel', e => { const q = local(e as unknown as PointerEvent); zoomAt(cam.s * Math.exp(-e.deltaY * 0.0016), q.x, q.y); }, { passive: true });
  onTap(a.play.querySelector('.fl-plus')!, () => { sfx.tap(); flyTo((vw / 2 - cam.x) / cam.s, (vh * 0.45 - cam.y) / cam.s, cam.s * 1.6, 0.35); });
  onTap(a.play.querySelector('.fl-minus')!, () => { sfx.tap(); flyTo((vw / 2 - cam.x) / cam.s, (vh * 0.45 - cam.y) / cam.s, cam.s / 1.6, 0.35); });

  /* Reactions */
  const animate = (h: Hit, cls: string) => { h.el.classList.remove('fl-' + cls); void h.el.getBoundingClientRect(); h.el.classList.add('fl-' + cls); setTimeout(() => h.el.classList.remove('fl-' + cls), 1300); };
  const toScreen = (h: Hit) => { const r = view.getBoundingClientRect(); return [r.left + cam.x + h.x * cam.s, r.top + cam.y + h.y * cam.s] as [number, number]; };
  const NS = 'http://www.w3.org/2000/svg';
  const ring = (h: Hit, colour = '#2fb54a') => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('cx', String(h.x)); c.setAttribute('cy', String(h.y)); c.setAttribute('r', String(h.r + 7));
    c.setAttribute('class', 'fl-ring'); c.setAttribute('stroke', colour); over.appendChild(c);
  };
  const sparkle = (h: Hit) => {
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'fl-sparkle');
    g.innerHTML = Array.from({ length: 8 }, (_, i) => { const ang = i / 8 * Math.PI * 2, d = h.r + 12;
      return `<path transform="translate(${h.x + Math.cos(ang) * d} ${h.y + Math.sin(ang) * d})" d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="#fff6a8" stroke="#ffb02e" stroke-width=".8" style="animation-delay:${i * 0.08}s"/>`; }).join('');
    over.appendChild(g); setTimeout(() => g.remove(), 3200);
  };
  const puffAt = (wx: number, wy: number) => {
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'fl-puff'); g.setAttribute('transform', `translate(${wx} ${wy})`);
    g.innerHTML = `<circle r="9" fill="none" stroke="#fff" stroke-width="3"/><text y="5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="15" fill="#6a4dff">?</text>`;
    g.style.setProperty('--sc', String(Math.max(1, 1 / cam.s))); over.appendChild(g); setTimeout(() => g.remove(), 900);
  };
  let misses = 0;
  const SILLY_SFX = [sfx.toot, sfx.pop, sfx.whoosh, () => sfx.step(9)];
  const total = p.items.length;

  function tapAt(sx: number, sy: number) {
    const wx = (sx - cam.x) / cam.s, wy = (sy - cam.y) / cam.s, minR = 24 / cam.s;
    const near = (h: Hit) => Math.hypot(h.x - wx, h.y - wy);
    const within = hits.filter(h => near(h) <= Math.max(h.r, minR)).sort((u, v) => near(u) / Math.max(u.r, minR) - near(v) / Math.max(v.r, minR));
    const h = within.find(x => x.k.startsWith('item:') || x.k === 'leokadia') || within[0];
    if (!h) {
      puffAt(wx, wy); sfx.pop();
      if (++misses % 4 === 0) say('fl_keep', { hl: a.pill });
      return;
    }
    const [x, y] = toScreen(h);
    if (h.k === 'leokadia') {
      animate(h, 'hop');
      if (!prog.leo) { prog.leo = true; store(); ring(h, '#ff3b6b'); sfx.fanfare(); burst(x, y, 70); paintList(); say('fl_leo', { hl: a.pill }).then(checkDone); }
      else { sfx.chime(); say('fl_leo', { hl: a.pill }); }
      return;
    }
    if (h.k === 'look') { animate(h, 'hop'); sfx.toot(); say('fl_notleo', { hl: a.pill }); return; }
    if (h.k.startsWith('silly:')) { animate(h, h.anim || 'wiggle'); SILLY_SFX[(+h.k.slice(6)) % SILLY_SFX.length](); return; }
    const id = h.k.slice(5);
    animate(h, 'wiggle');
    if (!prog.f.includes(id)) { prog.f.push(id); store(); ring(h); sfx.chime(); burst(x, y, 34); paintList(); say(nameKey(p.id, id), { hl: a.pill }).then(checkDone); }
    else { sfx.tap(); say(nameKey(p.id, id), { hl: a.pill }); }
  }
  async function checkDone() {
    if (prog.done || prog.f.length < total || !prog.leo || !a.root.classList.contains('on')) return;
    prog.done = true; store(); paintList();
    shower(); await flyTo(p.W / 2, p.H / 2, minS, 1.2);
    await celebrate('fl_done');
  }

  /* Hint: fly to the next thing still hidden and make it sparkle */
  onTap(a.play.querySelector('.fl-hint')!, async () => {
    sfx.tap();
    const left = p.items.filter(i => !prog.f.includes(i.id)).map(i => itemHit(i.id));
    if (!prog.leo) left.push(leoHit);
    if (!left.length) return;
    const h = left[Math.floor(Math.random() * left.length)];
    await flyTo(h.x, h.y, Math.max(cam.s, Math.min(maxS, Math.max(minS * 3.5, 1.4))), 0.9);
    sparkle(h); say('fl_look', { hl: a.pill });
  });

  /* The find list */
  const showName = (en: string, pl: string) => langs().map((l, i) => `<${i ? 'small' : 'span'}>${esc(pick2(en, pl, l))}</${i ? 'small' : 'span'}>`).join('');
  function paintList() {
    cards.innerHTML = '';
    const leo = el('button', 'fl-card leo' + (prog.leo ? ' got' : ''));
    leo.innerHTML = `${iconSVG(p.leokadiaIcon, [-14, -40, 28, 42])}<b>${showName('Leokadia', 'Leokadia')}</b><i class="tick"></i>`;
    onTap(leo, () => { sfx.tap(); say('fl_title', { hl: a.pill }); }); cards.appendChild(leo);
    p.items.forEach(it => {
      const c = el('button', 'fl-card' + (prog.f.includes(it.id) ? ' got' : ''));
      c.innerHTML = `${iconSVG(it.icon, it.iconBox)}<b>${showName(it.en, it.pl)}</b><i class="tick"></i>`;
      onTap(c, () => { sfx.tap(); say(nameKey(p.id, it.id), { hl: a.pill }); });
      cards.appendChild(c);
    });
    a.foot.querySelector('.fl-count')!.textContent = `${prog.f.length}/${total}`;
    tab.classList.toggle('leo-got', prog.leo); tab.classList.toggle('done', prog.done);
  }
  const setList = (open: boolean) => { list.hidden = !open; tab.classList.toggle('open', open); };
  onTap(tab, () => { sfx.tap(); setList(list.hasAttribute('hidden')); });
  onHold(list.querySelector<HTMLElement>('.fl-reset')!, 1200, () => {
    prog.f = []; prog.leo = false; prog.done = false; store();
    over.innerHTML = ''; paintList(); sfx.whoosh(); setList(false); flyTo(p.W / 2, p.H / 2, minS, 0.8);
  });
  paintList();
  // Rings for things already found on an earlier visit
  prog.f.forEach(id => ring(itemHit(id))); if (prog.leo) ring(leoHit, '#ff3b6b');

  a.pill.innerHTML = wordsHTML('fl_title');
  say(['fl_title'], { hl: a.pill });
  a.cleanup = () => { removeEventListener('resize', onResize); stopGlide(); a.root.classList.remove('fl-on'); setList(false); };
  void tok; void $;
}
